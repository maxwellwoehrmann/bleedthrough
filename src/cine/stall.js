/* TIC TAC GO: stall three, and Sticky-Fingers Eddie, who lives there now.
   He is too tall for it, so he is wedged: head under the light, a hand on each side of his coat. What hangs in the coat is the shop, and nothing else is:
   the three knickknacks on his right, paper and sweets and trouble on his left. BT.UI.stall lays buttons over them and the counter under them.

     await Cine.stall.enter(run)     the door swings, he opens the coat. A run that is at Eddie's, or {wares: [...]}. enter(run, {door: false}): he stands there at once
     Cine.stall.draw(g, t, dt)       every frame while the counter is up
     await Cine.stall.leave()        down the hatch
     Cine.stall.ahead(run, node)     the map is open and one could go in there: [small jobs] that paint everything the door is going to show, so that nothing has to be painted
                                     while it swings. Asking twice costs nothing, and if the day goes somewhere else it all goes away by itself
     Cine.stall.sheetTop             stage pixels: he needs everything above this line, the counter has the rest
     Cine.stall.at                   {x, y, window, paper, talk} stage pixels: his middle, and when it lies across what is his, where the paper about a thing hangs and where his words stand, each {x, y, w, h}
     Cine.stall.spots()              [{x, y, w, h}] stage pixels: where the seven wares hang, then the two slips: the one that shakes the coat (on his belly) and the one with his red pen on it, that makes something of theirs better

     Cine.stall.stock(wares, shake, raise)  what hangs there: [{kind, id, price, sold, can, style, fits}], and {price, can} for each of the slips. New things swing in
     Cine.stall.pick(slot | null)    the one they are looking at. 7 shakes the coat, 8 is the red pen
     Cine.stall.glow([slots])        a ring round these: they go with something
     Cine.stall.say(line)            he whispers it, and his mouth moves for as long as it takes
     Cine.stall.act(kind, o) -> {x, y, arrive, out}
         give {slot}                 takes it off its pin, loves it for a moment, lets you have it
         take {kind, id}             catches what you sell him, bites it, throws it next door
         raise {kind, id, from, to}  catches it, red pen, throws it back
         swap {slot, kind, id}       both at once. That is what the second hand is for
         shake {wares, shake, raise}  broke  tug  no  nod
         x, y: where his hand will be, in stage pixels, arrive seconds from now, to throw something at. out: a promise of {x, y} when something leaves it
     Cine.stall.picture(kind, id, size) -> canvas    the same thing for a sheet of paper

   What does not change is painted once (`part`, `roomJobs`) and stamped where it belongs, and what does change is as few shapes as possible: a phone counts them all, every frame.
   Units: S stage pixels each, 0,0 at the top in the middle. A short phone is wide for its height: he is smaller there and the coat reaches further.
   When it lies across (view.side) he stands at one side of the stall and the other half of it is a wall (`across`). One comes in past a row of doors (`hall`, `walk`), and looks down after him when he goes: only then the camera moves. Turned in the middle of it, `build` makes everything for the new glass and all goes on where it was. */
(function (BT) {
  'use strict';
  const I = BT.Ink.knife, Stage = BT.Stage, Cine = BT.Cine, K = Cine.kit;
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, form, blot, brush, merge } = I;
  const { NIGHT, TEAL, HOT, SUN, BONE, BLUE, dline, tube, quad, oval, sfx, wrap, shade, dark, join } = K;
  const scrawl = (g, str, x, y, z, c, r = 0, font = 'Hand') => { g.save(); g.translate(x, y); g.rotate(r); g.font = `${z}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(str, 0, 0); g.restore(); };
  /* lines of one color in one go. All of them have to run the same way round (from left to right, or downwards), or one would cut a hole in the other */
  const strokes = (g, list, col) => { g.beginPath(); for (const q of list) { const s = I.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, 3), N = I.normals(s, false), n = s.length; for (let i = 0; i < n; i++) { const h = s[i][2] * 0.5, x = s[i][0] + N[i][0] * h, y = s[i][1] + N[i][1] * h; i ? g.lineTo(x, y) : g.moveTo(x, y); } for (let i = n - 1; i >= 0; i--) g.lineTo(s[i][0] - N[i][0] * s[i][2] * 0.5, s[i][1] - N[i][1] * s[i][2] * 0.5); g.closePath(); } g.fillStyle = col; g.fill(); };
  /* and ovals: [[x, y, rx, ry], ..] */
  const ovals = (g, list, col) => { g.beginPath(); for (const [x, y, rx, ry] of list) { g.moveTo(x + rx, y); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); } g.fillStyle = col; g.fill(); };
  const HEAD = 186, SUNK = 62, HOLD = 204;                     // his eyes, how far his neck is sunk into his shoulders, and where he holds the coat

  // ============================================================ where everything is
  function plan(v) {
    if (v.side) return across(v); const st = v.safe.top, low = clamp(v.H * 0.46 + 26, 320, 452) + v.safe.bottom * 0.7, B = Math.round(v.H - low), S = clamp((B - st) / 462, 0.6, 1.16), half = v.W / 2 / S, X = half - 38 / S, O = half - 8 / S;
    const z = clamp((v.W / 2 - 44 * S - 8) * 0.385, 48, 66) / S, a = 44 + (O - 44) * 0.265, b = 44 + (O - 44) * 0.75, r = 108, y = 225, e = 8;       // a, b: the two columns of a wing
    return { W: v.W, H: v.H, U: v.W / 390, hU: v.H / (v.W / 390), st, B, S, half, X, O, z, h: (v.H - st) / S, pins: pinned(a, b, y, r, e), key: keyOf(v), cx: v.W / 2, top: 0, l: -400, r: 400, deep: 0 };
  }
  const pinned = (a, b, y, r, e) => [[-a, y], [-b, y + e], [-b, y + r + e], [a, y], [b, y + e], [a, y + r], [b, y + r + e], [0, y + r + 1], [-a, y + r]], keyOf = (v) => [v.W, v.H, v.safe.top].concat(v.side ? [v.flip, v.safe.left, v.safe.right, v.safe.bottom] : []).join();
  /* It lies across: he stands on one side with his coat open, as wide as it is upright, and the other half of the stall is a bare wall. The paper about what they are looking at hangs there (src/ui/shop.js), and what he says stands above it.
     The strip along the bottom belongs to somebody else and is as high as they need it: UI.night.free says what it leaves over. All of this in units of v.z, and in stage pixels only at the very end.
       cx     where he stands           top    how much of the dark above his hat is cut off: a phone on its side has no room for it           paper   where the paper hangs, talk: where his words stand, both [x, y, w, h]
       deep   how far down one looks after him when he goes: the bowl stands lower than the glass is high             l, r    how far the room has to go on to either side, in his units */
  function across(v) {
    const z = v.z, q = v.safe, low = v.short, H = v.H / z, night = BT.UI && BT.UI.night, F = night && night.free ? night.free(Stage.ui) : { x: (q.left + (low && v.flip ? 154 * z : 0)) / z, y: q.top / z, w: (v.W - q.left - q.right) / z - (low ? 154 : 0), h: H - (q.top + q.bottom) / z - (low ? 61 : 108) };
    const y = 225, r = 108, e = 8, foot = y + r + e + 97, most = low ? 68 : 34, B = F.y + F.h, need = low ? 200 : 460;      // foot: the lowest price ends there. need: so wide has the paper to be
    const S = Math.min(F.h / (foot - most), (F.w - need - 8) / 2 / (low ? 178 : 205)), O = clamp((F.w - need - 8) / 2 / S, 170, 207), his = low ? 2 * O * S + 8 + Math.max(0, F.w - 2 * O * S - 318) * 0.6 : Math.max(2 * O * S + 8, F.w - Math.max(need, F.w * 0.44)), side = F.w - his, top = clamp(foot - F.h / S, 0, most), X = O - 32, a = 44 + (O - 44) * 0.265, b = 44 + (O - 44) * 0.75, size = clamp((b - a) * 0.93, Math.min(64, 54 / S), 66);
    const at = v.flip ? F.x + F.w - his / 2 : F.x + his / 2, px = v.flip ? F.x : F.x + his, words = low ? 58 : 84, edge = 92 * S, box = (x, y1, w, h) => ({ x: x * z, y: y1 * z, w: w * z, h: h * z }), k = S * z, cx = at * z, st = (F.y - top * S) * z, U = v.H / (low ? 560 : 700);
    return { W: v.W, H: v.H, U, hU: v.H / U, st, B: B * z, S: k, half: O + 8 / S, X, O, z: size, h: (v.H - st) / k, pins: pinned(a, b, y, r, e), key: keyOf(v), cx, top, side: true, short: low, unit: z, dir: v.flip ? -1 : 1, l: -cx / k - 4, r: (v.W - cx) / k + 4, deep: Math.max(0, st + 742 * k - v.H),
      window: v.flip ? box(px + side, 0, v.W / z - px - side, B) : box(0, 0, px, B), paper: box(px, F.y + words, side, F.h - words), talk: v.flip ? box(F.x, F.y + 6, at - edge - F.x, words - 8) : box(at + edge, F.y + 6, F.x + F.w - at - edge, words - 8) };
  }
  let L = null, Q = null, room = null, door = null, front = null;           // room: the stall without him. door: the one you came through
  const S = { on: false, quiet: false, coat: 0, coatTo: 0, coatV: 0, wares: [], slip: null, raise: null, sel: null, line: '', said: 9, sayFor: 0, jobs: {}, face: null, look: { x: 0, y: 0 }, shake: 0, swirl: 0, sag: { [-1]: 0, 1: 0 }, ow: { t: 99, line: '' }, thrown: null, bump: 9, timers: [], stare: 9, glow: [], todo: [], under: 0 };
  /* the camera. It moves only across: with the door open one steps in (he stands in the middle first, k: still a little farther away), and when he goes one looks down after him. Otherwise the glass is the glass */
  const cam = { on: false, x: 0, y: 0, k: 1 }, still = () => { cam.on = false; cam.x = cam.y = 0; cam.k = 1; }, glass = (g) => { Stage.screen(g); if (cam.on) { g.translate(L.cx + cam.x, L.H * 0.45 + cam.y); g.scale(cam.k, cam.k); g.translate(-L.cx, -L.H * 0.45); } return g; };
  const now = () => (L && L.key === keyOf(Stage.view) ? L : plan(Stage.view)), eddie = (g) => { glass(g); g.translate(L.cx, L.st); g.scale(L.S, L.S); return g; }, onStage = (x, y) => ({ x: L.cx + x * L.S, y: L.st + y * L.S });

  // ============================================================ the stall, painted once
  /* back wall tiles: teal, laid by somebody in a hurry. from, to: which of the eighteen rows */
  function tiles(g, from, to) {
    const R = rnd(9); g.beginPath();
    for (let r = 0; r < to; r++) for (let c = -7; c < 8; c++) { const x = c * 41 + (r % 2) * 20, y = 104 + r * 33; if (R() < 0.07) continue; const a = R.range(-1, 1), b = R.range(-1, 1); if (r >= from) { g.moveTo(x - 18, y); g.lineTo(x + 18, y + a); g.lineTo(x + 18, y + 28); g.lineTo(x - 18, y + 28 + b); g.closePath(); } } g.fillStyle = TEAL; g.fill();
  }
  function bake(g) {
    I.seed(71000); g.fillStyle = NIGHT; g.fillRect(L.l, -90, L.r - L.l, 1500); tiles(g, 0, 18); pipe(g);
    // floor
    blot('-400,700! 400,700! 400,1500! -400,1500!').fill(g, NIGHT); for (let i = 0; i < 9; i++) brush(`${-360 + i * 90},702,3 ${-430 + i * 108},1010,2`).fill(g, TEAL);
  }
  const pipe = (g) => { for (const [a, b] of [[NIGHT, 28], [BONE, 15]]) brush(`96,60,${b} 97,240,${b} 95,640,${b}`, { rough: 0.6 }).fill(g, a); brush('102,60,5 103,240,6 101,640,5').fill(g, NIGHT); for (const y of [150, 330]) form(`82,${y}! 111,${y}! 111,${y + 14}! 82,${y + 14}!`, { w: [2, 4] }).draw(g, BONE, NIGHT); };
  /* what the tube over his head cuts out of the dark. A picture of its own, because the tube has its moments */
  function bakeLight(g, from = 0, to = 19) {
    I.seed(71300); const cone = blot('-98,92! 96,92! 97,196! 118,196! 152,330 182,700! -182,700! -152,330'); if (!from) cone.fill(g, SUN);      // a pipe stands in it. Behind that it is dark
    g.save(); cone.clip(g); for (let r = from; r < to; r++) { brush(`-200,${101 + r * 33},2.2 0,${101.8 + r * 33},3.4 200,${101 + r * 33},2.2`, { rough: 0.8 }).fill(g, NIGHT); for (let c = -5; c < 6; c++) { const x = c * 41 + (r % 2) * 20 + 20.5; brush(`${x},${102 + r * 33},2.2 ${x},${134 + r * 33},3`, { rough: 0.6 }).fill(g, NIGHT); } } if (to > 18) { const o = { see: [-96, 94, 95, 400], len: [5, 20], w: 8 }; dark(g, [-130, 80, 130, 80, 130, 95, 40, 99, -30, 94, -130, 100], o); dark(g, [-140, 80, -96, 80, -93, 130, -97, 210, -140, 210], o); dark(g, [95, 80, 140, 80, 140, 210, 97, 210, 92, 140], o); } g.restore(); if (to > 18) pipe(g);
  }
  /* partitions stand in front of the light and behind the coat */
  function bakeWalls(g) {
    I.seed(71500); if (L.side) return wideWalls(g);
    for (const s of [-1, 1]) {
      const p = form(`${s * 152},${96}! ${s * 420},${68}! ${s * 420},1500! ${s * 140},900!`, { w: [2, 6], shade: s < 0 ? 0.2 : 2.6 }); p.draw(g, NIGHT, NIGHT);
      p.within(g, (g) => blot(s < 0 ? '-440,60! -163,60! -158,300 -166,520 -158,900! -158,1500! -440,1500!' : '440,122! 300,114 190,118 184,300 190,520 176,900! 176,1500! 440,1500!').fill(g, TEAL)); stained(g, p, s);
      brush(`${s * 152},95,5 ${s * 260},86,6 ${s * 420},71,5`, { rough: 0.8 }).fill(g, BONE);
    }
    for (const [s, x, y, z, c, r] of [['X>O', -184, 126, 19, BONE, -0.1], ['no u', -183, 149, 18, SUN, 0.06]]) scrawl(g, s, x, y, z, c, r);
  }
  /* and the dark that has crept over them: from above, and from the side where the door is */
  const stained = (g, p, s) => p.within(g, (g) => { const o = { see: [-430, 90, 430, 700], len: [5, 20], w: 9 }; dark(g, s < 0 ? [-440, 40, -150, 40, -150, 106, -230, 98, -330, 92, -440, 84] : [150, 40, 440, 40, 440, 126, 300, 120, 220, 128, 150, 122], o); dark(g, s < 0 ? [-166, 60, -140, 60, -140, 760, -164, 760, -170, 560, -163, 330] : [150, 60, 190, 60, 188, 300, 195, 520, 182, 760, 150, 760], o); });
  /* across there is more of them to be seen, and on the side where the paper is going to hang nearly nothing else */
  function wideWalls(g) {
    for (const s of [-1, 1]) {
      const far = (s < 0 ? -L.l : L.r) + 30, p = form(`${s * 152},96! ${s * 420},68! ${s * Math.max(far, 460)},64! ${s * Math.max(far, 460)},1500! ${s * 140},900!`, { w: [2, 6], shade: s < 0 ? 0.2 : 2.6 }), e = Math.max(far, 460) + 20; p.draw(g, NIGHT, NIGHT);
      p.within(g, (g) => { const w = blot(s < 0 ? `-${e},60! -163,60! -158,300 -166,520 -160,676! -300,670 -${e},678!` : `${e},84! 440,90 300,106 190,118 184,300 190,520 178,672! 300,678 ${e},670!`); w.fill(g, TEAL); g.save(); w.clip(g); stained(g, p, s); if (s === L.dir) scratched(g); else if (far > 330) for (let i = 0; i < 12; i++) scratch(g, s * 236 + (i % 6) * 15 - 38 + (i > 5 ? 7 : 0), 500 + (i > 5 ? 52 : 0), i % 6 > 4); g.restore(); });
      for (let x = 262; x < far - 46; x += 210) form(`${s * x - 8},668! ${s * x + 8},668! ${s * x + 9},716! ${s * x - 9},716!`, { w: [2, 4] }).draw(g, TEAL, NIGHT);
      brush(`${s * 152},95,5 ${s * 260},86,6 ${s * 420},71,6 ${s * e},66,6`, { rough: 0.8 }).fill(g, BONE);
    }
    for (const [s, x, y, z, c, r] of [['X>O', -184, 126, 19, BONE, -0.1], ['no u', -183, 149, 18, SUN, 0.06]]) scrawl(g, s, x, y, z, c, r);
  }
  /* somebody has been waiting in here. In the colour of the wall, only darker: it has to be there when the light is on, and to be nothing at all when the paper hangs over it */
  const OLD = '#0a525b', scratch = (g, x, y, across) => (across ? brush(`${x - 80},${y + 30},4 ${x - 34},${y + 18},5 ${x + 4},${y + 6},3`) : brush(`${x},${y},4 ${x + 2},${y + 20},5 ${x - 1},${y + 40},3`)).fill(g, OLD);
  function scratched(g) {
    const q = L.paper, x = (q.x + q.w / 2 - L.cx) / L.S, z = Math.min(1.15, q.w / L.S / 300); g.save(); g.translate(x, 268); g.rotate(-0.05); g.scale(z, z);
    for (const a of [-38, 38]) { brush(`${a},-116,8 ${a + 3},0,11 ${a - 1},114,7`).fill(g, OLD); brush(`-116,${a},8 0,${a + 3},11 114,${a - 2},7`).fill(g, OLD); }
    for (const [a, b] of [[-78, -78], [0, 0], [78, -76]]) { brush(`${a - 24},${b - 24},8 ${a + 24},${b + 24},10`).fill(g, OLD); brush(`${a + 24},${b - 25},8 ${a - 24},${b + 23},10`).fill(g, OLD); } for (const [a, b] of [[-78, 78], [0, -78]]) brush(`${a},${b - 25},8 ${a - 25},${b},10 ${a},${b + 25},9 ${a + 25},${b},10 ${a},${b - 27},6`).fill(g, OLD); g.restore();
    // and this is all the paper there is. One sees it when he goes: it is never cut in two by the edge of the glass
    const e = L.dir * 286, y = L.h + 36 > 610 ? Math.min(L.h - 60, 590) : Math.max(520, L.h + 36); form(`${e - 40},${y - 30}! ${e + 40},${y - 30}! ${e + 40},${y - 18}! ${e - 40},${y - 18}!`, { w: [3, 5] }).draw(g, OLD, NIGHT); form(`${e - 30},${y - 14} ${e + 30},${y - 15} ${e + 31},${y + 14} ${e - 30},${y + 15}`, { w: [3, 5] }).draw(g, '#b88a52', NIGHT); form(`${e + 8},${y + 8}! ${e + 29},${y + 8}! ${e + 28},${y + 44} ${e + 20},${y + 38} ${e + 14},${y + 47} ${e + 8},${y + 40}`, { w: [2, 4] }).draw(g, BONE, NIGHT);
  }
  /* the door you came through, seen from outside. mostly other people's opinions */
  const noughts = (g) => { for (const q of [-13, 13]) { brush(`${q},-42,3 ${q + 1},0,4.4 ${q},42,2.6`).fill(g, BONE); brush(`-42,${q},3 0,${q + 1},4.4 42,${q},2.6`).fill(g, BONE); } for (const [x, y] of [[-27, -27], [0, 0]]) { brush(`${x - 8},${y - 8},3 ${x + 8},${y + 8},4`).fill(g, BLUE); brush(`${x + 8},${y - 8},3 ${x - 8},${y + 8},4`).fill(g, BLUE); } for (const [x, y] of [[27, -27], [-27, 27]]) brush(`${x},${y - 8},3 ${x - 8},${y},3.4 ${x},${y + 8},3 ${x + 8},${y},3 ${x},${y - 9},2`).fill(g, NIGHT); };
  /* a door in here ends a good way above the floor: that is how one sees that it is a stall and no locker, and whether somebody is in. foot: how high the door hangs over the lower edge of the glass, when he has gone back down (LOW). lock: how high the lock is */
  const foot = () => LOW() + (L.short ? 70 : 104), lock = () => foot() + (L.hU - foot()) * 0.4;
  /* the lock of a public door: a word and a colour. The colour and the bar are drawn by whoever turns it */
  const latchPlate = (g, y) => { form(`82,${y - 40}! 190,${y - 42}! 191,${y + 60}! 81,${y + 58}!`, { w: [2.4, 6] }).draw(g, BONE, NIGHT); oval(g, 138, y, 27, 27, NIGHT); for (const [x, q] of [[90, -33], [182, -34], [90, 25], [182, 24]]) oval(g, x, y + q, 2.2, 2.2, NIGHT); };
  const latch = (g, y, q) => { g.save(); g.translate(138, y); g.save(); g.beginPath(); g.arc(0, 0, 23, 0, TAU); g.clip(); g.fillStyle = HOT; g.fillRect(-24, -24, 48, 48); g.fillStyle = TEAL; g.fillRect(24 - q * 48, -24, 48, 48); g.restore(); BT.Type.text(g, q > 0.5 ? 'VACANT' : 'OCCUPIED', 0, 45, 20, q > 0.5 ? TEAL : HOT, { align: 'center' }); g.rotate(-q * Math.PI / 2); quad(g, [-8, -33, 8, -33, 7, 33, -7, 33], NIGHT); quad(g, [-4.4, -30, 4.4, -30, 3.6, 30, -3.6, 30], SUN); g.restore(); };
  /* the floor in front of the doors and under them. The same tiles whoever paints them, so that two pieces fit. Everything stands on it that a stall is made of: the foot of the porcelain, somebody's shoes, paper */
  const FLOOR = '#0b5660', SHADE = '#07323b';
  function floor(g, x0, x1) {
    const f = -foot(), far = f - 300; g.save(); g.beginPath(); g.rect(x0, f - 12, x1 - x0, 12 - f + 12); g.clip(); g.fillStyle = FLOOR; g.fillRect(x0, f - 12, x1 - x0, 30 - f); g.fillStyle = SHADE; g.fillRect(x0, f - 12, x1 - x0, 50);
    for (const y of [14, 38, 70, 112, 166, 234]) quad(g, [x0, f + y, x1, f + y, x1, f + y + 2 + y * 0.014, x0, f + y + 2 + y * 0.014], NIGHT);
    for (let k = -24; k <= 24; k++) { const at = (y) => k * 58 * (y - far) / 300; quad(g, [at(f - 12) - 1, f - 12, at(f - 12) + 1, f - 12, at(12) + 2.4, 12, at(12) - 2.4, 12], NIGHT); } g.restore();
  }
  /* the same tiles in front of him, where the paper lies that he has put down for you (src/ui/shop.js): w wide, and low is where the strip with your things begins. His tube reaches only as far as the middle of it.
     The hallway and Study Hall have the same floor (src/ui/rooms.js). o: base, pool its two colours, up how far up the light lies */
  function ground(g, w, h, low, o1 = {}) {
    I.seed(72500); g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); const e = low + 6, z = w / 414, far = -230 * z, o = { see: [0, 0, w, e], len: [6, 26], w: 9 }; g.save(); g.beginPath(); g.rect(0, 0, w, e); g.clip(); const up = (o1.up || 0) * e; g.fillStyle = o1.base || '#062a31'; g.fillRect(0, 0, w, e);
    blot([[0.5, -0.2], [0.9, 0.02], [1.02, 0.42], [0.84, 0.84], [0.5, 0.97], [0.16, 0.84], [-0.02, 0.42], [0.1, 0.02]].map(([x, y]) => `${w * x},${e * y - up}`).join(' '), { rough: 1.6 }).fill(g, o1.pool || '#0a434c');
    for (let y = 16 * z, d = 30 * z; y < e; y += d, d *= 1.16) quad(g, [0, y, w, y - 1, w, y + 1.2 + y * 0.004, 0, y + 1.8 + y * 0.004], NIGHT);
    for (let k = -14; k <= 14; k++) { const at = (y) => w / 2 + (k + 0.3) * 62 * z * (y - far) / (e * 0.55 - far); quad(g, [at(0) - 0.8, 0, at(0) + 0.8, 0, at(e) + 2, e, at(e) - 2, e], NIGHT); } g.restore();
    dark(g, [-20, -20, w + 20, -20, w + 20, 3, w * 0.6, 8, w * 0.3, 2, -20, 7], o); dark(g, [-20, low - 4, w * 0.3, low + 1, w * 0.66, low - 5, w + 20, low, w + 20, h + 20, -20, h + 20], o);
  }
  function stands(g, x, what) {                              // what one sees of a stall from outside, under its door
    const f = -foot(); I.seed(72700 + x); g.save(); g.translate(x, f);
    form('-34,-14! 34,-14! 33,2 44,20 46,32! -46,32! -44,20 -33,2!', { w: [2, 5] }).draw(g, BONE, NIGHT); blot('10,-16! 40,-16! 40,4 50,34! 22,34! 24,14').fill(g, NIGHT);
    const ball = (x, y, z, c) => { const q = form('-14,-3! -8,-14! 3,-11! 12,-14! 15,-2! 11,9! 0,12! -11,10!', { w: [1.6, 3.4], step: 3 }); g.save(); g.translate(x, y); g.scale(z, z); q.draw(g, c, NIGHT); dline(g, [[-7, -6, 0.6], [0, -1, 2], [8, -5, 0.6]], NIGHT); dline(g, [[-4, 6, 0.6], [1, 2, 1.6], [6, 5, 0.6]], NIGHT); g.restore(); };
    if (what === 'his') for (const q of [-1, 1]) { g.save(); g.translate(q * 78, 60); g.scale(q * 1.3, 1.3); quad(g, [-24, -90, 16, -90, 14, -16, -22, -16], NIGHT); const w = form('-34,0! -36,-16 -20,-30 6,-30! 26,-20 40,-8 40,0!', { w: [2, 5] }); w.draw(g, HOT, NIGHT); w.within(g, (g) => blot('-40,-10! 44,-12! 44,4! -40,4!').fill(g, BONE)); dline(g, [[-10, -24, 2], [4, -30, 2.4], [16, -20, 1]], BONE); g.restore(); }
    if (what === 'two') { ball(-96, 44, 1, BONE); ball(-70, 52, 0.8, BONE); ball(86, 46, 1.1, BONE); ball(112, 58, 0.72, BONE); oval(g, 62, 58, 12, 12, NIGHT); oval(g, 62, 57, 9.6, 9.6, HOT); dline(g, [[57, 54, 1], [60, 51, 2], [64, 50.6, 1]], BONE); }      // everything flies over the wall to him
    if (what === 'free') { form('54,4! 84,4! 96,46 100,84! 58,84! 58,46', { w: [2, 3.6] }).draw(g, BONE, NIGHT); for (const y of [22, 44, 64]) dline(g, [[58 + y * 0.02, y, 0.8], [92 + y * 0.08, y + 1, 1.8]], NIGHT); form('50,76! 108,76! 114,88 108,101! 50,101! 44,88', { w: [2.4, 5] }).draw(g, BONE, NIGHT); oval(g, 109, 88.5, 7, 12.6, NIGHT); oval(g, 109, 88.5, 5, 10, '#b88a52'); oval(g, 109, 88.5, 2, 4.4, NIGHT); }      // the paper got away
    g.restore();
  }
  function leaf(g, col) {                                    // a door, its shadow and its upper edge
    const H = L.hU, f = -foot(), d = form(`-196,${f}! -196,${-H}! 196,${-H}! 196,${f}!`, { w: [0, 0], rough: 0.6 }); d.draw(g, col, NIGHT); const e = f - (H + f) * 0.33;
    d.within(g, (g) => { K.fall(g, -72, lerp(-H, f, 0.24), 178, (H + f) * 0.42, [[1, 0.2], [1.36, 0.32], [1.8, 0.42]], [-206, -H - 4, 206, f + 6]); shade(`120,${-H - 4}! 210,${-H - 4}! 210,${f + 10}! 146,${f + 10}! 136,${e} 150,${lerp(e, -H, 0.4)} 134,${lerp(e, -H, 0.8)}`, { len: [8, 34], w: 10 }).fill(g, NIGHT); dark(g, [-210, -H - 4, 210, -H - 4, 210, -H + 22, 60, -H + 14, -90, -H + 24, -210, -H + 16], { len: [2, 8], w: 7, see: [-196, -H, 196, f] }); brush(`-184,${f - 20},2 -186,${(f - H) / 2},4 -184,${-H + 40},1.4`).fill(g, BONE); quad(g, [-200, f - 9, 200, f - 7, 200, f + 4, -200, f + 4], NIGHT); });
    return d;
  }
  const hinges = (g, c) => { const H = L.hU, f = foot(); for (const y of [-H + (H - f) * 0.2, -f - (H - f) * 0.14]) { form(`-196,${y - 26}! -158,${y - 26}! -150,${y - 12}! -150,${y + 12}! -158,${y + 26}! -196,${y + 26}!`, { w: [2, 5] }).draw(g, c, NIGHT); for (const d2 of [-14, 14]) oval(g, -168, y + d2, 4, 4, NIGHT); } };
  function bakeDoor(g) {
    const H = L.hU, f = foot(), k = (H - f) / 520, y = (q) => -H + 22 + q * k; g.translate(0, H / 2); I.seed(72000);
    leaf(g, HOT).within(g, (g) => {
      const T = (s, x, y, z, r, c, f) => scrawl(g, s, x, y, z * Math.min(1, k + 0.16), c, r, f);
      T('call Eddie', -52, y(88), 36, 0.05, SUN); T('do NOT call Eddie', -22, y(134), 31, -0.03, BONE); T('he answers', 34, y(172), 24, 0.06, NIGHT);
      T('here I sit', -112, y(244), 23, -0.08, NIGHT); T('behind on my math', -72, y(270), 23, -0.05, NIGHT); T('zeus was here', 40, y(446), 26, 0.06, BONE);
      if (!L.short) { g.save(); g.translate(-92, y(376)); g.rotate(-0.08); noughts(g); g.restore(); }      // an old game, never finished
    });
    hinges(g, TEAL); latchPlate(g, -lock()); scrawl(g, 'since 1987', 84, -lock() + 80, 26, SUN, -0.06);
  }

  // ============================================================ Eddie, in pieces
  /* a fingernail somebody has been biting */
  const nail = (x, y, a, l = 8, w = 7) => { const c = Math.cos(a), s = Math.sin(a), p = (u, v) => `${(x + u * c - v * s).toFixed(1)},${(y + u * s + v * c).toFixed(1)}`; return form(`${p(-l * 0.5, -w * 0.42)} ${p(-l * 0.62, 0)} ${p(-l * 0.5, w * 0.42)} ${p(l * 0.4, w * 0.5)}! ${p(l * 0.5, 0)} ${p(l * 0.4, -w * 0.5)}!`, { w: [1.7, 2.6], step: 2 }); };
  /* His left hand, which is on our right: the other one is this one in a mirror. Each is drawn where it touches something (0,0), and WRIST is where it comes out of the sleeve.
     grip   holds the coat open. The arm goes out behind the coat, so we see the inside of the hand: four fingers come round the edge towards us (and show their nails), the thumb comes over the top and lies on them
     clasp  holds the coat together over his belly: the back of the hand, the fingers go under the edge, the thumb lies on it
     open   the inside of the hand, nothing in it       pinch   the same hand: index finger behind the thing, and `tips`, the thumb, in front of it
     write  the back of the hand, the pen lies in the fork of the thumb, and `nib`, the index finger, on the pen */
  const WRIST = { grip: [3, -52], clasp: [56, 0], open: [43, 58], pinch: [43, 58], write: [60, 10] }, FRONT = { pinch: 'tips', write: 'nib' };
  const digit = (g, q, o = {}) => { BT.Figure.tube(g, q, BONE, { w: [1.7, 4.4], ink: NIGHT, blunt: o.blunt || 1.12, root: o.root || 0, round: o.round, step: 4 }); if (o.nail) { const n = q.length - 1, a = Math.atan2(q[n][1] - q[n - 1][1], q[n][0] - q[n - 1][0]) + (o.turn || 0), w = q[n][2]; nail(q[n][0] + Math.cos(a) * w * 0.18, q[n][1] + Math.sin(a) * w * 0.18, a, w * 0.74, w * 0.66).draw(g, BONE, NIGHT); } };
  /* shade: how far it goes round, or where it lies: next to a little finger it has to run out in a point, or it looks like a step in his hand */
  const mass = (g, q, shade) => BT.Figure.tube(g, q, BONE, { w: [1.8, 5.2], ink: NIGHT, step: 4, inside: (g, s, N) => { if (typeof shade === 'string') blot(shade, { rough: 0.5 }).fill(g, NIGHT); else BT.Figure.combed(g, s, N, shade, NIGHT, 5); } });
  /* the plaster on his ring finger goes all the way round, so it is on every picture of that hand. Across it from a to b, l long */
  const plaster = (g, a, b, l) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / d * l, y = (b[0] - a[0]) / d * l; form([a, b, [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]].map(([u, v]) => `${u.toFixed(1)},${v.toFixed(1)}!`).join(' '), { w: [1.2, 2.6], rough: 0.3, step: 2 }).draw(g, HOT, NIGHT); };
  const HANDS = {
    /* four fingers over the edge of the coat, the thumb is behind the cloth and not seen. k: how far each finger is off it */
    grip(g, k = [0, 0, 0, 0]) {
      mass(g, [[-14, -49, 24], [5, -44, 26], [19, -30, 26], [26, -9, 26], [20, 14, 24]], 0.4);
      blot('-24,-36! -6,-36 8,-33 15,-25! 17,-6 14,16 8,29! -8,29! -24,-12!', { rough: 0.3 }).fill(g, NIGHT);                         // the corner of the coat, in his fist
      const Y = [-20, -6.4, 7.6, 20], E = [-24, -34, -31, -20], X = [30, 32.4, 29.4, 24], T = [14, 14.6, 14, 12];
      for (let i = 3; i >= 0; i--) { const e = k[i] * (i ? 1 : 0.3); digit(g, [[X[i], Y[i] + 1.5, T[i]], [X[i] - 14, Y[i] - 0.6 - e, T[i] * 1.02], [E[i] + 16 + e * 2, Y[i] - 0.4 - e * 4, T[i] * 0.98], [E[i] + e * 6, Y[i] + 1 - e * 4.4, T[i] * 0.86]], { round: 1, nail: 1 }); if (i === 2) plaster(g, [-6 + e * 3, 0.2 - e * 3], [-6.4 + e * 3, 14.4 - e * 3], 12); }
      for (const [x, y] of [[20, -20], [21, -6], [18, 8]]) dline(g, [[x - 2, y - 5, 0.6], [x + 0.6, y - 0.5, 2.2], [x - 1.4, y + 4, 0.6]], NIGHT);
    },
    clasp(g) {
      const Y = [-13, -0.5, 11.6, 21.4], X = [24, 27, 25, 28], T = [14, 14.6, 14, 12];
      for (let i = 3; i >= 0; i--) digit(g, [[X[i], Math.min(Y[i], 14), T[i]], [4, Y[i] - 1, T[i] * 1.04], [-18, Y[i] + 1, T[i] * 0.94]]); plaster(g, [5, 4], [5, 18.4], 9);
      mass(g, [[60, 0, 27], [45, 0, 33], [28, 3, 42]], '20,26! 30,20 42,11.5 62,8! 62,40! 20,40!');
      for (let i = 0; i < 3; i++) dline(g, [[9, (Y[i] + Y[i + 1]) / 2 - 0.4, 2.6], [22, (Y[i] + Y[i + 1]) / 2 + 0.4, 0.6]], NIGHT);
      blot('-28,-22 -14,-34! -9,-16 -11,0 -8,14 -13,34! -27,34 -30,4', { rough: 0.5 }).fill(g, NIGHT); dline(g, [[-15, -30, 0.8], [-11.6, -14, 2.6], [-13.6, 2, 2.2], [-10.8, 15, 2.6], [-16, 31, 0.8]], TEAL);          // the edge of the coat, over his fingertips
      digit(g, [[42, -11, 17], [22, -26, 15.6], [2, -28, 14], [-15, -21, 11.4]], { root: 14, nail: 1 });
    },
    /* the inside of the hand, and the three that have nothing to do */
    palm(g, fan) {
      mass(g, [[46, 66, 26], [43, 48, 31], [37, 27, 38], [35, 14, 38]], '62,20! 56.5,30 53,42 51,56 51,70! 70,70! 70,20!');
      digit(g, [[49.4, 22, 13], [52.6 + fan * 2, -9, 12], [55 + fan * 5, -31, 9.6]], { root: 20 }); digit(g, [[39, 16, 13.4], [41 + fan, -22, 13], [39 + fan * 3, -48, 10.6]], { root: 16 }); digit(g, [[29, 16, 13.4], [27, -21, 13.2], [20 + fan, -46, 10.8]], { root: 16 });
      plaster(g, [35, -10], [46.6, -9.4], 8.6); for (const [x, y, a] of [[52.4, -9, 0.1], [41, -22, 0], [26.6, -21, -0.16]]) dline(g, [[x - 4, y + 1 - a * 6, 0.4], [x, y + 2.4, 1.8], [x + 4, y + 1 + a * 6, 0.4]], NIGHT);
      dline(g, [[25, 12, 0.6], [36, 15, 2.2], [48, 14, 0.6]], NIGHT);
    },
    open(g) {
      HANDS.palm(g, 1); digit(g, [[22, 20, 13.4], [10, -12, 13], [-1, -37, 10.6]], { root: 16 }); dline(g, [[5.4, -14, 0.4], [10, -10.6, 1.8], [14.6, -12.4, 0.4]], NIGHT);
      digit(g, [[36, 44, 18], [15, 29, 15.6], [-9, 18, 11.4]], { root: 22 }); dline(g, [[28, 24, 0.6], [32.6, 34, 2.4], [38, 46, 0.6]], NIGHT);
    },
    pinch(g) { HANDS.palm(g, 0); digit(g, [[25, 20, 13.4], [14, -12, 13.4], [6, -14, 12.4], [-1, -3, 10.4]], { root: 16 }); },
    tips(g) { digit(g, [[37, 44, 18], [18, 31, 16], [6, 18, 13.6], [0, 4, 11]], { root: 22, nail: 1 }); },
    write(g) {
      digit(g, [[28, 21, 12], [16, 33, 12.6], [5, 33, 10.6]]); digit(g, [[28, 18, 13.6], [10, 26, 13.4], [-3, 24, 11.4]]); plaster(g, [10, 19.4], [11, 33], 7);
      digit(g, [[24, 8, 14], [6, 16, 13.6], [-9, 13, 11.4]], { nail: 1 });
      digit(g, [[48, 2, 17], [26, -16, 15.4], [8, -17, 13.6], [-4, -5, 11]], { root: 0 });
      mass(g, [[64, 11, 26], [48, 8, 32], [31, 6, 38]], '24,26! 34,21 46,17 66,16! 66,40! 24,40!');
      for (const y of [6, 17]) dline(g, [[13, y + 1, 2.4], [25, y, 0.6]], NIGHT);
    },
    nib(g) { digit(g, [[27, -3, 14.4], [9, 1, 14], [-8, 8, 11]], { root: 14, nail: 1 }); },
  };
  function buildEddie() {
    const Q = {}; I.seed(73000);
    // ---- head, origin between the eyes
    Q.face = form('-47,-44 -52,0 -49,34 -40,70 -22,98 0,108 24,98 41,70 48,34 51,0 47,-44 0,-64', { w: [1.8, 6], shade: 0.6, rough: 0.8 });
    Q.faceSh = shade('26,-70! 30,-34 20,-8 14,20 18,46! 30,56 35,70 20,88 15,112! 60,112! 70,-70!'); Q.hollow = blot('-46,42! -30,50 -20,64 -25,80! -34,74 -44,62');
    Q.earL = form('-46,-8! -66,-22 -76,-2 -68,24 -50,30!', { w: [1.6, 4], shade: 2.4 }); Q.earR = form('46,-8! 66,-22 77,-2 68,24 50,30!', { w: [1.6, 5], shade: 0.8 }); Q.earIn = merge(blot('-52,-2! -62,-10 -68,2 -62,16 -54,18!'), blot('52,-2! 62,-10 68,2 62,16 54,18!')); Q.earLn = merge(brush('-52,-2,1 -64,-8,3 -66,8,2.4 -58,18,.6'), brush('52,-2,1 64,-8,3 66,8,2.4 58,18,.6'));
    Q.socket = merge(blot('-44,-8! -30,-18 -12,-14 -5,2! -8,20 -22,27 -38,23 -45,8!', { rough: 0.8 }), blot('44,-8! 30,-18 12,-14 5,2! 8,20 22,27 38,23 45,8!', { rough: 0.8 }));
    Q.bags = merge(brush('-43,25,.8 -29,36,5 -12,31,.8'), brush('-39,38,.8 -28,46,3.6 -15,42,.8')); Q.bagR = merge(brush('45,24,.8 31,36,5 16,31,.8'), brush('41,37,.8 31,45,3.4 20,42,.8'));      // he has seen things. Mostly from below
    Q.nose = form('-7,-6 -10,12 -17,30 -23,44 -17,58 -4,63 8,62 20,56 24,42 17,28 11,12 8,-6', { w: [1.6, 5], shade: 0.7, rough: 0.6 }); Q.noseSh = blot('12,-12! 8,20 20,40 12,54 14,68! 36,68! 36,-12!', { rough: 0.8 }); Q.noseTip = brush('-15,30,.8 -18.6,42,5 -14,54,.8'); Q.nostr = merge(brush('-13,57,1 -8,54,3.6 -3,58,1'), brush('7,57,1 12,53,3.6 17,55,1'));
    Q.stub = [[-25, 78], [-19, 86], [-10, 88], [-1, 88.5], [8, 87.5], [17, 84], [-14.5, 95], [-5.5, 96.5], [3.5, 96], [12, 93], [-9, 103], [0, 103.5]];      // three days, always
    Q.hat = form('-56,-26! -60,-62 -44,-104 -8,-126 34,-122 66,-106 92,-82 104,-56 96,-40 80,-44 70,-60! 62,-48 56,-26! 0,-20', { w: [2.4, 8], shade: 0.7, rough: 1 }); Q.hatSh = shade('8,-130! 38,-104 54,-82 60,-56 58,-20! 120,-20! 120,-130!'); Q.hatTip = brush('62,-98,1 84,-78,5.4 94,-60,1');
    Q.hatLn = merge(...['-40,-46,1 -42,-78,3.6 -26,-108,1', '-20,-46,1 -18,-82,3.6 -6,-116,1', '4,-46,1 8,-80,3.2 14,-110,.8'].map((s) => brush(s, { rough: 0.8 }))); Q.hatHi = brush('-51,-56,.8 -47,-86,7 -30,-108,.8');
    Q.brim = form('-60,-18! -62,-48! -30,-54 0,-55 32,-54 61,-48! 60,-18! 0,-12', { w: [2, 6], shade: 0.9 }); Q.brimLn = merge(...[-48, -34, -20, -6, 8, 22, 36, 49].map((x) => brush(`${x},-50,1.4 ${x + 1},-34,3.6 ${x},-17,1.4`, { rough: 0.5 }))); Q.pom = blot(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, r = i % 2 ? 19 : 12; return `${(104 + Math.cos(a) * r).toFixed(1)},${(-44 + Math.sin(a) * r).toFixed(1)}${i % 2 ? '!' : ''}`; }).join(' '));
    Q.hair = merge(...['-50,-26! -66,4 -60,40 -72,66! -56,58 -54,82! -46,54 -44,10!', '-40,-24! -44,-4 -34,8! -32,-10 -24,-22!', '46,-26! 62,6 58,44 70,72! 54,62 50,88! 42,56 42,8!', '28,-22! 40,-8 36,8! 24,-8 14,-20!', '-12,-20! -10,-4 0,6! 2,-8 8,-20!'].map((s) => blot(s, { rough: 0.8 })));
    /* the red pen he borrowed from the staff room for ever. 58 long, the point down */
    Q.pen = form('-3.6,-29! 3.6,-29! 3.8,17! 0,29! -3.8,17!', { w: [1.4, 3], rough: 0.3, step: 2 }); Q.penTop = blot('-4,-30! 4,-30! 4,-17! -4,-17!', { rough: 0.3 }); Q.penTip = blot('-1.9,23! 1.9,23! 0,30!', { rough: 0.2 });
    // ---- the porcelain, only seen once he is on his way through it
    Q.tank = form('-86,400! 86,400! 82,520! -82,520!', { w: [3, 8] }); Q.lid = form('-94,384! 94,384! 92,404! -92,404!', { w: [2, 6] }); Q.tankSh = shade('44,380! 100,380! 100,530! 50,530! 58,470 48,430');
    Q.bowl = form('-112,556 -84,528 0,518 84,528 112,556 96,598 62,640 46,668 50,730! -50,730! -46,668 -62,640 -96,598', { w: [3, 9] }); Q.bowlSh = shade('30,500! 130,500! 130,740! 20,740! 26,680 44,640 72,600 84,566');
    // ---- neck, shirt, pass
    Q.neck = form('-20,70! -22,120 -34,150! 38,150! 26,120 24,70!', { w: [1.6, 5] }); Q.neckSh = shade('-26,96! 30,84! 44,160! 6,160! 10,124 -6,112'); Q.apple = brush('-8,118,.8 -2,126,5 -9,136,.8');
    Q.shirt = form('-60,138! -30,140 0,166! 34,140 66,138! 78,420! 74,640! -74,640! -76,420!', { w: [2, 5] }); Q.shirtSh = shade('24,130! 90,130! 90,650! 30,650! 40,500 24,380 36,260'); Q.stripes = merge(...Array.from({ length: 10 }, (_, i) => brush(`-92,${186 + i * 44},12 0,${195 + i * 44},15 92,${186 + i * 44},12`, { rough: 0.9 })));
    Q.pass = form('-28,1! 29,0! 31,39! -28,40!', { w: [1.6, 4.4], rough: 0.5 });
    // ---- the coat, shut
    Q.shut = form('-30,150! -84,136 -112,168 -120,260 -126,430 -146,706! -60,722 0,712 60,722 146,706! 128,430 122,260 114,168 86,136 30,150! 0,176', { w: [3, 9], shade: 0.8, rough: 1.4 }); Q.shutLn = merge(brush('4,176,3 10,340,5 2,520,4 12,706,3'), brush('-60,180,1 -72,320,6 -70,520,1'), brush('66,190,1 78,320,5 76,480,1')); Q.shutHi = brush('-104,170,1 -115,290,8 -118,430,1');
    Q.colL = form('-14,168! -60,144 -92,96! -104,74! -72,82 -44,104 -26,134!', { w: [2, 6], shade: 2.2 }); Q.colR = form('14,168! 62,144 96,96! 110,72! 76,82 46,104 28,134!', { w: [2, 7], shade: 0.7 }); Q.colLin = merge(blot('-24,140! -46,108 -76,88! -60,108 -40,132!'), blot('26,140! 48,108 80,88! 62,108 42,132!'));
    Q.shoe = form('-34,0! -36,-16 -20,-30 6,-30! 26,-20 40,-8 40,0!', { w: [2, 5] }); Q.shoeSh = blot('-40,-10! 44,-12! 44,4! -40,4!');
    // the neighbour, upside down
    Q.sneak = form('-14,0! -18,-34 -30,-52 -26,-70 -6,-72 8,-58 14,-34 14,0!', { w: [2, 5.5], shade: 0.5 }); Q.sneakSole = blot('-32,-48! -30,-74 -6,-80 12,-62 18,-44! 10,-52 -4,-68 -22,-66 -26,-50!');
    Q.moth = [form('0,1! 4,-11 15,-17 21,-9 13,0!', { w: [1.4, 3], step: 2, rough: 0.4 }), form('0,0! 12,1 16,9 7,13 1,7!', { w: [1.4, 3], step: 2, rough: 0.4 })]; Q.burst = blot(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, r = i % 2 ? 14.6 : 19 + (i * 7 % 5) * 0.7; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}!`; }).join(' '), { rough: 0.5 }); Q.star = blot('0,-20! 5,-6! 20,-5! 8,4! 13,19! 0,10! -13,19! -8,4! -20,-5! -5,-6!', { rough: 0.6 });
    { const pts = (d) => Array.from({ length: 17 }, (_, j) => { const a = -2.1 + j / 16 * 7.1, r = 42 * (1 + j * 0.005); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 1.02).toFixed(1)},${(j === 0 || j === 16 ? 1.6 : 4.4) + d}`; }).join(' '), a = pts(0); Q.ring = brush(a, { rough: 0.8 }); Q.ringInk = brush(a.replace(/,([\d.]+)(?= |$)/g, (m, w) => ',' + (+w + 3.4)), { rough: 0.8 }); }
    Q.note = form('-62,-46! 58,-49! 62,44! -59,48!', { w: [1.8, 5], rough: 0.8 });
    return Q;
  }
  /* the wings of the coat, cut for this phone: black outside, red inside, and as wide as the glass lets them */
  function buildWings() {
    const { X, O, pins } = L, mid = (Math.abs(pins[0][0]) + Math.abs(pins[1][0])) / 2, W = {}; I.seed(75000);
    for (const s of [-1, 1]) {
      const p = (list) => list.map(([x, y, c]) => `${(s * x).toFixed(1)},${y}${c ? '!' : ''}`).join(' '), b = (list) => list.map(([x, y, w]) => `${(s * x).toFixed(1)},${y},${w}`).join(' ');
      W[s] = { out: form(p([[24, 206, 1], [60, 190], [X * 0.6, 180], [X - 2, 182], [X + 16, 194, 1], [O + 5, 262], [O + 12, 360], [O + 9, 480], [O + 24, 722, 1], [96, 716, 1], [66, 560], [46, 400], [32, 280, 1]]), { w: [2, 7], shade: s < 0 ? 2.4 : 0.8, rough: 1.2 }),
        lin: blot(p([[42, 236, 1], [64, 216], [X * 0.6, 205], [X - 4, 204, 1], [X + 7, 250], [O - 4, 310], [O - 1, 400], [O - 5, 500], [O + 8, 702, 1], [106, 696, 1], [80, 560], [60, 400], [50, 300, 1]]), { rough: 1 }),
        sh: join(I.feather(b([[O + 4, 232, 1], [O - 2, 330, 1], [O, 440, 1], [O + 8, 690, 1]]).replace(/,1(?= |$)/g, ''), { n: 30, len: [6, 19], w: 8, dir: s < 0 ? 0.1 : Math.PI - 0.1, flat: 1 }), brush(b([[mid - 4, 196, 3], [mid + 3, 290, 7], [mid - 2, 400, 9], [mid + 8, 560, 12], [mid + 16, 720, 14]])), brush(b([[X - 12, 214, 6], [X - 30, 236, 4.4], [X - 58, 252, 1]]))),
        fold: brush(b([[44, 222, 14], [49, 330, 18], [63, 470, 24], [89, 720, 34]])) };
    }
    return W;
  }
  /* The room is one picture without holes in it: tiles, light and partitions. Two pieces of it lie apart: `dark`, the same without the light, for the bad seconds of the tube, and `front`, the partition
     his neighbour hangs behind. All three on whole pixels, so that a piece lies on the picture without a seam. In small steps, for whoever has time */
  const patch = (x0, y0, x1, y1) => { const D = Stage.view.dpr, a = onStage(x0, y0), b = onStage(x1, y1), x = Math.floor(a.x * D), y = Math.floor(a.y * D), w = Math.ceil(b.x * D) - x, h = Math.ceil(b.y * D) - y; return { cv: I.canvas(w, h), x: x / D, y: y / D, w: w / D, h: h / D, D }; };
  const onto = (q, f) => { const g = q.cv.getContext('2d'), k = q.D * L.S; g.setTransform(k, 0, 0, k, (L.cx - q.x) * q.D, (L.st - q.y) * q.D); f(g); };
  function roomJobs() {
    if (room && room.done) return []; let r = null;
    return [() => { if (room) return; const D = Stage.view.dpr; r = room = { all: { cv: I.canvas(Math.round(L.W * D), Math.round((L.H + L.deep) * D)), x: 0, y: 0, w: L.W, h: L.H + L.deep, D }, done: false }; onto(r.all, bake); },
      () => { if (!r || room !== r) return; r.dark = patch(-196, 40, 196, 716); r.dark.cv.getContext('2d').drawImage(r.all.cv, -Math.round(r.dark.x * r.all.D), -Math.round(r.dark.y * r.all.D)); onto(r.all, (g) => bakeLight(g, 0, 7)); }, ...[7, 13].map((n) => () => { if (r && room === r) onto(r.all, (g) => bakeLight(g, n, n + 6)); }),
      () => { if (!r || room !== r) return; r.front = patch(-264, 30, -124, 280); for (const q of [r.all, r.dark, r.front]) onto(q, bakeWalls); r.done = true; }];
  }
  /* low: from there down lies the counter, and nobody sees it */
  /* the camera has moved, and the picture is no wider than the glass: the wall goes on, with the last column of it */
  function onward(g, q) { const a = -cam.x / cam.k, w = Math.abs(a) + L.W * (1 / cam.k - 1) + 2; g.drawImage(q.cv, 0, 0, 1, q.cv.height, q.x - w, q.y, w + 1, q.h); g.drawImage(q.cv, q.cv.width - 1, 0, 1, q.cv.height, q.x + q.w - 1, q.y, w + 1, q.h); }
  function lay(g, q, low) { if (!low || q.y + q.h <= low) { g.drawImage(q.cv, q.x, q.y, q.w, q.h); return; } const h = Math.min(q.cv.height, Math.ceil((low - q.y) * q.cv.height / q.h)); g.drawImage(q.cv, 0, 0, q.cv.width, h, q.x, q.y, q.w, h * q.h / q.cv.height); }

  /* What does not change about him is painted once as well, and after that it is only pushed around (he is cut with the scalpel: he has no line that boils). PART: what it is made of (shapes, or [x0, y0, x1, y1]), how it is painted, how much larger it gets */
  const parts = new Map(); let fine = 1;
  const bounds = (list) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const at = (x, y) => { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }; for (const q of list) { if (Array.isArray(q)) { at(q[0], q[1]); at(q[2], q[3]); } else for (const p of (q.out || q).v[0]) for (let i = 0; i < p.length; i += 2) at(p[i], p[i + 1]); } return [a - 1.5, b - 1.5, c + 1.5, d + 1.5]; };
  function part(key) {
    let p = parts.get(key); if (p) return p; const [of, paint, z = 1] = PART[key](), [a, b, c, d] = bounds(of), k = fine * z, cv = I.canvas((c - a) * k, (d - b) * k), g = cv.getContext('2d'); g.scale(k, k); g.translate(-a, -b); paint(g);
    p = { cv, x: a, y: b, w: cv.width / k, h: cv.height / k, k }; parts.set(key, p); return p;
  }
  /* y0, y1: only the stretch between them */
  function stamp(g, key, y0, y1) {
    const p = part(key); if (y0 === undefined) { g.drawImage(p.cv, p.x, p.y, p.w, p.h); return; }
    const a = Math.max(0, Math.round((y0 - p.y) * p.k)), b = Math.min(p.cv.height, Math.round((y1 - p.y) * p.k)); if (b > a) g.drawImage(p.cv, 0, a, p.cv.width, b - a, p.x, p.y + a / p.k, p.w, (b - a) / p.k);
  }
  /* for which glass, and how fine, all of this was painted */
  const scene = () => keyOf(Stage.view) + ',' + Stage.epoch; let made = '', madeAt = 0;
  function build() { if (made !== scene()) { strip(); made = scene(); madeAt = Stage.view.dpr; } L = plan(Stage.view); fine = L.S * madeAt; if (!Q) Q = buildEddie(); if (Q.key !== L.key) { Q.key = L.key; Q.wings = buildWings(); for (const s of [-1, 1]) { const j = S.jobs[s]; if (j && j.make) { const n = j.make(); j.pos = n.pos; j.rot = n.rot; j.el = n.el; } } } }      // turned while a hand was on its way: it goes on where things are now
  /* the glass has become finer or coarser since: whoever comes in gets new ones. Whoever is here already looks at the old ones, stretched */
  const fresh = () => { if (madeAt !== Stage.view.dpr) made = ''; build(); };
  const ready = () => { build(); if (!room || !room.done) I.toil(roomJobs()); };
  function strip() { if (room) { for (const k of ['all', 'dark', 'front']) if (room[k]) I.drop(room[k].cv); room = null; } if (door) { door.free(); door = null; } if (front) { I.drop(front); front = null; } parts.forEach((p) => I.drop(p.cv)); parts.clear(); }
  function free() { strip(); S.on = false; S.todo = []; bub = null; }

  /* All that is needed to come in here, as a list of small jobs. What is there already costs nothing, so it can be asked for as often as one likes */
  const COMING = 'peek fingers skull eye-1 eye1 nose hat pom pen stick grip collar shut leg tube tube0 shoe shirt neck cord pass wing-1 wing1 thread pin open pinch tips clasp write nib', GOING = 'bowl lip hat0';
  const partJobs = (list) => list.split(' ').map((key) => () => { part(key); }), rarity = (q) => { const T = q.kind === 'trinket' && BT.Rules && BT.Rules.TRINKETS[q.id]; return T ? T.rarity : null; };
  function stockJobs(list, shake, raise, later) {
    const big = L.z * L.S / 54, jobs = [], price = (q) => (q.price === undefined ? '' : q.price), how = (q) => (q.can === false ? 'dear' : '');
    for (const q of list) if (q && !q.sold) { const rar = rarity(q); if (later) jobs.push(() => { tag(price(q), 'dear', rar, big); tag(price(q), 'sold', rar, big); }); else jobs.push(() => { ware(q.kind, q.id, SMALL()); }, () => { ware(q.kind, q.id, LARGE()); grab(q.kind, q.id, -1); grab(q.kind, q.id, 1); }, () => { tag(price(q), how(q), rar, big); tag(price(q), 'on', rar, big); if (q.style && BT.Icons.has('style_' + q.style)) badge(q.style, !!q.fits, big); }); }
    if (shake) jobs.push(() => { slip(shake.price, later ? 'dear' : how(shake), big); slip(shake.price, 'on', big); }); if (raise) jobs.push(() => { slip(raise.price, later ? 'dear' : how(raise), big, true); slip(raise.price, 'on', big, true); }); return jobs;
  }
  const coming = (v) => [...roomJobs(), () => { ensureDoor(); }, () => { ensureHall(); }, ...partJobs(COMING), ...stockJobs(v.wares, v.shake, v.upgrade)];

  // ============================================================ what he sells. 64 unit box, 0,0 in the middle
  const WARE = {
    trinket(g, id) { BT.Icons.draw(g, id, 0, 0, 64, { palette: 'color' }); },
    /* a mark, already written on a piece of squared paper: that is how you try a pen */
    mark(g, id) {
      const f = form('-24,-29! 14,-31! 26,-20! 24,29! -22,31!', { w: [1.8, 5], rough: 0.7, step: 3 }); f.draw(g, BONE, NIGHT);
      f.within(g, (g) => { g.fillStyle = '#9fc3c3'; for (let x = -17.5; x < 26; x += 7.4) g.fillRect(x, -34, 1.1, 68); for (let y = -25; y < 32; y += 7.4) g.fillRect(-28, y, 56, 1.1); blot('14,-32! 27,-19! 13,-17!').fill(g, NIGHT); }); BT.Board.glyph(g, id, 1, 2, 46);
    },
    /* wrapped in the thing you get for having it */
    contraband(g, id) {
      const f = form('-29,-20! -8,-30! 6,-25! 27,-28! 31,8! 22,29! -4,25! -25,30! -31,6!', { w: [1.6, 5], rough: 1, step: 3 }); f.draw(g, SUN, NIGHT);
      f.within(g, (g) => { g.save(); g.rotate(-0.12); quad(g, [-40, -23, 40, -23, 40, -14, -40, -14], HOT); for (const y of [16, 22]) quad(g, [-40, y, 40, y, 40, y + 1.8, -40, y + 1.8], NIGHT); g.restore(); brush('-8,-30,1 -4,-12,2.4 -14,4,.8').fill(g, NIGHT); brush('22,29,1 18,14,2.4 26,2,.8').fill(g, NIGHT); });
      BT.Icons.draw(g, 'pocket_' + id, 0, 1, 52, { palette: 'color' });
    },
    /* two of yours that belong together now: 'a+b' */
    pair(g, id) { const [a, b] = id.split('+'); if (BT.Paper && b) BT.Paper.pair(g, a, b, 0, 0, 66, { palette: 'color' }); else BT.Icons.draw(g, a, 0, 0, 64, { palette: 'color' }); },
    /* one strip. It is most of the roll */
    tape(g) {
      if (BT.Icons.has('tape')) { BT.Icons.draw(g, 'tape', 0, 0, 62, { palette: 'color' }); return; }
      const ring = form('-27,-3 -21,-20 -5,-27 13,-24 25,-11 26,6 16,20 0,25 -17,20 -26,9', { w: [1.8, 5.4], step: 2.5 }); form('8,16! 34,22! 32,34! 27,29! 22,33! 6,27!', { w: [1.4, 4], step: 2 }).draw(g, SUN, NIGHT); ring.draw(g, SUN, NIGHT);
      ring.within(g, (g) => { blot('10,-30! 34,-20! 34,20! 4,34! 18,16 21,0 17,-14', { rough: 0.6 }).fill(g, NIGHT); }); brush('-20,-12,1 -12,-21,3.4 0,-24,1').fill(g, BONE); form('-12,-1 -8,-10 0,-13 9,-9 12,0 8,9 0,12 -8,8', { w: [1.4, 3], step: 2 }).draw(g, HOT, NIGHT); oval(g, 0, 0, 5.4, 5.6, NIGHT);
    },
  };
  /* everything is painted once per size and then only pushed around */
  const shelf = new Map();
  function sprite(key, w, h, px, paint) { let c = shelf.get(key); if (c) return c; const keep = I.boil; I.boil = 0; c = I.canvas(w * px, h * px); const q = c.getContext('2d'); q.scale(px, px); q.translate(w / 2, h / 2); I.seed(76000); paint(q); I.boil = keep; shelf.set(key, c); return c; }
  /* px: how many pixels from edge to edge. While it grows and swings it is always the same picture: SMALL as it hangs there, LARGE when somebody looks at it or holds it */
  const SMALL = () => L.z * fine, LARGE = () => L.z * fine * 1.16;
  const ware = (kind, id, px) => { px = Math.max(16, Math.ceil(px / 12) * 12); return sprite([kind, id, px].join(), 96, 96, px / 64, (q) => (WARE[kind] || WARE.trinket)(q, id)); };
  /* any of them, z units across, its middle at x, y */
  function thing(g, kind, id, x, y, z, px) { const c = ware(kind, id, px); g.drawImage(c, x - z * 0.75, y - z * 0.75, z * 1.5, z * 1.5); }
  function empty() { shelf.forEach((c) => I.drop(c)); shelf.clear(); }

  /* a price on a string. rar: a knickknack, and the end with the hole has the color of its highlighter (BT.Skin.RARE). how: '' | 'on' they are looking at it | 'dear' more than they have | 'sold'. In stage pixels, because it has to be read */
  function tag(price, how, rar, big) {
    const D = Stage.view.dpr, sold = how === 'sold', str = sold ? 'sold' : String(price), z = (sold ? 16 : 19) * big, cz = 15 * big, w = Math.round((sold ? 42 : 27 + 10.5 * str.length) * big) + (rar ? 4 : 0), h = Math.round(21 * big), key = ['tag', str, how, rar, big, D].join();
    const c = sprite(key, w + 12, h + 12, D, (g) => {
      const f = form(`${-w / 2 + 6},${-h / 2}! ${w / 2},${-h / 2 - 1}! ${w / 2 + 1},${h / 2}! ${-w / 2 + 5},${h / 2 + 1}! ${-w / 2 - 2},0!`, { w: [1.3, 3.4], rough: 0.4, step: 3 }), dark = how === 'dear'; f.draw(g, dark ? NIGHT : how === 'on' ? SUN : BONE, dark ? BONE : NIGHT);
      const mark = BT.Skin.RARE[rar]; if (mark) f.within(g, (g) => { quad(g, [-w / 2 - 4, -h, -w / 2 + 10, -h, -w / 2 + 11, h, -w / 2 - 4, h], NIGHT); quad(g, [-w / 2 - 4, -h, -w / 2 + 8.6, -h, -w / 2 + 9.6, h, -w / 2 - 4, h], mark); });
      g.font = `${z}px Thick`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = dark ? BONE : sold ? HOT : NIGHT; const tw = g.measureText(str).width, x = mark ? 4 : 0; if (sold) { g.textAlign = 'center'; g.fillText(str, x * 0.5 + 1, 1); return; }
      const all = tw + cz * 1.2, l = -all / 2 + x * 0.8 + 1; g.fillText(str, l, 1); g.drawImage(candy(Math.round(cz)), l + tw, -cz / 2, cz * 1.25, cz);
    });
    return { c, w: w + 12, h: h + 12 };
  }
  let sweets = {}; const candy = (z) => sweets[z] || (sweets[z] = BT.Skin.candy(z)); if (Stage.onResize) Stage.onResize((v, lost) => { if (lost) { sweets = {}; empty(); holdAt.clear(); } });      // every picture has come back empty
  /* red: the one that makes something better. An exam somebody has marked with red ink, and the letter on it is an A+ now */
  function slip(price, how, big, red) {
    const D = Stage.view.dpr, w = Math.round((red ? 69 : 62) * big), h = Math.round((red ? 58 : 50) * big);
    return { c: sprite(['slip', price, how, big, D, !!red].join(), w + 14, h + 14, D, (g) => {
      const dark = how === 'dear', f = form(`${-w / 2},${-h / 2 + 2}! ${w / 2 - 3},${-h / 2}! ${w / 2},${h / 2 - 3}! ${w * 0.2},${h / 2}! ${w * 0.1},${h / 2 - 3}! 0,${h / 2 + 1}! ${-w / 2 + 2},${h / 2 - 1}!`, { w: [1.4, 4], rough: 0.6, step: 3 }); f.draw(g, dark ? NIGHT : how === 'on' ? SUN : BONE, dark ? BONE : NIGHT);
      const z = 20 * big, cz = 17 * big, c = dark ? BONE : NIGHT; scrawl(g, red ? 'Upgrade' : 'Shake it', red ? -big : 0, -h * (red ? 0.23 : 0.21), (red ? 16.5 : 17) * big, c, -0.04); if (red) { const y = -h * 0.02; dline(g, [[-w * 0.36, y - 1.5, 1.2], [0, y, 3 * big], [w * 0.36, y - 2.5, 1.2]], HOT); } g.font = `${z}px Thick`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = c; const s = String(price), tw = g.measureText(s).width, l = -(tw + cz * 1.18) / 2; g.fillText(s, l, h * 0.23); g.drawImage(candy(Math.round(cz)), l + tw, h * 0.23 - cz / 2 - 1, cz * 1.25, cz);
    }), w: w + 14, h: h + 14 };
  }

  /* which way it plays: a small disc, r in stage pixels */
  function badge(style, fits, big) {
    const D = Stage.view.dpr, r = 10.5 * big, k = L.S, w = Math.ceil((r + 4 * k) * 2 + 4);
    return { c: sprite(['style', style, fits, big, D].join(), w, w, D, (g) => { oval(g, k, 1.4 * k, r + 3 * k, r + 3 * k, NIGHT); oval(g, 0, 0, r, r, fits ? SUN : BONE); BT.Icons.draw(g, 'style_' + style, 0, 0, r * 1.72, { palette: 'color', edge: false }); }), w };
  }

  // ============================================================ his head
  const ly0 = (ly, s, y) => clamp(ly + s * 2, y - 14, y + 11);
  /* how the pen lies in his hand, how far up he holds it, and where its point is then */
  const PEN = 0.95, PENAT = -4, NIB = [Math.sin(PEN - 0.06) * -(29 * 1.1 + PENAT), Math.cos(PEN - 0.06) * (29 * 1.1 + PENAT)];
  const redPen = (g, x, y, r, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); stamp(g, 'pen'); g.restore(); };
  /* what of his head never moves. The eyes, the brows and the mouth lie between these */
  const NEAR = 1.03 * 0.84;                                     // he comes closer now and then: a little finer than he is most of the time
  const PART = {
    /* (only as wide as he is: across, the wall beside him keeps the lamp) */
    gloom: () => { const w = L.half + 4, t = L.top - 4, b = (L.B - L.st) / L.S + 16, O = L.O; return [[[-w, t, w, b]], (g) => {
      I.seed(73300); const pen = (q, a, s1, w1) => { const S1 = I.hatch(q, { a, s: s1, w: w1, bow: 1.6, fray: 16, seed: 73301 + Math.round(s1 * 7 + a * 90 + w1) }); S1.fill(g, NIGHT); };
      for (const s of [-1, 1]) {
        const x = (v) => s * v, q = (...v) => v.map((n, i) => (i % 2 ? n : x(n))), edge = (v, o) => dark(g, q(...v), Object.assign({ see: [-w + 5, t + 5, w - 5, b + 30], len: [9, 30], w: 7 }, o));
        edge([w, t, 40, t, 92, t + 16, O * 0.72, t + 34, O - 22, 84, O - 8, 128, w, 134]); edge([w, 262, O - 2, 268, O - 10, 400, O - 13, 540, w, 560], { len: [7, 24], w: 6 });
        const c = (...v) => v.map(([X, Y]) => `${x(X)},${Y}!`).join(' '), up = s < 0 ? -0.95 : 0.95 - Math.PI; pen(c([O, 262], [O - 4, b], [66, b], [84, 452], [O * 0.62, 392], [O * 0.8, 300]), up, 9.5, 2.3); pen(c([O, 372], [O - 4, b], [O * 0.56, b], [O * 0.74, 448]), up + 0.62, 9, 2);
      }
      dark(g, [-w, b + 4, w, b + 4, w, b - 46, w * 0.55, b - 30, 0, b - 22, -w * 0.5, b - 31, -w, b - 48], { see: [-w, t, w, b - 8], len: [12, 46], w: 8 });
    }]; },
    pen: () => [[Q.pen, Q.penTop, Q.penTip], (g) => { Q.pen.draw(g, HOT, NIGHT); Q.penTop.fill(g, NIGHT); Q.penTip.fill(g, NIGHT); dline(g, [[-1.4, -12, 0.4], [-1.6, 2, 1.8], [-1.2, 14, 0.4]], BONE); }, 1.1],
    skull: () => [[Q.hair, Q.earL, Q.earR, Q.earIn, Q.earLn, Q.face, Q.socket, Q.bags, Q.bagR, [-79, 20, -61, 38]], (g) => {
      Q.hair.fill(g, NIGHT);
      Q.earL.draw(g, BONE, NIGHT); Q.earR.draw(g, BONE, NIGHT); Q.earIn.fill(g, HOT); Q.earLn.fill(g, NIGHT); oval(g, -70, 29, 9, 9, NIGHT); g.beginPath(); g.arc(-70, 29, 5.8, 0, TAU); g.lineWidth = 3.2; g.strokeStyle = SUN; g.stroke();
      Q.face.draw(g, BONE, NIGHT); Q.face.within(g, (g) => { for (const [x, y] of Q.stub) oval(g, x, y, 2, 2.2, NIGHT); Q.faceSh.fill(g, NIGHT); Q.hollow.fill(g, NIGHT); });
      Q.socket.fill(g, NIGHT); Q.bags.fill(g, NIGHT); Q.bagR.fill(g, BONE);
    }, NEAR],
    'eye-1': () => eyeball(-1), eye1: () => eyeball(1),
    nose: () => [[Q.nose, Q.nostr], (g) => { Q.nose.draw(g, BONE, NIGHT); Q.nose.within(g, (g) => { Q.noseSh.fill(g, NIGHT); Q.noseTip.fill(g, HOT); }); Q.nostr.fill(g, NIGHT); }, NEAR],
    hat: () => [[Q.hat, Q.brim, Q.brimLn], (g) => { Q.hat.draw(g, TEAL, NIGHT); Q.hat.within(g, (g) => { Q.hatSh.fill(g, NIGHT); Q.hatLn.fill(g, NIGHT); Q.hatHi.fill(g, BONE); Q.hatTip.fill(g, TEAL); }); Q.brim.draw(g, HOT, NIGHT); Q.brimLn.fill(g, NIGHT); }, NEAR],
    pom: () => [[Q.pom], (g) => { Q.pom.fill(g, NIGHT); g.translate(104, -44); g.scale(0.8, 0.8); g.translate(-104, 44); Q.pom.fill(g, SUN); }, NEAR],
    /* the hat without a head in it */
    hat0: () => [[Q.hat, Q.hatLn, Q.brim, Q.brimLn], (g) => { Q.hat.draw(g, TEAL, NIGHT); Q.hatLn.fill(g, NIGHT); Q.brim.draw(g, HOT, NIGHT); Q.brimLn.fill(g, NIGHT); }, 0.84],
    stick: () => [[[-4, -5, 35, 7]], (g) => { dline(g, [[-2, 0, 5.4], [32, 2, 5]], NIGHT); dline(g, [[0, 0, 2.4], [31, 2, 2.2]], BONE); }, NEAR],
    // hands
    grip: () => fist('grip', -62, -70, 52, 48), clasp: () => fist('clasp', -34, -44, 62, 40), pinch: () => fist('pinch', -14, -62, 66, 76), tips: () => fist('tips', -14, -12, 52, 58), open: () => fist('open', -22, -62, 74, 76), write: () => fist('write', -22, -34, 68, 46), nib: () => fist('nib', -22, -18, 42, 22),
    // the rest of him
    shoe: () => [[Q.shoe, [-20, -110, 18, -14]], (g) => { quad(g, [-20, -110, 18, -110, 16, -14, -20, -14], NIGHT); Q.shoe.draw(g, HOT, NIGHT); Q.shoe.within(g, (g) => Q.shoeSh.fill(g, BONE)); dline(g, [[-10, -24, 2], [4, -30, 2.4], [16, -20, 1]], BONE); }],
    shirt: () => [[Q.shirt], (g) => { Q.shirt.draw(g, TEAL, NIGHT); Q.shirt.within(g, (g) => { Q.stripes.fill(g, NIGHT); Q.shirtSh.fill(g, NIGHT); }); }],
    neck: () => [[Q.neck], (g) => { Q.neck.draw(g, BONE, NIGHT); Q.neck.within(g, (g) => { Q.neckSh.fill(g, NIGHT); }); }],
    cord: () => [[[-30, 137, 34, 225]], (g) => { dline(g, [[-26, 140, 2.6], [-14, 190, 2.6], [-4, 222, 2.6]], SUN); dline(g, [[30, 140, 2.6], [16, 190, 2.6], [4, 222, 2.6]], SUN); }],
    pass: () => [[Q.pass], (g) => { Q.pass.draw(g, BONE, NIGHT); scrawl(g, 'HALL', 1, 13, 16, HOT, 0, 'Thick'); scrawl(g, 'PASS', 1, 28, 15, HOT, 0, 'Thick'); }],
    collar: () => [[Q.colL, Q.colR, Q.colLin, [-100, 74, 104, 142]], (g) => { Q.colL.draw(g, NIGHT, NIGHT); Q.colR.draw(g, NIGHT, NIGHT); Q.colLin.fill(g, HOT); dline(g, [[-98, 78, 0.6], [-84, 108, 3], [-58, 140, 0.8]], BONE); dline(g, [[102, 78, 0.6], [90, 104, 3], [64, 138, 0.8]], TEAL); }],
    shut: () => [[Q.shut], (g) => { Q.shut.draw(g, NIGHT, NIGHT); Q.shutLn.fill(g, TEAL); Q.shutHi.fill(g, BONE); }],
    'wing-1': () => wing(-1), wing1: () => wing(1),
    // what hangs in the coat hangs on these
    pin: () => [[[-4.4, -4.4, 4.4, 4.4]], (g) => pin(g, 0, 0)], thread: () => [[[-4.4, -4.4, 4.4, 12]], (g) => { dline(g, [[0, 1, 2], [0.6, 11, 1.6]], NIGHT); pin(g, 0, 0); }],
    // next door
    leg: () => [[Q.sneak, Q.sneakSole, [-14, -8, 14, 60]], (g) => { quad(g, [-13, -8, 13, -8, 14, 60, -14, 60], NIGHT); quad(g, [-10, -6, 10, -6, 11, 60, -11, 60], BONE); dline(g, [[-10, 4, 3.6], [10, 4, 3.6]], HOT); Q.sneak.draw(g, TEAL, NIGHT); Q.sneakSole.fill(g, BONE); dline(g, [[-12, -18, 2.4], [8, -22, 2.4]], BONE); dline(g, [[-14, -28, 2.4], [6, -34, 2.4]], BONE); }, 0.9],
    tube: () => tubelight(BONE), tube0: () => tubelight(TEAL),
    // the way out
    bowl: () => [[Q.tank, Q.lid, Q.bowl], (g) => { Q.tank.draw(g, BONE, NIGHT); Q.tank.within(g, (g) => Q.tankSh.fill(g, NIGHT)); Q.lid.draw(g, BONE, NIGHT); dline(g, [[-70, 420, 7], [-46, 420, 6]], SUN); pot(g); oval(g, 0, RIM, 92, 28, NIGHT); }],
    lip: () => [[[-126, RIM, 126, 745]], (g) => { g.beginPath(); g.rect(-160, RIM, 320, 220); g.ellipse(0, RIM, 90, 27, 0, 0, TAU); g.clip('evenodd'); g.beginPath(); g.rect(-160, RIM, 320, 220); g.clip(); pot(g); }],
    // who looks over the door, in units of the glass. 0,0 is the upper edge of the door. peek is behind it, the fingers and the nose hang over it on this side
    peek: () => [[[-88, -128, 88, 32]], (g) => { I.seed(73500);
      for (const s of [-1, 1]) { form(`${s * 54},-44 ${s * 72},-50 ${s * 81},-34 ${s * 76},-10 ${s * 56},2`, { w: [2, 4.6] }).draw(g, BONE, NIGHT); oval(g, s * 67, -25, 7, 14, HOT); }
      form('-58,-50 58,-50 60,0 54,30 -54,30 -60,0', { w: [2, 5] }).draw(g, BONE, NIGHT); for (const s of [-1, 1]) { oval(g, s * 27, -18, 25, 19, NIGHT); oval(g, s * 27, -18, 19, 14.5, BONE); }
      const dome = form('-62,-62! -60,-90 -38,-114 0,-121 38,-112 60,-88 62,-62!', { w: [2.4, 5.4] }); dome.draw(g, TEAL, NIGHT); dome.within(g, (g) => { for (const x of [-34, -10, 16, 38]) dline(g, [[x * 0.6, -114, 0.6], [x * 1.05, -88, 3], [x * 1.1, -64, 1]], NIGHT); dline(g, [[-34, -107, 0.6], [-49, -90, 4], [-53, -70, 0.8]], BONE); });
      form('-65,-66! 65,-66! 66,-36! 0,-31 -66,-36!', { w: [2.4, 5] }).draw(g, HOT, NIGHT); for (let i = -4; i < 5; i++) dline(g, [[i * 13.4, -62, 1], [i * 13.4 + 1, -49, 3.6], [i * 13.4, -38 + Math.abs(i) * 0.3, 1]], NIGHT);
    }, L.U / L.S],
    fingers: () => [[[-162, -26, 162, 40]], (g) => { I.seed(73600);
      const nose = form('-9,-20! 9,-20! 13,0 18,16 10,30 -10,30 -18,16 -13,0', { w: [2.2, 4.8] }); nose.draw(g, BONE, NIGHT); nose.within(g, (g) => { quad(g, [8, -24, 30, -24, 30, 40, 11, 40], NIGHT); oval(g, -13, 17, 6, 11, HOT); }); for (const x of [-6, 5]) dline(g, [[x - 3, 25, 0.8], [x, 22.4, 2.6], [x + 3, 25, 0.8]], NIGHT);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (118 + (i - 1.5) * 19), y = 26 - Math.abs(i - 1.4) * 5 - (i > 2 ? 2 : 0); tube(g, [[x, -8, 18], [x, 8, 18], [x + s, y, 14]], BONE, { w: [2.4, 4.4], ink: NIGHT, blunt: 1.2, round: 1 }); oval(g, x + s, y + 1, 5.4, 6.4, NIGHT); oval(g, x + s, y + 0.8, 3.2, 4.2, BONE); if (i === 2) /* the ring finger: the little one is outside */ quad(g, [x - 9, -6, x + 9, -6, x + 9, 4, x - 9, 4], HOT); }
    }, L.U / L.S],
  };
  const fist = (key, ...box) => [[box], (g) => { I.seed(74000); HANDS[key](g); }];
  const eyeball = (s) => { const x = s * 25, r = s < 0 ? 16 : 17.5; return [[[x - r, 5 - r, x + r, 5 + r]], (g) => { g.beginPath(); g.ellipse(x, 5, r, r * 0.86, 0, 0, TAU); g.clip(); g.fillStyle = BONE; g.fillRect(x - 20, -15, 40, 40); dline(g, [[x + s * 17, 9, 3.6], [x + s * 11, 10.6, 2.8], [x + s * 7.4, 13.6, 0.8]], HOT); }, NEAR]; };
  const wing = (s) => { const w = Q.wings[s]; return [[w.out, w.fold], (g) => { w.out.black(g, NIGHT); w.lin.fill(g, HOT); g.save(); w.lin.clip(g); w.sh.fill(g, NIGHT); g.restore(); w.fold.fill(g, NIGHT); }]; };
  const tubelight = (c) => [[[-96, -4, 96, 19]], (g) => { quad(g, [-92, 0, 92, 0, 90, 17, -90, 17], NIGHT); quad(g, [-86, 4, 86, 4, 86, 12, -86, 12], c); quad(g, [-96, -4, -80, -4, -80, 19, -96, 19], NIGHT); quad(g, [80, -4, 96, -4, 96, 19, 80, 19], NIGHT); }];
  const RIM = 560, pot = (g) => { Q.bowl.draw(g, BONE, NIGHT); Q.bowl.within(g, (g) => Q.bowlSh.fill(g, NIGHT)); };

  function head(g, t, o) {
    const { lid, look } = o, black = [], shine = [], lines = [];
    if (o.pen) redPen(g, 60, -19, -0.42, 1.14);                     // behind his ear, where the staff room can see it
    stamp(g, 'skull'); g.fillStyle = TEAL;
    const eyes = [-1, 1].map((s) => {                           // half shut, one more than the other; they open for candy
      const x = s * 25, y = 5, r = s < 0 ? 16 : 17.5, l = clamp(lid + (s > 0 ? 0.1 : 0) + (s < 0 ? o.tic : 0) + (s > 0 ? o.squint * 0.5 : o.squint * 0.12), 0, 1), wide = o.wide, ry = r * (0.86 + wide * 0.16), ly = lerp(y - r - 4, y + r * 0.92, l);
      if (wide < 0.01) stamp(g, 'eye' + s); else { g.fillStyle = BONE; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); g.save(); g.clip(); dline(g, [[x + s * 17, y + 4, 3.6], [x + s * 11, y + 5.6, 2.8], [x + s * 7.4, y + 8.6, 0.8]], HOT); if (o.sweet && wide > 0.4) { g.translate(x, y + 1); g.rotate(t * 1.6 * s); g.drawImage(candy(24), -15, -12, 30, 24); } g.restore(); }
      if (!(o.sweet && wide > 0.4)) { const px = x + lerp(look.x * 8, -s * 8, o.cross), py = y + 3 + lerp(look.y * 5, 4, o.cross); black.push([px, py, 5.8 - wide * 1.4, 6 - wide * 1.4]); if (py - 8.6 > ly) shine.push([px - 2, py - 0.8, 1.9, 1.9]); }      // what sticks out of the eye is black on black
      lines.push([[x - 17, ly0(ly, -s, y), 1], [x, clamp(ly + 3, y - 18, y + 15), 5.4], [x + 17, ly0(ly, s, y), 1]]); if (l > 0.8) lines.push([[x - 12, y + 3.4, 1], [x, y + 7, 3.6], [x + 12, y + 3.4, 1]]); return [x, y, r, ry, ly, s];
    });
    if (black.length) ovals(g, black, NIGHT); if (shine.length) ovals(g, shine, BONE);
    /* the lids: as much of the eye as lies above a line that sags a little */
    g.beginPath(); for (const [x, y, r, ry, ly, s] of eyes) { const N = 14, at = []; for (let i = 0; i <= N; i++) { const a = -Math.cos(i / N * Math.PI), X = a * r, q = (24 - X) / 48, low = (1 - q) * (1 - q) * (ly + s * 2.5) + 2 * q * (1 - q) * (ly + 5) + q * q * (ly - s * 2.5), e = ry * Math.sqrt(Math.max(0, 1 - a * a)); at.push([x + X, y - e, clamp(low, y - e, y + e)]); } at.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y))); for (let i = N; i >= 0; i--) g.lineTo(at[i][0], at[i][2]); g.closePath(); } g.fillStyle = TEAL; g.fill();
    const bl = o.brow, br = o.brow + o.cock; lines.push([[-46, -10 - bl * 3, 1.4], [-34, -21 - bl * 6, 7], [-20, -21 - bl * 4, 7.4], [-8, -13 - bl, 2]], [[8, -16 - br * 2, 2.4], [20, -25 - br * 10, 7.6], [36, -24 - br * 9, 6.6], [47, -13 - br * 4, 1.4]]); strokes(g, lines, NIGHT);
    stamp(g, 'nose');
    mouth(g, t, o);
    stamp(g, 'hat'); g.save(); g.translate(104, -44); g.rotate(Math.sin(t * 1.9) * 0.16 + o.jerk * 0.6 + o.bob * 0.5); g.translate(-104, 44); stamp(g, 'pom'); g.restore();
  }
  /* it lives on one side of his face. bite: what you sell him goes in here first, between the lips and the teeth.
     lip: where the lower one is, from the middle of his mouth to the corner; row: his bottom teeth, as many as there is room for. The stick lies on them, behind the ones above */
  const lip = (x, op, sk) => { const u = (-14 + Math.sqrt(196 + 52 * (25 - x))) / 26, v = 1 - u; return v * v * (-6 - sk * 0.6) + 2 * u * v * (4 + op * 1.3) + u * u * (3 + op * 1.25); }, row = (op) => clamp((op - 4) * 0.8, 0, 4.6);
  function mouth(g, t, o) {
    const { talk } = o, op = Math.max(talk * 13 + o.grin * 7, o.bite * 15), sk = o.grin * 5, sad = o.sad; g.save(); g.translate(-2, 76);
    // a lollipop he did not pay for. It hangs over his lip, out of the dark between the two rows
    const open = op > 1.5, sx = 18, sy = open ? lip(sx, op, sk) - row(op) * 0.8 - 1.2 : lerp(-3, 1.6, sad), stick = () => { if (o.bite >= 0.3) return; g.save(); g.translate(sx, sy); g.rotate(0.3 + Math.sin(t * 2.1) * 0.1 + talk * 0.16); g.translate(open ? lerp(-7, -2.4, Math.min(1, op / 16)) : 0, -1); stamp(g, 'stick'); g.restore(); };
    if (op > 1.5) {
      const path = () => { g.beginPath(); g.moveTo(-26 - sk, -4 - sk); g.quadraticCurveTo(-4, 4, 25, -6 - sk * 0.6); g.quadraticCurveTo(18, 4 + op * 1.3, -2, 3 + op * 1.25); g.quadraticCurveTo(-20, 2 + op, -26 - sk, -4 - sk); g.closePath(); }; path(); g.lineJoin = 'round'; g.lineWidth = 4.6; g.strokeStyle = NIGHT; g.stroke(); g.fillStyle = NIGHT; g.fill(); g.save(); path(); g.clip(); if (op > 9) oval(g, 2, 3 + op * 1.2 - row(op), 13, 6, HOT); const d = row(op); if (d) [-9, -1, 7, 14.6].forEach((x, i) => { g.fillStyle = BONE; g.fillRect(x - 3.4, lip(Math.max(x, -2), op, sk) - d - (i === 1 ? 0.8 : 0), 6.8, 12); }); g.restore(); stick(); g.save(); path(); g.clip(); teeth(g, o.bite < 0.3 ? sy - 4.4 : 9); g.restore();
      dline(g, [[-30 - sk, -8 - sk * 1.4, 0.8], [-27 - sk, -3 - sk, 4], [-30 - sk, 3 - sk, 0.8]], NIGHT);
    } else { stick(); dline(g, [[-29, lerp(-6, 5, sad), 1], [-22, 0, 3.6], [-4, 2, 4.2], [14, lerp(-2, 1, sad), 3.6], [26, lerp(-8, 5, sad), 1.2]], NIGHT); } g.restore();
  }
  /* the last one has made room for the stick: nothing of it is lower than most */
  const teeth = (g, most) => [[-19, 9, 8], [-9.6, 9, 10], [1, 10, 12], [15, 8, Math.max(0, Math.min(8, most + 6))]].forEach((q, i) => { g.fillStyle = i === 1 ? SUN : BONE; g.fillRect(q[0] - q[1] / 2, -6, q[1], q[2]); });

  // ============================================================ his hands. Two, whatever he is doing
  /* A job is what one of them is up to: keyframes in his own units with x counted outwards from the middle, so that both sides can do everything.
     pos and rot are for F.track, and so is el, where his elbow is: a hand goes on where the forearm points. pose says which drawing; `has` when something is in it; at: [[seconds, what happens]].
     A hand lets go of the coat and is an open one next to it; it takes hold of it the same way */
  const track = (u, k) => BT.Figure.track(u, k), rest = -0.45, ARM = 78, off = () => [L.X - 24, HOLD - 92], bent = () => [L.X - 34, HOLD + 34];                    // ARM: shoulder to elbow, and elbow to wrist
  const JOB = {
    /* off its pin (what hangs high from below, what hangs low from above: then his elbow has to swing out and round, or the sleeve would cross the hand), up into the light, over to you with a straight arm */
    give(s, o) {
      const [a, y] = L.pins[o.slot], x = Math.abs(a), low = y > 300, far = x > L.X * 0.7, r = low ? -2.6 : far ? 1.3 : -0.8, el = low ? [lerp(60, x, 0.7) + 14, y - 118] : far ? [x - 84, y + 74] : [x + 104, y + 56];
      return { dur: 1.05, out: 0.76, has: [0.17, 0.76], o, hang: (u) => 0.5 * Math.sin((u - 0.2) * 13) * Math.exp(-(u - 0.17) * 4),
        pos: [[0, off()], [0.05, [lerp(off()[0], x, 0.3), lerp(off()[1], y, 0.3)], true], [0.14, [x, y - 1], true], [0.19, [x, y + 5]], [0.35, [122, 104], true], [0.44, [122, 112]], [0.58, [123, 112]], [0.67, [134, 88]], [0.75, [92, 318], true], [0.83, [86, 338]], [1.05, off()]],
        rot: [[0, 0.4], [0.14, r, true], [0.19, r], [0.36, 0.12, true], [0.58, 0.06], [0.67, 0.35], [0.75, -2.5, true], [0.86, -2.45], [1.05, 0.4]],
        el: [[0, bent()], [0.14, el, true], [0.185, el], ...(low ? [[0.2, [x + 80, 190]], [0.22, [x * 0.45 + 186, 204]], [0.24, [x * 0.2 + 198, 218]]] : []), [0.35, [170, 226], true], [0.58, [170, 228]], [0.67, [174, 206]], [0.75, [116, 218], true], [0.86, [112, 226]], [1.05, bent()]], pose: (u) => (u < 0.03 ? 'grip' : u < 0.135 ? 'open' : u < 0.76 ? 'pinch' : u < 1.02 ? 'open' : 'grip') };
    },
    take(s, o) {
      return { dur: 1.2, arrive: 0.28, has: [0.28, 0.86], o, hang: (u) => (u < 0.4 ? -0.5 * (0.4 - u) / 0.12 : u < 0.66 ? lerp(0, 1.25, smooth(0.38, 0.45, u)) : 1.25 * (1 - smooth(0.62, 0.72, u))),
        pos: [[0, off()], [0.1, [114, 234], true], [0.26, [110, 240]], [0.31, [108, 230], true], [0.44, [36, 247], true], [0.62, [36, 248]], [0.71, [96, 226]], [0.78, [130, 196]], [0.87, [86, 124], true], [0.94, [66, 116]], [1.2, off()]],
        rot: [[0, 0.4], [0.1, 0.2, true], [0.3, 0.2], [0.44, -0.1, true], [0.62, -0.1], [0.78, 0.4], [0.87, -0.45, true], [0.96, -0.6], [1.2, 0.4]],
        el: [[0, bent()], [0.1, [152, 342], true], [0.3, [150, 340]], [0.44, [124, 352], true], [0.62, [124, 352]], [0.71, [142, 340]], [0.78, [164, 306]], [0.87, [160, 214], true], [0.96, [150, 206]], [1.2, bent()]], pose: (u) => (u < 0.03 ? 'grip' : u < 0.27 ? 'open' : u < 0.86 ? 'pinch' : u < 1.16 ? 'open' : 'grip'), at: [[0.47, 'bite'], [0.86, 'toss']] };
    },
    /* the one that holds the paper, by its corner: thumb on it, finger behind it */
    hold(s, o) {
      return { dur: 1.55, arrive: 0.28, out: 1.24, has: [0.28, 1.24], paper: true, o, hang: () => 0,
        pos: [[0, off()], [0.1, [106, 234], true], [0.26, [102, 242]], [0.34, [54, 283], true], [1.06, [54, 285]], [1.14, [78, 244]], [1.22, [70, 334], true], [1.3, [68, 350]], [1.55, off()]],
        rot: [[0, 0.4], [0.1, 0.2, true], [0.26, 0.1], [0.34, -0.5, true], [1.06, -0.5], [1.14, 0], [1.22, -1, true], [1.3, -1.1], [1.55, 0.4]],
        el: [[0, bent()], [0.1, [150, 340], true], [0.26, [148, 344]], [0.34, [160, 346], true], [1.06, [160, 346]], [1.14, [142, 320]], [1.22, [170, 330], true], [1.3, [168, 330]], [1.55, bent()]], pose: (u) => (u < 0.03 ? 'grip' : u < 0.27 ? 'open' : u < 1.24 ? 'pinch' : u < 1.5 ? 'open' : 'grip') };
    },
    /* the one that writes. The point of the pen is on the line while there is one to draw */
    write(s, o) {
      const p = o.at || [34, 344];                              // the middle of the new letter, x in the picture and not outwards
      const q = (x, y) => [s * (p[0] + x - NIB[0]), p[1] + y - NIB[1]], z = [q(-19, -28), q(23, -48), q(-14, 16), q(0, -17), q(13, 16), q(9, 5)];
      return { dur: 1.5, has: [0.36, 1.2], penned: true, o, hang: () => 0,
        pos: [[0, off()], [0.3, [60, 166], true], [0.38, [58, 168]], [0.5, z[0], true], [0.62, z[1], true], [0.73, z[2]], [0.77, z[3], true], [0.82, z[4], true], [0.86, z[5]], [0.98, z[4]], [1.18, [58, 168], true], [1.24, [60, 166]], [1.5, off()]],
        rot: [[0, 0.4], [0.27, 0.4, true], [0.271, 0.2], [0.38, 0.2], [0.5, -0.06], [0.98, -0.06], [1.18, 0.2, true], [1.259, 0.2], [1.26, 0.4], [1.5, 0.4]],
        el: [[0, bent()], [0.27, [164, 226], true], [0.38, [164, 226]], [0.5, [158, 292], true], [0.98, [160, 294]], [1.18, [164, 226], true], [1.26, [164, 226]], [1.5, bent()]], pose: (u) => (u < 0.03 ? 'grip' : u < 0.27 ? 'open' : u < 1.26 ? 'write' : u < 1.46 ? 'open' : 'grip'), at: [[0.5, 'strike'], [0.74, 'letter']] };
    },
  };
  /* where a hand is right now. c: how far the coat is open */
  function handAt(s, t, c) {
    const j = S.jobs[s], sh = S.shake * (s > 0 ? 1 : -1), shut = c < 0.45, idle = { x: lerp(s < 0 ? 28 : 24, L.X, c) + Math.sin(t * 41) * 5 * sh, y: lerp(s < 0 ? 306 : 340, HOLD, c) + Math.sin(t * 1.1 + s) * 1.4 + Math.sin(t * 37 + s) * 7 * S.shake, r: shut ? -0.55 : rest, pose: shut ? 'clasp' : 'grip', busy: 0, z: lerp(66, 15, c) };
    if (!j) return idle; const u = j.u, pose = j.pose(u); if (pose === 'grip') return idle; const p = track(u, j.pos);
    return { x: p[0], y: p[1], r: track(u, j.rot), pose, busy: Math.max(0.12, Math.min(smooth(0.03, 0.11, u), 1 - smooth(j.dur - 0.12, j.dur - 0.03, u))), el: track(u, j.el), z: idle.z };
  }
  /* sleeve, cuff and hand. An arm that only holds the coat finds its own elbow */
  function arm(g, s, h, t, mid) {
    const q = WRIST[h.pose], c = Math.cos(h.r), n = Math.sin(h.r), wx = h.x + q[0] * c - q[1] * n, wy = h.y + q[0] * n + q[1] * c, ax = 60, ay = SUNK + 146;
    const dx = wx - ax, dy = wy - ay, d = Math.hypot(dx, dy) || 1, ex = h.el ? h.el[0] : (ax + wx) / 2 + dy / d * h.z, ey = h.el ? h.el[1] : (ay + wy) / 2 - dx / d * h.z, ux = wx - ex, uy = wy - ey, ul = Math.hypot(ux, uy) || 1;
    const A = [[ax - 8, ay + 4, 62], [lerp(ax, ex, 0.6), lerp(ay, ey, 0.6), 60], [ex, ey, 54]], B = [[lerp(ex, wx, 0.6), lerp(ey, wy, 0.6), 47], [wx, wy, 42]];
    g.save(); g.scale(s, 1); if (h.el) { sleeve(g, A); oval(g, ex, ey, 27, 27, NIGHT); if (mid) { g.save(); g.scale(s, 1); mid(); g.restore(); } }       // the upper arm is behind his hand, the end of the sleeve round its wrist
    g.save(); g.translate(h.x, h.y); g.rotate(h.r); const idle = h.pose === 'grip'; const w = idle && S.coat > 0.9 ? drum(t, s) : null; if (w) { I.seed(74000); HANDS.grip(g, w); } else stamp(g, h.pose); if (idle) goo(g, t + s); g.restore();
    sleeve(g, h.el ? [[lerp(ax, ex, 0.96), lerp(ay, ey, 0.96), 54], [ex, ey, 54]].concat(B) : A.concat(B));
    // the end of the sleeve, and the light along the top of it
    const nx = -uy / ul, ny = ux / ul, e = (k, v) => [wx + ux / ul * k + nx * v, wy + uy / ul * k + ny * v]; dline(g, [[...e(-2, -20), 1], [...e(5, 0), 5], [...e(-2, 20), 1]], h.busy ? BONE : TEAL);
    const up = ny < 0 ? 1 : -1; if (S.coat < 0.6 || h.busy > 0.1) dline(g, [[lerp(ax, ex, 0.5) + nx * up * 22, lerp(ay, ey, 0.5) + ny * up * 22, 0.6], [ex + nx * up * 20, ey + ny * up * 20, 3.6], [lerp(ex, wx, 0.7) + nx * up * 17, lerp(ey, wy, 0.7) + ny * up * 17, 0.8]], BONE);
    g.restore();
  }
  /* K.tube with one color and no contour: one fill */
  function sleeve(g, q) {
    const s = I.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: false })), false, 5), N = I.normals(s, false), n = s.length, e = s[n - 1], h = e[2] * 0.5, a0 = Math.atan2(N[n - 1][1], N[n - 1][0]); g.beginPath();
    for (let i = 0; i < n; i++) g.lineTo(s[i][0] + N[i][0] * s[i][2] * 0.5, s[i][1] + N[i][1] * s[i][2] * 0.5); for (let k = 1; k < 8; k++) { const a = a0 + Math.PI * k / 8, f = Math.sin(Math.PI * k / 8) * h * -0.65; g.lineTo(e[0] + Math.cos(a) * h - N[n - 1][1] * f, e[1] + Math.sin(a) * h + N[n - 1][0] * f); }
    for (let i = n - 1; i >= 0; i--) g.lineTo(s[i][0] - N[i][0] * s[i][2] * 0.5, s[i][1] - N[i][1] * s[i][2] * 0.5); g.closePath(); g.fillStyle = NIGHT; g.fill();
  }
  /* waiting for you to make up your mind: four fingers, one after the other, on his own lapel */
  function drum(t, s) {
    const u = (t + (s > 0 ? 3.1 : 0)) % 6.2; if (u > 0.78 || Stage.calm) return null; return [0, 1, 2, 3].map((i) => { const v = (u - (3 - i) * 0.13) / 0.36; return v > 0 && v < 1 ? Math.sin(v * Math.PI) : 0; });
  }
  /* and once more what is in front of the thing he holds: the thumb, or the finger that lies on the pen */
  function tips(g, s, h) {
    const q = FRONT[h.pose]; if (!q) return; g.save(); g.scale(s, 1); g.translate(h.x, h.y); g.rotate(h.r); stamp(g, q); g.restore();
  }
  /* the reason for the name */
  function goo(g, t) { const d = 11 + Math.sin(t * 1.3) * 4; g.save(); g.translate(-23, 24); g.rotate(-rest); const drop = (a, b, c, rx, ry, col) => { g.beginPath(); g.moveTo(a / 2, 0); g.quadraticCurveTo(1.2 + b - (a + c) / 4, d * 0.42, c / 2, d); g.lineTo(-c / 2, d); g.quadraticCurveTo(1.2 - b + (a + c) / 4, d * 0.42, -a / 2, 0); g.closePath(); g.moveTo(rx, d + 2); g.ellipse(0, d + 2, rx, ry, 0, 0, TAU); g.fillStyle = col; g.fill(); }; drop(5, 2, 4, 4.6, 5.6, NIGHT); drop(3, 1.1, 2.6, 3, 4, SUN); g.restore(); }

  // ============================================================ the rest of him
  /* cloth on one side: it breathes, it shakes, and it folds shut towards the middle */
  const cloth = (s, t) => { const c = lerp(0.3, 1, S.coat), k = S.sag[s]; return (x, y, p) => { const d = clamp((y - 240) / 460), u = clamp((s * x - 50) / (L.X - 50)); p[0] = s * 22 + (x - s * 22) * c + (Math.sin(t * 1.2 + y * 0.012 + s) * 5 + (S.shake ? Math.sin(t * 40 + y * 0.05) * 9 * S.shake : 0)) * d - s * k * u * 9 * (1 - d); p[1] = y + (1 - S.coat) * u * 34 + k * u * 13 * (1 - d); }; };
  const pinAt = (i, warp, p) => { const q = L.pins[i]; warp(q[0], q[1], p); return p; };
  /* what is still on his coat on one side. The one they are looking at comes last, on a burst of its own */
  /* lit: the counter is up, and all of it hangs on top of the strokes of the dark (gloom). What they can not pay for has a black label */
  function wares(g, s, t, warp, lit) {
    const c = clamp(S.coat * 1.6 - 0.6), p = [0, 0], big = L.z * L.S / 54, list = !s ? [7] : s < 0 ? [0, 1, 2, 8] : [3, 4, 5, 6]; if (c < 0.03) return; list.sort((a, b) => (a === S.sel) - (b === S.sel));
    for (const i of list) {
      const w = hangs(i); if (!w || !!S.night !== !!lit) continue; pinAt(i, warp, p); const on = w.up, z = L.z, how = w.sold ? 'sold' : i === S.sel ? 'on' : w.can ? '' : 'dear';
      g.save(); g.translate(p[0], p[1]); g.rotate(w.a); const k = w.k * c; g.scale(k, k);
      if (i > 6) {
        const q = slip(w.price, how, big, i === 8), f = 1 / L.S * (1 + on * 0.1), deep = clamp((L.B - L.st) / L.S - L.pins[i][1] - 8 - z * 0.36 - q.h / 2 / L.S - 4, 0, Math.max(0, 78 - L.S * 100)); g.translate(0, 8 + z * 0.36 + deep); g.rotate(-0.05); g.drawImage(q.c, -q.w / 2 * f, -q.h / 2 * f, q.w * f, q.h * f); if (i === 8) redPen(g, q.w * 0.5 * f - 12, 20 * L.z / 66, 0.62, 0.84 * L.z / 66); g.translate(0, -q.h / 2 * f + 9); stamp(g, 'pin');
      } else {
        if (on > 0.02 && !w.gone) { g.save(); g.translate(0, 8 + z / 2); g.rotate(t * 0.16 + i); const f = z / 27 * outBack(on); g.scale(f, f); Q.burst.fill(g, NIGHT); g.scale(0.9, 0.9); Q.burst.fill(g, S.night ? BONE : SUN); g.restore(); }
        if (!w.gone) { stamp(g, 'thread'); thing(g, w.kind, w.id, 0, 8 + z / 2, z * (1 + on * 0.16), on > 0.3 ? LARGE() : SMALL()); }
        if (!w.gone && w.style && BT.Icons.has('style_' + w.style)) { const q = badge(w.style, w.fits, big), f = 1 / L.S; g.save(); g.translate(z * 0.4, 8 + z * 0.06); g.rotate(-w.a); g.drawImage(q.c, -q.w / 2 * f, -q.w / 2 * f, q.w * f, q.w * f); g.restore(); }      // which way it plays. Yellow: like something of yours
        if (w.ring > 0.02) { g.save(); g.translate(0, 8 + z / 2); const f = z / 72 * (1.5 - 0.5 * outBack(w.ring)); g.scale(f, f); Q.ringInk.fill(g, NIGHT); Q.ring.fill(g, SUN); g.restore(); }
        const q = tag(w.price, how, w.rar, big), f = 1 / L.S; g.save(); g.translate(w.sold ? 0 : z * 0.08, w.sold ? 26 : 13 + z * (1.02 + on * 0.08)); g.rotate((i % 2 ? 0.1 : -0.09) - w.a * 0.6); if (w.sold) dline(g, [[0, -24, 1.4], [0, -q.h / 2 * f + 8, 1.4]], NIGHT); g.drawImage(q.c, -q.w / 2 * f, -q.h / 2 * f, q.w * f, q.h * f); g.restore(); if (w.gone || on > 0.02 || w.ring > 0.02) stamp(g, 'pin');      // otherwise it is on the thread
      }
      g.restore();
    }
  }
  const hangs = (i) => (i === 7 ? S.slip : i === 8 ? S.raise : S.wares[i]), flat = (x, y, p) => { p[0] = x; p[1] = y; };      // what hangs on his shirt does not move with the coat
  const pin = (g, x, y) => { oval(g, x, y, 4.4, 4.4, NIGHT); oval(g, x - 0.3, y - 0.3, 2.6, 2.6, BONE); };
  /* every ware is a pendulum of its own */
  function swing(t, dt) {
    const go = (w, i) => { if (!w) return; const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let k = 0; k < n; k++) { w.v += (-(i > 6 ? 90 : 40) * Math.sin(w.a - 0.035 * Math.sin(t * 1.5 + i * 1.7)) - 3.3 * w.v + S.coatV * (i % 2 ? 6 : 5) * (i > 2 && i < 7 ? -1 : 1) + S.shake * 90 * Math.sin(t * 34 + i * 2)) * h; w.a = clamp(w.a + w.v * h, -0.9, 0.9); } w.up += ((i === S.sel ? 1 : 0) - w.up) * (1 - Math.pow(0.000001, dt)); w.ring = (w.ring || 0) + ((S.glow.includes(i) ? 1 : 0) - (w.ring || 0)) * (1 - Math.pow(0.000004, dt)); w.k += (1 - w.k) * (1 - Math.pow(0.00004, dt)); };
    S.wares.forEach(go); go(S.slip, 7); go(S.raise, 8);
  }

  function body(g, t, o) {
    const br = Math.sin(t * 1.5), c = o.coat, H = { [-1]: handAt(-1, t, c), 1: handAt(1, t, c) };
    const low = S.under > 1 && !S.swirl ? L.B / L.S - L.st / L.S + 14 : 1e9, still = Math.abs(c - 1) < 0.004 && Math.abs(S.cv || 0) < 0.05 && S.shake < 0.01;
    if (low > 1e8) for (const s of [-1, 1]) { g.save(); g.translate(s * 46, 806); g.scale(s, 1); stamp(g, 'shoe'); g.restore(); }
    g.save(); g.translate(0, SUNK + br * -1.6); if (c > 0.06) stamp(g, 'shirt', 0, low - SUNK); g.restore();
    if (c > 0.06) for (const s of [-1, 1]) {
      const w = Q.wings[s], f = cloth(s, t); g.save(); g.translate(0, br * -1); if (still && S.sag[s] < 0.01) hung(g, s, t, low); else { w.out.black(g, NIGHT, f); w.lin.fill(g, HOT, f); g.save(); w.lin.clip(g, f); w.sh.fill(g, NIGHT, f); g.restore(); w.fold.fill(g, NIGHT, f); }
      if (H[s].busy > 0.2) { const p = [0, 0]; f(s * (L.X - 6), 200, p); hook(g, p[0], p[1], s); }                      // the coat has a loop, the wall has a hook, and he has done this before
      wares(g, s, t, f); g.restore();
    }
    // neck and forged credentials
    g.save(); g.translate(0, SUNK + br * -1.6); stamp(g, 'neck'); g.save(); g.translate(0, -o.gulp * 9); Q.apple.fill(g, NIGHT); g.restore();
    if (c > 0.3) { stamp(g, 'cord'); g.save(); g.translate(0, 222); g.rotate(Math.sin(t * 1.4) * 0.07 + o.jerk * 0.3 + o.bob * 0.4); stamp(g, 'pass'); g.restore(); }
    if (c > 0.8) lodger(g, t, o); if (c > 0.3) { g.save(); g.translate(0, -SUNK); wares(g, 0, t, flat); g.restore(); } if (c <= 0.06) stamp(g, 'shut');
    g.restore();
    const near = (s) => H[s].busy > 0.1 && H[s].pose !== 'grip'; for (const s of [-1, 1]) if (!near(s)) arm(g, s, H[s], t);       // a hand that is busy comes to the front
    g.save(); g.translate(0, SUNK + br * -1.6); stamp(g, 'collar'); g.restore();
    g.save(); g.translate(o.hx, HEAD + br * -2.6 + o.hy); g.rotate(o.tilt); g.scale(0.84 + o.near * 0.075, 0.84 + o.near * 0.075); head(g, t, o); g.restore();
    const J = [-1, 1].filter((s) => S.jobs[s]).sort((a, b) => (S.jobs[a].penned ? 1 : 0) - (S.jobs[b].penned ? 1 : 0));
    for (const s of J) { if (near(s)) arm(g, s, H[s], t, () => holding(g, S.jobs[s], s, H[s], t, true)); if (S.jobs[s].paper) paper(g, S.jobs[s], s, H[s], t); else holding(g, S.jobs[s], s, H[s], t); if (near(s)) tips(g, s, H[s]); }
    if (o.bite > 0.5) { /* the teeth close over it */ g.save(); g.translate(o.hx, HEAD + br * -2.6 + o.hy); g.rotate(o.tilt); g.scale(0.84, 0.84); g.translate(-2, 76); g.save(); g.beginPath(); g.moveTo(-34, -14); g.lineTo(32, -14); g.lineTo(25, -5); g.quadraticCurveTo(-4, 4, -28, -4); g.closePath(); g.restore(); dline(g, [[-28, -5, 1], [-6, 0, 4.6], [25, -6, 1.4]], NIGHT); g.translate(0, 5); [[-19, 9, 10], [-9.6, 9, 13], [1, 10, 13], [11.6, 9, 10]].forEach((q, i) => { quad(g, [q[0] - q[1] / 2 - 1.4, -7, q[0] + q[1] / 2 + 1.4, -7, q[0] + q[1] / 2 + 1, -7 + q[2] + 1.6, q[0] - q[1] / 2 - 1, -7 + q[2] + 1.6], NIGHT); quad(g, [q[0] - q[1] / 2, -8, q[0] + q[1] / 2, -8, q[0] + q[1] / 2 - 0.4, -8 + q[2], q[0] - q[1] / 2 + 0.4, -8 + q[2]], i === 1 ? SUN : BONE); }); g.restore(); }
  }
  /* the coat hangs still and only breathes: a picture, and what sways of it (cloth, with nothing else going on) in a few slices, each of them leaning a little */
  function hung(g, s, t, low) {
    const at = (y) => Math.sin(t * 1.2 + y * 0.012 + s) * 5 * clamp((y - 240) / 460), key = 'wing' + s; stamp(g, key, -1e3, 241);
    for (let a = 240; a < Math.min(low, 740); a += 55) { const x = at(a), m = (at(a + 55) - x) / 55; g.save(); g.transform(1, 0, m, 1, x - m * a, 0); stamp(g, key, a, Math.min(low + 2, a + 56)); g.restore(); }
  }
  /* do not ask what the rattling is. It lives in the dark side of his shirt, and now and then it wants to know who is there */
  function lodger(g, t, o) {
    const u = t % 12.7, up = Stage.calm ? 0 : smooth(6.4, 6.6, u) * (1 - smooth(8.6, 8.72, u)), k = up * (u > 7.5 && u < 7.64 ? 0.1 : 1) * (1 + S.shake * 0.4); if (k < 0.05) return; const lx = o.look.x * 1.7, ly = o.look.y * 1.2; g.save(); g.translate(43, 316 + (1 - up) * 5); g.rotate(-0.1);
    for (const s of [-1, 1]) { oval(g, s * 6.4, 0, 4.7, 4.2 * k, SUN, s * 0.25); oval(g, s * 6.4 + lx, ly * k, 1.5, 3.1 * k, NIGHT); } g.restore();
  }
  const hook = (g, x, y, s) => { dline(g, [[x + s * 14, y - 18, 7], [x + s * 12, y + 2, 7], [x, y + 8, 6], [x - s * 7, y - 2, 4]], NIGHT); dline(g, [[x + s * 14, y - 18, 3.4], [x + s * 12, y + 2, 3.4], [x, y + 8, 3], [x - s * 7, y - 2, 1.6]], BONE); oval(g, x + s * 14, y - 20, 7, 7, NIGHT); oval(g, x + s * 14, y - 20, 4, 4, BONE); };
  /* Where one would take hold of a thing that is to hang down: the highest spot where there is something of it, a little below that, and rather on the side of the hand (s), so that it hangs next to his palm and not over it. In its box of 64, found once in a small picture of it */
  const holdAt = new Map(); let probe = null;
  function grab(kind, id, s) {
    const key = kind + id + s; let p = holdAt.get(key); if (p) return p; const n = 48, c = probe || (probe = I.canvas(n, n)), q = c.getContext('2d', { willReadFrequently: true }); q.clearRect(0, 0, n, n); q.drawImage(ware(kind, id, SMALL()), 0, 0, n, n); const im = I.peek(q, 0, 0, n, n), d = im && im.data, full = (x, y) => d && y >= 0 && y < n && d[(y * n + x) * 4 + 3] > 128; let best = 1e9; p = [0, -26];
    for (let y = 0; y < n; y++) for (let x = 10; x < n - 10; x++) if ([-2, -1, 0, 1].every((i) => full(x + i, y) && full(x + i, y + 3))) { const v = y + Math.abs(x - n / 2 - s * 8) * 0.5; if (v < best) { best = v; p = [(x - n / 2) * 2, (y - n / 2) * 2 + 8]; } } holdAt.set(key, p); return p;
  }
  /* the thing between his fingers, hanging down and swinging. burst: the light it stands in, behind him and it */
  function holding(g, j, s, h, t, burst) {
    const u = j.u; if (j.paper) return; if (!j.has || u < j.has[0] || u >= j.has[1]) return; if (j.penned) { if (burst) return; g.save(); g.scale(s, 1); g.translate(h.x, h.y); g.rotate(lerp(-0.42, h.r + PEN, smooth(0.36, 0.46, u) * (1 - smooth(1.08, 1.19, u)))); redPen(g, 0, PENAT, 0, 1.1); g.restore(); return; }
    const o = j.o, a = j.hang(u), z = L.z * (o.big || 1.16) * (o.bite ? lerp(1, 0.86, smooth(0.36, 0.46, u) * (1 - smooth(0.64, 0.74, u))) : 1), pop = u - j.has[0] < 0.1 ? 1 + 0.18 * Math.sin((u - j.has[0]) / 0.1 * Math.PI) : 1, k = z * pop / 64, q = grab(o.kind, o.id, s); g.save(); g.translate(s * h.x, h.y); g.rotate(s * a);
    if (burst) { const e = o.love ? smooth(0.34, 0.44, u) * (1 - smooth(0.6, 0.68, u)) : 0; if (e > 0.02) { g.translate(0, z * 0.5); g.rotate(t * 1.2); const f = z / 26 * e; g.scale(f, f); Q.burst.fill(g, NIGHT); g.scale(0.9, 0.9); Q.burst.fill(g, SUN); } g.restore(); return; }
    thing(g, o.kind, o.id, -q[0] * k, 3 - q[1] * k, z * pop, LARGE()); g.restore();
  }
  /* his report, and what he makes of it. The old letter, a stroke, the new one */
  function paper(g, j, s, h, t) {
    const u = j.u, o = j.o; if (u < j.has[0] || u >= j.has[1]) return; const G = ['C', 'B', 'A', 'A+'], n = (v) => (typeof v === 'number' ? G[v] : v), pop = outBack(clamp((u - j.has[0]) / 0.14)); g.save(); g.translate(s * h.x, h.y); g.rotate(s * (0.05 + (u > 1.06 ? (u - 1.06) * -1.6 : 0)) + Math.sin(u * 60) * 0.012 * (u > 0.5 && u < 0.95 ? 1 : 0)); g.scale(pop, pop); g.translate(s * -50, 37);
    Q.note.draw(g, BONE, NIGHT); Q.note.within(g, (g) => { g.fillStyle = '#9fc3c3'; for (let y = -34; y < 60; y += 15) g.fillRect(-90, y, 180, 1.4); g.fillStyle = HOT; g.fillRect(-52, -70, 1.8, 140); }); thing(g, o.kind || 'trinket', o.id, -24, 4, 62, LARGE());
    BT.Type.text(g, n(o.from), 38, -13, 34, NIGHT, { align: 'center' }); const k = clamp((u - 0.5) / 0.12); if (k > 0) dline(g, [[18, -4, 2], [lerp(18, 40, k), lerp(-4, -14, k), 6.5], [lerp(18, 60, k), lerp(-4, -24, k), 2]], HOT);
    const e = clamp((u - 0.74) / 0.12); if (e > 0) { g.save(); g.translate(37, 24); const f = lerp(2.1, 1, outCubic(e)); g.scale(f, f); BT.Type.text(g, n(o.to), 0, 0, 46, HOT, { align: 'center' }); g.restore(); } g.restore();
  }

  // ============================================================ the room, alive
  /* what his face is busy with: {kind, u, dur}. Eyes first, then the head, then everything that hangs on it */
  const pulse = (f, a, b, inn = 0.12, out = 0.2) => (f ? smooth(a, a + inn, f.u) * (1 - smooth(b - out, b, f.u)) : 0);
  function acting(t, dt) {
    const f = S.face, kind = f ? f.kind : 'idle', talking = S.said < S.sayFor, talk = talking ? clamp(0.5 + 0.7 * noise1(t * 13, 4)) * (Math.sin(t * 5.1) > -0.8 ? 1 : 0.1) : 0;
    const tick = t % 5.7, jerk = S.near > 0.2 ? 0 : tick > 3 && tick < 3.18 ? Math.sin((tick - 3) / 0.18 * Math.PI) : tick > 3.3 && tick < 3.44 ? 0.6 : 0, W = [[0, 0.5], [-1, 0.1], [0.1, 0.6], [1, 0], [0, 0.4], [-0.9, -0.3], [0, 0.6]][Math.floor(t / 1.7) % 7];
    let to = talking ? { x: Math.sin(t * 0.8) > 0.75 ? 0.9 : 0, y: 0.5 } : { x: W[0], y: W[1] };
    const see = (x, y) => { to = { x: clamp(x / 92, -1, 1), y: clamp((y - HEAD) / 70, -1, 1) }; }, hand = [-1, 1].map((s) => [s, S.jobs[s]]).find(([, j]) => j && !j.penned && j.has && j.u < j.has[1] + 0.16);
    if (hand) { const [s, j] = hand, h = handAt(s, t, S.coat); see(j.u < j.has[0] && j.o.slot !== undefined ? L.pins[j.o.slot][0] : s * h.x, j.u < j.has[0] && j.o.slot !== undefined ? L.pins[j.o.slot][1] + 30 : h.y + 26); } else if (S.sel !== null && S.stare < 0.9 && L.pins[S.sel]) see(L.pins[S.sel][0], L.pins[S.sel][1] + 40); S.stare += dt;
    /* every now and then he comes closer and forgets to blink */
    const near = f || talking || hand || S.sel !== null || Stage.calm ? 0 : BT.Figure.beat(t, 16.3, 2.5, 0.16, 0.12, 9); S.near = lerp(S.near || 0, near, 1 - Math.pow(0.0005, dt)); if (S.near > 0.3) to = { x: 0, y: 0.42 };
    const bug = kind === 'broke' && !Stage.calm ? mothAt(f.u) : null; if (bug) see(bug.x, bug.y);
    const q = 1 - Math.pow(0.000004, dt); S.look.x += (to.x - S.look.x) * q; S.look.y += (to.y - S.look.y) * q; const slow = 1 - Math.pow(0.004, dt); S.turn = lerp(S.turn || 0, S.look.x, slow);
    const love = kind === 'give' ? pulse(f, 0.12, 1.15) : 0, wide = Math.max(love, S.near * 0.42, bug && bug.sits ? 0.55 : 0, kind === 'half' ? pulse(f, 0, 0.7) * 0.6 : 0, kind === 'tug' ? pulse(f, 0, 0.5) * 0.7 : 0, kind === 'shake' ? pulse(f, 0, 0.6) * 0.5 : 0), bk = S.near < 0.3 && (t % 4.4 < 0.2 || (t % 13.2 > 4.62 && t % 13.2 < 4.8)) ? 1 : 0, sad = kind === 'broke' ? pulse(f, 0, 2.2) : kind === 'no' ? pulse(f, 0, 0.8) : 0;
    const bite = kind === 'take' ? pulse(f, 0.4, 0.66, 0.05, 0.05) : 0, work = kind === 'raise' ? pulse(f, 0.35, 1.05) : 0, shakes = kind === 'broke' ? Math.sin(f.u * 11) * 10 * pulse(f, 0, 0.8) : kind === 'no' ? Math.sin(f.u * 17) * 8 * pulse(f, 0, 0.6) : 0, nod = kind === 'nod' ? Math.sin(f.u * 14) * pulse(f, 0, 0.6) : kind === 'take' ? Math.max(0, Math.sin((f.u - 0.62) * 16)) * pulse(f, 0.6, 0.95) : 0;
    return { talk, lid: clamp(lerp(0.46 + sad * 0.16 - (talking ? 0.05 : 0) + work * 0.12, 0.02, wide) + bk + bite * 0.3), look: S.look, wide, sweet: kind === 'give', tic: Math.max(0, Math.sin(t * 31)) * (t % 7.1 > 6.6 ? 0.3 : 0), squint: Math.max(work, bite), cross: bug && bug.sits ? 1 : 0, brow: talking ? 0.4 + 0.4 * Math.sin(t * 2.3) : wide - sad * 0.4 - work * 0.7 - bite * 0.8, cock: kind === 'nod' ? pulse(f, 0, 0.9) * 0.9 : 0, sad, jerk, bite,
      grin: Math.max(kind === 'give' || kind === 'half' ? pulse(f, 0.2, 1.7) : 0, kind === 'nod' ? pulse(f, 0, 1.1) * 0.8 : 0, kind === 'take' ? pulse(f, 0.68, 1.3) * 0.7 : 0, talking ? 0.1 : 0), gulp: Math.max(0, Math.sin((t % 4.1) * 3 - 9)) * (t % 4.1 > 3 ? 1 : 0), pen: !(S.jobs[1] && S.jobs[1].penned && S.jobs[1].u >= 0.36 && S.jobs[1].u < 1.2), bob: S.shake * Math.sin(t * 30) * 0.4 + nod * 0.1,
      hx: S.turn * 5 + jerk * 9 + shakes + S.shake * Math.sin(t * 36) * 6 + bite * 4, hy: talk * 3 + sad * 6 + nod * 7 + bite * 4 + S.near * 10 + S.shake * Math.sin(t * 31) * 4, near: S.near, tilt: 0.045 + S.turn * 0.06 + Math.sin(t * 0.8) * 0.025 + jerk * 0.09 + bite * 0.14 - love * 0.07 * (f && f.side ? f.side : 1), coat: S.coat };
  }
  function tick(t, dt) {
    /* the coat is heavy: it goes past where it wants to be and comes back */
    const was = S.coat; if (Stage.calm) { S.coat = S.coatTo; S.cv = 0; } else { const k = S.coatTo > 0.5 ? 150 : 330, d = S.coatTo > 0.5 ? 15 : 34, n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { S.cv = (S.cv || 0) + ((S.coatTo - S.coat) * k - (S.cv || 0) * d) * dt / n; S.coat = clamp(S.coat + S.cv * dt / n, 0, 1.12); } if (S.coatTo < 0.05 && S.coat < 0.05) S.coat = S.coatTo; }
    S.coatV = dt ? (S.coat - was) / dt : 0; S.shake = Math.max(0, S.shake - dt * 1.6); S.said += dt; S.ow.t += dt;
    if (S.face) { S.face.u += dt; if (S.face.u > S.face.dur) S.face = null; }
    for (const s of [-1, 1]) { const j = S.jobs[s]; if (j) { step(j, s, dt); } const h = S.jobs[s]; S.sag[s] += ((h && h.u > 0.06 && h.u < h.dur - 0.08 ? 1 : 0) - S.sag[s]) * (1 - Math.pow(0.00001, dt)); }
    if (S.timers.length) S.timers = S.timers.filter((q) => { if ((q.t -= dt) > 0) return true; q.fn(); return false; });
    S.bump += dt; if (S.thrown) { const u0 = S.thrown.u; S.thrown.u += dt / 0.56; if (u0 < PEAK && S.thrown.u >= PEAK && speaks()) { S.bump = 0; sfx('tap', { pitch: 5, vol: 0.7 }); } if (S.thrown.u >= 1) { S.thrown = null; S.ow = { t: 0, line: S.owes || 'ow.' }; sfx('bite', { pitch: -9, vol: 0.4 }); } }
    swing(t, dt);
  }
  function step(j, s, dt) { const u0 = j.u; j.u += dt; (j.at || []).forEach(([at, what]) => { if (u0 < at && j.u >= at) happen(j, s, what); }); if (j.out !== undefined && u0 < j.out && j.u >= j.out) release(j, s); if (j.u >= j.dur) { S.jobs[s] = null; } }
  function release(j, s) { if (j.gone) return; j.gone = true; const h = handAt(s, Stage.now / 1000, S.coat), q = onStage(s * h.x, h.y + L.z * 0.55); if (j.letGo) j.letGo(q); }
  function happen(j, s, what) {
    if (what === 'bite') sfx('bite'); if (what === 'strike') sfx('red_pen'); if (what === 'letter') { sfx('stamp', { vol: 0.8 }); S.shake = Math.max(S.shake, 0.16); }
    if (what === 'toss') { const h = handAt(s, 0, S.coat); S.thrown = { kind: j.o.kind, id: j.o.id, u: 0, x: s * h.x, y: h.y + L.z * 0.5, s }; sfx('whoosh', { vol: 0.5, pitch: 4 }); }
  }
  const after = (sec, fn) => { if (Stage.calm) fn(); else S.timers.push({ t: sec, fn }); };

  function paint(g, t, dt, o = {}) {
    if (!S.on || !room || made !== scene()) { ready(); S.on = true; S.under = 0; } S.under = S.night ? S.under + dt : 0; tick(t, dt); const O = acting(t, dt), low = S.under > 1 && !S.swirl ? L.B + 12 : 0;      // under: how long the counter has been up. What lies below its edge is not painted then
    // tube light: a good hum, then a bad second. never faster than the eye likes
    const fl = t % 6.3, dark = !Stage.calm && ((fl > 4.1 && fl < 4.22) || (fl > 4.62 && fl < 4.95));
    if (cam.on) { Stage.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, L.W, L.H); } glass(g); if (cam.on) onward(g, room.all); lay(g, room.all, low); if (dark) lay(g, room.dark, low); eddie(g); neighbour(g, t); if (S.thrown && S.thrown.u > 0.7) flying(g); glass(g); lay(g, room.front); eddie(g);
    // the tube itself, on two bad wires
    g.save(); g.translate(0, 6 + lampAt()); g.rotate(Math.sin(t * 0.9) * 0.02); stamp(g, dark ? 'tube0' : 'tube'); g.restore(); if (!dark && !Stage.calm && fl > 3.9 && fl < 5.2) for (let i = 0; i < 4; i++) { const q = rnd(Math.floor(t * 14) * 7 + i * 13 + 5), a = 0.5 + i * 0.62 + q.range(-0.2, 0.2), r = q.range(12, 30), x = -84 + Math.cos(a) * r * 0.55, y = 17 + Math.sin(a) * r * 0.55; g.save(); g.translate(0, lampAt()); dline(g, [[-84, 17, 2.6], [x + q.range(-4, 4), y, 2.4, 1], [-84 + Math.cos(a + q.range(-0.3, 0.3)) * r, 17 + Math.sin(a) * r, 0.6]], SUN); g.restore(); }
    if (S.swirl > 0) flushed(g, t, O); else body(g, t, O);
    if (S.thrown && S.thrown.u <= 0.7) flying(g); moth(g, t); drip(g, t);
    if (S.night) dusk(g, t); eddie(g); mutter(g); if (o.words !== false) words(g, t); Stage.screen(g);
  }
  /* across the picture begins a little lower than upright, and the tube hangs as low as that */
  const lampAt = () => Math.max(0, L.top - 10);
  /* While they choose, the dark comes in from all sides, combed: down from the corners, up from the counter, and with the pen over his coat. Nobody turns the light down on him, and no stroke goes through anything he sells */
  function dusk(g, t) {
    Stage.screen(g); eddie(g); stamp(g, 'gloom'); for (const s of [-1, 1]) { g.save(); g.translate(0, -Math.sin(t * 1.5)); wares(g, s, t, cloth(s, t), true); g.restore(); } g.save(); g.translate(0, Math.sin(t * 1.5) * -1.6); wares(g, 0, t, flat, true); g.restore();
  }
  /* his neighbour is having a different kind of day, and lately things fall on him */
  function neighbour(g, t) {
    const hit = S.ow.t < 0.7 && !Stage.calm ? Math.exp(-S.ow.t * 6) : 0;
    for (const [x, a, i] of [[-190, -0.12, 0], [-150, 0.12, 1]]) { const w = Math.sin(t * 1.3 + i * 2) * 0.05 + (!Stage.calm && Math.sin(t * 0.61) > 0.9 ? Math.sin(t * 14 + i * 2) * 0.12 : 0) + hit * Math.sin(S.ow.t * 40 + i * 2) * 0.5; g.save(); g.translate(x + 16, 112 + hit * 10); g.rotate(a + w); g.scale(i ? 0.9 : -0.9, 0.9); stamp(g, 'leg'); g.restore(); }
  }
  /* what the neighbour says to that, on a scrap that lies on top of everything: between the edge of the glass and Eddie's hat, in as many lines as it takes. Behind the partition and the hat only `ow.` had room */
  function mutter(g) {
    if (S.ow.t >= 1.5 || !S.ow.line) return; const l = Math.max(-192, -L.cx / L.S) + 9, most = -66 - l - 20, say = String(S.ow.line).replace(/\u00a0/g, ' ').split(' '), e = Stage.calm ? 1 : outBack(clamp(S.ow.t / 0.16)); let z = Math.max(23, 17 / L.S), rows; g.save(); const wide = (q) => { g.font = `${z}px Hand`; return g.measureText(q).width; };
    const long = Math.max(...say.map(wide)); if (long > most) z *= most / long; rows = say.reduce((o, q) => { const k = o.length - 1; if (k >= 0 && wide(o[k] + ' ' + q) <= most) o[k] += ' ' + q; else o.push(q); return o; }, []);
    const w = Math.max(...rows.map(wide)) / 2 + 10, lh = z * 0.96, h = rows.length * lh / 2 + 6, up = -h - 15; g.translate(l + w, 128); g.rotate(-0.05); g.scale(e, e); const cut = (d) => { g.beginPath(); [[-w - d, -h - d], [-w + 9 - d * 1.4, -h - d], [-w + 6 - d * 0.6, up - d * 1.7], [-w + 24 + d * 1.2, -h - d], [w + d, -h - 2 - d], [w - 1 + d, h + d], [-w + 1 - d, h + 1 + d]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    g.fillStyle = NIGHT; cut(3.6); g.fillStyle = BONE; cut(0); rows.forEach((q, i) => scrawl(g, q, 0, (i - (rows.length - 1) / 2) * lh + 1, z, NIGHT)); g.restore();
  }
  /* over his own hat to the neighbour. If he is still talking it hits his words from below, and they jump */
  const speaks = () => (S.line && bub && !L.side && bub.line === S.line && S.said < Math.max(S.sayFor + 2.4, 3.4) - 0.15 ? bub : null), PEAK = 0.44;
  function flight(q) { const b = speaks(); if (q.roof === undefined || (b && q.u < PEAK)) q.roof = b ? (9 + b.h + 7) / L.S + L.z * 0.44 : null; const P = q.roof === null ? Math.max(46, L.top + 6) : q.roof, u = q.u, v = u / PEAK, w = (u - PEAK) / (1 - PEAK); return { x: lerp(q.x, -174, u), y: u < PEAK ? (q.roof === null ? P + (q.y - P) * (1 - v) * (1 - v) : lerp(q.y, P, v)) : lerp(P, 150, w * w) }; }
  function flying(g) { const q = S.thrown, u = q.u, p = flight(q); g.save(); g.translate(p.x, p.y); g.rotate(-u * 9); thing(g, q.kind, q.id, 0, 0, L.z * lerp(1.02, 0.74, u), LARGE()); g.restore(); }
  /* the only thing in your pocket. It comes up out of there, sits down on his nose, thinks about it, and leaves */
  const NOSE = [-2, 236]; function mothAt(u) {
    if (u < 0.25) return null; const e = smooth(0.25, 1.05, u), w = (1 - smooth(0.9, 1.05, u)) + smooth(1.6, 1.75, u); let x = lerp(-L.half * 0.62, NOSE[0], e), y = lerp(470, NOSE[1], e); if (u > 1.6) { const o = (u - 1.6) / 0.7; x += o * 130; y -= o * 230 * (0.6 + 0.4 * o); } return { x: x + Math.sin(u * 8.6) * 26 * w, y: y + Math.cos(u * 11) * 17 * w, sits: u > 1.05 && u < 1.6, a: Math.sin(u * 6) * 0.45 * w };
  }
  function moth(g) {
    const f = S.face, m = f && f.kind === 'broke' && !Stage.calm && mothAt(f.u); if (!m) return; const flap = m.sits ? 0.25 + 0.75 * Math.abs(Math.sin(f.u * 5)) : 0.2 + 0.8 * Math.abs(Math.sin(f.u * 34)); g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.scale(1.25, 1.25);
    for (const s of [-1, 1]) { g.save(); g.scale(s * flap, 1); Q.moth[1].draw(g, SUN, NIGHT); Q.moth[0].draw(g, BONE, NIGHT); oval(g, 13, -9, 3, 3, HOT); oval(g, 13, -9, 1.2, 1.2, NIGHT); g.restore(); } dline(g, [[0, -8, 3], [0, 1, 6.4], [0, 11, 1.4]], NIGHT); for (const s of [-1, 1]) dline(g, [[s, -8, 1.8], [s * 4, -15, 1.5], [s * 8, -17, 2.6]], NIGHT); g.restore();
  }
  /* the pipe leaks on his shoulder. He has asked it to stop */
  function drip(g, t) { const dp = (t * 0.62) % 1, y0 = 146, y1 = 181, dy = dp < 0.55 ? y0 + smooth(0, 0.55, dp) * 5 : y0 + 5 + Math.pow((dp - 0.55) / 0.13, 2) * (y1 - y0 - 5); if (dp > 0.68 && !S.dripped) { S.dripped = true; if (!S.quiet) sfx('drip', { vol: 0.25, pan: 0.4 }); } if (dp < 0.3) S.dripped = false; if (S.swirl) return; if (dp > 0.68) { const u = (dp - 0.68) / 0.14; if (u < 1) for (const a of [-2.5, -1.57, -0.65]) { const x = 108 + Math.cos(a) * 15 * u, y = y1 + Math.sin(a) * 16 * u + 14 * u * u, r = 2.6 * (1 - u * 0.7); oval(g, x, y, r + 1.4, r + 1.4, NIGHT); oval(g, x, y, r, r, BONE); } return; } const sr = dp < 0.55 ? 1.6 + dp * 4 : 3.4; oval(g, 108, dy, sr + 1.6, sr * 1.4 + 1.6, NIGHT); oval(g, 108, dy, sr, sr * 1.4, BONE); }

  /* what he says, in the dark above the partitions, on a scrap of that dark */
  let bub = null;
  function bubble() {
    const box = L.talk, px = box ? Math.round((L.short ? 17.5 : 23) * L.unit) : Math.max(17, Math.round(17.5 * L.U)), max = box ? box.w - 40 * L.unit : L.W - 62, g = Stage.g; g.save(); g.font = `italic ${px}px Pencil`; const rows = []; let line = ''; for (const q of S.line.split(' ')) { const m = line ? line + ' ' + q : q; if (line && g.measureText(m).width > max) { rows.push(line); line = q; } else line = m; } rows.push(line);
    if (rows.length > 1) { let lo = 0, hi = max; const fit = (w) => { let n = 1, l = ''; for (const q of S.line.split(' ')) { const m = l ? l + ' ' + q : q; if (l && g.measureText(m).width > w) { n++; l = q; } else l = m; } return n; }; for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (fit(mid) <= rows.length) hi = mid; else lo = mid; } rows.length = 0; line = ''; for (const q of S.line.split(' ')) { const m = line ? line + ' ' + q : q; if (line && g.measureText(m).width > hi) { rows.push(line); line = q; } else line = m; } rows.push(line); }      // rows of one length, never a word on its own
    if (box) return beside(g, rows, px, box); const w = Math.max(...rows.map((r) => g.measureText(r).width)) / 2 + 17, lh = Math.round(px * 1.14), h = rows.length * lh + 13, half = rows.map((r) => g.measureText(r).width / 2); g.restore(); I.seed(77000); const cut = (e, k) => `${-w - e},${-e + k}! 0,${-e - 2} ${w + e + 1},${-e}! ${w + e - 1},${h + e}! ${w * 0.3 + 11 + e * 0.4},${h + e + 1}! ${w * 0.3 - 4},${h + e * 1.9 + 13}! ${w * 0.3 - 9 - e * 0.4},${h + e}! ${-w - e + 2},${h + e - 1}!`;
    return { line: S.line, rows, px, lh, w, h, half, back: blot(cut(4.6, 1), { rough: 1.4, step: 5 }), front: blot(cut(0, 0), { rough: 1, step: 5 }), wide: Stage.view.W };
  }
  /* across it hangs beside his head, over the paper, and the tip points at him */
  function beside(g, rows, px, box) {
    const z = L.unit, d = L.dir, half = rows.map((r) => g.measureText(r).width / 2), w = Math.max(...half) + 16 * z, lh = Math.round(px * 1.14), h = rows.length * lh + 12 * z; g.restore(); I.seed(77000);
    const m = h * 0.62, p = (x, y) => `${(d * x).toFixed(1)},${y.toFixed(1)}!`, cut = (e, k) => [p(-w - e, -e + k), p(0, -e - 2), p(w + e + 1, -e), p(w + e - 1, h + e), p(-w - e + 2, h + e - 1), p(-w - e + 0.6, m + 9 * z + e * 0.5), p(-w - 17 * z - e * 2.2, m + 9 * z + e * 0.7), p(-w - e, m - 5 * z - e * 0.5)].join(' ');
    return { line: S.line, rows, px, lh, w, h, half, back: blot(cut(4.6 * z, 1), { rough: 1.4, step: 5 }), front: blot(cut(0, 0), { rough: 1, step: 5 }), wide: L.key, x: d > 0 ? box.x + w + 22 * z : box.x + box.w - w - 22 * z, y: box.y + (L.short && rows.length > 1 ? -1 : 4) * z, pad: 6 * z };
  }
  function words(g, t) {
    if (!S.line) return; const hold = Math.max(S.sayFor + 2.4, 3.4), a = S.said; if (a > hold) return; if (!bub || bub.line !== S.line || bub.wide !== (L.side ? L.key : Stage.view.W)) bub = bubble(); const b = bub, inn = Stage.calm ? 1 : outBack(clamp(a / 0.13)), out = Stage.calm ? 1 : 1 - inCubic(clamp((a - hold + 0.16) / 0.16)); let left = Math.ceil(S.line.length * clamp(a / Math.max(0.3, S.sayFor * 0.8)));
    const hop = S.bump < 0.42 ? Math.sin(S.bump / 0.42 * Math.PI * 2) * Math.pow(1 - S.bump / 0.42, 1.4) : 0; Stage.screen(g); if (b.x === undefined) g.translate(L.W / 2, L.st + 9 + b.h / 2 - hop * 9); else g.translate(b.x, b.y + b.h / 2 - hop * 9); g.rotate(Math.sin(t * 1.7) * 0.006 - 0.006 - hop * 0.035); g.scale(1, Math.max(0.02, inn * out)); g.translate(0, -b.h / 2); b.back.fill(g, BONE); b.front.fill(g, NIGHT);
    g.font = `italic ${b.px}px Pencil`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = BONE; b.rows.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; g.fillText(s, -b.half[i], (b.pad || 6) + b.px * 0.86 + i * b.lh); });
  }
  /* the exit. he has done this before */
  function flushed(g, t, face) {
    const p = S.swirl, cx = 0, cy = RIM, q = inCubic(clamp(p / 0.7)), a = q * TAU * 2.6, k = Math.max(0.001, (1 - q) * (1 - 0.44 * smooth(0, L.side ? 0.18 : 0.34, p)));      // he is longer than the glass is wide, and across the camera is close to the bowl by now: while he goes round he is smaller, or his head would leave the picture
    stamp(g, 'bowl'); g.save(); g.beginPath(); g.ellipse(cx, cy, 90, 27, 0, 0, TAU); g.clip(); oval(g, cx, cy + 6, 84, 22, TEAL);
    for (let i = 0; i < 4; i++) { const pts = []; for (let j = 0; j < 12; j++) { const b = t * 13 + i * TAU / 4 + j * 0.26, r = (120 - j * 9.6) * (0.5 + 0.7 * Math.sin(Math.min(1, p * 1.2) * Math.PI)); pts.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r * 0.34, 11 * Math.sin((j + 0.6) / 12.6 * Math.PI)]); } dline(g, pts.map((z) => [z[0], z[1], z[2] + 5]), NIGHT); dline(g, pts, i % 2 ? BONE : TEAL); } g.restore();
    // what comes over the rim
    const sp = Math.sin(clamp(p / 0.8) * Math.PI), drops = Array.from({ length: 9 }, (_, i) => { const u = (t * 2.1 + i / 9) % 1, z = 6.5 * (1 - u) * sp; return [(i - 4) * (18 + 20 * u), cy - 8 - Math.sin(u * Math.PI) * (70 + (i * 37) % 50) * sp, z, z]; }); ovals(g, drops.map(([x, y, z]) => [x, y, z + 2, z + 2]), NIGHT); ovals(g, drops.filter((_, i) => i % 3), BONE); ovals(g, drops.filter((_, i) => !(i % 3)), TEAL);
    const lip = () => stamp(g, 'lip');
    if (p < 0.7) { g.save(); if (q > 0.55) { g.beginPath(); g.rect(-400, -300, 800, cy + 300); g.ellipse(cx, cy, 90, 27, 0, 0, TAU); g.clip(); } g.translate(cx, cy - k * 20); g.rotate(a); g.scale(k * (0.7 + 0.3 * k), k); g.translate(0, lerp(-cy + 20, -300, smooth(0.1, 0.7, q)));      // he turns round his belt, or half of him would go past the bowl
      body(g, t, Object.assign({}, face, { wide: 1, lid: 0, coat: 0, talk: 0.8 })); g.restore(); if (q > 0.45) lip(); }
    // the hat hesitates
    if (p > 0.55) { const u = clamp((p - 0.55) / 0.45), y = cy - 40 - Math.sin(clamp(u * 1.6) * Math.PI) * 60 + inCubic(u) * 44, s = 0.8 * (1 - inCubic(clamp((u - 0.72) / 0.28))); if (s > 0.02) { g.save(); g.translate(0, y); g.rotate(Math.sin(t * 9) * 0.2 + u * 2); g.scale(s, s); g.translate(-10, 70); stamp(g, 'hat0'); g.restore(); if (u > 0.5) lip(); } }
  }

  // ============================================================ coming and going
  /* Across a door is not as wide as the glass, and so one stands in front of a whole row of them: his is the one in the middle, and what he hides behind is as high as the glass. The others are asleep. One picture with a hole in it where his door is.
     To come in one walks through that hole: it gets larger until nothing is left of the row (step 0 .. 1), and the stall behind it comes nearer too, only more slowly, because it is farther away. Going is the same thing backwards */
  const NEXT = 436;
  function bakeHall(g) {
    const H = L.hU, half = L.W / 2 / L.U + 6; I.seed(72500); g.fillStyle = NIGHT; g.fillRect(-half, -H, half - 195, H + 10); g.fillRect(195, -H, half - 195, H + 10);
    for (let n = 1; n * NEXT - 196 < half; n++) for (const s of [-1, 1]) {
      g.save(); g.translate(s * n * NEXT, 0); const f = foot(), y0 = -H + (H - f) * 0.3;
      leaf(g, TEAL).within(g, (g) => {
        if (s > 0) { g.save(); g.translate(-20, y0 + 8); g.rotate(0.12); g.scale(1.5, 1.5); noughts(g); g.restore(); } else for (let i = 0; i < 12; i++) { const x = -120 + (i % 6) * 17 + (i > 5 ? 12 : 0), y = y0 - 60 + (i > 5 ? 66 : 0); if (i % 6 < 5) brush(`${x},${y},3 ${x + 3},${y + 22},5 ${x + 1},${y + 44},2.4`).fill(g, SUN); else brush(`${x - 96},${y + 34},2.4 ${x - 50},${y + 22},5 ${x - 6},${y + 8},2.4`).fill(g, SUN); }      // somebody has been counting
      });
      hinges(g, HOT); latchPlate(g, -lock()); latch(g, -lock(), s < 0 ? 0 : 1); g.restore();
    }
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8a7f6c'; g.fillRect(-half, -H, half - 196, H + 10); g.fillRect(196, -H, half - 196, H + 10); g.restore();      // they sleep. His is the only one with somebody behind it
    const f = foot(); for (const s of [-1, 1]) { const x0 = s < 0 ? -half : 196, x1 = s < 0 ? -196 : half; g.save(); g.beginPath(); g.rect(x0, -f, x1 - x0, f + 12); g.clip(); floor(g, x0, x1); for (let n = 1; n * NEXT - 196 < half; n++) stands(g, s * n * NEXT, n > 1 ? '' : s < 0 ? 'two' : 'free'); g.restore(); }
    for (const s of [-1, 1]) for (let n = 0; n * NEXT + 200 < half; n++) { const x = s * (n * NEXT + NEXT / 2); quad(g, [x - 22, -H - 4, x + 22, -H - 4, x + 22, -f + 50, x - 22, -f + 50], NIGHT); brush(`${x - 9},${-H + 8},5 ${x - 8},${-H * 0.6},8 ${x - 10},${-H * 0.3},6 ${x - 9},${-f + 34},7`, { rough: 0.8 }).fill(g, n ? '#3d4459' : BONE); quad(g, [x - 25, -f + 38, x + 25, -f + 38, x + 27, -f + 56, x - 27, -f + 56], NIGHT); quad(g, [x - 21, -f + 41, x + 21, -f + 41, x + 22, -f + 52, x - 22, -f + 52], n ? '#3d4459' : BONE); }      // the posts between them stand on the floor. The doors do not
  }
  function ensureHall() { if (!front && L.side) { const D = Stage.view.dpr, cv = I.canvas(Math.round(L.W * D), Math.round(L.H * D)), g = cv.getContext('2d'); g.scale(D * L.U, D * L.U); g.translate(L.W / 2 / L.U, L.hU); bakeHall(g); front = cv; } return front; }
  /* o.step: how far one has walked in already. Whoever paints the stall behind it has to ask for the same with `walk` */
  const large = (step) => Math.pow(Math.max(L.cx, L.W - L.cx) / (195 * L.U) * 1.12, step), midst = (step) => lerp(L.W / 2, L.cx, smooth(0, 0.8, step));
  function walk(step, y = 0, mid = 0) { cam.on = true; cam.x = lerp(midst(step), L.W / 2, mid) - L.cx; cam.k = Math.pow(0.8, 1 - smooth(0, 0.8, step)); cam.y = y + (y ? L.H * 0.55 * (1 - cam.k) : 0); }
  function hall(g, o) { const k = large(o.step || 0); g.translate(midst(o.step || 0), L.H * 0.45); g.scale(k, k); g.translate(-L.W / 2, -L.H * 0.45); g.drawImage(ensureHall(), 0, o.y || 0, L.W, L.H); }
  function ensureDoor() { if (!door) { L = plan(Stage.view); door = K.cutout(392, L.hU, bakeDoor, Math.min(2, Stage.view.dpr) * L.U, 1); } return door; }
  function drawDoor(g, a, o = {}) {
    Stage.screen(g); const v = Stage.view; if (L.side) hall(g, o); g.translate(v.W / 2 + (o.x || 0), v.H + (o.y || 0)); g.scale(L.U, L.U); const D = ensureDoor(), m = lock();
    if (a < 0.01) { floor(g, -196, 196); stands(g, 0, o.gone ? '' : 'his'); D.draw(g, 0, -L.hU / 2); latch(g, -m, o.latch || 0); return; }
    /* it swings: what lies under it stays until the free edge has gone past, and the lock goes with it. k and x: how K.hinge makes a door larger towards its free edge, and where that is */
    const H = L.hU, c = Math.cos(a), k = (u) => 1 / (1 - 0.36 * Math.sin(a) * u), x = (u) => -196 + 392 * c * u * k(u), end = Math.min(196, x(1)), u = (138 + 196) / 392;
    if (end > -196) { g.save(); g.beginPath(); g.rect(-196, -foot() - 12, end + 196, foot() + 24); g.clip(); floor(g, -196, 196); stands(g, 0, o.gone ? '' : 'his'); g.restore(); if (end < 190) quad(g, [end - 1, -foot() - 12, end + 7, -foot() - 12, end + 7, 14, end - 1, 14], NIGHT); }
    K.hinge(g, D, 392, H, -1, a, true); if (c < 0.02) return; g.translate(x(u), -H / 2 - (1 - k(u)) * H * 0.06 + (H / 2 - m) * k(u)); g.scale(c * k(u) * k(u), k(u)); g.translate(-138, m); latch(g, -m, o.latch || 0);
  }
  /* upright one sees a bit of the room over his door: a pipe under the ceiling, and the cisterns of the stalls to the left and to the right. Nobody has changed the bulb. Across there is a whole row of doors instead (bakeHall) */
  function above(g) {
    const v = Stage.view, D = '#2c231d', E = '#453528'; Stage.screen(g); g.translate(v.W / 2, 0); g.scale(L.U, L.U); const t = L.st / L.U;
    quad(g, [-240, t + 8, 240, t + 4, 240, t + 18, -240, t + 22], D); quad(g, [-240, t + 8, 240, t + 4, 240, t + 8, -240, t + 12], E); for (const x of [-148, 30, 176]) quad(g, [x - 8, t + 2, x + 8, t + 2, x + 8, t + 24, x - 8, t + 24], D);
    for (const s of [-1, 1]) { quad(g, [s * 118, t + 54, s * 240, t + 50, s * 240, t + 118, s * 124, t + 118], D); quad(g, [s * 114, t + 48, s * 240, t + 44, s * 240, t + 52, s * 114, t + 56], E); quad(g, [s * 142, t + 20, s * 150, t + 20, s * 150, t + 50, s * 142, t + 50], D); dline(g, [[s * 176, t + 118, 2], [s * 177, t + 150, 2]], E); oval(g, s * 177, t + 158, 5, 9, E); }
  }
  /* before the latch turns he looks over the door: left, right, and then at you. For that we look a little higher: LOW is how much lower the door stands meanwhile. front: what of him hangs over it on our side. The door has a dark upper edge, about 16 wide (bakeDoor): he comes up right behind the red */
  const LOW = () => (L.side ? Stage.view.safe.top / L.U + 128 : L.st / L.U + 124), risen = (u) => Math.min(outBack(clamp((u - 0.4) / 0.2)), 1.1) * (1 - smooth(1.16, 1.28, u));
  function peeker(g, u, y, front) {
    const p = risen(u), e = (a, b) => smooth(a, a + 0.07, u) * (1 - smooth(b, b + 0.07, u)); if (p < 0.02) return; Stage.screen(g); g.scale(L.U, L.U); g.translate(L.side ? L.W / 2 / L.U : 195, y + 12); if (front) { g.scale(1, Math.min(p, 1)); stamp(g, 'fingers'); return; }
    g.beginPath(); g.moveTo(-195, -400); g.lineTo(-195, 1); g.bezierCurveTo(-150, 5, -120, 8, -90, 8); g.bezierCurveTo(-40, 8, 0, -2, 60, -2); g.lineTo(195, 4); g.lineTo(195, -400); g.clip(); g.translate(0, (1 - p) * 132); stamp(g, 'peek'); const x = -8 * e(0.6, 0.78) + 8 * e(0.8, 0.96), you = smooth(0.98, 1.04, u), lid = lerp(-17, -25, you);
    ovals(g, [-1, 1].map((s) => [s * 27 + x - s * 2 * you, -15, 6 + you, 6 + you]), NIGHT); for (const s of [-1, 1]) { g.save(); g.beginPath(); g.ellipse(s * 27, -18, 20, 15.5, 0, 0, TAU); g.clip(); g.fillStyle = TEAL; g.fillRect(s * 27 - 21, -40, 42, lid + 40); g.fillStyle = NIGHT; g.fillRect(s * 27 - 21, lid - 1, 42, 3.4); g.restore(); }
  }
  /* what hangs there. A run, or a list of wares, or nothing: then he shows you what he likes himself */
  const LIKES = [['trinket', 'fork'], ['trinket', 'stopwatch'], ['trinket', 'stamp'], ['mark', 'bold'], ['mark', 'clock'], ['contraband', 'juiceBox'], ['tape', 'tape']];
  function setStock(list, shake, raise, fresh) {
    const R = BT.Rules, old = S.wares; S.wares = Array.from({ length: 7 }, (_, i) => { const q = list[i]; if (!q) return null; const w = old[i], same = !fresh && w && w.id === q.id && w.kind === q.kind, T = q.kind === 'trinket' && R && R.TRINKETS[q.id]; return Object.assign(same ? w : { a: 0, v: 0, k: 0, up: 0, gone: false }, { kind: q.kind, id: q.id, price: q.price === undefined ? '' : q.price, sold: !!q.sold, can: q.can !== false, rar: T ? T.rarity : null, style: q.style || null, fits: !!q.fits }, same || !fresh || Stage.calm ? { k: same ? w.k : 1 } : { k: 0.01, v: (i % 2 ? 1 : -1) * (3 + i * 0.6) }); });
    S.wares.forEach((w) => { if (w && w.sold) w.gone = true; }); if (shake) S.slip = Object.assign(S.slip || { a: 0, v: 0, k: 1, up: 0 }, { price: shake.price, can: shake.can !== false }); if (raise) S.raise = Object.assign(S.raise || { a: 0, v: 0, k: 1, up: 0 }, { price: raise.price, can: raise.can !== false });
  }
  const reads = (o) => { const R = BT.Rules; if (o && o.stall && R && R.stall && R.stall.view) { try { const v = R.stall.view(o); if (v && v.wares) return v; } catch (e) { /* an older day */ } } if (o && o.wares) return o; return { wares: (o && o.stock ? o.stock.map((id) => ['trinket', id]) : LIKES).map(([kind, id]) => ({ kind, id })), shake: { price: 1 }, upgrade: { price: 11 } }; };
  const clearDesk = () => { S.timers = []; S.jobs = {}; S.face = null; S.thrown = null; S.ow = { t: 99, line: '' }; };

  const point = (x, y) => Object.assign(onStage(x, y), { arrive: 0.28 }), promise = (j) => { let ok; const p = new Promise((r) => { ok = r; }); j.letGo = ok; setTimeout(() => ok(null), 2600); return p; };
  /* whoever is in a hurry gets it at once: a new job ends the old one on that side, and what was still in the hand is on its way */
  function start(s, make) { const old = S.jobs[s], job = make(); if (old) { release(old, s); } job.u = 0; job.make = make; S.jobs[s] = job; return job; }
  const ACT = {
    give(o) { const w = S.wares[o.slot], a = L.pins[o.slot], s = a[0] < 0 ? -1 : 1; if (!w) return {}; const it = { slot: o.slot, kind: w.kind, id: w.id, love: true }; S.face = { kind: 'give', u: 0, dur: 1.9, side: s }; if (Stage.calm) { w.gone = w.sold = true; return { out: Promise.resolve(onStage(a[0], a[1] + L.z / 2)) }; } const j = start(s, () => JOB.give(s, it)); j.at = [[0.17, 'off']]; after(0.17, () => { w.gone = true; w.sold = true; w.v += s * 5; sfx('unpin'); S.wares.forEach((q, i) => { if (q && q !== w && (i > 2) === (o.slot > 2)) q.v += (i % 2 ? 1 : -1) * 2.4; }); }); return { out: promise(j) }; },
    take(o) { const s = o.side || 1; S.owes = o.ow; S.face = { kind: 'take', u: 0, dur: 1.5 }; if (Stage.calm) { S.ow = { t: 0, line: o.ow || 'ow.' }; return Object.assign(point(s * 110, 270), { arrive: 0 }); } start(s, () => JOB.take(s, { kind: o.kind || 'trinket', id: o.id, bite: true, big: 1.05 })); return point(s * 106, 230 + L.z * 0.55); },
    swap(o) { const s = L.pins[o.slot][0] < 0 ? 1 : -1, b = ACT.take({ side: s, kind: o.kind, id: o.id, ow: o.ow }), a = ACT.give({ slot: o.slot }); return Object.assign(b, { out: a.out }); },
    raise(o) { S.face = { kind: 'raise', u: 0, dur: 1.5 }; if (Stage.calm) return Object.assign(point(60, 300), { arrive: 0, out: Promise.resolve(onStage(60, 300)) }); const j = start(-1, () => JOB.hold(-1, { kind: 'trinket', id: o.id, from: o.from, to: o.to })); start(1, () => JOB.write(1, {})); return Object.assign(point(-104, 232 + L.z * 0.55), { out: promise(j) }); },
    shake(o) { if (o.wares) S.todo.unshift(...stockJobs(o.wares, o.shake, o.raise)); S.face = { kind: 'shake', u: 0, dur: 1.1 }; S.sel = null; S.glow = []; S.shake = 1; if (Stage.calm) { setStock(o.wares, o.shake, o.raise, true); S.shake = 0; return {}; } sfx('coat_open'); after(0.2, () => { S.coatTo = 0.02; }); after(0.52, () => { setStock(o.wares, o.shake, o.raise, true); S.coatTo = 1; S.shake = 0.5; sfx('reroll'); }); return {}; },
    broke() { S.face = { kind: 'broke', u: 0, dur: 2.4 }; return {}; },
    tug() { S.face = { kind: 'tug', u: 0, dur: 0.7 }; S.shake = Math.max(S.shake, Stage.calm ? 0 : 0.42); return {}; },
    no() { S.face = { kind: 'no', u: 0, dur: 0.9 }; return {}; },
    nod() { if (!S.face) S.face = { kind: 'nod', u: 0, dur: 1.2 }; return {}; },
    half() { S.face = { kind: 'half', u: 0, dur: 1.5 }; return {}; },
  };
  let asked = '', watch = 0;                                  // for whom everything is painted already
  Cine.stall = {
    enter(o = {}, how = {}) {                                  // a run has a `door` of its own, that is another one
      S.on = false; S.todo = []; bub = null; fresh(); S.on = true; S.quiet = true; clearDesk(); const v = reads(o); setStock(v.wares, v.shake, v.upgrade); Object.assign(S, { coat: 0, coatTo: 0, cv: 0, line: '', said: 9, sayFor: 0, sel: null, swirl: 0, shake: 0, stare: 9 });
      S.todo = coming(v); still();      // nothing is left of these if somebody has asked `ahead`
      if (how.door === false) { S.coat = S.coatTo = 1; S.quiet = false; return Promise.resolve(); }
      let hit = 0; const at = (k, u, t, f) => { if (u > t && !(hit & k)) { hit |= k; f(); } };
      return Cine.play({ dur: 2.52, draw(g, t, dt, u) {
        if (made !== scene()) { build(); S.todo = coming(v); }      // turned in the middle of it: everything is painted for the new glass, in the same small steps, and the film goes on where it was
        if (S.todo.length) I.toil(S.todo, u < 1.27 ? 5 : Infinity); const step = clamp((u - 1.42) / 0.62); if (L.side) walk(step); else still();
        at(1, u, 0.16, () => { sfx('tap', { pitch: -9 }); Stage.shake(0.12); }); at(2, u, 0.34, () => { sfx('tap', { pitch: -9 }); Stage.shake(0.12); }); at(4, u, 0.72, () => { sfx('eddie_psst'); }); at(8, u, 1.3, () => sfx('door_open')); at(16, u, 1.92, () => { S.coatTo = 1; S.shake = 0.6; sfx('coat_open'); });
        const kn = (a) => (u > a && u < a + 0.14 ? Math.sin((u - a) / 0.14 * Math.PI) * 5 : 0), a = (u < 1.77 ? smooth(1.32, 1.77, u) * 1.6 : 1.52 + 0.08 * Math.cos((u - 1.77) * 14) * Math.max(0, 1 - (u - 1.77) * 4));
        ensureDoor(); const low = LOW() * (1 - smooth(1.14, 1.32, u)), shut = u < 1.32; if (shut) { Stage.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, Stage.view.W, Stage.view.H); if (!L.side) above(g); } else paint(g, t, dt, { words: false });
        if (u < 2.07) drawDoor(g, shut ? 0 : a, { x: kn(0.16) + kn(0.34), y: low * L.U, latch: outCubic(clamp((u - 1.08) / 0.18)), step });
        if (shut) { g.save(); peeker(g, u, low); g.restore(); peeker(g, u, low, true); } if (u < 0.12) { Stage.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, Stage.view.W, Stage.view.H * (1 - u / 0.12)); }
      }, end() { still(); S.quiet = false; S.coatTo = 1; if (S.coat < 0.6) S.coat = 0.6; } });
    },
    draw(g, t, dt) { paint(g, t, dt); if (S.todo.length && !S.jobs[-1] && !S.jobs[1] && !S.thrown && S.wares.every((w) => !w || w.up < 0.05 || w.up > 0.95)) I.toil(S.todo, 2); },
    /* somebody stands on the map and could walk in here: his run, and the id of the room. A list of small jobs, and then the door opens at once. Whoever goes somewhere else needs nothing of it: it goes away by itself */
    ahead(run, node) {
      const R = BT.Rules, key = [run.seed, run.period, run.at, node, scene(), Stage.view.dpr].join(); if (S.on || asked === key || !R || !R.stall) return []; asked = key; let v = null;
      try { const c = JSON.parse(JSON.stringify(run)); R.walk(c, node); v = R.stall.view(c); } catch (e) { /* not a door one can go through */ } if (!v || !v.wares) return [];
      fresh(); const at = run.at; clearInterval(watch); watch = setInterval(() => { const G = BT.Game, day = G && G.run; if (!S.on && day === run && !(Cine.title && Cine.title.up) && (run.at === at || R.phase(run) === 'stall')) return; clearInterval(watch); asked = ''; if (!S.on) { free(); empty(); } }, 1500);
      const night = BT.UI && BT.UI.night; return coming(v).concat(night && night.ahead ? night.ahead(run, v, BT.UI.stall.large()) : []).map((job) => () => (asked === key ? job() : null));
    },
    stock(list, shake, raise) { if (!L) build(); setStock(list, shake, raise); S.todo.push(...stockJobs(list, shake, raise), ...partJobs(GOING), () => { candy(24); }, ...stockJobs(list, shake, raise, true)); }, pick(i) { if (i !== S.sel) { S.sel = i === undefined ? null : i; S.stare = 0; const w = i === null || i === undefined ? null : hangs(i); if (w) w.v += (i % 2 ? 1 : -1) * 3.4; } },
    /* a ring round what goes with something of theirs */
    glow(list) { S.glow = list || []; },
    say(line) { S.line = String(line || ''); S.said = 0; S.sayFor = clamp(S.line.length * 0.042, 0.7, 3); if (S.line) sfx('eddie_psst', { vol: 0.5 }); return S.sayFor; },
    act(kind, o = {}) { if (!L) build(); return (ACT[kind] || (() => ({})))(o); },
    /* the page's old way of telling him things. Goes with the old game.js */
    react(kind, o = {}) { if (kind && kind.kind) { o = kind; kind = o.kind; } if (/^(broke|tug|half)$/.test(kind)) ACT[kind](); },
    /* a price tag on somebody else's canvas, in pixels: ticket(g, '+4', x, y, {on, dear, k, rot}) */
    ticket(g, str, x, y, o = {}) { const q = tag(str, o.on ? 'on' : o.dear ? 'dear' : '', o.rar, o.big || 1), k = o.k === undefined ? 1 : o.k; g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(k, k); g.drawImage(q.c, -q.w / 2, -q.h / 2, q.w, q.h); g.restore(); },
    picture(kind, id, size) { const D = Math.min(3, window.devicePixelRatio || 1), c = I.canvas(size * 1.5 * D, size * 1.5 * D), g = c.getContext('2d'); g.drawImage(ware(kind, id, size * D), 0, 0, c.width, c.height); Object.assign(c.style, { width: size * 1.5 + 'px', height: size * 1.5 + 'px', margin: -size * 0.25 + 'px' }); c.className = 'thing'; c.setAttribute('aria-hidden', 'true'); return c; },
    spots() { const l = now(), w = Math.min(l.side && !l.short ? 108 * l.unit : 74 * (l.unit || 1), (Math.abs(l.pins[1][0]) - Math.abs(l.pins[0][0])) * l.S), h = 110 * l.S; return l.pins.map(([x, y], i) => ({ x: Math.round(l.cx + x * l.S - w / 2), y: Math.round(l.st + (y - 3) * l.S), w: Math.round(w), h: Math.round(Math.min(h, l.B - l.st - (y - 3) * l.S + (i > 4 ? 4 : 0))) })); },
    /* he only stands there and breathes: no hand on its way, nothing in the air, nothing being said */
    get still() { return !!S.on && !S.quiet && !S.jobs[-1] && !S.jobs[1] && !S.thrown && !S.face && !S.todo.length && S.shake < 0.01 && S.ow.t > 2 && S.said > Math.max(S.sayFor + 2.4, 3.4); },
    ground,
    get sheetTop() { return plan(Stage.view).B; },
    /* where he stands, and across: window, the part of the glass that is his, paper: where the one about a thing may hang, talk: where his words are. [x, y, w, h] in stage pixels */
    get at() { const l = now(); return { x: l.cx, y: l.B * 0.62, window: l.window, paper: l.paper, talk: l.talk }; },
    /* the counter is up */
    get night() { return !!S.night; }, set night(v) { S.night = !!v; },
    leave() {
      ready(); S.todo = []; S.coatTo = 0; S.line = ''; clearDesk(); S.sel = null; S.quiet = true; let hit = 0; const at = (k, u, t, f) => { if (u > t && !(hit & k)) { hit |= k; f(); } };
      return Cine.play({ dur: 1.85, draw(g, t, dt, u) {
        at(1, u, 0.14, () => { sfx('toilet_flush'); Stage.shake(0.3); }); at(2, u, 1.42, () => sfx('door_close')); at(4, u, 1.66, () => Stage.shake(0.6)); S.swirl = clamp((u - 0.2) / 1.2); if (made !== scene()) ready();
        const c = clamp((u - 1.36) / 0.3), step = 1 - smooth(1.26, 1.62, u); if (L.side) walk(step, -L.deep * smooth(0.1, 0.55, u), smooth(0.1, 0.6, u)); else still(); paint(g, t, dt, { words: false });
        if (c > 0 || (L.side && step < 1)) drawDoor(g, (1 - inCubic(c)) * 1.5, { latch: 1 - clamp((u - 1.68) / 0.1), step, gone: true });      // he has flushed himself: no shoes under it
      }, end() { still(); free(); empty(); if (Cine.pageWipe) Cine.pageWipe({ ink: NIGHT, accent: SUN, pale: BONE }); } });
    },
    /* his parts, for whoever has to draw the same man somewhere else (src/subjects/eddie.js). paint(g, key): one of PART, with nothing baked */
    pieces() { if (!Q) Q = buildEddie(); return { Q, HANDS, WRIST, digit, nail, plaster, thing: (g, kind, id) => { (WARE[kind] || WARE.trinket)(g, id); }, paint(g, key) { g.save(); PART[key]()[1](g); g.restore(); }, box: (key) => bounds(PART[key]()[0]) }; },
    free() { free(); empty(); }, get state() { return S; },
  };
})(window.BT = window.BT || {});

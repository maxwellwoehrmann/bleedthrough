/* BLEEDTHROUGH: stall three, and Sticky-Fingers Eddie, who lives there now.
   He is too tall for it, so he is wedged: head under the light, a hand on each side of his coat. What hangs in the coat is the shop, and nothing else is:
   the three knickknacks on his right, paper and sweets and trouble on his left. BT.UI.stall lays buttons over them and the counter under them.

     await Cine.stall.enter(run)     the door swings, he opens the coat. A run that is at Eddie's, or {wares: [...]}. enter(run, {door: false}): he stands there at once
     Cine.stall.draw(g, t, dt)       every frame while the counter is up
     await Cine.stall.leave()        down the hatch
     Cine.stall.sheetTop             stage pixels: he needs everything above this line, the counter has the rest
     Cine.stall.spots()              [{x, y, w, h}] stage pixels: where the seven wares hang, and last the slip that shakes the coat

     Cine.stall.stock(wares, shake)  what hangs there: [{kind, id, price, sold, can, style, fits}], and {price, can} for the slip. New things swing in
     Cine.stall.pick(slot | null)    the one they are looking at. 7 is the slip
     Cine.stall.glow([slots])        a ring round these: they go with something
     Cine.stall.say(line)            he whispers it, and his mouth moves for as long as it takes
     Cine.stall.act(kind, o) -> {x, y, arrive, out}
         give {slot}                 takes it off its pin, loves it for a moment, lets you have it
         take {kind, id}             catches what you sell him, bites it, throws it next door
         raise {kind, id, from, to}  catches it, red pen, throws it back
         swap {slot, kind, id}       both at once. That is what the second hand is for
         shake {wares, shake}  broke  tug  no  nod
         x, y: where his hand will be, in stage pixels, arrive seconds from now, to throw something at. out: a promise of {x, y} when something leaves it
     Cine.stall.picture(kind, id, size) -> canvas    the same thing for a sheet of paper

   Units: S stage pixels each, 0,0 at the top in the middle. A short phone is wide for its height: he is smaller there and the coat reaches further. */
(function (BT) {
  'use strict';
  const I = BT.Ink, Stage = BT.Stage, Cine = BT.Cine, K = Cine.kit;
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, form, blot, brush, bristles, feather, merge, spatter } = I;
  const { NIGHT, TEAL, HOT, SUN, BONE, BLUE, dline, tube, quad, oval, sfx, wrap } = K;
  const scrawl = (g, str, x, y, z, c, r = 0, font = 'Hand') => { g.save(); g.translate(x, y); g.rotate(r); g.font = `${z}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(str, 0, 0); g.restore(); };
  const HEAD = 186, SUNK = 62, HOLD = 204;                     // his eyes, how far his neck is sunk into his shoulders, and where he holds the coat

  // ============================================================ where everything is
  function plan(v) {
    const st = v.safe.top, low = clamp(v.H * 0.46 + 26, 320, 452) + v.safe.bottom * 0.7, B = Math.round(v.H - low), S = clamp((B - st) / 462, 0.6, 1.16), half = v.W / 2 / S, X = half - 38 / S, O = half - 8 / S;
    const z = clamp((v.W / 2 - 44 * S - 8) * 0.385, 48, 66) / S, a = 44 + (O - 44) * 0.265, b = 44 + (O - 44) * 0.75, r = 108, y = 225, e = 8;       // a, b: the two columns of a wing
    return { W: v.W, H: v.H, U: v.W / 390, hU: v.H / (v.W / 390), st, B, S, half, X, O, z, h: (v.H - st) / S, pins: [[-a, y], [-b, y + e], [-b, y + r + e], [a, y], [b, y + e], [a, y + r], [b, y + r + e], [-a, y + r]], key: [v.W, v.H, st].join() };
  }
  let L = null, Q = null, room = null, door = null;
  const S = { on: false, quiet: false, coat: 0, coatTo: 0, coatV: 0, wares: [], slip: null, sel: null, line: '', said: 9, sayFor: 0, jobs: {}, face: null, look: { x: 0, y: 0 }, shake: 0, swirl: 0, sag: { [-1]: 0, 1: 0 }, ow: { t: 99, line: '' }, thrown: null, bump: 9, timers: [], stare: 9, glow: [] };
  const eddie = (g) => { Stage.screen(g); g.translate(Stage.view.W / 2, L.st); g.scale(L.S, L.S); return g; }, onStage = (x, y) => ({ x: L.W / 2 + x * L.S, y: L.st + y * L.S });

  // ============================================================ the stall, painted once
  function bake(g) {
    eddie(g); I.seed(71000); g.fillStyle = NIGHT; g.fillRect(-400, -90, 800, 1500);
    // back wall tiles: teal, laid by somebody in a hurry
    const R = rnd(9);
    for (let r = 0; r < 18; r++) for (let c = -7; c < 8; c++) { const x = c * 41 + (r % 2) * 20, y = 104 + r * 33; if (R() < 0.07) continue; const f = form(`${x - 18},${y}! ${x + 18},${y + R.range(-1, 1)}! ${x + 18},${y + 28}! ${x - 18},${y + 28 + R.range(-1, 1)}!`, { w: [0, 0], rough: 0.8 }); f.inn.fill(g, TEAL); if (R() < 0.2) brush(`${x - 12},${y + 6},.6 ${x},${y + 4},2.2 ${x + 10},${y + 6},.6`).fill(g, BONE); if (R() < 0.16) brush(`${x - 10},${y + 2},1 ${x - 2},${y + 14},1.6 ${x + 6},${y + 26},.6`).fill(g, NIGHT); }
    pipe(g);
    // floor
    blot('-400,700! 400,700! 400,1500! -400,1500!').fill(g, NIGHT); for (let i = 0; i < 9; i++) brush(`${-360 + i * 90},702,3 ${-430 + i * 108},1010,2`).fill(g, TEAL);
  }
  const pipe = (g) => { for (const [a, b] of [[NIGHT, 28], [BONE, 15]]) brush(`96,60,${b} 97,240,${b} 95,640,${b}`, { rough: 0.6 }).fill(g, a); brush('102,60,5 103,240,6 101,640,5').fill(g, NIGHT); for (const y of [150, 330]) form(`82,${y}! 111,${y}! 111,${y + 14}! 82,${y + 14}!`, { w: [2, 4] }).draw(g, BONE, NIGHT); };
  /* what the tube over his head cuts out of the dark. A picture of its own, because the tube has its moments */
  function bakeLight(g) {
    eddie(g); I.seed(71300); const cone = form('-98,92! 98,92! 152,330 182,700! -182,700! -152,330', { w: [0, 0], rough: 1.6 }); cone.inn.fill(g, SUN);
    g.save(); cone.inn.clip(g); for (let r = 0; r < 19; r++) { brush(`-200,${101 + r * 33},2.2 0,${101.8 + r * 33},3.4 200,${101 + r * 33},2.2`, { rough: 0.8 }).fill(g, NIGHT); for (let c = -5; c < 6; c++) { const x = c * 41 + (r % 2) * 20 + 20.5; brush(`${x},${102 + r * 33},2.2 ${x},${134 + r * 33},3`, { rough: 0.6 }).fill(g, NIGHT); } } pipe(g); quad(g, [108, 86, 160, 86, 134, 196, 108, 196], NIGHT); g.restore();
  }
  /* partitions stand in front of the light and behind the coat */
  function bakeWalls(g) {
    eddie(g); I.seed(71500);
    for (const s of [-1, 1]) {
      const p = form(`${s * 152},${96}! ${s * 420},${68}! ${s * 420},1500! ${s * 140},900!`, { w: [2, 6], shade: s < 0 ? 0.2 : 2.6, rough: 1 }); p.draw(g, TEAL, NIGHT);
      p.within(g, (g) => { blot(s < 0 ? '-120,90! -163,90! -158,300 -166,520 -158,900! -120,900!' : '130,80! 420,60! 420,122 300,114 190,118 184,300 190,520 176,900! 420,1500! 120,1500!', { rough: 2 }).fill(g, NIGHT); if (s > 0) feather('188,122 182,300 188,520 176,800', { n: 34, len: [6, 22], w: 8, dir: Math.PI, flat: 1 }).fill(g, NIGHT); });
      brush(`${s * 152},95,5 ${s * 260},86,6 ${s * 420},71,5`, { rough: 0.8 }).fill(g, BONE);
    }
    for (const [s, x, y, z, c, r] of [['X>O', -184, 128, 17, BONE, -0.1], ['no u', -183, 148, 16, SUN, 0.06], ['flush twice', -236, 112, 17, BONE, -0.06], ['or else', -234, 132, 17, BONE, -0.02]]) scrawl(g, s, x, y, z, c, r);
  }
  /* the door you came through, seen from outside. mostly other people's opinions */
  function bakeDoor(g) {
    const W = 390, H = L.hU; g.translate(0, H / 2); I.seed(72000);
    const d = form(`-196,0! -196,${-H}! 196,${-H}! 196,0!`, { w: [0, 0], rough: 0.6 }); d.draw(g, HOT, NIGHT);
    d.within(g, (g) => {
      blot(`120,${-H - 4}! 210,${-H - 4}! 210,10! 146,10! 136,-200 150,-420 134,-600`, { rough: 2.4 }).fill(g, NIGHT); feather(`128,${-H} 146,-430 134,-200 146,0`, { n: 46, len: [8, 34], w: 10, dir: Math.PI + 0.1, flat: 1 }).fill(g, NIGHT); blot(`-210,${-H - 4}! 210,${-H - 4}! 210,${-H + 22} 60,${-H + 14} -90,${-H + 24} -210,${-H + 16}!`, { rough: 1.6 }).fill(g, NIGHT); brush(`-184,-20,2 -186,${-H / 2},4 -184,${-H + 40},1.4`).fill(g, BONE);
      const T = (s, x, y, z, r, c, f) => scrawl(g, s, x, y, z, c, r, f), m = -H * 0.5;
      T('3', 0, m - H * 0.2, 150, -0.03, NIGHT, 'Display'); T('3', -5, m - H * 0.2 - 6, 150, -0.03, SUN, 'Display');
      T('OCCUPIED since 1987', -36, m - 34, 25, -0.05, BONE); T('call Eddie', -92, m + 14, 27, 0.05, SUN); T('do NOT call Eddie', -46, m + 48, 24, -0.03, BONE); T('he answers', 26, m + 78, 21, 0.06, NIGHT);
      T('here I sit', -118, m + 128, 21, -0.08, NIGHT); T('behind on my math', -88, m + 152, 21, -0.05, NIGHT); T('zeus was here', 26, m + 194, 25, 0.08, BONE);
      // an old game, never finished
      g.save(); g.translate(-108, m + 236); g.rotate(-0.08); for (const q of [-13, 13]) { brush(`${q},-42,3 ${q + 1},0,4.4 ${q},42,2.6`).fill(g, BONE); brush(`-42,${q},3 0,${q + 1},4.4 42,${q},2.6`).fill(g, BONE); } for (const [x, y] of [[-27, -27], [0, 0]]) { brush(`${x - 8},${y - 8},3 ${x + 8},${y + 8},4`).fill(g, BLUE); brush(`${x + 8},${y - 8},3 ${x - 8},${y + 8},4`).fill(g, BLUE); } for (const [x, y] of [[27, -27], [-27, 27]]) brush(`${x},${y - 8},3 ${x - 8},${y},3.4 ${x},${y + 8},3 ${x + 8},${y},3 ${x},${y - 9},2`).fill(g, NIGHT); g.restore();
    });
    // hinges on the left, a latch on the right
    for (const y of [-H * 0.82, -H * 0.2]) { form(`-196,${y - 26}! -158,${y - 26}! -150,${y - 12}! -150,${y + 12}! -158,${y + 26}! -196,${y + 26}!`, { w: [2, 5] }).draw(g, TEAL, NIGHT); for (const d2 of [-14, 14]) oval(g, -168, y + d2, 4, 4, NIGHT); }
    form(`104,${-H * 0.47 - 30}! 172,${-H * 0.47 - 30}! 172,${-H * 0.47 + 30}! 104,${-H * 0.47 + 30}!`, { w: [2.4, 6] }).draw(g, BONE, NIGHT); oval(g, 138, -H * 0.47, 21, 21, NIGHT);
  }

  // ============================================================ Eddie, in pieces
  /* a fingernail somebody has been biting */
  const nail = (x, y, a, l = 8, w = 7) => { const c = Math.cos(a), s = Math.sin(a), p = (u, v) => `${(x + u * c - v * s).toFixed(1)},${(y + u * s + v * c).toFixed(1)}`; return form(`${p(-l * 0.5, -w * 0.42)} ${p(-l * 0.62, 0)} ${p(-l * 0.5, w * 0.42)} ${p(l * 0.4, w * 0.5)}! ${p(l * 0.5, 0)} ${p(l * 0.4, -w * 0.5)}!`, { w: [0.8, 2], rough: 0.2, step: 2 }); };
  /* his left hand, which is on our right: the other one is this one in a mirror. Each has its origin where it touches something, and `wrist` is where the sleeve goes */
  function buildHands() {
    const skin = { w: [1.8, 5.2], shade: 0.8, rough: 0.4, step: 2.5 }, li = (...q) => merge(...q.map((s) => brush(s, { rough: 0.25, step: 2 }))), H = {};
    I.seed(74000);
    H.grip = { wrist: [2, -50], out: form('-27,-27 -15,-28.4 -5,-33! -13,-52! 14,-62! 27,-46 37,-31 41,-18 38,-8.5! 42,0 38.5,8! 39,15 33.5,22! 30,28 20,31.5 8,29 -3,30 -12,27.4 -20,26.6 -25.6,21 -21.5,15.4! -30,15 -36,8.6 -30.5,1.8! -38,0.8 -41.6,-6 -35,-13! -36.4,-20.6', skin),
      lines: li('-34,-13,1 -18,-13.2,3 -2,-15,4.4 16,-13.4,3.4 29,-9,.8', '-30,1.9,1 -14,1,3 1,-.6,4.4 18,1,3.4 31,3.6,.8', '-21,15.4,1 -8,14.7,2.8 4,13.6,4 18,14.8,3 29,17,.8', '-1,-29,.5 2.6,-23,2.2 0,-17,.5', '4,-28,.4 7,-23,1.6 5,-18,.4', '0,-11,.5 3.4,-6,2.2 1,-2.4,.5', '6,-10,.4 8.6,-6,1.6 7,-2.6,.4', '1,3.6,.5 4,7.4,2 2,11.4,.5', '2,17.6,.5 5,21.4,1.8 3,25.6,.5', '10,-30,.6 18,-24,3 26,-14,1', '2,-46,.6 14,-38,2.6 22,-30,.6'),
      dark: blot('46,-34! 48,34! 8,40! 14,31 27,25 32,16 35,4 34,-10 30,-24 20,-42 12,-64! 40,-64!'), comb: feather('30,-24 34,-10 35,4 32,16 26,25', { n: 13, len: [4, 11], w: 4, dir: Math.PI + 0.15, flat: 1 }),
      nails: [nail(-30.4, -20.4, 0.06), nail(-35.4, -6.2, 0), nail(-30.4, 8.4, -0.06), nail(-20.6, 21, -0.12, 7, 6)], plaster: form('-19,1.4! -7,1! -7.6,14.4! -19.4,14.2!', { w: [1.2, 2.6], rough: 0.3, step: 2 }) };
    H.pinch = { wrist: [50, 40], out: form('-5,-4 -4,-15 4,-26 9,-29! 3,-41 2,-52 9,-56 15,-48 19,-33! 19,-47 23,-60 31,-60 32,-47 30.5,-31! 37,-44 45,-51 50.6,-46 48,-34 42,-19 47,-4 51,12 62,38! 38,50! 30,31 18,25 6,15 -4,8 -7,2!', skin),
      lines: li('-6,2,1 4,-1,3 12,-8,3.6 21,-9,2.6 28,-4,.8', '9,-29,1 16,-22,3 20,-13,1', '19,-33,1 25,-25,3 27,-14,1', '30.5,-31,1 35,-24,2.6 35,-14,.8', '0,-21,.5 5,-18,2.2 8,-22,.5', '4,-40,.4 9,-38,1.8 14,-41,.4', '21,-46,.4 26,-44,1.8 31,-46,.4', '38,-38,.4 43,-35,1.8 47,-37,.4', '10,17,.4 13,12,2.2 11,7,.4', '16,26,.6 26,16,3.4 30,4,.8'),
      dark: blot('56,-52! 70,40! 40,60! 33,40 44,26 42,6 36,-8 41,-20 46,-34!'), comb: feather('36,-8 42,6 44,24 36,38', { n: 11, len: [4, 12], w: 4.4, dir: Math.PI + 0.1, flat: 1 }), nails: [nail(-1.6, -8, 1.75, 8, 6.4), nail(-0.6, 6.2, 0.5, 7.6, 6)] };
    H.open = { wrist: [27, -34], out: form('16,-38! 2,-36 -10,-37 -19,-33 -16,-25 -4,-21! -20,-22 -34,-20 -38,-13 -30,-8 -12,-7! -26,-3 -40,3 -42,11 -34,14 -14,7! -24,17 -33,29 -30,36 -22,35 -8,21! -4,30 -2,41 5,45 11,39 12,24 24,12 40,-8! 34,-34!', skin),
      lines: li('-6,-20.6,1 4,-18,3 12,-18,.8', '-13,-7,1 -2,-6,3 8,-9,.8', '-15,7,1 -4,5,3 6,-1,.8', '-8,21,1 -1,14,3 2,6,.8', '16,-14,.6 14,-2,3 20,8,.8', '-16,-15,.4 -15,-11,1.6 -17,-8,.4', '-22,1,.4 -20,5,1.6 -21,9,.4'),
      dark: blot('46,-20! 30,18! 14,34! 14,48! 0,48! 8,40 8,26 20,10 30,-4 36,-22!'), comb: feather('8,26 20,10 30,-4', { n: 8, len: [4, 10], w: 4, dir: Math.PI + 0.7, flat: 1 }), nails: [] };
    return H;
  }
  function buildEddie() {
    const Q = {}; I.seed(73000);
    // ---- head, origin between the eyes
    Q.face = form('-47,-44 -52,0 -49,34 -40,70 -22,98 0,108 24,98 41,70 48,34 51,0 47,-44 0,-64', { w: [1.8, 6], shade: 0.6, rough: 0.8 });
    Q.faceSh = blot('26,-70! 36,-34 30,-8 38,14 28,40 34,62 18,86 14,112! 60,112! 70,-70!', { rough: 1.2 }); Q.faceFe = feather('33,-40 30,-8 37,14 28,42 33,62 19,86', { n: 18, len: [6, 18], w: 5, dir: Math.PI + 0.3 });
    Q.hollow = blot('-44,44! -30,50 -20,64 -25,80! -34,74 -42,62'); Q.hollowFe = feather('-28,50 -20,64 -25,80', { n: 6, len: [4, 11], w: 4, dir: 0.2 });
    Q.earL = form('-46,-8! -66,-22 -76,-2 -68,24 -50,30!', { w: [1.6, 4], shade: 2.4 }); Q.earR = form('46,-8! 66,-22 77,-2 68,24 50,30!', { w: [1.6, 5], shade: 0.8 }); Q.earIn = merge(blot('-52,-2! -62,-10 -68,2 -62,16 -54,18!'), blot('52,-2! 62,-10 68,2 62,16 54,18!')); Q.earLn = merge(brush('-52,-2,1 -64,-8,3 -66,8,2.4 -58,18,.6'), brush('52,-2,1 64,-8,3 66,8,2.4 58,18,.6'));
    Q.socket = merge(blot('-44,-8! -30,-18 -12,-14 -5,2! -8,20 -22,27 -38,23 -45,8!', { rough: 0.8 }), blot('44,-8! 30,-18 12,-14 5,2! 8,20 22,27 38,23 45,8!', { rough: 0.8 }));
    Q.bags = merge(brush('-42,24,.6 -28,35,4 -12,30,.8'), brush('42,24,.6 28,35,4 12,30,.8'), brush('-38,34,.4 -26,42,2.4 -14,38,.4'), brush('38,34,.4 26,42,2.4 14,38,.4'));
    Q.nose = form('-7,-6 -10,12 -17,30 -23,44 -17,58 -4,63 8,62 20,56 24,42 17,28 11,12 8,-6', { w: [1.6, 5], shade: 0.7, rough: 0.6 }); Q.noseSh = blot('12,-12! 8,20 20,40 12,54 14,68! 36,68! 36,-12!', { rough: 0.8 }); Q.noseTip = merge(brush('-17,34,.5 -19,44,2.4 -15,53,.6', { rough: 0.4 }), brush('-12,31,.4 -14,38,1.6 -12,44,.4', { rough: 0.4 })); Q.nostr = merge(brush('-13,57,1 -8,54,3.6 -3,58,1'), brush('7,57,1 12,53,3.6 17,55,1'));
    Q.stub = merge(spatter(-4, 84, 0, 6.2, 22, 26, 1.5, 4), spatter(-30, 70, 1.4, 1.4, 20, 9, 1.4, 5));
    Q.hat = form('-56,-26! -60,-62 -44,-104 -8,-126 34,-122 66,-106 92,-82 104,-56 96,-40 80,-44 70,-60! 62,-48 56,-26! 0,-20', { w: [2.4, 8], shade: 0.7, rough: 1 }); Q.hatSh = blot('10,-128! 40,-104 60,-84 74,-58! 60,-20! 120,-20! 120,-130!', { rough: 1.4 }); Q.hatFe = feather('14,-122 42,-102 62,-80 72,-58', { n: 13, len: [8, 24], w: 7, dir: Math.PI - 0.2 });
    Q.hatLn = merge(...['-40,-46,1 -42,-78,3.6 -26,-108,1', '-20,-46,1 -18,-82,3.6 -6,-116,1', '4,-46,1 8,-80,3.2 14,-110,.8'].map((s) => brush(s, { rough: 0.8 }))); Q.hatHi = bristles('-50,-60,6 -42,-90,12 -20,-112,6', { n: 5, w: 1.8 });
    Q.brim = form('-60,-18! -62,-48! -30,-54 0,-55 32,-54 61,-48! 60,-18! 0,-12', { w: [2, 6], shade: 0.9 }); Q.brimLn = merge(...[-48, -34, -20, -6, 8, 22, 36, 49].map((x) => brush(`${x},-50,1.4 ${x + 1},-34,3.6 ${x},-17,1.4`, { rough: 0.5 }))); Q.pom = blot(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, r = i % 2 ? 19 : 12; return `${(104 + Math.cos(a) * r).toFixed(1)},${(-44 + Math.sin(a) * r).toFixed(1)}${i % 2 ? '!' : ''}`; }).join(' '));
    Q.hair = merge(...['-50,-26! -66,4 -60,40 -72,66! -56,58 -54,82! -46,54 -44,10!', '-40,-24! -44,-4 -34,8! -32,-10 -24,-22!', '46,-26! 62,6 58,44 70,72! 54,62 50,88! 42,56 42,8!', '28,-22! 40,-8 36,8! 24,-8 14,-20!', '-12,-20! -10,-4 0,6! 2,-8 8,-20!'].map((s) => blot(s, { rough: 0.8 }))); Q.hairHi = merge(bristles('-58,0,4 -56,30,8 -62,56,4', { n: 3, w: 1.6 }), bristles('54,4,4 54,34,8 60,60,4', { n: 3, w: 1.6 }));
    /* the red pen he borrowed from the staff room for ever. 58 long, the point down */
    Q.pen = form('-3.6,-29! 3.6,-29! 3.8,17! 0,29! -3.8,17!', { w: [1.4, 3], rough: 0.3, step: 2 }); Q.penTop = blot('-4,-30! 4,-30! 4,-17! -4,-17!', { rough: 0.3 }); Q.penTip = blot('-1.9,23! 1.9,23! 0,30!', { rough: 0.2 });
    // ---- the porcelain, only seen once he is on his way through it
    Q.tank = form('-86,400! 86,400! 82,520! -82,520!', { w: [3, 8] }); Q.lid = form('-94,384! 94,384! 92,404! -92,404!', { w: [2, 6] }); Q.tankSh = blot('44,380! 100,380! 100,530! 50,530! 58,470 48,430');
    Q.bowl = form('-112,556 -84,528 0,518 84,528 112,556 96,598 62,640 46,668 50,730! -50,730! -46,668 -62,640 -96,598', { w: [3, 9] }); Q.bowlSh = blot('30,500! 130,500! 130,740! 20,740! 26,680 44,640 72,600 84,566'); Q.bowlFe = feather('80,570 70,602 42,642 24,684', { n: 14, len: [8, 26], w: 8, dir: Math.PI, flat: 1 });
    // ---- neck, shirt, pass
    Q.neck = form('-20,70! -22,120 -34,150! 38,150! 26,120 24,70!', { w: [1.6, 5] }); Q.neckSh = blot('-26,96! 30,84! 44,160! 6,160! 10,124 -6,112'); Q.apple = brush('-8,118,.8 -2,126,5 -9,136,.8');
    Q.shirt = form('-60,138! -30,140 0,166! 34,140 66,138! 78,420! 74,640! -74,640! -76,420!', { w: [2, 5] }); Q.shirtSh = blot('24,130! 90,130! 90,650! 30,650! 40,500 24,380 36,260'); Q.shirtFe = feather('28,170 34,260 25,380 38,500', { n: 20, len: [8, 24], w: 8, dir: Math.PI, flat: 1 }); Q.stripes = merge(...Array.from({ length: 10 }, (_, i) => brush(`-92,${186 + i * 44},12 0,${195 + i * 44},15 92,${186 + i * 44},12`, { rough: 0.9 })));
    Q.pass = form('-28,1! 29,0! 31,39! -28,40!', { w: [1.6, 4.4], rough: 0.5 });
    // ---- the coat, shut
    Q.shut = form('-30,150! -84,136 -112,168 -120,260 -126,430 -146,706! -60,722 0,712 60,722 146,706! 128,430 122,260 114,168 86,136 30,150! 0,176', { w: [3, 9], shade: 0.8, rough: 1.4 }); Q.shutLn = merge(brush('4,176,2 10,340,4 2,520,3 12,706,2', { rough: 1 }), brush('-60,180,.8 -72,320,4 -70,520,1'), brush('66,190,.8 78,320,4 76,480,1'), brush('-20,196,1 -32,226,4 -14,250,1')); Q.shutHi = bristles('-104,176,8 -112,280,16 -114,400,8', { n: 6, w: 2.4 });
    Q.colL = form('-14,168! -60,144 -92,96! -104,74! -72,82 -44,104 -26,134!', { w: [2, 6], shade: 2.2 }); Q.colR = form('14,168! 62,144 96,96! 110,72! 76,82 46,104 28,134!', { w: [2, 7], shade: 0.7 }); Q.colLin = merge(blot('-24,140! -46,108 -76,88! -60,108 -40,132!'), blot('26,140! 48,108 80,88! 62,108 42,132!'));
    Q.shoe = form('-34,0! -36,-16 -20,-30 6,-30! 26,-20 40,-8 40,0!', { w: [2, 5] }); Q.shoeSh = blot('-40,-10! 44,-12! 44,4! -40,4!');
    // the neighbour, upside down
    Q.sneak = form('-14,0! -18,-34 -30,-52 -26,-70 -6,-72 8,-58 14,-34 14,0!', { w: [2, 5.5], shade: 0.5 }); Q.sneakSole = blot('-32,-48! -30,-74 -6,-80 12,-62 18,-44! 10,-52 -4,-68 -22,-66 -26,-50!');
    Q.moth = [form('0,1! 4,-11 15,-17 21,-9 13,0!', { w: [1.4, 3], step: 2, rough: 0.4 }), form('0,0! 12,1 16,9 7,13 1,7!', { w: [1.4, 3], step: 2, rough: 0.4 })]; Q.burst = blot(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, r = i % 2 ? 14.6 : 19 + (i * 7 % 5) * 0.7; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}!`; }).join(' '), { rough: 0.5 }); Q.star = blot('0,-20! 5,-6! 20,-5! 8,4! 13,19! 0,10! -13,19! -8,4! -20,-5! -5,-6!', { rough: 0.6 });
    { const q = rnd(31), pts = (d) => Array.from({ length: 17 }, (_, j) => { const a = -2.1 + j / 16 * 7.1, r = 42 * (1 + q.range(-0.03, 0.03) + j * 0.005); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 1.02).toFixed(1)},${(j === 0 || j === 16 ? 1.6 : 4.4) + d}`; }).join(' '), a = pts(0); Q.ring = brush(a, { rough: 0.8 }); Q.ringInk = brush(a.replace(/,([\d.]+)(?= |$)/g, (m, w) => ',' + (+w + 3.4)), { rough: 0.8 }); }
    Q.note = form('-62,-46! 58,-49! 62,44! -59,48!', { w: [1.8, 5], rough: 0.8 });
    Q.hands = buildHands(); return Q;
  }
  /* the wings of the coat, cut for this phone: black outside, red inside, and as wide as the glass lets them */
  function buildWings() {
    const { X, O, pins } = L, mid = (Math.abs(pins[0][0]) + Math.abs(pins[1][0])) / 2, W = {}; I.seed(75000);
    for (const s of [-1, 1]) {
      const p = (list) => list.map(([x, y, c]) => `${(s * x).toFixed(1)},${y}${c ? '!' : ''}`).join(' '), b = (list) => list.map(([x, y, w]) => `${(s * x).toFixed(1)},${y},${w}`).join(' ');
      W[s] = { out: form(p([[24, 206, 1], [60, 190], [X * 0.6, 180], [X - 2, 182], [X + 16, 194, 1], [O + 5, 262], [O + 12, 360], [O + 9, 480], [O + 24, 722, 1], [96, 716, 1], [66, 560], [46, 400], [32, 280, 1]]), { w: [2, 7], shade: s < 0 ? 2.4 : 0.8, rough: 1.2 }),
        lin: blot(p([[42, 236, 1], [64, 216], [X * 0.6, 205], [X - 4, 204, 1], [X + 7, 250], [O - 4, 310], [O - 1, 400], [O - 5, 500], [O + 8, 702, 1], [106, 696, 1], [80, 560], [60, 400], [50, 300, 1]]), { rough: 1 }),
        sh: merge(brush(b([[mid - 4, 196, 3], [mid + 3, 290, 7], [mid - 2, 400, 9], [mid + 8, 560, 12], [mid + 16, 720, 14]]), { rough: 1.3 }), brush(b([[X - 12, 214, 5], [X - 30, 236, 3], [X - 58, 250, 0.6]]), { rough: 0.8 }), brush(b([[X - 6, 222, 4], [X - 12, 262, 3], [X - 26, 300, 0.6]]), { rough: 0.8 })),
        fold: brush(b([[44, 222, 14], [49, 330, 18], [63, 470, 24], [89, 720, 34]]), { rough: 1.3 }),
        comb: feather(b([[O + 2, 232, 1], [O - 3, 330, 1], [O - 2, 440, 1], [O + 6, 690, 1]]), { n: 26, len: [6, 17], w: 7, dir: s < 0 ? 0.1 : Math.PI - 0.1, flat: 1 }), rim: bristles(b([[X - 40, 184, 3], [X * 0.6, 185, 6], [74, 194, 3]]), { n: 3, w: 1.8 }) };
    }
    return W;
  }
  function build() {
    L = plan(Stage.view);
    if (!room) { room = Stage.layer((c) => { L = plan(Stage.view); bake(c); }, 0.9); room.light = Stage.layer((c) => { L = plan(Stage.view); bakeLight(c); }, 0.9); room.walls = Stage.layer((c) => { L = plan(Stage.view); bakeWalls(c); }, 0.9); }
    if (!Q) Q = buildEddie(); if (Q.key !== L.key) { Q.key = L.key; Q.wings = buildWings(); }
  }
  function free() { if (room) { room.light.free(); room.walls.free(); room.free(); room = null; } if (door) { door.free(); door = null; } S.on = false; bub = null; }

  // ============================================================ what he sells. 64 unit box, 0,0 in the middle
  const cross = (g, x, y, r, w = 4.4) => { brush(`${x - r},${y - r},${w * 0.7} ${x},${y},${w * 1.1} ${x + r},${y + r},${w * 0.8}`, { step: 2 }).fill(g, BLUE); brush(`${x + r},${y - r},${w * 0.7} ${x},${y + 0.5},${w * 1.1} ${x - r},${y + r},${w * 0.8}`, { step: 2 }).fill(g, BLUE); }, slash = (g, q) => brush(q, { step: 2, rough: 0.6 }).fill(g, HOT);
  const MOVE = {
    straight(g) { for (const x of [-14.5, 0, 14.5]) cross(g, x, -7, 5.4, 5.6); slash(g, '-23,-5,1.4 0,-8,4.4 23,-6,1.4'); },
    slant(g) { for (const x of [-13, 0, 13]) cross(g, x, -7 - x, 5.4, 5.6); slash(g, '-21,14,1.4 0,-7,4.4 21,-28,1.4'); },
    long(g) { for (const x of [-16.5, -5.5, 5.5, 16.5]) cross(g, x, -7, 4, 4.8); slash(g, '-23,-5,1.4 0,-8,4 23,-6,1.4'); },
    double(g) { for (const [x, y] of [[-13, -7], [0, -7], [13, -7], [0, -19], [0, 5]]) cross(g, x, y, 4, 4.8); slash(g, '-21,-5,1.4 0,-7.6,3.6 21,-6,1.4'); slash(g, '-1,-27,1.4 0,-7,4 1,14,1.4'); },
    strike(g) { for (const x of [-14, 0, 14]) cross(g, x, -7, 5.4, 5.6); slash(g, '-23,-16,1.4 0,-14,3.8 21,-11,3.6! 0,-7,3 -21,-3,3.4! 0,0,3.8 23,1,1.4'); },
    steal(g) { brush('-8,-17,2 -14,-6,4 -6,5,4.4 8,5,3.6 14,-6,4 7,-18,3 -7,-18,2', { step: 2 }).fill(g, TEAL); cross(g, 0, -6, 9, 6); },
  };
  const WARE = {
    trinket(g, id) { BT.Icons.draw(g, id, 0, 0, 64, { palette: 'color' }); },
    /* squared paper out of somebody else's exercise book */
    sheet(g, id) {
      const f = form('-24,-29! 14,-31! 26,-20! 24,29! -22,31!', { w: [1.8, 5], rough: 0.7, step: 3 }); f.draw(g, BONE, NIGHT);
      f.within(g, (g) => { g.fillStyle = '#9fc3c3'; for (let x = -17.5; x < 26; x += 7.4) g.fillRect(x, -34, 1.1, 68); for (let y = -25; y < 32; y += 7.4) g.fillRect(-28, y, 56, 1.1); blot('14,-32! 27,-19! 13,-17!').fill(g, NIGHT); });
      if (BT.Icons.has('move_' + id)) BT.Icons.draw(g, 'move_' + id, 0, -5, 42, { palette: 'color' }); else (MOVE[id] || MOVE.straight)(g);
      const R = rnd(id.length * 7 + 3); for (let i = 0; i < 2; i++) { let q = ''; for (let x = -17; x < (i ? 9 : 17); x += 3) q += `${x},${17 + i * 6.4 + R.range(-1.6, 1.6)},${R.range(0.8, 2)} `; brush(q.trim(), { step: 1.5, rough: 0.2 }).fill(g, NIGHT); }
    },
    /* still on its backing. Do not lick */
    sticker(g, id) {
      const f = form('-29,-30! 28,-31! 31,29! -28,31!', { w: [1.6, 4.4], rough: 0.5, step: 3 }); f.draw(g, '#d7e4e4', NIGHT); f.within(g, (g) => { g.fillStyle = '#eef6f5'; for (const [x, b] of [[-14, 12], [16, 5]]) { g.beginPath(); g.moveTo(x + 16, -34); g.lineTo(x + b + 16, -34); g.lineTo(x + b - 16, 34); g.lineTo(x - 16, 34); g.fill(); } });
      if (BT.Stickers && BT.Stickers.ART[id]) BT.Stickers.draw(g, id, 0, 0, 58, { shadow: false }); else oval(g, 0, 0, 20, 20, SUN);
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
  function sprite(key, w, h, px, paint, rough = 0.36) { let c = shelf.get(key); if (c) return c; const keep = I.boil; I.boil = 0; c = I.canvas(w * px, h * px); const q = c.getContext('2d'); q.scale(px, px); q.translate(w / 2, h / 2); I.seed(76000); paint(q); I.boil = keep; if (rough) I.inkEdge(c, clamp(px * rough, 0.35, 1.5)); shelf.set(key, c); return c; }
  const ware = (kind, id, px) => { px = Math.max(16, Math.ceil(px / 12) * 12); return sprite([kind, id, px].join(), 96, 96, px / 64, (q) => (WARE[kind] || WARE.trinket)(q, id)); };
  /* any of them, z units across, its middle at x, y */
  function thing(g, kind, id, x, y, z) { const m = g.getTransform(), c = ware(kind, id, z * (Math.hypot(m.a, m.b) || 1)); g.drawImage(c, x - z * 0.75, y - z * 0.75, z * 1.5, z * 1.5); }
  function empty() { shelf.forEach((c) => I.drop(c)); shelf.clear(); }

  /* a price on a string. how: '' | 'on' they are looking at it | 'dear' more than they have | 'sold'. In stage pixels, because it has to be read */
  const RAR = { uncommon: TEAL, rare: HOT, mythical: SUN };
  function tag(price, how, rar, big) {
    const D = Stage.view.dpr, sold = how === 'sold', str = sold ? 'sold' : String(price), z = (sold ? 16 : 19) * big, cz = 15 * big, w = Math.round((sold ? 42 : 27 + 10.5 * str.length) * big) + (rar ? 4 : 0), h = Math.round(21 * big), key = ['tag', str, how, rar, big, D].join();
    const c = sprite(key, w + 12, h + 12, D, (g) => {
      const f = form(`${-w / 2 + 6},${-h / 2}! ${w / 2},${-h / 2 - 1}! ${w / 2 + 1},${h / 2}! ${-w / 2 + 5},${h / 2 + 1}! ${-w / 2 - 2},0!`, { w: [1.3, 3.4], rough: 0.4, step: 3 }), dark = how === 'dear'; f.draw(g, dark ? NIGHT : how === 'on' ? SUN : BONE, dark ? BONE : NIGHT);
      if (rar && RAR[rar]) f.within(g, (g) => quad(g, [-w / 2 - 4, -h, -w / 2 + 8, -h, -w / 2 + 9, h, -w / 2 - 4, h], how === 'on' && rar === 'mythical' ? NIGHT : RAR[rar]));
      g.font = `${z}px Display`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = dark ? BONE : sold ? HOT : NIGHT; const tw = g.measureText(str).width, x = rar && RAR[rar] ? 4 : 0; if (sold) { g.textAlign = 'center'; g.fillText(str, x * 0.5 + 1, 1); return; }
      const all = tw + cz * 1.2, l = -all / 2 + x * 0.8 + 1; g.fillText(str, l, 1); g.drawImage(candy(Math.round(cz)), l + tw, -cz / 2, cz * 1.25, cz);
    }, 0);
    return { c, w: w + 12, h: h + 12 };
  }
  const sweets = {}, candy = (z) => sweets[z] || (sweets[z] = BT.Skin.candy(z));
  function slip(price, how, big) {
    const D = Stage.view.dpr, w = Math.round(62 * big), h = Math.round(50 * big);
    return { c: sprite(['slip', price, how, big, D].join(), w + 14, h + 14, D, (g) => {
      const dark = how === 'dear', f = form(`${-w / 2},${-h / 2 + 2}! ${w / 2 - 3},${-h / 2}! ${w / 2},${h / 2 - 3}! ${w * 0.2},${h / 2}! ${w * 0.1},${h / 2 - 3}! 0,${h / 2 + 1}! ${-w / 2 + 2},${h / 2 - 1}!`, { w: [1.4, 4], rough: 0.6, step: 3 }); f.draw(g, dark ? NIGHT : how === 'on' ? SUN : BONE, dark ? BONE : NIGHT);
      const z = 20 * big, cz = 17 * big, c = dark ? BONE : NIGHT; scrawl(g, 'Shake it', 0, -h * 0.21, 17 * big, c, -0.04); g.font = `${z}px Display`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = c; const s = String(price), tw = g.measureText(s).width, l = -(tw + cz * 1.18) / 2; g.fillText(s, l, h * 0.23); g.drawImage(candy(Math.round(cz)), l + tw, h * 0.23 - cz / 2 - 1, cz * 1.25, cz);
    }, 0), w: w + 14, h: h + 14 };
  }

  // ============================================================ his head
  const ly0 = (ly, s, y) => clamp(ly + s * 2, y - 14, y + 11);
  const redPen = (g, x, y, r, k = 1) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(k, k); Q.pen.draw(g, HOT, NIGHT); Q.penTop.fill(g, NIGHT); Q.penTip.fill(g, NIGHT); dline(g, [[-1.4, -12, 0.4], [-1.6, 2, 1.8], [-1.2, 14, 0.4]], BONE); g.restore(); };
  function head(g, t, o) {
    const { talk, lid, look } = o;
    if (o.pen) redPen(g, 60, -19, -0.42, 1.14);                     // behind his ear, where the staff room can see it
    Q.hair.fill(g, NIGHT); Q.hairHi.fill(g, TEAL);
    Q.earL.draw(g, BONE, NIGHT); Q.earR.draw(g, BONE, NIGHT); Q.earIn.fill(g, HOT); Q.earLn.fill(g, NIGHT); dline(g, [[-70, 14, 2.6], [-74, 24, 2.6], [-68, 28, 2.4], [-65, 20, 2], [-69, 16, 1.4]], SUN);
    Q.face.draw(g, BONE, NIGHT); Q.face.within(g, (g) => { Q.faceSh.fill(g, NIGHT); Q.faceFe.fill(g, NIGHT); Q.hollow.fill(g, NIGHT); Q.hollowFe.fill(g, NIGHT); });
    Q.stub.fill(g, NIGHT); Q.bags.fill(g, NIGHT); dline(g, [[24, 34, 0.6], [30, 41, 2], [38, 36, 0.6]], TEAL); Q.socket.fill(g, NIGHT);
    for (const s of [-1, 1]) {                                // half shut, one more than the other; they open for candy
      const x = s * 25, y = 5, r = s < 0 ? 16 : 17.5, l = clamp(lid + (s > 0 ? 0.1 : 0) + (s < 0 ? o.tic : 0) + (s > 0 ? o.squint * 0.5 : o.squint * 0.12), 0, 1), wide = o.wide;
      g.save(); g.beginPath(); g.ellipse(x, y, r, r * (0.86 + wide * 0.16), 0, 0, TAU); g.clip(); g.fillStyle = BONE; g.fillRect(x - 20, y - 20, 40, 40); dline(g, [[x + s * 16, y + 5, 2], [x + s * 10, y + 6, 1], [x + s * 7, y + 9, 0.4]], HOT); dline(g, [[x + s * 15, y - 2, 1.6], [x + s * 11, y - 3, 0.5]], HOT);
      const px = x + lerp(look.x * 8, -s * 8, o.cross), py = y + 3 + lerp(look.y * 5, 4, o.cross); if (o.sweet && wide > 0.4) { g.save(); g.translate(x, y + 1); g.rotate(t * 1.6 * s); const q = candy(24); g.drawImage(q, -15, -12, 30, 24); g.restore(); } else { oval(g, px, py, 5.8 - wide * 1.4, 6 - wide * 1.4, NIGHT); oval(g, px - 1.8, py - 2, 1.5, 1.5, BONE); }
      const ly = lerp(y - r - 4, y + r * 0.92, l); g.fillStyle = TEAL; g.beginPath(); g.moveTo(x - 24, y - 24); g.lineTo(x + 24, y - 24); g.lineTo(x + 24, ly + s * 2.5); g.quadraticCurveTo(x, ly + 5, x - 24, ly - s * 2.5); g.fill(); g.restore();
      dline(g, [[x - 19, ly0(ly, -s, y), 1], [x, clamp(ly + 3, y - 18, y + 15), 5.4], [x + 19, ly0(ly, s, y), 1]], NIGHT); dline(g, [[x - 12, ly - 8, 0.4], [x, ly - 6, 1.8], [x + 12, ly - 8, 0.4]], NIGHT);
    }
    const bl = o.brow, br = o.brow + o.cock; dline(g, [[-46, -10 - bl * 3, 1.4], [-34, -21 - bl * 6, 7], [-20, -21 - bl * 4, 7.4], [-8, -13 - bl, 2]], NIGHT); dline(g, [[8, -16 - br * 2, 2.4], [20, -25 - br * 10, 7.6], [36, -24 - br * 9, 6.6], [47, -13 - br * 4, 1.4]], NIGHT);
    Q.nose.draw(g, BONE, NIGHT); Q.nose.within(g, (g) => { Q.noseSh.fill(g, NIGHT); Q.noseTip.fill(g, HOT); }); Q.nostr.fill(g, NIGHT);
    mouth(g, t, o);
    Q.hat.draw(g, TEAL, NIGHT); Q.hat.within(g, (g) => { Q.hatSh.fill(g, NIGHT); Q.hatFe.fill(g, NIGHT); Q.hatLn.fill(g, NIGHT); Q.hatHi.fill(g, BONE); }); g.save(); g.translate(104, -44); g.rotate(Math.sin(t * 1.9) * 0.16 + o.jerk * 0.6 + o.bob * 0.5); g.translate(-104, 44); Q.pom.fill(g, NIGHT); g.translate(104, -44); g.scale(0.8, 0.8); g.translate(-104, 44); Q.pom.fill(g, SUN); g.restore();
    Q.brim.draw(g, HOT, NIGHT); Q.brimLn.fill(g, NIGHT);
  }
  /* it lives on one side of his face. bite: what you sell him goes in here first, between the lips and the teeth */
  function mouth(g, t, o) {
    const { talk } = o, op = Math.max(talk * 13 + o.grin * 7, o.bite * 15), sk = o.grin * 5, sad = o.sad; g.save(); g.translate(-2, 76);
    if (op > 1.5) {
      const path = () => { g.beginPath(); g.moveTo(-26 - sk, -4 - sk); g.quadraticCurveTo(-4, 4, 25, -6 - sk * 0.6); g.quadraticCurveTo(18, 4 + op * 1.3, -2, 3 + op * 1.25); g.quadraticCurveTo(-20, 2 + op, -26 - sk, -4 - sk); g.closePath(); }; path(); g.lineJoin = 'round'; g.lineWidth = 4.6; g.strokeStyle = NIGHT; g.stroke(); g.fillStyle = NIGHT; g.fill(); g.save(); path(); g.clip(); if (op > 9) oval(g, 2, 5 + op * 1.2, 13, 6, HOT); teeth(g); g.restore();
      dline(g, [[-30 - sk, -8 - sk * 1.4, 0.8], [-27 - sk, -3 - sk, 4], [-30 - sk, 3 - sk, 0.8]], NIGHT);
    } else dline(g, [[-29, lerp(-6, 5, sad), 1], [-22, 0, 3.6], [-4, 2, 4.2], [14, lerp(-2, 1, sad), 3.6], [26, lerp(-8, 5, sad), 1.2]], NIGHT);
    // a lollipop he did not pay for
    if (o.bite < 0.3) { const w = Math.sin(t * 2.1) * 0.12 + talk * 0.2; g.save(); g.translate(22, op * 0.4 - 3); g.rotate(0.25 + w); dline(g, [[-2, 0, 5.4], [32, 2, 5]], NIGHT); dline(g, [[0, 0, 2.4], [31, 2, 2.2]], BONE); g.restore(); } g.restore();
  }
  const teeth = (g) => [[-19, 9, 9], [-9.6, 9, 11], [1, 10, 12], [15, 8, 9]].forEach((q, i) => { g.fillStyle = i === 1 ? SUN : BONE; g.fillRect(q[0] - q[1] / 2, -6, q[1], q[2] - (i === 2 ? 0 : 1)); });

  // ============================================================ his hands. Two, whatever he is doing
  /* A job is what one of them is up to: keyframes in his own units with x counted outwards from the middle, so that both sides can do everything.
     pos and rot are for F.track; pose says which drawing; `has` when something is in it; at: [[seconds, what happens]] */
  const track = (u, k) => BT.Figure.track(u, k), rest = -0.45, ARM = 78;                    // ARM: shoulder to elbow, and elbow to wrist
  const JOB = {
    give(s, o) {
      const [a, y] = L.pins[o.slot], x = Math.abs(a);
      return { dur: 1.05, out: 0.76, has: [0.17, 0.76], o, hang: (u) => 0.5 * Math.sin((u - 0.2) * 13) * Math.exp(-(u - 0.17) * 4),
        pos: [[0, [L.X, HOLD]], [0.05, [L.X - 8, HOLD - 16], true], [0.15, [x, y - 1], true], [0.19, [x, y + 5]], [0.35, [122, 104], true], [0.44, [122, 112]], [0.58, [123, 112]], [0.67, [134, 88]], [0.75, [92, 318], true], [0.83, [86, 338]], [1.05, [L.X, HOLD]]],
        rot: [[0, rest], [0.05, -0.9], [0.15, -1.75, true], [0.19, -1.75], [0.36, 0.1, true], [0.58, 0], [0.67, 0.4], [0.75, -0.3, true], [0.84, -0.4], [1.05, rest]],
        bend: [[0, 0.2], [0.15, 0.6], [0.19, 0.6], [0.35, -1], [0.62, -1], [0.75, 0.4], [1.05, 0.2]], pose: (u) => (u < 0.04 ? 'grip' : u < 0.12 ? 'open' : u < 0.74 ? 'pinch' : u < 0.98 ? 'open' : 'grip') };
    },
    take(s, o) {
      return { dur: 1.2, arrive: 0.28, has: [0.28, 0.86], o, hang: (u) => (u < 0.4 ? -0.5 * (0.4 - u) / 0.12 : u < 0.66 ? lerp(0, 1.25, smooth(0.38, 0.45, u)) : 1.25 * (1 - smooth(0.62, 0.72, u))),
        pos: [[0, [L.X, HOLD]], [0.1, [114, 262], true], [0.26, [110, 270]], [0.31, [108, 252], true], [0.44, [36, 236], true], [0.62, [36, 237]], [0.71, [96, 226]], [0.78, [130, 196]], [0.87, [86, 124], true], [0.94, [66, 116]], [1.2, [L.X, HOLD]]],
        rot: [[0, rest], [0.1, -0.7], [0.28, -0.1], [0.44, 0.3, true], [0.62, 0.3], [0.78, 0.5], [0.87, -0.7, true], [0.96, -0.8], [1.2, rest]],
        bend: [[0, 0.2], [0.1, 0.5], [0.3, 0.6], [0.44, 1], [0.66, 1], [0.8, 0], [0.87, -1], [0.96, -1], [1.2, 0.2]], pose: (u) => (u < 0.04 ? 'grip' : u < 0.27 ? 'open' : u < 0.86 ? 'pinch' : u < 1.1 ? 'open' : 'grip'), at: [[0.47, 'bite'], [0.86, 'toss']] };
    },
    /* the one that holds the paper */
    hold(s, o) {
      return { dur: 1.55, arrive: 0.28, out: 1.24, has: [0.28, 1.24], paper: true, o, hang: () => 0,
        pos: [[0, [L.X, HOLD]], [0.1, [110, 258], true], [0.26, [106, 268]], [0.34, [66, 262], true], [1.06, [66, 264]], [1.14, [88, 224]], [1.22, [80, 322], true], [1.3, [76, 340]], [1.55, [L.X, HOLD]]],
        rot: [[0, rest], [0.1, -0.7], [0.3, 0.1], [1.06, 0.1], [1.14, 0.4], [1.22, -0.3, true], [1.3, -0.4], [1.55, rest]],
        bend: [[0, 0.2], [0.1, 0.5], [0.34, 1], [1.3, 1], [1.55, 0.2]], pose: (u) => (u < 0.04 ? 'grip' : u < 0.27 ? 'open' : u < 1.21 ? 'pinch' : u < 1.44 ? 'open' : 'grip') };
    },
    /* the one that writes */
    write(s, o) {
      const p = o.at || [34, 326];                              // the middle of the new letter, x in the picture and not outwards
      const q = (x, y) => [s * x, y], z = [q(p[0] + 16, p[1] - 30), q(p[0] - 26, p[1] + 2), q(p[0] - 14, p[1] - 24), q(p[0] + 4, p[1] + 14), q(p[0] + 26, p[1] - 6)];
      return { dur: 1.5, has: [0.36, 1.2], penned: true, o, hang: () => 0,
        pos: [[0, [L.X, HOLD]], [0.12, [L.X - 6, HOLD - 30]], [0.3, [58, 170], true], [0.38, [58, 172]], [0.5, z[0], true], [0.58, z[1], true], [0.66, z[2]], [0.74, z[3], true], [0.82, z[4], true], [0.9, z[3]], [0.98, z[4]], [1.18, [58, 172], true], [1.24, [58, 170]], [1.5, [L.X, HOLD]]],
        rot: [[0, rest], [0.3, 0.2, true], [0.38, 0.2], [0.5, -0.2], [0.98, -0.1], [1.18, 0.2, true], [1.5, rest]],
        bend: [[0, 0.2], [0.3, -0.8], [0.38, -0.8], [0.5, 1], [0.98, 1], [1.18, -0.8], [1.5, 0.2]], pose: (u) => (u < 0.05 ? 'grip' : u < 0.28 ? 'open' : u < 1.28 ? 'pinch' : u < 1.4 ? 'open' : 'grip'), at: [[0.5, 'strike'], [0.74, 'letter']] };
    },
  };
  /* where a hand is right now. c: how far the coat is open */
  function handAt(s, t, c) {
    const j = S.jobs[s], sh = S.shake * (s > 0 ? 1 : -1), idle = { x: lerp(s < 0 ? 16 : 24, L.X, c) + Math.sin(t * 41) * 5 * sh, y: lerp(s < 0 ? 292 : 330, HOLD, c) + Math.sin(t * 1.1 + s) * 1.4 + Math.sin(t * 37 + s) * 7 * S.shake, r: lerp(0.35, rest, c), pose: 'grip', busy: 0, z: lerp(66, 15, c) };
    if (!j) return idle; const u = j.u, p = track(u, j.pos), r = track(u, j.rot), back = smooth(j.dur - 0.1, j.dur, u);
    return { x: lerp(p[0], idle.x, back), y: lerp(p[1], idle.y, back), r: lerp(r, idle.r, back), pose: j.pose(u), busy: Math.min(smooth(0, 0.08, u), 1 - back), bend: track(u, j.bend), z: idle.z };
  }
  /* sleeve, cuff and hand. The arm finds its own elbow */
  function arm(g, s, h, t) {
    const q = Q.hands[h.pose], c = Math.cos(h.r), n = Math.sin(h.r), wx = h.x + q.wrist[0] * c - q.wrist[1] * n, wy = h.y + q.wrist[0] * n + q.wrist[1] * c, ax = 60, ay = SUNK + 146;
    const dx = wx - ax, dy = wy - ay, d = Math.hypot(dx, dy) || 1, R = Math.max(ARM, d * 0.503), z = lerp(h.z, (h.bend || 0) * Math.sqrt(Math.max(0, R * R - d * d / 4)), h.busy), ex = (ax + wx) / 2 + dy / d * z, ey = (ay + wy) / 2 - dx / d * z, ux = wx - ex, uy = wy - ey, ul = Math.hypot(ux, uy) || 1;
    g.save(); g.scale(s, 1);
    g.save(); g.translate(h.x, h.y); g.rotate(h.r); const idle = h.pose === 'grip' && !h.busy; hand(g, h.pose, idle && S.coat > 0.9 ? drum(t, s) : null); if (idle) goo(g, t + s); g.restore();
    tube(g, [[ax - 8, ay + 4, 62], [lerp(ax, ex, 0.6), lerp(ay, ey, 0.6), 60], [ex, ey, 54], [lerp(ex, wx, 0.6), lerp(ey, wy, 0.6), 47], [wx, wy, 42]], NIGHT, { w: [0, 0], blunt: 0.35 });
    // the end of the sleeve, and the light along the top of it
    const nx = -uy / ul, ny = ux / ul, e = (k, v) => [wx + ux / ul * k + nx * v, wy + uy / ul * k + ny * v]; dline(g, [[...e(-2, -20), 1], [...e(5, 0), 5], [...e(-2, 20), 1]], h.pose === 'grip' ? TEAL : BONE);
    const up = ny < 0 ? 1 : -1; dline(g, [[lerp(ax, ex, 0.5) + nx * up * 22, lerp(ay, ey, 0.5) + ny * up * 22, 0.6], [ex + nx * up * 20, ey + ny * up * 20, 3.6], [lerp(ex, wx, 0.7) + nx * up * 17, lerp(ey, wy, 0.7) + ny * up * 17, 0.8]], BONE);
    g.restore();
  }
  function hand(g, pose, w) { const q = Q.hands[pose]; q.out.draw(g, BONE, NIGHT, w); q.out.within(g, (g) => { q.dark.fill(g, NIGHT); q.comb.fill(g, NIGHT); }, w); if (q.plaster) q.plaster.draw(g, HOT, NIGHT, w); q.lines.fill(g, NIGHT, w); q.nails.forEach((n) => n.draw(g, BONE, NIGHT, w)); }
  /* waiting for you to make up your mind: four fingers, one after the other, on his own lapel */
  function drum(t, s) {
    const u = (t + (s > 0 ? 3.1 : 0)) % 6.2; if (u > 0.78 || Stage.calm) return null; const k = [0, 1, 2, 3].map((i) => { const v = (u - (3 - i) * 0.13) / 0.36; return v > 0 && v < 1 ? Math.sin(v * Math.PI) : 0; });
    return (x, y, p) => { const e = k[y < -13 ? 0 : y < 1.7 ? 1 : y < 15.3 ? 2 : 3] * clamp((6 - x) / 40); p[0] = x + e * 6; p[1] = y - e * 4.4; };
  }
  /* and once more what is in front of the thing he holds: two fingertips */
  function tips(g, s, h) { if (h.pose !== 'pinch') return; g.save(); g.scale(s, 1); g.translate(h.x, h.y); g.rotate(h.r); g.beginPath(); g.ellipse(6, 2, 19, 15, 0, 0, TAU); g.clip(); hand(g, 'pinch'); g.restore(); }
  /* the reason for the name */
  function goo(g, t) { const d = 11 + Math.sin(t * 1.3) * 4; g.save(); g.translate(-23, 24); g.rotate(-rest); dline(g, [[0, 0, 5], [0.6, d * 0.45, 2], [0, d, 4]], NIGHT); oval(g, 0, d + 2, 4.6, 5.6, NIGHT); dline(g, [[0, 0, 3], [0.6, d * 0.45, 1.1], [0, d, 2.6]], SUN); oval(g, 0, d + 2, 3, 4, SUN); g.restore(); }

  // ============================================================ the rest of him
  /* cloth on one side: it breathes, it shakes, and it folds shut towards the middle */
  const cloth = (s, t) => { const c = lerp(0.3, 1, S.coat), k = S.sag[s]; return (x, y, p) => { const d = clamp((y - 240) / 460), u = clamp((s * x - 50) / (L.X - 50)); p[0] = s * 22 + (x - s * 22) * c + (Math.sin(t * 1.2 + y * 0.012 + s) * 5 + (S.shake ? Math.sin(t * 40 + y * 0.05) * 9 * S.shake : 0)) * d - s * k * u * 9 * (1 - d); p[1] = y + (1 - S.coat) * u * 34 + k * u * 13 * (1 - d); }; };
  const pinAt = (i, warp, p) => { const q = L.pins[i]; warp(q[0], q[1], p); return p; };
  /* what is still on his coat on one side. The one they are looking at comes last, on a burst of its own */
  function wares(g, s, t, warp) {
    const c = clamp(S.coat * 1.6 - 0.6), p = [0, 0], big = L.z * L.S / 54, list = s < 0 ? [0, 1, 2, 7] : [3, 4, 5, 6]; if (c < 0.03) return; list.sort((a, b) => (a === S.sel) - (b === S.sel));
    for (const i of list) {
      const w = i === 7 ? S.slip : S.wares[i]; if (!w) continue; pinAt(i, warp, p); const on = w.up, z = L.z, how = w.sold ? 'sold' : i === S.sel ? 'on' : w.can ? '' : 'dear';
      g.save(); g.translate(p[0], p[1]); g.rotate(w.a); const k = w.k * c; g.scale(k, k);
      if (i === 7) {
        const q = slip(w.price, how, big), f = 1 / L.S * (1 + on * 0.1); g.translate(0, 8 + z * 0.36); g.rotate(-0.05); g.drawImage(q.c, -q.w / 2 * f, -q.h / 2 * f, q.w * f, q.h * f); pin(g, 0, -q.h / 2 * f + 9);
      } else {
        if (on > 0.02 && !w.gone) { g.save(); g.translate(0, 8 + z / 2); g.rotate(t * 0.16 + i); const f = z / 27 * outBack(on); g.scale(f, f); Q.burst.fill(g, NIGHT); g.scale(0.9, 0.9); Q.burst.fill(g, SUN); g.restore(); }
        if (!w.gone) { dline(g, [[0, 1, 2], [0.6, 11, 1.6]], NIGHT); thing(g, w.kind, w.id, 0, 8 + z / 2, z * (1 + on * 0.16)); }
        if (!w.gone && w.style && BT.Icons.has('style_' + w.style)) { const r = 10.5 / L.S * big; g.save(); g.translate(z * 0.4, 8 + z * 0.06); g.rotate(-w.a); oval(g, 1, 1.4, r + 3, r + 3, NIGHT); oval(g, 0, 0, r, r, w.fits ? SUN : BONE); BT.Icons.draw(g, 'style_' + w.style, 0, 0, r * 1.72, { palette: 'color', edge: false }); g.restore(); }      // which way it plays. Yellow: like something of yours
        if (w.ring > 0.02) { g.save(); g.translate(0, 8 + z / 2); const f = z / 72 * (1.5 - 0.5 * outBack(w.ring)); g.scale(f, f); Q.ringInk.fill(g, NIGHT); Q.ring.fill(g, SUN); g.restore(); }
        const q = tag(w.price, how, w.rar, big), f = 1 / L.S; g.save(); g.translate(w.sold ? 0 : z * 0.08, w.sold ? 26 : 13 + z * (1.02 + on * 0.08)); g.rotate((i % 2 ? 0.1 : -0.09) - w.a * 0.6); if (w.sold) dline(g, [[0, -24, 1.4], [0, -q.h / 2 * f + 8, 1.4]], NIGHT); g.drawImage(q.c, -q.w / 2 * f, -q.h / 2 * f, q.w * f, q.h * f); g.restore(); pin(g, 0, 0);
      }
      g.restore();
    }
  }
  const pin = (g, x, y) => { oval(g, x, y, 4.4, 4.4, NIGHT); oval(g, x - 0.3, y - 0.3, 2.6, 2.6, BONE); };
  /* every ware is a pendulum of its own */
  function swing(t, dt) {
    const go = (w, i) => { if (!w) return; const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let k = 0; k < n; k++) { w.v += (-(i === 7 ? 90 : 40) * Math.sin(w.a - 0.035 * Math.sin(t * 1.5 + i * 1.7)) - 3.3 * w.v + S.coatV * (i % 2 ? 6 : 5) * (i > 2 && i < 7 ? -1 : 1) + S.shake * 90 * Math.sin(t * 34 + i * 2)) * h; w.a = clamp(w.a + w.v * h, -0.9, 0.9); } w.up += ((i === S.sel ? 1 : 0) - w.up) * (1 - Math.pow(0.000001, dt)); w.ring = (w.ring || 0) + ((S.glow.includes(i) ? 1 : 0) - (w.ring || 0)) * (1 - Math.pow(0.000004, dt)); w.k += (1 - w.k) * (1 - Math.pow(0.00004, dt)); };
    S.wares.forEach(go); go(S.slip, 7);
  }

  function body(g, t, o) {
    const br = Math.sin(t * 1.5), c = o.coat, H = { [-1]: handAt(-1, t, c), 1: handAt(1, t, c) };
    for (const s of [-1, 1]) { g.save(); g.translate(s * 46, 806); g.scale(s, 1); quad(g, [-20, -110, 18, -110, 16, -14, -20, -14], NIGHT); Q.shoe.draw(g, HOT, NIGHT); Q.shoe.within(g, (g) => Q.shoeSh.fill(g, BONE)); dline(g, [[-10, -24, 2], [4, -30, 2.4], [16, -20, 1]], BONE); g.restore(); }
    g.save(); g.translate(0, SUNK + br * -1.6); if (c > 0.06) { Q.shirt.draw(g, TEAL, NIGHT); Q.shirt.within(g, (g) => { Q.stripes.fill(g, NIGHT); Q.shirtSh.fill(g, NIGHT); Q.shirtFe.fill(g, NIGHT); }); } g.restore();
    if (c > 0.06) for (const s of [-1, 1]) {
      const w = Q.wings[s], f = cloth(s, t); g.save(); g.translate(0, br * -1); w.out.black(g, NIGHT, f); w.lin.fill(g, HOT, f); g.save(); w.lin.clip(g, f); w.sh.fill(g, NIGHT, f); w.comb.fill(g, NIGHT, f); g.restore(); w.fold.fill(g, NIGHT, f);
      if (H[s].busy > 0.2) { const p = [0, 0]; f(s * (L.X - 6), 200, p); hook(g, p[0], p[1], s); }                      // the coat has a loop, the wall has a hook, and he has done this before
      wares(g, s, t, f); g.restore();
    }
    // neck and forged credentials
    g.save(); g.translate(0, SUNK + br * -1.6); Q.neck.draw(g, BONE, NIGHT); Q.neck.within(g, (g) => { Q.neckSh.fill(g, NIGHT); }); g.save(); g.translate(0, -o.gulp * 9); Q.apple.fill(g, NIGHT); g.restore();
    if (c > 0.3) { dline(g, [[-26, 140, 2.6], [-14, 190, 2.6], [-4, 222, 2.6]], SUN); dline(g, [[30, 140, 2.6], [16, 190, 2.6], [4, 222, 2.6]], SUN); g.save(); g.translate(0, 222); g.rotate(Math.sin(t * 1.4) * 0.07 + o.jerk * 0.3 + o.bob * 0.4); Q.pass.draw(g, BONE, NIGHT); scrawl(g, 'HALL', 1, 13, 16, HOT, 0, 'Display'); scrawl(g, 'PASS', 1, 28, 15, HOT, 0, 'Display'); g.restore(); }
    if (c > 0.8) lodger(g, t, o); if (c <= 0.06) { Q.shut.draw(g, NIGHT, NIGHT); Q.shutLn.fill(g, TEAL); Q.shutHi.fill(g, BONE); }
    g.restore();
    const near = (s) => H[s].busy > 0.1 && H[s].pose !== 'grip'; for (const s of [-1, 1]) if (!near(s)) arm(g, s, H[s], t);       // a hand that is busy comes to the front
    g.save(); g.translate(0, SUNK + br * -1.6); Q.colL.draw(g, NIGHT, NIGHT); Q.colR.draw(g, NIGHT, NIGHT); Q.colLin.fill(g, HOT); dline(g, [[-98, 78, 0.6], [-84, 108, 3], [-58, 140, 0.8]], BONE); dline(g, [[102, 78, 0.6], [90, 104, 3], [64, 138, 0.8]], TEAL); g.restore();
    g.save(); g.translate(o.hx, HEAD + br * -2.6 + o.hy); g.rotate(o.tilt); g.scale(0.84 + o.near * 0.075, 0.84 + o.near * 0.075); head(g, t, o); g.restore();
    const J = [-1, 1].filter((s) => S.jobs[s]).sort((a, b) => (S.jobs[a].penned ? 1 : 0) - (S.jobs[b].penned ? 1 : 0));
    for (const s of J) { if (near(s)) arm(g, s, H[s], t); if (S.jobs[s].paper) paper(g, S.jobs[s], s, H[s], t); else holding(g, S.jobs[s], s, H[s], t); if (near(s)) tips(g, s, H[s]); }
    if (o.bite > 0.5) { /* the teeth close over it */ g.save(); g.translate(o.hx, HEAD + br * -2.6 + o.hy); g.rotate(o.tilt); g.scale(0.84, 0.84); g.translate(-2, 76); g.save(); g.beginPath(); g.moveTo(-34, -14); g.lineTo(32, -14); g.lineTo(25, -5); g.quadraticCurveTo(-4, 4, -28, -4); g.closePath(); g.restore(); dline(g, [[-28, -5, 1], [-6, 0, 4.6], [25, -6, 1.4]], NIGHT); g.translate(0, 5); [[-19, 9, 10], [-9.6, 9, 13], [1, 10, 13], [11.6, 9, 10]].forEach((q, i) => { quad(g, [q[0] - q[1] / 2 - 1.4, -7, q[0] + q[1] / 2 + 1.4, -7, q[0] + q[1] / 2 + 1, -7 + q[2] + 1.6, q[0] - q[1] / 2 - 1, -7 + q[2] + 1.6], NIGHT); quad(g, [q[0] - q[1] / 2, -8, q[0] + q[1] / 2, -8, q[0] + q[1] / 2 - 0.4, -8 + q[2], q[0] - q[1] / 2 + 0.4, -8 + q[2]], i === 1 ? SUN : BONE); }); g.restore(); }
  }
  /* do not ask what the rattling is. It lives in the dark side of his shirt, and now and then it wants to know who is there */
  function lodger(g, t, o) {
    const u = t % 12.7, up = Stage.calm ? 0 : smooth(6.4, 6.6, u) * (1 - smooth(8.6, 8.72, u)), k = up * (u > 7.5 && u < 7.64 ? 0.1 : 1) * (1 + S.shake * 0.4); if (k < 0.05) return; const lx = o.look.x * 1.7, ly = o.look.y * 1.2; g.save(); g.translate(43, 316 + (1 - up) * 5); g.rotate(-0.1);
    for (const s of [-1, 1]) { oval(g, s * 6.4, 0, 4.7, 4.2 * k, SUN, s * 0.25); oval(g, s * 6.4 + lx, ly * k, 1.5, 3.1 * k, NIGHT); } g.restore();
  }
  const hook = (g, x, y, s) => { dline(g, [[x + s * 14, y - 18, 7], [x + s * 12, y + 2, 7], [x, y + 8, 6], [x - s * 7, y - 2, 4]], NIGHT); dline(g, [[x + s * 14, y - 18, 3.4], [x + s * 12, y + 2, 3.4], [x, y + 8, 3], [x - s * 7, y - 2, 1.6]], BONE); oval(g, x + s * 14, y - 20, 7, 7, NIGHT); oval(g, x + s * 14, y - 20, 4, 4, BONE); };
  /* the thing between his fingers, hanging down and swinging */
  function holding(g, j, s, h, t) {
    const u = j.u; if (j.paper) return; if (!j.has || u < j.has[0] || u >= j.has[1]) return; if (j.penned) { g.save(); g.scale(s, 1); redPen(g, h.x - 5, h.y + 3, 0.5 + h.r, 1.1); g.restore(); return; }
    const o = j.o, a = j.hang(u), z = L.z * (o.big || 1.16) * (o.bite ? lerp(1, 0.86, smooth(0.36, 0.46, u) * (1 - smooth(0.64, 0.74, u))) : 1), pop = u - j.has[0] < 0.1 ? 1 + 0.18 * Math.sin((u - j.has[0]) / 0.1 * Math.PI) : 1; g.save(); g.translate(s * h.x, h.y); g.rotate(s * a);
    if (o.love) { const e = smooth(0.34, 0.44, u) * (1 - smooth(0.6, 0.68, u)); if (e > 0.02) { g.save(); g.translate(0, z * 0.5); g.rotate(t * 1.2); const f = z / 26 * e; g.scale(f, f); Q.burst.fill(g, NIGHT); g.scale(0.9, 0.9); Q.burst.fill(g, SUN); g.restore(); } }
    dline(g, [[0, 0, 2.2], [0, 8, 2]], NIGHT); thing(g, o.kind, o.id, 0, 6 + z * 0.5 * pop, z * pop); g.restore();
  }
  /* his report, and what he makes of it. The old letter, a stroke, the new one */
  function paper(g, j, s, h, t) {
    const u = j.u, o = j.o; if (u < j.has[0] || u >= j.has[1]) return; const G = ['C', 'B', 'A', 'A+'], n = (v) => (typeof v === 'number' ? G[v] : v), pop = outBack(clamp((u - j.has[0]) / 0.14)); g.save(); g.translate(s * h.x, h.y); g.rotate(s * (0.05 + (u > 1.06 ? (u - 1.06) * -1.6 : 0)) + Math.sin(u * 60) * 0.012 * (u > 0.5 && u < 0.95 ? 1 : 0)); g.scale(pop, pop); g.translate(s * -62, 58);
    Q.note.draw(g, BONE, NIGHT); Q.note.within(g, (g) => { g.fillStyle = '#9fc3c3'; for (let y = -34; y < 60; y += 15) g.fillRect(-90, y, 180, 1.4); g.fillStyle = HOT; g.fillRect(-52, -70, 1.8, 140); }); thing(g, o.kind || 'trinket', o.id, -24, 4, 62);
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
      grin: Math.max(kind === 'give' || kind === 'half' ? pulse(f, 0.2, 1.7) : 0, kind === 'nod' ? pulse(f, 0, 1.1) * 0.8 : 0, kind === 'take' ? pulse(f, 0.68, 1.3) * 0.7 : 0, talking ? 0.1 : 0), gulp: Math.max(0, Math.sin((t % 4.1) * 3 - 9)) * (t % 4.1 > 3 ? 1 : 0), pen: !(S.jobs[1] && S.jobs[1].penned && S.jobs[1].u > 0.34 && S.jobs[1].u < 1.2), bob: S.shake * Math.sin(t * 30) * 0.4 + nod * 0.1,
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
    if (!S.on || !room) { build(); S.on = true; } if (L.key !== [Stage.view.W, Stage.view.H, Stage.view.safe.top].join()) build(); tick(t, dt); const O = acting(t, dt);
    // tube light: a good hum, then a bad second. never faster than the eye likes
    const fl = t % 6.3, dark = !Stage.calm && ((fl > 4.1 && fl < 4.22) || (fl > 4.62 && fl < 4.95));
    room.draw(g); if (!dark) room.light.draw(g); eddie(g); neighbour(g, t); if (S.thrown && S.thrown.u > 0.7) flying(g); room.walls.draw(g); eddie(g);
    // the tube itself, on two bad wires
    g.save(); g.translate(0, 6); g.rotate(Math.sin(t * 0.9) * 0.02); quad(g, [-92, 0, 92, 0, 90, 17, -90, 17], NIGHT); quad(g, [-86, 4, 86, 4, 86, 12, -86, 12], dark ? TEAL : BONE); quad(g, [-96, -4, -80, -4, -80, 19, -96, 19], NIGHT); quad(g, [80, -4, 96, -4, 96, 19, 80, 19], NIGHT); g.restore(); if (!dark && !Stage.calm && fl > 3.9 && fl < 5.2) for (let i = 0; i < 4; i++) { const q = rnd(Math.floor(t * 14) * 7 + i * 13 + 5), a = 0.5 + i * 0.62 + q.range(-0.2, 0.2), r = q.range(12, 30), x = -84 + Math.cos(a) * r * 0.55, y = 17 + Math.sin(a) * r * 0.55; dline(g, [[-84, 17, 2.6], [x + q.range(-4, 4), y, 2.4, 1], [-84 + Math.cos(a + q.range(-0.3, 0.3)) * r, 17 + Math.sin(a) * r, 0.6]], SUN); }
    if (S.swirl > 0) flushed(g, t, O); else body(g, t, O);
    if (S.thrown && S.thrown.u <= 0.7) flying(g); moth(g, t); drip(g, t);
    if (o.words !== false) words(g, t); Stage.screen(g);
  }
  /* his neighbour is having a different kind of day, and lately things fall on him */
  function neighbour(g, t) {
    const hit = S.ow.t < 0.7 && !Stage.calm ? Math.exp(-S.ow.t * 6) : 0;
    for (const [x, a, i] of [[-190, -0.12, 0], [-150, 0.12, 1]]) { const w = Math.sin(t * 1.3 + i * 2) * 0.05 + (!Stage.calm && Math.sin(t * 0.61) > 0.9 ? Math.sin(t * 14 + i * 2) * 0.12 : 0) + hit * Math.sin(S.ow.t * 40 + i * 2) * 0.5; g.save(); g.translate(x + 16, 112 + hit * 10); g.rotate(a + w); g.scale(i ? 0.9 : -0.9, 0.9); quad(g, [-13, -8, 13, -8, 14, 60, -14, 60], NIGHT); quad(g, [-10, -6, 10, -6, 11, 60, -11, 60], BONE); dline(g, [[-10, 4, 3.6], [10, 4, 3.6]], HOT); Q.sneak.draw(g, TEAL, NIGHT); Q.sneakSole.fill(g, BONE); dline(g, [[-12, -18, 2.4], [8, -22, 2.4]], BONE); dline(g, [[-14, -28, 2.4], [6, -34, 2.4]], BONE); g.restore(); }
    if (S.ow.t < 1.5 && S.ow.line) { const e = Stage.calm ? 1 : outBack(clamp(S.ow.t / 0.16)), z = Math.max(23, 17 / L.S), x = -100, y = 124; g.save(); g.translate(x, y); g.rotate(-0.1); g.scale(e, e); g.font = `${z}px Hand`; const w = g.measureText(S.ow.line).width / 2 + 9; quad(g, [-w - 3, -17, w + 3, -19, w + 2, 17, -w - 1, 18], NIGHT); quad(g, [-w + 2, -13, -w - 14, 4, -w + 6, 9], NIGHT); quad(g, [-w, -14, w, -15.6, w - 1, 14, -w + 1, 14.6], BONE); quad(g, [-w + 3, -9, -w - 8, 3, -w + 6, 6], BONE); scrawl(g, S.ow.line, 0, 1, z, NIGHT); g.restore(); }
  }
  /* over his own hat to the neighbour. If he is still talking it hits his words from below, and they jump */
  const speaks = () => (S.line && bub && bub.line === S.line && S.said < Math.max(S.sayFor + 2.4, 3.4) - 0.15 ? bub : null), PEAK = 0.44;
  function flight(q) { const b = speaks(); if (q.roof === undefined || (b && q.u < PEAK)) q.roof = b ? (9 + b.h + 7) / L.S + L.z * 0.44 : null; const P = q.roof === null ? 46 : q.roof, u = q.u, v = u / PEAK, w = (u - PEAK) / (1 - PEAK); return { x: lerp(q.x, -174, u), y: u < PEAK ? (q.roof === null ? P + (q.y - P) * (1 - v) * (1 - v) : lerp(q.y, P, v)) : lerp(P, 150, w * w) }; }
  function flying(g) { const q = S.thrown, u = q.u, p = flight(q); g.save(); g.translate(p.x, p.y); g.rotate(-u * 9); thing(g, q.kind, q.id, 0, 0, L.z * lerp(1.02, 0.74, u)); g.restore(); }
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
    const px = Math.max(17, Math.round(17.5 * L.U)), max = L.W - 62, g = Stage.g; g.save(); g.font = `italic ${px}px Fell`; const rows = []; let line = ''; for (const q of S.line.split(' ')) { const m = line ? line + ' ' + q : q; if (line && g.measureText(m).width > max) { rows.push(line); line = q; } else line = m; } rows.push(line);
    if (rows.length > 1) { let lo = 0, hi = max; const fit = (w) => { let n = 1, l = ''; for (const q of S.line.split(' ')) { const m = l ? l + ' ' + q : q; if (l && g.measureText(m).width > w) { n++; l = q; } else l = m; } return n; }; for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (fit(mid) <= rows.length) hi = mid; else lo = mid; } rows.length = 0; line = ''; for (const q of S.line.split(' ')) { const m = line ? line + ' ' + q : q; if (line && g.measureText(m).width > hi) { rows.push(line); line = q; } else line = m; } rows.push(line); }      // rows of one length, never a word on its own
    const w = Math.max(...rows.map((r) => g.measureText(r).width)) / 2 + 17, lh = Math.round(px * 1.14), h = rows.length * lh + 13; g.restore(); I.seed(77000); const cut = (e, k) => `${-w - e},${-e + k}! 0,${-e - 2} ${w + e + 1},${-e}! ${w + e - 1},${h + e}! ${w * 0.3 + 11 + e * 0.4},${h + e + 1}! ${w * 0.3 - 4},${h + e * 1.9 + 13}! ${w * 0.3 - 9 - e * 0.4},${h + e}! ${-w - e + 2},${h + e - 1}!`;
    return { line: S.line, rows, px, lh, w, h, back: blot(cut(4.6, 1), { rough: 1.4, step: 5 }), front: blot(cut(0, 0), { rough: 1, step: 5 }), wide: Stage.view.W };
  }
  function words(g, t) {
    if (!S.line) return; const hold = Math.max(S.sayFor + 2.4, 3.4), a = S.said; if (a > hold) return; if (!bub || bub.line !== S.line || bub.wide !== Stage.view.W) bub = bubble(); const b = bub, inn = Stage.calm ? 1 : outBack(clamp(a / 0.13)), out = Stage.calm ? 1 : 1 - inCubic(clamp((a - hold + 0.16) / 0.16)); let left = Math.ceil(S.line.length * clamp(a / Math.max(0.3, S.sayFor * 0.8)));
    const hop = S.bump < 0.42 ? Math.sin(S.bump / 0.42 * Math.PI * 2) * Math.pow(1 - S.bump / 0.42, 1.4) : 0; Stage.screen(g); g.translate(L.W / 2, L.st + 9 + b.h / 2 - hop * 9); g.rotate(Math.sin(t * 1.7) * 0.006 - 0.006 - hop * 0.035); g.scale(1, Math.max(0.02, inn * out)); g.translate(0, -b.h / 2); b.back.fill(g, BONE); b.front.fill(g, NIGHT);
    g.font = `italic ${b.px}px Fell`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = BONE; b.rows.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; g.fillText(s, -g.measureText(l).width / 2, 6 + b.px * 0.86 + i * b.lh); });
  }
  /* the exit. he has done this before */
  function flushed(g, t, face) {
    const p = S.swirl, cx = 0, cy = 560, q = inCubic(clamp(p / 0.7)), a = q * TAU * 2.6, k = Math.max(0.001, 1 - q);
    Q.tank.draw(g, BONE, NIGHT); Q.tank.within(g, (g) => Q.tankSh.fill(g, NIGHT)); Q.lid.draw(g, BONE, NIGHT); dline(g, [[-70, 420, 7], [-46, 420, 6]], SUN);
    const bowl = (front) => { g.save(); if (front) { g.beginPath(); g.rect(-160, cy, 320, 220); g.clip(); } Q.bowl.draw(g, BONE, NIGHT); Q.bowl.within(g, (g) => { Q.bowlSh.fill(g, NIGHT); Q.bowlFe.fill(g, NIGHT); }); g.restore(); };
    bowl(false); oval(g, cx, cy, 92, 28, NIGHT); g.save(); g.beginPath(); g.ellipse(cx, cy, 90, 27, 0, 0, TAU); g.clip(); oval(g, cx, cy + 6, 84, 22, TEAL);
    for (let i = 0; i < 4; i++) { const pts = []; for (let j = 0; j < 12; j++) { const b = t * 13 + i * TAU / 4 + j * 0.26, r = (120 - j * 9.6) * (0.5 + 0.7 * Math.sin(Math.min(1, p * 1.2) * Math.PI)); pts.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r * 0.34, 11 * Math.sin((j + 0.6) / 12.6 * Math.PI)]); } dline(g, pts.map((z) => [z[0], z[1], z[2] + 5]), NIGHT); dline(g, pts, i % 2 ? BONE : TEAL); } g.restore();
    // what comes over the rim
    const sp = Math.sin(clamp(p / 0.8) * Math.PI); for (let i = 0; i < 9; i++) { const u = (t * 2.1 + i / 9) % 1, x = (i - 4) * (18 + 20 * u), y = cy - 8 - Math.sin(u * Math.PI) * (70 + (i * 37) % 50) * sp, z = 6.5 * (1 - u) * sp; oval(g, x, y, z + 2, z + 2, NIGHT); oval(g, x, y, z, z, i % 3 ? BONE : TEAL); }
    const lip = () => { g.save(); g.beginPath(); g.rect(-160, cy, 320, 220); g.ellipse(cx, cy, 90, 27, 0, 0, TAU); g.clip('evenodd'); g.beginPath(); g.rect(-160, cy, 320, 220); g.clip(); bowl(true); g.restore(); };
    if (p < 0.7) { g.save(); if (q > 0.55) { g.beginPath(); g.rect(-400, -300, 800, cy + 300); g.ellipse(cx, cy, 90, 27, 0, 0, TAU); g.clip(); } g.translate(cx, cy - k * 20); g.rotate(a); g.scale(k * (0.7 + 0.3 * k), k); g.translate(0, lerp(-cy + 20, -300, smooth(0.1, 0.7, q)));      // he turns round his belt, or half of him would go past the bowl
      body(g, t, Object.assign({}, face, { wide: 1, lid: 0, coat: 0, talk: 0.8 })); g.restore(); if (q > 0.45) lip(); }
    // the hat hesitates
    if (p > 0.55) { const u = clamp((p - 0.55) / 0.45), y = cy - 40 - Math.sin(clamp(u * 1.6) * Math.PI) * 60 + inCubic(u) * 44, s = 0.8 * (1 - inCubic(clamp((u - 0.72) / 0.28))); if (s > 0.02) { g.save(); g.translate(0, y); g.rotate(Math.sin(t * 9) * 0.2 + u * 2); g.scale(s, s); g.translate(-10, 70); Q.hat.draw(g, TEAL, NIGHT); Q.hatLn.fill(g, NIGHT); Q.brim.draw(g, HOT, NIGHT); Q.brimLn.fill(g, NIGHT); g.restore(); if (u > 0.5) lip(); } }
  }

  // ============================================================ coming and going
  function ensureDoor() { if (!door) { L = plan(Stage.view); door = K.cutout(392, L.hU, bakeDoor, Math.min(2, Stage.view.dpr) * L.U, 1); } return door; }
  function drawDoor(g, a, o = {}) {
    Stage.screen(g); const v = Stage.view; g.translate(v.W / 2 + (o.x || 0), v.H + (o.y || 0)); g.scale(L.U, L.U); const D = ensureDoor(), m = L.hU * 0.47;
    if (a < 0.01) { D.draw(g, 0, -L.hU / 2); const q = o.latch || 0; g.save(); g.translate(138, -m); g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.clip(); g.fillStyle = HOT; g.fillRect(-18, -18, 36, 36); g.fillStyle = TEAL; g.fillRect(18 - q * 36, -18, 36, 36); g.restore(); g.save(); g.translate(138, -m); g.rotate(-q * Math.PI / 2); quad(g, [-7, -27, 7, -27, 6, 27, -6, 27], NIGHT); quad(g, [-3.6, -24, 3.6, -24, 3, 24, -3, 24], SUN); g.restore(); }
    else K.hinge(g, D, 392, L.hU, -1, a, true);
  }
  /* before the latch turns: four fingers a side over the top of the door, and two eyes */
  function fingers(g, t, u) {
    const p = Math.min(outBack(clamp((u - 0.42) / 0.2)), 1.1) * (1 - smooth(0.88, 1, u)); if (p < 0.02) return; Stage.screen(g); g.scale(L.U, L.U); g.translate(195, L.st / L.U - 74 + p * 74);
    g.save(); g.translate(-14, -8); g.fillStyle = NIGHT; g.beginPath(); g.ellipse(0, 0, 66, 46, 0, 0, TAU); g.fill(); quad(g, [-70, -80, 70, -80, 66, 0, -66, 0], NIGHT); quad(g, [-62, -80, 62, -80, 60, -4, -60, -4], HOT); oval(g, 0, 8, 56, 30, BONE); for (const s of [-1, 1]) { oval(g, s * 24, 10, 20, 17, NIGHT); oval(g, s * 24, 11, 15, 13, BONE); oval(g, s * 24 + Math.sin(u * 14) * 6, 15, 5, 5, NIGHT); quad(g, [s * 24 - 18, -10, s * 24 + 18, -10, s * 24 + 18, 7, s * 24 - 18, 7], TEAL); dline(g, [[s * 24 - 18, 7, 2], [s * 24, 9, 4], [s * 24 + 18, 7, 2]], NIGHT); } g.restore();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * 118 + (i - 1.5) * 19, y = 26 - Math.abs(i - 1.4) * 5; tube(g, [[x, -40, 18], [x, 6, 18], [x + s, y, 14]], BONE, { w: [1.8, 4.4], ink: NIGHT, blunt: 1.2 }); dline(g, [[x - 5, 3, 0.5], [x, 6, 2.2], [x + 5, 3, 0.5]], NIGHT); oval(g, x + s, y + 1, 5, 6, NIGHT); oval(g, x + s, y + 0.6, 3.4, 4.3, BONE); if (i === 1) quad(g, [x - 9, -10, x + 9, -10, x + 9, 0, x - 9, 0], HOT); }
  }
  /* what hangs there. A run, or a list of wares, or nothing: then he shows you what he likes himself */
  const LIKES = [['trinket', 'fork'], ['trinket', 'stopwatch'], ['trinket', 'stamp'], ['sheet', 'strike'], ['sticker', 'rainbow'], ['contraband', 'juiceBox'], ['tape', 'tape']];
  function setStock(list, shake, fresh) {
    const R = BT.Rules, old = S.wares; S.wares = Array.from({ length: 7 }, (_, i) => { const q = list[i]; if (!q) return null; const w = old[i], same = !fresh && w && w.id === q.id && w.kind === q.kind, T = q.kind === 'trinket' && R && R.TRINKETS[q.id]; return Object.assign(same ? w : { a: 0, v: 0, k: 0, up: 0, gone: false }, { kind: q.kind, id: q.id, price: q.price === undefined ? '' : q.price, sold: !!q.sold, can: q.can !== false, rar: T ? T.rarity : null, style: q.style || null, fits: !!q.fits }, same || !fresh || Stage.calm ? { k: same ? w.k : 1 } : { k: 0.01, v: (i % 2 ? 1 : -1) * (3 + i * 0.6) }); });
    S.wares.forEach((w) => { if (w && w.sold) w.gone = true; }); if (shake) S.slip = Object.assign(S.slip || { a: 0, v: 0, k: 1, up: 0 }, { price: shake.price, can: shake.can !== false });
  }
  const reads = (o) => { const R = BT.Rules; if (o && o.stall && R && R.stall && R.stall.view) { try { const v = R.stall.view(o); if (v && v.wares) return v; } catch (e) { /* an older day */ } } if (o && o.wares) return o; return { wares: (o && o.stock ? o.stock.map((id) => ['trinket', id]) : LIKES).map(([kind, id]) => ({ kind, id })), shake: { price: 1 } }; };
  const clearDesk = () => { S.timers = []; S.jobs = {}; S.face = null; S.thrown = null; S.ow = { t: 99, line: '' }; };

  const point = (x, y) => Object.assign(onStage(x, y), { arrive: 0.28 }), promise = (j) => { let ok; const p = new Promise((r) => { ok = r; }); j.letGo = ok; setTimeout(() => ok(null), 2600); return p; };
  /* whoever is in a hurry gets it at once: a new job ends the old one on that side, and what was still in the hand is on its way */
  function start(s, job) { const old = S.jobs[s]; if (old) { release(old, s); } job.u = 0; S.jobs[s] = job; return job; }
  const ACT = {
    give(o) { const w = S.wares[o.slot], a = L.pins[o.slot], s = a[0] < 0 ? -1 : 1; if (!w) return {}; const it = { slot: o.slot, kind: w.kind, id: w.id, love: true }; S.face = { kind: 'give', u: 0, dur: 1.9, side: s }; if (Stage.calm) { w.gone = w.sold = true; return { out: Promise.resolve(onStage(a[0], a[1] + L.z / 2)) }; } const j = start(s, JOB.give(s, it)); j.at = [[0.17, 'off']]; after(0.17, () => { w.gone = true; w.sold = true; w.v += s * 5; sfx('unpin'); S.wares.forEach((q, i) => { if (q && q !== w && (i > 2) === (o.slot > 2)) q.v += (i % 2 ? 1 : -1) * 2.4; }); }); return { out: promise(j) }; },
    take(o) { const s = o.side || 1; S.owes = o.ow; S.face = { kind: 'take', u: 0, dur: 1.5 }; if (Stage.calm) { S.ow = { t: 0, line: o.ow || 'ow.' }; return Object.assign(point(s * 110, 270), { arrive: 0 }); } start(s, JOB.take(s, { kind: o.kind || 'trinket', id: o.id, bite: true, big: 1.05 })); return point(s * 106, 252 + L.z * 0.55); },
    swap(o) { const s = L.pins[o.slot][0] < 0 ? 1 : -1, b = ACT.take({ side: s, kind: o.kind, id: o.id, ow: o.ow }), a = ACT.give({ slot: o.slot }); return Object.assign(b, { out: a.out }); },
    raise(o) { S.face = { kind: 'raise', u: 0, dur: 1.5 }; if (Stage.calm) return Object.assign(point(60, 300), { arrive: 0, out: Promise.resolve(onStage(60, 300)) }); const j = start(-1, JOB.hold(-1, { kind: 'trinket', id: o.id, from: o.from, to: o.to })); start(1, JOB.write(1, {})); return Object.assign(point(-106, 252 + L.z * 0.55), { out: promise(j) }); },
    shake(o) { S.face = { kind: 'shake', u: 0, dur: 1.1 }; S.sel = null; S.glow = []; S.shake = 1; if (Stage.calm) { setStock(o.wares, o.shake, true); S.shake = 0; return {}; } sfx('coat_open'); after(0.2, () => { S.coatTo = 0.02; }); after(0.52, () => { setStock(o.wares, o.shake, true); S.coatTo = 1; S.shake = 0.5; sfx('reroll'); }); return {}; },
    broke() { S.face = { kind: 'broke', u: 0, dur: 2.4 }; return {}; },
    tug() { S.face = { kind: 'tug', u: 0, dur: 0.7 }; S.shake = Math.max(S.shake, Stage.calm ? 0 : 0.42); return {}; },
    no() { S.face = { kind: 'no', u: 0, dur: 0.9 }; return {}; },
    nod() { if (!S.face) S.face = { kind: 'nod', u: 0, dur: 1.2 }; return {}; },
    half() { S.face = { kind: 'half', u: 0, dur: 1.5 }; return {}; },
  };
  Cine.stall = {
    enter(o = {}, how = {}) {                                  // a run has a `door` of its own, that is another one
      free(); build(); S.on = true; S.quiet = true; clearDesk(); const v = reads(o); setStock(v.wares, v.shake); Object.assign(S, { coat: 0, coatTo: 0, cv: 0, line: '', said: 9, sayFor: 0, sel: null, swirl: 0, shake: 0, stare: 9 });
      if (how.door === false) { S.coat = S.coatTo = 1; S.quiet = false; return Promise.resolve(); } ensureDoor();
      let hit = 0; const at = (k, u, t, f) => { if (u > t && !(hit & k)) { hit |= k; f(); } };
      return Cine.play({ dur: 2.2, draw(g, t, dt, u) {
        at(1, u, 0.16, () => { sfx('tap', { pitch: -9 }); Stage.shake(0.12); }); at(2, u, 0.34, () => { sfx('tap', { pitch: -9 }); Stage.shake(0.12); }); at(4, u, 0.72, () => { sfx('eddie_psst'); }); at(8, u, 0.98, () => sfx('door_open')); at(16, u, 1.6, () => { S.coatTo = 1; S.shake = 0.6; sfx('coat_open'); });
        const kn = (a) => (u > a && u < a + 0.14 ? Math.sin((u - a) / 0.14 * Math.PI) * 5 : 0), a = (u < 1.45 ? smooth(1, 1.45, u) * 1.6 : 1.52 + 0.08 * Math.cos((u - 1.45) * 14) * Math.max(0, 1 - (u - 1.45) * 4));
        if (u > 1) paint(g, t, dt, { words: false }); if (u < 1.75) drawDoor(g, u < 1 ? 0 : a, { x: kn(0.16) + kn(0.34), latch: outCubic(clamp((u - 0.66) / 0.18)) });
        if (u < 1) fingers(g, t, u); if (u < 0.12) { Stage.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, Stage.view.W, Stage.view.H * (1 - u / 0.12)); }
      }, end() { S.quiet = false; S.coatTo = 1; if (S.coat < 0.6) S.coat = 0.6; } });
    },
    draw(g, t, dt) { paint(g, t, dt); },
    stock(list, shake) { if (!L) build(); setStock(list, shake); }, pick(i) { if (i !== S.sel) { S.sel = i === undefined ? null : i; S.stare = 0; const w = i === 7 ? S.slip : S.wares[i]; if (w) w.v += (i % 2 ? 1 : -1) * 3.4; } },
    /* a ring round what goes with something of theirs */
    glow(list) { S.glow = list || []; },
    say(line) { S.line = String(line || ''); S.said = 0; S.sayFor = clamp(S.line.length * 0.042, 0.7, 3); if (S.line) sfx('eddie_psst', { vol: 0.5 }); return S.sayFor; },
    act(kind, o = {}) { if (!L) build(); return (ACT[kind] || (() => ({})))(o); },
    /* the page's old way of telling him things. Goes with the old game.js */
    react(kind, o = {}) { if (kind && kind.kind) { o = kind; kind = o.kind; } if (/^(broke|tug|half)$/.test(kind)) ACT[kind](); },
    /* a price tag on somebody else's canvas, in pixels: ticket(g, '+4', x, y, {on, dear, k, rot}) */
    ticket(g, str, x, y, o = {}) { const q = tag(str, o.on ? 'on' : o.dear ? 'dear' : '', o.rar, o.big || 1), k = o.k === undefined ? 1 : o.k; g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(k, k); g.drawImage(q.c, -q.w / 2, -q.h / 2, q.w, q.h); g.restore(); },
    picture(kind, id, size) { const D = Math.min(3, window.devicePixelRatio || 1), c = I.canvas(size * 1.5 * D, size * 1.5 * D), g = c.getContext('2d'); g.drawImage(ware(kind, id, size * D), 0, 0, c.width, c.height); Object.assign(c.style, { width: size * 1.5 + 'px', height: size * 1.5 + 'px', margin: -size * 0.25 + 'px' }); c.className = 'thing'; c.setAttribute('aria-hidden', 'true'); return c; },
    spots() { const l = L && L.key === [Stage.view.W, Stage.view.H, Stage.view.safe.top].join() ? L : plan(Stage.view), w = Math.min(74, (Math.abs(l.pins[1][0]) - Math.abs(l.pins[0][0])) * l.S), h = 110 * l.S; return l.pins.map(([x, y], i) => ({ x: Math.round(l.W / 2 + x * l.S - w / 2), y: Math.round(l.st + (y - 3) * l.S), w: Math.round(w), h: Math.round(Math.min(h, l.B - l.st - (y - 3) * l.S + (i > 4 ? 4 : 0))) })); },
    get sheetTop() { return plan(Stage.view).B; },
    leave() {
      if (!room) build(); S.coatTo = 0; S.line = ''; clearDesk(); S.sel = null; S.quiet = true; let hit = 0; const at = (k, u, t, f) => { if (u > t && !(hit & k)) { hit |= k; f(); } };
      return Cine.play({ dur: 1.85, draw(g, t, dt, u) {
        at(1, u, 0.14, () => { sfx('toilet_flush'); Stage.shake(0.3); }); at(2, u, 1.42, () => sfx('door_close')); at(4, u, 1.66, () => Stage.shake(0.6)); S.swirl = clamp((u - 0.2) / 1.2); paint(g, t, dt, { words: false });
        const c = clamp((u - 1.36) / 0.3); if (c > 0) drawDoor(g, (1 - inCubic(c)) * 1.5, { latch: 1 - clamp((u - 1.68) / 0.1) });
      }, end() { free(); empty(); if (Cine.pageWipe) Cine.pageWipe({ ink: NIGHT, accent: SUN, pale: BONE }); } });
    },
    free() { free(); empty(); }, get state() { return S; },
  };
})(window.BT = window.BT || {});

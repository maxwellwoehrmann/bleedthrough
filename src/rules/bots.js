/* TIC TAC GO — people who play whole days by themselves. For tools/sim.js, tools/tension.js, tools/play.mjs and the tests; the game itself never asks them. How they fight is in pilot.js, what they take, buy and where they go is in here.
     R.bots.careful   has played for a week: knows what things do (BOOK), what goes together, what the next fights will cost, and counts his hearts up to the boss. Fights the way that suits his bag: weighs GO! and HOLD, GOes at once, or waits
     R.bots.human     somebody who likes the game: knows the same, but not so exactly, and writes a careless X now and then
     R.bots.casual    second week, on a bus: half of it is knowledge, the other half is what looks nice. Never looks further than the next door
     R.bots.learner   first evening ever: takes what looks nice, goes wherever, sleeps when he is hurt
     R.bots.hasty     careful, but GOes whenever something is lit        R.bots.miser   careful, but holds until it kills        R.bots.chaotic   a pencil taped to a cat
   Each looks at a run and returns the next action without changing anything, or null when the day is over:
     { type:'start' } { type:'excuse' } { type:'place', r, c, slot } { type:'go' } { type:'hold' } { type:'gadget', id, target } { type:'pocket', id, target } { type:'finish' }
     { type:'walk', id } { type:'take', id, out, tape } { type:'pass' } { type:'tape', a, b } { type:'stall', op, ... } { type:'study', op, ... } { type:'event', i, extra } { type:'event', op:'leave' }
   R.bots.apply(run, action)  does it and returns the events.      R.bots.style   null, or the styles they go for all day: ['hold'], ['cross', 'soak'] (the first one counts most)      R.bots.loyal   true: nobody gives a knickknack away for another one
   R.bots.worth(run, kind, id, grade)  what something is worth to this bag, in candy        R.bots.cost(run, spec) -> { hearts, turns, way }  what a fight will cost him, as far as he knows. spec: R.pageSpec */
(function (BT) {
  'use strict';
  const U = BT.util, R = (BT.Rules = BT.Rules || {}), HEART = 3.5, HEAD = 2.5;      // candy for a heart, turns before anybody has a line
  const top = (list, f) => { let best = null, most = -Infinity; for (const q of list) { const w = f(q); if (w > most) { most = w; best = q; } } return best; }, last = (list, i) => list[Math.min(i, list.length) - 1];
  const luck = (run, what) => (U.hash([run.seed, 'bot', what, run.period, run.at, run.desk.length, run.stall.rolls, run.trinkets.length].join('/')) % 1000) / 1000;
  /* What things do, found out in some thousand fights with bags thrown together. Written by  bun tools/sim.js --teach  and by nobody else: whoever changes a rule or a card teaches them again. Not when only the people have changed.
     Three ways to play, always in this order: weigh GO! against HOLD, GO! at once, wait until it kills. t is how much shorter a fight gets, in logarithms, times 100: 10 is a tenth, 70 is half as many turns. They are added up.
     Nobody has a line in the first turns: 2.5 of them (HEAD) stay, whatever is in the bag
       page     by size: health [turns it takes somebody without anything, without the first ones, three ways] [three O's hit him so often in 100 turns, three ways] and what people were like then: sees, O's a turn
       steep    health to this power is turns: paper gets wetter, so twice the health is not twice the turns
       pair     t for every two things that belong to the same way of playing
       trinket  [t at C, t at A+, and so much more if you GO! at once, and if you wait, and for every two sizes the page is bigger than 5x5, shield: how much less a turn hurts]
       mark     for one of them among eight: [t, GO!, wait, shield]
       candy, heal     what it gives: [every time three O's hit you, at C, at A+, every fight, at C, at A+] */
  const BOOK = /*BOOK*/{
    page: {
      3: [114, [5.6, 5.8, 5.1], [11, 11, 12], 0.5, 1], 4: [520, [7.4, 10, 7.2], [17, 14, 16], 0.55, 1], 5: [571, [6.7, 9.4, 6.7], [21, 18, 22], 0.6, 1], 6: [652, [6.6, 9.5, 6.5], [28, 25, 29], 0.65, 1.25],
      7: [715, [11.4, 12.2, 10.7], [31, 28, 34], 0.7, 1.25],
    },
    steep: [0.586, 0.633, 0.595],
    pair: { hold: 2, long: 1, cross: 4, soak: 1, stamp: -4, lit: 0, thief: -6, quick: 2, sweet: -2, sore: 1 },
    trinket: {
      hallPass: [33, 78, -26, 3, 4, 12], eggTimer: [22, 41, -30, -2, -6, -2], marbleJar: [15, 34, -18, -3, -1, -3], laminator: [2, 7, -10, 0, 0, 25], gum: [-2, 11, -5, 0, 2, 33], volcano: [19, 59, -40, 7, -7, 4],
      puzzlePiece: [26, 70, -27, 0, -32, 2], thermos: [25, 39, -34, 0, -1, -2], ruler: [22, 54, -21, 2, -4, -3], highFive: [44, 71, -43, 1, -15, -1], straightedge: [27, 65, 12, 16, 38, 4], fountainPen: [42, 83, -4, -5, 1, 20],
      skippingStone: [19, 51, -3, -3, 10, 4], bookends: [15, 50, 45, -8, -1, 13], rubberBand: [53, 114, 2, 10, -20, 7], stamp: [26, 79, -5, -4, 12, 11], mirrorTape: [30, 76, -4, -1, -7, 16], snowball: [59, 127, -27, -2, -25, 12],
      inkblot: [62, 139, -13, 3, -12, 26], gluestick: [14, 41, 27, -5, -2, 13], magnet: [0, 1, 6, 3, 3, 81], cornerTabs: [9, 43, -8, 0, -20, -3], fourSquare: [40, 84, -32, 13, -24, -2], connectDots: [45, 79, -35, 5, -7, -3],
      megaphone: [9, 36, -18, 2, -8, -4], paperclip: [19, 42, -29, 6, 1, 0], bullseye: [42, 64, -34, 3, -4, -4], extraCredit: [25, 43, -30, 22, -5, 2], goldChart: [23, 72, 22, -2, -25, 7], photocopier: [11, 33, -10, -5, 5, 2],
      magnifier: [1, 11, -3, 15, -6, 14], stringLights: [26, 50, -40, 1, -12, -2], glowStick: [25, 65, -22, -19, -6, 20], discoBall: [15, 58, -33, 16, 0, -1],
      carbon: [11, 55, 39, -8, 2, 12], inkwell: [23, 47, 6, -14, 3, 3], ballpoint: [13, 46, -3, -1, -9, 1], bleeder: [22, 70, -2, 5, -21, 0], warmup: [16, 45, 11, -4, -13, 1], dominoes: [53, 107, -12, 1, 10, 14],
      permanentMarker: [25, 62, -1, 3, 5, 2], sponge: [36, 57, 1, -2, -10, -2], boomerang: [15, 30, 23, -4, 8, 12], stopwatch: [13, 49, 30, -22, -7, 6], sneakers: [10, 31, 42, -18, -4, 8], pomPoms: [6, 56, 30, -18, -3, 4],
      jumpRope: [3, 25, 33, -14, 5, 2], hotPotato: [36, 80, 0, -11, -1, 0], eraser: [11, 15, 1, 1, -7, 72], firecracker: [14, 53, -3, 6, -5, 32], chalkDust: [24, 57, 3, 4, 2, 2], trickPencil: [24, 25, -10, 3, 9, 46], crayonBox: [26, 77, 11, 1, -16, 0],
      loveLetter: [37, 68, -18, 3, -10, 21], boxingGlove: [10, 10, 6, 3, -2, 75], cootieCatcher: [13, 8, -8, -7, -4, 50], bandaid: [23, 51, -14, 6, 19, 2], whoopee: [11, 26, 6, 4, 18, -3], ribbon: [21, 43, -9, 3, 7, -5], lastStraw: [16, 31, -1, 1, 1, -1],
      nurseNote: [1, 3, 2, -3, -4, -4], looseChange: [2, 3, -3, -3, -4, -3], toothFairy: [1, 4, -1, -4, 4, 0], piggyBank: [24, 78, 24, 2, -9, 6], vendingKey: [39, 75, -17, 1, -6, 12], sharpener: [20, 62, -10, 1, -3, 1],
      apple: [4, 6, -2, -10, 1, -1], bicorneHat: [103, 184, -17, -3, 14, 48], stolenThunder: [85, 163, -8, 9, 15, 28], mastersBrush: [57, 97, -34, 7, -12, 122], dodgeball: [52, 79, -4, 7, -28, 172], twoFaces: [19, 62, 3, -4, -13, 45],
      ctrlV: [36, 59, 22, -6, -1, 16], beanstalk: [33, 51, -38, -1, 21, 0], metronome: [12, 36, -24, 25, 14, 31], newtonsApple: [28, 57, 59, -13, -4, 29], flask: [43, 88, -18, 6, -18, 36], infinitySign: [44, 117, 1, 1, 7, 6],
      mysteryMeat: [23, 90, -6, 3, 14, 9], pangaea: [28, 58, -23, 3, -29, 4], pocketVoid: [30, 83, 27, -4, -7, 45], ravenQuill: [29, 68, 24, -6, -7, 23], skeletonKey: [13, 24, 0, -4, 5, 3],
      redButton: [85, 145, -30, -10, 0, 0], shakenSoda: [120, 180, -10, -5, 0, 0], grudgeBook: [73, 120, -10, -10, 0, 10], cheatSheet: [90, 160, -45, -20, 10, 0], superglue: [76, 126, 0, 0, 0, 15], raccoon: [10, 30, -20, -10, 0, 60],
    },
    mark: {
      bold: [6, -2, 1, 0], wet: [9, -1, 1, 0], dice: [6, -1, 1, 1], gold: [0, 1, -1, 0], trap: [0, 0, 0, 9], bomb: [2, -2, -2, 23], ghost: [2, -1, 2, 10], star: [6, -6, 1, 0], glue: [6, 6, -1, 4], twin: [17, 0, 1, 7],
      bridge: [13, -2, 1, 5], ivy: [10, -8, -1, 0], glass: [21, -9, 1, 1], copycat: [3, -1, -2, 0],
    },
    candy: { looseChange: [-0.2, -0.4, 1.3, 6.3], toothFairy: [1.7, 5.6, 0.1, -0.1], vendingKey: [0.1, -0.2, -2.2, -6.1], gold: [0.3, 0, 1.1, 0] },
    heal: { nurseNote: [0.8, 2.8, 0.9, -0.4], apple: [0, 0, 2.1, 4.8], redButton: [0, 0, -1.5, -1], shakenSoda: [0, 0, -1, -1] },
  }/*END*/;
  const RAR = { plain: 0, common: 12, uncommon: 17, rare: 24, mythical: 34, forbidden: 40 }, LEFT = [1, 0.8, 0.55, 0.3, 0.1], PILOT = ['careful', 'hasty', 'miser'], NONE = [0, 0, 0, 0, 0, 0];
  let who = 'careful';
  const table = (kind) => (kind === 'mark' ? 'mark' : 'trinket'), defs = (kind) => (kind === 'mark' ? R.MARKS : R.TRINKETS), entry = (kind, id) => ((BOOK[kind] || {})[id] || NONE);

  /* ============================================================ what a bag can do */
  /* A Crayon Box is worth as much as there is in the pencil case. What the book says of it is for four special marks (measured: one is half of that, eight are half as much again) */
  const much = (id, M) => (id === 'crayonBox' ? Math.sqrt(M.length / 4) : 1);
  /* L: [[id, grade]] as it lies on the shelf, M: the pencil case. How much shorter a fight on n x n gets, and how much less it hurts, three ways */
  function bag(L, M, n) {
    const t = [0, 0, 0], s = [0, 0, 0], styles = {}, big = (n - 5) / 2;
    const one = (id, g, k) => { const q = entry('trinket', id), d = R.TRINKETS[id]; if (!d || d.first > n) return; const at = q[0] + (q[1] - q[0]) * g / 3 + q[4] * big; for (let w = 0; w < 3; w++) { t[w] += (at + (w ? q[1 + w] : 0)) * k; s[w] += q[5] * k; } };
    L.forEach(([id, g], i) => { if (id === 'photocopier') { const q = L[(i + 1) % L.length]; if (q[0] !== id) one(q[0], g, 0.8 * much(q[0], M)); } else one(id, g, much(id, M)); for (const k of R.stylesOf(id, 'trinket')) styles[k] = (styles[k] || 0) + 1; });
    let pairs = 0; for (const k in styles) pairs += (BOOK.pair || {})[k] ? BOOK.pair[k] * styles[k] * (styles[k] - 1) / 2 : 0;
    for (const id of M) { const q = entry('mark', id); for (let w = 0; w < 3; w++) { t[w] += q[0] + (w ? q[w] : 0); s[w] += q[3]; } } return { t: t.map((x) => (x + pairs) / 100), s: s.map((x) => x / 100) };
  }
  /* What a fight will cost, in hearts, played the way that suits the bag. A boss has rounds, and no blow goes from one into the next: every one of them has its first turns. TRICK: what people do makes a fight so much longer and hurt so much more than somebody without a trick.
     Waiting until it kills has to be clearly better: whoever stands there with everything lit is what all their tricks are for */
  const TRICK = { class: 1.1, detention: 1.2, boss: 1.4, last: 1.8 };
  function costs(L, M, spec, way) {
    const n = spec.cols, p = (BOOK.page || {})[n]; if (!p) return { hearts: spec.usual || 5, turns: 11, way: 0, hits: 1 }; const b = bag(L, M, n), [hp, turns, bites, sees, os] = p, kind = spec.last ? 'last' : spec.boss ? 'boss' : spec.solo ? 'detention' : 'class', head = HEAD * (spec.last ? 3 : spec.boss ? 2 : 1); let best = null, least = Infinity;
    for (let w = 0; w < 3; w++) { if (way === undefined ? w > 1 && spec.boss : way !== w) continue; const T = head + turns[w] * Math.pow(Math.max(5, spec.hp) / hp, BOOK.steep[w]) / Math.exp(b.t[w]) * TRICK[kind], hits = T * bites[w] / 100 * (spec.sees / sees) * Math.pow(spec.os / os, 1.5) / Math.exp(b.s[w]) * TRICK[kind], H = hits * (spec.bite + 0.3); if (H * (w > 1 ? 1.25 : 1) < least) { least = H * (w > 1 ? 1.25 : 1); best = { hearts: H, turns: T, way: w, hits }; } } return best;
  }
  const shelf = (run) => run.trinkets.map((id) => [id, R.grade(run, id)]), pens = (run) => run.marks.filter((k) => k !== 'x'), cost = (run, spec, way) => costs(shelf(run), pens(run), run.period >= R.TUNING.periods && spec.boss ? Object.assign({}, spec, { last: true }) : spec, way);
  /* All that is still to come, as far as he knows: the usual fight of every floor and the boss above it. A fight that costs a little counts for what it costs, one that is out of reach only a little more than one that is just too hard.
     What lies further away counts less: there he will carry other things. And he reckons with half as much health again, because it may go wrong. In candy */
  const FAR = [1, 0.85, 0.7, 0.55, 0.45], SAFE = 1.5, felt = (h) => 12 * Math.log(1 + h / 12);
  function ahead(run) {
    const K = R.TUNING, out = [], k = run.talk || 1; for (let p = Math.min(run.period, K.periods); p <= K.periods; p++) { const w = FAR[p - Math.min(run.period, K.periods)], C = K.fights[p - 1], B = K.bosses[p - 1], add = (s, n, o) => out.push({ spec: Object.assign({}, s, { hp: s.hp * k * SAFE }, o), n: n * w }); if (p < K.periods) add(C[C.length >> 1], p === run.period ? 1.8 : 2.6); add(B, 1, { boss: true, last: p === K.periods }); } return out;
  }
  const given = (G, L, M, hits) => { let v = 0; for (const [id, g] of L) if (G[id]) { const q = G[id]; v += hits * (q[0] + (q[1] - q[0]) * g / 3) + q[2] + (q[3] - q[2]) * g / 3; } for (const id of M) if (G[id]) v += hits * G[id][0] + G[id][2]; return v; };
  const price = (run, L, M) => ahead(run).reduce((v, { spec, n }) => { const c = costs(L, M, spec); return v + n * (given(BOOK.candy || {}, L, M, c.hits) - HEART * felt(c.hearts - Math.min(c.hearts * 0.8, given(BOOK.heal || {}, L, M, c.hits)))); }, 0);

  /* ============================================================ what something is worth to him, in candy */
  /* somebody who has made up his mind how he wants to play */
  const wants = (id, k) => { const w = R.bots.style; if (!w) return 1; const s = R.stylesOf(id, k); return s.includes(w[0]) ? 2.4 : s.some((x) => w.includes(x)) ? 1.7 : s.length ? 0.6 : 0.8; };
  /* how sure somebody is of what he knows */
  const taste = (run, id, k, w) => { const nice = RAR[defs(k)[id].rarity] * last(LEFT, run.period) * (0.5 + luck(run, id)); return (who === 'learner' ? nice : who === 'casual' ? w * 0.5 + nice * 0.6 : who === 'human' ? w * (0.7 + 0.6 * luck(run, id)) : w) * wants(id, k); };
  /* with it, against without it. g: at that grade. Not: what has to go for it */
  function worth(run, kind, id, g, not) {
    const k = table(kind), M = pens(run), L = shelf(run); if (k === 'mark') { const rest = not === undefined ? M : (() => { const i = M.indexOf(not); return M.filter((_, j) => j !== i); })(); return taste(run, id, k, price(run, L, rest.concat(id)) - price(run, L, rest)); }
    const rest = L.filter(([q]) => q !== id && q !== not); let at = L.findIndex(([q]) => q === (not === undefined ? id : not)); if (at < 0) at = rest.length; const own = rest.slice(0, at).concat([[id, g === undefined ? 0 : g]], rest.slice(at)); return taste(run, id, k, price(run, own, M) - price(run, rest, M));
  }
  const has = (run, id) => worth(run, 'trinket', id, R.grade(run, id)), better = (run, id) => (R.grade(run, id) > 2 ? 0 : who === 'learner' ? 8 + 14 * luck(run, id + '+') : Math.max(RAR[R.TRINKETS[id].rarity] * 0.35, worth(run, 'trinket', id, R.grade(run, id) + 1) - has(run, id)));      // a better grade is always worth something, whatever he reckons
  /* what goes for it, if all slots are full, and what he gains by that: { out, gain }. What is taped or in the box stays */
  function swap(run, id, dear = 0.5) { let best = null; if (R.bots.loyal) return best; for (const out of run.trinkets) { if (!R.canSell(run, out) || R.pairOf(run, out)) continue; const gain = worth(run, 'trinket', id, 0, out) - has(run, out) + R.priceOf(run, out) * dear; if (!best || gain > best.gain) best = { out, gain }; } return best; }
  const poorest = (run) => top([...new Set(run.marks)], (x) => (x === 'x' ? 0 : -worth(run, 'mark', x, 0, x)));
  /* hearts are dearer the fewer there are. In candy */
  const fear = (h) => (h <= 0 ? -20 : h + 25 * (1 - Math.exp(-h / 6))), heals = (run, n) => HEART * (fear(Math.min(run.heartsMax, run.hearts + n)) - fear(run.hearts));

  /* ============================================================ from one fight to the next */
  /* a strip of tape in the pocket. Two that share a word go together as soon as they lie next to each other: that is worth something by itself. Otherwise he waits until there is no slot left, and then the two best ones share one.
     Whoever plays on a bus does not look for words */
  const BOND = 26;
  /* somebody who saves his tape for the broken key. hoard: false, he uses all of it, true: none of it, a number: only so many strips a day */
  const saves = (run) => R.bots.hoard === true || (R.bots.hoard !== false && run.stats.tapes >= R.bots.hoard);
  function strip(run) {
    if (!run.tape || saves(run)) return null; const L = run.trinkets.filter((id) => !R.pairOf(run, id) && !(run.box && run.box.id === id)).map((id) => [id, has(run, id)]), full = run.trinkets.length - run.taped.length + (run.gum ? 1 : 0) >= run.slots; let best = null;
    L.forEach(([a, x], i) => L.slice(i + 1).forEach(([b, y]) => { const syn = who !== 'casual' && who !== 'learner' && R.synergyOf(a, b, run); if ((!syn && !full) || !R.canTape(run, a, b)) return; const v = x + y + (syn ? BOND * (1 + Math.min(R.grade(run, a), R.grade(run, b)) / 2) : 0); if (!best || v > best.v) best = { v, a, b }; })); return best ? { type: 'tape', a: best.a, b: best.b } : null;
  }
  /* no room, and a new one that is worth more than leave: it is taped to one of his own right away, if two that share a word come of it and none of his own do, or if his own have only one left that is not taped. { gain, id, tape } */
  function onto(run, ids, leave) {
    const L = run.tape && !saves(run) ? ids.filter((id) => R.room(run, id, 'trinket') === 'full') : []; if (!L.length) return null; const words = who !== 'casual' && who !== 'learner', two = strip(run), mine = run.trinkets.filter((id) => !(run.box && run.box.id === id)); if (two && (!words || R.synergyOf(two.a, two.b, run))) return null;
    let best = null; L.forEach((id) => { const w = worth(run, 'trinket', id, 0); if (w > leave(id)) mine.forEach((to) => { const syn = words && R.synergyOf(id, to, run); if ((two && !syn) || !R.canTapeNew(run, id, to)) return; const gain = w + (syn ? BOND : 0) + has(run, to) / 100; if (!best || gain > best.gain) best = { gain, id, tape: to }; }); }); return best;
  }
  const pocket = (run, id) => (id === 'juiceBox' ? Math.max(8, heals(run, R.CONTRABAND.juiceBox.n.hearts)) : 8 + 4 * luck(run, id));
  function desk(run) {
    const q = R.lot(run); if (q.kind !== 'pick') return R.canMend(run) ? { type: 'take', id: 'mend' } : { type: 'take' }; const kind = table(q.of); if (q.of === 'contraband') return run.pockets.length < run.pocketMax ? { type: 'take', id: top(q.ids, (x) => pocket(run, x)) } : { type: 'pass' };
    if (kind === 'mark') { const full = R.room(run, 'bold', 'mark') === 'full', out = full ? poorest(run) : undefined, id = top(q.ids, (x) => worth(run, 'mark', x, 0, out)), gain = worth(run, 'mark', id, 0, out) - (full ? worth(run, 'mark', out, 0, out) : 0); return gain > q.pass ? { type: 'take', id, out } : { type: 'pass' }; }
    const new1 = onto(run, q.ids, () => q.pass); if (new1) return { type: 'take', id: new1.id, tape: new1.tape }; const tape = strip(run); if (tape) return tape;
    const L = q.ids.map((id) => { const how = R.room(run, id, kind); if (how === 'best') return { id, gain: 0 }; if (how === 'better') return { id, gain: better(run, id) }; if (how !== 'full') return { id, gain: worth(run, kind, id, 0) }; const s = swap(run, id); return s ? { id, out: s.out, gain: s.gain } : { id, gain: -1 }; }), b = top(L, (x) => x.gain);
    return b.gain > q.pass ? Object.assign({ type: 'take', id: b.id }, b.out ? { out: b.out } : null) : { type: 'pass' };
  }
  /* Eddie: whatever is worth most more than it costs. Money that lies around is worth less, and in the last hallway everything has to go */
  function stall(run) {
    const v = R.stall.view(run), end = run.period >= R.TUNING.periods, full = R.room(run, 'gum', 'trinket') === 'full', dear = end ? 0.05 : who === 'learner' ? 0.7 : Math.min(1, Math.pow(20 / Math.max(20, run.candy), 1.4)), open = v.wares.filter((q) => q && !q.sold && q.kind === 'trinket' && q.price <= run.candy), new1 = full && onto(run, open.map((q) => q.id), (id) => open.find((q) => q.id === id).price * dear); if (new1) return { type: 'stall', op: 'buy', slot: open.find((q) => q.id === new1.id).slot, tape: new1.tape }; const tape = full && strip(run); if (tape) return tape; let best = null; const offer = (w, cost, act) => { const gain = (w - cost * dear) / Math.sqrt(cost); if (gain > 0 && (!best || gain > best.gain)) best = { gain, act }; };
    v.wares.forEach((q) => {
      if (!q || q.sold || !q.can) return; const k = q.kind, buy = { type: 'stall', op: 'buy', slot: q.slot };
      if (k === 'trinket') { if (q.room !== 'full') return offer(q.room === 'better' ? better(run, q.id) : worth(run, k, q.id, 0), q.price, buy); const s = swap(run, q.id, dear); if (s && run.candy + R.priceOf(run, s.out) >= q.price) offer(s.gain, q.price, Object.assign(buy, { out: s.out })); }
      if (k === 'mark') { const out = q.room === 'full' ? poorest(run) : undefined; offer(worth(run, k, q.id, 0, out) - (out ? worth(run, k, out, 0, out) : 0), q.price, out ? Object.assign(buy, { out }) : buy); } if (k === 'contraband' && q.room !== 'full') offer(pocket(run, q.id), q.price, buy); if (k === 'tape') offer(full ? 22 * last(LEFT, run.period) + 6 : 5, q.price, buy);
    });
    const t = v.upgrade.can ? top(v.upgrade.list, (q) => better(run, q.id)) : null; if (t) offer(better(run, t.id), v.upgrade.price, { type: 'stall', op: 'upgrade', id: t.id }); if (best) return best.act;
    return who !== 'learner' && v.shake.can && run.stall.rolls < (end ? 6 : 3) && run.candy > (end ? 10 : 20) + v.shake.price ? { type: 'stall', op: 'shake' } : { type: 'stall', op: 'leave' };
  }
  const PRICE = { candy: 1, contraband: 8, tape: 14, slot: 18, nothing: 0, heartsMax: 4.5 };
  function study(run) {
    const v = R.study.view(run), good = v.clean && v.clean.can ? (who === 'learner' ? 15 : v.clean.hearts * PRICE.heartsMax) : 0, t = top(v.learn, (q) => better(run, q.id)), m = top(v.marks, (q) => worth(run, 'mark', q.id)), a = t ? better(run, t.id) : 0, b = m ? worth(run, 'mark', m.id) : 0, z = v.rest.can ? (who === 'learner' ? (run.hearts < run.heartsMax * 0.6 ? 99 : 0) : heals(run, v.rest.hearts)) : 0;
    if (good && good >= Math.max(a, b, z)) return { type: 'study', op: 'clean' }; if (z && z >= Math.max(a, b)) return { type: 'study', op: 'rest' }; if (!a && !b) return { type: 'study', op: 'leave' }; return a >= b ? { type: 'study', op: 'learn', trinket: t.id } : { type: 'study', op: 'learn', mark: m.id };
  }
  /* what a pick is worth before you have seen it: a good one of that kind, but not the best. Nothing is worth less than what you get for leaving it there */
  const usually = (run, kind, rarity) => { const full = kind === 'trinket' && R.room(run, 'gum', 'trinket') === 'full' && !(run.tape && !saves(run)), L = Object.keys(defs(kind)).filter((id) => rarity.includes(defs(kind)[id].rarity) && !defs(kind)[id].signature && !run.trinkets.includes(id)).map((id) => worth(run, kind, id)).sort((a, b) => b - a), w = L[Math.floor(L.length / 4)] || 0; return Math.max(2, full ? w - Math.min(...run.trinkets.map((id) => has(run, id))) : w); };
  function event(run) {
    const v = R.event.view(run); if (v.done !== null) return { type: 'event', op: v.again && v.tries < 3 && run.candy > 11 ? 'again' : 'leave' }; const thing = (e) => (e.kind === 'trinket' ? (e.id ? worth(run, 'trinket', e.id) : usually(run, 'trinket', ['common', 'uncommon']) * 0.8) : e.kind === 'mark' ? usually(run, 'mark', ['common', 'uncommon']) * 0.8 : e.kind === 'hearts' ? 0 : PRICE[e.kind] || 0);
    const odds = (e) => (e.chance ? e.chance / 100 : 1), sum = (c) => c.gives.reduce((n, e) => n + odds(e) * (e.kind === 'hearts' ? heals(run, e.n) : thing(e) * Math.max(1, e.n || 1)), 0) - c.costs.reduce((n, e) => n + odds(e) * (e.kind === 'hearts' ? -heals(run, -e.n) : e.kind === 'trinket' && c.needs ? Math.min(...c.needs.ids.map((x) => has(run, x))) : thing(e) * Math.max(1, e.n || 1)), 0);
    const c = top(v.choices.filter((q) => q.can), (q) => (who === 'learner' ? luck(run, 'door' + q.i) : sum(q))); if (!c) return { type: 'event', op: 'leave' }; let extra; if (c.needs) extra = c.needs.what === 'mark' ? top(c.needs.ids, (x) => (c.costs.some((e) => e.kind === 'mark') ? -1 : 1) * worth(run, 'mark', x)) : top(c.needs.ids, (x) => -has(run, x)); return { type: 'event', i: c.i, extra };
  }
  /* Which way? Every way to the boss is walked in the head: what it brings, what it costs, and how likely it is that he falls over on it. Whoever plays on a bus only looks at the next rooms */
  const LIFE = 130, falls = (h, c, bite) => 1 / (1 + Math.exp((h - 0.5 - c) * 1.7 / Math.sqrt(Math.max(1, c * bite * 1.3))));
  function map(run) {
    const by = {}, ways = R.ways(run); if (ways.length < 2) return { type: 'walk', id: ways[0].id }; if (who === 'learner') return { type: 'walk', id: top(ways, (n) => luck(run, n.id)).id }; run.map.rows.flat().forEach((n) => { by[n.id] = n; }); const max = run.heartsMax, rarity = ['common', 'uncommon', 'rare'], later = last(LEFT, run.period), known = {};
    const well = !R.bruises(run) && !run.usedPeriod.clean, pays = { trinket: usually(run, 'trinket', ['common']), mark: usually(run, 'mark', run.period > 1 ? rarity : ['common', 'uncommon']), candy: R.TUNING.pay.extra, contraband: PRICE.contraband, trophy: 0 }, drawer = usually(run, 'trinket', run.period > 1 ? ['uncommon', 'rare'] : ['uncommon']) + 4, learn = Math.max(6, ...run.trinkets.map((id) => better(run, id)));
    const fight = (n) => known[n.id] || (known[n.id] = (() => { const s = R.pageSpec(run, n); return { c: cost(run, s).hearts, bite: s.bite }; })());
    const walk = (n, h, candy, v, live) => {
      if (n.kind === 'class' || n.kind === 'detention' || n.kind === 'boss') { const { c, bite } = fight(n), dead = falls(h, c, bite); v -= live * dead * LIFE; live *= 1 - dead; h = Math.max(1, h - Math.min(c, h - 1)); v += live * (n.kind === 'detention' ? drawer + R.TUNING.pay.detention : n.kind === 'class' ? pays[n.pay] + R.TUNING.pay.class : 0); candy += n.kind === 'boss' ? 0 : 7; if (n.kind === 'detention') h += Math.max(0, max - h) * R.TUNING.hearts.detention; }
      if (n.kind === 'study') { const nap = Math.min(max, h + max * R.TUNING.hearts.rest), good = well && h > run.hearts - 1 ? R.TUNING.hearts.clean * PRICE.heartsMax : 0; if (good > learn && good > HEART * (fear(nap) - fear(h))) v += live * good; else if (HEART * (fear(nap) - fear(h)) > learn) h = nap; else v += live * learn; } if (n.kind === 'eddie') { v += live * Math.min(candy, 40) * 0.6; candy *= 0.3; } if (n.kind === 'event') v += live * 9;
      if (n.kind === 'boss' || !n.to.length || who === 'casual') return v + live * HEART * (n.kind === 'boss' ? fear(h + (max - h) * R.TUNING.hearts.boss) : fear(h)); return Math.max(...n.to.map((id) => walk(by[id], h, candy, v, live)));
    };
    return { type: 'walk', id: top(ways, (n) => walk(n, run.hearts, run.candy, 0, 1) * (who === 'human' ? 0.96 + 0.08 * luck(run, n.id) : 1)).id };
  }
  /* Mom gets you out of the dearest fight there is */
  const sorry = (run) => who !== 'learner' && R.canExcuse(run) && (R.here(run).kind === 'detention' || !R.here(run).to.some((id) => R.node(run, id).foe && R.node(run, id).kind !== 'boss'));
  function between(run) { switch (R.phase(run)) { case 'map': return map(run); case 'desk': return desk(run); case 'stall': return stall(run); case 'study': return study(run); case 'event': return event(run); case 'page': return { type: sorry(run) ? 'excuse' : 'start' }; case 'finish': return { type: 'finish' }; default: return null; } }

  /* ============================================================ the fight */
  /* whoever has a bag for GO, GO, GO plays it like that */
  function suits(run) { const f = run.duel.foe; return PILOT[cost(run, { cols: run.duel.size.cols, hp: f.hpMax, bite: f.bite, sees: f.sees === undefined ? 0.5 : f.sees, os: f.os, boss: f.boss, solo: f.solo }).way]; }
  /* A gadget may have sixty places to go. He glances at them and thinks about the four that look best */
  function glance(S) {
    const D = S.D, C = D.cells; if (D.over) return D.over === 'win' ? 1e9 : -1e9; let v = D.lit.length ? 100 * S.count({ k: 0, held: D.held, how: 'look', lines: S.rows('X') }).damage / D.foe.hpMax : 0;
    for (const t of S.G.threes) { let x = 0; for (const j of t) { if (C[j].m === 'X') x++; else if (C[j].m || C[j].shut) { x = 0; break; } } v += [0, 0.2, 1, 1][x]; } for (const c of C) if (!c.m && !c.shut && S.wins(c)) v -= 3; return v;
  }
  function few(run, id, list, use) { if (list.length < 5) return list; const x = U.rng(U.hash(id + run.seed + run.duel.seq)), look = (t) => { const S = R.imagine(run); try { use(S, t); S.refresh(); return glance(S); } catch (e) { return -1e9; } }; return (list.length > 24 ? x.shuffle(list.slice()).slice(0, 24) : list).map((t) => [look(t), t]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((q) => q[1]); }
  function think(how, run) {
    const { targets, pocketTargets } = R; R.targets = (r, id) => few(r, id, targets(r, id), (S, t) => R.TRINKETS[id].use(S, S.shelf.byId[id], t)); R.pocketTargets = (r, id) => few(r, id, pocketTargets(r, id), (S, t) => R.CONTRABAND[id].use(S, t));
    try { return R.pilot[how](run); } finally { R.targets = targets; R.pocketTargets = pocketTargets; }
  }
  const fight = (how, run) => { const a = think(how === 'careful' ? suits(run) : how, run); return a.do === 'place' ? { type: 'place', r: a.r, c: a.c, slot: a.slot } : a.do === 'go' || a.do === 'hold' ? (a.go === undefined ? { type: a.do } : { type: a.do, worth: [a.go, a.hold] }) : { type: a.do, id: a.id, target: a.target }; };
  const day = (how) => (run) => { who = how === 'human' || how === 'casual' || how === 'learner' ? how : 'careful'; return R.phase(run) === 'duel' ? fight(how, run) : between(run); };
  function chaotic(run) { who = 'learner'; const ph = R.phase(run); if (ph === 'duel') { const D = run.duel, x = U.rng(U.hash(run.seed + '/' + D.seq + '/' + D.turn + '/' + D.left)); if (D.choosing) return { type: x() < 0.5 ? 'go' : 'hold' }; const c = x.pick(R.moves(run)); return { type: 'place', r: c.r, c: c.c }; } return between(run); }
  function apply(run, a) {
    switch (a.type) {
      case 'start': return R.startFight(run); case 'excuse': return R.excuse(run); case 'place': return R.place(run, a.r, a.c, a.slot); case 'go': return R.go(run); case 'hold': return R.hold(run); case 'gadget': return R.gadget(run, a.id, a.target); case 'pocket': return R.usePocket(run, a.id, a.target); case 'finish': { const f = R.finishPage(run); return (f && f.events) || []; }
      case 'walk': return R.walk(run, a.id); case 'take': return R.take(run, a.id, { out: a.out, tape: a.tape }); case 'pass': return R.pass(run); case 'tape': return R.tapeUp(run, a.a, a.b); case 'event': return a.op === 'leave' ? R.event.leave(run) : a.op === 'again' ? R.event.again(run) : R.event.choose(run, a.i, a.extra);
      case 'stall': return a.op === 'buy' ? R.stall.buy(run, a.slot, { out: a.out, tape: a.tape }) : a.op === 'upgrade' ? R.stall.upgrade(run, a.id) : a.op === 'shake' ? R.stall.shake(run) : R.stall.leave(run);
      case 'study': return a.op === 'rest' ? R.study.rest(run) : a.op === 'clean' ? R.study.clean(run) : a.op === 'learn' ? R.study.learn(run, a.trinket ? { trinket: a.trinket } : { mark: a.mark }) : R.study.leave(run); default: return [];
    }
  }
  R.bots = { careful: day('careful'), human: day('human'), casual: day('casual'), learner: day('learner'), hasty: day('hasty'), miser: day('miser'), chaotic, apply, between, think, BOOK, PILOT, style: null, loyal: false, hoard: false, cost, much, bag: (run, n) => bag(shelf(run), pens(run), n), worth: (run, kind, id, g) => { who = 'careful'; return worth(run, kind, id, g); } };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* TIC TAC GO — people who play whole days by themselves. For tools/sim.js, tools/play.mjs and the tests; the game itself never asks them. How they fight is in pilot.js.
     R.bots.careful   has played for a week: knows what things are worth (BOOK), what goes together, and how many hearts it is to the boss
     R.bots.casual    second week, on a bus: knows it roughly, and never looks further than the next door
     R.bots.learner   first evening ever: takes what looks nice
     R.bots.hasty     careful, but GOes whenever something is lit        R.bots.miser   careful, but holds as long as he can        R.bots.chaotic   a pencil taped to a cat
   Each looks at a run and returns the next action without changing anything, or null when the day is over:
     { type:'start' } { type:'excuse' } { type:'place', r, c, slot } { type:'go' } { type:'hold' } { type:'gadget', id, target } { type:'pocket', id, target } { type:'finish' }
     { type:'walk', id } { type:'take', id, out } { type:'pass' } { type:'tape', a, b } { type:'stall', op, ... } { type:'study', op, ... } { type:'event', i, extra } { type:'event', op:'leave' }
   careful says with GO and HOLD what he thinks both are worth, in hearts: worth: [go, hold].
   R.bots.apply(run, action)  does it and returns the events.      R.bots.style   null, or the styles they go for all day: ['hold'] */
(function (BT) {
  'use strict';
  const U = BT.util, R = (BT.Rules = BT.Rules || {}), HEART = 3.5;      // candy for a heart
  const top = (list, f) => { let best = null, most = -Infinity; for (const q of list) { const w = f(q); if (w > most) { most = w; best = q; } } return best; }, last = (list, i) => list[Math.min(i, list.length) - 1];
  const luck = (run, what) => (U.hash([run.seed, 'bot', what, run.period, run.at, run.desk.length, run.stall.rolls, run.trinkets.length].join('/')) % 1000) / 1000;
  /* What things are worth, in candy: what they save in hearts from the period in which you get them to the end of the day. By period, at grade C. toll: hearts a fight costs, by period.
     Written by  bun tools/sim.js --teach  and by nobody else: whoever changes a rule or a number teaches them again */
  const BOOK = /*BOOK*/{
    careful: {
      trinket: {
        marbleJar: [24.3, 13.3, 4.7, 0.3], candyWrapper: [41.4, 30.2, 14.7, 0.1], eggTimer: [21, 14.9, 12.3, 6.3], laminator: [28.9, 19.2, 11.5, 5.7],
        studyGuide: [22, 15.8, 13.8, 7], puzzlePiece: [30.2, 17.7, 5.7, 2.3], volcano: [45.6, 32.2, 12.4, 3.2], paperclip: [2.2, 12.7, 12.3, 3.2], stopwatch: [10.7, 0, 0, 0.1],
        megaphone: [26, 15, 5.6, 0.1], couponBook: [31, 19.7, 8.4, 0], jumpRope: [10.2, 4.6, 2.6, 0.4], sneakers: [24, 15.4, 9.1, 4.3], pomPoms: [20.9, 12.5, 6.4, 2.7],
        warmup: [44.1, 30.5, 12.4, 3.2], hotPotato: [29.7, 22.8, 12.1, 3.2], sash: [23.1, 11.8, 3.6, 0.2], ballpoint: [21.5, 10.2, 2.7, 0.2], inkwell: [28.7, 17.6, 7.1, 0.2],
        gluestick: [31.5, 20.3, 8.7, 0.1], bleeder: [20.5, 12, 6.5, 2.7], skippingStone: [22, 14.7, 10.4, 5.2], carbon: [20.9, 13, 8.1, 3.7], dominoes: [16.7, 8.2, 2.1, 0.1],
        fountainPen: [68.7, 39.1, 12.6, 3.4], permanentMarker: [59.3, 38.9, 12.2, 3.2], flipBook: [53.8, 33.3, 12.5, 3.4], ruler: [22.4, 11.1, 3.2, 0.1],
        cornerTabs: [30.2, 19.1, 8.1, 0.1], bullseye: [7.3, 0, 0, 0.1], fourSquare: [47.7, 36.5, 18.4, 0.1], mirrorTape: [33.8, 21.1, 9.3, 4.5], snowflake: [18.4, 10.7, 5.7, 2.2],
        connectDots: [25.9, 14, 2.9, 0.7], goStone: [16.7, 9.5, 5.7, 2.3], straightedge: [43.9, 30.7, 12.4, 3.3], goldChart: [42.4, 29.5, 12.3, 3.3],
        chalkDust: [27.6, 16.3, 6.3, 0.1], classPhoto: [21.6, 10.3, 2.9, 0.2], halfSandwich: [23.9, 12.6, 4.1, 0.2], stickyNote: [20.1, 11.8, 6.4, 2.7],
        trickPencil: [18.8, 10.3, 4.6, 1.7], oppositeDay: [26.3, 19.4, 15.8, 8.4], redPen: [63.4, 35.5, 12.6, 3.4], loveLetter: [51.7, 32.1, 12.5, 3.4],
        loanerPen: [75.1, 42.2, 12.7, 3.4], whoopee: [21.1, 10, 2.6, 0], icePack: [21.4, 10.4, 2.9, 0.2], toothFairy: [0, 0, 0, 0], candycane: [22.4, 11.4, 3.5, 0.1],
        ribbon: [17.4, 10, 5.7, 2.3], grudgeList: [13.8, 6.5, 2.3, 0.2], bandaid: [17.3, 10, 5.8, 2.3], wobblyDesk: [17.5, 10.2, 5.9, 2.3], lastStraw: [31.7, 23.9, 12.4, 3.3],
        padBack: [30.1, 26, 12.2, 3.2], reportCard: [23, 16.4, 12.2, 3.3], sharpener: [19, 7.6, 0.9, 0], apple: [28.6, 17.5, 7.1, 0.2], mathTest: [34.6, 23.5, 10.8, 0.3],
        cootieCatcher: [6.7, 1.6, 0.6, 0], fork: [27.8, 20.6, 16.7, 9], looseChange: [57.6, 46.1, 24, 0], allowance: [18.6, 7.4, 1.2, 0.4], toffee: [15.7, 8.9, 5.5, 2.2],
        vendingKey: [18.1, 8.9, 1.8, 0], hamster: [91.1, 41, 12.9, 3.4], piggyBank: [67.4, 37.9, 12.4, 3.3], stickerStar: [38.6, 27.6, 13.1, 0], grabBag: [24, 12.5, 3.9, 0.1],
        numberTwos: [20.7, 12.5, 6.7, 2.8], earPencil: [3.8, 0.1, 1.7, 0], cheatSheet: [21, 12.8, 7, 3], walkieTalkie: [26.6, 20.5, 12.3, 3.2],
        stickerAlbum: [109.6, 58, 12.6, 3.3], crayons: [73.4, 50.6, 20, 0.5], dressCode: [39.5, 28.3, 12.5, 3.3], photocopier: [55, 33.9, 12.3, 3.2],
        bicorneHat: [18.8, 11.7, 3.5, 0.5], stolenThunder: [44.5, 28.3, 8.6, 0.5], beanstalk: [0, 0, 0, 0.5], newtonsApple: [33.2, 22.9, 9.3, 0.4], flask: [51.4, 26.9, 1.4, 0.5],
        infinitySign: [83.1, 52.4, 15.3, 0.6], mastersBrush: [17.9, 8.4, 0, 0.5], metronome: [76, 46, 11.2, 0.7], dodgeball: [43.3, 24.3, 3.6, 0.4], mysteryMeat: [0, 0, 2.5, 0.5],
        pangaea: [70.5, 46.5, 16.2, 0.5], pocketVoid: [18.1, 8, 0, 0.5], ravenQuill: [39.6, 22.4, 3.7, 0.5], twoFaces: [60.6, 42.6, 17.9, 0.6], ctrlV: [79.4, 44.3, 6, 0.5],
        skeletonKey: [17.3, 11.1, 3.7, 0.5], sugarRush: [75.1, 47.9, 14.8, 0.6], inkblot: [44.1, 25.9, 5.4, 0.5], boomerang: [35.1, 15.2, 0, 0.5], pinata: [105.9, 74.4, 30.9, 0.6],
        timeCapsule: [17.3, 11.1, 3.7, 0.5],
      },
      mark: {
        bold: [28.8, 20.9, 15, 7.7], clock: [28.9, 20.9, 15, 7.7], wet: [28.8, 20.9, 15.1, 7.8], dice: [28.9, 21, 15, 7.7], ball: [29, 21.1, 15.2, 7.8],
        tack: [29.1, 21.2, 15.2, 7.7], gold: [28.8, 21, 15.1, 7.7], eraser: [29, 21.1, 15.2, 7.8], stink: [28.6, 20.8, 14.9, 7.7], sticky: [28.9, 21.1, 15.1, 7.7],
        short: [18.6, 8.7, 3, 1.3], plane: [16.1, 8.1, 2.3, 0.9], bridge: [15.2, 5.8, 0, 0], twin: [14.4, 5.8, 0, 0], hole: [17, 7.9, 2.1, 0.8], ivy: [3.9, 0, 0, 0],
        bomb: [7.2, 0, 0, 0], trap: [7.8, 0, 0, 0], cheese: [15.2, 6.4, 0.5, 0], ghost: [20.4, 10.7, 4.9, 2.5], push: [29, 19.8, 14, 7.9], heart: [22.8, 14.5, 8.7, 4.7],
        present: [3, 0, 0, 0], sparkler: [19.4, 9.8, 0.9, 0.3], star: [22.9, 12, 1, 0.3], butterfly: [20.6, 10.6, 0.9, 0.3], sandwich: [23.2, 12.2, 1, 0.4],
        hungry: [17.1, 8.5, 0.8, 0.3], copycat: [15.2, 7.4, 1, 0.4], glass: [20.2, 10.3, 0.8, 0.3], lastword: [14.7, 7.1, 0.9, 0.3],
      },
      toll: { class: [1.2, 1.8, 2.2, 3.6, 3.6], detention: [1.4, 2.7, 2.9, 5.1, 5.1], boss: [2.4, 2.8, 3.2, 8.5, 12] },
    },
    casual: {
      trinket: {

      },
      mark: {

      },
      toll: {  },
    },
  }/*END*/;
  const RAR = { plain: 0, common: 12, uncommon: 17, rare: 24, mythical: 34 }, LEFT = [1, 0.8, 0.55, 0.3, 0.1], STEP = [1, 1.35, 1.75, 2.3];
  let who = 'careful';
  const book = () => BOOK[who] || BOOK.careful, table = (kind) => (kind === 'mark' ? 'mark' : 'trinket'), defs = (kind) => (kind === 'mark' ? R.MARKS : R.TRINKETS);
  /* what something is worth to somebody who carries this. The copier is worth what lies to its right, and whatever comes to lie there is worth more */
  function worth(run, kind, id, g) {
    const k = table(kind), def = defs(kind)[id], q = book()[k][id], plain = RAR[def.rarity] * last(LEFT, run.period); let w = q ? last(q, run.period) * (run.period > 4 ? 0.5 : 1) : plain; const want = R.bots.style; if (who === 'learner') return plain * (0.5 + luck(run, id));
    if (who === 'casual') w = w * 0.6 + plain * 0.4; w *= (0.88 + 0.12 * R.fits(run, id, k).score) * STEP[g || 0];
    if (k === 'trinket') { const L = run.trinkets, i = L.indexOf('photocopier'); if (id === 'photocopier') { const j = i < 0 ? 0 : (i + 1) % L.length; w = L.length && L[j] !== id ? worth(run, k, L[j], g) * 0.7 : w; } else if (i >= 0 && !L.includes(id) && i === L.length - 1) w *= 1.6; }
    if (want) { const s = R.stylesOf(id, k); w *= s.includes(want[0]) ? 2.6 : s.some((x) => want.includes(x)) ? 1.8 : s.length ? 0.7 : 1; } return w;
  }
  const better = (run, id) => (R.grade(run, id) > 2 ? 0 : worth(run, 'trinket', id, R.grade(run, id) + 1) - worth(run, 'trinket', id, R.grade(run, id)));
  const weakest = (run) => top(run.trinkets.filter((id) => R.canSell(run, id) && !R.pairOf(run, id)), (id) => -worth(run, 'trinket', id, R.grade(run, id))), poorest = (run) => top([...new Set(run.marks)], (x) => -worth(run, 'mark', x));
  /* hearts are dearer the fewer there are. In candy */
  const fear = (h) => (h <= 0 ? -20 : h + 25 * (1 - Math.exp(-h / 6))), heals = (run, n) => HEART * (fear(Math.min(run.heartsMax, run.hearts + n)) - fear(run.hearts));
  const toll = (run, kind, spec) => { const q = (book().toll || {})[kind]; return q ? last(q, run.period) : spec.usual; };

  /* no slot left, and a strip of tape in the pocket: the two best ones share one from now on */
  function strip(run) { if (!run.tape || run.trinkets.length - run.taped.length + (run.gum ? 1 : 0) < run.slots) return null; const L = run.trinkets.filter((id) => !R.pairOf(run, id)).sort((a, b) => worth(run, 'trinket', b, R.grade(run, b)) - worth(run, 'trinket', a, R.grade(run, a))); return L.length > 1 && R.canTape(run, L[0], L[1]) ? { type: 'tape', a: L[0], b: L[1] } : null; }
  function desk(run) {
    const q = R.lot(run); if (q.kind !== 'pick') return { type: 'take' }; const kind = table(q.of); if (q.of === 'contraband') return run.pockets.length < run.pocketMax ? { type: 'take', id: top(q.ids, (x) => (x === 'juiceBox' ? 1 : luck(run, x))) } : { type: 'pass' };
    const get = (x) => (kind === 'trinket' && R.room(run, x, kind) === 'better' ? better(run, x) : R.room(run, x, kind) === 'best' ? 0 : worth(run, kind, x)), id = top(q.ids, get), how = R.room(run, id, kind); if (how !== 'full') return get(id) > q.pass * 0.7 ? { type: 'take', id } : { type: 'pass' };
    if (kind === 'mark') { const out = poorest(run); return get(id) > worth(run, 'mark', out) + q.pass ? { type: 'take', id, out } : { type: 'pass' }; }
    const tape = strip(run); if (tape) return tape; const out = weakest(run); return out && get(id) + R.priceOf(run, out) > worth(run, 'trinket', out, R.grade(run, out)) + q.pass ? { type: 'take', id, out } : { type: 'pass' };
  }
  /* Eddie: whatever is worth most more than it costs, and in the last hallway everything has to go */
  function stall(run) {
    const v = R.stall.view(run), end = run.period >= R.TUNING.periods, full = R.room(run, 'gum', 'trinket') === 'full', out = weakest(run); let best = null; const offer = (w, price, act) => { const gain = w - price * (end ? 0.05 : who === 'learner' ? 0.6 : 1); if (gain > 0 && (!best || gain / Math.sqrt(price) > best.gain)) best = { gain: gain / Math.sqrt(price), act }; };
    v.wares.forEach((q) => {
      if (!q || q.sold || !q.can) return; const k = q.kind, buy = { type: 'stall', op: 'buy', slot: q.slot };
      if (k === 'trinket') { if (q.room !== 'full') return offer(q.room === 'better' ? better(run, q.id) : worth(run, k, q.id), q.price, buy); if (out && run.candy + R.priceOf(run, out) >= q.price) offer(worth(run, k, q.id) - worth(run, k, out, R.grade(run, out)) + R.priceOf(run, out), q.price, Object.assign(buy, { out })); }
      if (k === 'mark' && q.room !== 'full') offer(worth(run, k, q.id), q.price, buy); if (k === 'contraband' && q.room !== 'full') offer(q.id === 'juiceBox' ? Math.max(8, heals(run, 8)) : 8, q.price, buy); if (k === 'tape') offer(full ? 24 * last(LEFT, run.period) + 4 : 4, q.price, buy);
    });
    const t = v.upgrade.can ? top(v.upgrade.list, (q) => better(run, q.id)) : null; if (t) offer(better(run, t.id), v.upgrade.price, { type: 'stall', op: 'upgrade', id: t.id }); if (best) return best.act;
    return who !== 'learner' && v.shake.can && run.stall.rolls < (end ? 4 : 2) && run.candy > (end ? 12 : 24) ? { type: 'stall', op: 'shake' } : { type: 'stall', op: 'leave' };
  }
  function study(run) {
    const v = R.study.view(run), t = top(v.learn, (q) => better(run, q.id)), m = top(v.marks, (q) => worth(run, 'mark', q.id)), a = t ? better(run, t.id) : 0, b = m ? worth(run, 'mark', m.id) : 0, z = v.rest.can ? (who === 'learner' ? (run.hearts < run.heartsMax * 0.6 ? 99 : 0) : heals(run, v.rest.hearts)) : 0;
    if (z && z >= Math.max(a, b)) return { type: 'study', op: 'rest' }; if (!a && !b) return { type: 'study', op: 'leave' }; return a >= b ? { type: 'study', op: 'learn', trinket: t.id } : { type: 'study', op: 'learn', mark: m.id };
  }
  /* what a pick is worth before you have seen it: the best of a few */
  const usually = (run, kind, rarity) => { const L = Object.keys(defs(kind)).filter((id) => rarity.includes(defs(kind)[id].rarity) && !defs(kind)[id].signature).map((id) => worth(run, kind, id)).sort((a, b) => b - a); return L[Math.floor(L.length / 4)] || 0; };
  const PRICE = { candy: 1, contraband: 7, tape: 14, slot: 18, nothing: 0, heartsMax: 4.5 };
  function event(run) {
    const v = R.event.view(run); if (v.done !== null) return { type: 'event', op: 'leave' }; const thing = (e) => (e.kind === 'trinket' ? (e.id ? worth(run, 'trinket', e.id) : usually(run, 'trinket', ['common', 'uncommon']) * 0.8) : e.kind === 'mark' ? usually(run, 'mark', ['common', 'uncommon']) * 0.8 : e.kind === 'hearts' ? 0 : PRICE[e.kind] || 0);
    const odds = (e) => (e.chance ? e.chance / 100 : 1), sum = (c) => c.gives.reduce((n, e) => n + odds(e) * (e.kind === 'hearts' ? heals(run, e.n) : thing(e) * Math.max(1, e.n || 1)), 0) - c.costs.reduce((n, e) => n + odds(e) * (e.kind === 'hearts' ? -heals(run, -e.n) : e.kind === 'trinket' && c.needs ? Math.min(...c.needs.ids.map((x) => worth(run, 'trinket', x, R.grade(run, x)))) : thing(e) * Math.max(1, e.n || 1)), 0);
    const c = top(v.choices.filter((q) => q.can), (q) => (who === 'learner' ? luck(run, 'door' + q.i) : sum(q))); if (!c) return { type: 'event', op: 'leave' }; let extra; if (c.needs) extra = c.needs.what === 'mark' ? top(c.needs.ids, (x) => (c.costs.some((e) => e.kind === 'mark') ? -1 : 1) * worth(run, 'mark', x)) : top(c.needs.ids, (x) => -worth(run, 'trinket', x, R.grade(run, x))); return { type: 'event', i: c.i, extra };
  }
  /* Which way? Every way to the boss is walked in the head: what it brings, what it costs, and how many hearts are left at his door. Whoever plays on a bus only looks at the next rooms */
  function map(run) {
    const by = {}, ways = R.ways(run); if (ways.length < 2) return { type: 'walk', id: ways[0].id }; if (who === 'learner') return { type: 'walk', id: top(ways, (n) => luck(run, n.id)).id }; run.map.rows.flat().forEach((n) => { by[n.id] = n; }); const max = run.heartsMax, rarity = ['common', 'uncommon', 'rare'], later = last(LEFT, run.period);
    const pays = { trinket: usually(run, 'trinket', ['common']) + 3, mark: usually(run, 'mark', run.period > 1 ? rarity : ['common', 'uncommon']), candy: R.TUNING.pay.extra, contraband: PRICE.contraband, trophy: 0 }, drawer = usually(run, 'trinket', run.period > 1 ? rarity : ['uncommon']) + 6;
    const walk = (n, h, candy, v) => {
      if (n.kind === 'class' || n.kind === 'detention' || n.kind === 'boss') { const cost = toll(run, n.kind, R.pageSpec(run, n)), bad = h - cost * 1.6 - 1; h -= cost; if (bad <= 0) v -= HEART * (6 + Math.min(20, -bad * 3)); v += n.kind === 'detention' ? drawer + R.TUNING.pay.detention : n.kind === 'class' ? pays[n.pay] + R.TUNING.pay.class : 0; candy += n.kind === 'boss' ? 0 : 8; if (n.kind === 'detention') h += Math.max(0, max - h) * R.TUNING.hearts.detention; h = Math.max(1, h); }
      if (n.kind === 'study') { const nap = Math.min(max, h + max * R.TUNING.hearts.rest); if (HEART * (fear(nap) - fear(h)) > 14 * later) h = nap; else v += 14 * later; } if (n.kind === 'eddie') { v += Math.min(candy, 34) * 0.5; candy *= 0.3; } if (n.kind === 'event') v += 9;
      if (n.kind === 'boss' || !n.to.length || who === 'casual') return v + HEART * (n.kind === 'boss' ? fear(h + (max - h) * R.TUNING.hearts.boss) : fear(h)); return Math.max(...n.to.map((id) => walk(by[id], h, candy, v)));
    };
    return { type: 'walk', id: top(ways, (n) => walk(n, run.hearts, run.candy, 0)).id };
  }
  /* Mom gets you out of the dearest fight there is */
  const sorry = (run) => who !== 'learner' && R.canExcuse(run) && (R.here(run).kind === 'detention' || !R.here(run).to.some((id) => R.node(run, id).foe && R.node(run, id).kind !== 'boss'));
  function between(run) { switch (R.phase(run)) { case 'map': return map(run); case 'desk': return desk(run); case 'stall': return stall(run); case 'study': return study(run); case 'event': return event(run); case 'page': return { type: sorry(run) ? 'excuse' : 'start' }; case 'finish': return { type: 'finish' }; default: return null; } }
  const fight = (how, run) => { const a = R.pilot[how](run); return a.do === 'place' ? { type: 'place', r: a.r, c: a.c, slot: a.slot } : a.do === 'go' || a.do === 'hold' ? (a.go === undefined ? { type: a.do } : { type: a.do, worth: [a.go, a.hold] }) : { type: a.do, id: a.id, target: a.target }; };
  const day = (how) => (run) => { who = how === 'casual' || how === 'learner' ? how : 'careful'; return R.phase(run) === 'duel' ? fight(how, run) : between(run); };
  function chaotic(run) { who = 'learner'; const ph = R.phase(run); if (ph === 'duel') { const D = run.duel, x = U.rng(U.hash(run.seed + '/' + D.seq + '/' + D.turn + '/' + D.left)); if (D.choosing) return { type: x() < 0.5 ? 'go' : 'hold' }; const c = x.pick(R.moves(run)); return { type: 'place', r: c.r, c: c.c }; } return between(run); }
  function apply(run, a) {
    switch (a.type) {
      case 'start': return R.startFight(run); case 'excuse': return R.excuse(run); case 'place': return R.place(run, a.r, a.c, a.slot); case 'go': return R.go(run); case 'hold': return R.hold(run); case 'gadget': return R.gadget(run, a.id, a.target); case 'pocket': return R.usePocket(run, a.id, a.target); case 'finish': { const f = R.finishPage(run); return (f && f.events) || []; }
      case 'walk': return R.walk(run, a.id); case 'take': return R.take(run, a.id, { out: a.out }); case 'pass': return R.pass(run); case 'tape': return R.tapeUp(run, a.a, a.b); case 'event': return a.op === 'leave' ? R.event.leave(run) : R.event.choose(run, a.i, a.extra);
      case 'stall': return a.op === 'buy' ? R.stall.buy(run, a.slot, { out: a.out }) : a.op === 'upgrade' ? R.stall.upgrade(run, a.id) : a.op === 'shake' ? R.stall.shake(run) : R.stall.leave(run);
      case 'study': return a.op === 'rest' ? R.study.rest(run) : a.op === 'learn' ? R.study.learn(run, a.trinket ? { trinket: a.trinket } : { mark: a.mark }) : R.study.leave(run); default: return [];
    }
  }
  R.bots = { careful: day('careful'), human: day('human'), casual: day('casual'), learner: day('learner'), hasty: day('hasty'), miser: day('miser'), chaotic, apply, worth, between, BOOK, style: null };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

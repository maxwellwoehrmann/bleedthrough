/* TIC TAC GO — what you bring to school (one strange thing, one rule) and what is in your pockets (works once, then it is gone).
   Their words stand here, next to what they do, and R.WORDS gets them from here. Numbers in braces come from `n`: {hearts:heart} is "1 heart" or "6 hearts" (words.js).

   A KIT is data for run.js plus, if it does something in a fight, the same hooks a knickknack has (trinkets.js): run.js puts it on the shelf under the id 'kit_<id>'. It takes no slot, and nobody can confiscate it.
     name text flavor     with: how the report card says it, "with a live frog"     short: where there is room for 18 letters     how: how you get it (in so many words, the star is the rule)
     hearts candy slots pockets tape marks  what the day begins with (tuning.js where it is not said)
     heal rest price uses excuses         healing times this · false: no sleep in Study Hall · Eddie takes so much more · every gadget has so many more uses · Mom gets you out of so many fights a period
     start(run, give, luck)               the first thing in the morning; give(id, grade), luck = a die of its own        afterWin(S, node)  bossDown(S, luck)
     now(run)                             where it stands right now, for the bag: sentences, the most important one first. What it has to count for that lies in run.mem: did (tick), gave and hits (fight.js, owed: what it has added to your GO!'s)
     star                                 the gold star it hangs on (R.FEATS, R.LADDER below). The backpack is there from the start

   CONTRABAND: `when` 'duel' or 'any' (also on the map), 'auto' works by itself. aim(S) lists the targets ([{}]: it needs none), use(S, target) does it, shout is what stands there in brush letters.
   Whatever lasts longer than the moment it is used lies on the shelf as 'pocket_<id>' and has hooks as above. What it has to remember lies in S.D.mem under its own name; armed(D, run): it is still at work.                 */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}), W = (R.WORDS = R.WORDS || {}); W.put = W.put || ((s) => s);
  const at = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, near = (S, c) => S.G.near[c.i].map((i) => S.D.cells[i]), their = (S) => S.D.cells.filter((c) => c.m === 'O'), beat = (run, id) => (run.way || []).some((q) => q.foe === id && q.end === 'won');
  const full = (run) => W.put('{n} of {all} slots full.', { n: R.used(run), all: run.slots });
  /* every third turn: the third, the sixth ... */
  const now = (S, n) => S.D.turn % n === 0, NTH = { 3: 'third', 4: 'fourth', 5: 'fifth' };
  const FROG = 2, SIGNED = 6, BROTHER = 5, SNEEZE = 3, INCH = 2, TALL = 10, GOO = 4;
  /* what has really happened is counted, not what somebody only imagines */
  const tick = (S, n, key) => { if (!S.sim && n) S.run.mem[key || 'did'] = (S.run.mem[key || 'did'] || 0) + n; };
  const say = (s, v) => W.put(s, v), did = (run) => run.mem.did || 0, gave = (run) => (run.mem.gave ? [say('So far it has added {n} damage.', { n: BT.util.fmt(run.mem.gave) })] : []);
  /* who begins with fewer hearts than everybody else: so many fewer */
  const fewer = (n) => R.TUNING.hearts.start - n, PEN = fewer(5), SHARED = fewer(10), NOTED = fewer(6), SMALL = fewer(10);

  R.KITS = {
    backpack: {
      name: 'Your Backpack', with: 'your backpack', text: 'One knickknack, out of three.', flavor: 'Nothing special about it. The zipper almost works.',
      styles: [], start(run) { run.desk.push({ kind: 'pick', of: 'trinket', ids: null, pass: R.TUNING.pay.pass, why: 'kit' }); },
      now(run) { const id = run.mem.packed, t = id && R.TRINKETS[id]; return !t ? [] : [say(run.trinkets.includes(id) ? 'It had this in it: {name}. Now at grade {g}.' : 'It had this in it: {name}. Long gone.', { name: t.name, g: R.GRADES[R.grade(run, id)] })]; },
    },
    grandpa: {
      name: "Grandpa's Fountain Pen", short: "Grandpa's Pen", with: "Grandpa's fountain pen", text: 'Every GO! fully soaks the squares of your lines, but you have only {hearts:heart}.', flavor: 'It has never run dry. He says that like a warning.', how: 'Fully soak 30 squares in one day. Grandpa will hear about it.',
      styles: ['soak'], hearts: PEN, n: { hearts: PEN }, soaks(S, t, c) { const top = R.TUNING.soakMax; if (c.soak < top) tick(S, 1); return top; },
      now: (run) => [did(run) ? say('{n:square} fully soaked with it so far.', { n: did(run) }) : 'It has not soaked anything yet.'],
    },
    /* it sits on a square, nobody else writes there, and every turn it hops to one next to it. An O is no place to sit */
    frog: {
      name: 'A Live Frog', with: 'a live frog', text: 'It hops around. GO! with a line through it: PRESS \u00d7{x}. They never write where it sits.', flavor: 'You set it free from Biology. It has not said thank you.', how: 'One GO! that goes off a second time by itself. It hops, too.',
      styles: ['cross', 'thief'], n: { x: FROG }, xpress: (S, t, x) => (x.lines.some((l) => l.i.includes(S.D.mem.frog)) ? FROG : 1), shuns: (S, t, c) => c.i === S.D.mem.frog,
      now: (run) => [run.mem.hits ? say('It has doubled {n} of your hits.', { n: run.mem.hits }) : 'No line has gone through it yet.'].concat(gave(run)),
      page(S) { const L = S.open('X'); S.D.mem.frog = L.length ? S.rng.pick(L).i : null; S.emit({ t: 'frog', at: S.D.mem.frog }); },
      turn(S) { const D = S.D, f = D.mem.frog; if (f === null || f === undefined || D.turn < 2) return; const L = near(S, D.cells[f]).filter((c) => c.m !== 'O' && !c.shut); if (!L.length) return; D.mem.frog = S.rng.pick(L).i; S.emit({ t: 'frog', at: D.mem.frog, from: f }); },
    },
    cast: {
      name: 'A Broken Arm', with: 'a broken arm', text: 'Everybody you beat signs it: {ink} more INK for every line, but no sleeping in Study Hall.', flavor: 'You told everyone it was a shark. It was a beanbag.', how: 'One GO! that hits for 500,000. Something will break.',
      styles: ['cross'], rest: false, n: { ink: SIGNED }, lineInk: (S) => SIGNED * (S.run.mem.cast || 0), afterWin(S) { S.run.mem.cast = (S.run.mem.cast || 0) + 1; },
      now(run) { const n = run.mem.cast || 0; return [n ? say('{n:signature}: +{ink} INK for every line.', { n, ink: n * SIGNED }) : 'Nobody has signed it yet.'].concat(gave(run)); },
    },
    /* he likes it best where you have just been */
    brother: {
      name: 'Your Little Brother', short: 'Little Brother', with: 'your little brother', text: 'Every {every} turn he writes an X next to yours, but after every fight he eats {eats} candy.', flavor: 'Mom had no sitter. Do not let go of his hood.', how: 'Beat a boss without losing a heart. He was watching.',
      styles: ['stamp'], n: { every: NTH[BROTHER], eats: 1 },
      turn(S, t) { if (!now(S, BROTHER)) return; const X = S.D.cells.filter((c) => c.m === 'X').sort((a, b) => b.at - a.at), L = X.map((c) => near(S, c).filter(free)).find((q) => q.length) || S.open('X'); if (!L.length) return; const c = S.rng.pick(L); if (S.put(c, 'x', t.id, { by: 'brother' })) { tick(S, 1); S.pop(t.id, 'me too', at(c)); } },
      afterWin(S) { const n = Math.min(1, S.run.candy); tick(S, n, 'ate'); S.candy(-n, 'brother'); },
      now: (run) => [did(run) || run.mem.ate ? say('He has written {n:X} and eaten {c} candy.', { n: did(run), c: run.mem.ate || 0 }) : 'He has not done anything yet. He says.'],
    },
    toolbox: {
      name: "Dad's Toolbox", with: "Dad's toolbox", text: 'Two gadgets, and every gadget works one more time in every fight, but only {slots} slots.', flavor: 'He thinks it is in the garage. He thinks the garage is locked.', how: 'Use 25 gadgets in one day.',
      styles: [], slots: 4, uses: 1, n: { slots: 4 }, start(run, give, luck) { luck.shuffle(R.pool('common').concat(R.pool('uncommon')).filter((id) => R.TRINKETS[id].kind === 'gadget' && !(R.TRINKETS[id].first > 3) && !run.shut.includes(id))).slice(0, 2).forEach((id) => give(id, 0)); },
      now: (run) => [say('Gadgets used today: {n}.', { n: run.stats.gadgets || 0 }), full(run)],
    },
    halloween: {
      name: 'Halloween Leftovers', short: 'Halloween Candy', with: 'Halloween leftovers', text: '{candy} candy, and every line has 1 INK more for each one you carry, but everything costs {more} more.', flavor: 'It is April.', how: 'Have 60 candy at once.',
      styles: ['sweet'], candy: 28, price: 2, n: { candy: 28, more: 2 }, lineInk: (S) => S.run.candy,
      now: (run) => [run.candy ? say('{n} candy: +{n} INK for every line.', { n: run.candy }) : 'No candy, no INK.'].concat(gave(run)),
    },
    cold: {
      name: 'A Cold', with: 'a cold', text: 'Every {every} turn you sneeze an O off the page, but whatever heals you heals you half.', flavor: 'Everybody gave you their seat. And the seats around it.', how: 'Write on 25 red pencils in one day. Nobody knows where they have been.',
      styles: ['thief', 'sore'], heal: 0.5, n: { every: NTH[SNEEZE] }, turn(S, t) { if (!now(S, SNEEZE)) return; const L = their(S); if (!L.length) return; const c = S.rng.pick(L); S.pop(t.id, 'achoo', at(c)); tick(S, S.rub([c], t.id)); },
      now: (run) => [did(run) ? say('{n:O} sneezed off the page so far.', { n: did(run) }) : 'You have not sneezed on anything yet.'],
    },
    /* as many as the page is wide, or it would be worth something on the first floor and nothing on the last */
    twin: {
      name: 'Your Twin', with: 'your twin', text: 'In the first turn of a fight you write an X for every row of the page, but you share {hearts:heart}.', flavor: 'One of you is supposed to be at the dentist.', how: 'Beat Ida and Ada. One of them says hello to one of you.',
      styles: ['stamp', 'quick'], hearts: SHARED, n: { hearts: SHARED }, dealt(S, t, hand) { if (S.D.turn !== 1) return; S.pop(t.id); while (hand.length < S.D.size.rows) { hand.push('x'); tick(S, 1); } },
      now: (run) => [did(run) ? say('Your twin has given you {n:X} so far.', { n: did(run) }) : 'Your twin has not turned up yet.'],
    },
    shoebox: {
      name: 'A Shoebox. Something Is in It', short: 'A Shoebox', with: 'a shoebox', text: 'A rare knickknack at grade {grade}. After every boss it turns into another one and keeps its grade. Never for sale.', flavor: 'It has air holes. You did not make them.', how: 'Beat Principal Payne. Something will follow you home.',
      styles: [], n: { grade: 'A' },
      /* everybody sees what is in there, from the first morning on (run.box.id): it lies on the desk once, and after that it is a knickknack like any other that happens to sit in a box */
      start(run, give, luck) { const id = R.shoebox(run, luck); give(id, 2); run.box = { id }; run.desk.push({ kind: 'box', id }); },
      bossDown(S, luck) { const run = S.run, old = run.box && run.box.id; if (!old || !run.trinkets.includes(old)) return; const id = R.shoebox(run, luck), g = Math.max(2, R.grade(run, old)); R.swapIn(run, old, id, g); run.box = { id }; S.emit({ t: 'trinket', id: old, got: 'gone', box: true }); S.emit({ t: 'trinket', id, got: 'new', grade: g, box: true }); return { kind: 'box', id, was: old }; },
      now(run) { const b = run.box; return !b || !run.trinkets.includes(b.id) ? ['There is nothing in it any more.'] : [say('In it right now: {name}.', R.TRINKETS[b.id])]; },
    },
    nothing: {
      name: 'Nothing. You Forgot It Is a School Day', short: 'Nothing', with: 'nothing at all', text: '{slots} slots instead of {usual}, but no candy and no knickknack.', flavor: 'Pajamas. The ones with the ducks.', how: 'Carry seven knickknacks at once. Something has to stay at home.',
      styles: [], candy: 0, slots: 6, n: { slots: 6, usual: 5 }, now: (run) => [full(run)],
    },
    note: {
      name: 'A Note from Mom', with: 'a note from Mom', text: 'Once a period, walk past a Class or Detention and get paid all the same, but you have only {hearts:heart}.', flavor: 'It is signed "My Mom."', how: 'Win three Detentions in one day. Somebody will call Mom.',
      styles: [], hearts: NOTED, excuses: 1, n: { hearts: NOTED },
      now: (run) => [run.excuses > 0 ? 'Still good for one fight this period.' : 'Used up for this period.'].concat(run.mem.excused ? [say('It has got you out of {n:fight}.', { n: run.mem.excused })] : []),
    },
    /* the hearts you have, not the ones you could have: whoever gets hurt shrinks again, until somebody puts a plaster on it */
    spurt: {
      name: 'A Growth Spurt', short: 'Growth Spurt', with: 'a growth spurt', text: 'You begin with {hearts:heart}. Every fight you win: {inch} more for good. Every {tall} hearts: +1 PRESS.', flavor: 'New pants on Monday. Shorts by Friday.', how: 'Have 40 hearts at once. Mom will run out of door.',
      styles: ['sore'], hearts: SMALL, n: { hearts: SMALL, inch: INCH, tall: TALL }, press: (S) => Math.floor(S.run.hearts / TALL), afterWin(S) { tick(S, INCH); R.grow(S, INCH, 'kit_spurt'); },
      now(run) { const p = Math.floor(run.hearts / TALL); return [say('+{p} PRESS now, +{q} at {h} hearts.', { p, q: p + 1, h: (p + 1) * TALL })].concat(did(run) ? [say('You have grown {n:heart} so far.', { n: did(run) })] : [], gave(run)); },
    },
    /* what is left of The Corruption (basement.js). It is as catching as it was down there, only that now it is on your side. Mostly */
    goo: {
      name: 'Goo on Your Shoe', short: 'Goo on Your Shoe', with: 'goo on your shoe', text: 'Every {every} turn an O next to one of your X\'s turns into an X. But every page begins with one more O.', flavor: 'You have tried a stick. You no longer have the stick.', how: 'Get to the bottom of all this. All the way down.',
      styles: ['thief', 'stamp'], n: { every: NTH[GOO] }, page(S) { S.lead(1); },
      turn(S, t) { if (!now(S, GOO)) return; const L = their(S).filter((c) => near(S, c).some((q) => q.m === 'X')); if (!L.length) return; const c = S.rng.pick(L); S.pop(t.id, 'squelch', at(c)); tick(S, S.flip([c], 'X', t.id)); },
      now: (run) => [did(run) ? say(did(run) > 1 ? "It has turned {n:O} into X's so far." : 'It has turned {n:O} into an X so far.', { n: did(run) }) : 'It has not turned anything yet.'],
    },
  };

  /* What each of them hangs on, and nothing else gets it: no day gives one away for being over. The easy stars come first and the hard ones last, and the stronger a thing is, the further down it stands
     (`bun tools/gift.js --kits all --stars` measures both). Whoever adds one says in `how` what the star says */
  R.LADDER = [['grandpa', 'soaked'], ['note', 'detention3'], ['twin', 'double'], ['nothing', 'collector'], ['frog', 'chain4'], ['halloween', 'rich'], ['toolbox', 'handy'], ['brother', 'spotless'], ['cold', 'rattler'], ['shoebox', 'graduate'], ['spurt', 'tall'], ['cast', 'heavy'], ['goo', 'unclogged']];
  R.LADDER.forEach(([id, star]) => { R.KITS[id].star = star; });

  /* ============================================================ contraband */
  /* the red pencils do not matter any more */
  const calm = (S) => { if (!S.D.plan.length) return; S.D.plan = []; S.emit({ t: 'plan', plan: [] }); };
  const splash = (S, c) => [c].concat(near(S, c)), marked = (q, c) => (q.row !== undefined ? c.r === q.row : c.c === q.col);
  const HEAL = 7, STINK = 3, GLOW = 40;
  R.CONTRABAND = {
    juiceBox: {
      name: 'Juice Box', text: '{hearts:heart} back.', flavor: 'Emergency sugar. Break glass. It is cardboard.', shout: 'SLURP',
      styles: ['sore'], when: 'any', n: { hearts: HEAL }, aim: (S) => (S.run.hearts < S.run.heartsMax ? [{}] : []), use(S) { R.heal(S, HEAL, 'juiceBox'); },
    },
    /* they are out of the room: this turn and the two after it. Whatever they were about to do has to wait as well */
    stinkBomb: {
      name: 'Stink Bomb', text: 'They write nothing for three turns.', flavor: 'Smells like a locker in June. It is from a locker, in June.', shout: 'WHO DID THAT',
      styles: ['hold', 'thief'], when: 'duel', aim: (S) => ((S.D.mem.stinkBomb || 0) > S.D.turn ? [] : [{}]), use(S) { const D = S.D; D.mem.stinkBomb = D.turn + STINK - 1; D.away = D.turn; D.takes = 0; calm(S); if (D.omen) { D.omen = Object.assign({}, D.omen, { in: D.omen.in + STINK }); S.emit(Object.assign({ t: 'omen', again: true }, D.omen)); } },
      armed: (D) => D.mem.stinkBomb >= D.turn, turn(S) { if (S.D.mem.stinkBomb >= S.D.turn) S.D.away = S.D.turn; }, fewer: (S) => (S.D.mem.stinkBomb >= S.D.turn ? -99 : 0),
    },
    whiteOut: {
      name: 'White-Out', text: 'Paint over every O on the page.', flavor: 'For when you were never wrong.', shout: 'WHAT O?',
      styles: ['thief'], when: 'duel', aim: (S) => (their(S).length ? [{}] : []), use(S) { S.rub(their(S), 'whiteOut'); },
    },
    energyDrink: {
      name: 'Energy Drink', text: "Write two more X's this turn.", flavor: "It is one of Chip's. He has counted them.", shout: 'I CAN HEAR BLUE',
      styles: ['stamp', 'hold'], when: 'duel', aim: (S) => (S.open('X').length ? [{}] : []), use(S) { S.more(['x', 'x'], 'energyDrink'); },
    },
    waterBalloon: {
      name: 'Water Balloon', text: 'Throw it at a square. It soaks that one and every square next to it.', flavor: 'It has been in your back pocket. You sat down twice.', shout: 'SPLAT',
      styles: ['soak'], when: 'duel', target: 'cell', aim: (S) => S.D.cells.filter((c) => splash(S, c).some((q) => !S.drenched(q))).map(at), use(S, q) { S.soak(splash(S, S.at(q)), 1, 'waterBalloon'); },
    },
    /* an O takes off, an X lands */
    paperPlane: {
      name: 'Paper Plane', text: "Fly one of their O's to a free square, and it lands as an X.", flavor: 'It was a test. It got a D. It flies like an A.', shout: 'CLEARED FOR TAKEOFF',
      styles: ['thief', 'stamp'], when: 'duel', target: 'o>cell', aim(S) { const to = S.open('X').map(at); return their(S).flatMap((c) => to.map((q) => ({ from: at(c), to: q }))); },
      use(S, q) { const to = S.at(q.to); S.move([{ from: S.at(q.from), to }], 'paperPlane'); S.flip([to], 'X', 'paperPlane'); },
    },
    /* a band across the page. It is drawn again every turn, because other people draw there as well */
    highlighter: {
      name: 'Highlighter', text: "Mark a row or column: in this fight X's in it have {ink} more INK.", flavor: 'If everything is highlighted, nothing is. This is not everything.', shout: 'THIS WILL BE ON THE TEST',
      styles: ['long', 'cross'], when: 'duel', target: 'line', n: { ink: GLOW }, armed: (D) => !!D.mem.highlighter, ink: (S, t, c) => (S.D.mem.highlighter && marked(S.D.mem.highlighter, c) ? GLOW : 0),
      aim(S) { const { rows, cols } = S.D.size, out = []; if (!S.D.mem.highlighter) { for (let row = 0; row < rows; row++) out.push({ row }); for (let col = 0; col < cols; col++) out.push({ col }); } return out; },
      show(S) { const q = S.D.mem.highlighter, L = S.D.signs; if (q && !L.some((s) => s.by === 'highlighter')) S.signs(L.concat(Object.assign({ kind: 'band', text: '+' + GLOW, tone: 'good', by: 'highlighter' }, q))); },
      use(S, q) { S.D.mem.highlighter = q.row !== undefined ? { row: q.row } : { col: q.col }; this.show(S); }, turn(S) { this.show(S); },
    },
    /* the X's stay where they are for one more: a link of a chain like any other */
    popRocks: {
      name: 'Popping Candy', text: 'Your next GO! goes off twice.', flavor: 'Hold it to your ear. It is arguing.', shout: 'IT IS NOT DONE',
      styles: ['quick', 'soak'], when: 'duel', aim: (S) => (S.D.mem.popRocks ? [] : [{}]), use(S) { S.D.mem.popRocks = 1; }, armed: (D) => !!D.mem.popRocks,
      stays: (S, t, c, x) => !x.k && !!S.D.mem.popRocks, cleared(S, t, x) { if (!x.k && S.D.mem.popRocks) S.pop(t.id, 'pop'); }, went(S) { S.D.mem.popRocks = 0; },
    },
    /* nobody thinks any more, and hardly anybody notices when he could win */
    loadedDie: {
      name: 'Loaded Die', text: 'For the rest of the fight they throw it to see where they write.', flavor: 'It has six sides. All of them are six.', shout: 'SIX',
      styles: ['thief', 'hold'], when: 'duel', aim: (S) => (S.D.mem.loadedDie ? [] : [{}]), use(S) { const f = S.D.foe; S.D.mem.loadedDie = 1; f.wit = -9; f.sees = 0.4 * (f.sees === undefined ? R.TUNING.sees : f.sees); calm(S); }, armed: (D) => !!D.mem.loadedDie,
    },
    /* nobody uses it: at zero hearts it is simply there */
    doctorsNote: {
      name: "Fake Doctor's Note", text: 'At zero hearts it is simply there, and you stay in school with {left:heart}.', flavor: 'Diagnosis: Tuesday.', shout: 'EXCUSED',
      styles: ['sore'], when: 'auto', n: { left: 5 }, aim: () => [], use() {}, armed: (D, run) => run.pockets.includes('doctorsNote'),
      dying(S) { if (!S.run.pockets.includes('doctorsNote')) return false; R.unpocket(S.run, 'doctorsNote'); if (!S.sim) S.run.stats.pockets++; S.emit({ t: 'pocket', id: 'doctorsNote', used: true }); R.heal(S, 5, 'doctorsNote', true); return true; },
    },
  };

  /* one place for the words, and everybody who looks for them in R.WORDS finds the same */
  const words = (table, key) => { const out = (W[key] = {}); Object.keys(table).forEach((id) => { const { name, text, flavor, short, with: w, how, shout, n } = table[id]; out[id] = { name, text, flavor, short, with: w, how, shout, n }; }); R.worded(table, key); };
  words(R.KITS, 'kits'); Object.keys(R.KITS).forEach((id, i) => { const k = R.KITS[id]; k.order = i; k.how = k.how || null; k.short = k.short || k.name; });
  words(R.CONTRABAND, 'contraband'); Object.keys(R.CONTRABAND).forEach((id) => { const q = R.CONTRABAND[id]; q.target = q.target || 'none'; q.shout = q.shout || ''; });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

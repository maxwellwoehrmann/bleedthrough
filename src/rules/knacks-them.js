/* TIC TAC GO — knickknacks: their O's, hearts, candy, and what belongs to no style. How one is written: the head of trinkets.js.
     thief   there is one thing to want: their O's. Rubbed out, punched away, blown up, between your X's, written with the wrong pencil, or not at all because they are too dizzy. Chalk Dust lives on every one that leaves
     sore    three O's hit you, and now it is your turn. A red pencil you leave open is a price, not a mistake: Band-Aid, Whoopee Cushion, Ribbon and Nurse's Note pay some of it back, each in its own way
     sweet   candy: lying on the page (Loose Change), under your pillow (Tooth Fairy), and good for something in a fight (Piggy Bank keeps it, Vending Key spends it)
   What one of them has to remember lies under its own name: S.D.mem for a fight, S.run.mem for the day. */
(function (BT) {
  'use strict';
  const R = BT.Rules, { up } = R.values4, common = R.knack('common'), uncommon = R.knack('uncommon'), rare = R.knack('rare'), s = R.many;
  const at = (c) => ({ r: c.r, c: c.c }), isO = (c) => !!c && c.m === 'O', theirs = (S) => S.D.cells.filter(isO), near = (S, c) => S.G.near[c.i].map((i) => S.D.cells[i]), fight = (run) => (run && run.duel && !run.duel.over ? run.duel : null), WORD = ['no', 'one', 'two', 'three', 'four', 'five'];      // a digit on a card is a number that changes with the grade

  /* ============================================================ THIEF */
  common({ id: 'eraser', name: 'Pink Eraser', styles: ['thief'], target: 'o', values: { uses: up(1, 2, 3, 3), wide: up(0, 0, 0, 1) }, text: (v) => `${R.often(v.uses)}: rub out an O${v.wide ? ' and every O next to it' : ''}.`, flavor: 'It mostly smears. Mostly is enough.',
    aim: (S) => theirs(S).map(at), use(S, t, q) { const c = S.at(q); S.rub([c].concat(t.v.wide ? near(S, c).filter(isO) : []), t.id); } });

  /* You write on the red pencil, and it snaps at their nose. Only what your own hand writes (stopped): an extra X takes the red pencil away as well, but nobody has asked it for a number. Nothing to roll for if they are too dizzy anyway.
     If it says no it says so on the square, so that one knows it has been asked. In a look into the future it always says no (the dice of a look, fight.js): so the button promises nothing, and nobody can read the answer off it */
  common({ id: 'cootieCatcher', name: 'Cootie Catcher', styles: ['thief'], values: { p: up(35, 45, 55, 70) }, text: (v) => `Write on a red pencil: ${v.p}% chance they are too dizzy to write an O.`, flavor: 'Pick a color. Pick a number. Lose a turn.',
    stopped(S, t, c) { if (S.D.over || S.D.away === S.D.turn) return; if (S.rng() * 100 >= t.v.p) { S.pop(t.id, 'nope', at(c)); return; } S.pop(t.id, 'gotcha'); S.emit({ t: 'feat', id: t.id, cells: [at(c)] }); S.spin(t.id); } });

  /* how much this O is in your way: what they could still make of it, and what of yours it stops */
  const sting = (S, c) => S.G.thru[c.i].reduce((n, l) => { let x = 0, o = 0; for (const j of l) if (j !== c.i) { const m = S.D.cells[j].m; if (m === 'X') x++; else if (m === 'O') o++; } return n + (o && !x ? 3 * o : x && !o ? 2 * x : 0); }, 0);
  /* O's next to these squares, the worst one first. It happens before anything is counted: what blows up is INK already in this GO! */
  const beside = (S, on) => S.D.cells.filter((c) => isO(c) && !on.has(c.i) && S.G.near[c.i].some((i) => on.has(i))).map((c) => [sting(S, c), c]).sort((a, b) => b[0] - a[0]).map((q) => q[1]);
  uncommon({ id: 'firecracker', name: 'Firecracker', styles: ['thief', 'quick'], values: { n: up(1, 2, 99, 99), ink: up(25, 35, 50, 60), far: up(0, 0, 0, 1) }, flavor: 'Confiscated twice. The second time it went off in the drawer.',
    text: (v) => (v.far ? `Every GO! blows up O's at your lit lines. One sets off the next: +${v.ink} INK each.` : `Every GO! blows up ${v.n > 9 ? "all O's" : v.n < 2 ? 'an O' : v.n + " O's"} next to your lit lines: +${v.ink} INK${v.n < 2 ? '' : ' each'}.`),
    going(S, t, x) { const on = new Set(x.lines.flatMap((l) => l.i)); let L = beside(S, on).slice(0, t.v.n), all = L; while (t.v.far && L.length) { all.forEach((c) => on.add(c.i)); const hot = new Set(L.map((c) => c.i)); L = beside(S, hot).filter((c) => !on.has(c.i)); all = all.concat(L); } if (!all.length) return; S.pop(t.id, 'bang'); x.bang = Object.assign({}, x.bang, { [t.id]: S.rub(all, t.id) }); },
    moreInk: (S, t, x) => ((x.bang || {})[t.id] || 0) * t.v.ink });

  /* It knows every O by its number and looks who is missing, whoever took it. n: gone since the last GO!, on: still there */
  const gone = (D) => { const q = D.mem.chalkDust; return q ? q.n + q.on.filter((id) => !D.cells.some((c) => isO(c) && c.id === id)).length : 0; };
  const dust = (S, n) => { S.D.mem.chalkDust = { n, on: theirs(S).map((c) => c.id) }; }, had = (S) => (S.D.mem.chalkDust || { n: 0 }).n, look = (S, t) => { const was = had(S), n = gone(S.D); dust(S, n); if (n > was) S.pop(t.id, '+' + n * t.v.n); };
  uncommon({ id: 'chalkDust', name: 'Chalk Dust', styles: ['thief', 'quick'], order: -2, values: { n: up(1, 2, 3, 4) }, text: (v) => `Every O that leaves the page: +${v.n} PRESS for your next GO!`, flavor: 'Clap the erasers. Watch them panic.', tag: (run, v) => (fight(run) && gone(run.duel) ? '+' + gone(run.duel) * v.n : null),
    /* the three that have hit you leave as well, and that is some comfort. Only a page that is turned takes its O's along for nothing */
    page(S) { dust(S, had(S)); }, turn: look, his: look, used: look, bitten: look,
    /* what this GO! has used is used up. What goes with its stroke is for the next one */
    press(S, t, x) { if (x.k) return 0; x.dust = theirs(S).map((c) => c.id); return gone(S.D) * t.v.n; }, cleared(S, t, x) { if (!x.k) S.D.mem.chalkDust = { n: 0, on: x.dust || [] }; look(S, t); } });

  /* It counts all day, and whoever had it before you has used half of it. When the next one is an X they miss their own chance: nothing can hit you, and he writes where it would have hurt */
  const due = (run, v) => Math.max(1, v.n - (run.mem.trickPencil === undefined ? v.n >> 1 : run.mem.trickPencil)), trick = (S, t) => due(S.run, t.v) < 2;
  uncommon({ id: 'trickPencil', name: 'Trick Pencil', styles: ['thief', 'hold'], order: -3, values: { n: up(7, 5, 4, 3) }, text: (v) => `Every ${v.n === 3 ? '3rd' : v.n + 'th'} O they write is an X.`, flavor: 'It only knows the one letter.', tag: (run, v) => (due(run, v) < 2 ? 'NOW' : due(run, v)),
    his(S, t, c) { if (!isO(c)) return; const now = trick(S, t); S.run.mem.trickPencil = now ? 0 : t.v.n - due(S.run, t.v) + 1; if (!now) return; S.pop(t.id, 'oops', at(c)); S.flip([c], 'X', t.id); },
    shuns: (S, t, c) => trick(S, t) && S.wins(c) });

  /* past a row of O's: is there an X of yours at its end? */
  const WAYS = [[0, 1], [1, 0], [1, 1], [1, -1]], past = (S, c, a, b, n) => { let q = c; for (let k = 0; k < n && isO(q); k++) q = S.at({ r: q.r + a, c: q.c + b }); return !!q && q.m === 'X' && !((R.MARKS[q.k] || {}).dud); };
  rare({ id: 'loveLetter', name: 'Love Letter', styles: ['thief', 'long'], values: { ink: up(10, 40, 55, 90), all: up(0, 0, 1, 1) }, text: (v) => (v.all ? `All O's between two X's count as X's with ${v.ink} INK.` : `An O between two X's counts as an X${v.ink > 10 ? ` with ${v.ink} INK` : ''}.`), flavor: 'XOXO. Nobody signed it.',
    counts(S, t, c) { if (!isO(c)) return false; const n = t.v.all ? 9 : 1; if (!WAYS.some(([a, b]) => past(S, c, a, b, n) && past(S, c, -a, -b, n))) return false; return true; },
    ink: (S, t, c) => (isO(c) ? t.v.ink : 0), lit(S, t, lines) { const c = lines.flatMap((l) => l.i).map((i) => S.D.cells[i]).find(isO); if (c) S.pop(t.id, 'xoxo', at(c)); } });

  /* would it finish a line of theirs over there? Nobody pushes like that */
  const helps = (S, from, to) => { const a = from.m, b = to.m; from.m = null; to.m = null; const out = S.wins(to); from.m = a; to.m = b; return out; };
  uncommon({ id: 'boxingGlove', name: 'Boxing Glove', styles: ['thief'], target: 'o>cell', values: { uses: up(2, 3, 2, 3), far: up(0, 0, 1, 1) }, text: (v) => `${R.often(v.uses)}: ${v.far ? 'punch an O off the page, and every O in its way' : 'push an O one square. An O it bumps into is gone'}.`, flavor: 'It was in a box that said OPEN ME. Somebody did.',
    aim(S, t) { const out = []; for (const o of theirs(S)) for (const q of near(S, o)) if (t.v.far || (q.m !== 'X' && !q.shut && !helps(S, o, q))) out.push({ from: at(o), to: at(q) }); return out; },
    use(S, t, q) { const o = S.at(q.from), to = S.at(q.to); S.pop(t.id, 'pow', at(o)); if (!t.v.far) { S.rub([to], t.id); S.move([{ from: o, to }], t.id); return; } const L = []; for (let c = o; c; c = S.at({ r: c.r + q.to.r - q.from.r, c: c.c + q.to.c - q.from.c })) if (isO(c)) L.push(c); S.rub(L, t.id); } });

  /* ============================================================ SORE */
  /* from the middle outwards. They stand there before your turn begins: three of them are lit at once */
  rare({ id: 'bandaid', name: 'Dinosaur Band-Aid', styles: ['sore', 'stamp'], values: { n: up(1, 2, 3, 3), wet: up(0, 0, 0, 1) }, text: (v) => `When three O's hit you, ${v.n < 2 ? 'an extra X grows' : `${v.n} extra X's grow`} where they stood${v.wet ? ', and the squares soak' : ''}.`, flavor: 'The dinosaur has seen worse.',
    bitten(S, t, x) { const L = x.lines[0].i.map((i) => S.D.cells[i]), m = L.length >> 1; S.pop(t.id, 'all better'); if (t.v.wet) S.soak(L, 1, t.id); L.slice().sort((a, b) => Math.abs(L.indexOf(a) - m) - Math.abs(L.indexOf(b) - m)).slice(0, t.v.n).forEach((c) => S.put(c, 'x', t.id)); } });
  common({ id: 'whoopee', name: 'Whoopee Cushion', styles: ['sore'], values: { p: up(15, 22, 30, 40) }, text: (v) => `When three O's hit you, they lose ${v.p}% of their health.`, flavor: 'Classic. Undefeated.',
    bitten(S, t) { S.pop(t.id, 'pffft'); S.hit(S.D.foe.hpMax * t.v.p / 100, 0, t.id); } });
  uncommon({ id: 'ribbon', name: 'Participation Ribbon', styles: ['sore'], values: { x: up(2, 2.5, 3, 4), all: up(0, 0, 0, 1) }, text: (v) => `After three O's hit you: PRESS ×${v.x} for ${v.all ? 'the rest of the fight.' : 'your next GO!'}`, flavor: 'Everyone gets one. You have a drawer.',
    tag: (run, v) => (fight(run) && run.duel.mem.ribbon ? '×' + v.x : null), bitten(S, t) { S.D.mem.ribbon = 1; S.pop(t.id, '×' + t.v.x); }, xpress: (S, t, x) => (S.D.mem.ribbon && (!x.k || t.v.all) ? t.v.x : 1), went(S, t) { if (!t.v.all) S.D.mem.ribbon = 0; } });
  rare({ id: 'lastStraw', name: 'The Last Straw', styles: ['sore'], values: { n: up(7, 8, 9, 10), x: up(2.5, 3, 4, 5) }, text: (v) => `With ${v.n} hearts or fewer: PRESS ×${v.x}.`, flavor: 'Chewed flat at both ends.',
    tag: (run, v) => (run.hearts <= v.n ? '×' + v.x : null), xpress: (S, t) => (S.run.hearts <= t.v.n ? t.v.x : 1) });
  /* Half, and never all of it: with a Band-Aid beside it nobody could touch you any more. owed: hearts that wait for your next GO!. The blow that ends the fight counts as well */
  const note = (D) => D.mem.nurseNote || { used: 0, owed: 0 }, nurse = (S, t) => { const q = note(S.D); if (!q.owed) return; S.D.mem.nurseNote = { used: q.used, owed: 0 }; S.pop(t.id, 'so brave'); R.heal(S, q.owed, t.id); };
  common({ id: 'nurseNote', name: "Nurse's Note", styles: ['sore'], values: { n: up(1, 2, 3, 99) }, text: (v) => `${v.n > 9 ? 'When' : R.often(v.n) + ', when'} three O's hit you: your next GO! heals half of it.`, flavor: 'It says you were very brave. It says that about everyone.',
    tag(run, v) { const D = fight(run), q = D && note(D); return !D ? null : q.owed ? '+' + q.owed : v.n < 10 ? Math.max(0, v.n - q.used) : null; }, wounded(S, t, q) { const o = note(S.D); if (q.src === 'line' && o.used < t.v.n) S.D.mem.nurseNote = { used: o.used + 1, owed: o.owed + Math.ceil(q.n / 2) }; }, went: nurse, fightWon: nurse });

  /* ============================================================ SWEET */
  /* The coins that lie on the page: { kind: 'cells', by } in D.signs. What they have drawn there stays where it is. Whoever writes on one has it. They do not look for coins, but now and then they are lucky */
  const coins = (S, t, L) => { const D = S.D, had = D.signs.find((q) => q.by === t.id), C = L.map((i) => at(D.cells[i])); D.mem.looseChange = L; if (JSON.stringify(had ? had.cells : []) !== JSON.stringify(C)) S.signs(D.signs.filter((q) => q !== had).concat(C.length ? { kind: 'cells', cells: C, tone: 'good', icon: 'coin', by: t.id } : [])); };
  const picks = (S, t, c) => { const L = S.D.mem.looseChange || []; if (!L.includes(c.i)) return false; coins(S, t, L.filter((i) => i !== c.i)); return true; };
  common({ id: 'looseChange', name: 'Loose Change', styles: ['sweet'], values: { n: up(1, 2, 3, 5), pay: up(3, 3, 3, 3) }, text: (v) => `${v.n < 2 ? 'A coin lies' : v.n + ' coins lie'} on the page. Write on ${v.n < 2 ? 'it' : 'one'}: ${WORD[v.pay]} candy.`, flavor: "Found in the couch of the teachers' lounge.",
    page(S) { S.D.mem.looseChange = null; }, turn(S, t) { coins(S, t, S.D.mem.looseChange || S.rng.shuffle(S.open('X').map((c) => c.i)).slice(0, t.v.n)); },
    wrote(S, t, c) { if (!picks(S, t, c)) return; S.pop(t.id, 'cling', at(c)); S.candy(t.v.pay, t.id); }, his(S, t, c) { if (isO(c)) picks(S, t, c); } });
  /* so much for every time, not for every heart: hearts go by the dozen, and that would be a second wage */
  common({ id: 'toothFairy', name: 'Tooth Fairy', styles: ['sweet', 'sore'], values: { n: up(2, 3, 4, 6) }, text: (v) => `When three O's hit you: ${v.n} candy.`, flavor: 'She never asks how it happened.', bitten(S, t) { S.candy(t.v.n, t.id); } });
  rare({ id: 'piggyBank', name: 'Piggy Bank', styles: ['sweet'], first: 4, values: { per: up(4, 3, 2, 1) }, text: (v) => `+1 PRESS for every ${v.per} candy in your pocket.`, flavor: 'It looks at you when you buy things.', tag: (run, v) => (run.candy >= v.per ? '+' + Math.floor(run.candy / v.per) : null), press: (S, t) => Math.floor(S.run.candy / t.v.per) });
  /* a special mark nobody has chosen. The later in the day, the stranger, like everything Eddie sells */
  const surprise = (S) => { const K = R.TUNING.markWeights, w = K[Math.min(S.run.period, K.length) - 1], kinds = ['common', 'uncommon', 'rare'], all = Object.keys(R.MARKS).filter((k) => !R.MARKS[k].dud && kinds.includes(R.MARKS[k].rarity)); let x = S.rng() * 100, i = 0; while (i < 2 && (x -= w[i]) >= 0) i++; const L = all.filter((k) => R.MARKS[k].rarity === kinds[i]); return S.rng.pick(L.length ? L : all) || 'x'; };
  rare({ id: 'vendingKey', name: 'Vending Key', styles: ['sweet', 'stamp'], first: 4, values: { uses: up(1, 2, 3, 1), pay: up(2, 2, 2, 2), turn: up(0, 0, 0, 1) }, text: (v) => `${v.turn ? 'Once a turn' : R.often(v.uses)}: pay ${WORD[v.pay]} candy, and write a surprise mark as well.`, flavor: 'B4 has been stuck since spring. Today it falls.',
    turn(S, t) { if (t.v.turn) S.D.charges.vendingKey = Math.max(1, S.D.charges.vendingKey || 0); }, aim: (S, t) => (S.run.candy >= t.v.pay && S.open('X').length > S.D.left ? [{}] : []), use(S, t) { S.candy(-t.v.pay, t.id); S.more([surprise(S)], t.id); } });

  /* ============================================================ AND WHAT GOES WITH EVERYTHING */
  common({ id: 'sharpener', name: 'Pencil Sharpener', styles: [], values: { n: up(6, 12, 20, 30) }, text: (v) => `Every X: +${v.n} INK.`, flavor: 'The shavings are the best part.', ink: (S, t) => t.v.n });
  /* for whoever fills his pencil case: with one special mark it is half a sharpener, with eight of them four. It counts what is in the case, not what lies on the page, so one that breaks for good is missed here as well. A whole GO! counts what was in there when it began: the button has promised that */
  const special = (run) => run.marks.filter((k) => k !== 'x').length;
  uncommon({ id: 'crayonBox', name: 'Crayon Box', styles: [], first: 4, values: { n: up(3, 5, 8, 12) }, text: (v) => `Every X: +${v.n} INK for every special mark in your pencil case.`, flavor: 'Somebody chewed the green one. It tasted green.',
    tag: (run, v) => (special(run) ? '+' + special(run) * v.n : null), going(S) { S.D.mem.crayonBox = special(S.run); }, ink: (S, t) => (S.blowing ? S.D.mem.crayonBox : special(S.run)) * t.v.n });
  common({ id: 'apple', name: 'Apple for the Teacher', styles: [], values: { n: up(2, 3, 4, 5) }, text: (v) => `Win a fight: ${s(v.n, 'heart')} back.`, flavor: 'She never eats it.', fightWon(S, t) { R.heal(S, t.v.n, t.id); } });

  R.EASY.push('eraser', 'cootieCatcher', 'firecracker', 'whoopee', 'looseChange', 'sharpener', 'apple');
  /* the four files with knickknacks have all pushed theirs now: whoever asks tuning.js for the easy ones gets the same list */
  if (R.TUNING && R.TUNING.easy) R.TUNING.easy.knacks = R.EASY;
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* BLEEDTHROUGH: one fight, square by square: lines, ink and press, chain reactions, stain, every knickknack, every trick, what is promised before a tap and what happens after it.
     bun tests/fight.js [word]
   Whoever changes the fight changes these tests. The numbers printed on a card are read from the card (V below), so retuning one breaks nothing.
   The picture that is compared with the page lives in replay.js, random pages in fuzz.js. */
'use strict';
const { R, BT, SLOW, section, t, later, done, eq, ok, show, every, clone } = require('./kit.js'), U = BT.util, B = R.Board, T = R.TUNING;
/* This file counts single lines, one at a time, so here they go off by themselves, as they did before there was a stroke. The stroke has a file of its own: stroke.js */
const HEART = T.hold; T.hold = null;
const { Shadow } = require('./replay.js'), { seat } = require('./steps.js');

const { page, calm, O, board, at, count, get, all, has, wet, thisTurn } = require('./page.js');
/* place an X, return the first score */
const hit = (run, r, c) => get(R.place(run, r, c), 'score');
const lines = (rows, who, opts) => B.findLines(page({}, ...rows).duel, who || 'X', opts).map((l) => l.dir + l.len).sort();

/* ============================================================ */
section('Lines');
t('three in a row, every direction', () => {
  eq(lines(['XXX', '...', '...']), ['h3']); eq(lines(['X..', 'X..', 'X..']), ['v3']);
  eq(lines(['X..', '.X.', '..X']), ['d3']); eq(lines(['..X', '.X.', 'X..']), ['a3']);
  eq(lines(['XX.', 'X..', '...']), []); eq(lines(['OOO', 'XX.', '...'], 'O'), ['h3']);
});
t('a longer run is one line, not several', () => {
  eq(lines(['XXXX', '....', '....', '....']), ['h4']);
  eq(lines(['XXXXX', '.....', '.....', '.....', '.....']), ['h5']);
  eq(lines(['XXX', 'XXX', 'XXX']).length, 8);
});
t('short diagonals count on bigger pages', () => eq(lines(['.X..', '..X.', '...X', '....']), ['d3']));
t('holes are skipped and add no length', () => {
  eq(lines(['X#XX', '....', '....', '....']), ['h3']); eq(lines(['X#X.', '....', '....', '....']), []);
  eq(lines(['X...', '.#..', '..X.', '....']), []); eq(lines(['X...', '.#..', '..X.', '...X']), ['d3']);
  eq(lines(['X#X#X', '.....', '.....', '.....', '.....']), ['h3']);
});
t('an O or a blank breaks a line', () => { eq(lines(['XXOX', '....', '....', '....']), []); eq(lines(['XX.X', '....', '....', '....']), []); });
t('the margin joins in', () => {
  const run = page({}, 'XX.', '...', '...');
  B.setMark(at(run, 0, -1), 'X', { id: 99 });
  eq(B.findLines(run.duel, 'X').map((l) => l.len), [3]);
});
t('skipping one or two gaps', () => {
  eq(lines(['XX.X', '....', '....', '....'], 'X', { skip: 1 }), ['h3']);
  eq(lines(['X.X.X', '.....', '.....', '.....', '.....'], 'X', { skip: 1 }), []);
  eq(lines(['X.X.X', '.....', '.....', '.....', '.....'], 'X', { skip: 2 }), ['h3']);
  eq(lines(['XXOX', '....', '....', '....'], 'X', { skip: 1 }), []);
  eq(lines(['XXOX', '....', '....', '....'], 'X', { skip: 1, skipO: true }), ['h3']);
});
t('blobs score once, and never as a copy of a straight line', () => {
  eq(lines(['XX..', 'XX..', 'X...', '....'], 'X', { blob: 5 }), ['blob3', 'v3'], 'its size never counts for the press');
  eq(lines(['XXXXX', '.....', '.....', '.....', '.....'], 'X', { blob: 5 }), ['h5']);
});
t('marks that have already scored need company', () => {
  const run = page({}, 'XX.', '...', '...');
  at(run, 0, 0).root = true; at(run, 0, 1).root = true;
  R.place(run, 0, 2); calm(run);
  eq(board(run)[0], 'XX.'); eq(B.findLines(run.duel, 'X').length, 0);
});

section('Ink, press, combo, chain, streak');
t('the first line of the day is worth 30', () => { const s = hit(page({ hp: 100 }, 'XX.', '...', '...'), 0, 2); eq([s.ink, s.press, s.damage, s.hp], [30, 1, 30, 70]); });
t('lengths 4 to 7', () => {
  const n = (row) => { const w = row.length, blank = Array.from({ length: w - 1 }, () => '.'.repeat(w)); return hit(page({}, row, ...blank), 0, w - 1); };
  eq([n('XXX.'), n('XXXX.'), n('XXXXX.'), n('XXXXXX.')].map((s) => [s.ink, s.press]), [[40, 3], [50, 6], [60, 10], [70, 15]]);
});
t('stain is worth 5 ink a level', () => {
  const run = page({}, 'XX.', '...', '...'); at(run, 0, 0).stain = 3; at(run, 0, 2).stain = 1;
  eq(hit(run, 0, 2).ink, 50);
});
t('two lines: the shared square counts twice and press doubles', () => {
  const s = hit(page({}, '.XX', 'X..', 'X..'), 0, 0); eq([s.lines.length, s.ink, s.press, s.damage], [2, 60, 4, 240]);
});
t('three lines: press triples', () => { const s = hit(page({}, '.....', '.XX..', '.X.X.', '..XX.', '.....'), 2, 2); eq([s.lines.length, s.ink, s.press, s.damage], [3, 90, 9, 810]); });
t('a chain step adds 1 press per link, before the combo', () => {
  const S = R.step(page({}, 'XXX', 'XXX', '...')), ls = B.findLines(S.D, 'X');
  const sum = R.replay(S.count({ step: 3, lines: ls, cells: ls.flatMap((l) => l.cells) }));
  eq([ls.length, sum.press], [2, (1 + 1 + 2) * 2]);
});
t('a chain reaction plays out step by step', () => {
  const run = wet(page({}, 'XX..', '....', '....', '....'), [0, 0, 2], [0, 1, 2], [0, 2, 2]), ev = R.place(run, 0, 2), s = all(ev, 'score');
  ok(s.length > 1); s.forEach((e, i) => { eq([e.step, e.damage], [i + 1, e.ink * e.press]); if (i) ok(e.press > s[i - 1].press && e.ink > s[i - 1].ink, 'each worth more'); });
  eq(run.stats.longestChain, s.length);
});
t('streak: +2 press for each scoring turn after the first, gone after a quiet one', () => {
  const run = page({}, 'XX..', '....', 'XX..', '....'), press = [];
  press.push(hit(run, 0, 2).press); calm(run);
  press.push(hit(run, 2, 2).press); calm(run);
  R.place(run, 3, 3); calm(run);
  eq(press, [1, 3]); eq(run.duel.streak, 0);
});
t('damage kills, and overkill is measured in full health bars', () => {
  const run = page({ hp: 10 }, 'XX.', '...', '...'), ev = R.place(run, 0, 2);
  eq(run.duel.over, 'win'); eq(get(ev, 'win').overkill, 2); ok(!has(ev, 'turn'), 'no new turn after a win');
  eq(R.finishPage(run).rewards.filter((r) => r.src === 'overkill'), [], 'nobody pays for it');
});

section('Stain');
t('scored squares soak two layers and shine, O lines wash it off', () => {
  const run = page({ foe: [O(2, 2)] }, 'XX.', '...', 'OO.'); at(run, 2, 0).stain = 4;
  const ev = R.place(run, 0, 2);
  eq([0, 1, 2].map((c) => at(run, 0, c).stain), [2, 2, 2]); eq(at(run, 2, 0).stain, 0);
  eq(get(ev, 'hit').hearts, 1); eq(board(run), ['...', '...', '...']);
});
t('stain stops at 9', () => { const run = page({}, 'XX.', '...', '...'); at(run, 0, 0).stain = 9; R.place(run, 0, 2); eq(at(run, 0, 0).stain, 9); });
t('the ink stays on its page: the next one has a blot and nothing else', () => {
  const run = R.newRun({ seed: 3 }); run.desk = []; seat(run, 'gym', { kind: 'class' }); R.startPage(run); B.inner(run.duel).forEach((c) => { c.stain = 9; }); run.duel.over = 'win'; run.duel.foe.hp = 0; R.finishPage(run); run.desk = [];
  seat(run, 'math', { kind: 'class' }); R.startPage(run); eq(run.carry, []); eq(B.inner(run.duel).reduce((n, c) => n + c.stain, 0), T.blot.n * T.blot.stain);
});

section('Bleedthrough');
t('every third level of stain bleeds a fresh X through', () => {
  for (const [was, want] of [[0, 0], [1, 1], [2, 1], [3, 0], [4, 1], [5, 1], [6, 0], [7, 1], [8, 1], [9, 0]]) {      // two layers a blow: a dry square never comes straight back
    const run = wet(page({}, ...['XX.', '...', '...']), [0, 0, was]), ev = R.place(run, 0, 2), xs = all(ev, 'mark', (e) => e.src === 'bleed');
    eq(xs.map((e) => [e.r, e.c]), want ? [[0, 0]] : [], 'from ' + was); eq([count(run, 'X'), run.stats.bled], [want, want]);
  }
});
t('three primed squares in a row are a chain reaction, and the paper runs out', () => {
  const run = wet(page({}, 'XX.', '...', '...'), [0, 0, 2], [0, 1, 2], [0, 2, 2]), s = all(R.place(run, 0, 2), 'score');
  eq(s.map((e) => [e.step, e.ink, e.press]), [[1, 60, 1], [2, 90, 2], [3, 135, 3], [4, 165, 4]], T.soak + ' deep, then ' + T.flood + ' deep'); eq([0, 1, 2].map((c) => at(run, 0, c).stain), [9, 9, 9]); eq(count(run, 'X'), 0);
});
t('the preview and the board can say which squares give an X back', () => {
  const run = wet(page({}, 'XX.', '...', '...'), [0, 0, 2], [0, 1, 3], [0, 2, 8], [2, 2, 9], [1, 1, 5]); at(run, 1, 1).hole = true;
  eq(R.preview(run, 0, 2).bleeds, [{ r: 0, c: 0 }, { r: 0, c: 2 }]); eq(R.preview(run, 2, 0).bleeds, []);
  eq([[0, 0], [0, 1], [0, 2], [2, 2], [1, 1], [9, 9]].map(([r, c]) => R.primed(run, r, c)), [true, false, true, false, false, false]);
});
t('a square in two lines soaks twice', () => { const run = page({}, '.XX', 'X..', 'X..'); R.place(run, 0, 0); eq([at(run, 0, 0).stain, at(run, 0, 0).m, at(run, 0, 1).stain, at(run, 2, 0).stain], [4, 'X', 2, 2], 'and so the corner comes back'); });
t('a page without ink from the one before has a blot: four squares, three in a row, one short of bleeding', () => {
  for (let seed = 1; seed <= 150; seed++) for (const period of [1, 3]) {
    const run = R.newRun({ seed }); run.desk = []; run.period = period; seat(run, 'math'); R.startPage(run);
    const spots = B.inner(run.duel).filter((c) => c.stain); eq([spots.length, spots.every((c) => c.stain === T.blot.stain)], [T.blot.n, true], 'seed ' + seed); eq((T.blot.stain + 1) % T.bleedEvery, 0);
    ok(spots.some((a) => [[0, 1], [1, 0]].some(([dr, dc]) => [1, 2].every((k) => spots.some((b) => b.r === a.r + dr * k && b.c === a.c + dc * k)))), 'three in a row, seed ' + seed);
  }
});
t('they cover the darkest ink before you sit down: a primed line is never simply handed over', () => {
  let free = 0; const N = 200;
  for (let seed = 1; seed <= N; seed++) { const run = R.newRun({ seed }); run.desk = []; run.period = 2; run.carry = [[1, 0, 5], [1, 1, 5], [1, 2, 5]]; seat(run, 'math'); R.startPage(run); if ([0, 1, 2].every((c) => at(run, 1, c).m !== 'O')) free++; }
  ok(free < N * 0.05, free + ' of ' + N);
});

section('Rattled');
t('an X that takes a pencilled square rattles the foe, even if it scores on the way through', () => {
  const run = page({ foe: [O(0, 2)] }, 'XX..', '....', '....', '....'), ev = R.place(run, 0, 2); ok(has(ev, 'score') && has(ev, 'rattled')); eq([run.stats.rattles, count(run, 'O')], [1, 1], 'it still gets to write, somewhere worse');
});
t('a rattled foe does not stumble onto the square where you would score next, if there is another', () => {
  for (let seed = 1; seed <= 60; seed++) { const run = page({ seed, foe: [O(3, 3)] }, 'XX..', '....', '....', '....'); R.place(run, 3, 3); eq(at(run, 0, 2).m, null, 'seed ' + seed); }
});
t('a boss that has just stood up drops everything it had pencilled', () => {
  const run = page({ boss: true, hp: 100, foe: [O(2, 2), O(3, 3)] }, 'XX..', '....', '....', '....'); [0, 1, 2].forEach((c) => { at(run, 0, c).stain = 9; });
  const ev = thisTurn(R.place(run, 0, 2)); ok(has(ev, 'phase')); eq(all(ev, 'rattled').map((e) => [e.r, e.c, e.to, e.reeling]), [[2, 2, null, true], [3, 3, null, true]]); eq([count(run, 'O'), run.stats.rattles], [0, 0], 'not your doing, so it does not count as rattling');
  calm(run, [O(2, 2)]); R.place(run, 1, 1); eq(count(run, 'O'), 1, 'only for that one turn');
});
t('a line has to cross the page: the margin alone is not one', () => {
  const run = page({ trinkets: ['compass'], grades: { compass: 3 } }, ...['....', '....', '....', '....']); [0, 1, 2].forEach((c) => B.setMark(at(run, -1, c), 'X', { id: 400 + c })); eq(R.pending(run), []);
  B.setMark(at(run, 0, 1), 'X', { id: 410 }); eq(hit(run, 1, 1).lines.map((l) => l.dir + l.len), ['v3']);
});

section('Losing hearts');
t('a line of theirs bites, 1 more for each extra line and for every O after the third', () => {
  const run = page({ foe: [O(0, 0)] }, '.OO', 'O.X', 'O.X'); run.duel.foe.bite = 2;
  const ev = R.place(run, 1, 1); eq(get(ev, 'foeLine').damage, 3); eq(run.hearts, 7);
  const four = page({ foe: [O(0, 3)], bite: 3 }, 'OOO.', '....', '....', '....'); R.place(four, 2, 2); eq(four.hearts, 10 - 4);
});
t('out of hearts is expelled', () => {
  const run = page({ hearts: 1, foe: [O(0, 2)] }, 'OO.', '...', '...'), ev = R.place(run, 2, 2);
  ok(has(ev, 'loss')); eq([run.duel.over, run.candy], ['loss', 10], 'with all your candy in your pocket'); R.finishPage(run); eq([run.over, R.phase(run), run.death.src], ['over', 'over', 'line']);
});
t('after the bell every turn costs more than the last', () => {
  const run = page({ subject: 'gym' }, '....', '....', '....', '....'); run.duel.bell = 2; const seen = [], left = [];
  [[0, 0], [1, 2], [2, 1], [3, 3], [0, 3]].forEach(([r, c]) => { const ev = thisTurn(R.place(run, r, c)); left.push(run.duel.bell); seen.push((get(ev, 'hit', (e) => e.src === 'bell') || { hearts: 0 }).hearts); calm(run); });
  eq(seen, [0, 0, 1, 2, 3]);
});
t('a full page is crumpled: marks go, stain stays, and it costs hearts', () => {
  const run = page({}, 'XOX', 'XOO', 'OX.'); at(run, 0, 0).stain = 2;
  const ev = R.place(run, 2, 2); ok(has(ev, 'crumple')); eq([count(run, 'X'), at(run, 0, 0).stain, run.hearts], [0, 2, 10 - T.pay.crumple]);
});
section('The foe');
t('RATTLED: take the square it wanted and the O lands somewhere else', () => {
  const run = page({ foe: [O(1, 1)] }, '...', '...', '...'), ev = thisTurn(R.place(run, 1, 1)), r = get(ev, 'rattled');
  eq([r.r, r.c], [1, 1]); ok(r.to && at(run, r.to.r, r.to.c).m === 'O'); eq(count(run, 'O'), 1);
});
t('a fumbled O never completes a line', () => {
  for (let seed = 1; seed < 60; seed++) { const run = page({ seed, foe: [O(2, 2)] }, 'OO.', '...', '...'); R.place(run, 2, 2); eq(run.hearts, 10); }
});
t('one hit cannot carry a boss past a phase; the next one can', () => {
  const run = page({ boss: true, hp: 100 }, 'XX..', 'XX..', '....', '....'); run.duel.foe.hpMax = 100;
  at(run, 0, 0).stain = 9;
  const ev = R.place(run, 0, 2); eq(get(ev, 'score').hp, 50); ok(has(ev, 'phase', (e) => e.n === 2)); ok(run.duel.foe.enraged); calm(run);
  const S = R.step(run); S.strike(60, 'ctrlV'); S.checkFoe(); eq(run.duel.over, 'win');
});
t('specials wind up in the open: telegraph, one turn to answer, then fire', () => {
  const run = page({ subject: 'myth', boss: true, seed: 11 }); const seen = [];
  for (let i = 0; i < 7 && !run.duel.over; i++) {
    run.duel.plan.places = []; const m = R.moves(run)[0], ev = R.place(run, m.r, m.c);
    seen.push(...all(ev, 'special').map((e) => e.stage + run.duel.turn));
  }
  ok(/^telegraph(\d+),(fire|fizzle)/.test(seen.join()), show(seen));
  eq(+seen[1].match(/\d+/)[0] - +seen[0].match(/\d+/)[0], 2);
});

/* ============================================================ every trinket */
section('Trinkets');
const TR = {};
const press = (o, r, c, ...rows) => hit(page(o, ...rows), r, c);
const H3 = ['XX.', '...', '...'], blank4 = ['....', '....', '....', '....'];
/* the number printed for a grade, so retuning a card does not break its test */
const V = (id, key, g) => R.TRINKETS[id].values[key].v[g || 0];
const own = (id, g) => ({ trinkets: [id], grades: { [id]: g || 0 } });
/* what taking their square brings all by itself */
const STEAL = R.moveAt ? R.moveAt('steal', 1).ink : 0;
const winNow = (o) => { const run = page(Object.assign({ hp: 1 }, o), 'XX.', '...', '...'); R.place(run, 0, 2); return { run, f: R.finishPage(run) }; };
TR.highlighter = () => { eq(press(Object.assign({ highlight: { row: 0, col: 2 } }, own('highlighter', 1)), 0, 2, ...H3).press, V('highlighter', 'x', 1)); eq(press(Object.assign({ highlight: { row: 1, col: 1 } }, own('highlighter', 1)), 0, 2, ...H3).press, 1); };
/* ---------- thief, show, sweet, sore. What needs a stroke or an eraser runs with the heart of the game switched on ---------- */
const stroked = (fn) => () => { T.hold = HEART; try { fn(); } finally { T.hold = null; } };
const both = (...list) => ({ trinkets: list.map((q) => q[0]), grades: Object.fromEntries(list) });
/* a line of theirs: the third O is pencilled at the end of the first row */
const bite = (o, more) => { const run = page(Object.assign({ foe: [O(0, 2)] }, o, more), 'OO..', '....', '....', '....'), ev = R.place(run, 3, 3); return { run, ev: thisTurn(ev), all: ev }; };
TR.chalkDust = () => {
  const run = page(both(['chalkDust', 0], ['eraser', 0], ['mastersBrush', 0]), 'XX..', '....', 'O..O', 'X...'); R.gadget(run, 'eraser', { r: 2, c: 0 }); R.gadget(run, 'mastersBrush', { r: 2, c: 3 }); eq(hit(run, 0, 2).press, 1 + 2 * V('chalkDust', 'press'), 'rubbed out and painted over'); eq(run.duel.mem.chalk, 0, 'and then it has settled');
  const old = page(both(['chalkDust', 3], ['eraser', 0]), 'XX..', '....', 'O...', '....'); R.gadget(old, 'eraser', { r: 2, c: 0 }); R.place(old, 0, 2); eq(old.duel.mem.chalk, V('chalkDust', 'press', 3), 'not at A+');
};
TR.firecracker = () => [0, 3].forEach((g) => { const run = page(own('firecracker', g), 'XX..', 'O.OO', '....', 'O...'); R.place(run, 0, 2); eq(count(run, 'O'), g ? 1 : 3); });
TR.eraser = () => {
  const run = page(Object.assign({ foe: [O(3, 3)] }, own('eraser')), 'O...', '....', '....', '....'); eq(R.targets(run, 'eraser'), [{ r: 0, c: 0 }]); R.gadget(run, 'eraser', { r: 0, c: 0 }); eq([count(run, 'O'), run.duel.charges.eraser], [0, 0]); eq(R.gadget(run, 'eraser', { r: 0, c: 0 }), []); R.place(run, 3, 3); eq(run.duel.charges.eraser, V('eraser', 'uses'), 'a square stolen');
  const big = page(own('eraser', 3), 'OO..', '.O..', '...O', '....'); R.gadget(big, 'eraser', { r: 0, c: 0 }); eq(count(big, 'O'), 1);
};
TR.studyGuide = () => { eq(hit(page(own('studyGuide'), 'XX.', '...', 'O..'), 0, 2).press, V('studyGuide', 'x')); eq(hit(page(own('studyGuide'), 'XX.', '...', 'O.O'), 0, 2).press, 1, 'two are too many'); };
TR.detentionSlip = () => {
  const run = page(Object.assign({ foe: [O(3, 3), O(3, 0)] }, own('detentionSlip', 2)), 'O.O.', '....', '....', '....'); run.mem.slips = V('detentionSlip', 'nth', 2) - 1; const ev = thisTurn(R.place(run, 3, 3)); eq(get(ev, 'destroy').cells.length, 2); eq(get(ev, 'intent').places, []); eq(count(run, 'O'), 0); eq([run.mem.slips, run.duel.mem.bare], [0, 1]);
  const one = page(Object.assign({ foe: [O(3, 3)] }, own('detentionSlip')), 'O.O.', '....', '....', '....'); R.place(one, 3, 3); eq([one.mem.slips, R.tag(one, 'detentionSlip')], [1, '1/' + V('detentionSlip', 'nth')]); ok(count(one, 'O') >= 2);
};
TR.redPen = () => {
  const run = page(both(['redPen', 0], ['principalsPhone', 0], ['sash', 0]), 'O.O.', '.O..', '....', '....'); run.mem.redPen = V('redPen', 'nth') - 2; const ev = R.gadget(run, 'principalsPhone', {}); eq([R.gradesRaised(run), run.mem.redPen], [1, 1]); ok(has(ev, 'trinket', (e) => e.got === 'better'));
  const next = page(both(['redPen', 3], ['sash', 0])); eq(next.mem.redNext, 'sash'); ok(R.text(next, 'redPen').includes(R.TRINKETS.sash.name));
};
TR.principalsPhone = () => {
  const run = page(own('principalsPhone'), 'O.O', '.O.', '...'); R.gadget(run, 'principalsPhone', {}); eq([count(run, 'O'), run.duel.charges.principalsPhone], [0, 0]);
  const two = page(Object.assign({ foe: [O(2, 2)] }, own('principalsPhone', 3)), 'O..', '...', '...'); two.duel.foe.os = 2; R.gadget(two, 'principalsPhone', {}); eq([two.duel.plan.places.length, two.duel.foe.os], [0, 1]); ok(!has(thisTurn(R.place(two, 0, 0)), 'mark', (e) => e.who === 'O'));
};
TR.flask = stroked(() => {
  const run = page(Object.assign({ foe: [O(3, 3)] }, own('flask')), 'XX.O', 'O...', '....', 'O...'); R.place(run, 0, 2); const w = R.stroke(run, []).ways.find((q) => q.to.c === 3), ev = R.strike(run, [w.id]); eq(get(ev, 'flip').cells.map((c) => [c.r, c.c]), [[1, 0]]); ok(has(ev, 'destroy', (e) => e.src === 'strike'), 'the one under the pen is only gone');
  const b = page(Object.assign({ foe: [O(3, 3)] }, own('flask', 1)), 'XX.O', 'O...', '....', 'O...'); R.place(b, 0, 2); const f = get(R.strike(b, [R.stroke(b, []).ways.find((q) => q.to.c === 3).id]), 'flip'); eq(f.cells.length, 2, 'the one under it as well');
});
TR.mastersBrush = () => { const run = page(own('mastersBrush'), 'XXO', '...', '...'); R.gadget(run, 'mastersBrush', { r: 0, c: 2 }); eq(R.pending(run).length, 1); const wetter = page(own('mastersBrush', 3), 'X.O', '...', '...'); R.gadget(wetter, 'mastersBrush', { r: 0, c: 2 }); eq(at(wetter, 0, 2).stain, 1); };

TR.magnet = () => { const run = page(own('magnet'), 'X...', '....', '....', '....'), id = at(run, 0, 0).id; eq(R.targets(run, 'magnet').length, 3); const ev = R.gadget(run, 'magnet', { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }); eq(at(run, 1, 1).id, id); eq(get(ev, 'move').moves[0].to, { r: 1, c: 1 }); eq(R.targets(page(own('magnet', 3), 'X...', '....', '....', '....'), 'magnet').length, 15); };
TR.seatingChart = () => {
  const run = page(Object.assign({ foe: [O(3, 3)] }, own('seatingChart')), 'X...', '....', '....', '....'), ev = R.gadget(run, 'seatingChart', { from: { r: 3, c: 3 }, to: { r: 1, c: 1 } }); eq(get(ev, 'intent').places.map((p) => [p.r, p.c]), [[1, 1]]); const turn = R.place(run, 1, 1); ok(has(turn, 'rattled'), 'a theft'); ok(!at(run, 3, 3).m || at(run, 3, 3).m === 'O');
  const again = page(own('seatingChart', 3)); again.duel.charges.seatingChart = 0; R.place(again, 0, 0); eq(again.duel.charges.seatingChart, 1);
};
TR.mathQuiz = stroked(() => {
  const run = page(Object.assign({ foe: [O(3, 3), O(3, 0)] }, both(['mathQuiz', 3], ['magnet', 0])), 'XX..', '....', '...X', '....'); R.place(run, 0, 2); ok(run.duel.eraser); const ev = R.gadget(run, 'magnet', { from: { r: 2, c: 3 }, to: { r: 1, c: 3 } }); ok(has(ev, 'eraser', (e) => !e.cells.length)); eq([run.duel.eraser, run.duel.plan.places.length, run.duel.mem.quiz], [null, 1, V('mathQuiz', 'press', 3)]);
  eq(R.loaded(run).press, 3 + V('mathQuiz', 'press', 3), 'four long, with the X the pen leaves'); const later = R.hold(run); ok(!has(later, 'rub')); ok(run.duel.eraser, 'back the next turn');
});
TR.reportCard = () => { const run = page(both(['reportCard', 1], ['eraser', 1], ['candycane', 0]), 'XX..', '....', 'O..O', '....'); [0, 3].forEach((c) => R.gadget(run, 'eraser', { r: 2, c })); eq(run.mem.reportCard, 2 * V('reportCard', 'ink', 1)); eq(hit(run, 0, 2).ink, 30 + 3 * 2 * V('reportCard', 'ink', 1)); };
TR.mathTest = () => { const run = page(both(['mathTest', 1], ['eraser', 0]), 'XX..', '....', 'O...', '....'); eq(R.preview(run, 0, 2).press, 1); R.gadget(run, 'eraser', { r: 2, c: 0 }); eq(hit(run, 0, 2).press, V('mathTest', 'x', 1)); eq(hit(page(own('mathTest', 1), 'XX.', '...', '...'), 0, 2).press, 1, 'no gadget, no test'); };
TR.photocopier = () => {
  const run = page(both(['photocopier', 0], ['eraser', 1]), '....', '....', 'O.OO', '....'); [0, 2].forEach((c) => R.gadget(run, 'eraser', { r: 2, c })); eq(run.duel.charges.eraser, V('eraser', 'uses', 1) - 1);
  const pocket = page(Object.assign({ pockets: ['waterBalloon'] }, own('photocopier', 3))); R.usePocket(pocket, 'waterBalloon', { r: 0, c: 0 }); eq(pocket.pockets, ['waterBalloon']); R.usePocket(pocket, 'waterBalloon', { r: 0, c: 0 }); eq(pocket.pockets, []);
};
TR.ctrlV = stroked(() => {
  const run = page(Object.assign({ foe: [O(3, 3)] }, own('ctrlV', 1)), 'XXX.', '....', '....', '....'); eq(R.targets(run, 'ctrlV'), []); R.strike(run); const n = count(run, 'X'), ev = R.gadget(run, 'ctrlV', {}); eq(n, 0); eq(count(run, 'X'), 4, 'the three, and the one the pen left'); eq(R.loaded(run).n, 1, 'loaded again'); eq(at(run, 0, 0).star, 'ctrlV'); eq(run.duel.charges.ctrlV, 0); ok(!has(ev, 'score'));
});
TR.mysteryMeat = () => { const run = page(own('mysteryMeat', 2)); eq(run.duel.ghosts.length, V('mysteryMeat', 'n', 2)); run.duel.ghosts.forEach((id) => eq([R.count(run, id), R.grade(run, id), run.duel.charges[id] > 0, R.TRINKETS[id].kind], [1, V('mysteryMeat', 'grade', 2), true, 'gadget'])); eq(run.trinkets, ['mysteryMeat']); };
TR.skeletonKey = () => { eq(page({ trinkets: ['skeletonKey', 'eraser'] }).duel.charges.eraser, V('eraser', 'uses') + 1); eq(R.cost(page(both(['skeletonKey', 3], ['bicorneHat', 0])), 'bicorneHat'), Math.ceil(V('bicorneHat', 'candy') / 2)); };

TR.apple = stroked(() => {
  const run = page(own('apple', 3), 'XXX.', '....', 'O..O', '....'), S = R.step(run), x = at(run, 0, 0); ok(S.fire('rubbed', x)); eq([run.candy, count(run, 'O')], [10 - V('apple', 'candy', 3), 1]); S.fire('rubbed', x); eq([run.candy, count(run, 'O')], [10 - V('apple', 'candy', 3), 0], 'paid once'); const poor = page(Object.assign({ candy: 1 }, own('apple'))); ok(!R.step(poor).fire('rubbed', at(poor, 0, 0)));
});
TR.looseChange = () => {
  for (let seed = 1; seed < 30; seed++) { const run = page(Object.assign({ seed }, own('looseChange'))), [a, b] = run.duel.mem.coins; eq(Math.abs(a.r - b.r) * Math.abs(a.c - b.c), 2); }
  const run = page(own('looseChange', 1), 'XX..', '.X..', '.X..', '....'); run.duel.mem.coins = [{ r: 0, c: 2 }, { r: 1, c: 1 }]; R.place(run, 0, 2); eq([run.candy, run.duel.mem.coins], [10 + V('looseChange', 'candy', 1), null]);
};
TR.candyWrapper = () => { const run = page(own('candyWrapper'), 'XX..', '....', '....', '....'); for (let i = 0; i < 7; i++) R.gadget(run, 'candyWrapper', {}); eq([run.candy, run.duel.mem.sugar], [7, 3 * V('candyWrapper', 'press')], 'three and no more'); eq(hit(run, 0, 2).press, 1 + 3 * V('candyWrapper', 'press')); eq(run.duel.mem.sugar, 0); };
TR.allowance = () => {
  const run = page(own('allowance', 1), 'XX..', '....', '....', '....'), pay = V('allowance', 'candy', 1); run.duel.mem.chores = [{ id: 'slant', done: false }]; R.place(run, 0, 2); eq(run.candy, 10); ok(/Slant/.test(R.text(run, 'allowance')));
  const two = page(own('allowance', 1), 'X...', '.X..', '....', '....'); two.duel.mem.chores = [{ id: 'slant', done: false }]; R.place(two, 2, 2); eq([two.candy, R.tag(two, 'allowance')], [10 + pay, '1/1']); eq(page(own('allowance', 3)).duel.mem.chores.length, 2);
};
TR.lunchMoney = () => { const run = page(both(['lunchMoney', 0], ['principalsPhone', 0]), 'OO.O', '..O.', 'O.O.', '....'); R.gadget(run, 'principalsPhone', {}); eq(run.candy, 10 + V('lunchMoney', 'max'), 'six gone, four paid'); const best = page(both(['lunchMoney', 3], ['eraser', 0]), 'OO..', '....', '....', '....'); R.gadget(best, 'eraser', { r: 0, c: 0 }); eq(best.candy, 13); };
TR.candycane = () => {
  const run = page(own('candycane', 3), ...H3); R.gadget(run, 'candycane', {}); const s = hit(run, 0, 2); eq([s.ink, run.candy], [30 + V('candycane', 'ink', 3), 9]); eq([at(run, 0, 2).kind, at(run, 0, 2).m], ['candy', 'X'], 'stays once');
  const two = page(own('candycane')); R.gadget(two, 'candycane', {}); R.gadget(two, 'candycane', {}); eq([two.duel.charges.candycane, two.duel.armed, two.candy], [1, {}, 10], 'put away again'); R.gadget(two, 'candycane', {}); two.candy = 0; R.place(two, 0, 0); ok(at(two, 0, 0).kind !== 'candy', 'nothing to pay with');
};
TR.vendingKey = () => { const run = page(own('vendingKey')); ok(has(R.gadget(run, 'vendingKey', {}), 'pocket', (e) => e.got)); eq([run.pockets.length, run.candy], [1, 10 - V('vendingKey', 'candy')]); eq(R.targets(run, 'vendingKey'), [], 'once'); eq(R.targets(page(Object.assign({ pockets: ['juiceBox', 'popRocks'] }, own('vendingKey'))), 'vendingKey'), [], 'no room'); };
TR.piggyBank = () => { eq(press(Object.assign({ candy: 13 }, own('piggyBank', 1)), 0, 2, ...H3).press, 1 + 2 * V('piggyBank', 'press', 1)); const { f } = winNow(Object.assign({ candy: 31 }, own('piggyBank', 3))); eq(f.rewards.find((r) => r.src === 'piggyBank').candy >= 3, true); };
TR.tutor = stroked(() => {
  const run = page(Object.assign({ foe: [O(3, 3)] }, own('tutor', 3)), 'X...', '.X..', '....', '....'); eq(R.targets(run, 'tutor'), [], 'nothing loaded'); R.place(run, 2, 2); const was = R.loaded(run).sum, peek = JSON.stringify(run); eq(R.targets(run, 'tutor'), [{}]); eq(JSON.stringify(run), peek); ok(has(R.gadget(run, 'tutor', {}), 'level', (e) => e.move === 'long'), 'with the X the pen leaves it is four long'); eq([run.moves.long, run.candy], [3, 10 - V('tutor', 'candy', 3)]); ok(R.loaded(run).sum > was, 'and the number on the line has grown');
});
TR.bicorneHat = () => { const run = page(Object.assign({ candy: 20 }, own('bicorneHat')), ...blank4), n = V('bicorneHat', 'candy'); R.gadget(run, 'bicorneHat', { r: 1, c: 2 }); eq([at(run, 1, 2).m, at(run, 2, 2).m, run.candy], ['X', 'X', 20 - n]); eq([R.cost(run, 'bicorneHat'), run.duel.turn], [2 * n, 2], 'instead of yours'); run.candy = 2 * n - 1; eq(R.targets(run, 'bicorneHat'), []); };

TR.whoopee = () => { const { run, ev } = bite(own('whoopee', 3), { bite: 2 }), s = get(ev, 'score'); eq([s.step, s.src, s.damage], [0, 'whoopee', 1e6 * V('whoopee', 'pct', 3) / 100]); eq(run.duel.plan.places, [], 'laughing'); eq(bite(own('whoopee')).run.duel.plan.places.length, 1); };
TR.gum = () => { eq(bite(own('gum', 0), { hearts: 20, bite: 3 }).run.hearts, 17, 'over half'); eq(bite(own('gum', 1), { hearts: 6, bite: 3 }).run.hearts, 6 - 3 + V('gum', 'save', 1)); eq(bite(own('gum', 3), { hearts: 20, bite: 3 }).run.hearts, 20, 'the first'); };
TR.ribbon = () => { const run = page(own('ribbon', 3), 'XX..', '....', 'X..X', '....'), S = R.step(run); S.destroy([at(run, 2, 0)], 'rub'); S.destroy([at(run, 2, 3)], 'dodgeball'); const n = V('ribbon', 'press', 3); eq(run.duel.mem.ribbon, n, 'only what they do'); eq(hit(run, 0, 2).press, 1 + n); eq(run.duel.mem.ribbon, Math.floor(n / 2)); eq(bite(own('ribbon')).run.duel.mem.ribbon, V('ribbon', 'press'), 'a bite pays as well'); };
TR.toothFairy = () => { eq(bite(own('toothFairy', 1)).run.candy, 10 + V('toothFairy', 'candy', 1)); const run = page(own('toothFairy', 3), 'XX.', '...', '...'); R.step(run).destroy([at(run, 0, 0), at(run, 0, 1)], 'myth'); eq(run.candy, 10 + 2 * V('toothFairy', 'x', 3)); };
TR.stopwatch = () => { const run = page(own('stopwatch', 3), 'XX.', '...', '...'); eq(run.duel.bell, V('stopwatch', 'turns', 3)); run.duel.bell = 0; run.duel.late = 4; const h = run.hearts; eq(hit(run, 0, 2).press, V('stopwatch', 'x', 3)); eq(run.hearts, h - 1, 'late, and only one'); };
TR.bandaid = () => { const max = page({}).heartsMax; eq(press(Object.assign({ hearts: max - 9 }, own('bandaid', 1)), 0, 2, ...H3).press, 1 + 2 * V('bandaid', 'press', 1)); eq(press(Object.assign({ hearts: 5 }, own('bandaid', 3)), 0, 2, ...H3).press, 1.5 * (1 + V('bandaid', 'press', 3) * Math.floor((max - 5) / 4))); };
TR.twoFaces = stroked(() => { const { run } = bite(own('twoFaces')); eq(run.duel.mem.mask, run.duel.turn); B.setMark(at(run, 1, 0), 'O', { id: 90 }); B.setMark(at(run, 1, 1), 'X', { id: 91 }); B.setMark(at(run, 1, 2), 'O', { id: 92 }); ok(R.pending(run).some((l) => l.dir === 'h')); run.duel.turn++; ok(!R.pending(run).length, 'one turn'); });
TR.dodgeball = stroked(() => {
  const run = page(Object.assign({ hearts: 10, foe: [O(3, 3)] }, own('dodgeball')), 'X.O.', '.X..', '...X', 'O...'), ev = R.gadget(run, 'dodgeball', {}), s = get(ev, 'score'); eq([s.lines.length, s.lines[0].len, s.press], [1, 3, V('dodgeball', 'x')]); eq([count(run, 'X'), count(run, 'O'), run.hearts], [0, 0, 7]); ok(ev.findIndex((e) => e.t === 'hit') > ev.indexOf(s)); eq(R.targets(run, 'dodgeball'), []);
  const all4 = page(own('dodgeball', 3), 'X.O.', '.X..', '...X', 'O...'); eq(get(R.gadget(all4, 'dodgeball', {}), 'score').lines[0].len, 5);
});
TR.pocketVoid = () => { const run = page(own('pocketVoid', 2), 'X..X', '....', '....', '....'); R.step(run).destroy([at(run, 0, 0)], 'rub'); R.place(run, 2, 2); eq([run.duel.placesLeft, run.duel.mem.pocket], [2, 0]); calm(run); R.place(run, 0, 0); eq(at(run, 0, 0).star, 'pocketVoid'); R.place(run, 0, 1); ok(!at(run, 0, 1).star, 'only the one that came back'); eq(hit(run, 0, 2).ink, 30 + V('pocketVoid', 'ink', 2) + T.ink); };
TR.warmup = () => [0, 1, 2, 3].forEach((g) => {
  const e = R.bleedEvery(page({})), glossy = (run) => B.inner(run.duel).filter((c) => c.stain % e === e - 1), a = page({ seed: 4, period: 2 }), b = page(Object.assign({ seed: 4, period: 2 }, own('warmup', g))), more = glossy(b).filter((c) => !glossy(a).some((q) => q.r === c.r && q.c === c.c));
  eq(more.length, V('warmup', 'n', g)); const side = more.some((c) => [[0, 1], [1, 0], [1, 1], [1, -1]].some(([y, x]) => [0, 1, 2].every((k) => glossy(b).some((q) => q.r === c.r + k * y && q.c === c.c + k * x)))); if (g === 3) ok(side, 'three side by side');
});
TR.inkwell = () => {
  const run = page(own('inkwell', 1), ...H3); at(run, 0, 0).stain = 2; eq(hit(run, 0, 2).ink, 30 + 2 * (T.stainInk + V('inkwell', 'ink', 1)));
  const full = wet(page(own('inkwell', 3), 'XX..', '....', '....', '....'), [0, 0, 9], [1, 0, 2]); ok(has(R.place(full, 0, 2), 'mark', (e) => e.src === 'bleed' && e.r + e.c === 1), 'a full square runs over, into a neighbour that comes up: they both shine');
};
TR.ballpoint = () => { const f = (g) => { const run = page(own('ballpoint', g), 'X..', '...', '...'); R.place(run, 0, 1); calm(run); R.place(run, 0, 2); return [0, 1, 2].map((c) => at(run, 0, c).stain); }; eq([f(0), f(1), f(3)], [[2, 3, 3], [2, 3, 3], [9, 9, 9]]); };
TR.carbon = () => {
  const run = wet(page(own('carbon'), ...blank4), [1, 1, 2]); eq(R.preview(run, 1, 1).added.length, 2, 'seen before it is done'); R.place(run, 1, 1); eq(count(run, 'X'), 2); calm(run); B.marks(run.duel, 'X').forEach(B.wipe); wet(run, [3, 3, 2]); R.place(run, 3, 3); eq(count(run, 'X'), 2); calm(run); B.marks(run.duel, 'X').forEach(B.wipe); wet(run, [0, 3, 2]); R.place(run, 0, 3); eq(count(run, 'X'), 1, 'two a fight'); calm(run); R.place(run, 3, 1); eq(count(run, 'X'), 2, 'and never from a dry one');
};
/* a line that comes through: two links */
const through = (o) => wet(page(o, 'XX..', '....', '....', '....'), [0, 0, 2], [0, 1, 2], [0, 2, 2]);
TR.dominoes = () => {
  const one = R.place(page(own('dominoes'), 'XX..', '....', '....', '....'), 0, 2); ok(!has(one, 'stain', (e) => e.src === 'dominoes'), 'the blow itself wets nothing');
  const ev = R.place(through(own('dominoes')), 0, 2); eq(get(ev, 'stain', (e) => e.src === 'dominoes').cells.length, V('dominoes', 'n'));
  const run = page(own('dominoes', 3), 'XX..', '....', '....', 'XX..'), last = all(R.place(run, 0, 2), 'score').filter((e) => e.lines.some((ln) => ln.len === 2)); eq(last.length, 1, 'once two are enough');
};
TR.permanentMarker = () => [0, 3].forEach((g) => { const run = through(own('permanentMarker', g)), s = all(R.place(run, 0, 2), 'score'), n = s.filter((e) => e.step > 1).length; ok(n > 0); eq(run.mem.marker, (n + (g === 3 ? 1 : 0)) * V('permanentMarker', 'ink', g)); });
TR.newtonsApple = () => {
  const s = all(R.place(through(own('newtonsApple')), 0, 2), 'score'); ok(s.length > 1); s.forEach((e) => { const x = e.tally.find((q) => q.id === 'newtonsApple'); eq(x ? x.xpress : 1, Math.round(Math.pow(V('newtonsApple', 'x'), e.step - 1) * 100) / 100); });
  const run = page(own('newtonsApple', 3), 'XX..', '....', '....', '....'); R.place(run, 0, 2); eq(board(run)[0], '...X', 'the last one knocks one out');
};
TR.ravenQuill = () => {
  const f = (n, g) => { const run = page(Object.assign({ foe: [O(2, 2)] }, own('ravenQuill', g)), '...', '...', '..' + n); R.place(run, 0, 0); return at(run, 2, 2).m; }; eq([f(2, 0), f(3, 0), f(1, 3)], ['O', null, null]);
  const run = page(own('ravenQuill'), ...H3); at(run, 0, 0).stain = 2; eq(hit(run, 0, 2).ink, 30 + 2 * (T.stainInk + V('ravenQuill', 'ink')));
};
TR.paperclip = () => { const L = ['.XX.', 'X...', 'X...', '....'], s = press(own('paperclip'), 0, 0, ...L); eq(s.ink, 60 + 2 * V('paperclip', 'ink')); eq(press(own('paperclip'), 0, 2, ...H3).ink, 30); const run = page(own('paperclip', 3), ...L); R.place(run, 0, 0); eq(board(run)[0], 'X...', 'it stays'); };
TR.gluestick = () => {
  const L = ['.XX.', 'X...', 'X...', '....'], as = (g) => press(own('gluestick', g), 0, 0, ...L).tally.filter((e) => e.press && e.line !== undefined).map((e) => e.press); eq(as(0), [T.linePress[5], 1]); [1, 2].forEach((g) => eq(as(g), [T.linePress[5 + V('gluestick', 'plus', g)], 1]));
  const two = (g) => press(own('gluestick', g), 0, 2, 'XX..', '....', '....', '....').press; eq(two(0), 1, 'one line has nothing to stick to');
  const run = page(own('gluestick', 3), 'XX..', 'X.X.', 'X...', '....'); eq(hit(run, 0, 2).tally.some((e) => e.press === T.linePress[5 + V('gluestick', 'plus', 3)]), true);
};
TR.goldChart = () => { const run = page(own('goldChart'), '.XX.', 'X...', 'X...', '....'); R.place(run, 0, 0); eq(run.mem.goldChart, V('goldChart', 'press')); const one = page(own('goldChart'), ...H3); R.place(one, 0, 2); eq(one.mem.goldChart, undefined); };
TR.megaphone = () => { const L = ['.XX', 'X..', 'X..'], s = press(own('megaphone', 1), 0, 0, ...L); eq([s.press, s.n], [2 * (2 + V('megaphone', 'n', 1)), 2 + V('megaphone', 'n', 1)]); eq(press(own('megaphone', 1), 0, 2, ...H3).press, 1); };
TR.stamp = () => { const s = press(own('stamp'), 1, 1, 'XX..', 'X...', '....', '....'); eq([s.lines.length, s.lines[0].len, s.ink, s.press], [1, V('stamp', 'len'), 40, T.linePress[V('stamp', 'len')]]); const run = page(own('stamp', 3), 'XX..', '....', '....', '....'); eq(hit(run, 1, 0).lines[0].cells.length, 4, 'the fourth stamps itself'); };
TR.extraCredit = () => {
  const L = ['.XX.', 'X...', 'X...', '....'], run = page(own('extraCredit'), ...L), ev = R.place(run, 0, 0); eq([has(ev, 'turn'), run.duel.placesLeft], [false, 1], 'one more'); ok(has(R.place(run, 3, 3), 'turn'), 'and that was that');
  const one = page(own('extraCredit'), ...H3); ok(has(R.place(one, 0, 2), 'turn'), 'one line is not enough');
};
TR.connectDots = () => { const s = press(own('connectDots'), 1, 2, 'XXX.', 'XX..', 'X...', '....'), h = s.lines.filter((l) => l.dir === 'blob'); eq([h.length, h[0].cells.length], [1, 7]); ok(!press(own('connectDots'), 0, 2, 'XX..', 'XX..', '....', '....').lines.some((l) => l.dir === 'blob'), 'five are not enough'); };
TR.ruler = () => { eq(press(own('ruler'), 0, 2, ...H3).press, 1 + V('ruler', 'press')); eq(press(own('ruler'), 0, 2, 'XX..', '....', '....', '....').press, 1); eq(press(own('ruler'), 0, 0, '....', '.X..', '..X.', '...X').press, 3 + V('ruler', 'press')); const run = page(own('ruler', 3), ...H3); R.place(run, 0, 2); eq(run.mem.ruler, 1); };
TR.fork = () => {
  const run = page(own('fork'), 'X.XX', '....', '....', '....'); ok(has(R.gadget(run, 'fork', { r: 0, c: 1 }), 'hole')); ok(!R.canPlace(run, 0, 1)); ok(!R.targets(run, 'fork').some((c) => c.r === 0), 'not on marks or holes'); eq(R.pending(run).length, 1, 'the line runs over it');
  const thru = page(own('fork', 3), 'XOXX', '....', '....', '....'); R.gadget(thru, 'fork', { r: 0, c: 1 }); eq([board(thru)[0], R.pending(thru).length], ['X#XX', 1], 'and through an O');
  while (R.targets(thru, 'fork').length) ok(R.gadget(thru, 'fork', R.targets(thru, 'fork').pop()).length); ok(B.inner(thru.duel).filter((c) => !c.hole).length >= T.minSquares);
};
TR.compass = () => { const f = (g) => { const run = page(own('compass', g), 'XX.', '...', '...'); eq(R.targets(run, 'compass').length, 16); R.gadget(run, 'compass', { r: 0, c: -1 }); eq(hit(run, 2, 2).lines[0].len, 3); return at(run, 0, -1).m; }; eq([f(0), f(3)], [null, 'X']); };
TR.couponBook = () => { const f = (g, ...rows) => press(own('couponBook', g), 0, 0, ...rows).n || 1, w = (n) => ['.' + 'X'.repeat(n - 1) + '.'.repeat(5 - n), '.....', '.....', '.....', '.....']; eq([f(0, ...w(3)), f(0, ...w(4)), f(1, ...w(5)), f(2, ...w(5)), f(3, ...w(3))], [1, 2, 2, 3, 2]); };
TR.skippingStone = () => { const s = press(own('skippingStone'), 0, 3, 'XX..', '....', '....', '....'); eq([s.lines[0].len, s.press], [3, 1 + V('skippingStone', 'press')]); eq(press(own('skippingStone', 3), 0, 3, 'XXO.', '....', '....', '....').lines[0].len, 3, 'over an O'); };
TR.sash = () => { eq(press(own('sash'), 2, 2, 'X..', '.X.', '...').press, 1 + V('sash', 'press')); eq(press(own('sash'), 0, 2, ...H3).press, 1); };
TR.cheatSheet = () => { const run = page(own('cheatSheet'), '...', '...', '...'); R.place(run, 1, 1); eq(count(run, 'X'), 1, 'the middle has no opposite'); calm(run); R.place(run, 0, 1); ok(at(run, 2, 1).stain, 'and that was a line'); const b = page(own('cheatSheet', 3), ...blank4); R.place(b, 0, 1); ok(at(b, 3, 2).m === 'X' && at(b, 3, 2).star, 'the last grade is safe'); };
TR.stickerStar = () => { const run = page(own('stickerStar'), 'X..', '.X.', '...'); R.place(run, 2, 2); eq(run.mem.star, V('stickerStar', 'ink')); calm(run); B.setMark(at(run, 0, 2), 'X', { id: 90 }); B.setMark(at(run, 1, 1), 'X', { id: 91 }); at(run, 1, 1).stain = 0; eq(hit(run, 2, 0).ink, 30 + 3 * V('stickerStar', 'ink')); };
TR.mirrorTape = () => {
  const s = press(own('mirrorTape'), 2, 1, '.X.', '..X', '...'); eq([s.lines.length, s.lines[0].dir, s.lines[0].len, s.lines[0].bounces, s.press], [1, 'z', 3, 1, 1 + V('mirrorTape', 'press')]);
  const ring = press(own('mirrorTape', 3), 1, 0, '.X.', '..X', '.X.'); eq([ring.lines[0].len, ring.lines[0].full, ring.n], [4, true, 3], 'a ring is three lines'); eq(press(own('mirrorTape'), 2, 2, 'X..', '.X.', '...').lines[0].dir, 'd', 'the main diagonal stays what it is');
};
TR.stolenThunder = () => {
  const run = page(own('stolenThunder', 2), '.....', '.....', '.....', '.....', '.....'); R.gadget(run, 'stolenThunder', {}); eq(R.preview(run, 0, 2).added.length, 3); eq(hit(run, 2, 2).lines.length, 2); const c = page(own('stolenThunder'), ...blank4); R.gadget(c, 'stolenThunder', {}); R.place(c, 0, 0); eq(count(c, 'X'), 2, 'only one diagonal in the corner');
  const b = page(own('stolenThunder', 3), 'O...', '....', '....', '....'); R.gadget(b, 'stolenThunder', {}); eq(hit(b, 1, 1).lines.length, 2, 'O\u2019s burn first');
};
TR.pangaea = () => {
  const s = press(own('pangaea'), 0, 4, 'XX...', '.....', '.....', '.....', '.....'); eq([s.lines.length, s.lines[0].len, s.lines[0].over, s.press], [1, 3, true, 1 + V('pangaea', 'press')]); eq(press(own('pangaea'), 0, 3, 'XXX.', '....', '....', '....').lines[0].over, undefined, 'a whole row crosses nothing'); eq(R.preview(page(own('pangaea'), 'XX..', '....', '....', '....'), 0, 3).lines, [], 'round a page of four it takes all four');
  eq(press(own('pangaea'), 2, 0, '.X.', '..X', '...').lines[0].len, 3, 'nor do diagonals end'); eq(press(own('pangaea'), 3, 2, '...X', 'X...', '.X..', '....').lines.map((l) => l.dir + l.len), ['d4']);
};
/* what they do needs the pen, or a line that waits: tests/stroke.js */
'bleeder straightedge infinitySign sharpener laminator fountainPen beanstalk metronome bullseye cornerTabs'.split(' ').forEach((id) => { TR[id] = () => 'in stroke.js'; });
Object.keys(R.TRINKETS).forEach((id) => t(R.TRINKETS[id].name, () => { if (!TR[id] && R.gone(id)) return 'not to be found any more'; ok(TR[id], 'no test for ' + id); TR[id](); }));
t('every grade is at least as good as the one before', () => {
  for (const id in R.TRINKETS) for (const key in R.TRINKETS[id].values) { const s = R.TRINKETS[id].values[key]; for (let g = 1; g < 4; g++) ok(s.dir === 'down' ? s.v[g] <= s.v[g - 1] : s.v[g] >= s.v[g - 1], id + '.' + key); }
});
t('card texts: numbers filled in for any grade, with and without Quiz and Test', () => {
  const run = R.newRun({ seed: 1 });
  for (const id in R.TRINKETS) {
    const d = R.TRINKETS[id];
    ok(d.name && d.flavor && ['common', 'uncommon', 'rare', 'mythical'].includes(d.rarity), id);
    if (d.kind === 'gadget') ok(['cell', 'x', 'o', 'x>cell', 'pencil>cell', 'line', 'none'].includes(d.target) && ['page', 'period'].includes(d.per), id);
    [[], ['mathQuiz'], ['mathQuiz', 'mathTest']].forEach((extra) => [0, 1, 2, 3].forEach((grade) => {
      run.trinkets = extra.filter((x) => x !== id).concat(id); run.tv++; run.grades = { mathQuiz: 3, mathTest: 3 }; const s = R.text(run, id, { grade });
      ok(s.length > 12 && s.length < 175 && !/undefined|NaN|null|Infinity|\d\.\d{3}/.test(s), id + ': ' + s);
    }));
  }
});
t('every step of every grade changes something on the card', () => {
  const bad = [];
  for (const id in R.TRINKETS) for (let g = 0; g < 3; g++) if (R.text(null, id, { grade: g }) === R.text(null, id, { grade: g + 1 })) bad.push(id + ' ' + R.GRADES[g] + ' > ' + R.GRADES[g + 1]); eq(bad, []);
});

/* ============================================================ every subject */
section('Twists and specials, and what to do about them');
const SP = {};
/* special about to fire this turn; returns the events of the turn */
const boss = (subject, o, ...rows) => page(Object.assign({ subject, boss: true }, o), ...rows);
const fired = (ev, stage) => has(ev, 'special', (e) => e.stage === stage);
SP.history = () => {
  let run = page({ subject: 'history', foe: [Object.assign(O(0, 0, 'cavalry'), { pair: 3 }), Object.assign(O(1, 0, 'cavalry'), { pair: 3 })] }, ...blank4);
  let ev = thisTurn(R.place(run, 1, 0)); eq(at(run, 0, 0).m, 'O'); eq(get(ev, 'rattled').to, null, 'the horse balks'); eq(count(run, 'O'), 1);
  run = boss('history', { special: { row: 0, cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }] } }, ...blank4);
  ev = thisTurn(R.place(run, 0, 1)); ok(fired(ev, 'fire')); eq(board(run)[0], 'OXO.'); eq(run.hearts, 10, 'one X in the row stops the charge');
  run = boss('history', { special: { row: 0, cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }] } }, ...blank4); R.place(run, 3, 3); ok(run.hearts < 10, 'ignored, it is a line');
  const p = page({ subject: 'history', seed: 3 }, ...blank4), S = R.step(p); p.duel.oCount = 2; const pl = S.choose(1); eq([pl.length, pl[0].kind, pl[0].pair === pl[1].pair, pl[1].r - pl[0].r], [2, 'cavalry', true, 1]);
};
SP.myth = () => {
  const run = page({ subject: 'myth' }, ...blank4); B.setMark(at(run, 0, 0), 'O', { id: 77, kind: 'sandal' });
  calm(run, [], null, { moves: [{ id: 77, from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }], cells: [{ r: 1, c: 1 }] });
  const copy = JSON.parse(JSON.stringify(run)); R.place(run, 3, 3); eq(at(run, 1, 1).id, 77, 'it hops'); R.place(copy, 1, 1); eq(at(copy, 0, 0).id, 77, 'blocked, it stays');
  let z = boss('myth', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }] } }, 'XX..', '....', '....', '....'); at(z, 0, 0).stain = 3; const z2 = JSON.parse(JSON.stringify(z));
  R.place(z, 3, 3); eq([count(z, 'X'), at(z, 0, 0).stain], [1, 0]);
  const ev = thisTurn(R.place(z2, 0, 2)); ok(fired(ev, 'fizzle'), 'scored away first'); eq(at(z2, 0, 0).stain, 5);
};
SP.biology = () => {
  const run = page({ subject: 'biology' }, ...blank4); B.setMark(at(run, 0, 0), 'O', { id: 77, kind: 'mouse' }); calm(run, [], null, { moves: [{ id: 77, from: { r: 0, c: 0 }, to: { r: 0, c: 1 } }], cells: [{ r: 0, c: 1 }] });
  R.place(run, 3, 3); eq(at(run, 0, 1).id, 77);
  const z = boss('biology', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }] } }, ...blank4); R.place(z, 0, 1); eq(board(z)[0], 'OXO.');
};
SP.physics = () => {
  const run = page({ subject: 'physics' }); eq(run.duel.size, { rows: 4, cols: 3 }); eq(R.moves(run).map((m) => m.r + run.duel.cells.filter((c) => c.m && c.c === m.c).length), [3, 3, 3], 'on the bottom, or on what lies there');
  const ev = R.place(run, 0, 1); eq(get(ev, 'mark', (e) => e.src === 'tap').r, 3, 'falls to the bottom');
  const c = page({ subject: 'physics' }, '....', '....', '....', 'X.X.', 'XX.O'); R.place(c, 0, 2); eq(board(c).slice(3), ['....', 'X.XO'], 'and again after a clear');
  let z = boss('physics', { special: { col: 0, cells: [0, 1, 2, 3, 4].map((r) => ({ r, c: 0 })) } }, '....', '....', '....', '....', 'X...'); const z2 = JSON.parse(JSON.stringify(z));
  R.place(z, 0, 3); eq([at(z, 4, 0).m, at(z, 4, 0).kind], ['O', 'apple']); R.place(z2, 0, 0); eq([at(z2, 4, 0).m, at(z2, 3, 0).m], ['X', 'O'], 'cover it with a mark you can spare');
};
SP.chemistry = () => {
  const tw = { cells: [{ r: 0, c: 2 }] }; let run = page({ subject: 'chemistry', twist: tw }, ...H3); eq(hit(run, 0, 2).ink, 40, 'double ink');
  run = page({ subject: 'chemistry', twist: { cells: [{ r: 1, c: 1 }] } }, '...', '...', '...'); R.place(run, 1, 1); eq(at(run, 1, 1).m, null, 'dissolves if it did not score');
  const z = boss('chemistry', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }] } }, 'XO..', '....', '....', '....'); const ev = R.place(z, 3, 3);
  eq(board(z).slice(0, 2), ['~~..', '~~..']); ok(!R.canPlace(z, 0, 0)); eq(get(ev, 'block').turns, 1); calm(z); R.place(z, 3, 0); ok(R.canPlace(z, 0, 0), 'open again after a turn');
};
SP.math = () => {
  eq(hit(page({ twist: { x2: { row: 0 }, half: { col: 0 } } }, ...H3), 0, 2).press, 1); eq(hit(page({ twist: { x2: { row: 0 }, half: { row: 2 } } }, ...H3), 0, 2).press, 2); eq(hit(page({ twist: { x2: { row: 1 }, half: { row: 0 } } }, ...H3), 0, 2).press, 0.5);
  const z = boss('math', { special: { row: 0, cells: [0, 1, 2, 3].map((c) => ({ r: 0, c })) } }, 'XX..', '....', '....', '....'); at(z, 0, 3).stain = 6; const z2 = JSON.parse(JSON.stringify(z));
  R.place(z, 3, 3); eq([board(z)[0], at(z, 0, 3).stain], ['....', 3], 'every mark, and half of the ink'); ok(hit(z2, 0, 2), 'cash it in first');
};
SP.art = () => {
  let run = page({ subject: 'art', twist: { cells: [{ r: 0, c: 0 }] } }, ...H3); const ev = R.place(run, 0, 2); eq(get(ev, 'score').press, 2); ok(has(ev, 'twist', (e) => e.stage === 'move')); ok(show(run.duel.tw.frame) !== show({ r: 0, c: 0 }));
  run = page({ subject: 'art', foe: [O(0, 2)], twist: { cells: [{ r: 0, c: 0 }] } }, 'OO.', '...', '...'); R.place(run, 2, 2); eq(run.hearts, 8);
  const z = boss('art', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }] } }, 'XX..', '....', '....', '....'), z2 = JSON.parse(JSON.stringify(z)); R.place(z, 3, 3); eq(board(z)[0].slice(0, 2), 'OO'); ok(fired(thisTurn(R.place(z2, 0, 2)), 'fizzle'));
};
SP.music = () => {
  const run = page({ subject: 'music' }, ...H3); run.duel.turn = 4; eq(hit(run, 0, 2).press, 2, 'downbeat');
  const S = R.step(page({ subject: 'music' })), n = (turn) => { S.D.turn = turn; S.plan(); return S.D.plan.places.length; }; eq([n(3), n(4)], [1, 2]);
  const z = boss('music', { seed: 8, hearts: 500 }); z.duel.bell = 99; const counts = [];
  for (let i = 0; i < 7; i++) { counts.push(z.duel.plan.places.length - (z.duel.turn % 4 === 0 ? 1 : 0)); z.duel.foe.hp = z.duel.foe.hpMax; B.inner(z.duel).forEach((c) => { if (c.m) B.wipe(c); }); const m = R.moves(z)[0]; R.place(z, m.r, m.c); if (i === 0) z.duel.cool = 1; }
  ok(counts.join('').includes('234'), 'crescendo: ' + counts.join(' '));
};
SP.gym = () => {
  const run = page({ subject: 'gym', twist: { in: 0, row: 0, dir: 1, cells: [0, 1, 2].map((c) => ({ r: 0, c })) } }, '.O.', '...', 'X..'); R.place(run, 0, 2); eq(board(run)[0], '..X', 'first mark it meets'); 
  const sp = { special: { cells: [{ r: 0, c: 0 }, { r: 2, c: 3 }] }, foe: [O(0, 0), O(2, 3)] }; let z = boss('gym', sp, ...blank4), b = z.duel.bell; R.place(z, 3, 0); eq(b - z.duel.bell, 3); z = boss('gym', sp, ...blank4); const ev = thisTurn(R.place(z, 0, 0)); eq(b - z.duel.bell, 1); ok(fired(ev, 'fizzle'), 'tripped');
};
SP.lunch = () => {
  const tw = { in: 0, cells: [{ r: 0, c: 0 }] }; let run = page({ subject: 'lunch', twist: tw }, '...', '...', '...'); R.place(run, 2, 2); eq(at(run, 0, 0).blockKind, 'slop'); calm(run); R.place(run, 2, 1); ok(!R.canPlace(run, 0, 0)); calm(run); R.place(run, 1, 0); ok(R.canPlace(run, 0, 0), 'two turns');
  run = page({ subject: 'lunch', twist: tw }, '...', '...', '...'); R.place(run, 0, 0); eq(at(run, 0, 0).m, 'X', 'sit there and it slides off');
  const z = boss('lunch', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 3, c: 0 }] } }, 'XO..', '....', '....', '....'); z.duel.foe.hp = 500000; const ev = R.place(z, 3, 3); eq(get(ev, 'heal').amount, 40000); eq(board(z)[0], '~~..');
};
SP.geography = () => {
  let run = page({ subject: 'geography', twist: { row: 0, dir: 1 } }, 'X..', '...', '...'); R.place(run, 2, 2); eq(board(run)[0], '.X.');
  run = page({ subject: 'geography', twist: { row: 0, dir: 1 } }, 'X..', '.X.', '...'); const ev = R.place(run, 2, 1); ok(has(ev, 'score'), 'a line made by drift counts for you');
  const z = boss('geography', { special: { cells: [], dirs: [-1, 1, -1, 1] } }, 'X...', 'X...', '....', '....'); R.place(z, 3, 3); eq(board(z), ['...X', '.X..', '....', 'X...']);
};
SP.astronomy = () => {
  const run = page({ subject: 'astronomy' }, 'X..', '...', '...'); run.duel.turn = 2; R.place(run, 1, 1); eq(board(run), ['.X.', '.X.', '...']);
  const z = boss('astronomy', { special: { cells: [{ r: 1, c: 1 }] } }, '....', '.X..', '....', '...X'); R.place(z, 3, 0); eq([at(z, 1, 1).hole, at(z, 2, 2).m, at(z, 2, 1).m], [true, 'X', 'X']);
};
SP.literature = () => {
  const run = page({ subject: 'literature' }, 'XX.', '...', '...'); const ev = R.place(run, 0, 2); ok(has(ev, 'block', (e) => e.kind === 'sealed')); ok(!R.canPlace(run, 0, 0)); calm(run); R.place(run, 1, 1); ok(R.canPlace(run, 0, 0));
  const z = boss('literature', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 3 }] } }, 'X..O', '....', '....', '....'); R.place(z, 3, 3); eq(board(z)[0], '....', 'theirs too');
};
SP.drama = () => {
  const S = R.step(page({ subject: 'drama', seed: 6 }, ...blank4)); S.plan(); eq([S.D.plan.places.length, S.D.plan.places.filter((p) => p.fake).length], [2, 1]); ok(get(S.ev, 'intent').places.every((p) => p.fake === undefined && p.kind === 'mask'), 'the intent does not give it away');
  const z = boss('drama', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }] } }, 'XO..', '....', '....', '....'); R.place(z, 3, 3); eq(board(z)[0], 'OX..');
};
SP.computers = () => {
  const run = page({ subject: 'computers', twist: { cells: [{ r: 0, c: 0 }], to: { r: 2, c: 2 } } }, '...', '...', '...'); R.place(run, 0, 0); eq([at(run, 0, 0).m, at(run, 2, 2).m], [null, 'X']);
  const z = boss('computers', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }], popups: [{ r: 1, c: 1 }] } }, 'XX..', '....', '....', '....'); const z2 = JSON.parse(JSON.stringify(z)); R.place(z, 3, 3); eq([board(z)[0], at(z, 1, 1).blockKind], ['....', 'popup']); ok(hit(z2, 0, 2), 'use them first');
};
SP.principal = () => {
  const o = { subject: 'principal', trinkets: ['sharpener', 'sash', 'gluestick'], beaten: ['myth', 'art'], seed: 4, before: (run) => { run.did = { sash: 900, gluestick: 20 }; } }, run = page(o), D = run.duel;
  eq(D.disabled.length, 1); const gone = D.disabled[0]; ok(gone !== 'sash', 'something small first'); eq(D.tw.next, 'sash', 'and a look at what did the most on the last page'); eq(R.count(run, gone), 0); ok(!R.loadout(run).byId[gone]);
  D.did = { [gone]: 5, sharpener: 400, gluestick: 300, sash: 1 }; const best = 'sharpener';
  D.foe.hpMax = 900; D.foe.hp = 900; const S = R.step(run), later = () => { D.standing = false; }; S.strike(1e5, 'ctrlV'); S.checkFoe(); eq([D.foe.hp, D.foe.phase], [600, 2]); ok(has(S.ev, 'returned', (e) => e.id === gone) && has(S.ev, 'confiscate', (e) => e.id === 'sash'), 'one back, and he keeps his word');
  eq(D.tw.next, best, 'next: what did the most in the phase that just ended'); S.strike(1e5, 'ctrlV'); eq(D.foe.hp, 600, 'not while he is standing up'); later();
  S.strike(1e5, 'ctrlV'); S.checkFoe(); eq([D.foe.hp, D.foe.phase, D.disabled[0]], [300, 3, best]); later(); S.strike(1e5, 'ctrlV'); S.checkFoe(); eq(D.over, 'win'); eq(R.count(run, 'sash'), 1);
  const z = page(o, 'XX...', '.....', '.....', '.....', '.....'), Z = R.step(z), a = R.SUBJECTS.principal.special; eq(R.nextTrick(z), 'principal'); eq([a.aim(Z).id, a.aim(Z).id, a.aim(Z).id, a.aim(Z).id], ['principal', 'myth', 'art', 'principal'], 'his own first, then in the order you beat them');
  z.duel.foe.phase = 3; calm(z, [], null, { in: 0, cells: [{ r: 0, c: 0 }] }); R.place(z, 4, 4); ok(at(z, 0, 0).hole, 'corner torn off');
  const sp = { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 2 }, { r: 2, c: 0 }] } }, f = page(Object.assign({}, o, sp), '.....', '.....', '.....', '.....', '.....'), ev = thisTurn(R.place(f, 0, 0)); ok(fired(ev, 'fire')); eq([at(f, 0, 0).m, at(f, 0, 2).m, at(f, 2, 0).m], ['X', 'O', 'O'], 'he signs the ones you did not');
};
Object.keys(R.SUBJECTS).filter((id) => !R.SUBJECTS[id].solo).forEach((id) => t(R.SUBJECTS[id].twist.name + ' / ' + R.SUBJECTS[id].special.name, () => { ok(SP[id], 'no test for ' + id); SP[id](); }));

/* ============================================================ the day */
section('Never again');
/* plays an action and lets the picture judge the events */
const judged = (run, fn) => { const s = Shadow.of(run), ev = fn(); s.play(ev); eq(s.diff(run), []); return ev; };
const names = (ev) => ev.filter((e) => !['say', 'stain', 'clear', 'trinket'].includes(e.t)).map((e) => e.t);
t('the foe never pencils an O on a mark, however far it thinks ahead', () => {
  for (let seed = 1; seed < 80; seed++) { const run = page({ seed }, 'XX.X', 'X.O.', '..X.', 'O...'); run.duel.foe.wit = 1; const S = R.step(run); S.choose(3).forEach((p) => eq(at(run, p.r, p.c).m, null, 'seed ' + seed)); }
});
t('a chain through the half-way mark: the rest of it is wasted on him, and when it is over he gets up', () => {
  const run = wet(boss('math', { hp: 100 }, 'XX..', '....', '....', '....'), [0, 0, 2], [0, 1, 2], [0, 2, 2]);
  const ev = judged(run, () => R.place(run, 0, 2)); { const n = names(thisTurn(ev)); eq(n.slice(0, 6), ['mark', 'score', 'mark', 'mark', 'mark', 'score']); ok(n.indexOf('phase') > n.lastIndexOf('score'), 'nobody gets up in the middle of a blow'); } eq(all(ev, 'score').slice(0, 2).map((e) => [e.hp, !!e.rest]), [[50, false], [50, true]], 'whatever comes after the speech hits nobody');
  calm(run); B.inner(run.duel).forEach((c) => { if (c.m) B.wipe(c); }); [0, 1].forEach((c) => B.setMark(at(run, 3, c), 'X', { id: 700 + c })); at(run, 3, 0).stain = 9; judged(run, () => R.place(run, 3, 2)); eq(run.duel.over, 'win', 'and next turn everything counts again');
});
t('Pop Rocks cannot skip the speech either', () => {
  const run = wet(boss('math', { hp: 100 }, 'XX..', '....', '....', '....'), [0, 0, 2], [0, 1, 2], [0, 2, 2]); run.duel.mem.popRocks = 1; const ev = judged(run, () => R.place(run, 0, 2)), s = all(ev, 'score'); ok(s.filter((e) => e.repeat).length === 2 && s.slice(1).every((e) => e.rest && e.hp === 50));
  const sum = s.reduce((n, e) => n + e.damage, 0); eq([run.duel.over, run.stats.bestHit, R.tapTotal(ev)], [null, sum, sum], 'one tap, one total, and it counts what it would have done');
});
t('the drawer takes the only thing you have, if there is nothing else', () => eq(page({ subject: 'principal', trinkets: ['lunchMoney'] }).duel.disabled, ['lunchMoney']));
t('the principal is never knocked through two phases in one turn, and the drawer keeps up', () => {
  const run = page({ subject: 'principal', hp: 90, seed: 4, trinkets: ['fork', 'sash', 'gum', 'gluestick'], twist: {} }, 'XX...', '.....', '.....', '.....', '.....'); wet(run, [0, 0, 2], [0, 1, 2], [0, 2, 2]); run.duel.disabled = ['gum']; run.duel.tw.taken = 'gum'; run.duel.tw.next = 'sash'; run.tv++;
  const ev = judged(run, () => R.place(run, 0, 2)); eq(all(ev, 'phase').map((e) => e.n), [2]); eq([run.duel.over, run.duel.foe.hp, run.duel.disabled], [null, 60, ['sash']]);
});
t('a boss that has healed is not saved by the same phase twice', () => {
  const run = boss('lunch', { hp: 100, trinkets: ['ctrlV'] }, 'XX..', '....', '....', '....'), D = run.duel; D.foe.phase = 2; D.foe.enraged = true; D.foe.hp = 58; at(run, 0, 0).stain = 9; D.topHit = 0;
  const ev = judged(run, () => R.place(run, 0, 2)); eq([get(ev, 'score').hp, D.over], [0, 'win']);
});
t('nothing happens after you are expelled', () => {
  const run = page({ hearts: 1, foe: [O(0, 2)], trinkets: ['whoopee'] }, 'OO.', '...', '...'), ev = judged(run, () => R.place(run, 2, 2)); eq(ev[ev.length - 1].t, 'loss'); eq(board(run)[0], 'OOO', 'the line that did it stays to be looked at');
});
t('the preview only says "rattled" when they will be', () => {
  let run = page({ foe: [O(0, 2)] }, 'XX.', '...', '...'); eq(R.preview(run, 0, 2).blocks, true, 'the line clears, but you were there first'); ok(has(R.place(run, 0, 2), 'rattled'));
  run = page({ foe: [O(0, 2)] }, 'X..', '...', '...'); eq(R.preview(run, 0, 2).blocks, true); eq(R.preview(run, 1, 1).blocks, false); ok(has(R.place(run, 0, 2), 'rattled'));
});
t('an armed gadget waits for the next X, over a crumpled page if it has to', () => {
  const run = page({ trinkets: ['candycane', 'ctrlV'], foe: [] }, 'OXO', 'OXO', 'X..'); at(run, 2, 2).hole = true; run.duel.mem.last = [run.duel.cells.indexOf(at(run, 2, 1))]; R.gadget(run, 'candycane', {});
  const ev = judged(run, () => R.gadget(run, 'ctrlV', {})); ok(has(ev, 'turn')); eq(run.duel.armed, { candycane: true });
  const m = R.moves(run)[0]; judged(run, () => R.place(run, m.r, m.c)); eq([count(run, 'X') > 0, run.duel.armed], [true, {}]);
});
t('a Candy Cane you can not pay for any more is put away again', () => {
  const run = page({ trinkets: ['candycane'] }, '...', '...', '...'); R.gadget(run, 'candycane', {}); run.candy = 0; eq(R.preview(run, 1, 1).perks.kind, null);
  const ev = judged(run, () => R.place(run, 1, 1)); eq([run.candy, get(ev, 'mark').kind, run.duel.charges.candycane], [0, null, 1], 'and you get the use back');
});
t('a gadget that is confiscated while armed keeps its use', () => {
  const run = page({ subject: 'principal', trinkets: ['stolenThunder', 'sash'], seed: 3 }), D = run.duel; D.disabled = []; D.tw.taken = null; D.tw.next = 'stolenThunder'; run.tv++; R.gadget(run, 'stolenThunder', {}); eq(D.charges.stolenThunder, 0);
  const s = Shadow.of(run), S = R.step(run); S.strike(1e9, 'ctrlV'); s.play(S.close()); eq(s.diff(run), []); eq([D.disabled, D.armed, D.charges.stolenThunder], [['stolenThunder'], {}, 1]);
});
t('"nothing can destroy it" means the Lunch Lady and the principal too', () => {
  let run = boss('lunch', { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }] } }, 'XX..', '....', '....', '....'); at(run, 0, 0).star = true; const D = run.duel; D.foe.hp = 5e5; const ev = judged(run, () => R.place(run, 3, 3));
  eq([at(run, 0, 0).m, at(run, 0, 0).blocked, at(run, 0, 1).blockKind], ['X', 0, 'slop']); eq(get(ev, 'heal').amount, 40000, 'one eaten, not two');
  run = page({ subject: 'principal', trinkets: ['sash'], twist: { in: 0, cells: [{ r: 0, c: 0 }] } }, 'X....', '.....', '.....', '.....', '.....'); at(run, 0, 0).star = true; run.duel.foe.phase = 3; run.duel.foe.enraged = true; judged(run, () => R.place(run, 4, 4)); eq([at(run, 0, 0).m, at(run, 0, 0).hole], ['X', false]);
});
t('a hole made with the Fork outlives a Black Hole on the same square', () => {
  const run = boss('astronomy', { special: { cells: [{ r: 1, c: 1 }] }, trinkets: ['fork'] }, ...blank4); judged(run, () => R.gadget(run, 'fork', { r: 1, c: 1 }));
  for (let i = 0; i < 4; i++) { const m = R.moves(run)[0]; judged(run, () => R.place(run, m.r, m.c)); calm(run); } ok(at(run, 1, 1).hole);
});
t('Pangaea does not offer to slide a row with one square in it', () => {
  const run = page({ trinkets: ['pangaea'] }, '##X#', '....', '....', '....'); ok(!R.targets(run, 'pangaea').some((x) => x.row === 0)); eq(B.rotate(run.duel, B.rowCells(run.duel, 0), 1), null);
});
t('Mystery Meat never serves what is in the principal\'s drawer', () => {
  for (let seed = 1; seed < 150; seed++) { const run = page({ seed, subject: 'principal', trinkets: ['mysteryMeat', 'sash', 'gum', 'ruler'], grades: { mysteryMeat: 3 } }); run.duel.ghosts.forEach((id) => ok(!run.trinkets.includes(id), id)); }
});
t('Skipping Stone: X\'s that have scored do not hide a fresh line next to them', () => {
  const run = page({}, 'XXXX.XX', '.......', '.......', '.......', '.......', '.......', '.......'); [0, 1, 2, 3].forEach((c) => { const x = at(run, 0, c); x.root = x.used = true; });
  eq(B.findLines(run.duel, 'X', { skip: 1 }).map((l) => l.len), [6]); B.wipe(at(run, 0, 3)); B.wipe(at(run, 0, 1)); at(run, 0, 5).used = false;      /* X.X..XX: nothing within one gap */ eq(B.findLines(run.duel, 'X', { skip: 1 }), []);
  const two = page({}, 'UUU.U.FF'.replace(/[UF]/g, 'X'), ...Array(7).fill('........')); [0, 1, 2, 4].forEach((c) => { at(two, 0, c).used = true; }); eq(B.findLines(two.duel, 'X', { skip: 1 }).map((l) => l.cells.map((c) => c.c)), [[4, 6, 7]]);
});
t('with gravity, what writes by itself only writes where ink can stay', () => {
  const run = wet(page({ subject: 'physics', trinkets: ['carbon'] }, '....', '....', '....', '....'), [3, 1, 2]); R.place(run, 3, 1); ok(B.marks(run.duel, 'X').length === 2 && B.marks(run.duel, 'X').every((c) => c.r === 3), 'beside it and not above it');
});
t('a volatile X that has scored and stays does not dissolve', () => {
  const run = page({ subject: 'chemistry', twist: { cells: [{ r: 0, c: 2 }] } }, 'XX.', '..X', '..X'); run.trinkets = ['paperclip']; run.grades.paperclip = 3; run.tv++;
  const ev = judged(run, () => R.place(run, 0, 2)); eq(get(ev, 'mark').kind, 'volatile'); eq(at(run, 0, 2).m, 'X');
});
t('a page cannot be started over by opening it twice', () => { const run = page({}), was = JSON.stringify(run); eq(R.startPage(run), []); ok(JSON.stringify(run) === was); });
t('the golden frame does not hang on a hole', () => {
  const run = page({ subject: 'art', trinkets: ['fork'] }, '....', '....', '....', '....'); run.duel.tw.frame = { r: 1, c: 1 }; run.duel.plan.twist.cells = [{ r: 1, c: 1 }]; R.gadget(run, 'fork', { r: 1, c: 1 }); R.place(run, 3, 3); const f = run.duel.tw.frame; ok(!at(run, f.r, f.c).hole);
});
t('a cover that comes off can drop an X into a line, and that line counts', () => {
  const run = page({ subject: 'physics', twist: {} }, '....', 'X...', 'OXX.', 'XO..'), D = run.duel, c = at(run, 3, 2); c.blocked = 1; c.blockKind = 'popup'; c.since = -1; D.foe.hp = D.foe.hpMax = 1e6;
  const ev = judged(run, () => R.place(run, 3, 3)); eq(names(ev).slice(0, 4), ['mark', 'unblock', 'move', 'score']); eq(D.streak, 1);
  const last = page({ subject: 'physics', twist: {} }, '....', 'X...', 'OXX.', 'XO..'), q = at(last, 3, 2); q.blocked = 1; q.blockKind = 'popup'; q.since = -1; last.duel.foe.hp = 1; const left = last.duel.bell;
  eq(get(judged(last, () => R.place(last, 3, 3)), 'win').turnsLeft, left, 'paid for what the clock showed');
});
t('events tell the whole story: what a flip became, how laminated it still is, gaps, two faces', () => {
  let run = boss('art', { special: { cells: [{ r: 0, c: 0 }] } }, 'X...', '....', '....', '....'); eq(get(R.place(run, 3, 3), 'flip').cells[0].kind, 'paint');
  run = page({}, ...H3); at(run, 0, 0).lam = 2; eq(get(R.place(run, 0, 2), 'clear').stay, [{ r: 0, c: 0, lam: 1 }]);
  run = page(own('skippingStone'), 'XX..', '....', '....', '....'); eq(hit(run, 0, 3).lines[0].gaps, 1); run = page(own('twoFaces', 3), 'XO.', '...', '...'); run.duel.mem.mask = 99; eq(hit(run, 0, 2).wild, true);
});

/* ============================================================ the promise of the game */
section('You see it coming');
const cellsOf = (list) => list.map((c) => c.r + ',' + c.c).join(' ');
t('R.threats: nothing pencilled, nothing to fear; two in a row and a third in pencil is a red line', () => {
  const calmly = { marks: [], lines: [], cost: 0, lethal: false, sure: true, full: false, lost: 0 }; eq(R.threats(page({}, '...', '...', '...')), calmly);
  const run = page({ foe: [O(0, 2)] }, 'OO.', '...', '...'), was = JSON.stringify(run), none = R.threats(run), block = R.threats(run, { r: 0, c: 2 }), other = R.threats(run, { r: 2, c: 2 });
  eq(none, { marks: [{ r: 0, c: 2, i: 0, kind: 'write' }], lines: [[{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }]], cost: 1, lethal: false, sure: true, full: false, lost: 0 }); eq(block, calmly, 'in the way: the fumble is luck, and luck never finishes a line'); eq([other.lines.length, other.trap], [1, undefined], 'looking away is not a trap');
  eq(JSON.stringify(run) === was, true); eq(R.threats(run, { r: 0, c: 0 }), calmly, 'not a square you can play');
});
t('R.threats: wings and mice land where they are going to, and drift, orbits and black holes carry everything along', () => {
  let run = page({ subject: 'myth', twist: {}, foe: [O(3, 3)] }, 'O.O.', '.O..', '....', '....'); at(run, 1, 1).kind = 'sandal'; run.duel.plan.twist = { id: 'myth', moves: [{ id: at(run, 1, 1).id, from: { r: 1, c: 1 }, to: { r: 0, c: 1 } }], cells: [{ r: 0, c: 1 }] };
  let f = R.threats(run); eq(f.lines.map(cellsOf), ['0,0 0,1 0,2']); eq(f.marks[1], { r: 0, c: 1, i: 0, kind: 'move', from: { r: 1, c: 1 }, id: at(run, 1, 1).id }); eq(R.threats(run, { r: 0, c: 1 }).lines, [], 'sit on the landing spot');
  run = page({ subject: 'geography', twist: { row: 1, dir: 1 }, foe: [O(3, 3)] }, 'O...', 'O...', '.O..', '..O.'); run.duel.plan.twist = { id: 'geography', row: 0, dir: 1 };
  f = R.threats(run); eq(f.marks.filter((m) => m.kind === 'move').map((m) => [m.from.c, m.c]), [[0, 1]]);
  run = page({ subject: 'astronomy', foe: [O(2, 2)] }, 'OO..', '....', '....', '...O'); run.duel.turn = 2; run.duel.plan.twist = { id: 'astronomy', in: 0, dir: 1, cells: [{ r: 0, c: 0 }] }; f = R.threats(run); eq(f.marks.filter((m) => m.kind === 'move').map((m) => [m.from.r, m.from.c, m.r, m.c]), [[0, 0, 0, 1], [0, 1, 0, 2], [3, 3, 3, 2]]);
});
t('with gravity the pencil lies on the floor: an X on that square is an X in the way', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const run = R.newRun({ seed }); run.desk = []; run.period = 2 + (seed % 3); seat(run, 'physics', { row: 1 }); R.startPage(run); run.duel.foe.hp = run.duel.foe.hpMax = 1e9;
    for (let g = 0; g < 6 && !run.duel.over; g++) {
      const D = run.duel, p = D.plan.places[0]; eq(B.landing(D, p.c, 'O').r, p.r, 'seed ' + seed);
      ok(!R.threats(run, p).marks.some((m) => m.i === 0), 'taken'); const m = R.moves(run)[(seed + g) % R.moves(run).length]; R.place(run, m.r, m.c); run.hearts = 30;
    }
  }
});
t('a trap is marked: an X there does not stop the line, or makes it', () => {
  const run = page({ foe: [O(0, 0), O(0, 3)] }, '.OO.', '....', '....', '....'), f = (r, c) => { const x = R.threats(run, { r, c }); return [x.lines.map(cellsOf), !!x.trap]; };
  eq(R.threats(run).lines.map(cellsOf), ['0,0 0,1 0,2 0,3']); eq(f(0, 3), [['0,0 0,1 0,2'], true], 'one end of four leaves three'); eq(f(2, 2), [['0,0 0,1 0,2 0,3'], false], 'that is not a trap, that is not looking');
});
t('a bluff is not given away: every mask that could be the real one is shown', () => {
  const run = page({ subject: 'drama', foe: [Object.assign(O(0, 2, 'mask'), { fake: true }), O(2, 2, 'mask')] }, 'OO..', '....', 'OO..', '....'), f = R.threats(run); eq(f.marks.map((m) => m.i), [0, 1]); eq(f.lines.map(cellsOf).sort(), ['0,0 0,1 0,2', '2,0 2,1 2,2']);
});
t('a rattled O never finishes a line, not even together with the one that lands after it', () => {
  for (let seed = 1; seed <= 200; seed++) { const run = page({ seed, foe: [O(0, 0), O(1, 1)] }, '..O.', '....', '...O', '....'); const f = R.threats(run, { r: 0, c: 0 }), ev = R.place(run, 0, 0); eq([f.lines, all(ev, 'foeLine')], [[], []], 'seed ' + seed); }
});

section('One tap, one total');
t('R.tapTotal adds up lines, links, copies and pastes, and the records remember the same number', () => {
  const run = wet(page({}, 'XX.', '...', '...'), [0, 0, 2], [0, 1, 2], [0, 2, 2]); run.duel.mem.popRocks = 1; const ev = R.place(run, 0, 2), sum = all(ev, 'score').reduce((n, e) => n + e.damage, 0); ok(all(ev, 'score').length > 3); eq([R.tapTotal(ev), run.stats.bestHit, run.stats.firstHit, run.duel.topTap], [sum, sum, sum, sum]);
  const w = page(Object.assign({ foe: [O(0, 2)] }, own('whoopee')), 'OO.', '...', '...'); eq([R.tapTotal(R.place(w, 2, 2)), w.stats.bestHit], [0, 0], 'a Whoopee Cushion is not a hit of yours');
});
t('small numbers never look like the end of the world, and the biggest thing you did all day never looks like nothing', () => {
  const S = R.step(page({ hp: 60 }, '...', '...', '...')); eq([30, 52, 230, 2600].map((n) => S.tier(n)), [0 + S.tier(30), 2, 3, 5]); ok(S.tier(30) <= 1); S.D.foe.hpMax = 1e6; eq([S.tier(50000)], [3], 'a new best'); S.run.stats.bestHit = 1e5; eq(S.tier(50000), 0); eq([0, 999, 1000, 5e4, 1e7].map((n) => { S.run.stats.bestHit = n; return R.wear(S.run); }), [0, 0, 1, 2, 4]);
});
t('what is wasted on a boss who is standing up runs out over the page', () => {
  const run = page({ subject: 'math', boss: true, hp: 100 }, 'XX..', '....', '....', '....'); wet(run, [0, 0, 2], [0, 1, 2], [0, 2, 2], [1, 3, 2]);
  const p = R.preview(run, 0, 2); eq([p.stands, p.lethal, p.landed], [true, false, 50], 'up to the notch and not further'); const ev = R.place(run, 0, 2); eq(all(ev, 'score').map((e) => !!e.rest).slice(0, 2), [false, true]); ok(has(ev, 'mark', (e) => e.src === 'bleed' && e.r === 1 && e.c === 3), 'the darkest neighbour first, and it bleeds through'); ok(B.inner(run.duel).filter((c) => (c.r || c.c > 2) && c.stain).length >= T.spill);
});

section('What it will cost');
t('cost and lethal: all of it, after everything you own has had its say', () => {
  const two = { foe: [O(0, 2), O(2, 2)], hearts: 5 }, rows = ['OO..', '....', 'OO..', '....'], f = (o, q) => { const x = R.threats(page(Object.assign({}, two, o), ...rows), q); return [x.cost, x.lethal]; };
  eq(f(), [2, false], 'the second line costs one more'); eq(f({}, { r: 0, c: 2 }), [1, false], 'one of them stopped'); eq(f({ hearts: 2 }), [2, true]); eq(f({ hearts: 2 }, { r: 0, c: 2 }), [1, false]);
  eq(f({ trinkets: ['gum'] }), [1, false], 'Gum'); const note = page(Object.assign({}, two, { hearts: 2, before: (r) => { r.pockets = ['doctorsNote']; } }), ...rows); eq([R.threats(note).cost, R.threats(note).lethal], [2, false], "a Doctor's Note saves you");
  const late = page({ hearts: 3 }, '...', '...', '...'); late.duel.bell = 0; late.duel.late = 1; eq([R.threats(late).cost, R.threats(late).lines], [2, []], 'the bell is part of it'); late.duel.late = 2; eq(R.threats(late).lethal, true);
  const cake = page({ foe: [O(0, 2)] }, 'OO.', '...', '...'); at(cake, 0, 0).sticker = 'cupcake'; eq(R.threats(cake).cost, 0, 'the Cupcake pays');
  const full = page({ hearts: 1, foe: [O(2, 2)] }, 'XOX', 'OXO', 'OX.'); full.duel.plan.places = []; eq([R.threats(full, { r: 2, c: 2 }).cost], [0], 'that one wins or clears'); const jam = page({ hearts: 1, foe: [O(2, 2)] }, 'XOX', 'XOO', 'OX.'); eq([R.threats(jam).cost, R.threats(jam).lethal], [T.pay.crumple, true], 'no room left: the page is crumpled, and that costs too');
  const win = page({ hp: 10, foe: [O(2, 2)], hearts: 1 }, 'XX.', '...', 'OO.'); eq([R.threats(win).lethal, R.threats(win, { r: 0, c: 2 }).lethal, R.threats(win, { r: 0, c: 2 }).cost], [true, false, 0], 'nobody hits back from under the desk');
  const mask = page({ subject: 'drama', foe: [O(0, 2, 'mask'), O(2, 2, 'mask')], hearts: 5 }, ...rows); mask.duel.plan.places[0].fake = true; eq([R.threats(mask).cost, R.threats(mask).lines.length, R.threats(mask).sure], [1, 2, true], 'two masks, one of them lies: the worst single case, not both'); B.wipe(at(mask, 0, 0)); eq([R.threats(mask).cost, R.threats(mask).sure], [1, false], 'and here it depends on which');
});
/* a knickknack that throws dice, for as long as a test needs one: every square of a hit comes back as an X 55 times in 100 */
const die = () => { R.TRINKETS.die = { id: 'die', name: 'Die', rarity: 'common', kind: 'passive', order: 0, styles: [], values: {}, text: () => '', afterClear(S, t, x) { x.cells.filter((c) => B.empty(c)).forEach((c) => { if (S.rng() < 0.55) S.addX(c, 'die'); }); } }; return () => { delete R.TRINKETS.die; }; };
t('a finger held on a square never finds out what luck is coming', () => {
  /* the same page with the dice in a hundred different places: what the page says about a square may only change by a line that the luck would add */
  let lucky = 0, extra = 0; const seen = new Set(), off = die();
  for (let k = 0; k < 160; k++) {
    const run = page({ foe: [O(1, 2)], trinkets: ['die', 'die', 'die'], hp: 40 }, 'XX..', 'OO..', 'XX..', 'X..O'); run.rng = 1000 + k * 7919; const f = R.threats(run, { r: 0, c: 2 }), p = R.preview(run, 0, 2), copy = JSON.parse(JSON.stringify(run)), ev = R.place(copy, 0, 2);
    ok(!f.sure && p.more && !p.sure); if (copy.duel.over === 'win') { lucky++; ok(f.lines.length && f.cost, 'the red line stays, whatever the dice are going to do'); } if (f.lines.length > 1) extra++; else seen.add(show([f.cost, f.lethal, f.lines, f.marks]));
    all(ev, 'foeLine').forEach((e) => e.lines.forEach((ln) => ok(f.lines.some((x) => show(x) === show(ln.cells)))));
  }
  ok(lucky > 20, 'and some of them were lucky: ' + lucky); eq(seen.size, 1, 'it always says the same'); return lucky + ' of 160 were lucky';
});
t('the preview knows how long the line is, and whether luck could add to it', () => {
  const off = die();
  const p = (o, r, c, ...rows) => { const x = R.preview(page(o, ...rows), r, c); return [x.length, x.more]; };
  eq(p({}, 0, 2, 'XX..', '....', '....', '....'), [3, false]); eq(p({}, 0, 2, 'XX.X', '....', '....', '....'), [4, false]); eq(p({}, 3, 3, 'XX..', '....', '....', '....'), [0, false], 'nothing to be longer than'); eq(p({ trinkets: ['die'] }, 0, 2, 'XX..', '....', '....', '....'), [3, true]); eq(p({ trinkets: ['die'], hp: 5 }, 0, 2, 'XX..', '....', '....', '....'), [3, false], 'more than dead is not more'); off();
  eq(p({ subject: 'art', twist: { cells: [{ r: 0, c: 0 }] } }, 0, 2, 'XX..', '....', '....', '....'), [3, false], 'where the picture is hung next is luck, but it adds nothing');
});

section('Stickers');
const stuck = (o, list, ...rows) => { const run = page(o, ...rows); list.forEach(([id, r, c]) => { at(run, r, c).sticker = id; }); run.stickers = list.map(([id, r, c]) => ({ id, r, c })); return run; };
const STICK = {
  goldStar() { const s = hit(stuck({}, [['goldStar', 0, 0]], ...H3), 0, 2); eq([s.press, s.damage, s.stickers], [2, 60, [{ id: 'goldStar', r: 0, c: 0 }]]); eq(hit(stuck({}, [['goldStar', 2, 0]], ...H3), 0, 2).press, 1, 'only through it'); },
  smiley() { const run = stuck({}, [['smiley', 0, 0]], 'XX..', '....', '....', '....'), ev = judged(run, () => R.place(run, 0, 2)); eq(run.candy, 11); ok(has(ev, 'sticker', (e) => e.what === 'candy')); [0, 1].forEach((c) => B.setMark(at(run, 0, c), 'X', { id: 60 + c })); calm(run); R.place(run, 0, 2); eq(run.candy, 11, 'once a page'); },
  wetSpot() {
    const run = R.newRun({ seed: 3 }); run.desk = []; run.stickers = [{ id: 'wetSpot', r: 1, c: 1 }]; seat(run, 'math'); R.startPage(run); ok(at(run, 1, 1).stain >= 2);
    const w = stuck({ foe: [O(2, 2)] }, [['wetSpot', 2, 0]], '...', '...', 'OO.'); at(w, 2, 0).stain = 5; judged(w, () => R.place(w, 0, 0)); eq(at(w, 2, 0).stain, 2, 'not even their eraser gets it dry');
  },
  skunk() {
    const z = stuck({ subject: 'myth', boss: true, special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }] } }, [['skunk', 0, 0]], 'XX..', '....', '....', '....'), ev = judged(z, () => R.place(z, 3, 3)); eq([at(z, 0, 0).m, at(z, 0, 1).m], ['X', null], 'not even lightning'); ok(has(ev, 'sticker', (e) => e.what === 'held'));
    for (let seed = 1; seed <= 40; seed++) { const run = R.newRun({ seed }); run.desk = []; run.stickers = [{ id: 'skunk', r: 1, c: 1 }]; run.period = 2; seat(run, 'math', { row: 3 }); R.startPage(run); run.duel.foe.hp = run.duel.foe.hpMax = 1e9; for (let g = 0; g < 8 && !run.duel.over; g++) { ok(!run.duel.plan.places.some((p) => p.r === 1 && p.c === 1), 'pencilled'); run.hearts = 30; judged(run, () => { const m = R.moves(run).filter((q) => q.r !== 1 || q.c !== 1); return R.place(run, m[g % m.length].r, m[g % m.length].c); }); } }
  },
  dino() { for (const subject of ['math', 'physics']) { const run = R.newRun({ seed: 3 }); run.desk = []; run.stickers = [{ id: 'dino', r: 1, c: 2 }]; run.period = 2; seat(run, subject); const ev = R.startPage(run); ok(has(ev, 'mark', (e) => e.who === 'X' && e.src === 'dino') && has(ev, 'sticker')); eq(at(run, subject === 'physics' ? 4 : 1, 2).m, 'X'); eq(at(run, 1, 2).sticker, 'dino', 'he stays where he is'); } },
  unicorn() { const run = stuck({}, [['unicorn', 1, 1]], ...blank4); eq(R.preview(run, 1, 1).pending, true); let ev = judged(run, () => R.place(run, 1, 1)); ok(!has(ev, 'turn')); ev = judged(run, () => R.place(run, 0, 0)); ok(has(ev, 'turn')); eq(count(run, 'X'), 2); B.wipe(at(run, 1, 1)); calm(run); ok(has(R.place(run, 1, 1), 'turn'), 'once a page'); },
  rainbow() {
    const run = stuck({}, [['rainbow', 0, 1]], 'X...', '....', '....', '....'); at(run, 0, 1).stain = 2; eq(R.preview(run, 0, 2).damage, 40); const ev = judged(run, () => R.place(run, 0, 2)); eq(get(ev, 'score').stickers, [{ id: 'rainbow', r: 0, c: 1 }]); eq([at(run, 0, 1).stain, at(run, 0, 1).m], [4, 'X'], 'and it soaks and bleeds like any other');
    eq(lines(['X.X', '...', '...']), []); const o = stuck({}, [['rainbow', 0, 1]], 'XOX', '...', '...'); eq(B.findLines(o.duel, 'X').length, 0, 'not with an O on it'); const lone = stuck({}, [['rainbow', 0, 1], ['goldStar', 1, 1]], '...', '...', '...'); eq(B.findLines(lone.duel, 'X').length, 0);
  },
  cupcake() { const run = stuck({ foe: [O(0, 2)] }, [['cupcake', 0, 0]], 'OO.', '...', '...'), ev = judged(run, () => R.place(run, 2, 2)); eq([get(ev, 'foeLine').damage, run.hearts, run.flawless], [0, 10, true]); ok(has(ev, 'sticker', (e) => e.what === 'free')); const two = stuck({ foe: [O(0, 0)] }, [['cupcake', 0, 1]], '.OO', 'O.X', 'O.X'); two.duel.foe.bite = 2; judged(two, () => R.place(two, 1, 1)); eq(two.hearts, 8, 'the other line is still due'); },
};
Object.keys(R.STICKERS).forEach((id) => t(R.STICKERS[id].name, () => { ok(STICK[id], 'no test for ' + id); ok(R.STICKERS[id].text.length <= 56 && R.STICKERS[id].name.length <= 12 && R.STICKERS[id].flavor, 'they stand three in a row on a phone'); STICK[id](); }));
t('their head start never lands on a sticker while there is anywhere else to sit', () => {
  for (let seed = 1; seed <= 150; seed++) { const run = R.newRun({ seed }); run.desk = []; run.period = 4; run.stickers = [{ id: 'rainbow', r: 2, c: 2 }, { id: 'goldStar', r: 1, c: 1 }, { id: 'unicorn', r: 3, c: 3 }]; seat(run, ['math', 'physics', 'art'][seed % 3], { row: seed % 4 }); const ev = R.startPage(run), lead = all(ev.slice(0, ev.findIndex((e) => e.t === 'turn')), 'mark', (e) => e.who === 'O'); eq(lead.length, R.pageSpec(run).lead); lead.forEach((e) => ok(!at(run, e.r, e.c).sticker, 'seed ' + seed)); }
  const all9 = R.newRun({ seed: 2 }); all9.desk = []; all9.period = 2; all9.stickers = Array.from({ length: 16 }, (_, i) => ({ id: 'smiley', r: i >> 2, c: i % 4 })); seat(all9, 'math'); R.startPage(all9); eq(count(all9, 'O'), R.pageSpec(all9).lead, 'nowhere else');
});

/* ============================================================ the eight who never leave */
section('Detention');
/* a real page across from one of them, nothing put in by hand: enough hearts, a foe who can take it. Until src/rules/detention.js is there a stand-in without a trick sits in the chair, and these wait */
function jail(id, seed, o = {}) {
  const run = R.newRun({ seed }); run.desk = []; run.period = o.period || 2; seat(run, id, { kind: 'detention', row: o.row === undefined ? 1 : o.row }); run.heartsMax = run.hearts = 300; run.candy = 20; R.startPage(run); run.duel.foe.hp = run.duel.foe.hpMax = 1e6; run.duel.bell = 99; return run;
}
const written = (id) => (R.SUBJECTS[id] && !R.SUBJECTS[id].standIn ? '' : 'DETENTION.' + id), trick = (id, name, fn) => later(name, fn, written(id));
/* these tricks are about what is loaded: played by the heart, not one tap at a time like the rest of this file */
const heart = (fn) => () => { const was = T.hold; T.hold = HEART; try { fn(); } finally { T.hold = was; } };
/* an X that hits nobody, on a square that passes the test */
const soft = (run, test) => R.moves(run).find((m) => !R.preview(run, m.r, m.c).damage && (!test || test(m))), taps = (run, m) => R.place(run, m.r, m.c), bruise = (run, share) => { const S = R.step(run); S.strike(Math.ceil(run.duel.foe.hpMax * share), 'ctrlV'); S.close(); run.duel.standing = false; };
trick('brick', 'Brick takes a candy for a turn that does not hurt him, two for the next, then three, then hearts, and all the candy comes back, and more, when he is beaten', () => {
  const run = jail('brick', 3), plain = R.pageSpec(run); let took = 0; for (let i = 0; i < 4; i++) { const c = run.candy, m = soft(run); if (!m) break; taps(run, m); took += c - run.candy; eq(c - run.candy, Math.min(3, i + 1), 'turn ' + (i + 1)); } if (soft(run)) { run.candy = 1; const h = run.hearts, m = soft(run), told = R.threats(run, m); taps(run, m); eq([run.candy, h - run.hearts], [0, told.cost], 'what is missing he takes in hearts'); ok(told.cost >= 2); run.candy = 9; bruise(run, 0.01); const m2 = soft(run); if (m2) { taps(run, m2); eq(run.candy, 9, 'hurt'); eq(run.duel.plan.twist.n, 1, 'and he starts again'); } } ok(took >= 3); const c = run.candy; bruise(run, 0.1); ok(plain.bite >= 1);
  run.duel.foe.hp = 1; const w = jail('brick', 4), was = w.candy; for (let i = 0; i < 3; i++) taps(w, soft(w)); const gone = was - w.candy; w.duel.foe.hp = 0; w.duel.over = 'win'; const back = R.finishPage(w).events.concat([]).filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0), other = (() => { const x = jail('percy', 4); x.duel.foe.hp = 0; x.duel.over = 'win'; const e = R.finishPage(x).events; return e.filter((q) => q.t === 'candy').reduce((n, q) => n + q.delta, 0); })(); ok(back > other + gone - 1, `he took ${gone} and gave back ${back - other}`); void c;
});
trick('twins', 'Ida and Ada write everything twice, once in the mirror; take either square and both are lost', () => {
  for (let seed = 1; seed <= 12; seed++) { const run = jail('twins', seed), D = run.duel, n = D.size.cols, p = D.plan.places, mirror = (a, b) => (a.r === b.r && a.c === n - 1 - b.c) || (a.c === b.c && a.r === D.size.rows - 1 - b.r); ok(p.length === 2 * T.solo.pairs, 'they write'); p.forEach((a) => ok(p.some((b) => mirror(a, b)), 'no mirror for ' + a.r + ',' + a.c)); const a = p.find((q) => q.c !== n - 1 - q.c); if (!a || !R.canPlace(run, a.r, a.c)) continue; const before = count(run, 'O'), ev = thisTurn(taps(run, a)); ok(!has(ev, 'mark', (e) => e.who === 'O' && p.some((b) => b !== a && b.pair === a.pair && b.r === e.r && b.c === e.c)), 'the other one was written all the same'); void before; }
});
trick('gwen', 'Gwen closes a row or a column every turn: you may write there, and it costs 2 hearts, also when the pen does it', () => {
  heart(() => { const run = jail('gwen', 3), D = run.duel; B.inner(D).forEach((c) => { if (c.m) B.wipe(c); }); D.plan.places = []; D.plan.twist = { id: 'gwen', cost: 2, col: 3, lanes: [{ col: 3 }], cells: [] }; [0, 1, 2].forEach((c) => B.setMark(at(run, 1, c), 'X', { id: 900 + c })); at(run, 1, 0).m = null; B.wipe(at(run, 1, 0)); B.setMark(at(run, 1, 0), 'X', { id: 903 }); const w = R.stroke(run, []).ways.map((q) => [q.to.c, q.cost]).sort(); eq(w, [[0, 0], [3, 2]], 'this way it is free, that way it is not'); const h = run.hearts; R.strike(run, [R.stroke(run, []).ways.find((q) => q.to.c === 3).id]); eq(h - run.hearts, 2); })();
  let tried = 0; for (let seed = 1; seed <= 12; seed++) { const run = jail('gwen', seed), tw = run.duel.plan.twist, shut = (m) => (tw.row !== undefined && tw.row !== null ? m.r === tw.row : m.c === tw.col); ok(tw.row !== undefined || tw.col !== undefined, 'nothing is closed: ' + show(tw)); const a = soft(run, shut), b = soft(run, (m) => !shut(m)), cost = (m) => { const x = clone(run), told = R.threats(x, m).cost, h = x.hearts; taps(x, m); eq(h - x.hearts, told, 'and the page says so before'); return h - x.hearts; }; if (!a || !b || R.threats(run).lines.length) continue; tried++; eq(cost(a), 2, 'in the closed ' + (tw.row !== undefined ? 'row' : 'column')); eq(cost(b), 0, 'elsewhere'); } ok(tried > 3);
});
trick('grout', 'Mr. Grout mops a row or a column every third turn, and says so two turns ahead', () => {
  const run = jail('grout', 5), seen = [], told = []; for (let i = 0; i < 12; i++) { B.inner(run.duel).forEach((c) => { if (!c.hole) c.stain = 4; }); told.push(clone(run.duel.plan.twist)); const m = soft(run) || R.moves(run)[0]; taps(run, m); if (run.duel.over) break; const { rows, cols } = run.duel.size, dry = (list) => list.every((c) => c.hole || !c.stain), r = [...Array(rows).keys()].find((k) => dry(B.rowCells(run.duel, k))), c = [...Array(cols).keys()].find((k) => dry(B.colCells(run.duel, k))); seen.push(r !== undefined ? 'r' + r : c !== undefined ? 'c' + c : ''); }
  const when = seen.map((x, i) => (x ? i : -1)).filter((i) => i >= 0); ok(when.length >= 3, show(seen)); when.slice(1).forEach((x, i) => eq(x - when[i], 3, 'every third turn: ' + show(seen))); when.forEach((i) => { const say = (tw) => tw && (tw.row !== undefined && tw.row !== null ? 'r' + tw.row : tw.col !== undefined && tw.col !== null ? 'c' + tw.col : ''); if (i >= 1) eq([say(told[i]), say(told[i - 1])], [seen[i], seen[i]], 'shown on this turn and the one before'); });
});
trick('kyle', 'Kyle changes what counts every third turn, and the next rule is on the board', () => {
  const run = jail('kyle', 6), seen = []; for (let i = 0; i < 13; i++) { const tw = run.duel.plan.twist; ok(['any', 'slant', 'four', 'double', 'swap'].includes(tw.rule) && tw.next !== tw.rule && tw.in >= 1, show(tw)); seen.push(tw.rule + '>' + tw.next + ' ' + tw.in); const m = soft(run) || R.moves(run)[0]; taps(run, m); if (run.duel.over) break; const now = run.duel.plan.twist; if (tw.in > 1) eq([now.rule, now.next, now.in], [tw.rule, tw.next, tw.in - 1]); else eq(now.rule, tw.next, 'what was on the board'); } ok(new Set(seen.map((x) => x.split('>')[0])).size >= 3, seen.join(', '));
  let tried = 0; for (let seed = 1; seed <= 40 && tried < 3; seed++) { const x = jail('kyle', seed); for (let g = 0; g < 9 && x.duel.plan.twist.rule !== 'slant' && !x.duel.over; g++) taps(x, soft(x) || R.moves(x)[0]); if (x.duel.over || x.duel.plan.twist.rule !== 'slant') continue; B.inner(x.duel).forEach((c) => { if (c.m) B.wipe(c); }); [0, 1].forEach((c) => B.setMark(at(x, 0, c), 'X', { id: 9000 + c })); eq(R.preview(x, 0, 2).damage, 0, 'only diagonals'); B.wipe(at(x, 0, 1)); B.setMark(at(x, 1, 1), 'X', { id: 9009 }); ok(R.preview(x, 2, 2).damage > 0, 'a diagonal'); tried++; } ok(tried, 'only diagonals never came');
});
trick('nibbles', 'Mr. Nibbles is on the page, waddles one square a turn, eats what is there, and nobody can write under him', () => {
  const run = jail('nibbles', 7), spot = () => B.inner(run.duel).filter((c) => !c.m && !c.hole && !c.blocked && !R.canPlace(run, c.r, c.c)); let was = null, eaten = 0; for (let i = 0; i < 12 && !run.duel.over; i++) { const s = spot(); eq(s.length, 1, 'where is he, turn ' + run.duel.turn); if (was) ok(Math.abs(s[0].r - was.r) <= 1 && Math.abs(s[0].c - was.c) <= 1, 'one square'); was = { r: s[0].r, c: s[0].c }; const ev = taps(run, soft(run) || R.moves(run)[0]); if (has(ev, 'destroy')) eaten++; run.hearts = 300; } ok(eaten, 'in twelve turns he has eaten nothing');
});
trick('percy', 'Percy copies you: his next O goes exactly opposite', () => { let tried = 0; for (let seed = 1; seed <= 20; seed++) { const run = jail('percy', seed), { rows, cols } = run.duel.size, m = soft(run, (q) => { const o = at(run, rows - 1 - q.r, cols - 1 - q.c); return !(o.r === q.r && o.c === q.c) && B.empty(o); }); if (!m) continue; taps(run, m); if (run.duel.over) continue; const o = at(run, rows - 1 - m.r, cols - 1 - m.c); if (!B.empty(o)) continue; tried++; ok(run.duel.plan.places.some((p) => p.r === o.r && p.c === o.c), `X at ${m.r},${m.c}, and he writes at ${show(run.duel.plan.places)}`); } ok(tried > 8, 'tried ' + tried); });
trick('grout', 'and marks go with the ink, loaded or not', heart(() => { const run = jail('grout', 5); for (let i = 0; i < 9; i++) { const p = run.duel.plan.twist; if (p.in === 1) { const cells = p.cells.map((c) => at(run, c.r, c.c)); cells.forEach((c, k) => { if (!c.m) B.setMark(c, 'X', { id: 800 + k }); else c.m = 'X'; }); const ev = R.canHold(run) ? R.hold(run) : (taps(run, R.moves(run)[0]), R.hold(run)); ok(has(ev, 'destroy', (e) => e.src === 'grout')); ok(p.cells.every((c) => at(run, c.r, c.c).m !== 'X' && !at(run, c.r, c.c).stain)); return; } taps(run, soft(run) || R.moves(run)[0]); } ok(false, 'never'); }));
trick('kyle', 'O = X: a line of both is loaded, and it is his as well if you leave it there', heart(() => { let n = 0; for (let seed = 1; seed <= 40 && n < 3; seed++) { const x = jail('kyle', seed); Object.assign(x.duel.tw, { rule: 'swap', next: 'any', left: 3 }); x.duel.plan.twist = { id: 'kyle', rule: 'swap', next: 'any', in: 3, cells: [] }; x.duel.plan.places = []; B.inner(x.duel).forEach((c) => { if (c.m) B.wipe(c); }); ['X', 'O', 'O'].forEach((m, c) => B.setMark(at(x, 0, c), m, { id: 700 + c })); eq(R.loaded(x).n, 1); ok(R.threats(x, { r: 2, c: 3 }).lines.length, 'and the page says so'); const h = x.hearts; taps(x, { r: 2, c: 3 }); R.hold(x); ok(x.hearts < h); n++; } }));
trick('percy', 'and the X the pen leaves is the last one', heart(() => { const run = jail('percy', 2), D = run.duel; B.inner(D).forEach((c) => { if (c.m) B.wipe(c); }); [0, 1, 2].forEach((c) => B.setMark(at(run, 0, c), 'X', { id: 900 + c })); D.plan.places = []; D.foe.wit = 0; taps(run, { r: 2, c: 1 }); const w = R.stroke(run, []).ways.find((q) => q.to.c === 3); R.strike(run, [w.id]); eq(D.plan.twist.cells, [{ r: 0, c: 3 }, { r: 3, c: 0 }]); }));
trick('moe', 'and loaded lines wake Moe too: they tremble', heart(() => { const run = jail('moe', 9, { row: 3 }), D = run.duel; let k = 900, n = 0; for (; n < 6 && !D.foe.enraged; n++) { B.inner(D).forEach((c) => { if (c.m) B.wipe(c); }); [0, 1, 2].forEach((c) => B.setMark(at(run, 0, c), 'X', { id: ++k })); taps(run, { r: 2, c: n % 4 }); R.hold(run); ok(D.eraser === null || D.foe.enraged, 'he has no eraser in his sleep'); } eq(n, 4, 'four of them'); eq(D.plan.places.length, 3); bruise(run, 0.55); eq(D.foe.eraser, 3, 'the other eye'); }));
trick('moe', 'Moe sleeps until a quarter of his health is gone, and then he writes three a turn', () => { const run = jail('moe', 9, { row: 3 }); for (let i = 0; i < 4; i++) { eq(run.duel.plan.places.length, 0, 'asleep, turn ' + run.duel.turn); taps(run, soft(run)); } bruise(run, 0.2); taps(run, soft(run)); eq(run.duel.plan.places.length, 0, 'a fifth is not a quarter'); bruise(run, 0.1); taps(run, soft(run) || R.moves(run)[0]); eq(run.duel.plan.places.length, Math.min(3, R.moves(run).length), 'awake'); });
trick('timmy', 'Timmy has no trick at all', () => { ok(!R.SUBJECTS.timmy.special, 'and nothing special either'); });

section('Moves and their levels');
t('a level makes its own move stronger, by what the sheet says, and no other', () => {
  const at1 = (o, r, c, ...rows) => { const e = hit(page(o, ...rows), r, c); return [e.ink, e.press]; }, plus = (id, level) => { const a = R.moveAt(id, 1), b = R.moveAt(id, level); return [b.ink - a.ink, b.press - a.press]; };
  const CASES = { straight: [0, 2, 'XX..', '....', '....', '....'], slant: [2, 2, 'X...', '.X..', '....', '....'], long: [0, 3, 'XXX.', '....', '....', '....'], double: [0, 0, '.XX.', 'X...', 'X...', '....'] };
  every(Object.keys(CASES), (id) => { const [r, c, ...rows] = CASES[id], plain = at1({}, r, c, ...rows); Object.keys(CASES).concat('strike', 'steal').forEach((other) => { const got = at1({ moves: { [other]: 4 } }, r, c, ...rows), inside = other === id || (id === 'double' && other === 'straight'), [ink, press] = plus(other, 4), k = id === 'double' && other === 'straight' ? 2 : 1, lines = id === 'double' ? 2 : 1; eq(got, inside ? [plain[0] + ink * k, plain[1] + press * k * lines] : plain, id + ' with a level 4 ' + other); }); });
  const wetPage = (moves) => all(R.place(wet(page({ moves }, ...H3), [0, 0, 2], [0, 1, 2], [0, 2, 2]), 0, 2), 'score'), a = wetPage({}), b = wetPage({ strike: 3 }); ok(a.length === b.length && a.length > 1); eq([b[0].press, b[0].ink], [a[0].press, a[0].ink], 'the first blow is no Strike-Through'); ok(b[1].press === a[1].press + plus('strike', 3)[1] && b[1].ink >= a[1].ink + plus('strike', 3)[0], 'every link after it is');
});
t('a Steal: no damage, but the next hit gets ink', () => { const run = page({ foe: [O(2, 2)] }, 'XX.', '...', '...'), ev = R.place(run, 2, 2); ok(!has(ev, 'score') && has(ev, 'rattled')); B.marks(run.duel, 'O').forEach(B.wipe); calm(run); const s = hit(run, 0, 2); eq([STEAL, s.ink, s.press], [10, 30 + STEAL, 1]); calm(run); [0, 1].forEach((c) => B.setMark(at(run, 1, c), 'X', { id: 700 + c })); const e = hit(run, 1, 2); eq([e.ink, e.press], [30, 3], 'once: only the streak is left'); });
t('the tally says which moves are in it', () => { const s = hit(page({ moves: { straight: 3, double: 2 } }, '.XX', 'X..', 'X..'), 0, 0), n = s.tally.filter((e) => e.move); eq(n.map((e) => [e.move, e.level, e.n]).sort(), [['double', 2, 1], ['straight', 3, 2]]); ok(n.every((e) => e.label === R.MOVES[e.move].name)); eq(R.replay(s.tally), { ink: s.ink, press: s.press, damage: s.damage }); });

section('What you brought, in a fight');
const quietly = (o, ...rows) => page(Object.assign({ foe: [] }, o), ...rows);
t('Grandpa\'s Fountain Pen: ink comes through at every second layer', () => { const go = (kit) => { const run = wet(quietly({ kit }, ...H3), [0, 0, 3]); eq([R.soak(run), R.bleedEvery(run), R.primed(run, 0, 0)], kit === 'grandpa' ? [1, 2, true] : [2, 3, false]); return all(R.place(run, 0, 2), 'mark', (e) => e.src === 'bleed').length; }; eq([go('grandpa'), go('backpack')], [1, 0]); });
t('a live frog: nobody writes under it, it hops where it said, and it eats an O when you score through it', () => {
  for (let seed = 1; seed <= 30; seed++) { const run = R.newRun({ seed, kit: 'frog' }); run.desk = []; run.period = 2; seat(run, 'math', { row: 3 }); R.startPage(run); run.duel.foe.hp = run.duel.foe.hpMax = 1e9; for (let g = 0; g < 7 && !run.duel.over; g++) { const f = clone(run.duel.mem.frog), to = clone(run.duel.mem.frogTo); ok(Math.abs(f.r - to.r) <= 1 && Math.abs(f.c - to.c) <= 1, 'one square a turn'); ok(!run.duel.plan.places.some((p) => p.r === f.r && p.c === f.c), 'pencilled under the frog'); const m = R.moves(run)[(g * 3 + seed) % R.moves(run).length], ev = thisTurn(R.place(run, m.r, m.c)); ok(!has(ev, 'mark', (e) => e.who === 'O' && e.r === f.r && e.c === f.c), 'written under the frog'); run.hearts = 24; if (!run.duel.over && !at(run, to.r, to.c).hole) eq(run.duel.mem.frog, to, 'seed ' + seed); } }
  const run = quietly({ kit: 'frog' }, 'XX..', '....', '...O', '...O'); run.duel.mem.frog = { r: 0, c: 0 }; run.duel.mem.frogTo = { r: 0, c: 0 }; R.place(run, 0, 2); eq(count(run, 'O'), 1);
});
t('a broken arm: +1 press for everybody who has signed it', () => { const run = quietly({ kit: 'cast' }, ...H3); run.mem.cast = 3; eq(hit(run, 0, 2).press, 4); const w = quietly({ kit: 'cast', hp: 1 }, ...H3); R.place(w, 0, 2); R.finishPage(w); eq(w.mem.cast, 1, 'signed'); });
t('a little brother: every third turn an X right next to your last one', () => { const run = quietly({ kit: 'brother' }, ...blank4), seen = []; for (let i = 0; i < 7; i++) { const m = R.moves(run).find((q) => !(q.r + q.c & 1) && q.r !== 1) || R.moves(run)[0], ev = R.place(run, m.r, m.c), his = get(ev, 'mark', (e) => e.src === 'kit_brother'); if (his) { seen.push(run.duel.turn); ok(Math.abs(his.r - m.r) < 2 && Math.abs(his.c - m.c) < 2, 'next to it'); } calm(run); B.marks(run.duel, 'O').forEach(B.wipe); } eq(seen, [3, 6]); });
t('Dad\'s Toolbox: every gadget has one more use', () => { const n = (kit) => page({ kit, trinkets: ['eraser', 'fork'] }).duel.charges, a = n('backpack'), b = n('toolbox'); eq([b.eraser, b.fork], [a.eraser + 1, a.fork + 1]); });
t('Halloween leftovers: press for the candy you hold', () => eq([0, 7, 8, 28].map((candy) => hit(quietly({ kit: 'halloween', candy }, ...H3), 0, 2).press), [1, 1, 2, 4]));
t('a cold: every other turn a square gets darker', () => { const run = quietly({ kit: 'cold' }, ...blank4), before = () => B.inner(run.duel).reduce((n, c) => n + c.stain, 0), seen = []; for (let i = 0; i < 5; i++) { const m = R.moves(run)[(i * 7) % R.moves(run).length], was = before(), ev = R.place(run, m.r, m.c); if (!has(ev, 'score')) seen.push([run.duel.turn, before() > was]); calm(run); } ok(seen.length > 2); seen.forEach(([turn, dark]) => eq(dark, turn % 2 === 0, 'turn ' + turn)); });
t('your twin: two X\'s on the first turn of every fight', () => { const run = R.newRun({ seed: 4, kit: 'twin' }); run.desk = []; seat(run, 'math'); R.startPage(run); eq(run.duel.placesLeft, 2); const m = R.moves(run); ok(!has(R.place(run, m[0].r, m[0].c), 'turn')); ok(has(R.place(run, m[1].r, m[1].c), 'turn')); eq(run.duel.placesLeft, 1); });

section('Contraband, in a fight');
const use = (run, id, target) => judged(run, () => { const ev = R.usePocket(run, id, target || {}); ok(ev.length, id + ' does nothing'); return ev; }), POCKET = {
  juiceBox() { const run = quietly({ pockets: ['juiceBox'], hearts: 5 }, ...blank4); use(run, 'juiceBox'); eq(run.hearts, 13); },
  stinkBomb() { const run = page({ pockets: ['stinkBomb'], foe: [O(0, 0), O(1, 1)] }, ...blank4); use(run, 'stinkBomb'); eq(run.duel.plan.places, []); const ev = thisTurn(R.place(run, 3, 3)); eq([count(run, 'O'), has(ev, 'rattled')], [0, false], 'they write nothing'); ok(run.duel.plan.places.length, 'and go on after that'); },
  whiteOut() { const run = quietly({ pockets: ['whiteOut'] }, 'OXO.', 'O...', '....', '....'); eq(R.pocketTargets(run, 'whiteOut').length, 4, 'two rows, two columns'); use(run, 'whiteOut', { row: 0 }); eq(board(run).slice(0, 2), ['.X..', 'O...']); },
  energyDrink() { const run = quietly({ pockets: ['energyDrink'] }, ...blank4); use(run, 'energyDrink'); eq(run.duel.placesLeft, 3); ok(!has(R.place(run, 0, 0), 'turn') && !has(R.place(run, 1, 2), 'turn') && has(R.place(run, 3, 1), 'turn')); },
  waterBalloon() { const run = quietly({ pockets: ['waterBalloon'] }, '2...', '....', '....', '....'), ev = use(run, 'waterBalloon', { r: 0, c: 0 }); eq([[0, 0], [0, 1], [1, 0], [1, 1], [2, 2]].map(([r, c]) => at(run, r, c).stain), [4, 2, 2, 2, 0]); ok(has(ev, 'mark', (e) => e.src === 'bleed' && !e.r && !e.c), 'what was nearly there comes through'); },
  paperPlane() { const run = quietly({ pockets: ['paperPlane'] }, 'X..O', '....', '....', '....'); use(run, 'paperPlane', { from: { r: 0, c: 3 }, to: { r: 3, c: 0 } }); eq([at(run, 0, 3).m, at(run, 3, 0).m], [null, 'O']); },
  highlighter() { const run = quietly({ pockets: ['highlighter'] }, 'XX..', '....', 'XX..', '....'); use(run, 'highlighter'); eq(R.preview(run, 0, 2).press, 3, 'and the preview knows'); eq(hit(run, 0, 2).press, 3); calm(run); eq(hit(run, 2, 2).press, 1 + T.streakPress, 'once'); },
  popRocks() { const go = (id) => { const run = wet(quietly({ pockets: [id] }, ...H3), [0, 0, 2], [0, 1, 2], [0, 2, 2]); if (id === 'popRocks') use(run, id); return all(R.place(run, 0, 2), 'score').length; }; eq(go('popRocks'), go('juiceBox') + 2, 'two more links'); },
  loadedDie() { const run = page({ pockets: ['loadedDie'], foe: [O(0, 0), O(1, 1)] }, ...blank4), ev = use(run, 'loadedDie'); eq([all(ev, 'rattled').length, run.duel.plan.places], [2, []]); ok(count(run, 'O') <= 2); ok(!has(thisTurn(R.place(run, 3, 3)), 'mark', (e) => e.src === 'foe'), 'they have written already'); },
  doctorsNote() { const run = page({ pockets: ['doctorsNote'], hearts: 1, foe: [O(0, 2)] }, 'OO.', '...', '...'); eq(R.pocketTargets(run, 'doctorsNote'), []); judged(run, () => R.place(run, 2, 2)); eq([run.hearts, run.duel.over, run.pockets], [1, null, []]); const two = page({ hearts: 1, foe: [O(0, 2)] }, 'OO.', '...', '...'); R.place(two, 2, 2); eq(two.duel.over, 'loss', 'without it'); },
};
Object.keys(R.CONTRABAND).forEach((id) => t(R.CONTRABAND[id].name, () => { ok(POCKET[id], 'no test for ' + id); POCKET[id](); }));

section('The red pen');
/* a fight played badly against somebody too strong, with the tape running, until it is lost */
function taped(seed, careless) {
  const run = R.newRun({ seed }), rng = U.rng(seed), who = Object.keys(R.SUBJECTS).filter((id) => !R.SUBJECTS[id].solo); let tape = []; run.desk = []; run.period = 1 + (seed % 4); const id = who[(seed * 7) % who.length];
  if (id === 'principal') run.period = 5; seat(run, id, { kind: id === 'principal' || seed % 3 === 0 ? 'boss' : 'class', row: seed % 4 }); run.hearts = 6 + (seed % 9); R.startPage(run); run.duel.foe.hp = run.duel.foe.hpMax = Math.round(40 + rng() * 220);
  for (let g = 0; g < 60 && !run.duel.over; g++) { const a = R.bots.greedy(run), b = a.type === 'place' && rng() < careless ? Object.assign({ type: 'place' }, rng.pick(R.moves(run))) : a; if (b.type === 'place') { tape.push({ run: JSON.stringify(run), r: b.r, c: b.c }); tape = tape.slice(-8); } R.bots.apply(run, b); }
  return run.duel.over === 'loss' ? { run, tape } : null;
}
t('R.hindsight only ever says what is true', () => {
  const seen = {}; let n = 0;
  for (let seed = 1; seed <= 40 * SLOW || (seed < 400 && !(seen.win && seen.alive)); seed++) {
    const d = taped(seed, 0.35); if (!d) continue; const p = R.hindsight(d.tape), D = d.run.duel; n++; seen[p.kind] = (seen[p.kind] || 0) + 1; eq([p.left, p.max, p.foe], [D.foe.hp, D.foe.hpMax, D.foe.name]); ok(p.note.length > 10 && p.note.length < 90 && !/undefined|NaN/.test(p.note), p.note); ok(p.page.cells.length === p.page.rows * p.page.cols);
    let st = null, steps = 0; do { st = R.hindsight.step(d.tape, st); steps++; } while (!st.done); eq(st.pen, p, 'a turn at a time'); ok(steps <= 10);
    if (p.r !== null) { const q = JSON.parse(d.tape[d.tape.length - 1 - p.back].run), ev = R.place(q, p.r, p.c); eq(p.took, q.duel.plan && JSON.parse(d.tape[d.tape.length - 1 - p.back].run).duel.plan.places.some((x) => x.r === p.r && x.c === p.c)); if (p.kind === 'alive') ok(q.duel.over !== 'loss' && !p.back); else { eq(q.duel.over, 'win'); eq(R.tapTotal(ev), p.damage); eq(p.need, JSON.parse(d.tape[d.tape.length - 1 - p.back].run).duel.foe.hp); ok((p.kind === 'win') === !p.back); } }
    if (p.kind === 'close') ok(p.top >= p.left); if (p.kind === 'bell') eq(d.run.duel.lostTo, 'bell');
  }
  ok(seen.win && seen.alive, show(seen)); return n + ' lost pages: ' + Object.entries(seen).map(([k, v]) => k + ' ' + v).join(', ');
});
t('and nothing at all about a page that was won, or never played', () => { eq(R.hindsight([]), null); const run = page({ hp: 10 }, ...H3); eq(R.hindsight([{ run: JSON.stringify(run), r: 0, c: 2 }]), null); });

/* ============================================================ random days: laws that must always hold */
section('Bots');
t('greedy takes the kill, and blocks a line that would end the day', () => {
  eq(R.bots.greedy(page({ hp: 30 }, 'XX.', '...', 'OO.')), { type: 'place', r: 0, c: 2 });
  eq(R.bots.greedy(page({ hearts: 1, foe: [O(2, 2)] }, 'X..', '...', 'OO.')), { type: 'place', r: 2, c: 2 });
});
t('thoughtful takes the kill, blocks, and sees a fork', () => {
  eq(R.bots.thoughtful(page({ hp: 30 }, 'XX.', '...', 'OO.')), { type: 'place', r: 0, c: 2 });
  eq(R.bots.thoughtful(page({ hearts: 1, foe: [O(2, 2)] }, 'X..', '...', 'OO.')), { type: 'place', r: 2, c: 2 });
});
t('chaotic only ever makes legal moves', () => { for (let s = 0; s < 50; s++) { const run = page({ seed: s + 1 }), a = R.bots.chaotic(run); ok(a.type === 'gadget' || R.canPlace(run, a.r, a.c)); } });
done();

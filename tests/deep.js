/* The key, its pieces, the tape for it, and the way down: bun tests/deep.js. Who waits in the basement is not the matter here: anybody will do (T.deep) */
'use strict';
const { R, U, test, eq, ok, done, sit } = require('./lab.js'), T = R.TUNING, json = JSON.stringify;
/* the same helpers as in run.js */
const day = (have = {}, o = {}) => { const run = R.newRun(Object.assign({ seed: 7, kit: 'nothing' }, o)); run.desk = []; run.slots = 5; for (const id in have) { run.trinkets.push(id); run.grades[id] = have[id]; } run.candy = 50; run.tv++; return run; };
const enter = (run, node) => { Object.assign(run.map.rows[0][0], { pay: null, foe: null }, node); return R.walk(run, run.map.rows[0][0].id); };
const beat = (run) => { sit(run, { rows: 3, cols: 3 }); run.duel.over = 'win'; run.duel.foe.hp = 0; return R.finishPage(run); };
const people = () => ({ foes: ['grout', 'gym', 'myth'], fights: [0, 1, 2].map((i) => ({ rows: 7, cols: 7, hp: 1000 * (i + 1), bite: 3, os: 1, lead: 1, wit: 0, sees: 0 })) });
const inDeep = (fn) => { const was = T.deep; T.deep = people(); try { fn(); } finally { T.deep = was; } };
/* the principal has just been beaten, with so many pieces and so much tape */
const passed = (o, have) => { const run = day(have || {}, { seed: 5 }); Object.assign(run, { period: 5, shards: [2, 3, 4], tape: 3 }, o); R.unfold(run); run.at = '2b'; run.trail = ['1b', '2b']; R.walk(run, '3b'); beat(run); return run; };

test('three strips of tape a day: from the bosses of periods 2, 3 and 4, and from nobody else', () => { eq([T.tapeFrom, T.key.tape], [[2, 3, 4], 3]); for (const id in R.EVENTS) { const run = day({ ruler: 1, eraser: 1 }, { lost: { id: 'fork' } }); run.lost = { id: 'stamp', grade: 0 }; const E = R.EVENTS[id]; for (const q of Object.values(E.choices(run, E.deal ? E.deal(run, U.rng(1)) : {}))) ok(!q.gives.some((x) => x.kind === 'tape'), id); } });
test('a piece of the key lies on every floor from the second on: with one of those one has to beat, never behind the first door, and everybody can get to it if anybody can', () => {
  let all = 0; for (let seed = 0; seed < 80; seed++) for (let p = 1; p < 8; p++) { const run = R.newRun({ seed, pieces: true }); run.summer = p > 5; run.period = p; R.unfold(run); const L = run.map.rows.flat().filter((n) => n.shard); eq(L.length, [2, 3, 4].includes(p) ? 1 : 0, 'period ' + p); if (!L.length) continue;
    ok(L[0].row > 0 && ['class', 'detention'].includes(L[0].kind)); const from = (n) => run.map.rows[0].filter((a) => R.routes(run.map).some((w) => w[0] === a && w.includes(n))).length, best = Math.max(...run.map.rows.flat().filter((n) => n.row && ['class', 'detention'].includes(n.kind)).map(from)); eq(from(L[0]), best); if (best === run.map.rows[0].length) all++; }
  ok(all > 200, all + ' of 240 can be reached from every door'); const a = R.newRun({ seed: 3 }); a.period = 2; R.unfold(a); ok(!a.map.rows.flat().some((n) => n.shard), 'nobody has to understand it on his first day');
});
test('whoever has it is tougher, and gives it up when he is beaten. It is found once', () => {
  const run = day({}, { seed: 2 }); run.period = 2; const plain = enter(run, { kind: 'class', foe: 'myth', pay: 'candy' }) && R.pageSpec(run).hp, node = R.here(run); node.shard = true; ok(Math.abs(R.pageSpec(run).hp / plain - T.key.hp) < 0.01); beat(run); eq([run.shards, run.desk.filter((q) => q.kind === 'shard')], [[2], [{ kind: 'shard', n: 1, why: 'class' }]]); while (run.desk.length) R.take(run); eq(R.phase(run), 'map'); eq(run.shards, [2]);
});
test('the principal leaves half a key. It hangs round your neck: no slot, not for sale, not to be taped', () => {
  const five = { ruler: 0, eraser: 1, stamp: 2, carbon: 0, apple: 0 }, run = passed({ shards: [], tape: 2 }, five); eq([run.trinkets.length, R.used(run), R.room(run, 'whoopee'), R.canSell(run, 'brokenKey'), R.canTape(run, 'brokenKey', 'ruler')], [6, 5, 'full', false, false]); eq(R.spots(run)[5], { ids: ['brokenKey'], free: true }); eq(R.canTapeNew(run, 'whoopee', 'brokenKey'), false); ok(R.canTape(run, 'ruler', 'stamp'), 'the tape is still good for something else'); eq(R.canMend(run), false);
});
test('nobody is let into a basement where nobody is', () => { const was = T.deep; T.deep = { foes: [], fights: [] }; try { const run = passed(); eq(R.canMend(run), false); eq(R.take(run, 'mend'), []); eq(R.phase(run), 'desk'); } finally { T.deep = was; } });
test('three pieces, three strips and the half: it can be mended, and not with anything less', () => inDeep(() => {
  for (const o of [{ tape: 2 }, { shards: [2, 3] }, { shards: [], tape: 0 }]) { const run = passed(o), was = json(run); eq([R.canMend(run), R.take(run, 'mend'), json(run) === was], [false, [], true], json(o)); R.take(run); eq(run.over, 'victory'); }
  const run = passed({ tape: 4, hearts: 5 }, { ruler: 3, eraser: 1 }), ev = (ok(R.canMend(run)), R.take(run, 'mend')); eq([run.tape, run.shards, run.trinkets, run.deep, run.over, run.map.rows.map((r) => r[0].foe), run.map.boss], [1, [], ['ruler', 'eraser', 'skeletonKey'], true, null, ['grout', 'gym', 'myth'], 'myth']); ok(ev.some((e) => e.t === 'tape' && e.delta === -3)); ok(run.hearts > 5, 'and gets his breath back'); while (run.desk.length) R.take(run); eq([R.phase(run), R.ways(run).map((n) => n.id)], ['map', ['1d']]);
}));
const down = (have, o) => { const run = passed(o, have); R.take(run, 'mend'); while (run.desk.length) R.take(run); return run; }, next = (run) => { R.walk(run, R.ways(run)[0].id); return R.pageSpec(run); };
test('three fights, one below the other. The second one leaves a hat, and with it everything gets a grade better', () => inDeep(() => {
  const run = down({ ruler: 3, eraser: 1, stamp: 0 }); eq(next(run).hp, 1000 * ((R.person('grout').page || {}).hp || 1)); beat(run); while (run.desk.length) R.take(run); eq([run.over, run.grades.eraser], [null, 1]); next(run); beat(run); const hat = run.desk.find((q) => q.kind === 'hat'); eq([hat.ids, run.grades.eraser, run.grades.stamp, run.grades.ruler, run.grades.skeletonKey], [['eraser', 'stamp', 'skeletonKey'], 2, 1, 3, 1]);
  while (run.desk.length) R.take(run); eq(R.phase(run), 'map'); next(run); beat(run); eq([run.over, run.cleaned, R.phase(run), R.canStay(run)], ['victory', true, 'victory', true]); ok(R.summary(run).cleaned); ok(R.enterSummer(run)); eq([run.deep, run.period, run.trinkets.includes('skeletonKey'), run.trinkets.includes('brokenKey'), run.map.rows.length], [false, 6, true, false, 6]);
}));
test('whoever falls down there has won the day all the same, and goes home', () => inDeep(() => {
  const run = down({ ruler: 0 }); next(run); R.startFight(run); run.hearts = 0; run.duel.over = 'loss'; const f = R.finishPage(run); eq([f.won, run.over, R.phase(run), R.summary(run).won, R.summary(run).cleaned, R.canStay(run), R.enterSummer(run)], [false, 'victory', 'victory', true, false, false, false]);
}));
test('put down and picked up again anywhere down there', () => inDeep(() => { const run = down({ ruler: 0 }), same = (r) => eq(json(R.mend(JSON.parse(json(r)))), json(r)); same(run); next(run); same(run); R.startFight(run); same(run); const lost = JSON.parse(json(run)); lost.map = null; eq(R.mend(lost).map, run.map, 'the floor plan can be drawn again'); same(passed()); }));
test('a day from before there were any pieces goes on as if nothing had happened', () => { const run = R.newRun({ seed: 9 }); for (const k of ['shards', 'passed', 'deep', 'cleaned']) delete run[k]; const m = R.mend(run); eq([m.shards, m.passed, m.deep, m.cleaned], [[], false, false, false]); const v = passed(); v.over = 'victory'; v.desk = []; v.trinkets = []; v.grades = {}; v.passed = false; ok(R.enterSummer(v)); eq(v.trinkets, ['brokenKey'], 'and a summer always has its key'); });
/* ------------------------------------------------------------ the basement door: R.guarded, R.atDoor, R.openDoor and run.opened */
const states = (run) => [R.guarded(run), R.atDoor(run), !!run.opened], again = (run) => R.mend(JSON.parse(json(run)));
test('Mr. Grout guards the door until he is beaten and his desk is empty. Then it can be opened, once, and it stays open', () => inDeep(() => {
  const run = down({ ruler: 1 }); eq(states(run), [true, false, false], 'he stands in front of it'); eq(R.openDoor(run), false); next(run); eq(states(run), [true, false, false], 'before the fight'); R.startFight(run); eq([states(run), R.openDoor(run)], [[true, false, false], false], 'in the middle of it');
  beat(run); eq([R.phase(run), states(run), R.openDoor(run)], ['desk', [false, false, false], false], 'his things are still on the desk'); while (run.desk.length) R.take(run); eq(states(run), [false, true, false], 'the door'); eq(states(again(run)), [false, true, false], 'closed in the middle of the film: it is shown again');
  eq([R.openDoor(run), states(run), R.openDoor(run)], [true, [false, false, true], false]); eq(states(again(run)), [false, false, true], 'and whoever has seen it does not see it again'); next(run); beat(run); while (run.desk.length) R.take(run); eq(states(run), [false, false, true]); next(run); eq(states(run), [false, false, true]);
}));
test('a day from before there was a door: whoever is past him is past it, whoever is not has him before him', () => inDeep(() => {
  const old = (run) => { const r = JSON.parse(json(run)); delete r.opened; return R.mend(r); }, run = down({ ruler: 1 }); eq(states(old(run)), [true, false, false], 'on the way to him'); next(run); eq(states(old(run)), [true, false, false], 'before him'); R.startFight(run); eq(states(old(run)), [true, false, false], 'in the middle of it');
  beat(run); while (run.desk.length) R.take(run); eq(states(old(run)), [false, false, true], 'just beaten: the map was lit already'); R.openDoor(run); next(run); eq(states(old(run)), [false, false, true], 'at the second one'); const up = day({}); eq([states(old(up)), old(up).opened], [[false, false, false], false], 'nobody is down there');
}));
test('there is no door for whoever is not down there, and none in the summer after it', () => inDeep(() => {
  const up = passed(); eq([states(up), R.openDoor(up)], [[false, false, false], false]); const run = down({ ruler: 1 }); for (let i = 0; i < 3; i++) { if (R.atDoor(run)) R.openDoor(run); next(run); beat(run); while (run.desk.length) R.take(run); } eq(run.over, 'victory'); ok(R.enterSummer(run)); eq([run.deep, states(run)], [false, [false, false, false]]);
}));
done();

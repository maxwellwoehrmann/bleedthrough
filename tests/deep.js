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
test('the bag shows how much of the key there is, and only from the day after the principal has lost', () => {
  eq([R.keyBits(day({}, { seed: 2 })), R.keyBits({ ...day({}, { seed: 2 }), shards: undefined })], [null, null]); let here = 0, gone = 0;
  for (let seed = 0; seed < 30; seed++) {
    const run = R.newRun({ seed, pieces: true }), at = () => R.keyBits(run).at.join(' '); run.desk = []; eq([at(), R.keyBits(run).n, R.keyBits(run).all, R.keyBits(run).head], ['later later later', 0, 3, false]); run.period = 2; R.unfold(run); eq(at(), 'here later later', 'seed ' + seed);
    /* any way up. As long as one can still get to it, it is there, and not one room longer */
    const L = run.map.rows.flat(), on = (n) => n.shard || n.to.some((id) => on(L.find((q) => q.id === id))); let n = run.map.rows[0][seed % run.map.rows[0].length]; while (n) { run.at = n.id; run.trail.push(n.id); const ahead = n.to.some((id) => on(L.find((q) => q.id === id))); eq(at(), (ahead ? 'here' : 'gone') + ' later later', `seed ${seed}, ${n.id}`); if (ahead) here++; else gone++; if (n.shard) { run.door = true; eq(at(), 'here later later', 'in front of their door'); run.door = false; run.shards = [2]; eq([at(), R.keyBits(run).n], ['mine later later', 1]); run.shards = []; } n = n.to.length ? L.find((q) => q.id === n.to[seed % n.to.length]) : null; }
  }
  ok(here > 20 && gone > 20, here + ' ' + gone); const run = passed({ shards: [2, 4] }); eq(R.keyBits(run), { at: ['mine', 'gone', 'mine'], from: [2, 3, 4], n: 2, all: 3, head: true }); const all = passed({}); eq(R.keyBits(all).n, 3); R.take(all, 'mend'); eq(R.keyBits(all), null, 'it is whole');
});
test('the sheet with the key comes after every win over him, whatever is missing, and says what. Only homework has none', () => inDeep(() => {
  for (const [shards, tape, have] of [[[], 0, [false, false, false]], [[3], 1, [false, true, false]], [[2, 3, 4], 2, [true, true, true]], [[2, 4], 3, [true, false, true]], [[2, 3, 4], 5, [true, true, true]]]) for (const pieces of [true, false]) {
    const run = passed({ shards, tape, pieces }), was = json(run), q = R.keySheet(run); eq(q, { have, from: [2, 3, 4], tape: Math.min(3, tape), need: 3, all: R.canMend(run) }); eq(q.all, shards.length === 3 && tape >= 3); eq(json(run), was, 'it only looks'); R.take(run); eq([run.over, R.keySheet(run)], ['victory', null]); }
  eq(R.keySheet(passed({ daily: '2027-01-02' })), null); eq(R.keySheet(day({ ruler: 1 })), null, 'not before he is beaten'); const run = passed(); R.take(run, 'mend'); eq(R.keySheet(run), null, 'it is whole'); }));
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
/* the real ones. What gives hearts back between Eddie's last breath and the first turn of the one below him: [who, how many] */
const under = (have, o = {}) => { const run = day(have, { seed: o.seed || 5, kit: o.kit || 'nothing' }); run.slots = 9; if (o.taped) run.taped = [o.taped]; Object.assign(run, { period: 5, shards: [2, 3, 4], tape: 3 }); R.unfold(run); run.at = '2b'; run.trail = ['1b', '2b']; R.walk(run, '3b'); beat(run); R.take(run, 'mend'); while (run.desk.length) R.take(run); return run; };
const win = (run) => { R.walk(run, R.ways(run)[0].id); R.startFight(run); run.duel.over = 'win'; run.duel.foe.hp = 0; return R.finishPage(run).events; };
const after = (have, o) => {
  const run = under(have, o), got = [], hear = (ev) => ev.forEach((e) => { if (e.t === 'heart') got.push([e.src, e.delta]); }); win(run); while (run.desk.length) R.take(run); eq(R.ways(run).map((n) => n.foe), ['eddie']); run.hearts = 3; const max = run.heartsMax; hear(win(run)); ok(run.desk.some((q) => q.kind === 'hat')); eq(run.desk.filter((q) => q.kind === 'hearts'), [], 'no paper says so either');
  while (run.desk.length) hear(R.take(run)); hear(R.walk(run, R.ways(run)[0].id)); hear(R.startFight(run)); eq([R.here(run).foe, run.duel.turn], ['corruption', 1]); eq([run.hearts, run.heartsMax >= max], [3 + got.reduce((n, q) => n + q[1], 0), true]); if (!got.some((q) => q[0] === 'kit_spurt')) eq(run.heartsMax, max, 'a better grade does not make anybody larger'); return got;
};
const things = Object.keys(R.TRINKETS).filter((id) => id !== 'skeletonKey' && id !== 'brokenKey');      // the key is there anyway
test('nobody gets hearts back for Corrupted Eddie: not from him, not from his hat, not on the way down', () => {
  const healers = []; for (const id of things) for (const g of [0, 2]) { const got = after({ [id]: g }); if (got.length) { eq(got.map((q) => q[0]), [id]); ok(/^Win a fight: .* back\.$/.test(R.text(null, id, { grade: g })), id + ' has promised it'); healers.push(id); } } eq([...new Set(healers)], ['apple'], 'only what says on its card that you get some when you win');
  const kits = []; for (const kit in R.KITS) { const got = after({}, { kit }); if (got.length) kits.push([kit, got[0][0]]); } eq(kits, [['spurt', 'kit_spurt']], 'and whoever grows with every fight');
});
test('the same with a full bag: whatever comes back is written on something you carry', () => {
  const rng = U.rng(12); for (let k = 0; k < 60; k++) { const have = {}; while (Object.keys(have).length < 6) have[things[Math.floor(rng() * things.length)]] = Math.floor(rng() * 4); const got = after(have, { seed: k + 1 }); ok(got.every((q) => q[0] === 'apple'), json(have) + json(got)); }
  const owed = under({ nurseNote: 0 }); win(owed); while (owed.desk.length) R.take(owed); R.walk(owed, R.ways(owed)[0].id); R.startFight(owed); owed.hearts = 3; owed.duel.mem.nurseNote = { used: 1, owed: 2 }; owed.duel.over = 'win'; owed.duel.foe.hp = 0; eq(R.finishPage(owed).events.filter((e) => e.t === 'heart').map((e) => [e.src, e.delta]), [['nurseNote', 2]], 'the nurse owes you some for the last three O\'s');
  const a = 'hotPotato', b = 'lastStraw'; eq(R.synergyOf(a, b), 'hearts'); eq(after({ [a]: 1, [b]: 1 }, { taped: [a, b] }), [[a, 2]], 'two under one strip of tape can promise it as well'); eq(after({ [a]: 1, [b]: 1 }), []);
});
test('his hat is on your head from the moment you put it on, down there and all summer. Not before, and nobody else has it', () => {
  const run = under({ ruler: 0 }); eq(R.hatted(run), false); win(run); while (run.desk.length) R.take(run); eq(R.hatted(run), false, 'the janitor has none'); win(run); eq([run.desk.some((q) => q.kind === 'hat'), R.hatted(run)], [true, false], 'it lies on the desk'); while (run.desk.length) R.take(run); eq(R.hatted(run), true);
  eq(R.hatted(R.mend(JSON.parse(json(run)))), true, 'put down and picked up again'); R.walk(run, R.ways(run)[0].id); R.startFight(run); eq(R.hatted(run), true, 'a look at the map in the middle of it'); run.duel.over = 'win'; run.duel.foe.hp = 0; R.finishPage(run); eq([run.cleaned, R.hatted(run)], [true, true]); ok(R.enterSummer(run)); eq([run.deep, R.hatted(run)], [false, true]);
  const at = (n) => { const q = under({ ruler: 0 }), L = q.map.rows.map((r) => r[0].id); q.trail = L.slice(0, n); q.at = n ? L[n - 1] : null; return q; }; eq([0, 1, 2, 3].map((n) => R.hatted(at(n))), [false, false, true, true], 'a day that begins below him'); const lost = at(1); R.walk(lost, R.ways(lost)[0].id); eq(R.hatted(lost), false, 'at his door'); R.startFight(lost); eq(R.hatted(lost), false); lost.duel.over = 'loss'; lost.hearts = 0; R.finishPage(lost); eq(R.hatted(lost), false);
  const v = passed(); while (v.desk.length) R.take(v); ok(R.enterSummer(v)); eq([R.hatted(v), R.hatted(null), R.hatted({})], [false, false, false]);
});
done();

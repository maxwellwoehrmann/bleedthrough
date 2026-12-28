/* What comes of two knickknacks that say the same word and share a strip of tape (src/rules/synergy.js).   bun tests/synergy.js */
const BT = require('./load.js'), R = BT.Rules;
module.exports = ({ test, eq, ok }) => {
  const IDS = Object.keys(R.TRINKETS).filter((id) => !R.gone || !R.gone(id)), ALL = Object.keys(R.SYNERGIES);
  R.SUBJECTS.nobody = R.SUBJECTS.nobody || { id: 'nobody', title: 'Nobody', student: 'Nobody', boss: 'NOBODY', twist: { name: '', text: '' }, say: {} };
  /* two that do nothing at all, except that they belong together: so that only the synergy is seen */
  const dummy = (id) => (R.TRINKETS[id] = { id, name: id, rarity: 'common', kind: 'passive', styles: [], values: {}, text: () => '', flavor: '', order: 1 });
  dummy('dumbA'); dummy('dumbB'); const real = { of: R.synergyOf, all: R.synergies };
  /* a fight against nobody, with one synergy at one grade */
  function start(key, g, n = 4, o = {}) {
    const run = R.newRun({ seed: o.seed || 7, kit: 'nothing' }), old = [R.here, R.phase, R.pageSpec]; run.desk = []; run.hearts = run.heartsMax = 60; run.hearts = 40; run.trinkets = ['dumbA', 'dumbB']; run.grades = { dumbA: g, dumbB: g }; run.taped = [['dumbA', 'dumbB']];
    const v = {}, q = R.SYNERGIES[key].values; for (const k in q) v[k] = q[k].v[g]; run.syn = [{ id: key, pair: ['dumbA', 'dumbB'], g, v }]; R.synergies = (r) => r.syn || [];
    R.here = () => ({ foe: 'nobody', id: 1, kind: 'class', row: 0 }); R.phase = () => 'page'; R.pageSpec = () => Object.assign({ rows: n, cols: n, hp: 1e6, bite: 1, os: 0, boss: false }, o.spec); try { run.events = R.startFight(run); } finally { [R.here, R.phase, R.pageSpec] = old; } return run;
  }
  const marks = (run, m) => run.duel.cells.filter((c) => c.m === m).length, V = (key, g, k = 'n') => R.SYNERGIES[key].values[k].v[g], write = (run, map) => { map.trim().split(/\s+/).join('').split('').forEach((s, i) => { run.duel.cells[i].m = s === '.' ? null : s; run.duel.cells[i].k = s === 'X' ? 'x' : null; }); const S = R.step(run); S.refresh(); S.close(); return run; };

  test('the words a card is about are the ones that are lettered', () => { IDS.forEach((id) => R.keysOf(id, 3).forEach((k) => ok(R.SYNERGIES[k], `${id}: ${k}`))); IDS.forEach((id) => [1, 2, 3].forEach((g) => ok(R.keysOf(id, g - 1).every((k) => R.keysOf(id, g).includes(k)), id + ': a better grade takes no word away'))); });
  test('two that share a word do something, two that do not, do not, and the order does not matter', () => {
    let n = 0, some = 0; IDS.forEach((a, i) => IDS.slice(i + 1).forEach((b) => { n++; const q = R.synergyOf(a, b), A = R.keysOf(a, 0), B = R.keysOf(b, 0); eq(q, R.synergyOf(b, a), a + ' and ' + b); eq(!!q, A.some((k) => B.includes(k)), a + ' and ' + b); if (q) some++; })); ok(some / n > 0.2 && some / n < 0.5, `${some} of ${n}: neither never nor always`);
    const found = new Set(IDS.flatMap((a) => IDS.map((b) => R.synergyOf(a, b)))); ALL.forEach((k) => ok(found.has(k), k + ' can be found')); eq(R.synergyOf('ruler', 'ruler'), null);
  });
  test('it is as good as the lesser of the two, and there is none without tape', () => {
    const run = R.newRun({ seed: 3, kit: 'nothing' }), [a, b] = IDS.flatMap((x) => IDS.map((y) => [x, y])).find(([x, y]) => x < y && R.synergyOf(x, y) === 'ink'); run.trinkets = [a, b]; run.grades = { [a]: 3, [b]: 1 }; run.taped = []; eq(R.synergies(run).length, 0); run.taped = [[a, b]]; const q = R.synergies(run); eq([q.length, q[0].id, q[0].g, q[0].v.n], [1, R.synergyOf(a, b, run), 1, V(q[0].id, 1)]); eq(R.bondOf(a, b), q[0].id);
  });
  test('Double Dip and Heavy Hand: the button knows it too', () => [0, 3].forEach((g) => {
    const plain = R.worth(write(start('candy', g), 'XXX. .... .... ....')), ink = write(start('ink', g), 'XXX. .... .... ....'), press = write(start('press', g), 'XXX. .... .... ....'); eq(R.worth(ink).ink - plain.ink, 3 * V('ink', g)); eq(R.worth(press).press - plain.press, V('press', g));
    for (const run of [ink, press]) { const w = R.worth(run), e = R.go(run).find((q) => q.t === 'go'); eq(e.damage, w.damage, 'what the button says'); ok(e.parts.some((p) => String(p.id).startsWith('syn_')), 'it stands in the sum'); }
  }));
  test('Long Division: only for four and more', () => { eq(R.worth(write(start('line', 1, 5), 'XXX.. ..... ..... ..... .....')).press, R.presses(3)); eq(R.worth(write(start('line', 1, 5), 'XXXX. ..... ..... ..... .....')).press, R.presses(4) + V('line', 1)); });
  test('Bright Idea: every line you light is INK for every GO! from then on', () => [0, 3].forEach((g) => {
    const n = V('lit', g), run = write(start('lit', g, 5), 'XX... ..... ..... ..... X....'); eq(R.worth(run).ink, 0); let ev = R.place(run, 0, 2); eq(ev.filter((e) => e.t === 'pop' && e.syn === 'lit').map((e) => e.text), ['+' + n]); eq(R.worth(run).ink, 30 + n); R.hold(run);
    write(run, 'XXX.. ..... ..... ..... X....'); R.place(run, 0, 3); eq(R.worth(run).ink, 40 + n, 'a line that gets longer is the same line'); R.hold(run); write(run, 'XXXX. X.... ..... ..... .....'); R.place(run, 2, 0); eq(R.worth(run).ink, 60 + 2 * n, 'another one is another one');
    const w = R.worth(run), e = R.go(run).find((q) => q.t === 'go'); eq(e.damage, w.damage, 'what the button says'); ok(e.parts.some((p) => String(p.id).startsWith('syn_')), 'it stands in the sum'); write(run, 'XXX.. ..... ..... ..... .....'); ok(R.worth(run).ink >= 30 + 2 * n, 'and it stays after a GO!');
  }));
  test('Bright Idea: before you write it down the button knows it, and what a chain lights by itself does not count', () => {
    const run = write(start('lit', 0, 5), 'XX... ..... ..... ..... .....'), n = V('lit', 0), w = R.whatif(run, 0, 2).worth; R.place(run, 0, 2); eq([w.ink, w.total], [30 + n, R.worth(run).total]); const m = 'lamp/dumbA+dumbB'; eq(run.duel.mem[m], 1); const S = R.step(run); S.blowing = true; run.duel.lit = []; S.refresh(true); eq(run.duel.mem[m], 1);
  });
  test('Straightedge and Extra Credit: both say lit, and that is what they are about. A day that has them taped already goes on with it', () => {
    R.synergyOf = real.of; R.synergies = real.all; for (const [a, b] of [['straightedge', 'extraCredit'], ['extraCredit', 'straightedge'], ['stringLights', 'magnifier'], ['glowStick', 'discoBall']]) eq(R.synergyOf(a, b), 'lit', a + ' and ' + b); eq(R.synergyOf('straightedge', 'ruler'), 'line');
    const run = R.newRun({ seed: 11, kit: 'nothing' }); run.trinkets = ['straightedge', 'extraCredit']; run.grades = { straightedge: 1, extraCredit: 2 }; run.taped = [['straightedge', 'extraCredit']]; run.tv++; const old = JSON.parse(JSON.stringify(run)); ok(!JSON.stringify(old).includes('"lit"'), 'nothing in a day says what a pair does'); const day = R.mend(old); eq(R.synergies(day).map((q) => [q.id, q.g]), [['lit', 1]]); let k = 0, a, at = R.phase(day); while ((a = R.bots.careful(day)) && k++ < 200) { R.bots.apply(day, a); if (day.duel && day.duel.mem['lamp/straightedge+extraCredit']) break; } ok(day.duel && day.duel.mem['lamp/straightedge+extraCredit'] > 0, `from ${at} on, ${k} steps, and it never lit`);
  });
  test('Spilled Water and Group Project: before the first X', () => [0, 3].forEach((g) => { eq(start('soak', g, 5).duel.cells.filter((c) => c.soak >= 2).length, V('soak', g)); eq(marks(start('extra', g, 5), 'X'), V('extra', g)); }));
  test('The Quiet Game: never two turns in a row, and what did not work is not used up', () => {
    const run = start('hold', 3, 5, { spec: { os: 1 } }), seen = []; for (let k = 0; k < 9; k++) { write(run, 'XX... ..... ..... ..... .....'); R.place(run, 0, 2); const n = marks(run, 'O'); R.hold(run); seen.push(marks(run, 'O') === n ? 1 : 0); } ok(!seen.join('').includes('11'), seen.join('')); eq(seen.reduce((a, b) => a + b, 0), V('hold', 3), 'all of them, a turn apart: ' + seen.join(''));
  });
  test('The Quiet Game: the first HOLDs of a fight, and no more', () => {
    const run = start('hold', 0, 5, { spec: { os: 1 } }); let quiet = 0; for (let k = 0; k < 3; k++) { write(run, 'XX... ..... ..... ..... .....'); R.place(run, 0, 2); ok(run.duel.choosing, 'a line is lit'); const n = marks(run, 'O'); R.hold(run); if (marks(run, 'O') === n) quiet++; } eq(quiet, 1);
  });
  test('Finders Keepers: the first O they write', () => { const run = start('theirs', 0, 5, { spec: { os: 1 } }); R.place(run, 2, 2); if (run.duel.choosing) R.hold(run); eq([marks(run, 'O'), marks(run, 'X')], [0, 2]); const L = R.moves(run)[0]; R.place(run, L.r, L.c); if (run.duel.choosing) R.hold(run); eq(marks(run, 'O'), 1, 'the second one is theirs'); });
  test("Slammed Door: every GO! rubs out O's", () => [0, 3].forEach((g) => { const run = write(start('go', g, 5), 'XXX.. ..... O.O.O ..... O.O.O'); R.go(run); eq(marks(run, 'O'), 6 - Math.min(6, V('go', g))); }));
  test('Allowance and Get Well Card: when they are down', () => [0, 3].forEach((g) => {
    const win = (key) => { const run = write(start(key, g, 4, { spec: { hp: 10 } }), 'XXX. .... .... ....'); R.step(run).fire('fightWon', {}); return run; }, a = win('candy'), b = win('hearts'), c = win('ink'); eq(a.candy - c.candy, V('candy', g)); eq(b.hearts - c.hearts, V('hearts', g));
  }));
  test('nothing breaks when everybody is taped to somebody', () => {
    R.synergyOf = real.of; R.synergies = real.all; for (let seed = 1; seed < 30; seed++) { const run = R.newRun({ seed, kit: 'nothing' }), L = IDS.slice(seed * 2, seed * 2 + 4); if (L.length < 4) break; run.trinkets = L.slice(); L.forEach((id) => (run.grades[id] = seed % 4)); run.taped = [[L[0], L[1]], [L[2], L[3]]]; const S = R.synergies(run); S.forEach((q) => ok(R.loadout(run).byId['syn_' + q.id], q.id)); eq(JSON.stringify(R.mend(JSON.parse(JSON.stringify(run))).taped), JSON.stringify(run.taped)); }
  });
  delete R.TRINKETS.dumbA; delete R.TRINKETS.dumbB; R.synergies = real.all;
};

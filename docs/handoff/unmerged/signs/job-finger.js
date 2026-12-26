/* a finger rests: what they would do about it */
const show = async (o, want, pick, label) => { const got = P.find(Object.assign({ n: 4, seed: 'f', seeds: 60, want }, o)); if (!got) return console.log('nothing ' + label); const { run } = got, D = run.duel; BT.Board.open(run); BT.Light.set('write'); BT.Light.snap(); await P.go(0.4); const c = new Function('D', 'F', 'return ' + pick)(D, (r, c) => BT.Signs.foresee(run, r, c)); if (!c) return console.log('no square ' + label); BT.Board.rest({ r: c.r, c: c.c }); await P.go(0.6); P.snap(label); BT.Board.rest(null); };
const T = "e.t === 'turn' && !D.lit.length && D.turn > 3";
for (const n of [3, 5]) { await show({ foe: 'biology', n }, T + " && D.cells.filter((c) => c.k === 'mouse').length > 1", "D.cells.find((c) => !c.m && !c.shut && F(c.r, c.c).moved.length)", 'mouse runs ' + n);
await show({ foe: 'percy', n }, T, "D.cells.find((c) => !c.m && !c.shut && F(c.r, c.c).across !== undefined)", 'percy ' + n);
await show({ foe: 'lunch', n }, T, "D.cells.find((c) => !c.m && !c.shut && F(c.r, c.c).shut.length)", 'slop ' + n);
await show({ foe: 'math', n }, T + ' && D.signs[0].n === 4', "D.cells.find((c) => !c.m && !c.shut && F(c.r, c.c).turned.length)", 'the fifth ' + n);
await show({ foe: 'physics', n }, T, "D.cells.find((c) => !c.m && !c.shut && c.r === 0)", 'falls ' + n);
await show({ foe: 'music', n }, "D.signs.length && D.signs[0].n === 4", "D.cells.find((c) => !c.m && !c.shut)", 'loud ' + n); }

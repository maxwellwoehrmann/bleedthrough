/* the moments that are rare */
const T = [-1, 0.04, 0.1, 0.16, 0.24, 0.34, 0.46, 0.6]; const go = async (o, label, on, t) => { await P.scene(o.foe); const got = P.find(Object.assign({ n: 4, seed: 'v', hp: 4000, from: 2, seeds: 80 }, o)); if (!got) return console.log('nothing for ' + label); await P.film(got, label, on, t || T, LOOK); };
await go({ foe: 'physics', boss: true, hp: 700, want: "e.t === 'twist' && e.stage === 'fire' && e.up" }, 'physics up', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'lunch', boss: true, want: "e.t === 'twist' && e.stage === 'bite'" }, 'lunch bite', "e.t === 'twist' && e.stage === 'bite'", [-1, 0.02, 0.06, 0.12, 0.18, 0.24, 0.32, 0.44]);
await go({ foe: 'biology', boss: true, hp: 1500, always: 'hold', want: "e.t === 'twist' && e.stage === 'fire'" }, 'biology fire', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'geography', want: "e.t === 'twist' && e.stage === 'stuck' && e.side" }, 'geography stuck', "e.t === 'twist' && e.stage === 'stuck'");
await go({ foe: 'geography', boss: true, want: "e.t === 'twist' && e.stage === 'fire'" }, 'atlas drifts two', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'gym', want: "e.t === 'twist' && e.stage === 'fire' && e.cells.length" }, 'gym', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'astronomy', want: "e.t === 'twist' && e.stage === 'fire' && list.some((q) => q.t === 'rub' && q.cells[0].who === 'X')" }, 'star', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'myth', boss: true, want: "e.t === 'twist' && e.stage === 'stuck'" }, 'stuck: a GO! puts it off', "e.t === 'twist' && e.stage === 'stuck'");
await go({ foe: 'nibbles', want: "e.t === 'twist' && e.stage === 'fire'", from: 4 }, 'nibbles fire', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'literature', want: "e.t === 'twist' && e.stage === 'fly' && e.to", from: 4 }, 'crow takes an O', "e.t === 'twist' && e.stage === 'fly'");

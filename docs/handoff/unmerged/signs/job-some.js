const T = [-1, 0.02, 0.06, 0.1, 0.14, 0.2, 0.28, 0.4]; const go = async (o, label, on, t) => { await P.scene(o.foe); const got = P.find(Object.assign({ n: 4, seed: 'v', hp: 4000, from: 2, seeds: 80 }, o)); if (!got) return console.log('nothing for ' + label); await P.film(got, label, on, t || T, LOOK); };
await go({ foe: 'lunch', boss: true, want: "e.t === 'twist' && e.stage === 'bite'" }, 'lunch bite', "e.t === 'twist' && e.stage === 'bite'");
await go({ foe: 'nibbles', want: "e.t === 'twist' && e.stage === 'fire'", from: 4 }, 'nibbles fire', "e.t === 'twist' && e.stage === 'fire'");
await go({ foe: 'lunch', boss: true, want: "e.t === 'special' && list.some((q) => q.t === 'rub')" }, 'lunch eats', "e.t === 'special'", [-1, 0.3, 0.36, 0.42, 0.48, 0.54, 0.62, 0.74]);
await go({ foe: 'astronomy', want: "e.t === 'twist' && e.stage === 'fire'" }, 'star', "e.t === 'twist' && e.stage === 'fire'");

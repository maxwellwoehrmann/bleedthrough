/* What you bring from home and what is in your pockets (src/rules/kits.js).   bun tests/kits.js */
const BT = require('./load.js'), R = BT.Rules, U = BT.util;
const all = ({ test, eq, ok }) => {
  R.SUBJECTS.nobody = R.SUBJECTS.nobody || { id: 'nobody', title: 'Nobody', student: 'Nobody', boss: 'NOBODY', twist: { name: '', text: '' }, say: {} };
  function start(n, o = {}) {
    const run = R.newRun({ seed: o.seed || 7, kit: o.kit || 'nothing' }), old = [R.here, R.phase, R.pageSpec]; run.desk = []; run.slots = 9; for (const id in o.have) { run.trinkets.push(id); run.grades[id] = o.have[id]; } run.pockets = (o.pockets || []).slice(); run.tv++; Object.assign(run.mem, o.mem);
    R.here = () => ({ foe: 'nobody', id: 1, kind: 'class', row: 0 }); R.phase = () => 'page'; R.pageSpec = () => Object.assign({ rows: n, cols: n, hp: 1e6, bite: 3, os: 0, lead: 0, wit: 1, sees: 1, boss: false, solo: false }, o.spec); try { R.startFight(run); } finally { [R.here, R.phase, R.pageSpec] = old; } return run;
  }
  /* a page by hand: X O . and digits (free, so many layers deep) */
  function lab(map, o = {}) { const rows = map.trim().split(/\s+/), run = start(rows.length, o), D = run.duel; rows.join('').split('').forEach((s, i) => { const c = D.cells[i], m = /[XO]/.test(s) ? s : null; c.m = m; c.id = m ? D.nextId++ : 0; c.at = m ? ++D.seq : 0; c.k = null; c.soak = +s || 0; }); D.hand = ['x']; D.left = 1; const S = R.step(run); S.refresh(); if (o.look) { D.takes = 1; S.look(); } S.close(); return run; }
  const show = (run) => { const D = run.duel, out = []; for (let r = 0; r < D.size.rows; r++) out.push(D.cells.filter((c) => c.r === r).map((c) => c.m || '.').join('')); return out.join(' '); }, xs = (run) => run.duel.cells.filter((c) => c.m === 'X').length, os = (run) => run.duel.cells.filter((c) => c.m === 'O').length;
  const put = (run, r, c) => { const ev = R.place(run, r, c); ok(ev.length, 'can not write on ' + r + ',' + c); return ev; }, use = (run, id, tg) => { const ev = R.usePocket(run, id, tg || {}); ok(ev.length, id + ' does nothing'); ok(!run.pockets.includes(id), 'it is used up'); return ev; };
  const go = (run) => { const w = R.worth(run), ev = R.go(run), g = ev.find((e) => e.t === 'go'); if (w.sure) eq(g.damage, w.damage, 'the button says'); return Object.assign(ev, { go: g, links: ev.filter((e) => e.t === 'go').length }); };
  /* they write, whatever you do: the last free square is as good as any */
  const wait = (run) => { const L = R.moves(run), q = L[L.length - 1]; put(run, q.r, q.c); if (run.duel.choosing) R.hold(run); };

  test("Grandpa's Fountain Pen: right through at once", () => { const run = lab('XXX.  ....  ....  ....', { kit: 'grandpa' }); eq(run.heartsMax, R.TUNING.hearts.start - 5); go(run); eq([0, 1, 2, 3].map((i) => run.duel.cells[i].soak), [2, 2, 2, 1], 'the line right through, the rest of the row damp like always'); });
  test('A Live Frog: PRESS x2 where it sits, and they leave it alone', () => { const run = lab('XXX.  ....  ....  ....', { kit: 'frog' }); run.duel.mem.frog = 1; eq(go(run).go.press, 2); const b = lab('XXX.  ....  ....  ....', { kit: 'frog' }); b.duel.mem.frog = 9; eq(R.worth(b).press, 1); eq(R.step(b).open('O').length, 12); const was = b.duel.mem.frog; wait(b); ok(R.geo(4, 4).near[was].includes(b.duel.mem.frog), 'it hops one square'); });
  test('A Broken Arm: everybody signs', () => { const run = lab('XXX.  ....  ....  ....', { kit: 'cast', mem: { cast: 4 } }); eq(R.worth(run).ink, 54); const S = R.step(run); R.KITS.cast.afterWin(S); eq(run.mem.cast, 5); eq(R.KITS.cast.rest, false); });
  test('Your Little Brother: it stays his hand', () => {
    const run = lab('X...  ....  ....  ....', { kit: 'brother' }); for (let k = 0; k < 3; k++) wait(run); const L = R.moves(run), q = L[L.length - 1], ev = put(run, q.r, q.c).concat(run.duel.choosing ? R.hold(run) : []), his = ev.filter((e) => e.t === 'mark' && e.by === 'brother'); eq(his.length, 1, 'the event says so'); eq(ev.filter((e) => e.t === 'mark' && e.src === 'hand' && e.by).length, 0, 'yours is yours');
    const i = his[0].r * 4 + his[0].c, D = run.duel, of = (r) => r.duel.cells.map((c) => c.by || 0); eq([D.cells[i].m, D.cells[i].by, of(run).filter(Boolean).length], ['X', 'brother', 1]); const kept = JSON.parse(JSON.stringify(run)); eq(of(kept), of(run), 'a save keeps it');
    const S = R.step(run), to = D.cells.find((c) => !c.m && !c.shut); S.move([{ from: D.cells[i], to }], 'test'); eq([D.cells[i].by || null, to.by], [null, 'brother'], 'it goes along'); S.flip([to], 'O', 'test'); eq(to.by || null, null, 'an O is not his'); S.flip([to], 'X', 'test'); eq(to.by || null, null);
    const old = lab('XXX.  ....  ....  ....', { kit: 'brother' }); old.duel.cells.forEach((c) => { delete c.by; }); go(old); eq(old.duel.cells.filter((c) => c.by).length, 0, 'a save from before');
  });
  test('Your Little Brother: every fifth turn, next to yours, and candy', () => { const run = lab('X...  ....  ....  ....', { kit: 'brother' }); for (let k = 0; k < 3; k++) wait(run); eq([run.duel.turn, xs(run)], [4, 4]); wait(run); eq([run.duel.turn, xs(run)], [5, 6]); const had = run.candy, S = R.step(run); R.KITS.brother.afterWin(S); eq(run.candy, had - 1); });
  test("Dad's Toolbox: two gadgets, one more use of each", () => { for (let seed = 1; seed < 12; seed++) { const run = start(4, { kit: 'toolbox', seed }); eq(run.trinkets.length, 2); run.trinkets.forEach((id) => { eq(R.TRINKETS[id].kind, 'gadget'); eq(run.duel.charges[id], R.TRINKETS[id].values.uses.v[0] + 1); }); } eq(R.newRun({ kit: 'toolbox' }).slots, 4); });
  test('Halloween Leftovers: candy is ink', () => { const run = lab('XXX.  ....  ....  ....', { kit: 'halloween' }); eq(run.candy, 28); eq(R.worth(run).ink, 58); });
  test('A Cold: achoo, every third turn', () => { const run = lab('OO..  ....  ....  ....', { kit: 'cold' }); wait(run); eq(os(run), 2); wait(run); eq([run.duel.turn, os(run)], [3, 1]); eq(R.cure(run, 8), 4); });
  test('A Growth Spurt: two hearts for every win, a PRESS for every ten you have', () => {
    const run = lab('XXX.  ....  ....  ....', { kit: 'spurt' }), S = R.step(run); eq([run.hearts, run.heartsMax, R.worth(run).press], [15, 15, 2]); R.KITS.spurt.afterWin(S); eq([run.hearts, run.heartsMax], [17, 17]); run.hearts = 9; eq(R.worth(run).press, 1, 'whoever gets hurt shrinks'); run.heartsMax = run.hearts = 40; eq(R.worth(run).press, 5); eq(go(run).go.press, 5);
  });
  test('Your Twin: a row of X\'s in the first turn', () => { [3, 4, 5, 7].forEach((n) => eq(start(n, { kit: 'twin' }).duel.hand.length, n)); const run = start(3, { kit: 'twin' }); put(run, 0, 0); put(run, 0, 1); ok(!run.duel.choosing); put(run, 0, 2); ok(run.duel.choosing); R.go(run); eq(run.duel.hand.length, 1); });
  test('A Shoebox: rare, at A, and something else after a boss', () => { const run = R.newRun({ kit: 'shoebox', seed: 5 }), id = run.trinkets[0]; eq([R.TRINKETS[id].rarity, run.grades[id], R.canSell(run, id)], ['rare', 2, false]); const S = R.step(run); const lot = R.KITS.shoebox.bossDown(S, U.rng(3)); ok(run.trinkets.length === 1 && run.trinkets[0] !== id && run.grades[run.trinkets[0]] === 2); eq(lot, { kind: 'box', id: run.trinkets[0], was: id }); });
  test('A Shoebox is open: one sees from the first morning on what is in it', () => { const run = R.newRun({ kit: 'shoebox', seed: 5 }), id = run.trinkets[0]; eq(run.desk, [{ kind: 'box', id }]); eq(R.spots(run)[0], { ids: [id], box: true }); eq(R.KITS.shoebox.now(run), ['In it right now: ' + R.TRINKETS[id].name + '.']); R.take(run); eq(run.desk.length, 0);
    const old = R.mend(Object.assign(JSON.parse(JSON.stringify(run)), { box: { id, shut: true } })); eq(R.KITS.shoebox.now(old), ['In it right now: ' + R.TRINKETS[id].name + '.'], 'a day that began when the lid was still on'); });
  test('A Shoebox keeps the grade that has been paid for, and is never a copier with nobody to copy', () => { const run = R.newRun({ kit: 'shoebox', seed: 5 }), id = run.trinkets[0]; run.grades[id] = 3; R.KITS.shoebox.bossDown(R.step(run), U.rng(3)); eq(run.grades[run.trinkets[0]], 3); for (let s = 1; s < 200; s++) ok(R.newRun({ kit: 'shoebox', seed: s }).trinkets[0] !== 'photocopier'); });
  test('Nothing, a note, a backpack', () => { const a = R.newRun({ kit: 'nothing' }); eq([a.slots, a.candy, a.trinkets.length], [6, 0, 0]); const b = R.newRun({ kit: 'note' }); eq([b.excuses, b.heartsMax], [1, R.TUNING.hearts.start - 6]); eq(R.newRun({ kit: 'backpack' }).desk[0].ids.length, 3); });

  test('Juice Box: 7 hearts, also on the map', () => { const run = lab('...  ...  ...', { pockets: ['juiceBox'] }); eq(R.pocketTargets(run, 'juiceBox').length, 0, 'you feel fine'); run.hearts = 5; use(run, 'juiceBox'); eq(run.hearts, 12); });
  test('Stink Bomb: three turns without them, and no red pencils', () => {
    const run = lab('OO..  ....  ....  X...', { pockets: ['stinkBomb'], spec: { os: 1 }, look: true }); eq(run.duel.plan.length, 1); use(run, 'stinkBomb'); eq(run.duel.plan.length, 0); const had = run.hearts; for (let k = 0; k < 3; k++) wait(run); eq(os(run), 2, 'they were out'); wait(run); eq(os(run) + 3 * (had > run.hearts), 3, 'and now they are back');
    const b = lab('....  ....  ....  ....', { pockets: ['stinkBomb'] }); b.duel.omen = { id: 'history', in: 1, cells: [] }; use(b, 'stinkBomb'); eq(b.duel.omen.in, 4, 'what a boss has announced waits for him');
  });
  test('White-Out: what O?', () => { const run = lab('OXO.  .O..  ....  O..O', { pockets: ['whiteOut'] }); use(run, 'whiteOut'); eq(show(run), '.X.. .... .... ....'); });
  test('Energy Drink: two more, also when you have written already', () => { const run = lab('XX..  ....  ....  ....', { pockets: ['energyDrink'] }); put(run, 0, 2); ok(run.duel.choosing); use(run, 'energyDrink'); eq(run.duel.hand.length, 2); put(run, 0, 3); put(run, 1, 0); ok(run.duel.choosing); eq(R.worth(run).press, 3); });
  test('Water Balloon: a square and everything next to it', () => { const run = lab('.....  .....  ..1..  .....  .....', { pockets: ['waterBalloon'] }); use(run, 'waterBalloon', { r: 1, c: 1 }); eq(run.duel.cells.map((c) => c.soak).join(''), '1110011100112000000000000'); });
  test('Paper Plane: an O takes off, an X lands', () => { const run = lab('XX..  .O..  ....  ....', { pockets: ['paperPlane'] }); use(run, 'paperPlane', { from: { r: 1, c: 1 }, to: { r: 0, c: 2 } }); eq(show(run), 'XXX. .... .... ....'); eq(run.duel.lit.length, 1); });
  test('Highlighter: 40 INK in one row, until the fight is over', () => { const run = lab('XXX.  ....  ....  ....', { pockets: ['highlighter'] }); use(run, 'highlighter', { row: 0 }); eq(R.worth(run).ink, 150); eq(run.duel.signs[0].by, 'highlighter'); run.duel.signs = []; go(run); wait(run); ok(run.duel.signs.some((s) => s.kind === 'band' && s.row === 0), 'it is drawn again'); });
  test('Popping Candy: once more, with feeling', () => { const run = lab('XXX.  ....  ....  ....', { pockets: ['popRocks'] }); use(run, 'popRocks'); const g = go(run); eq(g.links, 2); eq(g.filter((e) => e.t === 'go').map((e) => [e.ink, e.press]), [[30, 1], [60, 2]]); eq(xs(run), 0); ok(!run.duel.mem.popRocks); });
  test('Loaded Die: nobody blocks you, and hardly any red pencil', () => {
    const n = { block: [0, 0], red: [0, 0] }; for (let seed = 1; seed <= 60; seed++) for (const die of [0, 1]) for (const what of ['block', 'red']) { const run = lab(what === 'block' ? 'XX...  .....  .....  .....  .....' : 'OO...  .....  .....  .....  .....', { seed, pockets: ['loadedDie'], spec: { os: what === 'block' ? 1 : 0 } }); if (die) use(run, 'loadedDie'); if (what === 'block') { put(run, 4, 4); if (run.duel.cells[2].m === 'O') n.block[die]++; } else { run.duel.takes = 1; const S = R.step(run); S.look(); S.close(); if (run.duel.plan.length) n.red[die]++; } }
    ok(n.block[0] > 50 && n.block[1] < 12, 'blocked ' + n.block); ok(n.red[0] === 60 && n.red[1] > 10 && n.red[1] < 38, 'red ' + n.red);
  });
  test("Fake Doctor's Note: at zero it is simply there", () => { const run = lab('...  ...  ...', { pockets: ['doctorsNote'] }), S = R.step(run); eq(R.pocketTargets(run, 'doctorsNote').length, 0); S.hurt(99, 'line'); S.close(); eq([run.hearts, run.duel.over, run.pockets.length], [5, null, 0]); });

  /* the bag says where the thing you brought stands right now (R.KITS[id].now), and it says the truth */
  test('where it stands now: every one of them, before and after', () => {
    const fine = (L, id, least) => { ok(Array.isArray(L) && L.length >= least && L.length <= 3, id + ': ' + JSON.stringify(L)); L.forEach((s) => ok(typeof s === 'string' && s && s.length <= 58 && !/undefined|NaN|null|[{}]|[\u2013\u2014]/.test(s), `${id}, ${(s || '').length}: ${s}`)); };
    for (const id in R.KITS) { const k = R.KITS[id], run = R.newRun({ seed: 7, kit: id }), was = JSON.stringify(run); fine(k.now(run), id, id === 'backpack' ? 0 : 1); eq(JSON.stringify(run), was, id + ' only looks'); [1, 2, 140].forEach((n) => { Object.assign(run.mem, { did: n, ate: n, gave: n * 9e6, hits: n, cast: n, excused: n, packed: 'ruler' }); run.excuses = 0; run.candy = n; run.hearts = n; fine(k.now(run), id, 1); }); }
  });
  test('where it stands now: what is counted is what has happened', () => {
    const now = (run) => R.KITS[run.kit].now(run), row = 'XXX.  ....  ....  ....'; let run = lab(row, { kit: 'cast', mem: { cast: 7 } }); eq(now(run), ['7 signatures: +42 INK for every line.']);
    R.worth(run); R.risk(run); R.whatif(run, 3, 3); eq(run.mem.gave, undefined, 'a look is not a hit'); let g = go(run).go; eq([g.ink, g.press, g.damage, run.mem.gave], [72, 1, 72, 42]); eq(now(run)[1], 'So far it has added 42 damage.'); R.KITS.cast.afterWin(R.step(run)); eq(now(run)[0], '8 signatures: +48 INK for every line.');
    run = lab(row, { kit: 'cast' }); go(run); eq([now(run), run.mem.gave], [['Nobody has signed it yet.'], undefined]);
    run = lab(row, { kit: 'frog' }); run.duel.mem.frog = 1; g = go(run).go; eq([run.mem.hits, run.mem.gave * 2], [1, g.damage]);
    run = lab(row, { kit: 'spurt' }); g = go(run).go; eq([g.press, run.mem.gave * 2], [2, g.damage]); eq(now(run)[0], '+1 PRESS now, +2 at 20 hearts.');
    run = lab(row, { kit: 'halloween' }); g = go(run).go; eq(run.mem.gave, 28); eq(now(run)[0], '28 candy: +28 INK for every line.');
    run = lab(row, { kit: 'grandpa' }); R.worth(run); eq(run.mem.did, undefined); go(run); eq(run.mem.did, 3);
    run = lab('X...  ....  ....  ....', { kit: 'brother' }); for (let k = 0; k < 4; k++) wait(run); eq(run.mem.did, 1); R.KITS.brother.afterWin(R.step(run)); eq(run.mem.ate, 1);
    run = lab('OO..  ....  ....  ....', { kit: 'cold' }); wait(run); wait(run); eq(now(run), ['1 O sneezed off the page so far.']); eq(start(5, { kit: 'twin' }).mem.did, 4);
    run = R.newRun({ kit: 'backpack', seed: 5 }); eq(now(run), []); while (R.lot(run) && R.lot(run).why !== 'kit') R.take(run); const id = R.lot(run).ids[0]; R.take(run, id); eq(run.mem.packed, id); ok(now(run)[0].includes(R.TRINKETS[id].name));
  });

  test('thirteen and ten, and every word of them', () => {
    eq([Object.keys(R.KITS).length, Object.keys(R.CONTRABAND).length], [13, 10]); const fine = (s, max, id) => ok(typeof s === 'string' && s && s.length <= max && !/undefined|\{|!\.|\btimes\b(?! more)|[\u2013\u2014]/.test(s), `${id}, ${(s || '').length}: ${s}`);
    for (const id in R.KITS) { const k = R.KITS[id]; fine(k.text, 110, id); fine(k.name, 40, id); fine(k.flavor, 90, id); fine(k.with, 32, id); ok(k.short.length <= 18, k.short); if (id !== 'backpack') { fine(k.how, 90, id); ok(R.FEATS[k.star], id + ' hangs on nothing'); } eq(R.WORDS.kits[id].name, k.name); ok(k.styles.every((q) => R.STYLES[q]), id); }
    for (const id in R.CONTRABAND) { const q = R.CONTRABAND[id]; fine(q.text, 80, id); fine(q.flavor, 90, id); fine(q.shout, 30, id); ok(q.target && q.when && q.styles.every((k) => R.STYLES[k]), id); eq(R.WORDS.contraband[id].name, q.name); } eq(Object.keys(R.WORDS.kits).join(), Object.keys(R.KITS).join());
  });
  /* a pencil taped to a cat plays with every kit and everything there is in a pocket */
  test('played blindly, on every page: nothing breaks, looking changes nothing, everything can be saved', () => {
    const things = Object.keys(R.CONTRABAND), kits = Object.keys(R.KITS); let j = 0;
    for (const n of [3, 4, 5, 7]) for (const kit of kits) for (const id of kits.indexOf(kit) % 3 ? [things[j++ % 10], things[j++ % 10]] : things) {
      const dice = U.rng(n * 31 + j++ * 7), run = start(n, { kit, seed: n + j, pockets: [id, dice.pick(things)], mem: { cast: 3 }, spec: { os: 1, wit: 0.5, sees: 0.6, hp: 50 * n * n } }); run.heartsMax = 900; run.hearts = dice() < 0.2 ? 4 : 880; let steps = 0;
      while (!run.duel.over) {
        if (++steps > 900) throw new Error(`${kit} and ${id} on ${n}x${n}: it never ends`); const D = run.duel, was = JSON.stringify(run), free = R.moves(run); R.worth(run); R.risk(run); if (free.length) R.whatif(run, free[0].r, free[0].c); const have = run.pockets.filter((q) => R.pocketTargets(run, q).length), toys = run.trinkets.filter((q) => R.targets(run, q).length); if (JSON.stringify(run) !== was) throw new Error(kit + ', ' + id + ': looking has changed something');
        let ev; if (have.length && dice() < 0.3) { const q = dice.pick(have); ev = R.usePocket(run, q, dice.pick(R.pocketTargets(run, q))); } else if (toys.length && dice() < 0.3) { const q = dice.pick(toys); ev = R.gadget(run, q, dice.pick(R.targets(run, q))); } else if (D.lit.length && (D.choosing ? dice() < 0.5 : dice() < 0.1)) ev = go(run); else if (D.choosing) ev = R.hold(run); else { const L = D.cells.filter((c) => R.canPlace(run, c.r, c.c)); ok(L.length, id + ': nowhere to write'); const c = dice.pick(L); ev = R.place(run, c.r, c.c); }
        ok(ev.length, `${kit}, ${id}: nothing happened`); if (JSON.stringify(JSON.parse(JSON.stringify(run))) !== JSON.stringify(run)) throw new Error(`${kit}, ${id}: it can not be saved`);
      }
    }
  });
};
module.exports = all;
if (require.main === module) { let good = 0, bad = 0; const eq = (a, b, why) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${why ? why + ': ' : ''}${x} and not ${y}`); }, ok = (x, why) => { if (!x) throw new Error(why || 'no'); }, test = (name, fn) => { try { fn(); good++; } catch (e) { bad++; console.log('  NO    ' + name + '\n          ' + (e.stack || String(e)).split('\n').slice(0, 3).join('\n          ')); } }; all({ test, eq, ok }); console.log(`kits: ${good} fine, ${bad} not`); process.exitCode = bad ? 1 : 0; }

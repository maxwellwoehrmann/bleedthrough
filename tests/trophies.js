/* What the bosses leave behind (src/rules/trophies.js): one small page each, written by hand.   bun tests/trophies.js */
const BT = require('./load.js'), R = BT.Rules, U = BT.util;
const all = ({ test, eq, ok }) => {
  R.SUBJECTS.nobody = R.SUBJECTS.nobody || { id: 'nobody', title: 'Nobody', student: 'Nobody', boss: 'NOBODY', twist: { name: '', text: '' }, say: {} };
  /* a fight in which nobody writes back, unless you say so. have: { id: grade } */
  function start(n, have, o = {}) {
    const run = R.newRun({ seed: o.seed || 7, kit: 'nothing' }), old = [R.here, R.phase, R.pageSpec]; run.desk = []; run.slots = 9; run.hearts = run.heartsMax = 60; for (const id in have) { run.trinkets.push(id); run.grades[id] = have[id]; } run.tv++; if (o.marks) run.marks = o.marks.slice();
    R.here = () => ({ foe: 'nobody', id: 1, kind: 'class', row: 0 }); R.phase = () => 'page'; R.pageSpec = () => Object.assign({ rows: n, cols: n, hp: 1e6, bite: 3, os: 0, lead: 0, wit: 0, sees: 1, boss: false, solo: false }, o.spec); try { run.ev = R.startFight(run); } finally { [R.here, R.phase, R.pageSpec] = old; } return run;
  }
  /* rows of X O . and digits: a free square that is so many layers deep. x and o: the same on soaked paper */
  function lab(map, have, o) {
    const rows = map.trim().split(/\s+/), run = start(rows.length, have, o), D = run.duel; rows.join('').split('').forEach((s, i) => { const c = D.cells[i], m = /x/i.test(s) ? 'X' : /o/i.test(s) ? 'O' : null; if (c.shut) return; c.m = m; c.id = m ? D.nextId++ : 0; c.at = m ? ++D.seq : 0; c.soak = /[xo]/.test(s) ? R.TUNING.soakMax : +s || 0; });
    const S = R.step(run); S.refresh(); S.close(); return run;
  }
  const show = (run) => { const D = run.duel, out = []; for (let r = 0; r < D.size.rows; r++) out.push(D.cells.filter((c) => c.r === r).map((c) => c.m || (c.shut ? '#' : '.')).join('')); return out.join(' '); };
  const go = (run) => { const w = R.worth(run), ev = R.go(run), g = ev.find((e) => e.t === 'go'); if (g && w.sure) eq(g.damage, w.damage, 'the button says'); return Object.assign(ev, { go: g, links: ev.filter((e) => e.t === 'go').length }); };
  /* a number from its card, so that a test is about what it does and not about how much */
  const V = (id, g, key) => R.TRINKETS[id].values[key].v[g];
  const put = (run, r, c) => { const ev = R.place(run, r, c); ok(ev.length, 'can not write on ' + r + ',' + c); return ev; }, xs = (run) => run.duel.cells.filter((c) => c.m === 'X').length, os = (run) => run.duel.cells.filter((c) => c.m === 'O').length;

  test('Bicorne Hat: four ride in, next to yours. Then a whole row or column, and from A on right over O\'s', () => {
    let run = lab('......  ..X...  ......  ......  O.O.O.  ......', { bicorneHat: 0 }); eq(R.targets(run, 'bicorneHat').length, 12); R.gadget(run, 'bicorneHat', { row: 1 }); eq(show(run).split(' ')[1].replace(/\./g, ''), 'XXXXX'); eq(R.worth(run).press, 6, 'side by side'); eq(R.targets(run, 'bicorneHat').length, 0, 'once a fight');
    run = lab('...  ...  .O.', { bicorneHat: 1 }); R.gadget(run, 'bicorneHat', { row: 2 }); eq(show(run), '... ... XOX', 'only on free squares'); run = lab('X...  ....  ....  ....', { bicorneHat: 0 }); R.gadget(run, 'bicorneHat', { col: 0 }); eq(show(run), 'X... X... X... X...', 'or down a column');
    run = lab('.....  .....  .....  .....  O.O.O', { bicorneHat: 2 }); R.gadget(run, 'bicorneHat', { row: 4 }); eq([show(run).split(' ')[4], os(run), R.worth(run).ink], ['XXXXX', 0, 5 * V('bicorneHat', 2, 'ink') + 50]); run = lab('.....  .....  .....  .....  O.O.O', { bicorneHat: 3 }); R.gadget(run, 'bicorneHat', { row: 4 }); eq(R.worth(run).ink, 5 * V('bicorneHat', 3, 'ink') + 50);
  });
  test('Stolen Thunder: the next X, and only that one', () => {
    const at = (g) => { const run = lab('.....  .....  .....  .....  .....', { stolenThunder: g }); R.gadget(run, 'stolenThunder', {}); put(run, 2, 2); return run; }; eq(xs(at(0)), 5); eq(at(0).duel.lit.length, 2, 'both slanted lines, from the first grade on'); eq(R.worth(at(1)).ink - R.worth(at(0)).ink, 4 * V('stolenThunder', 1, 'ink')); eq(show(at(1)), '..... .X.X. ..X.. .X.X. .....'); eq(show(at(2)), 'X...X .X.X. ..X.. .X.X. X...X'); eq(R.worth(at(3)).ink - R.worth(at(2)).ink, 8 * (V('stolenThunder', 3, 'ink') - V('stolenThunder', 2, 'ink')));
    const run = lab('.....  .O...  .....  .....  .....', { stolenThunder: 1 }); R.gadget(run, 'stolenThunder', {}); put(run, 2, 2); eq(show(run), '..... .O.X. ..X.. .X.X. .....', 'not on an O'); const b = lab('.....  .O...  .....  .....  .....', { stolenThunder: 3 }); R.gadget(b, 'stolenThunder', {}); put(b, 2, 2); eq(os(b), 0, 'O\'s or not');
    const c = at(1); if (c.duel.choosing) go(c); put(c, 0, 1); eq(xs(c), 1, 'the one after it is only an X');
  });
  test("Master's Brush: an O is yours, as often as it says", () => { const run = lab('XOX  OO.  ...', { mastersBrush: 1 }); R.gadget(run, 'mastersBrush', { r: 0, c: 1 }); eq(show(run), 'XXX OO. ...'); eq(run.duel.lit.length, 1); R.gadget(run, 'mastersBrush', { r: 1, c: 0 }); R.gadget(run, 'mastersBrush', { r: 1, c: 1 }); eq(os(run), 0); eq(run.duel.charges.mastersBrush, V('mastersBrush', 1, 'uses') - 3); });
  test('Dodgeball: the first O in every row, and PRESS for the next GO! only', () => {
    const map = 'XXX.  .O.O  O..O  ....', run = lab(map, { dodgeball: 0 }); R.gadget(run, 'dodgeball', {}); eq(show(run), 'XXX. ...O ...O ....'); const more = 2 * V('dodgeball', 0, 'press'); eq(R.tag(run, 'dodgeball'), '+' + more); const g = go(run).go; eq([g.ink, g.press], [30, 1 + more]); eq(R.tag(run, 'dodgeball'), null);
    const top = lab(map, { dodgeball: 3 }); R.gadget(top, 'dodgeball', {}); eq(os(top), 0); eq(R.worth(top).press, 1 + 4 * V('dodgeball', 3, 'press'));
  });
  test('Two-Faced Mask: for one turn', () => {
    const run = lab('XOX.  ....  O...  ....', { twoFaces: 0 }); run.duel.cells[1].k = 'mouse'; eq(run.duel.lit.length, 0); R.gadget(run, 'twoFaces', {}); eq(run.duel.lit.length, 1); const g = go(run); eq([g.go.ink, g.go.press], [20 + V('twoFaces', 0, 'ink'), 1]); eq(show(run), '.... .... O... ....', 'the O has gone with them'); put(run, 1, 1); eq(run.duel.lit.length, 0);
    const b = lab('XOX.  ....  O...  ....', { twoFaces: 1 }); R.gadget(b, 'twoFaces', {}); eq(R.worth(b).ink, 20 + V('twoFaces', 1, 'ink')); put(b, 3, 3); ok(b.duel.choosing); R.hold(b); eq(b.duel.lit.length, 0, 'HOLD, and it is off'); eq(show(b), 'XOX. .... O... ...X');
  });
  test('CTRL+V: the last attack again, where there is room, the same kinds', () => {
    const run = lab('XXX.  ....  ....  ....', { ctrlV: 0 }); eq(R.targets(run, 'ctrlV').length, 0, 'nothing to paste yet'); run.duel.cells[1].k = 'bold'; go(run); eq(xs(run), 0); run.duel.cells[0].m = 'O'; eq(R.targets(run, 'ctrlV').length, 1); R.gadget(run, 'ctrlV', {}); eq(show(run), 'OXX. .... .... ....'); eq(run.duel.cells[1].k, 'bold'); eq(R.targets(run, 'ctrlV').length, 0);
    const b = lab('XXX.  ....  ....  ....', { ctrlV: 2 }); go(b); R.gadget(b, 'ctrlV', {}); eq(R.worth(b).ink, 3 * (10 + 10 + V('ctrlV', 2, 'ink')), 'soaked, and more INK each');
    const two = (g) => { const q = lab('XXXX  X...  X...  ....', { ctrlV: g }); go(q); R.gadget(q, 'ctrlV', {}); return show(q); }; eq(two(0), 'XXXX .... .... ....', 'at C the longest line'); eq(two(1), 'XXXX X... X... ....', 'then all of it');
  });
  test('Beanstalk: every HOLD, every lit line', () => {
    const map = '......  .XX...  ......  ......  O.....  ......', at = (g, m = map) => { const run = lab(m, { beanstalk: g }); put(run, 1, 3); ok(run.duel.choosing); R.hold(run); return run; };
    eq(xs(at(0)), 4); eq(show(at(1)).split(' ')[1], 'XXXXX.'); eq(show(at(2, map.replace('.XX...', 'OXX...'))).split(' ')[1], 'XXXXX.'); eq(show(at(1, map.replace('.XX...', 'OXX...'))).split(' ')[1], 'OXXXX.', 'not over an O'); eq(show(at(3, map.replace('.XX...', 'OXX..O'))).split(' ')[1], 'XXXXXX');
  });
  test('Metronome: HOLD hits, and nothing goes off', () => {
    const at = (g) => { const run = lab('XX..  ....  ....  ....', { metronome: g }, { marks: ['gold', 'gold', 'gold', 'gold', 'gold', 'gold', 'gold', 'gold'], spec: { os: 1 } }); put(run, 0, 2); const candy = run.candy, ev = R.hold(run); eq(ev.find((e) => e.t === 'hit').damage, Math.floor(30 * V('metronome', g, 'p') / 100)); eq(run.candy, candy, 'no gold for a tick'); ok(run.duel.lit.length); return run; };
    eq(os(at(3)), 0); const run = at(0); eq(os(run), 0, 'the pencil is out of their hand'); put(run, 3, 3); R.hold(run); eq(os(run), 1, 'but not twice in a row');
  });
  test("Newton's Apple: from the top, down to whatever is there", () => {
    const run = lab('XXX.  ....  .O..  X...', { newtonsApple: 0 }); const g = go(run); eq(xs(run), 4); eq(g.links, 1); const top = lab('XXXX  ....  .O..  ....', { newtonsApple: 2 }); const h = go(top); ok(h.links === 1); eq(show(top), '.... .... .X.. X.XX', 'one in every column, and the O is flat');
    const again = lab('XXX.  ....  ....  .XX.', { newtonsApple: 3 }); eq(go(again).links, 2, 'three in a row: it goes off again, and that is all');
  });
  test("Philosopher's Flask: before it is counted", () => {
    const run = lab('XXXO  .O..  ....  ....', { flask: 0 }); eq(run.duel.lit.length, 1); const g = go(run).go; eq([g.lines[0].len, g.ink, g.press], [4, 40, 3]); eq(show(run), '.... .X.. .... ....', 'two of them, and one is in no line, so it stays'); const b = lab('XXX.  .O..  .O..  O...', { flask: 2 }); go(b); eq(os(b), 2, 'not the ones further away'); eq(xs(b), 1); const c = lab('XXX.  .O..  .O..  O...', { flask: 3 }); const h = go(c); eq([os(c), xs(c), h.go.lines.length], [0, 1, 2], 'every O there is, and two of them light up a second line'); eq(go(lab('XXXO  ....  ....  ....', { flask: 3 })).go.ink, 40 + V('flask', 3, 'ink'), 'gold');
  });
  test('Infinity Sign: the whole attack hits again, and nothing else happens again', () => {
    [2, 3, 5, 8].forEach((n, g) => { const run = lab('XXX.  ....  ....  ....', { infinitySign: g }), w = R.worth(run), ev = go(run), h = ev.filter((e) => e.t === 'hit'); eq([w.damage, w.total, h.length, h.every((e) => e.damage === 30)], [30, 30 * n, n, true]); eq(ev.links, 1); eq(run.duel.cells[0].soak, 1, 'it soaks once'); });
    const b = lab('XXX.  ....  ....  ....', { infinitySign: 3 }, { spec: { hp: 70 } }); eq(go(b).filter((e) => e.t === 'hit').length, 3, 'nobody hits somebody who is down');
  });
  test('Mystery Meat: something rare that you do not have, with a grade of its own', () => {
    for (let seed = 1; seed < 25; seed++) for (const g of [0, 3]) { const run = start(5, { mysteryMeat: g }, { seed }), G = run.duel.ghosts; eq(G.length, g ? 2 : 1); G.forEach((id) => { eq(R.TRINKETS[id].rarity, 'rare'); eq(R.TRINKETS[id].kind, 'passive'); eq(R.grade(run, id), g ? 3 : 1); ok(R.loadout(run).byId[id], 'it is on the shelf'); }); eq(run.trinkets.length, 1, 'and takes no slot'); }
  });
  test('Pangaea: over the edge', () => { const map = 'X.XX  ....  ....  ....', run = lab(map, { pangaea: 0 }); eq(run.duel.lit.length, 1); eq(go(run).go.press, 1 + V('pangaea', 0, 'press')); eq(R.worth(lab(map, { pangaea: 3 })).press, 1 + V('pangaea', 3, 'press')); eq(R.worth(lab('XXX.  ....  ....  ....', { pangaea: 3 })).press, 1, 'only for those that do'); const P = V('pangaea', 3, 'press'), more = (map, have) => R.worth(lab(map, Object.assign({ pangaea: 3 }, have))).press - R.worth(lab(map, have)).press; eq(more('XX.X..  ......  ......  ......  ......  ......', { skippingStone: 0 }), 0, 'a skipped square is not the edge'); ok(more('X..XX.  ......  ......  ......  ......  ......', { skippingStone: 0 }) >= P, 'skipped, and over the edge'); eq(['.X...  X....  ....X  .....  .....', 'X....  .....  .....  ...X.  ....X'].map((m) => R.worth(lab(m, { pangaea: 3 })).press), [1 + P, 1 + P], 'both slanted ways'); });
  test('Pocket Void: an X that is always there', () => {
    const run = lab('....  X.X.  ....  ....', { pocketVoid: 0 }); eq(show(run), '.... X#X. .... ....'); eq(run.duel.lit.length, 1); const g = go(run); eq([g.go.ink, g.go.press], [20 + V('pocketVoid', 0, 'ink'), 1]); eq(g.links, 1, 'a hole alone is no line'); eq(show(run), '.... .#.. .... ....'); eq(run.duel.cells[5].soak, 1); ok(!R.canPlace(run, 1, 1)); run.duel.mem = {}; run.duel.cells[5].shut = 0; run.duel.cells[5].m = 'O'; put(run, 3, 3); eq(show(run), '.... .#.. .... ...X', 'whatever drifts in is gone'); eq(start(7, { pocketVoid: 0 }).duel.mem.pocketVoid, 24, 'in the middle');
    const b = lab('....  ....  ....  ....', { pocketVoid: 3 }, { spec: { os: 1 } }); for (let k = 0; k < 6; k++) { const L = R.moves(b), q = L[L.length - 1]; put(b, q.r, q.c); if (b.duel.choosing) R.hold(b); } ok(!b.duel.cells.some((c) => c.m === 'O' && R.geo(4, 4).near[5].includes(c.i)), 'nothing of theirs next to it');
  });
  test("Raven's Quill: soaked paper is yours", () => {
    const run = lab('1.x.  ....  ....  2..O', { ravenQuill: 0 }), S = R.step(run); eq(S.open('O').length, 12, 'they do not write there'); eq(S.open('X').length, 14, 'you do'); const w = R.worth(lab('xxx.  ....  ....  ....', { ravenQuill: 0 })); eq(w.ink, 3 * (10 + 10 * R.TUNING.soakMax + V('ravenQuill', 0, 'ink'))); eq(R.worth(lab('XXX.  ....  ....  ....', { ravenQuill: 3 })).ink, 30);
  });
  test('Skeleton Key: one more of everything you tap', () => { const run = start(4, { mastersBrush: 0, skeletonKey: 0, bicorneHat: 3 }); const own = V('mastersBrush', 0, 'uses'); eq(run.duel.charges, { mastersBrush: own + V('skeletonKey', 0, 'n'), bicorneHat: 1 + V('skeletonKey', 0, 'n') }); eq(start(4, { mastersBrush: 0, skeletonKey: 3 }).duel.charges.mastersBrush, own + V('skeletonKey', 3, 'n')); });

  const mine = Object.keys(R.TRINKETS).filter((id) => R.TRINKETS[id].signature && id !== 'skeletonKey');      // that one nobody leaves behind: it is made of the broken one
  test('sixteen, one for every boss, and every grade says something else', () => {
    eq(mine.length, 16); mine.forEach((id) => { const t = R.TRINKETS[id], L = [0, 1, 2, 3].map((g) => R.text(null, id, { grade: g })); eq(t.rarity, 'mythical'); eq((R.SUBJECTS[t.signature] || {}).signature, id, id); ok(new Set(L).size === 4, id + ': ' + L.join(' / ')); L.forEach((s) => ok(s.length <= 90 && !/undefined|NaN|\{|!\.|[\u2013\u2014]/.test(s), `${id}, ${s.length}: ${s}`)); ok(t.flavor && Array.isArray(t.styles) && t.styles.every((k) => R.STYLES[k]), id); });
  });
  /* a pencil taped to a cat plays with them: nothing breaks, looking changes nothing, everything can be saved, and the button tells the truth */
  test('played blindly, on every page, at C and at A+', () => {
    for (const id of mine) for (const n of [3, 4, 5, 7]) for (const g of [0, 3]) {
      const dice = U.rng(n * 31 + g * 7 + id.length), run = start(n, Object.assign({ [id]: g }, id === 'skeletonKey' ? { mastersBrush: 0 } : null), { seed: n + g, spec: { os: 1, wit: 0.5, sees: 0.5, hp: 60 * n * n, lead: n - 3 }, marks: ['x', 'x', 'glass', 'gold', 'twin', 'x', 'bomb', 'bridge'] }); run.hearts = run.heartsMax = 900; let k = 0;
      while (!run.duel.over) {
        if (++k > 900) throw new Error(`${id} on ${n}x${n}: it never ends`); const D = run.duel, was = JSON.stringify(run), free = R.moves(run); R.worth(run); R.risk(run); if (free.length) R.whatif(run, free[0].r, free[0].c); const toys = run.trinkets.filter((q) => R.targets(run, q).length); if (JSON.stringify(run) !== was) throw new Error(id + ': looking has changed something');
        let ev; if (toys.length && dice() < 0.4) { const q = dice.pick(toys); ev = R.gadget(run, q, dice.pick(R.targets(run, q))); } else if (D.lit.length && (D.choosing ? dice() < 0.5 : dice() < 0.1)) ev = go(run); else if (D.choosing) ev = R.hold(run); else { const L = D.cells.filter((c) => R.canPlace(run, c.r, c.c)); ok(L.length, id + ': nowhere to write'); const c = dice.pick(L); ev = R.place(run, c.r, c.c); }
        ok(ev.length, id + ': nothing happened'); if (JSON.stringify(JSON.parse(JSON.stringify(run))) !== JSON.stringify(run)) throw new Error(id + ': it can not be saved');
      }
    }
  });

  test('every one of them says that its show begins, once, and before anything that comes of it', () => {
    const page = 'X..O.. .O.... ..X.O. .x.X.. .O..X. X.....', lit = (id, g) => { const run = lab(page, { [id]: g }); put(run, 3, 2); ok(run.duel.choosing); return run; }, said = (ev, id) => { const n = ev.findIndex((e) => e.t === 'feat' && e.id === id), first = ev.findIndex((e) => e.src === id || (e.t === 'shut' && e.why === 'void' && id === 'pocketVoid')); eq(ev.filter((e) => e.t === 'feat' && e.id === id).length, 1, id); ok(first < 0 || n < first, id + ': too late'); return ev[n]; };
    for (const g of [0, 3]) {
      const use = (id, q) => { const run = id === 'ctrlV' ? lit(id, g) : lab(page, { [id]: g }); if (id === 'ctrlV') go(run); const aim = R.targets(run, id); ok(aim.length, id); return said(R.gadget(run, id, q || aim[0]), id); }; ['bicorneHat', 'mastersBrush', 'dodgeball', 'twoFaces', 'ctrlV'].forEach((id) => ok(use(id).cells.length, id + ': where'));
      let run = lab('...... .O.... ...... ...... ....O. ......', { stolenThunder: g }); R.gadget(run, 'stolenThunder', R.targets(run, 'stolenThunder')[0]); eq(said(put(run, 2, 2), 'stolenThunder').at, { r: 2, c: 2 });
      run = lit('beanstalk', g); ok(said(R.hold(run), 'beanstalk').cells.length); run = lit('metronome', g); eq(said(R.hold(run), 'metronome').beat, 1); for (const id of ['newtonsApple', 'flask', 'infinitySign']) said(go(lit(id, g)), id);
      run = start(5, { mysteryMeat: g }); eq(said(run.ev, 'mysteryMeat').served, run.duel.ghosts); run = start(5, { skeletonKey: g, dodgeball: 0 }); eq(said(run.ev, 'skeletonKey').ids, ['dodgeball']); run = start(5, { pocketVoid: g }); eq(said(run.ev, 'pocketVoid').at, { r: 2, c: 2 });
      run = lab('X....X ...... ...... ...... ...... ......', { pangaea: g }); eq(said(put(run, 0, 1), 'pangaea').way, 'h'); run = lab('...... .3.... ...... ...... ...... ......', { ravenQuill: g }); eq(said(put(run, 1, 1), 'ravenQuill').at, { r: 1, c: 1 }); eq(put(run, 3, 3).filter((e) => e.t === 'feat').length, 0, 'dry paper');
    }
  });
};
module.exports = all;
if (require.main === module) { let good = 0, bad = 0; const eq = (a, b, why) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${why ? why + ': ' : ''}${x} and not ${y}`); }, ok = (x, why) => { if (!x) throw new Error(why || 'no'); }, test = (name, fn) => { try { fn(); good++; } catch (e) { bad++; console.log('  NO    ' + name + '\n          ' + (e.stack || String(e)).split('\n').slice(0, 3).join('\n          ')); } }; all({ test, eq, ok }); console.log(`trophies: ${good} fine, ${bad} not`); process.exitCode = bad ? 1 : 0; }

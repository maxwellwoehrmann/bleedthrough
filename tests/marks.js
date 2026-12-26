/* The fourteen special marks (src/rules/marks.js): one property each, one small page each.   bun tests/marks.js */
const BT = require('./load.js'), R = BT.Rules, U = BT.util;
const all = ({ test, eq, ok }) => {
  R.SUBJECTS.nobody = R.SUBJECTS.nobody || { id: 'nobody', title: 'Nobody', student: 'Nobody', boss: 'NOBODY', twist: { name: '', text: '' }, say: {} };
  /* a page by hand: X O . and digits (free, so many layers deep). hand: what you write next. kinds: { square number: kind }. Nobody writes back unless spec.os says so */
  function lab(map, hand, o = {}) {
    const rows = map.trim().split(/\s+/), n = rows.length, run = R.newRun({ seed: o.seed || 7, kit: 'nothing' }), old = [R.here, R.phase, R.pageSpec]; run.desk = []; run.slots = 9; run.hearts = run.heartsMax = 60; for (const id in o.have) { run.trinkets.push(id); run.grades[id] = o.have[id]; } run.tv++; if (o.marks) run.marks = o.marks.slice();
    R.here = () => ({ foe: 'nobody', id: 1, kind: 'class', row: 0 }); R.phase = () => 'page'; R.pageSpec = () => Object.assign({ rows: n, cols: n, hp: 1e6, bite: 3, os: 0, lead: 0, wit: 0, sees: 1, boss: false, solo: false }, o.spec); try { R.startFight(run); } finally { [R.here, R.phase, R.pageSpec] = old; }
    const D = run.duel; rows.join('').split('').forEach((s, i) => { const c = D.cells[i], m = /[XO]/.test(s) ? s : null; if (c.shut) return; c.m = m; c.id = m ? D.nextId++ : 0; c.at = m ? ++D.seq : 0; c.k = (m === 'X' && o.kinds && o.kinds[i]) || null; c.soak = +s || 0; }); if (hand) { D.hand = [].concat(hand); D.left = D.hand.length; } const S = R.step(run); S.refresh(); S.close(); return run;
  }
  const show = (run) => { const D = run.duel, out = []; for (let r = 0; r < D.size.rows; r++) out.push(D.cells.filter((c) => c.r === r).map((c) => c.m || (c.shut ? '#' : '.')).join('')); return out.join(' '); }, cell = (run, r, c) => run.duel.cells[r * run.duel.size.cols + c], xs = (run) => run.duel.cells.filter((c) => c.m === 'X').length, os = (run) => run.duel.cells.filter((c) => c.m === 'O').length;
  const put = (run, r, c) => { const ev = R.place(run, r, c); ok(ev.length, 'can not write on ' + r + ',' + c); return ev; }, go = (run) => { const w = R.worth(run), ev = R.go(run), g = ev.find((e) => e.t === 'go'); ok(w.sure, 'the button is sure'); eq(g.damage, w.damage, 'the button says'); return Object.assign(ev, { go: g, links: ev.filter((e) => e.t === 'go').length }); };
  const BLANK = '....  ....  ....  ....', PAIR = 'XX..  ....  ....  ....';

  test('Fat Marker: 30 INK', () => { const run = lab(PAIR, 'bold'); put(run, 0, 2); eq(go(run).go.ink, 50); });
  test('Wet X: its square is damp at once, and soaked right through after one GO!', () => { const run = lab(PAIR, 'wet'); put(run, 0, 2); eq(cell(run, 0, 2).soak, 1); eq(go(run).go.ink, 40); eq([cell(run, 0, 1).soak, cell(run, 0, 2).soak], [1, 2]); });
  test('Dice X: 5 more for every dot, and it is thrown when it is written', () => { const seen = new Set(); for (let seed = 1; seed < 60; seed++) { const run = lab(PAIR, 'dice', { seed }), n = +put(run, 0, 2).find((e) => e.t === 'spark').text; seen.add(n); eq(cell(run, 0, 2).up, 5 * n); eq(go(run).go.ink, 30 + 5 * n); } eq([...seen].sort().join(''), '123456'); });
  test('Gold X: a candy for every line it goes off in, and in every link', () => {
    let run = lab('XX.X  ..X.  ..X.  ....', 'gold'); const had = run.candy; put(run, 0, 2); eq(run.duel.lit.length, 2); R.worth(run); eq(run.candy, had, 'looking pays nothing'); go(run); eq(run.candy, had + 2);
    run = lab('XX..  ....  ....  ....', 'gold', { have: { pomPoms: 3 } }); if (R.TRINKETS.pomPoms) { const c = run.candy; put(run, 0, 2); const g = go(run); eq(run.candy, c + g.links); }
  });
  test('Mousetrap X: the first O next to it, and only that one', () => { const run = lab(BLANK, 'trap'); put(run, 1, 1); const S = R.step(run), o = S.scrawl(S.at({ r: 0, c: 0 })); S.marks('his', o); eq(o.m, null); eq(cell(run, 1, 1).k, null, 'it has snapped'); const p = S.scrawl(S.at({ r: 0, c: 0 })); S.marks('his', p); eq(p.m, 'O'); S.close(); const far = lab(BLANK, 'trap'), T = R.step((put(far, 0, 0), far)), q = T.scrawl(T.at({ r: 3, c: 3 })); T.marks('his', q); eq([q.m, cell(far, 0, 0).k], ['O', 'trap']); T.close(); });
  test("Cherry Bomb X: every O next to it, and your X's stay", () => { const run = lab('OXO.  O...  ..O.  ...O', 'bomb'); put(run, 1, 1); eq(show(run), '.X.. .X.. .... ...O'); });
  test('Ghost X: on top of an O', () => { const run = lab('XOX.  ....  ....  O...', 'ghost'); ok(R.canPlace(run, 0, 1)); ok(!R.canPlace(run, 0, 0), 'not on an X'); put(run, 0, 1); eq(run.duel.lit.length, 1); ok(!R.canPlace(lab('XOX.  ....  ....  O...', 'x'), 0, 1)); });
  test('Star X: PRESS where lines cross', () => { const run = lab('X.XX  X...  X...  ....', 'star'); put(run, 0, 1); eq(R.worth(run).press, 1 * 3 + 1, 'four and three, the star is only in one'); const b = lab('.XX.  X...  X...  ....', 'star'); put(b, 0, 0); eq(go(b).go.press, 1 + 1 + 4); });
  test('Sticky X: it stays once', () => { const run = lab(PAIR, 'glue'); put(run, 0, 2); const g = go(run); eq(g.links, 1); eq(show(run), '..X. .... .... ....'); eq(cell(run, 0, 2).k, null); const three = lab('XX..  ....  ....  ....', 'glue', { kinds: { 0: 'glue', 1: 'glue' } }); put(three, 0, 2); eq(go(three).links, 2, 'three of them: twice, and then it is over'); eq(xs(three), 0); });
  test('Twin X: one more, where it does most good', () => { const run = lab('X...  ....  ....  ....', 'twin'); put(run, 0, 1); eq(show(run), 'XXX. .... .... ....'); eq(cell(run, 0, 2).k, null, 'a plain one'); const w = R.whatif(lab('X...  ....  ....  ....', 'twin'), 0, 1); eq(w.also.map((q) => [q.r, q.c]), [[0, 2]], 'and you see it before'); const full = lab('OOO.  O.O.  OOO.  ....', 'twin'); put(full, 1, 1); eq(xs(full), 1); });
  test('Bridge X: over whatever lies between', () => {
    let run = lab('XO..  ....  ....  ....', 'bridge'); run.duel.cells[1].k = 'mouse'; put(run, 0, 2); eq(run.duel.lit.length, 1); let g = go(run); eq([g.go.ink, g.go.press], [20, 1]); eq(os(run), 0, 'the O goes with it');
    run = lab('XX..  ....  ....  ....', 'bridge'); put(run, 0, 3); eq(run.duel.lit.length, 1); g = go(run); eq([g.go.lines[0].len, g.go.ink, g.go.press], [4, 30, 3]);
    run = lab('XXX.X  .....  .....  .....  .....', 'x', { kinds: { 4: 'bridge' } }); eq(run.duel.lit.length, 1, 'one line of five, not a three and a five'); eq(R.worth(run).press, 6); eq(lab('X..X  ....  ....  ....', 'x', { kinds: { 3: 'bridge' } }).duel.lit.length, 0, 'two squares are too far');
  });
  test('Ivy X: up, one for every HOLD', () => { const run = lab('....  ....  ....  XX..', 'ivy'); put(run, 3, 2); R.hold(run); eq(show(run), '.... .... ..X. XXX.'); put(run, 0, 0); R.hold(run); eq(show(run), 'X... ..X. ..X. XXX.'); eq(run.duel.lit.length, 2); const b = lab('....  ....  ..O.  XX..', 'ivy'); put(b, 3, 2); R.hold(b); eq(xs(b), 3, 'an O is a roof'); });
  test('Glass X: PRESS x2 each, and it breaks for good one time in six', () => {
    const run = lab(PAIR, 'glass'); put(run, 0, 2); eq(go(run).go.press, 2); const two = lab('XX..  ....  ....  ....', 'glass', { kinds: { 0: 'glass' } }); put(two, 0, 2); eq(R.worth(two).press, 4);
    let broke = 0; for (let seed = 1; seed <= 600; seed++) { const q = lab(PAIR, 'glass', { seed, marks: ['glass', 'x', 'x', 'x', 'x', 'x', 'x', 'x'] }); q.rng = U.hash('glass' + seed); put(q, 0, 2); const ev = R.go(q), s = ev.filter((e) => e.t === 'shatter').length; eq(q.marks.includes('glass'), !s); broke += s; } ok(broke > 65 && broke < 140, broke + ' of 600');
  });
  test('Copycat X: the last special one your hand has written', () => {
    const run = lab(BLANK, ['copycat', 'x', 'bold', 'x', 'copycat']); put(run, 3, 3); eq(cell(run, 3, 3).k, null, 'nothing to copy yet: a plain one'); put(run, 0, 0); put(run, 0, 1); put(run, 3, 0); put(run, 0, 3); eq(cell(run, 0, 3).k, 'bold'); const g = lab('O...  ....  ....  ....', ['ghost', 'copycat'], {}); put(g, 3, 3); ok(R.canPlace(g, 0, 0), 'the copy of a ghost is a ghost');
  });

  const mine = Object.keys(R.MARKS).filter((id) => id !== 'x');
  test('fourteen, in one sentence each', () => {
    eq(mine.length, 14); eq(['common', 'uncommon', 'rare'].map((r) => mine.filter((id) => R.MARKS[id].rarity === r).length), [5, 4, 5]);
    mine.forEach((id) => { const m = R.MARKS[id]; eq(m.id, id); ok(m.text.length <= 60 && m.name.length <= 16 && !/undefined|\{|!\.|\btimes\b|[\u2013\u2014]/.test(m.text), id + ': ' + m.text); ok(m.styles.every((k) => R.STYLES[k]), id); });
  });
  /* four of each and a few knickknacks, played by a pencil taped to a cat */
  test('played blindly, on every page: nothing breaks, nothing lasts for ever, looking changes nothing', () => {
    const toys = Object.keys(R.TRINKETS).filter((id) => R.TRINKETS[id].kind === 'passive'); let j = 0;
    for (const id of mine.concat('mix')) for (const n of [3, 4, 5, 7]) for (const g of [0, 3]) {
      const dice = U.rng(n * 31 + g * 7 + id.length * 5 + j++), have = {}; for (let k = 0; k < 3; k++) have[dice.pick(toys)] = g; const run = lab(Array(n).fill('.'.repeat(n)).join(' '), null, { seed: n + g + j, have, marks: id === 'mix' ? dice.shuffle(mine.slice()).slice(0, 8) : [id, id, id, id, 'x', 'x', 'copycat', 'x'], spec: { os: 1, wit: 0.5, sees: 0.5, hp: 60 * n * n } }); run.hearts = run.heartsMax = 900; let steps = 0;
      while (!run.duel.over) {
        if (++steps > 900) throw new Error(`${id} on ${n}x${n}: it never ends`); const D = run.duel, was = JSON.stringify(run), free = R.moves(run), w = R.worth(run); R.risk(run); if (free.length) R.whatif(run, free[0].r, free[0].c); if (JSON.stringify(run) !== was) throw new Error(id + ': looking has changed something');
        let ev; if (D.lit.length && (D.choosing ? dice() < 0.5 : dice() < 0.1)) { ev = R.go(run); const e = ev.find((q) => q.t === 'go'); if (w.sure) eq(e.damage, w.damage, id + ' with ' + Object.keys(have)); ok(ev.filter((q) => q.t === 'go').length <= R.TUNING.links + 1, 'too many links'); } else if (D.choosing) ev = R.hold(run); else { const L = D.cells.filter((c) => R.canPlace(run, c.r, c.c)); ok(L.length, id + ': nowhere to write'); const c = dice.pick(L); ev = R.place(run, c.r, c.c); }
        ok(ev.length, id + ': nothing happened'); if (JSON.stringify(JSON.parse(JSON.stringify(run))) !== JSON.stringify(run)) throw new Error(id + ': it can not be saved');
      }
    }
  });
};
module.exports = all;
if (require.main === module) { let good = 0, bad = 0; const eq = (a, b, why) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`${why ? why + ': ' : ''}${x} and not ${y}`); }, ok = (x, why) => { if (!x) throw new Error(why || 'no'); }, test = (name, fn) => { try { fn(); good++; } catch (e) { bad++; console.log('  NO    ' + name + '\n          ' + (e.stack || String(e)).split('\n').slice(0, 3).join('\n          ')); } }; all({ test, eq, ok }); console.log(`marks: ${good} fine, ${bad} not`); process.exitCode = bad ? 1 : 0; }

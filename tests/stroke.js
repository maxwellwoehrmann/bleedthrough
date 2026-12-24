/* The stroke: a finished line is loaded, the pen goes through it to the edge and leaves an X there, turns where another line is waiting, and nothing goes off
   before it is lifted. And what they do about it: the eraser. The rules in one page: docs/HEART.md */
'use strict';
const { R, BT, section, t, done, eq, ok, show, clone, every } = require('./kit.js'), T = R.TUNING, B = R.Board;
const { page, O, board, at, count, get, all, has, wet, thisTurn } = require('./page.js');
const kinds = (ev) => ev.map((e) => e.t), ids = (run, path) => R.stroke(run, path || []).ways.map((w) => w.id).sort(), to = (w) => w.to.r + ',' + w.to.c;

section('Loading');
t('three in a row do not go off, they are loaded, and the turn waits', () => {
  const run = page({ foe: [O(2, 2)] }, 'XX..', '....', '....', '....'), ev = R.place(run, 0, 2);
  ok(!has(ev, 'score') && !has(ev, 'turn')); eq(get(ev, 'loaded').n, 1); eq(ev[ev.length - 1].t, 'choose'); eq(R.turnOf(run), 'choose'); eq([R.canStrike(run), R.canHold(run), R.canPlace(run, 3, 3)], [true, true, false]);
});
t('nothing loaded: the turn goes on by itself', () => { const run = page({ foe: [O(2, 2)] }, 'X...', '....', '....', '....'), ev = R.place(run, 0, 2); ok(has(ev, 'turn')); eq(R.turnOf(run), 'x'); });
t('the number on it is all that is certain to happen: the pen, the blow and every Strike-Through', () => { const run = wet(page({ foe: [O(2, 2)] }, 'XX..', '....', '....', '....'), [0, 0, 2], [0, 1, 2], [0, 2, 2]); R.place(run, 0, 2); const L = R.loaded(run); eq([L.n, L.lines[0].len, L.off[0].len, L.ink, L.press, L.sum], [1, 3, 4, 70, 3, 210], 'the pen leaves an X at the edge: four long'); ok(L.total > L.sum && L.links > 1 && L.sure); eq(L.total, L.parts.reduce((n, x) => n + x, 0)); eq(all(R.strike(run), 'score').map((e) => e.damage), L.parts, 'and that is what it did'); });

section('The stroke');
t('runs to the edge, takes their O\u2019s along and leaves an X where it stops', () => {
  const run = page({ foe: [O(3, 3)] }, 'XXO.', '....', 'X...', '....'); R.duelTest; at(run, 0, 2).m = null; R.place(run, 0, 2); at(run, 0, 3); const w = R.stroke(run, []).ways; eq(w.map(to).sort(), ['0,0', '0,3']);
  const right = w.find((q) => to(q) === '0,3'), ev = R.strike(run, [right.id]); eq(get(ev, 'pull').made, { r: 0, c: 3 }); eq(get(ev, 'lift').lines[0].len, 4, 'it has become a four'); eq(get(ev, 'score').lines[0].len, 4);
});
t('an O on the last square is run over, and the X stands in its place', () => { const run = page({ foe: [O(3, 3)] }, 'XX.O', '....', '....', '....'); R.place(run, 0, 2); const w = R.stroke(run, []).ways.find((q) => to(q) === '0,3'); eq(w.sweeps, [{ r: 0, c: 3 }]); const ev = R.strike(run, [w.id]); eq(get(ev, 'destroy', (e) => e.src === 'strike').cells.length, 1); eq(get(ev, 'mark', (e) => e.src === 'stroke').r, 0); eq(get(ev, 'score').lines[0].len, 4); });
t('pulled the other way it is only a three', () => { const run = page({ foe: [O(3, 3)] }, 'XX.O', '....', '....', '....'); R.place(run, 0, 2); const w = R.stroke(run, []).ways.find((q) => to(q) === '0,0'), ev = R.strike(run, [w.id]); eq(get(ev, 'pull').made, null); eq(get(ev, 'score').lines[0].len, 3); ok(has(ev, 'destroy', (e) => e.src === 'strike'), 'the O is on the same row, so it goes all the same'); });
t('single, double, triple in one stroke, round three sides of the page', () => {
  const run = page({ foe: [O(2, 0)] }, 'XX.O', '...X', '...X', '.XX.'); R.place(run, 0, 2); const path = []; let S = R.stroke(run, path);
  path.push(S.ways.find((w) => to(w) === '0,3').id); S = R.stroke(run, path); eq([S.n, S.at], [2, { r: 0, c: 3 }], 'the X at the corner finishes the column'); path.push(S.ways.find((w) => to(w) === '3,3').id); S = R.stroke(run, path); eq([S.n, S.at], [3, { r: 3, c: 3 }]);
  path.push(S.ways.find((w) => to(w) === '3,0').id); S = R.stroke(run, path); eq([S.n, S.ways.length], [3, 0]); const was = JSON.stringify(run); R.stroke(run, path); eq(JSON.stringify(run), was, 'asking changes nothing');
  const sum = S.sum, ev = R.strike(run, path); eq(all(ev, 'pull').length, 3); eq(get(ev, 'lift').n, 3); eq(get(ev, 'score').damage, sum, 'what it said is what it is'); eq(get(ev, 'score').lines.length, 3); eq(ev.filter((e) => e.t === 'score')[0].step, 1, 'one blow, not three');
});
t('no line twice, and what was not drawn goes off as well', () => { const run = page({ foe: [O(3, 0)] }, 'XX.X', '...X', '...X', '....'); R.place(run, 0, 2); const S = R.stroke(run, []), one = S.ways.find((w) => to(w) === '0,0'); eq(R.stroke(run, [one.id]).ways, [], 'nothing else stands on that corner'); const ev = R.strike(run, [one.id]); eq([get(ev, 'lift').n, get(ev, 'lift').pulls], [2, 1]); eq(get(ev, 'score').lines.length, 2); });
t('the button: the plain stroke, to the side where it helps', () => { const run = page({ foe: [O(3, 3)] }, '.XX.', '....', '....', '....'); R.place(run, 0, 0); const ev = R.strike(run); eq(get(ev, 'pull').to, { r: 0, c: 3 }); eq(get(ev, 'score').lines[0].len, 4); });
t('a way that is not there lifts the pen', () => { const run = page({ foe: [O(3, 3)] }, 'XX..', '....', '....', '....'); R.place(run, 0, 2); const w = R.stroke(run, []).ways[0], ev = R.strike(run, [w.id, 'nowhere', 'v9+']); eq(all(ev, 'pull').length, 1); ok(has(ev, 'score')); });
t('before the X or after it; after it, it is their turn', () => {
  const run = page({ foe: [O(3, 3)] }, 'XXX.', '....', '....', '....'); const a = R.strike(run); ok(has(a, 'score') && !has(a, 'turn')); eq(R.turnOf(run), 'x'); const b = R.place(run, 2, 1); ok(has(b, 'turn'));
  const two = page({ foe: [O(3, 3)] }, 'XX..', '....', '....', '....'); R.place(two, 0, 2); ok(has(R.strike(two), 'turn'), 'the stroke is not a turn of its own');
});
t('two lines: their ink times the press of the longest, times two', () => { const run = page({ foe: [O(3, 3)] }, 'XX.X', '..X.', '..X.', 'O...'); R.place(run, 0, 2); const L = R.loaded(run); eq([L.n, L.ink, L.press], [2, 80, 6], 'with the X the pen leaves'); eq(L.sum, 480); eq(get(R.strike(run), 'score').damage, 480); });
t('nothing loaded, nothing to strike', () => { const run = page({ foe: [O(3, 3)] }, 'XX..', '....', '....', '....'); eq(R.strike(run), []); eq(R.stroke(run, []).ways, []); eq(R.hold(run), []); });

section('The eraser');
const hover = (run) => run.duel.eraser;
t('one line loaded: one of the three squares is on it. Two: two. Never three', () => {
  const one = page({ foe: [O(3, 3)] }, 'XX..', '....', 'X...', '..X.'), ev = R.place(one, 0, 2); eq([get(ev, 'eraser').n, get(ev, 'eraser').of], [1, 3]); eq(hover(one).cells.filter((c) => c.on).length, 1); ok(hover(one).cells.filter((c) => c.on).every((c) => c.r === 0));
  const four = page({ foe: [O(4, 4)] }, 'XX.XX', '..X..', '..X..', 'X....', 'O....'); R.place(four, 0, 2); eq(R.loaded(four).n, 2); eq(hover(four).n, 2); eq(new Set(hover(four).cells.map((c) => c.r + ',' + c.c)).size, 3);
});
t('strike, and they are too late', () => { const run = page({ foe: [O(3, 3)] }, 'XX..', '....', 'X...', '....'); R.place(run, 0, 2); const ev = R.strike(run); ok(!has(ev, 'rub')); ok(has(ev, 'eraser', (e) => !e.cells.length)); });
t('hold, and one of them is rubbed at: the X soaks in, its square has one layer more', () => {
  let hit = 0, miss = 0; for (let seed = 1; seed < 80; seed++) {
    const run = page({ foe: [O(3, 3)], seed }, 'XX..', '....', 'X...', '....'); R.place(run, 0, 2); const E = clone(hover(run)), ev = R.hold(run), e = get(ev, 'rub'); ok(e, 'they rub'); ok(E.cells.some((c) => c.r === e.r && c.c === e.c), 'one of the three'); if (e.hit !== 'X') { miss++; continue; }
    if (e.on) hit++; else miss++; eq(at(run, e.r, e.c).m, null); eq(at(run, e.r, e.c).stain, 1); eq(R.loaded(run).n, e.on ? 0 : 1);
  }
  ok(hit > 12 && hit < 42, 'about one time in three: ' + hit + ' of 79');
});
t('on a shiny square the X comes straight back', () => { let seen = 0; for (let seed = 1; seed < 60; seed++) { const run = wet(page({ foe: [O(3, 3)], seed }, 'XX..', '....', '....', '....'), [0, 0, 2], [0, 1, 2], [0, 2, 2]); R.place(run, 0, 2); const ev = R.hold(run), e = get(ev, 'rub'); if (e.hit !== 'X' || !e.on) continue; seen++; ok(e.shiny); eq(at(run, e.r, e.c).m, 'X'); eq(R.loaded(run).n, 1, 'still loaded'); } ok(seen > 5); });
t('their pencilled square taken: they drop it, and holding costs nothing', () => { const run = page({ foe: [O(0, 2)] }, 'XX..', '....', '....', '....'), ev = R.place(run, 0, 2); ok(!hover(run) && !has(ev, 'eraser', (e) => e.cells.length)); const h = R.hold(run); ok(!has(h, 'rub')); ok(has(h, 'rattled')); eq(R.loaded(run).n, 1); });
t('still loaded in the morning: a new three squares', () => { const run = page({ foe: [O(0, 2)] }, 'XX..', '....', '....', '....'); R.place(run, 0, 2); const ev = R.hold(run); ok(has(ev, 'eraser', (e) => e.n === 1)); eq(hover(run).cells.length, 3); });
t('nobody can know which one: neither the red lines nor a copy tell', () => { const run = page({ foe: [O(3, 3)] }, 'XX..', '....', 'X...', '....'); R.place(run, 0, 2); const f = JSON.stringify(hover(run)); ok(!/real/.test(f)); const was = JSON.stringify(run); R.threats(run); eq(JSON.stringify(run), was); });

section('Things for the pen and the eraser: thief, show, sweet, sore');
const have = (...list) => ({ trinkets: list.map((q) => q[0]), grades: Object.fromEntries(list) }), value = (id, key, g) => R.TRINKETS[id].values[key].v[g || 0], pull = (run, r, c) => R.strike(run, [R.stroke(run, []).ways.find((w) => to(w) === r + ',' + c).id]);
/* hold until their eraser finds an X of yours that stands on the line */
const rubbed = (o, fn) => { for (let seed = 1; seed < 80; seed++) { const run = page(Object.assign({ foe: [O(3, 3)], seed }, o), 'XX..', '....', '....', '....'); R.place(run, 0, 2); const ev = R.hold(run), e = get(ev, 'rub', (q) => q.on); if (e) return fn(run, ev, e); } throw new Error('they never find it'); };
t('Chalk Dust, Lunch Money: the O\u2019s of a stroke count in its own blow', () => { const run = page(Object.assign({ foe: [O(3, 0)] }, have(['chalkDust', 0], ['lunchMoney', 0])), 'XX.O', '....', '....', '....'); R.place(run, 0, 2); const w = R.stroke(run, []).ways.find((q) => to(q) === '0,3'), ev = R.strike(run, [w.id]); eq(R.replay(get(ev, 'score').tally).press, T.linePress[4] + value('chalkDust', 'press'), 'a four and one O'); eq(run.candy, 11); });
t('Study Guide counts after the sweep', () => { const run = page(Object.assign({ foe: [O(3, 0)] }, have(['studyGuide', 0])), 'XX.O', '....', 'O...', '....'); R.place(run, 0, 2); const S = R.stroke(run, []).ways.map((w) => [to(w), R.stroke(run, [w.id]).sum]); const by = Object.fromEntries(S); ok(by['0,3'] > by['0,0'] * 2, show(by)); });
t('the Flask: a new line for the pen before it gets there', () => { const run = page(Object.assign({ foe: [O(3, 0)] }, have(['flask', 1])), 'XX.O', '...X', '...X', '....'); R.place(run, 0, 2); const id = R.stroke(run, []).ways.find((w) => to(w) === '0,3').id, was = JSON.stringify(run), S = R.stroke(run, [id]); eq(S.n, 2); ok(S.ways.length); eq(JSON.stringify(run), was); });
t('Teacher\u2019s Apple: the X stays, the candy is gone', () => rubbed(have(['apple', 0]), (run, ev, e) => { ok(e.saved); eq(at(run, e.r, e.c).m, 'X'); eq(run.candy, 10 - value('apple', 'candy')); }));
t('Participation Ribbon, Pocket Void: paid for the X that was rubbed', () => rubbed(have(['ribbon', 0], ['pocketVoid', 0]), (run) => { eq(run.duel.mem.ribbon, value('ribbon', 'press')); eq(run.duel.placesLeft, 2, 'one more to write'); }));
t('Detention Slip at A: out, and no eraser for the rest of the fight', () => { const run = page(Object.assign({ foe: [O(0, 2)] }, have(['detentionSlip', 2])), 'XX..', '....', 'O...', '....'); run.mem.slips = value('detentionSlip', 'nth', 2) - 1; R.place(run, 0, 2); ok(!run.duel.eraser); eq(count(run, 'O'), 0); const ev = thisTurn(R.hold(run)); ok(!has(ev, 'rub') && !has(ev, 'mark', (e) => e.who === 'O')); ok(R.loaded(run).n && !run.duel.eraser, 'still loaded, and nobody reaches for it'); });
t('an Allowance for the pen: a corner turned, a corner stopped in, a line that waited', () => { const chore = (id, fn, ...rows) => { const run = page(Object.assign({ foe: [O(2, 1)] }, have(['allowance', 0])), ...rows); run.duel.mem.chores = [{ id, done: false }]; fn(run); return run.duel.mem.chores[0].done; }; ok(chore('corner', (run) => { R.place(run, 0, 2); pull(run, 0, 3); }, 'XX..', '....', '....', '....')); ok(chore('wait', (run) => { run.duel.mem.bare = 1; R.place(run, 0, 2); R.hold(run); R.place(run, 3, 3); R.hold(run); R.strike(run); }, 'XX..', '....', '....', '....')); });
t('and asking about a stroke never changes the run, whatever lies in the case', () => { const ids = Object.keys(R.TRINKETS).filter((id) => !R.gone(id)); every(ids, (id) => { const run = page(Object.assign({ foe: [O(3, 0)] }, have([id, 3])), 'XX.O', '....', 'O.XO', '....'); R.place(run, 0, 2); if (!R.canStrike(run)) return; const was = JSON.stringify(run); R.stroke(run, []).ways.forEach((w) => R.stroke(run, [w.id])); R.loaded(run); R.threats(run); eq(JSON.stringify(run), was); }); });

section('One line all day');
t('the stroke that finished somebody comes in on the next page from the other side, and an X is waiting', () => {
  const run = page({ foe: [O(3, 3)], hp: 20 }, 'XX..', '....', '....', '....'); R.place(run, 0, 2); const w = R.stroke(run, []).ways.find((q) => to(q) === '0,3'); R.strike(run, [w.id]); eq(run.duel.over, 'win'); eq([run.duel.exit.dir, run.duel.exit.way], ['h', 1]); R.finishPage(run); ok(run.exit);
  run.desk = []; const next = R.bots; for (let i = 0; i < 30 && R.phase(run) !== 'page'; i++) R.bots.apply(run, R.bots.greedy(run)); if (R.phase(run) !== 'page') return; const ev = R.startPage(run), e = get(ev, 'enter'); ok(e, 'it comes in'); eq(e.at.c, 0, 'on the left'); eq(at(run, e.r, e.c).m || 'moved', at(run, e.r, e.c).m ? 'X' : 'moved');
});
t('corner stays corner', () => { const run = page({ foe: [O(3, 0)], hp: 20 }, 'X...', '.X..', '....', '....'); R.place(run, 2, 2); const w = R.stroke(run, []).ways.find((q) => to(q) === '3,3'); R.strike(run, [w.id]); R.finishPage(run); eq([run.exit.dir, run.exit.way], ['d', 1]); });

section('What you brought, and the eraser');
const rubs = (kit, turn, set) => { const n = { rub: 0, saved: 0, lost: 0, there: 0 }; for (let seed = 1; seed < 60; seed++) { const run = page({ foe: [O(3, 3)], seed, kit }, 'XX..', '....', '....', '....'); run.duel.turn = turn; if (set) set(run); R.place(run, 0, 2); const ev = R.hold(run), e = get(ev, 'rub'); if (e) n.rub++; if (e && e.saved) n.saved++; if (e && e.hit === 'X' && !e.saved) { n.lost++; if (!e.r && !e.c) n.there++; } } return n; };
t('a live frog: where it sits nobody rubs', () => { const sit = (c) => (run) => { run.duel.mem.frog = { r: 0, c }; run.duel.mem.frogTo = { r: 0, c }; }, a = rubs('frog', 1, sit(0)), b = rubs('backpack', 1); eq(b.saved, 0); ok(a.saved > 2 && a.lost > 4 && !a.there && b.there, JSON.stringify([a, b])); });
t('a cold: every other turn you sneeze, and nobody reaches over with an eraser. The turn after that they do', () => {
  const run = page({ foe: [O(3, 3)], kit: 'cold' }, 'XX..', '....', '....', '....'); ok(has(R.place(run, 0, 2), 'eraser', (e) => e.cells.length), 'the first turn'); const two = R.hold(run); eq(run.duel.turn, 2); ok(!run.duel.eraser && !has(two.slice(two.findIndex((e) => e.t === 'turn')), 'eraser', (e) => e.cells.length)); if (R.loaded(run).n) { const m = R.moves(run)[0]; R.place(run, m.r, m.c); const back = R.hold(run); ok(!has(back, 'rub')); eq(run.duel.turn, 3); if (R.loaded(run).n) ok(run.duel.eraser, 'and here it is again'); }
  let safe = 0; for (let seed = 1; seed < 40; seed++) { const r = page({ foe: [O(3, 3)], seed, kit: 'cold' }, '....', '....', '....', '....'); R.place(r, 1, 1); if (r.duel.turn !== 2) continue; B.inner(r.duel).forEach((c) => B.wipe(c)); [0, 1].forEach((c) => B.setMark(at(r, 0, c), 'X', { id: 900 + c })); R.place(r, 0, 2); ok(!r.duel.eraser); ok(!has(R.hold(r), 'rub')); safe++; } ok(safe > 30, 'safe ' + safe);
});
t('something out of your pocket while a line is loaded: the turn never gets stuck', () => {
  const plane = page({ foe: [O(3, 3)], pockets: ['paperPlane'] }, 'XX..', '....', '....', '....'); R.place(plane, 0, 2); ok(has(R.usePocket(plane, 'paperPlane', { from: { r: 0, c: 1 }, to: { r: 3, c: 1 } }), 'turn'), 'the line has flown away: their turn'); eq(R.turnOf(plane), 'x');
  const drink = page({ foe: [O(3, 3)], pockets: ['energyDrink'] }, 'XX..', '....', '....', '....'); R.place(drink, 0, 2); ok(R.usePocket(drink, 'energyDrink', {}).length, 'also when the X is down'); eq([drink.duel.placesLeft, R.turnOf(drink), R.canStrike(drink)], [2, 'x', true]);
});
section('What the rooms ask, now that a line waits');
const S1 = (run) => R.step(run), go = (run, end) => R.stroke(run, []).ways.find((w) => to(w) === end).id, copy = (run) => JSON.parse(JSON.stringify(run));
const plan = (run) => { const S = S1(run); S.plan(); return S.D.plan; }, room = (subject, o, ...rows) => page(Object.assign({ subject, foe: [O(3, 3)] }, o), ...rows);
const NONE = ['....', '....', '....', '....'];
t('every twist is one sentence of at most twelve words, every special says how it gets worse', () => {
  every(R.STUDENTS.concat('principal'), (id) => { const s = R.SUBJECTS[id], w = R.WORDS.people[id]; ok(s.twist.text.split(' ').length <= 12 && /^[^.]+\.$/.test(s.twist.text), id + ': ' + s.twist.text); ok(w.trick.short.length <= 48, id + ' short'); ok(/From half health on: /.test(s.special.text), id + ' worse'); });
});
t('Mice: they run to where the pen will come past, and there they are run over', () => {
  const run = room('biology', {}, 'XXX.', '....', '...O', '....'); at(run, 2, 3).kind = 'mouse'; const p = plan(run).twist; eq(p.moves.map((m) => m.to), [{ r: 1, c: 3 }], 'towards the smell'); R.hold(run); at(run, 0, 0).m || B.setMark(at(run, 0, 0), 'X', { id: 900 });
  const near = room('biology', {}, 'XXX.', '...O', '....', '....'); at(near, 1, 3).kind = 'mouse'; eq(plan(near).twist.moves[0].to, { r: 0, c: 3 }); near.duel.plan.places = []; near.duel.eraser = null; near.duel.placesLeft = 0; R.hold(near); eq(at(near, 0, 3).m, 'O');
  eq(R.stroke(near, []).ways.find((w) => to(w) === '0,3').sweeps, [{ r: 0, c: 3 }]); near.duel.plan.places = []; eq(plan(near).twist.moves, [], 'and it stays there');
});
t('Volatile: now for double, or tonight into the paper, two layers deep', () => {
  const tw = { cells: [{ r: 0, c: 2 }] }, a = room('chemistry', { twist: tw }, 'XX..', ...NONE.slice(1)), b = copy(a); R.place(a, 0, 2); eq(R.loaded(a).lines.length, 1); const ev = R.strike(a, [go(a, '0,0')]); eq(get(ev, 'score').ink, 40);
  R.place(b, 0, 2); b.duel.eraser = null; R.hold(b); eq([at(b, 0, 2).m, at(b, 0, 2).stain, R.loaded(b).n], [null, 2, 0]); const c = wet(room('chemistry', { twist: tw }, ...NONE), [0, 2, 1]); R.place(c, 0, 2); eq([at(c, 0, 2).m, at(c, 0, 2).kind], ['X', null], 'a square that was nearly full gives it back');
});
t('Order of Operations: where it will be tomorrow can be read today, and half is always one behind', () => {
  const run = room('math', {}, ...NONE), key = (o) => (o.row !== undefined ? o.row : 4 + o.col), seen = []; for (let i = 0; i < 9; i++) { run.duel.turn++; const p = plan(run).twist; eq((key(p.half) + 1) % 8, key(p.x2)); if (seen.length) eq(key(p.half), seen[seen.length - 1]); seen.push(key(p.x2)); } eq(new Set(seen).size, 8);
});
t('Golden Frame: the pen has to come past, the line need not lie in it', () => {
  const o = { twist: { cells: [{ r: 0, c: 3 }] } }, run = room('art', o, 'XX.O', '....', '....', '....'); R.place(run, 0, 2); eq(R.stroke(run, [go(run, '0,0')]).press, 2); eq(get(R.strike(run, [go(run, '0,0')]), 'score').press, 2);
  const off = room('art', { twist: { cells: [{ r: 1, c: 3 }] } }, 'XX.O', '....', '....', '....'); R.place(off, 0, 2); eq(R.stroke(off, [go(off, '0,0')]).press, 1);
});
t('4/4 Time: what was loaded on three is worth double on four', () => { const run = room('music', {}, 'XXX.', ...NONE.slice(1)); run.duel.turn = 3; const a = R.loaded(run).sum; run.duel.turn = 4; eq(R.loaded(run).sum, 2 * a); });
t('Dodgeball: it is aimed at what is loaded, and something in the way takes the hit', () => {
  for (let seed = 1; seed < 20; seed++) { const run = room('gym', { seed }, 'XXX.', '....', '.O..', '....'); run.duel.turn = 3; const p = plan(run).twist, list = p.dir < 0 ? p.cells.slice().reverse() : p.cells, first = list.find((q) => at(run, q.r, q.c).m); eq(first.r, 0, 'a square of the line'); }
  const o = { twist: { in: 0, row: 0, dir: -1, cells: [0, 1, 2, 3].map((c) => ({ r: 0, c })) }, foe: [] }, run = room('gym', o, 'XXX.', ...NONE.slice(1)), free = copy(run); R.place(run, 0, 3); run.duel.eraser = null; R.hold(run); eq([board(run)[0], R.loaded(run).n], ['XXX.', 1]);
  R.place(free, 3, 0); free.duel.eraser = null; R.hold(free); eq([board(free)[0], R.loaded(free).n], ['XX..', 0]);
});
t('Slop: sit there, or let it season. And her eraser is a spoon', () => {
  const run = room('lunch', { twist: { in: 0, cells: [{ r: 3, c: 0 }] } }, ...NONE); R.place(run, 0, 0); eq([at(run, 3, 0).stain, at(run, 3, 0).blockKind], [1, 'slop']);
  const wetOne = wet(room('lunch', { twist: { in: 0, cells: [{ r: 3, c: 0 }] } }, ...NONE), [3, 0, 2]); R.place(wetOne, 0, 0); eq([at(wetOne, 3, 0).m, at(wetOne, 3, 0).blocked], ['X', 0], 'a shiny square comes up through it');
  const spoon = room('lunch', { twist: { in: 2 } }, 'XX..', ...NONE.slice(1)); R.place(spoon, 0, 2); spoon.duel.eraser = { cells: [{ r: 0, c: 1, on: true }], n: 1 }; const ev = R.hold(spoon); ok(has(ev, 'rub')); eq([at(spoon, 0, 1).blockKind, at(spoon, 0, 1).stain], ['slop', 1]);
});
t('Drift and Orbit: a line that is held is carried along, whole or broken', () => {
  const g = room('geography', { foe: [], twist: { row: 0, dir: 1 } }, 'XXX.', ...NONE.slice(1)); R.place(g, 3, 0); g.duel.eraser = null; const g2 = copy(g); R.hold(g); eq([board(g)[0], R.loaded(g).n], ['.XXX', 1]);
  g2.duel.plan.twist = { id: 'geography', col: 1, dir: 1 }; R.hold(g2); eq(R.loaded(g2).n, 0); const a = room('astronomy', { foe: [], twist: { in: 0, dir: 1 } }, '.XXX', ...NONE.slice(1)); a.duel.turn = 2; R.place(a, 3, 0); a.duel.eraser = null; R.hold(a); eq([board(a)[0], at(a, 1, 3).m, R.loaded(a).n], ['..XX', 'X', 0]);
});
t('Gravity: what falls when the line goes may be the next one', () => { const run = room('physics', { foe: [] }, '....', '....', 'XX..', 'OXX.', 'XXOO'); at(run, 1, 0); R.place(run, 2, 2); const n = R.loaded(run).n; ok(n >= 1); const ev = R.strike(run); ok(has(ev, 'move', (e) => e.src === 'physics')); });
t('Nevermore: what was just scored is shut for a turn, for them as well', () => {
  const run = room('literature', { foe: [] }, 'XX..', ...NONE.slice(1)); R.place(run, 0, 2); R.strike(run, [go(run, '0,0')]); ok(!R.canPlace(run, 0, 1)); const S = S1(run); every([1, 2, 3, 4, 5, 6], () => { S.choose(3).forEach((p) => ok(at(run, p.r, p.c).blockKind !== 'sealed', 'nobody writes there')); }); 
});
t('Masks: four squares, one more than anybody else, and still never all of them', () => {
  const run = room('drama', {}, 'XX..', ...NONE.slice(1)); R.place(run, 0, 2); eq([hover(run).cells.length, hover(run).n], [4, 1]); const lie = room('drama', { foe: [Object.assign(O(0, 2), { fake: true }), O(3, 3)] }, 'XX..', ...NONE.slice(1)); R.place(lie, 0, 2); ok(hover(lie), 'she keeps it: that one was the lie');
});
t('Bug: the pen goes in where it stops and comes out at the other glitch, and on from there', () => {
  const o = { twist: { cells: [{ r: 0, c: 3 }], to: { r: 2, c: 0 } } }, run = room('computers', o, 'XX..', '.X..', '....', 'X...'); at(run, 1, 1).m = null; B.setMark(at(run, 1, 0), 'X', { id: 901 }); at(run, 0, 0); R.place(run, 0, 2);
  const id = go(run, '0,3'), st = R.stroke(run, [id]); eq([st.at, st.made, st.n], [{ r: 2, c: 0 }, [{ r: 2, c: 0 }], 2]); ok(st.ways.some((w) => w.dir === 'v')); const ev = R.strike(run, [id, st.ways[0].id]); eq([get(ev, 'pull').made, get(ev, 'pull').out], [{ r: 2, c: 0 }, { r: 2, c: 0 }]); eq(get(ev, 'lift').n, 2);
  for (let seed = 1; seed < 12; seed++) { const q = room('computers', { seed }, 'XXX.', ...NONE.slice(1)); eq(plan(q).twist.cells, [{ r: 0, c: 3 }], 'it opens where the pen would stop'); }
});

section('What the bosses ask');
const bossy = (id, o, ...rows) => page(Object.assign({ subject: id, boss: true, foe: [] }, o), ...rows), aimed = (run, wild) => { run.duel.foe.enraged = !!wild; return R.SUBJECTS[run.duel.foe.subject].special.aim(S1(run)); };
t('from half health on it is worse, in one way', () => {
  const rows = ['XO..X', '.X..O', '..X..', 'O....', 'X...X'], more = { history: 4, myth: 3, biology: 4, art: 3, lunch: 4, literature: 4, drama: 4, principal: 4 };
  every(Object.keys(more), (id) => { const run = bossy(id, { beaten: [] }, ...rows), a = aimed(run), b = aimed(run, true), n = id === 'myth' || id === 'art' ? 2 : 3; eq([a.cells.length, b.cells.length], [n, more[id]]); });
  const of = (id, k) => { const run = bossy(id, {}, ...rows); wet(run, [0, 0, 5], [0, 1, 5]); return [aimed(run)[k], aimed(run, true)[k]].map((x) => (x === undefined ? false : Array.isArray(x) ? x.length : x)); };
  eq(of('physics', 'heavy'), [false, true]); eq(of('chemistry', 'turns'), [1, 2]); eq(of('math', 'all'), [false, true]); eq(of('music', 'encore'), [false, true]); eq(of('gym', 'bell'), [2, 3]); eq(of('geography', 'far'), [1, 2]); eq(of('astronomy', 'twice'), [false, true]); eq(of('computers', 'popups'), [false, 2]);
});
t('and nobody counts to three any more when there are four of them', () => { every(['myth', 'biology', 'art', 'drama'], (id) => { for (let seed = 1; seed < 12; seed++) { const run = bossy(id, { seed }, 'X...X', '.X...', '.....', '....X', 'O...O'); run.duel.foe.enraged = true; run.duel.cool = 0; const S = S1(run); S.plan(); const e = get(S.ev, 'say', (q) => q.key === 'telegraph'); ok(get(S.ev, 'special')); ok(!e || !/\b(one|two|three)\b/i.test(e.line), e && e.line); } }); });
t('rattled on the turn it comes: what they wanted most gets away', () => {
  const o = { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }] }, foe: [O(3, 3)] }; every(['myth', 'art', 'literature', 'computers', 'drama', 'lunch'], (id) => { const run = bossy(id, o, 'XX..', ...NONE.slice(1)), ev = thisTurn(R.place(run, 3, 3)); eq(get(ev, 'special').spared, { r: 0, c: 0 }); eq([at(run, 0, 0).m, at(run, 0, 1).m === 'X'], ['X', false]); });
});
t('or strike first, and it finds nothing', () => { every(['myth', 'art', 'literature', 'computers'], (id) => { const run = bossy(id, { special: { cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }] } }, 'XX..', ...NONE.slice(1)); R.place(run, 0, 2); ok(has(R.strike(run, [go(run, '0,0')]), 'special', (e) => e.stage === 'fizzle')); }); });
t('the pen runs over what Paint Over and Stampede leave behind', () => { const run = bossy('art', { special: { cells: [{ r: 0, c: 0 }] } }, 'XXXX', 'X...', ...NONE.slice(2)); at(run, 0, 0); R.place(run, 3, 3); run.duel.eraser = null; R.hold(run); eq(board(run)[0], 'OXXX'); eq(R.stroke(run, []).ways.find((w) => to(w) === '0,0').sweeps, [{ r: 0, c: 0 }]); });
t('the worse ones do what they say: two under the apple, no ink left, two squares, twice inward, the loud part again', () => {
  const p = bossy('physics', { special: { col: 0, heavy: true, cells: [2, 3, 4].map((r) => ({ r, c: 0 })) } }, '....', '....', '....', 'X...', 'X...'); R.place(p, 0, 3); eq([at(p, 3, 0).m, at(p, 4, 0).kind], [null, 'apple']);
  const m = wet(bossy('math', { special: { row: 0, all: true, cells: [0, 1, 2, 3].map((c) => ({ r: 0, c })) } }, ...NONE), [0, 0, 5]); R.place(m, 3, 3); eq(at(m, 0, 0).stain, 0);
  const g = bossy('geography', { special: { cells: [], far: 2, dirs: [-1, 1, -1, 1] } }, 'X...', ...NONE.slice(1)); R.place(g, 3, 3); eq(board(g)[0], '..X.');
  const a = bossy('astronomy', { special: { twice: true, cells: [{ r: 2, c: 2 }] } }, 'X....', '.....', '.....', '.....', '.....'); R.place(a, 4, 0); ok(at(a, 2, 2).hole); eq(count(a, 'X'), 1, 'one of the two did not get through');
  const u = bossy('music', { special: { cells: [], level: 3, encore: true } }, ...NONE); R.place(u, 0, 0); ok(u.duel.plan.special && !u.duel.plan.special.encore); R.place(u, 3, 0); ok(!u.duel.plan.special || u.duel.plan.special.level === 1, 'and then a rest');
  const c = wet(bossy('chemistry', { special: { turns: 2, cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 0 }, { r: 1, c: 1 }] } }, 'X...', ...NONE.slice(1)), [0, 0, 0]); eq(get(R.place(c, 3, 3), 'block').turns, 2); eq(at(c, 0, 0).stain, 1, 'it soaks in');
});
section('Knickknacks of the pen, and of waiting');
{
  const V = (id, key, g) => R.TRINKETS[id].values[key].v[g || 0], own = (id, g, o) => Object.assign({ foe: [], trinkets: [id], grades: { [id]: g || 0 } }, o);
  const way = (run, spot, path) => { const w = R.stroke(run, path || []).ways.find((q) => to(q) === spot); ok(w, 'no way to ' + spot + ', only ' + R.stroke(run, path || []).ways.map(to)); return w.id; };
  /* pulls to these squares, one after the other. What R.stroke says about it is what comes of it */
  const slash = (run, ...spots) => { const path = []; spots.forEach((s) => path.push(way(run, s, path))); const sum = R.stroke(run, path).sum, ev = R.strike(run, path), hit = get(ev, 'score'); eq(hit.damage, sum, 'what it said is what it is'); return { ev, hit, of: (id) => (hit.tally.find((q) => q.id === id) || {}).press || 0 }; };
  /* waits so many turns, and nobody rubs and nobody writes */
  const wait = (run, n) => { for (let i = 0; i < n; i++) { run.duel.eraser = null; run.duel.plan.places = []; if (R.turnOf(run) !== 'choose') { const m = R.moves(run).find((q) => R.stroke && !R.preview(run, q.r, q.c).lines.some((l) => l.some((c) => c.r === q.r && c.c === q.c))); R.place(run, m.r, m.c); run.duel.eraser = null; } R.hold(run); } run.duel.plan.places = []; return run; };
  const load = (o, ...rows) => page(o, ...rows);
  t('Straightedge: turns on any X, and every corner pays', () => {
    const rows = ['.....', '.XXX.', '..X..', '..X..', '.....'], bare = load({ foe: [] }, ...rows), run = load(own('straightedge'), ...rows);
    eq(R.stroke(bare, [way(bare, '1,4')]).ways, []); const w = R.stroke(run, [way(run, '1,4')]).ways; eq(w.map(to).sort(), ['0,2', '4,2']); eq(w[0].from, { r: 1, c: 2 }); eq(slash(run, '1,4', '4,2').of('straightedge'), V('straightedge', 'press'));
    const kick = load(own('straightedge', 3), '.....', '.XXX.', '..XO.', '..X..', '.....'); ok(has(slash(kick, '1,4', '4,2').ev, 'destroy', (e) => e.src === 'straightedge'), 'an O next to the corner goes');
  });
  t('Infinity Sign: back and forth, every pass is a line', () => {
    const run = load(own('infinitySign'), '.XXX.', '.....', '.....', '.....', '.....'), s = slash(run, '0,4', '0,0'); eq([s.hit.lines.length, s.hit.n, s.hit.lines[0].len], [1, 2, 5]); eq(all(s.ev, 'pull').map((e) => e.made && e.made.c), [4, 0], 'and an X at both ends');
    const four = load(own('infinitySign', 3), '.XXX.', '.....', '.....', '.....', '.....'); eq(slash(four, '0,4', '0,0', '0,4', '0,0').hit.n, 4); const no = load({ foe: [] }, '.XXX.', '.....', '.....', '.....', '.....'); eq(R.stroke(no, [way(no, '0,4')]).ways, []);
  });
  t('Leaky Pen: what the pen runs over soaks', () => {
    const run = wet(load(own('bleeder', 1), 'XXX..', '.....', '.....', '.....', '.....'), [0, 1, 2], [0, 3, 2]), ev = slash(run, '0,4').ev; ok(has(ev, 'stain', (e) => e.src === 'bleeder' && e.cells.some((c) => c.c === 3)), 'the dry square between'); ok(has(ev, 'mark', (e) => e.src === 'bleed' && e.c === 3));
    const dry = load(own('bleeder', 3), 'XXX..', '.....', '.....', '.....', '.....'); slash(dry, '0,4'); eq([0, 1, 2, 3, 4].map((c) => at(dry, 0, c).stain), [9, 9, 9, 1, 1], 'one layer more than a blow, and it goes straight through');
  });
  t('Carbon Paper: the X at the edge is written too', () => { const run = wet(load(own('carbon'), 'XXX.', '....', '....', '....'), [0, 3, 2]); ok(has(slash(run, '0,3').ev, 'mark', (e) => e.src === 'carbon')); });
  t('Bullseye: stop on the target, and it moves on', () => {
    const run = load(own('bullseye'), 'XXX.', '....', '....', '....'); run.duel.mem.target = [{ r: 0, c: 3 }]; eq(slash(run, '0,3').of('bullseye'), V('bullseye', 'press')); eq(run.duel.mem.target, [{ r: 3, c: 3 }], 'clockwise');
    const miss = load(own('bullseye'), 'XXX.', '....', '....', '....'); miss.duel.mem.target = [{ r: 3, c: 3 }]; eq(slash(miss, '0,3').of('bullseye'), 0); eq(miss.duel.mem.target, [{ r: 3, c: 3 }]);
  });
  t('Corner Tabs: stop in a corner and others stand up, and the pen goes on along them', () => {
    const run = load(own('cornerTabs', 1), 'XXX.', '...X', '....', 'O...'); const S = R.stroke(run, [way(run, '0,3')]); eq(S.made, [{ r: 0, c: 3 }]); slash(run, '0,3'); eq([at(run, 3, 3).m, at(run, 3, 0).m], ['X', 'O']);
    const all4 = load(own('cornerTabs', 3), 'XXX.', '....', '....', 'O...'); slash(all4, '0,3'); eq([at(all4, 3, 3).star, at(all4, 3, 0).star], ['cornerTabs', 'cornerTabs'], 'O\u2019s in corners are thrown out');
  });
  t('Hall Monitor Sash, best grade: diagonal strokes are three squares wide', () => { const run = load(own('sash', 3), 'XO..', '.X..', '..XO', '....'); slash(run, '3,3'); eq(count(run, 'O'), 0); });
  t('Pangaea: the pen goes on over the edge, up to the square before its own line', () => {
    const run = load(own('pangaea'), '.....', 'XX..X', '.....', '.....', '.....'), S = R.stroke(run, []); eq(S.lines.map((l) => [l.len, l.over]), [[3, true]]); eq(S.ways.map(to).sort(), ['1,2', '1,3']); eq(slash(run, '1,3').hit.lines[0].len, 4);
    const both = load(own('pangaea', 3), '.....', '.XXX.', '.....', '.....', '.....'); eq(slash(both, '1,4').hit.lines[0].len, 5, 'an X at both ends');
  });
  t('Mirror Tape: the pen bounces', () => { const run = load(own('mirrorTape'), '.X..', '..X.', '...X', '....'), S = R.stroke(run, []); eq([S.lines.length, S.ways.length], [1, 2], 'a short diagonal ends at the edge'); const s = load(own('mirrorTape'), '....', '..X.', '...X', '..X.'); eq(R.loaded(s).lines[0].bounces, 1); const ev = R.strike(s); ok(has(ev, 'score')); eq(get(ev, 'score').lines[0].len, 4); });
  t('Fountain Pen: gaps are loaded, and the pen fills them', () => {
    const run = load(own('fountainPen'), 'XX.X.', '.....', '.....', '.....', '.....'); eq(R.loaded(run).lines[0].gaps, 1); const s = slash(run, '0,4'); eq(s.hit.lines[0].len, 5); eq(get(s.ev, 'mark', (e) => e.src === 'fountainPen').c, 2);
    const both = load(own('fountainPen'), 'XX.X.', '.....', '.....', '.....', 'XX.X.'); eq(slash(both, '0,4').hit.lines.map((l) => l.len), [5, 3], 'one a stroke'); const full = load(own('fountainPen', 3), '..XXX', '.....', '.....', '.....', '.....'); eq(slash(full, '0,4').hit.lines[0].len, 5, 'the whole row');
  });
  t('Pencil Sharpener and Metronome: a line that waits', () => {
    const rows = ['XXX..', '.....', '.....', '.....', '.....'], f = (id, n, g) => slash(wait(load(own(id, g), ...rows), n), '0,0').hit.tally.find((q) => q.id === id) || {}; const s = f('sharpener', 2); eq(s.press, 2 * V('sharpener', 'press'));
    eq([2, 3, 4].map((n) => f('metronome', n).xpress || 1), [1, V('metronome', 'x'), 1]); eq(f('metronome', 4, 3).xpress, V('metronome', 'x', 3));
  });
  t('Laminator: the first line cannot be rubbed, and later nothing at all happens to it', () => {
    const rub = (g) => { const run = load(own('laminator', g), 'XX..', '....', '....', '....'); R.place(run, 0, 2); run.duel.plan.places = []; run.duel.eraser = { cells: [{ r: 0, c: 1, on: true }], n: 1 }; const ev = R.hold(run); return [at(run, 0, 1).m, get(ev, 'rub').hit, at(run, 0, 1).star, at(run, 0, 1).lam]; };
    eq([rub(0), rub(1), rub(3)], [['X', 'X', false, 0], ['X', 'X', 'laminator', 0], ['X', 'X', 'laminator', 1]]);
  });
  t('Beanstalk: a line that waits grows', () => {
    const f = (g, ...rows) => { const run = load(own('beanstalk', g), ...rows); R.place(run, 4, 4); run.duel.eraser = null; run.duel.plan.places = []; if (R.turnOf(run) === 'choose') R.hold(run); return board(run); };
    eq(f(0, '.XXX.', '.....', '.....', '.....', '.....')[0].replace(/\./g, '').length, 4); eq(f(0, 'XXXO.', '.....', '.....', '.....', '.....')[0], 'XXXO.'); eq(f(1, 'XXXO.', '.....', '.....', '.....', '.....')[0], 'XXXX.', 'an O makes way'); eq(f(2, '.XXX.', '.....', '.....', '.....', '.....')[0], 'XXXXX');
    eq(f(3, '.XX..', '.....', '.....', '.....', '.....')[0], 'XXXX.', 'a pair as well');
  });
  t('Raven\u2019s Quill, best grade: the eraser cannot get at them either', () => { const run = wet(load(own('ravenQuill', 3), 'XX..', '....', '....', '....'), [0, 1, 1]); R.place(run, 0, 2); run.duel.plan.places = []; run.duel.eraser = { cells: [{ r: 0, c: 1, on: true }], n: 1 }; R.hold(run); eq(at(run, 0, 1).m, 'X'); });
}

done();

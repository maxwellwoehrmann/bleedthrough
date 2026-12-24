/* BLEEDTHROUGH: tries to break the rules. The suite uses it in small doses (tests/walks.js, tests/pages.js), by hand it goes on for as long as you like:

     bun tests/fuzz.js                      500 pages and 100 days
     bun tests/fuzz.js --pages 50000 --days 500 --from 1
     bun tests/fuzz.js --page 1234          one page again, move by move, until it breaks
     bun tests/fuzz.js --day 17             one day again, with the shortest list of calls that breaks it. --fights: the fights are really played
     bun tests/fuzz.js --threats 2000       2,000 turns with everybody: does R.threats keep its promise? --bare: no knickknacks
     --all      keep going after a failure and count each kind of failure

   A page: anybody, any size, any kit, up to 12 knickknacks of any grade, pockets, then random legal actions until it is over. Every action is judged by the same laws, see judge() below.
   A day: see judge.js, which knows what every call of the day has to do. */
'use strict';
const BT = require('./load.js'), { seat } = require('./steps.js');
const { Shadow, same, key, show, fits, plain } = require('./replay.js');
const R = BT.Rules, B = R.Board, U = BT.util, T = R.TUNING;

const IDS = Object.keys(R.TRINKETS).filter((id) => !R.gone || !R.gone(id)), SUBJECTS = Object.keys(R.SUBJECTS).filter((id) => id !== 'timmy'), GADGETS = IDS.filter((id) => R.TRINKETS[id].kind === 'gadget');
/* what sets off chain reactions */
const CHAIN = ['carbon', 'pocketVoid', 'flask', 'laminator', 'beanstalk', 'connectDots', 'skippingStone', 'newtonsApple', 'bleeder', 'ballpoint', 'firecracker', 'twoFaces', 'stamp', 'photocopier', 'fountainPen', 'extraCredit', 'pangaea', 'dominoes'];
const must = (v, why) => { if (!v) throw new Error(why); };

/* the moment the pencil changes hands: how many events were yours, and which pencilled squares were taken by then */
let half = null;
const foeTurn = R.Step.prototype.foeTurn;
R.Step.prototype.foeTurn = function () {
  if (!this.sim) half = { n: this.ev.length, taken: taken(this) };
  return foeTurn.call(this);
};
const taken = (S) => S.D.plan.places.map((p) => S.took(S.at(p)));
/* a page somebody has already been living on: every kind of mark, holes, covers, margin X's */
let mess = null;
const startTurn = R.Step.prototype.startTurn;
R.Step.prototype.startTurn = function () { if (mess && this.D.turn === 0) { const f = mess; mess = null; f(this); this.fall(); } return startTurn.call(this); };
function litter(S, rng) {
  const D = S.D, thick = 0.15 + rng() * 0.45, odd = rng();
  B.inner(D).reverse().forEach((c) => {
    if (c.m || c.hole || rng() > thick || (D.gravity && B.landing(D, c.c, 'X') !== c)) return;
    const w = rng();
    if (w < 0.05 * odd && B.inner(D).filter((q) => !q.hole).length > T.minSquares) S.hole([c], 'fork', 0);
    else if (w < 0.1 * odd) S.block([c], rng.pick(['slop', 'acid', 'popup']), 1 + rng.int(3));
    else if (w < 0.65) S.addX(c, 'seatingChart', { lam: rng() < 0.4 * odd ? 1 + rng.int(3) : 0, root: rng() < 0.4 * odd, star: rng() < 0.2 * odd, kind: rng() < 0.15 * odd ? 'candy' : null });
    else if (R.Board.runThrough(D, c, 'O') < 3) S.addO(c, rng() < 0.3 ? rng.pick(['sandal', 'mouse', 'apple']) : null, 'foe');
  });
  if (rng() < 0.4) D.cells.filter((c) => c.margin).forEach((c) => { if (rng() < 0.25) S.addX(c, 'compass'); });
  for (let ln; (ln = B.findLines(D, 'O')[0]);) S.destroy([ln.cells[1]], 'fork');      // a hole can close a line; no page starts like that
}

/* ============================================================ setting up */
const EIGHT = R.DETENTION || [], people = SUBJECTS.concat(EIGHT.filter((id) => !SUBJECTS.includes(id)));
function anyPage(seed) {
  const rng = U.rng(seed * 7919 + 13), run = R.newRun({ seed, honors: rng() < 0.4 ? rng.int(9) : 0, kit: rng() < 0.4 ? rng.pick(Object.keys(R.KITS)) : 'backpack' });
  run.desk = []; run.trinkets = []; run.grades = {}; run.taped = []; run.box = null;
  const who = rng.pick(people), solo = EIGHT.includes(who), boss = !solo && (who === 'principal' || rng() < 0.5); run.period = who === 'principal' ? 5 : 1 + rng.int(4);
  if (who !== 'principal' && rng() < 0.25) { run.period = 6 + rng.int(14); run.summer = true; }
  run.beaten = rng.shuffle(SUBJECTS.filter((s) => s !== 'principal' && s !== who && !EIGHT.includes(s))).slice(0, Math.min(10, Math.max(0, run.period - 1)));
  /* the case: nothing, what fits, one obsession, a toolbox, or far more than anybody could carry */
  const style = rng.int(6), n = [0, 1 + rng.int(5), 5, 5 + rng.int(4), 6 + rng.int(7), 5 + rng.int(6)][style], pool = style === 3 ? GADGETS : style === 5 ? CHAIN : IDS;
  run.trinkets = rng.shuffle(pool.slice()).slice(0, n); if (rng() < 0.2) ['mathQuiz', 'mathTest', 'skeletonKey'].forEach((id) => { if (IDS.includes(id) && !run.trinkets.includes(id) && rng() < 0.6) run.trinkets.push(id); });
  run.trinkets.forEach((id) => { run.grades[id] = rng() < 0.25 ? 3 : rng.int(4); }); run.tv++;
  if (rng() < 0.3) for (let i = 0; i + 1 < run.trinkets.length && rng() < 0.6; i += 2) run.taped.push([run.trinkets[i], run.trinkets[i + 1]]);
  run.slots = Math.max(run.slots, run.trinkets.length - run.taped.length); if (rng() < 0.4) run.pockets = rng.shuffle(Object.keys(R.CONTRABAND)).slice(0, 2); Object.keys(run.moves).forEach((m) => { run.moves[m] = rng() < 0.5 ? 1 : 1 + rng.int(9); });
  if (rng() < 0.4) run.heartsMax = 150; run.hearts = rng() < 0.3 ? 1 + rng.int(4) : 5 + rng.int(run.heartsMax - 5); run.candy = rng.int(40); run.stats.candyMax = run.candy;
  run.mem.marker = rng.int(20); run.mem.faces = rng.int(4); run.mem.cast = rng.int(9);
  if (rng() < 0.6) { const ids = rng.shuffle(Object.keys(R.STICKERS)), n = 1 + rng.int(5); run.stickers = []; for (let i = 0; i < n; i++) { const r = rng.int(4), c = rng.int(4); if (!run.stickers.some((q) => q.r === r && q.c === c)) run.stickers.push({ id: ids[i], r, c }); } }
  /* the page: any size for anybody, a health bar that breaks early, late or never */
  const size = 3 + rng.int(4), hp = Math.floor((1 + 9 * rng()) * R.power(10, 1 + rng.int(rng() < 0.2 ? 58 : 9))), spec = R.pageSpec; run.carry = [];
  for (let r = 0; r <= size; r++) for (let c = 0; c < size; c++) if (rng() < 0.3) run.carry.push([r, c, 1 + rng.int(5)]);
  const lead = rng.int(5), bell = rng() < 0.3 ? 1 + rng.int(3) : 5 + rng.int(20), os = 1 + rng.int(rng() < 0.2 ? 6 : 2), guest = !boss && !solo && rng() < 0.3 ? who : null;
  seat(run, who, { kind: boss ? 'boss' : solo ? 'detention' : 'class', row: rng.int(4) });
  R.pageSpec = (x, n) => Object.assign(spec(x, n), { size, hp, lead, bell, os, wit: rng(), guest });
  if (rng() < 0.6) run.exit = { dir: rng.pick(['h', 'v', 'd', 'a']), way: rng.pick([1, -1]), r: rng(), c: rng() };      // the stroke that finished the last one
  if (rng() < 0.5) mess = (S) => litter(S, rng);
  let ev; try { ev = R.startPage(run); } finally { R.pageSpec = spec; mess = null; }
  return { run, ev, rng };
}

/* ============================================================ the laws */
const ledger = (run) => run.candy - run.stats.candyEarned + run.stats.candySpent;

function fresh(run, ev) {                         // a page has just been opened
  const s = Shadow.blank(run), from = (kind, delta) => { const e = ev.find((x) => kind.includes(x.t) && x.left !== undefined); return e ? e.left - delta(e) : null; };
  const c = from(['candy'], (e) => e.delta), h = from(['heart', 'hit'], (e) => (e.t === 'hit' ? -e.hearts : e.delta)); s.candy = c === null ? run.candy : c; s.hearts = h === null ? run.hearts : h;
  s.play(ev);
  s.charges = null; const bad = s.diff(run); must(!bad.length, 'the opening does not add up: ' + bad.slice(0, 4).join('; '));
  upright(run);
}
function upright(run) {
  const D = run.duel;
  must(fits(run), 'a number in the run is not a number'); if (D.turn % 4 === 0) { const s = JSON.stringify(run); must(JSON.stringify(JSON.parse(s)) === s, 'the run is not plain data'); }
  must(D.over || run.hearts >= 1 || D.ghosts.includes('juiceBox'), 'nobody plays on with no hearts');      // Mystery Meat still serves things that are retired, and the old Juice Box knows nothing of hearts: house.js, later
  must(run.hearts >= 0 && run.candy >= 0 && D.bell >= 0, 'negative hearts, candy or bell');
  const ids = D.cells.filter((c) => c.m).map((c) => c.id); must(new Set(ids).size === ids.length && ids.every((id) => id > 0 && id < D.nextId), 'two marks with one id');
  D.cells.forEach((c) => { if (!c.m && (c.kind || c.id || c.star || c.lam || c.root || c.clip || c.used || c.seq)) throw new Error('an empty square remembers its mark ' + show(c)); });
  for (const id in D.charges) must(D.charges[id] >= 0, 'a gadget owes a use: ' + id);
  if (D.over) { must(!R.moves(run).length && D.cells.every((c) => !R.canPlace(run, c.r, c.c)) && GADGETS.every((id) => !R.targets(run, id).length), 'the page is over and still playable'); return; }
  const m = R.moves(run), turn = R.turnOf(run), L = R.loaded(run); must(turn === 'choose' ? R.canHold(run) && R.canStrike(run) && (D.placesLeft <= 0 || !m.length) : turn === 'x' && D.placesLeft > 0 && m.length && !R.canHold(run), 'nobody can act'); m.forEach((p) => must(R.canPlace(run, p.r, p.c), 'a move that is not allowed'));
  if (!D.gravity) must(D.cells.filter((c) => R.canPlace(run, c.r, c.c)).length === m.length, 'moves and canPlace disagree');
  must(L.n === L.lines.length && L.n === R.pending(run).length && R.canStrike(run) === (L.n > 0 && L.can), 'loaded, or not?'); if (L.n) must(L.total >= L.sum && L.links >= 1 && L.waited >= 0 && L.waited <= D.turn, 'what is loaded: ' + show([L.sum, L.total, L.links, L.waited]));
  const E = D.eraser; if (E) { must(show(Object.keys(E).sort()) === show(['cells', 'n']) && E.cells.every((c) => show(Object.keys(c).sort()) === show(['c', 'on', 'r'])), 'the eraser says too much: ' + show(E)); must(L.n, 'an eraser and nothing loaded'); }
  if (D.gravity) for (let c = 0; c < D.size.cols; c++) { let open = false; for (let r = D.size.rows - 1; r >= 0; r--) { const q = B.at(D, r, c); if (q.hole) continue; if (q.m) must(!open, 'a mark hangs in the air at ' + key(q)); else open = !q.blocked; } }
}

/* everything the foe did this turn has to be in the plan it showed */
function honest(run, was, ev) {
  const plan = was.plan, sp = plan.special && plan.special.in <= 1 ? plan.special : null, tw = plan.twist || {}, foes = new Set([was.subject, sp && sp.id]);
  const spCells = (sp ? sp.cells : []).concat((sp && sp.popups) || []), seen = spCells.concat(tw.cells || [], tw.to || []), inside = (list, set) => list.every((p) => set.some((q) => same(p, q)));
  const no = (why, e) => { throw new Error(was.subject + ' cheated: ' + why + ' ' + show(e) + ' plan ' + show(plan)); };
  if (ev.some((e) => e.t === 'turn') && !run.duel.over && was.subject !== 'kyle') must(!B.findLines(run.duel, 'O').length, 'your turn began with one of their lines on the page');
  must(ev.filter((e) => e.t === 'score').length <= 5 * T.chainCap, 'that took all day');
  if (!half) { if (!run.duel.over) ev.forEach((e) => { if (['rattled', 'foeLine', 'turn', 'bell'].includes(e.t) && !(e.t === 'rattled' && was.pocket)) no('moved before your turn was over', e); }); return; }
  const now = ev.slice(half.n), turn = now.findIndex((e) => e.t === 'turn'), mine = turn < 0 ? now : now.slice(0, turn), places = plan.places.map((p) => Object.assign({ done: false }, p));
  ev.forEach((e) => { if (e.t === 'intent' && e.again) places.forEach((q) => { if (!e.places.some((p) => same(p, q))) q.done = true; }); });      // somebody has taken the pencil out of their hand
  let late = null, blew = false;
  mine.forEach((e) => {
    if (e.t === 'special') { blew = true; if (!sp || e.id !== sp.id) no('a special nobody saw coming', e); }
    if (e.t === 'mark' && e.src === 'foe') {
      if (late && same(late, e)) { late = null; return; }
      const p = places.find((q) => same(q, e) && !q.fake && !q.done); if (!p) no('an O nobody saw coming', e); p.done = true; if ((p.kind === 'mask' ? null : p.kind || null) !== e.kind) no('another kind of O', e);
    } else if (e.t === 'mark' && e.who === 'O' && !(sp && sp.id === 'physics' && e.c === sp.col) && !inside([e], spCells)) no('a special O outside its marks', e);
    if (e.t === 'rattled') { const p = places.find((q) => same(q, e) && !q.fake && !q.done); if (!p) no('rattled twice', e); p.done = true; late = e.to; }
    if (e.t === 'twist' && e.stage === 'bluff') { const p = places.find((q) => same(q, e.cells[0]) && q.fake); if (!p) no('a bluff that was none', e); p.done = true; }
    if (!foes.has(e.src)) return;
    if ((e.t === 'destroy' || e.t === 'flip') && !e.cells.every((c) => seen.some((q) => same(q, c)) || was.volatile.includes(c.id))) no(e.t + ' outside its marks', e);
    if ((e.t === 'hole' || (e.t === 'block' && e.kind !== 'sealed')) && !inside(e.cells, seen)) no(e.t + ' outside its marks', e);
    if (e.t === 'move' && (e.src === 'myth' || e.src === 'biology') && !e.moves.every((m) => (tw.moves || []).some((q) => q.id === m.id && same(q.to, m.to)))) no('moved elsewhere', e);
    if (e.t === 'move' && e.src === 'geography' && !(blew && sp.dirs) && !e.moves.every((m) => (tw.row !== undefined ? m.from.r === tw.row && m.to.r === tw.row : m.from.c === tw.col && m.to.c === tw.col))) no('drifted elsewhere', e);
    if (e.t === 'move' && e.src === 'astronomy' && !(blew && sp.id === 'astronomy') && !(tw.cells && tw.cells.length)) no('orbited early', e);
  });
  if (mine.some((e) => e.t === 'win' || e.t === 'loss')) return;
  if (sp && !blew) no('the special never came', sp);
  const lazy = places.find((p) => !p.done); if (lazy) no('never played what it pencilled', lazy);
}

/* what the preview promised against what happened */
function kept(run, pre, was, a, ev) {
  const yours = half ? ev.slice(0, half.n) : ev, tap = yours.find((e) => e.t === 'mark' && e.src === 'tap');
  must(tap, 'nothing was placed'); ['kind', 'star', 'root', 'lam'].forEach((k) => { if ((k === 'kind' ? pre.perks[k] : tap[k]) && pre.perks[k] !== tap[k]) throw new Error('the preview promised another ' + k); });
  const s = Shadow.of(was.run), olds = new Set(was.ids);
  s.play(yours);
  const added = s.marks('X').filter((c) => !olds.has(c.id)).map(key).sort();
  must(show(added) === show(pre.added.map(key).sort()), 'the preview added ' + show(pre.added) + ' and the page ' + show(added));
  must(!olds.has(s.at(pre.at).id) && s.at(pre.at).m === 'X', 'the preview put it on ' + show(pre.at));
  if (run.duel.over && !half) { must(!pre.lines.length && !pre.total && !pre.loads.length, 'the preview promised something to somebody who is out'); return; }      // that square cost what was left
  const L = R.loaded(run), lines = (list) => show(list.map((x) => (x.cells || x).map(key).join(' ')).sort());
  if (!half) must(lines(pre.loads) === lines(L.lines), 'the preview loaded ' + show(pre.loads) + ' and the page ' + show(L.lines));
  if (pre.pending) { must(!half && R.turnOf(run) === 'x', 'the preview thought there was another X to place'); return; }
  must(half ? !pre.loads.length || was.run.duel.struck >= T.hold.strikes : R.turnOf(run) === 'choose', 'the preview thought ' + (pre.loads.length ? 'something was loaded' : 'the turn was over'));
  if (half) { must(pre.sure === false || ev.some((e) => e.t === 'trinket' && ['detentionSlip', 'mathQuiz'].includes(e.id)) || pre.blocks === half.taken.some((x, i) => x && !was.taken[i]), 'the preview was wrong about rattling them'); if (!pre.loads.length) { must(!pre.lines.length && !pre.total && !pre.bleeds.length && !pre.lethal, 'the preview promised something out of nothing'); return; } }
  if (half) return;
  /* now it is loaded: the number on it is the number that was promised, and it goes off as both said */
  must(show([L.ink, L.press, L.sum, L.tier, L.tally]) === show([pre.ink, pre.press, pre.damage, pre.tier, pre.tally]), 'the preview said ' + show([pre.ink, pre.press, pre.damage]) + ' and what is loaded ' + show([L.ink, L.press, L.sum])); must(show([L.bleeds, L.stands, L.total, L.links, L.lethal]) === show([pre.bleeds, pre.stands, pre.total, pre.chainMin, pre.lethal]), 'the preview saw something else come through');
  through(JSON.parse(JSON.stringify(run)), pre);
}
/* what is loaded goes off on a copy, with the button: is it what was promised? */
function through(run, pre) {
  const S = R.step(run); S.D.struck = 0; if (S.loaded().length) S.blow('you'); else S.checkFoe(); const yours = S.ev;
  const hits = yours.filter((e) => e.t === 'score' && e.step > 0), first = hits[0];
  must(show(pre.lines.length ? [pre.ink, pre.press, pre.damage, pre.tier, pre.lines, pre.tally] : null) === show(first ? [first.ink, first.press, first.damage, first.tier, first.lines.map((l) => l.cells), first.tally] : null), 'preview ' + show([pre.ink, pre.press, pre.damage, pre.lines]) + ' and page ' + show(first && [first.ink, first.press, first.damage, first.lines]));
  if (first) { const i = yours.indexOf(first), j = yours.findIndex((e, n) => n > i && e.t === 'score' && e.step > 1), wet = yours.slice(i, j < 0 ? undefined : j).filter((e) => e.t === 'mark' && e.src === 'bleed').map(key); must(pre.bleeds.every((p) => wet.includes(key(p))), 'the preview promised X\'s through the paper at ' + show(pre.bleeds) + ' and it was ' + show(wet)); } else must(!pre.bleeds.length, 'bleeding without a line');
  let sum = 0, k = 0; while (k < hits.length && (hits[k].step < pre.chainMin || (hits[k].step === pre.chainMin && sum < pre.total))) sum += hits[k++].damage;
  must(pre.chainMin <= Math.max(0, ...hits.map((e) => e.step)), 'the preview promised a chain of ' + pre.chainMin); must(sum === pre.total, 'the preview promised ' + pre.total + ' in all and it was ' + sum);
  if (pre.sure) { must(hits.slice(k).every((e) => !e.damage), 'the preview was sure and forgot ' + (hits.length - k) + ' hits'); must(pre.lethal === (run.duel.over === 'win'), 'the preview was sure and wrong about the kill'); }
  if (pre.lethal) must(run.duel.over === 'win', 'the preview promised a kill');
}

/* a way for the pen, one pull after the other, each asked for as the board does under the thumb. What is said about a pull before it is made is what it does */
function wander(rng, run, stop = 0.25) {
  const was = JSON.stringify(run), path = []; let S = R.stroke(run, path); must(S.ways.length && S.at === null && S.n === R.loaded(run).n && S.sum === R.loaded(run).sum, 'before the pen touches the paper it is as it is');
  while (S.ways.length && (!path.length || rng() > stop)) {
    const w = rng.pick(S.ways), next = R.stroke(run, path.concat(w.id)); must(new Set(S.ways.map((x) => x.id)).size === S.ways.length, 'two ways with one name'); path.push(w.id);
    must(show(next.swept.slice(S.swept.length).map(key)) === show(w.sweeps.map(key)) && next.n - S.n === w.makes, 'the pull says it takes ' + show(w.sweeps) + ' and loads ' + w.makes + ', and then it is ' + show(next.swept) + ' and ' + (next.n - S.n)); must(next.at ? same(next.at, w.out || w.to) : !next.ways.length, 'the pen is somewhere else'); must(next.n > 0, 'the stroke broke what it was drawn through'); S = next;
  }
  must(JSON.stringify(run) === was, 'moving the pen about changed something'); return path;
}
/* what R.stroke said against what R.strike did */
function drawn(before, path, ev) {
  const pulls = ev.filter((e) => e.t === 'pull'), said = R.stroke(before, pulls.map((e) => e.id)), up = ev.findIndex((e) => e.t === 'lift'), first = ev.find((e) => e.t === 'score' && e.step === 1), all = ev.slice(0, up).filter((e) => e.t === 'destroy').flatMap((e) => e.cells);
  if (up < 0) { must(ev[ev.length - 1].t === 'loss', 'the pen was never lifted'); return; }      // the last square cost what was left
  if (path && path.length) must(show(pulls.map((e) => e.id)) === show(path), 'the pen went ' + show(pulls.map((e) => e.id)) + ' and not ' + show(path)); else must(pulls.length === 1, 'the plain stroke is one pull');
  must(show(pulls.map((e) => e.made).filter(Boolean)) === show(said.made), 'said it leaves ' + show(said.made) + ', left ' + show(pulls.map((e) => e.made))); must(said.swept.every((c) => all.some((q) => q.id === c.id)), 'said it takes ' + show(said.swept) + ', took ' + show(all));
  must(show(ev[up].lines) === show(said.lines) && ev[up].n === said.n, 'said other lines than went off'); must(first && first.damage === said.sum, 'said ' + said.sum + ' and it was ' + (first && first.damage));
  /* the number on the page is all of it, with every Strike-Through. Without luck it comes to exactly that, with luck to that much at least. The button is asked for as the button */
  const S = R.step(JSON.parse(JSON.stringify(before))); S.blow('you', path); const hits = ev.slice(0, S.ev.length).filter((e) => e.t === 'score').map((e) => e.damage), whole = hits.reduce((n, x) => n + x, 0), T = path && path.length ? said : R.loaded(before);
  must(T.sure ? whole === T.total && show(hits) === show(T.parts) : whole >= T.total && show(hits.slice(0, T.parts.length)) === show(T.parts), 'the number on the line was ' + T.total + ' = ' + show(T.parts) + ' and it came to ' + show(hits)); must(T.sum === first.damage && T.parts.reduce((n, x) => n + x, 0) === T.total, 'the first of it');
  const F = R.sumOf(T.tally); must(Math.floor(Math.min(R.TUNING.damageCap, F.of.reduce((n, f) => n * f.x, F.ink * F.press)) + 1e-6) === T.sum, 'the sum below the page is not the number: ' + show(F)); if (T.sure) must(T.ends === (ev.some((e) => e.t === 'win') ? 'it' : ev.some((e) => e.t === 'phase') && before.duel.foe.boss ? 'round' : null), 'said it ends ' + T.ends);
}

/* one action, judged. twin: do it a second time on a copy that went through JSON */
function judge(run, a, twin) {
  const D = run.duel, S = R.step(run), was = { run: null, plan: plain(D.plan), subject: D.foe.subject, ids: D.cells.filter((c) => c.m).map((c) => c.id), taken: taken(S), hearts: run.hearts, volatile: D.cells.filter((c) => c.kind === 'volatile').map((c) => c.id), candy: ledger(run), pocket: a.type === 'pocket', erases: !!D.eraser };
  const before = JSON.stringify(run), shadow = Shadow.of(run), left = D.placesLeft, twinRun = twin ? JSON.parse(before) : null;
  let pre = null;
  if (a.type === 'place') { was.run = JSON.parse(before); pre = R.preview(run, a.r, a.c); must(pre, 'no preview'); must(fits(pre), 'a preview that is not a number'); }
  const plain1 = a.type === 'strike' && !(a.path && a.path.length), told = a.type === 'place' ? R.threats(run, { r: a.r, c: a.c }) : a.type === 'hold' ? R.threats(run) : plain1 && D.placesLeft <= 0 ? R.threats(run, null, { strike: true }) : null; must(JSON.stringify(run) === before, 'looking changed something');
  half = null;
  /* every new volatile X counts as announced: it was placed on the bubbling square */
  const act = (r) => (a.type === 'pocket' ? R.usePocket(r, a.id, a.target) : R.bots.apply(r, a)), ev = act(run);
  judge.last = ev; ev.forEach((e) => { if (e.t === 'mark' && e.kind === 'volatile') was.volatile.push(e.id); });
  must(ev.length, 'a legal action did nothing');
  shadow.play(ev);
  const bad = shadow.diff(run); must(!bad.length, bad.slice(0, 5).join('; '));
  honest(run, was, ev);
  if (a.type === 'strike') drawn(JSON.parse(before), a.path, ev); if (a.type === 'hold') must(half && ev[0].t === 'hold', 'held, and nothing happened');
  if (pre) { const h = half; kept(run, pre, was, a, ev); half = h; }
  if (a.type === 'gadget' && a.id !== 'bicorneHat' && !half) must(D.over || D.placesLeft === left, 'a gadget used up an X'); if (a.type === 'pocket') must(!run.pockets.includes(a.id) || ev.some((e) => e.t === 'trinket' && e.id === 'photocopier') || ev.some((e) => e.t === 'pocket' && e.got), 'used, and still in the pocket');
  must(ledger(run) === was.candy, 'candy came from nowhere');
  must(run.stats.bestHit >= R.tapTotal(ev), 'the best hit was not written down');
  if (told) fare(told, ev, half, D.over === 'loss');
  /* the promise of the game: a line of theirs that nobody drew never scores */
  if (told) ev.forEach((e) => { if (e.t === 'foeLine') e.lines.forEach((ln) => must(told.lines.some((x) => show(x) === show(ln.cells)), 'a line nobody saw coming ' + show(ln.cells) + ', the page showed ' + show(told.lines))); });
  upright(run);
  if (twinRun) { const back = run.box || run.kit !== 'shoebox' ? R.mend(twinRun) : twinRun; must(JSON.stringify(back) === before, 'a save that comes back as something else: ' + show(Object.keys(back).filter((k) => show(back[k]) !== show(run[k]) && k !== 'duel'))); const ev2 = act(twinRun); must(JSON.stringify(ev2) === JSON.stringify(ev), 'after a reload the same move does something else'); must(JSON.stringify(twinRun) === JSON.stringify(run), 'after a reload the same move ends differently'); }
  return ev;
}

/* the number next to the candy: never less than the turn takes, and exactly that when nothing of yours could still go another way */
const taken2 = (ev) => ev.reduce((n, e) => n + (e.t === 'hit' ? e.hearts : 0), 0);
function fare(told, ev, over, dead) {
  if (!over) return;                              // the turn is not over: another X, or something loaded
  const paid = taken2(ev), bin = ev.find((e) => e.t === 'crumple'), lost = bin && bin.lost ? bin.lost.length : 0;
  must(paid <= told.cost, 'the turn cost ' + paid + ' and the page said ' + told.cost); must(!dead || told.lethal, 'expelled without a word of warning'); must(!bin || told.full, 'crumpled without a word of warning'); must(lost <= told.lost, lost + ' loaded lines in the bin and the page said ' + told.lost);
  if (told.sure) { must(paid === told.cost, 'the page said ' + told.cost + ' and it was ' + paid); must(dead === told.lethal, 'the page said this one ends you'); must(!!bin === told.full && lost === told.lost, 'the page said it would be full'); }
}

/* a random legal action. bold: how often a gadget */
function anyAct(rng, run, bold) {
  if (rng() < bold * 0.4) for (const id of rng.shuffle(run.pockets.slice())) { const tg = R.pocketTargets(run, id); if (tg.length) return { type: 'pocket', id, target: rng.pick(tg) }; }
  if (rng() < bold) for (const id of rng.shuffle(Object.keys(run.duel.charges))) { const tg = R.targets(run, id); if (tg.length) return { type: 'gadget', id, target: rng.pick(tg) }; }
  if (R.canHold(run)) return rng() < 0.45 ? { type: 'hold' } : { type: 'strike', path: rng() < 0.2 ? undefined : wander(rng, run) };
  if (R.canStrike(run) && rng() < 0.2) return { type: 'strike', path: rng() < 0.2 ? undefined : wander(rng, run) };
  const m = R.moves(run); let best = rng.pick(m);
  if (rng() < 0.6) { let most = 0; m.forEach((x) => { const p = R.preview(run, x.r, x.c); if (p.total > most) { most = p.total; best = x; } }); }
  /* with gravity you may tap anywhere above the pile */
  if (run.duel.gravity && rng() < 0.3) { const up = run.duel.cells.filter((c) => c.c === best.c && R.canPlace(run, c.r, c.c)); if (up.length) best = rng.pick(up); }
  return { type: 'place', r: best.r, c: best.c };
}

const seen = { pages: 0, days: 0, acts: 0, gadgets: 0, wins: 0, losses: 0, chain: 0, scores: 0, events: {}, periods: 0, lastWin: {}, lastLoss: {} };
const note = (ev) => ev.forEach((e) => { seen.events[e.t] = (seen.events[e.t] || 0) + 1; if (e.t === 'score') { seen.scores++; seen.chain = Math.max(seen.chain, e.step); } });

function page(seed, trace) {
  const { run, ev, rng } = anyPage(seed), bold = rng() * 0.7;
  if (trace) console.log(run.duel.foe.subject, run.duel.foe.boss ? 'boss' : '', run.kit, show(run.duel.size), 'hp', run.duel.foe.hpMax, 'hearts', run.hearts, 'pockets', run.pockets.join(), run.trinkets.map((id) => id + ':' + run.grades[id]).join(' '));
  fresh(run, ev); note(ev); seen.pages++;
  for (let g = 0; g < 90 && !run.duel.over; g++) {
    if (rng() < 0.05) nonsense(run, rng);
    if (rng() < 0.03) advice(run);
    const a = anyAct(rng, run, bold); if (trace) { console.log(show(a), 'hearts', run.hearts, 'hp', run.duel.foe.hp, 'turn', run.duel.turn); picture(run); console.log('plan', show(run.duel.plan)); }
    note(judge(run, a, rng() < (a.type === 'place' ? 0.12 : 0.5))); seen.acts++; if (a.type === 'gadget') seen.gadgets++;
  }
  if (run.duel.over) { seen[run.duel.over === 'win' ? 'wins' : 'losses']++; close(run); }
}
/* calls that make no sense do nothing at all */
function nonsense(run, rng) {
  const was = JSON.stringify(run), D = run.duel, n = () => rng.int(12) - 3, taken = D.cells.filter((c) => c.m || c.hole || c.margin || c.blocked), none = (x) => x === null || x === false || (Array.isArray(x) && !x.length);
  const tries = [() => R.place(run, 40, 40), () => R.place(run, NaN, 0), () => R.place(run, undefined, undefined), () => R.gadget(run, 'sharpener', {}), () => R.gadget(run, 'nothing', null), () => R.finishPage(run), () => R.startPage(run), () => R.walk(run, '1b'), () => R.take(run, 'mathTest'), () => R.pass(run),
    () => R.stall.buy(run, 0), () => R.stall.shake(run), () => R.stall.upgrade(run, run.trinkets[0] || 'gum'), () => R.sell(run, run.trinkets[0] || 'gum'), () => R.usePocket(run, 'nothing', {}), () => R.enterSummer(run), () => (R.canHold(run) ? [] : R.hold(run)), () => (R.canStrike(run) ? [] : R.strike(run, ['h0+'])), () => R.stroke(run, ['nowhere']).ways, () => R.stroke(run, [null, 7]).made];
  tries.forEach((f, i) => { must(none(f()), 'nonsense ' + i + ' was taken seriously'); must(JSON.stringify(run) === was, 'nonsense ' + i + ' changed something'); });
  if (taken.length) { const c = rng.pick(taken); must(!R.canPlace(run, c.r, c.c) && !R.place(run, c.r, c.c).length && R.preview(run, c.r, c.c) === null, 'placed on a taken square'); }
  GADGETS.forEach((id) => { const list = R.targets(run, id), t = rng.pick([null, { r: n(), c: n() }, { row: n() }, { col: n(), dir: 1 }, { from: { r: n(), c: n() }, to: { r: n(), c: n() } }]); if (!list.some((x) => show(x) === show(t)) && !(list.length === 1 && show(list[0]) === '{}')) must(!R.gadget(run, id, t).length, id + ' took ' + show(t)); });
  must(JSON.stringify(run) === was, 'nonsense changed something');
}
/* the hint button: whatever a bot suggests is legal, and thinking about it changes nothing */
function advice(run) {
  const was = JSON.stringify(run);
  ['greedy', 'thoughtful', 'chaotic'].forEach((bot) => {
    const a = R.bots[bot](run); must(JSON.stringify(run) === was, bot + ' changed something by thinking'); must(a, bot + ' has no idea');
    must(a.type === 'hold' ? R.canHold(run) : a.type === 'strike' ? R.canStrike(run) && drawn(run, a.path, R.strike(JSON.parse(was), a.path)) === undefined : a.type === 'place' ? R.canPlace(run, a.r, a.c) : a.type === 'gadget' ? R.targets(run, a.id).some((t) => show(t) === show(a.target)) : a.type === 'pocket' && R.pocketTargets(run, a.id).some((t) => show(t) === show(a.target || {})), bot + ' suggests ' + show(a));
  });
}
function picture(run) { const D = run.duel; for (let r = -1; r <= D.size.rows; r++) { let s = '   '; for (let c = -1; c <= D.size.cols; c++) { const x = B.at(D, r, c); s += (x.hole ? '#' : x.m || (x.blocked ? '~' : x.margin ? ' ' : '.')) + (x.kind ? x.kind[0] : x.star ? '*' : x.lam ? '=' : x.root ? 'r' : ' ') + (x.stain || ' ') + ' '; } console.log(s); } }

/* the page is over: the pay, and what comes next */
function close(run) {
  const came = run.exit, had = run.candy, hearts = run.hearts, was = ledger(run), over = run.duel.over, out = R.finishPage(run), again = JSON.stringify(run);
  must(out.won === (over === 'win'), 'won?'); let c = had, h = hearts; out.events.forEach((e) => { if (e.t === 'candy') { must(e.left === c + e.delta && e.delta, 'the pay does not add up'); c = e.left; } if (e.t === 'heart') { must(e.left === h + e.delta && e.delta > 0, 'the healing does not add up'); h = e.left; } });
  must(c === run.candy && h === run.hearts, 'the pay does not add up'); must(ledger(run) === was, 'pay from nowhere'); const two = R.finishPage(run); must(JSON.stringify(run) === again, 'closing the page twice changes something'); must(show(two) === show(out), 'the second time the bill is ' + show(two)); must(fits(plain(run)) && fits(R.summary(run)), 'a report card with nonsense on it');
  if (out.won) must(show(run.exit) === show(run.duel.exit || came || null), 'the line gets lost between two pages');
  if (!out.won) must(R.phase(run) === 'over' && run.hearts === 0, 'lost, and still in school');
}

/* ============================================================ you see it coming
   One subject, page after page, bosses and students, one or two O's at once, bare hands or a random shelf. Before every move R.threats is asked
   about doing nothing and about every legal square, and all of it is tried on copies: a line of theirs that was not shown must never
   land, and every O has to end up where it said. */
const lineOf = (cells) => cells.map(key).join(' ');
function follow(run, ev) {                        // where every O of theirs was last seen, and the lines they made, up to your next turn
  const now = new Map(run.duel.cells.filter((c) => c.m === 'O').map((c) => [c.id, key(c)])), wrote = [], lines = [], mine = new Set(); let late = null;
  for (const e of ev) {
    if (e.t === 'turn') break;
    if (e.t === 'rattled') late = e.to;
    if (e.t === 'mark' && e.who === 'O') { now.set(e.id, key(e)); if (e.src === 'foe') { if (late && same(late, e)) late = null; else wrote.push(e.id); } }
    if (e.t === 'flip') e.cells.forEach((c) => { if (c.to === 'X') mine.add(c.id); else mine.delete(c.id); });
    if (e.t === 'move') e.moves.forEach((m) => { if (now.has(m.id) && m.to && !mine.has(m.id)) now.set(m.id, key(m.to)); });
    if (e.t === 'foeLine') e.lines.forEach((ln) => lines.push(lineOf(ln.cells)));
  }
  return { now, wrote, lines };
}
function promise(run, at, ev, told, bluff, dead) {
  bluff = bluff || (run.duel.gravity && ev.some((e) => e.t === 'rub'));      // what comes down depends on where he rubs: then all of it is drawn
  const f = follow(run, ev), shown = told.lines.map(lineOf);
  f.lines.forEach((ln) => must(shown.includes(ln), `${run.duel.foe.subject}: a line nobody saw coming at ${ln}, shown ${show(shown)}, X at ${show(at)}`));
  fare(told, ev, true, dead);
  if (told.dice) return f.lines.length;          // asked about a square, your own dice are taken to fail: only the lines and the price are a promise then
  const said = told.marks.filter((m) => m.kind === 'write').map(key); f.wrote.forEach((id) => must(said.includes(f.now.get(id)), `${run.duel.foe.subject}: an O went to ${f.now.get(id)}, shown ${show(said)}, X at ${show(at)}`));
  if (!bluff) told.marks.filter((m) => m.kind === 'move').forEach((m) => must(f.now.get(m.id) === key(m), `${run.duel.foe.subject}: an O was to move to ${key(m)}`));
  if (!bluff) { must(shown.length === new Set(f.lines).size, 'a line was drawn that never came ' + show(shown)); must(said.length === f.wrote.length, 'an O was drawn that never came'); }
  return f.lines.length;
}
function threat(subject, turns, bare) {
  const rng = U.rng(U.hash(subject) + turns), out = { turns: 0, lines: 0, shown: 0, traps: 0, tries: 0, dice: 0 }, spec = R.pageSpec, solo = EIGHT.includes(subject);
  for (let seed = 1; out.turns < turns; seed++) {
    const run = R.newRun({ seed, kit: !bare && rng() < 0.3 ? rng.pick(Object.keys(R.KITS)) : 'backpack' }); run.desk = []; run.trinkets = []; run.grades = {}; run.box = null; run.period = subject === 'principal' ? 5 : 1 + rng.int(4); const boss = !solo && (subject === 'principal' || rng() < 0.4);
    run.beaten = rng.shuffle(SUBJECTS.filter((s) => s !== 'principal' && s !== subject && !EIGHT.includes(s))).slice(0, 4);
    if (!bare && rng() < 0.5) { run.trinkets = rng.shuffle((rng() < 0.4 ? CHAIN : IDS).slice()).slice(0, 5); run.trinkets.forEach((id) => { run.grades[id] = rng.int(4); }); } run.tv++;
    if (rng() < 0.3) Object.keys(R.STICKERS).forEach((id) => { if (rng() < 0.3) { const r = rng.int(4), c = rng.int(4); if (!run.stickers.some((q) => q.r === r && q.c === c)) run.stickers.push({ id, r, c }); } });
    seat(run, subject, { kind: boss ? 'boss' : solo ? 'detention' : 'class', row: rng.int(4) }); const many = (r) => { r.heartsMax = 200; r.hearts = 90; }; many(run);
    const os = 1 + rng.int(3), lead = rng.int(5), guest = !boss && !solo && rng() < 0.4 ? subject : null; R.pageSpec = (x, n) => Object.assign(spec(x, n), { os, lead, wit: rng(), hp: 1e9, guest }); try { R.startPage(run); } finally { R.pageSpec = spec; }
    for (let g = 0; g < 14 && !run.duel.over; g++) {
      const was = JSON.stringify(run), D = run.duel, bluff = D.plan.places.some((p) => p.fake), calm = JSON.parse(was), S = R.step(calm), told = R.threats(run); must(JSON.stringify(run) === was, 'worrying changed something');
      must(!told.trap, 'a trap with nobody in it'); S.endTurn(); const evs = S.close(); must(!told.dice && (told.sure || bluff || (D.eraser && (told.full || D.gravity))), 'at rest it is a forecast, not a guess'); out.lines += promise(run, null, evs, told, bluff, calm.duel.over === 'loss'); out.shown += told.lines.length;
      if (D.gravity && D.plan.places.every((p) => !B.at(D, p.r, p.c).m) && !told.lines.length && !S.steps.length && !(D.plan.special && D.plan.special.in <= 1)) must(told.marks.filter((m) => m.kind === 'write' && !m.from).length === D.plan.places.length, 'the pencil hangs in the air ' + show([told.marks, D.plan.places]));
      R.moves(run).forEach((m) => { const copy = JSON.parse(was); let mine = R.threats(run, m), ev = R.place(copy, m.r, m.c); out.tries++; if (R.canHold(copy)) { if (rng() < 0.3) { mine = R.threats(run, m, { strike: true }); ev = ev.concat(R.strike(copy)); } else ev = ev.concat(R.hold(copy)); } if (mine.trap) out.traps++; if (mine.dice) out.dice++; if (ev.some((e) => e.t === 'turn') || copy.duel.over) promise(run, m, ev, mine, bluff, copy.duel.over === 'loss'); });
      const m = R.moves(run), a = rng() < 0.4 && told.lines.length ? m.find((x) => told.lines.some((ln) => ln.some((c) => same(c, x)))) || rng.pick(m) : rng.pick(m); R.place(run, a.r, a.c); if (R.canHold(run)) { if (rng() < 0.75) R.hold(run); else R.strike(run, wander(rng, run)); } if (!run.duel.over) run.hearts = rng() < 0.2 ? 1 + rng.int(4) : 90; out.turns++;
    }
  }
  return out;
}

module.exports = { page, threat, judge, fresh, anyPage, anyAct, wander, upright, seen, picture, people };

/* ============================================================ by hand */
if (require.main === module) {
  const args = {}; process.argv.slice(2).forEach((a, i, all) => { if (a.startsWith('--')) args[a.slice(2)] = all[i + 1] && !all[i + 1].startsWith('--') ? +all[i + 1] : true; });
  if (args.threats) { for (const id of people.slice(args.from || 0)) console.log(id.padEnd(12), JSON.stringify(threat(id, args.threats, args.bare))); process.exit(0); }
  if (args.page) { try { page(args.page, true); console.log('fine'); process.exit(0); } catch (e) { console.log('and then:\n' + (judge.last || []).filter((x) => x.t !== 'say').map(show).join('\n') + '\n' + String(e.stack).split('\n').slice(0, 5).join('\n')); process.exit(1); } }
  const { soak, tell } = require('./walks.js'), o = { fights: args.fights ? true : args.day ? undefined : false, summer: true };
  if (args.day) { const { bad } = soak(args.day, 1, o); console.log(bad.length ? tell(bad) + '\n' + bad[0].at : 'fine'); process.exit(bad.length ? 1 : 0); }
  const from = args.from || 1, kinds = {}, began = performance.now(); let wrong = 0;
  for (let s = from, n = args.pages === undefined ? 500 : args.pages; s < from + n; s++) try { page(s); } catch (e) {
    wrong++; const k = String(e.message).replace(/-?\d+(\.\d+)?(e\+?\d+)?/g, 'n').slice(0, 90), q = (kinds[k] = kinds[k] || { n: 0, seed: s, text: String(e.message).slice(0, 600), at: String(e.stack).split('\n').slice(1, 4).join(' | ') }); q.n++; if (!args.all) { console.log('bun tests/fuzz.js --page ' + s + '\n' + e.stack); process.exit(1); }
  }
  Object.values(kinds).sort((a, b) => b.n - a.n).forEach((q) => console.log(`\n${q.n} times, first: bun tests/fuzz.js --page ${q.seed}\n   ${q.text}\n   ${q.at}`));
  const { seen: days, bad } = soak(from, args.days === undefined ? 100 : args.days, o); if (bad.length) console.log('\n' + tell(bad));
  console.log(`\n${wrong + bad.reduce((n, b) => n + b.n, 0)} failures in ${((performance.now() - began) / 1000).toFixed(1)}s\n${JSON.stringify(seen)}\n${JSON.stringify(days)}`); process.exit(wrong || bad.length ? 1 : 0);
}

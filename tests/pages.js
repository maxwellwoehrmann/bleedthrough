/* BLEEDTHROUGH: laws of a fight that have to hold for anybody, with anything, on any page: random pages, the promise of the red lines, chains that end, bots that keep to the rules.
     bun tests/pages.js [word] [--slow]          for as long as you like: bun tests/fuzz.js --pages 50000 */
'use strict';
const { R, BT, SLOW, section, t, done, titled, eq, ok, show } = require('./kit.js'), U = BT.util, T = R.TUNING;
const fuzz = require('./fuzz.js'), { SHAPE } = require('./replay.js'), { seat } = require('./steps.js'), { judge } = require('./judge.js');
const again = (what, s, fn) => { try { fn(); } catch (e) { throw titled(e, 'bun tests/fuzz.js --' + what + ' ' + s); } };

section('Random pages');
t('events, tallies, previews, reloads and the foe are all honest', () => {
  for (let s = 1; s <= 110 * SLOW; s++) again('page', s, () => fuzz.page(s));
  const n = fuzz.seen, e = n.events; return `${n.pages} pages, ${n.acts} actions, ${n.gadgets} gadgets, ${e.strike} strokes of ${(e.pull / e.strike).toFixed(1)} pulls, held ${e.hold} times, rubbed ${e.rub}, ${n.scores} hits, longest chain ${n.chain}`;
});
t('every kind of event turned up', () => { if (!fuzz.seen.pages) return; /* the rarest have their own tests in fight.js */ const rare = ['heal', 'returned', 'unhole', 'more']; eq(Object.keys(SHAPE).filter((k) => !fuzz.seen.events[k] && !rare.includes(k)), []); });

section('You see it coming');
t('no line of theirs lands that was not shown, doing nothing or on any square, whoever sits there', () => {
  let turns = 0, lines = 0, tries = 0, traps = 0; fuzz.people.forEach((id) => { const o = fuzz.threat(id, 7 * SLOW); turns += o.turns; lines += o.lines; tries += o.tries; traps += o.traps; }); ok(traps > 0, 'traps do turn up'); return `${fuzz.people.length} people, ${turns} turns, ${tries} squares tried, ${lines} lines, all announced, ${traps} traps`;
});

section('One of the three');
/* everything somebody could ask before they decide, except what is written on the dice */
const ask = (run) => { const at = R.moves(run), sq = at.slice(0, 3); return JSON.stringify([R.loaded(run), R.stroke(run, []), R.threats(run), R.threats(run, null, { strike: true }), R.pending(run), sq.map((m) => [R.preview(run, m.r, m.c), R.threats(run, m)]), run.duel.eraser, run.duel.plan]); };
t('whatever you ask: all of them are still possible, on the line or not, first or last', () => {
  let pages = 0, asked = 0; const hits = [0, 0, 0], on = { yes: 0, no: 0 };
  for (let seed = 1; pages < 14 * SLOW && seed < 4000; seed++) {
    const { run, rng } = fuzz.anyPage(seed * 37); for (let g = 0; g < 9 && !run.duel.over && R.turnOf(run) === 'x'; g++) { const m = rng.pick(R.moves(run)); R.place(run, m.r, m.c); }
    if (R.turnOf(run) !== 'choose' || !run.duel.eraser || run.duel.eraser.cells.length !== 3) continue; const E = run.duel.eraser, by = {}, was = JSON.stringify(run); let rubbed = 0;
    for (let k = 1; k <= 48; k++) { const other = JSON.parse(was); other.rng = U.hash('dice' + seed + ':' + k); const said = ask(other), e = R.hold(other).find((x) => x.t === 'rub'); if (!e) continue; rubbed++; const i = E.cells.findIndex((c) => c.r === e.r && c.c === e.c), q = (by[said] = by[said] || { n: 0, at: [0, 0, 0] }); q.n++; q.at[i]++; hits[i]++; on[e.on ? 'yes' : 'no'] += 1 / E.n; }
    if (!rubbed) continue; pages++; Object.values(by).forEach((q) => { if (q.n >= 24) { asked++; ok(q.at.every((n) => n > 0), 'page ' + seed * 37 + ': whoever asks finds out that it is never one of them, ' + q.at); } });
  }
  const all = hits[0] + hits[1] + hits[2]; ok(asked >= pages / 2, 'the answers change with the dice on ' + (pages - asked) + ' of ' + pages + ' pages'); hits.forEach((n) => ok(n / all > 0.26 && n / all < 0.41, 'they have a favourite: ' + hits)); return `${pages} pages, ${all} rubs, ${hits.map((n) => Math.round((100 * n) / all) + '%').join(' ')}`;
});

section('Chain reactions');
/* a page of any size with this in the case, a foe who can take it, and time */
function arena(rng, ids, grade) {
  const run = R.newRun({ seed: rng.int(1e9) }), who = rng.pick(Object.keys(R.SUBJECTS).filter((id) => id !== 'timmy' && !R.SUBJECTS[id].solo)); run.desk = []; run.period = who === 'principal' ? 5 : 1 + rng.int(4);
  run.trinkets = ids.filter((id) => R.TRINKETS[id]); run.trinkets.forEach((id) => { run.grades[id] = grade; }); run.slots = 30; run.tv++; seat(run, who, { kind: who === 'principal' ? 'boss' : 'class', row: rng.int(4) }); R.startPage(run);
  run.duel.foe.hp = run.duel.foe.hpMax = 1e40; run.duel.foe.phase = 3; run.heartsMax = run.hearts = 500; run.duel.bell = 99; return run;
}
/* places anywhere, and strikes with whatever that loads, or lets it grow. The longest chain of it */
function go(rng, run, a, most) {
  let ev = R.place(run, a.r, a.c); if (R.canStrike(run)) { if (R.canHold(run) && rng() < 0.4) ev = ev.concat(R.hold(run)); else ev = ev.concat(R.strike(run, fuzz.wander(rng, run))); }
  if (!run.duel.over && R.canHold(run)) ev = ev.concat(R.hold(run));      // something of it has stayed (Laminator) and is loaded again
  ev.forEach((e) => { if (e.t === 'score') { most = Math.max(most, e.step); ok(isFinite(e.damage)); } }); return most;
}
t('they always end', () => {
  const rng = U.rng(77); let longest = 0;
  for (let i = 0; i < 50 * SLOW; i++) {
    const run = arena(rng, ['carbon', 'pocketVoid', 'flask', 'laminator', 'beanstalk', 'connectDots', 'skippingStone', 'seatingChart', 'mathQuiz', 'mathTest', 'fountainPen', 'bleeder', 'ballpoint'], 3);
    for (let g = 0; g < 20 && !run.duel.over; g++) longest = go(rng, run, rng.pick(R.moves(run)), longest);
  }
  ok(longest > 3 && longest <= T.chainCap, 'a chain of ' + longest); return 'longest ' + longest;
});
t('things that feed themselves still burn out', () => {
  const rng = U.rng(78); let longest = 0;
  [['newtonsApple', 'beanstalk'], ['bleeder', 'ballpoint', 'connectDots'], ['bleeder', 'newtonsApple', 'laminator', 'beanstalk'], ['pocketVoid', 'newtonsApple', 'beanstalk', 'connectDots']].forEach((set) => {
    for (let i = 0; i < 14 * SLOW; i++) {
      const run = arena(rng, set, 3); set.forEach((id) => { if (run.duel.charges[id] !== undefined) run.duel.charges[id] = 9; });
      for (let g = 0; g < 20 && !run.duel.over; g++) { if (set.includes('beanstalk')) R.gadget(run, 'beanstalk', {}); longest = go(rng, run, rng.pick(R.moves(run)), longest); }
    }
  });
  ok(longest < T.chainCap, 'chain of ' + longest); return 'longest ' + longest;
});

section('Asking and playing');
t('looking never changes anything: bots, targets, cards, previews', () => {
  for (let s = 1; s <= 30 * SLOW; s++) { const { run } = fuzz.anyPage(s * 131), was = JSON.stringify(run); if (run.duel.over) continue; ['thoughtful', 'greedy', 'chaotic'].forEach((b) => R.bots[b](run)); run.trinkets.forEach((id) => { R.text(run, id); R.targets(run, id); }); run.pockets.forEach((id) => R.pocketTargets(run, id)); R.moves(run).forEach((m) => { R.preview(run, m.r, m.c); R.threats(run, m); }); R.threats(run); R.loaded(run); if (R.canStrike(run)) fuzz.wander(U.rng(s), run); R.pending(run); R.summary(run); eq(JSON.stringify(run) === was, true, 'page ' + s * 131); }
});
/* what a bot wants to do, as a call that judge.js knows */
const step = (a) => ({ place: () => ['place', a.r, a.c], gadget: () => ['gadget', a.id, a.target], pocket: () => ['usePocket', a.id, a.target || {}], start: () => ['startPage'], excuse: () => ['excuse'], finish: () => ['finishPage'], walk: () => ['walk', a.id], pass: () => ['pass'], stick: () => ['stick', a.r, a.c], sell: () => ['sell', a.id], tape: () => ['tapeUp', a.a, a.b], strike: () => (a.path && a.path.length ? ['strike', a.path] : ['strike']), hold: () => ['hold'],
  take: () => (a.id === undefined ? ['take'] : a.out === undefined || a.out === null ? ['take', a.id] : ['take', a.id, { out: a.out }]), stall: () => (a.op === 'buy' ? (a.out === undefined || a.out === null ? ['stall.buy', a.slot] : ['stall.buy', a.slot, { out: a.out }]) : a.op === 'upgrade' ? ['stall.upgrade', a.id] : ['stall.' + a.op]),
  study: () => (a.op === 'learn' ? ['study.learn', a.trinket ? { trinket: a.trinket } : { move: a.move }] : ['study.' + a.op]), event: () => (a.op === 'leave' ? ['event.leave'] : a.extra === undefined || a.extra === null ? ['event.choose', a.i] : ['event.choose', a.i, a.extra]) }[a.type])();
t('whole days, whoever plays: every action is allowed, thinking changes nothing, and the day ends', () => {
  const ends = {}, plays = (bot, n, from) => { for (let seed = from; seed < from + n; seed++) {
    let run = R.newRun({ seed: seed * 17, kit: Object.keys(R.KITS)[seed % Object.keys(R.KITS).length], honors: seed % 3 ? 0 : seed % 9 }), g = 0;
    for (; g < 3000; g++) { const was = JSON.stringify(run), a = R.bots[bot](run); if (!a) break; eq(JSON.stringify(run) === was, true, bot + ' changed something by thinking'); try { judge(run, step(a), { prices: false }); } catch (e) { throw titled(e, `${bot}, day ${seed * 17}, ${show(a)}`); } if (g % 40 === 0) run = JSON.parse(JSON.stringify(run)); }
    ok(['over', 'victory'].includes(R.phase(run)), `${bot} is stuck in ${R.phase(run)} on day ${seed * 17}`); const k = bot + ' ' + (run.over === 'victory' ? 'won' : 'lost in period ' + run.period); ends[k] = (ends[k] || 0) + 1;
  } };
  plays('chaotic', 40 * SLOW, 1); plays('greedy', 14 * SLOW, 100); plays('thoughtful', 2 * SLOW, 200); return Object.keys(ends).sort().map((k) => ends[k] + ' ' + k).join(', ');
});

done();

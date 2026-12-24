/* BLEEDTHROUGH: whole days. Every way through every map, people who want only one thing, and random days with every call there is, judged one by one (judge.js).
     bun tests/walks.js [word] [--slow]
   A mistake in a random day is printed with the shortest list of calls that shows it. To look for more of them: bun tests/fuzz.js --days 2000 --all */
'use strict';
const { R, BT, SLOW, section, t, done, eq, ok, clone } = require('./kit.js'), U = BT.util;
const { sound, node } = require('./diary.js');
const { breeze, reach } = require('./steps.js');
const { day, judge, shorter, kind, slowest } = require('./judge.js'), { code } = require('./steps.js');

section('Every way through every map');
/* all lists of stops from here to the boss */
const roads = (run) => { const out = [], go = (n, path) => { const p = path.concat(n.id); if (!n.to.length) out.push(p); else n.to.forEach((id) => go(node(run, id), p)); }; R.ways(run).forEach((n) => go(n, [])); return out; };
const follow = (run, path, o) => { path.forEach((id) => { if (!R.ways(run).some((n) => n.id === id)) throw new Error('period ' + run.period + ': ' + id + ' can not be reached after ' + run.trail); R.walk(run, id); breeze(run, o); }); return run; };
t('can be walked to the end', () => {
  let ways = 0; for (let seed = 1; seed <= 10 * SLOW; seed++) {
    let run = R.newRun({ seed, kit: seed % 2 ? undefined : 'grandpa' }); breeze(run);
    for (let p = 1; p <= 5; p++) { const all = roads(run), ends = all.map((path) => { const r = follow(clone(run), path, { desk: ways++ % 2 ? 'take' : 'pass', lost: 3 }); eq([R.phase(r), r.period], p < 5 ? ['map', p + 1] : ['victory', 5], 'seed ' + seed + ', period ' + p + ', ' + path); sound(r); return r; }); run = ends[(seed * 5 + p) % ends.length]; if (p < 5) ok(all.length >= 4, 'only ' + all.length + ' ways in period ' + p); }
  } return ways + ' ways';
});
/* somebody who wants as many (or as few) stops of a kind as there are */
const most = (run, want) => roads(run).map((path) => ({ path, n: path.reduce((s, id) => s + want(node(run, id)), 0) })).sort((a, b) => b.n - a.n)[0].path;
const TASTES = { 'only classes': (n) => (n.kind === 'class' ? 1 : 0), 'only Detention': (n) => (n.kind === 'detention' ? 1 : 0), 'every fight': (n) => (n.foe ? 1 : 0), 'no fights': (n) => (n.foe ? -1 : 0), 'only the hallway': (n) => (n.kind === 'event' ? 1 : 0), 'only Eddie': (n) => (n.kind === 'eddie' ? 1 : 0), 'only Study Hall': (n) => (n.kind === 'study' ? 1 : 0) };
const count = {};
t('whoever wants only one thing gets through as well, and meets nobody twice', () => {
  for (const who in TASTES) for (let seed = 1; seed <= 14 * SLOW; seed++) {
    const run = R.newRun({ seed: seed * 3 }), met = [], stops = {}, seen = []; breeze(run);
    for (let p = 1; p <= 5; p++) most(run, TASTES[who]).forEach((id) => { const n = node(run, id); stops[n.kind] = (stops[n.kind] || 0) + 1; if (n.foe) { ok(!met.includes(n.foe), `${who}, seed ${seed * 3}: ${n.foe} again in period ${p}, after ${met}`); met.push(n.foe); } R.walk(run, id); if (n.kind === 'event') { const e = R.event.view(run).id; ok(!seen.includes(e), `${who}, seed ${seed * 3}: the event ${e} again in period ${p}, after ${seen}`); seen.push(e); } breeze(run); });
    eq(R.phase(run), 'victory'); const c = (count[who] = count[who] || { days: 0, fights: 0, most: 0, least: 99, kinds: {} }); c.days++; c.fights += met.length; c.most = Math.max(c.most, met.length); c.least = Math.min(c.least, met.length); Object.keys(stops).forEach((k) => { c.kinds[k] = (c.kinds[k] || 0) + stops[k]; });
  } return Object.keys(count).map((w) => w + ' ' + (count[w].fights / count[w].days).toFixed(1) + ' fights').join(', ');
});
t('an ordinary day is about 9 classes, a few Detentions, 4 bosses and the principal', () => {
  const sum = {}, N = 60 * SLOW; for (let seed = 1; seed <= N; seed++) { const run = R.newRun({ seed }), rng = U.rng(seed); breeze(run); while (R.phase(run) === 'map') { const n = rng.pick(R.ways(run)); sum[n.kind] = (sum[n.kind] || 0) + 1; R.walk(run, n.id); breeze(run); } }
  const per = (k) => (sum[k] || 0) / N, fights = per('class') + per('detention') + per('boss'); ok(per('class') >= 6 && per('class') <= 12, per('class') + ' classes'); ok(per('detention') >= 1 && per('detention') <= 4, per('detention') + ' Detentions'); eq(per('boss'), 5); ok(fights >= 13 && fights <= 19, fights + ' fights a day'); ['event', 'eddie', 'study'].forEach((k) => ok(per(k) >= 1.5 && per(k) <= 7, per(k) + ' ' + k)); return Object.keys(sum).map((k) => k + ' ' + per(k).toFixed(1)).join(', ');
});

section('Random days');
/* plays them all, puts equal mistakes together, and shows each with as few calls as possible */
function soak(from, n, o) {
  const kinds = {}, seen = {}; for (let s = from; s < from + n; s++) try { day(s, Object.assign({ seen }, o)); } catch (e) { if (!e.log) throw e; const k = kind(e); (kinds[k] = kinds[k] || []).push(e); }
  return { seen, bad: Object.values(kinds).sort((a, b) => b.length - a.length).map((list) => { const e = list.sort((a, b) => a.log.length - b.log.length)[0], s = shorter(e); return { n: list.length, seed: e.seed, text: String((s ? s.error : e).message).slice(0, 500), scene: e.scene, calls: s ? s.text : 'bun tests/fuzz.js --day ' + e.seed, at: String(e.stack).split('\n').slice(1, 4).join(' | ') }; }) };
}
const tell = (bad) => bad.map((b) => `${b.n} times, first in day ${b.seed}: ${b.text}\n   ${b.scene}\n   ${b.calls}`).join('\n');
const all = {};
t('every call does what the contract says, and what is not allowed does nothing', () => { const { seen, bad } = soak(1, 60 * SLOW, { fights: false, summer: true }); Object.assign(all, seen); if (bad.length) throw new Error(bad.length + ' kinds of mistakes\n' + tell(bad)); return `${seen.days} days, ${Object.keys(seen).filter((k) => k.startsWith('R.')).reduce((n, k) => n + seen[k], 0)} calls`; });
t('no call of the day keeps anybody waiting: 6 ms at most on a machine like this one, a phone needs five times as long', () => { const top = slowest().filter((x) => !['place', 'gadget', 'usePocket', 'strike', 'hold'].includes(x.step[0])); if (!top.length) return; ok(top[0].ms < 6, `${code(top[0].step)} takes ${top[0].ms.toFixed(1)} ms`); return `${code(top[0].step)} ${top[0].ms.toFixed(1)} ms`; });
t('a day fits into the pocket of a phone', () => { let most = 0; for (let seed = 1; seed <= 4; seed++) { const run = R.newRun({ seed: seed * 7 }); breeze(run, { desk: 'take' }); while (R.phase(run) === 'map') { R.walk(run, R.ways(run)[seed % R.ways(run).length].id); breeze(run, { desk: 'take' }); most = Math.max(most, JSON.stringify(run).length); } } ok(most < 80000, Math.round(most / 1024) + ' KB'); return 'at most ' + Math.round(most / 1024) + ' KB'; });
/* some things need a lucky day: a knickknack above a C at the right table. So he is led there, and both ends are seen */
t('arm wrestling for a knickknack: a grade up or a grade down, and a C is safe', () => {
  const ends = {}; for (let seed = 1; seed <= 400 && !(ends.better && ends.worse); seed++) {
    const id = R.pool('common')[0], run = reach('event', { seed, period: 1 + seed % 4, has: { trinkets: [id], grades: {}, taped: [], desk: [] } }), at = run.at;
    const sit = (grade) => { run.grades = { [id]: grade }; run.tv++; run.event = { id: 'armwrestle', at, deal: null, done: null, after: null }; return R.event.view(run).choices.find((c) => c.key === 'thing'); };
    ok(!sit(0).can && !sit(3).can, 'nothing to win or nothing to lose'); const c = sit(1), step = ['event.choose', c.i, id]; ok(c.can); judge(run, step).forEach((e) => { if (e.t === 'trinket') { ends[e.got] = 1; all['trinket ' + e.got] = 1; eq(run.grades[id], e.got === 'better' ? 2 : 0); } });
  } eq(Object.keys(ends).sort(), ['better', 'worse']);
});
t('and everything has happened in them', () => {
  const want = ['R.walk', 'R.take', 'R.pass', 'R.stick', 'R.sell', 'R.tapeUp', 'R.stall.buy', 'R.stall.upgrade', 'R.stall.shake', 'R.stall.leave', 'R.study.rest', 'R.study.learn', 'R.event.choose', 'R.event.leave', 'R.usePocket', 'R.enterSummer', 'candy', 'heart', 'tape', 'trinket new', 'trinket better', 'trinket worse', 'trinket sold', 'trinket gone', 'trinket taped', 'level', 'pocket', 'sticker', 'gum', 'end over', 'end victory']; const never = want.filter((k) => !all[k]); eq(never, [], 'never happened');
});

module.exports = { soak, tell, roads, follow };
if (require.main === module) done();

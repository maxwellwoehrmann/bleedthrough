/* BLEEDTHROUGH: what is left of a day when it is over: the bed, the yearbook, the records, homework, what is buried and what was lost (UI.meta in src/ui/sheets.js, which needs no screen for it).
     bun tests/nights.js [word] */
'use strict';
const path = require('path'), { R, BT, section, t, later, done, eq, ok, show, every, clone } = require('./kit.js');
const { THINGS, breeze, to, call, has } = require('./steps.js'), { ruler, sash, wad } = THINGS;

/* a browser made of nothing, and a drawer that can be emptied */
const drawer = new Map(), nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : nothing), apply: () => nothing, construct: () => nothing, set: () => true });
globalThis.localStorage = { getItem: (k) => (drawer.has(k) ? drawer.get(k) : null), setItem: (k, v) => { drawer.set(k, String(v)); }, removeItem: (k) => { drawer.delete(k); } };
globalThis.window = globalThis; globalThis.document = nothing; globalThis.addEventListener = () => {}; BT.Skin = BT.Skin || nothing;
let UI = null, why = ''; try { require(path.join(__dirname, '../src/ui/sheets.js')); UI = BT.UI; } catch (e) { why = String(e.stack).split('\n').slice(0, 2).join(' '); }

const TODAY = '2026-12-24', store = BT.util.store, empty = (m) => { drawer.clear(); if (m) store.set('meta', m); }, meta = () => clone(UI.meta.get());
/* a day of somebody, from the bed to the report card. how: 'won', 'lost' in period p, or 'left' */
function live(o, how, p = 2, on) {
  const run = R.newRun(UI.meta.start(Object.assign({ kit: 'backpack', honors: 0 }, o))), see = () => UI.meta.see(run); store.set('run', run); breeze(run, { desk: 'take' }); see(); if (on) on(run);
  while (R.phase(run) === 'map') { if (how !== 'won' && run.period === p) break; to(run, 'boss', { desk: 'take' }); breeze(run, { desk: 'take' }); see(); }
  if (how === 'lost') { to(run, (n) => !!n.foe, { desk: 'take' }); R.startPage(run); call(run, ['lose']); R.finishPage(run); }
  const sum = R.summary(run), end = UI.meta.finish(run, sum, TODAY, null); run.filed = true; return { run, end, sum };
}

section('Overnight');
t('the save can be read without a screen', () => ok(UI && UI.meta, why || 'no UI.meta'));
if (UI && UI.meta) {
  const kits = () => Object.keys(R.KITS).filter((id) => id !== 'backpack');
  t('one new thing on the bed for every day that is finished, however it ended, and never two', () => { empty(); let have = []; for (let i = 0; i < kits().length + 2; i++) { const { end } = live({ seed: 100 + i }, i % 3 ? 'lost' : 'won', 1 + (i % 4)); ok(end.kits.length <= 1, 'two in one night: ' + end.kits); eq(end.kits.length, i < kits().length ? 1 : 0, 'night ' + (i + 1)); const now = meta().kits; eq(now.length, have.length + end.kits.length); end.kits.forEach((id) => ok(!have.includes(id) && UI.meta.has(id), id)); have = now; } eq(have.slice().sort(), kits().sort(), 'in the end all of them'); });
  t('a day that is walked out of brings nothing', () => { empty(); const { end } = live({ seed: 3 }, 'left'); eq([end.kits, meta().kits], [[], []]); ok(UI.meta.has('backpack') && !UI.meta.has('grandpa')); });
  t('what is buried is dug up on the next day of your own, one grade higher, and only once', () => {
    empty(); const { run } = live({ seed: 5 }, 'lost', 2, (r) => { r.buried = { id: ruler, grade: 1 }; }); ok(run.buried); eq(meta().capsule, { id: ruler, grade: 1 }); const hw = UI.meta.start({ seed: 'daily-' + TODAY, daily: TODAY }); eq([hw.capsule, hw.lost], [null, null], 'homework knows nothing about you'); eq(meta().capsule, { id: ruler, grade: 1 }, 'and digs nothing up');
    const next = R.newRun(UI.meta.start({ seed: 6, kit: 'backpack' })); eq(next.grades[ruler], 2); store.set('run', next); breeze(next); to(next, 'boss'); breeze(next); store.set('run', next); eq(meta().capsule, null); ok(!R.newRun(UI.meta.start({ seed: 7, kit: 'backpack' })).trinkets.includes(ruler), 'dug up twice');
  });
  t('what you lost lies in the Lost and Found: the best thing you had on you', () => { empty(); live({ seed: 8 }, 'lost', 2, (r) => has(r, { trinkets: [sash, ruler, wad], grades: { [sash]: 0, [ruler]: 3, [wad]: 1 } })); const m = meta(); ok(m.lost && R.TRINKETS[m.lost.id], show(m.lost)); eq(R.newRun(UI.meta.start({ seed: 9 })).lost.id, m.lost.id); });
  t('homework counts once, a second try and a dare change nothing of it', () => {
    empty(); const a = live({ seed: 'daily-' + TODAY, daily: TODAY }, 'lost', 1), first = meta().daily[TODAY]; ok(first && first.grade === a.sum.grade, show(first)); live({ seed: 'daily-' + TODAY, daily: TODAY, practice: true }, 'lost', 3); eq(meta().daily[TODAY], first, 'the second try'); live({ seed: 5, dare: { pages: 3 } }, 'lost', 2); eq(meta().daily[TODAY], first);
  });
  ('rough' in UI.meta.start({}) ? t : later)('the morning after a day that ended in period 1 goes easy on you, once', () => { empty(); live({ seed: 30 }, 'lost', 1); eq(!!R.newRun(UI.meta.start({ seed: 31 })).rough, true); empty(); live({ seed: 30 }, 'lost', 1); live({ seed: 32 }, 'lost', 3); eq(!!UI.meta.start({ seed: 33 }).rough, false, 'after a longer one'); empty(); live({ seed: 30 }, 'lost', 1); eq(!!UI.meta.start({ seed: 'daily-' + TODAY, daily: TODAY }).rough, false, 'homework is the same for everybody'); });
  t('looking twice counts once: people, stars, things', () => { empty(); const { run } = live({ seed: 12 }, 'lost', 3), m = meta(); UI.meta.see(run); UI.meta.see(run); eq(meta(), m); const sum = Object.values(m.past).reduce((n, p) => n + p.won, 0); eq(sum, run.way.filter((q) => q.foe && q.end === 'won').length, 'fights won'); });
  t('a day that goes on into Summer School is still one day', () => { empty(); const { run } = live({ seed: 13 }, 'won'), m = meta(); eq([m.runs, m.wins, m.history.length], [1, 1, 1]); run.over = 'victory'; R.enterSummer(run); breeze(run); to(run, (n) => !!n.foe); R.startPage(run); call(run, ['lose']); R.finishPage(run); const end = UI.meta.finish(run, R.summary(run), TODAY, null), n = meta(); eq([n.runs, n.wins, n.history.length, end.kits], [1, 1, 1, []]); });
  t('honors open one after the other, and the badge on a kit is the best you did with it', () => { empty(); const a = live({ seed: 14 }, 'won'); eq([a.end.honors, meta().honors, meta().patches.backpack], [1, 1, 0]); const b = live({ seed: 15, honors: 1 }, 'won'); eq([b.end.honors, meta().honors, meta().patches.backpack], [2, 2, 1]); const c = live({ seed: 16, honors: 0 }, 'won'); eq([c.end.honors, meta().honors, meta().patches.backpack], [0, 2, 1]); live({ seed: 17, honors: 2 }, 'lost', 1); eq(meta().honors, 2, 'losing opens nothing'); });
  t('a save from the old school is taken along, whatever is in it', () => {
    const old = [{ v: 2, rival: { id: 'gym', trinket: ruler, grade: 2, period: 2 }, bags: ['lunchbox', 'artKit'], owed: ['science'], feats: ['firstPage', 'firstBoss'], honors: 3, wins: 2, runs: 9, best: { hit: 367e4, chain: 11, pages: 13 }, daily: { '2026-12-23': { grade: 'B' } }, history: [{ grade: 'A+', pages: 13, hit: 5e5, backpack: 'plain', at: '2026-12-22' }], last: { backpack: 'artKit', honors: 2 }, beatenFoes: ['gym', 'art'], past: { gym: { won: 2, lost: 1, last: 'won' } } }, { feats: ['hoarder'], beatenFoes: ['myth'] }, { v: 2 }, {}, { v: 2, history: null, best: null, last: null, past: null, daily: null }];
    every(old, (m, i) => { empty(m); const n = meta(); eq(n.v, 3); ok(n.kits.every((id) => R.KITS[id]) && Array.isArray(n.history) && n.best && n.last && n.past && n.daily, show(n)); live({ seed: 20 + i }, 'lost', 1); }); empty(old[0]); const n = meta(); eq([n.kits.length, n.owed.length, n.lost, n.honors, n.lastYear.hit, n.best.hit], [2, 1, { id: ruler, grade: 2 }, 3, 367e4, 0]);
  });
}

done();

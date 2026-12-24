/* BLEEDTHROUGH — plays a few hundred school days and reports how they went.

   bun tools/sim.js                          the careful one, the greedy one and the cat, 200 days each
   bun tools/sim.js --bot thoughtful --n 400 --honors 3 --kit frog --style strike+double --jobs 2
   bun tools/sim.js --styles --n 100         the careful one going for one style all day, one row per style (--styles strike,long+angles: only these)
   bun tools/sim.js --kits --n 100           one row per kit            --levels: one row per honors level
   bun tools/sim.js --lift --n 100           win rate with each knickknack in the bag from the first morning (--lift ruler,fork: only these)
   bun tools/sim.js --teach --jobs 4         learns what everything is worth, writes it into src/rules/bots.js (R.bots.BOOK) and prints it as a table:
                                             how much cheaper a fight gets with it, and how sure that is. Run it after every change to the rules.
                                             4,000 sparring fights with random bags (--fights), then 2 x 600 days on paper (--n); --real 200: real days
                                             as well, to see whether the book tells the truth   --dry: writes nothing
                                             --seconds 50 --save spar.jsonl: a bit at a time, going on from the same file; then once without --seconds
   bun tools/sim.js --book                   that table again, from what is in the book now
   bun tools/sim.js --turns --n 40           how many turns ask a real question, by kind of fight (see question() below)
   bun tools/sim.js --set flood=2,bleedEvery=2   try a number from tuning.js without saving it (--set fights.0.1.hp=300)
   --paper yes: fights are drawn from the book instead of played (see onPaper in bots.js), many more days a minute.
   --seed 1000 changes the first seed. --json prints raw days. Whether a day is tense: tools/tension.js.                                 */
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const BT = require(path.join(__dirname, '..', 'tests', 'load.js')), R = BT.Rules, U = BT.util, fmt = U.fmt;

const args = {};
process.argv.slice(2).forEach((a, i, all) => { if (a.startsWith('--')) args[a.slice(2)] = all[i + 1] !== undefined && !all[i + 1].startsWith('--') ? all[i + 1] : true; });
if (typeof args.set === 'string') args.set.split(',').forEach((x) => {
  const [k, v] = x.split('='), p = k.split('.'), last = p.pop(), at = p.reduce((o, q) => o[q], R.TUNING);
  if (at === undefined || at[last] === undefined) throw new Error('no such number: ' + k);
  at[last] = +v;
});

/* ---------- does this turn ask anything? ----------
   Every square is tried on a copy. Three things a sensible person may want from it: hit them now, not get hit, and have something
   bigger ready next turn. A turn asks a real question when no square gives you the first two at once ('split'), when their O's cannot
   all be stopped ('overrun'), or when waiting is clearly worth more than the line you could take ('greed').
   'forced' = something to stop, and the square that stops it is also the best square. 'win' = it is over. 'calm' = none of that. */
const luck = U.rng(1);
function question(run) {
  const D = run.duel, list = R.moves(run).map((m) => {
    luck.state = 7; const I = R.imagine(run, luck), hp = D.foe.hp; R.act(I, m); const J = I.D, dealt = Math.max(0, hp - J.foe.hp) / hp;
    let next = 0; if (!J.over) { J.plan = { places: [], special: null, twist: null }; J.placesLeft = 1; J.standing = false; R.moves(I.run).forEach((q) => { const p = R.preview(I.run, q.r, q.c); if (p) next = Math.max(next, Math.min(1, p.landed / Math.max(1, J.foe.hp))); }); }
    return { dealt, next: J.over === 'win' ? 1 : next, lost: J.over === 'loss' ? 99 : I.lost || 0, win: J.over === 'win' };
  });
  if (list.some((x) => x.win)) return 'win';
  const most = Math.max(...list.map((x) => x.dealt)), least = Math.min(...list.map((x) => x.lost)), worst = Math.max(...list.map((x) => x.lost)), all = (x) => x.dealt + (1 - x.dealt) * x.next, best = Math.max(...list.map(all));
  if (R.threats(run).lines.length && least > 0) return 'overrun';
  if (worst > least) {
    const hold = list.filter((x) => x.lost === least), good = most > 0 ? (x) => x.dealt >= most * 0.75 : (x) => all(x) >= best * 0.75;
    return hold.some(good) ? (hold.length <= 2 ? 'forced' : 'calm') : 'split';
  }
  if (most > 0 && !list.some((x) => x.dealt >= most * 0.75 && all(x) >= best * 0.8)) return 'greed';
  return 'calm';
}

/* ====================================================================================================== one day */
/* what you have, short: this is what the book is learned from */
const snap = (run) => ({ h: run.hearts, m: run.heartsMax, c: run.candy, t: run.trinkets.map((id) => [id, R.grade(run, id)]), v: Object.values(run.moves), s: run.stickers.map((q) => q.id), k: run.pockets.slice(), n: R.spots(run).filter((q) => !q).length, e: run.tape });
function day(o) {
  const run = R.newRun({ seed: o.seed, kit: o.kit, honors: o.honors }), bot = R.bots[o.bot || 'thoughtful'];
  R.bots.style = o.style ? o.style.split('+') : null; R.bots.whim = o.whim || 0; R.bots.paper = !!o.paper;
  if (o.give) { run.trinkets.push(o.give); run.grades[o.give] = 0; run.tv++; }
  const rec = { seed: o.seed, bot: o.bot || 'thoughtful', kit: run.kit, style: o.style, honors: o.honors, whim: o.whim, won: 0, end: null, stops: [] };
  let at = null, asked = -1;
  for (let guard = 0; guard < 9000; guard++) {
    const a = bot(run); if (!a) break;
    if (a.type === 'walk') { const n = R.ways(run).find((x) => x.id === a.id); at = { p: run.period, row: n.row, kind: n.kind, foe: n.foe, pay: n.pay, h: run.hearts, c: run.candy, lost: 0 }; if (o.snaps) at.was = snap(run); rec.stops.push(at); }
    if (a.type === 'start' || a.type === 'paper') Object.assign(at, { had: run.hearts, hits: [], links: 0, lines: 0, asks: {}, used: 0 }, o.snaps ? { snap: snap(run) } : null);
    if (o.turns && a.type === 'place' && run.duel.turn !== asked) { asked = run.duel.turn; const q = question(run); at.asks[q] = (at.asks[q] || 0) + 1; }
    if (a.type === 'pocket' && at) at.used = (at.used || 0) + 1;
    if (a.type === 'stall' && a.op !== 'leave') at.deals = (at.deals || 0) + 1;
    if (a.type === 'study') at.did = a.op === 'learn' ? (a.trinket ? 'knickknack' : 'move') : a.op;
    if (a.type === 'event' && a.op !== 'leave') { const v = R.event.view(run); at.did = v.id + ': ' + v.choices[a.i].key; }
    const ev = R.bots.apply(run, a);
    if (at && at.hits) ev.forEach((e) => { if (e.t === 'score') { at.hits.push(e.damage); at.links = Math.max(at.links, e.step); at.lines = Math.max(at.lines, e.lines.length); } if (e.t === 'hit') at.lost += Math.min(e.hearts, e.hearts + (e.left || 0)); });
    if (a.type === 'finish') { const D = run.duel; Object.assign(at, { turns: D.turn, hp: D.foe.hpMax, dealt: D.dealt, won: D.over === 'win' ? 1 : 0, late: D.late, left: run.over ? 0 : run.hearts }); at.top = Math.max(0, ...at.hits); at.n = at.hits.length; delete at.hits; asked = -1; }
    if (!R.phase(run).match(/duel|finish/) && at) { at.h1 = run.hearts; at.c1 = run.candy; if (o.snaps) at.now = snap(run); }
  }
  rec.won = run.over === 'victory' ? 1 : 0;
  rec.end = rec.won ? null : { p: Math.min(5, run.period), kind: run.death.kind, who: run.death.subject, src: run.death.src };
  Object.assign(rec, { best: run.stats.bestHit, first: run.stats.firstHit, chain: run.stats.longestChain, combo: run.stats.maxCombo, long: run.stats.longestLine, taps: run.taps, h: run.hearts, c: run.candy, t: run.trinkets.map((id) => [id, R.grade(run, id)]), v: run.moves, tapes: run.stats.tapes, sold: run.stats.sold, melts: run.stats.melts, bought: run.stats.bought, regrades: run.stats.regrades, pockets: run.stats.pockets, styles: R.builds(run) });
  return rec;
}

/* One fight with a made-up bag, for the book: a random place of the day, random things in it, half of the time things of one style. Every such
   fight asks about five knickknacks, some levels, stickers and contraband at once, and costs a quarter of what it costs inside a day. */
const TRY = ['share', 'edge', 'danger', 'dear', 'next', 'bold', 'ink', 'wait'], DEEP = { squares: [4, 5, 6, 8, 11], few: [2, 3, 4], peeks: [1, 2, 3], targets: [2, 3, 5], tries: [1, 2, 4] };
/* by period, fewest and most of: things, grades raised, levels raised, stickers. What the careful one really has with him by then, and a bit around it */
const BAG = [[0, 3, 0, 1, 0, 2, 0, 1], [2, 5, 0, 2, 1, 5, 0, 3], [4, 7, 0, 4, 2, 8, 1, 5], [5, 8, 1, 6, 5, 11, 2, 6], [6, 9, 1, 7, 7, 13, 4, 8]];
function spar(seed) {
  const r = U.rng(U.hash('spar' + seed)), p = [1, 2, 2, 3, 3, 3, 4, 4, 4, 5][r.int(10)], kits = Object.keys(R.KITS), run = R.newRun({ seed: 700000 + seed, kit: r() < 0.4 ? 'backpack' : r.pick(kits) }), some = (k) => BAG[p - 1][k] + r.int(BAG[p - 1][k + 1] - BAG[p - 1][k] + 1);
  run.period = p; run.desk = []; run.trinkets = []; run.grades = {}; run.taped = []; run.box = null; run.stickers = []; run.pockets = []; R.unfold(run);
  const style = r() < 0.5 ? r.pick(Object.keys(R.STYLES)) : null, all = Object.keys(R.TRINKETS).filter((id) => !R.gone(id) && (p > 1 || R.TRINKETS[id].rarity !== 'mythical')), mine = style && all.filter((id) => R.stylesOf(id, 'trinket').includes(style));
  for (let n = some(0), g = 0; run.trinkets.length < n && g < 99; g++) { const id = r.pick(mine && r() < 0.65 ? mine : all); if (!run.trinkets.includes(id)) { run.trinkets.push(id); run.grades[id] = 0; } }
  for (let i = run.trinkets.length ? some(2) : 0; i > 0; i--) { const id = r.pick(run.trinkets); run.grades[id] = Math.min(3, run.grades[id] + 1); }
  for (let i = some(4); i > 0; i--) { const own = style && r() < 0.5 && Object.keys(R.MOVES).filter((m) => R.MOVES[m].styles.includes(style)), id = r.pick(own && own.length ? own : Object.keys(R.MOVES)); run.moves[id] = Math.min(9, run.moves[id] + 1); }
  for (let i = some(6), at = r.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((k) => [k >> 2, k & 3])); i > 0; i--) run.stickers.push({ id: r.pick(Object.keys(R.STICKERS)), r: at[i][0], c: at[i][1] });
  for (let i = r.int(3); i > 0; i--) run.pockets.push(r.pick(Object.keys(R.CONTRABAND)));
  run.candy = r.int(30); run.hearts = Math.max(6, Math.round(run.heartsMax * (r() < 0.5 ? 1 : 0.45 + 0.55 * r()))); run.tv++;
  const nodes = run.map.rows.flat().filter((n) => n.foe), hard = nodes.filter((n) => n.kind !== 'class'), node = p < 5 && r() < 0.45 ? r.pick(nodes) : r.pick(hard);
  run.at = node.id; run.door = true; run.met = [node.foe]; run.way = [{ period: p, id: node.id, kind: node.kind, foe: node.foe, end: null, lost: 0, hearts: run.hearts }]; R.person(node.foe);
  const s = { p, row: node.row, kind: node.kind, foe: node.foe, had: run.hearts, lost: 0, snap: snap(run) };
  /* and he plays it a little differently every time: more careful, more daring. That way the same fights tell what would be better */
  const W = R.bots.WAY, was = Object.assign({}, W); s.w = TRY.map((k) => Math.round(100 * (2 * r() - 1)) / 100); TRY.forEach((k, i) => { W[k] = was[k] * Math.exp(0.7 * s.w[i]); });
  /* and how much he thinks about: what does it bring, what does it cost in time? */
  for (const k in DEEP) { W[k] = r.pick(DEEP[k]); s.w.push(Math.round(100 * Math.log2(W[k] / was[k])) / 100); } const clock = process.cpuUsage();
  R.bots.style = null; R.bots.whim = 0; R.startPage(run);
  for (let g = 0; g < 900 && !run.duel.over; g++) R.bots.apply(run, R.bots.careful(run)).forEach((e) => { if (e.t === 'hit') s.lost += e.hearts; });
  Object.assign(s, { turns: run.duel.turn, won: run.duel.over === 'win' ? 1 : 0, left: run.hearts }); Object.assign(W, was); const c = process.cpuUsage(clock); s.ms = Math.round((c.user + c.system) / 100) / 10;
  return { seed, spar: 1, kit: run.kit, won: 0, stops: [s] };
}

/* ====================================================================================================== small statistics */
const sum = (l, f) => l.reduce((n, x) => n + (f ? f(x) : x), 0), mean = (l, f) => (l.length ? sum(l, f) / l.length : 0);
const q = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
const pc = (a, b, d = 0) => (b ? ((100 * a) / b).toFixed(d) : '0') + '%', pad = (s, n) => String(s).padStart(n), fit = (s, n) => String(s).padEnd(n);
const three = (l, f = String) => [0.1, 0.5, 0.9].map((x) => f(q(l, x))).join('/');
const sure = (w, n) => Math.round(196 * Math.sqrt(Math.max(0.09, (w / n) * (1 - w / n)) / Math.max(1, n)));
const NAMES = { thoughtful: 'THE CAREFUL ONE', greedy: 'THE GREEDY ONE', chaotic: 'A PENCIL TAPED TO A CAT' };

function report(bot, days, ms) {
  const n = days.length, won = days.filter((d) => d.won), fights = days.flatMap((d) => d.stops.filter((s) => s.turns));
  console.log(`\n=== ${NAMES[bot] || bot} · ${n} days · ${(ms / 1000).toFixed(0)} s ===`);
  console.log(`wins ${pc(won.length, n)} ± ${sure(won.length, n)}   taps a day ${q(days.map((d) => d.taps), 0.5)}   stops ${mean(days, (d) => d.stops.length).toFixed(1)}, fights ${(fights.length / n).toFixed(1)}`);
  console.log('                    a day   die   turns 10/50/90   won in one   their health   best hit   hearts lost 10/50/90   sat down with   used in it   links 90%');
  const row = (name, l) => { const w = l.filter((s) => s.won); console.log(`  ${fit(name, 16)} ${pad((l.length / n).toFixed(2), 6)} ${pad(pc(l.length - w.length, l.length), 5)}   ${pad(three(w.map((s) => s.turns)), 14)}   ${pad(pc(w.filter((s) => s.turns === 1).length, w.length), 10)}   ${pad(fmt(q(l.map((s) => s.hp), 0.5)), 12)}   ${pad(fmt(q(l.map((s) => s.top), 0.5)), 8)}   ${pad(three(l.map((s) => s.lost)), 20)}   ${pad(mean(l, (s) => s.had).toFixed(0), 13)}   ${pad(mean(l, (s) => s.used || 0).toFixed(2), 10)}   ${pad(q(l.map((s) => s.links), 0.9), 9)}`); };
  for (let p = 1; p <= 5; p++) ['class', 'detention', 'boss'].forEach((k) => { const l = fights.filter((s) => s.p === p && s.kind === k); if (l.length) row(p === 5 ? 'the principal' : `${p} ${k}`, l); });
  const ends = {}; days.forEach((d) => { if (d.end) { const k = d.end.src; ends[k] = (ends[k] || 0) + 1; } });
  console.log(`  killed by: ${Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + pc(v, n - won.length)).join(', ') || 'nobody'}`);
  const kinds = {}; days.forEach((d) => d.stops.forEach((s) => { kinds[s.kind] = (kinds[s.kind] || 0) + 1; })); console.log(`  stops a day: ${Object.entries(kinds).map(([k, v]) => k + ' ' + (v / n).toFixed(1)).join('  ')}   candy left over at the end ${q(days.map((d) => d.c), 0.5)}   bought ${mean(days, (d) => d.bought).toFixed(1)}, upgraded ${mean(days, (d) => d.regrades).toFixed(1)}, melted ${mean(days, (d) => d.melts).toFixed(1)}, sold ${mean(days, (d) => d.sold).toFixed(1)}, taped ${mean(days, (d) => d.tapes).toFixed(1)}, contraband used ${mean(days, (d) => d.pockets).toFixed(1)}`);
  if (won.length) console.log(`  winning days: best hit ${three(won.map((d) => d.best), fmt)}, longest strike-through ${three(won.map((d) => d.chain))}, most lines at once ${three(won.map((d) => d.combo))}`);
  const by = {}; fights.forEach((s) => { const k = s.kind + ' ' + s.foe, x = (by[k] = by[k] || { n: 0, dead: 0, lost: 0, turns: 0 }); x.n++; x.dead += 1 - s.won; x.lost += s.lost; x.turns += s.turns; });
  const list = Object.entries(by).filter(([k, x]) => x.n > 4 && !k.includes('principal')).sort((a, b) => b[1].lost / b[1].n - a[1].lost / a[1].n), show = (l) => l.map(([k, x]) => `${k} ${(x.lost / x.n).toFixed(1)}`).join('  ');
  if (list.length > 11) console.log(`  who costs most hearts: ${show(list.slice(0, 6))}\n  and least: ${show(list.slice(-6).reverse())}`);
  if (fights.some((s) => Object.keys(s.asks || {}).length)) {
    console.log('  turns               asked   a question   split overrun greed   forced  calm   win');
    ['class', 'detention', 'boss'].forEach((k) => [1, 2, 3, 4, 5].forEach((p) => { const all = {}; let m = 0; fights.filter((s) => s.kind === k && s.p === p).forEach((s) => { for (const x in s.asks) { all[x] = (all[x] || 0) + s.asks[x]; m += s.asks[x]; } }); if (!m) return; const s = (x) => pad(pc(all[x] || 0, m), 6); console.log(`  ${fit(p + ' ' + k, 16)} ${pad(m, 8)}   ${pad(pc((all.split || 0) + (all.overrun || 0) + (all.greed || 0), m), 10)}   ${s('split')} ${s('overrun')} ${s('greed')}  ${s('forced')} ${s('calm')} ${s('win')}`); }));
  }
}
/* one line per kind of day */
function line(name, d) {
  const n = d.length, w = d.filter((x) => x.won), ends = {}; d.forEach((x) => { if (x.end) { const k = x.end.p === 5 ? 'principal' : x.end.p + ' ' + x.end.kind; ends[k] = (ends[k] || 0) + 1; } });
  const mid = (f) => q((w.length > 4 ? w : d).map(f), 0.5);
  console.log(`  ${fit(name, 16)} ${pad(pc(w.length, n), 5)} ± ${fit(sure(w.length, n), 3)} links ${pad(mid((x) => x.chain), 3)}  lines ${pad(mid((x) => x.combo), 2)}  longest ${pad(mid((x) => x.long), 2)}  best hit ${pad(fmt(mid((x) => x.best)), 7)}   lost at ${Object.entries(ends).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + pc(v, n)).join(', ')}`);
}

/* ====================================================================================================== learning the book
   The hearts a fight costs are explained by where it is, who it is, and everything you had with you when you sat down:
       cost = exp(where + who - strength),   strength = the sum of what everything of yours takes off
   Things that nobody has seen often are pulled towards the average of their rarity (that is what `pull` does), so a handful of lucky days
   does not make a legend. Then: how likely is it to survive a fight of a certain cost, how good does a day look at the start of a period,
   and what does a room bring on average. The days are played by the careful one, who does something else for once now and then.          */
function solve(A, b) {                          // Cholesky; A is symmetric and positive
  const n = b.length, L = A.map((r) => r.slice());
  for (let i = 0; i < n; i++) { for (let j = 0; j <= i; j++) { let s = L[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(1e-9, s)) : s / L[j][j]; } }
  const y = new Array(n), x = new Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  /* how sure: the diagonal of the inverse */
  const sd = Array.from({ length: n }, (_, c) => { const z = new Array(n).fill(0); for (let i = c; i < n; i++) { let s = i === c ? 1 : 0; for (let k = c; k < i; k++) s -= L[i][k] * z[k]; z[i] = s / L[i][i]; } return Math.sqrt(sum(z, (v) => v * v)); });
  return { x, sd };
}
/* rows: [{ f: [[feature, value], ...], y, w }]. kind 'cost': y is a cost, exp() on the way out; 'odds': y is 0 or 1. pull(feature) -> [towards what, how hard] */
function regress(rows, kind, pull, turns = 12) {
  const names = [], index = {}, id = (k) => (index[k] === undefined ? ((index[k] = names.length), names.push(k), index[k]) : index[k]);
  const X = rows.map((r) => r.f.map(([k, v]) => [id(k), v])), n = names.length, P = names.map(pull); let b = P.map(([to]) => to), out = null, noise = 1;
  for (let t = 0; t < turns; t++) {
    const A = Array.from({ length: n }, () => new Array(n).fill(0)), g = new Array(n).fill(0); let chi = 0;
    X.forEach((x, i) => {
      let e = 0; for (const [j, v] of x) e += b[j] * v; e = Math.max(-9, Math.min(9, e));
      const m = kind === 'cost' ? Math.exp(e) : 1 / (1 + Math.exp(-e)), w = (kind === 'cost' ? Math.max(0.15, m) : Math.max(0.01, m * (1 - m))) / noise, z = e + (rows[i].y - m) / (w * noise);
      chi += ((rows[i].y - m) * (rows[i].y - m)) / (w * noise);
      for (const [j, v] of x) { g[j] += w * v * z; for (const [k, u] of x) if (k <= j) A[j][k] += w * v * u; }
    });
    for (let j = 0; j < n; j++) { A[j][j] += P[j][1]; g[j] += P[j][1] * P[j][0]; for (let k = 0; k < j; k++) A[k][j] = A[j][k]; }
    out = solve(A, g); b = out.x; if (kind === 'cost') noise = Math.max(1, chi / rows.length);
  }
  const val = {}, sd = {}; names.forEach((k, j) => { val[k] = b[j]; sd[k] = out.sd[j]; });
  return { val, sd, noise };
}
const late = (p) => Math.min(1, Math.max(0, (p - 1.5) / 2)), RARE = R.TUNING.rarity, MOVES = Object.keys(R.MOVES);
/* everything of yours, as features with a minus: strength */
function mine(s, kit, p) {
  const f = [], l = late(p), count = {}, add = (k, v) => { if (v) f.push([k, -v]); };
  s.t.forEach(([id, g]) => {
    const r = R.TRINKETS[id] ? R.TRINKETS[id].rarity : 'common';
    add('rarity ' + r, 1); add('thing0 ' + id, 1 - l); add('thing1 ' + id, l); add('grade ' + r, g); add('up ' + id, g);
    R.stylesOf(id, 'trinket').forEach((k) => { count[k] = (count[k] || 0) + 1; });
  });
  s.v.forEach((n, i) => add('move ' + MOVES[i], n - 1));
  add('fit', sum(Object.values(count), (n) => Math.max(0, n - 1)) + sum(s.v, () => 0) + sum(MOVES, (m) => 0.5 * sum(R.MOVES[m].styles, (k) => Math.min(4, count[k] || 0) * Math.min(3, s.v[MOVES.indexOf(m)] - 1))));
  s.s.forEach((id) => add('sticker ' + id, 1)); s.k.forEach((id) => add('pocket ' + id, 1));
  add('kit ' + kit, 1); if (kit === 'halloween' || s.t.some(([id]) => id === 'lunchMoney')) add('purse', s.c / 10);
  return f;
}
const force = (sd) => 1 / (sd * sd);
/* all: sparring and real days, for what a fight costs. days: what the look of a day is learned from, real ones or days on paper */
function learn(all, days) {
  const fights = all.flatMap((d) => d.stops.filter((s) => s.snap).map((s) => Object.assign({ kit: d.kit, day: d }, s)));
  /* somebody who was thrown out would have lost more than he had */
  const cost = (s) => (s.won ? Math.max(0, s.had - (s.left === undefined ? s.had - s.lost : s.left)) : s.had + 3);
  /* the numbers of the fight: what they bite, against the health that is usual in that period (the Class in the middle of the map; the principal) */
  const K = R.TUNING, hpAt = K.fights.map((l) => l[Math.floor(l.length / 2)].hp).concat(K.bosses[4].hp), spec = (s) => (s.x = s.x || R.pageSpec({ period: s.p, honors: 0, kit: s.kit }, s));
  const rows = fights.map((s) => { const x = spec(s); return { y: cost(s), f: [['bite', Math.log(x.bite)], ['at ' + s.p, 1], ['hp', Math.log(x.hp / hpAt[s.p - 1])], ['os', x.os - 1], [s.kind + ' any', s.kind === 'class' ? 0 : 1], [s.kind + ' ' + s.p, s.kind === 'class' ? 0 : 1], [(s.kind === 'boss' ? 'boss_ ' : 'who ') + s.foe, 1], ['hearts', s.snap.h / s.snap.m - 0.7]].filter((q) => q[1]).concat((s.w || []).map((y, i) => ['way ' + (TRY[i] || Object.keys(DEEP)[i - TRY.length]), y]).filter((q) => q[1]), mine(s.snap, s.kit, s.p)) }; });
  const old = R.bots.BOOK;
  const M = regress(rows, 'cost', (k) => {
    const [a, id] = k.split(' ');
    if (a === 'bite') return [1, force(0.05)]; if (a === 'at') return [0.3, 0.1]; if (a === 'hp') return [0.45, force(0.2)]; if (a === 'os') return [0.3, force(0.2)];
    if (a === 'detention' || a === 'boss') return [id === 'any' ? 0.2 : 0, force(id === 'any' ? 0.4 : 0.15)]; if (a === 'who' || a === 'boss_') return [0, force(0.3)]; if (a === 'hearts') return [0, 0.5]; if (a === 'way') return [0, force(0.1)];
    if (a === 'rarity') return [[0.05, 0.08, 0.12, 0.16][RARE.indexOf(id)], force(0.05)]; if (a === 'thing0' || a === 'thing1') return [0, force(0.09)];
    if (a === 'grade') return [0.05, force(0.04)]; if (a === 'up') return [0, force(0.035)];
    if (a === 'move') return [0.04, force(0.05)]; if (a === 'fit') return [0.015, force(0.02)]; if (a === 'sticker') return [0.05, force(0.05)]; if (a === 'pocket') return [0.05, force(0.08)]; if (a === 'kit') return [0, force(0.12)];
    return [0, 1];
  });
  /* the time a turn takes, explained the same way */
  const timed = fights.filter((s) => s.ms && s.turns), T = timed.length > 80 ? regress(timed.map((s) => ({ y: s.ms / s.turns, f: [['one', 1], ['p ' + s.p, 1], ['things', s.snap.t.length - 5]].concat(s.w.slice(TRY.length).map((y, i) => [Object.keys(DEEP)[i], y])) })), 'cost', () => [0, 0.5]) : null, time = T ? Object.keys(DEEP).map((k) => [k, T.val[k] || 0]) : [];
  const v = (k, or = 0) => (M.val[k] === undefined ? or : M.val[k]), r3 = (x) => Math.round(x * 1000) / 1000, table = (ids, f) => Object.fromEntries(ids.map((id) => [id, f(id)]));
  const book = Object.assign({}, old, { at: [1, 2, 3, 4, 5].map((p) => r3(v('at ' + p, old.at[p - 1]))), hp: r3(v('hp', 0.45)), hpAt, os: r3(v('os', 0.3)), solo: [1, 2, 3, 4, 5].map((p) => r3(v('detention any', 0.2) + v('detention ' + p))), boss: [1, 2, 3, 4, 5].map((p) => r3(v('boss any', 0.3) + v('boss ' + p))) });
  book.rarity = RARE.map((x) => r3(v('rarity ' + x, 0.05))); book.gradeBy = RARE.map((x) => r3(v('grade ' + x, 0.05)));
  book.things = table(Object.keys(R.TRINKETS).filter((id) => M.val['thing0 ' + id] !== undefined || M.val['thing1 ' + id] !== undefined), (id) => { const x = v('rarity ' + R.TRINKETS[id].rarity); return [r3(x + v('thing0 ' + id)), r3(x + v('thing1 ' + id)), r3(v('grade ' + R.TRINKETS[id].rarity, 0.05) + v('up ' + id))]; });
  book.moves = table(MOVES, (id) => r3(v('move ' + id, 0.04))); book.stickers = table(Object.keys(R.STICKERS), (id) => r3(v('sticker ' + id, 0.05))); book.sticker = r3(mean(Object.values(book.stickers)));
  book.kits = table(Object.keys(R.KITS), (id) => r3(v('kit ' + id))); book.fit = r3(v('fit', 0.015)); book.purse = r3(v('purse', 0));
  R.bots.BOOK = book;
  /* from here on strength is what the book says it is */
  const strong = (s, kit, p) => { const run = { trinkets: s.t.map((x) => x[0]), grades: Object.fromEntries(s.t), moves: Object.fromEntries(MOVES.map((m, i) => [m, s.v[i]])), stickers: s.s.map((id) => ({ id })), kit, candy: s.c }; return R.bots.strength(run, p); };
  const first = [1, 2, 3, 4, 5].map((p) => days.map((d) => { const s = d.stops.find((x) => x.p === p); return s && s.was ? { d, s: s.was, x: strong(s.was, d.kit, p) } : null; }).filter(Boolean));
  book.usual = first.map((l, i) => (l.length > 11 ? r3(mean(l, (x) => x.x)) : old.usual[i]));
  const who = (a, b) => table([...new Set(fights.filter((s) => (s.kind === 'boss') === (a === 'boss_ ')).map((s) => s.foe))].sort(), (id) => Math.round(100 * Math.exp(v(a + id))) / 100);
  book.people = who('who '); book.bosses = who('boss_ ');
  /* surviving: hearts against the expected cost */
  const need = (s) => R.bots.toll({ kit: s.kit, period: s.p, honors: 0 }, s, s.p, strong(s.snap, s.kit, s.p)), live = fights.map((s) => ({ y: s.won, f: [['one', 1], ['x', Math.min(8, s.had / Math.max(0.5, need(s)))]] })), F = regress(live, 'odds', (k) => (k === 'x' ? [2, 0.5] : [-3, 0.5]), 20).val;
  book.fear = [Math.round(100 * Math.max(0.2, -F.one / F.x)) / 100, Math.round(100 * Math.min(1.5, 1 / Math.max(0.3, F.x))) / 100];
  /* how the cost is spread around what was expected, and how long fights last */
  const bins = [[], [], []]; fights.forEach((s) => { const x = need(s); bins[x < 3 ? 0 : x < 7 ? 1 : 2].push(cost(s) / Math.max(0.4, x)); });
  book.luck = bins.map((l, i) => { if (l.length < 60) return old.luck[i]; const out = Array.from({ length: 13 }, (_, k) => q(l, Math.min(0.975, (k + 0.02) / 12))), m = mean(out); return out.map((x) => Math.round((100 * x) / Math.max(0.3, m)) / 100); });
  book.turns = ['class', 'detention', 'boss'].map((k, i) => { const l = fights.filter((s) => s.kind === k && s.won).map((s) => s.turns); return l.length < 40 ? old.turns[i] : [0.03, 0.17, 0.33, 0.5, 0.67, 0.83, 0.97].map((x) => q(l, x)); });
  /* contraband, in hearts: what it saves in the fight it is used in, at a boss */
  book.pockets = table(Object.keys(R.CONTRABAND), (id) => Math.round(10 * Math.max(0.5, (id === 'juiceBox' ? 6 : id === 'doctorsNote' ? 5 : 0) + 12 * v('pocket ' + id, 0.05))) / 10);
  /* a day at the start of a period */
  const o0 = [[-0.5, 1], [1.5, 1], [2, 1], [0.15, 8], [1, 1]];
  book.start = [2, 3, 4, 5].map((p) => {
    const l = first[p - 1]; if (l.length < 25) return old.start[p - 2];
    const f = regress(l.map(({ d, s, x }) => ({ y: d.won, f: [['0', 1], ['1', Math.min(1, s.h / s.m)], ['2', x - book.usual[p - 1]], ['3', Math.log(1 + s.c)], ['4', Math.min(0, s.h / s.m - 0.5)]] })), 'odds', (k) => o0[+k], 20).val;
    return [0, 1, 2, 3, 4].map((k) => Math.round(100 * (f[k] === undefined ? o0[k][0] : f[k])) / 100);
  });
  /* what a room brings, over and above the fight */
  const rooms = days.flatMap((d) => d.stops.filter((s) => s.was && s.now && !(s.turns && !s.won)).map((s) => Object.assign({ kit: d.kit, ds: strong(s.now, d.kit, s.p) - strong(s.was, d.kit, s.p), dc: s.now.c - s.was.c, dh: s.now.h - s.was.h, room: s.was.n > 0 }, s)));
  const avg = (f, key, or) => { const l = rooms.filter(f); return l.length > 7 ? r3(mean(l, (s) => s[key])) : or; }, og = old.gain;
  const free = (f, or) => avg((s) => f(s) && s.room, 'ds', or), full = rooms.filter((s) => (s.kind === 'detention' || s.pay === 'trinket') && !s.room), open = rooms.filter((s) => (s.kind === 'detention' || s.pay === 'trinket') && s.room);
  const shop = rooms.filter((s) => s.kind === 'eddie' && s.was.c > 5);
  book.gain = {
    sheet: avg((s) => s.pay === 'sheet', 'ds', og.sheet), sticker: avg((s) => s.pay === 'sticker', 'ds', og.sticker), contraband: Math.round(10 * mean(Object.values(book.pockets))) / 10,
    common: [1, 2, 3, 4].map((p, i) => free((s) => s.kind === 'class' && s.pay === 'trinket' && s.p === p, og.common[i])), detention: [1, 2, 3, 4].map((p, i) => free((s) => s.kind === 'detention' && s.p === p, og.detention[i])),
    trophy: avg((s) => s.kind === 'boss' && s.p < 5, 'ds', og.trophy), event: [avg((s) => s.kind === 'event', 'ds', og.event[0]), avg((s) => s.kind === 'event', 'dc', og.event[1]), avg((s) => s.kind === 'event', 'dh', og.event[2])],
    eddie: shop.length > 9 ? r3(sum(shop, (s) => s.ds) / Math.max(1, sum(shop, (s) => s.was.c - 3))) : og.eddie, study: avg((s) => s.kind === 'study' && s.did && s.did !== 'rest' && s.did !== 'leave', 'ds', og.study), tape: og.tape, full: open.length > 9 && full.length > 9 ? r3(Math.max(0.1, Math.min(1, mean(full, (s) => s.ds) / Math.max(0.01, mean(open, (s) => s.ds))))) : og.full || 0.55,
  };
  const seen = {}; fights.forEach((s) => s.snap.t.forEach(([id]) => { seen[id] = (seen[id] || 0) + 1; }));
  return { book, sd: M.sd, seen, noise: M.noise, fights: fights.length, strong, way: TRY.concat(Object.keys(DEEP)).map((k) => [k, v('way ' + k), M.sd['way ' + k] || 0]), time };
}
/* what the book says, for people */
function readBook(b, extra) {
  const sd = extra ? extra.sd : null, seen = extra ? extra.seen : {}, plus = (x) => (x >= 0 ? '+' : '') + (100 * x).toFixed(0);
  console.log('\nWHAT THINGS ARE WORTH   per cent of the hearts a fight costs that you keep, at grade C: early in the day / late, and for each grade more' + (sd ? '   ± , (fights it was there)' : ''));
  RARE.forEach((r, i) => {
    const l = Object.keys(b.things).filter((id) => R.TRINKETS[id] && R.TRINKETS[id].rarity === r && !R.gone(id)).sort((x, y) => b.things[y][0] + b.things[y][1] - b.things[x][0] - b.things[x][1]);
    console.log(`  ${r.toUpperCase()}, on average ${plus(b.rarity[i])}, a grade ${plus((b.gradeBy || [0, 0, 0, 0])[i])}`);
    const cell = (id) => (id ? fit(`${fit(id, 16)}${pad(plus(b.things[id][0]), 4)} /${pad(plus(b.things[id][1]), 4)} ${pad(plus(b.things[id][2] || 0), 4)}${sd ? `  ± ${fit(Math.round(196 * Math.max(sd['thing0 ' + id] || 0, sd['thing1 ' + id] || 0) / 1.4), 3)}(${seen[id] || 0})` : ''}`, 50) : ''), h = Math.ceil(l.length / 2);
    for (let k = 0; k < h; k++) console.log('    ' + cell(l[k]) + cell(l[k + h]));
  });
  const flat = (o) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, x]) => `${k} ${plus(x)}`).join('  ');
  console.log(`  MOVES, a level        ${flat(b.moves)}`); console.log(`  STICKERS              ${flat(b.stickers)}`); console.log(`  KITS, in a fight      ${flat(b.kits)}`); console.log(`  two things of one style ${plus(b.fit)}`);
  console.log(`  CONTRABAND, in hearts ${Object.entries(b.pockets).sort((x, y) => y[1] - x[1]).map(([k, x]) => k + ' ' + x).join('  ')}`);
  const who = (o) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, x]) => `${k} ${x}`).join('  ');
  const K = R.TUNING, cost = (kind, p) => R.bots.toll({ period: p, honors: 0, kit: 'backpack' }, { kind, row: kind === 'boss' ? 9 : Math.floor(K.fights[Math.min(4, p) - 1].length / 2), foe: 'nobody' }, p, b.usual[p - 1]).toFixed(1), per = (k) => [1, 2, 3, 4].map((p) => cost(k, p)).join(' ');
  console.log(`  WHAT A FIGHT COSTS somebody as strong as people usually are then (${b.usual.map((x) => plus(x)).join(' ')}), in hearts, period by period: class ${per('class')}   detention ${per('detention')}   boss ${per('boss')}   principal ${cost('boss', 5)}`);
  console.log(`  twice the health costs ${(Math.exp(b.hp * Math.log(2)) * 100 - 100).toFixed(0)}% more hearts, the second pencil ${(Math.exp(b.os) * 100 - 100).toFixed(0)}% more`);
  console.log(`  times this, if it is  ${who(b.people)}\n  and as a boss         ${who(b.bosses)}`);
  if (extra && extra.way.some((x) => x[1])) console.log(`  WOULD HE FIGHT BETTER   with twice the weight on (hearts lost, minus is good; tried on ${extra.fights} fights): ${extra.way.map(([k, x, e]) => `${k} ${plus(x)} ± ${Math.round(196 * e)}`).join('  ')}${extra.time.length ? `\n  and how much longer he thinks then: ${extra.time.map(([k, x]) => `${k} ${plus(Math.exp(x) - 1)}%`).join('  ')}` : ''}`);
  console.log(`  A ROOM BRINGS ${Object.entries(b.gain).map(([k, x]) => k + ' ' + (Array.isArray(x) ? x.join('/') : x)).join('  ')}`);
}
function writeBook(b) {
  const file = path.join(__dirname, '..', 'src', 'rules', 'bots.js'), s = fs.readFileSync(file, 'utf8'), a = s.indexOf('/* BOOK */'), z = s.indexOf('/* END OF THE BOOK */');
  if (a < 0 || z < 0) throw new Error('no place for the book in bots.js');
  const flat = (o) => JSON.stringify(o).replace(/"([A-Za-z_]\w*)":/g, '$1: ').replace(/,(?=[A-Za-z_]\w*: )/g, ', ').replace(/^\{/, '{ ').replace(/\}$/, ' }'), wrap = (o) => { const l = []; let row = ''; Object.keys(o).forEach((k) => { const x = `${k}: ${JSON.stringify(o[k])}, `; if ((row + x).length > 170) { l.push(row.trimEnd()); row = ''; } row += x; }); if (row) l.push(row.trimEnd()); return '{\n      ' + l.join('\n      ') + '\n    }'; };
  const body = Object.keys(b).map((k) => `    ${k}: ${k === 'things' ? wrap(b[k]) : Array.isArray(b[k]) || typeof b[k] !== 'object' ? JSON.stringify(b[k]) : flat(b[k])},`).join('\n');
  fs.writeFileSync(file + '.new', s.slice(0, a) + '/* BOOK */ {\n' + body + '\n  } ' + s.slice(z)); fs.renameSync(file + '.new', file);
}
/* does the book tell the truth? What it says about days at the start of a period, against how they ended */
function check(days, L) {
  const first = [1, 2, 3, 4, 5].map((p) => days.map((d) => { const s = d.stops.find((x) => x.p === p); return s && s.was ? { d, s: s.was, x: L.strong(s.was, d.kit, p) } : null; }).filter(Boolean));
  if (days.length < 30) return;
  console.log('\nDOES IT KNOW WHAT IT IS TALKING ABOUT?   the chance it gives a day at the start of a period, and how such days ended');
  first.forEach((l, i) => { if (!i || l.length < 30) return; const o = R.bots.BOOK.start[i - 1], say = (x) => 1 / (1 + Math.exp(-(o[0] + o[1] * Math.min(1, x.s.h / x.s.m) + o[2] * (x.x - R.bots.BOOK.usual[i]) + o[3] * Math.log(1 + x.s.c) + o[4] * Math.min(0, x.s.h / x.s.m - 0.5)))), s = l.map((x) => [say(x), x.d.won]).sort((a, b) => a[0] - b[0]), k = 5; console.log(`  period ${i + 1}, ${l.length} days:  ` + Array.from({ length: k }, (_, j) => { const c = s.slice(Math.floor((j * s.length) / k), Math.floor(((j + 1) * s.length) / k)); return pc(mean(c, (x) => x[0]), 1) + ' said, ' + pc(mean(c, (x) => x[1]), 1) + ' won'; }).join('   ')); });
}

/* ====================================================================================================== running, optionally over several processes */
const KEEP = ['bot', 'kit', 'honors', 'style', 'give', 'turns', 'snaps', 'whim', 'mix', 'paper'];
function batch(o, from, n, step, until, tell) { if (o.spar) { for (let i = 0; i < n; i += step) { if (performance.now() > until) return; tell(spar(from + i)); } return; } for (let i = 0; i < n; i += step) { if (performance.now() > until) return; const seed = from + i, kits = Object.keys(R.KITS); tell(day(Object.assign({}, o, { seed, kit: o.kit || (o.mix && seed % 2 ? kits[U.hash('kit' + seed) % kits.length] : undefined), style: o.style || (o.mix && seed % 6 === 0 ? Object.keys(R.STYLES)[U.hash('style' + seed) % 8] : undefined) }))); } }
function go(o, from, n, tell) {
  const jobs = Math.max(1, Math.min(8, +args.jobs || 1)), out = [], seconds = +args.seconds || 1e6, got = (d) => { out.push(d); if (tell) tell(d); };
  if (jobs < 2 || n < 12) { batch(o, from, n, 1, performance.now() + seconds * 1000, got); return Promise.resolve(out); }
  return Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((ok, fail) => {
    const p = spawn(process.execPath, [__filename, '--worker', 'yes', ...(args.set ? ['--set', args.set] : [])], { stdio: ['pipe', 'pipe', 'inherit'] });
    p.stdin.end(JSON.stringify({ o, from: from + j, n: n - j, step: jobs, seconds, book: R.bots.BOOK }));
    let rest = ''; p.stdout.on('data', (d) => { const all = (rest + d).split('\n'); rest = all.pop(); all.forEach((x) => got(JSON.parse(x))); }); p.on('close', (code) => (code ? fail(new Error('a worker fell over')) : ok()));
  }))).then(() => out.sort((a, b) => a.seed - b.seed));
}

async function main() {
  if (args.worker) { const w = JSON.parse(fs.readFileSync(0, 'utf8')); R.bots.BOOK = w.book; batch(w.o, w.from, w.n, w.step, performance.now() + w.seconds * 1000, (d) => process.stdout.write(JSON.stringify(d) + '\n')); return; }
  const o = {}, from = +args.seed || 1; KEEP.forEach((k) => { if (args[k] !== undefined) o[k] = k === 'honors' || k === 'whim' ? +args[k] : args[k]; });
  if (args.book) { readBook(R.bots.BOOK); return; }
  if (args.teach) {
    const file = typeof args.save === 'string' ? args.save : null, all = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((x) => JSON.parse(x)) : [], f = file ? fs.openSync(file, 'a') : null;
    const some = (sp) => all.filter((d) => !d.spar === !sp), next = (sp) => Math.max(sp ? 0 : 500000, ...some(sp).map((d) => d.seed)) + 1, tell = (d) => { all.push(d); if (f) fs.writeSync(f, JSON.stringify(d) + '\n'); };
    const fights = args.fights === undefined ? 4000 : +args.fights, real = +args.real || 0, n = args.n === undefined ? 600 : +args.n, true_ = Object.assign({ bot: 'thoughtful', snaps: 1, mix: 1 }, o);
    /* 1. sparring, and real days if asked for (they are the check, and good fights as well) */
    if (some(1).length < fights) await go({ spar: 1 }, next(1), args.seconds ? 1e6 : fights - some(1).length, tell); else if (some(0).length < real) await go(true_, next(0), args.seconds ? 1e6 : real - some(0).length, tell);
    if (!args.seconds && some(1).length >= fights && some(0).length < real) await go(true_, next(0), real - some(0).length, tell);
    if (f) fs.closeSync(f);
    /* 2. what the fights say; then days on paper, twice, because what a day looks like depends on how it is played */
    let L = learn(all, some(0));
    if (!args.seconds) for (let i = 0; i < 2 && n; i++) { const paper = await go(Object.assign({}, true_, { paper: 1, whim: 0.15 }), 900001 + i * n, n); L = learn(all, paper); console.log(`  round ${i + 1}: ${pc(sum(paper, (d) => d.won), paper.length)} of ${paper.length} days on paper were won`); }
    console.log(`learned from ${some(1).length} sparring fights and ${some(0).length} days (${pc(sum(some(0), (d) => d.won), some(0).length)} of them won), ${L.fights} fights in all`); readBook(L.book, L); check(some(0), L);
    if (!args.dry) { writeBook(L.book); console.log('\nwritten into src/rules/bots.js'); }
    return;
  }
  const bot = args.bot || 'thoughtful';
  for (const [flag, key, ids, n] of [['styles', 'style', Object.keys(R.STYLES).concat(R.bots.MIXES.map((m) => m.join('+'))), 100], ['kits', 'kit', Object.keys(R.KITS), 100], ['levels', 'honors', [0, 1, 2, 3, 4, 5, 6, 7, 8], 100], ['lift', 'give', Object.keys(R.TRINKETS).filter((id) => !R.gone(id)), 100]]) if (args[flag]) {
    const some = typeof args[flag] === 'string' ? args[flag].split(',') : ids; console.log(`${NAMES[bot]}, ${+args.n || n} days for each${o.paper ? ', on paper' : ''}`);
    if (flag === 'lift') line('nothing extra', await go(Object.assign({ bot }, o), from, +args.n || n));
    for (const id of some) line(id, await go(Object.assign({ bot }, o, { [key]: id }), from, +args.n || n));
    return;
  }
  for (const b of args.bot && args.bot !== 'all' ? [args.bot] : ['chaotic', 'greedy', 'thoughtful']) { const t = performance.now(), days = await go(Object.assign({}, o, { bot: b }), from, +args.n || 200); if (args.json) console.log(JSON.stringify(days)); else report(b, days, performance.now() - t); }
}
module.exports = { day, learn, snap, question };
if (require.main === module) main();

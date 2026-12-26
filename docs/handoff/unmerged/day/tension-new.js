/* TIC TAC GO: is a day tense? "Either you win the entire game or lose the whole game": this tool looks for exactly that. Plays days, stops them on the way, plays the rest again and again with other luck, and writes one page of text about it.

     bun tools/tension.js [--n 24] [--bot careful] [--jobs 2]        a day costs about fifteen others: 24 of them are five minutes on two cores that have nothing else to do
         --again 8           how often the rest of a day is played (five times the same end is enough)        --at s2,s3,s4,b5     where: s the start of a period, b the door of its boss
         --seconds 110 --keep t.jsonl     stops after so long, keeps what it has, and goes on from there the next time        --from t.jsonl     only the page        --beside "before=a.jsonl,now=b.jsonl"     a few numbers next to each other
         --style hold  --kit frog  --set "..."  --mod "..."     as in tools/sim.js

   How to read it. Eight goes are a rough measure: 4 of 8 can be a chance of 25% or of 75%. So whatever is said about many days has that roughness taken out again (spread). "Ends differently": how often two goes from the same moment end differently, 50% if
   every day is a coin, 0% if every day is decided. All of it is only as good as the player: teach him first (bun tools/sim.js --teach) when a card or a rule has changed. */
const { opt, flag, rules, pool, serve, sum, mean, at, pc, pad, fit, read, add, fight, see } = require('./crew.js'), AGAIN = +opt('again', 8), BOT = opt('bot', 'careful'), STOPS = opt('at', 's2,s3,s4,b5').split(',');

function worker() {
  const BT = rules(), R = BT.Rules, U = BT.util; R.bots.style = opt('style') ? opt('style').split(',') : null;
  const on = (run, step) => { let a, n = 0; while ((a = R.bots[BOT](run)) && n++ < 9000) { if (step) step(a, () => R.bots.apply(run, a)); else R.bots.apply(run, a); } return run; };
  /* Everything you can see stays, everything that is not rolled yet comes out differently. Rewards, shelves, maps and people come from the seed, so other luck is another seed: one in which nobody you have met today waits for you as a boss */
  function other(text, salt) { const run = JSON.parse(text); for (let i = 0; i < 300; i++) { run.seed = U.hash('luck' + salt + '/' + i); const next = R.bossOrder(run).slice(run.period, R.TUNING.periods - 1); if (!next.some((id) => run.met.includes(id) || run.beaten.includes(id) || id === run.map.boss)) break; } return run; }
  serve((m) => {
    if (m.text) { let w = 0, n = 0; while (n < AGAIN && !(n > 4 && (w === 0 || w === n))) { w += on(other(m.text, m.seed + m.at + n)).over === 'victory' ? 1 : 0; n++; } return { n, w }; }
    const run = R.newRun({ seed: m.seed, kit: opt('kit', 'backpack'), honors: +opt('honors', 0) }), log = [], stops = {}; let f = null;
    on(run, (a, go) => {
      if (a.type === 'walk') { const n = R.ways(run).find((q) => q.id === a.id), k = (n.kind === 'boss' ? 'b' : !run.at ? 's' : '-') + run.period; if (STOPS.includes(k)) stops[k] = JSON.stringify(Object.assign({}, run, { said: {} })); }
      if (a.type === 'start') log.push((f = fight(run, R))); const ev = go(); if (f && run.duel) { see(f, ev); f.turns = run.duel.turn; f.left = run.hearts; f.over = run.duel.over === 'loss' ? 1 : 0; } });
    return { won: run.over === 'victory' ? 1 : 0, end: run.death ? [run.period, run.death.kind, run.death.subject] : null, log, stops };
  });
}

/* How are chances spread over many days, with the roughness of a few goes taken out: which mixture of true chances would show these numbers of wins? (Expectation and maximisation on a grid, stopped early so that it stays smooth) */
const GRID = Array.from({ length: 41 }, (_, i) => i / 40), logs = {}, likely = (n) => logs[n] || (logs[n] = Array.from({ length: n + 1 }, (_, k) => GRID.map((p) => { const x = Math.min(0.9975, Math.max(0.0025, p)); let c = 1; for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1); return c * x ** k * (1 - x) ** (n - k); })));
function spread(l) {
  let w = GRID.map(() => 1 / GRID.length); for (let turn = 0; turn < 60; turn++) { const next = GRID.map(() => 0); l.forEach((x) => { const L = likely(x.n)[x.w], all = L.reduce((s, y, j) => s + y * w[j], 0); L.forEach((y, j) => { next[j] += y * w[j] / all / l.length; }); }); w = next; }
  const between = (a, b) => sum(GRID.map((p, j) => (p > a - 1e-9 && p < b + 1e-9 ? w[j] * (Math.abs(p - a) < 1e-9 && a > 0 || Math.abs(p - b) < 1e-9 && b < 1 ? 0.5 : 1) : 0))); return { bins: Array.from({ length: 10 }, (_, i) => between(i / 10, (i + 1) / 10)), lost: between(0, 0.1), mid: between(0.25, 0.75), won: between(0.9, 1), wins: sum(GRID.map((p, j) => w[j] * p)), differs: sum(GRID.map((p, j) => w[j] * 2 * p * (1 - p))) };
}
const WHERE = { s2: 'start of period 2', s3: 'start of period 3', s4: 'start of period 4', b1: 'at the first boss', b2: 'at the second boss', b3: 'at the third boss', b4: 'at the fourth boss', b5: "at the principal's door" }, BARS = ' ▁▂▃▄▅▆▇█', bar = (x, top) => BARS[x <= 0.004 ? 0 : Math.max(1, Math.round(8 * x / top))];
/* the numbers of one file */
function facts(recs) {
  const days = recs.filter((x) => x.t === 'day'), F = days.flatMap((d) => d.r.log), open = {}; recs.filter((x) => x.t === 'again').forEach((x) => { (open[x.at] = open[x.at] || []).push(x.r); }); const G = F.flatMap((f) => f.hits), won = days.filter((d) => d.r.won), low = won.map((d) => Math.min(...d.r.log.map((f) => f.left / f.max)));
  return { days, F, won, low, open: Object.fromEntries(Object.entries(open).filter(([, l]) => l.length > 3).map(([k, l]) => [k, Object.assign(spread(l), { n: l.length })])), full: mean(F.filter((f) => f.p > 1), (f) => (f.door > f.max * 0.8 ? 1 : 0)), free: mean(F.filter((f) => !f.over), (f) => (f.lost <= 0 ? 1 : 0)), blow: mean(F.filter((f) => !f.over), (f) => (f.goes === 1 ? 1 : 0)), scratch: mean(G, (x) => (x < 0.05 ? 1 : 0)), long: mean(F, (f) => (f.turns > 20 ? 1 : 0)) };
}
function page(recs) {
  const q = facts(recs), say = (s = '') => console.log(s), off = [], wrong = (w, s) => off.push([w, s]), n = q.days.length; if (!n) return say('no days yet');
  say(`IS A DAY TENSE?   ${BOT}${opt('style') ? ' for ' + opt('style') : ''}: ${n} days, ${q.won.length} of them won, ${sum(Object.values(q.open), (s) => s.n)} moments played on up to ${AGAIN} times\n`);
  say('1. IS IT STILL OPEN?   Stop a day, play the rest again with other luck. How good are the chances then, day by day?   wanted at the start of periods 2, 3 and 4: most days between 25% and 75%\n');
  say('                             days   wins   lost 0%    100% won   under 10%  25 to 75%   over 90%   ends differently'); ['s2', 's3', 's4', 'b1', 'b2', 'b3', 'b4', 'b5'].forEach((k) => { const s = q.open[k]; if (!s) return; const top = Math.max(...s.bins); say(`   ${fit(WHERE[k], 24)} ${pad(s.n, 5)}  ${pad(pc(s.wins), 5)}   |${s.bins.map((x) => bar(x, top).repeat(2)).join('')}|   ${pad(pc(s.lost), 6)}     ${pad(pc(s.mid), 6)}     ${pad(pc(s.won), 6)}   ${pad(pc(s.differs), 5)} of the time`); if (k[0] === 's' && s.mid < 0.5) wrong(3 * (0.5 - s.mid), `${WHERE[k]}: only ${pc(s.mid)} of the days are still open, ${pc(s.lost)} are as good as lost and ${pc(s.won)} as good as won`); });
  say('\n2. HOW FULL IS THE HEART?   hearts at the door of a fight, as a share of all of them: one in ten, the usual day, nine in ten.   wanted: always a little short, seldom above 80% after the first period\n'); say('                      at the door        above 80%   under a third   it costs, of all hearts');
  for (let p = 1; p <= 5; p++) for (const kind of ['class', 'detention', 'boss']) { const L = q.F.filter((f) => f.p === p && f.kind === kind), d = L.map((f) => f.door / f.max); if (L.length) say(`   ${fit(p + ' ' + kind, 16)} ${fit([0.1, 0.5, 0.9].map((x) => pc(at(d, x))).join(' '), 16)}  ${pad(pc(mean(d, (x) => (x > 0.8 ? 1 : 0))), 7)}     ${pad(pc(mean(d, (x) => (x < 0.34 ? 1 : 0))), 7)}         ${pc(mean(L, (f) => f.lost / f.max))}`); }
  if (q.low.length) say(`   the lowest point of a day that was won: ${[0.1, 0.5, 0.9].map((x) => pc(at(q.low, x))).join(' / ')} of all hearts`); if (q.full > 0.35) wrong(q.full, `${pc(q.full)} of the fights after the first period begin with more than 80% of all hearts`); if (q.low.length > 5 && at(q.low, 0.5) > 0.4) wrong(at(q.low, 0.5) - 0.2, `whoever wins was never in danger: his worst moment were ${pc(at(q.low, 0.5))} of all hearts`);
  say(`\n3. BLOWS AND SCRATCHES   ${pc(q.blow)} of the fights are over with a single GO! (wanted: under 10%)   ${pc(q.scratch)} of the GO!s take less than a twentieth (under 15%)   ${pc(q.free)} of the fights cost nothing (under 20%)   ${pc(q.long)} last longer than 20 turns (under 5%)`);
  if (q.blow > 0.1) wrong(q.blow, `${pc(q.blow)} of the fights are over with one blow`); if (q.scratch > 0.15) wrong(q.scratch - 0.1, `${pc(q.scratch)} of the GO!s are scratches`); if (q.free > 0.2) wrong(q.free - 0.1, `${pc(q.free)} of the fights cost nothing`); if (q.long > 0.05) wrong(q.long, `${pc(q.long)} of the fights last longer than 20 turns`);
  const ends = q.days.filter((d) => d.r.end), by = (p) => ends.filter((d) => d.r.end[0] === p).length; say(`\n4. WHERE DO DAYS END?   ${[1, 2, 3, 4, 5].map((p) => (p < 5 ? 'period ' + p : 'the principal') + ' ' + pc(by(p), n)).join('   ')}   won ${pc(q.won.length, n)}`); if (by(1) / n > 0.08) wrong(by(1) / n, `${pc(by(1), n)} of the days end in the first period`);
  say('\nWHAT IS OFF, WORST FIRST'); if (!off.length) say('   nothing'); off.sort((a, b) => b[0] - a[0]).forEach((x) => say('   ' + x[1]));
}
function beside(list) {
  const L = list.split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), facts(read(x.slice(i + 1)))]; }), row = (name, f, want) => console.log(fit(name, 46) + L.map(([, q]) => { let v; try { v = f(q); } catch (e) { v = '-'; } return pad(v, 20); }).join('') + '     ' + want);
  console.log(fit('', 46) + L.map(([k]) => pad(k, 20)).join('') + '     wanted'); row('days, and won', (q) => `${q.days.length}, ${pc(q.won.length, q.days.length)}`, ''); for (const k of ['s2', 's3', 's4']) row('open at the ' + WHERE[k], (q) => `${pc(q.open[k].mid)} (${pc(q.open[k].lost)} / ${pc(q.open[k].won)})`, 'over 50% (lost / won already)'); for (const k of ['s2', 's3', 's4']) row('ends differently from the ' + WHERE[k], (q) => pc(q.open[k].differs), '40%');
  row('begins above 80% of the hearts', (q) => pc(q.full), 'under 35%'); row('worst moment of a won day', (q) => pc(at(q.low, 0.5)), 'under 30%'); row('over with one blow', (q) => pc(q.blow), 'under 10%'); row('scratches', (q) => pc(q.scratch), 'under 15%'); row('fights that cost nothing', (q) => pc(q.free), 'under 20%'); row('longer than 20 turns', (q) => pc(q.long), 'under 5%');
}
async function main() {
  if (opt('beside')) return beside(opt('beside')); const file = opt('keep'), recs = read(file || opt('from')), t0 = performance.now(), end = t0 + 1000 * +opt('seconds', 1e6), seen = new Set(recs.map((x) => x.t + x.seed + (x.at || ''))), todo = [], n = opt('from') ? 0 : +opt('n', 24); let s = 0;
  /* what is still to be played on comes first, then the next day */
  recs.filter((x) => x.t === 'day').forEach((x) => Object.entries(x.r.stops || {}).forEach(([k, text]) => { if (!seen.has('again' + x.seed + k)) todo.push({ seed: x.seed, at: k, text }); }));
  if (n) await pool(() => { if (performance.now() > end) return null; if (todo.length) return todo.shift(); while (s < n && seen.has('day' + (4001 + s))) s++; return s < n ? { seed: 4001 + s++ } : null; }, (r, m) => { const x = m.text ? { t: 'again', seed: m.seed, at: m.at, r } : { t: 'day', seed: m.seed, r }; recs.push(x); add(file, x); if (!m.text) Object.entries(r.stops).forEach(([k, text]) => todo.push({ seed: m.seed, at: k, text })); }); page(recs); process.exit(0);
}
if (flag('worker')) worker(); else main();

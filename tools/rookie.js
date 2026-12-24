/* BLEEDTHROUGH: finds the first day of a new player. The luck of a day belongs to the rules, so every change to them moves the dice.

     bun tools/rookie.js                     looks through 1,500 seeds and prints the best ones, and the one that is in use
     bun tools/rookie.js --n 6000 --from 1 --top 12
     bun tools/rookie.js --seed 57           one seed, room by room

   Put the best one into R.TUNING.rookie (src/rules/tuning.js). What is wanted:
     a clear first pick     one of the three things on the desk works by itself and is worth plainly more than the other two
     a gentle first class   whichever door they take: a beginner wins there and loses next to nothing
     a chain                and in most of those fights struck ink comes back up and strikes again by itself, without anybody having planned it */
'use strict';
const BT = require('../tests/load.js'), R = BT.Rules, U = BT.util;
const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0), same = (a, b) => a.r === b.r && a.c === b.c;

const morning = (seed) => R.newRun({ seed, first: true });
/* the three on the desk, the best first. clear: how much better than the next one, and 0 if it is something that has to be pressed */
function pick(run) {
  const lot = run.desk.find((q) => q.kind === 'pick' && q.of === 'trinket'); if (!lot) return { ids: [], clear: 0 };
  const l = lot.ids.map((id) => ({ id, v: R.bots.thing(run, id, 0, 1) })).sort((a, b) => b.v - a.v);
  return { ids: l.map((q) => q.id), clear: R.TRINKETS[l[0].id].kind === 'gadget' ? 0 : l[0].v - (l[1] ? l[1].v : 0) };
}
/* Somebody who has just been to Kindergarten: finishes a line if there is one, mostly sees theirs, otherwise puts it anywhere. Slashes at once, or waits a
   turn every third time, because Timmy said so */
function beginner(run, rng) {
  const out = { chain: 0, lost: 0, won: 0, turns: 0 }, see = (ev) => ev.forEach((e) => { if (e.t === 'score') out.chain = Math.max(out.chain, e.step || 0); if (e.t === 'hit') out.lost += e.hearts; });
  see(R.startPage(run));
  for (let i = 0; i < 60 && !run.duel.over; i++) {
    if (R.canStrike(run) && (!R.canHold(run) || rng() < 0.67)) { const w = R.stroke(run, []).ways; see(R.strike(run, w.length ? [rng.pick(w).id] : undefined)); continue; }
    if (R.canHold(run)) { see(R.hold(run)); continue; }
    const m = R.moves(run).filter((c) => R.canPlace(run, c.r, c.c)); if (!m.length) break;
    const mine = m.filter((c) => (R.preview(run, c.r, c.c).loads || []).length), told = R.threats(run).lines, theirs = m.filter((c) => told.some((ln) => ln.some((q) => same(q, c))));
    const at = mine.length && rng() < 0.9 ? rng.pick(mine) : theirs.length && rng() < 0.7 ? rng.pick(theirs) : rng.pick(m); see(R.place(run, at.r, at.c));
  }
  out.won = run.duel.over === 'win' ? 1 : 0; out.turns = run.duel.turn; return out;
}
function look(seed, tries) {
  const run = morning(seed), three = pick(run), rooms = run.map.rows[0].map((n) => ({ id: n.id, foe: n.foe, pay: n.pay })), pays = new Set(rooms.map((q) => q.pay));
  const o = { seed, boss: run.map.boss, three, rooms, v: 0 }; if (tries && (three.clear < 0.012 || !pays.has('trinket') || rooms.some((q) => !q.foe))) return o;
  while (R.phase(run) === 'desk') R.take(run, run.desk[0].kind === 'pick' && three.ids.includes(run.desk[0].ids[0]) ? three.ids[0] : undefined);
  const kept = JSON.stringify(run);
  rooms.forEach((q) => { const l = []; for (let i = 0; i < (tries || 40); i++) { const day = JSON.parse(kept); R.walk(day, q.id); l.push(beginner(day, U.rng(U.hash('rookie' + seed + q.id + i)))); } q.won = mean(l.map((x) => x.won)); q.lost = mean(l.map((x) => x.lost)); q.turns = mean(l.map((x) => x.turns)); q.chain = mean(l.map((x) => (x.chain > 1 ? 1 : 0))); });
  const worst = (f) => Math.min(...rooms.map(f)); o.v = 40 * worst((q) => q.chain) + 20 * mean(rooms.map((q) => q.chain)) + 40 * worst((q) => q.won) - 1.5 * Math.max(...rooms.map((q) => q.lost)) + 60 * Math.min(0.15, three.clear) + 3 * pays.size;
  return o;
}
module.exports = { look, beginner, pick, morning };

if (require.main === module) {
  const args = {}; process.argv.slice(2).forEach((a, i, all) => { if (a.startsWith('--')) args[a.slice(2)] = all[i + 1] && !all[i + 1].startsWith('--') ? +all[i + 1] : true; });
  const pc = (x) => Math.round(100 * x) + '%', tell = (o) => `${o.v.toFixed(1).padStart(6)}  seed ${String(o.seed).padEnd(6)} ${o.three.ids.join(' > ')} (+${o.three.clear.toFixed(2)}), ${o.boss} at the top\n` + o.rooms.map((q) => `          ${q.id} ${(q.foe + ', ' + q.pay).padEnd(20)} won ${pc(q.won)}  ${q.lost.toFixed(1)} hearts  ${q.turns.toFixed(1)} turns  a chain in ${pc(q.chain)}`).join('\n');
  if (args.seed) console.log(tell(look(args.seed)));
  else {
    const best = [], n = args.n || 1500, from = args.from || 1; for (let s = from; s < from + n; s++) { const o = look(s, 6); if (o.v) best.push(o); }
    const top = best.sort((a, b) => b.v - a.v).slice(0, (args.top || 4) * 3).map((o) => look(o.seed)).sort((a, b) => b.v - a.v).slice(0, args.top || 4);      // six fights are a rumour, forty are a fact
    console.log(`${n} seeds, ${best.length} with a clear first pick\n` + top.map(tell).join('\n') + `\n\nin use:\n${tell(look(R.ROOKIE.seed))}`);
  }
}

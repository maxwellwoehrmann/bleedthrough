/* TIC TAC GO: finds the first day of a new player. The luck of a day belongs to the rules, so whenever people, maps or knickknacks have changed this has to be done again.

     bun tools/rookie.js [--n 300] [--from 1] [--top 4] [--jobs 2]       looks through so many seeds and prints the best ones, and the one that is in use
     bun tools/rookie.js --seed 431                                      one seed, room by room

   Put the best one into `rookie` in src/rules/tuning.js. Nothing lies on the desk that morning (game.js), Timmy has just shown how it goes, and in the first period there are only plain things to be had (R.TUNING.easy). What is wanted:
     gentle        whichever door they take first: a beginner wins there and loses next to nothing
     something     and in most of these fights there is a GO! he will tell somebody about: two lines at once, or half of their health in one blow
     a present     knickknacks are only in Detention: whichever door they take first, one can be had on the third stop, and a beginner comes out of there. And on the way to the boss there is more than Classes
     a whole one   most of them get through the first period, but not with all their hearts
   The beginner is R.pilot.learner. The same seed is played again and again with other dice for the one across the desk, and other doors. */
const { opt, flag, rules, pool, serve, mean, pc, pad, fit, fight, see } = require('./crew.js');

function worker() {
  const BT = rules(), R = BT.Rules, U = BT.util;
  function look(seed, N) {
    const run = R.newRun({ seed, first: true }); run.desk = []; const text = JSON.stringify(run), rooms = run.map.rows[0].map((n) => ({ id: n.id, foe: n.foe, pay: n.pay })), days = [], jail = [], near = R.routes(run.map).filter((w) => w[2].kind === 'detention').map((w) => w[0].id), more = new Set(run.map.rows.slice(1).flat().filter((n) => n.kind !== 'class' && n.kind !== 'boss').map((n) => n.kind));
    rooms.forEach((q, j) => { const L = []; for (let i = 0; i < N; i++) {
      const day = JSON.parse(text), x = U.rng(U.hash('rookie' + seed + q.id + i)); let f = null, a, n = 0, door = null; R.walk(day, q.id);
      while ((a = R.bots.learner(day)) && n++ < 3000 && day.period === 1) {
        if (a.type === 'walk') a = { type: 'walk', id: x.pick(R.ways(day)).id }; const start = a.type === 'start'; if (start) { f = fight(day, R); if (f.kind === 'boss') door = day.hearts; } const ev = R.bots.apply(day, a); if (start) day.rng = U.hash(x() + '/' + day.rng);
        if (f && day.duel) { see(f, ev); ev.forEach((e) => { if (e.t === 'go' && !e.k && e.lines.length > 1) f.two = 1; }); f.turns = day.duel.turn; f.over = day.duel.over; } if (a.type === 'finish' && !L[i]) L[i] = f; if (a.type === 'finish' && f.kind === 'detention') jail.push(f.over === 'win' ? 1 : 0);
      }
      if (!L[i]) L[i] = f; days.push({ through: day.period > 1 ? 1 : 0, door: door === null ? 0 : door / day.heartsMax });
    } q.won = mean(L, (f) => (f.over === 'win' ? 1 : 0)); q.lost = mean(L, (f) => f.lost); q.turns = mean(L, (f) => f.turns); q.wow = mean(L, (f) => (f.two || Math.max(0, ...f.hits) > 0.5 ? 1 : 0)); });
    const worst = (k) => Math.min(...rooms.map((q) => q[k])), o = { seed, boss: run.map.boss, rooms, more: [...more], jail: mean(jail), near: rooms.filter((q) => near.includes(q.id)).length / rooms.length, through: mean(days, (d) => d.through), door: mean(days.filter((d) => d.door), (d) => d.door) };
    o.v = 60 * worst('won') - 5 * Math.max(...rooms.map((q) => q.lost)) + 15 * worst('wow') + 15 * mean(rooms, (q) => q.wow) + 40 * Math.min(0.9, o.through) - 20 * Math.max(0, o.door - 0.7) - 20 * Math.max(0, 0.4 - o.door) + 6 * o.near + 20 * (o.jail || 0) + 2 * new Set(rooms.map((q) => q.pay)).size + 2 * o.more.length; return o;
  }
  serve((m) => ({ L: m.seeds.map((s) => look(s, m.N)) }));
}
const tell = (o) => `${pad(o.v.toFixed(1), 6)}  seed ${fit(o.seed, 7)} ${o.boss} at the top, on the way: ${o.more.join(', ') || 'nothing but Classes'}. ${pc(o.through)} get through the first period, with ${pc(o.door)} of their hearts at the boss's door. ${pc(o.jail)} come out of Detention, and ${pc(o.near)} of the first doors lead to one in three stops\n` + o.rooms.map((q) => `          ${q.id} ${fit(q.foe + ', ' + q.pay, 22)} won ${pc(q.won)}   ${q.lost.toFixed(1)} hearts   ${q.turns.toFixed(1)} turns   something to tell in ${pc(q.wow)}`).join('\n');
async function main() {
  const R = rules().Rules, ask = async (seeds, N, size) => { const out = []; let i = 0; await pool(() => { if (i >= seeds.length) return null; const part = seeds.slice(i, i + size); i += size; return { seeds: part, N }; }, (r) => out.push(...r.L)); return out; };
  if (opt('seed')) { console.log(tell((await ask([+opt('seed')], 40, 1))[0])); process.exit(0); }
  const n = +opt('n', 300), from = +opt('from', 1), top = +opt('top', 4), first = (await ask(Array.from({ length: n }, (_, i) => from + i), 5, 10)).sort((a, b) => b.v - a.v).slice(0, top * 4).map((o) => o.seed), sure = (await ask(first.concat(R.ROOKIE.seed), 30, 2)).sort((a, b) => b.v - a.v);      // five fights are a rumour, thirty are a fact
  console.log(`${n} seeds\n` + sure.filter((o) => first.includes(o.seed)).slice(0, top).map(tell).join('\n') + `\n\nin use:\n${tell(sure.find((o) => o.seed === R.ROOKIE.seed))}`); process.exit(0);
}
if (flag('worker')) worker(); else main();

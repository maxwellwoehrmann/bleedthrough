/* TIC TAC GO: what is something worth over a whole day? The same days again and again, and at the start of a period everybody is handed one more thing (it takes the place of the poorest one if the bag is full).
     bun tools/gift.js --give rare,redButton,raccoon [--at 2] [--n 60] [--bot human] [--jobs 4] [--grade 0]        rare: any rare knickknack, none: nothing at all
     bun tools/gift.js --kits all [--n 60] [--stars]     every way to begin a day. --stars: how often such a bot gets each gold star in one day (R.FEATS), which is what the ways to begin are earned with
   won: days that were won · far: the period they ended in, on average · lost: hearts a fight has cost, from that period on */
const { opt, flag, rules, pool, serve, mean, pc, pad } = require('./crew.js'), BT = rules(), R = BT.Rules, AT = +opt('at', 2), BOT = opt('bot', 'human');
const day = ({ seed, id, kit }) => {
  const run = R.newRun({ seed, kit: kit || 'backpack' }); let a, k = 0, done = false, from = 0, f0 = 0; const h0 = () => run.stats.heartsLost;
  while ((a = R.bots[BOT](run)) && k++ < 9000) {
    if (!done && id && run.period >= AT && R.phase(run) === 'map') {
      done = true; const it = id === 'rare' ? R.shoebox(run, R.luck(run, 'gift')) : id === 'none' ? null : id; from = h0(); f0 = run.stats.pages;
      if (it && !run.trinkets.includes(it)) { if (R.room(run, it, 'trinket') === 'full') { const out = run.trinkets.filter((q) => R.canSell(run, q) && !R.pairOf(run, q)).sort((x, y) => R.priceOf(run, x) - R.priceOf(run, y))[0]; if (out) R.remove(run, out); } run.trinkets.push(it); run.grades[it] = +opt('grade', 0); run.tv++; continue; }
    }
    R.bots.apply(run, a);
  }
  const st = run.stats; return { won: run.over === 'victory', p: run.period, n: st.pages - f0, lost: h0() - from, kept: !id || run.trinkets.includes(id), hit: st.bestHit, stars: run.feats };
};
if (flag('worker')) serve(day); else (async () => {
  const N = +opt('n', 60), ids = opt('kits') ? (opt('kits') === 'all' ? Object.keys(R.KITS) : opt('kits').split(',')) : opt('give', 'none').split(','), kits = !!opt('kits'), out = {}, jobs = []; for (let i = 0; i < N; i++) for (const id of ids) jobs.push(kits ? { seed: 4000 + i, kit: id } : { seed: 4000 + i, id });
  await pool(() => jobs.shift() || null, (r, t) => { const id = t.kit || t.id; (out[id] = out[id] || []).push(r); });
  for (const id of ids) { const L = out[id] || []; console.log(`${pad(id, 16)} won ${pad(pc(L.filter((q) => q.won).length, L.length), 5)} far ${mean(L, (q) => q.p).toFixed(2)}   lost ${(mean(L, (q) => q.lost) / Math.max(1, mean(L, (q) => q.n))).toFixed(1)} a fight   kept ${pc(L.filter((q) => q.kept).length, L.length)}   best GO! ${[0.25, 0.5, 0.75, 0.9].map((x) => L.map((q) => q.hit).sort((a, b) => a - b)[Math.floor(x * (L.length - 1))]).join(' ')}`); }
  if (flag('stars')) { const L = Object.values(out).flat(); console.log(Object.keys(R.FEATS).map((id) => [L.filter((q) => q.stars.includes(id)).length / L.length, id]).sort((a, b) => b[0] - a[0]).map(([x, id]) => `${id} ${pc(x)}`).join('   ')); }
})();

/* Whole days, played by bots, on as many cores as you give it.
     bun tools/sim.js --n 60 --bot careful,casual,learner [--jobs 4] [--seed 1] [--style hold[,cross]] [--kit frog] [--honors 0] [--first]
   How the days end, and for every period what its fights are like. GO right: how often GO was the better choice when there was one, in the eyes of the careful one, and how often this bot chose what was better.
   What a GO takes is a share of their health, one blow are the fights that were over with a single GO.

     bun tools/sim.js --teach [--n 8] [--days 40] [--bot careful,casual] [--only star,gum] [--dry]
   What every knickknack and every mark is worth: fights from real days are played again with it in the bag, n of them in each period, by both bots, and compared with the same fights without it.
   Writes R.bots.BOOK in src/rules/bots.js (not with --dry). Do that whenever a rule or a number has changed, and give it a quarter of an hour. */
const fs = require('fs'), os = require('os'), path = require('path'), argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, flag = (k) => argv.includes('--' + k), HERE = process.argv[1];
const sum = (L, f) => L.reduce((a, q) => a + (f ? f(q) : q), 0), pc = (a, b) => Math.round(100 * a / (b || 1)) + '%', HEART = 3.5;

/* ---------- a pool of people with nothing else to do: whoever is done gets the next thing */
function pool(tasks, done) {
  const JOBS = Math.max(1, Math.min(+opt('jobs', 4), tasks.length)), out = new Array(tasks.length).fill(null); let next = 0, left = tasks.length;
  return new Promise((ok) => {
    if (!left) return ok(out);
    const got = (i, m) => { out[i] = m; left--; if (done) done(m, left); if (!left) ok(out); };
    const hire = () => { let mine = -1; const give = (kid) => { mine = next < tasks.length ? next++ : -1; if (mine < 0) kid.kill(); else kid.send(tasks[mine]); };
      Bun.spawn(['bun', HERE, ...argv, '--worker'], { stdout: 'inherit', stderr: 'inherit', ipc(m, kid) { if (!m.ready) { const i = mine; mine = -1; got(i, m.oops ? null : m); } give(kid); }, onExit() { if (mine < 0) return; const i = mine; mine = -1; console.error('one of them fell over'); if (next < tasks.length) hire(); got(i, null); } }); };
    for (let j = 0; j < JOBS; j++) hire();
  });
}

/* ---------- one of them */
function worker() {
  const BT = require('../tests/load.js'), R = BT.Rules; if (opt('style')) R.bots.style = opt('style').split(',');
  /* one fight or one decision of it, written down */
  const page = (f, e) => { if (e.t === 'go') { if (!e.k) { f.goes++; f.held += e.held; f.lines += e.lines.length; f.cur = 0; } else f.again++; } if (e.t === 'hit') f.cur += e.damage / e.hpMax; if (e.t === 'page') { f.pages++; if (e.late) f.late++; if (f.cur) f.hits.push(+f.cur.toFixed(3)); f.cur = 0; } if (e.t === 'his') f.theirs++; if (e.t === 'hurt') f.hurt += e.hearts; if (e.t === 'turn') f.turns++; if (e.t === 'win') { f.hits.push(+f.cur.toFixed(3)); if (f.goes === 1) f.one = 1; } if (e.t === 'loss') f.lost = 1; };
  const cpu = (t) => { const u = process.cpuUsage(t); return (u.user + u.system) / 1000; };
  function day({ bot, seed, keep }) {
    const run = R.newRun({ seed, kit: opt('kit', 'backpack'), honors: +opt('honors', 0), first: flag('first') }), log = [], doors = []; let f = null, n = 0, a, t = null; const t0 = process.cpuUsage();
    while ((a = R.bots[bot](run)) && n++ < 9000) {
      if (a.type === 'start') { const h = R.here(run); f = { p: run.period, kind: h.kind, foe: h.foe, pages: 0, turns: 0, theirs: 0, late: 0, goes: 0, go: 0, asked: 0, judged: 0, right: 0, good: 0, sorry: 0, held: 0, lines: 0, again: 0, hits: [], one: 0, hurt: 0, max: run.heartsMax, lost: 0, cur: 0, ms: 0 }; log.push(f); t = process.cpuUsage(); if (keep) doors.push(JSON.stringify(Object.assign({}, run, { said: {} }))); }
      if (run.duel && run.duel.choosing && !run.duel.below && (a.type === 'go' || a.type === 'hold')) { f.asked++; if (a.type === 'go') f.go++;
        /* the careful one looks at it again, with other dice in his head. At his own choices only now and then */
        if (!keep && (bot !== 'careful' || (run.duel.seq + run.duel.turns) % 3 === 0)) { const t1 = process.cpuUsage(), { go, hold } = R.pilot.judge(run, 14, 1), better = go >= hold; f.ms -= cpu(t1); f.judged++; if (better) f.right++; if (better === (a.type === 'go')) f.good++; else f.sorry += Math.min(10, Math.abs(go - hold)); } }
      const ev = R.bots.apply(run, a); if (f) ev.forEach((e) => page(f, e)); if (f && t && run.duel && run.duel.over) { f.ms += cpu(t); t = null; }
    }
    if (n >= 9000) console.error('endless day', bot, seed); return { bot, won: run.over === 'victory', period: run.period, kind: run.death ? run.death.kind : null, foe: run.death ? run.death.subject : null, fights: run.stats.pages, best: run.stats.bestHit, log, doors, ms: cpu(t0), bag: run.trinkets.concat(run.marks.filter((k) => k !== 'x')) };
  }
  /* What a fight costs, in hearts. Whether they take a page is luck: so what is counted is how likely it was, and what it would have cost. Candy is worth something, what grows for the rest of the day as well, and a page is a page */
  function costs(bot, text, add, hard) {
    const run = JSON.parse(text); if (add) { if (add.kind === 'mark') { for (let k = 0; k < 2; k++) { const i = run.marks.lastIndexOf('x'); run.marks[i < 0 ? run.marks.length - 1 - k : i] = add.id; } } else { run.trinkets.push(add.id); run.grades[add.id] = 0; } run.tv++; }
    let cost = 0, pages = 0, last = 1, n = 0, D = null; const see = (ev, luck) => ev.forEach((e) => { if (e.t === 'hurt' && !(luck && e.src === 'line')) cost += e.hearts; if (e.t === 'heart' && e.src !== 'boss' && e.src !== 'detention') cost -= e.delta; if (e.t === 'candy') cost -= e.delta / HEART; if (e.t === 'page') pages++; if (e.t === 'hit') last = e.rest ? Math.min(1, e.hp ? 1 : e.hpMax * 0.3 / Math.max(1, e.damage)) : 1; if (e.t === 'loss') cost += 12; });
    see(R.startFight(run)); D = run.duel; D.foe.hp = D.foe.hpMax = Math.round(D.foe.hpMax * hard); const was = R.pilot.open(run), mem = JSON.stringify(run.mem); while (!D.over && n++ < 900) { const a = R.bots[bot](run); cost += R.pilot.peril(run, a); see(R.bots.apply(run, a), true); }
    if (D.over === 'win') { see(R.bots.apply(run, { type: 'finish' })); if (JSON.stringify(run.mem) !== mem) { const a = R.pilot.power(was); was.run.mem = run.mem; cost -= [50, 38, 25, 12, 2][Math.min(4, run.duel ? JSON.parse(text).period - 1 : 0)] * 0.5 * Math.max(0, 1 - a / R.pilot.power(was)); } }
    return { cost: cost + 0.3 * (pages - 1 + last), pages: pages - 1 + last };
  }
  /* Every fight is made as hard as a fight ought to be for this bag: about as many pages as the pad has. So the book does not care how much health they have today */
  function lesson({ bot, text, things }) { const first = costs(bot, text, null, 1).pages, hard = Math.max(0.6, Math.min(14, Math.pow(4.5 / first, 1.6))), base = costs(bot, text, null, hard).cost, out = []; for (const q of things) { try { out.push([q.kind, q.id, +(base - costs(bot, text, q, hard).cost).toFixed(3)]); } catch (e) { console.error('with ' + q.id + ': ' + e.stack.split('\n').slice(0, 3).join(' ')); } } return { bot, p: JSON.parse(text).period, out, base }; }
  process.on('message', (m) => { let r; try { r = m.things ? lesson(m) : day(m); } catch (e) { console.error(`${m.bot}, seed ${m.seed}: ${e.stack.split('\n').slice(0, 4).join(' | ')}`); r = { oops: 1 }; } process.send(r); }); process.send({ ready: true });
}

/* ---------- what the days were like */
const seeds = (n) => Array.from({ length: n }, (_, s) => +opt('seed', 1) * 7919 + s * 104729);
function tell(bot, D, secs) {
  const n = D.length, won = D.filter((d) => d.won).length, F = D.flatMap((d) => d.log), fmt = (x) => (x < 1e4 ? String(Math.round(x)) : x.toExponential(1)), ends = {}; D.filter((d) => !d.won).forEach((d) => { const k = d.period + (d.kind === 'boss' ? ' boss' : d.kind === 'detention' ? ' detention' : ''); ends[k] = (ends[k] || 0) + 1; });
  console.log(`\n${bot}${opt('style') ? ' for ' + opt('style') : ''}: ${pc(won, n)} of ${n} days won (give or take ${Math.round(100 * Math.sqrt(won / n * (1 - won / n) / n))}), ${(sum(D, (d) => d.fights) / n).toFixed(1)} fights a day, ${(sum(F, (f) => f.hurt) / F.length).toFixed(1)} hearts a fight. ${secs ? secs + ' s, ' : ''}${(sum(D, (d) => d.ms) / n / 1000).toFixed(1)} s of processor a day`);
  console.log('  ended in period: ' + (Object.keys(ends).sort().map((k) => `${k} ${pc(ends[k], n)}`).join(', ') || 'none'));
  console.log(`  GO was right ${pc(sum(F, (f) => f.right), sum(F, (f) => f.judged))} of the time, he chose it ${pc(sum(F, (f) => f.go), sum(F, (f) => f.asked))}, and what he chose was right ${pc(sum(F, (f) => f.good), sum(F, (f) => f.judged))} (a wrong choice cost ${(sum(F, (f) => f.sorry) / (sum(F, (f) => f.judged - f.good) || 1)).toFixed(1)} hearts)`);
  for (let p = 1; p <= 9; p++) for (const kind of ['class', 'detention', 'boss']) { const L = F.filter((f) => f.p === p && f.kind === kind); if (!L.length) continue; const H = L.flatMap((f) => f.hits).sort((a, b) => a - b), q = (x) => Math.round(100 * (H[Math.floor(x * (H.length - 1))] || 0)) + '%', g = sum(L, (f) => f.goes), k = L.length, s = (key) => sum(L, (f) => f[key]);
    console.log(`  ${p} ${kind.padEnd(9)} ${String(k).padStart(4)} fights | hearts ${(s('hurt') / k).toFixed(1).padStart(4)} of ${Math.round(s('max') / k)}, lost ${pc(s('lost'), k)} | ${(s('pages') / k).toFixed(1)} pages, theirs ${pc(s('theirs'), s('pages'))}, late ${pc(s('late'), s('pages'))} | GO right ${pc(s('right'), s('judged'))}, chosen ${pc(s('go'), s('asked'))}, held ${(s('held') / g).toFixed(1)}, lines ${(s('lines') / g).toFixed(1)}, again ${pc(s('again'), g)} | a GO takes 10/50/90 ${q(.1)} ${q(.5)} ${q(.9)} | one blow ${pc(s('one'), k)} | ${Math.round(s('ms') / k)} ms`); }
  const best = D.map((d) => d.best).sort((a, b) => a - b); console.log(`  best GO of the day: ${fmt(best[Math.floor(n / 2)])}, of all: ${fmt(best[n - 1])}`);
}
async function days() { for (const bot of opt('bot', 'careful').split(',')) { const t0 = performance.now(), D = (await pool(seeds(+opt('n', 40)).map((seed) => ({ bot, seed })))).filter(Boolean); tell(bot, D, Math.round((performance.now() - t0) / 1000)); } process.exit(0); }

/* ---------- what things are worth */
async function teach() {
  const BT = require('../tests/load.js'), R = BT.Rules, N = +opt('n', 8), t0 = performance.now(), bots = opt('bot', 'careful,casual').split(','), FEW = 40, say = (s) => console.log(`${String(Math.round((performance.now() - t0) / 1000)).padStart(5)} s  ${s}`);
  const only = opt('only') ? opt('only').split(',') : null, things = Object.keys(R.TRINKETS).filter((id) => !R.gone(id)).map((id) => ({ kind: 'trinket', id, rarity: R.TRINKETS[id].rarity })).concat(Object.keys(R.MARKS).filter((id) => R.MARKS[id].rarity !== 'plain').map((id) => ({ kind: 'mark', id, rarity: R.MARKS[id].rarity }))).filter((q) => !only || only.includes(q.id)), KINDS = ['class', 'detention', 'boss'];
  const seen = await pool(bots.flatMap((bot) => seeds(+opt('days', 40)).map((seed) => ({ bot, seed, keep: true })))), BOOK = {}, notes = {}; say('played ' + seen.length + ' days');
  const tasks = [], share = (list, n) => list.map((x, i) => [((i * 7919) % 1009), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);
  for (const bot of bots) {
    const D = seen.filter((d) => d && d.bot === bot), F = D.flatMap((d) => d.log); BOOK[bot] = { trinket: {}, mark: {}, toll: {} }; for (const k of KINDS) { let was = 0; BOOK[bot].toll[k] = [1, 2, 3, 4, 5].map((p) => { const L = F.filter((f) => f.p === p && f.kind === k), prior = [0.1, 0.14, 0.17, 0.18, 0.2][p - 1] * 30 * (k === 'class' ? 1 : k === 'detention' ? 1.8 : 2.4); was = (sum(L, (f) => Math.min(30, f.hurt)) + (was || prior) * 3) / (L.length + 3); return +was.toFixed(1); }); }
    for (let p = 1; p <= 4; p++) { const L = share(D.flatMap((d) => d.doors).filter((t) => JSON.parse(t).period === p), FEW); if (!L.length) continue; const lists = L.map(() => []), n = bot === 'careful' ? N : N * 3; things.forEach((q, i) => { if (p === 1 && q.rarity === 'mythical') return; for (let j = 0, got = 0; j < L.length && got < n; j++) { const k = (i * 13 + j * (L.length % 7 ? 7 : 5)) % L.length; if (lists[k].includes(q) || L[k].includes(`"${q.id}"`)) continue; lists[k].push(q); got++; } }); lists.forEach((l, k) => { for (let i = 0; i < l.length; i += 12) tasks.push({ bot, text: L[k], things: l.slice(i, i + 12) }); }); }
  }
  let shown = 0; const got = await pool(tasks, (m, left) => { if (++shown % 50 === 0) say(`${left} lessons to go`); }), all = {}; got.filter(Boolean).forEach((m) => m.out.forEach(([kind, id, d]) => { const k = [m.bot, m.p, kind, id].join('/'); (all[k] = all[k] || []).push(Math.max(-8, Math.min(8, d))); }));
  /* A few fights are a rumour: whatever is said about something is mixed with what is usual for its rarity, the more so the louder the rumour */
  const mean = (L) => sum(L) / (L.length || 1), vary = (L) => { const m = mean(L); return sum(L, (x) => (x - m) ** 2) / Math.max(1, L.length - 1); };
  for (const bot of bots) {
    const est = {}; for (let p = 1; p <= 4; p++) for (const kind of ['trinket', 'mark']) for (const rarity of ['common', 'uncommon', 'rare', 'mythical']) { const G = things.filter((q) => q.kind === kind && q.rarity === rarity).map((q) => ({ q, d: all[[bot, p, kind, q.id].join('/')] || [] })).filter((x) => x.d.length > 1); if (!G.length) continue; const usual = mean(G.map((x) => mean(x.d))), noise = mean(G.map((x) => vary(x.d))), real = Math.max(0.02, vary(G.map((x) => mean(x.d))) - noise / mean(G.map((x) => x.d.length))); G.forEach(({ q, d }) => { const w = real / (real + noise / d.length); est[p + '/' + q.kind + '/' + q.id] = w * mean(d) + (1 - w) * usual; }); }
    const FIGHTS = [3.5, 4, 4, 4]; for (const q of things) { const by = [1, 2, 3, 4].map((p) => est[p + '/' + q.kind + '/' + q.id]), have = by.filter((x) => x !== undefined); if (!have.length) continue; const f = by.map((x) => (x === undefined ? mean(have) : x) / (q.kind === 'mark' ? 2 : 1)); BOOK[bot][q.kind][q.id] = [0, 1, 2, 3].map((p) => Math.round(Math.max(0, HEART * f.reduce((a, x, i) => a + (i < p ? 0 : x * FIGHTS[i] * (i === p ? 0.6 : 1)), 0)) * 10) / 10); notes[bot + '/' + q.kind + '/' + q.id] = f; }
    for (const kind of ['trinket', 'mark']) { const L = things.filter((q) => q.kind === kind && notes[bot + '/' + kind + '/' + q.id]).map((q) => ({ id: q.id, f: notes[bot + '/' + kind + '/' + q.id] })).sort((a, b) => sum(b.f) - sum(a.f)), show = (l) => l.map((q) => `${q.id} ${(sum(q.f) / 4).toFixed(2)}`).join(', '); console.log(`\n${bot}, hearts a fight saved by one ${kind === 'mark' ? 'mark' : 'knickknack'}\n  strongest: ${show(L.slice(0, 12))}\n  weakest:   ${show(L.slice(-12).reverse())}`); }
  }
  const file = path.join(__dirname, '../src/rules/bots.js'), text = fs.readFileSync(file, 'utf8'), wrap = (o) => { const L = Object.keys(o).map((k) => `${/^\w+$/.test(k) ? k : `'${k}'`}: [${o[k].join(', ')}]`), out = []; let line = ''; for (const s of L) { if (line.length + s.length > 170) { out.push(line); line = ''; } line += (line ? ' ' : '') + s + ','; } if (line) out.push(line); return out.map((s) => '        ' + s).join('\n'); };
  const old = R.bots.BOOK, merged = Object.assign({}, old); for (const b in BOOK) merged[b] = { trinket: Object.assign({}, only ? (old[b] || {}).trinket : null, BOOK[b].trinket), mark: Object.assign({}, only ? (old[b] || {}).mark : null, BOOK[b].mark), toll: BOOK[b].toll };
  const book = `{\n${Object.keys(merged).map((b) => `    ${b}: {\n      trinket: {\n${wrap(merged[b].trinket)}\n      },\n      mark: {\n${wrap(merged[b].mark)}\n      },\n      toll: { ${Object.keys(merged[b].toll).map((k) => `${k}: [${merged[b].toll[k].join(', ')}]`).join(', ')} },\n    },`).join('\n')}\n  }`, next = text.replace(/\/\*BOOK\*\/[\s\S]*?\/\*END\*\//, () => `/*BOOK*/${book}/*END*/`);
  if (flag('dry')) console.log('\n' + book); else if (next === text && !text.includes('/*BOOK*/')) console.log('no place for the book in ' + file); else { fs.writeFileSync(file, next); say('written into src/rules/bots.js'); } process.exit(0);
}
if (flag('worker')) worker(); else if (flag('teach')) teach(); else days();

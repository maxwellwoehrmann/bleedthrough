/* TIC TAC GO: what the tools that play days have in common (sim.js, tension.js, rookie.js).
     opt(k, d) flag(k)      what was said on the command line
     rules()                the rules as they are, faster (below), with the numbers that are only to be tried:
         --set "talk.pull=0 hearts.start=32 pay.class=6 fights.1.0.hp=600"       any number of src/rules/tuning.js
         --mod "hp*0.8@3 bite+1@boss sees-0.1@2 os=1@boss4 hp*1.2@detention"     the same change for all fights, for those of a period, for all bosses, for one of them, for Detention. hp bite os lead wit sees, + - * =
     pool(more, done)       so many people as --jobs says (two), each a process of its own running the same file with --worker: more() gives the next task or null, done(answer, task) takes what came back
     serve(work)            the other end of it: work(task) -> answer
     fight(run, R), see(f, ev)     what a fight was like, in numbers: at the door, and after every step
     sum mean at pc pad fit count short read add    small arithmetic, columns, files with one thing a line */
const fs = require('fs'), argv = process.argv.slice(2), HERE = process.argv[1], opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, flag = (k) => argv.includes('--' + k);
const sum = (L, f) => L.reduce((a, q) => a + (f ? f(q) : q), 0), mean = (L, f) => (L.length ? sum(L, f) / L.length : 0), pc = (a, b = 1) => (b ? Math.round(100 * a / b) + '%' : '-'), at = (L, x) => { const s = L.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(x * (s.length - 1))] : 0; }, pad = (s, n) => String(s).padStart(n), fit = (s, n) => String(s).padEnd(n);
const count = (L) => { const o = {}; L.forEach((k) => { o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); }, short = (x) => (x < 1e4 ? String(Math.round(x)) : x < 1e6 ? Math.round(x / 1e3) + 'K' : x < 1e9 ? (x / 1e6).toFixed(1) + 'M' : x.toExponential(1));
/* a file with one thing a line. The last line may be torn if somebody was stopped while he wrote */
const read = (file) => (file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean) : []), add = (file, o) => { if (file) fs.appendFileSync(file, JSON.stringify(o) + '\n'); };

/* The same rules, only faster: every square is asked once and not four times whether an X of yours lies there, and a copy to think with does not lay out the shelf again. Nothing comes out differently (bun tools/sim.js --check plays some
   days both ways and compares). It belongs into page.js and run.js one day, then this can go */
function quick(R) {
  const lines = R.lines, loadout = R.loadout, KEY = Symbol('shelf'), BENT = ['min', 'skip', 'over', 'wrap', 'square', 'corners', 'hook', 'dots', 'longer'], same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  R.lines = (G, has, free, o) => {
    const on = new Uint8Array(G.n); let k = 0; for (let i = 0; i < G.n; i++) if (has(i)) { on[i] = 1; k++; } if (o && BENT.some((b) => o[b])) return lines(G, (i) => on[i] === 1, free, o); const out = []; if (k < 3) return out;
    for (const q of G.rays) { const L = q.i, n = L.length; let run = 0; for (let j = 0; j <= n; j++) { if (j < n && on[L[j]]) { run++; continue; } if (run > 2) { const i = L.slice(j - run, j); out.push({ i, dir: q.dir, len: run, gaps: 0, key: q.dir + i.slice().sort((a, b) => a - b).join('.') }); } run = 0; } } return out;
  };
  R.loadout = (run) => { const D = run.duel, live = !!D && !D.over, q = run[KEY]; if (q && q.tv === run.tv && q.n === run.trinkets.length && q.live === live && (!live || (same(q.off, D.disabled) && same(q.more, D.ghosts)))) return q.shelf; const shelf = loadout(run); run[KEY] = { tv: run.tv, n: run.trinkets.length, live, off: live ? D.disabled.slice() : [], more: live ? D.ghosts.slice() : [], shelf }; return shelf; };
}
function rules(slow) {
  const BT = require('../tests/load.js'), R = BT.Rules, K = R.TUNING, words = (k) => (opt(k) || '').trim().split(/\s+/).filter(Boolean); if (!slow) quick(R);
  words('set').forEach((x) => { const [k, v] = x.split('='), p = k.split('.'), end = p.pop(), o = p.reduce((q, j) => (q || {})[j], K); if (!o || o[end] === undefined) throw new Error('no such number: ' + k); o[end] = JSON.parse(v); });
  words('mod').forEach((x) => {
    const m = x.match(/^(hp|bite|os|lead|wit|sees)([+*=-])(-?[\d.]+)(?:@(class|boss|detention)?(\d)?)?$/); if (!m) throw new Error('no idea what this means: ' + x); const [, k, op, v, where, nth] = m, p = +(nth || 0), set = (q) => { q[k] = op === '+' ? q[k] + +v : op === '-' ? q[k] - +v : op === '*' ? q[k] * +v : +v; if (k === 'wit' || k === 'sees') q[k] = Math.max(-1, Math.min(1, q[k])); }, list = (L) => L.forEach((q, i) => { if (!p || p === i + 1) [].concat(q).forEach(set); });
    if (!where || where === 'class') list(K.fights); if (!where || where === 'boss') list(K.bosses); if (where === 'detention') list(K.detention);
  });
  return BT;
}
function pool(more, done) {
  let busy = 0; return new Promise((ok) => {
    const hire = () => { let mine = null; busy++; const give = (kid) => { mine = more(); if (mine) kid.send(mine); else kid.kill(); };
      Bun.spawn(['bun', HERE, ...argv, '--worker'], { stdout: 'inherit', stderr: 'inherit', ipc(m, kid) { if (!m.ready && !m.oops) done(m, mine); mine = null; give(kid); }, onExit() { busy--; if (mine) { console.error('one of them fell over'); hire(); } if (!busy) ok(); } }); };
    for (let j = 0; j < Math.max(1, +opt('jobs', 2)); j++) hire();
  });
}
function serve(work) { process.on('message', (m) => { let r; try { r = work(m); } catch (e) { console.error(`${JSON.stringify(m).slice(0, 120)}: ${e.stack.split('\n').slice(0, 4).join(' | ')}`); r = { oops: 1 }; } process.send(r); }); process.send({ ready: true }); }
/* one fight, in numbers. hits: what each GO! has taken, as a share of their health. lost: hearts, and what has come back in it is taken off */
const fight = (run, R) => { const h = R.here(run); return { p: run.period, kind: h.kind, foe: h.foe, row: h.row, door: run.hearts, max: run.heartsMax, turns: 0, goes: 0, holds: 0, held: 0, lines: 0, links: 0, bites: 0, full: 0, lost: 0, asked: 0, go: 0, hits: [], n: run.trinkets.length, over: 0 }; };
const see = (f, ev) => { for (const e of ev) { if (e.t === 'go') { if (!e.k) { f.goes++; f.lines += e.lines.length; f.held += e.held ? 1 : 0; f.hits.push(0); } else f.links++; f.on = true; } else if (e.t === 'hit') { if (f.on && !e.src) f.hits[f.hits.length - 1] += e.damage / e.hpMax; } else if (e.t === 'hold') f.holds++; else if (e.t === 'his') f.bites++; else if (e.t === 'full') f.full++; else if (e.t === 'hurt') f.lost += e.hearts; else if (e.t === 'heart') f.lost -= e.delta; else if (e.t === 'reel' || e.t === 'turn') f.on = false; } };
module.exports = { quick, fight, see, opt, flag, rules, pool, serve, sum, mean, at, pc, pad, fit, count, short, read, add };

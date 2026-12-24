/* BLEEDTHROUGH: how much health should they have? Plays days with the careful bot, keeps every bag as it was at the door of a fight, and then plays that
   fight again and again with less and with more health. So it knows for every place of the day how long a fight lasts and what it costs, and which health
   gives the length one wants.

   bun tools/fit.js                              about a minute on one core: a table, one row per place
   bun tools/fit.js --jobs 4 --seconds 60        more cores, surer
   bun tools/fit.js --save fit.jsonl             keeps what it has played and goes on from there the next time     --from fit.jsonl   only the table again
   bun tools/fit.js --write                      puts the health it has found into src/rules/tuning.js (fights, detention.hp, bosses). Look at the table first
   --want "class=4,4.5,5,5.5 detention=6,6.5,7,7.5 boss=7,8,9,10,11"      the length one wants, in turns of the bot, by period. A person needs about half as many again
   --bot greedy       who fights (the bags always come from the careful one)       --style strike    bags of one style
   --ladder .35,.6,1,1.7,3     the healths that are tried, as a share of what they have now          --ease 1    so much health do they have on the way there (a day has to get far
                      enough to have a late bag at all; nobody dies on the way either)
   --set hearts.start=25       a number from tuning.js, not saved          --mod "wit+.3 bite+1 os=2 lead+1 hp*4@2"   a change to all of them, or to one period (@2) or the bosses (@boss)
           --who     the ten bags that were quickest and the ten that were slowest, compared with others at the same place

   How to read it. now: what they have. turns: half of the fights last that long, and nine of ten lie between the two numbers behind it. lost: hearts, as a share of all one can have.
   clean: fights that cost nothing. won: with full hearts at the door. fit: the health for the wanted length, and what such a fight costs. */
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const args = {}; process.argv.slice(2).forEach((a, i, all) => { if (a.startsWith('--')) args[a.slice(2)] = all[i + 1] !== undefined && !all[i + 1].startsWith('--') ? all[i + 1] : true; });
const site = path.resolve(typeof args.site === 'string' ? args.site : path.join(__dirname, '..')), BT = require(path.join(site, 'tests', 'load.js')), R = BT.Rules, U = BT.util;
if (typeof args.set === 'string') args.set.split(',').forEach((x) => { const [k, v] = x.split('='), p = k.split('.'), last = p.pop(), at = p.reduce((o, q) => o[q], R.TUNING); if (at === undefined || at[last] === undefined) throw new Error('no such number: ' + k); at[last] = +v; });
/* --mod "wit+.3 bite+1 os=2 lead+1 hp*4": the same change for everybody, or for one period with @2 behind it, one kind with @boss. To find out what a number does before it is written down */
if (typeof args.mod === 'string') args.mod.split(/\s+/).forEach((x) => { const [, k, op, v, at] = x.match(/^(\w+)([+*=])(-?[\d.]+)(?:@(\w+))?$/), set = (q) => { q[k] = op === '+' ? q[k] + +v : op === '*' ? q[k] * +v : +v; if (k === 'wit') q.wit = Math.min(1, q.wit); }; if (at !== 'boss') R.TUNING.fights.forEach((per, p) => { if (!(+at > 0) || +at === p + 1) per.forEach(set); }); if (at === 'boss' || !at || +at > 0) R.TUNING.bosses.forEach((q, p) => { if (!(+at > 0) || +at === p + 1) set(q); }); });
const LADDER = (typeof args.ladder === 'string' ? args.ladder : '.35,.6,1,1.7,3').split(',').map(Number), SECONDS = +args.seconds || 50, EASE = +args.ease || 0.6, BOT = R.bots[typeof args.bot === 'string' ? args.bot : 'thoughtful'], MOST = 26;
const WANT = { class: [4, 4.5, 5, 5.5, 6], detention: [6, 6.5, 7, 7.5, 8], boss: [7, 8, 9, 10, 11] };
if (typeof args.want === 'string') args.want.split(/\s+/).forEach((x) => { const [k, v] = x.split('='); WANT[k] = v.split(',').map(Number); });

/* the rest of one fight. run: at the door, or in it */
function fight(text, share, salt) {
  const run = JSON.parse(text); run.rng = U.hash('fit' + salt); run.hearts = run.heartsMax; R.bots.apply(run, R.bots.thoughtful(run)); const D = run.duel, F = D.foe, full = run.heartsMax; let hits = 0, top = 0, lost = 0; F.hp = F.hpMax = Math.max(1, Math.round(F.hpMax * share));
  for (let n = 0; n < 900 && !run.duel.over && run.duel.turn <= MOST; n++) {
    const a = BOT(run); if (!a) break; R.bots.apply(run, a).forEach((e) => { if (e.t === 'score') { hits++; top = Math.max(top, e.damage); } if (e.t === 'hit') lost += e.hearts; });
  }
  return { turns: Math.min(MOST, run.duel.turn), won: run.duel.over === 'win' ? 1 : 0, lost: Math.min(1, lost / full), hits, top: top / F.hpMax, hp: F.hpMax };
}
function work(seed0, out) {
  const end = Date.now() + SECONDS * 1000, style = typeof args.style === 'string' ? args.style.split('+') : null;
  for (let d = 0; Date.now() < end; d++) {
    const run = R.newRun({ seed: seed0 + d }); R.bots.style = style; let at = null;
    for (let n = 0; n < 9000 && Date.now() < end; n++) {
      run.hearts = Math.max(run.hearts, Math.ceil(run.heartsMax * 0.5)); const a = R.bots.thoughtful(run); if (!a) break; if (a.type === 'walk') { const q = R.ways(run).find((x) => x.id === a.id); at = { p: run.period, row: q.row, kind: q.kind, foe: q.foe }; }
      const text = a.type === 'start' && at && /class|detention|boss/.test(at.kind) ? JSON.stringify(run) : null; R.bots.apply(run, a); if (run.duel && run.duel.turn === 1 && !run.duel.eased) { run.duel.eased = 1; run.duel.foe.hp = Math.max(1, Math.round(run.duel.foe.hp * EASE)); }
      if (text) { const o = Object.assign({ seed: run.seed, bag: run.trinkets.map((id) => id + '/' + R.grade(run, id)), hp: run.duel ? run.duel.foe.hpMax : 0 }, at); o.tries = LADDER.map((m, i) => Object.assign({ m }, fight(text, m, run.seed + ':' + at.p + ':' + at.row + ':' + i))); out(JSON.stringify(o)); }
    }
  }
}

const mid = (a, p = 0.5) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p, k = Math.floor(i); return s[k] + ((s[k + 1] === undefined ? s[k] : s[k + 1]) - s[k]) * (i - k); }, mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const pc = (x) => (100 * x).toFixed(0).padStart(3) + '%', num = (x) => (x >= 1e4 ? (x / 1e3).toFixed(1) + 'K' : String(Math.round(x))).padStart(7);
/* the health at which half of the fights take so many turns: between the two rungs of the ladder that lie on either side of it */
function solve(rows, want) {
  const L = LADDER.map((m) => { const q = rows.map((r) => r.tries.find((t) => t.m === m)).filter(Boolean); return { m, turns: mean(q.map((t) => t.turns)), lost: mean(q.map((t) => t.lost)), won: mean(q.map((t) => t.won)) }; }); let i = L.findIndex((q) => q.turns >= want); if (i < 0) i = L.length - 1; i = Math.max(1, i); if (L.length < 2) return { m: 1, lost: L[0].lost, won: L[0].won, far: false };
  const a = L[i - 1], b = L[i], u = b.turns === a.turns ? 0.5 : (want - a.turns) / (b.turns - a.turns), k = Math.max(-1.5, Math.min(2.5, u)), mix = (x, y) => x + (y - x) * Math.max(0, Math.min(1, k)); return { m: Math.exp(Math.log(a.m) + (Math.log(b.m) - Math.log(a.m)) * k), lost: mix(a.lost, b.lost), won: mix(a.won, b.won), far: k < 0 || k > 1 };
}
function table(rows) {
  const keys = [...new Set(rows.map((r) => [r.p, r.kind, r.kind === 'class' ? r.row : 0].join()))].map((k) => k.split(',')).map(([p, kind, row]) => ({ p: +p, kind, row: +row })).sort((a, b) => a.p - b.p || 'cdb'.indexOf(a.kind[0]) - 'cdb'.indexOf(b.kind[0]) || a.row - b.row), out = [], fits = [];
  out.push('place               n      now   turns  (from   to)   lost  clean   won   biggest | want     fit   lost   won');
  for (const k of keys) {
    const L = rows.filter((r) => r.p === k.p && r.kind === k.kind && (k.kind !== 'class' || r.row === k.row)), one = L.map((r) => r.tries.reduce((a, t) => (Math.abs(Math.log(t.m)) < Math.abs(Math.log(a.m)) ? t : a))), T = one.map((t) => t.turns), want = WANT[k.kind][Math.min(4, k.p - 1)], f = solve(L, want), hp = mid(L.map((r) => r.hp)); fits.push(Object.assign({ n: L.length, now: hp, fit: hp * f.m, want, m: f.m }, k));
    out.push(`${('P' + k.p + ' ' + k.kind + (k.kind === 'class' ? ' ' + (k.row + 1) : '')).padEnd(15)}${String(L.length).padStart(6)}  ${num(hp)}   ${mean(T).toFixed(1).padStart(5)}  (${mid(T, 0.05).toFixed(0).padStart(4)} ${mid(T, 0.95).toFixed(0).padStart(4)})  ${pc(mean(one.map((t) => t.lost)))}   ${pc(mean(one.map((t) => (t.lost ? 0 : 1))))}  ${pc(mean(one.map((t) => t.won)))}   ${pc(mid(one.map((t) => t.top)))}    | ${want.toFixed(1).padStart(4)} ${num(hp * f.m)}   ${pc(f.lost)}  ${pc(f.won)}${f.far ? '  (outside of what was tried)' : ''}`);
  }
  if (args.who) { const s = rows.map((r) => { const same = rows.filter((q) => q.p === r.p && q.kind === r.kind); return { r, x: mean(r.tries.map((t) => t.turns)) / mean(same.map((q) => mean(q.tries.map((t) => t.turns)))) }; }).sort((a, b) => a.x - b.x), say = (q) => `  ${q.x.toFixed(2)}  P${q.r.p} ${q.r.kind.padEnd(9)} ${q.r.foe.padEnd(11)} ${q.r.bag.join(' ')}`; out.push('', 'quickest', ...s.slice(0, 10).map(say), 'slowest', ...s.slice(-10).map(say)); }
  return { text: out.join('\n'), fits };
}
/* two digits are enough for a number somebody reads on a phone */
const round = (x) => { const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1)); return Math.round(x / k) * k; };
function write(fits) {
  const file = path.join(site, 'src/rules/tuning.js'); let s = fs.readFileSync(file, 'utf8'), n = 0; const T = R.TUNING, cut = (from, to) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0) throw new Error('cannot find ' + from); return [i, j]; };
  const swap = (from, to, list) => { const [i, j] = cut(from, to); let k = 0; const part = s.slice(i, j).replace(/foe\((\d), (\d+),/g, (m, size, hp) => { const v = list[k++]; if (v) n++; return `foe(${size}, ${v || hp},`; }); s = s.slice(0, i) + part + s.slice(j); };
  /* a place nobody has been to grows like its neighbour */
  const rows = []; T.fights.forEach((per, p) => { const f = per.map((q, r) => fits.find((x) => x.p === p + 1 && x.kind === 'class' && x.row === r && x.n > 5)), known = f.map((x, r) => x && x.m).filter(Boolean), m = known.length ? Math.exp(mean(known.map(Math.log))) : 0; per.forEach((q, r) => rows.push(round(q.hp * (f[r] ? Math.sqrt(f[r].m * m) : m || 1)))); });
  swap('fights: [', 'detention:', rows); swap('bosses: [', 'periods:', T.bosses.map((q, p) => { const f = fits.find((x) => x.p === p + 1 && x.kind === 'boss' && x.n > 3); return f ? round(q.hp * f.m) : 0; })); fs.writeFileSync(file, s); return n;
}

if (args.child) work(+args.child, (l) => process.stdout.write(l + '\n'));
else (async () => {
  let text = ''; const file = args.from || args.save; if (typeof file === 'string' && fs.existsSync(file)) text = fs.readFileSync(file, 'utf8');
  if (!args.from) { const jobs = Math.max(1, +args.jobs || 1), base = 5000 + (text ? text.split('\n').length * 7 : 0); const own = process.argv.slice(2).filter((a, i, all) => !['--save', '--jobs', '--write', '--who'].includes(a) && !['--save', '--jobs'].includes(all[i - 1]));
    const got = await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((ok) => { let s = ''; const c = spawn(process.execPath, [__filename, ...own, '--child', String(base + j * 100000)], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => (s += d)); c.on('close', () => ok(s)); }))); text += got.join(''); if (typeof args.save === 'string') fs.writeFileSync(args.save, text); }
  const rows = text.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean), t = table(rows); console.log(t.text); if (args.write) console.log('\nwritten: ' + write(t.fits) + ' numbers');
})();

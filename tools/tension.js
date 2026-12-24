/* BLEEDTHROUGH — is a day tense? Plays days with the careful bot, stops them on the way, plays the rest again and again with other
   luck, and writes one page of text about it. The questions are the ones in DIRECTION.md: is it open until late, does every fight cost
   something, do fights last, where do days end, does every way to play win its share, and are the choices close.

   bun tools/tension.js                          plays for 50 seconds on one core and says what it knows by then
   bun tools/tension.js --seconds 600 --jobs 4   plays longer, on more cores: the page gets surer, not longer
   bun tools/tension.js --save day.jsonl         keeps every day it has played, and goes on from there the next time
   bun tools/tension.js --from day.jsonl         only writes the page again
   bun tools/tension.js --beside "live=a.jsonl,new=b.jsonl+c.jsonl"      a few numbers of several such files next to each other
   bun tools/tension.js --site <folder>          another copy of the game, the live one for example (a before picture)
   --only open,fights,who,things,choices   some of the parts (things, each knickknack held from the first morning, only if asked for)      --n 60     stop after so many days, whatever the clock says
   --again 20    how often the rest of a day is played      --bot thoughtful   who plays      --kit, --style, --honors   what kind of day
   --at s3,b4    only these stops ('s' start of a period, 'b' the door of its boss)           --of map,pick   only these choices
   --paper       fights are not played but drawn from the book of the bots (R.bots.BOOK): fifty times as many days. For everything between the
                 fights: ways, prices, healing, kits, how close choices are. As good as the book is, so teach it first; parts 2 and 3 say nothing then
   --set carry=1 a number from tuning.js, not saved         --out page.txt     the page into a file as well      --json   the bare numbers

   How to read it. A chance is measured by playing the rest of a day 20 times, which is a rough measure: 10 wins of 20 can be a chance of
   30% or of 70%. So whatever is said about many days has that roughness taken out again (see spread() and apart()), and the number behind
   a ± is what is left of it. "Ends differently" is how often two goes from the same moment end differently: 50% if every day is a coin, 0% if
   every day is decided. All of it is only as good as the player: teach him first (bun tools/sim.js --teach) when the rules have changed. */
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');

const args = {};
process.argv.slice(2).forEach((a, i, all) => { if (a.startsWith('--')) args[a.slice(2)] = all[i + 1] !== undefined && !all[i + 1].startsWith('--') ? all[i + 1] : true; });
const site = path.resolve(typeof args.site === 'string' ? args.site : path.join(__dirname, '..'));
const BT = require(path.join(site, 'tests', 'load.js')), R = BT.Rules, U = BT.util;
if (typeof args.set === 'string') args.set.split(',').forEach((x) => {
  const [k, v] = x.split('='), p = k.split('.'), last = p.pop(), at = p.reduce((o, q) => o[q], R.TUNING);
  if (at === undefined || at[last] === undefined) throw new Error('no such number: ' + k);
  at[last] = +v;
});
const list = (x, all) => (typeof x === 'string' ? x.split(',') : all);
const AGAIN = +args.again || 20, BOT = typeof args.bot === 'string' ? args.bot : 'thoughtful';

/* ====================================================================================================== two kinds of day
   What this page has to know about a day. One for the game that is live (three pages a period, candy is health), one for the new edition. */
const OLD = {
  word: { life: 'candy', map: 'which classroom', pick: 'what you pick', eddie: 'go and see Eddie', shelf: 'what you buy' },
  forks: ['map', 'pick', 'eddie', 'shelf'],
  bots: ['thoughtful', 'greedy', 'chaotic'],
  kits: () => Object.keys(R.BACKPACKS), styles: () => Object.keys(R.BUILDS), mixes: () => [],
  fresh: (o) => R.newRun({ seed: o.seed, backpack: o.kit, honors: o.honors }),
  next(run, o) { R.bots.build = o.style || null; return R.bots[o.bot](run); },
  apply: (run, a) => R.bots.apply(run, a),
  won: (run) => run.over === 'victory',
  end: (run) => run.death && { p: run.death.period, kind: OLD.kind(run.death.period, run.death.page, run.death.boss), who: run.death.subject, src: run.death.src },
  kind: (p, page, boss) => (p === 5 ? 'principal' : boss ? 'boss' : 'class'),
  life: (run) => run.candy, full: () => 0,
  lost: (e, had) => (e.t === 'hit' ? Math.min(had, e.candy) : 0),
  sits: (a) => a.type === 'start',
  fight: (run) => ({ p: run.period, kind: OLD.kind(run.period, run.page, run.duel.foe.boss), who: run.subject }),
  stop: (run, a) => (a.type === 'door' && run.period > 1 && run.period < 5 ? 's' + run.period : a.type === 'start' && run.page === R.pagesIn(run) ? 'b' + run.period : null),
  choice(run, a) {
    const ph = R.phase(run);
    if (a.type === 'door' && R.doors(run).length > 1) return { of: 'map', options: R.doors(run).map((d, i) => ({ kind: d.bonus, act: { type: 'door', i } })) };
    if (ph === 'pick') {
      const kind = run.picks[0].kind, out = [];
      if (kind === 'grade' || kind === 'copy') return null;
      R.offer(run, kind).forEach((id) => { if (R.copies(run, id) && R.grade(run, id) < 3) out.push({ kind: 'fuse it', id, act: { type: 'take', id, mode: 'fuse' } }, { kind: 'stack it', id, act: { type: 'take', id, mode: 'copy' } }); else out.push({ kind: R.TRINKETS[id].rarity, id, act: { type: 'take', id, mode: 'copy' } }); });
      return { of: 'pick', options: out.concat({ kind: 'nothing, 1 candy', act: { type: 'skip' } }) };
    }
    if (ph === 'page' && !run.stall.open && R.stall.offered(run)) return { of: 'eddie', options: [{ kind: 'go in', act: { type: 'stall', op: 'enter' } }, { kind: 'walk past', act: { type: 'start' } }] };
    if (ph === 'page' && run.stall.open && !run.stall.said) {
      const v = R.stall.view(run), out = [];
      v.items.filter((x) => x.canBuy).forEach((x) => out.push({ kind: 'buy ' + R.TRINKETS[x.id].rarity, id: x.id, act: { type: 'stall', op: 'buy', id: x.id, mode: 'copy' } }));
      const up = v.regrades.filter((x) => x.canBuy).sort((p, q) => (R.bots.POWER[q.id] || 0) - (R.bots.POWER[p.id] || 0)).slice(0, 2);
      up.forEach((x) => out.push({ kind: 'upgrade', id: x.id, act: { type: 'stall', op: 'regrade', id: x.id } }));
      return out.length ? { of: 'shelf', options: out.concat({ kind: 'keep the candy', act: { type: 'stall', op: 'leave' } }) } : null;
    }
    return null;
  },
  same: (x, y) => x.type === y.type && x.i === y.i && x.op === y.op && (x.op === 'regrade' || (x.id === y.id && (x.type !== 'take' || x.mode === y.mode || !y.mode))),
};
/* the new edition: hearts, a map, five slots. What there is to decide the bots list themselves: R.bots.choice(run) */
const NEW = {
  word: { life: 'hearts', map: 'where to go', pick: 'a knickknack from the desk', trophy: 'a trophy', sheet: 'a cheat sheet', sticker: 'a sticker', contraband: 'contraband', eddie: "at Eddie's", study: 'in Study Hall', event: 'in the hallway', door: "Mom's note" },
  forks: ['map', 'pick', 'trophy', 'eddie', 'study', 'event', 'sheet', 'sticker', 'contraband'],
  bots: ['thoughtful', 'brawler', 'planner', 'greedy', 'chaotic'].filter((b) => R.bots[b]),
  kits: () => Object.keys(R.KITS), styles: () => Object.keys(R.STYLES), mixes: () => (R.bots.MIXES || []).map((m) => m.join('+')),
  fresh: (o) => R.newRun({ seed: o.seed, kit: o.kit, honors: o.honors }),
  next(run, o) { R.bots.style = o.style ? o.style.split('+') : null; R.bots.whim = 0; R.bots.paper = !!args.paper; return R.bots[o.bot](run); },
  apply: (run, a) => R.bots.apply(run, a),
  won: (run) => run.over === 'victory',
  end: (run) => run.death && { p: Math.min(5, run.death.period), kind: run.death.period === 5 ? 'principal' : run.death.kind, who: run.death.subject, src: run.death.src },
  life: (run) => run.hearts, full: (run) => run.heartsMax,
  lost: (e, had) => (e.t === 'hit' ? Math.min(had, e.hearts) : 0),
  sits: (a) => a.type === 'start' || a.type === 'paper',
  fight(run) { const n = R.here(run); return { p: Math.min(5, run.period), kind: run.period === 5 ? 'principal' : n.kind, who: n.foe }; },
  stop(run, a) { const n = a.type === 'walk' && R.ways(run).find((x) => x.id === a.id); return !n ? null : n.kind === 'boss' ? 'b' + run.period : !run.at && run.period > 1 && run.period < 5 ? 's' + run.period : null; },
  choice: (run) => R.bots.choice(run),
  same: (x, y) => JSON.stringify(x) === JSON.stringify(y),
  /* Rewards, shelves, maps and people come from the seed, so other luck is another seed: one in which nobody you have met today waits for you as a boss */
  reseed(run, salt) { for (let i = 0; i < 300; i++) { run.seed = U.hash('luck' + salt + '/' + i); const next = R.bossOrder(run).slice(run.period, R.TUNING.periods - 1); if (!next.some((id) => run.met.includes(id) || run.beaten.includes(id) || id === run.map.boss)) return; } },
};
const W = R.ways ? NEW : OLD;

/* ====================================================================================================== playing */
const setup = { kit: typeof args.kit === 'string' ? args.kit : undefined, style: typeof args.style === 'string' ? args.style : undefined, honors: +args.honors || 0 };
/* plays a day on to its end. first: what to do now, before the bot takes over */
function play(run, o, first, watch) {
  for (let guard = 0; guard < 8000; guard++) {
    const a = first || W.next(run, o);
    if (!a) break;
    if (watch) watch.before(run, a);
    const ev = W.apply(run, a);
    if (watch) watch.after(run, a, ev);
    first = null;
  }
  return run;
}
/* the same moment with other luck: everything you can see stays, everything that is not rolled yet comes out differently */
function other(text, salt) { const run = JSON.parse(text); run.rng = U.hash('luck' + salt); if (W.reseed) W.reseed(run, salt); return run; }

/* one day, and everything about it that ends up on the page */
function day(o, keep) {
  const run = W.fresh(o); if (o.give && !run.trinkets.includes(o.give)) { run.trinkets.push(o.give); run.grades[o.give] = 0; run.tv++; }
  const rec = { won: 0, end: null, fights: [], took: [] }, stops = {}, forks = [];
  let f = null, last = null;
  play(run, o, null, {
    before(r, a) {
      if (!r.over) {
        const at = W.stop(r, a);
        if (keep && at && !stops[at]) stops[at] = { run: JSON.stringify(r), life: W.life(r), full: W.full(r) };
        const c = !r.duel || r.duel.over ? W.choice(r, a) : null;
        if (c && c.options.length > 1) {
          const i = c.options.findIndex((x) => W.same(x.act, a)), key = JSON.stringify(c.options.map((x) => x.act)) + r.period + W.life(r);
          if (key !== last && i >= 0) { rec.took.push({ of: c.of, p: r.period, at: r.period + '/' + (r.at || r.page || 0), i, options: c.options.map((x) => (x.id ? [x.kind, x.id] : [x.kind])) }); if (keep) forks.push({ of: c.of, p: r.period, i, run: JSON.stringify(r), options: c.options }); }
          last = key;
        }
      }
      if (W.sits(a)) f = { had: W.life(r), full: W.full(r), lost: 0 };
    },
    after(r, a, ev) {
      if (!f) return;
      if (f.kind === undefined && r.duel) Object.assign(f, W.fight(r));
      let had = f.now === undefined ? f.had : f.now;
      if (Array.isArray(ev)) ev.forEach((e) => { f.lost += W.lost(e, had); if (e.left !== undefined && (e.t === 'hit' || e.t === 'candy' || e.t === 'heart')) had = e.left; if (e.t === 'score') { f.links = Math.max(f.links || 0, e.step); f.lines = Math.max(f.lines || 0, e.lines.length); } });
      f.now = W.life(r);
      if (r.duel && r.duel.over) { rec.fights.push({ p: f.p, kind: f.kind, who: f.who, had: f.had, full: f.full, lost: f.lost, turns: r.duel.turn, won: r.duel.over === 'win' ? 1 : 0, late: r.duel.late || 0, links: f.links || 0, lines: f.lines || 0 }); f = null; }
    },
  });
  rec.won = W.won(run) ? 1 : 0; rec.end = rec.won ? null : W.end(run);
  return keep ? { rec, stops, forks } : rec;
}

/* ---------- the kinds of work. A piece of work is {t, seed, ...}; what comes back goes into the file as it is ---------- */
const PARTS = list(args.only, ['open', 'fights', 'who', 'choices']), THINGS = args.paper || PARTS.includes('things') ? Object.keys(R.TRINKETS).filter((id) => !R.gone || !R.gone(id)) : [];
const STOPS = list(args.at, ['s2', 's3', 's4', 'b1', 'b2', 'b3', 'b4', 'b5']);
const FORKS = list(args.of, W.forks);
let held = null;
function base(seed) { if (!held || held.seed !== seed) held = Object.assign({ seed }, day(Object.assign({ seed, bot: BOT }, setup), true)); return held; }
const WORK = {
  day(t) { return t.bot === BOT && !t.kit && !t.style && !t.give ? base(t.seed).rec : day({ seed: t.seed, bot: t.bot, kit: t.kit || setup.kit, style: t.style || setup.style, honors: setup.honors, give: t.give }); },
  open(t) {
    const s = base(t.seed).stops[t.at];
    if (!s) return null;
    /* eight times the same end is enough: that day is decided, or nearly. spread() knows how many goes a number comes from */
    let w = 0, n = 0; while (n < AGAIN && !(n === 8 && (w === 0 || w === 8))) { w += W.won(play(other(s.run, t.seed + t.at + n), Object.assign({ bot: BOT }, setup))) ? 1 : 0; n++; }
    return { n, w, life: s.life, full: s.full };
  },
  fork(t) {
    const all = base(t.seed).forks.filter((x) => x.of === t.of), f = all.length && all[U.hash(t.of + t.seed) % all.length];
    if (!f) return null;
    /* the same twenty pieces of luck for every option, so that what differs is the option */
    return { p: f.p, i: f.i, n: AGAIN, options: f.options.map((x) => { let s = ''; for (let i = 0; i < AGAIN; i++) s += W.won(play(other(f.run, t.seed + t.of + i), Object.assign({ bot: BOT }, setup), x.act)) ? '1' : '0'; return { kind: x.kind, id: x.id, s }; }) };
  },
};
/* everything there is to do for one seed, most telling first */
function chores(seed) {
  const out = [{ t: 'day', bot: BOT, seed }], plain = !setup.kit && !setup.style;
  if (PARTS.includes('open')) STOPS.forEach((at) => out.push({ t: 'open', at, seed }));
  if (PARTS.includes('choices')) FORKS.forEach((of) => out.push({ t: 'fork', of, seed }));
  if (PARTS.includes('things')) THINGS.forEach((give) => out.push({ t: 'day', bot: BOT, give, seed }));
  if (PARTS.includes('who')) {
    W.bots.filter((b) => b !== BOT).forEach((bot) => out.push({ t: 'day', bot, seed }));
    if (plain) { W.styles().concat(W.mixes()).forEach((style) => out.push({ t: 'day', bot: BOT, style, seed })); W.kits().forEach((kit) => out.push({ t: 'day', bot: BOT, kit, seed })); }
  }
  return out;
}
const nameOf = (t) => [t.t, t.at || t.of || t.bot, t.style || t.kit || t.give || '-', t.seed].join('/');

/* ---------- on one core or on several. Every worker takes every jobs-th seed and stops when the clock runs out ---------- */
function work(o, tell) {
  const end = performance.now() + o.seconds * 1000, done = new Set(o.done);
  for (let seed = o.from + o.j; seed < o.from + o.n; seed += o.jobs) {
    for (const t of chores(seed)) {
      if (performance.now() > end) return;
      if (!done.has(nameOf(t))) tell(Object.assign({}, t, { r: WORK[t.t](t) }));
    }
  }
}
function run(o, tell) {
  if (o.jobs < 2) { work(Object.assign({ j: 0 }, o), tell); return Promise.resolve(); }
  return Promise.all(Array.from({ length: o.jobs }, (_, j) => new Promise((ok, fail) => {
    const p = spawn(process.execPath, [__filename, ...process.argv.slice(2), '--worker', 'yes'], { stdio: ['pipe', 'pipe', 'inherit'] });
    let rest = '';
    p.stdout.on('data', (d) => { const all = (rest + d).split('\n'); rest = all.pop(); all.forEach((x) => tell(JSON.parse(x))); });
    p.on('close', (code) => (code ? fail(new Error('a worker fell over')) : ok()));
    p.stdin.end(JSON.stringify(Object.assign({}, o, { j })));
  })));
}

/* ====================================================================================================== arithmetic */
const sum = (l, f) => l.reduce((n, x) => n + (f ? f(x) : x), 0), mean = (l, f) => (l.length ? sum(l, f) / l.length : NaN);
const q = (l, p) => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const half = (w, n) => 1.96 * Math.sqrt(Math.max(0.25 / Math.max(1, n), (w / n) * (1 - w / n)) / n);        // of a share: plus or minus
const roll = U.rng(5);
/* how sure is it: the same sum over days drawn again from the same days */
function boot(l, f, n = 60) { const out = []; for (let i = 0; i < n; i++) { const s = l.map(() => l[roll.int(l.length)]), v = f(s); if (isFinite(v)) out.push(v); } const m = mean(out); return 1.96 * Math.sqrt(mean(out, (x) => (x - m) * (x - m))); }

/* How chances are spread over many days, with the roughness of 20 goes taken out: which mixture of true chances would show these numbers of
   wins? (Expectation and maximisation on a grid of 41 chances, stopped early so that it stays smooth.) Gives ten shares, 0-10% to 90-100% */
const GRID = Array.from({ length: 41 }, (_, i) => i / 40), logs = {};
function likely(n) { return logs[n] || (logs[n] = Array.from({ length: n + 1 }, (_, k) => GRID.map((p) => { const x = Math.min(0.9975, Math.max(0.0025, p)); let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return c * R.power(x, k) * R.power(1 - x, n - k); }))); }
function spread(l) {
  let w = GRID.map(() => 1 / GRID.length);
  for (let turn = 0; turn < 60; turn++) {
    const next = GRID.map(() => 0);
    l.forEach((x) => { const L = likely(x.n)[x.w], all = L.reduce((s, y, j) => s + y * w[j], 0); L.forEach((y, j) => { next[j] += (y * w[j]) / all / l.length; }); });
    w = next;
  }
  const between = (a, b) => sum(GRID.map((p, j) => (p > a - 1e-9 && p < b + 1e-9 ? w[j] * (Math.abs(p - a) < 1e-9 && a > 0 || Math.abs(p - b) < 1e-9 && b < 1 ? 0.5 : 1) : 0)));
  return {
    bins: Array.from({ length: 10 }, (_, i) => between(i / 10, (i + 1) / 10)), lost: between(0, 0.1), mid: between(0.25, 0.75), won: between(0.9, 1),
    wins: sum(GRID.map((p, j) => w[j] * p)), differs: sum(GRID.map((p, j) => w[j] * 2 * p * (1 - p))),      // differs: two goes from the same moment end differently
  };
}

/* How far apart are the options of one choice? Every option was played with the same pieces of luck, so this is a table, options down and luck
   across. What is left between the rows after the luck is taken out is the real difference (its square, may come out below zero on one choice, so it is
   only ever averaged). EDGE: how far the best of m is ahead of the second best, in those units. */
const EDGE = [0, 0, 1.128, 0.846, 0.729, 0.667, 0.625, 0.594, 0.571, 0.553, 0.538];
function apart(f) {
  const m = f.options.length, n = f.n, row = f.options.map((o) => sum([...o.s], Number) / n), all = mean(row);
  const col = Array.from({ length: n }, (_, j) => mean(f.options, (o) => +o.s[j]));
  let rest = 0; f.options.forEach((o, i) => { for (let j = 0; j < n; j++) { const d = +o.s[j] - row[i] - col[j] + all; rest += d * d; } });
  rest /= (m - 1) * (n - 1);
  return { m, var: sum(row, (x) => (x - all) * (x - all)) / (m - 1) - rest / n, row, all };
}
const edge = (l) => { const v = l.map(apart), s = Math.sqrt(Math.max(0, mean(v, (x) => x.var))); return s * mean(v, (x) => EDGE[Math.min(10, x.m)]); };

/* ====================================================================================================== the page */
const pc = (x, d = 0) => (isFinite(x) ? (100 * x).toFixed(d) + '%' : '-'), pad = (s, n) => String(s).padStart(n), fit = (s, n) => String(s).padEnd(n);
const BARS = ' ▁▂▃▄▅▆▇█', spark = (l) => { const top = Math.max(...l, 1e-9); return l.map((x) => BARS[x <= 0.004 ? 0 : Math.max(1, Math.round((8 * x) / top))]).join(''); };
const bar = (x, n) => '█'.repeat(Math.round(x * n)).padEnd(n, '·');
const WHERE = { s2: 'start of period 2', s3: 'start of period 3', s4: 'start of period 4', b1: 'at the first boss', b2: 'at the second boss', b3: 'at the third boss', b4: 'at the fourth boss', b5: "at the principal's door" };
const ORDER = ['b1', 's2', 'b2', 's3', 'b3', 's4', 'b4', 'b5'];
const NAMES = { thoughtful: 'the careful one', brawler: 'careful fights, dice between', planner: 'greedy fights, a good plan', greedy: 'the greedy one', chaotic: 'tapping at random' };

function page(recs) {
  const out = [], say = (s = '') => out.push(s), off = [], wrong = (weight, text) => off.push({ weight, text });
  const days = recs.filter((x) => x.t === 'day' && x.r), of = (f) => days.filter(f).map((x) => x.r), plain = (x) => !x.style && !x.kit && !x.give, main = of((x) => x.bot === BOT && plain(x));
  const judge = (x, lo, hi) => (x < lo ? 'too low' : x > hi ? 'too high' : 'good');
  say(`IS A DAY TENSE?   ${W === OLD ? 'the game as it is live today' : 'the new edition'}${setup.kit ? ', kit ' + setup.kit : ''}${setup.style ? ', going for ' + setup.style : ''}${setup.honors ? ', honors ' + setup.honors : ''}`);
  say(`${main.length} days of ${NAMES[BOT] || BOT}, ${recs.filter((x) => x.t !== 'day' && x.r).length} moments played on ${AGAIN} times each`);

  /* ---- 1 ---- */
  const open = ORDER.map((at) => [at, recs.filter((x) => x.t === 'open' && x.at === at && x.r).map((x) => x.r)]).filter(([, l]) => l.length);
  if (open.length) {
    say(); say('1. IS IT STILL OPEN?   Stop a day, play the rest again with other luck. How good are the chances then, day by day?');
    say('   wanted: at the start of periods 2, 3 and 4 most days between 25% and 75%'); say();
    say('                             days   wins   lost 0%         100% won   under 10%  25 to 75%      over 90%   ends differently');
    open.forEach(([at, l]) => {
      const s = spread(l), e = l.length > 7 ? boot(l, (x) => spread(x).mid, 24) : NaN;
      say(`   ${fit(WHERE[at], 24)} ${pad(l.length, 5)}  ${pad(pc(s.wins), 5)}   |${s.bins.map((x) => spark([x, Math.max(...s.bins)])[0].repeat(2)).join('')}|   ${pad(pc(s.lost), 6)}  ${pad(pc(s.mid), 6)}${isFinite(e) ? ' ± ' + fit(Math.round(100 * e), 3) : '      '}  ${pad(pc(s.won), 6)}   ${pad(pc(s.differs), 5)} of the time`);
      if (at[0] === 's' && s.mid < 0.5) wrong(3 * (0.5 - s.mid), `${WHERE[at]}: only ${pc(s.mid)} of the days are still open (25 to 75%), ${pc(s.lost)} are as good as lost and ${pc(s.won)} as good as won`);
    });
  }

  /* ---- 2 and 3 ---- */
  const fights = main.flatMap((d) => d.fights), KINDS = ['class', 'detention', 'boss', 'principal'].filter((k) => fights.some((f) => f.kind === k));
  if (PARTS.includes('fights') && fights.length) {
    const cost = { class: [0.10, 0.20], detention: [0.25, 0.35], boss: [0.35, 0.50], principal: [0.35, 0.60] }, long = { class: [4, 7], detention: [6, 8], boss: [7, 10], principal: [7, 12] };
    const share = (f) => f.lost / Math.max(1, f.full || f.had);
    say(); say(`2. WHAT DOES A FIGHT COST?   ${W.word.life} lost, as a share of ${W === OLD ? 'what was there before' : 'all your hearts'}, by a good player`); say();
    say('                        fights   lost p10/50/90     on average   wanted        for free   the end of it');
    KINDS.forEach((k) => {
      const show = (l, name, main) => { const m = mean(l, share); say(`   ${fit(name, 20)} ${pad(l.length, 6)}   ${pad([0.1, 0.5, 0.9].map((x) => pc(q(l.map(share), x))).join(' / '), 17)} ${pad(pc(m), 10)}   ${fit(main ? pc(cost[k][0]) + ' to ' + pc(cost[k][1]) : '', 12)}  ${pad(pc(mean(l, (f) => (f.lost ? 0 : 1))), 7)}  ${pad(pc(mean(l, (f) => 1 - f.won), 1), 10)}`); return m; };
      const all = fights.filter((f) => f.kind === k), m = show(all, k, true);
      if (m < cost[k][0]) wrong(cost[k][0] - m, `${k}: costs only ${pc(m)}, wanted ${pc(cost[k][0])} or more`); else if (m > cost[k][1]) wrong(m - cost[k][1], `${k}: costs ${pc(m)}, wanted ${pc(cost[k][1])} at most`);
      if (k !== 'principal') [1, 2, 3, 4].forEach((p) => { const l = all.filter((f) => f.p === p); if (l.length) show(l, '   period ' + p); });
    });
    say(); say('3. DOES IT LAST?   turns of the fights that were won'); say();
    say('                        p10 /  50 /  90     wanted     in one turn   after the bell   longest strike-through p50/90');
    KINDS.forEach((k) => {
      const l = fights.filter((f) => f.kind === k && f.won), t = l.map((f) => f.turns), one = mean(l, (f) => (f.turns === 1 ? 1 : 0)), m = q(t, 0.5);
      if (!l.length) return;
      say(`   ${fit(k, 20)} ${pad(q(t, 0.1), 4)} / ${pad(m, 3)} / ${pad(q(t, 0.9), 3)}    ${pad(long[k][0] + ' to ' + long[k][1], 7)}    ${pad(pc(one, 1), 10)}   ${pad(pc(mean(l, (f) => (f.late ? 1 : 0))), 12)}    ${pad(q(l.map((f) => f.links), 0.5) + ' / ' + q(l.map((f) => f.links), 0.9), 12)}`);
      if (m < long[k][0] || m > long[k][1]) wrong(0.05 * Math.max(long[k][0] - m, m - long[k][1]), `${k}: ${m} turns, wanted ${long[k][0]} to ${long[k][1]}`);
      if (one > (k === 'class' ? 0.05 : k === 'detention' ? 0.02 : 0)) wrong(one, `${k}: ${pc(one, 1)} are over in one turn`);
    });
    const ends = main.filter((d) => d.end).map((d) => d.end), spot = [];
    for (let p = 1; p <= 5; p++) ['class', 'detention', 'boss', 'principal'].concat([...new Set(ends.map((e) => e.kind))].filter((k) => !['class', 'detention', 'boss', 'principal'].includes(k))).forEach((k) => { const n = ends.filter((e) => e.p === p && e.kind === k).length; if (n || (p < 5 && k === 'boss')) spot.push([p, k, n]); });
    say(); say(`4. WHERE DO DAYS END?   ${main.length - ends.length} of ${main.length} days were won, ${ends.length} lost`); say();
    /* a coin that stays in the air: 96 x 92 x 88 x 85 x 76 = 50. If every period were as deadly as the next, half of the days that reach the principal would be won already */
    const LIVE = [0.96, 0.92, 0.88, 0.85, 0.76], began = (p) => main.filter((d) => !d.end || d.end.p >= p).length, past = (p) => main.filter((d) => !d.end || d.end.p > p).length;
    const five = (name, f) => say(`   ${fit(name, 34)}` + LIVE.map((x, i) => pad(f(x, i), i > 3 ? 16 : 11)).join(''));
    five('', (x, i) => (i < 4 ? 'period ' + (i + 1) : 'the principal')); five('began it', (x, i) => began(i + 1)); five('and got through', (x, i) => pc(past(i + 1) / Math.max(1, began(i + 1)))); five('wanted, roughly', (x) => pc(x)); say();
    LIVE.forEach((x, i) => { const n = began(i + 1), r = past(i + 1) / Math.max(1, n), h = half(r * n, n); if (n > 19 && Math.abs(r - x) > Math.max(h, 0.06)) wrong(Math.abs(r - x) * 0.8, `${i < 4 ? 'period ' + (i + 1) : 'the principal'}: ${pc(r)} get through, wanted about ${pc(x)}`); });
    spot.forEach(([p, k, n]) => say(`   ${fit(p < 5 ? 'period ' + p + ', ' + k : k, 24)} ${pad(pc(n / Math.max(1, ends.length)), 5)}  ${'█'.repeat(Math.round((60 * n) / Math.max(1, ends.length)))}`));
    const src = {}; ends.forEach((e) => { src[e.src] = (src[e.src] || 0) + 1; });
    if (ends.length) say(`   by: ${Object.entries(src).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + pc(n / ends.length)).join(', ')}`);
    const first = ends.filter((e) => e.p === 1).length / Math.max(1, main.length), hard = ends.filter((e) => e.kind !== 'class').length / Math.max(1, ends.length);
    if (first > 0.05) wrong(first, `${pc(first)} of all days end in period 1`);
    if (ends.length > 9 && hard < 0.6) wrong(0.6 - hard, `only ${pc(hard)} of the lost days end at a boss or in Detention`);
  }

  /* ---- 5 ---- */
  if (PARTS.includes('who')) {
    const row = (name, l, lo, hi, what) => { if (!l.length) return; const w = sum(l, (d) => d.won), r = w / l.length, h = half(w, l.length); say(`   ${fit(name, 28)} ${pad(pc(r), 5)} ± ${fit(Math.round(100 * h), 3)} |${bar(r, 40)}|  ${pad(l.length, 5)} days   ${r + h < lo ? 'too low' : r - h > hi ? 'too high' : r < lo || r > hi ? 'not sure yet' : 'good'}`); if (r + h < lo) wrong(lo - r, `${what || name}: wins ${pc(r)}, wanted ${pc(lo)} or more`); else if (r - h > hi) wrong(r - hi, `${what || name}: wins ${pc(r)}, wanted ${pc(hi)} at most`); };
    say(); say('5. WHO WINS?   wanted: the careful one 45 to 55%, the greedy one about 10%, random 0%, every style and kit 40 to 60%'); say();
    row(NAMES.thoughtful, of((x) => x.bot === 'thoughtful' && plain(x)), 0.45, 0.55); row(NAMES.brawler, of((x) => x.bot === 'brawler'), 0.05, 0.35); row(NAMES.planner, of((x) => x.bot === 'planner'), 0.05, 0.4); row(NAMES.greedy, of((x) => x.bot === 'greedy'), 0.05, 0.15); row(NAMES.chaotic, of((x) => x.bot === 'chaotic'), 0, 0.01);
    if (days.some((x) => x.style)) { say('   going for one style all day'); [...new Set(days.filter((x) => x.style).map((x) => x.style))].forEach((s) => row('   ' + s, of((x) => x.style === s), 0.4, 0.6, 'style ' + s)); }
    if (days.some((x) => x.kit)) { say('   what was in the bag'); [...new Set(days.filter((x) => x.kit).map((x) => x.kit))].forEach((s) => row('   ' + s, of((x) => x.kit === s), 0.4, 0.6, 'kit ' + s)); }
  }

  if (days.some((x) => x.give)) {
    const ids = [...new Set(days.filter((x) => x.give).map((x) => x.give))], base = mean(main, (d) => d.won), l = ids.map((id) => { const d = of((x) => x.give === id); return { id, n: d.length, r: mean(d, (y) => y.won) }; }).sort((a, b) => b.r - a.r), show = (x) => `${fit(x.id, 16)} ${pad(pc(x.r), 4)}  `;
    say(); say(`   HELD FROM THE FIRST MORNING   wins with one thing more in the bag, ${Math.round(mean(l, (x) => x.n))} days each (± ${Math.round(100 * half(base * l[0].n, l[0].n))}); without: ${pc(base)}. Wanted: none above 65%`);
    const h = Math.ceil(l.length / 4); for (let i = 0; i < h; i++) say('      ' + [0, 1, 2, 3].map((k) => (l[i + k * h] ? show(l[i + k * h]) : '')).join('  '));
    l.filter((x) => x.r - half(x.r * x.n, x.n) > 0.65).forEach((x) => wrong(x.r - 0.65, `${x.id} from the first morning: wins ${pc(x.r)}, wanted 65% at most`));
  }

  /* ---- 6 ---- */
  /* At Eddie's one visit is many small choices. They are put together: what could be had at any time of the visit, what was taken in the course of it */
  const visits = (d) => { const by = {}, out = []; d.took.forEach((x) => { if (x.of !== 'eddie' && x.of !== 'shelf' || W === OLD && x.of === 'eddie') { out.push(x); return; } const v = (by[x.at] = by[x.at] || (out.push({ of: x.of, p: x.p, visit: 1, options: [], got: {} }), out[out.length - 1])); x.options.forEach((o, j) => { let k = v.options.findIndex((y) => y[0] === o[0] && y[1] === o[1]); if (k < 0) { v.options.push(o); k = v.options.length - 1; } if (j === x.i) v.got[k] = 1; }); }); out.forEach((v) => { if (v.visit) v.options.forEach(([k], j) => { if (/^(leave it|keep the candy)$/.test(k) && Object.keys(v.got).length > 1) delete v.got[j]; }); }); return out; };
  const forks = FORKS.map((k) => [k, recs.filter((x) => x.t === 'fork' && x.of === k && x.r).map((x) => x.r)]), took = main.flatMap(visits), got = (x, j) => (x.visit ? !!x.got[j] : j === x.i);
  if (PARTS.includes('choices') && took.length) {
    say(); say('6. ARE THE CHOICES CLOSE?   Every option of a choice played on, all of them with the same luck, in points of the chance to win the day');
    say('   wanted: best and second best a few points apart, every option taken between 20 and 80% of the times it is open, none by nobody or everybody');
    FORKS.forEach((k, i) => {
      const l = forks[i][1], t = took.filter((x) => x.of === k), kinds = {};
      if (!t.length) return;
      t.forEach((x) => { const seen = {}; x.options.forEach(([kind], j) => { const y = (kinds[kind] = kinds[kind] || { open: 0, took: 0, worth: [] }); if (seen[kind] === undefined) { seen[kind] = 0; y.open++; } if (got(x, j) && !seen[kind]) { seen[kind] = 1; y.took++; } }); });
      l.forEach((f) => { const a = apart(f); f.options.forEach((o, j) => { if (kinds[o.kind]) kinds[o.kind].worth.push(a.row[j] - a.all); }); });
      say(); say(`   ${(W.word[k] || k).toUpperCase()}   ${(t.length / main.length).toFixed(1)} ${t[0].visit ? 'visits' : 'times'} a day` + (l.length > 3 ? `, best against second best: ${(100 * edge(l)).toFixed(1)} points${l.length > 7 ? ' ± ' + (100 * boot(l, edge, 40)).toFixed(1) : ''} (${l.length} played on)` : ''));
      say('      option                      open    taken when open                       against the others');
      const l0 = Object.keys(kinds).length; Object.entries(kinds).sort((a, b) => b[1].took / b[1].open - a[1].took / a[1].open).forEach(([kind, y]) => {
        const r = y.took / y.open, w = mean(y.worth), sd = y.worth.length > 3 ? 1.96 * Math.sqrt(mean(y.worth, (x) => (x - w) * (x - w)) / y.worth.length) : NaN, dead = y.open >= 20 && Object.keys(kinds).length > 1 && (r > 0.95 ? 'EVERYBODY TAKES IT' : r < 0.05 ? 'NOBODY TAKES IT' : r > 0.8 ? 'nearly always' : r < 0.2 && l0 < 6 ? 'hardly ever' : '');
        say(`      ${fit(kind, 24)} ${pad(y.open, 6)}   ${pad(pc(r), 4)} |${bar(r, 20)}|      ${isFinite(sd) ? pad((w >= 0 ? '+' : '') + (100 * w).toFixed(1), 6) + ' ± ' + fit((100 * sd).toFixed(1), 5) : fit('', 14)}  ${dead || ''}`);
        if (dead && dead === dead.toUpperCase() && !['pass', 'leave it', 'shake', 'keep the candy', 'nothing, 1 candy'].includes(kind)) wrong(0.1, `${W.word[k] || k}: ${kind}. ${dead === 'NOBODY TAKES IT' ? 'Nobody takes it' : 'Everybody takes it'}`);
      });
      if (l.length > 7) { const e = edge(l); if (e > 0.06) wrong(e, `${W.word[k] || k}: the best option is ${(100 * e).toFixed(0)} points ahead of the second best`); }
    });
    /* one by one */
    const ids = {};
    took.forEach((x) => x.options.forEach(([kind, id], j) => { if (!id || kind === 'sell' || kind === 'upgrade' || !R.TRINKETS[id]) return; const y = (ids[id] = ids[id] || { open: 0, took: 0 }); y.open++; if (got(x, j)) y.took++; }));
    const all = Object.entries(ids).filter(([, y]) => y.open >= 12).map(([id, y]) => ({ id, r: y.took / y.open, n: y.open })).sort((a, b) => b.r - a.r);
    if (all.length > 8) {
      const line = (l) => l.map((x) => `${x.id} ${pc(x.r)}`).join('  ');
      say(); say(`   ONE BY ONE   ${all.length} things were on offer twelve times or more`); say(`      taken most    ${line(all.slice(0, 8))}`); say(`      taken least   ${line(all.slice(-8).reverse())}`);
      const no = all.filter((x) => x.r < 0.03).map((x) => x.id), yes = all.filter((x) => x.r > 0.97).map((x) => x.id);
      if (no.length) wrong(0.08, `nobody ever takes ${no.join(', ')}`); if (yes.length) wrong(0.08, `everybody always takes ${yes.join(', ')}`);
    }
  }

  /* ---- so ---- */
  say(); say('WHAT IS OFF, WORST FIRST'); say();
  if (!off.length) say('   nothing'); else off.sort((a, b) => b.weight - a.weight).slice(0, 24).forEach((x) => say('   ' + x.text));
  return out.join('\n');
}

/* two or more pictures side by side, the few numbers that matter. files: [{name, recs}] */
function beside(files) {
  const out = [], cols = files.map(({ recs }) => {
    const days = recs.filter((x) => x.t === 'day' && x.r), plain = (x) => !x.style && !x.kit && !x.give, of = (f) => days.filter(f).map((x) => x.r), main = of((x) => plain(x) && (x.bot === 'thoughtful')), f = main.flatMap((d) => d.fights), v = {};
    const share = (l) => mean(l, (y) => y.lost / Math.max(1, y.full || y.had)), kind = (k) => f.filter((y) => y.kind === k), won = (l) => l.filter((y) => y.won), rate = (l) => (l.length ? pc(mean(l, (d) => d.won)) + ' ± ' + Math.round(100 * half(sum(l, (d) => d.won), l.length)) : '-');
    ['s2', 's3', 's4'].forEach((at) => { const l = recs.filter((x) => x.t === 'open' && x.at === at && x.r).map((x) => x.r); if (l.length < 5) return; const s = spread(l); v['open ' + at] = `${pc(s.mid)} open, ${pc(s.lost + s.won)} decided`; v['twice ' + at] = pc(s.differs); });
    v.careful = rate(main); v.greedy = rate(of((x) => x.bot === 'greedy' && plain(x))); v.chaotic = rate(of((x) => x.bot === 'chaotic' && plain(x)));
    ['class', 'detention', 'boss', 'principal'].forEach((k) => { const l = kind(k); if (l.length < 3) return; v['cost ' + k] = pc(share(l)); v['turns ' + k] = q(won(l).map((y) => y.turns), 0.5) + ' (' + q(won(l).map((y) => y.turns), 0.1) + ' to ' + q(won(l).map((y) => y.turns), 0.9) + ')'; });
    if (kind('class').length) { v.free = pc(mean(kind('class'), (y) => (y.lost ? 0 : 1))); v.once = pc(mean(won(kind('class')), (y) => (y.turns === 1 ? 1 : 0)), 1); }
    const ends = main.filter((d) => d.end).map((d) => d.end), began = (p) => main.filter((d) => !d.end || d.end.p >= p).length, past = (p) => main.filter((d) => !d.end || d.end.p > p).length;
    if (main.length > 9) v.live = [1, 2, 3, 4, 5].map((p) => pc(past(p) / Math.max(1, began(p)))).join(' ');
    ['map', 'pick', 'eddie', 'shelf', 'study'].forEach((k) => { const l = recs.filter((x) => x.t === 'fork' && x.of === k && x.r).map((x) => x.r); if (l.length > 7) v['edge ' + k] = (100 * edge(l)).toFixed(1) + ' points'; });
    return v;
  });
  const ROWS = [['open s2', 'still open at the start of period 2', 'over 50%'], ['open s3', '                      of period 3', 'over 50%'], ['open s4', '                      of period 4', 'over 50%'], ['twice s2', 'played twice from there, ends differently', '40% or more'], ['twice s3', '   from period 3', '40% or more'], ['twice s4', '   from period 4', '40% or more'],
    ['careful', 'the careful one wins', '45 to 55%'], ['greedy', 'the greedy one wins', 'about 10%'], ['chaotic', 'tapping at random wins', '0%'], ['live', 'survive period 1 2 3 4 and the principal', '96% 92% 88% 85% 76%'],
    ['cost class', 'a Class costs', '10 to 20%'], ['cost detention', 'Detention costs', '25 to 35%'], ['cost boss', 'a boss costs', '35 to 50%'], ['cost principal', 'the principal costs', ''], ['free', 'Classes that cost nothing', 'few'], ['turns class', 'a Class lasts, turns', '4 to 7'], ['once', '   over in one turn', 'under 5%'], ['turns detention', 'Detention lasts', '6 to 8'], ['turns boss', 'a boss lasts', '7 to 10'],
    ['edge map', 'best against second best: the way', 'a few points'], ['edge pick', '   a knickknack from the desk', 'a few points'], ['edge eddie', "   Eddie", 'a few points'], ['edge shelf', '   what he sells', 'a few points'], ['edge study', '   Study Hall', 'a few points']];
  out.push(fit('', 44) + files.map((x) => pad(x.name, 26)).join('') + pad('wanted', 24));
  ROWS.forEach(([k, name, want]) => { if (cols.some((v) => v[k] !== undefined && v[k] !== '-')) out.push(fit(name, 44) + cols.map((v) => pad(v[k] === undefined ? '-' : v[k], 26)).join('') + pad(want, 24)); });
  return out.join('\n');
}

/* ====================================================================================================== */
async function main() {
  if (args.worker) { work(JSON.parse(fs.readFileSync(0, 'utf8')), (r) => process.stdout.write(JSON.stringify(r) + '\n')); return; }
  /* days that tools/sim.js --teach has saved are days as well */
  const ours = (d) => (d.stops ? (d.spar || d.whim ? [] : [{ t: 'day', bot: d.bot || 'thoughtful', seed: 'sim' + d.seed, kit: d.kit === 'backpack' ? undefined : d.kit, style: d.style, r: { won: d.won, end: d.end && Object.assign({}, d.end, d.end.p === 5 ? { kind: 'principal' } : null), took: [], fights: d.stops.filter((x) => x.turns).map((x) => ({ p: x.p, kind: x.p === 5 ? 'principal' : x.kind, who: x.foe, had: x.had, full: x.snap ? x.snap.m : 30, lost: x.lost, turns: x.turns, won: x.won, late: x.late, links: x.links, lines: x.lines })) } }]) : [d]);
  const load = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).flatMap((x) => ours(JSON.parse(x)));
  if (args.beside) { const l = args.beside.split(',').map((x) => { const [name, ...f] = x.split('='); return { name, recs: f.join('=').split('+').flatMap(load) }; }); const text = beside(l); console.log(text); if (args.out) fs.writeFileSync(args.out, text + '\n'); return; }
  const file = args.from || args.save, recs = file && fs.existsSync(file) ? load(file) : [];
  if (!args.from) {
    const o = { from: +args.seed || 1, n: +args.n || 1e6, jobs: Math.max(1, Math.min(8, +args.jobs || 1)), seconds: +args.seconds || (args.n ? 1e6 : 50), done: recs.map(nameOf) };
    const out = args.save ? fs.openSync(args.save, 'a') : null;
    await run(o, (r) => { recs.push(r); if (out) fs.writeSync(out, JSON.stringify(r) + '\n'); });
    if (out) fs.closeSync(out);
  }
  const text = args.json ? JSON.stringify(recs) : page(recs);
  console.log(text);
  if (args.out) fs.writeFileSync(args.out, text + '\n');
}
module.exports = { spread, apart, edge, page, beside, W };
if (require.main === module) main();

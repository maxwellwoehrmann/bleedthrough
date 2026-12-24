/* BLEEDTHROUGH: where a frame came late, and whose fault it was. Reads what `node tools/play.mjs --trace FILE` wrote down.

     node tools/play.mjs --seed 7 --subject history --minutes 1 --dpr 3 --rate 4 --mute --trace /tmp/t.json     a middling phone plays
     node tools/speed.mjs /tmp/t.json [more.json ...]                                                           a table: place, frames, the usual one, one in twenty, the worst, who did it
     --rows 3     so many of the worst frames of every place (1)          --over 50    only frames that took longer than that, all of them
     --place map  only places with this word in them                      --deep       the whole way down to the function, not only the end of it
     --sum 40     instead: the functions that all of these frames together spent most in, with everything they called and by themselves (with --over: only in the slow ones)
     --phone 4    from a run without --rate: everything times four. The better way to measure while the machine has other things to do, because then the slowing down is not even
     --wall       by the clock on the wall. Usually it counts what the thread itself worked, so that a busy machine does not spoil it

   A frame is everything the page had to do between two pictures: script, timers, touches, style, layout. The brush itself (the canvas being filled in) is listed next to it
   as `paint`: a phone gives that to its graphics chip, this browser does it by hand, so it says nothing about a phone. `ahead` is work for later (chores in src/game.js), done in slices of a few milliseconds. What the bot asks the page is left out. */
import fs from 'node:fs';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, flag = (k) => argv.includes('--' + k), takes = ['--rows', '--over', '--place', '--sum', '--rate', '--phone'];
const files = argv.filter((a, i) => !a.startsWith('--') && !takes.includes(argv[i - 1])), ROWS = +opt('rows', 1), OVER = +opt('over', 0), ONLY = opt('place', ''), WALL = flag('wall'), SUM = +opt('sum', 0), SUM_MS = 2.24, PHONE = +opt('phone', 1);
const all = [];
for (const file of files) {
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')), ev = raw.traceEvents || raw, mark = ev.find((e) => String(e.name).startsWith('at:')); if (!mark) { console.log(file + ': nobody played'); continue; }
  const mine = ev.filter((e) => e.pid === mark.pid && e.tid === mark.tid).sort((a, b) => a.ts - b.ts || (b.dur || 0) - (a.dur || 0)), marks0 = mine.filter((e) => e.ph !== 'X'), marks = marks0.filter((e) => String(e.name).startsWith('at:'));
  /* the profile: which functions were running, once a millisecond */
  const nodes = new Map(), S = []; let clock = 0, pid = null;
  for (const e of ev.filter((e) => e.pid === mark.pid && (e.name === 'Profile' || e.name === 'ProfileChunk')).sort((a, b) => a.ts - b.ts)) {
    if (e.name === 'Profile') { if (e.tid !== mark.tid) continue; pid = e.id; clock = e.args.data.startTime; continue; } if (e.id !== pid) continue; const d = e.args.data, p = d.cpuProfile || {};
    for (const n of p.nodes || []) nodes.set(n.id, { f: n.callFrame, up: n.parent }); const dt = d.timeDeltas || []; (p.samples || []).forEach((id, i) => { clock += dt[i] || 0; S.push([clock, id]); });
  }
  S.sort((a, b) => a[0] - b[0]);
  /* the sum the bot does every second and a half: how long it took tells how busy the machine was. SUM_MS is what it takes on a good day, times what --rate asked for */
  const paces = marks0.filter((e) => e.name === 'pace').map((e) => { const t = mine.filter((q) => q.name === 'RunTask' && q.ts <= e.ts && q.ts + q.dur >= e.ts).pop(); return t ? t.tdur / 1000 : 0; }).filter(Boolean).slice(2).sort((a, b) => a - b), sum = paces.length ? paces[paces.length >> 1] : 0;
  const rate = +opt('rate', 0) || (sum / SUM_MS > 2.6 ? 4 : 1), busy = sum && !WALL ? sum / (SUM_MS * rate) : 1; console.log(`${file}: rate ${rate}, the machine was ${busy.toFixed(2)} times as slow as it can be${sum ? ` (${sum.toFixed(1)} ms)` : ''}, and that is taken out`);
  const cost = (e) => ((WALL ? e.dur : e.tdur === undefined ? e.dur : e.tdur) || 0) / 1000 / busy * PHONE, tasks = [], inside = (t, e) => e.ts >= t.ts && e.ts < t.ts + t.dur; let cur = null;
  for (const e of mine) {
    if (e.ph !== 'X') continue; if (e.name === 'RunTask') { if (!cur || !inside(cur, e)) tasks.push(cur = { ts: e.ts, dur: e.dur, ms: cost(e), paint: 0, frame: false, bot: false, ev: [], end: 0 }); continue; } if (!cur || !inside(cur, e)) continue;
    if (e.name === 'FireAnimationFrame') cur.frame = true; if (e.name === 'Commit') cur.paint += cost(e);
    if (/^(FunctionCall|EvaluateScript|EventDispatch|TimerFire|Layout|UpdateLayoutTree|Paint|MinorGC|MajorGC|v8\.compile|ParseHTML|HandlePostMessage)$/.test(e.name)) cur.ev.push(e);
    if (e.name === 'FunctionCall' && !/^(http|file)/.test((e.args.data || {}).url || '')) cur.bot = cur.bot || !cur.frame;
  }
  let k = 0, frame = null; const frames = [], who = (a, b) => { let i = 0, j = S.length; while (i < j) { const m = (i + j) >> 1; if (S[m][0] < a) i = m + 1; else j = m; } const out = []; for (; i < S.length && S[i][0] < b; i++) out.push(S[i][1]); return out; };
  for (const t of tasks) {
    while (k < marks.length && marks[k].ts < t.ts + (t.frame ? 1000 : 0)) k++; const at = k ? marks[k - 1].name.slice(3) : 'opening';
    if (t.frame || !frame || frame.at !== at) frames.push(frame = { at, ms: 0, paint: 0, tasks: [], ts: t.ts }); if (t.bot && !t.frame) continue; frame.ms += t.ms - t.paint; frame.paint += t.paint; frame.tasks.push(t);
  }
  const name = (n) => { const f = n.f, u = (f.url || '').replace(/^.*\/(src|css|tools)\//, ''); return (f.functionName || '(nameless)') + (u ? ` ${u}:${f.lineNumber + 1}` : ''); };
  frames.forEach((f) => { f.who = () => {
    const w = new Map(), kids = new Map(); let n = 0;
    f.tasks.forEach((t) => who(t.ts, t.ts + t.dur).forEach((id) => { const root = nodes.get(id); if (!root || /^\((idle|program)\)$/.test(root.f.functionName)) return; n++; const path = []; for (let q = id; q !== undefined && nodes.get(q); q = nodes.get(q).up) path.unshift(q); path.forEach((q, i) => { w.set(q, (w.get(q) || 0) + 1); if (i) { const s = kids.get(path[i - 1]) || new Set(); s.add(q); kids.set(path[i - 1], s); } }); }));
    if (!n) return ''; let at = [...w.keys()].find((q) => nodes.get(q).up === undefined), way = []; const share = (q) => w.get(q) / n;
    for (;;) { const best = [...(kids.get(at) || [])].sort((a, b) => w.get(b) - w.get(a)); if (!best.length || share(best[0]) < 0.34) { if (best.length > 1 && share(best[0]) > 0.12) way.push('{' + best.slice(0, 4).filter((q) => share(q) > 0.08).map((q) => `${name(nodes.get(q))} ${Math.round(share(q) * 100)}%`).join(', ') + '}'); break; } at = best[0]; way.push(name(nodes.get(at)) + (share(at) < 0.8 ? ` ${Math.round(share(at) * 100)}%` : '')); }
    way = way.filter((q) => !/^\(root\)/.test(q)); const dom = {}; f.tasks.forEach((t) => t.ev.forEach((e) => { if (/Layout|MinorGC|MajorGC|compile/.test(e.name)) dom[e.name] = (dom[e.name] || 0) + cost(e); })); const more = Object.entries(dom).filter(([, v]) => v > f.ms * 0.2).map(([a, v]) => `${a} ${v.toFixed(0)} ms`).join(', ');
    return (flag('deep') ? way : way.slice(-3)).join(' > ') + (more ? ` [${more}]` : '');
  };
    { let n = 0, a = 0; f.tasks.forEach((t) => who(t.ts, t.ts + t.dur).forEach((id) => { n++; for (let q = id; q !== undefined && nodes.get(q); q = nodes.get(q).up) if (nodes.get(q).f.functionName === 'chores') { a++; break; } })); f.ahead = n ? f.ms * a / n : 0; f.ms -= f.ahead; }      // painting ahead is done in slices of so many milliseconds, on a slow phone as well: it is counted apart
    f.t = (f.ts - marks[0].ts) / 1e6; f.file = file;
    f.add = (all) => f.tasks.forEach((t) => { const ids = who(t.ts, t.ts + t.dur), ms = (t.ms - t.paint) / Math.max(1, ids.length); ids.forEach((id) => { const been = new Set(); for (let q = id, first = true; q !== undefined && nodes.get(q); q = nodes.get(q).up, first = false) { const k = name(nodes.get(q)); if (been.has(k) || k === '(root)') continue; been.add(k); const e = all.get(k) || { all: 0, own: 0 }; e.all += ms; if (first) e.own += ms; all.set(k, e); } }); }); });
  all.push(...frames);
}
const places = new Map(); all.forEach((f) => { if (!f.at.includes(ONLY)) return; if (!places.has(f.at)) places.set(f.at, []); places.get(f.at).push(f); });
if (SUM) {
  const T = new Map(), list = [...places.values()].flat().filter((f) => f.ms > OVER), ms = list.reduce((n, f) => n + f.ms, 0); list.forEach((f) => f.add(T)); console.log(`${list.length} frames, ${ms.toFixed(0)} ms`);
  const by = (k) => [...T].sort((a, b) => b[1][k] - a[1][k]).slice(0, SUM), l = by('all'), r = by('own'); l.forEach((q, i) => console.log(`${q[1].all.toFixed(0).padStart(6)}  ${q[0].slice(0, 52).padEnd(54)}${r[i][1].own.toFixed(0).padStart(6)}  ${r[i][0].slice(0, 52)}`)); process.exit(0);
}
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))], num = (v) => v.toFixed(v < 10 ? 1 : 0).padStart(6);
console.log('place'.padEnd(34) + 'frames  usual    95%  worst  ahead  paint  who');
for (const [at, list] of places) {
  const s = list.map((f) => f.ms).sort((a, b) => a - b), top = list.slice().sort((a, b) => b.ms - a.ms), show = OVER ? top.filter((f) => f.ms > OVER) : top.slice(0, ROWS);
  console.log(at.slice(0, 33).padEnd(34) + String(list.length).padStart(6) + num(pct(s, 0.5)) + ' ' + num(pct(s, 0.95)) + ' ' + num(top[0].ms) + ' ' + num(Math.max(...list.map((f) => f.ahead))) + ' ' + num(pct(list.map((f) => f.paint).sort((a, b) => a - b), 0.5)) + '  ' + (show[0] ? show[0].who() : ''));
  show.slice(1).forEach((f) => console.log(' '.repeat(46) + `at ${f.t.toFixed(1)} s`.padStart(8) + num(f.ms) + ' ' + num(f.ahead) + ' ' + num(f.paint) + '  ' + f.who()));
}

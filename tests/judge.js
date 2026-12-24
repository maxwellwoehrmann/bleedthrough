/* BLEEDTHROUGH: what every call of the day has to do, written from the contract and not from the code, and random days played against it.

     judge(run, step, o)   makes one call and throws when anything else happens than what is written here. o.twin: a copy that went through JSON has to do the same
     silly(run, step)      makes a call that is not allowed: nothing may happen at all
     look(run)             asks every question there is: the answers have to fit the run and each other, and asking changes nothing
     day(seed, o)          a whole random day: legal calls, illegal calls, reloads, sudden poverty and sudden wealth. Throws a Broken with the list of calls in it
     shorter(broken)       the same mistake with as few calls as possible, as code to paste */
'use strict';
const { R, BT, clone, show } = require('./kit.js'), U = BT.util;
const { Diary, sound, node, MOVES } = require('./diary.js');
const { THINGS, call, code, legal, nonsense, sellable, page } = require('./steps.js');

const must = (v, why) => { if (!v) throw new Error(why); };
const same = (a, b, why) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(why + ': expected ' + show(b) + ', got ' + show(a)); };
const uniq = (a) => new Set(a).size === a.length;

/* ============================================================ what one call does. want = what you own, as the contract says it has to be afterwards */
const gone = (want, id) => { const p = want.pairs.find((q) => q.includes(id)); (p || [id]).forEach((x) => want.drop(x)); };
/* something comes into the house. Returns true when it came for good and not as a sticker in the hand */
function gets(want, was, kind, id, o, run, ev) {
  const room = kind === 'trinket' || kind === 'trophy' ? expect.room(was, id) : null;
  if (room === 'better') want.grades[id]++; else if (room === 'best') { const n = run.candy - want.candy; must(n > 0, 'a third of something you own at A+ is worth nothing'); want.candy += n; } else if (room) {
    if (room === 'full') { const n = R.priceOf(was, o.out); want.candy += n; gone(want, o.out); }
    want.own.push(id); const e = ev.find((x) => x.t === 'trinket' && x.id === id && x.got === 'new'); must(e, 'nobody said that ' + id + ' is new'); want.grades[id] = e.grade;
  } else if (kind === 'sheet') want.moves[id]++; else if (kind === 'contraband') { if (was.pockets.length >= was.pocketMax) want.pockets.splice(typeof o.out === 'number' ? o.out : want.pockets.indexOf(o.out), 1); want.pockets.push(id); } else if (kind === 'tape') want.tape++; else if (kind === 'sticker') { must(R.phase(run) === 'stick' && run.peel === id, 'a sticker was taken and is not in the hand'); }
}
const expect = {
  room: (run, id) => (run.trinkets.includes(id) ? ((run.grades[id] || 0) < 3 ? 'better' : 'best') : run.trinkets.length - run.taped.length + run.gum >= run.slots ? 'full' : 'free'),

  walk(run, was, want, ev, [id]) {
    const n = node(was, id); same([run.at, run.trail], [id, was.trail.concat(id)], 'walking to ' + id); same(run.map, was.map, 'walking changes the map');
    same(R.phase(run), { class: 'page', detention: 'page', boss: 'page', eddie: 'stall', study: 'study', event: 'event' }[n.kind], 'after walking to a stop of kind ' + n.kind); return false;
  },
  startPage(run) { const n = R.here(run), D = run.duel; same(R.phase(run), 'duel', 'after R.startPage'); same([D.foe.subject, !!D.foe.boss], [n.foe, n.kind === 'boss'], 'who sits there'); return true; },
  excuse(run, was, want, ev) { must(R.phase(run) !== 'page' && R.phase(run) !== 'duel', 'excused, and still at the door'); same([run.hearts, run.trinkets, run.period, run.at], [was.hearts, was.trinkets, was.period, was.at], 'excused'); paid(run, was, ev); return true; },
  finishPage(run, was, want, ev) {
    const n = node(was, was.at), won = was.duel.over === 'win', now = Diary.of(run), T = R.TUNING;
    if (!won) { same(R.phase(run), 'over', 'after a fight that was lost'); must(run.death, 'nobody wrote down how it ended'); same(now.candy, was.candy, 'candy after losing'); return true; }
    must(now.candy >= was.candy - 1, 'winning costs candy'); must(run.hearts >= was.hearts, 'winning costs hearts');
    if (n.kind === 'boss' && n.foe === 'principal') { same(R.phase(run), 'victory', 'after the principal'); return true; }
    paid(run, was, ev);
    if (n.kind === 'boss') {
      must(run.beaten.includes(n.foe) && !was.beaten.includes(n.foe), 'the boss is not among the beaten'); same([run.period, run.at, run.trail], [was.period + 1, null, []], 'after a boss a new period begins');
      if (was.period < 5) same(run.tape - was.tape, was.period === 2 || was.period === 3 ? 1 : 0, 'tape for the boss of period ' + was.period); if (was.hearts < was.heartsMax) must(run.hearts > was.hearts, 'a boss heals');
    } else { same([run.period, run.at, run.trail], [was.period, was.at, was.trail], 'a class is not the end of a period'); same(run.map, was.map, 'a fight changes the map'); must(run.met.includes(n.foe), n.foe + ' is not among those you have met'); }
    return true;
  },
  take(run, was, want, ev, [id, o]) {
    const L = was.desk[0]; same(run.desk, was.desk.slice(1), 'what is left on the desk'); if (L.kind === 'pick') gets(want, was, L.of, id, o || {}, run, ev); return false;
  },
  pass(run, was, want) { const L = was.desk[0]; same(run.desk, was.desk.slice(1), 'what is left on the desk'); must(L.pass >= 0, 'what is passing worth?'); want.candy += L.pass; return false; },
  stick(run, was, want, ev, [r, c]) { want.stickers.push({ id: was.peel, r, c }); must(R.phase(run) !== 'stick', 'still in the hand'); return false; },
  sell(run, was, want, ev, [id]) { want.candy += R.priceOf(was, id); gone(want, id); same(R.phase(run), R.phase(was), 'selling leads somewhere else'); return false; },
  tapeUp(run, was, want, ev, [a, b]) { want.tape--; want.pairs.push([a, b]); same(R.phase(run), R.phase(was), 'taping leads somewhere else'); return false; },
  'stall.buy'(run, was, want, ev, [slot, o]) {
    const w = R.stall.view(was).wares.find((x) => x && x.slot === slot); want.candy -= w.price; gets(want, was, w.kind, w.id, o || {}, run, ev); const v = R.phase(run) === 'stall' && R.stall.view(run).wares.find((x) => x && x.slot === slot); if (v) must(v.sold && !v.can, 'sold, and still for sale'); return false;
  },
  'stall.upgrade'(run, was, want, ev, [id]) { const u = R.stall.view(was).upgrade; want.candy -= u.price; want.grades[id]++; const v = R.stall.view(run).upgrade; must(!v.can, 'a second upgrade in one visit'); return false; },
  'stall.shake'(run, was, want) { const p = R.stall.view(was).shake.price; want.candy -= p; must(R.stall.view(run).shake.price >= p, 'shaking gets cheaper'); return false; },
  'stall.leave'(run) { same(R.phase(run), 'map', 'after leaving Eddie'); return false; },
  'study.rest'(run, was, want) { const n = R.study.view(was).rest.hearts; must(n > 0, 'sleep that does nothing'); want.hearts += n; must(want.hearts <= want.max, 'the view promises more hearts than fit'); studied(run); return false; },
  'study.learn'(run, was, want, ev, [q]) { if (q.trinket) want.grades[q.trinket]++; else { const m = R.study.view(was).moves.find((x) => x.id === q.move); same(m.from, was.moves[q.move], 'level of ' + q.move); must(m.to > m.from && m.to <= m.from + 2, 'studying is two levels, not ' + show(m)); want.moves[q.move] = m.to; } studied(run); return false; },
  'study.leave'(run) { same(R.phase(run), 'map', 'after Study Hall'); return false; },
  'event.choose'(run, was, want, ev, [i, extra]) { choice(run, was, want, ev, i, extra); return true; },
  'event.leave'(run) { must(['map', 'desk', 'stick'].includes(R.phase(run)), 'after the event: ' + R.phase(run)); return false; },
  usePocket(run, was, want, ev, [id]) { must(run.pockets.length === was.pockets.length - 1, 'used, and still in the pocket: ' + id); return true; },
  enterSummer(run) { same([run.period, run.over, run.summer], [6, null, true], 'Summer School'); return true; },
};
/* what the map promised lies on the desk; candy, hearts and tape are only shown there, they have been booked already */
function paid(run, was, ev) {
  const n = node(was, was.at), gain = (t) => ev.filter((e) => e.t === t && e.delta > 0).reduce((s, e) => s + e.delta, 0), lots = run.desk.slice(was.desk.length);
  [['candy', 'candy'], ['hearts', 'heart'], ['tape', 'tape']].forEach(([kind, t]) => { const shown = lots.filter((l) => l.kind === kind); shown.forEach((l) => must(Number.isInteger(l.n) && l.n > 0, 'a lot of ' + l.n + ' ' + kind)); must(shown.reduce((s, l) => s + l.n, 0) <= gain(t), 'the desk shows more ' + kind + ' than was booked'); });
  const pick = lots.filter((l) => l.kind === 'pick'); if (n.pay && n.pay !== 'candy') must(pick.some((l) => l.of === n.pay), 'the map promised ' + n.pay + ', the desk has ' + show(lots)); pick.forEach((l) => offer(run, l));
}
/* one thing in Study Hall and never two */
function studied(run) { if (R.phase(run) !== 'study') return; const v = R.study.view(run), left = legal(run, { only: true }).filter((s) => s[0] !== 'study.leave' && s[0] !== 'usePocket'); must(!left.length, 'Study Hall allows a second thing: ' + show(left[0]) + ' ' + show(v)); }
/* what lies on the desk to choose from */
function offer(run, L) {
  must(Array.isArray(L.ids) && L.ids.length && uniq(L.ids), 'a pick of ' + show(L.ids)); must(Number.isInteger(L.pass) && L.pass >= 0, 'passing pays ' + L.pass);
  const table = { trinket: R.TRINKETS, trophy: R.TRINKETS, sheet: R.MOVES, sticker: R.STICKERS, contraband: R.CONTRABAND }[L.of]; must(table, 'a pick of what? ' + L.of); L.ids.forEach((id) => must(table[id], 'no such ' + L.of + ': ' + id));
}

/* ---- the scraps of paper in the hallway keep their word ---- */
const words = (list) => (Array.isArray(list) ? list : list ? [list] : []).map((x) => (typeof x === 'string' ? { text: x } : x));
/* how much of a kind can come out of this list: every combination of the things that are left to chance */
const totals = (list, kind) => { let out = [0]; words(list).filter((x) => x.kind === kind).forEach((x) => { const n = x.n || 0, sure = x.chance === undefined || x.chance === 100; out = sure ? out.map((v) => v + n) : [...new Set(out.concat(out.map((v) => v + n)))]; }); return out; };
function choice(run, was, want, ev, i, extra) {
  const v = R.event.view(was), c = v.choices.find((x) => x.i === i), luck = words(c.costs).concat(words(c.gives)).some((x) => x.chance !== undefined && x.chance < 100), before = Diary.of(was), now = Diary.of(run);
  must(R.phase(run) !== 'event' || R.event.view(run).after, 'chosen, and nothing to read about it'); if (R.phase(run) === 'event') must(!legal(run, { only: true }).some((s) => s[0] === 'event.choose'), 'choose twice');
  /* candy and hearts are what was printed on it */
  const plus = totals(c.gives, 'candy'), minus = totals(c.costs, 'candy'), d = now.candy - before.candy, fits = plus.some((p) => minus.some((m) => p - m === d || (p - m < d && soldAt(was, run) === d - (p - m))));
  if (words(c.costs).concat(words(c.gives)).some((x) => x.kind)) {
    must(fits, `the scrap says candy +${plus} -${minus}, it was ${d} (${v.id} ${i})`);
    const up = totals(c.gives, 'hearts'), down = totals(c.costs, 'hearts'), max = totals(c.gives, 'heartsMax'), h = now.hearts - before.hearts, half = R.KITS && was.kit === 'cold';
    must(up.some((a) => down.some((b) => max.some((m) => { const x = Math.max(1, Math.min(now.max, before.hearts - b + a + m)) - before.hearts; return h === x || (half && a && h >= -b && h <= x) || h === Math.max(1, Math.min(now.max, before.hearts + a + m) - b) - before.hearts; }))) , `the scrap says hearts +${up} -${down} max +${max}, it was ${h} (${v.id} ${i})`);
  }
  /* what can be picked up lies there, as many as was promised: a sentence that says two is two */
  const after = (R.event.view(run) || {}).after, won = after && after.won, gave = words(c.gives).filter((x) => x.chance === undefined || won === true);
  if (after && !(luck && won === undefined)) ['contraband', 'sticker', 'trinket', 'tape'].forEach((k) => { if (k === 'trinket' && c.needs && !gave.some((x) => x.id)) return; const n = gave.filter((x) => x.kind === k).reduce((s, x) => s + (x.n || 1), 0), got = k === 'tape' ? run.tape - was.tape : run.desk.slice(was.desk.length).filter((l) => l.kind === 'pick' && l.of === k).length; must(got === n, `the scrap says ${n} ${k}, there is ${got} (${v.id} ${i})`); });
  if (!luck && extra !== undefined && c.needs && c.needs.what === 'trinket') must(was.trinkets.includes(extra), 'asked for something that is not there');
  must(run.hearts > 0, 'an event expels nobody');
}
/* candy that came from selling something on the way */
const soldAt = (was, run) => was.trinkets.filter((id) => !run.trinkets.includes(id)).reduce((n, id) => n + (R.priceOf(was, id) || 0), 0);

/* the calls that took longest, to be measured again when it is quiet: slowest() gives the best of five for each */
const slow = [], slowest = () => slow.sort((x, y) => y.ms - x.ms).slice(0, 25).map(({ step, before }) => { let ms = Infinity; for (let i = 0; i < 5; i++) { const run = JSON.parse(before), t0 = performance.now(); call(run, step); ms = Math.min(ms, performance.now() - t0); } return { ms, step, before }; }).sort((x, y) => y.ms - x.ms);
const CHEAT = { win: 1, lose: 1, has: 1 }, FIGHT = { place: 1, gadget: 1, strike: 1, hold: 1 };
function judge(run, step, o = {}) {
  const before = JSON.stringify(run), [name, ...a] = step, was = JSON.parse(before), diary = Diary.of(run), twin = o.twin ? JSON.parse(before) : null, prices = name === 'has' ? null : o.prices === false ? null : worth(was);
  const t0 = performance.now(), ev = call(run, step), ms = performance.now() - t0, after = JSON.stringify(run);
  if (ms > 1.5 && !CHEAT[name]) { slow.push({ ms, step, before }); if (slow.length > 60) { slow.sort((x, y) => y.ms - x.ms); slow.length = 25; } }
  if (name === 'has') { sound(run); return ev; }
  must(Array.isArray(ev), code(step) + ' gives ' + show(ev) + ' and not a list of events');
  must(after !== before, code(step) + ' is allowed and does nothing');
  diary.play(ev); const bad = diary.diff(run); must(!bad.length, code(step) + ' did something nobody was told: ' + bad.slice(0, 4).join('; '));
  sound(run);
  if (expect[name] && !(FIGHT[name] || CHEAT[name])) {
    const want = Diary.of(was), free = name === 'usePocket' && was.duel && !was.duel.finished ? true : expect[name](run, was, want, ev, a);
    if (!free) { const off = want.diff(run); must(!off.length, code(step) + ' did something else: ' + off.slice(0, 4).join('; ').replace(/the events say/g, 'the contract says')); }
  }
  if (twin) { const ev2 = call(twin, step); must(JSON.stringify(ev2) === JSON.stringify(ev), code(step) + ' does something else after a reload'); must(JSON.stringify(twin) === after, code(step) + ' ends differently after a reload'); }
  if (prices && !CHEAT[name] && !FIGHT[name]) machine(prices, was, run, step);
  return ev;
}
/* nobody gets richer by shopping: candy plus what Eddie would pay for everything never goes up at his place */
const worth = (run) => (R.priceOf && !(run.duel && !run.duel.finished) ? run.candy + sellable(run).reduce((n, id) => n + R.priceOf(run, id), 0) : null);
function machine(before, was, run, step) {
  if (!/^(stall\.|sell|tapeUp)/.test(step[0])) return;
  const now = worth(run); must(now <= before, `${code(step)} is a money machine: candy and everything you could sell were worth ${before} and are now worth ${now}`);
}

/* ============================================================ a call that is not allowed */
const nothing = (x) => x === null || x === undefined || x === false || x === 0 || x === '' || (Array.isArray(x) && !x.length);
function silly(run, step) {
  const before = JSON.stringify(run); let out;
  try { out = step[0] === 'finishPage' ? R.finishPage(run) : call(run, step); } catch (e) { throw new Error(code(step) + ' in phase ' + R.phase(run) + ' throws: ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')); }
  must(JSON.stringify(run) === before, code(step) + ' is not allowed in phase ' + R.phase(JSON.parse(before)) + ' and changes something');
  if (step[0] !== 'finishPage') must(nothing(out), code(step) + ' is not allowed and gives ' + show(out, 120));       // a page that is over may give its bill as often as you like
}

/* ============================================================ questions */
function look(run) {
  const before = JSON.stringify(run), ph = R.phase(run), asked = [], quiet = () => JSON.stringify(run) === before;
  const ask = (name, ...a) => { const fn = name.split('.').reduce((o, k) => (o ? o[k] : undefined), R); if (!fn) return undefined; asked.push([name, fn, a]); try { return fn(run, ...a); } catch (e) { throw new Error('R.' + name + ' throws in phase ' + ph + ': ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')); } };
  let wrong = null; try { questions(run, ph, ask); } catch (e) { wrong = e; }
  /* somebody has moved something: ask them all again, one by one, to see who it was */
  if (!quiet()) { const copy = JSON.parse(before); asked.forEach(([name, fn, a]) => { fn(copy, ...a); must(JSON.stringify(copy) === before, 'asking R.' + name + '(run' + a.map((x) => ', ' + show(x)).join('') + ') changes something in phase ' + ph); }); throw new Error('asking questions changed something in phase ' + ph); }
  if (wrong) throw wrong;
}
function questions(run, ph, ask) {
  /* the map */
  const all = [].concat(...run.map.rows), ways = ask('ways'), here = ask('here');
  if (ph === 'map') { must(ways && ways.length, 'nowhere to go'); same(ways.map((n) => n.id), run.at ? node(run, run.at).to : run.map.rows[0].map((n) => n.id), 'the ways from ' + run.at); } if (run.at) same(here && here.id, run.at, 'R.here'); else must(!here, 'standing somewhere before the first step');
  all.forEach((n) => { const s = ask('pageSpec', n); if (n.foe) { ['size', 'hp', 'bite', 'os', 'bell'].forEach((k) => must(Number.isFinite(s[k]) && s[k] > 0, 'pageSpec of ' + n.id + ': ' + k + ' is ' + s[k])); same([!!s.boss, !!s.solo], [n.kind === 'boss', n.kind === 'detention'], 'pageSpec of ' + n.id + ', boss and solo'); } });
  /* the case */
  const spots = ask('spots'); if (spots) {
    same(spots.length, run.slots, 'R.spots shows every slot'); const ids = [].concat(...spots.map((s) => (s && s.ids) || [])); same(ids.slice().sort(), run.trinkets.slice().sort(), 'R.spots shows everything once');
    spots.forEach((s) => { if (s && s.ids) must(s.ids.length === (s.taped ? 2 : 1) && (!s.taped || run.taped.some((p) => p.includes(s.ids[0]) && p.includes(s.ids[1]))), 'R.spots: ' + show(s)); }); same(spots.filter((s) => s && s.gum).length, run.gum, 'R.spots shows the gum');
  }
  Object.keys(R.TRINKETS).forEach((id) => { const r = ask('room', id, 'trinket'); if (r !== undefined) same(r, expect.room(run, id), 'R.room of ' + id + ' with ' + run.trinkets + ' in ' + run.slots + ' slots'); });
  if (R.CONTRABAND) Object.keys(R.CONTRABAND).forEach((id) => same(ask('room', id, 'contraband'), run.pockets.length >= run.pocketMax ? 'full' : 'free', 'R.room of ' + id + ' with ' + run.pockets.length + ' in ' + run.pocketMax + ' pockets'));
  run.trinkets.forEach((id) => { const p = ask('priceOf', id); if (p !== undefined) must(Number.isInteger(p) && p >= 0, 'R.priceOf(run, ' + id + ') is ' + p); const s = ask('text', id); must(typeof s === 'string' && s.length > 5 && !/undefined|NaN|\{|\[object/.test(s), 'the card of ' + id + ' says ' + s); });
  run.taped.forEach(([a, b]) => same(ask('priceOf', a), ask('priceOf', b), 'a taped pair has one price')); const free = run.trinkets.filter((id) => !run.taped.some((p) => p.includes(id)));
  for (let i = 0; i < Math.min(4, run.trinkets.length); i++) for (let j = 0; j < Math.min(4, run.trinkets.length); j++) { const a = run.trinkets[i], b = run.trinkets[j], can = ask('canTape', a, b); if (can !== undefined && ['map', 'page', 'desk', 'stall', 'study'].includes(ph)) same(!!can, a !== b && run.tape > 0 && free.includes(a) && free.includes(b), 'R.canTape ' + a + ' ' + b + ' with ' + run.tape + ' tape'); }
  run.trinkets.concat(THINGS.ruler, THINGS.fork).forEach((id) => { const f = ask('fits', id); if (f) must(Array.isArray(f.styles) && Array.isArray(f.with) && Number.isInteger(f.score) && f.score >= 0 && f.score <= 3 && f.with.every((x) => run.trinkets.includes(x) && x !== id), 'R.fits of ' + id + ': ' + show(f)); });
  /* the desk, the coat, the desk with somebody asleep on it, the hallway */
  const L = ask('lot'); if (ph === 'desk') { must(L, 'phase desk, and nothing on it'); same(L, run.desk[0], 'R.lot'); if (L.kind === 'pick') offer(run, L); else must(['candy', 'tape', 'hearts'].includes(L.kind) && L.n > 0, 'a strange lot ' + show(L)); }
  const picks = run.desk.filter((l) => l.kind === 'pick'); picks.forEach((l, i) => picks.slice(i + 1).forEach((m) => must(!l.ids.some((id) => m.ids.includes(id)), 'two picks on the desk offer the same: ' + show(l.ids) + ' and ' + show(m.ids))));
  const st = ask('stall.view'); if (ph === 'stall') coat(run, st); const sv = ask('study.view'); if (ph === 'study') hall(run, sv); const ev = ask('event.view'); if (ph === 'event') hallway(run, ev);
  const sum = ask('summary'); if (sum !== undefined) must(sum && typeof sum.grade === 'string' && !/NaN|undefined/.test(JSON.stringify(sum)), 'the report card: ' + show(sum));
  run.pockets.forEach((id) => { const q = ask('pocketTargets', id); if (q !== undefined) must(Array.isArray(q), 'R.pocketTargets gives ' + show(q)); });
  for (const f of ['canStick', 'canPlace', 'canExcuse', 'canStrike']) if (R[f]) ask(f, 0, 0);
}
function coat(run, v) {
  must(v && Array.isArray(v.wares), 'Eddie has nothing: ' + show(v)); const slots = v.wares.filter(Boolean).map((w) => w.slot); must(uniq(slots), 'two things hang in one place');
  v.wares.forEach((w) => {
    if (!w) return; must(['trinket', 'sheet', 'sticker', 'contraband', 'tape'].includes(w.kind), 'Eddie sells ' + w.kind); must(Number.isInteger(w.price) && w.price >= 1, w.id + ' costs ' + w.price);
    const table = { trinket: R.TRINKETS, sheet: R.MOVES, sticker: R.STICKERS, contraband: R.CONTRABAND }[w.kind]; if (table) must(table[w.id], 'no such ' + w.kind + ': ' + w.id); if (w.sold) must(!w.can, 'sold, and still for sale');
    if (w.kind === 'trinket' || w.kind === 'contraband') same(w.room, R.room(run, w.id, w.kind), 'room for ' + w.id);
    const most = w.room === 'full' && w.kind === 'trinket' ? Math.max(0, ...sellable(run).map((id) => R.priceOf(run, id))) : 0;
    if (w.can) must(run.candy + most >= w.price, w.id + ' for ' + w.price + ' with ' + run.candy + ' candy'); else if (!w.sold && w.room !== 'best' && (w.kind === 'trinket' || w.kind === 'contraband')) must(run.candy + most < w.price || (w.room === 'full' && w.kind === 'trinket' && !sellable(run).length), w.id + ' costs ' + w.price + ', there is ' + run.candy + ' candy, and he does not sell it');
  });
  const u = v.upgrade; if (u) { must(Number.isInteger(u.price) && u.price >= 1, 'an upgrade costs ' + u.price); same(u.list.map((x) => x.id).sort(), run.trinkets.filter((id) => (run.grades[id] || 0) < 3).sort(), 'everything that can still go up'); same(!!u.can, !u.used && run.candy >= u.price && u.list.length > 0, 'an upgrade for ' + u.price + ' with ' + run.candy + ' candy, used ' + u.used); u.list.forEach((x) => step1(x, run.grades[x.id] || 0)); }
  const s = v.shake; if (s) { must(Number.isInteger(s.price) && s.price >= 1, 'shaking costs ' + s.price); if (s.can) must(run.candy >= s.price, 'shaking for ' + s.price + ' with ' + run.candy + ' candy'); }
  if (v.sells) { const told = {}; v.sells.forEach((x) => (x.ids || [x.id]).forEach((id) => { told[id] = x.price; })); sellable(run).forEach((id) => same(told[id], R.priceOf(run, id), 'what Eddie gives for ' + id)); Object.keys(told).forEach((id) => must(run.trinkets.includes(id), 'he wants to buy ' + id)); }
}
const grade = (g) => (typeof g === 'string' ? R.GRADES.indexOf(g) : g), step1 = (x, g) => same([grade(x.from), grade(x.to)], [g, g + 1], 'one grade up for ' + x.id);
function hall(run, v) {
  must(v && v.rest && Array.isArray(v.learn) && Array.isArray(v.moves), 'Study Hall: ' + show(v)); if (v.rest.can) must(Number.isInteger(v.rest.hearts) && v.rest.hearts > 0 && run.hearts + v.rest.hearts <= run.heartsMax, 'sleeping gives ' + v.rest.hearts + ' with ' + run.hearts + ' of ' + run.heartsMax);
  v.learn.forEach((x) => { must(run.trinkets.includes(x.id), 'studying something that is not yours: ' + x.id); step1(x, run.grades[x.id] || 0); }); v.moves.forEach((x) => { must(MOVES.includes(x.id), 'no such move ' + x.id); same(x.from, run.moves[x.id], 'level of ' + x.id); });
}
function hallway(run, v) {
  must(v && R.EVENTS[v.id] && v.title && v.text && Array.isArray(v.choices), 'an event with ' + show(v)); same(v.choices.map((c) => c.i), v.choices.map((c, i) => i), 'the choices are numbered');
  if (!v.after) must(v.choices.length >= 2 && v.choices.length <= 3, v.choices.length + ' choices at ' + v.id);
  v.choices.forEach((c) => { must(typeof c.label === 'string' && c.label.length > 1, 'a choice without a name'); if (c.can && !v.after) { words(c.costs).forEach((x) => { if (x.chance === undefined && x.kind === 'candy') must(run.candy >= x.n, `${v.id} ${c.i} costs ${x.n} candy, there is ${run.candy}`); if (x.chance === undefined && x.kind === 'hearts') must(run.hearts > x.n, `${v.id} ${c.i} costs ${x.n} hearts, there are ${run.hearts}`); }); if (c.needs) must(Array.isArray(c.needs.ids) && c.needs.ids.length && uniq(c.needs.ids), 'choose one of nothing: ' + show(c.needs)); } });
}

/* ============================================================ random days */
class Broken extends Error { constructor(e, start, log, seed) { super(e.message); this.start = start; this.log = log; this.seed = seed; this.stack = e.stack; } }
/* where somebody was when it happened, in one line */
const scene = (run) => { const n = run.at && node(run, run.at); return `${R.phase(run)}, period ${run.period}${n ? ' ' + n.id + ' ' + n.kind + (n.foe ? ' ' + n.foe : '') : ''}, kit ${run.kit}, honors ${run.honors}, ${run.hearts}/${run.heartsMax} hearts, ${run.candy} candy, ${run.tape} tape, gum ${run.gum}, [${run.trinkets.map((id) => id + ' ' + R.GRADES[run.grades[id] || 0]).join(', ')}]${run.taped.length ? ' taped ' + run.taped.map((p) => p.join('+')).join(' ') : ''}, pockets [${run.pockets}]`; };
const kind = (e) => String(e.message).replace(/'[^']*'|"[^"]*"/g, "'x'").replace(/\{[^}]*\}|\[[^\]]*\]/g, '..').replace(/-?\d+(\.\d+)?/g, 'n').replace(/\b(run, )?(null|undefined|NaN|[a-z]+[A-Z]\w*)\b/g, 'x').slice(0, 90);

const some = (rng, list, n) => rng.shuffle(list.slice()).slice(0, n);
function start(rng, seed) {
  const o = { seed: seed * 31 + 7 }; if (R.KITS && rng() < 0.75) o.kit = rng.pick(Object.keys(R.KITS)); if (rng() < 0.4) o.honors = rng.int(9);
  if (rng() < 0.06) o.daily = '2026-12-24'; if (rng() < 0.05) o.first = true; if (rng() < 0.1) o.capsule = { id: rng.pick(Object.keys(R.TRINKETS)), grade: rng.int(4) }; if (rng() < 0.2) o.lost = { id: rng.pick(Object.keys(R.TRINKETS)), grade: rng.int(4) }; return o;
}
/* the wheel of fortune: everything somebody could be when they come round the corner */
function fortune(run, rng) {
  const w = rng.int(7), ids = Object.keys(R.TRINKETS), n = run.slots - run.gum;
  if (w === 0) return { candy: rng.pick([0, 0, 1, 2, 5]) }; if (w === 1) return { candy: 30 + rng.int(70) }; if (w === 2) return { hearts: rng.pick([1, 1, 2, 5, run.heartsMax]) };
  if (w === 3) { const own = some(rng, ids, rng.pick([0, 1, n, n, n])), grades = {}; own.forEach((id) => { grades[id] = rng.pick([0, 0, 1, 2, 3]); }); return { trinkets: own, grades, taped: [] }; }
  if (w === 4 && n > 1) { const own = some(rng, ids, n + 2), grades = {}; own.forEach((id) => { grades[id] = rng.pick([0, 1, 2, 3, 3]); }); return { trinkets: own, grades, taped: [[own[0], own[1]], [own[2], own[3]]], tape: rng.int(3) }; }
  if (w === 5 && R.CONTRABAND) return { pockets: some(rng, Object.keys(R.CONTRABAND), rng.int(run.pocketMax + 1)) };
  return { tape: rng.int(3) };
}
function day(seed, o = {}) {
  const rng = U.rng(seed * 7919 + 11), from = start(rng, seed), log = [], seen = o.seen || {}; let run = R.newRun(clone(from));
  const love = rng.pick(['class', 'detention', 'event', 'eddie', 'study', null, null]), thrift = rng(), real = o.fights === undefined ? rng() < 0.12 : o.fights, met = [], happened = []; let turns = 0, last = '';
  const go = (step) => { log.push(step); last = scene(run); const ev = judge(run, step, { twin: rng() < 0.12 }); ev.forEach((e) => { const k = e.t === 'trinket' && e.got ? 'trinket ' + e.got : e.t; seen[k] = (seen[k] || 0) + 1; }); seen['R.' + step[0]] = (seen['R.' + step[0]] || 0) + 1;
    /* a finger that taps twice */
    if (rng() < 0.3 && !CHEAT[step[0]] && !FIGHT[step[0]] && !legal(run).some((s) => JSON.stringify(s) === JSON.stringify(step))) { log.push(['!'].concat(step)); silly(run, step); log.pop(); }
    return ev; };
  try {
    sound(run); look(run);
    for (let g = 0; g < (o.calls || 700); g++) {
      const ph = R.phase(run); if (ph === 'over' || (ph === 'victory' && !(o.summer && rng() < 0.5)) || run.period > 7) break;
      if (rng() < 0.05) { const s = JSON.stringify(run); run = JSON.parse(s); must(JSON.stringify(run) === s, 'a save that does not survive'); }
      if (rng() < 0.12) look(run);
      if (rng() < 0.2) some(rng, nonsense(run, rng), 6).forEach((s) => { log.push(['!'].concat(s)); silly(run, s); log.pop(); });
      if (ph !== 'duel' && ph !== 'finish' && rng() < 0.05) { go(['has', fortune(run, rng)]); if (rng() < 0.5) look(run); }
      if (ph === 'page' && rng() < 0.95) { const n = R.here(run), spec = R.pageSpec(run, n); must(run.period > 5 || !met.includes(n.foe), 'the second fight with ' + n.foe + ' today'); met.push(n.foe); go(['startPage']); const D = run.duel; same([D.size.cols, D.foe.hpMax, D.foe.os], [spec.size, spec.hp, spec.os], 'the map said something else about ' + n.foe); turns = 0; continue; }
      if (ph === 'duel') { if (real && turns++ < 40) { const all = legal(run, { only: true }), hit = rng() < 0.7 && all.filter((s) => s[0] === 'place').map((s) => ({ s, v: (R.preview(run, s[1], s[2]) || {}).total || 0 })).sort((a, b) => b.v - a.v)[0]; const s = hit && hit.v ? hit.s : rng.pick(all), way = []; if (s[0] === 'strike') { for (let S; (S = R.stroke(run, way)).ways.length && (!way.length || rng() < 0.7);) way.push(rng.pick(S.ways).id); go(['strike', way]); } else go(s); } else go(rng() < 0.03 ? ['lose'] : ['win', rng.int(8)]); continue; }
      const all = legal(run); must(all.length, 'stuck in phase ' + ph + ': nothing is allowed');
      if (ph === 'event' && !R.event.view(run).after && !happened.includes(R.event.view(run).id)) happened.push(R.event.view(run).id); else if (ph === 'event' && !R.event.view(run).after && log[log.length - 1][0] === 'walk') must(run.period > 5, 'the same event twice in one day: ' + R.event.view(run).id);
      const like = (s) => { const n = s[0] === 'walk' && node(run, s[1]); return n ? (n.kind === love ? 6 : 1) : { sell: 0.25 * thrift, tapeUp: 0.5, usePocket: 0.6, pass: 1, 'stall.leave': 1.2, 'study.leave': 0.3, 'stall.shake': 0.7, 'event.leave': 0.4 }[s[0]] || 1; };
      let x = rng() * all.reduce((n, s) => n + like(s), 0), pick = all[all.length - 1]; for (const s of all) { x -= like(s); if (x < 0) { pick = s; break; } }
      go(pick);
    }
    look(run); seen.days = (seen.days || 0) + 1; seen['end ' + (run.over || 'period ' + run.period)] = (seen['end ' + (run.over || 'period ' + run.period)] || 0) + 1; return run;
  } catch (e) { const b = new Broken(e, from, log, seed); b.scene = last; throw b; }
}

/* ---- the same mistake with fewer calls ---- */
function again(start, log) {
  const run = R.newRun(clone(start)), done = [];
  for (const s of log) {
    if (s[0] === '!') { done.push(s); try { silly(run, s.slice(1)); } catch (e) { return { e, done, run }; } continue; }
    if (s[0] !== 'has' && s[0] !== 'win' && s[0] !== 'lose' && !legal(run).some((q) => JSON.stringify(q) === JSON.stringify(s))) continue;
    if ((s[0] === 'win' || s[0] === 'lose') && R.phase(run) !== 'duel') continue;
    done.push(s); try { judge(run, s, { twin: true }); } catch (e) { return { e, done, run }; }
  }
  try { look(run); } catch (e) { return { e, done, run }; }
  return null;
}
function shorter(b, limit = 1500) {
  const want = kind(b), hits = (start, log) => { let r = null; try { r = again(start, log); } catch (e) { r = null; } return r && kind(r.e) === want ? r : null; }; let best = hits(b.start, b.log), start = b.start, n = 0; if (!best) return null;
  const t0 = performance.now(), slow = () => ++n > limit || performance.now() - t0 > 20000;
  for (const k of Object.keys(start)) if (k !== 'seed') { const less = Object.assign({}, start); delete less[k]; const r = hits(less, best.done); if (r) { start = less; best = r; } }
  for (let size = Math.ceil(best.done.length / 2); size >= 1 && !slow(); size = size === 1 ? 0 : Math.ceil(size / 2)) for (let i = 0; i < best.done.length && !slow();) { const less = best.done.slice(0, i).concat(best.done.slice(i + size)), r = hits(start, less); if (r && r.done.length < best.done.length) best = r; else i += size; }
  return { error: best.e, start, log: best.done, scene: b.scene, text: 'run = R.newRun(' + JSON.stringify(start) + '); ' + best.done.map((s) => (s[0] === '!' ? code(s.slice(1)) : code(s))).join('; ') };
}

module.exports = { slowest, judge, silly, look, day, shorter, again, offer, expect, words, totals, Broken, kind, fortune, worth, must, same, uniq };

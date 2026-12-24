/* BLEEDTHROUGH: a day as a list of calls. One call is an array: ['walk', '1a'], ['take', 'ruler', {out: 'fork'}], ['stall.buy', 2]. So a day can be written down, played again,
   made shorter, and printed as code that somebody else can paste.

     legal(run)          every call the contract allows right now, read from the views and from nothing else
     nonsense(run, rng)  calls that nobody may make right now
     call(run, step)     makes one, gives its events      code(step)  how it would be typed
     breeze(run, o)      through whatever is going on until the map is there again, winning the fights without playing them
     to(run, kind)       walks to the next stop of that kind and goes in
     reach(kind, o)      a run that stands there: o = {period, seed, kit, honors, has: {...}, test(run)}
   And three that are no rules at all but cheats: ['win', hearts lost], ['lose'], ['has', {candy: 0, trinkets: [...]}]. */
'use strict';
const { R, clone, show } = require('./kit.js');
const { node } = require('./diary.js');

/* Four knickknacks the tests play with: two gadgets, two that just lie there. By their names as long as there are such things, whoever writes new ones breaks nothing */
const THINGS = (() => {
  const T = R.TRINKETS, all = Object.keys(T).filter((id) => !(R.gone && R.gone(id)) && !T[id].signature), taken = [], pick = (id, test) => { const x = all.includes(id) && test(T[id]) ? id : all.find((q) => !taken.includes(q) && test(T[q])) || all.find((q) => !taken.includes(q)); taken.push(x); return x; };
  const tool = (t) => t.kind === 'gadget' && t.per === 'page' && !t.arms, gadget = (rarity) => (t) => tool(t) && (t.rarity === rarity || !all.some((q) => !taken.includes(q) && tool(T[q]) && T[q].rarity === rarity)), still = (t) => t.kind === 'passive' && t.rarity === 'common' && !t.pageStart && !t.bossWon && !t.periodStart && !t.pageWon;
  return { ruler: pick('ruler', gadget('rare')), fork: pick('fork', gadget('uncommon')), sash: pick('sash', still), wad: pick('gum', still) };
})();

/* ============================================================ making calls */
const find = (name) => name.split('.').reduce((o, k) => (o ? o[k] : undefined), R);
function call(run, step) {
  const [name, ...a] = step;
  if (name === 'win') return over(run, 'win', a[0] || 0);
  if (name === 'lose') return over(run, 'loss');
  if (name === 'has') { has(run, a[0]); return []; }
  const fn = find(name); if (!fn) throw new Error('there is no R.' + name);
  const out = fn(run, ...a);
  if (name === 'finishPage') return out ? out.events || [] : [];
  if (name === 'enterSummer') return out && out.length ? out : [];
  return out;
}
const word = (x) => (x === undefined ? 'undefined' : Number.isNaN(x) ? 'NaN' : typeof x === 'string' ? "'" + x + "'" : x && typeof x === 'object' && !Array.isArray(x) ? '{' + Object.keys(x).map((k) => k + ': ' + word(x[k])).join(', ') + '}' : Array.isArray(x) ? '[' + x.map(word).join(', ') + ']' : JSON.stringify(x));
const code = ([name, ...a]) => ({
  win: () => (a[0] ? 'run.hearts -= ' + a[0] + '; ' : '') + "run.duel.foe.hp = 0; run.duel.over = 'win'", lose: () => "run.hearts = 0; run.duel.over = 'loss'", has: () => 'Object.assign(run, ' + word(a[0]) + ')',
}[name] || (() => 'R.' + name + '(run' + a.map((x) => ', ' + word(x)).join('') + ')'))();

/* the end of a fight nobody has fought. It must not matter to the day how a fight is won */
function over(run, how, lost) {
  const D = run.duel; if (!D || D.over) return []; const ouch = (n) => { run.hearts -= n; if (run.stats.heartsLost !== undefined) run.stats.heartsLost += n; };
  if (how === 'loss') { const n = run.hearts; ouch(n); D.over = 'loss'; D.lostTo = 'line'; return n ? [{ t: 'hit', hearts: n, left: 0, src: 'line' }] : []; }
  D.over = 'win'; D.foe.hp = 0; lost = Math.min(lost, run.hearts - 1); if (lost > 0) { ouch(lost); return [{ t: 'hit', hearts: lost, left: run.hearts, src: 'line' }]; } return [];
}
/* hands somebody things. What the rules keep in the back of their heads about the case must not survive it */
function has(run, o) {
  Object.keys(o).forEach((k) => { run[k] = clone(o[k]); });
  if (o.trinkets) { const keep = {}; o.trinkets.forEach((id) => { keep[id] = ((o.grades || run.grades) || {})[id] || 0; }); run.grades = keep; if (!o.taped) run.taped = run.taped.filter((p) => p.every((id) => o.trinkets.includes(id))); }
  if (run.tv !== undefined) run.tv++;
  return run;
}

/* ============================================================ what is allowed */
const sellable = (run) => { const seen = new Set(), out = []; run.trinkets.forEach((id) => { const p = run.taped.find((q) => q.includes(id)), key = p ? p.join() : id; if (!seen.has(key) && R.priceOf(run, id) > 0) { seen.add(key); out.push(id); } }); return out; };
/* a full pocket is emptied by its number or by the name of what is in it: whichever the rules understand */
let byName = null;
function pocketOut(run, i, step) {
  if (byName === null) { const copy = clone(run); let ev = []; try { ev = call(copy, step(run.pockets[i])) || []; } catch (e) { ev = []; } byName = ev.length > 0; }
  return byName ? run.pockets[i] : i;
}
function takes(run, name, first, id, of, room) {
  if (room !== 'full') return [[name, first]];
  if (of === 'contraband') return run.pockets.map((_, i) => [name, first, { out: pocketOut(run, i, (out) => [name, first, { out }]) }]);
  return sellable(run).map((out) => [name, first, { out }]);
}
const page = (run) => (R.stickerPage ? R.stickerPage(run) : { rows: 5, cols: 5 });
function legal(run, o = {}) {
  const ph = R.phase(run), out = [], add = (...s) => out.push(s);
  if (ph === 'map') { R.ways(run).forEach((n) => add('walk', n.id)); } else if (ph === 'page') { add('startPage'); if (R.excuse && R.canExcuse && R.canExcuse(run)) add('excuse'); } else if (ph === 'finish') add('finishPage'); else if (ph === 'desk') {
    const L = R.lot(run); if (L.kind !== 'pick') add('take'); else { L.ids.forEach((id) => out.push(...takes(run, 'take', id, id, L.of, R.room(run, id, L.of)))); add('pass'); }
  } else if (ph === 'stick') { const p = page(run); for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (R.canStick(run, r, c)) add('stick', r, c); } else if (ph === 'stall') {
    const v = R.stall.view(run);
    v.wares.forEach((w) => { if (w && w.can) takes(run, 'stall.buy', w.slot, w.id, w.kind, w.room).forEach((s) => { const gone = s[2] && w.kind === 'trinket' ? R.priceOf(run, s[2].out) : 0; if (run.candy + gone >= w.price) out.push(s); }); });
    if (v.upgrade && v.upgrade.can) v.upgrade.list.forEach((x) => add('stall.upgrade', x.id)); if (v.shake && v.shake.can) add('stall.shake'); add('stall.leave');
  } else if (ph === 'study') { const v = R.study.view(run); if (v.rest && v.rest.can) add('study.rest'); (v.learn || []).forEach((x) => { if (x.can !== false) add('study.learn', { trinket: x.id }); }); (v.moves || []).forEach((x) => { if (x.can !== false) add('study.learn', { move: x.id }); }); add('study.leave'); } else if (ph === 'event') {
    const v = R.event.view(run); add('event.leave'); if (!v.after) v.choices.forEach((c) => { if (!c.can) return; const n = c.needs; if (n && n.ids) n.ids.forEach((id) => add('event.choose', c.i, id)); else add('event.choose', c.i); });
  } else if (ph === 'duel') { R.moves(run).forEach((m) => { if (R.canPlace(run, m.r, m.c)) add('place', m.r, m.c); }); if (R.canStrike && R.canStrike(run)) add('strike'); if (R.canHold && R.canHold(run)) add('hold'); run.trinkets.concat(run.duel.ghosts || []).forEach((id) => { if (R.TRINKETS[id].kind === 'gadget') R.targets(run, id).forEach((q) => add('gadget', id, q)); }); } else if (ph === 'victory' && !o.home) add('enterSummer');
  if (R.pocketTargets && R.usePocket && ph !== 'over' && ph !== 'victory') [...new Set(run.pockets)].forEach((id) => (R.pocketTargets(run, id) || []).forEach((q) => add('usePocket', id, q)));
  if (!o.only && ['map', 'page', 'desk', 'stall', 'study'].includes(ph)) {       // not in a fight, and not in the middle of a choice
    sellable(run).forEach((id) => add('sell', id));
    if (run.tape > 0) run.trinkets.forEach((a, i) => run.trinkets.slice(i + 1).forEach((b) => { if (R.canTape(run, a, b)) add('tapeUp', a, b); }));
  }
  return out;
}

/* ============================================================ and what is not */
const IDS = Object.keys(R.TRINKETS);
function nonsense(run, rng) {
  const ph = R.phase(run), out = [], add = (...s) => out.push(s), junk = () => rng.pick([null, undefined, -1, 99, NaN, '', 'nothing', '9z', {}, [], 0.5]), strange = () => rng.pick([null, undefined, 'nobody', 7, NaN, {}]);
  const own = run.trinkets, not = IDS.filter((id) => !own.includes(id)), L = ph === 'desk' ? R.lot(run) : null, full = own.length - run.taped.length + run.gum >= run.slots;
  /* calls of another phase */
  if (ph !== 'map') { add('walk', run.map.rows[0][0].id); const h = run.at && node(run, run.at); if (h && h.to[0]) add('walk', h.to[0]); } else {
    const way = R.ways(run).map((n) => n.id); [].concat(...run.map.rows).forEach((n) => { if (!way.includes(n.id) && rng() < 0.3) add('walk', n.id); }); add('walk', junk());
  }
  if (ph !== 'page') add('startPage'); if (ph !== 'finish') add('finishPage'); if (ph !== 'duel') { add('place', 0, 0); add('gadget', own[0] || THINGS.fork, { r: 0, c: 0 }); if (R.strike) add('strike'); if (R.hold) add('hold'); } else { add('place', -9, 0); add('place', 99, 99); add('place', rng.pick([undefined, NaN, 'x']), rng.pick([undefined, NaN, {}])); add('gadget', 'nothing', null); }
  if (ph !== 'desk') { add('take'); add('take', own[0]); add('take', not[0]); add('pass'); } else {
    if (L.kind === 'pick') { add('take'); add('take', junk()); const other = not.find((id) => !L.ids.includes(id)); add('take', other); add('take', own.find((id) => !L.ids.includes(id)) || 'nobody'); }
    if (L.kind === 'pick' && (L.of === 'trinket' || L.of === 'trophy')) L.ids.forEach((id) => { if (R.room(run, id, L.of) === 'full') { add('take', id); add('take', id, { out: strange() }); add('take', id, { out: id }); add('take', id, { out: not.find((x) => x !== id) }); } });
    if (L.kind === 'pick' && L.of === 'contraband' && run.pockets.length >= run.pocketMax) { add('take', L.ids[0]); add('take', L.ids[0], { out: 9 }); add('take', L.ids[0], { out: 'nobody' }); }
  }
  if (ph !== 'stick') add('stick', 0, 0); else { const p = page(run); add('stick', -1, 0); add('stick', p.rows, 0); add('stick', 0, p.cols); add('stick', junk(), junk()); }
  if (ph !== 'stall') { add('stall.buy', 0); add('stall.upgrade', own[0]); add('stall.shake'); add('stall.leave'); } else {
    const v = R.stall.view(run); add('stall.buy', junk()); add('stall.buy', 77);
    v.wares.forEach((w) => { if (!w) return; if (!w.can) add('stall.buy', w.slot, rng() < 0.5 ? undefined : { out: own[0] }); else if (w.room === 'full') { add('stall.buy', w.slot); add('stall.buy', w.slot, { out: strange() }); } });
    if (v.upgrade) { add('stall.upgrade', not[0]); add('stall.upgrade', junk()); if (!v.upgrade.can && own.length) add('stall.upgrade', own[0]); const top = own.find((id) => (run.grades[id] || 0) >= 3); if (top) add('stall.upgrade', top); } if (v.shake && !v.shake.can) add('stall.shake');
  }
  if (ph !== 'study') { add('study.rest'); add('study.learn', { trinket: own[0] }); add('study.learn', { move: 'long' }); add('study.leave'); } else { const v = R.study.view(run); if (v.rest && !v.rest.can) add('study.rest'); add('study.learn', { trinket: not[0] }); add('study.learn', { move: 'nothing' }); add('study.learn', junk()); add('study.learn', {}); const top = own.find((id) => (run.grades[id] || 0) >= 3); if (top) add('study.learn', { trinket: top }); }
  if (ph !== 'event') { add('event.choose', 0); add('event.leave'); } else {
    const v = R.event.view(run); add('event.choose', junk()); add('event.choose', 9); if (v.after) v.choices.forEach((c) => add('event.choose', c.i, c.needs && c.needs.ids && c.needs.ids[0])); else v.choices.forEach((c) => { if (!c.can) add('event.choose', c.i, c.needs && c.needs.ids && c.needs.ids[0]); else if (c.needs) { add('event.choose', c.i); add('event.choose', c.i, strange()); } });
  }
  const busy = !['map', 'page', 'desk', 'stall', 'study'].includes(ph); add('sell', strange()); add('sell', not[0]); if (busy && own.length) add('sell', own[0]);
  add('tapeUp', own[0], own[0]); add('tapeUp', own[0], not[0]); add('tapeUp', strange(), strange()); if (own.length > 1 && (run.tape < 1 || busy)) add('tapeUp', own[0], own[1]); if (run.taped.length) { const free = own.find((id) => !run.taped.some((p) => p.includes(id))); add('tapeUp', run.taped[0][0], run.taped[0][1]); if (free) { add('tapeUp', run.taped[0][0], free); add('tapeUp', free, run.taped[0][1]); } }
  if (R.usePocket) { add('usePocket', strange(), null); const gone = Object.keys(R.CONTRABAND).find((id) => !run.pockets.includes(id)); add('usePocket', gone, (R.pocketTargets(run, gone) || [])[0]); if (run.pockets.length && !(R.pocketTargets(run, run.pockets[0]) || []).length) add('usePocket', run.pockets[0], null); }
  if (ph !== 'victory') add('enterSummer'); if (R.excuse && !(R.canExcuse && R.canExcuse(run)) && ph !== 'page') add('excuse');
  return out.filter(([name]) => find(name));
}

/* ============================================================ getting somewhere */
/* somebody who wants nothing and touches nothing. o.desk 'take': takes what lies on the desk and says yes to the last thing they are asked in the hallway. o.until: a phase to stop at.
   o.lost: hearts a fight costs. log: every call is written down in it */
function breeze(run, o = {}, log) {
  const go = (...s) => { if (log) log.push(s); return call(run, s); };
  for (let i = 0; i < 200; i++) {
    const ph = R.phase(run); if (ph === 'map' || ph === 'victory' || ph === 'over' || ph === o.until) return run;
    if (ph === 'page') { go('startPage'); if (R.phase(run) !== 'duel') throw new Error('R.startPage does not start a fight with ' + show(R.here(run))); go('win', o.lost || 0); } else if (ph === 'duel') go('win', o.lost || 0); else if (ph === 'finish') go('finishPage'); else {
      const all = legal(run, { only: true }), pick = (name) => all.find((s) => s[0] === name); let s = null;
      if (ph === 'desk') s = (o.desk === 'take' && pick('take')) || pick('pass') || pick('take'); else if (ph === 'stall') s = pick('stall.leave'); else if (ph === 'study') s = pick('study.leave'); else if (ph === 'event') s = (o.desk === 'take' && all.filter((x) => x[0] === 'event.choose').pop()) || pick('event.leave'); else s = all[0];
      if (!s) throw new Error('stuck in ' + ph + ': nothing is allowed'); const was = JSON.stringify(run); go(...s); if (JSON.stringify(run) === was) throw new Error('stuck in ' + ph + ': ' + code(s) + ' does nothing');
    }
  }
  throw new Error('stuck in ' + R.phase(run));
}
/* the nearest stop on this map that passes the test, as a list of ids; null if there is none ahead. Of two ways it takes the quieter one: what happens in the hallway may follow you about */
function way(run, test) {
  const loud = (p) => p.slice(0, -1).filter((n) => n.kind === 'event').length; let list = R.ways(run).map((n) => [n]);
  for (let i = 0; i < 12 && list.length; i++) {
    const hit = list.filter((p) => test(p[p.length - 1])).sort((a, b) => loud(a) - loud(b))[0]; if (hit) return hit.map((n) => n.id);
    const best = {}; list.forEach((p) => p[p.length - 1].to.forEach((id) => { const q = p.concat(node(run, id)); if (!best[id] || loud(q) < loud(best[id])) best[id] = q; })); list = Object.values(best);
  }
  return null;
}
function to(run, kind, o, log) {
  const path = way(run, typeof kind === 'function' ? kind : (n) => n.kind === kind); if (!path) return null;
  path.forEach((id, i) => { if (i) breeze(run, o, log); if (log) log.push(['walk', id]); R.walk(run, id); }); return run;
}
/* puts somebody in front of somebody: a map with one room in it, and a boss behind it. o: kind, row (the later in a period the harder) */
function seat(run, foe, o = {}) {
  const kind = o.kind || 'class', room = (id, row, kind, foe, to) => ({ id, row, lane: 1, kind, foe, pay: { boss: 'trophy', detention: 'trinket' }[kind] || 'sheet', to });
  run.map = { period: run.period, boss: kind === 'boss' ? foe : 'principal', rows: kind === 'boss' ? [[room('1b', o.row || 0, 'boss', foe, [])]] : [[room('1b', o.row || 0, kind, foe, ['2b'])], [room('2b', 1, 'boss', 'principal', [])]] };
  run.at = null; run.trail = []; R.walk(run, '1b'); if (R.phase(run) !== 'page') throw new Error('nobody is sitting there: ' + R.phase(run)); return run;
}
const kept = new Map();
function reach(kind, o = {}) {
  const key = o.test ? null : show([String(kind), o.period, o.seed, o.kit, o.honors], 1e4);
  if (key && kept.has(key)) return has(clone(kept.get(key)), o.has || {});
  for (let seed = o.seed || 1; seed < (o.seed || 1) + 400; seed++) {
    const run = R.newRun({ seed, kit: o.kit, honors: o.honors }); breeze(run, o);
    while (run.period < (o.period || 1)) { to(run, 'boss', o); breeze(run, o); }
    if (!to(run, kind, o) || (o.test && !o.test(run))) continue;
    if (key) kept.set(key, clone(run)); return has(clone(run), o.has || {});
  }
  throw new Error('no ' + kind + ' in 400 days');
}

/* one run in every phase, and a few more that are special */
function everywhere() {
  const at = { start: R.newRun({ seed: 3 }), page: reach('class', { period: 2 }), stall: reach('eddie', { period: 2 }), study: reach('study', { period: 2 }), event: reach('event', { period: 2 }) }, go = (name, from, ...steps) => { at[name] = clone(at[from] || from); steps.forEach((s) => call(at[name], s)); return at[name]; };
  at.map = breeze(R.newRun({ seed: 5 })); go('duel', reach('boss', { period: 2 }), ['startPage']); go('finish', 'duel', ['win', 4]); go('desk', 'finish', ['finishPage']); go('over', 'duel', ['lose'], ['finishPage']); go('chosen', 'event', legal(at.event, { only: true }).find((s) => s[0] === 'event.choose'));
  at.stick = reach('class', { test: (r) => R.here(r).pay === 'sticker' }); breeze(at.stick, { until: 'desk' }); while (R.phase(at.stick) === 'desk') R.take(at.stick, (R.lot(at.stick).ids || [])[0]);
  const { ruler, fork, sash, wad } = THINGS; at.taped = has(clone(at.map), { trinkets: [ruler, fork, sash, wad], grades: { [ruler]: 3, [wad]: 1 }, taped: [[ruler, sash]], gum: 1, tape: 1, pockets: ['juiceBox', 'loadedDie'] }); at.box = R.newRun({ seed: 4, kit: 'shoebox', honors: 3 }); at.homework = R.newRun({ seed: 'daily-2026-12-24', daily: '2026-12-24' });
  at.victory = R.newRun({ seed: 8 }); breeze(at.victory); while (R.phase(at.victory) === 'map') { to(at.victory, 'boss'); breeze(at.victory); } at.summer = clone(at.victory); R.enterSummer(at.summer); return at;
}

module.exports = { THINGS, everywhere, call, code, legal, nonsense, breeze, way, to, reach, seat, has, over, sellable, find, page };

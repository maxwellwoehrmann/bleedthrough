/* TIC TAC GO — the school day: what you carry, what it is worth, what a fight pays, the desk, Eddie, Study Hall, honors, stars.
   The floor plans are in map.js, the hallway in events.js, kits and contraband in kits.js, builds in styles.js, marks in marks.js, every number in tuning.js.

   A run is plain JSON, version R.EDITION: a day that was dealt by other rules can not go on (mend). R.phase(run) says what it is waiting for:
     'map'    R.ways, R.walk            'page'   R.startFight (or R.excuse, with a note from Mom)     'duel' 'finish'   fight.js, then R.finishPage
     'desk'   R.lot, R.take, R.pass     'stall'  R.stall      'study'   R.study      'event'  R.event      'victory' | 'over'
   run.marks is your pencil case: eight names out of R.MARKS, plain ones are 'x'. A new mark takes the place of a plain one; when there is none left, of whichever you say.
   Whatever is not allowed does nothing and gives []. Looking changes nothing: what is random is rolled when it lands on the desk or when you
   walk in. Every change of hearts, candy, tape, case, grades, marks, pockets and slots is in the events, in order.

   Luck: a fight has its own dice (run.rng), everything else is drawn with R.luck(run, what, where), which depends on nothing but the seed.
   So a dare or the homework has the same floor plans, rewards, shelves and events for everybody, whatever they do.                     */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const U = BT.util, W = R.WORDS || { put: (s) => s };
  R.fmt = U.fmt;
  R.EDITION = 5;
  R.GRADES = ['C', 'B', 'A', 'A+'];
  const T = () => R.TUNING;
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o || {}, k);

  /* A die of its own for every question. The same seed and the same question give the same answer, on every phone. */
  R.luck = (run, ...about) => U.rng(U.hash(run.seed + '/' + about.join('/')));

  /* ============================================================ what you carry */
  const copies = (run, id) => (run.trinkets.includes(id) ? 1 : 0);
  /* does it work right now? Includes Mystery Meat, excludes the principal's drawer */
  function count(run, id) {
    const D = run.duel;
    if (!D || D.over) return copies(run, id);
    if (D.disabled.indexOf(id) >= 0) return 0;
    return copies(run, id) || D.ghosts.indexOf(id) >= 0 ? 1 : 0;
  }
  const owned = (run) => run.trinkets.slice();
  /* what Mystery Meat serves comes with a grade of its own, for one fight */
  const grade = (run, id) => (run.grades && run.grades[id]) || (run.duel && run.duel.served && !run.duel.over && !run.trinkets.includes(id) && run.duel.served[id]) || 0;
  const setGrade = (run, id, g) => { run.grades[id] = U.clamp(g, 0, 3); run.tv++; };
  const gradesRaised = (run) => run.trinkets.reduce((sum, id) => sum + (count(run, id) ? grade(run, id) : 0), 0);
  const kit = (run) => (R.KITS || {})[run.kit] || {};

  function values(run, id, g) {
    const t = R.TRINKETS[id], out = {}, more = run && t.kind === 'gadget' && kit(run).uses || 0;      // Dad's Toolbox
    for (const key in t.values) out[key] = t.values[key].v[g] + (key === 'uses' ? more : 0);
    return out;
  }
  /* o: { grade } to ask "what if" */
  const current = (run, id, o) => values(run, id, o && o.grade !== undefined ? o.grade : grade(run, id));
  const val = (run, id, key) => current(run, id)[key];
  const text = (run, id, o) => R.TRINKETS[id].text(run ? current(run, id, o) : values(null, id, (o && o.grade) || 0), run || null);
  /* the number on its icon: what it has collected, how far it is. null: nothing to tell */
  const tag = (run, id) => { const t = R.TRINKETS[id]; return t && t.tag && count(run, id) ? t.tag(run, current(run, id)) : null; };
  /* does one more grade change anything on its card? */
  const changes = (run, id) => grade(run, id) < 3 && text(run, id) !== text(run, id, { grade: grade(run, id) + 1 });

  /* Everything that works right now, in shelf order, with values worked out, indexed by hook. Cached until something changes. Next to what you
     carry lie, without a slot: your kit and contraband that is armed. */
  const shelves = new WeakMap(), synergies = (run) => (R.synergies ? R.synergies(run) : []);
  function loadout(run) {
    const D = run.duel, live = D && !D.over;
    const key = run.tv + '/' + run.trinkets.length + '/' + (live ? D.disabled.join() + '/' + D.ghosts.join() : '-');
    const old = shelves.get(run);
    if (old && old.key === key) return old;
    const ids = run.trinkets.slice(), list = [];
    if (live) D.ghosts.forEach((id) => { if (ids.indexOf(id) < 0) ids.push(id); });
    ids.forEach((id) => { if (count(run, id)) list.push({ id, n: 1, def: R.TRINKETS[id], v: values(run, id, grade(run, id)) }); });
    const extra = [];
    if (has(R.KITS, run.kit)) extra.push({ id: 'kit_' + run.kit, n: 1, def: kit(run), v: {} });
    for (const id in R.CONTRABAND || {}) if (R.CONTRABAND[id].armed) extra.push({ id: 'pocket_' + id, n: 1, def: R.CONTRABAND[id], v: {} });
    /* what is taped together and talks about the same thing (synergy.js). Somebody who has taken one of the two has taken that as well */
    synergies(run).forEach((q) => { if (q.pair.every((id) => list.some((t) => t.id === id))) extra.push({ id: 'syn_' + q.id, key: q.id, pair: q.pair, n: 1, def: R.SYNERGIES[q.id], v: q.v }); });
    /* a knickknack may bring more with it than itself: the Photocopier */
    const more = list.flatMap((t) => (t.def.also ? t.def.also(run, t, list) : []));
    const sorted = list.concat(more).sort((a, c) => a.def.order - c.def.order).concat(extra);
    const hooks = {}, byId = {};
    sorted.forEach((t) => {
      if (!t.copy) byId[t.id] = t;
      for (const k in t.def) if (!PLAIN[k] && typeof t.def[k] === 'function') (hooks[k] = hooks[k] || []).push(t);
    });
    const shelf = { key, list, hooks, byId };
    shelves.set(run, shelf);
    return shelf;
  }
  /* functions on a thing that are not hooks: they are asked for by name */
  const PLAIN = { now: 1, price: 1, tag: 1, text: 1, aim: 1, use: 1, ready: 1, armed: 1, start: 1, does: 1, but: 1, afterWin: 1, bossDown: 1, also: 1 };
  /* ============================================================ slots, tape, selling */
  const pairOf = (run, id) => run.taped.find((p) => p.includes(id)) || null;
  /* the key hangs round your neck: it takes no slot, and it is neither sold nor taped to anything */
  const neck = (id) => !!(R.TRINKETS[id] && R.TRINKETS[id].free), used = (run) => run.trinkets.filter((id) => !neck(id)).length - run.taped.length + (run.gum ? 1 : 0);
  /* the case as it lies in front of you: always as long as there are slots. On somebody's first day only the next free one is there: one thing at a time */
  function spots(run) {
    const out = [], done = new Set(), own = run.trinkets.filter(neck);
    run.trinkets.forEach((id) => {
      if (neck(id)) return;
      if (done.has(id)) return;
      const p = pairOf(run, id); (p || [id]).forEach((q) => done.add(q));
      out.push(Object.assign(p ? { ids: p.slice(), taped: true } : { ids: [id] }, run.box && (p || [id]).includes(run.box.id) ? { box: true } : null));
    });
    if (run.gum) out.push({ gum: true });
    while (out.length < run.slots && !(run.first && out[out.length - 1] === null)) out.push(null);
    return out.concat(own.map((id) => ({ ids: [id], free: true })));
  }
  /* is there room for it? kind only matters for a name that two kinds of things share */
  function room(run, id, kind) {
    const k = kind || (has(R.TRINKETS, id) ? 'trinket' : has(R.CONTRABAND, id) ? 'contraband' : has(R.MARKS, id) ? 'mark' : id === 'tape' ? 'tape' : null);
    if (k === 'trinket' || k === 'trophy') return !has(R.TRINKETS, id) ? null : copies(run, id) ? (grade(run, id) < 3 ? 'better' : 'best') : neck(id) || used(run) < run.slots ? 'free' : 'full';
    if (k === 'contraband') return run.pockets.length < run.pocketMax ? 'free' : 'full';
    if (k === 'mark') return run.marks.includes('x') ? 'free' : 'full';
    return k ? 'free' : null;
  }
  const worthOf = (id, g) => T().price[R.TRINKETS[id].rarity] + T().gradeWorth[g];
  const canSell = (run, id) => copies(run, id) > 0 && !neck(id) && !(run.box && (pairOf(run, id) || [id]).includes(run.box.id));
  /* half of what it is worth. A taped pair goes as one */
  function priceOf(run, id) {
    if (!canSell(run, id)) return 0;
    return (pairOf(run, id) || [id]).reduce((n, q) => n + Math.max(1, Math.floor(worthOf(q, grade(run, q)) * T().sell)), 0);
  }
  function remove(run, id) {
    run.trinkets = run.trinkets.filter((q) => q !== id); run.taped = run.taped.filter((p) => !p.includes(id));
    delete run.grades[id]; run.tv++;
  }
  /* the shelf in another order: id goes to place `to` (0 is the first). Only the Photocopier cares, and whoever likes it tidy.
     The places are the ones you see in the bag (spots): two that are taped need not be neighbours in run.trinkets, and the key round your neck lies there somewhere but has no place. Whoever has moved something has the list in the order of the bag */
  function shift(run, id, to) {
    if (!run.trinkets.includes(id) || neck(id) || !calm(run)) return false; const blocks = spots(run).filter((q) => q && q.ids && !q.free).map((q) => run.trinkets.filter((x) => q.ids.includes(x))), i = blocks.findIndex((q) => q.includes(id)), own = blocks.splice(i, 1)[0], at = U.clamp(to, 0, blocks.length);
    if (at === i) return false; blocks.splice(at, 0, own); run.trinkets = blocks.flat().concat(run.trinkets.filter(neck)); run.tv++; return true;
  }
  /* one thing in the place of another: the shoebox */
  function swapIn(run, old, id, g) {
    run.trinkets = run.trinkets.map((q) => (q === old ? id : q)); run.taped = run.taped.map((p) => p.map((q) => (q === old ? id : q)));
    delete run.grades[old]; run.grades[id] = g; run.tv++;
  }
  function letGo(S, id, src) {
    const run = S.run, p = priceOf(run, id), ids = (pairOf(run, id) || [id]).slice();
    ids.forEach((q) => { remove(run, q); S.emit({ t: 'trinket', id: q, got: 'sold' }); });
    run.stats.sold += ids.length; S.candy(p, src);
  }
  /* any time you are not in a fight, or in the middle of a choice */
  const calm = (run) => ['map', 'page', 'desk', 'stall', 'study'].includes(phase(run));
  function sell(run, id) {
    if (!calm(run) || !canSell(run, id)) return [];
    const S = R.step(run); letGo(S, id, 'sell'); return S.close();
  }
  const canTape = (run, a, b) => calm(run) && run.tape > 0 && a !== b && copies(run, a) > 0 && copies(run, b) > 0 && !neck(a) && !neck(b) && !pairOf(run, a) && !pairOf(run, b);
  function bind(S, a, b) {
    const run = S.run; run.taped = run.taped.concat([[a, b]]); run.tv++; run.stats.tapes++;
    S.emit({ t: 'trinket', id: a, got: 'taped', with: b, grade: grade(run, a) }); gainTape(S, -1, 'taped');
  }
  function tapeUp(run, a, b) {
    if (!canTape(run, a, b)) return [];
    const S = R.step(run); bind(S, a, b);
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  /* A new one that finds no room may be taped to one of yours at once: it shares that slot, and nothing has to go. Only then: where there is room it comes in like any other */
  const canTapeNew = (run, id, to) => calm(run) && run.tape > 0 && room(run, id, 'trinket') === 'full' && copies(run, to) > 0 && !neck(to) && !pairOf(run, to);
  function gainTape(S, n, src) { S.run.tape += n; S.emit({ t: 'tape', delta: n, left: S.run.tape, src }); }

  /* ============================================================ hearts */
  /* what n hearts of healing are for you: a Cold halves them, and whoever keeps a Grudge Book gets none (forbidden.js) */
  const cure = (run, n) => (R.grudge(run) ? 0 : Math.max(1, Math.round(n * (kit(run).heal || 1))));
  /* whole: it is exactly that much, whoever you are. Returns what really came back. With a Grudge Book nothing does. Only at zero hearts somebody else decides (the doctor's note) */
  function heal(S, n, src, whole) {
    const run = S.run, d = run.hearts > 0 && R.grudge(run) ? 0 : Math.min(run.heartsMax - run.hearts, whole ? n : cure(run, n));
    if (d > 0) { run.hearts += d; tallest(S); S.emit({ t: 'heart', delta: d, left: run.hearts, src }); }
    return Math.max(0, d);
  }
  /* the most hearts you have had today: a gold star hangs on it */
  const tallest = (S) => { if (!S.sim) S.run.stats.heartsTop = Math.max(S.run.stats.heartsTop || 0, S.run.hearts); };
  /* hearts somebody takes off you outside of a fight: the last one stays */
  function ache(S, n, src) {
    const run = S.run, d = Math.min(run.hearts - 1, n);
    if (d > 0) { run.hearts -= d; run.stats.heartsLost += d; S.emit({ t: 'heart', delta: -d, left: run.hearts, src }); }
    return Math.max(0, d);
  }
  /* so many hearts more, for good, and they are full */
  function grow(S, n, src) { const run = S.run; run.heartsMax += n; run.hearts += n; tallest(S); S.emit({ t: 'heart', delta: n, left: run.hearts, max: run.heartsMax, src }); }
  /* A clean bill of health: whoever has not lost a heart on this floor gets some more for good, once a floor. In Study Hall and from the nurse (events.js). What counts is what a fight has taken: three O's, a full page, a special, a toll, a potato.
     What somebody pays with hearts in the hallway he has paid himself, and what has come back since does not make it undone. The diary of the day knows it (run.way), so a day that was put down before there was such a thing knows it, too.
     Should a diary not say what a fight has cost: then whoever is short of hearts has been bitten */
  const bruises = (run) => { const L = (run.way || []).filter((q) => q.period === run.period && q.foe); return L.every((q) => q.lost >= 0) ? L.reduce((n, q) => n + q.lost, 0) : run.heartsMax - run.hearts; };
  const health = (run) => { const lost = bruises(run), twice = !!run.usedPeriod.clean; return { hearts: T().hearts.clean, lost, can: !lost && !twice, why: twice ? 'twice' : lost ? 'bitten' : null }; };
  function checkup(S, src) { const v = health(S.run); if (!v.can) return 0; S.run.usedPeriod = Object.assign({}, S.run.usedPeriod, { clean: 1 }); grow(S, v.hearts, src); return v.hearts; }

  /* ============================================================ the pencil case, pockets */
  /* A mark comes into the case, in the place of a plain one or of the one you name (out: a kind). False if there is no plain one left and nothing is named */
  function addMark(S, id, out) {
    const run = S.run, i = out !== undefined && out !== null ? run.marks.indexOf(out) : run.marks.indexOf('x'); if (i < 0 || !has(R.MARKS, id)) return false;
    const old = run.marks[i]; run.marks = run.marks.slice(); run.marks[i] = id; run.stats.marks++; run.tv++; S.emit({ t: 'pen', id, got: true, out: old === 'x' ? null : old }); return true;
  }
  /* and goes out of it again: there is a plain X in its place */
  function dropMark(S, id) { const run = S.run, i = run.marks.indexOf(id); if (i < 0 || id === 'x') return false; run.marks = run.marks.slice(); run.marks[i] = 'x'; run.tv++; S.emit({ t: 'pen', id, gone: true }); return true; }
  /* the special ones in it, each kind once, with how many */
  const penCase = (run) => { const n = {}; run.marks.forEach((k) => { n[k] = (n[k] || 0) + 1; }); return Object.keys(n).sort((a, b) => (a === 'x') - (b === 'x')).map((id) => ({ id, n: n[id] })); };
  function unpocket(run, id) { const i = run.pockets.indexOf(id); if (i >= 0) run.pockets = run.pockets.filter((_, k) => k !== i); }
  const live = (run) => !!run.duel && !run.duel.over;
  const same = (a, b) => ['r', 'c', 'row', 'col'].every((k) => a[k] === b[k]) && ['from', 'to'].every((k) => (!a[k] && !b[k]) || (a[k] && b[k] && a[k].r === b[k].r && a[k].c === b[k].c));
  /* every target it can have right now. [{}] = it needs none, [] = it would do nothing */
  function pocketTargets(run, id) {
    if (!has(R.CONTRABAND, id) || !run.pockets.includes(id)) return [];
    const q = R.CONTRABAND[id], ph = phase(run);
    if (q.when === 'auto' || (ph !== 'duel' && (q.when !== 'any' || ph === 'finish' || ph === 'over' || ph === 'victory'))) return [];
    return q.aim(new R.Step(run, 'sure'));
  }
  function usePocket(run, id, target) {
    const tg = pocketTargets(run, id).find((x) => same(x, target || {})); if (!tg) return [];
    const S = R.step(run), fight = live(run);
    const keep = fight && S.fire('gratis', id, true);         // the Photocopier has made one more
    unpocket(run, id); run.stats.pockets++;
    if (fight) { run.duel.mem.pockets = (run.duel.mem.pockets || 0) + 1; run.stats.pocketsFight = Math.max(run.stats.pocketsFight, run.duel.mem.pockets); }
    S.emit({ t: 'pocket', id, used: true, target: tg }); R.CONTRABAND[id].use(S, tg);
    if (keep) { run.pockets = run.pockets.concat(id); S.emit({ t: 'pocket', id, got: true }); }
    if (fight && !run.duel.over) S.fire('used', id);
    if (fight && !run.duel.over) { S.refresh(); S.after(); }
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }

  /* ============================================================ difficulty */
  /* One new idea a level, and most of them are things you can see */
  const honor = (id, o) => { const w = (W.honors || {})[id] || {}; return Object.assign({ key: id, text: W.put(w.text || id, Object.assign({}, w.n, o.n)) }, o); };
  R.HONORS = [
    honor('lead', { lead: 1 }),
    honor('hearts', { hearts: -3, n: { n: 3 } }),
    honor('sharp', { sees: 0.15 }),
    honor('price', { price: 2, n: { n: 2 } }),
    honor('wit', { wit: 0.15 }),
    honor('study', { rest: 0.2, n: { pct: 20 } }),
    honor('bite', { bite: 1, n: { n: 1 } }),
    honor('hp', { hp: 1.2, n: { pct: 20 } }),
  ];
  R.HONORS.forEach((h, i) => { h.id = i + 1; h.name = 'Honors ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]; });
  function mods(run) {
    const m = { hp: 1, hearts: 0, price: 0, bite: 0, wit: 0, sees: 0, lead: 0, rest: 0, rough: 0 };
    R.HONORS.slice(0, run.honors || 0).forEach((h) => { for (const k in m) if (h[k]) m[k] = k === 'hp' ? m[k] * h[k] : k === 'rest' ? h[k] : m[k] + h[k]; });
    if (run.first && T().gentle[run.period - 1]) { const g = T().gentle[run.period - 1]; m.hp *= g.hp; m.bite += g.bite; m.wit += g.wit; m.sees += g.sees; }      // somebody's first day ever begins gently
    if (run.rough && run.period === 1) m.rough = 1;
    m.price += kit(run).price || 0;
    return m;
  }
  /* How many O's they write in this turn, if it is so many on average: 1.5 is one, two, one, two, and 1.34 a second one every third turn. Pencilled like all of them, so nobody is surprised */
  /* and in words */
  R.pencilsText = (os) => { const n = Math.floor(os + 0.02), x = os - n, N = 'no one two three four five six seven eight nine ten'.split(' '), TH = ['third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'], all = (k) => (k === 1 ? 'one O' : `${N[k] || k} O's`), big = (s) => s[0].toUpperCase() + s.slice(1); if (x < 0.05) return big(all(n)) + ' a turn'; const few = x <= 0.5, k = Math.round(1 / (few ? x : 1 - x)), nth = k === 2 ? 'every other turn' : `every ${TH[k - 3] || k + 'th'} turn`, m = few ? n + 1 : n; return big(`${all(few ? n : n + 1)} a turn, ${nth} ${N[m] || m}`); };
  /* The numbers of a fight: of the one you are standing at, or of any room on the map. What the map says is what you get. */
  function pageSpec(run, at) {
    const n = at && at.kind ? at : at ? R.node(run, at) : R.here(run), K = T(), m = mods(run), at01 = (x) => Math.max(0, Math.min(1, x)); if (!n || !n.foe) return null;
    const boss = n.kind === 'boss', solo = n.kind === 'detention', p = Math.min(run.period, K.periods), row = K.fights[Math.min(p, K.fights.length) - 1];
    const s = Object.assign({}, run.deep ? K.deep.fights[n.row] : boss ? K.bosses[run.period > K.periods ? K.bosses.length - 2 : p - 1] : row[Math.min(n.row, row.length - 1)]);
    if (solo) { const d = K.detention[Math.min(p, K.detention.length) - 1]; s.hp *= d.hp; s.bite += d.bite; s.wit += d.wit; s.sees += d.sees; s.lead += d.lead; }
    if (run.period > K.periods) { const k = run.period - K.periods - 1, u = K.summer; s.hp *= u.hp * R.power(u.growth, k) * R.power(u.accel, k * (k - 1) / 2); if (!k && !n.row && !boss) s.hp /= 2; s.bite += 1 + Math.floor(k / u.biteEvery); s.os += Math.floor((k + 1) / u.osEvery) * 0.5; }
    if (m.rough && n.kind === 'class' && n.row < K.rough.fights) s.hp *= K.rough.hp;
    if (n.shard) s.hp *= K.key.hp;
    const own = (R.person(n.foe) || {}).page || {}, q = Object.assign({}, own, s.cols < 4 ? own.small : null); if (q.hp) s.hp *= q.hp; for (const k of ['bite', 'os', 'lead', 'wit', 'sees']) if (q[k]) s[k] += q[k]; if (q.mind) s.mind = q.mind;      // somebody who is quicker, meaner or sleepier than the others on his floor
    s.hp = Math.min(K.cap, Math.round(s.hp * m.hp * (run.talk || 1) / 5) * 5); s.bite = Math.max(1, s.bite + m.bite); s.wit = at01(s.wit + m.wit); s.sees = at01(s.sees + m.sees); s.lead += m.lead;
    s.boss = boss; s.solo = solo; s.usual = Math.max(1, Math.round(run.heartsMax * K.usual[n.kind][Math.min(run.period, K.usual[n.kind].length) - 1])); return s;
  }

  /* ============================================================ gold stars */
  /* Written by meta (src/ui/school.js), kept here because the rules hand them out.
     test(run)     earned today? Asked after every fight, every deal and at the end of the day
     life(meta)    earned over many days: the save knows, not the run. UI.meta asks these; test never does
     at(run)       [how far today got, how far it has to be]: what the report card says about the one you nearly had
     so(meta)      the best you have ever done, in words, where the save knows it: what stands on the lock of the thing that hangs on it
     Names and sentences are R.WORDS.feats. An id keeps its meaning for ever: whoever has it keeps it */
  const won = (run) => run.over === 'victory' || run.summer || !!run.passed, S = (run) => run.stats, way = (run) => run.way || [], most = (o) => Math.max(0, ...Object.values(o || {}));
  const jail = (run, p) => way(run).filter((q) => q.kind === 'detention' && q.end === 'won' && (!p || q.period === p)).length;
  const HEAVY = 5e5, GROWN = 40, slotted = (run) => run.trinkets.filter((id) => !neck(id)).length, top = (run) => Math.max(run.hearts, S(run).heartsTop || 0);
  R.FEATS = {
    kindergarten: { life: (m) => !!((m.past || {}).timmy || {}).won },
    firstPage: { test: (run) => S(run).pages >= 1 },
    firstBoss: { test: (run) => S(run).bosses >= 1 },
    graduate: { test: won },
    expelled: { test: (run) => run.over === 'over' },
    combo2: { test: (run) => S(run).linesMax >= 2, at: (run) => [S(run).linesMax, 2] },
    combo4: { test: (run) => S(run).linesMax >= 5, at: (run) => [S(run).linesMax, 5] },
    chain4: { test: (run) => S(run).chainMax >= 2, at: (run) => [S(run).chainMax, 2] },
    chain10: { test: (run) => S(run).chainMax >= 4, at: (run) => [S(run).chainMax, 4] },
    longLine: { test: (run) => S(run).heldMax >= 4, at: (run) => [S(run).heldMax, 4] },
    soaked: { test: (run) => S(run).soaked >= 30, at: (run) => [S(run).soaked, 30] },
    rattler: { test: (run) => S(run).covered >= 25, at: (run) => [S(run).covered, 25] },
    streak: { test: (run) => S(run).cleanRow >= 3, at: (run) => [S(run).cleanRow || 0, 3] },
    quickie: { test: (run) => S(run).fastest > 0 && S(run).fastest <= 5 },
    crumbs: { test: (run) => S(run).wonAtOne >= 1 },
    spotless: { test: (run) => S(run).flawless >= 1 },
    hoarder: { test: (run) => S(run).candyMax >= 30, at: (run) => [S(run).candyMax, 30] },
    taped: { test: (run) => S(run).tapes >= 1 || (run.taped || []).length > 0 },
    collector: { test: (run) => slotted(run) >= 7, at: (run) => [slotted(run), 7] },
    soldAll: { test: (run) => S(run).bossBare >= 1 },
    aplus: { test: (run) => run.trinkets.some((id) => grade(run, id) >= 3), at: (run) => [Math.max(0, ...run.trinkets.map((id) => grade(run, id))), 3] },
    level9: { test: (run) => !run.marks.includes('x'), at: (run) => [run.marks.filter((k) => k !== 'x').length, run.marks.length] },
    pockets: { test: (run) => S(run).pocketsFight >= 2 },
    bothWays: { test: (run) => way(run).some((q) => jail(run, q.period) >= 2) },
    detention3: { test: (run) => jail(run) >= 3, at: (run) => [jail(run), 3] },
    goody: { test: (run) => won(run) && way(run).length > 0 && !way(run).some((q) => q.kind === 'detention') },
    noStall: { test: (run) => won(run) && !S(run).stallVisits },
    hamster: { test: (run) => way(run).some((q) => q.foe === 'nibbles' && q.end === 'won') },
    breakfast: { life: (m) => ['brick', 'twins', 'gwen', 'grout', 'kyle', 'nibbles', 'percy', 'moe'].every((id) => ((m.past || {})[id] || {}).won) },
    classPhoto: { life: (m) => Object.keys(R.SUBJECTS).every((id) => R.SUBJECTS[id].solo || R.SUBJECTS[id].deep || id === 'principal' || ((m.past || {})[id] || {}).won) },
    unclogged: { test: (run) => !!run.cleaned },
    pajamas: { test: (run) => won(run) && run.kit === 'nothing' },
    honors8: { test: (run) => won(run) && run.honors >= 8 },
    summer3: { test: (run) => run.period >= R.TUNING.periods + 4 },
    /* these five are there because something to bring hangs on them (kits.js, R.LADDER) */
    double: { test: (run) => way(run).some((q) => q.foe === 'twins' && q.end === 'won'), life: (m) => !!((m.past || {}).twins || {}).won },
    rich: { test: (run) => S(run).candyMax >= 60, at: (run) => [S(run).candyMax, 60] },
    handy: { test: (run) => S(run).gadgets >= 25, at: (run) => [S(run).gadgets, 25] },
    tall: { test: (run) => top(run) >= GROWN, at: (run) => [top(run), GROWN], life: (m) => ((m.best || {}).hearts || 0) >= GROWN, so: (m) => ((m.best || {}).hearts ? U.fmt(m.best.hearts) : '') },
    heavy: { test: (run) => S(run).bestHit >= HEAVY, at: (run) => [S(run).bestHit, HEAVY], life: (m) => ((m.best || {}).hit || 0) >= HEAVY, so: (m) => ((m.best || {}).hit ? U.fmt(m.best.hit) : '') },
  };
  Object.keys(R.FEATS).forEach((id) => { const f = R.FEATS[id], [name, text] = (W.feats || {})[id] || [id, '']; Object.assign(f, { id, name, text: W.put(text, { n: 30 }) }); if (!f.test) f.test = () => false; });
  function checkFeats(run) {
    const fresh = Object.keys(R.FEATS).filter((id) => !run.feats.includes(id) && R.FEATS[id].test(run));
    run.feats.push(...fresh);
    return fresh;
  }

  /* ============================================================ a new day */
  const STATS = {
    pages: 0, bosses: 0, detentions: 0, turns: 0, damage: 0, firstHit: 0, bestHit: 0, goes: 0, holds: 0, heldMax: 0, linesMax: 0, longest: 0, chainMax: 0, soaked: 0, bites: 0, cleanRow: 0, covered: 0, scribbled: 0, robbed: 0,
    hits: 0, heartsLost: 0, candyEarned: 0, candySpent: 0, candyMax: 0, flawless: 0, overkill: 0, fastest: 0, wonAtOne: 0, bossBare: 0, stops: 0, stallVisits: 0, bought: 0, sold: 0,
    melts: 0, regrades: 0, marks: 0, tapes: 0, gadgets: 0, pockets: 0, pocketsFight: 0, events: 0,
  };
  function newRun(o) {
    o = o || {};
    const seed = (typeof o.seed === 'string' ? U.hash(o.seed) : o.seed === undefined ? 1 : o.seed) >>> 0, K = T();
    /* homework is the same for everybody: a kit of the day, no honors, nothing from yesterday */
    if (o.daily) { const all = Object.keys(R.KITS); o = { daily: o.daily, practice: o.practice, kit: all[U.rng(U.hash(seed + '/homework')).int(all.length)] }; }
    const id = has(R.KITS, o.kit) ? o.kit : 'backpack', k = R.KITS[id];
    const run = {
      v: R.EDITION, seed, rng: U.hash('day' + seed), voice: U.hash('voice' + seed), kit: id, honors: U.clamp(o.honors | 0, 0, R.HONORS.length), daily: o.daily || null, practice: !!o.practice, dare: o.dare || null, first: !!o.first, rough: !!o.rough, pieces: !!o.pieces && !o.daily,
      hearts: 0, heartsMax: 0, candy: 0, tape: k.tape || 0,
      period: 1, map: null, at: null, trail: [], way: [], door: false,
      trinkets: [], grades: {}, taped: [], slots: k.slots || K.slots, gum: 0, tv: 1,
      marks: Array(k.marks || K.marks).fill('x'), pockets: [], pocketMax: k.pockets || K.pockets,
      met: [], beaten: [], shown: [], events: [], dealt: [],
      desk: [], stall: { open: false, at: null, rolls: 0, up: false, wares: null }, study: null, event: null, upgrades: 0, excuses: k.excuses || 0, box: null,
      mark: 0, buried: null, capsule: null, lost: o.lost && has(R.TRINKETS, o.lost.id) ? { id: o.lost.id, grade: 0 } : null,
      shut: o.daily || o.dare || o.practice ? [] : (o.shut || []).filter((q) => has(R.LOCKS, q)), freed: [],
      taps: 0, mem: {}, said: {}, usedPeriod: {}, flawless: true,
      talk: 1, heard: [], dry: 0, over: null, summer: false, shards: [], passed: false, deep: false, opened: false, cleaned: false, death: null, feats: [], duel: null, last: null, best: null, stats: Object.assign({}, STATS),
    };
    const m = mods(run);
    run.hearts = run.heartsMax = Math.max(1, (k.hearts || (run.first ? K.hearts.first : K.hearts.start)) + m.hearts);
    run.candy = k.candy === undefined ? K.candy : k.candy; run.stats.candyMax = run.candy;
    const give = (q, g) => { if (!run.trinkets.includes(q)) { run.trinkets.push(q); run.grades[q] = g || 0; run.tv++; } };
    if (k.start) k.start(run, give, R.luck(run, 'kit', id));
    /* what you buried yesterday, a grade higher */
    if (o.capsule && has(R.TRINKETS, o.capsule.id) && !gone(o.capsule.id)) { run.capsule = { id: o.capsule.id, grade: o.capsule.grade | 0 }; if (used(run) < run.slots || copies(run, o.capsule.id)) give(o.capsule.id, U.clamp((o.capsule.grade | 0) + 1, 0, 3)); }
    run.desk.forEach((lot, i) => { if (lot.kind === 'pick' && !lot.ids) lot.ids = draw(run, R.luck(run, 'locker', i), K.picks.trinket, { of: 'kit' }); });
    R.unfold(run);
    return run;
  }
  /* A day that was put down is picked up again. Not a run of this edition: null, and the player starts a new one. What is missing gets what a new run has. */
  function mend(save) {
    if (!save || typeof save !== 'object' || save.v !== R.EDITION) return null;
    try {
      const run = JSON.parse(JSON.stringify(save)), plain = newRun({ seed: run.seed, kit: run.kit, honors: run.honors, daily: run.daily });
      for (const key in plain) if (run[key] === undefined || (run[key] === null && plain[key] !== null && !['map', 'duel'].includes(key))) run[key] = plain[key];
      if (!Array.isArray(run.dealt)) run.dealt = [];
      /* the grade of something that is not there any more */
      Object.keys(run.grades).forEach((id) => { if (!run.trinkets.includes(id)) delete run.grades[id]; });
      run.taped = run.taped.filter((p) => p.length === 2 && p.every((id) => run.trinkets.includes(id) && !neck(id))); if (run.box && !run.trinkets.includes(run.box.id)) run.box = null;
      for (const key in plain.stats) if (typeof run.stats[key] !== 'number') run.stats[key] = 0;
      for (const key in plain.stall) if (run.stall[key] === undefined) run.stall[key] = plain.stall[key];
      if (run.stall.wares) run.stall.wares = run.stall.wares.map((q) => (q && q.kind === 'tape' ? null : q));      // he used to sell it
      if (!run.trinkets.every((id) => has(R.TRINKETS, id)) || !run.pockets.every((id) => has(R.CONTRABAND, id)) || !Array.isArray(run.marks) || !run.marks.length || !run.marks.every((id) => has(R.MARKS, id))) return null;
      /* the floor plan has gone missing: it is drawn again, and you stand where you stood */
      if (!run.map || run.map.period !== run.period) {
        const at = run.at, trail = run.trail; R.unfold(run);
        if (at && R.node(run, at)) { run.at = at; run.trail = trail; run.way.filter((q) => q.period === run.period && q.foe).forEach((q) => { const n = R.node(run, q.id); if (n && n.foe) n.foe = q.foe; }); } else { run.door = false; run.study = run.event = null; run.stall.open = false; }
      }
      if (save.opened === undefined) run.opened = !!run.deep && !guarded(run);      // a day from before there was a door: whoever is past him is past it
      phase(run); return run;
    } catch (e) { return null; }
  }
  /* One shared generator, loaded from and saved to the run. */
  const dice = U.rng(1);
  function withRng(run, fn) { dice.state = run.rng; const out = fn(dice); run.rng = dice.state; return out; }

  /* ============================================================ what can be found */
  const gone = (id) => T().retired.includes(id);
  /* What nobody finds yet: every boss has a thing of his own, and it turns up nowhere before he has been beaten once (R.LOCKS, trophies.js). R.shutFor: from a save (UI.meta), the kid in class does not count. run.shut: as it was this morning, less what has been opened since (run.freed).
     What you have already stays yours. Homework, dares and practice have all of it, for they are the same for everybody */
  R.shutFor = (m) => { const L = R.LOCKS, won = (id) => ((((m || {}).past || {})[id] || {}).boss || {}).won > 0; return Object.keys(L).filter((id) => !won(L[id])); };
  const shut = (run, id) => (run.shut || []).includes(id);
  function unlock(run, S, foe) { const L = (run.shut || []).filter((id) => R.LOCKS[id] === foe); if (!L.length) return; run.shut = run.shut.filter((id) => !L.includes(id)); L.forEach((id) => { run.freed = (run.freed || []).concat({ id, foe }); S.emit({ t: 'opened', id, foe }); }); }
  /* how big the page of the next fight is. Some things need room (first: 4 is from 4x4 on), and nobody is offered what can do nothing yet */
  const ahead = (run) => { const K = T(), n = R.here && run.map ? R.here(run) : null, p = Math.min(run.period, K.periods), last = n && run.map.rows ? run.map.rows.length - 2 : 99; return n && (n.kind === 'boss' || n.row >= last) ? K.bosses[p - 1].rows : K.fights[Math.min(p, K.fights.length) - 1][0].rows; };
  const early = (run, id) => R.TRINKETS[id].first > ahead(run);
  const pool = (rarity) => Object.keys(R.TRINKETS).filter((id) => R.TRINKETS[id].rarity === rarity && !gone(id) && !neck(id));
  /* n different knickknacks. o: rarity (all of one kind), weights ([common, uncommon, rare, mythical]), lean (chance that the last one goes with what
     you carry), not (one that is not among them), of ('kit': things that already do something on the first page). Nothing you have at A+ already.
     All the dice are thrown first, always the same number of them, and what you carry only decides what is passed over: so two people with the same
     day stand in front of the same three things, as long as neither has one of them at A+. */
  function draw(run, luck, n, o) {
    o = o || {}; const out = [], K = T(), w = o.weights || K.weights[Math.min(run.period, K.weights.length) - 1], sum = w.reduce((a, b) => a + b, 0);
    if (o.of === 'kit') { if (R.LOCKER) return luck.shuffle(Object.keys(R.LOCKER)).map((k) => luck.pick(R.LOCKER[k])).filter((id) => has(R.TRINKETS, id) && !gone(id) && !early(run, id)).slice(0, n); o = { rarity: 'uncommon' }; }
    /* somebody's very first period: only the easy ones, unless something rare has been promised by name */
    const few = simple(run, 'knacks'), piles = {}; K.rarity.forEach((k) => { const all = luck.shuffle(pool(k)), easy = few ? all.filter((id) => few.includes(id)) : all; piles[k] = easy.length || o.rarity !== k ? easy : all; });
    const kinds = Array.from({ length: n }, () => { let x = luck() * sum; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return K.rarity[i]; } return K.rarity[w.length - 1]; }), lean = luck() < (o.lean || 0);
    const fine = (id) => !out.includes(id) && id !== o.not && !(copies(run, id) && grade(run, id) > 2) && !(run.box && run.box.id === id) && !early(run, id) && !shut(run, id);
    kinds.forEach((k, i) => {
      const all = o.rarity ? [o.rarity] : [k].concat(few ? K.rarity : K.rarity.slice().reverse()), list = all.map((q) => piles[q].filter(fine)).find((l) => l.length); if (!list) return;
      out.push((lean && i === n - 1 && list.find((id) => R.fits(run, id).score > 1)) || list[0]);
    });
    return out;
  }
  /* His own, for sure, and two others that are at least rare. The mythical ones among them are nobody's who is still waiting today. Without a boss (the first of July) all of them are mythical */
  function drawTrophies(run, luck, boss, lean) {
    const n = T().picks.trophy, waiting = R.bossOrder(run).slice(0, T().periods - 1).map((id) => R.SUBJECTS[id].signature), own = (R.SUBJECTS[boss] || {}).signature, piles = { mythical: luck.shuffle(pool('mythical')), rare: luck.shuffle(pool('rare')) }, high = Array.from({ length: n }, () => luck() < T().trophy); lean = luck() < (lean || 0);
    const fine = (id) => !gone(id) && !(copies(run, id) && grade(run, id) > 2) && !early(run, id) && !shut(run, id), out = own && has(R.TRINKETS, own) && !gone(own) && !neck(own) && !(copies(run, own) && grade(run, own) > 2) ? [own] : [];
    while (out.length < n) {
      const k = !boss || high[out.length] ? ['mythical', 'rare'] : ['rare', 'mythical'], list = k.map((q) => piles[q].filter((id) => id !== own && !out.includes(id) && !(q === 'mythical' && waiting.includes(id)) && fine(id))).find((l) => l.length); if (!list) break;
      out.push((lean && out.length === n - 1 && list.find((q) => R.fits(run, q).score > 1)) || list[0]);
    }
    return out;
  }
  /* n different marks. What you have already comes less often, the rare ones come later in the day */
  function drawMarks(run, luck, n) {
    const K = T(), w = K.markWeights[Math.min(run.period, K.markWeights.length) - 1], kinds = ['common', 'uncommon', 'rare'], out = [], sum = w.reduce((a, b) => a + b, 0), own = (id) => run.marks.filter((k) => k === id).length;
    const few = simple(run, 'marks'), piles = kinds.map((r) => luck.shuffle(Object.keys(R.MARKS).filter((id) => R.MARKS[id].rarity === r)).filter((id) => !few || few.includes(id)).sort((a, b) => own(a) - own(b))), rolls = Array.from({ length: n }, () => luck() * sum);
    rolls.forEach((x) => { let i = 0; while (i < 2 && (x -= w[i]) >= 0) i++; const id = [i, 0, 1, 2].map((j) => piles[j].find((q) => !out.includes(q))).find((q) => q); if (id) out.push(id); }); return out;
  }
  const simple = (run, what) => (run.first && run.period === 1 && T().easy ? T().easy[what] : null);
  const drawContraband = (run, luck, n) => luck.shuffle(Object.keys(R.CONTRABAND)).slice(0, n);
  /* something rare that is not already here */
  /* what is in the shoebox next. The Photocopier copies its neighbour: with nobody beside it, it would be an empty box */
  R.shoebox = (run, luck) => { const alone = run.trinkets.every((id) => run.box && run.box.id === id); return luck.pick(pool('rare').filter((id) => !run.trinkets.includes(id) && !early(run, id) && !(alone && id === 'photocopier'))); };

  /* ============================================================ the desk */
  const lot = (run) => run.desk[0] || null;
  /* A knickknack comes to you. o: { out } which one goes for it, or { tape } which one of yours it is taped to. False if there is no room and neither of them can be done */
  function gain(S, id, o) {
    const run = S.run, how = room(run, id, 'trinket'), { out, tape } = o || {}, put = (at) => { run.trinkets = run.trinkets.slice(0, at).concat(id, run.trinkets.slice(at)); run.grades[id] = 0; run.tv++; S.emit({ t: 'trinket', id, got: 'new', grade: 0 }); };
    if (tape !== undefined && tape !== null) { if (!canTapeNew(run, id, tape)) return false; put(run.trinkets.indexOf(tape) + 1); bind(S, id, tape); return true; }
    if (how === 'better') { setGrade(run, id, grade(run, id) + 1); run.stats.melts++; S.emit({ t: 'trinket', id, got: 'better', grade: grade(run, id), melt: true }); return true; }
    if (how === 'best') { S.candy(Math.max(1, Math.floor(worthOf(id, 0) * T().sell)), 'best'); return true; }
    /* what comes for something else lies down in its place */
    let at = run.trinkets.length;
    if (how === 'full') { if (!canSell(run, out)) return false; const pair = pairOf(run, out) || [out]; at = run.trinkets.findIndex((q) => pair.includes(q)); letGo(S, out, 'sell'); }
    put(at); return true;
  }
  /* out: which pocket is emptied for it, as an id or a number */
  function pocket(S, id, out) {
    const run = S.run;
    if (run.pockets.length >= run.pocketMax) {
      const i = typeof out === 'number' ? out : run.pockets.indexOf(out); if (!(i >= 0 && i < run.pockets.length)) return false;
      S.emit({ t: 'pocket', id: run.pockets[i], gone: true }); run.pockets = run.pockets.filter((_, k) => k !== i);
    }
    run.pockets = run.pockets.concat(id); S.emit({ t: 'pocket', id, got: true });
    return true;
  }
  /* the one way anything gets into your bag: from the desk and from Eddie */
  function get(S, kind, id, o) {
    const out = o ? o.out : undefined;
    if (kind === 'trinket' || kind === 'trophy') return gain(S, id, o);
    if (kind === 'contraband') return pocket(S, id, out);
    if (kind === 'mark') return addMark(S, id, out);
    return false;
  }
  /* o: { out } what goes for it, { tape } the one of yours it is taped to (canTapeNew). Both are one step */
  function take(run, id, o) {
    const q = phase(run) === 'desk' ? lot(run) : null; if (!q) return [];
    if (q.kind === 'key') { if (id === 'mend') return descend(run); if (id === undefined || id === null) { run.desk = []; run.over = 'victory'; } return []; }
    if (q.kind !== 'pick') { if (id === undefined || id === null) run.desk = run.desk.slice(1); return []; }      // booked long ago, only shown. A second tap on a card that is gone must not clear the next thing
    if (!q.ids.includes(id)) return [];
    const S = R.step(run); if (!get(S, q.of, id, o)) return [];
    if (q.why === 'kit') run.mem.packed = id; run.desk = run.desk.slice(1);
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  /* leave it all there, for a little candy */
  function pass(run) {
    const q = phase(run) === 'desk' ? lot(run) : null; if (!q) return [];
    run.desk = run.desk.slice(1); if (q.kind !== 'pick') return [];
    const S = R.step(run); S.candy(T().pay.pass, 'pass'); return S.close();
  }

  /* ============================================================ the end of a fight */
  /* What a room pays, whether it was fought for or Mom got you out of it. Money is steady: it hardly depends on how it went. */
  function wages(run, S, node, early) {
    const K = T(), P = K.pay, boss = node.kind === 'boss', solo = node.kind === 'detention', luck = R.luck(run, 'pay', run.period, node.id), why = node.kind;
    const broke = run.mem.broke, pay = (n, src) => { if (n > 0 && !broke) S.pay(n, src); }; run.mem.broke = 0;
    pay(boss ? P.boss : solo ? P.detention : P.class, why);
    if (node.pay === 'candy') pay(P.extra, 'extra');
    if (early) pay(early, 'early');
    const put = (of, ids) => { if (ids.length) run.desk.push({ kind: 'pick', of, ids, pass: P.pass, why }); };
    const lean = run.dry > 1 ? 1 : K.lean;      // nobody goes through half a day of picks where nothing goes with anything
    if (node.pay === 'trinket') put('trinket', draw(run, luck, K.picks.trinket, solo ? { weights: K.better[Math.min(run.period, K.better.length) - 1], lean } : { rarity: 'common', lean }));
    if (node.pay === 'mark') put('mark', drawMarks(run, luck, K.picks.mark));
    if (node.pay === 'contraband') put('contraband', drawContraband(run, luck, K.picks.contraband));
    if (node.pay === 'trophy' && node.foe !== 'principal') put('trophy', drawTrophies(run, luck, node.foe, lean));
    if (node.shard) { run.shards = run.shards.concat(run.period); run.desk.push({ kind: 'shard', n: run.shards.length, why }); S.emit({ t: 'shard', n: run.shards.length }); }
    const found = run.desk.filter((q) => q.kind === 'pick').pop(); if (found && (node.pay === 'trinket' || node.pay === 'trophy') && run.trinkets.length > 1) run.dry = found.ids.some((id) => R.fits(run, id).score > 1) ? 0 : run.dry + 1;
  }
  /* a small paper bag with all of it, on top of everything else */
  const bag = (run, had, why) => { if (run.candy > had) run.desk.unshift({ kind: 'candy', n: run.candy - had, why }); };
  const last = (run) => run.way[run.way.length - 1] || null;
  /* a stop is behind you: what it was, what it cost, what is left */
  const over = (run, end) => { const q = last(run); if (q && !q.end) { q.end = end; q.lost = Math.max(0, run.stats.heartsLost - (run.mark || 0)); q.hearts = run.hearts; } };
  function finishPage(run) {
    const D = run.duel, st = run.stats, node = R.here(run);
    if (D && D.finished) return run.last;
    if (!D || !D.over || !node) return null;
    D.finished = true; run.door = false;
    st.turns += D.turn; if (last(run)) last(run).lost = Math.max(0, st.heartsLost - (run.mark || 0));
    if (D.did) run.did = D.did;
    const out = { won: D.over === 'win', events: [], feats: [], rewards: [], next: 'over' };
    if (D.over === 'loss') {
      run.hearts = Math.max(0, run.hearts); over(run, 'lost');
      run.over = run.summer ? 'summer' : run.deep ? 'victory' : 'over';      // whoever has beaten the principal has won the day, whatever happens downstairs
      run.death = { src: D.lostTo || 'line', period: run.period, row: node.row, kind: node.kind, subject: node.foe, boss: node.kind === 'boss', page: D.page };
      out.feats = checkFeats(run);
      return (run.last = out);
    }
    const S = R.step(run), boss = node.kind === 'boss', clean = !(D.mem.bitten || 0);
    S.rewards = out.rewards;
    st.pages++; if (node.kind === 'detention') st.detentions++; st.cleanRow = clean ? st.cleanRow + 1 : 0;
    st.overkill = Math.max(st.overkill, D.excess / D.foe.hpMax);
    if (run.hearts === 1) st.wonAtOne++;
    if (!st.fastest || D.turn < st.fastest) st.fastest = D.turn;
    (run.heard = run.heard || []).push(Math.min(2, D.dealt / D.foe.hpMax * mods(run).hp) / D.turn);
    const had = run.candy;
    if (boss) unlock(run, S, node.foe);      // before anything is laid on the desk: his thing lies there already
    wages(run, S, node, clean ? T().pay.clean : 0); S.foe('won');
    graded(S, () => S.fire('fightWon', { clean, boss })); if (kit(run).afterWin) kit(run).afterWin(S, node);
    /* whoever has been in Detention gets to sit down afterwards */
    const sat = node.kind === 'detention' ? heal(S, Math.ceil((run.heartsMax - run.hearts) * T().hearts.detention), 'detention') : 0;
    if (sat) run.desk.unshift({ kind: 'hearts', n: sat, why: 'detention' });
    if (!boss) bag(run, had, node.kind);
    if (boss) bossDown(run, S, node, had); else over(run, 'won');
    out.events = S.close(); out.flawless = boss && last(run) ? !last(run).lost : false;
    out.feats = checkFeats(run); out.next = phase(run);
    return (run.last = out);
  }
  /* whatever goes up or down a grade while fn runs is told, whoever did it (Red Pen) */
  function graded(S, fn) { const run = S.run, was = run.trinkets.map((id) => [id, grade(run, id)]); fn(); was.forEach(([id, g]) => { const now = grade(run, id); if (copies(run, id) && now !== g) S.emit({ t: 'trinket', id, got: now > g ? 'better' : 'worse', grade: now }); }); }
  function bossDown(run, S, node, had) {
    const K = T(), st = run.stats, p = run.period;
    st.bosses++; if (run.trinkets.every(neck)) st.bossBare++;
    if (last(run) && !last(run).lost) st.flawless++;
    run.beaten = run.beaten.concat(node.foe);
    graded(S, () => S.fire('bossWon'));
    if (run.deep) return below(run, S, node, had);
    /* half a key falls out of him, and it is yours, whatever you carry. Before the last bell rings it lies on the desk once (take): there it can be mended */
    if (p === K.periods) { over(run, 'won'); run.passed = true; keyed(run, S); run.desk = [{ kind: 'key', why: 'boss' }]; return; }
    const got = heal(S, Math.ceil((run.heartsMax - run.hearts) * (run.first ? K.hearts.gentle : K.hearts.boss)), 'boss'), picks = run.desk.filter((q) => q.kind === 'pick'), rest = run.desk.filter((q) => q.kind !== 'pick');
    run.desk = rest; bag(run, had, 'boss');
    if (got) rest.push({ kind: 'hearts', n: got, why: 'boss' });
    const box = kit(run).bossDown && kit(run).bossDown(S, R.luck(run, 'box', p)); if (box) rest.push(box);      // before the tape: nobody tapes something that has just become something else
    if (K.tapeFrom.includes(p)) { gainTape(S, 1, 'boss'); rest.push({ kind: 'tape', n: 1, why: 'boss' }); }
    if (run.gum) { run.gum = 0; S.emit({ t: 'gum', n: 0 }); }
    run.desk = rest.concat(picks); over(run, 'won');
    newPeriod(run, S);
  }
  const keyed = (run, S) => { if (run.trinkets.some(neck)) return; run.trinkets = run.trinkets.concat('brokenKey'); run.grades.brokenKey = 0; run.tv++; if (S) S.emit({ t: 'trinket', id: 'brokenKey', got: 'new', grade: 0 }); };
  /* ---------- the basement ---------- */
  /* All the pieces, the half that he had, and tape for every place where it is broken */
  const canMend = (run) => { const q = lot(run), K = T(); return phase(run) === 'desk' && !!q && q.kind === 'key' && copies(run, 'brokenKey') > 0 && run.shards.length >= K.key.from.length && run.tape >= K.key.tape && K.deep.foes.length > 0; };
  /* What lies on the sheet when it is put together on the principal's desk (UI.mend), after every win over him and however little of it somebody has: {have: [is the piece of each floor there], from: [those floors], tape, need, all: it can be mended}.
     null: there is no sheet. Homework is the same for everybody, and nobody finds anything in it */
  const keySheet = (run) => { const q = lot(run), K = T().key; if (phase(run) !== 'desk' || !q || q.kind !== 'key' || run.daily || !copies(run, 'brokenKey') || !T().deep.foes.length) return null; return { have: K.from.map((p) => (run.shards || []).includes(p)), from: K.from, tape: Math.min(run.tape, K.tape), need: K.tape, all: canMend(run) }; };
  /* How much of it there is so far, for the bag: {at: [where the piece of each floor is that has one: 'mine', 'here' on this floor and one can still get to them, 'later' further up, 'gone'], from: [those floors], n, all, head: his half}. null: nobody is looking for pieces on a day like this, or it is whole already */
  const keyBits = (run) => { 
    const from = T().key.from, sh = run.shards || [], n = from.filter((p) => sh.includes(p)).length; if (!(run.pieces || n) || run.summer || run.deep || copies(run, 'skeletonKey')) return null;
    const now = R.here(run), all = run.map ? run.map.rows.flat() : []; let up = now ? all.filter((q) => now.to.includes(q.id)) : run.map ? run.map.rows[0] : [], here = !!now && !!now.shard && /page|duel|finish/.test(phase(run));
    while (up.length && !here) { here = up.some((q) => q.shard); const to = up.flatMap((q) => q.to); up = all.filter((q) => to.includes(q.id)); }
    return { at: from.map((p) => (sh.includes(p) ? 'mine' : p > run.period ? 'later' : p === run.period && here ? 'here' : 'gone')), from, n, all: from.length, head: copies(run, 'brokenKey') > 0 };
  };
  /* The key is whole and the door is open. It is a period like any other, with a floor plan of its own (map.js), only that nobody has to win it: the day is won already */
  function descend(run) {
    if (!canMend(run)) return [];
    const S = R.step(run), K = T(); gainTape(S, -K.key.tape, 'key'); swapIn(run, 'brokenKey', 'skeletonKey', grade(run, 'brokenKey')); run.shards = []; S.emit({ t: 'trinket', id: 'skeletonKey', got: 'new', grade: grade(run, 'skeletonKey') });
    run.deep = true; run.opened = false; run.desk = []; const got = heal(S, Math.ceil((run.heartsMax - run.hearts) * (run.first ? K.hearts.gentle : K.hearts.boss)), 'boss'); if (got) run.desk.push({ kind: 'hearts', n: got, why: 'boss' });
    run.usedPeriod = {}; run.flawless = true; run.excuses = 0; R.unfold(run); S.fire('periodStart');
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  /* The door to all that is still on the ground floor, and somebody stands in front of it. As long as he does (guarded) nobody knows what is below, and the map says so. When he is beaten and his desk is cleared you stand there with the key (atDoor),
     and the door opens in a film of its own (src/cine/door.js). It is open when the film is over and not before, so whoever is called away in the middle sees it again, and nobody sees it twice */
  const first = (run) => run.map.rows[0][0].id, guarded = (run) => !!run.deep && !run.opened && (run.at === null || (run.at === first(run) && (run.door || !!(run.duel && !run.duel.finished))));
  const atDoor = (run) => !!run.deep && !run.opened && run.at === first(run) && phase(run) === 'map';
  function openDoor(run) { if (!atDoor(run)) return false; run.opened = true; return true; }
  /* one of them down there is beaten. Eddie leaves his hat: everything you carry gets a grade better. The hat is all he leaves: nobody down there gives you hearts back. After the last one there is nothing left to clean */
  function below(run, S, node, had) {
    over(run, 'won');
    if (node.to.length) {
      const up = run.trinkets.filter((id) => grade(run, id) < 3); run.desk = []; bag(run, had, 'boss');
      graded(S, () => up.forEach((id) => setGrade(run, id, grade(run, id) + 1))); run.desk.push({ kind: 'hat', ids: up, why: 'boss' }); return;
    }
    run.desk = []; run.cleaned = true; run.over = 'victory';
  }
  /* Whoever has beaten Corrupted Eddie wears his hat from then on, in the basement and in what comes after it. Not before it is taken off the desk. Nothing new is kept for it: who is beaten is known.
     A day that has been put together below him (tools/testdrive) knows nobody down there: whoever is past his room has met him */
  function hatted(run) {
    if (!run || (run.desk || []).some((q) => q.kind === 'hat')) return false; if ((run.beaten || []).includes('eddie')) return true; if (!run.deep || !run.map || run.over) return false;
    const L = run.map.rows.map((q) => q[0]), n = L.findIndex((q) => q.foe === 'eddie'), i = L.findIndex((q) => q.id === run.at); return n >= 0 && (i > n || (i === n && !run.door && (!run.duel || !!run.duel.finished)));
  }
  /* Word gets around. Whoever hits hard on one floor meets tougher people on the next, and whoever had a hard time finds it a little easier: half as much as it would take to make their pages last as long as pages should
     (T.talk.turns a fight). So a strong bag stays strong, and nobody falls over from one blow or has to be scratched to death. It only changes when the bell rings: what the map says is what you get */
  function word(run) {
    const K = T().talk, L = run.heard || []; run.heard = []; if (!L.length) return; let sum = 0; for (const x of L) sum += Math.log(Math.max(0.005, x) * K.turns); run.talk = Math.round(100 * U.clamp((run.talk || 1) * Math.exp(K.pull * sum / L.length), K.min, K.max)) / 100;
  }
  /* the bell between two periods: a new floor plan, everything that counts by the period starts again */
  function newPeriod(run, S) {
    word(run); run.period++; run.usedPeriod = {}; run.flawless = true; run.excuses = kit(run).excuses || 0;
    R.unfold(run); S.fire('periodStart');
  }
  /* A note from Mom: walk past a Class or Detention and still get paid */
  const canExcuse = (run) => phase(run) === 'page' && run.excuses > 0 && ['class', 'detention'].includes(R.here(run).kind);
  function excuse(run) {
    if (!canExcuse(run)) return [];
    const S = R.step(run), node = R.here(run);
    run.excuses--; run.mem.excused = (run.mem.excused || 0) + 1; run.door = false; S.emit({ t: 'excused', id: node.id, foe: node.foe, left: run.excuses });
    const had = run.candy; wages(run, S, node, 0); bag(run, had, node.kind); over(run, 'out');
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  /* The last bell has rung and you are staying. Not on a stretcher, though: whoever has been carried out of the basement goes home */
  const canStay = (run) => run.over === 'victory' && !run.death;
  function enterSummer(run) {
    if (!canStay(run)) return false;
    keyed(run); run.deep = run.opened = false; run.over = null; run.summer = true; run.duel = null; run.period = T().periods + 1; run.usedPeriod = {}; run.excuses = kit(run).excuses || 0;
    run.desk = [{ kind: 'pick', of: 'trophy', ids: drawTrophies(run, R.luck(run, 'july'), null), pass: T().pay.pass, why: 'summer' }];
    R.unfold(run);
    return true;
  }
  function phase(run) {
    if (run.over) return run.over === 'victory' ? 'victory' : 'over';
    if (run.duel && !run.duel.finished) return run.duel.over ? 'finish' : 'duel';
    if (run.event) return 'event';
    if (run.desk.length) return 'desk';
    if (run.stall.open) return 'stall';
    if (run.study) return 'study';
    return run.door ? 'page' : 'map';
  }

  /* ============================================================ Eddie */
  /* What he asks for something. The Student ID and the Coupon Book work on everything in the coat, not on the back room; he never sells anything for
     less than he would give you for it. */
  function ask(run, kind, id) {
    let p = T().price[kind === 'trinket' ? R.TRINKETS[id].rarity : kind === 'mark' ? 'mark_' + R.MARKS[id].rarity : kind] + mods(run).price; const back = kind === 'trinket' ? Math.floor(worthOf(id, 0) * T().sell) : 1;
    if (count(run, 'studentId')) p = Math.max(Math.ceil(p / 2), p - val(run, 'studentId', 'off'));
    return Math.max(1, back, p);
  }
  const step = (list, i) => list[Math.min(i, list.length - 1)];
  const tired = (run) => +run.stall.up >= T().upgrades;      // Eddie has enough of it for this visit
  const upgradePrice = (run) => step(T().upgrade, run.upgrades) + mods(run).price, shakePrice = (run) => step(T().shake, run.stall.rolls);
  /* what hangs in the coat is settled by the seed, the room and how often it was shaken. Always seven hooks: 0 1 2 knickknacks, 3 4 marks,
     5 6 contraband. No tape: that is only for whoever has beaten a boss, or climbs up to it. What he has not got is null */
  function stock(run) {
    const luck = R.luck(run, 'stall', run.period, run.stall.at, run.stall.rolls), hook = (kind, id) => (id ? { kind, id, sold: false } : null);
    const things = draw(run, luck, 3), pens = drawMarks(run, luck, 2), bag = drawContraband(run, luck, 2);
    /* your bag is full: then one of the three is a second one of something in it, as long as any of that can still get better. So there is always something to buy for whoever does not want to part with anything */
    if (things.some((id) => room(run, id, 'trinket') === 'full') && !things.some((id) => room(run, id, 'trinket') === 'better')) { const mine = run.trinkets.filter((id) => !R.TRINKETS[id].signature && !R.isForbidden(id) && room(run, id, 'trinket') === 'better'); if (mine.length) things[luck.int(things.length)] = luck.pick(mine); }
    run.stall.wares = [0, 1, 2].map((i) => hook('trinket', things[i])).concat([0, 1].map((i) => hook('mark', pens[i])), [0, 1].map((i) => hook('contraband', bag[i])));
  }
  R.stall = {
    open(run) { run.stall = { open: true, at: run.at, rolls: 0, up: 0, wares: null }; run.stats.stallVisits++; stock(run); },
    view(run) {
      if (!run.stall.open) return null;
      /* the best price anything of yours would bring: with it in the other hand you may be able to pay */
      const best = Math.max(0, ...run.trinkets.map((id) => priceOf(run, id))), list = run.trinkets.filter((id) => grade(run, id) < 3);
      const wares = run.stall.wares.map((q, slot) => {
        if (!q) return null;
        const price = ask(run, q.kind, q.id), how = room(run, q.id, q.kind), swap = how === 'full' && q.kind === 'trinket', o = { slot, kind: q.kind, id: q.id, price, sold: q.sold, room: how, can: false, why: null };
        if (q.sold) return o;
        if (how === 'best') o.why = 'best'; else if (run.candy + (swap ? best : 0) < price) o.why = 'candy'; else o.can = !swap || best > 0 || run.trinkets.some((id) => canTapeNew(run, q.id, id));
        return o;
      });
      const up = upgradePrice(run), sh = shakePrice(run), seen = new Set();
      return {
        wares, upgrade: { price: up, used: tired(run), can: !tired(run) && run.candy >= up && list.length > 0, list: list.map((id) => ({ id, from: grade(run, id), to: grade(run, id) + 1, same: !changes(run, id) })) },
        shake: { price: sh, can: run.candy >= sh },
        sells: run.trinkets.filter((id) => canSell(run, id) && !seen.has(id)).map((id) => { const ids = (pairOf(run, id) || [id]).slice(); ids.forEach((q) => seen.add(q)); return { id, ids, price: priceOf(run, id) }; }),
      };
    },
    /* o: as in R.take. Taped to one of yours it costs what it costs: nothing is sold for it */
    buy(run, slot, o) {
      if (phase(run) !== 'stall') return [];
      const q = run.stall.wares[slot]; if (!q || q.sold) return [];
      const out = o && o.out, tape = q.kind === 'trinket' && o && o.tape !== undefined && o.tape !== null, how = room(run, q.id, q.kind), swap = how === 'full' && q.kind === 'trinket' && !tape, price = ask(run, q.kind, q.id);
      if (how === 'best' || (swap && !canSell(run, out)) || run.candy + (swap ? priceOf(run, out) : 0) < price) return [];
      const S = R.step(run);
      if (swap) letGo(S, out, 'sell');
      const at = S.ev.length; if (!get(S, q.kind, q.id, o)) return [];
      const got = S.ev.splice(at); S.candy(-price, 'stall'); S.ev.push(...got);          // first the money, then the thing
      run.stall.wares = run.stall.wares.map((x) => (x === q ? Object.assign({}, x, { sold: true }) : x));
      run.stats.bought++; if (last(run)) last(run).bought = (last(run).bought || 0) + 1;
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    /* so many a visit (tuning.js, upgrades), dear, and dearer every time that day */
    upgrade(run, id) {
      const p = upgradePrice(run);
      if (phase(run) !== 'stall' || tired(run) || !copies(run, id) || grade(run, id) > 2 || run.candy < p) return [];
      const S = R.step(run); S.candy(-p, 'stall'); run.stall = Object.assign({}, run.stall, { up: +run.stall.up + 1 }); run.upgrades++; run.stats.regrades++;
      setGrade(run, id, grade(run, id) + 1); S.emit({ t: 'trinket', id, got: 'better', grade: grade(run, id) });
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    shake(run) {
      const p = shakePrice(run); if (phase(run) !== 'stall' || run.candy < p) return [];
      const S = R.step(run); S.candy(-p, 'stall'); run.stall = Object.assign({}, run.stall, { rolls: run.stall.rolls + 1 }); stock(run);
      return S.close();
    },
    leave(run) { if (phase(run) !== 'stall') return []; run.stall = Object.assign({}, run.stall, { open: false, wares: null }); over(run, 'left'); return []; },
    price: (run, kind, id) => (kind === 'upgrade' ? upgradePrice(run) : kind === 'shake' ? shakePrice(run) : ask(run, kind, id)),
  };

  /* ============================================================ Study Hall: sleep, learn something, or a clean bill of health. Never two of them */
  const restHearts = (run) => { const m = mods(run), n = cure(run, run.heartsMax * (m.rest || T().hearts.rest)); return Math.min(run.heartsMax - run.hearts, n); };
  R.study = {
    view(run) {
      if (!run.study) return null;
      const n = restHearts(run), no = kit(run).rest === false;
      return {
        rest: { hearts: no ? 0 : Math.max(0, n), can: !no && n > 0, why: no ? 'itches' : n > 0 ? null : R.grudge(run) ? 'grudge' : 'full' },
        learn: run.trinkets.filter((id) => grade(run, id) < 3).map((id) => ({ id, from: grade(run, id), to: grade(run, id) + 1, same: !changes(run, id) })),
        /* go over one of your marks again: a second one just like it, in the place of a plain X */
        marks: run.marks.includes('x') ? penCase(run).filter((q) => q.id !== 'x') : [],
        /* { hearts, lost, can, why }: why is a key of R.WORDS.why */
        clean: health(run),
      };
    },
    clean(run) {
      if (phase(run) !== 'study' || !health(run).can) return [];
      const S = R.step(run); checkup(S, 'study'); run.study = null; over(run, 'healthy');
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    rest(run) {
      const v = phase(run) === 'study' ? R.study.view(run) : null; if (!v || !v.rest.can) return [];
      const S = R.step(run); heal(S, v.rest.hearts, 'study', true); run.study = null; over(run, 'slept');
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    /* {trinket: id}: up a grade. {mark: id}: one more of these */
    learn(run, what) {
      const v = phase(run) === 'study' && what ? R.study.view(run) : null; if (!v) return [];
      const S = R.step(run);
      if (what.trinket !== undefined) { if (!v.learn.some((q) => q.id === what.trinket)) return []; setGrade(run, what.trinket, grade(run, what.trinket) + 1); S.emit({ t: 'trinket', id: what.trinket, got: 'better', grade: grade(run, what.trinket) }); } else { if (!v.marks.some((q) => q.id === what.mark)) return []; addMark(S, what.mark); }
      if (last(run)) last(run).learned = what.trinket !== undefined ? what.trinket : what.mark;
      run.study = null; over(run, 'studied');
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    leave(run) { if (phase(run) === 'study') { run.study = null; over(run, 'left'); } return []; },
  };

  /* ============================================================ the report card */
  function summary(run) {
    if (R.synergies) R.synergies(run);      // so that the pairs are drawn with the right tape
    const st = run.stats, win = won(run), K = T(), total = K.fights.reduce((n, p) => n + p.length + 1, 0) + 3, done = run.way.filter((q) => q.end && q.end !== 'lost').length, f = Math.min(1, done / total);
    const letters = [[0.88, 'A'], [0.8, 'A-'], [0.72, 'B+'], [0.62, 'B'], [0.53, 'B-'], [0.44, 'C+'], [0.34, 'C'], [0.25, 'C-'], [0.16, 'D+'], [0.09, 'D'], [0.01, 'D-']];
    const letter = win ? (st.flawless >= 4 ? 'S+' : st.flawless >= 2 || run.honors >= 4 ? 'S' : 'A+') : (letters.find(([x]) => f >= x) || [0, 'F'])[1];
    const styles = R.builds(run), top = Object.keys(styles).sort((a, b) => styles[b] - styles[a])[0];
    return {
      grade: letter, won: !!win, seed: run.seed, kit: run.kit, honors: run.honors, daily: run.daily, summer: run.summer, deep: run.deep || run.cleaned, cleaned: run.cleaned,
      progress: f, pages: st.pages, period: run.period, bosses: run.beaten.slice(), death: run.death,
      bestHit: st.bestHit, linesMax: st.linesMax, chainMax: st.chainMax, longest: st.longest, heldMax: st.heldMax, damage: st.damage, turns: st.turns, goes: st.goes, holds: st.holds, bites: st.bites,
      flawless: st.flawless, hearts: run.hearts, heartsMax: run.heartsMax, heartsLost: st.heartsLost, candy: run.candy, candyEarned: st.candyEarned, candySpent: st.candySpent,
      trinkets: run.trinkets.map((id) => ({ id, grade: grade(run, id) })), taped: run.taped.map((p) => p.slice()), marks: run.marks.slice(), way: run.way.slice(),
      styles, style: styles[top] > 1 ? top : null, feats: run.feats.slice(), best: run.best || null,
    };
  }

  Object.assign(R, {
    copies, count, owned, grade, setGrade, gradesRaised, val, tag, text, current, changes, loadout, mods, pageSpec, checkFeats,
    shift, ahead, newRun, mend, withRng, draw, drawMarks, drawContraband, drawTrophies, pool, gone, phase, summary, finishPage, enterSummer, canStay, canMend, keySheet, keyBits, hatted, guarded, atDoor, openDoor, canExcuse, excuse, stopOver: over,
    pairOf, spots, used, room, canSell, priceOf, sell, canTape, canTapeNew, tapeUp, gainTape, remove, swapIn, cure, heal, ache, grow, bruises, health, checkup, addMark, dropMark, penCase, unpocket, pocketTargets, usePocket, lot, take, pass,
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

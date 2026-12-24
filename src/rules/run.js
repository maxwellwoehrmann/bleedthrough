/* BLEEDTHROUGH — the school day: what you carry, what it is worth, what a fight pays, the desk, Eddie, Study Hall, honors, stars.
   The floor plans are in map.js, the hallway in events.js, kits and contraband in kits.js, moves and styles in moves.js, every number in tuning.js.

   A run is plain JSON, version 3. R.phase(run) says what it is waiting for:
     'map'    R.ways, R.walk            'page'   R.startPage (or R.excuse, with a note from Mom)      'duel' 'finish'   duel.js, then R.finishPage
     'desk'   R.lot, R.take, R.pass     'stick'  R.stick: a sticker is in your hand (run.peel)        'stall'   R.stall      'study'   R.study
     'event'  R.event                   'victory' | 'over'
   Whatever is not allowed does nothing and gives []. Looking changes nothing: what is random is rolled when it lands on the desk or when you
   walk in. Every change of hearts, candy, tape, case, grades, moves, pockets, stickers and slots is in the events, in order.

   Luck: a fight has its own dice (run.rng), everything else is drawn with R.luck(run, what, where), which depends on nothing but the seed.
   So a dare or the homework has the same floor plans, rewards, shelves and events for everybody, whatever they do.                     */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const U = BT.util, W = R.WORDS || { put: (s) => s };
  R.fmt = U.fmt;
  R.GRADES = ['C', 'B', 'A', 'A+'];
  const T = () => R.TUNING;
  if (W.pays && W.pays.candy) W.pays.candy.n = { n: T().pay.extra };      // what the map says about a Class that pays in candy
  if (W.study && W.study.learn) W.study.learn.n = { levels: T().learn };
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
     carry lie, without a slot: your kit, contraband that is armed, and what your moves have to remember. */
  const shelves = new WeakMap();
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
    extra.push({ id: 'moves', n: 1, def: MOVED, v: {} });
    const sorted = list.slice().sort((a, c) => a.def.order - c.def.order).concat(extra);
    const hooks = {}, byId = {};
    sorted.forEach((t) => {
      byId[t.id] = t;
      for (const k in t.def) if (!PLAIN[k] && typeof t.def[k] === 'function') (hooks[k] = hooks[k] || []).push(t);
    });
    const shelf = { key, list, hooks, byId };
    shelves.set(run, shelf);
    return shelf;
  }
  /* functions on a thing that are not hooks: they are asked for by name */
  const PLAIN = { price: 1, tag: 1, text: 1, aim: 1, use: 1, ready: 1, armed: 1, start: 1, afterWin: 1, bossDown: 1, earned: 1 };
  /* what a fight has to keep in mind for your moves: the squares you have stolen since the last hit (D.mem.stolen, read by R.movesIn in duel.js),
     and how many turns in a row have scored */
  const MOVED = {
    order: 99,
    rattled(S, t, mine) { if (mine) S.D.mem.stolen = (S.D.mem.stolen || 0) + 1; return false; },      // mine: there is an X of yours, or was. A square that is gone or covered was not taken by anybody
    scored(S) { S.D.mem.stolen = 0; if (!S.sim) S.run.stats.streakMax = Math.max(S.run.stats.streakMax, S.D.streak + 1); },
  };
  /* ink comes through every so many layers. The fight, the page and the bots ask this and not the table */
  R.bleedEvery = (run) => kit(run || {}).bleedEvery || T().bleedEvery;
  /* how deep a blow soaks. Never so deep that a dry square comes straight back: that would be a Strike-Through every time */
  R.soak = (run) => Math.max(1, Math.min(T().soak || 1, R.bleedEvery(run) - 1));
  /* a square with n layers is soaked when the next blow brings an X up. That is what the page shows as a dark pool, and what every sentence means by it */
  R.soaked = (run, n) => { const every = R.bleedEvery(run), max = T().stainMax; return n > 0 && n < max && Math.floor(Math.min(max, n + R.soak(run)) / every) > Math.floor(n / every); };

  /* ============================================================ slots, tape, selling */
  const pairOf = (run, id) => run.taped.find((p) => p.includes(id)) || null;
  const used = (run) => run.trinkets.length - run.taped.length + (run.gum ? 1 : 0);
  /* the case as it lies in front of you: always as long as there are slots */
  function spots(run) {
    const out = [], done = new Set();
    run.trinkets.forEach((id) => {
      if (done.has(id)) return;
      const p = pairOf(run, id); (p || [id]).forEach((q) => done.add(q));
      out.push(Object.assign(p ? { ids: p.slice(), taped: true } : { ids: [id] }, run.box && (p || [id]).includes(run.box.id) ? { box: true, shut: !!run.box.shut } : null));
    });
    if (run.gum) out.push({ gum: true });
    while (out.length < run.slots) out.push(null);
    return out;
  }
  /* is there room for it? kind only matters for a name that two kinds of things share */
  function room(run, id, kind) {
    const k = kind || (has(R.TRINKETS, id) ? 'trinket' : has(R.CONTRABAND, id) ? 'contraband' : has(R.MOVES, id) ? 'sheet' : has(R.STICKERS, id) ? 'sticker' : id === 'tape' ? 'tape' : null);
    if (k === 'trinket' || k === 'trophy') return !has(R.TRINKETS, id) ? null : copies(run, id) ? (grade(run, id) < 3 ? 'better' : 'best') : used(run) < run.slots ? 'free' : 'full';
    if (k === 'contraband') return run.pockets.length < run.pocketMax ? 'free' : 'full';
    if (k === 'sheet') return R.levelOf(run, id) < T().moveMax ? 'better' : 'best';
    if (k === 'sticker') return freeSquares(run) > 0 ? 'free' : 'full';
    return k ? 'free' : null;
  }
  const worthOf = (id, g) => T().price[R.TRINKETS[id].rarity] + T().gradeWorth[g];
  const canSell = (run, id) => copies(run, id) > 0 && !(run.box && (pairOf(run, id) || [id]).includes(run.box.id));
  /* half of what it is worth. A taped pair goes as one */
  function priceOf(run, id) {
    if (!canSell(run, id)) return 0;
    return (pairOf(run, id) || [id]).reduce((n, q) => n + Math.max(1, Math.floor(worthOf(q, grade(run, q)) * T().sell)), 0);
  }
  function remove(run, id) {
    run.trinkets = run.trinkets.filter((q) => q !== id); run.taped = run.taped.filter((p) => !p.includes(id));
    delete run.grades[id]; run.tv++;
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
  const canTape = (run, a, b) => calm(run) && run.tape > 0 && a !== b && copies(run, a) > 0 && copies(run, b) > 0 && !pairOf(run, a) && !pairOf(run, b);
  function tapeUp(run, a, b) {
    if (!canTape(run, a, b)) return [];
    const S = R.step(run);
    run.taped = run.taped.concat([[a, b]]); run.tv++; run.stats.tapes++;
    S.emit({ t: 'trinket', id: a, got: 'taped', with: b, grade: grade(run, a) }); gainTape(S, -1, 'taped');
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  function gainTape(S, n, src) { S.run.tape += n; S.emit({ t: 'tape', delta: n, left: S.run.tape, src }); }

  /* ============================================================ hearts */
  /* what n hearts of healing are for you: a Cold halves them */
  const cure = (run, n) => Math.max(1, Math.round(n * (kit(run).heal || 1)));
  /* whole: it is exactly that much, whoever you are. Returns what really came back */
  function heal(S, n, src, whole) {
    const run = S.run, d = Math.min(run.heartsMax - run.hearts, whole ? n : cure(run, n));
    if (d > 0) { run.hearts += d; S.emit({ t: 'heart', delta: d, left: run.hearts, src }); }
    return Math.max(0, d);
  }
  /* hearts somebody takes off you outside of a fight: the last one stays */
  function ache(S, n, src) {
    const run = S.run, d = Math.min(run.hearts - 1, n);
    if (d > 0) { run.hearts -= d; run.stats.heartsLost += d; S.emit({ t: 'heart', delta: -d, left: run.hearts, src }); }
    return Math.max(0, d);
  }

  /* ============================================================ moves, pockets */
  function raiseMove(run, id, n, ev) {
    const to = Math.min(T().moveMax, R.levelOf(run, id) + n);
    if (to === R.levelOf(run, id)) return;
    run.moves = Object.assign({}, run.moves, { [id]: to }); run.tv++; run.stats.levels += 1;
    ev.push({ t: 'level', move: id, to });
  }
  function unpocket(run, id) { const i = run.pockets.indexOf(id); if (i >= 0) run.pockets = run.pockets.filter((_, k) => k !== i); }
  const live = (run) => !!run.duel && !run.duel.over;
  const same = (a, b) => ['r', 'c', 'row', 'col'].every((k) => a[k] === b[k]) && ['from', 'to'].every((k) => (!a[k] && !b[k]) || (a[k] && b[k] && a[k].r === b[k].r && a[k].c === b[k].c));
  /* every target it can have right now. [{}] = it needs none, [] = it would do nothing */
  function pocketTargets(run, id) {
    if (!has(R.CONTRABAND, id) || !run.pockets.includes(id)) return [];
    const q = R.CONTRABAND[id], ph = phase(run);
    if (q.when === 'auto' || (ph !== 'duel' && (q.when !== 'any' || ph === 'finish' || ph === 'over' || ph === 'victory'))) return [];
    return q.aim(new R.Step(run, 'preview'));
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
    /* like a gadget: if there is nothing left to write and nothing to strike with, it is their turn */
    if (fight) { S.fall(); S.checkFoe(); if (!run.duel.over) { if (run.duel.placesLeft <= 0 || !S.landings('X').length) S.rest(); else S.tell(); } }
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }

  /* ============================================================ difficulty */
  /* One new idea a level, and most of them are things you can see */
  const honor = (id, o) => { const w = (W.honors || {})[id] || {}; return Object.assign({ key: id, text: W.put(w.text || id, Object.assign({}, w.n, o.n)) }, o); };
  R.HONORS = [
    honor('pencil', { pencil: 1, n: { from: 'second' } }),
    honor('hearts', { hearts: -4, n: { n: 4 } }),
    honor('torn', { torn: 1 }),
    honor('price', { price: 2, n: { n: 2 } }),
    honor('early', { early: 1 }),
    honor('bell', { bell: -2, n: { n: 2 } }),
    honor('study', { rest: 0.2, n: { pct: 20 } }),
    honor('hp', { hp: 1.2, n: { pct: 20 } }),
  ];
  R.HONORS.forEach((h, i) => { h.id = i + 1; h.name = 'Honors ' + ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i]; });
  function mods(run) {
    const m = { hp: 1, hearts: 0, bell: 0, price: 0, bite: 0, wit: 0, cadence: 0, torn: 0, early: 0, pencil: 0, rest: 0, rough: 0 };
    R.HONORS.slice(0, run.honors || 0).forEach((h) => { for (const k in m) if (h[k]) m[k] = k === 'hp' ? m[k] * h[k] : k === 'rest' ? h[k] : m[k] + h[k]; });
    if (run.first && run.period === 1) { m.hp *= T().gentle.hp; m.bite += T().gentle.bite; }      // the first period of somebody's first day ever
    if (run.rough && run.period === 1) m.rough = 1;
    m.price += kit(run).price || 0;
    return m;
  }
  /* How many O's they write in this turn, if it is so many on average: 1.5 is one, two, one, two, and 1.34 a second one every third turn. Pencilled like all of them, so nobody is surprised */
  R.pencils = (os, turn) => Math.floor(os * turn + 0.02) - Math.floor(os * (turn - 1) + 0.02);
  /* and in words */
  R.pencilsText = (os) => { const n = Math.floor(os + 0.02), x = os - n, all = (k) => (k === 1 ? 'one O' : `${k} O's`); if (x < 0.05) return n === 1 ? 'One O a turn' : `${n} O's a turn`; const few = x <= 0.5, k = Math.round(1 / (few ? x : 1 - x)), nth = k === 2 ? 'every other turn' : `every ${k}${k === 3 ? 'rd' : 'th'} turn`, s = `${all(few ? n : n + 1)} a turn, ${nth} ${few ? n + 1 : n}`; return s[0].toUpperCase() + s.slice(1); };
  /* The numbers of a fight: of the one you are standing at, or of any room on the map. What the map says is what you get. */
  function pageSpec(run, at) {
    const n = at && at.kind ? at : at ? R.node(run, at) : R.here(run), K = T(), m = mods(run);
    if (!n || !n.foe) return null;
    const boss = n.kind === 'boss', solo = n.kind === 'detention', p = Math.min(run.period, K.periods), row = K.fights[Math.min(p, K.fights.length) - 1];
    const s = Object.assign({}, boss ? K.bosses[run.period > K.periods ? K.bosses.length - 2 : p - 1] : row[Math.min(n.row, row.length - 1)]);
    if (solo) { const d = K.detention; s.hp *= d.hp; s.bite += d.bite; s.wit += d.wit; s.bell += d.bell; s.os += d.os || 0; }
    if (run.period > K.periods) {
      const k = run.period - K.periods - 1, u = K.summer;
      s.hp *= u.hp * R.power(u.growth, k) * R.power(u.accel, k * (k - 1) / 2);
      s.bite += 1 + Math.floor(k / u.biteEvery); s.os += Math.floor((k + 1) / u.osEvery); s.bell = Math.max(u.bellMin, s.bell - Math.floor(k / u.bellEvery));
    }
    if (m.rough && n.kind === 'class' && n.row < K.rough.fights) s.hp *= K.rough.hp;
    const who = R.person(n.foe);
    s.hp = Math.min(K.damageCap, Math.round(s.hp * m.hp * (who && who.twist.gravity ? K.gravityHp : 1)));
    s.bite = Math.max(1, s.bite + m.bite); s.wit = Math.min(1, s.wit + m.wit); s.bell = Math.max(5, s.bell + m.bell);
    /* the second pencil: two O's, for a smaller bite */
    if (m.pencil && s.os < 2 && (run.period > 1 || n.row > 0)) { s.os = 2; s.bite = Math.max(1, s.bite - 1); }
    s.boss = boss; s.solo = solo; s.torn = !!m.torn; s.usual = Math.max(1, Math.round(run.heartsMax * K.usual[n.kind][Math.min(run.period, K.usual[n.kind].length) - 1]));
    s.guest = m.early && n.kind === 'class' && who && who.special ? n.foe : null;      // Honors V: once a fight, the boss's own special
    return s;
  }

  /* ============================================================ gold stars */
  /* Written by meta (src/ui/school.js), kept here because the rules hand them out.
     test(run)     earned today? Asked after every fight, every deal and at the end of the day
     life(meta)    earned over many days: the save knows, not the run. UI.meta asks these; test never does
     at(run)       [how far today got, how far it has to be]: what the report card says about the one you nearly had
     Names and sentences are R.WORDS.feats, where there is one. An id keeps its meaning for ever: whoever has it keeps it */
  const won = (run) => run.over === 'victory' || run.summer, S = (run) => run.stats, way = (run) => run.way || [], most = (o) => Math.max(0, ...Object.values(o || {}));
  const jail = (run, p) => way(run).filter((q) => q.kind === 'detention' && q.end === 'won' && (!p || q.period === p)).length;
  R.FEATS = {
    kindergarten: { name: 'Older Than Five', text: 'Beat Timmy. He would like you to know he let you.', life: (m) => !!((m.past || {}).timmy || {}).won },
    firstPage: { name: 'Present', text: 'Win a fight.', test: (run) => S(run).pages >= 1 },
    firstBoss: { name: 'Teacher Has Left the Building', text: 'Beat a boss.', test: (run) => S(run).bosses >= 1 },
    graduate: { name: 'Last Bell', text: 'Beat Principal Payne.', test: won },
    expelled: { name: 'Expelled', text: 'Run out of hearts. It happens to the best of us.', test: (run) => run.over === 'over' },
    combo2: { name: 'Two Birds', text: 'Score two lines with one hit.', test: (run) => S(run).maxCombo >= 2, at: (run) => [S(run).maxCombo, 2] },
    combo4: { name: 'Four Birds, One Pencil', text: 'Score four lines with one hit.', test: (run) => S(run).maxCombo >= 4, at: (run) => [S(run).maxCombo, 4] },
    chain4: { name: 'It Keeps Going', text: 'A Strike-Through of 4.', test: (run) => S(run).longestChain >= 4, at: (run) => [S(run).longestChain, 4] },
    chain10: { name: 'It Will Not Stop Going', text: 'A Strike-Through of 10.', test: (run) => S(run).longestChain >= 10, at: (run) => [S(run).longestChain, 10] },
    longLine: { name: 'Coloring Outside the Lines', text: 'Score a line of 6 or more.', test: (run) => S(run).longestLine >= 6, at: (run) => [S(run).longestLine, 6] },
    soaked: { name: 'Soaked Through', text: 'Soak one square as deep as it goes.', test: (run) => S(run).maxStain >= 9, at: (run) => [S(run).maxStain, 9] },
    rattler: { name: 'In Their Head', text: 'Steal five squares from the same person in one fight.', test: (run) => S(run).rattlesPage >= 5, at: (run) => [S(run).rattlesPage, 5] },
    streak: { name: 'And Again. And Again.', text: 'Hit them five turns in a row.', test: (run) => S(run).streakMax >= 5, at: (run) => [S(run).streakMax || 0, 5] },
    quickie: { name: 'Pop Quiz', text: 'Win a fight on your first turn.', test: (run) => S(run).fastest === 1 },
    crumbs: { name: 'Barely', text: 'Win a fight with 1 heart left.', test: (run) => S(run).wonAtOne >= 1 },
    spotless: { name: 'Spotless', text: 'Beat a boss without losing a heart.', test: (run) => S(run).flawless >= 1 },
    hoarder: { name: 'Dentist on Speed Dial', text: 'Hold 30 candy at once.', test: (run) => S(run).candyMax >= 30, at: (run) => [S(run).candyMax, 30] },
    taped: { name: 'Unlicensed Repair', text: 'Tape two knickknacks together.', test: (run) => S(run).tapes >= 1 || (run.taped || []).length > 0 },
    collector: { name: 'Overpacked', text: 'Carry seven knickknacks at once.', test: (run) => run.trinkets.length >= 7, at: (run) => [run.trinkets.length, 7] },
    soldAll: { name: 'Everything Must Go', text: 'Beat a boss with an empty case.', test: (run) => S(run).bossBare >= 1 },
    aplus: { name: 'Straight A-Plus', text: 'Raise a knickknack to A+.', test: (run) => run.trinkets.some((id) => grade(run, id) >= 3), at: (run) => [Math.max(0, ...run.trinkets.map((id) => grade(run, id))), 3] },
    level9: { name: "Teacher's Nightmare", text: 'Get a move to level 9.', test: (run) => most(run.moves) >= 9, at: (run) => [most(run.moves), 9] },
    pockets: { name: 'Empty Your Pockets', text: 'Use two pieces of contraband in one fight.', test: (run) => S(run).pocketsFight >= 2 },
    bothWays: { name: 'Back So Soon', text: 'Two Detentions in one period, and win both.', test: (run) => way(run).some((q) => jail(run, q.period) >= 2) },
    detention3: { name: 'Repeat Offender', text: 'Win three Detentions in one day.', test: (run) => jail(run) >= 3, at: (run) => [jail(run), 3] },
    goody: { name: 'Good Influence', text: 'Win the day without a single Detention.', test: (run) => won(run) && way(run).length > 0 && !way(run).some((q) => q.kind === 'detention') },
    noStall: { name: 'Iron Bladder', text: 'Win the day without visiting Eddie.', test: (run) => won(run) && !S(run).stallVisits },
    hamster: { name: 'Do Not Tell the Class', text: 'Beat Mr. Nibbles.', test: (run) => way(run).some((q) => q.foe === 'nibbles' && q.end === 'won') },
    breakfast: { name: 'The Breakfast Club', text: 'Beat all eight of Detention. Not on the same day.', life: (m) => ['brick', 'twins', 'gwen', 'grout', 'kyle', 'nibbles', 'percy', 'moe'].every((id) => ((m.past || {})[id] || {}).won) },
    classPhoto: { name: 'Class Photo', text: 'Beat all fifteen classmates, one way or the other.', life: (m) => Object.keys(R.SUBJECTS).every((id) => R.SUBJECTS[id].solo || id === 'principal' || ((m.past || {})[id] || {}).won) },
    pajamas: { name: 'Pajama Day', text: 'Win the day with nothing.', test: (run) => won(run) && run.kit === 'nothing' },
    honors8: { name: 'Valedictorian', text: 'Win the day on Honors VIII.', test: (run) => won(run) && run.honors >= 8 },
    summer3: { name: 'Endless Summer', text: 'Survive three periods of Summer School.', test: (run) => run.period >= R.TUNING.periods + 4 },
  };
  Object.keys(R.FEATS).forEach((id) => { const f = R.FEATS[id], w = R.WORDS && R.WORDS.feats && R.WORDS.feats[id]; f.id = id; if (!f.test) f.test = () => false; if (w) { f.name = w[0]; f.text = R.WORDS.put(w[1], { n: 30 }); } });
  function checkFeats(run) {
    const fresh = Object.keys(R.FEATS).filter((id) => !run.feats.includes(id) && R.FEATS[id].test(run));
    run.feats.push(...fresh);
    return fresh;
  }

  /* ============================================================ a new day */
  const STATS = {
    pages: 0, bosses: 0, detentions: 0, turns: 0, lines: 0, damage: 0, firstHit: 0, bestHit: 0, longestChain: 0, maxCombo: 0, longestLine: 0, maxStain: 0, rattles: 0, rattlesPage: 0,
    streakMax: 0, hits: 0, heartsLost: 0, candyEarned: 0, candySpent: 0, candyMax: 0, flawless: 0, crumples: 0, overkill: 0, fastest: 0, wonAtOne: 0, bossBare: 0, stops: 0, stallVisits: 0, bought: 0, sold: 0,
    melts: 0, regrades: 0, levels: 0, tapes: 0, gadgets: 0, pockets: 0, pocketsFight: 0, events: 0, xLost: 0, bled: 0,
  };
  function newRun(o) {
    o = o || {};
    const seed = (typeof o.seed === 'string' ? U.hash(o.seed) : o.seed === undefined ? 1 : o.seed) >>> 0, K = T();
    /* homework is the same for everybody: a kit of the day, no honors, nothing from yesterday */
    if (o.daily) { const all = Object.keys(R.KITS); o = { daily: o.daily, practice: o.practice, kit: all[U.rng(U.hash(seed + '/homework')).int(all.length)] }; }
    const id = has(R.KITS, o.kit) ? o.kit : 'backpack', k = R.KITS[id];
    const run = {
      v: 3, seed, rng: U.hash('day' + seed), voice: U.hash('voice' + seed), kit: id, honors: U.clamp(o.honors | 0, 0, R.HONORS.length), daily: o.daily || null, practice: !!o.practice, dare: o.dare || null, first: !!o.first, rough: !!o.rough,
      hearts: 0, heartsMax: 0, candy: 0, tape: k.tape || 0,
      period: 1, map: null, at: null, trail: [], way: [], door: false,
      trinkets: [], grades: {}, taped: [], slots: k.slots || K.slots, gum: 0, tv: 1,
      moves: { straight: 1, slant: 1, long: 1, double: 1, strike: 1, steal: 1 },
      stickers: [], peel: null, pockets: [], pocketMax: k.pockets || K.pockets,
      met: [], beaten: [], shown: [], events: [], dealt: [],
      desk: [], stall: { open: false, at: null, rolls: 0, up: false, wares: null }, study: null, event: null, upgrades: 0, tapeSold: false, excuses: k.excuses || 0, box: null,
      mark: 0, buried: null, capsule: null, lost: o.lost && has(R.TRINKETS, o.lost.id) ? { id: o.lost.id, grade: 0 } : null,
      exit: null, carry: [], taps: 0, mem: {}, said: {}, usedPeriod: {}, flawless: true,
      dry: 0, over: null, summer: false, death: null, feats: [], duel: null, last: null, stats: Object.assign({}, STATS),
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
    if (!save || typeof save !== 'object' || save.v !== 3) return null;
    try {
      const run = JSON.parse(JSON.stringify(save)), plain = newRun({ seed: run.seed, kit: run.kit, honors: run.honors, daily: run.daily });
      for (const key in plain) if (run[key] === undefined || (run[key] === null && plain[key] !== null && !['map', 'duel'].includes(key))) run[key] = plain[key];
      if (!Array.isArray(run.dealt)) run.dealt = [];
      /* the grade of something that is not there any more, and a line that runs nowhere */
      Object.keys(run.grades).forEach((id) => { if (!run.trinkets.includes(id)) delete run.grades[id]; });
      const x = run.exit; if (x && !(['h', 'v', 'd', 'a'].includes(x.dir) && (x.way === 1 || x.way === -1) && Number.isFinite(x.r) && Number.isFinite(x.c))) run.exit = null;
      run.taped = run.taped.filter((p) => p.length === 2 && p.every((id) => run.trinkets.includes(id))); if (run.box && !run.trinkets.includes(run.box.id)) run.box = null;
      for (const key in plain.stats) if (typeof run.stats[key] !== 'number') run.stats[key] = 0;
      for (const key in plain.moves) if (typeof run.moves[key] !== 'number') run.moves[key] = 1;
      for (const key in plain.stall) if (run.stall[key] === undefined) run.stall[key] = plain.stall[key];
      if (!run.trinkets.every((id) => has(R.TRINKETS, id)) || !run.pockets.every((id) => has(R.CONTRABAND, id)) || !run.stickers.every((q) => has(R.STICKERS, q.id))) return null;
      /* the floor plan has gone missing: it is drawn again, and you stand where you stood */
      if (!run.map || run.map.period !== run.period) {
        const at = run.at, trail = run.trail; R.unfold(run);
        if (at && R.node(run, at)) { run.at = at; run.trail = trail; run.way.filter((q) => q.period === run.period && q.foe).forEach((q) => { const n = R.node(run, q.id); if (n && n.foe) n.foe = q.foe; }); } else { run.door = false; run.study = run.event = null; run.stall.open = false; }
      }
      phase(run); return run;
    } catch (e) { return null; }
  }
  /* One shared generator, loaded from and saved to the run. */
  const dice = U.rng(1);
  function withRng(run, fn) { dice.state = run.rng; const out = fn(dice); run.rng = dice.state; return out; }

  /* ============================================================ what can be found */
  const gone = (id) => T().retired.includes(id);
  const pool = (rarity) => Object.keys(R.TRINKETS).filter((id) => R.TRINKETS[id].rarity === rarity && !R.TRINKETS[id].signature && !gone(id));
  const trophies = () => Object.keys(R.TRINKETS).filter((id) => (R.TRINKETS[id].signature || R.TRINKETS[id].rarity === 'mythical') && !gone(id) && id !== 'skeletonKey');
  /* n different knickknacks. o: rarity (all of one kind), weights ([common, uncommon, rare, mythical]), lean (chance that the last one goes with what
     you carry), not (one that is not among them), of ('kit': things that already do something on the first page). Nothing you have at A+ already.
     All the dice are thrown first, always the same number of them, and what you carry only decides what is passed over: so two people with the same
     day stand in front of the same three things, as long as neither has one of them at A+. */
  function draw(run, luck, n, o) {
    o = o || {}; const out = [], K = T(), w = o.weights || K.weights[Math.min(run.period, K.weights.length) - 1], sum = w.reduce((a, b) => a + b, 0);
    if (o.of === 'kit') { if (R.LOCKER) return luck.shuffle(Object.keys(R.LOCKER)).map((k) => luck.pick(R.LOCKER[k])).filter((id) => !gone(id)).slice(0, n); o = { rarity: 'uncommon' }; }
    const piles = {}; K.rarity.forEach((k) => { piles[k] = luck.shuffle(pool(k)); });
    const kinds = Array.from({ length: n }, () => { let x = luck() * sum; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return K.rarity[i]; } return K.rarity[w.length - 1]; }), lean = luck() < (o.lean || 0);
    const fine = (id) => !out.includes(id) && id !== o.not && !(copies(run, id) && grade(run, id) > 2) && !(run.box && run.box.id === id);
    kinds.forEach((k, i) => {
      const all = o.rarity ? [o.rarity] : [k].concat(K.rarity.slice().reverse()), list = all.map((q) => piles[q].filter(fine)).find((l) => l.length); if (!list) return;
      out.push((lean && i === n - 1 && list.find((id) => R.fits(run, id).score > 1)) || list[0]);
    });
    return out;
  }
  /* his own, and two others that nobody will get from the bosses who are still waiting */
  function drawTrophies(run, luck, boss, lean) {
    const waiting = R.bossOrder(run).slice(0, T().periods - 1).map((id) => R.SUBJECTS[id].signature), own = (R.SUBJECTS[boss] || {}).signature, all = luck.shuffle(trophies()); lean = luck() < (lean || 0);
    const fine = (id) => !gone(id) && !(copies(run, id) && grade(run, id) > 2), rest = all.filter((id) => id !== own && !waiting.includes(id) && fine(id)), out = own && fine(own) ? [own] : [];
    while (out.length < T().picks.trophy && rest.length) { const last = out.length === T().picks.trophy - 1, id = (lean && last && rest.find((q) => R.fits(run, q).score > 1)) || rest[0]; out.push(id); rest.splice(rest.indexOf(id), 1); }
    return out;
  }
  const drawSheets = (run, luck, n) => luck.shuffle(Object.keys(R.MOVES)).filter((id) => R.levelOf(run, id) < T().moveMax).slice(0, n);
  const drawStickers = (run, luck, n) => { const on = (id) => run.stickers.filter((q) => q.id === id).length; return luck.shuffle(Object.keys(R.STICKERS)).sort((a, b) => on(a) - on(b)).slice(0, n); };
  const drawContraband = (run, luck, n) => luck.shuffle(Object.keys(R.CONTRABAND)).slice(0, n);
  /* something rare that is not already here */
  R.shoebox = (run, luck) => luck.pick(pool('rare').filter((id) => !run.trinkets.includes(id)));

  /* ============================================================ the desk */
  const lot = (run) => run.desk[0] || null;
  /* A knickknack comes to you. False if there is no room and nothing goes for it */
  function gain(S, id, out) {
    const run = S.run, how = room(run, id, 'trinket');
    if (how === 'better') { setGrade(run, id, grade(run, id) + 1); run.stats.melts++; S.emit({ t: 'trinket', id, got: 'better', grade: grade(run, id), melt: true }); return true; }
    if (how === 'best') { S.candy(Math.max(1, Math.floor(worthOf(id, 0) * T().sell)), 'best'); return true; }
    /* what comes for something else lies down in its place */
    let at = run.trinkets.length;
    if (how === 'full') { if (!canSell(run, out)) return false; const pair = pairOf(run, out) || [out]; at = run.trinkets.findIndex((q) => pair.includes(q)); letGo(S, out, 'sell'); }
    run.trinkets = run.trinkets.slice(0, at).concat(id, run.trinkets.slice(at)); run.grades[id] = 0; run.tv++;
    S.emit({ t: 'trinket', id, got: 'new', grade: 0 });
    return true;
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
  function get(S, kind, id, out) {
    const run = S.run;
    if (kind === 'trinket' || kind === 'trophy') return gain(S, id, out);
    if (kind === 'contraband') return pocket(S, id, out);
    if (kind === 'sheet') { if (R.levelOf(run, id) >= T().moveMax) return false; raiseMove(run, id, 1, S.ev); return true; }
    if (kind === 'sticker') { if (freeSquares(run) < 1) return false; run.peel = id; return true; }
    if (kind === 'tape') { gainTape(S, 1, 'stall'); return true; }
    return false;
  }
  function take(run, id, o) {
    const q = phase(run) === 'desk' ? lot(run) : null; if (!q) return [];
    if (q.kind !== 'pick') { if (id === undefined || id === null) run.desk = run.desk.slice(1); return []; }      // booked long ago, only shown. A second tap on a card that is gone must not clear the next thing
    if (!q.ids.includes(id)) return [];
    const S = R.step(run); if (!get(S, q.of, id, o && o.out)) return [];
    run.desk = run.desk.slice(1);
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  /* leave it all there, for a little candy */
  function pass(run) {
    const q = phase(run) === 'desk' ? lot(run) : null; if (!q) return [];
    run.desk = run.desk.slice(1); if (q.kind !== 'pick') return [];
    const S = R.step(run); S.candy(T().pay.pass, 'pass'); return S.close();
  }

  /* ============================================================ stickers */
  /* the page they are put on is the next one you will play; when the paper grows, it grows to the right and at the bottom */
  function stickerPage(run) {
    const K = T(), p = Math.min(run.period, K.fights.length), row = K.fights[p - 1], h = R.here(run), r = h ? h.row + (run.door ? 0 : 1) : 0, n = r < row.length ? row[r].size : K.bosses[Math.min(run.period, K.bosses.length) - 1].size;
    return { rows: n, cols: n };
  }
  const taken = (run, r, c) => run.stickers.some((q) => q.r === r && q.c === c);
  function freeSquares(run) { const p = stickerPage(run); return p.rows * p.cols - run.stickers.filter((q) => q.r < p.rows && q.c < p.cols).length; }
  function canStick(run, r, c) { const p = stickerPage(run); return !!run.peel && r >= 0 && c >= 0 && r < p.rows && c < p.cols && r === Math.floor(r) && c === Math.floor(c) && !taken(run, r, c); }
  function stick(run, r, c) {
    if (phase(run) !== 'stick' || !canStick(run, r, c)) return [];
    const id = run.peel; run.stickers = run.stickers.concat({ id, r, c }); run.peel = null;
    return [{ t: 'sticker', id, r, c, what: 'stick' }];
  }
  const stickersOn = (run) => run.stickers || [];

  /* ============================================================ the end of a fight */
  /* What a room pays, whether it was fought for or Mom got you out of it. Money is steady: it hardly depends on how it went. */
  function wages(run, S, node, early) {
    const K = T(), P = K.pay, boss = node.kind === 'boss', solo = node.kind === 'detention', luck = R.luck(run, 'pay', run.period, node.id), why = node.kind;
    const broke = run.mem.broke, pay = (n, src) => { if (n > 0 && !broke) S.pay(n, src); }; run.mem.broke = 0;
    pay(boss ? P.boss : solo ? P.detention : P.class, why);
    /* what cannot be paid (no square left, every move at the top) is paid in candy */
    const sheets = node.pay === 'sheet' ? drawSheets(run, luck, K.picks.sheet) : [], short = (node.pay === 'sheet' && !sheets.length) || (node.pay === 'sticker' && freeSquares(run) < 1);
    if (node.pay === 'candy' || short) pay(P.extra, 'extra');
    if (early) pay(early, 'early');
    const put = (of, ids) => { if (ids.length) run.desk.push({ kind: 'pick', of, ids, pass: P.pass, why }); };
    const lean = run.dry > 1 ? 1 : K.lean;      // nobody goes through half a day of picks where nothing goes with anything
    if (node.pay === 'trinket') put('trinket', draw(run, luck, K.picks.trinket, solo ? { weights: K.better[Math.min(run.period, K.better.length) - 1], lean } : { rarity: 'common', lean }));
    if (node.pay === 'sheet') put('sheet', sheets);
    if (node.pay === 'sticker' && !short) put('sticker', drawStickers(run, luck, K.picks.sticker));
    if (node.pay === 'contraband') put('contraband', drawContraband(run, luck, K.picks.contraband));
    if (node.pay === 'trophy' && node.foe !== 'principal') put('trophy', drawTrophies(run, luck, node.foe, lean));
    const found = run.desk[run.desk.length - 1]; if (found && (node.pay === 'trinket' || node.pay === 'trophy') && run.trinkets.length > 1) run.dry = found.ids.some((id) => R.fits(run, id).score > 1) ? 0 : run.dry + 1;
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
      run.over = run.summer ? 'summer' : 'over';
      run.death = { src: D.lostTo || 'line', period: run.period, row: node.row, kind: node.kind, subject: node.foe, boss: node.kind === 'boss', turn: D.turn };
      out.feats = checkFeats(run);
      return (run.last = out);
    }
    const S = R.step(run), boss = node.kind === 'boss', turnsLeft = Math.max(0, D.bell);
    S.rewards = out.rewards;
    st.pages++; if (node.kind === 'detention') st.detentions++;
    st.overkill = Math.max(st.overkill, D.excess / D.foe.hpMax);
    if (run.hearts === 1) st.wonAtOne++;
    if (!st.fastest || D.turn < st.fastest) st.fastest = D.turn;
    const early = T().pay.early.find(([left]) => turnsLeft >= left), had = run.candy;
    wages(run, S, node, early ? early[1] : 0); S.foe('won');
    graded(S, () => S.fire('pageWon', { turnsLeft, boss })); if (kit(run).afterWin) kit(run).afterWin(S, node);
    /* whoever has been in Detention gets to sit down afterwards */
    const sat = node.kind === 'detention' ? heal(S, Math.ceil((run.heartsMax - run.hearts) * T().hearts.detention), 'detention') : 0;
    if (sat) run.desk.unshift({ kind: 'hearts', n: sat, why: 'detention' });
    if (!boss) bag(run, had, node.kind);
    /* One line all day: the stroke that finished them runs on into the next page, whenever that is (Eddie, a bell, a night in a pocket may come between).
       Nobody struck, because something else finished them: then it is still the line of the page before */
    run.exit = D.exit || run.exit || null;
    const here = last(run); if (here && run.exit) here.exit = Object.assign({}, run.exit);      // and in the evening every page still knows how it was crossed out
    if (boss) bossDown(run, S, node, had); else over(run, 'won');
    out.events = S.close(); out.flawless = boss && last(run) ? !last(run).lost : false;
    out.feats = checkFeats(run); out.next = phase(run);
    return (run.last = out);
  }
  /* whatever goes up or down a grade while fn runs is told, whoever did it (Red Pen) */
  function graded(S, fn) { const run = S.run, was = run.trinkets.map((id) => [id, grade(run, id)]); fn(); was.forEach(([id, g]) => { const now = grade(run, id); if (copies(run, id) && now !== g) S.emit({ t: 'trinket', id, got: now > g ? 'better' : 'worse', grade: now }); }); }
  function bossDown(run, S, node, had) {
    const K = T(), st = run.stats, p = run.period;
    st.bosses++; if (!run.trinkets.length) st.bossBare++;
    if (last(run) && !last(run).lost) st.flawless++;
    run.beaten = run.beaten.concat(node.foe);
    graded(S, () => S.fire('bossWon'));
    if (p === K.periods) { over(run, 'won'); run.over = 'victory'; run.desk = []; return; }
    const got = heal(S, Math.ceil((run.heartsMax - run.hearts) * K.hearts.boss), 'boss'), picks = run.desk.filter((q) => q.kind === 'pick'), rest = run.desk.filter((q) => q.kind !== 'pick');
    run.desk = rest; bag(run, had, 'boss');
    if (got) rest.push({ kind: 'hearts', n: got, why: 'boss' });
    if (K.tapeFrom.includes(p)) { gainTape(S, 1, 'boss'); rest.push({ kind: 'tape', n: 1, why: 'boss' }); }
    if (run.gum) { run.gum = 0; S.emit({ t: 'gum', n: 0 }); }
    if (kit(run).bossDown) kit(run).bossDown(S, R.luck(run, 'box', p));
    run.desk = rest.concat(picks); over(run, 'won');
    newPeriod(run, S);
  }
  /* the bell between two periods: a new floor plan, everything that counts by the period starts again */
  function newPeriod(run, S) {
    run.period++; run.usedPeriod = {}; run.flawless = true; run.excuses = kit(run).excuses || 0;
    R.unfold(run); S.fire('periodStart');
  }
  /* A note from Mom: walk past a Class or Detention and still get paid */
  const canExcuse = (run) => phase(run) === 'page' && run.excuses > 0 && ['class', 'detention'].includes(R.here(run).kind);
  function excuse(run) {
    if (!canExcuse(run)) return [];
    const S = R.step(run), node = R.here(run);
    run.excuses--; run.door = false; S.emit({ t: 'excused', id: node.id, foe: node.foe, left: run.excuses });
    const had = run.candy; wages(run, S, node, 0); bag(run, had, node.kind); over(run, 'out');
    const ev = S.close(); ev.feats = checkFeats(run); return ev;
  }
  /* The last bell has rung and you are staying. Take the Skeleton Key first. */
  function enterSummer(run) {
    if (run.over !== 'victory') return false;
    run.over = null; run.summer = true; run.duel = null; run.period = T().periods + 1; run.usedPeriod = {}; run.excuses = kit(run).excuses || 0;
    run.desk = [{ kind: 'pick', of: 'trophy', ids: ['skeletonKey'].concat(drawTrophies(run, R.luck(run, 'july'), null)).slice(0, T().picks.trophy), pass: T().pay.pass, why: 'summer' }];
    R.unfold(run);
    return true;
  }
  function phase(run) {
    if (run.over) return run.over === 'victory' ? 'victory' : 'over';
    if (run.duel && !run.duel.finished) return run.duel.over ? 'finish' : 'duel';
    if (run.event) return 'event';
    if (run.peel) return 'stick';
    if (run.desk.length) return 'desk';
    if (run.stall.open) return 'stall';
    if (run.study) return 'study';
    return run.door ? 'page' : 'map';
  }

  /* ============================================================ Eddie */
  /* What he asks for something. The Student ID and the Coupon Book work on everything in the coat, not on the back room; he never sells anything for
     less than he would give you for it. */
  function ask(run, kind, id) {
    let p = T().price[kind === 'trinket' ? R.TRINKETS[id].rarity : kind] + mods(run).price; const back = kind === 'trinket' ? Math.floor(worthOf(id, 0) * T().sell) : 1;
    if (count(run, 'studentId')) p = Math.max(Math.ceil(p / 2), p - val(run, 'studentId', 'off'));
    return Math.max(1, back, p);
  }
  const step = (list, i) => list[Math.min(i, list.length - 1)];
  const upgradePrice = (run) => step(T().upgrade, run.upgrades) + mods(run).price, shakePrice = (run) => step(T().shake, run.stall.rolls);
  /* what hangs in the coat is settled by the seed, the room and how often it was shaken. Always seven hooks: 0 1 2 knickknacks, 3 a sheet, 4 a sticker,
     5 contraband, 6 tape. What he has not got is null */
  function stock(run) {
    const luck = R.luck(run, 'stall', run.period, run.stall.at, run.stall.rolls), hook = (kind, id) => (id ? { kind, id, sold: false } : null);
    const things = draw(run, luck, 3), tape = run.stall.wares ? run.stall.wares[6] : hook('tape', run.tapeSold ? null : 'tape');
    run.stall.wares = [0, 1, 2].map((i) => hook('trinket', things[i])).concat(hook('sheet', drawSheets(run, luck, 1)[0]), hook('sticker', drawStickers(run, luck, 1)[0]), hook('contraband', drawContraband(run, luck, 1)[0]), tape);
  }
  R.stall = {
    open(run) { run.stall = { open: true, at: run.at, rolls: 0, up: false, wares: null }; run.stats.stallVisits++; stock(run); },
    view(run) {
      if (!run.stall.open) return null;
      /* the best price anything of yours would bring: with it in the other hand you may be able to pay */
      const best = Math.max(0, ...run.trinkets.map((id) => priceOf(run, id))), list = run.trinkets.filter((id) => grade(run, id) < 3);
      const wares = run.stall.wares.map((q, slot) => {
        if (!q) return null;
        const price = ask(run, q.kind, q.id), how = room(run, q.id, q.kind), swap = how === 'full' && q.kind === 'trinket', o = { slot, kind: q.kind, id: q.id, price, sold: q.sold, room: how, can: false, why: null };
        if (q.sold) return o;
        if (how === 'best') o.why = 'best'; else if (how === 'full' && q.kind === 'sticker') o.why = 'full'; else if (run.candy + (swap ? best : 0) < price) o.why = 'candy'; else o.can = !swap || best > 0;
        if (q.kind === 'sheet') { const l = R.levelOf(run, q.id); Object.assign(o, R.moveStep(q.id, l, l + 1), { from: l, to: l + 1 }); }
        return o;
      });
      const up = upgradePrice(run), sh = shakePrice(run), seen = new Set();
      return {
        wares, upgrade: { price: up, used: run.stall.up, can: !run.stall.up && run.candy >= up && list.length > 0, list: list.map((id) => ({ id, from: grade(run, id), to: grade(run, id) + 1, same: !changes(run, id) })) },
        shake: { price: sh, can: run.candy >= sh },
        sells: run.trinkets.filter((id) => canSell(run, id) && !seen.has(id)).map((id) => { const ids = (pairOf(run, id) || [id]).slice(); ids.forEach((q) => seen.add(q)); return { id, ids, price: priceOf(run, id) }; }),
      };
    },
    buy(run, slot, o) {
      if (phase(run) !== 'stall') return [];
      const q = run.stall.wares[slot]; if (!q || q.sold) return [];
      const out = o && o.out, how = room(run, q.id, q.kind), swap = how === 'full' && q.kind === 'trinket', price = ask(run, q.kind, q.id);
      if (how === 'best' || (swap && !canSell(run, out)) || run.candy + (swap ? priceOf(run, out) : 0) < price) return [];
      const S = R.step(run);
      if (swap) letGo(S, out, 'sell');
      const at = S.ev.length; if (!get(S, q.kind, q.id, out)) return [];
      const got = S.ev.splice(at); S.candy(-price, 'stall'); S.ev.push(...got);          // first the money, then the thing
      run.stall.wares = run.stall.wares.map((x) => (x === q ? Object.assign({}, x, { sold: true }) : x)); if (q.kind === 'tape') run.tapeSold = true;
      run.stats.bought++; if (last(run)) last(run).bought = (last(run).bought || 0) + 1;
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    /* one a visit, dear, and dearer every time that day */
    upgrade(run, id) {
      const p = upgradePrice(run);
      if (phase(run) !== 'stall' || run.stall.up || !copies(run, id) || grade(run, id) > 2 || run.candy < p) return [];
      const S = R.step(run); S.candy(-p, 'stall'); run.stall = Object.assign({}, run.stall, { up: true }); run.upgrades++; run.stats.regrades++;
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

  /* ============================================================ Study Hall: sleep, or learn something. Never both */
  const restHearts = (run) => { const m = mods(run), n = cure(run, run.heartsMax * (m.rest || T().hearts.rest)); return Math.min(run.heartsMax - run.hearts, n); };
  R.study = {
    view(run) {
      if (!run.study) return null;
      const n = restHearts(run), no = kit(run).rest === false;
      return {
        rest: { hearts: no ? 0 : Math.max(0, n), can: !no && n > 0, why: no ? 'itches' : n > 0 ? null : 'full' },
        learn: run.trinkets.filter((id) => grade(run, id) < 3).map((id) => ({ id, from: grade(run, id), to: grade(run, id) + 1, same: !changes(run, id) })),
        moves: Object.keys(R.MOVES).filter((id) => R.levelOf(run, id) < T().moveMax).map((id) => { const l = R.levelOf(run, id), to = Math.min(T().moveMax, l + T().learn); return Object.assign({ id, from: l, to }, R.moveStep(id, l, to)); }),
      };
    },
    rest(run) {
      const v = phase(run) === 'study' ? R.study.view(run) : null; if (!v || !v.rest.can) return [];
      const S = R.step(run); heal(S, v.rest.hearts, 'study', true); run.study = null; over(run, 'slept');
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    /* {trinket: id}: up a grade. {move: id}: up T.learn levels */
    learn(run, what) {
      const v = phase(run) === 'study' && what ? R.study.view(run) : null; if (!v) return [];
      const S = R.step(run);
      if (what.trinket !== undefined) { if (!v.learn.some((q) => q.id === what.trinket)) return []; setGrade(run, what.trinket, grade(run, what.trinket) + 1); S.emit({ t: 'trinket', id: what.trinket, got: 'better', grade: grade(run, what.trinket) }); } else { if (!v.moves.some((q) => q.id === what.move)) return []; raiseMove(run, what.move, T().learn, S.ev); }
      if (last(run)) last(run).learned = what.trinket !== undefined ? what.trinket : what.move;
      run.study = null; over(run, 'studied');
      const ev = S.close(); ev.feats = checkFeats(run); return ev;
    },
    leave(run) { if (phase(run) === 'study') { run.study = null; over(run, 'left'); } return []; },
  };

  /* ============================================================ the report card */
  function summary(run) {
    const st = run.stats, win = won(run), K = T(), total = K.fights.reduce((n, p) => n + p.length + 1, 0) + 3, done = run.way.filter((q) => q.end && q.end !== 'lost').length, f = Math.min(1, done / total);
    const letters = [[0.88, 'A'], [0.8, 'A-'], [0.72, 'B+'], [0.62, 'B'], [0.53, 'B-'], [0.44, 'C+'], [0.34, 'C'], [0.25, 'C-'], [0.16, 'D+'], [0.09, 'D'], [0.01, 'D-']];
    const letter = win ? (st.flawless >= 4 ? 'S+' : st.flawless >= 2 || run.honors >= 4 ? 'S' : 'A+') : (letters.find(([x]) => f >= x) || [0, 'F'])[1];
    const styles = R.builds(run), top = Object.keys(styles).sort((a, b) => styles[b] - styles[a])[0];
    return {
      grade: letter, won: !!win, seed: run.seed, kit: run.kit, honors: run.honors, daily: run.daily, summer: run.summer,
      progress: f, pages: st.pages, period: run.period, bosses: run.beaten.slice(), death: run.death,
      bestHit: st.bestHit, longestChain: st.longestChain, maxCombo: st.maxCombo, damage: st.damage, turns: st.turns, lines: st.lines, rattles: st.rattles,
      flawless: st.flawless, hearts: run.hearts, heartsMax: run.heartsMax, heartsLost: st.heartsLost, candy: run.candy, candyEarned: st.candyEarned, candySpent: st.candySpent,
      trinkets: run.trinkets.map((id) => ({ id, grade: grade(run, id) })), taped: run.taped.map((p) => p.slice()), moves: Object.assign({}, run.moves), stickers: run.stickers.slice(), way: run.way.slice(),
      styles, style: styles[top] > 1 ? top : null, feats: run.feats.slice(),
    };
  }

  Object.assign(R, {
    copies, count, owned, grade, setGrade, gradesRaised, val, tag, text, current, changes, loadout, mods, pageSpec, checkFeats,
    newRun, mend, withRng, draw, drawSheets, drawStickers, drawContraband, drawTrophies, pool, gone, phase, summary, finishPage, enterSummer, canExcuse, excuse, stopOver: over,
    pairOf, spots, room, canSell, priceOf, sell, canTape, tapeUp, gainTape, remove, swapIn, cure, heal, ache, raiseMove, unpocket, pocketTargets, usePocket, lot, take, pass,
    stickersOn, stickerPage, freeSquares, canStick, stick,
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* TIC TAC GO — BT.Game, the school day from the first bell to the report card.

   Everything here is order and timing. The rules decide (BT.Rules); the page, the panel, the big moments, the scenes and the sound show it.

   Three parts
     the day       title() -> day() walks R.phase(run) until the run is over: the map, a fight, what lies on the desk, Eddie, Study Hall, whatever happens in the hallway, the boss, the endings.
                   Every step starts from the saved run and nothing else, so picking a day up again is just calling day() again. Every screen is somebody else's (see "the day").
     the director  present(events) plays what the rules returned, one thing at a time: your mark, what lights up, their O. A GO!, three O's that hit you and the end of somebody are whole scenes and belong to BT.Go.
                   docs/STAGE.md is the agreement between the four who show a fight: BT.Board the page, BT.Hud the head and the panel, BT.Go the big moments, and this file. A tap hurries, a second one drops the rest.
     the thumb     a tap on a square puts the next mark there in pencil: pale, and nothing has happened yet (tent). The panel says what it would be worth, the next square may be tapped, and a tap on it takes it away again. GO! and
                   HOLD write it for good and do what they do, WRITE only writes it. It lives in here: the rules and the save never hear of it. What comes too early is kept and done as soon as it can be. A finger that rests on
                   GO! or HOLD hears what they are about to do. On a computer: the arrows and Enter, G, H.

   BT.Game.run is the live run, .debug() a snapshot for tools/play.mjs, .trouble what went wrong so far. */
(function (BT) {
  'use strict';
  const { Stage, Board, Hud, Go, Light, Cine, UI, Rules: R } = BT, U = BT.util, { clamp, ease } = U;
  const A = BT.Audio || {}, Ink = BT.Ink, INK = Ink.INK;

  let run = null;                   // the day being played
  let mode = 'dark';                // what the canvas shows when no cinematic is running: dark title page stall
  let onMap = false;                // the map is up, and somebody is deciding where to go
  let unlocked = false, booted = false, now = 0;
  const trouble = [];               // errors, stuck events and pictures that disagreed with the rules

  const oops = (what, err) => { const st = err && err.stack, s = what + (err ? ': ' + (st && !String(st).includes(err.message) ? err + ' ' : '') + (st || err) : '');      /* in Safari the stack does not say what was wrong */ if (trouble.length < 60) trouble.push(s); console.error('BT.Game ' + s); };
  const sfx = (id, o) => { if (A.sfx) try { A.sfx(id, o); } catch (e) { oops('sound ' + id, e); } };      // a sound that goes wrong must not take a frame with it
  const buzz = (ms) => { if (!Stage.calm && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* some browsers refuse outside a tap */ } } };

  // ================================================================ a clock that only runs while we are drawn
  let timers = [], brisk = false;                             // brisk: somebody tapped while nothing but the clock was running: get on with it
  /* paced: it runs as fast as the fight does, so a tap shortens it as well */
  function pause(s, paced) { return new Promise((ok) => timers.push({ left: s, ok, paced })); }
  const beat = (s) => pause(s, true);
  function runTimers(dt) { if (!timers.length) return; if (brisk && !seq) dt *= 5; const v = Board.speed || 1, due = []; timers = timers.filter((w) => { w.left -= w.paced ? dt * v : dt; if (w.left > 0) return true; due.push(w); return false; }); due.forEach((w) => w.ok()); }
  /* nothing may hold the game hostage: a promise that takes too long is noted and left behind */
  function guard(p, secs, what) {
    let mine; const late = new Promise((ok) => { mine = { left: secs, ok: () => { oops('stuck on ' + what); ok(); } }; timers.push(mine); });
    return Promise.race([Promise.resolve(p).catch((e) => oops(what, e)), late]).then((v) => { timers = timers.filter((w) => w !== mine); return v; });
  }

  // ================================================================ keeping the run
  const save = () => { if (run && run.toy) { U.store.set('kinder', { run, notes: UI.tutor.known }); return; } U.store.set('run', run); if (run) U.store.set('said', run.said); };       // what has been said is remembered longer than the day
  /* A day from an older edition can not go on: the rules it was dealt by are gone. It is put away, and the poster has one line for whoever was in the middle of it (UI.title) */
  let bygone = false;
  function saved() {
    const r = U.store.get('run', null); if (!r) return null;
    try { const q = R.mend(r); if (q) { R.phase(q); [].concat(...q.map.rows).forEach((n) => { if (n.foe) R.person(n.foe); }); return q; } } catch (e) { /* not one of ours any more */ }
    bygone = true; U.store.set('run', null); return null;
  }

  // ================================================================ what the rules say about this very moment
  /* Asked once after everything that happens, and everybody in here reads it: the red pencils that are still open, how many lines are lit, what GO! would do with every link that is sure to come (total) and how much of them that is
     (load), and whether one of the red ones would be the end of the day (mortal). A mark that lies there in pencil counts as if it were written: whoever sits there has seen it as well */
  const CALM = { red: [], lit: 0, total: 0, load: 0, mortal: false }; let odds = CALM;
  function weigh() {
    const D = run && run.duel; if (!D || D.over) return (odds = CALM); const q = tent && tent.q, red = q ? q.red : reds(D), lit = q ? q.lit.length : D.lit.length, total = q ? q.worth.total : lit ? R.worth(run).total : 0;
    return (odds = { red, lit, total, load: clamp(total / Math.max(1, D.foe.hp)), mortal: red.length > 0 && D.foe.bite >= run.hearts });
  }
  const reds = (D) => D.plan.map((i) => D.cells[i]).filter((c) => !c.m && !c.shut);

  // ================================================================ in pencil
  /* The next mark lies on a square, and nothing has happened yet: { r, c, of: the fight, at: since when, q: what would come of it }. q is worked out in the frame after the mark is there, and only when nothing moves any more */
  let tent = null, dreams = { of: null, all: new Map() };
  const may = (c) => !!c && !run.duel.choosing && R.canPlace(run, c.r, c.c);
  /* If it were written there: what R.whatif says, and { run: the day as it would be, red: the pencils that would still be open, go: something would be lit, hold: and then it would be for you to decide }.
     Worked out once for every square and turn (after). If there was luck in the writing alone, the number is not sure either */
  function dream(c) {
    const D = run.duel, key = c.r + ',' + c.c; if (dreams.of !== D) dreams = { of: D, all: new Map() }; let q = dreams.all.get(key); if (q) return q;
    const S = R.imagine(run); q = R.whatif(run, c.r, c.c); S.tap(S.at(c), D.hand.findIndex((k) => k)); const E = S.D, room = S.open('X').length > 0; if (S.unsure) q.worth.sure = false;
    Object.assign(q, { run: S.run, red: reds(E), go: !E.over && E.lit.length > 0, new: E.lit.filter((k) => !D.lit.includes(k)).length }); q.hold = q.go && !(E.left > 0 && room) && (room || S.open('O').length > 0); dreams.all.set(key, q); return q;
  }
  /* put it there, move it there, or take it away (null) */
  function pencil(c) {
    if (!c && !tent) return; tent = c ? { r: c.r, c: c.c, of: run.duel, at: now, q: undefined, pen: null, seen: false } : null; Board.rest(tent); if (c) { sfx('pencil_line', { secs: 0.07 }); buzz(6); } else { sfx('erase', { vol: 0.4 }); Hud.dream(null); weigh(); }
  }
  /* it has been there for a frame: now everybody hears what it would do */
  function ponder() {
    const q = (tent.q = dream(tent)), W = R.WORDS.hud.tent, put = R.WORDS.put; tent.pen = Object.assign({ r: tent.r, c: tent.c }, q); Board.rest(tent, q); Hud.dream(q); weigh(); if (q.new) sfx('lit', { step: 1, n: 3, vol: 0.4 });
    UI.live([put(W.at, { r: tent.r + 1, c: tent.c + 1 }), q.go ? put(W.hit, { n: U.fmt(q.worth.damage) }) : W.none, q.red.length < reds(run.duel).length ? W.stop : ''].filter(Boolean).join(' '));
  }
  /* somebody from Detention: no boss inside, only more of the same */
  const solo = (D) => !!(D && (D.foe.solo || (R.SUBJECTS[D.foe.subject] || {}).solo)), fighting = () => !!(run && run.duel && !run.duel.finished);
  /* How near the door are you? Hearts are counted in bites: 0 fine, 1 two bites and you are out, 2 one bite, 3 it may be this turn */
  function nerves() { const D = run && run.duel; if (!D || D.over) return 0; if (odds.mortal) return 3; const b = Math.max(1, D.foe.bite), h = run.hearts; return h <= b ? 2 : h <= b * 2 ? 1 : 0; }

  // ================================================================ music
  /* Which song plays where, and what the sound has to be told. It finds a stand-in for whatever has not been written yet, a class sounds like its period and like whoever
     sits there, and the first time a period's map lies on the table its boss hums next door */
  const round = () => ({ round: run.duel ? run.duel.foe.phase : 1 }), SONGS = {
    title: () => ['title'], kinder: () => ['kinder'], stall: () => ['stall'], event: () => ['event'], desk: () => ['reward'], study: () => ['study', { period: run.period }],
    map: () => [run.period === 5 ? 'hall' : 'map', { fade: 1.2, period: run.period, boss: run.map.boss, row: run.trail.length, next: R.ways(run).map((n) => n.kind) }],
    class: (id) => ['class', { period: run.period, flavour: id }], detention: (id) => ['detention', Object.assign({ period: run.period, flavour: id }, round())], boss: (id) => ['boss_' + id, round()],
    death: () => ['death', { fade: 0.4 }], victory: () => ['victory', { fade: 0.4 }],
  };
  let heat = 0, level = 0, song = null, tune = null;
  function music(place, foe, o) { [song, tune] = place ? SONGS[place](foe) : [null, null]; tune = Object.assign({ fade: 0.9 }, tune, o); if (unlocked && A.music) A.music(song, tune); }
  const sting = (id) => { if (unlocked && A.stinger) A.stinger(id); };
  function unlock() {
    if (!A.unlock) return; A.unlock();
    if (!unlocked) { unlocked = true; if (song) A.music(song, Object.assign({}, tune, { fade: 0.4 })); }
  }
  /* how much is going on, 0..1. Holding takes away from it: the band thins out, and what GO brings back is more than there was */
  function stakes() {
    const D = run && run.duel; if (mode !== 'page' || !D || D.finished) return mode === 'title' ? 0.35 : 0.2;
    if (D.foe.subject === 'moe' && !D.foe.enraged) return 0.16;      // on tiptoe
    const boss = act.boss ? 0.24 + 0.2 * (D.foe.phase - 1) : solo(D) ? 0.12 + 0.12 * act.wrath : 0;
    return 0.16 + 0.04 * Math.min(5, run.period) + boss + 0.05 * Math.min(4, D.lit.length) - 0.06 * Math.min(4, D.held) + [0, 0.07, 0.13, 0.16][nerves()] + heat;
  }
  /* What is lit has a heartbeat (Parts.waiting in src/audio/sfx.js). With every turn you hold there is less of the band, and a big clock has the drummer's chair: tic, tac, on the beat, a little faster and nearer each time. GO brings them all back.
     inTime: about so many seconds, but on a beat of the song */
  const tock = { left: 0, n: -1 }, inTime = (s) => { const w = unlocked && A.toBeat ? A.toBeat(s - 0.15, s + 0.15) : null; return w > 0 ? w : s; };
  function feelMusic(dt) {
    const D = run && run.duel, on = mode === 'page' && D && !D.over && !Cine.active && !(seq && seq.big) && odds.lit > 0; if (A.lit && unlocked) A.lit(on ? odds.lit : 0, on ? odds.load : 0, on ? D.held : 0);
    if (!on || !D.held || UI.open || covered) { tock.left = 0.1; tock.n = -1; } else if ((tock.left -= dt) < 0) { const n = tock.n++; tock.left = inTime(n < 0 ? 0.25 : Math.max(0.3, 0.95 * Math.pow(0.8, D.held - 1))); if (n >= 0) sfx(n % 2 ? 'clock_tac' : 'clock_tic', { step: D.held, vol: 0.5 + 0.1 * Math.min(4, D.held) }); }
    heat = Math.max(0, heat - dt * (seq ? 0.05 : 0.12));
    const q = stakes(), to = clamp(q < 0.4 ? q : 1 - 0.6 * Math.exp((0.4 - q) / 0.6));      // a good fight must not sit at 1 from the second page on
    if (Math.abs(to - level) > 0.025 && unlocked && A.intensity) { level = to; A.intensity(to); }
  }
  /* With few hearts left you hear your own under the page while a red pencil is open, or all the time when it is one bite. When their next line would be the last one you hear nothing else */
  let throb = 0, dire = false;
  function pulse(dt) {
    const n = nerves(), red = odds.red.length > 0, free = mode === 'page' && n > 0 && (red || n > 1) && run.hearts > 0 && !UI.open && !covered && !Cine.active && !(seq && seq.big), mortal = n > 2 && !seq;
    if (mortal !== dire) { dire = mortal; if (mortal) { throb = 0; buzz([40, 60, 30]); UI.live(`If they write there it is over: it takes ${run.duel.foe.bite} and you have ${run.hearts}.`); } else if (A.dread) A.dread(false); }      // the band comes back in
    if (!free) { throb = Math.max(throb, 0.35); return; } if ((throb -= dt) > 0) return; throb = inTime([1.1, 1, 0.9, 1][n]); if (Hud.thump) Hud.thump(); if (mortal) sfx('lethal'); else if (red) sfx('heartbeat', { vol: [0.75, 0.85, 1, 1][n] * 0.9 });
  }

  // ================================================================ painting ahead of time
  /* A scene is quick to describe and slow to paint: its full-stage pictures take a quarter of a second. So pictures that are asked
     for sign up on a list (Ink.queue), the points of every shape on another (Ink.later), and both get done in slices when nothing
     else is going on (Scenes.work). Whoever draws one that is still waiting paints it on the spot: never wrong, at worst late */
  const errands = [];                                          // what cannot wait for a quiet moment, and what belongs to no scene: the title, the hallway
  Ink.queue = Ink.haste = errands;
  /* a cinematic describes everything it will show in its first moment. What it does not show at once is worked out while it plays, a piece a frame */
  function staged(fn) {
    const list = Object.assign([], { born: [] }), keep = Ink.queue; Ink.queue = list; Ink.later = [];
    try { return fn(); } finally { errands.push(...Ink.later, ...list); Ink.later = null; Ink.queue = errands; list.born.forEach((q) => { if (q.paint) q.paint(); else q.bake(); }); Ink.queue = keep; }
  }

  // ================================================================ scenes, and a stand-in for the ones nobody has drawn yet
  /* What does a picture need? It is gone through once with the brush held above the paper: every shape that has not been worked out yet and every stored
     picture that is asked for on the way signs up. That costs one frame, whatever is in it, and afterwards it can be done a little at a time */
  const air = Ink.canvas(8, 8).getContext('2d');
  function needs(born, paint) {
    const P = Ink.Shape.prototype, was = {}, shapes = new Set(), pics = new Set(), real = born.map((q) => q.draw), D = BT.Doodles, worn = D && D.list;
    for (const k of ['fill', 'clip', 'trace']) { was[k] = P[k]; P[k] = function (g, a, b) { const bent = k === 'trace' || (k === 'fill' ? b : a); if (!(bent ? this.made : this.paths)) shapes.add(this); }; }
    born.forEach((q) => { q.draw = () => { pics.add(q); }; }); if (D) D.list = []; Ink.dry = true;      // dry: a picture that is not on the list must not paint itself either. It would be kept without everything the brush did not do (Rhodes' map in color was four dots and an X)
    try { paint(); } finally { Ink.dry = false; Object.assign(P, was); real.forEach((draw, i) => { born[i].draw = draw; }); if (D) D.list = worn; }      // not born.forEach: a picture that was described on the way stands behind them on the list, and would lose its own (the goo boss could not be painted any more)
    return { shapes: [...shapes].map((q) => () => { void (q.part ? q.v : q.p); }), pics: [...pics] };
  }
  const ask = (q) => (q.paint ? q.paint() : q.bake());
  /* how somebody can look while you are playing against them, and how soon that is likely to happen: the first blow brings colour into the room, and that is another set of pictures. The last one puts them
     back into their chair */
  const FIRST = [['idle', 0.05], ['idle', 1.4]], LATER = [['idle', 2.2, { flood: 0.4 }], ['hurt', 0.3, { flood: 0.8 }], ['idle', 3.1, { flood: 1, load: 1 }], ['smug', 0.9], ['think', 0.9], ['rattled', 0.12], ['rattled', 0.9], ['dread', 0.5], ['hurt', 0.12], ['hurt', 0.6], ['windup', 0.6], ['attack', 0.3], ['roar', 0.5], ['dying', 0.4], ['dying', 1.6], ['idle', 9]];
  const Scenes = {
    id: null, sc: null, boss: false, lent: null, ahead: [], jobs: [], lentJobs: [], mapJobs: [], mapOf: '', rested: false, braced: false, asked: null,
    /* Zoe and Zeus in somebody else's colors. Their bolts stay at home: the page has plain warnings of its own */
    standIn(id) {
      const M = BT.Scenes.myth, real = Object.assign({}, M.palette), pal = Object.assign({}, Cine.kit.palette(id));
      console.info('BT.Game: no scene for "' + id + '" yet, Zoe is standing in');
      const S = { standIn: true, palette: pal, build() { Object.assign(M.palette, pal); M.build(); }, free() { M.free(); Object.assign(M.palette, real); } };
      for (const k of ['classroom', 'student', 'studentHand', 'world', 'boss', 'bossHand']) S[k] = M[k];
      return (BT.Scenes[id] = S);
    },
    /* the description now, the points of its shapes and the pictures on a list */
    shapes(sc) { const list = Object.assign([], { born: [] }), keep = Ink.queue; Ink.queue = list; Ink.later = []; try { sc.build(); return { later: Ink.later, list, born: list.born }; } finally { Ink.queue = keep; Ink.later = null; } },
    /* boss: this one is going to turn into something. Everybody else needs a room and a chair, and that is a third of the work and of the memory */
    make(id, boss) {
      let sc = BT.Scenes[id] || this.standIn(id), q;
      try { q = this.shapes(sc); } catch (e) { oops('scene ' + id, e); if (sc.standIn || id === 'myth') throw e; sc = this.standIn(id); q = this.shapes(sc); }
      const born = q.born, n = { id, sc, boss: !!boss, jobs: Object.assign([], { born }) };
      /* what the scene itself has asked for. A picture that is on the list already does not sign up twice */
      const wanted = born.filter((p) => { if (p.paint) return p.asked; const k = q.list.length; p.bake(); if (q.list.length === k) return true; q.list.length = k; return false; }); born.forEach((p) => p.free());
      const look = (moods) => () => { const s = { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0.4, look: { x: 0, y: 120 }, lift: 0, beat: 0, flood: 0, load: 0, calm: !!Stage.calm }; return moods.map(([mood, moodT, more], i) => () => this.orders(n, [[2 + moodT, Object.assign({}, s, { mood, moodT, hurt: mood === 'hurt' ? 0.8 : 0, lift: i % 2 }, more)]])); };      // one mood at a time, so that no frame has to wait for all of them
      n.jobs.push(look(FIRST)); if (boss) n.jobs.push(() => { const keep = Ink.queue, list = []; Ink.queue = list; try { wanted.forEach(ask); } finally { Ink.queue = keep; } return q.later.concat(list); }); n.jobs.push(look(LATER));
      return n;
    },
    seen: ({ sc, jobs: { born } }, states, boss) => needs(born, () => states.forEach(([t, s]) => { for (const f of boss ? [sc.world, sc.boss, sc.bossHand] : [sc.classroom, sc.student, sc.studentHand]) if (f) { Stage.scene(air); f.call(sc, air, t, s); } })),
    /* everything that has to be done before this room can be seen like that. states: [[t, s], ...]. boss: the other one, and his world */
    orders(n, states, boss) {
      const { jobs: { born } } = n, list = [], wide = [], keep = Ink.queue, seen = this.seen(n, states, boss);
      /* the big pictures are full of shapes of their own, as long as they are not painted */
      seen.pics.forEach((p) => { if (p.raw && p.dirty) wide.push(() => needs(born, () => Ink.drop(p.raw().c)).shapes); }); Ink.queue = list; try { seen.pics.forEach(ask); } finally { Ink.queue = keep; }
      return seen.shapes.concat(wide, list);
    },
    /* somebody stands at the door and the room is not ready: the least there has to be before he may look, a small job for everything. Pictures are there with clean edges; those get rough while he is looking */
    least(s) {
      if (!this.sc || !this.jobs.born) return []; const { born } = this.jobs, at = (f) => { const keep = Ink.queue; Ink.queue = null; try { f(); } finally { Ink.queue = keep; } }, seen = this.seen(this, [[now, s]]);
      return seen.shapes.concat(seen.pics.filter((p) => (p.paint ? p.dirty : true)).map((p) => () => { if (p.raw) { if (p.dirty) p.soon(); } else at(() => p.bake()); }));
    },
    /* somebody from Detention has a third of his health behind him: soon he will be worse, and that is another drawing. It is ordered while somebody thinks */
    brace() { if (this.braced || !this.sc || !this.jobs.born) return; this.braced = true; this.jobs.unshift(...(act.boss ? this.faces(1) : [() => this.orders(this, [[now, Object.assign({}, act.s, { enraged: 1 })]])])); },
    /* a boss has as many faces as everybody else, and all of them once more when he is half dead */
    faces(enraged) { return ['idle', 'hurt', 'windup', 'attack', 'rattled', 'roar', 'dread', 'smug'].map((mood) => () => (act.boss ? this.orders(this, [[now, Object.assign({}, act.s, { mood, moodT: 0.3, hurt: mood === 'hurt' ? 0.8 : 0, enraged: Math.max(enraged, act.s.enraged) })]], true) : null)); },
    open(id, boss) {
      if (this.id === id && (this.boss || !boss)) return this.sc; const n = this.ahead.find((q) => q.id === id && (q.boss || !boss)); if (n) this.ahead.splice(this.ahead.indexOf(n), 1);
      this.close(); const m = n || this.make(id, boss); this.id = id; this.sc = m.sc; this.boss = m.boss; this.jobs = Ink.queue = m.jobs; this.rested = this.braced = false; return m.sc;
    },
    /* The rooms somebody can walk into from here: [{id, boss}], the likeliest first. What is not on the list any more is let go. Describing a room is the one
       thing that can not be done in pieces, so there is one new one a call */
    prepare(rooms) {
      if (this.lent) return; const at = (n) => rooms.findIndex((q) => q.id === n.id); this.ahead.filter((n) => at(n) < 0).forEach((n) => this.drop(n));
      const zoe = (id) => id === 'myth' || !BT.Scenes[id] || BT.Scenes[id].standIn, busy = this.ahead.some((n) => zoe(n.id)) || (this.id && zoe(this.id));      // a stand-in borrows her whole room: she can not be in two places
      const next = rooms.find((q) => q.id !== this.id && !this.ahead.some((n) => n.id === q.id) && !(busy && zoe(q.id)));
      if (next) try { this.ahead.push(this.make(next.id, next.boss)); } catch (e) { oops('preparing ' + next.id, e); }
      if (this.ahead.length > 1) this.ahead.sort((a, b) => at(a) - at(b));
    },
    film(id, which) { const S = BT.Scenes[id]; return (S && S[which] && S[which].draw && S[which]) || null; },
    /* pictures that were painted for a stage of another size, or not at all */
    touch(n, all) { const keep = Ink.queue; Ink.queue = n.jobs; try { (n.jobs.born || []).forEach((q) => { if (q.paint) { if (all || !q.dirty) q.paint(); } else if (all || q.painted) q.bake(); }); } finally { Ink.queue = keep; } },
    /* the world behind the boss is gone, and with it everything that was only painted for it */
    prune() { if (this.jobs.born) Stage.prune(this.jobs.born, 1500); },
    drop(n) { this.ahead = this.ahead.filter((q) => q !== n); n.jobs.length = 0; try { n.sc.free(); } catch (e) { oops('freeing ' + n.id, e); } },
    close(keepAhead) {
      this.give(null); if (!keepAhead) this.ahead.slice().forEach((n) => this.drop(n)); if (this.sc) try { this.sc.free(); } catch (e) { oops('freeing ' + this.id, e); }
      this.id = this.sc = null; this.boss = false; this.jobs = []; Ink.queue = errands;
    },
    /* the principal borrows other bosses' tricks. Whatever their art needs is built before the page asks for it */
    give(id) {
      if (id && this.asked === id) return; this.asked = id;
      if (this.lent && this.lent !== id) { try { BT.Scenes[this.lent].free(); } catch (e) { oops('freeing ' + this.lent, e); } this.lent = null; this.lentJobs = []; }
      const sc = id && id !== this.id && BT.Scenes[id]; if (!sc || sc.standIn || this.lent === id) return;
      const g = air, a = { cells: [{ x: 0, y: 0, size: 90, r: 0, c: 0, mark: 'X' }], turnsLeft: 1, from: { x: 0, y: -400 }, size: 90, rows: 4, cols: 4, seed: 1, x0: -180, y0: -180, plan: {}, cell: () => ({ x: 0, y: 0, size: 90 }) };
      const look = () => { if (sc.telegraph) sc.telegraph(g, 0, a); }, throwIt = (p) => { if (sc.attack) sc.attack.draw(g, p, a); };
      try { look(); throwIt(0.5); } catch (e) { try { this.shapes(sc); this.lent = id; this.lentJobs = [look, () => throwIt(0.3), () => throwIt(0.6)]; } catch (e2) { oops('borrowing ' + id, e2); } }      // their rooms stay unpainted: only their hands are needed
    },
    /* a few milliseconds of painting, most urgent first. True if anything was done. The clock only knows what the script took, and the picture itself is painted by the chip afterwards: so while somebody is looking (ms is small then) there is one new picture a frame */
    work(ms, light) {
      const room = !light && this.ahead.find((n) => n.jobs.length);
      const list = errands.length ? errands : this.mapJobs.length ? this.mapJobs : room ? room.jobs : light ? [] : this.lentJobs.length ? this.lentJobs : this.jobs, end = performance.now() + ms, made = Ink.made, any = list.length > 0;
      while (list.length && performance.now() < end && (ms > 12 || Ink.made === made)) { const job = list.shift(); try { const more = job(); if (Array.isArray(more)) list.unshift(...more); } catch (e) { oops('painting ahead ' + (room || this).id, e); } }
      return any;
    },
    /* phase two has pictures the scene left for later. Later is while somebody is thinking, not in the middle of the blow */
    rest() { if (this.rested || !this.boss || !this.jobs.born) return; this.rested = true; this.jobs.push(...this.faces(0)); this.touch(this, true); },
    /* after this sheet of paper comes the map, and it wants to be there when the paper is gone */
    chart(run) { if (!Cine.map || !Cine.map.ahead || !run || !run.map) return; const k = [run.seed, run.period, run.at, Stage.canvas.width, Stage.canvas.height].join(); if (k !== this.mapOf) { this.mapOf = k; try { this.mapJobs = Cine.map.ahead(run) || []; } catch (e) { this.mapJobs = []; oops('the map, ahead', e); } } },
    get waiting() { return this.jobs.length + errands.length + this.mapJobs.length + this.ahead.reduce((n, q) => n + q.jobs.length, 0); },
  };
  /* The rooms you can walk into from where you stand, the one your thumb is on first. Sitting at a desk or in front of Eddie counts: what comes after that is known */
  function doorsAhead(eye, day = run) {
    if (!day || !day.map || day.over || (day === run && fighting()) || R.phase(day) === 'page') return []; const all = [].concat(...day.map.rows), here = all.find((n) => n.id === day.at), to = here ? here.to : day.map.rows[0].map((n) => n.id);
    return to.map((id) => all.find((n) => n.id === id)).filter((n) => n && n.foe).sort((a, b) => (b.id === eye) - (a.id === eye)).map((n) => ({ id: n.foe, boss: n.kind === 'boss' }));
  }
  let nudged = 0, still = 0, shut = false;                                // seconds since anything on the page moved that was not breathing; was the stage covered a frame ago
  /* marks and letters every page needs sooner or later. The page paints them itself while it lies still, which is when people want to play. Behind a sheet of paper nobody is waiting */
  function spare(ms) { if (!Board.warm) return false; const end = performance.now() + ms; let any = false; while (Board.warm() && (any = true) && performance.now() < end); return any; }
  /* Behind some doors nobody fights, and there is a picture as well: of the one your thumb is on, or else of the first one you could walk to */
  let peeked = null;
  function quietAhead(eye) {
    const list = R.ways(run).filter((n) => n.kind === 'event' || n.kind === 'study'), n = list.find((q) => q.id === eye) || (eye ? null : list[0]); if (!n || peeked === n) return; peeked = n;
    try { if (n.kind === 'event' && UI.event && UI.event.ahead) UI.event.ahead(run, n.id); if (n.kind === 'study' && UI.study && UI.study.ahead) UI.study.ahead(run); } catch (e) { oops('a quiet room, ahead', e); }
  }
  /* Eddie's coat is full of pictures: as soon as the note lies there and one of the doors is his, a small one of them every frame. Asking again costs nothing */
  function shopAhead(eye) { const n = R.ways(run).find((q) => q.kind === 'eddie' && (!eye || q.id === eye)); if (n) try { errands.push(...Cine.stall.ahead(run, n.id)); } catch (e) { oops('his stall, ahead', e); } }
  /* Paper that is still flying and pictures that move stumble when somebody paints a room behind them. Once everything on the sheet lies still there is all the time in the world */
  let flew = -1e9; if (BT.Paper && BT.Paper.clock) { const c = BT.Paper.clock, next = c.ask; c.ask = (f) => { flew = performance.now(); return next(f); }; }
  const lively = () => performance.now() - flew < 140 || !!document.querySelector('#ui .layer:not(.leaving) canvas.scene');
  /* returns true if it cost anything */
  function chores(dt, winded) {
    still = seq || thumb || Cine.active || Hud.busy || UI.open ? 0 : still + dt; if (!still) nudged = 0;
    if (still > [22, 75, 1e9][nudged] && ready() && !run.toy && !run.duel.choosing) { nudged++; speak({ key: 'wait', line: R.line(run, 'wait') }, {}); }      // they are waiting for you, and they are who they are
    if (covered && !shut) { if (run && !fighting() && mode === 'page') leaveRoom(); else if (!act.boss) Scenes.prune(); } shut = covered; if (winded) return false;
    /* the note is being unfolded or somebody walks across it: nobody paints. Otherwise there is time until they have made up their mind */
    const map = onMap && Cine.active, open = map && !map.busy && map.u > 0.5 && (map.eye || !(Cine.map.sitting ? Cine.map.sitting() : map.eye === null)), rest = covered && !lively();
    if (open || (rest && run && !fighting())) Scenes.prepare(doorsAhead(open ? map.eye : null)); if (open) quietAhead(map.eye); if (map && !map.busy && map.u > 0.5) shopAhead(map.eye); if ((covered || mode === 'stall') && !onMap && run && !run.over && !fighting() && mode !== 'title') Scenes.chart(run);
    if (doubt && still > (Board.busy ? 3 : 0.3) && ready()) truth(); if (mode === 'page' && still > 0.5 && fighting() && !run.duel.over && act.boss && run.duel.turn > 1) Scenes.rest();
    if (mode === 'page' && still > 0.6 && fighting() && (act.boss || solo(run.duel)) && !act.wrath && act.s.hp < 0.68) Scenes.brace();
    return rest ? Scenes.work(20) || spare(12) : covered ? Scenes.work(6, true) : mode === 'title' ? Cine.title.still && Scenes.work(10) : open || mode === 'stall' ? Scenes.work(5) : mode === 'page' && !Cine.active && (still > 0.35 || listening) ? Scenes.work(4) || (still > 1 && spare(1)) : errands.length ? Scenes.work(run && run.duel && run.duel.over ? 4 : 1) : false;      // one thing a frame, even while the show goes on
  }

  // ================================================================ a phone that is hot, old or busy
  /* Stage.governor reads the gaps between frames. What it wishes for happens when nobody is looking: fewer pixels in a quiet moment
     on the page or on the title, more of them only behind a sheet of paper. This phone starts there next time */
  /* a browser that is driven by a script says how busy that machine is, not how good a phone is: there the wish is only noted
     (BT.Game.debug().pace) and everything stays at full quality, unless the address ends in #pace */
  const free = !navigator.webdriver || /#pace/.test(location.hash), pace = Stage.governor(free ? U.store.get('pace2', {}) : {}); Stage.fine(pace.level); Stage.watch(pace);
  let rehearsing = false, idle = 0, wiped = false;      // wiped: the canvas has a new size and nothing on it
  function relieve() {
    const calmNow = covered || (still > 0.3 && mode !== 'dark' && !Cine.active && !Cine.wiping && !rehearsing);
    if (!calmNow) return; if (pace.ask) { if (free) Stage.blank(14); pace.ask = false; }      // fourteen frames without a brush stroke, every second one: how fast is this glass when it has nothing to do?
    if (!free || pace.want === pace.level || (pace.want < pace.level && !covered)) return;
    Stage.fine(pace.want); wiped = true; pace.moved(Stage.stamp); U.store.set('pace2', pace.memory);
  }
  /* Nobody has touched anything for a while: then every second picture is left out, and the phone stays cool. But only while nobody can see that. Somebody who breathes looks the same at half the pictures, somebody who throws an apple stops and starts, and so
     does everything when the pictures halve in the middle of it. So the stage measures how far the fastest thing on the glass goes (Stage.drift), and between two pictures it may be STEP pixels: slower than somebody in the cinema may turn the camera without the picture
     beginning to stutter (seven seconds from one edge to the other). As soon as something is faster all pictures are there again, and for a moment longer. Under a sheet it is dark, there it may be twice as far */
  const STEP = 3, LINGER = 0.25; let brisk1 = -9;
  function doze(dt, busy) {
    idle = seq || thumb || (Cine.active && !(onMap && !Cine.active.busy)) || covered || busy || listening || word || Hud.busy || Board.busy || Cine.wiping || (mode === 'title' && !Cine.title.still) || (mode === 'stall' && !Cine.stall.still) ? 0 : idle + dt; const hot = pace.level > 0, under = UI.open && mode === 'page', after = under ? 0.4 : onMap ? 12 : hot ? 0.8 : 1.5;      // a phone that is hot already rests sooner, and more. On the map whoever waits there acts inside of pictures of their own, and nobody can measure that: it rests only when somebody has been thinking for long
    Stage.measure(idle > after - 0.4); const d = Stage.drift, far = STEP * (under ? 2 : hot ? 1.5 : 1); if (d * 2 > far) brisk1 = now; const calm = idle > after && now - brisk1 > LINGER;
    Stage.rest(calm ? idle > (under ? 1.5 : 30) && d >= 0 && d * 6 < far && pace.period < 25 ? 50 : 33 : 0);      // every third one, if it hardly moves at all. Not on a glass that shows 30 anyway
  }
  const wake = () => { idle = 0; Stage.rest(0); Stage.blank(0); };


  // ================================================================ the opponent's face
  /* One state object for whoever sits there. Moods have a length and fall back to how they feel about the page. While one of the films of BT.Go covers everything it writes in here itself, and we go on from there */
  const RANK = { idle: 0, think: 1, smug: 2, rattled: 3, hurt: 4, dread: 4.5, windup: 5, attack: 6, roar: 7, crossed: 7.5, dying: 8 };
  const act = {
    boss: false, base: 'idle', until: 0, talk: 0, talkTo: 0, wrath: 0, next: null, glance: 0,
    /* flood: how far their color has come into the black and white room. load: how much of what is lit is meant for them */
    s: { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 120 }, lift: 0, beat: 0, flood: 0, load: 0, calm: false },
    /* How they feel while nothing happens. They have done the same sum as you: a red pencil is open that you have not seen, and they can hardly sit still. Much is lit and you hold: they sweat */
    get rest() {
      if (this.base !== 'idle' || seq || !fighting() || run.duel.over) return this.base; const lit = this.s.load; if (lit > 0.85) return 'dread'; if (odds.mortal) return 'smug'; if (lit > 0.4) return 'rattled';
      return odds.red.length && still > 0.8 ? 'smug' : 'idle';
    },
    seat(boss) { Object.assign(this, { boss, base: 'idle', until: 0, talk: 0, talkTo: 0, wrath: 0, next: null }); Object.assign(this.s, { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, lift: 0, flood: 0, load: 0 }); },
    /* a mood for a while; a longer or stronger one is not interrupted by a lesser */
    feel(mood, secs) {
      if (this.until > 0 && RANK[mood] < RANK[this.s.mood]) { if (RANK[mood] > 2) this.next = { mood, secs, t: now }; return; } this.next = null;      // first it hurts, then they notice what else you did
      if (this.s.mood !== mood || mood === 'attack' || mood === 'hurt') { this.s.mood = mood; this.s.moodT = 0; } this.until = secs;
    },
    must(mood, secs) { this.until = 0; this.feel(mood, secs); },
    /* it hurts, and how much is written on their face. again: the next link of a chain. They are still in it, and it only gets worse */
    flinch(tier, again) { this.s.hurt = clamp(0.35 + 0.16 * tier); const secs = 0.7 + 0.14 * tier; if (again && this.s.mood === 'hurt') this.until = Math.max(this.until, secs); else this.must('hurt', secs); },
    /* what the page makes them feel when nothing is happening */
    settle() {
      const D = run && run.duel; if (!D || D.over) return; this.base = D.omen && D.omen.in <= 1 ? 'windup' : !this.boss && !solo(D) && D.foe.hp < D.foe.hpMax * 0.3 ? 'rattled' : 'idle';
      this.wrath = this.boss ? (D.foe.phase - 1) / (R.TUNING.rounds[D.foe.subject] || R.TUNING.rounds.boss).length : solo(D) && D.foe.enraged ? 1 : 0;
    },
    lookAt(r, c) { const q = Board.at(r, c); if (q) this.watch(q.x, q.y); },
    /* a spot on the glass */
    watch(x, y) { const v = Stage.view; this.s.look = { x: (x - v.cx) / v.s, y: (y - v.desk) / v.s }; },
    /* Your turn. They watch your thumb, what is lit, the GO! button, and they cannot help looking at the square they need */
    gaze(dt) {
      if (thumb && thumb.kind === 'page') return this.watch(thumb.x, thumb.y); if (seq || !fighting() || run.duel.over || (this.glance -= dt) > 0) return; const x = Math.random(), L = odds.red, q = odds.lit && x < 0.4 && Hud.spot('go');
      this.glance = 0.7 + 1.5 * Math.random(); if (q) this.watch(q.x, q.y); else if (L.length && x < 0.8) { const c = L[Math.floor(Math.random() * L.length)]; this.lookAt(c.r, c.c); } else this.s.look = { x: 40 * (Math.random() - 0.5), y: 40 };
    },
    step(dt) {
      const s = this.s, D = run && run.duel, k = Math.min(Board.speed || 1, 1.5) * dt; if (D) s.hp = clamp(D.foe.hp / D.foe.hpMax); s.calm = !!Stage.calm; s.beat = s.calm ? 0 : Math.min(Cine.kit.beat(now).hit * (unlocked ? 0.8 : 0.35), s.beat + dt * 14);      // up in three or four frames: a nod that is there from one frame to the next is a hitch, twice a second
      /* black and white, until they are nearly finished: then one first color comes in (BT.Epic.colour), and with the last blow all of it. Not before it has been seen to land */
      if (!this.boss && D && mode === 'page') { const to = D.over === 'win' && (!seq || s.mood === 'dying') ? D.foe.boss && Scenes.sc.home || 1 : BT.Epic.colour(1 - shownHp / D.foe.hpMax); s.flood += clamp(to - s.flood, -dt * 6, dt * (s.calm ? 9 : 1.4)); }
      if (Go.covers) return; s.moodT += k; if (this.until > 0) { this.until -= k; const q = this.next; if (this.until <= 0 && q && now - q.t < 1.1) { this.next = null; this.feel(q.mood, q.secs); } } if (this.until <= 0 && s.mood !== this.rest) { s.mood = this.rest; s.moodT = 0; }
      s.hurt = Math.max(0, s.hurt - dt * 1.9); this.talkTo = Math.max(0, this.talkTo - dt); this.talk += ((this.talkTo > 0 ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 14)); s.talk = this.talk;
      /* their hand lies in the margin of the page and stays there. It only lets go while your thumb needs the place, or for as long as you hold on to them: then you see more of them */
      const v = Stage.view, lift = thumb && thumb.kind === 'page' && (v.side ? !thumb.pen && thumb.x > v.hero[0] && thumb.x < v.hero[0] + v.hero[2] && thumb.y < v.hero[1] + v.hero[3] + 30 : thumb.y < v.desk + 70) ? 1 : 0; s.lift += (lift - s.lift) * (1 - Math.exp(-dt * 13)); if (Math.abs(lift - s.lift) < 0.01) s.lift = lift;
      const load = D && !D.over && odds.lit ? odds.load * (D.held ? 1 : 0.6) : 0; s.load += clamp(load - s.load, -dt * 6, dt * 2.4); if (mode === 'page') this.gaze(dt); if (boop.t < 0.8) this.watch(boop.x, boop.y);
      s.enraged += clamp(this.wrath - s.enraged, -dt * 2, dt * 1.6);
    },
  };
  let shownHp = 1;                                            // their health as far as somebody has seen it
  /* Every character tells the doodles where its eyes and its mouth are, in every frame. That is worth listening to: a stroke has to hit a face, and what they say comes out of a mouth */
  let anchors = null, heads = [], face = null, far = null, farAt = -9;
  if (BT.Doodles) {
    const put = BT.Doodles.draw; BT.Doodles.draw = (g, t, f) => {
      if (f && f.eyes && f.eyes.length && (!f.echo || f.echo === 'twin') && (g.canvas === Stage.canvas || g.canvas.glass)) {
        const m = g.getTransform(), d = Stage.view.dpr, at = (x, y) => ({ x: (m.a * x + m.c * y + m.e) / d, y: (m.b * x + m.d * y + m.f) / d }), k = Math.hypot(m.a, m.b) / d;
        if (!f.echo && (!anchors || f.eyes.length >= anchors.eyes.length)) anchors = { t: now, eyes: f.eyes.map((e) => Object.assign(at(e[0], e[1]), { r: e[2] * k })), mouth: at(f.mouth[0], f.mouth[1]), chin: at(f.chin[0], f.chin[1]), brow: at(f.brow[0], f.brow[1]), w: Math.max(f.brow[2], f.mouth[2]) * k };
        /* a ring round the forehead: its middle, how wide, and which way this head stands (whoever hangs upside down has it round the chin: that is his upper end). Some draw one face in two goes, and the twins have two heads, each with the other one's eyes behind her own */
        const T = f.top || f.brow, xs = f.eyes.slice(0, 2).map((e) => e[0]), up = m.d < 0 ? -1 : 1, r = Math.max(f.brow[2] * 1.42, T[2], (Math.max(...xs) - Math.min(...xs)) / 2 + f.eyes[0][2] * 1.15) * k, c = at(f.brow[0], f.brow[1]), q = at(f.chin[0], f.chin[1]); if (!heads.some((h) => Math.hypot(h.q.x - q.x, h.q.y - q.y) < r * 0.8)) heads.push({ c: up < 0 ? q : c, q, r, ax: m.a / d / k, ay: m.b / d / k, dx: up * m.c / Math.hypot(m.c, m.d), dy: up * m.d / Math.hypot(m.c, m.d) });
      } put(g, t, f);
    };
  }
  function findFace() {
    const a = anchors && now - anchors.t < 0.5 ? anchors : null; if (a) { const xs = a.eyes.map((e) => e.x), lo = Math.min(...xs), hi = Math.max(...xs), h = clamp(Math.abs(a.chin.y - a.brow.y) * 0.62, 46, 120); face = { x: (lo + hi + a.mouth.x) / 3, y: a.eyes[0].y * 0.6 + a.mouth.y * 0.4, w: Math.max(clamp(Math.max(a.w * 1.15, (hi - lo) * 0.95), 46, 130), h * 0.92), h, eyes: a.eyes, mouth: a.mouth }; } else face = null;
  }

  // ================================================================ drawing a frame
  /* Whoever sits there is in full colour, always. Nothing under the edge of the desk is painted for the room: the page lies there */
  const part = (what, g, fn) => Stage.part(g, fn, (e) => { const s = 'drawing ' + what + ' ' + (Scenes.id || ''); if (!trouble.some((x) => x.startsWith(s))) oops(s, e); });
  const black = (g) => { Stage.screen(g); g.fillStyle = INK; g.fillRect(0, 0, Stage.view.W, Stage.view.H); };
  /* the two halves of what is behind the page */
  const pane = (g) => { Stage.screen(g); g.beginPath(); g.rect(...Stage.view.hero); g.clip(); Stage.scene(g); };
  const drawRoom = (g, t) => { black(g); const sc = Scenes.sc; if (sc) part('the room of', g, () => { pane(g); (act.boss ? sc.world : sc.classroom)(g, t, act.s); }); };
  const drawThem = (g, t) => { const sc = Scenes.sc; if (!sc) return; anchors = null; heads = []; part('somebody:', g, () => { pane(g); wobbly(() => { Stage.scene(g); (act.boss ? sc.boss : sc.student)(g, t, act.s); }); }); };
  const drawBack = (g, t) => { drawRoom(g, t); drawThem(g, t); };
  const drawHand = (g, t) => { const sc = Scenes.sc, v = Stage.view; if (sc) part('the hand of', g, () => wobbly(() => { if (v.side) { Stage.screen(g); g.beginPath(); g.rect(...v.lip); g.clip(); } Stage.scene(g); (act.boss ? sc.bossHand : sc.studentHand)(g, t, act.s); })); };
  /* ON TWOS (the settings, Stage.twos). In a cartoon every drawing stays for two pictures of the film, and that makes twelve a second. Whoever wants it gets it for the one who sits there and their room. The page, the letters, the panel and whatever one writes stay on
     ones, or the pencil would be late. It is a look, and it is half of the work as well: a slow phone stays sharp for longer.
     What is on the glass is a sheet (far). The next one is painted behind it, the room in one frame and they in the next, so that no frame has to do all of it. Their hand lies in front of the page and has a sheet of its own (near). Every sheet begins in the corner of the
     glass, as the glass does, and ends where they end. glass: whoever listens where the faces are (here and in go.js) takes a sheet for the glass itself */
  const BEAT = 1 / 12, two = { far: null, next: null, near: null, held: 0, half: false, gap: 1 / 60, at: -9, told: {} };
  const noTwos = () => { Ink.drop(two.far, two.next, two.near); two.far = two.next = two.near = null; two.half = false; };
  const till = (r) => { const d = Stage.view.dpr, c = Stage.canvas; return [Math.min(c.width, Math.ceil((r[0] + r[2]) * d)), Math.min(c.height, Math.ceil((r[1] + r[3]) * d))]; };
  const sheets = () => { const v = Stage.view; return [till(v.hero), till(v.side ? v.lip : [0, 0, v.W, v.hero[1] + v.hero[3] + v.W * 0.75])]; };      // upright nobody has a hand that hangs further over the page than that (tools/twos.mjs)
  const lay2 = (g, c) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore(); };
  function onTwos(t) {
    const q = two, s = act.s, k = q.told, dt = t - q.at; q.at = t; if (dt > 0 && dt < 0.25) q.gap += (dt - q.gap) * 0.2; q.held++;
    /* a new face, a blow, a finger that pokes them, another room, another glass: that is seen at once, and the count begins again */
    const fresh = !q.far || dt < 0 || dt > 0.25 || k.sc !== Scenes.sc || k.boss !== act.boss || k.mood !== s.mood || k.poke !== boop.at || k.view !== Stage.view || k.epoch !== Stage.epoch, every = Math.max(2, Math.round(BEAT / q.gap + 0.1)), slow = q.gap > 1 / 40;
    if (fresh) { const [a, b] = sheets(); [['far', a], ['next', a], ['near', b]].forEach(([n, [w, h]]) => { if (q[n] && q[n].width === w && q[n].height === h) return; Ink.drop(q[n]); q[n] = Ink.canvas(w, h); q[n].glass = true; }); Object.assign(k, { sc: Scenes.sc, boss: act.boss, mood: s.mood, poke: boop.at, view: Stage.view, epoch: Stage.epoch }); q.half = false; }
    else if (!q.half && q.held < (slow ? every : every - 1)) return;      // it is held. A phone that shows few pictures anyway has no frames to spread the work over, but it holds every second one at least
    const g = q.next.getContext('2d'); if (!q.half) { drawRoom(g, t); if (!fresh && !slow) { q.half = true; return; } }
    drawThem(g, t); const h = q.near.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, q.near.width, q.near.height); drawHand(h, t); [q.far, q.next] = [q.next, q.far]; q.half = false; q.held = 0;
  }
  /* on twos as well, in a pinch: on a phone that is out of breath every other frame is the one we already have */
  function drawFar(g, t) {
    if (Stage.twos) { onTwos(t); black(g); lay2(g, two.far); return; } if (two.far) noTwos();
    if (!Stage.extras.twos || boop.t < 0.6) { if (far) { Ink.drop(far); far = null; } return drawBack(g, t); } const c = Stage.canvas; if (!far || far.width !== c.width || far.height !== c.height) { if (far) Ink.drop(far); far = Ink.canvas(c.width, c.height); far.glass = true; farAt = -9; }
    if (t - farAt > 0.03 || t < farAt) { farAt = t; drawBack(far.getContext('2d'), t); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(far, 0, 0);
  }
  const drawNear = (g, t) => { if (Stage.twos && two.near) lay2(g, two.near); else drawHand(g, t); };
  /* When a film covers everything nobody else draws the room, them or the page */
  function drawPage(g, t, dt) {      // whoever explains something waits until they have finished talking (words)
    if (!Go.covers) {
      drawFar(g, t); findFace(); const side = Stage.view.side; if (side && !Go.hand) drawNear(g, t);      // across the page lies beside them: their hand is on the desk in front of them and never on the paper
      Board.draw(g, t, dt); if (!side && run && run.toy && UI.tutor && !Go.busy) UI.tutor.lesson(g, dt, run, explains(), tent && tent.pen, face); if (!side && !Go.hand) drawNear(g, t); Board.over(g, t);
    }
    drawDizzy(g, dt); Hud.draw(g, t, dt); Go.draw(g, t, dt); if (UI.tutor && run && run.toy) { if (Go.busy || Go.covers) UI.tutor.lesson(g, dt, run, 'gone'); else { if (Stage.view.side) UI.tutor.lesson(g, dt, run, explains(), tent && tent.pen, face); UI.tutor.point(g); } } else if (UI.tutor) UI.tutor.draw(g, dt, run, ready() && !thumb && now > words && !(tent && !tent.q), tent && tent.pen); if (word) drawWord(g, dt);
  }
  /* Kindergarten: may he say something new? (UI.tutor.lesson) */
  const explains = () => (seq ? (seq.big ? 'gone' : 'busy') : UI.open || Cine.active || !run.duel || !(finish || run.duel.over) || (tent && !tent.q) ? 'busy' : 'free');
  function heardIt() { if (!UI.tutor.read || !ready()) return; sfx('tap', { vol: 0.5 }); const ev = R.teach(run); save(); after(ev); }
  /* a sound they make, written on the glass */
  let word = null;
  /* over their heads, where everybody looks who wonders why nothing comes */
  const crown = (w, b) => { const f = face || { x: Stage.view.cx, y: Stage.view.y0 - 60, h: 60 }; return [clamp(f.x, b[0] + w + 6, b[0] + b[2] - w - 6), Math.max(b[1] + 62, f.y - f.h * 1.6)]; };
  const overhead = (text) => { const b = Stage.view.hero, w = BT.Type.width(text, 23) / 2 + 12, [x, y] = crown(w, b); word = { text, x, y, home: [x, y], t: 0, dur: 1.35, size: 23, label: w, over: b, fill: '#f3ecdc', col: INK }; };
  /* what hangs over their head: a film may still be coming to rest, so for the first moment it goes where the head goes. And it stays out of the way of what they say: to the side that is nearer, and where there is no room there, up to their name: never down over the face */
  function hang(w, dt) {
    const b = w.over, q = Hud.bubble, a = w.label + 8, k = w.t < 0.06 ? 1 : 1 - Math.exp(-dt * 24); if (w.t < 0.5 && face) w.home = crown(w.label, b); let [x, y] = w.home;
    if (q && x + a > q[0] && x - a < q[0] + q[2] && y + 10 > q[1] && y - 34 < q[1] + q[3]) { const to = [q[0] - a, q[0] + q[2] + a].filter((v) => v > b[0] + a - 4 && v < b[0] + b[2] - a + 4).sort((u, v) => Math.abs(u - x) - Math.abs(v - x)); if (to.length) x = to[0]; else y = Math.max(b[1] + 46, q[1] - 12); }
    w.x += (x - w.x) * k; w.y += (y - w.y) * k;
  }
  /* Too dizzy to write: stars go round the head from the blow on, through the turn they lose and all of your next one, until they take up the pencil again (the owner's wish). While everything rests the rules know that (reeling), while a turn is being shown its events say it (feel, think). Behind the head there are none */
  const dizzy = { on: false, u: 0, told: null }, reeling = (D) => !!D && !D.over && D.away !== undefined && D.turn - D.away <= 1;
  function drawDizzy(g, dt) {
    const D = run && run.duel; if (!seq) dizzy.on = reeling(D); const on = dizzy.on && !!D && !D.over; dizzy.u = clamp(dizzy.u + (on ? dt * 6 : -dt * 4)); if (dizzy.u <= 0 || !face || Go.covers || act.s.mood === 'dying') return;
    const spin = act.s.calm ? 0.6 : now * 3, brim = Stage.view.top + 23 * Stage.view.z; Stage.screen(g); g.save(); g.beginPath(); g.rect(...Stage.view.hero); g.clip(); g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = '#ffc914';
    for (const h of heads) {
      const rx = h.r * (on ? 1 : 1.35 - dizzy.u * 0.35), ry = h.r * 0.24, z = Math.max(8, h.r * 0.19) * dizzy.u;      // the front of the ring runs along the forehead, over the eyes and not across them. When it is over they fly off
      for (let n = 0; n < 5; n++) {
        const w = spin + n * Math.PI * 0.4, d = Math.sin(w), s = z * (0.74 + 0.26 * d) * clamp((d + 0.35) * 4); if (s < 1) continue; const u = Math.cos(w) * rx, e = (d - 1) * ry, x = h.c.x + h.ax * u + h.dx * e, y = Math.max(brim + s, h.c.y + h.ay * u + h.dy * e);      // on a small phone a high forehead is behind the sentence under their name, and the stars stay below it
        g.beginPath(); for (let i = 0; i < 10; i++) { const a = w * 0.7 + n + i * Math.PI / 5, l = i % 2 ? s * 0.46 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * l, y + Math.sin(a) * l); } g.closePath(); g.lineWidth = Math.max(2.4, s * 0.34); g.stroke(); g.fill();
      }
    }
    g.restore();
  }
  function drawWord(g, dt) { const w = word, u = clamp((w.t += dt) / (w.dur || 0.7)); if (u >= 1) { word = null; return; } if (w.over) hang(w, dt); const z = (w.size || 32) * (u < 0.86 ? ease.outBack(clamp(w.t * 8)) : (1 - u) * 7), s = (x, y, c) => BT.Type.text(g, w.text, x, y, z, c, { align: 'center', dry: false }); if (z < 2) return; Stage.screen(g); g.translate(w.x, w.y - 16 * u); if (w.label) { const k = z / w.size; g.save(); g.scale(k, k); Hud.scrap(g, w.label * 2 + 6, w.size * 1.5, w.fill, 14); g.restore(); s(0, 0, w.col); return; } const [out, col] = w.ink ? ['#fffaf0', INK] : [INK, '#fffaf0']; [[-2.4, 0], [2.8, 0], [0, -2.4], [0, 3], [-1.8, -1.8], [2, 2]].forEach(([x, y]) => s(x, y, out)); s(0, 0, col); }


  /* The way in. The map ends in the light that comes out of the room, and the light turns out to be the page: it whips away, and class has begun */
  let door = null;                                            // the page is still in front of the room, and behind it the room is being put together
  /* steps: whoever sits there, the page, the strip, and after them whatever the first picture still needs, a little a frame. The first picture itself is painted behind the page as well: it is
     the slow one. frame() asks for it, whether there is a page to be seen or not. Four tenths of a second at most (what is missing then is painted together with the first picture, nobody sees that either), and only a few frames if the room
     was ready when somebody knocked. Nobody minds a page that rules itself; everybody minds one that stands still */
  function atDoor() {
    const d = door, t0 = performance.now(), full = () => performance.now() - t0 > 20;      // a quick phone does all of it in one frame
    while (d.steps.length) { try { d.steps.shift()(); } catch (e) { door = null; d.bad(e); return; } if (full()) return; }
    try { if (!d.list) d.list = Scenes.least(act.s); if (d.list.length && !full()) Ink.toil(d.list, 24); } catch (e) { oops('behind the door', e); d.list = []; }
    if (d.list.length && t0 - d.from < 400) return;
    /* the paper on the desk and the panel have large pictures of their own: each of them gets a frame to itself, under the sheet */
    if (d.first === undefined) d.first = [Board, Hud]; if (d.first.length && mode === 'page') { try { d.first.shift().draw(Stage.g, now, 0); } catch (e) { oops('behind the door', e); } return; }
    if (!d.shown++) return; door = null; d.ok();
  }
  const PAD = '#f7f1e3';      // the paper of the pad on the desk
  function walkIn(P, boss, steps) {
    /* it is torn off: long waves, short ones and teeth, and below it the white inside of the paper, here more of it and there less */
    const n = 64, edge = Array.from({ length: n + 1 }, (_, i) => Ink.noise1(i * 0.28, 77) * 13 + Ink.noise1(i * 0.93, 31) * 6 + Ink.noise1(i * 2.7, 12) * 4), white = edge.map((_, i) => 6.5 + 7 * Math.abs(Ink.noise1(i * 0.37, 55)) + 3 * Ink.noise1(i * 1.9, 9)), dark = white.map((q, i) => q + 9 + 3 * Ink.noise1(i * 0.8, 90)); if (walked) { stats.doors.push(Math.round(performance.now() - walked)); walked = 0; }
    const from = performance.now(); let ruled = 0; const wipe = { dur: 0.42, draw(g, t, p) {
      const shut = !!door; if (shut) { wipe.u = p = 0; ruled = (performance.now() - from) / 1000; } if (Stage.calm) { g.save(); g.globalAlpha = 1 - p; g.fillStyle = INK; g.fillRect(0, 0, Stage.view.W, Stage.view.H); g.restore(); return; }      // less motion: no sheet of white paper, the dark simply lets go
      const v = Stage.view; if (shut) { g.fillStyle = PAD; g.fillRect(0, 0, v.W, v.H); return rules(g, v, ruled); }
      /* the sheet without a knife: the paper down to its edge, the lines a little further, and the white and the dark along the edge hide where they end */
      const y = v.H * (1 - p * p * p * 1.25), Y = (i) => y + edge[i] + (i / n - 0.5) * 90 * (1 - p) - 60 * Math.sin(p * Math.PI) * Math.sin(i / n * Math.PI), E = []; for (let i = 0; i <= n; i++) E.push([i / n * v.W + (i === n ? 4 : i === 0 ? -4 : 0), Y(i)]);
      const sheet = () => { g.beginPath(); g.moveTo(-4, -4); g.lineTo(v.W + 4, -4); for (let i = n; i >= 0; i--) g.lineTo(E[i][0], E[i][1]); g.closePath(); }, along = (a, b, col) => { g.beginPath(); E.forEach(([x, q]) => g.lineTo(x, q + a)); for (let i = n; i >= 0; i--) g.lineTo(E[i][0], E[i][1] + (b[i] || b)); g.closePath(); g.fillStyle = col; g.fill(); };
      sheet(); g.fillStyle = PAD; g.fill(); rules(g, v, ruled + p * 0.42, E); along(5, dark, P.ink); along(0, white, '#fffdf6'); along(0, 1.2, '#d9c79c');
    } }; const open = steps ? new Promise((ok, bad) => { door = { steps, list: null, from, shown: 0, ok, bad }; }) : null; Cine.wipe(wipe); return open;
  }
  /* the light behind the door turns out to be the page, and this is the pad it is on: cream, faint rules, three holes on the left, and the black lines of the game, brushed. They shoot across one after the other, while the sheet is already being torn away. s: seconds since. E: the edge it has now, [[x, y], ...].
     Nothing is cut out with a clip: whatever lies on the sheet ends a little below the edge, and the white and the dark along it hide where */
  function rules(g, v, s, E) {
    const n = run && run.duel ? run.duel.size.rows : 3, side = v.W > v.H, k = side ? v.H / 480 : v.W / 400, w = 8.5 * k * Math.min(1, 4 / n), shoot = (i) => { const u = clamp((s + 0.05 - i * 0.045) / 0.14); return 1 - (1 - u) * (1 - u) * (1 - u); };
    const x0 = 42 * k, x1 = v.W - 12 * k, y0 = 20 * k, y1 = v.H - 16 * k, M = 64, at = (x) => { const q = clamp(x / v.W) * (E.length - 1), i = Math.min(E.length - 2, Math.floor(q)); return E[i][1] + (E[i + 1][1] - E[i][1]) * (q - i); }, there = (x, y) => !E || at(x) + 4 > y, low = E ? Math.min(...E.map((q) => q[1])) : 1e9;
    g.fillStyle = 'rgba(20,16,15,.17)'; g.beginPath(); for (let y = 24 * k; y < v.H; y += 22 * k) { if (y < low) { g.rect(0, y, v.W, k); continue; } let from = -1; for (let i = 0; i <= M; i++) { const on = i < M && there((i + 0.5) / M * v.W, y); if (on && from < 0) from = i; else if (!on && from >= 0) { g.rect(from / M * v.W, y, (i - from) / M * v.W, k); from = -1; } } } g.fill();
    g.fillStyle = INK; for (const q of [0.2, 0.5, 0.8]) { const y = v.H * q; if (!E || at(20 * k) > y + 4 * k) { g.beginPath(); g.arc(20 * k, y, 7 * k, 0, 7); g.fill(); } }
    /* a line of the brush: it begins thin, never runs quite straight, is never equally wide, and gets dry and thin at its end. down: y along, x across */
    const line = (id, across, from, to, a, down) => {
      if (a <= 0) return; let A = [], B = []; const flush = () => { if (A.length > 1) { g.beginPath(); A.concat(B.reverse()).forEach(([p, q]) => (down ? g.lineTo(q, p) : g.lineTo(p, q))); g.closePath(); g.fill(); } A = []; B = []; };
      for (let i = 0; i <= 40; i++) { const t = i / 40 * a, p = from + (to - from) * t, c = across + Ink.noise1(t * 3 + id * 5.3, 41) * w * 0.35, h = w * 0.5 * Math.min(1, 0.4 + t * 2.6, 0.12 + (a - t) * 5) * (1 + 0.3 * Ink.noise1(t * 11 + id * 3.1, 42)), e = Ink.noise1(t * 23 + id, 43) * w * 0.09; if (!(down ? there(c, p - 6) : there(p, c))) { flush(); continue; } A.push([p, c - h + e]); B.push([p, c + h + e]); } flush();
    };
    for (let i = 1, q = 0; i < n; i++) { line(i, x0 + (x1 - x0) * i / n, y0, y1, shoot(q++), true); line(i + 9, y0 + (y1 - y0) * i / n, x0 - 8 * k, x1, shoot(q++), false); }
  }
  Cine.pageWipe = walkIn;

  let covered = false, look = 0, caret = null;                // caret: the square the arrow keys are on
  const stats = { n: 0, turns: {}, doors: [], diary: [], ms: new Float32Array(600), gap: new Float32Array(600) };
  /* when the day got where, by the clock of the game. tools/play.mjs reads it: how long is the way from the last blow to the next decision? */
  const jot = (what) => { stats.diary.push([what, +now.toFixed(2)]); if (stats.diary.length > 400) stats.diary.shift(); };
  let lastFrame = 0, helped = false, usual = 4;                               // what drawing takes when nothing new has to be painted, script only, ms
  function frame(g, t, dt) {
    const t0 = performance.now(), made = Ink.made; now = t; Stage.unwind(g); relieve();
    setPace(dt); runTimers(dt); Light.step(dt); linger(); hover(); boop.t += dt; act.step(dt); feelMusic(dt); runNotes(dt); pulse(dt); mutter();
    /* a full screen of paper hides everything: let the phone rest */
    if (--look < 0) { look = 8; const l = UI.open && document.querySelector('#ui .layer.full:not(.leaving):not(.behind)'); covered = !!l && t0 - (l.since = l.since || t0) > 420; } if (!UI.open) covered = false;
    if (door) atDoor(); if (tent) { if (!run || tent.of !== run.duel || tent.of.over) tent = null; else if (!tent.q && tent.seen && ready()) ponder(); else tent.seen = true; }
    try {
      if ((!covered || wiped) && !Cine.frame(g, t, dt)) {
        if (mode === 'title') Cine.title(g, t, dt); else if (mode === 'stall') Cine.stall.draw(g, t, dt); else if (mode === 'page' && !(door && !door.shown)) drawPage(g, t, dt); else { Stage.screen(g); g.fillStyle = '#14100f'; g.fillRect(0, 0, Stage.view.W, Stage.view.H); }
      }
      Cine.over(g, t, dt); wiped = false;
    } catch (e) { const s = 'drawing ' + (Cine.active ? 'a cinematic' : mode) + ' ' + (Scenes.id || ''); if (!trouble.some((x) => x.startsWith(s))) oops(s, e); Stage.unwind(g); }
    /* What was painted ahead a frame ago is done by the graphics chip now, and nobody but the clock says how long that takes. If this frame came late, the next piece waits for one that has nothing else to do */
    const t1 = performance.now(), winded = helped && !covered && t0 - lastFrame > 26 && lastFrame > 0, extra = chores(dt, winded), scene = Cine.active; helped = !!extra; doze(dt, extra || winded);
    const end = performance.now(), mine = t1 - t0; if (Ink.made === made || extra) usual += (Math.min(mine, usual * 3 + 2) - usual) * 0.05; else Stage.spent(Math.max(0, mine - usual)); if (extra) Stage.spent(end - t1);      // pictures painted in passing, and on purpose
    stats.ms[stats.n % 600] = end - t0; stats.gap[stats.n % 600] = lastFrame ? t0 - lastFrame : 16; lastFrame = t0; stats.n++;
    /* what this frame was, for the governor */
    return covered ? (extra ? 'own' : 'blank') : scene ? 'film' : mode === 'dark' || mode === 'title' ? 'own' : 'work';
  }
  // ================================================================ the director
  /* seq: what is being shown, or null while the game waits for a thumb. hurry: how often somebody has tapped meanwhile. big: BT.Go has the stage */
  let seq = null;
  function setPace(dt) { const v = UI.prefs ? UI.prefs.speed : 1; Go.speed = v; Board.speed = Hud.speed = v * (seq ? [1, 2.4, 9][Math.min(2, seq.hurry)] : 1); if (seq) seq.time += dt; }
  /* a tap: get on with it. Twice: straight to the end. Nothing is lost */
  function hurry() { if (!seq) return; seq.hurry++; if (Go.busy) Go.rush(); }
  function drop() { if (seq) seq.dead = true; Go.clear(); seq = null; }
  /* what the picture is about while nobody does anything */
  function lamp() { const D = run && run.duel; Light.set(mode !== 'page' || !D || D.over ? 'flat' : D.choosing ? 'choose' : 'write'); }

  const FILM = { go: 'play', hit: 'play', his: 'theirs', phase: 'down', win: 'out' };                                      // these are told by BT.Go, each as a scene of its own. A hit without a GO! (a cushion, a metronome) is one as well
  const FLOW = new Set(['lit', 'plan', 'reel', 'pop', 'spark', 'candy', 'heart', 'more', 'kind', 'signs', 'trinket', 'pocket', 'pen', 'tape', 'foeheal', 'twist', 'skip']);      // nothing has to wait for these. Your turn begins when the page says so: whatever a boss has thrown at it has to be out of the way, and so does the last thing a gadget has done
  const ENDS = new Set(['turn', 'choose', 'page', 'his', 'phase', 'win', 'loss', 'omen', 'special']), his = (e) => (e.t === 'mark' && e.who === 'O' && e.src !== 'lead') || e.t === 'special', shaken = (e) => e.t === 'reel' || (e.t === 'plan' && e.src === 'hit');
  /* how far a scene goes: a GO! with all that comes back and goes off again, up to them reeling; three O's up to where they leave the page; the end of a round up to whatever comes next */
  function reach(list, i) {
    const t = list[i].t; let j = i + 1; if (t === 'his') { const k = list.findIndex((e, n) => n > i && e.t === 'clear' && e.who === 'O'); return k < 0 ? j : k + 1; } if (t === 'hit') { while (list[j] && list[j].t === 'hit') j++; return j; }
    while (j < list.length && !ENDS.has(list[j].t) && !his(list[j]) && !(t !== 'go' && list[j].t === 'go')) { if (shaken(list[j++]) && !(list[j] && shaken(list[j]))) break; } return j;
  }
  const tell = (e) => Promise.all([Board.play(e), Hud.play(e)]);

  /* A block of marks comes down as one. Signs that change with every single one of them are shown once, when it lies there */
  function inOne(list) {
    const out = [], block = (e, was) => !!e && !!was && e.t === 'mark' && was.t === 'mark' && e.src === was.src && !/^(hand|foe|lead)$/.test(e.src); let late = null;
    list.forEach((e, i) => { const was = out[out.length - 1]; if (e.t === 'signs' && block(list[i + 1], was)) { late = e; return; } if (late && !block(e, was)) { if (e.t !== 'signs') out.push(late); late = null; } out.push(e); }); if (late) out.push(late); return out;
  }

  /* o: opening (the first events of a fight), held (you have just pressed HOLD) */
  async function present(events, o = {}) {
    events = inOne(events);
    const me = (seq = { list: events, i: 0, hurry: 0, dead: false, time: 0, now: '', big: null, them: false, opening: !!o.opening, held: !!o.held, clean: 0 }); rest(null);
    while (me.i < events.length) {
      const e = events[me.i], how = FILM[e.t], j = how ? reach(events, me.i) : me.i + 1; me.now = e.t; if (how) await Board.shown(); if (me.dead) return false; if (how) await big(how, events.slice(me.i, j), me, events[j]); else await small(e, me); if (me.dead) return false; me.i = j;
    }
    const k = events.some((e) => e.t === 'win' || e.t === 'loss') ? 'last' : me.hurry ? 'hurried' : events.some((e) => e.t === 'his') ? "three O's" : events.some((e) => e.t === 'go') ? 'go' : me.held ? 'hold' : 'quiet'; if (!me.opening) (stats.turns[k] = stats.turns[k] || []).push(+me.time.toFixed(2));
    told = events.map((e) => e.t + (e.src ? ':' + e.src : '')).join(' '); seq = null; still = 0; weigh(); if (me.hurry > 1) truth(true); else { doubt = true; shownHp = run.duel.foe.hp; Hud.ask = !!run.duel.choosing; if (!/^(turn|choose)$/.test(events[events.length - 1].t)) Hud.weigh(); } act.settle(); lamp(); if (events.some((e) => e.t === 'more' || e.t === 'go') && !events.some((e) => e.t === 'turn')) still1(); return true;
  }
  /* something has given you more to write, and nobody else will do it: said when everything has come to rest */
  function still1() { const D = run.duel, v = Stage.view, n = D.left; if (D.over || D.choosing || n < 1) return; word = { text: n < 2 ? R.WORDS.fight.one : R.WORDS.put(R.WORDS.fight.more, { n }), x: v.pcx, y: (v.pt + v.pb) / 2, t: -0.25, dur: 1.5, size: 32, ink: true, label: 0, fill: '#1729b4', col: '#fffaf0' }; word.label = BT.Type.width(word.text, 32) / 2 + 15; }
  async function small(e, me) {
    if (e.t === 'say') return speak(e, me); if (his(e) && !me.them) { me.them = true; await think(e, me); if (me.dead) return; }
    if (e.t === 'omen' && !e.again) { talk(null); hushed = true; } if (e.t === 'reel' && e.src) { await Board.shown(); if (me.dead) return; } feel(e, me); const on = Board.play(e), shown = Promise.all([on, Hud.play(e)]); const next = me.list[me.i + 1]; if (/^(turn|choose)$/.test(e.t) || (FLOW.has(e.t) && (!next || (e.t === 'lit' && next.t === 'go')))) await guard(on, 5, 'event ' + e.t); else if (e.src === 'lead' || FLOW.has(e.t)) shown.catch((err) => oops('event ' + e.t, err)); else await guard(shown, 5, 'event ' + e.t); hushed = false; if (e.src === 'lead') await beat(0.09);
    if (e.t === 'loss') await beat(1); if (e.t === 'page' && me.opening && !act.boss) await beat(0.35);      // the sheet at the door is gone, and there they are: a moment for them alone
  }
  /* They write, and mostly at once: nothing changes but the page. If you have held they pay attention: their eyes go along your line before they make up their mind */
  async function think(e, me) {
    act.feel('think', 0.6); dizzy.on = false; const L = me.held && e.t === 'mark' ? run.duel.cells.filter((c) => c.m === 'X' && run.duel.lit.some((k) => k.replace(/^\D+/, '').split('.').includes(String(c.i)))).slice(0, 2) : []; if (me.held || e.t === 'special') Light.set('them');
    for (const c of L) { act.lookAt(c.r, c.c); await beat(0.1); if (me.dead) return; } if (e.r !== undefined) act.lookAt(e.r, e.c); await beat(L.length ? 0.05 : 0.1);
  }
  /* BT.Go tells a scene and says when each thing in it happens (stage.play). What it has not said when it is done is said at once, in its order */
  async function big(how, list, me, next) {
    me.big = how; me.them = false; me.last = !!next && /^(win|phase)$/.test(next.t); const told = new Set(), lost = how === 'theirs' && list.find((e) => e.t === 'loss'), play = (e) => { if (told.has(e) || me.dead) return; told.add(e); if (e.t === 'say') return speak(e, me); feel(e, me); return tell(e); };
    const stage = { run, act, boss: act.boss, solo: solo(run.duel), get face() { return face; }, hurry: () => me.hurry > 0 || me.dead, sfx, buzz, sting, shake: Stage.shake, then: next ? next.t : null, play, say: play };
    if (list[0].t === 'go') { Hud.ask = false; if (!list[0].k) act.must(odds.load > 0.35 ? 'dread' : 'rattled', 1.2); UI.lastSum = list[0]; } if (how === 'theirs') act.must('smug', 4);
    let film = null; try { film = Go[how](list.filter((e) => e !== lost), stage); } catch (err) { oops('Go.' + how, err); } if (film) await guard(film, 24, 'Go.' + how); list.filter((e) => e !== lost).forEach(play); me.big = null; if (lost && !me.dead) await small(lost, me);
  }
  /* a good blow leaves something on their face, and it stays there: glasses, a moustache, a tooth */
  function scrawl() { const D = BT.Doodles; if (!D) return; D.list = run.doodles = run.doodles || []; D.add((run.seed + run.taps * 37 + run.doodles.length * 11) >>> 0, 0.4); }
  /* what an event does to the face, the music and the phone in your hand */
  function feel(e, me) {
    switch (e.t) {
      case 'mark': if (e.who === 'O' || !thumb) act.lookAt(e.r, e.c); if (e.src === 'hand') buzz(8); break;
      case 'lit': if (e.fresh.length && !(me && me.big)) { heat = Math.min(0.5, heat + 0.04); buzz(14); } break;
      case 'turn': dizzy.on = reeling(run.duel); weigh(); act.settle(); lamp(); break;
      case 'choose': weigh(); act.settle(); Light.set('choose'); break;
      case 'hold': sfx('hold'); act.feel(odds.red.length ? 'smug' : 'think', 0.8); break;
      case 'go': heat = Math.min(0.55, heat + 0.08); break;
      case 'hit': shownHp = e.hp; act.flinch(e.tier, e.k > 0 || (me && me.hits > 0)); if (me) { me.hits = (me.hits || 0) + 1; me.clean = me.time + 0.6; } if (!(me && me.big)) buzz(12 + e.tier * 9); if (e.tier > 1 && !(me && me.last)) scrawl(); heat = Math.min(0.6, heat + 0.04 * e.tier); if (me && me.last) { if (A.duck) A.duck(0.95, 1.1); } else if (e.k > 0 || e.tier > 1) sting(e.k > 0 ? 'combo' : 'score'); break;      // after the last one nobody plays a note
      case 'reel': if (act.s.mood === 'hurt') act.until = Math.max(act.until, 0.7); else if (e.src) act.feel('rattled', 0.9); dizzy.on = true; break;      // too dizzy to write
      case 'skip': dizzy.on = e.why === 'dizzy'; overhead(R.WORDS.fight[e.why === 'dizzy' && dizzy.told !== run.duel.foe ? 'dizzy1' : e.why]); if (e.why === 'dizzy') dizzy.told = run.duel.foe; break;
      case 'his': dizzy.on = false; act.must('smug', 1.9); break;
      case 'hurt': buzz(40); act.feel('smug', 1); break;
      case 'heart': {
        if (e.delta > 0) sfx('heart_heal', { step: e.delta, vol: 0.6 }); else buzz(30);
        const q = (R.CONTRABAND || {})[e.src]; if (q && q.when === 'auto' && q.shout) { talk(null); quiet = now + 2; pause(0.3).then(() => mode === 'page' && Hud.band(q.name, q.shout)); }      // nobody has pressed anything, so somebody has to say why you are still here
        break;
      }
      case 'pop': case 'spark': if (!(me && me.big) && e.text) sfx('knack'); break;      // something of yours does something. In the middle of a GO! that is what the count is for
      case 'candy': sfx(e.delta > 0 ? 'candy_gain' : 'candy_lose', { vol: 0.6 }); if (e.delta < 0 && e.src === Scenes.id && Scenes.sc && Scenes.sc.paid) act.must('paid', Scenes.sc.paid); break;      // whoever has just been paid looks whether it is real
      case 'foeheal': shownHp = e.hp; sfx('bubble'); act.feel('smug', 1); break;
      case 'rub': case 'flip': case 'move': if (me && me.them) act.feel('smug', 1); break;
      case 'omen': Light.set('boss'); if (e.id !== Scenes.id) Scenes.give(e.id); act.settle(); act.feel('windup', 1.5); if (e.again) sfx('pencil_squeak', { vol: 0.6, pitch: -4 }); else sfx('special_warn'); break;      // again: it only follows you about
      case 'special': { const at = BT.Scenes[Scenes.id] && BT.Scenes[Scenes.id].attack; Light.set('boss'); act.base = 'idle'; act.must('attack', at ? at.dur || 0.9 : 0.8); sfx('special_fire'); sfx('atk_' + Scenes.id); heat = Math.min(0.6, heat + 0.12); break; }
      case 'pocket': if (e.used) sfx('pocket_' + e.id); break;
      case 'phase': dizzy.on = false; jot('phase'); heat = 0.5; act.s.hurt = 0; act.settle(); act.s.enraged = Math.max(act.s.enraged, act.wrath * 0.35); act.must('roar', 1.6); sting('phase'); sfx('phase_roar'); buzz([30, 40, 90]); break;
      case 'win': jot('won'); act.base = 'rattled'; act.must('dying', 60); sting('win'); buzz([20, 30, 60]); break;      // that is when they begin to go, each in his own way
      case 'loss': act.must(Scenes.sc && (Scenes.sc.moods || []).includes('win') ? 'win' : 'roar', 30); sting('loss'); buzz([60, 40, 120]); break;
    }
  }
  /* The picture has to equal the rules as soon as everything has come to rest (chores). If not, say so and put it right */
  let doubt = false, told = '';
  function truth(force) {
    const D = run.duel; if (!D || D.over) return; const bad = force ? [] : Board.wrong().concat(Hud.wrong ? Hud.wrong() : []); shownHp = D.foe.hp; doubt = false; if (bad.length) oops(`picture is wrong: ${bad.join('; ')} (after ${told})`);
    if (force || bad.length) { Board.sync(); Hud.sync(run); if (tent) tent.q = undefined; } Hud.ask = !!D.choosing;
  }

  /* who gets a word in. Taunts are cheap, warnings are not */
  const WEIGHT = { intro: 5, bossIntro: 6, telegraph: 6, enrage: 7, win: 7, last: 5, low: 3, wait: 1, special: 4, bigScore: 3, hit: 2, score: 1 };
  let spoke = { at: -9, w: 0 }, aside = null, lastWords = '', listening = null, hushed = false, quiet = -9;      // hushed, or until quiet: an announcement stands across the picture
  let words = -9; const talk = (line) => { words = line ? now + clamp(0.8 + line.length * 0.042, 1.5, 4) : now; if (line) { act.talkTo = clamp(line.length * 0.042, 0.8, 3.2); sfx('tap', { vol: 0.25, pitch: act.boss ? -9 : -2 }); } return Hud.say(line, { mouth: face && face.mouth, face }); };
  function speak(e, me) {
    if (run && run.toy) return;      // he has a sheet of his own (UI.tutor.lesson)
    if (e.key === 'defeat') { lastWords = e.line; return; }          // kept for when they are themselves again
    const w = WEIGHT[e.key] || 2; if (!e.line || (me.hurry && w < 5) || (now - spoke.at < 2.6 && w <= spoke.w)) return;
    if (hushed || now < quiet || (me === seq && me.big)) { if (!aside || w >= aside.w) aside = { e, me, w }; return; }      // not while there is a face to look at: a second later it is just as funny
    spoke = { at: now, w }; talk(e.line);
  }
  function mutter() { const a = aside; if (!a || hushed || now < quiet || (a.me === seq && (seq.big || seq.clean > seq.time))) return; aside = null; if (!a.me.dead && mode === 'page') speak(a.e, a.me === seq ? a.me : {}); }
  /* a line nobody may miss. A tap moves on */
  async function hear(line, max = 6) {
    if (!line) return; const tap = new Promise((ok) => { listening = () => { listening = null; ok(); }; }); talk(line); await Promise.race([tap, pause(clamp(0.8 + line.length * 0.042, 1.5, max))]); listening = null; talk(null);
  }
  /* slips of paper wait their turn, and never land on something you are reading */
  let notes = [], hush = 0;
  function runNotes(dt) { if (hush > 0) { hush -= dt; return; } if (!notes.length || mode !== 'page' || UI.open || Cine.active || listening || seq || thumb || !finish || (Stage.view.side && UI.peek.on)) return; UI.star(notes.shift()); hush = 3.1; }

  // ================================================================ the thumb
  let thumb = null, aim = null, queued = null, finish = null;   // pointer, gadget being aimed, a button kept for later, how a duel ends
  const LOOK = 0.5, REST = 0.45, SAY = Object.assign({ look: 'TAP A SQUARE', poke: ['BOOP'] }, (R.WORDS.fight || {}).finger);
  const ready = () => mode === 'page' && !!finish && !seq && !UI.open && !Cine.active && !!run.duel && !run.duel.over, alive = () => mode === 'page' && !!finish && !!run && !!run.duel && !run.duel.over && !UI.open && !Cine.active;
  /* the square a mouse or the arrow keys are on: four corners, and no promises */
  function rest(c) { Board.caret(c && ready() ? { r: c.r, c: c.c } : null); }
  /* kept for later: {go} {hold} {use, drop, pocket}. A square needs no keeping: the mark lies there in pencil while the show goes on (tent) */
  function keep(q) { queued = q; }
  /* A finger stays on HOLD: the red pencils jump, and after a moment HOLD and GO! say in whole sentences what they are about to do. Letting go of them does nothing then */
  function linger() {
    const T = thumb; if (!T || aim || T.kind === 'page') return;
    const on = Hud.resting; if (T.warn && on !== 'hold') warn(T, false); if (!/^(go|hold|sum)$/.test(on || '') || !ready()) return;
    if (on === 'hold' && !T.warn && now - T.t > 0.16) warn(T, true); if (T.look || now - T.t < REST) return; T.look = true; const say = Hud.tell(on); if (say && UI.peek) { UI.peek(run, say); buzz(6); }
  }
  function warn(T, on) { T.warn = on; Board.threat(on); }
  /* A mouse needs no finger that stays: what lies under it and can be clicked says so, and if it rests on something you carry the small card comes by itself (UI.peek, without its button: that is what the click is for). On HOLD the red pencils jump */
  const mouse = { on: null, t: 0, card: null, threat: false, look: '' };
  function point(x, y) {
    const z = alive() && !aim ? Hud.under(x, y) : null, look = z || (alive() && (may(Board.hit(x, y)) || (aim && Board.hit(x, y)))) ? 'pointer' : 'default'; if (look !== mouse.look) Stage.canvas.style.cursor = mouse.look = look;
    if ((z && z.key) === (mouse.on && mouse.on.key)) return; unpoint(); mouse.on = z; mouse.t = now;
  }
  function unpoint() { if (mouse.card && UI.peek.on && UI.peek.hovers !== false) UI.peek.hush(); if (mouse.threat) Board.threat(false); mouse.on = mouse.card = null; mouse.threat = false; }
  function hover() {
    const q = mouse.on; if (!q || thumb || aim || mouse.card || !ready()) return; if (q.kind === 'hold' && !mouse.threat && now - mouse.t > 0.16) { mouse.threat = true; Board.threat(true); }
    if (now - mouse.t < 0.35 || !UI.peek || UI.peek.on || !/^(knack|pocket|mark)$/.test(q.kind) || (q.kind === 'mark' && q.id === 'x')) return; mouse.card = UI.peek(cardOf(q), q.kind === 'knack' ? { trinket: q.id } : q.kind === 'pocket' ? { pocket: q.id } : { mark: q.id }, { hover: true, use: false }) || true;
  }

  /* a tap on a mark that can do something: what was it again? Nothing stops for that (UI.peek) */
  const reads = (r, c) => { const D = run.duel, q = D.cells.find((x) => x.r === r && x.c === c); if (!q || !q.k || q.k === 'x' || !UI.peek || (q.m === 'X' && !R.MARKS[q.k])) return false; UI.peek(run, q.m === 'X' ? { mark: q.k } : { foe: D.foe.subject, o: q.k }); return true; };
  /* nobody writes there */
  function refuse(c) { if (reads(c.r, c.c)) return; if (run.duel.choosing) nag(); else Board.deny(c.r, c.c); }
  /* What lies there in pencil is written, for good. 'go' and 'hold' do what they do at once, and all of it is one scene; 'write' leaves it at that. If the dice have thought of something else meanwhile, the rules have the last word */
  function commit(how) { const ev = ink(), then = how === 'go' && R.canGo(run) ? R.go(run) : how === 'hold' && R.canHold(run) ? R.hold(run) : []; after(flow(ev, then), { held: how === 'hold' && then.length > 0 }); }
  function ink() {
    const { r, c } = tent, saved = dream(tent).red.length < reds(run.duel).length, ev = R.place(run, r, c); tent = null; if (!ev.length) Board.rest(null); else if (saved) { act.must('rattled', 1.1); heat += 0.05; } return ev;      // saved: that is where they wanted to go
  }
  /* nobody is asked whether HOLD or GO! if that has been answered already */
  const flow = (ev, then) => (then.length && !run.duel.choosing ? ev.filter((e) => e.t !== 'choose') : ev).concat(then);
  let pressed = -9;                                           // when somebody last pressed GO!. A thumb that hammers it does not want to read how the sum came about
  function go() {
    pressed = now; if (!alive()) return; const on = tent ? dream(tent).go : R.canGo(run); if (seq) { if (on) keep({ go: true }); hurry(); return; } if (!on) { sfx('deny', { vol: 0.5 }); if (tent) Hud.nudge(); return; }
    stopAim(); keep(null); UI.toast.clear(); Hud.ask = false; buzz(18); if (tent) commit('go'); else after(R.go(run));
  }
  /* HOLD, and in the same place WRITE: if nothing is lit there is nothing to hold. Asleep it says what is missing */
  function hold() {
    if (!alive()) return; const on = !!tent || R.canHold(run); if (seq) { if (on) keep({ hold: true }); hurry(); return; }
    if (!on) { const v = Stage.view; sfx('deny', { vol: 0.4 }); Board.nudge(); word = { text: SAY.look, x: v.pcx, y: (v.pt + v.pb) / 2, t: 0, dur: 1.1, size: 30, ink: true }; return; }
    stopAim(); keep(null); UI.toast.clear(); Hud.ask = false; buzz(8); if (tent) commit(dream(tent).hold ? 'hold' : 'write'); else after(R.hold(run), { held: true });
  }
  /* your mark is down and somebody touches the page. That is no answer: GO! and HOLD jump */
  function nag() { sfx('deny', { vol: 0.4 }); if (Hud.nudge) Hud.nudge(); }
  async function after(events, o) {
    if (!events.length) return; save(); const mine = finish; dreams.all.clear(); Hud.dream(null, true); if (tent) { if (may(tent)) { tent.q = undefined; Board.rest(tent); } else { tent = null; Board.rest(null); } }      // the page is another one: what lies there in pencil may stay if its square is still free
 if (!(await present(events, o)) || !finish || finish !== mine) return;      // they may have left meanwhile
    if (run.duel.over) { keep(null); finish('over'); return; } save(); next();
  }
  /* your turn. If you have been quicker than the show, what you wanted happens now */
  function next() {
    const q = queued; keep(null); if (!ready()) return; Hud.land(); if (caret) rest(caret); if (!q) return; if (q.use) useGadget(q.use, q.drop, q.pocket); else if (q.go) { if (tent || R.canGo(run)) go(); } else if (tent || R.canHold(run)) hold();
  }

  /* Them, or anything they have on their side of the desk. Touching it is no move. They give like a pudding, look at the finger and make a face, and whoever keeps at it gets to hear a word about it */
  const boop = { t: 9, n: 0, at: -9, x: 0, y: 0 };
  function tickle(x, y) {
    const S = SAY.poke; boop.n = now - boop.at < 2.4 ? boop.n + 1 : 0; Object.assign(boop, { t: 0, at: now, x, y }); act.next = null; act.must(['rattled', 'smug', 'rattled', 'think'][boop.n % 4], 0.8); sfx('bubble', { pitch: Math.min(9, boop.n * 2) }); buzz(6);
    word = { text: S[boop.n % S.length], x: clamp(x, 60, Stage.view.W - 60), y: Math.max(Stage.view.top + 74, y - 34), t: 0 };
  }
  /* what they are drawn with while they wobble: every part of them asks the stage where it is, so the stage gives */
  function wobbly(draw) {
    if (boop.t > 0.6 || Stage.calm) return draw(); const a = Math.exp(-boop.t * 6.5) * Math.cos(boop.t * 27), was = Stage.scene; Stage.scene = (g) => { const v = was(g); g.scale(1 + 0.045 * a, 1 - 0.075 * a); return v; }; try { return draw(); } finally { Stage.scene = was; }
  }

  // ---------------------------------------------------------------- gadgets
  /* Contraband is aimed the same way. It comes out of a pocket and does not go back in. aim: { id, pocket, first }
     Some things want a lit line, and it may be that only the mark in pencil lights it. Then they can be used all the same, and it is written first, in the same scene (first). card: the day in which that can be read on their card */
  const written = () => { const q = tent && dream(tent); if (!q || !q.go) return null; if (q.then === undefined) { const to = R.imagine(run).run; R.place(to, tent.r, tent.c); q.then = R.turnOf(to) ? to : null; } return q.then; };
  function targetsOf(id, pocket) { const ask = (q) => (pocket ? R.pocketTargets(q, id) : R.targets(q, id)), list = ask(run), to = written(), more = to ? ask(to) : list; return more.length > list.length ? { list: more, first: true, card: to } : { list, first: false, card: run }; }
  const bare = (q) => !Object.keys(q).length, cardOf = (a) => (a.id && /^(knack|pocket)$/.test(a.kind) && ready() ? targetsOf(a.id, a.kind === 'pocket').card : a.kind === 'sum' && tent && tent.q ? tent.q.run : run);
  function use(id, pocket, t, first) { const ev = first && tent ? ink() : []; after(flow(ev, pocket ? R.usePocket(run, id, t) : R.gadget(run, id, t))); }
  function useGadget(id, drop, pocket) {
    if (seq) { keep({ use: id, drop, pocket }); hurry(); return; } if (!ready()) return; const { list, first } = targetsOf(id, pocket);
    if (!list.length) { sfx('deny'); Hud.play({ t: 'pop', id, text: 'not now' }); stopAim(); return; } if (list.length === 1 && bare(list[0])) { stopAim(); use(id, pocket, list[0], first); return; }
    if (aim && aim.id === id && !drop) { stopAim(); return; } startAim(id, pocket, list, first); if (drop) fire(Board.pick(drop.x, drop.y, drop.x, drop.y));
  }
  function startAim(id, pocket, list, first) { if (aim && aim.id === id) return; rest(null); aim = { id, pocket: !!pocket, first }; Board.targets(list, { id }); Hud.armed = id; sfx('hover'); }
  function stopAim() { if (!aim) return; aim = null; Hud.armed = null; Board.targets(null); }
  function fire(target) { if (!target || !aim) return false; const { id, pocket, first } = aim; stopAim(); use(id, pocket, target, first); return true; }

  // ---------------------------------------------------------------- pointer
  const at = (e) => [e.clientX - Stage.view.left, e.clientY], same = (a, b) => !!a && !!b && a.r === b.r && a.c === b.c;
  function down(e) {
    if (!e.isPrimary || e.button > 0) return; const [x, y] = at(e); if (listening) { listening(); return; } if (mode !== 'page' || UI.open) return;
    unpoint(); if (run && run.toy && UI.tutor.tap && ready() && !onMenu(x, y)) return heardIt(); if (word && word.ink) word = null; if (!finish && !seq) brisk = true; try { Stage.canvas.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    if (finish && Hud.press(x, y)) { thumb = { kind: 'hud', x, y, t: now, stray: performance.now() - (UI.shutAt || -1e9) < 300 }; return; }      // stray: a card has just gone from under this finger
    /* The mark is there before the finger is gone again (pencil), also while the last one is still being shown: then the show gets a move on. While a big moment runs a finger only hurries it */
    const c = Board.hit(x, y), pen = !!c && !aim && alive() && !(seq && seq.big), on = pen && may(c); thumb = { kind: 'page', x, y, x0: x, y0: y, t: now, c, early: !!seq, pen, over: on && same(c, tent) }; caret = null; rest(null); UI.toast.clear();
    if (on && !thumb.over) pencil(c); if (seq && !(on && seq.hurry)) hurry();
  }
  function move(e) {
    if (!e.isPrimary) return; const [x, y] = at(e); if (!thumb) { if (e.pointerType === 'mouse') point(x, y); if (e.pointerType === 'mouse' && ready()) { const c = Board.hit(x, y); if (!caret) rest(may(c) && !same(c, tent) && !aim ? c : null); act.watch(x, y); } return; } thumb.x = x; thumb.y = y;
    if (thumb.kind === 'hud') { const a = Hud.drag(x, y); if (a && a.id && ready() && !aim) { const pocket = !run.trinkets.includes(a.id), { list, first } = targetsOf(a.id, pocket); if (list.length && !bare(list[0])) startAim(a.id, pocket, list, first); } return; }
    /* a finger that slides takes the mark along, over every square that is free */
    if (!thumb.pen || aim || !alive() || (seq && seq.big) || (!thumb.slid && Math.hypot(x - thumb.x0, y - thumb.y0) < 16)) return; const c = Board.hit(x, y); thumb.slid = true; if (may(c) && !same(c, tent)) pencil(c);
  }
  function up(e) {
    if (!e.isPrimary || !thumb) return; const [x, y] = at(e), T = thumb; thumb = null; if (T.kind === 'hud') { if (T.warn) warn(T, false); const a = Hud.release(x, y); if (T.look || (T.stray && ((a && a.kind === 'go') || onGo(x, y)))) return; if (seq && (!a || a.kind === 'sum') && onGo(x, y)) return go(); if (!a && aim) stopAim(); onHud(a); return; }
    const c = Board.hit(x, y), still = Math.hypot(x - T.x0, y - T.y0) < 16 || same(c, T.c); if (T.early || seq || !ready()) return;
    if (aim) { if (fire(Board.pick(T.x0, T.y0, x, y))) return; if (Board.grab) sfx('hover'); else if (!c && !T.c) stopAim(); else sfx('deny', { vol: 0.5 }); return; }      // grab: it takes two taps, and that was the first: this one, and where to?
    if (!still || T.slid) return; if (!T.c) { if (atThem(x, y)) tickle(x, y); return; } if (!may(T.c)) return refuse(T.c);
    if (T.over && tent && now - T.t < LOOK && now - tent.at > 0.35) pencil(null);      // a tap on it takes it away. Not a finger that has only looked, and not the second half of a double tap
  }
  const onMenu = (x, y) => { const q = Hud.spot('menu'); return !!q && Math.abs(x - q.x) < q.w / 2 + 8 && Math.abs(y - q.y) < q.h / 2 + 8; };
  const atThem = (x, y) => { const v = Stage.view, [a, , w] = v.hero; return y < v.foot && x >= a && x <= a + w; };
  /* GO!, and again: the button may still be asleep when the thumb is there already */
  const onGo = (x, y) => { const q = Hud.spot('go'); return !!q && Math.abs(x - q.x) < q.w / 2 + 6 && Math.abs(y - q.y) < q.h / 2 + 6; };
  function cancel() { if (thumb && thumb.warn) warn(thumb, false); thumb = null; Hud.release(-1e4, -1e4); rest(null); }
  async function onHud(a) {
    if (!a || !finish || !run.duel) return; if (a.kind === 'menu' && run.toy) return finish('skip'); if (a.kind === 'go') return go(); if (a.kind === 'hold') return hold(); if (a.kind === 'sum' && now - pressed < 1.6) { pressed = now; return; }
    if (a.kind === 'mark') { const k = a.id || run.duel.hand.find((q) => q); if (seq && tent) return hold(); if (k && k !== 'x' && UI.peek) UI.peek(run, { mark: k }); else hold(); return; }
    if (a.kind === 'use' || (a.kind === 'pocket' && a.x !== undefined)) return useGadget(a.id, a.x === undefined ? null : a, a.kind === 'pocket'); if (aim) { const was = aim.id; stopAim(); if (was === a.id) return; }
    if (a.kind === 'chart') return chart(); const r = await UI.handle(a, cardOf(a)); if (r && r.leave && finish) finish(r.leave); else if (r && (r.kind === 'use' || r.kind === 'pocket')) useGadget(r.id, null, r.kind === 'pocket');
  }

  // ---------------------------------------------------------------- keyboard: arrows walk the page, Enter is a tap on that square, G is GO!, H is HOLD (or WRITE, and then W does it as well), M is the map
  /* what is on it, for somebody who only hears it */
  function tellSquare({ r, c }) { const D = run.duel, q = D.cells[r * D.size.cols + c], W = R.WORDS.hud.tent; UI.live(R.WORDS.put(W.at, { r: r + 1, c: c + 1 }) + ' ' + (q.m === 'X' ? W.x : q.m ? W.o : q.shut ? W.shut : D.plan.includes(q.i) ? W.red : W.free)); }
  function key(e) {
    if (UI.open || Cine.active || e.metaKey || e.ctrlKey || e.altKey) return; const press = /^(Enter| )$/.test(e.key), eat = () => e.preventDefault();
    if (e.defaultPrevented) return;      // a sheet has closed with it already
    if (listening && (press || e.key === 'Escape')) { eat(); listening(); return; } if (mode !== 'page' || !finish || !run.duel) return;
    if (run.toy && UI.tutor.tap && ready() && e.key !== 'Escape') { if (press) { eat(); heardIt(); } return; } const el = document.activeElement, free = !el || el === document.body || el === Stage.canvas, d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], D = run.duel;
    if (e.key === 'Escape') { eat(); if (aim) stopAim(); else onHud({ kind: 'menu' }); return; }
    if (d) { eat(); if (!free) el.blur(); if (seq) return; caret = caret ? { r: clamp(caret.r + d[0], 0, D.size.rows - 1), c: clamp(caret.c + d[1], 0, D.size.cols - 1) } : { r: D.size.rows >> 1, c: D.size.cols >> 1 }; rest(caret); tellSquare(caret); return; }
    if (/^m$/i.test(e.key)) { eat(); return chart(); } if (!free) return; if (/^g$/i.test(e.key)) { eat(); return go(); } if (/^[hw]$/i.test(e.key)) { eat(); return hold(); }
    if (!press) return; eat(); if (seq) return hurry(); if (!caret) return; if (aim) { const q = Board.at(caret.r, caret.c); fire(Board.pick(q.x, q.y, q.x, q.y)); } else if (may(caret)) pencil(same(caret, tent) ? null : caret); else refuse(caret);
  }

  // ================================================================ the day
  /* What R.phase(run) can say, and what is done about it. Every screen is somebody else's; it gets on(events), to be called after every change it makes
       map            Cine.map({run, open}) -> node id, then R.walk            open('case' | 'menu' | 'who') is what the buttons on it do
       page, duel     R.startFight, the room, the page, for a boss the metamorphosis, and the fight
       finish         R.finishPage and the last look at whoever it was
       desk           UI.desk(run, {on})           everything you win lies there as paper
       stall          Cine.stall.enter(run), UI.stall(run, {on}), Cine.stall.leave()
       study, event   UI.study(run, {on})   UI.event(run, {on})
       victory, over  the film and the report card */
  /* something has changed: on the disk with it, and whatever star that was worth. ids: what somebody has seen, bought or not */
  function booked(ev, ids) { save(); const won = UI.meta.see(run, ids || []); if (!won.length) return; if (onMap) UI.stars(won, true); else earned = earned.concat(won); }

  /* The page and the panel as they were before the first event. The rules have dealt already, and what they did comes as events. as: what else is different (their name, your hearts).
     A boss brings a bigger page than the one that lies there: until it is unfolded it is as big as the pages of this period are */
  function before(show, as) {
    const D = run.duel, hearts = run.hearts, F = R.TUNING.fights, n = D.foe.boss && !run.toy ? Math.min(D.size.rows, F[Math.min(run.period, F.length) - 1][0].rows) : D.size.rows, cells = Array.from({ length: n * n }, (_, i) => Object.assign({}, D.cells[0], { r: Math.floor(i / n), c: i % n, i, m: null, k: null, id: 0, soak: 0, up: 0, at: 0, hand: false, shut: 0, why: null }));
    run.duel = Object.assign({}, D, { size: { rows: n, cols: n }, cells, page: 0, turn: 0, held: 0, hand: [], left: 0, plan: [], lit: [], signs: [], omen: null, choosing: false, over: null, foe: Object.assign({}, D.foe, { hp: D.foe.hpMax, phase: 1 }, as && as.foe) });
    if (as && as.hearts !== undefined) run.hearts = as.hearts; try { show(); } finally { run.duel = D; run.hearts = hearts; }
  }
  function openBoard() { Go.clear(); if (BT.Doodles) BT.Doodles.list = run.doodles = run.doodles || []; shownHp = run.duel.foe.hp; Board.open(run); boardFor = run.duel; if (tent && tent.of === boardFor) { tent.q = undefined; Board.rest(tent); } }
  let boardFor = null;
  /* A phone counts every canvas until it is emptied, seen or not, and closes the game when there are too many. Between two people the desk is cleared */
  function tidy() { if (Board.free) Board.free(); noTwos(); if (far) { Ink.drop(far); far = null; } }
  /* Every canvas has come back empty (Stage.lost). Whoever keeps pictures has let go of them (Ink.onWiped), the page lays itself out again (board.js), and a blow that is on its way goes on (go.js): nobody opens the page anew, or it would be over before it has landed.
     The rooms behind the doors, the map and the stall that were painted ahead are ordered once more, in small jobs */
  function repaint() {
    noTwos(); if (far) { Ink.drop(far); far = null; } wiped = true; Scenes.mapOf = ''; peeked = null;
    [Scenes].concat(Scenes.ahead).forEach((n) => { try { if (n.sc) Scenes.touch(n); } catch (e) { oops('painting ' + n.id + ' again', e); } });
  }
  /* the same goes for sheets of paper that have left the screen: what was painted on them goes with them */
  const shred = (n) => { if (n.nodeType === 1 && n.matches('.layer, .skin, .toast, .coach')) setTimeout(() => { if (!n.isConnected) Ink.drop(...n.querySelectorAll('canvas')); }, 50); };
  /* A fight is over and there is paper on top of everything: nobody is coming back to this room. What it was made of makes space for the next one */
  function leaveRoom() { mode = 'dark'; Light.set('flat'); Scenes.close(true); boardFor = null; Go.clear(); Board.open(null); tidy(); Cine.title.leave(); }

  // ---------------------------------------------------------------- the map
  /* Where to? 'home' or 'quit' if somebody went home from there */
  async function mapStop() {
    let gone = null; if (UI.found) await UI.found(run);      // something has become better since it was taped, and says a word more than before
    const open = async (what, id) => {
      if (what === 'menu') { const v = await UI.pause(run, { on: booked }); if (v === 'home' || v === 'quit') { gone = v; Cine.skip(); } } else if (what === 'case') await UI.case(run, { on: booked, at: id }); else if (what === 'who') await UI.who(run, id); save(); return gone;
    };
    /* He has let us pass, and we have the key. The film of the door (src/cine/door.js) counts as seen when it is over, and the map takes over where it ends. Without one the door is simply open */
    const dawn = R.atDoor(run); if (dawn) {
      jot('door'); if (Cine.door) try { const film = staged(() => Cine.door({ run })); Cine.title.leave(); leaveRoom(); errands.push(...Scenes.mapJobs.splice(0)); await film; } catch (e) { oops('the basement door', e); }
      R.openDoor(run); save();
    }
    jot('map'); gild(1.1); music('map'); Scenes.mapJobs = []; Scenes.mapOf = ''; const way = staged(() => Cine.map({ run, open, dawn })); onMap = true; Cine.title.leave(); leaveRoom();
    const to = await way, id = to && to.id ? to.id : to; onMap = false; if (gone) return gone; jot('go'); walked = performance.now(); R.walk(run, id); if (to && to.excuse) booked(R.excuse(run)); else save(); return null;
  }
  /* The same map, in the middle of a fight or of a story: only to look at (the button is in BT.Hud, and in the corner of UI.event). Whatever lies on the screen steps aside for it and is there again afterwards, as it was.
     If somebody is just writing or being hit, that comes to its end first */
  let charting = false;
  async function chart() {
    if (charting || !run || !run.map || run.toy || Cine.active) return; charting = true; sfx('tap'); const day = run, L = [...document.querySelectorAll('#ui .layer:not(.leaving)')];
    try {
      for (let i = 0; i < 90 && seq; i++) { if (i > 12) hurry(); await pause(0.05); } if (seq || run !== day || Cine.active || (mode === 'page' && run.duel && run.duel.over)) return;      // in a story the last fight is long over
      L.forEach((n) => n.classList.add('behind')); covered = false; Scenes.mapJobs = []; await staged(() => Cine.map({ run, look: true, open: async (what, id) => { if (what === 'who') await UI.who(run, id); } }));
    } finally { L.forEach((n) => n.classList.remove('behind')); charting = false; Scenes.mapOf = ''; wiped = true; }      // it has been folded up, so the next one is painted again
  }
  UI.chart = chart;
  let walked = 0;                                             // when somebody has made up their mind. How long it takes from there to a room is written down in stats.doors

  // ---------------------------------------------------------------- into a room
  /* At the door, with a note from Mom in your hand. Whoever has said so on the map is not asked again */
  async function atTheDoor() {
    if (!R.canExcuse(run)) return false; const S = R.SUBJECTS[R.here(run).foe], W = (R.WORDS || {}).map || {};
    const go = await UI.confirm(`${W.note || 'Mom says you may skip this one.'} You get paid all the same.`, 'Walk past', `See ${S.student}`); if (!go) return false; sfx('signature'); booked(R.excuse(run)); return true;
  }
  /* R.phase 'page': dealt, and written down. What there is to see of it waits in run.show until somebody has seen it, so whoever closes the game in the doorway
     walks in again */
  function deal() { const had = { hearts: run.hearts, candy: run.candy }; run.show = { ev: R.startFight(run), had }; save(); }
  /* the room, the page and the kid at the desk. If there is a boss in there somewhere he comes out now. Returns the events still to be shown */
  async function enter() {
    const { ev, had } = run.show, D = run.duel, id = D.foe.subject, boss = D.foe.boss, pal = Cine.kit.palette(id), S = R.SUBJECTS[id], kid = { hearts: had.hearts, foe: { name: S.student, boss: false } };
    if (boss && A.preload && unlocked) A.preload('boss_' + id); if (boss && Scenes.film(id, 'film')) return arrive(ev, had);
    const night = Cine.title.up; Cine.title.leave(); mode = 'dark'; Light.set('flat'); Light.snap(); const open = walkIn(pal, boss, [() => { Scenes.open(id, boss); act.seat(false); }, () => before(openBoard), () => { before(() => Hud.sync(run), kid); boardFor = D; mode = 'page'; }]);      // the page that lies there is this one, or duel() would set the room up a second time, with a second sheet across it
    boardFor = D; jot('room'); music(boss ? null : run.toy ? 'kinder' : solo(D) ? 'detention' : 'class', id);
    await open; if (!boss) { if (!night) await pause(0.25); return ev; }      // out of the poster there is no page to wait for
    /* You have come for whoever is in there, and there is only a kid. For a moment. Then the ink comes through, and then so does everything else */
    const v = Stage.view, ink = [[-90, -60], [70, 20], [0, 90]].map(([x, y]) => ({ x, y: y * v.pageH / 400 })), change = rehearse(Scenes.sc, { title: S.bossTitle, ink, onBoss: () => music('boss', id, { fade: 0.25, intensity: 0.45 }) });
    act.feel('smug', 0.8); await pause(0.55); act.must('windup', 60);
    pause(0.4).then(change.hers); await hear(R.line(run, 'transform')); sting('transform'); await change.play(); act.seat(true); before(() => Hud.sync(run), { hearts: had.hearts }); return ev;
  }
  /* Down in the basement nobody turns into somebody else at a desk. Whoever waits there has a film of his own over the whole glass, and when it is over the page comes down in front of him.
     A film (BT.Scenes[id].film, .defeat): { dur, draw(g, u), haste, at, cues: [[second, sound, how], ...], songs: [[second, place], ...] }, u: seconds. A tap makes it haste times as fast, a second one ends it. Whatever was still to be
     heard or begun then is begun at the end, only the sounds are not */
  function reel(F, id) {
    let n = 0, k = 0; const Q = Stage.calm ? [] : (F.cues || []).slice().sort((a, b) => a[0] - b[0]), M = (Stage.calm ? [] : F.songs || []).slice(), tune = (m) => music(m[1], id, m[2]);
    const film = { get dur() { return F.dur; }, tapped() { if (film.rush) return false; film.rush = F.haste || 2; return true; }, draw(g, t, dt, u) { while (n < Q.length && Q[n][0] <= u) { const q = Q[n++]; sfx(q[1], q[2]); } while (k < M.length && M[k][0] <= u) tune(M[k++]); F.draw(g, u); }, end() { if (k < M.length) tune(M[M.length - 1]); if (F.free) F.free(); } }; return Cine.play(film);
  }
  async function arrive(ev, had) {
    const D = run.duel, id = D.foe.subject, F = Scenes.film(id, 'film'); Cine.title.leave(); mode = 'dark'; Light.set('flat'); Light.snap(); jot('room'); boardFor = D; if (Stage.calm || !F.songs) music('boss', id);
    Scenes.open(id, true); act.seat(true); await reel(F, id); const open = walkIn(Cine.kit.palette(id), true, [() => before(openBoard), () => { before(() => Hud.sync(run), { hearts: had.hearts }); mode = 'page'; }]); await open; return ev;
  }
  /* The metamorphosis needs pictures of its own, and once it runs everybody is looking. It hands them out as small jobs (Cine.morphScene), and those are done while the last words are being said, before anything
     else that waits in this room. What is missing then is painted while the film runs, each thing before its moment.
     hers(): she has made her face and keeps it, now she can be drawn for it as well */
  function rehearse(sc, opts) {
    const size = () => Stage.view.W * 1e4 + Stage.view.H + Stage.view.dpr; let m = null, at = 0, sits = false; rehearsing = true;
    const make = () => { const own = m = Cine.morphScene(sc, Object.assign({}, opts, { quiet: true, onBoss: () => { if (own === m) opts.onBoss(); }, orders: Scenes.jobs.born ? (states, boss) => Scenes.orders(Scenes, states.map(([, s]) => [now, s]), boss) : null })); m.begin(); at = size(); errands.push(...m.jobs()); if (sits) errands.push(...m.jobs(true)); };
    const stale = () => { const old = m; m = null; try { old.end(); } catch (e) { oops('rehearsing', e); } make(); };        // somebody turned the phone
    make(); return { hers: () => { sits = true; errands.unshift(...m.jobs(true)); }, play: () => { if (size() !== at) stale(); return Cine.play({ dur: m.dur, begin() { sfx('transform_rumble'); }, draw: (g, t, dt, u) => m.draw(g, t, dt, u), end: () => { rehearsing = false; m.end(); } }); } };
  }

  /* picked up where it was put down: the room, the page and the face as they were */
  function restage() {
    const D = run.duel, id = D.foe.subject, boss = D.foe.boss, live = !D.over; Cine.title.leave(); Scenes.open(id, boss); act.seat(boss); if (live && D.omen) Scenes.give(D.omen.id); openBoard(); Hud.sync(run); weigh();
    act.settle(); act.s.enraged = act.wrath; act.s.flood = boss ? 0 : BT.Epic.colour(1 - D.foe.hp / D.foe.hpMax); mode = 'page'; music(boss && live ? 'boss' : run.toy ? 'kinder' : solo(D) ? 'detention' : 'class', id); walkIn(Cine.kit.palette(id), boss);
  }

  /* one fight, from the first event to the last. Resolves 'over', or 'home' or 'quit' from the pause menu */
  async function duel(events) {
    const D = run.duel; keep(null); brisk = false; if (events) Hud.promise(events); if (boardFor !== D || mode !== 'page') { restage(); if (events && events.length) before(openBoard); }
    const how = new Promise((ok) => { finish = (v) => { if (!finish) return; finish = null; ok(v); }; });
    (async () => {
      if (events && events.length) { if (!(await present(events, { opening: true }))) return; } else { weigh(); act.settle(); lamp(); doubt = true; }
      if (run.show) { delete run.show; save(); } jot('your turn'); if (!finish) return; if (run.duel.over) return finish('over'); next();
    })().catch((e) => { oops('opening a page', e); drop(); truth(true); });
    const v = await how; keep(null); stopAim(); caret = null; rest(null); if (v !== 'over') drop(); return v;
  }

  // ---------------------------------------------------------------- and out again
  /* gold stars wait until everything has been picked: they are handed out on the map, along the lower edge, where they lie over nothing anybody has to read */
  let earned = []; const gild = (secs) => { const list = earned; earned = []; if (list.length) pause(secs).then(() => UI.stars(list, true)); };
  /* the last look at them. What it was worth lies on the desk in a moment, so nothing is counted out here */
  async function settleUp() {
    const D = run.duel, id = D.foe.subject, boss = D.foe.boss; if (Scenes.id !== id) { restage(); await pause(0.5); } const out = R.finishPage(run); UI.meta.set({ coached: true }); save();
    if (UI.photo) try { UI.photo(id, boss); } catch (e) { oops('a photo', e); }      // for the yearbook, while they still sit there
    if (!out.won) { await pause(0.6); return; }
    if (boss && UI.opened) try { errands.push(...UI.opened.ahead(id)); } catch (e) { oops('what was locked away, ahead', e); }
    if (UI.desk.ahead) try { errands.push(...UI.desk.ahead(run)); } catch (e) { oops('the desk, ahead', e); }      // the paper that will lie there in a moment
    if (run.deep && !run.opened && Cine.door && Cine.door.ahead) try { errands.push(...Cine.door.ahead()); } catch (e) { oops('the basement door, ahead', e); }      // and the film that comes after it
    act.base = 'rattled'; if (act.s.mood !== 'dying' && act.s.mood !== 'crossed') act.feel('dying', 60);      // nobody smiles any more until they have left
    if (boss && Scenes.film(id, 'defeat')) { Board.play({ t: 'signs', signs: [] }); Board.play({ t: 'turn', plan: [], omen: null }); Go.clear(); music(null); await reel(Scenes.film(id, 'defeat'), id); mode = 'dark'; lastWords = ''; } else if (boss) {
      const left = (run.desk || []).find((q) => q.of === 'trophy');      // what is held up here is what lies on the desk in a moment
      /* what was announced does not come any more, and the page steps back: there is one thing to look at */
      Board.play({ t: 'signs', signs: [] }); Board.play({ t: 'turn', plan: [], omen: null }); Light.set('boss'); Light.snap(); Go.clear(); await Cine.bossDown(Scenes.sc, { subject: id, trinket: left && left.ids[0], s: { enraged: act.s.enraged, moodT: act.s.mood === 'dying' ? act.s.moodT : 0 }, onRoom: () => { music('desk'); Light.set('flat'); } }); Light.set('flat');
      act.seat(false); act.feel('rattled', 60); act.base = 'rattled'; act.s.flood = Scenes.sc.home || 1; before(() => Hud.sync(run), { foe: { name: R.SUBJECTS[id].student, boss: false, hp: 0 } }); await hear(lastWords); lastWords = '';      // that one goes in the yearbook
    } else if (lastWords) { await hear(lastWords); lastWords = ''; }      // the caretaker, down at his door
    brisk = false; earned = earned.concat(run.over ? [] : UI.meta.see(run)); if (run.over !== 'victory') await pause(boss ? 0.15 : 0.45); UI.toast.sweep(); run.doodles = []; save();
  }

  /* What the boss sat on is in the school now, and that is told between the end of the boss and the desk, where some of it may lie already. It hangs on the save and not on the day (UI.meta.news), so whoever was called away in the middle of it hears it when they come back, and nobody hears it twice */
  async function opened() {
    earned = earned.concat(UI.meta.see(run)); if (!UI.meta.news().length) return; jot('opened'); const go = UI.opened(); if (mode === 'title') { Cine.title.leave(); mode = 'dark'; } await go;
  }

  // ---------------------------------------------------------------- the stops where nobody fights
  async function deskTime() {
    jot('desk'); const ids = [].concat(...run.desk.map((q) => (/trinket|trophy/.test(q.of) ? q.ids : []))); if (ids.length) booked(null, ids); if (mode !== 'page') music('desk');
    const go = UI.desk(run, { on: booked }); if (mode === 'title') { Cine.title.leave(); mode = 'dark'; } await go;
  }
  async function stallTime() {
    jot('stall'); music('stall'); await staged(() => Cine.stall.enter(run)); leaveRoom(); mode = 'stall';
    await UI.stall(run, { on: (e) => booked(e && e.events) }); if (R.phase(run) === 'stall') booked(R.stall.leave(run)); await Cine.stall.leave(); mode = 'dark';
  }
  async function studyTime() { jot('study'); music('study'); await UI.study(run, { on: booked }); }
  async function eventTime() { jot('event'); music('event'); const d = (run.event || {}).deal || {}, shown = [].concat(d.ids || d.id || []); await UI.event(run, { on: (ev) => booked(ev, shown) }); }      // what was held out to you there you have seen, taken or not

  /* The first day of somebody's life begins a few years earlier, at Timmy's desk (UI.kinder deals him). It is a fight like any other, written down in a place of its own, so whoever is called away picks it up on the same page.
     The way out is where the menu was */
  async function kinder() {
    if (!UI.kinder) return; Stage.talk = true; UI.tutor.say = (line) => { act.talkTo = clamp(line.length * 0.042, 0.8, 3.2); sfx('tap', { vol: 0.25, pitch: -2 }); }; const day = run, was = U.store.get('kinder', null), old = was && was.run && was.run.toy && was.run.duel && R.lessons.includes((was.run.duel.tw || {}).step) ? R.mend(was.run) : null; run = UI.kinder(old && Object.assign(was, { run: old })); if (!old) deal(); const how = run.duel.over ? 'over' : await duel(run.show ? await enter() : null), won = how === 'over' && run.duel.over === 'win';
    if (won) { UI.meta.met('timmy', true, 0, false); if (UI.photo) try { UI.photo('timmy'); } catch (e) { oops('a photo', e); } if (Scenes.sc) { Go.clear(); Light.set('flat'); act.base = 'idle'; act.must('smug', 9); act.s.hurt = 0; await new Promise((ok) => { listening = () => { if (!UI.tutor.read) return; listening = null; ok(); }; }); await pause(0.4); }      // the finger is still on the glass, and whatever comes next has a button there
    } const gift = UI.kinder.over(won); if (won && day) day.desk.push(gift.lot);
    UI.tutor.say = null; U.store.set('kinder', null); while (BT.late && !BT.late.here) await pause(0.05); leaveRoom(); Stage.talk = false; run = day;      // whoever has never been here may be quicker than his phone: everything past Timmy comes while they are playing (index.html)
  }

  // ---------------------------------------------------------------- how a day ends
  /* write it down once, then show the card. 'again' 'home' or 'summer' */
  async function report() {
    const sum = R.summary(run), end = run.over || 'left'; let more = run.filing;
    if (run.filed !== end) { more = UI.meta.finish(run, sum, UI.today(), null); more.fresh = [...new Set(notes.concat(earned, more.fresh))]; notes = []; earned = []; run.filed = end; run.filing = more; save(); }
    if (UI.meta.news().length) await UI.opened();      // whoever has beaten the last one of all has no desk to come to
    const v = await UI.report(sum, more); if (v !== 'summer' && !(run.over === 'victory' && v === 'home')) U.store.set('run', null); return v;
  }
  async function ending() {
    const won = run.over === 'victory', told = run.filed === run.over;
    if (!told) { music(won ? 'victory' : 'death'); const show = staged(() => (won ? Cine.victory(run) : Cine.expelled(run))); leaveRoom(); await show; } return report();
  }

  /* walk the run until it ends or is put down. 'home' 'quit' or 'again' */
  async function day() {
    let ev = null, was = '', same = 0;
    for (;;) {
      if (run.kinder) { await kinder(); delete run.kinder; run.unpacked = true; save(); } if (run.unpacked && !(await unpacked())) return 'home'; const at = R.phase(run); save(); same = at === was ? same + 1 : 0; was = at; if (same > 60) throw new Error('nothing ever comes of ' + at);
      if (at === 'desk' || at === 'map') await opened();
      if (at === 'map') { const v = await mapStop(); if (v) return v; }
      else if (at === 'page') { if (!(await atTheDoor())) deal(); }
      else if (at === 'duel') { if (run.show) ev = await enter(); const v = await duel(ev); ev = null; if (v !== 'over') return v; }
      else if (at === 'finish') await settleUp();
      else if (at === 'desk') await deskTime();
      else if (at === 'stall') await stallTime();
      else if (at === 'study') await studyTime();
      else if (at === 'event') await eventTime();
      else { const v = await ending(); if (v !== 'summer') return v; R.enterSummer(run); }
    }
  }

  /* Behind Kindergarten lies the first real day, and nobody has been asked yet what to bring. The day is dealt again with that, and what Timmy has given away comes along. Whoever turns round is asked again the next time */
  async function unpacked() { jot('bring'); music('title'); const gift = run.desk.filter((q) => q.why === 'timmy'), what = await UI.bring(); if (!what) return false; begin(what); run.desk.push(...gift); save(); return true; }

  function put(away) { rehearsing = false; onMap = false; Scenes.close(); leaveRoom(); notes = []; odds = CALM; if (away) run = null; }
  const begin = (o) => {
    const green = !UI.meta.get().coached, rookie = green && !o.daily && o.seed === undefined, want = { seed: o.seed !== undefined ? o.seed : rookie ? R.ROOKIE.seed : (Math.random() * 4294967296) >>> 0, kit: o.kit || 'backpack', honors: o.honors || 0, daily: o.daily || null, practice: !!o.practice, dare: o.dare || null, first: rookie };
    run = R.newRun(UI.meta.start ? UI.meta.start(want) : want); UI.lastSum = null; run.said = U.store.get('said', {}); run.past = UI.meta.get().past || {}; run.kinder = UI.meta.kinder() && !o.daily && !o.dare && o.seed === undefined; if (run.kinder) run.desk = []; Stage.talk = !!run.kinder; save();      // what comes with a backpack is dealt when somebody has chosen it (unpacked)
  };

  /* Whoever has an account to keep it in may have come further somewhere else. Before anybody can press anything it has had its say (BT.keep) */
  async function fetched() {
    const K = BT.keep; if (!K || K.state === 'none') return; let on = true; const slow = pause(1.6).then(() => { if (on && Cine.title.up) Cine.title.say('looking for your save'); }); void slow; await K.wait(); on = false; Cine.title.say(null);
    if (await K.meet(async (here, there) => { while (!Cine.title.still) await pause(0.02); return UI.which(here, there); })) { for (const [k, v] of Object.entries(U.store.get('settings', {}))) if (k in UI.prefs) UI.setPref(k, v); if (BT.late) BT.late.fresh = false; while (!Cine.title.ready) await pause(0.02); }
  }

  if (BT.keep) BT.keep.onApart = () => { if (mode === 'title') { if (UI.anew) UI.anew(); } else UI.toast('Go home and you can pick it up.', { title: 'Your account has another game', ms: 7000 }); };

  async function title() {
    await fetched(); let old = saved(); if (old && old.over && !R.canStay(old) && old.filed === old.over) { U.store.set('run', null); old = null; }      // closed over the report card of a day that was lost: it is in the records, and GO! is a new day. One that was won is kept for the summer
    if (old && old.over && old.filed !== old.over) { run = old; booted = true; while (!Cine.title.still) await pause(0.02); await Cine.title.go(); return false; }      // a day that ended while nobody was looking still gets its report card
    Stage.talk = old ? !!old.kinder : !!UI.kinder && !UI.meta.get().coached;      // his room is painted behind the poster, and it is the one with room for what he says (begin puts it right for whoever goes somewhere else)
    Cine.title.enter({ first: !booted }); mode = 'title'; if (!booted && !U.store.keeps) UI.toast('Before you close it, copy your save in Settings.', { title: 'This window forgets', ms: 7000 }); booted = true; music('title');
    /* The poster needs nobody. Behind it whatever GO! leads to gets ready: the room that was left, the map, or for somebody new the one in Kindergarten */
    pause(0.3).then(() => {
      if (mode !== 'title' || (old && old.over)) return; let day = old && old.duel && !old.duel.finished ? old : null; if (!old && UI.kinder && !UI.meta.get().coached) { day = UI.kinder.day(); R.startFight(day); }
      if (day) { const D = day.duel; Scenes.prepare([{ id: D.foe.subject, boss: D.foe.boss }]); errands.push(() => { if (mode !== 'title') return; const loud = A.sfx; A.sfx = null; try { Hud.sync(day); Hud.draw(air, now, 0); } finally { A.sfx = loud; } });       // whoever was quicker than this sits there already, and the panel is his
     } else if (old && /map|desk/.test(R.phase(old))) Scenes.chart(old);
    });
    /* somebody sent them here, with a whole day in the link. The disc says so, and then they are asked */
    const d = UI.dare && UI.dare.read(); if (d) { Cine.title.say('somebody dares you'); for (let i = 0; i < 20 && !(Cine.title.wish && Cine.title.still); i++) await pause(0.05); Cine.title.forget(); if (await UI.dare.ask(d)) { await Cine.title.go(); begin(UI.dare.begin(d)); return true; } }
    for (;;) {
      /* what do you bring? has been asked by then (UI.title), unless the day begins in Kindergarten: then it is asked behind it */
      const a = await UI.title({ canContinue: !!old, run: old, bygone }); bygone = false; if (a.action === 'continue') { run = old; return false; } if (a.action === 'kindergarten') { run = null; await kinder(); return title(); } if (a.action === 'brought') { while (BT.late && !BT.late.here) await pause(0.05); return title(); }      // somebody has brought his game along (UI.bring1): the poster again, and everything it says is about that one
      begin(a); return true;
    }
  }

  async function forever() {
    let again = false, falls = 0; while (!Cine.title.ready) await pause(0.02);
    for (;;) {
      try {
        const lab = BT.lab && BT.lab(); if (lab) { run = lab; Cine.title.leave(); booted = true; UI.meta.set({ coached: true }); mode = 'dark'; } else if (again && UI.next) begin(UI.next); else await title();      // lab: only the pages in tools/ ever set it
        const v = await day(); let w = v; if (v === 'quit') { if (run.taps || run.trail.length) { put(false); music('death'); w = await report(); } U.store.set('run', null); }      // you left, but you were there
        again = w === 'again'; put(true); falls = 0; Cine.title.leave();
      } catch (e) {                                           // the run is safe on disk: pick it up from there, or go home if that keeps failing
        oops('the day', e); drop(); finish = null; listening = null; if (Cine.active) Cine.skip(); boardFor = null; again = false; put(true); if (++falls > 2) { U.store.set('run', null); falls = 0; }
      }
    }
  }

  // ================================================================ switching it on
  async function boot() {
    window.addEventListener('error', (e) => { if (e.error) oops('error', e.error); }); window.addEventListener('unhandledrejection', (e) => oops('promise', e.reason));
    document.title = BT.NAME; const cv = document.getElementById('stage'); Stage.init(cv); Stage.onResize((v, lost) => { if (lost) repaint(); });
    if (BT.late) await BT.late.dressed; let late = false; await Promise.race([BT.Type.load().then(() => { if (late) Stage.lost(); }), new Promise((ok) => setTimeout(() => { late = true; ok(); }, 4000))]);      // no lettering is better than no game. When it comes after all, everything is lettered again
    UI.mount(document.body); UI.onAction = onHud;
    /* the small card above the page: something is used from there, or somebody wants to see all of it */
    UI.onPeek = { use(a) { if (finish && run && run.duel) useGadget(a.id, null, a.kind === 'pocket'); }, async more(what) { if (!ready()) return; const r = await (what.foe ? UI.foe(run) : UI.thing(cardOf(what.pocket ? { kind: 'pocket', id: what.pocket } : { kind: 'knack', id: what.trinket }), what.marks ? { mark: what.marks[0] } : what)); if (r && finish && run && run.duel) useGadget(r.id, null, r.kind === 'pocket'); } };
    new MutationObserver((list) => list.forEach((m) => m.removedNodes.forEach(shred))).observe(document.getElementById('ui') || document.body, { childList: true, subtree: true });
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', cancel); cv.addEventListener('pointerleave', () => { unpoint(); if (!thumb) rest(null); });
    document.addEventListener('keydown', key); document.addEventListener('contextmenu', (e) => e.preventDefault()); ['gesturestart', 'dblclick'].forEach((k) => document.addEventListener(k, (e) => e.preventDefault(), { passive: false }));
    ['pointerup', 'touchend', 'keydown'].forEach((k) => window.addEventListener(k, unlock, { capture: true, passive: true })); ['pointerdown', 'pointermove', 'keydown'].forEach((k) => window.addEventListener(k, wake, { capture: true, passive: true }));
    document.body.addEventListener('touchstart', () => {}, { passive: true });      // Safari shows no pressed buttons on a page that does not listen
    if (window.GestureEvent) cv.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });      // and takes a finger that comes in from the edge of the glass for "go back", unless the touch is refused. Our own hands listen to pointers, which come all the same
    document.addEventListener('visibilitychange', () => { Stage.excuse(); if (document.hidden) { cancel(); if (run) save(); } });
    forever(); Stage.run(frame);
  }

  BT.Game = {
    trouble, save() { if (run) save(); }, leave(how) { drop(); if (finish) finish(how || 'home'); }, go, hold, act, get run() { return run; }, get face() { return face; }, get choosing() { return alive() && !seq && R.turnOf(run) === 'choose'; },
    /* for tools: where everything stands, and where a square is on the glass */
    debug() {
      const D = run && run.duel, n = Math.min(600, stats.n), pct = (a, p) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); return +(s[Math.floor(n * p)] || 0).toFixed(1); };
      return { mode, phase: run ? R.phase(run) : null, ready: ready(), busy: !!seq, playing: seq ? seq.now : null, turnOf: D ? R.turnOf(run) : null, light: Light.moment, tent: tent && { r: tent.r, c: tent.c, known: !!tent.q, go: !!tent.q && tent.q.go, hold: !!tent.q && tent.q.hold }, ui: UI.open, cine: !!Cine.active, titleReady: mode === 'title' && Cine.title.ready, aim: aim && aim.id, listening: !!listening, scene: Scenes.id, standIn: !!(Scenes.sc && Scenes.sc.standIn), boss: act.boss, mood: act.s.mood, song,
        run: run && { period: run.period, at: run.at, stop: run.trail.length, kind: (R.here(run) || {}).kind || null, subject: D && !D.finished ? D.foe.subject : null, hearts: run.hearts, candy: run.candy, over: run.over, trinkets: run.trinkets.length, marks: run.marks.filter((k) => k !== 'x').length, size: D ? D.size.rows : 0, turn: D ? D.turn : 0, page: D ? D.page : 0, left: D ? D.left : 0, held: D ? D.held : 0, lit: D ? D.lit.length : 0, hp: D ? D.foe.hp / D.foe.hpMax : 0, desk: run.desk.length },
        trouble: trouble.length, turns: stats.turns, onMap, ahead: Scenes.ahead.map((q) => q.id + (q.boss ? '*' : '') + ' ' + q.jobs.length), doors: stats.doors, diary: stats.diary, odds: { red: odds.red.length, total: odds.total, load: odds.load, mortal: odds.mortal },
        pace: { level: pace.level, want: pace.want, dpr: Stage.view.dpr, glass: +pace.period.toFixed(1), late: +pace.late.toFixed(2), fails: pace.memory.fails }, waiting: Scenes.waiting,
        frames: { n: stats.n, script50: pct(stats.ms, 0.5), script95: pct(stats.ms, 0.95), scriptMax: pct(stats.ms, 0.999), gap50: pct(stats.gap, 0.5), gap95: pct(stats.gap, 0.95) } };
    },
    spot(r, c) { const q = Board.at(r, c); return q && { x: q.x + Stage.view.left, y: q.y }; }, button(what) { const q = Hud.spot(what); return q && { x: q.x + Stage.view.left, y: q.y }; },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.BT = window.BT || {});

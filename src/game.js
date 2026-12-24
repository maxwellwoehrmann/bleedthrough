/* BLEEDTHROUGH: BT.Game, the school day from the first bell to the report card.

   Everything here is order and timing. The rules decide (BT.Rules), the page, the HUD, the scenes and the sound show it.

   Three parts
     the day       title() -> day() walks R.phase(run) until the run is over: the map, a fight, what lies on the desk, Eddie, Study Hall,
                   whatever happens in the hallway, the boss, the endings. Every step starts from the saved run and nothing else, so
                   picking a day up again is just calling day() again. Every screen is somebody else's: what is called, and with what, is in STOPS.
     the presenter present(events) plays what the rules returned, one event at a time, on the page, the HUD, the
                   opponent's face and the loudspeaker. direct(events) reads the whole turn first and decides what each blow
                   gets. What is more than a blow (several lines at once, ink that comes up and strikes again) is told by BT.Epic:
                   staging() says what it has to know. One thing at a time, one number at a time, and nothing on their face.
                   A tap hurries it, a second tap drops the rest.
     the thumb     press, drag and release on the canvas, plus the keyboard. A tap on a free square while anything is
                   still moving is kept, pencilled in at once and played the moment it can be. A tap writes, a finger that stays
                   only looks, a stroke through the line strikes, and only HOLD holds. Whoever touches them gets a face, no more.

   BT.Game.run is the live run, BT.Game.debug() a snapshot for tools/play.mjs, BT.Game.trouble what went wrong so far. */
(function (BT) {
  'use strict';
  const { Stage, Board, Fx, Epic, Hud, Cine, UI, Strike, Loaded, Rules: R } = BT, U = BT.util, { clamp, lerp, ease } = U;
  const A = BT.Audio || {}, INK = BT.Ink.INK;

  let run = null;                   // the day being played
  let mode = 'dark';                // what the canvas shows when no cinematic is running: dark title page stall
  let onMap = false;                // the map is up, and somebody is deciding where to go
  let unlocked = false, booted = false;
  const trouble = [];               // errors, stuck events and pictures that disagreed with the rules

  const sfx = (id, o) => { if (A.sfx) try { A.sfx(id, o); } catch (e) { oops('sound ' + id, e); } };      // a sound that goes wrong must not take a frame with it
  const oops = (what, err) => { const s = what + (err ? ': ' + (err.stack || err) : ''); if (trouble.length < 60) trouble.push(s); console.error('BT.Game ' + s); };
  const buzz = (ms) => { if (!Stage.calm && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* some browsers refuse outside a tap */ } } };

  // ================================================================ a clock that only runs while we are drawn
  let timers = [];
  function pause(s) { return new Promise((ok) => timers.push({ left: s, ok })); }
  let brisk = false;                                          // somebody tapped while nothing but the clock was running: get on with it
  function runTimers(dt) { if (!timers.length) return; if (brisk && !seq) dt *= 5; const due = []; timers = timers.filter((w) => { w.left -= dt; if (w.left > 0) return true; due.push(w); return false; }); due.forEach((w) => w.ok()); }
  /* nothing may hold the game hostage: a promise that takes too long is noted and left behind */
  function guard(p, secs, what) {
    let mine; const late = new Promise((ok) => { mine = { left: secs, ok: () => { oops('stuck on ' + what); ok(); } }; timers.push(mine); });
    return Promise.race([p.catch((e) => oops(what, e)), late]).then((v) => { timers = timers.filter((w) => w !== mine); return v; });
  }

  // ================================================================ keeping the run
  let klass = null;                                           // Kindergarten: the same page, the same thumb, a run of its own that is never written down (UI.kinder)
  const save = () => { if (klass) return; U.store.set('run', run); if (run) U.store.set('said', run.said); };       // what has been said is remembered longer than the day
  /* a day from an older edition is put aside without a word: there is nothing in it that could still be played */
  function saved() {
    const r = U.store.get('run', null);
    try { if (!r || r.v !== 3 || !r.trinkets.every((id) => R.TRINKETS[id])) return null; const q = R.mend ? R.mend(r) : r; if (q) { R.phase(q); [].concat(...q.map.rows).forEach((n) => { if (n.foe) R.person(n.foe); }); } return q; } catch (e) { return null; }
  }

  // ================================================================ music
  /* Which song plays where, and what the sound has to be told. It finds a stand-in for whatever has not been written yet, a class sounds like its period and like whoever
     sits there, and the first time a period's map lies on the table its boss hums next door */
  const SONGS = {
    title: () => ['title'], bring: () => ['title'], kinder: () => ['kinder'], stall: () => ['stall'], event: () => ['event'], desk: () => ['reward'], study: () => ['study', { period: run.period }],
    map: () => [run.period === 5 ? 'hall' : 'map', { fade: 1.2, period: run.period, boss: run.map.boss, row: run.trail.length, next: R.ways(run).map((n) => n.kind) }],
    class: (id) => ['class', { period: run.period, flavour: id }], detention: (id) => ['detention', { period: run.period, flavour: id, round: run.duel ? run.duel.foe.phase : 1 }], boss: (id) => ['boss_' + id, { round: run.duel ? run.duel.foe.phase : 1 }],
    death: () => ['death', { fade: 0.4 }], victory: () => ['victory', { fade: 0.4 }],
  };
  let heat = 0, level = 0, song = null, tune = null;
  function music(place, foe, o) { [song, tune] = place ? SONGS[place](foe) : [null, null]; tune = Object.assign({ fade: 0.9 }, tune, o); if (unlocked && A.music) A.music(song, tune); }
  const sting = (id) => { if (unlocked && A.stinger) A.stinger(id); };
  function unlock() {
    if (!A.unlock) return; A.unlock();
    if (!unlocked) { unlocked = true; if (song) A.music(song, Object.assign({}, tune, { fade: 0.4 })); }
  }
  /* how much is going on, 0..1 */
  function stakes() {
    const D = run && run.duel;
    if (mode !== 'page' || !D || D.finished) return mode === 'title' ? 0.35 : 0.2;
    if (D.foe.subject === 'moe' && !D.foe.enraged) return Math.min(0.27, 0.12 + 0.04 * D.streak);      // on tiptoe
    const boss = act.boss ? 0.24 + 0.2 * (D.foe.phase - 1) : solo(D) ? 0.12 + 0.12 * act.wrath : 0;
    return 0.16 + 0.04 * Math.min(5, run.period) + boss + 0.06 * Math.min(4, D.streak) + (D.bell <= 3 ? 0.18 : 0) + [0, 0.07, 0.13, 0.16][nerves()] + heat;
  }
  /* somebody from Detention: no boss inside, only more of the same */
  const solo = (D) => !!(D && (D.foe.solo || (R.SUBJECTS[D.foe.subject] || {}).solo));
  /* How near the door are you? One line of theirs is a bite, and hearts are counted in bites: 0 fine, 1 two bites and you are out, 2 one bite, 3 it is this turn */
  function nerves() { const D = run && run.duel; if (!D || D.over) return 0; if (Hud.risk.mortal) return 3; const b = Math.max(1, D.foe.atk || 1), h = run.hearts; return h <= b ? 2 : h <= b * 2 ? 1 : 0; }
  /* what sounds for as long as somebody does it: the brush under the thumb, the lines that are loaded and wait. null: it stops */
  const loops = {};
  function loop(id, o) { const h = loops[id]; if (!o) { if (h) { h.stop(); loops[id] = null; } return; } if (h && h.on !== false) h.set(o); else if (unlocked && A.hold) loops[id] = A.hold(id, o); }
  function feelMusic(dt) {
    /* somebody in the band stops for every line that is loaded, also while the others write, and a chord grows in his place. The strike ends it */
    const on = mode === 'page' && !Cine.active && !(seq && seq.blade) ? Loaded.lines.length : 0; if (A.loaded && unlocked) A.loaded(on, on ? Loaded.heat : 0);
    const n = on && !UI.open && !(seq && seq.foe) ? on : 0; loop('simmer', n ? { vol: clamp(0.06 + 0.13 * n + (Strike.waits ? 0.25 : 0)), pitch: Strike.waits ? 2 : 0 } : null); loop('brush', Strike.sure && !Strike.drawn ? { vol: clamp(0.15 + Strike.speed / 2.2), pitch: 6 * clamp(Strike.speed / 3) } : null);
    heat = Math.max(0, heat - dt * (seq ? 0.05 : 0.12));
    const q = stakes(), to = clamp(q < 0.4 ? q : 1 - 0.6 * Math.exp((0.4 - q) / 0.6));      // a good fight must not sit at 1 from the second score on
    if (Math.abs(to - level) > 0.025 && unlocked && A.intensity) { level = to; A.intensity(to); }
  }

  /* What their turn will cost, next to the hearts it comes out of. The page has asked the rules already (Board.forecast), for doing nothing and for the square
     under the finger, so the number and the red lines can never disagree. When it is every heart you have left, everybody in the room knows it */
  function danger() {
    const F = ready() && Board.forecast ? Board.forecast() : null, was = Hud.risk, out = was.saved; Hud.threat(F && F.now, F && F.base); const q = Hud.risk; if (q === was) return;
    if (q.mortal && !was.mortal) { throb = 0; UI.toast.clear(); buzz([40, 60, 30]); if (!thumb) UI.live(`Next turn: expelled. This turn bites off ${q.cost} ${q.cost === 1 ? 'heart' : 'hearts'} and you have ${run.hearts}.`); }
    if (was.mortal && !q.mortal && A.dread) A.dread(false);      // the band comes back in
    if (q.mortal !== was.mortal || q.saved !== out) act.until = Math.min(act.until, 0.01); if (q.mortal && !thumb) act.eyeCandy = 1.6;
  }
  /* Two bites from the end you can hear your own heart under the page, one bite from it a good deal better. When the next turn is the last one you hear nothing
     else. It holds its breath when everybody else does */
  let throb = 0;
  const knock = () => { if (UI.open || covered || !Hud.risk.mortal) return; Hud.thump(); walls.v += 2.2; sfx('lethal'); };
  Board.onThrob = knock;                                      // the red lines beat, and everything else beats with them
  function pulse(dt) {
    const n = nerves(); if (mode !== 'page' || !n || run.hearts < 1 || UI.open || covered || Cine.active || (seq && (seq.grand || seq.breath))) { throb = Math.max(throb, 0.35); return; }
    if ((throb -= dt) > 0) return; if (n > 2) { throb = 1; if (Board.throb === undefined) knock(); } else { throb = [0, 1.2, 0.92][n]; walls.v += [0, 1, 1.6][n]; Hud.thump(); sfx('heartbeat', { vol: [0, 0.36, 0.56][n] }); }
  }

  // ================================================================ painting ahead of time
  /* A scene is quick to describe and slow to paint: its full-stage pictures take a quarter of a second. So pictures that are asked
     for sign up on a list (Ink.queue), the points of every shape on another (Ink.later), and both get done in slices when nothing
     else is going on (Scenes.work). Whoever draws one that is still waiting paints it on the spot: never wrong, at worst late */
  const Ink = BT.Ink, errands = [];                           // what cannot wait for a quiet moment, and what belongs to no scene: the title, the hallway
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
    born.forEach((q) => { q.draw = () => { pics.add(q); }; }); if (D) D.list = [];
    try { paint(); } finally { Object.assign(P, was); born.forEach((q, i) => { q.draw = real[i]; }); if (D) D.list = worn; }
    return { shapes: [...shapes].map((q) => () => { void (q.part ? q.v : q.p); }), pics: [...pics] };
  }
  const ask = (q) => (q.paint ? q.paint() : q.bake());
  /* how somebody can look while you are playing against them, and how soon that is likely to happen. The last one puts them back into their chair */
  const FIRST = [['idle', 0.05], ['idle', 1.4]], LATER = [['smug', 0.9], ['think', 0.9], ['rattled', 0.12], ['rattled', 0.9], ['dread', 0.5], ['hurt', 0.12], ['hurt', 0.6], ['windup', 0.6], ['attack', 0.3], ['roar', 0.5], ['dying', 0.4], ['dying', 1.6], ['crossed', 0.3], ['idle', 9]];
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
    /* the page of some subjects is taller, and then their room is a little further away */
    tall: (id) => (((R.SUBJECTS[id] || {}).twist || {}).gravity ? 470 : 400),
    /* boss: this one is going to turn into something. Everybody else needs a room and a chair, and that is a third of the work and of the memory */
    make(id, boss) {
      let sc = BT.Scenes[id] || this.standIn(id), q;
      try { q = this.shapes(sc); } catch (e) { oops('scene ' + id, e); if (sc.standIn || id === 'myth') throw e; sc = this.standIn(id); q = this.shapes(sc); }
      const born = q.born, n = { id, sc, boss: !!boss, tall: this.tall(id), jobs: Object.assign([], { born }) };
      /* what the scene itself has asked for. A picture that is on the list already does not sign up twice */
      const wanted = born.filter((p) => { if (p.paint) return p.asked; const k = q.list.length; p.bake(); if (q.list.length === k) return true; q.list.length = k; return false; }); born.forEach((p) => p.free());
      const look = (moods) => () => { const s = { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0.4, look: { x: 0, y: 120 }, lift: 0, beat: 0, flood: 0, load: 0, calm: !!Stage.calm }; return moods.map(([mood, moodT], i) => () => this.orders(n, [[2 + moodT, Object.assign({}, s, { mood, moodT, hurt: mood === 'hurt' ? 0.8 : 0, lift: i % 2 })]])); };      // one mood at a time, so that no frame has to wait for all of them
      n.jobs.push(look(FIRST)); if (boss) n.jobs.push(() => { const keep = Ink.queue, list = []; Ink.queue = list; try { wanted.forEach(ask); } finally { Ink.queue = keep; } return q.later.concat(list); }); n.jobs.push(look(LATER));
      return n;
    },
    /* everything that has to be done before this room can be seen like that. states: [[t, s], ...] */
    orders({ sc, jobs: { born } }, states) {
      const list = [], wide = [], keep = Ink.queue, seen = needs(born, () => states.forEach(([t, s]) => { for (const f of [sc.classroom, sc.student, sc.studentHand]) if (f) { Stage.scene(air); f.call(sc, air, t, s); } }));
      /* the big pictures are full of shapes of their own */
      seen.pics.forEach((p) => { if (p.raw) wide.push(() => needs(born, () => Ink.drop(p.raw().c)).shapes); }); Ink.queue = list; try { seen.pics.forEach(ask); } finally { Ink.queue = keep; }
      return seen.shapes.concat(wide, list);
    },
    /* somebody from Detention has a third of his health behind him: soon he will be worse, and that is another drawing. It is ordered while somebody thinks */
    brace() { if (this.braced || !this.sc || !this.jobs.born) return; this.braced = true; this.jobs.unshift(() => this.orders(this, [[now, Object.assign({}, act.s, { enraged: 1 })]])); },
    fit(tall) { if (Stage.view.pageH !== tall) Stage.setPageHeight(tall); },
    open(id, boss) {
      if (this.id === id && (this.boss || !boss)) return this.sc; const n = this.ahead.find((q) => q.id === id && (q.boss || !boss)); if (n) this.ahead.splice(this.ahead.indexOf(n), 1);
      this.close(); this.fit(this.tall(id)); const m = n || this.make(id, boss); this.id = id; this.sc = m.sc; this.boss = m.boss; this.jobs = Ink.queue = m.jobs; this.rested = this.braced = false; return m.sc;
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
    /* a few milliseconds of painting, most urgent first. True if anything was done. A room with a taller page is painted when there is no page on the stage */
    work(ms, light) {
      const room = !light && this.ahead.find((n) => n.jobs.length && (!this.sc || n.tall === Stage.view.pageH)); if (room && !errands.length && !this.mapJobs.length) this.fit(room.tall);
      const list = errands.length ? errands : this.mapJobs.length ? this.mapJobs : room ? room.jobs : light ? [] : this.lentJobs.length ? this.lentJobs : this.jobs, end = performance.now() + ms, any = list.length > 0;
      while (list.length && performance.now() < end) { const job = list.shift(); try { const more = job(); if (Array.isArray(more)) list.unshift(...more); } catch (e) { oops('painting ahead ' + (room || this).id, e); } }
      return any;
    },
    /* phase two has pictures the scene left for later. Later is while somebody is thinking, not in the middle of the blow */
    rest() { if (this.rested || !this.boss || !this.jobs.born) return; this.rested = true; this.touch(this, true); },
    /* after this sheet of paper comes the map, and it wants to be there when the paper is gone */
    chart() { if (!Cine.map || !Cine.map.ahead || !run || !run.map) return; const k = [run.seed, run.period, run.at, Stage.canvas.width, Stage.canvas.height].join(); if (k !== this.mapOf) { this.mapOf = k; try { this.mapJobs = Cine.map.ahead(run) || []; } catch (e) { this.mapJobs = []; oops('the map, ahead', e); } } },
    get waiting() { return this.jobs.length + errands.length + this.mapJobs.length + this.ahead.reduce((n, q) => n + q.jobs.length, 0); },
  };
  /* what the principal does next: his own stamp first, then he goes through the day in order */
  const nextTrick = () => R.nextTrick(run);
  /* The rooms you can walk into from where you stand, the one your thumb is on first. Sitting at a desk or in front of Eddie counts: what comes after that is known */
  const fighting = () => !!(run && run.duel && !run.duel.finished);
  function doorsAhead(eye, day = run) {
    if (!day || !day.map || day.over || (day === run && fighting()) || R.phase(day) === 'page') return []; const all = [].concat(...day.map.rows), here = all.find((n) => n.id === day.at), to = here ? here.to : day.map.rows[0].map((n) => n.id);
    return to.map((id) => all.find((n) => n.id === id)).filter((n) => n && n.foe).sort((a, b) => (b.id === eye) - (a.id === eye)).map((n) => ({ id: n.foe, boss: n.kind === 'boss' }));
  }
  let nudged = 0, still = 0, shut = false;                                // seconds since anything on the page moved that was not breathing; was the stage covered a frame ago
  /* marks, stains and letters every page needs sooner or later. The page paints them itself while it lies still, which is when people
     want to play. Behind a sheet of paper nobody is waiting */
  function spare(ms) { const end = performance.now() + ms; let any = false; while (Board.warm() && (any = true) && performance.now() < end); return any; }
  /* Behind some doors nobody fights, and there is a picture as well: of the one your thumb is on, or else of the first one you could walk to */
  let peeked = null;
  function quietAhead(eye) {
    const list = R.ways(run).filter((n) => n.kind === 'event' || n.kind === 'study'), n = list.find((q) => q.id === eye) || (eye ? null : list[0]); if (!n || peeked === n) return; peeked = n;
    try { if (n.kind === 'event' && UI.event && UI.event.ahead) UI.event.ahead(run, n.id); if (n.kind === 'study' && UI.study && UI.study.ahead) UI.study.ahead(run); } catch (e) { oops('a quiet room, ahead', e); }
  }
  /* Paper that is still flying and pictures that move stumble when somebody paints a room behind them. Once everything on the sheet lies still there is all the time in the world */
  let flew = -1e9; if (BT.Paper && BT.Paper.clock) { const c = BT.Paper.clock, next = c.ask; c.ask = (f) => { flew = performance.now(); return next(f); }; }
  const lively = () => performance.now() - flew < 140 || !!document.querySelector('#ui .layer:not(.leaving) canvas.scene');
  /* returns true if it cost anything */
  function chores(dt) {
    still = seq || thumb || Cine.active || Hud.busy || UI.open ? 0 : still + dt; if (!still) nudged = 0;
    if (still > [22, 75, 1e9][nudged] && ready() && !UI.tutor.active) { nudged++; speak({ key: 'wait', line: R.line(run, 'wait') }, {}); }      // they are waiting for you, and they are who they are
    if (covered && !shut) { if (run && !fighting() && mode === 'page') leaveRoom(); else if (!act.boss) Scenes.prune(); } shut = covered;
    /* the note is being unfolded or somebody walks across it: nobody paints. Otherwise there is time until they have made up their mind */
    const map = onMap && Cine.active, open = map && !map.busy && map.u > 0.5 && (map.eye || !(Cine.map.sitting ? Cine.map.sitting() : map.eye === null)), rest = covered && !lively();
    if (open || (rest && run && !fighting())) Scenes.prepare(doorsAhead(open ? map.eye : null)); if (open) quietAhead(map.eye); if ((covered || mode === 'stall') && !onMap && run && !run.over && !fighting() && mode !== 'title') Scenes.chart();
    if (mode === 'page' && still > 0.5 && run && run.duel && !run.duel.over && act.boss) { if (run.duel.turn > 1) Scenes.rest(); if (Scenes.id === 'principal') Scenes.give(nextTrick()); }
    if (mode === 'page' && still > 0.6 && fighting() && solo(run.duel) && !act.wrath && act.s.hp < 0.68) Scenes.brace();
    return rest ? Scenes.work(20) || spare(12) : covered ? Scenes.work(6, true) : open || mode === 'title' || mode === 'stall' ? Scenes.work(5) : mode === 'page' && !Cine.active && (still > 0.35 || listening) ? Scenes.work(4) || Fx.warm() : errands.length ? Scenes.work(1) : false;      // one thing a frame, even while the show goes on
  }

  // ================================================================ a phone that is hot, old or busy
  /* Stage.governor reads the gaps between frames. What it wishes for happens when nobody is looking: fewer pixels in a quiet moment
     on the page or on the title, more of them only behind a sheet of paper. This phone starts there next time */
  /* a browser that is driven by a script says how busy that machine is, not how good a phone is: there the wish is only noted
     (BT.Game.debug().pace) and everything stays at full quality, unless the address ends in #pace */
  const free = !navigator.webdriver || /#pace/.test(location.hash), pace = Stage.governor(free ? U.store.get('pace', {}) : {}); Stage.fine(pace.level); Stage.watch(pace);
  let rehearsing = false, idle = 0, kept = null, odd = 0, wiped = false;      // wiped: the canvas has a new size and nothing on it
  function relieve() {
    const calmNow = covered || (still > 0.3 && mode !== 'dark' && !Cine.active && !Cine.wiping && !rehearsing);
    if (!calmNow) return; if (pace.ask) { if (free) Stage.blank(12); pace.ask = false; }      // twelve frames without a brush stroke: how fast is this glass when it has nothing to do?
    if (!free || pace.want === pace.level || (pace.want < pace.level && !covered)) return;
    Stage.fine(pace.want); wiped = true; pace.moved(Stage.stamp); U.store.set('pace', pace.memory);
  }
  /* nobody has touched anything for a while: breathing looks the same at half the frames, and the phone stays cool */
  function doze(dt, busy) {
    idle = seq || thumb || (Cine.active && !(onMap && !Cine.active.busy)) || covered || busy || listening ? 0 : idle + dt;
    Stage.rest(idle > 20 ? 50 : idle > 6 || (UI.open && mode === 'page') ? 33 : still > 1 && pace.period && pace.period < 12 ? 16 : 0);      // and nobody breathes at 120 a second
  }
  const wake = () => { idle = 0; Stage.rest(0); Stage.blank(0); };

  // ================================================================ the opponent's face
  /* One state object for whoever sits there. Moods have a length and fall back to how they feel about the page. */
  const act = {
    boss: false, still: null, frozen: 0,          // still: so many seconds until they stop moving altogether, null: they move. frozen: the moment they stopped in
    base: 'idle', until: 0, talk: 0, talkTo: 0, wrath: 0, up: false, sil: null, dark: 0, next: null, eyeCandy: 0,
    /* one more turn and you are out: they have done the same sum. A finger on the way out wipes that off their face */
    get rest() { const q = Hud.risk; return this.base === 'windup' || this.base === 'dying' ? this.base : q.mortal ? 'smug' : q.saved ? 'rattled' : this.base; },
    /* flood: how far their color has come into the black and white room. load: how much you have ready for them and have not used yet */
    s: { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 120 }, lift: 0, beat: 0, flood: 0, load: 0, calm: false },
    seat(boss) { Object.assign(this, { boss, base: 'idle', until: 0, talk: 0, talkTo: 0, wrath: 0, up: false, dark: 0, next: null, still: null, frozen: 0 }); this.lit(); Object.assign(this.s, { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, lift: 0, flood: 0, load: 0 }); },
    /* a mood for a while; a longer or stronger one is not interrupted by a lesser */
    feel(mood, secs) {
      const rank = { idle: 0, think: 1, smug: 2, rattled: 3, hurt: 4, dread: 4.5, windup: 5, attack: 6, roar: 7, dying: 8 };
      if (this.until > 0 && rank[mood] < rank[this.s.mood]) { if (rank[mood] > 2) this.next = { mood, secs, t: now }; return; } this.next = null;      // first it hurts, then they notice what else you did
      if (this.s.mood !== mood || mood === 'attack' || mood === 'hurt') { this.s.mood = mood; this.s.moodT = 0; } this.until = secs;
    },
    /* what the page makes them feel when nothing is happening */
    settle() {
      const D = run && run.duel; if (!D || D.over) return;
      const sp = D.plan.special; this.base = this.boss && sp && sp.in <= 1 ? 'windup' : !this.boss && !solo(D) && D.foe.hp < D.foe.hpMax * 0.3 ? 'rattled' : 'idle';
      const corner = (q) => q.r <= 0 && q.c <= 0; this.up = D.plan.places.some(corner) || !!(sp && sp.cells.some(corner)) || !!(D.eraser && D.eraser.cells.some(corner));     // their hand is not allowed to hide what is coming
      const was = this.wrath; this.wrath = this.boss ? (D.foe.phase - 1) / (R.TUNING.phases[D.foe.subject === 'principal' ? 'principal' : 'boss'].length) : solo(D) && (D.foe.enraged || D.foe.hp <= D.foe.hpMax / 2) ? 1 : 0; if (this.wrath > was) jot('worse');
    },
    lookAt(r, c) { const q = Board.cell(r, c); if (q) this.s.look = Stage.pageToScene(q.x, q.y); },
    /* what their eraser is up to (BT.Eraser.tell): a small smile when it has got one of yours, and that look when it comes back. When it was one of their own it takes a moment */
    sees(k) {
      if (k === 'touch') buzz(6); else if (k === 'rub') buzz([14, 46, 10, 50, 10, 50, 10]);
      const f = { hit: ['smug', 1], own: ['smug', 0.26], back: ['rattled', 1.4], air: ['rattled', 1], held: ['rattled', 1.2], drop: ['rattled', 1.1] }[k]; if (!f) return; this.until = 0; this.feel(...f); if (k === 'own') this.next = { mood: 'rattled', secs: 1.3, t: now };
    },
    /* a spot on the glass */
    watch(x, y) { const v = Stage.view; this.s.look = { x: (x - v.cx) / v.s, y: (y - v.desk) / v.s }; },
    /* one flat black shape of them, for two frames at the end. Only as tall as they are, and gone right after */
    cutOut() {
      const sc = Scenes.sc, v = Stage.view; if (!sc || this.sil || Stage.calm) return; const cv = Ink.canvas(Math.round(v.W * v.dpr), Math.round((v.desk + 10) * v.dpr)), g = cv.getContext('2d'), P = this.boss ? sc.palette : null;
      Stage.scene(g); (this.boss ? sc.boss : sc.student)(g, now, this.s); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = P ? P.ink : INK; g.fillRect(0, 0, cv.width, cv.height); const col = P ? P.accent : '#4058ea', a = anchors; g.globalCompositeOperation = 'source-over';
      /* and two crosses where the eyes were. They are yours */
      if (a) { Stage.screen(g); g.lineCap = 'round'; g.strokeStyle = col; const gap = a.eyes.length > 1 ? Math.hypot(a.eyes[0].x - a.eyes[1].x, a.eyes[0].y - a.eyes[1].y) : 99; a.eyes.forEach((e) => { const r = Math.min(clamp(e.r * 1.3, 17, 44), gap * 0.36); for (const [d, w] of [[1, 0.56], [-1, 0.46]]) { g.lineWidth = r * w; g.beginPath(); g.moveTo(e.x - r * d, e.y - r); g.quadraticCurveTo(e.x + r * 0.1, e.y, e.x + r * d * 1.04, e.y + r); g.stroke(); } }); g.lineWidth = 7; g.beginPath(); g.ellipse(a.mouth.x, a.mouth.y + 8, clamp(a.w * 0.16, 8, 20), clamp(a.w * 0.2, 9, 24), 0, 0, 7); g.fillStyle = col; g.fill(); }
      this.sil = { cv, left: Infinity, col };
    },
    lit() { if (this.sil) Ink.drop(this.sil.cv); this.sil = null; },
    step(dt) {
      const s = this.s, D = run && run.duel, k = Board.speed || 1; if (this.sil && (this.sil.left -= dt) < 0) this.lit(); if (this.dark) this.dark += dt * k; const late = s.mood === 'dying' && this.boss && s.moodT > 0.5 ? 0.6 : 1; if (!act.frozen) s.moodT += late * dt * (s.mood === 'attack' ? k : Math.min(k, 1.5));
      if (this.until > 0) { this.until -= dt * (s.mood === 'attack' ? k : Math.min(k, 1.5)); const q = this.next; if (this.until <= 0 && q && now - q.t < 1.1) { this.next = null; this.feel(q.mood, q.secs); } else if (this.until <= 0 && s.mood !== this.rest) { s.mood = this.rest; s.moodT = 0; } } else if (s.mood !== this.rest) { s.mood = this.rest; s.moodT = 0; }
      if (Strike.paper) { const p = Strike.tip; if (p) this.watch(p.x, p.y); }                                          // nobody can look away from that
      if (this.eyeCandy > 0) { this.eyeCandy -= dt; if (!thumb && !seq) { const q = Hud.spot('candy'); this.watch(q.x, q.y); } }      // they are counting too
      s.hurt = Math.max(0, s.hurt - dt * 1.9); this.talkTo = Math.max(0, this.talkTo - dt); this.talk += ((this.talkTo > 0 ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 14)); s.talk = this.talk;
      const lift = this.up || (thumb && thumb.kind === 'page') || !!aim || caret ? 1 : 0; s.lift += (lift - s.lift) * (1 - Math.exp(-dt * 13)); if (Math.abs(lift - s.lift) < 0.01) s.lift = lift;
      const load = D && !D.over && !(seq && seq.blade) ? Loaded.heat : 0; s.load = (s.load || 0) + clamp(load - (s.load || 0), -dt * 6, dt * 2.4); jitters(this, s, dt);
      if (BT.Eraser && BT.Eraser.here && !thumb && mode === 'page') { const q = BT.Eraser.gaze(Board.now, !!seq); if (q) s.look = Stage.pageToScene(q.x, q.y); } if (boop.t < 0.8) this.watch(boop.x, boop.y);      // the line, your thumb, the eraser. And when one of them moves nobody looks anywhere else
      s.enraged += clamp(this.wrath - s.enraged, -dt * 2, dt * 1.6); if (D) s.hp = clamp(D.foe.hp / D.foe.hpMax); s.calm = !!Stage.calm;
      /* every blow lets some of it in, as much as it took off them, and not before it has been seen to land */
      if (!this.boss && D && mode === 'page') { const H = Hud.state, to = D.over === 'win' ? 1 : H.hpMax > 1 ? clamp(1 - H.hp / H.hpMax) : 0; s.flood += clamp(to - s.flood, -dt * 6, dt * (s.calm ? 9 : 1.4)); } s.beat = s.calm ? 0 : Cine.kit.beat(now).hit * (unlocked ? 0.8 : 0.35);
    },
  };
  /* What is loaded is loaded at them, and they know it. s.load is for the drawings (they glance at it, stiffen, lean away). Until every one of them can do that, the
     moods they have do the job: past the middle the smile goes, near the end they hide. Their eyes go back and forth between the line and your thumb */
  let glance = 0;
  function jitters(a, s, dt) {
    if (seq || !run || !run.duel || run.duel.over || s.load < 0.12) return; glance -= dt; const n = Loaded.number; if (n && !thumb && glance < 0) { glance = 0.5 + 1.3 * Math.random() * (1.2 - s.load); if (Math.random() < 0.35 + 0.6 * s.load) a.lookAt(...onPage(n)); else s.look = { x: 40 * (Math.random() - 0.5), y: 40 }; }
    if (a.until <= 0 && !learned()) { const m = s.load > 0.82 ? 'dread' : s.load > 0.5 ? 'rattled' : null; if (m && s.mood !== m) { a.base = m; } else if (!m && (a.base === 'dread' || a.base === 'rattled') && s.load < 0.45) a.settle(); }
  }
  const onPage = (n) => { const q = Board.hit(n.x, n.y); return q ? [q.r, q.c] : [0, 0]; }, learned = () => { const sc = Scenes.sc; return !!(sc && sc.moods && sc.moods.includes('load')); };
  let now = 0;
  /* Every character tells the doodles where its eyes and its mouth are, in every frame. That is worth listening to: ink has to know what it may not lie on */
  let anchors = null;
  if (BT.Doodles) { const put = BT.Doodles.draw; BT.Doodles.draw = (g, t, f) => { if (f && f.eyes && f.eyes.length && !f.echo && (g.canvas === Stage.canvas || g.canvas === kept)) { const m = g.getTransform(), d = Stage.view.dpr, at = (x, y) => ({ x: (m.a * x + m.c * y + m.e) / d, y: (m.b * x + m.d * y + m.f) / d }), k = Math.hypot(m.a, m.b) / d; if (!anchors || f.eyes.length >= anchors.eyes.length) anchors = { t: now, eyes: f.eyes.map((e) => Object.assign(at(e[0], e[1]), { r: e[2] * k })), mouth: at(f.mouth[0], f.mouth[1]), chin: at(f.chin[0], f.chin[1]), brow: at(f.brow[0], f.brow[1]), w: Math.max(f.brow[2], f.mouth[2]) * k }; } put(g, t, f); if (f && !f.echo && (g.canvas === Stage.canvas || g.canvas === kept)) Strike.stick(g); }; }
  function findFace() {
    const a = anchors && now - anchors.t < 0.5 ? anchors : null; if (!a) { Fx.face = null; return; } const xs = a.eyes.map((e) => e.x), x = (Math.min(...xs) + Math.max(...xs) + a.mouth.x) / 3;
    Fx.face = { x, y: (a.eyes[0].y * 0.6 + a.mouth.y * 0.4), w: clamp(Math.max(a.w * 1.15, (Math.max(...xs) - Math.min(...xs)) * 0.95), 46, 130), h: clamp(Math.abs(a.chin.y - a.brow.y) * 0.62, 46, 120) }; Fx.face.w = Math.max(Fx.face.w, Fx.face.h * 0.92);
  }

  // ================================================================ drawing a frame
  function drawBack(g, t) {                                   // the room, and whoever is in it
    const sc = Scenes.sc; Stage.screen(g); g.fillStyle = INK; g.fillRect(0, 0, Stage.view.W, Stage.view.H); if (!sc) return; anchors = null;
    Stage.scene(g); (act.boss ? sc.world : sc.classroom)(g, t, act.s); if (!act.boss) drawWalls(g); wobbly(() => { Stage.scene(g); (act.boss ? sc.boss : sc.student)(g, t, act.s); }); if (act.boss) drawWalls(g);
  }
  /* the light goes out and somebody in there opens his eyes. He is already what he is going to be; you just cannot see it yet */
  function drawDark(g) {
    const v = Stage.view, open = ease.outBack(clamp((act.dark - 0.05) / 0.1)), j = Ink.boil, two = anchors && anchors.eyes.length ? anchors.eyes : [-1, 1].map((d) => Object.assign(Stage.sceneToScreen(d * 44, -196), { r: 24 * v.s })), mid = two.reduce((n, e) => n + e.x, 0) / two.length;
    Stage.screen(g); g.fillStyle = Scenes.sc ? Scenes.sc.palette.ink : INK; g.beginPath(); g.rect(-2, -2, v.W + 4, v.H + 4);
    if (open > 0.02) two.forEach((e, i) => { const d = two.length < 2 ? 1 : e.x < mid ? -1 : 1, w = Math.max(17, e.r * 1.35), h = w * 0.62 * open, a = (j * 2.1 + i) % 3; g.moveTo(e.x - d * w, e.y + h * 0.35); g.lineTo(e.x + d * w * 1.12, e.y - h * 1.05 - a); g.quadraticCurveTo(e.x + d * w * 0.9, e.y + h * 0.9, e.x + a, e.y + h); g.quadraticCurveTo(e.x - d * w * 0.7, e.y + h * 0.95, e.x - d * w, e.y + h * 0.35); });
    g.fill('evenodd');
  }
  function drawHand(g, t) { const sc = Scenes.sc; if (act.dark || (act.sil && act.sil.left < 9)) return; if (sc) wobbly(() => { Stage.scene(g); (act.boss ? sc.bossHand : sc.studentHand)(g, t, act.s); }); }
  /* on twos: every other frame the room is the one we already have */
  function drawFar(g, t) {
    if (act.sil && act.sil.left < 9) { const v = Stage.view; Stage.screen(g); g.fillStyle = act.sil.col; g.fillRect(0, 0, v.W, v.H); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(act.sil.cv, 0, 0); return; }
    if (act.dark) { drawBack(g, t); drawDark(g); return; }
    if (!Stage.extras.twos) { if (kept) { Ink.drop(kept); kept = null; } drawBack(g, t); return; }
    const w = Stage.canvas.width, h = Stage.canvas.height; if (!kept || kept.width !== w || kept.height !== h) { Ink.drop(kept); kept = Ink.canvas(w, h); odd = 0; }
    if (odd++ % 2 === 0) drawBack(kept.getContext('2d'), t); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(kept, 0, 0);
  }
  /* Under a picture that is held nobody sees the room, so nobody paints it (Epic.covers), unless Epic wants to look at it itself (Epic.hungry). In the hush the stroke is not part of the living picture:
     it is the one thing in the other one that has a colour */
  function drawPage(g, t, dt) {
    const ts = act.frozen || t, hid = Epic.covers && !Epic.hungry; if (!hid) { drawFar(g, ts); findFace(); } Board.draw(g, t, dt); if (wink) drawWink(g, dt); if (!hid) drawHand(g, ts);
    drawDust(g, dt); if (seq && seq.still) { g.save(); g.beginPath(); g.rect(0, 0, 0, 0); g.clip(); Strike.draw(g, dt); g.restore(); } else Strike.draw(g, dt); Fx.draw(g, t, dt); Hud.draw(g, t, dt); drawGone(g, dt); if (klass && klass.draw) klass.draw(g, t, dt); Epic.draw(g, dt); veil(Epic.covers);
  }
  /* slips of paper belong to the living picture (game.css, [data-epic]) */
  let veiled = false; const veil = (on) => { if (on === veiled) return; veiled = on; const d = document.documentElement.dataset; if (d) d.epic = on ? '1' : ''; };
  /* what comes out of a pocket does not go back in. It has half a second to do what it does, over the pocket, and then there is nothing left of it */
  let gone = [];
  function letGo(id) { const n = 'pocket_' + id; if (!BT.Acts || !BT.Acts.has(n)) return; const q = Hud.spot(id); gone.push({ id: n, x: q.x, y: q.y - 34, t: -0.16, secs: BT.Acts.secs(n), pal: act.boss && Scenes.sc ? Scenes.sc.palette : 'ink' }); }
  function drawGone(g, dt) { if (!gone.length) return; Stage.screen(g); gone.forEach((q) => { if (q.t >= 0) BT.Acts.draw(g, q.id, q.x, q.y, 62, clamp(q.t / q.secs), { palette: q.pal, big: 0.9, gone: true, t: q.t }); q.t += dt; }); gone = gone.filter((q) => q.t < q.secs); }

  /* The way in. The map ends in the light that comes out of the room, and the light turns out to be paper: a page whips away, and class has begun */
  function walkIn(P) {
    const edge = Array.from({ length: 15 }, (_, i) => Ink.noise1(i * 1.3, 77) * 12), n = 14; if (walked) { stats.doors.push(Math.round(performance.now() - walked)); walked = 0; }
    Cine.wipe({ dur: 0.42, draw(g, t, p) {
      const v = Stage.view, y = v.H * (1 - p * p * p * 1.25), Y = (i) => y + edge[i] + (i / n - 0.5) * 90 * (1 - p) - 60 * Math.sin(p * Math.PI) * Math.sin(i / n * Math.PI);
      const sheet = (e) => { g.beginPath(); g.moveTo(-4, -4); g.lineTo(v.W + 4, -4); for (let i = n; i >= 0; i--) g.lineTo(i / n * v.W + (i === n ? 4 : i === 0 ? -4 : 0), Y(i) + e); g.closePath(); };
      g.save(); sheet(16); g.fillStyle = P.ink; g.fill(); sheet(6); g.fillStyle = P.accent; g.fill(); sheet(0); g.clip(); g.fillStyle = P.pale; g.fillRect(0, 0, v.W, v.H); rules(g, v, p * 0.42); g.restore();
    } });
  }
  /* the light behind the door turns out to be paper: it rules itself, line by line from the bottom, while it is already being torn away. s: seconds since */
  function rules(g, v, s) {
    const gap = 27 * v.W / 390, n = Math.floor((v.H - gap * 2.4) / gap), far = (i) => clamp((s + 0.05 - i * 0.0045) / 0.13), out = (u) => 1 - (1 - u) * (1 - u) * (1 - u);
    for (let i = 0; i <= n; i++) { const x = out(far(i)) * (v.W + 8) - 4, y = gap * 2.4 + (n - i) * gap, a = Ink.noise1(i * 3.1, 12), b = Ink.noise1(i * 3.1, 40); if (x > 0) Cine.kit.dline(g, [[-4, y + a, 1.1], [x * 0.5, y + b, 1.5], [x, y + a * 0.4, x < v.W ? 0.2 : 1]], '#a9b7cf'); }
    const y = out(far(4)) * (v.H + 8); if (y > 8) Cine.kit.dline(g, [[v.W * 0.115, v.H + 4, 1.6], [v.W * 0.117, v.H + 4 - y * 0.5, 2.2], [v.W * 0.113, v.H + 4 - y, y < v.H ? 0.3 : 1.6]], '#d3231b');
  }
  Cine.pageWipe = walkIn;
  /* Two bites left, and the walls come closer: five fat strokes of their red from each side, towards the face in the middle, further in with every bite you can not
     afford. They jump when your heart does. The person in the room stands in front of them; a boss is too big for that, so there they stay at the edge */
  const walls = { k: 0, v: 0, art: null };
  function feelWalls(dt) { const d = Math.min(dt, 0.033), to = mode === 'page' ? [0, 0.34, 0.64, 1][nerves()] : 0; walls.v += ((to - walls.k) * 150 - walls.v * 15) * d; walls.k = Math.max(0, walls.k + walls.v * d); if (!to && walls.k < 0.012) walls.k = walls.v = 0; }
  function growWalls() {
    Ink.seed(48100); const R1 = Ink.rnd(481); return [0, 1].map(() => [[31, 27, 62], [82, 42, 104], [139, 31, 70], [190, 47, 118], [248, 36, 80]].map(([y, h, l]) => {
      const H = h * R1.range(0.9, 1.15) / 2, L = l * R1.range(0.88, 1.14), m = y + R1.range(-7, 7), tip = (142 - m) / 190 * L, b = R1.range(-6, 6); return { m, f: Ink.form(`-12,${-H}! ${L * 0.42},${tip * 0.42 - H * 0.66 + b} ${L},${tip}! ${L * 0.34},${tip * 0.34 + H * 0.78 + b} -12,${H}!`, { w: [1.8, 4.6], rough: 1.1, step: 5 }) };
    }));
  }
  function drawWalls(g) {
    if (walls.k <= 0) return; const v = Stage.view, boss = act.boss, P = boss && Scenes.sc ? Scenes.sc.palette : { ink: INK, hot: '#d3231b' }, k = walls.k * (boss ? 0.62 : 1), tall = (v.desk - v.top) / 290; walls.art = walls.art || growWalls();
    walls.art.forEach((side, s) => side.forEach(({ m, f }, i) => { const q = clamp(k * (1 + 0.16 * Math.sin(i * 2.4 + s)), 0, 1.25); Stage.screen(g); if (s) { g.translate(v.W, 0); g.scale(-1, 1); } g.translate(-3, v.top + m * tall); g.scale(q * v.W / 390, (0.5 + 0.5 * q) * tall); f.draw(g, P.hot, P.ink); }));
  }

  let covered = false, look = 0, caret = null;                // caret: the square the arrow keys are on
  const stats = { n: 0, turns: {}, doors: [], diary: [], ms: new Float32Array(600), gap: new Float32Array(600) };
  /* when the day got where, by the clock of the game. tools/play.mjs reads it: how long is the way from the last blow to the next decision? */
  const jot = (what) => { stats.diary.push([what, +now.toFixed(2)]); if (stats.diary.length > 400) stats.diary.shift(); };
  let lastFrame = 0, usual = 4;                               // what drawing takes when nothing new has to be painted, script only, ms
  function frame(g, t, dt) {
    const t0 = performance.now(), made = Ink.made; now = t; relieve(); if (act.still !== null && act.still !== undefined && act.still > 0) { act.still -= dt; if (act.still <= 0) { act.still = 0; act.frozen = t; } } if (act.still === null || act.still === undefined) act.frozen = 0;
    runTimers(dt); setPace(dt); foresee(); linger(); boop.t += dt; act.step(dt); feelMusic(dt); runNotes(dt); danger(); pulse(dt); feelWalls(dt); mutter();
    /* a full screen of paper hides everything: let the phone rest */
    if (--look < 0) { look = 8; const l = UI.open && document.querySelector('#ui .layer.full:not(.title):not(.leaving)'); covered = !!l && t0 - (l.since = l.since || t0) > 420; } if (!UI.open) covered = false;
    try {
      if ((!covered || wiped) && !Cine.frame(g, t, dt)) {
        if (mode === 'title') Cine.title(g, t, dt); else if (mode === 'stall') Cine.stall.draw(g, t, dt); else if (mode === 'page') drawPage(g, t, dt); else { Stage.screen(g); g.fillStyle = '#120c14'; g.fillRect(0, 0, Stage.view.W, Stage.view.H); }
      }
      Cine.over(g, t, dt); wiped = false;
    } catch (e) { const s = 'drawing ' + (Cine.active ? 'a cinematic' : mode) + ' ' + (Scenes.id || ''); if (!trouble.some((x) => x.startsWith(s))) oops(s, e); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    const t1 = performance.now(), extra = chores(dt), scene = Cine.active; doze(dt, extra);
    const end = performance.now(), mine = t1 - t0; if (Ink.made === made || extra) usual += (Math.min(mine, usual * 3 + 2) - usual) * 0.05; else Stage.spent(Math.max(0, mine - usual)); if (extra) Stage.spent(end - t1);      // pictures painted in passing, and on purpose
    stats.ms[stats.n % 600] = end - t0; stats.gap[stats.n % 600] = lastFrame ? t0 - lastFrame : 16; lastFrame = t0; stats.n++;
    /* what this frame was, for the governor. A cinematic with pictures of its own proves nothing about the game */
    return covered ? (extra ? 'own' : 'blank') : scene || mode === 'dark' ? 'own' : 'work';
  }

  // ================================================================ the presenter
  let seq = null;                                             // what is being played, or null while the game waits for a thumb
  const BIG = { phase: 1, win: 1, loss: 1, special: 1, confiscate: 1 };       // never skipped, never quite as fast
  /* A page that has a lot to say says it faster and faster. The few moments that are worth a moment (seq.grand) are told in their own time,
     and the last blow in slower time than that (seq.slow) */
  function setPace(dt) {
    const base = UI.prefs ? UI.prefs.speed : 1; if (!seq) { Board.speed = base; return; }
    seq.time += dt; const S = seq.slow[0], slow = (BIG[seq.now] && !seq.brisk) || seq.grand, ramp = 1 + clamp((seq.time - 1.4) / 3) * 2.2;
    if (S && !seq.hurry) { S.left -= dt; Board.speed = base * S.k; if (S.left <= 0) seq.slow.shift(); } else Board.speed = base * (seq.hurry ? (slow ? 2 : 6) : seq.eager ? (slow ? 1.5 : seq.foe || seq.breath ? 6 : 2.4) : slow ? 1 : ramp * (seq.foe && seq.scored ? 1.5 : 1));      // after a blow like that nobody wants to watch them write
    seq.clock += dt * Board.speed;
  }
  const beat = (s) => pause(s / (Board.speed || 1));
  const play = (e) => { e = plainly(e); return Promise.all([Board.play(e), Hud.play(e)]); };
  /* until the show has got that far, however fast it is being told */
  async function until(t, me) { while (me.clock < t && !me.dead && !me.skip) await pause(0.001); }
  const landed = async (me) => { for (let i = 0; Fx.flying && !me.dead && !me.skip && i < 240; i++) await pause(0.001); };
  const THEIRS = { rattled: 1, foeLine: 1, bell: 1, turn: 1, intent: 1, hit: 1 };
  const theirs = (e) => THEIRS[e.t] || (e.t === 'mark' && e.src === 'foe') || (e.t === 'special' && e.stage !== 'telegraph') || (e.t === 'twist' && e.stage !== 'move');
  const closes = (e) => theirs(e) || BIG[e.t];

  // ---------------------------------------------------------------- the director
  /* How big is a number, by itself? 0..5, one step for every zero. But a day gets used to things: what is a tenth of a percent of your best is
     small however many digits it has */
  let crest = 0, longest = 0;                                 // the biggest blow of the day and its longest chain, as far as they have been shown
  const roomOf = (n) => { const r = n < 100 ? 0 : n < 400 ? 1 : n < 2000 ? 2 : n < 1e4 ? 3 : n < 1e5 ? 4 : 5; return Math.max(0, r - (n < crest / 30 ? 1 : 0) - (n < crest / 300 ? 1 : 0)); };
  /* The whole turn is known before the first of it is shown. Scores that follow each other are a run. For each score: {tier, room, link: which of the run, hold: more is coming, mute, kill: it is the
     last blow, end: the last of its run, run} */
  function direct(events) {
    const plan = new Map(), runs = []; let g = null, end = events.findIndex((e) => e.t === 'win'); if (end < 0) end = events.length;
    events.forEach((e, i) => { if (e.t === 'score' && !e.wasted) { if (!g) runs.push(g = { list: [], sum: 0, tier: 0, last: 0 }); g.list.push(e); g.sum += e.damage; g.tier = Math.max(g.tier, e.tier); g.last = i; } else if (closes(e)) g = null; });
    if (!runs.length) return plan;
    const all = R.tapTotal(events), record = all > crest && all >= 200, top = runs.reduce((a, b) => (b.sum > a.sum ? b : a)), lethal = events.some((e) => e.t === 'win') && runs.filter((q) => q.last < end).pop();
    runs.forEach((q) => {
      const L = q.list, n = L.length; q.kill = q === lethal; q.best = record && q === top; q.room = Math.max(roomOf(q.sum), q.best ? 2 : 0);
      const after = events.slice(q.last + 1), next = after.findIndex((e) => e.t === 'score' && !e.wasted), rest = next < 0 ? after : after.slice(0, next); q.mute = rest.some((e) => e.t === 'special' || e.t === 'phase') || (q.tier < 3 && rest.some((e) => e.t === 'rattled'));      // no remark that would be cut off in the middle of the word
      let sum = 0; L.forEach((e, i) => { sum += e.damage; const end1 = i === n - 1; plan.set(e, { tier: e.tier, room: end1 ? q.room : Math.min(q.room, roomOf(sum)), link: i + 1, hold: !end1, mute: !end1 || q.kill || q.mute, kill: q.kill && end1, end: end1, run: q }); });
    });
    return plan;
  }
  /* what the page has to know about it: a boss gets a breath before the last blow */
  function brief(me) { const S = Board.state, k = S && act.boss && [...me.plan].find(([, p]) => p.kill); if (k) S.big = k[0]; }

  // ---------------------------------------------------------------- more than a blow
  /* BT.Epic tells every blow that has lines in it: the number in your own hand, the hush, the cuts, the colours of a chain and its sum. Its head says how. Here is only what it has to know, and when.
     There is ONE number at a time. As long as it stands on the page the strip calls the moves by their names and keeps the sum to itself; when it has gone home into their health the strip
     writes it down (Hud.chain 2, Hud.land). What BT.Fx throws carries no number then (scene.told).
     me.show: what Epic.read made of the events   me.cut: the scores in it, one after the other   me.begun   me.still: the hush, the stroke lies there and is painted by Epic   me.over: Epic.end */
  const solid = () => act.boss || (!!run && !!run.duel && solo(run.duel)), toBeat = () => { const s = unlocked && A.toBeat ? A.toBeat(0.12, 0.32) : null; return s === null ? 0.2 : s; };
  const staging = (P, p) => {
    const lv = p ? clamp(Math.max(p.room, p.tier), 0, 5) : 0; return { lines: P.lines, pulls: P.pulls, cuts: P.cuts, total: P.total, number: P.number, id: Scenes.id, boss: solid(), palette: Scenes.sc && Scenes.sc.palette, deepest: longest, speed: UI.prefs ? UI.prefs.speed : 1,
      stay: P.lines > 1 ? 0.62 : [0.26, 0.28, 0.32, 0.36, 0.4, 0.44][lv], eyes: () => anchors && anchors.eyes, face: () => Fx.face, stroke: (g) => Strike.lie(g), hand: (g) => drawHand(g, now), beat: toBeat, sound: heard, goal: () => Hud.edge(), paid: () => Hud.land() };
  };
  /* what it asks for by name: `more than a blow` in src/audio/sfx.js */
  function heard(id, o) { if (id === 'cap' || id === 'tear') buzz(14); else if (id === 'sum') buzz([20, 20, 50]); sfx('epic_' + id, o); }
  /* the last of it has landed. What a hit leaves behind (ink that clears, soaks in, comes up again) is told underneath, while the sum stands there */
  const closing = (me) => { const P = me.show; if (!me.over) me.over = Epic.end({ total: P.sum, last: P.last, missed: P.missed, best: !!(me.run && me.run.best) }); };
  /* The end of a run of scores: nothing of theirs begins before it is over, and a big one gets a moment before they pick up the pencil (next: their turn is what comes now). A thumb is never kept waiting for that */
  async function curtain(me, next) {
    const q = me.run, P = me.show, over = me.over, chain = !!me.cut && me.cut.length > 1; if (over) await guard(over, 9, 'the end of a blow'); me.run = me.show = me.cut = me.over = null; me.begun = false; if (!q || me.dead) return; Hud.chain = 0;
    if (chain) { me.time = Math.min(me.time, 1); me.clean = me.clock + 0.4; if (q.kill) { lastBlow(me, q, true); return; } }
    if (me.skip) { Fx.silence(0.05); return; } if (me.hurry || q.kill || chain || !next) return; if (P ? P.lines > 1 || q.tier > 2 : q.tier > 2) { await landed(me); await beat(P ? 0.42 : 0.16); }
  }
  /* your pen leaks, and there is a face. One drawing for every blow that hurt, two for a line of five */
  function vandal(q) {
    const D = BT.Doodles; if (!D || !run || (q.tier < 2 && !q.kill) || q.done) return; q.done = true; D.list = run.doodles = run.doodles || []; const seed = (run.seed + run.taps * 37 + run.doodles.length * 11) >>> 0;
    D.add(seed, 0.13); if (q.list.some((e) => e.lines.some((l) => l.cells.length > 4))) D.add(seed + 5, 0.13);
  }
  /* it hurts, and how much is written on their face. That stays longer than anything that could lie on top of it */
  function flinch(tier, again) { act.s.hurt = clamp(0.35 + 0.16 * tier); const secs = 0.7 + 0.14 * tier; if (again && act.s.mood === 'hurt') { act.until = Math.max(act.until, secs); return; } act.until = 0; act.feel('hurt', secs); }      // again: the next link of a chain. They are still in it, and it only gets worse

  // ---------------------------------------------------------------- the last blow
  /* Time slows down. For the principal it stops altogether first: he has been waiting for this for thirty years */
  async function brink(me) {
    if (me.hurry || Stage.calm) return; Hud.hush(); const boss = run.duel.foe.subject === 'principal' && act.boss; act.cutOut(); if (boss) { sfx('hush', { secs: 0.4, tier: 5 }); me.slow.push({ left: 0.42, k: 0.012 }); } me.slow.push({ left: 0.24, k: 0.25 });
    const t = me.clock + 0.06; await until(t, me);
  }
  /* The last stroke does not hit them. It leaves the page and goes on, slowly, across the whole face. No music, no number, no word. Then they sit there
     with it, and for a second nothing happens at all */
  function crossOut(me, q, arm) {
    if (me.down) return; me.down = true; me.slow.length = 0; me.grand = true; me.crossing = true; const boss = act.boss, last = run.duel.foe.subject === 'principal' && boss, slow = Stage.calm, up = slow ? 0 : 0.3, lead = me.hurry ? 0 : slow ? 0.05 : last ? 0.42 : boss ? 0.24 : 0.12, secs = slow ? 0.22 : me.hurry ? 0.25 : last ? 1.1 : boss ? 0.8 : 0.62, still = me.hurry ? 0.2 : last ? 1.5 : boss ? 1 : solo(run.duel) ? 0.6 : 0.45;
    act.until = 0; act.feel('dread', 60); act.s.hurt = 0; me.free = Infinity; me.stillness = still; pause(up + lead * 0.4).then(() => { if (!me.dead) Fx.silence(0.12); }); me.clean = me.clock + up + lead + secs + still + 0.3; Hud.hush(); sfx('epic_hush', { secs: up + lead + secs + still }); pause(up + lead).then(() => { if (!me.dead) sfx('cross_out', { secs }); });      // silence, bristles, silence
    guard(arm ? Strike.arm() : Strike.arrive(), 2, 'the arm').then(() => { Strike.let(0.14); return Strike.cross({ lead, secs }); }).then(() => { if (me.dead && !run) return; me.free = me.clock + still; me.crossed = true; act.until = 0; act.feel(crossed(), 60); act.s.hurt = 0; act.still = 0.15; buzz([12, 40, 12]); Hud.snap(); });
  }
  /* until everybody has learned to be crossed out, being struck dumb will do */
  const crossed = () => { const sc = Scenes.sc; return sc && sc.moods && sc.moods.includes('crossed') ? 'crossed' : 'rattled'; };
  function lastBlow(me, q, arm) {
    if (me.down) return; if (me.blade) return crossOut(me, q, arm); me.down = true; act.until = 0; act.feel('dying', 60); act.s.hurt = 1; if (act.sil) act.sil.left = 0.085; me.slow.length = 0; me.grand = true; me.free = me.clock + (act.boss ? 0.72 : 0.64); me.clean = me.free + 0.25; buzz([30, 30, 80]);
    pause(0.12).then(() => { if (me.dead) return; Hud.snap(); Stage.shake(0.4); });
  }
  Hud.on.brink = (e) => { const p = seq && seq.plan.get(e); if (p && p.kill && !seq.blade) brink(seq); };

  // ---------------------------------------------------------------- moments that want the stage for themselves
  /* whatever is still up there goes, and there is a breath of nothing. Costs nothing if nothing was there */
  async function clearStage(me, secs = 0.15) { await landed(me); if (!Fx.busy && !Fx.speaking) return; Fx.silence(0.08); await beat(0.08 + secs); }
  /* The round is yours: he lies there, everybody may see it, and what was too much for him runs down onto the page. But he has another one in him. The light goes, two eyes open, and when it comes
     back it comes back with a roar and with everything he was hiding */
  async function roundTwo(e, me) {
    me.grand = true; await clearStage(me, 0.14); jot('phase'); const foe = run.duel.foe, dead = me.list.some((q) => q.t === 'win'); Hud.say(null);
    if (!dead) {                                             // one frame first: from here on it is told in its own time
      await pause(0.03); act.s.hurt = 1; act.until = 0; act.feel('dying', 3); sfx('arm_slam'); sfx('crowd', { step: 3 }); buzz([60, 30, 60]); Stage.shake(0.6); Fx.callout(R.WORDS.calls.down, 5, { dur: 0.9, page: true, rank: 'last' }); Fx.pour(me.list.filter((q) => q.t === 'spill').flatMap((q) => q.cells));
      await beat(me.hurry ? 0.5 : 0.95); if (me.dead) return; Fx.silence(0.08);
    }
    act.wrath = (e.n - 1) / R.TUNING.phases[foe.subject === 'principal' ? 'principal' : 'boss'].length;
    act.s.look = { x: 0, y: 60 }; act.s.hurt = 0; act.s.enraged = act.wrath; act.until = 0; act.feel('windup', 3); if (!Stage.calm) { act.dark = 0.001; sfx('transform_rumble', { vol: 0.5 }); await beat(0.24); act.dark = 0; } if (me.dead) return;
    act.until = 0; act.feel('roar', 1.7); heat = 0.5; sting('phase'); sfx('phase_roar'); buzz([30, 40, 90]); me.clean = me.clock + 0.8; const shown = play(e); await beat(0.16);
    Fx.callout((R.SUBJECTS[foe.subject].say.stand || [])[e.n - 2] || 'OH NO', 5, { dur: 0.95, page: true, rank: 'phase' }); await guard(shown, 7, 'event phase'); await beat(dead ? 0.15 : 0.32); me.grand = false;
  }
  /* Somebody in Detention has had enough. He has no other shape to come back in, so the light stays on and you see it happen: the band stops, he stops, he looks up from the page. Then he is
     what he has been holding back, and he is loud about it */
  async function worse(e, me) {
    me.grand = true; await clearStage(me, 0.12); jot('phase'); const foe = run.duel.foe, dead = me.list.some((q) => q.t === 'win'), say = R.SUBJECTS[foe.subject].say.stand || []; Hud.say(null); act.s.hurt = 0; act.s.look = { x: 0, y: 150 }; act.until = 0; act.feel('dread', 3); act.still = 0.12;
    if (!me.hurry) { sfx('hush', { secs: 0.4, tier: 5 }); await beat(0.42); if (me.dead) return; act.still = null; act.s.look = { x: 0, y: 20 }; act.until = 0; act.feel('windup', 3); sfx('transform_rumble', { vol: 0.45 }); await beat(0.3); } act.still = null; if (me.dead) return;
    act.wrath = 1; act.s.enraged = Math.max(act.s.enraged, 0.35); act.until = 0; act.feel('roar', 1.5); heat = 0.5; sting('phase'); sfx('phase_roar', { pitch: 3 * (e.n - 2) }); buzz([30, 40, 90]); Stage.shake(0.7); walls.v += 2; me.clean = me.clock + 0.8; const shown = play(e); await beat(0.16);
    Fx.callout(say[Math.min(e.n - 2, say.length - 1)] || 'OH NO', 5, { dur: 0.95, page: true, rank: 'phase' }); await guard(shown, 7, 'event phase'); await beat(dead ? 0.15 : 0.45); me.grand = false;
  }
  /* You rattled them, and the mark they wanted most got away. It cannot believe it: it jumps, twice */
  function joy(c) {
    const S = Board.state, m = S && S.on.get((c.r + 1) * 20 + c.c + 1), q = Board.cell(c.r, c.c); if (!m || !q) return; pause(0.4).then(() => { if (!run || !run.duel) return; sfx('sparkle', { vol: 0.6 }); buzz(12); Fx.flecks(q.x, q.y + q.size * 0.3, { n: 5 }); }); if (Stage.calm) return;      // when the dust has settled
    m.anims.push({ t0: Board.now + 0.4, dur: 0.62, fn: (P, u) => { const k = u < 0.55 ? u / 0.55 : (u - 0.55) / 0.45, h = (u < 0.55 ? 1 : 0.45) * 4 * k * (1 - k); P.lift += h * q.size * 0.42; P.rot += Math.sin(u * Math.PI * 4) * 0.2 * (1 - u); P.sx *= 1 - 0.12 * h + (h < 0.12 ? 0.14 * (1 - u) : 0); P.sy *= 1 + 0.16 * h - (h < 0.12 ? 0.14 * (1 - u) : 0); } });
  }
  /* You used what he was aiming at. He does not know that yet: he winds up, he throws, and it goes nowhere. He looks at his hand */
  async function fizzle(e, me) {
    me.grand = true; await clearStage(me, 0.1); act.up = false; act.until = 0; act.feel('windup', 0.6); await beat(0.26); const at = BT.Scenes[Scenes.id] && BT.Scenes[Scenes.id].attack, dur = at ? at.dur || 0.9 : 0.8;
    act.until = 0; act.feel('attack', dur); sfx('special_fire', { vol: 0.5, pitch: -5 }); Fx.topic = 'fizzle'; me.clean = me.clock + 0.75; act.base = 'idle';
    const shown = play(e); await beat(0.44); act.until = 0; act.feel('rattled', 1.3); act.s.look = { x: 150, y: -70 }; await guard(shown, 7, 'event fizzle'); Fx.topic = null; await beat(0.2); me.grand = false;
  }

  // ---------------------------------------------------------------- the strike
  /* Everything the pen did on the paper has been seen by now, while it did it: the O's are gone and the X's are written. So the events up to 'lift' only tell the page what it is called
     by the rules (Board.play knows an X that was there before it was announced). The sum has been standing on the line all the time, so nothing is counted any more either. When the brush
     gets to their face everything stops for a few frames, the bigger the longer, and then it all lands at once */
  const FREEZE = [1, 2, 3, 5, 7, 9];
  async function strikeOut(e, me) {
    const P = (me.show = Epic.read(me.list)), list = (me.cut = [...P.links.keys()]), first = list[0], p = first && me.plan.get(first), end = P.last && list.length < 2, much = P.lines > 1 && !!first; me.blade = true; me.begun = true;
    if (!Strike.busy) Strike.go(Object.assign(verdict(me.list, end), { ways: me.list.filter((q) => q.t === 'pull') })); heat = Math.min(0.55, heat + 0.1); act.until = 0; act.feel('dread', 0.9); if (list.length > Math.max(2, longest) && BT.Depth) BT.Depth.warm(clamp(list.length - 2, 1, 12));
    Hud.play(e); if (much) { await guard(Strike.lifted(), 5, 'the pen'); if (me.dead) return; me.still = true; } else await guard(end ? Strike.left() : Strike.arrive(), 5, 'the stroke'); if (me.dead) return;
    if (first) await guard(Epic.begin(staging(P, p)), 3, 'the hush'); me.still = false; if (me.dead) return; if (much && !end) Strike.land();
    Loaded.set([]); if (first) Board.blade(first, 0, list.length > 1); me.pen = true; if (much || !p || end) return; const n = FREEZE[clamp(Math.max(p.room, p.tier), 0, 5)]; if (!me.hurry && !Stage.calm) Stage.blank(n);
  }
  /* A new page. The stroke that crossed out the last one goes on: in at the opposite edge, fat and fast, and where it stops an X is waiting */
  async function comeIn(e, me) { await beat(0.14); if (me.dead) return; sfx('slash', { pitch: -4 }); await guard(Strike.enter(Object.assign({ falls: !!run.duel.gravity }, e)), 2, 'the stroke from the last page'); if (!me.dead) await beat(0.1); }

  /* While a brush is on its way nothing stands in line: ink clears, soaks in and comes up again by itself, and the hand is free the sooner */
  const drifts = (e) => (e.t === 'clear' && e.who !== 'O') || e.t === 'stain' || e.t === 'loaded' || e.t === 'again' || (e.t === 'mark' && e.src === 'bleed');
  async function present(events, o = {}) {
    const me = (seq = { list: events, i: 0, time: 0, clock: 0, hurry: false, eager: false, skip: false, dead: false, foe: false, opening: !!o.opening, now: '', scored: false, plan: null, run: null, slow: [], grand: false, breath: false, free: 0, clean: 0, hit: 0, down: false });
    me.plan = direct(events); Board.preview(null); Hud.forecast(null); Board.script(events); brief(me); Fx.scene(null); Fx.topic = null;
    for (; me.i < events.length; me.i++) {
      const e = events[me.i], p = me.plan.get(e); if (me.dead) return false;
      if (me.run && (p ? p.run !== me.run : closes(e))) await curtain(me, theirs(e)); if (me.dead) return false;
      /* k: which score of a show this is. The first has landed already, or the page counts it; every one after it comes back up and strikes again */
      if (p && e.lines.length && !(me.show && me.show.links.has(e))) { me.show = Epic.read(events.slice(me.i)); me.cut = [...me.show.links.keys()]; me.begun = false; } const k = me.cut ? me.cut.indexOf(e) : -1; if (k >= 0) me.run = p.run;
      if (k > 0) { await guard(Epic.link(me.show.links.get(e)), 5, 'a link'); if (me.dead) return false; Board.blade(e, 0, k < me.cut.length - 1); }
      if (me.skip && !BIG[e.t]) { if (k >= 0) { Hud.chain = 2; Hud.play(plainly(e)).catch((err) => oops('event ' + e.t, err)); if (k === me.cut.length - 1) closing(me); } if (e.t === 'say') speak(e, me); continue; }      // the strip has to come to the same sum
      me.now = e.t; me.brisk = e.stage === 'telegraph';
      if (!me.foe && theirs(e)) { me.foe = true; if (!me.opening && !me.hurry) await beat(me.scored ? 0.05 : 0.09); }       // a breath between your turn and theirs
      if (e.t === 'say') { speak(e, me); continue; }
      if (e.t === 'enter') { await comeIn(e, me); continue; }
      if (e.t === 'strike') { await strikeOut(e, me); continue; }
      if (me.pen) { if (e.t === 'lift') me.pen = false; cue(e, me); play(e).catch((err) => oops('event ' + e.t, err)); continue; }
      if (e.t === 'phase') { await (solo(run.duel) ? worse : roundTwo)(e, me); continue; }
      if (e.t === 'special') { if (e.stage === 'fizzle') { await fizzle(e, me); continue; } await clearStage(me, 0.15); }
      if (e.t === 'win') { jot('won'); while (me.clock < me.free && !(me.crossed && me.hurry) && !me.dead) await pause(0.001); while (me.crossing && (thumb && thumb.kind === 'scrawl' || now - (me.drew || -9) < 0.55) && !me.dead) await pause(0.05); act.still = null; Strike.glue(); Fx.silence(0.06); if (!me.hurry) await beat(act.boss ? 0.2 : 0.06); }
      cue(e, me); if (p) { me.run = p.run; Hud.chain = k >= 0 ? 2 : p.hold ? 1 : 0; Board.named = e.lines.length; if (p.kill && !(k > 0)) p.strike = () => lastBlow(me, p.run); Fx.scene(Object.assign(p, { told: k >= 0, fold: k > 0 })); } else if (e.t === 'score') Fx.scene({ tier: 0, room: 0, mute: true });      // he is already up: it lands on nobody
      const shown = play(e); if (k >= 0 && k === me.cut.length - 1) (k || me.blade ? closing(me) : shown.then(() => { if (me.show && me.cut && me.cut[0] === e) closing(me); })); if (me.blade && drifts(e)) { shown.catch((err) => oops('event ' + e.t, err)); continue; }
      if (e.t === 'stain' && e.src !== 'bleed') await beat(0.04); else if (e.t === 'bell' && e.left > 0) continue;      // ink soaks and the bell swings while the next thing happens
      else await guard(shown, 7, 'event ' + e.t);
      if (e.t === 'mark' && e.src === 'foe' && !me.hurry) await beat(0.03); if (e.t === 'special' && e.spared && !me.skip) joy(e.spared);
    }
    if (me.run && !me.dead) await curtain(me); if (me.dead) return false; if (me.skip) Fx.silence(0.05);
    if (events[0] && events[0].src === 'tap' && me.time > 0) { const k = me.hurry || me.eager ? 'hurried' : events.some((e) => e.t === 'win' || e.t === 'loss') ? 'last' : ['quiet', 'one score', 'chain'][Math.min(2, events.filter((e) => e.t === 'score').length)]; (stats.turns[k] = stats.turns[k] || []).push(+me.time.toFixed(2)); }
    if (me.scored) UI.lastSum = events.filter((e) => e.t === 'score');
    seq = null; Hud.chain = 0; if (!o.partial && !struck) { crest = Math.max(crest, run.stats.bestHit); longest = Math.max(longest, run.stats.longestChain || 0); if (R.wear) Board.wear = R.wear(run); truth(me.skip, events); act.settle(); }          // partial, struck: the rules are already further along than the show
    return true;
  }
  /* a tap: get on with it. Twice: skip it. Whatever stands on the glass as a sum stays as long as it stays */
  function hurry() { if (!seq) return; if (seq.hurry) seq.skip = true; seq.hurry = true; Epic.hurry(); }
  function drop() { if (seq) seq.dead = true; Epic.clear(); seq = struck = null; act.still = null; act.frozen = 0; }

  /* the picture has to equal the rules after every turn. If not, say so and put it right */
  function truth(force, list = []) {
    const D = run.duel, S = Board.state; if (!D || !S) return;
    if (!D.over && !force) {
      const bad = [], at = (c) => (c.r + 1) * 20 + c.c + 1;
      D.cells.forEach((c) => {
        const k = at(c), m = S.on.get(k), cov = S.covers.get(k), hole = S.holes.get(k), stain = S.wash[k] !== undefined ? S.wash[k] : S.stain[k] || 0, w = `${c.r},${c.c} `;
        if ((m ? m.who : null) !== c.m) bad.push(w + (m ? m.who : 'empty') + ' should be ' + (c.m || 'empty')); else if (m && (m.id !== c.id || (m.kind || null) !== (c.kind || null))) bad.push(w + 'wrong mark ' + m.id + m.kind + '/' + c.id + c.kind);
        if (!c.margin && stain !== c.stain) bad.push(w + 'stain ' + stain + ' should be ' + c.stain); if (!!(cov && !cov.end) !== c.blocked > 0) bad.push(w + 'cover'); if (!!(hole && !hole.end) !== !!c.hole) bad.push(w + 'hole');
      });
      if (bad.length) { oops('picture is wrong: ' + bad.join('; ') + ' [' + list.map((e) => e.t + (e.src ? ':' + e.src : '')).join(' ') + ']'); force = true; }
    }
    const k = S.kick; if (![k.x, k.y, k.r * 99, k.s * 99].every((v) => Math.abs(v) < 160)) { oops('the page has left the room: ' + [k.x, k.y, k.r, k.s].join(' ')); Object.assign(k, { x: 0, y: 0, r: 0, s: 0, vx: 0, vy: 0, vr: 0, vs: 0 }); }
    if (force && !D.over) Board.sync(D);
    S.highlight = D.highlight || null; hudSync(true);
  }

  /* what an event does to the face, the music and the phone in your hand */
  function cue(e, me) {
    const boss = act.boss;
    switch (e.t) {
      case 'mark':
        if (e.who === 'X' && e.src === 'tap') act.lookAt(e.r, e.c); else if (e.src === 'foe') { act.lookAt(e.r, e.c); if (act.base === 'idle') act.feel('idle', 0.1); }
        break;
      case 'rattled': act.lookAt(e.r, e.c); act.feel('rattled', 1.2); heat += 0.05; if (run.stats.pages > 1) tip('rattle', 'Rattled!', 'You took their square. Now they put it somewhere silly.'); break;
      case 'score': me.scored = true; heat = Math.min(0.55, heat + 0.05 + 0.035 * e.tier + 0.03 * e.step); break;
      case 'foeLine': act.until = 0; act.feel('smug', 1.9); sting('loss'); break;
      case 'hit': buzz(40); if (e.src === 'bell') act.feel('smug', 1); else if (e.src === 'line') tip('hearts', 'Hearts keep you in school.', 'Every line of theirs bites some off. At zero you are expelled.', true); break;
      case 'heart': if (e.delta > 0) sfx('shield', { vol: 0.6 }); else buzz(30); break;
      case 'candy': if (e.delta > 0) sfx('candy_gain'); else sfx('candy_lose', { vol: 0.5 }); if (e.src === 'overkill' && !me.opening) Fx.word(-28, Stage.view.pageH * 0.5 - 38, `${PAID.overkill} +${e.delta}`, { rank: 'bill', size: 24 * Stage.view.p, dur: 1.4, color: '#fffaf0' }); break;
      case 'trinket': if (e.text) sfx('sparkle', { vol: 0.35 }); break;
      case 'heal': sfx('bubble'); act.feel('smug', 1); break;
      case 'confiscate': sfx('confiscate'); act.feel('smug', 1.4); break;
      case 'returned': sfx('unlock', { vol: 0.6 }); break;
      case 'crumple': act.feel('smug', 1.6); break;
      case 'eraser': case 'rub': if (BT.Eraser) BT.Eraser.tell = (k) => act.sees(k); if (e.cells && e.cells.some((c) => c.r <= 0 && c.c <= 0)) act.up = true; break;
      case 'intent': act.settle(); if (!me.opening) act.feel('think', 0.8); break;
      case 'special':
        if (e.stage === 'telegraph') { if (e.id !== Scenes.id) Scenes.give(e.id); act.feel('windup', 1.5); } else if (e.stage === 'fire') { const at = BT.Scenes[Scenes.id] && BT.Scenes[Scenes.id].attack; act.up = false; act.until = 0; act.feel('attack', at ? at.dur || 0.9 : 0.8); act.base = 'idle'; heat += 0.12; }
        break;
      case 'win': act.base = 'rattled'; act.feel('dying', 60); act.s.hurt = 1; sfx(boss ? 'win_boss' : 'win_page'); sting('win'); buzz([20, 30, 60]); break;
      case 'loss': act.until = 0; act.feel('roar', 30); sting('loss'); buzz([60, 40, 120]); break;
    }
  }
  /* the frame the total lands */
  Hud.on.slam = (e) => {
    const me = seq, p = (me && me.plan.get(e)) || null, k = me && me.cut ? me.cut.indexOf(e) : -1; if (me) { me.breath = false; me.hit = me.clock; } if (e.wasted) return;
    if (k === 0 && !me.begun) { me.begun = true; Epic.begin(Object.assign(staging(me.show, p), { lines: 1 })); } const kills = !!(p && p.kill && !(k > 0)); if (me && me.blade && !kills) { Strike.off(); Strike.let(0.2); }
    if (kills) { lastBlow(me, p.run); if (!me.blade) vandal(p.run); return; }
    flinch(e.tier, p && p.link > 1); if (me && p && p.end) me.clean = me.clock + 0.7; if (me && !me.hurry && e.tier > 0) buzz(12 + e.tier * 9); if (p && p.end && !p.kill) vandal(p.run);
    if (k > 0) return; if (e.lines && e.lines.length > 1) sting('combo'); else if (e.tier > 1) sting('score');
  };
  /* From tier 2 on they see it coming: at the first square that counts their eyes drop to the numbers and the smile goes */
  Hud.on.entry = (c, k, e) => { const p = seq && seq.plan.get(e); if (k || e.wasted || e.tier < 2 || (p && p.link > 1)) return; const v = Stage.view; act.until = 0; act.feel('rattled', 1.5); act.watch(v.W * 0.24, v.stripY + 40); Hud.hush(); };
  /* Everything is counted. Nothing moves, the sum hangs over the edge of the page, and there is one face to look at */
  Board.onBreath = (e, secs) => {
    const v = Stage.view, w = Board.where ? Board.where() : null; act.until = 0; act.feel('dread', secs + 0.3); act.watch(v.cx + 20, w ? w.top : v.desk); if (!seq) return;
    seq.breath = true; if (!seq.hurry && !seq.eager) sfx('hush', { secs: Math.min(0.4, secs / (Board.speed || 1)), tier: e.tier });
  };
  Hud.on.say = (line) => { act.talkTo = clamp(line.length * 0.042, 0.8, 3.2); sfx('tap', { vol: 0.25, pitch: act.boss ? -9 : -2 }); };
  /* every move of a hit is called by its name in the strip, and every name is one step higher than the one before. Under a held picture nobody reads */
  Hud.on.call = (name, i, last) => { if (!Epic.covers) sfx('call', { step: i, last }); };
  Board.onBeat = (it, i, e) => Hud.beat(it, i, e);

  /* who gets a word in. Taunts are cheap, warnings are not */
  const WEIGHT = { intro: 5, bossIntro: 6, telegraph: 6, enrage: 7, win: 7, last: 5, chain: 4, dodged: 4, bell: 4, low: 3, wait: 1, special: 4, concede: 6, pageStart: 3, crumple: 3, twist: 3, bigScore: 3, hit: 2, rattled: 2, score: 1 };
  let spoke = { at: -9, w: 0 }, aside = null;
  function speak(e, me) {
    if (e.key === 'defeat') { me.last = lastWords = e.line; return; }          // kept for when they are themselves again
    const w = WEIGHT[e.key] || 2; if (!e.line || UI.tutor.active || (me.hurry && w < 5) || (now - spoke.at < 2.6 && w <= spoke.w)) return;
    if (me === seq && me.clean > me.clock) { if (!aside || aside.me !== me || w >= aside.w) aside = { e, me, w }; return; }      // not while there is a face to look at: a second later it is just as funny
    spoke = { at: now, w }; Hud.say(e.line);
  }
  function mutter() { const a = aside; if (!a) return; if (a.me === seq && a.me.clean > a.me.clock) return; aside = null; if (!a.me.dead && !a.me.skip && mode === 'page') speak(a.e, a.me === seq ? a.me : {}); }
  let lastWords = '', listening = null;
  /* a line nobody may miss. A tap moves on */
  async function hear(line, max = 9, low = true) {
    if (!line) return; const tap = () => new Promise((ok) => { listening = () => { Hud.say(null); ok(); }; });
    if (low) await Promise.race([tap(), pause(0.9)]);      // first there is something to look at, then something to read. Whoever taps wants to read now
    await Promise.race([Hud.say(line, { low }), tap(), pause(max)]); listening = null;
  }

  // ---------------------------------------------------------------- once ever, one line about something new
  /* One page teaches one thing. Only what has just happened to them (answer) may be said on top of that */
  let told = -9, taught = null;
  const knows = (id) => (UI.meta.get().tips || []).includes(id), learn = (id) => { if (!knows(id)) UI.meta.set({ tips: (UI.meta.get().tips || []).concat(id) }); };
  const quiet = (answer) => UI.tutor.active || now - told < (answer ? 3 : 9) || (!answer && taught === run.duel) || run.duel.over;      // not now; it will come up again
  function tip(id, title, text, answer) {
    if (quiet(answer) || knows(id)) return false; told = now; if (!answer) taught = run.duel; learn(id);
    notes.push({ page: run.duel, show: () => UI.toast(text, { title, low: true, ms: 5200 }) }); return true;
  }
  /* the same, on a scrap of paper with a ring round the square it is about */
  function point(id, text, cells) { if (quiet() || knows(id)) return false; told = now; taught = run.duel; learn(id); UI.tutor.point(id, text, cells); return true; }
  /* slips of paper wait their turn, and never land on something you are reading */
  let notes = [], hush = 0;
  const stars = (list) => list.forEach((id) => notes.push({ star: id, show: () => UI.star(id) }));
  function runNotes(dt) {
    if (hush > 0) { hush -= dt; return; }
    notes = notes.filter((n) => !n.page || (run && n.page === run.duel && !run.duel.over));
    if (!notes.length || mode !== 'page' || UI.open || Cine.active || listening) return;
    const i = seq || thumb ? -1 : 0; if (i < 0 || !finish) return;       // the strip under the page is busy while things are being added up
    const n = notes.splice(i, 1)[0]; n.show(); hush = n.star ? 3.1 : 1;
  }

  // ================================================================ the thumb
  let thumb = null, aim = null, queued = null, finish = null;   // pointer, gadget being aimed, tap kept for later, how a duel ends
  const ready = () => mode === 'page' && !!finish && !seq && !UI.open && !Cine.active && !!run.duel && !run.duel.over;
  /* a square you could mean while things are still moving: free by the rules, which are already further along, or free by the look of it */
  function openAt(x, y) {
    const c = spotOf(x, y).cell, S = Board.state; if (!c || !S || !run || !run.duel || run.duel.over || c.r < 0 || c.c < 0 || c.r >= S.rows || c.c >= S.cols) return null; if (R.canPlace(run, c.r, c.c)) return c;
    const k = (c.r + 1) * 20 + c.c + 1, hole = S.holes.get(k), cov = S.covers.get(k); return S.on.has(k) || (hole && !hole.end) || (cov && !cov.end) ? null : c;
  }
  const pencil = (c) => { if (Board.queued) { if (c) Board.queued(c.r, c.c); else Board.queued(null); } };
  const spotOf = (x, y) => { const q = Stage.screenToPage(x, y); return { x: q.x, y: q.y, cell: Board.hit(q.x, q.y) }; };

  let shown = null;                                           // the square being previewed, so the rules are only asked once
  function preview(x, y) {
    const q = spotOf(x, y), c = q.cell; act.s.look = Stage.pageToScene(q.x, q.y);
    if (!c || !ready() || aim || (moot && !(thumb && thumb.look))) return clearPreview();
    const k = c.r + ',' + c.c; if (shown === k) return; shown = k;
    const of = asked(), p = R.canPlace(of, c.r, c.c) ? R.preview(of, c.r, c.c) : null; Board.preview(p); Hud.forecast(p);
  }
  /* The X is down and he waits for an answer: no other can go down now. But what one more would make of it is just what somebody wants to know before he holds, so a copy is asked that has one left */
  function asked() { if (!moot || !thumb) return run; if (!thumb.copy) { thumb.copy = JSON.parse(JSON.stringify(run)); thumb.copy.duel.placesLeft = 1; } return thumb.copy; }

  /* A tap writes. A finger that stays has only come to look, and from then on there is nothing else it can do: it slides from square to square and reads what each of them would be worth, not even a
     fast one strikes, and when it goes nothing has been written. The square blinks, and the first few times it says how it is done */
  const LOOK = 0.4, SAY = Object.assign({ look: 'TAP TO WRITE', slash: 'SLASH THREE X\u2019S', ask: 'STRIKE IT, OR HOLD IT?', poke: ['BOOP'] }, (R.WORDS.fight || {}).finger);
  let wink = null;                                            // the square that blinks: {r, c, t}
  const few = (id, n = 3) => { const k = UI.meta.get()[id] || 0; if (k < n) UI.meta.set({ [id]: k + 1 }); return k < n; };
  const stamp = (e) => e.timeStamp || performance.now();      // when the glass felt it. A frame that took long is no long finger
  const loose = (x, y) => { if (seq) return openAt(x, y); const c = spotOf(x, y).cell; return c && ready() && R.canPlace(asked(), c.r, c.c) ? c : null; };
  function linger() { const T = thumb; if (T) T.seen = (T.seen || 0) + 1; if (!T || T.kind !== 'page' || T.look || now - T.t < LOOK || Strike.sure || aim || !finish || !loose(T.x, T.y)) return; T.look = true; blown(); Strike.cancel(); pencil(null); if (!seq) preview(T.x, T.y); }
  function looked(x, y) {
    const c = loose(x, y); clearPreview(); pencil(queued && queued.r !== undefined ? queued : null); if (!c) return; if (UI.tutor.held) UI.tutor.held(); if (!seq && moot) return whichOne();
    wink = { r: c.r, c: c.c, t: 0 }; sfx('pencil_squeak', { vol: 0.5 }); if (!klass && few('looked')) { const q = Board.cell(c.r, c.c); Fx.word(q.x, q.y - q.size * 0.6, SAY.look, { size: 27 * Stage.view.p / 0.8, dur: 1.1 }); }
  }
  function drawWink(g, dt) {
    const w = wink; if (!w) return; const q = mode === 'page' && Board.cell(w.r, w.c); if (!q || (w.t += dt) > 0.5) { wink = null; return; } if (!Stage.calm && w.t % 0.2 > 0.13) return;
    const z = Math.round(q.size * 0.42); if (!wink.f) { Ink.seed(48300); wink.f = Ink.form(`${-z},${-z + 3}! ${z - 2},${-z}! ${z},${z - 1}! ${-z + 2},${z}!`, { w: [3, 6.5], rough: 1.2, step: 5 }); } Stage.page(g); g.save(); g.translate(q.x, q.y); wink.f.draw(g, '#fffaf0', '#1729b4'); g.restore();
  }
  function clearPreview() { if (shown === null) return; shown = null; Board.preview(null); Hud.forecast(null); }

  /* one X, for real */
  async function commit(r, c) {
    clearPreview(); caret = null;
    if (!ready()) return; if (moot) return whichOne();
    if (!R.canPlace(run, r, c)) { Board.deny(r, c); return; }
    if (!UI.tutor.allows(r, c)) return;
    UI.tutor.hush(); UI.toast.clear(); hushed(); record({ r, c }); await after(R.place(run, r, c));
  }
  /* the last eight taps of this fight, each with the day as it stood before it. Whatever is offered to you is held against them (UI.proof), and if this is where
     the day ends the red pen goes through them (R.hindsight). Only in memory: they are the size of ten saves */
  let tape = [];
  const record = (o) => { tape.push(Object.assign({ run: JSON.stringify(run) }, o)); if (tape.length > 14) tape.shift(); };      // a turn may be three actions now

  // ---------------------------------------------------------------- hold or strike
  /* The X is down and something is loaded. Nobody is hurried: he waits for ever. A slash is a strike and so is STRIKE, and HOLD holds. Nothing else decides anything (whichOne, tickle).
     moot: that is where we are.
     The pen under the thumb (BT.Strike) only shows what R.stroke says would happen; the rules hear of it when it is lifted, and then all of it at once */
  let moot = false, struck = null;                            // struck: events of a strike that was quicker than what is still being shown
  const blade = () => mode === 'page' && !!finish && !aim && !UI.open && !Cine.active && !!run.duel && !run.duel.over && !struck && R.canStrike(run) && !(seq && seq.opening);
  const settled = () => !!run && !!run.duel && R.turnOf(run) === 'choose';
  /* what else could a finger want that comes down here? 0 nothing: the X is down. 1 a square, but this is none. 2 this one */
  const placeable = (x, y) => { const c = spotOf(x, y).cell; return !!c && R.canPlace(run, c.r, c.c); }, choosy = (x, y) => (settled() || UI.tutor.only ? 0 : placeable(x, y) ? 2 : 1);
  /* does the page look the way the rules have it? What may still come changes nothing on it */
  const HUSH = new Set(['loaded', 'eraser', 'choose', 'say', 'turn', 'intent', 'bell', 'candy', 'trinket', 'rattled', 'stain', 'heart', 'heal']), steady = () => !seq || seq.list.slice(seq.i).every((e, i) => HUSH.has(e.t) || (!i && e.t === 'mark' && e.src === 'tap'));
  /* R.stroke, asked once for every way the pen could go. When nothing else is to be done the answers are worked out ahead, one a frame, so that no thumb waits for them */
  const seen = { at: new Map(), todo: [], of: null, n: 0 };
  const forget = () => { seen.at.clear(); seen.todo = [[]]; seen.n = 0; seen.of = run && run.duel; };
  function ask1(path) { if (seen.of !== run.duel) forget(); const k = path.join(' '); let S = seen.at.get(k); if (!S) seen.at.set(k, (S = R.stroke(run, path))); return S; }
  function foresee() { if (seq || thumb || !Loaded.lines.length || !blade()) return; if (!seen.todo.length) { Strike.warm(NAMES); return; } const path = seen.todo.shift(), S = ask1(path); if (++seen.n < 40) S.ways.forEach((w) => seen.todo.push(path.concat(w.id))); if (!seen.todo.length || seen.n === 40) corner(); }
  /* How somebody finds out, without a page of text. The first time a line is loaded: it shivers, a hollow stroke goes through it and up at them, and beside the
     button it says what to do. The second time it also says that it may stay, and the square that would make more of it says how much. Then, the first time there is a corner to turn,
     the hollow stroke turns it. From then on nothing is explained any more. learner(): 0 never struck, 1 struck, 2 struck and held, 3 knows it all */
  const learner = () => { const m = UI.meta.get(); return m.struck >= 2 && m.held >= 1 ? 3 : m.struck >= 1 ? (m.held >= 1 ? 2 : 1) : 0; };
  const learned1 = (k) => { const m = UI.meta.get(); if ((m[k] || 0) < 3) UI.meta.set({ [k]: (m[k] || 0) + 1 }); }, hushed = () => { Hud.lesson = Hud.warn = null; Strike.invite(0); Loaded.tempt = null; };
  /* a way with a corner in it, if there is one from here. Asked when everything it needs has been worked out */
  function corner() { if (UI.meta.get().turned > 0 || learner() < 1) return; const path = bend(); if (!path) return; Strike.invite(2, 0.5, path); Hud.lesson = { text: 'Do not lift there. Turn the corner.' }; Loaded.tempt = null; }
  function bend() { const S = ask1([]); let most = null; S.ways.forEach((w) => ask1([w.id]).ways.forEach((q) => { const z = ask1([w.id, q.id]); if (!most || z.total > most.sum) most = { path: [w.id, q.id], sum: z.total }; })); return most && most.path; }
  function teach() {
    if (klass) return hushed();                                // there somebody else explains
    const can = !!run && !!run.duel && !run.duel.over && R.loaded(run).can, n = can ? learner() : 3, ask = R.turnOf(run) === 'choose'; Strike.invite(n < 1 ? 1.1 : n < 2 ? 2.6 : 0);
    Hud.lesson = n > 2 || (n && UI.tutor.active) ? null : n < 1 ? { one: true, text: 'It is loaded. Slash through it with your finger.' } : { text: ask ? 'Or leave it there and load another one.' : 'Still loaded. Strike, or put another X.' }; Loaded.tempt = n > 0 && n < 3 ? tempting() : null;
    const T = can && Loaded.lines.length ? R.threats(run) : null; Hud.warn = T && T.full ? { title: 'Page full', text: 'After their turn it all goes in the bin.' } : null;
  }
  /* which square would make the most of what is loaded? Asked of a copy that has another X left */
  function tempting() {
    const L = R.loaded(run); if (!L.n) return null; let c = run; if (R.turnOf(run) === 'choose') { c = JSON.parse(JSON.stringify(run)); c.duel.placesLeft = 1; } const D = c.duel; let best = null;
    R.moves(c).forEach((q) => { if (D.plan.places.some((p) => p.r === q.r && p.c === q.c)) return; const p = R.preview(c, q.r, q.c); if (p && p.total > L.total * 1.3 && (!best || p.total > best.v)) best = { r: q.r, c: q.c, v: p.total, t0: Board.now + 0.5 }; }); return best;
  }
  /* Only the button does this, and the H of a keyboard. Pressed while his hand is still on its way it counts as soon as that is over */
  function hold() {
    if (!settled() || !finish) return; if (seq) { queued = { hold: true }; hurry(); return; } if (!moot || !ready()) return;
    moot = false; sfx('hold_on'); clearPreview(); UI.tutor.hush('hold'); learned1('held'); hushed(); record({ act: 'hold' }); const ev = R.hold(run); if (klass) UI.tutor.steer(ev); after(ev);
  }
  /* what the rules said about a strike, for the pen: what goes off without having been drawn, what that takes with it, and whether it is the last one */
  function verdict(ev, kill) {
    const pulls = ev.filter((e) => e.t === 'pull'), all = ev.find((e) => e.t === 'lift'), drawn = new Set(pulls.map((q) => (q.way ? q.id.slice(0, -1) : q.id))), gone = new Set(); ev.forEach((e) => { if (e.t === 'destroy' && e.src === 'strike') e.cells.forEach((c) => gone.add(c.r + ',' + c.c)); });
    return { kill, gone, rest: all ? all.lines.filter((l) => !drawn.has(Strike.track(l))) : [] };
  }
  /* what the button does: along the first line, to the side where the X is of some use. The rules know the way, and what is written on the button and on the line is what this comes to */
  const plain = () => R.button(run);
  /* The pen is lifted. The rules have their say at once; the show follows the stroke, or whatever is still being shown. drawn: a thumb has done it, and the pen is standing there */
  function slash(path, drawn) {
    const ways = drawn ? null : path.map((id, i) => { const w = ask1(path.slice(0, i)).ways.find((q) => q.id === id); return w && Object.assign({ S: ask1(path.slice(0, i + 1)) }, w); }).filter(Boolean);
    moot = false; clearPreview(); UI.tutor.hush(); learned1('struck'); if (path.length > 1) learned1('turned'); hushed(); pencil(null); record({ act: 'strike', ids: path }); const ev = R.strike(run, path); forget(); if (!ev.length) return {};
    const first = ev.findIndex((e) => e.t === 'score'), win = ev.findIndex((e) => e.t === 'win'), more = ev.findIndex((e, i) => i > first && e.t === 'score'), o = verdict(ev, win > 0 && (more < 0 || more > win)); if (!drawn) Strike.go(Object.assign(o, { ways }));
    if (seq) { struck = ev; hurry(); } else Promise.resolve().then(() => after(ev)); return o;
  }
  const NAMES = R.WORDS.calls.lines;
  Strike.on = {
    look: (path) => (blade() && steady() ? ask1(path) : null),
    /* the hand has made out where it wants to go. From the second time on that has a name, and the pen writes it */
    turn(w, n) { sfx('slash', { pitch: Math.min(12, (n - 1) * 2) }); clearPreview(); hushed(); Board.named = n > 1 ? n : 0; if (n < 2) return ''; buzz(10); act.until = 0; act.feel(n > 2 ? 'dread' : 'rattled', 1.4); return NAMES[Math.min(n, NAMES.length - 1)]; },
    bite(cell, k) { Board.bite(cell, k); if (seq && seq.still) return; sfx('snag', { step: k }); buzz(7); },
    over(cell, an) { if (Board.slice(cell, an) && !(seq && seq.still)) buzz(10); },
    dive() { sfx('dive'); buzz(8); },
    /* It slams onto the last square. S: what R.stroke says now: what is loaded and what it is worth by now. made: where the X is, if there is a new one. Where things fall it is further down */
    land(w, n, S, made) {
      const fell = made && (made.r !== w.to.r || made.c !== w.to.c) ? w.to : null, fresh = !!made && Board.stamp(made.r, made.c, fell); if (!made && w.way) Board.stamp(w.to.r, w.to.c); const more = S && S.lines.length > Loaded.lines.length; sfx('slam_x', { step: n - 1, vol: fresh ? 1 : 0.6 }); if (more) sfx('line_loaded', { step: S.lines.length }); buzz(fresh ? 18 : 8); if (!Stage.calm) Stage.shake(0.12 + 0.06 * n);
      if (S && S.lines.length) { const hp = Hud.state.hp || run.duel.foe.hp; Loaded.set(S.lines, Object.assign({}, S, { waited: n, hp })); } const q = Board.cell(w.to.r, w.to.c), p = Stage.pageToScreen(q.x, q.y); act.watch(p.x, p.y); if (S && S.lines.length > 1) Epic.warm({ total: S.total, size: q.size * Stage.view.p });
    },
    wait(n, S) { Loaded.light(S.ways); act.until = 0; act.feel(n > 1 ? 'dread' : 'rattled', 3); },
    commit: (path) => slash(path, true),
    off() { if (Loaded.lines.length < 2) sfx('strike', { step: 1, now: true }); Loaded.light(null); Loaded.lines.forEach((l) => Loaded.fire(l)); },
    come(o) { Board.stamp(o.r, o.c, o.r !== o.at.r && run.duel.gravity ? o.at : null); sfx('slam_x', { step: 0 }); buzz(18); },
    back() { sfx('undo'); teach(); },
    /* the glass has lost the finger while the pen was on the paper. Nothing had been decided: the page is put back the way it was */
    undo() { sfx('undo'); Loaded.mend(); if (run && run.duel && !run.duel.over) Board.sync(run.duel); teach(); },
    cut(ln, k) { if (k > 1) sfx('slash', { pitch: Math.min(12, k * 1.5) }); },
    leave() { if (!(seq && (seq.down || seq.still))) sfx('whoosh', { vol: 0.5, pitch: 3 }); }, arrive() {},
  };
  /* somebody tapped it instead of going through it: it jumps, and shows how it is done. However often he does that, it is no stroke */
  function poke(x, y) { const q = Stage.screenToPage(x, y), h = Loaded.at(q.x, q.y, Board.state.geo.cell * 0.56); if (!h) return; Loaded.wince(h.ln); sfx('taut', { vol: 0.9, pitch: 5 }); Strike.invite(99, 0.12); if (moot) whichOne(true); else Hud.nudge(); }
  /* the button, the keyboard and the tools: the pen goes that way by itself. No path: the plain stroke */
  function strikeButton(path) { if (!blade() || Strike.paper) return; if (!steady()) { queued = { strike: true, path }; hurry(); return; } slash(path && path.length ? path : plain(), false); }
  /* He waits for an answer, and somebody touches the page. That is no answer. The two that there are hop, once, and the first few times it says what they are */
  function whichOne(quiet) {
    pencil(null); if (!quiet) sfx('taut', { vol: 0.7, pitch: 5 }); (Hud.hop || Hud.nudge)(); const L = Hud.zones().filter((z) => z.kind === 'strike' || z.kind === 'hold'); if (klass || L.length < 2 || !few('asked')) return;
    const x0 = Math.min(...L.map((z) => z.x)), x1 = Math.max(...L.map((z) => z.x + z.w)); Fx.word((x0 + x1) / 2, L[0].y - 21, SAY.ask, { space: 'screen', size: 25, dur: 1.9, rank: 'ask' });
  }
  /* Them, or anything they have on their side of the desk: a picture, a cat, a window that asks whether you are sure. Touching it is no move. They give like a pudding, look at the finger and make a face, and
     whoever keeps at it gets to hear a word about it */
  const boop = { t: 9, n: 0, at: -9, x: 0, y: 0 }, onThem = (x, y) => { const c = Board.cell(0, 0); return y < Stage.view.desk || (!!c && Stage.screenToPage(x, y).y < c.y - c.size * 0.5); };
  function tickle(x, y) {
    const S = SAY.poke; boop.n = now - boop.at < 2.4 ? boop.n + 1 : 0; Object.assign(boop, { t: 0, at: now, x, y }); act.until = 0; act.next = null; act.feel(['rattled', 'smug', 'rattled', 'think'][boop.n % 4], 0.8); sfx('bubble', { pitch: Math.min(9, boop.n * 2) }); buzz(6);
    Fx.word(x, Math.max(Stage.view.top + 74, y - 30), S[boop.n % S.length], { space: 'screen', size: 30, dur: 0.7, rank: 'boop' });
  }
  /* what they are drawn with while they wobble: every part of them asks the stage where it is, so the stage gives */
  function wobbly(draw) {
    if (boop.t > 0.6 || Stage.calm) return draw(); const a = Math.exp(-boop.t * 6.5) * Math.cos(boop.t * 27), was = Stage.scene; Stage.scene = (g) => { const v = was(g); g.scale(1 + 0.045 * a, 1 - 0.075 * a); return v; }; try { return draw(); } finally { Stage.scene = was; }
  }
  const proof = (id, mode) => (UI.proof ? UI.proof(tape, run, id, mode) : null);
  async function after(events) {
    if (!events.length) return;
    save(); forget(); const mine = finish; if (!(await present(events)) || !finish || finish !== mine) return;      // they may have left meanwhile
    if (struck) { const ev = struck; struck = null; return after(ev); }
    if (run.duel.over) { queued = null; pencil(null); finish('over'); return; }
    if (run.duel.placesLeft > 0 && events.some((e) => e.t === 'mark' && e.who === 'X' && e.src === 'tap')) oneMore();
    UI.tutor.after(events, run); const q = queued; if (!(q && (q.hold || q.strike))) firsts(); lessons(); teach(); queued = null;
    if (settled() && !(q && q.strike)) { moot = true; if (q && q.hold) return hold(); }
    if (q && ready()) { if (q.strike) strikeButton(q.path); else if (q.gadget) useGadget(q.gadget, q.drop, q.pocket); else if (R.canPlace(run, q.r, q.c)) commit(q.r, q.c); else pencil(null); } else if (thumb && thumb.kind === 'page') preview(thumb.x, thumb.y);
  }
  /* one X is down and another is owed. Said on the square they have just written on, because that is where they are looking */
  function oneMore() { const D = run.duel, i = (D.mem.pressed || []).slice(-1)[0], c = D.cells[i], q = c && Board.cell(c.r, c.c); if (q) Fx.word(q.x, q.y - q.size * 0.52, D.placesLeft > 1 ? 'AND SOME MORE' : 'ONE MORE', { size: 33 * Stage.view.p / 0.8, dur: 0.95 }); }
  /* the first page in somebody's life on which they write two a turn. The kid has said so; the strip says, for one turn, what to do about it */
  function pencils() {
    const D = run.duel; if (!D.plan || D.plan.places.length < 2 || knows('twoPencils')) return; learn('twoPencils'); const best = UI.meta.get().best; if ((best.fights || best.pages || 0) > 4) return;      // they have been living with it for days
    taught = D; Hud.set({ notice: { title: D.foe.os < 2 ? 'Two O\u2019s this turn.' : 'Two O\u2019s a turn now.', text: 'You can stop one. Hit harder.', hot: true, t: 0 } });
  }
  /* Two things stand on the glass all day and nobody has ever said what they are for: HOLD, the first time it can be pressed, and the bell, the first time it has counted down. One sentence each, right
     beside the thing, before anybody says anything else. Whoever has been living with them for days needs none */
  function firsts() {
    const D = run.duel, W = R.WORDS.fight || {}, best = UI.meta.get().best; if (klass || !D || D.over || !W.bell || (best.fights || best.pages || 0) > 6) return;
    const say = (id, key, text, side) => { const z = !knows(id) && Hud.zones().find((q) => q.key === key); if (!z) return false; learn(id); told = now; if (side === 'head') Hud.hush(); UI.tutor.point(id, text, z, side); return true; };      // up there he has just been talking
    if (settled()) { if (learner() > 0) say('holdButton', 'hold', W.hold.first, 'page'); } else if (D.turn > 1 && D.bell > 0) say('bellCounts', 'bell', W.bell.first, 'head');
  }
  function lessons() {
    const D = run.duel, T = BT.Tutor; if (!D || D.over || klass) return;
    if (D.bell === 3) tip('bell', 'Three turns left.', 'After the bell every turn bites.', true);
    if (!run.stats.pages || quiet()) return;            // the first page has notes of its own
    if (R.threats && R.threats(run).lethal) return;     // one thing at a time, and this is not the time
    /* what the game is named after comes first, and the second page waits for it: some square will be full in a turn or two */
    if (!knows('bleed')) { const at = T.shiny(run); if (at) { point('bleed', UI.coach.TEXT[4], [at]); return; } if (run.stats.pages === 1 && D.turn < 5) return; }
    const g = Object.keys(D.charges).find((id) => D.charges[id] > 0); if (g && D.turn > 1 && tip('gadget', R.TRINKETS[g].name + '.', 'It is a gadget: drag it from the shelf onto the page.')) return;
    if (!knows('four')) { const at = T.four(run); if (at) { point('four', 'Three gives +1 press. Four gives +3.', [at]); return; } }
    if (!knows('hold') && T.scores(run)) tip('hold', 'Press a square and stay.', 'It does the sum for you. Only a tap writes.');
  }

  // ---------------------------------------------------------------- gadgets
  const HOW = { cell: 'pick a square', o: 'pick an O', x: 'pick an X', 'x>cell': 'drag one of your X\u2019s', line: 'swipe a row or a column' };
  /* contraband is aimed the same way. It comes out of a pocket and does not go back in. what: { id, pocket } */
  const targetsOf = (id, pocket) => (pocket ? R.pocketTargets(run, id) : R.targets(run, id)), use = (id, pocket, t) => { if (pocket) letGo(id); return after(pocket ? R.usePocket(run, id, t) : R.gadget(run, id, t)); };
  function useGadget(id, drop, pocket) {
    if (seq) { queued = { gadget: id, drop, pocket }; pencil(null); hurry(); return; }
    if (!ready()) return;
    const list = targetsOf(id, pocket);
    if (!list.length) { sfx('deny'); if (!pocket) Hud.pop(id, 'not now'); stopAim(); return; }
    if (list.length === 1 && !Object.keys(list[0]).length) { stopAim(); use(id, pocket, list[0]); return; }
    if (aim && aim.id === id && !drop) { stopAim(); return; }
    startAim(id, list, pocket);
    if (drop) { const q = Stage.screenToPage(drop.x, drop.y); fire(Board.pick(q.x, q.y)); }
  }
  function startAim(id, list, pocket) {
    if (aim && aim.id === id) return; clearPreview(); aim = { id, pocket: !!pocket }; Board.targets(list || targetsOf(id, pocket)); sfx('hover');
    const t = (pocket ? R.CONTRABAND : R.TRINKETS)[id]; Hud.set({ armed: { [id]: true }, notice: { title: t.name, text: (HOW[t.target] || 'pick a square') + ', or tap it again to put it back', t: 0 } });
  }
  function stopAim() { if (!aim) return; aim = null; Board.targets(null); if (run && run.duel) hudSync(true); }
  function fire(target) { if (!target || !aim) return false; const { id, pocket } = aim; aim = null; Board.targets(null); Hud.set({ armed: {} }); use(id, pocket, target); return true; }

  // ---------------------------------------------------------------- pointer
  const at = (e) => [e.clientX - Stage.view.left, e.clientY];
  function down(e) {
    if (!e.isPrimary || e.button > 0) return; const [x, y] = at(e);
    if (listening) { listening(); return; }
    if (mode !== 'page' || UI.open) return;
    if (!finish && !seq) brisk = true;
    try { Stage.canvas.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
    if (finish && Hud.press(x, y)) { thumb = { kind: 'hud', on: (Hud.hit(x, y) || {}).kind || null, x, y, x0: x, y0: y, t0: stamp(e) }; return; }
    if (seq && seq.crossing && Strike.scrawl(x, y, e.timeStamp || performance.now(), false)) { thumb = { kind: 'scrawl', x, y }; seq.drew = now; return; }
    UI.toast.clear(); if (blade() && !Strike.busy) Strike.begin(x, y, e.timeStamp || performance.now(), choosy(x, y));
    dust = seq || aim ? null : { raw: [{ x, y, t: stamp(e) }], far: 0, out: -1, seed: 3 + (dusts++ * 5) % 61 }; const early = seq && !seq.opening && !aim ? openAt(x, y) : null; thumb = { kind: 'page', x, y, x0: x, y0: y, t: now, t0: stamp(e), early: seq ? (early ? 'keep' : 'skip') : null };
    /* the next one before this one is over: it is there at once, in pencil. The show gets a move on, but a blow still lands */
    if (seq) { if (Strike.held && (Loaded.touch || settled())) { /* on a loaded line: that is a stroke, not a complaint */ } else if (!early) hurry(); else { pencil(early); if (seq.foe || seq.eager) hurry(); seq.eager = true; Epic.hurry(); } } else if (aim) drag(x, y); else preview(x, y);
  }
  function drag(x, y) { act.s.look = Stage.pageToScene(...Object.values(Stage.screenToPage(x, y))); }
  function move(e) {
    if (!e.isPrimary) return; const [x, y] = at(e);
    if (!thumb) { if (e.pointerType === 'mouse' && ready() && !aim) preview(x, y); return; }
    thumb.x = x; thumb.y = y;
    if (thumb.kind === 'scrawl') { Strike.scrawl(x, y, e.timeStamp || performance.now(), true); if (seq) seq.drew = now; return; }
    /* a stroke may begin under the page, on anything but HOLD: whoever slides off that one has changed his mind. Sideways it has to begin on nothing, or on STRIKE */
    if (thumb.kind === 'hud' && thumb.on !== 'hold' && (y < Stage.view.stripY - 2 && thumb.y0 - y > 14 || settled() && (!thumb.on || thumb.on === 'strike') && Math.hypot(x - thumb.x0, y - thumb.y0) > 24) && !thumb.aimed && blade() && !Hud.carrying && !Strike.busy) { Hud.cancel(); thumb.kind = 'page'; Strike.begin(thumb.x0, thumb.y0, thumb.t0, choosy(thumb.x0, thumb.y0)); Strike.to(x, y, e.timeStamp || performance.now()); }      // a stroke may begin under the page: the strip is where the thumb lives
    if (Strike.held) {                                       // every point the glass has seen since the last frame, not only the newest
      const L = e.getCoalescedEvents ? e.getCoalescedEvents() : null, off = Stage.view.left; if (L && L.length > 1) L.forEach((q) => Strike.to(q.clientX - off, q.clientY, q.timeStamp || performance.now())); else Strike.to(x, y, e.timeStamp || performance.now());
      if (Strike.sure) { dust = null; clearPreview(); pencil(null); if (!Strike.drawn) act.watch(x, y); return; }
    }
    if (thumb.kind === 'hud') { const a = Hud.drag(x, y); if (a && ready()) { const list = R.targets(run, a.id); if (list.length && Object.keys(list[0]).length) startAim(a.id, list); thumb.aimed = true; drag(x, y); } return; }
    if (!seq && !aim) { if (dry(e, x, y)) { clearPreview(); act.watch(x, y); } else preview(x, y); } else drag(x, y); if (seq && thumb.early === 'keep') { const c = openAt(x, y); if (c) pencil(c); }
  }
  function up(e) {
    if (!e.isPrimary || !thumb) return; const [x, y] = at(e), T = thumb; thumb = null; blown();
    if (T.kind === 'scrawl') { if (Strike.blank() && seq) { seq.drew = -9; hurry(); } return; }
    if (T.kind === 'hud') { const a = Hud.release(x, y); if (T.aimed && !a) stopAim(); onHud(a); return; }
    if (stamp(e) - T.t0 >= LOOK * 1000 && (T.look || (T.seen > 2 && !Strike.sure && !aim && finish && loose(x, y)))) {      // seen: if the game itself stood still meanwhile nobody has been looking at anything
      Strike.cancel(); thumb = T; looked(x, y); thumb = null; return; }
    const cutting = Strike.sure, was = Strike.held ? Strike.end(e.timeStamp || performance.now(), !placeable(x, y)) : null; if (was === 'strike' || (cutting && was === 'back')) { clearPreview(); return; } if (was === 'flung') { clearPreview(); Hud.nudge(); Strike.invite(99, 0.1); return; }      // nobody puts an X down at that speed
    if (was === 'tap' && !aim && !placeable(x, y)) { clearPreview(); poke(x, y); return; }      // a free square beside the line is a free square
    if (seq && settled()) { pencil(null); if (Math.hypot(x - T.x0, y - T.y0) < 14) hurry(); return; }      // he is still reaching for it
    if (seq) { if (T.early === 'keep') { const c = openAt(x, y); if (c) { queued = c; pencil(c); } else if (!queued) pencil(null); } return; }      // things were still moving: this tap is played as soon as they are done
    if (T.early === 'skip' && Math.hypot(x - T.x0, y - T.y0) < 12 && !shown) return;
    if (!ready()) return clearPreview();
    const a = Stage.screenToPage(T.x0, T.y0), b = spotOf(x, y);
    if (aim) { if (fire(Board.pick(a.x, a.y, b.x, b.y))) return; if (!b.cell && !spotOf(T.x0, T.y0).cell) stopAim(); else if (!Board.state.grab) sfx('deny', { vol: 0.5 }); return; }
    if (Math.hypot(x - T.x0, y - T.y0) < 14 && onThem(x, y)) { clearPreview(); tickle(x, y); return; }
    if (moot) { clearPreview(); whichOne(); return; }
    /* a quick stroke over squares that are no line of yours writes nothing and costs nothing. Somebody has taken the ink on the page for X's, or wanted to see what happens */
    const c0 = Board.cell(0, 0); if (Math.hypot(x - T.x0, y - T.y0) > c0.size * Stage.view.p * 0.6 || (dust && !T.look && dust.far > c0.size * Stage.view.p * 1.6)) { scratched(x, y); return; }
    dust = null; if (b.cell) commit(b.cell.r, b.cell.c); else clearPreview();
  }
  /* What a finger draws that has no line to pull on: the brush is dry there. It leaves a few bristles for as long as it is quick, no X looks out from under it, and when it is gone they crumble. So one sees that
     the slash has been understood, and that it was nothing */
  let dust = null, dusts = 0;                                 // {raw: [{x, y, t}] on the glass, far: px, out: -1 or how much of it has crumbled, seed}
  const blown = () => { if (dust && dust.out < 0) dust.out = 0; };
  function dry(e, x, y) {                                     // -> true: that is a slash and nobody looking for a square
    const d = dust, T = thumb; if (!d || d.out >= 0 || T.look) return false; const p = d.raw[d.raw.length - 1], l = Math.hypot(x - p.x, y - p.y); if (l > 1.5 && d.raw.length < 400) { d.far += l; d.raw.push({ x, y, t: Math.max(stamp(e), p.t + 0.5) }); }
    return d.far > Board.cell(0, 0).size * Stage.view.p * 0.45;
  }
  function drawDust(g, dt) {
    const d = dust; if (!d) return; if (d.out >= 0 && (d.out += dt / 0.46) >= 1) { dust = null; return; } if (d.raw.length < 3 || d.far < 24 || mode !== 'page') return;
    const u = Math.max(0, d.out), q = BT.Stroke.even(d.raw, 4); q.forEach((p) => { p.d = 0.5 + (Stage.calm ? 0 : 1.05 * u); }); Stage.screen(g); BT.Stroke.paint(g, q, { w: Strike.width() * 0.8, seed: d.seed, wet: 0, tip: 5, edge: 1.4, flecks: 0.5 });
  }
  function scratched(x, y) {
    clearPreview(); sfx('pencil_squeak', { vol: 0.6 }); act.watch(x, y); const T = Stage.screenToPage(x, y); if (few('scratched')) Fx.word(clamp(T.x * 0.6, -62, 62), T.y - Board.cell(0, 0).size * 0.55, SAY.slash, { size: 27 * Stage.view.p / 0.8, dur: 1.3 });
  }
  function cancel() { thumb = null; blown(); Strike.cancel(); if (!queued) pencil(null); Hud.cancel(); clearPreview(); }

  async function onHud(a) {
    if (!a || !finish || !run.duel || (klass && !(UI.tutor.strikes && /^(strike|hold)$/.test(a.kind)))) return;
    if (a.kind === 'strike') return strikeButton(); if (a.kind === 'hold') return hold();
    if (a.kind === 'use') return useGadget(a.id, a.x === undefined ? null : a);
    if (a.kind === 'trinket' && aim && aim.id === a.id) return stopAim();
    if (a.kind !== 'trinket') stopAim();
    const r = await UI.handle(a, run);
    if (r && r.leave && finish) { finish(r.leave); } else if (r && r.kind === 'use') useGadget(r.id); else if (r && r.kind === 'pocket') useGadget(r.id, null, true);
  }

  // ---------------------------------------------------------------- keyboard: arrows walk the page, Enter presses
  function key(e) {
    if (UI.open || Cine.active) return;
    if (listening && /^(Enter| |Escape)$/.test(e.key)) { e.preventDefault(); listening(); return; }
    if (mode !== 'page' || !finish) return;
    const el = document.activeElement, free = !el || el === document.body || el === Stage.canvas;
    if (e.key === 'Escape') { e.preventDefault(); if (Strike.paper) { Strike.cancel(); return; } if (aim) stopAim(); else onHud({ kind: 'menu' }); return; }
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], D = run.duel; if (!D) return;
    /* the arrows pull along what is loaded: the pen goes there and stands, the next arrow turns it, Enter lifts it and Escape takes it away again */
    if (free && !aim && (Strike.paper || moot) && !seq) { if (d && Strike.key(d[1], d[0])) { e.preventDefault(); return; } if (Strike.paper && /^(Enter| )$/.test(e.key)) { e.preventDefault(); Strike.release(); return; } }
    if (free && /^[sh]$/i.test(e.key)) { e.preventDefault(); if (/s/i.test(e.key)) strikeButton(); else hold(); return; }
    if (d) {
      e.preventDefault(); if (!free) el.blur(); if (seq) return hurry(); const lo = aim && targetsOf(aim.id, aim.pocket).some((q) => q.r < 0 || q.c < 0) ? -1 : 0;
      caret = caret ? { r: clamp(caret.r + d[0], lo, D.size.rows - 1 - lo), c: clamp(caret.c + d[1], lo, D.size.cols - 1 - lo) } : { r: D.size.rows >> 1, c: D.size.cols >> 1 };
      const q = Board.cell(caret.r, caret.c), s = Stage.pageToScreen(q.x, q.y); shown = null; if (!aim) preview(s.x, s.y); return;
    }
    if (!free || !/^(Enter| )$/.test(e.key)) return; e.preventDefault(); if (seq) return hurry(); if (!caret) return;
    if (aim) { const q = Board.cell(caret.r, caret.c); fire(Board.pick(q.x, q.y)); } else commit(caret.r, caret.c);
  }

  // ================================================================ stand-ins
  /* Until whoever draws a screen of the day has put it where the contract says, there is a plain sheet with buttons in its place: nothing to look at, but the
     day can be walked from one end to the other. Nothing outside of these braces knows about them, and one day they can go */
  const PLAIN = (() => {
    const { h } = UI, { button, head } = UI.el, T = (id) => (R.TRINKETS[id] || (R.STICKERS || {})[id] || (R.MOVES || {})[id] || (R.CONTRABAND || {})[id] || (R.KITS || {})[id] || { name: id }).name || id, who = (n) => { const S = R.SUBJECTS[n.foe]; return S ? (n.kind === 'boss' ? S.boss : S.student) : n.foe; };
    /* rows: [label, value, small print, kind of button] */
    const sheet = (title, sub, rows) => UI.ask({ label: title, full: true, cls: 'pick plain' }, (p, done) => { p.append(head(title, { sub, size: 36, max: 330 }), h('div.list.scroll', rows.filter(Boolean).map(([label, value, small, kind]) => { const b = button(label, () => done(value), { kind: kind || 'plain', sub: small, disabled: value === undefined, seed: String(label) }); b.dataset.id = String((value && value.id) || value); return b; }))); });
    const purse = (run) => `${run.hearts} of ${run.heartsMax} hearts, ${run.candy} candy, ${run.trinkets.length} things`;
    const leaves = async (run, id) => (R.room(run, id) === 'full' ? sheet('What leaves?', `There is no room for the ${T(id)}.`, run.trinkets.map((q) => [T(q), q, `${R.priceOf(run, q)} candy`])) : undefined);
    const P = {
      bring: () => sheet('What do you bring?', 'One of these.', Object.keys(R.KITS).map((id) => [T(id), { kit: id, honors: 0 }, R.KITS[id].text])),
      map: async ({ run, open }) => { for (;;) { const v = await sheet(`Period ${run.period}`, purse(run), R.ways(run).map((n) => [n.foe ? who(n) : n.kind, n.id, `${n.kind}${n.foe ? ', ' + R.SUBJECTS[n.foe].twist.name : ''}${n.pay ? ', pays ' + n.pay : ''}`]).concat([['Your things', 'case', null, 'quiet'], ['Menu', 'menu', null, 'quiet']])); if (v !== 'case' && v !== 'menu') return v; if (await open(v)) return null; } },
      async desk(run, { on }) { for (let q; (q = R.lot(run)) && R.phase(run) === 'desk';) { if (q.kind !== 'pick') { await sheet(`${q.n} ${q.kind}`, 'It is yours already.', [['Good', 1, null, 'go']]); on(R.take(run)); continue; } const id = await sheet('Pick one', `${q.of}. ${purse(run)}`, q.ids.map((i) => [T(i), i, /trinket|trophy/.test(q.of) ? R.text(run, i) : '']).concat([['Leave it', null, '', 'quiet']])); on(id === null ? R.pass(run) : R.take(run, id, { out: /trinket|trophy/.test(q.of) ? await leaves(run, id) : R.room(run, id) === 'full' ? run.pockets[0] : undefined })); } },
      async stickOn(run) { const p = R.stickerPage(run), rows = []; for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (R.canStick(run, r, c)) rows.push([`Row ${r + 1}, column ${c + 1}`, { r, c, id: r + ',' + c }]); return sheet('Where?', T(run.peel), rows); },
      async case(run, { on }) { for (;;) { const id = await sheet('Your things', purse(run), run.trinkets.map((q) => [T(q), q, `sell for ${R.priceOf(run, q)}`]).concat([['Back', null, '', 'go']])); if (id === null) return; on(R.sell(run, id)); } },
      async stall(run, { on }) { while (R.phase(run) === 'stall') { const V = R.stall.view(run), v = await sheet('Eddie', purse(run), V.wares.map((w) => w && [T(w.id), w.can ? { slot: w.slot, id: 'ware' + w.slot } : undefined, w.sold ? 'sold' : `${w.kind}, ${w.price} candy`]).concat([V.upgrade.can && V.upgrade.list.length ? ['Raise the first thing', { up: V.upgrade.list[0].id, id: 'up' }, `${V.upgrade.price} candy`] : null, ['Flush', { bye: 1, id: 'leave' }, '', 'go']])); if (v.bye) on(R.stall.leave(run)); else if (v.up) on(R.stall.upgrade(run, v.up)); else { const w = V.wares[v.slot]; on(R.stall.buy(run, v.slot, { out: w.kind === 'trinket' ? await leaves(run, w.id) : w.room === 'full' ? 0 : undefined })); } } },
      async study(run, { on }) { const V = R.study.view(run), v = await sheet('Study Hall', purse(run), [['Sleep', V.rest.can ? { rest: 1, id: 'rest' } : undefined, `+${V.rest.hearts} hearts`]].concat(V.learn.map((q) => [T(q.id), { trinket: q.id, id: q.id }, `${q.from} to ${q.to}`]), V.moves.map((q) => [T(q.id), { move: q.id, id: q.id }, `level ${q.from} to ${q.to}`]), [['Walk on', { bye: 1, id: 'leave' }, '', 'quiet']])); on(v.rest ? R.study.rest(run) : v.bye ? R.study.leave(run) : R.study.learn(run, v.trinket ? { trinket: v.trinket } : { move: v.move })); },
      async event(run, { on }) { while (R.phase(run) === 'event') { const V = R.event.view(run), say = (l) => (l || []).map((q) => q.text || q).join(', '); if (V.after) { await sheet(V.title, V.after.text || V.after, [['So it goes', 1, '', 'go']]); on(R.event.leave(run)); return; } const c = await sheet(V.title, V.text, V.choices.map((q) => [q.label, q.can ? { i: q.i, id: 'choice' + q.i, q } : undefined, [say(q.costs) && 'costs ' + say(q.costs), say(q.gives)].filter(Boolean).join(', ')])); const need = c.q.needs, extra = need ? await sheet('Which one?', need.what, need.ids.map((id, i) => [T((need.what === 'sticker' ? (run.stickers[id] || run.stickers[i] || {}).id : id) || id), { v: need.what === 'sticker' ? i : id, id: String(id) }])) : null; on(R.event.choose(run, c.i, extra ? extra.v : undefined)); } },
    };
    return P;
  })();

  // ================================================================ the day
  /* What R.phase(run) can say, and what is done about it. Every screen is somebody else's; it gets on(events), to be called after every change it makes
       map            Cine.map({run, open}) -> node id, then R.walk            open('case' | 'menu' | 'pocket') is what the buttons on it do
       page, duel     R.startPage, the room, the page, for a boss the metamorphosis, and the fight
       finish         R.finishPage and the last look at whoever it was
       desk           UI.desk(run, {on})           everything you win lies there as paper
       stick          UI.stickOn(run) -> {r, c}, then R.stick
       stall          Cine.stall.enter(run), UI.stall(run, {on}), Cine.stall.leave()
       study, event   UI.study(run, {on})   UI.event(run, {on})
       victory, over  the film and the report card */
  const inkSpots = () => run.duel.cells.filter((c) => c.stain && !c.margin).map((c) => Board.cell(c.r, c.c)).map((q) => ({ x: q.x, y: q.y }));
  /* something has changed: on the disk with it, and whatever star that was worth. ids: what somebody has seen, bought or not */
  function booked(ev, ids) { save(); const won = UI.meta.see(run, ids || []); if (won.length) UI.stars(won); }
  const screen = (name) => UI[name] || PLAIN[name];

  /* the notebook, opened at the page the rules have just dealt. empty: marks and stains arrive as events */
  function openBoard(empty) {
    const D = run.duel; Fx.clear(); Strike.clear(); Epic.clear(); gone = []; crest = run.stats.bestHit; longest = run.stats.longestChain || 0; if (R.wear) Board.wear = R.wear(run); if (BT.Doodles) BT.Doodles.list = run.doodles = run.doodles || []; if (D.foe.boss) tidyMarks();
    Board.open({ rows: D.size.rows, cols: D.size.cols, subject: D.foe.subject, boss: D.foe.boss, page: run.stats.pages + 1, margin: R.count(run, 'compass') > 0, trinkets: R.owned(run).concat(D.ghosts || []) });
    if (!empty) Board.sync(D); boardFor = D;
  }
  let boardFor = null;
  /* the page keeps a picture of every mark it has shown, in the colors of whoever it was played against. Between two subjects the desk is
     cleared. A phone counts every canvas until it is emptied, seen or not, and closes the game when there are too many */
  const marks = new Set(), mark = Board.Mark.sprite;
  Board.Mark.sprite = (...a) => { const c = mark(...a); marks.add(c); return c; };
  function tidyMarks() { Board.Mark.size(1); Ink.drop(...marks); marks.clear(); }
  function tidy() { tidyMarks(); Fx.tidy(); Cine.turnPage.forget(); act.lit(); }
  /* the same goes for sheets of paper that have left the screen: what was painted on them goes with them */
  const shred = (n) => { if (n.nodeType === 1 && n.matches('.layer, .skin, .toast, .coach')) setTimeout(() => { if (!n.isConnected) Ink.drop(...n.querySelectorAll('canvas')); }, 50); };
  /* A fight is over and there is paper on top of everything: nobody is coming back to this room. What it was made of makes space for the next one */
  function leaveRoom() { mode = 'dark'; Scenes.close(true); boardFor = null; tidy(); Hud.clear(); Fx.clear(); Epic.clear(); veil(false); if (Cine.title.leave) Cine.title.leave(); }

  /* Until the strip under the page knows what a heart is it shows them where the candy was: that is the number their lines bite into, and what somebody looks for down there */
  if (!R.pagesIn) R.pagesIn = () => 1;                        // it still asks how many pages a notebook has
  const knowsHearts = () => 'hearts' in Hud.state, life = (n) => (knowsHearts() ? { hearts: n, heartsMax: run.heartsMax } : { candy: n });
  const hudSync = (soft) => { Hud.sync(run, soft); if (!knowsHearts()) Hud.set(Object.assign(life(run.hearts), { snap: !soft })); };
  const plainly = (e) => (knowsHearts() ? e : e.t === 'hit' && e.hearts !== undefined ? Object.assign({ candy: e.hearts }, e) : e.t === 'heart' ? Object.assign({}, e, { t: 'candy' }) : e.t === 'candy' ? { t: 'aside' } : e);
  /* the strip before anybody has turned into anything */
  function hudAsKid(had) {
    const D = run.duel, S = R.SUBJECTS[D.foe.subject]; Hud.clear(); hudSync();
    Hud.set(Object.assign({ name: S.student, sub: (S.title || '').toLowerCase(), boss: false, phases: [], notice: null, hp: R.roundOf(D.foe).hp, hpMax: R.roundOf(D.foe).max, snap: true }, life(had.hearts)));
  }

  // ---------------------------------------------------------------- the map
  /* Where to? 'home' or 'quit' if somebody went home from there */
  async function mapStop() {
    let gone = null; Hud.clear();
    const open = async (what, id) => {
      if (what === 'menu') { const v = await UI.pause(run, { on: booked }); if (v === 'home' || v === 'quit') { gone = v; Cine.skip(); } } else if (what === 'case') await screen('case')(run, { on: booked }); else if (what === 'pocket') { const v = UI.thing ? await UI.thing(run, { pocket: id }) : { id }; if (v) booked(R.usePocket(run, id, null)); } save(); return gone;
    };
    jot('map'); music('map'); Scenes.mapJobs = []; Scenes.mapOf = ''; const way = staged(() => (Cine.map || PLAIN.map)({ run, open })); onMap = true; Cine.title.leave(); leaveRoom();
    const to = await way, id = to && to.id ? to.id : to; onMap = false; if (gone) return gone; jot('go'); walked = performance.now(); R.walk(run, id); if (to && to.excuse) booked(R.excuse(run)); else save(); return null;
  }
  let walked = 0;                                             // when somebody has made up their mind. How long it takes from there to a room is written down in stats.doors

  // ---------------------------------------------------------------- into a room
  /* At the door, with a note from Mom in your hand. Whoever has said so on the map is not asked again */
  async function atTheDoor() {
    if (!R.canExcuse || !R.canExcuse(run)) return false; const S = R.SUBJECTS[R.here(run).foe], W = (R.WORDS || {}).map || {};
    const go = await UI.confirm(`${W.note || 'Mom says you may skip this one.'} You get paid all the same.`, 'Walk past', `See ${S.student}`); if (!go) return false; sfx('signature'); booked(R.excuse(run)); return true;
  }
  /* R.phase 'page': dealt, and written down. What there is to see of it waits in run.show until somebody has seen it, so whoever closes the game in the doorway
     walks in again */
  function deal() { const had = { hearts: run.hearts, candy: run.candy }; tape = []; run.show = { ev: R.startPage(run), had }; save(); }
  /* the room, the page and the kid at the desk. If there is a boss in there somewhere he comes out now. Returns the events still to be shown */
  async function enter() {
    const { ev, had } = run.show, D = run.duel, id = D.foe.subject, boss = D.foe.boss, pal = Cine.kit.palette(id); tape = [];
    if (boss && A.preload && unlocked) A.preload('boss_' + id);
    Cine.title.leave(); Scenes.open(id, boss); act.seat(false); openBoard(true); hudAsKid(had); mode = 'page'; walkIn(pal, boss); jot('room'); music(boss ? null : solo(D) ? 'detention' : 'class', id);
    if (!boss) { await pause(0.3); hudSync(); Hud.set(Object.assign(life(had.hearts), { snap: true })); return ev; }
    /* You have come for whoever is in there, and there is only a kid. For a moment. Then the ink comes through, and then so does everything else */
    const bled = ev.filter((e) => e.t === 'stain' && (e.src === 'bleed' || e.src === 'press')); act.feel('smug', 0.8); await pause(0.55); if (bled.length) await present(bled, { opening: true, partial: true });
    act.until = 0; act.feel('windup', 60); const change = rehearse(Scenes.sc, { title: R.SUBJECTS[id].bossTitle, ink: inkSpots(), onBoss: () => music('boss', id, { fade: 0.25, intensity: 0.45 }) });
    await hear(R.line(run, 'transform')); sting('transform'); Hud.say(null); await change.play();
    act.seat(true); Hud.clear(); hudSync(); Hud.set(Object.assign(life(had.hearts), { snap: true })); return ev.filter((e) => !bled.includes(e));
  }
  /* The metamorphosis makes its pictures in its first frames, which is when everybody is looking. While the last words are
     being said there is time: it is walked through those frames on a canvas nobody sees, one picture at a time */
  function rehearse(sc, opts) {
    const nil = BT.Ink.canvas(8, 8).getContext('2d'), S = Object.assign({}, sc), size = () => Stage.view.W * 1e4 + Stage.view.H + Stage.view.dpr; let m = null, left = 0, at = 0;
    for (const k of ['classroom', 'student', 'studentHand', 'world', 'boss', 'bossHand', 'morphBeat']) { const f = sc[k]; if (f) S[k] = (g, ...a) => { if (g !== nil) f.call(sc, g, ...a); }; }
    rehearsing = true; const make = () => { const own = m = Cine.morphScene(S, Object.assign({}, opts, { onBoss: () => { if (own === m) opts.onBoss(); }, page: (g, t, dt) => { if (g !== nil) Board.draw(g, t, dt); } })); m.begin(); left = 6; at = size(); };
    const walk = () => { if (left <= 0) return; left--; const loud = A.sfx; A.sfx = null; try { m.draw(nil, now, 0, 0.01); } finally { A.sfx = loud; } };
    const stale = () => { const old = m; m = null; try { old.end(); } catch (e) { oops('rehearsing', e); } make(); };        // somebody turned the phone
    make(); for (let i = 0; i < left; i++) Scenes.jobs.push(() => { if (m && !m.on) walk(); });
    return { play: () => { if (size() !== at) stale(); m.on = true; return Cine.play({ dur: m.dur, begin() { sfx('transform_rumble'); while (left > 0) walk(); }, draw: (g, t, dt, u) => m.draw(g, t, dt, u), end: () => { rehearsing = false; m.end(); } }); } };
  }

  /* picked up where it was put down: the room, the page and the face as they were */
  function restage() {
    const D = run.duel, id = D.foe.subject, boss = D.foe.boss, live = !D.over; Cine.title.leave(); Scenes.open(id, boss); act.seat(boss); if (live && D.plan.special) Scenes.give(D.plan.special.id); openBoard(false); Hud.clear(); hudSync();
    if (!live) Hud.set({ notice: null }); act.settle(); act.s.enraged = act.wrath; act.s.flood = boss ? 0 : clamp(1 - D.foe.hp / D.foe.hpMax); mode = 'page'; if (!klass) music(boss && live ? 'boss' : solo(D) ? 'detention' : 'class', id); walkIn(Cine.kit.palette(id), boss);
  }

  /* one duel, from the first event to the last. Resolves 'over', or 'home' or 'quit' from the pause menu */
  async function duel(events) {
    const D = run.duel; queued = null; brisk = false;
    if (boardFor !== D || mode !== 'page') { restage(); if (events && events.length) openBoard(true); }
    const how = new Promise((ok) => { finish = (v) => { if (!finish) return; finish = null; ok(v); }; });
    (async () => {
      if (events && events.length) await present(events, { opening: true }); else act.settle();
      if (run.show) { delete run.show; save(); } jot('your turn');
      if (!finish) return; if (run.duel.over) return finish('over');
      pencils(); firsts(); lessons(); forget(); moot = settled(); teach();      // somebody may have gone home with a loaded line in front of them
      if (thumb && thumb.kind === 'page') preview(thumb.x, thumb.y);
    })().catch((e) => { oops('opening a page', e); drop(); truth(true); });
    const v = await how; aim = null; caret = null; clearPreview(); Board.targets(null); if (v !== 'over') { drop(); UI.tutor.stop(); UI.coach(null); }
    return v;
  }

  // ---------------------------------------------------------------- and out again
  const PAID = { class: 'Fight won', boss: 'Boss beaten', detention: 'Detention served', early: 'Early dismissal', extra: 'Extra candy', overkill: 'Extra credit' };
  /* the page is won or lost: the last look at them, and what it was worth */
  async function settleUp() {
    const D = run.duel, id = D.foe.subject, boss = D.foe.boss; if (Scenes.id !== id) { restage(); await pause(0.5); } const out = R.finishPage(run); save(); if (out && !out.won) think();
    if (UI.photo) try { UI.photo(id, boss); } catch (e) { oops('a photo', e); }      // for the yearbook, while they still sit there
    if (!out.won) { await pause(0.9); return; }
    if (UI.desk && UI.desk.ahead) try { errands.push(...UI.desk.ahead(run)); } catch (e) { oops('the desk, ahead', e); }      // the paper that will lie there in a moment, while the last one is being signed
    act.base = 'rattled'; if (act.s.mood !== 'dying') act.feel('dying', 60);      // nobody smiles any more until they have left
    if (UI.tutor.active) UI.tutor.stop();
    if (boss) {
      const left = (run.desk || []).find((q) => q.of === 'trophy');      // what is held up here is what lies on the desk in a moment
      await Cine.bossDown(Scenes.sc, { subject: id, trinket: left && left.ids[0], s: { enraged: act.s.enraged, moodT: act.s.mood === 'dying' ? act.s.moodT : 0 }, onRoom: () => { music('desk'); Strike.clear(); } });
      act.seat(false); act.feel('rattled', 60); act.base = 'rattled'; act.s.flood = 1; Hud.clear(); Hud.set(Object.assign({ name: R.SUBJECTS[id].student, sub: '', boss: false, phases: [], notice: null, hp: 0, hpMax: 1, trinkets: run.trinkets, charges: {}, disabled: [], snap: true }, life(run.hearts - out.events.reduce((n, e) => n + (e.t === 'heart' ? e.delta : 0), 0))));
      await hear(lastWords); lastWords = '';                  // that one goes in the yearbook
    }
    /* what lies on the desk in a moment is not counted out here as well */
    brisk = false; let i = 0; const lies = new Set((run.desk || []).map((q) => q.kind)), H = Stage.view.pageH, bill = out.events.filter((e) => (e.t === 'candy' && !lies.has('candy')) || (e.t === 'heart' && !lies.has('hearts'))), gap = Math.min(41, (H - 252) / Math.max(1, bill.length - 1));      // the stamp has the top of the page, the bill gets the rest
    for (const e of bill) {
      const heart = e.t === 'heart', name = PAID[e.src] || (R.TRINKETS[e.src] && R.TRINKETS[e.src].name) || (heart ? 'Hearts' : 'Candy'); Fx.word(-28, H * 0.5 - 38 - (bill.length - 1 - i) * gap, `${name} ${e.delta < 0 ? '\u2212' + -e.delta : '+' + e.delta}${heart ? ' hearts' : ''}`, { rank: 'bill', size: Math.min(25, gap * 0.84 * Stage.view.p), dur: 1.9 - i * 0.1, color: '#fffaf0' });
      if (heart) sfx('heart_heal', { step: e.delta }); else sfx('candy_gain', { step: i }); i++; Hud.play(plainly(e)); await pause(bill.length > 4 ? 0.17 : 0.24);
    }
    if (out.flawless && boss) { Fx.callout('SPOTLESS', 4, { rank: 'last' }); sfx('grade_up'); await pause(0.5); }
    /* a star belongs to the page that earned it: it is read here, not over the title of whatever comes next */
    const won = run.over ? [] : UI.meta.see(run); UI.stars(won);
    if (run.over !== 'victory') await pause(won.length ? 1.7 : i ? 0.75 : 0.3); UI.toast.sweep(); brisk = false; run.doodles = []; save();
  }

  // ---------------------------------------------------------------- the stops where nobody fights
  async function deskTime() {
    jot('desk');
    const ids = [].concat(...run.desk.map((q) => (/trinket|trophy/.test(q.of) ? q.ids : []))); if (ids.length) booked(null, ids); if (mode !== 'page') music('desk');
    const go = screen('desk')(run, { on: booked, get tape() { return tape; } }); if (mode === 'title') pause(0.5).then(() => { if (mode === 'title') { Cine.title.leave(); mode = 'dark'; } }); await go;
  }
  async function stickTime() { const q = await screen('stickOn')(run); booked(q ? R.stick(run, q.r, q.c) : []); }
  async function stallTime() {
    jot('stall'); music('stall'); if (!Cine.stall || !Cine.stall.picture) return PLAIN.stall(run, { on: booked }); await staged(() => Cine.stall.enter(run)); leaveRoom(); mode = 'stall';
    await UI.stall(run, { on: (e) => booked(e && e.events), get tape() { return tape; } }); if (R.phase(run) === 'stall') booked(R.stall.leave(run)); await Cine.stall.leave(); mode = 'dark';
  }
  async function studyTime() { jot('study'); music('study'); await screen('study')(run, { on: booked }); }
  async function eventTime() { jot('event'); music('event'); await screen('event')(run, { on: booked }); }
  /* the first day of somebody's life begins a few years earlier. It can be played again from the office, and then there is no day to go on with */
  async function kinder() {
    if (!UI.kinder) return; const day = run; klass = { draw: null }; music('kinder'); leaveRoom();
    const away = () => { drop(); finish = null; queued = null; struck = null; moot = false; if (thumb) cancel(); aim = null; pencil(null); clearPreview(); };
    const table = {
      /* the next small page is on the desk. The first time there is also a room, and somebody in it */
      page(toy) { away(); run = toy; if (mode === 'page') { Fx.clear(); Strike.clear(); openBoard(false); Hud.clear(); hudSync(); act.until = 0; act.settle(); act.s.enraged = act.wrath; } else restage(); finish = () => {}; forget(); moot = settled(); },
      on(draw) { klass.draw = draw; }, wait: pause, sfx, feel: (mood, secs) => { act.until = 0; act.feel(mood, secs); }, look: (x, y) => act.watch(x, y), away,
      get still() { return ready() && !thumb; }, strike: strikeButton, get face() { return Fx.face; },
    };
    try { await UI.kinder(table); } finally { away(); klass = null; run = day; tape = []; act.lit(); leaveRoom(); }
    UI.meta.set({ coached: true });
  }

  // ---------------------------------------------------------------- how a day ends
  /* The red pen goes through the last turns of a lost page, playing every square of them again. One turn a frame, while the death scene runs */
  let pen = null, mind = null;
  function think() { pen = null; mind = null; if (!R.hindsight || !R.hindsight.step || !tape.length) return; const T = tape; let st = null; const step = () => { if (mind !== step) return; try { st = R.hindsight.step(T, st); } catch (e) { oops('hindsight', e); st = { done: true, pen: null }; } if (st.done) { pen = st.pen; mind = null; } else errands.push(step); }; mind = step; errands.push(step); }
  /* write it down once, then show the card. 'again' 'home' or 'summer' */
  async function report() {
    const sum = R.summary(run), end = run.over || 'left'; let more = run.filing;
    if (run.filed !== end) {
      for (let i = 0; mind && i < 12; i++) mind();             // somebody skipped the funeral
      const mark = run.over === 'victory' ? (UI.finisher ? UI.finisher(tape) : null) : run.over ? pen : null; more = UI.meta.finish(run, sum, UI.today(), mark);
      more.fresh = [...new Set(notes.filter((n) => n.star).map((n) => n.star).concat(more.fresh))]; notes = []; run.filed = end; run.filing = more; save();
    }
    const v = await UI.report(sum, more); if (v !== 'summer' && !(run.over === 'victory' && v === 'home')) U.store.set('run', null);
    return v;
  }
  async function ending() {
    const won = run.over === 'victory', told = run.filed === run.over; Hud.clear();
    if (!told) { music(won ? 'victory' : 'death'); const show = staged(() => (won ? Cine.victory(run) : Cine.expelled(run))); leaveRoom(); await show; }
    return report();
  }

  /* walk the run until it ends or is put down. 'home' 'quit' or 'again' */
  async function day() {
    let ev = BT.labEvents || null, was = '', same = 0; BT.labEvents = null;       // labEvents, lab: only the pages in tools/ ever set them
    for (;;) {
      if (run.kinder) { await kinder(); delete run.kinder; }
      const at = R.phase(run); save(); same = at === was ? same + 1 : 0; was = at; if (same > 60) throw new Error('nothing ever comes of ' + at);
      if (at === 'map') { const v = await mapStop(); if (v) return v; }
      else if (at === 'page') { if (!(await atTheDoor())) deal(); }
      else if (at === 'duel') { if (run.show) ev = await enter(); const v = await duel(ev); ev = null; if (v !== 'over') return v; }
      else if (at === 'finish') await settleUp();
      else if (at === 'desk') await deskTime();
      else if (at === 'stick') await stickTime();
      else if (at === 'stall') await stallTime();
      else if (at === 'study') await studyTime();
      else if (at === 'event') await eventTime();
      else { const v = await ending(); if (v !== 'summer') return v; R.enterSummer(run); }
    }
  }

  function put(away) { rehearsing = false; onMap = false; tidy(); Hud.clear(); Fx.clear(); Strike.clear(); Epic.clear(); veil(false); moot = false; struck = null; Board.targets(null); Scenes.close(); boardFor = null; mode = 'dark'; notes = []; if (away) run = null; }
  const begin = (o) => {
    const green = !UI.meta.get().coached, rookie = green && !o.daily && o.seed === undefined, want = { seed: o.seed !== undefined ? o.seed : rookie && R.ROOKIE ? R.ROOKIE.seed : (Math.random() * 4294967296) >>> 0, kit: o.kit || 'backpack', honors: o.honors || 0, daily: o.daily || null, practice: !!o.practice, dare: o.dare || null, first: rookie };
    run = R.newRun(UI.meta.start ? UI.meta.start(want) : want); tape = []; UI.lastSum = null; run.said = U.store.get('said', {}); run.past = UI.meta.get().past || {}; run.doodles = []; if (green && UI.kinder) run.kinder = true; save();      // whoever comes in through somebody else's day has not been to Kindergarten either
  };

  async function title() {
    const old = saved(); if (old && old.over && old.filed !== old.over) { run = old; tape = []; return false; }      // a day that ended while nobody was looking still gets its report card
    staged(() => Cine.title.enter({ intro: !booted })); mode = 'title'; booted = true; music('title');
    while (!Cine.title.ready) await pause(0.05);
    pause(0.7).then(() => { if (mode !== 'title' || !old || old.over) return; const D = old.duel, on = D && !D.finished ? { id: D.foe.subject, boss: D.foe.boss } : doorsAhead(null, old)[0]; if (on) Scenes.prepare([on]); });
    const d = UI.dare && UI.dare.read(); if (d) await pause(0.9); if (d && (await UI.dare.ask(d))) { begin(UI.dare.begin(d)); return true; }      // somebody sent them here, with a whole day in the link
    for (;;) {
      const a = await UI.title({ canContinue: !!old, run: old });
      if (a.action === 'continue') { run = old; tape = []; return false; }
      if (a.action === 'kindergarten') { await kinder(); return null; }
      /* what do you bring? Somebody who has never been here brings what everybody brings */
      if (a.action === 'new' && !a.kit) { const k = !UI.meta.get().coached || !(UI.choices ? UI.choices() : true) ? {} : await screen('bring')({ meta: UI.meta.get() }); if (!k) continue; Object.assign(a, k); }
      begin(a); return true;
    }
  }

  async function forever() {
    let again = false, falls = 0;
    for (;;) {
      try {
        const lab = BT.lab && BT.lab(); if (lab) { run = lab; tape = []; Cine.title.leave && booted && Cine.title.leave(); booted = true; UI.meta.set({ coached: true }); mode = 'dark'; }
        else if (again) begin(UI.next || {}); else if ((await title()) === null) { put(true); continue; }
        let v = await day(); if (v === 'quit') { if (run.taps || run.trail.length) { put(false); music('death'); v = await report(); } U.store.set('run', null); }      // you left, but you were there
        again = v === 'again'; put(true); falls = 0; Cine.title.leave();
      } catch (e) {                                           // the run is safe on disk: pick it up from there, or go home if that keeps failing
        oops('the day', e); drop(); finish = null; listening = null; if (Cine.active) Cine.skip(); boardFor = null; again = false; put(true); if (++falls > 2) { U.store.set('run', null); falls = 0; }
      }
    }
  }

  // ================================================================ switching it on
  async function boot() {
    window.addEventListener('error', (e) => { if (e.error) oops('error', e.error); }); window.addEventListener('unhandledrejection', (e) => oops('promise', e.reason));
    if (BT.NAME) document.title = BT.NAME; const cv = document.getElementById('stage'); Stage.init(cv); Stage.onResize((v, lost) => { if (lost) { tidyMarks(); BT.Type.sweep(); Fx.sweep(); if (BT.Icons.clear) BT.Icons.clear(); if (run && run.duel && boardFor === run.duel) openBoard(false); } });
    await Promise.race([BT.Type.load(), new Promise((ok) => setTimeout(ok, 4000))]);      // no lettering is better than no game
    UI.mount(document.body); UI.onAction = onHud;
    new MutationObserver((list) => list.forEach((m) => m.removedNodes.forEach(shred))).observe(document.getElementById('ui') || document.body, { childList: true, subtree: true });
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', cancel); cv.addEventListener('pointerleave', () => { if (!thumb) clearPreview(); });
    document.addEventListener('keydown', key); document.addEventListener('contextmenu', (e) => e.preventDefault()); ['gesturestart', 'dblclick'].forEach((k) => document.addEventListener(k, (e) => e.preventDefault(), { passive: false }));
    ['pointerup', 'touchend', 'keydown'].forEach((k) => window.addEventListener(k, unlock, { capture: true, passive: true }));
    ['pointerdown', 'pointermove', 'keydown'].forEach((k) => window.addEventListener(k, wake, { capture: true, passive: true }));
    document.body.addEventListener('touchstart', () => {}, { passive: true });      // Safari shows no pressed buttons on a page that does not listen
    document.addEventListener('visibilitychange', () => { Stage.excuse(); if (document.hidden) { cancel(); if (run) save(); } });
    forever(); let first = 0;
    Stage.run((g, t, dt) => { const kind = frame(g, t, dt); if (first < 3 && ++first === 3) { const l = document.getElementById('loading'); if (l) l.remove(); if (A.init) setTimeout(() => A.init(), 900); } return kind; });
  }

  BT.Game = {
    trouble, peels: true, leave(how) { drop(); if (finish) finish(how || 'home'); }, strike: (path) => strikeButton(path), hold: () => hold(), get choosing() { return moot; }, act,
    /* for tools: where a finger would have to go to pull along that path, corner by corner */
    way: (path) => Strike.way(path),
    get run() { return run; },
    /* for tools: where everything stands, and where a square is on the glass */
    debug() {
      const D = run && run.duel, n = Math.min(600, stats.n), pct = (a, p) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); return +(s[Math.floor(n * p)] || 0).toFixed(1); };
      return { mode, phase: run ? R.phase(run) : null, ready: ready(), busy: !!seq, playing: seq ? seq.now : null, ui: UI.open, cine: !!Cine.active, titleReady: mode === 'title' && Cine.title.ready, aim: aim && aim.id, listening: !!listening, scene: Scenes.id, standIn: !!(Scenes.sc && Scenes.sc.standIn), boss: act.boss, mood: act.s.mood, song,
        run: run && { period: run.period, at: run.at, stop: run.trail.length, kind: (R.here(run) || {}).kind || null, subject: D && !D.finished ? D.foe.subject : null, hearts: run.hearts, candy: run.candy, over: run.over, trinkets: run.trinkets.length, turn: D ? D.turn : 0, hp: D ? D.foe.hp / D.foe.hpMax : 0, desk: run.desk.length }, trouble: trouble.length, turns: stats.turns, onMap, ahead: Scenes.ahead.map((q) => q.id + (q.boss ? '*' : '') + ' ' + q.jobs.length), doors: stats.doors, diary: stats.diary,
        pace: { level: pace.level, want: pace.want, dpr: Stage.view.dpr, glass: +pace.period.toFixed(1), late: +pace.late.toFixed(2), fails: pace.memory.fails }, waiting: Scenes.waiting,
        frames: { n: stats.n, script50: pct(stats.ms, 0.5), script95: pct(stats.ms, 0.95), scriptMax: pct(stats.ms, 0.999), gap50: pct(stats.gap, 0.5), gap95: pct(stats.gap, 0.95) } };
    },
    spot(r, c) { const q = Board.cell(r, c), s = q && Stage.pageToScreen(q.x, q.y); return s && { x: s.x + Stage.view.left, y: s.y }; },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.BT = window.BT || {});

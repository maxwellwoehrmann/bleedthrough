/* BLEEDTHROUGH — what you bring to school (one strange thing, one rule) and what is in your pockets (works once, then it is gone).
   Names and sentences are in words.js; the numbers in them come from here.

   A KIT is data for run.js plus, if it does something in a fight, the same hooks a knickknack has (see trinkets.js): run.js puts it on the
   shelf under the id 'kit_<id>'. It takes no slot, and nobody can confiscate it. Whoever works on the fight changes what a kit does there
   here, and nowhere else.
     hearts candy slots pockets tape      what the day begins with (tuning.js where it is not said)
     bleedEvery heal rest price           ink comes through every nth layer (R.bleedEvery) · healing times this · false: no sleep in Study Hall · Eddie takes so much more
     uses excuses                         every gadget has so many more uses · Mom gets you out of so many fights a period (R.excuse)
     start(run, give, luck)               the first thing in the morning; give(id, grade), luck = a die of its own
     afterWin(S, node) bossDown(S, luck)  a fight is won, a boss is down; S has S.candy and S.emit
     earned(run)                          what puts it at the front of the queue for the bed. how: the same in a sentence. The backpack lies there from the start

   CONTRABAND: `when` 'duel' or 'any' (also on the map), 'auto' works by itself. aim(S) lists the targets, use(S, target) does it. What
   is only armed by it lies on the shelf as 'pocket_<id>' until it goes off: hooks as above, armed in run.duel.mem.                 */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const B = () => R.Board, W = R.WORDS || {};

  /* ============================================================ what do you bring? */
  const beat = (run, id) => (run.way || []).some((q) => q.foe === id && q.end === 'won');
  R.KITS = {
    backpack: { styles: [], start(run) { run.desk.push({ kind: 'pick', of: 'trinket', ids: null, pass: R.TUNING.pay.pass, why: 'kit' }); } },
    grandpa: { styles: ['strike'], hearts: 20, bleedEvery: 2, n: { nth: '2nd', hearts: 20 }, earned: (run) => run.stats.longestChain >= 4 },
    frog: {
      styles: ['thief'], earned: (run) => beat(run, 'biology'),
      pageStart(S) { const open = S.landings('X'); if (open.length) leap(S, S.rng.pick(open), true); },
      turnStart(S) { const to = S.D.mem.frogTo; if (S.D.turn > 1 && to) leap(S, S.at(to), false); },
      oBanned: (S, t, cell) => under(S, cell),
      /* and nobody rubs there either: it is looking at him */
      rubbed(S, t, cell) { if (!under(S, cell)) return false; S.pop(t.id, 'ribbit', { r: cell.r, c: cell.c }); return true; },
      /* after the line has left the page: nobody eats while the ink is still moving */
      afterClear(S, t, x) {
        const f = S.D.mem.frog; if (!f || !x.cells.some((c) => c.r === f.r && c.c === f.c)) return;
        const far = (c) => (c.r - f.r) * (c.r - f.r) + (c.c - f.c) * (c.c - f.c), o = B().marks(S.D, 'O').sort((a, b) => far(a) - far(b) || a.r - b.r || a.c - b.c)[0];
        if (o) { S.pop(t.id, 'gulp', { r: o.r, c: o.c }); S.destroy([o], t.id); }
      },
    },
    cast: { styles: ['long'], rest: false, n: { press: 1 }, earned: (run) => run.over === 'over', press: (S) => S.run.mem.cast || 0, afterWin(S) { S.run.mem.cast = (S.run.mem.cast || 0) + 1; } },
    brother: {
      styles: ['double'], n: { every: '3rd', eats: 1 }, earned: (run) => run.stats.maxCombo >= 3,
      /* he does what you do, one square further. So you know where he will be, more or less, and can leave him the end of a line */
      placed(S, t, at) { S.D.mem.brother = { r: at.r, c: at.c }; },
      grow(S, t) {
        if (S.D.turn % 3) return; const open = S.landings('X'), at = S.D.mem.brother, by = at ? open.filter((c) => Math.abs(c.r - at.r) < 2 && Math.abs(c.c - at.c) < 2) : [];
        if (open.length) { S.pop(t.id); S.addX(S.rng.pick(by.length ? by : open), t.id); }
      },
      afterWin(S) { S.candy(-Math.min(1, S.run.candy), 'brother'); },
    },
    toolbox: { styles: ['show'], slots: 4, uses: 1, n: { gadgets: 2, slots: 4 }, earned: (run) => run.stats.gadgets >= 5, start(run, give, luck) { luck.shuffle(R.pool('uncommon').filter((id) => R.TRINKETS[id].kind === 'gadget')).slice(0, 2).forEach((id) => give(id, 0)); } },
    halloween: { styles: ['sweet'], candy: 28, price: 2, n: { candy: 28, per: 8, more: 2 }, earned: (run) => run.stats.candyMax >= 30, press: (S) => Math.floor(S.run.candy / 8) },
    cold: {
      styles: ['strike', 'sore'], heal: 0.5, earned: (run) => run.period >= 3,
      /* a turn in which you sneeze is a turn in which nobody reaches over with an eraser */
      grow(S, t) {
        const foe = S.D.foe, m = S.D.mem;
        if (S.D.turn % 2) { if (m.distance) { if (m.distance.was === null) delete foe.eraser; else foe.eraser = m.distance.was; delete m.distance; } return; }
        m.distance = { was: foe.eraser === undefined ? null : foe.eraser }; foe.eraser = 0;
        const dry = B().inner(S.D).filter((c) => !c.hole && c.stain < R.TUNING.stainMax); if (dry.length) { const c = S.rng.pick(dry); S.pop(t.id, 'achoo', { r: c.r, c: c.c }); S.soak([c], 1); }
      },
    },
    twin: { styles: ['double', 'angles'], hearts: 18, n: { hearts: 18 }, earned: (run) => beat(run, 'twins'), turnStart(S) { if (S.D.turn === 1) S.D.placesLeft = Math.max(S.D.placesLeft, 2); } },
    shoebox: {
      styles: [], n: { grade: 'A' }, earned: (run) => run.stats.bosses >= 2,
      start(run, give, luck) { const id = R.shoebox(run, luck); give(id, 2); run.box = { id, shut: true }; },
      /* whatever was in there has left. What is taped to it stays taped to it */
      bossDown(S, luck) {
        const run = S.run, old = run.box && run.box.id; if (!old || !run.trinkets.includes(old)) return;
        const id = R.shoebox(run, luck); R.swapIn(run, old, id, 2); run.box = { id, shut: false }; S.emit({ t: 'trinket', id: old, got: 'gone', box: true }); S.emit({ t: 'trinket', id, got: 'new', grade: 2, box: true });
      },
    },
    nothing: { styles: [], candy: 0, slots: 6, n: { slots: 6, usual: 5 }, earned: (run) => run.over === 'victory' || run.summer },
    note: { styles: [], hearts: 24, excuses: 1, n: { hearts: 24 }, earned: (run) => (run.way || []).filter((q) => q.end === 'slept').length >= 2 },
  };
  R.worded(R.KITS, 'kits');
  Object.keys(R.KITS).forEach((id, i) => { const k = R.KITS[id], w = (W.kits || {})[id] || {}; k.order = i; k.how = w.how || null; k.with = w.with || ''; k.short = w.short || k.name; });

  const under = (S, cell) => { const f = S.D.mem.frog; return !!f && f.r === cell.r && f.c === cell.c; };
  /* the frog lands on a square and looks at the next one: you see where it is going */
  function leap(S, cell, first) {
    const D = S.D, from = D.mem.frog; if (!cell || cell.hole) cell = S.at(from);
    D.mem.frog = { r: cell.r, c: cell.c };
    const open = B().near(D, cell).filter((c) => !c.hole && !c.blocked && c.m !== 'O'), to = open.length ? S.rng.pick(open) : cell;
    D.mem.frogTo = { r: to.r, c: to.c };
    S.emit({ t: 'frog', r: cell.r, c: cell.c, from: first ? null : from, to: D.mem.frogTo });
  }

  /* ============================================================ contraband */
  const lineOf = (S, tg) => (tg.row !== undefined ? B().rowCells(S.D, tg.row) : B().colCells(S.D, tg.col));
  /* the four squares under a Water Balloon that is thrown at {r, c} */
  R.balloon = (at) => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([r, c]) => ({ r: at.r + r, c: at.c + c }));
  const patch = (S, at) => R.balloon(at).map((p) => S.at(p));
  const up = (a, b) => a - b;
  /* their pencil has changed: draw it again */
  const redraw = (S) => { const p = S.D.plan; S.emit({ t: 'intent', places: p.places.map((q) => ({ r: q.r, c: q.c, kind: q.kind, pair: q.pair })), special: p.special ? Object.assign({}, p.special) : null, twist: p.twist }); };
  R.CONTRABAND = {
    juiceBox: { styles: ['sore'], when: 'any', n: { hearts: 8 }, aim: (S) => (S.run.hearts < S.run.heartsMax ? [{}] : []), use(S) { R.heal(S, 8, 'juiceBox'); } },
    stinkBomb: { styles: ['sore', 'show'], when: 'duel', aim: (S) => (S.D.plan.places.length ? [{}] : []), use(S) { S.D.plan.places = []; redraw(S); } },
    whiteOut: {
      styles: ['thief'], when: 'duel', target: 'line',
      aim(S) { const rows = new Set(), cols = new Set(); B().marks(S.D, 'O').forEach((c) => { rows.add(c.r); cols.add(c.c); }); return [...rows].sort(up).map((row) => ({ row })).concat([...cols].sort(up).map((col) => ({ col }))); },
      use(S, tg) { S.destroy(lineOf(S, tg).filter((c) => c.m === 'O'), 'whiteOut'); },
    },
    energyDrink: { styles: ['double', 'show'], when: 'duel', n: { places: 3 }, aim: (S) => (S.landings('X').length ? [{}] : []), use(S) { S.D.placesLeft += 2; S.emit({ t: 'more', places: S.D.placesLeft, src: 'energyDrink' }); } },
    waterBalloon: {
      styles: ['strike'], when: 'duel', target: 'patch', n: { deep: 2 },
      aim(S) { const out = [], { rows, cols } = S.D.size; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) if (patch(S, { r, c }).some((q) => !q.hole && q.stain < R.TUNING.stainMax)) out.push({ r, c }); return out; },
      use(S, tg) { S.soak(patch(S, tg).filter((c) => !c.hole), 2, 'waterBalloon'); },
    },
    paperPlane: {
      styles: ['angles', 'thief'], when: 'duel', target: 'mark>cell',
      aim(S) {
        const to = B().inner(S.D).filter((c) => B().empty(c) && (!S.D.gravity || B().landing(S.D, c.c, 'X') === c)), out = [];
        S.D.cells.filter((c) => c.m && !c.root).forEach((c) => to.forEach((q) => out.push({ from: B().pos(c), to: B().pos(q) }))); return out;
      },
      use(S, tg) { S.move([{ from: S.at(tg.from), to: S.at(tg.to) }], 'paperPlane'); },
    },
    highlighter: {
      styles: ['long', 'angles'], when: 'duel', n: { x: 3 }, aim: (S) => (S.D.mem.highlighter ? [] : [{}]), use(S) { S.D.mem.highlighter = 1; },
      armed: (D) => !!D.mem.highlighter, xpress: (S, t, x) => (S.D.mem.highlighter && x.step === 1 ? 3 : 1), scored(S) { S.D.mem.highlighter = 0; },
    },
    popRocks: {
      styles: ['strike'], when: 'duel', n: { n: 2 }, aim: (S) => (S.D.mem.popRocks ? [] : [{}]), use(S) { S.D.mem.popRocks = 1; },
      armed: (D) => !!D.mem.popRocks, scored(S, t, x) { if (!S.D.mem.popRocks || x.step < 2) return; S.D.mem.popRocks = 0; for (let i = 0; i < 2; i++) { S.pop(t.id, 'pop'); S.again(x, t.id); } },
    },
    loadedDie: {
      styles: ['thief', 'show'], when: 'duel', aim: (S) => (S.D.plan.places.some((p) => !p.fake) ? [{}] : []),
      use(S) { const list = S.D.plan.places.filter((p) => !p.fake); S.D.plan.places = []; list.forEach((p) => S.rattle(p, 0)); redraw(S); },
    },
    /* nobody uses it: at zero hearts it is simply there */
    doctorsNote: {
      styles: ['sore'], when: 'auto', n: { left: 1 }, aim: () => [], use() {}, armed: (D, run) => run.pockets.includes('doctorsNote'),
      dying(S) { if (!S.run.pockets.includes('doctorsNote')) return false; R.unpocket(S.run, 'doctorsNote'); if (!S.sim) S.run.stats.pockets++; S.emit({ t: 'pocket', id: 'doctorsNote', used: true }); R.heal(S, 1, 'doctorsNote', true); return true; },
    },
  };
  R.worded(R.CONTRABAND, 'contraband');
  Object.keys(R.CONTRABAND).forEach((id) => { const q = R.CONTRABAND[id]; q.target = q.target || 'none'; q.shout = ((W.contraband || {})[id] || {}).shout || ''; });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

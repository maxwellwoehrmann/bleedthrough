/* BLEEDTHROUGH — Detention: the eight who never leave, and Timmy. One trick each, no special, no boss inside.
   Every trick asks one question about the ink you are holding, and the page says it before it happens (plan.twist). At half health it gets worse
   (foe.enraged), from the next plan on: what has been announced stands. What it is called and what it says: words.js, people.

   Their eraser (foe.eraser: over how many squares it hovers, one of them is real; 3 is usual):
     brick 0 he takes candy instead · twins 2 one each · gwen 3 · grout 0 he has a mop · kyle 4 he can not be bothered to aim · nibbles 0 no hands for it ·
     percy 1 neatly: that very square · moe 0 until the other eye opens

   Hooks as in subjects.js, and these, which only they use so far:
     worse                    shares of their health at which they get worse, [0.5] if nothing is said. The first one sets foe.enraged
     lineRules(S,tw,o)        what counts as a line of yours (o goes to Board.findLines), as for trinkets
     oRules(S,tw,o)           the same for theirs
     stroked(S,tw,cell)       the pen has left an X there
     wants(S,tw)              squares they write on whatever they think of them
     image(S,tw,cell)         every O comes with another one, there: both or neither. null: there is no such place. The square itself: it comes alone
     planned(S,tw)            they have chosen their squares (S.D.plan.places): the last word on plan.twist
     won(S,tw)                they are beaten, and you have been paid                                                                                          */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const B = () => R.Board, pos = (c) => ({ r: c.r, c: c.c }), cellsOf = (list) => list.map(pos), same = (a, b) => !!a && !!b && a.r === b.r && a.c === b.c;
  const folk = (R.WORDS || {}).people || {};
  const add = (id, twist) => {
    const w = folk[id] || {}, t = w.trick || {};
    R.SUBJECTS[id] = { id, title: w.title || 'Detention', solo: true, student: w.name || id, boss: null, signature: null, special: null, say: (R.VOICES && R.VOICES[id]) || {},
      twist: Object.assign({ name: t.name || '', text: R.WORDS ? R.WORDS.put(t.text || '', t.n) : '', aim: () => ({}) }, twist) };
  };
  const eraser = (n) => (S) => { S.D.foe.eraser = n; };

  /* ---------- rows and columns ---------- */
  const lane = (S, o) => (o.row !== undefined ? B().rowCells(S.D, o.row) : B().colCells(S.D, o.col)).filter((c) => !c.hole);
  const lanes = (S) => Array.from({ length: S.D.size.rows }, (_, row) => ({ row })).concat(Array.from({ length: S.D.size.cols }, (_, col) => ({ col })));
  const alike = (a, b) => !!a && !!b && a.row === b.row && a.col === b.col;
  /* the best of a list, by a number and a little luck */
  const most = (S, list, f, luck) => { let out = null, top = -1e9; list.forEach((x) => { const w = f(x) + S.rng() * luck; if (w > top) { top = w; out = x; } }); return out; };

  /* ================================================================ BRICK: can you afford to prepare?
     The first turn without a hit costs a candy, the next one two, then three, until he feels something. What you do not have he takes in hearts.
     Beaten he gives the candy back, and a bit. From half health on he starts at two */
  add('brick', {
    start: (S, tw) => { eraser(0)(S); tw.held = tw.idle = 0; },
    aim(S, tw) { tw.dealt = S.D.dealt; return { n: Math.min(3, tw.idle + (S.D.foe.enraged ? 2 : 1)), held: tw.held, cells: [] }; },
    tick(S, tw) {
      const p = S.D.plan.twist;
      if (!p || !p.n) return;
      if (S.D.dealt > tw.dealt) { tw.idle = 0; return; }
      const n = Math.min(p.n, S.run.candy);
      tw.idle++;
      S.twist('fire', { cells: [] });
      if (n) { S.candy(-n, 'brick'); tw.held += n; }
      if (n < p.n) S.hurt(p.n - n, 'shakedown');
    },
    won(S, tw) { if (tw.held) S.pay(tw.held + R.TUNING.solo.interest, 'brick'); },
  });

  /* ================================================================ IDA AND ADA: one X, two problems
     Each of them writes one, and each of those has its image in the mirror, both or neither: four in pencil, and one X takes two of them away. Where no pair
     is free they write nothing. Then the mirror tilts: across the page, corner to corner */
  add('twins', {
    start: eraser(2),
    extraOs: (S) => R.TUNING.solo.pairs - S.D.foe.os,
    aim: (S) => ({ tilted: S.D.foe.enraged, cells: [] }),
    image(S, tw, c) { const n = S.D.size.cols - 1, p = S.D.plan.twist; return p && p.tilted ? S.at({ r: c.c, c: c.r }) : S.at({ r: c.r, c: n - c.c }); },
    planned(S) { S.D.plan.twist.cells = S.D.plan.places.map((p) => ({ r: p.r, c: p.c, pair: p.pair })); },
  });

  /* ================================================================ GWEN: is that square worth blood? And which way do you pull?
     A closed row or column. An X of your hand in it costs hearts, also the one the pen leaves where it stops. Then a row and a column */
  const shut = (S, cell) => {
    const p = S.D.plan.twist;
    if (p && p.lanes && p.lanes.some((o) => (o.row !== undefined ? cell.r === o.row : cell.c === o.col))) S.hurt(p.cost, 'toll');
  };
  add('gwen', {
    start: eraser(3),
    aim(S, tw) {
      const list = lanes(S).filter((o) => !alike(o, tw.last) && lane(S, o).some(B().empty)), good = list.length ? list : lanes(S);
      const w = (o) => lane(S, o).reduce((n, c) => Math.max(n, B().empty(c) ? Math.min(60, S.worth(c, 'X')) : 0), 0);
      const a = most(S, good, w, 80), other = S.D.foe.enraged && most(S, lanes(S).filter((o) => (o.row === undefined) !== (a.row === undefined)), w, 80), out = other ? [a, other] : [a];
      tw.last = a;
      return Object.assign({ cost: R.TUNING.solo.crossing, lanes: out, cells: cellsOf([...new Set(out.flatMap((o) => lane(S, o)))]) }, a);
    },
    tapped: (S, tw, cell) => { shut(S, cell); },
    stroked: (S, tw, cell) => { shut(S, cell); },
  });

  /* ================================================================ MR. GROUT: cash in now, or lose it
     Every third turn a row or column is mopped: marks and ink. He says so two turns before, and goes where it is worst. Then every other turn */
  add('grout', {
    start: eraser(0),
    aim(S, tw) {
      tw.left = (tw.left || 0) - 1;
      if (tw.left < 1) { tw.left = S.D.foe.enraged ? 2 : 3; tw.lane = most(S, lanes(S).filter((o) => !alike(o, tw.lane)), (o) => lane(S, o).reduce((n, c) => n + c.stain + (c.m === 'X' ? 3 : c.m ? -2 : 0), 0), 4); tw.dir = S.rng() < 0.5 ? 1 : -1; }
      return Object.assign({ in: tw.left, dir: tw.dir, cells: cellsOf(lane(S, tw.lane)) }, tw.lane);
    },
    tick(S) {
      const p = S.D.plan.twist;
      if (!p || p.in !== 1) return;
      const cells = lane(S, p);
      S.twist('fire', { row: p.row, col: p.col, dir: p.dir, cells: p.cells });
      S.destroy(cells, 'grout');
      S.stain(cells, -99, 'grout');
    },
  });

  /* ================================================================ KYLE: can you turn on a coin?
     What counts changes every third turn, for both of you, and what comes next is on the board. Then every other turn.
     A line that does not count is not loaded either: it lies there until it does, and nobody rubs at it */
  const RULES = {
    any: {}, slant: { diag: true }, four: { min: 4 }, double: {}, swap: { wild: true, most: 3 },      // three lines of both at the most: a full page would be a jackpot
  };
  const whatNext = (S, tw, now) => {
    const all = Object.keys(RULES).filter((k) => k !== now && (k !== 'four' || S.D.size.cols > 3)), left = all.filter((k) => !(tw.had || []).includes(k)), k = S.rng.pick(left.length ? left : all);
    tw.had = (left.length > 1 ? tw.had || [] : []).concat(k);
    return k;
  };
  add('kyle', {
    start(S, tw) { S.D.foe.eraser = 4; tw.rule = S.D.size.cols > 3 && S.rng() < 0.5 ? 'four' : 'slant'; tw.had = [tw.rule]; tw.next = whatNext(S, tw, tw.rule); tw.left = 4; },      // he starts with something, or nobody would notice
    aim(S, tw) {
      if (--tw.left < 1) { tw.left = S.D.foe.enraged ? 2 : 3; tw.rule = tw.next; tw.next = whatNext(S, tw, tw.rule); }
      return { rule: tw.rule, next: tw.next, in: tw.left, cells: [] };
    },
    lineRules(S, tw, o) { if (tw.rule !== 'swap' || !(o.step > 1)) Object.assign(o, RULES[tw.rule]); },      // the joke is good for one blow: what comes through after it is X's again
    oRules(S, tw, o) { Object.assign(o, RULES[tw.rule], { most: 0 }); },      // O = X, for him as well: any three marks in a row are his too, if you leave them lying there
    xpress: (S, tw) => (tw.rule === 'double' ? 2 : 1),
    foeLine: (S, tw, lines) => (tw.rule === 'double' ? S.D.foe.bite + lines.length - 1 + lines.reduce((n, ln) => n + Math.max(0, ln.len - 3), 0) : 0),
  });

  /* ================================================================ MR. NIBBLES: who feeds him what?
     He sits on the page (cell.pet) and nobody can write under him. Every turn he waddles to whatever was written last within his reach and eats it. Then twice */
  const sit = (S, tw, cell) => { const was = tw.at && S.at(tw.at); if (was) was.pet = false; cell.pet = true; tw.at = pos(cell); };
  add('nibbles', {
    start(S, tw) { S.D.foe.eraser = 0; const ring = B().G(S.D).ring.map((i) => S.D.cells[i]).filter((c) => !c.hole && !c.sticker); sit(S, tw, S.rng.pick(ring.length ? ring : B().inner(S.D).filter((c) => !c.hole))); },
    aim(S, tw) {
      const path = [], seen = [S.at(tw.at)];
      for (let i = 0; i < (S.D.foe.enraged ? 2 : 1); i++) {
        const near = B().near(S.D, seen[seen.length - 1]).filter((c) => !c.hole && !c.blocked && !seen.includes(c)), food = near.filter((c) => c.m);
        if (!near.length) break;
        const c = food.length ? food.reduce((a, b) => (b.seq > a.seq ? b : a)) : S.rng.pick(near);
        path.push(c); seen.push(c);
      }
      return { at: Object.assign({}, tw.at), hungry: S.D.foe.enraged, cells: cellsOf(path) };
    },
    tick(S, tw) {
      const p = S.D.plan.twist;
      if (!p || !p.cells || !p.cells.length) return;
      S.twist('fire', { cells: p.cells });
      for (let i = 0; i < p.cells.length; i++) {
        const c = S.at(p.cells[i]);
        if (c.hole || (c.m && !S.destroy([c], 'nibbles').length)) return;      // something he can not get his teeth into
        sit(S, tw, c);
      }
    },
  });

  /* ================================================================ PERCY: where do you want his O?
     The last X your hand has made, tapped or left by the pen, is where he looks: his next O goes straight across, through the middle. If that is taken
     he thinks of something himself. Then he brings one of his own as well */
  const across = (S, c) => S.at({ r: S.D.size.rows - 1 - c.r, c: S.D.size.cols - 1 - c.c });
  add('percy', {
    start: eraser(1),
    extraOs: (S) => (S.D.foe.enraged ? 1 : 0),
    aim: () => ({ cells: [] }),
    tapped(S, tw, cell) { tw.last = pos(cell); },
    stroked(S, tw, cell) { tw.last = pos(cell); },
    wants: (S, tw) => (tw.last ? [across(S, tw.last)] : null),
    planned(S, tw) { const o = tw.last && pos(across(S, tw.last)); if (o && S.D.plan.places.some((p) => same(p, o))) S.D.plan.twist.cells = [Object.assign({}, tw.last), o]; },
  });

  /* ================================================================ MOE: how much do you prepare first?
     Asleep he writes nothing. What wakes him is noise: a quarter of his health, or lines that lie there loaded and tremble, each of them, turn after turn.
     Then he writes three. At half health the other eye opens, and finds the eraser */
  const noise = (S, tw) => (1 - S.D.foe.hp / S.D.foe.hpMax) * 4 + (tw.held || 0) / R.TUNING.solo.nap;
  add('moe', {
    worse: [0.75, 0.5],
    start: eraser(0),
    extraOs: (S) => (S.D.foe.enraged ? R.TUNING.solo.awake : 0) - S.D.foe.os,
    aim: (S, tw) => (S.D.foe.enraged ? { os: R.TUNING.solo.awake, cells: [] } : { noise: Math.min(1, noise(S, tw)), cells: [] }),
    planned(S) { S.D.plan.twist.cells = cellsOf(S.D.plan.places); },
    phase(S, tw, n) { if (n < 3) return; const cold = S.D.mem.distance; if (cold) cold.was = 3; else S.D.foe.eraser = 3; },      // you have a cold? Then he finds it tomorrow
    tick(S, tw) {
      if (S.D.foe.enraged) return;
      tw.held = (tw.held || 0) + S.loaded().length;
      if (noise(S, tw) >= 1) { S.twist('fire', { cells: [] }); S.rage(); }
    },
  });

  /* ================================================================ TIMMY is five */
  add('timmy', { worse: [] });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

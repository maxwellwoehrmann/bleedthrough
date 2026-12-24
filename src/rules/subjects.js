/* BLEEDTHROUGH — the sixteen subjects: one twist (whole notebook) and one special (boss only) each.
   What they say lives in voices.js.

   Twist hooks. tw is a small bag of state that lives in the duel (S.D.tw).
     start(S,tw)              page opens
     aim(S,tw)                returns plan.twist for this turn: everything that will move is in it
     avoid(S,tw,cell)         the foe will not pencil or fumble an O here
     extraOs(S,tw)            more O's this turn
     oKind(S,n)               kind of the foe's nth O of the page
     masks:true               one pencilled O is a bluff
     xKind(S,tw,cell)         kind an X gets for landing here
     tapped(S,tw,cell)        a tapped X landed; may move it, returns the square it ends on
     ink xpress(S,tw,...)     as for trinkets
     scored(S,tw,x)           after your hit
     resolved(S,tw,cells)     your turn has fully resolved, cells were cleared
     foeLine(S,tw,lines)      extra damage of the foe's lines
     tick(S,tw)               after the foe has played
     warp(S,tw,cell)          the pen comes to rest here: the square it comes out on, or nothing
     rubbed(S,tw,cell)        their eraser has been at an X of yours
     phase(S,tw,n)            a boss phase begins
   Special hooks. sp is plan.special: { id, in, cells, row?, col? }.
     aim(S)                   returns { cells, row?, col? } or null if there is nothing worth hitting yet
     extraOs(S,sp)            more O's on the turn it fires
     fire(S,sp)               returns true to stay up for another turn, 'fizzle' if it was countered
     marks:true               it is aimed at single squares, the one it wants most first. Rattle them on the turn it comes and that one gets away
     area:true                it takes a whole patch, so a ghost who hits anything of yours with it leaves no ink (Step.leave in duel.js)
     From half health on (foe.enraged, asked when it is aimed) every special gets worse in one way, and says so: worse, in words.js.
     What a twist and a special say is in words.js too, people: name, text, worse.
     ink(S,sp,events)         the squares a ghost's ink runs into when he misses; without it, the marked ones where he missed
   The boss you beat last does his special on other people's pages too (D.ghost), so every aim has to make sense with any twist,
   any size, and with gravity: there it only marks empty squares where a mark could come to rest. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const B = () => R.Board;
  const SUBJECTS = (R.SUBJECTS = {});

  const cellsOf = (list) => list.map((c) => ({ r: c.r, c: c.c }));
  if (R.VOICES && R.VOICES.principal && !R.VOICES.principal.recordPrincipal) R.VOICES.principal.recordPrincipal = ['Sign here. And here. And here.', 'Three signatures, please. Yours, or mine.', 'I have flagged three squares. An X is fine. Everybody signs with an X.'];
  const folk = (R.WORDS || {}).people || {}, put = (w) => (w ? R.WORDS.put(w.text, w.n) + (w.worse ? ' From half health on: ' + R.WORDS.put(w.worse, w.n) : '') : '');
  const add = (s) => {
    const w = folk[s.id] || {};
    s.say = (R.VOICES && R.VOICES[s.id]) || {}; s.twist.text = put(w.trick); s.special.text = put(w.special); SUBJECTS[s.id] = s;
  };
  const mad = (S, calm, worse) => (S.D.foe.enraged ? worse : calm);

  /* ---------- shared aiming ---------- */
  const xsByWorth = (S) => B().marks(S.D, 'X').filter((c) => !c.margin)
    .map((c) => ({ c, w: S.worth(c, 'X') + c.stain * 2 })).sort((a, b) => b.w - a.w).map((o) => o.c);
  const osByWorth = (S) => B().marks(S.D, 'O').map((c) => ({ c, w: S.worth(c, 'O') })).sort((a, b) => a.w - b.w).map((o) => o.c);
  const openSquares = (S) => B().inner(S.D).filter((c) => B().empty(c) && !S.avoided(c));
  /* does a mark on this empty square stay where it is? With gravity only at the bottom of what is free */
  const holds = (S, c) => !S.D.gravity || B().landing(S.D, c.c, 'X') === c;
  const pick = (S, list) => (list.length ? S.rng.pick(list) : null);
  const lineOfCells = (S, o) => (o.row !== undefined ? B().rowCells(S.D, o.row) : B().colCells(S.D, o.col));
  const anyLine = (S, need) => {
    const all = [];
    for (let row = 0; row < S.D.size.rows; row++) all.push({ row });
    for (let col = 0; col < S.D.size.cols; col++) all.push({ col });
    const good = need ? all.filter((o) => lineOfCells(S, o).some((c) => c.m)) : all;
    return Object.assign({}, S.rng.pick(good.length ? good : all));
  };
  /* does the pen come past this square on its way from edge to edge? */
  const passes = (ln, q) => {
    const a = ln.cells.find((c) => !c.margin) || ln.cells[0];
    return ln.dir === 'h' ? q.r === a.r : ln.dir === 'v' ? q.c === a.c : ln.dir === 'd' ? q.r - q.c === a.r - a.c : ln.dir === 'a' ? q.r + q.c === a.r + a.c : ln.cells.some((c) => c.r === q.r && c.c === q.c);
  };
  const waiting = (S) => (R.TUNING.hold ? S.loaded() : []);
  const touches = (ln, o) => o && ln.cells.some((c) => (o.row !== undefined ? c.r === o.row : c.c === o.col));

  /* ================================================================ HISTORY */
  /* asks: Which one X stops two of theirs? Well: one square, and the eraser drops as well.
     the boss asks: Where in the row do you stand, or do you let them ride in and run them over afterwards? */
  add({
    id: 'history', title: 'History', student: 'Norm', boss: 'Napoleon', bossTitle: 'NAPOLEON, EMPEROR OF THE BOARD', signature: 'bicorneHat',
    twist: {
      name: 'Cavalry',
      oKind: (S, n) => (n % 3 === 0 ? 'cavalry' : null),
      aim: () => ({}),
    },
    special: {
      name: 'Grande Charge', cadence: 4, marks: true,
      aim(S) {
        let best = null, most = 0;
        for (let row = 0; row < S.D.size.rows; row++) {
          const open = B().rowCells(S.D, row).filter((c) => B().empty(c) && holds(S, c));
          const n = mad(S, 3, S.D.size.cols);
          for (let i = 0; i < Math.max(1, open.length - n + 1); i++) {
            const cells = open.slice(i, i + n);
            if (cells.length < 2) continue;
            const w = cells.reduce((sum, c) => sum + 3 + S.worth(c, 'O') * 0.2, 0) + S.rng();
            if (w > most) { most = w; best = { row, cells: cellsOf(cells) }; }
          }
        }
        return best;
      },
      fire(S, sp) {
        const open = sp.cells.map((p) => S.at(p)).filter((c) => S.oFree(c));
        open.forEach((c) => S.addO(c, 'cavalry', 'history'));
        return open.length ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ MYTH */
  const hop = (S, kind, choose) => {
    const taken = new Set(), moves = [];
    B().marks(S.D, 'O').filter((c) => c.kind === kind).forEach((c) => {
      const open = choose.near(c).filter((n) => S.oFree(n) && !taken.has(n));
      const to = choose.best(c, open);
      if (to) { taken.add(to); moves.push({ id: c.id, from: B().pos(c), to: B().pos(to) }); }
    });
    return { moves, cells: moves.map((m) => m.to) };
  };
  const runMoves = (S, src) => {
    const plan = S.D.plan.twist;
    if (!plan || !plan.moves) return;
    const list = [], used = new Set();
    plan.moves.forEach((mv) => {
      const from = S.D.cells.find((c) => c.id === mv.id && c.m === 'O'), to = S.at(mv.to);
      if (from && from.r === mv.from.r && from.c === mv.from.c && S.oFree(to) && !used.has(to)) { used.add(to); list.push({ from, to }); }
    });
    if (list.length) { S.twist('fire', { cells: list.map((m) => B().pos(m.to)) }); S.move(list, src); }
  };
  /* asks: Do you take the square at the end of the arrow, or your own? Well.
     the boss asks: Strike now with a small line, or rattle her and keep the best one? */
  add({
    id: 'myth', title: 'Greek Mythology', student: 'Zoe', boss: 'Zeus', bossTitle: 'ZEUS, GOD OF POP QUIZZES', signature: 'stolenThunder',
    twist: {
      name: 'Winged Sandals',
      oKind: (S, n) => (n % 3 === 0 ? 'sandal' : null),
      aim: (S) => hop(S, 'sandal', {
        near: (c) => B().near(S.D, c),
        best(c, open) {
          const keep = c.m; c.m = null;
          let to = null, w = S.worth(c, 'O') + 0.5;
          open.forEach((n) => { const v = S.worth(n, 'O'); if (v > w) { w = v; to = n; } });
          c.m = keep;
          return to;
        },
      }),
      avoid: (S, tw, cell) => S.inPlan(cell),
      tick(S) { runMoves(S, 'myth'); },
    },
    special: {
      name: 'Thunderbolt', cadence: 4, marks: true,
      aim(S) { const xs = xsByWorth(S).slice(0, mad(S, 2, 3)); return xs.length ? { cells: cellsOf(xs) } : null; },
      fire(S, sp) {
        const hit = sp.cells.map((p) => S.at(p)).filter((c) => c.m === 'X');
        const gone = S.destroy(hit, 'myth');
        S.stain(gone, -9);
        return gone.length ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ BIOLOGY */
  /* asks: Hold until the mice sit under the pen? (It used to ask nothing: they ran anywhere.)
     the boss asks: Which squares do you take first, and is there a line that runs over the rest? */
  add({
    id: 'biology', title: 'Biology', student: 'Bea', boss: 'Mother Nature', bossTitle: 'MOTHER NATURE, PTA PRESIDENT', signature: 'beanstalk',
    twist: {
      name: 'Mice',
      oKind: (S, n) => (n % 2 === 0 ? 'mouse' : null),
      /* what is loaded smells: they run to where the pen is going to come past, and there they sit. Otherwise anywhere */
      aim(S) {
        const lines = waiting(S), smells = (c) => lines.some((ln) => passes(ln, c));
        return hop(S, 'mouse', {
          near: (c) => B().near(S.D, c, false),
          best(c, open) {
            if (!lines.length) return pick(S, open);
            if (smells(c)) return null;
            const far = (q) => Math.min(...lines.flatMap((ln) => ln.cells.map((x) => Math.abs(x.r - q.r) + Math.abs(x.c - q.c))));
            return pick(S, open.filter(smells)) || open.filter((q) => far(q) < far(c))[0] || pick(S, open);
          },
        });
      },
      avoid: (S, tw, cell) => S.inPlan(cell),
      tick(S) { runMoves(S, 'biology'); },
    },
    special: {
      name: 'Stampede', cadence: 4, marks: true,
      aim(S) {
        const cells = [];
        for (let i = 0; i < mad(S, 3, 4); i++) {
          const open = openSquares(S).filter((c) => !cells.includes(c) && holds(S, c));
          if (!open.length) break;
          cells.push(open.map((c) => ({ c, w: S.worth(c, 'O') + S.rng() * 8 })).sort((a, b) => b.w - a.w)[0].c);
        }
        return cells.length ? { cells: cellsOf(cells) } : null;
      },
      fire(S, sp) {
        const open = sp.cells.map((p) => S.at(p)).filter((c) => S.oFree(c));
        open.forEach((c) => S.addO(c, 'mouse', 'biology'));
        return open.length ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ PHYSICS */
  /* asks: What falls into place when this one goes? Well: the only room in which the blow is not the end of it.
     the boss asks: What do you put on top of the column: something you can spare? */
  add({
    id: 'physics', title: 'Physics', student: 'Newt', boss: 'Newton', bossTitle: 'SIR ISAAC NEWTON, LAW ENFORCEMENT', signature: 'newtonsApple',
    twist: {
      name: 'Gravity',
      gravity: true, aim: () => ({}),
    },
    special: {
      name: 'Falling Apple', cadence: 4, area: true,
      aim(S) {
        let col = -1, most = 0;
        for (let c = 0; c < S.D.size.cols; c++) {
          const top = B().colCells(S.D, c).find((x) => x.m);
          if (!top || top.m !== 'X') continue;
          const w = S.worth(top, 'X') + 1 + S.rng();
          if (w > most) { most = w; col = c; }
        }
        return col < 0 ? null : { col, heavy: S.D.foe.enraged, cells: cellsOf(B().colCells(S.D, col).filter((c) => !c.hole)) };
      },
      fire(S, sp) {
        const column = B().colCells(S.D, sp.col), top = column.find((c) => c.m);
        if (top) {
          const under = sp.heavy && column.slice(column.indexOf(top) + 1).find((c) => c.m);
          if (!S.destroy([top], 'physics').length) return 'fizzle';
          if (under && S.destroy([under], 'physics').length) { S.addO(under, 'apple', 'physics'); return false; }
          S.addO(top, 'apple', 'physics');
          return false;
        }
        const floor = B().landing(S.D, sp.col, 'O');
        if (floor && S.oFree(floor)) S.addO(floor, 'apple', 'physics');
        return false;
      },
    },
  });

  /* ================================================================ CHEMISTRY */
  /* asks: Double now, or two layers for tomorrow? (It used to be: now, or nothing.)
     the boss asks: Is the ink that stays worth more than the hit you have? */
  add({
    id: 'chemistry', title: 'Chemistry', student: 'Molly', boss: 'Dr. Meltdown', bossTitle: 'DR. MELTDOWN, BANNED IN NINE COUNTIES', signature: 'flask',
    twist: {
      name: 'Volatile Square',
      aim(S) { const c = pick(S, openSquares(S)); return { cells: c ? [B().pos(c)] : [] }; },
      avoid: (S, tw, cell) => S.inPlan(cell),
      xKind: (S, tw, cell) => (S.inPlan(cell) && !tw.calm ? 'volatile' : null),
      ink: (S, tw, cell) => (cell.kind === 'volatile' ? R.TUNING.ink + R.TUNING.stainInk * cell.stain : 0),
      tick(S, tw) {
        const gone = B().marks(S.D, 'X').filter((c) => c.kind === 'volatile' && !c.used && !R.solid(c));
        if (gone.length) { S.twist('fire', { cells: cellsOf(gone) }); tw.calm = true; S.soak(S.destroy(gone, 'chemistry'), 2, 'chemistry'); tw.calm = false; }      // it does not vanish, it soaks in. What comes back up is a plain X
      },
    },
    special: {
      name: 'Acid Bath', cadence: 4, area: true,
      aim(S) {
        let best = null, most = -1;
        for (let r = 0; r < S.D.size.rows - 1; r++) for (let c = 0; c < S.D.size.cols - 1; c++) {
          const cells = [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]].map(([y, x]) => B().at(S.D, y, x));
          const w = cells.reduce((sum, q) => sum + (q.m === 'X' ? 5 + S.worth(q, 'X') : q.m === 'O' ? -4 : 0), 0) + S.rng();
          if (w > most) { most = w; best = { cells: cellsOf(cells) }; }
        }
        return most > 4 ? Object.assign(best, { turns: mad(S, 1, 2) }) : null;
      },
      fire(S, sp) {
        const cells = sp.cells.map((p) => S.at(p)).filter((c) => !c.hole);
        const xs = cells.filter((c) => c.m === 'X');
        const gone = S.destroy(cells.filter((c) => c.m), 'chemistry');
        S.soak(xs.filter((c) => gone.includes(c)), 1, 'chemistry');
        S.block(cells.filter((c) => !c.m), 'acid', sp.turns || 1);
        return false;
      },
    },
  });

  /* ================================================================ MATH */
  /* asks: Hold until the ×2 gets to your line? (It used to jump about, and could only be taken or left.)
     the boss asks: Cash the row in, or have built somewhere else? */
  add({
    id: 'math', title: 'Math', student: 'Cal', boss: 'Count Calculus', bossTitle: 'COUNT CALCULUS, LORD OF THE REMAINDER', signature: 'infinitySign',
    twist: {
      name: 'Order of Operations',
      /* down the rows, then across the columns, one a turn, and half is always one behind: whoever can read knows where it will be tomorrow */
      aim(S, tw) {
        const { rows, cols } = S.D.size, n = rows + cols, at = (i) => (i < rows ? { row: i } : { col: i - rows });
        if (tw.off === undefined) tw.off = S.rng.int(n);
        const i = (tw.off + S.D.turn) % n;
        return { x2: at(i), half: at((i + n - 1) % n) };
      },
      xpress(S, tw, x) {
        const p = S.D.plan.twist;
        if (!p || !p.x2) return 1;
        return (x.lines.some((ln) => touches(ln, p.x2)) ? 2 : 1) * (x.lines.some((ln) => touches(ln, p.half)) ? 0.5 : 1);
      },
    },
    special: {
      name: 'Carry the Zero', cadence: 4, area: true,
      aim(S) {
        let row = -1, most = 0;
        for (let r = 0; r < S.D.size.rows; r++) {
          const w = B().rowCells(S.D, r).reduce((sum, c) => sum + c.stain + (c.m === 'X' ? 4 : 0), 0);
          if (w > 3 && w + S.rng() > most) { most = w; row = r; }
        }
        return row < 0 ? null : { row, all: S.D.foe.enraged, cells: cellsOf(B().rowCells(S.D, row).filter((c) => !c.hole)) };
      },
      fire(S, sp) {
        const cells = B().rowCells(S.D, sp.row).filter((c) => !c.hole);
        S.destroy(cells.filter((c) => c.m), 'math');
        S.stain(cells, (c) => (sp.all ? -c.stain : -Math.ceil(c.stain / 2)));        // half, rounded down: a page you have worked on is still worth something
        return false;
      },
    },
  });

  /* ================================================================ ART */
  const newFrame = (S, tw) => {
    const all = B().inner(S.D).filter((c) => !c.hole && !(tw.frame && tw.frame.r === c.r && tw.frame.c === c.c));
    const c = S.rng.pick(all);
    tw.frame = { r: c.r, c: c.c };
  };
  const framed = (tw, lines) => tw.frame && lines.some((ln) => ln.cells.some((c) => c.r === tw.frame.r && c.c === tw.frame.c));
  /* yours need not lie in it, only the way the pen goes */
  const hung = (tw, lines) => tw.frame && lines.some((ln) => passes(ln, tw.frame));
  /* asks: Which line takes the pen past the frame? (It used to want a line lying in it.)
     the boss asks: Use them, or keep a line in that row and run over the paint? */
  add({
    id: 'art', title: 'Art', student: 'Dot', boss: 'Mona Leer', bossTitle: 'MONA LEER, NOT FOR SALE', signature: 'mastersBrush',
    twist: {
      name: 'Golden Frame',
      start(S, tw) { newFrame(S, tw); },
      aim(S, tw) { if (!tw.frame || S.at(tw.frame).hole) newFrame(S, tw); return { cells: [Object.assign({}, tw.frame)] }; },      // nobody hangs a picture on a hole
      xpress: (S, tw, x) => (hung(tw, x.lines) ? 2 : 1),
      scored(S, tw, x) { if (hung(tw, x.lines)) { newFrame(S, tw); S.twist('move', { cells: [Object.assign({}, tw.frame)] }); } },
      foeLine(S, tw, lines) {
        if (!framed(tw, lines)) return 0;
        newFrame(S, tw); S.twist('move', { cells: [Object.assign({}, tw.frame)] });
        return 1;
      },
    },
    special: {
      name: 'Paint Over', cadence: 4, marks: true,
      aim(S) { const xs = xsByWorth(S).filter((c) => !R.solid(c)).slice(0, mad(S, 2, 3)); return xs.length ? { cells: cellsOf(xs) } : null; },
      fire(S, sp) {
        const xs = S.flip(sp.cells.map((p) => S.at(p)).filter((c) => c.m === 'X'), 'O', 'art', 'paint');
        return xs.length ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ MUSIC */
  /* asks: Hold it until four? Well: made for this game.
     the boss asks: How much room do you make, and is the line gone before the loud part? */
  add({
    id: 'music', title: 'Music', student: 'Viola', boss: 'The Maestro', bossTitle: 'THE MAESTRO, FIRST CHAIR OF EVERYTHING', signature: 'metronome',
    twist: {
      name: '4/4 Time',
      aim(S) { const beat = ((S.D.turn - 1) % 4) + 1; return { beat, downbeat: beat === 4 }; },
      extraOs: (S) => (S.D.turn % 4 === 0 ? 1 : 0),
      xpress: (S) => (S.D.turn % 4 === 0 ? 2 : 1),
    },
    special: {
      name: 'Crescendo', cadence: 7, ink: (S) => S.D.plan.places.map((p) => S.at(p)).filter((c) => c.m === 'X' || S.cleared.has(c)),
      aim: (S) => ({ cells: [], level: 1, encore: S.D.foe.enraged }),
      extraOs: (S, sp) => sp.level,
      fire(S, sp) { if (sp.level >= 3) { if (!sp.encore) return false; sp.encore = false; return true; } sp.level++; return true; },
    },
  });

  /* ================================================================ GYM */
  /* asks: Strike before the ball, or put something in its way? (It used to pick any row.)
     the boss asks: Is the pencilled square worth your X this turn? */
  add({
    id: 'gym', title: 'Gym', student: 'Dash', boss: 'Coach Carnage', bossTitle: 'COACH CARNAGE, UNDEFEATED AT DODGEBALL', signature: 'dodgeball',
    twist: {
      name: 'Dodgeball',
      aim(S) {
        const left = (3 - (S.D.turn % 3)) % 3;
        if (left) return { in: left };
        /* at what you are holding, if there is anything in the open: from where the first thing it meets is a square of a loaded line */
        const held = new Set(waiting(S).flatMap((ln) => ln.cells)), shots = [];
        for (let k = 0; held.size && k < S.D.size.rows + S.D.size.cols; k++) {
          const q = k < S.D.size.rows ? { row: k } : { col: k - S.D.size.rows }, on = lineOfCells(S, q).filter((c) => c.m);
          if (held.has(on[0])) shots.push(Object.assign({ dir: 1 }, q));
          if (held.has(on[on.length - 1])) shots.push(Object.assign({ dir: -1 }, q));
        }
        const o = pick(S, shots) || Object.assign({ dir: S.rng() < 0.5 ? 1 : -1 }, anyLine(S, true));
        return Object.assign({ in: 0, cells: cellsOf(lineOfCells(S, o)) }, o);
      },
      tick(S) {
        const p = S.D.plan.twist;
        if (!p || p.in !== 0) return;
        const cells = lineOfCells(S, p);
        if (p.dir < 0) cells.reverse();
        const hit = cells.find((c) => c.m);
        S.twist('fire', { row: p.row, col: p.col, dir: p.dir, cells: hit ? [B().pos(hit)] : [] });
        if (hit) S.destroy([hit], 'gym');
      },
    },
    special: {
      name: 'Wind Sprints', cadence: 4,
      aim: (S) => ({ cells: [], bell: mad(S, 2, 3) }),
      extraOs: (S) => S.D.foe.os,
      fire(S, sp) {
        if (S.rattles) return 'fizzle';
        S.bell(-(sp.bell || 2));
        return false;
      },
    },
  });

  /* ================================================================ LUNCH */
  /* asks: Sit in the slop, or let the square season under it? (It used to be a square less, and that was all.)
     the boss asks: Strike, or stand where there is nothing for her to eat? */
  add({
    id: 'lunch', title: 'Lunch', student: 'Patty', boss: 'The Lunch Lady', bossTitle: 'THE LUNCH LADY, KEEPER OF THE LADLE', signature: 'mysteryMeat',
    twist: {
      name: 'Slop',
      aim(S) {
        const left = (3 - (S.D.turn % 3)) % 3;
        if (left) return { in: left };
        const c = pick(S, openSquares(S));
        return { in: 0, cells: c ? [B().pos(c)] : [] };
      },
      avoid: (S, tw, cell) => S.inPlan(cell),
      tick(S) {
        const p = S.D.plan.twist;
        if (!p || p.in !== 0 || !p.cells.length) return;
        const cell = S.at(p.cells[0]);
        S.twist('fire', { cells: p.cells });
        if (!B().empty(cell)) return;
        S.soak([cell], 1, 'lunch');                                          // gravy. A shiny square comes up through it
        if (B().empty(cell)) S.block([cell], 'slop', 2);
      },
      rubbed(S, tw, cell) { if (B().empty(cell)) S.block([cell], 'slop', 1); },      // hers is a spoon
    },
    special: {
      name: 'Mystery Meatloaf', cadence: 4, marks: true, area: true,
      aim(S) {
        const xs = xsByWorth(S).slice(0, mad(S, 2, 3));
        const rest = B().inner(S.D).filter((c) => !c.hole && !xs.includes(c) && c.m !== 'O' && !c.blocked)
          .map((c) => ({ c, w: S.worth(c, 'X') + c.stain * 2 + S.rng() * 3 })).sort((a, b) => b.w - a.w).map((o) => o.c);
        const cells = xs.concat(rest).slice(0, mad(S, 3, 4));
        return cells.length ? { cells: cellsOf(cells) } : null;
      },
      fire(S, sp) {
        const cells = sp.cells.map((p) => S.at(p)).filter((c) => !c.hole);
        const eaten = cells.filter((c) => c.m === 'X' && !R.solid(c)).length;
        S.destroy(cells.filter((c) => c.m), 'lunch');
        S.block(cells.filter((c) => !c.m), 'slop', 2);
        if (eaten) S.heal(0.04 * eaten);
        return false;
      },
    },
  });

  /* ================================================================ GEOGRAPHY */
  /* asks: Does the slide make your line or break it? Well.
     the boss asks: Where will the rows have to be, or do you strike before? */
  add({
    id: 'geography', title: 'Geography', student: 'Rhodes', boss: 'Atlas', bossTitle: 'ATLAS, HOLDING ALL OF THIS FOR YOU', signature: 'pangaea',
    twist: {
      name: 'Continental Drift',
      aim(S) { return Object.assign({ dir: S.rng() < 0.5 ? 1 : -1 }, anyLine(S, true)); },
      tick(S) {
        const p = S.D.plan.twist;
        if (!p || !p.dir) return;
        S.twist('fire', { row: p.row, col: p.col, dir: p.dir });
        S.slide(p, 'geography');
      },
    },
    special: {
      name: 'Tectonics', cadence: 4, ink: (S, sp, ev) => (ev.some((e) => e.t === 'move' && e.moves.some((m) => m.to && S.at(m.to).m === 'X')) ? [] : B().G(S.D).centre.map((i) => S.D.cells[i])),
      aim(S) { return { cells: [], far: mad(S, 1, 2), dirs: Array.from({ length: S.D.size.rows }, (_, r) => (r % 2 ? 1 : -1)) }; },
      fire(S, sp) {
        const list = [];
        for (let r = 0; r < S.D.size.rows; r++) {
          const live = B().rowCells(S.D, r).filter((c) => !c.hole), n = live.length, d = (r % 2 ? 1 : -1) * (sp.far || 1);
          live.forEach((c, i) => { if (c.m) list.push({ from: c, to: live[(i + d + 2 * n) % n] }); });
        }
        if (list.length) S.move(list, 'geography');
        return false;
      },
    },
  });

  /* ================================================================ ASTRONOMY */
  /* asks: Will it still be a line when it has gone round the corner? Well.
     the boss asks: Strike, or lay it out so that it is pulled together? */
  add({
    id: 'astronomy', title: 'Astronomy', student: 'Luna', boss: 'The Event Horizon', bossTitle: 'THE EVENT HORIZON, NO TARDIES, NO EXITS', signature: 'pocketVoid',
    twist: {
      name: 'Orbit',
      aim: (S) => ({ in: S.D.turn % 2, dir: 1, cells: S.D.turn % 2 ? [] : cellsOf(B().G(S.D).ring.map((i) => S.D.cells[i])) }),
      tick(S) {
        if (S.D.turn % 2) return;
        S.twist('fire', { dir: 1 });
        S.rotate(B().G(S.D).ring.map((i) => S.D.cells[i]), 1, 'astronomy');
      },
    },
    special: {
      name: 'Black Hole', cadence: 4, area: true, ink: (S, sp) => B().near(S.D, S.at(sp.cells[0]), false),
      aim(S) { const c = S.D.cells[B().G(S.D).centre[0]]; return c.hole ? null : { cells: [B().pos(c)], twice: S.D.foe.enraged }; },
      fire(S, sp) {
        const mid = S.at(sp.cells[0]);
        if (mid.m) S.destroy([mid], 'astronomy');
        for (let i = 0; i < (sp.twice ? 2 : 1); i++) {
          S.pull('astronomy', null, mid);
          if (mid.m) S.destroy([mid], 'astronomy');
        }
        if (!mid.m && !mid.hole) S.hole([mid], 'astronomy', 2);              // a Fork may have been there first
        return false;
      },
    },
  });

  /* ================================================================ LITERATURE */
  /* asks: What do you want shut, for both of you? (It used to be shut for you alone: a fine for scoring.)
     the boss asks: Strike with it, or rattle him and keep the best? */
  add({
    id: 'literature', title: 'Literature', student: 'Paige', boss: 'The Raven', bossTitle: 'THE RAVEN, UNRELIABLE NARRATOR', signature: 'ravenQuill',
    twist: {
      name: 'Nevermore',
      aim: (S) => ({ cells: cellsOf(S.D.cells.filter((c) => c.blockKind === 'sealed')) }),
      avoid: (S, tw, cell) => cell.blockKind === 'sealed',                    // shut is shut, for them as well
      resolved(S, tw, cells) {
        const open = cells.filter((c) => B().empty(c));
        if (open.length) { S.twist('fire', { cells: cellsOf(open) }); S.block(open, 'sealed', 1); }
      },
    },
    special: {
      name: 'Murder of Crows', cadence: 4, marks: true,
      aim(S) {
        const cells = xsByWorth(S).slice(0, mad(S, 2, 3));
        osByWorth(S).slice(0, mad(S, 3, 4) - cells.length).forEach((c) => cells.push(c));
        return cells.some((c) => c.m === 'X') ? { cells: cellsOf(cells) } : null;
      },
      fire(S, sp) {
        const gone = S.destroy(sp.cells.map((p) => S.at(p)).filter((c) => c.m), 'literature');
        return gone.length ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ DRAMA */
  /* asks: Which one is she lying about? (Now it can be found out: take a true one and she drops the eraser.)
     the boss asks: Use yours, or let her O finish your line? */
  add({
    id: 'drama', title: 'Drama', student: 'Thea', boss: 'The Phantom', bossTitle: 'THE PHANTOM, STAR OF EVERY ROLE', signature: 'twoFaces',
    twist: {
      name: 'Masks',
      masks: true, aim: () => ({}),
      start(S) { if (S.D.foe.eraser === undefined) S.D.foe.eraser = 4; },      // one eraser too many as well
    },
    special: {
      name: 'Role Reversal', cadence: 4, marks: true,
      aim(S) {
        const xs = xsByWorth(S).filter((c) => !R.solid(c)).slice(0, mad(S, 2, 3));
        if (!xs.length) return null;
        const cells = xs.concat(osByWorth(S).slice(0, 1));
        const open = openSquares(S).map((c) => ({ c, w: S.worth(c, 'X') })).sort((a, b) => b.w - a.w).map((o) => o.c);
        while (cells.length < mad(S, 3, 4) && open.length) cells.push(open.shift());
        return { cells: cellsOf(cells) };
      },
      fire(S, sp) {
        const cells = sp.cells.map((p) => S.at(p)), xs = cells.filter((c) => c.m === 'X'), os = cells.filter((c) => c.m === 'O');
        const n = S.flip(xs, 'O', 'drama').length + S.flip(os, 'X', 'drama').length;
        return n ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ COMPUTERS */
  /* asks: Do you send the pen through, and where does it go on from there? (It used to concern the X only.)
     the boss asks: Strike with them, or rattle it and keep the last one? */
  add({
    id: 'computers', title: 'Computers', student: 'Chip', boss: 'Blue Screen', bossTitle: 'BLUE SCREEN, ERROR 0x0000000X', signature: 'ctrlV',
    twist: {
      name: 'Bug',
      aim(S) {
        /* where the pen would come to rest, if anything is loaded: it goes in there as well, and out at the other one */
        const open = S.rng.shuffle(openSquares(S)), rest = waiting(S).length ? S.pulls(null, null).map((p) => p.to) : [];
        const a = open.find((c) => rest.includes(c)) || open[0], b = open.find((c) => c !== a);
        return !b ? { cells: [] } : { cells: [B().pos(a)], to: B().pos(b) };
      },
      warp(S, tw, cell) {
        const p = S.D.plan.twist, to = p && p.to && S.inPlan(cell) && S.at(p.to);
        if (!to || !B().empty(cell) || !B().empty(to)) return null;
        S.twist('fire', { cells: [B().pos(cell), B().pos(to)] });
        return to;
      },
      avoid(S, tw, cell) { const p = S.D.plan.twist; return S.inPlan(cell) || !!(p && p.to && p.to.r === cell.r && p.to.c === cell.c); },
      tapped(S, tw, cell) {
        const p = S.D.plan.twist;
        if (!p || !p.to || !S.inPlan(cell)) return cell;
        const to = S.at(p.to);
        if (!B().empty(to)) return cell;
        S.twist('fire', { cells: [B().pos(cell), p.to] });
        S.move([{ from: cell, to }], 'computers');
        return to;
      },
    },
    special: {
      name: 'CTRL+Z', cadence: 4, marks: true,
      aim(S) {
        const xs = B().marks(S.D, 'X').filter((c) => !c.margin).sort((a, b) => b.seq - a.seq).slice(0, 2);
        if (!xs.length) return null;
        const out = { cells: cellsOf(xs) };
        if (S.D.foe.enraged) out.popups = cellsOf(S.rng.shuffle(openSquares(S)).slice(0, 2));
        return out;
      },
      fire(S, sp) {
        const gone = S.destroy(sp.cells.map((p) => S.at(p)).filter((c) => c.m === 'X'), 'computers');
        const pop = (sp.popups || []).map((p) => S.at(p)).filter((c) => B().empty(c));
        if (pop.length) S.block(pop, 'popup', 2);
        return gone.length || pop.length ? false : 'fizzle';
      },
    },
  });

  /* ================================================================ PRINCIPAL */
  /* What fits in the drawer: never a stack of copies, unless there is nothing else on the shelf. He wants the one that did the
     most for you (did = {trinket: damage}, see Step.credit) and takes anything at all if nothing has done anything yet. */
  const fits = (run, not) => { const all = R.owned(run).filter((id) => id !== not), one = all.filter((id) => R.copies(run, id) === 1); return one.length ? one : all; };
  const star = (run, did, not) => fits(run, not).filter((id) => did && did[id] > 0).sort((a, b) => did[b] - did[a])[0] || null;
  /* for the last visit to Eddie: what the principal has been asking about */
  R.wanted = (run) => star(run, run.did, null);
  const record = (run) => ['principal'].concat((run.beaten.length ? run.beaten : ['history', 'myth', 'biology', 'art']).filter((id) => id !== 'principal'));
  /* what he reaches for next: his own stamp first, then the record, then again from the top */
  R.nextTrick = (run) => { const D = run.duel, list = record(run); return D.plan.special ? D.plan.special.id : list[((D.tw && D.tw.page) || 0) % list.length]; };
  /* his own: three squares with a little flag on them. Sign them yourself, or he will */
  const flags = {
    aim(S) {
      const cells = [];
      for (let i = 0; i < mad(S, 3, 4); i++) {
        const open = openSquares(S).filter((c) => !cells.includes(c) && S.oFree(c) && holds(S, c));
        if (!open.length) break;
        cells.push(open.map((c) => ({ c, w: S.worth(c, 'O') + S.rng() * 8 })).sort((a, b) => b.w - a.w)[0].c);
      }
      return cells.length ? { cells: cellsOf(cells) } : null;
    },
    fire(S, sp) {
      const open = sp.cells.map((p) => S.at(p)).filter((c) => S.oFree(c));
      open.forEach((c) => S.addO(c, null, 'principal'));
      return open.length ? false : 'fizzle';
    },
  };
  const hand = (id) => (id === 'principal' ? flags : SUBJECTS[id].special);
  /* asks: Can you do it without the best thing you own? Well: once a phase, and he says what is next.
     the boss asks: Which of the flags is worth your X? And after that, everything you have learned today. */
  add({
    id: 'principal', title: "The Principal's Office", student: 'Principal Payne', boss: 'Principal Payne', bossTitle: 'PRINCIPAL PAYNE, YOUR PERMANENT RECORD', signature: 'skeletonKey',
    twist: {
      name: 'Confiscated',
      /* he opens with something small, to show you the drawer, and with a look at the best thing on your shelf */
      start(S, tw) {
        const best = R.wanted(S.run), small = fits(S.run, best);
        tw.taken = pick(S, small); tw.next = best || pick(S, fits(S.run, tw.taken));
        if (tw.taken) S.confiscate(tw.taken);
        S.D.did = {};
      },
      phase(S, tw) {
        if (tw.taken) S.giveBack(tw.taken);
        tw.taken = tw.next && R.count(S.run, tw.next) ? tw.next : null;
        if (tw.taken) S.confiscate(tw.taken);
        tw.next = star(S.run, S.D.did, tw.taken) || pick(S, fits(S.run, tw.taken));
        S.D.did = {};
      },
      aim(S, tw) {
        const out = { trinket: tw.taken, next: tw.next };
        if (S.D.foe.phase < 3) return out;
        tw.rip = tw.rip === undefined ? 2 : tw.rip - 1;
        out.in = tw.rip;
        if (tw.rip <= 0) {
          const corners = B().G(S.D).corners.map((i) => S.D.cells[i]).filter((c) => !c.hole);
          if (corners.length) out.cells = [B().pos(S.rng.pick(corners))];
          tw.rip = 3;
          out.in = 0;
        }
        return out;
      },
      tick(S) {
        const p = S.D.plan.twist;
        if (!p || p.in !== 0 || !p.cells) return;
        const cell = S.at(p.cells[0]);
        if (cell.hole) return;
        S.twist('fire', { cells: p.cells });
        if (cell.m && !S.destroy([cell], 'principal').length) return;      // something that cannot be destroyed holds the corner down
        S.hole([cell], 'principal', 0);
      },
    },
    special: {
      name: 'Permanent Record', cadence: 4, marks: true,
      aim(S) {
        if (S.D.foe.subject !== 'principal') return flags.aim(S);        // in Summer School he looks in on others, and brings only his stamp
        const list = record(S.run), tw = S.D.tw;
        for (let i = 0; i < list.length; i++) {
          const id = list[(tw.page || 0) % list.length];
          tw.page = (tw.page || 0) + 1;
          const got = hand(id).aim(S);
          if (got) return Object.assign(got, { id });
        }
        return null;
      },
      extraOs: (S, sp) => { const o = hand(sp.id); return o.extraOs ? o.extraOs(S, sp) : 0; },
      fire: (S, sp) => hand(sp.id).fire(S, sp),
    },
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

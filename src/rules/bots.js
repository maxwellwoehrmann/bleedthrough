/* BLEEDTHROUGH — people who play by themselves. For tools/sim.js, tools/tension.js, tools/play.mjs and the tests; the game itself never asks them.

   R.bots.thoughtful  the careful one: this turn, their turn, the next turn; and on the map every way to the boss, with a book of what things are worth
   R.bots.greedy      the biggest number now, the rarest thing on the desk, every Detention
   R.bots.chaotic     a pencil taped to a cat
   R.bots.brawler     careful in the fights, dice in between        R.bots.planner   the other way round: together they show what decides a day
   Each looks at a run and returns the next action, without changing anything, or null when the day is over:
     { type:'place', r, c }  { type:'gadget', id, target }  { type:'pocket', id, target }  { type:'start' }  { type:'excuse' }  { type:'finish' }
     { type:'paper' }                                           a whole fight by the book, only with R.bots.paper (see onPaper)
     { type:'strike', path }  { type:'hold' }                   path: the way the pen goes, ids of R.stroke
     { type:'walk', id }  { type:'take', id, out }  { type:'pass' }  { type:'stick', r, c }  { type:'sell', id }  { type:'tape', a, b }
     { type:'stall', op:'buy', slot, out }  { type:'stall', op:'upgrade', id }  { type:'stall', op:'shake' | 'leave' }
     { type:'study', op:'rest' | 'leave' }  { type:'study', op:'learn', trinket | move }  { type:'event', i, extra }  { type:'event', op:'leave' }
   R.bots.apply(run, action)  does it and returns the events.

   R.bots.choice(run)  what there is to decide right now, or null: { of, p, options: [{ kind, id, act }] }. For whoever wants to know how close
                       the options are (tools/tension.js), and the list the bots choose from themselves.
   R.bots.style        null, or the styles the careful one goes for all day: ['strike'], ['double', 'long']
   R.bots.whim         0..1: how often it does something else for once, so that tools/sim.js --teach has something to learn from
   R.bots.BOOK         what things are worth. Learned, not guessed: after a change to knickknacks, moves, people or numbers run
                       bun tools/sim.js --teach, which plays a few thousand fights and writes the block at the end of this file again.       */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const U = BT.util;
  const dice = U.rng(1);
  const top = (list, f) => { let best = list.length ? list[0] : null, most = -Infinity; for (let i = 0; i < list.length; i++) { const w = f(list[i]); if (w > most) { most = w; best = list[i]; } } return best; };
  const most = (list, n) => (list.length > n ? list.sort((a, b) => b.w - a.w).slice(0, n) : list);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  /* ====================================================================================================== THE FIGHT
     Everything the careful one knows about a fight: play the turn on a copy, their half as well, and look at the page that is left. */

  /* Imagine a turn. The foe's bluff is not peeked at: masks are dealt again. */
  function dream(run, seed, shelf) {
    dice.state = seed;
    const I = copy(run, dice, shelf), pl = I.D.plan.places;
    if (pl.some((p) => p.fake)) { const f = dice.int(pl.length); I.D.plan.places = pl.map((p, i) => ({ r: p.r, c: p.c, kind: p.kind, fake: i === f })); }
    return I;
  }
  /* What a plain line, a double line and a line that bleeds through would hit for on this page, with everything on the shelf. rate: how much more than the bare ink and press of
     a line that is · times: how much of it is multiplied · extra: press on top by the kind of line, straight or diagonal, short or from edge to edge
     rest: what a tenth more strength is worth for the rest of the day, ten times that, in points · sweet: a candy, in points · slow: something here gets better by waiting
     pen: where the pen goes makes a difference */
  function yardstick(run) {
    const S = R.imagine(run, 'preview'), D = S.D, K = R.TUNING, every = R.bleedEvery ? R.bleedEvery(run) : K.bleedEvery, mid = Math.floor(D.size.rows / 2), c = Math.floor(D.size.cols / 2), H = S.shelf.hooks;
    const row = [-1, 0, 1].map((k) => R.Board.at(D, mid, c + k)), col = [-1, 0, 1].map((k) => R.Board.at(D, mid + k, c));
    const ln = (cells, dir) => ({ cells, len: 3, dir });
    const hit = (step, lines) => R.replay(S.count({ step, lines, cells: lines.flatMap((l) => l.cells), rules: {} })).damage;
    let more = 0;                               // what every square soaks in on top, wherever you press
    if (H.soak) H.soak.forEach((t) => { more += t.def.soak(S, t, row[0], false); });
    /* play the chain out on a line that is about to bleed through */
    const wet = row.map((q) => Object.assign({}, q));
    let bleed = 0, stain = Math.max(0, every - 1 - more);
    for (let step = 1; step < 12; step++) {
      wet.forEach((q) => { q.stain = stain; });
      bleed += hit(step, [ln(wet, 'h')]);
      const to = Math.min(K.stainMax, stain + (step > 1 ? K.flood : R.soak(run)) + more);
      if (Math.floor(to / every) === Math.floor(stain / every)) break;
      stain = to;
    }
    const y = { one: hit(1, [ln(row, 'h')]), two: hit(1, [ln(row, 'h'), ln(col, 'v')]), bleed, soak: R.soak(run) + more, every, shelf: S.shelf, rate: 1, times: 1 }, bare = row.reduce((n, q) => n + K.ink + K.stainInk * q.stain, 0) * (K.linePress[3] + (D.streak || 0) * K.streakPress);
    const side = Math.min(D.size.rows, D.size.cols), way = (n, dr, dc, dir) => { const cells = Array.from({ length: n }, (_, k) => R.Board.at(D, dr ? k : mid, dc ? k : c)); return (H.linePress || []).reduce((m, t) => m + t.def.linePress(S, t, { cells, len: n, dir }), 0); };
    y.rate = y.one / Math.max(1, bare); y.side = side; y.extra = [way(3, 0, 1, 'h'), way(3, 1, 1, 'd'), way(D.size.cols, 0, 1, 'h'), way(side, 1, 1, 'd')].map((n, i, all) => n - all[0]);
    S.count({ step: 1, lines: [ln(row, 'h')], cells: row, rules: {} }).forEach((e) => { if (e.xpress) y.times *= e.xpress; });
    y.rest = Math.max(0, K.periods - run.period + (D.foe.boss ? 0 : 0.6)) * 14 * WAY.share / run.heartsMax; y.sweet = Math.max(0.1, B().gain.eddie * y.rest); y.worth = {};
    y.corners = !!S.shelf.byId.cornerTabs || (D.mem.chores || []).some((q) => !q.done && q.id === 'corner');
    /* goal: what it is worth to stop there, in points */
    y.goal = D.mem.target ? Math.max(0, Math.min(60, 100 * (R.replay(S.count({ step: 1, lines: [ln(row, 'h')], cells: row, rules: {}, pen: { to: D.mem.target[0], corners: 0, pulls: 1, run: [], last: [], passes: {} } })).damage - y.one) / D.foe.hp)) : y.corners ? 14 : 0;
    y.pen = !!(H.penRules || H.lifting || S.shelf.byId.cornerTabs || D.mem.target || (D.mem.chores || []).some((q) => !q.done && ['turn', 'corner', 'over'].includes(q.id)));
    const t0 = D.turn, b0 = D.bell, held = (k) => { D.turn = t0 + k; D.bell = Math.max(0, b0 - k); return R.replay(S.count({ step: 1, lines: [ln(row, 'h')], cells: row, rules: {}, waited: k })).damage; }, now = held(1);
    y.slow = !!H.grow || [2, 3, 4].some((k) => held(k) > now * 1.02); D.turn = t0; D.bell = b0;
    y.S = S; y.blows = [[ln(row, 'h')], [ln([0, 1, 2].map((k) => R.Board.at(D, k, k)), 'd')], [{ cells: R.Board.rowCells(D, mid), len: D.size.cols, dir: 'h' }], [ln(row, 'h'), ln(col, 'v')]];
    return y;
  }
  /* What stays with him for the rest of the day: ink and press that things have learned, levels, contraband. What one more of it is worth is asked of the rules: four
     sorts of blow with it and without it */
  function keepsakes(run, now, yard) {
    const a = run.mem, b = now.mem, G = B(); let v = 0;
    if (a !== b) for (const k in b) {
      if (b[k] === a[k] || typeof b[k] !== 'number') continue;
      let n = b[k] - (a[k] || 0); const t = k === 'redPen' ? yard.shelf.byId.redPen : k === 'slips' ? yard.shelf.byId.detentionSlip : null;
      if (t) { if (n < 0) n += t.v.nth; v += n / t.v.nth * (k === 'slips' ? 14 : G.gradeBy[1] * yard.rest); continue; }      // on the way to a grade, or to a quiet turn
      if (yard.worth[k] === undefined) {
        const S = yard.S, was = S.run.mem, sum = () => yard.blows.reduce((m, lines) => m + Math.log(1 + R.replay(S.count({ step: 1, lines, cells: [...new Set(lines.flatMap((l) => l.cells))], rules: {} })).damage), 0) / yard.blows.length, before = sum();
        S.run.mem = Object.assign({}, was, { [k]: (was[k] || 0) + 4 }); yard.worth[k] = (sum() - before) / 4 * G.hp * yard.rest * 0.5; S.run.mem = was;
      }
      v += n * yard.worth[k];
    }
    if (now.moves !== run.moves) for (const k in now.moves) v += (now.moves[k] - (run.moves[k] || 1)) * G.moves[k] * yard.rest;
    if (now.pockets.length > run.pockets.length) v += (now.pockets.length - run.pockets.length) * G.gain.contraband * 0.6 * WAY.share / run.heartsMax;
    return v;
  }
  /* What lies loaded on this page: the ink of its lines, the longest, how many. And what so much would hit for, without the chain: everything loaded goes off at once,
     so an X is worth what it adds to the rest */
  const mine = (c) => c.m === 'X' || R.Board.glows(c), layer = (c) => R.TUNING.ink + R.TUNING.stainInk * c.stain;
  const press = (yard, dir, n) => yard.extra[(dir === 'd' || dir === 'a' ? 1 : 0) + (n >= yard.side ? 2 : 0)];
  function stored(D, yard) {
    const segs = R.Board.G(D).lines, cells = D.cells, q = { ink: 0, long: 0, n: 0, more: 0 };
    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s].seg;
      let n = 0, ink = 0;
      for (let k = 0; k <= seg.length; k++) {
        const c = k < seg.length ? cells[seg[k]] : null;
        if (c && c.hole) continue;
        if (c && mine(c)) { n++; ink += layer(c); continue; }
        if (n > 2) { q.n++; q.ink += ink; q.more += press(yard, segs[s].dir, n); if (n > q.long) q.long = n; }
        n = ink = 0;
      }
    }
    return q;
  }
  const weight = (D, q, yard) => { const K = R.TUNING, x = (K.hold && K.hold.combo) || []; return q.n ? q.ink * ((K.linePress[Math.min(K.linePress.length - 1, q.long)] + (D.streak || 0) * K.streakPress) * yard.rate + q.more * yard.times) * (x[Math.min(x.length - 1, q.n)] || q.n) : 0; };
  /* A guess at what a blow would be with one more X here. had: what is loaded without it */
  const sides = [0, 0, 0, 0];
  function guess(D, cell, had, yard) {
    const g = R.Board.G(D), cells = D.cells, spots = g.on[g.idx(cell.r, cell.c)], q = { ink: had.ink, long: had.long, n: had.n, more: had.more };
    for (let s = 0; s < spots.length; s++) {
      const seg = spots[s].seg, k = spots[s].k;
      sides[0] = sides[1] = sides[2] = sides[3] = 0;      // squares and ink on either side of it
      for (let d = 0; d < 2; d++) for (let j = d ? k + 1 : k - 1; j >= 0 && j < seg.length; j += d ? 1 : -1) { const c = cells[seg[j]]; if (c.hole) continue; if (!mine(c)) break; sides[d]++; sides[2 + d] += layer(c); }
      const n = 1 + sides[0] + sides[1];
      if (n < 3) continue;
      q.n++; q.ink += layer(cell) + sides[2] + sides[3]; q.more += press(yard, spots[s].dir, n); if (n > q.long) q.long = n;
      for (let d = 0; d < 2; d++) if (sides[d] > 2) { q.n--; q.ink -= sides[2 + d]; q.more -= press(yard, spots[s].dir, sides[d]); }      // that one was loaded already, now it is only longer
    }
    return weight(D, q, yard);
  }
  /* ---------- rules that somebody has bent ----------
     Gaps, bounces, a page without edges, squares of four, heaps, O's that count: a line is not always three side by side. He does not know these rules, he asks them
     (R.Board.findLines): once for every three squares of such a page, on an empty one, and writes down which are a line and what has to be free in between */
  const BENT = ['skip', 'bounce', 'wrap', 'square', 'wild', 'blob', 'diag', 'min'], tables = {};
  function table(D, rules) {
    const { rows, cols } = D.size, key = [rows, cols, rules.skip || 0, rules.skipO ? 1 : 0, rules.bounce ? 1 : 0, rules.wrap ? 1 : 0, rules.square ? 1 : 0, rules.diag ? 1 : 0, rules.min || 0].join();
    if (tables[key]) return tables[key];
    const P = { size: { rows, cols }, cells: R.Board.makeCells(rows, cols) }, at = R.Board.G(P).inner, out = [], o = Object.assign({}, rules, { wild: false, blob: 0, square: 0, most: 0 }), known = new Set();
    const ask = (on) => {
      on.forEach((q) => { P.cells[q].m = 'X'; });
      const ln = R.Board.findLines(P, 'X', o)[0], free = [];
      if (ln && ln.gaps) at.forEach((q) => { if (P.cells[q].m) return; P.cells[q].m = 'O'; if (!R.Board.findLines(P, 'X', o).length) free.push(q); P.cells[q].m = null; });
      on.forEach((q) => { P.cells[q].m = null; });
      if (ln) { known.add(on.join()); out.push({ on, free }); }
    };
    const n = at.length, few = rules.min > 3 || (rules.wrap && n < 21);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) ask([at[i], at[j], at[k]]);
    /* on a small page a line round the edge takes four */
    if (few) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) for (let l = k + 1; l < n; l++) { const a = at[i], b = at[j], c = at[k], d = at[l]; if (!known.has([a, b, c].join()) && !known.has([a, b, d].join()) && !known.has([a, c, d].join()) && !known.has([b, c, d].join())) ask([a, b, c, d]); }
    if (rules.square) for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) { const i = R.Board.G(P).idx(r, c); out.push({ on: [i, i + 1, i + cols + 2, i + cols + 3], free: [] }); }
    return (tables[key] = out);
  }
  /* what counts as a line today, if it is anything out of the ordinary */
  function bentBy(S) { if (!S.shelf.hooks.lineRules && !S.subject.twist.lineRules) return null; const o = S.lineRules(1); return BENT.some((k) => o[k]) ? o : null; }
  /* Looking for such lines is the dear part, and the same page comes up again and again while he thinks. So what was found on it is kept until the decision is made.
     known: null as long as three in a row are three in a row */
  let known = null;
  function recall() {
    const cells = this.D.cells, rules = this.lineRules(); let key = this.loose ? 'l' : '';
    for (let i = 0; i < BENT.length; i++) key += (+rules[BENT[i]] || 0) + (i ? '' : rules.skipO ? 'o' : '');
    for (let i = 0; i < cells.length; i++) { const c = cells[i]; key += c.hole ? 'h' : c.m ? (c.m === 'X' && c.used ? 'x' : c.m) : c.blocked ? 'b' : c.sticker === 'rainbow' && !c.pet ? 'g' : '.'; }
    let list = known && known.get(key);
    if (!list) {
      const lines = R.Board.findLines(this.D, 'X', rules), no = new Map(); if (!known) return lines;
      cells.forEach((c, i) => no.set(c, i));
      list = lines.map((ln) => Object.assign({}, ln, { cells: ln.cells.map((c) => no.get(c)), ring: ln.ring && ln.ring.map((c) => no.get(c)) })); known.set(key, list);
      return lines;
    }
    return list.map((ln) => { const o = Object.assign({}, ln, { cells: ln.cells.map((i) => cells[i]) }); if (ln.ring) o.ring = ln.ring.map((i) => cells[i]); else delete o.ring; return o; });
  }
  /* a copy to think with */
  function copy(run, mode, shelf) { const S = R.imagine(run, mode, shelf); if (known) S.loaded = recall; return S; }
  /* what one more X would do then, by the number of the square. done: lines it would finish · near: lines that would be one X short with it */
  const done = [], near = [], seen = [];
  function scan(D, rules) {
    const cells = D.cells, list = table(D, rules);
    done.length = near.length = cells.length; done.fill(0); near.fill(0);
    for (let i = 0; i < list.length; i++) {
      const on = list[i].on, free = list[i].free; let open = 0, a = 0, b = 0, ok = true;
      for (let j = 0; j < on.length && ok; j++) { const c = cells[on[j]]; if (mine(c) || (rules.wild && c.m)) continue; if (!R.Board.empty(c) || ++open > 2) ok = false; else if (open < 2) a = on[j]; else b = on[j]; }
      for (let j = 0; j < free.length && ok; j++) { const c = cells[free[j]]; if (c.m || c.blocked || c.hole) ok = false; }
      if (ok && open === 1) done[a]++; else if (ok && open) { near[a]++; near[b]++; }
    }
    if (!rules.blob) return;
    const g = R.Board.G(D), side = rules.blobDiag ? g.near8 : g.near4;
    g.inner.forEach((i) => {
      if (!R.Board.empty(cells[i])) return;
      const heap = [i]; seen.length = 0; seen[i] = 1;
      for (let k = 0; k < heap.length; k++) side[heap[k]].forEach((q) => { if (!seen[q] && (mine(cells[q]) || (rules.wild && cells[q].m))) { seen[q] = 1; heap.push(q); } });
      if (heap.length >= rules.blob) done[i]++; else if (heap.length === rules.blob - 1) near[i]++;
    });
  }
  /* what these lines have, asked line by line: a gap, a bounce, an edge may bring press along */
  function gauge(S, lines) {
    const q = { ink: 0, long: 0, n: lines.length, more: 0 }, extra = S.shelf.hooks.linePress, fills = !!S.shelf.hooks.lifting;
    lines.forEach((ln) => { ln.cells.forEach((c) => { q.ink += layer(c); }); const n = ln.len + (fills ? ln.gaps || 0 : 0); if (n > ln.len) q.ink += (n - ln.len) * R.TUNING.ink; if (n > q.long) q.long = n; if (extra) extra.forEach((t) => { q.more += t.def.linePress(S, t, ln); }); });
    return q;
  }
  function guessBent(S, c, yard) { c.m = 'X'; const q = gauge(S, recall.call(S)); c.m = null; return weight(S.D, q, yard); }
  /* How close the page is to one X finishing two lines, or a line that will bleed through and go again:
     2 = one more X away, 1 = two more, 0 = nowhere. */
  const ways = [0, 0, 0, 0];
  function crossing(D, open) {
    let best = 0;
    for (let i = 0; i < open.length && best < 2; i++) {
      ways[0] = ways[1] = ways[2] = ways[3] = 0;
      R.Board.windows(D, open[i], 'X', (mine, theirs, w) => { if (!theirs && mine > ways[w]) ways[w] = mine; });
      let two = 0, one = 0;
      for (let w = 0; w < 4; w++) if (ways[w] >= 2) two++; else if (ways[w] === 1) one++;
      if (two && one) best = 2; else if (one > 1 && !best) best = 1;
    }
    return best;
  }
  function primed(D, soak, every) {
    const max = R.TUNING.stainMax, segs = R.Board.G(D).lines, wet = (c) => !c.margin && c.stain < max && Math.floor(Math.min(max, c.stain + soak) / every) > Math.floor(c.stain / every);
    let best = 0;
    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s].seg;
      for (let k = 1; k + 3 < seg.length; k++) {
        let mine = 0;
        for (let j = k; j < k + 3; j++) { const c = D.cells[seg[j]]; if (c.m === 'O' || c.hole || c.blocked || !wet(c)) { mine = -1; break; } if (c.m) mine++; }
        if (mine > best) best = mine;
      }
    }
    return best;                                // X's already sitting on the best line that will go twice
  }
  /* How it weighs things in a fight, in points: 100 = all the health they have left.
     share: losing all your hearts from full · edge: losing all that is left (whoever waits for more, as `next` and `load` say, has to mind his hearts more: 180 and 50 cost
     a sixth more of them, 24 Dec) · danger, dear: a square where one O would make a line
     next: the best hit of the next turn · bold: a double or a strike-through that is coming · ink: a layer on the page · wait: gadgets are kept for better
     load: what stays loaded on the page is nearly done, because the next turn may begin with the stroke. Without it nobody ever waits
     second, third: the next best hits, as a share of the best · two, one: such a double or strike-through is two X's away, or one · build: the best square there is
     crowd: an O · room: a square less than five that are free · roll: struck this turn. These and `load` were bred on some thousand bare pages (24 Dec)
     (these eight are tried a little higher and a little lower in every sparring fight of tools/sim.js --teach, which says what would be better) · few: how many of the
     turns it has played out get a second look · peeks: how many hits of the next turn are played and not guessed · squares: how many it tries at all
     targets, tries: how many ways to use a gadget are played out, and how many squares after each · pens: how many ways to pull a stroke */
  const WAY = { share: 450, edge: 120, danger: 16, dear: 14, next: 0.98, bold: 1, ink: 0.08, wait: 1, load: 1.24, second: 0.54, third: 0.18, two: 12, one: 18, build: 0.12, crowd: 0.22, room: 1.1, roll: 0.5, few: 2, peeks: 2, squares: 5, targets: 3, tries: 2, pens: 2 };

  /* how far a line through this square has got: X's on the best one that is still open */
  function toward(D, t) {
    const g = R.Board.G(D), c = R.Board.at(D, t.r, t.c); let most = 0; if (c.m === 'O' || c.hole) return 0;
    R.Board.windows(D, c, 'X', (n, theirs) => { if (!theirs && n > most) most = n; });
    return most + (c.m === 'X' ? 1 : 0);
  }
  /* where a pen should stop: the target, or a corner. And is this square on a line that leads there? */
  const goals = (S, yard) => S.D.mem.target || (yard.corners ? [[0, 0], [0, 1], [1, 0], [1, 1]].map(([r, c]) => ({ r: r * (S.D.size.rows - 1), c: c * (S.D.size.cols - 1) })) : null);
  const FAR = [0, 0.1, 0.3, 0.5];               // what it is worth already with so many X's on that line
  const leads = (c, t) => c.r === t.r || c.c === t.c || Math.abs(c.r - t.r) === Math.abs(c.c - t.c);
  const coming = (k) => (k > 1 ? WAY.one : k ? WAY.two : 0);

  /* The page after this turn. First everything that can be seen without playing another one (v), and a rough idea of the next hit (rough). */
  function look(run, I, yard) {
    const D = I.D, was = run.duel, foe = D.foe, max = run.heartsMax, left = I.run.hearts, o = { v: 0, rough: 0, I };
    if (D.over === 'win') { o.v = 1e5 + Math.min(20, D.excess / foe.hpMax) + (left - run.hearts) * 6 + (I.run.candy - run.candy) * 0.5 + keepsakes(run, I.run, yard) * 0.1; o.over = true; return o; }
    if (D.over === 'loss') { o.v = -1e5 + Math.min(1, D.dealt / foe.hpMax); o.over = true; return o; }
    const lost = Math.max(0, I.lost || 0), S = new R.Step(I.run, 'preview');
    let v = 100 * (was.foe.hp - foe.hp) / was.foe.hp - WAY.share * lost / max - WAY.edge * lost / Math.max(1, left) + (I.run.candy - run.candy) * yard.sweet + keepsakes(run, I.run, yard) + WAY.share * Math.max(0, left + lost - run.hearts) / max;
    S._shelf = I._shelf; o.S = S; o.yard = yard;
    D.plan = { places: [], special: D.plan.special, twist: null };
    D.placesLeft = 1; D.turn++;
    if (S.shelf.hooks.turnStart || S.shelf.hooks.grow) { S.fire('turnStart'); S.fire('grow'); }      // what comes by itself in the morning
    const open = S.landings('X'), list = [], bent = bentBy(S), had = bent ? gauge(S, recall.call(S)) : stored(D, yard), g = R.Board.G(D);
    if (bent) scan(D, bent);
    o.bent = bent; o.had = had; const ends = goals(S, yard);
    let build = 0, a = 0, b = 0, c3 = 0;
    for (let i = 0; i < open.length; i++) {
      const c = open[i], k = g.idx(c.r, c.c), w = S.worth(c, 'X') + (bent ? Math.min(2, done[k]) * 60 + Math.min(4, near[k]) * 5 : 0);
      build = Math.max(build, Math.min(60, w));
      if (S.extends(c) || w > 95 || (bent && done[k])) {
        const n = Math.min(100, 100 * (bent ? guessBent(S, c, yard) : guess(D, c, had, yard)) / foe.hp + (ends && ends.some((t) => leads(c, t)) ? yard.goal * 0.7 : 0));
        list.push({ c, n, w });
        if (n > a) { c3 = b; b = a; a = n; } else if (n > b) { c3 = b; b = n; } else if (n > c3) c3 = n;
      }
    }
    o.list = list; o.rough = WAY.next * (a + b * WAY.second + c3 * WAY.third);
    v += build * WAY.build + WAY.load * 100 * Math.min(1, weight(D, had, yard) / foe.hp);
    /* and the turn after that: is a double line coming? Not worth much if one plain line would do. */
    const share = (dmg) => Math.min(1, dmg / foe.hp) - 0.5 * Math.min(1, yard.one / foe.hp), calm = Math.min(1, (D.bell + 1) / 4), p = primed(D, yard.soak, yard.every);
    v += WAY.bold * calm * Math.max(0, share(yard.two) * coming(crossing(D, open)), share(yard.bleed) * coming(p === 1 ? 2 : p > 1 ? 1 : 0));
    /* what it offers them */
    const inner = g.inner, bite = foe.bite === undefined ? foe.atk : foe.bite;
    let danger = 0, stain = 0, os = 0;
    for (let i = 0; i < inner.length; i++) { const c = D.cells[inner[i]]; stain += c.stain; if (c.m === 'O') os++; else if (!c.m && !c.hole && R.Board.runThrough(D, c, 'O') >= 3) danger++; }
    v -= danger * bite * (WAY.danger / max + WAY.dear / Math.max(1, left)) * (foe.os > 1 ? 1.4 : 1);
    v += stain * WAY.ink - os * WAY.crowd;
    if (open.length < 5) v -= (5 - open.length) * WAY.room;
    if (D.streak) v += WAY.roll;
    if (ends) v += yard.goal * FAR[Math.min(3, ends.reduce((n, t) => Math.max(n, toward(D, t)), 0))];
    if (D.mem.coins) v += Math.min(...D.mem.coins.map((t) => toward(D, t))) * yard.sweet;
    o.v = v;
    return o;
  }
  /* A turn from now, in points: an X here (or none), and then the stroke, as far as it is certain. What it takes off them, and half of what it brings, because it is
     only a plan. pen: drawn the best way there is, which is dear, and also only a plan */
  function blow(o, run, c, pen) {
    const S = copy(run, 'preview', o.S.shelf), yard = o.yard;
    S.sureOnly = true; if (c) S.tap(S.at(c));
    for (let k = 0; k < 2 && c && S.D.placesLeft > 0 && !S.D.over; k++) { const open = S.landings('X'); if (!open.length) break; S.tap(top(open, (q) => S.worth(q, 'X'))); }
    if (S.D.over) return 0;
    const path = pen && strokes(S, 1, 2, yard)[0];
    if (path) S.blow('you', path); else S.resolveX();
    let n = 0; S.steps.forEach((q) => { if (q.sure && !q.wasted) n += q.damage; });
    return n ? (100 * Math.min(1, n / o.I.D.foe.hp) + 0.5 * ((S.run.candy - run.candy) * yard.sweet + keepsakes(run, S.run, yard))) * (path ? 0.85 : 1) : 0;
  }
  /* And if what is loaded waits one, two, three turns longer than that? They rub at it every time, so it is worth a little less every time, unless nobody can touch it */
  function later(o) {
    const J = copy(o.I.run, 'preview', o.S.shelf), D = J.D; let best = 0, stay = 1;
    for (let k = 0; k < 3; k++) {
      const cells = J.loaded().flatMap((ln) => ln.cells), safe = D.mem.bare || cells.every((c) => c.margin || R.solid(c) || (D.mem.foil && D.mem.foil.includes(c.id)));
      stay *= safe ? 0.92 : 0.66; D.turn++; D.bell = Math.max(0, D.bell - 1); J.fire('turnStart'); J.fire('grow');
      best = Math.max(best, stay * blow(o, J.run, null, o.yard.pen && k === 1));
    }
    return best;
  }
  /* The second look: the best hits of the next turn are played, not guessed. */
  function ahead(o, part) {
    if (o.over || o.seen) return o.v;
    if (o.parts) { o.seen = true; return (o.v = o.parts.reduce((n, q) => n + ahead(q, true), 0) / o.parts.length); }
    const hits = o.list.sort((a, b) => b.n - a.n || b.w - a.w).slice(0, WAY.peeks + (o.bent && !part ? 1 : 0)).map(({ c }) => ({ c, n: blow(o, o.I.run, c) })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    if (o.yard.pen) hits.slice(0, part ? 1 : 2).forEach((x) => { x.n = Math.max(x.n, blow(o, o.I.run, x.c, true)); });
    const next = hits.map((x) => x.n).sort((a, b) => b - a);
    if (o.yard.slow && o.had.n) next[0] = Math.max(next[0] || 0, later(o));
    o.seen = true;
    return (o.v += WAY.next * ((next[0] || 0) + (next[1] || 0) * WAY.second + (next[2] || 0) * WAY.third));
  }
  /* A turn that has been played: look at it. If lines are only loaded and you may hold them (R.hold), both ways are looked at. */
  const choosing = (run) => !!R.canHold && R.canHold(run);
  function ends(run, I, yard, tell) {
    if (I.D.over || !choosing(I.run)) { tell(look(run, I, yard)); return; }
    strokes(I, WAY.pens, 4, yard).forEach((path) => { const J = copy(I.run, dice, I.shelf); R.slash(J, path); tell(look(run, J, yard), 'strike', path); });
    tell(wait(run, I, yard), 'hold');
  }
  /* Holding: one of three squares is rubbed at, nobody knows which. So all three are looked at, and the page is worth what they are worth on average */
  function wait(run, I, yard) {
    const E = I.D.eraser;
    if (!E || I.startled()) { R.keep(I); return look(run, I, yard); }
    let miss = null;                            // he rubs at nothing: that is the same wherever it is
    const parts = E.cells.map((c, i) => { const bare = !I.at(c).m && !I.D.plan.places.some((q) => q.r === c.r && q.c === c.c); if (bare && miss) return miss; const J = copy(I.run, dice, I.shelf); J.rubs = i; R.keep(J); const o = look(run, J, yard); if (bare) miss = o; return o; }), mean = (k) => parts.reduce((n, o) => n + o[k], 0) / parts.length;
    return { v: mean('v'), rough: mean('rough'), parts, over: parts.every((o) => o.over) };
  }
  /* The ways the pen could go. Every one is drawn on a copy, and the rules say what would go off if it were lifted there: corners, targets, ways back, squares that fill
     up, everything that looks at the pen. On top comes what the X is good for that it leaves behind. The best few go on from where they stand. Every way it could be
     lifted on counts, also in the middle */
  const power = (S, lines) => (lines.length ? R.replay(S.count({ step: 1, lines, cells: [...new Set(lines.flatMap((ln) => ln.cells))], rules: {}, waste: 0, stickers: [], pen: S.D.mem.pen || null, waited: S.D.since ? S.D.turn - S.D.since : 0 })).damage : 0);
  const crosses = (S) => { let n = 0; for (const c of S.D.cells) if (c.m === 'X') n++; return n; };
  function strokes(I, n, wide = 4, yard = null) {
    const hp = I.D.foe.hp, out = [], w = (x) => (x.w === undefined ? (x.w = 100 * Math.min(1, power(x.S, x.S.loaded()) / hp) + x.gain - x.path.length * 0.01) : x.w), rank = (l) => l.sort((a, b) => w(b) - w(a));
    let front = [{ S: I, at: null, path: [], drawn: [], gain: 0 }];
    for (let deep = 0; deep < R.TUNING.hold.pulls && front.length && out.length < wide * 6; deep++) {
      const next = [];
      front.forEach((x) => x.S.pulls(x.at && x.S.at(x.at), x.drawn).slice(0, wide * 3).forEach((p) => {
        const S = copy(x.S.run, dice, x.S.shelf), on = (c) => (c ? S.at(c) : null), to = on(p.to), fresh = R.Board.empty(to), good = fresh ? S.worth(to, 'X') + S.worth(to, 'O') * 0.4 : 0;
        const at = S.stretch(Object.assign({}, p, { cells: p.cells.map(on), to, from: on(p.from), ring: p.ring && p.ring.map(on) }));
        next.push({ S, at, path: x.path.concat(p.id), drawn: x.drawn.concat(p.track), gain: x.gain + (fresh ? 2 + good * 0.05 : 0) + (yard && yard.pen ? 3 * Math.max(0, crosses(S) - crosses(x.S) - 1) : 0) });
      }));
      out.push(...next);
      front = next.filter((x) => x.at && !x.S.D.over); if (front.length > wide) front = rank(front).slice(0, wide);
    }
    return (out.length > n ? rank(out).slice(0, n) : out).map((x) => x.path);
  }
  /* of many plans, the few that look best get the second look */
  function best(plans, few) {
    if (plans.length > few) plans = plans.sort((a, b) => b.o.v + b.o.rough - a.o.v - a.o.rough).slice(0, few);
    plans.forEach((x) => { x.v = ahead(x.o); });
    return top(plans, (x) => x.v);
  }
  const like = (S, c, k) => S.worth(c, 'X') + S.worth(c, 'O') * k;
  /* A short look at a page on which it is still your turn: what could be hit, and what they are about to finish. The copy is of no use afterwards */
  function still(run, I, yard) {
    const D = I.D, foe = D.foe; let red = 0;
    D.plan.places.forEach((p) => { if (p.fake) return; const c = I.at(p); if (I.oFree(c) && R.Board.runThrough(D, c, 'O') > 2) red++; });
    const o = look(run, I, yard);
    return o.v + o.rough - red * foe.bite * (WAY.share / run.heartsMax + WAY.edge / Math.max(1, I.run.hearts));
  }
  /* The squares that are worth a try: what they are to either side, what they would finish by the rules of the day, coins and targets. If an X does more here than
     stand there, it is put down on a copy first */
  function aims(run, I, yard, n, k, short) {
    const S = new R.Step(I.run, 'preview'); S._shelf = I._shelf;
    const D = I.D, open = S.landings('X'), bent = bentBy(S), g = R.Board.G(D), lure = (D.mem.coins || []).concat(D.mem.target || []), ends = goals(I, yard);
    if (bent) scan(D, bent);
    const list = open.map((c) => { const i = g.idx(c.r, c.c); return { c, w: like(S, c, k) + (bent ? Math.min(2, done[i]) * 80 + Math.min(4, near[i]) * 6 : 0) + (lure.some((q) => q.r === c.r && q.c === c.c) ? 6 : 0) + (ends && ends.some((t) => leads(c, t)) ? 3 + yard.goal * 0.3 : 0) }; });
    if (list.length > n && ((S.shelf.hooks.placed && !short) || Object.keys(D.armed).length)) {
      const had = crosses(I); let more = false;
      list.forEach((x) => { x.J = copy(I.run, dice, I.shelf); x.J.tap(x.J.at(x.c)); more = more || crosses(x.J) > had + 1 || x.J.D.placesLeft >= I.D.placesLeft; });
      if (more) list.forEach((x) => { x.w = x.w * 0.06 + still(run, x.J, yard); });
    }
    return most(list, n);
  }
  /* One plan is one last X of the turn, played out. With more than one X to place the ones before it go where they look best. */
  function finishTurn(run, I, yard, n, tell, short) {
    for (let guard = 0; guard < 6; guard++) {
      const S = new R.Step(I.run, 'preview'); S._shelf = I._shelf;
      if (!S.landings('X').length) { ends(run, I, yard, tell); return; }
      if (I.D.placesLeft > 1) { const c = aims(run, I, yard, 1, 0.4, short)[0].c; R.act(I, { r: c.r, c: c.c }); if (I.D.over || I.D.placesLeft <= 0) { ends(run, I, yard, tell); return; } continue; }
      aims(run, I, yard, n, 0.4, short).forEach(({ c }) => { const J = copy(I.run, dice, I.shelf); R.act(J, { r: c.r, c: c.c }); ends(run, J, yard, tell); });
      return;
    }
  }

  /* ---------- gadgets and contraband: the same thing to a bot, only that contraband is gone afterwards ---------- */
  function tools(run) {
    const D = run.duel, out = [];
    for (const id in D.charges) if (!D.armed[id] && D.charges[id]) { const tg = R.targets(run, id); if (tg.length) out.push({ type: 'gadget', id, tg }); }
    (run.pockets || []).forEach((id, i, all) => { if (all.indexOf(id) !== i) return; const tg = R.pocketTargets(run, id); if (tg.length) out.push({ type: 'pocket', id, tg }); });
    return out;
  }
  /* what makes a target worth trying, before anything is tried */
  function rate(S, D, id, t) {
    const at = (p) => S.at(p);
    if (t.from) { const a = at(t.from), b = at(t.to); return a.m === 'O' ? S.worth(a, 'O') + S.worth(b, 'X') * 0.2 - S.worth(b, 'O') : S.worth(b, 'X') - S.worth(a, 'X') * 0.3; }
    if (id === 'waterBalloon') return R.balloon(t).reduce((n, p) => { const c = at(p), e = R.bleedEvery(S.run); return n + (c && !c.hole ? 6 + (Math.floor((c.stain + 2) / e) > Math.floor(c.stain / e) ? 30 : 0) + S.worth(c, 'X') * 0.1 : 0); }, 0);
    if (t.r !== undefined) { const c = at(t); return c.margin ? R.Board.runThrough(D, c, 'X') * 40 : c.m === 'O' ? S.worth(c, 'O') + S.worth(c, 'X') : S.worth(c, 'X'); }
    if (t.row !== undefined || t.col !== undefined) {
      const cells = t.row !== undefined ? R.Board.rowCells(D, t.row) : R.Board.colCells(D, t.col), os = cells.filter((c) => c.m === 'O');
      return t.dir ? U.hash(id + t.row + t.col + t.dir + D.turn) / 4e8 + cells.filter((c) => c.m).length * 3 : os.reduce((n, c) => n + S.worth(c, 'O') + 10, 0);
    }
    return 0;
  }
  function useTool(I, tool, t) {
    if (tool.type === 'gadget') { R.useGadget(I, tool.id, t); return; }
    R.unpocket(I.run, tool.id); R.CONTRABAND[tool.id].use(I, t); I._shelf = null; I.fall(); I.checkFoe();
    if (!I.D.over && !I.landings('X').length) I.endTurn();
  }
  /* Contraband is worth keeping, but not for ever: how many points better the turn has to be with it */
  function dear(run, id) {
    const D = run.duel, last = run.period >= R.TUNING.periods, low = run.hearts <= D.foe.bite * 2 + 1;
    return WAY.share / 260 * (D.foe.boss ? (last ? 5 : 11) : D.foe.solo ? 17 : 26) * (run.pockets.length >= run.pocketMax ? 0.75 : 1) * (low ? 0.5 : 1) * (id === 'energyDrink' || id === 'highlighter' ? 1.2 : 1);
  }

  function careful(run) {
    known = bentBy(new R.Step(run, 'preview')) ? new Map() : null;
    const D = run.duel, seed = U.hash(run.rng + ':' + D.turn), yard = yardstick(run), shelf = yard.shelf, two = D.placesLeft > 1, plans = [], act = (x) => (x.path ? { type: 'strike', path: x.path } : { type: 'hold' });
    if (choosing(run)) {
      ends(run, dream(run, seed, shelf), yard, (o, how, path) => plans.push({ path, o }));
      const b = best(plans, 4); return b.v > 9e4 ? act(b) : deal(run, yard, b.v, act(b));
    }
    aims(run, dream(run, seed, shelf), yard, two ? 7 : WAY.squares, two ? 0.3 : 0.6).forEach(({ c }) => {
      const m = { r: c.r, c: c.c }, I = dream(run, seed, shelf);
      R.act(I, m);
      if (I.D.over || I.D.placesLeft <= 0 || !I.landings('X').length) ends(run, I, yard, (o) => plans.push({ m, o })); else finishTurn(run, I, yard, 5, (o) => plans.push({ m, o }));
    });
    /* or strike first, and write on the squares that are free then */
    if (R.canStrike && R.canStrike(run)) for (const path of strokes(dream(run, seed, shelf), 2, 4, yard)) { const I = dream(run, seed, shelf); I.blow('you', path); if (I.D.over === 'win') return { type: 'strike', path }; if (!I.D.over) finishTurn(run, I, yard, 3, (o) => plans.push({ act: { type: 'strike', path }, o })); }
    const one = best(plans, WAY.few), place = one.act || { type: 'place', r: one.m.r, c: one.m.c };
    return one.v > 9e4 ? place : deal(run, yard, one.v, place);
  }
  /* Would anything in the pencil case or in the pockets make it better than that? First a short look at every way to use it, then the few that look best are played out
     like any other turn. What costs candy is worth it or not, what is used up is kept for better, unless using it is what it is there for (Math Quiz, Report Card) */
  const NEAR = 30;                              // so much worse than doing nothing it may look at first sight
  function deal(run, yard, good, act) {
    const D = run.duel, list = tools(run), shelf = yard.shelf; if (!list.length) return act;
    const seed = U.hash('g' + run.rng + ':' + D.turn), S = new R.Step(run, 'preview'), patience = WAY.wait * (shelf.hooks.used ? 0.3 : 1) * (D.bell > 3 && D.turn < 4 ? 7 : 4), floor = still(run, dream(run, seed, shelf), yard) + 2, tries = [], deals = [];
    /* the Photocopier gives the first ones back, and a Math Test begins when the case is empty */
    const again = shelf.byId.photocopier, free = !!again && (D.mem.copied || 0) < again.v.n, hurry = shelf.byId.mathTest ? 4 : 0;
    const down = choosing(run);                 // the X is down: whatever does not need a loaded line could have been used before it, and he thought about that then
    for (const tool of list) {
      if (down && !shelf.hooks.used && tool.id !== 'ctrlV' && !(tool.type === 'gadget' && R.TRINKETS[tool.id].price)) continue;
      if (tool.id === 'juiceBox') { if (run.heartsMax - run.hearts >= 8 || (run.hearts <= D.foe.bite * 2 && run.heartsMax > run.hearts + 3)) return { type: 'pocket', id: 'juiceBox', target: tool.tg[0] }; continue; }
      const def = tool.type === 'gadget' ? R.TRINKETS[tool.id] : R.CONTRABAND[tool.id], price = tool.type === 'pocket' ? dear(run, tool.id) : def.price || free ? 0.3 : patience - hurry;
      const some = most(tool.tg.map((t) => ({ t, w: tool.tg.length > 9 ? rate(S, D, tool.id, t) : 0 })), 9).map(({ t }) => {
        const I = dream(run, seed, shelf); useTool(I, tool, t);
        if (I.D.over) return { tool, t, price, win: I.D.over === 'win', w: -1e6 };
        return { tool, t, price, w: def.arms || def.armed ? floor + price : still(run, I, yard) };
      });
      const sure = some.find((x) => x.win); if (sure) return { type: tool.type, id: tool.id, target: sure.t };
      most(some, 4).forEach((x) => { x.w -= price; if (x.w > floor - NEAR) tries.push(x); });
    }
    most(tries, WAY.targets).forEach(({ tool, t, price }) => {      // of all of them
      const I = dream(run, seed, shelf), use = { type: tool.type, id: tool.id, target: t };
      useTool(I, tool, t);
      if (I.D.placesLeft <= 0) ends(run, I, yard, (o) => deals.push({ act: use, price, o })); else finishTurn(run, I, yard, WAY.tries, (o) => deals.push({ act: use, price, o }), true);
    });
    if (!deals.length) return act;
    deals.forEach((x) => { x.o.v -= x.price; });
    const b = best(deals, WAY.few + 1);
    return b.v > good ? b.act : act;
  }

  /* ---------- the biggest number, now ---------- */
  function greedyTurn(run) {
    if (choosing(run)) return { type: 'strike', path: strokes(R.imagine(run, dice), 1)[0] };
    const D = run.duel, S = new R.Step(run, 'preview'), hits = R.moves(run).map((m) => { const p = R.preview(run, m.r, m.c); return { m, p, dmg: p.landed }; }), big = top(hits, (h) => h.dmg);
    if (big.p.lethal) return { type: 'place', r: big.m.r, c: big.m.c };
    /* anything in the pencil case that makes the number bigger? Contraband as well: why wait */
    for (const tool of tools(run)) {
      const { id, tg } = tool;
      if (id === 'highlighter' || id === 'popRocks' || id === 'energyDrink' || (id === 'juiceBox' && run.heartsMax - run.hearts > 7)) { if (id === 'juiceBox' || big.dmg > 0) return { type: tool.type, id, target: tg[0] }; continue; }
      let pickT = null, much = Math.max(big.dmg * 1.5, 1);
      tg.slice(0, 16).forEach((t) => {
        const I = R.imagine(run, dice);
        useTool(I, tool, t);
        if (I.D.over) return;
        const got = Math.max(0, ...I.landings('X').filter((c) => I.extends(c) || (tool.type === 'gadget' && R.TRINKETS[id].arms)).map((c) => { const p = R.preview(I.run, c.r, c.c); return p ? p.landed : 0; }));
        if (got > much) { much = got; pickT = t; }
      });
      if (pickT) return { type: tool.type, id, target: pickT };
    }
    /* the red lines on the page: worth something when there is nothing to hit, or when they would nearly be the last thing it sees */
    const now = R.threats(run), red = now.lines;
    if (red.length && (big.dmg === 0 || now.lethal || now.cost >= run.hearts)) {
      const near = (h) => red.some((ln) => ln.some((b) => b.r === h.p.at.r && b.c === h.p.at.c)), c = top(hits.filter(near).concat(hits.filter((h) => !near(h)).slice(0, 6)), (h) => -R.threats(run, h.m).lines.length);
      if (R.threats(run, c.m).lines.length < red.length) return { type: 'place', r: c.m.r, c: c.m.c };
    }
    /* two numbers that look the same: the one that is also in the way */
    if (big.dmg > 0) { const near = red.length ? hits.filter((h) => h.dmg >= big.dmg * 0.9) : [], h = near.length > 1 ? top(near, (x) => -R.threats(run, x.m).lines.length) : big; return { type: 'place', r: h.m.r, c: h.m.c }; }
    const c = top(hits, (h) => S.worth(S.at(h.p.at), 'X') + S.at(h.p.at).stain);
    return { type: 'place', r: c.m.r, c: c.m.c };
  }

  /* ====================================================================================================== THE DAY
     Everything is counted in one currency: hearts. A knickknack is worth the hearts it will save you in all the fights that are left, a candy is worth
     what Eddie gives for it, a heart is worth a heart as long as there is room for it. What the numbers are stands in the BOOK. */

  /* A copy that can be tried out on: everything that is not a fight may be done to it. Only what the rules change in place is copied
     (what they replace as a whole may stay shared); the test "thinking changes nothing" watches over this list. */
  function twin(run) {
    const t = Object.assign({}, run), last = run.way.length - 1;
    t.grades = Object.assign({}, run.grades); t.moves = Object.assign({}, run.moves); t.stats = Object.assign({}, run.stats); t.mem = Object.assign({}, run.mem); t.usedPeriod = Object.assign({}, run.usedPeriod);
    t.stall = Object.assign({}, run.stall); if (run.event) t.event = Object.assign({}, run.event); if (run.study) t.study = Object.assign({}, run.study);
    t.desk = run.desk.slice(); t.feats = run.feats.slice(); t.trinkets = run.trinkets.slice(); t.stickers = run.stickers.slice(); t.pockets = run.pockets.slice(); t.way = run.way.slice();
    if (last >= 0) t.way[last] = Object.assign({}, run.way[last]);
    return t;
  }
  const B = () => R.bots.BOOK;
  const RARE = { common: 0, uncommon: 1, rare: 2, mythical: 3 };
  /* what one knickknack takes off the price of a fight (0.1 = a tenth of the hearts it would cost), at grade g, in period p */
  function thing(run, id, g, p) {
    const b = B(), w = b.things[id], rare = RARE[(R.TRINKETS[id] || {}).rarity] || 0;
    return (w ? w[0] + (w[1] - w[0]) * clamp((p - 1.5) / 2, 0, 1) + w[2] * g : b.rarity[rare] + b.gradeBy[rare] * g) + daylong(run, id, g, p);
  }
  /* The book is learned from single fights, and a single fight cannot show that some things learn all day and some bring candy. So what they know by now counts, and half
     of what they will still learn, with some caution.
     BOOK.grows: where it is written down (run.mem), ink or press or strength, how much a fight at grade C and at A+, for what share of the blows · BOOK.earns: candy a fight
     BOOK.typical: ink of an X and press of a blow, period by period */
  function daylong(run, id, g, p) {
    const b = B(), q = b.grows[id], fights = Math.max(0, 3 * (5 - p) + 1); let s = (b.earns[id] || 0) * (1 + g / 4) * fights / 2 * b.gain.eddie;
    if (q) {
      const [key, sort, few, most, part] = q, more = (few + (most - few) * g / 3) * fights / 2, has = (run.mem && run.trinkets.includes(id) && run.mem[key]) || 0;
      s += sort === 'strength' ? more : b.hp * Math.log(1 + part * (has + more) / b.typical[sort][Math.min(5, p) - 1]);
    }
    return 0.6 * s;
  }
  /* told to go for a style? Then he is fond of what belongs to it. That changes what he takes and keeps, not what he thinks it can do */
  const told = (id, kind) => (R.bots.style && id && R.stylesOf(id, kind).some((s) => R.bots.style.includes(s)) ? 1 : 0);
  const fond = (run) => (R.bots.style ? B().told * (run.trinkets.reduce((n, id) => n + told(id, 'trinket'), 0) + 0.4 * Object.keys(run.moves).reduce((n, id) => n + told(id, 'move') * (run.moves[id] - 1), 0)) : 0);

  /* Strength: how much cheaper everything you have makes a fight. A fight costs exp(-strength) of what it would cost with empty hands: 0.1 is a
     tenth less, 0.7 half, 2 a seventh of it */
  function strength(run, p) {
    const b = B(), ids = run.trinkets, count = {};
    let s = 0;
    for (const id of ids) { s += thing(run, id, R.grade(run, id), p); for (const k of R.stylesOf(id, 'trinket')) count[k] = (count[k] || 0) + 1; }
    for (const k in run.moves) { const n = run.moves[k] - 1; if (n) { s += b.moves[k] * n; for (const st of R.MOVES[k].styles) if (count[st]) s += b.fit * 0.5 * Math.min(4, count[st]) * Math.min(3, n); } }
    for (const k in count) if (count[k] > 1) s += b.fit * (count[k] - 1);
    for (const q of run.stickers) s += b.stickers[q.id] === undefined ? b.sticker : b.stickers[q.id];
    if (b.purse && (run.kit === 'halloween' || ids.includes('lunchMoney'))) s += b.purse * run.candy / 10;
    return s + (b.kits[run.kit] || 0);
  }

  /* ---------- what lies ahead: every way to the boss, walked through with average luck ---------- */
  /* Hearts a fight costs somebody of this strength, on average. It follows the numbers of the fight (R.pageSpec): how hard they bite, how much
     health they have compared with what was usual when the book was written, one pencil or two. And who it is. */
  function toll(run, n, p, s) {
    const b = B(), x = R.pageSpec(run, n), boss = n.kind === 'boss', i = Math.min(5, p) - 1;
    const e = b.at[i] + b.hp * Math.log(x.hp / b.hpAt[i]) + b.os * (x.os - 1) + (boss ? b.boss[i] : n.kind === 'detention' ? b.solo[i] : 0);
    return x.bite * ((boss ? b.bosses : b.people)[n.foe] || 1) * Math.exp(e - Math.max(b.usual[i] - 1.2, s));
  }
  /* the chance to get through it with h hearts: what it costs is anything between nothing and three times the average */
  const through = (h, cost) => 1 / (1 + Math.exp(-(h - cost * B().fear[0]) / Math.max(0.6, cost * B().fear[1])));
  /* How good a day looks from the start of period p (6 = the principal is down), as a number like the logarithm of the odds */
  function outlook(p, h, max, s, candy) {
    if (p > 5) return 9;
    const o = B().start[p - 2];
    return o[0] + o[1] * Math.min(1, h / max) + o[2] * (s - B().usual[p - 1]) + o[3] * Math.log(1 + candy) + o[4] * Math.min(0, h / max - 0.5);
  }
  const odds = (x) => 1 / (1 + Math.exp(-x));
  /* what waits in a room besides the fight, for a planner: a little more strength, some candy, some hearts */
  const nap = (run, q) => ((R.KITS[run.kit] || {}).rest === false ? 0 : Math.min(q.max - q.h, q.max * (R.mods(run).rest || R.TUNING.hearts.rest) * ((R.KITS[run.kit] || {}).heal || 1)));
  function visit(run, n, p, q) {
    const b = B(), K = R.TUNING, room = q.slots > 0 ? 1 : b.gain.full, late = Math.min(4, p) - 1;
    if (n.kind === 'class') {
      q.c += K.pay.class + 1 + (n.pay === 'candy' ? K.pay.extra : 0);
      if (n.pay === 'sheet') q.s += b.gain.sheet; else if (n.pay === 'sticker') q.s += b.gain.sticker; else if (n.pay === 'contraband') { q.kept += b.gain.contraband * (q.pockets < run.pocketMax ? 1 : 0.3); q.pockets++; } else if (n.pay === 'trinket') { q.s += b.gain.common[late] * room; q.slots--; }
    }
    if (n.kind === 'detention') { q.c += K.pay.detention + 1; q.s += b.gain.detention[late] * room; q.slots--; }
    if (n.kind === 'boss') { q.c += K.pay.boss + 1; q.s += b.gain.trophy * room; q.slots--; }
    if (n.kind === 'event') { q.s += b.gain.event[0]; q.c += b.gain.event[1]; q.h = Math.max(1, Math.min(q.max, q.h + b.gain.event[2])); }
    if (n.kind === 'eddie') { const spend = Math.max(0, q.c - 3); q.s += b.gain.eddie * spend / (1 + spend / 60) * (room < 1 ? 0.85 : 1); q.c -= spend * 0.9; }
  }
  /* a note from Mom is for a Detention, or for the last Class if there is none on the way */
  const spare = (way, i) => way[i].kind === 'detention' || (way[i].kind === 'class' && !way.slice(i + 1).some((n) => n.kind === 'class' || n.kind === 'detention'));
  /* one way, start to boss: the chance to see the next period from here, times how it looks from there. Study Hall is asked both ways */
  function along(run, way, from, i = 0) {
    const q = Object.assign({}, from), p = Math.min(5, run.period);
    let alive = 1;
    for (; i < way.length; i++) {
      const n = way[i];
      if (n.foe && !(q.excuses && spare(way, i) && q.excuses--)) {
        const cost = toll(run, n, p, q.s);
        alive *= through(q.h + q.kept, cost); q.h = Math.max(1, q.h - cost); q.v += cost * cost * 0.4;
        if (n.kind === 'boss') q.kept = Math.max(0, q.kept - cost * 0.3);
      }
      if (n.kind === 'study') {
        const z = nap(run, q), learn = Object.assign({}, q, { s: q.s + B().gain.study }), rest = along(run, way, learn, i + 1);
        return alive * (z > 0.5 ? Math.max(rest, along(run, way, Object.assign({}, q, { h: q.h + z }), i + 1)) : rest);
      }
      visit(run, n, p, q);
    }
    if (p >= 5) return alive;
    /* nobody knows how much it will really cost: a bit luckier and a bit unluckier than expected */
    const wide = Math.sqrt(q.v), heal = R.TUNING.hearts.boss * ((R.KITS[run.kit] || {}).heal || 1), then = (h) => odds(outlook(p + 1, Math.min(q.max, Math.max(1, h) + heal), q.max, q.s, q.c));
    return alive * 0.5 * (then(q.h + wide) + then(q.h - wide));
  }
  /* what you have, as the planner sees it */
  function stand(run) {
    const p = Math.min(5, run.period), b = B();
    return { h: run.hearts, v: 0, max: run.heartsMax, s: strength(run, p), c: run.candy, slots: run.slots - R.spots(run).filter(Boolean).length, pockets: run.pockets.length, excuses: run.excuses || 0, kept: run.pockets.reduce((n, id) => n + (b.pockets[id] === undefined ? b.gain.contraband : b.pockets[id]), 0), tape: run.tape };
  }
  /* every way from here to the boss. A map does not change while you walk through it, so this is worked out once */
  const paths = new WeakMap();
  function routesFrom(run) {
    let known = paths.get(run.map); if (!known) paths.set(run.map, (known = {}));
    const at = run.at || ''; if (known[at]) return known[at];
    const all = R.routes(run.map); if (!at) return (known[at] = all);
    const out = [], seen = new Set();
    all.forEach((w) => { const i = w.findIndex((x) => x.id === at); if (i < 0) return; const rest = w.slice(i + 1), key = rest.map((x) => x.id).join(); if (!seen.has(key)) { seen.add(key); out.push(rest); } });
    return (known[at] = out);
  }
  /* The chance to win the day from here, going the best way: the one number behind every choice. A strip of tape is a slot that is still to come. */
  function worth(run) {
    if (run.over) return run.over === 'victory' ? 1 : 0;
    const q = stand(run); q.s += Math.min(run.tape, 2) * B().gain.tape;
    const list = routesFrom(run);
    let most = 0;
    for (const w of list) { const v = along(run, w, q); if (v > most) most = v; }
    return most;
  }

  /* ---------- a fight on paper ---------- */
  /* Nobody plays it: what it costs is drawn from the book, around what such a fight costs somebody of this strength. A day is over in some
     milliseconds that way. Good for everything between the fights (ways, prices, healing, kits), as good as the book is, and useless for anything
     that happens in them. R.bots.paper = true lets the careful one and the planner do it (tools/tension.js --paper, tools/sim.js --paper). */
  const drawn = (list, u) => { const x = u * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)); return list[i] + (list[i + 1] - list[i]) * (x - i); };
  function onPaper(run) {
    const b = B(), n = R.here(run), p = Math.min(5, run.period), roll = U.rng(U.hash(run.seed + '/paper/' + run.period + '/' + n.id)), s = strength(run, p), need = toll(run, n, p, s), ev = R.startPage(run), D = run.duel;
    let cost = need * drawn(b.luck[need < 3 ? 0 : need < 7 ? 1 : 2], roll());
    const turns = Math.max(1, Math.round(drawn(b.turns[n.kind === 'boss' ? 2 : n.kind === 'detention' ? 1 : 0], roll())));
    /* pockets are emptied when it gets tight, and for a boss a little sooner */
    run.pockets.slice().sort((x, y) => (b.pockets[y] || 0) - (b.pockets[x] || 0)).forEach((id) => { if (id === 'doctorsNote' || cost < run.hearts * (n.kind === 'boss' ? 0.5 : 0.8)) return; R.unpocket(run, id); run.stats.pockets++; cost -= b.pockets[id] === undefined ? b.gain.contraband : b.pockets[id]; });
    const S = R.step(run), hurt = Math.max(0, Math.floor(cost + roll()));
    if (hurt) S.hurt(hurt, 'line');
    if (!D.over) { D.over = 'win'; D.turn = turns; D.bell = Math.max(0, D.bell - turns); D.foe.hp = 0; }
    return ev.concat(S.close());
  }

  /* ---------- trying things out ---------- */
  /* What the day would look like with one thing changed. Everything that is plain (a thing more, a grade, a level, some candy) is worked out on
     the spot; null for whatever has to be tried (after) */
  function would(run, act) {
    const t = Object.assign({}, run), put = (kind, id, out, price) => {
      const room = R.room(run, id, kind); if (price) t.candy -= price;
      if (kind === 'trinket' || kind === 'trophy') {
        if (room === 'better') t.grades = Object.assign({}, run.grades, { [id]: R.grade(run, id) + 1 }); else if (room === 'best') t.candy += Math.max(1, Math.floor(R.TUNING.price[R.TRINKETS[id].rarity] * R.TUNING.sell)); else { if (room === 'full') drop(out); t.trinkets = t.trinkets.concat(id); t.grades = Object.assign({}, run.grades, { [id]: 0 }); }
      } else if (kind === 'sheet') t.moves = Object.assign({}, run.moves, { [id]: Math.min(R.TUNING.moveMax, R.levelOf(run, id) + 1) }); else if (kind === 'sticker') t.stickers = run.stickers.concat({ id });
      else if (kind === 'contraband') { const l = run.pockets.slice(); if (room === 'full') l.splice(l.indexOf(out), 1); t.pockets = l.concat(id); } else if (kind === 'tape') t.tape = run.tape + 1;
    }, drop = (id) => { const pair = R.pairOf(run, id) || [id]; t.candy += R.priceOf(run, id); t.trinkets = run.trinkets.filter((q) => !pair.includes(q)); t.taped = run.taped.filter((q) => !q.includes(id)); };
    if (act.type === 'pass') t.candy += R.TUNING.pay.pass;
    else if (act.type === 'take') put(R.lot(run).of, act.id, act.out);
    else if (act.type === 'sell') drop(act.id);
    else if (act.type === 'stall' && act.op === 'buy') { const w = run.stall.wares[act.slot]; put(w.kind, w.id, act.out, R.stall.price(run, w.kind, w.id)); }
    else if (act.type === 'stall' && act.op === 'upgrade') { t.candy -= R.stall.price(run, 'upgrade'); t.grades = Object.assign({}, run.grades, { [act.id]: R.grade(run, act.id) + 1 }); }
    else if (act.type === 'study' && act.op === 'rest') t.hearts += R.study.view(run).rest.hearts;
    else if (act.type === 'study' && act.op === 'learn') { if (act.trinket) t.grades = Object.assign({}, run.grades, { [act.trinket]: R.grade(run, act.trinket) + 1 }); else t.moves = Object.assign({}, run.moves, { [act.move]: Math.min(R.TUNING.moveMax, R.levelOf(run, act.move) + 2) }); }
    else return null;
    return worth(t);
  }
  /* Do it on a copy and see what the day looks like. Where luck decides, it is asked with other luck, four times: nobody knows what is in the box. */
  function after(run, act, lucky) {
    let sum = 0; const n = lucky ? 4 : 1;
    for (let i = 0; i < n; i++) {
      const t = twin(run); if (lucky) t.seed = U.hash(run.seed + 'what if' + i);
      if (act) apply(t, act);
      sum += settled(t);
    }
    return sum / n;
  }
  /* whatever still has to be picked up is picked up first */
  function settled(t) {
    for (let guard = 0; guard < 6; guard++) {
      const ph = R.phase(t);
      if (ph === 'event') { R.event.leave(t); continue; }
      if (ph === 'stick') { apply(t, place(t)); continue; }
      if (ph === 'desk') {
        const q = R.lot(t); if (q.kind !== 'pick') { R.take(t); continue; }
        apply(t, top(picks(t).options, (o) => would(t, o.act)).act); continue;
      }
      break;
    }
    return worth(t);
  }

  /* ---------- the lists ---------- */
  /* What would have to go: whatever is missed least, what it brings included. A pair goes as one, so it is asked as one */
  function leaves(run) {
    const p = Math.min(5, run.period), t = twin(run), all = run.trinkets, taped = run.taped, list = R.spots(run).filter((q) => q && q.ids && R.canSell(run, q.ids[0]));
    const without = (q) => { t.trinkets = all.filter((id) => !q.ids.includes(id)); t.taped = taped.filter((x) => !q.ids.includes(x[0])); return strength(t, p) + fond(t) + B().gain.eddie * R.priceOf(run, q.ids[0]); };
    const q = top(list, without); return q ? q.ids[0] : null;
  }
  const leavesPocket = (run) => top(run.pockets, (id) => -(B().pockets[id] === undefined ? B().gain.contraband : B().pockets[id]));
  const kindOf = (run, id, of) => { const room = R.room(run, id, of); return of === 'trophy' ? ((R.TRINKETS[id] || {}).signature === run.beaten[run.beaten.length - 1] ? 'his own' : "somebody else's") : of === 'trinket' ? (room === 'better' || room === 'best' ? 'one you have' : (R.TRINKETS[id] || {}).rarity) : id; };
  function picks(run) {
    const q = R.lot(run), out = []; let least;
    q.ids.forEach((id) => {
      const room = R.room(run, id, q.of), full = room === 'full';
      if (q.of === 'sticker' && full) return;
      const act = { type: 'take', id };
      if (full) { if (least === undefined) least = q.of === 'contraband' ? leavesPocket(run) : leaves(run); if (!least) return; act.out = least; }
      out.push({ kind: kindOf(run, id, q.of), id, act });
    });
    return { of: q.of === 'trinket' ? 'pick' : q.of, options: out.concat({ kind: 'pass', act: { type: 'pass' } }) };
  }
  /* how strong you would be with that thing at that grade */
  const raised = (run, id, g) => { const t = Object.assign({}, run); t.grades = Object.assign({}, run.grades, { [id]: g }); return strength(t, Math.min(5, run.period)) + fond(t); };
  function shelf(run) {
    const v = R.stall.view(run), out = []; let least;
    v.wares.forEach((w) => {
      if (!w || !w.can) return;
      const act = { type: 'stall', op: 'buy', slot: w.slot }, of = w.kind === 'trinket' ? 'trinket' : w.kind;
      if (w.room === 'full') { if (w.kind !== 'contraband' && least === undefined) least = leaves(run); const gone = w.kind === 'contraband' ? leavesPocket(run) : least; if (!gone || (w.kind === 'trinket' && run.candy + R.priceOf(run, gone) < w.price)) return; act.out = gone; }
      out.push({ kind: 'buy ' + (w.kind === 'trinket' ? kindOf(run, w.id, of) : w.kind), id: w.id, act });
    });
    if (v.upgrade.can) { const list = v.upgrade.list.filter((x) => !x.same); if (list.length) { const id = top(list, (x) => raised(run, x.id, x.to)).id; out.push({ kind: 'upgrade', id, act: { type: 'stall', op: 'upgrade', id } }); } }
    if (v.sells.length > 1) { const x = top(v.sells, (y) => would(run, { type: 'sell', id: y.id })); out.push({ kind: 'sell', id: x.id, act: { type: 'sell', id: x.id } }); }
    if (v.shake.can && run.stall.rolls < 2) out.push({ kind: 'shake', act: { type: 'stall', op: 'shake' } });
    return { of: 'eddie', options: out.concat({ kind: 'leave it', act: { type: 'stall', op: 'leave' } }) };
  }
  function hall(run) {
    const v = R.study.view(run), out = [], p = Math.min(5, run.period);
    if (v.rest.can) out.push({ kind: 'sleep', act: { type: 'study', op: 'rest' } });
    const list = v.learn.filter((x) => !x.same);
    if (list.length) { const id = top(list, (x) => raised(run, x.id, x.to)).id; out.push({ kind: 'study a knickknack', id, act: { type: 'study', op: 'learn', trinket: id } }); }
    if (v.moves.length) { const id = top(v.moves, (x) => { const t = Object.assign({}, run, { moves: Object.assign({}, run.moves, { [x.id]: x.to }) }); return strength(t, p) + fond(t); }).id; out.push({ kind: 'study a move', id, act: { type: 'study', op: 'learn', move: id } }); }
    return { of: 'study', options: out.length ? out : [{ kind: 'leave', act: { type: 'study', op: 'leave' } }] };
  }
  function hallway(run) {
    const v = R.event.view(run), out = [];
    if (v.done !== null) return { of: 'event', options: [{ kind: 'on', act: { type: 'event', op: 'leave' } }] };
    v.choices.forEach((c) => {
      if (!c.can) return;
      const lucky = c.costs.concat(c.gives).some((e) => e.chance || (['contraband', 'sticker', 'trinket', 'move'].includes(e.kind) && !e.id));
      /* which one to give, bet or copy: the least good thing, the best move */
      let extra; if (c.needs) { if (!c.needs.ids.length) return; extra = c.needs.ids.length > 1 ? top(c.needs.ids, (id) => (c.needs.what === 'move' ? B().moves[id] : c.needs.what === 'trinket' ? -thing(run, id, R.grade(run, id), Math.min(5, run.period)) : 0)) : c.needs.ids[0]; }
      out.push({ kind: v.id + ': ' + c.key, act: extra === undefined ? { type: 'event', i: c.i } : { type: 'event', i: c.i, extra }, lucky });
    });
    return { of: 'event', options: out.length ? out : [{ kind: v.id + ': nothing', act: { type: 'event', op: 'leave' } }] };
  }
  /* on the map a room is judged by the best way that leads through it */
  function floor(run) {
    const q = stand(run); q.s += Math.min(run.tape, 2) * B().gain.tape;
    const by = {};
    routesFrom(run).forEach((w) => { const v = along(run, w, q); if (by[w[0].id] === undefined || v > by[w[0].id]) by[w[0].id] = v; });
    return { of: 'map', options: R.ways(run).map((n) => ({ kind: n.kind, id: n.kind === 'class' ? 'pays ' + n.pay : undefined, v: by[n.id], act: { type: 'walk', id: n.id } })) };
  }
  function door(run) {
    const out = [{ kind: 'sit down', act: { type: 'start' } }];
    if (R.canExcuse(run)) out.push({ kind: 'the note', act: { type: 'excuse' } });
    return { of: 'door', options: out };
  }
  const LISTS = { map: floor, page: door, desk: (run) => (R.lot(run).kind === 'pick' ? picks(run) : null), stall: shelf, study: hall, event: hallway };
  /* what there is to decide right now, or null */
  function choice(run) {
    const f = LISTS[R.phase(run)], c = f ? f(run) : null;
    if (c) { c.p = run.period; c.options.forEach((o) => { if (o.id === undefined) delete o.id; }); }
    return c;
  }

  /* where a sticker goes: on the squares that most lines cross, in a row with the ones that are there */
  const DESK = [[1, 1], [2, 2], [1, 2], [2, 1], [0, 0], [3, 3], [0, 2], [2, 0], [0, 1], [1, 0], [0, 3], [3, 0], [1, 3], [3, 1], [2, 3], [3, 2]];
  function place(run) {
    const at = DESK.find(([r, c]) => R.canStick(run, r, c));
    if (at) return { type: 'stick', r: at[0], c: at[1] };
    const p = R.stickerPage(run); for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (R.canStick(run, r, c)) return { type: 'stick', r, c };
    return null;
  }

  /* ---------- the careful one, between the fights ---------- */
  /* things that are only a matter of doing them */
  function chore(run) {
    const ph = R.phase(run);
    if (ph === 'finish') return { type: 'finish' };
    if (ph === 'stick') return place(run);
    if (ph === 'desk' && R.lot(run).kind !== 'pick') return { type: 'take' };
    if (run.pockets.includes('juiceBox') && ph === 'map' && run.heartsMax - run.hearts >= 8 && R.pocketTargets(run, 'juiceBox').length) return { type: 'pocket', id: 'juiceBox', target: {} };
    /* a strip of tape: the two you would never let go of, as soon as the case is full (or when it is the last chance) */
    if (run.tape > 0 && ['map', 'desk', 'stall', 'study'].includes(ph) && (!R.spots(run).includes(null) || run.period >= R.TUNING.periods)) {
      const p = Math.min(5, run.period), free = run.trinkets.filter((id) => R.canSell(run, id) && !R.pairOf(run, id)).sort((a, b) => thing(run, b, R.grade(run, b), p) - thing(run, a, R.grade(run, a), p));
      if (free.length > 1 && R.canTape(run, free[0], free[1])) return { type: 'tape', a: free[0], b: free[1] };
    }
    return null;
  }
  const FOND = 0.05;                            // so much less of a chance to win the day he accepts for a thing of his style
  function decide(run) {
    const c = choice(run); if (!c) return null;
    const o = c.options;
    if (o.length === 1) return o[0].act;
    if (R.bots.whim) { dice.state = U.hash('whim' + run.seed + run.stats.stops + R.phase(run) + run.candy + run.hearts + run.tv + run.desk.length + run.stall.rolls); if (dice() < R.bots.whim) return dice.pick(o).act; }
    const now = c.of === 'eddie' ? worth(run) : 0;
    return top(o, (x) => {
      if (x.v !== undefined) return x.v;
      if (x.kind === 'leave it') return now;
      if (x.kind === 'shake') return now + B().shake * (run.candy > 24 ? 1 : 0) - 0.004;
      if (x.kind === 'sit down') return 0;
      if (x.kind === 'the note') return routesFrom(run).every((w) => spare([R.here(run)].concat(w), 0)) ? 1 : -1;
      const v = would(run, x.act), kind = x.act.type === 'stall' ? (x.kind === 'upgrade' ? 'trinket' : run.stall.wares[x.act.slot].kind) : x.act.type === 'study' ? (x.act.move ? 'move' : 'trinket') : x.act.type === 'sell' ? 'trinket' : c.of === 'pick' || c.of === 'trophy' ? 'trinket' : c.of;
      const taste = R.bots.style ? FOND * (x.act.type === 'sell' ? -told(x.id, kind) : told(x.id, kind) - told(x.act.out, kind)) : 0;
      return (v === null ? after(run, x.act, x.lucky) : v) + taste;
    }).act;
  }
  function thoughtful(run) {
    const ph = R.phase(run);
    if (ph === 'victory' || ph === 'over') return null;
    if (ph === 'duel') return careful(run);
    const act = chore(run) || decide(run);
    return act && act.type === 'start' && R.bots.paper ? { type: 'paper' } : act;
  }

  /* two halves of a player, to see what decides a day: careful in the fights and dice in between, and the other way round */
  const brawler = (run) => (R.phase(run) === 'duel' ? careful(run) : chaotic(run)), planner = (run) => (R.phase(run) === 'duel' ? greedyTurn(run) : thoughtful(run));

  /* ---------- the greedy one: rarest first, always the harder room, candy is there to be spent, sleep is for others ---------- */
  function greedy(run) {
    const ph = R.phase(run);
    if (ph === 'victory' || ph === 'over') return null;
    if (ph === 'duel') return greedyTurn(run);
    const job = chore(run); if (job) return job;
    const c = choice(run), low = run.hearts < run.heartsMax * 0.3; if (!c) return null;
    const shine = (id) => RARE[(R.TRINKETS[id] || {}).rarity] * 10 + R.grade(run, id);
    const GO = { detention: low ? 0 : 9, class: 4, event: 5, eddie: run.candy > 15 ? 8 : 3, study: low ? 9 : 2, boss: 1 };
    const LIKE = {
      walk: (o) => GO[o.kind] + (o.id === 'pays trinket' ? 2 : o.id === 'pays candy' ? 1 : 0),
      take: (o) => (R.TRINKETS[o.id] ? shine(o.id) - (o.act.out ? shine(o.act.out) : 0) : 5), pass: () => 0,
      sell: () => -2, stall: (o) => (o.kind === 'upgrade' ? 14 : o.act.op === 'buy' ? (R.TRINKETS[o.id] ? shine(o.id) - (o.act.out ? shine(o.act.out) + 1 : 0) + 6 : 4) : o.kind === 'shake' ? -1 : 0),
      study: (o) => (o.kind === 'sleep' ? (low ? 9 : 0) : o.kind === 'study a knickknack' ? 5 : 3), event: (o) => -(o.act.i || 0), start: () => 1, excuse: () => 0,
    };
    return top(c.options, (o) => LIKE[o.act.type](o)).act;
  }

  /* ---------- a pencil taped to a cat ---------- */
  function chaotic(run) {
    dice.state = U.hash('cat' + run.rng + run.seed + run.taps + R.phase(run) + run.stats.stops + run.desk.length + run.candy + run.hearts + run.tv);
    const ph = R.phase(run);
    if (ph === 'victory' || ph === 'over') return null;
    if (ph === 'finish') return { type: 'finish' };
    if (ph === 'duel') {
      if (R.canStrike && R.canStrike(run) && dice() < 0.4) { const path = []; for (let k = 0; k < 5; k++) { const w = R.stroke(run, path).ways; if (!w.length || (k && dice() < 0.3)) break; path.push(dice.pick(w).id); } return { type: 'strike', path }; }
      if (choosing(run)) return { type: 'hold' };
      if (dice() < 0.15) for (const tool of tools(run)) if (dice() < 0.5) return { type: tool.type, id: tool.id, target: dice.pick(tool.tg) };
      const m = dice.pick(R.moves(run));
      return { type: 'place', r: m.r, c: m.c };
    }
    if (ph === 'stick') { const p = R.stickerPage(run); for (let guard = 0; guard < 400; guard++) { const r = dice.int(p.rows), c = dice.int(p.cols); if (R.canStick(run, r, c)) return { type: 'stick', r, c }; } return place(run); }
    if (ph === 'desk' && R.lot(run).kind !== 'pick') return { type: 'take' };
    if (ph !== 'event' && ph !== 'page' && dice() < 0.03) { const all = run.trinkets.filter((id) => R.canSell(run, id)); if (all.length) return { type: 'sell', id: dice.pick(all) }; }
    if (ph !== 'event' && run.tape && dice() < 0.3 && run.trinkets.length > 1) { const [a, b] = dice.shuffle(run.trinkets.slice()); if (R.canTape(run, a, b)) return { type: 'tape', a, b }; }
    return dice.pick(choice(run).options).act;
  }

  /* ---------- doing it ---------- */
  function apply(run, a) {
    if (!a) return [];
    switch (a.type) {
      case 'place': return R.place(run, a.r, a.c);
      case 'gadget': return R.gadget(run, a.id, a.target);
      case 'pocket': return R.usePocket(run, a.id, a.target);
      case 'strike': return R.strike(run, a.path);
      case 'hold': return R.hold(run);
      case 'start': return R.startPage(run);
      case 'paper': return onPaper(run);
      case 'excuse': return R.excuse(run);
      case 'finish': { const f = R.finishPage(run); return f ? f.events : []; }
      case 'walk': return R.walk(run, a.id);
      case 'take': return R.take(run, a.id, { out: a.out });
      case 'pass': return R.pass(run);
      case 'stick': return R.stick(run, a.r, a.c);
      case 'sell': return R.sell(run, a.id);
      case 'tape': return R.tapeUp(run, a.a, a.b);
      case 'stall': return a.op === 'buy' ? R.stall.buy(run, a.slot, { out: a.out }) : a.op === 'upgrade' ? R.stall.upgrade(run, a.id) : a.op === 'shake' ? R.stall.shake(run) : R.stall.leave(run);
      case 'study': return a.op === 'rest' ? R.study.rest(run) : a.op === 'learn' ? R.study.learn(run, a.trinket ? { trinket: a.trinket } : { move: a.move }) : R.study.leave(run);
      case 'event': return a.op === 'leave' ? R.event.leave(run) : R.event.choose(run, a.i, a.extra);
    }
    return [];
  }

  R.bots = { thoughtful, greedy, chaotic, brawler, planner, apply, choice, after, would, worth, strength, careful, greedyTurn, stand, toll, thing, WAY, style: null, whim: 0, paper: false, MIXES: [['strike', 'double'], ['long', 'angles'], ['thief', 'show'], ['sweet', 'sore']] };

  /* ====================================================================================================== THE BOOK
     grows, earns, typical: what a single fight cannot show, see daylong(); not learned, measured by hand (24 Dec), --teach leaves them alone
     things: how much of the price of a fight each knickknack takes off, early and late in the day · rarity: the same for one nobody has met yet
     luck, turns: how that is spread, cheap fights, middling ones and dear ones, for fights on paper · at hp hpAt os solo boss people bosses: what a fight costs, see toll() · usual: how strong people usually are at the start of a period · start: how a day looks from there */
  R.bots.BOOK = /* BOOK */ {
    things: {
      sharpener: [0.037,-0.01,-0.009], gluestick: [-0.064,0.091,0.051], sash: [0.058,0.063,0.021], straightedge: [0.108,0.062,0.023], cornerTabs: [0.044,0.077,-0.013],
      bullseye: [0.01,0.002,-0.012], paperclip: [-0.026,0.094,0.017], stickerStar: [-0.004,0.024,0.031], apple: [0.012,0.029,0.008], looseChange: [-0.021,-0.009,-0.007],
      gum: [-0.023,0.043,0.017], ribbon: [0.099,0.039,0.013], candyWrapper: [0.004,0.023,0.018], stopwatch: [-0.05,-0.043,0.04], bandaid: [0.183,0.089,0.03],
      warmup: [0,0.049,-0.004], whoopee: [-0.01,0.127,-0.009], fork: [0.125,0.041,0.012], eraser: [0.334,0.216,0.076], magnet: [0.133,0.063,0.002],
      compass: [0.232,0.086,0.039], candycane: [-0.014,0.093,0.01], ballpoint: [0.073,0.068,-0.015], inkwell: [0.078,0.103,0.027], carbon: [0.17,0.092,0.051],
      laminator: [0.012,-0.041,0.038], toothFairy: [0.023,0.013,0.02], vendingKey: [0.045,0.084,0.023], piggyBank: [0.198,0.073,0.055], seatingChart: [0.043,0.028,0.006],
      firecracker: [0.051,-0.004,-0.01], lunchMoney: [-0.034,-0.016,0.024], goldChart: [0.083,0.027,0.032], chalkDust: [0.073,0.088,0.01], studyGuide: [0.078,0.023,0.022],
      stamp: [0.109,0.066,0.075], fountainPen: [0.135,0.163,0.098], ruler: [0.089,0.005,0.007], mirrorTape: [0.228,0.258,0.076], cheatSheet: [0.174,0.133,0.061],
      mathQuiz: [0.158,0.011,0.064], allowance: [-0.023,0.009,0.027], detentionSlip: [0.231,0.204,0.058], couponBook: [0.195,0.014,0.044], tutor: [0.058,0.019,0.008],
      megaphone: [0.085,0.034,0.061], permanentMarker: [0.036,0.043,0.05], reportCard: [0.048,0.028,0.029], dominoes: [0.174,0.152,0.067], extraCredit: [0.142,0.162,0.054],
      skippingStone: [0.156,0.11,0.053], mathTest: [0.052,0.026,0.047], connectDots: [0.14,0.104,0.01], principalsPhone: [0.267,0.075,0.016], redPen: [0.119,-0.019,0.004],
      bleeder: [-0.047,0.023,0.033], photocopier: [0.076,0.054,0.048], bicorneHat: [0.189,0.074,0.063], stolenThunder: [0.244,0.231,0.101], beanstalk: [0.174,0.16,0.065],
      newtonsApple: [0.115,0.017,0.033], flask: [0.28,0.188,0.083], infinitySign: [0.162,0.112,0.021], mastersBrush: [0.355,0.211,0.072], metronome: [0.068,0.03,0.017],
      dodgeball: [0.03,-0.066,0.03], mysteryMeat: [0.263,0.119,0.051], pangaea: [0.128,0.129,0.053], pocketVoid: [0.22,0.08,0.046], ravenQuill: [0.163,0.073,0.004],
      twoFaces: [0.212,0.101,0.112], ctrlV: [0.215,0.257,0.056], skeletonKey: [0.165,0.12,0.034],
    },
    grows: { goldChart: ["goldChart","press",1.1,5.5,1], stickerStar: ["star","ink",4.2,11,0.5], permanentMarker: ["marker","ink",1.3,9,1], reportCard: ["reportCard","ink",2.5,12,1], ruler: ["ruler","press",0,1.5,0.5], redPen: ["","strength",0.012,0.035], tutor: ["","strength",0.02,0.05] },
    earns: { toothFairy: 5.5, allowance: 2.1, lunchMoney: 0.9, looseChange: 0.4 },
    typical: { press: [5,9,12,19,23], ink: [15,18,20,22,28] },
    rarity: [0.044,0.056,0.102,0.146],
    gradeBy: [0.007,0.032,0.051,0.047],
    told: 0.12,
    fit: 0.008,
    purse: -0.007,
    moves: { straight: -0.002, slant: 0.017, long: 0.039, double: 0.056, strike: 0.005, steal: 0.035 },
    stickers: { goldStar: 0.072, smiley: 0.002, wetSpot: 0.02, skunk: 0.009, dino: 0.022, unicorn: 0.046, rainbow: 0.058, cupcake: 0.089 },
    sticker: 0.04,
    pockets: { juiceBox: 7.9, stinkBomb: 0.8, whiteOut: 0.7, energyDrink: 1.9, waterBalloon: 2.9, paperPlane: 0.9, highlighter: 1.3, popRocks: 0.5, loadedDie: 0.6, doctorsNote: 4.8 },
    kits: { backpack: -0.128, grandpa: 0.091, frog: -0.009, cast: -0.135, brother: 0.091, toolbox: 0.004, halloween: -0.044, cold: -0.05, twin: 0.254, shoebox: 0.005, nothing: -0.11, note: 0.028 },
    at: [-0.196,0.386,0.927,1.374,1.109],
    hp: 0.185,
    hpAt: [1600,7000,57000,440000,550000],
    os: 0.554,
    solo: [-0.168,-0.026,-0.14,-0.37,-0.163],
    boss: [0.772,0.605,0.353,0.199,0.475],
    people: { art: 0.95, astronomy: 1.05, biology: 0.98, brick: 1.3, chemistry: 0.87, computers: 0.82, drama: 1.2, geography: 1.14, grout: 1.38, gwen: 1.23, gym: 1.11, history: 1.08, kyle: 0.95, literature: 0.85, lunch: 0.89, math: 1.08, moe: 0.51, music: 1.04, myth: 1.24, nibbles: 1.19, percy: 1.11, physics: 0.88, twins: 0.58 },
    bosses: { art: 0.93, astronomy: 1, biology: 0.85, chemistry: 1, computers: 1, drama: 1, geography: 1.01, gym: 1.03, history: 1.07, literature: 0.98, lunch: 1.11, math: 0.96, music: 1, myth: 1.12, physics: 1.12, principal: 1.01 },
    fear: [1.49,0.52],
    luck: [[0,0,0,0,0,0,0,0,1.62,2.11,2.38,3.19,3.7],[0,0,0,0,0,0.65,0.8,0.95,1.23,1.51,1.86,2.31,3.69],[0,0,0.43,0.6,0.74,0.85,0.97,1.07,1.2,1.35,1.54,1.85,2.39]],
    turns: [[2,3,4,6,7,9,15],[2,4,5,7,9,11,18],[3,6,8,10,11,14,20]],
    usual: [-0.005,0.487,0.864,1.247,1.645],
    start: [[-1.96,1.03,2.37,-0.02,1.02],[-1.92,1.84,3.42,-0.14,1.1],[-1.35,2.16,3.45,-0.17,1.07],[0.09,1.83,3.81,0.43,1.14]],
    gain: { sheet: 0.044, sticker: 0.059, contraband: 2.2, common: [0.068,0.065,0.056,0.07], detention: [0.162,0.145,0.126,0.114], trophy: 0.203, event: [0.019,0.086,0.591], eddie: 0.004, study: 0.06, tape: 0.06, full: 0.45 },
    nap: 1,
    shake: 0.003,
  } /* END OF THE BOOK */;
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

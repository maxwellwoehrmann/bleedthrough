/* TIC TAC GO — what the bosses leave behind. Sixteen of them, one power each, and it is the one they have just used on you. How a knickknack is written: the head of trinkets.js.

     you tap it        Bicorne Hat, Stolen Thunder, Master's Brush, Dodgeball, Two-Faced Mask, CTRL+V
     every HOLD        Beanstalk, Metronome
     every GO!         Newton's Apple, Philosopher's Flask, Infinity Sign
     always            Mystery Meat, Pangaea, Pocket Void, Raven's Quill, Skeleton Key

   An X more is worth more than the one before it, because lines grow and cross. So whatever writes many of them at once does it once a fight, and a better grade writes more of them, not more often.
   Whoever has to choose a square for you (riders, apples, stalks) chooses the best one: you can not aim them, so they aim for you. `better` says which one that is, and there is no luck in it.
   Every one of them has a show of its own (src/gfx/feats.js): { t: 'feat', id, cells, ... } says so, and it is said before anything that comes of it.
   What they remember of a fight lies in S.D.mem under their own name. `signature` is the boss it comes from. */
(function (BT) {
  'use strict';
  const R = BT.Rules, { up } = R.values4, mythical = R.knack('mythical');
  /* what is locked, and who has it: every boss his own. Not the principal: his key is given and never found */
  R.LOCKS = {}; const trophy = (from, t) => { t.signature = from; if (from !== 'principal') R.LOCKS[t.id] = from; return mythical(t); };
  const feat = (S, t, o) => S.emit(Object.assign({ t: 'feat', id: t.id }, o));      // the show it puts on
  /* whoever finds his squares one by one: it is told before all of them, but only when the last one is known. What has been told is never changed */
  const found = (S, t, text) => { S.pop(t.id, text); const cells = [], last = S.sim ? null : S.ev[S.ev.length - 1]; return { cells, end() { if (last) S.ev.splice(S.ev.indexOf(last) + 1, 0, { t: 'feat', id: t.id, cells }); } }; };
  const at = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, near = (S, c) => S.G.near[c.i].map((i) => S.D.cells[i]);
  const WAY = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] }, on = (S, c, w, n) => S.at({ r: c.r + w[0] * n, c: c.c + w[1] * n });
  /* may an X go there? Those who ride over O's do not mind one */
  const room = (c, over) => free(c) || (!!over && !!c && c.m === 'O');
  /* how much good one more X does you on this square: the lines it would make or stretch, the twos it would start, and a little for soaked paper */
  function better(S, c) {
    const mine = (q) => !!q && S.mine(q); let v = c.soak * 2;
    for (const k in WAY) { let a = 0, b = 0; while (mine(on(S, c, WAY[k], a + 1))) a++; while (mine(on(S, c, WAY[k], -b - 1))) b++; if (a + b > 1) v += 60 * (R.presses(a + b + 1) - Math.max(R.presses(a), R.presses(b))) + 20; }
    for (const t of S.G.thru[c.i]) { let x = 0, dead = false; for (const j of t) if (j !== c.i) { const q = S.D.cells[j]; if (mine(q)) x++; else if (q.m === 'O' || q.shut) dead = true; } if (!dead) v += x === 1 ? 8 : x ? 0 : 1; }
    return v;
  }
  const best = (S, list, more) => { let out = null, top = -1; for (const c of list) { const v = better(S, c) + (more ? more(c) : 0); if (v > top) { top = v; out = c; } } return out; };
  /* it writes an X, on top of an O if there is one */
  const write = (S, c, id) => { const o = c.m === 'O'; if (o) S.rub([c], id); if (!S.put(c, 'x', id)) return false; if (o) S.fire('robbed', c); return true; };

  /* ============================================================ you tap it */
  /* Napoleon's cavalry, on your side for once. They stop where they make the longest row with each other and with what stands there already. q: { row } or { col } */
  const field = (S, q) => S.D.cells.filter((c) => (q.row !== undefined ? c.r === q.row : c.c === q.col));
  function riders(S, t, q) {
    const F = field(S, q), L = F.filter((c) => room(c, t.v.over)), n = t.v.n; if (L.length <= n) return L; let out = L, top = -1;
    const own = F.map((c) => S.mine(c)), long = (set) => { let run = 0, far = 0; F.forEach((c, k) => { run = own[k] || set.includes(c) ? run + 1 : 0; far = Math.max(far, run); }); return far; };
    const ride = (from, set) => { if (set.length === n) { const v = long(set) * 1000 + set.reduce((a, c) => a + better(S, c), 0); if (v > top) { top = v; out = set; } return; } for (let k = from; k < L.length; k++) ride(k + 1, set.concat(L[k])); }; ride(0, []); return out;
  }
  trophy('history', {
    id: 'bicorneHat', name: 'Bicorne Hat', styles: ['long', 'stamp'], target: 'line', values: { uses: up(1, 1, 1, 1), n: up(4, 9, 9, 9), over: up(0, 0, 1, 1), ink: up(0, 0, 15, 35) }, flavor: 'Left, right, left, and be back for lunch.',
    text: (v) => `${R.often(v.uses)}: ${v.n < 9 ? v.n + " extra X's ride into" : v.ink ? `extra X's with ${10 + v.ink} INK fill` : "extra X's fill"} a ${v.n < 9 ? '' : 'whole '}row or column you choose${v.over ? ", O's or not" : ''}.`,
    aim(S, t) { const { rows, cols } = S.D.size, L = []; for (let row = 0; row < rows; row++) L.push({ row }); for (let col = 0; col < cols; col++) L.push({ col }); return L.filter((q) => field(S, q).some((c) => room(c, t.v.over))); }, use(S, t, q) { const L = riders(S, t, q); feat(S, t, { row: q.row, col: q.col, cells: L.map(at) }); L.forEach((c) => { if (write(S, c, t.id) && c.m === 'X') c.up += t.v.ink; }); },
  });

  /* It waits for the next X your own hand writes, and strikes from there */
  const SLANT = [[[1, 1], [-1, -1]], [[1, -1], [-1, 1]]];
  function bolts(S, t, c) {
    return SLANT.flatMap((pair) => pair.flatMap((w) => { const L = []; for (let n = 1, q; n <= t.v.far && (q = on(S, c, w, n)) && !q.shut; n++) if (room(q, t.v.over)) L.push(q); return L; }));
  }
  trophy('myth', {
    id: 'stolenThunder', name: 'Stolen Thunder', styles: ['cross', 'stamp'], values: { uses: up(1, 1, 1, 1), over: up(0, 0, 0, 1), far: up(1, 1, 9, 9), ink: up(0, 5, 5, 10) }, order: 60, flavor: 'Zeus is still looking for it.',
    text: (v) => `${R.often(v.uses)}: your next X strikes ${v.far > 1 ? '' : '4 '}extra X's${v.ink ? ` with ${10 + v.ink} INK` : ''} ${v.far > 1 ? 'on both slanted lines' : 'slanted next to it'}${v.over ? ", O's or not" : ''}.`,
    aim: (S) => (S.D.mem.stolenThunder || S.D.choosing || !S.open('X').length ? [] : [{}]), use(S) { S.D.mem.stolenThunder = 1; }, tag: (run) => (run.duel && run.duel.mem.stolenThunder ? '!' : null),
    wrote(S, t, c, src) { if (src !== 'hand' || !S.D.mem.stolenThunder) return; S.D.mem.stolenThunder = 0; const L = bolts(S, t, c); S.pop(t.id, undefined, at(c)); feat(S, t, { at: at(c), cells: L.map(at) }); L.forEach((q) => { if (write(S, q, t.id) && q.m === 'X') q.up += t.v.ink; }); },
  });

  trophy('art', {
    id: 'mastersBrush', name: "Master's Brush", styles: ['thief'], target: 'o', values: { uses: up(2, 3, 4, 6) }, flavor: 'It is not vandalism if it is framed.',
    text: (v) => `${R.often(v.uses)}: paint over an O. It is your X now.`,
    aim: (S) => S.D.cells.filter((c) => c.m === 'O').map(at), use(S, t, q) { feat(S, t, { cells: [at(q)] }); S.flip([S.at(q)], 'X', t.id); },
  });

  /* Line up! From the left, one ball for every row */
  const struck = (S, t) => { const rows = {}; return S.D.cells.filter((c) => c.m === 'O' && (t.v.all || !rows[c.r]) && (rows[c.r] = true)); };
  trophy('gym', {
    id: 'dodgeball', name: 'Dodgeball', styles: ['thief'], values: { uses: up(2, 3, 4, 5), press: up(3, 3, 3, 4), all: up(0, 0, 0, 1) }, flavor: 'For once, nobody gets picked last.',
    text: (v) => `${R.often(v.uses)}: balls knock ${v.all ? 'every O off the page' : 'the first O out of every row'}. Next GO!: +${v.press} PRESS for each.`,
    aim: (S, t) => (struck(S, t).length ? [{}] : []), use(S, t) { const L = struck(S, t); feat(S, t, { cells: L.map(at), all: !!t.v.all }); S.D.mem.dodgeball = (S.D.mem.dodgeball || 0) + S.rub(L, t.id); },
    press: (S, t, x) => (x.k ? 0 : (S.D.mem.dodgeball || 0) * t.v.press), went(S) { S.D.mem.dodgeball = 0; }, tag: (run, v) => (run.duel && run.duel.mem.dodgeball ? '+' + run.duel.mem.dodgeball * v.press : null),
  });

  /* It lasts as long as your turn does. When they write, an O is an O again */
  const masked = (S) => !!S.D.mem.twoFaces, off = (S) => { S.D.mem.twoFaces = 0; };
  trophy('drama', {
    id: 'twoFaces', name: 'Two-Faced Mask', styles: ['thief', 'cross'], values: { uses: up(1, 1, 2, 2), ink: up(20, 40, 40, 70) }, flavor: 'One is smiling. Neither means it.',
    text: (v) => `${R.often(v.uses)}: for one turn all their O's count as X's${v.ink > 10 ? ` with ${v.ink} INK` : ''}.`,
    aim: (S) => (masked(S) || !S.D.cells.some((c) => c.m === 'O') ? [] : [{}]), use(S, t) { S.D.mem.twoFaces = 1; feat(S, t, { cells: S.D.cells.filter((c) => c.m === 'O').map(at) }); },
    counts: (S, t, c) => c.m === 'O' && masked(S), ink: (S, t, c) => (c.m === 'O' && masked(S) ? t.v.ink : 0), held: off, went: off, turn: off, tag: (run) => (run.duel && run.duel.mem.twoFaces ? '!' : null),
  });

  /* A copy of your last attack, chain and all: [square, kind] */
  trophy('computers', {
    id: 'ctrlV', name: 'CTRL+V', styles: ['soak', 'quick'], values: { uses: up(1, 1, 1, 1), all: up(0, 1, 1, 1), ink: up(0, 0, 20, 50) }, flavor: 'Technically a citation.',
    text: (v) => `${R.often(v.uses)}: ${v.all ? 'all lines of your last GO! are' : 'the longest line of your last GO! is'} back where there is room${v.ink ? `, with ${v.ink} more INK` : ''}.`,
    cleared(S, t, x) { const m = S.D.mem; if (!x.k || !m.ctrlV) m.ctrlV = []; else if (!t.v.all) return; const l = t.v.all ? null : x.lines.reduce((a, b) => (b.i.length > a.i.length ? b : a)); x.went.forEach((q) => { if (l && !l.i.includes(q.c.i)) return; if (!m.ctrlV.some((a) => a[0] === q.c.i)) m.ctrlV.push([q.c.i, q.k]); }); },
    aim: (S) => ((S.D.mem.ctrlV || []).some((a) => free(S.D.cells[a[0]])) ? [{}] : []),
    use(S, t) { feat(S, t, { cells: S.D.mem.ctrlV.map((a) => S.D.cells[a[0]]).filter(free).map(at) }); S.D.mem.ctrlV.forEach(([i, k]) => { const c = S.D.cells[i]; if (free(c) && S.put(c, (R.MARKS[k] || {}).rarity ? k : 'x', t.id) && c.m === 'X') c.up += t.v.ink; }); },
  });

  /* ============================================================ every HOLD */
  /* the squares at both ends of a line. A line that goes round the edge of the page has them on the other side */
  function ends(S, l) { const w = WAY[l.dir], { rows, cols } = S.D.size, C = S.D.cells, wrap = S.shapes('X').wrap, m = (x, k) => ((x % k) + k) % k, go = (c, n) => S.at(wrap ? { r: m(c.r + w[0] * n, rows), c: m(c.c + w[1] * n, cols) } : { r: c.r + w[0] * n, c: c.c + w[1] * n }); return w ? [go(C[l.i[0]], -1), go(C[l.i[l.i.length - 1]], 1)] : []; }
  trophy('biology', {
    id: 'beanstalk', name: 'Beanstalk', styles: ['hold', 'long', 'lit'], values: { both: up(0, 1, 1, 1), over: up(0, 0, 1, 1), far: up(1, 1, 1, 9) }, order: 40, flavor: 'Traded the family cow for it. Worth it.',
    text: (v) => (v.far > 1 ? "Every HOLD: each lit line grows extra X's from edge to edge, right over O's." : `Every HOLD: each lit line grows an extra X${v.both ? ' at both ends' : ''}${v.over ? ", right over O's" : ''}.`),
    /* One X for a square, and that was it: with Newton the X falls down, and the square is free again. The stalk stops there, or it would go on writing until the column below is full (and what falls down makes new lines, and those grow as well: the whole page) */
    held(S, t) { let f = null; const had = new Set(), here = (c) => room(c, t.v.over) && !(free(c) && had.has(c)); for (let k = 0; k < t.v.far; k++) { let grew = 0; for (const l of S.rows('X')) { let E = ends(S, l).filter(here); if (!t.v.both && E.length > 1) E = [best(S, E)]; E.forEach((c) => { if (!here(c)) return; had.add(c); if (!f) f = found(S, t); f.cells.push(at(c)); if (write(S, c, t.id)) grew++; }); } if (!grew) break; } if (f) f.end(); },
  });

  /* Nothing goes off, it is only counted (how: 'look'), so no mark may think it has. But a hit is a hit: they lose a turn, not twice in a row (S.daze) */
  trophy('music', {
    id: 'metronome', name: 'Metronome', styles: ['hold'], values: { p: up(40, 60, 120, 220) }, order: 70, flavor: 'It has never been wrong. It was always Ben.',
    text: (v) => `Every HOLD hits them too, ${v.p}% as hard as GO!, and they are too dizzy to write.`,
    held(S, t) { const L = S.rows('X'); if (!L.length || S.D.over) return; const x = S.count({ k: 0, held: S.D.held, how: 'look', lines: L }); S.pop(t.id); feat(S, t, { beat: S.D.held }); S.hit(x.damage * t.v.p / 100, 0, t.id); if (!S.D.over) S.daze(); },
  });

  /* ============================================================ every GO! */
  /* Down a column until something is in the way. An O is no way to stop an apple */
  function lands(S, col) { let to = null; for (let r = 0; r < S.D.size.rows; r++) { const c = S.at({ r, c: col }); if (c.shut || c.m === 'X') break; to = c; if (c.m === 'O') break; } return to; }
  trophy('physics', {
    id: 'newtonsApple', name: "Newton's Apple", styles: ['quick', 'stamp'], values: { n: up(3, 4, 5, 5), ink: up(0, 0, 0, 10) }, order: 50, flavor: 'It was aiming.',
    text: (v) => `After every GO! ${v.n} extra X's${v.ink ? ` with ${10 + v.ink} INK` : ''} fall from the top and squash the O's they land on.`,
    cleared(S, t, x) { if (x.k) return; let f = null; const used = new Set(), cols = S.D.size.cols; for (let n = 0; n < t.v.n && n < cols; n++) { const L = []; for (let k = 0; k < cols; k++) if (!used.has(k)) L.push(lands(S, k)); const c = best(S, L.filter((q) => q), (q) => (q.m === 'O' ? 12 : 0)); if (!c) break; used.add(c.c); if (!f) f = found(S, t, 'bonk'); f.cells.push(at(c)); if (write(S, c, t.id) && c.m === 'X') c.up += t.v.ink; } if (f) f.end(); },
  });

  /* Before anything is counted: so they go off with the rest, and the button knows it. And before anybody else blows them away */
  trophy('chemistry', {
    id: 'flask', name: "Philosopher's Flask", styles: ['thief', 'cross'], values: { n: up(2, 3, 99, 99), ink: up(0, 0, 0, 20), far: up(0, 0, 0, 1) }, order: -5, flavor: 'Turns lead into gold and gold into detention.',
    text: (v) => `Every GO! turns ${v.far ? 'every O on the page into an X' : `${v.n > 9 ? 'all' : v.n} O's next to your lit lines into X's`}${v.ink ? ` with ${10 + v.ink} INK` : ''}, right before it hits.`,
    going(S, t, x) { const C = S.D.cells, L = (t.v.far ? C : [...new Set(x.lines.flatMap((l) => l.i).flatMap((i) => S.G.near[i]))].map((i) => C[i])).filter((c) => c.m === 'O'), pick = []; while (L.length && pick.length < t.v.n) { const c = best(S, L); L.splice(L.indexOf(c), 1); pick.push(c); } if (!pick.length) return; S.pop(t.id, 'fizz'); feat(S, t, { cells: pick.map(at) }); S.flip(pick, 'X', t.id); if (t.v.ink) pick.forEach((c) => { if (c.m === 'X') c.up += t.v.ink; }); },
  });

  /* the whole attack once more, chain and all, as often as it says. No line goes off again, so nothing soaks and nothing comes back */
  trophy('math', {
    id: 'infinitySign', name: 'Infinity Sign', styles: ['quick'], values: { n: up(2, 3, 5, 8) }, order: 90, flavor: 'An eight that finally lay down.',
    text: (v) => `Every GO! hits them ${v.n < 3 ? 'twice' : v.n + ' times'}.`,
    went(S, t, x) { if (!S.D.over) feat(S, t, { n: t.v.n - 1 }); for (let n = 1; n < t.v.n && !S.D.over && !S.rose; n++) { S.pop(t.id); S.hit(x.sum, 0, t.id); } },
  });

  /* ============================================================ always */
  /* What she serves lies on the shelf without a slot (D.ghosts), at a grade of its own (D.served). Nothing you have to tap, there is no slot to tap it in, and no copier with nothing beside it */
  trophy('lunch', {
    id: 'mysteryMeat', name: 'Mystery Meat', styles: [], values: { g: up(1, 2, 3, 3), n: up(1, 1, 1, 2) }, order: -9, flavor: 'Do not ask. She will tell you.',
    text: (v) => `Every fight she serves you ${v.n > 1 ? "two rare knickknacks" : 'a rare knickknack'} at grade ${R.GRADES[v.g]}. You never know ${v.n > 1 ? 'which' : 'which one'}.`,
    fightStart(S, t) {
      const D = S.D, L = R.pool('rare').filter((id) => !S.run.trinkets.includes(id) && R.TRINKETS[id].kind === 'passive' && id !== 'photocopier' && !(R.TRINKETS[id].first > D.size.cols));
      const served = S.rng.shuffle(L).slice(0, t.v.n); if (served.length) feat(S, t, { served }); served.forEach((id) => { D.served = Object.assign({}, D.served, { [id]: t.v.g }); D.ghosts = D.ghosts.concat(id); S.pop(t.id, R.TRINKETS[id].name, { served: id }); const q = S.shelf.byId[id]; if (q && q.def.fightStart) q.def.fightStart(S, q); });
    },
  });

  /* does this line leave the page and come in again? Then it goes back somewhere. A long step alone is only a square that was skipped, and a shape goes nowhere */
  const across = (S, l) => { const w = WAY[l.dir]; return !!w && l.i.some((i, j) => { if (!j) return false; const a = S.D.cells[i], b = S.D.cells[l.i[j - 1]]; return (a.r - b.r) * w[0] < 0 || (a.c - b.c) * w[1] < 0; }); };
  trophy('geography', {
    id: 'pangaea', name: 'Pangaea', styles: ['long', 'cross'], first: 5, values: { press: up(4, 8, 15, 25) }, flavor: 'It was all one desk once.',
    text: (v) => `Lines run off the page and come in on the other side: +${v.press} PRESS for each.`,
    shapes(S, t, o) { o.wrap = true; }, linePress: (S, t, l) => (across(S, l) ? t.v.press : 0),
    lit(S, t, fresh) { const l = !S.blowing && fresh.find((q) => across(S, q)); if (l) feat(S, t, { way: l.dir }); },
  });

  /* One hole, never two: with two of them side by side every X is a line of three. It is no mark, so it never leaves, and its paper gets soaked like any other.
     Whatever somebody pushes into it is gone, and it is a hole again. (The principal may say NO to it before the page lies there: so it asks every time where the middle is) */
  const inHole = (S, c) => c.i === S.D.mem.pocketVoid;
  function dig(S, t) { const D = S.D, { rows, cols } = D.size, c = S.at({ r: (rows - 1) >> 1, c: (cols - 1) >> 1 }); D.mem.pocketVoid = c.i; const L = (c.m ? [c] : []).concat(t.v.eat ? near(S, c).filter((q) => q.m === 'O') : []); const old = !!c.shut && c.why === 'void'; if (L.length || !old) feat(S, t, { at: at(c), how: old ? 'gulp' : 'dig', cells: L.map(at) }); if (L.length) { S.pop(t.id, 'gulp', at(c)); S.rub(L, t.id); } if (old) return; c.shut = 0; S.shut([c], 'void'); }
  trophy('astronomy', {
    id: 'pocketVoid', name: 'Pocket Void', styles: ['quick', 'cross'], values: { ink: up(20, 45, 80, 140), eat: up(0, 0, 0, 1) }, flavor: 'Lint, a button, the end of light.',
    text: (v) => `A hole in the middle of the page counts as your X${v.ink > 10 ? `, with ${v.ink} INK` : ''}.${v.eat ? " O's next to it fall in." : ' Nobody writes there.'}`,
    page: dig, turn: dig,
    counts: (S, t, c) => inHole(S, c), ink: (S, t, c) => (inHole(S, c) ? t.v.ink : 0), his(S, t, c) { if (t.v.eat && c.m === 'O' && near(S, c).some((q) => inHole(S, q))) { S.pop(t.id, 'gulp', at(c)); feat(S, t, { at: at(S.D.cells[S.D.mem.pocketVoid]), how: 'gulp', cells: [at(c)] }); S.rub([c], t.id); } },
  });

  trophy('literature', {
    id: 'ravenQuill', name: "Raven's Quill", styles: ['soak', 'quick'], values: { ink: up(50, 90, 150, 300) }, flavor: 'It was a dark and stormy page. This is the second draft.',
    text: (v) => `They never write on a soaked square, and your X's there have ${v.ink} more INK.`,
    shuns: (S, t, c) => c.soak > 0, ink: (S, t, c) => (c.soak > 0 ? t.v.ink : 0), wrote(S, t, c, src) { if (src === 'hand' && c.soak > 0) feat(S, t, { at: at(c) }); },
  });

  /* The key, broken and whole. free: it hangs on a string round your neck and takes no slot. Nobody buys it and nothing is taped to it */
  const turns = (v) => `Every gadget works ${v.n > 1 ? v.n + ' more times' : 'one more time'} in every fight.`;
  function turn(S, t) { const L = Object.keys(S.D.charges); L.forEach((id) => { S.D.charges[id] += t.v.n; }); if (L.length) { feat(S, t, { ids: L }); S.pop(t.id, '+' + t.v.n); } }
  trophy('principal', {
    id: 'brokenKey', name: 'Broken Skeleton Key', styles: [], free: true, values: { n: up(1, 2, 3, 5) }, order: -20, flavor: 'A broken key. Maybe it can be fixed?', text: turns, fightStart: turn,
  });
  /* the same one, whole again (run.js, mendKey). Nobody has it to give: one has to make it */
  trophy('principal', {
    id: 'skeletonKey', name: 'Skeleton Key', styles: [], free: true, values: { n: up(2, 3, 5, 8) }, order: -20, flavor: 'Opens every door in the building. Including that one.', text: turns, fightStart: turn,
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* TIC TAC GO — knickknacks: the ones for HOLD and for long lines. How one is written: the head of trinkets.js.
     HOLD    you give them a turn and want something for it. Every HOLD loads a thing (Egg Timer, Marble Jar, Volcano, Thermos), two things soften what they do with that turn (Laminator: they block you, Gum: they hit you),
             and with the Hall Pass they do not get it at all. All of them ask the same hook (held), and a hall pass is a HOLD like any other: so whatever a HOLD loads, it loads
     LONG    a four is three times a three, a five twice a four. Some of them make a line longer (Straightedge, Fountain Pen, Skipping Stone, Bookends), some pay for it (Ruler, High Five), and the Rubber Band lies about it.
             They only look at len, the length a line counts as (R.lines in page.js): so a square, a band or somebody's trick that says "this is a five" is a five for all of them
   What one of them has to remember of a fight lies in S.D.mem under its own name. */
(function (BT) {
  'use strict';
  const R = BT.Rules, W = R.WORDS || {}, { up } = R.values4;
  /* plain: the second sentence on its card, how you use it (R.WORDS.plainOf) */
  const [common, uncommon, rare, mythical] = R.TUNING.rarity.map((k) => (t) => { if (W.plain) W.plain.trinket[t.id] = t.plain; return R.knack(k)(t); });
  const has = (S, t, k) => (S.D.mem[t.id] || {})[k] || 0, put = (S, t, k, v) => { S.D.mem[t.id] = Object.assign({}, S.D.mem[t.id], { [k]: v }); }, one = (S, t) => put(S, t, 'n', has(S, t, 'n') + 1), none = (S, t) => { if (has(S, t, 'n')) put(S, t, 'n', 0); };
  const now = (run) => (run && run.duel && !run.duel.over ? run.duel : null), seen = (run, id) => { const D = now(run); return (D && (D.mem[id] || {}).n) || 0; }, left = (id) => (run, v) => (now(run) && v.n < 99 ? Math.max(0, v.n - seen(run, id)) : null);
  const at = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, WAY = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] }, WAYS = Object.values(WAY);
  /* the square n steps from c in one direction. If your lines run off the page and come in again on the other side, so does this */
  const from = (S) => { const { rows, cols } = S.D.size, m = (x, k) => ((x % k) + k) % k, wrap = S.shapes('X').wrap; return (c, w, n) => { const r = c.r + w[0] * n, k = c.c + w[1] * n; return S.at(wrap ? { r: m(r, rows), c: m(k, cols) } : { r, c: k }); }; };
  /* the next mark out of your pencil case, and there are always two behind it */
  const next = (S) => { const D = S.D, k = D.bag.shift() || 'x'; while (D.bag.length < 2) D.bag.push(...S.rng.shuffle(S.run.marks.slice())); return k; };

  /* ============================================================ HOLD */
  /* HOLD, and it is still your turn. The mark is in your hand before you hold: that is how the engine (keep) and everybody else knows that they are not going to write now */
  common({ id: 'hallPass', name: 'Hall Pass', styles: ['hold', 'long'], values: { uses: up(1, 2, 3, 5) }, text: (v) => `${R.often(v.uses)}: HOLD, and write another X at once.`, flavor: 'Back in two minutes. That was in October.', plain: 'Three in a row, tap it, write the fourth. They just sit there.',
    aim: (S) => (S.D.choosing && S.D.lit.length && S.open('X').length ? [{}] : []),
    use(S, t) { const D = S.D, turn = D.turn; D.hand = D.hand.filter((k) => k).concat(next(S)); D.left = D.hand.length; S.keep(); if (!D.over && D.turn === turn) S.more([], t.id); } });

  /* These two count by themselves: a page that is turned forgets how often you held (D.held), they do not */
  uncommon({ id: 'eggTimer', name: 'Egg Timer', styles: ['hold'], values: { n: up(1, 2, 3, 4) }, text: (v) => `Every HOLD: +${v.n} PRESS for your next GO!`, flavor: 'It never rings when you want it to.', plain: 'HOLD twice, and even a small line hits like a big one.', tag: (run, v) => (seen(run, 'eggTimer') ? '+' + seen(run, 'eggTimer') * v.n : null),
    held(S, t) { one(S, t); S.pop(t.id, '+' + t.v.n); }, press: (S, t, x) => (x.k ? 0 : has(S, t, 'n') * t.v.n), went: none });
  common({ id: 'marbleJar', name: 'Marble Jar', styles: ['hold'], values: { ink: up(10, 15, 25, 35) }, text: (v) => `Every HOLD puts ${v.ink} INK in the jar. GO! pours it out.`, flavor: 'Full means a pizza party. It has never been full.', plain: 'The more PRESS a GO! has, the more every marble is worth.', tag: (run, v) => seen(run, 'marbleJar') * v.ink || null,
    held(S, t) { one(S, t); S.pop(t.id, '+' + t.v.ink); }, moreInk: (S, t, x) => (x.k ? 0 : has(S, t, 'n') * t.v.ink), went: none });

  /* the square they want most: the red one they are going to take, or else the one they like best (theirs and wish in fight.js). A second laminator (the copier) takes the next best one */
  function wanted(S) {
    const D = S.D, done = D.signs.filter((q) => q.icon === 'laminator').flatMap((q) => q.cells.map((c) => S.at(c))), red = D.plan.map((i) => D.cells[i]).filter((c) => free(c) && !done.includes(c) && S.wins(c));
    const L = red.length ? red : S.open('O').filter((c) => !done.includes(c) && !S.wins(c)), v = (c) => (red.length ? S.G.thru[c.i].length : S.likes(c)); return L.length ? L.reduce((a, b) => (v(b) > v(a) ? b : a)) : null;
  }
  /* They write there anyway, and that is the joke. It has only been used when an O has slid off. With a hall pass it is not their turn: nothing to laminate. It lies on the page as a sign (docs/CONTRACTS.md, Signs) until your turn comes */
  common({ id: 'laminator', name: 'Laminator', styles: ['hold'], values: { n: up(2, 3, 4, 6) }, text: (v) => `${R.often(v.n)}: HOLD laminates the square they want most. The O slides off.`, flavor: 'You cannot write on it. That is the idea.', plain: 'They will write there anyway. They never learn.', tag: left('laminator'),
    held(S, t) { const D = S.D; if (D.left > 0 || !D.takes || D.away === D.turn || has(S, t, 'n') >= t.v.n) return; const c = wanted(S); if (!c) return; put(S, t, 'on', [c.i]); S.signs(D.signs.concat({ kind: 'cells', cells: [at(c)], tone: 'good', icon: 'laminator', by: t.id })); S.pop(t.id); },
    his(S, t, c) { const on = has(S, t, 'on'); if (c.m !== 'O' || !on || on[0] !== c.i) return; if (on.length < 2) { one(S, t); put(S, t, 'on', [c.i, 1]); } S.pop(t.id, 'squeak', at(c)); S.rub([c], t.id); }, turn(S, t) { if (!has(S, t, 'on')) return; put(S, t, 'on', 0); const rest = S.D.signs.filter((q) => q.by !== t.id); if (rest.length < S.D.signs.length) S.signs(rest); } });
  /* the O that has just made it three comes off again. If somebody else has stopped them already, the gum stays fresh */
  common({ id: 'gum', name: 'Chewing Gum', styles: ['hold', 'sore'], first: 4, values: { n: up(1, 2, 99, 99), x: up(0, 0, 0, 1) }, text: (v) => (v.n < 99 ? `${R.often(v.n)}, while you HOLD: the O that would hit you sticks to the gum.` : `While you HOLD, every O that would hit you sticks to the gum${v.x ? ' and becomes an X' : ''}.`), flavor: 'Found under the desk. Still good.', plain: 'A red pencil is open? HOLD all the same.', tag: left('gum'),
    saves(S, t) {
      if (!S.D.held || has(S, t, 'n') >= t.v.n || !S.rows('O').length) return false; one(S, t);
      for (let j = 0; j < 9; j++) { const L = S.rows('O').flatMap((l) => l.i).map((i) => S.D.cells[i]).filter((c) => c.m === 'O'); if (!L.length) break; const c = L.reduce((a, b) => (b.at > a.at ? b : a)); if (!j) S.pop(t.id, 'got it', at(c)); if (t.v.x) S.flip([c], 'X', t.id); else S.rub([c], t.id); } return true;
    } });

  /* What flies is an X like any other. Next to a lit line first; when there is no room left there, anywhere */
  rare({ id: 'volcano', name: 'Homemade Volcano', styles: ['hold', 'stamp'], first: 4, values: { every: up(3, 3, 2, 1), n: up(3, 5, 3, 2) }, text: (v) => `${v.every > 1 ? `The ${v.every > 2 ? 'third' : 'second'} HOLD in a row` : 'Every HOLD'} erupts: ${v.n} extra X's land next to your lit lines.`, flavor: 'Second place. The judges need new eyebrows.', plain: "Keep some room around your lines. It will rain X's.",
    tag: (run, v) => { const D = now(run), k = D ? D.held % v.every : 0; return k ? (v.every - k > 1 ? v.every - k : 'NOW') : null; },
    held(S, t, n) { if (n % t.v.every) { S.pop(t.id, 'rumble'); return; } S.pop(t.id, 'BOOM'); const on = new Set(S.rows('X').flatMap((l) => l.i)), by = (c) => S.G.near[c.i].some((i) => on.has(i)); for (let j = 0; j < t.v.n; j++) { const all = S.open('X'), L = all.filter(by); if (!all.length) break; S.put(S.rng.pick(L.length ? L : all), 'x', t.id); } } });
  const full = (D) => R.geo(D.size.rows, D.size.cols).rays.some((q) => (q.dir === 'h' || q.dir === 'v') && q.i.every((i) => D.cells[i].m));
  uncommon({ id: 'puzzlePiece', name: 'Last Puzzle Piece', styles: ['hold', 'long'], values: { x: up(2, 3, 5, 8) }, text: (v) => `GO! with a full row or column on the page: PRESS ×${v.x}.`, flavor: 'Everybody was looking for it. You had it.', plain: "Their O's help you fill it.", tag: (run, v) => (now(run) && full(run.duel) ? '×' + v.x : null), xpress: (S, t) => (full(S.D) ? t.v.x : 1) });
  /* by mark, not by square: it may move, and it stays hot */
  rare({ id: 'thermos', name: 'Thermos', styles: ['hold'], values: { ink: up(15, 20, 28, 42) }, text: (v) => `An X that has waited through two HOLDs is hot: +${v.ink} INK.`, flavor: 'The soup is from Tuesday. It is still too hot.', plain: 'Two HOLDs, and nearly the whole page is hot.',
    held(S, t) { const was = S.D.mem[t.id] || {}, is = {}, hot = []; for (const c of S.D.cells) if (c.m === 'X') { is[c.id] = (was[c.id] || 0) + 1; if (is[c.id] === 2) hot.push(c); } S.D.mem[t.id] = is; if (!hot.length) return; S.pop(t.id, 'hot'); hot.forEach((c) => { c.up += t.v.ink; S.spark(c, '+' + t.v.ink); }); } });

  /* ============================================================ LONG LINES */
  common({ id: 'ruler', name: 'Ruler', styles: ['long'], first: 4, values: { n: up(2, 3, 5, 8) }, text: (v) => `Every X past the third in a line: +${v.n} PRESS.`, flavor: 'Eleven and a half inches. Nobody has ever checked.', plain: 'The fourth X is the one that counts.', linePress: (S, t, l) => (l.len > 3 ? t.v.n * (l.len - 3) : 0) });
  uncommon({ id: 'highFive', name: 'High Five', styles: ['long'], first: 5, values: { x: up(3, 4, 5, 7) }, text: (v) => `GO! with a line of five or more: PRESS ×${v.x}.`, flavor: 'Do not leave it hanging.', plain: 'Start in the middle of a row. Both ends have to be free.', xpress: (S, t, x) => (x.lines.some((l) => l.len > 4) ? t.v.x : 1) });

  /* where a line would run if you let it: on from both ends, to the first square that is not free (over: O's do not stop it, and an X that stands there already is run over as well. Only the edge does, and a square that is shut) */
  const path = (S, t, l) => { const w = WAY[l.dir], go = from(S), out = []; if (w) for (const [i, k] of [[l.i[l.i.length - 1], 1], [l.i[0], -1]]) for (let n = 1; n < 9; n++) { const q = go(S.D.cells[i], w, n * k); if (!q || out.includes(q)) break; if (free(q) || (t.v.over && q.m === 'O')) out.push(q); else if (!t.v.over || !S.mine(q)) break; } return out; };
  /* every square a line would run over is a target. Whichever of them you tap, the whole line grows */
  rare({ id: 'straightedge', name: 'Straightedge', styles: ['long', 'lit'], first: 4, target: 'cell', values: { uses: up(1, 2, 3, 5), over: up(0, 0, 0, 1) }, text: (v) => `${R.often(v.uses)}: a lit line grows until ${v.over ? 'the edge stops it. No O can' : 'something stops it'}.`, flavor: 'For people who find rulers too emotional.', plain: "The fewer O's in the row, the further it runs.",
    aim: (S, t) => [...new Set(S.rows('X').flatMap((l) => path(S, t, l)))].map(at), use(S, t, q) { const c = S.at(q); for (const l of S.rows('X').map((k) => path(S, t, k)).filter((p) => p.includes(c))) l.forEach((k) => { if (k.m === 'O') S.flip([k], 'X', t.id); else S.put(k, 'x', t.id); }); } });

  /* It answers to an X that has just been written, by you or by anything else, and to nothing that was there before: two X's that a GO! has left standing are not enough, or it would go off for ever. With one drop left it takes the gap that makes the longest line */
  rare({ id: 'fountainPen', name: 'Fountain Pen', styles: ['long', 'quick'], order: 9, values: { n: up(1, 2, 3, 99) }, text: (v) => `When a new X leaves one free square to another, an extra X fills it. ${v.n < 99 ? (v.n > 1 ? (v.n > 2 ? v.n + ' times' : 'Twice') : 'Once') + ' before every GO!' : 'Every time.'}`, flavor: 'It writes by itself. Mostly into your shirt.', plain: "Two X's are enough for three in a row.", tag: left('fountainPen'),
    wrote(S, t, c) {
      const go = from(S), run = (q, w, k) => { let n = 0; for (let p = q; n < 9 && p && S.mine(p); p = go(q, w, k * n)) n++; return n; }, had = [];
      while (has(S, t, 'n') < t.v.n && S.mine(c)) {
        let best = null, top = 0; for (const w of WAYS) for (const k of [1, -1]) { const gap = go(c, w, k), far = go(c, w, 2 * k); if (!free(gap) || had.includes(gap) || !far || far === c || !S.mine(far)) continue; const n = run(far, w, k) + run(c, w, -k); if (n > top) { top = n; best = gap; } }
        if (!best) return; had.push(best); one(S, t); S.pop(t.id, undefined, at(best)); if (!S.put(best, 'x', t.id)) return;
      }
    }, went: none });
  /* what they write into your line does not break it any more: that is what it is for, since they block you while you hold */
  uncommon({ id: 'skippingStone', name: 'Skipping Stone', styles: ['long', 'hold'], first: 4, values: { n: up(3, 5, 8, 12), far: up(1, 1, 1, 2) }, text: (v) => `Your lines may skip ${v.far > 1 ? v.far + " squares, even O's" : 'a square, even an O'}. Every skip: +${v.n} PRESS.`, flavor: 'Eleven skips. Nobody was looking.', plain: 'They write into your line to stop you. Let them.',
    shapes(S, t, o) { o.skip = Math.max(o.skip || 0, t.v.far); o.over = true; }, linePress: (S, t, l) => l.gaps * t.v.n });

  /* Whoever stands at the end of one line and in the middle of another goes with the other one: so every line loses somebody, and nothing goes off for ever. If nobody else would leave (glue in the middle, or nothing at all under a Bridge X), it goes off once more, and then the ends leave as well.
     One end: the one through which more lines run. With both of them somebody quick lights the same line with every X he writes, and every X that stays gets its INK only once, or that would never stop growing */
  const inside = (S, l) => l.i.slice(1, -1).map((i) => S.D.cells[i]), props = (c, x) => { const L = x.lines.filter((l) => l.i.includes(c.i)); return L.length && L.every((l) => WAY[l.dir] && (l.i[0] === c.i || l.i[l.i.length - 1] === c.i)) ? L : null; };
  const better = (S, l) => { const a = l.i[0], b = l.i[l.i.length - 1], n = (i) => S.G.thru[i].length; return n(b) > n(a) ? b : a; }, stands = (S, t, c, x) => { const L = props(c, x); return L && (t.v.both || L.some((l) => better(S, l) === c.i)) ? L : null; };
  rare({ id: 'bookends', name: 'Bookends', styles: ['long', 'soak'], first: 4, values: { both: up(0, 0, 1, 1), ink: up(0, 25, 0, 20) }, text: (v) => `${v.both ? "The X's at both ends of a line stay" : 'The X at one end of a line stays'} on the page${v.ink ? `, with ${v.ink} more INK` : ''}.`, flavor: 'Two elephants. They have not spoken since 1987.', plain: 'What stays is the beginning of your next line.',
    stays(S, t, c, x) { const L = stands(S, t, c, x); return !!L && (!x.k || !L.some((l) => inside(S, l).every((q) => !q.m || (q.m === 'X' && q.k && R.MARKS[q.k].stays) || S.fire('stays', q, x)))); },
    cleared(S, t, x) { const L = x.cells.filter((c) => c.m === 'X' && !x.went.some((q) => q.c === c) && stands(S, t, c, x)), had = has(S, t, 'had') || [], fresh = t.v.ink ? L.filter((c) => !had.includes(c.id)) : []; if (L.length) S.pop(t.id); if (!fresh.length) return; put(S, t, 'had', had.concat(fresh.map((c) => c.id))); fresh.forEach((c) => { c.up += t.v.ink; S.spark(c, '+' + t.v.ink); }); } });
  /* a seven that counts as an eight is worth more than a seven, and the table in tuning.js ends at seven */
  mythical({ id: 'rubberBand', name: 'Rubber Band', styles: ['long', 'cross'], values: { n: up(1, 1, 1, 2), ink: up(20, 40, 70, 70) }, text: (v) => `Every line counts as ${v.n > 1 ? v.n + " X's" : 'one X'} longer, and has ${v.ink} more INK.`, flavor: 'Stretch. Let go. Look innocent.', plain: 'A three is a four now. Nobody has to know.',
    shapes(S, t, o) { o.longer = (o.longer || 0) + t.v.n; }, lineInk: (S, t) => t.v.ink, linePress(S, t, l) { const K = R.TUNING.linePress, n = l.len - K.length + 1; return n > 0 ? n * (K[K.length - 1] - K[K.length - 2]) + n * (n + 1) / 2 : 0; } });

  R.EASY.push('hallPass', 'eggTimer', 'marbleJar', 'laminator');
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

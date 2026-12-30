/* TIC TAC GO — knickknacks: many lines at once (cross), and powers that write X's for you (stamp). How one is written: the head of trinkets.js.
   What one of them has to remember lies under its own name: S.D.mem for a fight, S.run.mem for the day (a number there, nothing that has an inside). */
(function (BT) {
  'use strict';
  const R = BT.Rules, { up } = R.values4, common = R.knack('common'), uncommon = R.knack('uncommon'), rare = R.knack('rare'), mythical = R.knack('mythical');
  const at = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, isX = (c) => !!c && c.m === 'X', live = (run) => !!run.duel && !run.duel.over;
  /* the next mark out of your pencil case. In a look into the future nobody shuffles: that would be luck, and there is none in this */
  const next = (S) => { const D = S.D, k = D.bag.shift() || 'x'; while (!S.sim && D.bag.length < 2) D.bag.push(...S.rng.shuffle(S.run.marks.slice())); return k; };

  /* ============================================================ X's that write themselves */
  /* The stamp comes down with your square under it and looks for the best place to do that: as much of it on free paper as there is, the hardest hit, your square in the middle, and rather towards the middle of the page, where most lines run */
  function block(S, c, n) {
    const D = S.D, { rows, cols } = D.size, o = S.shapes('X'), mid = (n - 1) / 2; let best = null, top = 0;
    for (let r = Math.max(0, c.r - n + 1); r <= Math.min(c.r, rows - n); r++) for (let k = Math.max(0, c.c - n + 1); k <= Math.min(c.c, cols - n); k++) {
      const L = D.cells.filter((q) => q.r >= r && q.r < r + n && q.c >= k && q.c < k + n && free(q)); if (!L.length) continue; const on = new Set(L.map((q) => q.i));
      const lit = R.lines(S.G, (i) => on.has(i) || S.mine(D.cells[i]), (i) => free(D.cells[i]) && !on.has(i), o), v = 40 * L.length + lit.reduce((a, l) => a + l.i.length, 0) * lit.reduce((a, l) => a + R.presses(l.len), 0) - Math.abs(c.r - r - mid) - Math.abs(c.c - k - mid) + L.reduce((a, q) => a + S.G.thru[q.i].length, 0) / 50;
      if (!best || v > top) { top = v; best = L; }
    }
    return best;
  }
  /* X's to go, the stamp itself included. When you get it, somebody has used it already: half of the way is done */
  const done = (run, v) => (run.mem.stamp === undefined ? v.n >> 1 : run.mem.stamp), due = (run, v) => Math.max(1, v.n - done(run, v));
  rare({ id: 'stamp', name: 'Rubber Stamp', styles: ['stamp', 'cross'], values: { n: up(12, 9, 6, 10), size: up(2, 2, 2, 3) }, text: (v) => `Every ${v.n}th X you write brings ${v.size * v.size - 1} extra X's: a ${v.size}×${v.size} block.`, flavor: 'APPROVED. APPROVED. APPROVED.',
    tag: (run, v) => (due(run, v) < 2 ? 'NOW' : due(run, v)),
    /* nowhere to put it: it waits for the next X */
    wrote(S, t, c, src) { if (src !== 'hand') return; const L = due(S.run, t.v) < 2 ? block(S, c, t.v.size) : null; S.run.mem.stamp = L ? 0 : done(S.run, t.v) + 1; if (!L) return; S.pop(t.id, 'approved', at(c)); L.forEach((q) => S.put(q, 'x', t.id)); } });

  /* what came with your X is in the mirror too: a whole block, if it was the stamp. In the middle column there is nothing to see in it, and it waits */
  const across = (S, c) => S.at({ r: c.r, c: S.D.size.cols - 1 - c.c });
  common({ id: 'mirrorTape', name: 'Mirror Tape', styles: ['stamp', 'cross'], order: 20, values: { n: up(1, 2, 3, 4) }, text: (v) => `Your first ${v.n === 1 ? 'X in a fight has an extra X' : v.n + " X's in a fight have extra X's"} on the other side, as in a mirror.`, flavor: 'Seven years of bad luck, and some tape.',
    tag: (run, v) => (live(run) ? v.n - (run.duel.mem.mirrorTape || 0) : null),
    wrote(S, t, c, src) { const n = S.D.mem[t.id] || 0; if (src !== 'hand' || n >= t.v.n) return; const L = S.D.cells.filter((q) => isX(q) && q.at >= c.at && free(across(S, q))).map((q) => [across(S, q), q.k]); if (!L.length) return; S.D.mem[t.id] = n + 1; S.pop(t.id, undefined, at(c)); L.forEach(([q, k]) => S.put(q, k || 'x', t.id)); } });

  uncommon({ id: 'snowball', name: 'Snowball', styles: ['stamp', 'soak'], first: 4, values: { ink: up(35, 35, 60, 60), n: up(1, 2, 2, 3) }, text: (v) => `A fight begins with ${v.n === 1 ? 'an extra X' : v.n + " extra X's"}. Every extra X: +${v.ink} INK.`, flavor: 'It was small when it left your hand.',
    page(S, t) { if (S.D.page > 1) return; S.pop(t.id); for (let j = 0; j < t.v.n; j++) { const L = S.open('X'); if (L.length) S.put(S.rng.pick(L), 'x', t.id); } },
    wrote(S, t, c, src) { if (src !== 'hand') c.up += t.v.ink; } });

  /* The page is folded twice: the left half over the right one, and opened again, then the top over the bottom. What lies face to face prints, both ways: so after the first fold every X is there once more beside it, and after the second both of them once more below (or above).
     Where something stands in the way there is no print, but the ink goes through to the last of the four squares all the same. folds: what each of the two leaves behind, [square, kind, the X it is a print of] */
  const folds = (S, t) => {
    const { rows, cols } = S.D.size, X = S.D.cells.filter(isX), got = new Set(), side = [], down = [], beside = (c) => S.at({ r: c.r, c: cols - 1 - c.c }), below = (c) => S.at({ r: rows - 1 - c.r, c: c.c });
    const print = (L, q, k, c) => { if (got.has(q) || !(free(q) || (t.v.over && q.m === 'O'))) return; got.add(q); L.push([q, k, c]); };
    X.forEach((c) => print(side, beside(c), c.k, c)); X.forEach((c) => print(down, below(c), c.k, c)); side.forEach(([q, k]) => print(down, below(q), k, q)); X.forEach((c) => print(down, below(beside(c)), c.k, c)); return { side, down };
  };
  mythical({ id: 'inkblot', name: 'Inkblot', styles: ['stamp', 'cross'], values: { uses: up(1, 1, 1, 2), over: up(0, 1, 1, 1), wet: up(0, 0, 1, 1) }, text: (v) => `${R.often(v.uses)}: fold the page twice. Every X prints three extra X's${v.wet ? ', soaked' : ''}${v.over ? ", over O's too" : ''}.`, flavor: 'What do you see? There are no wrong answers. Except that.',
    aim(S, t) { const { side, down } = folds(S, t); return side.length + down.length ? [{}] : []; },
    /* the prints of a fold are all there at once, and whoever has something to say about a new X says it when both folds are done */
    use(S, t) {
      const F = folds(S, t), all = []; for (const way of ['side', 'down']) { const L = F[way].filter(([q]) => free(q) || (t.v.over && q.m === 'O')), on = L.map(([q]) => q); S.emit({ t: 'fold', way, cells: L.map(([q, k, c]) => ({ r: q.r, c: q.c, from: at(c) })), src: t.id }); S.rub(on, t.id); L.forEach(([q, k]) => { if (S.lay(q, k || 'x', t.id)) all.push([q, q.id]); }); if (t.v.wet) S.soak(on, 1, t.id); }
      S.emit({ t: 'fold', way: 'flat', cells: [], src: t.id }); all.forEach(([q, id]) => { if (q.id === id) S.settle(q, t.id); });
    } });

  /* ============================================================ X's that stay, X's that move */
  /* would this X stay on the page if it went off? */
  const holds = (S, c, x) => !!(c.m === 'X' && c.k && R.MARKS[c.k].stays) || S.fire('stays', c, x);
  uncommon({ id: 'gluestick', name: 'Glue Stick', styles: ['stamp', 'soak'], values: { n: up(1, 1, 1, 2), ink: up(0, 10, 25, 0) }, text: (v) => `The first ${v.n === 1 ? 'X of a fight is glued: it stays' : v.n + " X's of a fight are glued: they stay"}, GO! after GO!${v.ink ? `, with ${v.ink} more INK.` : ''}`, flavor: 'Somebody has bitten this.',
    tag: (run, v) => (live(run) ? v.n - (run.duel.mem.gluestick || []).length : null), page(S, t) { S.D.mem[t.id] = []; },
    wrote(S, t, c, src) { const L = S.D.mem[t.id] || []; if (src !== 'hand' || L.length >= t.v.n || holds(S, c, { k: 0, lines: [], cells: [] })) return; S.D.mem[t.id] = L.concat(c.id); c.up += t.v.ink; S.pop(t.id, 'stuck', at(c)); },
    /* a line in which nobody would leave goes off a second time, and then the glue gives: nothing goes off for ever */
    stays(S, t, c, x) { if (!(S.D.mem[t.id] || []).includes(c.id)) return false; if (!x.k || S.asks) return true; S.asks = true; const all = x.lines.some((l) => l.i.includes(c.i) && l.i.every((i) => holds(S, S.D.cells[i], x))); S.asks = false; return !all; } });

  /* You say where they write. While it sticks they do not look at any other square (shuns), and what they had pencilled in red is forgotten. Not on a square that would give them three: that would be no trick, that would be an accident */
  const stuck = (S, t) => S.D.cells[(S.D.mem[t.id] || 0) - 1] || null, off = (S, t) => { S.D.mem[t.id] = 0; const L = S.D.signs.filter((q) => q.by !== t.id); if (L.length < S.D.signs.length) S.signs(L); };
  common({ id: 'magnet', name: 'Magnet', styles: ['thief', 'hold'], target: 'cell', values: { uses: up(2, 3, 4, 6) }, text: (v) => `${R.often(v.uses)}: stick it on a free square. Their next O has to go there.`, flavor: 'Confiscated from the science lab. Repeatedly.',
    aim: (S) => S.open('X').filter((c) => !S.wins(c)).map(at),
    use(S, t, q) { const D = S.D, c = S.at(q); D.mem[t.id] = c.i + 1; S.signs(D.signs.filter((s) => s.by !== t.id).concat({ kind: 'cells', cells: [at(c)], text: 'o', tone: 'good', by: t.id })); if (D.plan.length) { D.plan = []; S.emit({ t: 'plan', plan: [], src: t.id }); } },
    shuns(S, t, c) { const q = stuck(S, t); return !!q && q !== c && free(q) && !S.wins(q); },
    his(S, t, c) { if (stuck(S, t) !== c) return; S.pop(t.id, 'clack', at(c)); off(S, t); }, wrote(S, t, c) { if (stuck(S, t) === c) off(S, t); }, page(S, t) { S.D.mem[t.id] = 0; } });

  /* ============================================================ what is a line. Whoever bends the same rule twice (the copier) bends it further */
  common({ id: 'cornerTabs', name: 'Corner Tabs', styles: ['cross'], first: 4, values: { ink: up(15, 45, 90, 160) }, text: (v) => `X's in the corners: +${v.ink} INK. All four together count as a whole row.`, flavor: 'For the four places nobody ever looks.',
    shapes(S, t, o) { o.corners = o.corners ? o.corners + 1 : S.D.size.cols; }, ink: (S, t, c) => (S.G.corner[c.i] ? t.v.ink : 0) });
  rare({ id: 'fourSquare', name: 'Four Square', styles: ['cross', 'stamp'], first: 4, values: { n: up(5, 5, 6, 7), ink: up(10, 20, 40, 60) }, text: (v) => `Four X's in a square are a line too, as good as ${v.n} in a row: +${v.ink} INK each.`, flavor: 'House rules. Always house rules.',
    shapes(S, t, o) { o.square = o.square ? Math.max(o.square, t.v.n) + 1 : t.v.n; }, ink: (S, t, c, q) => (q.x.lines.some((l) => l.dir === 'square' && l.i.includes(c.i)) ? t.v.ink : 0) });
  mythical({ id: 'connectDots', name: 'Connect-the-Dots', styles: ['cross', 'stamp'], first: 4, values: { n: up(6, 5, 4, 3), ink: up(0, 0, 0, 10) }, text: (v) => `${v.n} or more X's that touch are a line that long, whatever the shape${v.ink ? `: +${v.ink} INK each` : ''}.`, flavor: 'It was a duck the whole time.',
    shapes(S, t, o) { o.dots = o.dots ? Math.max(3, Math.min(o.dots, t.v.n) - 1) : t.v.n; }, ink: (S, t, c, q) => (t.v.ink && q.x.lines.some((l) => l.dir === 'dots' && l.i.includes(c.i)) ? t.v.ink : 0) });

  /* ============================================================ many lines in one GO! */
  common({ id: 'megaphone', name: 'Megaphone', styles: ['cross'], values: { n: up(2, 4, 8, 16) }, text: (v) => `Two lines or more in one GO!: +${v.n} PRESS.`, flavor: 'IS THIS ON. IT IS ON.', press: (S, t, x) => (x.n > 1 ? t.v.n : 0) });
  common({ id: 'paperclip', name: 'Paper Clip', styles: ['cross'], values: { ink: up(25, 40, 60, 110) }, text: (v) => `An X in two lines at once: +${v.ink} INK.`, flavor: 'It looks like you are trying to win a game.', ink: (S, t, c, q) => (q.x.lines.filter((l) => l.i.includes(c.i)).length > 1 ? t.v.ink : 0) });
  uncommon({ id: 'bullseye', name: 'Bullseye', styles: ['cross', 'stamp'], first: 4, values: { ink: up(10, 30, 70, 140) }, text: (v) => `An X with X's on three sides gets an extra X on the fourth, and +${v.ink} INK.`, flavor: 'The pencil was already in it. You only drew the rest.',
    wrote(S, t, c) { for (const q of [c, ...S.G.side[c.i].map((i) => S.D.cells[i])]) { const by = S.G.side[q.i], rest = by.filter((i) => !S.mine(S.D.cells[i])), last = S.D.cells[rest[0]]; if (by.length > 3 && rest.length === 1 && free(last) && S.mine(q)) { S.pop(t.id, undefined, at(q)); S.put(last, 'x', t.id); } } },
    ink: (S, t, c) => { const by = S.G.side[c.i]; return by.length > 3 && by.every((i) => S.mine(S.D.cells[i])) ? t.v.ink : 0; } });
  /* S.tapped: the X you have just written, and how many lines were lit until then. It is the second one that counts, not the third. And once a turn: five X's are two lines again, and with GO! in between that would never end */
  uncommon({ id: 'extraCredit', name: 'Extra Credit', styles: ['cross', 'hold'], first: 4, values: { n: up(2, 3, 4, 5) }, text: (v) => `Once a turn, when you light a second line: you get ${v.n} more X's to write, right now.`, flavor: 'Interest starts in June.',
    wrote(S, t, c, src) { if (src === 'hand') S.tapped = { c, lit: S.D.lit.length }; },
    lit(S, t) { const D = S.D, q = S.tapped; if (!q || !isX(q.c) || D.choosing || q.lit > 1 || D.lit.length < 2 || D.mem[t.id] === D.turn || D.cells.some((c) => c.m === 'O' && c.at > q.c.at)) return; D.mem[t.id] = D.turn; S.pop(t.id, '+' + t.v.n, at(q.c)); S.more(Array.from({ length: t.v.n }, () => next(S)), t.id); } });
  /* the star is there before anything is counted: it helps the GO! that has earned it */
  rare({ id: 'goldChart', name: 'Gold Star Chart', styles: ['cross'], values: { n: up(1, 2, 3, 5) }, text: (v) => `Every GO! with two lines or more: +${v.n} PRESS from now on, all day.`, flavor: 'Your name is on it. In pencil, but still.',
    tag: (run) => (run.mem.goldChart ? '+' + run.mem.goldChart : null), going(S, t, x) { if (x.lines.length < 2) return; S.run.mem.goldChart = (S.run.mem.goldChart || 0) + t.v.n; S.pop(t.id, '+' + t.v.n); }, press: (S) => S.run.mem.goldChart || 0 });

  /* ============================================================ the copier: a second one of whatever lies in the slot to its right (behind the last one: in the first), with a memory of its own. If two things are taped together there, it copies
     both; if it is taped to something itself, that is what lies on the glass. What two taped things do together is not on the paper.
     A gadget works that much more often. The copies lie on the shelf beside the copier (run.js, loadout), and it is the copier that hops */
  const onGlass = (run, list) => {      // in the order in which they lie in the bag: run.trinkets may have the other one of a taped pair somewhere else, and the key in between, which lies behind the last one
    const I = R.spots(run).flatMap((q) => (q && q.ids) || []).concat(list.map((t) => t.id)).filter((id, k, L) => L.indexOf(id) === k && list.some((t) => t.id === id)), i = I.indexOf('photocopier'); if (i < 0 || I.length < 2) return []; const mate = R.pairOf(run, 'photocopier'); if (mate) return list.filter((t) => t.id !== 'photocopier' && mate.includes(t.id));
    const q = I[(i + 1) % I.length], both = R.pairOf(run, q) || [q]; return list.filter((t) => both.includes(t.id));
  };
  const kept = {}, values = (id, g) => { const key = id + g, def = R.TRINKETS[id]; if (!kept[key]) { kept[key] = {}; for (const k in def.values) kept[key][k] = def.values[k].v[g]; } return kept[key]; };
  /* What the copy sees is real, only what it remembers is its own (S.D.mem, S.run.mem). Whatever it does is done by the real step: so whoever is asked meanwhile sees the real thing */
  const views = new WeakMap(), look = (o, own) => new Proxy(o, { get: (q, k) => (own[k] ? own[k](q) : typeof q[k] === 'function' && !Object.prototype.hasOwnProperty.call(q, k) ? q[k].bind(q) : q[k]) });
  const mine = (run) => { const day = {}; for (const k in run.mem) if (k.startsWith('copy/')) day[k.slice(5)] = run.mem[k]; return day; };
  function view(S, id) {
    const all = views.get(S) || {}; if (all[id]) return all[id]; const day = new Proxy(mine(S.run), { set(o, k, v) { o[k] = S.run.mem['copy/' + k] = v; return true; } }), run = look(S.run, { mem: () => day }), D = S.D && look(S.D, { mem: (o) => (o.mem.photocopier = o.mem.photocopier || {}) });
    all[id] = look(S, { D: () => D, run: () => run, pop: (o) => (q, text, e) => o.pop(q === id ? 'photocopier' : q, text, e) }); views.set(S, all); return all[id];
  }
  /* the same hooks, only through the glass */
  const copies = {}, print = (id) => {
    if (copies[id]) return copies[id]; const def = R.TRINKETS[id], out = { order: -1 }; for (const h in def) if (typeof def[h] === 'function' && !['price', 'tag', 'text', 'aim', 'use', 'ready', 'also'].includes(h)) out[h] = (S, t, a, b) => def[h](view(S, id), { id, n: 1, def, v: t.v }, a, b);
    if (def.use) { const start = out.fightStart; out.fightStart = (S, t) => { S.D.charges[id] = (S.D.charges[id] || 0) + (t.v.uses || 1); if (start) start(S, t); }; } return (copies[id] = out);
  };
  rare({ id: 'photocopier', name: 'Photocopier', styles: [], order: -1, values: { g: up(0, 1, 2, 3) }, flavor: 'Please do not sit on it. Somebody always does.',
    also: (run, t, list) => onGlass(run, list).map((q) => ({ id: 'photocopier', copy: q.id, n: 1, def: print(q.id), v: values(q.id, t.v.g) })),
    text: (v, run) => { const L = run && run.trinkets.includes('photocopier') ? onGlass(run, R.loadout(run).list) : []; return `Does what the knickknack to its right does, at grade ${R.GRADES[v.g]}. A taped pair: both.${L.length ? ` Now: ${L.map((q) => q.def.name).join(' and ')}.` : ''}`; },
    tag(run, v) { for (const q of onGlass(run, R.loadout(run).list)) if (q.def.tag && !q.def.use) { const n = q.def.tag(Object.assign({}, run, { mem: mine(run), duel: run.duel && Object.assign({}, run.duel, { mem: run.duel.mem.photocopier || {} }) }), values(q.id, v.g)); if (n !== null && n !== undefined) return n; } return null; } });

  R.EASY.push('gluestick', 'mirrorTape', 'magnet', 'megaphone');
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

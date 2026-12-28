/* TIC TAC GO — who waits in the school basement (run.js, descend; map.js, deep): Corrupted Eddie and The Corruption. The first one down there is somebody everybody knows already (tuning.js, deep.foes).

   Both of them are bosses from the first page on, there is no kid to beat before. `deep` on a subject says so: the yearbook keeps quiet about them until you have met, no star asks for them, and the principal has never had them in his office.
   Two more things a twist can have, for the bots (pilot.js), who look one step further with these two:
     comes(S, tw)          what is certain to happen after their turn, done on a copy
     felt(S, tw, heart)    what else is worth something to you here. Candy, with Eddie */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}); if (!R.lend) return; const { add, show, pos, free, all, mad, knock, top, dear } = R.lend, B = () => R.TUNING.basement;

  /* ================================================================ CORRUPTED EDDIE
     He still sells. Now it is the squares, and what his O's do to you is on the bill as well: candy first, hearts when there is none left. So here candy is a second row of hearts, and whoever has spent it all upstairs feels every one of them.
     Flush: he pulls the chain, and what lies on the drain and next to it goes down */
  const price = (S) => mad(S, B().price[0], B().price[1]) + B().climb * (S.D.mem.paid || 0), pay = (S, n) => { if (n > 0) S.candy(-n, 'eddie'); }, ring = (S, i) => [i].concat(S.G.near[i]), prey = (S, i) => ring(S, i).reduce((n, j) => n + (S.D.cells[j].m === 'X' ? 2 : S.D.cells[j].m ? -0.5 : 0), 0);
  add({
    id: 'eddie', title: 'The Basement', student: 'Eddie', boss: 'Corrupted Eddie', bossTitle: 'CORRUPTED EDDIE, NO REFUNDS', signature: null, deep: true, say: {}, page: {},
    twist: {
      name: 'The Bill', text: 'Price tags cost candy, and his hits take candy before hearts.', short: 'He takes candy first, then hearts.',
      start(S, tw) { tw.tags = []; },
      /* wherever you would like to write most */
      looked(S, tw) { tw.tags = top(S, S.open('X'), (c) => dear(S, c), mad(S, B().tags[0], B().tags[1])).map((c) => c.i); },
      sign(S, tw) { const L = tw.tags.map((i) => S.D.cells[i]).filter(free); return L.length ? [{ kind: 'cells', cells: L.map(pos), text: String(price(S)), tone: 'bad', icon: 'pricetag' }] : []; },
      wrote(S, tw, c, src) {
        if (src !== 'hand' || !tw.tags.includes(c.i)) return; tw.tags = tw.tags.filter((i) => i !== c.i); const n = price(S); if (S.run.candy >= n) pay(S, n); else S.hurt(B().broke, 'special'); if (S.D.over) return;
        S.D.mem.paid = (S.D.mem.paid || 0) + 1; S.twist('fire', { cells: [pos(c)] });
      },
      bites(S, tw, x) { const n = Math.min(x.hearts, Math.floor(S.run.candy / B().heart)); if (n > 0) { x.hearts -= n; pay(S, B().heart * n); } },
      felt: (S, tw, heart) => (S.run.hearts + Math.min(40, S.run.candy) / B().heart) * heart,
    },
    special: {
      name: 'Flush', text: 'He pulls the chain: everything on and around the drain goes down.', short: 'All around the drain goes down.', worse: 'Two drains.', from: 3, rest: 1,
      follow: (S, o) => [...new Set(o.at.flatMap((i) => ring(S, i)))].map((i) => S.D.cells[i]).filter((c) => c.m), left(S, o) { return this.follow(S, o).some((c) => c.m === 'X'); },
      aim(S) {
        const o = { at: top(S, S.D.cells, (c) => prey(S, c.i), 1).map((c) => c.i) }; if (S.D.foe.enraged) { const wet = ring(S, o.at[0]); o.at.push(...top(S, S.D.cells.filter((c) => !wet.includes(c.i)), (c) => prey(S, c.i), 1).map((c) => c.i)); }
        const L = this.follow(S, o); return L.some((c) => c.m === 'X') ? Object.assign(o, { cells: L.map(pos) }) : null;
      },
      fire(S, o) { knock(S, this.follow(S, o), 'eddie'); },
    },
  });

  /* ================================================================ THE CORRUPTION
     All that ever ran out of anybody. It lies in a corner and it spreads. You may write in it, but an X that still stands in it after their turn has gone over to them. A GO! washes the whole row it runs along.
     While High Tide is on its way nothing turns and nothing spreads (add, subjects-b.js: a trick rests while the special is on the table) */
  const way = (S, x) => { const out = new Set(); for (const l of x.lines) for (const q of S.G.rays) if (q.dir === l.dir && q.i.includes(l.i[0]) && q.i.includes(l.i[l.i.length - 1])) q.i.forEach((i) => out.add(i)); return out; };      // the rows, columns and slants a GO! runs along
  const speed = (S) => B().spread[Math.min(B().spread.length, S.D.foe.phase) - 1] + Math.floor((S.D.turn - 1) / B().haste), most = (S) => Math.floor(S.D.cells.length * B().most), sign = (S, tw) => (tw.goo.length ? [{ kind: 'cells', cells: tw.goo.map((i) => pos(S.D.cells[i])), text: '', tone: 'bad', icon: 'goo' }] : []);
  const shore = (S, tw) => { const g = new Set(tw.goo); return S.D.cells.filter((c) => !g.has(c.i) && (g.size ? S.G.near[c.i].some((i) => g.has(i)) : S.G.edge[c.i])); };
  /* it goes for your X's first, and then for what is empty */
  const creep = (S, tw) => { tw.goo = tw.goo.concat(top(S, shore(S, tw), (c) => (c.m === 'X' ? 1.2 : c.m ? 0 : 0.4), Math.max(0, Math.min(speed(S), most(S) - tw.goo.length))).map((c) => c.i)); };
  const turn = (S, tw) => { const L = tw.goo.map((i) => S.D.cells[i]).filter((c) => c.m === 'X' && !c.shut); if (!L.length) return; const lost = []; for (const c of L) if (S.wins(c)) lost.push(c); else S.flip([c], 'O', 'goo'); S.rub(lost, 'goo'); S.twist('fire', { cells: L.map(pos) }); };      // it never makes three O's in a row out of them: then the X is only gone
  const line = (S, o) => S.D.cells.filter((c) => (o.row !== undefined ? c.r === o.row : c.c === o.col));
  add({
    id: 'corruption', title: 'The Basement', student: 'The Corruption', boss: 'The Corruption', bossTitle: 'THE CORRUPTION, ALL OF IT', signature: null, deep: true, say: {}, page: {},
    twist: {
      name: 'It Spreads', text: 'An X in the goo turns into an O. GO! through the goo to wash it away.', short: 'An X in the goo turns into an O.',
      start(S, tw) { tw.goo = []; }, sign, likes: (S, tw, c) => (tw.goo.includes(c.i) ? 1 : 0),
      /* a new page: a puddle in one of the corners */
      page(S, tw) { const { rows, cols } = S.D.size, n = rows * cols; tw.goo = [S.rng.pick([0, cols - 1, n - cols, n - 1])]; while (tw.goo.length < B().puddle) tw.goo.push(S.rng.pick(shore(S, tw).filter((c) => S.G.edge[c.i])).i); },
      cleared(S, tw, x) { if (!x.lines) return; const w = way(S, x); tw.goo = tw.goo.filter((i) => !w.has(i)); show(S, sign(S, tw)); },
      /* first what stands in it, and then it spreads: so an X it has only just reached has a whole turn left */
      tick(S, tw) { turn(S, tw); creep(S, tw); },
      comes(S, tw) { if (!S.D.omen) turn(S, tw); },
    },
    special: {
      name: 'High Tide', text: 'The marked row or column fills with goo.', short: 'The marked row fills with goo.', worse: 'The goo comes faster.', from: 3, rest: 1,
      follow: line, left: (S, o) => line(S, o).some((c) => c.m === 'X'), signs: (S) => sign(S, S.D.tw),
      aim(S) { const n = S.D.size.cols, L = []; for (let k = 0; k < n; k++) L.push({ row: k }, { col: k }); const v = L.map((q) => ({ q, v: line(S, q).reduce((a, c) => a + (c.m === 'X' ? 2 + dear(S, c) * 0.1 : 0), 0) + S.rng() })).sort((a, b) => b.v - a.v)[0].q; return Object.assign({ cells: line(S, v).map(pos) }, v); },
      fire(S, o) { const tw = S.D.tw; tw.goo = tw.goo.concat(line(S, o).map((c) => c.i).filter((i) => !tw.goo.includes(i))); },
    },
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

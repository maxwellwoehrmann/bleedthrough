/* TIC TAC GO — Detention: the eight who are always in there, and Timmy, who is five. The sixteen from the Classes are in subjects.js and subjects-b.js; subjects.js has the list of hooks.

   They are optional, dearer in hearts than a Class, and the drawer behind them is better. No special, no second round: each of them is ONE trick, the same from the first turn to the last. It takes something, and whoever looks finds out what it gives.
     brick    is one more turn worth my candy?                        twins    from which side do I break that pair, so that the X is of some use to me?
     gwen     in which order, so that my last X is behind her tape?   grout    what do I leave where he mops next?
     kyle     do I GO! now, or do I like this rule?                   nibbles  what do I let him eat, and where do I want it back?
     percy    where do I want his O?                                  moe      how much can I write before a light goes on?
   From half health on (twist.worse, S.D.foe.enraged) more of the same. twist.more says what that is, for the notes. twist.tight: on a page of three rows, where it is something else.
   Whoever has just been hit is dizzy (dizzy): he does not write, and he does nothing else either.
   Nobody in here ever finishes a line with something that was not pencilled in red: S.wins(square) is asked before an O appears or moves.
   The numbers in the curly brackets (page, see R.pageSpec) are what is different about them besides. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const pos = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, mad = (S, calm, worse) => (S.D.foe.enraged ? worse : calm), dizzy = (S) => S.D.away === S.D.turn;
  /* the signs on the page, told only when they are other ones. What you have put there yourself (by) stays. What they say when the trick bites: the first time for certain */
  const show = (S, list) => { const all = list.concat(S.D.signs.filter((q) => q.by)); if (JSON.stringify(all) !== JSON.stringify(S.D.signs)) S.signs(all); };
  const talk = (S, tw, key = 'twist', again = 0.2) => { const old = (tw.said = tw.said || {}); if (S.say(key, old[key] ? again : 1, { as: 'twist' })) old[key] = 1; };
  /* would they have a line if O's stood on these squares as well, and on those no longer? */
  const three = (S, more, gone = []) => { const C = S.D.cells, o = (i) => more.includes(i) || (C[i].m === 'O' && !gone.includes(i)); return R.lines(S.G, o, (i) => !o(i) && free(C[i]), S.shapes('O')).length > 0; };
  /* a row or a column: { row } or { col }, and wide: so many of them side by side */
  const lane = (S, q) => S.D.cells.filter((c) => inside(q, c)), inside = (q, c) => { if (!q) return false; const k = q.row !== undefined ? c.r - q.row : c.c - q.col; return k >= 0 && k < (q.wide || 1); };
  /* the best of a list, by a number and a little luck */
  const most = (S, list, f, luck) => { let out = null, top = -1e9; for (const x of list) { const v = f(x) + S.rng() * luck; if (v > top) { top = v; out = x; } } return out; };
  /* what they say is in voices.js */
  const add = (id, student, page, twist) => { const p = R.addPerson({ id, title: 'Detention', solo: true, student, boss: null, signature: null, special: null, page, twist: Object.assign({ worse: [0.5] }, twist) }); return p; };

  /* ================================================================ BRICK
     asks: is one more turn worth my candy? Whoever pays has a HOLD for nothing: he sits still, and even a red pencil does not come. It is dearer every time. He writes it all down, and whoever beats him gets it back */
  add('brick', 'Brick', { hp: 1.1 }, {
    name: 'Shakedown', text: 'HOLD costs candy, and he sits still. No candy? He writes two.', short: 'HOLD costs candy, and he sits still.', more: 'Every HOLD costs two candy more.',
    likes: (S, tw, c) => (S.G.side[c.i].some((i) => S.D.cells[i].m === 'O') ? 2 : 0),                            // lays them side by side, like a wall
    price: (S, tw) => 1 + tw.n + mad(S, 0, 2), pays(S, tw) { return S.run.candy >= this.price(S, tw); },
    start(S, tw) { tw.heap = tw.n = tw.held = 0; tw.takes = 1; },
    /* how many HOLDs you can still pay for, this one included (R.risk) */
    holds(S, tw) { let c = S.run.candy, n = 0, p = this.price(S, tw); while (c >= p && n < 99) { c -= p++; n++; } return n; },
    /* so many sweets, so much is the next one */
    looked(S, tw) { const n = this.price(S, tw); tw.takes = S.D.takes; show(S, [{ kind: 'edge', side: 'top', text: String(n), tone: 'bad', icon: 'candy', n, heap: tw.heap }]); },
    /* something is lit: from here on the HOLD button has to know what he will do (R.risk). A GO! has nothing to do with it */
    wrote(S, tw) { S.D.takes = !S.rows('X').length ? tw.takes : this.pays(S, tw) ? 0 : tw.takes + 1; }, went(S, tw) { S.D.takes = tw.takes; },
    his(S, tw) {
      const D = S.D, n = this.price(S, tw), held = D.held > tw.held && !dizzy(S); tw.held = D.held; if (!held) { D.takes = tw.takes; return false; } if (!this.pays(S, tw)) { D.takes = tw.takes + 1; talk(S, tw, 'broke', 0.4); return false; }
      tw.heap += n; tw.n++; S.twist('fire', { n, candy: n, hearts: 0, heap: tw.heap }); S.candy(-n, 'brick'); talk(S, tw); return true;
    },
    won(S, tw) { if (tw.heap) S.pay(tw.heap, 'brick'); },
  });

  /* ================================================================ IDA AND ADA
     asks: from which side do I break that pair, so that the X is of some use to me as well? What they are going to write is on the page before you write, always two of it, with a thread between them.
     Whatever stands in the middle column is its own twin. After two at once they have to catch their breath, but not every time.
     Nobody breaks them up twice in a row: the turn after that each of them writes for herself, where she likes, and there is no thread to be cut. From half health on that is two O's instead of one */
  const face = (S, i) => { const n = S.D.size.cols, c = i % n; return i - c + n - 1 - c; }, pair = (S, i) => [...new Set([i, face(S, i)])].sort((a, b) => a - b);
  add('twins', 'Ida and Ada', { sees: 0.3, wit: 0.15 }, {
    name: 'Both or Neither', text: "Two O's at once. Write on one, neither comes. Not twice in a row.", short: "Two O's at once. Stop one, stop both.", more: "No rest. Stopped, they write two O's the turn after.",
    start(S, tw) { tw.pairs = []; tw.tired = tw.cut = 0; },
    turn(S, tw) { tw.pairs = []; tw.rest = tw.tired; tw.alone = tw.cut; tw.tired = tw.cut = 0; },
    extraOs: (S, tw) => (tw.rest ? -9 : tw.alone ? mad(S, 1, 2) - R.pencils(S.D.foe.os, S.D.turn) : 0),
    looked(S, tw) {
      const D = S.D, C = D.cells, seen = new Set(), all = []; tw.red = D.plan.length > 0; if (tw.alone) { show(S, []); return; } if (D.takes) {
        /* a red pencil: that one, and its twin. Stopping the twin will do as well */
        const add1 = (p, L) => { if (!seen.has(p.join())) { seen.add(p.join()); L.push(p); } }; D.plan.forEach((i) => add1(pair(S, i).filter((j) => free(C[j])), tw.pairs));
        /* or else the best two there are. Never two that would be a line only together: nobody could see that coming. And not where you are going to write anyway */
        if (!tw.pairs.length) {
          S.open('O').forEach((c) => { const p = pair(S, c.i); if (p.every((i) => free(C[i]) && !S.wins(C[i])) && !three(S, p)) add1(p, all); }); const wit = S.rng() < D.foe.wit, yours = (i) => (S.G.thru[i].some((t) => t.every((j) => j === i || C[j].m === 'X')) ? 18 : 0);
          const p = most(S, all, (q) => (wit ? q.reduce((n, i) => n + S.likes(C[i]) - yours(i), 0) : 0) + (q.length > 1 ? 1.5 : 0), 1.2), L = p ? null : S.open('O').filter((c) => !S.wins(c)); if (p) tw.pairs = [p]; else if (L.length) tw.pairs = [[S.wish(L).i]];
        }
      }
      this.tell(S, tw);
    },
    tell(S, tw) { const D = S.D, cells = tw.pairs.flat().map((i) => pos(D.cells[i])); D.takes = Math.max(0, ...tw.pairs.map((p) => p.length)); show(S, cells.length ? [{ kind: 'cells', cells, tone: 'bad', text: 'o' }, { kind: 'cells', cells, tone: 'bad', icon: 'twins', pairs: true }] : []); },
    wrote(S, tw, c) {
      const D = S.D, p = tw.pairs.find((q) => q.includes(c.i)); if (!p) return; tw.pairs = tw.pairs.filter((q) => q !== p); tw.cut = 1; const L = D.plan.filter((i) => !p.includes(i)); if (L.length < D.plan.length) { D.plan = L; S.emit({ t: 'plan', plan: L.map((i) => pos(D.cells[i])) }); }
      S.twist('snap', { cells: p.map((i) => pos(D.cells[i])), r: c.r, c: c.c }); this.tell(S, tw); talk(S, tw, 'rattled');
    },
    /* you have struck first: what was red does not come, and that goes for both */
    went(S, tw) { if (tw.red) { tw.pairs = []; this.tell(S, tw); } },
    /* red, and c finishes nothing: something else than a GO! has knocked the pencil out of their hand (a metronome, say) */
    pen(S, tw, c) {
      if (tw.alone) { const q = S.scrawl(c, 'twin', 'foe'); return q ? [q] : []; }
      const p = tw.pairs.find((q) => q.includes(c.i)) || tw.pairs[0], L = (p || []).map((i) => S.D.cells[i]).filter(free); tw.pairs = []; if (!L.length || (!(tw.red && S.wins(c)) && three(S, L.map((q) => q.i)))) return []; if (L.length > 1) tw.tired = mad(S, S.D.turn % 2, 0);
      S.twist('fire', { cells: L.map(pos) }); L.forEach((q) => S.scrawl(q, 'twin', 'foe')); talk(S, tw, 'twist', 0.1); return L;
    },
  });

  /* ================================================================ GWEN
     asks: in which order do I write this line, so that the last X is the one behind the tape? Whoever lights something up has a hall pass. Rules are rules: she does not write in there either */
  add('gwen', 'Gwen', {}, {
    name: 'Do Not Cross', text: 'An X behind her tape costs hearts, unless it lights up a line.', short: 'Behind her tape an X costs hearts.', more: 'It costs a heart more.',
    fine: (S) => (S.run.period > 2 ? 2 : 1) + mad(S, 0, 1),
    likes: (S, tw, c) => (S.G.edge[c.i] ? 1.5 : 0),                                                               // patrols the hallway
    start(S, tw) { tw.lane = null; tw.left = 0; },
    /* three turns here, three turns there, along the edge: inside there is always a proper page left. Rather where you have been than where they have. If there is nowhere else left to write she comes and gets it */
    turn(S, tw) {
      const D = S.D, { rows, cols } = D.size, C = D.cells, room = (q) => C.some((c) => free(c) && !inside(q, c)); if (--tw.left < 1 || !tw.lane || !room(tw.lane)) {
        const all = []; for (let row = 0; row < rows; row++) if (rows < 4 || !row || row === rows - 1) all.push({ row }); for (let col = 0; col < cols; col++) if (cols < 4 || !col || col === cols - 1) all.push({ col });
        tw.lane = most(S, all.filter((q) => room(q) && lane(S, q).some(free) && !(tw.lane && q.row === tw.lane.row && q.col === tw.lane.col)), (q) => lane(S, q).reduce((n, c) => n + (c.m === 'X' ? 0.8 : c.m ? -1 : 0.4) + c.soak * 0.4, 0), 2); tw.left = 3; if (tw.lane) talk(S, tw);
      }
      const n = this.fine(S); show(S, tw.lane ? [Object.assign({ kind: 'band', text: String(n), tone: 'bad', icon: 'tape', n }, tw.lane)] : []);
    },
    looked(S, tw) { const D = S.D; D.plan = D.plan.filter((i) => !inside(tw.lane, D.cells[i])); },
    pen(S, tw, c) { if (!inside(tw.lane, c)) return null; const L = S.open('O').filter((q) => !inside(tw.lane, q) && !S.wins(q)); return L.length ? [S.scrawl(S.wish(L), null, 'foe')] : []; },
    wrote(S, tw, c, src) { if (src !== 'hand' || !inside(tw.lane, c)) return; const n = this.fine(S), pass = S.rows('X').some((l) => l.i.includes(c.i)); S.twist(pass ? 'pass' : 'fire', { r: c.r, c: c.c, hearts: pass ? 0 : n }); talk(S, tw, pass ? 'pass' : 'toll', 0.5); if (!pass) S.hurt(n, 'toll'); },
  });

  /* ================================================================ MR. GROUT
     asks: what do I leave where he mops next? He does one row after the other, from the top, and then all of it again, a little slower every time, and he does not check whose they are. Yours do not come out of the paper any more: he has soaked them in */
  add('grout', 'Mr. Grout', { hp: 0.8 }, {
    name: 'Wet Floor', text: "He mops one row after the other. Your X's soak into the paper.", short: "He mops row after row. Your X's soak in.", more: 'The big mop takes two rows at a time.', tight: 'He is back with the mop a turn sooner.',
    start(S, tw) { tw.row = tw.round = 0; tw.rest = 1; tw.mop = null; },
    turn(S, tw) {
      tw.mop = null; if (tw.rest-- > 0) return show(S, []); const { rows } = S.D.size; if (tw.row >= rows) { tw.row = 0; tw.round++; } tw.mop = { row: tw.row, wide: Math.min(rows > 3 ? mad(S, 1, 2) : 1, rows - tw.row), dir: tw.row % 2 ? -1 : 1 };
      show(S, [Object.assign({ kind: 'band', text: '', tone: 'bad', icon: 'mop' }, tw.mop)]); if (lane(S, tw.mop).filter((c) => c.m === 'X').length > 1) talk(S, tw, 'telegraph', 0.15);
    },
    tick(S, tw) {
      const q = tw.mop; if (!q) return; tw.rest = 0; if (dizzy(S)) return; tw.mop = null; tw.row = q.row + q.wide; tw.rest = tw.round + (S.D.size.rows > 3 ? 1 : mad(S, 2, 1)); const L = lane(S, q).filter((c) => c.m), yours = L.filter((c) => c.m === 'X');
      S.twist('fire', Object.assign({ cells: L.map(pos) }, q)); if (L.length) S.rub(L, 'grout'); if (yours.length) S.soak(yours, 1, 'grout'); talk(S, tw, L.length ? 'twist' : 'dodged');
    },
  });

  /* ================================================================ KYLE
     asks: do I GO! now, or do I like this rule? He has no idea what counts, so he adds something: it never takes anything away from you, and it is the same for him. Another one after every GO!, so whoever does not like it knows what to do */
  /* what it says: [in his chalk, what counts for you, for him, what three of his cost then]. (R.lines in page.js; n: how wide the page is) */
  const BOARD = {
    square: ['2×2 COUNTS', () => ({ square: 4 }), () => ({ square: 3 })], corners: ['FOUR CORNERS COUNT', (n) => ({ corners: Math.max(4, n) }), () => ({ corners: 3 })], gaps: ['GAPS ARE FINE', () => ({ skip: 1 }), () => ({ skip: 1 })],
    longer: ['THREES ARE FOURS', () => ({ longer: 1 }), null, (bite) => bite + 1], double: ['EVERYTHING ×2', null, null, (bite) => bite * 2],
  };
  add('kyle', 'Kyle', { hp: 1.15, wit: -0.1 }, {
    name: 'Whatever, Man', text: 'After every GO! there is another rule on the board, for both of you.', short: 'After every GO! another rule on the board.', more: 'Two rules at once.', board: BOARD,
    start(S, tw) { tw.bite = S.D.foe.bite; tw.list = S.rng.shuffle(Object.keys(BOARD).filter((k) => k !== 'gaps' || S.D.size.cols > 3)); tw.at = 0; this.write(S, tw); },
    /* from here on this counts. What it costs is written into him, so that the HOLD button knows it as well */
    write(S, tw, n = mad(S, 1, 2)) {
      const L = (tw.rules = Array.from({ length: n }, (_, k) => tw.list[(tw.at + k) % tw.list.length])).map((k) => BOARD[k]), all = (j) => { const o = {}; L.forEach((q) => Object.assign(o, q[j] && q[j](S.D.size.cols))); return Object.keys(o).length ? o : null; };
      tw.you = all(1); tw.them = all(2); S.D.foe.bite = L.reduce((n, q) => (q[3] ? q[3](n) : n), tw.bite);
    },
    /* the next one. Never a rule that would hand him three O's that lie there already */
    other(S, tw) { for (let k = 0; k < tw.list.length && (!k || S.rows('O').length); k++) { tw.at++; this.write(S, tw); } if (S.rows('O').length) { tw.at = tw.list.indexOf('double'); this.write(S, tw, 1); } this.tell(S, tw); talk(S, tw); },
    tell(S, tw) { show(S, [{ kind: 'edge', side: 'top', text: tw.rules.map((k) => BOARD[k][0]).join(' + '), tone: 'bad', icon: 'board', rules: tw.rules.slice() }]); },
    yourShapes: (S, tw) => tw.you, theirShapes: (S, tw) => tw.them, xpress: (S, tw) => (tw.rules.includes('double') ? 2 : 1),
    page(S, tw) { this.tell(S, tw); }, went(S, tw) { this.other(S, tw); },
    /* an X of yours stood between his O's, and now it is gone? That does not count either */
    his(S, tw) { if (S.rows('O').length) this.other(S, tw); return false; },
  });

  /* ================================================================ MR. NIBBLES
     asks: what do I let him eat, and where do I want it back? He is one of the O's, and he is on his feet: one square every other turn, and one square every turn from half health on. If there is an X next to him he goes there and eats it, otherwise he runs to where the next one is.
     The paws show where he is going, before you write. What he has in his cheeks is marked on the page: there it will be again, and wet. Three in a row, one after the other, right in front of him: that is a line he keeps for you. He holds as many as the page has rows */
  const pet = (S) => S.D.cells.find((c) => c.m === 'O' && c.k === 'hamster');
  add('nibbles', 'Mr. Nibbles', { hp: 0.95 }, {
    name: 'Cheeks', text: "He eats X's next to him. GO! next to him, and they are all back.", short: "He eats X's. GO! next to him: all back.", more: 'He runs every turn now, not every other.',
    start(S, tw) { tw.cheeks = []; tw.path = []; tw.seat = -1; tw.nap = 0; },
    /* the first O that lies there is him, and so is the next one after he has run away */
    oKind: (S) => (pet(S) ? null : 'hamster'),
    /* One square. Of the X's next to him the one that was written last, until his cheeks are full; if there is none, the free square that brings him nearest to one. Never where he would be the third in a row */
    aim(S, tw) {
      const C = S.D.cells, p = pet(S), full = tw.cheeks.length >= S.D.size.rows; tw.seat = p ? p.i : -1; let to = null; if (p && !tw.nap) {
        const next = S.G.near[p.i].map((i) => C[i]).filter((c) => !three(S, [c.i], [p.i])), X = next.filter((c) => c.m === 'X'), far = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c)) + (Math.abs(a.r - b.r) + Math.abs(a.c - b.c)) / 100, mid = { r: (S.D.size.rows - 1) / 2, c: (S.D.size.cols - 1) / 2 };
        if (X.length && !full) to = X.reduce((a, b) => (b.at > a.at ? b : a)); else { const all = C.filter((c) => c.m === 'X' && !full), way = (c) => (all.length ? Math.min(...all.map((q) => far(c, q) - q.at / 1e5)) : far(c, mid)), L = next.filter(free); if (L.length) to = L.reduce((a, b) => (way(b) < way(a) ? b : a)); }
      }
      tw.path = to ? [to.i] : []; show(S, (tw.cheeks.length ? [{ kind: 'cells', cells: tw.cheeks.map((q) => pos(C[q.i])), text: 'x', tone: 'good' }] : []).concat(to ? [{ kind: 'arrow', from: pos(p), to: pos(to), icon: 'paws' }] : []));
    },
    turn(S, tw) { tw.nap = tw.ran && !S.D.foe.enraged ? 1 : 0; tw.ran = 0; this.aim(S, tw); }, wrote(S, tw) { this.aim(S, tw); },
    tick(S, tw) {
      const i = dizzy(S) ? -1 : tw.path.length ? tw.path[0] : -1, p = pet(S), c = S.D.cells[i]; tw.path = []; if (i < 0 || !p || c.shut || c.m === 'O' || three(S, [i], [p.i])) return;
      const ate = c.m === 'X'; tw.seat = i; tw.ran = 1; if (ate) { tw.cheeks.push({ i, k: c.k }); S.twist('fire', { from: pos(p), cells: [pos(c)], n: tw.cheeks.length }); S.rub([c], 'nibbles'); } S.move([{ from: p, to: c }], 'nibbles'); if (ate) talk(S, tw);
    },
    /* the stroke has gone over him, or past him: he is off, and everything falls out where he found it. What lies there now may be lit again */
    cleared(S, tw, x) {
      const C = S.D.cells, seat = tw.seat, L = tw.cheeks, p = pet(S); if (!L.length || seat < 0 || !(x.wiped.some((c) => c.i === seat) || x.cells.some((c) => S.G.near[seat].includes(c.i)))) return; tw.cheeks = []; tw.seat = -1; S.twist('spill', Object.assign({ n: L.length }, pos(C[seat]))); if (p) S.rub([p], 'nibbles');
      const far = (a, b) => Math.max(Math.abs(C[a].r - C[b].r), Math.abs(C[a].c - C[b].c)), back = []; for (const q of L) { const c = free(C[q.i]) ? C[q.i] : C.filter(free).sort((a, b) => far(a.i, q.i) - far(b.i, q.i) || a.i - b.i)[0]; if (c && S.put(c, q.k || 'x', 'nibbles')) back.push(c); } S.soak(back, 1, 'nibbles'); talk(S, tw, 'spill', 0.6);
    },
  });

  /* ================================================================ PERCY
     asks: where do I want his O? What you build here he builds over there, and he has it when you have it: then the one who strikes first is the better pupil. In the middle of the page there is nothing across, and he has to think for himself: that takes him a while */
  const across = (S, i) => S.D.cells[S.D.cells.length - 1 - i];
  add('percy', 'Percy', { os: 0.25, sees: 0.3, small: { os: 0 } }, {
    name: 'Ooh! Me! Me!', text: 'He writes an O straight across from your X. GO!, and both are gone.', short: 'His O goes straight across from your X.', more: 'One O more, every fourth turn.',
    likes: (S, tw, c) => (across(S, c.i).m === 'X' ? 2 : 0),                                                       // whatever you did, only over there
    start(S, tw) { tw.last = -1; }, phase(S) { S.D.foe.os += 0.25; },
    wrote(S, tw, c, src) { if (src === 'hand') tw.last = c.i; },
    /* three in a row he does not get by copying: his arm goes up, and that is all. From the next turn on it is pencilled in like any other */
    pen(S, tw, c) {
      const i = tw.last, o = i < 0 ? null : across(S, i); if (S.wins(c) || !o) return null; tw.last = -1; const cells = [pos(S.D.cells[i]), pos(o)]; if (o.i === i) { talk(S, tw, 'middle', 0.5); if (S.rng() >= S.D.foe.wit) { S.twist('ooh', { cells: [pos(o)] }); return []; } } if (!free(o)) return null; if (S.wins(o)) { S.twist('ooh', { cells }); talk(S, tw, 'ooh', 0.5); return null; }
      S.twist('fire', { cells }); talk(S, tw); return [S.scrawl(o, 'copy', 'foe')];
    },
    cleared(S, tw, x) { S.rub(x.went.map((q) => across(S, q.c.i)).filter((c) => c.m === 'O' && c.k === 'copy'), 'percy'); },
  });

  /* ================================================================ MOE
     asks: how much can I write before a light goes on? In the dark the page is yours. But for every turn he sleeps he dreams of a square, and once he is up he writes on all of them, one a turn on top of what everybody writes. An X on his dream, and that one is gone */
  add('moe', 'Moe', { sees: 0.2 }, {
    name: 'Do Not Wake Him', text: 'He sleeps until a line lights up. Then he catches up, two a turn.', short: 'He sleeps until a line of yours lights up.', more: 'He stays up, and every third turn he writes one more.',
    start(S, tw) { tw.up = false; tw.dream = []; tw.k = 0; }, phase(S) { S.D.foe.os += 0.34; },
    late: (S, tw) => (tw.dream = tw.dream.filter((i) => free(S.D.cells[i]))),
    turn(S, tw) {
      tw.k = 0; if (!tw.up && S.rows('X').length) this.wake(S, tw); const L = tw.up || this.late(S, tw).length > 6 ? [] : S.open('O').filter((c) => !tw.dream.includes(c.i) && !S.wins(c) && !three(S, tw.dream.concat(c.i))); if (L.length) tw.dream.push(S.wish(L).i); this.tell(S, tw);
    },
    extraOs(S, tw) { return tw.up ? (this.late(S, tw).length ? 1 : 0) : -99; },
    /* zzz: he is only dreaming of it. Once he is up it is a square he is going to write on */
    tell(S, tw) { const cells = this.late(S, tw).map((i) => pos(S.D.cells[i])); show(S, cells.length || !tw.up ? [Object.assign({ kind: 'cells', cells, tone: 'bad', n: cells.length }, tw.up ? { text: 'o' } : { icon: 'sleep' })] : []); },
    wake(S, tw) { tw.up = true; S.twist('wake', { n: tw.dream.length }); S.say('wake', 1, { as: 'twist' }); },
    wrote(S, tw) { if (!tw.up && S.rows('X').length) { this.wake(S, tw); S.D.takes = R.pencils(S.D.foe.os, S.D.turn) + (this.late(S, tw).length ? 1 : 0); } this.tell(S, tw); },
    his(S, tw) { if (tw.up) return false; S.twist('snore', {}); return true; },
    pen(S, tw, c) { const L = tw.k++ && !S.wins(c) ? this.late(S, tw).filter((i) => !S.wins(S.D.cells[i])) : []; if (!L.length) return null; tw.dream = tw.dream.filter((i) => i !== L[0]); return [S.scrawl(S.D.cells[L[0]], null, 'foe')]; },
    tick(S, tw) { if (!tw.up) return; if (!dizzy(S)) talk(S, tw); if (mad(S, false, true) || S.D.lit.length || this.late(S, tw).length) return; tw.up = false; S.twist('sleep', {}); S.say('asleepIntro', 0.6, { as: 'twist' }); },
  });
  { const p = R.SUBJECTS.moe; if (p.say.asleepIntro) p.say.intro = p.say.asleepIntro; }      // he is asleep when you sit down

  /* ================================================================ TIMMY is five, and his fight is the first one of somebody's life. He has no idea, so he helps. There are five things to find out, one after the other, and each of them is a drawing of his that wants to be finished:
       go      three in a row, and GO!                he writes where he is not in your way
       press   what INK x PRESS is                    he can do X, too: a big one, and there is a hole in the middle. One X, two lines
       red     a red pencil, and how to stop it       two O's in a row. If you let him he has three, and gives you your hearts back: he has only licked them
       hold    HOLD, and a second line                a box, two by two: whatever you write there is another line. He waits for you, and he can only be in the way of one of them
       soak    a soaked square hits harder            the big X once more, and this time he has colored it in: the same five X's, and twelve times as much
     So that nothing comes before its time he licks the ink off the paper until then. Whoever finds something out sooner is not told again, whoever does not want to is asked twice and no more.
     To have room he eats his O's, and once a crayon, to be strong again. He never takes an X away.
     tw.lesson is what it is about just now, tw.at the squares where it happens, tw.seen what has been found out: for whoever wants to explain it (src/ui/coach.js finds all of it on the page) */
  const LESSONS = ['go', 'press', 'red', 'hold', 'soak'], who = (S, m) => S.D.cells.filter((c) => c.m === m).map((c) => c.i);
  /* the middle of the page: on 3x3 all of it */
  const desk = (S, c) => { const { rows, cols } = S.D.size, a = (rows - 3) >> 1, b = (cols - 3) >> 1; return c.r >= a && c.r < a + 3 && c.c >= b && c.c < b + 3; }, threes = (S) => S.G.threes.filter((t) => t.every((i) => desk(S, S.D.cells[i])));
  /* so many lines one more mark on this square would make, if they stood like that · where it would make one · what is still in it for you */
  const makes = (S, i, L) => S.G.thru[i].filter((t) => t.every((j) => j === i || L.includes(j))).length, holes = (S, L, taken) => S.D.cells.filter((c) => !c.shut && !L.includes(c.i) && !taken.includes(c.i) && makes(S, c.i, L)).map((c) => c.i);
  const yours = (S, O, X) => S.G.threes.reduce((v, t) => (t.some((i) => O.includes(i)) ? v : v + [1, 4, 14, 0][t.filter((i) => X.includes(i)).length]), 0);
  /* what he can draw. x: an X there · o: an O there · at: these squares stay free, that is where it happens · v: how pretty it is */
  const DRAWS = {
    /* corner to corner is the prettiest, then a plus */
    press(S) { const T = threes(S), C = S.D.cells; return T.flatMap((a, n) => T.slice(n + 1).map((b) => [a, b, a.filter((i) => b.includes(i))])).filter((q) => q[2].length === 1).map(([a, b, [m]]) => { const x = a.concat(b).filter((i) => i !== m), all = (f) => x.every((i) => f(C[i].r === C[m].r, C[i].c === C[m].c)); return { x, o: [], at: [m], v: all((r, c) => !r && !c) ? 4 : S.G.side[m].length > 3 && all((r, c) => r || c) ? 1.5 : 0 }; }); },
    red: (S) => threes(S).flatMap((t) => t.map((m) => ({ x: [], o: t.filter((i) => i !== m), at: [m], v: 0 }))),
    hold(S) { const { cols } = S.D.size; return S.D.cells.map((c) => [c.i, c.i + 1, c.i + cols, c.i + cols + 1]).filter((q) => S.D.cells[q[0]].c < cols - 1 && q.every((i) => S.D.cells[i] && desk(S, S.D.cells[i]))).map((x) => ({ x, o: [], at: holes(S, x, []), v: 0 })); },
    soak: (S) => DRAWS.press(S).map((q) => Object.assign(q, { wet: q.x.concat(q.at) })),
  };
  /* He takes the picture that costs him the fewest crayons. O's in the way he eats, what you have written stays. Nothing of it is lit yet: that is for you */
  function draw(S, tw, kind) {
    const C = S.D.cells, X = who(S, 'X'), O = who(S, 'O'); let best = null, top = -1e9; for (const q of DRAWS[kind](S)) {
      const x = [...new Set(X.concat(q.x))], at = kind === 'hold' ? holes(S, x, []) : q.at; if (q.o.concat(kind === 'hold' ? [] : at).some((i) => C[i].m === 'X') || q.x.concat(q.o, at).some((i) => C[i].shut) || S.G.threes.some((t) => t.every((i) => x.includes(i)))) continue;
      let o = O.filter((i) => !q.x.includes(i) && !at.includes(i)).concat(q.o.filter((i) => !O.includes(i))); if (kind === 'red') { if (holes(S, o, x).length !== 1 || S.G.threes.some((t) => t.every((i) => o.includes(i)))) o = q.o; if (holes(S, o, x).join() !== at.join()) continue; }      // one red pencil, and not two
      if (kind === 'hold' && (at.length < 3 || at.some((i) => makes(S, i, x) > 1))) continue;                                                                                                                                          // no X may do two things at once
      const v = q.v - q.x.filter((i) => !X.includes(i)).length - 0.6 * O.filter((i) => !o.includes(i)).length + (kind === 'red' ? 0.15 * yours(S, o, x.concat(at)) : 0); if (v > top) { top = v; best = Object.assign({}, q, { o, at }); }
    }
    if (!best) return false; const at = (L) => L.map((i) => C[i]); S.rub(at(O.filter((i) => !best.o.includes(i))), 'timmy'); if (best.wet) S.soak(at(best.wet), R.TUNING.soakMax, 'timmy');
    at(best.x).filter(free).forEach((c) => S.put(c, 'x', 'timmy')); at(best.o).filter(free).forEach((c) => S.scrawl(c, 'crayon', 'foe')); tw.x = best.x; tw.at = best.at; return true;
  }
  /* what he says here is more important than whatever he would have said */
  const says = (S, line) => { if (S.sim) return; if (S.word) S.ev.splice(S.ev.indexOf(S.word.e), 1); const e = { t: 'say', key: 'telegraph', line }; S.word = { e, w: 9, was: S.D.spoke }; S.D.spoke = S.D.turn; S.emit(e); };
  const LINES = {
    press: ['Ow! Yum, blue! I can do X, too. Mine has a hole in it.', "There's still a hole in it. Can you fix it?"], red: ["Now I'm doing three. Don't look.", "I'm doing three AGAIN. Don't look AGAIN."],
    hold: ["Look, a box! Now do TWO at the same time. I'll wait.", "Two at the SAME time. I'll wait. I'm good at waiting."], soak: ["I ate the green one. I'm strong again! And I colored it in.", 'I colored it in again. My hand is blue now.'],
    poke: "It's wiggling! Can I poke it? No? Okay.", bit: 'Three! Here, you can have it back. I only licked it.',
  };
  R.addPerson({ id: 'timmy', title: 'Kindergarten', solo: true, student: 'Timmy', boss: null, signature: null, special: null, twist: {
    name: 'Crayons', short: 'Kindergarten. He is five.', text: 'No trick. He is five, and he eats the crayons.', worse: [], more: '', oKind: () => 'crayon',
    start(S, tw) { Object.assign(S.D.foe, { hp: 300, hpMax: 300, bite: 2, os: 1, lead: 0, wit: 0, sees: 0 }); Object.assign(tw, { lesson: 'go', seen: {}, tries: {}, at: [], x: [], n: 0 }); },
    /* what comes next: the first thing that nobody has found out yet. The last picture he keeps until it has hit him */
    next: (tw) => LESSONS.find((k) => !tw.seen[k]) || 'soak',
    /* everything is big when you are five, and the king does not fall over before the best part */
    ink(S, tw) { S.tier = (n) => (n < 40 ? 2 : n < 100 ? 3 : n < 300 ? 4 : 5); S.floor = () => (tw.lesson === 'soak' ? 0 : 1); return 0; },
    cleared(S, tw, x) { if (tw.lesson === 'soak') tw.seen.soak = 1; else S.soak(x.cells, -9, 'timmy'); },
    wrote(S, tw, c, src) { if (src === 'hand' && S.D.plan.includes(c.i)) tw.seen.red = 1; },
    went(S, tw, x) { const two = x.lines.length > 1; tw.seen.go = 1; if (two) tw.seen.press = 1; if (two && x.held) tw.seen.hold = 1; },
    took(S, tw) { if (tw.tries.red > 1) tw.seen.red = 1; says(S, LINES.bit); R.heal(S, S.run.heartsMax, 'timmy'); },
    his(S, tw) {
      const D = S.D, C = D.cells, X = who(S, 'X'), O = who(S, 'O'), hold = tw.lesson === 'hold'; if (dizzy(S)) return true; const red = D.plan.map((i) => C[i]).find((c) => free(c) && S.wins(c)); if (red) { S.scrawl(red, 'crayon', 'foe'); return true; } if (D.held === 1 && !tw.poke) { tw.poke = 1; says(S, LINES.poke); }
      if (this.next(tw) !== tw.lesson) return true;      // there is something else to do now, and he has only two hands
      /* an O where it does the least harm. Is there not much room left he eats two instead */
      const room = S.open('O').filter((c) => !S.wins(c) && (hold ? D.held && holes(S, X, O).length > 2 : !tw.at.includes(c.i))); if (room.length < 3 && O.length > 1) { S.rub(O.map((i) => ({ i, v: yours(S, O.filter((j) => j !== i), X) })).sort((a, b) => b.v - a.v).slice(0, 2).map((q) => C[q.i]), 'timmy'); return true; }
      let best = null, top = -1e9; for (const c of room) { const o = O.concat(c.i), v = yours(S, o, X) - (holes(S, o, X).length ? 6 : 0) - c.i * 0.01; if (v > top) { top = v; best = c; } } if (best) S.scrawl(best, 'crayon', 'foe'); return true;
    },
    /* is what he has drawn still good for something? */
    fine(S, tw) { const C = S.D.cells, k = tw.lesson, X = who(S, 'X'); return k === 'red' ? free(C[tw.at[0]]) && S.wins(C[tw.at[0]]) : tw.x.every((i) => C[i].m === 'X') && (k === 'hold' ? S.D.lit.length > 1 || holes(S, X, who(S, 'O')).length > 0 : tw.at.every((i) => C[i].m !== 'O')); },
    tick(S, tw) {
      const D = S.D; tw.n++; for (let now = this.next(tw); now !== 'go'; now = this.next(tw)) {
        if (now === tw.lesson && this.fine(S, tw) && (now === 'soak' || tw.n < 5)) return; if (now === 'red' && dizzy(S)) return; const t = tw.tries[now] || 0;
        if ((t < 2 || now === 'soak') && draw(S, tw, now)) { tw.tries[now] = t + 1; tw.lesson = now; tw.n = 0; D.foe.sees = now === 'red' ? 1 : 0; if (now === 'soak' && !t) S.mend(D.foe.hpMax); says(S, LINES[now][Math.min(t, 1)]); return; }
        if (now === 'soak') return; tw.seen[now] = 2;
      }
    },
  } });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

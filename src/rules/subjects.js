/* TIC TAC GO — who sits across from you: fifteen classmates and the principal. One trick each (twist), and a special once they have turned into a boss.
   Eight of them live here, the other eight in subjects-b.js, Detention in detention.js. What they say is in voices.js.

     history    he rides back to where your last line was            GO! again somewhere else, or stand in his way?
     myth       one of her O's flies along an arrow                  that square, or my own?
     biology    her O's are mice, and run from your X's              from which side do I write?
     physics    everything falls                                     what comes to rest where, and what comes down when this line goes?
     chemistry  whoever writes on the flask blows up all around it   set it off, or GO! before she does?
     math       every fifth mark changes sides                       where does the X hurt least that will be an O?
     art        PRESS x2 through the golden frame                    hold until there is a line through it?
     music      every fourth turn is loud                            hold until then?

   A trick is ONE rule, the same in every turn, on every page from 3x3 to 7x7. It gives you something as well as it takes something, it lies on the page before it does anything (docs/CONTRACTS.md, Signs), and it leaves GO! and HOLD alone.
   Whoever adds or moves an O asks S.wins(c) first: only a red pencil or an announced special ever finishes a line of theirs.
   text, short: what stands on their card and under their name. boss: what is different once he is one, for the card
   page: { hp, bite, os, lead, wit, sees, mind } makes somebody different in the numbers: added to what the floor says, hp multiplied. mind above 1: goes for his own lines, below 1: is there to stop you. small: { os: 0 } what is different about that on 3x3

   Hooks get (S, tw, ...): S the running step (fight.js), tw a small bag that lives in the fight and in every copy of it. Plain numbers in there, no squares
     start  page  turn       the fight, a page, your turn begins                          looked      the red pencils are out (S.D.plan): change them
     likes(c)                how much they want that square, when they are being clever   oKind       what their next O looks like
     wrote(c, src)           an X has appeared on c                                       extraOs     so many O's more in this turn
     his                     they write now. true: it has been done in here               pen(c)      they are about to write on c: do something else (S.scrawl) and return the squares that have an O now
     cleared(x)  went(x)     a link of your attack has hit, the whole attack is over      ink(x) press(x) xpress(x)
     bites(x)  took(x)       three O's are about to cost x.hearts, have done it           tick        they have written (or were reeling)
     yourShapes theirShapes  what counts as a line (page.js)                              phase(n)    a boss gets up again (S.D.foe.enraged from now on)
     moved                   the page may be another one now, whoever has done it: a mark, an eraser, a brush, something out of your pocket. Only there to tell again what lies on it
   A special: aim(S) says what would come now, { cells, row?, col?, ... }, or nothing. Then it is on the table for one turn (S.D.omen), and fire(S, omen) does it. Whoever is reeling can not: a GO! puts it off by a turn
     follow(S, omen)         the squares it would hit as things stand. Asked again after everything you do, so that what is marked is what will be hit. The principal borrows specials: they know nothing but the omen
     from  rest  busy        so many X's have to be on the page before it is worth his while · so many turns more until the next one · so many O's fewer in the turn it comes (1 if it does not say: nobody has three hands)
     worse                   what is different in his second round, for the card: "From half health on: ..." It is the power he leaves behind, or close to it */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}), SUBJECTS = (R.SUBJECTS = {});
  R.person = (id) => SUBJECTS[id] || SUBJECTS.history;
  /* the last words of a line stay together on their strip of paper, the same as in voices.js */
  const glue = (s) => s.replace(/ /g, '\u00a0'), cut = (s) => { const m = /^(.*[.!?]['"]?) (.+)$/.exec(s); return m && m[2].length < 37 ? m[1] + ' ' + glue(m[2]) : s.replace(/ (\S+) (\S+)$/, '\u00a0$1\u00a0$2'); };
  /* { id, title, student, boss, bossTitle, signature, page, say, twist: { name, text, short, boss, ...hooks }, special: { name, text, short, worse, aim, follow, fire } } */
  R.addPerson = (s) => { const own = {}; for (const k in s.say) own[k] = /yearbook|ematch/.test(k) ? s.say[k] : s.say[k].map(cut); s.say = Object.assign({}, R.VOICES && R.VOICES[s.id], own); s.twist = s.twist || {}; s.special = s.special || null; SUBJECTS[s.id] = s; return s; };

  const free = (c) => !!c && !c.m && !c.shut, at = (c) => ({ r: c.r, c: c.c }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const near = (S, c) => S.G.near[c.i].map((i) => S.D.cells[i]), rowOf = (S, r) => S.D.cells.filter((c) => c.r === r), colOf = (S, k) => S.D.cells.filter((c) => c.c === k), xs = (S) => S.D.cells.filter((c) => c.m === 'X');
  const count = (list, who) => list.filter((c) => c.m === who).length, mad = (S, calm, worse) => (S.D.foe.enraged ? worse : calm), lord = (S, kid, boss) => (S.D.foe.boss ? boss : kid);
  /* the best of a list, by a number and a little luck */
  const best = (S, list, f, luck = 0.9) => { let out = null, top = -1e9; for (const q of list) { const v = f(q) + S.rng() * luck; if (v > top) { top = v; out = q; } } return out; };
  /* would an O here finish a line of theirs, if some had one more (plus) and some had none any more (less)? */
  const third = (S, i, plus, less) => S.G.thru[i].some((t) => t.every((j) => j === i || plus.includes(j) || (S.D.cells[j].m === 'O' && !less.includes(j))));
  /* where they write if it can not be there: anywhere else that finishes nothing, or nowhere */
  const elsewhere = (S, not) => { const L = S.open('O').filter((q) => !not(q) && !S.wins(q)); return L.length ? S.wish(L) : null; };
  /* what an X is worth to you on this square: the threes that can still become something */
  const dear = (S, c) => S.G.thru[c.i].reduce((v, t) => { let x = 0; for (const j of t) if (j !== c.i) { const q = S.D.cells[j]; if (q.m === 'O' || q.shut) return v; if (q.m === 'X') x++; } return v + [1, 4, 12][x]; }, c.soak);
  /* their signs on the page, told only when something is different. What you have put there yourself (by) stays */
  const show = (S, list) => { const all = list.concat(S.D.signs.filter((q) => q.by)); if (!same(all, S.D.signs)) S.signs(all); };
  /* what they say when the trick bites: the first time for certain */
  const talk = (S, tw) => { if (S.say('twist', tw.said ? 0.2 : 1)) tw.said = true; };
  /* a boss in his second round: what every HOLD costs you from now on stands under the page, and it costs nothing before it has stood there */
  const second = (S) => S.D.foe.boss && S.D.foe.enraged, holding = (S) => S.D.held > 0 && S.D.lit.length > 0, toll = (S, tw, text) => { tw.toll = second(S) ? 1 : 0; return tw.toll ? [{ kind: 'edge', side: 'bottom', text, tone: 'bad' }] : []; };
  /* O's on all of these, one after the other, and never a third in a row */
  const drop = (S, cells, k) => cells.forEach((c) => { if (free(c) && !S.wins(c)) S.scrawl(c, k, 'special'); });

  const retell = (S) => { const o = S.D.omen, sp = o && (SUBJECTS[o.id] || {}).special; if (!sp || !sp.follow) return; const cells = sp.follow(S, o).map(at); if (same(cells, o.cells)) return; S.D.omen = Object.assign({}, o, { cells }); S.emit(Object.assign({ t: 'omen', again: true }, S.D.omen)); };
  const add = (s) => {
    const T = s.twist, p = s.special, { wrote, went, extraOs, tick } = T, { aim, fire } = p, busy = p.busy === undefined ? 1 : p.busy, old = (f, ...a) => (f ? f.apply(T, a) : undefined);
    p.aim = (S) => { if (xs(S).length < (p.from || 0)) return null; const q = aim.call(p, S); if (q) S.D.takes = Math.max(0, S.D.takes - busy); return q; };
    p.fire = (S, o) => { if (S.D.foe.subject === s.id) S.D.mem.calm += (p.rest || 0) + (p.from && S.D.size.cols > 5 ? 1 : 0); fire.call(p, S, o); };      // on a big page it takes you longer to build something, and him as well
    T.wrote = (S, tw, c, src) => { old(wrote, S, tw, c, src); retell(S); }; T.went = (S, tw, x) => { old(went, S, tw, x); retell(S); }; T.moved = retell;
    /* whoever is reeling can not do it either: a GO! puts it off by a turn. And in the turn it comes nobody has a third hand to write with */
    T.tick = (S, tw) => { old(tick, S, tw); const { D } = S; if (D.omen && D.away === D.turn) { D.omen = Object.assign({}, D.omen, { in: 2 }); S.twist('stuck'); } else retell(S); };
    T.extraOs = (S, tw) => { const { D } = S; if (D.omen && D.omen.in > 1) D.omen = Object.assign({}, D.omen, { in: 1 }); return (old(extraOs, S, tw) || 0) - (D.omen ? busy : 0); };
    return R.addPerson(s);
  };

  /* ================================================================ HISTORY
     you know where his next O's go, so everywhere else is yours for two turns. But then he has two in a row, on squares you have soaked
     the boss asks: who stands in their way, and where? The left end stops all of them */
  const room = (S, L) => L.some((_, j) => j + 2 < L.length && [0, 1, 2].every((k) => { const c = S.D.cells[L[j + k]]; return c.m !== 'X' && !c.shut; }));
  add({
    id: 'history', title: 'History', student: 'Norm', boss: 'Napoleon', bossTitle: 'NAPOLEON, EMPEROR OF THE BOARD', signature: 'bicorneHat', page: { wit: -0.1, sees: -0.15 },
    twist: {
      name: 'History Repeats', text: 'Where your last line was, he wants his next one.', short: 'He wants a line where your last one was.', boss: "Two O's ride there at once.",
      flags(S, tw) { const L = (tw.line || []).map((i) => S.D.cells[i]).filter(free); show(S, L.length ? [{ kind: 'cells', cells: L.map(at), tone: 'bad', icon: 'flag' }] : []); },
      /* the longest one, if there were several */
      went(S, tw, x) { const L = x.lines.reduce((a, l) => (l.len > a.len ? l : a)).i.slice(); tw.line = room(S, L) ? L : null; this.flags(S, tw); },
      turn(S, tw) { if (tw.line && !room(S, tw.line)) tw.line = null; this.flags(S, tw); },
      /* and there he does not overlook anything. (Napoleon does: he has a horse to look after) */
      looked(S, tw) { const D = S.D; if (!D.foe.boss && D.takes && !D.plan.length && (tw.line || []).some((i) => free(D.cells[i]) && S.wins(D.cells[i]))) D.plan = S.open('O').filter((c) => S.wins(c)).map((c) => c.i); },
      wrote(S, tw, c) { if (!tw.line || !tw.line.includes(c.i)) return; if (room(S, tw.line)) return this.flags(S, tw); tw.line = null; S.twist('stop', at(c)); this.flags(S, tw); },
      /* on a horse */
      pen(S, tw, c) {
        if (!tw.line || S.wins(c)) return null; const out = []; for (let n = lord(S, 1, 2); n > 0; n--) { const to = best(S, tw.line.map((i) => S.D.cells[i]).filter((q) => free(q) && !S.shuns(q) && !S.wins(q)), (q) => S.likes(q)); if (!to) break; S.twist('back', { cells: [at(to)] }); S.scrawl(to, 'cavalry', 'foe'); out.push(to); }
        if (!out.length) return null; this.flags(S, tw); talk(S, tw); return out;
      },
    },
    special: {
      name: 'Grande Charge', rest: 2, text: "Two O's ride into the marked row until an X stands in the way.", short: "O's ride in until an X stops them.", worse: "Three O's.",
      ride(S, r, n) { const out = []; for (const c of rowOf(S, r)) { if (c.m === 'X' || c.shut || out.length === n) break; if (!c.m) out.push(c); } return out; },
      /* in the first round they only take up position: three in a row would be too much for the first time */
      aim(S) { const n = mad(S, 2, 3), L = []; for (let r = 0; r < S.D.size.rows; r++) { const q = this.ride(S, r, n), i = q.map((c) => c.i); if (q.length > 1 && (n > 2 || !i.some((j) => third(S, j, i, [])))) L.push({ r, q }); } const go = best(S, L, (k) => k.q.length, 2); return go && { row: go.r, n, cells: go.q.map(at) }; },
      /* only where he has said, and as far as no X stands in the way */
      follow(S, o) { const said = o.cells.map((q) => S.at(q).i); return this.ride(S, o.row, 99).filter((c) => said.includes(c.i)); },
      /* and never three in a row with an O he has only just written: nobody could have seen that coming (D.seen: what stood there at the start of your turn) */
      fire(S, o) { const C = S.D.cells, said = o.cells.map((q) => S.at(q).i), seen = S.D.seen, old = (i, c) => i === c.i || (C[i].m === 'O' && (seen === undefined || C[i].at <= seen || said.includes(i))); this.follow(S, o).forEach((c) => { if (S.G.thru[c.i].some((t) => t.every((i) => i === c.i || C[i].m === 'O') && !t.every((i) => old(i, c)))) return; S.scrawl(c, 'cavalry', 'special'); }); },
    },
  });

  /* ================================================================ MYTH
     the square it leaves is open again, and you know where it goes. Do you take that square, or your own?
     the boss asks: which X can I spare up there? Lightning takes the highest one */
  const winged = (S) => S.D.cells.filter((c) => c.m === 'O' && c.k === 'sandal');
  add({
    id: 'myth', title: 'Greek Mythology', student: 'Zoe', boss: 'Zeus', bossTitle: 'ZEUS, GOD OF POP QUIZZES', signature: 'stolenThunder', page: { hp: 0.95, sees: 0.1 },
    twist: {
      name: 'Winged Sandals', text: 'An O with wings flies to the end of its arrow. Get there first.', short: 'An O with wings flies along its arrow.', boss: 'One more O with wings.',
      wings: (S) => lord(S, 1, 2) + (S.D.size.cols > 5 ? 1 : 0),
      oKind(S) { return winged(S).length < this.wings(S) ? 'sandal' : null; },
      arrows(S, tw) { tw.hops = tw.hops.filter((h) => { const a = S.D.cells[h.from]; return a.m === 'O' && a.id === h.id && free(S.D.cells[h.to]); }); show(S, tw.hops.map((h) => ({ kind: 'arrow', from: at(S.D.cells[h.from]), to: at(S.D.cells[h.to]) }))); },
      /* it never sits still. A clever one flies where it is in your way */
      turn(S, tw) {
        tw.hops = []; for (const w of winged(S)) { const less = [w.i], L = near(S, w).filter((c) => free(c) && !S.shuns(c) && !tw.hops.some((h) => h.to === c.i) && !third(S, c.i, tw.hops.map((h) => h.to), less.concat(tw.hops.map((h) => h.from)))); if (!L.length) continue; const { id } = w, clever = S.rng() < S.D.foe.wit; w.m = null; const to = best(S, L, (c) => (clever ? S.likes(c) : 0)); w.m = 'O'; tw.hops.push({ id, from: w.i, to: to.i }); }
        this.arrows(S, tw);
      },
      wrote(S, tw, c) { const n = (tw.hops || []).length; if (!n) return; const hit = tw.hops.some((h) => h.to === c.i); this.arrows(S, tw); if (hit) S.twist('stop', at(c)); },
      went(S, tw) { if (tw.hops) this.arrows(S, tw); },
      /* nobody writes where one of them is about to land */
      pen(S, tw, c) { const taken = (q) => (tw.hops || []).some((h) => h.to === q.i); if (S.wins(c) || !taken(c)) return null; const to = elsewhere(S, taken) || c; S.scrawl(to, this.oKind(S), 'foe'); return [to]; },
      tick(S, tw) {
        const L = tw.hops || []; tw.hops = []; show(S, []); for (const h of L) { const a = S.D.cells[h.from], b = S.D.cells[h.to]; if (a.m !== 'O' || a.id !== h.id || !free(b) || third(S, b.i, [], [a.i])) continue; S.twist('fly', { from: at(a), to: at(b) }); S.move([{ from: a, to: b }], 'myth'); talk(S, tw); }
      },
    },
    special: {
      name: 'Thunderbolt', from: 3, rest: 1, text: 'Lightning hits your highest X. Write one above it, or GO!', short: 'Lightning hits your highest X.', worse: "It leaves O's slanted next to it.",
      /* of two that are as high as each other the marked one (was): an O that comes flying is no reason to hit somebody else */
      high: (S, was) => xs(S).map((c) => ({ c, on: same(at(c), was), v: dear(S, c) })).sort((a, b) => a.c.r - b.c.r || b.on - a.on || b.v - a.v || a.c.i - b.c.i).map((q) => q.c)[0],
      sparks: (S, c) => near(S, c).filter((q) => q.r !== c.r && q.c !== c.c && free(q)),
      aim(S) { const c = this.high(S); return c ? { fork: S.D.foe.enraged, cells: [c].concat(mad(S, [], this.sparks(S, c))).map(at) } : null; },
      follow(S, o) { const c = this.high(S, o.cells[0]); return c ? [c].concat(o.fork ? this.sparks(S, c) : []) : []; },
      fire(S, o) { const [c, ...more] = this.follow(S, o); if (!c) return; S.rub([c], 'special'); drop(S, more, null); },
    },
  });

  /* ================================================================ BIOLOGY
     from which side do I write, so that it runs where I want it?
     the boss asks: which hole do I sit on? */
  /* away from the X, one square: straight ahead, else a little to the side, else to the side */
  const WAYS = (a, b) => (a && b ? [[a, b], [a, 0], [0, b], [a, -b], [-a, b]] : a ? [[a, 0], [a, 1], [a, -1], [0, 1], [0, -1]] : [[0, b], [1, b], [-1, b], [1, 0], [-1, 0]]);
  add({
    id: 'biology', title: 'Biology', student: 'Bea', boss: 'Mother Nature', bossTitle: 'MOTHER NATURE, PTA PRESIDENT', signature: 'beanstalk', page: { hp: 1.1, sees: 0.2, wit: 0.1, mind: 1.6 },
    twist: {
      name: 'Mice', text: "Her O's are mice. Write next to one and it runs away.", short: 'An X next to a mouse, and it runs.', boss: 'They run two squares.',
      oKind: () => 'mouse',
      likes: (S, tw, c) => (near(S, c).some((q) => q.m === 'X') ? 3 : 0),                                        // there are crumbs where you sit
      /* second round: whoever holds gives them time. Not if she is too dizzy to write, or out of the room */
      turn(S, tw) { show(S, toll(S, tw, 'HOLD: 1 mouse')); },
      his(S, tw) { if (!holding(S) || !tw.toll || S.D.away === S.D.turn) return; const L = S.D.cells.filter((c) => free(c) && !S.wins(c) && near(S, c).some((q) => q.m === 'O')), c = best(S, L, (q) => S.likes(q)); if (c) { S.twist('fire', { cells: [at(c)] }); S.scrawl(c, 'mouse', 'biology'); } },
      wrote(S, tw, c) {
        const list = [], less = [], plus = []; for (const q of near(S, c)) if (q.m === 'O') for (const [y, x] of WAYS(q.r - c.r, q.c - c.c)) { const room = (k) => { const to = S.at({ r: q.r + y * k, c: q.c + x * k }); return free(to) && !plus.includes(to.i) ? to : null; }, ok = (to) => to && !third(S, to.i, plus, less.concat(q.i)), one = room(1), two = lord(S, 1, 2) > 1 && one && room(2), to = ok(two) ? two : ok(one) ? one : null; if (!to) continue; list.push({ from: q, to }); less.push(q.i); plus.push(to.i); break; }
        if (list.length) { S.twist('run', { cells: list.map((k) => at(k.to)) }); S.move(list, 'biology'); talk(S, tw); }
      },
    },
    special: {
      name: 'Stampede', rest: 1, text: 'A mouse jumps out of every marked hole. An X closes one.', short: 'A mouse out of every hole.', worse: 'Every HOLD brings one more mouse.',
      aim(S) { const L = S.open('O').filter((c) => !S.wins(c)), out = []; while (L.length && out.length < 3) { const c = best(S, L, (q) => S.likes(q), 6); out.push(c); L.splice(L.indexOf(c), 1); } return out.length > 1 ? { cells: out.map(at) } : null; },
      follow: (S, o) => o.cells.map((q) => S.at(q)).filter(free),
      fire(S, o) { drop(S, this.follow(S, o), 'mouse'); },
    },
  });

  /* ================================================================ PHYSICS
     what do I put under it, and who gets the square on top? And what falls into place when this line goes?
     the boss asks: what can I spare to lay on top of that column? */
  /* which way is down? A column, from where things are written to where they come to rest. In Newton's second round that is up */
  const shaft = (S, k) => { const col = colOf(S, k); return S.D.tw.up ? col.reverse() : col; };
  /* where something comes to rest that is written into this column */
  const floor = (S, k) => { let to = null; for (const c of shaft(S, k)) { if (!free(c)) break; to = c; } return to; }, floors = (S) => Array.from({ length: S.D.size.cols }, (_, k) => floor(S, k)).filter(Boolean);
  /* everything falls until something holds it up. O's that would line up by falling break: nobody could have seen that coming */
  function fall(S) {
    const was = new Set(); let n = 0; for (;;) {
      const list = []; for (let k = 0; k < S.D.size.cols; k++) { const col = shaft(S, k); let low = col.length - 1; for (let r = low; r >= 0; r--) { const c = col[r]; if (c.shut) low = r - 1; else if (c.m) { if (low > r) list.push({ from: c, to: col[low] }); low--; } } }
      if (list.length) { S.move(list, 'physics'); n += list.length; list.forEach((q) => was.add(q.to.id)); } const L = was.size ? S.rows('O') : [], c = L.length ? L[0].i.map((i) => S.D.cells[i]).find((q) => was.has(q.id)) : null; if (!c) return n; S.rub([c], 'physics');
    }
  }
  add({
    id: 'physics', title: 'Physics', student: 'Newt', boss: 'Newton', bossTitle: 'SIR ISAAC NEWTON, LAW ENFORCEMENT', signature: 'newtonsApple', page: { hp: 0.75, sees: 0.3 },
    twist: {
      name: 'Gravity', text: 'Everything falls until something holds it up.', short: 'Everything falls until something holds it.',
      start(S, tw) { tw.lead = S.D.foe.lead; S.D.foe.lead = 0; },
      page(S, tw) { for (let j = 0; j < tw.lead; j++) { const L = floors(S).filter((c) => !S.wins(c)); if (L.length) S.scrawl(S.rng.pick(L), null, 'lead'); } },
      ground(S, tw) { show(S, [{ kind: 'edge', side: tw.up ? 'top' : 'bottom', text: '', icon: 'floor' }]); },
      turn(S, tw) { fall(S); this.ground(S, tw); },
      /* he is on the ceiling now, and everything else is on its way */
      phase(S, tw) { if (!S.D.foe.boss || tw.up) return; tw.up = 1; S.twist('fire', { up: true }); this.ground(S, tw); fall(S); },
      looked(S) { const L = floors(S).map((c) => c.i); S.D.plan = S.D.plan.filter((i) => L.includes(i)); },
      likes: (S, tw, c) => (floor(S, c.c) === c ? 0 : -90),
      wrote(S, tw) { if (fall(S)) talk(S, tw); },
      pen(S, tw, c) {
        let to = floor(S, c.c); if (!to || (to !== c && (S.wins(to) || S.shuns(to)))) { const L = floors(S); if (!(c = to = elsewhere(S, (q) => !L.includes(q)))) return []; }
        const { id } = S.scrawl(c, null, 'foe'); fall(S); return S.D.cells.filter((q) => q.id === id);
      },
      cleared(S, tw) { if (fall(S)) talk(S, tw); },
      tick(S) { fall(S); },
    },
    special: {
      name: 'Falling Apple', from: 3, rest: 3, text: 'An apple squashes what lies on top of the marked column.', short: 'An apple squashes the one on top.', worse: 'Down is up.',
      /* on top is where the last one has come to rest. An empty column gets it on the floor. up: which way that was when it was announced */
      top(S, k, up) { const col = colOf(S, k), c = (up ? col.reverse() : col).find((q) => q.m); return c ? [c] : col.filter(free).slice(-1); },
      aim(S) { const up = S.D.foe.subject === 'physics' && S.D.tw.up ? 1 : 0, L = []; for (let k = 0; k < S.D.size.cols; k++) { const [c] = this.top(S, k, up); if (c && c.m) L.push(c); } const c = best(S, L, (q) => (q.m === 'X' ? 2 : 0), 5); return c && { col: c.c, up, cells: [at(c)] }; },
      follow(S, o) { return this.top(S, o.col, o.up); },
      fire(S, o) { this.follow(S, o).forEach((c) => { S.rub([c], 'special'); drop(S, [c], 'apple'); }); },
    },
  });

  /* ================================================================ CHEMISTRY
     do I set it off, or do I GO! before she does? She only does it when it boils, and it boils a turn before
     the boss asks: save the X's, or let her O's go down with them? What the acid eats has soaked in */
  add({
    id: 'chemistry', title: 'Chemistry', student: 'Molly', boss: 'Dr. Meltdown', bossTitle: 'DR. MELTDOWN, BANNED IN NINE COUNTIES', signature: 'flask', page: { hp: 0.77, sees: 0.3 },
    twist: {
      name: 'Volatile', text: 'Whoever writes on a flask blows up everything next to it.', short: 'Write on a flask: all around it blows up.', boss: 'Two flasks, and one sets off the other.',
      flasks: (S) => lord(S, 1, 2),
      sign(S, tw) { const L = tw.at.map((i) => S.D.cells[i]), hot = (c) => c.i === tw.hot, list = []; if (L.some((c) => !hot(c))) list.push({ kind: 'cells', cells: L.filter((c) => !hot(c)).map(at), tone: 'good', icon: 'flask' }); if (L.some(hot)) list.push({ kind: 'cells', cells: L.filter(hot).map(at), tone: 'bad', icon: 'flask', boils: true }); show(S, list); },
      start(S, tw) { tw.at = []; tw.hot = -1; tw.rest = 0; },
      page(S, tw) { this.start(S, tw); },
      /* a new one: where something stands next to it, but rather not in the middle of a small page */
      turn(S, tw) {
        tw.hot = -1; tw.at = tw.at.filter((i) => free(S.D.cells[i])); if (tw.rest > 0) tw.rest--; else if (tw.at.length < this.flasks(S)) { const c = best(S, S.D.cells.filter((q) => free(q) && !tw.at.includes(q.i) && !S.wins(q)), (q) => Math.min(3, near(S, q).filter((k) => k.m).length) - (S.D.cells.length < 10 && S.G.middle[q.i] ? 9 : 0), 3); if (c) tw.at.push(c.i); }
      },
      /* she reaches for it when it hurts you more than her. You can see it: it boils */
      looked(S, tw) {
        const D = S.D; if (D.takes && !D.plan.length) { const c = best(S, tw.at.map((i) => D.cells[i]).filter((q) => count(near(S, q), 'X') > 1 && !S.wins(q)), (q) => count(near(S, q), 'X') - count(near(S, q), 'O')); if (c && count(near(S, c), 'X') > count(near(S, c), 'O') && S.rng() < D.foe.wit * 0.45) tw.hot = c.i; } this.sign(S, tw);
      },
      boom(S, tw, c, by) {
        const go = [c]; tw.hot = -1; tw.rest = 3; for (const f of go) { tw.at = tw.at.filter((i) => i !== f.i); S.twist('boom', Object.assign({ by }, at(f))); S.rub(near(S, f).filter((q) => q.m && q !== c), 'chemistry'); go.push(...near(S, f).filter((q) => tw.at.includes(q.i) && !go.includes(q))); } this.sign(S, tw); talk(S, tw);
      },
      wrote(S, tw, c) { if (tw.at.includes(c.i)) this.boom(S, tw, c, 'you'); },
      pen(S, tw, c) {
        if (S.wins(c)) return null; const hot = S.D.cells[tw.hot]; if (hot && free(hot) && !S.wins(hot)) { S.scrawl(hot, null, 'foe'); this.boom(S, tw, hot, 'them'); return [hot]; }
        if (!tw.at.includes(c.i)) return null; const to = elsewhere(S, (q) => tw.at.includes(q.i)); if (!to) return []; S.scrawl(to, null, 'foe'); return [to];
      },
    },
    special: {
      name: 'Acid Bath', from: 3, rest: 3, text: 'Acid on the marked squares: all that is there soaks into the paper.', short: 'Acid on all marked squares.', worse: "X's that soak in come up as O's.",
      aim(S) {
        const D = S.D, L = []; for (const c of D.cells) for (const [h, w] of [[0, 1], [1, 0]]) { if (c.r + h >= D.size.rows || c.c + w >= D.size.cols) continue; const q = D.cells.filter((k) => k.r >= c.r && k.r <= c.r + h && k.c >= c.c && k.c <= c.c + w); if (count(q, 'X')) L.push(q); }
        const q = best(S, L, (k) => k.reduce((n, c) => n + (c.m === 'X' ? 4 + dear(S, c) * mad(S, 0.1, 0.3) : c.m === 'O' ? -3 : 0), 0), 4); return q && { rise: S.D.foe.enraged, cells: q.map(at) };
      },
      follow: (S, o) => o.cells.map((q) => S.at(q)),
      fire(S, o) { const L = this.follow(S, o).filter((c) => c.m), X = L.filter((c) => c.m === 'X'), stay = o.rise ? X.filter((c) => !S.wins(c)).slice(0, 2) : []; S.rub(L.filter((c) => !stay.includes(c)), 'special'); S.soak(X, 1, 'special'); stay.forEach((c) => { if (S.wins(c)) S.rub([c], 'special'); else S.flip([c], 'O', 'special'); }); },
    },
  });

  /* ================================================================ MATH
     when the fifth one is yours you write him an O, so where? When it is his, he has to write you an X, and he would rather not
     the boss asks: which row do I fill up, so that the other one is left alone? */
  const FIFTH = 5;
  add({
    id: 'math', title: 'Math', student: 'Cal', boss: 'Count Calculus', bossTitle: 'COUNT CALCULUS, LORD OF THE REMAINDER', signature: 'infinitySign', page: { hp: 0.77 },
    twist: {
      name: 'He Is Counting', text: 'Every fifth mark changes sides, yours and his.', short: 'Every fifth mark changes sides.',
      tell(S, tw) { const n = (tw.done - tw.from) % FIFTH; show(S, [{ kind: 'edge', side: 'right', text: n + '/' + FIFTH, icon: 'abacus', n, of: FIFTH }]); },
      /* every mark written has a number of its own (D.seq), whoever wrote it and however. A fresh page begins at one */
      check(S, tw) {
        const D = S.D; if (tw.from === undefined || D.seq === tw.done) return; while (tw.done < D.seq) { tw.done++; if ((tw.done - tw.from) % FIFTH) continue; const c = D.cells.find((q) => q.m && q.at === tw.done); if (!c || (c.m === 'X' && S.wins(c))) continue; S.twist('count', { n: FIFTH, cells: [at(c)] }); const yours = c.m === 'X'; S.flip([c], yours ? 'O' : 'X', 'math'); if (yours) talk(S, tw); else S.say('gift', 0.5, { as: 'twist' }); } this.tell(S, tw);
      },
      turn(S, tw) { const D = S.D; if (tw.page !== D.page) { tw.page = D.page; tw.from = tw.done = D.seq; } this.check(S, tw); this.tell(S, tw); },
      wrote(S, tw) { this.check(S, tw); },
      tick(S, tw) { this.check(S, tw); },
      next: (S, tw) => (S.D.seq + 1 - tw.from) % FIFTH === 0,
      took(S) { if (second(S)) S.D.foe.bite++; },
      /* he can count: if his next one is an X, he finishes nothing with it, and a clever one gives it to you where it does the least */
      looked(S, tw) { if ((S.D.seq + S.D.left + 1 - tw.from) % FIFTH === 0) S.D.plan = []; },
      pen(S, tw, c) { const gift = this.next(S, tw); if (gift && S.rng() < S.D.foe.wit + 0.25) c = best(S, S.open('O'), (q) => -dear(S, q)) || c; S.scrawl(c, null, 'foe'); this.check(S, tw); return gift ? [] : [c]; },
    },
    special: {
      name: 'Carry the Zero', from: 3, rest: 3, text: 'The fullest row goes to zero: everything in it is gone.', short: 'The fullest row goes to zero.', worse: 'Every hit of his costs a heart more than the last.',
      full(S) { let r = -1, top = 0; for (let k = 0; k < S.D.size.rows; k++) { const q = rowOf(S, k), n = count(q, 'X') * 1.1 + count(q, 'O'); if (n > top) { top = n; r = k; } } return r < 0 ? [] : rowOf(S, r).filter((c) => !c.shut); },
      aim(S) { const L = this.full(S); return L.filter((c) => c.m).length > 2 ? { row: L[0].r, cells: L.map(at) } : null; },
      follow(S) { return this.full(S); },
      fire(S) { S.rub(this.full(S).filter((c) => c.m), 'special'); },
    },
  });

  /* ================================================================ ART
     everybody wants to hang in it. Hold the line you have until there is one through the frame as well?
     the boss asks: can I still light that one up? */
  add({
    id: 'art', title: 'Art', student: 'Dot', boss: 'Mona Leer', bossTitle: 'MONA LEER, NOT FOR SALE', signature: 'mastersBrush', page: { hp: 1.1, sees: -0.1 },
    twist: {
      name: 'Golden Frame', text: 'A line through the golden frame: PRESS ×2. Hers hurts double.', short: 'A line through the frame: PRESS ×2.', boss: 'Two frames.',
      /* how many of them a line of this attack goes through */
      in: (tw, x) => tw.at.filter((i) => x.lines.some((l) => l.i.includes(i))),
      sign(S, tw) { show(S, tw.at.length ? [{ kind: 'cells', cells: tw.at.map((i) => at(S.D.cells[i])), tone: 'good', icon: 'frame', text: '×2' }] : []); },
      /* where it hangs next, and after that: thrown once, when you sit down. On a big page the edge comes last: hardly a line goes by there */
      start(S, tw) { const G = S.G; tw.wall = S.rng.shuffle(S.D.cells.map((c) => c.i)).sort((a, b) => (G.cols > 4 ? G.edge[a] - G.edge[b] : 0)); tw.at = []; tw.sold = []; },
      hang(S, tw) { while (tw.at.length < lord(S, 1, 2)) { const i = tw.wall.find((j) => !tw.at.includes(j) && !tw.sold.includes(j) && free(S.D.cells[j])); if (i === undefined) break; tw.wall = tw.wall.filter((j) => j !== i).concat(i); tw.at.push(i); } },
      page(S, tw) { tw.at = []; tw.sold = []; this.hang(S, tw); },
      turn(S, tw) { this.hang(S, tw); this.sign(S, tw); },
      likes: (S, tw, c) => { const q = S.at({ r: c.r, c: S.D.size.cols - 1 - c.c }); return (tw.at.includes(c.i) ? 5 : 0) + (q !== c && q.m === 'O' ? 2 : 0); },      // and left like right: it has to look like something
      xpress(S, tw, x) { return R.power(2, this.in(tw, x).length); },
      cleared(S, tw, x) { tw.sold.push(...this.in(tw, x)); },
      went(S, tw) { this.sell(S, tw, 'X'); },
      bites(S, tw, x) { const L = this.in(tw, x); if (L.length) { x.hearts *= 2; tw.sold.push(...L); } },
      took(S, tw) { this.sell(S, tw, 'O'); },
      /* what a line has gone through is sold, and hangs somewhere else */
      sell(S, tw, who) { if (!tw.sold.length) return; tw.at = tw.at.filter((i) => !tw.sold.includes(i)); [...new Set(tw.sold)].forEach((i) => S.twist('hang', Object.assign({ who }, at(S.D.cells[i])))); this.hang(S, tw); tw.sold = []; this.sign(S, tw); talk(S, tw); },
    },
    special: {
      name: 'Paint Over', from: 3, text: 'The marked X turns into an O, unless you light it up first.', short: 'Light the marked X, or it is an O.', worse: "Two X's, the best ones.",
      dark(S) { const lit = new Set(S.rows('X').flatMap((l) => l.i)); return xs(S).filter((c) => !lit.has(c.i) && !S.wins(c)); },
      aim(S) { const L = this.dark(S), out = []; while (L.length && out.length < mad(S, 1, 2)) { const c = best(S, L, (q) => dear(S, q) * mad(S, 0.2, 1), 4); out.push(c); L.splice(L.indexOf(c), 1); } return out.length ? { cells: out.map(at) } : null; },
      follow(S, o) { const L = this.dark(S); return o.cells.map((q) => S.at(q)).filter((c) => L.includes(c)); },
      fire(S, o) { this.follow(S, o).forEach((c) => { if (!S.wins(c)) S.flip([c], 'O', 'special'); }); },
    },
  });

  /* ================================================================ MUSIC
     one more turn, now that it is getting louder?
     the boss asks: where do I write, so that there is no room around it? */
  const BAR = 4;
  add({
    id: 'music', title: 'Music', student: 'Viola', boss: 'The Maestro', bossTitle: 'THE MAESTRO, FIRST CHAIR OF EVERYTHING', signature: 'metronome', page: { wit: -0.1, sees: -0.15 },
    twist: {
      name: 'Crescendo', text: 'Every fourth turn is loud: PRESS ×2, and one O more.', short: 'Every fourth turn: PRESS ×2, one O more.', boss: "Two O's more.",
      beat: (S) => (S.D.turn - 1) % BAR + 1,
      turn(S, tw) { const n = this.beat(S); show(S, [{ kind: 'edge', side: 'top', text: String(n), icon: 'notes', n, of: BAR }].concat(toll(S, tw, 'HOLD: 1 heart'))); if (n === BAR) S.twist('fire', { n }); },
      extraOs(S) { return this.beat(S) === BAR ? lord(S, 1, 2) : 0; },
      xpress(S) { return this.beat(S) === BAR ? 2 : 1; },
      likes: (S, tw, c) => (near(S, c).some((q) => q.m === 'X' && q.at === S.D.seq) ? 4 : 0),                     // accompanies the last thing you wrote
      his(S, tw) { if (holding(S) && tw.toll) { S.say('toll', 0.5); S.hurt(1, 'toll'); } return !!S.D.over; },
      tick(S, tw) { if (this.beat(S) === BAR) talk(S, tw); },
    },
    special: {
      name: 'Tutti', from: 3, text: "O's on all four sides of the last X you wrote, where there is room.", short: "O's on all sides of your last X.", worse: 'Every HOLD costs a heart.',
      solo: (S) => xs(S).filter((c) => c.hand).reduce((a, c) => (!a || c.at > a.at ? c : a), null),
      follow(S) { const c = this.solo(S); return c ? S.G.side[c.i].map((i) => S.D.cells[i]).filter(free) : []; },
      aim(S) { const L = this.follow(S); return L.length ? { cells: L.map(at) } : null; },
      fire(S) { drop(S, this.follow(S), null); },
    },
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

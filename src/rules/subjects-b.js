/* TIC TAC GO — the second half of the people (the first is in subjects.js): Dash, Patty, Rhodes, Luna, Paige, Thea, Chip, and the one at the end of the hall.

   Everybody has one trick. It takes something, it gives something back, and it asks one question:
     gym         a ball hits whatever stands first, as often as not one of his O's    GO!, or hide behind it?
     lunch       a square is shut, and soaked when it opens again                     what do I write above?
     geography   everything drifts, only what is soaked stays where it is             when does my line lie on the soaked squares?
     astronomy   a star wipes a mark, and leaves a soaked square                      GO! before it falls, or build around the place?
     literature  a crow sits on your square, and leaves with an O                     which X do I write last?
     drama       a row changes sides, yours and hers                                  do I leave her that row?
     computers   what stands alone is deleted, his as well                            do my X's stay together, and which O do I leave alone?
     principal   one of your knickknacks lies in his drawer until the round is over   can I do it without that one?
   There is one clock for all of it: what is marked at the start of your turn (looked) happens when they have written (tick). So there is always an X, and a GO! or a HOLD, between seeing it and getting it.
   A boss does the same or more of it (twist.boss: what more, in one line for his card), and every fourth turn or so something he is famous for (special). One thing at a time: on that turn the trick rests.

   Hooks and fields are those of subjects.js. What a special may say about itself:
     follow(S, omen)   the squares it would hit as things stand: asked again after everything you do, and told again if it has changed           signs(S, omen)   what else lies on the page until it comes
     left(S, omen)     is there anything left of what he had in mind? If not, he aims again when a GO! has put him off                            from   so many X's have to be on the page first
     rest              so many turns more until the next one (1), or rest(S). On a big page one more            busy   so many O's fewer in the turn it comes (1)            worse   what is different in his second round, for the card
   The principal borrows the specials of all the others. So a special keeps what it has to remember in its omen, or in S.D.mem, and never in S.D.tw.

   Fair: nobody here makes three O's in a row by moving, turning or bringing back something. Only a pencil does that, on a square that was red. And no page is ever full because of what they have put on it (room, air), because a full page costs hearts. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}), SUBJECTS = R.SUBJECTS, pos = (c) => ({ r: c.r, c: c.c }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const free = (c) => !!c && !c.m && !c.shut, all = (S, who) => S.D.cells.filter((c) => c.m === who), near = (S, c, who) => S.G.near[c.i].map((i) => S.D.cells[i]).filter((q) => q.m === who);
  const mad = (S, calm, worse) => (S.D.foe.enraged ? worse : calm), boss = (S, student, more) => (S.D.foe.boss ? more : student);
  const show = (S, list) => { const L = list.concat(S.D.signs.filter((q) => q.by)); if (!S.D.over && !same(L, S.D.signs)) S.signs(L); };      // what you have put there yourself (by) stays. Nobody puts anything up when it is over
  /* what is marked in red costs you something, what is marked in blue costs them something */
  const tone = (yours) => (yours ? 'bad' : 'good');
  /* these may be shut: three squares always stay open. And if nothing is free any more but what lies under slop or a crow, it goes: nobody's page is full because of them */
  const room = (S, L) => L.slice(0, Math.max(0, S.open('X').length - 3)), unshut = (S, L) => { if (!L.length) return; L.forEach((c) => { c.shut = 0; c.why = null; }); S.emit({ t: 'unshut', cells: L.map(pos) }); };
  const air = (S) => { if (!S.open('X').length) unshut(S, S.D.cells.filter((c) => c.shut && (c.why === 'slop' || c.why === 'crow'))); };
  /* three O's in a row, if they stood on these squares? has(i) */
  const three = (S, has) => R.lines(S.G, has, () => false, S.shapes('O')).length > 0;
  /* off the page. But ink does not vanish: where an X of yours has been knocked out the paper is soaked, a layer. That is what you get for it */
  const knock = (S, L, src) => { const ink = L.filter((c) => c.m === 'X'); S.rub(L, src); S.soak(ink, 1, src); };
  /* the best n of a list, dice between equals */
  const top = (S, list, f, n) => list.map((c) => ({ c, v: f(c) + S.rng() * 0.9 })).sort((a, b) => b.v - a.v).slice(0, n).map((q) => q.c);
  /* what a square is worth to you: every three through it that can still become something, and what lies in the paper */
  const dear = (S, c) => S.G.thru[c.i].reduce((v, t) => { let x = 0, o = 0; for (const j of t) if (j !== c.i) { const m = S.D.cells[j].m; if (m === 'X') x++; else if (m) o++; } return v + (o ? 0 : x === 2 ? 12 : x ? 4 : 1); }, c.soak);
  /* every n turns: true when it is time again */
  const beat = (tw, n) => { if (--tw.in > 0) return false; tw.in = n; return true; };
  /* what they say when it happens: the first time for certain, then now and again. own: it has hit them */
  const talk = (S, key = 'twist') => { const old = (S.D.tw.said = S.D.tw.said || {}); if (S.say(key, old[key] ? 0.25 : 1)) old[key] = 1; };

  const special = (o) => (o && SUBJECTS[o.id] && SUBJECTS[o.id].special) || {}, busy = (sp) => (sp.busy === undefined ? 1 : sp.busy), tell = (S, o) => { S.D.omen = o; S.emit(Object.assign({ t: 'omen', again: true }, o)); };
  const follow = (S) => { const o = S.D.omen, sp = special(o); if (!sp.follow) return; const cells = sp.follow(S, o).map(pos); if (!same(cells, o.cells)) tell(S, Object.assign({}, o, { cells })); };
  /* Whoever is reeling can not do it: a GO! puts it off by a turn. If there is nothing left of what he had in mind, he looks for something else */
  function putOff(S) {
    const { D } = S, sp = special(D.omen); S.twist('stuck'); S.say('stuck', 0.6, { as: 'telegraph' }); if (sp.left && !sp.left(S, D.omen)) { const q = sp.aim(S); if (!q) { D.omen = null; D.mem.calm = 1; return; } tell(S, Object.assign({ id: D.omen.id }, q)); } D.omen = Object.assign({}, D.omen, { in: 2 });
  }
  function add(s) {
    const T = s.twist, P = s.special, { looked, wrote, went, tick } = T, { aim, fire, rest } = P;
    /* what lies on the page: what the special brings with it, or what the trick says now (sign). It is asked again whenever something of yours has moved */
    const signs = (S, tw) => { const o = S.D.omen, sp = special(o); show(S, o ? (sp.signs ? sp.signs(S, o) : []) : T.sign ? T.sign(S, tw) : []); };
    T.looked = (S, tw) => { if (!S.D.omen && looked) looked.call(T, S, tw); signs(S, tw); };
    T.wrote = (S, tw, c, src) => { if (S.D.omen) follow(S); else if (wrote) wrote.call(T, S, tw, c, src); air(S); signs(S, tw); };
    T.went = (S, tw, x) => { if (went) went.call(T, S, tw, x); if (S.D.omen) follow(S); signs(S, tw); }; T.moved = (S, tw) => { if (S.D.omen) follow(S); signs(S, tw); };
    T.tick = (S, tw) => { const { D } = S; if (!D.omen) { if (tick) tick.call(T, S, tw); } else if (D.away === D.turn) putOff(S); else follow(S); air(S); };
    /* and in the turn it comes nobody has a third hand to write with */
    T.extraOs = (S) => (S.D.omen ? -busy(special(S.D.omen)) : 0);
    P.aim = (S) => { if (all(S, 'X').length < (P.from || 0)) return null; const q = aim.call(P, S); if (q) S.D.takes = Math.max(0, S.D.takes - busy(P)); return q; };
    /* on a big page everything takes longer, for him as well */
    P.fire = (S, o) => { if (S.subject === s) S.D.mem.calm += (typeof rest === 'function' ? rest(S) : rest === undefined ? 1 : rest) + (S.D.size.cols > 5 ? 1 : 0); fire.call(P, S, o); }; R.addPerson(s);
  }

  /* the two in the basement are built with the same tools (basement.js) */
  R.lend = { add, show, pos, free, all, mad, knock, top, dear };

  /* ================================================================ GYM
     Hits hard, and thinks about it afterwards */
  const lanes = (S) => { const { rows, cols } = S.D.size, L = []; for (const dir of [1, -1]) { for (let row = 0; row < rows; row++) L.push({ row, dir }); for (let col = 0; col < cols; col++) L.push({ col, dir }); } return L; };
  const first = (S, q) => { const L = S.D.cells.filter((c) => c.m && (q.row !== undefined ? c.r === q.row : c.c === q.col)); return (q.dir < 0 ? L[L.length - 1] : L[0]) || null; };
  /* a ball waits at the edge, and shows where it is going to land */
  const waits = (S, q) => Object.assign({ kind: 'band', text: '', tone: tone((first(S, q) || {}).m === 'X'), icon: 'ball' }, q);
  const shots = (o) => o.rows.map((row) => ({ row, dir: o.side === 'left' ? 1 : -1 })), volley = (S, o) => shots(o).map((q) => first(S, q)).filter(Boolean);
  add({
    id: 'gym', title: 'Gym', student: 'Dash', boss: 'Coach Carnage', bossTitle: 'COACH CARNAGE, UNDEFEATED AT DODGEBALL', signature: 'dodgeball',
    page: { hp: 0.7, bite: 1, os: 0.1, wit: -0.15 },
    twist: {
      name: 'Dodgeball', text: 'Every third turn a ball knocks out the first mark in its way.', short: 'A ball knocks out the first mark in its way.',
      start(S, tw) { tw.in = 2; tw.ball = null; },
      likes: (S, tw, c) => (S.G.edge[c.i] ? 2 : 0),                            // runs laps
      /* he hits his own as often as yours, and never throws at nobody */
      looked(S, tw) {
        tw.ball = null; if (!beat(tw, 3)) return; const L = lanes(S).filter((q) => first(S, q)), who = S.rng() < 0.5 ? 'X' : 'O', at = L.filter((q) => first(S, q).m === who); if (L.length) tw.ball = S.rng.pick(at.length ? at : L);
      },
      sign: (S, tw) => (tw.ball ? [waits(S, tw.ball)] : []),
      tick(S, tw) { const q = tw.ball; if (!q) return; tw.ball = null; const c = first(S, q); S.twist('fire', Object.assign({ cells: c ? [pos(c)] : [] }, q)); if (c) { talk(S, c.m === 'X' ? 'twist' : 'own'); knock(S, [c], 'gym'); } },
    },
    special: {
      name: 'Line Up', text: 'Three balls down three rows: the first mark in each is out.', short: 'Three balls down three rows.', worse: 'One ball more.', from: 3, rest: (S) => mad(S, 1, 2),
      aim(S) { const o = { side: S.rng() < 0.5 ? 'left' : 'right', rows: Array.from({ length: S.D.size.rows }, (_, row) => row) }, L = volley(S, o); if (!L.some((c) => c.m === 'X')) return null; o.rows = top(S, L, () => 0, mad(S, 3, 4)).map((c) => c.r).sort((a, b) => a - b); return Object.assign(o, { cells: volley(S, o).map(pos) }); },
      follow: volley, left: (S, o) => volley(S, o).some((c) => c.m === 'X'), signs: (S, o) => shots(o).map((q) => waits(S, q)),
      fire(S, o) { knock(S, volley(S, o), 'gym'); },
    },
  });

  /* ================================================================ LUNCH
     Half asleep: does not notice everything, and takes a lot */
  add({
    id: 'lunch', title: 'Lunch', student: 'Patty', boss: 'The Lunch Lady', bossTitle: 'THE LUNCH LADY, KEEPER OF THE LADLE', signature: 'mysteryMeat',
    page: { hp: 1.15, wit: -0.2, sees: -0.2 },
    twist: {
      name: 'Slop', text: 'Slop shuts the square below your X for two turns, then it is soaked.', short: 'Slop shuts the square below your X.', boss: 'The two squares below it.',
      start(S, tw) { tw.wet = []; }, page(S, tw) { this.start(S, tw); },
      likes: (S, tw, c) => (near(S, c, 'O').length ? 2 : 0),                   // never far from where she has just been
      turn(S, tw) { const dry = tw.wet.filter((i) => !S.D.cells[i].shut); if (dry.length) { tw.wet = tw.wet.filter((i) => !dry.includes(i)); S.soak(dry.map((i) => S.D.cells[i]), 1, 'lunch'); } },
      wrote(S, tw, c, src) {
        if (src !== 'hand') return; let L = []; for (let k = 1; k <= boss(S, 1, 2); k++) { const q = S.at({ r: c.r + k, c: c.c }); if (!free(q)) break; L.push(q); }
        L = room(S, L); if (!L.length) return; S.twist('fire', { cells: L.map(pos), from: pos(c) }); S.shut(L, 'slop', 3); tw.wet = tw.wet.concat(L.map((q) => q.i)); talk(S);
      },
    },
    special: {
      name: 'Clean Plate Club', text: 'She eats what is on the plates. All of them empty? She bites you.', short: 'Fill a plate, or she bites you.', worse: 'She bites twice as hard.', rest: 2,
      aim(S) { const L = S.open('O'), n = 3; if (L.length < n + 1) return null; return { cells: S.rng.shuffle(L).slice(0, n).map(pos), wants: 1, hearts: Math.max(1, Math.round(S.D.foe.bite * 0.35)) * mad(S, 1, 2) }; },
      signs: (S, o) => [{ kind: 'cells', cells: o.cells, text: '', tone: 'good' }],
      /* she licks the plate, and the paper is soaked there. So what you give her is not lost for nothing */
      fire(S, o) { const fed = o.cells.map((p) => S.at(p)).filter((c) => c.m); S.rub(fed, 'lunch'); S.soak(fed, 1, 'lunch'); if (fed.length < o.wants) { S.twist('bite', { hearts: o.hearts }); S.hurt(o.hearts, 'special'); } },
    },
  });

  /* ================================================================ GEOGRAPHY
     Lost, and never in doubt. Whoever builds across the drift is never cut in two by the edge: that is worth finding out */
  const SIDES = { right: [0, 1], left: [0, -1], bottom: [1, 0], top: [-1, 0] };
  /* everything goes there at once (way: by square), out one side and in at the other. Nothing at all if that would put three O's in a row */
  function slide(S, way) {
    const { rows, cols } = S.D.size, m = (x, k) => ((x % k) + k) % k, L = S.D.cells.filter((c) => c.m).map((c) => { const [r, k] = way(c); return { from: c, to: S.at({ r: m(c.r + r, rows), c: m(c.c + k, cols) }) }; }), os = new Set(L.filter((q) => q.from.m === 'O').map((q) => q.to.i));
    if (three(S, (i) => os.has(i))) return false; const go = L.filter((q) => q.to !== q.from); unshut(S, go.map((q) => q.to).filter((c) => c.shut));
    if (go.length) S.move(go, 'geography'); return true;
  }
  add({
    id: 'geography', title: 'Geography', student: 'Rhodes', boss: 'Atlas', bossTitle: 'ATLAS, HOLDING ALL OF THIS FOR YOU', signature: 'pangaea',
    page: { hp: 0.85, wit: -0.05 },
    twist: {
      name: 'Continental Drift', text: 'Every other turn marks drift one square: out one side, in the other.', short: 'Every other turn all marks drift one square.', boss: 'Two squares.',
      start(S, tw) { tw.side = S.rng.pick(Object.keys(SIDES)); tw.in = 2; tw.on = false; },
      likes(S, tw, c) { const { rows, cols } = S.D.size; return { right: cols - 1 - c.c, left: c.c, bottom: rows - 1 - c.r, top: c.r }[tw.side] * 0.5; },      // comes from far away
      looked(S, tw) { tw.on = beat(tw, 2); },
      sign: (S, tw) => (tw.on ? [{ kind: 'edge', side: tw.side, text: '', tone: 'bad', icon: 'drift' }] : []),
      tick(S, tw) { if (!tw.on) return; const [r, c] = SIDES[tw.side], n = boss(S, 1, 2), went = slide(S, () => [r * n, c * n]); tw.on = false; S.twist(went ? 'fire' : 'stuck', { side: tw.side }); if (went) talk(S); },
    },
    special: {
      name: 'Tectonics', text: 'Every row slides one square: one to the left, the next to the right.', short: 'Every row slides one square.', worse: 'Two squares.', from: 3,
      aim(S) { const { rows, cols } = S.D.size, d = S.rng() < 0.5 ? 1 : -1, far = mad(S, 1, 2), dirs = Array.from({ length: rows }, (_, r) => (r % 2 ? d : -d)); return { cells: [], far, dirs, arrows: dirs.map((k, r) => ({ from: { r, c: k > 0 ? 0 : cols - 1 }, to: { r, c: k > 0 ? far : cols - 1 - far } })) }; },
      fire(S, o) { for (const stay of [-1, ...o.dirs.keys()]) if (slide(S, (c) => [0, c.r === stay ? 0 : o.dirs[c.r] * o.far])) return; },      // a row that would hand him three in a row is stuck
    },
  });

  /* ================================================================ ASTRONOMY
     Has been watching you since the bus: misses nothing, and stands in your way */
  add({
    id: 'astronomy', title: 'Astronomy', student: 'Luna', boss: 'The Event Horizon', bossTitle: 'THE EVENT HORIZON, NO TARDIES, NO EXITS', signature: 'pocketVoid',
    page: { hp: 1.1, sees: 0.1, mind: 0.8 },
    twist: {
      name: 'Falling Star', text: 'Every third turn a star wipes the marked square and soaks it.', short: 'A star wipes a square and soaks it.', boss: 'Two stars at once.',
      start(S, tw) { tw.in = 2; tw.stars = []; },
      likes: (S, tw, c) => (tw.stars.includes(c.i) ? -5 : 0),                  // she can read a chart
      /* every third turn. Where you are, or close to it */
      looked(S, tw) {
        tw.stars = []; if (beat(tw, 3)) tw.stars = top(S, S.D.cells.filter((c) => !c.shut), (c) => (c.m === 'X' ? 0.8 : near(S, c, 'X').length ? 0.7 : 0.3) + (S.G.middle[c.i] ? 0.3 : 0), boss(S, 1, 2)).map((c) => c.i);
      },
      sign: (S, tw) => tw.stars.map((i) => S.D.cells[i]).map((c) => ({ kind: 'cells', cells: [pos(c)], text: '', tone: tone(c.m === 'X'), icon: 'comet' })),
      /* right through. Only on the smallest page one layer: there a line on such a square would be the whole fight */
      tick(S, tw) { const L = tw.stars.map((i) => S.D.cells[i]); tw.stars = []; if (!L.length) return; S.twist('fire', { cells: L.map(pos) }); talk(S, L.some((c) => c.m === 'O') && !L.some((c) => c.m === 'X') ? 'own' : 'twist'); S.rub(L, 'astronomy'); S.soak(L, S.D.size.rows > 3 ? 2 : 1, 'astronomy'); },
    },
    special: {
      name: 'Black Hole', text: 'It swallows the four squares around it. An X in the hole plugs it.', short: 'Put an X in the hole to plug it.', worse: 'All eight squares around it.', from: 3, rest: 2,
      signs: (S, o) => [{ kind: 'cells', cells: o.cells, text: '', tone: 'bad', icon: 'hole' }],
      /* it opens where the most of yours touch it. More often than not that is the square you need anyway */
      aim(S) { const x = (c) => S.G.side[c.i].filter((i) => S.D.cells[i].m === 'X').length, L = top(S, S.open('X').filter(x), (c) => x(c) * 2, 1); return L.length ? { cells: L.map(pos) } : null; },
      fire(S, o) { const c = S.at(o.cells[0]); if (!c.m) knock(S, mad(S, S.G.side, S.G.near)[c.i].map((i) => S.D.cells[i]).filter((q) => q.m), 'astronomy'); },
    },
  });

  /* ================================================================ LITERATURE
     Has read ahead: thinks before she writes */
  /* what a crow takes along: an O next to it, the newest of them if there are several */
  const prey = (S, c) => near(S, c, 'O').sort((a, b) => b.at - a.at)[0];
  add({
    id: 'literature', title: 'Literature', student: 'Paige', boss: 'The Raven', bossTitle: 'THE RAVEN, UNRELIABLE NARRATOR', signature: 'ravenQuill',
    page: { os: 0.1, wit: 0.15, sees: 0.1 },
    twist: {
      name: 'Nevermore', text: 'GO!: a crow sits where your last X was. Later it takes an O beside it.', short: 'GO!: a crow sits where your last X was.', boss: "Two crows, where your last two X's were.",
      start(S, tw) { tw.crows = []; tw.seat = []; }, page(S, tw) { this.start(S, tw); },
      likes: (S, tw, c) => (S.D.cells.length - c.i) * 0.1,                     // reads from the top left
      turn(S, tw) { const off = tw.crows.filter((i) => !S.D.cells[i].shut); if (!off.length) return; tw.crows = tw.crows.filter((i) => !off.includes(i)); for (const i of off) { const c = S.D.cells[i], o = prey(S, c); S.twist('fly', { from: pos(c), to: o ? pos(o) : null }); if (o) { S.rub([o], 'literature'); talk(S, 'own'); } } },
      cleared(S, tw, x) { if (!x.k) tw.seat = x.went.slice().sort((a, b) => b.id - a.id).slice(0, boss(S, 1, 2)).map((q) => q.c.i); },
      /* something of yours may stand there again by now: then the crow has no seat */
      went(S, tw) { const L = room(S, tw.seat.map((i) => S.D.cells[i]).filter(free)); tw.seat = []; if (!L.length) return; S.twist('fire', { cells: L.map(pos) }); S.shut(L, 'crow', S.D.size.rows > 3 ? 3 : 2); tw.crows = tw.crows.concat(L.map((c) => c.i)); talk(S); },
    },
    special: {
      name: 'Murder of Crows', text: 'A crow carries the marked X along the arrow, if there is room.', short: 'A crow carries off the marked X.', worse: 'Two crows.', from: 3,
      aim(S) { const from = top(S, all(S, 'X'), (c) => dear(S, c), mad(S, 1, 2)), to = top(S, S.rng.shuffle(S.open('X')).slice(0, from.length * 3), (c) => dear(S, c), from.length); if (!from.length || to.length < from.length) return null; return { cells: from.map(pos), arrows: from.map((c, i) => ({ from: pos(c), to: pos(to[i]) })) }; },
      left: (S, o) => o.arrows.some((a) => S.at(a.from).m === 'X'),
      fire(S, o) { const L = o.arrows.map((a) => ({ from: S.at(a.from), to: S.at(a.to) })).filter((q) => q.from.m === 'X' && free(q.to)); if (L.length) S.move(L, 'literature'); },
    },
  });

  /* ================================================================ DRAMA
     All about her: goes for her own three */
  /* everybody on these squares changes sides. An X that would make it three O's in a row stays what it is. How many more became X's than O's */
  function swap(S, L) {
    const to = L.filter((c) => c.m === 'O'), os = new Set(all(S, 'O').filter((c) => !to.includes(c)).map((c) => c.i)), mine = L.filter((c) => { if (c.m !== 'X') return false; os.add(c.i); if (!three(S, (i) => os.has(i))) return true; os.delete(c.i); return false; });
    S.flip(mine, 'O', 'drama'); S.flip(to, 'X', 'drama'); return to.length - mine.length;
  }
  add({
    id: 'drama', title: 'Drama', student: 'Thea', boss: 'The Phantom', bossTitle: 'THE PHANTOM, STAR OF EVERY ROLE', signature: 'twoFaces',
    page: { hp: 0.9, mind: 1.3 },
    twist: {
      name: 'Curtain', text: 'Every other turn a curtain falls, and a whole row changes sides.', short: 'A curtain falls, and a row changes sides.', boss: 'On the biggest pages it falls on two rows.',
      start(S, tw) { tw.in = 2; tw.rows = []; }, page(S, tw) { this.start(S, tw); },
      likes: (S, tw, c) => (tw.rows.includes(c.r) ? -5 : S.G.middle[c.i] ? 1 : 0),      // center stage, but not where the curtain comes down
      /* every other turn. Rather on a row in which somebody can trade with somebody */
      looked(S, tw) {
        tw.rows = []; if (!beat(tw, 2)) return; const n = S.D.size.rows, L = []; for (let row = 0; row < n; row++) { const x = all(S, 'X').filter((c) => c.r === row).length, o = all(S, 'O').filter((c) => c.r === row).length; if (x + o) L.push({ row, v: (x && o ? 0.7 : 0) + (x - o) * 0.12 }); }
        tw.rows = top(S, L, (q) => q.v, n > 5 ? boss(S, 1, 2) : 1).map((q) => q.row);
      },
      sign: (S, tw) => tw.rows.map((row) => { const L = S.D.cells.filter((c) => c.r === row); return { kind: 'band', row, text: '', tone: tone(L.filter((c) => c.m === 'X').length >= L.filter((c) => c.m === 'O').length), icon: 'curtain' }; }),
      tick(S, tw) { const L = tw.rows; tw.rows = []; for (const row of L) { S.twist('fire', { row }); talk(S, swap(S, S.D.cells.filter((c) => c.r === row)) > 0 ? 'own' : 'twist'); } },
    },
    special: {
      name: 'Role Reversal', text: "All the marked X's and O's change sides.", short: "The marked X's and O's change sides.", worse: "One more of your X's.", from: 3,
      aim(S) { const x = top(S, all(S, 'X'), (c) => dear(S, c), mad(S, 2, 3)); return x.length ? { cells: x.concat(top(S, all(S, 'O'), () => 0, 1)).map(pos) } : null; },
      follow: (S, o) => o.cells.map((p) => S.at(p)).filter((c) => c.m), left: (S, o) => o.cells.some((p) => S.at(p).m === 'X'),
      fire(S, o) { swap(S, o.cells.map((p) => S.at(p))); },
    },
  });

  /* ================================================================ COMPUTERS
     Ten cans: clever, and in a hurry to be right */
  const lonely = (S) => S.D.cells.filter((c) => c.m && !near(S, c, c.m).length);
  add({
    id: 'computers', title: 'Computers', student: 'Chip', boss: 'Blue Screen', bossTitle: 'BLUE SCREEN, ERROR 0x0000000X', signature: 'ctrlV',
    page: { hp: 0.9, wit: 0.15 },
    twist: {
      name: 'Autocorrect', text: 'An X with no X next to it is deleted. So is an O with no O.', short: 'An X with no X next to it is deleted.',
      start(S, tw) { tw.wrong = []; }, page(S, tw) { this.start(S, tw); },
      likes: (S, tw, c) => (near(S, c, 'O').some((q) => !near(S, q, 'O').length) ? 6 : 0),      // spells himself right
      /* what has a red squiggle under it, and still deserves it */
      left: (S, tw) => lonely(S).filter((c) => tw.wrong.includes(c.id)),
      sign(S, tw) { const L = this.left(S, tw); return ['X', 'O'].map((who) => ({ kind: 'cells', cells: L.filter((c) => c.m === who).map(pos), text: '', tone: tone(who === 'X'), icon: 'squiggle' })).filter((q) => q.cells.length); },
      looked(S, tw) { tw.wrong = lonely(S).map((c) => c.id); },
      tick(S, tw) { const L = this.left(S, tw); tw.wrong = []; if (!L.length) return; S.twist('fire', { cells: L.map(pos) }); talk(S, L.some((c) => c.m === 'X') ? 'twist' : 'own'); S.rub(L, 'computers'); },
    },
    special: {
      name: 'CTRL+Z', text: "The O's that your last GO! took away come back.", short: "The O's of your last GO! are back.", worse: 'And its squares dry a little.', rest: 2,
      /* the page as it went off is on the photo for the report card (D.mem.top). Every GO! is undone only once. What you have written on again stays as it is, and no O comes back that would make it three in a row */
      aim(S) {
        const D = S.D, p = D.mem.top; if (!p || D.mem.undone === D.goes || p.marks.length !== D.cells.length) return null; const own = new Set(p.lines.flat()), way = new Set(p.lines.flatMap((l) => S.G.rays.filter((q) => q.i.includes(l[0]) && q.i.includes(l[l.length - 1])).flatMap((q) => q.i)));
        const o = { os: [...way].filter((i) => p.marks[i] === 'O' && !own.has(i)), wet: mad(S, [], [...own]) }, L = this.follow(S, o); if (!L.length) return null; D.mem.undone = D.goes; return Object.assign(o, { cells: L.map(pos) });
      },
      follow: (S, o) => S.D.cells.filter((c) => !c.m && ((o.wet.includes(c.i) && c.soak) || (o.os.includes(c.i) && !c.shut && !S.wins(c)))),
      fire(S, o) { S.soak(S.D.cells.filter((c) => !c.m && o.wet.includes(c.i)), -1, 'computers'); for (const i of o.os) { const c = S.D.cells[i]; if (free(c) && !S.wins(c)) S.scrawl(c, null, 'special'); } },
    },
  });

  /* ================================================================ PRINCIPAL */
  /* whose specials he has on file: everybody you have beaten today, in that order. Nobody yet? Then four of the staff */
  const record = (run) => { const has = (id) => id !== 'principal' && !(SUBJECTS[id] || {}).deep && !!special({ id }).aim, L = [...new Set(run.beaten)].filter(has); return L.length ? L : ['gym', 'lunch', 'literature', 'drama']; };
  add({
    id: 'principal', title: "The Principal's Office", student: 'Principal Payne', boss: 'Principal Payne', bossTitle: 'PRINCIPAL PAYNE, YOUR PERMANENT RECORD', signature: 'brokenKey',
    page: { hp: 0.9 },
    twist: {
      name: 'No', text: 'He stamps NO on one of your knickknacks. Another one every round.', short: 'He says NO to one of your knickknacks.',
      likes: (S, tw, c) => (S.G.thru[c.i].some((t) => t.every((j) => j === c.i || S.D.cells[j].m === 'X')) ? 4 : 0),      // only ever says no
      page(S, tw) { if (tw.list) return; tw.list = S.rng.shuffle(S.run.trinkets.slice()); if (tw.list.length === 1) tw.list.push(null); tw.at = 0; this.stamp(S, tw); },      // whoever has only one gets it back for a round
      phase(S, tw) { this.stamp(S, tw); },
      stamp(S, tw) { const D = S.D, L = tw.list || []; if (!L.length) return; const id = L[tw.at++ % L.length]; D.disabled = S.run.trinkets.includes(id) ? [id] : []; S.twist('fire', { knack: D.disabled[0] || null, next: L[tw.at % L.length] }); if (D.disabled.length) talk(S); },
    },
    special: {
      name: 'Permanent Record', text: 'He does what the bosses you beat today did, one after the other.', short: 'He has a file on all of them.', worse: 'Sooner, with every round.', busy: 0, rest: (S) => (S.D.foe.phase > 2 ? 1 : 2) - (S.D.size.cols > 5 ? 1 : 0),      // a big page does not slow him down
      aim(S) { const L = record(S.run), m = S.D.mem; for (let k = 0; k < L.length; k++) { const id = L[(m.file || 0) % L.length], q = special({ id }).aim(S); m.file = (m.file || 0) + 1; if (q) return Object.assign(q, { id }); } return null; },
      fire(S, o) { special(o).fire(S, o); },
    },
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

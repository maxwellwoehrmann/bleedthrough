/* TIC TAC GO — what is not allowed in this school. Six knickknacks, each of them stronger than anything Eddie has in his coat, and each of them wants something for it: `but` is that second half of its card, and it is printed in red.
   They lie in one place only, the bottom drawer in the principal's office (events.js, drawer). Nobody sells them, no boss drops them, no lunch lady serves them (run.js, pool), nobody finds or digs them up the next day, and Eddie gives
   next to nothing for one. How a knickknack is written: the head of trinkets.js.

     what it costs     hearts, every GO!        Red Button
                       hearts, if you are slow  Shaken Soda
                       no hearts back, ever     Grudge Book
                       more O's                 Cheat Sheet
                       O's that stay            Superglue
                       candy                    Stray Raccoon

   A better grade makes the first half better. The second half stays what it is (only the Cheat Sheet's gets milder: there they are two sides of one number).
   None of them takes your last heart: that is for people to do.                                                                                                                         */
(function (BT) {
  'use strict';
  const R = BT.Rules, { up } = R.values4, knack = R.knack('forbidden');
  /* does: the good half, but: the other one. text is both */
  const forbidden = (t) => { t.does = t.text; t.text = (v, run) => t.does(v, run) + ' ' + t.but(v, run); return knack(t); };
  R.isForbidden = (id) => !!R.TRINKETS[id] && R.TRINKETS[id].rarity === 'forbidden';
  /* n hearts, but never the last one */
  const sting = (S, t, n, text) => { const k = Math.min(n, S.run.hearts - 1); if (k < 1) return; S.pop(t.id, text); S.hurt(k, t.id); };

  /* It takes them when it is pressed, before anything goes off: so whatever likes you to be short of hearts knows it already */
  forbidden({
    id: 'redButton', name: 'Red Button', styles: ['hold', 'cross'], values: { x: up(4, 5, 7, 11), n: up(2, 2, 2, 2) }, order: 80, flavor: 'It says DO NOT. It does not say what.',
    text: (v) => `Every GO!: PRESS ×${v.x}.`, but: () => 'Every GO! costs you two hearts.',
    going(S, t) { sting(S, t, t.v.n, 'bzzt'); }, xpress: (S, t) => t.v.x,
  });

  /* It fizzes again when a boss gets up again. age: how many turns of this round there have been */
  const age = (D) => D.turn - (D.mem.soda || 1) + 1;
  forbidden({
    id: 'shakenSoda', name: 'Shaken Soda', styles: ['quick', 'sore'], values: { x: up(7, 9, 12, 18), n: up(8, 8, 9, 10), h: up(3, 3, 3, 3) }, order: 81, flavor: 'Somebody took the stairs with it. All of them. Twice.',
    text: (v) => `The first ${v.n} turns of every round: PRESS ×${v.x}.`, but: () => 'Then it bursts and costs you three hearts.',
    turn(S, t) { const D = S.D; if (D.mem.shook !== D.foe.phase) { D.mem.shook = D.foe.phase; D.mem.soda = D.turn; } if (age(D) === t.v.n + 1) sting(S, t, t.v.h, 'FSSSH'); }, due(S, t) { if (age(S.D) === t.v.n) sting(S, t, t.v.h); },
    xpress: (S, t) => (age(S.D) <= t.v.n ? t.v.x : 1), tag: (run, v) => (run.duel && !run.duel.over && age(run.duel) <= v.n ? v.n + 1 - age(run.duel) : null),
  });

  /* Nothing is nothing: no sleep, no bandage, no apple, not even a boss (run.js, heal). Hearts for good are not hearts back, and a doctor's note is an excuse and no cure */
  const missing = (run) => Math.max(0, run.heartsMax - run.hearts);
  forbidden({
    id: 'grudgeBook', name: 'Grudge Book', styles: ['sore'], values: { n: up(2, 3, 4, 6) }, flavor: 'Page one: you know what you did.',
    text: (v) => `Every heart you are missing: +${v.n} PRESS.`, but: () => 'You never get a heart back.',
    press: (S, t) => missing(S.run) * t.v.n, tag: (run, v) => (missing(run) ? '+' + missing(run) * v.n : null),
  });
  R.grudge = (run) => R.count(run, 'grudgeBook') > 0;

  forbidden({
    id: 'cheatSheet', name: 'Cheat Sheet', styles: ['stamp', 'cross'], values: { n: up(2, 2, 1, 1), ink: up(0, 10, 10, 25) }, order: 30, flavor: 'All the answers. None of them are yours.',
    text: (v) => `Every turn you write one more X${v.ink ? `, and every X has ${v.ink} more INK` : ''}.`, but: (v) => `Every turn they write ${v.n > 1 ? `${v.n} more O's` : 'one more O'}.`,
    dealt(S, t, hand) { hand.push('x'); }, ink: (S, t) => t.v.ink, fewer: (S, t) => t.v.n,
  });

  /* It holds once a turn. Whoever presses GO! again before anybody has written tears them off, and so does a full page: otherwise they would go off for ever */
  const holds = (S, x) => x.how !== 'full' && S.D.mem.superglue !== S.D.turn;
  const stuck = (S, t, c, x) => holds(S, x) && x.lines.length > 0 && x.lines.reduce((a, b) => (b.len > a.len ? b : a)).i.slice(0, t.v.n).includes(c.i);
  forbidden({
    id: 'superglue', name: 'Superglue', styles: ['soak', 'quick'], values: { n: up(2, 2, 2, 2), ink: up(0, 6, 12, 25) }, flavor: 'The cap has been off since 1994. It is stuck to somebody.',
    text: (v) => `After GO! two X's of your longest line stay.${v.ink ? ` Every X: +${v.ink} INK.` : ''}`, but: () => "Their O's stay as well.",
    stays: stuck, sticks: (S, t, x) => holds(S, x), went(S) { S.D.mem.superglue = S.D.turn; }, ink: (S, t) => t.v.ink,
  });

  /* The O it wants most is the one that would hurt you most: next to other O's, where a line is still open */
  const tasty = (S, c) => { let v = 0; for (const T of S.G.thru[c.i]) { let o = 0, dead = false; for (const j of T) if (j !== c.i) { const q = S.D.cells[j]; if (q.m === 'O') o++; else if (q.m || q.shut) dead = true; } if (!dead) v += o ? 10 : 1; } return v; };
  forbidden({
    id: 'raccoon', name: 'Stray Raccoon', styles: ['thief', 'sweet'], values: { n: up(1, 1, 1, 2), k: up(3, 2, 1, 1) }, order: 20, flavor: 'Enrolled on Tuesday. Good grades so far.',
    text: (v) => `${['', 'Every turn', 'Every other turn', 'Every third turn'][v.k]} it eats ${v.n > 1 ? `${v.n} O's` : 'an O'}.`, but: () => 'Before every fight it eats all your candy.',
    fightStart(S, t) { const n = S.run.candy; if (!n) return; S.pop(t.id, 'crunch'); S.candy(-n, t.id); },
    turn(S, t) { if (S.D.turn % t.v.k) return; const L = S.D.cells.filter((c) => c.m === 'O').map((c) => [tasty(S, c), c]).sort((a, b) => b[0] - a[0] || b[1].at - a[1].at).slice(0, t.v.n).map((q) => q[1]); if (!L.length) return; S.pop(t.id, 'yum', { r: L[0].r, c: L[0].c }); S.rub(L, t.id); },
  });

  /* every second half there is, at every grade: whoever prints a card knows by them what has to be red (UI.words.plain, BT.Paper.flow) */
  R.BUTS = [...new Set(Object.values(R.TRINKETS).filter((t) => t.but).flatMap((t) => [0, 1, 2, 3].map((g) => { const v = {}; for (const k in t.values) v[k] = t.values[k].v[g]; return t.but(v); })))];
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

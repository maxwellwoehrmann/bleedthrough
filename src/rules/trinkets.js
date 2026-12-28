/* TIC TAC GO — how a knickknack is written. The things themselves are in knacks-hold (hold, long), knacks-cross (cross, stamp), knacks-soak (soak, quick), knacks-lit (lit), knacks-them (thief, sore, sweet and what belongs to no style), trophies (what the bosses leave behind) and forbidden (what lies in the principal's drawer: strong, and it costs you something).

   You carry five, so every one of them has to be worth a slot. One idea each, and you can SEE it: most of them do something on the page, few of them only add a number. Every grade (C, B, A, A+) makes the same idea visibly bigger.

   A knickknack is data plus the few hooks it cares about. Hooks get (S, t, ...): S is the running step (fight.js: S.run, S.D the fight, S.rng and all its verbs), t is { id, v: what it is worth at its grade }.
   In a look into the future (S.sim) everything runs the same way, only nobody hears of it. So: change things with the verbs, keep what you have to remember in S.D.mem (one fight) or S.run.mem (one day), never in t,
   take luck from S.rng and nowhere else, and never look at anything but S and t.

   WHEN
     fightStart(S,t)  page(S,t)  turn(S,t)      a fight begins (nothing is written yet), a fresh page lies there, your turn begins (before they look)
     dealt(S,t,hand)                            your mark for this turn: hand is a list of names, change it
     wrote(S,t,c,src)                           an X has appeared on c. src 'hand': you wrote it. Anything else: it wrote itself (the name of what wrote it)
     stopped(S,t,c)                             you wrote on a red pencil: they do not get their line there         robbed(S,t,c)   you wrote over one of their O's
     lit(S,t,lines,was)                         new lines light up (only the new ones). was: the keys of what was lit before
     held(S,t,n)                                you HOLD, for the nth time in a row
     his(S,t,c)                                 they have just written on c
     going(S,t,x)                               GO! has been pressed, nothing is counted yet: the last moment to put something on the page
     cleared(S,t,x)                             a link of the attack has hit, its X's have left (x.cells: where they were, x.wiped: O's that went with it), the squares are soaked. What you put on the page NOW may light up again: that is a chain
     went(S,t,x)                                the whole attack is over (x.links, x.sum)
     bitten(S,t,x)                              three O's in a row have hit you (x.hearts)
     used(S,t,id)                               a gadget or something from your pocket has been used
     fightWon(S,t,{clean,boss})                 S.pay(n, id) hands out candy, R.heal(S, n, id) hearts        bossWon(S,t)   periodStart(S,t)
   HOW MUCH (x: k 0 for GO! itself, 1 and on for the links of a chain · lines [{ i: squares, dir, len, key }] · n of them · cells · held: HOLDs before this GO!)
     ink(S,t,c,{line,x})   more INK for this X (every X counts once, in the first of its lines)        lineInk(S,t,line,x)   for the line        moreInk(S,t,x)   for the attack
     linePress(S,t,line,x) more PRESS for this line                press(S,t,x)          for the attack      link(S,t,x)      for this link of a chain
     xpress(S,t,x)         PRESS that often (1: nothing). First everything is added, then everything multiplies
     soaks(S,t,c,x)        so many layers more for this square     deeper(S,t)           so many layers more than two can a square take
   RULES THAT BEND
     shapes(S,t,o)     what counts as a line of yours: o.min, o.skip, o.over, o.wrap, o.square, o.corners, o.hook, o.longer. See R.lines in page.js
     counts(S,t,c)     true: this square counts as an X of yours, whatever is on it          stays(S,t,c,x)   true: this X does not leave the page with the attack
     sticks(S,t,x)     true: the stroke does not wash O's off
     due(S,t)          hearts that will be gone for sure when the next turn begins: only HOLD asks, before it is pressed
     over(S,t,c,k)     true: this mark may be written on top of an O          again(S,t,c,k)   true: on top of an X of yours          coat(S,t,c,was)   it has been: was {k, up} stood there
     shuns(S,t,c)      true: they do not write here if they have any choice          fewer(S,t)   -1: they write one O less this turn
     saves(S,t,x)      they have three in a row: do something about it (S.rub) and return true, and nobody is bitten
     hurt(S,t,q)       q.n hearts are about to go, q.src: change q.n          wounded(S,t,q)   they are gone          dying(S,t)   true: not yet
   GADGETS (you tap them)
     aim(S,t) -> list of targets: [{}] it needs none, {r,c}, {from,to}, {row}, {col}; [] it can not be used now          use(S,t,target)          values.uses: so often a fight          patient: the bots keep it until it does this much of their health, 0.3 is a third
   VERBS (fight.js) S.put(c, 'x', id) writes an X · S.scrawl an O · S.rub(cells, id) · S.flip(cells, 'X', id) · S.move([{from,to}], id) · S.soak(cells, n, id) · S.shut(cells, why, turns) · S.more(['x'], id) one more X to write this turn · S.hit(n, 0, id)
     S.hurt · S.candy · S.pop(id, text) the knickknack hops and says something · S.at(i | {r,c}) · S.open('X') free squares · S.G the page (near, side, thru, ray ...) · S.wins(c) would an O here finish their line · S.drenched(c) soaked right through · S.rows('X') what is lit
   tag(run,v): the number on its picture. order: small numbers come first when several want the same moment. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const TRINKETS = (R.TRINKETS = {});
  /* values by grade: C, B, A, A+ */
  R.values4 = { up: (a, b, c, d) => ({ v: [a, b, c, d] }) };
  R.many = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  R.often = (n) => (n === 1 ? 'Once a fight' : n === 2 ? 'Twice a fight' : n + ' times a fight');
  /* R.knack(rarity)({ id, name, styles, values, text: (v, run) => string, flavor, signature?, ...hooks }) */
  R.knack = (rarity) => (t) => { t.rarity = rarity; t.kind = t.use ? 'gadget' : 'passive'; t.per = t.per || 'fight'; t.values = t.values || {}; t.styles = t.styles || []; t.order = t.order || 0; t.flavor = t.flavor || ''; if (t.use) t.target = t.target || 'none'; TRINKETS[t.id] = t; return t; };
  /* what somebody may be offered on the first day of his life: plain ones that explain themselves */
  R.EASY = R.EASY || [];
  /* one of these lies on the desk in the morning, by how it is played: each of them does something on the first page already */
  R.LOCKER = { hold: ['hallPass', 'eggTimer', 'marbleJar'], stamp: ['stamp', 'mirrorTape'], soak: ['carbon', 'ballpoint', 'warmup'], cross: ['megaphone', 'paperclip'], quick: ['pomPoms', 'sneakers'], lit: ['magnifier', 'stringLights'], thief: ['firecracker', 'chalkDust'], sore: ['whoopee', 'ribbon'] };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

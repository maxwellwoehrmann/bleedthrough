/* TIC TAC GO — the marks in your pencil case. run.marks is a list of names, eight to begin with, all of them plain ('x'). They are shuffled, one is dealt every turn, and you see the next two coming (D.bag).

   A mark is a body with properties, and a kind gives it ONE. No kind knows about any other: what happens when two of them meet follows from the page. What a mark writes is always a plain X and never writes anything itself.
   What a kind can do (fight.js asks for it by these names). S is the running step, c the square it stands on:
     ink n            counts this much instead of 10          more(S,c,line,x)   and this much extra          c.up is INK it has grown, for as long as it stands there
     press n|f        so much more PRESS for the attack it is in          xpress n|f   PRESS that often          f(S,c,x)
     off(S,c,x)       it goes off: once for every link of an attack it is in, after it has been counted and before it leaves the page
     stays true       does not leave the page with the attack          over true   may be written on top of an O          dud true   is no X at all: counts in no line
     shapes(S,c,o)    changes what counts as a line, all over the page (R.lines in page.js)          lights(S,c,lines)   lines of its own, a list like that of R.lines. It may take one out of `lines` that lies inside of a new one
     becomes(S)       the kind it really is, decided when it is written          wrote(S,c)   it has just been written, by hand or by itself (Carbon Paper and CTRL+V bring back the same kind)
     turn(S,c)        your next turn begins          held(S,c,n)   you HOLD          his(S,c,o)   they have just written on o          bitten(S,c,x)   three O's have hit you
     going(S,c,x)     GO! has been pressed          went(S,c,x)   a link of the attack is over and it still stands there: x.cells says if it was in it
     snaps true       the first O next to it is gone, for whoever wants to know what an open red pencil really costs (R.risk)
   Verbs made for them: S.turns(c, kind) it is another kind from now on, 'x' for a plain one (event 'kind') · S.shatter(c) it is gone for good, there is a plain X in the case again · S.spark(c, text) it says something
   S.D.mem.special is the last special one your own hand wrote in this fight. 'Next to it' always means all eight squares round it.
   How strong: with one of them in the case a fight takes 5 to 11 % fewer turns if it is common (gold: 2 or 3 candy a fight), 6 to 8 % and up to a quarter of the hearts if it is uncommon, 14 to 19 % if it is rare */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}), MARKS = (R.MARKS = {});
  const add = (id, rarity, name, styles, text, o) => { const { wrote } = o; if (rarity !== 'plain') o.wrote = (S, c) => { if (c.hand) S.D.mem.special = id; if (wrote) wrote(S, c); }; MARKS[id] = Object.assign({ id, rarity, name, styles, text }, o); };
  const WAYS = [[0, 1], [1, 0], [1, 1], [1, -1]], step = (S, c, w, n) => S.at({ r: c.r + w[0] * n, c: c.c + w[1] * n }), near = (S, c) => S.G.near[c.i].map((i) => S.D.cells[i]);
  const free = (q) => !!q && !q.m && !q.shut, inLines = (c, x) => x.lines.filter((l) => l.i.includes(c.i)).length;
  /* where one more X is worth most: the line it makes or stretches, then the twos it starts. No luck in it */
  function best(S, list) {
    const mine = (q) => !!q && S.mine(q); let out = null, top = -1;
    for (const c of list) {
      let v = c.soak * 2; for (const w of WAYS) { let a = 0, b = 0; while (mine(step(S, c, w, a + 1))) a++; while (mine(step(S, c, w, -b - 1))) b++; if (a + b > 1) v += 60 * (R.presses(a + b + 1) - Math.max(R.presses(a), R.presses(b))) + 20; }
      for (const t of S.G.thru[c.i]) { const q = t.filter((j) => j !== c.i).map((j) => S.D.cells[j]); if (!q.some((j) => j.m === 'O' || j.shut)) v += q.filter(mine).length === 1 ? 8 : 1; } if (v > top) { top = v; out = c; }
    }
    return out;
  }

  add('x', 'plain', 'Plain X', [], 'Just an X. 10 INK.', {});

  /* ---------- common: understood before you have finished reading ---------- */
  add('bold', 'common', 'Fat Marker', ['cross', 'long'], '30 INK instead of 10.', { ink: 30 });
  add('wet', 'common', 'Wet X', ['soak'], 'Soaks its square as soon as you write it.', { wrote(S, c) { S.soak([c], 1, 'wet'); } });
  /* thrown when it is written, not when it goes off: the number on the button is always the truth, and the dots are on the mark for everybody to see */
  add('dice', 'common', 'Dice X', ['cross'], 'Throws a die: 5 more INK for every dot.', { wrote(S, c) { const n = 1 + S.rng.int(6); c.up += 5 * n; S.spark(c, String(n)); } });
  add('gold', 'common', 'Gold X', ['sweet', 'cross'], 'Pays 1 candy for every line it goes off in.', { off(S, c, x) { const n = inLines(c, x); S.spark(c, '+' + n); S.candy(n, 'gold'); } });
  add('trap', 'common', 'Mousetrap X', ['thief', 'hold'], 'The first O they write next to it is gone.', { snaps: true, his(S, c, o) { if (o.m !== 'O' || !S.G.near[c.i].includes(o.i)) return; S.spark(c, 'snap'); S.rub([o], 'trap'); S.turns(c, 'x'); } });

  /* ---------- uncommon: one thing they did not expect ---------- */
  add('bomb', 'uncommon', 'Cherry Bomb X', ['thief'], "Blows all O's next to it off the page.", { wrote(S, c) { const L = near(S, c).filter((q) => q.m === 'O'); if (!L.length) return; S.spark(c, 'boom'); S.rub(L, 'bomb'); } });
  add('ghost', 'uncommon', 'Ghost X', ['thief'], 'May be written on top of an O.', { over: true });
  add('star', 'uncommon', 'Star X', ['cross'], 'In two lines at once: +4 PRESS.', { press: (S, c, x) => (inLines(c, x) > 1 ? 4 : 0) });
  /* once: three that always stay would go off for ever */
  add('glue', 'uncommon', 'Sticky X', ['quick', 'soak'], 'Stays on the page the first time it goes off.', { stays: true, went(S, c, x) { if (x.cells.includes(c)) S.turns(c, 'x'); } });

  /* ---------- rare: the kind you build a case around ---------- */
  add('twin', 'rare', 'Twin X', ['stamp', 'quick'], 'Writes a plain X next to it as well.', { wrote(S, c) { const q = best(S, near(S, c).filter(free)); if (q) S.put(q, 'x', 'twin'); } });
  /* whatever is on the square between them, free or an O: it counts, and an O there goes off with the rest */
  add('bridge', 'rare', 'Bridge X', ['long', 'cross'], 'The square between it and another X counts as an X.', {
    lights(S, c, lines) {
      const C = S.D.cells, span = new Set(); for (const w of WAYS) for (const n of [1, -1]) { const q = step(S, c, w, n), far = step(S, c, w, 2 * n); if (q && far && !S.mine(q) && S.mine(far)) span.add(q.i); } if (!span.size) return [];
      const L = R.lines(S.G, (i) => span.has(i) || S.mine(C[i]), (i) => free(C[i]), S.shapes('X')).filter((l) => l.i.includes(c.i) && l.i.some((i) => span.has(i)));
      for (const l of L) for (let k = lines.length - 1; k >= 0; k--) if (lines[k].dir === l.dir && lines[k].i.every((i) => l.i.includes(i))) lines.splice(k, 1); return L;
    },
  });
  add('ivy', 'rare', 'Ivy X', ['hold', 'long'], 'Every HOLD it climbs: one more X on top.', { held(S, c) { let q = c; do q = step(S, q, [-1, 0], 1); while (q && q.m === 'X'); if (free(q)) S.put(q, 'x', 'ivy'); } });
  /* in a look nobody throws: it would only make the button unsure of a number that is certain */
  add('glass', 'rare', 'Glass X', ['cross', 'long'], 'PRESS \u00d72. One time in six it breaks, for good.', { xpress: 2, off(S, c) { if (!S.sim && S.rng() * 6 < 1) S.shatter(c); } });
  /* not the last mark: that is nearly always a plain one, and then this would be, too */
  add('copycat', 'rare', 'Copycat X', ['stamp'], 'Turns into the last special mark you wrote.', { becomes: (S) => S.D.mem.special || 'x' });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* TIC TAC GO — knickknacks: the ones for what is lit. How one is written: the head of trinkets.js.
     Lit is what waits on the page until you GO!. To HOLD is a decision, a lit line is a thing: so these look at the lines and not at the button. There is one plan for all of them, and each does one part of it:
       crack the Glow Stick, and there is more to be lit   ·   what is lit makes room for itself (Magnifying Glass)   ·   every line that is held brings PRESS (String Lights)   ·   two of them, and the whole page is part of the GO! (Disco Ball)
     Straightedge, Beanstalk, Volcano, Extra Credit, Firecracker and the Flask say `lit` as well, each in its own file: two under one strip of tape are a Bright Idea (synergy.js).
   What one of them has to remember of a fight lies in S.D.mem under its own name. */
(function (BT) {
  'use strict';
  const R = BT.Rules, { up } = R.values4, common = R.knack('common'), uncommon = R.knack('uncommon'), rare = R.knack('rare');
  const at = (c) => ({ r: c.r, c: c.c }), now = (run) => (run && run.duel && !run.duel.over ? run.duel : null), all = (S) => S.D.cells.filter((c) => c.m === 'X'), show = (S, t, o) => S.emit(Object.assign({ t: 'feat', id: t.id }, o));      // what it looks like on the page: src/gfx/feats.js

  /* written somewhere else, and one of them all the same: the second line is what it waits for */
  R.TRINKETS.extraCredit.styles.push('lit');

  /* how much this O is in your way: what they could still make of it, and what of yours it stops */
  const sting = (S, c) => S.G.thru[c.i].reduce((n, l) => { let x = 0, o = 0; for (const j of l) if (j !== c.i) { const m = S.D.cells[j].m; if (m === 'X') x++; else if (m === 'O') o++; } return n + (o && !x ? 3 * o : x && !o ? 2 * x : 0); }, 0);
  /* Before they look at the page: what is burnt can not be pencilled in red any more. Only what you have held is lit when your turn begins */
  common({ id: 'magnifier', name: 'Magnifying Glass', styles: ['lit', 'thief'], order: -4, values: { n: up(2, 3, 5, 99), all: up(0, 0, 0, 1) }, text: (v) => (v.all ? "When your turn begins, your lit lines burn up all O's next to them." : `${R.often(v.n)}, when your turn begins: your lit lines burn up an O next to them.`), flavor: 'The ants have filed a complaint.',
    tag: (run, v) => (now(run) && v.n < 10 ? Math.max(0, v.n - (run.duel.mem.magnifier || 0)) : null),
    turn(S, t) {
      const D = S.D, n = D.mem[t.id] || 0; if (D.over || n >= t.v.n) return; const on = new Set(S.rows('X').flatMap((l) => l.i)), L = D.cells.filter((c) => c.m === 'O' && !on.has(c.i) && S.G.near[c.i].some((i) => on.has(i))).map((c) => [sting(S, c), c]).sort((a, b) => b[0] - a[0] || b[1].at - a[1].at).slice(0, t.v.all ? 99 : 1).map((q) => q[1]);
      if (!L.length) return; D.mem[t.id] = n + 1; S.pop(t.id); show(S, t, { cells: L.map(at) }); S.rub(L, t.id);
    } });
  /* a line gets one string, however long it is held: so it is the lines that count, and not the HOLDs */
  const bulbs = (D) => D.mem.stringLights || 0;
  uncommon({ id: 'stringLights', name: 'String Lights', styles: ['lit', 'hold'], values: { n: up(2, 3, 4, 6) }, text: (v) => `Every lit line you HOLD is +${v.n} PRESS for your next GO!`, flavor: 'One goes out, they all go out. Nobody knows which one.', tag: (run, v) => { const D = now(run), n = D && bulbs(D); return n ? '+' + n * v.n : null; },
    held(S, t) { const D = S.D, k = D.lit.length, n = k - bulbs(D); if (n <= 0) return; D.mem[t.id] = k; S.pop(t.id, '+' + n * t.v.n); show(S, t, { lines: D.lit.map((q) => q.replace(/^\D+/, '').split('.').map((i) => at(D.cells[i]))) }); }, press: (S, t, x) => (x.k ? 0 : bulbs(S.D) * t.v.n), went(S, t) { if (bulbs(S.D)) S.D.mem[t.id] = 0; } });
  const glows = (S) => !!S.D.mem.glowStick, dark = (S) => { if (S.D.mem.glowStick) S.D.mem.glowStick = 0; };
  rare({ id: 'glowStick', name: 'Glow Stick', styles: ['lit', 'cross'], first: 4, patient: 0.3, values: { uses: up(1, 1, 1, 1), n: up(1, 2, 4, 6) }, text: (v) => `${R.often(v.uses)}: for one turn even two X's in a row light up, +${v.n} PRESS each.`, flavor: 'From a sleepover. Nobody slept.',
    aim: (S) => (glows(S) || !S.D.cells.some((c) => c.m === 'X') ? [] : [{}]), use(S, t) { S.D.mem.glowStick = 1; show(S, t, { cells: all(S).map(at) }); }, shapes(S, t, o) { if (glows(S)) o.min = 2; }, linePress: (S, t, l) => (l.i.length < 3 && !l.dir[1] ? t.v.n : 0), held: dark, cleared: dark, turn: dark, tag: (run) => (run.duel && run.duel.mem.glowStick ? '!' : null) });
  rare({ id: 'discoBall', name: 'Disco Ball', styles: ['lit', 'cross'], values: { ink: up(12, 20, 32, 50) }, text: (v) => `GO! with two lit lines or more: +${v.ink} INK for every X on the page, in a line or not.`, flavor: 'It was behind the trampolines.',
    order: 60, going(S, t, x) { if (x.lines.length > 1) { S.pop(t.id); show(S, t, { cells: all(S).map(at) }); } }, moreInk: (S, t, x) => (x.k || x.lines.length < 2 ? 0 : all(S).length * t.v.ink) });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

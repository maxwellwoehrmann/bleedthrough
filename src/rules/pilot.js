/* TIC TAC GO — people who play one fight by themselves, for tools/ and tests/. Each looks at a run, changes nothing and says what he does next:
     { do: 'place', r, c }   { do: 'go' | 'hold' }   { do: 'gadget' | 'pocket', id, target }

     careful   tries every square on a copy of the fight and looks at what really happens, one step ahead. With GO and HOLD he says what he thinks both are worth: go, hold
     human     somebody who likes the game: three turns out of five like the careful one, the others like the learner       casual   half and half
     learner   the first evening ever: takes a line when he sees it, stops a red pencil most of the time, holds now and then
     hasty     plays like the careful one and GOes the moment it lights         miser   the same, and holds until it kills
   The dice in his head are his own and depend on nothing but the page: the same page, the same answer. */
(function (BT) {
  'use strict';
  const U = BT.util, R = (BT.Rules = BT.Rules || {}), own = (run) => { const D = run.duel; return U.rng(U.hash([run.seed, D.seq, D.turn, D.left, D.page, D.choosing].join('/'))); };
  const three = (D) => R.geo(D.size.rows, D.size.cols), open = (D) => D.cells.filter((c) => !c.m && !c.shut);
  /* the squares worth thinking about: near something, soaked, or on a red pencil */
  function near(D) { const L = open(D); if (L.length < 14) return L; const G = three(D), hot = L.filter((c) => D.plan.includes(c.i) || c.soak || G.near[c.i].some((j) => D.cells[j].m === 'X')); return hot.length > 3 ? hot : L; }
  /* what may still become of the X's that stand there: every three without an O in it, more for every X and for soaked paper */
  function hope(D) {
    const K = R.TUNING; let v = 0; for (const t of three(D).threes) { let x = 0, ink = 0, wet = 0, bad = false; for (const j of t) { const q = D.cells[j]; if (q.m === 'O' || q.shut) { bad = true; break; } if (q.m === 'X') x++; ink += K.ink + q.soak * K.soakInk; if (q.soak >= K.soakMax) wet++; } if (!bad && x) v += ink * (1 + wet * K.soakPress) * [0, 0.06, 0.3, 0.55][x]; } return v;
  }
  /* squares on which they would have three in a row, seen or not */
  const fear = (S) => open(S.D).filter((c) => S.wins(c)).length;
  /* what a page is worth to somebody for whom a heart is so much, and it is their turn next */
  function value(S, heart) {
    const D = S.D, f = D.foe; if (D.over) return D.over === 'win' ? 1e9 : -1e9; const w = D.lit.length ? R.worth(S.run).total : 0, red = D.plan.filter((i) => !D.cells[i].m).length ? f.bite : 0;
    /* two of them do something after their turn that everybody can see coming (comes), and with one of them candy is worth something as well (felt): basement.js */
    const tw = S.subject.twist || {}; let Q = S; if (tw.comes && !D.lit.length) { Q = R.imagine(S.run); Q.foe('comes'); }
    return Math.min(w, f.hp) + (w >= f.hp ? f.hpMax : 0) + hope(Q.D) - (red + fear(Q) * f.bite * 0.22) * heart + (tw.felt ? S.foe('felt', heart) : 0);
  }
  /* what one more X could make of it after a HOLD, with everything a HOLD loads: the best square and the second best, because they block one */
  function soon(run) {
    const H = R.imagine(run), out = []; H.D.hand = ['x']; H.D.left = 1; H.keep(); if (H.D.over) return 0; if ((H.subject.twist || {}).comes) { H.foe('comes'); H.refresh(); } const from = H.run;
    for (const c of near(H.D)) { const S = R.imagine(from), slot = S.D.hand.findIndex((x) => x); S.D.choosing = false; if (S.tap(S.D.cells[c.i], slot) && S.D.lit.length) out.push(R.worth(S.run).total); } out.sort((a, b) => b - a); return 0.6 * (out[0] || 0) + 0.4 * (out[1] || 0);
  }
  /* a page on which there is still something to write is worth what the best square makes of it */
  function best(S, heart, known) {
    const D = S.D; if (D.over || D.choosing || !(D.left > 0)) return value(S, heart); const slot = D.hand.findIndex((x) => x); let top = -Infinity;
    for (const c of near(D)) { const q = R.imagine(S.run); if (!q.tap(q.D.cells[c.i], slot)) continue; const v = value(q, heart); if (known) known.set(c.i, v); if (v > top) top = v; } return top > -Infinity ? top : value(S, heart);
  }
  /* everything he could tap: tried like everything else, and only used if the page is clearly better for it */
  function tool(run, heart, rnd, known) {
    const D = run.duel, all = run.trinkets.map((id) => ['gadget', id, R.targets(run, id), (S, t) => R.TRINKETS[id].use(S, S.shelf.byId[id], t)]).concat([...new Set(run.pockets)].filter((id) => id !== 'juiceBox' || run.hearts < run.heartsMax * 0.6).map((id) => ['pocket', id, R.pocketTargets(run, id), (S, t) => R.CONTRABAND[id].use(S, t)])).filter((q) => q[2].length); if (!all.length) return null;
    let pick = null, top = best(R.imagine(run), heart, known) + D.foe.hpMax * (D.choosing ? 0.12 : 0.07);
    for (const [kind, id, list, use] of all) for (const t of list.length > 14 ? rnd.shuffle(list.slice()).slice(0, 14) : list) { const S = R.imagine(run); try { use(S, t); S.refresh(); } catch (e) { continue; } const v = best(S, heart) - (kind === 'gadget' ? (R.TRINKETS[id].patient || 0) * D.foe.hpMax : 0); if (v > top) { top = v; pick = { do: kind, id, target: t }; } } return pick;
  }
  const HEART = 0.035;      // of their whole health
  function write(run, rnd, known) {
    const D = run.duel, heart = D.foe.hpMax * HEART, slot = D.hand.findIndex((x) => x); let best = null, top = -Infinity;
    for (const c of near(D).concat(D.cells.filter((q) => q.m === 'O' && R.canPlace(run, q.r, q.c)))) { let v = known.get(c.i); if (v === undefined) { const S = R.imagine(run); if (!S.tap(S.D.cells[c.i], slot)) continue; v = value(S, heart); } v += rnd() * D.foe.hpMax * 0.002; if (v > top) { top = v; best = c; } }
    if (!best) best = D.cells.find((c) => R.canPlace(run, c.r, c.c)); return best ? { do: 'place', r: best.r, c: best.c } : { do: 'go' };
  }
  function choose(run, how) {
    const D = run.duel, hp = D.foe.hpMax, w = R.worth(run), risk = R.risk(run), go = w.total + Math.min(hp * 0.05, 30 * (1 + D.cells.reduce((n, c) => n + c.soak, 0) / D.cells.length)), hold = soon(run) - risk.hearts * hp * HEART * 0.8;
    const yes = w.total >= D.foe.hp || risk.hearts >= run.hearts || (how === 'hasty' ? true : how === 'miser' ? D.held > 5 || (risk.hearts && D.held > 1) : go >= hold); return { do: yes ? 'go' : 'hold', go, hold };
  }
  const careful = (how) => (run) => {
    const D = run.duel, rnd = own(run), known = new Map(), t = (run.trinkets.length || run.pockets.length) && tool(run, D.foe.hpMax * HEART, rnd, known); if (t) return t; if (D.choosing) return choose(run, how); if (D.lit.length && (how === 'hasty' || R.worth(run).total >= D.foe.hp)) return { do: 'go' }; return write(run, rnd, known);
  };
  function learner(run) {
    const D = run.duel, rnd = own(run); if (D.choosing) return { do: rnd() < 0.7 || R.worth(run).total >= D.foe.hp ? 'go' : 'hold' }; const red = D.plan.map((i) => D.cells[i]).find((c) => !c.m); if (red && rnd() < 0.75 && R.canPlace(run, red.r, red.c)) return { do: 'place', r: red.r, c: red.c };
    let best = null, top = -1; for (const c of open(D)) { if (!R.canPlace(run, c.r, c.c)) continue; let v = rnd() * 3; for (const t of three(D).thru[c.i]) { const x = t.filter((j) => D.cells[j].m === 'X').length; if (!t.some((j) => D.cells[j].m === 'O')) v += [0.2, 1.2, 6, 0][x]; } if (v > top) { top = v; best = c; } } return best ? { do: 'place', r: best.r, c: best.c } : { do: 'go' };
  }
  const mixed = (share) => { const good = careful('careful'); return (run) => (own(run)() < share ? good(run) : learner(run)); };
  R.pilot = { careful: careful('careful'), human: mixed(0.6), casual: mixed(0.5), learner, hasty: careful('hasty'), miser: careful('miser') };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

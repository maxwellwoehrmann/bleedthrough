/* TIC TAC GO — what comes of it when two knickknacks that talk about the same thing are taped together.

   The words on a card that are lettered in a way of their own (R.WORDS.keys) are what a knickknack is about. Two of them under one strip of tape that share such a word do something together that neither
   of them does alone: that is a synergy. One pair, one synergy: if they share more than one word, the one that stands first in the list below. It is as good as the lesser of the two grades.
   Nobody is told before he has tried it. What he has found is kept (UI.meta synergies) and stands in the Yearbook.

     R.keysOf(id, grade)   -> the words a knickknack is about: ['hold', 'ink']
     R.synergyOf(a, b, run) -> the id of what they do together, or null. run: at the grades they have in there
     R.synergies(run)      -> [{ id, pair: [a, b], g, v }] of everything that is taped just now
     R.synergyText(id, g)  -> its sentence
   A synergy is written like a knickknack (trinkets.js): values by grade and hooks. On the shelf it lies as 'syn_<id>', with t.pair. When it does something, the first of the two hops */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}), W = R.WORDS, { up } = R.values4;
  const bare = (S) => S.D.cells.filter((c) => !c.m && !c.shut), hop = (S, t, text, c) => S.pop(t.pair[0], text, Object.assign({ syn: t.key }, c ? { r: c.r, c: c.c } : null)), once = (S, t, n) => { const M = S.D.mem, k = 'syn/' + t.pair.join('+'); if ((M[k] || 0) >= n) return false; M[k] = (M[k] || 0) + 1; return true; }, lamp = (t) => 'lamp/' + t.pair.join('+');

  /* what is rare on a card comes first, what is on every second one comes last */
  R.SYNERGIES = {
    candy: { values: { n: up(2, 3, 4, 6) }, text: (v) => `Win a fight: ${v.n} candy on top.`, fightWon(S, t) { S.pay(t.v.n, t.pair[0]); hop(S, t); } },
    hearts: { values: { n: up(1, 2, 3, 4) }, text: (v) => `Win a fight: ${R.many(v.n, 'heart')} back.`, fightWon(S, t) { if (R.heal(S, t.v.n, t.pair[0])) hop(S, t); } },
    soak: { values: { n: up(2, 3, 4, 6) }, text: (v) => `Every fight begins with ${v.n} fully soaked squares.`, page(S, t) { if (S.D.page > 1) return; hop(S, t, 'splash'); S.soak(S.rng.shuffle(bare(S)).slice(0, t.v.n), 2, t.id); } },
    /* A line that has only become longer is not a new one, and neither is what a chain lights by itself: this is for what you light */
    lit: { values: { n: up(12, 16, 22, 30) }, text: (v) => `Every line you light: your GO! has ${v.n} INK more for the rest of the fight.`,
      lit(S, t, fresh, was) { if (S.blowing) return; const old = was.map((k) => /^([a-z]+)(.*)$/.exec(k)).map((q) => [q[1], q[2].split('.')]), L = fresh.filter((l) => !old.some(([dir, on]) => dir === l.dir && on.every((i) => l.i.includes(+i)))), n = L.length; if (!n) return; S.D.mem[lamp(t)] = (S.D.mem[lamp(t)] || 0) + n; hop(S, t, '+' + n * t.v.n, S.D.cells[L[0].i[1]]); }, moreInk: (S, t) => (S.D.mem[lamp(t)] || 0) * t.v.n },
    extra: { values: { n: up(1, 2, 3, 4) }, text: (v) => `Every fight begins with ${v.n < 2 ? 'an extra X' : v.n + " extra X's"}.`, page(S, t) { if (S.D.page > 1) return; hop(S, t); for (let j = 0; j < t.v.n; j++) { const L = S.open('X'); if (L.length) S.put(S.rng.pick(L), 'x', t.id); } } },
    hold: { values: { n: up(1, 2, 3, 4) }, text: (v) => `${R.often(v.n)}: your HOLD makes them too dizzy to write.${v.n < 2 ? '' : ' Never twice in a row.'}`, held(S, t) { const D = S.D; if (D.over || D.away === D.turn || (D.reeled !== undefined && D.turn - D.reeled <= R.TUNING.reel) || !once(S, t, t.v.n)) return; hop(S, t, 'shhh'); S.daze(); } },
    theirs: { values: { n: up(1, 2, 3, 4) }, text: (v) => `${v.n < 2 ? 'The first O they write in a fight is' : `The first ${v.n} O's they write in a fight are`} yours: ${v.n < 2 ? 'it is an X' : "they are X's"}.`, his(S, t, c) { if (c.m !== 'O' || !once(S, t, t.v.n)) return; hop(S, t, 'mine', c); S.flip([c], 'X', t.id); } },
    ink: { values: { n: up(4, 7, 11, 18) }, text: (v) => `Every X: +${v.n} INK.`, ink: (S, t) => t.v.n },
    press: { values: { n: up(2, 3, 4, 6) }, text: (v) => `Every GO!: +${v.n} PRESS.`, press: (S, t) => t.v.n },
    line: { values: { n: up(3, 4, 6, 9) }, text: (v) => `Every line of four or more: +${v.n} PRESS.`, linePress: (S, t, l) => (l.len > 3 ? t.v.n : 0) },
    /* the one with the most company */
    go: { values: { n: up(1, 2, 3, 4) }, text: (v) => `Every GO! rubs out ${v.n < 2 ? 'an O' : v.n + " O's"}.`, cleared(S, t, x) { if (x.k) return; const C = S.D.cells, n = (c) => S.G.near[c.i].filter((i) => C[i].m === 'O').length, L = C.filter((c) => c.m === 'O').sort((a, b) => n(b) - n(a) || b.at - a.at).slice(0, t.v.n); if (!L.length) return; hop(S, t, 'poof', L[0]); S.rub(L, t.id); } },
  };
  const LIST = Object.keys(R.SYNERGIES), own = {}, vals = (id, g) => { const out = {}, q = R.SYNERGIES[id].values; for (const k in q) out[k] = q[k].v[g]; return out; };
  LIST.forEach((id) => { const w = (W.synergies || {})[id] || {}; Object.assign(R.SYNERGIES[id], { id, name: w.name || id, flavor: w.flavor || '', order: 80 }); });

  const says = (id, g) => W.known(R.text(null, id, { grade: g })).map((q) => q.key).filter((k) => k && R.SYNERGIES[k]);
  /* a better grade may bring a word with it, and never takes one away */
  const keysOf = (id, g = 0) => own[id + g] || (own[id + g] = [...new Set([0, 1, 2, 3].slice(0, g + 1).flatMap((k) => says(id, k)))]);
  const synergyOf = (a, b, run) => { if (!R.TRINKETS[a] || !R.TRINKETS[b] || a === b) return null; const g = (id) => (run ? R.grade(run, id) : 0), A = keysOf(a, g(a)), B = keysOf(b, g(b)); return LIST.find((k) => A.includes(k) && B.includes(k)) || null; };
  /* bonds: the last answer for every pair, for whoever draws two things under one strip of tape and does not know whose they are */
  const bonds = {}, bondOf = (a, b) => { const k = a + '+' + b; return bonds[k] === undefined ? synergyOf(a, b) : bonds[k]; };
  const synergies = (run) => (run.taped || []).map((p) => { const id = bonds[p[0] + '+' + p[1]] = bonds[p[1] + '+' + p[0]] = synergyOf(p[0], p[1], run); if (!id) return null; const g = Math.min(R.grade(run, p[0]), R.grade(run, p[1])); return { id, pair: p.slice(), g, v: vals(id, g) }; }).filter(Boolean);
  const synergyText = (id, g = 0) => R.SYNERGIES[id].text(vals(id, g));
  Object.assign(R, { keysOf, synergyOf, synergies, synergyText, bondOf });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

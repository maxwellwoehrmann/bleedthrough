/* ideas to try, each under a name of its own, so that nothing shared has to change */
module.exports = (R, BT) => {
  const { up } = R.values4, common = R.knack('common'), uncommon = R.knack('uncommon'), rare = R.knack('rare'), wet = () => R.TUNING.soakMax, at = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, text = () => 'x', T = R.TRINKETS;
  /* inkwell: every layer, or every soaked square */
  common({ id: 'inkAny', name: 'i', styles: [], values: { ink: up(15, 25, 45, 80) }, text, ink: (S, t, c) => (c.soak ? t.v.ink : 0) });
  common({ id: 'inkLayer', name: 'i', styles: [], values: { ink: up(10, 15, 25, 45) }, text, ink: (S, t, c) => c.soak * t.v.ink });
  /* leaky pen: it runs down from every X you write. n squares, deep layers */
  uncommon({ id: 'drip', name: 'd', styles: ['soak'], values: { n: up(1, 2, 1, 9), deep: up(1, 1, 2, 2) }, text, wrote(S, t, c, src) { if (src !== 'hand') return; const L = []; for (let k = 1; k <= t.v.n; k++) { const q = S.at({ r: c.r + k, c: c.c }); if (q) L.push(q); } if (L.length) S.soak(L, t.v.deep, t.id); } });
  /* the same from every X, whoever has written it */
  uncommon({ id: 'dripAll', name: 'd', styles: ['soak'], values: { n: up(1, 2, 1, 9), deep: up(1, 1, 2, 2) }, text, wrote(S, t, c) { const L = []; for (let k = 1; k <= t.v.n; k++) { const q = S.at({ r: c.r + k, c: c.c }); if (q) L.push(q); } if (L.length) S.soak(L, t.v.deep, t.id); } });
  /* every turn it drips somewhere */
  uncommon({ id: 'dripTurn', name: 'd', styles: ['soak'], values: { n: up(1, 1, 2, 3), deep: up(1, 2, 2, 2) }, text, turn(S, t) { const L = S.rng.shuffle(S.D.cells.filter((c) => free(c) && !S.drenched(c))).slice(0, t.v.n); if (L.length) S.soak(L, t.v.deep, t.id); } });
  /* what an X you write does to the four squares around it */
  uncommon({ id: 'dripSide', name: 'd', styles: ['soak'], values: { n: up(1, 2, 4, 4), deep: up(1, 1, 1, 2) }, text, wrote(S, t, c, src) { if (src !== 'hand') return; const v = (q) => S.G.thru[q.i].length, L = S.G.side[c.i].map((i) => S.D.cells[i]).filter((q) => !S.drenched(q)).sort((a, b) => v(b) - v(a) || a.i - b.i).slice(0, t.v.n); if (L.length) S.soak(L, t.v.deep, t.id); } });
  /* GO! first soaks squares of the lines */
  uncommon({ id: 'goFirst', name: 'g', styles: ['soak'], values: { n: up(1, 2, 3, 99), deep: up(1, 1, 1, 1) }, text, going(S, t, x) { const L = [...new Set(x.lines.flatMap((l) => l.i))].map((i) => S.D.cells[i]).filter((c) => !S.drenched(c)).slice(0, t.v.n); if (L.length) S.soak(L, t.v.deep, t.id); } });
  /* boomerang: all lines, later or sooner */
  const air = (S, t) => S.D.mem[t.id] || { n: 0, out: [] };
  uncommon({ id: 'boom', name: 'b', styles: [], values: { n: up(1, 2, 3, 99), wait: up(3, 2, 2, 2), all: up(0, 0, 0, 1), o: up(0, 0, 0, 1), only: up(9, 9, 9, 9) }, text,
    cleared(S, t, x) { const q = air(S, t); if (x.k || q.n >= t.v.n) return; const l = t.v.all ? x.cells.map((c) => c.i) : x.lines.reduce((a, b) => (b.i.length > a.i.length ? b : a)).i.slice(0, t.v.only); S.D.mem[t.id] = { n: q.n + 1, out: q.out.concat({ at: S.D.turn + t.v.wait, i: l }) }; },
    turn(S, t) { const D = S.D, q = air(S, t), due = q.out.filter((a) => a.at <= D.turn); if (!due.length) return; D.mem[t.id] = { n: q.n, out: q.out.filter((a) => a.at > D.turn) }; const C = [...new Set(due.flatMap((a) => a.i))].map((i) => D.cells[i]); if (t.v.o) S.rub(C.filter((c) => c.m === 'O'), t.id); C.filter(free).forEach((c) => S.put(c, 'x', t.id)); } });
  /* stopwatch in INK: works on every size of page */
  common({ id: 'watch', name: 'w', styles: ['quick'], values: { n: up(10, 20, 35, 60) }, text, ink: (S, t, c, q) => (q.x.held ? 0 : t.v.n) });
  uncommon({ id: 'rope', name: 'r', styles: ['quick'], values: { n: up(10, 20, 35, 60) }, text, ink: (S, t) => t.v.n * (S.D.mem[t.id] || 0), went(S, t) { S.D.mem[t.id] = (S.D.mem[t.id] || 0) + 1; }, held(S, t) { S.D.mem[t.id] = 0; } });
  /* a sponge that gets wider: w rows or columns side by side, the one you tap in the middle */
  uncommon({ id: 'wipe', name: 's', styles: ['soak'], target: 'line', values: { uses: up(1, 1, 1, 1), w: up(1, 2, 3, 99), deep: up(1, 1, 1, 1) }, text,
    aim(S, t) { const { rows, cols } = S.D.size, dry = (f) => S.D.cells.some((c) => f(c) && !S.drenched(c)), out = []; for (let k = 0; k < rows; k++) if (dry((c) => c.r === k)) out.push({ row: k }); for (let k = 0; k < cols; k++) if (dry((c) => c.c === k)) out.push({ col: k }); return out; },
    use(S, t, q) { const { rows, cols } = S.D.size, col = q.row === undefined, n = col ? cols : rows, k = col ? q.col : q.row, w = t.v.w, from = w > 9 ? 0 : Math.max(0, Math.min(n - w, k - ((w - 1) >> 1))), to = w > 9 ? n - 1 : from + w - 1; S.soak(S.D.cells.filter((c) => { const j = col ? c.c : c.r; return j >= from && j <= to; }), t.v.deep, t.id); } });
  /* the leaky pen, only some of your X's: the first n of a fight, or every nth */
  uncommon({ id: 'dripSome', name: 'd', styles: ['soak'], values: { first: up(4, 99, 99, 99), every: up(1, 1, 1, 1), n: up(1, 1, 1, 9), deep: up(1, 1, 2, 2) }, text, wrote(S, t, c, src) { if (src !== 'hand') return; const k = (S.D.mem[t.id] || 0) + 1; S.D.mem[t.id] = k; if (k > t.v.first || k % t.v.every) return; const L = []; for (let j = 1; j <= t.v.n; j++) { const q = S.at({ r: c.r + j, c: c.c }); if (q) L.push(q); } if (L.length) S.soak(L, t.v.deep, t.id); } });
  /* the whole page is the inkwell: INK for every soaked square on it */
  common({ id: 'inkPage', name: 'i', styles: ['soak'], values: { ink: up(4, 8, 14, 25) }, text, moreInk: (S, t) => t.v.ink * S.D.cells.filter((c) => c.soak).length });
  /* the nurse: a share of every bite, or so many hearts */
  common({ id: 'nurse', name: 'n', styles: ['sore'], values: { n: up(1, 99, 99, 99), share: up(0.5, 0.5, 0.75, 1) }, text, wounded(S, t, q) { const o = S.D.mem[t.id] || { used: 0, owed: 0 }; if (q.src === 'line' && o.used < t.v.n) S.D.mem[t.id] = { used: o.used + 1, owed: o.owed + Math.ceil(q.n * t.v.share) }; }, went: (S, t) => { const o = S.D.mem[t.id]; if (o && o.owed) { S.D.mem[t.id] = { used: o.used, owed: 0 }; R.heal(S, o.owed, t.id); } }, fightWon: (S, t) => { const o = S.D.mem[t.id]; if (o && o.owed) { S.D.mem[t.id] = { used: o.used, owed: 0 }; R.heal(S, o.owed, t.id); } } });
  /* pom-poms: keep 1: after the second time the X's are still there */
  uncommon({ id: 'pom', name: 'p', styles: ['quick'], values: { n: up(5, 3, 2, 2), keep: up(0, 0, 0, 1) }, text,
    going(S, t) { const was = S.run.mem[t.id], n = (was === undefined ? t.v.n >> 1 : Math.min(was, t.v.n - 1)) + 1; S.run.mem[t.id] = n < t.v.n ? n : 0; S.D.mem[t.id] = n < t.v.n ? 0 : 1; }, stays: (S, t, c, x) => (!x.k || (t.v.keep && x.k === 1)) && !!S.D.mem[t.id], went(S, t) { S.D.mem[t.id] = 0; } });
  /* which sides: 1 below, 2 below and right, 3 and left, 4 all four */
  uncommon({ id: 'leak', name: 'd', styles: ['soak'], values: { first: up(3, 99, 99, 99), n: up(1, 1, 2, 4), deep: up(1, 1, 1, 1) }, text, wrote(S, t, c, src) { if (src !== 'hand') return; const k = (S.D.mem[t.id] || 0) + 1; S.D.mem[t.id] = k; if (k > t.v.first) return; const L = [[1, 0], [0, 1], [0, -1], [-1, 0]].slice(0, t.v.n).map(([a, b]) => S.at({ r: c.r + a, c: c.c + b })); S.soak(L, t.v.deep, t.id); } });
  /* pom-poms: only without a HOLD */
  uncommon({ id: 'cheer', name: 'p', styles: ['quick'], values: { n: up(4, 3, 2, 1) }, text,
    going(S, t, x) { if (x.held) { S.D.mem[t.id] = 0; return; } const was = S.run.mem[t.id], n = (was === undefined ? t.v.n >> 1 : Math.min(was, t.v.n - 1)) + 1; S.run.mem[t.id] = n < t.v.n ? n : 0; S.D.mem[t.id] = n < t.v.n ? 0 : 1; }, stays: (S, t, c, x) => !x.k && !!S.D.mem[t.id], went(S, t) { S.D.mem[t.id] = 0; } });
  /* band-aid with damp or soaked paper */
  rare({ id: 'aid', name: 'b', styles: [], values: { n: up(1, 2, 3, 3), wet: up(0, 0, 0, 1) }, text, bitten(S, t, x) { const L = x.lines[0].i.map((i) => S.D.cells[i]), m = L.length >> 1; if (t.v.wet) S.soak(L, t.v.wet, t.id); L.slice().sort((a, b) => Math.abs(L.indexOf(a) - m) - Math.abs(L.indexOf(b) - m)).slice(0, t.v.n).forEach((c) => S.put(c, 'x', t.id)); } });
};

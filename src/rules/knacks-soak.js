/* TIC TAC GO — knickknacks: soaked squares and X's that come back, and GO! at once. How one is written: the head of trinkets.js.
     soak    there is one thing to want: squares that are fully soaked. Warm-Up Sheet, Ballpoint Pen, Leaky Pen and Sponge make them, Carbon Paper, Inkwell and Permanent Marker live on them.
             And what stands on the page again after a GO! may be three in a row again: Carbon Paper (if you are lucky), Dominoes (if there is room), Boomerang (two turns later)
     quick   GO! the moment it lights. One such GO! is small, so here it gets PRESS (Stopwatch, Jump Rope, Hot Potato), company (Pom-Poms) or no pause (Sneakers)
   What one of them has to remember lies under its own name: S.D.mem for a fight, S.run.mem for the day. */
(function (BT) {
  'use strict';
  const R = BT.Rules, { up } = R.values4, common = R.knack('common'), uncommon = R.knack('uncommon'), rare = R.knack('rare');
  const at = (c) => ({ r: c.r, c: c.c }), free = (c) => !!c && !c.m && !c.shut, wet = () => R.TUNING.soakMax, now = (run) => (run && run.duel && !run.duel.over ? run.duel : null), nth = (n) => (n < 2 ? '' : n + (n < 3 ? 'nd ' : n < 4 ? 'rd ' : 'th '));
  /* whoever counts to n counts all day, and a new one has half of the way behind it. n: how many are behind it, left: what stands on its picture (1: the next one) */
  const behind = (S, t) => { const n = S.run.mem[t.id]; return n === undefined ? t.v.n >> 1 : Math.min(n, t.v.n - 1); }, left = (id) => (run, v) => (v.n < 2 ? null : v.n - behind({ run }, { id, v }));

  /* ============================================================ SOAK */
  /* what is in your pencil case comes back as what it was. A glass one that has just broken for good is not in there any more, and an O of theirs never was */
  const same = (S, k) => (k && S.run.marks.includes(k) ? k : 'x');
  /* Every link of a chain rolls again, so it goes on for as long as you are lucky, and nobody can be sure of it */
  uncommon({ id: 'carbon', name: 'Carbon Paper', styles: ['soak', 'quick'], values: { p: up(55, 70, 50, 60), all: up(0, 0, 1, 1) }, text: (v) => (v.all ? `Every GO!: each X has a ${v.p}% chance to come back.` : `Every GO!: each fully soaked square has a ${v.p}% chance to get its X back.`), flavor: 'A copy of a copy of a problem.',
    cleared(S, t, x) { const L = x.went.filter((q) => free(q.c) && (t.v.all || S.drenched(q.c)) && S.rng() * 100 < t.v.p); if (!L.length) return; S.pop(t.id, L.length > 2 ? 'copy copy copy' : L.length > 1 ? 'copy copy' : 'copy'); L.forEach((q) => S.put(q.c, same(S, q.k), t.id)); } });
  common({ id: 'inkwell', name: 'Inkwell', styles: ['soak'], first: 4, values: { ink: up(25, 50, 80, 135) }, text: (v) => `Every X on a soaked square: +${v.ink} INK.`, flavor: 'The desk has a hole for it. Nobody knew what for.', ink: (S, t, c) => (c.soak ? t.v.ink : 0) });
  /* It counts all day, and it waits for a square that is not soaked yet */
  common({ id: 'ballpoint', name: 'Ballpoint Pen', styles: ['soak'], values: { n: up(10, 6, 4, 3) }, text: (v) => `Every ${nth(v.n)}X you write presses through: its square is fully soaked.`, flavor: 'Your whole desk can read it.', tag: left('ballpoint'),
    wrote(S, t, c, src) { if (src !== 'hand') return; const n = behind(S, t) + 1, dry = !S.drenched(c); S.run.mem[t.id] = n < t.v.n ? n : dry ? 0 : t.v.n - 1; if (n < t.v.n || !dry) return; S.pop(t.id, undefined, at(c)); S.soak([c], wet(), t.id); } });
  /* It runs down, and most of all when it has just been opened. In the bottom row there is nothing below it, and that one is wasted */
  uncommon({ id: 'bleeder', name: 'Leaky Pen', styles: ['soak'], values: { n: up(1, 2, 3, 99) }, text: (v) => (v.n > 9 ? 'Every X you write also fully soaks the square below it.' : v.n > 1 ? `The first ${v.n} X's you write in a fight also fully soak the squares below.` : 'The first X you write in a fight also fully soaks the square below it.'), flavor: 'It has ruined every shirt it ever met.',
    tag: (run, v) => (now(run) && v.n < 10 ? Math.max(0, v.n - (run.duel.mem.bleeder || 0)) : null),
    wrote(S, t, c, src) { const n = S.D.mem[t.id] || 0, q = S.at({ r: c.r + 1, c: c.c }); if (src !== 'hand' || n >= t.v.n) return; S.D.mem[t.id] = n + 1; if (!q || S.drenched(q)) return; S.pop(t.id, 'drip', at(q)); S.soak([q], wet(), t.id); } });
  /* three in a row somewhere on the page, two such rows with the same middle, a whole row and a whole column, everything */
  common({ id: 'warmup', name: 'Warm-Up Sheet', styles: ['soak', 'quick'], values: { n: up(3, 5, 9, 99) }, text: (v) => (v.n > 9 ? 'Every fight begins on a page that is damp all over.' : v.n > 5 ? 'Every fight begins with a whole row and a whole column damp.' : `Every fight begins with ${v.n} damp squares${v.n < 4 ? ' in a row' : ', two rows that cross'}.`), flavor: 'Ungraded, which is why you tried.',
    page(S, t) {
      if (S.D.page > 1) return; const G = S.G, C = S.D.cells; let L = S.rng.pick(G.threes); if (t.v.n > 3) { const m = S.rng.pick(C.filter((c) => G.middle[c.i])), two = S.rng.shuffle(G.threes.filter((l) => l[1] === m.i)); L = t.v.n < 9 ? [...new Set(two[0].concat(two[1]))] : C.filter((c) => t.v.n > 9 || c.r === m.r || c.c === m.c).map((c) => c.i); }
      S.pop(t.id); S.soak(L.map((i) => C[i]), 1, t.id);
    } });

  /* A row falls down, a column and a slanted line to the right, at the edge of the page the other way, and at A+ to both sides at once. Three in a row again? The page does the rest: they go off, and from A on they fall on as they
     were falling. At the far edge it is over. mem: which way, by direction and square */
  const SIDE = { h: [1, 0], v: [0, 1], d: [0, 1], a: [0, 1] };
  rare({ id: 'dominoes', name: 'Dominoes', styles: ['soak', 'cross'], order: -5, values: { n: up(1, 1, 2, 1), o: up(0, 1, 1, 1), both: up(0, 0, 0, 1) }, flavor: 'Missing the double six. Nobody has noticed.',
    text: (v) => `Every GO!: your lines fall over${v.both ? ' to both sides' : v.n > 1 ? ' and over' : ' onto the next row'}${v.o ? ", O's or not" : ''}, and go off ${v.n > 1 ? 'every time' : 'again'}.`,
    cleared(S, t, x) {
      const D = S.D, was = x.k ? D.mem[t.id] || {} : {}, way = {}, to = new Map(); if (x.k >= t.v.n) return;
      for (const l of x.lines) {
        const w = SIDE[l.dir], C = l.i.map((i) => D.cells[i]); if (!w) continue; const next = (c, k) => S.at({ r: c.r + w[0] * k, c: c.c + w[1] * k }), room = (k) => C.every((c) => next(c, k)), on = l.i.map((i) => was[l.dir + i]).find((k) => k);
        for (const k of on ? [on] : t.v.both ? [1, -1] : [room(1) ? 1 : -1]) if (room(k)) C.forEach((c) => { const q = next(c, k); way[l.dir + q.i] = k; if (free(q) || (t.v.o && q.m === 'O')) to.set(q, c); });
      }
      D.mem[t.id] = way; if (!to.size) return; S.pop(t.id, 'clack'); S.rub([...to.keys()].filter((q) => q.m === 'O'), t.id); to.forEach((c, q) => S.put(q, 'x', t.id, { from: at(c) }));
    } });
  /* S.D.mem.permanentMarker: the squares it has counted, while they are wet. The board draws its prints on them */
  const print = (S, t) => { const was = S.D.mem[t.id] || {}, is = {}; let n = 0; for (const c of S.D.cells) if (S.drenched(c)) { is[c.i] = 1; if (!was[c.i]) n++; } S.D.mem[t.id] = is; if (!n) return; S.run.mem[t.id] = (S.run.mem[t.id] || 0) + n * t.v.ink; S.pop(t.id, '+' + n * t.v.ink); };
  rare({ id: 'permanentMarker', name: 'Permanent Marker', styles: ['soak'], order: 50, values: { ink: up(1, 2, 3, 4) }, text: (v) => `Every square you fully soak: +${v.ink} INK for every X, all day.`, flavor: 'The other one said washable.', tag: (run) => (run.mem.permanentMarker ? '+' + run.mem.permanentMarker : null),
    ink: (S, t) => S.run.mem[t.id] || 0, page: print, turn: print, wrote: print, used: print, cleared: print });
  uncommon({ id: 'sponge', name: 'Sponge', styles: ['soak'], target: 'line', values: { uses: up(1, 1, 1, 1), n: up(1, 2, 3, 99) }, text: (v) => `${R.often(v.uses)}: soak ${v.n > 9 ? 'the whole page' : v.n > 1 ? v.n + ' rows or columns side by side' : 'a whole row or column'}.`, flavor: 'It was rinsed once. Nobody will say when.',
    /* the one you tap is the middle one. The whole page needs no finger on it */
    aim(S, t) { const { rows, cols } = S.D.size, dry = (f) => S.D.cells.some((c) => f(c) && !S.drenched(c)), out = []; if (t.v.n > 9) return dry(() => true) ? [{}] : []; for (let k = 0; k < rows; k++) if (dry((c) => c.r === k)) out.push({ row: k }); for (let k = 0; k < cols; k++) if (dry((c) => c.c === k)) out.push({ col: k }); return out; },
    use(S, t, q) { const { rows, cols } = S.D.size, col = q.row === undefined, n = t.v.n, k = Math.max(0, Math.min((col ? cols : rows) - n, (col ? q.col : q.row) - ((n - 1) >> 1))); S.soak(S.D.cells.filter((c) => { const j = (col ? c.c : c.r) - k; return n > 9 || (j >= 0 && j < n); }), 1, t.id); } });

  /* out: what is in the air, { at: the turn it lands, i: squares }. Where it will land, and when, stands on the page */
  const air = (S, t) => S.D.mem[t.id] || { n: 0, out: [] }, show = (S, t) => { const D = S.D, L = air(S, t).out, rest = D.signs.filter((q) => q.by !== t.id); if (L.length || rest.length < D.signs.length) S.signs(rest.concat(L.map((q) => ({ kind: 'cells', cells: q.i.map((i) => at(D.cells[i])), text: String(q.at - D.turn), tone: 'good', by: t.id })))); };
  uncommon({ id: 'boomerang', name: 'Boomerang', styles: ['soak', 'long'], values: { n: up(1, 2, 99, 99), wait: up(3, 2, 2, 2), o: up(0, 0, 0, 1) }, text: (v) => (v.n < 10 ? `${R.often(v.n)}: ${v.wait} turns after a GO!, its longest line comes back.` : `${v.wait} turns after every GO!, ${v.o ? "all of its lines come back, O's or not" : 'its longest line comes back'}.`), flavor: 'You have thrown it away four times.',
    cleared(S, t, x) { const q = air(S, t); if (x.k || q.n >= t.v.n) return; const i = t.v.o ? x.cells.map((c) => c.i) : x.lines.reduce((a, b) => (b.i.length > a.i.length ? b : a)).i; S.D.mem[t.id] = { n: q.n + 1, out: q.out.concat({ at: S.D.turn + t.v.wait, i }) }; S.pop(t.id); show(S, t); },
    turn(S, t) { const D = S.D, q = air(S, t), due = q.out.filter((a) => a.at <= D.turn); if (!q.out.length) return; D.mem[t.id] = { n: q.n, out: q.out.filter((a) => a.at > D.turn) }; show(S, t); if (!due.length) return; const C = [...new Set(due.flatMap((a) => a.i))].map((i) => D.cells[i]); S.pop(t.id); if (t.v.o) S.rub(C.filter((c) => c.m === 'O'), t.id); C.filter(free).forEach((c) => S.put(c, 'x', t.id)); },
    tag: (run) => { const D = now(run), L = (D && D.mem.boomerang && D.mem.boomerang.out) || []; return L.length ? Math.max(0, Math.min(...L.map((q) => q.at)) - D.turn) : null; } });

  /* ============================================================ QUICK */
  common({ id: 'stopwatch', name: 'Stopwatch', styles: ['quick'], first: 4, values: { n: up(3, 5, 8, 11) }, text: (v) => `GO! without a HOLD: +${v.n} PRESS.`, flavor: 'Coach wants it back.', press: (S, t, x) => (x.held ? 0 : t.v.n) });
  /* the next mark out of your pencil case. In a look nobody shuffles: that would be luck, and there is none in this */
  const next = (S) => { const D = S.D, k = D.bag.shift() || 'x'; while (!S.sim && D.bag.length < 2) D.bag.push(...S.rng.shuffle(S.run.marks.slice())); return k; };
  /* Every time, but only once a turn: with two X's that stay where they are (Bookends, Glue Stick) nobody would ever get a word in */
  uncommon({ id: 'sneakers', name: 'Light-Up Sneakers', styles: ['quick'], values: { n: up(2, 99, 3, 99), x: up(1, 1, 2, 2) }, text: (v) => `${v.n > 9 ? 'Once a turn' : R.often(v.n)}: GO! without a HOLD, and write ${v.x > 1 ? "two more X's" : 'another X'} at once.`, flavor: 'They make you faster. Ask anybody.', tag: (run, v) => (now(run) && v.n < 10 ? Math.max(0, v.n - ((run.duel.mem.sneakers || {}).n || 0)) : null),
    went(S, t, x) { const D = S.D, q = D.mem[t.id] || { n: 0, at: 0 }; if (x.held || x.how !== 'go' || q.n >= t.v.n || (t.v.n > 9 && q.at === D.turn)) return; D.mem[t.id] = { n: q.n + 1, at: D.turn }; const L = []; while (L.length < t.v.x) L.push(next(S)); S.pop(t.id); S.more(L, t.id); } });
  /* All of it stays where it is for one more. It counts all day, so nobody has to begin again in the next fight. A GO! after a HOLD does not count, or one could save up for the one that goes twice */
  uncommon({ id: 'pomPoms', name: 'Pom-Poms', styles: ['quick', 'soak'], values: { n: up(4, 3, 2, 1) }, text: (v) => `Every ${nth(v.n)}GO! without a HOLD goes off again.`, flavor: 'Hip. Hip.', tag: left('pomPoms'),
    going(S, t, x) { if (x.held) return; const n = behind(S, t) + 1; S.run.mem[t.id] = n < t.v.n ? n : 0; S.D.mem[t.id] = n < t.v.n ? 0 : 1; }, stays: (S, t, c, x) => !x.k && !!S.D.mem[t.id], cleared(S, t, x) { if (!x.k && S.D.mem[t.id]) S.pop(t.id, 'again!'); }, went(S, t) { S.D.mem[t.id] = 0; } });
  uncommon({ id: 'jumpRope', name: 'Jump Rope', styles: ['quick'], first: 4, values: { n: up(3, 5, 8, 14) }, text: (v) => `Every GO! has ${v.n} PRESS more than the last, until you HOLD.`, flavor: 'Teddy bear, teddy bear, turn around.', tag: (run, v) => { const D = now(run), n = D && D.mem.jumpRope; return n ? '+' + n * v.n : null; },
    press: (S, t) => t.v.n * (S.D.mem[t.id] || 0), went(S, t) { S.D.mem[t.id] = (S.D.mem[t.id] || 0) + 1; }, held(S, t) { if (S.D.mem[t.id]) S.pop(t.id, 'tripped'); S.D.mem[t.id] = 0; } });
  /* toll: what a HOLD costs, for whoever wants to know before (R.risk). The last heart it leaves you */
  uncommon({ id: 'hotPotato', name: 'Hot Potato', styles: ['quick', 'sore'], values: { x: up(1.75, 2.5, 3.25, 4.25) }, text: (v) => `PRESS ×${v.x}, but every HOLD costs you a heart.`, flavor: 'Not it.', xpress: (S, t) => t.v.x, toll: (S) => (S.run.hearts > 1 ? 1 : 0), held(S, t) { if (S.run.hearts < 2) return; S.pop(t.id, 'ow'); S.hurt(1, t.id); } });

  R.EASY.push('ballpoint', 'warmup');
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

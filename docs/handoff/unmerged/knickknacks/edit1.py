import sys
P='/tmp/claude-0/s/781754106773/scratchpad/wave12/go/src/rules/'
def change(f, pairs):
    s=open(P+f).read(); bad=[]
    for a,b in pairs:
        n=s.count(a)
        if n!=1: bad.append((n,a[:120])); continue
        s=s.replace(a,b)
    if bad:
        for q in bad: print('NOT',f,q)
        if '--force' not in sys.argv: print('nothing written to',f); return
    open(P+f,'w').write(s); print(f,len(pairs)-len(bad),'changed')
change('knacks-soak.js',[
 ("values: { p: up(40, 50, 50, 70), all: up(0, 0, 1, 1) }","values: { p: up(55, 70, 50, 60), all: up(0, 0, 1, 1) }"),
 ("values: { ink: up(15, 35, 75, 160) }, text: (v) => `Every X on a fully soaked square: +${v.ink} INK.`","values: { ink: up(25, 40, 65, 100) }, text: (v) => `Every X on a soaked square: +${v.ink} INK.`"),
 ("ink: (S, t, c) => (S.drenched(c) ? t.v.ink : 0) });","ink: (S, t, c) => (c.soak ? t.v.ink : 0) });"),
 ("name: 'Ballpoint Pen', styles: ['soak'], values: { n: up(6, 4, 2, 1) }","name: 'Ballpoint Pen', styles: ['soak'], values: { n: up(10, 6, 4, 3) }"),
 ("  /* first where your X's stand already, then where most lines run */\n","  /* It runs down, and most of all when it has just been opened. In the bottom row there is nothing below it, and that one is wasted */\n"),
 ("  const beside = (S, x) => { const on = new Set(x.cells.map((c) => c.i)), v = (c) => (c.m === 'X' ? 20 : 0) + S.G.thru[c.i].length; return [...new Set(x.cells.flatMap((c) => S.G.near[c.i]))].map((i) => S.D.cells[i]).filter((c) => !on.has(c.i) && !S.drenched(c)).sort((a, b) => v(b) - v(a) || a.i - b.i); };\n",""),
 ("name: 'Leaky Pen', styles: ['soak'], values: { n: up(1, 2, 4, 0) }, text: (v) => (v.n ? `GO! also fully soaks ${v.n > 1 ? v.n + ' squares' : 'a square'} next to your lines.` : 'GO! fully soaks the whole page.')","name: 'Leaky Pen', styles: ['soak'], values: { n: up(1, 2, 3, 99) }, text: (v) => (v.n > 9 ? 'Every X you write also fully soaks the square below it.' : v.n > 1 ? `The first ${v.n} X's you write in a fight also fully soak the squares below.` : 'The first X you write in a fight also fully soaks the square below it.')"),
 ("    cleared(S, t, x) { const L = t.v.n ? beside(S, x).slice(0, t.v.n) : S.D.cells.filter((c) => !S.drenched(c)); if (!L.length) return; S.pop(t.id, 'drip'); S.soak(L, wet(), t.id); } });","    tag: (run, v) => (now(run) && v.n < 10 ? Math.max(0, v.n - (run.duel.mem.bleeder || 0)) : null),\n    wrote(S, t, c, src) { const n = S.D.mem[t.id] || 0, q = S.at({ r: c.r + 1, c: c.c }); if (src !== 'hand' || n >= t.v.n) return; S.D.mem[t.id] = n + 1; if (!q || S.drenched(q)) return; S.pop(t.id, 'drip', at(q)); S.soak([q], wet(), t.id); } });"),
 ("  /* three in a row somewhere on the page, or two such rows with the same middle */\n","  /* three in a row somewhere on the page, two such rows with the same middle, a whole row and a whole column, everything */\n"),
 ("values: { n: up(3, 5, 3, 5), deep: up(1, 1, 2, 2) }, text: (v) => `Every fight begins with ${v.n} ${v.deep > 1 ? 'fully soaked' : 'damp'} squares${v.n < 4 ? ' in a row' : ', two rows that cross'}.`","values: { n: up(3, 5, 9, 99) }, text: (v) => (v.n > 9 ? 'Every fight begins on a page that is damp all over.' : v.n > 5 ? 'Every fight begins with a whole row and a whole column damp.' : `Every fight begins with ${v.n} damp squares${v.n < 4 ? ' in a row' : ', two rows that cross'}.`)"),
 ("      if (S.D.page > 1) return; const G = S.G; let L = S.rng.pick(G.threes); if (t.v.n > 3) { const mid = S.rng.pick(S.D.cells.filter((c) => G.middle[c.i])).i, two = S.rng.shuffle(G.threes.filter((l) => l[1] === mid)); L = [...new Set(two[0].concat(two[1]))]; }\n      S.pop(t.id); S.soak(L.map((i) => S.D.cells[i]), t.v.deep, t.id);","      if (S.D.page > 1) return; const G = S.G, C = S.D.cells; let L = S.rng.pick(G.threes); if (t.v.n > 3) { const m = S.rng.pick(C.filter((c) => G.middle[c.i])), two = S.rng.shuffle(G.threes.filter((l) => l[1] === m.i)); L = t.v.n < 9 ? [...new Set(two[0].concat(two[1]))] : C.filter((c) => t.v.n > 9 || c.r === m.r || c.c === m.c).map((c) => c.i); }\n      S.pop(t.id); S.soak(L.map((i) => C[i]), 1, t.id);"),
 ("values: { n: up(1, 1, 2, 2), o: up(0, 1, 1, 1), both: up(0, 0, 0, 1) }","values: { n: up(1, 1, 2, 1), o: up(0, 1, 1, 1), both: up(0, 0, 0, 1) }"),
 ("    text: (v) => `GO!: your lines fall over${v.n > 1 ? ' and over' : ' onto the next row'}${v.both ? ', to both sides' : v.o ? \", O's or not\" : ''}, and go off ${v.n > 1 ? 'every time' : 'again'}.`,","    text: (v) => `GO!: your lines fall over${v.both ? ' to both sides' : v.n > 1 ? ' and over' : ' onto the next row'}${v.o ? \", O's or not\" : ''}, and go off ${v.n > 1 ? 'every time' : 'again'}.`,"),
 ("name: 'Permanent Marker', styles: ['soak'], order: 50, values: { ink: up(1, 2, 3, 5) }","name: 'Permanent Marker', styles: ['soak'], order: 50, values: { ink: up(1, 2, 3, 4) }"),
 ("target: 'line', values: { uses: up(1, 1, 2, 4), deep: up(1, 2, 2, 2) }, text: (v) => `${R.often(v.uses)}: ${v.deep > 1 ? 'fully ' : ''}soak a whole row or column.`","target: 'line', values: { uses: up(1, 1, 1, 1), n: up(1, 2, 3, 99) }, text: (v) => `${R.often(v.uses)}: soak ${v.n > 9 ? 'the whole page' : v.n > 1 ? v.n + ' rows or columns side by side' : 'a whole row or column'}.`"),
 ("    aim(S) { const { rows, cols } = S.D.size, dry = (f) => S.D.cells.some((c) => f(c) && !S.drenched(c)), out = []; for","    /* the one you tap is the middle one. The whole page needs no finger on it */\n    aim(S, t) { const { rows, cols } = S.D.size, dry = (f) => S.D.cells.some((c) => f(c) && !S.drenched(c)), out = []; if (t.v.n > 9) return dry(() => true) ? [{}] : []; for"),
 ("    use(S, t, q) { S.soak(S.D.cells.filter((c) => (q.row === undefined ? c.c === q.col : c.r === q.row)), t.v.deep, t.id); } });","    use(S, t, q) { const { rows, cols } = S.D.size, col = q.row === undefined, n = t.v.n, k = Math.max(0, Math.min((col ? cols : rows) - n, (col ? q.col : q.row) - ((n - 1) >> 1))); S.soak(S.D.cells.filter((c) => { const j = (col ? c.c : c.r) - k; return n > 9 || (j >= 0 && j < n); }), 1, t.id); } });"),
 ("values: { n: up(1, 2, 3, 99), o: up(0, 0, 0, 1) }, text: (v) => (v.o ? \"Two turns after every GO!, its longest line comes back, O's or not.\" : `${R.often(v.n)}: two turns after a GO!, its longest line comes back.`)","values: { n: up(1, 2, 99, 99), wait: up(3, 2, 2, 2), o: up(0, 0, 0, 1) }, text: (v) => (v.n < 10 ? `${R.often(v.n)}: ${v.wait} turns after a GO!, its longest line comes back.` : `${v.wait} turns after every GO!, ${v.o ? \"all of its X's come back, O's or not\" : 'its longest line comes back'}.`)"),
 ("if (x.k || q.n >= t.v.n) return; const l = x.lines.reduce((a, b) => (b.i.length > a.i.length ? b : a)); S.D.mem[t.id] = { n: q.n + 1, out: q.out.concat({ at: S.D.turn + 2, i: l.i }) };","if (x.k || q.n >= t.v.n) return; const i = t.v.o ? x.cells.map((c) => c.i) : x.lines.reduce((a, b) => (b.i.length > a.i.length ? b : a)).i; S.D.mem[t.id] = { n: q.n + 1, out: q.out.concat({ at: S.D.turn + t.v.wait, i }) };"),
 ("common({ id: 'stopwatch', name: 'Stopwatch', styles: ['quick'], values: { n: up(1, 2, 3, 5) }","common({ id: 'stopwatch', name: 'Stopwatch', styles: ['quick'], first: 4, values: { n: up(3, 5, 8, 11) }"),
 ("  /* From A on every time, but only once a turn:","  /* Every time, but only once a turn:"),
 ("values: { n: up(2, 4, 99, 99), x: up(1, 1, 1, 2) }","values: { n: up(2, 99, 3, 99), x: up(1, 1, 2, 2) }"),
 ("  /* All of it stays where it is for one more. It counts all day, so nobody has to begin again in the next fight */","  /* All of it stays where it is for one more. It counts all day, so nobody has to begin again in the next fight. A GO! after a HOLD does not count, or one could save up for the one that goes twice */"),
 ("values: { n: up(5, 3, 2, 1) }, text: (v) => `Every ${nth(v.n)}GO! goes off again.`","values: { n: up(4, 3, 2, 1) }, text: (v) => `Every ${nth(v.n)}GO! without a HOLD goes off again.`"),
 ("    going(S, t) { const n = behind(S, t) + 1;","    going(S, t, x) { if (x.held) return; const n = behind(S, t) + 1;"),
 ("uncommon({ id: 'jumpRope', name: 'Jump Rope', styles: ['quick'], values: { n: up(1, 2, 3, 5) }","uncommon({ id: 'jumpRope', name: 'Jump Rope', styles: ['quick'], first: 4, values: { n: up(4, 8, 14, 24) }"),
 ("  rare({ id: 'hotPotato', name: 'Hot Potato', styles: ['quick', 'sore'], values: { x: up(1.75, 2, 2.5, 3.5) }","  uncommon({ id: 'hotPotato', name: 'Hot Potato', styles: ['quick', 'sore'], values: { x: up(1.75, 2.5, 3.25, 4.25) }"),
 ("  R.EASY.push('ballpoint', 'warmup', 'stopwatch');","  R.EASY.push('ballpoint', 'warmup');"),
])
change('knacks-them.js',[
 ("target: 'o', values: { uses: up(1, 2, 3, 4), wide: up(0, 0, 0, 1) }","target: 'o', values: { uses: up(1, 2, 3, 3), wide: up(0, 0, 0, 1) }"),
 ("ink: up(25, 35, 50, 75), far: up(0, 0, 0, 1)","ink: up(25, 35, 50, 60), far: up(0, 0, 0, 1)"),
 ("order: -2, values: { n: up(1, 2, 3, 5) }, text: (v) => `Every O that leaves the page","order: -2, values: { n: up(1, 2, 3, 4) }, text: (v) => `Every O that leaves the page"),
 ("  rare({ id: 'trickPencil'","  uncommon({ id: 'trickPencil'"),
 ("target: 'o>cell', values: { uses: up(2, 3, 3, 5), far: up(0, 0, 1, 1) }","target: 'o>cell', values: { uses: up(2, 3, 2, 3), far: up(0, 0, 1, 1) }"),
 ("if (t.v.wet) S.soak(L, R.TUNING.soakMax, t.id);","if (t.v.wet) S.soak(L, 1, t.id);"),
 ("values: { p: up(15, 20, 30, 40) }","values: { p: up(15, 22, 30, 40) }"),
 ("values: { n: up(8, 9, 10, 12), x: up(2, 2.5, 3, 4) }","values: { n: up(8, 9, 10, 12), x: up(2.5, 3, 4, 5) }"),
 ("name: 'Tooth Fairy', styles: ['sweet', 'sore'], values: { n: up(2, 3, 5, 8) }","name: 'Tooth Fairy', styles: ['sweet', 'sore'], values: { n: up(2, 3, 4, 6) }"),
 ("rare({ id: 'piggyBank', name: 'Piggy Bank', styles: ['sweet'], values: { per: up(8, 7, 5, 3) }","rare({ id: 'piggyBank', name: 'Piggy Bank', styles: ['sweet'], first: 4, values: { per: up(4, 3, 2, 1) }"),
 ("  uncommon({ id: 'vendingKey'","  rare({ id: 'vendingKey'"),
 ("name: 'Pencil Sharpener', styles: [], values: { n: up(6, 12, 20, 35) }","name: 'Pencil Sharpener', styles: [], values: { n: up(6, 12, 20, 30) }"),
 ("name: 'Apple for the Teacher', styles: [], values: { n: up(2, 3, 4, 6) }","name: 'Apple for the Teacher', styles: [], values: { n: up(2, 3, 4, 5) }"),
])

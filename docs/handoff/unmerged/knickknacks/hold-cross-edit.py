import re
G='/tmp/claude-0/s/781754106773/scratchpad/wave12/go/'
def edit(f, fn):
    p=G+f
    for k in range(5):
        s=open(p,encoding='utf8').read(); t=fn(s)
        if t is None: print('NOT APPLIED', f); return
        if open(p,encoding='utf8').read()==s: open(p,'w',encoding='utf8').write(t); print('ok', f, len(s), len(t)); return
def one(t,a,b):
    n=t.count(a)
    if n!=1: print('found %d times:'%n, a[:120]); raise SystemExit(1)
    return t.replace(a,b)
def hold(t):
    a=t.index("  /* the squares where one more X would do the most for your GO!"); b=t.index("  /* the O that has just made it three comes off again."); old=t[a:b]
    fl=re.search(r"flavor: ('(?:[^'\\]|\\.)*'|\"[^\"]*\"), plain: ('(?:[^'\\]|\\.)*'|\"[^\"]*\")", old[old.index("id: 'laminator'"):])
    new="""  /* the square they want most: the red one they are going to take, or else the one they like best (theirs and wish in fight.js). A second laminator (the copier) takes the next best one */
  function wanted(S) {
    const D = S.D, done = D.signs.filter((q) => q.icon === 'laminator').flatMap((q) => q.cells.map((c) => S.at(c))), red = D.plan.map((i) => D.cells[i]).filter((c) => free(c) && !done.includes(c) && S.wins(c));
    const L = red.length ? red : S.open('O').filter((c) => !done.includes(c) && !S.wins(c)), v = (c) => (red.length ? S.G.thru[c.i].length : S.likes(c)); return L.length ? L.reduce((a, b) => (v(b) > v(a) ? b : a)) : null;
  }
  /* They write there anyway, and that is the joke. It has only been used when an O has slid off. With a hall pass it is not their turn: nothing to laminate. It lies on the page as a sign (docs/CONTRACTS.md, Signs) until your turn comes */
  common({ id: 'laminator', name: 'Laminator', styles: ['hold'], values: { n: up(2, 3, 4, 6) }, text: (v) => `${R.often(v.n)}: HOLD laminates the square they want most. The O slides off.`, flavor: FLAVOR, plain: PLAIN, tag: left('laminator'),
    held(S, t) { const D = S.D; if (D.left > 0 || !D.takes || D.away === D.turn || has(S, t, 'n') >= t.v.n) return; const c = wanted(S); if (!c) return; put(S, t, 'on', [c.i]); S.signs(D.signs.concat({ kind: 'cells', cells: [at(c)], tone: 'good', icon: 'laminator', by: t.id })); S.pop(t.id); },
    his(S, t, c) { const on = has(S, t, 'on'); if (c.m !== 'O' || !on || on[0] !== c.i) return; if (on.length < 2) { one(S, t); put(S, t, 'on', [c.i, 1]); } S.pop(t.id, 'squeak', at(c)); S.rub([c], t.id); }, turn(S, t) { if (!has(S, t, 'on')) return; put(S, t, 'on', 0); const rest = S.D.signs.filter((q) => q.by !== t.id); if (rest.length < S.D.signs.length) S.signs(rest); } });
""".replace('FLAVOR',fl.group(1)).replace('PLAIN',fl.group(2))
    t=t[:a]+new+t[b:]
    # bookends
    a=t.index("  /* Whoever stands at the end of one line and in the middle of another"); b=t.index("  /* a seven that counts as an eight"); old=t[a:b]
    fl=re.search(r"flavor: ('(?:[^'\\]|\\.)*'|\"[^\"]*\")", old)
    new="""  /* Whoever stands at the end of one line and in the middle of another goes with the other one: so every line loses somebody, and nothing goes off for ever. If nobody else would leave (glue in the middle, or nothing at all under a Bridge X), it goes off once more, and then the ends leave as well.
     One end: the one through which more lines run. With both of them somebody quick lights the same line with every X he writes, and every X that stays gets its INK only once, or that would never stop growing */
  const inside = (S, l) => l.i.slice(1, -1).map((i) => S.D.cells[i]), props = (c, x) => { const L = x.lines.filter((l) => l.i.includes(c.i)); return L.length && L.every((l) => WAY[l.dir] && (l.i[0] === c.i || l.i[l.i.length - 1] === c.i)) ? L : null; };
  const better = (S, l) => { const a = l.i[0], b = l.i[l.i.length - 1], n = (i) => S.G.thru[i].length; return n(b) > n(a) ? b : a; }, stands = (S, t, c, x) => { const L = props(c, x); return L && (t.v.both || L.some((l) => better(S, l) === c.i)) ? L : null; };
  rare({ id: 'bookends', name: 'Bookends', styles: ['long', 'soak'], first: 4, values: { both: up(0, 0, 1, 1), ink: up(0, 25, 0, 20) }, text: (v) => `${v.both ? "The X's at both ends of a line stay" : 'The X at one end of a line stays'} on the page${v.ink ? `, with ${v.ink} more INK` : ''}.`, flavor: FLAVOR, plain: 'What stays is the beginning of your next line.',
    stays(S, t, c, x) { const L = stands(S, t, c, x); return !!L && (!x.k || !L.some((l) => inside(S, l).every((q) => !q.m || (q.m === 'X' && q.k && R.MARKS[q.k].stays) || S.fire('stays', q, x)))); },
    cleared(S, t, x) { const L = x.cells.filter((c) => c.m === 'X' && !x.went.some((q) => q.c === c) && stands(S, t, c, x)), had = has(S, t, 'had') || [], fresh = t.v.ink ? L.filter((c) => !had.includes(c.id)) : []; if (L.length) S.pop(t.id); if (!fresh.length) return; put(S, t, 'had', had.concat(fresh.map((c) => c.id))); fresh.forEach((c) => { c.up += t.v.ink; S.spark(c, '+' + t.v.ink); }); } });
""".replace('FLAVOR',fl.group(1))
    t=t[:a]+new+t[b:]
    return t
edit('src/rules/knacks-hold.js', hold)
def cross(t):
    t=one(t,"values: { n: up(12, 10, 8, 10), size:","values: { n: up(12, 9, 6, 10), size:")
    t=one(t,"order: 20, values: { n: up(1, 2, 3, 5) }","order: 20, values: { n: up(1, 2, 3, 4) }")
    t=one(t,"values: { ink: up(15, 25, 40, 70), n: up(1, 1, 2, 2) }","values: { ink: up(35, 35, 60, 60), n: up(1, 2, 2, 3) }")
    # inkblot
    t=one(t,"  const prints = (S, t) => S.D.cells.filter(isX).map((c) => [across(S, c), c.k]).filter(([q]) => free(q) || (t.v.over && q.m === 'O'));\n","""  /* folded twice: every X is there once more on the right, below, and below on the right */
  const quarters = (S, c) => { const { rows, cols } = S.D.size, r = rows - 1 - c.r, k = cols - 1 - c.c; return [S.at({ r: c.r, c: k }), S.at({ r, c: c.c }), S.at({ r, c: k })]; };
  const prints = (S, t) => { const out = new Map(); for (const c of S.D.cells.filter(isX)) for (const q of quarters(S, c)) if (!out.has(q) && (free(q) || (t.v.over && q.m === 'O'))) out.set(q, c.k); return [...out]; };
""")
    t=one(t,"values: { uses: up(1, 1, 2, 2), wet: up(0, 1, 1, 1), over: up(0, 0, 0, 1) }, text: (v) => `${R.often(v.uses)}: fold the page. Every X prints onto the other half${v.over ? \", over O's too\" : v.wet ? ' and soaks in' : ''}.`","values: { uses: up(1, 1, 1, 2), over: up(0, 1, 1, 1), wet: up(0, 0, 1, 1) }, text: (v) => `${R.often(v.uses)}: fold the page twice. Every X is there four times${v.wet ? ', soaked' : ''}${v.over ? \", over O's too\" : ''}.`")
    # glue
    t=one(t,"values: { n: up(1, 2, 3, 4) }, text: (v) => `The first ${v.n === 1 ? 'X you write in a fight is glued: it stays' : v.n + \" X's you write in a fight are glued: they stay\"}, GO! after GO!`","values: { n: up(1, 1, 1, 2), ink: up(0, 10, 25, 0) }, text: (v) => `The first ${v.n === 1 ? 'X you write in a fight is glued: it stays' : v.n + \" X's you write in a fight are glued: they stay\"}, GO! after GO!${v.ink ? `, with ${v.ink} more INK.` : ''}`")
    t=one(t,"S.D.mem[t.id] = L.concat(c.id); S.pop(t.id, 'stuck', at(c)); },","S.D.mem[t.id] = L.concat(c.id); c.up += t.v.ink; S.pop(t.id, 'stuck', at(c)); },")
    # magnet
    a=t.index("  /* they change places, but never so that the O makes three of theirs */"); b=t.index("  /* ============================================================ what is a line."); old=t[a:b]; fl=re.search(r"flavor: ('(?:[^'\\]|\\.)*'|\"[^\"]*\")", old)
    t=t[:a]+"""  /* You say where they write. While it sticks they do not look at any other square (shuns), and what they had pencilled in red is forgotten. Not on a square that would give them three: that would be no trick, that would be an accident */
  const stuck = (S, t) => S.D.cells[(S.D.mem[t.id] || 0) - 1] || null, off = (S, t) => { S.D.mem[t.id] = 0; const L = S.D.signs.filter((q) => q.by !== t.id); if (L.length < S.D.signs.length) S.signs(L); };
  common({ id: 'magnet', name: 'Magnet', styles: ['thief', 'hold'], target: 'cell', values: { uses: up(2, 3, 4, 6) }, text: (v) => `${R.often(v.uses)}: stick it on a free square. Their next O has to go there.`, flavor: FLAVOR,
    aim: (S) => S.open('X').filter((c) => !S.wins(c)).map(at),
    use(S, t, q) { const D = S.D, c = S.at(q); D.mem[t.id] = c.i + 1; S.signs(D.signs.filter((s) => s.by !== t.id).concat({ kind: 'cells', cells: [at(c)], text: 'o', tone: 'good', by: t.id })); if (D.plan.length) { D.plan = []; S.emit({ t: 'plan', plan: [], src: t.id }); } },
    shuns(S, t, c) { const q = stuck(S, t); return !!q && q !== c && free(q) && !S.wins(q); },
    his(S, t, c) { if (stuck(S, t) !== c) return; S.pop(t.id, 'clack', at(c)); off(S, t); }, wrote(S, t, c) { if (stuck(S, t) === c) off(S, t); }, page(S, t) { S.D.mem[t.id] = 0; } });

""".replace('FLAVOR',fl.group(1))+t[b:]
    t=one(t,"values: { ink: up(20, 40, 75, 120) }, text: (v) => `X's in the corners","values: { ink: up(10, 20, 35, 60) }, text: (v) => `X's in the corners")
    t=one(t,"uncommon({ id: 'fourSquare'","rare({ id: 'fourSquare'")
    t=one(t,"values: { n: up(7, 6, 5, 4) }, text: (v) => `${v.n} or more X's that touch are a line that long, whatever the shape.`","values: { n: up(6, 5, 4, 3), ink: up(0, 0, 0, 10) }, text: (v) => `${v.n} or more X's that touch are a line that long, whatever the shape${v.ink ? `: +${v.ink} INK each` : ''}.`")
    t=one(t,"o.dots = o.dots ? Math.max(3, Math.min(o.dots, t.v.n) - 1) : t.v.n; } });","o.dots = o.dots ? Math.max(3, Math.min(o.dots, t.v.n) - 1) : t.v.n; }, ink: (S, t, c, q) => (t.v.ink && q.x.lines.some((l) => l.dir === 'dots' && l.i.includes(c.i)) ? t.v.ink : 0) });")
    t=one(t,"values: { n: up(3, 5, 8, 12) }, text: (v) => `Two lines or more in one GO!","values: { n: up(2, 4, 8, 16) }, text: (v) => `Two lines or more in one GO!")
    t=one(t,"values: { ink: up(30, 55, 95, 160) }, text: (v) => `An X in two lines","values: { ink: up(25, 40, 60, 110) }, text: (v) => `An X in two lines")
    # bullseye
    t=one(t,"common({ id: 'bullseye'","uncommon({ id: 'bullseye'")
    t=one(t,"values: { ink: up(60, 100, 160, 250) }, text: (v) => `An X with X's on all four sides: +${v.ink} INK.`","values: { ink: up(10, 30, 70, 140) }, text: (v) => `An X with X's on three sides gets one on the fourth too, and +${v.ink} INK.`")
    t=one(t,"    ink: (S, t, c) => { const by = S.G.side[c.i]; return by.length > 3 &&","""    wrote(S, t, c) { for (const q of [c, ...S.G.side[c.i].map((i) => S.D.cells[i])]) { const by = S.G.side[q.i], rest = by.filter((i) => !S.mine(S.D.cells[i])), last = S.D.cells[rest[0]]; if (by.length > 3 && rest.length === 1 && free(last) && S.mine(q)) { S.pop(t.id, undefined, at(q)); S.put(last, 'x', t.id); } } },
    ink: (S, t, c) => { const by = S.G.side[c.i]; return by.length > 3 &&""")
    t=one(t,"rare({ id: 'extraCredit'","uncommon({ id: 'extraCredit'")
    return t
edit('src/rules/knacks-cross.js', cross)
def words(t):
    t=one(t,"inkblot: 'Build on one side. Then you have it on both.'","inkblot: 'Build in one corner. Then you have it in all four.'")
    t=one(t,"magnet: 'An O in the middle of your row? Not any more.'","magnet: 'A red pencil is open? Not any more.'")
    return t
edit('src/rules/words.js', words)

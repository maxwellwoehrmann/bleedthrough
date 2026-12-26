/* The page (src/rules/page.js): how squares lie next to each other, and what is a line.   bun tests/page.js */
const { R, U, test, eq, ok, done, page } = require('./lab.js');
/* the lines on a picture, X is a mark, . is free, # is something else: "h3 0.1.2" is a row of three on the squares 0, 1 and 2 */
const lines = (picture, o) => { const L = picture.trim().split(/\s+/), s = L.join(''); return R.lines(R.geo(L.length, L[0].length), (i) => s[i] === 'X', (i) => s[i] === '.', o); }, name = (l) => `${l.dir}${l.len} ${l.i.join('.')}`, says = (picture, o) => lines(picture, o).map(name).sort().join(' · ');
const SIZES = [3, 4, 5, 6, 7];

/* ------------------------------------------------------------ squares */
test('every row, column and slanted line of at least three squares, once', () => SIZES.forEach((n) => { const G = R.geo(n, n), of = (d) => G.rays.filter((q) => q.dir === d).length; eq([of('h'), of('v'), of('d'), of('a')], [n, n, 2 * n - 5, 2 * n - 5], n + '×' + n); eq(G.threes.length, 4 * (n - 1) * (n - 2), 'threes'); eq(new Set(G.threes.map(String)).size, G.threes.length, 'none twice'); }));
test('the squares of a ray lie next to each other, in its direction', () => { const G = R.geo(5, 5), step = { h: 1, v: 5, d: 6, a: 4 }; G.rays.forEach((q) => q.i.forEach((i, k) => ok(!k || i - q.i[k - 1] === step[q.dir], q.dir + q.i))); eq(G.rays.filter((q) => q.dir === 'a').map((q) => q.i.join('.')).sort().join(' '), '14.18.22 2.6.10 3.7.11.15 4.8.12.16.20 9.13.17.21'); });
test('neighbours: three in the corner, five at the edge, eight inside, and only straight ones for `side`', () => { const G = R.geo(4, 4); eq([0, 1, 5].map((i) => G.near[i].length), [3, 5, 8]); eq([0, 1, 5].map((i) => G.side[i].length), [2, 3, 4]); eq(G.near[0], [1, 4, 5]); eq(G.side[5], [1, 4, 6, 9]); });
test('corner, edge, middle', () => { const G = R.geo(4, 4), of = (k) => G[k].map((x, i) => (x ? i : '')).filter(String).join(' '); eq(of('corner'), '0 3 12 15'); eq(of('edge'), '0 1 2 3 4 7 8 11 12 13 14 15'); eq(of('middle'), '5 6 9 10'); });
test('by square: the threes that run through it', () => { const G = R.geo(3, 3); eq([4, 0, 1].map((i) => G.thru[i].length), [4, 3, 2], 'middle, corner, edge'); SIZES.forEach((n) => { const Q = R.geo(n, n); eq(Q.thru.reduce((a, l) => a + l.length, 0), Q.threes.length * 3); Q.thru.forEach((l, i) => ok(l.every((t) => t.includes(i)))); }); });
test('worked out once', () => { ok(R.geo(6, 6) === R.geo(6, 6)); ok(R.geo(6, 6) !== R.geo(7, 7)); });

/* ------------------------------------------------------------ lines */
test('three in a row: across, down, falling and rising', () => { eq(says('... XXX ...'), 'h3 3.4.5'); eq(says('.X. .X. .X.'), 'v3 1.4.7'); eq(says('X.. .X. ..X'), 'd3 0.4.8'); eq(says('..X .X. X..'), 'a3 2.4.6'); });
test('two are nothing, and three with a hole are nothing', () => { eq(says('XX. ... ..X'), ''); eq(says('XX.X .... .... ....'), ''); eq(says('X#X ... ...'), ''); });
test('a run counts once, however long it is', () => { eq(says('XXXX .... .... ....'), 'h4 0.1.2.3'); eq(says('.XXXXX. ....... ....... ....... ....... ....... .......'), 'h5 1.2.3.4.5'); eq(says('XXXXXXX ....... ....... ....... ....... ....... .......'), 'h7 0.1.2.3.4.5.6'); });
test('two runs in one row are two lines', () => eq(says('XXX#XXX ....... ....... ....... ....... ....... .......'), 'h3 0.1.2 · h3 4.5.6'));
test('lines that cross are two lines', () => eq(says('X.X .X. X.X'), 'a3 2.4.6 · d3 0.4.8'));
test('everything full: every ray is a line', () => SIZES.forEach((n) => eq(lines(Array(n).fill('X'.repeat(n)).join(' ')).length, 6 * n - 10, n + '×' + n)));
test('the same found by walking: 3000 pages thrown with dice', () => {
  const rnd = U.rng(5); for (let k = 0; k < 3000; k++) {
    const n = SIZES[k % 5], p = 0.3 + rnd() * 0.5, on = Array.from({ length: n * n }, () => rnd() < p), is = (r, c) => r >= 0 && c >= 0 && r < n && c < n && on[r * n + c], out = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [d, a, b] of [['h', 0, 1], ['v', 1, 0], ['d', 1, 1], ['a', 1, -1]]) { if (!is(r, c) || is(r - a, c - b)) continue; const L = []; for (let y = r, x = c; is(y, x); y += a, x += b) L.push(y * n + x); if (L.length > 2) out.push(`${d}${L.length} ${L.join('.')}`); }
    eq(R.lines(R.geo(n, n), (i) => on[i], (i) => !on[i]).map(name).sort().join(), out.sort().join(), on.map(Number).join(''));
  }
});
test('the key says which squares, in whatever order: the same line has the same key in the next turn', () => { const a = lines('XXX XXX ...'), b = lines('XXX ... ...'); ok(a.some((l) => l.key === b[0].key)); eq(new Set(a.map((l) => l.key)).size, a.length); });

/* ------------------------------------------------------------ rules that bend */
test('skip: so many free squares may lie in it, and it says how often', () => { const [l] = lines('X.X.X ..... ..... ..... .....', { skip: 1 }); eq([name(l), l.gaps], ['h3 0.2.4', 2]); eq(says('XX..X ..... ..... ..... .....', { skip: 1 }), ''); eq(says('XX..X ..... ..... ..... .....', { skip: 2 }), 'h3 0.1.4'); eq(says('XX#X. ..... ..... ..... .....', { skip: 1 }), '', 'something lies there'); eq(says('XX#X. ..... ..... ..... .....', { skip: 1, over: true }), 'h3 0.1.3'); });
test('skip: what is free at the end does not belong to it', () => { const [l] = lines('.XXX. ..... ..... ..... .....', { skip: 1 }); eq([name(l), l.gaps], ['h3 1.2.3', 0]); });
test('wrap: out one side and in at the other', () => { eq(says('X..XX ..... ..... ..... .....', { wrap: true }), 'h3 3.4.0'); eq(says('X... .... X... X...', { wrap: true }), 'v3 8.12.0'); eq(says('X..XX ..... ..... ..... .....'), ''); });
test('wrap: a full row is one line and does not go round for ever', () => eq(says('.... XXXX .... ....', { wrap: true }), 'h4 4.5.6.7'));
test('wrap: slanted lines go round as well', () => { eq(says('.X.. ..X. ...X X...', { wrap: true }), 'd4 1.6.11.12'); eq(says('..X. .X.. X... ...X', { wrap: true }), 'a4 2.5.8.15'); });
/* a loop has no beginning: whoever starts to read it behind a square that is only skipped cuts the line in two there */
test('wrap and skip: a square that is only skipped is not the end of a line', () => {
  const on = (n, xs, os = []) => Array.from({ length: n * n }, (_, i) => (xs.includes(i) ? 'X' : os.includes(i) ? '#' : '.')).join('').replace(new RegExp(`.{${n}}`, 'g'), '$& '), one = (picture, o) => { const L = lines(picture, Object.assign({ wrap: true }, o)); eq(L.length, 1, picture); return name(L[0]) + ' / ' + L[0].gaps; }, stone = { skip: 1, over: true }, far = { skip: 2, over: true }, fine = { skip: 1 };
  eq(one(on(6, [0, 1, 3], [2]), stone), 'h3 0.1.3 / 1', 'X X O X . .'); eq(one(on(6, [0, 2, 3], [1]), stone), 'h3 0.2.3 / 1'); eq(one(on(7, [0, 1, 3], [2]), far), 'h3 0.1.3 / 1'); eq(one(on(5, [0, 1, 3], [4]), fine), 'h3 0.1.3 / 1', 'X X . X O'); eq(one(on(5, [0, 2, 3], [4]), fine), 'h3 0.2.3 / 1');
  eq(one(on(6, [0, 6, 18], [12]), stone), 'v3 0.6.18 / 1', 'down'); eq(one(on(6, [0, 7, 21], [14]), stone), 'd3 0.7.21 / 1', 'falling'); eq(one(on(6, [5, 10, 20], [15]), stone), 'a3 5.10.20 / 1', 'rising');
  eq(one(on(6, [4, 5, 1], [0]), stone), 'h3 4.5.1 / 1', 'the hole is where it comes in again'); eq(one(on(6, [29, 30, 8], [1]), stone), 'd3 29.30.8 / 1'); eq(one(on(6, [24, 35, 9], [4]), stone), 'a3 24.35.9 / 1');
  eq(says(on(6, [0, 1, 3], [2]), Object.assign({ wrap: true }, fine)), '', 'something lies there'); eq(says(on(7, [0, 1, 4], [2, 3]), Object.assign({ wrap: true }, stone)), '', 'two side by side are too many');
});
test('wrap and skip: all the way round is one line, and never longer than the page', () => { for (const [row, len] of [['X.X.X', 3], ['XX.X.', 3], ['XX.XX', 4], ['XXXX.', 4], ['XXXXX', 5]]) { const L = lines(row + ' .....'.repeat(4), { skip: 1, wrap: true }); eq([L.length, L[0].i.length, new Set(L[0].i).size], [1, len, len], row); } });
/* from every X to the next one, round the edge if need be: what hangs together is one line. And whatever is a line without going round is still in one of them */
test('wrap and skip, the same found by walking: 5000 pages thrown with dice', () => {
  const rnd = U.rng(11); for (let k = 0; k < 5000; k++) {
    const n = SIZES[k % 5], p = 0.2 + rnd() * 0.6, s = Array.from({ length: n * n }, () => (rnd() < p ? 'X' : rnd() < 0.5 ? '.' : '#')), o = { skip: rnd.int(3), over: rnd() < 0.5 }, why = JSON.stringify(o) + ' ' + s.join(''), is = (i) => s[i] === 'X', find = (q) => R.lines(R.geo(n, n), is, (i) => s[i] === '.', q), sorted = (L) => L.slice().sort((a, b) => a - b).join('.'), out = [];
    for (const [d, a, b] of [['h', 0, 1], ['v', 1, 0], ['d', 1, 1], ['a', 1, -1]]) {
      const step = (i, j) => ((((i / n | 0) + a * j) % n) * n) + ((i % n + b * j + n * j) % n), next = (i) => { for (let j = 1; j <= o.skip + 1; j++) { const q = step(i, j); if (is(q)) return [q, j > 1]; if (!o.over && s[q] !== '.') return null; } return null; }, met = new Set(), to = s.map((_, i) => (is(i) ? next(i) : null)), first = s.map((_, i) => i).filter((i) => is(i) && !to.some((q) => q && q[0] === i));
      for (const i of first.concat(s.map((_, j) => j).filter(is))) { if (met.has(i)) continue; const L = []; let q = i, gaps = 0; while (!met.has(q)) { met.add(q); L.push(q); if (!to[q]) break; if (to[q][1]) gaps++; q = to[q][0]; } if (L.length > 2) out.push(`${d}${L.length} ${sorted(L)}` + (first.includes(i) ? ' / ' + gaps : '')); }
    }
    const round = find(Object.assign({ wrap: true }, o)), open = new Set(out.filter((q) => q.includes('/')).map((q) => q.split(' / ')[0])), said = round.map((l) => { const q = `${l.dir}${l.len} ${sorted(l.i)}`; return open.has(q) ? q + ' / ' + l.gaps : q; });
    eq(said.sort().join(' · '), out.sort().join(' · '), why); for (const l of find(o)) eq(round.filter((q) => q.dir === l.dir && l.i.every((i) => q.i.includes(i))).length, 1, why + ' ' + name(l));
  }
});
test('Pangaea and a Skipping Stone: the edge takes nothing away', () => {
  const lit = (have) => { const run = page('XXOX.. ...... ...... ...... ...... ......', { have }); return [run.duel.lit.join(), R.worth(run).damage]; }, [both, much] = lit({ pangaea: 0, skippingStone: 0 }), [stone, less] = lit({ skippingStone: 0 }); eq(both, 'h0.1.3'); eq(both, stone); ok(much >= less && less > 0, much + ' and ' + less);
  const run = page('XX.XO ..... ..... ..... .....', { foe: 'kyle', have: { pangaea: 0 } }), D = run.duel, S = R.step(run); D.tw.list = ['gaps', 'double', 'longer']; D.tw.at = 0; R.SUBJECTS.kyle.twist.write(S, D.tw, 1); eq(S.rows('X').map(name), ['h3 0.1.3'], 'GAPS ARE FINE');
});
test('a square, a hook, the corners', () => { eq(says('XX. XX. ...', { square: 4 }), 'square4 0.1.4.3'); eq(says('XX. X.. ...', { hook: true }), 'hook3 3.0.1'); eq(says('X..X .... .... X..X', { corners: 4 }), 'corners4 0.3.15.12'); eq(says('X..X .... .... X...', { corners: 4 }), ''); });
test('dots: so many that touch, whatever the shape, but not what is a line already', () => { eq(says('XX.. ..X. ..X. ....', { dots: 4 }), 'dots4 0.1.6.10'); eq(says('XX.. ..X. .... ..X.', { dots: 4 }), ''); eq(says('XXX ... ...', { dots: 3 }), 'h3 0.1.2'); });
test('longer: it counts as more than it is, and min: from two on', () => { const [l] = lines('XXX ... ...', { longer: 2 }); eq([l.i.length, l.len], [3, 5]); eq(says('XX. ... ...', { min: 2 }), 'h2 0.1'); });
test('all of them at once, and every square of a line is really his', () => { const rnd = U.rng(9), o = { skip: 1, over: true, wrap: true, square: 4, hook: true, corners: 4, dots: 4, longer: 1 }; for (let k = 0; k < 400; k++) { const n = SIZES[k % 5], on = Array.from({ length: n * n }, () => rnd() < 0.5), L = R.lines(R.geo(n, n), (i) => on[i], (i) => !on[i], o); L.forEach((l) => { ok(l.i.every((i) => on[i]), name(l)); eq(new Set(l.i).size, l.i.length, 'a square twice'); ok(l.len >= 3 && l.gaps >= 0); }); eq(new Set(L.map((l) => l.key)).size, L.length, 'the same line twice'); } });

/* ------------------------------------------------------------ what a line is worth */
test('PRESS: a three is 1, a four 3, a five 6, a six 10, a seven 15', () => eq([3, 4, 5, 6, 7].map(R.presses), [1, 3, 6, 10, 15]));
test('PRESS: nothing for one, and beyond seven as much as for seven', () => { eq([0, 1].map(R.presses), [0, 0]); eq([8, 12].map(R.presses), [15, 15]); });
done();

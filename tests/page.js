/* The page (src/rules/page.js): how squares lie next to each other, and what is a line.   bun tests/page.js */
const { R, U, test, eq, ok, done } = require('./lab.js');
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
test('a square, a hook, the corners', () => { eq(says('XX. XX. ...', { square: 4 }), 'square4 0.1.4.3'); eq(says('XX. X.. ...', { hook: true }), 'hook3 3.0.1'); eq(says('X..X .... .... X..X', { corners: 4 }), 'corners4 0.3.15.12'); eq(says('X..X .... .... X...', { corners: 4 }), ''); });
test('dots: so many that touch, whatever the shape, but not what is a line already', () => { eq(says('XX.. ..X. ..X. ....', { dots: 4 }), 'dots4 0.1.6.10'); eq(says('XX.. ..X. .... ..X.', { dots: 4 }), ''); eq(says('XXX ... ...', { dots: 3 }), 'h3 0.1.2'); });
test('longer: it counts as more than it is, and min: from two on', () => { const [l] = lines('XXX ... ...', { longer: 2 }); eq([l.i.length, l.len], [3, 5]); eq(says('XX. ... ...', { min: 2 }), 'h2 0.1'); });
test('all of them at once, and every square of a line is really his', () => { const rnd = U.rng(9), o = { skip: 1, over: true, wrap: true, square: 4, hook: true, corners: 4, dots: 4, longer: 1 }; for (let k = 0; k < 400; k++) { const n = SIZES[k % 5], on = Array.from({ length: n * n }, () => rnd() < 0.5), L = R.lines(R.geo(n, n), (i) => on[i], (i) => !on[i], o); L.forEach((l) => { ok(l.i.every((i) => on[i]), name(l)); eq(new Set(l.i).size, l.i.length, 'a square twice'); ok(l.len >= 3 && l.gaps >= 0); }); eq(new Set(L.map((l) => l.key)).size, L.length, 'the same line twice'); } });

/* ------------------------------------------------------------ what a line is worth */
test('PRESS: a three is 1, a four 3, a five 6, a six 10, a seven 15', () => eq([3, 4, 5, 6, 7].map(R.presses), [1, 3, 6, 10, 15]));
test('PRESS: nothing for one, and beyond seven as much as for seven', () => { eq([0, 1].map(R.presses), [0, 0]); eq([8, 12].map(R.presses), [15, 15]); });
done();

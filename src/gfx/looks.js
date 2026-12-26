/* TIC TAC GO — BT.Look: X, O and soaked paper as one of three artists has cut them. All three are here until the owner has chosen; BT.LOOK (1, 2 or 3) says which one the game shows, and nobody else has to know.

   Everything is drawn with 0,0 in the middle of the square, `size` is the side of the square in the units g is in. Nobody draws a mark any other way.
     Look.X(g, size, { v 0..4 which hand, k 0..1 as far as it is written, soak })        Look.O(g, size, { v, k })        finished ones (k 1) are pictures that are painted once: cheap. One that is being written is drawn live
     Look.red(g, size, { v, t })       the O they can finish with next, in red pencil. It blushes under itself: draw it before the grid if you can
     Look.soak(g, size, n, { seed })   the paper: n 1 damp, 2 soaked right through (0 nothing). Under the grid
     Look.lit(g, size, { v, t, i, twice })   an X in a line that is ready to go. i: which one of its line, twice: it is in two lines
     Look.ready(g, lines, { size, x0, y0, t, k })   what lies under lit lines. lines: [{ cells: [{ r, c, soak, seed }], dir: 'h' 'v' 'd' 'a' (left out: any other shape) }], x0, y0: the middle of the square in row 0, column 0. k 0..1: it shoots out. After the grid, before the marks
     Look.v(id)     which hand has written the mark with that number: always the same one
     Look.C         the colours: ink blue red yellow paper cream */
(function (BT) {
  'use strict';
  const C = { ink: '#120e18', blue: '#1729b4', deep: '#0b1470', red: '#d3231b', yellow: '#ffc914', paper: '#f7f1e3', cream: '#fffaf0', dusk: '#cdc4e4' }, ART = { 1: () => BT.Marx, 2: () => window.MARKS, 3: () => BT.M12 }, art = () => (ART[BT.LOOK] || ART[1])();
  const shelf = new Map(); let used = 0;
  /* a picture of a finished mark, exactly as fine as it is needed here */
  function still(g, what, size, o) {
    const m = g.getTransform(), k = Math.hypot(m.a, m.b) * size / 100, px = Math.max(8, Math.round(k * 140)), key = [BT.LOOK || 1, what, o.v || 0, o.soak || 0, px].join(); let p = shelf.get(key);
    if (!p) { if (used > 2.4e7) { shelf.forEach((c) => { c.width = c.height = 0; }); shelf.clear(); used = 0; } p = document.createElement('canvas'); p.width = p.height = px; used += px * px * 4; const q = p.getContext('2d'); q.translate(px / 2, px / 2); q.scale(px / 140, px / 140); art()[what](q, { v: o.v || 0, k: 1, wet: o.soak || 0, px: k * 100 }); shelf.set(key, p); }
    g.drawImage(p, -size * 0.7, -size * 0.7, size * 1.4, size * 1.4);
  }
  const live = (g, size, f) => { g.save(); g.scale(size / 100, size / 100); f(); g.restore(); }, WAY = { h: [0, 1, 0], v: [1, 0, 90], d: [1, 1, 45], a: [1, -1, 135] };
  const Look = (BT.Look = {
    C, get art() { return art(); },
    v: (id) => Math.abs(Math.imul((id | 0) + 11, 2654435761) >>> 7) % 5,
    X(g, size, o = {}) { if (o.k === undefined || o.k >= 1) still(g, 'X', size, o); else if (o.k > 0) live(g, size, () => art().X(g, { v: o.v || 0, k: o.k, wet: BT.LOOK === 3 ? o.soak || 0 : 1 })); },
    O(g, size, o = {}) { if (o.k === undefined || o.k >= 1) still(g, 'O', size, o); else if (o.k > 0) live(g, size, () => art().O(g, { v: o.v || 0, k: o.k })); },
    red(g, size, o = {}) { live(g, size, () => { if (art().alarm) art().alarm(g, { v: o.v || 0, t: o.t || 0 }); art().redPencil(g, { v: o.v || 0, t: o.t || 0 }); }); },
    soak(g, size, n, o = {}) { if (n > 0) live(g, size, () => art().soak(g, n > 1 ? 3 : 1, { seed: o.seed || 0 })); },
    lit(g, size, o = {}) { live(g, size, () => art().lit(g, { v: o.v || 0, t: o.t || 0, i: o.i || 0, twice: o.twice, bare: true, wet: 0 })); },
    ready(g, lines, o) {
      const s = o.size, M = art(), at = (c) => [o.x0 + c.c * s, o.y0 + c.r * s], t = o.t || 0, k = o.k === undefined ? 1 : o.k, straight = lines.filter((l) => WAY[l.dir] && l.cells.length > 1), odd = lines.filter((l) => !straight.includes(l)); if (k <= 0) return;
      /* from the top (or the left) downwards */
      const L = straight.map((l) => { const w = WAY[l.dir], q = l.cells.slice().sort((a, b) => (w[0] ? a.r - b.r : a.c - b.c)); return { q, w }; });
      if (M === BT.Marx) M.ready.all(g, L.map((l) => l.q.map(at)), { unit: s, t, k, fat: s < 60 ? 0.4 : 0.32 });
      else if (M === window.MARKS) { g.save(); g.translate(o.x0, o.y0); g.scale(s / 100, s / 100); const of = new Map(); lines.forEach((l) => l.cells.forEach((c) => of.set(c.c + ',' + c.r, c))); if (L.length) M.ready(g, L.map(({ q, w }) => ({ x: q[0].c, y: q[0].r, dx: w[1], dy: w[0], n: Math.max(Math.abs(q[q.length - 1].r - q[0].r), Math.abs(q[q.length - 1].c - q[0].c)) + 1 })), { t, wet: (x, y) => { const c = of.get(x + ',' + y); return c ? (c.soak > 1 ? 3 : c.soak || 0) : 0; }, seed: (x, y) => { const c = of.get(x + ',' + y); return c ? c.seed || 0 : 0; } }); g.restore(); }
      else L.forEach(({ q, w }, i) => { const [x, y] = at(q[0]), n = Math.max(Math.abs(q[q.length - 1].r - q[0].r), Math.abs(q[q.length - 1].c - q[0].c)) + 1; g.save(); g.translate(x, y); g.scale(s / 100, s / 100); M.ready(g, n, { dir: w[2], seed: i, k, soak: q.map((c) => [c.soak > 1 ? 3 : c.soak || 0, c.seed || 0]) }); g.restore(); });
      /* a square of four, the four corners, round a corner: a yellow plate under each of them */
      odd.forEach((l) => l.cells.forEach((c) => { const [x, y] = at(c), h = s * 0.47 * Math.min(1, k * 1.4); g.fillStyle = C.ink; g.fillRect(x - h - s * 0.02, y - h - s * 0.02, h * 2 + s * 0.06, h * 2 + s * 0.07); g.fillStyle = C.yellow; g.fillRect(x - h, y - h, h * 2, h * 2); }));
    },
    clear() { shelf.forEach((c) => { c.width = c.height = 0; }); shelf.clear(); used = 0; },
  });
  if (BT.LOOK === undefined) BT.LOOK = 1;
})(window.BT = window.BT || {});

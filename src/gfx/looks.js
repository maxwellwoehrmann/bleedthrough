/* TIC TAC GO — BT.Look: X, O and soaked paper, as look-1.js has cut them. (There were three to choose from; the owner has chosen this one.)

   Everything is drawn with 0,0 in the middle of the square, `size` is the side of the square in the units g is in. Nobody draws a mark any other way.
     Look.X(g, size, { v 0..4 which hand, k 0..1 as far as it is written, soak })        Look.O(g, size, { v, k })        finished ones (k 1) are pictures that are painted once: cheap. One that is being written is drawn live
                                       px: so many device pixels its picture is wide (1.4 squares), however it is turned and squeezed just now
     Look.crayon(g, size, { v, k })    an X that somebody small has written for you
     Look.red(g, size, { v, t })       the O they can finish with next, in red pencil. It blushes under itself: draw it before the grid if you can
     Look.soak(g, size, n, { seed })   the paper: n 1 damp, 2 soaked right through (0 nothing). Under the grid
     Look.lit(g, size, { v, t, i, twice })   an X in a line that is ready to go. i: which one of its line, twice: it is in two lines
     Look.ready(g, lines, { size, x0, y0, t, k })   what lies under lit lines. lines: [{ cells: [{ r, c, soak, seed }], dir: 'h' 'v' 'd' 'a' (left out: any other shape) }], x0, y0: the middle of the square in row 0, column 0. k 0..1: it shoots out. After the grid, before the marks
     Look.v(id)     which hand has written the mark with that number: always the same one
     Look.C         the colours: ink blue red yellow paper cream */
(function (BT) {
  'use strict';
  const C = { ink: '#120e18', blue: '#1729b4', deep: '#0b1470', red: '#d3231b', yellow: '#ffc914', paper: '#f7f1e3', cream: '#fffaf0', dusk: '#cdc4e4' }, art = () => BT.Marx;
  const shelf = new Map(), asked = new Map(), sizes = new Map(); let used = 0;
  /* the picture of this mark whose size comes closest from what there is: a little coarser or finer. For one that is moving that is good enough (one that shrinks to nothing goes through all sizes there are), and nothing is painted in the middle of a film */
  const close = (name, px) => { let best = 0; (sizes.get(name) || []).forEach((q) => { if (q > px * 0.72 && (!best || Math.abs(q - px) < Math.abs(best - px))) best = q; }); return best; };
  /* a picture of a finished mark, exactly as fine as it is needed here */
  function still(g, what, size, o) {
    const m = g.getTransform(), k = Math.hypot(m.a, m.b) * size / 100, name = [what, o.v || 0, o.soak || 0].join(); let px = Math.max(8, Math.round(o.px || k * 140)), key = name + ',' + px, p = shelf.get(key);
    /* on the glass a mark that grows or shakes asks for another size in every frame. It gets a picture out of a few steps, a little finer than it needs; whoever asks for the same size three times in a row stands still, and gets one that fits */
    if (!p && !o.px && BT.Stage && g.canvas === BT.Stage.canvas) { const at = BT.Stage.stamp, was = asked.get(key), n = was && at - was.at < 130 ? was.n + (was.at === at ? 0 : 1) : 1; if (asked.size > 400) asked.clear(); if (n < 3) { asked.set(key, { n, at }); px = close(name, px) || Math.ceil(Math.pow(1.13, Math.ceil(Math.log(px * 0.99) / Math.log(1.13)))); key = name + ',' + px; p = shelf.get(key); } else asked.delete(key); }
    if (!p) { if (used > 2.4e7) { shelf.forEach((c) => { c.width = c.height = 0; }); shelf.clear(); sizes.clear(); used = 0; } p = document.createElement('canvas'); p.width = p.height = px; if (!sizes.has(name)) sizes.set(name, []); sizes.get(name).push(px); used += px * px * 4; const q = p.getContext('2d'); q.translate(px / 2, px / 2); q.scale(px / 140, px / 140); art()[what](q, { v: o.v || 0, k: 1, wet: o.soak || 0, px: px / 1.4 }); shelf.set(key, p); }
    g.drawImage(p, -size * 0.7, -size * 0.7, size * 1.4, size * 1.4);
  }
  const live = (g, size, f) => { g.save(); g.scale(size / 100, size / 100); f(); g.restore(); }, WAY = { h: [0, 1, 0], v: [1, 0, 90], d: [1, 1, 45], a: [1, -1, 135] };
  const Look = (BT.Look = {
    C, get art() { return art(); },
    v: (id) => Math.abs(Math.imul((id | 0) + 11, 2654435761) >>> 7) % 5,
    X(g, size, o = {}) { if (o.k === undefined || o.k >= 1) still(g, 'X', size, o); else if (o.k > 0) live(g, size, () => art().X(g, { v: o.v || 0, k: o.k, wet: 1 })); },
    /* the same X in wax crayon: your little brother has written it. k: with the crayon that does it, a stroke, a hop and a stroke. It is the picture that takes its time, so k may run evenly */
    crayon(g, size, o = {}) { const k = o.k === undefined ? 1 : o.k; if (k >= 1) still(g, 'crayon', size, { v: o.v }); else if (k > 0) live(g, size, () => { const M = art().crayon, p = M.at(o.v || 0, k); M(g, { v: o.v || 0, k }); g.translate(p.x + p.up * 14, p.y - p.up * 34); M.stub(g, (k > 0.93 ? 1 - p.up * 0.6 : 1) * (size < 60 ? 1.15 : 1)); }); },
    O(g, size, o = {}) { if (o.k === undefined || o.k >= 1) still(g, 'O', size, o); else if (o.k > 0) live(g, size, () => art().O(g, { v: o.v || 0, k: o.k })); },
    red(g, size, o = {}) { live(g, size, () => { if (art().alarm) art().alarm(g, { v: o.v || 0, t: o.t || 0 }); art().redPencil(g, { v: o.v || 0, t: o.t || 0 }); }); },
    soak(g, size, n, o = {}) { if (n > 0) live(g, size, () => art().soak(g, n > 1 ? 3 : 1, { seed: o.seed || 0 })); },
    lit(g, size, o = {}) { live(g, size, () => art().lit(g, { v: o.v || 0, t: o.t || 0, i: o.i || 0, twice: o.twice, bare: true, wet: 0 })); },
    ready(g, lines, o) {
      const s = o.size, M = art(), at = (c) => [o.x0 + c.c * s, o.y0 + c.r * s], t = o.t || 0, k = o.k === undefined ? 1 : o.k, straight = lines.filter((l) => WAY[l.dir] && l.cells.length > 1), odd = lines.filter((l) => !straight.includes(l)); if (k <= 0) return;
      /* from the top (or the left) downwards */
      const L = straight.map((l) => { const w = WAY[l.dir], q = l.cells.slice().sort((a, b) => (w[0] ? a.r - b.r : a.c - b.c)); return { q, w }; });
      M.ready.all(g, L.map((l) => l.q.map(at)), { unit: s, t, k, fat: s < 60 ? 0.4 : 0.32 });
      /* a square of four, the four corners, round a corner: a yellow plate under each of them */
      odd.forEach((l) => l.cells.forEach((c) => { const [x, y] = at(c), h = s * 0.47 * Math.min(1, k * 1.4); g.fillStyle = C.ink; g.fillRect(x - h - s * 0.02, y - h - s * 0.02, h * 2 + s * 0.06, h * 2 + s * 0.07); g.fillStyle = C.yellow; g.fillRect(x - h, y - h, h * 2, h * 2); }));
    },
    clear() { shelf.forEach((c) => { c.width = c.height = 0; }); shelf.clear(); sizes.clear(); used = 0; },
  });
})(window.BT = window.BT || {});

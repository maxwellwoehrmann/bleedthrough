/* TIC TAC GO — BT.Look: X, O and soaked paper, as look-1.js brushes them.

   Everything is drawn with 0,0 in the middle of the square, `size` is the side of the square in the units g is in. Nobody draws a mark any other way.
     Look.X(g, size, { v 0..4 which hand, k 0..1 as far as it is written, lit })        Look.O(g, size, { v, k, lit })        lit: it lies on the yellow (or on black), so there is a thin rim of bare paper round it. Nowhere else: a mark that just lies there has none        finished ones (k 1) are pictures that are painted once: cheap. One that is being written is drawn live
                                       px: so many device pixels its picture is wide (1.4 squares), however it is turned and squeezed just now        bare: the strokes and nothing round them, for a shape in one colour        In a small picture the brush is a little broader, all by itself
     Look.crayon(g, size, { v, k })    an X that somebody small has written for you
     Look.red(g, size, { v, t })       the O they can finish with next: not filled in yet. t 0, 1, 2: its three inkings, so that it trembles
     Look.soak(g, size, n, { seed, k, over })   the paper: n 1 damp, 2 soaked right through (0 nothing). Under the grid. k 0..1: how far it has spread, over: on top of a damp one that lies there already
     Look.lit(g, size, { v })          an X in a line that is ready to go
     Look.ready(g, lines, { size, x0, y0, k, col })   what lies under lit lines. lines: [{ cells: [{ r, c }], dir: 'h' 'v' 'd' 'a' (left out: any other shape) }], x0, y0: the middle of the square in row 0, column 0. k 0..1: it shoots out. After the grid, before the marks
     Look.v(id)     which hand has written the mark with that number: always the same one
     Look.C         the colours: ink blue red yellow paper cream */
(function (BT) {
  'use strict';
  const C = { ink: '#14100f', blue: '#1729b4', deep: '#0b1470', red: '#d3231b', yellow: '#ffc914', paper: '#f7f1e3', cream: '#fffaf0', dusk: '#b9ae9e' }, art = () => BT.Marx;
  const shelf = new Map(), asked = new Map(), sizes = new Map(); let used = 0;
  /* the picture of this mark whose size comes closest from what there is: a little coarser or finer. For one that is moving that is good enough (one that shrinks to nothing goes through all sizes there are), and nothing is painted in the middle of a film */
  const close = (name, px) => { let best = 0; (sizes.get(name) || []).forEach((q) => { if (q > px * 0.72 && (!best || Math.abs(q - px) < Math.abs(best - px))) best = q; }); return best; };
  /* a picture of a finished mark, exactly as fine as it is needed here */
  function still(g, what, size, o) {
    const m = g.getTransform(), one = Math.hypot(m.a, m.b), k = one * size / 100, fat = art().fatOf(size), name = [what + (o.bare ? '-' : o.lit ? '+' : ''), o.v || 0, fat].join(); let px = Math.max(8, Math.round((o.px || k * 140) / 2) * 2), key = name + ',' + px, p = shelf.get(key);
    /* on the glass a mark that grows or shakes asks for another size in every frame. It gets a picture out of a few steps, a little finer than it needs; whoever asks for the same size three times in a row stands still, and gets one that fits */
    if (!p && !o.px && BT.Stage && g.canvas === BT.Stage.canvas) { const at = BT.Stage.stamp, was = asked.get(key), n = was && at - was.at < 130 ? was.n + (was.at === at ? 0 : 1) : 1; if (asked.size > 400) asked.clear(); if (n < 3) { asked.set(key, { n, at }); px = close(name, px) || Math.ceil(Math.pow(1.13, Math.ceil(Math.log(px * 0.99) / Math.log(1.13)))); key = name + ',' + px; p = shelf.get(key); } else asked.delete(key); }
    if (!p) { if (used > 2.4e7) Look.clear(); p = BT.Ink.canvas(px, px); if (!sizes.has(name)) sizes.set(name, []); sizes.get(name).push(px); used += px * px * 4; const q = p.getContext('2d'); q.translate(px / 2, px / 2); q.scale(px / 140, px / 140); art()[what](q, { v: o.v || 0, k: 1, lit: o.lit, fat, col: o.bare ? C.ink : undefined }); shelf.set(key, p); }
    const w = Math.abs(px - k * 140) < 2 ? px / one : size * 1.4; g.drawImage(p, -w / 2, -w / 2, w, w);      // pixel on pixel, if it was made for this size
  }
  const live = (g, size, f) => { g.save(); g.scale(size / 100, size / 100); f(); g.restore(); }, WAY = { h: [0, 1, 0], v: [1, 0, 90], d: [1, 1, 45], a: [1, -1, 135] };
  const Look = (BT.Look = {
    C, get art() { return art(); },
    v: (id) => Math.abs(Math.imul((id | 0) + 11, 2654435761) >>> 7) % 5,
    X(g, size, o = {}) { if (o.k === undefined || o.k >= 1) still(g, 'X', size, o); else if (o.k > 0) live(g, size, () => art().X(g, { v: o.v || 0, k: o.k, lit: o.lit, fat: art().fatOf(size), col: o.bare ? C.ink : undefined })); },
    /* the same X in wax crayon: your little brother has written it. k: with the crayon that does it, a stroke, a hop and a stroke. It is the picture that takes its time, so k may run evenly */
    crayon(g, size, o = {}) { const k = o.k === undefined ? 1 : o.k; if (k >= 1) still(g, 'crayon', size, { v: o.v, lit: o.lit }); else if (k > 0) live(g, size, () => { const M = art().crayon, p = M.at(o.v || 0, k); M(g, { v: o.v || 0, k }); g.translate(p.x + p.up * 14, p.y - p.up * 34); M.stub(g, (k > 0.93 ? 1 - p.up * 0.6 : 1) * (size < 60 ? 1.15 : 1)); }); },
    O(g, size, o = {}) { if (o.k === undefined || o.k >= 1) still(g, 'O', size, o); else if (o.k > 0) live(g, size, () => art().O(g, { v: o.v || 0, k: o.k, lit: o.lit, fat: art().fatOf(size), col: o.bare ? C.ink : undefined })); },
    red(g, size, o = {}) { live(g, size, () => art().redPencil(g, { v: o.v || 0, t: o.t || 0, fat: art().fatOf(size) })); },
    soak(g, size, n, o = {}) { if (n > 0) live(g, size, () => art().soak(g, n, o)); },
    lit(g, size, o = {}) { live(g, size, () => art().lit(g, { v: o.v || 0, fat: art().fatOf(size) })); },
    ready(g, lines, o) {
      const s = o.size, M = art(), at = (c) => [o.x0 + c.c * s, o.y0 + c.r * s], k = o.k === undefined ? 1 : o.k, straight = lines.filter((l) => WAY[l.dir] && l.cells.length > 1), odd = lines.filter((l) => !straight.includes(l)); if (k <= 0) return;
      /* from the top (or the left) downwards */
      const L = straight.map((l) => { const w = WAY[l.dir], q = l.cells.slice().sort((a, b) => (w[0] ? a.r - b.r : a.c - b.c)); return { q, w }; });
      M.ready.all(g, L.map((l) => l.q.map(at)), { unit: s, k, col: o.col });
      /* a square of four, the four corners, round a corner: a dab of the same yellow under each of them */
      odd.forEach((l) => l.cells.forEach((c) => { const [x, y] = at(c); M.ready.dab(g, x, y, s * Math.min(1, 0.3 + k * 0.9), c.r * 5 + c.c * 3, o); }));
    },
    clear() { shelf.forEach((c) => { c.width = c.height = 0; }); shelf.clear(); sizes.clear(); used = 0; },
  }); BT.Ink.onWiped(Look.clear);
})(window.BT = window.BT || {});

/* TIC TAC GO — the page: how squares lie next to each other and what is a line. Nothing in here knows anything about a fight.

   R.geo(rows, cols)      everything about a page of that size, worked out once
     rays    every row, column and slanted line of the page that is at least three squares long: { i: [square numbers], dir: 'h' 'v' 'd' 'a' }        loops   the same, but over the edge and in again on the other side
     threes  every three squares in a row: [i, j, k]        thru   by square: the threes that run through it        ray   by square: the rays it lies on
     near    by square: its neighbours, slanted ones too    side   only the four straight ones                      corner, edge, middle   by square
   R.lines(G, has, free, o)   the lines somebody has: every run of three or more counts once, however long it is
     has(i)  counts as his        free(i)  empty, may be skipped
     o  { min: 3      so many in a row are a line
          skip: 0     so many empty squares in a row may lie in it        over: false   other marks may be skipped as well
          wrap        lines run off the page and come in on the other side
          square      four in a square are a line that counts as so many   corners   the four corners of the page are a line that counts as so many        hook   three round a corner are a line
          dots        so many that touch, slanted ones too, are a line that long, whatever the shape
          longer: 0   every line counts as so many longer than it is }
     -> [{ i: [squares], dir, len: what it counts as, gaps, key }]   key names the squares: the same line has the same key in the next turn
   R.presses(len)         what a line of that length is worth in PRESS */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {}), WAYS = [['h', 0, 1], ['v', 1, 0], ['d', 1, 1], ['a', 1, -1]], known = new Map();
  R.geo = function (rows, cols) {
    const key = rows + 'x' + cols, old = known.get(key); if (old) return old;
    const n = rows * cols, G = { rows, cols, n, rays: [], loops: [], threes: [], thru: [], ray: [], near: [], side: [], corner: [], edge: [], middle: [] }, inside = (r, c) => r >= 0 && c >= 0 && r < rows && c < cols, m = (x, k) => ((x % k) + k) % k;
    for (const [dir, a, b] of WAYS) {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (inside(r - a, c - b)) continue; const i = []; for (let y = r, x = c; inside(y, x); y += a, x += b) i.push(y * cols + x); if (i.length > 2) G.rays.push({ i, dir }); }
      const seen = new Set(); for (let s = 0; s < n; s++) { if (seen.has(s)) continue; const i = []; for (let r = Math.floor(s / cols), c = s % cols; !i.includes(r * cols + c); r = m(r + a, rows), c = m(c + b, cols)) { i.push(r * cols + c); seen.add(r * cols + c); } if (i.length > 2) G.loops.push({ i, dir, loop: true }); }
    }
    for (const q of G.rays) for (let j = 0; j + 2 < q.i.length; j++) G.threes.push([q.i[j], q.i[j + 1], q.i[j + 2]]);
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols, by = (all) => { const out = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && (all || !a || !b) && inside(r + a, c + b)) out.push((r + a) * cols + c + b); return out; };
      G.thru.push(G.threes.filter((l) => l.includes(i))); G.ray.push(G.rays.filter((q) => q.i.includes(i))); G.near.push(by(true)); G.side.push(by(false));
      const er = r === 0 || r === rows - 1, ec = c === 0 || c === cols - 1; G.corner.push(er && ec); G.edge.push(er || ec); G.middle.push(!er && !ec);
    }
    known.set(key, G); return G;
  };
  const NONE = {};
  R.lines = function (G, has, free, o = NONE) {
    const min = o.min || 3, skip = o.skip || 0, more = o.longer || 0, out = [], seen = new Set();
    const add = (i, dir, len, gaps) => { const key = dir + i.slice().sort((a, b) => a - b).join('.'); if (seen.has(key)) return; seen.add(key); out.push({ i, dir, len: len + more, gaps, key }); };
    /* a loop is read from behind a square where every line ends. One that is only skipped is not the end of anything: the line would be cut in two there. If all of it hangs together any hole will do */
    const ends = (L, j) => { if (has(L[j])) return false; if (!o.over && !free(L[j])) return true; for (let k = 1; k <= skip; k++) if (has(L[(j - k + L.length) % L.length])) return false; return true; };
    for (const q of o.wrap ? G.loops : G.rays) {
      const n = q.i.length; let s = 0; if (q.loop) { const any = q.i.findIndex((i) => !has(i)), end = q.i.findIndex((_, j) => ends(q.i, j)); if (any < 0) { add(q.i.slice(), q.dir, n, 0); continue; } s = (end < 0 ? any : end) + 1; }
      let run = [], gaps = 0, hole = 0; const close = () => { if (run.length >= min) add(run, q.dir, run.length, gaps); run = []; gaps = 0; hole = 0; };
      for (let j = 0; j < n; j++) { const i = q.i[(s + j) % n]; if (has(i)) { if (hole) gaps++; hole = 0; run.push(i); } else if (run.length && hole < skip && (o.over || free(i))) hole++; else close(); }
      close();
    }
    const { rows, cols } = G; if (o.square || o.hook) for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) { const q = [r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c]; if (o.square && q.every(has)) add(q, 'square', o.square, 0); if (o.hook) for (let k = 0; k < 4; k++) { const t = [q[k], q[(k + 1) % 4], q[(k + 2) % 4]]; if (t.every(has)) add(t, 'hook', 3, 0); } }
    if (o.corners) { const q = [0, cols - 1, rows * cols - 1, (rows - 1) * cols]; if (q.every(has)) add(q, 'corners', o.corners, 0); }
    if (o.dots) { const met = new Set(); for (let i = 0; i < G.n; i++) { if (met.has(i) || !has(i)) continue; const L = [i]; met.add(i); for (let j = 0; j < L.length; j++) for (const q of G.near[L[j]]) if (!met.has(q) && has(q)) { met.add(q); L.push(q); } if (L.length >= o.dots && !out.some((l) => l.i.length === L.length && l.i.every((q) => L.includes(q)))) add(L, 'dots', L.length, 0); } }
    return out;
  };
  R.presses = (len) => { const L = R.TUNING.linePress; return len < 3 ? len > 1 ? 1 : 0 : L[Math.min(len, L.length - 1)]; };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

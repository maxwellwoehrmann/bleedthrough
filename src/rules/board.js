/* BLEEDTHROUGH — the page itself: squares, marks, gravity and line finding. Knows nothing about runs or trinkets. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});

  const ORTHO = [[-1, 0], [0, 1], [1, 0], [0, -1]];
  const DIAG = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
  const ALL8 = ORTHO.concat(DIAG);

  /* ---------- geometry, cached per size ---------- */
  const geoCache = {};
  function geo(rows, cols) {
    const key = rows * 100 + cols;
    if (geoCache[key]) return geoCache[key];
    const W = cols + 2, H = rows + 2;
    const idx = (r, c) => (r + 1) * W + (c + 1);
    const inRing = (r, c) => r >= -1 && c >= -1 && r <= rows && c <= cols;
    const lines = [];
    const walk = (r, c, dr, dc, dir) => {
      const seg = [];
      while (inRing(r, c)) { seg.push(idx(r, c)); r += dr; c += dc; }
      if (seg.length >= 3) lines.push({ dir, seg });
    };
    for (let r = 0; r < rows; r++) walk(r, -1, 0, 1, 'h');            // the margin alone is not a line: it has to cross the page
    for (let c = 0; c < cols; c++) walk(-1, c, 1, 0, 'v');
    for (let c = -1; c <= cols; c++) walk(-1, c, 1, 1, 'd');
    for (let r = 0; r <= rows; r++) walk(r, -1, 1, 1, 'd');
    for (let c = -1; c <= cols; c++) walk(-1, c, 1, -1, 'a');
    for (let r = 0; r <= rows; r++) walk(r, cols, 1, -1, 'a');
    /* for each cell: the segments it sits on, and where */
    const on = Array.from({ length: W * H }, () => []);
    lines.forEach((ln) => ln.seg.forEach((i, k) => on[i].push({ seg: ln.seg, k, dir: ln.dir, way: 'hvda'.indexOf(ln.dir) })));
    const inner = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) inner.push(idx(r, c));
    /* the outer ring, clockwise from the top left */
    const ring = [];
    for (let c = 0; c < cols; c++) ring.push(idx(0, c));
    for (let r = 1; r < rows; r++) ring.push(idx(r, cols - 1));
    for (let c = cols - 2; c >= 0; c--) ring.push(idx(rows - 1, c));
    for (let r = rows - 2; r > 0; r--) ring.push(idx(r, 0));
    const near = (list) => Array.from({ length: W * H }, (_, i) => {
      const r = Math.floor(i / W) - 1, c = (i % W) - 1;
      return list.filter(([dr, dc]) => inRing(r + dr, c + dc)).map(([dr, dc]) => idx(r + dr, c + dc));
    });
    const lo = (n) => Math.floor((n - 1) / 2), hi = (n) => Math.floor(n / 2);
    const centre = [];
    for (let r = lo(rows); r <= hi(rows); r++) for (let c = lo(cols); c <= hi(cols); c++) centre.push(idx(r, c));
    return (geoCache[key] = {
      rows, cols, W, H, idx, lines, on, inner, ring, centre,
      near4: near(ORTHO), near8: near(ALL8),
      corners: [idx(0, 0), idx(0, cols - 1), idx(rows - 1, 0), idx(rows - 1, cols - 1)],
    });
  }
  const G = (D) => geo(D.size.rows, D.size.cols);

  /* ---------- squares ---------- */
  function makeCells(rows, cols) {
    const out = [];
    for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) {
      out.push({
        r, c, m: null, kind: null, stain: 0, hole: false, star: false, lam: 0, root: false,
        blocked: 0, blockKind: null, margin: r < 0 || c < 0 || r >= rows || c >= cols, id: 0,
        clip: false, used: false, seq: 0,       // rides with the mark: paper clip, already scored, order placed
        since: 0, holeFor: 0,                   // rides with the square: turn it was blocked, turns a temporary hole lasts
        sticker: null,                          // yours, for the rest of the day: part of the paper, like stain
        pet: false,                             // somebody sits here: nobody can write under him
      });
    }
    return out;
  }
  const copyCell = (a) => ({
    r: a.r, c: a.c, m: a.m, kind: a.kind, stain: a.stain, hole: a.hole, star: a.star, lam: a.lam, root: a.root,
    blocked: a.blocked, blockKind: a.blockKind, margin: a.margin, id: a.id,
    clip: a.clip, used: a.used, seq: a.seq, since: a.since, holeFor: a.holeFor, sticker: a.sticker || null, pet: a.pet,
  });

  function at(D, r, c) {
    const { rows, cols } = D.size;
    if (r < -1 || c < -1 || r > rows || c > cols) return null;
    return D.cells[(r + 1) * (cols + 2) + (c + 1)];
  }
  const pos = (cell) => ({ r: cell.r, c: cell.c });
  const inner = (D) => G(D).inner.map((i) => D.cells[i]);
  const marks = (D, who) => D.cells.filter((c) => c.m === who);
  const near = (D, cell, diag = true) => {
    const g = G(D), list = (diag ? g.near8 : g.near4)[g.idx(cell.r, cell.c)];
    return list.map((i) => D.cells[i]).filter((c) => !c.margin);
  };

  /* a Rainbow with nothing on it is as good as an X of yours */
  const glows = (c) => c.sticker === 'rainbow' && !c.m && !c.hole && !c.blocked && !c.pet;
  /* a square nothing sits on and nothing covers */
  const empty = (cell) => !!cell && !cell.m && !cell.hole && !cell.margin && cell.blocked === 0 && !cell.pet;
  /* sealed squares are closed to the player only */
  const freeFor = (cell, who) => !!cell && !cell.m && !cell.hole && !cell.margin && !cell.pet &&
    (cell.blocked === 0 || (who === 'O' && cell.blockKind === 'sealed'));

  /* Gravity: the square a mark dropped in column c would come to rest on. */
  function landing(D, c, who) {
    for (let r = D.size.rows - 1; r >= 0; r--) {
      const cell = at(D, r, c);
      if (!cell.hole && !cell.m) return freeFor(cell, who) ? cell : null;
    }
    return null;
  }

  /* ---------- marks ---------- */
  function setMark(cell, m, o) {
    cell.m = m; cell.kind = (o && o.kind) || null; cell.id = o.id;
    cell.star = (o && o.star) || false;            // true, or the id of what made it safe
    cell.lam = (o && o.lam) || 0; cell.root = !!(o && o.root);
    cell.clip = !!(o && o.clip); cell.used = false; cell.seq = (o && o.seq) || 0;
  }
  function wipe(cell) {
    cell.m = null; cell.kind = null; cell.id = 0; cell.star = false; cell.lam = 0; cell.root = false;
    cell.clip = false; cell.used = false; cell.seq = 0;
  }
  const lift = (cell) => {
    const t = { m: cell.m, kind: cell.kind, id: cell.id, star: cell.star, lam: cell.lam, root: cell.root, clip: cell.clip, seq: cell.seq };
    wipe(cell);
    return t;
  };
  /* A mark that has moved counts as fresh ink again. */
  function drop(cell, t) { setMark(cell, t.m, t); }

  /* Moves many marks at once. list: [{from:cell, to:cell|null}] -> event moves */
  function shift(list) {
    const held = list.map((mv) => ({ mv, t: lift(mv.from) }));
    held.forEach(({ mv, t }) => { if (mv.to) drop(mv.to, t); });
    return held.map(({ mv, t }) => ({ id: t.id, from: pos(mv.from), to: mv.to ? pos(mv.to) : null }));
  }

  /* Everything falls. Holes are not there; blocked squares hold things up. */
  function settle(D) {
    const list = [];
    for (let c = 0; c < D.size.cols; c++) {
      let floor = [];
      for (let r = D.size.rows - 1; r >= 0; r--) {
        const cell = at(D, r, c);
        if (cell.hole) continue;
        if (cell.blocked && !cell.m) { floor = []; continue; }
        floor.push(cell);
        if (cell.m) {
          const to = floor.shift();
          if (to !== cell) list.push({ from: cell, to });
        }
      }
    }
    return list.length ? shift(list) : null;
  }

  /* Cyclic slide of the marks over a list of squares (a row, a column, the ring). */
  function rotate(D, cells, dir) {
    const live = cells.filter((c) => !c.hole);
    const n = live.length;
    const list = [];
    if (n > 1) live.forEach((cell, i) => { if (cell.m) list.push({ from: cell, to: live[(i + dir + n) % n] }); });
    return list.length ? shift(list) : null;
  }
  const rowCells = (D, r) => Array.from({ length: D.size.cols }, (_, c) => at(D, r, c));
  const colCells = (D, c) => Array.from({ length: D.size.rows }, (_, r) => at(D, r, c));

  /* ---------- lines ---------- */
  /* opts: skip (gaps a line may jump), skipO (O's can be the gap), wild (O's count as X's), blob (min size), blobDiag, diag (only diagonals), min (that long at least),
     square (four in a square are a line, and count as one that long), bounce (diagonals go on at the edge like a ball), wrap (the page has no edges),
     pair (if there is nothing else: the wettest two next to each other), most (wild only: so many lines at once, the ones that need the fewest marks of the others first,
     then the longest. A line that needs none of them always counts). A line that bounces or wraps has a `ring`, all the squares it could go round on, in order */
  function findLines(D, who, opts) {
    const cells = D.cells, segs = G(D).lines, out = [];
    const skip = (opts && opts.skip) || 0, wild = !!(opts && opts.wild);
    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s].seg;
      if (skip) { skipRuns(cells, segs[s], who, opts, out); continue; }
      let start = -1, n = 0;
      for (let k = 0; k <= seg.length; k++) {
        const cell = k < seg.length ? cells[seg[k]] : null;
        if (cell && cell.hole) continue;
        if (cell && (cell.m === who || (wild && cell.m) || (who === 'X' && glows(cell)))) { if (!n) start = k; n++; continue; }
        if (n >= 3) push(cells, segs[s], start, k, who, wild, out);
        n = 0;
      }
    }
    if (opts && opts.bounce) rounds(D, who, opts, out, bounces(D.size.rows, D.size.cols));
    if (opts && opts.wrap) rounds(D, who, opts, out, wraps(D.size.rows, D.size.cols));
    if (opts && opts.square) squares(D, who, opts, out);
    if (opts && opts.blob) blobs(D, who, opts, out);
    if (opts && opts.pair && !out.length) pair(D, who, opts, out);
    if (wild && opts.most && out.length > opts.most) {
      const alien = (ln) => ln.cells.reduce((n, c) => n + (c.m && c.m !== who ? 1 : 0), 0), at = (ln) => 'hvda'.indexOf(ln.dir) * 1000 + (ln.cells[0].r + 1) * 20 + ln.cells[0].c, yours = (ln) => { let n = 0; return ln.cells.some((c) => (n = c.m === who ? n + 1 : 0) > 2); },      // it would be a line without theirs, and stays one
        rank = out.map((ln, i) => ({ i, own: yours(ln), n: alien(ln), len: ln.len, at: at(ln) })).sort((a, b) => a.n - b.n || b.len - a.len || a.at - b.at || a.i - b.i);
      const keep = new Set(rank.filter((q, i) => i < opts.most || !q.n || q.own).map((q) => q.i)); return out.filter((ln, i) => keep.has(i));
    }
    if (opts && (opts.diag || opts.min)) return out.filter((ln) => (!opts.diag || ln.dir === 'd' || ln.dir === 'a' || ln.dir === 'z') && ln.len >= (opts.min || 0));
    return out;
  }
  function push(cells, line, a, b, who, wild, out) {
    const list = [];
    let fresh = false;
    for (let k = a; k < b; k++) {
      const cell = cells[line.seg[k]];
      if (cell.hole || !(cell.m === who || (wild && cell.m) || (who === 'X' && glows(cell)))) continue;
      list.push(cell);
      if (cell.m === who && !cell.used) fresh = true;
    }
    if (fresh) out.push({ cells: list, len: list.length, dir: line.dir });
  }
  /* Lines with gaps: take the longest window with few enough gaps, then look either side of it. */
  function skipRuns(cells, line, who, opts, out) {
    const live = line.seg.map((i) => cells[i]).filter((c) => !c.hole);
    spans(live, who, opts, (list, i, end) => out.push({ cells: list, len: list.length, dir: line.dir, gaps: end - i + 1 - list.length }));
  }
  function spans(live, who, opts, tell) {
    const mine = (c) => c.m === who || (opts.wild && c.m) || (who === 'X' && glows(c)), skip = opts.skip || 0;
    const gap = (c) => !c.margin && ((!c.m && !c.blocked) || (opts.skipO && c.m && c.m !== who));
    const go = (a, b) => {
      let best = null;
      for (let i = a; i < b; i++) {
        if (!mine(live[i])) continue;
        let n = 0, gaps = 0, end = i, fresh = false;
        for (let j = i; j < b; j++) {
          if (mine(live[j])) { n++; end = j; if (live[j].m === who && !live[j].used) fresh = true; } else if (gap(live[j]) && gaps < skip) gaps++; else break;
        }
        if (fresh && n >= 3 && (!best || n > best.n || (n === best.n && end - i < best.end - best.i))) best = { i, end, n };
      }
      if (!best) return;
      const list = live.slice(best.i, best.end + 1).filter(mine);
      tell(list, best.i, best.end);
      go(a, best.i); go(best.end + 1, b);
    };
    if (live.length >= 3) go(0, live.length);
  }
  /* ---------- lines that go on at the edge. A road: {dir, track, closed, at: [[r, c] ...], seams: the steps, by number, that bounce or cross the edge} ---------- */
  const roads = {};
  function bounces(rows, cols) {
    const key = 'b' + rows + '.' + cols;
    if (roads[key]) return roads[key];
    const out = [], known = new Set();
    for (let c0 = 0; c0 < cols; c0++) {
      const at = [], seen = new Set(), seams = [];
      let r = 0, c = c0, dr = 1, dc = 1, closed = false;
      for (;;) {
        const k = r * cols + c;
        if (seen.has(k)) { closed = r === 0 && c === c0 && at.length > 2; break; }       // back at the beginning, or it crosses itself and ends there
        seen.add(k); at.push([r, c]);
        const br = r + dr < 0 || r + dr >= rows, bc = c + dc < 0 || c + dc >= cols;
        if (br) dr = -dr;
        if (bc) dc = -dc;
        if ((br || bc) && at.length > 1) seams.push(at.length - 1);                       // it bounces on this square
        r += dr; c += dc;
      }
      if (closed) seams.unshift(0);
      const id = [...seen].sort((a, b) => a - b).join();
      if (at.length < 3 || known.has(id) || !seams.some((k) => k < at.length - 1 || closed)) continue;       // the two main diagonals stay what they are
      known.add(id); out.push({ dir: 'z', track: 'z' + c0, closed, at, seams });
    }
    return (roads[key] = out);
  }
  function wraps(rows, cols) {
    const key = 'w' + rows + '.' + cols;
    if (roads[key]) return roads[key];
    const out = [], many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    for (let r = 0; r < rows; r++) out.push({ dir: 'h', track: 'h' + r, closed: true, at: many(cols, (c) => [r, c]), seams: [cols - 1] });
    for (let c = 0; c < cols; c++) out.push({ dir: 'v', track: 'v' + c, closed: true, at: many(rows, (r) => [r, c]), seams: [rows - 1] });
    if (rows === cols) for (let k = 0; k < cols; k++) {
      out.push({ dir: 'd', track: k ? 'wd' + k : 'd0', closed: true, at: many(rows, (r) => [r, (r + k) % cols]), seams: k ? [cols - 1 - k, rows - 1] : [rows - 1] });
      out.push({ dir: 'a', track: k ? 'wa' + k : 'a' + (cols - 1), closed: true, at: many(rows, (r) => [r, (2 * cols - 1 - k - r) % cols]), seams: k ? [cols - 1 - k, rows - 1] : [rows - 1] });
    }
    return (roads[key] = out);
  }
  /* Runs on such roads. Only those that really bounce or cross count, and they take the place of the pieces they are made of */
  function rounds(D, who, opts, out, list) {
    const mine = (c) => c.m === who || (opts.wild && c.m) || (who === 'X' && glows(c)), found = [];
    list.forEach((road) => {
      let live = road.at.map(([r, c], k) => ({ c: at(D, r, c), k })).filter((q) => !q.c.hole);
      const n = live.length;
      if (n < 3) return;
      if (road.closed && !live.every((q) => mine(q.c))) {        // begin behind the longest stretch without any of yours
        let from = 0, most = 0;
        for (let i = 0; i < n; i++) { let k = 0; while (k < n && !mine(live[(i + k) % n].c)) k++; if (k > most) { most = k; from = (i + k) % n; } }
        live = live.slice(from).concat(live.slice(0, from));
      }
      const cells = live.map((q) => q.c), z = road.dir === 'z';
      spans(cells, who, opts, (run, i, end) => {
        const full = road.closed && run.length === n, a = live[i].k, b = live[end].k, inside = (k) => (a <= b ? (z ? k > a : k >= a) && k < b : (z ? k > a : k >= a) || k < b);
        const seams = full && z ? road.seams.length : full ? road.seams.filter((k) => k < road.at.length - 1).length : road.seams.filter(inside).length;
        if (!seams || (!z && n < 5 && !full)) return;            // round a page of four any three squares are neighbours: there it takes all four, or everything is a line
        const ln = { cells: run, len: run.length, dir: road.dir, track: road.track, ring: cells, closed: road.closed, full, gaps: end - i + 1 - run.length };
        if (z) ln.bounces = seams; else ln.over = true;
        found.push(ln);
      });
    });
    if (!found.length) return;
    for (let i = out.length - 1; i >= 0; i--) if (found.some((ln) => out[i].cells.every((c) => ln.cells.includes(c)))) out.splice(i, 1);
    found.forEach((ln) => out.push(ln));
  }
  function squares(D, who, opts, out) {
    const mine = (c) => c.m === who || (opts.wild && c.m) || (who === 'X' && glows(c));
    for (let r = 0; r + 1 < D.size.rows; r++) for (let c = 0; c + 1 < D.size.cols; c++) {
      const four = [at(D, r, c), at(D, r, c + 1), at(D, r + 1, c), at(D, r + 1, c + 1)];
      if (four.every((q) => !q.hole && mine(q)) && four.some((q) => q.m === who && !q.used)) out.push({ cells: four, len: opts.square, dir: 'blob' });
    }
  }
  function pair(D, who, opts, out) {
    let best = null, most = -1;
    [[0, 1, 'h'], [1, 0, 'v'], [1, 1, 'd'], [1, -1, 'a']].forEach(([dr, dc, dir]) => inner(D).forEach((a) => {
      const b = at(D, a.r + dr, a.c + dc);
      if (a.m !== who || !b || b.margin || b.m !== who || (a.used && b.used) || a.stain + b.stain <= most) return;
      most = a.stain + b.stain; best = { cells: [a, b], len: 2, dir };
    }));
    if (best) out.push(best);
  }
  function blobs(D, who, opts, out) {
    const g = G(D), table = opts.blobDiag ? g.near8 : g.near4, seen = new Set();
    const straight = out.map((ln) => ln.cells);
    const mine = (c) => c.m === who || (opts.wild && c.m) || (who === 'X' && glows(c));
    D.cells.forEach((first, i) => {
      if (!mine(first) || seen.has(i)) return;
      const list = [], queue = [i];
      seen.add(i);
      while (queue.length) {
        const k = queue.pop();
        list.push(D.cells[k]);
        table[k].forEach((n) => { if (!seen.has(n) && mine(D.cells[n])) { seen.add(n); queue.push(n); } });
      }
      if (list.length < opts.blob || !list.some((c) => c.m === who && !c.used) || list.every((c) => c.margin)) return;
      if (straight.some((s) => s.length === list.length && list.every((c) => s.includes(c)))) return;
      list.sort((a, b) => a.r - b.r || a.c - b.c);
      out.push({ cells: list, len: 3, dir: 'blob' });            // one line more with all its ink. How big it is never counts for the press: that was x3 to x7
    });
  }

  /* Length of the straight run a mark by `who` on this square would belong to (longest direction). */
  function runThrough(D, cell, who) {
    const cells = D.cells, spots = G(D).on[G(D).idx(cell.r, cell.c)], other = (c) => c.m !== who && !(who === 'X' && glows(c));
    let best = 1;
    for (let s = 0; s < spots.length; s++) {
      const { seg, k } = spots[s];
      let n = 1;
      for (let j = k - 1; j >= 0; j--) { const c = cells[seg[j]]; if (c.hole) continue; if (other(c)) break; n++; }
      for (let j = k + 1; j < seg.length; j++) { const c = cells[seg[j]]; if (c.hole) continue; if (other(c)) break; n++; }
      if (n > best) best = n;
    }
    return best;
  }

  /* Counts what is in each window of three through a square, hopping holes. fn(mine, theirs, direction 0..3) per open window. */
  const buf = new Array(5);
  function windows(D, cell, who, fn) {
    const cells = D.cells, g = G(D), spots = g.on[g.idx(cell.r, cell.c)];
    for (let s = 0; s < spots.length; s++) {
      const { seg, k } = spots[s];
      buf[0] = buf[1] = buf[3] = buf[4] = null; buf[2] = cell;
      let want = 1;
      for (let j = k - 1; j >= 0 && want >= 0; j--) { const c = cells[seg[j]]; if (!c.hole) buf[want--] = c; }
      want = 3;
      for (let j = k + 1; j < seg.length && want <= 4; j++) { const c = cells[seg[j]]; if (!c.hole) buf[want++] = c; }
      for (let a = 0; a < 3; a++) {
        let mine = 0, theirs = 0, dead = false;
        for (let b = a; b < a + 3; b++) {
          if (b === 2) continue;
          const c = buf[b];
          if (!c || (c.margin && !c.m) || (c.blocked && !c.m && c.blockKind !== 'sealed')) { dead = true; break; }
          if (c.m === who || (who === 'X' && glows(c))) mine++; else if (c.m) theirs++;
        }
        if (!dead) fn(mine, theirs, spots[s].way);
      }
    }
  }

  R.Board = {
    ORTHO, DIAG, ALL8, geo, G, makeCells, copyCell, at, pos, inner, marks, near, empty, freeFor, landing,
    glows, setMark, wipe, shift, settle, rotate, rowCells, colCells, findLines, runThrough, windows,
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

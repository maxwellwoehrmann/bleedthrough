/* BLEEDTHROUGH: BT.Strike, one stroke from the thumb to their face.

   Four parts
     the hand      begin, to, end. Which line does this finger mean, and which way? And then, still on the glass: which way does it go on? It knows roads and
                   directions, no numbers. What it has made out is never taken back, so it only says so when it is plain, and it is generous about crooked.
     the pen       as soon as the hand is understood the pen runs ahead of it: along the road to the edge of the page, through whatever stands there, and slams an X
                   onto the last square. If there is a way to go on it stands there, wet and shaking, for as long as the finger stays on the glass. If the hand has
                   been quicker and has turned already, it goes straight on. Lifted, or nowhere left to go: up into their face. Nothing has happened by the rules until then.
     the flight    off the page and into their face. Strike.next(lines) sends it back down through the next lines, for ink that came up again. It is one line all the way.
     knickknacks   some of them change what the pen may do (R.stroke says so in the ways). from: it may turn on an X in the middle of what it has drawn. The finger slides back over the ink and off it
                   sideways; those X's are lit, the wet end goes with the finger from one to the next, and what lies beyond stays, dry. The same track once more: back along the line, fatter, with a number in
                   it. ring: the line bounces off the edge of the page or goes on at the opposite one. A pull along any straight piece of it is enough, the ink knows the rest of the way. No way at all (way 0): a
                   square or a heap, slashed or scribbled over, and that is the end of the stroke. X's that come up by themselves while the pen goes along stand there at once (sprouts)
     crossed out   the last one does not hit them. It goes slowly across the whole face and stays there. On the next page it comes in again from the other side (enter).

   Everything is in stage pixels and in real milliseconds, stretched by BT.Board.speed once the thumb has let go.

   Strike.begin(x, y, t, picky) Strike.to(x, y, t) Strike.end(t, idle) -> 'strike' 'back' 'tap' 'flung' null     what that finger was. idle: it left the glass where nothing could be put down. back: it was pulled back, nothing has happened. flung: it left
                                    the glass at speed and meant no line. picky: 0 there is nothing else a finger could want. 1 there is still a square to be chosen, but it did not come down
                                    on a free one. 2 it did, so a slow finger from one square to the next is not a slash
   Strike.key(dx, dy) Strike.release()   the same with the arrow keys: pull that way, let go. -> true if that meant something
   Strike.speed                     of the finger, px a millisecond, while there is ink under it
   Strike.sure                      it is a stroke, not somebody looking for a square         Strike.cancel()   the glass has lost the finger: whatever the pen has done is undone (on.undo)
   Strike.go({ways, rest, gone, kill})   the button: that way, drawn by itself. ways: out of R.stroke, each with S, the answer to the path up to there. rest: the lines that go off without
                                    being drawn, gone: a Set of 'r,c', the O's they take with them
   Strike.on = {look(path), turn(way, n), bite(cell, k), over(cell, angle), dive(way), land(way, n, S, made), wait(n, S), commit(path), off(), back(), undo(), come(o), cut(line, n), leave(), arrive(), edge(), slide(stop)}
                                    look     R.stroke(run, path), or null if this is not the moment        turn     the hand has made out its n-th way
                                    over     a square on the road that is not part of the line: if an O stands there, this is its end
                                    dive     it goes into a hole in the page (way.out: where it comes up again, and that is where it lands)
                                    land     the pen has slammed onto the last square. made: where the X is, if there is a new one
                                    edge     it bounces, or leaves the page and comes in on the other side        slide    the wet end has gone back to another X
                                    commit   lifted: now ask the rules. -> {kill, rest, gone}              off      everything that is loaded goes off now
   Strike.arrive() -> Promise       the ink is in their face. When it is the last blow (commit said {kill: true}): above their brow
   Strike.left() -> Promise         it has left the page
   Strike.lifted() -> Promise       the pen is off the paper. From here on Strike.lie(g) paints the whole stroke as it lies there, with everything that goes off with it and the X's it has
                                    left: for BT.Epic, who holds the picture. Strike.land(): it is in their face now, however far it had got, and off the page
   Strike.next(lines, secs) -> Promise   back down, through these, and up again. It waits above the line until Strike.open() says that the X's are there
   Strike.let(secs)                 nothing more is coming: the ink on the page dries up
   Strike.enter({dir, way, at, r, c}) -> Promise   the stroke that crossed out the last one comes in at the edge of a new page. Resolves when it slams onto its square
   Strike.cross(o) -> Promise       they are crossed out. o: {secs}. Resolves when the brush has left them; the stroke stays until Strike.clear()
   Strike.invite(secs, wait, path)  show how it is done, every so many seconds. path: the ways, one after the other; none: the first. 0: they know
   Strike.way(path) -> [{x, y}]     where a finger would have to go for that, on the glass: for tools that play by themselves
   Strike.arm() -> Promise          the arm comes up out of the page, for a last blow that no thumb made
   Strike.scrawl(x, y, t, on)       a finger drawing on somebody who has been crossed out. on: the same line goes on
   Strike.glue() Strike.stick(g)    from now on it moves with their head: call stick with the transform of the head set, wherever that head is drawn
   Strike.clutter                   what has to be read on the page while the pen is on it, [{x, y, r}] in page units: the number keeps clear of it (BT.Loaded)
   Strike.draw(g, dt)               over their hand, under everything BT.Fx throws         Strike.warm(names)   paint the letters of one more name ahead of time */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, Stroke = BT.Stroke, { TAU, INK, clamp, lerp, noise1, outBack, outCubic, inCubic } = Ink, { BLUE, BLUE_D, BLUE_L, LIGHT } = Stroke.COLORS;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, hyp = Math.hypot;
  const L = () => BT.Loaded, V = () => Stage.view, B = () => BT.Board, cellPx = () => (B() && B().state ? B().state.geo.cell : 100) * V().p;
  const px = (c) => { const q = B().cell(c.r, c.c); return Stage.pageToScreen(q.x, q.y); }, width = () => Math.max(25, cellPx() * 0.4);
  const NOTHING = [], STEP = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] };
  const unit = (x, y) => { const d = hyp(x, y) || 1; return { x: x / d, y: y / d }; }, same = (a, b) => a.r === b.r && a.c === b.c, sq = (c) => c.r + ',' + c.c, slants = (dir) => dir === 'd' || dir === 'a' || dir === 'z';
  /* the row, column or diagonal a line lies on, the way the rules call it: the ids of the ways begin with it. One that goes over the edge of the page has a name of its own, and one that bounces is
     called by the column in which it comes down from the top */
  const track = (l) => {
    if (l.way !== undefined && l.id) return l.way ? l.id.slice(0, -1) : l.id; const c = l.cells.find((q) => q.r >= 0 && q.c >= 0) || l.cells[0], n = l.over && B().state ? B().state.cols : 0, x = n && (((l.dir === 'd' ? c.c - c.r : 2 * n - 1 - c.r - c.c) % n) + n) % n; if (x && slants(l.dir)) return 'w' + l.dir + x;
    return l.dir === 'h' ? 'h' + c.r : l.dir === 'v' ? 'v' + c.c : l.dir === 'd' ? 'd' + (n ? 0 : c.r - c.c) : l.dir === 'a' ? 'a' + (n ? n - 1 : c.r + c.c) : l.dir === 'z' && B().state ? falls(l.cells) : l.dir + l.cells.map((q) => q.r + '.' + q.c).join('_');
  };
  function falls(cells) {
    const { rows, cols } = B().state; let best = 'z0', w = 0;
    for (let c0 = 0; c0 < cols; c0++) {
      const at = new Map(); let r = 0, c = c0, y = 1, x = 1; while (!at.has(r * 20 + c)) { at.set(r * 20 + c, at.size); if (r + y < 0 || r + y >= rows) y = -y; if (c + x < 0 || c + x >= cols) x = -x; r += y; c += x; }
      const n = at.size, i = cells.map((q) => at.get(q.r * 20 + q.c)); if (i.includes(undefined)) continue; let v = 0; for (let k = 1; k < i.length; k++) { const d = (i[k] - i[k - 1] + n) % n; v += 1 / Math.max(1, Math.min(d, n - d)); } if (v > w + 1e-6) { w = v; best = 'z' + c0; }
    } return best;
  }
  /* A loaded line, or one from an event, as a straight piece on the glass. whole: from edge to edge of the page, over everything that stands in that row, column or
     diagonal. u is the way along it in px, 0 at the first X, len at the last, lo and hi at the edges */
  const wire = (ln, whole) => {
    const q = ln.cells, c = q.map(px), a = c[0], b = c[c.length - 1], len = hyp(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / len, ty = (b.y - a.y) / len, U = (p) => (p.x - a.x) * tx + (p.y - a.y) * ty, all = q.map((k, i) => ({ u: U(c[i]), cell: k, x: true })), S = B().state, f = q[0], l = q[q.length - 1], dr = Math.sign(l.r - f.r), dc = Math.sign(l.c - f.c); let lo = 0, hi = len;
    if (whole && ln.dir !== 'blob' && (dr || dc)) for (let r = f.r + dr, k = f.c + dc, n = 0; (r !== l.r || k !== l.c) && n < 12; r += dr, k += dc, n++) if (!q.some((m) => m.r === r && m.c === k)) all.push({ u: U(px({ r, c: k })), cell: { r, c: k }, x: false });      // a gap in it
    if (whole && ln.dir !== 'blob' && (dr || dc)) for (const [s, d] of [[f, -1], [l, 1]]) for (let r = s.r + dr * d, k = s.c + dc * d; r >= 0 && k >= 0 && r < S.rows && k < S.cols; r += dr * d, k += dc * d) { const u = U(px({ r, c: k })); all.push({ u, cell: { r, c: k }, x: false }); lo = Math.min(lo, u); hi = Math.max(hi, u); }
    return { ln, c, a, b, len, tx, ty, lo, hi, all: all.sort((m, n) => m.u - n.u) };
  };
  /* A road made of points: where one is at s, which way it goes there, and which s is nearest to some place. Before its beginning and after its end it goes straight on. cut: between this point and the
     one before it there is no paper */
  function trail(P) {
    const n = P.length, hi = P[n - 1].s, find = (v) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].s <= v) a = m; else b = m; } return a; };
    const dir = (v) => { const i = find(v), a = P[i], b = P[i + 1]; return b.cut && i ? unit(a.x - P[i - 1].x, a.y - P[i - 1].y) : unit(b.x - a.x, b.y - a.y); };
    const at = (v) => { if (v <= 0 || v >= hi) { const e = v <= 0 ? P[0] : P[n - 1], u = dir(v <= 0 ? 0 : hi), d = v <= 0 ? v : v - hi; return { x: e.x + u.x * d, y: e.y + u.y * d }; } const i = find(v), a = P[i], b = P[i + 1], k = b.cut ? 0 : (v - a.s) / (b.s - a.s || 1); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) }; };
    const near = (x, y, from = 0, to = hi) => { let s = from, w = 1e9; for (const p of P) { if (p.s < from - 0.01 || p.s > to + 0.01) continue; const d = hyp(p.x - x, p.y - y); if (d < w) { w = d; s = p.s; } } return s; };
    return { P, lo: 0, hi, at, dir, near };
  }
  /* The same, out of straight pieces: legs [{a, b, jump}], from a to b on the glass. Where one goes on into the next it runs up against the edge of the page and comes back; after a jump it goes on
     somewhere else. bends, jumps: where on it */
  function pave(legs) {
    const z = cellPx(), P = [], bends = [], jumps = []; let s = 0;
    const put = (x, y, cut) => { const l = P[P.length - 1], d = !l ? 0 : cut ? 2 : hyp(x - l.x, y - l.y); if (l && d < 0.3) return; s += d; P.push({ x, y, s, cut }); }, on = (x, y) => { const l = P[P.length - 1], m = Math.max(1, Math.round(hyp(x - l.x, y - l.y) / 7)); for (let i = 1; i <= m; i++) put(lerp(l.x, x, i / m), lerp(l.y, y, i / m)); };
    legs.forEach((g, i) => {
      const n = legs[i + 1], u = (g.u = unit(g.b.x - g.a.x, g.b.y - g.a.y)); if (!i) put(g.a.x, g.a.y); g.s0 = s;
      if (!n) on(g.b.x, g.b.y); else if (g.jump) { on(g.b.x, g.b.y); put(n.a.x, n.a.y, true); jumps.push({ s, a: g.b, b: n.a }); }
      else {
        /* from the square before straight to the edge, and from there straight to the square after it */
        const d = z * 1.42, l1 = hyp(g.b.x - g.a.x, g.b.y - g.a.y), l2 = hyp(n.b.x - n.a.x, n.b.y - n.a.y), v = unit(n.b.x - n.a.x, n.b.y - n.a.y), o = unit(u.x - v.x, u.y - v.y), W = { x: g.b.x + o.x * z * 0.3, y: g.b.y + o.y * z * 0.3 }, F = { x: g.b.x + v.x * Math.min(d, l2), y: g.b.y + v.y * Math.min(d, l2) }; if (l1 > d * 1.2 || !g.bent) on(g.b.x - u.x * Math.min(d, l1), g.b.y - u.y * Math.min(d, l1));
        const l = P[P.length - 1], p = unit(W.x - l.x, W.y - l.y), q = unit(F.x - W.x, F.y - W.y), r = z * 0.2, A = { x: W.x - p.x * r, y: W.y - p.y * r }, E = { x: W.x + q.x * r, y: W.y + q.y * r }; on(A.x, A.y); const s0 = s; for (let j = 1; j <= 5; j++) { const t = j / 5, m = 1 - t; put(m * m * A.x + 2 * m * t * W.x + t * t * E.x, m * m * A.y + 2 * m * t * W.y + t * t * E.y); }
        bends.push({ s: (s0 + s) / 2, x: g.b.x + o.x * z * 0.48, y: g.b.y + o.y * z * 0.48, an: Math.atan2(-o.y, -o.x) }); n.bent = true; if (l2 > d * 1.2) on(F.x, F.y);
      } g.s1 = s;
    }); return Object.assign(trail(P), { bends, jumps });
  }
  /* how far it is from a square to the edge of the paper, that way, and a bit over it */
  const brink = (c, dr, dc) => { const q = B().cell(c.r, c.c), d = hyp(dr, dc); return Math.min(dc ? (200 - q.x * dc) * d : 1e9, dr ? (B().state.geo.H / 2 - q.y * dr) * d : 1e9) * V().p + width() * 0.8; };
    /* The squares of a way that bounces or goes over the edge (R.stroke: w.ring), in the order in which the pen runs over them: it ends where the pen stops and begins on the square after that.
     grips: the straight pieces of it a finger may pull along, one is enough. sqs: all squares with their s */
  function laps(w) {
    const e = w.ring.findIndex((c) => same(c, w.to)), ring = w.ring.slice(e + 1).concat(w.ring.slice(0, e + 1)), C = ring.map(px), st = STEP[w.dir], dr = st ? st[0] * w.way : 0, dc = st ? st[1] * w.way : 0, O = Stage.pageToScreen(0, 0), F = Stage.pageToScreen(dc, dr), D = unit(F.x - O.x, F.y - O.y), legs = []; let g = { a: C[0], b: C[0], sq: [0] };
    for (let i = 1; i < ring.length; i++) {
      const b = ring[i - 1], c = ring[i], y = Math.sign(c.r - b.r), x = Math.sign(c.c - b.c), q = C[i], p = C[i - 1];
      if (st && (y !== dr || x !== dc)) { const o = brink(b, dr, dc), n = brink(c, -dr, -dc); g.b = { x: p.x + D.x * o, y: p.y + D.y * o }; g.jump = true; legs.push(g); g = { a: { x: q.x - D.x * n, y: q.y - D.y * n }, b: q, sq: [i] }; }
      else if (!st && g.t !== undefined && g.t !== y * 3 + x) { legs.push(g); g = { a: p, b: q, sq: [i - 1, i], t: y * 3 + x }; } else { g.t = y * 3 + x; g.b = q; g.sq.push(i); }
    } legs.push(g);
    const k = pave(legs), S = [], mine = (i) => w.cells.some((c) => same(c, ring[i])), n = legs.map((l) => l.sq.filter(mine).length), most = Math.min(2, Math.max(...n)); legs.forEach((l, j) => l.sq.forEach((i, m) => { if (S[i] === undefined) S[i] = !l.jump && legs[j + 1] && m === l.sq.length - 1 ? k.bends[j].s : k.near(C[i].x, C[i].y, l.s0, l.s1); }));
    k.grips = legs.filter((l, j) => (st ? !slants(w.dir) || n[j] : n[j] >= most)).map((l) => { const a = C[l.sq[0]], b = C[l.sq[l.sq.length - 1]], s0 = S[l.sq[0]], len = hyp(b.x - a.x, b.y - a.y), ux = l.u.x, uy = l.u.y; return { ux, uy, lo: s0, hi: s0 + len, q: { a, tx: ux, ty: uy, len, lo: 0, hi: len }, s: (p) => s0 + (p.x - a.x) * ux + (p.y - a.y) * uy, off: (p) => (p.x - a.x) * -uy + (p.y - a.y) * ux, E: 0, go: 0, m: 0, s0: null, part: true }; });
    k.sqs = ring.map((c, i) => ({ cell: c, s: S[i], x: mine(i) })); return k;
  }
  /* One way the pen can go (R.stroke(run, path).ways), as a road on the glass. s runs along it in px and always grows the way the pen goes: lo at the near edge of the page, hi in the
     middle of the square it ends on. all: every square on it with its s, aside: O's next to it that go as well. (ux, uy): where to, (ex, ey): how it arrives. grips: where a finger can have hold of it.
     from: where the pen stands. base: where this road leaves the stroke, bs: px along it. mid: that is not where the pen stands but an X in the middle of what it has drawn. none: there is nothing left to
     draw from there. A heap has no way of its own, only a middle: where the pen goes is found out when somebody has started on it (scribble) */
  function road(w, from) {
    const z = cellPx(), o = { w, id: w.id, track: track(w), E: 0, go: 0, m: Infinity, s0: null, S: null };
    const mine = (all) => all.filter((p) => p.x || !w.sweeps || w.sweeps.some((c) => same(c, p.cell)));      // an O that cannot be moved is no business of the pen
    if (w.ring) { Object.assign(o, laps(w)); o.all = mine(o.sqs); const u = o.grips[0], e = o.dir(o.hi); o.ux = u.ux; o.uy = u.uy; o.ex = e.x; o.ey = e.y; }
    else if (STEP[w.dir] && w.way) {
      const q = wire({ cells: w.cells, dir: w.dir }, true), e = px(w.to), ue = (e.x - q.a.x) * q.tx + (e.y - q.a.y) * q.ty, d = ue > q.len / 2 ? 1 : -1, ux = q.tx * d, uy = q.ty * d;
      Object.assign(o, { q, d, ux, uy, ex: ux, ey: uy, lo: d > 0 ? q.lo : -q.hi, hi: ue * d, all: mine(q.all).map((p) => ({ s: p.u * d, cell: p.cell, x: p.x })).sort((a, b) => a.s - b.s), at: (s) => ({ x: q.a.x + ux * s, y: q.a.y + uy * s }), dir: () => ({ x: ux, y: uy }), s: (p) => (p.x - q.a.x) * ux + (p.y - q.a.y) * uy, off: (p) => (p.x - q.a.x) * -uy + (p.y - q.a.y) * ux }); o.grips = [o];
    } else {
      const C = w.cells.map(px), m = C.reduce((n, c) => ({ x: n.x + c.x / C.length, y: n.y + c.y / C.length }), { x: 0, y: 0 }), p = from ? px(from) : C[0], u = unit(m.x - p.x, m.y - p.y); return Object.assign(o, { heap: true, far: 1.35, ux: u.x, uy: u.y, ex: u.x, ey: u.y, lo: 0, hi: 0, bs: 0, base: p, cell: from, mid0: m, all: [], aside: [], at: () => p, dir: () => u, s: () => 0, off: (q) => Math.min(...C.map((c) => hyp(q.x - c.x, q.y - c.y))) });
    }
    o.aside = (w.sweeps || NOTHING).filter((c) => !o.all.some((q) => same(q.cell, c))).map((c) => { const p = px(c), s = clamp(o.near ? o.near(p.x, p.y) : o.s(p), o.lo, o.hi), q = o.at(s); return { cell: c, s: hyp(q.x - p.x, q.y - p.y) < z * 1.1 ? s : o.hi, x: false }; }); o.bs = o.lo; o.base = null; if (!from) return o;
    const on = (c) => { if (o.sqs) { const q = o.sqs.find((n) => same(n.cell, c)); return q ? q.s : null; } const p = px(c), s = o.s(p); return Math.abs(o.off(p)) < z * 0.3 && s > o.lo - z * 0.3 && s < o.hi + z * 0.3 ? s : null; };
    let c = from, s = on(c); if (w.from && (s === null || o.hi - s < z * 0.5)) { c = w.from; s = on(c); o.mid = true; } o.cell = c; o.base = px(c); o.bs = s === null ? o.lo : s; o.none = o.hi - o.bs < z * 0.4;
    if (w.ring && !STEP[w.dir]) { const p = o.at(Math.min(o.hi, o.bs + z * 0.95)), u = unit(p.x - o.base.x, p.y - o.base.y); o.ux = u.x; o.uy = u.y; } return o;
  }
  /* A heap is scribbled over: from (x, y) on always to the nearest square the pen has not been on, rather on than back, in one go and round every corner. skip: it has been there */
  function scribble(k, x, y, u, skip) {
    const all = k.w.cells.map((c) => Object.assign({ cell: c }, px(c))), Q = [{ x, y }], P = [{ x, y, s: 0 }], seen = []; let left = all.filter((c) => !skip || !skip.has(sq(c.cell))), h = u, s = 0; if (left.length < 2) left = all.slice().sort((a, b) => hyp(b.x - x, b.y - y) - hyp(a.x - x, a.y - y)).slice(0, 2);
    while (left.length) { const e = Q[Q.length - 1]; let b = null, w = 1e9; for (const c of left) { const d = hyp(c.x - e.x, c.y - e.y), v = d - (h ? 0.22 * ((c.x - e.x) * h.x + (c.y - e.y) * h.y) : 0); if (v < w) { w = v; b = c; } } left.splice(left.indexOf(b), 1); h = unit(b.x - e.x, b.y - e.y); if (hyp(b.x - e.x, b.y - e.y) > 3) Q.push(b); else seen.push({ s: 0, cell: b.cell, x: true }); }
    for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], p = Q[i - 2] || a, n = Q[i + 1] || b, m = Math.max(4, Math.ceil(hyp(b.x - a.x, b.y - a.y) / 6)); for (let j = 1; j <= m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, f = (A, B0, C, D) => 0.5 * (2 * B0 + (C - A) * t + (2 * A - 5 * B0 + 4 * C - D) * t2 + (3 * B0 - A - 3 * C + D) * t3), X = f(p.x, a.x, b.x, n.x), Y = f(p.y, a.y, b.y, n.y), l = P[P.length - 1]; s += hyp(X - l.x, Y - l.y); P.push({ x: X, y: Y, s }); } seen.push({ s, cell: b.cell, x: true }); }
    if (P.length < 3) P.push({ x: x + 4, y: y + 4, s: 6 }); const e = Object.assign(k, trail(P), { all: seen }).dir(k.hi); k.ex = e.x; k.ey = e.y; return k;
  }
  /* the points of a road from one s to another, either way. gap: between this one and the one before there is no paper */
  function steps(k, from, to) {
    const out = [], d = to < from ? -1 : 1, J = (k.jumps || NOTHING).slice(); let u = from; const put = (p, gap) => out.push({ x: p.x, y: p.y, s: u, gap }); put(k.at(u));
    while ((to - u) * d > 0.5) {
      const t = d > 0 ? Math.min(to, u + 7) : Math.max(to, u - 7), i = J.findIndex((q) => (d > 0 ? q.s > u + 0.01 && q.s - 2 <= t : q.s - 2 < u - 0.01 && q.s >= t)); u = t; if (i < 0) { put(k.at(u)); continue; }
      const j = J.splice(i, 1)[0]; u = d > 0 ? j.s - 2 : j.s; put(d > 0 ? j.a : j.b); u = d > 0 ? j.s : j.s - 2; put(d > 0 ? j.b : j.a, true);
    } return out;
  }

  let thumb = null, late = null, fly = null, mark = null, count = 0, real = 0;
  const say = (k, ...a) => { const f = Strike.on[k]; return f ? f(...a) : undefined; };

  // ================================================================ the hand
  /* What the glass says is old: the event took a few milliseconds to get here and the picture takes a frame to get out. A slash is the most
     predictable thing a hand does, so the tip is drawn where the finger will be by then. LEAD ms ahead, never more than REACH px */
  const LEAD = 12, REACH = 30;
  function begin(x, y, t, picky) {
    const q = Stage.screenToPage(x, y), hit = L().at(q.x, q.y, B().state.geo.cell * 0.56), p = { x, y, t };
    thumb = { raw: [p], ink: [p], i: 1, last: 0, far: 0, home: !!hit, on: false, pull: 0, sp: 0, vx: 0, vy: 0, bit: new Set(), drawn: [], stops: [], stop: null, seed: 1 + (count++ * 7) % 83, picky: !hit && picky > 1, near: !hit && picky > 0, S: null, roads: null, path: [], dir: null, cut: null }; L().touch = hit ? q : null; return !!hit;
  }
  const tail = (T) => T.raw[T.raw.length - 1];
  /* how fast was it there, px a millisecond, over the last 34 */
  function pace(T, i) { const p = T.raw[i]; let a = i; while (a > 0 && p.t - T.raw[a].t < 34) a--; const o = T.raw[a], dt = Math.max(6, p.t - (o.t2 || o.t)); return { vx: (p.x - o.x) / dt, vy: (p.y - o.y) / dt, sp: hyp(p.x - o.x, p.y - o.y) / dt }; }
  /* the point it came from, at least d px back, but not from before the point `from` */
  function before(T, i, d, from) { const p = T.raw[i]; let a = i - 1; while (a >= from && hyp(p.x - T.raw[a].x, p.y - T.raw[a].y) < d) a--; return a >= from ? T.raw[a] : null; }
  function to(x, y, t) {
    const T = thumb; if (!T) return; const p = tail(T); if (t <= p.t) t = p.t + 0.5; const d = hyp(x - p.x, y - p.y); if (d < 0.4) { p.t2 = t; return; }
    T.raw.push({ x, y, t }); T.far += d; Object.assign(T, pace(T, T.raw.length - 1)); const q = Stage.screenToPage(x, y); L().touch = q;
    if (!T.path.length) follow(T, { x, y, t }); else if (fly && fly.mine) { const k = T.dir.grip || T.dir, v = T.vx * k.ux + T.vy * k.uy; if (v > fly.v) fly.v = Math.min(6.5, v * 1.1); }      // nobody overtakes the pen
    think(T);
    /* Somebody who still has an X to put down may be looking for a square, and a strike can not be taken back. So a stroke that begins on a free square has to be plain before any ink shows */
    if (!T.on) T.on = T.near ? !!T.path.length || (T.sp > (T.picky ? 2.3 : 0.55) && T.far > 18) : T.far > (T.home ? 3 : 7);
  }
  /* pulled back, the ink comes back with it: what lies ahead of the finger is taken up again */
  function follow(T, p) {
    const q = T.ink; while (q.length > 1) { const a = q[q.length - 2], b = q[q.length - 1], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1; if (((p.x - b.x) * dx + (p.y - b.y) * dy) / d > -1 || Math.abs((p.x - b.x) * -dy + (p.y - b.y) * dx) / d > 16) break; q.pop(); } q.push(p);
  }
  function think(T) {
    if (!T.S) { const S = say('look', []); if (!S) return; T.S = S; T.roads = S.ways.map((w) => road(w)); }
    for (const n = T.raw.length; T.i < n && T.roads.length; T.i++) if (T.path.length) turning(T, T.i); else aiming(T, T.i); if (!T.roads.length) T.i = T.raw.length;
  }
  /* How plainly does this direction mean that road? 1: there is no doubt. Below 0: it means something else. The glass is shared out between everything one could mean, half way between two
     neighbours is the border, and near a border it takes longer to be sure. wide: how far off it may be if nothing else is there */
  const angle = (ax, ay, k) => Math.acos(clamp(ax * k.ux + ay * k.uy, -1, 1));
  function means(vx, vy, k, all, wide) {
    const a0 = angle(vx, vy, k), a = a0 * (k.far || 1); if (a0 > wide) return -1.3; let m = 1; for (const o of all) { if (o === k || !o) continue; const w = angle(k.ux, k.uy, o); if (w < 0.1) continue; const b = angle(vx, vy, o) * (o.far || 1); if (b < a) return -1.2; m = Math.min(m, (b - a) / w); } return clamp(m * 1.7);      // far: it has to be meant more plainly than the others
  }
  const WIDE = 0.9, best = (T) => T.roads.reduce((a, k) => (!a || k.go > a.go ? k : a), null);
  /* The first line. A finger along one of them, whichever is nearest. go: px that speak for it. They only count from where the finger came down: pulled back there it has said nothing yet,
     and whoever lifts it now has done nothing. (A hand that swings back a little before it slashes starts where it turned round.) A line that bends may be taken by any straight piece of it (grip).
     Squares and heaps have no direction: every px across them counts, whichever way, but much less if a line that is loaded as well lies just there and just so */
  function aiming(T, i) {
    const z = cellPx(), p = T.raw[i], o = before(T, i, 10, 0), c0 = T.raw[0], ds = Math.min(z, hyp(p.x - T.raw[i - 1].x, p.y - T.raw[i - 1].y)), sp = pace(T, i).sp; if (!o) return; const d = hyp(p.x - o.x, p.y - o.y), vx = (p.x - o.x) / d, vy = (p.y - o.y) / d, all = (T.grips = T.grips || [].concat(...T.roads.map((k) => k.grips || NOTHING))); let aimed = false, plain = false; const heaped = T.roads.some((k) => k.heap && k.off(p) < z * 0.62);
    for (const k of T.roads) {
      if (k.heap) continue; let top = null;
      for (const h of k.grips) {
        const s = h.s(p), off = Math.abs(h.off(p)) / z, out = Math.max(h.lo - s, s - h.hi, 0) / z; if (h.s0 === null) h.s0 = h.m = h.s(c0); h.m = Math.min(h.m, s);
        const g = T.near && (off > 0.62 || out > 0.6) ? (T.picky ? -1 : 0) : means(vx, vy, h, all, WIDE); if (g > 0.2) { aimed = true; if (off < 0.7 && out < 0.7 && angle(vx, vy, h) < 0.5) plain = true; } const c = heaped && g > 0 && angle(vx, vy, h) > 0.5 ? 0.4 : 1;
        h.E = Math.max(0, h.E + ds * g * c * (g <= 0 ? 1 : (off < 0.7 ? 1 - 0.15 * off : 0.9 / (1 + (off - 0.7) * 0.8)) * (h.part && out > 0.6 ? 0.5 : 1))); h.go = Math.min(h.E, s - (h.s0 - h.m > z * 0.25 ? h.s0 : h.m)); if (!top || h.go > top.go) top = h;
      } k.go = top.go; k.E = top.E; k.grip = top;
    }
    for (const k of T.roads) if (k.heap) { const on = k.off(p) < z * 0.62; k.E = Math.max(0, k.E + ds * (!on ? -0.4 : (plain ? 0.4 : 1.25) - (k.w.cells.length < 5 ? 0.3 * Math.min(1.2, hyp(p.x - k.mid0.x, p.y - k.mid0.y) / z) : 0.15))); k.go = k.E; }
    const b = best(T); if (T.on && !T.picky && b.go > 8) catches(T, b, p);
    const thr = T.picky ? (sp > 2.3 ? 0.3 : sp > 1.2 ? 1.25 : 99) * z : T.near && sp < 0.5 ? 1e9 : Math.max(22, lerp(heaped ? 1.1 : 0.78, heaped ? 0.95 : 0.34, smooth(0.2, 0.95, sp)) * z); if (b.go >= thr) return decide(T, b, i);
    /* Straight across one of them, and no other lies that way: it is cut all the same, and the pen turns to the side it was leaning to, or else to where it is worth more */
    if (!T.cut && !aimed && !heaped && (!T.picky || sp > 2.3)) for (const k of T.roads) { const h = k.heap ? null : k.grips.find((q) => { const s = q.s(p); return q.off(o) * q.off(p) <= 0 && s >= q.lo - z * 0.4 && s <= q.hi + z * 0.4; }); if (!h) continue; k.grip = h; T.cut = { k, x: p.x, y: p.y, lean: vx * h.ux + vy * h.uy }; break; }
    if (T.cut && (sp > 0.85 || hyp(p.x - T.cut.x, p.y - T.cut.y) > z * 0.3)) decide(T, side(T), i, true);
  }
  function side(T) { const { k, lean } = T.cut, twin = T.roads.find((q) => q.track === k.track && q !== k); if (!twin || lean > 0.25) return k; if (lean < -0.25) return twin; const a = say('look', [k.id]), b = say('look', [twin.id]); return a && b && b.total > a.total ? twin : k; }
  /* the brush catches on every X the finger has crossed before it is plain where it wants to go */
  function catches(T, k, p) { const h = k.grip || k, s = h.s(p), z = cellPx(); if (k.heap || Math.abs(h.off(p)) > z * 0.7) return; k.all.forEach((q) => { const id = q.cell.r + ',' + q.cell.c; if (q.x && !T.bit.has(id) && q.s < s + z * 0.12 && q.s > h.s0 - z * 0.45) { T.bit.add(id); say('bite', q.cell, T.bit.size); } }); }
  /* And on. The pen stands in a corner, or will in a moment, and the finger may be anywhere: only where it pulls counts. Going on the way it was going says nothing, so that is one more thing it could mean.
     Some pens may turn on any X they have run over (stops). To get there the finger slides back along what it has drawn, and that is one more thing it could mean as well, but it has to be plainer than a
     corner that lies nearly the same way. From then on (free) the finger is where it is: under it lies an X, and off it goes sideways. Whoever does not slide back and pulls where the pen, as it stands, has no
     way to go, means the next X that has one. A corner where the pen stands is as easy to hit as if there were no such pens */
  function turning(T, i) {
    const z = cellPx(), p = T.raw[i], o = before(T, i, 9, T.last); if (!o) return; const d = hyp(p.x - o.x, p.y - o.y), vx = (p.x - o.x) / d, vy = (p.y - o.y) / d, ds = Math.min(z, hyp(p.x - T.raw[i - 1].x, p.y - T.raw[i - 1].y)), D = T.dir, end = T.stops[0], some = T.stops.length > 1, s0 = D.P && !D.heap ? D.near(p.x, p.y) : 0, u = s0 ? D.dir(s0) : { x: D.ex, y: D.ey }, on = D.heap ? null : { ux: u.x, uy: u.y }; if (!on || Math.abs(vx * u.x + vy * u.y) < 0.9) { const q = T.raw[i - 1]; T.wild += ds; T.wx += p.x - q.x; T.wy += p.y - q.y; }
    const more = (k, v) => { k.go = k.E = Math.max(0, k.E + ds * v); }, stands = fly && fly.waits && fly.t - fly.w0 > 0.13; let thr = stands ? Math.max(12, z * 0.16) : Math.max(22, z * 0.3);
    /* The pen has long been round every corner of a line that bends, and the finger is still at its first straight piece: that says nothing (still). Later it may run along the rest of it, in search of an X */
    const loosen = (q) => { T.free = true; T.shift = q; T.roads.forEach((k) => { k.go = k.E = 0; }); const x = p.x + q.x, y = p.y + q.y; T.stop = T.stops.reduce((n, m) => (hyp(m.x - x, m.y - y) < hyp(n.x - x, n.y - y) ? m : n)); };
    if (D.P && !D.heap && !T.free) {
      const c = D.at(s0), near = (some || !stands) && s0 < D.hi - z * 0.5 && hyp(c.x - p.x, c.y - p.y) < z * 0.6 && angle(vx, vy, on) < 0.6; T.still = T.still && angle(vx, vy, T.still) < 0.5 && T.sp > 0.16 ? T.still : null;
      if (T.still || near) { T.roads.forEach((k) => more(k, -1)); T.far = { s: p.x * D.ex + p.y * D.ey, x: p.x, y: p.y }; if (!T.still && some && (T.slid += ds) > Math.max(20, z * 0.3)) loosen({ x: 0, y: 0 }); return; }
    }
    if (T.free) {
      const f = { x: p.x + T.shift.x, y: p.y + T.shift.y }, b = fits(T.roads, f, vx, vy), a = b ? angle(vx, vy, b.k) : 9, t = drawnBy(T, f, vx, vy), here = T.stops.reduce((n, q) => (hyp(q.x - f.x, q.y - f.y) + (q === T.stop ? 0 : z * 0.12) < hyp(n.x - f.x, n.y - f.y) + (n === T.stop ? 0 : z * 0.12) ? q : n)); thr = Math.max(14, z * 0.2);
      if (t < 0.45 && t < a + 0.15) { T.roads.forEach((k) => more(k, -1)); T.stop = here; } else if (b && b.v < 4.5) { T.roads.forEach((k) => more(k, k === b.k ? b.sure : -1)); if (b.k.E > 5) T.stop = b.k.stop; }
    } else {
      const N = end.roads, slide = some && on && !N.some((k) => k.track === D.track) ? { ux: -u.x, uy: -u.y, far: 1.7 } : null, all = N.filter((k) => !k.heap).concat(on || NOTHING, slide || NOTHING), plain = N.some((k) => !k.heap && angle(vx, vy, k) < 0.42) || (slide && angle(vx, vy, slide) < 0.42); let said = -1, a0 = 9; for (const k of N) { const m = k.heap && plain ? -1 : means(vx, vy, k, all, 1.15); if (m > said) { said = m; a0 = angle(vx, vy, k); } more(k, m); }
      if (D.ex !== undefined && p.x * D.ex + p.y * D.ey > T.far.s) T.far = { s: p.x * D.ex + p.y * D.ey, x: p.x, y: p.y };
      if (some) {
        const f1 = on ? angle(vx, vy, on) : 9; if (T.still && ((on && f1 > 0.95) || T.sp < 0.16)) T.still = null;      // until then it may be a thumb that swings a little
        if (D.pass > 1 && !D.P && on && f1 < 0.45 && (T.slid += ds) > z * 0.72) return loosen(shift(T));      // the way back is a pull of its own (Infinity Sign), but whoever goes on and on along it is looking for an X
        const s1 = shift(T), f = { x: p.x + s1.x, y: p.y + s1.y }, b = fits(T.roads.filter((k) => k.mid), f, vx, vy, true), a = b ? angle(vx, vy, b.k) : 9, r = slide ? angle(vx, vy, slide) : 9, ok = b && a < 0.9 && a < 0.75 * Math.min(r, f1) && (said <= 0 || (a0 > 0.5 && a + 0.44 < a0)) && !(T.still && f1 < 0.95); T.roads.forEach((k) => { if (k.mid) more(k, ok && k === b.k ? b.sure * 0.75 : -1); else if (ok && said > 0) more(k, -1); });
        T.slid = Math.max(0, T.slid + ds * (r < 0.6 && said <= 0 ? Math.cos(r) : f1 < 0.45 && D.pass > 1 ? 0 : -0.6)); T.stop = ok && b.k.E > 8 ? b.k.stop : end;
        if (T.slid > Math.max(20, z * 0.3)) return loosen(s1);
      }
      const h = N.find((k) => k.heap); if (h && T.wild - hyp(T.wx, T.wy) > z) return decide(T, h, i);      // much ink and nowhere to go: a scribble
    }
    /* seen that it may go on: a nudge will do. Not there yet, or only just: that has to be more than the hook every thumb makes at the end of a swipe */
    const b = best(T); if (!b) return; T.want = b.go / thr; if (b.go >= thr) decide(T, b, i);
  }
  /* Which of these is it, when the finger may be anywhere on what has been drawn? Where it pulls counts first, and then which of them lies under it (loose: is nearest to it, however far). v: how badly it
     fits, sure: how much better than the next one */
  function fits(list, f, vx, vy, loose) {
    const z = cellPx(); let b = null, n = 1e9, m = 1e9; for (const k of list) { const a = angle(vx, vy, k) / 0.5, x = f.x - k.base.x, y = f.y - k.base.y, o = Math.abs(x * -k.uy + y * k.ux) / z / 0.8, s = (x * k.ux + y * k.uy) / z, v = a * a + (loose || !k.mid ? Math.min(1.4, o * o) + 0.3 * o : o * o) + (s < -0.5 ? Math.min(loose || !k.mid ? 0.6 : 9, 6 * (-0.5 - s)) : 0) + (k.mid ? 0.35 : 0); if (v < n) { m = n; n = v; b = k; } else if (v < m) m = v; } return b && { k: b, v: n, sure: clamp(0.3 + 0.8 * (m - n)) };
  }
  /* The finger, laid onto the drawing. As long as it is anywhere near the line it is where it is, only somebody who has gone too far has stopped where the pen has. Done somewhere else on the page the
     farthest it got is where the pen stands */
  function shift(T) {
    const z = cellPx(), D = T.dir, e = T.stops[0], q = T.far, x = q.x - e.x, y = q.y - e.y, s = x * D.ex + y * D.ey; let off = Math.abs(x * -D.ey + y * D.ex); if (D.P) { const c = D.at(D.near(q.x, q.y)); off = hyp(q.x - c.x, q.y - c.y); } return off > z * 0.9 ? { x: -x, y: -y } : s > 0 && !D.P ? { x: -D.ex * s, y: -D.ey * s } : { x: 0, y: 0 };
  }
  /* does it only go along something that has been drawn already, one way or the other? How far off that is */
  function drawnBy(T, f, vx, vy) { const z = cellPx(); let a = 9; for (const k of T.drawn) { if (k.heap) continue; const s = k.P ? k.near(f.x, f.y) : clamp(k.s(f), k.lo, k.hi), c = k.at(s), u = k.dir(s); if (hyp(c.x - f.x, c.y - f.y) < z * 0.55) a = Math.min(a, Math.acos(clamp(Math.abs(vx * u.x + vy * u.y), 0, 1))); } return a; }
  /* the places from which one can go on: where the pen stands is the first, and then every X in the middle of what it has drawn */
  function stops(T) {
    const D = T.dir, z = cellPx(), e = px(D.w.out || D.w.to); T.stops = [{ x: e.x, y: e.y, mid: false, roads: [] }]; T.roads.forEach((k) => { let q = k.mid ? T.stops.find((n) => n.mid && hyp(n.x - k.base.x, n.y - k.base.y) < z * 0.3) : T.stops[0]; if (!q) T.stops.push((q = { x: k.base.x, y: k.base.y, cell: k.cell, mid: true, roads: [] })); q.roads.push(k); k.stop = q; });
    /* a heap lies where the rest of it is, not where the pen has just come from: that way is taken (back, or in search of an X) */
    if (!D.heap) T.roads.forEach((k) => { if (!k.heap) return; const C = k.w.cells.filter((c) => (D.sqs ? !D.sqs.some((q) => same(q.cell, c)) : Math.abs(D.off(px(c))) > z * 0.3)).map(px); if (!C.length) return; const n = C.length, u = unit(C.reduce((a, c) => a + c.x, 0) / n - k.base.x, C.reduce((a, c) => a + c.y, 0) / n - k.base.y); k.ux = u.x; k.uy = u.y; });
    T.stop = T.stops[0]; T.free = false; T.still = T.keys || D.pass > 1 ? null : D.grip && !D.base ? D.grip : { ux: D.ux, uy: D.uy }; T.slid = T.wild = T.wx = T.wy = 0; T.shift = null; const p = T.raw[T.last]; T.far = { s: D.ex === undefined ? 0 : p.x * D.ex + p.y * D.ey, x: p.x, y: p.y };
  }
  /* what it is called by now. The same line once more has no name, only a number */
  const COUNT = ['', '', '', '', '', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'], called = (k, n, drawn) => { const s = say('turn', k.w, n); k.pass = 1 + drawn.filter((q) => q.track === k.track).length; return k.pass > 1 ? '\u00d7' + k.pass : COUNT[n] || s; };
  /* it is plain. From here on there is no way back, and the pen is off */
  function decide(T, k, i, across) {
    T.path.push(k.id); T.last = i; T.want = 0; k.S = say('look', T.path) || { ways: [], lines: [] }; T.dir = k; T.on = true; k.name = called(k, T.path.length, T.drawn); T.drawn.push(k);
    if (T.path.length === 1) launch(T, k, i, across); T.roads = k.S.ways.map((w) => road(w, k.w.out || k.w.to)).filter((q) => !q.none); k.last = !T.roads.length; stops(T);
    if (T.path.length > 1) { const R = fly; R.queue.push(k); if (R.waits) { R.waits = false; proceed(R); } }
  }
  function lift(T) { const R = fly; if (!R || !R.mine) return; R.up = true; if (R.waits) { R.waits = false; proceed(R); } }
  function end(t, idle) {
    const T = thumb; if (!T) return null; thumb = null; L().touch = null; if (T.path.length) { lift(T); return 'strike'; } const p = tail(T), quick = t - (p.t2 || p.t) < 70 && T.sp > 0.42, z = cellPx();
    if (T.far < 12) return T.home ? 'tap' : null;
    if (!T.S) { if (!T.on) return null; T.up = quick; late = T; return 'strike'; }                    // they are still busy over there. It is looked at the moment they are done
    return loose(T, quick, z, idle);
  }
  /* The finger is gone before it was plain. A flick that is heading for one of them gets there; everything else was a change of mind, or somebody looking for a square */
  function loose(T, quick, z, idle) {
    const b = T.roads.length ? best(T) : null, i = T.raw.length - 1;
    /* slow and careful, from beside the line all along it, and up again where no X could go: that was no search for a square */
    if (b && idle && T.near && !T.picky && !T.on && b.go > z * 0.9) { decide(T, b, i); lift(T); return 'strike'; }
    if (b && quick && b.go > z * (T.picky ? 0.6 : 0.12) && (!T.picky || T.sp > 0.55)) { decide(T, b, i); lift(T); return 'strike'; }
    if (T.cut && quick) { decide(T, side(T), i, true); lift(T); return 'strike'; }
    if (!T.on || (b && quick && b.go < 4 && T.far > z * 0.6)) { if (T.on) dry(T); return quick && T.sp > 0.7 && T.far > 26 ? 'flung' : null; }
    dry(T); say('back'); return 'back';
  }
  /* the arrow keys pull too: the road that lies most that way. The pen stands and waits for the next one, and goes when it is let go */
  function key(dx, dy) {
    let T = thumb; if (T && !T.keys) return false; if (!T) { if (fly && !fly.dry) return false; const S = say('look', []), p = { x: -999, y: -999, t: 0 }; if (!S) return false; T = { keys: true, raw: [p], ink: [p], i: 1, last: 0, far: 0, on: false, pull: 1, sp: 0, vx: 0, vy: 0, bit: new Set(), drawn: [], stops: [], stop: null, seed: 1 + (count++ * 7) % 83, S, roads: S.ways.map((w) => road(w)), path: [], dir: null }; }
    /* first where the pen stands, then the next X that has a way there. Back along the line and on again: from one X to the next */
    const D = T.dir, far = (k) => (k.stop && T.stop ? hyp(k.stop.x - T.stop.x, k.stop.y - T.stop.y) : 0), dot = (k) => (T.path.length || k.heap ? k.ux * dx + k.uy * dy : Math.max(...k.grips.map((h) => h.ux * dx + h.uy * dy))), k = T.roads.filter((q) => dot(q) > (q.heap ? 0.9 : 0.6)).sort((a, b) => far(a) - far(b) || dot(b) - dot(a))[0];
    if (T.stops.length > 1 && Math.abs(D.ex * dx + D.ey * dy) > 0.6 && !(k && far(k) < 1)) { const s = (q) => (q.x - T.stop.x) * dx + (q.y - T.stop.y) * dy, q = T.stops.filter((n) => s(n) > 4).sort((a, b) => s(a) - s(b))[0]; if (q) { T.stop = q; return true; } }
    if (!k) return !!T.path.length; thumb = T; decide(T, k, 0); if (!T.roads.length) thumb = null; return true;
  }
  function release() { const T = thumb; if (!T || !T.keys) return false; thumb = null; lift(T); return true; }
  let ghost = null;                                           // ink that has nothing to do there: it dries up where it is
  function dry(T) { ghost = { t0: real, q: shown(T), seed: T.seed }; }

  /* the stroke as it is drawn: what the hand did, the tip a little ahead of it, and all of it drawn towards the line it means */
  function shown(T, t) {
    const p = T.ink[T.ink.length - 1], raw = T.ink.slice(); if (t !== undefined && T.sp > 0.2) { const k = Math.min(clamp(t - (p.t2 || p.t), 0, 16) + LEAD, REACH / T.sp); raw.push({ x: p.x + T.vx * k, y: p.y + T.vy * k, t: p.t + k }); }
    const q = Stroke.even(raw, 4.5), k = T.dir || (T.roads && T.roads.length ? best(T) : null), h = k && (k.grip || k); if (h && h.q && (T.dir || k.go > 8)) pull(q, h.q, T.pull); return q;
  }
  function pull(q, w, k) {
    const z = cellPx(); for (const p of q) { const u = (p.x - w.a.x) * w.tx + (p.y - w.a.y) * w.ty, d = (p.x - w.a.x) * -w.ty + (p.y - w.a.y) * w.tx, f = smooth(w.lo - z * 0.8, w.lo - z * 0.1, u) * smooth(w.hi + z * 0.8, w.hi + z * 0.1, u) * (1 - smooth(z * 0.62, z * 1.05, Math.abs(d))) * 0.92 * k; p.x += w.ty * d * f; p.y -= w.tx * d * f; }
  }

  // ================================================================ the pen
  const F0 = () => { const f = BT.Fx && BT.Fx.face; if (f) return f; const p = Stage.sceneToScreen(0, -190), k = V().s; return { x: p.x, y: p.y, w: 88 * k, h: 96 * k }; };
  const add = (R, x, y, v, f = 1) => { const n = R.p.length, o = R.p[n - 1], d = o ? hyp(x - o.x, y - o.y) : 0; if (o && d < 2) return; R.p.push({ x, y, v, s: o ? o.s + d : 0, f: (R.fat || 1) * f }); };
  /* off the page here, and in again there, without any way between */
  const leap = (R, q, v, f = 1) => { const o = tipOf(R); (R.gaps = R.gaps || []).push({ a: o.s, b: o.s + 2, edge: true, from: { x: o.x, y: o.y }, to: { x: q.x, y: q.y } }); R.p.push({ x: q.x, y: q.y, v, s: o.s + 2, f: (R.fat || 1) * f }); };
  const tipOf = (R) => R.p[R.p.length - 1];
  const fresh = (seed, v) => ({ p: [], cues: [], behind: [], queue: [], done: [], twigs: [], words: [], legs: [], born: new Set(), back: 0, later: [], splats: [], sprung: [], begun: 0, wait: [], gone: [], down: [], h: 0, tail: 0, v, k: 0, n: 0, stop: 7 + 9 * L().heat, seed, there: false, t: 0, dry: 0, W: width(), hold: 0, waits: false, up: false, up0: 0 });
  const free = (R) => [R.wait, R.gone, R.down].forEach((l) => l.splice(0).forEach((ok) => ok()));
  function start(R) { R.cues.sort((a, b) => a.s - b.s); if (fly) free(fly); fly = R; }
  function heading(R) { const p = R.p, n = p.length, b = p[n - 1]; let i = n - 2; while (i > 0 && hyp(b.x - p[i].x, b.y - p[i].y) < 14) i--; const a = p[Math.max(0, i)], d = hyp(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }; }
  function curve(R, c1, c2, e, v0, v1, f = 1) { const a = tipOf(R), len = hyp(c1.x - a.x, c1.y - a.y) + hyp(c2.x - c1.x, c2.y - c1.y) + hyp(e.x - c2.x, e.y - c2.y), n = Math.max(3, Math.ceil(len / 7)); const x0 = a.x, y0 = a.y; for (let i = 1; i <= n; i++) { const u = i / n, m = 1 - u; add(R, m * m * m * x0 + 3 * m * m * u * c1.x + 3 * m * u * u * c2.x + u * u * u * e.x, m * m * m * y0 + 3 * m * m * u * c1.y + 3 * m * u * u * c2.y + u * u * u * e.y, lerp(v0, v1, u), f); } }
  /* The hand has been understood for the first time. The ink under it is laid onto the road; from where the thumb came down it also runs back to the near edge, because nobody draws a short
     line; and the tip leaves the finger behind. A finger that did it somewhere else on the page is as good: then the pen starts where it was meant */
  function launch(T, k, i, across) {
    const z = cellPx(), p = T.raw[i], sp = pace(T, i).sp, H = k.grip || (k.P && !k.heap ? k.grips[0] : k), s = H.s(p), off = Math.abs(H.off(p)), R = fresh(T.seed, clamp(sp * 1.25, 3.2, 5.2)); R.mine = true; R.k = T.bit.size; T.pull = 1; const bitten = (c) => () => { if (T.bit.has(sq(c))) return; T.bit.add(sq(c)); R.k++; say('bite', c, R.k); };
    if (k.heap) {                                             // what the finger has crossed is done, and from there it goes on through all the others
      const base = off < z * 1.1 && T.far > z * 0.3 ? shown(T) : []; if (base.length > 2) { base.forEach((m) => add(R, m.x, m.y, m.v)); R.h = tipOf(R).s; k.w.cells.forEach((c) => { const q = px(c); if (R.p.some((m) => hyp(m.x - q.x, m.y - q.y) < z * 0.32)) bitten(c)(); }); }
      else { const e = k.w.cells.map(px).reduce((a, c) => (hyp(c.x - p.x, c.y - p.y) < hyp(a.x - p.x, a.y - p.y) ? c : a)), u = unit(p.x - T.raw[0].x, p.y - T.raw[0].y); if (T.on && T.far > z * 0.3) ghost = { t0: real, q: shown(T), seed: T.seed }; add(R, e.x - u.x * z * 0.4, e.y - u.y * z * 0.4, 1.2); add(R, e.x - u.x * z * 0.3, e.y - u.y * z * 0.3, 1.3); }
      const e = tipOf(R), h = heading(R); scribble(k, e.x, e.y, h, T.bit); run(R, k, 0, T.bit); start(R); return;
    }
    if (across && off < z * 1.2) {
      const q = shown(T); q.forEach((m) => add(R, m.x, m.y, m.v)); R.h = tipOf(R).s; const e = tipOf(R), h = heading(R), u = clamp(s, k.lo, k.hi), from = Math.min(k.hi - 1, u + z * 0.62), P = k.at(from), M = k.at(u + z * 0.12); curve(R, { x: e.x + h.x * z * 0.3, y: e.y + h.y * z * 0.3 }, M, P, 2.2, 1.4); twig(R, k, u, k.lo - z * 0.3, T.bit); run(R, k, from, T.bit);
    } else if (off < z * 0.85 && s < k.hi - z * 0.1 && s > k.lo - z) {
      const base = shown(T).filter((m, j, l) => !H.part || j > l.length - 3 || H.s(m) > H.lo - z * 0.1); let b0 = base[0]; const s0 = Math.min(H.s(b0), s), miss = s0 - k.lo; if (Math.abs(H.off(b0)) < z * 0.55 && miss > z * 0.2) { steps(k, k.lo - z * 0.3, s0 - 5).forEach((m) => (m.gap ? leap(R, m, 2.2) : add(R, m.x, m.y, 2.2))); R.back = R.p.length ? tipOf(R).s : 0; k.all.forEach((q) => { const a = k.dir(q.s); if (q.s < s0) R.behind.push({ s: q.s - k.lo + z * 0.3, f: q.x ? (k.P ? bitten(q.cell) : null) : () => say('over', q.cell, Math.atan2(-a.y, -a.x)) }); }); R.behind = R.behind.filter((q) => q.f).sort((m, n) => n.s - m.s); }
      base.forEach((m) => add(R, m.x, m.y, m.v)); R.tail = R.back; R.h = tipOf(R).s; k.all.concat(k.aside).forEach((q) => { const a = k.dir(q.s); if (!q.x && q.s >= s0 && q.s < s) say('over', q.cell, Math.atan2(a.y, a.x)); });
      const a = k.at(s + 4), b = k.at(Math.min(k.hi, s + 14)); curve(R, { x: lerp(tipOf(R).x, a.x, 0.5), y: lerp(tipOf(R).y, a.y, 0.5) }, a, b, sp, 1.6); run(R, k, Math.min(k.hi, s + 14), T.bit);
    } else { if (T.on && T.far > z * 0.3) ghost = { t0: real, q: shown(T), seed: T.seed }; const v = k.lo - z * 0.45, m = k.at(v); add(R, m.x, m.y, 1.3); run(R, k, v, T.bit); R.v = Math.max(R.v, 4.6); }
    start(R);
  }
  /* along a road, from s0 to the square it ends on, with a cue on every square. In the middle the hand is quick, and at the end it leans on the brush */
  function run(R, k, s0, bit) {
    const z = cellPx(), o = tipOf(R).s, end = k.hi, len = Math.max(1, end - s0), an = (s) => { const u = k.dir(s); return Math.atan2(u.y, u.x); }, lat = k.lat || 0, on = k.all.filter((q) => q.x), first = on.length ? on[0].s : 0, last = on.length ? on[on.length - 1].s : 0, fresh1 = R.hint ? NOTHING : sprouts(R, k), new1 = new Set(fresh1.map(sq)), hops = k.heap ? NOTHING : gapsOf(k).filter((q) => q.s > first && q.s < last && !new1.has(sq(q.cell)));
    /* over a gap that is not filled the brush skips like a stone: for a moment it hardly touches the paper */
    const f = (s) => hops.reduce((n, q) => { const d = Math.abs(s - q.s) / (z * 0.5 * q.k); return d < 1 ? Math.min(n, 1 - 0.8 * (1 - d * d)) : n; }, 1) * (k.fat || 1);
    steps(k, s0, end).forEach((q, i) => { if (!i) return; const u = clamp((q.s - s0) / len), v = 1.15 + 1.25 * Math.sin(Math.PI * u) * smooth(z, z * 3, len), w = f(q.s); if (q.gap) { leap(R, q, v, w); return; } const d = lat ? k.dir(q.s) : null, m = lat ? lat * smooth(0, z, q.s - s0) * smooth(0, z, end - q.s) : 0; add(R, q.x + (d ? d.y * m : 0), q.y - (d ? d.x * m : 0), v + (w < 0.9 ? 1.5 : 0), w); });
    for (const q of k.all.concat(k.aside)) { if (q.s < s0 - z * 0.1 || q.s > end + 2) continue; const at = o + Math.max(0, q.s - s0 - (q.x ? 0 : z * 0.16)); if (!q.x) R.cues.push({ s: at, f: () => say('over', q.cell, an(q.s)) }); else if (!(bit && bit.has(sq(q.cell)))) R.cues.push({ s: at, f: () => { R.k++; say('bite', q.cell, R.k); }, stop: q.s < end - 2 ? R.stop : 0 }); }
    /* and X's that come up by themselves: under the pen while it goes over them, or all together where it stops */
    fresh1.forEach((c, i) => { const p = px(c), s = k.heap ? null : k.P ? k.near(p.x, p.y) : clamp(k.s(p), k.lo, k.hi), q = s === null ? null : k.at(s), here = q && s >= s0 && hyp(q.x - p.x, q.y - p.y) < z * 0.4; R.cues.push({ s: o + (here ? s - s0 : end - s0) + (here ? z * 0.1 : 1), f: () => sprout(R, c, here ? 0 : 0.05 * i), stop: here ? R.stop * 0.6 : 0 }); });
    (k.bends || NOTHING).forEach((q) => { if (q.s > s0) R.cues.push({ s: o + q.s - s0, f: () => bounce(R, q), stop: R.stop * 0.5 }); }); (k.jumps || NOTHING).forEach((q) => { if (q.s > s0) R.cues.push({ s: o + q.s - s0, f: () => { hear('slash', { pitch: 5, vol: 0.7 }); say('edge', q); spill(q.b, k.dir(q.s + 4)); } }); });
    if (!R.hint && slants(k.w.dir) && own('sash') > 2) for (const d of [1, -1]) lane(R, k, s0, o, d);
    R.road = k; R.roadEnd = tipOf(R).s; R.legs.push({ k, a: R.begun || 0, b: R.roadEnd }); if (k.w && k.w.out) dive(R, k); R.cues.push({ s: tipOf(R).s + 0.5, f: () => land(R, k) }); R.cues.sort((a, b) => a.s - b.s);
  }
  /* what somebody carries, and how good it is: 0..3, or -1 */
  const own = (id) => { const M = BT.Marks && BT.Marks.all, g = M && M.own && M.own[id]; return g === undefined || g === null ? -1 : g; }, hear = (n, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(n, o); };
  /* squares on it that are no X and no O, with their s. k: how long a gap is, in squares */
  function gapsOf(k) {
    const all = k.sqs || (k.q ? k.q.all.map((q) => ({ cell: q.cell, s: q.u * k.d, x: q.x })) : NOTHING), y = slants(k.w.dir) ? 1.3 : 0.9; return all.filter((q) => !q.x && !B().state.on.get((q.cell.r + 1) * 20 + q.cell.c + 1)).map((q) => ({ cell: q.cell, s: q.s, k: y }));
  }
  /* X's that come by themselves while the pen goes along here (Fountain Pen, Corner Tabs, Pangaea): R.stroke may say which (marks). If it does not: what is loaded afterwards stands on squares where
     there is nothing now, or an O that goes */
  function sprouts(R, k) {
    const S = k.S, E = B().state; if (!S) return NOTHING; const mine = new Set(S.made.map(sq)), out = [], gone = new Set((k.w.sweeps || NOTHING).map(sq)), list = S.marks || [].concat(...S.lines.map((l) => l.cells));
    for (const c of list) { const id = sq(c), n = (c.r + 1) * 20 + c.c + 1, m = E.on.get(n), g = E.stickers && E.stickers.get(n); if (R.born.has(id) || mine.has(id) || c.r < 0 || c.c < 0 || c.r >= E.rows || c.c >= E.cols || (m && (m.who === 'X' || !gone.has(id))) || (g && g.id === 'rainbow')) continue; R.born.add(id); out.push({ r: c.r, c: c.c }); } return out;
  }
  function sprout(R, c, wait) { const go = () => { if (fly !== R) return; if (B().stamp(c.r, c.c)) { R.sprung.push(c); hear('slam_x', { step: R.n + 1, vol: 0.55 }); } }; if (wait) R.later.push({ t: R.t + wait, f: go }); else go(); }
  /* it hits the edge of the page and comes back: what is wet goes on */
  function bounce(R, q) { const F = BT.Fx; if (F && F.burst) { F.burst(q.x, q.y, { space: 'screen', n: 9, color: BLUE, dir: q.an, spread: 2.3, speed: 300, size: 6 }); F.burst(q.x, q.y, { space: 'screen', n: 4, color: INK, dir: q.an, spread: 1.6, speed: 220, size: 4 }); } hear('snag', { step: 3 }); say('edge', q); if (!Stage.calm) Stage.shake(0.07); R.splats.push({ x: q.x, y: q.y, an: q.an, t0: R.t, seed: 1 + (Math.round(q.x + q.y) % 50) }); }
  function spill(p, u) { const F = BT.Fx, z = cellPx(); if (F && F.burst) F.burst(p.x + u.x * z * 0.5, p.y + u.y * z * 0.5, { space: 'screen', n: 7, color: BLUE, dir: Math.atan2(u.y, u.x), spread: 1.1, speed: 320, size: 6 }); }
  /* Three squares wide: a dry brush on either side goes with it, and what stands there is in its way */
  function lane(R, k, s0, o, d) {
    const z = cellPx(), h = B().state.geo.H / 2 - 5, Q = { p: [], gaps: [], h: 0, end: 0, cues: [], tied: o - z * 0.25 * (d > 0 ? 1 : 1.6), dry: true, seed: d }, b0 = R.legs.length ? k.bs : k.lo - z * 0.2; let cut = false; Q.tied -= s0 - b0;
    steps(k, b0, k.hi + z * 0.2).forEach((q) => { const u = k.dir(q.s), x = q.x - u.y * d * z * 0.68, y = q.y + u.x * d * z * 0.68, m = Stage.screenToPage(x, y), l = Q.p[Q.p.length - 1]; if (q.gap) cut = true; if (Math.abs(m.x) > 194 || Math.abs(m.y) > h) { cut = true; return; } const n = l ? (cut ? 2 : hyp(x - l.x, y - l.y)) : 0; if (l && cut) Q.gaps.push({ a: l.s, b: l.s + 2, from: l, to: { x, y } }); cut = false; if (!l) Q.tied += q.s - b0; Q.p.push({ x, y, v: 2.3, s: l ? l.s + n : 0, f: 1 }); });
    if (Q.p.length < 4) return; Q.end = Q.p[Q.p.length - 1].s; R.twigs.push(Q);
  }
  /* There is a hole in the page where it stops (Computers). It goes in at full length and comes out of the other one, still going the same way: between the two there is no ink, only a
     moment. R.gaps: {a, b} px along it with no paper under them, from and to: where on the glass */
  function dive(R, k) {
    const z = cellPx(), o = tipOf(R), e = px(k.w.out), a = o.s, b = a + z * 1.1, x = e.x - k.ex * z * 0.34, y = e.y - k.ey * z * 0.34, G = { a, b, from: { x: o.x, y: o.y }, to: e, t0: 0, t1: 0 };
    (R.gaps = R.gaps || []).push(G); R.p.push({ x, y, v: 2.4, s: b, f: R.fat || 1 }); for (let i = 1; i <= 5; i++) add(R, lerp(x, e.x, i / 5), lerp(y, e.y, i / 5), 2.2 - 0.3 * i);
    R.cues.push({ s: a, f: () => { G.t0 = R.t; say('dive', k.w); }, stop: Stage.calm ? 0 : 26 }, { s: b, f: () => { G.t1 = R.t; } });
  }
  /* the stroke in as many pieces as it is in. What leaves over the edge of the paper is cut off by it, there and where it comes in again */
  function lay(g, R, q, o) {
    if (!R.gaps || !R.gaps.length) { Stroke.paint(g, q, o); return; } const end = o.to === undefined ? q[q.length - 1].s : o.to, cut = R.gaps.filter((G) => G.edge); let at = o.from || 0; if (cut.length) { g.save(); brim(g, cut); }
    for (const G of R.gaps) { if (G.a >= end) break; if (G.a - at > 2) Stroke.paint(g, q.slice(0, q.findIndex((p) => p.s >= G.b - 0.01)), Object.assign({}, o, { from: at, to: G.a, tip: 0 })); at = Math.max(at, G.b); }
    if (end - at > 2) { const i = q.findIndex((p) => p.s >= at - 0.01); Stroke.paint(g, at > (o.from || 0) ? q.slice(i) : q, Object.assign({}, o, { from: at }, at > (o.from || 0) && R.gaps.some((G) => G.edge && Math.abs(G.b - at) < 0.1) ? { tail: 0, tilt: 0 } : null)); } if (cut.length) g.restore();
  }
  /* everywhere but outside the paper just there where it goes out and comes in: the rest of the stroke may leave the page as it likes */
  function brim(g, cut) {
    const h = B().state.geo.H / 2, z = B().state.geo.cell * 1.4; Stage.page(g); g.beginPath(); g.rect(-3000, -3000, 6000, 6000);
    for (const G of cut) for (const p of [G.from, G.to]) { const q = Stage.screenToPage(p.x, p.y), a = Math.max(-200, q.x - z), b = Math.min(200, q.x + z); if (q.x > 200) g.rect(200, q.y - z, z, 2 * z); if (q.x < -200) g.rect(-200 - z, q.y - z, z, 2 * z); if (b > a && q.y > h) g.rect(a, h, b - a, z); if (b > a && q.y < -h) g.rect(a, -h - z, b - a, z); }
    Stage.screen(g); g.clip('evenodd');
  }
  /* All the ink of a stroke that is still one. From the fourth line on the older ones are a layer of their own, thinner and dry (dries), and the last two lie on top with their edge of light: that way it can
     still be seen which way it went */
  function inks(g, R, q, o) {
    const n = R.legs.length, a = n > 3 ? R.legs[n - 2].a : 0; if (a <= (o.from || 0) + 9) { lay(g, R, q, o); return; } const end = o.to === undefined ? q[q.length - 1].s : o.to;
    lay(g, R, q, Object.assign({}, o, { to: Math.min(end, a + R.W * 0.6), tip: 5, wet: 0, flecks: 0.5 })); if (end > a + 2) lay(g, R, q, Object.assign({}, o, { from: a }));
  }
  /* what lies to the side of it: lines nobody has drawn, the other half of one, the ends it has left behind when it turned in the middle (old: since when they dry) */
  function strays(g, R, eat) {
    for (const Q of R.twigs) { const u = Q.old === undefined ? 0 : Stage.calm ? 1 : clamp((R.t - Q.old) / 0.12); if (Q.h - eat(Q) > 6) lay(g, Q, Q.p, { w: R.W * (Q.dry ? 0.56 : lerp(0.94, 0.5, u)) * (Q.f || 1), seed: R.seed + 3 + (Q.seed || 0) * 7, from: eat(Q), to: Q.h, wet: Q.dry || u ? 0 : 0.6, tip: 6, tail: Q.old === undefined ? 4 : 0, soaked: Q.dry ? -0.16 : lerp(0.14, -0.1, u), reach: 1e9, flecks: Q.old === undefined ? 1 : 0 }); }
    /* where it has hit the edge: a splat that is flat on that side */
    for (const q of R.splats) { const u = Stage.calm ? 1 : clamp((R.t - q.t0) / 0.1), z = cellPx() * 0.4 * outBack(u) * (R.dry ? 1 - clamp(R.dry / R.secs) : 1); if (z < 1 || (R.over && R.tail > 60)) continue; g.save(); g.translate(q.x, q.y); g.rotate(q.an); for (const [e, c] of [[3, LIGHT], [0, BLUE_D]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 14; i++) { const v = i / 14 * TAU, r = z * (i % 2 ? 0.52 : 0.86 + 0.42 * noise1(i * 2.3, q.seed)) + e, x = Math.cos(v) * r * 0.62, y = Math.sin(v) * r * 1.25; g[i ? 'lineTo' : 'moveTo'](Math.max(x, -z * 0.12 - e), y); } g.closePath(); g.fill(); } g.restore(); }
  }
  /* the picture jumps at both ends, a few rows at a time, the way a screen does that has swallowed something */
  function hiccup(g, R) {
    const z = cellPx(); for (const G of R.gaps || NOTHING) if (!G.edge) for (const [c, t0, n] of [[G.from, G.t0, 3], [G.to, G.t1, 8]]) {
      const u = t0 ? (R.t - t0) / 0.24 : 1; if (u >= 1 || Stage.calm) continue; const f = Math.floor(R.t * 26);
      for (let i = 0; i < 6; i++) { const y = c.y + (i - 2.5) * z * 0.17, w = z * (0.36 + 0.4 * Math.abs(noise1(i * 2.7 + f, n))) * (1 - u * u), x = c.x + noise1(i * 1.9 + f * 3.1, n + 4) * z * 0.55; g.fillStyle = INK; g.fillRect(x - w / 2 - 3, y - 3, w + 6, z * 0.09 + 6); g.fillStyle = i % 3 === 1 ? LIGHT : i % 3 ? BLUE_L : BLUE; g.fillRect(x - w / 2, y, w, z * 0.09); }
    }
  }
  /* While it goes along, the wet string under it is taken up. A string that bends knows by its X's how far along it is (BT.Loaded.along) */
  function eats(R) {
    const k = R.road; if (!k || k.heap) return; const s = Math.min(k.hi, k.hi - (R.roadEnd - R.h)), s0 = R.back > 0 && R.n < 1 ? k.lo + R.back : k.lo - 99;
    L().lines.forEach((q) => {
      if (q.track !== k.track) return; if (k.sqs) { const U = L().along(q), P = q.cells.map((c, i) => { const n = k.sqs.find((m) => same(m.cell, c)); return n ? { s: n.s, u: U[i] } : null; }).filter(Boolean).sort((a, b) => a.s - b.s); if (P.length < 2) return; const u = (v) => { if (v <= P[0].s) return P[0].u; for (let i = 1; i < P.length; i++) if (v <= P[i].s) return lerp(P[i - 1].u, P[i].u, (v - P[i - 1].s) / (P[i].s - P[i - 1].s || 1)); return P[P.length - 1].u; }, a = u(s0), b = u(s), up = P[P.length - 1].u > P[0].u; L().cut(q, up && s0 < P[0].s ? 0 : Math.min(a, b), !up && s0 < P[0].s ? 1 : Math.max(a, b)); return; }
      const c = q.cells, a = k.s(px(c[0])), b = k.s(px(c[c.length - 1])), u = (v) => (v - a) / ((b - a) || 1); L().cut(q, Math.min(u(s0), u(s)), Math.max(u(s0), u(s)));
    });
  }
  /* it slams onto the last square. For three frames nothing moves, and only then the question is what comes next */
  function land(R, k) { const n = R.made || 0; if (k.S) { k.made = k.S.made[n] || null; R.made = k.S.made.length; } R.n++; R.at = k; R.done.push(k); R.slam = R.t; if (BT.Marks && BT.Marks.hit && !k.heap) BT.Marks.hit(k.w.to); say('land', k.w.out ? Object.assign({}, k.w, { to: k.w.out }) : k.w, R.n, k.S, k.made); R.hold = Stage.calm ? 30 : 48; R.then = () => proceed(R); }
  function proceed(R) {
    const k = R.at, q = R.queue.shift(); if (q) { corner(R, q); return; }
    if (R.up || !k.S || !k.S.ways.length || k.last) { finish(R); return; } R.waits = true; R.w0 = R.t; R.sl = R.goal = tipOf(R).s; R.lit = null; say('wait', R.n, k.S);
  }
  /* where on the stroke that square is: the last time it went over it */
  function spot(R, c) { const p = px(c), z = cellPx() * 0.45; for (let j = R.legs.length - 1; j >= 0; j--) { const l = R.legs[j]; let s = null, w = z; for (const q of R.p) { if (q.s < l.a - 1 || q.s > l.b + 1) continue; const d = hyp(q.x - p.x, q.y - p.y); if (d < w) { w = d; s = q.s; } } if (s !== null) return s; } return tipOf(R).s; }
  /* It turns in the middle of what it has drawn: the ink runs back to that X and goes on from there. What it leaves behind dries where it lies, for the line has been drawn all the same */
  function back(R, k) {
    const s = spot(R, k.cell); let i = 1; while (i < R.p.length - 1 && R.p[i].s < s) i++; if (tipOf(R).s - R.p[i].s < 8) return; const e = R.p[i], at = e.s;
    if (R.hint) { for (let j = R.p.length - 2; j >= i; j -= 2) add(R, R.p[j].x, R.p[j].y, 1.6); return; }
    const rest = R.p.splice(i + 1), Q = { p: [Object.assign({}, e, { s: 0 })].concat(rest.map((q) => Object.assign(q, { s: q.s - at }))), gaps: (R.gaps || NOTHING).filter((G) => G.a >= at).map((G) => Object.assign({}, G, { a: G.a - at, b: G.b - at })), cues: [], old: R.sl !== undefined && R.sl < at + 9 ? -1 : R.t, f: e.f };
    Q.h = Q.end = Q.p[Q.p.length - 1].s; if (R.gaps) R.gaps = R.gaps.filter((G) => G.a < at); R.twigs.push(Q); R.words.forEach((w) => { w.s = w.k.hi; }); R.h = Math.min(R.h, at); R.legs.forEach((l) => { l.a = Math.min(l.a, at); l.b = Math.min(l.b, at); }); R.tail = Math.min(R.tail, at);
  }
  /* what has been drawn before is drying: with every line that joins it a little thinner, and the brush shows */
  function dries(R) { const l = R.legs[R.legs.length - 1]; if (!l || R.legs.length < 2 || R.hint) return; for (const p of R.p) { if (p.s >= l.a) break; p.f *= 0.88; p.d = Math.min(0.5, (p.d || 0) + 0.09); } R.twigs.forEach((Q) => { Q.f = (Q.f || 1) * 0.88; }); }
  /* Round the corner without lifting: a little past it, and back into the new road. On the same line once more: it turns on its heel, and the way back is fatter than the way there. If the line goes on behind
     the corner as well, the ink runs along that half by itself */
  function corner(R, k) {
    if (R.told) k.name = called(k, R.n + 1, R.done); if (k.mid) back(R, k); else if (R.sl !== undefined) R.h = Math.min(R.h, Math.max(R.sl, 0)); R.sl = undefined; dries(R);
    const z = cellPx(), e = tipOf(R), a = e.s, h = heading(R), same1 = R.at && k.track === R.at.track && !k.mid && !k.heap; R.begun = a; R.stop *= 0.8; R.slow = 1.2; R.v = 1.7 + 0.35 * R.n; R.gain = 0.034 + 0.006 * R.n; k.fat = k.pass > 1 ? [1, 1, 1.32, 1.6, 1.82][Math.min(4, k.pass)] : 1; k.lat = same1 ? z * 0.05 * (k.pass % 2 ? 1 : -1) : 0;
    if (k.heap) { scribble(k, e.x, e.y, h, new Set([sq(k.cell)])); run(R, k, 0); }
    else {
      const bs = k.none ? k.lo : k.bs, s = Math.min(k.hi, bs + z * 0.52), b = k.at(s), u = k.dir(Math.min(k.hi, bs + z * 0.1)), X = { x: -h.y * k.lat, y: h.x * k.lat };
      if (same1) { const n = unit(X.x, X.y); curve(R, { x: e.x + h.x * z * 0.2, y: e.y + h.y * z * 0.2 }, { x: e.x + h.x * z * 0.34 - n.x * z * 0.02, y: e.y + h.y * z * 0.34 - n.y * z * 0.02 }, { x: e.x + h.x * z * 0.3 + n.x * z * 0.17, y: e.y + h.y * z * 0.3 + n.y * z * 0.17 }, 1, 1.1, 1.1); curve(R, { x: e.x + h.x * z * 0.24 + n.x * z * 0.3, y: e.y + h.y * z * 0.24 + n.y * z * 0.3 }, { x: b.x - u.x * z * 0.3 + n.x * z * 0.12, y: b.y - u.y * z * 0.3 + n.y * z * 0.12 }, b, 1.1, 1.5, k.fat); }
      else curve(R, { x: e.x + h.x * z * 0.3 - u.x * z * 0.06, y: e.y + h.y * z * 0.3 - u.y * z * 0.06 }, { x: e.x + h.x * z * 0.2 + u.x * z * 0.26, y: e.y + h.y * z * 0.2 + u.y * z * 0.26 }, b, 1, 1.5);
      if (!same1 && !k.none && bs - k.lo > z * 0.5) twig(R, k, bs, k.lo - z * 0.3); run(R, k, s);
    }
    if (k.name && !k.heap) { const w = flat(k, k.none ? k.lo : k.bs); if (k.pass > 1 || k.S && k.S.ways.some((q) => track(q) === k.track)) w[1] -= z * 0.55; R.words = R.words.filter((q) => q.k.track !== k.track); R.words.push({ str: k.name, k, a: w[0] + z * 0.42, b: w[1] - z * 0.42, end: R.roadEnd, n: R.n + 1 }); }
  }
  /* the longest straight piece of a road from there on: room for a word */
  function flat(k, from) { const z = cellPx(), P = [from]; (k.bends || NOTHING).forEach((q) => { if (q.s > from) P.push(q.s); }); (k.jumps || NOTHING).forEach((q) => { if (q.s > from) P.push(q.s - z * 0.4, q.s + z * 0.4); }); P.push(k.hi); let w = [from, k.hi], d = -1; for (let i = 1; i < P.length; i++) if (P[i] - P[i - 1] > d + 4) { d = P[i] - P[i - 1]; w = [P[i - 1], P[i]]; } return w; }
  /* What it is called by now is written by the pen itself, into the stroke, while it goes: a letter for every bit of the way. On a stroke that goes left or up it still reads the right way round */
  function named(g, R, q) {
    const F = BT.Fx; if (!F || !F.letters) return; const { k } = q, n = q.str.length, room = q.b - q.a, size = Math.min(R.W * 0.92 * (1 + ((k.fat || 1) - 1) * 0.8), room / (n * 0.6)); if (size < 9) return; const s = (q.s = Math.max(q.s || -1e9, k.hi - (q.end - R.h))), c = (q.a + q.b) / 2, d = k.dir(c), back = d.x < -0.2 || (Math.abs(d.x) <= 0.2 && d.y < 0), m = k.at(c), off = R.there ? clamp((R.t - (R.t1 = R.t1 || R.t)) / 0.1) : 0; if (off >= 1) return;
    g.save(); g.translate(m.x, m.y); g.rotate(Math.atan2(d.y, d.x) + (back ? Math.PI : 0)); g.scale(1, 1 - off); F.letters(g, q.str, 0, size * 0.03, size, LIGHT, INK, (i) => { const at = q.a + room * 0.5 + (i - (n - 1) / 2) * size * 0.6 * (back ? -1 : 1), u = clamp((s - at) / (size * 1.6)); return { s: u <= 0 ? 0.001 : lerp(1.7, 1, outCubic(u)), y: 0, r: (1 - u) * 0.5 }; }); g.restore();
  }
  /* letters are painted once and kept. The first time must not be in the middle of a pull: names, one after the other, while nobody does anything. -> false when there is nothing left */
  let inked1 = '', names1 = [];
  function warm(names) { const W = Math.round(width()), F = BT.Fx; if (inked1 !== W + '/' + V().dpr) { inked1 = W + '/' + V().dpr; names1 = names.concat(COUNT, '\u00d72', '\u00d73', '\u00d74').filter(Boolean); } if (!names1.length || !F || !F.letters) return false; F.letters(Ink.canvas(8, 8).getContext('2d'), names1.shift(), 0, 0, W * 0.92, LIGHT, INK); return true; }
  /* Lifted, or nowhere left to go. Now it counts. It draws breath, the longer the more there is, and everything that is loaded goes off at once: what the pen has not been through is cut by itself */
  function finish(R) {
    const o = R.told || say('commit', R.done.map((k) => k.id)) || {}; if (R.sl !== undefined) { R.h = Math.min(R.h, R.sl); R.sl = undefined; } R.over = true; R.flat = tipOf(R).s; R.down.splice(0).forEach((ok) => ok()); say('off'); (o.rest || []).forEach((ln) => strand(R, strung(ln, true), o.gone));
    R.hold = Stage.calm ? 0 : Math.min(130, 18 + 30 * (R.n + (o.rest || []).length - 1)); R.v = 4.6 + 0.4 * R.n; R.gain = 0.02; leave(R, o.kill ? brow() : null); R.cues.sort((a, b) => a.s - b.s);
  }
  /* a stroke of its own, without a hand: the other half of a line that was cut in the middle, or one that nobody has drawn. Starts at the end that is nearer to the pen */
  function strip(k, from, to, v) { const Q = { p: [], gaps: [], h: 0, end: 0, cues: [] }; steps(k, from, to).forEach((m) => { const o = Q.p[Q.p.length - 1], d = o ? (m.gap ? 2 : hyp(m.x - o.x, m.y - o.y)) : 0; if (o && m.gap) Q.gaps.push({ a: o.s, b: o.s + 2, edge: true, from: { x: o.x, y: o.y }, to: { x: m.x, y: m.y } }); Q.p.push({ x: m.x, y: m.y, v: v(o ? o.s + d : 0), s: o ? o.s + d : 0, f: 1 }); }); Q.end = Q.p[Q.p.length - 1].s; return Q; }
  function twig(R, k, from, to, bit) { const Q = strip(k, from, to, () => 1.5); k.all.concat(k.aside || NOTHING).forEach((c) => { if (c.s > from - 2) return; if (!(c.x && bit && bit.has(sq(c.cell)))) Q.cues.push({ s: from - c.s, f: () => { const u = k.dir(c.s); if (c.x) say('bite', c.cell, ++R.k); else say('over', c.cell, Math.atan2(-u.y, -u.x)); } }); }); Q.cues.sort((a, b) => a.s - b.s); R.twigs.push(Q); }
  function strand(R, k, gone) {
    const z = cellPx(), e = tipOf(R), a = k.lo - (k.heap || k.loop ? 0 : z * 0.34), b = k.hi + (k.heap || k.loop ? 0 : z * 0.34), A = k.at(a), D = k.at(b), d = hyp(A.x - e.x, A.y - e.y) < hyp(D.x - e.x, D.y - e.y) ? 1 : -1, Q = strip(k, d > 0 ? a : b, d > 0 ? b : a, (s) => 1.4 + 1.6 * s / (b - a));
    k.all.forEach((c) => Q.cues.push({ s: d > 0 ? c.s - a : b - c.s, f: () => { const u = k.dir(c.s); if (c.x) say('bite', c.cell, ++R.k); else if (!gone || gone.has(sq(c.cell))) say('over', c.cell, Math.atan2(u.y * d, u.x * d)); } })); Q.cues.sort((m, n) => m.s - n.s); R.twigs.push(Q);
  }
  /* a loaded line, or one from an event, as a road from its first X to its last, the way its string hangs there (BT.Loaded.bones). whole: a straight one from edge to edge of the page */
  function strung(ln, whole) {
    if (STEP[ln.dir] && !ln.over) { const q = wire(ln, whole); return { ln, lo: q.lo, hi: q.hi, at: (s) => ({ x: q.a.x + q.tx * s, y: q.a.y + q.ty * s }), dir: () => ({ x: q.tx, y: q.ty }), all: q.all.map((c) => ({ s: c.u, cell: c.cell, x: c.x })) }; }
    const N = L().bones(ln), E = (p) => Stage.pageToScreen(p.x, p.y); if (ln.dir === 'blob') { const p = px(ln.cells[0]), k = scribble({ w: { cells: ln.cells }, heap: true, ln }, p.x, p.y, null); return k; }
    const legs = N.map((b, i) => ({ a: E(b[0]), b: E(b[1]), jump: !!b.o1 && i < N.length - 1 })), k = pave(legs), U = [], z = cellPx(); ln.cells.forEach((c) => { const p = px(c); let s = null, w = 1e9; legs.forEach((l) => { const v = k.near(p.x, p.y, l.s0, l.s1), q = k.at(v), d = hyp(q.x - p.x, q.y - p.y); if (d < w - z * 0.05) { w = d; s = v; } }); U.push({ s, cell: c, x: true }); }); return Object.assign(k, { ln, loop: !!N.loop, all: U.sort((a, b) => a.s - b.s) });
  }
  /* nobody's finger: the button, the keyboard. o.ways: one after the other, each with S, what R.stroke said about it */
  function go(o) {
    let at = null; const list = o.ways.map((w) => { const k = road(w, at); k.S = w.S || null; at = w.out || w.to; return k; }); if (!list.length) return; const R = fresh(1 + (count++ * 7) % 83, 3.6), k = list[0], z = cellPx(); if (k.heap) { const c = k.w.cells[0], p = px(c), h = unit(k.ux || 0.7, k.uy || 0.7); scribble(k, p.x - h.x * z * 0.4, p.y - h.y * z * 0.4, h); } const v = k.lo - (k.heap ? 0 : z * 0.62), m = k.at(v); R.told = o; R.up = true; R.queue = list.slice(1); add(R, m.x, m.y + 5, 1.2); run(R, k, v); start(R);
  }
  const clip = (x, y) => ({ x: clamp(x, -70, V().W + 70), y: clamp(y, V().top - 10, V().H - 90) });
  /* through one line, from one end to the other, with a cue on every X. from: how much of it the thumb has done already */
  function through(R, w, dir, from, bit) {
    const done = (at) => R.cues.push({ s: at, f: () => { R.n++; R.v = Math.max(R.v, Math.min(8.5, 3.9 + 1.15 * R.n)); R.cues.forEach((c) => { if (c.stop) c.stop *= 0.7; }); say('cut', w.ln, R.n); } });      // every line goes faster than the one before
    if (w.at) {                                               // one that bends or goes over the edge, or a heap
      const z = cellPx(), start = tipOf(R).s, end = (dir > 0 ? w.hi : w.lo) + dir * z * 0.2; steps(w, from, end).forEach((q, i) => { if (!i) return; if (q.gap) leap(R, q, 2); else add(R, q.x, q.y, 1.7); }); for (const q of w.all) R.cues.push({ s: start + Math.max(0, (q.s - from) * dir), f: () => { R.k++; say('bite', q.cell, R.k); }, stop: R.stop }); (w.bends || NOTHING).forEach((q) => R.cues.push({ s: start + Math.max(0, (q.s - from) * dir), f: () => bounce(R, q) })); done(tipOf(R).s - z * 0.1); return;
    }
    const z = cellPx(), far = dir > 0 ? w.hi : w.lo, x = w.a.x + w.tx * far, room = dir * w.tx > 0 ? V().W - x : dir * w.tx < 0 ? x : 1e9, over = clamp((room - z * 0.5) / Math.max(0.3, Math.abs(w.tx)), z * 0.08, z * 0.36), end = far + dir * over; let u = from; const start = tipOf(R).s, u0 = u;
    while ((end - u) * dir > 0.5) { u = dir > 0 ? Math.min(end, u + 7) : Math.max(end, u - 7); add(R, w.a.x + w.tx * u, w.a.y + w.ty * u, 1.15 + 1.5 * clamp(((u - far) * dir) / Math.max(8, over)) + (u < -z * 0.4 || u > w.len + z * 0.4 ? 0.7 : 0)); }
    for (const q of w.all) { const k = w.ln.cells.indexOf(q.cell); if ((q.u - u0) * dir > -z * 0.1 && !(q.x && bit && bit.has(k))) R.cues.push({ s: start + Math.max(0, (q.u - u0) * dir), f: () => { if (q.x) { R.k++; say('bite', q.cell, R.k); } else say('over', q.cell, Math.atan2(w.ty * dir, w.tx * dir)); }, stop: q.x ? R.stop : 0 }); } done(tipOf(R).s - over * 0.5);
  }
  /* one end of a line, for whoever comes to it from outside: where it is, and which way it goes in there */
  const gate = (w, d) => { const s = d > 0 ? w.lo : w.hi, p = w.at ? w.at(s) : { x: w.a.x + w.tx * s, y: w.a.y + w.ty * s }, u = w.at ? w.dir(s) : { x: w.tx, y: w.ty }; return { x: p.x, y: p.y, tx: u.x * d, ty: u.y * d }; }, wired = (l) => (STEP[l.dir] && !l.over ? wire(l) : strung(l));
  /* all of these, in the order that makes the best flourish: always the nearest end next */
  function tour(R, wires, first) {
    const left = wires.slice(), z = cellPx(); while (left.length) {
      const e = tipOf(R), h = heading(R); let best = null; for (const w of left) for (const d of [1, -1]) { const s = gate(w, d), { tx, ty } = s, S = { x: s.x - tx * z * 0.42, y: s.y - ty * z * 0.42 }, c = hyp(S.x - e.x, S.y - e.y) * (1 - 0.25 * ((S.x - e.x) * h.x + (S.y - e.y) * h.y) / (hyp(S.x - e.x, S.y - e.y) || 1)) + (ty > 0.5 && left.length === 1 ? z * 0.7 : 0); if (!best || c < best.c) best = { w, d, S, tx, ty, c }; }      // and the last one rather upwards
      left.splice(left.indexOf(best.w), 1); const g = Math.min(z * 1.5, 30 + hyp(best.S.x - e.x, best.S.y - e.y) * 0.5); if (hyp(best.S.x - e.x, best.S.y - e.y) > 3) curve(R, clip(e.x + h.x * g, e.y + h.y * g), clip(best.S.x - best.tx * g, best.S.y - best.ty * g), best.S, first ? 1.6 : 2.6, 3); through(R, best.w, best.d, best.d > 0 ? best.w.lo - z * 0.42 : best.w.hi + z * 0.42); first = false;
    }
  }
  /* off the page and into the face: straight up it is a stab, sideways it is a hook, downwards the whole arm comes round */
  function leave(R, over) {
    const e = tipOf(R), h = heading(R), f = F0(), v = V(), z = cellPx(), side = h.x > 0.25 ? 1 : h.x < -0.25 ? -1 : e.x > v.cx ? 1 : -1, down = Math.max(0, h.y), T = over || { x: f.x - side * f.w * 0.1, y: f.y + f.h * 0.12 };
    R.cues.push({ s: e.s + 6, f: () => { R.v = over ? 2.9 : Math.max(R.v, 5.4); R.gain = over ? 0.0001 : 0.05; R.gone.splice(0).forEach((ok) => ok()); R.gone.is = true; say('leave'); } });
    /* with reduced motion nothing flies: the stroke is on the page, and what it does to them is seen on them */
    if (Stage.calm) { R.cues.push({ s: e.s, f: () => { R.there = true; say('arrive'); R.wait.splice(0).forEach((ok) => ok()); } }); return; }
    /* the last one does not go for them. The arm goes up, past them and over their head, and stops above the brow. They follow it with their eyes */
    if (over) {
      const g = clamp(hyp(T.x - e.x, T.y - e.y) * 0.4, 50, z * 1.8), top = v.top + 14; if (e.x > f.x - f.w * 0.7) { const m = { x: clamp(Math.max(e.x + 10, f.x + f.w * 1.75), 0, v.W - 12), y: f.y + f.h * 0.35 }; curve(R, clip(e.x + h.x * g, e.y + h.y * g * 0.7 - g * 0.3), { x: m.x + 6, y: m.y + f.h * 1.3 }, m, 2.4, 3.4); curve(R, { x: m.x - 6, y: lerp(m.y, top, 1.15) }, { x: f.x + f.w * 0.2, y: top - 22 }, T, 3.6, 3.6); }
      else curve(R, clip(e.x + h.x * g, e.y + h.y * g), { x: T.x - f.w * 0.55, y: T.y + f.h * 1.1 }, T, 2.4, 3.4);
    } else if (down > 0.5) { const m = clip(v.cx + side * v.W * 0.47, lerp(e.y, v.desk, 0.62)); curve(R, clip(e.x + h.x * z * 0.9, e.y + h.y * z * 0.95), clip(m.x, m.y + z * 0.9), m, 2.4, 3); curve(R, clip(m.x, m.y - z * 1.1), { x: T.x + side * f.w * 0.9, y: T.y + f.h * 1.1 }, T, 3, 2.1); }
    else { const far = hyp(T.x - e.x, T.y - e.y), g = clamp(far * 0.5, 40, z * 2.2); curve(R, clip(e.x + h.x * g, e.y + h.y * g - g * 0.18 * (1 - Math.abs(h.y))), { x: T.x + side * f.w * (0.5 + 0.5 * Math.abs(h.x)), y: T.y + Math.max(f.h * 0.9, (e.y - T.y) * 0.36) }, T, 2.5, 2.1); }
    R.cues.push({ s: tipOf(R).s - 1, f: () => { R.there = true; say('arrive'); R.wait.splice(0).forEach((ok) => ok()); } });
  }
  const arrive = () => (!fly || fly.there ? Promise.resolve() : new Promise((ok) => fly.wait.push(ok))), left = () => (!fly || fly.there || fly.gone.is ? Promise.resolve() : new Promise((ok) => fly.gone.push(ok))), lifted = () => (!fly || fly.over || fly.flat ? Promise.resolve() : new Promise((ok) => fly.down.push(ok)));
  /* the stroke at rest, on somebody else's sheet */
  function lie(g) {
    const R = fly; if (!R || !R.flat) return false; Stage.screen(g); g.lineJoin = 'round'; const h = R.twigs.map((Q) => Q.h); R.twigs.forEach((Q) => { Q.h = Q.end; }); strays(g, R, () => 0); R.twigs.forEach((Q, i) => { Q.h = h[i]; });
    inks(g, R, R.p, { w: R.W, seed: R.seed, from: 0, to: R.flat, wet: 1, tip: 6, tail: R.W * 1.1, soaked: 0.14, reach: 1e9 }); if (R.done.length && B().again) { Stage.page(g); R.sprung.forEach((c) => B().again(g, c)); R.done.forEach((k) => { if (!k.heap) B().again(g, k.made || k.w.out || k.w.to); }); Stage.screen(g); } return true;
  }
  /* The ink came up again and lined up again. The same stroke swings round behind their head and comes back down for it */
  function next(lines, secs = 0.3) {
    if (Stage.calm) { const w = lines.map(wired), R = fresh(1 + (count++ * 7) % 83, 2.4), z = cellPx(), a = w[0], e = gate(a, 1); add(R, e.x - e.tx * z * 0.42, e.y - e.ty * z * 0.42, 1.2); through(R, a, 1, -z * 0.42); tour(R, w.slice(1)); leave(R); R.cues.push({ s: 0, gate: true }); R.gate = 0; start(R); return arrive(); }
    const R = fly || fresh(1 + (count++ * 7) % 83, 3.4), f = F0(), v = V(), z = cellPx(); R.fat = Math.min(1.7, (R.fat || 1) * 1.1); R.done = []; R.twigs = []; R.words = []; R.legs = []; R.splats = []; R.sprung = []; R.t1 = 0; { let i = 0; while (i < R.p.length - 40 && R.p[i + 30].s < R.tail) i++; if (i > 60) R.p.splice(0, i); }      // what has dried is forgotten
    if (!R.p.length) { add(R, f.x, f.y, 2); add(R, f.x + 3, f.y - 4, 2); R.h = tipOf(R).s; } R.there = false; R.open = false; R.dry = 0; const s0 = tipOf(R).s, w = lines.map(wired), e = tipOf(R), h = heading(R), side = Math.abs(h.x) > 0.12 ? Math.sign(h.x) : e.x > v.cx ? -1 : 1;
    /* it came in from one side and goes out on the other, wide round the head, so that there is a face to look at in the middle of it */
    let best = null; for (const q of w) for (const d of [1, -1]) { const p = gate(q, d), { tx, ty } = p, S = { x: p.x - tx * z * 0.42, y: p.y - ty * z * 0.42 }, c = -side * S.x + (S.y - v.desk) * 0.9 + (ty < -0.5 ? z : 0); if (!best || c < best.c) best = { w: q, d, tx, ty, S, c }; }
    const out = clamp(f.x + side * Math.max(f.w * 2.3, v.W * 0.36), -46, v.W + 46), S = best.S; curve(R, { x: e.x + side * f.w * 1.5, y: Math.max(v.top + 16, e.y - f.h * 1.25) }, { x: out, y: e.y - f.h * 0.5 }, { x: lerp(out, S.x - best.tx * z * 0.5, 0.35), y: lerp(e.y, Math.min(S.y, v.desk + z), 0.62) }, 2.6, 3.2); { const m = tipOf(R), hh = heading(R), g = hyp(S.x - m.x, S.y - m.y) * 0.45; curve(R, { x: m.x + hh.x * g, y: m.y + hh.y * g }, { x: S.x - best.tx * g * 1.1, y: S.y - best.ty * g * 1.1 }, S, 3.2, 2.2); }
    R.gate = tipOf(R).s; R.cues.push({ s: R.gate, gate: true }); R.speed = (R.gate - s0) / (secs * 1000); R.v = Math.max(1.6, R.speed); R.gain = 0.0001; through(R, best.w, best.d, best.d > 0 ? -z * 0.42 : best.w.hi + z * 0.42); tour(R, w.filter((q) => q !== best.w)); leave(R); R.cues.sort((a, b) => a.s - b.s); if (!fly) fly = R; return arrive();
  }
  /* the X's are there: go. Returns the seconds until it is in their face */
  function open() { const R = fly; if (!R || !R.p.length) return 0; R.open = true; R.links = (R.links || 0) + 1; R.fast = Math.min(9, 4.1 + 0.85 * R.links); R.cues.forEach((c) => { if (c.stop) c.stop *= Math.pow(0.78, R.links); }); const g = R.gate || 0; return (Math.max(0, g - R.h) / R.v + Math.max(0, tipOf(R).s - Math.max(R.h, g)) / R.fast + R.cues.reduce((n, c) => n + (c.stop || 0), 0)) / 1000; }
  /* ms further along it. A cue is told when the tip gets there; whatever stops it (an X the brush catches on, the slam at the end) uses up time before it goes on */
  function advance(R, ms) {
    let left = ms; for (let n = 0; n < 200 && left > 0; n++) {
      if (R.hold > 0) { const k = Math.min(R.hold, left); R.hold -= k; left -= k; if (R.hold > 0) return; } if (R.then) { const f = R.then; R.then = null; f(); continue; }
      const end = tipOf(R).s, c = R.cues[0], to = c ? Math.min(c.s, end) : end, need = Math.max(0, to - R.h) / R.v; if (R.h >= end - 0.5 && !c) return; if (need > left) { R.h += R.v * left; R.v = Math.min(9, R.v + left * (R.gain || 0.016)); return; }
      left -= need; R.v = Math.min(9, R.v + need * (R.gain || 0.016)); R.h = to; if (!c) return; if (c.gate) { if (!R.open) return; R.cues.shift(); R.open = false; R.v = R.fast; R.gain = 0.016; continue; }
      R.cues.shift(); c.f(); if (c.stop) R.hold = c.stop;
    }
  }

  // ================================================================ standing there
  /* The pen stands in the corner and could go on. It is wet and it shakes, ink runs out of it, and it leans to where the finger pulls before the finger has pulled far enough: that is
     the answer a hand gets in the first frame. Everything it could go on along has a brush arrow, and the arrow swells with the pull. If the finger slides back over what has been drawn, the wet end of the
     ink goes with it from X to X (R.sl: how much of it is wet); what lies beyond is dry and stays */
  function standing(g, R, dt) {
    const T = thumb, z = cellPx(), end = tipOf(R).s, to = T && T.stop && T.stop.mid ? spot(R, T.stop.cell) : end; if (R.goal !== to) { if (R.t - R.w0 > 0.05) { hear('snag', { step: 1, vol: 0.4 }); say('slide', T.stop); } R.goal = to; } R.sl = R.sl === undefined || Stage.calm ? to : R.sl + clamp(to - R.sl, -dt * 7000, dt * 7000); let m = R.p.length; if (R.sl < end - 1) { m = R.p.findIndex((q) => q.s >= R.sl) + 1; }
    const c = R.p[m - 1], t = R.t - R.w0, calm = Stage.calm, W = R.W, b = T && T.roads.length ? best(T) : null, k = b && T.want > 0.04 ? clamp(T.want) : 0; R.lx = (R.lx || 0) + ((k ? b.ux * k : 0) - (R.lx || 0)) * (1 - Math.exp(-dt * 42)); R.ly = (R.ly || 0) + ((k ? b.uy * k : 0) - (R.ly || 0)) * (1 - Math.exp(-dt * 42));
    const j = calm ? 0 : 0.9 + 1.5 * L().heat + 1.6 * k, x = c.x + R.lx * z * 0.3 + noise1(real * 0.031, 3) * j, y = c.y + R.ly * z * 0.3 + noise1(real * 0.031, 9) * j, p = R.p.slice(0, m), s = c.s, d = hyp(x - c.x, y - c.y); for (let i = 1; i <= 4; i++) p.push({ x: lerp(c.x, x, i / 4), y: lerp(c.y, y, i / 4), v: 0.4, s: s + Math.max(0.5, d * i / 4), f: 1 });
    /* where one can go on: the place where it stands and the nearest other one have arrows, everywhere else only the X's are lit. The strings of what the arrows mean are lit as well */
    const stops = T ? T.stops.filter((q) => q.roads.length) : NOTHING, near = stops.slice().sort((q, n) => hyp(q.x - c.x, q.y - c.y) - hyp(n.x - c.x, n.y - c.y)).slice(0, 2), key = near.map((q) => q.x | 0).join(); if (stops.length && R.lit !== key) { R.lit = key; L().light([].concat(...near.map((q) => q.roads.map((n) => n.w)))); }
    R.near = near; return { p, x, y, t, near, stops, r: W * (0.52 + 0.13 * outCubic(clamp(t / 1.3)) + (calm ? 0 : 0.03 * Math.sin(real * 0.019))) };
  }
  /* an X the pen may turn on: it lies on top of the ink, light, and breathes. on: the finger is there */
  function lit(g, q, t, on) {
    const M = B().Mark, u = Stage.calm ? 1 : outBack(clamp(t / 0.18)), z = cellPx() / 100 * u * (on ? 0.92 : 0.7 + (Stage.calm ? 0 : 0.05 * Math.sin(t * 5 + q.x * 0.05))); if (z < 0.05) return; g.save(); g.translate(q.x, q.y); g.rotate(-0.04); g.scale(z, z); g.beginPath(); M.strokes('X', (q.cell.r + q.cell.c) % 3).forEach((l) => M.trace(g, l)); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = on ? 13 : 10; g.stroke(); g.fillStyle = LIGHT; g.fill(); g.restore();
  }
  /* what runs out of it while it stands: a pool, and after a while a drop that finds its way down */
  function pool(g, q, seed) {
    const n = 16, ring = (e) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = q.r * (1 + 0.1 * noise1(i * 1.7, seed) + (Stage.calm ? 0 : 0.045 * noise1(i * 1.1 + real * 0.006, seed + 4))) + e; P.push([q.x + Math.cos(a) * r, q.y + Math.sin(a) * r]); } g.beginPath(); g.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2); P.forEach((a, i) => { const b = P[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }); g.closePath(); };
    const run = q.t > 0.5 ? (1 - Math.exp(-(q.t - 0.5) * 0.8)) * q.r * 1.9 : 0, X = q.x + q.r * 0.3, w = q.r * 0.17, drop = (e) => { const y1 = q.y + q.r * 0.8 + run; g.beginPath(); g.moveTo(X - w - e, q.y); g.lineTo(X - w * 0.8 - e, y1); g.quadraticCurveTo(X - w * 1.6 - e, y1 + w * 2.6 + e, X, y1 + w * 2.7 + e); g.quadraticCurveTo(X + w * 1.6 + e, y1 + w * 2.6 + e, X + w * 0.8 + e, y1); g.lineTo(X + w + e, q.y); g.closePath(); };
    g.fillStyle = LIGHT; ring(3.4); g.fill(); if (run > 2) { drop(3); g.fill(); } g.fillStyle = BLUE_D; ring(0); g.fill(); g.fillStyle = BLUE; ring(-2.4); g.fill(); if (run > 2) { g.fillStyle = BLUE; drop(0); g.fill(); }
    g.fillStyle = BLUE_L; g.beginPath(); g.ellipse(q.x - q.r * 0.42, q.y - q.r * 0.5, q.r * 0.3, q.r * 0.1, -0.7, 0, TAU); g.fill();
  }
  /* A brush arrow from the corner into the road. One pull of the brush, thin where it starts, and a head that is a second one. It pushes off, again and again */
  function arrow(g, R, k, t, c, big, size = big ? 1 : 0.8) {
    const z = cellPx() * size, u = Stage.calm ? 1 : outBack(clamp(t / 0.16)), w = clamp(k.E / Math.max(12, z * 0.16)), f = (t * 1.5) % 1, beat = Stage.calm ? 0.4 : f < 0.35 ? outCubic(f / 0.35) : 1 - smooth(0.35, 1, f), a = z * ((size === 1 ? 0.44 : 0.4 / size) + 0.1 * beat), len = z * (0.98 + 0.14 * beat + 0.3 * w) * u, s = z * 0.0118 * (1 + 0.25 * w), wob = Ink.boil * 1.7; if (len < 8) return;
    const P = (x, y) => [c.x + k.ux * (a + x) - k.uy * y, c.y + k.uy * (a + x) + k.ux * y], N = (i) => noise1(i * 2.7 + wob, R.seed) * s * 1.7, neck = Math.max(4, len - s * 27); g.save(); g.lineJoin = 'round';
    const body = () => { const m = (x, y, how) => g[how || 'lineTo'](...P(x, y)), q = (x1, y1, x, y) => g.quadraticCurveTo(...P(x1, y1), ...P(x, y)); g.beginPath(); m(0, -s * 0.8, 'moveTo'); q(neck * 0.45, -s * 3.2 + N(2), neck + s * 2, -s * 6.6); m(neck - s * 9, -s * 19 + N(4)); q(neck + s * 4, -s * 17, neck + s * 13, -s * 8.5); q(len - s * 4, -s * 3, len + s * 2, N(5)); q(len - s * 8, s * 5, neck + s * 11, s * 9.5); q(neck + s * 1, s * 17.5, neck - s * 12, s * 18 + N(6)); m(neck + s * 1, s * 6); q(neck * 0.45, s * 4 + N(8), 0, s * 1.1); g.closePath(); };
    body(); g.strokeStyle = INK; g.lineWidth = Math.max(6, s * 7); g.stroke(); g.fillStyle = LIGHT; g.fill(); g.restore();
  }

  // ================================================================ a new page
  /* The stroke that crossed out the last one comes in at the edge, as if the pages lay side by side: it is the same line, still fat from their face and still as fast. Where the first
     free square is it slams its X, and what is left of it dries up */
  function enter(o) {
    const [dr, dc] = (STEP[o.dir] || STEP.h).map((n) => n * (o.way || 1)), a = px(o.at), n = px({ r: o.at.r + dr, c: o.at.c + dc }), d = hyp(n.x - a.x, n.y - a.y) || 1, ux = (n.x - a.x) / d, uy = (n.y - a.y) / d, z = cellPx(), v = V(), line = dc === 0 ? o.r === o.at.r || o.c === o.at.c : true, e = line && !o.falls ? px(o) : a;
    const out = Math.min(ux > 0.1 ? (a.x + 70) / ux : ux < -0.1 ? (v.W + 70 - a.x) / -ux : 1e9, uy > 0.1 ? (a.y - v.desk + z * 1.3) / uy : uy < -0.1 ? (v.H - a.y) / -uy : 1e9), R = fresh(1 + (count++ * 7) % 83, 2.1), len = hyp(e.x - a.x, e.y - a.y) + out, m = Math.max(4, Math.ceil(len / 7)); R.W = width() * 1.5; R.gain = 0.03; R.comes = true;
    for (let i = 0; i <= m; i++) { const u = i / m; add(R, a.x - ux * out + ux * len * u, a.y - uy * out + uy * len * u, lerp(2.6, 0.9, u * u)); } if (Stage.calm) R.h = tipOf(R).s;
    return new Promise((ok) => { R.gone.push(ok); R.cues.push({ s: tipOf(R).s, f: () => { R.n = 1; R.slam = R.t; R.done.push({ w: { to: { r: o.r, c: o.c } } }); say('come', o); R.hold = 60; R.then = () => { free(R); R.there = true; if (!R.dry) { R.dry = 0.0001; R.secs = 0.42; R.from = 0; } }; } }); start(R); });
  }

  // ================================================================ how it is done
  /* A hollow stroke does what a thumb could do, again and again: along the line, an X where it stops, round the corner if there is one, and off the page */
  let hint = null;
  function invite(secs, wait = 0.35, path) { hint = secs ? { every: secs, t: wait, R: null, path: path || null } : null; }
  /* the ways of that path as roads. Nothing given: the first line, to the side where it does more */
  function roads(path) {
    const out = []; let S = say('look', []), at = null; if (!S || !S.ways.length) return out; if (!path || !path.length) { const v = S.ways.map((w) => [w, (say('look', [w.id]) || { total: 0 }).total]); path = [v.reduce((a, b) => (b[1] > a[1] ? b : a))[0].id]; }
    for (let i = 0; i < path.length && S; i++) { const w = S.ways.find((q) => q.id === path[i]); if (!w) break; const k = road(w, at); at = w.out || w.to; S = say('look', path.slice(0, i + 1)); k.S = S; out.push(k); } return out;
  }
  function way(path) {
    const z = cellPx(), list = roads(path), out = [], V0 = V(); let dx = 0, dy = 0; const put = (p) => out.push({ x: clamp(p.x + dx, 6, V0.W - 6) + V0.left, y: p.y + dy }); if (list[0] && list[0].heap) { const p = px(list[0].w.cells[0]); scribble(list[0], p.x, p.y, null); }
    list.forEach((k, i) => {
      if (k.heap) { if (i) scribble(k, k.base.x, k.base.y, null); k.all.forEach((q) => put(px(q.cell))); return; } const h = k.grips.find((q) => q.go) || k.grips[0], e = k.at(k.hi); if (!i) put(k.P ? { x: h.q.a.x - h.ux * z * 0.36, y: h.q.a.y - h.uy * z * 0.36 } : k.at(k.lo - z * 0.36)); else if (k.mid) put(k.base);
      /* of a line that bends only the first straight piece: the pen does the rest, and the finger goes on from where it is */
      if (!k.P) { put(e); if (k.w.out) { const a = px(k.w.to), b = px(k.w.out); dx += a.x - b.x; dy += a.y - b.y; } return; } const p = i ? { x: k.base.x + k.ux * z * 1.3, y: k.base.y + k.uy * z * 1.3 } : { x: h.q.a.x + h.ux * h.q.len, y: h.q.a.y + h.uy * h.q.len }; put(p); dx += p.x - e.x; dy += p.y - e.y;
    }); return out;
  }
  function shows(g, dt) {
    const q = hint; if (!q || thumb || late || (fly && !fly.dry) || mark || !L().lines.length) { if (q) { q.R = null; q.t = Math.min(q.t, 0.5); } return; } if (!q.R) { q.t -= dt; if (q.t > 0) return; const list = roads(q.path), z = cellPx(); if (!list.length) { q.t = 0.4; return; } const R = (q.R = fresh(9, 1.25)), k = list[0]; R.hint = true; if (k.heap) { const p = px(k.w.cells[0]); scribble(k, p.x - z * 0.3, p.y - z * 0.3, null); } const v = k.lo - (k.heap ? 0 : z * 0.5), m = k.at(v); add(R, m.x, m.y, 1.2); run(R, k, v); R.marks = [{ s: tipOf(R).s, k }]; list.slice(1).forEach((o) => { corner(R, o); R.marks.push({ s: tipOf(R).s, k: o }); }); R.paper = tipOf(R).s; leave(R); R.cues = []; }
    const R = q.R, end = tipOf(R).s, len = cellPx() * 1.25, back = Math.max(0, R.h - len), o = { w: R.W * 0.72, seed: 9, col: LIGHT, dark: INK, light: INK, edge: 3, flecks: 0, soaked: 0.5, wet: 0 }, slow = R.marks.some((m) => Math.abs(m.s - R.h) < 16) ? 0.3 : 1; if (Stage.calm) { lay(g, R, R.p, Object.assign(o, { from: 0, to: end * 0.86 })); return; } R.h += dt * 1000 * (0.7 + 1.5 * clamp((R.h - R.paper * 0.5) / end)) * slow;
    if (back > end) { q.R = null; q.t = q.every; return; } lay(g, R, R.p, Object.assign(o, { from: back, to: Math.min(end, R.h) }));
    R.marks.forEach((m) => { if (R.h < m.s || !m.k.S || back > m.s + len * 1.4) return; const c = m.k.at(m.k.hi), z = cellPx() / 100 * outBack(clamp((R.h - m.s) / 60)), M = B().Mark; if (z < 0.05) return; g.save(); g.translate(c.x, c.y); g.scale(z, z); g.beginPath(); M.strokes('X', 1).forEach((l) => M.trace(g, l)); g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke(); g.fillStyle = LIGHT; g.fill(); g.restore(); });
  }

  // ================================================================ crossed out
  /* all of the head and a bit more. The brush comes in at the upper left of it */
  function frame() { const f = Object.assign({}, F0()), v = V(), w = Math.min(v.W * 0.94, f.w * 2.8), y = clamp(f.y, v.top + 70, v.desk - 46), h = clamp(f.h * 2.4, 96, 2 * Math.min(y - v.top + 14, v.desk - y + 22)); return { f, w, h, y }; }      // always through the middle of the face: what is too much at the top lies under the bar
  const brow = () => { const q = frame(); return { x: q.f.x - q.w * 0.5, y: q.y - q.h * 0.46 }; };
  /* the last blow was not the thumb's but the end of a long run of ink: then the arm comes up out of the page by itself */
  function arm() { if (Stage.calm) return Promise.resolve(); const R = fresh(1 + (count++ * 7) % 83, 2.6), z = cellPx(), s = Stage.pageToScreen(-W0 * 0.24, 40); add(R, s.x, s.y, 1.1); curve(R, { x: s.x + z * 0.5, y: s.y + z * 0.12 }, { x: s.x + z * 1.1, y: s.y + z * 0.1 }, { x: s.x + z * 1.7, y: s.y - z * 0.15 }, 1.1, 1.8); leave(R, brow()); start(R); return arrive(); }
  const W0 = 400;
  function cross(o = {}) {
    const { f, w, h, y } = frame(); mark = { f, x: f.x, y, w, h, seed: o.seed || 1 + (count * 5) % 41, W: clamp(hyp(w, h) * 0.13, 24, 60), t: 0, u: 0, secs: (Stage.calm ? 0.22 : o.secs || 0.6), lead: o.lead || 0, done: 0, ok: null, more: [] };
    return new Promise((ok) => { mark.ok = ok; });
  }
  /* it leans on the brush, then it goes, and at the end it is out of there */
  const lean = (u) => (u < 0.16 ? 0.055 * outCubic(u / 0.16) : lerp(0.055, 1, Math.pow(smooth(0, 1.12, (u - 0.16) / 0.84) / smooth(0, 1.12, 1), 1.15)));
  function drawMark(g, dt) {
    const m = mark; m.t += dt; const u = clamp((m.t - m.lead) / m.secs); if (u <= 0) return; m.u = lean(u); if (u >= 1) { m.done += dt; if (m.ok) { const ok = m.ok; m.ok = null; ok(); } } if (m.glue) return;
    g.save(); g.beginPath(); g.rect(0, 0, V().W, V().desk + 3); g.clip(); inked(g, m); g.restore();
  }
  function inked(g, m) {
    Stroke.cross(g, m.x, m.y, m.w, m.h, { u: m.u, seed: m.seed, w: m.W, drip: m.done, n: 5, wet: clamp(1.4 - m.done) });
    for (const q of m.more) if (q.p.length > 1) Stroke.paint(g, Stroke.even(q.p.map((p) => ({ x: p.x, y: p.y, t: p.t })), 4), { w: 11, seed: q.seed, tail: 8, tip: 8, edge: 2.4, soaked: 0.5, flecks: 0 });
  }
  /* From the moment they move again it is on their head and no longer on the glass: it nods, slumps and shrinks with them, and whatever they hold in front of
     their face is in front of it. g has the transform of the head, as BT.Doodles.draw is given it. The first time it is remembered, and everything after
     that is measured from there */
  function stick(g) {
    const m = mark; if (!m || !m.glue) return; const M = g.getTransform(), d = V().dpr; if (!m.inv) { if (Math.abs(M.a * M.d - M.b * M.c) < 1e-9) return; m.inv = M.inverse().multiply(new DOMMatrix([d, 0, 0, d, 0, 0])); } const k = M.multiply(m.inv); g.save(); g.setTransform(k); inked(g, m); g.restore();
  }
  /* They sit there with it on their face and nothing happens. Whoever has a finger free may add to it: a moustache, a pair of horns. It is allowed, and it is waited for */
  /* a finger that has drawn nothing was only a tap */
  function blank() { const m = mark, q = m && m.more[m.more.length - 1]; if (!q) return false; const a = q.p[0], far = q.p.some((p) => hyp(p.x - a.x, p.y - a.y) > 9); if (!far) m.more.pop(); return !far; }
  function scrawl(x, y, t, on) { const m = mark; if (!m || m.u < 1 || m.glue) return false; const y1 = Math.min(y, V().desk - 4), p = { x, y: y1, t }; if (!on) m.more.push({ seed: 3 + m.more.length * 5, p: [p, { x: p.x + 1.5, y: p.y + 1, t: t + 1 }] }); else { const q = m.more[m.more.length - 1]; if (q && q.p.length < 400) q.p.push(p); } return true; }

  // ================================================================ one frame
  function draw(g, dt) {
    real += dt * 1000; const speed = (B() && B().speed) || 1, now = B() ? B().now : 0; Stage.screen(g); g.globalAlpha = 1; g.lineJoin = 'round';
    /* a finger that was quicker than the page: it is looked at the moment they are done over there */
    if (thumb && !thumb.S && thumb.on) think(thumb); if (late) { const T = late; think(T); if (T.S) { late = null; if (T.path.length) lift(T); else loose(T, T.up, cellPx()); } else if (real - (T.since = T.since || real) > 1600) { late = null; dry(T); } }
    if (ghost) {                                              // it was only a thought: the ink runs back
      const u = clamp((real - ghost.t0) / 170), q = ghost.q; if (u >= 1 || q.length < 3) ghost = null; else { const e = q[q.length - 1].s; Stroke.paint(g, q, { w: width() * (1 - 0.5 * u), seed: ghost.seed, to: Math.max(4, e * (1 - outCubic(u))), flecks: 0 }); }
    }
    const T = thumb || late; if (T && !T.path.length) { if (T.roads && T.roads.length && best(T).go > 8) T.pull = Math.min(1, T.pull + dt / 0.05); if (T.on) { const q = shown(T, T === thumb ? performance.now() : undefined); if (q.length > 1) Stroke.paint(g, q, { w: width(), seed: T.seed, wet: 1, tip: 8 }); T.tip = q[q.length - 1]; } }
    const R = fly; if (R) {
      const over = R.comes; if (over) { g.save(); g.beginPath(); g.rect(-9, V().desk + 1, V().W + 18, V().H); g.clip(); }      // it comes over the edge of the paper, not out of somebody's chin
      R.t += dt; if (R.later.length) R.later = R.later.filter((q) => R.t < q.t || (q.f(), false)); if (R.p.length > 1) {
        advance(R, dt * 1000 * (R.mine && !R.over ? 1 : speed)); if (R.mine || R.told) if (!R.over) eats(R); const full = tipOf(R).s, paper = !R.over && !R.dry, trail = R.trail = Math.max(R.trail || V().H * 1.05, paper ? R.h : 0);
        if (R.dry) { R.dry += dt * speed; const u = clamp(R.dry / R.secs); R.tail = Math.max(R.tail, lerp(R.from, full, inCubic(u))); if (u >= 1) fly = null; } else if (R.back > 0) { R.back = Math.max(0, R.back - dt * 1000 * 6.5); R.tail = R.back; while (R.behind.length && R.behind[0].s >= R.tail) R.behind.shift().f(); } else R.tail = Math.max(R.tail, R.h - trail);
        if (fly) { const ms = dt * 1000 * speed, off = R.tail > 60 && !R.dry && !paper; R.twigs = R.twigs.filter((Q) => { if (Q.tied !== undefined) { if (Q.h < Q.end) Q.h = R.over || Stage.calm ? Q.end : clamp(R.h - Q.tied, Q.h, Math.min(Q.end, Q.h + ms * 9)); } else if (Q.h < Q.end) Q.h = Math.min(Q.end, Q.h + ms * 5.6); while (Q.cues.length && Q.cues[0].s <= Q.h) Q.cues.shift().f(); return !off; }); strays(g, R, (Q) => (R.dry ? inCubic(clamp(R.dry / R.secs)) * Q.end : 0)); }
        const o = { w: R.W, seed: R.seed, from: R.tail, to: R.h, wet: R.there ? clamp(1 - R.dry * 4) : 1, tip: 6, tail: R.W * 1.1, soaked: 0.14, reach: 1e9 }, q = R.waits ? standing(g, R, dt) : null;
        if (q) { const D = R.at, along = (k) => !k.mid && k.track === D.track; q.near.forEach((n) => n.roads.forEach((k) => { if (!along(k)) arrow(g, R, k, q.t, n, thumb && n === thumb.stop); })); if (R.sl < full - 6) lay(g, R, R.p, Object.assign({}, o, { w: R.W * 0.5, from: R.sl, to: full, wet: 0, soaked: -0.1, flecks: 0, tail: 0 })); inks(g, R, q.p, Object.assign(o, { to: undefined, tip: 0 })); pool(g, q, R.seed); q.near.forEach((n) => n.roads.forEach((k) => { if (along(k)) arrow(g, R, k, q.t, n, true, 0.62); })); q.stops.forEach((n) => { if (n.mid) lit(g, n, q.t, n === thumb.stop); }); } else if (fly && R.h - R.tail > 4) inks(g, R, R.p, o); if (R.gaps) hiccup(g, R);
        /* the X's it has left stand on top of it: that is what it was for */
        if ((R.done.length || R.sprung.length) && B().again) { Stage.page(g); R.sprung.forEach((c) => B().again(g, c)); R.done.forEach((k) => { if (!k.heap) B().again(g, k.made || k.w.out || k.w.to); }); Stage.screen(g); }
        R.words.forEach((w) => named(g, R, w)); if (R.done.length && Strike.carries) { Stage.page(g); L().sum(g, now); Stage.screen(g); }
      }
      if (over) g.restore();
    }
    shows(g, dt); if (mark) drawMark(g, dt);
  }

  const Strike = (BT.Strike = {
    invite, begin, to, end, go, arrive, left, lifted, lie, land() { if (fly) { free(fly); fly = null; } }, next, open, arm, cross, enter, scrawl, blank, stick, way, glue() { if (mark) mark.glue = true; }, draw, on: {}, width, wire, track, key, release, warm,
    get sure() { return !!(thumb && thumb.on); }, get held() { return !!thumb; }, get shows() { return !!(hint && hint.R); }, get drawn() { return !!(thumb && thumb.path.length); }, get waits() { return !!(fly && fly.waits); }, get speed() { const T = thumb; return T && !T.path.length && T.raw.length > 1 && performance.now() - (tail(T).t2 || tail(T).t) < 60 ? T.sp : 0; }, get flying() { return !!fly && !fly.there; }, get busy() { return (!!fly && !fly.dry) || !!late; }, get paper() { return !!fly && !fly.over && !fly.dry && !fly.comes; }, get marked() { return mark; },
    /* there is a stroke over the number that stands on the page, so this is who draws it (Loaded.sum): from the first line until the ink is in their face */
    get carries() { const R = fly; return !!R && !!(R.mine || R.told) && R.done.length > 0 && !R.there && !R.dry; },
    /* what has to be read there while the pen is on the paper, in page units: the words, the arrows, the X's one may turn on and the one it has just left. Whoever writes a number keeps clear of it */
    get clutter() {
      const R = fly, out = []; if (!R || R.over || R.dry || !B().state) return out; const z = B().state.geo.cell, p = V().p, put = (q, r, k) => { const c = Stage.screenToPage(q.x, q.y); out.push({ x: c.x, y: c.y, r, k }); };
      R.words.slice(-3).forEach((q) => { const k = q.k, n = q.str.length, size = Math.min(R.W * 0.92 * (1 + ((k.fat || 1) - 1) * 0.8), (q.b - q.a) / (n * 0.6)); for (let i = 0; i < n; i += n > 3 ? 1.5 : 1) put(k.at((q.a + q.b) / 2 + (i + 0.5 - n / 2) * size * 0.6), size * 0.6 / p, 1.4); }); const e = R.done[R.done.length - 1]; if (e && !e.heap) put(px(e.w.out || e.w.to), z * 0.36, 0.9); if (!R.waits || !thumb) return out;
      thumb.stops.forEach((q) => { if (q.mid) put(q, z * 0.3, 0.9); }); (R.near || NOTHING).forEach((q) => q.roads.forEach((k) => { for (const u of [0.7, 1.05, 1.4]) put({ x: q.x + k.ux * z * p * u, y: q.y + k.uy * z * p * u }, z * 0.2, 0.7); })); return out;
    },
    /* where the point of the pen is, on the glass */
    get tip() { const R = fly; if (R && !R.over && R.p.length) { const h = R.waits && R.sl !== undefined ? R.sl : R.h; let i = 0; while (i < R.p.length - 1 && R.p[i].s < h) i++; return R.p[i]; } return thumb && thumb.tip; },
    cancel() { const T = thumb; thumb = late = null; L().touch = null; if (T && T.path.length && fly && fly.mine && !fly.over) { free(fly); fly = null; say('undo'); } else if (T && T.on && !T.path.length) dry(T); },
    let(secs = 0.22) { if (fly && !fly.dry) { fly.dry = 0.0001; fly.secs = secs; fly.from = fly.tail; } },
    /* the part of it that is off the page is gone at once: there is a face under it */
    off() { if (fly) { let i = fly.p.length - 1; while (i > 0 && fly.p[i].y < V().desk + 4) i--; const s = fly.p[i].s; if (fly.there) { fly.h = Math.min(fly.h, Math.max(fly.tail + 5, s)); fly.p.length = i + 1; fly.cues.length = 0; } } },
    clear() { if (fly) free(fly); if (mark && mark.ok) mark.ok(); thumb = late = fly = mark = ghost = null; },
  });
})(window.BT = window.BT || {});

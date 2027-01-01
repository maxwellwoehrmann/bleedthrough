/* TIC TAC GO: the report card, the picture people send each other, and the records.

   A day is one picture, and it is the same one on the glass and in a message: who got you and how close it was, the grade in red pencil, the five periods as one row of tic-tac-toe, and in the lamp
   the page of the best GO, as it was when it flew. Beside it how long you have held and how often GO followed on GO, under it what you had in the bag.

     UI.report(R.summary(run), run.filing)  -> 'again' | 'home' | 'summer'. The second argument is what UI.meta.finish gave back
                              'again' means: begin a day with UI.next, what UI.meta.start takes ({ kit, honors } and sometimes { seed, daily, practice, dare })
     UI.dayPic(summary, day)  -> a promise of the day as a picture, 1080 x 1350. On a day that everybody gets nobody's face or name is given away
     UI.shareText(summary, day)   what goes with it: the grade, how far, the best GO, and the day itself in the link
     UI.records()             -> null
     UI.el.page(best, w)      -> a canvas with the page of a GO on it, w wide on the glass. best: run.best */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, R = BT.Rules, U = BT.util, { h, ask } = UI, { button, head, slots } = UI.el, { sfx, calm } = UI.fx, { plain } = UI.words, { form, blot, brush, canvas, rnd, clamp, lerp, outBack, drop } = BT.Ink, fmt = U.fmt;
  const W = R.WORDS || {}, INK = '#14100f', NIGHT = '#14100f', CREAM = '#fffaf0', QUIET = '#b9ae9d', ASLEEP = '#3b332f', YELLOW = '#ffc914', BLUE = '#1729b4', RED = '#d3231b', BITE = '#ff5a48', SLIP = '#ece3d2', PERIODS = 5;
  const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`, art = (id) => !!(BT.IconArt && BT.IconArt[id]), low = () => BT.Stage.ui.H < 720, curly = (s) => (W.curly ? W.curly(s) : s), whole = (n) => (n < 1e7 ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : fmt(n));      // every figure of it, as long as there is room
  const SAY = Object.assign({ best: 'Best GO!', ever: 'Best GO! ever', on: ', on {who}', none: 'Not one GO! all day.', you: 'You got out', left: 'You left', early: 'early', hall: 'The hallway', got: 'got you', short: '{n} short', still: '{n} left', spare: '{n} left', down: 'The basement', yours: 'got you. The day is still yours', under: 'and nothing is left down there', turn: 'Your turn.', hold: 'Longest hold', row: 'Longest chain', days: 'Days', bosses: 'Bosses', stars: 'Stars', lately: 'Lately', records: 'Records', blank: 'Nothing yet. That is what today is for.' }, W.report), put = (s, v) => (W.put ? W.put(s, v) : s);

  // ================================================================ the page of a GO, small
  /* a mark as it lies on the page */
  const mark = (g, k, z, o) => (k === 'O' ? BT.Look.O(g, z, o) : !k || k === 'x' ? BT.Look.X(g, z, o) : BT.Board.glyph(g, k, 0, 0, z, o));
  /* which way these squares run. Nothing: they are no straight line (a square of four, the corners, over the edge and in again) */
  const wayOf = (l, n) => { const q = l.map((i) => [Math.floor(i / n), i % n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), d = [q[1][0] - q[0][0], q[1][1] - q[0][1]], k = ['0,1', '1,0', '1,1', '1,-1'].indexOf(d.join()); return q.every((c, i) => !i || (c[0] - q[i - 1][0] === d[0] && c[1] - q[i - 1][1] === d[1])) ? 'hvda'[k] : undefined; };
  /* The pad it was played on, small: cream, cut straight, two sheets that look out from under it on the right and below, faint rules, three holes on the left, and the lines brushed. What lies on it comes out of BT.Look and BT.Board, so it always looks like what one has just played with
     g: the middle of the paper is at 0,0. w: how wide it is, in the units of g. later: a list that gets the marks as jobs, one each, for whoever cannot wait for all of them at once */
  const LEFT = 0.105, EDGE = 0.035;      // room for the holes, and on the other three sides. In parts of the width
  function drawPage(g, b, w, later) {
    const L = BT.Look, m = w * EDGE, z = w * (1 - LEFT - EDGE) / b.cols, hh = tallOf(b, w), x0 = -w / 2 + w * LEFT + z / 2, y0 = -hh / 2 + m + z / 2, soak = (i) => (b.soaks || [])[i] || 0, put = (i, f) => { g.save(); g.translate(x0 + (i % b.cols) * z, y0 + Math.floor(i / b.cols) * z); f(); g.restore(); }, on = new Set(b.lines.flat()), u = w / 400;
    const sheet = (d, c) => form(`${-w / 2 + d},${-hh / 2 + d}! 0,${-hh / 2 + 1.6 * u + d} ${w / 2 + d},${-hh / 2 + d}! ${w / 2 + 1 * u + d},${d} ${w / 2 - 1 * u + d},${hh / 2 + d}! 0,${hh / 2 - 1.6 * u + d} ${-w / 2 + d},${hh / 2 + d}! ${-w / 2 - 1.4 * u + d},${d}`, { w: [Math.max(0.5, 1.1 * u), Math.max(1, 2.6 * u)], seed: 8102, step: 6 }).draw(g, c, INK); sheet(8 * u, '#e9dfca'); sheet(4 * u, '#e9dfca'); sheet(0, '#f7f1e3');
    g.fillStyle = 'rgba(20,16,15,.17)'; for (let y = -hh / 2 + 24 * u; y < hh / 2 - 6 * u; y += Math.max(7, 22 * u)) g.fillRect(-w / 2 + 2 * u, y, w - 4 * u, Math.max(0.6, 1.3 * u)); g.fillStyle = INK; for (const q of [-0.33, 0, 0.33]) { g.beginPath(); g.arc(-w / 2 + 20 * u, hh * q, 6.6 * u, 0, 7); g.fill(); }
    b.marks.forEach((_, i) => { if (soak(i)) put(i, () => L.soak(g, z, soak(i), { seed: i })); });
    const X = [x0 - z / 2, x0 + (b.cols - 0.5) * z], Y = [y0 - z / 2, y0 + (b.rows - 0.5) * z], line = (a, seed) => brush(a, { rough: 0.9 * u, dry: 0.16, seed, step: 5 }).fill(g, INK), q0 = 2.4 * u, q1 = 5.4 * u, q2 = 3 * u;
    for (let c = 1; c < b.cols; c++) { const x = X[0] + c * z; line(`${x},${Y[0] - 4 * u},${q0} ${x + 2 * u},${(Y[0] + Y[1]) / 2},${q1} ${x},${Y[1] + 5 * u},${q2}`, 8120 + c); } for (let q = 1; q < b.rows; q++) { const y = Y[0] + q * z; line(`${X[0] - 5 * u},${y},${q0} ${(X[0] + X[1]) / 2},${y - 2 * u},${q1} ${X[1] + 5 * u},${y},${q2}`, 8130 + q); }
    if (b.lines.length) L.ready(g, b.lines.map((l) => ({ dir: wayOf(l, b.cols), cells: l.map((i) => ({ r: Math.floor(i / b.cols), c: i % b.cols, soak: soak(i), seed: i })) })), { size: z, x0, y0, t: 0.4 });
    b.marks.forEach((k, i) => { if (!k) return; const write = () => put(i, () => mark(g, k, z, { v: L.v(i * 7 + 3), soak: on.has(i) ? 0 : soak(i) })); if (later) later.push(write); else write(); });
  }
  function tallOf(b, w) { return (w * (1 - LEFT - EDGE) / b.cols) * b.rows + w * EDGE * 2; }
  /* a picture of something, its middle in the middle. d: device pixels to one unit */
  const bake = (w, hh, d, draw) => { const cv = K.stay(canvas(Math.ceil(w * d), Math.ceil(hh * d)), (g) => { g.scale(d, d); g.translate(w / 2, hh / 2); draw(g); }); return { cv, w, h: hh }; };
  UI.el.page = (b, w) => { const hh = tallOf(b, w), p = bake(w * 1.06, hh * 1.08, K.dpr(), (g) => drawPage(g, b, w)); Object.assign(p.cv.style, { width: p.w + 'px', height: p.h + 'px', display: 'block' }); p.cv.setAttribute('aria-hidden', 'true'); return p.cv; };

  // ================================================================ the day, drawn
  const nameOf = (id, boss) => { const s = R.SUBJECTS[id]; return !s ? 'Somebody' : id === 'principal' || (boss && !s.solo) ? s.boss : s.student; };
  /* two lines: who it was, and how close. [name, how, is it a good thing] */
  function headline(s, foe) {
    if (!s.won && !s.death) return [SAY.left, SAY.early, false]; if (s.won && !s.summer) return s.cleaned ? [SAY.you, SAY.under, true] : s.deep && s.death ? [SAY.down, SAY.yours, true] : [SAY.you, put(SAY.spare, { n: many(s.hearts || 1, 'heart') }), true]; if (!foe) return [SAY.hall, SAY.got, false];
    return [foe.name, foe.short > 0 && foe.short < 4 ? put(SAY.short, { n: many(foe.short, 'heart') }) : put(SAY.still, { n: fmt(foe.hp) }), false];
  }
  /* o: H (how high, when it is 360 wide), k (its units on the glass), D (device pixels to one of those), rec, share.   -> { jobs, draw(g, t), end }
     jobs: small ones, before it can be drawn. t: seconds since it was laid down; the row is written first, then the page lands, then comes the grade
     o.across: the glass lies across (BT.Stage.ui). The same things in the same order, spread over the whole glass and in its units (k is 1): who it was, the row and the bag on the outside, the page as large as it gets in the middle,
     and the grade over the buttons, which stand under the thumb. See `spread` */
  function spread(V) {
    const f = !!V.short, m = f ? 10 : 30, l = (V.safe.left || 0) + m, r = V.W - (V.safe.right || 0) - m, w = f ? clamp(V.W * 0.27, 186, 236) : clamp(V.W * 0.265, 264, 380), col = f ? clamp(V.W * 0.25, 178, 224) : clamp(V.W * 0.25, 252, 340), gap = f ? 14 : 24, c = V.flip ? l : r - col;
    const x = V.flip ? r - w : l, a = V.flip ? c + col + gap : x + w + gap, b = V.flip ? x - gap : c - gap; return { f, W: V.W, x, w, c, col, bx: (a + b) / 2, bw: b - a, top: (V.safe.top || 0) + (f ? 10 : 30), end: V.H - Math.max(f ? 10 : 30, (V.safe.bottom || 0) + 6), H: V.H };
  }
  /* a line of handwriting that is too long becomes two, at a comma */
  const inTwo = (str, z, max) => { const g = canvas(2, 2).getContext('2d'); g.font = `${z}px Pencil`; const i = str.lastIndexOf(', '); return i > 0 && g.measureText(str).width > max ? [str.slice(0, i + 1), str.slice(i + 2)] : [str]; };
  function dayOf(s, day, o) {
    const H = o.H, k = o.k, D = o.D, foe = day.foe, hw = !!s.daily, b = s.best, [name, how, good] = headline(s, foe), T = BT.Type, V = calm() ? 0 : 1, parts = [], jobs = [], S = (n) => n * k, out = s.won || s.summer, last = out ? PERIODS + 1 : clamp((s.death && s.death.period) || s.period || 1, 1, PERIODS), ended = !!s.death && !out;
    /* a thing of this picture: its middle x, y, when it comes (at), how it comes (way), and what it is */
    const add = (x, y, w, hh, at, way, draw, z = 0) => { const p = { x, y, at, way, z, pic: null }; parts.push(p); jobs.push(() => { p.pic = bake(S(w), S(hh), D, draw); }); return p; }, marks = [], write = (now) => { while (marks.length && marks[0].at <= now) marks.shift().go(); }, small = (g, t, x, y, z, col, al = 'left', font = 'Pencil') => T.small(g, t, S(x), S(y), S(z), col, al, font), big = (g, t, x, y, z, col, al = 'left') => T.text(g, t, S(x), S(y), S(z), col, { align: al }), fit = (t, z, max) => { const n = K.measure(t); return Math.min(z, max / n); };
    const foot = o.share ? 40 : 0, bag = slots(s), pens = (s.marks || []).filter((m) => m !== 'x' && R.MARKS[m]), oneRow = H < 520, roomy = !!b && H > 545, Eh = !bag.length && !pens.length ? 0 : (bag.length ? 46 : 0) + (pens.length && !(oneRow && bag.length) ? 34 : 0), top = 88, from = top + (H < 480 ? 44 : 54) + 12, to = H - foot - Eh - (Eh ? 10 : 4) - (roomy ? 46 : 0), cap = b ? 28 : 0; let sq = H < 480 ? 44 : 54, gap = H < 480 ? 9 : 11, y1 = top + sq / 2 + 2;

    // ---- who, and how close. A long second line is small and sits close: then the tail of a g above it needs room of its own ('You got out', 'and nothing is left down there')
    const Q = o.across ? spread(o.across) : null, f = !!Q && Q.f; let at0 = 0; if (Q) {      // at0: how far down the words go
      const lz = f ? 16 : 19, nm = f ? 34 : 54, hz = f ? 23 : 34, cx = Q.x + Q.w / 2; let y = Q.top + lz * 0.5; const say = (hh, draw) => { const y0 = y; add(cx, y0, Q.w + 16, hh, -1, 'still', (g) => { g.translate(S(-cx), S(-y0)); draw(g, y0); }); };
      inTwo(o.what, lz, Q.w).forEach((str, i) => { if (i) y += lz * 1.05; say(lz * 2, (g, y) => small(g, str, Q.x, y + lz * 0.3, lz, QUIET, 'left', 'Pencil')); }); const z1 = fit(name, nm, Q.w - 4), z2 = fit(how, hz, Q.w - 4); y += lz * 0.75 + z1 * 0.5; say(z1 * 1.6, (g, y) => big(g, name, Q.x, y, z1, CREAM)); y += z1 * 0.48 + z2 * 0.62 + (z2 < hz * 0.8 && /[gjpqy]/.test(name) ? z1 * 0.17 : 0); say(z2 * 1.7, (g, y) => big(g, how, Q.x, y, z2, good ? CREAM : BITE)); at0 = y + z2 * 0.6;
    } else {
      const line = (y, draw) => add(142, y, 260, 44, -1, 'still', (g) => { g.translate(S(-142), S(-y)); draw(g); }); line(20, (g) => small(g, o.what, 18, 20, 16, QUIET, 'left', 'Pencil')); line(43, (g) => big(g, name, 18, 43, fit(name, 31, 232), CREAM)); line(71, (g) => big(g, how, 18, 71, fit(how, 24, 232), good ? CREAM : BITE));
    }

    // ---- the row: a cross for every period you got through, and who was sitting in the last one
    if (Q) { gap = f ? 7 : 12; sq = Math.min(f ? 42 : 62, (Q.w - gap * 4) / 5); y1 = at0 + (f ? 9 : 22) + sq / 2; }
    const X0 = (Q ? Q.x : 18) + sq / 2, step = Q ? sq + gap : Math.min(sq + gap, (324 - sq) / 4), slow = V * 0.13; let t = V * 0.25;
    for (let p = 1; p <= PERIODS; p++) {
      const x = X0 + (p - 1) * step, done = p < last, here = p === last, at = done || here ? (t += slow) : -1;
      add(x, y1, sq + 12, sq + 12, -1, 'still', (g) => {
        if (!done && !here) { g.strokeStyle = ASLEEP; g.lineWidth = S(1.8); g.lineCap = 'round'; g.setLineDash([S(5), S(6)]); g.strokeRect(S(-sq / 2 + 3), S(-sq / 2 + 3), S(sq - 6), S(sq - 6)); return; }
        const q = rnd(8200 + p), j = () => q.range(-1.4, 1.4), a = sq / 2; g.rotate(q.range(-0.05, 0.05)); blot(`${S(-a + j())},${S(-a + j())}! ${S(a + j())},${S(-a + j())}! ${S(a + j())},${S(a + j())}! ${S(-a + j())},${S(a + j())}!`, { seed: 8200 + p, rough: S(0.4), step: 5 }).fill(g, here ? '#d6ccb9' : CREAM);
        if (here && foe && !hw && ended) { const f = UI.face(foe.id, { boss: foe.boss }); if (f) { const c = S(sq - 7); g.drawImage(f, -c / 2, -c * 0.477, c, c * 0.955); } }
      });
      if (done || (here && ended)) add(x, y1, sq + 16, sq + 16, at, done ? 'pen' : 'slam', (g) => { g.translate(0, 0); mark(g, done ? 'x' : 'O', S(sq), { v: p % 5 }); }, 1).snd = done ? ['draw_x', { pitch: p }] : ['draw_o', {}];
    }
    if (s.summer) { const n = Math.max(1, (s.period || 6) - PERIODS); add((Q ? Q.x : 18) + 4 * step + sq - 3, y1 + sq * 0.4, 52, 40, t, 'pop', (g) => { g.rotate(-0.08); const a = S(17), c = S(12); blot(`${-a},${-c}! ${a},${-c}! ${a},${c}! ${-a},${c}!`, { seed: 8250, rough: S(0.4), step: 4 }).fill(g, '#ffc914'); T.text(g, '+' + n, 0, S(1), S(18), INK, { align: 'center' }); }, 2); }      // so many periods of July. Yellow, because a black tag has no edges on black boards

    /* one floor below all of them. Only whoever has been there knows that it can be on a card like this */
    if (s.deep && !s.summer) { t += V * 0.16; add((Q ? Q.x : 18) + 4 * step + sq - 3, y1 + sq * 0.42, 52, 44, t, 'pop', (g) => { g.rotate(-0.08); const a = S(16), c = S(15); blot(`${-a},${-c}! ${a},${-c}! ${a},${c}! ${-a},${c}!`, { seed: 8251, rough: S(0.4), step: 4 }).fill(g, '#16c3b0'); mark(g, s.cleaned ? 'x' : 'O', S(26), { v: 2 }); }, 2).snd = s.cleaned ? ['draw_x', { pitch: 6 }] : ['draw_o', {}]; }

    // ---- the page of the best GO, and what it came to
    t += V * 0.28; const mid = Q ? (Q.top + Q.end) / 2 : (from + to - cap) / 2; let land = t;
    /* across: what lies in the bag stands at the foot of its side, and what you have held and chained between that and the row */
    const is = Q ? Math.min(f ? 44 : 63, (Q.w + 7) / 5) : 1, iz = is - (f ? 6 : 9), n1 = Q ? Math.max(1, Math.floor((Q.w + 9) / is)) : 1, pz = Q ? clamp((Q.w + 4) / Math.max(1, pens.length) - 5, f ? 22 : 30, f ? 27 : 36) : 1, n2 = Q ? Math.max(1, Math.floor((Q.w + 4) / (pz + 5) + 1e-6)) : 1, tallBag = Math.ceil(bag.length / n1) * is, bagTop = Q ? Q.end - tallBag - (pens.length ? (pz + 6) * Math.ceil(pens.length / n2) : 0) : 0;
    if (b) {
      const str = whole(b.sum || b.damage), nz = Math.min(Q ? (f ? 68 : 118) : H < 480 ? 56 : roomy ? 80 : 68, (Q ? Q.bw + (f ? 10 : 30) : 312) / Math.max(1, BT.Go.wide(str, 1))), room = (Q ? Q.end - Q.top : to - from) - cap - nz * 0.56, pw = Math.min(room / (tallOf(b, 1)), Q ? Q.bw * 0.96 : roomy ? 306 : 226), ph = tallOf(b, pw), px = Q ? Q.bx : 180, from1 = Q ? Q.top + (room - ph) / 2 : from, py = from1 + ph / 2 + 2, ny = from1 + ph + nz * 0.12, bz = Q ? (Q.W / 2 + 60) / 190 : 1, whom = b.foe && !hw ? put(SAY.on, { who: nameOf(b.foe, b.boss) }) : '';
      const P = BT.Cine && foe && !hw ? BT.Cine.kit.palette(b.foe || foe.id) : null; add(Q ? Q.W / 2 : 180, py + 4, Q ? Q.W + 80 : 380, ph * 1.3 + 70, -1, 'still', (g) => lampOn(g, S(Q ? Math.min(Q.W * 0.43, pw * 0.98 + 60) : 196), S(ph * 0.52 + (Q ? 20 : 8)), P ? P.deep : '#3a2c9e'), -1);
      const l0 = land, much = b.marks.filter((q) => q).length, beat = V * Math.min(0.05, 0.7 / Math.max(1, much)), full = land + V * 0.24 + much * beat; add(px, py, pw * 1.14, ph * 1.18, land, 'fall', (g) => { const l = []; g.rotate(-0.045); drawPage(g, b, S(pw), l); l.forEach((go, i) => marks.push({ at: l0 + V * 0.22 + i * beat, go })); }, 2.5).snd = ['block', { tier: 1, vol: 0.8 }]; land = full;
      const nil = canvas(4, 4).getContext('2d'); [...new Set(str)].forEach((c) => jobs.push(() => { BT.Go.letters(nil, c, 0, 0, S(nz), CREAM); }));      // every figure is inked by itself, before the number is put together
      add(px, ny, Q ? Q.bw + 60 : 356, nz * 2.5, land, 'slam', (g) => { if (b.press > 1.001 && b.sum === b.damage) { const m = `${fmt(b.ink)} \u00d7 ${BT.util.factor(b.press)}`; BT.Go.letters(g, m, S(-nz * 0.06), S(-nz * 0.84), S(Math.min(nz * 0.42, 220 / BT.Go.wide(m, 1))), YELLOW); } BT.Go.letters(g, str, 0, 0, S(nz), CREAM); }, 4).snd = ['stamp', {}];
      add(px, ny + nz * 0.5 + 17, Q ? Q.bw + 40 : 340, 26, land, 'still', (g) => small(g, curly((o.rec ? SAY.ever : SAY.best) + whom), 0, 5, Q && !f ? 20 : 17, o.rec ? YELLOW : QUIET, 'center'), 5);
      /* beside it: the paper you have held on to, and GO after GO after GO */
      const side = Math.max(38, (180 - pw / 2) / 2 + 2), open = roomy || !!Q, cz = Q ? Math.min(f ? 1 : 1.32, Q.w / 222) : 1, y2 = y1 + sq / 2, sy = Q ? (y2 + Math.min(bagTop, y2 + (f ? 110 : 190))) / 2 : roomy ? to + 24 : py + ph * 0.02, sx1 = Q ? Q.x + 31 * cz : roomy ? 96 : side, sx2 = Q ? Q.x + Q.w * 0.53 + 27 * cz : roomy ? 236 : 360 - side, count = (g, n) => T.text(g, '\u00d7' + n, S(open ? 34 : 0), S(open ? 1 : 29), S(open ? 31 : 25), CREAM, { align: open ? 'left' : 'center' });
      add(sx1, sy, (open ? 190 : 84) * cz, (open ? 60 : 96) * cz, land + V * 0.22, 'pop', (g) => { if (Q) g.scale(cz, cz); g.rotate(-0.08); const a = S(29), c = S(14); blot(`${-a},${-c}! ${-a / 2},${-c + S(1.6)} 0,${-c} ${a / 2},${-c + S(1.8)} ${a},${-c}! ${a - 1},${c}! ${-a + 1},${c + 1}!`, { seed: 8310, rough: S(0.5), step: 4 }).fill(g, SLIP); T.text(g, 'HOLD', 0, 1, S(17), INK, { align: 'center' }); g.rotate(0.08); count(g, s.heldMax || 0); }, 3);
      add(sx2, sy, (open ? 190 : 84) * cz, (open ? 60 : 96) * cz, land + V * 0.3, 'pop', (g) => { if (Q) g.scale(cz, cz); for (const [i, x, y, a] of [[0, -7, -5, 0.05], [1, 5, 2, -0.05]]) { g.save(); g.translate(S(x), S(y)); g.rotate(a); if (i) brush(`${S(-23)},${S(1.5)},${S(26)} 0,${S(1)},${S(30)} ${S(24)},${S(1)},${S(25)}`, { seed: 8320, rough: S(0.8), dry: 0.06, step: 4 }).fill(g, NIGHT); brush(`${S(-22)},0,${S(23)} 0,${S(-0.6)},${S(27)} ${S(23)},0,${S(22)}`, { seed: 8321 + i, rough: S(0.8), dry: 0.08, step: 4 }).fill(g, i ? YELLOW : '#9a6f04'); if (i) T.text(g, 'GO', 0, 1, S(18), INK, { align: 'center' }); g.restore(); } count(g, s.chainMax || 1); }, 3);
    } else add(Q ? Q.bx : 180, mid, Q ? Q.bw + 60 : 340, 60, land, 'pop', (g) => small(g, SAY.none, 0, 6, Q && !f ? 32 : 22, QUIET, 'center', 'Pencil'));

    // ---- what was in the bag
    let ey = to + 10 + (roomy ? 46 : 0); const tb = land + V * 0.4;
    if (Q) {
      const thing = (g, ids) => { if (ids.length > 1 && BT.Paper && BT.Paper.pair) BT.Paper.pair(g, ids[0], ids[1], 0, 0, S(iz * 0.86), { palette: 'color' }); else BT.Icons.draw(g, ids[0], 0, 0, S(iz), { palette: 'color' }); }; bag.forEach((q, i) => { if (q.ids.length < 2 && BT.Icons.order) jobs.push(...BT.Icons.order(q.ids[0], S(iz) * D, { palette: 'color' })); add(Q.x + iz / 2 + (i % n1) * is, bagTop + is / 2 + Math.floor(i / n1) * is, iz * 1.4, iz * 1.4, tb, 'pop', (g) => thing(g, q.ids), 2); });
      pens.forEach((m, i) => add(Q.x + pz / 2 + (i % n2) * (pz + 5), bagTop + tallBag + (Math.floor(i / n2) + 0.5) * (pz + 6), pz + 10, pz + 10, tb + V * 0.08, 'pop', (g) => { const a = S(pz / 2), q = rnd(8400 + i); g.rotate(q.range(-0.06, 0.06)); blot(`${-a},${-a}! ${a},${-a}! ${a},${a}! ${-a},${a}!`, { seed: 8400 + i, rough: 0.8, step: 4 }).fill(g, SLIP); mark(g, m, S(pz * 0.94), {}); }, 2));
    } else if (Eh) {
      const pw1 = oneRow && bag.length ? 24 : 27, inRow = oneRow && bag.length && pens.length, wide = bag.length * 44, all = pens.length * (pw1 + 3), sx = Math.min(inRow ? 18 : 360, (360 - wide) / 2), thing = (g, ids, z) => { if (ids.length > 1 && BT.Paper && BT.Paper.pair) BT.Paper.pair(g, ids[0], ids[1], 0, 0, S(z * 0.86), { palette: 'color' }); else BT.Icons.draw(g, ids[0], 0, 0, S(z), { palette: 'color' }); };
      bag.forEach((q) => { if (q.ids.length < 2 && BT.Icons.order) jobs.push(...BT.Icons.order(q.ids[0], S(38) * D, { palette: 'color' })); });      // each picture is inked by itself as well
      if (bag.length) add(180, ey + 22, 360, 56, tb, 'pop', (g) => bag.forEach((q, i) => { g.save(); g.translate(S(sx + 22 + i * 44 - 180), 0); thing(g, q.ids, 38); g.restore(); }), 2); if (bag.length && !inRow) ey += 46;
      if (pens.length) add(180, ey + (inRow ? 22 : 16), 360, 40, tb + V * 0.08, 'pop', (g) => { const x0 = inRow ? Math.max(18 + wide + 8, 342 - all) : (360 - all) / 2, n = inRow ? Math.floor((342 - x0) / (pw1 + 3)) : pens.length; pens.slice(0, n).forEach((m, i) => { g.save(); g.translate(S(x0 + pw1 / 2 + i * (pw1 + 3) - 180), 0); const a = S(pw1 / 2), q = rnd(8400 + i); g.rotate(q.range(-0.06, 0.06)); blot(`${-a},${-a}! ${a},${-a}! ${a},${a}! ${-a},${a}!`, { seed: 8400 + i, rough: 0.8, step: 4 }).fill(g, SLIP); mark(g, m, S(pw1 * 0.94), {}); g.restore(); }); }, 2);
    }

    // ---- the grade. under: where the sentence below it begins. On a phone held sideways 'Honors VIII is open' and three buttons need so much of that side that the paper gives way a little
    const tg = land + V * 0.85, gz = Q ? Math.min(f ? 1.14 : 1.9, o.under ? Math.max(0.72, (o.under - Q.top - 10) / 84) : 9) : 1, gx = Q ? Q.c + Q.col / 2 : 306, gy = Q ? Q.top + 42 * gz : 46; add(gx, gy, 104 * gz, 100 * gz, -1, 'still', (g) => { g.rotate(0.07); const a = S(42 * gz), c = S(39 * gz); g.save(); g.translate(S(2.4), S(3.4)); blot(`${-a},${-c}! ${a},${-c}! ${a},${c}! ${-a},${c}!`, { seed: 8500, step: 5 }).fill(g, '#0b0908'); g.restore(); blot(`${-a},${-c}! 0,${-c + 1} ${a},${-c}! ${a - 1},0 ${a},${c}! ${-a},${c}!`, { seed: 8500, rough: S(0.5), step: 5 }).fill(g, CREAM); }, 1);
    add(gx, gy, 120 * gz, 120 * gz, tg, 'slam', (g) => { const st = K.stamp(s.grade, { size: S((s.grade.length > 1 ? 40 : 42) * gz) * D / K.dpr(), color: C.red }), q = K.dpr() / D, w = parseFloat(st.style.width) * q, hh = parseFloat(st.style.height) * q; g.rotate(-0.08); g.drawImage(st, -w / 2, -hh / 2, w, hh); }, 9).snd = ['stamp', {}];
    if (o.share) add(180, H - 22, 360, 40, -1, 'still', (g) => { g.translate(S(-180), 0); const P = BT.Cine && BT.Cine.title; if (!(P && P.print && P.print(g, S(18 + 36), 0, S(36)))) big(g, BT.NAME, 18, 0, 25, CREAM); small(g, SAY.turn, 342, 7, 23, CREAM, 'right', 'Hand'); }, 1);      // the name is the poster, small

    const loud = parts.filter((p) => p.snd); parts.sort((a, c) => a.z - c.z); const end = tg + 0.3;      // loud: what is heard, always in the same order, however the card lies: nothing is heard twice because somebody has turned it
    /* how each of them comes: 'pen' is written from the upper left, 'fall' drops onto the desk, 'slam' comes from close to your eye, 'pop' is suddenly there */
    function draw(g, now = 1e9) {
      write(now);
      for (const p of parts) { if (!p.pic || (p.at > now && p.at >= 0)) continue; const u = p.at < 0 || !V ? 1 : clamp((now - p.at) / { pen: 0.12, fall: 0.2, slam: 0.14, pop: 0.16, still: 0.01 }[p.way]), e = u >= 1 ? 1 : outBack(u); g.save(); g.translate(S(p.x), S(p.y)); let z = 1;
        if (u < 1) { if (p.way === 'fall') { z = lerp(1.6, 1, e); g.rotate(0.22 * (1 - u)); g.translate(0, S(-60) * (1 - u)); } else if (p.way === 'slam') z = lerp(2.3, 1, e); else if (p.way === 'pop') z = lerp(0.4, 1, e); else if (p.way === 'pen') { const w = p.pic.w; g.beginPath(); g.rect(-w / 2, -w / 2, w * u, w); g.clip(); } }
        if (z !== 1) g.scale(z, z); g.drawImage(p.pic.cv, -p.pic.w / 2, -p.pic.h / 2, p.pic.w, p.pic.h); g.restore(); }
    }
    return { jobs, parts, loud, draw, end, land, words: `${name}: ${how}.`, free() { parts.forEach((p) => { if (p.pic) drop(p.pic.cv); p.pic = null; }); } };
  }
  /* a color of theirs, as it looks at night */
  const tint = (c) => { const n = parseInt(c.slice(1), 16), m = [23, 18, 28], v = [n >> 16, n >> 8 & 255, n & 255].map((q, i) => Math.round(q * 0.44 + m[i] * 0.56)); return `rgb(${v})`; };      // never so bright that anybody looks there first
  /* One lamp in the colour of whoever sat there, and it stands on your page: two flat bits of light with teeth all the way round, the outer one weaker. The boards one sees through them are the ones of the card (UI.dusk). rx, ry: how far the light goes */
  function lampOn(g, rx, ry, c) {
    const edge = (k, seed) => { const q = rnd(seed); g.beginPath(); for (let i = 0; i < 168; i++) { const a = i / 168 * Math.PI * 2, v = k * (0.93 + 0.045 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 7 + seed * 2) + (i % 2 ? 0.02 + 0.15 * q() * q() : 0)); g.lineTo(Math.cos(a) * rx * v, Math.sin(a) * ry * v); } g.closePath(); g.fill(); };
    g.save(); g.fillStyle = tint(c); g.globalAlpha = 0.5; edge(1, 8301); g.globalAlpha = 0.72; edge(0.82, 8307); g.restore();
  }
  const whatDay = (s, day) => (s.daily ? `Homework, ${UI.nice(s.daily, true)}${day.practice ? ', second try' : ''}` : `Report card${s.honors && R.HONORS[s.honors - 1] ? ', ' + R.HONORS[s.honors - 1].name : ''}`);

  // ================================================================ to send
  UI.dayPic = async (s, day) => {
    const D = K.dpr(), k = 3 / D, cv = canvas(1080, 1350), g = cv.getContext('2d'), A = dayOf(s, day || {}, { H: 450, k, D, share: true, what: whatDay(s, day || {}) }); g.fillStyle = NIGHT; g.fillRect(0, 0, 1080, 1350); if (UI.dusk) { g.save(); g.scale(3, 3); UI.dusk(g, 360, 450, { seed: 'Report card', room: () => [[12, 96, 60, 60, true], [292, 120, 62, 50, true]] }); g.restore(); } while (A.jobs.length) { const q = A.jobs.shift()(); if (Array.isArray(q)) A.jobs.unshift(...q); await new Promise((ok) => setTimeout(ok, 0)); } g.scale(D, D); A.draw(g); A.free(); return cv;
  };
  UI.shareText = (s, day) => {
    day = day || {}; const foe = day.foe, p = (s.death && s.death.period) || s.period || 1, link = UI.dare.write(s, day), when = p > PERIODS ? 'in July' : p === PERIODS ? 'in the long hallway' : `in period ${p}`, who = foe && !s.daily ? foe.name : p === PERIODS ? 'The principal' : 'Somebody';
    const tale = s.won ? 'I got out.' : s.death ? `${who} got me ${when}.` : 'I left early. I had a thing.', facts = s.bestHit ? `Best GO!: ${fmt(s.bestHit)}.${s.heldMax ? ` Held ${s.heldMax === 1 ? 'once' : s.heldMax + ' times'}.` : ''}${s.chainMax > 1 ? ` One GO! went off ${s.chainMax} times.` : ''}` : '';
    return [`${BT.NAME || 'Tic Tac GO'}${s.daily ? ' homework, ' + UI.nice(s.daily, true) + (day.practice ? ', second try' : '') : ''}: ${s.grade}`, tale, facts, link ? `${s.daily ? 'Everybody gets the same day.' : 'Same map, same people.'} Your turn: ${link}` : ''].filter(Boolean).join('\n');
  };
  const canSend = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; } };
  /* The picture is made while the card is being looked at: a phone only lets a tap share what is there already */
  function shareButton(s, day) {
    let ready = null; const make = async () => { const cv = await UI.dayPic(s, day), blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.9)); drop(cv); return new File([blob], 'report-card.jpg', { type: 'image/jpeg' }); };
    const b = button('Share', async () => {
      const text = UI.shareText(s, day); let how = null; if (canSend()) try { await navigator.share({ files: [await (ready = ready || make())], text }); how = 'Sent'; } catch (e) { if (e && e.name === 'AbortError') return; }
      if (!how) how = (await UI.copy(text)) ? 'Copied' : null; if (!how) return; sfx('stamp'); b.querySelector('.t').textContent = how; UI.live(how);
    }, { kind: 'night', aria: 'Share this day' }); b.ahead = () => { if (canSend() && !ready) ready = make().catch(() => null); }; return b;
  }

  // ================================================================ the report card
  UI.css(`
    .rep.full { background: ${NIGHT}; } .rep .panel { padding: calc(4px + var(--safe-top)) 14px calc(10px + var(--safe-bottom)); gap: 9px; } .rep .day1 { flex: 1; min-height: 0; margin: 0 -14px; position: relative; } .rep .day1 canvas { position: absolute; left: 0; top: 0; display: block; }
    .rep .pen1 { font: 20px/1.12 Hand; font-variant-ligatures: no-contextual; color: ${BITE}; text-align: center; text-wrap: balance; padding: 0 4px; min-height: 22px; flex: none; } .rep .pen1.good { color: ${CREAM}; font: 18px/1.15 Pencil; }
    .rep .foot { margin-top: 0; } .rep .foot.low > .btn { flex: 1 1 0; min-width: 0; min-height: 50px; font-size: 19px; padding-inline: 4px 10px; } .rep .foot.low { gap: 9px; }
    @media (max-height: 720px) { .rep .panel { gap: 6px; padding-bottom: calc(7px + var(--safe-bottom)); } .rep .pen1 { font-size: 18px; line-height: 1.05; } .rep .foot .btn.huge { min-height: 54px; } .rep .foot.low > .btn { min-height: 45px; } }
    /* across: the picture has the whole glass, and what can be pressed stands in a column under the thumb. How wide it is, and where, says spread() */
    .side .rep.full .panel { padding: 0 var(--pr) calc(26px + var(--safe-bottom)) var(--pl); gap: 11px; justify-content: flex-end; } .side.short .rep.full .panel { padding-bottom: max(9px, calc(4px + var(--safe-bottom))); gap: 8px; } .side .rep .day1 { position: absolute; inset: 0; margin: 0; } .side .rep .pen1, .side .rep .foot { position: relative; }
    .side .rep .pen1 { font-size: 24px; margin-bottom: 8px; } .side .rep .pen1.good { font-size: 21px; } .side .rep .foot .btn.huge { min-height: 84px; } .side .rep .foot.low { flex-wrap: wrap; } .side .rep .foot.low > .btn { flex: 1 1 40%; min-height: 54px; }
    .side.short .rep .pen1, .side.short .rep .pen1.good { font-size: 18px; line-height: 1.05; margin-bottom: 0; } .side.short .rep .foot .btn.huge { min-height: 56px; } .side.short .rep .foot.low { gap: 8px; } .side.short .rep .foot.low > .btn { min-height: 46px; font-size: 18px; padding-inline: 4px 8px; }

    .prec.full { background: ${NIGHT}; } .prec .in { flex: 1; min-height: 0; margin: 0 -16px; padding: 2px 16px 16px; } .prec .hero { position: relative; display: grid; place-items: center; margin: 2px 0 4px; } .prec .hero .num { position: absolute; left: 0; right: 0; bottom: -24px; display: grid; place-items: center; } .prec .cap { text-align: center; font: 17px/1 Pencil; color: ${QUIET}; margin: 30px 0 18px; }
    .prec .nums { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px 6px; margin-bottom: 20px; } .prec .nums > div { grid-column: span 2; text-align: center; display: grid; justify-items: center; gap: 1px; } .prec .nums > div:nth-child(-n + 2) { grid-column: span 3; } .prec .nums span.l { font: 16px/1 Pencil; color: ${QUIET}; }
    .prec h3 { font: 22px/1.1 Thick; color: ${CREAM}; margin-bottom: 4px; } .prec li { display: grid; grid-template-columns: 44px auto minmax(0, 1fr); gap: 10px; align-items: center; min-height: 44px; border-top: 2px solid #2c2622; } .prec li .g { font: 23px/1 Thick; color: ${BITE}; } .prec li .r { font: 20px/1 Thick; color: ${CREAM}; text-align: right; } .prec .none { color: ${QUIET}; text-align: center; padding: 60px 20px; }
    /* across: the best of all on one side, everything that can be counted on the other */
    .side .prec.full .panel { --edge: max(26px, calc((var(--ui-w) - 1240px) / 2)); display: grid; grid-template: auto minmax(0, 1fr) / 46fr 54fr; column-gap: 34px; padding: calc(16px + var(--safe-top)) calc(var(--edge) + var(--safe-right)) 0 calc(var(--edge) + var(--safe-left)); } .side .prec .head { grid-area: 1 / 1; } .side .prec .best1 { grid-area: 2 / 1; align-self: center; min-width: 0; padding-bottom: calc(22px + var(--safe-bottom)); } .side .prec .best1 .hero { margin: 0; } .side .prec .best1 .hero .num { left: 50%; right: auto; transform: translateX(-50%); } .side .prec .best1 .cap { margin: 34px 0 0; } .side .prec .in { grid-area: 1 / 2 / 3 / 3; margin: 0 -8px; padding: 14px 8px calc(24px + var(--safe-bottom)); } .side .prec p.big.none { grid-column: 1 / 3; align-self: center; font-size: 26px; }
    .side.short .prec.full .panel { --edge: 12px; padding-top: calc(8px + var(--safe-top)); column-gap: 22px; } .side.short .prec .best1 { padding-bottom: max(8px, var(--safe-bottom)); } .side.short .prec .best1 .cap { margin-top: 28px; } .side.short .prec .in { padding-top: 8px; } .side.short .prec .nums { gap: 12px 6px; margin-bottom: 14px; }
  `);
  UI.report = (s, o = {}) => { let turned = null; return ask({ full: true, night: true, room: (w, h) => (w > h ? [[w * 0.3, 10, w * 0.38, h * 0.06, true]] : h < 700 ? [] : [[8, h * 0.705, w * 0.15, h * 0.1, true], [w * 0.85, h * 0.705, w * 0.14, h * 0.1, true]]), label: 'Report card', cls: 'rep', turn: () => turned && turned(), lost: () => turned && turned(true) }, (p, done) => {
    const live = BT.Game && BT.Game.run, m = UI.meta.get(), day = Object.assign({}, o.day || UI.dayOf(live)), hw = !!s.daily, won = s.won && !s.summer, gone = !s.won && !s.death, dare = day.dare, rec = (o.records || []).includes('hit');
    /* ---- one sentence: what you can do better, or what has just been opened. If there is nothing else to say: what a boss has given back to the school today */
    const back = (o.opened || []).filter((id) => R.TRINKETS[id]), gave = back.length ? R.WORDS.put(R.WORDS.opened.card, { what: back.length < 3 ? back.map((id) => R.TRINKETS[id].name.replace(/ /g, '\u00a0')).join(' and ') : back.length + ' things' }) : '';
    const said = dare ? UI.dared(s, day) : !won && !gone && live ? UI.remark(live, s) : o.honors ? `${R.HONORS[o.honors - 1].name} is open. ${R.HONORS[o.honors - 1].text}` : '', sent = said || gave, word = sent ? h('p.pen1' + (won || dare || !said ? '.good' : ''), curly(sent)) : null, box = h('div.day1');
    /* ---- what now. A new day asks first what you bring, and whatever is new to bring has its moment then (UI.bring). Whoever turns round there is back here. UI.next is the day that begins */
    const go = (next) => { UI.next = next; done('again'); }, choose = async () => { const v = await UI.bring(); if (v) go(v); };
    const same = () => go({ seed: hw ? 'daily-' + s.daily : s.seed, daily: s.daily || null, kit: s.kit, honors: s.honors || 0, practice: hw, capsule: day.capsule || null, first: !!day.first, rough: !!day.rough, dare }), rematch = dare && !s.won && UI.behind(s, day), share = shareButton(s, day), news = UI.meta.unseen(m).length > 0; UI.next = null;
    const main = rematch ? button('Again', same, { first: true, cls: 'huge', sub: 'same day, same dare' }) : button('New day', choose, { first: true, cls: 'huge', id: 'newday', sub: news ? 'something new to bring' : 'what do you bring?' });
    const night = (label, fn, sub) => button(label, fn, { kind: 'night', sub });
    p.append(...[box, word, h('div.foot', main), h('div.foot.low', share, won && !(live && R.canStay && !R.canStay(live)) ? night('Summer', () => done('summer')) : rematch ? night('New day', choose) : hw ? night('Second try', same) : null, night('Go home', () => done('home')))].filter(Boolean));

    /* ---- the picture. As soon as it is known how much room there is */
    let A = null, cv = null, g = null, D = K.dpr(), t = 0, before = 0, fast = false, over = false; const heard = new Set();
    const place = () => { const V = BT.Stage.ui; if (!V.side) return; const q = spread(V); p.style.setProperty('--pl', q.c + 'px'); p.style.setProperty('--pr', V.W - q.c - q.col + 'px'); }; place();
    const lay = () => { const w = box.clientWidth, hh = box.clientHeight, V = BT.Stage.ui, how = [V.side, V.flip].join(); if (!w || !hh || (cv && cv.w === w && cv.hh === hh && cv.how === how)) return; D = K.dpr(); if (A) A.free(); if (cv) { cv.remove(); drop(cv); } const k = V.side ? 1 : Math.min(w / 360, hh / 400); cv = canvas(w * D, hh * D); cv.w = w; cv.hh = hh; cv.how = how; Object.assign(cv.style, { width: w + 'px', height: hh + 'px' }); cv.k = k; g = cv.getContext('2d'); A = dayOf(s, day, { H: Math.min(640, hh / k), k, D, rec, across: V.side ? V : null, under: V.side && word ? word.offsetTop : 0, what: whatDay(s, day) + (dare ? ', on a dare' : '') }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${whatDay(s, day)}. Grade ${s.grade}. ${A.words} ${s.best ? `Best GO!: ${fmt(s.best.sum)}.` : ''} Longest hold: ${s.heldMax || 0}.${s.chainMax > 1 ? ` One GO! went off ${s.chainMax} times.` : ''}`); box.append(cv); };
    const paint = () => { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, cv.w, cv.hh); if (!BT.Stage.ui.side) { const x = (cv.w - 360 * cv.k) / 2, y = Math.max(0, (cv.hh - 640 * cv.k) / 2); g.translate(x, y); } A.draw(g, over ? 1e9 : t); };
    const frame = (now) => {
      if (!box.isConnected) { if (A) A.free(); return; } lay(); if (!A) { requestAnimationFrame(frame); return; } const dt = Math.min(0.1, (now - (before || now)) / 1000); before = now;
      if (A.jobs.length) { const until = performance.now() + 8; while (A.jobs.length && performance.now() < until) { const q = A.jobs.shift()(); if (Array.isArray(q)) A.jobs.unshift(...q); } if (A.jobs.length && A.parts.some((q) => !q.pic && q.at >= 0 && q.at <= t + 0.03)) { paint(); requestAnimationFrame(frame); return; } }      // what is not inked yet holds everything up, what is ready is there at once
      t += dt * (fast ? 5 : 1); A.loud.forEach((q, i) => { if (q.at <= t && !heard.has(i)) { heard.add(i); if (!calm() || q.z === 9) sfx(q.snd[0], q.snd[1]); if (q.z === 9 && navigator.vibrate && !calm()) navigator.vibrate(30); } }); if (!A.jobs.length && (t >= A.end || calm())) over = true; paint(); if (!over) requestAnimationFrame(frame); else ended();
    };
    /* everything stands. The face of whoever it was, if nobody has taken it yet, and the picture to send */
    const ended = () => { UI.live(cv.getAttribute('aria-label') + ' ' + (sent || '')); share.ahead(); const f = day.foe; if (f && !won && !gone && !hw) UI.face.later(f.id, f.boss, () => { if (!box.isConnected) return; const old = A; cv.w = 0; A = null; const c0 = cv; cv = null; lay(); c0.replaceWith(cv); drop(c0); old.free(); all(); }); };
    const all = () => { while (A.jobs.length) { const q = A.jobs.shift()(); if (Array.isArray(q)) A.jobs.unshift(...q); } paint(); };
    requestAnimationFrame(frame); p.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) fast = true; }, true); let off = null; off = BT.Stage.onResize(() => { if (!off) return; if (!box.isConnected) { off(); return; } if (!over) return; lay(); all(); });
    /* turned: it lies there as it was, in its other arrangement, and goes on filling itself in from there. lost: what it is made of came back empty, so all of it is made again */
    turned = (lost) => { if (!box.isConnected) return; place(); if (!cv) return; if (lost) cv.w = 0; lay(); all(); };
  }); };

  UI.report.day = dayOf;                                     // for the tools

  // ================================================================ records
  UI.records = ({ meta } = {}) => ask({ full: true, night: true, room: (w, h) => (w > h ? [[w * 0.06, h * 0.7, w * 0.26, h * 0.24]] : [[18, h - 120, w - 36, 90], [14, 70, w * 0.24, 70, true], [w * 0.74, 20, w * 0.2, 90, true]]), label: SAY.records, back: null, cls: 'prec', turn: true }, (p, done) => {
    const m = meta || UI.meta.get(), b = m.best, V = BT.Stage.ui, side = V.side, half = side ? Math.min(V.W - (V.safe.left || 0) - (V.safe.right || 0), 1240) * 0.46 : V.W, beaten = Object.values(m.past || {}).reduce((n, q) => n + ((q.boss || {}).won || 0), 0), F = Object.keys(R.FEATS), num = (label, v) => h('div', K.word(String(v), { size: 38, max: ((side ? half : V.W) - 40) / 3 - 8, color: CREAM }), h('span.l', label)), D = K.dpr();
    p.append(head(SAY.records, { back: () => done(null), size: 36 })); if (!m.runs) { p.append(h('p.big.none', SAY.blank)); return; }
    let hero = null; if (b.hit) { const pg = b.page, str = whole(b.hit), nz = Math.min(side ? (V.short ? 64 : 104) : low() ? 60 : 74, (half - (side ? 30 : 60)) / BT.Go.wide(str, 1)), n = bake(half, nz * 1.3, D, (g) => BT.Go.letters(g, str, 0, 0, nz, CREAM)); Object.assign(n.cv.style, { width: n.w + 'px', height: n.h + 'px' }); hero = h('div.hero', { role: 'img', 'aria-label': `${SAY.best}: ${str}`, style: pg ? null : `min-height:${nz * 1.3}px` }, pg ? UI.el.page(pg, side ? Math.min(half * 0.86, (V.H - (V.short ? 142 : 230)) * pg.cols / pg.rows) : Math.min(V.W * 0.6, (low() ? 180 : 250) * pg.cols / pg.rows)) : null, h('div.num', n.cv)); if (pg) hero.firstChild.style.transform = 'rotate(-2.6deg)'; }
    /* a day as a row: a cross for every period, and an O where it ended */
    const row = (q) => { const z = 21, cv = canvas(z * 5.2 * D, z * D), last = q.won ? 6 : clamp(q.period || 1, 1, 5); K.stay(cv, (g) => { g.scale(D, D); for (let i = 1; i < 6; i++) { g.save(); g.translate((i - 0.45) * z, z / 2); if (i < last) BT.Board.glyph(g, 'x', 0, 0, z * 0.92, { v: i % 3, col: CREAM }); else if (i === last && !q.left) BT.Look.O(g, z * 0.94, { v: 1 }); else { g.fillStyle = ASLEEP; g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill(); } g.restore(); } }); Object.assign(cv.style, { width: z * 5.2 + 'px', height: z + 'px' }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', q.won ? 'got out' : `period ${last}`); return cv; };
    const list = m.history.filter((q) => !q.old), best = [hero, hero ? h('p.cap', SAY.best + (b.page && b.page.foe ? put(SAY.on, { who: nameOf(b.page.foe, b.page.boss) }) : '')) : null], rest = [h('div.nums', num(SAY.hold, b.hold || 0), num(SAY.row, b.chain || 1), num(SAY.days, m.runs), num(SAY.bosses, beaten), num(SAY.stars, `${m.feats.filter((id) => R.FEATS[id]).length}/${F.length}`)), list.length ? [h('h3', SAY.lately), h('ol', list.map((q) => h('li', h('span.g', q.grade), row(q), h('span.r', fmt(q.hit || 0)))))] : null]; p.append(...(side ? [h('div.best1', best), UI.el.further(h('div.in.scroll', { tabindex: 0 }, rest))] : [h('div.in.scroll', { tabindex: 0 }, best, rest)]));
  });
})(window.BT = window.BT || {});

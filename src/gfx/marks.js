/* BLEEDTHROUGH: BT.Marks, what knickknacks leave on the page: a target in its corner, coins, foil around a line, glue where two of them meet, a mirror along
   the edge, a page that is perforated all around, chalk where an O was, a star that waits, how many turns a line has waited, the chore.

   The page is the calm part of the screen. So: everything keeps to the corner of its square, to the margin or to the string, never on a mark, a stain or an
   eraser. It lies still. It stirs only when the moment is about it, and never more than three of them at a time (stir()). When its moment has come it is gone in a
   third of a second.

   Drawn by BT.Board in page units, on the board's clock:
   Marks.under(g, t)     on the paper, below everything            Marks.string(g, t)   on the loaded lines, below the marks          Marks.over(g, t)   above the marks
   Marks.look(run)       the truth, whenever the show has caught up with the rules: what you carry, where the target hangs, what is on the list
   Marks.play(e)         one event of the rules, as it is shown: something lands, something is taken
   Marks.hit(cell)       the pen has just stopped there: if the target hangs in that corner, that was it
   Marks.clear()         another page
   What it reads: duel.mem.target ({r, c} or several), .coins, .chores, .foil (ids of marks), BT.Loaded.lines and .info.waited, and the grades of what you carry.
   Whatever is not there is not drawn. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, { TAU, INK, clamp, lerp, noise1, outBack, outCubic, inCubic, form, blot, brush } = Ink, { sin, cos, PI, abs, max, min, hypot } = Math;
  const LIGHT = '#fffaf0', PENCIL = '#4a423e', RED = '#d3231b', BLUE = '#1729b4', GOLD = '#ffc914', FOIL = '#b9c9ee';
  const B = () => BT.Board, S = () => BT.Board.state, at = (p) => BT.Board.cell(p.r, p.c), key = (p) => p.r * 20 + p.c, lines = () => (BT.Loaded ? BT.Loaded.lines : NONE), NONE = [];
  let M = null, now = 0, loud = 0, art = null;
  const fresh = () => ({ own: {}, first: null, targets: [], coins: [], chalk: [], chores: [], foil: null, edge: null, stars: [], sure: false });
  /* what hangs on a loaded line moves when the line throbs, and is as still as it is after that: 0..1 */
  const along = () => (stir() ? BT.Loaded.stir : 0);
  /* and if one of the erasers stands just there it hangs a little further along */
  const aside = (p, q) => { const z = S().geo.cell; return !(BT.Eraser && BT.Eraser.near && BT.Eraser.near(p.x, p.y)) ? p : q.dir === 'h' ? { x: p.x, y: p.y - z * 0.2 } : { x: p.x + (q.dir === 'd' ? -0.27 : 0.27) * z, y: p.y + z * 0.27 }; };
  const stir = () => !Stage.calm && ++loud <= 3, has = (id) => M.own[id] !== undefined, hot = () => (S().pal.world ? S().pal.hot : RED), gold = () => (S().pal.world ? S().pal.accent : GOLD);

  // ---------------------------------------------------------------- the things, in a square of 100
  const ell = (x, y, a, b = a, n = 9) => Array.from({ length: n }, (_, i) => `${(x + cos(i / n * TAU) * a).toFixed(1)},${(y + sin(i / n * TAU) * b).toFixed(1)}`).join(' ');
  function cut() {
    const star = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * TAU / 10, r = i % 2 ? 21 : 46; star.push(`${(cos(a) * r).toFixed(1)},${(sin(a) * r).toFixed(1)}!`); }
    return {
      disc: form(ell(0, 0, 46), { w: [2.4, 6], rough: 0.5 }), ring: blot(ell(0, 0, 32), { rough: 0.6 }), eye: blot(ell(0, 0, 13), { rough: 0.6 }), dark: blot('44,-14! 47,8 38,30 18,45 -8,47! 12,36 28,20 36,2!', { rough: 0.6 }), gap: blot(ell(0, 0, 22), { rough: 0.6 }),
      pencil: form('0,0! 11,-8 48,-8! 48,8! 11,8!', { w: [1.6, 3.4] }), wood: blot('1,0! 12,-6.5! 12,6.5!', {}), rub: blot('48,-7! 60,-6 60,6 48,7!', {}), rubE: form('48,-7! 60,-6 60,6 48,7!', { w: [1.6, 3] }),
      cent: brush('17,-19,5 4,-27,9 -15,-18,12 -21,2,13 -13,20,12 5,25,9 18,17,4', { rough: 0.4 }), slit: brush('0,-37,3 1,0,8 0,36,3', { rough: 0.4 }), glint: brush('-34,-12,1 -28,-28,6 -14,-37,1', {}),
      star: form(star.join(' '), { w: [3, 7], rough: 0.4 }), starLit: blot('-3,-38! -11,-13! -36,-10! -14,2! 0,0!', {}),
      puff: form('-46,34! -62,28 -60,6 -42,6! -46,-18 -20,-26 -12,-14! -8,-46 32,-46 31,-16! 50,-24 64,-2 50,8! 66,14 62,34 46,35! 20,31 -16,32', { w: [2.6, 6.4], rough: 0.8 }), grit: blot('70,-26 77,-30 80,-22 74,-19', { rough: 1 }), o: brush('6,-26,3 -13,-20,8 -17,-4,7 -5,8,9 14,6,8 24,-8,8 17,-24,7 4,-27,3', { rough: 0.8 }),
      glue: form('-46,-8 -38,-30 -20,-32 -8,-48 10,-44 18,-32 38,-34 46,-14 40,2 48,16 38,34 22,34 14,46 12,62 5,62 3,46 -12,44 -28,40 -30,28 -46,18 -40,4', { w: [2, 5], rough: 0.8 }), glueLit: brush('-36,-10,1 -31,-23,5 -17,-28,5 -8,-39,1', {}),
      tag: form('-40,34! -25,-40! 25,-42! 40,33!', { w: [2, 4], rough: 0.5 }), wide: form('-60,33! -48,-34! 50,-36! 62,31!', { w: [2, 4], rough: 0.5 }),
      box: brush('-7,-8,1.2 7,-9,2.2 8,6,1.8 -6,8,2 -8,-8,1', { rough: 0.3, step: 2 }), tick: brush('-8,-2,2 -2,7,4.6 13,-14,1', { rough: 0.4, step: 2 }),
    };
  }
  const put = (g, x, y, size, a, fn) => { g.save(); g.translate(x, y); if (a) g.rotate(a); const k = size / 100; g.scale(k, k); fn(k); g.restore(); };

  // ---------------------------------------------------------------- the edge of the page: it never moves, so it is cut once
  /* a mirror: a strip of it taped along all four sides, with two hard glints here and there. The perforation: short fat stitches on the rim of the grid */
  function border() {
    const q = S().geo, w = q.cell * S().cols, h = q.cell * S().rows, x = q.x0, y = q.y0, e = { id: w + '.' + h, mirror: new Path2D(), rim: new Path2D(), lit: new Path2D(), dots: new Path2D(), sides: [[x, y, w, 0, 12.5], [x + w, y, h, PI / 2, 7.6], [x + w, y + h, w, PI, 11.5], [x, y + h, h, -PI / 2, 12.5]] };
    e.sides.forEach(([X, Y, L, an, D], s) => {
      const c = cos(an), n = sin(an), P = (u, v) => [X + c * u - n * v, Y + n * u + c * v], poly = (p, l) => { l.forEach(([u, v], i) => p[i ? 'lineTo' : 'moveTo'](...P(u, v))); p.closePath(); }, a = 6 + s, b = L - 7 + s;      // v < 0: outwards
      poly(e.rim, [[a - 3, 1], [a + 1.5, -D - 1.6], [b + 3.6, -D - 2.4], [b + 0.4, 2.6], [L * 0.4, 1.4]]); poly(e.mirror, [[a, -1.2], [a + 3, -D + 0.6], [b, -D + 0.2], [b - 2, -0.6]]);
      for (let u = a + 26 + s * 13, i = 0; u < b - 30; u += 96 + 22 * ((i * 5 + s) % 3), i++) { poly(e.lit, [[u, -0.9], [u + D * 0.8, -D + 0.4], [u + D * 0.8 + 11, -D + 0.4], [u + 11, -0.9]]); poly(e.lit, [[u + 15, -0.9], [u + D * 0.8 + 15, -D + 0.4], [u + D * 0.8 + 18.5, -D + 0.4], [u + 18.5, -0.9]]); }
      const m = max(5, Math.round(L / 23)); for (let i = 0; i < m; i++) { const u = (i + 0.5) / m * L, l = L / m * 0.29, f = 2.1 + 0.5 * noise1(i * 1.7, s + 3), o = noise1(i, s) * 0.6; poly(e.dots, [[u - l, o], [u - l * 0.7, o - f], [u + l * 0.8, o - f * 1.05], [u + l, o + 0.4], [u + l * 0.7, o + f], [u - l * 0.8, o + f * 0.9]]); }
    }); return e;
  }
  /* what stands next to it stands in it too, flat */
  function twins(g, e) {
    const a = S(), z = a.geo.cell, w = z * 0.26;
    for (const who of ['X', 'O']) {
      g.fillStyle = who === 'X' ? BLUE : RED; g.beginPath();
      e.sides.forEach(([X, Y, , an, D], s) => { const n = s % 2 ? a.rows : a.cols, c = cos(an), k = sin(an), d = D - 3, P = (u, v, f) => g[f ? 'moveTo' : 'lineTo'](X + c * u + k * v, Y + k * u - c * v);
        for (let i = 0; i < n; i++) { const o = s < 2 ? i : n - 1 - i, m = a.on.get(((s === 0 ? 0 : s === 2 ? a.rows - 1 : o) + 1) * 20 + (s === 1 ? a.cols - 1 : s === 3 ? 0 : o) + 1), u = (i + 0.5) * z; if (!m || m.who !== who) continue;
          if (who === 'X') for (const q of [1, -1]) { P(u - w * q - 6, 1.6, 1); P(u - w * q + 7, 1.6); P(u + w * q + 6, d); P(u + w * q - 7, d); g.closePath(); } else for (const [r, h] of [[w, d * 0.5], [w - 8, d * 0.5 - 2.6]]) for (let j = 0; j <= 12; j++) { const t = j / 12 * TAU; P(u + cos(t) * r, d * 0.5 + 1 + sin(t) * h, !j); } } });
      g.fill(who === 'X' ? 'nonzero' : 'evenodd');
    }
  }

  // ---------------------------------------------------------------- on the paper
  /* the outer corner of a corner. At the bottom right the sheet curls up, so there it hangs a little higher */
  const rim = (p, k = 0.4) => { const q = at(p), z = q.size, a = S(); if (p.r === a.rows - 1 && p.c === a.cols - 1) return { x: q.x + z * k, y: q.y - z * 0.04, z }; return { x: q.x + (p.c === 0 ? -1 : p.c === a.cols - 1 ? 1 : 0) * z * k, y: q.y + (p.r === 0 ? -1 : p.r === a.rows - 1 ? 1 : 0) * z * k, z }; };
  /* could the pen stop there? Then it is worth looking at */
  const aimed = (p) => lines().some((q) => q.cells.length > 1 && (q.dir === 'h' ? q.cells[0].r === p.r : q.dir === 'v' ? q.cells[0].c === p.c : q.dir === 'd' ? q.cells[0].r - q.cells[0].c === p.r - p.c : q.dir === 'a' ? q.cells[0].r + q.cells[0].c === p.r + p.c : false));
  function target(g, q, t) {
    const u = clamp((t - q.t0) / 0.42), a = q.from && u < 1 ? rim(q.from) : null, b = rim(q); if (q.off && t > q.off + 0.25) return; let x = b.x, y = b.y; const size = clamp(b.z * 0.4, 32, 46) * (q.off ? 1 - inCubic((t - q.off) / 0.25) : 1), hit = (t - q.hit) / 0.34, live = u >= 1 && hit >= 1 && aimed(q) && stir();
    if (a) { const e = u * u * (3 - 2 * u); x = lerp(a.x, b.x, e); y = lerp(a.y, b.y, e); } const k = (a ? 1 + 0.5 * sin(PI * u) : u < 1 ? outBack(u) : 1) * (hit < 1 ? 1 - 0.3 * sin(PI * hit * 2.5) * (1 - hit) : 1) * (live ? 1 + 0.07 * max(0, sin(t * 7)) : 1); if (k < 0.02 || size < 1) return;
    put(g, x, y, size * k, a ? u * 6.28 : 0, () => {
      art.disc.draw(g, LIGHT, INK); art.ring.fill(g, hot()); art.gap.fill(g, LIGHT); art.eye.fill(g, hot()); art.dark.fill(g, INK);
      if (!a) { g.rotate(Math.atan2(y, x) * 0.35 + (x < 0 ? PI * 0.8 : -PI * 0.2) + (hit < 1 ? 0.3 * sin(hit * 40) * (1 - hit) : live ? 0.06 * sin(t * 7) : 0)); g.scale(0.98, 0.98); art.pencil.draw(g, gold(), INK); art.wood.fill(g, INK); art.rubE.draw(g, LIGHT, INK); }
    });
  }
  function coin(g, q, t, both) {
    const c = at(q), s = clamp(c.size * 0.38, 26, 40), u = clamp((t - q.t0) / 0.5); if (u <= 0) return; let x = c.x - c.size * 0.3, y = c.y + c.size * 0.31, turn = 1, k = 1;
    if (q.off) { const v = clamp((t - q.off) / 0.38); if (v >= 1) return; y -= 90 * outCubic(v) - 30 * v * v; turn = cos(v * 15); k = 1.25 * (1 - inCubic(clamp((v - 0.6) / 0.4))); }
    else if (u < 1) { const w = 1 - u; y -= abs(cos(u * PI * 2.5)) * w * w * c.size * 0.7; x -= w * w * c.size * 0.5; turn = u < 0.7 ? cos(w * 14) : 1; } else if (both) { turn = 1 - both * (1 - cos(t * 14)); y -= c.size * 0.03; }
    if (abs(turn) < 0.12) turn = 0.12; put(g, x, y, s * k, -0.14, () => { g.scale(turn, 1); art.disc.draw(g, gold(), INK); art.dark.fill(g, INK); art.cent.fill(g, INK); art.glint.fill(g, LIGHT); });
  }
  /* an O, clapped out of the paper. It hangs around until the next blow takes it along */
  function cloud(g, q, t, i) {
    const c = at(q), u = clamp((t - q.t0) / 0.3), v = q.off ? clamp((t - q.off) / 0.3) : 0; if (u <= 0 || v >= 1) return; const old = M.chalk.length - i > 4 ? 0.74 : 1, s = clamp(c.size * 0.36, 28, 42) * old * (u < 1 ? 2.2 - 1.2 * outCubic(u) : 1) * (1 + 0.6 * v) * (1 - inCubic(v)), w = Stage.calm ? 0 : sin(t * 0.9 + i * 2);
    put(g, lerp(c.x - c.size * 0.33 + w * 1.2, q.tx || c.x, v * v), lerp(c.y - c.size * 0.33, q.ty === undefined ? c.y : q.ty, v * v), s, (i % 3 - 1) * 0.16 + (Stage.calm ? 0 : v * 3), () => { art.puff.draw(g, LIGHT, INK); art.o.fill(g, '#ef7a6c'); art.grit.fill(g, INK); });
  }
  function under(g, t) {
    now = t; loud = 0; if (!M || !S()) return; art = art || cut();
    if (has('mirrorTape') || has('pangaea')) { const q = S().geo, id = q.cell * S().cols + '.' + q.cell * S().rows, e = M.edge && M.edge.id === id ? M.edge : (M.edge = border());
      if (has('mirrorTape')) { g.fillStyle = INK; g.fill(e.rim); g.fillStyle = FOIL; g.fill(e.mirror); twins(g, e); g.fillStyle = LIGHT; g.fill(e.lit); }
      if (has('pangaea')) { g.strokeStyle = LIGHT; g.lineWidth = 3.4; g.stroke(e.dots); g.fillStyle = S().pal.world ? S().pal.hot : INK; g.fill(e.dots); }
    }
    M.targets = M.targets.filter((q) => !q.off || t < q.off + 0.25); M.targets.forEach((q) => target(g, q, t));
    if (M.chalk.length) { M.chalk = M.chalk.filter((q) => !q.off || t < q.off + 0.3); M.chalk.forEach((q, i) => cloud(g, q, t, i)); }
    M.chores.forEach((q, i) => chore(g, q, i, t));
  }

  // ---------------------------------------------------------------- on the string
  function string(g, t) {
    if (!M || !S() || !art) return; const L = lines();
    if (M.coins.length) { M.coins = M.coins.filter((q) => !q.off || t < q.off + 0.4); const on = (q) => L.some((l) => l.cells.some((c) => c.r === q.r && c.c === q.c)), both = M.coins.length > 1 && M.coins.every((q) => !q.off && on(q)) ? along() : 0; M.coins.forEach((q) => coin(g, q, t, both)); }
    if (has('gluestick') && L.length > 1) glue(g, L, t);
  }
  /* where two of them meet: it has been pressed out on all sides, and one drop of it is on its way down */
  function glue(g, L, t) {
    const n = new Map(); L.forEach((q) => q.cells.forEach((c) => { const k = key(c), e = n.get(k) || { c, n: 0, t0: -9 }; e.n++; e.t0 = max(e.t0, q.t0); n.set(k, e); })); let left = 4;      // where most of them meet
    for (const e of [...n.values()].filter((q) => q.n > 1).sort((a, b) => b.n - a.n)) { if (left-- <= 0) break; const c = at(e.c), u = clamp((t - e.t0 - 0.1) / 0.24); if (u <= 0) continue; put(g, c.x, c.y, c.size * 0.94 * outBack(u), (key(e.c) % 5 - 2) * 0.12, () => { art.glue.draw(g, LIGHT, INK); art.glueLit.fill(g, FOIL); }); }
  }
  /* where something can sit on the string without covering anything: half way between two neighbours, and past the last one where it leaves the page. In order */
  function seats(q) {
    const z = S().geo.cell, out = []; q.bone.forEach((b) => { const dx = (b[1].x - b[0].x) / b.len, dy = (b[1].y - b[0].y) / b.len, h = z * (abs(dx) > 0.2 && abs(dy) > 0.2 ? 0.707 : 0.5), A = b.at, P = (v) => out.push({ x: b[0].x + dx * v, y: b[0].y + dy * v }); if (!A.length) return; if (b.o0) P(A[0].s * b.len - h); for (let i = 0; i < A.length - 1; i++) { const u = A[i].s * b.len, v = A[i + 1].s * b.len; P(v - u > h * 2.2 ? u + h * 1.25 : (u + v) / 2); } if (b.o1) P(A[A.length - 1].s * b.len + h); }); return out;
  }

  // ---------------------------------------------------------------- above the marks
  /* Foil. The line lies in a sleeve that was sealed hot: a hard edge, both ends crimped, the light in two bars. It is empty in the middle, so everything in it is seen */
  function sleeve(g, q, t) {
    const z = S().geo.cell, u = clamp((t - q.t0 - 0.08) / 0.22), E = [], n = q.bone.length, d = (b) => [(b[1].x - b[0].x) / b.len, (b[1].y - b[0].y) / b.len], out = z * 0.5; if (u <= 0) return; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
    if (q.dir === 'blob') { const is = (r, c) => q.cells.some((p) => p.r === r && p.c === c), w = z * 0.46; q.cells.forEach((p) => { const o = at(p); for (const [r, c] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) if (!is(p.r + r, p.c + c)) { const l = is(p.r + c, p.c + r) ? z * 0.5 : w, k = is(p.r - c, p.c - r) ? z * 0.5 : w; g.moveTo(o.x + c * w - r * k, o.y + r * w - c * k); g.lineTo(o.x + c * w + r * l, o.y + r * w + c * l); } }); }      // a heap: once around all of it
    else q.bone.forEach((b, i) => {
      const [dx, dy] = d(b), W = z * (abs(dx) > 0.2 && abs(dy) > 0.2 ? 0.42 : 0.455), P = (a, v) => [b[0].x + dx * a - dy * v, b[0].y + dy * a + dx * v], bend = (m) => { const [x, y] = d(m); return x * dy - y * dx; }, k0 = b.j0 ? -Math.sign(bend(q.bone[(i + n - 1) % n])) : 0, k1 = b.j1 ? Math.sign(bend(q.bone[(i + 1) % n])) : 0;      // which way it turns at either end: the inner edge is shorter there
      const L = b.len * u, a = (v) => (b.j0 ? -k0 * Math.sign(v) * W : b.o0 ? 0 : -out), e = (v) => (b.j1 ? -k1 * Math.sign(v) * W * -1 : b.o1 ? 0 : out) + L; E.push([b, P, W, L]);
      for (const v of [-W, W]) { g.moveTo(...P(a(v), v)); g.lineTo(...P(e(v), v)); } for (const [on, x, f] of [[!b.j0 && !b.o0, -out, 1], [!b.j1 && !b.o1, L + out, -1]]) if (on) for (let j = 0; j <= 6; j++) g[j ? 'lineTo' : 'moveTo'](...P(x + (j % 2 ? f * z * 0.055 : 0), lerp(-W, W, j / 6)));
    });
    g.strokeStyle = INK; g.lineWidth = 6.6; g.stroke(); g.translate(1.7, 2.3); g.stroke(); g.translate(-1.7, -2.3); g.strokeStyle = LIGHT; g.lineWidth = 3.4; g.stroke();      // it lies on the page: heavier below
    /* the light in it, between every two X's: a broad bar and a thin one, from the edge inwards */
    for (const pass of [0, 1]) { g.fillStyle = pass ? LIGHT : INK; g.beginPath(); for (const [b, P, W, L] of E) for (let i = 0; i < b.at.length - 1; i++) { const m = lerp(b.at[i].s, b.at[i + 1].s, 0.5) * b.len; if (m > L) continue; for (const [o, f, l] of [[-0.03, 0.06, 0.4], [0.1, 0.022, 0.3]]) { const r = f * z + (pass ? 0 : 1.6), x = m + o * z, y = -W + 2, h = W * l + (pass ? 0 : 1.4); g.moveTo(...P(x + r + h * 0.5, y)); g.lineTo(...P(x + r, y + h)); g.lineTo(...P(x - r, y + h)); g.lineTo(...P(x - r + h * 0.5, y)); g.closePath(); } } g.fill(); }
  }
  const foiled = (q) => { const G = M.own.laminator; if (G === undefined || q.gone || q.cut) return false; if (G > 1) return true; const F = M.foil || M.first; return !!F && q.cells.filter((c) => { const m = S().on.get((c.r + 1) * 20 + c.c + 1); return m && F.has(m.id); }).length > 2; };
  /* Metronome: a weight on the string that swings with the beat. 3, 2, 1, and then it says so */
  function count(g, L, t) {
    const I = BT.Loaded.info, w = I && I.waited || 0, last = M.own.metronome > 2, n = 3 - w; if (n < 0 && !last) return; let q = null; L.forEach((l) => { if (l.cells.length > 2 && (!q || l.cells.length > q.cells.length)) q = l; }); if (!q) return;
    const N = BT.Loaded.number, all = seats(q), free = all.slice(all.length > 1 && has('stickerStar') && slant(q) ? 1 : 0); let p = null, w0 = 1e9; free.forEach((a) => { const d = N ? hypot(a.x - N.x, a.y - N.y) : 0, v = d < 50 ? 500 - d : d; if (v < w0) { w0 = v; p = a; } }); if (!p) return; p = aside(p, q);      // next to the number, and not under it
    const go = n <= 0, z = S().geo.cell, s = clamp(z * 0.4, 30, 42), live = along(); if (M.beat === undefined || M.beat !== w) { M.beat = w; M.beatT = t; } const u = clamp((t - M.beatT) / 0.22);
    put(g, p.x, p.y, s * (go ? 1.12 + 0.12 * live : 1) * outBack(u), -0.08 + 0.3 * live * sin(t * (go ? 21 : 13)), () => { (go ? art.wide : art.tag).draw(g, go ? hot() : INK, go ? INK : LIGHT); g.font = `${go ? 54 : 72}px Display`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = go ? LIGHT : gold(); g.fillText(go ? 'HIT' : String(n), 0, go ? 17 : 23); });
  }
  /* Sticker Star: every loaded diagonal has one waiting on it */
  function star(g, x, y, t, i, off) {
    const z = clamp(S().geo.cell * 0.36, 25, 38), live = off ? 0 : along(), v = off ? clamp((t - off) / 0.36) : 0; if (v >= 1) return; put(g, x, y - 46 * outCubic(v), z * (1 + 0.12 * live + v) * (1 - inCubic(v)), -0.15 + 0.24 * live * sin(t * 15 + i * 2) + v * 7, () => { art.star.draw(g, gold(), INK); art.starLit.fill(g, LIGHT); });
  }
  const slant = (q) => q.dir === 'd' || q.dir === 'a' || q.dir === 'z';
  /* the chore stands at the foot of the page, where his hands never lie, and is crossed out in your ink */
  function chore(g, q, i, t) {
    const G = S().geo, u = clamp((t - q.t0) / 0.5), v = q.done ? clamp((t - q.done) / 0.3) : 0, size = max(16.5, 16.2 / (Stage.view.p || 1)), str = (BT.Rules.CHORES || BT.Rules.CHORES)[q.id] || q.text || ''; if (u <= 0) return; if (!i) M.row = 0; g.save(); g.font = `${size}px Hand`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const w = g.measureText(str).width, x = M.row, left = 318 - x, k = min(1, left / (w + 34)); M.row += (w + 34) * k; g.translate(G.x0 + 12 + x, G.H / 2 - 9); g.rotate(0.008); g.scale(k, k);
    if (has('mirrorTape')) { g.fillStyle = INK; g.fillRect(-13.5, -11.5, (w + 36) * u, 22); g.fillStyle = LIGHT; g.fillRect(-12, -10, (w + 33) * u, 18.5); }      // a note, stuck on the glass
    art.box.fill(g, PENCIL); g.save(); g.beginPath(); g.rect(-12, -20, (w + 34) * u, 40); g.clip(); g.fillStyle = v ? '#8b8175' : PENCIL; g.fillText(str, 14, 5); g.restore();
    if (v) { g.fillStyle = BLUE; g.beginPath(); g.moveTo(12, 0.5); g.lineTo(12 + (w + 6) * v, -1.6); g.lineTo(12 + (w + 4) * v, 0.6); g.lineTo(13, 3); g.fill(); g.scale(outBack(v), outBack(v)); art.tick.fill(g, BLUE); } g.restore();
  }
  function over(g, t) {
    if (!M || !S() || !art) return; const L = lines();
    if (L.length) { if (has('laminator')) L.forEach((q) => { if (foiled(q)) sleeve(g, q, t); });
      if (has('stickerStar')) { M.stars.length = 0; let n = 0; L.forEach((q) => { if (!slant(q) || n > 2) return; const at = seats(q)[0], p = at && aside(at, q); if (p) { star(g, p.x, p.y, t, n++, 0); M.stars.push(p); } }); }
      if (has('metronome') && !(BT.Strike && BT.Strike.carries)) count(g, L, t); }
    if (M.gone) { M.gone.l.forEach((p, i) => star(g, p.x, p.y, t, i, M.gone.t0 + i * 0.05)); if (t > M.gone.t0 + 0.6) M.gone = null; }
  }

  // ---------------------------------------------------------------- what the rules say
  const list = (v) => (!v ? NONE : Array.isArray(v) ? v : [v]);
  const cellOf = (v) => (typeof v === 'number' ? { r: Math.floor(v / S().cols), c: v % S().cols } : v && v.r !== undefined ? { r: v.r, c: v.c } : null);
  function look(run) {
    if (!S()) return; if (!M) M = fresh(); const R = BT.Rules, D = run && run.duel, t = B().now, own = {}; if (!D || !D.mem) return;
    (run.trinkets || NONE).concat(D.ghosts || NONE).forEach((id) => { if (typeof id === 'string') try { own[id] = R.grade(run, id) || 0; } catch (e) { own[id] = 0; } }); M.own = own; const m = D.mem, still = !M.sure, t0 = still ? -9 : t; M.sure = true;
    /* the target: it goes from one corner to the next */
    hang(own.bullseye === undefined ? NONE : list(m.target), t0, t);
    toss(own.looseChange === undefined ? NONE : list(m.coins), t0);
    tell(list(m.chores).map((q) => (typeof q === 'string' ? { id: q } : q)), t0);
    M.foil = own.laminator === undefined || !m.foil ? null : new Set(m.foil); if (own.chalkDust === undefined || !m.chalk) blow(t);
  }
  function hang(l, t0, t) {
    const T = l.map(cellOf).filter(Boolean), free = M.targets.filter((q) => !q.off && !T.some((p) => key(p) === key(q)));
    T.forEach((p) => { if (M.targets.some((q) => !q.off && key(q) === key(p))) return; const q = free.shift(); if (q) { q.from = { r: q.r, c: q.c }; q.r = p.r; q.c = p.c; q.hit = t; q.t0 = t + 0.24; } else M.targets.push({ r: p.r, c: p.c, from: null, t0, hit: -9, off: 0 }); }); free.forEach((q) => { q.off = t; });      // hit: it takes the blow, and then it goes on
  }
  function toss(l, t0) { const L = l.map(cellOf).filter(Boolean); M.coins.forEach((q) => { if (!q.off && !L.some((p) => key(p) === key(q))) q.off = B().now; }); L.forEach((p, i) => { if (!M.coins.some((q) => !q.off && key(q) === key(p))) M.coins.push({ r: p.r, c: p.c, t0: t0 + i * 0.12, off: 0 }); }); }
  function tell(l, t0) { if (l.length !== M.chores.length || l.some((q, i) => q.id !== M.chores[i].id)) M.chores = l.map((q, i) => ({ id: q.id, text: q.text, t0: t0 + i * 0.2, done: q.done ? -9 : 0 })); l.forEach((q, i) => { if (q.done && !M.chores[i].done) M.chores[i].done = B().now; }); }
  function blow(t, to) { M.chalk.forEach((q, i) => { if (!q.off) { q.off = t + i * 0.03; if (to) { q.tx = to.x; q.ty = to.y; } } }); }
  const PLAY = {
    trinket(e, t) { if (e.id === 'bullseye' && Array.isArray(e.target)) hang(e.target, t, t); if (e.coins) toss(e.coins, t); if (e.chores) tell(e.chores.map((id) => ({ id })), t); if (e.chore) M.chores.forEach((q) => { if (q.id === e.chore && !q.done) q.done = t; }); },
    destroy(e, t) { if (!has('chalkDust')) return; let n = 0; e.cells.forEach((c) => { const m = S().marks.get(c.id) || S().on.get((c.r + 1) * 20 + c.c + 1); if ((c.who || (m && m.who)) !== 'O' || c.r < 0 || c.c < 0) return; M.chalk = M.chalk.filter((q) => q.r !== c.r || q.c !== c.c).slice(-6); M.chalk.push({ r: c.r, c: c.c, t0: t + 0.12 + 0.05 * n++, off: 0 }); }); },
    loaded(e) { if (!M.first && has('laminator') && e.n && !e.was) M.first = new Set([].concat(...e.lines.map((l) => l.cells.map((c) => { const m = S().on.get((c.r + 1) * 20 + c.c + 1); return m ? m.id : -1; })))); },
    score(e, t) { if ((e.step || 1) > 1) return; if (M.stars.length) { M.gone = { l: M.stars.splice(0), t0: t }; } if (!(M.own.chalkDust > 2)) blow(t, BT.Loaded && BT.Loaded.number); },
  };
  function play(e) { if (!M || !S() || !PLAY[e.t]) return; try { PLAY[e.t](e, B().now); } catch (err) { console.error('BT.Marks: ' + e.t, err); } }

  /* long before the rules say so. Then it only has to go on to the next corner */
  function hit(c) { if (!M || !S()) return; const q = M.targets.find((n) => !n.off && key(n) === key(c)); if (!q) return; q.hit = B().now; const p = rim(q); if (BT.Fx) { BT.Fx.burst(p.x, p.y, { n: 8, color: hot(), speed: 300, size: 6 }); BT.Fx.burst(p.x, p.y, { n: 4, color: INK, speed: 240, size: 5 }); } if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx('taut', { vol: 0.8, pitch: 9 }); }

  BT.Marks = { under, string, over, look, play, hit, clear() { M = null; }, get all() { return M; } };
})(window.BT = window.BT || {});

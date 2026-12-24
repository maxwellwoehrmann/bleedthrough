/* BLEEDTHROUGH: BT.Loaded, the lines that are finished and have not gone off yet.

   A loaded line is a wet string with the X's threaded on it. How badly it wants to go is one number, heat, 0..1: every turn it waits, every line
   that joins it and how much of them it would take all push it up. Everything reads heat, nothing is scripted, and it shows in a still picture:
   girth, the light in the ink, how long the strain marks are at both ends, how big the number is.
   Somebody has to read this and make up his mind, so it lives in bars, shorter ones the hotter it is, and in every bar one thing happens after the other: it throbs once, string, X's and number as one body,
   hums until it is still, and then either a drop falls off it or one of the erasers does something (Loaded.bar). Between that nothing moves.

   Drawn by BT.Board in page units: under(g, t) below the marks, over(g, t) above them.

   Loaded.set(lines, info, still)   lines as in R.loaded(run).lines; info: {total, sum, ends, lethal, waited, hp}, as R.loaded and R.stroke give it: what striking now comes to. The number people see is all of it, total, and under it what it ends. still: no entrance
   Loaded.under(g, t) Loaded.over(g, t)     Loaded.sum(g, t)   the number, for whoever has just drawn over it: while the pen is on the paper it is BT.Strike that calls it
   Loaded.light(ways)               the pen stands in a corner and could go on along these (R.stroke): light runs down them, away from it. null: no more
   Loaded.sway(r, c, t)             {x, y, k} what the string does to the mark on that square, or null
   Loaded.at(x, y, reach)           the line under that point of the page: {ln, s: 0..1 along it, d: page units from it} or null
   Loaded.heat                      0..1, for the face, the music and the button
   Loaded.bar                       {n, s, them}: the n-th bar, and since s seconds something else than the line may move in it. them: this time it is the erasers' turn
   Loaded.stir                      0..1, how much it throbs just now: whatever hangs on it moves with that (BT.Marks)
   Loaded.number                    {x, y, v} where the number stands. Always in the upper part of a square: the erasers have the lower one, whether they are there yet or not
   Loaded.touch = {x, y} | null     a finger near it: it swells towards the finger
   Loaded.cut(ln, a, b)             the brush has been from a to b (0..1) of that line      Loaded.fire(ln)   gone
   Loaded.bones(ln) .along(ln)      the way of a string as straight pieces, in page units. How far along it each of its X's sits, 0..1
   Loaded.wince(ln)                 somebody tapped it: it jumps        Loaded.tempt = {r, c, v, t0} | null   the square that would make v of it, in pencil */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, { TAU, INK, clamp, lerp, noise1, outBack, outCubic, inCubic, rnd } = Ink;
  const BLUE = '#1729b4', BLUE_D = '#0b1470', LIGHT = '#fffaf0', SHEET = '#f7f1e3', WIRE = ['#5b78ff', '#b4c2ff', '#ffc914'];
  const B = () => BT.Board, lubdub = (x) => { x -= Math.floor(x); const a = (x - 0.1) / 0.055, b = (x - 0.27) / 0.075; return Math.exp(-a * a) + 0.62 * Math.exp(-b * b); };
  let list = [], info = null, heat = 0, want = 0, last = 0, num = null, drops = [], dots = [], R = rnd(91), spot = null;

  const idOf = (ln) => ln.cells.map((c) => c.r * 20 + c.c).sort((a, b) => a - b).join();
  /* does the new line contain all of the old one? Then it is the same string, only longer */
  const grew = (a, b) => a.cells.every((c) => b.cells.some((q) => q.r === c.r && q.c === c.c));
  const STEP = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] }, same = (a, b) => a.r === b.r && a.c === b.c;
  /* The way of the string, as straight pieces between pegs. A piece is [a, b] in page units, and knows
       at     [{i, s}] the X's on it: which of the line, how far along          gaps  [s] squares it only runs across: it is thin there
       j0 j1  it goes on round a peg at that end (it cannot swing there)        o0 o1 it leaves over the edge of the page there       u0 u1  its share of the whole, 0..1
     A row has one. A diagonal that bounces has one for every side, four in a square are a loop, a line across the edge goes out on one side and comes in on the other */
  function bones(ln) {
    const S = B().state, L = ln.cells, px = (p) => B().cell(p.r, p.c), inn = (p) => p.r >= 0 && p.c >= 0 && p.r < S.rows && p.c < S.cols, legs = [], d = STEP[ln.dir];
    let loop = false;
    if (d) {
      const sense = L.slice(1).map((c, i) => { const y = c.r - L[i].r, x = c.c - L[i].c; return y * d[1] === x * d[0] || !inn(c) || !inn(L[i]) ? Math.sign(y * d[0] + x * d[1]) : 0; }), plain = sense.every((v) => v === sense[0] && v);
      let leg = [L[0]]; legs.push(leg); for (let i = 1; i < L.length; i++) { if (plain || sense[i - 1] > 0) { leg.push(L[i]); continue; } leg.out = true; leg = [L[i]]; leg.inn = true; legs.push(leg); }
      const off = (c, k) => { let p = c; for (let n = 0; n < 12; n++) { const q = { r: p.r + d[0] * k, c: p.c + d[1] * k }; if (!inn(q)) break; p = q; } const a = px(p), x = d[1] * k, y = d[0] * k, z = Math.min(x ? 200 - a.x * x : 1e9, y ? S.geo.H / 2 - a.y * y : 1e9) + S.geo.cell * 0.24; return { x: a.x + x * z, y: a.y + y * z }; };      // over the edge of the paper
      const B0 = legs.map((g) => { const a = px(g[0]), b = px(g[g.length - 1]); return bone(g.inn ? off(g[0], -1) : a, g.out ? off(g[g.length - 1], 1) : b, g, ln, { o0: !!g.inn, o1: !!g.out }); }); B0.edge = legs.length > 1; return share(B0);
    }
    let road = null; const c0 = Math.min(...L.map((c) => c.c)), r0 = Math.min(...L.map((c) => c.r));
    if (ln.dir === 'z') {
      const all = L.slice(); loop = L.length > 3 && (ln.full !== undefined ? ln.full : walk(L[L.length - 1], L[0], L, null).length === 1); if (loop) all.push(L[0]);
      road = [L[0]]; for (let i = 1; i < all.length; i++) walk(all[i - 1], all[i], L, road[road.length - 2]).forEach((c) => road.push(c));
    } else if (L.length === 4 && L.every((c) => c.c - c0 < 2 && c.r - r0 < 2)) { const q = (r, c) => L.find((p) => p.r === r0 + r && p.c === c0 + c); road = [q(0, 0), q(0, 1), q(1, 1), q(1, 0), q(0, 0)]; loop = true; if (road.some((c) => !c)) road = null; }
    if (road) {
      const out = []; let from = 0; for (let i = 1; i < road.length; i++) { const a = road[i - 1], b = road[i], c = road[i + 1]; if (c && c.r - b.r === b.r - a.r && c.c - b.c === b.c - a.c) continue; const g = road.slice(from, i + 1); out.push(bone(px(g[0]), px(b), g, ln, { j0: from > 0 || loop, j1: i < road.length - 1 || loop })); from = i; }
      out.loop = loop; out.mid = { x: L.reduce((n, c) => n + px(c).x, 0) / L.length, y: L.reduce((n, c) => n + px(c).y, 0) / L.length }; return share(out);
    }
    const out = []; for (let i = 1; i < L.length; i++) { let n = 0, m = 1e9; for (let j = 0; j < i; j++) { const h = Math.hypot(L[i].r - L[j].r, L[i].c - L[j].c); if (h < m) { m = h; n = j; } } out.push(bone(px(L[n]), px(L[i]), [L[n], L[i]], ln, { j0: 1, j1: 1, still: 1 })); } out.heap = true; return share(out);      // a heap: every one of them hangs on the nearest
  }
  /* squares: what it runs over, X's or not (for a straight piece only the X's: what is between them is found here) */
  function bone(a, b, squares, ln, o) {
    const e = Object.assign([a, b], { j0: 0, j1: 0, o0: 0, o1: 0, still: 0 }, o), dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1, s = (c) => { const p = B().cell(c.r, c.c); return ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2; }; e.len = Math.sqrt(L2); e.at = []; e.gaps = []; const seen = [];
    squares.forEach((c, k) => { if (k) { const p = squares[k - 1], n = Math.max(Math.abs(c.r - p.r), Math.abs(c.c - p.c)); if (Math.min(c.r, c.c, p.r, p.c) >= 0) for (let i = 1; i < n; i++) seen.push({ r: p.r + (c.r - p.r) * i / n, c: p.c + (c.c - p.c) * i / n }); } seen.push(c); });
    seen.forEach((c) => { const i = ln.cells.findIndex((q) => same(q, c)); if (i >= 0) e.at.push({ i, s: s(c) }); else e.gaps.push(s(c)); }); return e;
  }
  const share = (l) => { const n = l.reduce((v, b) => v + b.len, 0) || 1; let u = 0; l.forEach((b) => { b.u0 = u; u += b.len / n; b.u1 = u; }); return l; };
  /* from one square to another the way a ball would go: the squares after a, up to and with b */
  function walk(a, b, L, before) {
    const S = B().state; let best = null, w = 1e9;
    for (const [y, x] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      let r = a.r, c = a.c, dr = y, dc = x; const out = []; for (let n = 0; n < 12; n++) { if (r + dr < 0 || r + dr >= S.rows) dr = -dr; if (c + dc < 0 || c + dc >= S.cols) dc = -dc; r += dr; c += dc; if (r < 0 || c < 0 || r >= S.rows || c >= S.cols) break; out.push({ r, c }); if (r === b.r && c === b.c) { const v = out.length * 10 + out.slice(0, -1).filter((q) => L.some((p) => same(p, q))).length * 4 + (before && out[0].r === before.r && out[0].c === before.c ? 5 : 0); if (v < w) { w = v; best = out; } break; } }
    } return best || [b];
  }
  function set(lines, o, still) {
    const t = B().now, old = list; info = o || null;
    list = (lines || []).map((ln) => {
      const id = idOf(ln), was = old.find((q) => q.id === id) || old.find((q) => !q.gone && grew(q, ln)); if (was && was.id === id) { if (was.dir !== ln.dir || was.over !== ln.over) Object.assign(was, { dir: ln.dir, full: ln.full, over: ln.over, bone: bones(ln), track: BT.Strike ? BT.Strike.track(ln) : id }); was.gone = 0; return was; }
      return { id, cells: ln.cells, dir: ln.dir, full: ln.full, over: ln.over, track: BT.Strike ? BT.Strike.track(ln) : id, bone: bones(ln), z: B().state.geo.cell, t0: still ? -9 : t, was: was ? was.cells.length : 0, seed: (ln.cells[0].r * 7 + ln.cells[0].c * 3 + ln.cells.length) % 89, wince: -9, cut: null, gone: 0, lit: null };
    }).concat(old.filter((q) => q.gone && t - q.gone < 0.4));
    if (list.some((q) => q.t0 === t)) into = -1.3; if (!info || !lines || !lines.length) { want = 0; num = num && !num.off ? Object.assign(num, { off: t }) : num; return; }
    const share = info.hp ? clamp((info.total || info.sum || 0) / info.hp) : 0.3; want = clamp(0.16 + 0.13 * (info.waited || 0) + 0.15 * (lines.length - 1) + 0.42 * Math.sqrt(share) + (info.lethal ? 0.16 : 0)); if (still) heat = want;
    const v = info.total || info.sum || 0; if (!num || num.off || num.v !== v) num = { v, from: num && !num.off ? num.v : 0, t0: still ? -9 : t + (num && !num.off ? 0 : 0.06), off: 0 };
  }
  const live = () => list.filter((q) => !q.gone);
  /* bar: which one. into: how many seconds of it are gone. hum: a clock that only runs while it throbs, and all the restless ink of the string goes by that one. With a finger on the page, a thumb on HOLD or
     the page in their hands there are no bars, and it takes a breath before it begins again: that is when the erasers come */
  let bar = 0, into = -1, hum = 0, wept = -1; const LATER = 0.75;
  function pass(dt) {
    const K = BT.Strike, H = BT.Hud, long = lerp(3.8, 2.2, heat); if (Stage.calm || Loaded.touch || B().state.preview || (K && (K.paper || K.busy || K.shows)) || (H && (H.holding || (H.state && H.state.away)))) { into = -1.2; return; }
    into += dt; if (into >= long) { into = 0; bar++; } if (into > 0 && into < 0.7) hum += dt;
  }
  const beat = (late = 0) => (Stage.calm || into - late < 0 || into - late > 0.6 ? 0 : lubdub((into - late) / 1.15)), ring = () => (Stage.calm || into < 0 || into > 1 ? 0 : clamp(into / 0.05) * Math.exp(-into * 5));

  /* Where the number stands: in the middle of the longest one, or where most of them cross, and never under the thumb. While the pen is on the paper it also keeps clear of everything that has to be
     read there (BT.Strike.clutter: words, arrows, the X it has just left): it goes to another square of what is loaded, or if there is none to any other */
  function middle() {
    const L = live(); if (!L.length) return spot; const up = num ? rise(num.v) : 0, at = (r, c) => { const p = B().cell(r, c); return { x: p.x, y: p.y - up, size: p.size, r, c }; }; const n = new Map(), P = BT.Strike && BT.Strike.paper ? BT.Strike.tip : null, tip = P && Stage.screenToPage(P.x, P.y), stands = tip && BT.Strike.waits, F = Loaded.touch, z = B().state.geo.cell, hid = (p) => (tip ? Math.max(stands ? clamp(1.25 - Math.hypot(tip.x - p.x, tip.y - p.y) / z) : 0, F ? clamp(1.5 - Math.hypot(F.x - p.x, F.y - z * 0.3 - p.y) / z) : 0) : 0);
    const S = B().state, C = tip ? BT.Strike.clutter : null, rings = (S.plan && S.plan.places) || [], wide = num ? Math.max(1, BT.util.fmt(num.v).length) * girth(num.v) * 0.3 : z * 0.5, tall = num ? girth(num.v) * 0.42 : z * 0.2, lim = 196 - Math.max(z * 0.55, wide + 8);
    const hit = (p) => { if (!C) return 0; let n = 0; const x = clamp(p.x, -lim, lim); for (const q of C) n += clamp(1.15 - Math.hypot(Math.max(0, Math.abs(q.x - x) - wide), Math.max(0, Math.abs(q.y - p.y) - tall)) / q.r) * (q.k || 1); return n; };
    /* and it does not lie on a ring they have pencilled next to it */
    const near = (p) => rings.filter((q) => { const c = B().cell(q.r, q.c); return Math.abs(c.x - clamp(p.x, -lim, lim)) < wide + z * 0.3 && Math.abs(c.y - p.y) < tall + z * 0.3; }).length;
    if (tip && spot && hid(spot) + hit(spot) < 0.25 && (spot.free || L.some((q) => q.cells.some((c) => c.r === spot.r && c.c === spot.c)))) return (spot = Object.assign(at(spot.r, spot.c), { free: spot.free }));
    L.forEach((q) => q.cells.forEach((c) => { const k = c.r * 20 + c.c; n.set(k, (n.get(k) || 0) + 1); })); let best = null, w = -Infinity;
    L.forEach((q) => q.cells.forEach((c, i) => { const p = at(c.r, c.c), v = (n.get(c.r * 20 + c.c) - 1) * (tip ? -6 : 10) + q.cells.length - Math.abs(i - (q.cells.length - 1) / 2) * 2 - 60 * hid(p) - 40 * hit(p) - 25 * near(p); if (v > w) { w = v; best = c; } }));
    const q = at(best.r, best.c); if (C && hid(q) + hit(q) > 0.4) { let m = hid(q) + hit(q) - 0.2; for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) { const p = at(r, c), v = hid(p) + hit(p) + 0.01 * Math.hypot(p.x - q.x, p.y - q.y) / z; if (v < m) { m = v; spot = Object.assign({ free: true }, p); best = null; } } if (!best) return spot; } return (spot = q);
  }

  /* how big the number is written, and how far above the middle of its square: just so far that nobody who stands down there (BT.Eraser.share) comes near it. They may come and go, it stays where it is */
  const rise = (v) => { const z = B().state.geo.cell; return clamp(girth(v) * 0.47 + z * ((BT.Eraser && BT.Eraser.share ? BT.Eraser.share(z) : 0.36) - 0.47), 0, z * 0.24); };
  const girth = (v) => { const z = B().state.geo.cell; return Math.min(z * (0.4 + 0.14 * heat), z * 1.75 / (Math.max(1, BT.util.fmt(v).length) * 0.56)); };

  // ---------------------------------------------------------------- the string
  /* how far the string has swung out at s (0..1), in page units */
  function swing(q, b, s, t) {
    if (b.still) return 0;
    const calm = Stage.calm, z = B().state.geo.cell, a = (0.012 + 0.04 * heat * heat + 0.018 * heat) * ring() * z, f = 7 + 9 * heat, w = t - q.wince, tug = w < 0.5 ? Math.exp(-w * 9) * Math.sin(w * 62) * z * 0.1 * (calm ? 0.3 : 1) : 0, born = t - q.t0, twang = born < 0.6 ? Math.exp(-born * 8) * Math.sin(born * 48) * z * 0.12 * (calm ? 0.2 : 1) : 0;
    const e = Math.sin(Math.PI * clamp(lerp(b.j0 ? 0 : 0.08, b.j1 ? 1 : 0.92, s))) * (b.j0 || b.j1 ? 0.75 : 1); return e * (Math.sin(t * f * TAU * 0.5 + q.seed) * a * (0.55 + 0.45 * Math.sin(t * 2.3 + q.seed)) + Math.sin(s * TAU * 1.5 + t * f * 2.1) * a * 0.55 + tug + twang);
  }
  /* how far the i-th X of it has been carried off */
  const NIL = { x: 0, y: 0 };
  function carried(q, i, t) { for (const b of q.bone) for (const p of b.at) if (p.i === i) { const w = swing(q, b, p.s, t); return w ? { x: -(b[1].y - b[0].y) / b.len * w, y: (b[1].x - b[0].x) / b.len * w } : NIL; } return NIL; }
  function sway(r, c, t) {
    if (!list.length) return null; let x = 0, y = 0, n = 0, k = 0;
    for (const q of list) { if (q.gone) continue; const i = q.cells.findIndex((p) => p.r === r && p.c === c); if (i < 0) continue; n++; k = Math.max(k, 0.015 + 0.075 * heat * beat(i * 0.03)); const d = carried(q, i, t); x += d.x; y += d.y; }
    return n ? { x, y, k: 1 + k } : null;
  }

  const OUT = [];
  /* the outline of the wet body around one bone. o: extra on every side. Bulges where the X's are, necks between them */
  function outline(g, q, bone, t, extra, tilt) {
    const [a, b] = bone, z = B().state.geo.cell, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, tx = dx / len, ty = dy / len, nx = -ty, ny = tx, n = Math.max(8, Math.round(len / (z * 0.125))), thin = bone.gaps, hw = 0.62 * z * (Math.abs(tx) > 0.2 && Math.abs(ty) > 0.2 ? 1.4142 : 1) / len, c0 = q.cut && (q.cut[0] - bone.u0) / (bone.u1 - bone.u0), c1 = q.cut && (q.cut[1] - bone.u0) / (bone.u1 - bone.u0), cells = Math.max(1, Math.round(len / z / (Math.abs(tx) > 0.2 && Math.abs(ty) > 0.2 ? 1.4142 : 1))), born = clamp((t - q.t0) / 0.2), out = (t - q.gone) / 0.16;
    /* it runs together from the X that finished it: that is the last mark put down */
    const pull = q.t0 > 0 && born < 1 ? outBack(born) : 1, bt = beat(), fat = (0.235 + 0.135 * heat + 0.02 * bt * (0.5 + heat)) * z * pull * (q.gone ? 1 - inCubic(clamp(out)) : 1), F = Loaded.touch, wt = t - q.wince; let fs = -9;
    if (F) { const u = ((F.x - a.x) * tx + (F.y - a.y) * ty) / len, d = Math.abs((F.x - a.x) * nx + (F.y - a.y) * ny); if (u > -0.2 && u < 1.2 && d < z * 0.8) fs = u; }
    const rad = (s, side) => {
      const neck = Math.cos(s * cells * TAU), w = noise1(s * cells * 2.2 + hum * 1.1, q.seed + side * 9) * 0.03 * z + noise1(s * cells * 5 + hum * (6 + 10 * heat), q.seed + side * 5) * (0.008 + 0.022 * heat) * z, sag = side > 0 ? 0.035 * z * (0.4 + heat) * (0.5 + 0.5 * noise1(s * cells * 1.7 + 3, q.seed)) * (ny > 0 ? 1 : -1) : 0;
      let r = fat * (1 + 0.15 * neck) + w + sag; for (const v of thin) { const k = Math.abs(s - v) / hw; if (k < 1) r *= 1 - 0.56 * (1 - k * k) * (1 - k * k); } if (fs > -9) { const k = (s - fs) * len / z; r += z * 0.1 * Math.exp(-5 * k * k); } if (wt < 0.3) r += z * 0.05 * Math.sin(wt / 0.3 * Math.PI);
      if (q.cut) { const k = Math.min(clamp((s - c0) * len / (z * 0.3) + 0.4), clamp((c1 - s) * len / (z * 0.3) + 0.4)); r *= 1 - 0.72 * k; } return Math.max(1, r) + extra;
    };
    const w0 = (s) => swing(q, bone, s, t), pts = OUT; pts.length = 0; const put = (s, along, r) => { const w = w0(s); pts.push(a.x + tx * (len * s + along) + nx * (w + r) + tilt, a.y + ty * (len * s + along) + ny * (w + r) + tilt * 1.3); };
    for (let i = 0; i <= n; i++) put(i / n, 0, -rad(i / n, -1));
    const e1 = (rad(1, -1) + rad(1, 1)) / 2, e0 = (rad(0, -1) + rad(0, 1)) / 2; for (let i = 1; i < 10; i++) { const an = -Math.PI / 2 + i / 10 * Math.PI; put(1, Math.cos(an) * e1 * (1 + 0.05 * noise1(i + hum * 2, q.seed)), Math.sin(an) * e1); }
    for (let i = n; i >= 0; i--) put(i / n, 0, rad(i / n, 1));
    for (let i = 1; i < 10; i++) { const an = Math.PI / 2 + i / 10 * Math.PI; put(0, Math.cos(an) * e0 * (1 + 0.05 * noise1(i + hum * 2, q.seed + 4)), Math.sin(an) * e0); }
    const m = pts.length; g.moveTo((pts[m - 2] + pts[0]) / 2, (pts[m - 1] + pts[1]) / 2); for (let i = 0; i < m; i += 2) { const j = (i + 2) % m; g.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[j]) / 2, (pts[i + 1] + pts[j + 1]) / 2); } g.closePath();
  }
  /* light on the wet side, hard and broken: it slides along when the string moves */
  function shine(g, q, bone, t, col, from, to, off, w) {
    const [a, b] = bone, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, tx = dx / len, ty = dy / len, up = tx + ty * 0.6 > 0 ? 1 : -1, nx = ty * up, ny = -tx * up, n = 12;      // the side the light comes from: up and left
    const at = (s, o) => { const k = swing(q, bone, s, t); return [a.x + tx * len * s + -ty * k + nx * o, a.y + ty * len * s + tx * k + ny * o]; };
    const fat = (u) => w * Math.pow(Math.sin(Math.PI * clamp(u, 0.01, 0.99)), 0.42); g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(lerp(from, to, i / n), off + fat(i / n))); for (let i = n; i >= 0; i--) g.lineTo(...at(lerp(from, to, i / n), off - fat(i / n))); g.fillStyle = col; g.fill();
  }

  // ---------------------------------------------------------------- under the marks
  function under(g, t) {
    const dt = clamp(t - last, 0, 0.1); last = t; pass(dt); heat += (want - heat) * (1 - Math.exp(-dt * (want > heat ? 5 : 14))); if (list.some((q) => q.gone)) list = list.filter((q) => !q.gone || t - q.gone < 0.2);
    rain(g, t, dt); if (!list.length) return; const z = B().state.geo.cell, big = z / 100; list.forEach((q) => { if (q.z !== z) { q.z = z; q.bone = bones(q); } });      // the page made room for the Compass
    const edge = list.some((q) => q.bone.edge); if (edge) { const h = B().state.geo.H / 2; g.save(); g.beginPath(); g.rect(-200, -h, 400, 2 * h); g.clip(); }      // what leaves over the edge of the page is cut off by it
    const each = (fn) => list.forEach((q) => q.bone.forEach((b) => fn(q, b)));
    g.lineJoin = 'round';
    /* all of them are one body: every layer goes over all lines before the next one starts, so that crossings run together */
    g.fillStyle = LIGHT; g.beginPath(); each((q, b) => outline(g, q, b, t, 6.4 * big, 0)); g.fill();
    g.fillStyle = INK; g.beginPath(); each((q, b) => outline(g, q, b, t, 2.6 * big, 0)); each((q, b) => outline(g, q, b, t, 1.4 * big, 2.4 * big)); g.fill();
    g.fillStyle = BLUE_D; g.beginPath(); each((q, b) => outline(g, q, b, t, -1 * big, 0)); g.fill();
    const glow = clamp((heat - 0.3) / 0.5); list.forEach((q) => { if (q.gone || t - q.t0 < 0.12) return; const girth = (0.235 + 0.135 * heat) * z; q.bone.forEach((b) => {
      const c0 = q.cut && (q.cut[0] - b.u0) / (b.u1 - b.u0), c1 = q.cut && (q.cut[1] - b.u0) / (b.u1 - b.u0), P = [0].concat(b.at.map((p) => p.s).filter((v) => v > 0.02 && v < 0.98), 1);      // light between every two X's
      for (let i = 0; i < P.length - 1; i++) { const a = P[i], w = P[i + 1] - a, s0 = a + (0.35 + 0.04 * noise1(i, q.seed)) * w, s1 = a + 0.68 * w; if (w * b.len < z * 0.3 || (q.cut && s0 > c0 - 0.1 && s1 < c1 + 0.1)) continue; const thin = b.gaps.some((v) => v > a && v < a + w) ? 0.46 : 1; shine(g, q, b, t, BLUE, a + 0.1 * w, a + 0.9 * w, -girth * 0.5 * thin, girth * 0.17 * thin); if (glow > 0) { shine(g, q, b, t, BLUE, a + 0.02 * w, a + 0.98 * w, 0, girth * (0.17 + 0.2 * glow) * thin); shine(g, q, b, t, WIRE[glow < 0.45 ? 0 : glow < 0.8 ? 1 : 2], a + 0.05 * w, a + 0.95 * w, 0, girth * (0.06 + 0.1 * glow) * thin); } shine(g, q, b, t, LIGHT, s0, lerp(s0, s1, 0.58), girth * 0.56 * thin, girth * 0.1); shine(g, q, b, t, LIGHT, lerp(s0, s1, 0.78), s1, girth * 0.56 * thin, girth * 0.085); }
    }); strain(g, q, t, z, girth); });
    list.forEach((q) => { if (q.lit && !q.gone) runs(g, q, t, z); }); if (edge) g.restore();
  }
  /* This way. The body of it turns to the loud blue and light runs down it, away from the pen, faster than a pulse */
  function runs(g, q, t, z) {
    const u = clamp((t - q.lit.t0) / 0.14), girth = (0.235 + 0.135 * heat) * z; g.fillStyle = BLUE; g.beginPath(); q.bone.forEach((k) => outline(g, q, k, t, -girth * 0.34, 0)); g.fill(); if (q.bone.heap) return;
    const n = q.cells.length + (q.bone.loop ? 1 : 0), p = Stage.calm ? 0.4 : (t * 1.7) % 1; g.fillStyle = LIGHT; g.beginPath();
    for (let i = -1; i < n; i++) {
      let v = (i + p) / (n - 1) * u; if (v < 0.02 || v > 0.98) continue; const w = q.bone.loop ? 0.8 : Math.sin(Math.PI * v), L = z * 0.17 * (0.5 + 0.5 * w), h = girth * 0.62 * (0.55 + 0.45 * w); if (q.lit.back) v = 1 - v; const b = q.bone.find((k) => v <= k.u1) || q.bone[q.bone.length - 1], [a, e] = b, s = (v - b.u0) / (b.u1 - b.u0);
      const d = q.lit.back ? -1 : 1, tx = (e.x - a.x) / b.len * d, ty = (e.y - a.y) / b.len * d, k = swing(q, b, s, t), x = lerp(a.x, e.x, s) - ty * d * k, y = lerp(a.y, e.y, s) + tx * d * k;
      g.moveTo(x + tx * L, y + ty * L); g.lineTo(x - tx * L * 0.7 - ty * h, y - ty * L * 0.7 + tx * h); g.lineTo(x - tx * L * 0.1, y - ty * L * 0.1); g.lineTo(x - tx * L * 0.7 + ty * h, y - ty * L * 0.7 - tx * h); g.closePath();
    } g.fill();
  }
  /* it is under strain: short strokes at both ends, the way a cartoonist draws a wire that is about to go */
  function strain(g, q, t, z, girth) {
    if (heat < 0.2) return; const k = clamp((heat - 0.2) / 0.6), n = heat > 0.7 ? 5 : heat > 0.45 ? 3 : 2, j = Math.floor(hum * 9); g.fillStyle = INK; g.beginPath();
    const A = q.bone[0], Z = q.bone[q.bone.length - 1], ends = [], dir = (e) => Math.atan2(e[1].y - e[0].y, e[1].x - e[0].x); if (q.bone.loop) q.bone.forEach((e) => ends.push([e[0], Math.atan2(e[0].y - q.bone.mid.y, e[0].x - q.bone.mid.x)])); else { if (!A.o0) ends.push([A[0], dir(A) + Math.PI]); if (!Z.o1) ends.push([Z[1], dir(Z)]); }      // a loop pulls at its corners
    for (const [p, d] of ends) for (let i = 0; i < n; i++) { const w = d + (i - (n - 1) / 2) * (n > 3 ? 0.36 : 0.5) + noise1(j + i * 3, q.seed) * 0.12, r0 = Math.max(girth * 1.3, z * 0.56) + z * 0.03 * noise1(j * 1.7 + i, q.seed + 3), r1 = r0 + z * (0.07 + 0.2 * k * (i % 2 || n < 4 ? 1 : 0.7)) * (1 + 0.4 * noise1(j * 2.3 + i, q.seed + 5)), c = Math.cos(w), s = Math.sin(w), h = z * (0.016 + 0.026 * k); g.moveTo(p.x + c * r0 - s * h, p.y + s * r0 + c * h); g.lineTo(p.x + c * r1, p.y + s * r1); g.lineTo(p.x + c * r0 + s * h, p.y + s * r0 - c * h); g.closePath(); }
    g.fill();
  }

  // ---------------------------------------------------------------- what drips off it
  function rain(g, t, dt) {
    const S = B().state, z = S.geo.cell, floor = S.geo.H / 2 - 6;
    if (!Stage.calm && into > LATER && into < LATER + 0.3 && wept !== bar && bar % (heat > 0.35 ? 2 : 4) === 0) {
      wept = bar; const all = live(), q = all[Math.floor(R() * all.length)] || list[0]; if (q) { const e = q.bone[Math.floor(R() * q.bone.length)], [a, b] = e, s = Math.abs(b.y - a.y) < z * 0.2 ? R() : b.y > a.y ? 1 - 0.15 * R() : 0.15 * R(), len = Math.hypot(b.x - a.x, b.y - a.y) || 1, g0 = (0.235 + 0.135 * heat) * z, flat = Math.abs(b.x - a.x) / len;
      drops.push({ q, e, s, a, b, down: g0 * (0.55 + 0.45 * flat), t0: t, r: z * (0.035 + 0.035 * R() + 0.02 * heat), hang: 0.5, y: 0, vy: 0, fall: false }); }
    }
    if (!drops.length && !dots.length) return; dots = dots.filter((d) => t - d.t0 < 1.5); g.fillStyle = BLUE_D; g.beginPath();
    for (const d of dots) { const u = (t - d.t0) / 1.5, r = d.r * (u < 0.05 ? 1.5 : 1.15 - 0.25 * u) * (u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1); g.moveTo(d.x + r * 1.6, d.y); g.ellipse(d.x, d.y, r * 1.6, r * 0.75, 0, 0, TAU); if (u < 0.09) for (const k of [-1, 1]) { g.moveTo(d.x + k * r * 3 + r * 0.4, d.y - r * 2); g.arc(d.x + k * r * 3, d.y - r * 2, r * 0.4, 0, TAU); } } g.fill();
    g.beginPath(); const lit = [];
    drops = drops.filter((d) => {
      const u = clamp((t - d.t0) / d.hang), r = d.r * (d.fall ? 1 : Math.sqrt(u)); if (!d.fall) { const w = swing(d.q, d.e, d.s, t), L = Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) || 1; d.x = lerp(d.a.x, d.b.x, d.s) - (d.b.y - d.a.y) / L * w; d.y = lerp(d.a.y, d.b.y, d.s) + (d.b.x - d.a.x) / L * w + d.down + r * 1.9 * u * u; if (u >= 1 || d.q.gone) d.fall = true; } else { d.vy += 1500 * dt; d.y += d.vy * dt; if (d.y > floor) { dots.push({ x: d.x, y: floor + 2 * R(), r: d.r, t0: t }); if (heat > 0.45 && BT.Audio && BT.Audio.sfx && B().sound) BT.Audio.sfx('drip', { vol: 0.12 + 0.2 * heat, pan: clamp(d.x / 260, -0.8, 0.8) }); return false; } }
      const tail = d.fall ? r * (1.6 + Math.min(2.4, d.vy / 220)) : r * 1.7; g.moveTo(d.x, d.y - tail); g.quadraticCurveTo(d.x + r * 0.35, d.y - r * 0.9, d.x + r * 0.95, d.y + r * 0.05); g.quadraticCurveTo(d.x + r * 1.05, d.y + r, d.x, d.y + r); g.quadraticCurveTo(d.x - r * 1.05, d.y + r, d.x - r * 0.95, d.y + r * 0.05); g.quadraticCurveTo(d.x - r * 0.35, d.y - r * 0.9, d.x, d.y - tail); lit.push(d.x - r * 0.35, d.y + r * 0.1, r * 0.22); return true;
    });
    g.strokeStyle = LIGHT; g.lineWidth = 2.4; g.stroke(); g.fill(); g.fillStyle = LIGHT; g.beginPath(); for (let i = 0; i < lit.length; i += 3) { g.moveTo(lit[i] + lit[i + 2], lit[i + 1]); g.arc(lit[i], lit[i + 1], lit[i + 2], 0, TAU); } g.fill();
  }

  // ---------------------------------------------------------------- above the marks: what it is worth
  const over = (g, t) => { tag = null; tempt(g, t); if (!(BT.Strike && BT.Strike.carries)) sum(g, t, true); };
  /* What it ends is written last of all, after the erasers: they may stand wherever they like, that is what has to be read */
  let tag = null; const front = (g) => { const q = tag; tag = null; if (!q) return; g.save(); g.translate(q.x, q.y); g.rotate(-0.05); g.scale(q.k, q.k); q.put(g); g.restore(); };
  let here = null;                                            // it glides to where it belongs: there may be another line now, or a thumb in the way
  function sum(g, t, late) {
    if (!num || !BT.Fx || !BT.Fx.letters) return; const c = middle(); if (!c) return; const S = B().state, z = S.geo.cell, u = clamp((t - num.t0) / 0.13), k0 = here && t - here.t < 0.25 && !num.fresh ? 1 - Math.exp(-(t - here.t) * 16) : 1; here = { x: here && k0 < 1 ? lerp(here.x, c.x, k0) : c.x, y: here && k0 < 1 ? lerp(here.y, c.y, k0) : c.y, t }; const off = num.off ? clamp((t - num.off) / 0.07) : 0; if (off >= 1) { num = null; return; } if (t < num.t0) return;
    const v = u < 1 ? Math.round(lerp(num.from, num.v, outCubic(u))) : num.v, str = BT.util.fmt(v), W0 = S.pal.world, long = Math.max(1, str.length), size = girth(v), pop = u < 1 ? 1 + 0.42 * Math.sin(Math.PI * clamp(u * 1.1)) : 1, k = (pop + 0.07 * beat() * (0.4 + heat)) * (1 - off), s = sway0(c, t);
    const end = info && info.ends && u >= 1 ? ((((BT.Rules.WORDS || {}).calls || {}).ends || {})[info.ends] || '').toUpperCase() : '', half = Math.max(z * 0.55, size * long * 0.3 + 8, end.length * 5.2 + 8), x = clamp(here.x, -196 + half, 196 - half) + s.x, y = here.y + s.y; g.save(); g.translate(x, y); g.rotate(-0.05); g.scale(k, k);
    BT.Fx.letters(g, str, 0, 0, size, info && (info.lethal || info.stands) && W0 ? S.pal.accent : SHEET, INK);
    if (end) { const d = (stood(x, y, size * 0.5 + 10, end.length * 5) ? -1 : 1) * (size * 0.5 + 10), col = info.ends === 'you' ? '#ff5a48' : W0 ? S.pal.accent : '#ffc914', put = (g) => BT.Fx.letters(g, end, 0, d, 17, col, INK); if (late && BT.Eraser && BT.Eraser.here) tag = { x, y, k, put }; else put(g); }      // and that is what it ends
    g.restore();
  }
  /* does an eraser stand where that would be written, below the number? Then it goes above */
  const stood = (x, y, d, w) => { const E = BT.Eraser; if (!E || !E.near) return false; const hit = (k) => [-1, -0.5, 0, 0.5, 1].some((q) => E.near(x + q * w, y + k * d)); return hit(1) && !hit(-1); };
  const sway0 = (c, t) => { for (const q of live()) { const i = q.cells.findIndex((p) => p.r === c.r && p.c === c.c); if (i >= 0) return carried(q, i, t); } return NIL; };

  /* What waiting could be worth, in pencil, on the square it would take. Only while somebody is still learning that waiting is worth anything */
  function tempt(g, t) {
    const T = Loaded.tempt; if (!T || !list.length) return; const c = B().cell(T.r, T.c), z = c.size, u = clamp((t - T.t0) / 0.3), str = BT.util.fmt(T.v), size = Math.min(z * 0.4, z * 1.7 / Math.max(2.2, str.length)); if (u <= 0) return;
    g.save(); g.translate(c.x, c.y - z * 0.05); g.rotate(-0.09); g.font = `${size}px Hand`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = SHEET; g.lineWidth = size * 0.3; g.fillStyle = '#4a423e'; g.beginPath(); g.rect(-z, -z, z * 2 * u, z * 2); g.clip(); g.strokeText(str, 0, -z * 0.04); g.fillText(str, 0, -z * 0.04); g.strokeStyle = '#4a423e'; g.lineCap = 'round'; g.lineWidth = z * 0.028; g.beginPath(); g.moveTo(-z * 0.3, z * 0.2); g.quadraticCurveTo(0, z * 0.25, z * 0.3, z * 0.17); g.moveTo(-z * 0.2, z * 0.27); g.quadraticCurveTo(0, z * 0.31, z * 0.24, z * 0.25); g.stroke(); g.restore();
  }

  // ---------------------------------------------------------------- questions
  function at(x, y, reach) {
    let best = null; for (const q of list) { if (q.gone) continue; for (const [a, b] of q.bone) { const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1, u = ((x - a.x) * dx + (y - a.y) * dy) / L2, k = clamp(u), d = Math.hypot(x - a.x - dx * k, y - a.y - dy * k); if (d <= reach && (!best || d < best.d)) best = { ln: q, s: u, d, bone: [a, b] }; } } return best;
  }

  const Loaded = (BT.Loaded = {
    set, under, over, front, sum, sway, at, touch: null, tempt: null, swing: (q, s, t) => swing(q, q.bone[0], s, t),
    light(ways) { const T = BT.Strike.track; list.forEach((q) => { const w = (ways || []).find((k) => T(k) === q.track); q.lit = w ? { t0: q.lit ? q.lit.t0 : B().now, back: w.way < 0 } : null; }); },
    bones, along(q) { const U = []; q.bone.forEach((b) => b.at.forEach((p) => { if (U[p.i] === undefined) U[p.i] = b.u0 + p.s * (b.u1 - b.u0); })); return U; },
    get lines() { return live(); }, get heat() { return heat; }, get bar() { return { n: bar, s: into - LATER, them: into > LATER && bar % 2 === 1 }; }, get stir() { return ring(); }, get want() { return want; }, get info() { return info; }, get number() { const c = num && !num.off && middle(); return c ? { x: c.x, y: c.y, v: num.v } : null; },
    cut(q, a, b) { q.cut = q.cut ? [Math.min(q.cut[0], a), Math.max(q.cut[1], b)] : [a, b]; }, mend() { list.forEach((q) => { q.cut = q.lit = null; }); },
    fire(q) { if (!q.gone) q.gone = B().now; }, wince(q) { q.wince = B().now; }, take() { const n = num; num = null; return n; },
    clear() { list = []; info = null; num = null; drops = []; dots = []; heat = want = 0; into = -1; Loaded.touch = Loaded.tempt = null; },
  });
})(window.BT = window.BT || {});

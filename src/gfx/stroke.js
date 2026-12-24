/* BLEEDTHROUGH: BT.Stroke, the brush that follows a thumb, and everything that is drawn with it: the strike, the stroke that crosses
   somebody out, the mark of it on a map or in a yearbook.

   A stroke is a list of points with a time on each. How fast the hand was decides the rest: slow is fat and wet, fast is thin and runs dry
   into bristles. It is worked out anew in every frame it is alive (about 0.3 ms), so nothing has to be baked and the tip is exactly
   where the finger is.

   Stroke.even(raw, gap)            [{x, y, t}] as they came from the glass -> points every `gap` px with the speed on them: [{x, y, v, s}]
   Stroke.paint(g, q, o)            the brush. o: {w: px at a calm hand, seed, from, to: px along it, wet: 0..1 light on the tip, col, dark, edge, light, tail, tip}
   Stroke.cross(g, x, y, w, h, o)   somebody crossed out: one stroke from the upper left to the lower right of that box. o: {u: 0..1 how far, seed, w, drip: seconds since it was done}
   Stroke.crossPath(x, y, w, h, seed)   the same as points, for whoever wants to move along it */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { clamp, lerp, noise1, rnd } = Ink;
  const BLUE = '#1729b4', BLUE_D = '#0b1470', BLUE_L = '#4058ea', LIGHT = '#fffaf0';
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  /* The glass reports a hand a hundred times a second, a little shaky and never evenly. What has been drawn may be smoothed, the last
     two points may not: they are under the finger */
  function even(raw, gap = 4) {
    const n = raw.length; if (!n) return []; if (n === 1) return [{ x: raw[0].x, y: raw[0].y, v: raw[0].v || 0, s: 0 }];
    const p = raw.map((q, i) => (i && i < n - 2 ? { x: (raw[i - 1].x + q.x * 2 + raw[i + 1].x) / 4, y: (raw[i - 1].y + q.y * 2 + raw[i + 1].y) / 4, t: q.t, v: q.v } : q)), out = []; let s = 0, left = 0;
    const speed = (i) => { if (p[i].v !== undefined) return p[i].v; const a = p[Math.max(0, i - 2)], b = p[Math.min(n - 1, i + 1)]; return Math.hypot(b.x - a.x, b.y - a.y) / Math.max(4, b.t - a.t); };
    let v0 = speed(0); out.push({ x: p[0].x, y: p[0].y, v: v0, s: 0 });
    for (let i = 0; i < n - 1; i++) {
      const a = p[i], b = p[i + 1], z = p[i - 1] || a, c = p[i + 2] || b, d = Math.hypot(b.x - a.x, b.y - a.y), v1 = speed(i + 1); if (d < 0.01) continue;
      const m = Math.max(1, Math.ceil(d / 3)); let px = a.x, py = a.y;
      for (let k = 1; k <= m; k++) {                          // Catmull-Rom, walked in small steps and cut every gap
        const u = k / m, u2 = u * u, u3 = u2 * u, X = 0.5 * (2 * a.x + (b.x - z.x) * u + (2 * z.x - 5 * a.x + 4 * b.x - c.x) * u2 + (3 * a.x - z.x - 3 * b.x + c.x) * u3), Y = 0.5 * (2 * a.y + (b.y - z.y) * u + (2 * z.y - 5 * a.y + 4 * b.y - c.y) * u2 + (3 * a.y - z.y - 3 * b.y + c.y) * u3), e = Math.hypot(X - px, Y - py);
        left += e; s += e; px = X; py = Y; if (left >= gap) { left = 0; out.push({ x: X, y: Y, v: lerp(v0, v1, u), s }); }
      }
      v0 = v1;
    }
    const e = p[n - 1], o = out[out.length - 1]; if (Math.hypot(e.x - o.x, e.y - o.y) > 0.5) out.push({ x: e.x, y: e.y, v: v0, s: s });
    return out;
  }

  /* how fat, and how dry, at every point. Both follow the hand with a delay of a few centimetres of ink: a brush has a belly. f, d on a point: so many times as fat there, so much drier */
  function weigh(q, o) {
    const n = q.length, W = o.w || 34, tail = o.tail === undefined ? W * 1.1 : o.tail, tip = o.tip === undefined ? W : o.tip, end = q[n - 1].s, seed = (o.seed || 1) * 5; let v = q[0].v, load = 1;
    for (let i = 0; i < n; i++) {
      const p = q[i], ds = i ? p.s - q[i - 1].s : 0; v += (p.v - v) * (1 - Math.exp(-ds / 26)); load = Math.max(0, load - ds / (o.reach || 1500));
      const fast = smooth(0.3, 3.6, v), a = clamp(p.s / tail), b = clamp((end - p.s) / tip);
      p.w = W * (p.f || 1) * lerp(1.2, 0.76, fast) * (1 + 0.13 * noise1(p.s * 0.011, seed)) * (tail ? 0.5 + 0.5 * Math.sqrt(1 - (1 - a) * (1 - a)) : 1) * (tip ? 0.3 + 0.7 * Math.sqrt(1 - (1 - b) * (1 - b)) : 1);
      p.dry = clamp(fast * 0.95 + (1 - load) * 0.9 - 0.22 - (o.soaked || 0) + (p.d || 0));
      const l = q[Math.max(0, i - 1)], r = q[Math.min(n - 1, i + 1)], dx = r.x - l.x, dy = r.y - l.y, d = Math.hypot(dx, dy) || 1; p.nx = dy / d; p.ny = -dx / d;
    }
    return q;
  }

  const L = [], M = [];
  /* a ribbon between points a and b of the stroke, as wide as `half` says, off to one side by `off`. lean: how far the two sides are out of step, along it */
  function ribbon(g, q, a, b, half, off, blunt, lean, hop = 1) {
    if (b - a < 1) return; L.length = M.length = 0;
    for (let i = a; ; i += hop) { if (i > b) { if (i - hop === b) break; i = b; } const p = q[i], h = half(p, i), o = off ? off(p, i) : 0, k = lean ? lean(p) : 0; L.push(p.x + p.nx * (o + h) - p.ny * k, p.y + p.ny * (o + h) + p.nx * k); M.push(p.x + p.nx * (o - h) + p.ny * k, p.y + p.ny * (o - h) - p.nx * k); if (i === b) break; }
    const n = L.length; g.moveTo(L[0], L[1]); for (let i = 2; i < n; i += 2) g.lineTo(L[i], L[i + 1]);
    if (blunt) { const p = q[b], h = half(p, b) * 1.15, x = (L[n - 2] + M[n - 2]) / 2 - p.ny * h, y = (L[n - 1] + M[n - 1]) / 2 + p.nx * h; g.quadraticCurveTo(L[n - 2] - p.ny * h * 0.9, L[n - 1] + p.nx * h * 0.9, x, y); g.quadraticCurveTo(M[n - 2] - p.ny * h * 0.9, M[n - 1] + p.nx * h * 0.9, M[n - 2], M[n - 1]); }
    for (let i = n - 2; i >= 0; i -= 2) g.lineTo(M[i], M[i + 1]); g.closePath();
  }
  const HAIRS = 15, POOL = [];
  function paint(g, q, o = {}) {
    if (q.length < 2) return; if (q[0].w === undefined || o.fresh !== false) weigh(q, o); const n = q.length, end = q[n - 1].s, lo = o.from || 0, hi = o.to === undefined ? end : Math.min(end, o.to); if (hi - lo < 2) return;
    let a = 0, b = n - 1; while (a < n - 2 && q[a + 1].s <= lo) a++; while (b > a + 1 && q[b - 1].s >= hi) b--; if (b - a < 1) return;
    const W = o.w || 34, k = W / 34, seed = (o.seed || 1) * 13, boil = Ink.boil * 3.7, col = o.col || BLUE, dark = o.dark || BLUE_D, light = o.light || LIGHT, edge = o.edge === undefined ? 3.4 * k : o.edge, short = hi - lo, cutA = lo > 0.1, cutB = hi < end - 0.1, tilt = o.tilt === undefined ? 0.42 : o.tilt, hop = Math.max(1, Math.round(9 * k / ((q[Math.min(n - 1, 2)].s - q[1].s) || 4)));
    const rough = (p, side) => (noise1(p.s * 0.055 / k + boil, seed + side) * 2.1 + noise1(p.s * 0.26 / k, seed + side + 5) * 0.9) * k;
    const near = (p) => { if (!cutA && !cutB) return 1; const u = Math.min(cutA ? clamp((p.s - lo) / Math.min(26 * k, short / 3)) : 1, cutB ? clamp((hi - p.s) / Math.min(20 * k, short / 3)) : 1); return 0.3 + 0.7 * Math.sqrt(1 - (1 - u) * (1 - u)); };       // where it has been cut short it is still a brush stroke
    const wet = (p) => clamp(1.12 - 1.35 * p.dry), body = (p, x) => (p.w * 0.5 * wet(p) + rough(p, 0) * 0.5) * near(p) + x;
    const lean = (p) => W * tilt * (1 - smooth(0, W * 1.3, p.s - lo));                                       // the brush comes down at an angle
    /* The hairs. Together they are the stroke, on their own they are where it runs dry: every one has its own length and lifts off the paper in its own places */
    const hairs = POOL; hairs.length = 0;
    for (let h = 0; h < HAIRS; h++) {
      const u = (h + 0.5) / HAIRS * 2 - 1, r1 = Math.abs(noise1(h * 3.1, seed)), r2 = Math.abs(noise1(h * 2.3, seed + 3)), s0 = lo + (0.2 + r1) * 0.55 * W, s1 = hi - r2 * r2 * W * (cutB ? 0.5 : 0.35 + 3.4 * q[b].dry) * (0.5 + 0.5 * Math.abs(u)); let i0 = -1;
      for (let i = a; i <= b + 1; i++) {
        const p = i <= b ? q[i] : null, on = p && p.s >= s0 && p.s <= s1 && noise1(p.s * 0.0105 / k + h * 5.3, seed + 9) * 0.55 + 0.78 > p.dry * (0.82 + 0.3 * Math.abs(u)); if (on && i0 < 0) i0 = i;
        if (!on && i0 >= 0) { if (i - 1 - i0 > 1) hairs.push([u, h, i0, i - 1]); i0 = -1; }
      }
    }
    const trace = (x) => {
      g.beginPath(); let i0 = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && wet(q[i]) > 0.12; if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { const A = i0, B = i - 1; if (B - A > 1) { const sa = q[A].s, sb = q[B].s, open = A > a, shut = B < b; ribbon(g, q, A, B, (p) => { const e = Math.min(open ? clamp((p.s - sa) / (W * 1.2)) : 1, shut ? clamp((sb - p.s) / (W * 1.2)) : 1); return body(p, 0) * e + x; }, null, !shut, A === a ? lean : null); } i0 = -1; } }
      for (const [u, h, A, B] of hairs) { const sa = q[A].s, sb = q[B].s, m = Math.max(1, sb - sa); ribbon(g, q, A, B, (p) => { const z = clamp(Math.min((p.s - sa) * 1.3, (sb - p.s) * 0.6) / Math.min(W, m / 2)); return p.w / HAIRS * lerp(0.95, 0.42, p.dry) * near(p) * (0.12 + 0.88 * z) * (1 + 0.45 * noise1(p.s * 0.07 / k, h + seed)) + x; }, (p) => u * p.w * 0.5 * near(p), false, null, hop); }
    };
    if (edge) { g.fillStyle = light; trace(edge); g.fill(); }
    g.save(); g.translate(1.6 * k, 2.4 * k); g.fillStyle = dark; trace(0.5 * k); g.fill(); g.restore(); g.fillStyle = dark; trace(0.4 * k); g.fill();
    g.fillStyle = col; trace(-1.5 * k); g.fill();
    /* paper that was never touched: long thin slivers where the hand was quick */
    g.fillStyle = light; g.beginPath(); const R = rnd(seed + 2), m = Math.round(short / (46 * k)); for (let i = 0; i < m; i++) { const s0 = lo + R() * short, len = W * R.range(0.9, 3.4), u = R.range(-0.78, 0.78), t = R.range(0.35, 1); let A = a; while (A < b && q[A].s < s0) A++; let B = A; while (B < b && q[B].s < s0 + len) B++; if (B - A < 4 || s0 < lo + W || s0 + len > hi - W * 0.3 || q[(A + B) >> 1].dry < 0.16 * t + 0.05) continue; const sa = q[A].s, sb = q[B].s; ribbon(g, q, A, B, (p) => W * 0.045 * t * Math.sin(Math.PI * clamp((p.s - sa) / (sb - sa))) * (0.5 + p.dry), (p) => u * p.w * 0.5 * near(p), false, null, 2); } g.fill();
    if (o.wet > 0.02) {                                        // it has only just been put down: one hard cut of light runs behind the tip
      const len = Math.min(short, W * (1.8 + 3.4 * o.wet)); let i0 = b; while (i0 > a && q[i0].s > hi - len) i0--; const side = o.side || (q[b].nx + q[b].ny * 1.2 < 0 ? 1 : -1); g.fillStyle = o.hi || BLUE_L; g.beginPath();
      ribbon(g, q, i0, Math.max(i0 + 1, b - 1), (p) => { const u = clamp((p.s - hi + len) / len); return p.w * 0.085 * Math.sin(Math.PI * clamp(u * u, 0.02, 0.98)) * o.wet; }, (p) => side * p.w * 0.23, false, null, 2); g.fill();
    }
    if (o.flecks !== 0) flecks(g, q, a, b, hi, W, seed, col, light, edge, o.flecks || 1);
  }
  /* what flies off it: more of it the faster the hand, and most of it in a bend, to the outside */
  function flecks(g, q, a, b, hi, W, seed, col, light, edge, much) {
    const R = rnd(seed + 7), k = W / 34, list = []; let next = W * 0.6;
    for (let i = a; i <= b; i++) {
      const p = q[i]; if (p.s < next) continue; next = p.s + W * R.range(0.35, 1.5); const f = R(), d = R(), z = R(), z2 = R(), e = q[Math.min(b, i + 6)], turn = e.nx * p.ny - e.ny * p.nx, side = Math.abs(turn) > 0.12 ? -Math.sign(turn) : f < 0.5 ? -1 : 1;
      if (z > (0.2 + 0.4 * p.dry + Math.min(0.6, Math.abs(turn) * 1.6)) * much) continue; const off = p.w * 0.5 + W * (0.12 + 0.95 * d * d), r = k * (1.1 + 3.4 * z2 * z2 * z2) * (1 - 0.4 * d), st = 1.1 + p.dry * 1.5, age = clamp((hi - p.s) / (W * 0.8)); if (age <= 0) continue;
      list.push([p.x + p.nx * off * side * age, p.y + p.ny * off * side * age, -p.ny, p.nx, r, st]);
    }
    if (!list.length) return; for (const x of edge ? [edge * 0.6, 0] : [0]) { g.fillStyle = x ? light : col; g.beginPath(); for (const [X, Y, tx, ty, r0, st] of list) { const r = r0 + x; const bx = X - tx * r * st * 1.6, by = Y - ty * r * st * 1.6; g.moveTo(bx, by); g.quadraticCurveTo(X - ty * r * 0.9, Y + tx * r * 0.9, X - ty * r * 0.8 + tx * r * 0.6, Y + tx * r * 0.8 + ty * r * 0.6); g.quadraticCurveTo(X + tx * r * 1.7, Y + ty * r * 1.7, X + ty * r * 0.8 + tx * r * 0.6, Y - tx * r * 0.8 + ty * r * 0.6); g.quadraticCurveTo(X + ty * r * 0.9, Y - tx * r * 0.9, bx, by); } g.fill(); }
  }

  // ---------------------------------------------------------------- crossed out
  /* The signature of the whole game. Upper left to lower right, a hand that means it: it leans in, bends a little, and leaves with a flick */
  function crossPath(x, y, w, h, seed = 1) {
    const R = rnd(seed * 7 + 3), j = (a) => R.range(-a, a), P = [[-0.5, -0.46, 0.5], [-0.36, -0.34, 0.7], [-0.1, -0.1, 1.1], [0.16, 0.13, 1.5], [0.38, 0.33, 2.2], [0.54, 0.44, 3.4]], b = j(0.03) + 0.035;
    return P.map(([u, v, s], i) => { const k = Math.sin(i / (P.length - 1) * Math.PI); return { x: x + (u + j(0.012) - b * k) * w, y: y + (v + j(0.012) + b * k) * h, t: i, v: s }; });
  }
  function cross(g, x, y, w, h, o = {}) {
    const q = even(crossPath(x, y, w, h, o.seed), o.gap || 4), W = o.w || Math.hypot(w, h) * 0.115, end = q[q.length - 1].s, u = o.u === undefined ? 1 : o.u; if (u <= 0) return;
    if (o.drip > 0) drips(g, q, W, o.drip, o.seed || 1, o); paint(g, q, Object.assign({}, o, { w: W, to: u >= 1 ? undefined : end * u, tail: W * 1.5, tip: u < 1 ? W : W * 2.6, reach: end * 2.4, edge: o.edge === undefined ? Math.max(1.5, W * 0.1) : o.edge }));
  }
  /* what is too much runs down. Slow, a few, never the same length */
  function drips(g, q, W, t, seed, o = {}) {
    const R = rnd(seed * 31 + 5), n = o.n || 4; if (q[0].w === undefined) weigh(q, { w: W }); g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const p = q[Math.floor(q.length * (0.12 + 0.62 * (i + R.range(0.2, 0.8)) / n))], t0 = R.range(0, 0.35), len = W * R.range(0.7, 2.1), e = 1 - Math.exp(-Math.max(0, t - t0) * R.range(1.1, 2)), r = W * R.range(0.075, 0.12), y0 = p.y + W * 0.2, y1 = y0 + W * 0.2 + len * e; if (e <= 0) continue;
      for (const [c, z] of [[o.light || LIGHT, r + (o.edge === undefined ? W * 0.085 : o.edge)], [o.col || BLUE, r]]) { g.fillStyle = c; g.beginPath(); g.moveTo(p.x - z, y0); g.lineTo(p.x - z * 0.72, y1 - r); g.quadraticCurveTo(p.x - z * 1.5, y1 + z * 1.5, p.x, y1 + z * 1.55); g.quadraticCurveTo(p.x + z * 1.5, y1 + z * 1.5, p.x + z * 0.72, y1 - r); g.lineTo(p.x + z, y0); g.closePath(); g.fill(); }
    }
  }

  BT.Stroke = { even, weigh, paint, cross, crossPath, drips, ribbon, COLORS: { BLUE, BLUE_D, BLUE_L, LIGHT } };
})(window.BT = window.BT || {});

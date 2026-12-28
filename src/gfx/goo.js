/* TIC TAC GO: BT.Goo, what has run down through the hole in the page after every boss. Black, and in the black the colors of whoever it was.
     Goo.run(g, [[x, y, w], ..], id, o)   one run of it: along a wall, down from a pipe, over an edge. w how fat it is there; its end is a drop if the last w is a fat one
                                          o.side: which side the light falls on (-1 the left one), o.thin: only the color, without its black edge
     Goo.bands(g, ids, x0, x1, y, o)      a whole lake of it, seen from the side: one band behind the other, every one with a wave of its own. y(i, x): where the i-th begins
     Goo.of(id)                           {body, rim, vein}: the three colors one knows somebody by */
(function (BT) {
  'use strict';
  const I = BT.Ink, INK = '#0e0b14', TAU = Math.PI * 2;
  const SET = { myth: '#0d6a72 #ffc914 #df3d1c', history: '#1f3fa8 #f2b632 #c8102e', biology: '#1f7a3a #c7e02b #ff4f8b', physics: '#3a2c9e #7fe0b5 #e5261f', chemistry: '#6a2bb0 #8be01f #ff7a1a', math: '#7d0f22 #f7d774 #b79ae8', art: '#1f55d6 #e0288a #d9a520', music: '#4d1f6b #e3a21a #e8322e',
    gym: '#f26a1b #ffd91f #1668c9', lunch: '#3f7f6b #e8b21a #cc2a1a', geography: '#0f7fa8 #5fa845 #d4652f', astronomy: '#5a2fd0 #ff3fa0 #ffe28a', literature: '#2c2f78 #ff9a2b #b3122c', drama: '#a50f2d #ff8fa0 #d8f24a', computers: '#0a3cff #35f28a #ff2f6a', principal: '#5d6f68 #e7c58a #d3231b' };
  const of = (id) => { const [body, rim, vein] = (SET[id] || SET.myth).split(' '); return { body, rim, vein }; };
  /* a band as wide as it says along the way, with two round ends. k, c: k times its width and c more. off: shifted to one side, in shares of the width */
  function band(g, q, color, k = 1, c = 0, off = 0, a = 0, b = 1) {
    const n = q.length, i0 = Math.round(a * (n - 1)), i1 = Math.round(b * (n - 1)), L = [], R = []; let nx = 1, ny = 0;
    for (let i = i0; i <= i1; i++) { const p = q[Math.max(0, i - 1)], s = q[Math.min(n - 1, i + 1)], l = Math.hypot(s[0] - p[0], s[1] - p[1]); if (l > 0.01) { nx = -(s[1] - p[1]) / l; ny = (s[0] - p[0]) / l; } const w = Math.max(0.2, q[i][2] * k + c) / 2, x = q[i][0] + nx * q[i][2] * off, y = q[i][1] + ny * q[i][2] * off; L.push([x + nx * w, y + ny * w]); R.push([x - nx * w, y - ny * w]); }
    g.fillStyle = color; g.beginPath(); L.forEach(([x, y]) => g.lineTo(x, y)); const e = L.length - 1, cap = (A, B) => { const x = (A[0] + B[0]) / 2, y = (A[1] + B[1]) / 2, r = Math.hypot(A[0] - B[0], A[1] - B[1]) / 2, t = Math.atan2(A[1] - y, A[0] - x); g.arc(x, y, r, t, t - Math.PI, true); }; cap(L[e], R[e]); for (let i = e; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); cap(R[0], L[0]); g.closePath(); g.fill();
  }
  const way = (pts, step = 3) => I.sample(pts.map(([x, y, w, c]) => ({ x, y, w, c: !!c })), false, step);
  /* mostly black: a thin bright edge on the side the light comes from, one band of his color beside it, one vein in the dark */
  function run(g, pts, id, o = {}) {
    const q = way(pts), C = typeof id === 'string' ? of(id) : id, s = o.side === undefined ? 1 : -o.side, e = o.edge === undefined ? 5 : o.edge; if (!o.thin) band(g, q, INK, 1, e * 2);
    band(g, q, C.rim, 0.62, 0, 0.17 * s, 0, 1); band(g, q, C.body, 0.5, 0, 0.125 * s, 0.01, 0.992); band(g, q, INK, 0.2, 0, -0.03 * s, 0, 0.97); band(g, q, C.vein, 0.13, 0, -0.33 * s, 0.05, 0.9);
  }
  /* the lake, from the far shore to the near one */
  function bands(g, ids, x0, x1, y, o = {}) {
    const step = o.step || 6, low = o.low === undefined ? 60 : o.low, fill = (f, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x0, low); for (let x = x0; x <= x1 + step; x += step) g.lineTo(x, f(x)); g.lineTo(x1 + step, low); g.closePath(); g.fill(); };
    ids.forEach((id, i) => { const C = id ? of(id) : null, f = (x) => y(i, x), t = (o.thick || [3, 9])[0], w = (x) => 0.55 + 0.45 * Math.sin(x * 0.021 + i * 2.1); fill((x) => f(x) - 3.4, INK); if (!C) { fill(f, INK); return; } fill(f, C.rim); fill((x) => f(x) + t * (0.6 + w(x)), C.body); fill((x) => f(x) + (o.thick || [3, 9])[1] * (0.8 + 0.5 * w(x)), INK); });
  }
  BT.Goo = { INK, SET, of, band, way, run, bands };
})(window.BT = window.BT || {});

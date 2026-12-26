/* seven things for the slots and pockets, by the same hand: 100 x 100, 0,0 the middle. THINGS.draw(g, id, asleep). Asleep they keep their shape and lose their colour */
(function () {
  'use strict';
  const M = window.MARKS, F = BT.Figure, NIGHT = { ink: '#120e18', a: '#5d5370', b: '#40374f', hi: '#857a99' };
  const day = (a, b) => ({ ink: M.C.ink, a, b, hi: M.C.gleam });
  const piece = (g, P, col, c, dark) => { g.beginPath(); M.cut(g, P, M.swell(4, 9)); g.fillStyle = c.ink; g.fill(); g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = col; g.fill(); if (dark) { g.save(); g.clip(); g.fillStyle = c.ink; g.beginPath(); for (const p of dark) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); g.restore(); } };
  const tube = (g, q, col, c, o = {}) => F.tube(g, q, col, Object.assign({ w: [4, 8.5], ink: c.ink, round: 1, shade: 0.98 }, o));
  const line = (g, q, col) => F.line(g, q, col, 1);
  const T = {
    eraser(g, s) { const c = s ? NIGHT : day('#ff8fa0', '#1729b4'); g.rotate(-0.5); piece(g, [[-38, -18], [36, -20], [38, 16], [-36, 19]], c.a, c, [[10, 30], [44, -4], [44, 30]]); piece(g, [[-8, -20], [36, -21], [38, 17], [-6, 19]], c.b, c); line(g, [[-30, -4, 2], [-29, -10, 7], [-18, -11, 2]], c.hi); },
    ruler(g, s) { const c = s ? NIGHT : day('#ffc914', '#a06f00'); g.rotate(-0.72); piece(g, [[-44, -15], [44, -16], [44, 14], [-44, 15]], c.a, c); for (let i = 0; i < 6; i++) line(g, [[-34 + i * 14, -15, 6], [-34 + i * 14, i % 2 ? -5 : 1, 4]], c.ink); line(g, [[-38, 8, 2], [-20, 8, 5], [-6, 7, 1]], c.hi); },
    stamp(g, s) { const c = s ? NIGHT : day('#d3231b', '#ff7a1a'); tube(g, [[0, -30, 30], [0, -10, 18], [0, 10, 22]], c.a, c); piece(g, [[-34, 8], [34, 7], [38, 32], [-37, 33]], c.b, c, [[18, 6], [50, 6], [50, 40], [10, 40]]); line(g, [[-7, -34, 1], [-7, -26, 6], [-5, -16, 1]], c.hi); },
    timer(g, s) { const c = s ? NIGHT : day('#fffaf0', '#d3231b'); M.dot(g, 3, 7, 38, 37, c.ink); M.dot(g, 0, 3, 32, 32, c.a); g.save(); g.beginPath(); g.ellipse(0, 3, 32, 32, 0, 0, 7); g.clip(); M.dot(g, -10, -7, 39, 37, c.a); g.restore(); piece(g, [[-7, -42], [8, -43], [8, -31], [-7, -30]], c.b, c); line(g, [[0, 4, 9], [0, -16, 5]], c.ink); line(g, [[0, 4, 9], [14, 10, 4]], c.ink); line(g, [[-24, 2, 1], [-21, -13, 6], [-11, -21, 1]], s ? c.hi : '#cfc6b4'); },
    clip(g, s) { const c = s ? NIGHT : day('#7fe0b5', '#1f7a3a'); g.rotate(0.6); const p = [[-14, 24, 13], [-15, -22, 13], [0, -38, 13], [15, -22, 13], [15, 20, 13], [4, 32, 13], [-3, 20, 13], [-2, -12, 13]]; tube(g, p, c.a, c, { w: [4, 7] }); line(g, [[-15, 10, 1], [-15, -18, 4.5], [-8, -31, 1]], c.hi); },
    candy(g, s) { const c = s ? NIGHT : day('#ff4fa0', '#ffc914'); g.rotate(-0.5); piece(g, [[-22, -4], [-46, -20], [-42, 0], [-46, 19], [-22, 6]], c.b, c); piece(g, [[22, -5], [46, -19], [42, 1], [46, 20], [22, 7]], c.b, c); M.dot(g, 2.5, 4, 29, 26, c.ink); M.dot(g, 0, 0, 23, 21, c.a); line(g, [[-15, 2, 1], [-13, -9, 6.5], [-3, -14, 1]], c.hi); },
    whistle(g, s) { const c = s ? NIGHT : day('#1668c9', '#ffd91f'); g.rotate(-0.25); piece(g, [[-4, -24], [44, -24], [44, -6], [6, -4]], c.a, c); M.dot(g, -9, 10, 34, 32, c.ink); M.dot(g, -12, 6, 28, 26, c.a); M.dot(g, -10, 8, 10, 10, c.ink); line(g, [[-33, 6, 1], [-30, -8, 6], [-19, -14, 1]], c.hi); },
  };
  window.THINGS = { draw(g, id, asleep) { if (T[id]) { g.save(); g.scale(0.9, 0.9); T[id](g, asleep); g.restore(); } }, list: Object.keys(T) };
})();

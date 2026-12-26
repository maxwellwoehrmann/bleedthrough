/* THE FIGHT SCREEN, drawn with marks.js: whoever sits there, the page, one calm panel. SCREEN.draw(g, situation, t) */
(function () {
  'use strict';
  const { clamp, lerp, smooth, rnd } = BT.Ink, F = BT.Figure, M = window.MARKS, S = BT.Stage, T = BT.Type, C = Object.assign({ night: '#120e18', cream: '#fffaf0', paper: '#f7f1e3', shade: '#e4dac3', rule: '#ece4d2', sleep: '#262030', dim: '#574d66', quiet: '#a398ab', press: '#' + (new URLSearchParams(location.search).get('press') || 'fa7414'), pressDeep: '#' + (new URLSearchParams(location.search).get('deep') || '8a3600'), blueDeep: '#0b1470', yellowDeep: '#a06f00', redDeep: '#7d0d0c' }, M.C);
  const text = (g, s, x, y, z, col, align = 'left') => T.text(g, String(s), x, y, z, col, { align, dry: false }), wide = (s, z) => T.width(String(s), z), num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  /* a polygon in one colour. Corners stay corners */
  const poly = (g, P, col) => { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = col; g.fill(); };
  const swell = M.swell(2, 4.6);

  // ------------------------------------------------------------------ the page
  const PAGE = 372;      // of the 400 the paper is wide
  /* 0,0 is the middle of square 0,0 and a square is 100 wide */
  function squares(g, n) { S.page(g); const z = PAGE / n; g.translate(-PAGE / 2, -PAGE / 2 + 8); g.scale(z / 100, z / 100); g.translate(50, 50); }
  function paper(g, n) {
    S.page(g); const H = S.view.pageH / 2, W = 200, sheet = [[-W, -H + 3], [W - 3, -H], [W, H - 4], [W - 14, H], [-W + 4, H - 2]];
    poly(g, sheet.map(([x, y]) => [x + (x > 0 ? 7 : 3), y + (y > 0 ? 9 : 3)]), C.ink); poly(g, sheet.map(([x, y]) => [x + (x > 0 ? 3.5 : 0), y + (y > 0 ? 5 : 0)]), C.shade);
    g.beginPath(); M.cut(g, sheet, M.swell(1.6, 3.4)); g.fillStyle = C.ink; g.fill(); poly(g, sheet, C.paper); poly(g, [[W, H - 4], [W - 14, H], [W - 12, H - 13]], C.shade);
  }
  /* the pen that drew the people, held loosely: every line begins as a point, leans on itself once and leaves as a point */
  function grid(g, n, col = C.ink) {
    const a = -50, b = n * 100 - 50, w = lerp(4.4, 6.2, (n - 3) / 4), over = lerp(3, 8, (n - 3) / 4); for (let i = 1; i < n; i++) { const m = i * 100 - 50, j = (i % 2 ? 1 : -1) * 0.9, h = lerp(0.3, 0.7, (i * 0.37) % 1), at = lerp(a, b, h); F.line(g, [[m - j, a - over, 1.2], [m, a + 40, w * 0.8], [m + j, at, w * 1.12], [m - j * 0.6, b - 40, w * 0.86], [m + j, b + over, 1.2]], col, 1); F.line(g, [[a - over, m + j, 1.2], [a + 40, m, w * 0.86], [at, m - j, w * 1.12], [b - 40, m + j * 0.6, w * 0.8], [b + over, m - j, 1.2]], col, 1); }
  }
  const each = (n, f) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) f(c, r, r * n + c); }, move = (g, c, r, f) => { g.save(); g.translate(c * 100, r * 100); f(); g.restore(); };
  /* paper, soaked squares and lines change once a turn, so they are one picture */
  let sheet = null, was = '';
  function bare(g, q, n, wet, seed) {
    const v = S.view, key = [n, q.wet, !!q.lines, v.W, v.H, v.dpr, v.desk].join(); if (key !== was) { was = key; sheet = sheet || document.createElement('canvas'); sheet.width = Math.round(v.W * v.dpr); sheet.height = Math.round(v.H * v.dpr); const p = sheet.getContext('2d'); paper(p, n); squares(p, n); each(n, (c, r) => move(p, c, r, () => M.soak(p, wet(c, r), { seed: seed(c, r), calm: !!q.lines }))); grid(p, n, q.lines ? M.CALM.grid : C.ink); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet, 0, 0);
  }
  function page(g, q, t) {
    const n = q.n, at = (c, r) => q.page[r * n + c], wet = (c, r) => +q.wet[r * n + c] || 0, seed = (c, r) => r * 7 + c * 3, on = new Map(); (q.lines || []).forEach((l) => { for (let i = 0; i < l.n; i++) { const k = (l.y + l.dy * i) * n + l.x + l.dx * i; if (!on.has(k)) on.set(k, i); } });
    bare(g, q, n, wet, seed); squares(g, n);
    if (q.lines) M.ready(g, q.lines, { t, wet, seed });
    each(n, (c, r, k) => { const m = at(c, r), v = (r * 3 + c * 2 + (q.shift || 0)) % 5; if (m === '.') return; const calm = !!q.lines && !on.has(k); move(g, c, r, () => { if (m === '?') M.redPencil(g, { t: t + c, wet: wet(c, r), seed: seed(c, r) }); else if (m === 'O') M.still(g, 'O', { v, calm }); else if (m === '@') M.still(g, 'over', { v }); else if (on.has(k)) M.lit(g, { v, wet: wet(c, r), t: t, i: on.get(k) }); else M.still(g, 'X', { v, wet: wet(c, r), calm }); }); });
  }

  // ------------------------------------------------------------------ the people
  const mind = { mood: 'idle', moodT: 3, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 190 }, lift: 0, beat: 0, load: 0, cross: 0, flood: 1, calm: false };
  function people(g, q, t) { const sc = BT.Scenes[q.id], boss = q.form === 'boss', s = Object.assign({}, mind, q.mind); S.scene(g); (boss ? sc.world : sc.classroom).call(sc, g, t, s); S.scene(g); (boss ? sc.boss : sc.student).call(sc, g, t, s); }
  /* the desk: one black shape from their side to the end of the panel. Nothing of the room looks out beside the page */
  function desk(g) { S.screen(g); const v = S.view; poly(g, [[-20, v.desk + 5], [v.W * 0.55, v.desk + 1], [v.W + 20, v.desk + 4], [v.W + 20, v.H + 20], [-20, v.H + 20]], C.night); }
  function hand(g, q, t) { const sc = BT.Scenes[q.id], s = Object.assign({}, mind, q.mind); S.scene(g); (q.form === 'boss' ? sc.bossHand : sc.studentHand).call(sc, g, t, s); }

  // ------------------------------------------------------------------ what lies in the panel: signs, like the ones these people hold up
  /* a sign: one flat colour, a hard edge below it, a thin line inside. a little crooked, never twice the same */
  function sign(g, x, y, w, h, col, deep, o = {}) {
    const k = o.k || 1, P = [[x + 1 * k, y + 1], [x + w - 1, y - 1 * k], [x + w + 1 * k, y + h - 1], [x - 1, y + h + 1 * k]]; poly(g, P.map((p) => [p[0] + 1.5, p[1] + (o.drop === undefined ? 5 : o.drop)]), deep); poly(g, P, col);
    if (o.line) { g.beginPath(); const i = 4.2; [[x + i + k, y + i + 1], [x + w - i - 1, y + i - k], [x + w - i + k, y + h - i - 1], [x + i - 1, y + h - i + k]].forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.lineWidth = 1.8; g.strokeStyle = o.line; g.stroke(); }
  }
  /* fat, like an O */
  function heart(g, x, y, z, n) {
    g.save(); g.translate(x, y); g.scale(z / 100, z / 100); const p = new Path2D('M0 46 C-20 32 -52 10 -50 -16 C-49 -38 -30 -46 -16 -42 C-6 -39 -1 -32 1 -24 C6 -36 16 -45 30 -43 C46 -40 53 -25 50 -9 C46 14 20 30 0 46Z');
    g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = C.cream; g.stroke(p); g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(p); g.fillStyle = C.red; g.fill(p); g.save(); g.clip(p); g.fillStyle = C.ink; g.fill(new Path2D('M56 -34 C44 6 14 22 -22 28 L0 60 L70 40Z')); g.restore();
    F.line(g, [[-39, -10, 1], [-37, -25, 7], [-26, -33, 5], [-19, -34, 1]], C.gleam, 1); g.restore(); text(g, n, x, y - z * 0.045, Math.round(z * 0.42), C.cream, 'center');
  }
  const box = (g, r, label, n, col, deep, on) => {
    if (on) { const w = wide(label, 12) + 16; poly(g, [[r.x + 6, r.y + 3], [r.x + 8, r.y - 13], [r.x + 6 + w, r.y - 14], [r.x + 10 + w, r.y + 3]], col); }
    sign(g, r.x, r.y, r.w, r.h, on ? col : C.sleep, on ? deep : '#1b1623', { k: r.k, line: on ? 'rgba(255,250,240,.92)' : null, drop: on ? 5 : 4 }); if (!on) { text(g, label, r.x + r.w / 2, r.y + r.h / 2 + 1, Math.min(19, r.h * 0.38), C.dim, 'center'); return; }
    let z = r.h * 0.96; while (wide(num(n), z) > r.w - 20) z--; text(g, num(n), r.x + r.w / 2, r.y + r.h * 0.53, z, C.cream, 'center'); text(g, label, r.x + 14, r.y - 4, 12, C.cream);
  };
  function panel(g, q, t) {
    S.screen(g); const v = S.view, W = v.W, H = v.H, low = H < 740, y0 = v.stripY, on = !!q.lines, pad = 12;
    
    const h1 = low ? 40 : 54, h2 = low ? 39 : 53, g1 = low ? 8 : 11, y1 = y0 + (low ? 10 : 14), y2 = y1 + h1 + g1, y3 = y2 + h2 + (low ? 9 : 13), hz = low ? 46 : 60;
    heart(g, pad + hz * 0.52, y1 + h1 / 2 + 2, hz, q.hearts);
    const x1 = pad + hz + 16, gap = low ? 26 : 30, bw = (W - pad - x1 - gap) / 2; box(g, { x: x1, y: y1, w: bw, h: h1, k: 1.4 }, 'INK', q.ink, C.blue, C.blueDeep, on); box(g, { x: x1 + bw + gap, y: y1, w: bw, h: h1, k: -1.2 }, 'PRESS', q.press, C.press, C.pressDeep, on);
    g.save(); g.translate(x1 + bw + gap / 2, y1 + h1 / 2 + 1); const k = low ? 0.24 : 0.28; g.scale(k, k); for (const [a, b] of [[1, 1], [-1, 1]]) poly(g, [[-38 * a - 9, -38 * b + 9 * a], [-38 * a + 9, -38 * b - 9 * a], [38 * a + 13, 38 * b - 13 * a], [38 * a - 13, 38 * b + 13 * a]], on ? C.cream : C.dim); g.restore();
    const wH = (W - pad * 2) * 0.32, r1 = { x: pad, y: y2, w: wH, h: h2 }, r2 = { x: pad + wH + 10, y: y2, w: W - pad * 2 - wH - 10, h: h2 };
    sign(g, r1.x, r1.y, r1.w, r1.h, on ? C.cream : C.sleep, on ? '#8e8399' : '#1b1623', { k: -1.2, drop: on ? 5 : 4 }); if (on) { text(g, 'HOLD', r1.x + r1.w / 2, r1.y + h2 * 0.3, low ? 17 : 21, C.ink, 'center'); text(g, q.risk, r1.x + r1.w / 2, r1.y + h2 * 0.73, low ? 16 : 20, C.red, 'center'); } else text(g, 'HOLD', r1.x + r1.w / 2, r1.y + h2 / 2 + 1, 17, C.dim, 'center');
    if (on) { const b = 1 + 0.012 * Math.sin(t * 7); g.save(); g.translate(r2.x + r2.w / 2, r2.y + h2 / 2); g.scale(b, b); g.translate(-r2.x - r2.w / 2, -r2.y - h2 / 2); sign(g, r2.x, r2.y, r2.w, r2.h, C.yellow, C.yellowDeep, { k: 1.6, drop: 6 }); const s1 = 'GO!', s2 = num(q.go); let z1 = h2 * 0.62, z2 = h2 * 0.8; while (wide(s1, z1) + wide(s2, z2) + 14 > r2.w - 26) { z1 *= 0.97; z2 *= 0.97; } const w = wide(s1, z1) + wide(s2, z2) + 14, x = r2.x + r2.w / 2 - w / 2; F.line(g, [[r2.x + 10, r2.y + h2 * 0.4, 1], [r2.x + 11, r2.y + 11, 4.6], [r2.x + 18, r2.y + 7.5, 4.6], [r2.x + 40, r2.y + 7, 1]], C.gleam, 1); text(g, s1, x, r2.y + h2 * 0.53, z1, C.ink); text(g, s2, x + wide(s1, z1) + 14, r2.y + h2 * 0.53, z2, C.ink); g.restore(); }
    else { sign(g, r2.x, r2.y, r2.w, r2.h, C.sleep, '#1b1623', { k: 1.4, drop: 4 }); text(g, 'GO!', r2.x + r2.w / 2, r2.y + h2 / 2 + 1, low ? 22 : 27, C.dim, 'center'); }
    const zs = low ? 23 : 30, all = zs * 7 + 9 * 4 + 9 + 26, x0 = (W - all) / 2; for (let i = 0; i < 7; i++) { const p = i > 4, x = x0 + i * (zs + 9) + (p ? 17 : 0), it = (p ? q.pockets : q.slots)[p ? i - 5 : i]; slot(g, x, y3, zs, p, it); }
  }
  /* five slots, two pockets. Empty: a dent in the dark, no more */
  function slot(g, x, y, z, pocket, it) {
    g.beginPath(); if (pocket) { g.moveTo(x, y + 3); g.lineTo(x + z, y + 1); g.lineTo(x + z - 1, y + z * 0.62); g.quadraticCurveTo(x + z * 0.86, y + z, x + z / 2, y + z); g.quadraticCurveTo(x + z * 0.14, y + z, x + 1, y + z * 0.62); } else { g.moveTo(x + 1, y); g.lineTo(x + z, y + 1); g.lineTo(x + z - 1, y + z); g.lineTo(x, y + z - 1); } g.closePath(); g.fillStyle = '#1d1826'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#39314a'; g.stroke();
    if (it && window.THINGS) { g.save(); g.translate(x + z / 2, y + z / 2); g.scale(z / 100, z / 100); window.THINGS.draw(g, it.id || it, !it.on); g.restore(); }
  }
  /* their health: a fat red limb that gets shorter. Yellow is what GO! would take */
  function head(g, q) {
    S.screen(g); const W = S.view.W, y = S.view.safe.top + S.view.top - S.view.safe.top - 24; poly(g, [[-20, -20], [W + 20, -20], [W + 20, S.view.top - 1], [W * 0.62, S.view.top + 2], [-20, S.view.top - 3]], C.night); let z = 25; while (wide(q.name, z) > W * 0.44) z--; text(g, q.name, 13, y, z, C.cream); const s = num(q.hp), ws = wide(s, 20), x = 13 + wide(q.name, z) + 14, w = W - 13 - ws - 10 - x, h = 15, u = q.hp / q.max, go = q.lines ? Math.min(q.hp, q.go) / q.max : 0;
    const bar = (a, b, c, d) => { g.save(); g.beginPath(); g.roundRect(x, y - h / 2, w, h, h / 2); g.clip(); g.fillStyle = c; g.beginPath(); g.moveTo(x + w * a - (a ? 3 : 0), y - h); g.lineTo(x + w * b + (b < 1 ? 3 : 0), y - h); g.lineTo(x + w * b - (b < 1 ? 3 : 0), y + h); g.lineTo(x + w * a - (a ? 9 : 0), y + h); g.closePath(); g.fill(); if (d) { g.fillStyle = d; g.save(); g.clip(); g.fillRect(x, y + h * 0.2, w, h); g.restore(); } g.restore(); };
    bar(0, 1, '#332b3f'); if (u > 0) bar(0, u, C.red, C.redDeep); if (go) bar(u - go, u, C.yellow, C.yellowDeep); F.line(g, [[x + 6, y - 3.2, 1], [x + 13, y - 3.6, 3.2], [x + Math.min(40, w * u * 0.5), y - 3.6, 1]], C.cream, 1); text(g, s, W - 13, y, 20, C.cream, 'right');
  }

  function draw(g, q, t = 0) { BT.Ink.boil = 0; S.screen(g); g.fillStyle = C.night; g.fillRect(-20, -20, S.view.W + 40, S.view.H + 40); people(g, q, t); desk(g); page(g, q, t); hand(g, q, t); panel(g, q, t); head(g, q); }

  // ------------------------------------------------------------------ four moments
  const board = (s) => s.replace(/\s+/g, '');
  const SITUATIONS = {
    1: { id: 'math', form: 'class', name: 'CAL', hp: 120, max: 150, n: 3, hearts: 12, page: board('.O. .XO X..'), wet: board('... ... 111'), slots: [], pockets: [], shift: 1 },
    2: { id: 'history', form: 'boss', name: 'NAPOLEON', hp: 640, max: 900, n: 4, hearts: 9, page: board('...O X.X. OX.. XOXO'), wet: board('.... 0.21 .2.3 11..'), lines: [{ x: 0, y: 1, dx: 1, dy: 1, n: 3 }, { x: 0, y: 3, dx: 1, dy: -1, n: 3 }], ink: 130, press: 2, go: 260, risk: '1 in 4', slots: ['eraser', 'ruler'], pockets: ['candy'] },
    3: { id: 'art', form: 'class', name: 'DOT', hp: 210, max: 260, n: 4, hearts: 7, page: board('..?X .XO. XX@. O.?.'), wet: board('.... .1.. 121. ....'), slots: ['eraser'], pockets: ['candy'] },
    4: { id: 'principal', form: 'boss', name: 'PRINCIPAL PAYNE', hp: 3150, max: 4200, n: 7, hearts: 5, page: board('......O ..XOOX. O.X.X.X .O.X.O. ..XO..O OX...X. X.X.O..'), wet: board('....... ..1.... ..213.. ..1321. .121... .1...1. .......'), lines: [{ x: 0, y: 6, dx: 1, dy: -1, n: 6 }], ink: 150, press: 12, go: 1800, risk: '1 in 3', slots: ['eraser', 'ruler', 'stamp', 'timer', 'clip'], pockets: ['candy', 'whistle'] },
  };
  window.SCREEN = { draw, SITUATIONS, C, squares, paper, grid, sign, heart, async load(q) { if (!(BT.Scenes && BT.Scenes[q.id])) await new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'eng/subjects/' + q.id + '.js'; e.onload = ok; e.onerror = no; document.head.append(e); }); BT.Scenes[q.id].build(); } };
})();

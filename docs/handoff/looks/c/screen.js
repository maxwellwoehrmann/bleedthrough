/* THE FIGHT SCREEN, in the ink of the cover. Asleep it is night down here. When something is lit the cover slides in under INK × PRESS and GO!: yellow, blue, black. Yellow is nowhere else.
   BT.Screen.draw(g, S, t)     .check(S) -> what the rules say about this page: lines, threats, INK x PRESS     .layout(W, H) -> where everything is
     S: { id, form, name, hp, max, heart,    n, cells: ['X.oO', ..] (o: in red pencil), soak: ['0123', ..], over: [[r, c], ..] (an O that lies on one of your X's: an O in cells as well), seed,
          lit: [{ r, c, n, dir }, ..] (left out: nothing is, and the panel sleeps), ink, press, risk: '1 in 4',    slots: [{ id, up: it matters now }], pockets: [..], mood, look: [x, y] in the scene } */
(function (BT) {
  'use strict';
  const { Stage, Type, M12: M } = BT, { clamp, lerp, TAU } = BT.Ink, C = Object.assign({}, M.C, { sleep: '#2b2536', dream: '#54495f', quiet: '#8f8699', card: '#fffaf0' }), { min, max, round, sin, cos } = Math;
  const cache = new Map(), keep = (k, f) => { let q = cache.get(k); if (!q) cache.set(k, q = f()); return q; }, fill = (g, p, col, rule) => { g.fillStyle = col; rule ? g.fill(p, rule) : g.fill(p); };
  const text = (g, s, x, y, z, col, align = 'left') => { g.font = `${z}px Display`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y + z * 0.355); }, wide = (g, s, z) => { g.font = `${z}px Display`; return g.measureText(s).width; };
  const num = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  /* a piece of card, cut by hand: no side is quite straight and no two are parallel. d: how the four corners are off, in pixels */
  const card = (x, y, w, h, d = [0, 0, 0, 0, 0, 0, 0, 0], ink = [1.4, 5]) => keep(['card', x, y, w, h, d, ink].join(), () => M.cut([[x + d[0], y + d[1], 1], [x + w * 0.52, y + (d[1] + d[3]) / 2 - 0.8, 0], [x + w + d[2], y + d[3], 1], [x + w + d[4], y + h + d[5], 1], [x + w * 0.45, y + h + (d[5] + d[7]) / 2 + 0.8, 0], [x + d[6], y + h + d[7], 1]].map(([a, b, c]) => ({ x: a, y: b, w: 0, c: !!c })), ink, 1.1, 1, 3));
  const lay = (g, p, col, ink = C.ink) => { fill(g, p.out, ink); fill(g, p.inn, col); };

  // ---------------------------------------------------------------- where things are
  function layout(W, H) {
    const tall = H >= 740, top = tall ? 48 : 42, panel = tall ? 172 : 138, mt = tall ? 24 : 18, mb = 9, grid = round(min(W - 26, H - top - panel - mt - mb - (tall ? 232 : 146))), desk = H - panel - mb - grid - mt;
    return { W, H, tall, top, panel, grid, desk, x0: round((W - grid) / 2), y0: desk + mt, py: H - panel };
  }
  function stage(L) {      // the scenes ask the stage where the desk is
    const v = Stage.view, s = max((L.desk - L.top + 16) / 372, L.W / 780), p = (L.W - 12) / 400; Object.assign(v, { top: L.top, desk: L.desk, s, p, strip: L.panel, stripY: L.py, pageH: (L.py - L.desk) / p, pageY: (L.py + L.desk) / 2, l: -L.W / 2 / s, r: L.W / 2 / s, t: (L.top - L.desk) / s, b: (L.H - L.desk) / s });
  }

  // ---------------------------------------------------------------- them
  function face(g, S, t, L) {
    const sc = BT.Scenes[S.id], boss = S.form === 'boss', P = boss ? [sc.world, sc.boss] : [sc.classroom, sc.student], q = S.look || [0, 190]; S.s = S.s || { mood: S.mood || 'idle', moodT: 3, enraged: 0, hp: S.hp / S.max, hurt: 0, talk: 0, look: { x: q[0], y: q[1] }, lift: 0, beat: 0, load: 0, cross: 0, flood: boss ? 1 : 0, calm: false };
    g.save(); g.beginPath(); g.rect(0, 0, L.W, L.desk + 40); g.clip(); Stage.scene(g); P[0].call(sc, g, t, S.s); Stage.scene(g); P[1].call(sc, g, t, S.s); g.restore(); Stage.screen(g);
  }
  function hand(g, S, t) { const sc = BT.Scenes[S.id], f = S.form === 'boss' ? sc.bossHand : sc.studentHand; g.save(); Stage.scene(g); f.call(sc, g, t, S.s); g.restore(); Stage.screen(g); }

  /* name, health and number are one thing: a red bar with their name on it. What GO! would take of it is yellow already */
  function head(g, S, L, take) {
    fill(g, keep('head' + L.W + L.top, () => M.flat([[-2, -2], [L.W + 2, -2], [L.W + 2, L.top - 3], [L.W * 0.6, L.top - 1], [-2, L.top + 2]].map(([x, y]) => ({ x, y, w: 0, c: true })))), C.ink);
    const x = 9, y = L.tall ? 9 : 7, w = L.W - 18, h = L.top - y - 10, z = round(h * 0.72), base = y + h / 2, all = card(x, y, w, h, [2, 0, 0, 1, -3, 0, -1, -1], [0, 0]), bar = w - wide(g, num(S.max), z) - 24, u = clamp(S.hp / S.max), v = clamp((S.hp - take) / S.max);      // the number has a place of its own at the end
    const part = (a, b, col, name) => { g.save(); g.beginPath(); const k = 5, l = a ? x + bar * a : x - 9, r = x + bar * b; g.moveTo(l + (a ? k : 0), y - 4); g.lineTo(r + k, y - 4); g.lineTo(r - k, y + h + 4); g.lineTo(l - (a ? k : 0), y + h + 4); g.closePath(); g.clip(); g.clip(all.inn); g.fillStyle = col; g.fillRect(0, 0, L.W, L.top + 10); text(g, S.name, x + 11, base, z, name); g.restore(); };
    fill(g, all.inn, '#37303f'); text(g, S.name, x + 11, base, z, C.quiet); text(g, num(S.hp), x + w - 11, base, z, C.card, 'right'); if (u > 0) part(0, u, C.red, C.card); if (take) part(v, u, C.yellow, C.ink);
  }

  // ---------------------------------------------------------------- the page
  const LINE = [0, 0, 0, 7, 6, 5, 4.4, 4];
  const DIR = { 0: [0, 1], 90: [1, 0], 45: [1, 1], 135: [1, -1] }, wetAt = (S, r, c) => +((S.soak || [])[r] || '')[c] || 0, handAt = (S, r, c) => (r * 3 + c * 2 + (S.seed || 0)) % 5, seedAt = (r, c) => r * 7 + c * 3;
  function squares(g, S, L) { const { x0, y0, grid } = L, z = grid / S.n, at = (r, c, f) => { g.save(); g.translate(x0 + (c + 0.5) * z, y0 + (r + 0.5) * z); g.scale(z / 100, z / 100); f({ px: z, v: handAt(S, r, c) }); g.restore(); }; return { at, each: (f) => { for (let r = 0; r < S.n; r++) for (let c = 0; c < S.n; c++) f(r, c, S.cells[r][c]); } }; }
  /* which squares are in a line that is lit, and in how many */
  function burning(S) { const on = new Map(); (S.lit || []).forEach((l) => { const [dr, dc] = DIR[l.dir]; for (let k = 0; k < l.n; k++) { const q = l.r + dr * k + ',' + (l.c + dc * k); on.set(q, (on.get(q) || 0) + 1); } }); return on; }
  /* everything that lies still: painted once, and again when something on the page has changed */
  function still(g, S, L) {
    const { W, x0, y0, grid, desk, py } = L, n = S.n, z = grid / n, on = burning(S), { at, each } = squares(g, S, L), hit = new Set((S.over || []).map((q) => q.join()));
    g.fillStyle = C.ink; g.fillRect(-2, desk - 1.5, W + 4, py - desk + 30); const sheet = card(6, desk + 1, W - 13, py - desk + 24, [1, 0, -1, 2, 0, 0, 0, 0], [1.6, 4]); fill(g, sheet.out, C.ink); fill(g, sheet.inn, C.cream);
    each((r, c, m) => { const k = wetAt(S, r, c); if (m === 'o') at(r, c, () => M.alarm(g, { v: r + c, t: 0.6 })); if (k) at(r, c, () => M.soak(g, k, { seed: seedAt(r, c) })); });
    const w = LINE[n], e = 7; for (let i = 1; i < n; i++) for (const up of [0, 1]) { const m = z * i, j = ((i * 5 + up * 3) % 4 - 1.5) * 0.9, q = [[-e, j, 0.5], [grid * 0.05, j * 0.6, w * 0.6], [grid * 0.2, j * 0.2, w], [grid * 0.5, -j, w * 1.12], [grid * 0.8, j * 0.3, w], [grid * 0.95, j * 0.5, w * 0.55], [grid + e, -j * 0.6, 0.5]]; fill(g, M.sliver(q.map(([a, b, d]) => (up ? { x: x0 + m + b, y: y0 + a, w: d, c: false } : { x: x0 + a, y: y0 + m + b, w: d, c: false })), 3), C.ink); }
    each((r, c, m) => { const q = r + ',' + c; if (hit.has(q)) return; if (m === 'O') at(r, c, (o) => M.O(g, o)); else if (m === 'X' && !on.has(q)) at(r, c, (o) => M.X(g, { ...o, wet: wetAt(S, r, c) })); }); (S.over || []).forEach(([r, c]) => at(r, c, (o) => M.over(g, o)));
    if (!on.size) return;      // the lamp swings over to what is lit, and the rest of the page has its evening. Ink stays ink
    g.save(); g.clip(sheet.inn); g.globalCompositeOperation = 'multiply'; g.fillStyle = C.dusk; g.fillRect(0, desk, W, py - desk); g.restore();
    S.lit.forEach((l, i) => { const [dr, dc] = DIR[l.dir], soak = Array.from({ length: l.n }, (_, k) => [wetAt(S, l.r + dr * k, l.c + dc * k), seedAt(l.r + dr * k, l.c + dc * k)]); at(l.r, l.c, () => M.ready(g, l.n, { dir: l.dir, seed: i, soak, px: z })); });
  }
  let pic = null, was = '';
  function page(g, S, t, L) {
    const d = Stage.view.dpr, y = L.desk - 4, key = JSON.stringify([S.n, S.cells, S.soak, S.over, S.lit, S.seed, L.W, L.H, d]); if (key !== was || !pic) { was = key; pic = pic || document.createElement('canvas'); pic.width = Math.ceil(L.W * d); pic.height = Math.ceil((L.py + 26 - y) * d); const q = pic.getContext('2d'); q.setTransform(d, 0, 0, d, 0, -y * d); still(q, S, L); }
    g.drawImage(pic, 0, y, pic.width / d, pic.height / d); const { at, each } = squares(g, S, L), on = burning(S);
    each((r, c, m) => { const q = r + ',' + c; if (m === 'o') at(r, c, (o) => M.redPencil(g, { ...o, t: t + r * 0.1 })); if (m === 'X' && on.has(q)) at(r, c, (o) => M.lit(g, { ...o, t: t + (r + c) * 0.09, twice: on.get(q) > 1 })); });
  }

  // ---------------------------------------------------------------- the panel
  const HEART = '0,46! -18,30 -40,10 -47,-14 -36,-37 -15,-39 0,-23! 14,-41 36,-39 47,-16 41,8 20,29';
  function heart(g, x, y, z, n, dark) {
    const p = keep('heart', () => ({ ...M.cut(HEART, [3, 11], 1.1), dark: M.flat('60,-40! 46,-24! 40,-2 26,15 6,33! -12,42! 0,64! 60,50!'), shine: M.sliver('-36,-10,.6 -33,-24,5.4 -20,-31,.6') })); g.save(); g.translate(x, y); g.scale(z / 100, z / 100); if (dark) { g.lineJoin = 'miter'; g.miterLimit = 3; g.lineWidth = 8; g.strokeStyle = C.card; g.stroke(p.out); } fill(g, p.out, C.ink); fill(g, p.inn, C.red); g.save(); g.clip(p.out); fill(g, p.dark, C.ink); g.restore(); fill(g, p.shine, C.rose); g.restore();
    const s = z * (String(n).length > 1 ? 0.42 : 0.52); text(g, n, x - z * 0.02, y - z * 0.03, s, C.card, 'center');
  }
  /* the letters of the cover, to the point */
  const SHOUT = ['M161.04 577A63.94 63.94 0 1 1 154.61 549.06L97.1 549.06L97.1 549.06A27.66 27.66 0 0 0 97.1 604.94L97.1 577Z', 'M299.71 577A63.3 63.3 0 0 1 171.84 577A63.3 63.3 0 0 1 299.71 577ZM263.71 577A27.66 27.66 0 0 0 207.84 577A27.66 27.66 0 0 0 263.71 577Z', 'M314.83 514L350.83 514L350.83 586L314.83 586ZM353.35 619.48A20.31 20.31 0 0 1 312.31 619.48A20.31 20.31 0 0 1 353.35 619.48Z'];
  const shout = (g, x, y, w, col) => { g.save(); g.translate(x, y); g.scale(w / 320, w / 320); g.translate(-193, -577); g.fillStyle = col; SHOUT.forEach((d) => g.fill(keep(d, () => new Path2D(d)))); g.restore(); };
  /* a circle cut out with scissors */
  const disc = (x, y, r, a = 0) => keep(['disc', x, y, r, a].join(), () => { const p = []; for (let i = 0; i < 14; i++) { const q = i / 14 * TAU + a, k = r * (1 + 0.012 * cos(3 * q + a) + 0.008 * cos(5 * q)); p.push({ x: x + cos(q) * k, y: y + sin(q) * k, w: 0, c: false }); } return M.flat(p, 3); });
  const moved = (x, y, r, a = 0) => { const p = new Path2D(); p.addPath(disc(0, 0, 100, a), new DOMMatrix([r / 100, 0, 0, r / 100, x, y])); return p; };

  function panel(g, S, t, L) {
    const { W, H, py, tall } = L, on = !!(S.lit && S.lit.length), top = keep(['pan', W, H, py].join(), () => M.flat([[-3, py + 1], [W * 0.3, py - 2], [W * 0.62, py + 1.5], [W + 3, py - 3], [W + 3, H + 3], [-3, H + 3]].map(([x, y]) => ({ x, y, w: 0, c: true })))), beat = 0.5 - 0.5 * cos(t * TAU * 1.1);
    g.save(); g.translate(0, -3); fill(g, top, C.ink); g.restore(); fill(g, top, on ? C.yellow : C.ink);
    const m = 10, R = tall ? 66 : 52, dx = W - R - 11, dy = py + (tall ? 12 : 8) + R, right = dx - R - 12, a = py + (tall ? 13 : 9), h = tall ? 60 : 48, wp = round((right - m - 24) * 0.41), wi = right - m - 24 - wp, xp = right - wp;
    const box = (x, w, word, n, col, cut) => {
      const p = card(x, a, w, h, cut, [1.4, 5]); if (!on) { fill(g, p.inn, C.sleep); text(g, word, x + w / 2, a + h / 2, tall ? 17 : 15, C.dream, 'center'); return; }
      lay(g, p, col); text(g, word, x + 9, a + (tall ? 13 : 11), tall ? 13 : 12, C.card); let z = tall ? 44 : 34; const s = num(n); while (wide(g, s, z) > w - 16) z--; text(g, s, x + w - 8, a + h - (tall ? 23 : 18), z, C.card, 'right');
    };
    box(m, wi, 'INK', S.ink, C.blue, [0, 2, 1, -1, -1, 1, 2, -1]); box(xp, wp, 'PRESS', S.press, C.ink, [1, -1, -1, 2, 1, -1, -1, 1]);
    g.save(); g.translate(m + wi + 12.5, a + h / 2 + 1); g.scale(0.23, 0.23); M.X(g, { v: 3, px: 120, solid: on ? C.ink : C.sleep }); g.restore();
    // hold, and what you may lose
    const b = a + h + (tall ? 10 : 7), hh = tall ? 42 : 36, zh = tall ? 50 : 42, xh = m + zh + 6, wh = right - xh; heart(g, m + zh / 2 - 1, b + hh / 2, on ? zh : zh * 0.94, S.heart, !on);
    const p = card(xh, b, wh, hh, [1, 0, 0, 1, -1, 0, 0, 1], [1.4, 5]), zz = tall ? 23 : 20; if (on) { lay(g, p, C.card); const w1 = wide(g, 'HOLD', zz); text(g, 'HOLD', xh + 10, b + hh / 2, zz, C.ink); const zr = min(zz - 4, (wh - w1 - hh - 26) / wide(g, S.risk, 100) * 100), wr = wide(g, S.risk, zr); text(g, S.risk, xh + wh - 9, b + hh / 2 + 0.5, zr, C.red, 'right'); g.save(); g.translate(xh + wh - 9 - wr - hh * 0.5, b + hh / 2 - 0.5); g.scale(hh * 0.0069, hh * 0.0069); M.over(g, { v: 0, px: 60 }); g.restore(); } else { fill(g, p.inn, C.sleep); text(g, 'HOLD', xh + wh / 2, b + hh / 2, zz - 5, C.dream, 'center'); }
    // GO!, the disc of the cover
    const r = R * (on ? 1 + 0.025 * beat : 0.96), d = R * (0.07 + 0.022 * beat) * (on ? 1 : 0); if (on) { fill(g, moved(dx - d, dy - d, r), C.blue); fill(g, moved(dx + d, dy + d, r, 0.4), C.red); g.save(); g.clip(moved(dx - d, dy - d, r)); fill(g, moved(dx + d, dy + d, r, 0.4), C.ink); g.restore(); const s = num(S.ink * S.press), w0 = R * 1.36; shout(g, dx, dy - R * 0.27, w0, C.yellow); let z = R * 0.62; while (wide(g, s, z) > R * 1.38) z--; text(g, s, dx, dy + R * 0.42, z, C.card, 'center'); }
    else { fill(g, disc(dx, dy, r), C.sleep); shout(g, dx, dy, R * 1.36, C.ink); }
    // what you carry
    const y = b + hh + (tall ? 10 : 7), hs = H - y - (tall ? 9 : 6), n = 7, gap = 5, ws = min(hs, (right - m - gap * 7) / 7); if (on) { const q = card(-6, y - 5, right + 8, H - y + 14, [0, 0, 0, 2, 8, 0, 0, 0], [0, 0]); fill(g, q.inn, C.ink); }
    for (let i = 0; i < n; i++) { const x = m + i * (ws + gap) + (i > 4 ? gap * 1.5 : 0), it = i < 5 ? (S.slots || [])[i] : (S.pockets || [])[i - 5], up = it && it.up, yy = y + (hs - ws) / 2 - (up ? 3 : 0); slot(g, x, yy, ws, i > 4, it, on, t); }
  }
  function slot(g, x, y, w, pocket, it, on, t) {
    const p = keep(['slot', x, y, w, pocket].join(), () => (pocket ? M.flat([[x, y, 1], [x + w, y + 1, 1], [x + w - 0.5, y + w * 0.62, 0], [x + w / 2, y + w, 1], [x + 0.5, y + w * 0.62, 0]].map(([a, b, c]) => ({ x: a, y: b, w: 0, c: !!c }))) : card(x, y, w, w, [0, 1, 0, 0, -1, 0, 1, 0], [0, 0]).inn));
    fill(g, p, it && it.up ? C.yellow : C.sleep); if (pocket) { g.fillStyle = C.ink; g.fillRect(x - 1, y + w * 0.17, w + 2, 1.6); } if (!it) return;
    g.save(); g.translate(x + w / 2, y + w / 2); g.scale(w / 100, w / 100); if (!it.up) g.globalAlpha = 0.5; (THINGS[it.id] || (() => {}))(g); g.restore();
  }
  const thing = (k, ...parts) => (g) => parts.forEach(([str, col, w, flat], i) => { const p = keep(k + i, () => M.cut(str, w || [3, 8])); if (!flat) fill(g, p.out, C.ink); fill(g, p.inn, col); });
  const THINGS = {
    stamp: thing('stamp', ['-13,-34 0,-42 13,-34 11,-18 7,-6 8,8! -8,8! -7,-6 -11,-18', '#e7c58a'], ['-36,8! 36,6! 38,24! -37,26!', '#c8875a'], ['-32,26! 33,25! 32,37! -33,38!', C.blue]),
    carbon: thing('carbon', ['-30,-36! 26,-38! 30,30! -26,34!', C.card], ['-22,-26! 34,-26! 38,40! -18,42!', C.blue]),
    ruler: thing('ruler', ['-44,22! 26,-44! 44,-24! -26,42!', '#e7c58a'], ['-26,22! -20,28! -30,38! -36,32!', C.ink, null, 1], ['-6,2! -1,8! -8,14! -13,8!', C.ink, null, 1], ['14,-16! 19,-10! 12,-4! 7,-10!', C.ink, null, 1]),
    candy: thing('candy', ['-46,-16! -24,-6 -24,8 -46,18! -40,0', C.cream], ['46,-18! 24,-8 24,6 46,16! 40,-2', C.cream], ['0,-26 20,-18 27,0 20,18 0,26 -20,18 -27,0 -20,-18', '#ff8fa0'], ['-6,-25! 6,-25! -2,25! -14,22!', C.cream, null, 1]),
    clock: thing('clock', ['-34,-30 -20,-42 -8,-34! -30,-14!', '#e7c58a'], ['34,-30 20,-42 8,-34! 30,-14!', '#e7c58a'], ['0,-32 24,-22 34,2 24,26 0,36 -24,26 -34,2 -24,-22', C.cream], ['-3,-18! 3,-18! 3,2! 18,12! 14,17! -3,6!', C.ink, null, 1]),
    note: thing('note', ['-30,-22! 24,-32! 34,22! -20,34!', C.cream], ['-30,-22! 24,-32! 4,8!', '#e8dcc2']),
  };

  function draw(g, S, t) { const L = layout(Stage.view.W, Stage.view.H); stage(L); Stage.screen(g); g.fillStyle = C.ink; g.fillRect(0, 0, L.W, L.H); face(g, S, t, L); page(g, S, t, L); hand(g, S, t); head(g, S, L, S.lit && S.lit.length ? S.ink * S.press : 0); panel(g, S, t, L); }

  /* what the marks on it really say, so that no picture shows something the rules would not allow */
  function check(S) {
    const n = S.n, out = [], at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? '#' : S.cells[r][c]); for (const who of 'XO') for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc, dir] of [[0, 1, 0], [1, 0, 90], [1, 1, 45], [1, -1, 135]]) {
      if (at(r, c) === who && at(r - dr, c - dc) !== who) { let l = 0; while (at(r + dr * l, c + dc * l) === who) l++; if (l > 2) out.push(`${who}${l} at ${r},${c} dir ${dir}`); }
      if (who === 'O') { const q = [0, 1, 2].map((i) => at(r + dr * i, c + dc * i)), k = q.filter((m) => m === 'O').length, e = q.findIndex((m) => m === '.' || m === 'o'); if (k === 2 && e >= 0) out.push(`threat ${r + dr * e},${c + dc * e}${q[e] === 'o' ? ' (pencilled)' : ' NOT PENCILLED'}`); }
    }
    let ink = 0, press = 0; (S.lit || []).forEach((l) => { const [dr, dc] = { 0: [0, 1], 90: [1, 0], 45: [1, 1], 135: [1, -1] }[l.dir]; press += [0, 0, 0, 1, 3, 6, 10, 15][l.n]; for (let i = 0; i < l.n; i++) { const k = +((S.soak || [])[l.r + dr * i] || '')[l.c + dc * i] || 0; ink += 10 + 10 * k; if (k === 3) press++; } }); if (S.lit) out.push(`ink ${ink} press ${press}${S.plus ? ' + ' + S.plus + ' from what is awake' : ''}, says ${S.ink} x ${S.press}${S.ink === ink && S.press === press + (S.plus || 0) ? '' : ' WRONG'}`); out.push('X ' + S.cells.join('').split('X').length + ' O ' + S.cells.join('').split('O').length); return out;
  }
  BT.Screen = { draw, layout, check, C };
})(window.BT = window.BT || {});

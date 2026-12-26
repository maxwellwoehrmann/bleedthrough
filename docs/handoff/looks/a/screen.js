/* TIC TAC GO, look A: the fight screen. index.html?s=1..4 (a tap shows the next one, &t=1.2 stands still at that second)
   From top to bottom: their health with their name in it, whoever sits there, the page, one calm panel. Yellow is only what GO! would send: the blades under the lit lines, the button, and the piece of their health it takes */
(function (BT) {
  'use strict';
  const M = BT.Marx, { Stage, Figure: { line } } = BT, { clamp, lerp, smooth, noise1, sample, rnd, TAU } = BT.Ink.knife, C = M.C;
  const QUIET = '#ebe2d1';      // the paper while something is lit: one tone down. Only the squares of the lit lines stay white
  const N = { slab: '#231c2c', rim: '#3a3046', word: '#5d5170', quiet: '#a398ab' };      // the panel asleep

  // ---------------------------------------------------------------- the four moments
  /* page: rows of  .  x yours  o theirs  * their O over one of your X's.   soak: rows of digits.   What is lit, INK, PRESS and the red pencils are worked out from that (rules), so no picture can lie */
  const STATES = {
    1: { id: 'math', form: 'class', name: 'CAL', hp: 240, max: 240, hearts: 12, last: [2, 1], page: ['..x', '.o.', 'ox.'], soak: ['...', '...', '...'], slots: [null, null, null, null, null], pockets: ['candy', null] },
    2: { id: 'history', form: 'boss', name: 'NAPOLEON', hp: 610, max: 900, hearts: 7, last: [1, 2], page: ['x.o.', '.xxx', 'o.x.', '.o..'], soak: ['....', '.211', '..13', '.2..'], hold: [1, 4], slots: ['stamp', 'timer', null, null, null], pockets: ['candy', null] },
    3: { id: 'art', form: 'class', name: 'DOT', mood: 'smug', hp: 330, max: 420, hearts: 5, last: [3, 2], page: ['xo..', '.x*x', '.o.x', '..xo'], soak: ['....', '....', '.111', '....'], slots: ['stamp', 'timer', null, null, null], pockets: ['candy', null] },
    4: { id: 'principal', form: 'boss', name: 'PRINCIPAL PAYNE', hp: 4310, max: 5200, hearts: 3, last: [3, 4], page: ['..o..x.', 'o...xo.', '.ox..x.', 'xxxxxxo', '.o....x', 'o..x...', 'x.o...o'], soak: ['.......', '..1....', '..2..1.', '132311.', '..1.1..', '...2.3.', '.......'], add: { press: 6 }, hold: [2, 5], slots: ['ruler', 'stamp', 'timer', 'carbon', 'sharpener'], awake: { ruler: ['+6', 'press'] }, pockets: ['candy', 'eraser'] },
  };
  const WORTH = { 3: 1, 4: 3, 5: 6, 6: 10, 7: 15 }, WAYS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  function rules(S) {
    const n = (S.n = S.page.length), is = (who, r, c, also) => r >= 0 && c >= 0 && r < n && c < n && (who === 'x' ? S.page[r][c] === 'x' : 'o*'.includes(S.page[r][c]) || (also && also[0] === r && also[1] === c)), runs = (who, also) => { const L = []; for (const [dr, dc] of WAYS) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (!is(who, r, c, also) || is(who, r - dr, c - dc, also)) continue; let k = 1; while (is(who, r + dr * k, c + dc * k, also)) k++; if (k > 2) L.push(Array.from({ length: k }, (_, i) => [r + dr * i, c + dc * i])); } return L; };
    S.lines = runs('x'); S.warn = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (S.page[r][c] === '.' && runs('o', [r, c]).length) S.warn.push([r, c]);
    S.ink = S.press = 0; const wet = ([r, c]) => Number(S.soak[r][c]) || 0; for (const l of S.lines) { S.press += WORTH[l.length] || 15; for (const q of l) { S.ink += 10 + 10 * wet(q); if (wet(q) > 2) S.press++; } } if (S.lines.length && S.add) S.press += S.add.press || 0; S.go = S.ink * S.press; return S;
  }

  // ---------------------------------------------------------------- letters and slabs
  const font = (z) => `${z}px Display`, wide = (g, s, z) => { g.font = font(z); return g.measureText(s).width; };
  /* y is the middle of the letters, whatever they are */
  function word(g, s, x, y, z, col, align = 'left', edge = 0) { s = String(s); g.font = font(z); g.textAlign = align; g.textBaseline = 'alphabetic'; const b = y + z * 0.35; if (edge) { g.lineJoin = 'miter'; g.miterLimit = 3; g.lineWidth = edge * 2; g.strokeStyle = C.ink; g.strokeText(s, x, b); } g.fillStyle = col; g.fillText(s, x, b); g.textAlign = 'left'; }
  const quad = (x, y, w, h, l = 0, r = 0, k = 0) => { const p = new Path2D(); p.moveTo(x + l, y + k); p.lineTo(x + w + r, y - k); p.lineTo(x + w, y + h); p.lineTo(x, y + h - k * 0.6); p.closePath(); return p; };
  const slab = (g, path, col, o = {}) => { if (o.rim) { g.lineJoin = 'miter'; g.lineWidth = o.rimW || 3; g.strokeStyle = o.rim; g.stroke(path); } M.cut(g, path, col, { thin: 1.6, thick: 5.5, ...o }); };

  // ---------------------------------------------------------------- their name and their health: one thing
  function head(g, S, t) {
    const v = Stage.view, x = 9, y = v.safe.top + 9, w = v.W - 18, h = v.low ? 29 : 34, u = clamp(S.hp / S.max), all = quad(x, y, w, h, 9, 0, 0.6), end = (k) => x + 9 + (w - 9) * k, z = v.low ? 17 : 21, ty = y + h * 0.46;
    g.lineJoin = 'miter'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(all); g.fillStyle = '#2b2333'; g.fill(all); g.save(); g.clip(all);
    const to = (k, col) => { if (k > 0.998) k = 1.1; g.fillStyle = col; g.beginPath(); g.moveTo(x - 9, y - 4); g.lineTo(end(k) + 5, y - 4); g.lineTo(end(k) - 5, y + h + 4); g.lineTo(x - 9, y + h + 4); g.closePath(); g.fill(); }; to(u, C.ink); g.translate(-2.6, 0); to(u, C.red); g.translate(2.6, 0); g.fillStyle = C.ink; g.fillRect(x, y + h - 5, w, 6); g.restore(); g.lineWidth = 2.4; g.strokeStyle = C.ink; g.stroke(all);
    line(g, [[x + 15, y + 4.4, 2.6, true], [x + w * 0.42, y + 4, 0.5]], '#ff8f7c', 1);
    if (S.go) { const a = end(Math.max(0, u - S.go / S.max)), b = end(u) - 2, yb = y + h + 1.5, H = 11.5, p = new Path2D(); p.moveTo(a, yb); p.quadraticCurveTo(a + Math.min(60, (b - a) * 0.4), yb - H * 0.95, Math.min(b - 4, a + Math.min(120, (b - a) * 0.75)), yb - H); p.lineTo(b + 1.5, yb - H); p.lineTo(b - 3, yb); p.closePath(); g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(p); M.cut(g, p, C.yellow, { thin: 1, thick: 2.6 }); }
    word(g, S.name, x + 19, ty, z, C.cream, 'left', 2.4); word(g, S.hp.toLocaleString('en-US'), x + w - 10, ty, z, C.cream, 'right', 2.4);
  }

  // ---------------------------------------------------------------- the page
  const PAD = 9, TOP = 13, geo = (S) => { const z = (400 - PAD * 2) / S.n; return { z, at: (r, c) => [-200 + PAD + (c + 0.5) * z, -200 + PAD + TOP / 2 + (r + 0.5) * z] }; };
  const hand = (r, c) => (r * 7 + c * 3 + r * c) % 5;      // whose turn of the wrist it is there: the pencilled O and the one that is written then are the same
  const LIFT = 9;      // the hands hold the page this much higher than it lies: so their fingers end in the margin
  function page(g, S, t) {
    Stage.page(g); const { z, at } = geo(S), n = S.n, a = z * n / 2, u = z / 100, sheet = new Path2D('M-200,-205.5 L199,-207 L200.5,205.5 L-199,206.5 Z'); g.translate(0, LIFT);
    g.save(); g.translate(3.5, 5); g.fillStyle = '#c9bda4'; g.fill(sheet); g.restore(); M.cut(g, sheet, S.go ? QUIET : C.paper, { thin: 1.3, thick: 3.6 });
    const inSquare = (r, c, fn) => { const [x, y] = at(r, c); g.save(); g.translate(x, y); g.scale(u, u); fn(g); g.restore(); };
    if (S.go) { g.fillStyle = C.cream; const seen = new Set(); S.lines.forEach((l) => l.forEach(([r, c]) => { if (seen.has(r * 9 + c)) return; seen.add(r * 9 + c); const [x, y] = at(r, c); g.fillRect(x - z / 2, y - z / 2, z, z); })); }
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const k = Number(S.soak[r][c]) || 0; if (k) inSquare(r, c, (q) => M.soak(q, k, { seed: r * 5 + c * 3 })); }
    g.save(); g.translate(0, TOP / 2); const w = lerp(4.6, 2.1, clamp((n - 3) / 4)); for (let i = 1; i < n; i++) { const m = -a + i * z, j = (i % 2 ? 1 : -1) * 0.7; line(g, [[m, -a - 4, w * 0.5], [m + j, -a + a * 0.5, w * 1.15], [m - j, a - a * 0.5, w], [m, a + 4, w * 0.4]], C.ink, 1); line(g, [[-a - 4, m, w * 0.5], [-a + a * 0.6, m + j, w], [a - a * 0.6, m - j, w * 1.15], [a + 4, m, w * 0.4]], C.ink, 1); } g.restore();
    M.ready.all(g, S.lines.map((l) => l.map((q) => at(q[0], q[1]))), { unit: z, t, fat: lerp(0.32, 0.4, clamp((n - 4) / 3)) }); const lit = new Set(S.lines.flat().map((q) => q.join()));
    S.page.forEach((row, r) => [...row].forEach((m, c) => { const v = hand(r, c), k = [r, c].join(); if (m !== '.') inSquare(r, c, (q) => (m === 'x' ? (lit.has(k) ? M.lit(q, { v, t, bare: true }) : M.X(q, { v, wet: S.last.join() === k ? 1 : 0 })) : m === '*' ? M.over(q, { v }) : M.O(q, { v }))); }));
    S.warn.forEach(([r, c]) => inSquare(r, c, (q) => M.redPencil(q, { t, v: hand(r, c) }))); Stage.screen(g);
  }

  // ---------------------------------------------------------------- the panel
  const HEART = new Path2D('M0,45 C-20,28 -52,8 -50,-18 C-49,-38 -36,-46 -24,-45 C-12,-44 -3,-37 1,-27 C6,-38 15,-46 27,-45 C41,-44 51,-34 50,-16 C49,8 19,28 0,45 Z');
  function heart(g, x, y, z, n) { g.save(); g.translate(x, y); g.scale(z / 100, z / 100); g.lineJoin = 'round'; g.lineWidth = 17; g.strokeStyle = C.cream; g.stroke(HEART); M.cut(g, HEART, C.red, { thin: 4, thick: 11, inside: (q) => { q.fillStyle = C.ink; q.fill(new Path2D('M60,-30 C40,14 14,30 -14,44 L20,70 L80,30 Z')); } }); line(g, [[-37, -12, 1], [-35, -31, 9, true], [-17, -35, 1]], C.cream, 1); g.restore(); word(g, n, x - z * 0.01, y - z * 0.03, z * 0.46, C.cream, 'center', z * 0.055); }
  /* asleep it is a shape in the dark. Awake it lies on paper and says what it adds, in the colours of what it adds it to */
  function slot(g, x, y, k, id, up, pocket) {
    const q = quad(x, y, k, k, 1.5, 1, 0.8); if (!id) { g.lineWidth = 1.6; g.strokeStyle = N.rim; g.stroke(q); return; } if (up) slab(g, q, C.paper, { thin: 1.2, thick: 3.4, rim: C.cream, rimW: 2 }); else { g.fillStyle = N.slab; g.fill(q); }
    g.save(); g.translate(x + k / 2, y + k / 2 - (up ? 1.5 : 0)); g.scale(k / 100 * 0.84, k / 100 * 0.84); g.globalAlpha = up ? 1 : 0.42; BT.Things[id](g); g.restore();
    if (up) { const s = up[0], z = 14, tw = wide(g, s, z) + 9, tag = quad(x + k - tw + 7, y - 6, tw, 17, 1.5, 1.5, 0.6), ink = up[1] === 'ink'; g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke(tag); g.fillStyle = ink ? C.blue : C.cream; g.fill(tag); word(g, s, x + k + 7 - tw / 2 + 0.5, y + 3, z, ink ? C.cream : C.ink, 'center'); }
  }
  function panel(g, S, t) {
    const v = Stage.view, W = v.W, low = v.low, y0 = v.stripY + (low ? 7 : 9), on = !!S.go, hA = low ? 50 : 62, hB = low ? 47 : 60, gap = low ? 7 : 9, m = 12;
    g.fillStyle = C.ink; g.fillRect(0, v.stripY - 2, W, v.H); const y1 = y0 + hA + gap, y2 = y1 + hB + gap + 1;
    heart(g, m + (low ? 25 : 31), y0 + hA / 2 + 1, low ? 50 : 62, S.hearts);
    const x0 = m + (low ? 60 : 74), times = low ? 26 : 32, bw = (W - m - x0 - times) / 2, two = [[x0, 'INK', S.ink, C.blue, C.cream], [x0 + bw + times, 'PRESS', S.press, C.cream, C.ink]];
    two.forEach(([x, name, n, col, ink], i) => { const q = quad(x, y0, bw, hA, i ? 5 : 0, i ? 0 : 5, i ? -1 : 1); if (!on) { g.fillStyle = N.slab; g.fill(q); word(g, name, x + bw / 2, y0 + hA / 2, low ? 19 : 23, N.word, 'center'); return; } slab(g, q, col, { rim: C.cream, thin: 2, thick: 6 }); word(g, name, x + (i ? 13 : 11), y0 + (low ? 11 : 13.5), low ? 11 : 13, ink); let z = low ? 38 : 49; while (wide(g, n, z) > bw - 18) z--; word(g, n, x + bw / 2 + (i ? 3 : 0), y0 + hA * 0.605, z, ink, 'center'); });
    g.save(); g.translate(x0 + bw + times / 2 + 1, y0 + hA / 2); const col = on ? C.cream : N.word, r = on ? 8.5 : 6; line(g, [[-r, -r, 5.5, true], [r, r, 1.4]], col, 1); line(g, [[r, -r, 5.5, true], [-r, r, 1.4]], col, 1); g.restore();
    const hw = (W - m * 2) * 0.34, gx = m + hw + 9, gw = W - m - gx, H = quad(m, y1, hw, hB, 0, 5, 0.8), G = quad(gx, y1, gw, hB, 6, 0, -0.8);
    if (!on) { g.fillStyle = N.slab; g.fill(H); g.fill(G); word(g, 'HOLD', m + hw / 2, y1 + hB / 2, 23, N.word, 'center'); word(g, 'GO!', gx + gw / 2, y1 + hB / 2, 30, N.word, 'center'); }
    else {
      g.lineWidth = 2.4; g.strokeStyle = C.cream; g.fillStyle = N.slab; g.fill(H); g.stroke(H); word(g, 'HOLD', m + hw / 2 + 1, y1 + hB * 0.34, low ? 21 : 25, C.cream, 'center'); const risk = `${S.hold[0]} in ${S.hold[1]}`, z = low ? 15 : 17, tw = wide(g, risk, z), ox = m + hw / 2 - tw / 2 - 1; g.save(); g.translate(ox, y1 + hB * 0.735); g.scale(0.2, 0.2); M.O(g, { v: 0, thin: 3, thick: 5 }); g.restore(); word(g, risk, ox + 13, y1 + hB * 0.735 + 0.5, z, C.cream);
      slab(g, G, C.yellow, { rim: C.cream, thin: 2, thick: 7.5 }); M.glint(g, G, gx, y1 + hB / 2, gx + gw, y1 + hB / 2, M.flash(t - 0.3), 26); let zz = low ? 32 : 40; const s = 'GO! ' + S.go.toLocaleString('en-US'); while (wide(g, s, zz) > gw - 30) zz--; word(g, s, gx + gw / 2, y1 + hB / 2, zz, C.ink, 'center');
    }
    const k = low ? 31 : 38, step = (W - m * 2 - k) / 6.35; for (let i = 0; i < 7; i++) slot(g, m + i * step + (i > 4 ? step * 0.35 : 0), y2, k, i < 5 ? S.slots[i] : S.pockets[i - 5], S.awake && S.awake[i < 5 ? S.slots[i] : S.pockets[i - 5]], i > 4);
  }

  // ---------------------------------------------------------------- all of it
  BT.Screen = { STATES, rules, draw };
  function draw(g, S, t) {
    const v = Stage.view, sc = BT.Scenes[S.id], [room, who, hand] = S.form === 'boss' ? [sc.world, sc.boss, sc.bossHand] : [sc.classroom, sc.student, sc.studentHand]; Stage.screen(g); g.fillStyle = C.ink; g.fillRect(0, 0, v.W, v.H);
    if (!S.n) rules(S); const { at } = geo(S), l = S.last ? at(...S.last) : [0, 0], q = Stage.pageToScene(l[0], l[1]); if (!S.s) S.s = { mood: S.mood || 'idle', moodT: 3, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 190 }, lift: 0, beat: 0, load: 0, cross: 0, flood: 1, calm: false }; S.s.look = q; S.s.moodT = 3 + t;
    Stage.scene(g); room.call(sc, g, t, S.s); Stage.scene(g); who.call(sc, g, t, S.s); Stage.screen(g); const y0 = Stage.pageToScreen(0, -207).y + 7 * v.p; g.fillStyle = C.ink; g.fillRect(0, y0, v.W, v.H); page(g, S, t); Stage.scene(g); hand.call(sc, g, t, S.s); Stage.screen(g); panel(g, S, t); head(g, S, t);
  }
  (async () => {
    const q = new URLSearchParams(location.search), nr = Number(q.get('s')) || 1, S = STATES[nr], still = q.get('t'); if (!document.getElementById('stage')) return; await Promise.all(['20px Display', '20px Fell'].map((f) => document.fonts.load(f)));
    Stage.init(document.getElementById('stage')); BT.Scenes[S.id].build(); let n = 0; addEventListener('pointerdown', () => { location.search = '?s=' + (nr % 4 + 1); }); Stage.run((g, t) => { BT.Ink.boil = 0; draw(g, S, still ? Number(still) : t); if (++n === 4) { document.title = 'ok'; console.log(S.name, 'INK', S.ink, 'PRESS', S.press, 'GO', S.go, 'lit', S.lines.map((l) => l.length + ':' + l[0]).join(' '), 'warn', S.warn.join(' ')); } return 'work'; });
  })();
})(window.BT = window.BT || {});

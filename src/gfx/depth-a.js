/* BLEEDTHROUGH: THE FALL, floors one to six. (Seven and below are in depth-b.js.)

     BT.Depth = {floors: [...]}      one tall drawing made of floors, floors[0] right under the page. All of them lie on top of each other without a seam
     floor.id, floor.name            the name is what is written when somebody gets there
     floor.paint(g)                  the still picture, once. 0,0 of g is the upper left corner of the floor, which is 390 wide and 460 high. Keep it in a canvas
     floor.hit(g, t)                 over the still picture, which has to be shown again first, every frame: what happens when the ink arrives, t seconds after it
                                     did. Settled after 0.6, then nothing moves any more. It brings its own ink: the hole in the ceiling, the drips, the splash. With Stage.calm it is settled at once
     floor.at                        [x, y] where the ink lands, for whoever draws it on its way down
     floor.build()                   only writes the shapes down, for whoever wants to paint ahead in small bites (Ink.later)
     floor.free()                    forgets the shapes. They come back by themselves, with the next paint

   The ink comes through the ceiling at x 195, about 30 wide. Its blue belongs to nobody else down here, and it has a bone rim, so it reads on every color.
   Top and bottom of a floor are solid ground: at y 0 and y 460 there is nothing but black, whatever is stuck in the ground stays 5 away from the edge. */
(function (BT) {
  'use strict';
  const I = BT.Ink, F = BT.Figure, { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, merge, Shape } = I, { at, dot, line, tube, combed, stripes } = F;
  const NIGHT = '#120c14', TEAL = '#0d6a72', HOT = '#df3d1c', SUN = '#ffc914', BONE = '#f9ebd0', BLUE = '#1a2bc4', PINK = '#ff7ec0', LOUD = '#f3218f', GREEN = '#2fae4a', LILAC = '#a78bfa';
  const W = 390, H = 460, MID = 195, TOP = 44, LOW = 416;
  /* these pictures are big and seen for a moment: half as many points along a line as in a face. Every shape has a number of its own, so nobody who draws after us finds his line changed */
  let sd = 0; const own = (f, step) => (str, o) => f(str, Object.assign({ step, seed: ++sd }, o)), form = own(I.form, 8), blot = own(I.blot, 8), brush = own(I.brush, 9), comb = own(I.feather, 4);
  const D = (BT.Depth = BT.Depth || { floors: [] });

  // ============================================================ what every floor has
  /* o: seed, at, make(Q, put) writes the shapes down once; put(shape, color) adds to the still background. back(g, Q) more of it. live(g, Q, t) all that moves,
     t -1 while nothing has happened. box [l, t, r, b]: the part of the floor that is painted again while it moves */
  function floor(n, id, name, o) {
    let Q = null; const calm = () => !!(BT.Stage && BT.Stage.calm);
    const build = () => { if (!Q) { sd = o.seed; const L = []; Q = { L }; o.make(Q, (s, c) => L.push([s, c])); } };
    const show = (g, t, box) => {
      const was = I.boil; I.boil = 0; g.save();
      try {
        build();
        fence(g, box); g.lineJoin = 'round';
        for (const [s, c] of Q.L) typeof s === 'function' ? s(g) : s.fill(g, c); if (o.back) o.back(g, Q, t < 0); o.live(g, Q, t);
      } finally { g.restore(); I.boil = was; }
    };
    D.floors[n] = { id, name, at: o.at, build, free() { Q = null; }, paint(g) { show(g, -1, [0, 0, W, H]); }, hit(g, t) { t = calm() ? 1 : Math.max(0, t); show(g, t, o.box); pour(g, o.at[0], o.ceil || TOP, o.till && t > 0.12 ? o.till : o.at[1], t); if (o.over) { g.save(); o.over(g, Q, t); g.restore(); } } };
  }
  /* clip to a box, on whole pixels of the screen: a soft edge would let the color of the wall through where black lies over it */
  function fence(g, [l, t, r, b]) { const m = g.getTransform ? g.getTransform() : null; if (m && !m.b && !m.c && m.a && m.d) { l = (Math.floor(l * m.a + m.e) - m.e) / m.a; r = (Math.ceil(r * m.a + m.e) - m.e) / m.a; t = (Math.floor(t * m.d + m.f) - m.f) / m.d; b = (Math.ceil(b * m.d + m.f) - m.f) / m.d; } g.beginPath(); g.rect(l, t, r - l, b - t); g.clip(); }
  const part = (u, a, b) => clamp((u - a) / (b - a));
  /* 0 before a, past 1 and back to 1 */
  const spring = (u, a, d = 0.3) => (u <= a ? 0 : outBack((u - a) / d));
  /* a shudder that is over after 0.6 s */
  const shake = (t, f = 34, sd = 0) => (t < 0 || t > 0.6 ? 0 : Math.sin(t * f + sd) * (1 - t / 0.6) * (1 - t / 0.6));

  // ---- the ink
  /* shapes with one bone rim round all of them. each: a function that traces one path */
  function wet(g, list, rim = 2.6) { g.save(); g.lineJoin = 'round'; g.strokeStyle = BONE; g.lineWidth = rim * 2; for (const f of list) { g.beginPath(); f(g); g.stroke(); } g.fillStyle = BLUE; for (const f of list) { g.beginPath(); f(g); g.fill(); } g.restore(); }
  /* a run of ink hanging from x, y */
  const run = (x, y, w, len) => (g) => { const r = w * 0.62; g.moveTo(x - w * 1.5, y - 3); g.bezierCurveTo(x - w * 0.5, y + 1, x - w * 0.42, y + len * 0.3, x - w * 0.36, y + len * 0.6); g.bezierCurveTo(x - w * 0.4, y + len - r * 1.4, x - r, y + len - r * 1.2, x - r, y + len); g.arc(x, y + len, r, Math.PI, 0, true); g.bezierCurveTo(x + r, y + len - r * 1.2, x + w * 0.4, y + len - r * 1.4, x + w * 0.36, y + len * 0.6); g.bezierCurveTo(x + w * 0.42, y + len * 0.3, x + w * 0.5, y + 1, x + w * 1.5, y - 3); g.closePath(); };
  const bead = (x, y, r, dir) => (g) => { const c = Math.cos(dir), s = Math.sin(dir), P = (a, b) => [x + a * c - b * s, y + a * s + b * c]; g.moveTo(...P(-r * 2.4, 0)); g.quadraticCurveTo(...P(-r * 0.6, -r * 0.4), ...P(0, -r)); g.arc(x, y, r, dir - Math.PI / 2, dir + Math.PI / 2); g.quadraticCurveTo(...P(-r * 0.6, r * 0.4), ...P(-r * 2.4, 0)); g.closePath(); };
  /* a blot with arms, r big, squashed by sy */
  const blotch = (x, y, r, sd, sy = 1, n = 9) => (g) => { const R = rnd(sd), P = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, d = r * (i % 2 ? 0.62 + 0.12 * R() : 0.86 + 0.42 * R()); P.push([x + Math.cos(a) * d, y + Math.sin(a) * d * sy]); } const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], N = P.length; g.moveTo(...m(P[N - 1], P[0])); P.forEach((p, i) => g.quadraticCurveTo(p[0], p[1], ...m(p, P[(i + 1) % N]))); g.closePath(); };
  /* ink that has landed on somebody: k 0..1 how far it has spread, runs [[dx, dy, width, length]...] */
  function splat(g, x, y, r, sd, k, runs = [], sy = 0.8) {
    if (k <= 0) return; const s = 0.45 + 0.55 * k; wet(g, [blotch(x, y, r * s, sd, sy), ...runs.map(([dx, dy, w, l]) => run(x + dx * s, y + dy, w, Math.max(2, l * k)))]);
    line(g, [[x - r * 0.42 * s, y - r * 0.12 * sy, 0.8], [x - r * 0.2 * s, y - r * 0.36 * sy, 3], [x + r * 0.08 * s, y - r * 0.4 * sy, 0.8]], BONE);
  }
  /* the puddle that hangs from a ceiling, and its runs. k 0..1 how long they have got */
  function hang(x, ceil, k) {
    const w = 50 + 18 * k, L = [(g) => { g.moveTo(x - w, ceil); g.quadraticCurveTo(x - w * 0.6, ceil - 7, x, ceil - 5); g.quadraticCurveTo(x + w * 0.7, ceil - 7, x + w * 0.92, ceil + 1); g.quadraticCurveTo(x + w * 0.8, ceil + 9, x + w * 0.3, ceil + 9); g.quadraticCurveTo(x - w * 0.2, ceil + 13, x - w * 0.6, ceil + 8); g.quadraticCurveTo(x - w * 0.95, ceil + 8, x - w, ceil); g.closePath(); }];
    for (const [d, e, l] of [[-41, 6, 17], [-20, 8, 40], [23, 7, 28], [43, 6, 12]]) L.push(run(x + d * w / 68, ceil + 5, e, 6 + l * k)); L.push(run(x + 1, ceil + 6, 13, lerp(20, 62, k))); return L;
  }
  /* through the ceiling, down to y */
  function pour(g, x, ceil, y, t) {
    const k = outCubic(t / 0.55), L = [(g) => { g.moveTo(x - 14, -3); g.quadraticCurveTo(x - 9, ceil * 0.5, x - 17, ceil + 3); g.lineTo(x + 16, ceil + 3); g.quadraticCurveTo(x + 11, ceil * 0.4, x + 15, -3); g.closePath(); }, ...hang(x, ceil, k)];
    const a = lerp(ceil + 20, y, inCubic(t / 0.3)); if (t < 0.3) { const q = 9 * (1 - t / 0.36); L.push((g) => { g.moveTo(x - q, a); g.quadraticCurveTo(x, a - 26, x + q, a); g.lineTo(x + q * 1.3, y); g.lineTo(x - q * 1.3, y); g.closePath(); }); }
    wet(g, L); line(g, [[x - 7, 8, 1], [x - 5, ceil * 0.5, 3], [x - 9, ceil - 4, 1]], BONE);
  }
  /* what flies off when it lands: up in a fan, and down again. All gone when things have settled */
  function burst(g, x, y, t, sd, o = {}) {
    if (t < 0 || t > 0.58) return; const R = rnd(sd), n = o.n || 11, L = [], v = o.v || 300, e = 1 - part(t, 0.4, 0.58);
    if (t < 0.13) { const r = (o.r || 46) * (0.6 + t * 5); wet(g, [(g) => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + 0.1, d = r * (i % 2 ? 0.42 : 0.8 + 0.5 * R()); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); } g.closePath(); }], 3.4); }
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * (o.fan || 2.7) + (R() - 0.5) * 0.2, s = v * (0.6 + 0.6 * R()), vx = Math.cos(a) * s, vy = Math.sin(a) * s, r = (3 + 4.5 * R()) * e; if (r > 0.5) L.push(bead(x + vx * t, y + vy * t + 560 * t * t, r, Math.atan2(vy + 1120 * t, vx))); }
    wet(g, L, 2);
  }

  D.kit = { wet, hang, bead, blotch };

  // ---- drawing tools
  const feather = (str, o = {}) => merge(comb(str, o), brush(str.trim().split(/\s+/).map((q) => q.replace('!', '') + ',5').join(' '), { rough: 0.6 }));
  const fm = (str, o = {}) => form(str, Object.assign({ w: [2.4, 6.4], rough: 0.7 }, o));
  const quad = (g, q, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.fill(); };
  const pen = (g, str, x, y, size, turn, col, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const cut = (g, f, fill, inside, ink = NIGHT) => { f.draw(g, fill, ink); if (inside) f.within(g, inside); };
  const ring = (g, x, y, rx, ry, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.stroke(); };
  /* a round eye. look [x, y], lid 0 open .. 1 shut, p: pupil share of r, skin: color of the lid, iris */
  function peep(g, x, y, r, look = [0, 0], lid = 0, o = {}) {
    const skin = o.skin || BONE, p = r * (o.p || 0.44); dot(g, x + 0.8, y + 0.8, r + 3.4, r + 3.4, NIGHT);
    if (lid > 0.95) { dot(g, x, y, r, r, skin); line(g, [[x - r * 0.98, y + r * 0.05, 1.2], [x, y + r * 0.5, 4.4], [x + r * 0.98, y + r * 0.05, 1.2]], NIGHT); return; }
    dot(g, x, y, r, r, o.white || BONE); g.save(); g.beginPath(); g.ellipse(x, y, r, r, 0, 0, TAU); g.clip(); const X = x + look[0] * (r - p * 0.75), Y = y + look[1] * (r - p * 0.75);
    if (o.iris) { dot(g, X, Y, p * 1.75 + 1.8, p * 1.75 + 1.8, NIGHT); dot(g, X, Y, p * 1.75, p * 1.75, o.iris); } dot(g, X, Y, o.slit ? p * o.slit : p, o.slit ? p * 1.5 : p, NIGHT); if (p > 2.4) dot(g, X - p * 0.34, Y - p * 0.38, p * 0.3, p * 0.32, BONE);
    if (lid > 0.02) { const h = y - r + 2 * r * lid; g.fillStyle = skin; g.fillRect(x - r - 2, y - r - 2, r * 2 + 4, h - y + r + 2); line(g, [[x - r * 1.1, h - 1, 3], [x, h + r * 0.1, 4], [x + r * 1.1, h - 1, 3]], NIGHT); } g.restore();
  }
  /* a paper label on a thread. 0,0 is where the thread is tied */
  function tag(g, str, x, y, turn, w = 60, col = NIGHT) { at(g, x, y, turn, 1, () => { line(g, [[0, 0, 1.6], [2, 8, 2]], NIGHT); quad(g, [-w / 2 - 2.6, 6, w / 2 + 3, 5, w / 2 + 4, 30, -w / 2 - 2, 30], NIGHT); quad(g, [-w / 2, 8, w / 2, 7.4, w / 2 + 0.6, 26, -w / 2, 26.6], BONE); pen(g, str, 0, 17.4, 16, 0, col); }); }

  // ---- the ground. Upper and lower edge of a floor; what is stuck in it goes on in the next one
  const bar = (y0, y1, down) => (down ? blot(`-9,-9! 399,-9! 399,${y1} 300,${y1 - 2} 195,${y1 + 1} 90,${y1 - 2} -9,${y1}!`, { rough: 1.3 }) : blot(`-9,${y0} 90,${y0 - 1} 195,${y0 + 1} 300,${y0 - 1} 399,${y0}! 399,469! -9,469!`, { rough: 1.3 }));
  /* boards, seen from the side they were cut: x0..x1 between y0 and y1 */
  /* a few hundred small marks: plain polygons, all in one shape */
  const marks = (L) => new Shape([L.map((q) => new Float32Array(q))]);
  const grain = (x, y, l, w, R) => { const k = 0.3 + 0.3 * R(), b = (R() - 0.5) * 3; return [x, y, x + l * k * 0.5, y + b * 0.6 - w * 0.38, x + l * k, y + b - w * 0.5, x + l * 0.75, y + b * 0.6 - w * 0.32, x + l, y, x + l * 0.7, y + b * 0.6 + w * 0.36, x + l * k, y + b + w * 0.5, x + l * k * 0.4, y + b * 0.5 + w * 0.3]; };
  function boards(put, y0, y1, sd) { const R = rnd(sd), a = [], b = []; for (let y = y0 + 6; y < y1 - 3; y += 8) for (let x = -20 + R() * 40; x < 390;) { const l = 50 + R() * 90; (R() < 0.3 ? b : a).push(grain(x, y + (R() - 0.5) * 3, l, 2.8, R)); x += l + 14 + R() * 60; } put(marks(a), TEAL); put(marks(b), BONE); }
  function bricks(put, y0, y1, sd) { const R = rnd(sd), a = [], b = [], j = () => (R() - 0.5) * 2; let row = 0; for (let y = y0 + 5; y < y1 - 9; y += 14, row++) for (let x = -30 + (row % 2) * 21; x < 400; x += 42) { const q = R(); if (q < 0.4) continue; (q < 0.8 ? a : b).push([x + j(), y + j(), x + 12, y + j() * 0.6, x + 25, y + j() * 0.6, x + 36, y + j(), x + 36 + j(), y + 9 + j(), x + 20, y + 9 + j() * 0.6, x + j(), y + 9.5]); } put(marks(a), HOT); if (b.length) put(marks(b), TEAL); }
  function stones(put, y0, y1, sd) { const R = rnd(sd), a = [], b = []; for (let i = 0; i < 26; i++) { const x = R() * 390, r = 2.5 + R() * 6.5, y = lerp(y0 + 13, y1 - 13, R()), q = []; for (let k = 0; k < 6; k++) q.push(x + Math.cos(k * 1.05) * r * (1 + R() * 0.7), y + Math.sin(k * 1.05) * r * 0.62); (i % 3 ? a : b).push(q); } put(marks(a), TEAL); put(marks(b), BONE); }

  // ============================================================ 1 UNDER THE DESK. A drop on the knee, and what a knee does then
  floor(0, 'desk', 'Under the desk', {
    seed: 610000, at: [MID, 206], ceil: 62, box: [0, 62, 390, LOW + 2],
    make(Q, put) {
      put(blot('-9,-9! 399,-9! 399,469! -9,469!'), SUN);
      // whoever sits here also has another leg, a chair and a shadow
      put(merge(blot('262,318! 399,314! 399,336! 262,338!', { rough: 1 }), blot('352,300! 399,300! 399,430! 356,430!'), brush('282,330,13 276,424,11')), NIGHT);
      put(merge(blot('296,300! 350,300! 340,372 334,396 342,418! 246,420! 250,404 282,392 296,384 300,340'), brush('0,398,1.4 60,396,3 120,399,1'), brush('30,406,1 90,408,2.4 170,405,1')), NIGHT);
      put(bar(LOW, 0), NIGHT); boards(put, LOW + 2, 460, 611); put(comb('-9,419 195,418 399,419', { n: 44, len: [4, 11], w: 7, dir: -Math.PI / 2, flat: 1 }), NIGHT);
      // the page, the desk, and the board that is screwed on in front
      put(blot('-9,-9! 399,-9! 399,64! -9,66!'), NIGHT); put(merge(brush('22,8,2.4 200,7,3 372,8,2'), brush('14,13,2 180,14,3 366,13,2.4'), brush('26,19,2.4 210,18,3 378,19,1.4')), BONE);
      const R = rnd(612), gr = []; for (const y of [27, 34, 51, 58]) for (let x = -30 * R(); x < 380;) { const l = 70 + R() * 110; gr.push(grain(x, y, l, 3, R)); x += l + 20 + R() * 50; } put(marks(gr), TEAL);
      put(blot('-9,60! 399,58! 399,78! -9,81!'), NIGHT); put(blot('-9,63! 399,61! 399,73! -9,75!', { rough: 1 }), HOT); put(brush('-5,66,1.6 90,66,3 170,65,1'), BONE);
      // gum. Some of it has been here longer than the teachers
      const lump = (str, c, x, y) => { const f = form(str, { w: [2.2, 6], rough: 0.8 }); Q.lumps.push({ f, c, x, y }); }; Q.lumps = [];
      lump('-26,-6! 24,-7! 27,8 15,18 6,26 4,50 -2,58 -7,48 -8,26 -22,18 -29,6', PINK, 128, 78); lump('-20,-6! 20,-6! 23,8 10,20 -8,21 -22,10', TEAL, 24, 80); lump('-17,-5! 16,-5! 19,9 8,17 2,33 -4,18 -17,12', LILAC, 262, 76); lump('-21,-6! 22,-6! 25,10 12,23 -10,22 -24,10', BONE, 366, 76); lump('-15,-5! 14,-5! 16,7 4,14 -12,12', HOT, 172, 79);
      Q.wad = fm('-30,-6! 30,-7! 36,8 22,20 2,24 -20,20 -36,8', { w: [2.4, 6] });
      // the leg
      Q.thigh = fm('404,186! 320,188 246,186 196,196 158,204 138,230 140,266 164,292 214,302 300,314 404,322!', { w: [3, 8] });
      Q.jeans = blot('404,170! 236,176! 246,192! 231,202! 247,218! 234,232! 248,246! 236,262! 250,276! 238,290! 244,320! 404,340!', { rough: 1 }); Q.dark = merge(blot('404,268! 300,268 240,264 196,274 150,264 120,250! 120,340! 404,340!'), feather('150,266 196,274 240,264 300,268 398,268', { n: 30, len: [8, 26], w: 9, dir: -Math.PI / 2 - 0.4, flat: 1 }));
      Q.threads = merge(brush('250,188,1 232,190,3 220,187,1'), brush('252,214,1 230,212,3 216,216,1'), brush('250,240,1 234,243,3 222,239,1')); Q.seam = brush('250,200,1 320,206,3.4 400,204,2');
      Q.shin = fm('-42,-14! -46,20 -38,74 -40,102! 0,107 34,101! 36,60 44,16 44,-14!', { w: [3, 8] }); Q.shinDark = merge(blot('10,-20! 60,-20! 60,120! 6,120! 14,60'), feather('12,-14 14,60 8,106', { n: 14, len: [7, 22], w: 9, dir: Math.PI, flat: 1 })); Q.cuff = fm('-44,92! 0,97 38,91! 40,106! 0,113 -46,107!', { w: [2, 5] });
      Q.shoe = fm('-22,-30! 26,-31! 29,0 28,22! -82,24! -88,10 -76,-3 -50,-8 -28,-17', { w: [2.6, 7] }); Q.toes = fm('-20,-34! 24,-34! 27,0 22,15 -44,18 -66,12 -62,-3 -36,-6 -22,-14', { w: [2.4, 6] }); Q.big = fm('-60,-2 -74,-4 -80,5 -74,14 -60,12', { w: [2, 4] });
      // the post
      Q.env = fm('-39,-25! 38,-27! 40,25! -38,27!', { w: [2.4, 6] }); Q.heart = blot('0,16 -13,2 -13,-8 -6,-12 0,-6 6,-12 13,-8 13,2');
    },
    back(g, Q) {
      pen(g, 'X was here', 74, 42, 17, -0.03, BONE); pen(g, 'O was here first', 318, 42, 17, 0.02, BONE);
      at(g, 316, 128, 0.13, 1, () => { cut(g, Q.env, BONE, (g) => { line(g, [[-39, -25, 2], [0, 3, 4], [39, -27, 2]], NIGHT); }); Q.heart.fill(g, HOT); pen(g, 'Dear Knee', 0, 45, 18, -0.02, NIGHT); }); at(g, 312, 80, 0, 0.8, () => cut(g, Q.wad, PINK, (g) => dot(g, 26, 14, 18, 18, NIGHT)));
      for (const l of Q.lumps) at(g, l.x, l.y, 0, 1, () => { cut(g, l.f, l.c, (g) => { quad(g, [10, -10, 40, -10, 40, 60, 0, 60, 4, 24, 14, 12], NIGHT); }); line(g, [[-16, 1, 1], [-13, 8, 3.4], [-7, 12, 1]], l.c === BONE ? NIGHT : BONE); });
    },
    live(g, Q, t) {
      const a = t < 0 ? 0.03 : 0.03 + 1.12 * spring(t, 0.05, 0.38) + shake(t, 22) * 0.1, off = part(t, 0.13, 0.36), px = 192, py = 246, hop = t < 0 ? 0 : -9 * Math.sin(Math.PI * part(t, 0, 0.3));
      const shoe = (g) => { cut(g, Q.shoe, HOT, (g) => { quad(g, [-96, 12, 40, 11, 40, 40, -96, 40], BONE); quad(g, [-96, -14, -58, -12, -66, 12, -96, 14], BONE); quad(g, [10, -40, 50, -40, 50, 11, 0, 11, 6, -8], NIGHT); }); line(g, [[-86, 12, 2], [-20, 11.4, 3.4], [28, 11, 2]], NIGHT); for (const d of [0, 11, 22]) line(g, [[-50 + d, -4 - d * 0.62, 2.4], [-38 + d, 6 - d * 0.6, 3.4]], BONE); };
      // the shoe has had enough
      const S = [lerp(130, 62, off), lerp(330, 104, outCubic(off)), lerp(a, Math.PI + 0.12, off)];
      g.save(); g.translate(0, hop);
      at(g, px, py, a, 1, () => { tube(g, [[-3, 92, 40], [-3, 132, 38]], BONE, { w: [2.4, 6], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 9, start: 1, color: HOT, bow: 3 }); quad(g, [8, 80, 40, 80, 40, 160, 4, 160], NIGHT); } });
        at(g, -3, 140, 0, 1, () => { if (t < 0 || off <= 0) return shoe(g); cut(g, Q.toes, BONE, (g) => { quad(g, [-90, 9, 40, 6, 40, 40, -90, 40], NIGHT); quad(g, [-66, -10, -48, -14, -44, 20, -62, 22], HOT); }); at(g, 0, 0, shake(t, 40) * 0.1, 1, () => { cut(g, Q.big, BONE); line(g, [[-78, 2, 1], [-74, 6, 2.2]], NIGHT); }); });
        cut(g, Q.shin, TEAL, (g) => { Q.shinDark.fill(g, NIGHT); line(g, [[-32, 6, 1], [-33, 50, 4], [-28, 88, 1]], BONE); }); cut(g, Q.cuff, BONE, (g) => quad(g, [8, 80, 60, 80, 60, 120, 6, 120], NIGHT)); });
      cut(g, Q.thigh, BONE, (g) => { Q.jeans.fill(g, TEAL); Q.dark.fill(g, NIGHT); Q.seam.fill(g, SUN); }); Q.threads.fill(g, BONE);
      // somebody has drawn a face on it, in a long lesson
      if (t < 0) { for (const x of [163, 199]) line(g, [[x - 11, 231, 1.6], [x, 238, 4.4], [x + 11, 230, 1.6]], NIGHT); line(g, [[172, 252, 1.4], [181, 256, 3.4], [191, 252, 1.4]], NIGHT); }
      else { const o = 1 + 0.25 * Math.sin(Math.PI * part(t, 0, 0.4)); peep(g, 163, 234, 10.5 * o, [0.3, -0.8], 0, { p: 0.34 }); peep(g, 199, 233, 12 * o, [-0.1, -0.8], 0, { p: 0.34 }); dot(g, 180, 257, 8, 7 * o, NIGHT); dot(g, 180, 260, 4.6, 3, HOT); }
      at(g, 222, 252, -0.5, 1, () => { quad(g, [-20, -9, 20, -9, 20, 9, -20, 9], NIGHT); quad(g, [-17.6, -6.6, 17.6, -6.6, 17.6, 6, -17.6, 6], PINK); quad(g, [-6, -6.6, 6, -6.6, 6, 6, -6, 6], BONE); });
      if (t >= 0) splat(g, 193, 206, 38, 7, outCubic(t / 0.25), [[-26, 4, 6, 18], [30, 4, 6, 30]], 0.42);
      g.restore();
      if (t >= 0 && off > 0) { const k = 1 + 0.2 * shake(t, 46); at(g, S[0], S[1], S[2], k, () => shoe(g)); if (off >= 1) at(g, 66, 82, 0, 1, () => { cut(g, Q.wad, PINK, (g) => dot(g, 30, 14, 16, 18, NIGHT)); line(g, [[-22, 3, 1], [-15, 11, 3.4], [-6, 13, 1]], BONE); }); }
    },
    over(g, Q, t) { burst(g, 193, 200, t, 21); },
  });

  // ============================================================ 2 THE CLASS BELOW. Today: gravity
  floor(1, 'class', 'The class below', {
    seed: 620000, at: [MID, 262], box: [60, TOP, 330, LOW - 4],
    make(Q, put) {
      put(blot('-9,-9! 399,-9! 399,469! -9,469!'), HOT);
      put(blot('22,66! 370,62! 374,236! 18,240!', { rough: 1.2 }), NIGHT); put(blot('32,76! 360,73! 363,225! 29,228!', { rough: 1 }), TEAL); put(merge(brush('40,206,2 90,196,10 130,200,2', { dry: 0.7 }), brush('250,92,1 310,88,7 352,92,1', { dry: 0.7 })), '#127f88');
      put(merge(brush('62,148,2 63,176,5 62,196,2'), brush('50,184,2 62,200,5 75,183,1.6')), BONE);
      put(blot('-9,-9! 399,-9! 399,44! -9,44!'), NIGHT); put(bar(0, TOP, 1), NIGHT); boards(put, 0, 42, 621);
      // what teachers find when they look up
      const P = []; for (const [x, y, r] of [[52, 40, 0.1], [84, 38, -0.16], [296, 40, -0.07], [338, 39, 0.2], [357, 38, -0.1]]) P.push([x, y, r]); Q.pencil = [fm('-4.6,0! 4.6,0! 4.6,30! -4.6,30!', { w: [2, 4], rough: 0.4 }), P];
      // left: asleep. right: this is not her first time
      put(merge(blot('-9,336 20,300 54,298 84,320 96,352 112,372 118,420! -9,420!', { rough: 1 }), comb('10,306 40,297 70,306 88,330', { n: 12, len: [8, 20], w: 9, dir: -Math.PI / 2 - 0.3 })), NIGHT);
      Q.brolly = fm('252,262! 256,218 286,186 330,178 374,190 402,222! 402,268! 384,256 366,266! 346,254 322,266! 300,254 278,266! 264,256', { w: [3, 8], rough: 1 }); Q.pane = merge(blot('330,176! 366,170! 410,200! 410,280! 366,266! 360,214'), blot('328,178! 296,214 278,266! 300,254 322,266! 322,214'));
      Q.girl = fm('296,300 300,282 330,276 358,284 364,312 356,344 330,354 304,342', { w: [2.4, 6] }); Q.girlHair = merge(blot('284,330! 288,284 312,264 346,264 372,284 378,336! 362,330! 360,302 346,292! 330,302! 316,291! 302,304 300,330!', { rough: 1 }));
      Q.girlBody = fm('270,420! 282,372 308,354 350,354 384,372 399,420!', { w: [2.4, 6] });
      // him
      Q.hair = merge(blot('195,142 160,138 140,152 114,154 104,178 82,192 84,220 68,240 78,268 72,296 90,312 100,336 292,336 302,312 318,296 312,268 322,240 306,220 308,192 286,178 276,154 250,152 230,138', { rough: 2 }), comb('88,300 72,240 104,170 195,136 286,170 318,240 302,300', { n: 40, len: [7, 19], w: 11 }));
      Q.face = fm('195,190 146,196 116,226 112,270 128,318 160,350 195,358 230,350 262,318 278,270 274,226 244,196', { w: [2.6, 7] }); Q.faceDark = merge(blot('262,180! 300,180! 300,370! 190,370! 226,346 250,312 262,266 262,220'), feather('260,206 263,262 250,312 226,346 200,362', { n: 20, len: [7, 22], w: 9, dir: Math.PI + 0.4, flat: 1 }));
      Q.fringe = blot('112,236! 104,186! 150,166! 195,176! 244,166! 286,186! 280,238! 262,214! 250,226! 232,200! 214,216! 196,196! 176,216! 160,200! 142,226! 128,214!', { rough: 1 });
      Q.ears = [fm('116,254 98,246 90,262 98,284 118,286', { w: [2, 5] }), fm('274,254 292,246 300,262 292,284 272,286', { w: [2, 5] })];
      Q.body = fm('82,424! 96,378 136,360 168,350 222,350 254,360 294,378 308,424!', { w: [3, 7] }); Q.bodyDark = merge(blot('240,340! 330,340! 330,430! 222,430!'), feather('242,350 232,390 222,424', { n: 9, len: [8, 20], w: 9, dir: Math.PI, flat: 1 }));
      Q.nose = fm('195,236 176,242 170,262 178,280 195,285 212,280 220,262 214,242', { w: [2.4, 6] });
      Q.sheet = fm('112,400! 284,398! 304,420! 90,420!', { w: [2, 5] }); Q.desk = merge(bar(LOW, 0)); Q.sum = merge(brush('150,400,1.6 140,420,2.4'), brush('244,400,1.6 256,420,2.4'), brush('106,408,1.4 290,407,2.2'));
      Q.under = []; boards((s, c) => Q.under.push([s, c]), LOW + 4, 460, 622);
    },
    back(g, Q) {
      pen(g, 'GRAVITY', 192, 106, 40, -0.02, BONE, 'Display'); dot(g, 62, 136, 9, 9, BONE); pen(g, 'thud', 55, 210, 16, -0.05, BONE);
      for (const [x, y, r] of Q.pencil[1]) at(g, x, y, r, 1, () => { cut(g, Q.pencil[0], SUN, (g) => { quad(g, [1, 0, 8, 0, 8, 40, 1, 40], HOT); }); quad(g, [-5, 25, 5, 25, 5, 33, -5, 33], PINK); quad(g, [-5, 23, 5, 23, 5, 26, -5, 26], NIGHT); });
      line(g, [[334, 180, 5], [331, 290, 5]], NIGHT); cut(g, Q.girlBody, TEAL, (g) => quad(g, [340, 340, 420, 340, 420, 440, 350, 440], NIGHT)); cut(g, Q.girl, BONE); Q.girlHair.fill(g, NIGHT); for (const x of [317, 345]) { peep(g, x, 316, 8.6, [-0.4, 0.8], 0.5); } line(g, [[324, 338, 1.4], [331, 337, 3], [338, 339, 1.4]], NIGHT); cut(g, Q.brolly, SUN, (g) => Q.pane.fill(g, NIGHT)); line(g, [[331, 170, 2], [330, 182, 5]], NIGHT);
      pen(g, 'z', 40, 284, 26, -0.1, BONE, 'Display'); pen(g, 'z', 56, 262, 19, 0.1, BONE, 'Display');
    },
    live(g, Q, t) {
      const h = t < 0 ? 0 : 1, jolt = shake(t, 30) * 6, dip = t < 0 ? 0 : 12 * Math.sin(Math.PI * part(t, 0, 0.26));
      cut(g, Q.body, SUN, (g) => { for (const y of [370, 392, 414]) line(g, [[70, y + 12, 9], [195, y, 9], [320, y + 12, 9]], HOT); Q.bodyDark.fill(g, NIGHT); });
      g.save(); g.translate(jolt * 0.6, dip); at(g, 195, 330, 0, 1 + (t < 0 ? 0 : 0.09 * Math.sin(Math.PI * part(t, 0.02, 0.36))), (g) => { g.translate(-195, -330); Q.hair.fill(g, NIGHT); }, 1 + (t < 0 ? 0 : 0.14 * Math.sin(Math.PI * part(t, 0.02, 0.4))));
      Q.ears.forEach((f) => cut(g, f, BONE)); cut(g, Q.face, BONE, (g) => { Q.faceDark.fill(g, NIGHT); }); Q.fringe.fill(g, NIGHT);
      // he looks up. Then he looks at what he has got
      const big = 27 + (h ? 5 * spring(t, 0, 0.3) : 0), k = h ? spring(t, 0.05, 0.25) : 0; peep(g, 157, 240, big, h ? [lerp(0.1, 0.62, k), lerp(-1, 0.1, k)] : [0.12, -1], 0, { p: h ? 0.3 : 0.42 }); peep(g, 233, 240, big, h ? [lerp(-0.1, -0.62, k), lerp(-1, 0.1, k)] : [-0.12, -1], 0, { p: h ? 0.3 : 0.42 });
      for (const [x, y] of [[134, 284], [144, 292], [132, 297]]) dot(g, x, y, 2, 2, HOT);
      if (!h) { dot(g, 195, 316, 25, 21, NIGHT); g.save(); g.beginPath(); g.ellipse(195, 316, 21, 17, 0, 0, TAU); g.clip(); dot(g, 195, 334, 17, 12, HOT); quad(g, [180, 292, 192, 292, 192, 308, 181, 308], BONE); quad(g, [203, 292, 214, 292, 212, 306, 203, 307], BONE); g.restore(); }
      else line(g, [[160, 326, 2], [172, 316, 6], [184, 325, 6], [196, 315, 6], [208, 325, 6], [220, 315, 6], [230, 322, 2]], NIGHT);
      cut(g, Q.nose, BONE); for (const x of [186, 204]) dot(g, x, 272, 4.4, 3.4, NIGHT, x < 190 ? -0.4 : 0.4);
      if (h) splat(g, 195, 262, 24, 12, outCubic(t / 0.2), [[-11, 8, 5, 16], [14, 4, 4.4, 30], [2, 12, 6, 26]], 0.8); g.restore();
      cut(g, Q.sheet, BONE, (g) => Q.sum.fill(g, NIGHT)); pen(g, 'O', 196, 411, 15, 0, HOT, 'Display'); pen(g, 'X', 124, 412, 13, 0.1, NIGHT, 'Display'); pen(g, 'X', 268, 412, 13, 0, NIGHT, 'Display');
      Q.desk.fill(g, NIGHT); for (const [s, c] of Q.under) s.fill(g, c);
    },
    over(g, Q, t) { burst(g, 195, 250, t, 33); },
  });

  // ============================================================ 3 THE TEACHERS' LOUNGE. That is what they do in there
  floor(2, 'lounge', 'Teachers\u2019 lounge', {
    seed: 630000, at: [MID, 330], box: [0, TOP, 390, LOW],
    make(Q, put) {
      put(blot('-9,-9! 399,-9! 399,469! -9,469!'), TEAL); put(blot('195,82 118,96 72,146 62,206 82,268 132,312 195,324 258,312 308,268 328,206 318,146 272,96', { rough: 1.6 }), NIGHT); put(blot('195,92 124,106 82,150 73,206 91,260 138,302 195,313 252,302 299,260 317,206 308,150 266,106', { rough: 1.2 }), SUN);
      put(merge(brush('78,204,7 195,201,6 314,204,7'), feather('90,264 140,304 195,315 252,304 300,262', { n: 26, len: [6, 20], w: 9, dir: -Math.PI / 2, flat: 1 })), NIGHT);
      put(merge(bar(0, TOP, 1), bar(LOW, 0)), NIGHT); stones(put, 0, 42, 631); bricks(put, LOW + 3, 460, 632);
      put(merge(comb('-9,417 195,416 399,417', { n: 40, len: [5, 15], w: 8, dir: -Math.PI / 2, flat: 1 }), brush('24,40,8 25,70,7'), brush('366,40,8 365,70,7')), NIGHT); put(brush('-9,69,13 195,70,14 399,69,13'), NIGHT); put(brush('-9,68,6 195,69,7 399,68,6'), BONE);
      Q.wing = merge(blot('0,40 -26,46 -50,78 -65,130 -70,184 -76,222! -56,212 -44,226! -30,214 -14,226! 0,216 14,226! 30,214 44,226! 56,212 76,222! 70,184 65,130 50,78 26,46', { rough: 1 })); Q.ribs = merge(brush('-72,214,1 -58,150,3.4 -22,58,1'), brush('-44,216,1 -34,150,3.4 -10,60,1'), brush('72,214,1 60,150,3 26,58,1'), brush('46,216,1 40,150,3 16,66,1')); Q.seam = brush('-8,46,1 14,110,5 4,170,5 18,220,1.4');
      Q.shoe = fm('-15,13 -18,-3 -12,-17 2,-20 13,-14 14,2 8,13', { w: [2.2, 5.4] });
      Q.skull = fm('0,224 -24,232 -37,254 -37,282 -24,303 0,310 24,303 37,282 37,254 24,232', { w: [2.4, 6.4] }); Q.skullDark = merge(blot('20,220! 50,220! 50,320! 10,320! 24,290 28,262'), feather('22,226 28,262 24,290 12,312', { n: 9, len: [5, 14], w: 7, dir: Math.PI, flat: 1 })); Q.ear = fm('32,262 48,268 58,304! 42,300 32,286', { w: [2, 5] });
      Q.bun = fm('0,-20 -20,-12 -22,6 -10,20 10,20 22,6 20,-12', { w: [2.4, 6] }); Q.hair = fm('-42,266 -32,290! -14,281 4,292! 20,281 34,290! 43,266 40,298 22,316 0,320 -22,316 -40,298', { w: [2, 5] }); Q.fringe = merge(blot('-42,262! -28,276! -34,300! -46,292!'), blot('42,262! 28,276! 34,300! 46,292!'));
      Q.tie = fm('-5,216! 5,216! 5,226! 30,276! 27,290! 14,284! -5,226!', { w: [2, 5] });
      Q.stache = blot('0,250 -12,240 -32,246 -44,264! -28,258 -10,262 0,256 10,262 28,258 44,264! 32,246 12,240');
      Q.mug = fm('-30,-44! 30,-45! 27,0! -26,1!', { w: [2.6, 7] }); Q.table = fm('112,372! 278,370! 284,384! 106,386!', { w: [2.4, 6] }); Q.legs = merge(brush('195,384,16 195,418,20'), brush('150,417,8 195,404,14 240,417,8')); Q.sign = fm('136,384! 254,382! 256,412! 134,414!', { w: [2.2, 5.6] });
    },
    live(g, Q, t) {
      const h = t < 0 ? 0 : 1, wide = h ? spring(t, 0.08, 0.26) : 0;
      const bat = (x, s, sway, her) => at(g, x, 69, sway, 1, () => {
        for (const d of [-15, 15]) tube(g, [[d, 4, 17], [d * 0.8, 58, 19]], her ? BONE : HOT, { w: [2, 5], ink: NIGHT, inside: her ? (g, s, N) => stripes(g, s, N, { gap: 9, start: 1, color: HOT, bow: 3 }) : null });
        for (const d of [-16, 16]) at(g, d, 0, d * 0.006, 1, () => { cut(g, Q.shoe, her ? HOT : BONE, (g) => quad(g, [4, -30, 30, -30, 30, 30, 2, 30], NIGHT)); line(g, [[-10, 0, 1], [-9, -9, 3], [-4, -14, 1]], her ? BONE : NIGHT); });
        const puff = 1 + 0.1 * Math.sin(Math.PI * part(t, 0.03, 0.35)) * h; at(g, 0, 0, 0, puff, () => { Q.wing.fill(g, NIGHT); Q.ribs.fill(g, her ? HOT : TEAL); Q.seam.fill(g, BONE); }, 0.9);
        const jerk = h ? shake(t, 36, x) * 5 : 0; g.translate(jerk, 191 + (h ? 5 * wide : 0)); g.scale(1.2, 1.2); g.translate(0, -222);
        for (const e of [1, -1]) at(g, 0, 0, 0, e, () => { cut(g, Q.ear, BONE, (g) => quad(g, [38, 272, 46, 276, 52, 296, 42, 292], NIGHT)); }, 1);
        if (her) at(g, 0, 326, shake(t, 30) * 0.3, 1, () => { cut(g, Q.bun, HOT, (g) => { quad(g, [6, -24, 30, -24, 30, 24, 0, 24], NIGHT); line(g, [[-14, -4, 1], [-6, -10, 3], [0, -8, 1]], BONE); }); at(g, 0, 0, 0.5, 1, () => { quad(g, [-29, -4, 27, -4, 34, 0, 27, 4, -29, 4], NIGHT); quad(g, [-27, -2, 27, -2, 27, 2, -27, 2], SUN); }); });
        cut(g, Q.skull, BONE, (g) => { if (!her) Q.skullDark.fill(g, NIGHT); });
        const L = [clamp((195 - x) / 90, -1, 1) * 0.75, 0.75];
        if (her) { cut(g, Q.hair, HOT, (g) => { quad(g, [16, 240, 60, 240, 60, 330, 4, 330, 18, 300], NIGHT); for (const x of [-24, -10]) line(g, [[x, 290, 1], [x + 3, 302, 2.6], [x + 10, 312, 1]], NIGHT); }); }
        else Q.fringe.fill(g, NIGHT);
        // upside down: the mouth is on top
        for (const E of [-17, 17]) { const e = her ? E : E * 1.12, r = 11; peep(g, e, 266, r + 3 * wide, h && t > 0.06 ? L : [0, 0], h && t > 0.06 ? 0 : 1, { p: 0.3, white: h ? SUN : BONE }); if (!h) line(g, her ? [[e - 13, 266, 1], [e - 17, 271, 3], [e - 20, 272, 1]] : [[e - 11, 279, 1], [e, 283, 5], [e + 11, 279, 1]], NIGHT); }
        if (her) { ring(g, -17, 266, 17, 17, 3.4, NIGHT); ring(g, 17, 266, 17, 17, 3.4, NIGHT); line(g, [[-35, 264, 2], [-46, 292, 2.6], [-38, 334, 2]], SUN); line(g, [[35, 264, 2], [48, 296, 2.6], [40, 340, 2]], SUN); }
        if (h) { dot(g, 0, 241, 9, 5 + 2 * wide, NIGHT); quad(g, [-6, 246.5, -1, 247, -3.6, 240], BONE); quad(g, [1, 247, 6, 246.5, 3.6, 240], BONE); } else line(g, [[-9, 240, 1.4], [0, 236, 3.6], [9, 240, 1.4]], NIGHT);
        if (!her) { Q.stache.fill(g, NIGHT); at(g, 0, 222, h ? shake(t, 18) * 0.5 : 0, 1, () => { g.translate(0, -222); cut(g, Q.tie, SUN, (g) => { for (const y of [238, 258, 278, 298]) quad(g, [-20, y, 20, y - 12, 20, y - 4, -20, y + 8], HOT); }); }); }
      });
      Q.legs.fill(g, NIGHT); cut(g, Q.table, HOT, (g) => quad(g, [216, 360, 300, 360, 300, 400, 206, 400], NIGHT)); cut(g, Q.sign, BONE); pen(g, 'NAP 8 TO 3', 195, 399, 18, -0.02, NIGHT, 'Display');
      bat(80, 1, h ? shake(t, 13) * 0.09 : 0, true); bat(310, 1, h ? -shake(t, 13) * 0.09 : 0, false);
      // coffee, with something in it
      at(g, 195, 371 - (h ? 9 * Math.sin(Math.PI * part(t, 0, 0.22)) : 0), h ? shake(t, 34) * 0.12 : 0, 1, () => { ring(g, 34, -23, 11, 12, 8, NIGHT); ring(g, 34, -23, 11, 12, 3.6, BONE); cut(g, Q.mug, BONE, (g) => { quad(g, [22, -60, 50, -60, 50, 20, 18, 20], NIGHT); }); dot(g, 0, -44, 31, 8, NIGHT); if (h) dot(g, 0, -43, 26, 5.4, BLUE); else dot(g, 0, -43, 26, 5.4, HOT); at(g, -6, -19, -0.02, 1, () => { pen(g, 'No.1', 3, 0, 17, 0, NIGHT, 'Display'); });
        if (!h) for (const d of [-10, 8]) line(g, [[d, -56, 1], [d - 6, -68, 3.4], [d + 4, -80, 3.4], [d - 2, -94, 1]], NIGHT); });
      if (h) { const k = outCubic(t / 0.3); wet(g, [run(174, 330, 8, 26 * k), run(208, 331, 7, 14 * k)]); }
    },
    over(g, Q, t) { burst(g, 195, 322, t, 41, { fan: 2, v: 340 }); },
  });

  // ============================================================ 4 THE CELLAR. Tuesday's lunch has been on since Tuesday
  floor(3, 'cellar', 'Tuesday\u2019s lunch', {
    seed: 640000, at: [MID, 176], box: [0, TOP, 390, LOW],
    make(Q, put) {
      put(blot('-9,-9! 399,-9! 399,469! -9,469!'), NIGHT); put(blot('-9,120! 40,92 60,60 120,70 150,46 195,52 240,44 262,66 330,58 352,98 399,112! 399,420! -9,420!', { rough: 2 }), HOT); put(feather('-6,128 40,96 60,66 120,74 150,52 195,57 240,50 262,71 330,64 352,102 396,118', { n: 46, len: [6, 22], w: 10, dir: Math.PI / 2, flat: 1 }), NIGHT);
      put(bar(0, TOP, 1), NIGHT); bricks(put, 0, 42, 632); put(bar(LOW, 0), NIGHT); stones(put, LOW, 460, 641);
      // the boiler it stands on, and what comes out of the wall
      put(merge(blot('34,420! 44,366 66,350! 324,350! 346,366 356,420!', { rough: 1 }), brush('22,60,30 24,300,30 40,392,30'), brush('8,150,8 42,150,8'), brush('8,262,8 42,262,8'), brush('368,190,26 366,320,26 346,396,26'), brush('352,300,8 384,300,8')), NIGHT); put(merge(brush('14,64,1.6 16,180,5 16,250,2'), brush('362,206,1.6 361,280,4 360,310,1')), BONE);
      Q.mouth = blot('84,412! 92,376 116,362! 274,362! 298,376 306,412!', { rough: 1 }); Q.fire = [blot('86,414! 96,384 104,398! 116,366 130,392! 148,362 164,394! 184,364 200,396! 220,360 236,392! 254,366 266,394! 284,376 304,414!', { rough: 1 }), blot('100,414! 112,392 126,406! 146,382 162,406! 188,384 204,406! 226,380 242,406! 262,388 288,414!', { rough: 1 })];
      Q.bars = merge(...[112, 142, 172, 202, 232, 262, 288].map((x) => brush(`${x},358,7 ${x},420,7`)));
      // the pot
      Q.pot = fm('78,246! 312,246! 318,262! 306,268 326,300 316,344 282,372 195,378 108,372 74,344 64,300 84,268 72,262!', { w: [2, 4] }); Q.shine = merge(brush('88,276,1 78,306,7 90,344,2'), brush('100,284,1 94,304,4 98,322,1'), brush('84,253,2 150,255,4 250,254,3 300,253,1')); Q.rim = brush('314,300,1 308,340,4 284,364,1'); Q.lugs = [fm('70,276 48,274 40,292 50,312 70,312! 70,300! 56,298 54,288 70,288!', { w: [1, 2] })];
      Q.spill = fm('88,240 96,226 140,219 195,217 250,219 294,226 302,240 300,250 288,254 284,282 276,288 270,280 268,258 214,260 206,274 198,262 150,260 146,300 138,316 128,302 126,260 108,258 92,250', { w: [2, 5] });
      // it
      Q.eye = fm('195,120 148,132 124,170 126,214 146,246 244,246 264,214 266,170 242,132', { w: [3, 8] }); Q.eyeDark = merge(blot('250,110! 300,110! 300,270! 200,270! 236,236 250,196 248,156'), feather('246,140 250,196 236,236 210,258', { n: 13, len: [8, 22], w: 9, dir: Math.PI, flat: 1 })); Q.warts = [[142, 156, 5], [138, 200, 4], [152, 226, 6], [196, 128, 4], [230, 137, 5]];
      Q.lid = fm('-84,8! -78,-10 -40,-30 0,-34 40,-30 78,-10 84,8!', { w: [2.4, 5] }); Q.lidHi = merge(brush('-66,-8,1 -40,-22,5 -14,-27,1'), brush('-80,3,1.4 0,3,3 78,3,1.4'));
      Q.tag = fm('-52,-17! 52,-19! 54,17! -50,19!', { w: [2.2, 5.6] });
    },
    back(g, Q) {
      Q.mouth.fill(g, HOT); Q.fire[0].fill(g, SUN); Q.fire[1].fill(g, BONE); Q.bars.fill(g, NIGHT);
    },
    live(g, Q, t) {
      const h = t < 0 ? 0 : 1, y = h ? -10 * Math.sin(Math.PI * part(t, 0, 0.3)) + shake(t, 40) * 4 : 0, k = h ? spring(t, 0.02, 0.24) : 0, sh = shake(t, 38) * 0.03;
      // how done it is
      dot(g, 340, 134, 37, 37, NIGHT); dot(g, 338, 132, 31, 31, BONE); quad(g, [351, 166, 366, 158, 372, 200, 358, 200], NIGHT); g.save(); g.beginPath(); g.moveTo(338, 132); g.arc(338, 132, 30, -0.3, 0.75); g.closePath(); g.fillStyle = HOT; g.fill(); g.restore(); pen(g, 'raw', 322, 121, 14, -0.3, NIGHT); pen(g, 'NO', 353, 137, 14, 0.2, BONE, 'Display'); pen(g, 'lunch', 336, 150, 13, 0, NIGHT); { const a = lerp(-1.6, 0.35, h ? clamp(spring(t, 0.1, 0.35), 0, 1.2) : 0.62); line(g, [[338, 132, 7], [338 + Math.cos(a) * 26, 132 + Math.sin(a) * 26, 1.6]], NIGHT); dot(g, 338, 132, 4.5, 4.5, NIGHT); }
      const arm = (P, s) => tube(g, P, TEAL, { w: [2.6, 7], ink: NIGHT, inside: (g, q, N) => { combed(g, q, N, 0.3, NIGHT, s); } }), cups = (L) => { for (const [x, y, r] of L) { dot(g, x, y, r + 1.6, r + 1.6, NIGHT); dot(g, x - 0.6, y - 0.6, r, r, BONE); } };
      // one arm holds the lid, like a waiter. Then it lets go
      const drop = part(t, 0.06, 0.3), fly = h ? inCubic(drop) : 0, lx = lerp(72, 197, outCubic(drop)), ly = h ? lerp(140, 126, fly) - 46 * Math.sin(Math.PI * drop) + (drop >= 1 ? -7 * Math.abs(shake(t, 26)) : 0) : 140;
      arm(h ? [[110, 262, 40], [84, 236, 32], [62 - 8 * k, 206, 24], [70 - 14 * k, 176 - 6 * k, 17], [56 - 10 * k, 150 - 16 * k, 10]] : [[110, 262, 40], [78, 244, 32], [58, 214, 24], [62, 184, 17], [84, 160, 11]], 4);
      cups(h ? [[72, 226, 5], [58, 204, 4.4], [58, 184, 3.4]] : [[70, 236, 5], [56, 214, 4.4], [56, 194, 3.6]]);
      // the other one has a spoon
      arm(h ? [[282, 262, 40], [312, 238, 31], [326, 212 - 6 * k, 23], [314, 190 - 16 * k, 14]] : [[282, 262, 40], [314, 246, 31], [330, 222, 23], [312, 202, 14]], 7); at(g, h ? 312 : 310, h ? 190 - 16 * k : 200, h ? -0.5 - 0.35 * k : -0.5, 1, () => { line(g, [[4, 14, 9], [-6, -26, 8]], NIGHT); line(g, [[4, 13, 4.4], [-6, -26, 4]], BONE); dot(g, -9, -36, 11, 14, NIGHT, -0.2); dot(g, -10, -37, 7.6, 10.4, BONE, -0.2); if (!h) dot(g, -10, -36, 5, 7, SUN, -0.2); }); cups(h ? [[318, 246, 4.6], [332, 222, 4]] : [[318, 254, 4.6], [334, 232, 4]]);
      g.save(); g.translate(0, y); at(g, 195, 250, sh, 1 + 0.1 * Math.sin(Math.PI * part(t, 0, 0.26)) * h, () => { g.translate(-195, -250); cut(g, Q.eye, TEAL, (g) => { Q.eyeDark.fill(g, NIGHT); }); for (const [x, y, r] of Q.warts) dot(g, x, y, r, r * 0.8, NIGHT);
        if (!h || t < 0.03) peep(g, 195, 188, 47, [0.05, -0.62], 0, { p: 0.36, iris: SUN, slit: 0.5 });
        else { const q = clamp(k, 0.7, 1.15); line(g, [[141, 176, 2], [158, 196 + 2 * q, 9], [195, 200 + 6 * q, 13], [232, 196 + 2 * q, 9], [249, 176, 2]], NIGHT); for (const [x0, y0, x1, y1] of [[162, 206, 154, 215], [180, 211, 177, 219], [211, 211, 214, 219], [229, 206, 237, 214], [146, 164, 160, 176], [150, 150, 170, 168], [244, 164, 230, 176], [240, 150, 220, 168]]) line(g, [[x0, y0, 5], [x1, y1, 1.4]], NIGHT); } }, 1);
      if (h) splat(g, 195, 166, 33, 5, outCubic(t / 0.18), [[-24, 5, 7, 52], [25, 5, 7, 34]], 0.55); g.restore();
      cut(g, Q.spill, SUN, (g) => { quad(g, [255, 220, 320, 220, 320, 300, 250, 300], NIGHT); }); for (const [c, x, yy, r] of [['H', 122, 234, -0.2], ['E', 165, 231, 0.16], ['L', 208, 233, -0.12], ['P', 246, 232, 0.2]]) pen(g, c, x, yy + (h ? shake(t, 30, x) * 7 : 0), 22, r + (h ? shake(t, 20, x) : 0), NIGHT, 'Display');
      Q.lugs.forEach((f) => { f.black(g, NIGHT); at(g, 390, 0, 0, -1, () => f.black(g, NIGHT), 1); }); cut(g, Q.pot, NIGHT); Q.shine.fill(g, BONE); Q.rim.fill(g, HOT); at(g, 0, 0, 0, 1, () => { g.save(); g.beginPath(); g.rect(60, 236, 270, 90); g.clip(); g.beginPath(); g.rect(100, 246, 50, 90); g.rect(196, 246, 22, 40); g.rect(262, 246, 30, 60); g.clip(); cut(g, Q.spill, SUN); g.restore(); });
      at(g, 200, 326, -0.04 + (h ? shake(t, 26) * 0.14 : 0), 1, () => { cut(g, Q.tag, BONE); pen(g, 'TUESDAY', 0, 1, 20, 0, NIGHT, 'Display'); });
      at(g, lx, ly, h ? lerp(0.12, -0.16, drop) + shake(t, 30) * 0.2 * (drop >= 1 ? 1 : 0) + Math.sin(Math.PI * drop) * 0.5 : 0.12, 1, () => { g.scale(0.88, 0.88); dot(g, 0, -38, 12, 9, NIGHT); dot(g, -1, -39, 7, 5, SUN); cut(g, Q.lid, NIGHT); Q.lidHi.fill(g, BONE); });
    },
    over(g, Q, t) { burst(g, 195, 172, t, 54); },
  });

  // ============================================================ 5 LOST PROPERTY. Everything anybody ever lost, and he wears it
  floor(4, 'lost', 'Lost Property', {
    seed: 650000, at: [MID, 72], box: [112, TOP, 330, 354],
    make(Q, put) {
      put(blot('-9,-9! 399,-9! 399,469! -9,469!'), LOUD);
      // shelves up to the ceiling, both sides, full
      put(merge(blot('-9,40! 58,40! 50,80 62,120 46,170 52,230 30,300 40,420! -9,420!', { rough: 1.4 }), feather('56,44 50,80 60,120 46,170 50,230 32,298', { n: 24, len: [8, 26], w: 10, dir: 0, flat: 1 }), blot('399,40! 336,40! 344,84 330,130 346,180 338,240 362,300 350,420! 399,420!', { rough: 1.4 }), feather('338,44 344,84 332,130 346,180 340,240 360,298', { n: 24, len: [8, 26], w: 10, dir: Math.PI, flat: 1 })), NIGHT);
      put(bar(0, TOP, 1), NIGHT); stones(put, 0, 42, 641); put(bar(LOW, 0), NIGHT); stones(put, LOW, 460, 651);
      put(blot('-9,420! -9,330 40,318 84,300 130,286 195,280 262,286 306,298 350,316 399,330! 399,420!', { rough: 1.6 }), NIGHT); put(comb('-6,332 40,320 84,302 130,288', { n: 14, len: [6, 18], w: 9 }), NIGHT);
      // things on the shelves that look at you
      Q.horn = fm('-34,-40 0,-52 34,-40 30,-30 12,-18 10,20 26,40 44,30! 52,42! 26,58 0,44 -8,18 -12,-18 -30,-30', { w: [2.6, 7] });
      Q.bear = { head: fm('0,-32 -28,-24 -34,2 -22,24 0,30 22,24 34,2 28,-24', { w: [2.6, 7] }), ear: fm('-14,-12 0,-18 14,-10 14,8 0,14 -14,8', { w: [2.4, 5] }), body: fm('0,14 -30,22 -40,60 -24,92 24,92 40,60 30,22', { w: [2.6, 7] }) };
      Q.boot = fm('-14,-34! 14,-36! 15,-6 34,2 38,18! -16,20! -15,-6', { w: [2.4, 6] }); Q.shoe = fm('-22,-20! 6,-22! 12,-8 34,2 40,16! -24,17!', { w: [2.4, 6] }); Q.mitt = fm('-12,20! 12,20! 15,-6 8,-24 -8,-24 -14,-10 -26,-10 -28,2 -13,8', { w: [2.2, 5.6] }); Q.globe = fm('0,-26 -24,-14 -26,8 -12,24 12,24 26,8 24,-14', { w: [2.4, 6] }); Q.land = merge(blot('-24,-14 -6,-22 2,-8 -10,4 -4,14 -14,22 -26,8'), blot('8,-20 22,-8 24,6 12,10 8,-4')); Q.ball = fm('-28,0 -14,-15 14,-15 28,0 14,15 -14,15', { w: [2.4, 6] });
      Q.gum = fm('-24,-8 -10,-14 0,-10 10,-14 24,-8 20,6 0,10 -20,6', { w: [2.2, 5] }); Q.racket = fm('0,-34 -20,-24 -22,2 -8,20 8,20 22,2 20,-24', { w: [2.4, 6] }); Q.box = fm('-34,-18! 34,-20! 35,20! -33,21!', { w: [2.4, 6] }); Q.sock = fm('-10,-30! 10,-30! 11,0 30,12 28,24 6,24 -10,12', { w: [2.4, 5.6] }); Q.cup = fm('-20,-24! 20,-24! 14,2 4,8! 5,20! 14,26! -14,26! -5,20! -4,8! -14,2', { w: [2.4, 6] });
      Q.brolly = fm('-46,8! -34,-20 0,-34 34,-20 46,8! 30,0 16,8! 0,0 -16,8! -30,0', { w: [2.4, 6.4] });
      // the one who lives here
      Q.head = fm('195,196 150,206 132,240 138,284 166,310 224,310 252,284 258,240 240,206', { w: [2.6, 7] }); Q.headDark = merge(blot('240,190! 280,190! 280,330! 190,330! 230,290 242,250'), feather('240,210 244,250 230,290 204,308', { n: 14, len: [7, 22], w: 9, dir: Math.PI, flat: 1 }));
      Q.wool = [fm('140,218 116,216 104,240 110,276 126,298 142,292 134,256', { w: [2.4, 6] }), fm('250,218 274,216 286,240 280,276 264,298 248,292 256,256', { w: [2.4, 6] })]; Q.scarf = fm('128,282 160,294 195,298 230,294 262,282 272,306 250,326 195,334 140,326 118,306', { w: [2.6, 7] });
      // what he has got on: [shape, height, ...]
      Q.hats = [
        [fm('-68,8 -62,-14 -52,-36 0,-43 52,-36 62,-14 68,8 0,14', { w: [2.6, 7] }), 34, BONE, (g) => { quad(g, [44, -50, 80, -50, 80, 20, 40, 20, 50, -14], NIGHT); for (const x of [-46, -28, -8, 14, 32]) line(g, [[x, -36, 1], [x - 3, -12, 3.4], [x - 2, 6, 1]], NIGHT); }],
        [fm('-62,4! -43,-3! -40,-30! 40,-31! 43,-3! 62,4! 0,10', { w: [2.4, 6] }), 28, TEAL, (g) => { quad(g, [-60, -13, 60, -13, 60, -4, -60, -4], SUN); quad(g, [28, -40, 80, -40, 80, 20, 26, 20], NIGHT); }],
        [fm('-38,4! -35,-20 0,-31 32,-20 37,-3 74,2 70,8 0,7', { w: [2.4, 6] }), 26, HOT, (g) => { line(g, [[-10, -30, 1], [-18, -12, 3], [-16, 4, 1]], NIGHT); line(g, [[8, -30, 1], [14, -12, 3], [12, 4, 1]], NIGHT); quad(g, [26, -40, 80, -40, 80, 0, 24, 0], NIGHT); dot(g, -2, -10, 8, 8, BONE); }],
        [fm('-34,4! -40,-28! -18,-13! 0,-34! 18,-13! 40,-28! 34,4!', { w: [2.4, 6] }), 15, SUN, (g) => { dot(g, 0, -5, 4.4, 4.4, HOT); quad(g, [24, -40, 60, -40, 60, 20, 20, 20], NIGHT); dot(g, -20, -4, 3.4, 3.4, HOT); }],
        [fm('-22,4! -2,-46! 20,4! 0,8', { w: [2.4, 6] }), 0, LILAC, (g) => { for (const [x, y] of [[-10, -4], [2, -12], [-3, -28], [8, -1]]) dot(g, x, y, 3.4, 3.4, SUN); quad(g, [9, -50, 40, -50, 40, 10, 12, 10], NIGHT); }]];
      Q.glove = fm('0,-24 -14,-20 -18,2 -12,22! 12,22! 16,8 28,2 26,-8 14,-6 12,-20', { w: [2.4, 6] });
    },
    back(g, Q, all) {
      const put = (f, c, x, y, r, z, fn, ink) => at(g, x, y, r, z, () => cut(g, f, c, fn, ink)), half = (x) => (g) => quad(g, [x, -80, 90, -80, 90, 90, x - 6, 90], NIGHT);
      // left
      if (all) { put(Q.horn, SUN, 54, 220, -0.35, 1.25, (g) => { dot(g, 0, -42, 27, 8, NIGHT); quad(g, [4, -30, 40, -30, 60, 70, 2, 60], NIGHT); }); at(g, 54, 102, 0.1, 1, () => { line(g, [[0, 30, 9], [0, 70, 9]], NIGHT); line(g, [[0, 30, 4], [0, 70, 4]], BONE); cut(g, Q.racket, BONE, (g) => { for (const d of [-12, -3, 6, 15]) { line(g, [[d, -40, 2], [d, 30, 2]], NIGHT); line(g, [[-30, d - 6, 2], [30, d - 6, 2]], NIGHT); } }); ring(g, 0, -7, 20, 26, 5, HOT); }); for (const x of [361, 379]) peep(g, x, 252, 5.4, [-0.6, 0.1], 0.3, { p: 0.5 }); }
      // right: he has waited longer than anybody
      at(g, 318, 214, 0.04, 1, () => { cut(g, Q.bear.body, HOT, half(22)); for (const s of [-1, 1]) at(g, s * 26, -26, 0, s, () => { cut(g, Q.bear.ear, HOT); dot(g, 0, 0, 6, 6, NIGHT); }, 1); cut(g, Q.bear.head, HOT, half(18)); dot(g, 0, 10, 14, 11, BONE); dot(g, 0, 5, 6, 4, NIGHT); line(g, [[0, 8, 2], [0, 14, 2], [5, 16, 1]], NIGHT); peep(g, -13, -8, 6.4, [-0.4, 0.4], 0, { p: 0.5 }); line(g, [[8, -13, 3], [18, -3, 3]], NIGHT); line(g, [[18, -13, 3], [8, -3, 3]], NIGHT); line(g, [[13, -3, 1.6], [16, 12, 1.6], [12, 20, 1]], NIGHT); });
      put(Q.brolly, TEAL, 322, 128, 0.3, 0.95, (g) => { quad(g, [22, -50, 60, -50, 60, 20, 28, 20], NIGHT); line(g, [[-14, -26, 1], [-28, -8, 3]], BONE); });
      for (const f of Q.wool) { cut(g, f, HOT, (g) => { for (const x of [112, 122, 132, 262, 272, 282]) line(g, [[x, 212, 1], [x - 4, 250, 3], [x + 4, 300, 1]], NIGHT); }); }
    },
    live(g, Q, t) {
      const h = t < 0 ? 0 : 1, k = h ? spring(t, 0, 0.34) : 0, dip = h ? 13 * Math.sin(Math.PI * part(t, 0, 0.24)) : 0;
      g.save(); g.translate(0, dip); cut(g, Q.head, BONE, (g) => Q.headDark.fill(g, NIGHT));
      const r = h ? 21 : 19; for (const s of [-1, 1]) peep(g, 195 + s * 24, h ? 249 : 246, r, h ? [-s * 0.1, -0.32] : [0.15 * s * -1, -0.3], h ? 0 : 0.3, { p: h ? 0.3 : 0.4 }); if (h) line(g, [[166, 220, 1], [172, 214, 2]], NIGHT);
      dot(g, 196, 270, 12, 10.6, NIGHT); dot(g, 195, 269, 9, 7.6, HOT); dot(g, 192, 266, 2.6, 2, BONE);
      cut(g, Q.scarf, BONE, (g) => { for (const x of [126, 156, 186, 216, 246]) quad(g, [x, 270, x + 14, 270, x + 8, 345, x - 6, 345], TEAL); quad(g, [240, 270, 290, 270, 290, 345, 226, 345], NIGHT); });
      // five hats. The ink presses them down to half of that
      let y = 212 + 10 * k; Q.hats.forEach(([f, up, c, fn], i) => { const q = h ? 1 - 0.42 * k : 1, w = h ? 1 + 0.07 * k : 1, last = i === 4; if (last && h) return; at(g, 195 + (h ? shake(t, 24, i) * i * 3 : 0) + [0, 2, -4, 3, 1][i], y, [0, -0.05, 0.07, -0.08, 0.06][i] * (h ? 1.8 : 1), w, () => cut(g, f, c, fn), lerp(1, q + 0.1, 1)); y -= up * q; });
      if (h) { splat(g, 195, y - 12, 36, 9, outCubic(t / 0.2), [[-25, 2, 7, 26], [28, 2, 6, 40], [8, 6, 7, 18]], 0.5); const a = part(t, 0.02, 0.5), f = Q.hats[4]; at(g, lerp(195, 272, outCubic(a)), lerp(80, 192, a) - 60 * Math.sin(Math.PI * a * 0.9), 2.3 * outCubic(a), 1, () => cut(g, f[0], f[2], f[3])); } g.restore();
      heap(g, Q, !h);
    },
    over(g, Q, t) { burst(g, 195, 78 + 50 * part(t, 0, 0.2), t, 65, { fan: 2.9 }); },
  });
  /* the rest of it, in front of him. all: what never moves as well */
  function heap(g, Q, all) {
    const put = (f, c, x, y, r, z, fn, ink) => at(g, x, y, r, z, () => cut(g, f, c, fn, ink)), half = (x) => (g) => quad(g, [x, -80, 90, -80, 90, 90, x - 6, 90], NIGHT);
    if (all) put(Q.boot, TEAL, 25, 332, -0.12, 1.1, half(24)); put(Q.globe, TEAL, 97, 337, 0.2, 1.05, (g) => { Q.land.fill(g, SUN); half(18)(g); }); put(Q.cup, SUN, 304, 340, 0.16, 1.05, half(10)); if (all) put(Q.ball, HOT, 350, 344, -0.3, 1, (g) => { half(20)(g); line(g, [[-14, 0, 3], [8, 0, 3]], BONE); for (const x of [-9, -2, 5]) line(g, [[x, -5, 2.4], [x, 5, 2.4]], BONE); });
    put(Q.glove, HOT, 147, 335, -0.4, 1, (g) => { quad(g, [-40, 12, 40, 12, 40, 30, -40, 30], BONE); half(8)(g); }); put(Q.mitt, SUN, 250, 336, 0.35, 1.05, (g) => { for (const [x, y] of [[-6, -14], [4, -4], [-6, 6]]) dot(g, x, y, 3.4, 3.4, HOT); quad(g, [-40, 13, 40, 13, 40, 30, -40, 30], BONE); half(9)(g); });
    if (all) {
    put(Q.shoe, HOT, 40, 392, 0.06, 1.05, (g) => { quad(g, [-40, 9, 60, 9, 60, 30, -40, 30], BONE); for (const d of [0, 9]) line(g, [[2 + d, -12 + d * 0.5, 3], [10 + d, -5 + d * 0.5, 3]], BONE); }); put(Q.sock, BONE, 350, 388, 0.1, 1, (g) => { for (const y of [-24, -10, 4]) quad(g, [-40, y, 40, y, 40, y + 7, -40, y + 7], TEAL); half(14)(g); });
    put(Q.box, SUN, 128, 386, -0.03, 1.25, half(30)); pen(g, 'my mind', 126, 386, 20, -0.04, NIGHT); at(g, 214, 382, 0.05, 1.15, () => { cut(g, Q.gum, HOT); quad(g, [-17, -5, 17, -5, 14, 3, -14, 3], NIGHT); for (let i = 0; i < 6; i++) quad(g, [-15 + i * 5.1, -5, -10.6 + i * 5.1, -5, -11 + i * 5.1, 1.6, -14.4 + i * 5.1, 1.6], i === 4 ? SUN : BONE); });
    at(g, 290, 392, -0.05, 1, () => { quad(g, [-24, -15, 22, -16, 23, 14, -23, 15], NIGHT); quad(g, [-20, -11, 18, -12, 19, 10, -19, 11], LILAC); line(g, [[-14, 0, 3], [-4, 0, 3]], BONE); line(g, [[-9, -5, 3], [-9, 5, 3]], BONE); dot(g, 5, 3, 3, 3, HOT); dot(g, 12, -2, 3, 3, HOT); });
    }
    tag(g, '1 kid, 1974', 195, 326, -0.05, 84); if (all) tag(g, '1 dad', 366, 268, 0.08, 44);
  }

  // ============================================================ 6 THE PIPES. He has been on his way to school for a while
  floor(5, 'pipes', 'The pipes', {
    seed: 660000, at: [MID, 262], till: 236, box: [0, TOP, 390, LOW],
    make(Q, put) {
      put(blot('-9,-9! 399,-9! 399,469! -9,469!'), NIGHT);
      // a pipe big enough to be a street, and a light at its end
      put(blot('195,56 108,72 44,130 20,214 40,310 90,372 195,396 300,372 350,310 370,214 346,130 282,72', { rough: 1 }), BONE); put(blot('195,68 114,83 54,137 32,214 50,304 98,362 195,384 292,362 340,304 358,214 336,137 276,83', { rough: 1.2 }), NIGHT); put(blot('195,80 122,94 68,144 48,214 62,296 104,350 195,372 286,350 328,296 342,214 322,144 268,94', { rough: 1.4 }), SUN);
      put(merge(feather('66,150 48,214 62,296 104,350', { n: 20, len: [8, 24], w: 10, dir: 0, flat: 1 }), feather('322,144 342,214 328,296 286,350', { n: 20, len: [8, 26], w: 10, dir: Math.PI, flat: 1 })), NIGHT);
      const bolts = []; for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; bolts.push([195 + Math.cos(a) * 169, 226 + Math.sin(a) * 164]); } Q.bolts = bolts;
      put(merge(brush('-9,96,26 26,98,26 34,60,26')), TEAL); put(merge(brush('-9,90,2 20,91,4 28,60,2')), BONE); put(merge(brush('16,84,5 17,112,5')), NIGHT);
      put(merge(bar(0, TOP, 1), bar(LOW, 0)), NIGHT); stones(put, 0, 42, 651); bricks(put, LOW + 3, 460, 662);
      Q.water = merge(blot('-9,346! 30,340 70,350 110,341 150,350 195,341 240,350 285,341 330,350 365,341 399,347! 399,418! -9,418!', { rough: 1 })); Q.waves = merge(brush('-6,356,1.4 30,350,4 70,360,4 110,351,4 146,359,1'), brush('210,353,1 240,360,4 285,351,4 330,360,4 390,352,1.4'), brush('20,382,1 60,376,3.4 110,384,1'), brush('190,378,1 230,384,3.4 290,377,1'), brush('310,396,1 350,391,3 384,397,1'), brush('110,402,1 160,397,3 210,403,1')); Q.lip = brush('-6,347,3 30,341,6 70,351,6 110,342,6 150,351,6 195,342,6 240,351,6 285,342,6 330,351,6 365,342,6 396,348,3');
      // him. 0,0 is the hinge of the jaw, and the snout points left
      Q.up = fm('30,20! 34,-20 18,-46 -4,-60 -24,-58 -40,-40 -84,-32 -130,-28 -152,-40 -176,-38 -188,-20 -184,-4 -160,0! -20,4! 0,12!', { w: [2.6, 7.4], rough: 1 }); Q.low = fm('26,-10! 0,0! -30,6! -160,2! -176,8 -174,22 -150,32 -80,40 -20,52 20,50 44,20!', { w: [2.6, 7.4], rough: 1 });
      const T = (n, x0, x1, s, y0) => { const o = []; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / n), w = (x1 - x0) / n; o.push(fm(`${x},${y0}! ${x + w * 0.86},${y0}! ${x + w * 0.42},${y0 + s * (i % 2 ? 15 : 21)}!`, { w: [1.2, 2.6], rough: 0.3 })); } return o; }; Q.tUp = T(8, -178, -26, 1, -3); Q.tLow = T(8, -166, -30, -1, 5);
      Q.scales = merge(...[[-60, -24], [-86, -20], [-112, -17], [-72, -12], [-100, -8], [4, -34], [12, -18], [-10, -20]].map(([x, y]) => brush(`${x - 7},${y - 2},1 ${x},${y + 3},3 ${x + 7},${y - 2},1`))); Q.shLow = merge(blot('60,24! -20,34 -90,28 -170,20! -170,70! 60,70!'), comb('-160,22 -90,30 -20,36 40,26', { n: 18, len: [5, 14], w: 8, dir: -Math.PI / 2, flat: 1 }));
      Q.body = fm('232,300! 262,262 310,262 338,292 346,340 344,372! 214,372! 214,334', { w: [2.6, 7.4] }); Q.belly = blot('200,306! 246,296 256,330 246,380! 200,380!'); Q.bodyDark = merge(blot('318,250! 380,250! 380,390! 296,390! 312,340'), feather('316,268 312,330 300,370', { n: 9, len: [8, 20], w: 9, dir: Math.PI, flat: 1 })); Q.spikes = fm('300,268! 312,248! 322,272! 338,262! 336,286! 354,284! 344,306!', { w: [2, 5] });
      Q.bag = fm('306,250 352,244 376,266 382,330 368,352 314,356 300,330', { w: [2.6, 7.4] }); Q.flap = fm('304,250 352,243 378,266 380,292 342,302 303,294', { w: [2.4, 6] });
      Q.duck = fm('-20,2! -8,-2 -8,-16 4,-24 16,-16 14,-4 22,4 16,16 -10,16', { w: [2, 5] }); Q.pole = fm('-34,-22! 34,-24! 35,20! -33,22!', { w: [2.4, 6] });
    },
    back(g, Q) { for (const [x, y] of Q.bolts) { dot(g, x, y, 3.4, 3.4, NIGHT); } },
    live(g, Q, t) {
      const h = t < 0 ? 0 : 1, shut = h ? part(t, 0.04, 0.15) : 0, cl = shut * shut, jolt = h ? shake(t, 36) * 5 * (t > 0.12 ? 1 : 0) : 0, open = lerp(1.32, 0.03, cl) + (h && t > 0.15 ? 0.12 * Math.sin(Math.PI * part(t, 0.15, 0.3)) : 0), tilt = lerp(0.34, 0.12, cl), hx = 262, hy = 288;
      // it stops here
      line(g, [[66, 238, 11], [62, 356, 11]], NIGHT); line(g, [[65, 240, 4.6], [61, 356, 4.6]], BONE); at(g, 70, 212, -0.05 + (h ? shake(t, 24) * 0.12 : 0), 1, () => { cut(g, Q.pole, HOT); pen(g, 'BUS', 0, 0, 27, 0, BONE, 'Display'); });
      g.save(); g.translate(jolt, h ? 5 * Math.sin(Math.PI * part(t, 0.08, 0.3)) : 0);
      cut(g, Q.bag, HOT, (g) => quad(g, [366, 250, 398, 250, 398, 370, 358, 370], NIGHT)); cut(g, Q.spikes, GREEN); cut(g, Q.body, GREEN, (g) => { Q.belly.fill(g, SUN); for (const y of [312, 326, 340]) line(g, [[200, y, 2], [230, y + 3, 3], [254, y - 2, 1]], NIGHT); Q.bodyDark.fill(g, NIGHT); }); line(g, [[306, 268, 6], [284, 288, 17], [286, 330, 17], [300, 352, 8]], NIGHT); line(g, [[306, 270, 3], [284, 290, 9], [286, 330, 9], [300, 350, 4]], SUN);
      // the mouth. It was open because he was yawning
      at(g, hx, hy, tilt, 1, () => {
        if (open > 0.3) { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(16, 6); g.arc(0, 4, 92, Math.PI, Math.PI + open - 0.05); g.closePath(); g.fill(); g.save(); g.beginPath(); g.arc(0, 4, 86, 0, TAU); g.clip(); dot(g, -20, -4, 62, 24, HOT, 0.25); dot(g, -34, -14, 30, 8, PINK, 0.2); g.restore(); }
        Q.tLow.forEach((f) => cut(g, f, BONE)); cut(g, Q.low, GREEN, (g) => Q.shLow.fill(g, NIGHT));
        if (h && cl >= 1) { const k = outCubic(part(t, 0.15, 0.5)); wet(g, [run(-120, 6, 9, 8 + 26 * k), run(-76, 8, 10, 10 + 44 * k), run(-34, 8, 7, 6 + 20 * k)]); }
        at(g, 0, 0, open, 1, () => { Q.tUp.forEach((f) => cut(g, f, BONE)); cut(g, Q.up, GREEN, (g) => { quad(g, [20, 40, 60, 40, 60, -60, 30, -40, 24, 0], NIGHT); }); Q.scales.fill(g, NIGHT); dot(g, -172, -27, 5.4, 4, NIGHT, -0.3); line(g, [[-146, -34, 1], [-110, -25, 3.4], [-70, -29, 1]], BONE);
          at(g, -8, -47, -open - tilt, 1, () => peep(g, 0, 0, h ? 19 : 16, h ? [-0.5, 0.5] : [-0.35, -0.7], h ? 0 : 0.35, { p: h ? 0.3 : 0.42, iris: h ? null : SUN, slit: 0.5, skin: GREEN, white: BONE })); });
      });
      cut(g, Q.flap, HOT, (g) => quad(g, [366, 250, 398, 250, 398, 330, 358, 330], NIGHT)); quad(g, [330, 286, 350, 285, 351, 312, 331, 313], NIGHT); quad(g, [333, 289, 347, 288, 348, 309, 334, 310], SUN); quad(g, [316, 234, 344, 230, 346, 246, 340, 246, 338, 237, 322, 240, 323, 249, 317, 250], NIGHT); tag(g, 'GUS', 356, 300, h ? shake(t, 22) * 0.5 : 0.08, 38);
      g.restore();
      Q.water.fill(g, TEAL); Q.lip.fill(g, NIGHT); Q.waves.fill(g, BONE);
      at(g, 128, 344 + (h ? -9 * Math.sin(Math.PI * part(t, 0.12, 0.4)) : 0), h ? shake(t, 20) * 0.3 : -0.06, 1, () => { cut(g, Q.duck, SUN); quad(g, [-30, 12, 30, 12, 30, 26, -30, 26], TEAL); dot(g, 6, -14, 2.6, 2.6, NIGHT); quad(g, [14, -14, 26, -12, 14, -7], NIGHT); quad(g, [15, -12, 22, -11.6, 15, -9], HOT); });
    },
    over(g, Q, t) { if (t < 0.2) burst(g, 195, 250, t, 71); if (t > 0.14) burst(g, 130, 292, (t - 0.14) * 1.27, 72, { v: 220, r: 26, fan: 4 }); },
  });
})(window.BT = window.BT || {});

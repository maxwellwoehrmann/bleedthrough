/* BLEEDTHROUGH: the title screen, a page torn out of a notebook.
   The name stands on it in black brush, one word above the other. Then something on the other side leans on the paper: the ruled lines
   swell, the words are shoved apart and bent, and in the gap a boss soaks through: the real one, alive, in his own loud ink, and the
   wrong way round, because we are looking at the back of him. Another one every time, and another one when nobody touches anything.

     Cine.title.enter({intro, who})  build the art. intro: the page is blank but for the name, then he comes. who: a scene id, for tools
     Cine.title(g, t, dt)            draw it, every frame
     Cine.title.leave()              free the art. If the title was on show, the page tears from his mouth to both ends, him included, and the next scene stands in the hole
     Cine.title.go()                 the menu has been answered: the page tears at once, above canvas and sheets
     Cine.title.menuTop              stage pixels: below this line there is only the desk, for the scraps of paper that are the menu
     Cine.title.ready                false while the page is still being pushed about (a tap finishes it)
     Cine.title.onDare               what to do when somebody taps the note, if anything
     Cine.title.glance(el | null)    he looks at the scrap you are about to press
   When the address carries a dare (UI.dare) there is a note stuck to his forehead from the very first frame, and he squints at it.
   Rest a thumb on it and your ink goes through, and on the bare paper more of his side comes back. Poke him and he minds.
   Poster units: 390 wide, 0 in the middle, y down from the top. */
(function (BT) {
  'use strict';
  const I = BT.Ink, Stage = BT.Stage, Cine = BT.Cine, K = Cine.kit;
  const { TAU, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, noise2, pts, Shape, form, blot, brush, bristles, feather, merge, canvas, drop } = I;
  const { NIGHT, TEAL, HOT, SUN, BONE, BLUE, RED, dline, tube, quad, oval, sfx } = K;
  const Art = (Cine.art = Cine.art || {}), INK = NIGHT, RULE = '#8ea6e0';

  // ============================================================ where things go on this phone
  /* top and low: where the page may be written on. f0: the foot of BLEED, f1: the head of THROUGH, both in the middle, where he pushes them furthest */
  function plan(v) {
    const U = v.W / 390, h = v.H / U, sT = v.safe.top / U, sB = v.safe.bottom / U, s = clamp((h - 640) / 200), low = h - lerp(136, 160, s) - sB * 0.7, top = Math.max(sT, 4) + lerp(12, 20, s), R = low - top;
    const L = { U, h, s, low, top, hb: R * 0.16, eb: R * 0.08, ht: R * 0.146, et: R * 0.078, ym: top + R * 0.47 }; L.f0 = top + L.hb; L.f1 = low - 13 - L.ht; L.cy = (L.f0 + L.f1) / 2; L.room = L.f1 - L.f0; L.k = L.room / 446; return L;
  }
  let L = null;
  const poster = (g) => { Stage.screen(g); g.translate(Stage.view.W / 2 + shove.x, shove.y); g.scale(L.U, L.U); return g; }, shove = { x: 0, y: 0 };

  // ============================================================ paper
  /* what leans on it from behind: [x, y, half width, half height, how far]. Everything that is printed or written on the page goes through bend().
     o gets x, y and how much the paper is stretched there from top to bottom */
  let bumps = [];
  function bend(x, y, o) {
    let dx = 0, dy = 0, st = 1;
    for (const b of bumps) { const u = (x - b[0]) / b[2], v = (y - b[1]) / b[3], q = u * u + v * v; if (q < 5) { const e = (Math.exp(-q) - 0.0067) * b[4], f = v * 1.5 - 0.3; dx += u * e * 0.8; dy += f * e; st += (1.5 - 2 * v * f) * e / b[3]; } }
    o[0] = x + dx; o[1] = y + dy; o[2] = st;
  }
  /* the ruled lines. They are what makes the paper swell: thicker where it falls away from the light, like an engraving. They are printed on our side, so they
     run on over what has soaked through, thinner, and drown where he presses hardest: round his eyes and his mouth. Worked out again only when the paper has
     moved: key says how it lies */
  let ruled = null, ruledKey = '', turnOf = 0;
  function rules(g, key) {
    if (!ruled || (key !== ruledKey && (turnOf ^= 1))) {      // every other frame while it moves: nobody follows a line that closely
      ruledKey = key; ruled = rule(); } const G = guest;
    g.fillStyle = RULE; g.fill(ruled.lines); if (G) { g.fillStyle = G.rim; g.fill(ruled.run); g.fillStyle = G.P.ink; g.fill(ruled.core); } g.fillStyle = RED; g.fill(ruled.margin);
  }
  function rule() {
    const gap = 25.5, a = [0, 0, 1], l = -187, r = 187, n = 50, runs = [], lines = new Path2D(), run = new Path2D(), core = new Path2D(), margin = new Path2D();
    /* a line through points [x, y, half its width], thin at both ends when `soft`. across: it runs left to right, otherwise down */
    const ribbon = (p, q, soft, across = true) => { const m = q.length; if (m < 3) return; if (soft) q.forEach((c, j) => { c[2] *= Math.min(1, (j + 0.3) / soft, (m - j - 0.7) / soft); }); q.forEach((c, j) => { const x = across ? c[0] : c[0] - c[2], y = across ? c[1] - c[2] : c[1]; j ? p.lineTo(x, y) : p.moveTo(x, y); }); for (let j = m - 1; j >= 0; j--) { const c = q[j]; p.lineTo(across ? c[0] : c[0] + c[2], across ? c[1] + c[2] : c[1]); } p.closePath(); };
    for (let y = L.top + 22, i = 0; y < L.low - 8; y += gap, i++) {
      let q = []; const row = [];
      for (let j = 0; j <= n; j++) {
        const x = lerp(l, r, j / n); bend(x, y, a); const far = dryness(a[0], a[1]), wet = far < -5; row.push([a[0], a[1], far]);
        if ((wet && drowned(a[0], a[1])) || underfoot(a[0], a[1])) { ribbon(lines, q, 3.4); q = []; continue; } q.push([a[0], a[1], (wet ? 0.62 : 1) * clamp(0.82 + (1 - a[2]) * 3.2 + 0.22 * noise1(x * 0.04, i), 0.45, 2.9)]);
      }
      ribbon(lines, q, 3.4); runs.push([row, i]);
    }
    // and the ink runs along them, as it does on cheap paper: the coloured rim first, and a thread of black from further in
    for (const [p, w, f, from] of [[run, 4.6, 1, 4.5], [core, 2, 0.72, 0.5]]) for (const [row, i] of runs) for (let j = 1; j < row.length; j++) {
      const A = row[j - 1], B = row[j]; if ((A[2] < from) === (B[2] < from)) continue; const u = (from - A[2]) / (B[2] - A[2]), d = A[2] < from ? 1 : -1, x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u); if (underfoot(x, y) || Math.abs(B[2] - A[2]) < 1.2) continue;
      const len = (16 + 54 * Math.pow(Math.abs(noise1(i * 2.7, d < 0 ? 71 : 72)), 0.8)) * f, q = [[x, y, w]]; for (let k = d > 0 ? j : j - 1; row[k]; k += d) { const z = Math.abs(row[k][0] - x) / len; if (z > 1) break; q.push([row[k][0], row[k][1], w * Math.pow(1 - z, 2.4) + 0.1]); } ribbon(p, q, 0);
    }
    // the margin
    let q = []; for (let y = L.top + 2, i = 0; y <= L.low - 3; y += 12, i++) { bend(-151 + noise1(y * 0.02, 3) * 1.2, y, a); if (wetAt(a[0], a[1], 0.93)) { ribbon(margin, q, 1.6, false); q = []; } else q.push([a[0], a[1], 1.05 + 0.35 * noise1(y * 0.05, 4)]); } ribbon(margin, q, 1.6, false);
    return { lines, run, core, margin };
  }

  // ============================================================ ink that has come through
  /* a blot as it looks at every size. Round the middle at x, y goes a wall of hairs, big ones, middling ones and fluff, in bunches with quiet stretches
     between them. foot: how much shorter they are at the bottom, where a word stands. trace(g, x, y, k, grow, hair, swell): k 0..1 how big, grow: so much further out, hair: how long they are, swell: fatter on the shadow side */
  function blotch(seed, a, b, o = {}) {
    const R = rnd(seed), sq = o.sq || 2.6, N = o.n || 1300, calm = (q) => 1 - (o.foot || 0) * smooth(0.95, 0.5, Math.abs(q - TAU / 4)), ring = (q, f, s) => noise2(Math.cos(q) * f + 40, Math.sin(q) * f + 40, s), C = new Float32Array(N), Z = new Float32Array(N), B = new Float32Array(N), E = new Float32Array(N), D = new Float32Array(N);
    for (let i = 0; i < N; i++) { const q = i / N * TAU, c = Math.cos(q), s = Math.sin(q); C[i] = c; Z[i] = s; B[i] = Math.pow(Math.pow(Math.abs(c) / a, sq) + Math.pow(Math.abs(s) / b, sq), -1 / sq) * (1 + 0.1 * ring(q, 1.3, seed) + 0.07 * ring(q, 3.4, seed + 1) + 0.025 * ring(q, 9, seed + 2)); D[i] = Math.pow(clamp((Math.cos(q - 0.95) + 1) / 2), 1.5); }
    const comb = (n, l0, l1, w0, w1) => { for (let h = 0; h < n; h++) { const q = (h + R.range(-0.48, 0.48)) / n * TAU, z = clamp(0.3 + 1.5 * ring(q, 2.2, seed + 5)), l = R.range(l0, l1) * z * calm(q), w = R.range(w0, w1) * (0.6 + 0.4 * z), m = Math.round(q / TAU * N), e = Math.ceil(w / TAU * N); if (z < 0.1) continue; for (let j = -e; j <= e; j++) { const u = Math.abs(j / N * TAU) / w, i = ((m + j) % N + N) % N; if (u < 1) E[i] = Math.max(E[i], l * Math.pow(1 - u, 2.3)); } } };
    const z = Math.sqrt(a * b) / 190, y = 1 / z; comb(15, 20 * z, 58 * z, 0.035, 0.075); comb(Math.round(54 * z + 6), 7, 22, 0.014 * y, 0.03 * y); comb(Math.round(190 * z), 2, 8, 0.006 * y, 0.013 * y);
    /* drops that got further than the rest, and specks of paper inside that stayed dry: [angle, how far from the edge, size, stretch] */
    const far = [], dry = []; for (let i = 0; i < 12 + 36 * z; i++) { const q = R() * TAU; if (ring(q, 2.2, seed + 5) > -0.05 && calm(q) > 0.9) far.push([q, (9 + 46 * Math.pow(R(), 1.7)) * Math.max(0.4, z), 0.7 + 3.6 * Math.pow(R(), 2.4), R.range(1, 2.1)]); } for (let i = 0; i < 30 * z; i++) dry.push([R() * TAU, -(1 + 9 * Math.pow(R(), 1.6)), 0.35 + 0.8 * R(), R.range(1, 2.6)]);
    return { a, b, trace(g, x, y, k, grow, hair, swell = 0) { const s = Math.min(1, k * 1.5) * hair; for (let i = 0; i < N; i++) { if (E[i] === 0 && i % 4) continue; const r = Math.max(0, B[i] * k + (grow + swell * D[i]) * Math.min(1, k * 6) + E[i] * s); i ? g.lineTo(x + C[i] * r, y + Z[i] * r) : g.moveTo(x + C[i] * r, y + Z[i] * r); } g.closePath(); },
      crumbs(g, x, y, k, list, more = 0) { for (const [q, d, s, l] of list) { const i = Math.min(N - 1, Math.floor(q / TAU * N)), r = B[i] * k + d * Math.min(1, k * 1.3); if (r < 4) continue; g.moveTo(x + C[i] * r, y + Z[i] * r); g.ellipse(x + C[i] * r, y + Z[i] * r, s * l + more, s + more, q, 0, TAU); } }, far, dry,
      /* a wet edge catches the light: from angle p to q */
      shine(g, x, y, k, p, q, out, w) { const n = 14, P = []; for (let j = 0; j <= n; j++) { const e = lerp(p, q, j / n) + TAU, i = Math.floor((e % TAU) / TAU * N), r = B[i] * k + out; P.push([x + C[i] * r, y + Z[i] * r, C[i], Z[i], w * Math.sin(Math.PI * j / n)]); } P.forEach((c, j) => { const X = c[0] + c[2] * c[4], Y = c[1] + c[3] * c[4]; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); for (let j = n; j >= 0; j--) g.lineTo(P[j][0] - P[j][2] * P[j][4], P[j][1] - P[j][3] * P[j][4]); g.closePath(); },
      at(x, y) { let q = Math.atan2(y, x); if (q < 0) q += TAU; return B[Math.min(N - 1, Math.floor(q / TAU * N))]; } };
  }
  /* is the paper at x, y soaked already? k: a little less than all of it */
  function wetAt(x, y, k) { for (const s of stains) { const dx = x - s.x, dy = y - s.y; if (s.k > 0.02 && dx * dx + dy * dy < Math.pow(s.shape.at(dx, dy) * s.k * k, 2)) return true; } return false; }
  /* how far it is from x, y to the nearest ink, about. Below 0: soaked */
  function dryness(x, y) { let n = 1e3; for (const s of stains) if (s.k > 0.02) { const dx = x - s.x, dy = y - s.y; n = Math.min(n, Math.hypot(dx, dy) - s.shape.at(dx, dy) * s.k); } return n; }
  /* between the narrow letters of the second word a rule would only be crumbs */
  const under = [0, 0]; function underfoot(x, y) { if (x < -146) return false; span[1](x, S.open, S.press + S.swell, under); return y > under[0] + 2 && y < under[1] - 2; }
  /* where he presses: ellipses round the eyes and the mouth, in poster units */
  let pressed = []; const drowned = (x, y) => pressed.some((e) => { const u = (x - e[0]) / e[2], v = (y - e[1]) / e[3]; return u * u + v * v < 1; });
  let stains = [];                                           // {x, y, k, shape}: the first one is his, the others are where a thumb has rested

  /* the desk, the page, and the holes in it that are not holes but ink. Painted again only when something has soaked further */
  let sheet = null, sheetKey = '';
  function paintSheet() {
    const v = Stage.view, W = Math.round(v.W * v.dpr), H = Math.round(v.H * v.dpr), key = [W, H, Stage.epoch, ...stains.map((s) => s.k.toFixed(3) + s.x + s.y), guest && guest.id].join(); if (sheet && key === sheetKey) return; sheetKey = key;
    if (!sheet) sheet = canvas(W, H); else if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; }
    const c = sheet.getContext('2d'), keep = { x: shove.x, y: shove.y }; shove.x = shove.y = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = INK; c.fillRect(0, 0, W, H); poster(c); shove.x = keep.x; shove.y = keep.y;
    paper.page.fill(c, PAPER); paper.fold.fill(c, '#dccfb4'); paper.lit.fill(c, '#fffaf0');
    const P = guest && guest.P; if (!P || !stains.some((s) => s.k > 0)) return;
    const all = (grow, hair, swell, col, dx = 0, dy = 0) => { c.fillStyle = col; for (const s of stains) if (s.k > 0) { c.beginPath(); s.shape.trace(c, s.x + dx, s.y + dy, s.k, grow, hair, swell); c.fill(); } };
    c.globalCompositeOperation = 'source-atop'; c.save(); paper.page.clip(c); all(7, 0.8, 7, INK, 4, 7);
    const crumbs = (list, col, more) => { c.fillStyle = col; c.beginPath(); for (const s of stains) if (s.k > 0) s.shape.crumbs(c, s.x, s.y, s.k, s.shape[list], more); c.fill(); };
    crumbs('far', INK, 1.5); crumbs('far', guest.rim, 0); all(7, 1.25, 2, guest.rim); all(1.6, 0.72, 5, P.ink); c.restore();
    c.globalCompositeOperation = 'destination-out'; c.save(); paper.page.clip(c); all(0, 0.2, 0, '#000');
    c.globalCompositeOperation = 'source-over'; crumbs('dry', PAPER, 0);
    c.fillStyle = PAPER; c.beginPath(); for (const s of stains) if (s.k > 0.3) for (const [p, q] of s === stains[0] ? [[3.35, 3.52], [3.6, 3.78], [3.95, 4.2], [5.1, 5.24], [2.6, 2.7]] : [[3.7, 4.4]]) s.shape.shine(c, s.x, s.y, s.k, p, q, 4.4, 1.3); c.fill(); c.restore();
  }
  let paper = null;
  function buildPaper() {
    I.seed(68000); const R = rnd(68), l = -190, r = 190, t = L.top - lerp(9, 14, L.s), b = L.low, p = [`${l},${t + 6}!`];
    for (let x = l + 9; x < r - 6; x += 16.4) { const j = R.range(-1.4, 1.4), d = R() < 0.24 ? 2.5 : 0; p.push(`${x},${t + 3 + j}!`, `${x + 2.4},${t + 8.5}`, `${x + 6.2},${t + 9 + j}`, `${x + 8.6},${t + 3.4 - d}!`); }       // torn out of a spiral
    p.push(`${r},${t + 5}!`, `${r + 1},${lerp(t, b, 0.3)}`, `${r - 1.5},${lerp(t, b, 0.62)}`, `${r + 1},${b - 1}!`, `${r - 90},${b + 2}`, `${r - 150},${b - 2}`, `0,${b + 1.5}`, `${l + 120},${b - 1}`, `${l + 2},${b + 3}!`, `${l - 1.5},${lerp(t, b, 0.66)}`, `${l + 1.5},${lerp(t, b, 0.33)}`);
    paper = { page: blot(p.join(' '), { rough: 0.6 }), fold: merge(brush(`-190,${L.ym - 1},.6 -60,${L.ym + 1},1.6 80,${L.ym - 1},1.4 190,${L.ym + 2},.8`, { rough: 0.6 }), brush(`-3,${t + 12},.6 1,${L.ym},1.5 -2,${b - 4},.8`, { rough: 0.6 })), lit: brush(`-190,${L.ym + 1.8},.4 -40,${L.ym + 3.4},1.3 90,${L.ym + 1.6},1 190,${L.ym + 4},.4`, { rough: 0.5 }) };
  }

  // ============================================================ the name
  /* Drawn for these twelve letters and no others. Boxes: x in units, y 0 the head and 100 the foot. A small letter is a second version of a big one, nobody
     draws the same E twice. out: the letter, hole: what is cut out, hi: where the brush was not full, dry: where it gave out.
     They live in a space of their own (x in poster units, y 0..130) and are bent into place in every frame */
  const TALL = 130, GLYPH = {
    B: { w: 74, out: '-9,5! 8,0 36,-4 60,4 69,20 65,36 54,46! 70,54 77,73 69,92 45,101 16,102 -5,99! 2,76 1,40 -3,20', hole: ['30,21! 41,20 43,29 37,38 30,39! 32,29', '31,61! 45,61 48,72 41,82 31,84! 33,72'], hi: ['7,12,3 10,40,8 8,70,2'], dry: ['40,95,2 56,92,7 69,82,3'] },
    L: { w: 60, out: '-7,3! 12,-1 34,2! 31,30 32,60 35,77! 50,74 73,60! 68,82 61,102! 30,100 -5,99! 2,72 0,34', hi: [], dry: ['44,88,2.5 59,81,9 73,68,4'] },
    E: { w: 62, out: '-6,5! 20,0 44,-3 74,-14! 66,6 60,21! 46,20 32,22! 32,39! 45,38 64,30! 58,45 54,59! 42,57 32,58! 33,78! 48,77 73,63! 68,84 61,102! 30,102 -5,99! 2,72 0,36', hi: [], dry: ['48,8,2.5 61,4,8 76,-11,3', '44,90,2.5 59,85,9 74,70,4'] },
    e: { w: 62, out: '-7,3! 20,1 44,2 69,-6! 64,10 58,24! 46,22 31,24! 32,41! 46,39 68,36! 61,49 56,62! 43,59 32,60! 32,79! 48,77 70,68! 67,86 61,103! 30,101 -4,100! 3,74 -1,36', hi: ['7,34,2 9,58,7 7,84,2'], dry: ['44,51,2.5 56,48,8 69,42,3', '46,91,2.5 58,86,9 71,74,4'] },
    D: { w: 72, out: '-7,5! 12,-1 42,-2 67,14 77,48 69,81 45,101 14,102 -5,99! 2,72 -1,34', hole: ['31,25! 43,32 47,50 43,70 31,80! 33,50'], hi: ['7,14,3 10,42,8 8,72,2'], dry: ['58,14,2 70,34,6 74,54,2'] },
    T: { w: 55, out: '-9,6! 14,1 38,-1 70,-9! 65,8 59,24! 49,21 41,20! 40,58 45,99! 30,103 14,99! 20,60 18,22! 6,23 -5,29! -6,17', hi: ['25,26,2 27,52,6 25,80,2'], dry: ['45,10,2.5 57,7,8 71,-2,3', '24,80,2 28,92,8 30,104,5'] },
    H: { w: 57, out: '-5,3! 21,0! 20,36! 37,32! 34,1! 59,-4! 57,40 62,99! 48,102 35,100! 38,56! 21,60! 24,100! 9,103 -4,98! 2,50', hi: [], dry: ['44,76,2 48,90,9 50,104,6'] },
    h: { w: 57, out: '-4,1! 20,1! 21,37! 36,35! 36,-1! 62,-8! 58,40 64,101! 49,103 34,100! 37,57! 21,61! 23,101! 8,102 -5,99! 1,50', hi: ['5,40,2 7,64,6 6,88,2'], dry: ['47,78,2 50,91,9 52,105,6'] },
    R: { w: 57, out: '-5,4! 24,-2 48,3 59,20 53,40 42,50! 50,70 71,95! 57,103 42,102! 31,80 22,61! 23,80 25,100! 10,103 -4,98! 3,50', hole: ['22,20! 33,20 36,28 31,38 22,40! 23,30'], hi: ['6,14,2 8,42,6 6,72,2'], dry: ['45,70,2 55,85,9 66,100,5'] },
    O: { w: 57, out: '29,-4 52,8 62,42 57,81 32,104 9,92 -3,56 4,16', hole: ['31,24 39,36 40,60 31,78 23,63 22,38'], hi: [], dry: ['10,30,2 15,13,6 27,0,3'] },
    U: { w: 55, out: '-6,2! 19,-1! 18,50 22,73 30,80 37,70 37,30 34,1! 60,-3! 57,50 51,88 30,104 9,94 0,60', hi: ['5,14,2 7,40,6 9,68,2'], dry: ['45,26,2 46,12,8 48,-4,5'] },
    G: { w: 57, out: '56,2! 58,36! 40,33! 35,23 27,27 21,50 25,73 32,80 38,72 38,65! 29,64! 31,47! 45,46 63,42! 59,89 33,105 9,93 -3,54 5,15 30,-4', hi: [], dry: ['36,10,2.5 48,8,7 58,12,4'] },
  };
  let words = [];
  function buildName() {
    I.seed(63000);
    const word = (str, x0, x1) => {
      const W = [...str].reduce((a, c) => a + GLYPH[c].w, 0), k = (x1 - x0) / W; let x = x0;
      return [...str].map((c, i) => {
        const G = GLYPH[c], X = x, map = (s) => pts(s).map((p) => ({ x: X + p.x * k, y: p.y / 100 * TALL, w: p.w * k, c: p.c })), f = form(map(G.out), { w: [2.6, 6.4], shade: 0.9, rough: 0.8, step: 5 }), cut = merge(...(G.hole || []).map((h) => blot(map(h), { rough: 0.6 })), ...G.hi.map((h) => bristles(map(h), { n: 4, w: 1.7 * k })), ...G.dry.map((h) => bristles(map(h), { n: 5, w: 1.5 * k }))); x += G.w * k;
        return { c, i, x: X + G.w * k / 2, w: G.w * k, f, cut, key: '', was: [], dx: 0, dy: 0, dr: 0, vx: 0, vy: 0, vr: 0 };
      });
    };
    words = [word('BLEeD', -178, 180), word('THROUGh', -180, 180)];
  }
  /* where the head and the foot of a word are at x. k: 0 one block in the middle of a blank page, 1 bent round him. p: how hard he leans on them */
  const arch = (x) => Math.min(1.12, Math.pow(x / 180, 2));
  const span = [
    (x, k, p, o) => { const a = arch(x), t = -x * 0.03, m = L.ym - 5; o[0] = lerp(m - L.hb * 1.32, L.top - p * 3 * (1 - a), k) + t; o[1] = lerp(m - p * 30 * (1 - a), L.f0 + L.eb * a - p * 15 * (1 - a), k) + t; },
    (x, k, p, o) => { const a = arch(x), t = -x * 0.03, m = L.ym + 5; o[0] = lerp(m + p * 30 * (1 - a), L.f1 - L.et * a + p * 13 * (1 - a), k) + t; o[1] = lerp(m + L.ht * 1.32, L.low - 13 + p * 3 * (1 - a), k) + t; },
  ];
  /* a shape pushed through a warp, as a path that can be used again */
  const bent = (sh, warp) => { const p = new Path2D(), o = [0, 0]; for (const q of sh.v[I.boil % sh.v.length]) { for (let i = 0; i < q.length; i += 2) { warp(q[i], q[i + 1], o); i ? p.lineTo(o[0], o[1]) : p.moveTo(o[0], o[1]); } p.closePath(); } return p; };
  function name(g, dt, k, p, b, key) {
    const s = [0, 0], q = [0, 0, 1], M = new Float32Array(18), boil = I.boil % 3;
    words.forEach((W, n) => { for (const l of W) {
      l.vx += (-l.dx * 210 - l.vx * 11) * dt; l.dx += l.vx * dt; l.vy += (-l.dy * 210 - l.vy * 11) * dt; l.dy += l.vy * dt; l.vr += (-l.dr * 190 - l.vr * 9) * dt; l.dr += l.vr * dt;
      const kick = (b.n + l.i) % 4 === 0 ? b.hit * b.energy * 5 * (n ? 1 : -1) : 0, rest = Math.abs(kick) < 0.2 && Math.abs(l.dx) + Math.abs(l.dy) + Math.abs(l.dr) * 30 < 0.12 && Math.abs(l.vy) + Math.abs(l.vr) * 30 < 2;
      if (l.key !== key) { l.key = key; l.was = []; } let P = rest && l.was[boil];
      if (!P) {
        span[n](l.x, k, p, s); const dx = rest ? 0 : l.dx, dy = rest ? 0 : l.dy + kick, dr = rest ? 0 : l.dr, my = (s[0] + s[1]) / 2, co = Math.cos(dr), si = Math.sin(dr), rx = l.w * 0.62, ry = (s[1] - s[0]) * 0.5 + arch(l.x) * 16 + 10;
        /* how the paper is pushed about, at nine points of the letter. In between it is a straight line, nobody can tell */
        for (let j = 0; j < 9; j++) { const X = (j % 3 - 1) * rx, Y = ((j / 3 | 0) - 1) * ry; bend(l.x + X, my + Y, q); M[j * 2] = q[0] - l.x - X; M[j * 2 + 1] = q[1] - my - Y; }
        const warp = (x, y, o) => {
          span[n](x, k, p, s); const a = x - l.x, c = s[0] + (s[1] - s[0]) * y / TALL - my, X = a * co - c * si, Y = a * si + c * co, u = clamp(X / rx + 1, 0, 1.999), v = clamp(Y / ry + 1, 0, 1.999), i = u | 0, j = v | 0, e = u - i, f = v - j, m = (j * 3 + i) * 2, k0 = (1 - e) * (1 - f), k1 = e * (1 - f), k2 = (1 - e) * f, k3 = e * f;
          o[0] = l.x + dx + X + M[m] * k0 + M[m + 2] * k1 + M[m + 6] * k2 + M[m + 8] * k3; o[1] = my + dy + Y + M[m + 1] * k0 + M[m + 3] * k1 + M[m + 7] * k2 + M[m + 9] * k3;
        };
        P = [bent(l.f.out, warp), bent(l.f.inn, warp), bent(l.cut, warp)]; if (rest) l.was[boil] = P;
      }
      g.fillStyle = PAPER; g.fill(P[0]); g.fillStyle = INK; g.fill(P[1]); g.fillStyle = PAPER; g.fill(P[2]);
    } });
  }

  // ============================================================ who is behind it
  /* at: the point of his scene that goes to the middle of the gap, and how big he is drawn when the gap is 446 high. acts: what he does when nobody bothers him,
     [mood, seconds]. hand: where his free hand holds on to the second word: x, y from its head, size, turn. He has two, so it is away while both are
     busy up there (busy: in which moods), and Atlas needs both for the globe.
     rim: the colour that soaks through first. Whoever is not in the list is framed by his eyes */
  const FRAME = {
    art: { at: [25, -196, 1.4], acts: [['roar', 5.2], ['windup', 3.4]], hand: [162, -46, 0.56, -0.2] },
    gym: { at: [3, -246, 1.85], acts: [['idle', 6]], hand: [168, -38, 0.35, -0.15] },
    chemistry: { at: [-10, -172, 1.22], acts: [['idle', 5], ['windup', 3]], hand: [163, -38, 0.57, -0.1] },
    myth: { at: [-4, -180, 1.15], acts: [['idle', 6]], hand: [165, -36, 0.57, -0.1] },
    drama: { at: [10, -160, 1.3], acts: [['windup', 5], ['idle', 3]], hand: [162, -34, 0.55, 0], busy: 'windup roar rattled' },
    biology: { at: [2, -176, 1.5], acts: [['idle', 5], ['windup', 3]], hand: [172, -36, 0.45, -0.1] },
    lunch: { at: [0, -176, 1.4], acts: [['idle', 6]], hand: [172, -24, 0.4, -0.1] },
    literature: { at: [-40, -226, 1], acts: [['idle', 5], ['rattled', 2]], hand: [154, -38, 0.6, 0] },
    computers: { at: [-10, -210, 0.98], acts: [['idle', 5], ['smug', 2.4]], hand: [152, -32, 0.62, 0] },
    music: { at: [2, -238, 1.6], acts: [['idle', 4], ['windup', 3]], hand: [178, -34, 0.38, -0.1] },
    physics: { at: [6, -190, 1.1], acts: [['idle', 6]], hand: [163, -34, 0.57, 0] },
    math: { at: [6, -170, 1.3], acts: [['roar', 5], ['rattled', 2.4]], hand: [161, -34, 0.5, -0.1] },
    astronomy: { at: [4, -196, 0.98], acts: [['idle', 4], ['roar', 3]], hand: [152, -38, 0.58, 0] },
    geography: { at: [24, -130, 1.12], acts: [['idle', 4], ['smug', 3]], hand: null },
    history: { at: [0, -190, 1.6], acts: [['windup', 5], ['idle', 3]], hand: [161, -36, 0.46, 0] },
    kyle: { at: [-4, -158, 1.6], acts: [['roar', 5], ['rattled', 3]] },          // otherwise his feet are in front of him
    grout: { acts: [['windup', 5], ['rattled', 3]] },
    twins: { acts: [['idle', 5], ['windup', 3.4]], hand: null },
    percy: { hand: [158, -46, 0.5, -0.6] },
    moe: { at: [-14, -80, 1.36], acts: [['idle', 5], ['windup', 3]] },
    principal: { at: [0, -226, 1.62], acts: [['windup', 5], ['idle', 2.4]], hand: [168, -30, 0.36, 0], rim: 'hot' },
  };
  let guest = null;                                          // {id, S, P, jobs, eyes, ...}
  const NOBODY = { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 0 }, lift: 0, beat: 0, calm: false };
  /* His camera. Scenes measure everything against Stage.view, so for as long as fn runs the view says that the desk is where we want it. His pictures go on
     a list of our own, because they have to be painted through the same lens, and with clean edges: the paper's tooth costs more than the picture */
  function asHim(fn) {
    const v = Stage.view, G = guest, keep = { s: v.s, cx: v.cx, desk: v.desk, l: v.l, r: v.r, t: v.t, b: v.b }, q = I.queue, h = I.haste, e = I.edgeJobs, n = I.inkEdge, s = G.f[2] * L.k * L.U, cx = v.W / 2 - G.f[0] * s, desk = L.cy * L.U - G.f[1] * s;
    Object.assign(v, { s, cx, desk, l: -cx / s, r: (v.W - cx) / s, t: -desk / s, b: (v.H - desk) / s }); I.queue = I.haste = G.jobs; I.edgeJobs = () => []; I.inkEdge = (c) => c;
    try { return fn(v); } finally { Object.assign(v, keep); I.queue = q; I.haste = h; I.edgeJobs = e; I.inkEdge = n; }
  }
  /* everything fn draws goes through one more matrix, baked layers included, although they set the transform back */
  const setTransform = typeof CanvasRenderingContext2D === 'undefined' ? function (...m) { return Object.getPrototypeOf(this).setTransform.apply(this, m); } : CanvasRenderingContext2D.prototype.setTransform;
  function through(g, m, fn) {
    g.setTransform = (a, b, c, d, e, f) => { setTransform.call(g, m[0], m[1], m[2], m[3], m[4], m[5]); if (typeof a === 'object') g.transform(a.a, a.b, a.c, a.d, a.e, a.f); else g.transform(a, b, c, d, e, f); };
    try { fn(); } finally { delete g.setTransform; }
  }
  /* mirrored, z times as big, turned by r, and moved: all about the middle of the gap */
  function mirror(z, r, dx, dy) { const v = Stage.view, D = v.dpr, x = v.W / 2 * D, y = L.cy * L.U * D, c = Math.cos(r) * z, s = Math.sin(r) * z; return [-c, -s, -s, c, x + c * x + s * y + dx * D, y + s * x - c * y + dy * D]; }

  /* Whoever you have beaten comes the way you left him: with your drawings on his face, one more for every time */
  function wore(id) { const D = BT.Doodles, m = BT.UI && BT.UI.meta && BT.UI.meta.get(), q = m && m.past && m.past[id], n = q && q.won ? q.won + 1 : 0; return D && D.ORDER ? D.ORDER.slice(0, n).map((k, i) => ({ k, seed: id.charCodeAt(0) * 977 + id.length * 131 + i * 53 })) : []; }
  function invite(id) {
    const S = BT.Scenes && BT.Scenes[id]; if (!S) return; dismiss(); const f = FRAME[id] || {}, P = S.palette, G = (guest = { id, S, P, f: f.at || [0, -190, 1.2], jobs: Object.assign([], { born: [] }), acts: f.acts || [['idle', 6]], come: f.come || 'roar', hand: f.hand === undefined ? [158, -26, 0.55, -0.1] : f.hand, busy: f.busy || '', rim: P[f.rim || 'deep'], s: Object.assign({}, NOBODY, { look: { x: 0, y: -160 } }), k: 0, z: 1, u: 0, n: 0, left: 1, feel: 0, push: 0, vp: 0, tilt: 0, vt: 0, out: 0, came: false, here: false, going: false, lost: false, eyes: null, at: null, wore: wore(id) });
    const list = G.jobs, lq = I.later; I.later = []; try { asHim(() => S.build()); list.unshift(...I.later); } catch (e) { console.error('title: ' + id, e); dismiss(); return; } finally { I.later = lq; }
    list.push(() => { meet(!f.at); });
    /* the game may need the same room while he is still here. Then it is the game's */
    G.build = S.build; S.build = function () { lose(G); return S.build.apply(this, arguments); };
  }
  /* where his eyes are: he says so himself, to whoever draws doodles on him */
  function meet(aim) {
    const G = guest, D = BT.Doodles, nil = canvas(8, 8).getContext('2d'); if (!G || !D) return; let best = null; const real = D.draw;
    const look = () => { best = null; D.draw = (g, t, f) => { if (!f || !f.eyes || f.echo) return; const m = g.getTransform(); if (!best || f.eyes.length > best.f.eyes.length) best = { f, m }; }; try { nil.setTransform(1, 0, 0, 1, 0, 0); (G.S.boss || G.S.student)(nil, 1, Object.assign({}, NOBODY, { mood: G.acts[0][0], moodT: 2 })); } finally { D.draw = real; } if (!best) return; const { f, m } = best, at = (p) => [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f], e = f.eyes.map(at); G.eyes = [e.reduce((n, q) => n + q[0], 0) / e.length, e.reduce((n, q) => n + q[1], 0) / e.length]; G.gap = e.length > 1 ? Math.hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]) : 110; G.mouth = at(f.mouth); };
    asHim(look); if (!G.eyes) return; if (aim) G.f = [G.eyes[0], G.eyes[1] + 32, clamp(122 / G.gap, 0.7, 1.7)];
    /* the same in poster units, the right way round for us: eyes, mouth, half the width of the face */
    const z = G.f[2] * L.k, X = (x) => -(x - G.f[0]) * z, Y = (y) => L.cy + (y - G.f[1]) * z; G.at = [X(G.eyes[0]), Y(G.eyes[1]), X(G.mouth[0]), Y(G.mouth[1]), G.gap * z * 0.86];
  }
  function lose(G) { if (G.build) { G.S.build = G.build; G.build = null; } G.lost = true; G.jobs.length = 0; if (guest === G) { G.k = 0; guest = null; } }
  function dismiss() { const G = guest; if (!G) return; if (!G.lost) try { G.S.free(); } catch (e) { /* half built */ } lose(G); }
  /* a few milliseconds of painting. True when he is ready to be seen */
  function work(ms) { const G = guest; if (!G) return false; const J = G.jobs, end = performance.now() + ms; while (J.length && performance.now() < end) { const job = J.shift(); try { const more = asHim(job); if (Array.isArray(more)) J.unshift(...more.filter((q) => typeof q === 'function')); } catch (e) { console.error('title: painting ' + G.id, e); } } return !J.length; }

  // ============================================================ the picture, alive
  /* open: how far the words have been shoved apart (a spring). swell: something leans on a page that is still dry. press: how hard he leans once he is through */
  const S = { on: false, u: 0, t: 0, open: 0, vo: 0, swell: 0, press: 0, quiet: 0, seen: 0, aim: null, point: null, held: 0, taps: 0, told: -1, lastDraw: 0, down: null, thumb: 0 };
  let intro = false, trail = [], drops = [], pools = [];

  const act = (G) => { const [m] = G.acts[G.n % G.acts.length]; if (G.s.mood !== m) { G.s.mood = m; G.s.moodT = 0; } };
  /* a face for so long, then back to what he was doing */
  function feel(m, secs, hurt = 0) { const G = guest; if (!G || !G.came) return; if (G.s.mood !== m || m === 'hurt') { G.s.mood = m; G.s.moodT = 0; } G.feel = secs; G.s.hurt = Math.max(G.s.hurt, hurt); }

  /* one frame of him, behind the paper: the room he brings along, and himself. Everything he looks at is mirrored for him too */
  function him(g, t, dt, b) {
    const G = guest, s = G.s, z = G.z = (1 + S.press * 0.085 + Math.sin(t * 1.2) * 0.004) * (1 + G.push * 0.12), m = mirror(z, G.tilt * 0.1 + Math.sin(t * 0.63) * 0.006, shove.x + G.tilt * 9, shove.y + S.press * 4 + G.push * 10);
    s.moodT += dt; s.hurt = Math.max(0, s.hurt - dt * 1.9); s.calm = !!Stage.calm; s.beat = s.calm ? 0 : b.hit * b.energy;
    if (G.feel > 0) { if ((G.feel -= dt) <= 0) { if (G.then) { const m = G.then; G.then = null; feel(m, 0.8); } else act(G); } } else if ((G.left -= dt) <= 0) { G.n++; G.left = G.acts[G.n % G.acts.length][1]; act(G); }
    asHim((v) => {
      const e = G.eyes || [0, -200]; let x = e[0], y = e[1] + 12; if (S.aim) { const a = v.W / 2, c = L.cy * L.U; x = (a - (S.aim.x - a) / z - v.cx) / v.s; y = (c + (S.aim.y - c) / z - v.desk) / v.s; }
      const f = 1 - Math.pow(0.00004, dt); s.look.x += (x - s.look.x) * f; s.look.y += (y - s.look.y) * f;
      const D = BT.Doodles, list = D && D.list; if (D) D.list = G.wore;
      try { through(g, m, () => { Stage.scene(g); (G.S.world || G.S.classroom)(g, t, s); Stage.scene(g); (G.S.boss || G.S.student)(g, t, s); }); } finally { if (D) D.list = list; }
    });
  }
  /* His free hand is on our side already. Every scene draws it at the corner of the page it holds on to: here that corner goes to x, y (poster units), z times
     as big as his face is drawn, turned by r. up: it has let go */
  function hand(g, t, x, y, z, r, up) {
    const G = guest, f = G.S.bossHand || G.S.studentHand, s = G.s, keep = s.lift; if (!f || up >= 1) return; s.lift = up;
    asHim((v) => { const D = v.dpr, c = BT.Figure.corner(0, 0), px = (v.cx + c.x * v.s) * D, py = (v.desk + c.y * v.s) * D, X = (v.W / 2 + x * L.U + shove.x) * D, Y = (y * L.U + shove.y) * D, C = Math.cos(r) * z, Q = Math.sin(r) * z; through(g, [-C, -Q, -Q, C, X + C * px + Q * py, Y + Q * px - C * py], () => { Stage.scene(g); f(g, t, s); }); }); s.lift = keep;
  }
  /* his face, as far as the paper is concerned: brow, nose, chin. And the two places where it is soaked through and through */
  function relief(G, k) {
    pressed = []; if (!G.at) return; const [ex, ey, mx, my, w] = G.at, h = my - ey, p = (1 + S.press * 0.8) * k;
    bumps.push([ex, ey - h * 0.42, w * 1.05, h * 0.34, 13 * p], [lerp(ex, mx, 0.55), lerp(ey, my, 0.52), w * 0.34, h * 0.4, 18 * p], [mx, my + h * 0.55, w * 0.62, h * 0.34, 14 * p]);
    pressed.push([ex, ey, w * 1.22, Math.max(24, w * 0.34)], [mx, my, w * 1.3, Math.max(20, h * 0.42)]);
  }

  // ------------------------------------------------------------ coming and going
  const T_LEAN = 0.4, T_IN = 0.42, STAY = 17;
  function arrive(G) { G.came = true; G.u = 0; G.push = -0.9; G.n = 0; G.left = G.acts[0][1]; G.s.mood = G.come; G.s.moodT = 0.12; G.feel = 0.95; S.quiet = 0; sfx('transform_burst', { vol: intro ? 1 : 0.6 }); jolt(intro ? 1 : 0.6); for (const W of words) for (const l of W) { l.vr += noise1(l.x, 5) * 3; } burst(0, L.ym, 34, G.rim, 430); }
  function direct(t, dt) {
    if (!guest) { S.u = 0; stains.length = 1; invite(next()); if (!S.open) still(); }      // the last one has left, or the game needed him, or he has only just got here
    const G = guest, calm = Stage.calm, now = performance.now(); S.u += intro && S.at ? clamp((now - S.at) / 1000, dt, 0.25) : dt; S.at = now; S.quiet += dt;      // a phone that is slow shows less of the beginning, not a slower one: the buttons wait for the end of it S.thumb = Math.max(0, S.thumb - dt);
    const ready = G ? work(intro ? 10 : G.came || S.u < 1.2 ? 3 : 7) : false;      // whoever takes too long is hurried
    if (G && !G.came && ready && S.u > T_LEAN) arrive(G);
    if (G && G.came) {
      if (!G.going) { G.u += dt; G.k = Math.max(G.k, outCubic(clamp(G.u / T_IN))); if (!G.here && G.u > T_IN) G.here = true; if (G.here && S.quiet > STAY && !dare && !calm && !S.busy && S.seen < 40) { G.going = true; G.u = 0; sfx('slide', { vol: 0.35, pitch: -4 }); } }
      else { G.u += dt; G.k = 1 - inCubic(clamp(G.u / 0.42)); if (G.u > 0.44) { dismiss(); S.seen++; return; } }
    }
    /* what the page feels: first a shape that gropes about, then a push */
    const want = guest && !guest.came ? smooth(0, T_LEAN, S.u) * (0.86 + 0.14 * Math.sin(t * 9)) : 0; S.swell += (want - S.swell) * (1 - Math.exp(-dt * (want ? 16 : 22)));
    const H = guest && guest.came && !guest.going ? 1 : 0, n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { const d = dt / n; S.vo += ((H - S.open) * 250 - S.vo * 19) * d; S.open += S.vo * d; if (guest) { guest.vp += (-guest.push * 170 - guest.vp * 13) * d; guest.push += guest.vp * d; guest.vt += (-guest.tilt * 150 - guest.vt * 12) * d; guest.tilt += guest.vt * d; } }
    if (guest && guest.came) guest.out = clamp(guest.out + (guest.going || guest.u < 0.34 || guest.busy.includes(guest.s.mood) ? -dt * 6 : dt * 3.4));
    const lean = guest && guest.here && !guest.going && !calm ? BT.Figure.beat(t, 8.6, 3.6) : 0; S.press += (lean - S.press) * (1 - Math.exp(-dt * 7));
    /* the big idle: he leans in until the page creaks, and knocks. Three times, politely, with his forehead */
    if (lean > 0.5 && S.told < 0) { S.told = 0; sfx('transform_rumble', { vol: 0.22 }); } if (lean < 0.1) S.told = -1;
    if (S.told >= 0 && S.told < 3 && (t % 8.6) / 3.6 > 0.44 + S.told * 0.085) { knock(S.told++); }
    if (!calm) listen();
    shove.x *= Math.pow(0.0006, dt); shove.y *= Math.pow(0.0006, dt); if (S.shake > 0.01) { S.shake *= Math.pow(0.002, dt); if (!calm) { shove.x = noise1(t * 46, 1) * S.shake * 9; shove.y = noise1(t * 46, 2) * S.shake * 9; } }
    /* what he looks at: a thumb, the scrap it is on, the note on his forehead. Otherwise mostly you, and now and then the way in */
    S.held -= dt; const q = Math.floor(t / 1.7) % 7, note = dare && !gone; S.aim = S.held > 0 && S.point ? S.point : note && q % 3 !== 1 ? { x: Stage.view.W / 2 + 4, y: (dareY() - 8) * L.U } : q === 3 ? { x: Stage.view.W / 2, y: (L.low + 40) * L.U } : q === 5 ? { x: Stage.view.W * 0.86, y: L.f1 * L.U } : null;
  }
  /* The tune is called "Three in a Row": X, X, X, everybody holds their breath, and then it strikes. Five times in eight bars, always between two beats. He
     strikes with it. Bars and beats from the song itself, src/audio/songs/title.js: the tune is on in these eighths of its 68 bars */
  const STRIKES = { 0: [3.6], 2: [3.6], 4: [1.6], 5: [0.6, 3.6] }, TUNE = [0, 2, 6, 7]; let heard = 0;
  function listen() {
    const A = BT.Audio, q = BT.Songs && BT.Songs.title, b = q && q.name === 'Three in a Row' && A && A.beat && A.beat(); if (!b || b.bpm !== 120) return;
    const bar = b.bar % 68, now = b.bar * 4 + b.beat + b.phase, was = heard; heard = now; if (!TUNE.includes(bar >> 3) || now < was || now - was > 1) return;
    for (const at of STRIKES[bar % 8] || []) { const h = b.bar * 4 + at; if (was < h && now >= h) { const G = guest; if (G && G.here) { G.vp += 6.5; G.vt += noise1(h, 3) * 3; } shoveWords(150, 3); jolt(0.22); } }
  }
  /* both words jump away from him, the middle of them furthest */
  function shoveWords(v, r) { words.forEach((W, i) => { for (const l of W) { l.vy += (i ? 1 : -1) * v * (1 - arch(l.x) * 0.7); l.vr += noise1(l.x + S.t * 9, 4) * r; } }); }
  function knock(n) { const G = guest; if (!G) return; G.vp += 7.5; G.vt += n % 2 ? 1.2 : -1.2; jolt(0.2 + n * 0.05); sfx('land', { step: n, vol: 0.45 }); shoveWords(150, 2.4); if (n === 2 && Cine.title.onLean) Cine.title.onLean(); }
  const jolt = (n) => { S.shake = Math.max(S.shake || 0, n); };

  function scene(g, t, dt) {
    const v = Stage.view; dt = Math.min(dt, 0.05); S.t = t; direct(t, dt); const b = K.beat(t), G = guest, k = G ? G.k : 0, wet = k > 0.001;
    bumps = []; pressed = [];
    if (S.swell > 0.01) { const w = S.swell, x = Math.sin(t * 2.9) * 16 * (1.1 - w), y = L.ym + Math.cos(t * 2.2) * 9; bumps.push([x, y, 130 + w * 40, 96 + w * 84, 78 * w], [x - 40, y - 40, 44, 38, 20 * w], [x + 42, y - 36, 44, 38, 20 * w], [x, y + 24, 30, 46, 24 * w]); }
    if (wet) { bumps.push([0, L.cy, 190, L.room * 0.52, (14 + S.press * 12) * k]); relief(G, k); }
    if (S.thumb > 0 && S.down) bumps.push([S.down.x, S.down.y, 44, 44, 17 * S.thumb]);
    stains[0].k = k; for (let i = stains.length - 1; i > 0; i--) { const s = stains[i]; if (s.grow) s.k = Math.min(1, s.k + dt * (1.25 - s.k)); if (G && G.going) s.k = Math.min(s.k, s.k * G.k + 0.001); }
    paintSheet();
    if (wet) { Stage.screen(g); g.save(); g.beginPath(); const all = stains.length > 1; g.rect(0, (all ? 0 : L.f0 - 34) * L.U, v.W, (all ? L.low + 6 : L.f1 + 40 - L.f0 + 34) * L.U); g.clip(); him(g, t, dt, b); g.restore(); }
    const x = Math.round(shove.x * v.dpr), y = Math.round(shove.y * v.dpr); g.setTransform(1, 0, 0, 1, x, y); g.drawImage(sheet, 0, 0);
    if (x || y) { const W = sheet.width, H = sheet.height; g.fillStyle = INK; g.fillRect(-9 * v.dpr, 0, 9 * v.dpr, H); g.fillRect(W, 0, 9 * v.dpr, H); g.fillRect(-W, -9 * v.dpr, W * 3, 9 * v.dpr); g.fillRect(-W, H, W * 3, 9 * v.dpr); }      // the desk goes on beyond the glass
    const lies = S.open.toFixed(3) + stains.map((q) => q.k.toFixed(2)).join() + '|' + bumps.map((q) => q.map((c) => c.toFixed(1)).join()).join('|');      // how the paper lies
    poster(g); rules(g, lies); name(g, dt, S.open, S.press + S.swell, b, lies);
    if (wet && G.out > 0.01) { const h = G.hand; if (h) hand(g, t, h[0] - S.press * 3, L.f1 + h[1] * L.k + S.press * 9 + G.push * 5, h[2] * (1 + S.press * 0.05), h[3] - S.press * 0.05, 1 - outCubic(G.out)); }
    if (dare) { poster(g); g.save(); g.translate(0, dareY()); g.scale(0.94, 0.94); noteOn(g, t, dt); g.restore(); }
    poster(g); ink(g, dt);
  }

  // ============================================================ somebody sent you a day
  /* on the paper before there is anybody, then stuck to his forehead. It falls off when the dare has been taken or left */
  let dare = null, gone = 0, eye = 0;
  const readDare = () => { try { return (BT.UI && BT.UI.dare && location.hash.length > 1 && BT.UI.dare.read()) || null; } catch (e) { return null; } }, dareY = () => lerp(L.top + 58, L.f0 + 62 * L.k, clamp(S.open));
  function noteOn(g, t, dt) {
    if (!gone && Math.floor(t * 4) !== eye) { eye = Math.floor(t * 4); if (location.hash.length < 2) gone = 1e-4; } if (gone) { gone += dt; if (gone > 1.2) { dare = null; return; } }
    const hw = dare.kind === 'homework', all = dare.pages >= 13, n = Math.max(0, dare.pages), said = all ? 'They survived it.' : n ? `They got ${n} page${n > 1 ? 's' : ''} in.` : 'They lost page one.', i = I.boil, j = (k) => noise1(k * 3 + i, 14) * 1.4;
    g.save(); g.translate(Math.sin(gone * 7) * 30 * gone, gone * gone * 420); g.rotate(-0.06 + gone * 1.1 + Math.sin(t * 2.1) * 0.012);
    quad(g, [-80, -40, 82, -46, 86, 45, -76, 50], NIGHT); quad(g, [-84 + j(1), -46, 78, -51 + j(2), 81 + j(3), 40, -81, 44 + j(4)], BONE); quad(g, [56, 41, 81, 40, 79, 18], '#e2d3b4'); dline(g, [[56, 41, 1], [62, 26, 2.4], [80, 18, 1]], NIGHT); quad(g, [-20, -60, 18, -62, 20, -43, -18, -41], SUN);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = HOT; g.font = `${hw ? 27 : 33}px Display`; g.fillText(hw ? 'Homework' : 'A dare', -2, -18); g.fillStyle = BLUE; g.font = '18px Hand'; g.fillText(said, -2, 9); g.fillText('Do better.', -12, 28); g.restore();
  }

  // ============================================================ the thumb
  /* poke a letter and it jumps. Poke him and he minds, the third time he shouts. Rest on the paper, and it soaks through where you rest */
  function touch(kind, sx, sy) {
    const U = L.U, x = sx / U - 195, y = sy / U; S.quiet = 0; S.point = { x: sx, y: sy }; S.held = kind === 'up' ? 0.7 : 1.6;
    if (kind !== 'up') trail.push({ x, y, u: 0, brk: kind === 'down' });
    const last = stains[stains.length - 1]; if (kind === 'up') { S.down = null; pool(0, 1e9); if (stains.length > 1) last.grow = false; return; }
    if (kind === 'move') { if (S.down) { if (Math.hypot(S.down.x - x, S.down.y - y) > 26) { S.down = { x, y }; pool(x, y); if (stains.length > 1) last.grow = false; soak(x, y); } } S.thumb = 1; return; }
    S.down = { x, y }; S.thumb = 1; const G = guest; pool(x, y);
    if (dare && !gone && Cine.title.onDare && Math.abs(x) < 82 && Math.abs(y - dareY()) < 50) { sfx('tap'); Cine.title.onDare(dare); return; }
    const o = [0, 0], w = words.findIndex((W, n) => { span[n](x, S.open, S.press, o); return y > o[0] - 6 && y < o[1] + 6; });
    if (w >= 0) { let best = words[w][0]; for (const l of words[w]) if (Math.abs(l.x - x) < Math.abs(best.x - x)) best = l; for (const l of words[w]) { const e = Math.exp(-Math.abs(l.x - best.x) / 34); l.vy += (w ? 1 : -1) * 300 * e; l.vr += (l.x < x ? -1 : 1) * 6 * e; } splash(x, y, 8, INK); sfx('stain'); return; }
    if (G && G.here && !G.going && wetAt(x, y, 0.94) && y < L.f1) { const third = ++S.taps % 3 === 0; G.vp -= third ? -9 : 7; G.vt += (x > 0 ? -1 : 1) * 5; splash(x, y, 12, G.P.accent); if (third) { feel('roar', 1.25); jolt(0.7); sfx('phase_roar', { vol: 0.8 }); shoveWords(230, 7); } else { feel('hurt', 0.42, 1); G.then = 'rattled'; jolt(0.3); sfx('bubble'); } return; }
    if (y < L.low) { soak(x, y); sfx('drip', { vol: 0.5 }); }
  }
  function soak(x, y) { if (!guest || !guest.came || y > L.low + 4) return; const R = 52 + 26 * Math.abs(noise1(x * 0.3 + y, 3)); stains.push({ x, y, k: 0.12, grow: true, shape: blotch(400 + stains.length * 7, R, R * 0.92, { sq: 2, n: 520 }) }); if (stains.length > 12) stains.splice(1, 1); }
  function burst(x, y, n, col, pow) { if (Stage.calm) return; const R = rnd((x * 31 + y * 17 | 0) + n); for (let i = 0; i < n; i++) { const a = R.range(0, TAU), v = R.range(0.26, 1) * pow; drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: R.range(1.4, 5) * Math.sqrt(pow / 230), u: 0, life: R.range(0.3, 0.55), col: i % 3 ? col : INK }); } }
  const splash = (x, y, n, col) => burst(x, y, n, col, 230);
  /* what flies, and what your pen leaves behind for a moment */
  function ink(g, dt) {
    pooled(g, dt);
    for (const s of drops) { s.u += dt; s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; const k = 1 - Math.pow(clamp(s.u / s.life), 2); if (s.r * k > 0.6) BT.Figure.drop(g, s.x, s.y, s.r * k, Math.atan2(s.vy, s.vx), s.col, INK); } drops = drops.filter((s) => s.u < s.life);
    for (const p of trail) p.u += dt * 1.5; while (trail.length && trail[0].u > 1) trail.shift(); if (trail.length > 140) trail.splice(0, trail.length - 140);
    for (const [grow, col] of [[6, PAPER], [0, BLUE]]) { let q = []; const flush = () => { if (q.length > 1) dline(g, q, col); q = []; }; trail.forEach((p, i) => { if (p.brk) flush(); const n = trail[i + 1], v = n && !n.brk ? Math.hypot(n.x - p.x, n.y - p.y) : 4; if (q.length && Math.hypot(q[q.length - 1][0] - p.x, q[q.length - 1][1] - p.y) < 2.5) return; const w = (1 - p.u) * clamp(13 - v * 0.22, 4, 12); q.push([p.x, p.y, w + grow * Math.min(1, w / 5)]); }); flush(); }
  }
  /* and what your pen does when it rests, the way the whole business began: the ink goes through. It creeps out from under the thumb along the fibres, starts to
     run, and dries in again when you let go. Anywhere on the page, over letters and faces alike */
  const PEN = [0, 1, 2].map((i) => blotch(760 + i * 13, 48, 45, { sq: 2, n: 420 }));
  function pool(x, y) { for (const q of pools) q.on = false; if (y > L.low - 6) return; const n = S.pools = (S.pools || 0) + 1; pools.push({ x, y, u: 0, k: 0, on: true, n, runs: [-0.5, 0.05, 0.56].map((a, i) => ({ x: (a + 0.14 * noise1(n * 3 + i, 8)) * 52, at: 0.42 + i * 0.7 % 1 * 0.6, far: 58 + 60 * Math.abs(noise1(n * 5 + i * 2.3, 9)), w: 6.2 + 2.6 * noise1(n + i * 7, 10) })) }); if (pools.length > 5) pools.shift(); }
  function pooled(g, dt) {
    for (const q of pools) { if (q.on) { q.u += dt; q.k += (1 - q.k) * (1 - Math.exp(-dt * 2.6)); } else q.k -= dt * (0.5 + q.k * 2.4); } pools = pools.filter((q) => q.on || q.k > 0.03);
    for (const [grow, col] of [[3.4, PAPER], [0, BLUE]]) for (const q of pools) {
      const f = PEN[q.n % 3], k = 0.2 + 0.8 * q.k; g.beginPath(); f.trace(g, q.x, q.y, k, grow, 1.15); g.fillStyle = col; g.fill();
      for (const r of q.runs) { const l = r.far * outCubic(clamp((q.u - r.at) / 2.2)) * Math.min(1, q.k * 1.6); if (l < 3) continue; const y0 = q.y + 26 * k, y1 = Math.min(y0 + 14 * k + l, L.low - 4), e = grow * 0.7; dline(g, [[q.x + r.x * k, y0, r.w * 2.1 * k + e], [q.x + r.x * k * 1.02, lerp(y0, y1, 0.5), r.w * 0.8 + e], [q.x + r.x * k * 1.02, y1, r.w * 0.9 + e]], col); oval(g, q.x + r.x * k * 1.02, y1, r.w * 0.78 + e, r.w * 1.15 + e, col); }
    }
  }
  let bound = false;
  function bind() {
    if (bound) return; bound = true; let down = false; const live = () => S.on && !S.torn && performance.now() - S.lastDraw < 1200 && !Cine.active;
    const go = (k) => (e) => { if (k === 'down') down = true; if (k === 'up') down = false; if (!live()) return; if (k === 'move' && !down) { if (e.pointerType === 'mouse' && !Stage.calm) { S.point = { x: e.clientX - Stage.view.left, y: e.clientY }; S.held = 1.4; } return; } const el = e.target; if (k === 'down') { if (intro) skip(); if (el && el !== Stage.canvas && el.closest && el.closest('button,a,input,[role=button]')) { down = false; return; } } touch(k, e.clientX - Stage.view.left, e.clientY); };
    window.addEventListener('pointerdown', go('down'), { passive: true }); window.addEventListener('pointermove', go('move'), { passive: true }); window.addEventListener('pointerup', go('up'), { passive: true }); window.addEventListener('pointercancel', () => { down = false; if (S.on && L) touch('up', 0, 0); });
  }

  // ============================================================ the way out
  /* the page tears, from his mouth to both ends of it, and what comes next stands in the hole: a scene, or a sheet of the menus. That is why it is torn on a canvas of
     its own, above both. Whoever was on the page is torn with it. from: stage pixels. fly: seconds, so long the hall pass is still on its way to him */
  function tear(from, rim, fly) {
    const v = Stage.view, U = L.U, D = v.dpr, snap = canvas(v.W * D, v.H * D), R = rnd(Math.round(S.t * 97) + 5), n = 46, top = -24, H = v.H + 48, my = clamp((from.y - top) / H, 0.2, 0.8), foot = L.low * U, path = [], bits = [];
    snap.getContext('2d').drawImage(Stage.canvas, 0, 0);
    /* the way paper goes: straight on for a while, then a jump to the side. white: how much of the fibre shows on either side */
    let x = from.x, z = 0; const step = (i) => { z = z * 0.55 + R.range(-9, 9) + (R() < 0.2 ? R.range(-17, 17) : 0) - (x - v.W * 0.5) / U * 0.07; x += z * U; path[i] = { x, y: top + i / n * H, a: R.range(2.5, 10) * U, b: R.range(2.5, 13) * U }; }, m = Math.round(my * n);
    for (let i = m; i <= n; i++) step(i); x = from.x; z = 0; for (let i = m - 1; i >= 0; i--) step(i);
    for (let i = 0; i < 9; i++) { const p = path[2 + i * 5 % (n - 6)], q = R.range(5, 13) * U; bits.push({ x: p.x, y: p.y, vx: R.range(-210, 210) * U, vy: R.range(-330, -60) * U, a: R.range(0, TAU), w: R.range(-9, 9), s: [-q, -q * R.range(0.4, 1), q, -q * 0.7, q * R.range(0.3, 0.9), q, -q * 0.8, q * 0.6], at: Math.abs(p.y / v.H - my) * 0.12 }); }
    /* one half of it. s: -1 the left, 1 the right. pull: how far it has been pulled away */
    const half = (g, s, wide, pull) => {
      const px = v.W / 2 + s * v.W * 0.62, py = v.H * 1.05, edge = (extra) => { g.beginPath(); path.forEach((p, i) => g.lineTo(p.x + s * (wide(i / n) + extra(p)), p.y)); g.lineTo(s < 0 ? -60 : v.W + 60, top + H); g.lineTo(s < 0 ? -60 : v.W + 60, top); g.closePath(); };
      g.save(); g.translate(s * pull * v.W * 0.8 + px, py + pull * (s < 0 ? 130 : 60) * U); g.rotate(s * pull * (s < 0 ? 0.52 : 0.62)); g.translate(-px, -py);
      g.save(); g.translate(s * -7 * U, 9 * U); edge(() => 0); g.fillStyle = INK; g.fill(); g.restore();      // its shadow falls into the hole
      g.save(); edge(() => 0); g.clip(); g.drawImage(snap, 0, 0, v.W, v.H);
      // the fibre: the inside of the paper was never printed on. A thread of his ink has got into it. Under the page there is only the desk
      g.beginPath(); g.rect(-60, top, v.W + 120, foot - top); g.clip();
      for (const [k, col] of [[1.55, rim], [1.16, INK], [1, PAPER]]) { g.beginPath(); path.forEach((p) => g.lineTo(p.x + s * wide(p.u), p.y)); for (let i = n; i >= 0; i--) { const p = path[i]; g.lineTo(p.x + s * (wide(p.u) + (s < 0 ? p.a : p.b) * k), p.y); } g.closePath(); g.fillStyle = col; g.fill(); }
      g.restore(); g.restore();
    };
    path.forEach((p, i) => { p.u = i / n; });
    const top1 = canvas(v.W * D, v.H * D), g = top1.getContext('2d'); let u0 = 0, last = performance.now();
    top1.style.cssText = `position:absolute;top:0;left:0;width:${v.W}px;height:${v.H}px;pointer-events:none;z-index:60`; (document.getElementById('ui') || document.body).append(top1);
    const show = () => {
      const u = u0 - fly; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, v.W, v.H); if (u <= 0) { g.drawImage(snap, 0, 0, v.W, v.H); return; }
      const run = clamp(u / 0.17), far = 0.06 + run * run * 1.05, pull = Math.pow(clamp((u - 0.15) / 0.55), 1.9) * 1.25, wide = (q) => (7 + 21 * smooth(0, 0.17, u)) * U * smooth(far, far * 0.35, Math.abs(q - my));
      half(g, -1, wide, pull); half(g, 1, wide, pull);
      for (const b of bits) { const w = u - b.at; if (w <= 0) continue; const k = 1 - smooth(0.3, 0.5, w); if (k <= 0) continue; g.save(); g.translate(b.x + b.vx * w, b.y + b.vy * w + 900 * U * w * w); g.rotate(b.a + b.w * w); g.scale(k, k); g.save(); g.translate(3 * U, 4 * U); quad(g, b.s, INK); g.restore(); quad(g, b.s, PAPER); g.restore(); }
    };
    const turn = () => { const now = performance.now(); u0 += clamp((now - last) / 1000, 0, 0.06); last = now; if (u0 > fly + 0.72) { top1.remove(); drop(snap); drop(top1); return; } show(); requestAnimationFrame(turn); };
    show(); requestAnimationFrame(turn); setTimeout(() => { sfx('page_tear'); sfx('paper_rip', { vol: 0.7 }); }, fly * 1000);
  }
  /* the game turns a page of its own when somebody leaves here, in the same breath. One is enough */
  function hush() {
    const real = Cine.wipe, mine = (o) => { if (o.end) o.end(); }; Cine.wipe = mine; setTimeout(() => { if (Cine.wipe === mine) Cine.wipe = real; }, 0);
  }

  // ============================================================ for the game
  /* never whoever the game is about to put across the desk: that room is not ours to furnish */
  const CAST = ['art', 'gym', 'chemistry', 'history', 'biology', 'myth', 'drama', 'lunch', 'computers', 'literature', 'astronomy', 'math', 'music', 'physics', 'geography', 'principal', 'nibbles', 'gwen', 'brick', 'percy', 'twins', 'kyle', 'grout', 'moe'];
  /* Whoever it is, he may still be on his way: then we wait for him, and only the first of the others may have to come out of his seat (index.html, BT.late). peek: only asking */
  function next(peek) {
    const late = BT.late && !BT.late.here || peek === true, st = BT.util && BT.util.store, run = st && st.get('run', null), foe = run && run.duel && run.duel.foe, busy = [run && run.subject, foe && foe.subject, !run && !(BT.UI && BT.UI.meta && BT.UI.meta.get().coached) ? 'myth' : null];
    const there = (id) => BT.Scenes && BT.Scenes[id] && (BT.Scenes[id].boss || BT.Scenes[id].solo), here = late ? CAST : CAST.filter(there), all = here.filter((id) => !busy.includes(id)), list = all.length ? all : here, n = st ? st.get('face', 0) : 0, id = list[n % list.length]; if (st && there(id)) st.set('face', (n + 1) % 1e6); return id;
  }
  function build() { L = plan(Stage.view); buildPaper(); buildName(); stains = [{ x: 0, y: L.cy, k: 0, shape: blotch(31, 181, L.room / 2 + 2, { sq: 2.2, foot: 0.85 }) }]; sheetKey = ruledKey = ''; S.size = Stage.view.W * 10000 + Stage.view.H; }
  /* the middle of his mouth, in stage pixels. That is where the hall pass goes, and where the ink comes from */
  function maw() { const G = guest; return G && G.at && L ? { x: (G.at[2] + 195) * L.U, y: (G.at[3] + (G.at[3] - G.at[1]) * 0.55) * L.U } : { x: Stage.view.W / 2, y: Stage.view.H * 0.4 }; }
  function skip() { if (!intro) return; intro = false; S.u = Math.max(S.u, T_LEAN); const G = guest; if (G && !G.came) while (!work(50)); }

  Cine.title = function (g, t, dt) {
    if (!S.on) Cine.title.enter({}); S.lastDraw = performance.now();
    if (S.torn) { Stage.screen(g); g.fillStyle = INK; g.fillRect(0, 0, Stage.view.W, Stage.view.H); return; }      // there is no page any more, only the desk
    if (S.size !== Stage.view.W * 10000 + Stage.view.H) { const k = stains[0].k; build(); stains[0].k = k; if (guest) guest.jobs.push(() => { meet(!FRAME[guest.id]); }); }
    if (intro && S.u > 0.98) intro = false;
    scene(g, t, dt); Stage.screen(g);
  };
  /* nobody who asked for less motion sees him come: he is there */
  function still() { if (!Stage.calm || !guest) return; while (!work(100)); arrive(guest); Object.assign(guest, { k: 1, here: true, u: 9, push: 0, out: 1, feel: 0 }); act(guest); S.open = 1; }
  Object.assign(Cine.title, {
    enter(o = {}) {
      build(); bind(); Object.assign(S, { on: true, torn: 0, u: 0, open: 0, vo: 0, swell: 0, press: 0, quiet: 0, seen: 0, aim: null, point: null, held: 0, down: null, thumb: 0, shake: 0, at: 0 }); shove.x = shove.y = 0; trail = []; drops = []; pools = []; dare = readDare(); gone = 0; intro = !!o.intro && !Stage.calm; S.told = -1; invite(o.who || next()); if (intro) work(30); if (I.queue && BT.UI && BT.UI.title && BT.UI.title.ahead) I.queue.push(...BT.UI.title.ahead());      // the first time there is a curtain in front of us anyway, but not for long
      still();
    },
    leave() {
      if (S.on && (S.torn || performance.now() - S.lastDraw < 1500) && Cine.wipe && !Stage.calm && L) { Cine.title.go(0); hush(); }
      S.on = false; dismiss(); drop(sheet); sheet = ruled = null; sheetKey = ruledKey = ''; words = []; stains = []; intro = false;
    },
    /* somebody has pressed something that leads away from here. The page tears now, whatever is coming. fly: so long the hall pass needs to get to his mouth */
    go(fly = 0.15) { if (!S.on || S.torn || Stage.calm || !L) return; S.torn = performance.now(); tear(maw(), guest ? guest.rim : BLUE, fly); },
    skip,
    /* a scrap of paper, or null: he looks at what you are about to press */
    glance(el) { if (!el || !el.getBoundingClientRect) { S.held = Math.min(S.held, 0.4); return; } const r = el.getBoundingClientRect(); S.point = { x: r.left + r.width / 2 - Stage.view.left, y: r.top + r.height / 2 }; S.held = 1.6; S.quiet = 0; if (guest && guest.here && !(guest.feel > 0)) feel(guest.come, 0.9); },
    S, FRAME, work, next, plan: () => L,
  });
  Object.defineProperty(Cine.title, 'guest', { get: () => guest });
  Object.defineProperty(Cine.title, 'mouth', { get: maw });
  Object.defineProperty(Cine.title, 'menuTop', { get: () => { const l = plan(Stage.view); return Math.round(l.low * l.U); } });
  Object.defineProperty(Cine.title, 'ready', { get: () => !intro && !(BT.late && !BT.late.here) });

  // ============================================================ kept for the endings (src/cine/endings.js)
  /* the two marks that open their eyes in the sun over the summer school */
  Art.beast = { Q: null, build() {
    if (Art.beast.Q) return; I.seed(62000); Art.beast.Q = { x1: brush('-17,-18,7 -4,-4,8 10,10,8.6 18,19,3', { rough: 0.6 }), x2: brush('17,-17,8 4,-1,8 -10,13,7 -18,20,2', { rough: 0.6, dry: 0.12, bristle: 1.6 }), o: brush('4,-21,5 -9,-20,9 -21,-7,8 -20,10,9 -5,21,8 13,18,9 22,3,7 18,-13,8.6 4,-23,5 -8,-24,1', { rough: 0.7 }) };
  } };

  // ============================================================ the school
  /* shared with the endings. origin: middle of the front step. wings 104 high, tower to the right */
  const School = (Art.school = (() => {
    const wins = [], pane = (x, y, w, h, on) => wins.push({ x, y, w, h, on });
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) if (!(s === 1 && c === 1)) pane(s * (75 + c * 37), -83 + r * 42, 22, 28, [1, 0, 1, 1, 1, 0][(c + r * 3 + (s > 0 ? 2 : 0)) % 6]);
    pane(118, -122, 15, 26, 1);
    function bake(g) {
      I.seed(61000);
      const wall = (s, c, w) => { const f = form(s, { w: w || [2, 5], shade: 0.5, rough: 0.7 }); f.draw(g, c, NIGHT); return f; };
      // wings
      const a = wall('-190,4! -186,-100! -44,-104! -44,4!', TEAL), b = wall('44,4! 44,-104! 186,-100! 190,4!', TEAL);
      // tower stands on the right wing
      const tw = wall('92,4! 94,-168! 144,-168! 146,4!', BONE);
      tw.within(g, (g) => { blot('126,-176! 122,-110 128,-60 124,10! 160,10! 160,-176!', { rough: 1.4 }).fill(g, NIGHT); feather('124,-168 121,-110 127,-60 123,4', { n: 26, len: [5, 15], w: 5, dir: Math.PI + 0.2, flat: 1 }).fill(g, NIGHT); });
      for (const f of [a, b]) f.within(g, (g) => {
        // shade falls from the roof and the far side; brick picked out in clusters, never a grid
        blot('-200,-112! -40,-112! -40,-92 -70,-88 -110,-92 -150,-87 -200,-90!').fill(g, NIGHT); blot('40,-112! 200,-112! 200,-88 150,-86 110,-91 70,-87 40,-90!').fill(g, NIGHT);
        blot('164,-110! 200,-110! 200,10! 170,10! 166,-40 172,-70').fill(g, NIGHT); feather('168,-84 166,-50 171,-20 168,2', { n: 14, len: [5, 16], w: 5, dir: Math.PI, flat: 1 }).fill(g, NIGHT);
        blot('-56,-110! -40,-110! -40,10! -62,10! -58,-30 -61,-60').fill(g, NIGHT);
        const R = rnd(5); for (let i = 0; i < 34; i++) { const x = R.pick([-180, -140, -102, -66, 58, 154]) + R.range(-9, 9), y = R.range(-78, -6); brush(`${x},${y},.4 ${x + 3},${y + 0.4},1.8 ${x + R.range(6, 9)},${y},.4`).fill(g, NIGHT); }
        brush('-192,-46,1 -110,-47,2.2 -42,-46,1').fill(g, BONE); brush('42,-46,1 110,-47,2.2 188,-46,1').fill(g, BONE);
      });
      // roof edges
      wall('-196,-98! -192,-110! -40,-114! -40,-102!', BONE, [1.6, 4]); wall('40,-102! 40,-114! 92,-112! 92,-100!', BONE, [1.6, 4]); wall('146,-100! 146,-111! 192,-110! 196,-98!', BONE, [1.6, 4]);
      for (const x of [-178, -170, -160, -120, -108, 60, 70, 168]) brush(`${x},-109,1.6 ${x - 1},-103,2.4 ${x},-99,.6`).fill(g, NIGHT);
      // chimney, vents
      wall('-166,-110! -166,-128! -152,-128! -152,-110!', HOT, [1.6, 4]); blot('-158,-128! -150,-128! -150,-110! -157,-110!').fill(g, NIGHT);
      // middle block
      const c = wall('-56,6! -54,-116! 54,-116! 56,6!', BONE);
      c.within(g, (g) => { blot('34,-120! 60,-120! 60,10! 38,10! 41,-30 35,-70').fill(g, NIGHT); feather('37,-114 34,-70 40,-30 37,4', { n: 18, len: [5, 15], w: 5, dir: Math.PI + 0.15, flat: 1 }).fill(g, NIGHT); blot('-60,-104! 60,-104! 60,-96 20,-98 -30,-95 -60,-98!').fill(g, NIGHT); });
      wall('-66,-112! 0,-152! 66,-112! 66,-106! -66,-106!', HOT); blot('0,-152! 66,-112! 66,-107! 18,-107! 30,-120').fill(g, NIGHT); brush('-54,-113,1 -4,-143,2.6 8,-138,.6').fill(g, BONE);
      oval(g, -2, -121, 8, 8, NIGHT); oval(g, -2, -121, 5.6, 5.6, BONE); dline(g, [[-6, -125, 2], [2, -117, 2.4]], BLUE); dline(g, [[2, -125, 2], [-6, -117, 2]], BLUE);
      // name board
      wall('-42,-93! 42,-94! 42,-77! -42,-76!', NIGHT, [0.6, 1.2]); g.fillStyle = BONE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '15px Display'; g.fillText('P.S. 9', 0, -84.5);
      // the door: a mouth of light
      wall('-27,6! -27,-46! -18,-62 0,-68 18,-62 27,-46! 27,6!', BONE, [1.4, 4]); blot('-21,6! -21,-45! -13,-57 0,-61 13,-57 21,-45! 21,6!', { rough: 0.4 }).fill(g, SUN);
      wall('-21,4! -21,-45! -12,-38! -12,9!', HOT, [1, 3]); wall('21,4! 21,-45! 12,-38! 12,9!', HOT, [1, 3]);
      wall('-40,6! 40,6! 44,13! -44,13!', BONE, [1, 3]); wall('-50,13! 50,13! 54,21! -54,21!', BONE, [1, 3]);
      // tower head: clock, louvres, hat
      wall('86,-168! 88,-176! 150,-176! 152,-168!', BONE, [1.6, 4]); wall('92,-176! 94,-222! 144,-222! 146,-176!', TEAL); blot('128,-222! 146,-222! 148,-176! 126,-176! 130,-200').fill(g, NIGHT);
      wall('86,-222! 119,-268! 152,-222!', HOT); blot('119,-268! 152,-222! 124,-222! 128,-240').fill(g, NIGHT); brush('96,-224,.8 116,-256,3 118,-250,.6').fill(g, BONE);
      brush('119,-266,2.4 119,-284,2 119,-292,.6').fill(g, NIGHT); oval(g, 119, -277, 3.4, 3.4, SUN);
      form('101,-200 119,-218 137,-200 119,-182', { w: [2.4, 5], rough: 0.4 }).draw(g, BONE, NIGHT);
      for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; dline(g, [[119 + Math.cos(q) * 13, -200 + Math.sin(q) * 13, 1.2], [119 + Math.cos(q) * 15.6, -200 + Math.sin(q) * 15.6, i % 3 ? 1.2 : 2.6]], NIGHT); }
      // window frames, dark. the lights are live
      for (const w of wins) { wall(`${w.x - w.w / 2 - 2},${w.y - w.h / 2 - 2}! ${w.x + w.w / 2 + 2},${w.y - w.h / 2 - 2}! ${w.x + w.w / 2 + 2},${w.y + w.h / 2 + 2}! ${w.x - w.w / 2 - 2},${w.y + w.h / 2 + 2}!`, NIGHT, [0.8, 2]); wall(`${w.x - w.w / 2 - 5},${w.y + w.h / 2 + 1}! ${w.x + w.w / 2 + 5},${w.y + w.h / 2 + 1}! ${w.x + w.w / 2 + 4},${w.y + w.h / 2 + 5}! ${w.x - w.w / 2 - 4},${w.y + w.h / 2 + 5}!`, BONE, [0.8, 2]); }
    }
    /* what moves on the building. o.lit(i) 0..1, o.t */
    function live(g, t, o = {}) {
      wins.forEach((w, i) => {
        const on = o.lit ? o.lit(i, w) : w.on; if (on < 0.05) return;
        const x = w.x - w.w / 2, y = w.y - w.h / 2, b = I.boil;
        quad(g, [x + noise1(i + b, 1) * 0.5, y, x + w.w, y + noise1(i * 3 + b, 2) * 0.6, x + w.w + noise1(i * 5 + b, 3) * 0.5, y + w.h, x, y + w.h], SUN);
        if (i === 0) { const q = Math.sin(t * 5) * (Math.sin(t * 0.7) > 0.2 ? 1 : 0.1); oval(g, w.x - 1, y + 15, 5, 5.6, NIGHT); quad(g, [w.x - 8, y + w.h, w.x - 6, y + 21, w.x + 5, y + 21, w.x + 7, y + w.h], NIGHT); dline(g, [[w.x + 5, y + 23, 2.6], [w.x + 9, y + 16, 2.4], [w.x + 7 + q * 3, y + 8, 2.2]], NIGHT); }
        else if (i === 3) { const q = (t * 7) % 46 - 14; oval(g, w.x - q, y + 14, 4.4, 5, NIGHT); quad(g, [w.x - q - 7, y + w.h, w.x - q - 5, y + 19, w.x - q + 5, y + 19, w.x - q + 7, y + w.h], NIGHT); }
        dline(g, [[w.x, y - 1, 2], [w.x + 0.4, y + w.h + 1, 2.2]], NIGHT); dline(g, [[x, w.y - 2, 2], [x + w.w, w.y - 2.4, 2]], NIGHT);
      });
      // one minute to the bell, for ever
      const s = Math.floor(t) + outBack(clamp((t % 1) * 7)), q = s / 60 * TAU - TAU / 4;
      dline(g, [[119, -200, 3], [111, -203, 2.4]], NIGHT); dline(g, [[119, -200, 2.6], [118, -213, 1.6]], NIGHT); dline(g, [[119 - Math.cos(q) * 4, -200 - Math.sin(q) * 4, 1], [119 + Math.cos(q) * 13, -200 + Math.sin(q) * 13, 1]], HOT); oval(g, 119, -200, 2, 2, NIGHT);
    }
    /* a pennant on the left wing */
    function flag(g, t, wind = 1) {
      dline(g, [[-176, -106, 3.4], [-177, -140, 2.8], [-176, -172, 2.2]], NIGHT); oval(g, -176, -174, 3, 3, SUN);
      const P = (u, e) => [-174 + u * 46, -168 + e * (13 * (1 - u * 0.75)) + 8 * u + Math.sin(u * 5 - t * 5 * wind) * 5 * u];
      const trace = (k) => { g.beginPath(); for (let i = 0; i <= 8; i++) { const p = P(i / 8, -1); g.lineTo(p[0], p[1] - k); } for (let i = 8; i >= 0; i--) { const p = P(i / 8, 1); g.lineTo(p[0] + k * 0.6, p[1] + k); } g.closePath(); };
      trace(2); g.fillStyle = NIGHT; g.fill(); trace(0); g.fillStyle = HOT; g.fill();
      const a = P(0.12, -0.5), b = P(0.36, 0.5), c = P(0.36, -0.5), d = P(0.12, 0.5); dline(g, [[a[0], a[1], 2.4], [b[0], b[1], 3]], BONE); dline(g, [[c[0], c[1], 2.4], [d[0], d[1], 3]], BONE);
    }
    return { bake, live, flag, wins };
  })());

  // ============================================================ you
  /* the kid from behind, origin at the feet, about 66 high */
  Art.kid = (g, t, o = {}) => {
    const br = Math.sin(t * 2.4) * 0.6, up = o.up || 0, w = Math.sin(t * 0.8) * 0.8;
    tube(g, [[-5, -26, 9], [-7, -12, 7], [-8, -2, 6]], NIGHT, { w: [0, 0] }); tube(g, [[5, -26, 9], [8, -12, 7], [9, -2, 6]], NIGHT, { w: [0, 0] }); oval(g, -10, -1, 7, 3.4, NIGHT); oval(g, 11, -1, 7, 3.4, NIGHT); dline(g, [[-10, -9, 1], [-7, -8, 2.4], [-4, -9, 1]], BONE); dline(g, [[5, -9, 1], [8, -8, 2.4], [11, -9, 1]], BONE);
    g.save(); g.translate(w, br);
    tube(g, [[-11, -44, 8], [-17, -34, 7], [-14, -25, 6]], NIGHT, { w: [0, 0] }); tube(g, [[11, -44, 8], [18, -36, 7], [19, -26, 6]], NIGHT, { w: [0, 0] });
    quad(g, [-13, -48, 13, -48, 15, -22, -15, -22], NIGHT);
    // the pen that did it, still dripping
    g.save(); g.translate(19, -25); g.rotate(0.35); quad(g, [-3.4, -34, 3.4, -34, 3, 8, -3, 8], NIGHT); quad(g, [-1.8, -32, 1.8, -32, 1.8, 6, -1.8, 6], SUN); quad(g, [-3, 8, 3, 8, 0, 19], NIGHT); quad(g, [-1.4, 9, 1.4, 9, 0, 16], BONE); g.restore();
    quad(g, [-15.5, -50, 15.5, -50, 17.5, -20, -17.5, -20], NIGHT); g.beginPath(); g.moveTo(-13, -22); g.quadraticCurveTo(-15, -48, 0, -49); g.quadraticCurveTo(15, -48, 13, -22); g.closePath(); g.fillStyle = HOT; g.fill();
    quad(g, [4, -48, 15, -46, 14, -22, 5, -22], NIGHT); quad(g, [-9.5, -36, 8, -36, 8.6, -25, -10.4, -25], NIGHT); quad(g, [-7.8, -34, 3, -34, 3, -27, -8.4, -27], SUN); dline(g, [[-5, -51, 1.6], [0, -55, 2], [5, -51, 1.6]], NIGHT);
    g.save(); g.translate(0, -52); g.rotate(-up * 0.12 + Math.sin(t * 0.6) * 0.05); g.translate(0, -up * 1.2); quad(g, [-4, -2, 4, -2, 4, 5, -4, 5], NIGHT);
    g.beginPath(); const tuft = [[-12, 0], [-17, -4], [-13, -8], [-18, -14], [-11, -15], [-11, -23], [-4, -19], [1, -26], [5, -19], [13, -22], [11, -14], [18, -11], [13, -6], [16, 1], [8, 2]]; tuft.forEach((p, i) => { const s = i % 2 ? Math.sin(t * 3 + i) * 0.7 : 0; g.lineTo(p[0] + s, p[1]); }); g.closePath(); g.fillStyle = NIGHT; g.fill();
    dline(g, [[-12, -5, 0.6], [-11, -13, 2], [-6, -17, 0.6]], BONE); g.restore(); g.restore();
  };

})(window.BT = window.BT || {});

/* TIC TAC GO: BT.Paper, everything that is made of paper, and the desk it lies on.

   Whatever you win, pick, buy or read is a scrap somebody tore, cut, folded or taped. This file knows how such a scrap looks
   and what it does: land, lift, slide, turn over, get crumpled and flicked away, get taped, torn in half, stamped.

   THREE WAYS TO USE IT
     1 behind HTML      Paper.skin(el, 'sticky', {seed, fill})          the paper is painted behind el at its exact size. Text stays text
     2 on any canvas    const s = Paper.make('corner', 300, 150, {seed, paint(g, S) {...}});
                        s.draw(g, x, y, {rot, k, lift, bend, turn})     x, y is the middle. Costs one drawImage while it lies still
                        Paper.act.land(g, s, x, y, p, {...})            the same scrap while something happens to it, p 0..1
     3 a whole desk     const T = Paper.table(el, {...})                a canvas full of things that move by themselves

   KINDS      corner squared sticky index pass receipt slip note napkin bag backing comic poster tag           Paper.KIND[kind].pad = [top, right, bottom, left]: keep your text off that
   BITS       tape clip staple ring doodle                              lie on top of a sheet, each one drawImage
   WRITING    hand(...) somebody's handwriting     flow(...) a sentence in book type, numbers fat     carve(...) cut into the wood with a compass point
   Units are CSS pixels. Light comes from the upper left, so a shadow is solid ink to the lower right and grows with `lift`. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { blot, brush, feather, canvas, drop, inkEdge, rnd, noise1, noise2, clamp, lerp, smooth, outBack, outCubic, TAU } = Ink;

  /* the five colors of the school at night, and the few that only exist as paper */
  const C = { ink: '#14100f', pale: '#f7f1e3', core: '#fffdf6', deep: '#14837a', hot: '#d3231b', sun: '#ffc914', blue: '#1729b4', red: '#d3231b', kraft: '#e58a3c', mist: '#aebcf5', blush: '#f0a08a', amber: '#eda400' };
  const dpr = () => (BT.Stage && BT.Stage.grain ? BT.Stage.grain() : Math.min(2, window.devicePixelRatio || 1)), calm = () => !!(BT.Stage && BT.Stage.calm);
  const hash = (s) => (typeof s === 'number' ? Math.abs(s | 0) : BT.util.hash(String(s)) % 900000) + 7;

  // ================================================================ outlines
  /* how a side came to be the way it is. jig: how unevenly its points are spread. (t along it in px, n(x, k) noise -1..1, i) -> [how far it eats into the sheet, how much of the white inside shows] */
  const SIDE = {
    cut: { step: 9, at: (t, n) => [0.9 * n(t * 0.021, 1) + 0.4 * n(t * 0.11, 2), 0] },
    /* ripped off by hand: it never goes where it should (long waves), it stops and starts again (short ones), every few inches it runs into the page (a bite), and the edge is all fibers. The white inside of the paper shows more on one stretch than on the next, and most of all where it has run into the page */
    torn: { step: 2.4, at: (t, n) => { const bite = Math.max(0, n(t * 0.031, 7) - 0.4) * 15, wide = Math.max(0, n(t * 0.017, 11)) * 7; return [5.4 * n(t * 0.0125, 1) + 2.8 * n(t * 0.057, 2) + 1.5 * n(t * 0.21, 3) + 0.9 * n(t * 0.71, 4) + bite, Math.max(1, 2 + 4.2 * Math.abs(n(t * 0.027, 5)) + 1.7 * n(t * 0.33, 6) + bite * 0.35 + wide)]; } },
    /* the same behind an element: its words keep a distance from the edge that is measured in the stylesheet, so no bite may reach them */
    rip: { step: 2.4, at: (t, n) => { const [d, r] = SIDE.torn.at(t, n); return [d * 0.7, r * 0.85]; } },
    /* the same on something small, where a bite would be half of it */
    nick: { step: 2, at: (t, n) => { const [d, r] = SIDE.torn.at(t * 1.5 + 40, n); return [d * 0.42, r * 0.5]; } },
    /* out of a spiral notebook: the little tabs between the holes, some of them gone */
    ring: { step: 1.5, at: (t, n) => { const p = 15, i = Math.floor(t / p), u = (t / p - i) * p - p / 2, gone = n(i * 5.3, 8) > 0.1, d = Math.abs(u), hole = d < 4.3 ? Math.sqrt(18.5 - u * u) * 1.05 + 3.4 : 0, tab = 1.2 * n(t * 0.5, 9) + (gone && u > 0 && u < 7 ? 5.4 + n(t * 0.9, 3) : 0); return [Math.max(hole, tab), 0]; } },
    zig: { step: 3.6, at: (t, n, i) => [i % 2 ? 4.6 + 0.6 * n(t, 1) : 0, 0] },
    perf: { step: 1.1, at: (t, n) => { const p = 6.4, u = (t % p) - p / 2; return [Math.abs(u) < 1.9 ? Math.sqrt(3.7 - u * u) : 0, 0]; } },
    fold: { step: 14, at: (t, n) => [0.5 * n(t * 0.03, 1), 0] },
    soft: { step: 5, at: (t, n) => [2.2 * n(t * 0.024, 1) + 0.8 * n(t * 0.13, 2), 0] },
  };
  /* corners: points, clockwise. sides: a name for each side, from corner i to the next.
     -> {q: the outline, bands: where the white inside of the paper shows (out, inn: its two edges, n: which way is out), side: the points of each side} */
  function outline(corners, sides, seed) {
    const q = [], bands = [], side = [], m = corners.length;
    for (let i = 0; i < m; i++) {
      const a = corners[i], b = corners[(i + 1) % m], S = SIDE[sides[i]] || SIDE.cut, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, N = Math.max(2, Math.round(L / S.step)), o = [], z = [];
      const n = (x, k) => noise1(x + i * 37.7 + (seed % 991) * 0.73, (seed + k * 131 + i * 17) | 0);
      for (let j = 0; j <= N; j++) {
        const t = (j + (S.jig && j && j < N ? S.jig * n(j * 5.3, 9) : 0)) / N * L, e = Math.min(1, Math.min(t, L - t) / 9), [d, r] = S.at(t, n, j), D = d * e, x = a[0] + ux * t - uy * D, y = a[1] + uy * t + ux * D;
        o.push([x, y]); if (r) z.push([x - uy * r * (0.35 + 0.65 * e), y + ux * r * (0.35 + 0.65 * e)]);
      }
      side.push(o); if (z.length) bands.push(Object.assign(o.concat(z.slice().reverse()), { out: o, inn: z, n: [uy, -ux] })); for (let j = 0; j < o.length - 1; j++) q.push(o[j]);
    }
    return { q, bands, side };
  }
  const trace = (g, q) => { for (let i = 0; i < q.length; i++) i ? g.lineTo(q[i][0], q[i][1]) : g.moveTo(q[i][0], q[i][1]); g.closePath(); };
  const poly = (g, q, c) => { g.fillStyle = c; g.beginPath(); trace(g, q); g.fill(); };
  const clip = (g, q, fn) => { g.save(); g.beginPath(); trace(g, q); g.clip(); fn(g); g.restore(); };
  /* the ink around it: next to nothing on the lit side, a fat line on the other */
  function contour(q, thin, thick, seed, shade = 0.85) {
    const n = q.length, sx = Math.cos(shade), sy = Math.sin(shade), out = new Array(n), r = Math.max(1, Math.min(3, n / 5 | 0));
    for (let i = 0; i < n; i++) {
      const a = q[(i + n - r) % n], b = q[(i + r) % n]; let nx = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const d = clamp((nx * sx + ny * sy) * 0.5 + 0.5), s = (q[i][0] + q[i][1]) * 0.021, w = Math.max(0.5, lerp(thin, thick, Math.pow(d, 1.5)) * (1 + 0.34 * noise1(s + i * 0.004, seed + 3) + 0.14 * noise1(i * 0.31, seed + 9)));
      out[i] = [q[i][0] + nx * w, q[i][1] + ny * w];
    }
    return out;
  }

  // ================================================================ small tools of the trade
  /* a printed or ruled line */
  function rule(g, x0, y0, x1, y1, w, c, seed) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, N = Math.max(3, Math.round(L / 16)), a = [], b = [];      // the roller runs dry here and there, and no line is quite straight
    for (let i = 0; i <= N; i++) { const t = i / N * L, k = w * (0.62 + 0.42 * noise1(t * 0.05, seed)) * 0.5 + 0.15, d = noise1(t * 0.02, seed + 5) * 0.7, x = x0 + ux * t - uy * d, y = y0 + uy * t + ux * d; a.push([x - uy * k, y + ux * k]); b.push([x + uy * k, y - ux * k]); }
    poly(g, a.concat(b.reverse()), c);
  }
  const line = (g, s, c, o) => brush(s, Object.assign({ step: 2, rough: 0.25 }, o)).fill(g, c);
  const shape = (g, s, c, w = [1.2, 3.4], o) => { const q = Ink.sample(Ink.pts(s), true, (o && o.step) || 2.4), k = (o && o.seed) || 5; if (Ink.area(q) < 0) q.reverse(); poly(g, contour(q, w[0], w[1], k), (o && o.ink) || C.ink); poly(g, q, c); return q; };
  const at = (g, x, y, a, k, fn) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (k !== 1) g.scale(k, k); fn(g); g.restore(); };
  const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
  /* a hole somebody punched: you look at the black desk through it, and its lit rim */
  function punch(g, x, y, r) { oval(g, x + 0.9, y + 1.1, r + 1, r + 1.2, C.core); oval(g, x, y, r, r * 1.04, C.ink); }
  /* lettering that was printed at a factory: sits still, no boil */
  const print = (g, s, x, y, size, c, o = {}) => { g.font = `${o.italic ? 'italic ' : ''}${size}px ${o.font || 'Thick'}`; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = c; if (o.max) { const w = g.measureText(s).width; if (w > o.max) { size *= o.max / w; g.font = `${size}px ${o.font || 'Thick'}`; } } g.fillText(s, x, y); };
  /* a pen that only pretends to write: from far enough away it is somebody's homework */
  function scrawl(g, x, y, w, size, c, seed) {
    const R = rnd(seed); let X = x; const end = x + w; g.save(); g.strokeStyle = c; g.lineWidth = size * 0.17; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    while (X < end) { const n = 2 + (R() * 5 | 0); for (let i = 0; i < n * 2 && X < end; i++) { const tall = R() < 0.22 ? 1.9 : 1, Y = y - (i % 2 ? size * R.range(0.5, 1) * tall : R.range(-0.12, 0.1) * size); i ? g.lineTo(X, Y) : g.moveTo(X, Y); X += size * R.range(0.24, 0.5); } X += size * R.range(0.5, 1); }
    g.stroke(); g.restore();
  }
  /* it was folded here once: a line that comes and goes, white beside it where the surface has cracked, and a few splinters where folds meet the edge */
  const SHADY = '#ead2a8';
  function crease(g, x0, y0, x1, y1, seed, o = {}) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L, c = o.color || C.ink; rule(g, x0 - uy * 1.6, y0 + ux * 1.6, x1 - uy * 1.6, y1 + ux * 1.6, 2.4, C.core, seed + 1);
    let t = 0, i = 0; while (t < L) { const l = Math.min(L - t, 34 + 60 * Math.abs(noise1(i * 3.1, seed))), k = (o.w || 2.6) * (0.55 + 0.6 * Math.abs(noise1(i * 1.7 + 4, seed))); line(g, `${x0 + ux * t},${y0 + uy * t},.4 ${x0 + ux * (t + l * 0.4)},${y0 + uy * (t + l * 0.4)},${k} ${x0 + ux * (t + l)},${y0 + uy * (t + l)},.4`, c, { seed: seed + i }); t += l * (0.92 + 0.24 * Math.abs(noise1(i * 2.3, seed + 7))); i++; }
  }

  // ================================================================ the papers
  /* side   [top, right, bottom, left]        fill, back   both faces        w    [thin, thick] ink around it       pad  [top, right, bottom, left] where not to write
     wild   how far the corners may stray     curl         [corner, size], corners clockwise from the upper left    round how much of every corner is cut off
     print(g, w, h, S)   what the factory put on it. S: {R: random, seed, o}. It may leave S.lines = {y, gap}: the lines you write on       two: the other side looks the same */
  const KIND = {
    /* a piece of a notebook page. o.from: which piece. 0 upper left corner, 1 upper right, 2 lower right, 3 lower left, 4 out of the middle, 5 the edge with the holes
       o.line, o.gap: where the first line is and how far apart they are */
    corner: {
      side: (o) => ['torn', 'torn', 'torn', o.from === 5 ? 'ring' : 'torn'],      // nobody in this school has scissors
      fill: C.pale, back: C.pale, two: true, w: [1.2, 6], wild: 6, pad: [12, 14, 12, 16],
      print(g, w, h, S) {
        const R = S.R, f = S.o.from || 0, gap = S.o.gap || 21, y0 = S.o.line || 27, t = R.range(-0.008, 0.008) * w; S.lines = { y: y0, gap, t };
        for (let y = y0 % gap, i = 0; y < h + 8; y += gap, i++) if (y > (f < 2 ? 22 : 2)) rule(g, -6, y - t / 2, w + 6, y + t / 2, 1.5, C.mist, S.seed + i);
        const x = f === 0 || f === 3 ? 21 : f === 5 ? 31 : 0; if (x) { rule(g, x, -6, x + t * 0.3, h + 6, 1.9, C.blush, S.seed + 60); if (f !== 5 && S.o.holes !== false) punch(g, 10.4, h * 0.5 + R.range(-10, 10), 4.4); }
      },
    },
    /* squared paper, the back of a maths book. o.square: how wide a square is */
    squared: {
      side: ['ring', 'torn', 'torn', 'torn'], fill: C.pale, back: C.pale, two: true, w: [1.2, 6], wild: 5, pad: [18, 13, 13, 13],
      print(g, w, h, S) { const p = S.o.square || 13; for (let x = p * 0.6, i = 0; x < w + 4; x += p, i++) rule(g, x, -6, x + 0.6, h + 6, i % 5 ? 1.1 : 1.7, S.o.pale || C.mist, S.seed + i); for (let y = p * 0.6, i = 0; y < h + 4; y += p, i++) rule(g, -6, y, w + 6, y + 0.6, i % 5 ? 1.1 : 1.7, S.o.pale || C.mist, S.seed + 90 + i); S.lines = { y: p * 2.6, gap: p * 1.5, t: 0 }; },
    },
    sticky: {
      side: ['cut', 'cut', 'soft', 'cut'], fill: C.sun, back: C.amber, w: [1.2, 5.5], wild: 3, pad: [16, 12, 14, 13], curl: [2, 24],
      print(g, w, h, S) { feather(`0,3 ${w * 0.3},2 ${w * 0.7},3 ${w},2`, { n: Math.round(w / 11), len: [5, 17], w: 3, dir: Math.PI / 2, seed: S.seed }).fill(g, C.amber); },
    },
    index: {
      side: ['cut', 'cut', 'cut', 'cut'], fill: C.pale, back: C.pale, w: [1.6, 5.5], wild: 1.5, round: 7, pad: [14, 14, 12, 14],
      print(g, w, h, S) { const gap = S.o.gap || 21, y0 = S.o.line || 34; rule(g, -4, y0, w + 4, y0 + 0.8, 2.6, C.hot, S.seed); for (let y = y0 + gap, i = 0; y < h - 3; y += gap, i++) rule(g, -4, y, w + 4, y + 0.6, 1.4, C.mist, S.seed + 2 + i); S.lines = { y: y0, gap, t: 0 }; },
    },
    /* laminated, on a string, and it has been in a toilet. o.title */
    pass: {
      side: ['cut', 'cut', 'cut', 'cut'], fill: C.deep, back: C.deep, w: [1.8, 6.5], wild: 2, round: 11, pad: [46, 18, 18, 18],
      print(g, w, h, S) {
        const s = S.seed; rule(g, 5, 5, w - 5, 5, 1.6, C.pale, s); rule(g, 5, 5, 5, h - 5, 1.6, C.pale, s + 1); rule(g, w - 5, 5, w - 5, h - 5, 1.6, C.pale, s + 2); rule(g, 5, h - 5, w - 5, h - 5, 1.6, C.pale, s + 3);
        const p = outline([[10, 38], [w - 10, 37], [w - 10, h - 10], [10, h - 10]], ['cut', 'cut', 'cut', 'cut'], s + 5).q; poly(g, contour(p, 1, 3, s + 6), C.ink); poly(g, p, C.pale);
        print(g, S.o.title === undefined ? 'HALL PASS' : S.o.title, 15, 30, 21, C.sun, { max: w - 60 }); oval(g, w - 21, 21, 9.5, 9.5, C.pale); oval(g, w - 21, 21, 5, 5.2, C.ink);
      },
      /* the plastic it is welded into still shines */
      over(g, w, h) { for (const [x, b] of [[w * 0.7, 9], [w * 0.7 + 15, 3.5]]) poly(g, [[x + 17, 41], [x + 17 + b, 41], [x - 11 + b, 41 + Math.min(58, h - 56)], [x - 11, 41 + Math.min(58, h - 56)]], C.core); },
    },
    /* out of a till that has seen better days. o.title, o.code: false for no bar code */
    receipt: {
      side: ['zig', 'cut', 'zig', 'cut'], fill: C.core, back: C.core, w: [1.2, 5], wild: 2, pad: [18, 13, 18, 13],
      print(g, w, h, S) { const s = S.seed; if (S.o.title) { print(g, S.o.title, w / 2, 33, 20, C.ink, { align: 'center', max: w - 30 }); for (let x = 12; x < w - 14; x += 9) rule(g, x, 42, x + 5, 42, 2, C.ink, s + x | 0); } if (S.o.code !== false && h > 130) { const R = rnd(s); let x = w * 0.2; g.fillStyle = C.ink; while (x < w * 0.8) { const b = R.range(1, 3.6); g.fillRect(x, h - 38, b, 22); x += b + R.range(1.2, 3.4); } } },
    },
    /* they have a whole pad of these with your name already on it. o.title */
    slip: {
      side: ['perf', 'cut', 'cut', 'cut'], fill: C.pale, back: C.blush, w: [1.4, 6], wild: 2.5, pad: [46, 14, 13, 14],
      print(g, w, h, S) { const s = S.seed; poly(g, [[-6, -6], [w + 6, -6], [w + 6, 33], [w * 0.5, 34.4], [-6, 33]], C.hot); rule(g, -4, 35, w + 4, 35.6, 3.4, C.ink, s); print(g, S.o.title === undefined ? 'DETENTION' : S.o.title, 13, 27, 21, C.pale, { max: w - 26 }); S.lines = { y: 62, gap: 22, t: 0 }; },
    },
    /* passed along three rows, folded small: every second field leans away from the light. o.folds: [across, down] how many fields it was folded into, o.lined */
    note: {
      side: ['cut', 'cut', 'torn', 'cut'], fill: C.pale, back: C.pale, two: true, w: [1.3, 6], wild: 4, pad: [14, 14, 16, 14],
      print(g, w, h, S) {
        const [nx, ny] = S.o.folds || [3, 2], s = S.seed, R = S.R, V = [], H = []; for (let i = 0; i <= nx; i++) V.push([w * i / nx + (i % nx ? R.range(-4, 4) : i ? 12 : -12), w * i / nx + (i % nx ? R.range(-4, 4) : i ? 12 : -12)]); for (let j = 0; j <= ny; j++) H.push([h * j / ny + (j % ny ? R.range(-3, 3) : j ? 12 : -12), h * j / ny + (j % ny ? R.range(-3, 3) : j ? 12 : -12)]);
        const X = (i, y) => lerp(V[i][0], V[i][1], y / h), Y = (j, x) => lerp(H[j][0], H[j][1], x / w), P = (i, j) => { const x = X(i, h * j / ny); return [x, Y(j, x)]; };
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2) poly(g, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], S.o.shade || SHADY);
        if (S.o.lined) for (let y = 27, i = 0; y < h; y += 21, i++) rule(g, -6, y, w + 6, y + 1, 1.5, C.mist, s + 300 + i);
        for (let j = 1; j < ny; j++) crease(g, -4, H[j][0], w + 4, H[j][1], s + j * 9); for (let i = 1; i < nx; i++) crease(g, V[i][0], -4, V[i][1], h + 4, s + 50 + i * 9);
      },
    },
    /* somebody wiped something with it */
    napkin: {
      side: ['soft', 'soft', 'soft', 'soft'], fill: C.core, back: C.core, two: true, w: [1.2, 5.5], wild: 4, pad: [19, 19, 19, 19],
      print(g, w, h, S) {
        const s = S.seed, R = S.R; poly(g, [[w * 0.5 + 3, -4], [w + 6, -4], [w + 6, h * 0.5 + 3], [w * 0.5, h * 0.5]], '#f1e9d8'); poly(g, [[-6, h * 0.5 - 2], [w * 0.5, h * 0.5], [w * 0.5 - 2, h + 6], [-6, h + 6]], '#f1e9d8'); crease(g, w * 0.5 + 3, -4, w * 0.5 - 2, h + 4, s, { color: C.mist }); crease(g, -4, h * 0.5 - 2, w + 4, h * 0.5 + 3, s + 9, { color: C.mist });
        g.fillStyle = C.mist; for (let k = 0; k < 2; k++) { const m = 8 + k * 5; for (let x = m; x < w - m + 1; x += 7) for (const y of [m, h - m]) { g.beginPath(); g.arc(x + noise1(x, s) * 0.6, y, 1.25, 0, TAU); g.fill(); } for (let y = m + 7; y < h - m - 1; y += 7) for (const x of [m, w - m]) { g.beginPath(); g.arc(x, y + noise1(y, s) * 0.6, 1.25, 0, TAU); g.fill(); } }
        if (S.o.stain !== false) { const x = w * R.range(0.8, 0.9), y = h * R.range(0.7, 0.8); blot(`${x - 17},${y + 3} ${x - 8},${y - 11} ${x + 9},${y - 10} ${x + 19},${y - 1} ${x + 9},${y + 9} ${x - 6},${y + 10}`, { seed: s, rough: 1.6, step: 3 }).fill(g, C.hot); line(g, `${x - 30},${y + 15},1 ${x - 16},${y + 6},6 ${x},${y},3`, C.hot, { seed: s, dry: 0.2 }); oval(g, x + 24, y + 13, 2.6, 2.2, C.hot); }
      },
    },
    /* a paper bag, standing up, mouth on top. o.stripes: false for a plain brown one */
    bag: {
      side: ['zig', 'soft', 'cut', 'soft'], fill: C.pale, back: C.pale, w: [1.6, 7], wild: 3, pad: [34, 16, 16, 16],
      print(g, w, h, S) {
        const s = S.seed, stripes = S.o.stripes !== false; if (stripes) { const n = Math.max(4, Math.round(w / 23)), p = w / n; for (let i = 0; i < n; i++) poly(g, outline([[i * p + p * 0.22, -4], [i * p + p * 0.72, -4], [i * p + p * 0.74 + noise1(i, s) * 2, h + 4], [i * p + p * 0.2 + noise1(i, s + 1) * 2, h + 4]], ['fold', 'fold', 'fold', 'fold'], s + i).q, C.hot); }
        // the side that folds in, and the bottom
        blot(`${w - 17},-6! ${w + 9},-6! ${w + 9},${h + 9}! ${w - 10},${h + 6}! ${w - 25},${h * 0.72} ${w - 13},${h * 0.4}`, { seed: s + 20, rough: 0.9 }).fill(g, C.ink); line(g, `${w - 7},${h * 0.2},1 ${w - 6},${h * 0.5},3 ${w - 9},${h * 0.84},1`, stripes ? C.hot : C.amber, { seed: s });
        line(g, `-4,${h - 21},2 ${w * 0.3},${h - 23},3.6 ${w * 0.7},${h - 20},3 ${w - 16},${h - 23},1.6`, C.ink, { seed: s + 21 }); line(g, `-3,${h - 21},1 8,${h - 10},2.6 17,${h + 3},1`, C.ink, { seed: s + 22 });
        for (const [x, y, a, l] of [[w * 0.2, h * 0.36, 0.5, 26], [w * 0.62, h * 0.56, -0.6, 30], [w * 0.34, h * 0.68, 0.2, 20]]) line(g, `${x},${y},.6 ${x + Math.cos(a) * l * 0.5},${y + Math.sin(a) * l * 0.5 + 2},3.4 ${x + Math.cos(a) * l},${y + Math.sin(a) * l},.6`, C.ink, { seed: s + x | 0 });
      },
      /* you can see into it: the far rim, and the dark */
      over(g, w, h, S) { const q = []; for (let i = 0; i <= 24; i++) { const u = i / 24, y = 15 + 5 * Math.sin(u * Math.PI) + (i % 2 ? 4 : 0); q.push([4 + (w - 9) * u, y]); } const top = S.side ? S.side[0] : [[0, 0], [w, 0]]; poly(g, top.concat(q.slice().reverse()), C.ink); const back = top.map(([x, y]) => [x, y + 5.5]); poly(g, top.concat(back.reverse()), S.o.stripes === false ? C.amber : C.mist); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.lineJoin = 'round'; g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); },
    },
    /* waxed paper that stickers come on, and a brand nobody remembers. o.title, o.small */
    backing: {
      side: ['cut', 'perf', 'cut', 'perf'], fill: '#d7e4e4', back: '#eef6f5', w: [1.4, 5.5], wild: 2, pad: [36, 12, 12, 12],
      print(g, w, h, S) { for (const [x, b] of [[0.02, 0.12], [0.2, 0.03], [0.56, 0.2], [0.84, 0.035]]) poly(g, [[w * x + 60, 20], [w * (x + b) + 60, 20], [w * (x + b) - 60, h + 4], [w * x - 60, h + 4]], '#eef6f5'); poly(g, [[-5, -5], [w + 5, -5], [w + 5, 25], [-5, 25]], '#ff4f9a'); rule(g, -5, 26, w + 5, 26, 2.8, C.ink, S.seed); print(g, S.o.title || 'DO NOT LICK', 12, 20, 17, '#ffe14a', { max: w * 0.6 }); print(g, S.o.small || 'ages 6 to 11', w - 12, 19, 16, C.ink, { align: 'right', font: 'Pencil', max: w * 0.36 }); },
    },
    /* a corner of a comic. Somebody was reading that */
    comic: {
      side: ['cut', 'torn', 'torn', 'cut'], fill: C.pale, back: C.pale, w: [1.2, 6], wild: 6, pad: [14, 14, 14, 14],
      print(g, w, h, S) {
        const s = S.seed, box = (x, y, a, b, c, fn) => { const q = outline([[x, y], [x + a, y], [x + a, y + b], [x, y + b]], ['cut', 'cut', 'cut', 'cut'], s + x | 0).q; poly(g, contour(q, 2, 3.2, s), C.ink); poly(g, q, c); clip(g, q, fn); }, A = w * 0.6, B = h * 0.62;
        const dots = (x, y, a, b, c, p) => { g.fillStyle = c; for (let j = 0; j * p * 0.87 < b; j++) for (let i = 0; i * p < a; i++) { const r = p * 0.42 * (1 - j * p * 0.87 / b); if (r > 0.4) { g.beginPath(); g.arc(x + i * p + (j % 2 ? p / 2 : 0), y + j * p * 0.87, r, 0, TAU); g.fill(); } } };
        box(9, 9, A - 13, B - 13, C.sun, () => { dots(9, 9, A, B, C.hot, 8); const x = A * 0.5, y = B * 0.52, q = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = i % 2 ? 24 : 40 + 9 * noise1(i * 3.1, s); q.push([x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 0.86]); } poly(g, contour(q, 1.6, 4, s), C.ink); poly(g, q, C.core); at(g, x, y, -0.12, 1, (g) => print(g, S.o.title || 'BONK', 0, 10, 28, C.hot, { align: 'center' })); });
        box(A + 3, 9, w - A + 20, B - 13, C.deep, () => { oval(g, A + 44, B * 0.62, 27, 32, C.pale); oval(g, A + 34, B * 0.52, 5, 7, C.ink); oval(g, A + 55, B * 0.52, 5, 7, C.ink); line(g, `${A + 30},${B * 0.8},2 ${A + 44},${B * 0.74},5 ${A + 58},${B * 0.8},2`, C.ink); for (let i = 0; i < 6; i++) line(g, `${A + 18 + i * 10},${B * 0.3},3 ${A + 22 + i * 9},${B * 0.14},.6`, C.ink); });
        box(9, B + 2, w + 10, h - B + 14, C.hot, () => { for (let i = 0; i < 12; i++) { const a = -0.2 - i * 0.24; poly(g, [[w * 0.2, h + 26], [w * 0.2 + Math.cos(a) * w * 1.4, h + 26 + Math.sin(a) * w], [w * 0.2 + Math.cos(a - 0.11) * w * 1.4, h + 26 + Math.sin(a - 0.11) * w]], C.sun); } });
      },
    },
    /* torn off a wall in somebody's world. o.colors: {ink, deep, hot, accent, pale} of that world, o.at: [x, y] where the rays come from, o.quiet: [x, y, w, h] a black field to write on */
    poster: {
      side: ['torn', 'torn', 'torn', 'torn'], fill: C.deep, back: C.pale, w: [1.4, 6.5], wild: 7, pad: [15, 16, 15, 16],
      print(g, w, h, S) {
        const p = S.o.colors || { ink: C.ink, deep: C.deep, hot: C.hot, accent: C.sun, pale: C.pale }, [x, y] = S.o.at || [w * 0.2, h * 0.5], n = 17, r = w * 1.3; poly(g, [[-9, -9], [w + 9, -9], [w + 9, h + 9], [-9, h + 9]], p.deep);
        for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.13, b = 0.1 + 0.035 * noise1(i * 2.3, S.seed), k = 0.36 + 0.1 * noise1(i * 1.7, S.seed + 4); const e = (q, d) => [x + Math.cos(q) * d, y + Math.sin(q) * d]; poly(g, [e(a - b * 0.4, h * k), e(a - b, r), e(a + b, r), e(a + b * 0.3, h * (k + 0.03))], i % 3 ? p.accent : p.hot); }
        if (S.o.quiet) { const [a, b, c, d] = S.o.quiet, q = outline([[a, b + 3], [a + c, b - 2], [a + c + 2, b + d], [a - 2, b + d + 2]], ['soft', 'soft', 'soft', 'soft'], S.seed + 8).q; poly(g, contour(q, 2.4, 3.4, S.seed), p.pale); poly(g, q, p.ink); }
      },
    },
    /* a price tag with a hole for the string, point to the left */
    tag: { side: ['cut', 'cut', 'cut', 'cut'], fill: C.pale, back: C.pale, w: [1.2, 4], wild: 1, pad: [5, 9, 5, 22], corners: (w, h) => [[0, h * 0.5], [h * 0.36, 0], [w, 1], [w - 1, h], [h * 0.38, h - 1]], print(g, w, h) { punch(g, h * 0.44, h * 0.5, 2.7); } },
  };

  /* What a tear looks like from close by. The white inside stands up like a little slope: where it faces the lamp it is white, on the other side it lies in its own shade, and where the printed skin of the paper begins there is a step.
     And it is all fibers: fine white hairs that hang out over the edge, in tufts, longest where it has run into the page */
  function tear1(g, b, S, core) {
    const q = b.out, z = b.inn, away = clamp((b.n[0] * 0.6 + b.n[1] * 0.8) * 0.5 + 0.5), n = Math.min(q.length, z.length); if (n < 4) return; poly(g, b, core);
    if (away > 0.5) { g.globalAlpha = 0.5 * away; poly(g, q.concat(z.map(([x, y], i) => [lerp(x, q[Math.min(i, n - 1)][0], 0.45), lerp(y, q[Math.min(i, n - 1)][1], 0.45)]).reverse()), '#d8c6a0'); g.globalAlpha = 1; }
    g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(112,84,46,.34)'; g.lineWidth = 0.8; g.beginPath(); z.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    const R = rnd(S.seed + (b.n[0] * 7 + b.n[1] * 31 | 0) + 91), hair = (c, w, many, far) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 1; i < n - 1; i++) { const wd = Math.hypot(z[i][0] - q[i][0], z[i][1] - q[i][1]), tuft = clamp(0.5 + 1.3 * noise1(i * 0.11, S.seed + 17)); if (R() > many * tuft) continue; const l = far * R.range(0.35, 1) * (0.6 + wd * 0.1), s = R.range(-1.1, 1.1), x = q[i][0] - b.n[0] * 1.2, y = q[i][1] - b.n[1] * 1.2; g.moveTo(x, y); g.quadraticCurveTo(x + b.n[0] * l * 0.7, y + b.n[1] * l * 0.7, x + b.n[0] * l - b.n[1] * s * l * 0.7, y + b.n[1] * l + b.n[0] * s * l * 0.7); } g.stroke(); };
    hair(core, 0.7, 0.6, 3.3); hair('rgba(122,96,58,.3)', 0.6, 0.3, -4); g.restore();
  }

  // ================================================================ one sheet
  function build(kind, w, h, o = {}) {
    const K = KIND[kind] || KIND.corner, seed = hash(o.seed === undefined ? kind + (w | 0) : o.seed), R = rnd(seed), wild = o.wild === undefined ? K.wild || 0 : o.wild, bases = o.side || (typeof K.side === 'function' ? K.side(o) : K.side), base = o.words ? bases.map((v) => (v === 'torn' ? 'rip' : v)) : bases;
    const P0 = o.corners || (K.corners ? K.corners(w, h) : [[0, 0], [w, 0], [w, h], [0, h]]), m = P0.length, S = { kind, K, w, h, seed, R, o, pad: K.pad, lines: null, flaps: [] };
    const P = P0.map((p, i) => { const k = (base[i] || 'cut') === 'cut' && (base[(i + m - 1) % m] || 'cut') === 'cut' ? Math.min(wild, 1.6) : wild; return [p[0] + R.range(-1, 1) * k, p[1] + R.range(-1, 1) * k]; }), pts = [], sides = [], curl = o.curl === undefined ? K.curl : o.curl, curls = curl ? (Array.isArray(curl[0]) ? curl : [curl]) : [];
    P.forEach((p, i) => {
      const a = P[(i + m - 1) % m], b = P[(i + 1) % m], side = base[i] || 'cut', go = (q, d) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) / L * d, p[1] + (q[1] - p[1]) / L * d]; }, f = curls.find((q) => q[0] === i);
      if (f) { const A = go(a, f[1] * R.range(0.9, 1.4)), B = go(b, f[1] * R.range(0.9, 1.4)); S.flaps.push({ p, A, B }); pts.push(A, B); sides.push('fold', side); }
      else if (K.round) { const A = go(a, K.round), B = go(b, K.round), M = [lerp((A[0] + B[0]) / 2, p[0], 0.42), lerp((A[1] + B[1]) / 2, p[1], 0.42)]; pts.push(A, M, B); sides.push('fold', 'fold', side); }
      else { pts.push(p); sides.push(side); }
    });
    return Object.assign(S, outline(pts, sides, seed));
  }
  /* the corner that stands up: the piece of paper beyond the fold, mirrored over it, and the shadow it throws on the sheet */
  function curlUp(g, S, f, back) {
    const { p, A, B } = f, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, k = -(p[0] - A[0]) * uy + (p[1] - A[1]) * ux, T = [p[0] + 1.86 * uy * k, p[1] - 1.86 * ux * k], nx = uy * Math.sign(k), ny = -ux * Math.sign(k), d = Math.abs(k), mid = (a, b, u, s) => [lerp(a[0], b[0], u) + nx * s, lerp(a[1], b[1], u) + ny * s];
    /* bulging a little: paper has no sharp folds unless somebody ran a nail along them */
    const q = Ink.sample([A, mid(A, T, 0.55, d * 0.2), T, mid(T, B, 0.45, d * 0.2), B].map(([x, y], i) => ({ x, y, w: 0, c: i !== 1 && i !== 3 })), true, 3); if (Ink.area(q) < 0) q.reverse();
    clip(g, S.q, (g) => poly(g, q.map(([x, y]) => [x + nx * d * 0.3 + 2.5, y + ny * d * 0.3 + 3.5]), C.ink));
    poly(g, contour(q, 1.4, 4.2, S.seed + 42), C.ink); poly(g, q, back);
    clip(g, q, (g) => feather(`${A[0]},${A[1]} ${(A[0] + B[0]) / 2},${(A[1] + B[1]) / 2} ${B[0]},${B[1]}`, { n: Math.max(5, Math.round(L / 5)), len: [d * 0.35, d * 0.95], w: 3.4, dir: Math.atan2(ny, nx), seed: S.seed + 43 }).fill(g, C.ink));
  }
  /* paints a sheet with its upper left corner at 0,0. o: seed fill side curl corners wild w, shadow (px), print(g, S) under the torn edges, plus what its kind knows. back: the other side of it */
  function paint(g, kind, w, h, o = {}, back) {
    const S = build(kind, w, h, o), K = S.K, fill = back ? o.back || K.back || K.fill : o.fill || K.fill, W = o.w || K.w, line0 = contour(S.q, W[0], W[1], S.seed);
    if (o.shadow) poly(g, line0.map(([x, y]) => [x + o.shadow, y + o.shadow * 1.5]), C.ink);
    poly(g, line0, o.ink || C.ink); poly(g, S.q, fill);
    clip(g, S.q, (g) => { if ((!back || K.two) && K.print && !o.bare) K.print(g, w, h, S); if (!back && o.print) o.print(g, S); });
    S.bands.forEach((b) => tear1(g, b, S, o.core || C.core)); if (!back) S.flaps.forEach((f) => curlUp(g, S, f, o.back || K.back || fill)); if (!back && K.over) K.over(g, w, h, S);
    return S;
  }
  /* the same, as the background of an element: it keeps the element's exact size, always. Takes everything paint() takes. The element needs padding: Paper.pad(kind) */
  function skin(el, kind, o = {}) {
    if (!BT.Skin) return el; const seed = o.seed === undefined ? (el.textContent || kind) : o.seed;
    return BT.Skin.attach(el, (g, w, h) => { const D = Math.hypot(g.getTransform().a, g.getTransform().b), x = canvas((w + 28) * D, (h + 28) * D), q = x.getContext('2d'); q.scale(D, D); q.translate(14, 14); paint(q, kind, w, h, Object.assign({ shadow: 3, words: true }, o, { seed })); g.drawImage(x, -14, -14, w + 28, h + 28); drop(x); }, { bleed: 14, seed });
  }
  const pad = (kind, extra = 0) => (KIND[kind] || KIND.corner).pad.map((v) => v + extra + 'px').join(' ');

  // ================================================================ a sheet as a thing: painted once, then only moved about
  const M0 = 14, LEAN = 0.55;                                 // margin round a sprite (o.margin for more: things may stick out over the edge); how much of a height you see from where you sit
  /* o: everything paint() takes, and
       paint(g, S)   what is on it, over everything. S.w S.h S.pad S.lines S.q        backside(g, S)   what is on the other side, already the right way round
       bare: true   nothing is printed on it        core   the color inside of it, where it is torn        finish: 0.5   how rough the wet edge of its ink is, 0 without a word        deep: true   it throws a soft shadow as well as the black one: for what really lies on a table        tilt   its own small angle, used by the table */
  function make(kind, w, h, o = {}) {
    const D = o.D || dpr(), M = o.margin || M0, W = Math.ceil((w + 2 * M) * D), H = Math.ceil((h + 2 * M) * D), s = { kind, w, h, o, D, m: M, S: null, front: null, rear: null, path: null, ink: null };
    const amp = (o.finish || 0) * D, home = (g) => { g.setTransform(D, 0, 0, D, M * D, M * D); return g; };
    const bare = (back) => { const cv = canvas(W, H), S = paint(home(cv.getContext('2d')), kind, w, h, Object.assign({}, o, { shadow: 0 }), back); if (!back) s.S = S; return { cv, S }; }, write = (cv, S, back) => { const g = home(cv.getContext('2d')); if (!back && o.paint) o.paint(g, S); if (back && o.backside) { g.translate(w, 0); g.scale(-1, 1); o.backside(g, S); } };
    /* The wet edge takes longer than everything else together. If there is somebody who does such things a little at a time (Ink.haste), the sheet is there at once, cut clean, and its edges
       get rough over the next frames: on a copy, and when that is done it is written on once more, with everything that has been put on it since */
    const side = (back) => {
      const { cv, S } = bare(back); if (!amp || !Ink.haste || o.now) { if (amp) inkEdge(cv, amp); write(cv, S, back); return cv; }
      const rough = canvas(W, H), late = [], R = S.R; rough.getContext('2d').drawImage(cv, 0, 0); S.R = rnd(S.seed); write(cv, S, back); if (!back) s.late = late;
      Ink.haste.push(() => (cv.width ? Ink.edgeJobs(rough, amp) : null), () => { if (!back) s.late = null; if (cv.width) { S.R = R; const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(rough, 0, 0); g.globalCompositeOperation = 'source-over'; write(cv, S, back); late.forEach((fn) => fn(home(g), S)); stir(); } drop(rough); });
      return cv;
    };
    const done = () => { const K = s.S.K, C1 = contour(s.S.q, (o.w || K.w)[0], (o.w || K.w)[1], s.S.seed); s.ink = C1.map(([x, y]) => [x - w / 2, y - h / 2]); s.path = new Path2D(); trace(s.path, s.ink); s.q = s.S.q.map(([x, y]) => [x - w / 2, y - h / 2]); return s; };
    s.other = () => s.rear || (s.rear = side(true));
    /* paint something more on it, for good: a stamp, a strike through a word. fn(g, S) in the sheet's own coordinates */
    s.mark = (fn) => { fn(home(s.front.getContext('2d')), s.S); if (s.late) s.late.push(fn); };
    s.draw = (g, x, y, q) => drawSheet(g, s, x, y, q); s.free = () => { drop(s.front, s.rear, s.air, s.rim); s.front = s.rear = s.air = s.rim = null; };
    /* or not at once at all: jobs, for a list of somebody who has time. give(sheet) when it is finished, and then it is */
    if (o.give) return [() => { const { cv, S } = bare(false); return [...(amp ? Ink.edgeJobs(cv, amp) : []), () => { write(cv, S, false); s.front = cv; o.give(done()); }]; }];
    s.front = side(false); return done();
  }
  /* A strip ripped off a pad of coloured paper, for whatever a finger presses: cut along the top and the bottom, torn at both ends, and wider at one of them. core: the inside of the paper, where it is torn. tip: a darker shade of the same colour that runs down from its glued edge. Whoever asks for one keeps it or throws it away */
  const pale = (c, k = 0.66) => '#' + [1, 3, 5].map((i, j) => Math.round(lerp(parseInt(c.substr(i, 2), 16), [255, 250, 232][j], k)).toString(16).padStart(2, '0')).join('');
  function strip(color, w, h, o = {}) {
    w = Math.round(w); h = Math.round(h); const q = rnd(o.seed || 1), j = Math.min(5, h * 0.08), flip = o.seed % 2 && !o.corners, lean = o.corners || (flip ? [[0, q.range(0, 1.5)], [w - j, -1], [w, h], [j * 0.6, h - q.range(0, 2)]] : [[j, q.range(0, 1.5)], [w - 1, -1], [w - j, h], [0, h - q.range(0, 2)]]);
    return make('poster', w, h, { seed: o.seed || 1, corners: lean, side: o.side || ['soft', 'nick', 'soft', 'nick'], wild: 1, fill: color, core: o.core || pale(color), w: [0.1, 0.1], ink: C.ink, now: true, bare: true, D: o.D, paint: o.tip ? (g) => { g.save(); g.globalAlpha = 0.5; Ink.feather(`3,1 ${w * 0.3},0 ${w * 0.7},1 ${w - 3},0`, { n: Math.round(w / 13), len: [4, 12], w: 3, dir: Math.PI / 2, seed: w }).fill(g, o.tip); g.restore(); } : null });
  }
  /* the same sheet in small steps */
  const order = (kind, w, h, o, give) => make(kind, w, h, Object.assign({}, o, { give }));
  /* how far away the shadow is. Lifted things throw it further, and it is always where the light wants it, whichever way the sheet is turned */
  const shade = (lift) => [2.4 + lift * 8, 3.8 + lift * 12];
  /* rot radians · k size · lift 0..1 off the desk · bend px its ends stand up (negative: its middle) · wave(u) any other height, u -0.5..0.5 along it · along: 'y' bends it the other way
     sx sy squash · turn 0..1 rolls it over to its other side · fold {a, d} folded over the line at distance d from the middle, direction a · shadow false */
  function drawSheet(g, s, x, y, q = {}) {
    if (!s.front) return; const { rot = 0, k = 1, lift = 0, bend = 0, sx = 1, sy = 1, turn = 0 } = q, f = q.fold || (turn > 0 && turn < 1 ? { a: 0.16 * Math.sin(turn * Math.PI), d: lerp(s.w / 2 + 14, -s.w / 2 - 14, turn), slide: true } : null), z = q.wave || (bend ? (u) => bend * 4 * u * u : null), [dx, dy] = shade(lift), K = k * (1 + lift * 0.035);
    if (turn >= 1 && !q.fold) { put(g, s, s.other(), x, y, rot, -K * sx, K * sy, dx, dy, q.shadow); return; }
    if (f) { const o = f.slide ? (s.w + 28) * turn * K : 0; foldOver(g, s, x + o * Math.cos(rot), y + o * Math.sin(rot), rot, K, f, lift, q); return; }      // it rolls over its left edge, and is pulled back as far
    if (!z) { put(g, s, s.front, x, y, rot, K * sx, K * sy, dx, dy, q.shadow); return; }
    bent(g, s, s.front, x, y, rot, K * sx, K * sy, z, q.along === 'y', lift, q.shadow);
  }
  /* The air under it: a soft dark spot in the shape of the sheet, painted once and as coarse as it is soft. It lies under the hard shadow and goes further away with the sheet, and that is what says how high it is */
  const AIR = 44, AIRY = 0.5;
  function gloom(s) { if (s.air) return s.air; const w = Math.ceil((s.w + 2 * AIR) * AIRY), h = Math.ceil((s.h + 2 * AIR) * AIRY), cv = s.air = canvas(w, h), g = cv.getContext('2d'); g.shadowColor = 'rgba(2,12,16,.72)'; g.shadowBlur = 20 * AIRY; g.shadowOffsetX = w * 2; g.setTransform(AIRY, 0, 0, AIRY, w / 2 - w * 2, h / 2); g.fill(s.path); return cv; }
  /* The one that has been chosen: paint all the way round it, a hand's breadth of poster yellow that follows every tooth of the torn edge, with black round that. It is the outline of the sheet itself pushed outwards, painted once and kept beside the sheet, and it is drawn under it.
     far: how far the yellow reaches on the lit side and on the other one. It costs one drawImage */
  const RIM = 22;
  function rimOf(s, far = [5.6, 8]) {
    if (s.rim) return s.rim; const D = s.D, w = s.w + 2 * RIM, h = s.h + 2 * RIM, cv = s.rim = canvas(w * D, h * D), g = cv.getContext('2d'), sd = s.S.seed, rough = (q, a, k) => q.map(([x, y], i) => [x + a * noise1(i * 0.23, sd + k) + a * 0.6 * noise1(i * 0.9, sd + k + 1), y + a * noise1(i * 0.23, sd + k + 2) + a * 0.6 * noise1(i * 0.9, sd + k + 3)]), A = rough(contour(s.ink, far[0], far[1], 77), 0.7, 3);
    g.setTransform(D, 0, 0, D, w / 2 * D, h / 2 * D); poly(g, contour(A, 2, 4.6, 78), C.ink); g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); trace(g, A); g.stroke(); poly(g, A, C.sun);
    clip(g, A, (g) => { g.lineJoin = 'round'; g.translate(-1.6, -2.2); g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); trace(g, A); g.stroke(); g.translate(2.6, 3.4); g.strokeStyle = '#fff0a8'; g.lineWidth = 1.3; g.beginPath(); trace(g, A); g.stroke(); });      // the paint is thick: its upper edge shines, its lower one is in the shade
    return cv;
  }
  /* k, lift, rot as the sheet has them, out 0..1: how far it has come out from under it */
  function drawRim(g, s, x, y, { rot = 0, k = 1, lift = 0, out = 1 } = {}) { if (out <= 0) return; const cv = rimOf(s), K = k * (1 + lift * 0.035), w = cv.width / s.D, h = cv.height / s.D; g.save(); g.translate(x, y); g.rotate(rot); g.scale(K * lerp(1 - 16 / s.w, 1, out), K * lerp(1 - 16 / s.h, 1, out)); g.drawImage(cv, -w / 2, -h / 2, w, h); g.restore(); }
  function under(g, s, x, y, rot, kx, ky, dx, dy, more = 0) {
    const a1 = 1 + more * 2 / s.w, b1 = 1 + more * 2 / s.h;
    if (s.o.deep) { const f = (dx - 2.4) / 8, a = gloom(s), w = a.width / AIRY, h = a.height / AIRY; g.save(); g.translate(x + 7 + 15 * f, y + 11 + 24 * f); g.rotate(rot); g.scale(kx * a1 * (1 + 0.03 * f), ky * b1 * (1 + 0.03 * f)); g.drawImage(a, -w / 2, -h / 2, w, h); g.restore(); }
    g.save(); g.translate(x + dx, y + dy); g.rotate(rot); g.scale(kx * a1, ky * b1); g.fillStyle = C.ink; g.fill(s.path); g.restore();
  }
  /* only its shadow, for somebody who puts something between the two. more: px it is larger on every side */
  function cast(g, s, x, y, { rot = 0, k = 1, lift = 0, more = 0 } = {}) { if (!s.front) return; const [dx, dy] = shade(lift), K = k * (1 + lift * 0.035); under(g, s, x, y, rot, K, K, dx, dy, more); }
  /* A sheet that lies still is one picture: its soft shadow, its hard one, the paper and whatever is on it, painted together once. That is a third of the work of laying them over each other in every frame, and there can be three of them and a strip. lift: how high it lies for good.
     over(g): what is on it, from its middle. tint: everything but the shadow multiplied by this colour, for a sheet in the dark. rim: with the yellow paint round it */
  function lay(s, { lift = 0, over = null, tint = null, rim = false } = {}) {
    /* room for the soft shadow to end by itself: the higher it lies, the further down it falls */ const D = s.D, M0 = Math.round(48 + 44 * lift), w = s.w + 2 * M0, h = s.h + 2 * M0, cv = canvas(w * D, h * D), g = cv.getContext('2d'), home = (q) => { q.setTransform(D, 0, 0, D, w / 2 * D, h / 2 * D); return q; }, it = (q) => { q.drawImage(s.front, -s.w / 2 - s.m, -s.h / 2 - s.m, s.front.width / D, s.front.height / D); if (over) { q.save(); over(q); q.restore(); } }; under(home(g), s, 0, 0, 0, 1, 1, ...shade(lift), rim ? 9 : 0); if (rim) drawRim(g, s, 0, 0, {}); if (!tint) { it(g); return cv; }
    const a = canvas(cv.width, cv.height), b = canvas(cv.width, cv.height), A = a.getContext('2d'), M = b.getContext('2d'); it(home(A)); M.drawImage(a, 0, 0); A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'multiply'; A.fillStyle = tint; A.fillRect(0, 0, a.width, a.height); A.globalCompositeOperation = 'destination-in'; A.drawImage(b, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(a, 0, 0); drop(a, b); return cv;
  }
  function drawLaid(g, cv, s, x, y, { rot = 0, k = 1, lift = 0 } = {}) { const K = k * (1 + lift * 0.035), w = cv.width / s.D, h = cv.height / s.D; g.save(); g.translate(x, y); g.rotate(rot); g.scale(K, K); g.drawImage(cv, -w / 2, -h / 2, w, h); g.restore(); }
  function put(g, s, cv, x, y, rot, kx, ky, dx, dy, shadow) {
    if (shadow !== false) under(g, s, x, y, rot, kx, ky, dx, dy);
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(kx, ky); g.drawImage(cv, -s.w / 2 - s.m, -s.h / 2 - s.m, cv.width / s.D, cv.height / s.D); g.restore();
  }
  /* cut into strips, every strip a little higher or lower than the one before and leaning to match, so that nobody sees the joints */
  function bent(g, s, cv, x, y, rot, kx, ky, z, tall, lift, shadow) {
    const M = s.m, L = (tall ? s.h : s.w) + 2 * M, N = Math.max(8, Math.min(26, Math.round(L / 13))), c = Math.cos(rot), n = Math.sin(rot), Z = [], X = [0], D = s.D, sh = shade(lift);
    for (let i = 0; i <= N; i++) Z.push(z(clamp((i / N * L - M) / (L - 2 * M)) - 0.5)); for (let i = 1; i <= N; i++) { const d = L / N, r = (Z[i] - Z[i - 1]) / d; X.push(X[i - 1] + d * Math.sqrt(Math.max(0.04, 1 - Math.min(0.96, r * r * 0.7)))); }
    const mid = X[N] / 2; if (shadow !== false) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(kx, ky); g.fillStyle = C.ink; g.beginPath(); s.ink.forEach(([a, b], i) => { const t = clamp(((tall ? b : a) + L / 2) / L) * N, j = Math.min(N - 1, t | 0), u = t - j, h = lerp(Z[j], Z[j + 1], u), w = lerp(X[j], X[j + 1], u) - mid, ox = sh[0] + h * 0.42, oy = sh[1] + h * 0.68, X1 = (tall ? a : w) + ox * c + oy * n, Y1 = (tall ? w : b) - ox * n + oy * c; i ? g.lineTo(X1, Y1) : g.moveTo(X1, Y1); }); g.fill(); g.restore(); }
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(kx, ky); const lx = -n * LEAN, ly = -c * LEAN;         // height is seen as a shift up the screen, whatever way the sheet lies
    for (let i = 0; i < N; i++) {
      const a = i / N * L, d = L / N, w = (X[i + 1] - X[i]) / d, r = (Z[i + 1] - Z[i]) / d, e = i < N - 1 ? 0.7 : 0; g.save();
      if (tall) { g.transform(1, 0, lx * r, w + ly * r, lx * Z[i], X[i] - mid + ly * Z[i]); g.drawImage(cv, 0, a * D, cv.width, Math.min(cv.height - a * D, (d + e) * D), -s.w / 2 - M, 0, cv.width / D, Math.min(cv.height / D - a, d + e)); }
      else { g.transform(w + lx * r, ly * r, 0, 1, X[i] - mid + lx * Z[i], ly * Z[i]); g.drawImage(cv, a * D, 0, Math.min(cv.width - a * D, (d + e) * D), cv.height, 0, -s.h / 2 - M, Math.min(cv.width / D - a, d + e), cv.height / D); }
      g.restore();
    }
    g.restore();
  }
  const half = (g, a, d, side) => { const ux = Math.cos(a), uy = Math.sin(a), q = 4000, X = ux * d, Y = uy * d, k = side * q; g.beginPath(); g.moveTo(X - uy * q, Y + ux * q); g.lineTo(X + uy * q, Y - ux * q); g.lineTo(X + uy * q + ux * k, Y - ux * q + uy * k); g.lineTo(X - uy * q + ux * k, Y + ux * q + uy * k); g.closePath(); g.clip(); };
  /* what lies beyond the line comes over and shows its back. Three pictures and two shadows */
  function foldOver(g, s, x, y, rot, k, f, lift, q) {
    const M = s.m, { a, d } = f, ux = Math.cos(a), uy = Math.sin(a), w = s.front.width / s.D, h = s.front.height / s.D, [dx, dy] = shade(lift), c = Math.cos(rot), n = Math.sin(rot), sX = (dx * c + dy * n) / k, sY = (-dx * n + dy * c) / k, mirror = (g) => { g.translate(ux * d * 2, uy * d * 2); g.transform(1 - 2 * ux * ux, -2 * ux * uy, -2 * ux * uy, 1 - 2 * uy * uy, 0, 0); };
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k);
    if (q.shadow !== false) { g.fillStyle = C.ink; g.save(); g.translate(sX, sY); half(g, a, d, -1); g.fill(s.path); g.restore(); }
    g.save(); half(g, a, d, -1); g.drawImage(s.front, -s.w / 2 - M, -s.h / 2 - M, w, h); g.restore();
    const over = (ox, oy, fn) => { g.save(); g.translate(ox, oy); mirror(g); half(g, a, d - 0.6, 1); fn(g); g.restore(); };
    if (q.shadow !== false) over(sX * 2.2 + 3, sY * 2.2 + 5, (g) => { g.fillStyle = C.ink; g.fill(s.path); }); over(0, 0, (g) => g.drawImage(s.other(), -s.w / 2 - M, -s.h / 2 - M, w, h));
    // the bend itself: ink where the paper turns away from the light
    g.save(); g.beginPath(); trace(g, s.ink); g.clip(); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(ux * d - uy * 900, uy * d + ux * 900); g.lineTo(ux * d + uy * 900, uy * d - ux * 900); g.stroke(); g.restore(); g.restore();
  }

  // ================================================================ what paper does
  const quad = (t) => 1 - (1 - t) * (1 - t), hump = (t) => Math.sin(clamp(t) * Math.PI), ring = (t, f, d) => Math.exp(-t * d) * Math.cos(t * f);
  /* poses: where a thing is and how it lies while something happens to it, p 0..1. Each gives {x, y, rot, k, lift, bend | wave}: offsets from where it will lie.
     They are for anything: a scrap, a knickknack, a sticker. TIME says how long each one likes to take, in ms */
  const TIME = { land: 380, slide: 300, lift: 240, drop: 240, turn: 420, crumple: 300, flick: 290, tear: 520, stamp: 520, tape: 340, shuffle: 260 };
  const pose = {
    /* flung on the desk: it comes in high, its left end touches first, the rest slaps down after it, and it slides on a little. o.from [dx, dy], o.spin */
    land(p, o = {}) {
      const [fx, fy] = o.from || [260, -340], spin = o.spin === undefined ? 0.9 : o.spin, hit = 0.52;
      if (p < hit) { const t = p / hit, e = quad(t) * 0.94; return { x: fx * (1 - e), y: fy * (1 - e) - 26 * hump(t), rot: spin * (1 - e), k: 1 + 0.32 * (1 - t), lift: 1 - t * 0.86, wave: (u) => 30 * Math.sin(u * 5 + t * 9) * (1 - t * 0.6) }; }
      const t = (p - hit) / (1 - hit), s = clamp(t / 0.34), e = outCubic(t); return { x: fx * 0.06 * (1 - e), y: fy * 0.06 * (1 - e), rot: spin * 0.06 * (1 - e), k: 1 - 0.022 * ring(t, 14, 6), lift: 0.14 * (1 - s), wave: s < 1 ? (u) => { const v = Math.max(0, u + 0.5 - s * 1.02); return 96 * v * v; } : t < 0.99 ? (u) => 7 * ring(t - 0.34, 26, 8) * (u + 0.5) * (u + 0.5) : null };
    },
    /* pushed across the wood */
    slide(p, o = {}) { const [fx, fy] = o.from || [120, 0], e = Ink.outBack(p) * 0.35 + outCubic(p) * 0.65; return { x: fx * (1 - e), y: fy * (1 - e), rot: (o.spin || 0) * (1 - e) - 0.03 * hump(p) * Math.sign(fx || 1), k: 1, lift: 0, bend: 6 * hump(p) }; },
    /* taken up by its middle. Ends hang down, then it steadies */
    lift(p, o = {}) { const e = clamp(outBack(clamp(p * 1.25))) + 0.0, q = p < 0.16 ? p / 0.16 : 1; return { x: 0, y: -(o.rise === undefined ? 10 : o.rise) * e, rot: (o.rot || 0) * (1 - e), k: 1 + 0.05 * e - 0.02 * hump(q), lift: Math.max(0, e), bend: -20 * hump(p) - 5 * e }; },
    drop(p, o = {}) { const t = clamp(p / 0.42), e = t * t, a = clamp((p - 0.42) / 0.58); return { x: 0, y: -(o.rise === undefined ? 10 : o.rise) * (1 - e), rot: (o.rot || 0) * e, k: 1 + 0.05 * (1 - e) - (p > 0.42 ? 0.02 * ring(a, 16, 6) : 0), lift: 1 - e, bend: p < 0.42 ? -5 * (1 - e) : 9 * ring(a, 20, 7) * (1 - a) }; },
  };
  /* short strokes at the corners of something that has just hit the desk. t 0..1 */
  function slap(g, x, y, w, h, rot, t, c = C.pale) {
    if (t <= 0 || t >= 1) return; g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = c; g.beginPath(); const e = outCubic(t), l = 15 * (1 - t) + 2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const a of [0.42, 0.8, 1.16]) { const X = sx * (w / 2 + 5 + Math.cos(a) * (4 + 15 * e)), Y = sy * (h / 2 + 5 + Math.sin(a) * (4 + 15 * e)), ux = sx * Math.cos(a), uy = sy * Math.sin(a), k = 1.9 * (1 - t); g.moveTo(X - uy * k, Y + ux * k); g.lineTo(X + ux * l, Y + uy * l); g.lineTo(X + uy * k, Y - ux * k); g.closePath(); }
    g.fill(); g.restore();
  }

  /* the net of folds a sheet is crumpled along: every point knows where it is on the flat sheet and where it ends up in the ball */
  function net(s) {
    if (s.net) return s.net; const R = rnd(s.S.seed + 77), nx = clamp(Math.round(s.w / 48), 4, 7) | 0, ny = clamp(Math.round(s.h / 48), 3, 6) | 0, B = clamp(Math.sqrt(s.w * s.h) * 0.175, 15, 42), V = [], T = [], far = Math.hypot(s.w, s.h) / 2;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const edge = i === 0 || j === 0 || i === nx || j === ny, X = (i / nx - 0.5) * (s.w + 2 * s.m - 16) + (edge ? 0 : R.range(-0.3, 0.3) * s.w / nx), Y = (j / ny - 0.5) * (s.h + 2 * s.m - 16) + (edge ? 0 : R.range(-0.3, 0.3) * s.h / ny), a = Math.atan2(Y / s.h, X / s.w) + R.range(-0.55, 0.55), r = B * (edge ? R.range(0.78, 1.06) : R.range(0.1, 0.72));
      V.push({ X, Y, bx: Math.cos(a) * r, by: Math.sin(a) * r * 0.94, bz: (edge ? R.range(-0.8, 0.1) : R.range(0.1, 1)) * B * 0.9, late: 0.34 * (1 - Math.hypot(X, Y) / far), w: R.range(-1, 1), x: 0, y: 0, z: 0, e: 0 });
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (R() < 0.5) T.push([a, b, d], [a, d, c]); else T.push([a, b, c], [b, d, c]); }
    return (s.net = { V, T, B, soft: T.map(() => R()) });
  }
  const lit = [-0.46, -0.62, 0.64];
  /* p 0: flat, 1: a ball. Text and lines are dragged along until nobody can read them */
  function crumple(g, s, x, y, p, o = {}) {
    if (!s.front) return; if (p <= 0) { s.draw(g, x, y, o); return; } const N = net(s), { V, T } = N, rot = (o.rot || 0) + (o.spin || 0), k = o.k || 1, lift = o.lift === undefined ? 0.5 * hump(p) : o.lift, [dx, dy] = shade(lift), cx = -s.w / 2 - s.m, cy = -s.h / 2 - s.m, body = smooth(0.16, 0.42, p);
    for (const v of V) { const t = clamp((p - v.late * 0.8) / 0.72), e = v.e = t * t * (3 - 2 * t), h = hump(e); v.x = lerp(v.X, v.bx, e) + v.w * 15 * h; v.y = lerp(v.Y, v.by, e) - v.w * 11 * h; v.z = v.bz * e + v.w * 42 * h; }
    const order = T.map((t, i) => [i, V[t[0]].z + V[t[1]].z + V[t[2]].z]).sort((a, b) => a[1] - b[1]), cr = Math.cos(-rot), sr = Math.sin(-rot), lx = lit[0] * cr - lit[1] * sr, ly = lit[0] * sr + lit[1] * cr, fill = s.o.fill || s.S.K.fill, back = s.o.back || s.S.K.back || fill;
    const all = () => { g.beginPath(); for (const [a, b, c] of T) { g.moveTo(V[a].x, V[a].y); g.lineTo(V[b].x, V[b].y); g.lineTo(V[c].x, V[c].y); g.closePath(); } }, pen = 6.4 * clamp((body - 0.3) / 0.7);
    g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = C.ink;
    /* as long as it is nearly flat it still has its torn edge, and everything is drawn with the picture alone. Then the net takes over, with an ink line round it */
    if (o.shadow !== false) { g.save(); g.translate(x + dx, y + dy + 3 * p); g.rotate(rot); g.scale(k, k); if (body < 0.5) { g.save(); g.scale(1 - 0.5 * p, 1 - 0.4 * p); g.fill(s.path); g.restore(); } else { all(); g.lineWidth = pen; g.fill(); g.stroke(); } g.restore(); }
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); if (pen > 0) { all(); g.lineWidth = pen; g.stroke(); }
    for (const [i] of order) {
      const [a, b, c] = T[i], A = V[a], Bq = V[b], Cq = V[c], e = (A.e + Bq.e + Cq.e) / 3, ux = Bq.x - A.x, uy = Bq.y - A.y, uz = Bq.z - A.z, vx = Cq.x - A.x, vy = Cq.y - A.y, vz = Cq.z - A.z, X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Zn = ux * vy - uy * vx, l = Math.hypot(X, Y, Zn) || 1, flip = Zn < 0, lam = (X * lx + Y * ly + Zn * lit[2]) / l * (flip ? -1 : 1);
      g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(Bq.x, Bq.y); g.lineTo(Cq.x, Cq.y); g.closePath(); g.lineWidth = 0.8;
      if (e > 0.1 && lam < lerp(-0.25, 0.2, Math.min(1, e * 1.5)) + N.soft[i] * 0.1) { g.fillStyle = g.strokeStyle = C.ink; g.fill(); g.stroke(); continue; }
      if (body > 0.3 || flip) { g.fillStyle = g.strokeStyle = flip ? back : fill; g.fill(); g.stroke(); }
      if (!flip && e < 0.93) {      // the picture on it goes with it
        const p1 = Bq.X - A.X, p2 = Bq.Y - A.Y, q1 = Cq.X - A.X, q2 = Cq.Y - A.Y, det = p1 * q2 - q1 * p2; if (Math.abs(det) < 1) continue; const m11 = (ux * q2 - vx * p2) / det, m21 = (vx * p1 - ux * q1) / det, m12 = (uy * q2 - vy * p2) / det, m22 = (vy * p1 - uy * q1) / det;
        g.save(); if (body <= 0.3) { const ox = (A.x + Bq.x + Cq.x) / 3, oy = (A.y + Bq.y + Cq.y) / 3, w = (q) => { const d = Math.hypot(q.x - ox, q.y - oy) || 1; return [q.x + (q.x - ox) / d * 0.9, q.y + (q.y - oy) / d * 0.9]; }; g.beginPath(); g.moveTo(...w(A)); g.lineTo(...w(Bq)); g.lineTo(...w(Cq)); g.closePath(); } g.clip(); g.transform(m11, m12, m21, m22, A.x - m11 * A.X - m21 * A.Y, A.y - m12 * A.X - m22 * A.Y); g.drawImage(s.front, cx, cy, s.front.width / s.D, s.front.height / s.D); g.restore();
      }
    }
    // the folds that stay dark
    g.fillStyle = C.ink; g.beginPath(); for (let i = 0; i < T.length; i++) { if (N.soft[i] < 0.34) continue; const [a, b] = T[i], A = V[a], Bq = V[b], w = Math.min(A.e, Bq.e) * (0.5 + N.soft[i]) * 1.35; if (w < 0.25) continue; const L = Math.hypot(Bq.x - A.x, Bq.y - A.y) || 1, nx = -(Bq.y - A.y) / L * w, ny = (Bq.x - A.x) / L * w, mx = (A.x + Bq.x) / 2, my = (A.y + Bq.y) / 2; g.moveTo(A.x, A.y); g.lineTo(mx + nx, my + ny); g.lineTo(Bq.x, Bq.y); g.lineTo(mx - nx, my - ny); g.closePath(); } g.fill();
    g.restore();
  }
  /* the ball is flicked off the desk: it is drawn back, then it is gone. o.to [dx, dy] how far */
  function flick(g, s, x, y, p, o = {}) {
    const [tx, ty] = o.to || [420, -260], back = 0.24; if (p < back) { const e = hump(p / back / 2); crumple(g, s, x - tx * 0.03 * e, y - ty * 0.03 * e, 1, { rot: o.rot, spin: -0.3 * e, k: 1 - 0.09 * e, lift: 0 }); return; }
    const t = (p - back) / (1 - back), e = t * (0.55 + 0.45 * t), X = x + tx * e, Y = y + ty * e - 70 * hump(t); if (t < 0.7) { const l = 66 * hump(t / 0.7), a = Math.atan2(ty, tx); g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = C.pale; for (const [v, m] of [[-13, 0.7], [2, 1], [16, 0.55]]) { g.beginPath(); g.moveTo(-26, v - 1.7); g.lineTo(-26 - l * m, v); g.lineTo(-26, v + 1.7); g.fill(); } g.restore(); }
    crumple(g, s, X, Y, 1, { rot: o.rot, spin: 9 * t * Math.sign(tx || 1), k: 1 + 0.25 * t, lift: 0.3 + 0.7 * hump(t) });
  }
  /* torn in half, from the top. The halves lean apart, then they drop. o.at 0..1 where, o.fall px */
  function tear(g, s, x, y, p, o = {}) {
    const M = s.m; if (!s.halves) {
      const u = lerp(-s.w / 2, s.w / 2, o.at === undefined ? 0.52 : o.at), sd = s.S.seed + 500, e = outline([[u + 7, -s.h / 2 - M], [u - 6, s.h / 2 + M]], ['torn', 'torn'], sd).side[0]; s.rip = e;
      s.halves = [-1, 1].map((d) => { const cv = canvas(s.front.width, s.front.height), q = cv.getContext('2d'); q.setTransform(s.D, 0, 0, s.D, (s.w / 2 + M) * s.D, (s.h / 2 + M) * s.D); q.beginPath(); e.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); q.lineTo(d * 2000, s.h); q.lineTo(d * 2000, -s.h); q.closePath(); q.save(); q.clip(); q.drawImage(s.front, -s.w / 2 - M, -s.h / 2 - M, cv.width / s.D, cv.height / s.D); q.beginPath(); trace(q, s.q); q.clip(); const rim = e.map(([a, b], i) => [a + d * (2.4 + 7 * Math.abs(noise1(i * 0.09, sd)) + 1.6 * noise1(i * 0.7, sd + 1)), b]); poly(q, e.concat(rim.reverse()), C.core); q.restore(); return cv; });
    }
    const rip = clamp(p / 0.45), open = quad(rip) * 0.13, away = clamp((p - 0.4) / 0.6), f = away * away, [dx, dy] = shade(o.lift || 0.2);
    for (const i of [0, 1]) { const d = i ? 1 : -1, px = s.rip[s.rip.length - 1][0]; g.save(); g.translate(x + d * (away * 26 + f * 40), y + f * (o.fall || 420)); g.rotate((o.rot || 0) + d * f * 0.5); g.translate(px, s.h / 2); g.rotate(d * open); g.translate(-px, -s.h / 2); g.save(); g.translate(dx, dy); g.beginPath(); s.rip.forEach(([a, b], j) => (j ? g.lineTo(a, b) : g.moveTo(a, b))); g.lineTo(d * 2000, s.h); g.lineTo(d * 2000, -s.h); g.closePath(); g.clip(); g.fillStyle = C.ink; g.fill(s.path); g.restore(); if (s.halves[i].width) g.drawImage(s.halves[i], -s.w / 2 - M, -s.h / 2 - M, s.halves[i].width / s.D, s.halves[i].height / s.D); g.restore(); }
  }
  const act = {
    land(g, s, x, y, p, o = {}) { const q = pose.land(p, o); s.draw(g, x + q.x, y + q.y, Object.assign({}, o, q, { rot: (o.rot || 0) + q.rot, k: (o.k || 1) * q.k })); slap(g, x, y, s.w, s.h, o.rot || 0, (p - 0.56) / 0.34); },
    lift(g, s, x, y, p, o = {}) { const q = pose.lift(p, o); s.draw(g, x + q.x, y + q.y, Object.assign({}, o, q, { k: (o.k || 1) * q.k })); },
    turn(g, s, x, y, p, o = {}) { s.draw(g, x, y - 14 * hump(p), Object.assign({}, o, { turn: smooth(0, 1, p), lift: 0.4 * hump(p) })); },
    crumple, flick, tear,
  };

  // ================================================================ bits that lie on paper
  const shelf = Ink.shelf(1.1e6);
  /* the tables that are open right now, and what they are painted on. stir(): something on them has just become a little better, look again */
  const tables = new Set(), stir = () => tables.forEach((T) => T.wake()), live = (g) => { for (const T of tables) if (T.g === g) return true; return false; };
  /* a small thing painted once and kept: draw(g) in its own units, box [w, h] round the middle */
  function bit(key, box, draw, rough = 0.5) {
    return (g, x, y, rot = 0, k = 1) => {
      const m = g.getTransform(), z = Math.max(1, Math.min(4, Math.ceil(Math.hypot(m.a, m.b) * k * 2 - 0.05) / 2)), id = key + '|' + z; let e = shelf.get(id);
      if (!e) { const cv = canvas(box[0] * z, box[1] * z), q = cv.getContext('2d'); q.setTransform(z, 0, 0, z, box[0] * z / 2, box[1] * z / 2); draw(q); e = { cv, late: null }; if (rough) { const wet = () => { if (!e.late) return; e.late = null; if (cv.width > 1) inkEdge(cv, rough * z); stir(); }; e.late = wet; if (Ink.haste && live(g)) Ink.haste.push(wet); else wet(); } shelf.put(id, e); }      // on a table it is there at once, and its edges come a moment later. In a picture that stays there is no later
      if (e.late && !live(g)) e.late();
      g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (k !== 1) g.scale(k, k); g.drawImage(e.cv, -box[0] / 2, -box[1] / 2, box[0], box[1]); g.restore();
    };
  }
  const TAPE = '#ffe39a';
  /* a strip of tape, x, y its middle. o: w how wide (22), color, seed, wet 0..1 how much of it is not stuck down yet: those ends stand up */
  function tape(g, x, y, len, rot = 0, o = {}) {
    const w = o.w || 22, c = o.color || TAPE, L = Math.max(6, Math.round(len / 3) * 3), sd = hash(o.seed === undefined ? 3 : o.seed);
    bit(['tape', L, w, c, sd].join(), [L + 16, w + 14], (g) => {
      const q = outline([[-L / 2, -w / 2], [L / 2, -w / 2], [L / 2, w / 2], [-L / 2, w / 2]], ['cut', 'zig', 'cut', 'zig'], sd).q; poly(g, contour(q, 1.3, 3.6, sd), C.ink); poly(g, q, c);
      clip(g, q, (g) => { rule(g, -L / 2 - 3, -w * 0.29, L / 2 + 3, -w * 0.25, w * 0.2, C.core, sd + 1); rule(g, -L / 2 - 3, w * 0.4, L / 2 + 3, w * 0.42, w * 0.13, C.amber, sd + 2); const R = rnd(sd); for (let i = 0; i < L / 34; i++) { const X = R.range(-0.42, 0.42) * L, l = R.range(5, 10), t = R.range(-3, 3); line(g, `${X},${-w / 2 + 1},.5 ${X + t},${-w / 2 + l * 0.6},1.9 ${X + t * 0.4},${-w / 2 + l},.4`, C.ink, { seed: sd + i }); } });
    }, 0.4)(g, x, y, rot);
  }
  /* a paper clip, over the upper edge of something. o.color */
  function clipOn(g, x, y, rot = 0, o = {}) { const c = o.color || C.pale; bit('clip' + c, [30, 62], (g) => { const s = '-3.4,12 -3.6,-13 0,-17.4 3.6,-13 3.8,17 -1.6,23 -7.4,17 -7.6,-17 -1,-25 7,-18 7.4,9', w = (k) => s.split(' ').map((q) => q + ',' + k).join(' '); line(g, w(6.6), C.ink, { seed: 11 }); g.save(); g.translate(1.6, 2.2); line(g, w(5.6), C.ink, { seed: 11 }); g.restore(); line(g, w(2.7), c, { seed: 12 }); }, 0.25)(g, x, y, rot, o.k || 1); }
  function staple(g, x, y, rot = 0) { bit('staple', [30, 14], (g) => { line(g, '-10,-1,5 0,-1.4,5.4 10,-1,5', C.ink, { seed: 21 }); line(g, '-9,-1.6,2 0,-2,2.4 9,-1.6,2', C.pale, { seed: 22 }); oval(g, -10.4, 1, 2, 2.4, C.ink); oval(g, 10.4, 1, 2, 2.4, C.ink); }, 0.3)(g, x, y, rot); }
  /* where a cup stood. o.r, o.color */
  function ringOf(g, x, y, o = {}) { const r = o.r || 34, c = o.color || C.kraft, sd = hash(o.seed || 1), b = r * 2.5; bit(['cup', r, c, sd].join(), [b, b], (g) => { const arc = (R1, a0, a1, w) => { const p = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = lerp(a0, a1, u); p.push(`${(Math.cos(a) * R1).toFixed(1)},${(Math.sin(a) * R1 * 0.97).toFixed(1)},${(w * (0.4 + 0.75 * Math.abs(Math.sin(u * 5 + sd)))).toFixed(1)}`); } line(g, p.join(' '), c, { seed: sd, dry: 0.22, bristle: 1.2, rough: 0.7 }); }; arc(r, 0.4, 4.5, 4.4); arc(r * 0.985, 4.3, 6.2, 2); arc(r * 0.9, 2.2, 3.4, 1.4); oval(g, r * 1.1, r * 0.34, 2.1, 1.8, c); oval(g, r * 0.95, r * 0.66, 1.2, 1.2, c); }, 0.7)(g, x, y, o.rot || 0); }

  /* what a hand draws while the head is somewhere else. 40 unit box, in the brush language; "=" closes a shape and fills it */
  const DOODLE = {
    star: ['-1,-16,2 8,13,2.6! -15,-5,2! 15,-6,2.6! -9,14,2! 0,-16,1.6'], heart: ['0,14,2 -14,0,3 -11,-12,2.6 0,-6,2! 11,-13,2.6 14,-1,3 1,14,2'], arrow: ['-16,8,2 -4,-4,3 12,-7,3', '4,-15,2 14,-7,3.4! 6,3,2'], down: ['-3,-16,2 4,-4,3 0,12,3', '-9,4,2 0,14,3.4! 8,3,2'],
    eye: ['-16,0,1.4 0,-10,3 16,0,1.4', '-16,0,1.4 0,9,2.4 16,0,1.4', '-3,-3,2 3,-2,3 2,4,3 -4,3,2 -3,-3,1', '-9,-10,1 -12,-16,2', '0,-12,1 0,-18,2', '9,-10,1 13,-15,2'], bolt: ['4,-17,2 -8,1,3! 4,0,3! -6,17,1.4'], spiral: ['2,1,1 5,-3,2 -2,-7,2.6 -8,0,3 -1,9,3 10,4,3 9,-9,2.6 -4,-15,2 -15,-5,1.4'],
    smile: ['0,-15,2 13,-7,2.6 13,8,2.6 0,15,2.6 -13,8,2.6 -13,-7,2.4 0,-15,2', '-5,-6,3 -5,-2,3', '5,-6,3 5,-2,3', '-7,4,1.4 0,9,2.6 7,3,1.4'], cube: ['-13,-4,2 5,-4,2.4! 5,14,2.4! -13,14,2.4! -13,-4,2', '-13,-4,2 -5,-13,2.4! 13,-13,2! 5,-4,2', '13,-13,2 13,5,2.4! 5,14,2'], flower: ['0,-4,2 -7,-13,2.6 3,-15,2.6 1,-4,2 12,-9,2.6 11,1,2.6 1,-3,2 7,8,2.6 -5,7,2.6 0,-4,2 -12,3,2.6 -12,-7,2.6 0,-4,2', '0,2,1.6 2,18,2.6'],
    ghost: ['-11,15,2 -12,-4,2.8 0,-16,2.6 12,-5,2.8 11,15,2.4! 6,10,2 1,15,2! -5,10,2 -11,15,2', '-4,-5,3 -4,-1,3', '4,-5,3 4,-1,3'], fish: ['-15,-7,2 -6,1,2.6 6,8,2.8 15,0,2.6 5,-8,2.8 -7,0,2.6 -15,8,2', '9,-2,3 9,0,3'], skull: ['-9,7,2.4 -12,-5,2.8 0,-15,2.6 12,-5,2.8 9,7,2.4! 5,8,2 5,14,2.4! -5,14,2.4! -5,8,2! -9,7,2', '-5,-2,5 -5,0,5', '5,-2,5 5,0,5', '0,14,1.6 0,9,2'],
    x: ['-12,-12,2 0,0,3.6 13,12,2', '12,-13,2 0,0,3.6 -13,12,2'], o: ['-2,-14,2 -14,-3,3 -9,12,3.4 6,13,3 14,0,3.2 5,-13,2.6 -5,-13,1.6'], bang: ['1,-16,4 0,3,2.4', '0,12,4 0,14,4'], what: ['-8,-9,2.4 0,-16,3 8,-9,3 1,0,2.8 0,5,2', '0,13,3.6 0,14.6,3.6'], check: ['-13,1,2 -4,11,4! 14,-13,2'], crown: ['-14,10,2 -16,-9,2.4! -6,1,2! 0,-14,2.4! 7,1,2! 16,-10,2.4! 14,10,2! -14,10,2'],
    cat: ['-11,13,2 -14,-14,2.4! -5,-8,2! 5,-8,2.2! 14,-14,2.4! 11,13,2 0,16,2.4 -11,13,2', '-5,-1,3 -5,1,3', '5,-1,3 5,1,3', '-3,7,1.4 0,9,2 3,7,1.4'], loop: ['-18,4,1.6 -10,-7,2.4 -4,5,2.6 -12,6,2 -2,-8,2.4 5,5,2.6 -3,6,2 7,-8,2.4 17,3,1.4'], under: ['-20,0,1.4 0,-2,3.4 20,1,1.4', '-15,6,1 4,4,2.6 16,7,1'], three: ['-13,-5,2 -13,-5,2', '-16,-13,1.8 -5,-3,2', '-5,-13,1.8 -16,-3,2', '5,-14,2 14,-3,2', '14,-14,2 5,-3,2', '-4,15,1.6 6,-15,1.6'],
  };
  function doodle(g, name, x, y, size = 40, c = C.blue, rot = 0) { const d = DOODLE[name]; if (!d) return; bit('d' + name + c, [48, 48], (g) => d.forEach((s, i) => line(g, s, c, { seed: 600 + i + name.length * 13, rough: 0.35, step: 1.6 })), 0.4)(g, x, y, rot, size / 40); }

  /* [how long, which way, seed] of the two strips, for a pair of size 1 */
  const STRAPS = [[1.1, -0.52, 5], [0.98, 0.95, 8]];
  /* two knickknacks that are one thing now: strapped together with crossed tape. For the case, the strip in a fight, the shop. size: how big one would be. o: what Icons.draw takes, and wet 0..1 */
  function pair(g, a, b, x, y, size, o = {}) {
    if (!BT.Icons) return; const s = size * 0.78, d = size * 0.24, w = Math.max(6, size * 0.15); BT.Icons.draw(g, a, x - d, y - d * 0.66, s, o); BT.Icons.draw(g, b, x + d, y + d * 0.66, s, o); if (o.tape === false) return;
    const key = o.syn === undefined ? (BT.Rules && BT.Rules.bondOf ? BT.Rules.bondOf(a, b) : null) : o.syn, night = o.palette && o.palette !== 'color', q = key && !night && BT.Type.KEYS[key];
    STRAPS.forEach(([len, rot, seed]) => tape(g, x, y, size * len, rot, { w, seed, color: q ? q.tape : undefined })); if (q) spark(g, x + size * 0.4, y - size * 0.38, Math.max(4.5, size * 0.17));
  }
  /* two that have something in common: their tape has the color of the word they share, and in the corner there is a spark */
  function spark(g, x, y, r) { bit('spark', [52, 52], (g) => { const q = (R, k) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i / 8 * TAU - Math.PI / 2, d = i % 2 ? R * k : R; return [Math.cos(a) * d, Math.sin(a) * d]; }); poly(g, q(25, 0.5), C.ink); poly(g, q(18.5, 0.42), C.sun); poly(g, q(8, 0.42), C.core); }, 0)(g, x, y, 0.12, r / 19); }

  /* a rubber stamp on its handle, seen from where you sit. x, y: the middle of the mark it leaves, w how wide that is */
  function stamper(g, x, y, w, lift) {
    const k = w / 60; g.save(); g.translate(x, y - lift * 190); g.rotate(-0.05 + 0.24 * lift); g.scale(k, k);
    if (lift > 0) { g.save(); g.translate(lift * 60, lift * 190 / k + 8); oval(g, 0, 0, 34, 15, C.ink); g.restore(); }
    bit('stamper', [120, 190], (g) => { g.translate(0, 62); shape(g, '-35,-9! 33,-12! 36,10! -36,13!', C.hot, [1.6, 5]); shape(g, '-31,-27! 29,-29! 34,-11! -35,-8!', C.deep, [1.6, 5]); line(g, '-26,-20,1 0,-22,3 22,-21,1', C.pale); shape(g, '-11,-28! -8,-52 -17,-72 -23,-96 -13,-120 1,-126 15,-120 24,-97 18,-73 9,-52 11,-29!', C.sun, [1.6, 6]); blot('8,-122 25,-98 18,-72 9,-52 11,-28! 2,-28! 3,-54 9,-74 12,-98', { seed: 9100 }).fill(g, C.ink); line(g, '-13,-110,1 -17,-96,4 -12,-80,1', C.core); }, 0.6)(g, 0, -62);
    g.restore();
  }
  /* it comes down, presses, and goes. mark(g, wet): draws what it leaves, round 0,0. p 0..1 */
  function stamp(g, x, y, p, o = {}) {
    const w = o.w || 60, down = clamp(p / 0.3), hold = p < 0.52, up = clamp((p - 0.52) / 0.48); if (p >= 0.3 && o.mark) { g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (hold) g.scale(1.06, 0.97); o.mark(g, 1 - up); g.restore(); }
    const lift = p < 0.3 ? Math.pow(1 - down, 1.7) * 1.5 : hold ? -0.012 : up * up * 2.1; if (o.tool !== false && lift < 2) stamper(g, x, y - 2, w, lift);
  }

  // ================================================================ writing
  /* everybody presses, leans and hurries in their own way. slant, spread between letters, hop off the line, turn of single letters, fat, caps */
  const WRITER = {
    a: [0.1, 1, 0.03, 0.03, 0.05], b: [-0.16, 0.98, 0.045, 0.05, 0.045], c: [0.02, 1.07, 0.07, 0.09, 0.06], d: [0.22, 0.97, 0.03, 0.02, 0.04], e: [-0.04, 1.04, 0.05, 0.04, 0.075],
    Dash: [0.3, 0.98, 0.05, 0.03, 0.05], Newt: [-0.06, 1.02, 0.02, 0.02, 0.03], Dot: [0, 1.1, 0.02, 0.015, 0.06], Cal: [0.08, 0.96, 0.02, 0.01, 0.035], Molly: [-0.14, 1.06, 0.09, 0.09, 0.07], Eddie: [0.12, 1.12, 0.1, 0.12, 0.085, true],
  };
  const NAMES = ['a', 'b', 'c', 'd', 'e'], wide = new Map(); let ruler = null;
  const inkOf = (who) => WRITER[who] || WRITER[NAMES[hash(who || 0) % NAMES.length]];
  function adv(ch, size, font = 'Hand') { const k = font + ch; let w = wide.get(k); if (w === undefined) { ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = `100px ${font}`; wide.set(k, w = ruler.measureText(ch).width / 100); } return w * size; }
  const cased = (str, who) => (inkOf(who)[5] ? String(str).toUpperCase() : String(str));
  function handWidth(str, size, o = {}) { const sp = inkOf(o.who)[1]; let w = 0; for (const ch of cased(str, o.who)) w += adv(ch, size) * sp; return w; }
  /* somebody's handwriting on one line, y is the line it stands on. o: who (a name or anything, the same always writes the same), max (shrinks to fit), align, fat, upto 0..1 how much of it is written yet. Returns its width */
  function hand(g, str, x, y, size, c, o = {}) {
    const [slant, sp, hop, turn, fat] = inkOf(o.who); str = cased(str, o.who); if (o.max) size = Math.min(size, size * o.max / Math.max(1, handWidth(str, size, o))); const w = handWidth(str, size, o), sd = hash(str), n = str.length, F = o.fat === undefined ? fat : o.fat; let X = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x, i = 0;
    g.save(); g.font = `${size}px Hand`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.lineWidth = size * F;
    for (const ch of str) { if (o.upto !== undefined && i / n >= o.upto) break; const a = adv(ch, size) * sp, r = noise1(i * 2.7, sd) * turn, dy = (noise1(i * 1.9 + 7, sd) * hop + noise1(i * 0.35, sd + 3) * hop) * size, z = 1 + noise1(i * 3.3, sd + 9) * hop * 1.5; g.save(); g.translate(X, y + dy); g.transform(z, r, -slant, z, 0, 0); g.fillText(ch, 0, 0); if (F) g.strokeText(ch, 0, 0); g.restore(); X += a; i++; }
    g.restore(); return w;
  }
  const NUM = /([+\u00d7]?\d[\d,.]*\d(?:e\d+)?[KMBT%]?|[+\u00d7]?\d[KMBT%]?)/;
  /* a sentence in book type, numbers fat, broken over lines so that they are about equally long. y: the line the first one stands on. o.marked(i): the numbers of word i are written in red
     o: size (17), gap between lines, color, num (color of the numbers), align, lines: the most it may take, then it gets smaller down to o.min (16). o.dry: only measure. -> {n lines, w, h, size, gap}
     o.was, o.now (R.WORDS.diff): words that go and words that are new, corrected with a red pen: crossed out, and written beside it
     o.known: words that can be touched (R.WORDS.known): those with a key are lettered in their own way (BT.Type.KEYS, o.night: on something dark), the loud ones are written and underlined in o.blue, and .known in what comes back says where all of them stand: [{id, x, y, w, h}] */
  function flow(g, text, x, y, w, o = {}) {
    const was = o.was || [], fresh = o.now || [], old = (i) => was.includes(i);
    const words = String(text).split(/\s+/).filter(Boolean), font = o.font || 'Pencil', KEYS = (BT.Type || {}).KEYS || {}; let size = o.size || 17, lines;
    /* the words of what a forbidden thing wants (BT.Rules.BUTS): red, numbers and all */
    const bad = (() => { const s = words.join(' ').replace(/\u2019/g, "'"), q = (BT.Rules && BT.Rules.BUTS || []).find((b) => s.includes(b)); if (!q) return null; const from = s.slice(0, s.indexOf(q)).split(' ').length - 1; return [from, from + q.split(' ').length - 1]; })(), isBad = (i) => !!bad && i >= bad[0] && i <= bad[1];
    /* a word that is lettered in a way of its own: what of it, and what stands behind it */
    const own = words.map((q, i) => { const v = !old(i) && o.known && o.known.find((k) => k.key && KEYS[k.key] && i >= k.from && i <= k.to); return v ? { q: v, k: KEYS[v.key], end: i === v.to ? /[.,:?]*$/.exec(q)[0] : '' } : null; });
    const parts = (q) => q.split(NUM).map((s, i) => [s, i % 2]).filter((s) => s[0]), sizeOf = (s, num) => { g.font = num ? `${size * 0.95}px Thick` : `${o.italic ? 'italic ' : ''}${size}px ${font}`; return g.measureText(s).width; }, keyOf = (s, k) => { g.font = `${size * k.z}px ${k.font}`; return g.measureText(s).width; };
    const plain = (q) => parts(q).reduce((n, [s, k]) => n + sizeOf(s, k), 0), bare = (i) => (own[i].end ? words[i].slice(0, -own[i].end.length) : words[i]), pad = (i) => size * (own[i].k.w || 0);
    const wrapAt = (max, W) => { const out = []; let cur = [], len = 0; const sp = W.sp; words.forEach((q, i) => { const a = W[i]; if (cur.length && len + sp + a > max) { out.push(cur); cur = []; len = 0; } len += (cur.length ? sp : 0) + a; cur.push(i); }); if (cur.length) out.push(cur); return out; }, widthOf = (l, W) => l.reduce((n, i) => n + W[i], 0) + (l.length - 1) * W.sp;
    g.save(); let W; for (;; size -= 0.5) { W = words.map((q, i) => (own[i] ? keyOf(bare(i), own[i].k) + plain(own[i].end) + ((i === own[i].q.from ? 1 : 0) + (i === own[i].q.to ? 1 : 0)) * pad(i) : plain(q))); W.sp = sizeOf(' ', 0); lines = wrapAt(w, W); if (!o.lines || lines.length <= o.lines || size <= (o.min || 16)) break; }
    if (lines.length > 1 && o.balance !== false) { let a = w * 0.4, b = w; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (wrapAt(m, W).length > lines.length) a = m; else b = m; } lines = wrapAt(b, W); }
    const gap = o.gap || size * 1.2, known = [], pen = []; let most = 0; lines.forEach((l, j) => {
      const lw = widthOf(l, W); most = Math.max(most, lw); if (o.dry && !o.known) return; let X = o.align === 'center' ? x - lw / 2 : o.align === 'right' ? x - lw : x; const Y = y + j * gap; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      /* what lies under the words first: a marker runs through from the first to the last of them */
      if (!o.dry) { let Z = X; for (let n = 0; n < l.length; n++) { const i = l[n], v = own[i]; if (v && v.k.on) { let m = n, z = W[i]; while (m + 1 < l.length && own[l[m + 1]] && own[l[m + 1]].q === v.q) { m++; z += W.sp + W[l[m]]; } const last = own[l[m]], x0 = Z + (i === v.q.from ? pad(i) : 0); BT.Type.under(g, v.q.key, x0, Y, z - (x0 - Z) - (l[m] === v.q.to ? pad(i) + plain(last.end) : 0), size, o.night); for (; n < m; n++) Z += W[l[n]] + W.sp; Z += W[l[m]] + W.sp; } else Z += W[i] + W.sp; } }
      l.forEach((i) => {
        const q = !old(i) && o.known && o.known.find((v) => i >= v.from && i <= v.to), v = own[i], x0 = X, end = v ? v.end : q && i === q.to ? (/[.,:?]*$/.exec(words[i])[0]) : '', core = end ? words[i].slice(0, -end.length) : words[i], num = o.known && !o.num && !old(i) && o.known.find((k) => k.num === i), tint = num && KEYS[num.key] && !KEYS[num.key].on ? KEYS[num.key][o.night ? 'n' : 'c'] : null;
        const ink = (k) => (old(i) ? '#6f6579' : isBad(i) || (o.marked && k && o.marked(i)) ? C.red : (q && q.loud) || fresh.includes(i) ? o.blue || C.blue : k ? tint || o.num || o.color || C.ink : o.color || C.ink), put = (str, c) => parts(str).forEach(([s, k]) => { const a = sizeOf(s, k); if (!o.dry) { g.fillStyle = c || ink(k); g.fillText(s, X, Y); } X += a; });
        if (v) { if (i === q.from) X += pad(i); const a = keyOf(core, v.k); if (!o.dry) { g.fillStyle = v.k[o.night ? 'n' : 'c']; g.fillText(core, X, Y); } X += a + (i === q.to ? pad(i) : 0); } else put(core);
        if (q) { const last = known[known.length - 1]; if (last && last.q === q && last.j === j) last.w = X - last.x; else known.push({ q, j, id: q.id, loud: q.loud, x: x0, y: Y - size * 0.8, w: X - x0, h: size }); } if (end) put(end, isBad(i) ? C.red : o.color || C.ink); if (old(i) || fresh.includes(i)) { const e = pen[pen.length - 1], how = old(i) ? 'was' : 'now'; if (e && e.how === how && e.j === j && e.i === i - 1) { e.i = i; e.b = X; } else pen.push({ how, j, i, a: x0, b: X, y: Y }); } X += W.sp;
      });
    });
    if (!o.dry) known.forEach((q) => { if (q.loud) line(g, `${q.x - 1},${q.y + size * 0.99},.7 ${q.x + q.w * 0.4},${q.y + size * 1.02},2 ${q.x + q.w + 1},${q.y + size * 0.98},.8`, o.blue || C.blue, { seed: q.x | 0, rough: 0.5 }); });
    if (!o.dry) pen.forEach(({ how, a, b, y: Y }) => { const f = size / 20, m = (a + b) / 2; if (how === 'was') line(g, `${a - 3},${Y - size * 0.2},${1 * f} ${m},${Y - size * 0.33},${2 * f} ${b + 3},${Y - size * 0.44},${0.9 * f}`, C.red, { seed: a | 0, rough: 0.5 }); else line(g, `${a - 1},${Y + size * 0.2},${1.2 * f} ${m},${Y + size * 0.15},${3 * f} ${b + 1},${Y + size * 0.19},${1 * f}`, C.red, { seed: a | 0, rough: 0.5 }); });
    g.restore(); return { n: lines.length, w: most, h: lines.length * gap, size, gap, known };
  }

  /* letters somebody cut into the wood with the point of a compass: straight cuts only, and every one goes a little too far. On a grid 4 wide and 6 high */
  const CUT = { A: '0,6 2,0 4,6|.8,4.2 3.4,4', B: '0,0 0,6|0,0 3.2,.8 3,2.4 0,3|0,3 3.9,3.8 3.7,5.4 0,6', C: '4,.9 1.6,0 0,2 .1,4.4 1.7,6 4,5.2', D: '0,0 0,6|0,0 3.1,.9 4,3 3,5.2 0,6', E: '3.8,.1 0,0 0,6 3.9,5.9|0,3 2.9,2.9', F: '3.8,0 0,0 0,6|0,3 2.8,2.8', G: '4,1 1.8,0 0,2 0,4.4 1.9,6 4,5.1 4,3.3 2.3,3.3', H: '0,0 0,6|3.9,0 4,6|0,3.1 4,2.9', I: '.6,0 .6,6', J: '3,0 3,4.6 1.6,6 0,4.9', K: '0,0 0,6|3.7,0 0,3.5|1.3,2.6 4,6', L: '0,0 0,6 3.5,5.9', M: '0,6 .5,0 2.5,3.8 4.5,0 5,6', N: '0,6 0,0 4,6 4,0', O: '2,0 0,1.9 0,4.2 2,6 4,4.2 4,1.8 2,0', P: '0,6 0,0 3.4,.8 3.5,2.5 0,3.5', Q: '2,0 0,1.9 0,4.2 2,6 4,4.2 4,1.8 2,0|2.4,4.1 4.4,6.6', R: '0,6 0,0 3.4,.8 3.5,2.5 0,3.5|1.4,3.1 3.9,6', S: '3.8,.9 1.7,0 .2,1.4 3.8,4 2.5,6 0,5.2', T: '0,.1 4,0|2,0 2,6', U: '0,0 0,4.4 1.8,6 4,4.6 4,0', V: '0,0 2,6 4,0', W: '0,0 1.1,6 2.5,2.2 3.9,6 5,0', X: '0,0 4,6|4,0 0,6', Y: '0,0 2,3 4,0|2,3 2,6', Z: '0,0 4,0 0,6 4,6',
    0: '2,0 0,2 0,4.2 2,6 3.8,4.2 3.8,1.8 2,0', 1: '0,1.4 1.4,0 1.4,6', 2: '0,1.4 1.8,0 3.7,1.5 0,6 4,6', 3: '0,.4 3.4,.4 1.6,2.6 3.7,4.3 2,6 0,5.2', 4: '2.8,6 2.8,0 0,4 4,4', 5: '3.6,0 .4,0 .2,2.6 2.6,2.4 3.7,4.2 2.2,6 0,5.4', 6: '3.4,.2 .4,3.2 .4,5 2,6 3.7,4.6 2.2,3 .4,4', 7: '0,0 3.8,0 1.4,6', 8: '2,0 .3,1.4 3.6,4.4 2,6 .2,4.4 3.6,1.4 2,0', 9: '3.6,2 1.8,3.2 .2,1.6 1.8,0 3.6,1.4 2.4,6',
    '+': '1.8,1.4 1.8,4.8|0,3.1 3.6,3.1', '-': '0,3.2 2.6,3.2', '?': '0,1.2 1.7,0 3.4,1.4 1.6,3.2 1.6,4.2|1.6,5.4 1.6,6', '!': '.6,0 .6,4|.6,5.4 .6,6', '.': '.4,5.4 .4,6.1', ',': '.6,5.2 .1,6.6', "'": '.6,0 .2,1.5', ':': '.4,1.8 .4,2.5|.4,5 .4,5.7', '(': '1.4,-.2 .1,2 .1,4.2 1.4,6.4', ')': '0,-.2 1.3,2 1.3,4.2 0,6.4', '=': '0,2.2 3,2.2|0,4.2 3,4.2', '/': '0,6 2.6,0', '\u2665': '2,6 0,2.4 .8,.7 2,2.2 3.2,.7 4,2.4 2,6',
    '#': '1.9,0 1.8,6.2|4.2,.1 4.3,6|0,1.9 6.1,2|.1,4.2 6,4.1', '*': '2,0 3.4,5.4 0,2 4,2 .6,5.4 2,0', '@': '1,4.4 .1,2 1.6,0 3.6,.1 4.6,2 3.8,4.4 3.6,6 1.2,6 1,4.4|1.3,2.6 1.9,2|2.8,2 3.4,2.6' };
  /* What everybody has scratched into a desk at some time, and nobody has ever owned up to. In the same grid, so it can stand between letters: \ue001 a game that is over, \ue002 five days, \ue003 the S, \ue004 a face, \ue005 a flower made with the compass itself, \ue006 an arrow, \ue007 a spider on its thread, \ue008 a crown */
  const bow = (x, y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(a, b, i / n); return `${(x + Math.cos(t) * r).toFixed(2)},${(y + Math.sin(t) * r).toFixed(2)}`; }).join(' ');
  Object.assign(CUT, {
    '\ue001': ['2.1,-.1 2,6.3', '4.2,0 4.3,6.2', '-.1,1.9 6.4,2', '0,4.2 6.3,4.1', '.3,.3 1.6,1.6', '1.6,.3 .3,1.5', '2.5,2.4 3.8,3.7', '3.9,2.4 2.5,3.7', '4.7,4.6 6.1,5.9', '6.1,4.5 4.8,5.9', bow(5.3, 1, 0.72, 0, 6.6, 8), bow(1, 5.2, 0.74, 1, 7.5, 8), bow(5.4, 3.1, 0.68, 2, 8.5, 8), '-.5,-.5 6.9,6.8'].join('|'),
    '\ue002': '0,.2 .2,6|1.3,0 1.2,5.9|2.5,.3 2.6,6.1|3.8,.1 3.7,5.8|-.6,4.9 4.6,.9', '\ue003': '0,1.2 1.5,0 3,1.2 3,2.4 2.2,3.05|0,1.2 0,2.4 1.5,3.6 1.5,4.8|1.5,1.2 1.5,2.4 3,3.6 3,4.8 1.5,6 0,4.8 0,3.6 .8,2.95',
    '\ue004': [bow(3, 3, 2.9, 0.2, 6.6, 14), '2,1.6 2.1,2.6', '3.9,1.5 3.9,2.6', bow(3, 3.3, 1.5, 0.25, 2.9, 5)].join('|'), '\ue005': [bow(3, 3, 3, 0, 6.5, 18), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3; return bow(3 + Math.cos(a) * 3, 3 + Math.sin(a) * 3, 3, a + 2.09, a + 4.19, 6); })].join('|'),
    '\ue006': '0,3.2 7,2.8|5,1 7.2,2.8 5.2,4.8', '\ue007': ['3,-4 3,2', bow(3, 3.4, 1.15, 0, 6.5, 9), ...[-1, 1].flatMap((d) => [`${3 + d},3 ${3 + d * 2.2},1.9 ${3 + d * 3},3.2`, `${3 + d * 1.1},3.4 ${3 + d * 2.6},3 ${3 + d * 3.3},4.6`, `${3 + d},3.8 ${3 + d * 2.2},4.2 ${3 + d * 2.6},5.8`])].join('|'), '\ue008': '0,5.6 .2,1.6 2,3.8 3.2,.6 4.6,3.8 6.4,1.5 6.3,5.7 0,5.6',
  });
  const cuts = {}; for (const k in CUT) { const s = CUT[k].split('|').map((q) => q.split(' ').map((p) => p.split(',').map(Number))); cuts[k] = { s, w: Math.max(...s.flat().map((p) => p[0])) }; }
  const carveWidth = (str, size) => { const u = size / 6; let w = 0; for (const ch of String(str).toUpperCase()) w += ch === ' ' ? 2.6 * u : cuts[ch] ? (cuts[ch].w + 1.35) * u : 0; return w - 1.35 * u; };
  /* o: color (the wall of the cut that has the light), dark (the other one), w how deep, align, rot, max, seed, upto 0..1 */
  function carve(g, str, x, y, size, o = {}) {
    str = String(str).toUpperCase(); if (o.max) size = Math.min(size, size * o.max / Math.max(1, carveWidth(str, size))); const u = size / 6, W = carveWidth(str, size), wd = (o.w || 1) * Math.max(1.5, size * 0.105), sd = hash(o.seed === undefined ? str : o.seed), n = str.length; let X = o.align === 'center' ? -W / 2 : o.align === 'right' ? -W : 0, i = 0, j = 0;
    const cut = (a, b, k, dx, dy) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, e = wd * 0.55, m = 0.3 + 0.2 * noise1(j * 3.7, sd), x0 = a[0] - ux * e + dx, y0 = a[1] - uy * e + dy, x1 = b[0] + ux * e * 1.7 + dx, y1 = b[1] + uy * e * 1.7 + dy, mx = lerp(x0, x1, m), my = lerp(y0, y1, m); g.moveTo(x0, y0); g.lineTo(mx - uy * k, my + ux * k); g.lineTo(x1, y1); g.lineTo(mx + uy * k, my - ux * k); g.closePath(); };
    g.save(); g.translate(x, y - size); if (o.rot) { g.translate(0, size); g.rotate(o.rot); g.translate(0, -size); }
    const run = (k, dx, dy, c) => { g.fillStyle = c; g.beginPath(); let Z = X; j = 0; i = 0; for (const ch of str) { if (o.upto !== undefined && i / n >= o.upto) break; i++; if (ch === ' ') { Z += 2.6 * u; continue; } const q = cuts[ch]; if (!q) continue; const h = noise1(i * 2.3, sd) * u * 0.28; q.s.forEach((s) => { for (let m = 1; m < s.length; m++) { j++; const v = (p, t) => [Z + p[0] * u + noise1(j * 1.7 + t, sd + 5) * u * 0.13, h + p[1] * u + noise1(j * 2.1 + t, sd + 6) * u * 0.13]; cut(v(s[m - 1], 0), v(s[m], 0.4), k, dx, dy); } }); Z += (q.w + 1.35) * u; } g.fill(); };
    if (o.edge) run(wd * 0.78, 0, 0, o.edge); run(wd * 0.6, 0, 0, o.color || C.pale); if (o.dark !== null) run(wd * 0.34, -wd * 0.2, -wd * 0.24, o.dark || C.ink); g.restore(); return W;
  }

  // ================================================================ the desk
  /* black wood somebody has been cutting into for forty years, and the window lies across it: where its light falls the wood is `light` and the grain is black, everywhere else it is the other way round.
     o: seed, light (color of the lit wood), pane [x, y, w, h, lean] where the window falls, carved [[text, x, y, size, rot], ...], hole [x, y] the ink well, quiet: no grain in the dark */
  function wood(g, w, h, o = {}) {
    const sd = hash(o.seed === undefined ? 'desk' : o.seed), R = rnd(sd), light = o.light || C.deep, ink = o.ink || C.ink, knots = o.knots || [[w * R.range(0.05, 0.3), h * R.range(0.3, 0.44), 15], [w * R.range(0.72, 0.96), h * R.range(0.72, 0.86), 11]], lines = [];
    const grow = () => { let y = -30; for (let k = 0; y < h + 40; k++) { y += R.range(30, 62); const L = [], fat = R.range(0.9, 1.7), y0 = y; for (let x = -14; x <= w + 26; x += 11) { let Y = y0 + 3 * noise1(x * 0.004 + k * 3.1, sd + 1) + x * 0.012; for (const [kx, ky, r] of knots) { const d = Y - ky, e = Math.exp(-((x - kx) * (x - kx)) / (9 * r * r)) * Math.exp(-Math.abs(d) / (r * 2.6)); Y += (d < 0 ? -1 : 1) * r * 1.25 * e; } L.push([x, Y, Math.max(0, (0.9 + 1.5 * noise1(x * 0.011 + k * 7.3, sd + 2) + 0.5 * noise1(x * 0.05 + k, sd + 3)) * fat)]); } lines.push(L); } };
    const grain = (c, k, some) => { g.fillStyle = c; g.beginPath(); lines.forEach((L, i) => { if (some && noise1(i * 1.9, sd + 11) < some) return; let run = []; const flush = () => { if (run.length > 2) { run.forEach(([x, Y, q], j) => { const e = q * k * Math.min(1, j / 2, (run.length - 1 - j) / 2) * 0.5; j ? g.lineTo(x, Y - e) : g.moveTo(x, Y - e); }); for (let j = run.length - 1; j >= 0; j--) { const [x, Y, q] = run[j]; g.lineTo(x, Y + q * k * Math.min(1, j / 2, (run.length - 1 - j) / 2) * 0.5); } g.closePath(); } run = []; }; L.forEach((p) => { if (p[2] > 0.12) run.push(p); else flush(); }); flush(); }); g.fill(); for (const [kx, ky, r] of knots) for (const z of [1.15, 0.78, 0.36]) { g.beginPath(); const N = 22; for (let j = 0; j <= N; j++) { const a = j / N * TAU, q = r * z * (1 + 0.16 * noise1(j * 0.6 + z * 9, sd)); j ? g.lineTo(kx + Math.cos(a) * q * 1.5, ky + Math.sin(a) * q) : g.moveTo(kx + Math.cos(a) * q * 1.5, ky + Math.sin(a) * q); } g.lineWidth = z < 0.5 ? 3 * k : 1.7 * k; g.strokeStyle = c; g.stroke(); } };
    const steps = [grow, () => { g.fillStyle = ink; g.fillRect(-20, -20, w + 40, h + 40); if (!o.quiet) grain(light, 0.62, -0.1); }];
    const [px, py, pw, ph, lean] = o.pane || [w * 0.1, h * 0.06, w * 0.86, h * 0.7, -0.3], panes = []; if (o.pane !== null) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const g1 = 13, a = px + c * (pw / 2) + (c ? g1 / 2 : 0), b = px + (c + 1) * (pw / 2) - (c ? 0 : g1 / 2), t = py + r * ph / 3 + (r ? g1 / 2 : 0), d = py + (r + 1) * ph / 3 - (r < 2 ? g1 / 2 : 0), s = (Y) => (Y - py - ph / 2) * lean; panes.push(outline([[a + s(t), t], [b + s(t), t - 5], [b + s(d), d - 5], [a + s(d), d]], ['soft', 'soft', 'soft', 'soft'], sd + r * 7 + c).q); }
    const lit = new Path2D(); panes.forEach((q) => trace(lit, q));
    steps.push(() => { g.save(); g.clip(lit); g.fillStyle = light; g.fillRect(-20, -20, w + 40, h + 40); grain(ink, 1.25); g.restore(); });
    (o.carved || []).forEach(([s, x, y1, z, rot, more]) => steps.push(() => { const q = Object.assign({ rot: rot || 0 }, more); carve(g, s, x, y1, z, Object.assign({}, q, { color: light, dark: ink })); g.save(); g.clip(lit); carve(g, s, x, y1, z, Object.assign({}, q, { color: C.pale, dark: ink, edge: ink })); g.restore(); }));
    if (o.hole) steps.push(() => { const [x, y1, r = 21] = o.hole; oval(g, x + 1, y1 + 1.6, r + 5, r * 0.94 + 5, C.pale); oval(g, x - 0.6, y1 - 0.4, r + 4.2, r * 0.94 + 4.4, ink); oval(g, x + 1.4, y1 + 3, r * 0.82, r * 0.72, C.blue); oval(g, x - 1.6, y1 - 1.4, r * 0.8, r * 0.66, ink); });
    if (o.jobs) o.jobs.push(...steps); else steps.forEach((f) => f()); return { lit, panes, knots };      // jobs: a list, for somebody who paints it a little at a time
  }

  /* The top of a school desk, seen from above: boards that do not lie quite straight, black gaps between them, grain, knots, and whatever forty years of pupils have scratched into it with a compass.
     A lamp stands over it. Light falls in three steps with ragged edges, as somebody would cut it into wood: bright, half, night. Over that lies one soft shade that gets deeper towards the edges of the glass
     o: seed     lamp [x, y, rx, ry] the bright spot     tones {lit, half, night, shine, ink}     carved [[text, x, y, size, rot, more], ...]     hole [x, y, r] the ink well     size 1 how wide the boards are
        quiet 0..1 how much of the grain is missing     jobs: a list, for somebody who paints it a little at a time */
  const TEAL = { lit: '#14767d', half: '#0c555d', night: '#07343b', shine: '#3fa3a0', ink: '#0b0d10' };
  function planks(g, w, h, o = {}) {
    const sd = hash(o.seed === undefined ? 'desk' : o.seed), R = rnd(sd), K = Object.assign({}, TEAL, o.tones), a = R.range(0.045, 0.065) * (sd % 2 ? 1 : -1), z = o.size || 1, [lx, ly, rx, ry] = o.lamp || [w * 0.5, h * 0.42, w * 0.62, h * 0.4], boards = [], reach = Math.abs(a) * w + 30;
    const turned = (fn) => { g.save(); g.translate(w / 2, h / 2); g.rotate(a); g.translate(-w / 2, -h / 2); fn(g); g.restore(); }, all = (c) => { g.fillStyle = c; g.beginPath(); boards.forEach((b) => trace(g, b.q)); g.fill(); };
    /* an edge of the light: an oval that cannot make up its mind, and long thin teeth all the way round it, pointing away from the lamp */
    const pool = (k, seed) => { const q = [], n = 150; for (let i = 0; i < n; i++) { const t = i / n * TAU, v = 1 + 0.05 * noise1(i * 0.11, seed) + 0.03 * noise1(i * 0.37, seed + 1) + (i % 2 ? 0.012 + 0.085 * Math.max(0, noise1(i * 1.7, seed + 2)) : 0); q.push([lx + Math.cos(t) * rx * k * v, ly + Math.sin(t) * ry * k * v]); } return q; };
    const steps = [() => {
      let y = -reach - 20; for (let i = 0; y < h + reach; i++) { const t = R.range(76, 124) * z, slant = R.range(-0.28, -0.1); let x = -40 - R.range(0, 260) * z; while (x < w + 40) { const l = R.range(230, 520) * z, x1 = x + l, gap = R.range(3, 6.5); if (x1 > -40) boards.push({ i, x, x1, y, y1: y + t, tone: R(), q: outline([[x - slant * t / 2, y], [x1 - gap - slant * t / 2, y + R.range(-1, 1)], [x1 - gap + slant * t / 2, y + t + R.range(-1, 1)], [x + slant * t / 2, y + t]], ['soft', 'soft', 'soft', 'soft'], sd + boards.length * 13).q }); x = x1; } y += t + R.range(3.4, 6.5) * z; }
      boards.forEach((b) => { const t = b.y1 - b.y; b.knots = R() < 0.42 ? [[R.range(Math.max(b.x, 0) + 30, Math.min(b.x1, w) - 30), b.y + t * R.range(0.3, 0.7), R.range(8, 14) * z]] : []; });
      g.fillStyle = K.ink; g.fillRect(-20, -20, w + 40, h + 40); turned(() => { all(K.night); }); },
    () => { [[1.34, K.half, 5], [1, K.lit, 9]].forEach(([k, c, n]) => clip(g, pool(k, sd + n), () => turned(() => all(c)))); turned(() => { boards.forEach((b) => { g.fillStyle = b.tone < 0.5 ? K.ink : K.shine; g.globalAlpha = Math.abs(b.tone - 0.5) * 0.26; g.beginPath(); trace(g, b.q); g.fill(); }); g.globalAlpha = 1; }); }];
    /* the grain of each board is its own: black lines that swell and thin out and make way for the knots, and beside some of them a hair of light */
    const grain = (from, to) => () => turned(() => { const dark = new Path2D(), pale = new Path2D(); boards.slice(from, to).forEach((b, bi) => {
      const s0 = sd + (from + bi) * 71, Q = rnd(s0), x0 = Math.max(b.x + 3, -50), x1 = Math.min(b.x1 - 6, w + 50); if (x1 - x0 < 24) return; let y = b.y + 2;
      for (let k = 0; ; k++) { y += Q.range(7, 15); if (y > b.y1 - 4) break; if (o.quiet && Q() < o.quiet) continue; const fat = Q.range(0.7, 1.5) * (Q() < 0.18 ? 1.9 : 1), L = []; for (let x = x0; x <= x1; x += 9) { let Y = y + 5 * noise2(x * 0.0052, k * 0.23, s0) + 2.2 * noise1(x * 0.016 + k * 3.1, s0 + 1); for (const [kx, ky, r] of b.knots) { const d = Y - ky, e = Math.exp(-((x - kx) * (x - kx)) / (9 * r * r)) * Math.exp(-Math.abs(d) / (r * 2.6)); Y += (d < 0 ? -1 : 1) * r * 1.25 * e; } L.push([x, clamp(Y, b.y + 1.5, b.y1 - 1.5), Math.max(0, (0.85 + 1.5 * noise1(x * 0.011 + k * 7.3, s0 + 2) + 0.5 * noise1(x * 0.05 + k, s0 + 3)) * fat)]); }
        const some = k % 3 === 1; let run = []; const flush = () => { const n = run.length; if (n > 3) { const P = run.map(([x, Y, q], j) => [x, Y, q * Math.min(1, j / 3, (n - 1 - j) / 3) * 0.6]); trace(dark, P.map(([x, Y, q]) => [x, Y - q]).concat(P.slice().reverse().map(([x, Y, q]) => [x, Y + q]))); if (some) trace(pale, P.map(([x, Y, q]) => [x, Y + q + 0.3]).concat(P.slice().reverse().map(([x, Y, q]) => [x, Y + q + 0.3 + Math.min(0.8, q)]))); } run = []; }; L.forEach((p) => { if (p[2] > 0.12) run.push(p); else flush(); }); flush(); }
      b.knots.forEach(([kx, ky, r]) => { for (const v of [1.15, 0.78, 0.4]) { const ring = (m) => Array.from({ length: 22 }, (_, j) => { const t = j / 22 * TAU, q = r * (v + m) * (1 + 0.16 * noise1(j * 0.6 + v * 9, s0)); return [kx + Math.cos(t) * q * 1.5, ky + Math.sin(t) * q]; }); trace(dark, ring(0.07)); trace(dark, ring(-0.05).reverse()); } trace(dark, Array.from({ length: 10 }, (_, j) => [kx + Math.cos(j / 10 * TAU) * r * 0.3, ky + Math.sin(j / 10 * TAU) * r * 0.16])); });
    }); g.fillStyle = K.ink; g.fill(dark); g.save(); g.globalAlpha = 0.5; g.fillStyle = K.shine; g.fill(pale); g.restore(); });
    steps.push(() => { const n = boards.length, m = Math.ceil(n / 4); return [0, 1, 2, 3].map((i) => grain(i * m, (i + 1) * m)); });
    /* the upper edge of every board catches the light, where there is any */
    steps.push(() => clip(g, pool(1.16, sd + 9), () => turned(() => { g.globalAlpha = 0.85; boards.forEach((b) => { const e = b.q.filter(([, y]) => y < b.y + 5), x0 = b.x + 8, x1 = b.x1 - 14; g.fillStyle = K.shine; g.beginPath(); let on = false; const T = e.filter(([x]) => x > x0 && x < x1); for (let i = 1; i < T.length; i++) { const v = noise1(T[i][0] * 0.02, sd + b.i); if (v < -0.1) { on = false; continue; } const d = Math.min(1.7, 0.5 + 2 * (v + 0.1)); if (!on) { on = true; } g.moveTo(T[i - 1][0], T[i - 1][1] + 0.4); g.lineTo(T[i][0] + 0.6, T[i][1] + 0.4); g.lineTo(T[i][0] + 0.6, T[i][1] + 0.4 + d); g.lineTo(T[i - 1][0], T[i - 1][1] + 0.4 + d); g.closePath(); } g.fill(); }); g.globalAlpha = 1; })));
    (o.carved || []).forEach(([str, x, y, size, rot, more]) => steps.push(() => { const q = Object.assign({ rot: rot || 0 }, more); g.save(); carve(g, str, x, y, size, Object.assign({}, q, { color: '#1a7178', dark: K.ink, edge: K.ink })); g.restore(); clip(g, pool(1.1, sd + 9), (g) => carve(g, str, x, y, size, Object.assign({}, q, { color: '#c4e2da', dark: K.ink, edge: K.ink }))); }));
    if (o.hole) steps.push(() => { const [x, y, r = 19] = o.hole; oval(g, x + 1.6, y + 2.4, r + 4, r * 0.95 + 4, K.shine); oval(g, x - 0.6, y - 0.4, r + 3.6, r * 0.95 + 3.8, K.ink); oval(g, x + 1.4, y + 3, r * 0.82, r * 0.72, C.blue); oval(g, x - 1.6, y - 1.4, r * 0.82, r * 0.68, K.ink); });
    steps.push(() => { const r = Math.hypot(w, h) * 0.5, S = g.createRadialGradient(0, 0, 0.3, 0, 0, 1); S.addColorStop(0, 'rgba(2,14,18,0)'); S.addColorStop(0.42, 'rgba(2,14,18,.08)'); S.addColorStop(0.72, 'rgba(2,12,16,.42)'); S.addColorStop(1, 'rgba(2,9,12,.86)'); g.save(); g.translate(lx, ly); g.scale(Math.max(rx * 1.75, r * 0.7), Math.max(ry * 1.75, r * 0.7)); g.fillStyle = S; g.fillRect(-20, -20, 40, 40); g.restore(); });
    if (o.jobs) o.jobs.push(...steps); else for (let l = steps; l.length;) { const m = l.shift()(); if (Array.isArray(m)) l.unshift(...m); }
  }

  // ================================================================ a table: things that lie on it, move by themselves and can be touched
  /* time, in one place, so that a film can be taken of it frame by frame */
  const clock = { now: () => performance.now(), ask: (f) => requestAnimationFrame(f), drop: (id) => cancelAnimationFrame(id) };
  /* el: the element it fills. o: back(g, T) paints under everything every frame (keep it to one drawImage), over(g, T) above it, size(T) called when the phone was turned
     a thing is any object with x, y, z and draw(g, thing, T). T.add(thing) -> thing
     T.play(ms, fn, ease)  -> promise. fn(p) on every frame, the last call is always fn(1). In calm mode only that one          T.wait(ms) -> promise, in calm mode as well: there is something to read
     T.move(thing, {x: .., k: ..}, ms, ease)                     T.rate   1; set it higher and everything hurries           T.wake() something has changed, draw again           T.live = true: something breathes, keep drawing
     T.button(thing, {id, label, w, h, dx, dy, tap(e), long(), grab(x, y), drag(x, y), drop(x, y, over)}) puts a real button over it, for fingers, keys and screen readers       T.free()
     long(): the finger has stayed on it. If it says true, that was all, and letting go is no tap any more */
  function table(el, o = {}) {
    const cv = canvas(1, 1), g = cv.getContext('2d', { alpha: !!o.alpha }), T = { el, cv, g, W: 0, H: 0, D: 1, t: 0, rate: 1, things: [], buttons: [], dead: false }; cv.className = 'ptable'; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
    let raf = 0, last = 0, jobs = [], born = false, tick = 0;
    function size() { const W = el.clientWidth, H = el.clientHeight, D = dpr(); if (!W || !H || (W === T.W && H === T.H && D === T.D)) return false; Object.assign(T, { W, H, D }); cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = W + 'px'; cv.style.height = H + 'px'; if (o.size) o.size(T); T.place(); return true; }
    const eye = new ResizeObserver(() => { if (!T.dead && (size() || T.dirty)) T.paint(); }); eye.observe(el);      // a table that is laid in the middle of a picture is there in that same one, and not black until the next
    T.paint = () => { if (T.dead || !T.W) return; g.setTransform(T.D, 0, 0, T.D, 0, 0); if (o.back) o.back(g, T); else if (o.alpha) g.clearRect(0, 0, T.W, T.H); T.things.slice().sort((a, b) => (a.z || 0) - (b.z || 0)).forEach((q) => { if (q.hide) return; g.save(); q.draw(g, q, T); g.restore(); }); if (o.over) o.over(g, T); };
    function frame(now) {
      raf = 0; if (T.dead) return; if (born && !el.isConnected) { T.free(); return; } born = born || el.isConnected; if (size()) T.dirty = true; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016) * T.rate; last = now; T.t += dt; tick += dt;
      const run = jobs; jobs = []; const ended = []; for (const j of run) { j.t += dt * 1000; const p = Math.min(1, j.t / j.ms); if (j.fn) j.fn(j.ease ? j.ease(p) : p); if (p >= 1) ended.push(j); else jobs.push(j); }
      /* something that only breathes gets every second frame */
      const moving = T.moving = run.some((j) => j.fn); if (moving || T.dirty || (T.live && tick > 0.03) || (o.breathe && tick > 0.09)) { tick = 0; T.dirty = false; T.paint(); } if (ended.length) { T.place(); ended.forEach((j) => j.ok()); }
      if (raf) return; if (jobs.length || T.live || o.breathe || T.dirty) raf = clock.ask(frame); else last = 0;      // raf: somebody has called wake() while painting. Never two pictures at once, every one of them would order two more
    }
    T.wake = () => { T.dirty = true; if (!raf && !T.dead) raf = clock.ask(frame); };
    T.play = (ms, fn, ease) => new Promise((ok) => { if (T.dead) return; if (calm() && fn) ms = 1; jobs.push({ t: 0, ms: Math.max(1, ms), fn, ease, ok }); if (fn && !calm()) fn(ease ? ease(0) : 0); T.wake(); });
    T.wait = (ms) => T.play(ms); T.busy = () => jobs.length > 0;
    T.move = (q, to, ms, ease = outCubic) => { const from = {}; for (const k in to) from[k] = q[k] === undefined ? (k === 'k' ? 1 : 0) : q[k]; return T.play(ms, (p) => { for (const k in to) q[k] = lerp(from[k], to[k], p); }, ease); };
    T.add = (q) => { T.things.push(q); T.wake(); return q; }; T.remove = (q) => { T.things = T.things.filter((x) => x !== q); if (q.btn) { q.btn.remove(); T.buttons = T.buttons.filter((x) => x !== q); q.btn = null; } T.wake(); };
    /* buttons follow their things when those have come to rest */
    T.place = () => { for (const q of T.buttons) { const b = q.at, w = Math.max(44, b.w * (q.k || 1)), h = Math.max(44, b.h * (q.k || 1)), off = q.hide || b.off; q.btn.style.cssText = `left:${(q.x + (b.dx || 0) - w / 2).toFixed(1)}px;top:${(q.y + (b.dy || 0) - h / 2).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:rotate(${(q.rot || 0).toFixed(3)}rad);z-index:${10 + (q.z || 0) | 0};${off ? 'display:none' : ''}`; } };
    let hold = null; const spot = T.spot = (e) => { const K = BT.Skin, r = K.rect(el), f = K.spot(e); return [f.x - r.left, f.y - r.top]; };
    T.button = (q, b) => {
      if (q.btn) q.btn.remove(); q.at = b; const n = q.btn = document.createElement('button'); n.type = 'button'; n.className = 'pbtn ' + (b.cls || ''); n.setAttribute('aria-label', b.label || ''); if (b.id) n.dataset.id = b.id; if (b.first) n.setAttribute('data-first', ''); if (b.pressed !== undefined) n.setAttribute('aria-pressed', b.pressed);
      n.addEventListener('click', (e) => { if (hold === 'used') return; if (b.tap) b.tap(e); }); n.addEventListener('focus', () => { if (b.look) b.look(true); }); n.addEventListener('blur', () => { if (b.look) b.look(false); });
      n.addEventListener('pointerdown', (e) => { if (!e.isPrimary || (e.button && e.pointerType === 'mouse') || (hold && hold !== 'used')) return; const [x, y] = spot(e); hold = { q, b, x, y, id: e.pointerId, go: false, touch: e.pointerType !== 'mouse' }; if (b.press) b.press(x, y); if (b.long) { const z = hold; z.wait = setTimeout(() => { if (hold === z && !z.go && !T.dead && n.isConnected && b.long()) z.long = true; }, 380); } try { n.setPointerCapture(e.pointerId); } catch (err) { /* it is already up */ } });
      n.addEventListener('pointermove', (e) => { const z = hold; if (!z || z === 'used' || z.id !== e.pointerId) return; const [x, y] = spot(e); if (z.wait && Math.hypot(x - z.x, y - z.y) > 12) { clearTimeout(z.wait); z.wait = 0; } if (!z.go) { if (!b.drag || Math.hypot(x - z.x, y - z.y) < 9) return; if (b.grab && b.grab(z.x, z.y, z.touch) === false) { hold = null; return; } z.go = true; } b.drag(x, y, z.touch); T.wake(); });
      const up = (e) => { const z = hold; if (!z || z === 'used' || z.id !== e.pointerId) return; hold = null; clearTimeout(z.wait); if (b.release) b.release(); if (z.long) { hold = 'used'; setTimeout(() => { if (hold === 'used') hold = null; }, 350); } if (z.go) { hold = 'used'; setTimeout(() => { if (hold === 'used') hold = null; }, 60); const [x, y] = spot(e); if (b.drop) b.drop(x, y, e.type === 'pointercancel'); T.wake(); } }; n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up);
      el.append(n); if (!T.buttons.includes(q)) T.buttons.push(q); T.place(); return n;
    };
    T.unbutton = (q) => { if (q.btn) { q.btn.remove(); q.btn = null; } T.buttons = T.buttons.filter((x) => x !== q); };
    T.free = () => { if (T.dead) return; T.dead = true; if (raf) clock.drop(raf); eye.disconnect(); T.buttons.forEach((q) => { if (q.btn) q.btn.remove(); }); T.things.forEach((q) => { if (q.free) q.free(); }); T.things = []; T.buttons = []; if (o.free) o.free(); tables.delete(T); drop(cv); cv.remove(); };
    tables.add(T); size(); T.wake(); return T;
  }

  if (BT.Stage && BT.Stage.onTurn) BT.Stage.onTurn((v, was, lost) => { if (lost) stir(); });      // every table has come back empty
  Ink.onWiped(() => { ruler = null; });
  BT.Paper = { C, dpr, SIDE, KIND, TIME, pose, act, clock,
    paint, skin, make, strip, order, pad, build, outline, contour, rule, crease, poly, print, scrawl, punch, line, shape, at, oval,
    tape, STRAPS, spark, clip: clipOn, staple, ring: ringOf, doodle, DOODLE, pair, stamp, stamper, slap, bit, TAPE,
    sweep: () => shelf.sweep(), hand, handWidth, flow, ruler: () => { ruler = ruler || canvas(1, 1).getContext('2d'); return ruler; }, carve, carveWidth, WRITER, wood, planks, TEAL, rim: rimOf, drawRim, cast, lay, drawLaid, table };
})(window.BT = window.BT || {});

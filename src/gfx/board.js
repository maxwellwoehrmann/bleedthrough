/* BLEEDTHROUGH: BT.Board, the notebook page and everything that happens on it.

   Everything is drawn in page units: 0,0 is the middle of the page, 400 wide (BT.Stage). Marks and stamps are
   painted in a square of 100 units and scaled to the real one, so the art never depends on the size of the page.

   Board.open({rows, cols, subject, boss, cells, page, margin, trinkets, stickers})   a fresh page. margin: leave room for Compass
                                    squares. trinkets: ids the player owns, so their effects are painted ahead of time. stickers:
                                    [{id, r, c}], by default those of the run
   Board.sync(duel)                 snap to the truth: marks, stains, holes, covers, and the foe's plan
   Board.play(event) -> Promise     one rules event. Resolves when the next may start; the picture keeps moving
   Board.script(events)             a whole turn, before the first of it is played: long chains are told faster
   Board.timing(scoreEvent)         the beats of a tally, the hold, the breath and the slam, in seconds (the HUD counts along)
   Board.draw(g, t, dt)             the page. Call Board.over(g, t) after the opponent's hand (Fx.draw does it if you forget)
   Board.cell(r, c) Board.hit(x, y) page units, margin squares too
   Board.preview(R.preview(...)|null)   a finger rests there: an X in pencil, the paper gives, the page shows what is coming if you press
                                    there (R.threats), and a tag floats above the finger. Leaning on it for longer presses harder
   Board.queued(r, c) .queued(null) an X in pencil on a square that was tapped too early. It drops off if they take the square
   Board.deny(r, c)                 a tap that cannot count
   Board.targets(list|null) Board.pick(x0, y0, x1, y1)   legal gadget targets, and which one a tap or a swipe means
   Board.warm() -> bool             paints one more sprite ahead of time. draw() does this by itself while nothing moves
   Board.stick(id, r, c)            a sticker is slapped on this page. After that it is simply there, on every page
   Board.wear = 0..4                how much the day has been through: 1 cracked desk, 2 scorched edges, 3 smoke, 4 fire. Raised while a
                                    page lies open the room notices, set before Board.open it is just there. Board.desk(g): the
                                    cracks that run on under the strip, for whoever paints it
   Board.where()                    {x, y, w, h, top, bottom, line: {x, y}} in stage pixels: the paper, and the line that scores
   Board.thud(f)                    the whole book is dropped on the desk
   Board.onBreath(event, seconds)   called when everything holds still before the biggest blow of a turn
   Board.onThrob()                  called on every beat of the red lines, about once a second, while their coming turn is lethal. Board.throb 0..1
   Board.run                        the run R.threats and R.soaked are asked about. BT.Game.run if nobody sets it
   Board.speed 1, 2 or 4            Board.sound = false to keep it quiet
   Board.follow = true; Hud.on.entry = Board.entry; Hud.on.slam = Board.slam   the HUD leads the count, the page hits with it.
        Then play a score with Promise.all([Board.play(e), Hud.play(e)]). Left false, the page keeps its own time.

   How it is put together: paper + soaked stains + grid are composited into one picture that is only touched when a
   stain changes. A frame is that picture, up to 25 mark sprites, and whatever is moving. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage;
  const { TAU, INK, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, sample, normals, form, blot, brush, feather, hatch, spatter, bristles, merge, canvas, inkEdge } = Ink;

  const BLUE = '#1729b4', BLUE_D = '#0b1470', BLUE_L = '#4058ea', RED = '#d3231b', RED_D = '#8d0f10', RED_L = '#ff5a41';
  const SHEET = '#f7f1e3', LIGHT = '#fffaf0', PENCIL = '#4a423e';
  const W = 400, TILT = Stage.TILT, PAD = 26;
  /* docs/ART.md, used until the subject's own scene is loaded */
  const WORLDS = {
    myth: '#120c14 #0d6a72 #df3d1c #ffc914 #f9ebd0', history: '#101426 #1f3fa8 #c8102e #f2b632 #f6ead2', biology: '#0d1410 #1f7a3a #ff4f8b #c7e02b #f3f0d0',
    physics: '#0f0d1c #3a2c9e #e5261f #7fe0b5 #f1efe6', chemistry: '#0e1210 #6a2bb0 #ff7a1a #8be01f #eef7cf', math: '#150a10 #7d0f22 #b79ae8 #f7d774 #f3ead8',
    art: '#16100a #1f55d6 #e0288a #d9a520 #f5e6c4', music: '#120b1c #4d1f6b #e8322e #e3a21a #f7efdc', gym: '#17100c #1668c9 #f26a1b #ffd91f #fdf3e1',
    lunch: '#1a0f0c #3f7f6b #cc2a1a #e8b21a #f4ecd0', geography: '#0b1418 #0f7fa8 #d4652f #5fa845 #f3e2b8', astronomy: '#07060f #5a2fd0 #ff3fa0 #ffe28a #dff3ff',
    literature: '#0d0d12 #2c2f78 #b3122c #ff9a2b #efe6d0', drama: '#140609 #a50f2d #ff8fa0 #d8f24a #faf3e3', computers: '#05070f #0a3cff #ff2f6a #35f28a #eef4ff',
    principal: '#0c0c0c #5d6f68 #d3231b #e7c58a #f0eee2',
  };
  /* the class is ink on paper: every world colour turns back into one of the two */
  const CLASS = { ink: INK, deep: INK, hot: INK, accent: LIGHT, pale: LIGHT, world: false };
  function world(subject) {
    const sc = BT.Scenes && BT.Scenes[subject];
    if (sc && sc.palette) return Object.assign({ world: true }, sc.palette);
    const [ink, deep, hot, accent, pale] = (WORLDS[subject] || WORLDS.myth).split(' ');
    return { ink, deep, hot, accent, pale, world: true };
  }

  // ================================================================ time
  /* Board time runs at Board.speed. Everything is scheduled on it, so a fast-forwarded page stays in step. */
  const clock = {
    t: 0, q: [],
    at(t, fn) { this.q.push({ t, fn }); },
    in(s, fn) { this.q.push({ t: this.t + s, fn }); },
    wait(s) { return s <= 0 ? Promise.resolve() : new Promise((ok) => this.q.push({ t: this.t + s, fn: ok, wait: true })); },
    drop() { const q = this.q; this.q = []; q.forEach((e) => { if (e.wait) e.fn(); }); },     // forget the show, but leave nobody waiting
    tick(dt) {
      this.t += dt;
      if (!this.q.length) return;
      const due = this.q.filter((e) => e.t <= this.t);
      if (!due.length) return;
      this.q = this.q.filter((e) => e.t > this.t);
      due.sort((a, b) => a.t - b.t).forEach((e) => e.fn());
    },
  };
  const sfx = (id, o) => { if (Board.sound && BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
  const Fx = () => BT.Fx || null;

  // ================================================================ the ruled square
  let S = null, frameNo = 0, overNo = -1;                    // the open page, and the frame being drawn
  const key = (r, c) => (r + 1) * 20 + c + 1;
  const spotHash = (r, c) => Math.abs(Math.imul(r * 7 + c * 13 + (S ? S.seed : 0) + 11, 2654435761) >>> 3);

  function measure(rows, cols, roomy) {
    const H = rows > cols ? 470 : 400, m = roomy ? { l: 50, r: 46, t: 46, b: 46 } : { l: 32, r: 9, t: 20, b: 17 };
    const cell = Math.min((W - m.l - m.r) / cols, (H - m.t - m.b) / rows);
    return { H, cell, roomy, x0: -W / 2 + m.l + (W - m.l - m.r - cell * cols) / 2, y0: -H / 2 + m.t + (H - m.t - m.b - cell * rows) / 2 };
  }
  function cell(r, c) {
    const { x0, y0, cell: k, roomy } = S.geo, d = roomy ? 42 : 30, along = (i, n, o) => (i < 0 ? o - d / 2 - 1 : i >= n ? o + n * k + d / 2 + 1 : o + (i + 0.5) * k);
    const margin = r < 0 || c < 0 || r >= S.rows || c >= S.cols;
    return { x: along(c, S.cols, x0), y: along(r, S.rows, y0), size: margin ? d * 1.12 : k };
  }
  function hit(x, y) {
    if (!S) return null;
    const { x0, y0, cell: k } = S.geo;
    let r = Math.floor((y - y0) / k), c = Math.floor((x - x0) / k);
    const inside = r >= 0 && c >= 0 && r < S.rows && c < S.cols;
    if (inside) return { r, c };
    const ring = S.targets && S.targets.some((q) => outside(q) || (q.from && (outside(q.from) || outside(q.to)))), reach = ring ? 74 : 8;   // a thumb is wider than the margin
    const dx = Math.max(x0 - x, x - x0 - k * S.cols, 0), dy = Math.max(y0 - y, y - y0 - k * S.rows, 0);
    if (dx > reach || dy > reach) return null;
    if (!ring) return { r: clamp(r, 0, S.rows - 1), c: clamp(c, 0, S.cols - 1) };
    r = clamp(r, -1, S.rows); c = clamp(c, -1, S.cols);
    return { r, c };
  }
  const outside = (q) => q.r !== undefined && (q.r < 0 || q.c < 0 || q.r >= S.rows || q.c >= S.cols);

  // ================================================================ stains
  /* The signature, and it has to be read in one glance, by anybody. A square is DRY. Or it is DAMP: something has soaked in, and one more hit is not enough. That is a thin pale wash with
     the hard line every puddle leaves when it dries, and one line more for every time it has dried again. Or it is SOAKED, and the next hit brings an X up: a deep dark pool that has run into
     the fibres, heaviest at its rim, and one sliver of light lies on it, because it is still wet. The X that comes up takes the pool with it. Which is which only the rules know (`look`).
     A picture is layers, multiplied onto each other and onto the paper: three washes that have dried and a pool, each in three kinds, eight ways up. All of it is sums, done once per session. */
  const Stain = (() => {
    const N = 288, SPAN = 1.72, VARS = 3, POOL = 3, M = 132, SEEP = 168;             // sprite pixels, squares across, kinds, the layer that is still wet, the masks, the X on the back
    const FRONT = [9, 17, 25, 33, 41, 49, 58, 74];           // the front of the water, eight moments of it, shared by every bloom
    let masks = [], pot = null; const pool = [], seeps = [], kinds = Array.from({ length: VARS }, () => ({ layer: [], mix: new Map() }));

    /* All that is wet, as numbers. Half a second of sums on a phone, so somebody else does them while the poster is on (`away`). That is why this uses nothing from outside: it is sent
       there as text. Whoever cannot wait does it here */
    function brew(N, SPAN, M, FRONT, SEEP) {
      const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
      const h1 = (n) => { n = Math.imul(n ^ n >>> 13, 0x5bd1e995); n ^= n >>> 15; return ((Math.imul(n, 0x27d4eb2d) >>> 0) / 4294967296) * 2 - 1; };
      const rnd = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); return f; };
      const T = new Float32Array(65536), TONE = new Uint32Array(1024);
      {                                                      // tileable value noise, looked up instead of computed
        const L = new Float32Array(1024), R = rnd(4242);
        for (let i = 0; i < 1024; i++) L[i] = R() * 2 - 1;
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
          const i = x >> 3, j = y >> 3, f = (x & 7) / 8, g = (y & 7) / 8, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), i2 = (i + 1) & 31, j2 = (j + 1) & 31;
          T[y * 256 + x] = lerp(lerp(L[j * 32 + i], L[j * 32 + i2], a), lerp(L[j2 * 32 + i], L[j2 * 32 + i2], a), b);
        }
        for (let i = 0; i < 1024; i++) { const v = i / 400; TONE[i] = (255 << 24 | 255 * Math.exp(-0.27 * v - 0.26 * v * v) << 16 | 255 * Math.exp(-1.95 * v) << 8 | 255 * Math.exp(-2.65 * v)) >>> 0; }      // so much ink, what is left of white: ultramarine, as it lies in memory
      }
      function n2(x, y) {
        const i = x | 0, j = y | 0, f = x - i, g = y - j, a = (j & 255) << 8, b = ((j + 1) & 255) << 8, p = i & 255, q = (i + 1) & 255;
        const s = T[a + p] + (T[a + q] - T[a + p]) * f;
        return s + (T[b + p] + (T[b + q] - T[b + p]) * f - s) * g;
      }
      /* once round a stain: n bumps, and the last one meets the first */
      const round = (k, n, s) => { const x = k / 1024 * n, i = Math.floor(x), f = x - i, a = h1(i * 7919 + s * 104729), b = h1((i + 1) % n * 7919 + s * 104729); return a + (b - a) * f * f * (3 - 2 * f); }, up = (v, e) => (v > 0 ? Math.pow(v, e) : 0);
      const around = (f) => { const a = new Float32Array(1024); for (let k = 0; k < 1024; k++) a[k] = f(k); return a; };
      /* which way a point lies, 0..1023 once round: good to half a step, and five times as quick as the real thing */
      const way = (y, x) => { const X = x < 0 ? -x : x, Y = y < 0 ? -y : y, a = X > Y ? Y / X : X ? X / Y : 0, k = a * (0.99535 + a * a * (-0.28869 + a * a * 0.07934)) * 162.97; const q = X > Y ? k : 256 - k; return x < 0 ? (y < 0 ? 512 + q : 512 - q) : y < 0 ? 1024 - q : q; };
      const far = (ax, ay, sq) => { const r = ax * ax + ay * ay, t = ax * ay / (r || 1); return Math.sqrt(r) * (1 - sq * 4 * t * t); }, hump = (x) => { x = 1 + x * x; return 1 / (x * x); };      // how far out it is, on the way from round (sq 0) to square (0.11). A bell
      /* one layer: a wash that dried (j 0..2) or the pool (3). f is how far inside the edge a point is, in hundredths of a square, and nothing but the edge takes any working out */
      function layer(v, j) {
        const u = SPAN * 100 / N, wet = j === 3, sd = v * 131 + j * 37 + 7, R = rnd(sd), rad = (wet ? 43 : [43, 38, 47][j]) + R.range(-1.5, 1.5), off = wet ? 3 : 5, ox = R.range(-off, off), oy = R.range(-off, off), o = 300 + v * 61 + j * 23, S = new Uint32Array(N * N);
        const ink = [0.095, 0.085, 0.09][j], rim = [0.25, 0.4, 0.5][j], out = rad + (wet ? 26 : 34), deep = (rad - 27) / 1.35, sq = wet ? 0.055 : 0.11;
        const run = wet ? around((k) => 4.5 * round(k, 9, sd + 5) + 6 * up(round(k, 132, sd + 8), 2) + 10 * up(round(k, 57, sd + 11), 4) + 3.6 * up(round(k, 290, sd + 21), 1.5))      // fingers, and hairs where it ran along a fibre
          : around((k) => 11 * Math.pow(Math.abs(round(k, 32, sd)), 3) + (9 + 4 * j) * up(round(k, 57, sd + 8), 4) + 6 * round(k, 14, sd + 5));
        for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
          const X = (x + 0.5) * u - SPAN * 50, Y = (y + 0.5) * u - SPAN * 50, px = X - ox, py = Y - oy, ax = px < 0 ? -px : px, ay = py < 0 ? -py : py; if (ax > out || ay > out) continue;
          const dd = ax < deep && ay < deep ? 0 : far(ax, ay, sq); if (dd > out) continue;
          const cloud = n2(X * 0.22 + o, Y * 0.22 + o), rough = wet ? 1 + 0.09 * n2(X * 5.8 + 700, Y * 5.8 + 700) + 0.07 * n2(X * 1.8 + 900, Y * 9 + 900) : 1 + 0.3 * n2(X * 5.8 + 700, Y * 5.8 + 700) + 0.2 * n2(X * 1.8 + 900, Y * 9 + 900), body = wet ? 0.78 + 0.24 * cloud : ink * (0.9 + 0.5 * cloud); let d = 0;
          if (!dd) d = body * rough;
          else {
            const slow = n2(X * 0.43 + o, Y * 0.43 + o), mid = n2(X * 1.44 + o, Y * 1.44 + 9), fine = n2(X * 4.3 + 90, Y * 4.3 + o);
            if (wet) {
              const h = run[way(py, px) + slow * 9 & 1023], e = h + slow * 7.5 + mid * 3.6, f = rad - dd + (e < 0 ? e * 0.55 : e) + fine * 1.7, w = rad + 6 - dd + h * 0.5 + slow * 8 + mid * 3.6 + fine;      // the ink, and the water that got ahead of it
              if (w > -1) d = smooth(-0.8, 1.2, w) * (0.07 + 0.17 * hump((w - 1.6) / 2.2));
              if (f > -1) { const t = f < 18 ? 1 - (f > 0 ? f : 0) / 18 : 0; d += smooth(-0.9, 1.2, f) * (body + 0.72 * hump((f - 2.6) / 3.9) + 0.26 * t * t) * rough; }
            } else {
              const f = rad - dd + run[way(py, px) & 1023] + slow * 7 + mid * 4.2 + fine * 2, t = f < 16 ? 1 - (f > 0 ? f : 0) / 16 : 0;
              if (f > -1) d = smooth(-0.8, 1.2, f) * (body + rim * hump((f - 1.7) / 2.4) + ink * 0.7 * t * t) * rough;
            }
          }
          if (d > 0.004) S[i] = TONE[d > 2.55 ? 1023 : d * 400 | 0];
        }
        return new Uint8ClampedArray(S.buffer);
      }
      function front(i) {
        const k = SPAN * 100 / M, d = new Uint8ClampedArray(M * M * 4), sd = 900, o = 330, rad = FRONT[i], reach = 0.5 + 0.7 * Math.sin(i / 7 * Math.PI), run = around((k) => 11 * Math.pow(Math.abs(round(k, 32, sd)), 3) + 26 * reach * up(round(k, 57, sd + 8), 4) + 7 * round(k, 14, sd + 5));
        for (let y = 0, j = 3; y < M; y++) for (let x = 0; x < M; x++, j += 4) { const X = (x + 0.5) * k - SPAN * 50, Y = (y + 0.5) * k - SPAN * 50, dd = far(Math.abs(X), Math.abs(Y), 0.11); if (dd < rad + 44) d[j] = 255 * clamp((rad - dd + run[way(Y, X) & 1023] + n2(X * 0.45 + o, Y * 0.45 + o) * 8 + n2(X * 1.47 + o, Y * 1.47 + 9) * 4.6 + n2(X * 4.3 + 90, Y * 4.3 + o) * 2.2) / 2 + 0.5); }
        return d;
      }
      /* an X on the other side of the paper, as far as it shows: a wash in the shape of the two strokes, with the line and the wicks of every other stain. dark: it comes up through a pool,
         and there it has to be the lighter one */
      function seep(dark) {
        const d = new Uint8ClampedArray(SEEP * SEEP * 4), o = 340, col = dark ? [166, 182, 255] : [23, 38, 172], off = (x, y, ax, ay, bx, by) => { const ux = bx - ax, uy = by - ay, k = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)); return Math.hypot(x - ax - ux * k, y - ay - uy * k); };
        for (let y = 0, j = 0; y < SEEP; y++) for (let x = 0; x < SEEP; x++, j += 4) {
          const X = (x + 0.5) * 112 / SEEP - 56, Y = (y + 0.5) * 112 / SEEP - 56, f = 9.5 - Math.min(off(X, Y, -27, -29, 28, 30), off(X, Y, 29, -30, -29, 30)) + n2(X * 0.4 + o, Y * 0.4 + o) * 5.5 + n2(X * 1.3 + o, Y * 1.3 + 9) * 4 + n2(X * 4.3 + 90, Y * 4.3 + o) * 2; if (f < -1) continue;
          const rim = Math.exp(-(f - 2) * (f - 2) / 5); d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255 * clamp(smooth(-1, 2.4, f) * (0.5 + rim * 0.34 + 0.16 * n2(X * 0.3 + o, Y * 0.3 + o) + 0.1 * n2(X * 5.8 + 700, Y * 5.8 + 700)));
        }
        return d;
      }
      return { layer, front, seep };
    }
    const here = () => pot || (pot = brew(N, SPAN, M, FRONT, SEEP)), onto = (d, n) => { const c = canvas(n, n); c.getContext('2d').putImageData(new ImageData(d, n, n), 0, 0); return c; };
    const hang = { layer([v, j], d) { const w = kinds[v].layer; w[j] = w[j] || onto(d, N); }, front(i, d) { masks[i] = masks[i] || onto(d, M); }, seep(i, d) { seeps[i] = seeps[i] || onto(d, SEEP); } };
    /* somebody else does the sums, a picture at a time, what is needed first comes first, and goes home when there is nothing left to do */
    let helper = null, busy = false;
    function away() {
      if (helper || pot || !window.Worker || !window.URL || !URL.createObjectURL) return; const list = []; for (const j of [POOL, 0]) for (let v = 0; v < VARS; v++) list.push(['layer', [v, j]]); FRONT.forEach((_, i) => list.push(['front', i])); list.push(['seep', 1], ['seep', 0]); for (const j of [1, 2]) for (let v = 0; v < VARS; v++) list.push(['layer', [v, j]]);
      const work = (list, pot) => { const next = () => { const job = list.shift(); if (!job) { postMessage(null); return; } const [what, i] = job, out = what === 'layer' ? pot.layer(i[0], i[1]) : pot[what](i); postMessage([what, i, out], [out.buffer]); setTimeout(next, 0); }; next(); };
      try { const url = URL.createObjectURL(new Blob([`(${work})(${JSON.stringify(list)}, (${brew})(${N}, ${SPAN}, ${M}, ${JSON.stringify(FRONT)}, ${SEEP}));`], { type: 'text/javascript' })); helper = new Worker(url); busy = true; const home = () => { busy = false; helper.terminate(); URL.revokeObjectURL(url); }; helper.onmessage = ({ data }) => { if (data) hang[data[0]](data[1], data[2]); else home(); }; helper.onerror = (e) => { if (e.preventDefault) e.preventDefault(); home(); }; } catch (e) { helper = {}; }
    }
    if (window.Worker && window.setTimeout) setTimeout(away, 1500);      // the poster comes first
    /* a layer has to be there. If somebody is still on his way with it, whoever is only passing by (soon) does without; what is there to stay is done here */
    const need = (v, j, soon) => { const w = kinds[v].layer; if (!w[j] && !(soon && busy)) hang.layer([v, j], here().layer(v, j)); return w[j]; };
    /* k washes, and a pool or none, in one picture: a square is one picture on the page, however much lies there */
    function mixed(v, k, q) {
      const id = k + (q ? 4 : 0), kind = kinds[v]; if (id < 2 || id === 4) return need(v, q ? POOL : 0); let c = kind.mix.get(id); if (c) return c;
      c = canvas(N, N); const g = c.getContext('2d'); g.drawImage(need(v, 0), 0, 0); g.globalCompositeOperation = 'multiply'; for (let j = 1; j < k; j++) g.drawImage(need(v, j), 0, 0); if (q) g.drawImage(need(v, POOL), 0, 0); kind.mix.set(id, c); return c;
    }
    const front = (i) => { for (let k = 0; busy && k < 8; k++) { const j = i - k >= 0 && masks[i - k] ? i - k : masks[i + k] ? i + k : -1; if (j >= 0) return masks[j]; } if (!masks[i]) hang.front(i, here().front(i)); return masks[i]; };
    const pose = (h) => ({ v: h % VARS, turn: (h >> 3) & 3, flip: (h >> 5) & 1 });
    function place(g, x, y, size, h, img) {                  // one of eight ways up
      const p = pose(h), s = size * SPAN;
      g.save(); g.translate(x, y); if (p.turn) g.rotate(p.turn * Math.PI / 2); if (p.flip) g.scale(-1, 1);
      g.drawImage(img, -s / 2, -s / 2, s, s); g.restore();
    }
    /* What n layers look like. q: a pool, the square is soaked (R.soaked: the next blow brings an X up). k: so often has it dried, because the ink went up with an X or was not enough yet.
       edge: how much of a white rim a mark needs on it, see Mark.paint. Not every day is the same: a kit can change the rule */
    let rule = '', looks = null, asked = -1, day = null;
    function look(n) {
      const run = theRun(); if (asked !== frameNo || day !== run || !looks) {
        asked = frameNo; day = run; const R = BT.Rules, able = R && R.soaked, max = able ? R.TUNING.stainMax : 9, id = able ? [R.bleedEvery(run), R.soak(run), max].join() : '-';
        if (id !== rule) { rule = id; looks = [{ k: 0, q: false, edge: 0 }]; for (let i = 1, k = 0; i <= max; i++) { const q = able ? R.soaked(run, i) : i % 3 > 0; if (!q) k = Math.min(3, k + 1); looks.push({ k, q, edge: q ? 2 : k > 1 ? 1 : 0 }); } }
      }
      return looks[n] || looks[n > 0 ? looks.length - 1 : 0];
    }
    /* the light on a pool: one hard cut, always from the same side, where an X leaves room for it */
    const GLINT = [[-13, -26.5, -5, -34.5, 11, -32, -2, -30, -13, -26.5], [-11, -29, -1, -35.4, 12, -30, 1, -31, -11, -29], [-14, -25.5, -7, -34, 8, -33.4, -4, -30.4, -14, -25.5]];
    return {
      SPAN, N, POOL, SEEP: 1.12, look,
      seep(dark) { const i = dark ? 1 : 0; if (!seeps[i]) hang.seep(i, here().seep(i)); return seeps[i]; },
      /* everything that lies on a square, multiplied onto whatever is there */
      soaked(g, x, y, size, n, h) { const l = look(n); if (l.k || l.q) place(g, x, y, size, h, mixed(pose(h).v, l.k, l.q)); },
      wet(g, x, y, size, h) { place(g, x, y, size, h, need(pose(h).v, POOL)); },
      glint(g, x, y, size, h) { const s = size / 100, q = GLINT[h % 3], a = (i) => x + q[i] * s, b = (i) => y + q[i] * s; g.fillStyle = LIGHT; g.beginPath(); g.moveTo(a(0), b(1)); g.quadraticCurveTo(a(2), b(3), a(4), b(5)); g.quadraticCurveTo(a(6), b(7), a(8), b(9)); g.fill(); },
      /* layer j on its way out from the middle, k 0..1. Each bloom keeps its own picture b and re-cuts it every other
         frame: the front moves fast enough that nobody can tell, and a phone only does half the work */
      pour(g, x, y, size, j, h, k, b) {
        const img = need(pose(h).v, j, true); if (!img) return;
        if (k >= 0.995) return place(g, x, y, size, h, img);
        b.pic = b.pic || {}; let c = b.pic[j], fresh = !c;
        if (!c) c = b.pic[j] = pool.pop() || canvas(N, N);
        if (fresh || (frameNo + Math.round(x)) & 1) {
          const w = c.getContext('2d'), rad = lerp(FRONT[0] * 0.5, FRONT[7], k);
          let i = 0; while (i < 7 && FRONT[i + 1] <= rad) i++;
          const s = N * rad / FRONT[i];
          w.globalCompositeOperation = 'copy'; w.drawImage(front(i), N / 2 - s / 2, N / 2 - s / 2, s, s);
          w.globalCompositeOperation = 'source-in'; w.drawImage(img, 0, 0);
        }
        place(g, x, y, size, h, c);
        if (k < 0.6) { g.globalAlpha = 1 - k / 0.6; place(g, x, y, size, h, c); g.globalAlpha = 1; }     // wet is darker than dry
      },
      done(b) { if (b.pic) Object.values(b.pic).forEach((c) => { if (pool.length < 24) pool.push(c); }); b.pic = null; },
      /* one picture per call until everything is painted, so it never costs a frame anyone notices */
      warm() {
        if (busy) return false; for (const j of [POOL, 0, 1, 2]) for (let v = 0; v < VARS; v++) if (!kinds[v].layer[j]) { need(v, j); return true; } for (const i of [1, 0]) if (!seeps[i]) { this.seep(i); return true; }
        for (const [k, q] of [[1, true], [3, false], [2, true], [2, false]]) for (let v = 0; v < VARS; v++) if (!kinds[v].mix.has(k + (q ? 4 : 0))) { mixed(v, k, q); return true; } return false;
      },
    };
  })();

  // ================================================================ marks
  /* Strokes are kept as geometry, so the live stroke and the dried mark are the same drawing. */
  const Mark = (() => {
    const BOX = 150, lines = new Map(), sprites = new Map(), leads = new Map();
    let px = 0, count = 0;

    function ribbon(str, seed) {
      const q = sample(Ink.pts(str), false, 2), N = normals(q, false), n = q.length, L = new Float32Array(n * 2), R = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const w = q[i][2] * 0.5, e = Math.min(1, w * 0.3), a = w + e * (noise1(i * 0.19, seed) * 1.5 + noise1(i * 0.8, seed + 9) * 0.3), b = w + e * (noise1(i * 0.19, seed + 40) * 1.5 + noise1(i * 0.8, seed + 49) * 0.3);
        L[i * 2] = q[i][0] + N[i][0] * a; L[i * 2 + 1] = q[i][1] + N[i][1] * a; R[i * 2] = q[i][0] - N[i][0] * b; R[i * 2 + 1] = q[i][1] - N[i][1] * b;
      }
      return { q, N, n, L, R };
    }
    /* the first k of a stroke, with a round wet tip */
    function trace(g, s, k = 1, a0 = 0) {
      const a = Math.floor(a0 * (s.n - 1)), e = Math.max(a + 1, Math.round(k * (s.n - 1)));
      g.moveTo(s.L[a * 2], s.L[a * 2 + 1]);
      for (let i = a + 1; i <= e; i++) g.lineTo(s.L[i * 2], s.L[i * 2 + 1]);
      if (k < 1) { const p = s.q[e], N = s.N[e], w = p[2] * 0.55; g.quadraticCurveTo(p[0] + N[0] * w - N[1] * w * 1.8, p[1] + N[1] * w + N[0] * w * 1.8, s.R[e * 2], s.R[e * 2 + 1]); }
      for (let i = e; i >= a; i--) g.lineTo(s.R[i * 2], s.R[i * 2 + 1]);
      g.closePath();
    }
    const VX = 7, VO = 5;
    function strokes(who, v, fat) {                          // fat: somebody leaned on the pen
      const id = who + v + (fat ? 'f' : '');
      let s = lines.get(id);
      if (s) return s;
      const R = rnd(v * 31 + (who === 'X' ? 40 : 60)), j = (a) => R.range(-a, a).toFixed(1), p = (x, y, w, a = 2.5) => `${x + +j(a)},${y + +j(a)},${fat ? w * 1.26 : w} `;
      s = who === 'X'
        ? [ribbon(p(-33, -34, 10) + p(-27, -27, 17.5) + p(-8, -7, 12.5) + p(13, 14, 15) + p(31, 33, 10.5, 3.5) + p(38, 40, 1.5, 3), v * 5 + 1), ribbon(p(34, -36, 6, 3.5) + p(27, -29, 18) + p(4, -2, 13) + p(-17, 20, 16) + p(-33, 35, 10.5) + p(-42, 44, 1.5, 3), v * 5 + 2)]
        : [ribbon(p(9, -34, 6, 2) + p(-14, -33, 14, 2) + p(-34, -11, 11.5) + p(-31, 18, 15) + p(-8, 34, 11.5) + p(20, 29, 14) + p(35, 6, 11) + p(29, -20, 13) + p(7, -36, 9) + p(-15, -39, 1.5, 3), v * 5 + 3)];
      lines.set(id, s);
      return s;
    }
    const pathOf = (list) => { const p = new Path2D(); list.forEach((s) => trace(p, s)); return p; };

    /* flat gouache over a groove in the paper: lit lower lip, dark edge, one hard cut of light */
    function body(g, list, col, dark, light, edge, seed) {
      const all = pathOf(list); g.lineJoin = 'round';
      if (edge) { g.save(); g.translate(1, 1.4); g.strokeStyle = LIGHT; g.lineWidth = edge * 2; g.stroke(all); g.restore(); g.stroke(all); }
      else { g.save(); g.translate(1.8, 2.3); g.fillStyle = LIGHT; g.fill(all); g.translate(-3.2, -3.8); g.fillStyle = 'rgba(20,16,30,.3)'; g.fill(all); g.restore(); }
      list.forEach((s, i) => {
        const one = pathOf([s]);
        g.save(); g.clip(one); g.fillStyle = col; g.fill(one); g.strokeStyle = dark; g.lineWidth = 4.2; g.stroke(one);
        g.fillStyle = light; cut(g, s, 0.1, 0.72, i ? 0.42 : 0.42, 0.24, seed + i);
        g.fillStyle = SHEET; const R = rnd(seed * 3 + i);                                   // the brush running dry
        for (let k = 0; k < 5; k++) cut(g, s, R.range(0.55, 0.72), R.range(0.84, 0.99), R.range(-0.8, 0.8), R.range(0.05, 0.12), seed + k + 5);
        g.restore();
      });
    }
    /* a sliver running along the stroke: from a to b, at side -1..1, with a share of its width */
    function cut(g, s, a, b, side, share, seed) {
      const i0 = Math.floor(a * (s.n - 1)), i1 = Math.floor(b * (s.n - 1)), m = i1 - i0; if (m < 2) return;
      const at = (i, d) => { const w = s.q[i][2] * 0.5, u = (i - i0) / m, k = side * w + d * share * w * Math.sin(Math.PI * clamp(u, 0.03, 0.97)) * (1 + 0.4 * noise1(i * 0.5, seed)); return [s.q[i][0] - s.N[i][0] * k, s.q[i][1] - s.N[i][1] * k]; };
      g.beginPath(); for (let i = i0; i <= i1; i++) g.lineTo(...at(i, 1)); for (let i = i1; i >= i0; i--) g.lineTo(...at(i, -1)); g.fill();
    }
    function stripes(g, s) {                                 // candy cane, in the player's blue so nobody has to wonder whose it is
      const one = pathOf([s]);
      g.save(); g.clip(one); g.fillStyle = LIGHT; g.fill(one); g.fillStyle = BLUE;
      for (let i = 2; i < s.n - 3; i += 7) { const p = s.q[i], q = s.q[Math.min(s.n - 1, i + 3)], n = s.N[i], w = 12; g.beginPath(); g.moveTo(p[0] + n[0] * w - n[1] * 5, p[1] + n[1] * w + n[0] * 5); g.lineTo(q[0] + n[0] * w - n[1] * 5, q[1] + n[1] * w + n[0] * 5); g.lineTo(q[0] - n[0] * w + n[1] * 5, q[1] - n[1] * w - n[0] * 5); g.lineTo(p[0] - n[0] * w + n[1] * 5, p[1] - n[1] * w - n[0] * 5); g.fill(); }
      g.strokeStyle = BLUE_D; g.lineWidth = 5; g.stroke(one); g.restore();
    }
    const F = (s, w, o) => form(s, Object.assign({ w: w || [1.4, 3.4], step: 3, rough: 0.4 }, o));

    const EXTRA = {                                          // what rides on a mark, drawn over (or under) it
      star(g, P) {
        const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + 0.12 + i * TAU / 10, r = i % 2 ? 9 : 21; q.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}!`); }
        const f = F(q.join(' '), [2, 5]); f.draw(g, P.accent, P.ink); f.within(g, (h) => { h.fillStyle = P.world ? P.pale : '#cfc6b2'; h.beginPath(); h.moveTo(-3, -22); h.lineTo(-22, -5); h.lineTo(-13, 0); h.lineTo(0, 0); h.fill(); });
      },
      lam(g) {                                               // a plastic sleeve: outline, two hard glares, a sealed edge
        const f = F('-45,-45! 46,-46! 45,46! -46,45!', [0.9, 2.2], { rough: 0.25 });
        g.save(); f.out.fill(g, INK); f.inn.clip(g); g.fillStyle = '#dfe6f2'; g.fillRect(-60, -60, 120, 120); g.fillStyle = LIGHT; g.beginPath(); g.moveTo(-50, 2); g.lineTo(4, -52); g.lineTo(30, -52); g.lineTo(-50, 28); g.fill(); g.beginPath(); g.moveTo(-50, 40); g.lineTo(42, -52); g.lineTo(48, -50); g.lineTo(-50, 49); g.fill(); g.restore();
      },
      glare(g) { g.fillStyle = LIGHT; for (const [a, b, w] of [[-44, 44, 3], [-10, 46, 5]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(a + 14, b - 14); g.lineTo(a + 14 + w, b - 14); g.lineTo(a + w, b); g.fill(); } },
      root(g, P) {
        for (const s of ['-34,34,8 -44,40,5 -40,48,3 -52,50,.8', '-34,34,6 -30,46,4 -36,54,.8', '32,34,8 42,38,5 41,48,3 52,52,.8', '32,34,6 27,45,4 32,54,.8', '0,3,5 6,20,4 -3,32,3 3,46,.8']) brush(s, { rough: 0.6, step: 3 }).fill(g, P.ink);
        for (const [x, y, a] of [[-38, -34, -2.4], [37, -36, -0.8], [4, 24, 0.5], [-44, 41, 2.6]]) { g.save(); g.translate(x, y); g.rotate(a); const l = F('0,0! 7,-7 19,-5 25,0! 18,6 7,6', [0.8, 2.6]); l.draw(g, P.world ? P.accent : LIGHT, P.ink); brush('3,0,.4 12,0,1.6 22,0,.4', { step: 3 }).fill(g, P.ink); g.restore(); }
      },
      volatile(g, P) {
        for (const [x, y, r] of [[-20, -30, 7], [14, -34, 4.5], [30, -12, 6], [-32, 10, 5], [6, 6, 7.5], [22, 30, 5], [-14, 34, 4], [38, 18, 3]]) { const f = F(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, [1, 2.4]); f.draw(g, LIGHT, P.ink); g.fillStyle = P.world ? P.accent : INK; g.beginPath(); g.arc(x + r * 0.2, y + r * 0.25, r * 0.45, 0, TAU); g.fill(); }
      },
      sandal() {},                                           // its wings are alive, see draw()
      mouse(g) {
        brush('26,28,7 44,32,5 48,18,3.6 56,12,.8', { rough: 0.4, step: 3 }).fill(g, RED_D);
        for (const d of [-1, 1]) { const e = F(`${d * 22 - 13},-36 ${d * 22},-50 ${d * 22 + 13},-37 ${d * 22},-24`, [1.4, 3.6]); e.draw(g, RED, RED_D); F(`${d * 22 - 6},-36 ${d * 22},-43 ${d * 22 + 7},-36 ${d * 22},-29`, [0, 0]).draw(g, '#ffc4b4', '#ffc4b4'); }
        for (const d of [-1, 1]) { g.fillStyle = INK; g.beginPath(); g.ellipse(d * 10, -6, 3.6, 5.4, 0, 0, TAU); g.fill(); g.fillStyle = LIGHT; g.beginPath(); g.arc(d * 10 - 1, -8, 1.5, 0, TAU); g.fill(); for (const y of [4, 10]) brush(`${d * 8},${y + 1},1.8 ${d * 26},${y + (y - 7) * 0.8},.5`, { step: 4 }).fill(g, INK); }
        blot('-5,3 0,1 5,3 0,9', { step: 2 }).fill(g, INK);
      },
      apple(g) {
        brush('2,-34,7 5,-46,5 12,-53,6', { rough: 0.4, step: 3 }).fill(g, INK);
        const l = F('8,-44! 18,-56 34,-54 40,-46! 28,-38 16,-38', [1.2, 3.6]); l.draw(g, LIGHT, INK); brush('12,-45,.5 24,-47,2 36,-47,.5', { step: 3 }).fill(g, INK);
        brush('-24,-14,1 -27,2,6 -20,16,1', { step: 3 }).fill(g, '#ffd9cc');
      },
      cavalry(g) {                                           // the horse is looking straight at you
        const h = F('-13,22! -10,8 -17,2 -21,7 -26,2! -22,-7 -13,-14 -9,-22! -4,-17 2,-23! 4,-16 14,-8 17,6 15,22!', [0.6, 1.4]); h.draw(g, INK, INK);
        for (const s of ['4,-14,1 11,-4,3 11,12,1', '0,-9,.6 6,2,2 5,16,.6']) brush(s, { step: 3 }).fill(g, SHEET);
        g.fillStyle = SHEET; g.beginPath(); g.arc(-9, -5, 2.6, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(-9.6, -4.6, 1.2, 0, TAU); g.fill();
      },
      paint(g) { for (const [x, y, l, w] of [[-26, 24, 22, 7], [-4, 34, 17, 6], [21, 27, 25, 8]]) { brush(`${x},${y},${w} ${x + 1},${y + l * 0.6},${w * 0.62} ${x},${y + l},${w} ${x},${y + l + 3},1`, { rough: 0.4, step: 3 }).fill(g, RED); g.fillStyle = RED_L; g.fillRect(x - 1.6, y + l * 0.2, 1.7, l * 0.55); } },
      crow(g) { const f = F('-16,18! -4,-2 14,-18 34,-26! 26,-8 10,10 -8,18!', [0.4, 1]); f.draw(g, INK, INK); for (let i = 0; i < 4; i++) brush(`${-2 + i * 8},${6 - i * 7},.5 ${8 + i * 7},${6 - i * 6},1.7`, { step: 3 }).fill(g, SHEET); },
    };

    /* edge: 0 on clean paper, 1 or 2 when it has to stand off a dark stain */
    function paint(m, edge, pal) {
      const n = Math.ceil(BOX * px / 100), cv = canvas(n, n), g = cv.getContext('2d'), list = strokes(m.who, m.v, m.fat), k = m.kind, E = [0, 3.2, 5.4][edge], keep = Ink.boil;
      Ink.boil = 0; Ink.seed(3000 + m.v * 40);
      g.scale(px / 100, px / 100); g.translate(BOX / 2, BOX / 2);
      if (m.lam) EXTRA.lam(g);
      if (m.root) EXTRA.root(g, pal);
      if (k === 'mouse' && E) { g.strokeStyle = LIGHT; g.lineWidth = 9; g.beginPath(); g.arc(-22, -37, 12, 0, TAU); g.moveTo(34, -37); g.arc(22, -37, 12, 0, TAU); g.stroke(); }
      if (m.bare) { /* only what rides on it */ }
      else if (m.who === 'X') { if (k === 'candy') { body(g, list, BLUE, BLUE_D, BLUE_L, Math.max(E, 3), m.v); list.forEach((s) => stripes(g, s)); } else body(g, list, BLUE, BLUE_D, BLUE_L, E, m.v); }
      else { if (k === 'apple') { g.fillStyle = RED; g.beginPath(); g.ellipse(0, 1, 32, 33, 0, 0, TAU); g.fill(); } body(g, list, RED, RED_D, RED_L, E, m.v); }
      if (m.who === 'X' && !k && !m.bare) spatter(-36, 40, 2.4, 1.4, 14, 4, 2, m.v + 3).fill(g, BLUE);
      if (k && EXTRA[k]) EXTRA[k](g, pal);
      if (m.star) EXTRA.star(g, pal);
      if (m.lam) EXTRA.glare(g);
      Ink.boil = keep;
      return inkEdge(cv, clamp(px / 180, 0.4, 1.2));
    }
    function sprite(m, edge, pal) {
      const id = m.who + m.v + (m.kind || '') + (m.star ? '*' : '') + (m.lam ? '=' : '') + (m.root ? 'r' : '') + (m.fat ? 'f' : '') + (m.bare ? 'b' : '') + edge + (pal.world ? pal.accent : '');
      let s = sprites.get(id);
      if (!s) { if (++count > 260) { sprites.clear(); count = 0; } s = paint(m, edge, pal); sprites.set(id, s); }
      return s;
    }
    /* the X before it is ink: a hard pencil going back and forth inside the same strokes. dark: it stands on soaked paper */
    function lead(v, dark) {
      const id = v + (dark ? 7 : 0); let c = leads.get(id); if (c) return c;
      const n = Math.ceil(BOX * px / 100); c = canvas(n, n); const g = c.getContext('2d'); g.scale(px / 100, px / 100); g.translate(BOX / 2, BOX / 2); g.lineCap = g.lineJoin = 'round';
      strokes('X', v).forEach((s, i) => {
        if (dark) { g.fillStyle = 'rgba(11,20,112,.55)'; g.fill(pathOf([s])); }
        g.strokeStyle = dark ? '#dfe5ff' : '#46529f'; const R = rnd(v * 9 + i);
        for (let k = 0; k < 7; k++) {
          const u = k / 3 - 1, a = Math.floor(s.n * R.range(0, 0.1)), b = Math.floor(s.n * R.range(0.88, 0.99)); g.lineWidth = R.range(1.5, 2.6); g.beginPath();
          for (let q = a; q < b; q += 2) { const w = s.q[q][2] * 0.5 * u * 0.88 + noise1(q * 0.21, k + v * 9 + i * 50) * 1.3; g.lineTo(s.q[q][0] + s.N[q][0] * w, s.q[q][1] + s.N[q][1] * w); } g.stroke();
        }
      });
      leads.set(id, c); return c;
    }
    /* the one behind it: the same two strokes, pale and flat, as far as they show through wet paper */
    function echo(v) {
      const id = 'e' + v; let c = leads.get(id); if (c) return c; const n = Math.ceil(BOX * px / 100), p = pathOf(strokes('X', v)); c = canvas(n, n); const g = c.getContext('2d'); g.scale(px / 100, px / 100); g.translate(BOX / 2, BOX / 2); g.lineJoin = 'round';
      g.strokeStyle = BLUE_D; g.lineWidth = 8; g.stroke(p); g.fillStyle = '#c6d0ff'; g.fill(p); leads.set(id, c = inkEdge(c, clamp(px / 180, 0.4, 1.2))); return c;
    }
    let wing = null;
    function wings(g, t, seed) {
      if (!wing) { const k = Ink.boil; wing = []; for (let i = 0; i < 3; i++) { const c = canvas(150, 130), h = c.getContext('2d'); Ink.boil = i; Ink.seed(3900); h.scale(2, 2); h.translate(8, 50); const f = F('0,0! 4,-18 18,-34 44,-42! 40,-30! 58,-32! 48,-18! 60,-16! 44,-4! 48,2! 22,8 6,8', [1.4, 4.6]); f.draw(h, LIGHT, INK); for (const s of ['10,-8,.6 22,-22,2.4 34,-30,.6', '12,-3,.6 28,-14,2.4 44,-20,.6', '14,2,.6 28,-4,2.2 42,-6,.6']) brush(s, { step: 3 }).fill(h, INK); wing.push(inkEdge(c, 0.8)); } Ink.boil = k; }
      const u = (t * 0.45 + seed * 0.37) % 1, beat = u < 0.22 ? Math.sin(u / 0.22 * TAU * 2) * 0.5 : Math.sin(t * 2 + seed) * 0.07, w = wing[Ink.boil % 3];
      for (const d of [-1, 1]) { g.save(); g.translate(d * 27, -6); g.scale(d, 1); g.rotate(-0.2 - beat); g.drawImage(w, -4, -25, 75 * 0.75, 65 * 0.75); g.restore(); }
    }
    return {
      BOX, strokes, trace, sprite, lead, echo, wings, cut, ribbon,
      pick: (who, seed) => seed % (who === 'X' ? VX : VO),
      size(p) { p = Math.round(p); if (Math.abs(p - px) > 1) { px = p; sprites.clear(); leads.forEach((c) => { c.width = c.height = 0; }); leads.clear(); count = 0; } },
    };
  })();

  // ================================================================ the paper
  /* A sheet on top of the rest of the notebook. H changes for Physics; everything is placed from the edges. */
  const SCRAWL = {
    myth: ['icarus: skill issue', 'zeus is everyones dad', 'medusa has bangs'], history: ['napoleon was AVERAGE height', 'who won 1812??', 'elba > this class'], biology: ['i am 60% snack', 'free the frog', 'has anyone seen kevin'],
    physics: ['gravity is a choice', 'F = ma(ybe)', 'apple 1 newton 0'], chemistry: ['do NOT lick', 'noble gas. rude gas.', 'boom = A+'], math: ['find x yourself', 'count his fingers. COUNT THEM', '0 friends / 0 = ?'],
    art: ['her eyes follow my lunch', 'its called STYLE', 'i paid 11 dollars for this'], music: ['forte means loud. FORTE.', 'RIP ben. RIP other ben', 'rest = nap'], gym: ['i forgot my shoes (lie)', '1 lap = 1 death', 'the rope kid waved at me'],
    lunch: ['its grey again', 'the meatloaf blinked', 'spork supremacy'], geography: ['pangaea forever', 'atlas: leg day', 'where is chad'], astronomy: ['pluto was robbed', 'space has no homework', 'mercury is in the microwave'],
    literature: ['nevermore homework', 'the whale did nothing', 'quoth the raven: lol'], drama: ['exit, pursued by a bear', 'its a CAPE', 'the mop was better'], computers: ['have you tried crying', 'password: password', 'the printer knows'],
    principal: ['he can smell gum', 'the fish knows my name', 'office hours: always'],
  };
  const DOODLE = {
    s(p) { p('0,-26,2 -8,-18,2.4 -8,-8,2.4 0,-2,2.4 8,4,2.4 8,14,2.4 0,22,2'); p('0,-26,2 8,-18,2.4 8,-8,2.4'); p('-8,4,2.4 -8,14,2.4 0,22,2'); p('0,-14,2 0,-8,2 8,-2,2 8,4,2'); p('0,10,2 0,4,2 -8,-2,2 -8,4,2'); },   // the S everybody drew
    eye(p, b) { p('-13,0,1.4 -5,-8,2.6 6,-8,2.6 13,0,1.4 5,7,1.8 -6,7,1.6 -13,0,1'); b('-5,0 0,-5 5,0 0,5'); for (const x of [-8, 0, 8]) p(`${x},-9,1.6 ${x * 1.4},-15,.8`); },
    skull(p, b) { p('-6,12,1.8 -7,6,2 -12,0,2.4 -10,-11,2.6 0,-15,2.6 10,-11,2.6 12,0,2.4 7,6,2 6,12,1.8 -6,12,1.6'); b('-8,-3 -4,-6 -1,-2 -5,2'); b('2,-3 6,-6 9,-2 5,2'); p('-2,7,1.4 -2,12,1.4'); p('2,7,1.4 2,12,1.4'); },
    bolt(p, b) { b('3,-16! -8,3! -1,3! -4,17! 9,-3! 2,-3! 8,-16!'); },
    spiral(p) { p('0,0,1 4,-2,1.8 2,-7,2.2 -5,-5,2.4 -6,4,2.4 3,9,2.4 11,1,2.2 7,-11,1.8 -4,-14,.8'); },
    flame(p) { p('-7,12,1.4 -11,2,2.4 -4,-6,2.4 -3,-16,1.4 5,-8,2.4 10,3,2.4 5,12,1.4 -7,12,1.2'); p('-2,11,1 -4,4,1.8 1,-1,1.8 4,5,1.8 2,11,1'); },
    toe(p) { p('-4,-13,1.6 -4,13,1.6'); p('5,-13,1.6 4,13,1.6'); p('-13,-4,1.6 13,-5,1.6'); p('-13,5,1.6 13,4,1.6'); p('-11,-11,1.4 -7,-7,1.4'); p('-7,-11,1.4 -11,-7,1.4'); p('-2,-2,1.4 2,2,1.4'); p('2,-2,1.4 -2,2,1.4'); },
    tally(p) { for (let i = 0; i < 4; i++) p(`${-9 + i * 6},-9,1 ${-8 + i * 6},9,2.2`); p('-14,6,1 14,-7,2.4'); },
    face(p, b) { p('-12,0,2 -8,-10,2.2 5,-12,2.2 12,-1,2.2 7,10,2.2 -6,11,2.2 -12,0,1.6'); b('-5,-4 -3,-6 -1,-3 -3,-1'); b('3,-4 5,-6 7,-3 5,-1'); p('-6,5,1 0,2,2 7,5,1'); p('4,6,1 5,9,1.8 7,6,1'); },
  };
  const Paper = {
    build(k) {
      const { H, x0, y0, cell: q, roomy } = S.geo, w = Math.ceil((W + PAD * 2) * k), h = Math.ceil((H + PAD * 2) * k), hw = W / 2, hh = H / 2, seed = S.seed;
      const at = (f) => { const c = canvas(w, h), g = c.getContext('2d'); g.setTransform(k, 0, 0, k, w / 2, h / 2); g.rotate(TILT); f(g); return c; }, keep = Ink.boil;
      Ink.boil = 0; Ink.seed(2000 + seed % 50 * 60);
      S.k = k; S.pw = w; S.ph = h;
      const edge = `${-hw + 1},${-hh + 1}! ${-hw * 0.4},${-hh - 1} ${hw * 0.5},${-hh + 1.5} ${hw - 1},${-hh}! ${hw + 1},${-hh * 0.2} ${hw - 1},${hh * 0.4}`;
      const full = `${edge} ${hw},${hh - 1}! ${hw * 0.3},${hh + 1} ${-hw * 0.4},${hh - 1} ${-hw + 1},${hh + 1}! ${-hw - 1},${hh * 0.3} ${-hw + 1},${-hh * 0.4}`;
      const cut = `${edge} ${hw},${hh - 38}! ${hw - 14},${hh - 17} ${hw - 40},${hh}! ${hw * 0.3},${hh + 1} ${-hw * 0.4},${hh - 1} ${-hw + 1},${hh + 1}! ${-hw - 1},${hh * 0.3} ${-hw + 1},${-hh * 0.4}`;
      S.paper = at((g) => {
        const under = form(full, { w: [1, 2.4], rough: 0.5, step: 9 });
        for (const u of [[4, 12, 0.011], [2.6, 8.6, -0.008], [3.4, 5.4, 0.006], [1.6, 2.4, 0]]) { g.save(); g.translate(u[0], u[1]); g.rotate(u[2]); under.draw(g, u[1] > 9 ? '#d8ccb2' : '#e9dfca'); g.restore(); }
        blot(`${hw - 46},${hh + 1}! ${hw - 16},${hh - 14} ${hw + 1},${hh - 44}! ${hw + 5},${hh + 3}!`, { rough: 0.8 }).fill(g, INK);          // the dark under the curl
        const o = form(cut, { w: [1, 2.6], rough: 0.5, step: 9 }); o.draw(g, SHEET);
        o.within(g, () => {
          const R = rnd(5 + seed);
          for (let i = 0; i < 700; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,96,60,.13)' : '#fff'; const a = R() * 6; g.save(); g.translate(R.range(-hw, hw), R.range(-hh, hh)); g.rotate(a); g.fillRect(0, 0, R.range(2, 9), 0.6); g.restore(); }
          for (let y = -hh + 26; y < hh; y += 21) brush(`${-hw - 4},${y},.8 0,${y + R.range(-0.6, 0.6)},1 ${hw + 4},${y},.8`, { rough: 0.3, step: 14 }).fill(g, '#cfc9c0');
          for (const [x, a] of [[-hw + 27, 1.2], [-hw + 30.5, 0.7]]) if (!roomy) brush(`${x},${-hh - 5},${a} ${x + 1},0,${a + 0.2} ${x},${hh + 5},${a}`, { rough: 0.3, step: 14 }).fill(g, '#8b837b');
          for (const y of [-hh + 60, 0, hh - 60]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-hw + 14, y + 1.6, 7.6, 0, TAU); g.fill(); form(`${-hw + 6},${y} ${-hw + 13},${y - 7} ${-hw + 20},${y} ${-hw + 13},${y + 7}`, { w: [0.4, 0.9], step: 3 }).black(g); }
          Paper.scribble(g, R, hw, hh, seed);
        });
        if (S.wore) Wear.char(g, S.wore, hw, hh, seed);
      });
      S.grid = at((g) => {
        const L = (s, sl) => { const b = brush(s, { rough: 0.9, dry: 0.13, bristle: 1.6, k: clamp(q / 82, 0.72, 1.25) }); b.fill(g, INK); }, x1 = x0 + q * S.cols, y1 = y0 + q * S.rows, R = rnd(seed + 77), j = (a) => R.range(-a, a);
        for (let i = 1; i < S.cols; i++) { const x = x0 + q * i; (i + seed) % 2 ? L(`${x + j(2)},${y0 - 3},2.6 ${x + j(2)},${lerp(y0, y1, 0.3)},5.8 ${x + j(2)},${lerp(y0, y1, 0.7)},4.4 ${x + j(2)},${y1 + 5},3.6`) : L(`${x + j(2)},${y1 + 3},2.6 ${x + j(2)},${lerp(y0, y1, 0.7)},6 ${x + j(2)},${lerp(y0, y1, 0.3)},4.2 ${x + j(2)},${y0 - 5},3.4`); }
        for (let i = 1; i < S.rows; i++) { const y = y0 + q * i; (i + seed) % 2 ? L(`${x0 - 2},${y + j(2)},2.8 ${lerp(x0, x1, 0.3)},${y + j(2)},5.6 ${lerp(x0, x1, 0.7)},${y + j(2)},4.4 ${x1 + 5},${y + j(2)},3.2`) : L(`${x1 + 4},${y + j(2)},2.6 ${lerp(x0, x1, 0.7)},${y + j(2)},6 ${lerp(x0, x1, 0.3)},${y + j(2)},4.2 ${x0 - 4},${y + j(2)},3.2`); }
      });
      /* the corner that will not lie flat */
      Ink.seed(2900);
      S.curl = [form(`${hw - 41},${hh + 1}! ${hw - 31},${hh - 12} ${hw - 32},${hh - 24} ${hw - 38},${hh - 36}! ${hw - 24},${hh - 29} ${hw - 11},${hh - 30} ${hw + 1},${hh - 39}! ${hw - 8},${hh - 20} ${hw - 21},${hh - 7}`, { w: [1.2, 3.6], shade: 0.8, rough: 0.5, step: 3 }), hatch(`${hw - 32},${hh + 4}! ${hw - 20},${hh - 10} ${hw - 8},${hh - 22} ${hw + 4},${hh - 36}! ${hw + 16},${hh}!`, { a: -2.2, s: 4.5, w: 2, fray: 8 }), feather(`${hw - 42},${hh - 4} ${hw - 33},${hh - 13} ${hw - 34},${hh - 24} ${hw - 39},${hh - 34}`, { n: 7, len: [3, 8], w: 3.4, dir: Math.PI - 0.1, flat: 1 })];
      S.base = canvas(w, h); Ink.boil = keep;
      repaint();
    },
    scribble(g, R, hw, hh, seed) {
      const T = (s, x, y, z, r, a = 'center') => { g.save(); g.translate(x, y); g.rotate(r); g.font = `${z}px Hand`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = '#4b4440'; g.fillText(s, 0, 0); g.restore(); };
      const list = SCRAWL[S.subject] || SCRAWL.myth, names = Object.keys(DOODLE), first = seed % 2;
      const draw = (name, x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); DOODLE[name]((q) => brush(q, { rough: 0.25, step: 3 }).fill(g, INK), (q) => blot(q, { rough: 0.3, step: 2 }).fill(g, INK)); g.restore(); };
      const mid = (hh - 60) / 2;                             // between the punched holes
      const words = (y) => { g.font = '14px Hand'; const s = list[seed % list.length], w = g.measureText(s).width; T(s, -hw + 13, y, Math.min(14, 14 * (hh - 84) / w), -Math.PI / 2 + R.range(-0.02, 0.02)); };
      words(first ? mid : -mid);
      const y = first ? -mid : mid, a = names[seed % names.length], b = names[(seed * 5 + 3) % names.length];
      draw(a, -hw + 14, y - 30, 0.82, R.range(-0.3, 0.3)); draw(b === a ? 'spiral' : b, -hw + 14, y + 22, 0.72, R.range(-0.3, 0.3));
      T('p. ' + (S.page || 1), hw - 8, -hh + 10, 13, 0.05, 'right');
    },
  };

  /* ---- what a day like this does to a notebook. 1: the desk under it has cracked and the sheet is creased. 2: its edges are scorched.
     3: it smokes. 4: it burns down one side, in the ink's own color. All of it is painted once: scorch and creases into the sheet, the rest as pictures */
  let wear = 0;
  const Wear = {
    crack: null, puffs: null, fire: null, k: '',
    /* jagged cracks from under the page out to every side. gap: what is missing, lip: the edge that catches the light */
    cracks() {
      if (Wear.crack) return Wear.crack; const R = rnd(611), gap = new Path2D(), lip = new Path2D(), ox = 26, oy = 150;
      const run = (x, y, a, len, w, n) => {
        const p = [[x, y, w]]; for (let i = 1; i <= n; i++) { a += R.range(-0.55, 0.55); const l = len / n * R.range(0.7, 1.3); x += Math.cos(a) * l; y += Math.sin(a) * l; p.push([x, y, w * (1 - i / n)]); if (n > 4 && i > 1 && i < n - 1 && R() < 0.42) run(x, y, a + (R() < 0.5 ? -1 : 1) * R.range(0.6, 1), len * 0.3, w * 0.55, 3); }
        p.forEach((q, i) => { const b = p[Math.min(p.length - 1, i + 1)], c = p[Math.max(0, i - 1)], L = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1; q[3] = -(b[1] - c[1]) / L; q[4] = (b[0] - c[0]) / L; });
        p.forEach((q, i) => gap[i ? 'lineTo' : 'moveTo'](q[0] + q[3] * q[2], q[1] + q[4] * q[2])); for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; gap.lineTo(q[0] - q[3] * q[2], q[1] - q[4] * q[2]); } gap.closePath();
        p.forEach((q, i) => { const s = q[4] > 0 ? 1 : -1, e = q[2] + 1.2; lip[i ? 'lineTo' : 'moveTo'](q[0] + q[3] * e * s, q[1] + q[4] * e * s); });
      };
      for (const a of [-2.75, -3.3, -0.3, 0.2, 0.62, 1.1, 1.52, 2.05, 2.6]) run(ox + Math.cos(a) * 30, oy + Math.sin(a) * 20, a, 330, 5.5, 8);
      return (Wear.crack = { gap, lip });
    },
    /* scorch and creases, straight onto the sheet. g is set to page units */
    char(g, n, hw, hh, seed) {
      const R = rnd(seed + 40), keep = Ink.boil; Ink.boil = 0; Ink.seed(2950); g.save(); g.globalCompositeOperation = 'source-atop';
      for (const [x, y, a, l] of [[-120, hh, -1.25, 74], [-40, hh, -1.75, 58], [66, hh, -1.2, 86], [hw, 40, 2.7, 60], [-hw, -30, 0.35, 44], [30, -hh, 1.4, 46]]) { const c = Math.cos(a), d = Math.sin(a), b = R.range(-9, 9), q = (o) => `${x + o},${y + o},2.6 ${x + c * l * 0.5 - d * b + o},${y + d * l * 0.5 + c * b + o},1.7 ${x + c * l + o},${y + d * l + o},.3`; brush(q(1.5), { rough: 0.8 }).fill(g, '#fffdf6'); brush(q(0), { rough: 0.8 }).fill(g, '#b5a78f'); }      // nobody can press like that and leave the sheet flat
      if (n > 1) {
        const D = [0, 0, 5.5, 8, 11][n], N = 220, edge = (k) => { g.beginPath(); g.rect(-hw - 40, -hh - 40, hw * 2 + 80, hh * 2 + 80); for (let i = N; i >= 0; i--) { const a = i / N * TAU, c = Math.cos(a), d = Math.sin(a), z = 1 / Math.max(Math.abs(c), Math.abs(d)), j = i % N, m = Math.abs(c) > Math.abs(d) ? hw : hh, bite = Math.pow(Math.max(0, noise1(j * 0.17, seed + 9)), 2) * D * 2.4, e = Math.max(0.5, (D * (0.75 + 0.7 * noise1(j * 0.31, seed) + 0.3 * noise1(j * 1.1, seed + 3)) + bite) * k); g[i === N ? 'moveTo' : 'lineTo'](c * z * (hw - e * hw / m), d * z * (hh - e * hh / m)); } g.closePath(); g.fill('evenodd'); };
        for (const [k, col] of [[2.1, '#ead8b0'], [1.55, '#c79c5e'], [1.16, '#6d4320'], [0.86, INK]]) { g.fillStyle = col; edge(k); }
      }
      g.restore(); Ink.boil = keep;
    },
    /* two clouds and four flames, painted when they are wanted. One picture per call */
    warm(n) {
      const k = Stage.view.p * Stage.view.dpr + S.pal.ink + S.geo.H; if (k !== Wear.k) { Wear.drop(); Wear.k = k; } return Wear.bake(n, Stage.view.p * Stage.view.dpr); },
    bake(n, k) {
      const keep = Ink.boil; let c = null;
      if (n > 2 && (Wear.puffs || (Wear.puffs = [])).length < 2) { const i = Wear.puffs.length; Ink.boil = 0; c = canvas(92 * k, 84 * k); const g = c.getContext('2d'), w = S.pal.world; g.scale(k, k); g.translate(46, 42); Ink.puff(['-34,10 -30,-10 -14,-14 -6,-30 14,-28 22,-12 36,-6 34,14 14,22 -6,20 -22,24', '-30,14 -36,-4 -20,-18 -4,-20 6,-32 24,-20 30,-4 38,10 22,22 0,20 -14,26'][i], 2960 + i * 10).lump(g, w ? S.pal.pale : LIGHT, w ? S.pal.deep : '#cdbfa4', INK, 0.5); Wear.puffs.push(inkEdge(c, 0.5 * Stage.view.dpr)); }
      else if (n > 3 && (Wear.fire || (Wear.fire = [])).length < 4) {
        const i = Wear.fire.length, h = S.geo.H * 0.86; c = canvas(96 * k, (h + 80) * k); const g = c.getContext('2d'); g.scale(k, k); g.translate(48, 76); g.lineJoin = 'round';
        /* a handful of fires on the edge, each with two tips and a white heart. Same fires in every picture, only their tips are somewhere else */
        const R = rnd(70 + i), lick = (x, y, w, l, s, b) => { g.beginPath(); g.moveTo(x - w * 0.7, y); g.bezierCurveTo(x - w * 1.75, y - l * 0.26, x - w * 0.75 + s * 0.2, y - l * 0.5, x + s, y - l); g.bezierCurveTo(x + s * 0.3 + w * 0.7, y - l * 0.76, x + w * 0.05, y - l * 0.6, x + w * 0.5, y - l * 0.4); g.bezierCurveTo(x + w * 0.85, y - l * 0.47, x + w * 0.95, y - l * 0.56, x + w * 0.95 + b, y - l * 0.7); g.bezierCurveTo(x + w * 1.9, y - l * 0.4, x + w * 1.55, y - l * 0.08, x + w * 0.7, y); g.quadraticCurveTo(x, y + l * 0.09, x - w * 0.7, y); g.closePath(); };
        for (const [f, x0, w, l0] of [[0.985, 0, 22, 118], [0.735, -7, 15, 72], [0.565, -1, 19, 104], [0.345, -6, 14, 66], [0.2, -2, 16, 84]]) {
          const y = h * f, l = l0 * R.range(0.86, 1.1), x = x0 + R.range(-1.5, 1.5), s = R.range(-13, 9), b = R.range(-4, 8);
          lick(x, y, w, l, s, b); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.fillStyle = BLUE; g.fill(); lick(x + 0.6, y - 2, w * 0.76, l * 0.76, s * 0.7, b * 0.6); g.fillStyle = BLUE_L; g.fill(); lick(x + 1, y - 4, w * 0.48, l * 0.5, s * 0.4, b * 0.4); g.fillStyle = LIGHT; g.fill();
        }
        Wear.fire.push(inkEdge(c, 0.5 * Stage.view.dpr));
      }
      Ink.boil = keep; return !!c;
    },
    drop() { for (const l of [Wear.puffs, Wear.fire]) if (l) l.forEach((c) => { c.width = c.height = 0; }); Wear.puffs = Wear.fire = null; },
    under(g, t) {                                            // on the desk, before the sheet
      const c = Wear.cracks(), u = clamp((t - S.wearT) / 0.22), world = S.pal.world; g.save(); if (u < 1) { g.beginPath(); g.arc(26, 150, 420 * outCubic(u), 0, TAU); g.clip(); } g.fillStyle = INK; g.fill(c.gap); g.strokeStyle = world ? S.pal.pale : '#a4988a'; g.lineWidth = 1.7; g.lineJoin = 'round'; g.stroke(c.lip); g.restore();
    },
    smoke(g, t) {                                            // up both sides and never in front of a face. It shrinks away, it does not fade
      while (Wear.warm(3));  const n = Stage.calm ? 4 : 8, hh = S.geo.H / 2;
      for (let i = 0; i < n; i++) { const v = (t * (0.17 + 0.03 * (i % 3)) + i * 0.39) % 1, d = i % 2 ? 1 : -1, x = d * (W / 2 - 14 - (i % 3) * 9) + Math.sin(t * 0.9 + i * 2 + v * 5) * 7 + d * v * 9, y = -hh + 26 - v * 132 + (i > 5 ? 40 : 0), z = Math.sin(Math.pow(v, 0.7) * Math.PI) * (0.66 + 0.4 * ((i * 7) % 3) / 2); if (z < 0.05) continue; g.save(); g.translate(x, y); g.scale(z * (i % 4 > 1 ? -1 : 1), z); g.rotate(v * 1.4 - 0.5); g.drawImage(Wear.puffs[i >> 1 & 1], -46, -42, 92, 84); g.restore(); }
    },
    flames(g, t) {
      while (Wear.warm(4)); const u = clamp((t - S.wearT) / 0.5), up = u < 1 ? outBack(u) : 1, h = S.geo.H * 0.86, f = Math.floor(t * (Stage.calm ? 4 : 10));
      g.save(); g.translate(-W / 2 + 3, S.geo.H / 2 - 4); g.scale(1, up); g.drawImage(Wear.fire[f % 4], -48, -h - 76, 96, h + 80); g.restore();
      if (!Stage.calm) for (let i = 0; i < 5; i++) { const v = (t * 0.7 + i * 0.43) % 1, x = -W / 2 + 27 + Math.sin(t * 3 + i * 2) * 9 + v * 22, y = S.geo.H / 2 - h * (0.3 + 0.17 * i) - v * 90, r = 3.4 * (1 - v); g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 1.6, 0, TAU); g.fill(); g.fillStyle = i % 2 ? LIGHT : BLUE_L; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    },
  };
  /* the first time a day gets this far, the room notices */
  function worsen(n) {
    S.wore = n; S.wearT = clock.t; const g = S.paper.getContext('2d'); g.setTransform(S.k, 0, 0, S.k, S.pw / 2, S.ph / 2); g.rotate(TILT); Wear.char(g, n, W / 2, S.geo.H / 2, S.seed); g.setTransform(1, 0, 0, 1, 0, 0); repaint();
    thud(1.2 + n * 0.35); Stage.shake(0.5 + n * 0.12); sfx('page_tear'); const hh = S.geo.H / 2, F = Fx(); if (!F) return;
    if (n === 1) { F.scraps(26, hh - 20, 10, SHEET); F.dust(-150, hh, 6); F.dust(150, hh, 6); } else for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, z = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); F.sparks(Math.cos(a) * z * W / 2, Math.sin(a) * z * hh, 3, i % 2 ? LIGHT : BLUE_L); }
  }

  /* paper, then every stain soaked in, then the grid. With a square given, only the patch around it */
  function repaint(list) {
    const b = S.base.getContext('2d'), { k, pw, ph } = S, q = S.geo.cell, half = q * Stain.SPAN / 2, wet = [];
    const patch = (box) => {
      b.setTransform(1, 0, 0, 1, 0, 0); b.save(); b.beginPath(); b.rect(...box); b.clip();
      b.clearRect(...box); b.drawImage(S.paper, ...box, ...box);
      b.setTransform(k, 0, 0, k, pw / 2, ph / 2); b.rotate(TILT); b.globalCompositeOperation = 'multiply';
      for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) {
        const n = S.stain[key(r, c)] || 0; if (!n) continue;
        const p = cell(r, c), d = toPicture(p.x, p.y), e = half * k * 1.05;
        if (d.x + e < box[0] || d.y + e < box[1] || d.x - e > box[0] + box[2] || d.y - e > box[1] + box[3]) continue;
        Stain.soaked(b, p.x, p.y, q, n, spotHash(r, c)); if (Stain.look(n).q) wet.push(p, spotHash(r, c));
      }
      b.globalCompositeOperation = 'source-over'; for (let i = 0; i < wet.length; i += 2) Stain.glint(b, wet[i].x, wet[i].y, q, wet[i + 1]); wet.length = 0;
      b.setTransform(1, 0, 0, 1, 0, 0);
      b.globalCompositeOperation = 'destination-in'; b.drawImage(S.paper, ...box, ...box);                 // ink stops at the edge of the sheet
      b.globalCompositeOperation = 'source-over'; b.drawImage(S.grid, ...box, ...box); b.restore();
    };
    if (!list || list.length > 5) return patch([0, 0, pw, ph]);
    list.forEach((s) => { const p = cell(s.r, s.c), d = toPicture(p.x, p.y), e = Math.ceil(half * k * 1.05); const x = clamp(Math.floor(d.x - e), 0, pw), y = clamp(Math.floor(d.y - e), 0, ph); patch([x, y, Math.min(pw - x, e * 2), Math.min(ph - y, e * 2)]); });
  }
  const toPicture = (x, y) => ({ x: S.pw / 2 + (x * Math.cos(TILT) - y * Math.sin(TILT)) * S.k, y: S.ph / 2 + (x * Math.sin(TILT) + y * Math.cos(TILT)) * S.k });

  const Board = (BT.Board = {});

  // ================================================================ things that cover a square
  const F2 = (s, w, o) => form(s, Object.assign({ w: w || [1.6, 4.2], step: 3, rough: 0.5 }, o));
  const COVER = {
    hole(g, P, src) {                                        // straight through to the black desk
      if (src === 'astronomy') {
        for (const [r, c] of [[43, P.ink], [38, P.world ? P.hot : LIGHT], [33, P.ink], [29, P.world ? P.accent : LIGHT], [25, P.ink]]) { const q = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; q.push(`${(Math.cos(a) * r * (1 + 0.05 * Math.sin(i * 2.4))).toFixed(1)},${(Math.sin(a) * r * 0.94).toFixed(1)}`); } blot(q.join(' '), { rough: 0.9 }).fill(g, c); }
        for (const s of ['-46,10,1 -30,34,7 4,42,1', '46,-12,1 28,-36,7 -8,-42,1']) brush(s, { rough: 0.6 }).fill(g, P.ink);
        return;
      }
      const rim = F2('-37,-26! -20,-33 -14,-40! -2,-32 14,-38! 21,-28 38,-27! 33,-8 41,4! 32,16 35,33! 15,30 4,39! -9,31 -29,36! -31,18 -41,9! -33,-6', [1, 3]);
      rim.draw(g, LIGHT, INK);
      blot('-28,-19! -12,-24 -3,-27! 8,-23 27,-19! 24,-4 31,3! 23,14 25,24! 8,22 1,28! -8,23 -22,26! -22,12 -30,5! -24,-5', { rough: 1.1 }).fill(g, INK);
      for (const s of ['-37,-26,.6 -30,-22,2 -27,-19,.4', '38,-27,.6 31,-22,2 27,-19,.4', '35,33,.6 29,28,2 25,24,.4', '-29,36,.6 -25,30,2 -22,26,.4', '4,39,.5 3,33,1.6 1,28,.4', '-14,-40,.5 -8,-33,1.6 -3,-27,.4']) brush(s, { step: 3 }).fill(g, INK);
      if (src === 'fork') for (const x of [-15, -5, 5, 15]) { brush(`${x},-47,.6 ${x + 1},-40,2.6 ${x + 1},-31,.6`, { step: 3 }).fill(g, INK); }
    },
    slop(g, P) {
      const f = F2('-40,-10 -30,-34 -4,-41 24,-36 41,-14 39,12 44,30 33,34 28,22 18,30 14,47 3,46 2,31 -14,33 -20,42 -31,38 -30,26 -43,14', [1.6, 6]); f.draw(g, P.world ? P.accent : '#d9cfb8', INK);
      f.within(g, (h) => { blot('-50,16! -20,24 10,20 34,4 40,-20! 60,0 50,60! -50,60!', { rough: 1 }).fill(h, P.world ? P.deep : INK); });
      const dot = (x, y, r, c, w) => F2(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, w || [1, 2.4]).draw(g, c, INK);
      dot(-6, -8, 12.5, LIGHT, [1.6, 4]); dot(-3, -5, 5, INK); g.fillStyle = LIGHT; g.fillRect(-5, -8.5, 2.6, 2.6); brush('-20,-17,1.4 -8,-23,5 7,-16,1.4', { step: 3 }).fill(g, INK);      // it is looking at you
      for (const [x, y, r] of [[17, -22, 4.4], [25, -13, 4], [17, -9, 3.6], [-28, 2, 4]]) dot(x, y, r, P.world ? P.deep : LIGHT);
      brush('-29,-18,1 -20,-29,4 -8,-33,1').fill(g, LIGHT); brush('-34,-2,.6 -32,-9,2.4 -30,-13,.6').fill(g, LIGHT);
    },
    acid(g, P) {
      const f = F2('-42,-6 -34,-30 -10,-38 18,-41 40,-24 43,4 34,31 10,41 -18,38 -38,24', [1.6, 5]); f.draw(g, P.world ? P.accent : LIGHT, INK);
      f.within(g, (h) => { blot('-50,10! -26,20 -2,14 20,24 46,8! 60,60! -60,60!', { rough: 1 }).fill(h, P.world ? P.deep : INK); });
      for (const [x, y, r] of [[-18, -12, 10], [13, -18, 7], [2, 6, 6], [25, 2, 5], [-28, 8, 4.5]]) { const q = F2(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, [1.2, 3]); q.draw(g, LIGHT, INK); blot(`${x - r * 0.1},${y + r * 0.6} ${x + r * 0.6},${y + r * 0.2} ${x + r * 0.3},${y + r * 0.6}`, { step: 2, rough: 0.1 }).fill(g, INK); }
    },
    popup(g, P) {
      blot('-37,-29! 47,-31! 48,41! -36,42!', { rough: 0.3 }).fill(g, INK);
      const f = F2('-43,-35! 41,-37! 42,34! -42,36!', [1.4, 3], { rough: 0.25 }); f.draw(g, LIGHT, INK);
      f.within(g, (h) => { h.fillStyle = P.world ? P.deep : INK; h.fillRect(-46, -40, 92, 19); h.fillStyle = LIGHT; for (const x of [-37, -30, -23]) h.fillRect(x, -31, 4, 4); });
      const x = merge(brush('27,-34,3 35,-26,3', { step: 2, rough: 0.2 }), brush('35,-34,3 27,-26,3', { step: 2, rough: 0.2 })); x.fill(g, LIGHT);
      const w = F2('-27,20! -13,-7! 1,20!', [1.6, 4]); w.draw(g, P.world ? P.accent : LIGHT, INK); g.fillStyle = INK; g.fillRect(-14.6, 1, 3.4, 10); g.fillRect(-14.6, 13, 3.4, 3.4);
      brush('8,-6,2 20,-7,2.6 34,-6,1.4', { step: 3 }).fill(g, INK); brush('8,3,2 18,2,2.6 28,3,1.4', { step: 3 }).fill(g, INK);
      F2('9,13! 34,12! 34,24! 9,25!', [1.4, 3.4]).draw(g, LIGHT, INK);
    },
    sealed(g, P) {                                           // black tape and a wax seal: not today
      for (const s of ['-47,-31,15 0,2,17 46,33,14', '-46,34,14 0,0,17 47,-34,15']) brush(s, { rough: 0.9, dry: 0.05 }).fill(g, INK);
      for (const s of ['-38,-29,.4 -4,-5,1.2 34,20,.4', '-36,31,.4 -8,11,1.2 36,-22,.4']) brush(s, { step: 4 }).fill(g, SHEET);
      const f = F2('-19,-6 -14,-17 -2,-20 12,-17 20,-5 18,9 8,18 -5,20 -17,12', [1.4, 5]); f.draw(g, P.world ? P.hot : LIGHT, INK);
      brush('-9,-2,1 -4,-9,3 5,-9,3 9,-2,1', { step: 2 }).fill(g, INK); F2('-11,-2! 11,-2! 10,11! -10,11!', [0.6, 1.4]).draw(g, INK, INK); g.fillStyle = P.world ? P.hot : LIGHT; g.beginPath(); g.arc(0, 3, 2.6, 0, TAU); g.fill(); g.fillRect(-1.1, 4, 2.2, 5);
    },
    frame(g, P) {                                            // somebody framed an empty square and called it art
      const gold = P.world ? P.accent : LIGHT;
      const o = F2('-50,-49! 0,-52 50,-50! 52,0 50,50! 0,52 -49,50! -52,0', [2, 5.5]), i = blot('-38,-37! 37,-38! 38,37! -37,38!', { rough: 0.4 });
      g.save(); const p = new Path2D(); p.addPath(o.out.p[0]); p.addPath(i.p[0]); g.fillStyle = INK; g.fill(p, 'evenodd'); const q = new Path2D(); q.addPath(o.inn.p[0]); const j = blot('-41,-40! 40,-41! 41,40! -40,41!', { rough: 0.4 }); q.addPath(j.p[0]); g.fillStyle = gold; g.fill(q, 'evenodd'); g.restore();
      for (const [x, y] of [[-45, -45], [45, -45], [45, 45], [-45, 45]]) { const f = F2(`${x - 8},${y} ${x},${y - 8} ${x + 8},${y} ${x},${y + 8}`, [1.4, 3.6]); f.draw(g, gold, INK); g.fillStyle = INK; g.beginPath(); g.arc(x + 0.6, y + 0.8, 2.6, 0, TAU); g.fill(); }
      for (const [a, b, c, d] of [[-34, -45, 34, -46], [-34, 46, 34, 45], [-45, -34, -46, 34], [46, -34, 45, 34]]) brush(`${a},${b},.5 ${(a + c) / 2},${(b + d) / 2},2.2 ${c},${d},.5`, { rough: 0.5 }).fill(g, INK);
    },
  };
  const covers = new Map();
  function cover(kind, src) {
    const id = kind + (src || '') + S.pal.ink + S.k.toFixed(2) + S.geo.cell.toFixed(0);
    let c = covers.get(id);
    if (!c) {
      const px = S.geo.cell * S.k, n = Math.ceil(1.4 * px), keep = Ink.boil; if (covers.size > 24) covers.clear();
      c = canvas(n, n); const g = c.getContext('2d'); g.scale(px / 100, px / 100); g.translate(70, 70); Ink.boil = 0; Ink.seed(4200); COVER[kind](g, S.pal, src); Ink.boil = keep; inkEdge(c, clamp(px / 170, 0.4, 1.2)); covers.set(id, c);
    }
    return c;
  }
  const stampAt = (g, img, x, y, size, k = 1, rot = 0, a = 1) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k, k); if (a !== 1) g.globalAlpha = a; const s = size * 1.4; g.drawImage(img, -s / 2, -s / 2, s, s); g.restore(); };

  // ---------------------------------------------------------------- the brush whip through a line
  const whips = new Map(), WHIP = { x: 74, y: 62, w: 520, h: 124, len: 300 };
  function whip(v, color) {
    const id = v + color + S.k.toFixed(2);
    let c = whips.get(id);
    if (!c) {
      if (whips.size > 14) whips.clear();
      if (color !== INK) { const a = whip(v, INK); c = canvas(a.width, a.height); const h = c.getContext('2d'); h.drawImage(a, 0, 0); h.globalCompositeOperation = 'source-in'; h.fillStyle = color; h.fillRect(0, 0, c.width, c.height); whips.set(id, c); return c; }
      const keep = Ink.boil; Ink.boil = 0; Ink.seed(2600 + v * 40);
      c = canvas(WHIP.w * S.k, WHIP.h * S.k); const g = c.getContext('2d'); g.scale(S.k, S.k); g.translate(WHIP.x, WHIP.y);
      const b = [[4, 24, 14, 17, 22, 19, 11], [6, 19, 22, 13, 17, 24, 9], [3, 27, 17, 21, 14, 18, 13]][v], y = [[13, 7, 2, -5, 1, -8, -21], [-9, -6, 3, 4, -2, 5, 14], [9, 9, -3, 2, 6, -3, -15]][v];
      merge(brush([-56, -36, 40, 150, 262, 330, 420].map((x, i) => `${x},${y[i]},${b[i]}`).join(' '), { rough: 1.8, dry: 0.34, bristle: 1.7 }),
        bristles(`-68,${y[0] - 12},6 40,${y[2] - 11},16 320,${y[4] - 10},10`, { n: 5, w: 1.7 }), bristles(`10,${y[1] + 13},5 130,${y[3] + 13},9 380,${y[5] + 14},8`, { n: 4, w: 1.5 }),
        spatter(372, y[5], -0.1, 0.9, 66, 13, 5, 11 + v), spatter(-44, y[0], 3, 1.3, 26, 9, 4.4, 12 + v), spatter(120, y[3], -1.5, 1.4, 46, 7, 3, 13 + v)).fill(g, color);
      inkEdge(c, 0.5 * Stage.view.dpr); whips.set(id, c);
    }
    return c;
  }
  function drawWhip(g, w) {
    const u = clamp((clock.t - w.t0) / w.dur), z = w.end ? clamp((clock.t - w.end) / 0.26) : 0;
    if (u <= 0 || z >= 1) return;
    const img = whip(w.v, w.color), e = outCubic(u), a = inCubic(z) * WHIP.w, b = lerp(WHIP.x * 0.4, WHIP.w, e), sy = w.size / 88 * (1 - z * 0.35) * (u < 1 ? 1.25 : 1);
    if (b - a < 2) return;
    g.save(); g.translate(w.x, w.y); g.rotate(w.a); g.scale(w.len / WHIP.len, sy);
    g.drawImage(img, a * S.k, 0, (b - a) * S.k, img.height, a - WHIP.x, -WHIP.y, b - a, WHIP.h); g.restore();
  }
  /* one or more pulls that cover these squares in play order */
  function slash(ln, t0, dur, color) {
    const q = ln.cells.map((c) => cell(c.r, c.c)), v = Math.floor(Math.abs(t0 * 97)) % 3, add = (a, b, i, n) => S.whips.push({ x: a.x, y: a.y, a: Math.atan2(b.y - a.y, b.x - a.x), len: Math.max(40, Math.hypot(b.x - a.x, b.y - a.y)), size: S.geo.cell * (n > 1 ? 0.7 : 1), t0: t0 + dur * i / n, dur: dur / n * (n > 1 ? 1.6 : 1), color, v: (v + i) % 3 });
    if (ln.dir !== 'blob') { let a = q[0], b = q[q.length - 1]; if (b.x < a.x - 1) [a, b] = [b, a]; return add(a, b, 0, 1); }
    for (let i = 1; i < q.length; i++) { let near = 0, d = 1e9; for (let j = 0; j < i; j++) { const h = Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y); if (h < d) { d = h; near = j; } } add(q[near], q[i], i - 1, q.length - 1); }
  }

  // ================================================================ this one comes back
  /* What has soaked in, now or in a moment (S.wash: it is on its way) */
  const inkAt = (r, c) => { const k = key(r, c); return Stain.look(Math.max(S.stain[k] || 0, S.wash[k] || 0)); };
  /* A pool lies still. Only when a line is loaded that runs through it, or would be with an X under the finger, is it certain that an X comes back there, and only then does the paper say so:
     the pool swells a little, and behind whatever stands on it a second X rises, pale and a little crooked. The rules know which squares (bleeds: of BT.Loaded.info, and of R.preview). A dry one where two lines cross
     is one of them now and then */
  function expect(cells, still, more) {
    const now = new Map(); (cells || NONE).forEach((c) => { const k = key(c.r, c.c); now.set(k, S.back.get(k) || (more && more.get(k)) || { r: c.r, c: c.c, t0: still ? -9 : clock.t, h: spotHash(c.r, c.c) }); }); return now;
  }
  function returning(t, fn) {
    const lines = BT.Loaded ? BT.Loaded.lines : NONE, I = lines.length ? BT.Loaded.info : null; if (I !== S.told) { S.back = expect(I && I.bleeds, S.told === undefined); S.told = I; }      // while the pen is on the paper it is R.stroke that says so, at every corner anew
    const L = S.hint || S.back; if (!L.size) return; L.forEach((d) => { if (!S.hint && !lines.some((l) => l.cells.some((c) => c.r === d.r && c.c === d.c))) return; const u = clamp((t - d.t0) / 0.32); if (u > 0) fn(d, cell(d.r, d.c), u < 1 ? outBack(u) : 1, Stage.calm ? 0 : Math.sin(t * 2.4 + d.h % 7), u); });
  }
  function swell(g, t) {
    let any = false; returning(t, (d, c, k, sigh) => {
      if (!inkAt(d.r, d.c).q) return; if (!any) { any = true; g.save(); g.beginPath(); g.rect(-W / 2 + 1, -S.geo.H / 2 + 1, W - 2, S.geo.H - 2); g.clip(); g.globalCompositeOperation = 'multiply'; }
      Stain.wet(g, c.x, c.y, c.size * (1 + 0.07 * k + 0.01 * sigh), d.h);
    }); if (any) g.restore();
  }
  function rise(g, t) {
    returning(t, (d, c, k, sigh, u) => { const z = c.size * Mark.BOX / 100 * (0.66 + 0.38 * k + 0.012 * sigh); g.save(); g.translate(c.x, c.y); g.rotate((d.h & 1 ? 0.27 : -0.27) * k); g.globalAlpha = 0.82 * u; g.drawImage(Mark.echo(d.h % 4), -z / 2, -z / 2, z, z); g.restore(); });
  }

  // ================================================================ the state of the page
  const NONE = [];
  /* the day being played, for the few things only the rules know. A bench without a game sets Board.run itself */
  const theRun = () => Board.run || (BT.Game && BT.Game.run) || null;
  const duelNow = () => { const r = theRun(), D = r && r.duel; return D && S && !D.over && D.size.rows === S.rows && D.size.cols === S.cols && D.foe.subject === S.subject ? D : null; };
  /* is there a finger on the glass, or only a mouse going by? Nobody presses with a look */
  let finger = false;
  if (typeof window !== 'undefined') { window.addEventListener('pointerdown', () => { finger = true; if (S) S.holdT = clock.t; }, true); for (const k of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(k, () => { finger = false; }, true); }
  function open(o) {
    const rows = o.rows, cols = o.cols, geo = measure(rows, cols, !!o.margin);
    if (S) [S.paper, S.grid, S.base].forEach((c) => { if (c) c.width = c.height = 0; });     // phones are slow to give canvases back
    S = {
      rows, cols, subject: o.subject || 'myth', boss: !!o.boss, page: o.page || 1, pal: o.boss ? world(o.subject) : CLASS, geo,
      seed: (o.seed === undefined ? BT.util.hash(o.subject + ':' + (o.page || 1) + ':' + rows + cols) : o.seed) % 997,
      stain: {}, marks: new Map(), on: new Map(), leaving: [], covers: new Map(), holes: new Map(), blooms: [], whips: [], pops: [], ghosts: [], special: null, twist: null, danger: NONE,
      targets: null, grab: null, preview: null, previewT: 0, holdT: 0, heat: 0, last: null, kick: { x: 0, y: 0, r: 0, s: 0, vx: 0, vy: 0, vr: 0, vs: 0 }, attack: null, wad: null, highlight: null, dirty: true, pace: 1, due: 0, late: null, cue: null, paces: new Map(), gaps: new Map(), owed: 0, sum: 0, tagTop: 0, warm: 0, warmed: 0, order: 0, wash: {}, grade: null,
      back: new Map(), told: undefined, hint: null, dry: NONE, blade: new Map(), more: new Set(), halves: [], wave: null, stickers: new Map(), plan: { places: NONE }, planned: -1, threat: NOTHING, hover: null, traps: new Map(), probe: NONE, leads: 0, stale: false, lead: null, queue: null, rest: { x: 0, y: 0, r: 0, s: 0 }, mid: null, big: null, sign: null, wore: wear, wearT: -9, busy: false,
    };
    clock.drop(); if (BT.Loaded) BT.Loaded.clear(); if (BT.Eraser) BT.Eraser.clear(); if (BT.Marks) BT.Marks.clear(); heart.on = false; heart.v = 0; const D0 = theRun(); (o.stickers || (D0 && D0.stickers) || NONE).forEach(glue);
    Stage.setPageHeight(geo.H);                              // a change of height re-lays the stage, and that builds the page
    if (!S.base) build();
    if (o.trinkets && Fx() && Fx().prime) Fx().prime(o.trinkets);
    if (o.cells) o.cells.forEach(put);
    if (o.cells && o.cells.some((c) => c.stain)) repaint();
    return Board;
  }
  function build() {
    const v = Stage.view;
    Mark.size(S.geo.cell * v.p * v.dpr);
    Paper.build(v.p * v.dpr);
  }
  Stage.onResize(() => { if (S && Stage.view.pageH === S.geo.H) build(); });
  /* the Compass needs somewhere to stand */
  function roomy(on) { if (!S || S.geo.roomy === on) return; S.geo = measure(S.rows, S.cols, on); build(); bump(0, 0, 2); sfx('page_turn', { vol: 0.4 }); }

  function put(c) {                                          // a square exactly as the rules have it
    const k = key(c.r, c.c);
    if (c.stain) S.stain[k] = c.stain; else delete S.stain[k];
    if (c.sticker) glue({ r: c.r, c: c.c, id: c.sticker });
    if (c.hole) S.holes.set(k, { r: c.r, c: c.c, src: 'fork', t0: -9 });
    if (c.blocked) S.covers.set(k, { r: c.r, c: c.c, kind: c.blockKind || 'slop', t0: -9 });
    if (c.m) add({ r: c.r, c: c.c, who: c.m, kind: c.kind, id: c.id, star: c.star, lam: c.lam, root: c.root });
  }
  const glue = (q) => { const k = key(q.r, q.c), old = S.stickers.get(k); if (!old || old.id !== q.id) S.stickers.set(k, { r: q.r, c: q.c, id: q.id, t0: -9, slap: -9 }); };
  function add(e) {
    const m = { id: e.id, who: e.who, kind: e.kind || null, star: !!e.star, lam: e.lam > 0, root: !!e.root, r: e.r, c: e.c, anims: [], v: 0, seed: (e.id * 7 + S.seed) % 101, n: S.order++ };
    m.v = Mark.pick(m.who, m.seed); S.marks.set(m.id, m); S.on.set(key(m.r, m.c), m); S.dirty = true;
    return m;
  }
  const on = (r, c) => S.on.get(key(r, c));
  function drop(m) { S.marks.delete(m.id); if (S.on.get(key(m.r, m.c)) === m) S.on.delete(key(m.r, m.c)); S.dirty = true; }
  function leave(m, dur, fn, o = {}) { drop(m); S.leaving.push(m); m.fly = !!o.fly; m.anims = m.anims.filter((a) => a.keep); anim(m, dur, fn, { t0: clock.t + (o.delay || 0), done: () => { S.leaving = S.leaving.filter((x) => x !== m); if (o.done) o.done(m); } }); }

  function sync(D) {
    if (!S || !D) return;
    const need = (S.rows !== D.size.rows || S.cols !== D.size.cols);
    if (need) open({ rows: D.size.rows, cols: D.size.cols, subject: D.foe.subject, boss: D.foe.boss, page: S.page, margin: S.geo.roomy });
    const keep = new Map(S.marks), was = JSON.stringify(S.stain);
    S.marks.clear(); S.on.clear(); S.leaving = []; S.blooms = []; S.whips = []; S.pops = []; S.holes.clear(); S.covers.clear(); S.stain = {}; S.wash = {}; S.wad = null; S.attack = null;
    if (D.cells.some((c) => c.margin && c.m)) roomy(true);
    D.cells.forEach((c) => { put(c); const m = c.m && S.marks.get(c.id), o = m && keep.get(c.id); if (o) { m.v = o.v; m.seed = o.seed; m.fat = o.fat; } });
    S.highlight = D.highlight || null; S.lead = S.hover = null;
    if (JSON.stringify(S.stain) !== was) repaint();
    if (D.plan) plan(D.plan, true, D); load(null, true); if (BT.Eraser) BT.Eraser.sync(D.eraser); if (BT.Marks) BT.Marks.look(theRun());
  }
  /* what is loaded. The event knows the lines, the rules know what they are worth, as long as they are not further along than the show */
  function load(lines, still, e) {
    const R = BT.Rules, run = theRun(); if (!BT.Loaded || !R || !R.loaded || !run || !run.duel) return; if (e) { BT.Loaded.set(lines, Object.assign({}, e, { hp: run.duel.foe.hp }), still); return; }      // the event says what it is worth at this very moment
    const q = R.loaded(run), id = (L) => L.map((l) => l.cells.map((c) => c.r * 20 + c.c).join()).sort().join(' '); if (!lines) lines = q.lines; const now = id(lines) === id(q.lines);
    BT.Loaded.set(lines, now ? Object.assign({}, q, { hp: run.duel.foe.hp }) : BT.Loaded.info, still);
  }

  // ---------------------------------------------------------------- poses
  /* An animation bends a mark's pose for a while: fn(P, u, m). Several can run at once. */
  function anim(m, dur, fn, o = {}) { const a = { t0: o.t0 === undefined ? clock.t : o.t0, dur, fn, done: o.done, pre: o.pre }; m.anims.push(a); return a; }
  const hide = (P) => { P.hide = true; };
  /* the brush lands fast and drags: each stroke has its own attack, with a breath between the two of an X */
  const draws = (P, u, m) => { const n = m.who === 'X' ? 2 : 1, i = Math.min(n - 1, Math.floor(u * n)), v = clamp((u * n - i) * (n > 1 ? 1.12 : 1)); P.k = (i + 1 - Math.pow(1 - v, 1.9)) / n; };
  const punch = (amt = 0.22) => (P, u) => { const s = 1 + amt * Math.sin(u * Math.PI * 2.2) * (1 - u) * (1 - u) + amt * 0.9 * Math.pow(1 - u, 4); P.sx *= s; P.sy *= s; };
  const shiver = (amp) => (P, u, m) => { P.x += noise1(clock.t * 34, m.seed) * amp * (1 - u); P.y += noise1(clock.t * 34, m.seed + 7) * amp * (1 - u); };
  const P = { x: 0, y: 0, sx: 1, sy: 1, rot: 0, a: 1, k: 1, lift: 0, hide: false, ink: null, k0: 0 };

  function drawMark(g, m, t) {
    const q0 = cell(m.r, m.c), str = m.who === 'X' && BT.Loaded ? BT.Loaded.sway(m.r, m.c, t) : null, q = str ? { x: q0.x + str.x, y: q0.y + str.y, size: q0.size * str.k } : q0;      // threaded on a loaded line, it goes where the line goes
    const k = key(m.r, m.c), on1 = inkAt(m.r, m.c), glued = S.stickers.has(k), edge = m.hot || glued || str ? 2 : on1.edge, size = q.size * (glued ? 0.87 : 1), img = Mark.sprite(m, edge, S.pal), full = size * Mark.BOX / 100;
    if (!m.anims.length && m.kind !== 'sandal') { const z = heart.on && m.who === 'O' && heart.cells.has(k) ? full * (1 + 0.1 * heart.v) : full; g.drawImage(img, q.x - z / 2, q.y - z / 2, z, z); return; }
    P.x = q.x; P.y = q.y; P.sx = P.sy = P.a = P.k = 1; P.rot = P.lift = P.k0 = 0; P.hide = false; P.ink = null;
    let over = false; P.lead = P.seep = P.wet = false;
    for (const a of m.anims) { const u = (t - a.t0) / a.dur; if (u < 0) { if (a.pre) a.pre(P, m); continue; } a.fn(P, Math.min(1, u), m); if (u >= 1) over = a.over = true; }
    if (!P.hide && P.a > 0.01) {
      if (P.lift > 0) { g.fillStyle = INK; g.beginPath(); g.ellipse(P.x + P.lift * 0.3, P.y + size * 0.34, size * 0.26 / (1 + P.lift / size), size * 0.07, 0, 0, TAU); g.fill(); }
      g.save(); g.translate(P.x, P.y - P.lift); if (P.rot) g.rotate(P.rot); g.scale(P.sx, P.sy); if (P.a < 1) g.globalAlpha = P.a;
      if (m.kind === 'sandal') { g.save(); g.scale(size / 100, size / 100); Mark.wings(g, t, m.seed); g.restore(); }
      if (P.lead && P.k < 1) { g.drawImage(Mark.lead(m.v, on1.edge > 0 || glued), -full / 2, -full / 2, full, full); if (m.core) core(g, img, full, size, m.core, m.v); }
      if (P.wet) { const z = size * Stain.SEEP, img = Stain.seep(on1.q || Stain.look(S.stain[k] || 0).q); g.drawImage(img, -z / 2, -z / 2, z, z); g.drawImage(img, -z / 2, -z / 2, z, z); g.restore(); }
      else if (P.k < 1 || P.k0 > 0) {                             // only as far as the brush has got
        const s = size / 100, list = Mark.strokes(m.who, m.v, m.fat), L = list.length;
        g.scale(s, s); g.beginPath(); list.forEach((st, i) => { const e = clamp(P.k * L - i), b = clamp(P.k0 * L - i); if (e > b) Mark.trace(g, st, e, b); });
        if (edge) { g.strokeStyle = LIGHT; g.lineWidth = edge * 6; g.lineJoin = 'round'; g.stroke(); }
        g.clip(); g.drawImage(img, -Mark.BOX / 2, -Mark.BOX / 2, Mark.BOX, Mark.BOX); g.restore();
      } else { g.drawImage(img, -full / 2, -full / 2, full, full); g.restore(); }
    }
    if (over) { const done = m.anims.filter((a) => a.over); m.anims = m.anims.filter((a) => !a.over); done.forEach((a) => a.done && a.done()); }
  }
  /* an X goes down in two pulls, an O in one, and the sheet gives a little */
  function ink(m, dur, o = {}) {
    const from = o.from || 0; anim(m, dur * (1 - from), from ? (P0, u, q) => { draws(P0, u, q); P0.k = from + (1 - from) * P0.k; } : draws, { t0: clock.t + (o.delay || 0), pre: hide, done: () => { anim(m, 0.24, punch(o.punch === undefined ? 0.16 : o.punch)); land(m, o.force === undefined ? 1 : o.force); } });
  }
  function land(m, force = 1) {
    const q = cell(m.r, m.c); bump(q.x, q.y, force);
    if (Fx()) Fx().flecks(q.x, q.y, { n: 3 + Math.round(force * 3), color: m.who === 'X' ? BLUE : RED, size: q.size });
  }
  /* The gesture of the whole game. The pencil X that stood under the finger stays where it is and the ink runs over it: two pulls of 33 ms,
     too fat for two frames, home after 150. The page takes both pulls. h 0..1: how long somebody leaned on it */
  function press(m, h, from) {
    const T = 0.15, big = 1.18 + 0.12 * h, q = cell(m.r, m.c), run = (v) => 1 - Math.pow(1 - clamp(v), 1.9), f = 1 + 0.9 * h;
    anim(m, T, (P0, u) => {
      const v = u * T, z = v < 0.066 ? 1 : v < 0.083 ? lerp(1, big, (v - 0.066) / 0.017) : v < 0.116 ? big : lerp(big, 1, smooth(0.116, T, v)); P0.lead = true; P0.k = v < 0.033 ? 0.5 * run(v / 0.033) : 0.5 + 0.5 * run((v - 0.033) / 0.033); P0.sx *= z; P0.sy *= z;
      if (from) { const e = 1 - run(v / 0.066); P0.x += (from.x - q.x) * e; P0.y += (from.y - q.y) * e; }
    });
    clock.in(0.016, () => shove(70 * f, 130 * f)); clock.in(0.05, () => { shove(-95 * f, 120 * f); land(m, 0.9 + h * 1.6); if (h > 0.3 && Fx()) Fx().flecks(q.x, q.y, { n: 5, color: BLUE_D, size: q.size }); if (h > 0.6) Stage.shake(0.16); });
  }
  const shove = (x, y) => { const k = S.kick, f = Stage.calm ? 0.3 : 1; k.vx += x * f; k.vy += y * f; };
  /* a mark that was under the paper all along. The wet X swells, the page gives, and there it is */
  function surface(m) {
    const T = 0.17, q = cell(m.r, m.c); anim(m, T, (P0, u) => { P0.seep = true; const e = clamp(u / 0.42), z = u < 0.42 ? lerp(0.86, 1.16, e) : lerp(1.38, 1, outCubic((u - 0.42) / 0.58)); P0.sx *= z; P0.sy *= z; P0.wet = u < 0.42; P0.rot += u < 0.42 && !Stage.calm ? noise1(clock.t * 60, m.seed) * 0.08 : 0; });
    clock.in(T * 0.42, () => { settle(m.r, m.c); if (BT.Eraser && BT.Eraser.back(m.r, m.c)) anim(m, 0.4, punch(0.46)); S.pops.push({ r: m.r, c: m.c, t0: clock.t, dur: 0.13, color: BLUE_D, rot: noise1(m.seed, 4) * 0.2 }); bump(q.x, q.y, 1.1); shove(0, -60); if (Fx()) Fx().burst(q.x, q.y, { n: 7, color: BLUE, speed: 210, size: 5 }); });
  }
  /* the sheet is loose: pushing on one side tips it */
  function bump(x, y, f) { const k = S.kick; if (Stage.calm) f *= 0.3; k.vy += 46 * f; k.vr += x * 0.0016 * f; k.vs -= 0.16 * f; k.vx += x * 0.05 * f; }
  function spring(k, dt) {
    const K = 1100, C = 26, R = S.rest, n = Math.max(1, Math.ceil(Math.min(dt, 0.25) / 0.012)); dt = Math.min(dt, 0.25) / n;      // a slow frame at six times the speed is a third of a second: in one step that throws the page out of the room for good
    for (let i = 0; i < n; i++) for (const a of ['x', 'y', 'r', 's']) { const v = 'v' + a; k[v] += (-K * (k[a] - R[a]) - C * k[v]) * dt; k[a] += k[v] * dt; }
  }

  // ================================================================ the foe's plan, in pencil
  const Pencil = (() => {
    /* Everybody draws an O in a hand of their own, and pencils it the same way: turns, how much it wobbles, width and height, tilt, and what they cannot leave out */
    const HAND = {
      myth: [2.7, 3.6], history: [1.7, 1.2, 0.95, 1.04, 0, 'tail'], biology: [3.9, 2.4], physics: [2, 0.7], chemistry: [2.5, 5.6], math: [1.06, 0.2, 1, 1, 0, 'dot'], art: [1.35, 2.4, 1.1, 0.96, -0.3, 'tail'], music: [2.3, 1.6, 1.12, 0.86, -0.4],
      gym: [4.4, 5.2, 1.04, 1], lunch: [2.1, 6.4, 1.03, 0.97], geography: [1.1, 3, 1, 1, 0, 'twice'], astronomy: [1.1, 0.6, 1.12, 0.86, 0.5, 'orbit'], literature: [1.9, 2, 0.94, 1.06, 0.1, 'tail'], drama: [2.4, 4.4, 1.07, 1.05], computers: [1.05, 0, 1, 1, 0, 'grid'], principal: [1.02, 0.15],
    };
    let loops = null, whose = '';
    function learn(id) {
      whose = id; loops = []; const [turns, wob, rx = 1.02, ry = 0.98, tilt = 0, quirk] = HAND[id] || HAND.myth, ct = Math.cos(tilt), st = Math.sin(tilt);
      for (let i = 0; i < 6; i++) {
        const R = rnd(300 + i), p = new Path2D(), n = Math.round(24 * turns), ph = R.range(0, TAU), tail = quirk === 'tail' ? 9 : 0; let L = 0, px = 0, py = 0;
        const ring = (r0, a0, sx, sy, more) => { for (let j = 0; j <= n + more; j++) {
          const a = a0 + j / n * turns * TAU, w = Math.floor(j / 22), out = Math.max(0, j - n) / 9, r = r0 + [-0.7, 0.55, -0.15][w % 3] * wob + wob * Math.sin(j * 0.27 + ph) + R.range(-0.28, 0.28) * wob + out * out * 17, u = Math.cos(a) * r * sx * (1 + 0.011 * wob * Math.sin(ph + w)) + (w - 1) * 0.45 * wob * (more ? 0.4 : 1), v = Math.sin(a) * r * sy + (w % 2) * 0.5 * wob;
          let x = u * ct - v * st, y = u * st + v * ct; if (quirk === 'grid') { x = Math.round(x / 7) * 7; y = Math.round(y / 7) * 7; if (j && x !== px && y !== py) { p.lineTo(x, py); L += Math.abs(x - px); px = x; } } if (j) { L += Math.hypot(x - px, y - py); p.lineTo(x, y); } else p.moveTo(x, y); px = x; py = y; } };
        ring(31, -1.1 + (tail ? -0.5 : 0), rx, ry, tail); if (quirk === 'twice') ring(24.5, 0.6, rx, ry, 0); if (quirk === 'orbit') { p.moveTo(0, 0); ring(31, 0.4, ry, rx, 0); } if (quirk === 'dot') { p.moveTo(-1.4, 0); p.lineTo(1.4, 0.6); L += 3; }
        loops.push({ p, L });
      }
    }
    const path = (s) => new Path2D(s);
    const HINT = {
      sandal: path('M-30-12C-44-22-54-34-60-32C-56-26-58-22-52-16C-56-14-52-8-46-6C-44 0-36 0-30-2M30-12C44-22 54-34 60-32C56-26 58-22 52-16C56-14 52-8 46-6C44 0 36 0 30-2'),
      mouse: path('M-14-31C-34-30-32-54-20-50C-12-48-8-40-10-33M14-31C34-30 32-54 20-50C12-48 8-40 10-33M-9-4L-8-3M9-4L10-3M28 24C44 30 44 14 56 12'),
      apple: path('M2-33C4-42 8-46 12-52M8-44C18-56 34-54 40-46C28-38 16-38 8-44'),
      cavalry: path('M-13 20C-10 8-18 4-24 4C-26-4-16-14-10-20C2-24 16-10 15 20M-9-7L-8-6'),
      mask: path('M-14-10C-10-15-5-14-3-9M4-9C7-14 12-14 14-9M-13 9C-6 18 8 18 13 8'),
    };
    return {
      /* o.gone 0..1: how thoroughly it has been stopped. A circle that was shoved off its square leans on the edge of it, one that lost its reason falls to bits where it stands */
      draw(g, o, t, x, y, size, heat, danger, dark) {
        const u = clamp((t - o.t0) / 0.42); if (u <= 0) return; if (whose !== S.subject) learn(S.subject);
        /* while something is loaded and nobody touches the page their pencil keeps still: one thing at a time (BT.Loaded.bar) */
        const rest = !S.preview && !!BT.Loaded && BT.Loaded.lines.length > 0, b = rest ? 0 : t, l = loops[(o.seed + (rest ? 0 : Ink.boil)) % 3 + (o.seed % 2) * 3], j = 0.5 + heat * 2.6 * (1 - o.gone), e = o.gone, s = size / 100 * (o.shoved ? 1 - 0.3 * e : 1), col = danger && !e ? RED : PENCIL;
        g.save(); g.translate(x + noise1(b * (9 + heat * 14), o.seed) * j, y + noise1(b * (9 + heat * 14), o.seed + 5) * j); g.scale(s, s); g.rotate(noise1(b * 7, o.seed + 9) * 0.03 * (1 + heat * 2)); if (o.spin) g.rotate(o.spin);
        g.lineCap = g.lineJoin = 'round'; g.setLineDash(u < 1 ? [l.L * outCubic(u), l.L * 2] : o.faint && !e ? [9, 8] : e > 0 ? [lerp(60, o.shoved ? 26 : 9, e), lerp(0, o.shoved ? 9 : 17, e)] : NONE); if (e > 0) g.lineDashOffset = o.seed * 7;
        const w = Math.max(danger ? 3.4 : 2.8, 2.5 / s) * (1 - (o.shoved ? 0.1 : 0.4) * e), ring = (h) => { if (dark) { g.strokeStyle = LIGHT; g.lineWidth = 8; g.stroke(h); } g.strokeStyle = col; g.lineWidth = w; g.stroke(h); };
        ring(l.p); g.setLineDash(NONE);
        const h = HINT[o.kind]; if (h && u > 0.6 && e < 0.5) ring(h);
        g.restore();
      },
      /* where a mark is headed: dashes that walk, and a point that does not leave a doubt. arc: how high it flies, paws: somebody small runs there */
      trail(g, a, b, u, t, col, o) {
        const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, up = (ny > 0 || (ny === 0 && nx > 0) ? -1 : 1) * o.arc, s = o.size / 100, k0 = clamp(37 * s / L), k1 = 1 - clamp(43 * s / L), at = (k) => [a.x + dx * k + nx * Math.sin(k * Math.PI) * up, a.y + dy * k + ny * Math.sin(k * Math.PI) * up];
        if (k1 <= k0) return; const e = lerp(k0, k1, u), n = 16;
        for (const [c, w] of o.dark ? [[LIGHT, 9 * s + 1], [col, 4 * s]] : [[col, 4 * s]]) {
          g.strokeStyle = g.fillStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
          if (o.paws) { const m = Math.max(2, Math.round((k1 - k0) * L / (15 * s))); for (let i = 0; i < m; i++) { const k = lerp(k0, k1, (i + 0.5) / m); if (k > e) break; const [x, y] = at(k), z = (i % 2 ? 6 : -6) * s, r = (Math.floor(t * 5) % (m + 2) === i ? 5 : 3.8) * s + (c === LIGHT ? 2 : 0); for (const [f, d, q] of [[0, 0, 1], [1, 1.1, 0.5], [0, 1.5, 0.5], [-1, 1.1, 0.5]]) { g.beginPath(); g.arc(x + nx * (z + f * r * 1.1) + dx / L * d * r, y + ny * (z + f * r * 1.1) + dy / L * d * r, r * q, 0, TAU); g.fill(); } } continue; }
          g.setLineDash([11 * s, 9 * s]); g.lineDashOffset = -((t * 26) % 20) * s; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(lerp(k0, e, i / n))); g.stroke(); g.setLineDash(NONE);
          if (u > 0.8) { const [x, y] = at(k1), [x0, y0] = at(k1 - 0.06), h = Math.atan2(y - y0, x - x0), z = 15 * s; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(x + Math.cos(h) * 3 * s, y + Math.sin(h) * 3 * s); g.lineTo(x - Math.cos(h + d * 0.62) * z, y - Math.sin(h + d * 0.62) * z); } g.stroke(); }
        }
      },
      line(g, a, b, u, col, w) {
        const e = outCubic(u), dx = b.x - a.x, dy = b.y - a.y; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
        for (let i = 0; i <= 14 * e; i++) { const k = i / 14, o = noise1(i * 0.8 + Ink.boil * 9, 5) * 1.6; g.lineTo(a.x + dx * k - dy * 0.006 * o, a.y + dy * k + dx * 0.006 * o); } g.stroke();
      },
    };
  })();
  function announce(p, still) { const old = S.special; return { p, a: args(p), t0: old && old.p.id === p.id ? old.t0 : still ? -9 : clock.t }; }
  function plan(p, still, D) {
    const r = theRun(); S.plan = { places: p.places || NONE, twist: p.twist || null }; D = D || (r && r.duel); S.planned = D ? D.turn : -1;
    S.special = p.special ? announce(p.special, still) : null;
    S.twist = p.twist ? { p: p.twist, t0: still ? -9 : clock.t, a: args(p.twist) } : null;
    S.ghosts = []; S.danger = NONE; S.dirty = false; coming(still);
  }

  /* ---- what is coming
     R.threats is asked and nobody else: every O they are about to write or move, on the square it will really end on, and every line
     that finishes. What it does not say does not happen, and is not drawn. It is asked again when the page changes by your hand (a gadget),
     and for the square under a finger: then the page shows how things stand if you press there */
  const NOTHING = { marks: NONE, lines: NONE };
  let deaf = false;
  function foresee(at) {
    const R = BT.Rules; if (!R || !R.threats || !duelNow()) return null;
    try { const T = R.threats(theRun(), at); return T && T.marks ? T : null; } catch (e) { if (!deaf) { deaf = true; console.error('BT.Board: threats', e); } return null; }
  }
  /* no rules around: the plan as it was announced, and no promises about lines */
  const announced = () => ({ marks: S.plan.places.map((q, i) => ({ r: q.r, c: q.c, i, kind: 'write' })).concat(((S.plan.twist && S.plan.twist.moves) || NONE).filter((m) => m.to).map((m, i) => ({ r: m.to.r, c: m.to.c, i, kind: 'move', from: m.from }))), lines: NONE });
  const nameOf = (q) => (q.kind === 'move' ? 'm' + (q.id === undefined ? key(q.from.r, q.from.c) : q.id) : 'w' + q.i), lineId = (l) => l.map((q) => key(q.r, q.c)).join(), holds = (T, r, c) => T.lines.some((l) => l.some((q) => q.r === r && q.c === c));
  function coming(still) {
    S.threat = foresee() || announced(); S.stale = S.busy = false; S.hover = null; S.traps.clear();
    show(S.threat, still ? 'still' : 'new');
    /* where could an X go wrong? Under gravity anywhere, otherwise only where it looks like a good idea */
    const R = BT.Rules, D = duelNow(); S.probe = !D || !R.threats || !R.moves ? NONE : D.gravity ? R.moves(theRun()).slice() : [...new Map(S.threat.marks.concat(...S.threat.lines).flatMap((q) => (q.from && q.kind === 'write' ? [q, q.from] : [q])).map((q) => [key(q.r, q.c), q])).values()].filter((q) => R.canPlace(theRun(), q.r, q.c));
  }
  /* put a forecast on the page. how: 'new' pencils it in, 'still' has it lying there already, 'if' is a finger wondering */
  function show(T, how) {
    const had = new Map(S.ghosts.map((o) => [o.id, o])), wondering = how === 'if', P0 = S.plan.places;
    S.ghosts.forEach((o) => { if (!o.go) o.on = false; });
    T.marks.forEach((q, i) => {
      const id = nameOf(q), pl = q.kind === 'move' ? null : P0[q.i], m = pl ? null : on(q.from.r, q.from.c), put = (id, at, o) => {
        const old = had.get(id); if (old && !old.go) { old.on = true; old.r = at.r; old.c = at.c; return; }
        S.ghosts.push(Object.assign({ id, r: at.r, c: at.c, x: null, y: null, on: true, gone: 0, shoved: false, base: !wondering, kind: null, from: null, mover: -1, pr: at.r, pc: at.c, then: null, faint: false, t0: how === 'still' ? -9 : clock.t + (wondering ? 0 : i * 0.13), seed: (at.r * 5 + at.c * 3 + S.order) % 11 }, o));
      };
      if (!pl) { put(id, q, { kind: m ? m.kind : null, from: q.from, mover: m ? m.id : -1 }); return; }
      /* an O that is written on one square and carried off to another: the one that can be taken is the first, the line is made on the second */
      put(id, q.from || q, { kind: pl.kind || null, pr: pl.r, pc: pl.c }); if (q.from) put(id + '>', q, { from: q.from, faint: true, t0: how === 'still' ? -9 : clock.t + 0.25 + i * 0.13 });
      const o = S.ghosts.find((z) => z.id === id); if (o) o.then = q.from ? { r: q.r, c: q.c } : null;
    });
    if (!wondering) S.ghosts.forEach((o) => { o.base = o.on; });
    /* a red line that is no longer true snaps in the middle, one that is new runs through */
    const lines = new Map(S.danger.map((l) => [l.id, l])); S.danger.forEach((l) => { l.on = false; });
    T.lines.forEach((l) => { const id = lineId(l), old = lines.get(id); if (old) old.on = true; else S.danger = S.danger.concat({ id, cells: l, on: true, u: how === 'still' ? 1 : how === 'new' ? -0.9 : -0.1 }); });
  }
  /* When their coming turn is the last one, the lines that do it beat like a heart: slowly, and so heavily that there is nothing else to look at. About once a
     second and on the beat of the song, because the sound of it is (sfx.js, lethal). Board.onThrob is called on every first beat */
  const heart = { x: 0, v: 0, on: false, cells: null, T: null };
  function throb(dt) {
    const T = S.hover ? S.hover.T : S.threat, on1 = !!(T && T.lethal && T.lines) && !S.busy && !S.grade && !S.sign && !S.wad; if (!on1) { heart.on = false; heart.v = 0; heart.T = heart.cells = null; return; }
    const A = BT.Audio, q = Board.sound && A && A.beat ? A.beat() : null, bt = q && q.bpm ? 60 / q.bpm : 0.5, every = [1, 2, 4].reduce((a, b) => (Math.abs(Math.log(b * bt)) < Math.abs(Math.log(a * bt)) ? b : a)), len = bt * every, x = q && q.bpm ? ((q.beat + q.phase) % every) / every : (heart.x + dt / len) % 1, two = bt / 2 > 0.17 && bt / 2 < 0.32 ? bt / 2 : 0.24;
    const hit1 = !heart.on || x < heart.x - 0.4, s = (hit1 && !heart.on && !(q && q.bpm) ? 0 : x) * len, blow = (e) => (e < 0 ? 0 : e < 0.035 ? e / 0.035 : Math.exp(-(e - 0.035) / 0.17)); heart.v = Math.max(blow(s), 0.66 * blow(s - two)); heart.x = x; heart.on = true;
    if (heart.T !== T) { heart.T = T; heart.cells = new Set(T.lines.flatMap((l) => l.map((c) => key(c.r, c.c)))); } if (hit1) { S.kick.vs -= Stage.calm ? 0 : 0.22; if (Board.onThrob) Board.onThrob(); }
  }
  /* a finger on a square */
  function wonder(at) {
    if (!at) { S.hover = null; show(S.threat, 'if'); return; }
    const T = foresee(at); S.hover = { r: at.r, c: at.c, T: T || S.threat, trap: !!(T && T.trap) }; if (T) show(T, 'if');
  }
  /* has the picture caught up with the rules? Only then is there anything to ask */
  function caught() {
    const D = duelNow(); if (!D || D.turn !== S.planned || clock.q.length || S.due > 0) return false;
    for (const c of D.cells) { const m = on(c.r, c.c); if (m ? m.id !== c.id || m.who !== c.m : c.m) return false; if (!c.margin && (S.stain[key(c.r, c.c)] || 0) !== c.stain) return false; } return true;
  }
  const crowd = [];
  function ghosts(g, now, dt) {
    const q = S.geo.cell, H = S.hover, T = H ? H.T : S.threat; crowd.length = 0;
    for (const o of S.ghosts) {
      const c = cell(o.r, o.c), dark = !!(S.stain[key(o.r, o.c)] || S.wash[key(o.r, o.c)]) || S.stickers.has(key(o.r, o.c)), own = on(o.r, o.c), glide = 1 - Math.exp(-dt * 20); if (o.x === null) { o.x = c.x; o.y = c.y; }
      o.x += (c.x - o.x) * glide; o.y += (c.y - o.y) * glide;
      if (own && (o.from && !o.faint ? own.id === o.mover : own.who === 'O' && (!o.faint || !S.ghosts.some((z) => z.id + '>' === o.id)))) { o.met = o.met || now; if (now - o.met > 0.2) { o.dead = true; continue; } }      // it has been written, or got there: the pencil stays under the first strokes
      if (o.go) { const u = clamp((now - o.go.t0) / o.go.dur); if (u >= 1) { o.dead = true; continue; } let x = o.go.x, y = o.go.y; if (o.go.to) { const e = cell(o.go.to.r, o.go.to.c); x = lerp(x, e.x, u); y = lerp(y, e.y, u) - Math.sin(u * Math.PI) * q * 0.9; o.spin = u * 7; o.gone *= 0.8; } else { x += noise1(now * 50, 1) * 9 * u; o.spin = u * 0.5; o.gone = Math.max(o.gone, u); o.shoved = false; y += u * u * 12; } Pencil.draw(g, o, now, x, y, c.size, S.heat, false, dark); continue; }
      o.gone = clamp(o.gone + (o.on ? -dt / 0.12 : dt / (o.shoved ? 0.13 : 0.2))); if (!o.on && !o.gone) o.shoved = false;
      if (!o.on && !o.shoved && o.gone < 0.4 && H && H.r === o.r && H.c === o.c) o.shoved = true;
      if (!o.on && !o.base && o.gone >= 1) { o.dead = true; continue; }
      const hot = o.on && (holds(T, o.r, o.c) || !!(o.then && holds(T, o.then.r, o.then.c))), e = o.shoved ? outBack(o.gone) : o.gone, side = o.c >= S.cols - 1 ? -1 : 1, up = o.r <= 0 ? 0.24 : -0.4; o.spin = o.shoved ? e * 0.5 * side : 0;
      const x = o.x + (o.shoved ? e * q * 0.43 * side : 0), y = o.y + (o.shoved ? e * q * up : o.gone * 6);
      if (o.from && o.on) { const m = on(o.from.r, o.from.c), a = cell(o.from.r, o.from.c), far = Math.max(Math.abs(o.r - o.from.r), Math.abs(o.c - o.from.c)) > 1 && S.subject === 'geography'; if ((m && m.who === 'O') || o.faint) { const k = clamp((now - o.t0) / 0.3), d = { arc: S.subject === 'myth' ? q * 0.24 : q * 0.05, size: q, dark, paws: S.subject === 'biology' }; if (far) { const s = { x: Math.sign(a.x - c.x) * q, y: Math.sign(a.y - c.y) * q }; Pencil.trail(g, a, { x: a.x + s.x, y: a.y + s.y }, k, now, hot ? RED : PENCIL, d); Pencil.trail(g, { x: c.x - s.x, y: c.y - s.y }, c, k, now, hot ? RED : PENCIL, d); } else Pencil.trail(g, a, { x, y }, k, now, hot ? RED : PENCIL, d); } }
      if (own && o.from && o.on) { const a = cell(o.from.r, o.from.c), L = Math.hypot(a.x - c.x, a.y - c.y) || 1; crowd.push([o, x + (a.x - c.x) / L * q * 0.3, y + (a.y - c.y) / L * q * 0.3, c.size * 0.52, hot]); continue; }      // somebody is still sitting there: it waits at the edge, on top of them
      Pencil.draw(g, o, now, x, y, c.size * (o.faint ? 0.8 : 1) * (hot && heart.on ? 1 + 0.1 * heart.v : 1), S.heat, hot, dark);
    }
    if (S.ghosts.some((o) => o.dead)) S.ghosts = S.ghosts.filter((o) => !o.dead);
    let over = false;
    for (const l of S.danger) {
      l.u = l.on ? Math.min(1, l.u + dt / 0.3) : l.u - dt / 0.14; if (l.u <= 0) { if (!l.on) over = l.dead = true; continue; }
      const A = cell(l.cells[0].r, l.cells[0].c), B = cell(l.cells[l.cells.length - 1].r, l.cells[l.cells.length - 1].c), L = Math.hypot(B.x - A.x, B.y - A.y) || 1, ex = (B.x - A.x) / L * q * 0.2, ey = (B.y - A.y) / L * q * 0.2, a = { x: A.x - ex, y: A.y - ey }, b = { x: B.x + ex, y: B.y + ey };
      if (l.on && heart.on) { const v = heart.v, w = 5 + 9.5 * v; Pencil.line(g, a, b, l.u, LIGHT, w + 7); Pencil.line(g, a, b, l.u, RED_D, w + 3.4 * v); Pencil.line(g, a, b, l.u, RED, w); continue; }
      if (l.on) { Pencil.line(g, a, b, l.u, LIGHT, 6.6); Pencil.line(g, a, b, l.u, RED, 3.2); continue; }      // on paper nobody sees the white, on ink nobody would see the red without it
       const m = 0.5 * l.u, z = (1 - l.u) * 12; Pencil.line(g, a, { x: lerp(a.x, b.x, m), y: lerp(a.y, b.y, m) + z }, 1, RED, 2.6); Pencil.line(g, b, { x: lerp(b.x, a.x, m), y: lerp(b.y, a.y, m) + z }, 1, RED, 2.6);
    }
    if (over) S.danger = S.danger.filter((l) => !l.dead);
  }
  /* the jaws of a trap, k 0 open .. 1 shut. Nothing else on the page has teeth */
  function jaws(g, q, k, t, small, up) {
    const s = q.size / 100 * (small ? 0.46 : 1), y0 = small ? q.size * (up ? -0.3 : 0.3) : 0; g.save(); g.translate(q.x, q.y + y0); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
    for (const d of [-1, 1]) {
      const gap = lerp(small ? 16 : 58, small ? 6 : 34, k), n = 7, p = [], w = 54; for (let i = 0; i <= n * 2; i++) { const x = lerp(-w, w, i / (n * 2)), bow = (1 - (x / w) * (x / w)) * 15; p.push([x, d * (gap + bow - (i % 2 ? 17 : 0) + noise1(i * 1.7 + Ink.boil * 3, d + 4) * 1.6)]); }
      const path = () => { g.beginPath(); p.forEach((a) => g.lineTo(a[0], a[1])); g.quadraticCurveTo(w + 9, d * (gap + 26), w - 18, d * (gap + 31)); g.quadraticCurveTo(0, d * (gap + 44), -w + 18, d * (gap + 31)); g.quadraticCurveTo(-w - 9, d * (gap + 26), -w, d * gap); g.closePath(); };
      path(); g.strokeStyle = LIGHT; g.lineWidth = small ? 12 : 8; g.stroke(); g.fillStyle = INK; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
      g.fillStyle = RED; for (let i = 1; i < n * 2; i += 2) { const a = p[i - 1], b = p[i], c = p[i + 1]; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(lerp(b[0], a[0], 0.62), lerp(b[1], a[1], 0.62) + d * 2); g.lineTo(lerp(b[0], c[0], 0.62), lerp(b[1], c[1], 0.62) + d * 2); g.fill(); }
      if (!small) for (const x of [-w + 6, w - 6]) { g.fillStyle = LIGHT; g.beginPath(); g.arc(x, d * (gap + 17), 3.4, 0, TAU); g.fill(); }
    }
    g.restore();
  }
  /* what a scene's telegraph, twist and attack get to draw with */
  function args(p) {
    const f = Stage.view, foe = Stage.sceneToScreen(0, -190), from = f ? Stage.screenToPage(foe.x, foe.y) : { x: 0, y: -400 };
    const list = (p.cells || NONE).map((q) => { const k = cell(q.r, q.c), m = on(q.r, q.c); return { x: k.x, y: k.y, size: k.size, r: q.r, c: q.c, mark: m ? m.who : null }; });
    return { cells: list, row: p.row, col: p.col, dir: p.dir, turnsLeft: p.in === undefined ? 1 : p.in, from, size: S.geo.cell, rows: S.rows, cols: S.cols, seed: S.seed, x0: S.geo.x0, y0: S.geo.y0, plan: p, cell };
  }
  // ---------------------------------------------------------------- dressing when the subject's scene has none
  const broken = new Set();
  /* draw with the subject's own art if it is loaded and works; false means use ours */
  function own(id, part, g, ...args) {
    const sc = BT.Scenes && BT.Scenes[id], f = sc && (part === 'attack' ? sc.attack && sc.attack.draw : sc[part]), k = id + part;
    if (!f || broken.has(k)) return false;
    g.save(); let ok = true; try { f.call(part === 'attack' ? sc.attack : sc, g, ...args); } catch (e) { broken.add(k); ok = false; console.warn('BT.Board: ' + id + '.' + part + ' failed, using the plain one', e); }
    g.restore(); return ok;
  }
  const pulse = (t, f = 2.4) => 0.5 + 0.5 * Math.sin(t * f * TAU / 2);
  function brackets(g, q, col, w, grow, back) {              // four corners, the way you would circle something on a test
    const s = q.size * (0.5 - 0.05) + grow, l = q.size * 0.24; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(q.x + a * s, q.y + b * (s - l)); g.lineTo(q.x + a * s, q.y + b * s); g.lineTo(q.x + a * (s - l), q.y + b * s); }
    if (back) { g.strokeStyle = back; g.lineWidth = w + 5; g.stroke(); } g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  function arrow(g, x, y, a, s, col, back) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(17, 0); g.lineTo(-1, -14); g.lineTo(1, -5); g.lineTo(-18, -6); g.lineTo(-15, 0); g.lineTo(-18, 6); g.lineTo(1, 5); g.lineTo(-1, 14); g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = back || INK; g.lineWidth = 6; g.stroke(); g.fillStyle = col; g.fill(); g.restore();
  }
  const ends = (row, col) => { const { x0, y0, cell: k } = S.geo, x1 = x0 + k * S.cols, y1 = y0 + k * S.rows; return row !== undefined ? [{ x: x0, y: y0 + k * (row + 0.5) }, { x: x1, y: y0 + k * (row + 0.5) }] : [{ x: x0 + k * (col + 0.5), y: y0 }, { x: x0 + k * (col + 0.5), y: y1 }]; };
  function band(g, row, col, color, inset = 0.08) {          // a whole row or column, hatched by hand
    const [a, b] = ends(row, col), k = S.geo.cell * (0.5 - inset), v = row === undefined, L = v ? b.y - a.y : b.x - a.x; g.save(); g.translate(a.x, a.y); if (v) g.rotate(Math.PI / 2);
    g.strokeStyle = color; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); for (let i = 0, n = Math.round(L / 9); i < n; i++) { const x = (i + 0.5) / n * L, j = noise1(i * 1.7, 3 + Ink.boil) * 1.5; g.moveTo(x - 5 + j, k); g.lineTo(x + 5 + j, -k); } g.stroke(); g.restore();
  }
  function tag(g, x, y, str, size, fill, back, rot = 0) {
    if (!BT.Type) return; g.save(); g.translate(x, y); g.rotate(rot); const w = BT.Type.width(str, size) + 12; g.fillStyle = INK; g.beginPath(); g.moveTo(-w / 2 - 3, -size * 0.62); g.lineTo(w / 2, -size * 0.72); g.lineTo(w / 2 + 4, size * 0.62); g.lineTo(-w / 2, size * 0.7); g.fill();
    BT.Type.text(g, str, 0, 0, size, fill, { align: 'center' }); g.restore();
  }
  function crow(g, x, y, s, t, seed) {
    g.save(); g.translate(x, y + Math.max(0, Math.sin(t * 5 + seed)) * -1.5); g.scale(s * (seed % 2 ? -1 : 1), s); g.rotate(Math.sin(t * 1.3 + seed) * 0.06);
    if (!crow.b) { const k = Ink.boil; Ink.seed(4900); crow.b = blot('-26,10! -40,16! -36,6 -22,-6 -8,-16 0,-26 10,-28 16,-22! 28,-18! 16,-15 14,-4 6,10 -8,14', { rough: 0.8, step: 3 }); crow.l = merge(brush('-4,13,2 -5,22,1.6 -10,24,.6'), brush('4,12,2 4,22,1.6 9,24,.6')); Ink.boil = k; }
    crow.l.fill(g, INK); g.strokeStyle = SHEET; g.lineWidth = 3; g.stroke(crow.b.p[Ink.boil % 3]); crow.b.fill(g, INK); g.fillStyle = S.pal.world ? S.pal.accent : LIGHT; g.beginPath(); g.arc(9, -21, 2.3, 0, TAU); g.fill(); g.restore();
  }
  function bubbles(g, q, t, col) {
    for (let i = 0; i < 6; i++) { const u = (t * (0.5 + 0.13 * i) + i * 0.37) % 1, r = (2.5 + (i * 5) % 4) * (u < 0.85 ? 0.6 + u * 0.7 : 1.5), x = q.x + (((i * 37) % 11) / 11 - 0.5) * q.size * 0.7 + Math.sin(t * 4 + i) * 2, y = q.y + q.size * (0.32 - u * 0.62); g.beginPath(); g.arc(x, y, r * q.size / 88, 0, TAU); if (u < 0.85) { g.fillStyle = col; g.fill(); } g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); }
  }
  /* the rule that belongs to this classroom, shown on the paper */
  function dressing(g, t, tw) {
    const p = tw.p, a = tw.a, pal = S.pal, gold = pal.world ? pal.accent : LIGHT, u = clamp((t - tw.t0) / 0.3), id = p.id;
    if (p.x2) {                                              // times two here, half of nothing there
      const one = (o, s, col) => { const [b, e] = ends(o.row, o.col), v = o.row === undefined; band(g, o.row, o.col, col); tag(g, v ? b.x : e.x - 12, v ? e.y - 6 : e.y, s, 22, col === INK ? LIGHT : col, INK, v ? 0.04 : -0.06); };
      one(p.half, '÷2', '#a59c8d'); one(p.x2, '×2', gold === LIGHT ? INK : gold); return;
    }
    if (id === 'chemistry') { a.cells.forEach((q) => { bubbles(g, q, t, gold); }); return; }
    if (id === 'art') { a.cells.forEach((q) => { const k = u < 1 ? outBack(u) : 1; stampAt(g, cover('frame'), q.x, q.y, q.size, lerp(1.7, 1, k), (1 - k) * 0.3 + Math.sin(t * 1.1) * 0.012); }); return; }
    if (id === 'music') {                                    // the bar, counted in the top margin
      const y = S.geo.y0 - 9, w = 26; for (let i = 0; i < 4; i++) { const now = i + 1 === p.beat, x = S.geo.x0 + S.geo.cell * S.cols - 128 + i * w - 20, s = (i === 3 ? 6.5 : 4.4) * (now ? 1.25 + 0.2 * pulse(t, 4) : 1); g.fillStyle = now ? (i === 3 ? RED : INK) : SHEET; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, s * 1.25, s, -0.35, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x + s * 1.1, y - 1); g.lineTo(x + s * 1.1, y - s * 2.6); g.stroke(); }
      if (p.downbeat) tag(g, S.geo.x0 + S.geo.cell * S.cols - 14, y - 1, '×2', 19, gold === LIGHT ? LIGHT : gold, INK, -0.05); return;
    }
    if (id === 'gym' && (p.row !== undefined || p.col !== undefined)) {
      const [b, e] = ends(p.row, p.col), v = p.row === undefined, f = p.dir < 0 ? e : b, d = p.dir < 0 ? -1 : 1, w = Math.sin(t * 7) * 3; band(g, p.row, p.col, pal.world ? pal.hot : '#a59c8d'); ball(g, f.x + (v ? 0 : -d * (2 - w)), f.y + (v ? -d * (2 - w) : 0), 13, t * 3, pal); for (let i = 0; i < 3; i++) if (Math.floor(t * 8) % 4 >= i) arrow(g, lerp(b.x, e.x, d > 0 ? 0.3 + i * 0.22 : 0.7 - i * 0.22), lerp(b.y, e.y, d > 0 ? 0.3 + i * 0.22 : 0.7 - i * 0.22), v ? d * Math.PI / 2 : d > 0 ? 0 : Math.PI, 0.5, gold); return;
    }
    if (id === 'geography' && p.dir) {
      const [b, e] = ends(p.row, p.col), v = p.row === undefined, d = p.dir, w = (t * 1.2) % 1; band(g, p.row, p.col, pal.world ? pal.accent : '#a59c8d');
      for (const [q, k] of [[b, -1], [e, 1]]) arrow(g, q.x + (v ? 0 : k * 2 + d * w * 5), q.y + (v ? k * 2 + d * w * 5 : 0), v ? d * Math.PI / 2 : d > 0 ? 0 : Math.PI, 0.72, gold); return;
    }
    if (id === 'astronomy' && a.cells.length) {              // everything on the rim is about to move one square on
      const k = S.geo.cell, w = (t * 0.9) % 1, L = a.cells.length; for (let i = 0; i < L; i++) { const A = a.cells[i], B = a.cells[(i + 1) % L], x = lerp(A.x, B.x, 0.5), y = lerp(A.y, B.y, 0.5), an = Math.atan2(B.y - A.y, B.x - A.x), ox = Math.sin(an) * k * 0.4, oy = -Math.cos(an) * k * 0.4; arrow(g, x + ox + Math.cos(an) * w * 7, y + oy + Math.sin(an) * w * 7, an, 0.42 + 0.12 * (Math.floor(t * 8) % L === i), gold); } return;
    }
    if (id === 'lunch' && a.cells.length) { a.cells.forEach((q) => { const s = q.size * 0.5, r = s * (0.5 + 0.12 * pulse(t, 3)); g.strokeStyle = INK; g.lineWidth = 3; g.setLineDash([7, 6]); g.lineDashOffset = -t * 20; g.beginPath(); g.ellipse(q.x, q.y + s * 0.25, r * 1.3, r * 0.8, 0, 0, TAU); g.stroke(); g.setLineDash(NONE); const d = (t * 0.8) % 1; g.fillStyle = pal.world ? pal.deep : INK; g.beginPath(); g.ellipse(q.x, q.y - s * 0.6 + d * d * s * 0.8, 3.4, 5.4 + d * 3, 0, 0, TAU); g.fill(); }); return; }
    if (id === 'computers' && p.to) {                        // two halves of the same mistake
      [p.cells[0], p.to].forEach((c, n) => { const q = cell(c.r, c.c), s = q.size * 0.4, R = rnd(Math.floor(t * 9) * 7 + n); for (let i = 0; i < 7; i++) { g.fillStyle = i % 3 ? INK : pal.world ? (n ? pal.accent : pal.hot) : '#a59c8d'; g.fillRect(q.x - s + R() * s * 0.6 + R.range(-6, 6), q.y - s + i * s * 0.3, s * R.range(0.3, 1.5), R.range(2, 6) * q.size / 88); } }); return;
    }
    if (id === 'principal' && p.cells && p.in === 0) { a.cells.forEach((q) => { const s = q.size * 0.62, dx = q.c ? 1 : -1, dy = q.r ? 1 : -1; g.strokeStyle = RED; g.lineWidth = 4; g.setLineDash([10, 7]); g.lineDashOffset = -t * 24; g.beginPath(); g.moveTo(q.x - dx * s, q.y + dy * s); g.lineTo(q.x + dx * s, q.y - dy * s); g.stroke(); g.setLineDash(NONE); }); }
  }
  function ball(g, x, y, r, a, pal) {
    g.save(); g.translate(x, y); g.fillStyle = INK; g.beginPath(); g.arc(1.5, 2, r + 2.4, 0, TAU); g.fill(); g.rotate(a); g.fillStyle = pal.world ? pal.hot : LIGHT; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = r * 0.16; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(-r * 0.7, -r * 0.7); g.quadraticCurveTo(0, 0, -r * 0.7, r * 0.7); g.moveTo(r * 0.7, -r * 0.7); g.quadraticCurveTo(0, 0, r * 0.7, r * 0.7); g.stroke(); g.restore();
  }
  /* a boss special winding up: the squares it wants, and how long you have */
  function warning(g, t, sp, under) {
    const p = sp.p, a = sp.a, u = clamp((t - sp.t0) / 0.3), soon = (p.in || 1) <= 1, col = S.pal.world ? S.pal.hot : INK, beat = pulse(t, soon ? 5 : 2);
    if (under) { if (p.row !== undefined || p.col !== undefined) band(g, p.row, p.col, col, 0.04); return; }
    if (p.row !== undefined || p.col !== undefined) { const [b, e] = ends(p.row, p.col), v = p.row === undefined; if (p.id === 'physics') { const y = b.y - 12 + Math.sin(t * 3) * 3; g.fillStyle = INK; g.beginPath(); g.arc(b.x + 1, y + 1, 15, 0, TAU); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(b.x, y, 12, 0, TAU); g.fill(); g.fillStyle = INK; g.fillRect(b.x - 1, y - 20, 3, 9); } else tag(g, v ? b.x : b.x + 8, v ? b.y : b.y, p.id === 'math' ? '=0' : '!', 22, S.pal.world ? S.pal.accent : LIGHT, INK, Math.sin(t * 8) * 0.06 * (soon ? 1 : 0)); }
    a.cells.forEach((q, i) => {
      const g0 = lerp(26, 0, outBack(u)) + beat * (soon ? 4 : 2) - 3;
      if (p.id === 'literature') { crow(g, q.x + q.size * 0.14, q.y - q.size * 0.3, q.size / 88, t, i + 1); return; }
      brackets(g, q, S.pal.world ? S.pal.hot : LIGHT, soon ? 4.6 : 3, g0, INK);
      if (S.pal.world && soon && p.id === 'myth') { g.fillStyle = S.pal.accent; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; const s = q.size / 88, x = q.x + q.size * 0.3, y = q.y - q.size * 0.32 + noise1(t * 20, i) * 2; g.beginPath(); for (const [bx, by] of [[4, -17], [-9, 3], [-1, 3], [-6, 18], [10, -4], [2, -4], [9, -17]]) g.lineTo(x + bx * s, y + by * s); g.closePath(); g.stroke(); g.fill(); }
    });
    if (p.dirs) p.dirs.forEach((d, r) => { const [b, e] = ends(r), q = d > 0 ? e : b; arrow(g, q.x + d * ((t * 6) % 4), q.y, d > 0 ? 0 : Math.PI, 0.72, S.pal.world ? S.pal.accent : LIGHT); });
    if (p.popups) p.popups.forEach((c) => { const q = cell(c.r, c.c); brackets(g, q, INK, 3, -6); });
  }

  // ================================================================ one frame
  function draw(g, t, dt) {
    if (!S) return;
    dt *= Board.speed; clock.tick(dt); frameNo++;
    const now = clock.t, k = S.kick, pal = S.pal, q = S.geo.cell;
    { const L = S.preview && finger ? cell(S.preview.r, S.preview.c) : null, h = L && S.lead ? S.lead.h : 0, f = Stage.calm ? 0.4 : 1, R = S.rest; R.x = L ? L.x * 0.004 * f : 0; R.y = L ? (2.4 + 2.6 * h) * f : 0; R.r = L ? L.x / 200 * (0.0095 + 0.006 * h) * f : 0; R.s = L ? -(0.004 + 0.007 * h) * f : 0; }      // a finger on it: the sheet sinks and tips that way
    spring(k, dt);
    S.heat = clamp(S.heat + dt * (S.preview ? 1.2 : 0.05), 0, S.preview ? 0.85 : Math.max(0.4, S.heat - dt));
    if (S.dirty) { S.dirty = false; S.stale = true; }
    if (S.stale && !S.preview && !S.lead && caught()) { coming(); if (BT.Marks) BT.Marks.look(theRun()); }
    else if (S.probe.length && !S.stale && !S.preview && !clock.q.length && frameNo & 1) { const q = S.probe.shift(), T = foresee(q); if (T && T.trap) S.traps.set(key(q.r, q.c), { r: q.r, c: q.c, t0: now }); }      // one square every other frame, while nothing else goes on
    if (S.hover && !S.hover.held && !S.preview && !S.lead) wonder(null);
    throb(dt / Board.speed);
    Stage.page(g); if (S.wore) Wear.under(g, now);
    g.translate(k.x, k.y); g.rotate(k.r); if (k.s) g.scale(1 + k.s, 1 + k.s);
    g.save(); g.rotate(-TILT); g.drawImage(S.base, -S.pw / 2 / S.k, -S.ph / 2 / S.k, S.pw / S.k, S.ph / S.k); g.restore();
    if (S.blooms.length || S.dry.length) bloom(g, now);
    swell(g, now);
    if (S.highlight) { if (S.highlight.row !== undefined) band(g, S.highlight.row, undefined, pal.world ? pal.accent : '#8fa0ee', 0.02); if (S.highlight.col !== undefined) band(g, undefined, S.highlight.col, pal.world ? pal.accent : '#8fa0ee', 0.02); }
    if (S.preview) hints(g, now, S.preview);
    if (S.stickers.size) stuck(g, now);
    if (BT.Marks) BT.Marks.under(g, now);
    if (S.preview && finger) dent(g, cell(S.preview.r, S.preview.c), clamp((now - S.previewT) / 0.05) * (1 + (S.lead ? S.lead.h : 0)));
    if (S.holes.size) S.holes.forEach((h, id) => { const c = cell(h.r, h.c), u = clamp((now - h.t0) / 0.2), z = h.end ? clamp((now - h.end) / 0.25) : 0; if (z >= 1) { S.holes.delete(id); return; } stampAt(g, cover('hole', h.src === 'astronomy' ? h.src : h.src === 'fork' ? 'fork' : ''), c.x, c.y, c.size, (u < 1 ? outBack(u) : 1) * (1 - inCubic(z)), h.src === 'astronomy' ? now * 0.7 : 0); });
    if (S.covers.size) S.covers.forEach((h, id) => {
      const c = cell(h.r, h.c), u = clamp((now - h.t0) / 0.22), z = h.end ? clamp((now - h.end) / 0.22) : 0; if (z >= 1) { S.covers.delete(id); return; }
      const s = h.kind === 'popup' ? (u < 1 ? outBack(u) : 1) : h.kind === 'sealed' ? lerp(1.8, 1, outCubic(u)) : lerp(0.2, 1, outBack(u));
      stampAt(g, cover(h.kind), c.x + (z ? noise1(now * 40, 3) * 4 : 0), c.y + z * 10, c.size, s * (1 - inCubic(z) * 0.9), h.kind === 'acid' ? Math.sin(now * 2 + h.c) * 0.03 : 0);
    });
    if (S.twist && !S.twist.p.moves && !own(S.subject, 'twist', g, t, S.twist.a)) dressing(g, now, S.twist);      // wings and mice are part of the forecast: grey while they are harmless, red when they are not
    const tele = S.special && BT.Scenes && BT.Scenes[S.special.p.id], plain = S.special && !(tele && tele.telegraph && !broken.has(S.special.p.id + 'telegraph'));
    if (plain) warning(g, now, S.special, true);
    if (BT.Loaded) BT.Loaded.under(g, now); rise(g, now); if (BT.Marks) BT.Marks.string(g, now);
    if (S.traps.size && !S.preview) S.traps.forEach((d) => jaws(g, cell(d.r, d.c), 0.5 * pulse(now, 1.6), now, true, false));
    ghosts(g, now, dt);
    let hot = false; S.on.forEach((m) => { if (m.hot) hot = true; else drawMark(g, m, now); });
    for (const m of S.leaving) if (!m.fly && !m.hot) drawMark(g, m, now);
    if (crowd.length) for (const [o, x, y, z, red] of crowd) Pencil.draw(g, o, now, x, y, z, S.heat, red, true);
    if (S.special && (plain || !own(S.special.p.id, 'telegraph', g, t, S.special.a))) warning(g, now, S.special, false);
    if (S.whips.length) { S.whips = S.whips.filter((w) => !w.end || now < w.end + 0.26); for (const w of S.whips) drawWhip(g, w); }
    pops(g, now);
    if (S.leaving.length) for (const m of S.leaving) if (m.hot && !m.fly) drawMark(g, m, now);
    if (hot) S.on.forEach((m) => { if (m.hot) drawMark(g, m, now); });           // counted squares stand on top of the slash
    if (S.halves.length) halves(g, now); if (S.wave) wave(g, now);
    if (BT.Marks) BT.Marks.over(g, now); if (BT.Eraser && BT.Eraser.here) BT.Eraser.under(g, now, dt); if (BT.Loaded) BT.Loaded.over(g, now);
    if (S.preview && now - S.holdT > 0.22) depths(g, now, S.preview);
    if (S.targets) aim(g, now);
    if (S.queue) waiting(g, now);
    if (S.lead) ghostX(g, now, S.preview);
    if (S.grade) grade(g, now);
    if (S.wore > 3) Wear.flames(g, now);
    if (S.wore > 2) Wear.smoke(g, now);
    brim(g, now, dt); curl(g, now); if (S.sign) sign(g, now);
    if (S.wad) wad(g, now);
    if (!clock.q.length && !S.whips.length && !S.blooms.length && !S.leaving.length && !S.wad && !S.preview && !(Fx() && Fx().busy)) warm();
  }
  /* The page is filling up. Nobody counts squares, so the paper says it: with four left its corners begin to lift, with every one more they fold further in, and when
     the next turn of theirs would leave no room at all (S.threat.full) it is already half way to the bin and shakes. What is loaded goes with it */
  let tense = 0;
  function brim(g, t, dt) {
    let free = 0; for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) { const k = key(r, c); if (!S.on.has(k) && !S.holes.has(k) && !S.covers.has(k)) free++; } const held = !!(BT.Loaded && BT.Loaded.lines.length), full = !!(S.threat && S.threat.full), to = S.sign || S.grade || !S.on.size ? 0 : full ? 1 : clamp((5 - free) / 4) * (held ? 0.62 : 0.34);
    tense += (to - tense) * (1 - Math.exp(-dt * 7)); if (tense < 0.03) return; const hw = W / 2, hh = S.geo.H / 2, j = Stage.calm ? 0 : full ? 2.2 : 0; g.lineJoin = 'round';
    [[-1, 1, 0.8], [1, -1, 1], [-1, -1, 0.55]].forEach(([x, y, k], i) => {                      // the fourth corner turns itself already
      const a = (16 + 62 * tense) * k * (1 + 0.05 * Math.sin(t * 2.1 + i * 2)) + noise1(t * 23, i) * j, b = a * (0.78 + 0.1 * noise1(i, 5)), X = x * (hw + 3), Y = y * (hh + 3), px = X - x * a, py = Y - y * b, tx = px + x * a * 0.16 - x * b * 0.1, ty = py + y * b * 0.12; if (a < 6) return;
      g.fillStyle = S.pal.world ? S.pal.ink : INK; g.beginPath(); g.moveTo(X + x * 3, Y + y * 3); g.lineTo(px - x * 3, Y + y * 3); g.lineTo(X + x * 3, py - y * 3); g.fill();      // gone, the desk shows
      g.beginPath(); g.moveTo(px - x * 4, Y); g.quadraticCurveTo(tx - x * 7, ty - y * 7, X, py - y * 4); g.lineTo(X, py); g.lineTo(px, Y); g.fill(); g.fillStyle = '#d8ccb2'; g.beginPath(); g.moveTo(px, Y - y * 1); g.quadraticCurveTo(px + x * a * 0.1, py + y * b * 0.42, tx, ty); g.quadraticCurveTo(X - x * a * 0.42, py + y * b * 0.08, X - x, py); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
      g.lineWidth = 1.9; g.beginPath(); for (let q = 0; q < 2 + Math.round(3 * tense); q++) { const an = Math.atan2(-y, -x) + (q - 1.5) * 0.36 + 0.1 * noise1(q, i), r0 = Math.max(a, b) * 0.84, r1 = r0 + (18 + 70 * tense) * (0.6 + 0.5 * Math.abs(noise1(q * 3, i + 2))); g.moveTo(X + Math.cos(an) * r0, Y + Math.sin(an) * r0); g.lineTo(X + Math.cos(an + 0.05) * lerp(r0, r1, 0.5), Y + Math.sin(an + 0.05) * lerp(r0, r1, 0.5)); g.lineTo(X + Math.cos(an - 0.02) * r1, Y + Math.sin(an - 0.02) * r1); } g.stroke();
    });
    if (full && !Stage.calm) { S.kick.vr += noise1(t * 31, 2) * 0.05; S.kick.vx += noise1(t * 27, 6) * 7; }
  }
  function curl(g, t) {                                      // it breathes, and now and then it tries to turn itself
    const [a, h, f] = S.curl, hw = W / 2, hh = S.geo.H / 2, u = (t * 0.13) % 1, amp = 0.035 * Math.sin(t * 1.3) + (u < 0.1 ? 0.16 * Math.sin(u / 0.1 * Math.PI) : 0);
    g.save(); g.translate(hw - 40, hh); g.rotate(-amp * 0.35); g.scale(1 + amp, 1 + amp * 1.3); g.translate(-hw + 40, -hh); f.fill(g, INK); a.draw(g, '#fbf6ea'); a.within(g, (c) => h.fill(c, INK)); g.restore();
  }
  /* Ink runs in from the middle: a wash more, or a pool. Where there is a pool already the hit shows as a ring on it. When a pool has been used up it goes with the X that came out of it
     (`settle`), and if there was none it dries away */
  function bloom(g, t) {
    const done = [], q = S.geo.cell; g.save(); g.beginPath(); g.rect(-W / 2 + 1, -S.geo.H / 2 + 1, W - 2, S.geo.H - 2); g.clip(); g.globalCompositeOperation = 'multiply';
    for (const b of S.blooms) {
      const c = cell(b.r, b.c), h = spotHash(b.r, b.c), A = Stain.look(b.from), Z = Stain.look(b.to); let i = 0, all = t >= b.t0 + b.dur * 0.6;
      const pour = (j) => { const u = (t - b.t0 - 0.07 * i++) / b.dur; if (u < 1) all = false; if (u > 0) Stain.pour(g, c.x, c.y, q, j, h, 1 - Math.pow(1 - clamp(u), 2.4), b); };
      for (let j = A.k; j < Z.k; j++) pour(j); if (Z.q && !A.q) pour(Stain.POOL); if (all) done.push(b);
    }
    if (S.dry.length) { S.dry = S.dry.filter((d) => t < d.t0 + 0.34); for (const d of S.dry) { const c = cell(d.r, d.c), u = (t - d.t0) / 0.34; g.globalAlpha = 1 - u; Stain.wet(g, c.x, c.y, q * (1 - 0.12 * u), spotHash(d.r, d.c)); } g.globalAlpha = 1; }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#c3cdff'; g.lineCap = 'round';
    if (!Stage.calm) for (const b of S.blooms) { const u = (t - b.t0) / 0.42; if (u <= 0 || u >= 1 || !Stain.look(b.from).q) continue; const c = cell(b.r, b.c), r = q * lerp(0.06, 0.4, outCubic(u)), a = spotHash(b.r, b.c) % 6; g.lineWidth = q * 0.036 * (1 - u); g.beginPath(); for (const [x, w] of [[0, 1.5], [2.2, 0.9], [3.9, 1.7]]) { g.moveTo(c.x + Math.cos(a + x) * r, c.y + Math.sin(a + x) * r); g.arc(c.x, c.y, r, a + x, a + x + w); } g.stroke(); }
    g.restore();
    if (done.length) { S.blooms = S.blooms.filter((b) => !done.includes(b)); done.forEach((b) => { Stain.done(b); if (!b.up && Stain.look(b.from).q && !Stain.look(b.to).q) S.dry = S.dry.concat({ r: b.r, c: b.c, t0: t }); S.stain[key(b.r, b.c)] = b.to; delete S.wash[key(b.r, b.c)]; }); repaint(done); }
  }
  /* the X is through the paper: what was still running is there now, and what it was made of is gone */
  function settle(r, c) { const b = S.blooms.find((q) => q.r === r && q.c === c); if (b) { b.up = true; b.t0 = -99; } }
  /* a square goes off: it turns solid for two frames with the mark cut out of it */
  function pops(g, t) {
    if (!S.pops.length) return;
    S.pops = S.pops.filter((p) => t < p.t0 + p.dur);
    for (const p of S.pops) {
      const u = (t - p.t0) / p.dur; if (u < 0) continue; const c = cell(p.r, p.c), s = c.size / 100 * (u < 0.25 ? 1.12 : lerp(1.02, 0.3, inCubic((u - 0.25) / 0.75)));
      if (!pops.s) { const k = Ink.boil; Ink.boil = 0; Ink.seed(4700); pops.s = blot('-47,-46! -10,-50 48,-44! 50,-8 46,47! 4,49 -46,45! -50,6', { rough: 2.4, step: 5 }); Ink.boil = k; }
      g.save(); g.translate(c.x, c.y); g.rotate(p.rot); g.scale(s, s); pops.s.fill(g, p.color); g.restore();
    }
  }
  function aim(g, t) {                                       // where the gadget may go
    const L = S.targets, q0 = L[0], w = 3.4 + pulse(t, 3) * 1.4, col = S.pal.world ? S.pal.accent : LIGHT;
    if (q0.r !== undefined) { L.forEach((q) => brackets(g, cell(q.r, q.c), col, w, pulse(t, 3) * 3 - 2, INK)); return; }
    if (q0.from) {
      const seen = new Set(), pick = S.grab;
      L.forEach((q) => { const a = cell(q.from.r, q.from.c); if (pick && (pick.r !== q.from.r || pick.c !== q.from.c)) return; if (!seen.has(key(q.from.r, q.from.c))) { seen.add(key(q.from.r, q.from.c)); brackets(g, a, col, w, pulse(t, 3) * 3 - 2, INK); } if (pick) { const b = cell(q.to.r, q.to.c); arrow(g, lerp(a.x, b.x, 0.62), lerp(a.y, b.y, 0.62), Math.atan2(b.y - a.y, b.x - a.x), 0.75 + 0.1 * pulse(t, 3), col); } }); return;
    }
    L.forEach((q) => { if (q.row === undefined && q.col === undefined) return; const [a, b] = ends(q.row, q.col), v = q.row === undefined, d = q.dir || 1, e = d > 0 ? b : a, o = pulse(t, 3) * 3; if (S.grab && ((S.grab.row !== undefined && S.grab.row === q.row) || (S.grab.col !== undefined && S.grab.col === q.col))) band(g, q.row, q.col, col, 0.03); arrow(g, e.x + (v ? 0 : d * (o - 6)), e.y + (v ? d * (o - 6) : 0), v ? d * Math.PI / 2 : d > 0 ? 0 : Math.PI, 0.7, col); });
  }
  /* which target did that thumb mean? a tap, or a drag from one square toward another */
  function pick(x0, y0, x1 = x0, y1 = y0) {
    const L = S && S.targets; if (!L) return null;
    if (!L.length || (L[0].r === undefined && !L[0].from && L[0].row === undefined && L[0].col === undefined)) return L[0] || null;
    const a = hit(x0, y0), b = hit(x1, y1), dx = x1 - x0, dy = y1 - y0, far = Math.hypot(dx, dy) > S.geo.cell * 0.4;
    if (L[0].r !== undefined) return (b && L.find((q) => q.r === b.r && q.c === b.c)) || null;
    if (L[0].from) {
      const mine = a ? L.filter((q) => q.from.r === a.r && q.from.c === a.c) : [];
      if (mine.length && far) { const an = Math.atan2(dy, dx); let best = null, d = 0.9; mine.forEach((q) => { const e = Math.abs(((Math.atan2(q.to.r - q.from.r, q.to.c - q.from.c) - an + Math.PI * 3) % TAU) - Math.PI); if (e < d) { d = e; best = q; } }); return best; }
      if (S.grab && b) { const q = L.find((z) => z.from.r === S.grab.r && z.from.c === S.grab.c && z.to.r === b.r && z.to.c === b.c); if (q) return q; }
      S.grab = mine.length ? a : null; return null;
    }
    if (!a) return null;
    const rows = L.filter((q) => q.row === a.r), cols = L.filter((q) => q.col === a.c), across = Math.abs(dx) > Math.abs(dy);
    if (far) return (across ? rows : cols).find((q) => !q.dir || q.dir === (across ? Math.sign(dx) : Math.sign(dy))) || null;
    if (L[0].dir) { S.grab = rows.length ? { row: a.r } : cols.length ? { col: a.c } : null; return null; }      // a slide needs a swipe
    const g = S.grab, same = g && ((g.row === a.r && g.at === a.c) || (g.col === a.c && g.at === a.r));
    if (same) return (g.row !== undefined ? rows : cols)[0];                                       // tap again to throw
    S.grab = rows.length ? { row: a.r, at: a.c } : cols.length ? { col: a.c, at: a.r } : null; return null;
  }

  // ---------------------------------------------------------------- looking before you press
  /* p: what R.preview returned ({at, lines, ink, press, damage, chainMin, blocks, lethal, perks, added}); only {r,c} is needed */
  function hints(g, t, p) {
    const u = clamp((t - S.previewT) / 0.12);
    (p.lines || NONE).forEach((ln) => {
      const L = ln.cells || ln; if (!L.length) return;
      const q = L.map((c) => cell(c.r, c.c)), a = q[0], b = q[q.length - 1], w = S.geo.cell * 0.4;
      g.fillStyle = S.pal.world ? S.pal.accent : '#9fb0ff';
      if (ln.dir === 'blob') { g.beginPath(); q.forEach((c) => { g.moveTo(c.x + w, c.y); g.arc(c.x, c.y, w, 0, TAU); }); g.fill(); return; }
      swipe(g, a, b, w, outCubic(u));
    });
  }
  /* a felt-tip highlighter: flat, a little crooked, frayed where it leaves */
  function swipe(g, a, b, w, u) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L, n = 9, h = w * 0.5, at = (d, o) => g.lineTo(a.x + tx * d - ty * o, a.y + ty * d + tx * o), end = -h + (L + h * 2.4) * u, k = Ink.boil;
    g.beginPath(); for (let i = 0; i <= n; i++) at(lerp(-h, end, i / n), -h + noise1(i * 0.9 + k * 4, 11) * w * 0.07); for (let i = 1; i < 5; i++) at(end + (i % 2 ? 9 : -5) * (0.6 + 0.4 * noise1(i + k, 3)), -h + i / 5 * w); for (let i = n; i >= 0; i--) at(lerp(-h, end, i / n) - (i ? 0 : 4), h + noise1(i * 0.9 + k * 4, 12) * w * 0.07); g.closePath(); g.fill();
  }
  /* hold a finger down and every stain tells you how deep it goes */
  function depths(g, t, p) {
    const q = S.geo.cell, z = Math.max(15 / Stage.view.p, q * 0.2), u = outCubic(clamp((t - S.holdT - 0.22) / 0.15)); g.font = `${z * u}px Hand`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) { const n = S.stain[key(r, c)]; if (!n || (r === p.r && c === p.c)) continue; const k = cell(r, c), x = k.x + q * 0.45, y = k.y + q * 0.45, deep = Stain.look(n).q; g.strokeStyle = deep ? BLUE_D : SHEET; g.lineWidth = z * 0.34; g.strokeText(n, x, y); g.fillStyle = deep ? LIGHT : BLUE_D; g.fillText(n, x, y); }
  }
  const SHOW = { who: 'X', kind: null, star: false, lam: false, root: false, bare: true, v: 0, anims: [], seed: 1 };
  /* what stands in the square while a finger is on it: an X in pencil. Lean on it and it gets darker, and the ink comes up where the strokes cross */
  function ghostX(g, t, p) {
    const L = S.lead, k = p ? p.perks || {} : {}, u = clamp((t - L.t0) / 0.07); if (p) L.h = finger ? clamp((t - S.holdT - 0.38) / 1.1) : 0;
    const q = cell(L.r, L.c), rim = inkAt(L.r, L.c).edge, h = L.h, off = L.off === undefined ? 0 : clamp((t - L.off - 0.03) / 0.12), z = q.size * Mark.BOX / 100 * lerp(1.16, 1.02 + 0.05 * h, outCubic(u)), j = Stage.calm ? 0 : h * 1.7; if (off >= 1) { if (S.lead === L) S.lead = null; return; }
    if (p) (p.added || NONE).forEach((c) => { if (c.r === p.r && c.c === p.c) return; const e = cell(c.r, c.c), y = e.size * Mark.BOX / 100 * 0.8; g.drawImage(Mark.lead((c.r * 3 + c.c) % 4, inkAt(c.r, c.c).edge > 0), e.x - y / 2, e.y - y / 2, y, y); });
    g.save(); g.translate(q.x + noise1(t * 40, 1) * j, q.y + noise1(t * 40, 2) * j + off * off * 14); if (off) { g.rotate(off * 0.3); g.scale(1 - off, 1 - off); }
    SHOW.kind = k.kind && k.kind !== 'candy' ? k.kind : null; SHOW.star = !!k.star; SHOW.lam = k.lam > 0; SHOW.root = !!k.root; const extra = SHOW.kind || SHOW.star || SHOW.lam || SHOW.root;
    if (SHOW.lam || SHOW.root) g.drawImage(Mark.sprite(SHOW, 0, S.pal), -z / 2, -z / 2, z, z);
    const pic = Mark.lead(L.v, rim > 0 || S.stickers.has(key(L.r, L.c))); g.drawImage(pic, -z / 2, -z / 2, z, z); if (h > 0) { g.globalAlpha = h; g.drawImage(pic, -z / 2 + 0.8, -z / 2 + 0.8, z, z); g.globalAlpha = 1; }
    if (h > 0.12) { L.fat = L.fat || { who: 'X', v: L.v, kind: null, fat: true }; core(g, Mark.sprite(L.fat, rim, S.pal), z, q.size, h, L.v); }
    if (extra && !SHOW.lam && !SHOW.root) g.drawImage(Mark.sprite(SHOW, 0, S.pal), -z / 2, -z / 2, z, z);
    g.restore(); if (off) return;
    if (S.hover && S.hover.trap && p) jaws(g, q, clamp((t - S.previewT) / 0.1) * (0.82 + 0.18 * pulse(t, 6)), t); else brackets(g, q, p && p.lethal && S.pal.world ? S.pal.accent : BLUE, 5, p ? pulse(t, 5) * 2 - 1 : 0, LIGHT);
  }
  function core(g, img, z, size, h, v) { g.save(); g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = size * (0.06 + 0.3 * h) * (1 + 0.24 * noise1(i * 1.3 + (i === 14 ? -18.2 : 0), v)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.clip(); g.drawImage(img, -z / 2, -z / 2, z, z); g.restore(); }
  /* the paper is soft where a finger is: a dimple with the light on its far wall */
  function dent(g, q, k) {
    const r = q.size * 0.66, w = q.size * 0.055 * k; if (k < 0.05) return;
    for (const [a, col] of [[Math.PI * 1.25, 'rgba(20,16,30,.2)'], [Math.PI * 0.25, 'rgba(255,253,246,.6)']]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 20; i++) { const b = a - 1.15 + i / 20 * 2.3; g.lineTo(q.x + Math.cos(b) * r, q.y + Math.sin(b) * r); } for (let i = 20; i >= 0; i--) { const b = a - 1.15 + i / 20 * 2.3, z = r - w * Math.sin(i / 20 * Math.PI); g.lineTo(q.x + Math.cos(b) * z, q.y + Math.sin(b) * z); } g.fill(); }
  }
  /* a tap that came too early: it is written down, and stays until it is inked or somebody else sits there */
  function waiting(g, t) {
    const L = S.queue, q = cell(L.r, L.c), z = q.size * Mark.BOX / 100 * lerp(1.16, 1, outCubic(clamp((t - L.t0) / 0.07))), e = L.off === undefined ? -1 : t - L.off, f = Math.max(0, e - 0.12); if (f > 0.42) { S.queue = null; return; }
    g.save(); g.translate(q.x + (e >= 0 && e < 0.12 ? Math.sin(e * 130) * 6 : f * 60), q.y - f * 130 + f * f * 1500); g.rotate(f * 5); const s = 1 - f * 1.1; g.scale(s, s); g.drawImage(Mark.lead(L.v, (inkAt(L.r, L.c).edge > 0 || S.stickers.has(key(L.r, L.c))) && f === 0), -z / 2, -z / 2, z, z); g.restore();
    if (e < 0) brackets(g, q, '#6f7bc4', 3.6, 0, LIGHT);
  }
  /* the early tap has lost its square */
  const evict = (r, c) => { const L = S.queue; if (L && L.off === undefined && L.r === r && L.c === c) L.off = clock.t; };
  /* a sticker on the page. It belongs to the paper: marks come and go on top of it. When it does something it gets up */
  function stuck(g, t) {
    const A = BT.Stickers; S.stickers.forEach((d) => {
      if (S.holes.has(key(d.r, d.c))) return; const c = cell(d.r, d.c), m = on(d.r, d.c), u = (t - d.t0) / 0.6, hop = u >= 0 && u < 1 ? Math.sin(u * Math.PI) * (1 - u * 0.4) : 0, k = u >= 0 && u < 1 ? 1 + 0.24 * Math.sin(u * Math.PI * 3) * (1 - u) : 1, s = c.size * (m ? 1 : 0.94);
      g.save(); g.translate(c.x, c.y); if (hop) g.rotate(Math.sin(u * 22) * 0.16 * (1 - u)); g.scale(k, k);
      const v = (t - d.slap) / ((A && A.SLAP) || 0.35);
      if (A && v >= 0 && v < 1 && A.slap) A.slap(g, d.id, 0, 0, s, v); else if (A && A.draw) A.draw(g, d.id, 0, 0, s, { t, wear: S.wore / 4, glow: hop }); else plainSticker(g, d.id, s);
      g.restore();
    });
  }
  /* until somebody has drawn the real ones */
  function plainSticker(g, id, s) { g.scale(s / 100, s / 100); g.fillStyle = INK; g.beginPath(); g.arc(1.5, 2.5, 43, 0, TAU); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.arc(0, 0, 43, 0, TAU); g.fill(); g.fillStyle = '#ffc914'; g.beginPath(); g.arc(0, 0, 37, 0, TAU); g.fill(); g.font = '19px Hand'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(id, 0, 0, 68); }
  /* ---- the tag: a scrap of the page held above the thumb. The board in miniature, what the X is worth, and in at most three short lines what comes of it.
     The number is all of it, every Strike-Through that is certain, and it is the one that stands on the line as soon as the X is written (R.preview and R.loaded ask the same). What it ends stands under it */
  const gloss = (hex) => { const v = (i) => parseInt(hex.slice(i, i + 2), 16) / 255; return v(1) * 0.3 + v(3) * 0.59 + v(5) * 0.11; };
  const theirs = () => { const P = S.pal; return !P.world ? RED : gloss(P.hot) < 0.56 ? P.hot : P.deep; };      // something of theirs that can be read on paper
  /* how often somebody has been told that a finger may also slide off. Three times is enough */
  let slid = null;
  function slip() { if (slid === null) { const st = BT.util && BT.util.store; slid = +((st && st.get('slid', 0)) || 0) || 0; } const H = S.hover; if (H.told === undefined) { H.told = slid < 3; if (H.told) { slid++; const st = BT.util && BT.util.store; if (st) st.set('slid', slid); } } return H.told; }
  function verdict(p) {
    const H = S.hover, F = H && H.T, trap = !!(H && H.trap), dead = !p.lethal && !!(F && F.lethal), good = p.damage > 0, blocks = p.blocks && !trap, up = good && p.ends === 'round', ends = (((BT.Rules.WORDS || {}).calls || {}).ends || {}), end = (F && F.sure === false) ? 'this could end you' : 'this one ends you', rows = [], ink0 = INK, add = (str, col, o) => rows.push(Object.assign({ str, col: col || ink0 }, o));
    const len = !good ? 0 : p.length || (p.lines || NONE).reduce((n, l) => (l.dir === 'blob' ? n : Math.max(n, (l.cells || l).length)), 0), total = p.total || p.damage;
    if (p.lethal) add('that ends it', SHEET);
    else if (good) {
      if (p.more) add('or more', BLUE); else if (p.chainMin > 1) add('chain of ' + p.chainMin); else if (!dead && !up && !trap && !blocks) { const F1 = BT.Rules.sumOf(p.tally); add([BT.util.fmt(F1.ink), F1.press].concat(F1.of.map((f) => f.x)).join(' \u00d7 ')); }
      if (dead) add(end, RED); else if (p.ends === 'you') add('that ' + ends.you, RED); else if (up) add(ends.round, theirs()); else if (trap) add('and helps them', RED); else if (blocks) add('and rattles them');
    } else if (dead) add(end, RED); else if (trap) add('that helps them'); else if (blocks) add('rattles them');
    if (trap && !p.lethal && slip()) add('slide off', INK, { way: true });
    return { trap, dead, good, blocks, up, len: len > 3 && good ? len : 0, total, rows, cost: F && F.cost };
  }
  function tagView(g, t, p) {
    const V = Stage.view, T = BT.Type, k = clamp(V.W / 390, 0.92, 1.25), at = cell(p.r, p.c), s = Stage.pageToScreen(at.x, at.y), q = verdict(p), u = clamp((t - Math.max(S.previewT, S.holdT + 0.09)) / 0.14), age = t - Math.max(S.previewT, S.holdT + 0.09), wide = q.good || q.blocks || q.trap || q.dead || p.lethal, lines = q.rows.length;
    const pal = S.pal, G = 66, w = wide ? (lines > 1 || q.up || q.dead ? 194 : 172) : 84, h = 84 + Math.max(0, lines - 1) * 18, half = w * k / 2, finger = Math.max(58, S.geo.cell * V.p * 0.5 + 34), flag = q.len ? 20 : 0;
    const x = clamp(s.x, half + 8, V.W - half - 8), y = Math.max(s.y - finger - h * k / 2, V.safe.top + (h / 2 + flag) * k + 6), dark = p.lethal, paper = dark ? INK : SHEET;
    S.tagTop = y - (h / 2 + flag) * k; Stage.screen(g); g.save(); g.translate(x, y); g.rotate(-0.035 + (dark || q.dead ? noise1(t * 18, 2) * 0.03 : 0)); const e = u < 1 ? outBack(u) : 1; g.scale(k * e, k * e);
    if (!tagView.f) { const b = Ink.boil; Ink.seed(4800); const f = (a) => form(`${-a},-42! ${-a * 0.3},-44 ${a * 0.4},-41 ${a},-43! ${a + 2},-10 ${a - 1},14 ${a + 1},41! ${a * 0.3},43 ${-a * 0.5},40 ${-a - 1},42! ${-a + 1},10 ${-a - 2},-14`, { w: [2, 4.6], rough: 1, step: 5 }); tagView.f = [f(42), f(86), f(97)]; Ink.boil = b; }
    const f = tagView.f[wide ? (w > 180 ? 2 : 1) : 0], tip = clamp((s.x - x) / k, -w / 2 + 16, w / 2 - 16), low = h / 2 - 4, sy = h / 84, edge = dark ? (pal.world ? pal.accent : LIGHT) : q.dead ? RED : INK;
    g.fillStyle = INK; g.beginPath(); g.moveTo(tip - 13, low); g.lineTo(tip + 13, low); g.lineTo(tip + 1, low + 22); g.fill(); g.save(); g.translate(3, 5); g.scale(1, sy); f.black(g); g.restore();
    g.save(); g.scale(1, sy); f.draw(g, paper, edge); g.restore(); g.fillStyle = paper; g.beginPath(); g.moveTo(tip - 8, low); g.lineTo(tip + 8, low); g.lineTo(tip + 0.6, low + 14); g.fill();
    // the page, as small as it goes
    const n = Math.max(S.rows, S.cols), c = G / n, ox = (wide ? -w / 2 + 42 : 0) - c * S.cols / 2, oy = -c * S.rows / 2; g.lineCap = 'round';
    g.strokeStyle = dark ? '#5c5550' : '#b9ae9b'; g.lineWidth = 1.4; g.beginPath(); for (let i = 1; i < S.cols; i++) { g.moveTo(ox + i * c, oy); g.lineTo(ox + i * c, oy + c * S.rows); } for (let i = 1; i < S.rows; i++) { g.moveTo(ox, oy + i * c); g.lineTo(ox + c * S.cols, oy + i * c); } g.stroke();
    const mid = (r, q) => [ox + (q + 0.5) * c, oy + (r + 0.5) * c];
    (p.lines || NONE).forEach((ln) => { const L = ln.cells || ln; if (!L.length) return; const a = mid(L[0].r, L[0].c), b = mid(L[L.length - 1].r, L[L.length - 1].c); g.strokeStyle = pal.world ? pal.accent : '#9fb0ff'; g.lineWidth = c * 0.62; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); });
    if (S.hover) S.hover.T.lines.forEach((L) => { g.strokeStyle = dark ? RED_L : RED; g.lineWidth = Math.max(2, c * 0.12) * (q.dead ? 1.5 + heart.v : 1); g.beginPath(); g.moveTo(...mid(L[0].r, L[0].c)); g.lineTo(...mid(L[L.length - 1].r, L[L.length - 1].c)); g.stroke(); });
    const cross = (q, r) => { g.moveTo(q[0] - r, q[1] - r); g.lineTo(q[0] + r, q[1] + r); g.moveTo(q[0] + r, q[1] - r); g.lineTo(q[0] - r, q[1] + r); };
    g.strokeStyle = dark ? '#7f92ff' : BLUE; g.lineWidth = Math.max(2, c * 0.13); g.beginPath(); S.on.forEach((m) => { if (m.who === 'X') cross(mid(m.r, m.c), c * 0.22); }); g.stroke();
    g.strokeStyle = dark ? RED_L : RED; g.beginPath(); S.on.forEach((m) => { if (m.who === 'O') { const q = mid(m.r, m.c); g.moveTo(q[0] + c * 0.25, q[1]); g.arc(q[0], q[1], c * 0.25, 0, TAU); } }); g.stroke();
    const me = mid(p.r, p.c), big = c * (0.34 + 0.05 * pulse(t, 6)); g.strokeStyle = paper; g.lineWidth = c * 0.3 + 3; g.beginPath(); cross(me, big); g.stroke(); g.strokeStyle = dark ? pal.world ? pal.accent : LIGHT : BLUE; g.lineWidth = c * 0.27; g.beginPath(); cross(me, big); g.stroke();
    if (wide && T) {
      const X = (-w / 2 + 75 + w / 2 - 6) / 2, room = w - 84, num = BT.util.fmt(q.total), y1 = lines ? -h / 2 + (q.up ? 27 : lines > 1 ? 31 : 33) + (q.len ? 3 : 0) : -4, size = Math.min(q.up ? 34 : 44, num.length < 4 ? 44 : num.length < 5 ? 38 : num.length < 6 ? 31 : 26);
      if (q.good) { T.text(g, num, X, y1, size, dark ? (pal.world ? pal.accent : LIGHT) : BLUE, { align: 'center' }); }
      else if (q.dead && q.cost) { const str = String(q.cost), wd = T.width(str, 42); g.fillStyle = RED; g.save(); g.translate(X - wd / 2 - 24, y1 + 1); g.rotate(-0.06); g.fillRect(-8, -3.4, 17, 7); g.restore(); T.text(g, str, X - 9, y1, 42, RED, { align: 'center' }); if (BT.Icons) BT.Icons.draw(g, 'candy', X + wd / 2 + 13, y1 + 1, 32, { palette: 'color', t }); }
      else T.text(g, q.trap ? 'TRAP' : q.dead ? 'OH NO' : 'MINE', X, y1, 32, q.trap || q.dead ? RED : BLUE, { align: 'center' });
      g.font = '17px Fell'; q.rows.forEach((r, i) => { const y2 = h / 2 - 17 - (lines - 1 - i) * 18, wd = g.measureText(r.str).width, z = Math.min(1, (room - (r.way ? 22 : 0)) / wd) * (lines > 1 || dark ? 17 : 16), x2 = X - (r.way ? 11 : 0); T.small(g, r.str, x2, y2, z, r.col, 'center'); if (r.way) arrow(g, x2 + wd * z / 34 + 17 + (Stage.calm ? 0 : 3 * Math.sin(t * 5)), y2, 0, 0.42, RED, SHEET); g.font = '17px Fell'; });
      /* the longer the better, and nobody ever said so */
      if (q.len) { const v = outBack(clamp((age - 0.1) / 0.14)), str = q.len + ' IN A ROW'; if (v > 0) { const wd = T.width(str, 18) + 20; g.save(); g.translate(X, -h / 2 - 7); g.rotate(-0.03); g.scale(v, v); g.lineJoin = 'round'; g.beginPath(); g.moveTo(-wd / 2 - 4, -11); g.lineTo(wd / 2 + 2, -13); g.lineTo(wd / 2 + 5, 11); g.lineTo(-wd / 2, 13); g.closePath(); g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.fillStyle = dark && pal.world ? pal.accent : BLUE; g.fill(); T.text(g, str, 0, 0, 18, dark && pal.world ? INK : LIGHT, { align: 'center' }); g.restore(); } }
    }
    g.restore();
  }

  // ---------------------------------------------------------------- above the opponent's hand: attacks, things thrown off the page, the tag
  function over(g, t) {
    if (!S || overNo === frameNo) return;
    overNo = frameNo; const now = clock.t;
    if (S.leaving.length) { Stage.page(g); for (const m of S.leaving) if (m.fly) drawMark(g, m, now); }
    if (walking.length) {                                    // shoes on the ones who were called to the office
      g.strokeStyle = INK; g.lineCap = 'round'; const z = S.geo.cell / 88;
      for (const [x, y, d] of walking) for (const f of [0, Math.PI]) { const a = Math.sin(d * 0.075 + f) * 0.7, X = x + (f ? 7 : -7) * z, Y = y + 33 * z; g.lineWidth = 5 * z; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.sin(a) * 17 * z, Y + Math.cos(a) * 17 * z); g.lineTo(X + Math.sin(a) * 17 * z + 8 * z, Y + Math.cos(a) * 17 * z); g.stroke(); }
      walking.length = 0;
    }
    if (BT.Eraser && BT.Eraser.here) { Stage.page(g); BT.Eraser.over(g, now); if (BT.Loaded && BT.Loaded.front) BT.Loaded.front(g); }
    if (S.attack) { const A = S.attack, p = clamp((now - A.t0) / A.dur); Stage.page(g); if (!A.id || !own(A.id, 'attack', g, A.upto ? p * A.upto : p, A.a)) { g.save(); swat(g, p, A.a); g.restore(); } if (p >= 1) S.attack = null; }
    if (S.preview && now - S.holdT > 0.09) tagView(g, now, S.preview);       // a quick tap never flashes the tag
  }
  /* the page after it has met its match, or you have met yours */
  function grade(g, t) {
    const u = clamp((t - S.grade.t0) / 0.16), s = lerp(2.4, 1, outCubic(u)); if (u <= 0 || !BT.Type) return;
    g.save(); g.translate(S.grade.x, S.grade.y); g.rotate(-0.16); g.scale(s, s); g.lineCap = 'round';
    const loop = (rx, o) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = -0.6 + i / 40 * o, r = rx + noise1(i * 0.3, 8) * 5 + i * 0.12; g.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r); } };
    g.fillStyle = INK; g.save(); g.translate(4, 7); loop(76, TAU); g.fill(); g.restore(); g.fillStyle = SHEET; loop(74, TAU); g.fill(); g.strokeStyle = S.grade.color; g.lineWidth = 7; loop(66, 7.1); g.stroke();
    BT.Type.text(g, S.grade.text, 0, 3, S.grade.text.length > 1 ? 78 : 104, S.grade.color, { align: 'center' }); g.restore();
  }
  /* You sign your work: 'Me', a loop back under it, and a full stop that goes through the paper. The pen is held the way somebody holds a pen who presses too hard */
  const SIGN = { t: 0.82, dot: 0.94, off: 1.06, away: 1.34 };
  let ME = null;
  function sign(g, t) {
    if (!ME) {
      const q = Mark.ribbon('-176,-20,2.7 -168,-50,6.7 -146,-62,10.7 -132,-40,16.1 -132,8,20.1 -142,52,13.4 -144,58,8! -122,-10,8 -92,-72,9.4 -80,-74,14.7 -80,-14,20.1 -88,50,13.4 -90,56,8! -66,-14,8 -34,-74,9.4 -22,-70,16.1 -24,-14,21.4 -26,30,17.4 -10,48,10.7 16,32,8 38,4,9.4 50,-24,10.7 40,-42,12.1 22,-30,16.1 16,0,21.4 28,32,18.8 54,40,12.1 92,18,8 140,-26,6.7 176,-52,6.7 190,-40,8 172,2,10.7 110,48,13.4 0,72,16.1 -110,80,14.7 -168,88,8 -160,102,8 -60,102,14.7 60,98,20.1 130,88,13.4 158,78,2.7', 31);
      let L = 0; q.at = [0]; for (let i = 1; i < q.n; i++) { L += Math.hypot(q.q[i][0] - q.q[i - 1][0], q.q[i][1] - q.q[i - 1][1]); q.at.push(L); } q.far = L; ME = q;
    }
    const u = t - S.sign.t0; if (u < -0.24) return; const z = Math.min(1, W / 400), y0 = S.sign.y, k = clamp(u / SIGN.t), e = k < 1 ? lerp(k, k * k * (3 - 2 * k), 0.55) : 1; let i = ME.n - 1; if (e < 1) { i = 0; while (i < ME.n - 1 && ME.at[i] < e * ME.far) i++; }
    g.save(); g.translate(0, y0); g.rotate(-0.05); g.scale(z, z); g.lineJoin = 'round'; const f = i / (ME.n - 1), wet = u - SIGN.dot, blob = wet > 0 ? outBack(clamp(wet / 0.09)) : 0;
    const path = () => { g.beginPath(); if (f > 0) Mark.trace(g, ME, f); if (blob) { g.moveTo(170 + 12 * blob, 102); for (let j = 0; j <= 16; j++) { const a = j / 16 * TAU, r = (11 + 4 * noise1(j * 1.7 + (j === 16 ? -27.2 : 0), 6)) * blob; g.lineTo(170 + Math.cos(a) * r, 102 + Math.sin(a) * r); } } };
    path(); g.strokeStyle = LIGHT; g.lineWidth = 11; g.stroke(); g.save(); g.translate(2, 3); g.fillStyle = BLUE_D; g.fill(); g.restore(); g.fillStyle = BLUE; g.fill();
    if (u < SIGN.away) {                                     // the hand
      const p = u <= 0 ? ME.q[0] : u < SIGN.t ? ME.q[i] : u < SIGN.dot ? (() => { const v = clamp((u - SIGN.t) / (SIGN.dot - SIGN.t)), a = ME.q[ME.n - 1]; return [lerp(a[0], 170, v), lerp(a[1], 102, v) - Math.sin(v * Math.PI) * 44]; })() : [170, 102], out = u < 0 ? 1 - outCubic((u + 0.24) / 0.24) : u > SIGN.off ? inCubic((u - SIGN.off) / (SIGN.away - SIGN.off)) : 0, left = BT.Hud && BT.Hud.lefty ? -1 : 1;
      g.translate(p[0] + out * 190 * left, p[1] + out * 330 - (u < 0 ? 12 : 0)); g.scale(left, 1); penHand(g, u);
    }
    g.restore();
  }
  /* the tip is at 0,0 */
  function penHand(g, u) {
    const F = BT.Figure, w = S.pal.world, skin = { fill: w ? S.pal.pale : LIGHT, ink: INK, nail: w ? S.pal.pale : LIGHT, hi: LIGHT }, a = 0.62 + 0.05 * Math.sin(u * 31), pen = () => { g.save(); g.rotate(a); for (const [c, o] of [[INK, 3.4], [null, 0]]) { g.fillStyle = c || LIGHT; g.beginPath(); g.moveTo(0, -1 + o); g.lineTo(-6 - o, -22); g.lineTo(6 + o, -22); g.fill(); g.fillStyle = c || BLUE; g.beginPath(); g.moveTo(-9 - o, -20 + o); g.lineTo(9 + o, -20 + o); g.lineTo(11 + o, -132 - o); g.quadraticCurveTo(0, -142 - o, -11 - o, -132 - o); g.fill(); } g.fillStyle = BLUE_L; g.fillRect(-6, -128, 4, 100); g.fillStyle = INK; g.fillRect(-10, -112, 21, 4); g.fillRect(-0.8, -16, 1.6, 13); g.restore(); };
    if (!F) { pen(); return; } const x = Math.sin(a) * 66, y = -Math.cos(a) * 66;
    F.tube(g, [[x + 190, y + 330, 104], [x + 96, y + 150, 88], [x + 44, y + 44, 72]], BLUE, { w: [3, 8], ink: INK }); F.tube(g, [[x + 62, y + 74, 78], [x + 44, y + 40, 76]], BLUE_D, { w: [2.4, 6], ink: INK, blunt: 0.2 });
    F.fist.back(g, x, y, a, 0.62, skin); pen(); F.fist.front(g, x, y, a, 0.62, skin, 0, 0);
  }
  /* the whole sheet, balled up and thrown */
  function wad(g, t) {
    const w = S.wad, u = (t - w.t0) / w.dur; if (u >= 1) { S.wad = null; w.cv.width = 0; return; }
    const a = clamp(u / 0.5), b = clamp((u - 0.52) / 0.48), e = a * a * (3 - 2 * a), n = 16, hw = W / 2, hh = S.geo.H / 2, tick = Math.floor(u * 14), r = lerp(1, 0.27, e), pt = [];
    for (let i = 0; i < n; i++) { const an = i / n * TAU + 0.2, c = Math.cos(an), s = Math.sin(an), box = Math.min(hw / Math.abs(c), hh / Math.abs(s)), R = lerp(box, 58, e) * (1 + 0.32 * Math.sin(Math.PI * a) * noise1(i * 3.1 + tick * 1.7, 4) + 0.12 * a * noise1(i * 5 + tick, 9)); pt.push([c * R, s * R]); }
    g.save(); g.translate(b * 250, -Math.sin(b * 2.2) * 210 + b * b * 330); g.rotate(b * 5 + a * 0.4); const z = 1 - b * 0.35; g.scale(z, z);
    g.beginPath(); pt.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke(); g.save(); g.clip(); g.scale(r, r); g.drawImage(w.cv, -S.pw / 2 / S.k, -S.ph / 2 / S.k, S.pw / S.k, S.ph / S.k); g.restore();
    const m = n / 2, ring = [], mid = [noise1(tick, 3) * 9 * e, noise1(tick, 5) * 9 * e], face = (p, q, o, id) => {    // folds, not a fan: outer teeth, an inner ring, a knot
      if ((id * 7 + 3) % 17 > a * 21) return; const x = (p[0] + q[0] + o[0]) / 3, y = (p[1] + q[1] + o[1]) / 3, l = -(x + y) / (90 + hw * (1 - e)) + noise1(id * 2.7, 6) * 0.9;
      g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.lineTo(...o); g.closePath(); g.fillStyle = l > 0.3 ? LIGHT : l > -0.35 ? '#d8ccb2' : INK; g.fill(); g.lineWidth = 1.8; g.stroke();
    };
    for (let j = 0; j < m; j++) { const p = pt[j * 2 + 1], k = 0.5 + 0.2 * noise1(j * 3.7 + Math.floor(tick / 2), 8); ring.push([p[0] * k + noise1(j * 5.1, 9) * 16 * e, p[1] * k + noise1(j * 4.3, 10) * 16 * e]); }
    for (let j = 0; j < m; j++) { const o = ring[j], o2 = ring[(j + 1) % m], i = j * 2; face(pt[i], pt[i + 1], o, j); face(pt[i + 1], pt[(i + 2) % n], o, j + 8); face(o, o2, pt[(i + 2) % n], j + 16); face(o, o2, mid, j + 24); }
    g.restore();
  }

  // ================================================================ playing events
  const paceOf = (step) => Math.max(0.36, 1 / (1 + 0.34 * (Math.max(1, step) - 1)));
  const place = (id, o) => (Fx() ? Fx().gadget(id, o) : Promise.resolve());
  const wait = (s) => clock.wait(s);
  const pan = (c) => ({ pan: clamp(cell(c.r, c.c).x / 260, -0.8, 0.8) });
  const say = (x, y, str, o) => { if (Fx()) Fx().word(x, y, str, o); };

  /* ---- the tempo of a score
     Late in a day a tally has sixty entries and a turn has about two seconds. So the entries are dealt into beats: squares
     ripple by in a handful, everything small lands together with its neighbours, anything big gets a beat of its own, and
     the multipliers always come one at a time, last. Beats get shorter and shorter; then a held breath; then the slam. */
  const kindOf = (q) => (q.xpress ? 'times' : q.r !== undefined ? 'square' : q.press ? 'press' : 'ink');
  const ROOM = [{ square: 6, ink: 3, press: 3, times: 5 }, { square: 3, ink: 1, press: 2, times: 3 }, { square: 2, ink: 1, press: 1, times: 2 }];
  const LONG = { square: 0.05, ink: 0.075, press: 0.08, times: 0.13 };
  function beats(e) {
    if (e.repeat || !e.lines.length) return e.tally.length ? [{ kind: 'all', from: 0, to: e.tally.length - 1 }] : [];
    const room = ROOM[clamp(e.step - 1, 0, 2)], out = [], run = {};
    e.tally.forEach((q, i) => { const kind = kindOf(q), b = { kind, from: i, to: i, w: kind === 'times' ? Math.abs(q.xpress - 1) : Math.abs(q.ink || q.press || 0) }; out.push(b); run[kind] = (run[kind] || 0) + 1; });
    for (const kind in run) while (run[kind] > room[kind]) {     // the two smallest neighbours share a beat until there is room
      let at = -1, least = Infinity; for (let i = 0; i + 1 < out.length; i++) if (out[i].kind === kind && out[i + 1].kind === kind && out[i].w + out[i + 1].w < least) { least = out[i].w + out[i + 1].w; at = i; }
      if (at < 0) break; out[at].to = out[at + 1].to; out[at].w = least; out.splice(at + 1, 1); run[kind]--;
    }
    return out;
  }
  /* When everything in a score lands, in seconds from the moment it is played:
     {beats: [{kind, from, to, t}], at: [one time per tally entry], hold, breath, slam, end}. The biggest blow of a turn, if it is a big one,
     gets a breath before it: nothing moves, nothing is counted, and they can see it coming */
  function timing(e) {
    /* it is the player's own stroke, or the ink running on by itself: then the brush does the counting, and everything is on the paper when it gets to their face */
    const blade = S && S.blade.get(e); if (blade !== undefined) { const L = beats(e), at = [], n = L.length; L.forEach((b, i) => { b.t = blade * 0.85 * (i / Math.max(1, n)); b.d = 0; for (let k = b.from; k <= b.to; k++) at[k] = b.t; }); return { beats: L, at, hold: blade * 0.9, breath: 0, slam: blade, end: blade + (S.more.has(e) ? 0.03 : [0.07, 0.09, 0.13, 0.18, 0.24, 0.3][e.tier || 0]) }; }
    const p = (S && S.paces.get(e)) || paceOf(e.step), list = beats(e), small = list.filter((b) => b.kind !== 'times'), big = list.length - small.length, at = [], span = [0, 0];
    list.forEach((b, i) => { const j = i - small.length; b.d = b.kind === 'all' ? 0.04 : j < 0 ? LONG[b.kind] * (1 - 0.5 * i / small.length) : LONG.times * (1 - 0.1 * j); span[j < 0 ? 0 : 1] += b.d; });
    const fit = [Math.min(1, 0.38 / (span[0] || 1)), Math.min(1, 0.4 / (span[1] || 1))];
    let t = (e.repeat ? 0.02 : e.lines.length ? 0.07 + 0.025 * Math.min(3, e.lines.length - 1) : 0.03) * p;
    list.forEach((b, i) => { b.t = t; for (let k = b.from; k <= b.to; k++) at[k] = t; t += b.d * fit[i < small.length ? 0 : 1] * p; });
    const breath = S && S.big === e ? (e.tier > 3 ? 0.5 : 0.35) : 0, slam = t + breath + (e.repeat ? 0.02 : 0.04 + (e.step < 2 ? 0.012 * (e.tier || 0) : 0)) * (big ? 1 : 0.8);
    return { beats: list, at, hold: t, breath, slam, end: slam + (0.13 + (e.tier || 0) * 0.035) * p };
  }
  /* The presenter knows the whole turn before it starts. A long chain is told faster from the second link on, so that ten
     links take hardly longer than four, and a short one is not rushed. Board.script(events) before the first of them */
  function script(events) {
    events.forEach((e, i) => { const w = events[i - 1]; if (e.t === 'rub' && e.saved && w && w.t === 'trinket' && w.r !== undefined) { e.said = true; events[i - 1] = e; events[i] = w; } });      // whoever holds an X down for you says so when the rubber is on it, not before
    if (!S) return; S.busy = S.stale = true; S.paces = new Map(); S.gaps = new Map(); S.sum = 0; S.big = null; if (S.lead && events.some((e) => e.t === 'mark' && e.src === 'tap')) S.lead.off = undefined;      // the finger went up and the X is on its way: the pencil waits for the ink
    /* a run of marks from the same hand is one ripple, however many there are; O's overlap, unless a line of theirs is about to be drawn through the last of them */
    for (let i = 0; i < events.length;) { let j = i; const e = events[i]; while (j < events.length && events[j].t === 'mark' && events[j].src === e.src) j++; if (j > i + 1 && e.src !== 'foe') for (let k = i; k < j; k++) S.gaps.set(events[k], 0.2 / (j - i) * (1.3 - 0.6 * (k - i) / (j - i))); else if (j > i && e.src === 'foe') for (let k = i; k < j; k++) S.gaps.set(events[k], k === j - 1 && events[j] && events[j].t === 'foeLine' ? 0.2 : 0.11); i = Math.max(j, i + 1); }
    const list = events.filter((e) => e.t === 'score'), len = (e) => timing(e).end + 0.1 * paceOf(e.step), most = list.reduce((a, e) => (!e.wasted && e.tier > 2 && (!a || e.damage > a.damage) ? e : a), null); if (list.length < 2) { S.big = most; return; }
    const each = list.map((e, i) => { S.paces.set(e, i ? Math.min(paceOf(e.step), paceOf(i + 1)) : list.length > 2 ? 0.85 : 1); return len(e); }), rest = each.slice(1).reduce((a, b) => a + b, 0), want = Math.min(0.76, 0.34 + 0.09 * list.length), k = clamp(want / rest, 0.3, 1);
    if (k < 1) list.forEach((e, i) => { if (i) S.paces.set(e, S.paces.get(e) * k); });
    S.big = most;
  }

  const SPECIAL_ENTRY = {                                    // how an uninvited O arrives
    cavalry(m, i) { const d = m.c < S.cols / 2 ? -1 : 1; anim(m, 0.24, (P0, u) => { P0.x += d * (1 - u) * 190; P0.lift += Math.abs(Math.sin(u * Math.PI * 2.5)) * 22 * (1 - u); P0.rot += d * Math.sin(u * 14) * 0.12 * (1 - u); }, { done: () => land(m, 1.6) }); if (Fx()) Fx().dust(cell(m.r, m.c).x + d * 60, cell(m.r, m.c).y + 20, 6); },
    mouse(m) { const an = m.seed; anim(m, 0.26, (P0, u) => { P0.x += Math.cos(an) * (1 - u) * 150 + Math.sin(u * 30) * 5 * (1 - u); P0.y += Math.sin(an) * (1 - u) * 90; }, { done: () => land(m, 0.6) }); },
    apple(m) { anim(m, 0.2, (P0, u) => { P0.y -= (1 - u * u) * 330; }, { done: () => { anim(m, 0.26, squash); land(m, 3); Stage.shake(0.35); sfx('land', { step: 2 }); } }); },
  };
  const squash = (P0, u) => { const s = Math.sin(u * Math.PI * 1.5) * (1 - u); P0.sy *= 1 - 0.42 * s; P0.sx *= 1 + 0.32 * s; P0.y += 12 * s; };

  /* how a mark goes, by what did it. Returns seconds until the next thing may happen */
  const GONE = {
    eraser(m) { leave(m, 0.42, (P0, u) => { P0.x += Math.sin(u * 40) * 5 * (1 - u); P0.k0 = Math.floor(u * 7) / 7; P0.rot += Math.sin(u * 40) * 0.04; }); return 0.3; },
    computers(m, i) { leave(m, 0.26, (P0, u) => { P0.k = 1 - u; P0.x += (Math.floor(u * 9) % 2) * 5; }, { delay: i * 0.05 }); return 0.16; },
    math(m, i) { leave(m, 0.34, (P0, u) => { P0.sx *= 1 - inCubic(u); P0.sy *= 1 - inCubic(u) * 0.6; P0.rot += u * 2; }, { delay: i * 0.04 }); return 0.2; },
    chemistry(m) { const q = cell(m.r, m.c); if (Fx()) Fx().bubbles(q.x, q.y, 9); leave(m, 0.5, (P0, u) => { P0.sy *= 1 + u * 0.5; P0.sx *= 1 - u * 0.75; P0.y += u * 24; P0.a = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4; }); return 0.22; },
    literature(m, i) { leave(m, 0.75, (P0, u) => { const e = u * u; P0.y -= e * 520; P0.x += Math.sin(u * 5 + i) * 46 * u; P0.rot += Math.sin(u * 9) * 0.3; }, { fly: true, delay: i * 0.08 }); return 0.26; },
    myth(m, i) { const q = cell(m.r, m.c); if (Fx()) Fx().burst(q.x, q.y, { n: 16, color: INK, speed: 260 }); leave(m, 0.3, (P0, u) => { P0.x += noise1(clock.t * 60, 1) * 7; P0.sx *= 1 + 0.25 * (1 - u); P0.sy *= 1 - u * 0.8; P0.a = u < 0.7 ? 1 : 0; }); return 0.2; },
    physics(m) { leave(m, 0.18, (P0, u) => { P0.sy *= 1 - 0.9 * u; P0.sx *= 1 + 0.6 * u; P0.y += u * 30; }); return 0.1; },
    lunch(m) { leave(m, 0.16, (P0, u) => { P0.sy *= 1 - 0.85 * u; P0.sx *= 1 + 0.4 * u; }); return 0.08; },
    astronomy(m) { leave(m, 0.4, (P0, u) => { const s = 1 - inCubic(u); P0.sx *= s; P0.sy *= s; P0.rot += u * u * 9; }); return 0.24; },
    principalsPhone(m, i, n) {                               // single file, no running
      leave(m, 1.15, (P0, u) => { const x = Math.max(0, u - i * 0.03) * 620; P0.x += x; P0.lift += Math.abs(Math.sin(x * 0.075)) * 9; P0.rot += Math.sin(x * 0.075) * 0.13; legs(P0, x); }, { fly: true, delay: i * 0.07 }); return i === n - 1 ? 0.45 : 0;
    },
    dodgeball: (m, i, n, e) => fling(m, e.flat || 0, 0.05 * i, 0.12),
    gym: (m, i, n, e) => fling(m, e.flat || 0, 0, 0.12),
    firecracker: (m, i) => fling(m, null, i * 0.05, 0.14),
    crumple: () => 0,
    rub(m) { if (!BT.Eraser || !BT.Eraser.sink(m.r, m.c)) return vanish(m); leave(m, 0.01, hide); return 0.07; },      // it is smeared already, and that is what goes into the paper
  };
  /* what a blow is called: by how many lines went off in it. Board.named: the thumb has made it so many itself, and it has been called that already */
  const BLOWS = ((BT.Rules.WORDS || {}).calls || {}).lines || ['', '', 'DOUBLE'];
  /* The brush went through an O: two halves, the cut is where the brush was. They fly apart, turn over and are gone before the blow lands */
  function halves(g, t) {
    S.halves = S.halves.filter((h) => t < h.t0 + 0.42); for (const h of S.halves) { const u = (t - h.t0) / 0.42, z = 1 - inCubic(clamp((u - 0.55) / 0.45)), s = h.size; for (const d of [-1, 1]) { g.save(); const out = (6 + 46 * outCubic(u)) * d, go = 70 * u * h.f; g.translate(h.x - Math.sin(h.an) * out + Math.cos(h.an) * go, h.y + Math.cos(h.an) * out + Math.sin(h.an) * go + 120 * u * u); g.rotate(d * u * 2.1 * h.spin); g.scale(z, z); g.rotate(h.an); g.beginPath(); g.rect(-s, d > 0 ? 0 : -s, s * 2, s); g.clip(); g.rotate(-h.an); g.drawImage(h.img, -s * 0.75, -s * 0.75, s * 1.5, s * 1.5); g.restore(); } }
  }
  function slice(c, an) {
    const m = on(c.r, c.c); if (!m || m.who !== 'O') return false; const q = cell(c.r, c.c); S.halves.push({ img: Mark.sprite(m, inkAt(c.r, c.c).edge, S.pal), x: q.x, y: q.y, size: q.size, an, t0: clock.t, spin: m.seed % 2 ? 1 : -1, f: 1 }); drop(m); S.danger.forEach((l) => { if (l.cells.some((k) => k.r === c.r && k.c === c.c)) l.on = false; });
    if (Fx()) { Fx().burst(q.x, q.y, { n: 7, color: RED, speed: 260, size: 5, dir: an }); } shove(Math.cos(an) * 90, Math.sin(an) * 90); sfx('erase', { vol: 0.3, pitch: 9 }); sfx('pop', { vol: 0.5, pitch: 3 }); return true;
  }
  /* Whoever scores goes again: the pencil is back in your hand. A quick wave runs out from the line over every square that is free: here, or here, or here */
  function wave(g, t) {
    const L = S.wave; if (!L) return; let any = false; for (const q of L.at) { const u = (t - L.t0 - q.d) / 0.3; if (u >= 1) continue; any = true; if (u <= 0) continue; const c = cell(q.r, q.c), s = c.size * Mark.BOX / 100 * 0.66 * (u < 0.35 ? outBack(u / 0.35) : 1 - inCubic((u - 0.35) / 0.65)); if (s > 2) g.drawImage(Mark.lead((q.r * 3 + q.c) % 4, inkAt(q.r, q.c).edge > 0), c.x - s / 2, c.y - s / 2, s, s); } if (!any) S.wave = null;
  }
  const walking = [];
  function legs(P0, x) { walking.push([P0.x, P0.y - P0.lift, x]); }
  function fling(m, flat, delay, hold) {                     // knocked clean off the page
    const q = cell(m.r, m.c), an = flat !== null && flat !== undefined && flat !== 0 ? (flat === 1 ? 0 : flat === -1 ? Math.PI : flat) : Math.atan2(q.y - 20, q.x) , vx = Math.cos(an) * 700 + (m.seed % 7 - 3) * 24, vy = Math.sin(an) * 480 - 330, spin = (m.seed % 2 ? 1 : -1) * (9 + m.seed % 5);
    leave(m, 0.8, (P0, u) => { const t = u * 0.8; P0.x += vx * t; P0.y += vy * t + 900 * t * t; P0.rot += spin * t; }, { fly: true, delay }); return hold;
  }
  function vanish(m) { const q = cell(m.r, m.c); if (Fx()) Fx().scraps(q.x, q.y, 7, m.who === 'X' ? BLUE : RED); leave(m, 0.16, (P0, u) => { P0.sx *= 1 + 0.3 * u; P0.sy *= 1 + 0.3 * u; P0.a = 1 - u; }); return 0.12; }

  /* how a mark travels, by who moved it */
  const TRAVEL = {
    slide(m, a, b, i, o) { const d = o.dur || 0.2; anim(m, d, (P0, u) => { const e = outBack(u); P0.x += (a.x - b.x) * (1 - e); P0.y += (a.y - b.y) * (1 - e); P0.rot += Math.sin(u * Math.PI) * 0.12 * Math.sign(b.x - a.x || 1); }, { done: () => land(m, 0.5) }); return d; },
    wrap(m, a, b, i, o) {                                    // off one edge, back in at the other
      const v = a.x === b.x, k = S.geo.cell, s = v ? Math.sign(a.y - b.y) : Math.sign(a.x - b.x);
      anim(m, 0.26, (P0, u) => { if (u < 0.5) { const e = inCubic(u * 2); P0.x = a.x + (v ? 0 : s * k * 0.75 * e); P0.y = a.y + (v ? s * k * 0.75 * e : 0); const z = 1 - e; if (v) P0.sy *= z; else P0.sx *= z; } else { const e = outBack(u * 2 - 1), z = clamp(e); P0.x = b.x - (v ? 0 : s * k * 0.75 * (1 - e)); P0.y = b.y - (v ? s * k * 0.75 * (1 - e) : 0); if (v) P0.sy *= z; else P0.sx *= z; } }); return 0.24;
    },
    hop(m, a, b) { anim(m, 0.34, (P0, u) => { P0.x += (a.x - b.x) * (1 - u); P0.y += (a.y - b.y) * (1 - u); P0.lift += Math.sin(u * Math.PI) * S.geo.cell * 0.62; P0.rot += Math.sin(u * Math.PI * 2) * 0.16; }, { done: () => { anim(m, 0.2, squash); land(m, 0.8); } }); return 0.3; },
    scurry(m, a, b) { anim(m, 0.24, (P0, u) => { const e = u * u * (3 - 2 * u); P0.x += (a.x - b.x) * (1 - e) + Math.sin(u * 32) * 3.5 * (1 - u); P0.y += (a.y - b.y) * (1 - e); P0.rot += Math.sin(u * 32) * 0.16 * (1 - u); }); return 0.2; },
    fall(m, a, b) { const n = Math.abs(b.y - a.y) / S.geo.cell, d = 0.15 * Math.sqrt(n) + 0.03; anim(m, d, (P0, u) => { P0.y += (a.y - b.y) * (1 - u * u); P0.sy *= 1 + 0.14 * u; }, { done: () => { anim(m, 0.24, squash); land(m, 0.8 + n * 0.5); if (Fx()) Fx().dust(b.x, b.y + b.size * 0.34, 3); sfx('land', pan(m)); } }); return d + 0.05; },
    pull(m, a, b) { const spin = (m.seed % 2 ? 1 : -1); anim(m, 0.24, (P0, u) => { const e = inCubic(u); P0.x += (a.x - b.x) * (1 - e); P0.y += (a.y - b.y) * (1 - e); P0.rot += spin * Math.sin(u * Math.PI) * 0.7; const s = 1 - 0.3 * Math.sin(u * Math.PI); P0.sx *= s; P0.sy *= s; }, { done: () => land(m, 0.6) }); return 0.22; },
    blink(m, a, b) { anim(m, 0.3, (P0, u) => { const z = Math.floor(clock.t * 30) % 2; if (u < 0.5) { P0.x = a.x + z * 9 - 4; P0.y = a.y; P0.sx *= 1 + u; P0.sy *= 1 - u * 1.8; } else { P0.x = b.x + z * 9 * (1 - u) * 2; P0.sx *= 2 - u; P0.sy *= clamp(u * 2 - 0.9, 0.08, 1); } }, { done: () => land(m, 0.8) }); return 0.28; },
  };
  const MOVERS = { magnet: 'slide', geography: 'slide', pangaea: 'slide', physics: 'fall', myth: 'hop', biology: 'scurry', pocketVoid: 'pull', computers: 'blink', astronomy: 'slide' };
  const DROPS = new Set(['tap', 'foe', 'seatingChart', 'cheatSheet']);

  const PLAY = {
    turn(e) { S.pace = 1; S.heat = 0; S.turn = e.n; S.hover = null; S.ghosts.forEach((o) => { o.on = o.base = false; }); S.danger.forEach((l) => { l.on = false; }); },      // whatever was not written by now never will be
    intent(e) { S.pace = 1; S.on.forEach((m) => { m.hot = false; }); plan(e); S.heat = 0; S.ghosts.forEach((q, i) => clock.at(q.t0, () => sfx('pencil_in', pan(q)))); },
    say() {}, candy(e) { S.paid = e.src === 'apple' && e.delta < 0 ? -e.delta : 0; }, confiscate() {}, returned() {}, heal() {}, choose() {}, hold() {}, strike() {},
    again() { const o = S.mid || { x: 0, y: 0 }, at = []; for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) { const k = key(r, c), q = cell(r, c); if (!S.on.has(k) && !S.holes.has(k) && !S.covers.has(k)) at.push({ r, c, d: Math.hypot(q.x - o.x, q.y - o.y) / 1500 }); } S.wave = { t0: clock.t, at }; sfx('again'); return 0; },
    loaded(e) { load(e.lines, false, e.total === undefined ? null : e); if (e.same) { sfx('press_up', { step: 1, vol: 0.5 }); return 0; } if (e.n > (e.was || 0) || (e.n && e.n === e.was)) { sfx('line_loaded', { step: e.n }); bump(0, 0, 0.8 + 0.5 * e.n); } return 0; },
    eraser(e) { return BT.Eraser ? BT.Eraser.play(e) : 0; }, rub(e) { return BT.Eraser ? BT.Eraser.play(e) : 0; },
    /* something of yours has done its work on this square. That is good news every time, and the word says so, in your ink. The apple pays the eraser off: one sees the candy go over */
    trinket(e) {
      if (e.r === undefined) return; const m = on(e.r, e.c), q = cell(e.r, e.c), apple = e.text === 'thanks', n = apple ? S.paid || 0 : 0; S.paid = 0; if (m) anim(m, 0.4, shiver(9));
      if (e.text !== 'one more') say(q.x, q.y - q.size * 0.4, apple ? (n ? 'PAID!' : 'ALREADY PAID') : e.text ? e.text.toUpperCase() + '!' : 'IT STAYS!', { size: 32, color: BLUE_L });      // one more: the game says that itself
      if (n && Fx() && !Stage.calm) Fx().candy({ x: Stage.view.W * 0.5, y: Stage.view.H - 30 }, Stage.pageToScreen(q.x, q.y), n); sfx('shield'); return 0.12;
    },

    mark(e) {
      const old = on(e.r, e.c); if (old && old.early && e.who === 'X') { S.marks.delete(old.id); Object.assign(old, { id: e.id, kind: e.kind || null, star: !!e.star, lam: e.lam > 0, root: !!e.root, early: false }); S.marks.set(old.id, old); S.dirty = true; return 0; }      // the pen has written it already
      if (old) drop(old);
      const m = add(e), q = cell(e.r, e.c), X = e.who === 'X', from = S.last ? cell(S.last.r, S.last.c) : null;
      S.preview = null; if (outside(e)) roomy(true); if (e.src !== 'tap') evict(e.r, e.c);
      if (e.src === 'tap') {
        const L = S.lead || (S.queue && S.queue.off === undefined ? S.queue : null), h = (L && L.h) || 0; S.last = { r: e.r, c: e.c }; S.heat = 1; S.traps.clear(); S.probe = NONE; if (L) { m.v = L.v; m.fat = h > 0.3; m.core = h > 0.12 ? h : 0; }
        if (!S.hover || S.hover.r !== e.r || S.hover.c !== e.c) blunder(e); else S.hover.held = true; S.lead = S.queue = null; press(m, h, L && (L.r !== e.r || L.c !== e.c) ? cell(L.r, L.c) : null); sfx('draw_x1', pan(e)); clock.in(0.045, () => sfx('draw_x2', pan(e)));
        if (m.star || m.lam || m.root || m.kind) clock.in(0.14, () => { if (Fx()) Fx().ring(q.x, q.y, q.size, S.pal.world ? S.pal.accent : INK); sfx('sparkle'); });
        return 0.13;
      }
      if (e.src === 'foe') {
        const enter = SPECIAL_ENTRY[e.kind];
        const gap = S.gaps.get(e) || 0.2; if (enter && e.kind !== 'apple') { enter(m); sfx('draw_o', pan(e)); return Math.max(0.16, gap); }
        ink(m, 0.2); sfx('draw_o', pan(e)); return gap;
      }
      if (!X) { const enter = SPECIAL_ENTRY[e.kind]; if (enter) enter(m); else ink(m, 0.12); sfx('draw_o', pan(e)); return 0.09; }
      if (DROPS.has(e.src)) { ink(m, 0.1, { force: 0.6 }); sfx('draw_x1', pan(e)); return Math.min(0.08, S.gaps.get(e) || 1); }
      /* the ink gives one back. Everything else a gadget or a trinket did: its own entrance, then ink */
      anim(m, 9, hide); 
      const root = e.src === 'beanstalk' ? [...S.on.values()].filter((z) => z.root && z !== m).map((z) => cell(z.r, z.c)).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0] : null;
      const here = place(e.src, { from: root || from, cells: [e] }).then(() => { S.due--; m.anims = []; if (e.src === 'bleed') surface(m); else ink(m, 0.1, { force: 1.2 }); sfx('draw_x2', pan(e)); });
      S.due++; S.late = here; S.owed += Math.min(0.065, (S.gaps.get(e) || 1) * 0.8) * S.pace;
      if (S.owed < 0.03) return 0; const owed = S.owed; S.owed = 0; return wait(owed);                     // a run of them ripples; the next score waits for the last
    },

    rattled(e) {
      const o = S.ghosts.find((g) => !g.from && !g.go && g.pr === e.r && g.pc === e.c), q = cell(e.r, e.c), m = on(e.r, e.c); sfx('rattled', pan(e));
      if (o) { const side = o.c >= S.cols - 1 ? -1 : 1, z = o.shoved ? outBack(o.gone) * S.geo.cell : 0; o.go = { t0: clock.t, dur: e.to ? 0.28 : 0.34, to: e.to, x: (o.x === null ? q.x : o.x) + z * 0.43 * side, y: (o.y === null ? q.y : o.y) + z * (o.r <= 0 ? 0.24 : -0.4) }; if (e.to) evict(e.to.r, e.to.c); }
      if (m) anim(m, 0.3, shiver(7));
      say(q.x, q.y - q.size * 0.46, e.to ? pickWord(['MINE!', 'MY SEAT!', 'SCOOT!', 'RATTLED!'], e) : pickWord(['STUMPED!', 'BLANKED!', 'NOT TODAY!'], e), { size: 34, color: BLUE_L });
      return e.to ? 0.24 : 0.28;
    },

    move(e) {
      const mv = e.moves.map((v) => ({ m: S.marks.get(v.id) || on(v.from.r, v.from.c), v })).filter((x) => x.m), style = MOVERS[e.src] || 'slide', gadget = e.src === 'magnet' || e.src === 'pangaea';
      mv.forEach(({ m }) => { if (S.on.get(key(m.r, m.c)) === m) S.on.delete(key(m.r, m.c)); });
      const go = () => {
        let most = 0;
        mv.forEach(({ m, v }, i) => {
          if (!v.to) { S.on.set(key(v.from.r, v.from.c), m); GONE.astronomy(m); return; }
          const a = cell(v.from.r, v.from.c), b = cell(v.to.r, v.to.c); m.r = v.to.r; m.c = v.to.c; S.on.set(key(m.r, m.c), m);
          const far = Math.max(Math.abs(v.to.r - v.from.r), Math.abs(v.to.c - v.from.c)) > 1, how = far && style === 'slide' && (e.src === 'geography' || e.src === 'pangaea') ? 'wrap' : style;
          const d = TRAVEL[how](m, a, b, i, { dur: e.src === 'magnet' ? 0.13 : 0 }); if (d > most) most = d;
        });
        S.dirty = true; refresh();
        sfx(style === 'fall' ? 'whoosh' : style === 'hop' ? 'flap' : style === 'blink' ? 'key' : 'slide', { vol: 0.7 });
        if (Fx() && (e.src === 'geography' || e.src === 'astronomy') && mv.length > 3) { Stage.shake(0.22); sfx('atk_' + e.src, { vol: 0.35 }); }
        return wait(most * (style === 'fall' ? 1 : S.pace) + 0.03);
      };
      if (gadget && mv.length) return place(e.src, { from: cell(mv[0].v.from.r, mv[0].v.from.c), cells: mv.map((x) => x.v.to).filter(Boolean), moves: e.moves }).then(go);
      if (e.src === 'pocketVoid') place('pocketVoid', { cells: [] });
      return go();
    },

    destroy(e) {
      const list = e.cells.map((c) => S.marks.get(c.id) || on(c.r, c.c)).filter((m, i) => m && !m.early && m.who === (e.cells[i].who || m.who)), how = GONE[e.src] || vanish;
      if (!list.length) return 0;
      const flat = list.length && (e.src === 'dodgeball' || e.src === 'gym') ? S.ballDir || 1 : 0;
      const go = () => { let most = 0; list.forEach((m, i) => { most = Math.max(most, how(m, i, list.length, { flat })); }); S.dirty = true; if (!GADGET_SFX[e.src]) sfx(e.src === 'computers' ? 'key' : 'pop', pan(e.cells[0])); return wait(most * Math.max(0.6, S.pace)); };
      return GADGET_SFX[e.src] ? place(e.src, { cells: e.cells }).then(go) : go();
    },

    flip(e) {
      const go = () => {
        e.cells.forEach((c, i) => {
          const m = S.marks.get(c.id) || on(c.r, c.c); if (!m) return;
          const swap = () => { m.who = c.to; m.kind = c.kind !== undefined ? c.kind : e.src === 'art' ? 'paint' : null; m.star = m.lam = m.root = m.fat = false; m.v = Mark.pick(m.who, m.seed); S.dirty = true; };
          let done = false; const turn = e.src === 'mastersBrush' || e.src === 'art';
          if (turn) { clock.in(i * 0.07, () => { swap(); ink(m, 0.14, { force: 1.4 }); if (Fx()) Fx().burst(cell(m.r, m.c).x, cell(m.r, m.c).y, { n: 9, color: c.to === 'X' ? BLUE : RED, speed: 190 }); }); }
          else anim(m, 0.3, (P0, u) => { if (u > 0.5 && !done) { done = true; swap(); } P0.sx *= Math.max(0.05, Math.abs(Math.cos(u * Math.PI))); P0.lift += Math.sin(u * Math.PI) * 26; }, { t0: clock.t + i * 0.07, done: () => { if (!done) swap(); land(m, 1.2); } });
        });
        sfx(e.cells[0].to === 'X' ? 'draw_x2' : 'draw_o', pan(e.cells[0])); return wait((0.2 + e.cells.length * 0.06) * S.pace);
      };
      return e.src === 'mastersBrush' || e.src === 'flask' ? place(e.src, { cells: e.cells }).then(go) : go();
    },

    block(e) { e.cells.forEach((c, i) => { evict(c.r, c.c); clock.in(i * 0.06, () => { S.covers.set(key(c.r, c.c), { r: c.r, c: c.c, kind: e.kind, t0: clock.t }); const q = cell(c.r, c.c); bump(q.x, q.y, 1.4); if (Fx() && e.kind !== 'popup') Fx().burst(q.x, q.y, { n: 9, color: S.pal.world ? (e.kind === 'slop' ? S.pal.deep : S.pal.accent) : INK, speed: 170 }); sfx(e.kind === 'popup' ? 'deny' : e.kind === 'sealed' ? 'stamp' : 'bubble', pan(c)); }); }); return 0.12 + Math.min(3, e.cells.length) * 0.03; },
    unblock(e) { e.cells.forEach((c) => { const h = S.covers.get(key(c.r, c.c)); if (h) h.end = clock.t; }); return 0.04; },
    hole(e) {
      const go = () => { e.cells.forEach((c) => { const m = on(c.r, c.c), q = cell(c.r, c.c); if (m) vanish(m); evict(c.r, c.c); S.covers.delete(key(c.r, c.c)); S.holes.set(key(c.r, c.c), { r: c.r, c: c.c, src: e.src, t0: clock.t }); S.dirty = true; if (Fx()) Fx().scraps(q.x, q.y, 9, SHEET); bump(q.x, q.y, 3); }); Stage.shake(0.25); if (e.src === 'principal') sfx('page_tear'); return wait(0.16); };
      return e.src === 'fork' ? place('fork', { cells: e.cells }).then(go) : go();
    },
    unhole(e) { e.cells.forEach((c) => { const h = S.holes.get(key(c.r, c.c)); if (h) h.end = clock.t; }); S.dirty = true; return 0.05; },

    score(e) { return S.due > 0 && !S.blade.has(e) ? S.late.then(() => wait(0.05 * S.pace)).then(() => wait(PLAY.tallyUp(e))) : PLAY.tallyUp(e); },
    tallyUp(e) {
      const T = timing(e), p = S.paces.get(e) || paceOf(e.step), now = clock.t, seen = {}, W0 = S.pal.world, chain = e.step > 1, spent = !!e.wasted, loud = e.step > 2, on1 = new Map(T.beats.map((b, j) => [b.from, j])), firstTimes = T.beats.findIndex((b) => b.kind === 'times'); S.pace = p; S.preview = null;
      const whipColor = spent ? '#b5a78f' : !W0 || !chain ? INK : e.step % 2 ? S.pal.accent : S.pal.deep, popColor = spent ? '#cdbfa4' : loud ? (e.step % 2 ? BLUE_D : BLUE) : !W0 || !chain ? INK : e.step % 2 ? INK : S.pal.accent;
      let cx = 0, cy = 0, n = 0;
      const cut = S.blade.has(e); e.lines.forEach((ln, i) => { if (!cut) { slash(ln, now + i * 0.055 * p, 0.12 * p, whipColor); clock.in(i * 0.055 * p, () => { sfx('line_slash', { pan: 0, pitch: Math.min(12, (e.step - 1) * 2 + i) }); bump((i % 2 ? 1 : -1) * 90, 0, 1.4); }); } ln.cells.forEach((c) => { const q = cell(c.r, c.c); cx += q.x; cy += q.y; n++; }); });
      if (n) { cx /= n; cy /= n; } S.mid = { x: cx, y: cy }; (e.stickers || NONE).forEach((q, i) => { if (q.id !== 'goldStar') clock.in(0.05 * i * p, () => perk(q)); });
      if (chain) { if (!Board.follow) sfx('chain', { step: e.step - 1 }); if (Fx()) Fx().chain(e.step); }
      if (e.repeat || e.src) { const list = [...new Set(e.lines.flatMap((l) => l.cells.map((c) => key(c.r, c.c))))]; place(e.src, { cells: e.lines.flatMap((l) => l.cells), quiet: list.length }); }
      const hot = [...new Map(e.lines.flatMap((l) => l.cells).map((c) => [key(c.r, c.c), c])).values()]; let charge = 0;
      const lead = Board.follow, note = (id, o) => { if (!lead) sfx(id, o); };
      const entry = (it, i) => {
        const j = on1.get(i), lead1 = j !== undefined, k = lead1 && it.xpress ? j - firstTimes : 0;      // the first of its beat makes the noise and the bump for all of them
        if (it.r !== undefined) {
          const id = key(it.r, it.c), again = (seen[id] = (seen[id] || 0) + 1), m = on(it.r, it.c), q = cell(it.r, it.c);
          if (m) { m.hot = !spent; anim(m, 0.2, punch(spent ? 0.1 : 0.3 + 0.08 * again)); S.pops.push({ r: it.r, c: it.c, t0: clock.t, dur: 0.2 * Math.max(0.7, p), color: popColor, rot: noise1(i * 3.3, 4) * 0.16 }); } else perk(it);      // the Rainbow has no mark to swell
          if (Fx() && !e.repeat && !loud && !spent) Fx().number(q.x, q.y - q.size * 0.3, '+' + BT.util.fmt(it.ink), { space: 'page', size: 26 + Math.min(16, i * 1.2 + e.step * 1.5) + again * 3, color: SHEET, dur: 0.5, rise: 30 });
          if (lead1) bump(q.x, q.y, 0.5);
        } else if (lead1) {                                  // trinkets and press: the whole line swells, and shakes harder every time
          charge += it.xpress ? 2.4 : 0.8; hot.forEach((c) => { const m = on(c.r, c.c); if (m) { m.hot = true; anim(m, 0.13, punch(it.xpress ? 0.3 + 0.07 * k : 0.1 + charge * 0.012)); anim(m, 0.2, shiver(Math.min(9, 1 + charge))); } });
          bump(0, 0, it.xpress ? 1.8 + k * 0.9 : 0.35); if (it.xpress) Stage.shake(Math.min(0.4, 0.12 + 0.07 * k));
        }
        if (it.sticker) (e.stickers || NONE).forEach((q) => { if (q.id === it.sticker) perk(q); });      // the star gets up on its own beat
        if (Board.onBeat) Board.onBeat(it, i, e);
        if (!lead1) return;
        if (it.xpress) { note('press_up', { step: 4 + k }); if (k) note('hit_s', { vol: 0.3 + 0.1 * k, pitch: k * 2 }); } else if (it.press) note('press_up', { step: j % 5 }); else note('tally', Object.assign({ step: j + (e.step - 1) * 2 }, it.r !== undefined ? pan(it) : null));
      };
      const slam = () => {
        /* they are already on their way up: it lands on nobody. The number is there, and that is all it is */
        if (spent) { note('hit_s', { vol: 0.35 }); if (Fx()) { Fx().number(cx, cy, BT.util.fmt(e.damage), { size: 44, color: '#b5a78f', dur: 0.5, rise: 14 }); Fx().dust(cx, cy + 10, 5); } return; }
        note(['hit_s', 'hit_s', 'hit_m', 'hit_l', 'hit_xl', 'hit_xl'][e.tier], { vol: 1, tier: e.tier, step: e.step, damage: (chain || e.repeat ? S.sum : 0) + e.damage }); if (e.lines.length > 1) note('combo' + Math.min(4, e.lines.length));
        const last = e.hp !== undefined && e.hp <= 0, sum = S.sum = (chain || e.repeat ? S.sum : 0) + e.damage;      // a chain is one long climb: what lands on them is everything so far
        if (Fx()) { Fx().slam(last ? Math.max(e.tier, S.pal.world ? 5 : 3) : e.tier, { x: cx, y: cy, step: e.step }); Fx().damage(sum, last && S.pal.world ? Math.max(3, e.tier) : e.tier, chain || e.repeat); if (last) Fx().finish(!!S.pal.world, e.tier, e.damage); else if (S.blade.has(e)) { if (e.lines.length > 1 && e.lines.length !== Board.named) Fx().callout(BLOWS[Math.min(e.lines.length, BLOWS.length - 1)], Math.min(5, Math.max(e.tier, e.lines.length)), { rank: 'combo', low: true, dur: 0.95 }); } else if (e.tier > 0 || e.lines.length > 1) Fx().callout(null, e.tier, { lines: e.lines.length, step: e.step, seed: e.damage }); }
        bump(0, 30, 2 + e.tier * 1.6); S.kick.vs -= 0.5 + 0.35 * e.tier; if (loud) flood(hot, cx, cy, e.step);
        e.lines.forEach((ln) => ln.cells.forEach((c) => { const m = on(c.r, c.c); if (m) anim(m, 0.22, (P0, u) => { const s = 1 - 0.2 * Math.sin(u * Math.PI); P0.sx *= 2 - s; P0.sy *= s; }); }));
      };
      if (T.breath) clock.in(T.hold, () => { hot.forEach((c) => { const m = on(c.r, c.c); if (m) anim(m, T.breath, (P0, u) => { const s = 1 - 0.12 * smooth(0, 1, u); P0.sx *= s; P0.sy *= s; P0.x += Stage.calm ? 0 : noise1(clock.t * 50, m.seed) * 2.2 * u; }); }); if (Board.onBreath) Board.onBreath(e, T.breath); });      // nobody moves
      if (lead) {                                            // the HUD is counting; we hit when it hits
        return new Promise((ok) => {
          const cue = S.cue = { e, entry, slam() { if (S.cue !== cue) return; S.cue = null; if (Fx() && !spent) Fx().throwInk(cx, cy, e.tier, 0.05); slam(); clock.in(T.end - T.slam, ok); } };
          clock.in(T.end + 3, () => cue.slam());             // never wait for somebody who left
        });
      }
      e.tally.forEach((it, i) => clock.at(now + T.at[i], () => entry(it, i)));
      if (!spent) clock.at(now + T.slam - 0.09, () => { if (Fx()) Fx().throwInk(cx, cy, e.tier, 0.09); });
      clock.at(now + T.slam, slam);
      return T.end;
    },

    clear(e) {
      const p = S.pace; S.whips.forEach((w) => { if (!w.end) w.end = clock.t + 0.02; });
      if (e.who === 'O') { e.cells.forEach((c, i) => { const m = on(c.r, c.c); if (m) leave(m, 0.36, (P0, u) => { P0.a = 1 - u; P0.sx *= 1 + u * 0.35; P0.sy *= 1 + u * 0.35; }, { delay: i * 0.03 }); }); return 0.16; }
      /* under they go: the ink lets go of its edges and the paper drinks it */
      e.cells.forEach((c, i) => { const m = on(c.r, c.c); if (!m) return; leave(m, 0.42 * Math.max(0.6, p), (P0, u) => { P0.a = u < 0.25 ? 1 : 1 - (u - 0.25) / 0.75; const s = u < 0.18 ? 1 + u * 0.5 : 1.09 - (u - 0.18) * 0.22; P0.sx *= s; P0.sy *= s; P0.y += u * 3; }, { delay: i * 0.012 }); });
      (e.stay || NONE).forEach((c) => { const m = on(c.r, c.c), q = cell(c.r, c.c); if (!m) return; m.lam = c.lam > 0; m.hot = false; anim(m, 0.3, (P0, u) => { P0.lift += Math.sin(u * Math.PI) * 24; P0.rot += Math.sin(u * TAU) * 0.12; }); if (Fx()) Fx().ring(q.x, q.y, q.size, S.pal.world ? S.pal.accent : INK); });
      return 0.05 * p;
    },
    stain(e) {
      const up = [], down = [];
      e.cells.forEach((c) => { const k = key(c.r, c.c), was = S.stain[k] || 0, b = S.blooms.find((x) => x.r === c.r && x.c === c.c), from = b ? b.to : was; if (c.stain > from) up.push({ r: c.r, c: c.c, from, to: c.stain, b }); else if (c.stain < from) down.push(c); });
      const slow = e.src === 'bleed', p = S.pace;
      up.forEach((s) => { S.wash[key(s.r, s.c)] = s.to; }); down.forEach((c) => { delete S.wash[key(c.r, c.c)]; });
      up.forEach((s, i) => { if (s.b) { s.b.to = s.to; return; } S.blooms.push({ r: s.r, c: s.c, from: s.from, to: s.to, t0: clock.t + i * (slow ? 0.03 : 0.022), dur: slow ? 0.9 : Math.max(0.42, 0.72 * p) }); });
      if (down.length) { down.forEach((c) => { S.blooms = S.blooms.filter((b) => b.r !== c.r || b.c !== c.c); if (c.stain) S.stain[key(c.r, c.c)] = c.stain; else delete S.stain[key(c.r, c.c)]; }); repaint(down); if (Fx()) down.forEach((c) => { const q = cell(c.r, c.c); Fx().wash(q.x, q.y, q.size); }); }
      if (up.length) sfx('stain', pan(up[0]));
      return slow ? 0.35 : 0.14 * p;
    },

    foeLine(e) {
      const T = 0.34; e.lines.forEach((ln, i) => { slash(ln, clock.t + i * 0.08, 0.14, RED); ln.cells.forEach((c, j) => clock.in(0.06 + i * 0.08 + j * 0.035, () => { const m = on(c.r, c.c), q = cell(c.r, c.c); if (m) { m.hot = true; anim(m, 0.26, punch(0.34)); } S.pops.push({ r: c.r, c: c.c, t0: clock.t, dur: 0.24, color: RED_D, rot: noise1(j, 2) * 0.2 }); if (Fx()) Fx().burst(q.x, q.y, { n: 5, color: RED, speed: 200 }); })); });
      S.ghosts = S.ghosts.filter((o) => !o.go); S.danger.forEach((l) => { l.on = false; }); sfx('foe_line'); clock.in(0.2, () => { Stage.shake(0.6); bump(0, -80, -3); }); return T;
    },
    /* what it really cost: something may have softened it since the line went through */
    hit(e) { if (e.src !== 'line') { Stage.shake(0.4); bump(0, 0, 3); } if (Fx() && e.hearts) Fx().hurt(e.hearts); sfx('heart_bite', { step: e.hearts }); return e.src === 'line' ? 0.12 : 0.2; },

    special(e) {
      if (e.stage === 'telegraph') { S.special = announce(Object.assign({ in: 2 }, e)); sfx('special_warn'); Stage.shake(0.25); bump(0, 0, 2); return 0.24; }
      S.special = null; const sc = BT.Scenes && BT.Scenes[e.id], a = args(Object.assign({ in: 0 }, e));
      if (e.stage === 'fizzle') {                            // it comes flying all the same, and there is nobody there
        const q = a.cells[0] || { x: 0, y: 0, size: 80 }, F = sc && sc.attack && a.cells.length && !broken.has(e.id + 'attack') ? 0.3 : 0; if (F) S.attack = { t0: clock.t, dur: F, a, id: e.id, upto: Math.max(0.12, (sc.attack.hit || 0.42) - 0.075) };      // up to the moment before it lands
        clock.in(F, () => { sfx('shield'); (a.cells.length ? a.cells : [q]).forEach((c) => { if (!Fx()) return; Fx().dust(c.x, c.y, 7); Fx().ring(c.x, c.y, c.size * 0.5, SHEET); Fx().sparks(c.x, c.y, 3, S.pal.world ? S.pal.accent : LIGHT, { speed: 120 }); }); bump(q.x, q.y, 0.8); say(q.x, q.y - 10, pickWord(['DODGED!', 'MISSED ME!', 'NOBODY HOME', 'NOT EVEN CLOSE'], { r: a.cells.length, c: S.turn || 0 }), { size: 44, color: BLUE_L, rank: 'fizzle' }); }); return F + 0.38;
      }
      const at = sc && sc.attack, dur = at ? at.dur || 0.8 : 0.62, hitAt = at ? at.hit || 0.55 : 0.5;
      S.attack = { t0: clock.t, dur, a, id: at ? e.id : null };
      sfx('special_fire'); sfx('atk_' + e.id);
      clock.in(dur * hitAt, () => { Stage.shake(0.75); bump(0, 0, 5); a.cells.forEach((c) => { if (Fx()) Fx().burst(c.x, c.y, { n: 10, color: S.pal.world ? S.pal.hot : INK, speed: 260 }); }); });
      return dur * hitAt + 0.04;
    },

    twist(e) {
      const p = { id: e.id, cells: e.cells, row: e.row, col: e.col, dir: e.dir };
      if (e.stage === 'move') { S.twist = { p, t0: clock.t, a: args(p) }; sfx('slide'); return 0.12; }
      if (e.stage === 'bluff') { const c = e.cells[0], q = cell(c.r, c.c); S.ghosts = S.ghosts.filter((o) => o.r !== c.r || o.c !== c.c); S.dirty = true; say(q.x, q.y, pickWord(['PSYCH', 'PAPER!', 'A MOP'], c), { size: 32, color: SHEET }); if (Fx()) Fx().dust(q.x, q.y, 6); sfx('whoosh'); return 0.2; }
      if (e.stage !== 'fire') return 0;
      if (e.id === 'gym') { S.twist = null; S.ballDir = e.row !== undefined ? e.dir : e.dir * Math.PI / 2; const [a, b] = ends(e.row, e.col), f = e.dir < 0 ? b : a, z = e.cells.length ? cell(e.cells[0].r, e.cells[0].c) : e.dir < 0 ? a : b; return Fx() ? Fx().throwBall(f, z, S.pal) : 0.1; }
      if (e.id === 'lunch') { const q = cell(e.cells[0].r, e.cells[0].c); if (Fx()) Fx().drop(q.x, q.y, S.pal.world ? S.pal.deep : INK); S.twist = null; return 0.2; }
      if (e.id === 'principal') S.twist = null;
      if (S.twist) S.twist.a.fired = clock.t;
      return 0.06;
    },
    phase() { Stage.shake(1); bump(0, 0, 9); S.on.forEach((m) => anim(m, 0.7, shiver(14))); return 0.35; },
    /* one of the player's own stickers did something */
    sticker(e) { if (e.what === 'stick') { Board.stick(e.id, e.r, e.c); return 0.35; } const d = S.stickers.get(key(e.r, e.c)), q = cell(e.r, e.c); if (e.id && !d) glue(e); perk(e); if (Fx()) Fx().ring(q.x, q.y, q.size, '#ffe14a'); sfx('sparkle', pan(e)); return 0.1; },
    bell(e) { sfx(e.left > 0 ? 'bell_tick' : 'bell_ring'); if (!e.left) { Stage.shake(0.35); S.on.forEach((m) => anim(m, 0.5, shiver(8))); return 0.25; } },
    crumple() {
      const cv = canvas(S.pw, S.ph), g = cv.getContext('2d'); g.drawImage(S.base, 0, 0); g.setTransform(S.k, 0, 0, S.k, S.pw / 2, S.ph / 2); g.rotate(TILT); S.on.forEach((m) => { m.anims = []; drawMark(g, m, clock.t); });
      S.on.clear(); S.marks.clear(); S.leaving = []; S.whips = []; S.ghosts = []; S.danger = NONE; S.queue = S.hover = S.lead = null; S.traps.clear(); S.dirty = true; S.wad = { cv, t0: clock.t, dur: 0.95 }; sfx('crumple'); S.kick.s = -0.12; Stage.shake(0.3);
      clock.in(0.5, () => { sfx('whoosh'); if (Fx()) Fx().scraps(0, 0, 14, SHEET); }); return 0.62;
    },
    win(e) {
      if (S.boss) { const s0 = clock.t + 0.3; S.sign = { t0: s0, y: 8 }; for (const [a, id, v] of [[0, 'draw_x1', 0.8], [0.12, 'draw_x2', 0.7], [0.26, 'draw_x1', 0.8], [0.44, 'draw_x2', 0.9], [0.62, 'draw_o', 0.9]]) clock.at(s0 + a, () => sfx(id, { vol: v })); clock.at(s0 + SIGN.dot, () => { sfx('stamp'); Stage.shake(0.6); thud(1.6); if (Fx()) Fx().burst(168, 98, { n: 18, color: BLUE, speed: 360 }); }); }
      S.ghosts = []; S.special = S.twist = null; S.danger = NONE; S.preview = S.targets = S.hover = S.lead = S.queue = S.hint = null; S.back.clear(); S.traps.clear(); S.probe = NONE; const g = e.overkill >= 9 ? 'A+' : e.overkill >= 1 ? 'A' : e.turnsLeft >= 4 ? 'A-' : e.turnsLeft > 0 ? 'B+' : 'C';
      [...S.on.values()].forEach((m, i) => { if (m.who === 'O') fling(m, null, i * 0.03, 0); else anim(m, 0.4, (P0, u) => { P0.lift += Math.sin(u * Math.PI) * 32; P0.rot += Math.sin(u * TAU) * 0.2; }, { t0: clock.t + (m.r + m.c) * 0.05 }); });
      if (S.boss) return 0.3 + SIGN.off;                     // nobody marks you down for beating a god after the bell. You sign your work
      clock.in(0.38, () => { S.grade = { t0: clock.t, text: g, color: BLUE, x: 74, y: -S.geo.H / 2 + 118 }; clock.in(0.13, () => { sfx('stamp'); Stage.shake(0.5); bump(70, -60, 5); if (Fx()) Fx().burst(74, -S.geo.H / 2 + 118, { n: 14, color: BLUE, speed: 330 }); }); }); return 0.8;
    },
    loss() {
      S.ghosts = []; S.special = S.twist = null; S.preview = S.targets = S.hover = S.lead = S.queue = S.hint = null; S.back.clear(); S.traps.clear(); S.probe = NONE; [...S.on.values()].filter((m) => m.who === 'X').forEach((m, i) => leave(m, 0.5, (P0, u) => { P0.y += u * u * 260; P0.rot += u * (m.seed % 2 ? 1 : -1); P0.a = 1 - u; }, { delay: i * 0.05 }));
      clock.in(0.3, () => { S.grade = { t0: clock.t, text: 'F', color: RED, x: 0, y: 0 }; clock.in(0.13, () => { sfx('stamp'); Stage.shake(0.9); bump(0, 0, 9); if (Fx()) Fx().burst(0, 0, { n: 24, color: RED, speed: 420 }); }); }); return 1.1;
    },
  };
  /* From the third link on there is nothing left to read, only ink: it stands up out of the squares that scored and everybody else on the page rides the wave */
  function flood(list, x, y, step) {
    const f = Math.min(5, step - 2), calm = Stage.calm ? 0.35 : 1; S.on.forEach((m) => { const q = cell(m.r, m.c), d = Math.hypot(q.x - x, q.y - y); anim(m, 0.3, (P0, u) => { P0.lift += Math.sin(u * Math.PI) * (9 + 5 * f) * calm; P0.rot += Math.sin(u * TAU) * 0.05 * f * calm; }, { t0: clock.t + d / 1100 }); });
    if (!Fx()) return; const n = Math.min(list.length, 3 + f), R = rnd(step * 31 + list.length); for (let i = 0; i < n; i++) { const c = list[Math.floor(R() * list.length)], q = cell(c.r, c.c); Fx().splash(q.x + R.range(-14, 14), q.y + R.range(-14, 14), { color: i % 3 ? BLUE : BLUE_D, size: (22 + 7 * f) * Stage.view.p, n: 4 + f, dir: -Math.PI / 2 + R.range(-0.7, 0.7), seed: i + step }); }
  }
  /* the whole book is dropped on the desk */
  function thud(f = 1) { const k = S.kick; f *= Stage.calm ? 0.3 : 1; k.vy += 430 * f; k.vs -= 1.1 * f; S.on.forEach((m) => anim(m, 0.26, (P0, u) => { P0.lift += Math.sin(u * Math.PI) * 13 * f; }, { t0: clock.t + 0.05 + (m.seed % 5) * 0.008 })); }
  /* a sticker gets up. slap: it has just been put there */
  function perk(q, slap) { const d = S.stickers.get(key(q.r, q.c)); if (!d) return; d[slap ? 'slap' : 't0'] = clock.t; const c = cell(q.r, q.c); bump(c.x, c.y, slap ? 2.2 : 0.8); }
  /* an X nobody held a finger on: the rules are past asking, so only what is plain to see goes */
  function blunder(at) {
    const on1 = (q) => q.r === at.r && q.c === at.c; S.ghosts.forEach((o) => { if (on1(o)) { o.on = false; o.shoved = true; } }); S.danger.forEach((l) => { if (l.cells.some(on1)) l.on = false; });
  }
  const GADGET_SFX = { eraser: 1, dodgeball: 1, principalsPhone: 1, firecracker: 1 };
  const pickWord = (list, c) => list[Math.abs(c.r * 3 + c.c * 5 + S.order) % list.length];
  const refreshCue = () => { S.dirty = true; };
  function refresh() { if (S.special) S.special.a = args(S.special.p); }
  /* when a subject has no attack of its own: something enormous comes down on the page */
  function swat(g, p, a) {
    const u = clamp(p / 0.5), z = clamp((p - 0.5) / 0.5), hot = S.pal.world ? S.pal.hot : LIGHT;
    if (!a.cells.length) {                                   // nothing to aim at: the whole sheet takes it
      const R = rnd(Math.floor(p * 9) + 3), w = 9 * Math.sin(p * Math.PI); g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round'; for (const k of [-1, 1]) for (let j = 0; j < 3; j++) { let x = k * W / 2, y = (j - 1) * a.size * 1.2; g.lineWidth = Math.max(0.1, w); g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 6 * u; i++) { x -= k * R.range(18, 40); y += R.range(-26, 26); g.lineTo(x, y); } g.stroke(); } return;
    }
    a.cells.forEach((c, i) => {                              // a spear for every square it wanted
      const e = clamp(u * 1.6 - i * 0.12); if (e <= 0) return; const k = inCubic(e), fx = a.from.x + (c.x - a.from.x) * 0.25, fy = a.from.y, x = lerp(fx, c.x, k), y = lerp(fy, c.y, k), b = clamp(k - 0.55 + z * 0.55), tx = lerp(fx, c.x, b), ty = lerp(fy, c.y, b), L = Math.hypot(x - tx, y - ty) || 1, nx = -(y - ty) / L, ny = (x - tx) / L, w = c.size * 0.2 * (1 - inCubic(z));
      for (const [col, m] of [[INK, w + 5], [hot, w]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x + (x - tx) / L * m, y + (y - ty) / L * m); g.lineTo(lerp(tx, x, 0.72) + nx * m, lerp(ty, y, 0.72) + ny * m); g.lineTo(tx, ty); g.lineTo(lerp(tx, x, 0.72) - nx * m, lerp(ty, y, 0.72) - ny * m); g.fill(); }
      if (e >= 1 && z < 1) { const R = rnd(i * 5 + Math.floor(z * 4)); for (const [col, m] of [[INK, 1.25], [hot, 0.85]]) { g.fillStyle = col; g.beginPath(); for (let j = 0; j < 18; j++) { const an = j / 18 * TAU, r = c.size * m * (1 - inCubic(z)) * (j % 2 ? 0.34 : R.range(0.5, 0.85)); g.lineTo(c.x + Math.cos(an) * r, c.y + Math.sin(an) * r); } g.fill(); } }
    });
  }

  function warm() {
    if (S && S.leads < 4) { Mark.lead(S.leads++, false); return true; }       // the answer to a finger may not wait for anything
    if (S && S.warm < 3) {
      const list = [['X', 7], ['O', 5]]; let i = S.warmed++;
      for (const [who, c] of list) { if (i < c) { Mark.sprite({ who, v: i, kind: null }, S.warm, S.pal); return true; } i -= c; }
      if (S.warm === 0 && i < 3) { whip(i, INK); return true; }
      S.warm++; S.warmed = 0; return true;
    }
    if (S && wear && Wear.warm(wear + 1)) return true;
    return Stain.warm() || !!(Fx() && Fx().warm());
  }
  function play(e) {
    if (S && BT.Marks) BT.Marks.play(e);
    if (!S || !PLAY[e.t] || e.t === 'tallyUp') return Promise.resolve();
    try { const r = PLAY[e.t](e); return typeof r === 'number' ? wait(r) : Promise.resolve(r); } catch (err) { console.error('BT.Board: ' + e.t, err); return Promise.resolve(); }
  }

  Object.assign(Board, {
    speed: 1, sound: true, onBeat: null, onBreath: null, onThrob: null, run: null,
    /* follow = true lets the HUD lead a score: it calls entry(item, i, event) and slam(event), and makes those sounds */
    follow: false, entry(it, i) { if (S && S.cue) S.cue.entry(it, i); }, slam() { if (S && S.cue) S.cue.slam(); },
    open, sync, play, timing, script, draw, over, cell: (r, c) => (S ? cell(r, c) : null), hit, pick, roomy,
    preview(p) {
      if (!S) return;
      const at = p && (p.at || (p.r !== undefined ? p : null)); if (!at) { S.preview = S.hint = null; if (S.lead && S.lead.off === undefined) S.lead.off = clock.t; return; }
      if (!S.preview) S.holdT = clock.t;
      const old = S.preview, same = old && old.r === at.r && old.c === at.c; S.preview = Object.assign({}, p, { r: at.r, c: at.c }); S.hint = expect(p.bleeds, false, S.hint); if (!same) { const q = cell(at.r, at.c), L = S.lead; if (old) S.holdT = Math.max(S.holdT, clock.t - 0.38); S.previewT = clock.t; S.lead = { r: at.r, c: at.c, v: L && L.r === at.r && L.c === at.c ? L.v : (S.order * 3 + at.r + at.c * 5) % 4, h: 0, t0: clock.t }; wonder(at); bump(q.x, q.y, 0.22); sfx('hover'); } else if (S.lead) S.lead.off = undefined;
    },
    /* a tap that cannot count: whatever is there shakes its head */
    deny(r, c) { if (!S) return; const m = on(r, c), q = cell(r, c); if (m) anim(m, 0.3, (P0, u) => { P0.x += Math.sin(u * 22) * 7 * (1 - u); }); else if (Fx()) Fx().dust(q.x, q.y, 3); bump(q.x, q.y, 0.3); sfx('deny'); },
    targets(list) { if (!S) return; S.targets = list && list.length ? list : null; S.grab = null; if (S.targets && S.targets.some(outside)) roomy(true); },
    /* a square that was tapped while they were still moving. null: forget it */
    queued(r, c) {
      if (!S) return; if (r === null || r === undefined) { if (S.queue && S.queue.off === undefined) S.queue.off = clock.t - 0.12; return; }
      if (S.queue && S.queue.off === undefined && S.queue.r === r && S.queue.c === c) return; S.queue = { r, c, v: (S.order * 3 + r + c * 5) % 4, h: 0, t0: clock.t }; sfx('hover'); const m = on(r, c); if (m && m.who === 'O') S.queue.off = clock.t;
    },
    /* the player has just put one there (UI.sticker): it lands on this page as well */
    stick(id, r, c) { if (!S) return; glue({ id, r, c }); perk({ r, c }, true); },
    forecast: () => (S ? { base: S.threat, now: S.hover ? S.hover.T : S.threat, trap: !!(S.hover && S.hover.trap), traps: [...S.traps.values()] } : null),
    /* the paper on the glass, in stage pixels, and the middle of the line that is scoring (or scored last): where numbers can live */
    where() {
      if (!S) return null; const v = Stage.view, w = W * v.p, h = S.geo.H * v.p, m = S.mid || { x: 0, y: 0 }, q = Stage.pageToScreen(m.x, m.y); return { x: v.cx, y: v.pageY, w, h, top: v.pageY - h / 2, bottom: v.pageY + h / 2, line: { x: q.x, y: q.y } };
    },
    thud(f) { if (S) thud(f); },
    /* this score belongs to a stroke that will be in their face in so many seconds */
    blade(e, secs, more) { if (!S) return; S.blade.set(e, secs); if (more) S.more.add(e); },
    /* the brush has just gone over the X on that square: it is split, and the paper is dragged along a little */
    bite(c, k = 1) {
      if (!S) return; const m = on(c.r, c.c), q = cell(c.r, c.c); if (m) { m.hot = true; anim(m, 0.16, punch(0.26)); } S.pops.push({ r: c.r, c: c.c, t0: clock.t, dur: 0.16, color: INK, rot: noise1(k * 3.3, 4) * 0.16 }); if (Fx()) Fx().flecks(q.x, q.y, { n: 3, color: BLUE }); shove((k % 2 ? 1 : -1) * 26, 40); refreshCue();
    },
    /* and over a square beside it: an O there is cut in two. an: which way the brush goes */
    slice(c, an) { return S ? slice(c, an) : false; },
    /* the pen leaves an X where it stops. It is there at once, long before the rules have said so: their word for it (mark, src 'stroke' or 'enter') only tells it its name. from: the
       square it comes down from, on a page where things fall. false: there is one already, and it only gets a knock */
    stamp(r, c, from) {
      if (!S) return false; const q = cell(r, c), was = on(r, c); if (was && was.who === 'X') { was.hot = true; anim(was, 0.24, punch(0.3)); thud(0.35); return false; } if (was) drop(was);
      const m = add({ id: 1e6 + S.order, who: 'X', r, c }), a = from && cell(from.r, from.c); m.early = m.hot = true; S.preview = null; evict(r, c); refreshCue();
      if (a && a.y !== q.y) TRAVEL.fall(m, a, q); else anim(m, 0.2, (P0, u) => { const s = u < 0.3 ? lerp(1.75, 0.9, outCubic(u / 0.3)) : 1 - 0.1 * Math.cos((u - 0.3) / 0.7 * Math.PI * 2.5) * (1 - u); P0.sx *= s; P0.sy *= s; P0.rot += (1 - clamp(u / 0.3)) * -0.14; });
      S.pops.push({ r, c, t0: clock.t, dur: 0.2, color: INK, rot: noise1(S.order * 3.3, 4) * 0.2 }); thud(0.75); if (Fx()) { Fx().burst(q.x, q.y, { n: 10, color: BLUE, speed: 340, size: 7 }); Fx().burst(q.x, q.y, { n: 5, color: INK, speed: 240, size: 5 }); } return true;
    },
    /* the mark on that square once more, for whoever has just drawn over it */
    again(g, c) { const m = S && on(c.r, c.c); if (m && m.who === 'X') { g.lineJoin = 'round'; drawMark(g, m, clock.t); } },
    /* the cracks that run on under the strip. For whoever paints the black down there: call it right after the black, before anything that is read */
    desk(g, color = '#4b443e') { if (!S || !S.wore) return; const c = Wear.cracks(), u = clamp((clock.t - S.wearT) / 0.22); const v = Stage.view; g.save(); Stage.screen(g); g.beginPath(); g.rect(0, v.stripY + 5, v.W, v.H); g.clip(); Stage.page(g); if (u < 1) { g.beginPath(); g.arc(26, 150, 420 * outCubic(u), 0, TAU); g.clip(); } g.strokeStyle = color; g.lineWidth = 1.9; g.lineJoin = 'round'; g.stroke(c.lip); g.restore(); },
    warm,
    Mark, Stain, ball, COLORS: { BLUE, BLUE_D, BLUE_L, RED, RED_D, RED_L, SHEET, LIGHT, PENCIL },
  });
  Object.defineProperties(Board, {
    /* 0..4, how much this day has been through. Set before a page opens it is simply there; set to more while one lies open, the room notices */
    wear: { get: () => wear, set(n) { n = clamp(Math.round(+n || 0), 0, 4); if (n === wear) return; const more = n > wear; wear = n; if (S && more) worsen(n); } },
    /* throb: 0..1, the beat of the red lines while their coming turn is lethal */
    throb: { get: () => heart.v },
    state: { get: () => S }, now: { get: () => clock.t }, tension: { get: () => (S ? S.heat : 0) } });
})(window.BT = window.BT || {});

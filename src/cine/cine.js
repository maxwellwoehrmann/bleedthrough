/* TIC TAC GO: BT.Cine, the projectionist. Load this first; every other file in src/cine hangs a scene on it.

   For the game loop
     Cine.frame(g, t, dt) -> bool   call first in the frame. true: a cinematic painted the whole stage, draw nothing else
     Cine.over(g, t, dt)            call last in the frame. wipes that keep running over whatever comes next
     Both are optional: if nobody calls them, the scene drives itself on its own animation frame.
     Cine.active                    the scene that is playing, or null.     Cine.skip()  ends it now
   While a scene plays, its taps never reach the game's own canvas listeners. DOM sheets still get theirs.

   For scenes
     Cine.play({ dur, draw(g, t, dt, u), down(x,y), move(x,y), up(x,y,held), key(e), begin(), end() }) -> Promise(value)
     u is seconds since it began. No dur: runs until scene.done(value). A tap hurries any scene that has no up() of its own, a second one ends it.
     A scene that wants to say something to a tap has tapped(): true means it was dealt with.
     Coordinates are stage pixels. Scenes that need art free it in end().

   Cine.kit: drawing helpers shared by the scenes (limbs, quick lines, wrapped text, the bleeding ink edge, and what becomes of the
   doodles when the face under them goes away). */
(function (BT) {
  'use strict';
  const { TAU, INK, clamp, lerp, smooth, sample, normals, flow, slack, stripe, noise1, grad2: grad, rnd, canvas, blot, brush, feather } = BT.Ink;
  const Stage = BT.Stage;
  const Cine = (BT.Cine = BT.Cine || {});

  // ------------------------------------------------------------ playing scenes
  let cur = null, overs = [], painted = 0, overPainted = 0, pumping = false, held = null;
  const now = () => performance.now();

  function play(scene) {
    if (cur) finish(cur, undefined);
    return new Promise((resolve) => {
      scene.u = 0; scene.resolve = resolve; scene.over = false;
      scene.done = (v) => finish(scene, v);
      cur = scene; held = null; listen();
      if (scene.begin) scene.begin();
      pump();
    });
  }
  function finish(scene, v) {
    if (scene.over) return;
    scene.over = true; if (cur === scene) cur = null;
    if (scene.end) scene.end(v);
    scene.resolve(v);
  }
  function step(g, t, dt) {
    const s = cur; if (!s) return false;
    s.u += dt * (s.rush || 1); Stage.screen(g);
    s.draw(g, t, dt, s.u);
    if (s.dur && s.u >= s.dur) finish(s, s.value);
    return true;
  }
  function stepOver(g, t, dt) {
    for (const o of overs) { o.u += dt; Stage.screen(g); o.draw(g, t, clamp(o.u / o.dur)); }
    overs = overs.filter((o) => { if (o.u < o.dur) return true; if (o.end) o.end(); return false; });
  }
  Cine.frame = (g, t, dt) => { painted = now(); return step(g, t, dt); };
  Cine.over = (g, t, dt) => { overPainted = now(); if (overs.length) stepOver(g, t, dt); };
  /* {dur, draw(g, t, p 0..1), end()} painted above the next scene, whoever draws it */
  Cine.wipe = (o) => { o.u = 0; overs.push(o); pump(); };

  function pump() {
    if (pumping) return; pumping = true; let last = now(); const from = last;
    (function tick() {
      const n = now(), dt = clamp((n - last) / 1000, 0, 0.05), t = n / 1000; last = n;
      if (!cur && !overs.length) { pumping = false; return; }
      requestAnimationFrame(tick);
      if (Cine.manual) return;                              // tools step the clock themselves
      if (cur && n - Math.max(painted, from) > 160) { BT.Ink.boil = Math.floor(t * 7) % 3; step(Stage.g, t, dt); }
      if (overs.length && n - Math.max(overPainted, from) > 160) stepOver(Stage.g, t, dt);
    })();
  }

  // ------------------------------------------------------------ one thumb, or the keyboard
  /* the same as everywhere else in the game: a tap hurries it, a second tap ends it. A thumb that was still busy
     with whatever came before never costs anybody the best part */
  function impatient() { if (!cur || cur.u < 0.25) return; if (cur.tapped && cur.tapped()) return; if (cur.rush) cur.done(cur.value); else cur.rush = 2; }
  let listening = false;
  const at = (e) => ({ x: e.clientX - Stage.view.left, y: e.clientY });
  const mine = (e) => cur && (e.target === Stage.canvas || held);
  function listen() {
    if (listening) return; listening = true;
    const on = (k, f) => window.addEventListener(k, f, { capture: true, passive: false });
    const stop = (e) => { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
    on('pointerdown', (e) => { if (!mine(e)) return; stop(e); held = at(e); held.t = now(); held.far = 0; if (cur.down) cur.down(held.x, held.y); });
    on('pointermove', (e) => { if (!cur || !held) { if (cur && cur.hover && e.target === Stage.canvas) { const p = at(e); cur.hover(p.x, p.y); } return; } stop(e); const p = at(e); held.far = Math.max(held.far, Math.hypot(p.x - held.x, p.y - held.y)); if (cur.move) cur.move(p.x, p.y, held); });
    on('pointerup', (e) => { if (!cur || !held) return; stop(e); const p = at(e), h = held; held = null; h.ms = now() - h.t; if (cur.up) cur.up(p.x, p.y, h); else impatient(); });
    on('pointercancel', () => { const h = held; held = null; if (cur && cur.cancel) cur.cancel(h); });
    on('keydown', (e) => { if (!cur || e.repeat) return; if (cur.key) { if (cur.key(e) !== false) stop(e); } else if (/^(Enter| |Escape)$/.test(e.key)) { stop(e); impatient(); } });
  }
  /* The phone was turned in the middle of it. Most films ask Stage.view every frame and need nothing else. Whoever has worked something out for the old size says so with turn(view, was) */
  if (Stage.onTurn) Stage.onTurn((v, was, lost) => { if (cur && cur.turn) cur.turn(v, was, lost); });
  Object.defineProperties(Cine, { active: { get: () => cur }, wiping: { get: () => overs.length > 0 } });
  Cine.skip = () => { if (cur) cur.done(cur.value); };
  Cine.play = play;

  // ------------------------------------------------------------ sound, when there is any
  const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
  /* 1 on the beat, falling to 0 before the next. A quiet stand-in pulse when no music is playing */
  function beat(t) {
    const b = BT.Audio && BT.Audio.beat ? BT.Audio.beat() : null;
    if (b && b.bpm) return { hit: Math.pow(1 - b.phase, 2.2), n: b.bar * 4 + b.beat, energy: b.energy };
    const p = t * 1.6; return { hit: Math.pow(1 - (p % 1), 2.2), n: Math.floor(p), energy: 0.35 };
  }

  // ------------------------------------------------------------ limbs and lines
  /* tapered tube (finger, sleeve, neck) through [[x,y,width],...] with a round end and a contour that swells on the shadow side.
     o: w [thin,thick], shade, ink, round (cap the start too), blunt, inside(g, s, N) drawn clipped */
  function tube(g, q, fill, o = {}) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: false })), false, o.step || 5), N = normals(s, false), n = s.length;
    const sh = o.shade === undefined ? 0.75 : o.shade, sx = Math.cos(sh), sy = Math.sin(sh), w = o.w || [1, 3.4], L = [], R = [];
    for (let i = 0; i < n; i++) { const h = s[i][2] * 0.5; L.push([s[i][0] + N[i][0] * h, s[i][1] + N[i][1] * h, N[i][0], N[i][1]]); R.push([s[i][0] - N[i][0] * h, s[i][1] - N[i][1] * h, -N[i][0], -N[i][1]]); }
    const e = s[n - 1], cap = [], a0 = Math.atan2(N[n - 1][1], N[n - 1][0]), h = e[2] * 0.5, sq = o.blunt || 1, K = h > 24 ? 22 : 8;
    for (let k = 1; k < K; k++) { const a = a0 + Math.PI * k / K, nx = Math.cos(a), ny = Math.sin(a), f = Math.sin(Math.PI * k / K), tx = -N[n - 1][1], ty = N[n - 1][0]; cap.push([e[0] + nx * h + tx * f * h * (sq - 1), e[1] + ny * h + ty * f * h * (sq - 1), nx, ny]); }
    const cap0 = [];
    if (o.round) { const b = s[0], r = b[2] * 0.5, a1 = Math.atan2(-N[0][1], -N[0][0]), M = r > 24 ? 22 : 8; for (let k = 1; k < M; k++) { const a = a1 + Math.PI * k / M, nx = Math.cos(a), ny = Math.sin(a); cap0.push([b[0] + nx * r, b[1] + ny * r, nx, ny]); } }
    const all = [...L, ...cap, ...R.reverse(), ...cap0], back = n + cap.length, cut = s.cut.slice(), tol = slack(g), A = new Float64Array(all.length * 2); for (let i = s.cut.length - 1; i >= 0; i--) cut.push((back + n - 1 - (s.cut[i] >> 1)) * 2 + (s.cut[i] & 1)); if (cap0.length) cut.push(all.length * 2 - 2);
    const trace = (f) => { g.beginPath(); for (let i = 0; i < all.length; i++) { const p = all[i], k = f(p); A[i * 2] = p[0] + p[2] * k; A[i * 2 + 1] = p[1] + p[3] * k; } g.moveTo(A[0], A[1]); flow(g, A, cut, tol); g.closePath(); };
    trace((p) => lerp(w[0], w[1], Math.pow(clamp((p[2] * sx + p[3] * sy) * 0.5 + 0.5), 1.4))); g.fillStyle = o.ink || INK; g.fill();
    trace(() => 0); g.fillStyle = fill; g.fill();
    if (o.inside) { g.save(); trace(() => Math.min(1, w[0])); g.clip(); o.inside(g, s, N); g.restore(); }
    return s;
  }
  /* hard terminator down a limb, combed by hand. use as tube's inside */
  const tubeShade = (off, seed = 3, col = INK) => (g, s, N) => {
    const n = s.length, S = (i) => (N[i][0] * 0.7 + N[i][1] * 0.7 > 0 ? 1 : -1), at2 = (i, k) => g.lineTo(s[i][0] + N[i][0] * k * s[i][2] * S(i), s[i][1] + N[i][1] * k * s[i][2] * S(i));
    g.beginPath();
    for (let i = 0; i < n; i++) { const w = noise1(i * 0.3, seed) * 0.05; at2(i, off + w); if (i % 3 === 1 && i < n - 1) at2(i, off + w - 0.06 - 0.16 * Math.pow(Math.abs(noise1(i * 3.7, seed)), 1.5)); }
    for (let i = n - 1; i >= 0; i--) at2(i, 0.75);
    g.closePath(); g.fillStyle = col; g.fill();
  };
  /* quick live brush line: [[x, y, width, corner?], ...] */
  function dline(g, q, color) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, 3);
    stripe(g, s, normals(s, false)); g.fillStyle = color || INK; g.fill();
  }
  const quad = (g, a, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < a.length; i += 2) i ? g.lineTo(a[i], a[i + 1]) : g.moveTo(a[i], a[i + 1]); g.closePath(); g.fill(); };
  const oval = (g, x, y, rx, ry, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); g.fill(); };

  /* book text in a column. returns the height it took */
  function wrap(g, str, x, y, w, size, col, o = {}) {
    g.font = `${o.italic ? 'italic ' : ''}${size}px ${o.font || 'Pencil'}`; g.fillStyle = col; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic';
    const lines = []; let line = '';
    for (const word of String(str).split(' ')) { const n = line ? line + ' ' + word : word; if (line && g.measureText(n).width > w) { lines.push(line); line = word; } else line = n; }
    lines.push(line);
    const lh = size * (o.lead || 1.16);
    if (o.draw !== false) lines.forEach((l, i) => g.fillText(l, x, y + size * 0.78 + i * lh));
    return lines.length * lh;
  }

  // ------------------------------------------------------------ a picture painted once, in stage pixels
  const layer = (draw, edge) => Stage.layer((c, v) => { Stage.screen(c); draw(c, v); }, edge, true);
  /* a small cut-out painted once in the three inkings. draw(g) has its origin in the middle */
  function cutout(w, h, draw, scale, inkings = 3) {
    const k = scale || Stage.view.dpr, set = []; let era = 0;
    const cut = () => { const keep = BT.Ink.boil; era = Stage.epoch; for (let v = 0, calm = false; v < inkings && !calm; v++) { const c = canvas(w * k, h * k), g = c.getContext('2d'), was = BT.Ink.stirs; BT.Ink.boil = v; g.scale(k, k); g.translate(w / 2, h / 2); draw(g); calm = BT.Ink.stirs === was; set.push(c); }       // one is enough if nothing in it boils
      BT.Ink.boil = keep; }; cut();
    const me = { w, h, k, get set() { if (set.length && era !== Stage.epoch) { BT.Ink.drop(...set.splice(0)); cut(); } return set; }, draw(g, x = 0, y = 0) { const all = me.set; g.drawImage(all.length > 1 ? all[BT.Ink.boil % all.length] : all[0], x - w / 2, y - h / 2, w, h); }, free: () => BT.Ink.drop(...set) }; return me;
  }

  /* swing a cut-out door a radians about its left (side -1) or right (side 1) edge. 0,0 is the middle of its threshold;
     toward: it opens at us and the free edge grows, otherwise away */
  function hinge(g, cut, w, h, side, a, toward) {
    const img = cut.set[BT.Ink.boil % cut.set.length], n = 72, c = Math.cos(a), d = (toward ? -0.36 : 0.42) * Math.sin(a), hx = side * w / 2, pad = (cut.w - w) / 2;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, f0 = 1 / (1 + d * u0), f1 = 1 / (1 + d * u1), x0 = hx - side * w * c * u0 * f0, x1 = hx - side * w * c * u1 * f1, sx = side < 0 ? u0 : 1 - u1, k = (f0 + f1) / 2;
      g.drawImage(img, (pad + sx * w) * cut.k, 0, w / n * cut.k + 1, img.height, Math.min(x0, x1) - 0.4, -h / 2 - cut.h * k / 2 - (1 - k) * h * 0.06, Math.abs(x1 - x0) + 0.9, cut.h * k);
    }
  }

  // ------------------------------------------------------------ ink bleeding outward from a shape: one distance field, cut each frame
  /* {x, y, hw, hh} in stage pixels: the wet front starts on that box and eats the whole stage as p goes 0..1.
     paint(g, p, inside) leaves inside(g) visible only where the ink has passed, behind a black wet band. ink, hot: '#rrggbb' */
  function bleed(o) {
    const v = Stage.view, q = o.res || 2, w = Math.ceil(v.W / q), h = Math.ceil(v.H / q), F = new Float32Array(w * h), RW = new Float32Array(w * h), S = o.seed || 60;
    let max = 0;
    /* the field is smooth: work it out on every third pixel both ways, and fill in between */
    const cw = Math.ceil(w / 3) + 2, ch = Math.ceil(h / 3) + 2, cF = new Float32Array(cw * ch), cR = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const X = x * 3 * q, Y = y * 3 * q, d = Math.hypot(Math.max(0, Math.abs(X - o.x) - o.hw), Math.max(0, Math.abs(Y - o.y) - o.hh)), an = Math.atan2(Y - o.y, X - o.x);
      const wx = X + grad(X * 0.02, Y * 0.02, S + 1) * 30, wy = Y + grad(X * 0.02, Y * 0.02, S + 2) * 30, fing = Math.pow(1 - Math.abs(grad(an * 5.5 + 40, d * 0.0016, S + 3)), 5) * 80;
      let f = d - fing * clamp(d / 150) + (grad(wx * 0.009, wy * 0.009, S) * 90 + grad(wx * 0.025, wy * 0.025, S + 4) * 22 + grad(wx * 0.07, wy * 0.07, S + 5) * 7) * clamp(d / 80);
      const sp = grad(X * 0.05, Y * 0.05, S + 6); if (sp > 0.5) f -= (sp - 0.5) * 230 * clamp(d / 160);
      cF[y * cw + x] = f; cR[y * cw + x] = clamp(0.8 + 0.9 * grad(X * 0.03, Y * 0.03, S + 7), 0.4, 1);
    }
    for (let y = 0, i = 0; y < h; y++) for (let x = 0, r = Math.floor(y / 3) * cw, v = y % 3 / 3; x < w; x++, i++) {
      const c = r + (x / 3 | 0), u = x % 3 / 3, k0 = (1 - u) * (1 - v), k1 = u * (1 - v), k2 = (1 - u) * v, k3 = u * v;
      F[i] = cF[c] * k0 + cF[c + 1] * k1 + cF[c + cw] * k2 + cF[c + cw + 1] * k3; RW[i] = cR[c] * k0 + cR[c + 1] * k1 + cR[c + cw] * k2 + cR[c + cw + 1] * k3; if (F[i] > max) max = F[i];
    }
    const rgb = (c) => { const n = parseInt(c.slice(1), 16); return ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };
    const inkC = canvas(w, h), colC = canvas(w, h), ig = inkC.getContext('2d'), cg = colC.getContext('2d'), a = ig.createImageData(w, h), b = cg.createImageData(w, h);
    const A = new Uint32Array(a.data.buffer), E = new Uint32Array(b.data.buffer), IK = rgb(o.ink || '#14100f'), HOT = (0xff000000 | rgb(o.hot || '#ffc914')) >>> 0;
    /* Stretching the cut over the whole stage is the dear part, and it only matters along the front. So the stage is looked at in tiles:
       1 dry, 2 all through, 4 the front itself, and their sums where they meet */
    const T = 16, tw = Math.ceil(w / T), th = Math.ceil(h / T), tile = new Uint8Array(tw * th); let off = null;
    const runs = (want, f) => { for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { if (!want(tile[y * tw + x])) continue; const x0 = x; while (x + 1 < tw && want(tile[y * tw + x + 1])) x++; f(x0 * T, y * T, Math.min(w, (x + 1) * T) - x0 * T, Math.min(h, (y + 1) * T) - y * T); } };
    const B = {
      cut(p) {
        const edge = lerp(-60, max + 70, p), band = (o.band || 1) * (12 + 46 * Math.sin(Math.PI * clamp(p))), rim = p < 0.97 ? 7 : 0; tile.fill(0);
        for (let y = 0, i = 0; y < h; y++) for (let x = 0, r = (y >> 4) * tw; x < w; x++, i++) {
          const f = edge - F[i], k = f - band; let s;
          if (f <= 0) { A[i] = 0; E[i] = 0xff000000; s = 1; } else { A[i] = k > -rim * RW[i] && k <= 0 ? HOT : ((f > 4 ? 255 : f * 63) << 24 | IK) >>> 0; E[i] = k <= 0 ? 0xff000000 : k > 4 ? 0 : (255 - k * 63) << 24; s = k > 4 ? 2 : 4; }
          tile[r + (x >> 4)] |= s; if (!(x & 15) && x) tile[r + (x >> 4) - 1] |= s; if (!(y & 15) && y) tile[r - tw + (x >> 4)] |= s;       // a pixel on the border is the neighbour's business too
        }
        ig.putImageData(a, 0, 0); cg.putImageData(b, 0, 0);
      },
      paint(g, p, inside) {
        B.cut(p); const W = Stage.canvas.width, H = Stage.canvas.height, kx = W / w, ky = H / h; if (!off) off = canvas(W, H); else if (off.width !== W || off.height !== H) { off.width = W; off.height = H; }
        const c = off.getContext('2d'), wet = (t) => t > 2, X = (x) => Math.round(x * kx), Y = (y) => Math.round(y * ky), lay = (g, img, x, y, r, q) => g.drawImage(img, x, y, r, q, X(x), Y(y), X(x + r) - X(x), Y(y + q) - Y(y));
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); inside(c); c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'destination-out'; runs(wet, (x, y, r, q) => lay(c, colC, x, y, r, q));
        c.globalCompositeOperation = 'destination-over'; runs(wet, (x, y, r, q) => lay(c, inkC, x, y, r, q)); c.globalCompositeOperation = 'source-over';
        g.setTransform(1, 0, 0, 1, 0, 0); runs((t) => t > 1, (x, y, r, q) => { const a = X(x), b = Y(y), e = X(x + r) - a, f = Y(y + q) - b; g.drawImage(off, a, b, e, f, a, b, e, f); }); Stage.screen(g);
      },
      free() { BT.Ink.drop(inkC, colC, off); },
    };
    return B;
  }

  // ------------------------------------------------------------ doodles without a face
  /* They are the player's ink, so they outlast whoever wears them. Every character hangs them on its own face, in the middle of its own
     drawing, so the only way to know where they are is to listen.
       wear.off(paint, keep) -> spots   runs paint() and notes where it put them. Without keep they are not painted
       wear.on(g, t, spots)             exactly there again. g has to be as many pixels as the canvas they were noted on
       wear.main(spots, kind)           some have two faces: the one in front
       wear.pose(spots, kind)           where one of them sits, in pixels, head upright: {x, y, r, eyes, mouth, chin, brow, top, k, own}. The numbers count from x, y
       wear.mix(a, b, p)                a pose on the way from one face to another
       wear.put(g, t, d, pose)          one doodle there
       wear.pin(g, t, spot, a, b, k)    the stroke that crossed them out, and nothing else: it lay on them at pose a and now lies at b, k times as big */
  const OWN = new WeakMap(), portable = (own) => { let q = OWN.get(own); if (!q) { q = {}; for (const k in own) if (![].concat(...own[k]).some((s) => s.on === 'face')) q[k] = own[k]; OWN.set(own, q); } return q; };      // what is drawn to fit one head stays on that head
  const wear = {
    off(paint, keep) {
      const D = BT.Doodles, spots = []; if (!D || !D.draw || !D.list) { paint(); return spots; }
      const real = D.draw; D.draw = (g, t, face) => { if (!face || !face.eyes) return; const m = g.getTransform(); spots.push({ m: [m.a, m.b, m.c, m.d, m.e, m.f], face }); if (keep) real(g, t, face); };
      try { paint(); } finally { D.draw = real; } return spots;
    },
    main(spots, kind) {
      const all = spots.filter((q) => !q.face.only || kind === undefined || q.face.only.includes(kind)), own = all.filter((q) => !q.face.echo), fits = own.length ? own : all, last = fits[fits.length - 1]; if (!last) return null; const E = String(last.face.eyes);
      return fits.find((q) => String(q.face.eyes) === E);      // the same face once more is only what somebody's magnifying glass shows
    },
    on(g, t, spots) { for (const q of spots) { g.save(); g.setTransform(...q.m); BT.Doodles.draw(g, t, q.face); g.restore(); } },
    pose(spots, kind) {
      const q = wear.main(spots, kind); if (!q) return null;
      const [a, b, c, d, e, f] = q.m, F = q.face, s = Math.hypot(a, b) || 1, A = F.eyes[0], B = F.eyes[1] || A, ox = (A[0] + B[0]) / 2, oy = (A[1] + B[1]) / 2, rel = (p) => [(p[0] - ox) * s, (p[1] - oy) * s, ...p.slice(2).map((v) => v * s)], top = F.top || [F.brow[0], F.brow[1] - F.brow[2], F.brow[2]];
      return { x: a * ox + c * oy + e, y: b * ox + d * oy + f, r: Math.atan2(b, a), eyes: F.eyes.map(rel), mouth: rel(F.mouth), chin: rel(F.chin), brow: rel(F.brow), top: rel([top[0], top[1], top[2], top[3] || top[2]]), k: (F.k || (F.eyes[1] ? Math.hypot(B[0] - A[0], B[1] - A[1]) / 78 : A[2] / 28)) * s, own: F.own && portable(F.own) };
    },
    mix(a, b, p) {
      if (p <= 0) return a; if (p >= 1) return b; const L = (u, v) => u.map((x, i) => lerp(x, v[i] === undefined ? x : v[i], p)), z = lerp(a.k, b.k, p) / b.k, turn = Math.atan2(Math.sin(b.r - a.r), Math.cos(b.r - a.r));
      return { x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), r: a.r + turn * p, eyes: a.eyes.length === b.eyes.length ? a.eyes.map((e, i) => L(e, b.eyes[i])) : b.eyes.map((e) => e.map((v) => v * z)), mouth: L(a.mouth, b.mouth), chin: L(a.chin, b.chin), brow: L(a.brow, b.brow), top: L(a.top, b.top), k: lerp(a.k, b.k, p), own: p < 0.5 ? a.own : b.own };
    },
    put(g, t, d, q) { const D = BT.Doodles, keep = D.list; D.list = [d]; g.save(); g.setTransform(Math.cos(q.r), Math.sin(q.r), -Math.sin(q.r), Math.cos(q.r), q.x, q.y); try { D.draw(g, t, Object.assign({}, q, { echo: true })); } finally { D.list = keep; g.restore(); } },
    pin(g, t, q, a, b, k = 1) { const D = BT.Doodles, keep = D && D.list, c = Math.cos(b.r - a.r) * k, s = Math.sin(b.r - a.r) * k; if (!q || !D || !D.draw) return; D.list = []; g.save(); g.setTransform(c, s, -s, c, b.x - c * a.x + s * a.y, b.y - s * a.x - c * a.y); g.transform(...q.m); try { D.draw(g, t, q.face); } finally { D.list = keep; g.restore(); } },
    get list() { return (BT.Doodles && BT.Doodles.list) || []; },
  };

  /* blank notebook paper over the whole stage */
  function paper(g, v, o = {}) {
    g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, v.W, v.H);
    const R = rnd(o.seed || 12), one = v.z, gap = v.side ? 27 * one : 27 * v.W / 390, red = 60 * one;
    for (let y = gap * 2.4, i = 0; y < v.H; y += gap, i++) dline(g, [[-4, y + R.range(-1, 1), 1.1], [v.W * 0.5, y + R.range(-1, 1), 1.5], [v.W + 4, y + R.range(-1, 1), 1]], '#a9b7cf');
    dline(g, v.side ? [[red, -4, 1.6], [red + one, v.H * 0.5, 2.2], [red - one, v.H + 4, 1.6]] : [[v.W * 0.115, -4, 1.6], [v.W * 0.117, v.H * 0.5, 2.2], [v.W * 0.113, v.H + 4, 1.6]], '#d3231b');
  }

  // ------------------------------------------------------------ the comb
  const NIGHT = '#14100f';
  /* shapes made into one. All of them wound the same way round: two that lie on each other the other way cancel out, and the old pictures had crumbs of light along every shadow because of it */
  const right = (q) => { let A = 0; for (let i = 0, n = q.length; i < n; i += 2) A += q[i] * q[(i + 3) % n] - q[(i + 2) % n] * q[i + 1]; if (A >= 0) return q; const r = new Float32Array(q.length); for (let i = 0; i < q.length; i += 2) { r[i] = q[q.length - 2 - i]; r[i + 1] = q[q.length - 1 - i]; } return r; };
  const join = (...s) => { s.forEach((a) => { a.part = true; }); return new BT.Ink.Shape(() => (s.every((a) => a.v.length === 1) ? [0] : [0, 1, 2]).map((k) => s.flatMap((a) => a.v[k % a.v.length].map(right)))); };
  /* One lamp at x, y, and how its light dies away over a wall that is painted already: outside of every ring there is more of the night, and the dark has teeth that reach into the light. Everything on the wall goes dark with it, so
     it comes after the wall and the things that hang far back, and before whatever stands in front. rx, ry: how far the light reaches. steps [[how many times as far, how much of the night], ...]. Only for what is baked */
  const fall = (g, x, y, rx, ry, steps = [[1, 0.34], [1.36, 0.42], [1.78, 0.5]], box = [-262, -84, 262, 364]) => { steps.forEach(([k, a], i) => {
    const R = rnd(Math.round(x * 3 + y + rx) + i * 31), n = Math.round((rx + ry) * k / 5.4) * 2; g.save(); g.beginPath(); g.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]); g.clip(); g.beginPath(); const L = Math.min(box[0], x - rx * k * 1.2) - 30, T = Math.min(box[1], y - ry * k * 1.2) - 30; g.rect(L, T, Math.max(box[2], x + rx * k * 1.2) + 30 - L, Math.max(box[3], y + ry * k * 1.2) + 30 - T);
    for (let j = 0; j < n; j++) { const b = -j / n * TAU, wave = 1 + 0.03 * Math.sin(b * 3 + i * 2) + 0.02 * Math.sin(b * 7 + i), d = j % 2 ? 0 : 4 + 20 * R() * R(), X = Math.cos(b) * rx * k * wave, Y = Math.sin(b) * ry * k * wave, m = Math.hypot(X, Y) || 1; g[j ? 'lineTo' : 'moveTo'](x + X * (1 - d / m), y + Y * (1 - d / m)); }
    g.closePath(); g.globalAlpha = a; g.fillStyle = NIGHT; g.fill('evenodd'); g.restore(); }); };
  /* THE OLD LOOK. A black in here is not cut off with a ruler, it is combed into the light. The edges of an outline that `keep` wants get teeth: as many as there is room for, pointing away from the black.
     str: 'x,y x,y! ...' like everywhere, keep(nx, ny, a, b): which way the edge looks and where it runs. o: len [from, to], w how far apart */
  function teeth(str, keep, o = {}) {
    const T = str.trim().split(/\s+/), P = T.map((s) => s.replace('!', '').split(',').map(Number)), n = P.length, out = []; let A = 0, run = []; P.forEach((p, i) => { const q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; });
    const put = () => { if (run.length < 2) { run = []; return; } let L = 0; for (let i = 1; i < run.length; i++) L += Math.hypot(P[run[i]][0] - P[run[i - 1]][0], P[run[i]][1] - P[run[i - 1]][1]); const a = P[run[0]], b = P[run[run.length - 1]], w = o.w || 6, len = o.len || [Math.min(5, 2 + L * 0.02), clamp(L * 0.16, 7, 20)], s = A > 0 ? 1 : -1;
      const line = run.map((i) => T[i]).join(' '); out.push(feather(line, { n: Math.max(4, Math.round(L / w * 1.15)), len, w, flat: 1, dir: Math.atan2(-s * (b[0] - a[0]), s * (b[1] - a[1])) }), ...(run.some((i) => T[i].slice(-1) !== '!') ? [] : run.slice(1).map((i, k) => brush(`${P[run[k]].join()},3.4 ${P[i].join()},3.4`, { rough: 0.4 })))); run = []; };
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, s = A > 0 ? 1 : -1; if (keep(s * dy / L, -s * dx / L, p, q)) { if (!run.length) run.push(i); run.push((i + 1) % n); } else put(); } put(); return out;
  }
  /* the dark side of a thing: a blot with teeth on the edge that looks at the lamp, which hangs up on the left */
  const shade = (str, o) => join(blot(str, { rough: 0.9 }), ...teeth(str, (nx, ny) => nx * 0.86 + ny * 0.5 < -0.4, o));
  /* the dark of a room: like quad, and every edge of it that can be seen has teeth. see [l, t, r, b]: how much of the room that is (the box of the hallway's pictures) */
  const dark = (g, q, o = {}) => { const s = []; for (let i = 0; i < q.length; i += 2) s.push(`${q[i]},${q[i + 1]}!`); const str = s.join(' '); join(blot(str, { rough: 1.3 }), ...teeth(str, (nx, ny, a, b) => { const x = (a[0] + b[0]) / 2 + nx * 9, y = (a[1] + b[1]) / 2 + ny * 9; const [l, t, r, d] = o.see || [-232, -18, 232, 334]; return x > l && x < r && y > t && y < d; }, Object.assign({ len: [5, 20], w: 8 }, o))).fill(g, o && o.ink || NIGHT); };
  /* the edge of a light on a wall: ink that is combed inwards, all the way round. Nobody has ever seen a lamp draw a clean circle */
  const glow = (g, x, y, r, out, o = {}) => { const s = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; s.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } s.forEach((p, i) => { const q = s[(i + 1) % 24], a = (i + 0.5) / 24 * TAU; feather(`${p[0]},${p[1]} ${q[0]},${q[1]}`, Object.assign({ n: 7, len: [6, 26], w: 9, flat: 1, dir: a + Math.PI }, o)).fill(g, o && o.ink || NIGHT); }); g.fillStyle = o.ink || NIGHT; g.beginPath(); g.arc(x, y, out + 4, 0, TAU); g.arc(x, y, r - 4, 0, TAU, true); g.fill(); };

  /* the subject's five colors, from its scene file when that is loaded */
  const PAL = {
    myth: '#14100f #0d6a72 #df3d1c #ffc914 #f9ebd0', history: '#101426 #1f3fa8 #c8102e #f2b632 #f6ead2', biology: '#0d1410 #1f7a3a #ff4f8b #c7e02b #f3f0d0', physics: '#0f0d1c #3a2c9e #e5261f #7fe0b5 #f1efe6',
    chemistry: '#0e1210 #6a2bb0 #ff7a1a #8be01f #eef7cf', math: '#150a10 #7d0f22 #b79ae8 #f7d774 #f3ead8', art: '#16100a #1f55d6 #e0288a #d9a520 #f5e6c4', music: '#120b1c #4d1f6b #e8322e #e3a21a #f7efdc',
    gym: '#17100c #1668c9 #f26a1b #ffd91f #fdf3e1', lunch: '#1a0f0c #3f7f6b #cc2a1a #e8b21a #f4ecd0', geography: '#0b1418 #0f7fa8 #d4652f #5fa845 #f3e2b8', astronomy: '#07060f #5a2fd0 #ff3fa0 #ffe28a #dff3ff',
    literature: '#0d0d12 #2c2f78 #b3122c #ff9a2b #efe6d0', drama: '#140609 #a50f2d #ff8fa0 #d8f24a #faf3e3', computers: '#05070f #0a3cff #ff2f6a #35f28a #eef4ff', principal: '#0c0c0c #5d6f68 #d3231b #e7c58a #f0eee2',
  };
  function palette(id) { const s = BT.Scenes && BT.Scenes[id]; if (s && s.palette) return s.palette; const [ink, deep, hot, accent, pale] = (PAL[id] || PAL.myth).split(' '); return { ink, deep, hot, accent, pale }; }

  if (typeof document !== 'undefined' && document.fonts) document.fonts.load('italic 20px Pencil');     // Eddie whispers in it

  Cine.kit = { palette, get colors() { const { principal, ...rest } = PAL; return rest; }, sfx, beat, tube, tubeShade, dline, quad, oval, wrap, layer, cutout, hinge, bleed, paper, smooth, wear, join, teeth, shade, dark, glow, fall,
    NIGHT, TEAL: '#0d6a72', HOT: '#df3d1c', SUN: '#ffc914', BONE: '#f9ebd0', BLUE: '#1729b4', BLUED: '#0b1470', RED: '#d3231b' };
})(window.BT = window.BT || {});

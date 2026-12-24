/* BLEEDTHROUGH: the metamorphosis, and the ink front it runs on.

   Cine.morph(scene, opts) -> Promise     4.7 s, one way, a tap skips it
     scene   any BT.Scenes entry. Nothing beyond the contract is needed; two extras are used when present:
             s.morph 0..1 and s.glow (a color) are handed to student(): let the eyes light up in that color, before anything else does
             morphBeat(g, t, p, s) draws over the change in scene space
     The heart of it is a blink. She comes apart, the last light goes, nobody breathes. Then her eyes open in the dark, look at you, and close.
     What opens after that is not hers.
     The doodles on the student's face are the player's ink. Nothing that happens in here can touch them: they stay where they are while she goes
     dark and comes apart, hang in the dark around her eyes, and are on the boss' face before he has one.
     opts    title   'ZEUS, GOD OF POP QUIZZES': the part before the comma is the shout, the rest is the small print
             ink     [{x, y}] page units, where the player's ink sits: it climbs from there
             page    (g, t, dt) => draws the notebook in page space. Default: BT.Board.draw
             s       fields to add to the state both forms are drawn with
             onBoss  called once, when the color hits: swap the music here

   Cine.inkFront({x, y, hw, hh, bands, open, seed, climb}) -> front
     Ink soaking outward from a box (stage pixels) until it has eaten the stage. One noise field, cut again each frame, about 1 ms.
     bands   [[color, lag], ...] each color sets out `lag` after the first (1 = the time one color needs to cross the stage)
     open    lag of the new picture, which shows behind the last color
     climb   0..1 how much more eagerly it runs upward
     front.paint(g, p, before, after)   p 0..1; before(g) and after(g) paint the old and the new picture, and are only called when they show
     front.free()
     With open >= 1 the old picture is gone before the new one appears. Nothing is painted off screen then, which is several times cheaper.

   The beats, in seconds, are in BEAT. Everything is a function of the time since the start, so any frame can be drawn on its own. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, rnd, noise1, grad2: grad, canvas, blot, brush, merge, spatter, seed, sample } = BT.Ink;
  const Stage = BT.Stage, F = BT.Figure, Cine = (BT.Cine = BT.Cine || {});
  const BLUE = '#1729b4', DARK = '#0b1470';

  // ------------------------------------------------------------------ the ink front
  const hash = F.hash;
  const rgba = (c) => { const n = parseInt(c.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };

  function inkFront(o) {
    const V = Stage.view, Q = 2, w = Math.ceil(V.W / Q), h = Math.ceil(V.H / Q), field = new Float32Array(w * h), S = o.seed || 60, climb = o.climb || 0, k = V.W / 390;
    let far = 0;
    const depth = (x, y) => {                                          // how late the ink gets to a pixel, in design px
      const X = x / k, Y = y / k, dx = Math.max(0, Math.abs(X - o.x / k) - o.hw / k), up = Y - o.y / k, dy = Math.max(0, Math.abs(up) - o.hh / k) * (up < 0 ? 1 - climb * 0.35 : 1 + climb * 0.3), d = Math.hypot(dx, dy);
      const wx = X + grad(X * 0.02, Y * 0.02, S + 1) * 30, wy = Y + grad(X * 0.02, Y * 0.02, S + 2) * 30, a = Math.atan2(up, X - o.x / k);
      const veins = Math.pow(1 - Math.abs(grad(X * 0.021 + 7, Y * 0.0034, S + 3)), 4) * climb + Math.pow(1 - Math.abs(grad(a * 4.2 + 40, d * 0.0016, S + 4)), 4) * (1 - climb * 0.6);        // where it runs ahead
      const f = d - veins * 130 * clamp(d / 170) + (grad(wx * 0.008, wy * 0.008, S) * 80 + grad(wx * 0.022, wy * 0.022, S + 5) * 22 + grad(wx * 0.06, wy * 0.06, S + 6) * 4) * clamp(d / 70), drop = grad(X * 0.042, Y * 0.042, S + 7);
      return drop > 0.5 ? f - (drop - 0.5) * 420 * clamp(d / 140) : f;                                                                                                                // droplets thrown ahead
    };
    // the field is smooth, so work it out on every third pixel and fill in between
    const G = 3, cw = Math.ceil(w / G) + 2, ch = Math.ceil(h / G) + 2, coarse = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) coarse[y * cw + x] = depth(x * G * Q, y * G * Q) * k;
    for (let y = 0; y < h; y++) {
      const j = Math.floor(y / G), v = y / G - j;
      for (let x = 0; x < w; x++) { const i = Math.floor(x / G), u = x / G - i, c = j * cw + i, f = (coarse[c] * (1 - u) + coarse[c + 1] * u) * (1 - v) + (coarse[c + cw] * (1 - u) + coarse[c + cw + 1] * u) * v; field[y * w + x] = f; if (f > far) far = f; }
    }
    const wet = canvas(w, h), dry = canvas(w, h), wg = wet.getContext('2d'), dg = dry.getContext('2d'), wi = wg.createImageData(w, h), di = dg.createImageData(w, h), A = new Uint32Array(wi.data.buffer), B = new Uint32Array(di.data.buffer);
    const bands = (o.bands || [['#120c14', 0]]).map(([c, lag]) => [rgba(c), lag]), open = o.open === undefined ? 0.3 : o.open, total = 1 + open, n = bands.length;
    const reach = (p, lag) => { const k = p * total - lag; return k <= 0 ? -1e9 : lerp(-20, far + 12, k); };
    let off = null;
    function cut(p) {
      const E = bands.map(([, lag]) => reach(p, lag)), cols = bands.map((b) => b[0]), z = reach(p, open), first = E[0];
      for (let i = 0, m = w * h; i < m; i++) {
        const f = field[i], d = first - f;
        if (d <= 0) { A[i] = 0; B[i] = 0; continue; }
        const q = z - f; B[i] = q <= 0 ? 0 : q >= 3 ? 0xff000000 : (q * 85) << 24;
        let j = 0; while (j < n - 1 && E[j + 1] > f) j++;
        A[i] = d < 3 ? ((d * 85) << 24 | (cols[0] & 0xffffff)) >>> 0 : cols[j];
      }
      wg.putImageData(wi, 0, 0); dg.putImageData(di, 0, 0);
    }
    const full = (c, img) => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(img, 0, 0, V.W * V.dpr, V.H * V.dpr); };
    return {
      paint(g, p, before, after) {
        const k = clamp(p) * total;
        if (k <= 0) return before(g);
        if (p >= 1) return after(g);
        cut(p);
        if (k <= open) { if (k < 1) before(g); full(g, wet); return Stage.scene(g); }                       // nothing to see behind it yet
        if (k >= 1) { after(g); hollow(); full(g, wet); return Stage.scene(g); }                             // nothing left in front of it
        before(g); if (!off) off = canvas(V.W * V.dpr, V.H * V.dpr);
        const c = off.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, off.width, off.height);
        after(c); c.globalCompositeOperation = 'destination-in'; full(c, dry); c.globalCompositeOperation = 'destination-over'; full(c, wet); c.globalCompositeOperation = 'source-over';
        full(g, off); Stage.scene(g);
      },
      free() { BT.Ink.drop(wet, dry, off); off = null; },
    };
    /* open the wet picture where the new one shows, so it can simply lie on top */
    function hollow() { for (let i = 0, m = w * h; i < m; i++) { const a = B[i] >>> 24; if (a) A[i] = (A[i] & 0xffffff | (255 - a) << 24) >>> 0; } wg.putImageData(wi, 0, 0); }
  }

  // ------------------------------------------------------------------ the change
  /* HUSH: how long everything holds its breath. Beats from burst on are counted on a clock that stands still meanwhile */
  const HUSH = 0.84, OLD = 4.05;
  const BEAT = {
    climb: [0.25, 0.95],    // her eyes are lit; blue ink runs up off the page
    flood: [0.35, 1.5],     // it takes the room behind her: blue, then black, and black it stays
    soak: [0.5, 1.3],       // and then it takes her: blue to the chin, a held breath, black, eyes last
    fall: [1.28, 1.62],     // she comes apart into a pillar
    sink: [1.56, 1.72],     // and that goes under the desk as well
    hers: [1.76, 2.03],     // two eyes, open. They are still hers
    his: 2.12,              // and these are not
    burst: [1.42, 2.16],    // the roof comes off: one flat blast of the accent color, and he has been standing there all the time
    world: [1.42, 2.0],
    rise: [1.42, 1.72],     // he leans in
    color: [1.8, 2.24],     // he stands there, black, for as long as you can bear it. Then color hits him, eyes first
    land: 2.5,              // the hand comes down on the page
    title: [2.72, 3.86],
  };
  const DUR = BEAT.title[1] + HUSH, late = (u) => (u < BEAT.burst[0] ? u : Math.max(BEAT.burst[0], u - HUSH));
  const span = ([a, b], u) => clamp((u - a) / (b - a));

  function morphScene(S, opts = {}) {
    const P = S.palette, title = String(opts.title || '').split(/,\s*/), shout = title.shift() || '', small = title.join(', ');
    const page = opts.page || ((g, t, dt) => { if (BT.Board && BT.Board.draw) BT.Board.draw(g, t, dt); });
    const from = opts.ink && opts.ink.length ? opts.ink : [[-110, -120], [-20, -60], [90, -130], [120, 10], [-90, 60], [30, 110], [100, 130], [-130, 140]].map(([x, y]) => ({ x, y }));
    const ALL = 1.52;                                                  // when the ink has everything, counted in crossings
    let front, her, herBlue, him, art, state, hit, todo, type = null, worn = [], wears = []; const wear = Cine.kit.wear;
    const full = () => canvas(Stage.view.W * Stage.view.dpr, Stage.view.H * Stage.view.dpr);
    const kidAt = (u) => ({ ...state, mood: 'windup', moodT: u, morph: Math.min(1, u / OLD), glow: P.accent, look: { x: 0, y: -40 } });
    const bossAt = (u) => ({ ...state, mood: u < 3.15 ? 'roar' : 'idle', moodT: u < 3.15 ? Math.max(0, u - BEAT.rise[0]) : u - 3.15 });

    function begin() {
      hit = {}; state = { mood: 'windup', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 40 }, lift: 0, beat: 0, calm: Stage.calm, ...(opts.s || {}) };
      // the pictures are made one per frame while her eyes are lighting up, so nothing hitches. ready() finishes them early
      todo = [
        () => { const v = Stage.view, q = Stage.pageToScreen(0, 0); front = inkFront({ x: q.x, y: q.y, hw: 160 * v.p, hh: 150 * v.p, climb: 1, seed: 71, bands: [[BLUE, 0], [DARK, 0.4], [P.ink, 0.46]], open: ALL }); },
        () => { her = layer(full(), (c) => { worn = wear.off(() => S.student(c, 0.6, kidAt(0.6))); }); herBlue = full(); herBlue.getContext('2d').drawImage(her, 0, 0); inked(her, P.ink); inked(herBlue, BLUE); },       // her outline, once in the player's blue and once in black
        () => { him = inked(layer(full(), (c) => { wears = wear.off(() => S.boss(c, 0.3, bossAt(BEAT.color[0]))); }), P.ink); },
        () => {
          seed(9000); const R = rnd(9), rays = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = i % 2 ? R.range(150, 250) : R.range(92, 116); rays.push(`${Math.cos(a) * r},${Math.sin(a) * r * 0.62}`); }
          art = {
            splat: merge(blot(rays.join(' '), { rough: 1.6 }), spatter(0, 0, -1.57, 5.5, 270, 40, 14, 5)),
            slash: brush('-270,14,26 -210,2,96 -60,-6,132 90,-4,126 210,4,104 290,-6,70 380,-16,40', { rough: 2.6, dry: 0.26, bristle: 3 }),
          };
        },
        () => { const q = canvas(4, 4).getContext('2d'); type = lettering(); type.lines.forEach((l, j) => BT.Type.text(q, l, 0, 0, type.size[j], P.accent)); if (small) BT.Type.text(q, small, 0, 0, type.small, P.pale); },       // ink the letters before they are needed
      ];
    }
    const ready = () => { while (todo.length) todo.shift()(); };
    function end() {
      if (!todo) return;
      once('color', () => { if (opts.onBoss) opts.onBoss(); });          // skipped: the music still has to change
      if (front) front.free();
      BT.Ink.drop(her, herBlue, him);
      front = her = herBlue = him = todo = null;
    }

    const once = (k, fn) => { if (!hit[k]) { hit[k] = true; fn(); } };
    const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
    const layer = (cv, paint) => { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); Stage.scene(c); paint(c); return cv; };
    const inked = (cv, color) => { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; return cv; };

    /* a full-stage picture in rows, hung from the desk. row(k, i), k 0 at the desk .. 1 at the top, gives [sideways shift in scene units, width factor].
       grow scales it from the desk, low pushes it down (device pixels) */
    function rows(g, cv, row, grow = 1, low = 0) {
      const v = Stage.view, n = 220, foot = v.desk * v.dpr, h = Math.min(cv.height, foot + 60 * v.s * v.dpr) / n, mid = v.cx * v.dpr, unit = v.s * v.dpr;
      g.save(); g.setTransform(grow, 0, 0, grow, mid * (1 - grow), foot * (1 - grow) + low);
      for (let i = 0; i < n; i++) { const [dx, w] = row(1 - (i + 0.5) / n, i); if (w > 0.01) g.drawImage(cv, 0, i * h, cv.width, h, mid - mid * w + dx * unit, i * h, cv.width * w, h + 1); }
      g.restore();
    }

    function draw(g, t, dt, now) {
      const v = Stage.view, calm = Stage.calm ? 0 : 1, u = now, w = late(u), fall = span(BEAT.fall, u), rise = u > BEAT.burst[0] + HUSH ? span(BEAT.rise, w) : 0, color = span(BEAT.color, w), landed = w - BEAT.land;
      const flood = (w > BEAT.world[0] ? lerp(ALL, 1 + ALL, span(BEAT.world, w)) : ALL * span(BEAT.flood, u)) / (1 + ALL);
      once('go', () => sfx('transform_rumble'));
      if (u < 0.3) { if (todo.length) todo.shift()(); } else ready();
      const kid = kidAt(u), boss = bossAt(w);

      // ---- the room, and the front eating it
      const room = (c) => { Stage.scene(c); S.classroom(c, t, kid); }, world = (c) => { Stage.scene(c); S.world(c, t, boss); };
      if (flood <= 0) room(g); else if (flood >= 1) world(g); else front.paint(g, flood, room, world);

      const blast = u > BEAT.burst[0] + HUSH ? span(BEAT.burst, w) : 0;
      if (blast > 0) once('burst', () => { sfx('transform_burst'); Stage.shake(0.6); });
      if (blast > 0 && blast < 1 && calm) { Stage.scene(g); g.beginPath(); star(g, 0, -150, 90 + 1440 * Math.pow(blast, 0.7), u, 1); if (blast > 0.42) star(g, 0, -150, 900 * Math.pow((blast - 0.42) / 0.58, 1.4), u + 1, -1); g.fillStyle = P.accent; g.fill('evenodd'); }

      // ---- she stands in front of it until it reaches her, then comes apart
      Stage.scene(g);
      if (u < BEAT.soak[0]) S.student(g, t, kid); else if (u < BEAT.fall[0]) soaking(g, t, u, kid);
      if (u >= BEAT.fall[0] && u < BEAT.sink[1]) {
        const s = span(BEAT.sink, u); rows(g, her, (k, i) => { const e = smooth(0, 1, clamp(fall * 1.7 - k * 0.7)), wob = noise1(i * 0.038 + t * 7, 4) + 0.1 * noise1(i * 0.2, 5); return [(wob * (8 + 34 * e) + Math.sin(k * 7 + t * 12) * 16 * e) * calm, lerp(1, 0.15 + 0.09 * Math.abs(wob), e)]; }, Math.max(0.01, 1 - s * s));
      }
      if (u > BEAT.fall[0] - 0.1) blobs(g, u, P.ink);
      // ---- nothing. Then somebody looks at you
      if (u >= BEAT.hers[0] - 0.02 && u < BEAT.hers[1] + 0.07) { once('hush', () => { sfx('hush', { secs: 0.3, tier: 5 }); sfx('heartbeat'); }); peek(g, worn, (g) => S.student(g, t, kidAt(0.6)), outBack(clamp((u - BEAT.hers[0]) / 0.11)) * (1 - clamp((u - BEAT.hers[1]) / 0.05))); }
      if (u >= BEAT.his && color < 1) {
        const q = u - BEAT.his, near = 1 + 0.09 * (1 - outCubic(rise)) * calm; once('his', () => sfx('heartbeat', { pitch: -4 }));
        if (rise > 0) rows(g, him, () => [0, 1], near);
        g.save(); Stage.scene(g); g.scale(near, near); peek(g, wears, (g) => S.boss(g, t, bossAt(BEAT.color[0])), outBack(clamp(q / 0.09)));
        if (color > 0) { flare(g, 0, -196, lerp(128, 720, color * color), u); g.clip(); S.boss(g, t, boss); } g.restore();
      }
      if (color >= 1) { Stage.scene(g); S.boss(g, t, boss); }
      if (u >= BEAT.fall[0] && color < 1) loose(g, t, u, 1, 0);
      if (color > 0) once('color', () => { if (opts.onBoss) opts.onBoss(); });
      if (S.morphBeat) { Stage.scene(g); S.morphBeat(g, t, Math.min(1, u / OLD), u < BEAT.his ? kid : boss); }

      // ---- the page never leaves; the ink does
      const tremble = landed < 0 ? Math.min(1, u / 1.2) * 2.4 * calm : 0;
      Stage.page(g); g.save(); if (tremble) g.translate(noise1(t * 31, 1) * tremble, noise1(t * 31, 2) * tremble); page(g, t, dt); g.restore();
      runs(g, t, u);
      if (u < BEAT.soak[1]) { Stage.scene(g); S.studentHand(g, t, { ...kid, lift: smooth(BEAT.soak[0], BEAT.soak[1], u) }); }

      // ---- his hand
      const down = clamp((w - (BEAT.land - 0.16)) / 0.16);
      if (down > 0) {
        const q = Stage.pageToScene(-108, -v.pageH / 2), k = down >= 1 ? 1 : down * down;
        Stage.scene(g);
        if (landed >= 0 && landed < 0.5) F.at(g, q.x, q.y + 6, -0.1, outCubic(landed / 0.07) * (1 - smooth(0.2, 0.5, landed)) * 0.9, () => art.splat.fill(g, P.ink));
        g.save(); if (k < 1) { g.translate(-300 * (1 - k), -230 * (1 - k)); } else if (landed < 0.2) { const b = Math.sin(landed / 0.2 * Math.PI) * 7; g.translate(0, b); }
        S.bossHand(g, t, { ...boss, lift: 0 }); g.restore();
        if (landed >= 0) once('land', () => { Stage.shake(1); sfx('phase_roar'); });
      }
      card(g, w);
    }
    /* only the eyes of somebody, in the dark: everything else of them is cut away. open 0..1 */
    function peek(g, spots, paint, open) {
      const wide = (q) => Math.max(...q.face.eyes.map((e) => e[2])) * Math.hypot(q.m[0], q.m[1]), q = spots.filter((a) => a.face.eyes.length).sort((a, b) => wide(b) - wide(a))[0]; if (!q || open <= 0.02) return; const n = q.face.eyes.length;
      g.save(); const keep = g.getTransform(), M = new DOMMatrix(q.m), k0 = Stage.view.dpr; g.setTransform(k0, 0, 0, k0, 0, 0); g.beginPath();
      const near = Math.hypot(keep.a, keep.b) / (Stage.view.s * k0), foot = { x: Stage.view.cx, y: Stage.view.desk }, S1 = (p) => [foot.x + (p[0] / k0 - foot.x) * near, foot.y + (p[1] / k0 - foot.y) * near];
      const gap = n > 1 ? Math.hypot(q.face.eyes[0][0] - q.face.eyes[1][0], q.face.eyes[0][1] - q.face.eyes[1][1]) : 1e9;
      q.face.eyes.forEach((e, i) => { const r = Math.min(e[2] * 1.2, gap * 0.62); for (let j = 0; j <= 22; j++) { const a = j / 22 * TAU, c = Math.cos(a), s = Math.sin(a), lid = s < 0 ? 0.92 - 0.12 * c * (i ? -1 : 1) : 0.86, x = e[0] + c * r * (1 + 0.04 * (j % 2)), y = e[1] + s * r * lid * open, p = S1([M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]); j ? g.lineTo(...p) : g.moveTo(...p); } g.closePath(); });
      g.clip(); g.setTransform(keep); paint(g); g.restore();
    }
    /* ink climbs her from the desk up; what it has not reached yet is still her, and still looking at you */
    function soaking(g, t, u, kid) {
      const v = Stage.view, k = span(BEAT.soak, u), top = v.t - 170;
      if (k < 1) worn = wear.off(() => S.student(g, t, kid));
      const blue = k < 0.7 ? lerp(60, -112, outCubic(k / 0.7)) : lerp(-112, top, Math.pow((k - 0.7) / 0.3, 1.5)), black = k < 0.45 ? 120 : lerp(90, top, Math.pow((k - 0.45) / 0.55, 1.8));
      for (const [y, img, sd] of [[blue, herBlue, 12], [black, her, 30]]) {
        const R = rnd(sd), q = [{ x: v.l - 30, y: 90, c: true }];
        for (let x = v.l - 30; x < v.r + 30;) {                        // fat and thin fingers, blunt at the tip
          const w = R.range(16, 52), h = Math.pow(R(), 2.2) * 150 + 14 + noise1(x * 0.05 + t * 2.4, sd) * 14;
          q.push({ x, y: y + 16 }, { x: x + w * 0.3, y: y - h * 0.7 }, { x: x + w * 0.5, y: y - h }, { x: x + w * 0.7, y: y - h * 0.72 }); x += w * R.range(1, 1.25);
        }
        q.push({ x: v.r + 30, y: 90, c: true });
        g.save(); Stage.scene(g); g.beginPath(); for (const a of sample(q, true, 9)) g.lineTo(a[0], a[1]); g.closePath(); g.clip(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(img, 0, 0); g.restore();
      }
      wear.on(g, t, worn);
    }
    /* what she was wearing, on its way to whoever is coming. His silhouette is still being stretched into place: grow and low are how far it has got */
    function loose(g, t, u, grow, low) {
      const v = Stage.view, D = v.dpr, mid = v.cx * D, foot = v.desk * D, calm = Stage.calm ? 0 : 1;
      wear.list.forEach((d, i) => {
        const a = wear.pose(worn, d.k), b = wear.pose(wears, d.k); if (!a && !b) return; const q = clamp((u - BEAT.hers[1] - 0.03 - i * 0.02) / 0.1), k = a && b ? q * q * (3 - 2 * q) : 1, z = b && { ...b, x: mid + (b.x - mid) * grow, y: foot + (b.y - foot) * grow + low };
        const p = !z ? a : !a ? z : wear.mix(a, z, k); if (!z || (!a && q <= 0)) return;
        wear.put(g, t, d, { ...p, y: p.y + ((k < 1 ? noise1(u * 14 + i * 5, 6) * 9 : 0) - Math.sin(k * Math.PI) * 20) * D * calm, r: p.r + Math.sin(k * Math.PI) * (i % 2 ? -0.2 : 0.16) * calm });
      });
    }
    /* what flies off her on the way */
    function blobs(g, u, ink) {
      const a = u - BEAT.fall[0] + 0.1; Stage.scene(g);
      for (let i = 0; i < 26; i++) {
        const R = rnd(i * 17 + 3), born = R.range(0, 0.75), q = a - born, life = R.range(0.3, 0.6); if (q < 0 || q > life) continue;
        const side = i % 2 ? 1 : -1, x = side * R.range(20, 150) + side * q * R.range(80, 420), y = -R.range(20, 330) - q * R.range(60, 260) + q * q * 640, r = R.range(5, 19) * (1 - q / life);
        F.drop(g, x, y, r, Math.atan2(q * 900 - 160, side * 240), i % 5 === 0 ? BLUE : ink, ink);
      }
    }
    /* jagged star, re-cut 14 times a second. flare() starts a path with one, star() adds one to the path */
    function star(g, x, y, r, u, dir = 1) {
      const n = 22, sd = Math.floor(u * 14);
      for (let i = 0; i < n * 2; i++) { const a = dir * i / (n * 2) * TAU, q = r * (i % 2 ? 0.7 : 1 + 0.35 * hash(i * 5 + sd)), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.closePath();
    }
    function flare(g, x, y, r, u) { g.beginPath(); star(g, x, y, r, u); }
    /* the player's own ink, leaving: it runs up the paper and over the edge, and spits */
    function runs(g, t, u) {
      const k = span(BEAT.climb, u); if (k <= 0 || u > 1.75) return;
      const gone = smooth(1.05, 1.7, u), v = Stage.view, top = v.desk + 5; Stage.screen(g);
      from.slice(0, 12).forEach((c, i) => {
        const e = clamp(k * 1.7 - i * 0.055); if (e <= 0) return;
        const a = Stage.pageToScreen(c.x, c.y), R = rnd(i * 31 + 7), sway = R.range(5, 15) * (i % 2 ? 1 : -1) * v.p, fat = R.range(0.75, 1.3) * v.p * (1 - gone * 0.7), n = 7, head = 1 - Math.pow(1 - e, 2), pts = [];
        for (let j = 0; j <= n; j++) { const f = lerp(gone, head, j / n), lump = 0.72 + 0.5 * Math.abs(noise1(j * 1.3 + i * 5 - t * 5, 6)); pts.push([a.x + Math.sin(f * 5 + i * 2) * sway * (f < 0.95 ? 1 : 0.6), lerp(a.y, top, f), (j === n && head < 0.98 ? 1.5 : lerp(12, 21, f) * lump) * fat]); }
        F.line(g, pts, BLUE); if (gone < 0.6) F.dot(g, a.x, a.y, 19 * v.p * Math.min(1, e * 3) * (1 - gone), 14 * v.p * Math.min(1, e * 3) * (1 - gone), BLUE, i);
        const q = (u * 1.7 + i * 0.31) % 1; if (e > 0.9 && gone < 0.7) F.drop(g, a.x + sway * 3 * q + (R() - 0.5) * 60 * q, top - q * R.range(60, 210) * v.s + q * q * 70 * v.s, R.range(4, 9) * v.s * (1 - q * 0.6), -Math.PI / 2 + sway * 0.02, BLUE, DARK);
      });
    }
    function lettering() {                                             // one line if it is short, else two of nearly equal length
      const v = Stage.view, z = v.W / 390, fit = (str, cap, w) => Math.min(cap, cap * w / BT.Type.width(str, cap)), words = shout.split(' ');
      let lines = [shout];
      if (shout.length > 7 && words.length > 1) { const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]), long = (c) => Math.max(c[0].length, c[1].length); lines = cuts.sort((a, b) => long(a) - long(b))[0]; }
      let size = lines.map((l) => fit(l, (lines.length > 1 ? 96 : 118) * z, v.W * 0.86)); const low = Math.min(...size); size = size.map((a) => Math.min(a, low * 1.3));
      return { z, lines, size, tall: size.reduce((a, b) => a + b * 0.88, 0), small: small ? fit(small, 26 * z, v.W * 0.82) : 0 };
    }
    /* the name, on one swipe of the brush */
    function card(g, u) {
      const k = u - BEAT.title[0]; if (k < 0 || !shout) return;
      const v = Stage.view, T = type || (type = lettering()), z = T.z, out = smooth(BEAT.title[1] - 0.16, BEAT.title[1], u), foot = small ? 44 * z : 0; Stage.screen(g);
      g.save(); g.translate(v.cx - out * v.W * 1.2, v.pageY + 6); g.rotate(-0.075);
      g.save(); g.beginPath(); g.rect(-v.W, -v.W, v.W * 0.1 + v.W * 2 * clamp(k / 0.13), v.W * 2); g.clip(); g.scale(z, (T.tall + foot) / 114); art.slash.fill(g, P.ink); g.restore();
      let y = -(T.tall + foot) / 2, seen = 0;
      T.lines.forEach((l, j) => {
        const first = seen; seen += l.length; y += T.size[j] * 0.44;
        BT.Type.text(g, l, 0, y, T.size[j], P.accent, { align: 'center', pop: (i) => { const w = k - 0.08 - (first + i) * Math.min(0.05, 0.4 / shout.length), a = clamp(w / 0.16); return a <= 0 ? 0.001 : a < 1 ? lerp(2.3, 1, a * a * (3 - 2 * a)) : 1 + 0.05 * Math.sin(w * 16) * Math.exp(-(w - 0.16) * 6); } });
        y += T.size[j] * 0.44;
      });
      if (small && k > 0.4) { const a = outBack((k - 0.4) / 0.2); g.save(); g.translate(0, y + 15 * z); g.scale(a, a); BT.Type.text(g, small, 0, 0, T.small, P.pale, { align: 'center' }); g.restore(); }
      g.restore();
    }

    return { dur: DUR, begin, draw, end };
  }

  Cine.inkFront = inkFront;
  Cine.morphScene = morphScene;                                        // for tools: {dur, begin(), draw(g, t, dt, u), end()}
  Cine.morph = (S, opts) => Cine.play(morphScene(S, opts));
})(window.BT = window.BT || {});

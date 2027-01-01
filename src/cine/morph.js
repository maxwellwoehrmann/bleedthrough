/* TIC TAC GO: the metamorphosis, and the ink front it runs on.

   Cine.morph(scene, opts) -> Promise     3.8 s, one way, a tap skips it
     scene   any BT.Scenes entry. Nothing beyond the contract is needed; two extras are used when present:
             s.morph 0..1 and s.glow (a color) are handed to student(): let the eyes light up in that color, before anything else does
             morphBeat(g, t, p, s) draws over her in scene space, until the dark takes that as well
     She shuts her eyes, the ink takes her, it is dark. And out of the dark bursts the boss. Between the moment her eyes are shut and the burst nobody looks at
     anybody: no eyes, no light, and nothing that could be taken for either.
     The burst: a blast of his color, and in it a small black somebody between the legs of a giant. He comes running at you, the legs go by on both sides, and when he is as big as he gets he tears open and is in full color.
     The doodles on the student's face are the player's ink. They stay on her while she is soaked, the dark covers them together with her, and the boss comes out wearing them.
     Below the page the panel is asleep, and there lies the near end of the desk (woods, floor): some of the ink runs over the cut edge of the pad and drips on it (falls, hang). Across it hangs from the edge of their window instead (fringe).
     opts    title   'ZEUS, GOD OF POP QUIZZES': the part before the comma is the shout, the rest is the small print
             ink     [{x, y}] page units, where the player's ink sits: it climbs from there
             page    (g, t, dt) => draws the notebook in page space. Default: BT.Board.draw
             s       fields to add to the state both forms are drawn with
             onBoss  called once, when he bursts out: swap the music here
             orders  (states, boss) => [jobs]: what has to be painted before her (or him) can be seen like that. states: [[t, s], ...]. Without it he is painted once where nobody sees it
     morphScene(..).jobs(her) -> [jobs], small ones: everything the film needs, worked out before it begins. her: only what she is drawn for. That moves her for a moment, so not while she is changing her face. What is not done by then is done while it runs, each thing before its moment, and most of it while it is dark

   Cine.inkFront({x, y, hw, hh, bands, open, seed, climb}) -> front
     Ink soaking outward from a box (stage pixels) until it has eaten the stage. One noise field, cut again each frame, about 1 ms.
     bands   [[color, lag], ...] each color sets out `lag` after the first (1 = the time one color needs to cross the stage)
     open    lag of the new picture, which shows behind the last color
     climb   0..1 how much more eagerly it runs upward
     front.paint(g, p, before, after)   p 0..1; before(g) and after(g) paint the old and the new picture, and are only called when they show
     front.free()
     hide    [top, bottom] stage pixels that lie under something else as long as the ink runs: nothing is cut or painted there
     wet     [lip, glint]: two colors more for the first band, a dark one right on its edge and a light one behind that, wherever the edge looks up at the lamp. Without them ink is a stain, with them one could dip a finger into it
     later   true: nothing is worked out yet. front.jobs is a list of small jobs, and all of them have to be done before the first paint()
     With open >= 1 the old picture is gone before the new one appears. Nothing is painted off screen then, which is several times cheaper.

   The beats, in seconds, are in BEAT. Everything is a function of the time since the start, so any frame can be drawn on its own. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, rnd, noise1, grad2: grad, canvas, blot, brush, merge, spatter, bristles, feather, seed, sample } = BT.Ink;
  const Stage = BT.Stage, F = BT.Figure, Cine = (BT.Cine = BT.Cine || {});
  const BLUE = '#1729b4', DARK = '#0b1470', GLINT = '#f3ecdc';

  // ------------------------------------------------------------------ the ink front
  const hash = F.hash;
  const rgba = (c) => { const n = parseInt(c.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };

  function inkFront(o) {
    const V = Stage.view, side = !!V.side, Q = side ? Math.max(2, Math.sqrt(V.W * V.H / 2.2e5)) : 2, w = Math.ceil(V.W / Q), h = Math.ceil(V.H / Q), field = new Float32Array(w * h), S = o.seed || 60, climb = o.climb || 0, k = side ? V.z : V.W / 390;      // across a computer has four times the glass of a phone, and nobody wants to wait for that
    let far = 0; const hide = o.hide || [0, 0], a0 = Math.max(0, Math.ceil(hide[0] / Q) + 2), a1 = Math.floor(hide[1] / Q) - 2, seen = a1 - a0 > 8 && a1 < h ? [[0, a0], [a1, h]] : [[0, h]];      // the rows that anybody can see
    /* what is up for whoever holds it upright is their window when it lies across: that is where the ink wants to go, and there it runs sideways */
    const at = !side ? o : { x: o.y, y: V.flip ? -o.x : o.x, hw: o.hh, hh: o.hw };
    const depth = (x0, y0) => {                                        // how late the ink gets to a pixel, in design px
      const x = side ? y0 : x0, y = side ? (V.flip ? -x0 : x0) : y0, X = x / k, Y = y / k, dx = Math.max(0, Math.abs(X - at.x / k) - at.hw / k), up = Y - at.y / k, dy = Math.max(0, Math.abs(up) - at.hh / k) * (up < 0 ? 1 - climb * 0.35 : 1 + climb * 0.3), d = Math.hypot(dx, dy);
      const wx = X + grad(X * 0.02, Y * 0.02, S + 1) * 30, wy = Y + grad(X * 0.02, Y * 0.02, S + 2) * 30, a = Math.atan2(up, X - at.x / k);
      const veins = Math.pow(1 - Math.abs(grad(X * 0.021 + 7, Y * 0.0034, S + 3)), 4) * climb + Math.pow(1 - Math.abs(grad(a * 4.2 + 40, d * 0.0016, S + 4)), 4) * (1 - climb * 0.6);        // where it runs ahead
      const f = d - veins * 130 * clamp(d / 170) + (grad(wx * 0.008, wy * 0.008, S) * 80 + grad(wx * 0.022, wy * 0.022, S + 5) * 22 + grad(wx * 0.06, wy * 0.06, S + 6) * 4) * clamp(d / 70), drop = grad(X * 0.042, Y * 0.042, S + 7);
      return drop > 0.5 ? f - (drop - 0.5) * 420 * clamp(d / 140) : f;                                                                                                                // droplets thrown ahead
    };
    // the field is smooth, so work it out on every third pixel and fill in between
    const G = 3, cw = Math.ceil(w / G) + 2, ch = Math.ceil(h / G) + 2, coarse = new Float32Array(cw * ch), jobs = []; let wet, dry, wg, dg, wi, di, A, B, lamp;
    const rows = (n, most, f) => { for (let y = 0; y < most; y += n) jobs.push(() => { for (let j = y; j < Math.min(most, y + n); j++) f(j); }); };
    rows(24, ch, (y) => { for (let x = 0; x < cw; x++) coarse[y * cw + x] = depth(x * G * Q, y * G * Q) * k; });
    rows(160, h, (y) => {
      const j = Math.floor(y / G), v = y / G - j;
      for (let x = 0; x < w; x++) { const i = Math.floor(x / G), u = x / G - i, c = j * cw + i, f = (coarse[c] * (1 - u) + coarse[c + 1] * u) * (1 - v) + (coarse[c + cw] * (1 - u) + coarse[c + cw + 1] * u) * v; field[y * w + x] = f; if (f > far) far = f; }
    });
    /* Which part of the edge looks up and to the left, where the lamp hangs (+ 128), and how steep the field is there: only then does one know how many pixels it is to the edge. Not all of it shines: a glint is a few short strokes */
    if (o.wet) { jobs.push(() => { lamp = new Uint8Array(w * h); }); rows(120, h, (y) => { if (y < 2 || y > h - 3) return; for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) { const a = field[i + 2] - field[i - 2], b = field[i + 2 * w] - field[i - 2 * w], m = Math.sqrt(a * a + b * b); lamp[i] = clamp(Math.round(m * 2), 1, 127) + (-0.55 * a - 0.84 * b > 0.5 * m && Math.sin(x * 0.11 + y * 0.05) + Math.sin(x * 0.031 - y * 0.12) > -0.5 ? 128 : 0); } }); }
    jobs.push(() => { wet = canvas(w, h); wg = wet.getContext('2d'); wi = wg.createImageData(w, h); A = new Uint32Array(wi.data.buffer); });
    if (!o.later) while (jobs.length) jobs.shift()();
    const behind = () => { if (!dry) { dry = canvas(w, h); dg = dry.getContext('2d'); di = dg.createImageData(w, h); B = new Uint32Array(di.data.buffer); } };      // where the new picture shows. Only a front that shows both at once needs it
    const bands = (o.bands || [['#14100f', 0]]).map(([c, lag]) => [rgba(c), lag]), open = o.open === undefined ? 0.3 : o.open, total = 1 + open, n = bands.length;
    const reach = (p, lag) => { const k = p * total - lag; return k <= 0 ? -1e9 : lerp(-20, far + 12, k); };
    let off = null;
    function cut(p, both) {
      if (both) behind(); const E = bands.map(([, lag]) => reach(p, lag)), cols = bands.map((b) => b[0]), z = reach(p, open), first = E[0], [lip, glint] = (o.wet || []).map(rgba);
      for (const [t, b] of seen) for (let i = t * w, m = b * w; i < m; i++) {
        const f = field[i], d = first - f;
        if (d <= 0) { A[i] = 0; if (both) B[i] = 0; continue; }
        if (both) { const q = z - f; B[i] = q <= 0 ? 0 : q >= 3 ? 0xff000000 : (q * 85) << 24; }
        let j = 0; while (j < n - 1 && E[j + 1] > f) j++;
        if (!lamp || j || d > 160) { A[i] = d < 3 ? ((d * 85) << 24 | (cols[0] & 0xffffff)) >>> 0 : cols[j]; continue; }
        const q = lamp[i], far = d * 8 / (q & 127);                     // in pixels of this picture
        A[i] = d < 3 ? ((d * 85) << 24 | (lip & 0xffffff)) >>> 0 : far < 1.3 ? lip : q > 127 && far > 3 && far < 5.2 ? glint : cols[0];
      }
      put(wg, wi); if (both) put(dg, di);
    }
    const put = (c, im) => { for (const [t, b] of seen) c.putImageData(im, 0, 0, 0, t, w, b - t); };
    const full = (c, img) => { const X = V.W * V.dpr, ky = V.H * V.dpr / h; c.setTransform(1, 0, 0, 1, 0, 0); if (seen.length < 2) c.drawImage(img, 0, 0, X, V.H * V.dpr); else for (const [t, b] of seen) c.drawImage(img, 0, t, w, b - t, 0, t * ky, X, (b - t) * ky); };
    return {
      jobs,
      paint(g, p, before, after) {
        const k = clamp(p) * total;
        if (k <= 0) return before(g);
        if (p >= 1) return after(g);
        cut(p, k > open);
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
    function hollow() { for (let i = 0, m = w * h; i < m; i++) { const a = B[i] >>> 24; if (a) A[i] = (A[i] & 0xffffff | (255 - a) << 24) >>> 0; } put(wg, wi); }
  }

  // ------------------------------------------------------------------ across
  /* The phone lies across, and a film is still told in the room it belongs to: in the window through which one sees them, on the paper beside it, and round both of them on the panel, which is asleep. src/cine/endings.js uses the same.
     pane(g, fn)       fn paints only in their window. Upright: everywhere       hand(g, fn)   the same for the hand that rests on its lower edge: its fingers reach a little over it
     paper(g, fn)   only on the paper: BT.Board paints the dark desk round it as well, and that belongs to the film
     panel(g, t, dt)   the panel as it was before and will be afterwards. Not the bar with their name, that is the film's as well. Upright: nothing
     now(fn)           turned in the middle of a film: rooms and faces that were painted for the other glass are painted again while nothing else is going on, and in a film something always is. In here whoever is shown is painted at once
     turned            it has been turned at some time since the start, or the thumb has changed: then a film can begin while what it shows is still waiting to be painted again */
  let knob = null, last = null;      // GO! stands half above its strip and in front of the page, on a computer. Where it is, once the panel has been painted: the paper that is painted after it leaves it alone (last: and whatever is painted on that paper, Side.round)
  const Side = (Cine.side = {
    turned: false,
    now(fn) { const I = BT.Ink, keep = I.queue; I.queue = null; try { return fn(); } finally { I.queue = keep; } },
    pane(g, fn, r = 'hero') { const v = Stage.view; if (!v.side) return fn(g); g.save(); Stage.screen(g); g.beginPath(); g.rect(...v[r]); g.clip(); fn(g); g.restore(); },
    hand(g, fn) { Side.pane(g, fn, 'lip'); },
    paper(g, fn) { const v = Stage.view, k = 1.5 * v.z; if (!v.side) return fn(g); g.save(); Stage.screen(g); g.beginPath(); [[v.pl - k, v.pt], [v.pr, v.pt - k], [v.pr + k, v.pb], [v.pl, v.pb + k]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.clip(); last = knob; knob = null; Side.round(g); fn(g); g.restore(); },
    round(g) { if (!last || !Stage.view.side) return; const v = Stage.view, m = g.getTransform(); Stage.screen(g); g.beginPath(); g.rect(-20, -20, v.W + 40, v.H + 40); g.moveTo(last.x + last.r, last.y); g.arc(last.x, last.y, last.r, 0, TAU); g.clip('evenodd'); g.setTransform(m); },
    panel(g, t, dt) { const v = Stage.view, [x, , w] = v.hero, y = v.stripY; if (!v.side || !BT.Hud || !BT.Hud.draw) return; g.save(); Stage.screen(g); g.beginPath(); if (v.short) { g.rect(x, y, w, v.H - y); g.rect(v.flip ? -20 : v.pr + 1, -20, v.flip ? v.pl + 19 : v.W - v.pr + 19, v.H + 40); } else { const q = BT.Hud.spot('go'); g.rect(-20, y, v.W + 40, v.H - y + 20); if (q && q.y - q.h / 2 < y) { knob = { x: q.x, y: q.y, r: q.w * 0.485 }; g.rect(q.x - q.w / 2 - 4, q.y - q.h / 2 - 4, q.w + 8, y - q.y + q.h / 2 + 4); } } g.clip(); try { BT.Hud.draw(g, t, dt); } finally { g.restore(); } },
  });

  if (Stage.onTurn) Stage.onTurn(() => { Side.turned = true; });

  // ------------------------------------------------------------------ the change
  /* transform_rumble is cut to these: a heart until 1.12, a held breath, and then it runs up to the burst at 1.77. Whoever moves one has to move the other */
  const BEAT = {
    climb: [0.25, 0.9],     // her eyes are lit; blue ink runs up off the page
    flood: [0.35, 1.22],    // it takes the room behind her: blue, then black, and black it stays
    soak: [0.45, 1.24],     // and then it takes her: blue to the chin, a held breath, black, eyes last
    hand: [0.72, 1],        // and her hand on the page. It stays where it is and goes under: an arm that ends in nothing is nobody's arm
    shut: 0.6,              // they are shut long before that, and stay shut. The light in them goes out with it
    hush: 1.12,             // the last of her goes under, and it is dark. For half a second, no longer
    burst: [1.77, 1.99],    // one flat blast of the accent color, and through the hole it leaves
    open: [1.8, 2.14],      // comes the other world, in full color, with him in the middle
    rise: [1.77, 2.2],      // he jumps out at you, and settles
    land: 2.42,             // the hand comes down on the page. From the burst on he has that arm up, both of them know it (lift), and it comes down in one piece
    title: [2.64, 3.78],
  };
  /* The scenes count their own beat (morphBeat) and the light in her eyes in parts of OLD, and they were written for a slower start. EARLY: so much sooner whatever hits her does it now, or she would shut her eyes at nothing */
  const OLD = 4.05, EARLY = 0.33, beat = (u) => Math.min(1, (u + EARLY * smooth(0.05, 0.6, u)) / OLD), DUR = BEAT.title[1];
  const span = ([a, b], u) => clamp((u - a) / (b - a));

  function morphScene(S, opts = {}) {
    const P = S.palette, title = String(opts.title || '').split(/,\s*/), shout = title.shift() || '', small = title.join(', ');
    const page = opts.page || ((g, t, dt) => { if (BT.Board && BT.Board.draw) BT.Board.draw(g, t, dt); });
    const from = (opts.ink || []).slice(); for (const [x, y] of [[-110, -120], [-20, -60], [90, -130], [120, 10], [-90, 60], [30, 110], [100, 130], [-130, 140]]) if (from.length < 7 && from.every((q) => Math.hypot(q.x - x, q.y - y) > 50)) from.push({ x, y });      // three streams are a leak, and this is meant to be a flood
    const ALL = 1.52;                                                  // when the ink has everything, counted in crossings
    let front, her, him, art, state, hit, todo, grain = null, floors = {}, type = null, worn = [], rolling = false, cutFor = '', moved = false; const wear = Cine.kit.wear;
    const above = () => { const v = Stage.view; return canvas(v.W * v.dpr, (v.side ? v.hero[1] + v.hero[3] : v.desk + 4) * v.dpr); }, glass = () => { const v = Stage.view; return [v.W, v.H, v.dpr, v.side, v.flip, Stage.epoch].join(); };      // she sits behind the desk: what is below its edge lies under the page
    const kidAt = (u) => ({ ...state, mood: 'windup', moodT: u, morph: beat(u), glow: P.accent, look: { x: 0, y: -40 } });
    const armAt = (u) => { const k = clamp((u - (BEAT.land - 0.24)) / 0.24); return 1 - k * k * (2 - k); };                 // it hangs up there for a moment, and then nothing holds it
    const bossAt = (u) => { const q = Math.max(0, u - BEAT.burst[0]); return { ...state, lift: armAt(u), mood: q < 1.6 ? 'roar' : 'idle', moodT: q < 1.6 ? q : q - 1.6 }; };
    /* She herself. From BEAT.shut on her eyes are closed, the way she closes them herself: whoever is drawn here asks F.blink and winces when he is hit, so she gets both. That is not in her
       state for the room or for the hand, or they would wince with her */
    function kidAs(g, t, u) {
      const kid = kidAt(u); if (u < BEAT.shut) return S.student(g, t, kid);
      asleep(() => S.student(g, t, { ...kid, morph: 0, hurt: 0.75 }));
    }
    function asleep(f) { const open = F.blink; F.blink = () => 1; try { return f(); } finally { F.blink = open; } }

    function begin() {
      hit = {}; rolling = false; state = { mood: 'windup', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 40 }, lift: 0, beat: 0, calm: Stage.calm, ...(opts.s || {}) };
      /* [the moment it has to be there, how it is made], the first moment first. Making one can bring more: [jobs], for the same moment */
      const v = Stage.view, order = opts.orders; todo = []; cutFor = glass(); const by = (u, ...f) => f.forEach((one) => todo.push([u, one, false])), hers = (...f) => f.forEach((one) => todo.push([BEAT.soak[0], one, true]));
      by(0, () => woods(), () => { floor('dry'); return []; }); by(BEAT.flood[0], () => { front = running(true); return front.jobs.splice(0); });
      if (order) hers(() => order([[0.6, kidAt(0.6)]]), () => asleep(() => order([[0.9, { ...kidAt(0.9), morph: 0, hurt: 0.75 }]])));
      hers(() => { her = above(); layer(her, (c) => { wear.off(() => S.student(c, 0.6, kidAt(0.6))); }); }, () => { shutEyes(); });       // her outline, as she is and with her eyes shut, in the player's blue
      /* whatever the two of them have to make first is made now, and not when he bursts out */
      by(0.8, () => { floor('wet'); return []; }); const B = BEAT.burst[0]; by(B - 0.1, () => { floor('blast'); floor('done'); return []; }); if (order) by(B - 0.1, ...[0, 0.35, 1.1, 1.75].map((a) => () => order([[0.3 + a, bossAt(B + a)]], true))); else by(B - 0.1, () => { BT.Ink.drop(layer(canvas(v.W * v.dpr, v.H * v.dpr), (c) => { wear.off(() => { S.world(c, 0.3, bossAt(B)); S.boss(c, 0.3, bossAt(B)); S.bossHand(c, 0.3, bossAt(B)); }); })); });
      by(B - 0.08, () => { him = shadow(B + 0.3); });
      by(B, () => {
        seed(9000); const R = rnd(9), rays = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = i % 2 ? R.range(150, 250) : R.range(92, 116); rays.push(`${Math.cos(a) * r},${Math.sin(a) * r * 0.62}`); }
        /* the strip is torn off something black: one edge bites, and along the tear one sees what the paper is made of */
        const tear = (y, d) => { const q = []; for (let x = -286; x <= 396; x += R.range(16, 44)) q.push(`${x.toFixed(0)},${(y + d * (R.range(-5, 7) + (R() < 0.24 ? R.range(6, 15) : 0))).toFixed(1)}${R() < 0.4 ? '!' : ''}`); return q; }, END = ['-297,34!', '-280,14', '-301,-6!', '-284,-30!'], HEAD = ['402,-36!', '386,-14', '408,8!', '390,32!'], top = tear(-52, -1), low = tear(50, 1).reverse(), rag = (q, d) => q.map((p, i) => { const [x, y] = p.replace('!', '').split(','); return `${x},${(+y + d * (1.6 + 3.6 * Math.abs(hash(i * 3 + d)))).toFixed(1)}${p.endsWith('!') ? '!' : ''}`; });
        const leg = (m) => blot(['-16,-780!', '-16,-452!', '22,-446', '62,-400', '98,-318', '122,-214', '132,-134!', '120,-130!', '124,-112!', '140,-108!', '148,-50', '142,6!', '250,8!', '376,8', '398,-14', '370,-46', '304,-62', '262,-106!', '276,-112!', '274,-132!', '260,-136!', '252,-206', '262,-300', '306,-430', '344,-620', '350,-780!'].map((p) => { const [x, y] = p.split(','); return `${m * +x},${y}`; }).join(' '), { rough: 1.6, step: 9 });
        art = {
          splat: merge(blot(rays.join(' '), { rough: 1.6 }), spatter(0, 0, -1.57, 5.5, 270, 40, 14, 5)), drip: merge(brush('-66,-22,1 -44,-38,7 -16,-42,1.4', { rough: 0.5 }), brush('-2,-42,1 8,-41,3.6 18,-38,1', { rough: 0.4 }), brush('-98,-58,.8 -84,-66,3.6 -70,-64,.8', { rough: 0.4 })),
          strip: blot(top.concat(HEAD, low, END).join(' '), { rough: 1.1, step: 6 }), pulp: blot(rag(top, -1).concat(rag(HEAD, 1), rag(low, 1), rag(END, 1)).join(' '), { rough: 1.3, step: 6 }), grain: merge(bristles('-280,-30,8 -60,-34,22 200,-26,10', { n: 7, w: 1.5 }), bristles('-120,34,8 120,30,20 390,26,8', { n: 7, w: 1.5 })),
          /* the giant. Nobody ever sees more of him than that */
          legs: merge(leg(1), leg(-1)), seams: merge(...[-1, 1].map((m) => merge(brush(`${m * 150},-420,.8 ${m * 186},-290,5 ${m * 190},-150,1`, { rough: 1, dry: 0.2 }), brush(`${m * 132},-120,1 ${m * 200},-113,3.6 ${m * 266},-121,.8`, { rough: 0.6 }), brush(`${m * 168},-94,1 ${m * 172},-58,8 ${m * 186},-30,1`, { rough: 0.8 }), brush(`${m * 156},-7,1 ${m * 260},-6,4 ${m * 384},-8,1`, { rough: 0.6 }), brush(`${m * 292},-48,1 ${m * 346},-38,6 ${m * 376},-22,1`, { rough: 0.8 }), feather(`${m * 64},-392 ${m * 102},-300 ${m * 122},-206`, { n: 13, len: [10, 34], w: 6, dir: m > 0 ? 0.7 : Math.PI - 0.7, flat: 1 })))),
        }; return [() => { void art.splat.p; }, () => { void art.strip.p; void art.pulp.p; }, () => { void art.legs.p; void art.seams.p; }];
      }, () => { type = lettering(); return []; });
    }
    const running = (later) => { const v = Stage.view, q = Stage.pageToScreen(0, 0); return inkFront({ x: q.x, y: q.y, hw: 160 * v.p, hh: 150 * v.p, climb: 1, seed: 71, bands: [[BLUE, 0], [DARK, 0.4], [P.ink, 0.46]], wet: [DARK, GLINT], open: ALL, hide: opts.page || v.side ? null : [v.desk - 1, v.pb - 14], later }); };
    const shutEyes = () => { const c = her.getContext('2d'); Stage.scene(c); wear.off(() => kidAs(c, 0.9, 0.9)); inked(her, BLUE); gloss(her); };
    /* She is wet: the lamp draws a broken line along whatever of her looks up and to the left. Only her outline, or somebody would find a face in it */
    function gloss(cv) {
      const k = Stage.view.s * Stage.view.dpr, a = 5 * k, b = 3.4 * k, q = canvas(cv.width, cv.height), d = q.getContext('2d'), c = cv.getContext('2d'), R = rnd(77); d.drawImage(cv, a * 0.8, a); d.globalCompositeOperation = 'destination-out'; d.drawImage(cv, a * 0.8 + b * 0.8, a + b); d.fillRect(0, 0, a + b + 1, q.height);
      d.beginPath(); for (let i = 0; i < 70; i++) { const x = R() * q.width, y = R() * q.height, r = R.range(8, 26) * k; d.moveTo(x, y - r); d.lineTo(x + r * 1.3, y - r * 0.2); d.lineTo(x + r * 0.2, y + r); d.lineTo(x - r, y + r * 0.3); d.closePath(); } d.fill(); d.globalCompositeOperation = 'source-in'; d.fillStyle = GLINT; d.fillRect(0, 0, q.width, q.height);
      d.globalCompositeOperation = 'source-over'; Stage.scene(d); const v = Stage.view; for (let i = 0; i < 26; i++) { const x = lerp(v.l, v.r, (i + R()) / 26), y = -R.range(6, 250), l = R.range(18, 74), w = R.range(1.6, 4.6); F.line(d, [[x, y, 0.6], [x + R.range(-3, 3), y - l * 0.6, w], [x + R.range(-4, 4), y - l, 0.6]], i % 3 ? GLINT : DARK); }      // and it runs down her
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.drawImage(q, 0, 0); c.globalCompositeOperation = 'source-over'; BT.Ink.drop(q);
    }
    /* his shadow, whole: on the glass his hat ends where the glass ends, and here he is small for a moment and one sees all of him */
    const BOX = [-470, -500, 940, 560];
    function shadow(u) {
      const v = Stage.view, k = Math.min(v.s * v.dpr, 1300 / BOX[2]), cv = canvas(Math.ceil(BOX[2] * k), Math.ceil(BOX[3] * k)), c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, -BOX[0] * k, -BOX[1] * k);
      wear.off(() => { const q = bossAt(u); c.save(); S.boss(c, 0.3, q); c.restore(); S.bossHand(c, 0.3, q); }); return inked(cv, P.ink);
    }
    /* somebody has turned the phone in the middle of it: what was cut for the other glass is cut again, all of it at once, and the film goes on where it was */
    function turned(u) {
      cutFor = glass(); strip(); if (type) BT.Ink.drop(type.sheet); type = null; if (him && u < BEAT.open[1]) { BT.Ink.drop(him); him = shadow(BEAT.burst[0] + 0.3); } if (u >= BEAT.soak[1]) return; if (front) { front.free(); front = running(false); }
      if (her) { BT.Ink.drop(her); her = above(); layer(her, (c) => { wear.off(() => S.student(c, 0.6, kidAt(0.6))); }); shutEyes(); }
    }
    const step = (which) => {                                          // the next one, or the next of hers, or of all the others
      const i = !todo ? -1 : which === undefined ? 0 : todo.findIndex((q) => q[2] === which); if (i < 0 || !todo.length) return null; const [[u, f, mine]] = todo.splice(i, 1), more = f(); if (!Array.isArray(more) || !more.length) return null;
      todo.splice(i, 0, ...more.map((q) => [u, q, mine])); return more.map(() => aside(which));
    };
    const aside = (which) => () => (rolling ? null : step(which)), jobs = (which = false) => (todo || []).filter((q) => q[2] === which).map(() => aside(which));      // once the film runs it knows best when there is time
    /* what is still missing at this moment. While it is dark nobody waits for anything */
    function ready(u) {
      while (todo.length && todo[0][0] <= u) step();
      if (!todo.length || (u >= BEAT.flood[0] && !(u > BEAT.hush + 0.14 && u < BEAT.burst[0] - 0.05))) return; const end = performance.now() + (u < 0.3 ? 4 : 9); do step(); while (todo.length && performance.now() < end);
    }
    function end() {
      if (!todo) return;
      once('color', () => { if (opts.onBoss) opts.onBoss(); });          // skipped: the music still has to change
      if (front) front.free();
      strip(); BT.Ink.drop(her, him, type && type.sheet);
      front = her = him = type = todo = null;
    }

    /* What lies below the page while the panel is asleep: the near end of his desk. Black boards that run towards whoever sits there, the grain combed out of them, two knots, and a game that somebody has cut into it and lost.
       It is one drawing in four lights: dry, then the ink has been over it, then it stands black before the blast, and at the end it lies in his colors. x is counted from the middle, y from the cut edge of the page, 400 across */
    const EDGE = 7, edge = () => { const v = Stage.view; return v.pb - EDGE * (v.side ? 0.5 : 1); };
    function woods() {
      if (grain) return []; seed(9100); const R = rnd(31), far = 300, X = (x, y) => x * (1 + y / far), SEAMS = [-252, -186, -121, -49, 14, 88, 141, 214], KNOT = { 1: [0.5, 104, 13], 5: [0.46, 58, 10] }, low = [], mid = [], top = [], dark = [], nails = []; let shade = null;
      const at = (x, y, w) => `${X(x, y).toFixed(1)},${y.toFixed(1)}${w === undefined ? '' : ',' + w.toFixed(1)}`;
      const board = (i) => {
        const a = SEAMS[i], b = SEAMS[i + 1], K = KNOT[i], n = Math.round((b - a) / 7);
        for (let j = 0; j < n; j++) {
          const x = lerp(a + 5, b - 4, (j + 0.5 + R.range(-0.3, 0.3)) / n), off = (y) => { if (!K) return 0; const kx = lerp(a, b, K[0]), d = x - kx; return (d < 0 ? -1 : 1) * K[2] * Math.exp(-Math.pow((y - K[1]) / (K[2] * 2), 2)) * Math.exp(-Math.abs(d) / (K[2] * 2)); };
          let y = 15 + R.range(0, 26) + 9 * Math.sin(j * 2.1); while (y < 236) { const l = R.range(34, 120), e = Math.min(242, y + l), w = R.range(1.6, 4.4) * (0.75 + y / 260), q = []; for (let k = 0; k <= 4; k++) { const yy = lerp(y, e, k / 4); q.push(at(x + off(yy) + R.range(-0.7, 0.7), yy, [0.5, 0.8, 1, 0.75, 0.5][k] * w * (k && k < 4 ? 1 : 0.3))); } const t = brush(q.join(' '), { rough: 0.9, dry: 0.12, step: 7 }), z = R(); (z < 0.5 ? low : z < 0.86 ? mid : top).push(t); y = e + R.range(5, 30); }
        }
        if (K) { const [kx, ky, r] = [X(lerp(a, b, K[0]), K[1]), K[1], K[2]]; mid.push(brush(`${kx - r * 0.5},${ky - r * 0.9},1 ${kx - r * 0.7},${ky},3 ${kx},${ky + r},2.4 ${kx + r * 0.6},${ky + r * 0.2},3 ${kx + r * 0.3},${ky - r * 0.8},.8`, { rough: 0.7 })); dark.push(blot(`${kx - r * 0.3},${ky - r * 0.5} ${kx + r * 0.3},${ky - r * 0.3} ${kx + r * 0.25},${ky + r * 0.5} ${kx - r * 0.3},${ky + r * 0.4}`, { rough: 0.8 })); }
      };
      const gap = (x, i) => { dark.push(brush(`${at(x, 4, 3)} ${at(x, 120, 5.4)} ${at(x, 245, 8)}`, { rough: 1 })); top.push(brush(`${at(x + 2.6, 22 + 9 * (i % 3), 0.5)} ${at(x + 3, 80, 1.8)} ${at(x + 3.6, 160, 2.6)} ${at(x + 4.2, 245, 3.4)}`, { rough: 1.1, dry: 0.25 })); for (const d of [-9, 11]) { const k = X(x + d, 31), r = 2.3; nails.push(blot(`${k - r},31 ${k},${31 - r} ${k + r},31 ${k},${31 + r}`, { rough: 0.3, step: 2 })); } };
      const game = () => {      // three in a row, years ago, with a pair of compasses
        const q = (x, y) => { const a = -0.16, c = Math.cos(a), s = Math.sin(a); return `${(157 + x * c - y * s).toFixed(1)},${(112 + x * s + y * c).toFixed(1)}`; }, l = (...p) => top.push(brush(p.map(([x, y], i) => `${q(x, y)},${i && i < p.length - 1 ? 2 : 1.1}`).join(' '), { rough: 0.5, step: 3 }));
        for (const d of [-7, 7]) { l([d, -22], [d + 1, 0], [d, 23]); l([-22, d], [0, d + 1], [23, d]); } for (const d of [-14.5, 0, 14.5]) { l([d - 4, d - 4], [d, d + 0.4], [d + 4, d + 4]); l([d + 4, d - 4], [d, d], [d - 4, d + 4]); } for (const [x, y] of [[14.5, -14.5], [-14.5, 14.5]]) l([x + 1, y - 4.4], [x - 4.4, y - 1], [x - 2, y + 4], [x + 3.6, y + 2.4], [x + 3, y - 3.6]); l([-24, -25], [0, -1], [24, 25]);
      };
      return SEAMS.slice(1).map((_, i) => () => { board(i); return []; }).concat(() => {
        SEAMS.forEach(gap); game(); dark.push(blot('-230,-8! 230,-8! 230,15 170,19 120,14 60,20 0,15 -70,20 -130,14 -180,18 -230,14!', { rough: 1.6 })); shade = feather('-225,6 -100,7 0,6 100,7 225,6', { n: 48, len: [14, 38], w: 12, dir: Math.PI / 2, flat: 1 });       // the page lies on it, and there it is darkest
        grain = { low: merge(...low), mid: merge(...mid), top: merge(...top), dark: merge(...dark), nails: merge(...nails), shade }; return [() => { void grain.low.p; void grain.mid.p; }, () => { void grain.top.p; void grain.dark.p; void grain.nails.p; void grain.shade.p; }];
      });
    }
    /* the picture of it, for this glass. y: where it begins, in whole pixels */
    function floor(kind) {
      const v = Stage.view; if (v.side) return null; let q = floors[kind]; if (q && q.cv.width) return q; if (!grain) { const jobs = woods(); while (jobs.length) jobs.unshift(...(jobs.shift()() || [])); }
      const y = Math.floor((edge() - 2) * v.dpr), cv = canvas(v.W * v.dpr, Math.max(1, v.H * v.dpr - y)), c = cv.getContext('2d'), k = v.W / 400, [base, low, mid, top] = { dry: ['#14100f', '#2b2521', '#51473f', GLINT], wet: [P.ink, DARK, DARK, BLUE], blast: [null, P.ink, P.ink, P.ink], done: [P.ink, P.deep, P.deep, P.accent] }[kind];
      if (base) { c.fillStyle = base; c.fillRect(0, 0, cv.width, cv.height); } c.setTransform(v.dpr * k, 0, 0, v.dpr * k, v.cx * v.dpr, edge() * v.dpr - y); grain.low.fill(c, low); grain.mid.fill(c, mid); grain.top.fill(c, top); grain.dark.fill(c, base || P.ink); grain.shade.fill(c, base || P.ink); grain.nails.fill(c, top); return (floors[kind] = { cv, y });
    }
    const strip = () => { Object.keys(floors).forEach((k) => BT.Ink.drop(floors[k].cv)); floors = {}; };
    /* k: how far down it is there already, along a ragged edge */
    function boards(g, kind, k = 1) {
      const q = floor(kind); if (!q || k <= 0) return; const v = Stage.view; g.save(); if (k < 1) { const R = rnd(5), y0 = edge() - 4, h = (v.H - y0) * 1.5; Stage.screen(g); g.beginPath(); g.moveTo(-9, y0); for (let x = -9; x < v.W + 9;) { const w = R.range(5, 17) * v.p, y = y0 + h * k * R.range(0.55, 1); g.lineTo(x + w * 0.3, y); g.lineTo(x + w, y0 + h * k * 0.5); x += w; } g.lineTo(v.W + 9, y0); g.closePath(); g.clip(); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(q.cv, 0, q.y); g.restore();
    }

    const once = (k, fn) => { if (!hit[k]) { hit[k] = true; fn(); } };
    const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
    const layer = (cv, paint) => { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); Stage.scene(c); paint(c); return cv; };
    const inked = (cv, color) => { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; return cv; };

    function draw(g, t, dt, now) {
      const v = Stage.view, calm = Stage.calm ? 0 : 1, u = now, out = u >= BEAT.burst[0], landed = u - BEAT.land;
      if (!opts.quiet) once('go', () => sfx('transform_rumble'));
      rolling = true; if (todo.length) ready(u); if (cutFor !== glass()) { moved = true; turned(u); } if ((moved || Side.turned) && BT.Ink.queue) return Side.now(() => draw(g, t, dt, now)); if (v.side) return across(g, t, dt, u);
      const kid = kidAt(u), boss = bossAt(u), night = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = P.ink; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); };

      if (!out) {
        // ---- the room, the front eating it, and she in front of it until it has her too. After that there is nothing, and nothing is what you see
        const room = (c) => { Stage.scene(c); S.classroom(c, t, kid); boards(c, 'dry'); }, flood = ALL * span(BEAT.flood, u) / (1 + ALL);
        if (u >= BEAT.soak[1]) night(); else if (flood <= 0) room(g); else front.paint(g, flood, room, night); boards(g, 'wet', smooth(0.8, 1.3, u));
        Stage.scene(g); if (u < BEAT.soak[0]) { S.student(g, t, kid); extra(g, t, u); } else if (u < BEAT.soak[1]) soaking(g, t, u);
        if (u >= BEAT.hush) once('hush', () => sfx('hush', { secs: 0.13, tier: 5 }));
      } else {
        // ---- and there he is
        const open = calm ? span(BEAT.open, u) : smooth(0, 1, clamp((u - BEAT.burst[0]) / 0.5));
        once('burst', () => { sfx('transform_burst'); Stage.shake(0.6); }); once('color', () => { if (opts.onBoss) opts.onBoss(); });
        /* he stands there whole, and what the star has not torn away yet lies on top of him: a lid with a hole in it. The same picture as he, cut out, and nobody has to cut */
        if (gap(u, open) > 24) { g.save(); S.world(Stage.scene(g), t, boss); comes(Stage.scene(g), u); S.boss(g, t, boss); g.restore(); boards(g, 'done'); }
        burst(g, u, open, () => g.rect(v.l - 90, v.t - 90, v.r - v.l + 180, v.b - v.t + 180));
        if (calm) blobs(g, u - BEAT.burst[0], P.ink);
      }

      // ---- the page never leaves; the ink does. Its picture brings a strip of desk along below the pad: in here the desk is the film's, so it ends where the pad ends
      const tremble = landed < 0 ? Math.min(1, u / 1.2) * 2.4 * calm : 0;
      g.save(); Stage.screen(g); g.beginPath(); g.rect(-20, 0, v.W + 40, v.pb + 3.5); g.clip(); Stage.page(g); if (tremble) g.translate(noise1(t * 31, 1) * tremble, noise1(t * 31, 2) * tremble); page(g, t, dt); g.restore();
      runs(g, t, u);
      if (u < BEAT.hand[1]) {                                           // her hand is still on it when the dark comes over the edge and gets that too
        g.save(); if (u > BEAT.hand[0]) { tide(g, t, lerp(210, -110, span(BEAT.hand, u)), 44); g.rect(v.l - 90, v.t - 400, v.r - v.l + 180, 1600); g.clip('evenodd'); }
        Stage.scene(g); S.studentHand(g, t, kid); g.restore();
      }

      // ---- his hand
      if (out) {
        const q = Stage.pageToScene(-108, -v.pageH / 2);
        Stage.scene(g);
        if (landed >= 0 && landed < 0.5) F.at(g, q.x, q.y + 6, -0.1, outCubic(landed / 0.07) * (1 - smooth(0.2, 0.5, landed)) * 0.9, () => { art.splat.fill(g, P.ink); art.drip.fill(g, GLINT); });
        g.save(); if (landed >= 0 && landed < 0.2) { const b = Math.sin(landed / 0.2 * Math.PI) * 7; g.translate(0, b); }
        S.bossHand(g, t, boss); g.restore();
        if (landed >= 0) once('land', () => { Stage.shake(1); sfx('phase_roar'); });
      }
      card(g, u);
    }
    /* The same, lying across. She sits in her window and the paper lies beside it, so nothing of hers is ever on the paper, and the ink has another way to go: over the edge of the page and in at her side.
       The dark and the light take the whole glass, and what comes after them stands where it stands in the fight */
    function across(g, t, dt, u) {
      const v = Stage.view, calm = Stage.calm ? 0 : 1, out = u >= BEAT.burst[0], landed = u - BEAT.land, kid = kidAt(u), boss = bossAt(u), all = (c, col) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = col; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };
      if (!out) {
        const flood = ALL * span(BEAT.flood, u) / (1 + ALL), room = (c) => { all(c, '#14100f'); Side.pane(c, () => { Stage.scene(c); S.classroom(c, t, kid); }); Side.panel(c, t, dt); }, night = (c) => all(c || g, P.ink);
        if (u >= BEAT.soak[1]) night(g); else { if (flood <= 0) room(g); else front.paint(g, flood, room, night); }
        Side.pane(g, () => {
          Stage.scene(g); if (u < BEAT.soak[0]) { S.student(g, t, kid); extra(g, t, u); } else if (u < BEAT.soak[1]) soaking(g, t, u);
        }); Side.hand(g, () => {
          if (u < BEAT.hand[1]) { g.save(); if (u > BEAT.hand[0]) { tide(g, t, lerp(210, -110, span(BEAT.hand, u)), 44); g.rect(v.l - 90, v.t - 400, v.r - v.l + 180, 1600); g.clip('evenodd'); } Stage.scene(g); S.studentHand(g, t, kid); g.restore(); }
        });
        fringe(g, u); if (u >= BEAT.hush) once('hush', () => sfx('hush', { secs: 0.13, tier: 5 }));
      } else {
        const open = calm ? span(BEAT.open, u) : smooth(0, 1, clamp((u - BEAT.burst[0]) / 0.5));
        once('burst', () => { sfx('transform_burst'); Stage.shake(0.6); }); once('color', () => { if (opts.onBoss) opts.onBoss(); });
        if (gap(u, open) > 24) {
          all(g, '#14100f'); Side.pane(g, () => {
            S.world(Stage.scene(g), t, boss); Stage.scene(g); g.save(); comes(g, u); S.boss(g, t, boss); g.restore();
          }); Side.hand(g, () => {
            Stage.scene(g); if (landed >= 0 && landed < 0.5) F.at(g, -112, 6, -0.1, outCubic(landed / 0.07) * (1 - smooth(0.2, 0.5, landed)) * 0.9, () => { art.splat.fill(g, P.ink); art.drip.fill(g, GLINT); });
            g.save(); if (landed >= 0 && landed < 0.2) g.translate(0, Math.sin(landed / 0.2 * Math.PI) * 7); S.bossHand(g, t, boss); g.restore();
          }); Side.panel(g, t, dt);
        }
        burst(g, u, open, () => g.rect(-v.cx / v.s - 90, -v.desk / v.s - 90, v.W / v.s + 180, v.H / v.s + 180));
        if (calm) blobs(g, u - BEAT.burst[0], P.ink); if (landed >= 0) once('land', () => { Stage.shake(1); sfx('phase_roar'); });
      }
      if (u > BEAT.flood[0] && (calm ? span(BEAT.open, u) : clamp((u - BEAT.burst[0]) / 0.5)) < 0.7) knob = null;      // the ink has gone over the button as well: the page is whole again
      Side.paper(g, () => { Stage.page(g); page(g, t, dt); }); runs(g, t, u); card(g, u);
    }
    /* how wide the hole is through which one sees him in color. It lets his shadow have its moment first, and then it has to hurry */
    const gap = (u, open) => { const v = Stage.view; return Math.hypot(v.W, v.H) / v.s / 0.66 * Math.pow(open, Stage.calm ? 1.5 : 4.2); };
    /* how big the giant is: both his boots are on the glass, and if possible the place where his legs meet */
    const tall = () => { const v = Stage.view; return clamp(Math.min(v.r / 392, -v.t / 440), 0.5, 1); };
    /* he comes running out of the far back, and takes the last step too quickly */
    function comes(g, u) { if (Stage.calm) return; const z = lerp(0.37 * tall(), 1, outBack(smooth(0.18, 0.95, span(BEAT.rise, u)))); g.translate(0, 8 * (1 - z)); g.scale(z, z); }
    /* What the hole has not torn away yet lies on top of him: a lid. First it is the blast of his color, and on that his shadow and the two legs, everything in one black. The same picture as he, cut out, and nobody has to cut */
    function burst(g, u, open, lid) {
      if (open >= 1) return; const v = Stage.view, a = u - BEAT.burst[0], calm = Stage.calm ? 0 : 1, blast = span(BEAT.burst, u), far = Math.hypot(v.W, v.H) / v.s / 0.66, r = gap(u, open), hole = r > 24 ? [() => star(g, 0, -180, r, calm ? u + 1 : 1)] : [];
      Stage.scene(g); const cut = (col, ...f) => { g.beginPath(); f.forEach((q) => q()); g.fillStyle = col; g.fill('evenodd'); }, blow = () => star(g, 0, -180, 70 + far * Math.pow(blast, 0.8), u);
      if (!calm) return cut(P.ink, lid, ...hole); if (blast < 1) { cut(P.ink, lid, blow); cut(P.accent, blow, ...hole); } else cut(P.accent, lid, ...hole);
      g.save(); g.beginPath(); lid(); hole.forEach((q) => q()); g.clip('evenodd');
      const sd = Math.floor(u * 14), push = 1 + a * 0.9; g.beginPath(); for (let i = 0; i < 26; i++) { const way = (i + 0.5 * hash(i * 3 + sd)) / 26 * TAU, w = 0.035 + 0.05 * Math.abs(hash(i * 7 + sd)), q = (330 + 330 * Math.abs(hash(i * 5 + sd))) * push; g.moveTo(Math.cos(way) * q, -180 + Math.sin(way) * q); g.lineTo(Math.cos(way - w) * 2600, -180 + Math.sin(way - w) * 2600); g.lineTo(Math.cos(way + w) * 2600, -180 + Math.sin(way + w) * 2600); g.closePath(); } g.fillStyle = P.ink; g.fill();      // the light comes in strips
      boards(g, 'blast'); Stage.scene(g); const k = smooth(0.05, 0.4, a), z = tall() * (1 + 2.6 * k * k); g.save(); g.translate(0, 30 * k); g.scale(z, z); art.legs.fill(g, P.ink); art.seams.fill(g, P.accent); g.restore();
      if (him && him.width) { comes(g, u); g.drawImage(him, BOX[0], BOX[1], BOX[2], BOX[3]); } g.restore();
    }
    /* what comes down on her, if her scene has something. The dark takes that too: some of it has eyes */
    function extra(g, t, u) { if (S.morphBeat) { Stage.scene(g); S.morphBeat(g, t, beat(u), kidAt(u)); } }
    /* the edge of rising ink, as a path: fat and thin fingers, blunt at the tip. y: how high it stands, in scene units */
    function tide(g, t, y, sd) {
      const v = Stage.view, R = rnd(sd), q = [{ x: v.l - 30, y: Math.max(160, y + 40), c: true }];
      for (let x = v.l - 30; x < v.r + 30;) {
        const w = R.range(16, 52), h = Math.pow(R(), 2.2) * 150 + 14 + noise1(x * 0.05 + t * 2.4, sd) * 14;
        q.push({ x, y: y + 16 }, { x: x + w * 0.3, y: y - h * 0.7 }, { x: x + w * 0.5, y: y - h }, { x: x + w * 0.7, y: y - h * 0.72 }); x += w * R.range(1, 1.25);
      }
      q.push({ x: v.r + 30, y: Math.max(160, y + 40), c: true }); Stage.scene(g); g.beginPath(); for (const a of sample(q, true, 9)) g.lineTo(a[0], a[1]); g.closePath();
    }
    /* Ink climbs her from the desk up. The blue is on her alone, and cannot touch what is blue already: the player's doodles. The black takes everything, and what it has not reached yet is still her */
    function soaking(g, t, u) {
      const v = Stage.view, k = span(BEAT.soak, u), top = v.t - 170, blue = k < 0.7 ? lerp(60, -112, outCubic(k / 0.7)) : lerp(-112, top, Math.pow((k - 0.7) / 0.3, 1.5));
      /* under the black edge nobody sees her, nor the blue: from there on nothing is painted */
      const black = k > 0.45 ? lerp(90, top, Math.pow((k - 0.45) / 0.55, 2.2)) : 1e3, deep = Math.min(her.height, Math.ceil((v.desk + (black + 45) * v.s) * v.dpr)); if (deep <= 0) worn = []; else { g.save(); if (deep < her.height) { g.beginPath(); g.rect(v.l - 90, v.t - 400, v.r - v.l + 180, (deep / v.dpr - v.desk) / v.s - v.t + 400); g.clip(); } worn = wear.off(() => kidAs(g, t, u)); g.restore(); }
      const y = Math.max(0, Math.floor((v.desk + (blue - 185) * v.s) * v.dpr)), h = deep - y; if (h > 0) { g.save(); tide(g, t, blue, 12); g.clip(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(her, 0, y, her.width, h, 0, y, her.width, h); g.restore(); }      // no finger is longer than that
      wear.on(g, t, worn); extra(g, t, u);
      if (k > 0.45) { tide(g, t, black, 30); g.fillStyle = P.ink; g.fill(); }
    }
    /* the dark, in pieces. a: seconds since the burst. Whatever is dark goes into one path, up to the next blue one: the same drops one upon the other, and a quarter of the painting */
    function blobs(g, a, ink) {
      Stage.scene(g); let dark = false; const wet = [], drops = () => { if (!dark) g.beginPath(); dark = true; }, pour = () => { if (dark) { g.fillStyle = ink; g.fill(); } dark = false; };
      for (let i = 0; i < 26; i++) {
        const R = rnd(i * 17 + 3), life = R.range(0.34, 0.62), q = a - 0.03; if (q < 0 || q > life) continue;
        const way = i / 26 * TAU + R.range(-0.1, 0.1), fast = R.range(560, 980), from = R.range(150, 240), x = Math.cos(way) * (from + q * fast), y = -180 + Math.sin(way) * (from + q * fast) * 0.9 + q * q * 620, r = R.range(6, 21) * (1 - q / life);
        if (!(r > 0)) continue; const turn = Math.atan2(Math.sin(way) * fast + q * 1240, Math.cos(way) * fast); drops(); bead(g, x, y, r, turn, 1.8); if (r > 7) wet.push(x, y, r); if (i % 5 === 0) { pour(); g.beginPath(); bead(g, x, y, r, turn, 0); g.fillStyle = BLUE; g.fill(); }
      }
      pour(); if (wet.length) { g.beginPath(); for (let i = 0; i < wet.length; i += 3) { const [x, y, r] = [wet[i], wet[i + 1], wet[i + 2]]; g.moveTo(x - r * 0.1, y - r * 0.5); g.ellipse(x - r * 0.36, y - r * 0.24, r * 0.34, r * 0.15, -0.8, 0, TAU); } g.fillStyle = GLINT; g.fill(); }
    }
    /* the outline of F.drop, added to the path. k: how much wider, for what lies under it */
    function bead(g, x, y, r, dir, k) {
      const c = Math.cos(dir - Math.PI / 2), s = Math.sin(dir - Math.PI / 2), X = (a, b) => x + a * c - b * s, Y = (a, b) => y + a * s + b * c, top = -r * 2.3 - k * 1.6, w = r + k;
      g.moveTo(X(0, top), Y(0, top)); g.bezierCurveTo(X(r * 0.5, -r), Y(r * 0.5, -r), X(w, -r * 0.4), Y(w, -r * 0.4), X(w, r * 0.25), Y(w, r * 0.25)); g.arc(X(0, r * 0.25), Y(0, r * 0.25), w, dir - Math.PI / 2, dir + Math.PI / 2); g.bezierCurveTo(X(-w, -r * 0.4), Y(-w, -r * 0.4), X(-r * 0.5, -r), Y(-r * 0.5, -r), X(0, top), Y(0, top)); g.closePath();
    }
    /* jagged star, re-cut 14 times a second, added to the path */
    function star(g, x, y, r, u) {
      const n = 22, sd = Math.floor(u * 14);
      for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = r * (i % 2 ? 0.7 : 1 + 0.35 * hash(i * 5 + sd)), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
      g.closePath();
    }
    /* Ink that hangs over an edge. It gathers there, runs down the front of it with a fat drop at its end, gets a waist, and lets go; what is left creeps back.
       list: [x, y, when it comes, when it lets go, how far down it gets, seed, how]. how: 1 it comes out from under something and has no pool on top, 2 the same, and nothing of it stays behind. more(col, pass): whatever belongs to the same ink, so that no skin is drawn across it */
    function hang(g, u, list, z, more = () => {}) {
      const all = []; for (const [x, y, a, b, most, sd, how] of list) {
        if (u < a) continue; const R = rnd(sd * 13 + 5), e = clamp((u - a) / R.range(0.3, 0.6)), r = z * R.range(5.6, 10.5), q = u - b, l = most * R.range(0.5, 1) * (1 - Math.pow(1 - e, 3)) + 9 * z * (Math.min(u, b) - a), up = how ? 0 : 1, wide = r * R.range(1, 1.45) * smooth(0, 0.3, e) * (up ? 1 : 0.8);
        if (q <= 0) all.push([x, y, l, r * clamp(0.35 + l / (r * 5)), wide, r * 0.5 * (1 - 0.6 * smooth(-0.16, 0, q)), up]); else { const back = l * 0.42 * Math.exp(-q * 7); if (q < 0.5 && how !== 2) all.push([x, y, back + r, r * 0.55 * (1 - smooth(0.15, 0.5, q)), wide * (1 - smooth(0.1, 0.5, q)), r * 0.3 * (1 - smooth(0.1, 0.5, q)), up]); all.push([x, y + l + 760 * z * q * q, -1, r * 0.92, 0, 0]); }
      }
      if (!all.length) return more(DARK, 0), more(BLUE, 1), more(GLINT, 2); Stage.screen(g); const end = Stage.view.H + 40 * z, skin = 1.6 * z;
      for (const [col, k] of [[DARK, skin], [BLUE, 0]]) { more(col, k ? 0 : 1); g.fillStyle = col; g.beginPath(); for (const [x, y, l, r] of all) if (l < 0 && y < end && r > 0.4) bead(g, x, y, r, Math.PI / 2, k); g.fill(); g.beginPath(); for (const [x, y, l, r, w, n, up] of all) { if (r < 0.4 || l < 0) continue; const a = w + k, m = n + k, c = r + k, h = Math.min(l * 0.72, w * 4.2), t = Math.max(y + h, y + l - r * 1.7), o = y - (up ? Math.min(4 * z, w * 0.5) : 0) - k; g.moveTo(x, o); g.bezierCurveTo(x - a * (up ? 0.7 : 1), o, x - a, y - 1.5 * z * up, x - a, y + 1.5 * z); g.bezierCurveTo(x - a * 0.86, y + h * 0.3, x - m, y + h * 0.36, x - m, y + h); g.lineTo(x - m, t); g.bezierCurveTo(x - m, t + r * 0.7, x - c, y + l - r * 0.8, x - c, y + l); g.bezierCurveTo(x - c, y + l + c * 1.33, x + c, y + l + c * 1.33, x + c, y + l); g.bezierCurveTo(x + c, y + l - r * 0.8, x + m, t + r * 0.7, x + m, t); g.lineTo(x + m, y + h); g.bezierCurveTo(x + m, y + h * 0.36, x + a * 0.86, y + h * 0.3, x + a, y + 1.5 * z); g.bezierCurveTo(x + a, y - 1.5 * z * up, x + a * (up ? 0.7 : 1), o, x, o); g.closePath(); if (!up && w > 2 * z) { const b = w * 2.3 + k, d = 2.3 * z + k; g.moveTo(x + b, y + z * 0.6); g.bezierCurveTo(x + b * 0.5, y + z * 0.6 - d, x - b * 0.5, y + z * 0.6 - d, x - b, y + z * 0.6); g.bezierCurveTo(x - b * 0.5, y + z * 0.6 + d * 1.6, x + b * 0.5, y + z * 0.6 + d * 1.6, x + b, y + z * 0.6); g.closePath(); } } g.fill(); }
      more(GLINT, 2); g.beginPath(); for (const [x, y, l, r, w, n, up] of all) { if (r < 2 * z || y > end) continue; const b = l < 0 ? y : y + l; g.moveTo(x - r * 0.1, b - r * 0.5); g.ellipse(x - r * 0.36, b - r * 0.1, r * 0.2, r * 0.42, 0.35, 0, TAU); if (l > r * 4) { g.moveTo(x - n * 0.1, y + l * 0.3); g.ellipse(x - n * 0.25, y + l * 0.45, n * 0.26, l * 0.17, 0, 0, TAU); } if (w > 5 * z && up) { g.moveTo(x + w * 0.1, y - 0.4 * z); g.ellipse(x - w * 0.25, y - 0.4 * z, w * 0.36, 1.1 * z, -0.1, 0, TAU); } } g.fillStyle = GLINT; g.fill();
    }
    /* On the page some of it does not climb. It takes the short way, down and over the cut edge, and drips on the boards. The last drop falls into the silence, and where it hits, he comes out.
       And when he is there, what had run in between the sheets comes after */
    const DRIPS = [[0, -10, 0.56, 1.2, 0.5], [2, 14, 0.66, 1.34, 0.62], [4, 4, 0.6, 1.5, 0.78], [5, 22, 0.72, 1.28, 0.4], [6, -6, 0.64, 1.42, 0.7], [3, 30, 0.8, 1.16, 0.34], [1, 24, 0.84, 1.24, 0.3]], LATE = [[-146, 2.06, 3.3, 0.4], [-92, 2.2, 3.5, 0.74], [-28, 2.34, 3.42, 0.34], [57, 2.12, 3.56, 0.6], [108, 2.44, 3.36, 0.3], [163, 2.18, 3.46, 0.82]];
    function falls(g, t, u) {
      const v = Stage.view, y = edge(), z = v.p, room = v.H - y; if (room < 34 * z) return; const late = u > BEAT.burst[0]; if (late && v.side) return;
      if (late) { const jolt = u > BEAT.land && !Stage.calm ? 13 * Math.exp(-(u - BEAT.land) * 7) * Math.abs(Math.sin((u - BEAT.land) * 19)) : 0; return hang(g, u, LATE.map(([x, a, b, l], i) => [v.pcx + x * z, y + 2.5 * z, a, b, room * l + jolt * z, i + 50, 1]), z); }
      const gone = smooth(0.95, 1.36, u), runs = []; if (gone < 1) for (let i = 0; i < DRIPS.length; i++) { const [j, dx, a] = DRIPS[i], c = from[j], e = clamp((u - a + 0.24) / 0.24); if (!c || e <= 0) continue; const q = Stage.pageToScreen(c.x, c.y), X = q.x + dx * z, pts = [], head = Math.pow(e, 1.4), fat = (0.8 + 0.3 * hash(i * 9)) * z * (1 - gone * 0.7); for (let k = 0; k <= 5; k++) { const f = lerp(gone, head, k / 5); pts.push([lerp(q.x, X, smooth(0, 0.6, f)) + Math.sin(f * 4.6 + i * 2) * 5 * z * (1 - f), lerp(q.y, y + 1, f), ((k === 5 && head < 1) || (!k && gone > 0) ? 1.5 : lerp(9, 14, f) * (0.75 + 0.45 * Math.abs(noise1(k * 1.3 + i * 5 + t * 4, 8)))) * fat]); } runs.push(pts); }
      const more = (col, pass) => runs.forEach((p) => { if (pass < 2) F.line(g, pass ? p : p.map(([x, y, w]) => [x, y, w + 3 * z]), col, 2); else if (gone < 0.8) F.line(g, p.slice(1, 4).map(([x, y, w], k) => [x - w * 0.24, y, k === 1 ? w * 0.18 : 0.5]), col, 1.6); });
      Stage.screen(g); hang(g, u, DRIPS.map(([j, dx, a, b, l], i) => (from[j] ? [Stage.pageToScreen(from[j].x, 0).x + dx * z, y, a, b, room * l, i] : null)).filter((q) => q), z, more);
    }
    /* Across, she sits in a window that ends where her desk ends, and ink does not end there: it hangs over that edge as well, all along it, until the dark has eaten it from behind */
    function fringe(g, u) {
      const v = Stage.view; if (!v.side || u < BEAT.soak[0] || u > 1.5) return; const [x0, y0, w, h] = v.hero, z = v.z * (v.short ? 0.8 : 1.15), y = y0 + h, room = v.H - y, R = rnd(83), list = [], wet = smooth(0.5, 0.72, u) * (1 - smooth(0.88, 0.98, u)); if (room < 12) return;
      for (let x = x0 + R.range(6, 20) * z, i = 0; x < x0 + w - 8 * z; x += R.range(13, 52) * z, i++) list.push([x, y - 1, R.range(0.5, 0.76), R.range(0.9, 1.05), room * (v.short ? 1.1 : 1.2) * (0.12 + 0.8 * Math.pow(R(), 2)), i + 80, 2]);
      const more = (col, pass) => { if (pass > 1 || wet < 0.1) return; const k = pass ? 0 : 1.6 * z; g.beginPath(); g.moveTo(x0, y - 1); for (let x = x0; x <= x0 + w + 1; x += 9 * z) g.lineTo(x, y + k + wet * z * (3 + 22 * Math.pow(Math.abs(noise1(x / z * 0.05, 12)), 1.3))); g.lineTo(x0 + w, y - 1); g.closePath(); g.fillStyle = col; g.fill(); };
      g.save(); Stage.screen(g); g.beginPath(); g.rect(x0, y - (v.short ? 0 : 1), w, room + 50); g.clip(); hang(g, u, list, z, more); g.restore();
    }
    /* ink that stands up from the paper: a dark skin, and where it bulges the lamp is in it */
    function wetted(g, pts, e, gone) {
      F.line(g, pts.map(([x, y, w]) => [x, y, w + 3 * Stage.view.p]), DARK); F.line(g, pts, BLUE); if (e < 0.35 || gone > 0.8) return;
      const side = Stage.view.side; for (const [a, b] of [[1, 3], [4, 6]]) { const q = []; for (let j = a; j <= b; j++) { const [x, y, w] = pts[j]; q.push([x - (side ? 0 : w * 0.24), y - (side ? w * 0.24 : 0), j === a || j === b ? 0.5 : w * 0.17]); } F.line(g, q, GLINT); }
    }
    /* the player's own ink, leaving: it runs up the paper and over the edge, and spits */
    function runs(g, t, u) {
      falls(g, t, u); const k = span(BEAT.climb, u); if (k <= 0 || u > 1.4) return;
      const gone = smooth(0.95, 1.36, u), v = Stage.view, top = v.desk + 5; Stage.screen(g);
      if (v.side) return runsOver(g, t, u, k, gone); from.slice(0, 12).forEach((c, i) => {
        const e = clamp(k * 1.7 - i * 0.055); if (e <= 0) return;
        const a = Stage.pageToScreen(c.x, c.y), R = rnd(i * 31 + 7), sway = R.range(5, 15) * (i % 2 ? 1 : -1) * v.p, fat = R.range(0.75, 1.3) * v.p * (1 - gone * 0.7), n = 7, head = 1 - Math.pow(1 - e, 2), pts = [];
        for (let j = 0; j <= n; j++) { const f = lerp(gone, head, j / n), lump = 0.72 + 0.5 * Math.abs(noise1(j * 1.3 + i * 5 - t * 5, 6)); pts.push([a.x + Math.sin(f * 5 + i * 2) * sway * (f < 0.95 ? 1 : 0.6), lerp(a.y, top, f), ((j === n && head < 0.98) || (!j && gone > 0) ? 1.5 : lerp(12, 21, f) * lump) * fat]); }
        wetted(g, pts, e, gone); if (gone < 0.6) F.dot(g, a.x, a.y, 19 * v.p * Math.min(1, e * 3) * (1 - gone), 14 * v.p * Math.min(1, e * 3) * (1 - gone), BLUE, i);
        const q = (u * 1.7 + i * 0.31) % 1; if (e > 0.9 && gone < 0.7) F.drop(g, a.x + sway * 3 * q + (R() - 0.5) * 60 * q, top - q * R.range(60, 210) * v.s + q * q * 70 * v.s, R.range(4, 9) * v.s * (1 - q * 0.6), -Math.PI / 2 + sway * 0.02, BLUE, DARK);
      });
    }
    /* across it is not the upper edge of the page they want to get over, but the one that lies next to them. What it spits flies in at their window */
    function runsOver(g, t, u, k, gone) {
      const v = Stage.view, z = v.z, dir = v.flip ? 1 : -1, end = v.flip ? v.pr + 5 * z : v.pl - 5 * z;
      from.slice(0, 12).forEach((c, i) => {
        const e = clamp(k * 1.7 - i * 0.055); if (e <= 0) return;
        const a = Stage.pageToScreen(c.x, c.y), R = rnd(i * 31 + 7), sway = R.range(5, 15) * (i % 2 ? 1 : -1) * v.p, fat = R.range(0.75, 1.3) * v.p * (1 - gone * 0.7), n = 7, head = 1 - Math.pow(1 - e, 2), pts = [];
        for (let j = 0; j <= n; j++) { const f = lerp(gone, head, j / n), lump = 0.72 + 0.5 * Math.abs(noise1(j * 1.3 + i * 5 - t * 5, 6)); pts.push([lerp(a.x, end, f), a.y + Math.sin(f * 5 + i * 2) * sway * (f < 0.95 ? 1 : 0.6), ((j === n && head < 0.98) || (!j && gone > 0) ? 1.5 : lerp(12, 21, f) * lump) * fat]); }
        wetted(g, pts, e, gone); if (gone < 0.6) F.dot(g, a.x, a.y, 14 * v.p * Math.min(1, e * 3) * (1 - gone), 19 * v.p * Math.min(1, e * 3) * (1 - gone), BLUE, i);
        const q = (u * 1.7 + i * 0.31) % 1; if (e > 0.9 && gone < 0.7) F.drop(g, end + dir * q * R.range(60, 210) * z, a.y + sway * 3 * q + (R() - 0.5) * 60 * q * z + q * q * 70 * z, R.range(4, 9) * z * (1 - q * 0.6), (dir < 0 ? Math.PI : 0) - dir * q * 0.5, BLUE, DARK);
      });
    }
    /* where the name goes, and how wide it may get: across the page, or, when the page lies beside them, over it and out of the glass, so that nobody has it in front of his face */
    const plank = () => { const v = Stage.view; if (!v.side) return { x: v.cx, y: v.pageY + 6, w: v.W, k: v.W / 390, dir: -1 }; const a = v.flip ? v.safe.left : v.pl, b = v.flip ? v.pr : v.W - v.safe.right, w = b - a; return { x: (a + b) / 2, y: v.pageY, w, k: Math.min(w / 390, (v.pb - v.pt) / 330), dir: v.flip ? -1 : 1 }; };
    function lettering() {                                             // one line if it is short, else two of nearly equal length
      const { w: W, k: z } = plank(), wide = BT.Type.bigWidth || BT.Type.width, fit = (str, cap, w, f = wide) => Math.min(cap, cap * w / f(str, cap)), words = shout.split(' ');
      let lines = [shout];
      if (shout.length > 7 && words.length > 1) { const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]), long = (c) => Math.max(c[0].length, c[1].length); lines = cuts.sort((a, b) => long(a) - long(b))[0]; }
      let size = lines.map((l) => fit(l, (lines.length > 1 ? 96 : 118) * z, W * 0.86)); const low = Math.min(...size); size = size.map((a) => Math.min(a, low * 1.3));
      /* every letter is painted once, each on a place of its own, and then thrown down one after the other. y: its line */
      const r = Stage.view.dpr, all = [], row = []; let deep = 0; lines.forEach((l, j) => { const z = size[j], w = wide(l, z); let x = -w / 2, at = 0; for (const ch of l) { const a = wide(ch, z); all.push({ ch, j, x: x + a / 2, l: at, t: deep, w: a + z * 0.5, h: z * 1.5 }); x += a + z * 0.012; at += a + z * 0.5; } row.push(at); deep += z * 1.5; });
      const sheet = canvas(Math.ceil(Math.max(1, ...row) * r), Math.ceil(Math.max(1, deep) * r)), c = sheet.getContext('2d'); c.scale(r, r); all.forEach((q, i) => (BT.Type.big || BT.Type.text)(c, q.ch, q.l + q.w / 2, q.t + q.h / 2, size[q.j], P.accent, { align: 'center', dry: P.ink, seed: i * 5 }));
      return { z, lines, size, sheet, all, tall: size.reduce((a, b) => a + b * 0.88, 0), small: small ? fit(small, 26 * z, W * 0.82, BT.Type.width) : 0 };
    }
    /* the name, on a strip torn off the dark */
    function card(g, u) {
      const k = u - BEAT.title[0]; if (k < 0 || !shout) return;
      const { x, y: mid, w: W, dir } = plank(), T = type || (type = lettering()), z = T.z, out = smooth(BEAT.title[1] - 0.16, BEAT.title[1], u), foot = small ? 44 * z : 0; Stage.screen(g);
      g.save(); g.translate(x + dir * out * W * 1.2, mid); g.rotate(-0.075);
      /* The strip comes down flat, from above, and whatever it hits jumps */
      const fall = 1 + 0.8 * Math.pow(1 - clamp(k / 0.1), 2) * (Stage.calm ? 0 : 1); if (k > 0.1) once('slam', () => Stage.shake(0.45));
      g.save(); g.scale(z * fall, (T.tall + foot) / 100 * fall); art.pulp.fill(g, P.pale); art.strip.fill(g, P.ink); g.globalAlpha = 0.16; art.grain.fill(g, P.pale); g.restore();
      let y = -(T.tall + foot) / 2; const line = T.size.map((q) => { const m = y + q * 0.44; y += q * 0.88; return m; }), r = T.sheet.width && Stage.view.dpr;
      T.all.forEach((q, i) => {
        const w = k - 0.08 - i * Math.min(0.05, 0.4 / shout.length), a = clamp(w / 0.16); if (a <= 0) return; const s = a < 1 ? lerp(2.3, 1, a * a * (3 - 2 * a)) : 1 + 0.05 * Math.sin(w * 16) * Math.exp(-(w - 0.16) * 6);
        g.drawImage(T.sheet, q.l * r, q.t * r, q.w * r, q.h * r, q.x - q.w / 2 * s, line[q.j] - q.h / 2 * s, q.w * s, q.h * s);
      });
      if (small && k > 0.4) { const a = outBack((k - 0.4) / 0.2); g.save(); g.translate(0, y + 15 * z); g.scale(a, a); BT.Type.text(g, small, 0, 0, T.small, P.pale, { align: 'center' }); g.restore(); }
      g.restore();
    }

    return { dur: DUR, begin, jobs, draw, end };
  }

  Cine.inkFront = inkFront;
  Cine.morphScene = morphScene;                                        // for the director and for tools: {dur, begin(), jobs(), draw(g, t, dt, u), end()}
  Cine.morph = (S, opts) => Cine.play(morphScene(S, opts));
})(window.BT = window.BT || {});

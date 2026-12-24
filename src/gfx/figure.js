/* BLEEDTHROUGH: BT.Figure, the living parts every student and boss is made of.

   Posing    poser() blends mood poses, track() keyframes, gaze() eyes that follow, blink(), beat() for slow idles
   Limbs     tube() arms and fingers, combed() ink shadow down a limb, line() a quick brush line
   Hands     hand() any raised hand, fist() round a shaft, grip() over the page's edge
   Faces     ball() round boss eye, eye() drawn human eye, brow(), mouth()
   Weather   arc() live crackle, bolt() cut-paper thunderbolt, star() jagged impact shape
   Baking    sprite() boiling picture that costs one drawImage, lay() paints a Stage.layer safely, corner() finds the page's corner

   Nothing here knows about a subject: colors always come in as arguments.
   Coordinates are whatever space the caller is in. Angles are radians, y grows downward. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, sample, normals, form, blot, canvas } = BT.Ink;

  const hash = (n) => { n = Math.imul(n ^ (n >>> 13), 0x5bd1e995); n ^= n >>> 15; return ((Math.imul(n, 0x27d4eb2d) >>> 0) / 4294967296) * 2 - 1; };
  const dot = (g, x, y, rx, ry, color, rot = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); g.fill(); };
  /* run fn in a moved, turned, scaled space. sy defaults to sx */
  function at(g, x, y, rot, sx, fn, sy = sx) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); fn(g); g.restore(); }

  /* paint a Stage.layer without losing the space you were in (its own draw() resets the transform) */
  function lay(g, layer) { g.save(); layer.draw(g); g.restore(); }
  /* scene point at the page's top left corner on this phone, plus dx, dy: where grip() takes hold */
  function corner(dx, dy) { const S = BT.Stage, q = S.pageToScene(-200, -S.view.pageH / 2); return { x: Math.max(q.x, -300) + dx, y: q.y + dy }; }

  // ------------------------------------------------------------------ posing
  /* numbers, arrays and plain objects of numbers, mixed freely. a missing entry in b keeps a */
  function mix(a, b, k) {
    if (typeof a === 'number') return typeof b === 'number' ? a + (b - a) * k : a;
    if (Array.isArray(a)) return a.map((v, i) => mix(v, b ? b[i] : undefined, k));
    const o = {};
    for (const key in a) o[key] = b && key in b ? mix(a[key], b[key], k) : a[key];
    return o;
  }
  /* poses: {idle: complete pose, other moods: only what differs, or (moodT, t, s) => what differs}
     speed: seconds each mood takes to arrive (default .34). returns pose(s, t), which never pops:
     a new mood starts from whatever was on screen in the previous frame. */
  function poser(poses, speed = {}) {
    let now = null, from = null, mood = null, was = 0;
    const goal = (m, s, t) => { const p = poses[m]; return p === undefined || m === 'idle' ? poses.idle : mix(poses.idle, typeof p === 'function' ? p(s.moodT, t, s) : p, 1); };
    return function pose(s, t) {
      const m = poses[s.mood] ? s.mood : 'idle';
      if (m !== mood || s.moodT < was) { from = now; mood = m; } was = s.moodT;       // hit twice in a row: the second hurt starts from the first, not from the face before it
      const d = speed[m] || 0.34, to = goal(m, s, t);
      now = !from || s.moodT >= d ? to : mix(from, to, d < 0.2 ? clamp(s.moodT / d) : outBack(s.moodT / d));
      return now;
    };
  }
  /* returns look(s, t, x, y) -> {x, y}, -1..1 each: where an eye at scene x,y should point */
  function gaze(reach = 260) {
    let gx = 0, gy = 0, last = -9;
    return function look(s, t, x, y) {
      const dx = s.look.x - x, dy = s.look.y - y, k = Math.max(reach, Math.hypot(dx, dy)), dt = t - last;
      const a = dt > 0 && dt < 0.4 ? 1 - Math.exp(-dt * 16) : 1;
      gx += (dx / k - gx) * a; gy += (dy / k - gy) * a; last = t;
      return { x: gx + noise1(t * 1.7, 5) * 0.05, y: gy + noise1(t * 1.3, 6) * 0.04 };       // eyes are never perfectly still
    };
  }
  /* 1 while the lids are down. a double blink now and then */
  function blink(t, every = 4.1, off = 0) {
    const k = (t + off) % every, two = Math.floor((t + off) / every) % 3 === 1;
    const one = (a) => (k > a && k < a + 0.15 ? Math.sin((k - a) / 0.15 * Math.PI) : 0);
    return Math.max(one(0), two ? one(0.22) : 0);
  }
  /* slow envelope: rises to 1, holds, falls, once every `every` seconds. for the big unsettling idle */
  function beat(t, every, len, inn = 0.35, out = 0.25, off = 0) {
    const k = (((t + off) % every + every) % every) / len;
    return k > 1 ? 0 : smooth(0, inn, k) * (1 - smooth(1 - out, 1, k));
  }

  /* keyframes: keys [[time, value], ...], values are numbers, arrays or objects. a third entry true means "snap": arrive fast, then sit */
  function track(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t > keys[i][0]) continue;
      const a = keys[i - 1], b = keys[i], k = (t - a[0]) / (b[0] - a[0]);
      return mix(a[1], b[1], b[2] ? 1 - Math.pow(1 - k, 4) : k * k * (3 - 2 * k));
    }
    return keys[keys.length - 1][1];
  }

  // ------------------------------------------------------------------ limbs
  /* quick brush line through [x, y, width, corner?] points */
  function line(g, q, color = INK) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, 3.5), N = normals(s, false), n = s.length;
    g.beginPath();
    for (let i = 0; i < n; i++) g.lineTo(s[i][0] + N[i][0] * s[i][2] * 0.5, s[i][1] + N[i][1] * s[i][2] * 0.5);
    for (let i = n - 1; i >= 0; i--) g.lineTo(s[i][0] - N[i][0] * s[i][2] * 0.5, s[i][1] - N[i][1] * s[i][2] * 0.5);
    g.closePath(); g.fillStyle = color; g.fill();
  }
  function cap(out, e, n, r, blunt) {
    const K = r > 24 ? 16 : 8, a0 = Math.atan2(n[1], n[0]);
    for (let k = 1; k < K; k++) {
      const a = a0 + Math.PI * k / K, x = Math.cos(a), y = Math.sin(a), f = Math.sin(Math.PI * k / K) * r * (blunt - 1);
      out.push([e[0] + x * r - n[1] * f, e[1] + y * r + n[0] * f, x, y]);
    }
  }
  /* tapered limb through [x, y, width] points: solid fill, thick-to-thin contour, round far end.
     o: w [thin, thick], shade direction of the shadow side, blunt length of the end cap,
        round also round the near end, ink, inside(g, samples, normals) to shade it (clipped) */
  function tube(g, q, fill, o = {}) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, o.step || 6), N = normals(s, false), n = s.length;
    const sh = o.shade === undefined ? 0.75 : o.shade, sx = Math.cos(sh), sy = Math.sin(sh), w = o.w || [1, 3.4], P = [];
    for (let i = 0; i < n; i++) { const h = s[i][2] * 0.5; P.push([s[i][0] + N[i][0] * h, s[i][1] + N[i][1] * h, N[i][0], N[i][1]]); }
    cap(P, s[n - 1], N[n - 1], s[n - 1][2] * 0.5, o.blunt || 1);
    for (let i = n - 1; i >= 0; i--) { const h = s[i][2] * 0.5; P.push([s[i][0] - N[i][0] * h, s[i][1] - N[i][1] * h, -N[i][0], -N[i][1]]); }
    if (o.round) cap(P, s[0], [-N[0][0], -N[0][1]], s[0][2] * 0.5, 1);
    const path = (f) => { g.beginPath(); for (const p of P) { const d = f(p); g.lineTo(p[0] + p[2] * d, p[1] + p[3] * d); } g.closePath(); };
    if (w[1] > 0) { path((p) => { const d = clamp((p[2] * sx + p[3] * sy) * 0.5 + 0.5); return w[0] + (w[1] - w[0]) * d * Math.sqrt(d); }); g.fillStyle = o.ink || INK; g.fill(); }
    path(() => 0); g.fillStyle = fill; g.fill();
    if (o.inside) { g.save(); path(() => Math.min(1, w[0])); g.clip(); o.inside(g, s, N); g.restore(); }
    return s;
  }
  /* for tube's `inside`: solid ink down the shadow side with a hand-combed edge. off -.5..5 moves the edge */
  function combed(g, s, N, off, ink = INK, seed = 3) {
    const n = s.length, side = (i) => (N[i][0] * 0.7 + N[i][1] * 0.7 > 0 ? 1 : -1);
    const to = (i, k) => { const z = k * s[i][2] * side(i); g.lineTo(s[i][0] + N[i][0] * z, s[i][1] + N[i][1] * z); };
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const w = noise1(i * 0.36, seed) * 0.05;
      to(i, off + w); if (i % 2 === 1 && i < n - 1) to(i, off + w - 0.05 - 0.17 * Math.pow(Math.abs(hash(i * 31 + seed)), 1.5));
    }
    for (let i = n - 1; i >= 0; i--) to(i, 0.75);
    g.closePath(); g.fillStyle = ink; g.fill();
  }
  /* for tube's `inside`: bands that wrap round a sleeve. o: gap, start 0|1, bow (how round it looks), color */
  function stripes(g, s, N, o = {}) {
    const gap = o.gap || 13, bow = o.bow || 6, cut = [];
    let acc = 0;
    for (let i = 1; i < s.length; i++) { acc += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); if (acc > gap * (cut.length + 1)) cut.push(i); }
    const P = (i, u) => { const h = s[i][2] * 0.56 * u, z = bow * (1 - u * u); g.lineTo(s[i][0] + N[i][0] * h - N[i][1] * z, s[i][1] + N[i][1] * h + N[i][0] * z); };
    g.fillStyle = o.color || INK;
    for (let k = o.start || 0; k + 1 < cut.length; k += 2) {
      g.beginPath();
      for (let u = -1; u < 1.01; u += 0.25) P(cut[k], u);
      for (let u = 1; u > -1.01; u -= 0.25) P(cut[k + 1], u);
      g.fill();
    }
  }

  // ------------------------------------------------------------------ hands
  /* a skin is {fill, ink, nail, hi}. `hi` is the color of dry highlights, `nail` of the nails */
  const PALM = form('-27,2 -31,-26 -27,-54! -10,-65 10,-64 27,-52! 30,-28 25,2 12,12 -12,12', { w: [1.4, 4.6], shade: 0.9, rough: 0.5, seed: 9101 });
  const PALM_SHADE = blot('32,-60! 14,-46 17,-30 6,-14 10,14! 44,20! 44,-60!', { seed: 9102, rough: 0.8 });
  const KNUCKLE = [[-20, -57], [-7, -61], [8, -59], [20.5, -51]], BONE1 = [28, 31, 29, 22], BONE2 = [23, 26, 24, 18], THICK = [17, 17.5, 16.5, 14];
  /* any raised hand. The wrist is at 0,0 and the fingers point up; the thumb is on the left (flip: scale x by -1).
     p: curl [index, middle, ring, little] 0 straight .. 1 folded into the palm
        spread 0..1 fan, thumb: angle (-.9 out to the side .. +.7 across the palm), tuck: bend of its tip, lean: all fingers sideways
     o: back true when we see the back of the hand; prop(g) drawn inside the grip, between palm and fingers;
        long: finger length; shade: true for an ink half; slim: finger thickness */
  function hand(g, p, skin, o = {}) {
    const ink = skin.ink || INK, nail = skin.nail || ink, long = o.long || 1, slim = o.slim || 1, back = !!o.back, c = { w: [1.3, 4.2], ink };
    PALM.draw(g, skin.fill, ink);
    if (o.shade !== false) PALM.within(g, () => PALM_SHADE.fill(g, ink));
    if (!back) { line(g, [[-24, -34, 0.6], [-9, -31, 2.6], [-1, -16, 2.4], [-5, 2, 0.6]], ink); line(g, [[-20, -48, 0.5], [2, -43, 2], [17, -46, 0.5]], ink); }
    if (o.prop) o.prop(g);
    const F = KNUCKLE.map((k, i) => {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72;
      const dx = Math.sin(a), dy = -Math.cos(a), l1 = BONE1[i] * long * Math.cos(t1), l2 = BONE2[i] * long * Math.cos(t2), w = THICK[i] * slim * (1 + 0.14 * u);
      const mx = k[0] + dx * l1, my = k[1] + dy * l1;
      return { u, w, a, mx, my, x: mx + dx * l2, y: my + dy * l2, bx: k[0] - dx * 9, by: k[1] - dy * 9, dx, dy };
    });
    const tip = (f) => {                                       // the nail shows on a back-of-hand, and again once a finger folds over
      const k = back ? 1 - smooth(0.4, 0.7, f.u) : smooth(0.55, 0.8, f.u); if (k < 0.05) return;
      const s = f.u > 0.5 ? -1 : 1;
      at(g, f.x + f.dx * s * f.w * 0.16, f.y + f.dy * s * f.w * 0.16, f.a + (s < 0 ? Math.PI : 0), k, () => {
        dot(g, 0, 0, f.w * 0.33, f.w * 0.5, ink); if (nail !== ink) dot(g, 0, 0.4, f.w * 0.33 - 1.8, f.w * 0.5 - 1.9, nail); else dot(g, -f.w * 0.1, -f.w * 0.1, 1.1, f.w * 0.2, skin.hi || skin.fill, 0.2);
      });
    };
    for (let i = 3; i >= 0; i--) {
      const f = F[i];
      if (f.u < 0.5) {
        tube(g, [[f.bx, f.by, f.w * 1.02], [f.mx, f.my, f.w * 0.98], [f.x, f.y, f.w * 0.78]], skin.fill, { ...c, blunt: 1.2 });
        line(g, [[f.mx - f.w * 0.3, f.my + 1, 0.4], [f.mx, f.my + 2.6, 1.7], [f.mx + f.w * 0.3, f.my + 1, 0.4]], ink);
      } else {                                                 // folded: the near joint sits behind the far one
        tube(g, [[f.bx, f.by, f.w], [f.mx, f.my, f.w * 1.04]], skin.fill, c);
        tube(g, [[f.mx, f.my, f.w * 1.06], [f.x, f.y, f.w * 0.9]], skin.fill, { ...c, round: 1 });
      }
      tip(f);
    }
    const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -19 + Math.sin(a) * 27, jy = -17 - Math.cos(a) * 27, tx = jx + Math.sin(a + b) * 22 * long, ty = jy - Math.cos(a + b) * 22 * long;
    tube(g, [[-13, -8, 21 * slim], [jx, jy, 18.5 * slim], [tx, ty, 13.5 * slim]], skin.fill, { ...c, blunt: 1.25 });
    dot(g, -12, -7, 9.5, 9, skin.fill);
    line(g, [[jx - 5, jy + 1, 0.4], [jx, jy + 3, 1.6], [jx + 5, jy + 1.5, 0.4]], ink);
    if (back || a > -0.1) at(g, tx + Math.sin(a + b) * 2, ty - Math.cos(a + b) * 2, a + b, 1, () => { dot(g, 0, 0, 4.6 * slim, 6.6 * slim, ink); if (nail !== ink) dot(g, 0, 0.3, 3, 5, nail); else dot(g, -1.4, -1.4, 0.9, 2.8, skin.hi || skin.fill, 0.2); });
  }
  /* ready-made hands to blend between with mix() */
  hand.open = { curl: [0, 0, 0.02, 0.05], spread: 1, thumb: -1.05, tuck: 0.1, lean: 0 };
  hand.fist = { curl: [0.96, 1, 1, 0.98], spread: 0, thumb: 0.95, tuck: 0.55, lean: 0 };
  hand.point = { curl: [0, 0.96, 1, 1], spread: 0, thumb: 0.75, tuck: 0.6, lean: 0 };
  hand.claw = { curl: [0.36, 0.3, 0.34, 0.42], spread: 0.95, thumb: -0.8, tuck: 0.75, lean: 0 };
  hand.limp = { curl: [0.2, 0.34, 0.42, 0.46], spread: 0.35, thumb: -0.45, tuck: 0.3, lean: 0 };

  /* a heavy fist round a shaft. local y runs along the shaft; draw fist.back, then the shaft, then fist.front */
  const FB = {
    palm: form('-14,-58 28,-66 60,-46 74,0 64,46 26,60 -12,54 -22,0', { w: [3, 7], shade: 1.1, seed: 9110 }),
    back: form('34,-56 58,-44 76,0 66,44 40,58! 34,44 42,34! 32,22 42,10! 32,-2 42,-14! 32,-26 40,-38!', { w: [2.4, 7], shade: 1.1, seed: 9111 }),
    dark: blot('62,-50! 58,-10 64,24 44,60! 90,60! 90,-50!', { seed: 9112 }),
  };
  const fist = {
    back(g, x, y, rot, s, skin) { at(g, x, y, rot, s, () => FB.palm.black(g, skin.ink)); },
    /* open 0..1 lets go: the fingers fly straight */
    front(g, x, y, rot, s, skin, t, open = 0) {
      const { fill, ink } = skin, nail = skin.nail || skin.hi;
      at(g, x, y, rot, s, () => {
        for (let i = 3; i >= 0; i--) {
          const yy = -36 + i * 25, q = Math.sin(t * 2.2 + i * 0.5) * 1.2, w = i === 3 ? 23 : 27, o = open * (34 + 9 * Math.sin(i * 1.3)), v = open * (i - 1.5) * 13;
          tube(g, [[44, yy + 4, w], [22 - o * 0.3, yy - 3 + v * 0.3, w * 1.06], [-6 - o * 0.8, yy - 3 + v * 0.7, w], [-27 + q - o * 1.3, yy + 4 + v * 1.4, w * 0.86]], fill, { w: [2.2, 6], shade: 1.1, blunt: 0.9, ink });
          line(g, [[18 - o * 0.3, yy - 12 + v * 0.3, 0.6], [14 - o * 0.3, yy - 1 + v * 0.3, 3.6], [17 - o * 0.3, yy + 8 + v * 0.3, 0.8]], ink); line(g, [[-11 - o * 0.8, yy - 11 + v * 0.7, 0.6], [-14 - o * 0.8, yy - 2 + v * 0.7, 3], [-12 - o * 0.8, yy + 7 + v * 0.7, 0.8]], ink);
        }
        FB.back.draw(g, fill, ink); FB.back.within(g, () => FB.dark.fill(g, ink));
        const u = open * 26;
        tube(g, [[46, -42, 32], [24 + u * 0.2, -62 - u * 0.5, 29], [-6 + u * 0.4, -68 - u * 1.1, 26], [-24 + u * 0.6, -62 - u * 1.9, 21]], fill, { w: [2.4, 6.5], shade: 1.1, ink });
        dot(g, 46, -36, 12, 15, fill);
        at(g, u * 0.5, -u * 1.5, 0, 1, () => { line(g, [[4, -80, 0.6], [2, -69, 3.4], [6, -59, 0.8]], ink); dot(g, -23, -64, 9.7, 7.6, ink, 0.2); dot(g, -23, -64, 7.3, 5.2, nail, 0.2); });
      });
    },
  };

  /* a hand that has hold of the page: knuckles above the edge, four fingertips over it. x,y is on the page's edge.
     o: s scale, slim 1 heavy .. .7 slender, drum(i) 0..1 raises finger i (0 is the little finger), lift 0..1 lets go and leaves,
        press 0..1 digs in, claws nail length, arm(g) draws the sleeve in hand units: it should come in from x < -140 */
  const GF = [[-88, 70, 36], [-46, 82, 40], [-2, 80, 40], [40, 66, 37]];
  function grip(g, x, y, skin, o = {}) {
    const { fill, ink } = skin, nail = skin.nail || skin.hi, slim = o.slim || 1, lift = o.lift || 0, dr = o.drum || (() => 0), press = o.press || 0, claws = o.claws || 1, edge = 0.1 + (1 - slim) * 0.7;
    if (lift > 0.985) return;
    const up = smooth(0, 1, lift);
    at(g, x - up * 190, y - up * 250 - Math.sin(up * Math.PI) * 26, -0.5 * up, o.s || 1, () => {
      const F = GF.map((f, i) => { const d = Math.max(dr(i), clamp(lift * 2.4 - (3 - i) * 0.16)); return { x: f[0], y: f[1] + press * 5, w: f[2] * slim, d, up: d * 13 }; });
      if (lift < 0.3) {                                        // solid shadow on the paper
        for (const f of F) dot(g, f.x + 11 + f.d * 4, f.y - 13 + f.d * 5, f.w * 0.56, (24 - f.d * 5) * (1 - lift * 3), ink, 0.12);
        g.fillRect(-104, 26, 172, 30 * (1 - lift * 3));
      }
      if (o.arm) o.arm(g);
      F.forEach((f, i) => {
        const X = f.x, w = f.w, u = f.up, dark = (c) => {
          c.fillStyle = ink; c.beginPath(); c.moveTo(X + w * edge, -20); c.quadraticCurveTo(X + w * (edge + 0.4), 4, X + w * (edge + 0.2), 26 - u); c.quadraticCurveTo(X + w * (edge + 0.12), 40 - u, X + w * (edge + 0.26), f.y); c.lineTo(X + w, f.y); c.lineTo(X + w, -20); c.fill();
        };
        tube(g, [[X + 2, -10, w * 0.96], [X, 26 - u, w * 1.08], [X + 1, f.y - f.w * 0.5 - u * 1.5, w * 0.9]], fill, { w: [2.6, 7], shade: 0.9, blunt: 1.1, ink, inside: dark });
        line(g, [[X - 13 * slim, 27 - u, 0.8], [X - 2, 21 - u, 4], [X + 10 * slim, 25 - u, 0.8]], ink);
        line(g, [[X - 10 * slim, 34 - u, 0.5], [X - 2, 30 - u, 2.4], [X + 7 * slim, 32 - u, 0.5]], ink);
        at(g, X - 1.5, f.y - w * 0.4 - u * 1.5, (i - 1.5) * -0.03, slim, () => {
          const e = 8 * claws, q = () => { g.beginPath(); g.moveTo(-9, -7); g.quadraticCurveTo(0, -12, 9, -7); g.quadraticCurveTo(10, 4, 7, e); g.quadraticCurveTo(0, e * 1.7, -7, e); g.quadraticCurveTo(-10, 4, -9, -7); g.closePath(); };
          q(); g.fillStyle = nail; g.fill(); g.lineWidth = 2.6; g.strokeStyle = ink; g.stroke();
          if (nail === ink) dot(g, -3.4, 0, 1.4, 5, skin.hi || fill, 0.12);
        });
      });
      const k = (i) => -F[i].d * 5;                            // back of the hand laps over the finger roots
      const high = 1 - (1 - slim) * 1.7, s = sample(BT.Ink.pts(`-160,${-66 * high} -100,${-76 * high} -30,${-66 * high} 40,${-44 * high} 70,-14 62,${14 + k(3)} 42,${20 + k(3)} 22,${8 + k(3)}! 16,${20 + k(2)} -4,${25 + k(2)} -22,${10 + k(2)}! -28,${22 + k(1)} -48,${26 + k(1)} -66,${11 + k(1)}! -72,${20 + k(0)} -92,${22 + k(0)} -112,8! -150,20`), true, 6), N = normals(s, true);
      g.beginPath(); s.forEach((p, i) => { const w = 2 + 5 * clamp(N[i][1]); g.lineTo(p[0] + N[i][0] * w, p[1] + N[i][1] * w); }); g.closePath(); g.fillStyle = ink; g.fill();
      g.beginPath(); s.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill();
      for (const q of [[-132, -52, -104, -38, -94, -10], [-84, -58, -58, -40, -50, -8], [-30, -50, -10, -36, -4, -8], [18, -38, 34, -26, 40, -6]]) line(g, [[q[0], q[1] * high, 0.8], [q[2], q[3] * high, 5.6 * slim], [q[4], q[5], 1.4]], ink);
      for (const q of [-91, -46, -2]) line(g, [[q - 13, 13, 0.5], [q, 8.5, 2.6], [q + 12, 12.5, 0.5]], ink);
      if (o.over) o.over(g);
    });
  }

  // ------------------------------------------------------------------ faces
  /* round boss eye with ink lids. e: x, y, r, look {x,y} -1..1, pupil size 0..1 of r, top / bot lids 0..1, ang slant of the top lid (+ is angry
     for the viewer's left eye, pass -ang for the right), blank true for a white blind eye. c: {fill, hi, ink, vein} */
  function ball(g, e, c) {
    const { x, y, r } = e, ink = c.ink || INK;
    dot(g, x, y, r + 3, r + 2, ink);
    if (e.top >= 0.97) { line(g, [[x - r * 0.9, y + r * 0.1, 0.8], [x, y + r * 0.42, 3.4], [x + r * 0.9, y + r * 0.1, 0.8]], c.vein || c.fill); return; }
    g.save(); g.beginPath(); g.ellipse(x, y, r, r, 0, 0, TAU); g.clip();
    g.fillStyle = c.fill; g.fillRect(x - r, y - r, r * 2, r * 2);
    if (!e.blank) {
      dot(g, x - r * 0.34, y - r * 0.3, r * 0.4, r * 0.34, c.hi, -0.5);
      const m = r * 0.62, px = x + e.look.x * m, py = y + e.look.y * m, pr = Math.max(1.5, e.pupil * r);
      dot(g, px, py, pr, pr, ink); if (pr > 6) dot(g, px - pr * 0.32, py - pr * 0.36, pr * 0.26, pr * 0.26, c.hi);
    }
    if (c.vein) line(g, [[x - r * 0.72, y + r * 0.52, 0.4], [x - r * 0.1, y + r * 0.74, 1.5], [x + r * 0.55, y + r * 0.6, 0.4]], c.vein);
    g.fillStyle = ink;
    if (e.top > 0.01) { const h = y - r + r * 2 * e.top, d = (e.ang || 0) * r; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, y - r * 1.2); g.lineTo(x + r * 1.2, h + d); g.quadraticCurveTo(x, h - r * 0.16, x - r * 1.2, h - d); g.fill(); }
    if (e.bot > 0.01) { const h = y + r - r * 2 * e.bot; g.beginPath(); g.moveTo(x - r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, h + r * 0.3); g.quadraticCurveTo(x, h - r * 0.22, x - r * 1.2, h + r * 0.3); g.fill(); }
    g.restore();
  }
  /* drawn human eye, outer corner on the left (flip: -1 for the viewer's right eye).
     e: x, y, s scale, flip, open 0..1.3, sq 0..1 lower lid pushes up (with open 0 it becomes a laughing arc), ang + is angry, - is pleading,
        tilt lifts the outer corner, iris 0..1 size, look {x,y}, wince 0..1 screws it shut, lash thickness. c: {ink, pale, iris, glow} */
  function eye(g, e, c = {}) {
    const ink = c.ink || INK, pale = c.pale || PAPER, f = e.flip || 1, W = 25, ang = e.ang || 0, sq = clamp(e.sq || 0), lash = e.lash || 1;
    g.save(); g.translate(e.x, e.y); g.scale((e.s || 1) * f, e.s || 1);
    if (e.wince > 0.5) {
      const k = e.wince;
      line(g, [[-W * 0.95, -14 * k, 1.6], [-W * 0.1, -3, 8], [W * 0.72, 3, 9.5, 1], [0, 7, 7], [-W * 0.8, 15 * k, 1.4]], ink);
      line(g, [[W * 0.9, -9, 0.6], [W * 1.06, 2, 3], [W * 0.92, 12, 0.6]], ink); line(g, [[-W * 0.5, 17, 0.4], [W * 0.1, 15, 2.2], [W * 0.6, 12, 0.4]], ink);
      g.restore(); return;
    }
    const shut = lerp(8, -7, sq), open = clamp(e.open, 0, 1.35), top = lerp(shut, -17, open), bot = lerp(shut, 14, clamp(open * 1.6) * (1 - sq * 0.62));
    const O = [-W, 3 - (e.tilt || 0) * 7], I = [W * 0.92, 7 + ang * 2.5], u1 = [-W * 0.62, top - 3 - ang * 2], u2 = [W * 0.4, top - 1 + ang * 12];
    const up = (k) => { const v = 1 - k, a = v * v * v, b = 3 * v * v * k, d = 3 * v * k * k, h = k * k * k; return [a * O[0] + b * u1[0] + d * u2[0] + h * I[0], a * O[1] + b * u1[1] + d * u2[1] + h * I[1]]; };
    if (open > 0.05) {
      g.beginPath(); g.moveTo(O[0], O[1]); g.bezierCurveTo(u1[0], u1[1], u2[0], u2[1], I[0], I[1]); g.bezierCurveTo(W * 0.55, bot + 3, -W * 0.55, bot + 3, O[0], O[1]); g.closePath();
      g.fillStyle = c.glow || pale; g.fill();
      g.save(); g.clip();
      const r = 13.5 * (e.iris === undefined ? 1 : e.iris), ix = e.look.x * 13 * f, iy = e.look.y * 9 - 1;
      dot(g, ix, iy, r, r * 1.04, c.iris || ink);
      if (r > 5) { dot(g, ix - r * 0.3 * f, iy - r * 0.22, r * 0.27, r * 0.32, pale); dot(g, ix + r * 0.42 * f, iy + r * 0.5, r * 0.12, r * 0.12, pale); }
      g.beginPath(); g.moveTo(O[0] - 4, O[1]); g.bezierCurveTo(u1[0], u1[1] + 4, u2[0], u2[1] + 4.5, I[0] + 3, I[1] + 2); g.lineTo(I[0], -40); g.lineTo(O[0] - 4, -40); g.fillStyle = ink; g.fill();
      g.restore();
    }
    const a = up(0.02), b = up(0.25), m = up(0.5), d = up(0.78);
    line(g, [[-W * 1.5, O[1] - 9 - (e.tilt || 0) * 5, 0.4], [-W * 1.18, O[1] - 1, 4.6 * lash], [a[0], a[1], 6.4 * lash], [b[0], b[1], 8 * lash], [m[0], m[1], 8.2 * lash], [d[0], d[1], 6.4 * lash], [I[0] + 3, I[1] + 3, 1.4]], ink);
    if (open > 0.05) { line(g, [[-W * 0.8, lerp(O[1], bot, 0.72), 0.5], [-W * 0.1, bot + 1.4, 2.4], [W * 0.62, bot - 0.5, 0.6]], ink); line(g, [[-W * 0.9, u1[1] - 1, 0.4], [-W * 0.35, top - 9 - ang * 2, 2], [W * 0.2, top - 8 + ang * 5, 2], [W * 0.62, top + ang * 9, 0.4]], ink); }
    if (e.bag) line(g, [[-W * 0.55, bot + 9, 0.4], [0, bot + 13, 1.8], [W * 0.5, bot + 9, 0.4]], ink);
    g.restore();
  }
  /* brush eyebrow over an eye at x, y. b: up lift, ang + is angry, arch, w thickness, s, flip, slit (a shaved gap) */
  function brow(g, x, y, b, color = INK, cut) {
    const f = b.flip || 1, s = b.s || 1, w = b.w || 1, q = (px, py, wd) => { const k = (px + 4) / 30; return [x + px * s * f, y + (py + k * (b.ang || 0) * 15 - (b.up || 0) - (b.arch || 0) * 9 * (1 - k * k)) * s, wd * w * s]; };
    line(g, [q(-36, -19, 1), q(-25, -27, 7.5), q(-6, -31, 11), q(12, -28, 10.5), q(27, -23, 4)], color);
    if (cut) line(g, [q(-20, -40, 0.6), q(-17, -29, 2.8), q(-15, -19, 0.6)], cut);
  }
  /* m: w half width, l / r corner heights (- is up), top height of the upper lip's middle, open jaw, skew -1..1 pulls it sideways,
        tooth height of upper teeth, low height of lower teeth, grit 0..1 clenched, lip contour weight, tongue 0..1
     c: {ink, teeth, tongue, throat}  o: n teeth across, gold index of a gold tooth and its color, fang 0..1 */
  function mouth(g, m, c = {}, o = {}) {
    const ink = c.ink || INK, W = m.w, sk = (m.skew || 0) * W * 0.6, top = m.top || 0, open = Math.max(0, m.open), cy = 2 * top - (m.l + m.r) / 2, low = (top + open - (m.l + m.r) * 0.125) / 0.75;
    const T = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * sk + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r]; };
    const path = () => { g.beginPath(); g.moveTo(-W, m.l); g.quadraticCurveTo(sk, cy, W, m.r); g.bezierCurveTo(W * 0.95, lerp(m.r, low, 0.98), -W * 0.95, lerp(m.l, low, 0.98), -W, m.l); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = m.lip || 6; g.strokeStyle = ink; g.stroke(); g.fillStyle = c.throat || ink; g.fill();
    if (open < 2) return;
    g.save(); path(); g.clip();
    const n = o.n || 7, bw = W * 2 / n, grit = clamp(m.grit || 0), hU = lerp(m.tooth === undefined ? 10 : m.tooth, open * 0.52 + 3, grit), hL = lerp(m.low || 0, open * 0.56 + 3, grit);
    if (m.tongue > 0.02) { const y = top + open; dot(g, sk * 0.5 + 2, y + 4 - m.tongue * 4, W * 0.55, open * 0.34 * m.tongue + 4, c.tongue || c.teeth); }
    if (hL > 0.5) for (let i = 0; i < n + 1; i++) { const x = -W + bw * i, k = clamp((x + W) / (2 * W)), y = lerp(m.l * (1 - k) + m.r * k, top + open, Math.pow(4 * k * (1 - k), 0.55)) + 3, h = hL * (0.9 + 0.1 * hash(i * 7)); tooth(x, y, bw * 0.86, -h, c.teeth || PAPER); }
    if (hU > 0.5) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, p = T(k), h = hU * (1 - Math.abs(k - 0.5) * 0.5) + (i === (o.fang || -9) ? hU * 0.55 : 0); tooth(p[0], p[1] - 3, bw * (o.gapAt === i ? 0.62 : 0.88), h + 3, i === o.gold ? o.goldColor : c.teeth || PAPER, i === o.fang); }
    g.restore();
    function tooth(x, y, w, h, col, sharp) {
      g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y);
      if (sharp) { g.lineTo(x + w * 0.1, y + h); g.lineTo(x - w * 0.1, y + h); } else { g.lineTo(x + w / 2 - 0.6, y + h * 0.78); g.quadraticCurveTo(x, y + h * 1.1, x - w / 2 + 0.6, y + h * 0.78); }
      g.fill();
    }
  }

  // ------------------------------------------------------------------ weather and impact
  /* live crackle between two points. c: {ink, hot, core}. re-roll `seed` about 14 times a second */
  function arc(g, x0, y0, x1, y1, seed, w, amp, fork, c) {
    const R = rnd(seed), n = 7, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, P = [[x0, y0]];
    for (let i = 1; i < n; i++) { const u = i / n + R.range(-0.04, 0.04), a = R.range(-1, 1) * amp * L * Math.sin(Math.PI * u); P.push([x0 + dx * u - dy / L * a, y0 + dy * u + dx / L * a]); }
    P.push([x1, y1]);
    const path = (k, pad) => {
      const W = (i) => w * k * (1 - 0.75 * i / n) * 0.5 + pad; g.beginPath();
      for (let i = 0; i <= n; i++) g.lineTo(P[i][0] - dy / L * W(i), P[i][1] + dx / L * W(i));
      for (let i = n; i >= 0; i--) g.lineTo(P[i][0] + dy / L * W(i), P[i][1] - dx / L * W(i));
      g.closePath();
    };
    path(1.9, 1.4); g.fillStyle = c.ink; g.fill(); path(1, 0); g.fillStyle = c.hot; g.fill(); if (w > 4) { path(0.36, 0); g.fillStyle = c.core; g.fill(); }
    if (fork) for (let i = 2; i < n - 1; i += 2) { const p = P[i], a = Math.atan2(dy, dx) + R.range(-1.3, 1.3), l = L * R.range(0.1, 0.24); arc(g, p[0], p[1], p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, seed + i * 7, w * 0.55, 0.18, 0, c); }
  }
  /* the thunderbolt as an object: a cut-paper zigzag from a to b. fat 1 is hand-held, 3 is falling on you */
  function bolt(g, ax, ay, bx, by, fat, c) {
    const L = Math.hypot(bx - ax, by - ay), b = BT.Ink.boil, h = fat;
    const Z = [[0, -6], [L * 0.3, -26], [L * 0.27, -7], [L * 0.58, -22], [L * 0.55, -4], [L, 0], [L * 0.5, 16], [L * 0.53, 2], [L * 0.2, 20], [L * 0.235, 5], [0, 12]];
    at(g, ax, ay, Math.atan2(by - ay, bx - ax), 1, () => {
      const p = (k, color) => {
        g.beginPath();
        Z.forEach((z, i) => { const s = i < 5 ? -1 : 1, ex = i === 5 ? k * 3.2 : i === 0 || i === 10 ? -k : 0; g.lineTo(z[0] + ex + hash(i * 13 + b) * 1.6, z[1] * h + s * k * (i === 5 ? 0 : 1) + hash(i * 7 + b * 3) * 1.6); });
        g.closePath(); g.fillStyle = color; g.fill();
      };
      p(5 + 1.5 * fat, c.ink); p(0, c.hot);
      g.beginPath(); for (const z of [[6 / L, -1], [0.29, -18], [0.25, -4], [0.56, -15], [0.52, -1], [0.8, -1.4], [0.5, 3], [0.54, -8], [0.23, 4], [0.26, -9]]) g.lineTo(z[0] * L, z[1] * h);
      g.closePath(); g.fillStyle = c.core; g.fill();
    });
  }
  /* points for blot() or form(): a jagged impact. n spikes, r0 inner and r1 outer radius */
  function star(n, r0, r1, seed, sx = 1, sy = 1) {
    const R = rnd(seed), a = [], o = R() * TAU;
    for (let i = 0; i < n * 2; i++) { const q = o + (i + R.range(-0.22, 0.22)) / (n * 2) * TAU, r = i % 2 ? r0 * R.range(0.8, 1.15) : r1 * R.range(0.6, 1.1); a.push(`${(Math.cos(q) * r * sx).toFixed(1)},${(Math.sin(q) * r * sy).toFixed(1)}!`); }
    return a.join(' ');
  }
  /* sweat, tears, spit: a drop with its tail toward -dir */
  function drop(g, x, y, r, dir, fill, ink = INK) { if (!(r > 0)) return;
    at(g, x, y, dir - Math.PI / 2, 1, () => { for (const [k, col] of [[1.8, ink], [0, fill]]) { g.beginPath(); g.moveTo(0, -r * 2.3 - k * 1.6); g.bezierCurveTo(r * 0.5, -r, r + k, -r * 0.4, r + k, r * 0.25); g.arc(0, r * 0.25, r + k, 0, Math.PI); g.bezierCurveTo(-r - k, -r * 0.4, -r * 0.5, -r, 0, -r * 2.3 - k * 1.6); g.fillStyle = col; g.fill(); } });
  }

  // ------------------------------------------------------------------ baking
  /* anything that moves but does not bend. draw(g) is baked three times (one per boil) at the stage's resolution, in the box
     [left, top, right, bottom]; .draw(g) is then a single drawImage. zoom: bake bigger if you will scale it up.
     bake() asks for it: at once, or as jobs on Ink.queue when there is one. After a resize the old set is drawn, stretched, until
     the new one is ready. Empty margins are cut off. free() it with the scene. */
  function sprite(draw, box, o = {}) {
    const [l, t, r, b] = box, n = o.still ? 1 : 3, Ink = BT.Ink, want = () => { const v = BT.Stage.view; return v.s * v.dpr * (o.zoom || 1); }, old = () => res !== want() || era !== BT.Stage.epoch;
    let set = null, res = 0, era = 0, asked = false, life = 0;         // life: what was started before a free() is not wanted after it
    const one = (i, k) => { const keep = Ink.boil, c = canvas((r - l) * k, (b - t) * k), q = c.getContext('2d'); Ink.boil = i; q.scale(k, k); q.translate(-l, -t); try { draw(q); } finally { Ink.boil = keep; } return Ink.crop(c); };
    const hang = (list, k) => { const was = set; set = list; res = k; era = BT.Stage.epoch; asked = false; if (was) was.forEach((e) => { if (e) Ink.drop(e.cv); }); };
    const now = () => { const k = want(), list = []; for (let i = 0; i < n; i++) list.push(one(i, k)); hang(list, k); };
    const jobs = () => {
      const k = want(), list = [], J = [], me = life; if (!asked || (set && !old())) { asked = false; return null; }
      for (let i = 0; i < n; i++) J.push(() => { if (me === life) list.push(one(i, k)); }); J.push(() => { if (me === life) hang(list, k); else list.forEach((e) => Ink.drop(e.cv)); }); return J;
    };
    const s = { seen: 0,
      get painted() { return !!set; },
      bake() { if (set && !old()) return; if (!Ink.queue) return now(); if (!asked) { asked = true; Ink.queue.push(jobs); } },
      draw(g) {
        s.seen = BT.Stage.now;
        if (!set) { if (n > 1 && Ink.haste) { const k = want(), i = Ink.boil % n, me = life; set = []; set[i] = one(i, k); res = k; era = BT.Stage.epoch; asked = false; for (let j = 0; j < n; j++) if (j !== i) Ink.haste.push(() => { if (me === life && set && !set[j] && res === k) set[j] = one(j, k); }); } else now(); } else if (old()) s.bake();
        const e = set[Ink.boil % n] || set.find((q) => q);  // the other two inkings may still be on their way: then the line holds still for a moment
        g.drawImage(e.cv, l + e.x / res, t + e.y / res, e.cv.width / res, e.cv.height / res);
      },
      free() { life++; asked = false; if (set) set.forEach((e) => { if (e) Ink.drop(e.cv); }); set = null; },
    };
    if (Ink.queue && Ink.queue.born) Ink.queue.born.push(s); return s;
  }

  BT.Figure = { hash, dot, at, lay, corner, mix, poser, track, gaze, blink, beat, line, tube, combed, stripes, hand, fist, grip, ball, eye, brow, mouth, arc, bolt, star, drop, sprite };
})(window.BT = window.BT || {});

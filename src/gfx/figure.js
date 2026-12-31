/* TIC TAC GO: BT.Figure, the living parts every student and boss is made of.

   Posing    poser() blends mood poses, track() keyframes, gaze() eyes that follow, blink(), beat() for slow idles
   Limbs     tube() arms and fingers, combed() ink shadow down a limb, line() a quick brush line
   Hands     hand() any raised empty hand, hold.* whatever is in one (pole, paper, pen, ball), fist() a heavy one round a shaft, grip() over the page's edge
   Faces     ball() round boss eye, eye() drawn human eye, brow(), mouth()
   Weather   arc() live crackle, bolt() cut-paper thunderbolt, star() jagged impact shape
   Baking    sprite() boiling picture that costs one drawImage, lay() paints a Stage.layer safely, corner() finds the page's corner

   Nothing here knows about a subject: colors always come in as arguments.
   Coordinates are whatever space the caller is in. Angles are radians, y grows downward. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, sample, normals, flow, slack, stripe, form, blot, canvas } = BT.Ink.knife;

  const hash = (n) => { n = Math.imul(n ^ (n >>> 13), 0x5bd1e995); n ^= n >>> 15; return ((Math.imul(n, 0x27d4eb2d) >>> 0) / 4294967296) * 2 - 1; };
  const dot = (g, x, y, rx, ry, color, rot = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); g.fill(); };
  /* run fn in a moved, turned, scaled space. sy defaults to sx */
  function at(g, x, y, rot, sx, fn, sy = sx) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); fn(g); g.restore(); }

  /* paint a Stage.layer without losing the space you were in (its own draw() resets the transform) */
  function lay(g, layer) { g.save(); layer.draw(g); g.restore(); }
  /* scene point at the page's top left corner on this phone, plus dx, dy: where grip() takes hold. A little higher than the paper begins, so that the fingers end in the margin and not on a square. When everything lies across the page is not in front of them: then the hand rests on the lower edge of their window (v.b), right above what you carry, and beside your heart. The fingertips reach a little over that edge (view.reach), out of the picture and onto the panel */
  const LIFT = 13; function corner(dx, dy) { const S = BT.Stage; const v = S.view; if (v.side) return { x: Math.max(-300, Math.min(-196, (v.rest - v.cx) / v.s)) + dx, y: v.b + v.reach / v.s - 44 + dy }; const q = S.pageToScene(-200, -v.pageH / 2); return { x: Math.max(q.x, -300) + dx, y: q.y + dy - LIFT }; }
  /* Across only fingers leave the window: whatever fn paints (a sleeve, a forearm) ends at its lower edge. Upright there is no such edge. at: { x, y, rot, s }, if the space one paints in has been moved, as it is in grip() */
  function sill(g, fn, at) {
    const v = BT.Stage.view; if (!v.side) return fn(g); const c = at ? Math.cos(at.rot) / at.s : 1, n = at ? Math.sin(at.rot) / at.s : 0, X = at ? at.x : 0, Y = at ? at.y : 0;
    g.save(); g.beginPath(); [[-2e3, -2e3], [2e3, -2e3], [2e3, v.b], [-2e3, v.b]].forEach(([x, y]) => g.lineTo((x - X) * c + (y - Y) * n, (y - Y) * c - (x - X) * n)); g.closePath(); g.clip(); fn(g); g.restore();
  }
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
  /* A line through [x, y, width, corner?] points. Thin ones (nowhere 3 wide) are wrinkles, creases and other noise, and they are left out. Unless they make this person: line(g, q, color, KEEP), and then they are as strong
     as every other line. KEEP is 1, or how wide it is at its widest */
  function line(g, q, color = INK, keep = 0) {
    let most = 0; for (const a of q) most = Math.max(most, a[2]); if (most < 3) { if (!keep) return; const k = (keep > 1 ? keep : 3.4) / most; q = q.map((a) => [a[0], a[1], Math.max(a[2] * k, 0.9), a[3]]); }
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, 3.5);
    stripe(g, s, normals(s, false)); g.fillStyle = color; g.fill();
  }
  /* several lines of one color as one fill: a fringe, a row of stitches. All of them have to run the same way and lie side by side, or they cut holes into each other */
  function lines(g, list, color = INK) { g.beginPath(); for (const q of list) { const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, 3.5); stripe(g, s, normals(s, false), undefined, true); } g.fillStyle = color; g.fill(); }
  function cap(out, e, n, r, blunt) {
    const K = r > 24 ? 16 : 8, a0 = Math.atan2(n[1], n[0]);
    for (let k = 1; k < K; k++) {
      const a = a0 + Math.PI * k / K, x = Math.cos(a), y = Math.sin(a), f = Math.sin(Math.PI * k / K) * r * (blunt - 1);
      out.push([e[0] + x * r - n[1] * f, e[1] + y * r + n[0] * f, x, y]);
    }
  }
  /* tapered limb through [x, y, width] points: solid fill, thick-to-thin contour, round far end.
     o: w [thin, thick], shade direction of the shadow side, blunt length of the end cap,
        round also round the near end, root: over this length the contour grows from nothing, so that a finger comes out of the hand it is drawn on,
        ink, inside(g, samples, normals) to shade it (clipped)
        per: so many points between two of q, whatever their distance (or a list, one for each), in place of one every `step`. For a limb that stretches and has a pattern on it that is counted by points: it stretches with the cloth */
  function tube(g, q, fill, o = {}) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, o.step || 6, o.per), N = normals(s, false), n = s.length;
    const sh = o.shade === undefined ? 0.75 : o.shade, sx = Math.cos(sh), sy = Math.sin(sh), w = o.w || [1, 3.4], P = [], K = [];
    for (let i = 0, l = 0; o.root && i < n; i++) { if (i) l += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); K.push(smooth(o.root * 0.25, o.root, l)); }
    for (let i = 0; i < n; i++) { const h = s[i][2] * 0.5; P.push([s[i][0] + N[i][0] * h, s[i][1] + N[i][1] * h, N[i][0], N[i][1], K[i]]); }
    cap(P, s[n - 1], N[n - 1], s[n - 1][2] * 0.5, o.blunt || 1);
    const cut = s.cut.slice(), back = P.length; for (let i = n - 1; i >= 0; i--) { const h = s[i][2] * 0.5; P.push([s[i][0] - N[i][0] * h, s[i][1] - N[i][1] * h, -N[i][0], -N[i][1], K[i]]); }
    for (let i = s.cut.length - 1; i >= 0; i--) cut.push((back + n - 1 - (s.cut[i] >> 1)) * 2 + (s.cut[i] & 1));
    if (o.round) cap(P, s[0], [-N[0][0], -N[0][1]], s[0][2] * 0.5, 1);
    if (o.round) cut.push(P.length * 2 - 2); const tol = slack(g), A = new Float64Array(P.length * 2);
    const path = (f, on = 0) => { g.beginPath(); for (let i = 0; i < P.length; i++) { const p = P[i], d = f(p), b = p[4] === 0 ? on : 0; A[i * 2] = p[0] + p[2] * d - N[0][1] * b; A[i * 2 + 1] = p[1] + p[3] * d + N[0][0] * b; } g.moveTo(A[0], A[1]); flow(g, A, cut, tol); g.closePath(); };
    if (w[1] > 0) { path((p) => { const d = clamp((p[2] * sx + p[3] * sy) * 0.5 + 0.5); const e = w[0] + (w[1] - w[0]) * d * Math.sqrt(d); return p[4] === undefined ? e : e * p[4] - (1 - p[4]); }, 1.5); g.fillStyle = o.ink || INK; g.fill(); }      // where it grows out, the ink stays inside the skin: no seam
    path(() => 0); g.fillStyle = fill; g.fill();
    if (o.inside) { g.save(); path(() => Math.min(1, w[0])); g.clip(); o.inside(g, s, N); g.restore(); }
    return s;
  }
  /* for tube's `inside`: solid ink down the shadow side, with one clean edge. off -.5..5 moves the edge.
     The limb decides as a whole which side is the dark one: asked point by point, an arm that lies along the light would change its mind half way and look broken in two.
     Only where it really turns over (an elbow) does the shade change sides, and there one runs out to a point while the other begins. No jumps, along the arm or from frame to frame */
  function combed(g, s, N, off, ink = INK, seed = 3) {
    const n = s.length; let all = 0, on = [], mixed = false; for (let i = 0; i < n; i++) all += (N[i][0] + N[i][1]) * 0.7;
    all = clamp(all / n * 15, -0.35, 0.35);
    for (let i = 0; i < n; i++) { const v = (N[i][0] + N[i][1]) * 0.7; on.push(clamp((v * Math.abs(v) * 2.2 + all) / 0.15, -1, 1)); if (on[i] !== on[0]) mixed = true; }        // 1: dark on N's side .. -1: on the other
    for (let k = 0; mixed && k < 2; k++) {
      const q = on; on = q.map((v, i) => { const r = Math.max(2, Math.round(s[i][2] * 0.05)); let a = 0; for (let j = i - r; j <= i + r; j++) a += q[j < 0 ? 0 : j > n - 1 ? n - 1 : j]; return a / (r * 2 + 1); });
    }
    g.fillStyle = ink;
    for (let side = 1; side > -2; side -= 2) {
      const to = (j, v) => { const z = v * s[j][2] * side; g.lineTo(s[j][0] + N[j][0] * z, s[j][1] + N[j][1] * z); };
      for (let i = 0, u; i < n; i++) {
        if ((1 + side * on[i]) / 2 < 0.01) continue; const from = i; g.beginPath();
        for (; i < n && (u = (1 + side * on[i]) / 2) >= 0.01; i++) {
          const e = off + (0.56 - off) * (1 - u);
          to(i, e);
        }
        for (let j = i - 1; j >= from; j--) to(j, 0.75);
        g.closePath(); g.fill();
      }
    }
  }
  /* for a finger's `inside`: one shadow that begins as a point at the knuckle and goes round the tip */
  function under(g, s, N, off, ink = INK) {
    const n = s.length, e = s[n - 1], M = N[n - 1], h = e[2] * 0.5, d = N[n >> 1][0] + N[n >> 1][1] > 0 ? 1 : -1, P = (x, y) => [e[0] + M[0] * d * x * h - M[1] * y * h, e[1] + M[1] * d * x * h + M[0] * y * h];        // x: across the tip, towards the dark. y: on past the end of it
    g.beginPath(); for (let i = 0; i < n; i++) { const v = lerp(0.56, off, smooth(0.24, 0.56, i / n)) * s[i][2] * d; g.lineTo(s[i][0] + N[i][0] * v, s[i][1] + N[i][1] * v); }
    g.quadraticCurveTo(...P(off * 1.8, 0.95), ...P(-0.3, 1.3)); g.lineTo(...P(2, 2.4)); for (let i = n - 1; i >= 0; i--) g.lineTo(s[i][0] + N[i][0] * s[i][2] * 0.8 * d, s[i][1] + N[i][1] * s[i][2] * 0.8 * d); g.closePath(); g.fillStyle = ink; g.fill();
  }
  /* for tube's `inside`: a tape measure. all: how long the limb is, at(d): the place d along it, [x, y, width, normal x, normal y].
     Whatever is knitted, sewn or painted on a limb lies at a length, or at a share of all of it, never at the nth of its points: a limb that gets longer has more of them, and what hangs on them hops about. (Or it has always the same number: `per` in tube) */
  function ruler(s, N) {
    const n = s.length, far = [0]; for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
    return { all: far[n - 1], at(d) { let i = 1; while (i < n - 1 && far[i] < d) i++; const p = s[i - 1], q = s[i], a = N[i - 1], b = N[i], k = clamp((d - far[i - 1]) / ((far[i] - far[i - 1]) || 1)); return [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k), lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } };
  }
  /* for tube's `inside`: bands that wrap round a sleeve. o: gap, start 0|1, bow (how round it looks), color, end.
     Every band is the same band as long as one looks at it. They are counted from the near end, and when the limb gets longer what is new comes out at the far one; end: the other way round, for a sleeve that goes with the hand and comes out from behind a desk */
  function stripes(g, s, N, o = {}) {
    const gap = o.gap || 13, bow = o.bow || 6, R = ruler(s, N), side = (d, f) => { const p = R.at(o.end ? R.all - d : d), h = p[2] * 0.56 * f; for (let u = -1; u < 1.01; u += 0.25) { const z = bow * (1 - u * u); g.lineTo(p[0] + p[3] * h * u - p[4] * z, p[1] + p[4] * h * u + p[3] * z); } };
    g.fillStyle = o.color || INK;
    for (let d = gap * ((o.start || 0) + 1); d < R.all; d += gap * 2) { g.beginPath(); side(d, 1); side(Math.min(R.all, d + gap), -1); g.fill(); }
  }

  // ------------------------------------------------------------------ hands
  /* a skin is {fill, ink, nail, hi, nails}. nails: true for somebody whose nails say something about them (polish, claws, paint). Everybody else has none, and no knuckles. `hi` is the color of dry highlights, `nail` of the nails */
  const PALM = form('-27,2 -31,-26 -27,-54! -10,-65 10,-64 27,-52! 30,-28 25,2 12,12 -12,12', { w: [1.4, 4.6], shade: 0.9, rough: 0.5, seed: 9101 });
  const PALM_SHADE = blot('33,-40! 19,-31 6,-14 10,14! 44,20! 44,-40!', { seed: 9102, rough: 0.8 });       // it begins below the little finger: every finger stands on skin
  const KNUCKLE = [[-20, -57], [-7, -61], [8, -59], [20.5, -51]], BONE1 = [28, 31, 29, 22], BONE2 = [23, 26, 24, 18], THICK = [17, 17.5, 16.5, 14];
  /* any raised hand. The wrist is at 0,0 and the fingers point up; the thumb is on the left (flip: scale x by -1).
     p: curl [index, middle, ring, little] 0 straight .. 1 folded into the palm
        spread 0..1 fan, thumb: angle (-.9 out to the side .. +.7 across the palm), tuck: bend of its tip, lean: all fingers sideways
        pinch 0..1: index finger and thumb meet beside the hand (at hand.TIP) and hold something thin there, the other three do what curl says
     o: back true when we see the back of the hand; under: the thumb is behind the hand, and what it holds is between the two (a card, a palette); away: with back, folded fingers go away from us: a knuckle is all there is of them, and a fist is a fist; prop(g) drawn inside the grip, between palm and fingers;
        long: finger length; shade: true for an ink half; slim: finger thickness; low: a thumb that stands off begins so much further down, then the ball of it runs straight into the sleeve and the wrist stays slim */
  function hand(g, p, skin, o = {}) {
    const ink = skin.ink || INK, nail = skin.nail || ink, long = o.long || 1, slim = o.slim || 1, back = !!o.back, c = { w: [1.3, 4.2], ink }, pin = p.pinch || 0;
    const a = p.thumb === undefined ? -0.9 : p.thumb, ball = 1 - smooth(0, 0.4, a);         // the crease round the ball of the thumb is gone once the thumb lies on it
    if (o.under) { thumb(); if (o.prop) o.prop(g); }
    PALM.draw(g, skin.fill, ink);
    if (o.shade !== false) PALM.within(g, () => PALM_SHADE.fill(g, ink));
    if (!back) { if (ball > 0.3) line(g, [[-24, -34, 0.6], [-9, -31, 2.6 * ball], [-1, -16, 2.4 * ball], [-5, 2, 0.6 * ball]], ink); if (p.curl[1] + p.curl[2] < 1.5) line(g, [[-22, -43, 0.5], [0, -37, 2.2], [20, -38, 0.5]], ink); }
    if (o.prop && !o.under && pin < 0.5) o.prop(g);
    const F = KNUCKLE.map((k, i) => {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72;
      const dx = Math.sin(a), dy = -Math.cos(a), l1 = BONE1[i] * long * Math.cos(t1), l2 = BONE2[i] * long * Math.cos(t2), w = THICK[i] * slim * (1 + 0.14 * u);
      const mx = k[0] + dx * l1, my = k[1] + dy * l1;
      return { u, w, a, mx, my, x: mx + dx * l2, y: my + dy * l2, bx: clamp(k[0] - dx * 9, w * 0.5 - 27, 27 - w * 0.5), by: k[1] - dy * 9, dx, dy };       // a thick finger also begins inside the outline of the palm
    });
    const tip = (f) => { if (!skin.nails || (o.away && f.u >= 0.5)) return;               // the nail shows on a back-of-hand, and again once a finger folds over
      const k = back ? 1 - smooth(0.4, 0.7, f.u) : smooth(0.46, 0.7, f.u); if (k < 0.3) return;
      const s = f.u > 0.5 ? -1 : 1;
      at(g, f.x + f.dx * s * f.w * 0.16, f.y + f.dy * s * f.w * 0.16, f.a + (s < 0 ? Math.PI : 0), k, () => {
        dot(g, 0, 0, f.w * 0.33, f.w * 0.5, ink); if (nail !== ink) dot(g, 0, 0.4, f.w * 0.33 - 1.8, f.w * 0.5 - 1.9, nail); else dot(g, -f.w * 0.1, -f.w * 0.1, 1.1, f.w * 0.2, skin.hi || skin.fill, 0.2);
      });
    };
    for (let i = 3; i >= 0; i--) {
      const f = F[i];
      if (!i && pin) { f.mx = lerp(f.mx, -31, pin); f.my = lerp(f.my, -90, pin); f.x = lerp(f.x, hand.TIP[0] + 1, pin); f.y = lerp(f.y, hand.TIP[1] - 3, pin); f.u = lerp(f.u, 0.4, pin); }
      if (f.u < 0.5) {
        tube(g, [[f.bx, f.by, f.w * 1.02], [f.mx, f.my, f.w * 0.98], [f.x, f.y, f.w * 0.78]], skin.fill, { ...c, blunt: 1.2, root: 18 });
        line(g, [[f.mx - f.w * 0.3, f.my + 1, 0.4], [f.mx, f.my + 2.6, 1.7], [f.mx + f.w * 0.3, f.my + 1, 0.4]], ink);
      } else if (o.away) tube(g, [[f.bx, f.by, f.w * 1.02], [f.mx, f.my, f.w * 1.06]], skin.fill, { ...c, round: 1, root: 14 });
      else {                                                   // folded: the near joint sits behind the far one
        tube(g, [[f.bx, f.by, f.w], [f.mx, f.my, f.w * 1.04]], skin.fill, { ...c, root: 14 });
        tube(g, [[f.mx, f.my, f.w * 1.06], [f.x, f.y, f.w * lerp(1.06, 0.9, clamp(Math.hypot(f.x - f.mx, f.y - f.my) / 14))]], skin.fill, { ...c, round: 1 });
      }
      tip(f);
    }
    if (o.prop && !o.under && pin >= 0.5) o.prop(g);
    if (!o.under) thumb();
    function thumb() {
      const b = p.tuck || 0, low = o.low || 0; let jx = -19 + Math.sin(a) * 27, jy = low - 17 - Math.cos(a) * 27, tx = jx + Math.sin(a + b) * 22 * long, ty = jy - Math.cos(a + b) * 22 * long, e = a + b;
      if (pin) { jx = lerp(jx, -41, pin); jy = lerp(jy, -38, pin); tx = lerp(tx, hand.TIP[0] + 2, pin); ty = lerp(ty, hand.TIP[1] + 5, pin); e = Math.atan2(tx - jx, jy - ty); }
      tube(g, [[-13, low - 8, 21 * slim], [jx, jy, 18.5 * slim], [tx, ty, 13.5 * slim]], skin.fill, { ...c, blunt: 1.25, root: 16 });
      line(g, [[jx - 5, jy + 1, 0.4], [jx, jy + 3, 1.6], [jx + 5, jy + 1.5, 0.4]], ink);
      if (skin.nails && !o.under && (back || a > -0.1)) at(g, tx + Math.sin(e) * 2, ty - Math.cos(e) * 2, e, 1, () => { dot(g, 0, 0, 4.6 * slim, 6.6 * slim, ink); if (nail !== ink) dot(g, 0, 0.3, 3, 5, nail); else dot(g, -1.4, -1.4, 0.9, 2.8, skin.hi || skin.fill, 0.2); });
    }
  }
  hand.TIP = [-46, -70];           // where a pinch meets
  /* ready-made hands to blend between with mix() */
  hand.open = { curl: [0, 0, 0.02, 0.05], spread: 1, thumb: -1.05, tuck: 0.1, lean: 0 };
  hand.fist = { curl: [0.96, 1, 1, 0.98], spread: 0, thumb: 0.95, tuck: 0.55, lean: 0 };
  hand.point = { curl: [0, 0.96, 1, 1], spread: 0, thumb: 0.75, tuck: 0.6, lean: 0 };
  hand.claw = { curl: [0.36, 0.3, 0.34, 0.42], spread: 0.95, thumb: -0.8, tuck: 0.75, lean: 0 };
  hand.limp = { curl: [0.2, 0.34, 0.42, 0.46], spread: 0.35, thumb: -0.45, tuck: 0.3, lean: 0 };

  /* how far to the right of its wrist such a hand reaches with its little finger when it is turned by rot and drawn s times as large: for within() */
  hand.out = (p, rot = 0, s = 1, long = 1) => { const u = clamp(p.curl[3]), a = (p.lean || 0) + (p.spread || 0) * 0.336, l = (BONE1[3] * Math.cos(u * 1.38) + Math.max(0, BONE2[3] * Math.cos(u * 3.1))) * long, x = KNUCKLE[3][0] + Math.sin(a) * l, y = KNUCKLE[3][1] - Math.cos(a) * l; return s * (x * Math.cos(rot) - y * Math.sin(rot) + THICK[3] * 0.5 + 4); };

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

  /* a hand that has hold of the page: the back of it on this side of the edge, four long fingers bent over it. x,y is on the page's edge.
     The thumb is behind the paper, and nobody sees anything of it: what looked out was a thin hook with a cut end, and the owner wants it tucked away. That goes for every hand on the page.
     o: s scale, slim 1 heavy .. .7 slender, drum(i) 0..1 raises finger i (0 is the little finger), lift 0..1 lets go and leaves,
        press 0..1 digs in, claws nail length, arm(g) draws the sleeve in hand units: it should come in from x < -140, over(g) what is on the back of the hand */
  const GF = [[-97, -20, -109, 12, -109, 42, -102, 61, 32], [-55, -33, -63, 8, -63, 50, -57, 76, 36], [-9, -36, -13, 7, -12, 54, -6, 84, 37], [35, -25, 39, 11, 39, 48, 33, 71, 35]], EDGE = 17;       // each finger: its knuckle, the joint on the edge, the last joint, the tip, how thick
  const BACK = sample(BT.Ink.pts('-168,-56 -132,-70 -92,-82 -48,-84 -4,-76 36,-58 62,-34 74,-6 68,16! 20,22 -40,24 -96,22 -134,22 -168,24'), true, 6), BACKN = normals(BACK, true);
  function grip(g, x, y, skin, o = {}) {
    const { fill, ink } = skin, nail = skin.nail || skin.hi, slim = o.slim || 1, lift = o.lift || 0, dr = o.drum || (() => 0), press = o.press || 0, claws = o.claws || 1, k = 0.5 + slim * 0.5, X = (v) => -36 + (v + 36) * k;
    if (lift > 0.985) return;
    const up = smooth(0, 1, lift), c = { w: [2.4, 7], shade: 0.8, ink, step: 8 };
    const V = BT.Stage.view, here = { x: x - up * (V.side ? Math.max(190, x - V.l + 110) : 190), y: y - up * 250 - Math.sin(up * Math.PI) * 26, rot: -0.5 * up, s: o.s || 1 }, night = V.side && nail === ink;      // across it leaves through the edge of the window, which is further away. Black nails on the dark panel: there the skin goes round them
    at(g, here.x, here.y, here.rot, here.s, () => {
      const F = GF.map((f, i) => {
        const d = Math.max(dr(i), clamp(lift * 2.4 - (3 - i) * 0.16)), b = Math.sin(clamp(d) * Math.PI / 2), z = (i - 1.5) * b, w = f[8] * slim;
        return { d, w, k: [X(f[0]), f[1]], b: [X(f[2]), f[3] - 8 * b], m: [X(f[4]) + z * 3, f[5] - 24 * b - press * 2], t: [X(f[6]) + z * 8, f[7] - 38 * b + press * 4] };
      });
      const finger = (f, col, q, dx = 0, dy = 0) => tube(g, [[f.k[0] + dx, f.k[1] + dy, f.w * 0.96], [f.b[0] + dx, f.b[1] + dy, f.w * 1.08], [f.m[0] + dx, f.m[1] + dy, f.w * 0.95], [f.t[0] + dx, f.t[1] + dy, f.w * 0.72]], col, q);
      if (lift < 0.3) { g.save(); g.beginPath(); g.rect(-300, EDGE, 600, 200); g.clip(); for (const f of F) finger(f, ink, { w: [0, 0], blunt: 1.2, step: 14 }, (12 + f.d * 12) * (1 - lift * 3), (3 + f.d * 9) * (1 - lift * 3)); g.restore(); }       // what a finger throws on the paper has the shape of the finger
      if (o.arm) sill(g, o.arm, here);
      const ring = (f) => { g.beginPath(); BACK.forEach((p, i) => { const n = BACKN[i], q = f(n); g.lineTo(X(p[0]) + n[0] * q, p[1] * (p[1] < 0 ? 0.4 + slim * 0.6 : 1) + n[1] * q); }); g.closePath(); };
      ring((n) => 2.2 + 4.6 * clamp(n[0] * 0.7 + n[1] * 0.7)); g.fillStyle = ink; g.fill(); ring(() => 0); g.fillStyle = fill; g.fill();
      g.fillStyle = ink; for (let i = 0; i < 3; i++) { const p = F[i], q = F[i + 1]; g.beginPath(); g.moveTo((p.k[0] + q.k[0]) / 2 - 3, (p.k[1] + q.k[1]) / 2 + 14); g.lineTo(q.b[0] - q.w * 0.3, EDGE + 3); g.lineTo(q.b[0] - q.w * 0.3, 30); g.lineTo(p.b[0] + p.w * 0.3, 30); g.lineTo(p.b[0] + p.w * 0.3, EDGE + 3); g.closePath(); g.fill(); }        // between two fingers it is dark
      for (const f of F) {
        const { w, b, m, t } = f; finger(f, fill, { ...c, blunt: 1.2, root: w * 1.5, inside: (q, s, N) => under(q, s, N, 0.2 + (1 - slim) * 0.3, ink) });
        if (skin.nails) line(g, [[b[0] - w * 0.36, b[1] + 3, 0.8], [b[0] - w * 0.02, b[1] - 3, 4], [b[0] + w * 0.32, b[1] + 1.5, 0.8]], ink); line(g, [[b[0] - w * 0.27, b[1] + 10, 0.5], [b[0], b[1] + 5.5, 2.4], [b[0] + w * 0.24, b[1] + 8.5, 0.5]], ink);
        if (skin.nails) at(g, t[0], t[1] + w * 0.02, Math.atan2(t[1] - m[1], t[0] - m[0]) - Math.PI / 2, w / 37, () => {
          const e = 8 * claws, q = () => { g.beginPath(); g.moveTo(-9, -7); g.quadraticCurveTo(0, -12, 9, -7); g.quadraticCurveTo(10, 4, 7, e); g.quadraticCurveTo(0, e * 1.7, -7, e); g.quadraticCurveTo(-10, 4, -9, -7); g.closePath(); };
          q(); if (night) { g.lineWidth = 6; g.strokeStyle = fill; g.stroke(); } g.fillStyle = nail; g.fill(); if (!night) { g.lineWidth = 2.6; g.strokeStyle = ink; g.stroke(); }
          if (nail === ink) dot(g, -3.4, 0, 1.4, 5, skin.hi || fill, 0.12);
        });
      }
      for (let i = 0; i < 3; i++) { const p = F[i], q = F[i + 1], m = (u, w) => [(lerp(p.k[0], p.b[0], u) + p.w * 0.5 + lerp(q.k[0], q.b[0], u) - q.w * 0.5) / 2 - 1, (lerp(p.k[1], p.b[1], u) + lerp(q.k[1], q.b[1], u)) / 2, w]; line(g, [m(0.12, 0.8), m(0.55, 7), m(0.8, 10), m(1.1, 9)], ink); }        // one clean cut between two fingers, and it begins as a point
      if (o.over) o.over(g);
    });
  }

  // ------------------------------------------------------------------ hands that hold something
  /* hand() above points up and folds its fingers down: it can wave, point and be a fist, but a pole that stands upright in it runs ALONG the fingers, and nobody holds a thing like that.
     Whoever holds something uses one of these. The rule for all of them: the fingers go ACROSS the thing, the thumb comes from the other side, and the thing is really in between (part of the hand is behind it, part in front).

       hold.shaft(g, skin, o, thing)   a fist round something upright at x 0 (pole, sign, brush, bottle, can, neck of a flask). The fingers come round the right side and point left
                                       o: r half its width, thumb 'up' along it (default: BEHIND the thing and behind the fingers, only its back and its tip look out; never in front of the fingers). An arm from the right shows the knuckles, one from the left (wrist x < 0) shows the palm
       hold.back                       the same, but we see the back of the hand, over the thing. The thumb is behind it, 'none' hides it
       hold.sheet                      paper the one who looks is reading: thumb on it, fingers behind. The paper's left edge is x 0, the paper lies on the right of it
       hold.show                       can, bottle, phone, turned towards us: thumb up along its left side, fingertips round the right one. r half its width
       hold.wrap                       paper, map, book that is shown to us: four fingers come round the edge x 0, the thumb is on the far side
       hold.pinch                      something thin between the tips of thumb and index finger at 0,0. o: curl 0..1 of the other three, under: the index finger is behind the wrist
       hold.write                      a pen ready to write: it goes through 0,0, point down on the left, its end up on the right (about 0.6 turned)
       hold.cup                        something round lying in the hand, 0,0 its middle, r its size: thumb in front, fingers behind
     What is behind the thing is not seen: no row of knuckles beside an edge, no spare finger. When in doubt look at a photograph of somebody holding one.
     thing(g) draws what is held, at the right moment and in the same space. Mirror with at(g, x, y, rot, -s, fn, s) for the other hand, turn it with rot.
     Two hands on one thing: o.part 'behind' draws only what is behind it, 'front' only what is in front.
     o.wrist [x, y] is where the hand ends and the sleeve begins (32 wide): the arm must come from there. o.slim .7 slender .. 1. About as large as hand() at the same scale. */
  const HW = [1.3, 4.2];
  /* one finger or thumb out of the hand it grows from. nail: where the nail is seen, as a turn from the direction of the tip */
  function digit(g, q, S, o = {}) {
    tube(g, q, S.fill, { w: o.w || HW, ink: S.ink, blunt: o.blunt || 1.15, root: o.root === undefined ? 12 : o.root, round: o.round });
    if (S.nails && !o.bare) { const n = q.length - 1, a = Math.atan2(q[n][1] - q[n - 1][1], q[n][0] - q[n - 1][0]) + Math.PI / 2, w = q[n][2]; at(g, q[n][0] + Math.sin(a) * w * 0.16, q[n][1] - Math.cos(a) * w * 0.16, a, w / 15, () => { dot(g, 0, 0, 5, 6.4, S.ink); if (S.nail !== S.ink) dot(g, 0, 0.3, 3.3, 4.7, S.nail); else dot(g, -1.5, -1.6, 0.9, 2.4, S.hi || S.fill, 0.2); }); }
  }
  const mass = (g, q, S, o) => tube(g, q, S.fill, Object.assign({ w: HW, ink: S.ink }, o));
  const hold = {
    shaft(g, S, o, thing) {
      const r = o.r || 6, k = o.slim || 1, sq = o.squeeze || 0, w = o.wrist || [r + 30, 66], near = w[0] < 0, x0 = near ? -r + 4 : r + 16, end = Math.max(-r - 4, r - 36);
      if (o.part !== 'front') {
        mass(g, [[w[0], w[1], 33 * k], [lerp(w[0], x0, 0.55), lerp(w[1], 8, 0.6), 38 * k], [x0, 1, 58]], S, { inside: (g, s, N) => combed(g, s, N, near ? 0.36 : 0.18, S.ink, 5) });
        if (o.thumb === 'up') digit(g, [[r + 14, -14, 20 * k], [r + 6, -34, 19 * k], [r * 0.3, -56, 14 * k]], S, { bare: 1 });
        else if (near && o.thumb !== 'none') digit(g, [[-r - 8, 4, 22 * k], [-r - 9, -18, 20 * k], [-r + 3, -33, 17.4 * k], [r * 0.5, -36, 13.4 * k]], S, { bare: 1, root: 9 });
        else if (o.thumb !== 'none') digit(g, [[r + 18, -8, 21 * k], [r + 9, -27, 19.6 * k], [-r * 0.2, -34, 17.4 * k], [-r - 8, -29, 13.4 * k]], S, { bare: 1, root: o.knob || 0, round: 1 });       // behind the thing and behind the fingers: only its back and its tip look out above them. knob: on a very big fist one sees where it begins, and no line belongs there
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      const Y = [-22, -6, 9.6, 23.8], T = [16.6, 17, 16, 13.6], E = [0, -3, -2, 3];
      for (let i = 3; i >= 0; i--) digit(g, [[r + (near ? 16 : 23) - (i === 3 ? 3 : 0), Y[i] + (near ? 1 : i ? 1.6 : 3.4), T[i] * k * (near ? 1 : 0.92)], [r + (near ? 6 : 11), Y[i] - 0.4, T[i] * k * 1.06], [end + E[i] + sq, Y[i] + 0.8, T[i] * k * 0.94]], S, { root: near ? 0 : i ? 12 : 5, round: near, bare: near ? i < 3 : r < 13 });
      if (o.thumb === 'up') digit(g, [[r + 14, -20, 19 * k], [r + 5, -38, 18 * k], [r * 0.2, -56, 13.6 * k]], S, {});
    },
    /* the back of the hand, over what it holds */
    back(g, S, o, thing) {
      const r = o.r || 6, k = o.slim || 1, w = o.wrist || [r + 44, 44];
      if (o.part !== 'front') {
        if (o.thumb !== 'none') digit(g, [[r + 18, -6, 21 * k], [r + 9, -25, 19.6 * k], [-r * 0.2, -32, 17.4 * k], [-r - 8, -27, 13.4 * k]], S, { bare: 1, root: 0, round: 1 });
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      const Y = [-20, -5, 10, 23.4], T = [16.6, 17, 16, 13.6], E = [2, 0, 1, 4];
      for (let i = 3; i >= 0; i--) digit(g, [[r + 14, Y[i], T[i] * k], [r - 2, Y[i] - 1, T[i] * k * 1.08], [-r - 7 + E[i], Y[i] + 0.4, T[i] * k * 0.9]], S, { bare: 1, root: 0 });
      mass(g, [[w[0], w[1], 33 * k], [lerp(w[0], r + 18, 0.5), lerp(w[1], 4, 0.6), 40 * k], [r + 17, 2, 57]], S, { inside: (g, s, N) => combed(g, s, N, 0.3, S.ink, 5) });
      for (let i = 0; i < 3; i++) line(g, [[r + 1, (Y[i] + Y[i + 1]) / 2, 3], [r + 12, (Y[i] + Y[i + 1]) / 2 + 0.6, 0.8]], S.ink);
    },
    /* the edge of a sheet that belongs to the one who looks: thumb on it, fingers behind it. Edge: x 0, the sheet lies on the right of it */
    sheet(g, S, o, thing) {
      const k = o.slim || 1, w = o.wrist || [-34, 74];
      if (o.part !== 'front') {
        mass(g, [[w[0], w[1], 34 * k], [lerp(w[0], -10, 0.5), lerp(w[1], 14, 0.55), 40 * k], [-8, 8, 40 * k], [16, -18, 34 * k]], S, { inside: (g, s, N) => combed(g, s, N, 0.34, S.ink, 5) });        // no finger is seen from here: the edge of the hand goes behind the sheet, and that is all
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      digit(g, [[lerp(w[0], -8, 0.5), lerp(w[1], 12, 0.55), 30 * k], [-10, 14, 26 * k], [13, -8, 20 * k], [34, -20, 15 * k]], S, { root: 34 });
      line(g, [[9, -10, 0.6], [13, -6, 2.8], [18, -4, 0.6]], S.ink, 2.6);
    },
    /* a can, a bottle, a phone, held so that we can read it: the hand is behind it, the thumb lies up along the left side, the fingertips look round the right one */
    show(g, S, o, thing) {
      const r = o.r || 20, k = o.slim || 1, w = o.wrist || [-r - 22, 72], Y = [-17, -2, 13, 26.6], T = [15.6, 16, 15, 13];
      if (o.part !== 'front') {
        for (let i = 3; i >= 0; i--) digit(g, [[r - 8, Y[i] + 2, T[i] * k], [r + 6, Y[i], T[i] * k]], S, { bare: 1, root: 0 });
        mass(g, [[w[0], w[1], 34 * k], [lerp(w[0], -r + 2, 0.55), lerp(w[1], 18, 0.6), 40 * k], [-r + 5, 10, 46 * k]], S, { inside: (g, s, N) => combed(g, s, N, 0.34, S.ink, 5) });
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      for (let i = 3; i >= 0; i--) digit(g, [[r + 6, Y[i], T[i] * k], [r + 3, Y[i] - 0.6, T[i] * k], [r - 5 - (i === 1 ? 3 : 0), Y[i], T[i] * k * 0.9]], S, { root: 0, round: 1 });
      digit(g, [[lerp(w[0], -r - 10, 0.6), lerp(w[1], 20, 0.6), 24 * k], [-r - 10, 12, 22 * k], [-r - 5, -13, 18 * k], [-r + 4, -37, 14 * k]], S, { root: 30 });
    },
    /* the edge of a sheet that is shown to us: four fingers come round it, the thumb is on the other side */
    wrap(g, S, o, thing) {
      const k = o.slim || 1, w = o.wrist || [-30, 70], Y = [-23, -7, 9, 23.6].map((y) => y * (0.4 + 0.6 * k)), T = [16.6, 17, 16, 13.6], E = [30, 34, 32, 25];
      if (o.part !== 'front') {
        /* the back of the hand and the row of knuckles, one shape whatever side the arm comes from: both in ink first, then both in their colour */
        const arm = [[w[0], w[1], 33 * k], [lerp(w[0], -14, 0.5), lerp(w[1], 5, 0.55), 40 * k], [-14, 0, 52 * k]], row = [[-7, Y[0] + 0.2, 16.4 * k], [-13, -10 * k, 27 * k], [-14, 6 * k, 30 * k], [-8, Y[3] - 0.2, 13.6 * k]];
        for (const w2 of [HW, [1, 1]]) { tube(g, arm, S.fill, { w: w2, ink: S.ink, inside: w2 === HW ? undefined : (g, s, N) => combed(g, s, N, 0.3, S.ink, 5) }); tube(g, row, S.fill, { w: w2 === HW ? HW : [0, 0], ink: S.ink, round: 1 }); }
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      for (let i = 3; i >= 0; i--) digit(g, [[-8, Y[i] + 0.3, T[i] * k * 1.02], [3, Y[i], T[i] * k * 1.08], [E[i] * (o.long || 1), Y[i] + 1, T[i] * k * 0.92]], S, { root: 7 });
      tube(g, [[-10, Y[0] + 1, 12 * k], [-13, 1, 14 * k], [-10, Y[3] - 1.4, 9 * k]], S.fill, { w: [0, 0], round: 1 });      // where they grow out of it nothing is left but three short folds
      for (let i = 0; i < 3; i++) { const y = (Y[i] + T[i] * k * 0.54 + Y[i + 1] - T[i + 1] * k * 0.54) / 2 + 2.1; line(g, [[7, y + 0.2, 3.4], [-1, y, 3.4], [-11 + (i === 1 ? -2 : 0), y - 1.4, 0.6]], S.ink); }
    },
    /* something thin between the tips of thumb and index finger, at 0,0 */
    pinch(g, S, o, thing) {
      const k = o.slim || 1, w = o.wrist || [48, 82], c = o.curl === undefined ? 0.35 : o.curl;
      const index = () => digit(g, [[40, 16, 19 * k], [29, -17, 18 * k], [18, -20, 16.6 * k], [5, -6, 13 * k]], S, { root: 14 });
      if (o.part !== 'front') {
        for (let i = 2; i >= 0; i--) { const a = 0.25 + i * 0.32 - c * 0.5, l = [54, 52, 42][i] * (1 - c * 0.25), x = 36 + i * 9, y = 14 + i * 5; digit(g, [[x, y, 18 * k], [x + Math.sin(a) * l * 0.55, y - Math.cos(a) * l * 0.55, (17 - i) * k], [x + Math.sin(a - c * 1.7) * l * 0.42 + Math.sin(a) * l * 0.55, y - Math.cos(a - c * 1.7) * l * 0.42 - Math.cos(a) * l * 0.55, (13.4 - i) * k]], S, { bare: 1, root: 0 }); }        // the thumb is in front, so this is the palm side: no nails on fingers that stand up
        if (o.under) index();
        mass(g, [[w[0], w[1], 33 * k], [44, 52, 40 * k], [40, 28, 48 * k]], S, { inside: (g, s, N) => combed(g, s, N, 0.3, S.ink, 5) });
        if (!o.under) index();
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      digit(g, [[36, 46, 24 * k], [17, 32, 20 * k], [4, 20, 17 * k], [-1, 6, 13 * k]], S, { root: 18 });
    },
    /* a pen, ready to write. It goes through 0,0, its point is down on the left */
    write(g, S, o, thing) {
      const k = o.slim || 1, w = o.wrist || [86, 62];
      if (o.part !== 'front') {
        digit(g, [[48, 34, 18 * k], [22, 40, 16 * k], [6, 38, 13 * k]], S, { bare: 1, root: 0 });
        digit(g, [[48, 22, 18 * k], [18, 27, 17 * k], [-2, 20, 14 * k]], S, { bare: 1, root: 0 });
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      mass(g, [[w[0], w[1], 33 * k], [66, 40, 40 * k], [46, 18, 46 * k]], S, { inside: (g, s, N) => combed(g, s, N, 0.3, S.ink, 5) });
      digit(g, [[48, 2, 20 * k], [30, -19, 18 * k], [18, -16, 17 * k], [2, 2, 13 * k]], S, { root: 16 });
      digit(g, [[50, 30, 24 * k], [30, 22, 20 * k], [18, 14, 18 * k], [6, 12, 14 * k]], S, { root: 20 });
    },
    /* something round that lies in the hand. 0,0 is its middle, r its size */
    cup(g, S, o, thing) {
      const r = o.r || 26, k = o.slim || 1, w = o.wrist || [12, r + 66];
      if (o.part !== 'front') {
        for (let i = 2; i >= 0; i--) { const a = 1.9 - i * 0.42; digit(g, [[14, r + 10, 18 * k], [Math.sin(a) * (r + 9), -Math.cos(a) * (r + 9), 17 * k], [Math.sin(a - 0.5) * (r + 6), -Math.cos(a - 0.5) * (r + 6), 13.6 * k]], S, { bare: 1, root: 0 }); }
        mass(g, [[w[0], w[1], 33 * k], [7, r + 32, 40 * k], [2, r + 10, 48 * k]], S, { inside: (g, s, N) => combed(g, s, N, 0.3, S.ink, 5) });
      }
      if (thing) thing(g); if (o.part === 'behind') return;
      digit(g, [[6, r + 22, 27 * k], [-r * 0.5, r * 0.86, 21 * k], [-r * 0.86, r * 0.34, 18 * k], [-r * 0.8, -r * 0.16, 13.6 * k]], S, { root: 24 });
    },
  };
  hold.digit = digit;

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
    if (e.bag) line(g, [[-W * 0.55, bot + 9, 0.4], [0, bot + 13, 1.8], [W * 0.5, bot + 9, 0.4]], ink, 1);
    g.restore();
  }
  /* brush eyebrow over an eye at x, y. b: up lift, ang + is angry, arch, w thickness, s, flip, slit (a shaved gap) */
  function brow(g, x, y, b, color = INK, cut) {
    const f = b.flip || 1, s = b.s || 1, w = b.w || 1, q = (px, py, wd) => { const k = (px + 4) / 30; return [x + px * s * f, y + (py + k * (b.ang || 0) * 15 - (b.up || 0) - (b.arch || 0) * 9 * (1 - k * k)) * s, wd * w * s]; };
    line(g, [q(-36, -19, 1), q(-25, -27, 7.5), q(-6, -31, 11), q(12, -28, 10.5), q(27, -23, 4)], color);
    if (cut) line(g, [q(-20, -40, 0.6), q(-17, -29, 2.8), q(-15, -19, 0.6)], cut, 1);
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
    const at1 = (k, up) => (up ? T(k) : [-W + 2 * W * k, lerp(m.l * (1 - k) + m.r * k, top + open, Math.pow(4 * k * (1 - k), 0.55)) + 3]);
    const bar = (h, up) => { g.fillStyle = c.teeth || PAPER; g.beginPath(); for (let i = 0; i <= 12; i++) { const p = at1(i / 12, up); g.lineTo(p[0], p[1] - (up ? 3 : 0)); } for (let i = 12; i >= 0; i--) { const p = at1(i / 12, up); g.lineTo(p[0], p[1] + (up ? h : -h)); } g.closePath(); g.fill(); };
    if (hL > 0.5) bar(hL * 0.85, false);
    if (hU > 0.5) {
      bar(hU * 0.95, true); const part = (i, f) => { const p = T((i + 0.5) / n); f(p[0], p[1]); };
      if (o.gapAt !== undefined) part(o.gapAt, (x, y) => { g.fillStyle = c.throat || ink; g.fillRect(x - bw * 0.46, y - 4, bw * 0.92, hU + 8); }); if (o.gold !== undefined) part(o.gold, (x, y) => { g.fillStyle = o.goldColor || c.teeth; g.fillRect(x - bw * 0.5, y - 4, bw, hU + 3); });
      if (o.fang) part(o.fang, (x, y) => { g.fillStyle = c.teeth || PAPER; g.beginPath(); g.moveTo(x - bw * 0.55, y); g.lineTo(x + bw * 0.55, y); g.lineTo(x, y + hU * 1.7 + 4); g.closePath(); g.fill(); });
    }
    g.restore();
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
     the new one is ready. Empty margins are cut off (tight: there are none, do not look). free() it with the scene.
     Most of what the knife cuts does not boil: when nothing asked for the inking while the first picture was painted, that one is all there is. */
  function sprite(draw, box, o = {}) {
    const [l, t, r, b] = box, n = o.still ? 1 : 3, Ink = BT.Ink, want = () => { const v = BT.Stage.view; return v.s * v.dpr * (o.zoom || 1); }, old = () => res !== want() || era !== BT.Stage.epoch;
    let set = null, res = 0, era = 0, asked = false, life = 0, big = null;         // life: what was started before a free() is not wanted after it
    const one = (i, k) => { const keep = Ink.boil, c = canvas((r - l) * k, (b - t) * k), q = c.getContext('2d'), was = Ink.stirs; let calm; Ink.boil = i; q.scale(k, k); q.translate(-l, -t); try { draw(q); calm = Ink.stirs === was; } finally { Ink.boil = keep; } return Object.assign(o.tight ? { cv: c, x: 0, y: 0 } : Ink.crop(c), { calm }); }, calm = (list) => !!(list[0] && list[0].calm);      // calm: it looks the same in every inking
    const hang = (list, k) => { const was = set; set = list; res = k; era = BT.Stage.epoch; asked = false; if (was) was.forEach((e) => { if (e) Ink.drop(e.cv); }); };
    const now = () => { const k = want(), list = []; for (let i = 0; i < n && !calm(list); i++) list.push(one(i, k)); hang(list, k); };
    const jobs = () => {
      const k = want(), list = [], J = [], me = life, mine = BT.Stage.epoch, good = () => me === life && mine === BT.Stage.epoch; if (!asked || (set && !old())) { asked = false; return null; }
      for (let i = 0; i < n; i++) J.push(() => { if (good() && !calm(list)) list.push(one(i, k)); }); J.push(() => { if (good()) return hang(list, k); list.forEach((e) => Ink.drop(e.cv)); if (me === life) asked = false; }); return J;      // (every picture was lost while it was being painted: then it is asked for again)
    };
    /* The KO goes so close that a picture made for the fight would be stretched to twice its size and more, and go soft (Rhodes' compass, a magnifying glass). While Ink.close is on, such a picture is painted once more, as large as it is seen, in one inking. Not beyond 4 Mpx */
    const part = () => { if (big) Ink.drop(big.cv); big = null; }, larger = (g) => {
      const m = g.getTransform(), z = Math.min(Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)), Math.sqrt(4e6 / ((r - l) * (b - t)))); if (!(z > res * 1.3)) return false; if (big && (big.era !== BT.Stage.epoch || z > big.k * 1.2)) part(); if (!big) big = Object.assign({ k: z * 1.05, era: BT.Stage.epoch }, one(0, z * 1.05));
      g.drawImage(big.cv, l + big.x / big.k, t + big.y / big.k, big.cv.width / big.k, big.cv.height / big.k); return true;
    };
    const s = { seen: 0,
      get painted() { return !!set; },
      bake() { if (set && !old()) return; if (!Ink.queue) return now(); if (!asked) { asked = true; Ink.queue.push(jobs); } },
      draw(g) {
        if (Ink.dry) return; s.seen = BT.Stage.now; if (set && era !== BT.Stage.epoch) s.free();      // an old picture will do until the new one is there, an empty one will not
        if (!set) { if (n > 1 && Ink.haste) { const k = want(), i = Ink.boil % n, me = life; const e = one(i, k); set = []; set[e.calm ? 0 : i] = e; res = k; era = BT.Stage.epoch; asked = false; for (let j = 0; j < n && !e.calm; j++) if (j !== i) Ink.haste.push(() => { if (me === life && set && !set[j] && res === k) set[j] = one(j, k); }); } else now(); } else if (old()) s.bake();
        if (Ink.close && larger(g)) return;
        const e = n > 1 && !calm(set) ? set[Ink.boil % n] || set.find((q) => q) : set[0];  // the other two inkings may still be on their way: then the line holds still for a moment
        g.drawImage(e.cv, l + e.x / res, t + e.y / res, e.cv.width / res, e.cv.height / res);
      },
      free() { life++; asked = false; part(); if (set) set.forEach((e) => { if (e) Ink.drop(e.cv); }); set = null; },
    };
    if (Ink.queue && Ink.queue.born) Ink.queue.born.push(s); return s;
  }

  /* Whatever is held up is meant to be seen, whatever shape the glass has: how far something that sticks up `up` above y has to come down to stay under the bar at the top, and how far to the left if it sticks out `out` to the right of x. 0 when there is room */
  const below = (y, up) => Math.max(0, BT.Stage.view.t + 5 + up - y);
  const within = (x, out) => { const v = BT.Stage.view; return Math.max(0, x + out + 2 - (v.side ? (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) : v.r)); };          // across it is the page that ends the window, or half a notch
  /* the same for a hand of a pose, and its elbow comes along */
  const shown = (p, hand, elbow, out) => { const k = p[hand][0] > 120 ? within(p[hand][0], out) : 0, q = (a) => [a[0] - k, ...a.slice(1)]; return k ? { ...p, [hand]: q(p[hand]), [elbow]: q(p[elbow]) } : p; };

  /* upright, what they do is written on a line right below their name (src/ui/hud.js), and it would lie over a hat. So whoever has one stands a little further back there. The edge of the desk is where it was, and the hands stay on it */
  const back = (draw, k = 0.93) => (g, t, s) => { if (BT.Stage.view.side) return draw(g, t, s); g.save(); g.scale(k, k); const r = draw(g, t, s); g.restore(); return r; };

  BT.Figure = { KEEP: 1, hash, dot, at, below, within, shown, back, lay, corner, sill, mix, poser, track, gaze, blink, beat, line, lines, tube, ruler, combed, stripes, hand, hold, fist, grip, ball, eye, brow, mouth, arc, bolt, star, drop, sprite };
})(window.BT = window.BT || {});

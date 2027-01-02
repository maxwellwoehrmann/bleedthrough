/* TIC TAC GO: how things end.

     await Cine.bossDown(scene, o)   the boss goes back to being ink, his whole world is pulled into the page after him, and the kid is sitting
                                     there in color, wearing your doodles. Then the page spits out the one thing it could not digest.
                                     The principal does not melt. Your last stroke has cut the picture in two, and it takes a moment to notice
         o: subject, trinket (id, default the subject's signature), page(g, t, dt) (default the board),
            s (extra scene state. s.moodT: how long they have been dying already, it is not started again),
            onRoom() called when the classroom is back: change the music here
     await Cine.expelled(run)        out of the front door, face first. The last word is UI.deathLine(run)
     await Cine.victory(run)         last bell, front doors, late sun, everybody from run.beaten the way you left them, and you, grinning into the glass.
                                     And then what lives under the school comes up in front of it, black, and opens its eyes. Whoever has beaten it down there (run.cleaned) gets a bright day instead, and nobody is afraid of anything.
                                     The finished picture stands until somebody taps (Cine.active.still)
         run.wore                    {subject: the doodles on them}, noted by bossDown. Made up for days that began before there were any
   A tap hurries any of them. A second one skips; victory jumps to the finished picture first. */
(function (BT) {
  'use strict';
  const I = BT.Ink, Stage = BT.Stage, Cine = BT.Cine, K = Cine.kit, Art = {};
  const { TAU, clamp, lerp, smooth, outBack, outCubic, rnd, noise1, canvas } = I, { form, blot, brush, merge, feather, hatch } = I.knife;      // I itself is the real one: whoever paints ahead looks for his list there
  const { NIGHT, TEAL, HOT, SUN, BONE, BLUE, BLUED, RED, dline, tube, quad, oval, sfx, shade } = K, comb = K.dark, Hero = BT.Hero, DAY = '#27b0a6';
  const cue = () => { let hit = {}; return (k, u, at, fn) => { if (u > at && !hit[k]) { hit[k] = 1; fn(); } }; };
  const rays = (g, x, y, r0, r1, n, w, rot, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1); g.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1); g.closePath(); } g.fill(); };
  /* the far side of that sun: two crescents, and their inner edge has teeth. Its radius is 154 */
  const DARKER = [[142, '#dca40d'], [171, '#bd8b0c']].map(([r, col], n) => { const R = rnd(41 + n), d = n ? 62 : 35.4, mid = 0.745, P = new Path2D(), o = Math.acos((154 * 154 + d * d - r * r) / (2 * 154 * d)), e = Math.acos((154 * 154 - d * d - r * r) / (2 * d * r)), A = Math.PI - o, E = Math.PI - e, cx = -Math.cos(mid) * d, cy = -Math.sin(mid) * d, N = 64;
    P.arc(0, 0, 154, mid - A, mid + A); for (let i = 1; i < N; i++) { const b = mid + E - 2 * E * i / N, q = r - (i % 2 ? 0 : 3 + 15 * R() * R()) * Math.sin(i / N * Math.PI); P.lineTo(cx + Math.cos(b) * q, cy + Math.sin(b) * q); } P.closePath(); return [P, col]; });
  /* What has one color and lies side by side is one shape: a phone takes nearly as long for a fill of four points as for one of four hundred */
  /* the sun of these films: points, a long one and a short one, and wide where they stand on it */
  const spikes = (g, x, y, r0, r1, n, w, rot, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU, r = i % 2 ? r0 + (r1 - r0) * 0.56 : r1, q = i % 2 ? w * 0.7 : w; g.moveTo(x + Math.cos(a - q) * r0, y + Math.sin(a - q) * r0); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a + q) * r0, y + Math.sin(a + q) * r0); g.closePath(); } g.fill(); };
  const quads = (g, list, col) => { g.fillStyle = col; g.beginPath(); for (const a of list) { for (let i = 0; i < a.length; i += 2) i ? g.lineTo(a[i], a[i + 1]) : g.moveTo(a[i], a[i + 1]); g.closePath(); } g.fill(); };
  /* brush lines the way K.dline draws one. p: a path, or the glass itself after beginPath */
  const lay = (p, list, step = 3) => { for (const q of list) { const s = I.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, step), N = I.normals(s, false), n = s.length; for (let i = 0; i < n; i++) { const w = s[i][2] * 0.5, x = s[i][0] + N[i][0] * w, y = s[i][1] + N[i][1] * w; i ? p.lineTo(x, y) : p.moveTo(x, y); } for (let i = n - 1; i >= 0; i--) p.lineTo(s[i][0] - N[i][0] * s[i][2] * 0.5, s[i][1] - N[i][1] * s[i][2] * 0.5); p.closePath(); } return p; }, lines = (g, list, col, step) => { g.beginPath(); lay(g, list, step); g.fillStyle = col; g.fill(); };
  /* letters, cut and not brushed. x, y is their middle, in the same place as BT.Type puts it */
  const word = (g, str, x, y, size, col) => { g.fillStyle = col; g.font = `${size}px Thick`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(str, x, y + size * 0.36); };
  const cut = (g, f, fill, inside, ink = NIGHT) => { f.draw(g, fill, ink); f.within(g, inside); if (!f.rim) { f.rim = new Path2D(); f.rim.addPath(f.out.p[0]); f.rim.addPath(f.inn.p[0]); } g.fillStyle = ink; g.fill(f.rim, 'evenodd'); };      // the contour goes on once more, or what is clipped leaves a breath of its color in it
  /* the same, and black all the way round: for what has to be read in front of a sun */
  const say = (g, str, z) => { g.save(); g.font = `${z}px Thick`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = z * 0.26; g.strokeStyle = NIGHT; g.strokeText(str, 2, z * 0.36 + 3); g.restore(); word(g, str, 0, 0, z, BONE); };
  /* the dark side of a limb: one clean edge down the middle of it, for tube's `inside` */
  const dark = (off) => (g, s, N) => { const n = s.length, S = (i) => (N[i][0] + N[i][1] > 0 ? 1 : -1), P = (i, k) => g.lineTo(s[i][0] + N[i][0] * k * s[i][2] * S(i), s[i][1] + N[i][1] * k * s[i][2] * S(i)); g.fillStyle = NIGHT; g.beginPath(); for (let i = 0; i < n; i++) P(i, off); for (let i = n - 1; i >= 0; i--) P(i, 0.75); g.closePath(); g.fill(); };
  /* pixels to a unit. Upright a glass is 390 units wide, and as high as it is. Across it is 500 high (a phone 395, everything on it is that much larger), and as wide as it is: these films are composed anew for that, not cut out of the tall ones */
  const unit = () => { const v = Stage.view; return v.side ? v.H / (v.short ? 395 : 500) : v.W / 390; }, units = (g) => { Stage.screen(g); const U = unit(); g.translate(Stage.view.W / 2, 0); g.scale(U, U); return Stage.view.H / U; };
  /* across: half the glass (X), and how far to the left and to the right something may stand that must not lie under the notch. 0 is the middle */
  const span = () => { const v = Stage.view, U = unit(), X = v.W / 2 / U; return { X, l: -X + (v.safe.left || 0) / U, r: X - (v.safe.right || 0) / U }; };
  /* Sheets of homework in the air. Both sides of every sheet are painted before it flies (print), side by side on one canvas: up there it is a stamp, and whoever has left the glass costs nothing */
  const leaf = (g, q, front) => { const s = q.s; quad(g, [-s - 2, -s * 1.3 - 2, s + 3, -s * 1.3 - 1, s + 3, s * 1.3 + 4, -s - 1, s * 1.3 + 3], NIGHT); quad(g, [-s, -s * 1.3, s, -s * 1.3, s, s * 1.3, -s, s * 1.3], front ? BONE : '#e2d3b4'); if (q.m === 0) { dline(g, [[-s * 0.5, -s * 0.5, s * 0.22], [s * 0.5, s * 0.6, s * 0.26]], BLUE); dline(g, [[s * 0.5, -s * 0.5, s * 0.22], [-s * 0.5, s * 0.6, s * 0.26]], BLUE); } else for (let i = 0; i < 3; i++) { const y = s * (0.62 * i - 0.8), z = Math.max(1.1, s * 0.09); quad(g, [-s * 0.66, y - z, s * (i === 2 ? 0.1 : 0.66), y - z, s * (i === 2 ? 0.1 : 0.66), y + z, -s * 0.66, y + z], q.m === 1 ? NIGHT : TEAL); } };
  /* k: pixels to a unit. src: the list that owns the canvas. When the glass has lost its pictures, litter prints it once more */
  function print(list, k) {
    let x = 0, y = 0, tall = 0, wide = 0; for (const q of list) q.at = [1, 0].map((front) => { const w = Math.ceil((q.s + 4) * 2 * k), h = Math.ceil((q.s * 1.3 + 5) * 2 * k); if (x + w > 1000) { x = 0; y += tall + 1; tall = 0; } const c = [x, y, w, h, front]; x += w + 1; wide = Math.max(wide, x); tall = Math.max(tall, h); return c; });
    const cv = canvas(wide, y + tall), g = cv.getContext('2d'); for (const q of list) for (const [x, y, w, h, front] of q.at) { g.setTransform(k, 0, 0, k, x + w / 2, y + h / 2); leaf(g, q, front); } return Object.assign(list, { pic: cv, k, era: Stage.epoch, src: list });
  }
  function litter(g, list, u, grav = 420) {
    const all = list.src, m = g.getTransform(), W = g.canvas.width, H = g.canvas.height, far = Math.hypot(m.a, m.b), k1 = all.k; if (all.era !== Stage.epoch) { I.drop(all.pic); print(all, k1); }
    for (const q of list) {
      const k = u - q.t; if (k < 0) continue; const x = q.x + q.vx * k / (1 + k * 0.9) + Math.sin(k * 3 + q.a) * 14, y = q.y + q.vy * k / (1 + k * 0.7) + grav * k * k * 0.16, X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, r = (q.s * 1.7 + 8) * far; if (X < -r || Y < -r || X > W + r || Y > H + r) continue;
      const f = Math.cos(k * q.w + q.a), z = Math.abs(f) < 0.12 ? 0.12 : f, a = q.a + k * q.w * 0.4, c = Math.cos(a), s = Math.sin(a), p = q.at[f > 0 ? 0 : 1]; g.setTransform(m.a * c + m.c * s, m.b * c + m.d * s, (m.c * c - m.a * s) * z, (m.d * c - m.b * s) * z, X, Y); g.drawImage(all.pic, p[0], p[1], p[2], p[3], -p[2] / k1 / 2, -p[3] / k1 / 2, p[2] / k1, p[3] / k1);
    } g.setTransform(m);
  }
  const sheets = (n, seed, x, y, pow, t0 = 0) => { const R = rnd(seed); return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + R.range(-1.25, 1.25), v = R.range(0.5, 1.2) * pow; return { t: t0 + R() * 0.12, x: x + R.range(-20, 20), y: y + R.range(-20, 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: R() * TAU, w: R.range(-7, 7), s: R.range(8, 19), m: i % 3 }; }); };

  /* a picture as large as the glass that is good for one film. Nobody looks for its margins: that would mean reading it back, and it has none */
  function plate(paint) {
    let cv = null, key = ''; const now = () => [Stage.canvas.width, Stage.canvas.height, Stage.epoch].join(), make = () => { I.drop(cv); key = now(); cv = canvas(Stage.canvas.width, Stage.canvas.height); paint(cv.getContext('2d')); };
    make(); return { draw(g) { if (key !== now()) make(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0); Stage.screen(g); }, free() { I.drop(cv); cv = null; } };
  }

  // ============================================================ what they are played in front of
  /* What is at the bottom of the school (src/subjects/corruption.js), from far away and with the sun behind it: nothing but a shape and two eyes. 0,0 is the ground it comes out of, and it stands as high as that sun.
     [x, y, how much it sways, corner]: a back with a hump, a head that hangs forward. Its arms are limbs: [x, y, how fat], the shoulder first */
  const LUMP = [[-196, 70, 0], [-162, 10], [-132, -36], [-112, -84], [-98, -124], [-86, -164, 1.3], [-62, -198, 1.3], [-30, -206], [-4, -219, 1.3], [34, -214], [66, -194, 1.3], [88, -152], [102, -112, 1.3], [124, -62], [158, 0], [196, 70, 0]];
  const ARMS = [[[-84, -76, 60], [-124, -134, 46], [-150, -148, 37], [-168, -118, 30], [-166, -88, 35]], [[88, -70, 60], [130, -138, 47], [158, -168, 37], [176, -142, 30], [174, -110, 35]]];
  /* strings of it that hang down from the arms: where along the arm, how long, how fat */
  const STRINGS = [[[1, -14, 46, 9], [1, 8, 26, 7]], [[1, -4, 54, 10], [2, -16, 24, 7]]];
  const CLAW = [[-15, -2, 40, -0.34], [-5, 3, 58, -0.1], [6, 3, 62, 0.08], [16, -2, 44, 0.3]];
  const GAZE = [[-37, -136, 33, ['#ff8420', '#ff3d86', '#6b3df0'], 0.34], [37, -146, 26, ['#16c3b0', '#a4e01f', '#2a53e6'], -0.3]];

  // ============================================================ the evening both of them end in
  /* A low sun and a night that comes down on it from all sides, or, day, a bright morning. All of it is painted once. sun [x, y, how large]; l, t, r, b: how much sky there is */
  function sky(c, sun, l, t, r, b, day) { const [x, y, R] = sun; c.fillStyle = day ? DAY : HOT; c.fillRect(l, t, r - l, b - t); K.fall(c, x, y, R * 1.24, R * 1.2, [[1, 0.16], [1.42, 0.26], [1.95, 0.34], [2.6, 0.44], [3.5, 0.5]].map(([k, a]) => [k, day ? a * 0.4 : a]), [l, t, r, b]); }
  /* a cloud: torn and long, and the sun is under it */
  function cloud(c, x, y, w, h, seed, day) {
    for (const [d, col] of day ? [[3.4, '#86cfc4'], [0, BONE]] : [[3.4, '#ff8a1e'], [0, NIGHT]]) { const R = rnd(seed), up = [], low = [], n = Math.round(w / 9); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, f = Math.pow(1 - u * u, 0.62) * h * (0.62 + 0.38 * Math.sin(i * 0.7 + seed)), q = R(); up.push([x + u * w / 2, y - f * (0.55 + q * 0.3)]); low.push([x + u * w / 2 + R.range(-3, 3), y + f * (i % 2 ? 0.16 : 0.34 + q * 0.34)]); } c.fillStyle = col; c.beginPath(); up.concat(low.reverse()).forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b + d)); c.closePath(); c.fill(); }
  }
  /* the roofs behind everything, with a light on here and there. y: where they stand. keep [from, to]: nothing stands there, the sun does */
  function town(c, l, r, y, z, seed, keep, day) {
    const R = rnd(seed), FAR = day ? '#0f7f80' : '#4b1a12', on = []; c.fillStyle = FAR; c.beginPath(); const P = (...q) => { for (let i = 0; i < q.length; i += 2) c[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); c.closePath(); };
    for (let x = l, i = 0; x < r; i++) { const w = R.range(24, 44) * z, h = R.range(26, 58) * z, k = R(); if (!keep || x + w < keep[0] || x > keep[1]) { P(x, y, x, y - h, x + w / 2, y - h - (k > 0.35 ? w * 0.42 : 0), x + w, y - h, x + w, y); if (k > 0.5) P(x + w * 0.7, y - h + 2, x + w * 0.7, y - h - w * 0.5, x + w * 0.84, y - h - w * 0.5, x + w * 0.84, y - h + 2); if (R() > 0.42) on.push([x + w * (0.2 + R() * 0.4), y - h * (0.5 + R() * 0.3), 4.6 * z]); } x += w + R.range(-4, 3) * z; }
    c.fill(); quads(c, on.map(([x, q, s]) => [x, q, x + s, q, x + s, q + s * 1.3, x, q + s * 1.3]), SUN);
  }
  /* the meadow on both sides, in the dark: posts of a fence and what grows between them */
  function meadow(c, l, r, t, b, seed) { const R = rnd(seed); for (let i = 0; i < 46; i++) { const k = R(), y = lerp(t, b, k * k), x = R.range(l, r), z = lerp(0.5, 1.5, k); for (const d of [-1, 0, 1]) quad(c, [x + d * 5 * z - 1.6 * z, y, x + d * 5 * z + 1.6 * z, y, x + d * 9 * z, y - (d ? 11 : 16) * z], '#3a2d22'); } }

  // ============================================================ the school
  /* origin: middle of the front step. wings 104 high, tower to the right */
  Art.school = (() => {
    const wins = [], pane = (x, y, w, h, on) => wins.push({ x, y, w, h, on });
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) if (!(s === 1 && c === 1)) pane(s * (75 + c * 37), -83 + r * 42, 22, 28, [1, 0, 1, 1, 1, 0][(c + r * 3 + (s > 0 ? 2 : 0)) % 6]);
    pane(118, -122, 15, 26, 1);
    function bake(g) {
      const wall = (s, c, w) => { const f = form(s, { w: w || [2, 5], shade: 0.5 }); f.draw(g, c, NIGHT); return f; }, walls = (s, c, ...q) => cut(g, form(s, { w: [2, 5], shade: 0.5 }), c, (g) => q.forEach((a) => quad(g, a, NIGHT)));
      // wings. Shade falls from the roof, and from whatever stands in the light
      walls('-190,4! -186,-100! -44,-104! -44,4!', TEAL, [-200, -112, -40, -112, -40, -91, -200, -88], [-60, -112, -40, -112, -40, 10, -66, 10]); walls('44,4! 44,-104! 186,-100! 190,4!', TEAL, [40, -112, 96, -112, 96, 10, 40, 10], [90, -112, 200, -112, 200, -88, 90, -91], [166, -112, 200, -112, 200, 10, 172, 10]);
      // tower stands on the right wing
      walls('92,4! 94,-168! 144,-168! 146,4!', BONE, [124, -176, 160, -176, 160, 10, 122, 10]);

      // roof edges
      wall('-196,-98! -192,-110! -40,-114! -40,-102!', BONE, [1.6, 4]); wall('40,-102! 40,-114! 92,-112! 92,-100!', BONE, [1.6, 4]); wall('146,-100! 146,-111! 192,-110! 196,-98!', BONE, [1.6, 4]);
      // chimney
      cut(g, form('-166,-110! -166,-128! -152,-128! -152,-110!', { w: [1.6, 4], shade: 0.5 }), HOT, (g) => quad(g, [-158, -130, -150, -130, -150, -108, -158, -108], NIGHT));
      // middle block
      walls('-56,6! -54,-116! 54,-116! 56,6!', BONE, [35, -120, 60, -120, 60, 10, 39, 10], [-60, -108, 60, -108, 60, -96, -60, -96]);
      walls('-66,-112! 0,-152! 66,-112! 66,-106! -66,-106!', HOT, [4, -160, 80, -112, 80, -100, 24, -100]);
      oval(g, -2, -122, 10, 10, NIGHT); oval(g, -2, -122, 7.4, 7.4, BONE); dline(g, [[-6, -126, 3], [2, -118, 3]], BLUE); dline(g, [[2, -126, 3], [-6, -118, 3]], BLUE);
      // name board
      wall('-42,-93! 42,-94! 42,-77! -42,-76!', NIGHT, [0.6, 1.2]); g.fillStyle = BONE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '15px Thick'; g.fillText('P.S. 9', 0, -84.5);
      // the door: a mouth of light
      wall('-27,6! -27,-46! -18,-62 0,-68 18,-62 27,-46! 27,6!', BONE, [1.4, 4]); blot('-21,6! -21,-45! -13,-57 0,-61 13,-57 21,-45! 21,6!').fill(g, SUN);
      wall('-21,4! -21,-45! -12,-38! -12,9!', HOT, [1, 3]); wall('21,4! 21,-45! 12,-38! 12,9!', HOT, [1, 3]);
      wall('-40,6! 40,6! 44,13! -44,13!', BONE, [1, 3]); wall('-50,13! 50,13! 54,21! -54,21!', BONE, [1, 3]);
      // tower head: clock, louvres, hat
      wall('86,-168! 88,-176! 150,-176! 152,-168!', BONE, [1.6, 4]); walls('92,-176! 94,-222! 144,-222! 146,-176!', TEAL, [132, -230, 160, -230, 160, -170, 130, -170]);
      walls('86,-222! 119,-268! 152,-222!', HOT, [122, -280, 170, -280, 170, -210, 128, -210]);
      quad(g, [117.4, -290, 120.6, -290, 120.6, -264, 117.4, -264], NIGHT); oval(g, 119, -278, 5, 5, NIGHT); oval(g, 119, -278, 3.4, 3.4, SUN);
      oval(g, 119.6, -199.4, 20.6, 20.6, NIGHT); oval(g, 119, -200, 17, 17, BONE);
      for (let i = 0; i < 4; i++) { const q = i / 4 * TAU; dline(g, [[119 + Math.cos(q) * 11, -200 + Math.sin(q) * 11, 3], [119 + Math.cos(q) * 15.4, -200 + Math.sin(q) * 15.4, 3]], NIGHT); }
      // window frames, dark. the lights are live
      for (const w of wins) { wall(`${w.x - w.w / 2 - 2},${w.y - w.h / 2 - 2}! ${w.x + w.w / 2 + 2},${w.y - w.h / 2 - 2}! ${w.x + w.w / 2 + 2},${w.y + w.h / 2 + 2}! ${w.x - w.w / 2 - 2},${w.y + w.h / 2 + 2}!`, NIGHT, [0.8, 2]); wall(`${w.x - w.w / 2 - 5},${w.y + w.h / 2 + 1}! ${w.x + w.w / 2 + 5},${w.y + w.h / 2 + 1}! ${w.x + w.w / 2 + 4},${w.y + w.h / 2 + 5}! ${w.x - w.w / 2 - 4},${w.y + w.h / 2 + 5}!`, BONE, [0.8, 2]); }
    }
    /* what moves on the building. o.lit(i) 0..1, o.t */
    function live(g, t, o = {}) {
      const lit = wins.map((w, i) => [w, i]).filter(([w, i]) => (o.lit ? o.lit(i, w) : w.on) >= 0.05); quads(g, lit.map(([w]) => { const x = w.x - w.w / 2, y = w.y - w.h / 2; return [x, y, x + w.w, y, x + w.w, y + w.h, x, y + w.h]; }), SUN);
      lit.forEach(([w, i]) => {
        const y = w.y - w.h / 2;
        if (i === 0) { const q = Math.sin(t * 5) * (Math.sin(t * 0.7) > 0.2 ? 1 : 0.1); oval(g, w.x - 1, y + 15, 5, 5.6, NIGHT); quad(g, [w.x - 8, y + w.h, w.x - 6, y + 21, w.x + 5, y + 21, w.x + 7, y + w.h], NIGHT); dline(g, [[w.x + 5, y + 23, 2.6], [w.x + 9, y + 16, 2.4], [w.x + 7 + q * 3, y + 8, 2.2]], NIGHT); }
        else if (i === 3) { const q = (t * 7) % 46 - 14; oval(g, w.x - q, y + 14, 4.4, 5, NIGHT); quad(g, [w.x - q - 7, y + w.h, w.x - q - 5, y + 19, w.x - q + 5, y + 19, w.x - q + 7, y + w.h], NIGHT); }
      });
      quads(g, [].concat(...lit.map(([w]) => { const x = w.x - w.w / 2, y = w.y - w.h / 2; return [[w.x - 1.3, y - 1, w.x + 1.3, y - 1, w.x + 1.3, y + w.h + 1, w.x - 1.3, y + w.h + 1], [x, w.y - 3.3, x + w.w, w.y - 3.3, x + w.w, w.y - 0.7, x, w.y - 0.7]]; })), NIGHT);
      // one minute to the bell, for ever
      const s = Math.floor(t) + outBack(clamp((t % 1) * 7)), q = s / 60 * TAU - TAU / 4;
      dline(g, [[119, -200, 3.4], [111, -203, 3.4]], NIGHT); dline(g, [[119, -200, 3.4], [118, -212, 3]], NIGHT); dline(g, [[119 - Math.cos(q) * 4, -200 - Math.sin(q) * 4, 1.8], [119 + Math.cos(q) * 13, -200 + Math.sin(q) * 13, 1.8]], HOT); oval(g, 119, -200, 2.4, 2.4, NIGHT);
    }
    /* a pennant on the left wing */
    function flag(g, t, wind = 1) {
      dline(g, [[-176, -106, 3.4], [-177, -140, 2.8], [-176, -172, 2.2]], NIGHT); oval(g, -176, -174, 3, 3, SUN);
      const P = (u, e) => [-174 + u * 46, -168 + e * (13 * (1 - u * 0.75)) + 8 * u + Math.sin(u * 5 - t * 5 * wind) * 5 * u];
      const trace = (k) => { g.beginPath(); for (let i = 0; i <= 8; i++) { const p = P(i / 8, -1); g.lineTo(p[0], p[1] - k); } for (let i = 8; i >= 0; i--) { const p = P(i / 8, 1); g.lineTo(p[0] + k * 0.6, p[1] + k); } g.closePath(); };
      trace(2); g.fillStyle = NIGHT; g.fill(); trace(0); g.fillStyle = HOT; g.fill();
      const a = P(0.12, -0.5), b = P(0.36, 0.5), c = P(0.36, -0.5), d = P(0.12, 0.5); lines(g, [[[a[0], a[1], 2.4], [b[0], b[1], 3]], [[c[0], c[1], 2.4], [d[0], d[1], 3]]], BONE);
    }
    return { bake, live, flag, wins };
  })();

  // ============================================================ the boss goes home
  /* First they get to act. Then they run: every column of the picture slides off at its own speed and pulls the colors long, the ink
     comes down over it from the top, and what is left on the desk is a lump of ink with two eyes in it. A hole opens in the page and the
     world pours into it like a tablecloth down a drain. The lump looks at you, and goes after it, with your last stroke still on it.
     What you have put on them is on them: it runs down with them, it is on the lump, it goes down the hole. And the kid who comes up
     has had it on all the time. Nobody hands you anything: everybody here has two hands, and both are busy. */
  const SINK = [0, -14];                                   // where the hole opens, on the page
  /* the band that is playing by now has a fanfare for it */
  const trumpets = () => { if (BT.Audio && BT.Audio.stinger) BT.Audio.stinger('win'); };
  /* and a room that is painted further down than the paper ends would look out below it */
  const floor = (g) => { const v = Stage.view; Stage.screen(g); g.fillStyle = '#14100f'; g.fillRect(0, v.stripY, v.W, v.H - v.stripY); };
  Cine.bossDown = function (S, o = {}) {
    const P = S.palette, sub = BT.Rules && BT.Rules.SUBJECTS && BT.Rules.SUBJECTS[o.subject], gift = o.trinket || (sub && sub.signature), item = gift && BT.Rules.TRINKETS && BT.Rules.TRINKETS[gift], wear = K.wear;
    const page = o.page || ((g, t, dt) => { if (BT.Board && BT.Board.draw) BT.Board.draw(g, t, dt); }), at = cue(), room1 = () => { const f = o.onRoom; o = Object.assign({}, o, { onRoom: null }); if (f) f(); }, age = (o.s && o.s.moodT) || 0;
    /* seconds. M: the acting is over and the melting begins, sooner when the page has shown most of it already */
    const M = clamp(1.35 - age, 0.5, 0.95), RUN = 1.3, LUMP = M + 0.86, DRAIN = M + 1.4, SLURP = M + 1.98, KID = M + 2.3, GIFT = M + 2.98, dur = GIFT + 1.6, COLD = 0.36, cols0 = 90;
    let him, hole, puddle, cols, tops, small = null, looked = 0, poses = [], froze = 0, gem = [], hung = null, taken = false; const base = Object.assign({ mood: 'dying', moodT: 0, enraged: 0, hp: 0, hurt: 1, talk: 0, look: { x: 0, y: 20 }, lift: 0, beat: 0, calm: Stage.calm }, o.s || {});
    const full = () => canvas(Stage.view.W * Stage.view.dpr, Stage.view.H * Stage.view.dpr), Side = Cine.side, glass = () => { const v = Stage.view; return [v.W, v.H, v.dpr, v.side, v.flip].join(); }; let cutFor = glass(), era = Stage.epoch, moved = false;
    /* a film that can be turned: `again` cuts anew what was cut for the other glass, and from then on nobody waits for his picture. again(true): the glass is the same, but every canvas has come back empty */
    const turning = (film, again) => { const draw = film.draw; film.draw = (g, t, dt, u) => { if (cutFor !== glass() || era !== Stage.epoch) { const lost = cutFor === glass(); cutFor = glass(); era = Stage.epoch; moved = true; again(lost); } if (moved || Side.turned) Side.now(() => draw(g, t, dt, u)); else draw(g, t, dt, u); }; return Cine.play(film); };
    /* where their picture ends, in scene units: at the desk, and across at the lower edge of their window, which on a phone lies a little above it */
    const low = () => { const v = Stage.view; return v.side ? Math.min(0, (v.foot - v.desk) / v.s) : 0; }, ends = () => { const v = Stage.view; return v.side ? v.hero[1] + v.hero[3] : v.desk + 8 * v.s; };
    const posed = () => [0, 1, 2].map(() => ({ cv: canvas(him.width, Math.min(him.height, Math.round((ends() + 14) * Stage.view.dpr))), at: null }));
    /* somebody has turned the phone: every picture that was taken for the other glass is taken again, from the same moment, and it goes on from there. Lost: where your drawings sat on him is still true, what was read from a picture may have been read from an empty one */
    function turned(lost) { if (!him) return; I.drop(him, ...poses.map((p) => p.cv)); him = full(); poses = posed(); taken = false; tops = null; looked = 0; if (!lost) hung = null; wrap(); }
    const wrap = () => gem.forEach((p, i) => { I.drop(p); gem[i] = picture(i); });      // the gift, once more
    /* below the page nobody paints anything, and the panel is asleep: without this the last picture of the blow, all yellow, stands there until the end */
    const under = (g) => { Stage.screen(g); g.fillStyle = I.INK; g.fillRect(-20, -20, Stage.view.W + 40, Stage.view.H + 40); };
    const clear = (cv) => { const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); return c; };
    if (o.subject === 'principal') return lastCut();
    return turning({
      dur,
      begin() {
        him = full(); poses = posed(); cutFor = glass(); small = canvas(cols0 + 1, 90); small.getContext('2d', { willReadFrequently: true }); const run = BT.Game && BT.Game.run; if (run && o.subject) remember(run, o.subject); if (BT.Fx && BT.Fx.clear) BT.Fx.clear();      // a word that is still standing there would wait, and go on five seconds later
        cols = Array.from({ length: cols0 + 1 }, (_, i) => ({ late: 0.2 + 0.15 * noise1(i * 0.11, 4) + 0.05 * noise1(i * 0.3, 9), pull: 0.9 + 0.6 * noise1(i * 0.13, 12) }));
        puddle = blot('-330,4! -290,-20 -240,-10 -210,-34 -150,-22 -110,-52 -40,-34 10,-58 60,-30 120,-48 170,-18 220,-30 270,-8 330,6! 260,40 120,54 -80,50 -240,40!'); hole = blot('-58,-6! -50,-34 -26,-30 -14,-56! 8,-46 34,-58! 40,-30 62,-22! 54,4 68,26! 38,32 26,56! 2,46 -28,58! -34,34 -62,30!');
        if (age < 0.4) { Stage.shake(0.9); sfx('win_boss'); }
        /* the room they come back to is in color: that ink is put on while everybody still looks at somebody else */
        if (I.haste) ['classroom', 'student'].forEach((who) => I.haste.push(() => { if (!him) return; const c = canvas(2, 2); S[who](c.getContext('2d'), 0, Object.assign({}, base, { mood: 'rattled', flood: S.home || 1 })); I.drop(c); }));

      },
      draw(g, t, dt, u) {
        under(g); const v = Stage.view, st = Object.assign({}, base, { moodT: age + Math.min(u, M, Math.max(0, 1.3 - age)), hurt: Math.max(0, (o.s && o.s.hurt !== undefined ? o.s.hurt : 1) - u * 1.9), lift: Math.max(base.lift, smooth(0.08, 0.42, u)) }), kid = Object.assign({}, base, { flood: S.home || 1, load: 0, mood: 'rattled', moodT: 0.6 + Math.max(0, u - KID), hurt: clamp(1 - (u - KID - 0.35) / 1.2), lift: 1 - smooth(KID + 0.35, KID + 0.65, u), look: { x: 0, y: 60 }, calm: Stage.calm || u < GIFT + 0.34 });
        const fall = clamp((u - M) / RUN), drain = clamp((u - DRAIN) / 0.86), world = (c) => { Stage.scene(c); S.world(c, t, st); }, room = (c) => { Stage.scene(c); S.classroom(c, t, kid); };
        for (let i = 0; i < 3; i++) if (gift && BT.Icons && !gem[i] && u > M + 0.5 + i * 0.12) { gem[i] = picture(i); break; }      // while there is the least to do: they are only stamps by now
        /* their time stands still once the acting is over: most of them go on to sink behind the desk by themselves, and then there is nobody left to melt */
        at('melt', u, M, () => { sfx('transform_burst', { pitch: -7 }); Stage.shake(0.35); }); at('drain', u, DRAIN + 0.02, () => { sfx('stain'); sfx('slide', { pitch: -4 }); sfx('transform_rumble', { vol: 0.6 }); }); at('room', u, KID + 0.2, () => { room1(); });
        // ---- their world, and then the room it was standing in front of
        const back = clamp((u - KID) / 0.35), them = () => {
        if (drain <= 0) world(g); else { if (!taken) { taken = true; world(clear(him)); } room(g); if (drain < 1) pour(g, t, drain, 0); }
        // ---- the kid was in there all along
        if (back > 0) {
          const low = (1 - outBack(back)) * 210;
          if (back < COLD) { const c = clear(him); Stage.scene(c); c.translate(0, low); wear.off(() => S.student(c, t, kid)); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = I.INK; c.fillRect(0, 0, him.width, him.height); c.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(him, 0, 0); }
          else { Stage.scene(g); g.save(); g.translate(0, low); S.student(g, t, kid); g.restore(); }
        }
        // ---- the boss, for as long as there is one
        if (u < M - 0.22) { Stage.scene(g); S.boss(g, t, st); } else if (fall < 1) melt(g, t, u, st, fall);
        if (u < SLURP) { lump(g, t, u); worn(g, t, u); }
        };
        // ---- and it all goes in between the lines
        if (v.side) { Side.pane(g, them); Side.hand(g, () => { if (u < 0.45 && st.lift < 1) { Stage.scene(g); S.bossHand(g, t, st); } if (u > KID + 0.35) { Stage.scene(g); S.studentHand(g, t, kid); } }); Side.panel(g, t, dt); Side.paper(g, () => { Stage.page(g); page(g, t, dt); }); } else { them(); floor(g); Stage.page(g); page(g, t, dt); } mouth(g, t, u, drain); if (drain > 0 && drain < 1) pour(g, t, drain, 1); if (u >= SLURP) { lump(g, t, u); worn(g, t, u); }
        if (!v.side && u < 0.45 && st.lift < 1) { Stage.scene(g); S.bossHand(g, t, st); }
        const hand = () => { if (!v.side && u > KID + 0.35) { Stage.scene(g); S.studentHand(g, t, kid); } };      // it lies on the paper's edge, so on the light as well
        if (gift && u > GIFT) spit(g, t, u - GIFT, P, hand); else hand();
        Stage.screen(g);
      },
      end() { room1(); if (!him) return; I.drop(him, small, ...gem, ...poses.map((p) => p.cv)); gem = []; poses = []; him = small = null; },      // skipped: the music still has to change
    }, turned);
    /* Nobody has ever interrupted him. The last stroke goes on past his face to both edges of the glass, he has time to not believe it, and then the
       picture comes apart along it. Behind it is every color he ever confiscated */
    function lastCut() {
      /* how much farther things have to fly before they have left the glass: a computer has more of it */
      const far = () => (Stage.view.side ? Math.max(1, Math.hypot(Stage.view.W, Stage.view.H) / 930) : 1);
      const aim = (anew) => {
        const v = Stage.view;
        /* the same line the stroke took */
        const f = (!anew && BT.Game && BT.Game.face) || { x: v.cx, y: lerp(v.top, v.desk, 0.5), w: 90, h: 90 }, w = Math.min(v.W * 0.94, f.w * 2.8), h = clamp(f.h * 2.2, 90, v.desk - v.top), l = Math.hypot(w, h); C = { x: f.x, y: clamp(f.y, v.top + 70, v.desk - 46), a: Math.atan2(h, w), l: l / 2, far: Math.hypot(v.W, v.H) };
        if (front) front.free(); front = K.bleed({ x: v.cx, y: v.desk, hw: 20, hh: 20, seed: 83, ink: P.ink, hot: SUN });
      };
      /* turned in the middle of it: he is cut once more, where he sits now, and what was already falling goes on falling */
      const again = (lost) => { if (!him) return; I.drop(him, other); him = full(); other = rims = null; shot = false; if (!lost) aim(true); wrap(); };      // lost: the stroke stays where it is
      const CUT = 0.5, SLIP = 1.12, PART = 1.5, HOME = 3.05, DROP = 3.3, end = 5.5, own = Object.keys(K.colors); let front = null, C = null, bits = [], shot = false, other = null, rims = null;
      return turning({
        dur: end,
        begin() {
          him = full(); cutFor = glass(); if (BT.Fx && BT.Fx.clear) BT.Fx.clear(); const v = Stage.view, run = BT.Game && BT.Game.run; if (run) remember(run, 'principal'); bits = print(sheets(42, 63, 0, 0, 900), v.dpr); if (age < 0.4) Stage.shake(0.9);
          aim(); if (v.side) for (const q of bits) { q.vx *= far(); q.vy *= far(); }
          if (I.haste) ['classroom', 'student'].forEach((who) => I.haste.push(() => { if (!him) return; const c = canvas(2, 2); S[who](c.getContext('2d'), 0, Object.assign({}, base, { mood: 'rattled', flood: S.home || 1 })); I.drop(c); }));
        },
        draw(g, t, dt, u) {
          under(g); const v = Stage.view, D = v.dpr, st = Object.assign({}, base, { moodT: age + Math.min(u, CUT), hurt: Math.max(0, base.hurt - u * 1.9), lift: Math.max(base.lift, smooth(0.08, 0.42, u)) }), kid = Object.assign({}, base, { flood: S.home || 1, load: 0, mood: 'rattled', moodT: 0.6 + Math.max(0, u - HOME), hurt: 0, lift: 1 - smooth(HOME + 0.5, HOME + 0.8, u), look: { x: 0, y: 60 } });
          if (!shot) {
            const hand = () => { if (st.lift < 1) { Stage.scene(g); S.bossHand(g, t, st); } }, them = () => { Stage.scene(g); S.world(g, t, st); Stage.scene(g); S.boss(g, t, st); }; if (v.side) { Side.pane(g, them); Side.hand(g, hand); Side.panel(g, t, dt); Side.paper(g, () => { Stage.page(g); page(g, t, dt); }); } else { them(); floor(g); Stage.page(g); page(g, t, dt); hand(); }
            if (u >= CUT) { shot = true; clear(him).drawImage(Stage.canvas, 0, 0); other = full(); }
            Stage.screen(g); if (u <= SLIP) return; under(g);
          }
          /* he has time to not believe it, and we have time to cut the picture in two and to paint what he kept: nothing moves until SLIP */
          if (!rims && (u > CUT + 0.25 || u > SLIP)) halve(); else if (u > CUT + 0.25) for (let i = 0; i < 3; i++) if (gift && BT.Icons && !gem[i]) { gem[i] = picture(i); break; }
          const part = u - PART, home = clamp((u - HOME) / 1), e = home * home * (3 - 2 * home), all = (c) => blaze(c, t, Math.max(0, part)), room = (c) => { if (v.side) { Side.pane(c, () => { Stage.scene(c); S.classroom(c, t, kid); Stage.scene(c); S.student(c, t, kid); }); Side.hand(c, () => { Stage.scene(c); S.studentHand(c, t, kid); }); Side.panel(c, t, dt); Side.paper(c, () => { Stage.page(c); page(c, t, dt); }); return; } Stage.scene(c); S.classroom(c, t, kid); Stage.scene(c); S.student(c, t, kid); Stage.page(c); page(c, t, dt); Stage.scene(c); S.studentHand(c, t, kid); };
          if (part > 0) { if (e <= 0) all(g); else { room(g); if (e < 1) front.paint(g, 1 - e, all); } }
          at('cut', u, CUT, () => { sfx('go_cut', { tier: 5, ends: true }); }); at('slip', u, SLIP, () => sfx('slide', { pitch: -5 })); at('part', u, PART, () => { sfx('win_boss'); sfx('transform_burst'); Stage.shake(1); }); at('home', u, HOME, () => { sfx('transform_rumble'); room1(); });
          if (part > 0) { Stage.screen(g); g.translate(C.x, C.y); litter(g, bits, part, 900 * far()); }
          if (gift && part > 0.05) key(g, t, u, part, () => { if (!v.side) { Stage.scene(g); S.studentHand(g, t, kid); } });
          // ---- the two halves of him
          const slip = smooth(SLIP, SLIP + 0.07, u) * 13, fall = Math.max(0, part), go = fall * fall * far(); if (u <= SLIP || !rims) { Stage.screen(g); g.drawImage(him, 0, 0, v.W, v.H); if (rims) g.drawImage(other, 0, 0, v.W, v.H); } else if (fall < 1.1) for (const s of [-1, 1]) {
            Stage.screen(g); g.save(); g.translate(C.x, C.y); g.rotate(C.a); g.translate(s * slip * -0.5 + s * -60 * go, s * (fall * 70 + go * 900)); g.rotate(Stage.calm ? 0 : s * (-0.16 * fall - 0.34 * go)); 
            g.save(); g.rotate(-C.a); g.translate(-C.x, -C.y); g.drawImage(s < 0 ? him : other, 0, 0, v.W, v.H); g.restore();
            const [q, w] = rims[s < 0 ? 0 : 1]; g.fillStyle = NIGHT; g.fill(q); g.fillStyle = BLUE; g.fill(w); g.restore();
          }
          // ---- the stroke goes on: from both ends of it to the edges of the glass
          if (u < PART) { const k = outCubic(clamp((u - CUT) / 0.24)), w = 11 * (1 + 0.5 * smooth(SLIP, PART, u)); Stage.screen(g); g.translate(C.x, C.y); g.rotate(C.a); const both = []; for (const s of [-1, 1]) { const q = []; both.push(q); for (let i = 0; i <= 14; i++) { const x = lerp(C.l * 0.7, lerp(C.l * 0.7, C.far, k), i / 14); q.push([s * x, rag(30 + s * x / C.far * 30), (i === 14 && k < 1 ? 0.6 : w)]); } } lines(g, both.map((q) => q.map((a) => [a[0], a[1], a[2] + 7])), NIGHT, 6); lines(g, both, BLUE, 6); if (u > SLIP) { const q = []; for (let i = 0; i <= 30; i++) q.push([lerp(-C.far, C.far, i / 30), rag(i * 2), 5 * smooth(SLIP, PART, u)]); lines(g, [q], BONE, 6); } }
          Stage.screen(g);
        },
        end() { room1(); if (!him) return; I.drop(him, other, bits.pic, ...gem); gem = []; him = other = null; front.free(); const run = BT.Game && BT.Game.run; if (run && run.passed && !run.deep) ahead(run); },      // while he says his last words, everybody else is getting ready for the picture
      }, again);
      /* one half stays on the canvas the picture was taken on, the other gets one of its own, and the two edges are written down */
      function halve() {
        const far = C.far; let c = other.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(him, 0, 0);
        for (const [cv, s] of [[him, 1], [other, -1]]) { c = cv.getContext('2d'); c.save(); Stage.screen(c); c.translate(C.x, C.y); c.rotate(C.a); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(-far, s * far); for (let i = 0; i <= 60; i++) c.lineTo(lerp(-far, far, i / 60), rag(i)); c.lineTo(far, s * far); c.closePath(); c.fill(); c.restore(); }
        rims = [-1, 1].map((s) => { const q = []; for (let i = 0; i <= 60; i++) q.push([lerp(-far, far, i / 60), rag(i) + s * 3, 9 + 5 * noise1(i * 0.9, 3)]); return [lay(new Path2D(), [q], 5), lay(new Path2D(), [q.map((a) => [a[0], a[1] - s * 5, a[2] * 0.6])], 5)]; });
      }
      function rag(i) { return noise1(i * 1.3, 21) * 6 + noise1(i * 0.31, 22) * 9; }
      /* fifteen subjects, two colors each, let out all at once */
      function blaze(g, t, k) {
        const v = Stage.view, n = own.length * 2, turn = Stage.calm ? 0 : t * 0.16; Stage.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, v.W, v.H); g.translate(C.x, C.y);
        for (let i = 0; i < n; i++) { const c = K.palette(own[(i * 4) % own.length]), a = turn + i / n * TAU, r = C.far * 1.1 * outCubic(clamp((k - (i * 7 % n) * 0.012) / 0.3)), w = Math.PI / n * (0.72 + 0.16 * Math.sin(t * 3 + i * 2)); if (r < 2) continue; g.fillStyle = i % 2 ? c.hot : i % 4 ? c.deep : c.accent; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); g.lineTo(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93); g.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); g.closePath(); g.fill(); }
        { const r = C.far * 1.1 * outCubic(clamp(k / 0.5)); if (r > 2) { g.fillStyle = NIGHT; g.beginPath(); for (let i = 0; i < n; i++) for (const [d, from, w] of [[0.56, 0.2, 0.011], [0.38, 0.36, 0.007], [0.2, 0.52, 0.005]]) { const a = turn + (i + d * (0.86 + 0.2 * Math.sin(i * 5.3))) / n * TAU, q = r * (from + 0.1 * Math.sin(i * 2.9 + d * 20)); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a - w) * r, Math.sin(a - w) * r); g.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r); g.closePath(); } g.fill(); } }        // every one of them is a stroke of a brush, and has a dark side
        Stage.screen(g);
      }
      /* what he kept behind all that. It hangs there, and then it is yours */
      function key(g, t, u, k, hand) {
        const v = Stage.view, off = clamp((u - end + 0.26) / 0.24), gone = off * off, q = clamp((u - DROP) / 0.36), land = u - DROP - 0.36, to = Stage.pageToScreen(0, -30), big = outBack(clamp((k - 0.05) / 0.4)), s = lerp(1.75 * (v.side ? v.H / 640 : v.W / 390), v.p, q * q) * big * (1 + 0.04 * Math.sin(t * 5)), sq = land > 0 ? 0.26 * Math.exp(-land * 8) * Math.cos(land * 26) : 0, pic = gem[I.boil % 3] || gem[0]; if (!pic) return;
        if (land > 0) { const top = -v.pageH / 2; Stage.page(g); const b = outCubic(clamp(land / 0.26)); g.save(); g.beginPath(); g.rect(-200, top, 400, v.pageH); g.clip(); Cine.side.round(g); if (off < 1) rays(g, 0, -20, 40 * (1 - gone), 340 * b * (1 - outCubic(off)), 12, 0.1, t * 0.35, SUN); g.restore(); hand(); at('gift', u, 0, () => { sfx('unlock'); sfx('stamp'); trumpets(); Stage.shake(0.5); }); }
        Stage.screen(g); const x = lerp(v.side ? v.W / 2 : v.cx, to.x, q), y = lerp(v.H * (v.side ? 0.5 : 0.44), to.y, q) - Math.sin(q * Math.PI) * 70; 
        if (q <= 0) { const r = 118 * s, n = 17; g.fillStyle = NIGHT; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + t * 0.3, z = r * (i % 2 ? 0.74 : 1 + 0.3 * Math.abs(noise1(i * 3.1, 6))); g.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } g.closePath(); g.fill(); }
        g.save(); g.translate(x, y + 50 * Math.max(0, sq) - 30 * Math.sin(Math.min(1, off * 2.2) * Math.PI) * (Stage.calm ? 0 : 1) + (v.H - y + 150) * gone); g.rotate((1 - q) * Math.sin(t * 2.2) * 0.22 + Math.sin(q * Math.PI) * 0.8 - (1 - big) * 3); g.scale(s * (1 + sq), s * (1 - sq)); g.drawImage(pic, -gem.side / 2, -gem.side / 2, gem.side, gem.side); g.restore();
        if (item && land > 0.18 && off < 0.6) { const e = outBack(clamp((land - 0.18) / 0.22)) * (1 - outCubic(clamp(off * 1.6))), z = Math.min(46, 46 * 330 / BT.Type.width(item.name, 46)); Stage.page(g); g.translate(0, 132); g.rotate(-0.03); g.scale(e, e); const w = BT.Type.width(item.name, z) / 2 + 20; quad(g, [-w - 4, -34, w + 2, -38, w + 6, 32, -w, 36], NIGHT); word(g, item.name, 0, 0, z, SUN); }
        Stage.screen(g);
      }
    }
    /* the ink they are made of, coming down over them. Fat blunt fingers, some a long way ahead of the others */
    function coat(c, y, t, sd) {
      const v = Stage.view, R = rnd(sd), q = [{ x: v.r + 30, y: -900, c: true }, { x: v.l - 30, y: -900, c: true }];
      for (let x = v.l - 30; x < v.r + 30;) { const w = R.range(18, 50), h = Math.pow(R(), 2) * 130 + 10 + noise1(x * 0.05 + t * 2, sd) * 9; q.push({ x, y: y - 14 }, { x: x + w * 0.28, y: y + h * 0.72 }, { x: x + w * 0.5, y: y + h }, { x: x + w * 0.72, y: y + h * 0.7 }); x += w * R.range(1, 1.3); }
      /* once all the way down, and under it two seams: of the coats below only their lower edges are ever seen */
      const s = I.sample(q, true, 9); let from = 0; while (s[from][1] < -899 || s[from][0] > v.l - 29) from++; const edge = s.slice(from).filter((a) => a[1] > -899), seam = new Path2D(); edge.forEach((a) => seam.lineTo(a[0], a[1])); for (let i = edge.length - 1; i >= 0; i--) seam.lineTo(edge[i][0], edge[i][1] - 18); seam.closePath();
      for (const [dy, col] of [[9, P.ink], [1, P.accent]]) { c.save(); c.translate(0, dy); c.fillStyle = col; c.fill(seam); c.restore(); }
      c.translate(0, -5); c.fillStyle = P.deep; c.beginPath(); for (const a of s) c.lineTo(a[0], a[1]); c.closePath(); c.fill();
    }
    function melt(g, t, u, st, fall) {
      const v = Stage.view, D = v.dpr, X0 = v.side ? Math.round(v.hero[0] * D) : 0, W = v.side ? Math.round(v.hero[2] * D) : him.width, n = cols.length - 1, w = W / n, foot = Math.round(ends() * D), c = clear(him);
      /* with the strip on his eyes and all of your drawings: they are pulled long with the rest of him. As long as he acts he is painted anew. Then his time stands still, and there are three pictures of him, one for every inking */
      const live = (c, t) => { Stage.scene(c); const m = c.getTransform(), spots = wear.off(() => S.boss(c, t, st), true); if (!hung) hung = spots; return [m.e, m.f]; };
      if (u < M || !poses.length) live(c, t); else { const p = poses[I.boil % 3]; froze = froze || t; if (!p.at) p.at = live(p.cv.getContext('2d'), froze); const m = Stage.scene(c).getTransform(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(p.cv, m.e - p.at[0], m.f - p.at[1]); }
      /* where the outline begins above each column, asked once of a very small copy, and not in the same breath: whoever wants to know at once what he has just painted waits for all of it */
      if (!looked++) { const c = small.getContext('2d'); c.clearRect(0, 0, n + 1, 90); c.drawImage(him, X0, 0, W, foot, 0, 0, n + 1, 90); } else if (!tops && (looked > 3 || fall > 0)) { const im = I.peek(small.getContext('2d'), 0, 0, n + 1, 90), d = im && im.data; tops = cols.map((_, i) => { if (!d) return foot * 0.2; for (let y = 0; y < 90; y++) if (d[(y * (n + 1) + i) * 4 + 3] > 90) return y / 90 * foot; return foot * 2; }); }
      const soak = clamp((u - M + 0.22) / 1.42); c.globalCompositeOperation = 'source-atop'; Stage.scene(c); { const y = lerp(v.t - 150, 40, Math.pow(soak, 1.15)); coat(c, y, t, 21); } c.globalCompositeOperation = 'source-over';
      /* every column has slid so far, and is pulled so long */
      const go = cols.map((q) => clamp((fall - q.late) / (1 - 0.4))), T = go.map((k) => foot * Math.pow(k, 1.9)), L = go.map((k, i) => 1 + cols[i].pull * k * k), top = (i) => T[i] + (tops ? tops[i] : foot * 2) * L[i];
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(X0, 0, W, foot); g.clip();
      if (fall > 0 && tops) { g.beginPath(); let last = null; for (let i = 0; i <= n; i++) { const y = top(i); if (y >= foot) { last = null; continue; } if (last === null || Math.abs(tops[i] - tops[i - 1]) > foot * 0.09) g.moveTo(X0 + i * w, y); else g.lineTo(X0 + i * w, y); last = y; } g.lineJoin = g.lineCap = 'round'; for (const [k, col] of [[15, P.ink], [8, P.accent]]) { g.lineWidth = k * D * clamp(fall * 9); g.strokeStyle = col; g.stroke(); } }      // a wet edge of light
      for (let i = 0; i < n; i++) {                          // strips, each one sheared to meet the next: thick paint has no steps
        if (T[i] >= foot && T[i + 1] >= foot) continue; const pull = (L[i] + L[i + 1]) / 2, b = (T[i + 1] - T[i]) / w, x = X0 + i * w, h = Math.min(him.height, (foot - Math.min(T[i], T[i + 1])) / pull + 2); g.setTransform(1, b, 0, pull, 0, T[i] - b * x); const wide = Math.min(w + 1, him.width - x); g.drawImage(him, x, 0, wide, h, x, 0, wide, h);      // not a pixel beyond the picture: Safari 15 leaves the whole strip out then
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (soak > 0.3 && tops) { const wet = []; for (let i = 3; i < n - 2; i++) { const y = top(i); if (y < foot - 40 * D && T[i] <= T[i - 1] && T[i] < T[i + 1] && go[i] > 0) { const h = Math.min(74 * D, (foot - y) * 0.4), x = X0 + i * w; wet.push([[x - 5 * D, y + 16 * D, 1], [x - 9 * D, y + 16 * D + h * 0.5, 5.4 * D], [x - 7 * D, y + 16 * D + h, 1]]); } } if (wet.length) lines(g, wet, P.pale); }      // and it shines
      g.restore();
      if (fall > 0) {
        Stage.scene(g); g.translate(0, low()); const pk = outCubic(clamp(fall * 1.25)); for (const [k, col] of [[1.03, P.accent], [1, P.ink]]) { g.save(); g.scale((0.3 + 0.75 * pk) * k, (0.4 + 0.75 * pk) * k); puddle.fill(g, col); g.restore(); }
        for (let i = 0; i < 16; i++) { const R = rnd(i * 13 + 5), born = R.range(0.1, 1), q = u - M - born, life = R.range(0.35, 0.6); if (q < 0 || q > life) continue; const s = i % 2 ? 1 : -1, x = s * (R.range(20, 170) + q * R.range(60, 260)), y = -R.range(20, 210) - q * R.range(80, 300) + q * q * 700; if (y < 6) BT.Figure.drop(g, x, y, R.range(5, 13) * (1 - 0.6 * q / life), Math.atan2(q * 900 - 160, s * 200), [P.accent, P.hot, P.deep][i % 3], P.ink); }
      }
    }
    /* what is left: a lump, and it knows. Its measures in scene units, or null */
    function shape(u) {
      const q = u - LUMP; if (q < 0 || u > SLURP + 0.34) return null; const up = outBack(clamp(q / 0.3)), wob = Math.exp(-q * 5) * Math.sin(q * 26) * 0.12, hit = u > LUMP + 0.26 ? Math.exp(-(u - LUMP - 0.26) * 8) * Math.cos((u - LUMP - 0.26) * 30) * 0.16 : 0, s = clamp((u - SLURP) / 0.34), pull = Math.sin(clamp(s / 0.5) * Math.PI / 2);
      return { w: 112 * (0.5 + 0.5 * up) * (1 - wob + hit) * (s > 0 ? lerp(1, 0.55, pull) : 1), h: 118 * up * (1 + wob - hit) * (1 + 0.4 * pull), s };
    }
    /* off the desk, over the edge and in, eyes last. Where it is, in scene units, and how much of it */
    function trip(u) { const q = clamp((u - SLURP) / 0.34), to = Stage.pageToScene(...SINK); if (Stage.view.side) return { x: to.x * Math.pow(q, 1.25), y: lerp(low(), to.y, q * q) - Math.sin(clamp(q * 1.15) * Math.PI) * 96, k: lerp(1, 0.12, Math.pow(q, 1.9)) }; return {      // across the page lies beside the desk: a hop to the side
      x: to.x * smooth(0, 0.8, q), y: lerp(0, to.y, q * q) - Math.sin(clamp(q * 1.3) * Math.PI) * 58, k: lerp(1, 0.12, Math.pow(q, 1.7)) }; }
    function lump(g, t, u) {
      const z = shape(u); Stage.scene(g); if (!z) return; const way = trip(u), wide0 = 1 - clamp((u - DRAIN - 0.2) / 0.45); g.translate(way.x, way.y); g.scale(way.k, way.k);
      const { w, h, s } = z, wv = (i) => 1 + 0.035 * Math.sin(t * 7 + i * 2.1), body = (k) => { g.beginPath(); g.moveTo(-w * 1.9 - k, 12); g.bezierCurveTo(-w * 1.25 - k, -4 - k, -w * 1.12 * wv(1) - k, -h * 0.5, -w * 0.72 * wv(2) - k, -h * 0.82 - k * 0.6); g.bezierCurveTo(-w * 0.4, -h * 1.1 * wv(3) - k, w * 0.42, -h * 1.12 * wv(4) - k, w * 0.74 * wv(5) + k, -h * 0.8 - k * 0.6); g.bezierCurveTo(w * 1.14 * wv(6) + k, -h * 0.46, w * 1.22 + k, -4 - k, w * 1.95 + k, 12); g.closePath(); };
      if (wide0 > 0) for (const [k, col] of [[1.03, P.accent], [1, P.ink]]) { g.save(); g.scale(1.05 * k * (0.3 + 0.7 * wide0), 1.15 * k * wide0); puddle.fill(g, col); g.restore(); }
      for (const [k, col] of [[9, P.ink], [5, P.accent], [0, P.deep]]) { body(k); g.fillStyle = col; g.fill(); }
      g.save(); body(-2); g.clip();                          // the colors have not quite mixed
      quad(g, [w * 0.62, -h * 1.2, w * 0.98, -h * 0.66, w * 0.78, -h * 0.3, w * 1.3, 14, w * 2.2, 14, w * 2, -h * 1.2], P.ink); dline(g, [[w * 0.72, -h * 0.9, 1], [w * 0.88, -h * 0.5, 16], [w * 0.92, -h * 0.2, 22], [w * 1.4, 6, 4]], P.ink); dline(g, [[-w * 1.5, 0, 2], [-w * 0.94, -h * 0.26, 11], [-w * 0.3, -h * 0.08, 14], [w * 0.4, -h * 0.05, 8], [w * 0.8, -h * 0.16, 1]], P.hot); dline(g, [[-w * 0.74, -h * 0.72, 1], [-w * 0.44, -h * 0.98, 6], [-w * 0.02, -h * 1.05, 1.4]], P.pale);
      g.restore();
      /* eyes: this way, that way, and then you */
      const q = u - LUMP - 0.28, open = outBack(clamp(q / 0.12)); if (q <= 0) return; const T = [[0, 0, 0.5], [0.1, -1, 0.1], [0.3, 0.35, -1], [0.56, 0, 0.75]].filter((a) => a[0] <= q).pop(), wide = u > SLURP - 0.04 ? 1.22 : 1, lid = q > 0.62 && q < 0.7 ? 0.08 : 1;
      for (const [i, e] of face(z).eyes.entries()) { const r = e[2] * wide * (i ? 1.08 : 0.96); g.save(); g.translate(e[0], e[1]); g.scale(1, Math.max(0.05, open * lid)); oval(g, 0, 0, r + 3, r + 3, P.accent); oval(g, 0, 0, r, r, P.pale); oval(g, T[1] * r * 0.5, T[2] * r * 0.5, r * 0.34 / wide, r * 0.38 / wide, P.ink); g.restore(); }
      at('peep', u, LUMP + 0.3, () => sfx('bubble')); at('gulp', u, SLURP, () => { sfx('slide', { pitch: -9 }); sfx('bubble', { pitch: -8 }); });
    }
    /* where a face would be on it, in scene units and in pixels */
    function face({ w, h }) { return { eyes: [[-w * 0.36, -h * 0.72, w * 0.215], [w * 0.36, -h * 0.72, w * 0.215]], mouth: [0, -h * 0.34, w * 0.3], chin: [0, -h * 0.1], brow: [0, -h * 0.98, w * 0.34], top: [0, -h * 1.02, w * 0.5, w * 0.42], k: Math.max(0.3, w / 125) }; }
    function sits(z, w = { x: 0, y: 0, k: 1 }) { const v = Stage.view, S = v.s * v.dpr; return [{ m: [S * w.k, 0, 0, S * w.k, v.cx * v.dpr + w.x * S, v.desk * v.dpr + w.y * S], face: face(z) }]; }
    /* what is left of him still has it on: your drawings where a face would be, your last stroke as its mouth. It comes up with the lump, goes where that goes, and is gone when that is gone */
    function worn(g, t, u) {
      const z = shape(u); if (!z || z.h < 6) { return; }
      const way = trip(u), on = sits(z, way), up = clamp(z.h / 118, 0, 1.1); wear.list.forEach((d) => { const p = wear.pose(on, d.k); if (p) wear.put(g, t, d, p); });
      const had = hung && wear.pose(hung), c = wear.pose(on), S1 = Stage.view.s * Stage.view.dpr * way.k, far = had && had.eyes.length > 1 ? Math.hypot(had.eyes[1][0] - had.eyes[0][0], had.eyes[1][1] - had.eyes[0][1]) : 0; if (had && c) wear.pin(g, t, wear.main(hung), had, Object.assign({}, c, { y: c.y + z.h * 0.6 * S1, r: 0.04 * Math.sin(u * 9) }), (far ? clamp(z.w * 0.44 * S1 / far, 0, way.k) : 0.72 * way.k) * up);
    }
    /* the whole picture as one wet sheet, going over the edge of the desk and down the hole in the page. What is nearest goes first and pulls the rest
       long. part 0: behind the lump, down to the desk. part 1: across the paper */
    function pour(g, t, k, part) {
      if (Stage.view.side) return over(g, t, k, part);
      const v = Stage.view, D = v.dpr, W = him.width, foot = Math.round((v.desk + 4) * D), H = him.height, sink = Stage.pageToScreen(...SINK), X = sink.x * D, Y = sink.y * D, n = 84, mid = v.cx * D, grip = clamp(k * 5), calm = Stage.calm ? 0 : 1, E = [];
      for (let i = 0; i <= n; i++) {
        const s = i / n, q = clamp(k * 1.7 - (1 - s) * 0.7), y = lerp(s * foot, Y, Math.pow(q, 2.1)), a = clamp(y / foot), b = clamp((y - foot) / (Y - foot)), swing = Math.sin(y / D * 0.021 - t * 13) * 20 * D * a * (1 - b) * grip * calm;
        E.push([y, lerp(mid, X, b) + swing, lerp(lerp(W / 2 + 14 * D, 58 * D, Math.pow(a, 1.5) * grip), 26 * D, b) * (1 + 0.1 * noise1(i * 0.7 + 3, 7) * grip)]);
      }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); if (part) g.rect(0, foot - 6 * D, W, H); else g.rect(0, 0, W, foot); g.clip();
      let lo = 0, hi = n; if (part) while (lo < n && E[lo + 1][0] < foot - 40 * D) lo++; else while (hi > 0 && E[hi - 1][0] > foot + 40 * D) hi--;      // the other half of the sheet is somebody else's: its edge ends just out of sight
      const rim = new Path2D(); for (let i = lo; i <= hi; i++) rim.lineTo(E[i][1] - E[i][2], E[i][0]); for (let i = hi; i >= lo; i--) rim.lineTo(E[i][1] + E[i][2], E[i][0]);
      if (!lo) { const [y, x, w] = E[0], R = rnd(37), up = Math.min(1, y / (60 * D)); for (let a = 0.93; a > -0.95;) { const b = R.range(0.05, 0.2), h = R() < 0.3 ? R.range(34, 70) : R.range(3, 18); rim.lineTo(x + w * (a - b * 0.6), y - (h + 26 * a * a) * D * up); a -= b; rim.lineTo(x + w * a, y + R.range(-9, 7) * D * up); a -= R.range(0, 0.1); } }      // torn off the wall, not cut
      rim.closePath(); g.lineJoin = 'round'; for (const [w, col] of [[24, P.ink], [11, P.accent]]) { g.lineWidth = w * D; g.strokeStyle = col; g.stroke(rim); } g.fillStyle = P.ink; g.fill(rim);
      /* the picture goes as far as the edge of the sheet, up into the last tooth, and that edge is one clean cut. Its slices are thin and lean the way the sheet runs: wet paint has no steps */
      g.save(); g.clip(rim); if (!lo) { const [y, x, w] = E[0]; g.drawImage(him, 0, 0, W, foot / n, x - w, y - 100 * D, w * 2, 101 * D); }
      for (let i = lo; i < hi; i++) { const [y0, x0, w0] = E[i], [y1, x1, w1] = E[i + 1], far = y1 - y0; if (far < 0.2 || (part ? y1 < foot - 6 * D : y0 > foot)) continue; const m = Math.max(1, Math.ceil(far / (3 * D))), lean = clamp((x1 - x0) / far, -4, 4); for (let j = 0; j < m; j++) { const a = (j + 0.5) / m, y = lerp(y0, y1, a), x = lerp(x0, x1, a), w = lerp(w0, w1, a), h = far / m; g.setTransform(1, 0, lean, 1, x - lean * y, 0); g.drawImage(him, 0, (i + j / m) / n * foot, W, foot / n / m, -w, y - h / 2 - 0.6, w * 2, h + 1.2); } }
      g.restore();
      const folds = []; for (const [o, w] of [[-0.45, 7], [0.2, 5], [0.62, 9]]) { const q = []; for (let i = 0; i <= n; i += 6) if (!q.length || E[i][0] - q[q.length - 1][1] > 3) q.push([E[i][1] + E[i][2] * o, E[i][0], w * D * clamp(E[i][0] / foot) * grip * (0.6 + 0.6 * Math.abs(noise1(i * 0.4, 9)))]); if (q.length > 2) folds.push(q); } if (folds.length) lines(g, folds, P.ink, 5);      // the folds in it
      if (!part) { g.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const h = (H - foot) * (1 - smooth(0, 0.45, k)); if (h > 2) { g.drawImage(him, 0, foot, W, h, 0, foot, W, h); g.fillStyle = P.ink; g.fillRect(0, foot + h - 7 * D, W, 7 * D); } }      // and what there is of it below the desk
      g.restore();
    }
    /* Across the page lies beside their window, so the sheet is pulled sideways: from the far edge of the glass over the edge of the paper. In pixels, `along` counts from that far edge. part 0: in the window. part 1: on the paper */
    function over(g, t, k, part) {
      const v = Stage.view, D = v.dpr, dir = v.flip ? -1 : 1, [hx, , hw] = v.hero, far = (v.flip ? hx + hw : hx) * D, H = Math.round(ends() * D), foot = Math.abs((v.flip ? v.pr : v.pl) * D - far), sink = Stage.pageToScreen(...SINK), X = Math.abs(sink.x * D - far), Y = sink.y * D, z = v.z * D, n = 84, grip = clamp(k * 5), calm = Stage.calm ? 0 : 1, E = [], at = (a) => far + dir * a;
      for (let i = 0; i <= n; i++) {
        const s = i / n, q = clamp(k * 1.7 - (1 - s) * 0.7), x = lerp(s * foot, X, Math.pow(q, 2.1)), a = clamp(x / foot), b = clamp((x - foot) / (X - foot)), swing = Math.sin(x / z * 0.021 - t * 13) * 20 * z * a * (1 - b) * grip * calm;
        E.push([x, lerp(H / 2, Y, Math.max(b, 0.5 * a * a * grip)) + swing, lerp(lerp(H / 2 + 14 * z, 58 * z, Math.pow(a, 1.5) * grip), 26 * z, b) * (1 + 0.1 * noise1(i * 0.7 + 3, 7) * grip)]);
      }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); { const a = part ? foot - 6 * z : -40, b = part ? foot + 4 * v.W * D : foot + 12 * z; g.rect(Math.min(at(a), at(b)), 0, Math.abs(b - a), part ? v.H * D : H); } g.clip();
      let lo = 0, hi = n; if (part) while (lo < n && E[lo + 1][0] < foot - 40 * z) lo++; else while (hi > 0 && E[hi - 1][0] > foot + 40 * z) hi--;
      const rim = new Path2D(); for (let i = lo; i <= hi; i++) rim.lineTo(at(E[i][0]), E[i][1] - E[i][2]); for (let i = hi; i >= lo; i--) rim.lineTo(at(E[i][0]), E[i][1] + E[i][2]);
      if (!lo) { const [x, y, w] = E[0], R = rnd(37), up = Math.min(1, x / (60 * z)); for (let a = 0.93; a > -0.95;) { const b = R.range(0.05, 0.2), h = R() < 0.3 ? R.range(34, 70) : R.range(3, 18); rim.lineTo(at(x - (h + 26 * a * a) * z * up), y + w * (a - b * 0.6)); a -= b; rim.lineTo(at(x + R.range(-9, 7) * z * up), y + w * a); a -= R.range(0, 0.1); } }
      rim.closePath(); g.lineJoin = 'round'; for (const [w, col] of [[24, P.ink], [11, P.accent]]) { g.lineWidth = w * z; g.strokeStyle = col; g.stroke(rim); } g.fillStyle = P.ink; g.fill(rim);
      const from = (a, w) => Math.max(0, dir > 0 ? far + a : far - a - w); g.save(); g.clip(rim); if (!lo) { const [x, y, w] = E[0], e = 101 * z; g.drawImage(him, from(0, foot / n), 0, foot / n, H, dir > 0 ? at(x) - 100 * z : at(x) - z, y - w, e, w * 2); }
      for (let i = lo; i < hi; i++) { const [x0, y0, w0] = E[i], [x1, y1, w1] = E[i + 1], d = x1 - x0; if (d < 0.2 || (part ? x1 < foot - 6 * z : x0 > foot + 12 * z)) continue; const m = Math.max(1, Math.ceil(d / (3 * D))), lean = dir * clamp((y1 - y0) / d, -4, 4); for (let j = 0; j < m; j++) { const a = (j + 0.5) / m, x = at(lerp(x0, x1, a)), y = lerp(y0, y1, a), w = lerp(w0, w1, a), h = d / m, cut = foot / n / m; g.setTransform(1, lean, 0, 1, 0, y - lean * x); g.drawImage(him, from((i + j / m) / n * foot, cut), 0, cut, H, x - h / 2 - 0.6, -w, h + 1.2, w * 2); } }
      g.restore();
      const folds = []; for (const [o, w] of [[-0.45, 7], [0.2, 5], [0.62, 9]]) { const q = []; for (let i = 0; i <= n; i += 6) if (!q.length || Math.abs(at(E[i][0]) - q[q.length - 1][0]) > 3) q.push([at(E[i][0]), E[i][1] + E[i][2] * o, w * z * clamp(E[i][0] / foot) * grip * (0.6 + 0.6 * Math.abs(noise1(i * 0.4, 9)))]); if (q.length > 2) folds.push(q); } if (folds.length) lines(g, folds, P.ink, 5);
      g.restore();
    }
    /* the hole in the page. It opens, it swallows, it is nearly shut, and then something disagrees with it */
    function mouth(g, t, u, drain) {
      const q = u - DRAIN + 0.12; if (q < 0) return; const gulp = u - SLURP - 0.3, late = u - GIFT, open = outBack(clamp(q / 0.2)); let r = open;
      if (gulp > 0) r = lerp(1.18, 0.24, outBack(clamp(gulp / 0.24))) + 0.12 * Math.exp(-gulp * 5) * Math.sin(gulp * 30); if (gulp > 0.42 && late < 0) r += 0.16 * Math.abs(Math.sin(gulp * 17)) * clamp((gulp - 0.42) * 4); if (late > 0) r = late < 0.12 ? lerp(0.3, 1.25, outCubic(late / 0.12)) : 1.25 * (1 - smooth(0.12, 0.42, late)); if (!gift && gulp > 0.4) r *= 1 - clamp((gulp - 0.4) / 0.3); if (r < 0.03) return;
      Stage.page(g); g.translate(...SINK); g.rotate(Stage.calm ? 0 : Math.sin(t * 2) * 0.1 - drain * 0.8); g.scale(r, r * 0.86); for (const [k, col] of [[1.2, P.ink], [1.1, P.accent], [0.96, P.ink]]) { g.save(); g.scale(k, k); hole.fill(g, col); g.restore(); }
    }
    /* the thing itself, full size, once per inking */
    function picture(i) {
      const v = Stage.view, k = v.p * v.dpr, side = gem.side = 150 * BT.Icons.SPAN / BT.Icons.BOX, c = canvas(side * k, side * k), g = c.getContext('2d'), keep = I.boil;
      g.scale(k, k); g.translate(side / 2, side / 2); I.boil = i; BT.Icons.draw(g, gift, 0, 0, 150, { palette: 'color', t: 0 }); I.boil = keep; return c;
    }
    /* the one thing it could not digest */
    function spit(g, t, u, P, hand) {
      const v = Stage.view, fly = clamp(u / 0.34), top = -v.pageH / 2, up = Math.sin(fly * Math.PI) * 96 * (Stage.calm ? 0 : 1), land = u - 0.34, off = clamp((u - 1.34) / 0.24), gone = off * off; Stage.page(g);      // off: the light folds up, and it drops into your lap
      if (land > 0) { const b = outCubic(clamp(land / 0.26)); g.save(); g.beginPath(); g.rect(-200, top, 400, v.pageH); g.clip(); Cine.side.round(g); if (off < 1) rays(g, 0, 6, 40 * (1 - gone), 330 * b * (1 - outCubic(off)), 12, 0.1, t * 0.35, P.accent); g.restore(); } hand(); Stage.page(g);
      at('spit', u, 0.01, () => { sfx('bubble', { pitch: 5 }); sfx('pop'); }); at('gift', u, 0.34, () => { sfx('unlock'); trumpets(); Stage.shake(0.3); });
      if (u < 0.6) for (let i = 0; i < 12; i++) { const R = rnd(i * 11 + 2), a = -Math.PI / 2 + R.range(-1.2, 1.2), w = R.range(170, 460), q = u, x = SINK[0] + Math.cos(a) * w * q, y = SINK[1] + Math.sin(a) * w * q + 760 * q * q, r = R.range(4, 11) * (1 - q / 0.6); if (r > 0.5) BT.Figure.drop(g, x, y, r, Math.atan2(Math.sin(a) * w + 1520 * q, Math.cos(a) * w), [P.ink, P.accent, P.hot][i % 3], P.ink); }
      const s = lerp(0.18, 1, outCubic(fly)) * (1 + 0.05 * Math.sin(t * 5)), sq = land > 0 ? 0.24 * Math.exp(-land * 8) * Math.cos(land * 26) : -0.16 * Math.sin(fly * Math.PI), gy = lerp(SINK[1], -30, fly) - up, pic = gem[I.boil % 3] || gem[0]; g.save(); g.translate(0, gy + 60 * Math.max(0, sq) - 34 * Math.sin(Math.min(1, off * 2.2) * Math.PI) * (Stage.calm ? 0 : 1) + (v.H - v.pageY + 160 * v.p) / v.p * gone); g.rotate((1 - fly) * -1.6 + off * 0.5); g.scale(s * (1 + sq), s * (1 - sq));
      if (pic) g.drawImage(pic, -gem.side / 2, -gem.side / 2, gem.side, gem.side); else if (BT.Icons && BT.Icons.draw) BT.Icons.draw(g, gift, 0, 0, 150, { palette: 'color', t }); g.restore();
      if (item && u > 0.5 && off < 1) { const e = outBack(clamp((u - 0.5) / 0.22)) * (1 - outCubic(clamp(off * 1.6))), z = Math.min(46, 46 * 330 / BT.Type.width(item.name, 46)); if (e < 0.02) return; g.save(); g.translate(0, 132); g.rotate(-0.03); g.scale(e, e); const w = BT.Type.width(item.name, z) / 2 + 20; quad(g, [-w - 4, -34, w + 2, -38, w + 6, 32, -w, 36], NIGHT); word(g, item.name, 0, 0, z, P.accent); g.restore(); }
    }
  };

  // ============================================================ expelled
  /* a face that has met the screen */
  let F = null;
  function faceArt() {
    if (F) return F; F = {};
    F.face = form('-128,-60 -150,0 -156,56 -120,112 -50,136 10,130 70,138 130,108 158,50 148,-8 126,-64 60,-100 0,-106 -64,-98', { w: [3, 10], shade: 0.8 }); F.sh = shade('112,-130! 200,-130! 200,160! 84,160! 124,50', { len: [9, 30], w: 9 });
    F.cheeks = merge(brush('-46,20,1 -34,40,5 -38,72,6 -64,92,5 -96,90,1'), brush('46,18,1 35,40,5 38,70,6 62,90,5 94,88,1'));
    F.nose = form('-26,24 -30,40 -14,54 10,56 28,44 26,26 2,16', { w: [2.4, 5] });
    return F;
  }
  /* All of it but the look in the one eye, once for every inking: job(i) paints one. And you in the air, once. It is worn by nobody else, so it goes when the film goes */
  const FLAT = { x: 248, y: -290, h: 456, pics: [], air: null, era: 0, free() { I.drop(...FLAT.pics, FLAT.air); FLAT.pics = []; FLAT.air = null; }, job(i, k) { const c = canvas(FLAT.x * 2 * k, FLAT.h * k), g = c.getContext('2d'), keep = I.boil; g.setTransform(k, 0, 0, k, FLAT.x * k, -FLAT.y * k); I.boil = i; flat(g); I.boil = keep; FLAT.pics[i] = c; },
    fly(k) { const [x, y, w, h] = AIR, c = canvas(w * k, h * k), g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x * k, -y * k); Hero.whole(g, { mouth: 'oh', look: { x: 0, y: 0 } }); FLAT.air = c; } }, AIR = [-134, -436, 300, 446];
  function splat(g, t, u, wide) {
    const sq = 1 + 0.16 * Math.exp(-u * 9) * Math.cos(u * 34), pic = FLAT.pics[I.boil % 3]; g.save(); g.scale(wide * sq, wide / sq); if (pic) g.drawImage(pic, -FLAT.x, FLAT.y, FLAT.x * 2, FLAT.h); else flat(g);
    const lx = Math.sin(u * 5) * 9, ly = clamp(u) * 8; oval(g, 62 + lx, -10 + ly, 8, 8, NIGHT); oval(g, 59 + lx, -13 + ly, 2.4, 2.4, BONE); g.restore();
  }
  function flat(g) {
    const f = faceArt(), wide = (sx, sy, y, fn, a = 0) => { g.save(); g.translate(0, y); g.rotate(a); g.scale(sx, sy); g.translate(0, 243); fn(g); g.restore(); };
    wide(1.72, 1.5, 10, Hero.hair);
    // hands arrived a moment before the rest
    for (const s of [-1, 1]) { g.save(); g.translate(s * 172, 84 + (s > 0 ? -34 : 0)); g.scale(s * 1.1, 1.1); g.rotate(0.3); for (let i = 0; i < 4; i++) { const a = -2.36 + i * 0.44, l = [58, 68, 70, 58][i], c = Math.cos(a), q = Math.sin(a); tube(g, [[c * 16, q * 16, 16], [c * l * 0.7, q * l * 0.7, 15], [c * l, q * l, 22]], BONE, { w: [2.4, 5], ink: NIGHT }); oval(g, c * l, q * l, 7.6, 8.4, '#e2b9a0', a); } tube(g, [[-16, 8, 17], [-40, 4, 16], [-54, -8, 19]], BONE, { w: [2, 5], ink: NIGHT }); oval(g, 3, 5, 32, 31, NIGHT); oval(g, 0, 0, 28, 27, BONE); g.restore(); }
    cut(g, f.face, BONE, (g) => f.sh.fill(g, NIGHT));
    // the war paint was not dry
    f.cheeks.fill(g, NIGHT); lines(g, [[[-128, 44, 2], [-96, 56, 13], [-58, 52, 4]], [[-116, 66, 1], [-92, 74, 8], [-70, 72, 2]], [[130, 40, 2], [98, 54, 13], [58, 52, 4]], [[118, 64, 1], [96, 73, 8], [72, 71, 2]]], BLUE);
    // one eye open, for the shame of it
    dline(g, [[-92, -22, 2], [-66, -8, 8], [-34, -20, 2]], NIGHT); dline(g, [[-92, -4, 1.4], [-66, -10, 5], [-38, 0, 1.4]], NIGHT); oval(g, 62, -14, 33, 31, NIGHT); oval(g, 62, -14, 27, 25, Hero.WHITE); dline(g, [[36, 6, 1], [60, 17, 3], [86, 8, 1]], NIGHT);
    f.nose.draw(g, BONE, NIGHT); oval(g, -9, 44, 5, 3.4, NIGHT); oval(g, 12, 45, 5, 3.4, NIGHT);
    // mouth, sideways
    g.beginPath(); g.moveTo(-34, 82); g.quadraticCurveTo(-8, 62, 34, 78); g.quadraticCurveTo(46, 104, 20, 116); g.quadraticCurveTo(-18, 124, -36, 106); g.closePath(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = NIGHT; g.stroke(); g.fillStyle = NIGHT; g.fill(); quad(g, [-20, 75, -4, 71, -5, 88, -19, 90], Hero.WHITE); quad(g, [-1, 71, 16, 73, 14, 86, 0, 87], Hero.WHITE); oval(g, 6, 110, 24, 13, HOT); dline(g, [[2, 100, 1], [8, 112, 3.4]], NIGHT);
    // and the hat came last
    wide(1.8, 1.24, 0, Hero.fringe); wide(1.74, 1.02, -22, Hero.paper, 0.05); lines(g, [[[-150, -92, 1], [-120, -80, 4], [-128, -66, 1]], [[-20, -84, 1], [6, -74, 5], [2, -62, 1]], [[-62, -132, 1], [-40, -122, 4], [-44, -110, 1]]], NIGHT);
  }
  let boot = null;
  function bootArt() { if (boot) return boot; boot = { leg: form('-40,-210! 44,-210! 38,-60! -34,-60!', { w: [3, 7] }), foot: form('-40,-70! 40,-70! 44,-10 60,24 122,34 150,60 152,86! -46,86! -48,20', { w: [3, 9], shade: 0.8 }), sole: blot('-52,80! 158,80! 156,104! 40,104! 36,96! 4,96! 0,106! -50,106!'), sh: shade('10,-80! 60,-80! 60,10 90,40 160,50! 160,90! -20,90! 20,60 26,10'), hi: brush('-30,-54,2 -37,0,9 -30,54,2') }; return boot; }

  /* the evening behind the school: the dark comes down from above, and the grass grows over both edges of the road */
  const dusk = (c, l, r, h) => { const w = r - l, o = { see: [l, 0, r, h], len: [16, h * 0.11], w: 13 }, x = (k) => l + w * k; comb(c, [l - 20, -20, r + 20, -20, r + 20, h * 0.13, x(0.86), h * 0.085, x(0.62), h * 0.05, x(0.4), h * 0.058, x(0.17), h * 0.1, l - 20, h * 0.17], o); };
  const dusk2 = (c, X, up) => K.dark(c, [-X - 20, -up - 20, X + 20, -up - 20, X + 20, -up * 0.72, X * 0.7, -up * 0.84, X * 0.2, -up * 0.9, -X * 0.24, -up * 0.91, -X * 0.66, -up * 0.83, -X - 20, -up * 0.7], { see: [-X, -up, X, 0], len: [14, up * 0.13], w: 12 });
  const grass = (c, a, b, ink) => [[a, -1], [b, 1]].forEach(([[x0, y0, x1, y1], s]) => { const at = (k, d = 0) => [lerp(x0, x1, k) + s * d, lerp(y0, y1, k)], q = [...at(0.03, 1), ...at(0.3, -1), ...at(0.62, 2), ...at(1, -2), ...at(1, 60), ...at(0.03, 60)]; comb(c, q, { see: [Math.min(x0, x1) - 8, y0, Math.max(x0, x1) + 8, y1 - 2], len: [3, 20], w: 7, ink }); });
  Cine.expelled = function (run) {
    const at = cue(), dur = 4.2; let bg, bits, foe = null, L, soon = []; const jobs = () => { const k = unit() * Stage.view.dpr; FLAT.era = Stage.epoch; return [() => FLAT.fly(L.k), bootArt, ...[0, 1, 2].map((i) => () => FLAT.job(i, k * L.fs))]; }; const land = 1.02, stamp = 2.0;
    if (run && run.duel && run.duel.foe) foe = run.duel.foe; const R = BT.Rules, sub = foe && R && R.SUBJECTS && R.SUBJECTS[foe.subject];
    const who = foe && foe.name ? foe.name : sub ? (foe && foe.boss ? sub.boss : sub.student) : '', what = sub ? sub.title : '';
    const line = who && what ? `by ${who}, period ${Math.min(run.period || 1, 99)}, ${what === 'Lunch' || what.startsWith('The ') ? what : what + ' class'}` : 'for tic-tac-toe';
    /* the last word. Homework comes back tomorrow; otherwise whoever threw you out would not mind doing it again */
    const last = (() => { try { return (BT.UI && BT.UI.deathLine && BT.UI.deathLine(run)) || (run && !run.daily && R.line && R.line(run, 'rematch')); } catch (e) { return null; } })() || (run && run.daily ? 'Same time tomorrow?' : 'Well? Sit down.'), spoken = !(run && run.daily && !run.practice) && who;
    const plan = () => {
      const v = Stage.view, U = unit(), h = v.H / U; if (!v.side) return { h, k: U * v.dpr * 0.78, z: clamp(h / 700, 0.95, 1.22), G: h * 0.63, X: 300, sx: 0, fx: 0, fy: h * 0.4, fs: 0.82, mid: h * 0.43, arc: h * 0.26, slide: Math.min(h * 0.34, h * 0.6 - 222), px: 0, py: h * 0.3, ps: 1 };
      /* across: school, stamp and last word on the left, and you fly over to the right half of the glass. sx: the door, fx, fy, fs: where you land, and how large. px, py, ps: the stamp */
      const { X, l, r } = span(), m = Math.min(1, X / 400), G = h * 0.74, z = G * 0.93 / 290, fs = h / 610 * m, fy = Math.max(h * 0.49, 292 * fs + 6), ps = Math.min(1.16, (r - l) / 700); return { h, k: U * v.dpr * 0.95 * fs, z, G, X, sx: Math.max(-X * 0.46, l + 196 * z), fx: Math.min(X * 0.45, r - 214 * fs), fy, fs, mid: fy, arc: h * 0.2, slide: Math.max(0, h - fy - 146 * fs) * 0.62, px: Math.max(-X * 0.48, l + 186 * ps), py: h * 0.36, ps };
    };
    return Cine.play({
      dur,
      begin() {
        L = plan(); const k = unit() * Stage.view.dpr; bits = print(sheets(20, 91, 0, 0, 620), k); soon = jobs();      // one a frame, while there is hardly anything to see yet
        bg = plate((c) => { L = plan(); if (Stage.view.side) return yard(c); units(c); const G = L.G, sun = [96, G - 190, 120]; sky(c, sun, -300, 0, 300, L.h); oval(c, ...sun, sun[2], SUN); town(c, -230, 230, G + 4, 1.5, 11); cloud(c, -104, G - 236, 250, 30, 3); cloud(c, 150, G - 250, 190, 24, 8); cloud(c, 60, G - 292, 130, 15, 5); cloud(c, -150, G - 300, 120, 13, 6); dusk(c, -200, 200, L.h);
          c.fillStyle = NIGHT; c.fillRect(-300, G, 600, L.h); meadow(c, -200, 200, G + 60, L.h, 21); quad(c, [-46, G + 10, 46, G + 10, 200, L.h + 20, -200, L.h + 20], SUN); K.fall(c, 0, G + 20, 150, (L.h - G) * 0.44, [[1, 0.26], [1.5, 0.34], [2.1, 0.4]], [-202, G + 10, 202, L.h + 20]); for (let i = 1; i < 6; i++) { const y = G + 26 + i * i * 9.6, w = 30 + i * 17; dline(c, [[-w, y, 2], [0, y + 2, 4 + i * 1.4], [w, y, 2]], NIGHT); } grass(c, [-46, G + 10, -200, L.h + 20], [46, G + 10, 200, L.h + 20]);
          c.save(); c.translate(0, G); c.scale(L.z, L.z); Art.school.bake(c); c.restore(); for (const s of [-1, 1]) for (const [x, y, r] of [[92, 14, 32], [140, 10, 40], [196, 16, 46]]) oval(c, s * x, G + y, r, r, NIGHT); });
        sfx('phase_roar', { vol: 0.4 });
      },
      draw(g, t, dt, u) {
        const side = Stage.view.side; if (FLAT.era !== Stage.epoch) { FLAT.free(); soon = jobs(); } if (soon.length) soon.shift()(); if (u > land - 0.1) while (soon.length) soon.shift()(); bg.draw(g); units(g); const G = L.G, z = L.z;
        g.save(); g.translate(L.sx, G); g.scale(z, z); Art.school.flag(g, t, 2); Art.school.live(g, t, { lit: (i, w) => (u < 0.5 && i % 2 ? (Math.sin(u * 22 + i) > 0 ? 1 : 0) : w.on) }); g.restore();
        const jolt = u > 0.42 && u < 0.62 ? Math.sin((u - 0.42) / 0.2 * Math.PI) : 0;
        // someone inside is counting to three
        g.save(); g.translate(L.sx, 0);
        if (u < 0.44) for (let i = 0; i < 3; i++) if (u > 0.06 + i * 0.11) { const a = -2.2 + i * 0.63; dline(g, [[Math.cos(a) * 44 * z, G - 60 * z + Math.sin(a) * 40 * z, 2], [Math.cos(a) * 66 * z, G - 60 * z + Math.sin(a) * 62 * z, 9], [Math.cos(a) * 78 * z, G - 60 * z + Math.sin(a) * 74 * z, 2]], BONE); }
        at('kick', u, 0.42, () => { sfx('door_open'); sfx('hit_l'); Stage.shake(0.5); });
        const bk = clamp((u - 0.4) / 0.1) * (1 - clamp((u - 0.72) / 0.2)); if (bk > 0) { const b = bootArt(); g.save(); g.beginPath(); g.moveTo(-23 * z, G + 8); g.lineTo(-23 * z, G - 46 * z); g.quadraticCurveTo(0, G - 76 * z, 23 * z, G - 46 * z); g.lineTo(23 * z, G + 8); g.lineTo(200, G + 260); g.lineTo(-200, G + 260); g.closePath(); g.clip(); g.translate(-16, G - 34 * z + bk * 26); g.rotate(-0.5); g.scale(0.46 * z * bk, 0.46 * z * bk); b.leg.draw(g, TEAL, NIGHT); b.foot.draw(g, NIGHT, NIGHT); b.hi.fill(g, BONE); b.sole.fill(g, BONE); g.restore(); }
        g.restore();
        // the flight: small, then not small at all
        if (u > 0.44) { g.save(); g.translate(L.sx, G - 40); litter(g, bits, u - 0.44); g.restore(); }
        if (u > 0.44 && u < land) { const p = (u - 0.44) / (land - 0.44), s = lerp(0.5, 5.2 * L.fs, p * p * p), y = lerp(G - 30, L.mid, p) - Math.sin(p * Math.PI) * L.arc, x = Math.sin(p * 5) * 26 * (side ? 0 : 1) + lerp(L.sx, L.fx, p); at('fly', u, 0.46, () => sfx('whoosh')); g.save(); g.translate(x, y); g.rotate(p * p * 11); g.scale(s * 0.16, s * 0.16); if (!FLAT.air) FLAT.fly(L.k); g.drawImage(FLAT.air, AIR[0], AIR[1] + 213, AIR[2], AIR[3]); g.restore(); }
        at('land', u, land, () => { sfx('hit_xl'); Stage.shake(1); });
        if (u >= land) { const q = u - land, slide = Math.pow(clamp((q - 0.5) / 1.5), 2) * L.slide, f = L.fs, wob = q > 0.5 ? Math.sin(q * 26) * 2 * (1 - clamp((q - 0.5) / 1.2)) : 0, y = L.fy + slide;
          at('squeak', u, land + 0.55, () => sfx('erase', { pitch: 7, vol: 0.7 }));
          if (q < 0.16) { rays(g, L.fx, L.fy, 60, side ? L.X * 2.4 : 700, 14, 0.07, 0.3, BONE); }
          const skid = []; for (const [x, w, y0] of [[-172, 15, 30], [176, 14, 4], [-92, 22, -20], [96, 19, -10], [-26, 11, -40]]) if (slide > 4) skid.push([[L.fx + x * f + 3, L.fy + y0 * f, 0.6], [L.fx + x * f + wob, lerp(L.fy + y0 * f, y, 0.5), w * f * 0.55], [L.fx + x * f, y, w * f]]); if (skid.length) lines(g, skid, BONE);
          g.save(); g.translate(L.fx + wob, y); g.rotate(-0.07 + slide * 0.0004); splat(g, t, q, f); g.restore();
          if (q < 0.1) { g.save(); const c = q / 0.1; g.lineWidth = 16 * (1 - c); g.strokeStyle = NIGHT; g.beginPath(); g.ellipse(L.fx, L.fy, 120 * f + 260 * c, 110 * f + 260 * c, 0, 0, TAU); g.stroke(); g.restore(); } }
        at('stamp', u, stamp + 0.1, () => { sfx('stamp'); sfx('death'); Stage.shake(0.8); });
        if (u > stamp) { const q = clamp((u - stamp) / 0.11), s = lerp(3.2, 1, q * q); if (q > 0.2) { g.save(); g.translate(L.px, L.py); g.rotate(-0.13); g.scale(s * L.ps, s * L.ps); quad(g, [-174, -52, 172, -58, 178, 50, -170, 56], NIGHT); quad(g, [-166, -45, 165, -50, 170, 43, -163, 48], HOT); quad(g, [-158, -38, 158, -43, 162, 36, -155, 41], NIGHT); quad(g, [-153, -33, 153, -38, 157, 31, -150, 36], HOT); word(g, 'EXPELLED', 0, 1, Math.min(56, 56 * 286 / BT.Type.width('EXPELLED', 56)), BONE); g.restore(); } }
        if (u > stamp + 0.35) { const e = outCubic(clamp((u - stamp - 0.35) / 0.25)); g.save(); g.translate(L.px + (side ? 10 : 0), L.py + 78 * L.ps + (1 - e) * 20); g.rotate(-0.13); g.globalAlpha = e; g.font = '21px Pencil'; const w = Math.min(340, g.measureText(line).width) / 2 + 14; quad(g, [-w, -17, w + 3, -19, w, 17, -w - 2, 18], NIGHT); K.wrap(g, line, 0, -9, 360, w > 176 ? 17 : 21, BONE, { align: 'center' }); g.restore(); }
        if (u > stamp + 0.75) {
          const z = Math.min(25, 25 * 322 / BT.Type.width(last, 25)), w = Math.max(148, BT.Type.width(last, z) / 2 + 18); g.globalAlpha = clamp((u - stamp - 0.75) / 0.2); g.save(); g.translate(side ? Math.max(L.px, span().l + w + 8) : 0, L.h - (side ? 36 : 48)); g.rotate(0.02); quad(g, [-w - 2, -24, w, -27, w + 5, 22, -w + 2, 25], NIGHT); word(g, last, 0, 0, z, BONE);
          if (spoken) { g.font = '17px Pencil'; const n = g.measureText(who).width; quad(g, [-w + 6, -45, -w + n + 24, -47, -w + n + 27, -22, -w + 6, -20], NIGHT); g.fillStyle = SUN; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(who, -w + 15, -29); }
          g.restore(); g.globalAlpha = 1;
        }
        if (u < 0.1) { Stage.screen(g); g.fillStyle = NIGHT; const k = 1 - u / 0.1; g.fillRect(0, 0, Stage.view.W, Stage.view.H * k); }
      },
      end() { bg.free(); FLAT.free(); I.drop(bits.pic); },
    });
    /* the same evening for a wide glass: the school on the left, the sun behind the place where you are going to land, and the road from the door comes all the way down to there */
    function yard(c) {
      const { h, G, X, z, sx, fx } = L; units(c); const sun = [fx + 20, G - 150, h * 0.34]; sky(c, sun, -X - 4, 0, X + 4, h); oval(c, ...sun, sun[2], SUN); town(c, sx + 180 * z, X + 20, G + 4, 1.5, 11); town(c, -X - 20, sx - 150 * z, G + 4, 1.5, 12); cloud(c, lerp(-X, sx, 0.34), G - 226 * z, X * 0.5, 28, 3); cloud(c, fx - 150, G - 236, 230, 28, 4); cloud(c, fx + 190, G - 196, 260, 30, 8); cloud(c, fx + 60, G - 290, 170, 16, 5); dusk(c, -X, X, h);
      for (let i = 0, x = sx + 205 * z; x < X + 60; i++) { const w = 34 + 22 * Math.abs(noise1(i * 1.7, 5)); oval(c, x, G + 14, w, w * 0.92, NIGHT); x += w * 1.25; } c.fillStyle = NIGHT; c.fillRect(-X - 4, G, X * 2 + 8, h); meadow(c, -X, X, G + 40, h, 21);
      const a = [sx - 46 * z, sx + 46 * z], b = [-X * 0.94, fx + X * 0.24], y0 = G + 14 * z, at = (k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; quad(c, [a[0], y0, a[1], y0, b[1], h + 4, b[0], h + 4], SUN); c.save(); c.beginPath(); c.moveTo(a[0], y0); c.lineTo(a[1], y0); c.lineTo(b[1], h + 4); c.lineTo(b[0], h + 4); c.clip(); K.fall(c, sx, y0, X * 0.44, (h - y0) * 0.5, [[1, 0.24], [1.6, 0.34], [2.3, 0.4]], [-X - 4, y0, X + 4, h + 4]); c.restore();
      for (let i = 1; i < 6; i++) { const k = 0.05 + i * i * 0.035, [l, r] = at(k), y = lerp(y0, h + 4, k), e = (r - l) * 0.13; dline(c, [[l + e, y, 1.6], [(l + r) / 2, y + 1.6, 3 + i * 1.1], [r - e, y, 1.6]], NIGHT); } grass(c, [a[0], y0, b[0], h + 4], [a[1], y0, b[1], h + 4]);
      c.save(); c.translate(sx, G); c.scale(z, z); Art.school.bake(c); c.restore(); for (const s of [-1, 1]) for (const [x, y, r] of [[92, 14, 26], [140, 10, 34], [196, 16, 40]]) oval(c, sx + s * x * z, G + y, r, r * 0.9, NIGHT);
    }
  };

  // ============================================================ the last bell
  let B = null;
  function bellArt() {
    if (B) return B; B = {}; B.box = form('-30,120! 34,120! 40,196! -36,196!', { w: [3, 8] });
    const leaf = () => (g) => { g.translate(0, 230); cut(g, form('-98,0! -98,-460! 98,-460! 98,0!', { w: [3, 7], shade: 0.7 }), TEAL, (g) => { shade('59,-470! 110,-470! 110,10! 57,10! 60,-230', { len: [8, 28], w: 9 }).fill(g, NIGHT); quad(g, [-90, -470, -84, -470, -84, 10, -90, 10], BONE); }); for (const [y, h] of [[-400, 160], [-150, 100]]) form(`-58,${y}! 58,${y}! 58,${y + h}! -58,${y + h}!`, { w: [3, 7] }).draw(g, y < -300 ? SUN : TEAL, NIGHT); quad(g, [-4, -400, 4, -400, 4, -240, -4, -240], NIGHT); quad(g, [-58, -324, 58, -324, 58, -317, -58, -317], NIGHT); form('-84,-206! 84,-206! 84,-188! -84,-188!', { w: [2, 6] }).draw(g, BONE, NIGHT); };
    B.door = [0, 1].map((i) => K.cutout(210, 470, leaf(i), 2 * (Stage.view.side ? unit() * 0.8 : Stage.view.W / 390) * Math.min(1.4, Stage.view.dpr) / 1.4, 1));
    { const a = (r) => Array.from({ length: 13 }, (_, i) => { const q = lerp(-0.75, 2.3, i / 12); return `${(Math.cos(q) * r).toFixed(1)},${(Math.sin(q) * r).toFixed(1)}`; }).join(' '); B.ring = merge(feather(a(119), { n: 62, len: [9, 44], w: 8, dir: -2.4, flat: 1 }), hatch('30,104! 78,80! 108,30! 88,10! 56,56! 16,84!', { a: -2.4, s: 8, w: 2.4, fray: 9 })); }        // light from the upper left, and it gives up stroke by stroke
    return B;
  }
  /* ---- everybody you beat today, cut out of paper: their own drawing, and whatever you drew on it. Laughing, and then not */
  /* How far the scissors go: left, top, right, bottom. Hats, hair and hands are all on it, whoever has a lot of them has a larger sheet. What really has no end is cut: a body at the foot, Norm's shelf, the ceiling Newton hangs from */
  const CARD = [-312, -440, 316, 30], SHEET = { gym: [-300, -570, 262, 30], myth: [-300, -545, 296, 30], history: [-306, -505, 304, 30], geography: [-300, -566, 334, 30], music: [-408, -568, 314, 30], biology: [-284, -482, 318, 30], chemistry: [-304, -470, 304, 30], principal: [-292, -430, 294, 28], physics: [-236, -484, 302, 64], literature: [-428, -458, 274, 30] };
  const cardOf = (id) => SHEET[id] || CARD, boxOf = (id) => { const [a, b, c, d] = cardOf(id); return [a - 18, b - 18, c - a + 36, d - b + 32]; };      // with room for the border of paper
  let album = null;
  /* (what was at the bottom of it all was never anybody's classmate) */
  function classOf(run) {
    const list = ((run && run.beaten) || []).filter((id) => BT.Scenes && BT.Scenes[id]), boss = list.includes('principal') ? ['principal'] : [], last = [...new Set(list.filter((id) => id !== 'principal' && id !== 'corruption'))].slice(-4), wide = (id) => cardOf(id)[0] < -400, at = Stage.view.side ? 2 : 3, near = last.filter((id) => !wide(id));
    const kids = near.slice(0, at).concat(last.filter(wide).sort((a, b) => cardOf(a)[1] - cardOf(b)[1]), near.slice(at));      // whoever needs a lot of room on the left stands where only you are, and neither at the edge of the window nor in front of a face
    const D = BT.Doodles, seed = U32((run && run.seed) || 0); return kids.concat(boss).map((id, i) => ({ id, pics: [], box: boxOf(id), doodles: (run && run.wore && run.wore[id]) || (D && D.ORDER ? D.ORDER.slice(0, 2 + (seed + i * 5) % 3).map((k, j) => ({ k, seed: (seed + i * 77 + j * 31) >>> 0 })) : []) }));
  }
  /* who wore what, for the picture at the end of the day. It goes into the run, which is saved a moment later */
  function remember(run, id) { (run.wore = run.wore || {})[id] = K.wear.list.map((d) => ({ k: d.k, seed: d.seed })); }
  const U32 = (s) => (typeof s === 'number' ? s >>> 0 : [...String(s)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7));
  /* the pictures still to be taken, one job each. A scene that is open already is only borrowed. first: 0 they laugh, 1 they have seen it already */
  function shots(A, first = 0) {
    const jobs = []; for (const c of A.list) {
      const S = BT.Scenes[c.id], look = () => S.student(canvas(2, 2).getContext('2d'), 5, state('idle', 0)); let mine = false, up = false;
      const quiet = (fn) => { const q = I.queue, h = I.haste, l = I.later, b = I.boil; I.queue = Object.assign([], { born: [] }); I.haste = []; I.later = null; try { return fn(); } finally { I.queue = q; I.haste = h; I.later = l; I.boil = b; } };
      const wake = () => { if (up || A !== album) return; up = true; quiet(() => { try { look(); } catch (e) { mine = true; A.shut = () => { A.shut = null; try { S.free(); } catch (e2) { /* it was gone already */ } }; S.build(); } }); };
      const one = (n) => () => { if (A !== album || c.pics[n]) return; wake(); quiet(() => { try { c.pics[n] = shoot(c, S, n, A.k); } catch (e) { c.pics[n] = c.pics[n % 2] || c.pics[0]; if (!c.pics[n]) c.gone = true; } }); };
      jobs.push(wake, () => { if (mine && A === album) quiet(() => { try { look(); } catch (e) { c.gone = true; } }); }, ...[0, 1, 2, 3].map((n) => one(n ^ first)), () => { if (mine && A.shut) A.shut(); });
    }
    return jobs;
  }
  const state = (mood, moodT) => ({ mood, moodT, yes: 1, enraged: 0, hp: 1, hurt: 0, talk: 0, look: mood === 'dread' ? { x: 0, y: -900 } : { x: 0, y: 260 }, lift: 0, beat: 0, calm: false });
  function shoot(c, S, n, k) {
    const [x, y, w, h] = c.box, [x0, y0, x1, y1] = cardOf(c.id), a = canvas(w * k, h * k), g = a.getContext('2d'), mood = n % 2 ? 'dread' : 'roar', D = BT.Doodles, keep = D && D.list; I.boil = n >> 1; if (D) D.list = c.doodles;
    try {
      const set = () => { g.setTransform(k, 0, 0, k, -x * k, -y * k); }; set(); g.save(); S.student(g, 5, state(mood, 0)); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.width, a.height); set();      // a pose begins where the last one ended: once to get there, once for the picture
      blot(`${x0 + 5},${y0 + 5}! ${x1 - 4},${y0}! ${x1},${y1 - 5}! ${x0},${y1}!`).clip(g); S.student(g, 5, state(mood, n % 2 ? 0.42 : 1.3));
    } finally { if (D) D.list = keep; }
    return sticker(a, 9 * k);
  }
  /* cut out with a border of paper, r pixels wide. The picture itself is used up */
  function sticker(a, r) { const b = canvas(a.width, a.height), q = b.getContext('2d'); for (let i = 0; i < 16; i++) q.drawImage(a, Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r); q.globalCompositeOperation = 'source-in'; q.fillStyle = BONE; q.fillRect(0, 0, b.width, b.height); q.globalCompositeOperation = 'source-over'; q.drawImage(a, 0, 0); I.drop(a); return b; }
  const develop = () => { if (!album) return; if (album.shut) album.shut(); album.list.forEach((c) => I.drop(...c.pics)); I.drop(...Object.values(album.me).flat()); album = null; };
  /* the class of this run. The pictures are worked off one a frame, or whenever there is time */
  function picture(run, first) { const key = U32((run && run.seed) || 0) + '/' + ((run && run.beaten) || []).join(); if (album && album.key === key && album.epoch === Stage.epoch) return album; develop(); const v = Stage.view; album = { key, epoch: Stage.epoch, list: classOf(run), k: 0.46 * unit() * v.dpr, me: { arm: [], body: [], head: [], hat: [], back: [], behind: [] } }; const mine = portrait(album, unit() * v.dpr); album.jobs = mine[0].concat(shots(album, first), mine[1]); return album; }      // one of everything you are made of comes first: no part of you is painted while you turn round
  function ahead(run) { if (!I.haste) return; const A = picture(run), next = () => { if (A !== album || !A.jobs.length) return null; A.jobs.shift()(); return [next]; }; I.haste.push(next); }

  // ---- you
  /* The kid of BT.Hero in pictures, in Hero's own measure: [x, y, w, h], what is on it, how many inkings, has it a border. The eyes and the grin are alive */
  const BIG = 1.72, HALF = {
    arm: [8, -416, 194, 356, (g) => Hero.arm(g), 3, 1], body: [-134, -208, 234, 220, (g) => Hero.body(g), 3, 1], head: [-136, -440, 272, 268, (g) => { Hero.head(g); Hero.hat(g); }, 3, 1], hat: [-126, -436, 252, 194, (g) => Hero.hat(g), 3, 0],
    back: [-104, -208, 236, 220, (g) => Hero.back(g), 1, 1], behind: [-136, -440, 272, 268, (g) => Hero.behind(g), 1, 1] };
  function pose(what, i, k) { const [x, y, w, h, paint, , rim] = HALF[what], c = canvas(w * k, h * k), g = c.getContext('2d'), keep = I.boil; g.setTransform(k, 0, 0, k, -x * k, -y * k); I.boil = i; paint(g); I.boil = keep; return rim ? sticker(c, 5.2 * k) : c; }
  const portrait = (A, k) => [0, 1].map((later) => Object.keys(HALF).flatMap((what) => Array.from({ length: HALF[what][5] }, (_, i) => () => { if (A === album && !A.me[what][i]) A.me[what][i] = pose(what, i, k * BIG * 0.66); }).filter((_, i) => !i === !later)));
  function worn(g, what) { const [x, y, w, h, paint, n] = HALF[what], P = album && album.me[what], c = P && (P[I.boil % n] || P[0]); if (c) g.drawImage(c, x, y, w, h); else paint(g); }
  /* 0,0 between the eyes, the face 250 wide. o: turn 0 your back .. 1 your face, look, blink, brow, wide (a bigger grin), sweat, arm 0..1 the pen goes up */
  function me(g, t, o) {
    const a = (1 - o.turn) * Math.PI, c = Math.cos(a), front = c > 0, sx = Math.max(0.06, Math.abs(c)), wild = 0.03 * Math.sin(t * 1.7);
    g.save(); g.scale(BIG, BIG); g.translate(0, 243); g.save(); g.scale(lerp(1, sx, 0.35), 1); if (front && o.arm > 0) raised(g, t, o.arm); worn(g, front ? 'body' : 'back'); g.restore();
    g.translate(0, (o.bob || 0) / BIG - 200); g.rotate((o.tilt || 0) + wild); g.scale(sx, 1); g.translate(0, 200); worn(g, front ? 'head' : 'behind'); if (!front) { g.restore(); return; }
    Hero.look(g, o); Hero.grin(g, o.wide || 0); worn(g, 'hat');
    if (o.brow > 0.5) lines(g, [[[-50, -266 - o.brow, 1], [-28, -275 - o.brow, 6], [-8, -266 - o.brow, 1.4]], [[12, -268 - o.brow, 1.4], [34, -278 - o.brow, 6], [54, -266 - o.brow, 1]]], NIGHT);
    if (o.sweat > 0) for (const [x, y, r, d] of [[84, -262, 6.6, 0], [94, -240, 4.8, 0.4]]) { const q = clamp(o.sweat * 1.5 - d); if (q > 0) BT.Figure.drop(g, x + q * 4, y + q * 7 + (t * 8 + d * 12) % 8, r * q, Math.PI * 0.42, BONE, NIGHT); }
    g.restore();
  }
  /* the pen that did all this, swung up from below like a flag, and the ink that runs out of it */
  function raised(g, t, k) {
    const [x, y] = Hero.SHOULDER, [tx, ty] = Hero.TIP, d = (t * 0.7) % 1; g.save(); g.translate(x, y); g.rotate((1 - outBack(clamp(k))) * 1.9 + Math.sin(t * 3.1) * 0.03); g.translate(-x, -y); worn(g, 'arm');
    oval(g, tx, ty + 1, 3.4, 4.4, BLUE); dline(g, [[tx, ty + 1, 4.4], [tx + 4, ty + 12 + d * 5, 3.8], [tx + 4.4, ty + 20 + d * 9, 5.4]], BLUE); g.restore();
  }

  Cine.victory = function (run) {
    const happy = !!(run && run.cleaned), seen = cue(), OPEN = 0.98, TURN = 2.34, WAKE = 3.2, FULL = 4.7; let bits, more, slow, all, view = null, hall = null, jump = -1, lost = false, A = picture(run); const at = (k, u, w, fn) => seen(k, u, w, () => { if (jump < 0 || w > FULL - 0.01) fn(); });      // somebody who jumps to the end does not want to hear all of it at once
    const scene = {
      begin() { bellArt();
        // the wall it hangs on, a hallway at night: lockers as far as the red of it reaches
        hall = plate((c) => { const h = units(c), v = Stage.view, { X, l } = v.side ? span() : { X: 200, l: -200 }, z = v.side ? h / 480 : 1, x = v.side ? Math.max(-X * 0.46, l + 150 * z) : 0, y = h * (v.side ? 0.44 : 0.42); c.fillStyle = TEAL; c.fillRect(-X - 4, 0, X * 2 + 8, h);
          for (let q = -Math.ceil(X / 64); q * 64 < X + 64; q++) { const a = q * 64 + 32; quad(c, [a - 2, 0, a + 2, 0, a + 2, h, a - 2, h], '#0a4f56'); for (const b of [0.1, 0.125, 0.15]) quad(c, [a + 14, h * b, a + 50, h * b, a + 50, h * b + 6, a + 14, h * b + 6], '#0a4f56'); quad(c, [a + 48, h * 0.55, a + 54, h * 0.55, a + 54, h * 0.55 + 22, a + 48, h * 0.55 + 22], '#0a4f56'); }
          K.fall(c, x, y, 172 * z, 190 * z, [[1, 0.24], [1.4, 0.34], [1.9, 0.42], [2.6, 0.5]], [-X - 4, 0, X + 4, h]); }); bits = sheets(34, 17, 0, 0, 760); more = sheets(16, 29, 0, 0, 520, 0.35); slow = [0, 1, 2].map((m) => ({ s: 13, m })); all = print(bits.concat(more, slow), unit() * Stage.view.dpr); for (const q of [bits, more, slow]) q.src = all; },
      /* a tap hurries, a second one shows the finished picture, and that stays until you tap it away */
      tapped() { if (scene.u >= FULL) { scene.done(); return true; } if (!scene.rush) return false; jump = scene.u; scene.u = FULL; return true; },
      get still() { return scene.u >= FULL; },
      draw(g, t, dt, u) {
        const h = units(g), cy = h * 0.42, side = Stage.view.side, { X } = side ? span() : { X: 296 }; if (u >= FULL) scene.rush = 0; if (A.epoch !== Stage.epoch) { A.jobs.length = 0; lost = true; A = picture(run, u > WAKE && !happy ? 1 : 0); }      // all pictures of you and of them are taken again. You are painted meanwhile, and they step up one after the other: nobody waits for the last one before an empty glass
        if (lost ? A.jobs.length : A.jobs.length && (u < 1.8 || u > TURN + 0.5)) A.jobs.shift()(); if (u > OPEN + 0.3 && !lost) while (A.jobs.length && A.list.some((c) => !c.pics[0] && !c.gone)) A.jobs.shift()();
        if (u > 0.1 && u < OPEN) { const V = outside(side ? broad(h) : tall(h), h); if (V.soon.length) V.soon.shift()(); }
        at('ring', u, 0.04, () => { sfx('bell_ring'); Stage.shake(0.35); });
        if (u < 0.76 && side) ringing(g, u, h);
        else if (u < 0.76) {                                       // ---- the bell
          hall.draw(g); units(g); const j = Math.sin(u * 95) * 5, p = u % 0.3 / 0.3; rays(g, 0, cy, 130, 700, 9, 0.12, u * 0.8, NIGHT); g.save(); g.translate(0, cy);
          for (let i = 0; i < 3; i++) { const r = 138 + (i + p) * 62; for (const s of [-1, 1]) { const q = []; for (let k = 0; k < 7; k++) { const a = (s < 0 ? Math.PI : 0) + (k / 6 - 0.5) * 1.1; q.push([Math.cos(a) * r, Math.sin(a) * r, 9 * Math.sin((k + 0.4) / 6.8 * Math.PI) * (1 - i * 0.24)]); } dline(g, q, SUN); } }
          gong(g, u, j); g.restore();
          if (u > 0.18) { const w = clamp((u - 0.18) / 0.12), s = lerp(2, 1, outCubic(w)); g.save(); g.translate(0, h * 0.8); g.rotate(-0.05); g.scale(s, s); word(g, "Time's up", 0, 0, 58, BONE); g.restore(); }
        } else if (side) evening(g, t, dt, u, h); else sunset(g, t, dt, u, h);
        if (u < 0.08) { g.fillStyle = NIGHT; g.fillRect(-X - 4, 0, X * 2 + 8, h * (1 - u / 0.08)); }
      },
      end() { if (B) { B.door.forEach((d) => d.free()); B = null; } if (view) view.free(); hall.free(); A.jobs.length = 0; if (A.shut) A.shut(); develop(); I.drop(all.pic); },
    };
    return Cine.play(scene);
    /* What stands outside: a sky and a land as large as the glass, painted once while the bell rings, one a frame (soon), and then only put down. The sun comes closer and turns, so it is drawn between the two: what it
       goes down behind (low) is there a second time, a strip of hills and not more. Another glass, or the phone turned, or its pictures lost: all over again.
       p: {hor how far down the horizon is, X half as wide as it has to be, k how large everything stands, sun [x, y above the horizon], road [[left, right] up there, [left, right] down here]} */
    function outside(p, h) { const LAND = happy ? '#0b5258' : NIGHT;
      const key = [Stage.canvas.width, Stage.canvas.height, Stage.epoch].join(); if (view && view.key === key) return view; if (view) view.free();
      const { X, hor, k, sun: [sx, sy], road: [a, b] } = p, W = Stage.canvas.width, H = Stage.canvas.height, px = unit() * Stage.view.dpr, y0 = Math.floor((hor - 50) * px), cv = canvas(W, H), up = hor + 4, down = h - hor + 6, put = (c, y = 0) => { const g = c.getContext('2d'); g.setTransform(px, 0, 0, px, W / 2, hor * px - y); return g; };
      const V = (view = { key, cv, y0, low: null, free() { I.drop(V.cv, V.low); view = null; }, soon: [
        () => { const c = put(cv), z = k * 154; sky(c, [sx, sy * k, z * 1.1], -X, -up, X, 8, happy); for (const [x, y, w, n, sd] of [[-196, -96, 210, 22, 3], [206, -40, 220, 24, 8], [150, -176, 130, 13, 5], [-236, -10, 150, 16, 6]]) cloud(c, sx + x * k, (sy + y) * k, w * k, n * k * (happy ? 1.5 : 1), sd, happy); town(c, -X, X, 6, 1.15 * k, 11, [sx - 96 * k, sx + 96 * k], happy); if (!happy) dusk2(c, X, up); },
        () => { const land = canvas(W, H - y0), c = put(land, y0), n = Math.ceil(X / 46), mid = (a[0] + a[1]) / 2, q = [-X - 20, 30]; for (let i = -n; i <= n; i++) { const x = i * 46 + 9 * noise1(i * 2.3, 8), near = clamp(Math.abs(x - mid) / 90); q.push(x, (i % 2 ? -12 - 26 * Math.abs(noise1(i * 1.1, 3)) : 2 - 8 * Math.abs(noise1(i, 4))) * (0.35 + 0.65 * near) - 4); }
          q.push(X + 20, 30); K.dark(c, q, { see: [-X, -58, X, 20], len: [3, 13], w: 6, ink: LAND }); quad(c, [-X, 12, X, 12, X, down, -X, down], LAND); meadow(c, -X, X, 26, down, 21);
          c.save(); c.beginPath(); c.moveTo(a[0], 4); c.lineTo(a[1], 4); c.lineTo(b[1], down); c.lineTo(b[0], down); c.clip(); c.fillStyle = SUN; c.fillRect(-X, 0, X * 2, down); K.fall(c, mid, 0, X * 0.8, down * 0.36, happy ? [[1, 0.1], [1.7, 0.12], [2.4, 0.14]] : [[1, 0.2], [1.7, 0.3], [2.4, 0.36]], [-X, 0, X, down]); c.restore();
          lines(c, [1, 2, 3, 4, 5].map((i) => { const q = 0.03 + i * i * 0.036, l = lerp(a[0], b[0], q), r = lerp(a[1], b[1], q), y = lerp(4, down, q), e = (r - l) * 0.12; return [[l + e, y, 1.6], [(l + r) / 2, y + 1.6, 2.6 + i], [r - e, y, 1.6]]; }), NIGHT); grass(c, [a[0], 4, b[0], down], [a[1], 4, b[1], down], LAND);
          const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(land, 0, y0); V.low = canvas(W, Math.ceil(130 * px)); V.low.getContext('2d').drawImage(land, 0, 0); I.drop(land); },
      ] }); return V;
    }
    /* all of it, in the order in which it stands there. zoom: how close the sun has come, wake: how far it is after WAKE. Somebody comes up in front of the sun then, or the sun only gets a little brighter */
    function scenery(g, p, h, zoom, t, u, wake) {
      const V = outside(p, h), [sx, sy] = p.sun, m = g.getTransform(), joy = happy ? wake : 0, z = (146 + joy * 8) / 154; while (V.soon.length) V.soon.shift()(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.cv, 0, 0); g.setTransform(m);
      g.save(); g.translate(sx, p.hor); g.scale(p.k * zoom, p.k * zoom); spikes(g, 0, sy, 140, 296 + joy * 40, 22, 0.1, u * 0.12, SUN); g.save(); g.translate(0, sy); g.scale(z, z); oval(g, 3, 4, 158, 158, NIGHT); oval(g, 0, 0, 154, 154, SUN); for (const [f, col] of DARKER) { g.fillStyle = col; g.fill(f); } g.restore(); if (wake > 0 && !happy) loom(g, t, u - WAKE); g.restore();
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.low, 0, V.y0); g.setTransform(m);
    }
    function tall(h) { const k = clamp(h / 844, 0.8, 1.08), hor = h * 0.475; return { hor, X: 200, k, sun: [0, -118], road: [[-30, 30], [-250, 250]] }; }
    function broad(h) { const { X, r } = span(), k = h / 500, hor = h * 0.6, sx = Math.min(X * 0.42, r - 170 * k); return { hor, X: X + 6, k, sun: [sx, -122], road: [[sx - 26, sx + 26], [-X * 0.86, X * 0.62]] }; }
    /* the bell itself, 0,0 in its middle */
    function gong(g, u, j) {
      B.box.draw(g, NIGHT, NIGHT); g.save(); g.translate(j, Math.cos(u * 88) * 3); oval(g, 4, 5, 124, 124, NIGHT); g.save(); g.beginPath(); g.arc(0, 0, 117, 0, TAU); g.clip(); oval(g, -26, -20, 124, 124, HOT); B.ring.fill(g, NIGHT); g.restore(); dline(g, [[-96, -14, 1], [-76, -64, 16], [-26, -96, 1]], BONE); oval(g, 1, 1, 31, 31, NIGHT); oval(g, 0, 0, 24, 24, SUN); g.restore();
      const kn = Math.abs(Math.sin(u * 48)); dline(g, [[2, 190, 8], [70 + kn * 14, 172, 7], [126 + kn * 22, 112, 6]], NIGHT); oval(g, 120 + kn * 22, 100, 21, 21, NIGHT); oval(g, 119 + kn * 22, 99, 16, 16, BONE);
    }
    /* across: it hangs on the left, and says it to the right of itself */
    function ringing(g, u, h) {
      const { X, l, r } = span(), z = h / 480, x = Math.max(-X * 0.46, l + 150 * z), y = h * 0.44, j = Math.sin(u * 95) * 5, p = u % 0.3 / 0.3; hall.draw(g); units(g); rays(g, x, y, 130 * z, X * 2.6, 11, 0.1, u * 0.8, NIGHT); g.save(); g.translate(x, y); g.scale(z, z);
      for (let i = 0; i < 3; i++) { const R = 138 + (i + p) * 34; for (const s of [-1, 1]) { const q = []; for (let k = 0; k < 7; k++) { const a = (s < 0 ? Math.PI : 0) + (k / 6 - 0.5) * 1.1; q.push([Math.cos(a) * R, Math.sin(a) * R, 9 * Math.sin((k + 0.4) / 6.8 * Math.PI) * (1 - i * 0.24)]); } dline(g, q, SUN); } }
      gong(g, u, j); g.restore();
      if (u > 0.18) { const w = clamp((u - 0.18) / 0.12), s = lerp(2, 1, outCubic(w)), a = x + 236 * z, b = r - 16, q = Math.min(130, 100 * (b - a) / BT.Type.width("Time's up", 100)); g.save(); g.translate(b - (b - a) / 2 * s, h * 0.5); g.rotate(-0.05); g.scale(s, s); word(g, "Time's up", 0, 0, q, BONE); g.restore(); }
    }
    /* The same evening on a wide glass. The sun goes down on the right, where everybody can see its face; you stand on the left and fill the height; your class is strung out between you and the edge; the good news hangs over you and the other news stands under them */
    function evening(g, t, dt, u, h) {
      const { X, l, r } = span(), k = h / 500, o = clamp((u - OPEN) / 0.3), a = outBack(o) * 1.28, wake = clamp((u - WAKE) / 0.16), hor = h * 0.6, zoom = 1 + smooth(OPEN, 3, u) * 0.1, calm = Stage.calm, beat = calm ? 0 : K.beat(t).hit, sx = Math.min(X * 0.42, r - 170 * k), kx = Math.max(-X * 0.5, l + 142 * k);
      at('open', u, OPEN, () => { sfx('door_open'); sfx('win_boss'); Stage.shake(0.8); }); stirs(u);
      // ---- outside
      scenery(g, broad(h), h, zoom, t, u, wake);
      if (o > 0) { g.save(); g.translate(0, h * 0.86); g.scale(k, k); g.save(); g.scale(1.2, 0.92); litter(g, bits, u - OPEN, 1150); litter(g, more, u - OPEN, 1150); g.restore(); if (u > FULL - 1) flutter(g, t, h / k, X / k); g.restore(); }
      // ---- a whole wall of doors. The pair in the middle is yours
      const dz = (h * 0.78) / 460, W = 196, foot = h * 0.92, shut = u < OPEN, push = shut ? Math.max(0, Math.sin((u - 0.76) * 26)) * 0.03 : 0, near = 1 + smooth(OPEN + 0.05, OPEN + 0.9, u) * 1.5;
      if (near < 2.45) {
        g.save(); g.translate(0, hor); g.scale(near, near); g.translate(0, -hor); const hw = Math.min(W * dz * 0.92, X * 0.42), top = foot - 460 * dz, next = hw * 2 + 54 * k, all = [-2, -1, 0, 1, 2].map((i) => i * next).filter((x) => Math.abs(x) - hw < X + 20); g.fillStyle = NIGHT; g.beginPath(); g.rect(-X * 3, -h * 2, X * 6, h * 6); g.rect(-hw, top, hw * 2, foot - top); g.fill('evenodd');
        for (const x of all) { quad(g, [x - hw - 12, top - 12, x + hw + 12, top - 12, x + hw, top, x - hw, top], BONE); quad(g, [x - hw - 12, top - 12, x - hw, top, x - hw, foot, x - hw - 10, foot], BONE); } g.save(); g.translate(0, top - 34 * k); word(g, 'EXIT', 0, 0, 34, SUN); g.restore();
        for (const x of all) for (const s of [-1, 1]) { g.save(); g.translate(x + s * hw / 2, foot); g.scale(hw / W, dz); const cut = B.door[s < 0 ? 0 : 1]; if (x || (shut && push < 0.004)) cut.draw(g, 0, -230); else K.hinge(g, cut, 196, 460, s, Math.max(0.001, shut ? push * 5 : a), false); g.restore(); }
        if (shut) { quad(g, [-2.4, top, 2.4, top, 3 + push * 200, foot, -3 - push * 200, foot], SUN); quad(g, [-hw, foot - 3, hw, foot - 3, hw + 40, foot + 22, -hw - 40, foot + 20], SUN); rays(g, 0, foot - 230 * dz, 20, 90 + push * 3000, 8, 0.03, 0.2, SUN); } g.restore();
      }
      // ---- the class of today
      const order = A.list, n = order.length, A0 = kx + 176 * k, A1 = r - 108 * k, seat = (q, y, z) => [lerp(A0, A1, q), y, z], seats = n >= 5 ? [[l + 111 * k, 0.88, 0.335], seat(1, 0.82, 0.34), seat(0, 0.95, 0.36), seat(0.67, 0.84, 0.35), seat(0.34, 0.815, 0.36)] : [[l + 108 * k, 0.88, 0.345], seat(1, 0.82, 0.36), seat(0.08, 0.93, 0.37), seat(0.56, 0.835, 0.36)], back = (i) => (seats[i] ? seats[i][1] : 0);
      order.map((c, i) => i).filter((i) => seats[i]).sort((i, j) => back(i) - back(j)).forEach((i, turn) => classmate(g, t, u, h, order[i], i, turn, seats[i], k));
      you(g, t, u, { y0: h * (Stage.view.short ? 0.82 : 0.76), y1: h * 0.7, x0: lerp(kx, 0, 0.6), x1: kx, s0: 0.85 * k, s1: 0.6 * k, rise: h, beat });
      // ---- the good news, over you
      if (u > 1.4) { const w = clamp((u - 1.4) / 0.13), s = lerp(2.4, 1, outCubic(w)), wide = Math.min(390, sx - 128 * k - l), x = l + 10 + wide / 2, z = Math.min(76, 62 * (wide - 16) / BT.Type.width("School's out", 62)); at('word', u, 1.5, () => { sfx('stamp'); Stage.shake(0.4); }); g.save(); g.translate(x + wide / 2 * (s - 1), h * 0.02 + z * 0.78 * s); g.rotate(-0.04); g.scale(s, s); say(g, "School's out", z); g.restore(); }
      // ---- the other news, under them, and the wooden hand on it
      if (u > WAKE + 0.95) news(g, u, r - 180, h, 1); if (u > FULL + 0.5 && BT.UI && BT.UI.tutor && BT.UI.tutor.hand) BT.UI.tutor.hand(g, r - 58, h - 46, u - FULL - 0.5);
    }
    function sunset(g, t, dt, u, h) {
      const k = clamp(h / 844, 0.8, 1.08), o = clamp((u - OPEN) / 0.3), a = outBack(o) * 1.28, wake = clamp((u - WAKE) / 0.16), hor = h * 0.475, zoom = 1 + smooth(OPEN, 3, u) * 0.16, calm = Stage.calm, beat = calm ? 0 : K.beat(t).hit;
      at('open', u, OPEN, () => { sfx('door_open'); sfx('win_boss'); Stage.shake(0.8); }); stirs(u);
      // ---- outside
      scenery(g, tall(h), h, zoom, t, u, wake);
      if (o > 0) { g.save(); g.translate(0, h * 0.8); litter(g, bits, u - OPEN, 1150); litter(g, more, u - OPEN, 1150); if (u > FULL - 1) flutter(g, t, h); g.restore(); }
      // ---- the doors, and the dark on this side of them
      const dz = (h * 0.76) / 460, W = 196, foot = h * 0.86; const shut = u < OPEN, push = shut ? Math.max(0, Math.sin((u - 0.76) * 26)) * 0.03 : 0, near = 1 + smooth(OPEN + 0.05, OPEN + 0.9, u) * 1.5;
      if (near < 2.45) { g.save(); g.translate(0, hor); g.scale(near, near); g.translate(0, -hor); const hw = Math.min(W * dz, 178), top = foot - 460 * dz; g.fillStyle = NIGHT; g.beginPath(); g.rect(-700, -900, 1400, 2600); g.rect(-hw, top, hw * 2, foot - top); g.fill('evenodd'); quad(g, [-hw - 14, top - 14, hw + 14, top - 14, hw, top, -hw, top], BONE); quad(g, [-hw - 14, top - 14, -hw, top, -hw, foot, -hw - 12, foot], BONE); g.save(); g.translate(0, top - 52); word(g, 'EXIT', 0, 0, 40, SUN); g.restore();
        for (const s of [-1, 1]) { g.save(); g.translate(s * hw / 2, foot); g.scale(hw / W, dz); const cut = B.door[s < 0 ? 0 : 1]; if (shut && push < 0.004) cut.draw(g, 0, -230); else K.hinge(g, cut, 196, 460, s, Math.max(0.001, shut ? push * 5 : a), false); g.restore(); }
        if (shut) { quad(g, [-2.4, top, 2.4, top, 3 + push * 200, foot, -3 - push * 200, foot], SUN); quad(g, [-hw, foot - 3, hw, foot - 3, hw + 40, foot + 22, -hw - 40, foot + 20], SUN); rays(g, 0, foot - 230 * dz, 20, 90 + push * 3000, 8, 0.03, 0.2, SUN); } g.restore(); }
      // ---- the class of today comes past you and lines up. Then somebody looks up
      const order = A.list, n = order.length, seats = n >= 5 ? [[-116, 0.65, 0.335], [118, 0.645, 0.335], [-128, 0.785, 0.34], [130, 0.768, 0.34], [0, 0.606, 0.35]] : [[-108, 0.66, 0.35], [108, 0.655, 0.35], [-128, 0.79, 0.345], [130, 0.775, 0.345]], back = (i) => (seats[i] ? seats[i][1] : 0);
      order.map((c, i) => i).filter((i) => seats[i]).sort((i, j) => (i === 4 ? -1 : j === 4 ? 1 : back(i) - back(j))).forEach((i, turn) => {
        classmate(g, t, u, h, order[i], i, turn, seats[i], lerp(1, k, 0.8));
      });
      // ---- you: your back, and then your face
      you(g, t, u, { y0: h * 0.72, y1: h * lerp(0.77, 0.79, clamp((k - 0.8) / 0.2)), x0: 0, x1: 0, s0: 1.02 * lerp(1, k, 0.9), s1: 0.53 * lerp(1, k, 0.9), rise: h * 0.6, beat });
      // ---- the good news
      if (u > 1.4) { const w = clamp((u - 1.4) / 0.13), s = lerp(2.4, 1, outCubic(w)), y = Math.max(58, h * 0.13); at('word', u, 1.5, () => { sfx('stamp'); Stage.shake(0.4); }); g.save(); g.translate(0, y); g.rotate(-0.05); g.scale(s, s); const z = 62 * 330 / BT.Type.width("School's out", 62); say(g, "School's out", z); g.restore(); }
      // ---- the other news
      if (u > WAKE + 0.95) news(g, u, 0, h, lerp(0.8, 1, clamp((k - 0.8) / 0.2)));
      if (u > FULL + 0.5 && BT.UI && BT.UI.tutor && BT.UI.tutor.hand) BT.UI.tutor.hand(g, 122, h - 46, u - FULL - 0.5);      // whoever has read it taps: the teacher's wooden hand, on the sign itself
    }
    /* what there is to hear of it */
    function stirs(u) {
      if (happy) { at('wake', u, WAKE, () => sfx('crowd4')); return; } at('wake', u, WAKE, () => { sfx('transform_rumble'); Stage.shake(0.4); }); at('heave', u, WAKE + 0.3, () => { sfx('bubble', { pitch: -7 }); Stage.shake(0.6); }); at('eyes', u, WAKE + 0.66, () => sfx('phase_roar', { vol: 0.5, pitch: -3 }));
    }
    /* one of them. seat: [x, y, how large] */
    function classmate(g, t, u, h, c, i, turn, seat, k) {
      const calm = Stage.calm, q = u - OPEN - 0.42 - turn * 0.115, p = clamp(q / 0.3), [x, y, z] = seat, s = z * k, shock = happy ? -1 : u - WAKE - 0.42 - turn * 0.05, scared = shock > 0; if (p <= 0) return; const pic = c.pics[(scared ? 1 : 0) + 2 * (Math.floor(t * 3.5 + i * 0.4) % 2)] || c.pics[scared ? 1 : 0] || c.pics[0]; if (!pic) return;
      at('hop' + i, u, OPEN + 0.62 + turn * 0.115, () => sfx('pop', { pitch: turn * 2 - 4 })); if (i === 0 && !happy) at('gasp', u, WAKE + 0.42, () => sfx('rattled'));
      const hop = shock > 0 && shock < 0.26 ? Math.sin(shock / 0.26 * Math.PI) * 22 : 0, low = Math.max(0, -c.box[1] - 494) * s, dance = scared ? 0 : Math.max(0, Math.sin(t * 7 + i * 2.1)) * (happy && u > WAKE ? 15 : 7) * (calm ? 0 : 1) * clamp(q * 2 - 0.6), shiver = scared && !calm ? noise1(t * 24, i) * 1.5 : 0, up = calm ? outCubic(p) : outBack(p), sq = q > 0.3 && q < 0.46 ? Math.sin((q - 0.3) / 0.16 * Math.PI) * 0.08 : 0;
      g.save(); g.translate(x * (1 + 0.5 * (1 - p)) + shiver, h * y + low + (1 - up) * h * 0.55 - hop - dance);      // whoever has a great deal of hair stands a little lower: the sun wants to be seen
      g.rotate((x > 0 ? 0.05 : -0.05) * (i === 4 ? 0 : 1) + (1 - p) * 0.4 * (x > 0 ? 1 : -1) + Math.sin(t * 1.3 + i) * 0.012); g.scale(s * (1 + sq), s * (1 - sq)); g.drawImage(pic, ...c.box); g.restore();
    }
    /* you. In p: where you are and how large when you turn round (0), and before and after that (1) */
    function you(g, t, u, p) {
      const calm = Stage.calm, rise = clamp((u - 1.84) / 0.3); if (rise <= 0) return;
      at('turn', u, TURN, () => sfx('whoosh')); at('ting', u, TURN + 0.3, () => sfx('sparkle')); const q = clamp((u - TURN) / 0.24), turn = q < 1 ? q * q * (3 - 2 * q) : 1, late = u - TURN - 0.2, pop = late > 0 ? 0.12 * Math.exp(-late * 7) * Math.cos(late * 22) : 0, come = clamp((u - TURN) / 0.26), far = u > WAKE ? smooth(WAKE + 0.02, WAKE + 0.3, u) : 1 - (calm ? come : outBack(come)), s = lerp(p.s0, p.s1, far), my = lerp(p.y0, p.y1, far), mx = lerp(p.x0, p.x1, far), nerves = happy ? -1 : u - WAKE - 0.95, cyc = nerves > 0 ? nerves % 5.2 : -1, peek = cyc > 0 ? smooth(0, 0.14, cyc) * (1 - smooth(0.62, 0.76, cyc)) : 0, bl = nerves > 0 ? (cyc > 0.76 && cyc < 0.88) || (cyc > 3.4 && cyc < 3.5) : late > 0.42 && late < 0.52;
      g.save(); g.translate(mx, my + (1 - (calm ? outCubic(rise) : outBack(rise))) * p.rise); g.scale(s * (1 + pop), s * (1 - pop)); me(g, t, { turn, tilt: -0.04 + Math.sin(t * 0.9) * 0.02, bob: calm ? 0 : -p.beat * (happy ? 9 : 4), look: { x: -0.06 + peek * 0.16, y: lerp(0.12, -0.92, peek) }, blink: bl ? 1 : 0, wide: clamp(late * 3) * 0.4 + (nerves > 0 ? smooth(0.76, 1.1, cyc) * 0.8 * (1 - smooth(4.4, 5, cyc)) : 0), brow: peek * 12, sweat: clamp((nerves - 0.8) * 2), arm: clamp((u - TURN - 0.12) / 0.3) }); g.restore();
      if (late > 0.08 && late < 0.55) { const e = Math.sin(clamp((late - 0.08) / 0.47) * Math.PI); g.save(); g.translate(mx - 30 * s, my + 60 * s); g.rotate(late * 3); K.star(g, 0, 0, 34 * e, NIGHT); K.star(g, 0, 0, 25 * e, BONE); g.restore(); }
    }
    function news(g, u, x, h, z) {
      const w = clamp((u - WAKE - 0.95) / 0.14), sw = Math.sin((u - WAKE - 1.03) * 11) * 0.1 * Math.exp(-(u - WAKE - 1.03) * 3); g.save(); g.translate(x, lerp(h + 90, h - 12 - 40 * z, outBack(w))); g.rotate(-0.04 + sw); g.scale(z, z); at('sign', u, WAKE + 1.05, () => { sfx('stamp'); Stage.shake(0.5); }); quad(g, [-150, -42, 122, -46, 168, -2, 126, 44, -148, 42], NIGHT); quad(g, [-143, -35, 119, -39, 158, -2, 122, 37, -141, 35], BONE); word(g, happy ? 'Happy summer' : 'Summer school', -6, -9, 32, happy ? TEAL : HOT); K.wrap(g, happy ? 'for real this time' : 'starts in five minutes', -6, 9, 280, 20, NIGHT, { align: 'center' }); for (const [x, y] of [[-134, -26], [-133, 26], [134, -1]]) oval(g, x, y, 3.4, 3.4, NIGHT); g.restore();
    }
    /* one sheet at a time, for ever: homework keeps coming down. X: across, half the width there is for it */
    function flutter(g, t, h, X) { for (let i = 0, N = happy ? 5 : 2; i < N; i++) { const q = (t * 0.11 + i / N) % 1, n = Math.floor(t * 0.11 + i / N) + i * (happy ? 7 : 0), R = rnd(n * 7 + i), x = (n % 2 ? 1 : -1) * R.range(X ? X * 0.2 : 96, X ? X * 0.95 : 176) + Math.sin(q * 11 + n) * 20; litter(g, Object.assign([{ t: 0, x, y: lerp(-h * 0.86, h * 0.26, q), vx: 0, vy: 0, a: q * 9 + n, w: 0, s: 13, at: slow[(n + i) % 3].at }], { src: all }), 0.0001); } }
    /* It heaves itself up behind the hills, in two goes, and stands in front of the sun. s: seconds since it began. Everything is black but its eyes. It sways, and every few seconds it lurches towards you;
       it looks at whoever it used to have, and then at you */
    function loom(g, t, s) {
      const calm = Stage.calm, up = calm ? smooth(0, 0.5, s) : 0.52 * outBack(clamp(s / 0.24)) + 0.48 * outBack(clamp((s - 0.3) / 0.3)), open = clamp((s - 0.66) / 0.14), c = Math.max(0, s - 1.6) % 5.4, e = calm ? 0 : clamp(s - 0.8), lunge = smooth(2.5, 2.8, c) * (1 - smooth(3.5, 4.5, c)) * (calm ? 0.3 : 1), rock = Math.sin(t * 0.83) * e;
      const look = [Math.sin(t * 0.6) * 0.7 * (1 - lunge), lerp(0.75, 0.1, smooth(2.4, 2.7, c) * (1 - smooth(4.4, 4.7, c)))], big = 1 + 0.07 * lunge, live = (q, k, n) => q.map((p, i) => ({ x: p[0] + (p[2] === undefined ? 1 : p[2]) * 2.6 * k * Math.sin(t * 1.1 + i * 1.7 + n), y: p[1] + (p[2] === undefined ? 1 : p[2]) * 2.6 * k * Math.sin(t * 1.3 + i * 2.3 + n), c: !!p[3] }));
      g.save(); g.translate(rock * 7, 250 * (1 - up)); g.rotate(rock * 0.035); g.scale(big, big); g.fillStyle = NIGHT; g.beginPath(); for (const p of I.sample(live(LUMP, 1, 0), true, 6)) g.lineTo(p[0], p[1]); g.fill();
      ARMS.forEach((arm, i) => {
        const d = i ? 1 : -1, sway = Math.sin(t * 0.83 - 0.9 + i * 1.3) * e, q = arm.map(([x, y, w], n) => [x + d * lunge * n * 2 + sway * n * 2.4, y - lunge * n * (i ? 7 : 4) + Math.sin(t * 1.05 + i * 2) * n * 1.6 * e, w]), [hx, hy] = q[q.length - 1]; BT.Goo.band(g, BT.Goo.way(q, 4), NIGHT);
        STRINGS[i].forEach(([n, dx, l, w], m) => { const x = q[n][0] + dx, y = q[n][1] + q[n][2] * 0.3, k = l * (1 + 0.14 * Math.sin(t * 1.2 + m * 2 + i)) * (0.3 + 0.7 * e); BT.Goo.band(g, BT.Goo.way([[x, y, w * 2.2], [x, y + k * 0.35, w * 0.8], [x, y + k * 0.75, w * 0.5], [x, y + k, w]]), NIGHT); });
        g.save(); g.translate(hx, hy); g.rotate(sway * 0.16 - d * 0.06 - d * lunge * 0.3); CLAW.forEach(([x, y, l, a], n) => { const k = l * (1 + 0.07 * Math.sin(t * 1.4 + n * 1.9 + i)), b = a * (1 + 0.5 * lunge), X = (v) => x + Math.sin(b) * v, Y = (v) => y + Math.cos(b) * v; BT.Goo.band(g, BT.Goo.way([[x, y - 6, 16], [X(k * 0.4), Y(k * 0.4), 11.5], [X(k * 0.76), Y(k * 0.76), 6.4], [X(k), Y(k), 9.4]]), NIGHT); }); g.restore();
        /* it drips */ for (let n = 0; n < 2; n++) { const v = (t * 0.55 + n * 0.5 + i * 0.27) % 1; if (v > 0.25 && e) { const f = (v - 0.25) / 0.75, x = hx + (n ? 9 : -6), y = hy + 62 + f * f * 120; oval(g, x, y, 3.4, 5.4 + f * 4, NIGHT); } }
      });
      /* rings of everything it has taken, a slit in the middle, and lids that lean inwards. Some of the color runs down */
      if (open > 0) GAZE.forEach(([x, y, r, cols, a], i) => {
        const o = calm ? open : outBack(open), bl = c > 1.1 + i * 0.08 && c < 1.22 + i * 0.08 ? 0.12 : 1, R = r * (1 + 0.1 * lunge); g.save(); g.translate(x, y); g.save();
        g.scale(1, Math.max(0.04, o * bl)); oval(g, 0, 0, R + 5, R + 5, NIGHT); cols.forEach((col, n) => { const k = R * (1 - n * 0.25); oval(g, look[0] * n * R * 0.1, look[1] * n * R * 0.1, k, k, col); }); g.save(); g.translate(look[0] * R * 0.34, look[1] * R * 0.34); oval(g, 0, 0, R * 0.17, R * 0.36, NIGHT); g.restore();
        g.rotate(a); g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-R - 9, -R * 0.44); g.quadraticCurveTo(0, -R * 0.66, R + 9, -R * 0.38); g.lineTo(R + 9, -R - 12); g.lineTo(-R - 9, -R - 12); g.closePath(); g.fill(); g.restore();
        if (bl === 1) cols.slice(0, 2).forEach((col, n) => { const l = (n ? 0.9 : 1.5) * r * smooth(0.9, 2.2, s) * (1 + 0.12 * Math.sin(t * 1.7 + n + i)); if (l > 3) BT.Goo.band(g, BT.Goo.way([[(n ? 0.42 : -0.3) * r, R * (n ? 0.74 : 0.86), 8], [(n ? 0.44 : -0.32) * r, R * 0.8 + l * 0.6, 4.4], [(n ? 0.44 : -0.32) * r, R * 0.8 + l, 7.4]]), cols[n]); }); g.restore();
      });
      g.restore();
    }
  };
})(window.BT = window.BT || {});

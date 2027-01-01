/* TIC TAC GO: History. Norm behind his wall of books, and Napoleon, emperor of the board.

   The parts, in order:
     MOTION     who moves when: eyes first, hands last, hair and hats later still
     FLOOD      the classroom takes on colour, one shape after another
     ROOM       a dark study. The one light is the lamp of his slide projector, and it stands behind him
     NORM       poses, then parts, then draw
     CAMPAIGN   the world: the flag is the sky, and in phase two it burns away to Moscow
     HORSE      it lives in both worlds, and it is in charge of one of them
     NAPOLEON   poses, then parts, then draw
     CHARGE     telegraph and attack, in page space
   The echo: hair in the shape of a bicorne, the forehead curl, the rosette, the hand that goes into the
   cardigan, the other one on the corner of the page, and the horse.
   Two hands each, never more. Every pose says where both of them are, and each is drawn in one place only. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, spatter, bristles, puff, sample, normals, pts, Shape } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, hash } = F, Stage = BT.Stage;

  /* Where the hand lies. Upright: dx, dy from the corner of the page. Across it lies on the lower edge of their window, to the right of your heart: out is how far it is from its middle to the left of the finger next to the little one, which has to be seen.
     most: no further in than that, or it lies on the mouth. On a small glass one sees more of them below the mouth, and it may go further. With the left thumb there is no heart on that side, and half of it is what has to stay in the window. low: so much further over the edge */
  const beside = (dx, dy, o) => {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return q; const room = Math.max(0, q.y - dy + 30) * (o.room || 2.8); q.y += o.low || 0;
    q.x = v.flip ? Math.max(dx - 300, Math.min(q.x, (v.pr - v.cx) / v.s + o.half)) : Math.min(o.most + room, (v.rest - (v.short ? 10 : 18) * v.z - v.cx) / v.s + o.out); return q;
  };
  const HIS = { half: 58, out: 51, most: -151, low: 6, room: 3.6 }, MITT = { half: 62, out: 51, most: -148, low: 6, room: 2.6 };      // Norm's hand, and Napoleon's

  const C = { ink: '#101426', deep: '#1f3fa8', hot: '#c8102e', accent: '#f2b632', pale: '#f6ead2' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* a hair that bends with every frame needs no forty points: every nth, and both ends */
  const thin = (s, n) => { s.part = true; return new Shape(() => s.v.map((polys) => polys.map((q) => { const m = q.length / 2, h = m >> 1, o = []; for (let i = 0; i < m; i++) if (i % n === 0 || i === h - 1 || i === h || i === m - 1) o.push(q[i * 2], q[i * 2 + 1]); return new Float32Array(o); }))); };
  const rays = (n, r0, r1, w) => merge(...[...Array(n)].map((q, i) => { const a = (i + 0.5) / n * TAU, c = Math.cos(a), d = Math.sin(a); return brush(`${c * r0},${d * r0},.5 ${c * r1},${d * r1},${w}`, { rough: 0.1 }); }));

  /* a rosette has pleats */
  const pleats = (n, r0, r1) => { const a = []; for (let i = 0; i < n; i++) { const q = i / n * TAU, w = Math.PI / n, P = (z, r, c = '') => a.push(`${(Math.cos(z) * r).toFixed(1)},${(Math.sin(z) * r).toFixed(1)}${c}`); P(q - w * 0.62, r1); P(q + w * 0.62, r1); P(q + w, r0, '!'); } return a.join(' '); };
  /* for tube's `inside`: the shadow on a sleeve, one crescent on the side away from the light, combed into the cloth. deep: how far it comes in, 0..1, and by night further */
  let dusk = 0;
  const belly = (deep, ink) => (g, s, N) => {
    const n = s.length - 1, m = N[n >> 1], d = m[0] * 0.55 + m[1] * 0.83 > 0 ? 1 : -1, in2 = deep + dusk, P = (i, v) => [s[i][0] + N[i][0] * d * s[i][2] * v, s[i][1] + N[i][1] * d * s[i][2] * v], to = (i, v) => g.lineTo(...P(i, v)), rim = (i) => 0.52 - in2 * Math.pow(Math.sin(Math.PI * clamp(i / n, 0.02, 0.98)), 0.7);
    g.beginPath(); for (let i = 0; i <= n; i++) to(i, rim(i)); for (let i = n; i >= 0; i--) to(i, 0.8); g.closePath();
    if (n > 8) for (let k = 1; k < 9; k++) { const i = Math.round(k / 9 * n), j = Math.max(0, i - 1), a = P(j, rim(j) + 0.03), b = P(Math.min(n, i + 1), rim(Math.min(n, i + 1)) + 0.03), c = P(j, rim(j) - 0.13 - 0.1 * ((k * 5) % 3)); g.moveTo(a[0], a[1]); if (d > 0) { g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); } else { g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); } g.closePath(); }
    g.fillStyle = ink; g.fill();
  };

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0, grew = 0, seenT = 0;                                 // the hardest blow of this row of blows, and when it turned into a big one
  const force = (s) => { const T = s.moodT; if (T < 0.05 || T < seenT) { struck = s.hurt; grew = 0; } else if (s.hurt > struck) { if (struck < 0.6 && s.hurt >= 0.6) grew = T; struck = s.hurt; } seenT = T; return struck; };
  let R = null, N = null, W = null, H = null, B = null, Q = null, L = null, WAR = false;       // room, Norm, war, horse, Bonaparte, the charge, layers

  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
  /* Copying a picture pixel by pixel costs next to nothing, turning or stretching it costs eight times as much. So what stands upright anyway (a fire, a soldier, the books) is put down on whole pixels: where it belongs, not turned, and in its own size
     if that is nearly right. peer: the canvas a sprite would have drawn, and where: [canvas, x, y, width, height] */
  const peer = (g, pic) => { let was = null; const m = g.getTransform(); pic.draw({ drawImage: (...a) => { was = a; }, getTransform: () => m }); return was; };
  function stamp(g, pic, x = 0, y = 0) {
    const q = peer(g, pic); if (!q) return; const m = g.getTransform(), [cv, l, t, w] = q, z = cv.width / w, f = m.a * m.d - m.b * m.c < 0 ? -1 : 1; let k = Math.hypot(m.a, m.b); if (Math.abs(k / z - 1) < 0.1) k = z;
    g.save(); g.setTransform(f, 0, 0, 1, Math.round(m.a * x + m.c * y + m.e + f * l * k), Math.round(m.b * x + m.d * y + m.f + t * k)); if (k === z) g.drawImage(cv, 0, 0); else g.drawImage(cv, 0, 0, cv.width * k / z, cv.height * k / z); g.restore();
  }
  /* ================================================================ MOTION */
  /* clockwork: hold a value, then snap to the next one. f(step) says what each step is worth */
  function tock(t, every, f, snap = 0.1) { const k = t / every, i = Math.floor(k); return lerp(f(i - 1), f(i), outBack((k - i) * every / snap)); }
  const bump = (a, b, u) => (u <= a || u >= b ? 0 : Math.sin((u - a) / (b - a) * Math.PI));
  /* a weight on a spring. It goes where `to` is, arrives late, swings past, comes to rest. f swings a second, z how soon it is quiet.
     Asked twice in one frame it says the same, and after a jump in time it is where it belongs */
  const spring = (f, z = 0.3) => { let x = null, v = 0, last = -9; const w = f * TAU; return (t, to) => { let dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.25) { v = 0; return (x = to); } while (dt > 1e-6) { const h = Math.min(dt, 1 / 90); v += ((to - x) * w * w - 2 * z * w * v) * h; x += v * h; dt -= h; } return x; }; };

  /* A change of mood is not one movement. The eyes are there first, then brows and mouth, then the head, the arms last. Whatever has weight leans back
     before it goes (dip) and runs past the mark before it settles (over).
     moves[mood] = [seconds, dip, over, at once]. SPAN: which part of that time a channel needs. PLAIN: things that are so or not so, they neither lean nor overshoot */
  const SPAN = { lead: [0, 0.2], cross: [0, 0.2], pupil: [0, 0.3], lid: [0, 0.34], low: [0, 0.34], slant: [0.04, 0.42], brow: [0.05, 0.55], mouth: [0.1, 0.66], turn: [0.1, 0.8], x: [0.1, 0.84], y: [0.1, 0.84], size: [0.1, 0.8], hand: [0.16, 0.94], elbow: [0.12, 0.88], wrist: [0.24, 1], fingers: [0.2, 0.8], aloft: [0.12, 0.94], aim: [0.14, 1] };
  const LATE = { hold: [0.6, 1], tuck: [0.72, 0.9], glass: [0.24, 0.6], hide: [0.3, 0.7], sabre: [0.28, 0.6], twist: [0.7, 0.9] }, EARLY = { hold: [0, 0.24], tuck: [0, 0.1], glass: [0, 0.24], hide: [0, 0.4], sabre: [0.34, 0.74], twist: [0, 0.14] };      // a hand takes hold when it has arrived, and lets go before it leaves
  const PLAIN = new Set('lead cross pupil lid low open wince gloom fingers grab paw hold tuck wall gone drum tap roll slam quake sweat drip tome white helm nip sniff dust still horse_ bolt flush steam puff sabre glass hide grip off over walk ear doze chew grin march toes stare mutter own twist'.split(' '));
  const swing = (u, dip, over) => { if (u <= 0) return 0; if (u >= 1) return 1; if (dip) { if (u < 0.28) return -dip * Math.sin(u / 0.28 * Math.PI); u = (u - 0.28) / 0.72; } u -= 1; return 1 + (over + 1) * u * u * u + over * u * u; };
  const copy = (v) => { if (typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(copy); const o = {}; for (const k in v) o[k] = copy(v[k]); return o; };        // tune() may scribble on what it is given
  function actor(poses, moves, tune) {
    let now = null, from = null, mood = null, was = 0, far = 0;
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle', T = s.moodT, q = poses[m], [D, dip, over, once] = moves[m] || moves.idle;
      if (m !== mood || T < was) { from = m === 'hurt' && mood === 'hurt' ? null : now; mood = m; far = -1; } was = T;      // hit again before the last one is over: they are still in it
      const to = tune(copy(mix(poses.idle, m === 'idle' ? undefined : typeof q === 'function' ? q(T, t, s) : q, 1)), m, s, t); to.flick = 0;
      if (!from || T >= D) { from = null; return (now = to); }
      if (far < 0) far = !once && Math.abs(to.turn - from.turn) * 260 + Math.abs(to.y - from.y) + Math.abs(to.x - from.x) > 40 ? 1 : 0;
      const o = {}, u = T / D; for (const k in to) { const e = LATE[k] ? (to[k] > from[k] ? LATE[k] : EARLY[k]) : SPAN[k] || [0.08, 0.9], v = once ? u : clamp((u - e[0]) / (e[1] - e[0])); o[k] = mix(from[k], to[k], PLAIN.has(k) ? clamp(v * v * (3 - 2 * v)) : swing(v, dip, over)); }
      o.flick = far * bump(0.12, 0.5, u); return (now = o);                                                          // nobody turns their head that far without blinking
    };
  }

  /* ================================================================ FLOOD
     s.flood 0..1: how much of the subject has bled into the black and white room. He stays black and white for as long as he can: until the very end there is one single accent, far behind him (ACCENT). Then all of it comes
     at once, the biggest and loudest shape first: the light on the wall, the books, what he wears, his treasures, his hair, and his skin last. Each is wiped on wet edge first, and nothing ever fades */
  const GOES = [[0.94, 0.24], [0.94, 0.22], [0.94, 0.16], [0.94, 0.16], [0.94, 0.14], [0.94, 0.14], [0.2, 0.5]], [LIGHT, SHELF, CLOTH, TOYS, LOCKS, SKIN, ACCENT] = [0, 1, 2, 3, 4, 5, 6];
  const DRY = { digits: INK, stitch: INK, skin: PAPER, eye: PAPER, iris: null, blush: null, cloth: INK, edge: INK, rim: PAPER, knit: PAPER, shirt: PAPER, tie: INK, tieLn: PAPER, brass: PAPER, gleam: INK, glove: PAPER, hem: PAPER, shine: PAPER, sheen: null, rose: [PAPER, INK, PAPER], tail: PAPER, horse: PAPER, saddle: PAPER, trim: PAPER, coat: PAPER, belt: INK, sock: PAPER, band: INK, wood: PAPER, steel: PAPER, light: PAPER, gilt: PAPER, cover: INK };
  const RICH = { digits: C.hot, stitch: INK, skin: C.pale, eye: C.pale, iris: C.deep, blush: C.hot, cloth: C.deep, edge: INK, rim: INK, knit: C.pale, shirt: C.pale, tie: C.hot, tieLn: C.accent, brass: C.accent, gleam: C.pale, glove: C.pale, hem: C.hot, shine: null, sheen: C.deep, rose: [C.hot, C.pale, INK], tail: C.hot, horse: C.pale, saddle: C.hot, trim: C.accent, coat: C.hot, belt: C.pale, sock: C.pale, band: C.hot, wood: C.accent, steel: C.pale, light: C.accent, gilt: C.accent, cover: C.hot };
  let wet = GOES.map(() => 0), wetAt = -9;
  function soak(t, s) {
    const f = s.flood || 0, dt = t - wetAt; if (dt === 0) return; wetAt = t; const jump = dt < 0 || dt > 0.3 || s.calm;
    for (let i = 0; i < GOES.length; i++) { const to = f >= GOES[i][0] ? 1 : 0; if (jump || !to) wet[i] = to; else if (wet[i] < 1 && (!i || i === ACCENT || wet[i - 1] > 0.45)) wet[i] = Math.min(1, wet[i] + dt / GOES[i][1]); }
  }
  /* everything behind the wet front on its way from x0,y0 to x1,y1. k 0..1 */
  function tide(g, k, x0, y0, x1, y1, sd) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, c = dx / l, d = dy / l, far = lerp(-0.25, 1.3, k) * l, P = (u, v) => g.lineTo(x0 + c * u - d * v, y0 + d * u + c * v); g.beginPath(); P(-l, -460);
    for (let v = -460; v <= 460; v += 13) P(far + l * 0.14 * noise1(v * 0.019, sd) + l * 0.2 * Math.max(0, noise1(v * 0.05, sd + 1) - 0.1), v); P(-l, 460); g.closePath();
  }
  /* draw(T) with the colours of step i: once when it is dry or done, twice while the ink is on its way */
  function paint(g, i, x0, y0, x1, y1, draw) { const k = wet[i]; if (k <= 0 || k >= 1) return draw(k ? RICH : DRY); draw(DRY); g.save(); tide(g, k, x0, y0, x1, y1, i * 7 + 3); g.clip(); draw(RICH); g.restore(); }

  /* ================================================================ ROOM
     Lights off, projector on: Norm has brought slides. He sits right before the lamp, so his hair and his hands stand black and sharp in its light, and everything else is dark. It shines down the way between two rows of shelves that go
     back into the black (NIGHT, DUSK: in black and white they are gone), and finds an edge of every book. In front of them hangs what he is proud of: how tall he is, his hero, and where there is more wall a window, a plan and his boots. All of that stands still and is one picture,
     and where something has a color later on it is a hole: what shines through lies under it. Alive are the slides, the plane on its threads, the pigeon at the window and what goes on upon the books (toys) */
  const NIGHT = '#2b2521', DUSK = '#51473f', SLIDES = [['10', '66'], ['18', '12'], ['LU', 'NCH'], ['44', 'BC'], ['19', '89'], ['HOR', 'SE']], CLICK = 6.4, WIDE = 'Display, Thick';
  const letters = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const cut = (g, fn) => { g.globalCompositeOperation = 'destination-out'; fn(); g.globalCompositeOperation = 'source-over'; };
  /* what hangs where. e: how much one sees to either side. A narrow window shows less wall, and then the light gets narrower too (s, half of it), so that nobody's hero is cut in two */
  const wall = () => { const e = clamp(Stage.view.r, 222, 392), s = clamp(e - 80, 158, 204); return { e, s, wide: e > 320, chart: -s - 77, hero: s + 9, tank: Math.min(246, e - 34) }; };
  /* Where the light is: behind his head, always, so that whatever he does he stands before it (LAMP). a: half as wide as the way between the shelves at its far end, where the projector stands. Everything in the room runs towards it */
  const LAMP = [0, -214];
  function paintRoom(g, v) {
    const { s, wide, chart, hero } = wall(), [X, Y] = LAMP, P = (list) => list.map(([x, y, c]) => `${x.toFixed(1)},${y.toFixed(1)}${c || ''}`).join(' '), hole = (str, o) => cut(g, () => blot(str, o).fill(g, INK)), scratch = (str, o) => cut(g, () => brush(str, { rough: 0.4, ...o }).fill(g, INK)), a = 68 + s * 0.37;
    seed(11000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500); const Z = rnd(29);
    // the far wall, as far as one sees any: boards, a rail, and how old this school is
    for (let x = -396, i = 0; x < 400; x += 33, i++) if (Math.abs(x) > s + 4) brush(`${x},-460,.8 ${x + 2},-${250 + 30 * (i % 3)},2.4 ${x - 1},-${104 + 14 * (i % 2)},.8`, { rough: 0.8 }).fill(g, i % 3 ? NIGHT : DUSK);
    for (const q of ['-392,-330,2 -366,-312,3 -352,-286,2 -330,-276,.5', '-352,-286,1.6 -360,-262,.5', '388,-196,2 366,-208,3 352,-232,2 334,-236,.5', '352,-232,1.6 356,-256,.5']) brush(q, { rough: 1 }).fill(g, DUSK);
    /* The shelves go back into the dark on both sides, board above board, and get smaller. u 0: the end of them next to us, 1: the far end, where the light is. What stands on them has an edge that is lit from behind, and the nearer to us the less of it */
    const go = (d, u, y) => [X + d * lerp(s + 12, a, u), Y + (y - Y) * lerp(1, 0.66, u)], boards = [-392, -322, -252, -182, -112, -42, 20];
    for (const d of [-1, 1]) {
      for (let j = 0; j < boards.length - 1; j++) {
        const top = boards[j], low = boards[j + 1] - 7; let u = 0.03;
        while (u < 0.95) {
          const w = (0.075 + 0.075 * Z()) * (1 - 0.25 * u), h = lerp(0.6, 0.9, Z()), fat = Math.min(0.99, u + w), lean = Z() > 0.84 ? 0.05 : 0, y0 = low - (low - top) * h, A = go(d, u, low), B = go(d, fat, low), D = go(d, fat + lean, y0), E = go(d, u + lean, y0), glow = u + 0.3 * (Z() - 0.5), q = P([[...A, '!'], [...E, '!'], [...D, '!'], [...B, '!']]), on = (k, l) => `${lerp(lerp(E[0], A[0], k), lerp(D[0], B[0], k), l).toFixed(1)},${lerp(lerp(E[1], A[1], k), lerp(D[1], B[1], k), l).toFixed(1)}`;
          if (Z() > 0.12) {      // (one of them somebody has taken out and not brought back)
            const lit = glow > 0.62, band = (k, t) => { const q = `${on(k, -0.05)},${t} ${on(k, 1.05)},${t}`; brush(q, { rough: 0.2 }).fill(g, INK); };
            if (lit) { hole(q, { rough: 0.5 }); feather([0.02, 0.35, 0.7, 0.98].map((k) => on(k, 0)).join(' '), { n: 9, len: [2, 5 + 9 * (1 - u)], w: 5, dir: d > 0 ? Math.PI : 0, flat: 1 }).fill(g, INK); }
            else { blot(q, { rough: 0.6 }).fill(g, glow > 0.3 ? DUSK : NIGHT); hatch(q, { a: d > 0 ? 0.9 : 2.2, s: 8, w: 2.2, fray: 4 }).fill(g, INK); if (glow > 0.12) scratch([0.03, 0.5, 0.97].map((k, i) => `${on(k, 0.94)},${[0.6, 1.2 + 2.2 * u, 0.8][i]}`).join(' ')); }
            band(0.16, 2); band(0.24, 2); band(0.84, 2.6);
          }
          u = fat + 0.012 + lean;
        }
        const L0 = go(d, 0, boards[j + 1] - 5), L1 = go(d, 1, boards[j + 1] - 5); line(g, [[L0[0], L0[1], 7], [L1[0], L1[1], 4]], INK); scratch(`${L0[0].toFixed(1)},${(L0[1] - 1).toFixed(1)},.6 ${lerp(L0[0], L1[0], 0.5).toFixed(1)},${(lerp(L0[1], L1[1], 0.5) - 1).toFixed(1)},1.3 ${L1[0].toFixed(1)},${(L1[1] - 1).toFixed(1)},2.6`);
      }
      const q = [go(d, 0, -430), go(d, 0, 30)]; brush(`${q[0][0].toFixed(1)},-460,13 ${q[1][0].toFixed(1)},10,15`, { rough: 0.6 }).fill(g, INK);      // the post of it, next to us
    }
    /* and the light. It burns a hole into the dark, in rays: long ones and short ones, and between them the black comes in as far as it can. Round his number it stays whole, or nobody could read it */
    const N = 46, far = (t) => { const c = Math.cos(t), d = Math.sin(t), up = smooth(0.1, 0.9, d); return 1 / Math.max(Math.abs(c) / (a - 4), Math.abs(d) / lerp(206, 154, up)); };      // (t: 0 to the right, upwards)
    const ring = []; for (let i = 0; i < N; i++) { const t = (i + 0.35 * (Z() - 0.5)) / N * TAU, r = far(t) * (i % 2 ? 1.02 + 0.3 * Z() : 0.84 + 0.1 * Z()), lim = Math.min(r, (s + 6) / Math.max(0.02, Math.abs(Math.cos(t)))); ring.push([X + Math.cos(t) * lim, Y - Math.sin(t) * lim, '!']); } hole(P(ring), { rough: 1.6, step: 7 });
    cut(g, () => { for (let i = 0; i < 30; i++) { const t = (i + 0.7 * Z()) / 30 * TAU, r = far(t), l = Math.min((s + 70) / Math.max(0.05, Math.abs(Math.cos(t))), r * (1.3 + 0.9 * Z())), c = Math.cos(t), d = -Math.sin(t); brush(`${(X + c * r * 0.86).toFixed(1)},${(Y + d * r * 0.86).toFixed(1)},${(3 + 6 * Z()).toFixed(1)} ${(X + c * lerp(r, l, 0.5)).toFixed(1)},${(Y + d * lerp(r, l, 0.5)).toFixed(1)},${(1.4 + 2.4 * Z()).toFixed(1)} ${(X + c * l).toFixed(1)},${(Y + d * l).toFixed(1)},.4`, { rough: 0.8, step: 7 }).fill(g, INK); } });
    for (let i = 0; i < 40; i++) { const t = (i + 0.7 * Z()) / 40 * TAU, r = far(t), c = Math.cos(t), d = -Math.sin(t), top = d < -0.28 && Math.abs(c) < 0.93, k = top ? 0.98 : 0.5 + 0.26 * Z(); brush(`${(X + c * r * 1.3).toFixed(1)},${(Y + d * r * 1.3).toFixed(1)},${(5 + 9 * Z()).toFixed(1)} ${(X + c * r * lerp(k, 1.1, 0.5)).toFixed(1)},${(Y + d * r * lerp(k, 1.1, 0.5)).toFixed(1)},${(2 + 3 * Z()).toFixed(1)} ${(X + c * r * k).toFixed(1)},${(Y + d * r * k).toFixed(1)},.4`, { rough: 1, step: 7 }).fill(g, INK); }
    /* and that is what makes it: the slide projector, on the trolley with the bad wheel. Most of the time he sits before it. Whoever knocks him aside looks right into the lamp */
    blot(P([[X - 50, Y - 24, '!'], [X - 46, Y - 34], [X + 46, Y - 34], [X + 50, Y - 24, '!'], [X + 52, Y + 34, '!'], [X - 52, Y + 34, '!']]), { rough: 1 }).fill(g, INK); for (let i = 0; i < 15; i++) blot(P([[X - 44 + i * 6, Y - 32, '!'], [X - 43.4 + i * 6, Y - 47 - 3 * Math.sin(i / 14 * Math.PI), '!'], [X - 39.4 + i * 6, Y - 47 - 3 * Math.sin(i / 14 * Math.PI), '!'], [X - 39 + i * 6, Y - 32, '!']]), { rough: 0.3 }).fill(g, INK);
    blot(P([[X - 74, Y + 34, '!'], [X + 74, Y + 34, '!'], [X + 73, Y + 43, '!'], [X - 73, Y + 43, '!']]), { rough: 0.8 }).fill(g, INK); for (const d of [-1, 1]) brush(`${X + d * 64},${Y + 40},6 ${X + d * 62},${Y + 130},5 ${X + d * 64},0,6`, { rough: 0.5 }).fill(g, INK); cut(g, () => { dot(g, X, Y, 29, 29, INK); }); dot(g, X, Y, 24, 24, INK); cut(g, () => { dot(g, X, Y, 19, 19, INK); for (let i = 0; i < 9; i++) brush(`${X + 31 + i * 1.8},${Y + 14 - i * 4.4},1.6 ${X + 44},${Y + 14 - i * 4.4},1`, { rough: 0.1 }).fill(g, INK); dot(g, X - 39, Y + 22, 3, 3, INK); });
    g.fillStyle = INK; g.fillRect(-500, -3, 1000, 1000);
    // how tall Norm is, every year since he was seven
    hole(P([[chart, -322, '!'], [chart + 62, -326, '!'], [chart + 64, -136, '!'], [chart + 1, -132, '!']]), { rough: 1 });
    feather(P([[chart, -322], [chart + 1, -230], [chart + 1, -134]]), { n: 16, len: [5, 17], w: 9, dir: 0.06, flat: 1 }).fill(g, INK); hatch(P([[chart, -322, '!'], [chart + 62, -325, '!'], [chart + 58, -300, '!'], [chart + 26, -276, '!'], [chart, -258, '!']]), { a: -0.7, s: 5, w: 2.1 }).fill(g, INK);
    for (let i = 0; i < 12; i++) brush(`${chart + 63},${-142 - i * 15},2.6 ${chart + (i % 2 ? 53 : 44)},${-142.5 - i * 15},1`, { rough: 0.3 }).fill(g, INK);
    for (let i = 0; i < 5; i++) brush(`${chart + 12 + i * 3},${-164 - i * 2.2},.8 ${chart + 61},${-165 - i * 2.4},2.6`, { rough: 0.5 }).fill(g, INK);
    letters(g, '7, 8, 9,', chart + 34, -187, 16, 0.03, INK); letters(g, '10, 11', chart + 31, -149, 16, -0.03, INK); letters(g, 'any day', chart + 35, -253, 17.5, -0.07, INK); letters(g, 'now', chart + 33, -236, 19, -0.05, INK); brush(`${chart + 26},-199,1.2 ${chart + 29},-212,4.4 ${chart + 32},-225,1.6`, { rough: 0.4 }).fill(g, INK); brush(`${chart + 21},-216,1 ${chart + 32},-226,4.2 ${chart + 40},-214,1`, { rough: 0.4 }).fill(g, INK);
    // his hero, on a nail. Somebody has measured him too
    blot(P([[hero - 16, -330, '!'], [hero + 78, -330, '!'], [hero + 78, -166, '!'], [hero - 16, -166, '!']]), { rough: 1 }).fill(g, INK); scratch(`${hero + 2},-298,1 ${hero + 31},-322,1.8 ${hero + 60},-296,1`); const box = (d) => P([[hero + d, -302 + d, '!'], [hero + 65 - d, -298 + d, '!'], [hero + 63 - d, -212 - d, '!'], [hero - 1 + d, -216 - d, '!']]); hole(box(0), { rough: 1 }); blot(box(3.2), { rough: 0.8 }).fill(g, INK); hole(box(6.4), { rough: 0.8 });
    at(g, hero + 32, -250, 0, 0.15, () => { blot('-204,76! -184,-20 -100,-112 0,-132 100,-112 184,-20 204,76! 100,4 0,-8 -100,4!', { rough: 4 }).fill(g, INK); blot('-62,10! 62,10! 68,100 0,152 -68,100!', { rough: 3 }).fill(g, INK); blot('-176,300! -168,190! -60,140 60,140 168,190! 176,300!', { rough: 3 }).fill(g, INK); }); feather(`${hero + 60},-294 ${hero + 59},-250 ${hero + 58},-216`, { n: 10, len: [5, 17], w: 6, dir: Math.PI, flat: 1 }).fill(g, INK);
    cut(g, () => { letters(g, 'AVERAGE', hero + 29, -195, 14.5, 0.02, INK, WIDE); letters(g, 'HEIGHT', hero + 29, -179, 14.5, 0.02, INK, WIDE); }); for (let i = 0; i < 7; i++) scratch(`${hero - 3},${-222 - i * 11},2.2 ${hero - 7},${-222 - i * 11},1.4`); hole(`${hero - 14},-275! ${hero - 3},-269! ${hero - 14},-263!`, { rough: 0.3 });
    if (wide) { yonder(g, hole, scratch); }
    // dust, where the light goes through it, and the desk
    cut(g, () => { g.beginPath(); for (let i = 0; i < 64; i++) { const t = Z() * TAU, r = far(t) * (0.95 + 0.7 * Z() * Z()), x = X + Math.cos(t) * r, y = Y - Math.sin(t) * r, k = 0.5 + 1.5 * Z() * Z(); if (Math.abs(x) > s) continue; g.moveTo(x + k, y); g.arc(x, y, k, 0, TAU); } g.fillStyle = INK; g.fill(); });
    cut(g, () => { brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, INK); const Z = rnd(17); for (let i = 0; i < 14; i++) { const side = i % 2 ? 1 : -1, y = 18 + Z() * Math.max(60, v.b - 24), x = side * Z.range(250, 420), l = Z.range(50, 150); brush(`${x - l},${y},.3 ${x - l * 0.3},${y + 2},${Z.range(1.6, 3.4)} ${x + l},${y - 1},.3`, { rough: 0.6, step: 9 }).fill(g, INK); } });
  }
  /* a wide phone shows more wall: a window with the night in it on the left. On the right a plan that cannot fail, and a pair of boots with higher heels than the other pair */
  function yonder(g, hole, scratch) {
    hole('-392,-312! -292,-316! -290,-186! -394,-182!', { rough: 1 }); blot('-385,-305! -299,-308! -297,-193! -387,-190!', { rough: 1 }).fill(g, INK); hole('-330,-292! -317,-288 -309,-276 -312,-262 -324,-254! -319,-266 -319,-280!', { rough: 0.4 }); for (const [x, y] of [[-372, -290], [-356, -268], [-374, -240], [-308, -232]]) hole(`${x - 3},${y}! ${x},${y - 1}! ${x + 1},${y - 4}! ${x + 1.4},${y - 1}! ${x + 4},${y}! ${x + 1.4},${y + 1}! ${x + 0.6},${y + 4}! ${x},${y + 1}!`, { rough: 0.1 });
    for (const q of ['-300,-216,7 -322,-226,5 -348,-222,3 -372,-232,.8', '-324,-226,3 -338,-240,2 -344,-254,.6', '-348,-222,2 -356,-212,.6']) brush(q, { rough: 1 }).fill(g, DUSK); scratch('-343,-306,4 -342,-250,5 -342,-190,4', { rough: 0.8 }); scratch('-387,-249,4 -340,-250,5 -297,-249,4', { rough: 0.8 }); hole('-400,-186! -284,-189! -283,-177! -401,-174!', { rough: 1 }); hatch('-400,-180! -283,-182! -283,-176! -401,-174!', { a: -0.8, s: 4, w: 1.6 }).fill(g, INK);
    hole('300,-308! 390,-303! 387,-222! 298,-226!', { rough: 1.2 }); for (const q of ['322,-298,2 321,-234,3', '350,-297,3 349,-232,2', '306,-276,2 382,-274,3', '305,-253,3 380,-250,2']) brush(q, { rough: 0.5 }).fill(g, INK); for (const [x, y] of [[309, -288], [309, -264], [308, -240]]) { dot(g, x + 1, y, 7.4, 7.8, INK); cut(g, () => dot(g, x + 1, y, 3.8, 4.2, INK)); }
    for (const y of [-287, -263, -240]) { brush(`325,${y},2 348,${y + 1},3.4 366,${y},2`, { rough: 0.4 }).fill(g, INK); blot(`364,${y - 6}! 377,${y}! 364,${y + 6}!`, { rough: 0.4 }).fill(g, INK); } feather('388,-300 386,-262 385,-226', { n: 9, len: [5, 15], w: 7, dir: Math.PI, flat: 1 }).fill(g, INK);
    hole('292,-166! 400,-169! 400,-160! 292,-157!', { rough: 1 }); for (const [x, k] of [[318, 1], [356, 1]]) at(g, x, -167, 0, k, () => { const f = form('-13,0! -14,-46 -17,-58! 12,-60! 11,-28 15,-15 31,-9 33,0!', { w: [2, 4.6], shade: 0.8 }); cut(g, () => f.out.fill(g, INK)); f.inn.fill(g, INK); cut(g, () => { brush('-10,-52,1 -8,-28,4 -9,-9,1', { rough: 0.5 }).fill(g, INK); brush('14,-9,1 22,-6,2.4 29,-3,.8', { rough: 0.3 }).fill(g, INK); g.fillRect(-15, 1, 15, 7); }); });
  }
  function buildRoom() {
    R = { sprites: [] }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); R.sprites.push(s); return s; };
    // the first blow lands behind his head and bursts over the wall
    const a = [], Z = rnd(77); for (let i = 0; i < 15; i++) { const q = i / 15 * TAU, w = TAU / 30, r = Z.range(1, 1.5), n = Z.range(0.72, 0.86); a.push([q - w * 0.5, n * 1.08], [q - w * 0.16, r * 0.97], [q, r * 1.06], [q + w * 0.16, r * 0.97], [q + w * 0.5, n * 1.08], [q + w, n]); }
    seed(10990); R.splash = blot(a.map(([q, r]) => `${(Math.cos(q) * r * 100).toFixed(1)},${(Math.sin(q) * r * 86).toFixed(1)}`).join(' '), { rough: 0.6, step: 5 }); L.room = Stage.layer(paintRoom);
    R.plane = bake(biplane, [-46, -30, 46, 26]); R.pigeon = bake(pigeon, [-34, -44, 30, 6]);
  }
  /* balsa wood, rubber band, his own hands. It hangs before the shelves, and the lamp finds its edges. The propeller is not in the picture, that one turns */
  function biplane(g) {
    seed(10970); const wood = (q, w = [1.4, 2.6]) => form(q, { w, shade: 1, rough: 0.5 }).draw(g, PAPER, INK); for (const q of ['-18,-12,2.8 -16,10,2.8', '12,-14,2.8 14,9,2.8', '-18,-12,1.4 14,9,1.4']) brush(q, { rough: 0.2 }).fill(g, PAPER);
    wood('34,-3! 40,-16! 47,-16! 44,1!'); wood('-31,-5! -27,-10 -8,-9 20,-5 42,-4! 43,1! 18,5 -10,8 -27,6! -32,2!'); blot('-28,1! 0,1 30,-1 42,0! 18,6 -10,9 -28,7!', { rough: 0.6 }).fill(g, INK); wood('-30,-17! 24,-20! 27,-13! -29,-10!'); wood('-27,8! 22,6! 24,13! -26,15!'); dot(g, -2, -11, 4.4, 4.6, INK); dot(g, -12, 18, 4.4, 4.4, PAPER); dot(g, -12, 18, 2.6, 2.6, INK); brush('-8,8,2 -12,17,2', { rough: 0.2 }).fill(g, PAPER);
    for (const x of [-20, -8, 4, 16]) { brush(`${x},-18,1.1 ${x + 0.6},-12,1.1`, { rough: 0.1 }).fill(g, INK); brush(`${x + 2},8,1.1 ${x + 2.4},14,1.1`, { rough: 0.1 }).fill(g, INK); } dot(g, 24, -0.6, 2.6, 2.6, INK);
  }
  /* a carrier pigeon. Nobody has told it what the message is. Its head turns, so that one is not in the picture */
  function pigeon(g) {
    seed(10980); form('-26,-4! -32,-12! -18,-16 -6,-26 8,-30 17,-24 18,-12 10,-3 -4,0 -14,-1!', { w: [2, 4], shade: 0.9 }).draw(g, PAPER, INK); blot('-30,-11! -14,-16 2,-18 8,-10 -2,-5 -16,-5!', { rough: 0.6 }).fill(g, INK); brush('-22,-10,.5 -8,-13,1.8 4,-12,.5', { rough: 0.3 }).fill(g, PAPER);
    for (const x of [-1, 6]) brush(`${x},-2,2 ${x + 1},5,2`, { rough: 0.1 }).fill(g, INK); g.fillStyle = PAPER; g.fillRect(4, 0, 6, 4.4); g.fillStyle = INK; g.fillRect(5, 1.6, 4, 1.2);
  }
  function classroom(g, t, s) {
    WAR = false; soak(t, s); const k = wet[LIGHT], q = clamp(wet[TOYS] * 1.5), one = wet[ACCENT], { s: S, wide, hero } = wall(), live = s.calm ? 0 : 1;
    g.fillStyle = PAPER; g.fillRect(-500, -520, 1000, 520); if (k >= 1) { g.fillStyle = C.accent; g.fillRect(-S - 8, -520, 2 * S + 16, 520); } else if (k > 0) { g.save(); g.beginPath(); g.rect(-S - 8, -520, 2 * S + 16, 520); g.clip(); at(g, 0, -190, 0.2, 0.5 + 4.6 * outCubic(k), () => R.splash.fill(g, C.accent)); g.restore(); }
    if (one > 0) { g.fillStyle = C.hot; if (one >= 1) g.fillRect(hero, -300, 63, 98); else { g.save(); tide(g, one, hero, -300, hero + 63, -200, 9); g.clip(); g.fillRect(hero, -300, 63, 98); g.restore(); } }       // his hero is the first to have a color, and for a long time the only one
    g.fillStyle = q >= 1 ? C.accent : PAPER; g.fillRect(-500, 0, 1000, 900); if (q > 0 && q < 1) { g.save(); tide(g, q, -500, 0, 500, 40, 2); g.clip(); g.fillStyle = C.accent; g.fillRect(-500, 0, 1000, 900); g.restore(); }       // the grain of the desk
    lay(g, L.room);
    /* ka-chunk: the next year. One of them is not a year */
    const now = SLIDES[Math.floor(t / CLICK) % SLIDES.length], c = t % CLICK, y = -299 + (c < 0.34 && live ? 60 * Math.pow(1 - c / 0.34, 2) * Math.cos(c * 40) : 0); paint(g, TOYS, -200, -322, 200, -322, (T) => { const q = S / 204, z = (w) => (w.length > 2 ? 36 : 50) * q; letters(g, now[0], -46 - 4 * q, y, z(now[0]), -0.05, T.digits, WIDE, 'right'); letters(g, now[1], 46 + 14 * q, y + 4, z(now[1]), 0.04, T.digits, WIDE, 'left'); });
    if (live) { g.fillStyle = k >= 1 ? C.pale : PAPER; g.beginPath(); for (let i = 0; i < 9; i++) { const u = (t * (0.035 + 0.01 * (i % 3)) + i * 0.137) % 1, d = i % 2 ? 1 : -1, x = d * lerp(S * 0.62, S + 4, (i * 0.37 + u) % 1) + Math.sin(t * 0.8 + i) * 5, y = -330 + 250 * ((i * 0.61 + u * 0.7) % 1), r = (1 + (i % 3) * 0.55) * Math.sin(u * Math.PI); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill(); }       // dust, sinking through it
    if (S > 190) { const a = Math.sin(t * 0.9) * 0.09 * live, x = -S + 40 + Math.sin(t * 0.7) * 5 * live, h = -236; for (const d of [-16, 15]) line(g, [[-S + 40 + d, -520, 1.1], [x + d, h - 16 - d * a, 1.3]], k >= 1 ? INK : PAPER); at(g, x, h, a, 1, () => { R.plane.draw(g); const w = Math.abs(Math.sin(t * 17)) * 15 * live + 2; line(g, [[-35, -w, 1], [-36, 0, 4], [-35, w, 1]], PAPER); }); }
    if (wide) {
      const turn = tock(t, 1.3, (i) => (hash(i * 3) > 0 ? 1 : -1), 0.07) * live || 1, nod = tock(t, 0.65, (i) => (hash(i * 5) > 0.3 ? 1 : 0), 0.08) * live, hx = -328 + 4 * turn; R.pigeon && at(g, -342, -187, 0, 1, () => R.pigeon.draw(g));
      dot(g, hx, -220 + 3 * nod, 9.6, 9, INK); dot(g, hx, -220 + 3 * nod, 7.2, 6.8, PAPER); line(g, [[hx + turn * 6, -220 + 3 * nod, 4.6], [hx + turn * 15, -217 + 3 * nod, 0.8]], INK); if (F.blink(t, 2.9) < 0.5) dot(g, hx + turn * 2.6, -221.6 + 3 * nod, 2.3, 2.3, INK);
    }
  }
  /* the battle on his books. It is for the history fair. The tank is wound up, the smoke is cotton wool, and now and then it goes off */
  function buildToys() {
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); N.sprites.push(s); return s; }, both = (draw, box) => [DRY, RICH].map((T) => bake((g) => draw(g, T), box));
    N.tanks = both(tank, [-60, -74, 50, 8]); N.tins = both(tin, [-22, -92, 26, 6]);
    N.wool = ['-52,20! -66,0 -54,-26 -32,-30! -20,-50 18,-52 34,-30! 58,-28 70,0 54,22! 0,40', '-60,18! -72,-8 -52,-34 -24,-32! -10,-54 32,-48 42,-22! 70,-16 72,14 50,28! 0,44'].map((q, i) => bake((g) => { const p = puff(q, 10930 + i * 9); p.draw(g, PAPER, INK); p.within(g, () => { blot('-90,10! -40,24 0,12 40,20 90,-8! 90,70! -90,70!', { rough: 1.6 }).fill(g, INK); feather('-60,18 -30,22 0,13 40,19 66,2', { n: 12, len: [8, 20], w: 8, dir: -1.3 }).fill(g, INK); }); brush('-38,-12,1 -24,-26,4.4 -4,-26,1', { rough: 0.6 }).fill(g, INK); }, [-84, -66, 86, 60]));
  }
  function tank(g, T) {
    seed(10920); brush('24,-44,2 27,-70,1.4', { rough: 0.2 }).fill(g, INK); form('27,-70! 46,-66 48,-58! 28,-56!', { w: [1.4, 2.6] }).draw(g, T.trim === PAPER ? PAPER : C.hot, INK);
    const gun = (c, w) => brush(`-8,-45,${7 + w} -34,-51,${6 + w} -52,-55,${6.4 + w}`, { rough: 0.3 }).fill(g, c); gun(INK, 5); gun(T.steel, 0); brush('-47,-58,4 -46.4,-50,4', { rough: 0.1 }).fill(g, INK);
    const tower = form('-16,-34! -13,-47 2,-53 18,-48 22,-34!', { w: [2, 4.4], shade: 0.9 }); tower.draw(g, T.coat === PAPER ? PAPER : C.accent, INK); tower.within(g, () => { blot('6,-60! 10,-44 6,-30! 40,-30! 40,-60!').fill(g, INK); feather('8,-56 10,-44 6,-32', { n: 6, len: [6, 14], w: 5, dir: Math.PI }).fill(g, INK); });
    const hull = form('-42,-20! -34,-35! 34,-36! 43,-19!', { w: [2, 4.6], shade: 1 }); hull.draw(g, T.coat === PAPER ? PAPER : C.deep, INK); hull.within(g, () => { blot('14,-40! 20,-28 12,-16! 60,-16! 60,-40!').fill(g, INK); feather('16,-38 19,-28 13,-18', { n: 7, len: [8, 20], w: 5, dir: Math.PI }).fill(g, INK); }); for (const x of [-30, -18, -6]) dot(g, x, -30, 1.7, 1.7, INK);
    const belt = form('-44,-4 -50,-13 -42,-22! 42,-22! 49,-13 43,-3 0,0', { w: [2.4, 4.4], shade: 1.2 }); belt.draw(g, INK, INK); brush('-44,-20,1 -47,-13,3 -42,-4,2 0,-2,3 40,-5,1', { rough: 0.4 }).fill(g, T.steel); for (const x of [-32, -11, 11, 32]) { dot(g, x, -12, 8, 8, T.steel); dot(g, x, -12, 5, 5, INK); dot(g, x, -12, 1.8, 1.8, T.steel); } brush('-40,-20.5,1 0,-21,2.4 40,-20.5,1', { rough: 0.5 }).fill(g, T.steel);
  }
  function tin(g, T) {                                                  // a sentry, before anybody got hurt. His hat is taller than he is
    seed(10950); form('-9,-14! -10,-1! -1,-1! 0,-12! 1,-1! 10,-1! 9,-14!', { w: [1.6, 3] }).draw(g, T.horse, INK); g.fillStyle = INK; g.fillRect(-11, -3, 11, 4); g.fillRect(1, -3, 11, 4);
    form('-12,-38! 0,-41 12,-38! 13,-24 11,-13! -11,-13! -13,-24', { w: [1.8, 3.6] }).draw(g, T.coat, INK); line(g, [[-9, -37, 3], [9, -15, 3]], T.belt); line(g, [[9, -37, 3], [-9, -15, 3]], T.belt); dot(g, 0, -26, 2.6, 2.6, T === DRY ? INK : C.accent);
    form('-8,-40! -9,-50! 9,-50! 8,-40! 0,-37', { w: [1.4, 2.6] }).draw(g, T.skin, INK); dot(g, -3.4, -46, 1.5, 1.9, INK); dot(g, 3.4, -46, 1.5, 1.9, INK); line(g, [[-6, -41.4, 0.6], [0, -42.6, 2.4], [6, -41.4, 0.6]], INK);
    form('-11,-49! -14,-62 -11,-78 0,-85 11,-78 14,-62 11,-49! 0,-52', { w: [2, 3] }).draw(g, INK, T.skin); line(g, [[-8, -60, 0.6], [-6, -73, 2.6], [1, -79, 0.6]], T.skin); dot(g, 0, -58, 2.4, 2.4, T.trim);
    line(g, [[17, -6, 5.4], [18, -44, 4.6], [18.4, -84, 1.2]], T.skin); line(g, [[17, -4, 3.4], [18, -44, 2.8], [18.4, -84, 0.8]], INK); tube(g, [[10, -34, 6], [15, -28, 5.4]], T.coat, { w: [1, 2], round: 1 });
  }
  function toys(g, t, quake, live) {
    const { tank: x0, wide } = wall(), i = wet[TOYS] > 0.5 ? 1 : 0, u = (t / 4.8 + 0.3) % 1, bang = u < 0.5 ? u / 0.5 : 1, kick = live * 5 * Math.exp(-u * 30) * (u < 0.3 ? 1 : 0), y = -95 + noise1(t * 24, 5) * 3 * quake;
    for (let j = 0; j < 3; j++) { const k = (t * 0.22 + j / 3) % 1, z = (0.09 + 0.16 * k) * (1 - smooth(0.7, 1, k)); if (z > 0.02) at(g, x0 + 38 + Math.sin(k * 5 + j) * 4 + 6 * k, y - 34 - 46 * k, j * 1.9 + k * 0.5, z, () => N.wool[j % 2].draw(g)); }
    at(g, x0 + kick, y, 0, 1, () => { N.tanks[i].draw(g); const w = Math.cos(t * 1.7) * 9 * live + 0.01; for (const [c, p] of [[INK, 2.2], [PAPER, 0]]) { dot(g, 46, -31 - w * 0.5, 3 + p, Math.abs(w) * 0.5 + 1.6 + p, c); dot(g, 46, -31 + w * 0.5, 3 + p, Math.abs(w) * 0.5 + 1.6 + p, c); } });
    if (bang < 1) { const z = 0.52 * outCubic(clamp(bang * 3)) * (1 - smooth(0.5, 1, bang)); if (z > 0.02) at(g, x0 - 62 - 22 * bang, y - 60 - 30 * bang, 0.4 + bang, z, () => N.wool[1].draw(g)); }
    if (wide) for (const [j, x] of [[0, 322], [1, 356]]) { const step = tock(t + j * 0.02, 0.84, (k) => (k & 1 ? 1 : -1), 0.1) * live; at(g, x, y - Math.max(0, step) * 3, step * 0.06, 0.92, () => N.tins[i].draw(g)); }
  }

  /* ================================================================ NORM
     Head space: 0,0 is between his eyes; the head hangs at scene 0,-114 and is mostly behind books.
       y        how far he has climbed: 0 only eyes, -90 standing on the chair
       eye      lid [l, r] 0 open .. 1 shut, low the lower lid, slant, pupil, lead [x, y, weight] where they look, cross at his own nose
       curl     the cowlick: 0 a question mark .. 1 an exclamation mark. knock: which way it has been hit
     Two hands. His left one: over the wall (hold), in the cardigan (tuck), or up at hand, elbow, wrist, fingers.
     His right one has hold of the corner of the page. aloft [x, y] away from there, and from 50 up it points, turned by aim; grab: it clings to the paper;
     wall 1: it has come home and holds the wall as well. gone: it is not coming back
       quake the wall shakes      tome the book that hit him      nip a book has him by the nose      helm a knight's bucket      white the sock      twist he has the lock on top of his head in his fist */
  const TUTOR = { curl: [0, 0.97, 1, 1], spread: 0, thumb: 0.7, tuck: 0.6, lean: 0 };
  const SPREAD = { f: [1.05, 1.1, 1.1, 1.05], th: 1, fan: 1.25 }, FIST = { f: [0, 0, 0, 0], th: 0, fan: 0 };
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.03, size: 1, lid: [0.34, 0.5], low: [0.1, 0.18], slant: [0.4, 0.3], pupil: 0.5, wince: 0, lead: [0, 0, 0], cross: 0, brow: [[-1, 0.5], [9, -0.05]], gloom: 0,
      mouth: { w: 26, l: 3, r: -6, top: 2, open: 3, skew: 0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 },
      hold: 1, tuck: 0, hand: [96, -34], elbow: [160, 26], wrist: 0, fingers: F.hand.limp, drum: 0,
      wall: 0, gone: 0, aloft: [0, 0], aim: 0, tap: 0, roll: 0, slam: 0, grab: 0,
      curl: 0, knock: 0, quake: 0, tome: 0, white: 0, twist: 0, sweat: 0, drip: 0, helm: 0, nip: 0, sniff: 0, dust: 0, still: 0, horse: 0, bolt: 0,
    },
    /* well, actually */
    smug: (mt, t) => { const wag = mt > 0.5 ? Math.sin((mt - 0.5) * 9) * Math.exp(-((mt - 0.5) % 2.6) * 1.6) : 0; return {
      y: -84, turn: -0.1 + Math.sin(t * 1.9) * 0.018, lid: [1, 0.62], low: [0, 0.2], slant: [0, 0], brow: [[13, -0.3], [18, -0.35]], mouth: { w: 34, l: -8, r: -14, top: 1, open: 19, grit: 0.4, tooth: 11, lip: 6 },
      hold: 0, hand: [142 + wag * 7, -166], elbow: [172, -50], wrist: 0.08 + wag * 0.2, fingers: TUTOR, roll: 1, curl: 0.2,
    }; },
    think: (mt, t) => ({
      y: 8, x: -8, turn: 0.1, lid: [0.1, 0.4], low: [0, 0], slant: [0, 0.3], lead: [0.5, -0.9, 0.95], brow: [[14, -0.2], [-3, 0.5]], hold: 0, hand: [62 + Math.sin(t * 4.4) * 6, -250 + Math.cos(t * 4.4) * 6], elbow: [210, -78], wrist: -0.8 + Math.sin(t * 4.4) * 0.05, fingers: { curl: [0.5, 0.7, 0.9, 1], spread: 0, thumb: -0.1, tuck: 0.5, lean: -0.1 }, curl: 0.3 + Math.sin(t * 4.4) * 0.22, tap: 1, twist: 1,
    }),
    rattled: (mt, t) => { const w = Stage.calm ? 0 : Math.sin(t * 34); return {
      x: -14, y: -58, turn: -0.05 + w * 0.01, lid: [0, 0], low: [0, 0], slant: [-0.4, -0.4], pupil: 0.13, brow: [[24, -0.6], [27, -0.65]], mouth: { w: 18, l: 6, r: 6, top: -4, open: 32, tooth: 11, low: 0, tongue: 0, lip: 6 },
      hold: 0, hand: [140, -136 + w * 1.6], elbow: [178, -36], wrist: 0.2, fingers: { curl: [0, 0, 0.04, 0.1], spread: 0.6, thumb: -0.7, tuck: 0.2, lean: 0 }, grab: 1, curl: 1, quake: 0.8, sweat: 1, bolt: 1,
    }; },
    /* a small one drops an atlas on his head. a big one closes a book on the nose */
    hurt: (mt, t, s) => {
      const b = force(s), k = smooth(0.4, 1.2, mt - grew), w = mt - grew > 0.34 && !Stage.calm ? Math.sin(t * 34) : 0;
      if (b < 0.6) return { x: -10, y: track(mt, [[0, 30], [0.09, 30], [0.24, -42], [0.42, -28]]), turn: track(mt, [[0.09, -0.04], [0.26, -0.26], [0.44, -0.18]]), size: 0.97, wince: 1, brow: [[-4, 0.1], [0, 0]], mouth: { w: 30, l: 12, r: 4, top: 0, open: 22, grit: 1, tooth: 8, lip: 6 }, curl: 0.8, quake: 0.8 * (1 - k), tome: 1, grab: 1 };
      const again = grew; mt -= grew;                                  // the chain got worse: the second book gets a beginning of its own, and knocks the first one off his head
      return {
        tome: again ? track(mt, [[0, 0.9], [0.16, 0]]) : 0, x: track(mt, [[0, -92], [0.1, -84], [0.3, -64]]), y: track(mt, [[0, -104], [0.12, -98], [0.34, -84]]), turn: track(mt, [[0, -0.2], [0.12, -0.14], [0.3, -0.05]]) + w * 0.012 + 0.05 * k, size: 1.05, lid: [0, 0], low: [0, 0], slant: [-0.9, -0.9], pupil: 0.24, lead: [1, 0.45, 1], cross: 0, brow: [[22, -1.1], [30, -1.2]], mouth: { w: 25 + w * 1.5, l: 13, r: 9, top: -2, open: 34, grit: 0, tooth: 11, low: 0, tongue: 0.9, skew: -0.3, lip: 7 },
        grab: 1, curl: 1, quake: 1 - k * 0.7, nip: 1.16 - 0.2 * k + w * 0.02,
      };
    },
    /* he has read about this. it did not go well for anybody without a helmet */
    dread: (mt, t) => { const w = Stage.calm ? 0 : 1; return {
      y: -56, x: Math.sin(t * 41) * 1.6 * w, turn: Math.sin(t * 37) * 0.012 * w, lid: [0, 0], low: [0, 0], slant: [-0.4, -0.4], pupil: 0.2, brow: [[14, -0.6], [14, -0.6]], mouth: { w: 14, l: 6, r: 6, top: 0, open: 4 }, curl: 0.9, quake: 0.7, sweat: 1, wall: 1, helm: 1,
    }; },
    /* one hand goes into the cardigan. it does not come back out. the other one is on its way up */
    windup: (mt, t) => { const w = Stage.calm ? 0 : Math.sin(t * 40); return {
      y: -96, x: 6, turn: 0.05, size: 1.03, lid: [0.2, 0.2], low: [0.3, 0.3], slant: [0.95, 0.95], pupil: 0.26, brow: [[-6, 0.95], [-6, 0.95]], gloom: 1, mouth: { w: 40, l: -10, r: -14, top: 2, open: 20, grit: 1, tooth: 9, lip: 6 }, hold: 0, tuck: 1, hand: [84, -62], elbow: [150, -50], wrist: -1.5, fingers: F.hand.limp,
      aloft: [22, -112 + w * 1.6], aim: -0.16 + w * 0.012, curl: 0.55 + w * 0.04, quake: 0.25, bolt: 0.8,
    }; },
    attack: (mt) => ({
      y: track(mt, [[0, -96], [0.2, -124], [0.28, -100, 1], [0.6, -102], [1, -70]]), x: track(mt, [[0.18, 8], [0.28, -26, 1], [0.6, -22], [1, 0]]), turn: track(mt, [[0, 0.05], [0.2, 0.2], [0.28, -0.16, 1], [1, 0]]), size: track(mt, [[0.2, 1], [0.28, 1.14, 1], [0.6, 1.12], [1, 1]]), lid: [0, 0], low: [0, 0], slant: [0.8, 0.8], pupil: 0.2, brow: [[3, 0.9], [3, 0.9]], gloom: track(mt, [[0.16, 1], [0.26, 0]]),
      mouth: { w: 36, l: 2, r: 0, top: -6, open: track(mt, [[0, 20], [0.2, 30], [0.28, 50, 1], [0.6, 46], [1, 22]]), tooth: 11, low: 6, tongue: 1, lip: 6 }, hold: 0, tuck: 1, hand: [84, -62], elbow: [150, -50], wrist: -1.5, curl: 1, bolt: 1, quake: mt > 0.26 ? 1.4 * Math.exp((0.26 - mt) * 6) : 0,
      aloft: track(mt, [[0, [22, -112]], [0.2, [40, -132]], [0.235, [0, -62]], [0.27, [2, 6]], [0.52, [2, 6]], [0.72, [-2, -10]], [0.95, [0, 0]]]), aim: track(mt, [[0, -0.16], [0.2, 0.2], [0.235, -0.5], [0.27, 0], [1, 0]]), slam: mt > 0.26 && mt < 0.46 ? 1 - (mt - 0.26) / 0.2 : 0,
    }),
    /* he laughs with the whole table */
    roar: (mt, t) => { const v = Math.max(0, mt - 0.2) * 3.4, u = v % 1, hit = u < 0.16 ? 1 - u / 0.16 : 0; return {
      y: -98 + Math.sin(t * 26) * 3, turn: -0.12 + Math.sin(t * 5) * 0.04, size: 1.03, lid: [1, 1], brow: [[8, -0.2], [10, -0.25]], mouth: { w: 40, l: -8, r: -12, top: -4, open: 46 + Math.sin(t * 26) * 6, tooth: 12, tongue: 1, lip: 6 }, hold: 0, hand: [150, -170 + Math.sin(t * 13) * 5], elbow: [172, -48], wrist: 0.1 + Math.sin(t * 13) * 0.08, fingers: F.hand.fist, curl: 0.8, bolt: 0.4, quake: 0.3 + 0.5 * hit,
      aloft: [0, -46 * Math.sin(Math.min(1, u * 1.06) * Math.PI)], slam: v > 0 ? hit : 0,
    }; },
    /* he surrenders the page. not the argument. the page. that is what the sock on the pencil means */
    dying: (mt, t) => { const wave = track(mt, [[0.5, 1], [1.8, 0.9], [2.8, 0.25]]); return {
      y: track(mt, [[0, -56], [0.12, -72], [0.34, 104, true], [0.86, 104], [1, -22, true], [1.7, -22], [1.92, 104, true]]), turn: track(mt, [[0.1, 0], [0.34, -0.12], [0.9, -0.12], [1.05, 0.06]]), lid: [0.05, 0.05], slant: [-0.8, -0.8], pupil: track(mt, [[0.3, 0.2], [0.5, 0.62]]), brow: [[19, -0.9], [22, -0.9]], mouth: { w: 18, l: 8, r: 8, top: -3, open: 9, lip: 6 },
      hold: 0, hand: [146 + Math.sin(t * 4.6) * 9 * wave, track(mt, [[0.32, -34], [0.48, -124, 1], [2, -118], [2.9, -100]])], elbow: [204, track(mt, [[0.32, 40], [0.48, -20, 1]])], wrist: -1.32 + Math.sin(t * 4.6 - 0.5) * 0.2 * wave, fingers: F.hand.fist, gone: track(mt, [[0.03, 0], [0.24, 1]]), aloft: track(mt, [[0, [0, 0]], [0.08, [6, -26], 1]]), curl: track(mt, [[0.2, 1], [0.5, 0.1]]), white: mt > 0.24 ? 1 : 0, quake: mt > 0.26 && mt < 0.5 ? 0.8 : 0,
    }; },
    /* it has gone across his whole face. He had raised a finger to object. There is no precedent */
    crossed: (mt, t) => { const wilt = smooth(0.95, 1.5, mt), tic = Stage.calm ? 0 : bump(0.62, 0.7, mt % 1.1) + bump(0.74, 0.82, mt % 1.1); return {
      x: track(mt, [[0, -8], [0.07, 34, 1], [0.24, 8], [0.36, 12]]), y: track(mt, [[0, -78], [0.07, -48, 1], [0.24, -66], [0.36, -62]]), turn: track(mt, [[0, -0.06], [0.07, 0.24, 1], [0.24, 0.05], [0.36, 0.085]]), lid: [0.02 + 0.5 * tic, 0.06], low: [0.1, 0.2 * tic], slant: [-0.1, 0.3], pupil: 0.3, cross: 1, brow: [[22, -0.35], [5 - 3 * tic, 0.75]], mouth: { w: 12, l: 3, r: 5, top: -1, open: 3, skew: -0.6, lip: 6 },
      hold: 0, hand: [144, track(mt, [[0.02, -126], [0.2, -146]]) + 26 * wilt], elbow: [174, -42], wrist: 0.02 - 0.12 * wilt, fingers: { curl: [0.06 + 0.52 * wilt, 0.9, 0.96, 1], spread: 0, thumb: 0.6 - 0.7 * wilt, tuck: 0.6, lean: 0 }, aloft: track(mt, [[0, [0, 0]], [0.07, [10, -26], 1], [0.24, [2, 0]]]), curl: 0.12, knock: 1, still: smooth(0.3, 0.5, mt), quake: 0.9 * Math.exp(-mt * 9),
    }; },
  };
  const KID_MOVES = { idle: [0.5, 0.1, 1.7], smug: [0.46, 0.2, 2.1], think: [0.48, 0.14, 1.7], rattled: [0.24, 0.1, 2.6], hurt: [0.05, 0, 0, 1], dread: [0.3, 0.12, 2.2], windup: [0.56, 0.16, 1.6], attack: [0.08, 0, 0, 1], roar: [0.4, 0.22, 2.2], dying: [0.08, 0, 0, 1], crossed: [0.05, 0, 0, 1] };

  /* What lies on top of a mood. The small things he does when nobody asks him to, a different one every time, and now and then one that is not small.
     And how he takes it when something on the page is loaded and has not gone off yet (s.load) */
  const ACTS = 'tap glance drum horse brow sniff tap shift drum dust glance horse sniff brow tap shift'.split(' '), ROUND = 8.6, SLOT = 2.8;
  function fuss(p, m, s, t) {
    const live = s.calm ? 0 : 1, lit = s.morph || 0;
    if (m === 'idle' && !lit) {
      const on = smooth(0.5, 1.3, s.moodT) * live, n = Math.floor(t / ROUND), u = t - n * ROUND, i = Math.floor(u / SLOT);
      if (i < 2) {
        const v = clamp((u - i * SLOT) / 2.3), act = ACTS[(n * 2 + i) % ACTS.length], k = on * smooth(0, 0.14, v) * (1 - smooth(0.82, 1, v));
        if (act === 'tap') p.tap = on * (v > 0.04 && v < 0.8 ? 1 : 0);
        else if (act === 'glance') { p.lead = [v < 0.42 ? -1 : 1, -0.75, k * (Math.abs(v - 0.42) < 0.04 ? 0.4 : 1)]; p.x += (v < 0.42 ? -5 : 7) * k; p.brow[1][0] += 5 * k; }
        else if (act === 'drum') p.drum = on * (v > 0.06 && v < 0.86 ? 1 : 0);
        else if (act === 'horse') { const q = on * smooth(0.06, 0.12, v) * (1 - smooth(0.6, 0.66, v)); p.lead = [-1, -0.2, q]; p.lid = mix(p.lid, [0.55, 0.62], q); p.brow[0][0] -= 3 * q; p.horse = q; p.turn -= 0.06 * q; }       // it moved. he is sure of it
        else if (act === 'brow') { p.brow[1][0] += 15 * k; p.brow[1][1] -= 0.3 * k; p.lid = mix(p.lid, [0.6, 0.12], k); p.turn -= 0.05 * k; p.y -= 6 * k; }
        else if (act === 'sniff') { p.sniff = k; p.lid = mix(p.lid, [0.5, 0.62], k); p.y -= 4 * k; }
        else if (act === 'shift') { p.x -= 13 * k; p.turn -= 0.075 * k; p.y += 6 * k; }
        else if (act === 'dust') {                                       // nine old books, one nose
          const up = on * smooth(0.02, 0.4, v) * (1 - smooth(0.5, 0.53, v)), a = on * smooth(0.5, 0.53, v) * (1 - smooth(0.62, 0.9, v)); p.y += -26 * up + 34 * a; p.turn += -0.12 * up + 0.16 * a; p.lid = mix(mix(p.lid, [0.72, 0.8], up), [1, 1], a > 0.3 ? 1 : 0); p.brow[0][0] += 16 * up; p.brow[1][0] += 12 * up; p.curl += 0.5 * up + 1.1 * a; p.quake += a; p.dust = v > 0.5 && on > 0.9 ? (v - 0.5) * 2.3 : 0; p.still = Math.max(up, a);
        }
      } else {
        const v = clamp((u - 2 * SLOT) / 3);
        if (n % 2) {                                                      // he goes down. The question remains. He comes up again, a little too fast
          const d = on * smooth(0.02, 0.26, v) * (1 - smooth(0.7, 0.76, v)), up = on * bump(0.74, 1, v); p.y += 104 * d - 20 * up; p.turn += 0.08 * d; p.lid = mix(p.lid, [0, 0], up > 0.05 ? 1 : 0); p.pupil = lerp(p.pupil, 0.2, up); p.brow[0][0] += 14 * up; p.brow[1][0] += 10 * up; p.drum = d > 0.9 ? on : 0; p.still = d;
        } else {                                                          // he rises over the wall, without blinking, a little further than a boy that size should
          const h = on * smooth(0, 0.3, v) * (1 - smooth(0.86, 1, v)); p.y -= 42 * h; p.size += 0.05 * h; p.lid = mix(p.lid, [0, 0], h); p.low = mix(p.low, [0, 0], h); p.pupil = lerp(p.pupil, 0.16, h); p.lead = [0, 0.2, h]; p.brow[0][0] += 8 * h; p.brow[1][0] += 8 * h; p.brow[0][1] *= 1 - 0.6 * h; p.brow[1][1] *= 1 - 0.6 * h; p.still = h; p.x *= 1 - h; p.turn *= 1 - h;
        }
      }
    }
    const l = clamp(s.load || 0); if (l > 0.02 && !lit && (m === 'idle' || m === 'smug' || m === 'think')) {
      const a = smooth(0.12, 0.32, l), b = smooth(0.36, 0.62, l), c = smooth(0.7, 1, l), every = lerp(2.5, 1.3, l), u = (t % every) / every, g = a * Math.max(c, u < lerp(0.3, 0.7, b) ? smooth(0, 0.03, u) : 0), low = m === 'idle' ? 1 : 0, shy = live * Math.sin(t * 37) * c;
      p.lead = mix(p.lead, [0.12, 1, 0.97], g); p.still = Math.max(p.still, b * 0.7); p.lid = mix(p.lid, [0.04, 0.04], Math.max(b, g * 0.6)); p.low = mix(p.low, [0, 0], b); p.pupil = lerp(p.pupil, 0.2, b); p.slant = mix(p.slant, [-0.5, -0.5], b);
      p.brow = mix(p.brow, [[16, -0.75], [18, -0.8]], b); p.drip = b; p.mouth = mix(p.mouth, { w: 32, l: -3, r: -2, top: 3, open: 15 + shy, skew: 0, tooth: 9, low: 0, grit: 1, tongue: 0, lip: 6 }, b * (m === 'think' ? 0.7 : 1)); p.roll *= 1 - b; p.tap *= 1 - b; p.curl = lerp(p.curl, 0.9, b * 0.6 + c * 0.4);
      p.y = lerp(p.y, low ? 24 : -46, c); p.x = lerp(p.x, 14, c) + shy * 1.2; p.turn = lerp(p.turn, 0.13, c); p.size -= 0.05 * c; p.quake = Math.max(p.quake, 0.45 * c); p.wall = Math.max(p.wall, smooth(0.74, 0.92, l)); const w = smooth(0.66, 0.84, l); p.hand = mix(p.hand, [96, -40], w); p.elbow = mix(p.elbow, [160, 20], w); p.hold = Math.max(p.hold, smooth(0.84, 0.95, l));
    }
    return p;
  }

  /* Nine books. One of them is about you. It is the thin one. [part, x0, x1, y0, y1, black, title, size, title x, title y, colour when the colour comes]
     Upright his arm lies over the left tower on its way to the page. So the titles stand where the window ends, and WAR is on top. Across one sees less of the desk, and there is no room for you */
  let shelved = null, shelvedFor = '';
  function books() {
    const v = Stage.view, e = clamp(v.r, 222, 392), low = v.b < 0, key = e + ' ' + low + v.side; if (key === shelvedFor) return shelved; const a = v.side ? -196 : -(e - 40), b = v.side ? -190 : -(e - 46); shelvedFor = key;
    return shelved = [
      [0, -426, -134, -134, -93, 1, 'WAR', 36, a, -112.5, C.deep], [0, -412, -142, -91, -66, 0, 'PEACE', 20, b, -78, C.pale], [0, -420, -131, -64, -36, 1, 'HATS', 21, b, -49.5, C.hot], [0, -426, -128, -34, 6, 0, 'VOL. 9', 23, b, -15, C.accent],
      ...(low ? [[1, -122, 108, -72, 8, 0, 'ME, BY NORM', 25, -7, -24, C.hot]] : [[1, -122, 108, -72, -17, 0, 'ME, BY NORM', 23.5, -7, -31.5, C.hot], [1, -127, 113, -15, 8, 1, 'YOU', 16, -7, -5, C.accent]]),
      [2, 108, 420, -32, 6, 0, 'ROME', 27, 172, -14, C.pale], [2, 113, 410, -74, -34, 1, 'MORE ROME', 17.5, 178, -53, C.accent], [2, 120, 424, -94, -76, 0, 'LESS ROME', 16.5, 182, -84.5, C.hot]];
  }
  const FORT = [[-428, -200, -120, 14], [-130, -80, 118, 14], [104, -200, 428, 14]];
  /* everything he has read, as architecture. Only the ink of it: paper and covers are holes, and covers() fills them. part 0 left tower, 1 the wall he hides behind, 2 right tower */
  function fort(g, part) {
    seed(10500 + part * 100); g.fillStyle = INK; if (part === 0) g.fillRect(-424, -112, 292, 120); else if (part === 1) g.fillRect(-116, -66, 222, 74); else g.fillRect(114, -74, 308, 82);
    for (const [q, x0, x1, y0, y1, dark, title, size, tx, ty] of books()) {
      if (q !== part) continue;
      const box = `${x0},${y0}! ${x1},${y0 + 0.6}! ${x1 + 1},${y1}! ${x0 - 1},${y1 - 0.6}!`, h = y1 - y0, bar = (x, w) => g.fillRect(x, y0 + 2.4, w, h - 4.8), d = q ? 1 : -1, end = q ? x0 : x1;
      if (dark) { const f = form(box, { w: [2.2, 4.2], shade: 1.3, rough: 0.8 }); cut(g, () => f.out.fill(g, INK)); f.inn.fill(g, INK); } else { const f = form(box, { w: [2.4, 5], shade: 1.3, rough: 0.8 }); f.out.fill(g, INK); cut(g, () => f.inn.fill(g, INK)); }
      const ends = () => {
        g.fillStyle = INK; letters(g, title, tx, ty, size, 0, INK, WIDE); if (q === 1) { bar(x0 + 5, 3.6); bar(x0 + 11, 1.8); bar(x1 - 9, 3.6); bar(x1 - 13, 1.8); return; }
        const m = size * title.length * 0.42 + 16; for (const k of q ? [tx + m, tx + m + 74] : [tx + m, tx - m]) if ((k - end) * d > 10) { bar(k - 1.5, 3); bar(k + 5, 1.6); } if (!q) bar(end - 10.5, 3);
      };
      if (dark) cut(g, ends); else ends();
      // old bindings: worn corners on the black ones, and on the white ones the shade is hatched in from below
      if (dark) cut(g, () => { bristles(`${end + d * 20},${y0 + 5},${h * 0.2} ${end + d * 70},${y0 + 5.5},${h * 0.3} ${end + d * 130},${y0 + 5},${h * 0.14}`, { n: 3, w: 1.2 }).fill(g, INK); }); else if (h > 20 && q !== 1) hatch(`${x0 + 2},${y1 - 6.5}! ${x1 - 2},${y1 - 6}! ${x1},${y1}! ${x0},${y1}!`, { a: -0.9, s: 4.6, w: 1.4 }).fill(g, INK);
    }
    // what stands about on top of them, for whoever has a wide phone
    const spine = (x, y0, h, w, dark, lean) => at(g, x, y0, lean, 1, () => { const f = form(`${-w / 2},0! ${-w / 2},${-h}! ${w / 2},${-h + 1}! ${w / 2},0!`, { w: [2, 4], shade: 0.6, rough: 0.7 }); f.out.fill(g, dark ? PAPER : INK); f.inn.fill(g, dark ? INK : PAPER); g.fillStyle = dark ? PAPER : INK; g.fillRect(-w / 2 + 2, -h + 9, w - 4, 3.6); g.fillRect(-w / 2 + 2, -h + 15, w - 4, 1.8); g.fillRect(-w / 2 + 2, -13, w - 4, 3.6); });
    if (part === 0 && Stage.view.r > 320) { spine(-278, -134, 44, 21, 1, 0); spine(-300, -134, 38, 20, 0, 0); spine(-326, -134, 42, 19, 1, 0.2); }
  }
  /* the colour of a cover, under the ink. One after the other, from the middle outwards */
  function covers(g, part) {
    const w = wet[SHELF]; for (const dark of [1, 0]) books().forEach((b, i) => {
      if (b[0] !== part || b[5] !== dark) return; const pad = dark ? 4 : 1.4, x = b[1] - pad, y = b[3] - pad, wd = b[2] - b[1] + pad * 2, h = b[4] - b[3] + pad * 2, k = clamp(w * 2 - 0.12 * ((i * 5) % 9)); g.fillStyle = PAPER; if (k < 1) g.fillRect(x, y, wd, h); if (k <= 0) return; g.fillStyle = b[10]; if (k >= 1) return g.fillRect(x, y, wd, h);
      const from = part === 0 ? x + wd : x, d = part === 0 ? -1 : 1, e = (wd + 40) * k; g.beginPath(); g.moveTo(from, y); for (let j = 0; j <= 6; j++) g.lineTo(clamp(from + d * (e - 30 + 26 * hash(j * 7 + i)), x, x + wd), y + h * j / 6); g.lineTo(from, y + h); g.fill();
    });
  }

  function buildNorm() {
    seed(10100); N = { pose: actor(KID, KID_MOVES, fuss), look: F.gaze(240), sprites: [], lock: [0, 0], late: { x: spring(1.7, 0.24), y: spring(2, 0.24), a: spring(1.8, 0.24), tail: spring(1.5, 0.16), whip: spring(3.2, 0.16), lean: spring(3, 0.13), nose: spring(3.6, 0.16), long: spring(5, 0.17), eyeX: spring(0.9, 0.8), eyeY: spring(0.9, 0.8), toy: spring(1.3, 0.12) } };
    // a bicorne that happens to be hair: two wings of locks swept out from the crown. his mother has given up
    N.hair = blot('-60,-34! -80,-58! -86,-42 -104,-22! -106,-40 -114,-54! -122,-30 -146,-6! -143,-28 -150,-46! -162,-18 -190,14! -185,-12 -190,-32! -204,4 -236,38! -230,12 -232,-10! -246,16 -276,42! -270,12 -260,-18 -242,-52 -218,-80! -248,-78! -214,-104 -172,-126! -196,-142! -154,-142 -110,-150 -82,-155! -98,-174! -56,-161 -22,-163! 0,-174! 18,-162 52,-160! 82,-173! 92,-153 132,-146! 186,-146! 168,-129 206,-108! 252,-88! 246,-62 258,-30 268,0 280,40! 252,20 236,-8! 236,14 238,36! 208,8 194,-30! 190,-10 192,12! 164,-16 152,-44! 146,-26 148,-8! 124,-30 114,-54! 108,-38 106,-22! 88,-42 80,-58! 60,-36! 0,-60', { rough: 0.9, step: 9 });
    N.shine = thin(merge(...['-246,8,3 -226,-44,15 -178,-92,9 -128,-118,3|7', '-196,-2,3 -176,-44,13 -132,-86,7 -96,-104,2|6', '-128,-132,4 -84,-148,11 -34,-154,5|5', '216,-34,3 192,-78,13 150,-110,7 118,-122,2|6', '48,-151,4 92,-144,9 134,-126,3|4', '-104,-40,3 -90,-80,10 -54,-112,5 -34,-122,1|5', '104,-42,3 90,-80,9 58,-110,4|4'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 2.3 }); })), 5);       // combed outwards from the crown, like everything he says
    N.rim = thin(all(['-100,-168,.5 -112,-160,3.4 -130,-155,.5', '-197,-138,.5 -192,-132,4.2 -180,-127,.5', '-214,-102,.5 -228,-92,4.4 -243,-80,.5', '-226,-76,.5 -236,-60,4.6 -248,-40,.5', '-258,-26,.5 -263,-8,4 -270,14,.5', '90,-162,.5 97,-151,3.4 112,-147,.5', '164,-141,.5 176,-139,3.8 171,-129,.5', '206,-103,.5 222,-95,4.6 242,-86,.5', '244,-76,.5 244,-60,4.6 251,-42,.5', '256,-28,.5 262,-8,4.2 270,16,.5'], brush, { rough: 0.9, step: 4 }), 2);      // the lamp is behind him, and here and there it finds the edge of it
    N.sheen = merge(blot('-262,14! -244,-34 -206,-82 -150,-116 -92,-138 -34,-150! -70,-126 -112,-104 -146,-76 -164,-44 -172,-20! -196,-44 -206,-12 -222,16! -226,-14 -236,-18!', { rough: 1.4, step: 8 }), blot('62,-150! 118,-140 168,-116 210,-82 236,-46! 202,-62 170,-84 132,-108 96,-126!', { rough: 1.2, step: 8 }), feather('-160,-54 -146,-76 -112,-104 -70,-126 -34,-150', { n: 17, len: [12, 34], w: 9, dir: 0.75 }), feather('236,-46 202,-62 170,-84 132,-108 96,-126', { n: 12, len: [8, 22], w: 7, dir: 1.9 }));
    N.stray = thin(all(['-262,24,5 -278,44,3.4 -274,60,.5', '272,26,5 286,46,3.2 282,60,.5', '-180,-134,4 -200,-152,3 -198,-168,.4', '166,-147,5 194,-160,3.4 214,-158,.5'], brush, { rough: 0.2 }), 3);
    // a rosette, first prize
    N.badge = [form(pleats(13, 25, 31.5), { w: [2.2, 3.8], shade: 1.2, rough: 0.4, step: 3 }), blot(pleats(13, 18, 20.6), { rough: 0.3, step: 3 }), form('-13,16! -23,58! -13,50! -4,60! 1,18!', { w: [2, 3.4] }), form('13,16! 25,56! 14,49! 6,59! -1,18!', { w: [2, 3.4] }), blot('-14,8! 14,8! 13,48! 0,42! -12,48!')]; N.folds = merge(rays(13, 20, 26.5, 2.2), brush('-12,26,.6 -14,40,2.2 -15,50,.6', { rough: 0.2 }), brush('10,26,.6 14,38,2.2 16,48,.6', { rough: 0.2 }));
    // the face
    N.face = form('-60,-46 -69,-10 -66,24 -54,54 -30,77 0,85 30,77 54,54 66,24 69,-10 60,-46 0,-62', { w: [1.6, 4.4], shade: 0.6 });
    N.cheek = blot('10,-90! 7,-50 13,-22 8,4 5,22! 24,27 38,40 34,56 22,66! 33,74 24,104! 110,104! 110,-90!', { rough: 0.6 }); N.cheekFe = merge(feather('12,23 27,29 38,42', { n: 5, len: [10, 18], w: 6, dir: Math.PI + 0.55 }), feather('11,-50 12,-22 8,4 6,18', { n: 7, len: [5, 13], w: 5, dir: Math.PI }), feather('31,70 25,84 24,92', { n: 5, len: [9, 20], w: 6, dir: Math.PI - 0.2 }), feather('-69,-8 -67,24 -54,56 -34,78', { n: 12, len: [7, 17], w: 5, dir: 0.1 }), feather('-60,-36 -46,-44 -30,-46', { n: 4, len: [7, 13], w: 6, dir: 1.3 })); N.freckles = spatter(-45, 36, 0, 6, 14, 8, 1.7, 14); N.blush = blot('-80,16! -62,14 -46,22 -39,36 -44,50 -60,58 -90,54!');       // the light gets past his nose once, on the cheekbone
    N.fringe = merge(blot('-88,-74! 88,-74! 88,-14! 74,-20 62,-46! 46,-40 26,-58! 8,-50 -10,-61! -24,-50 -44,-58! -54,-36 -70,-22! -86,-30!', { rough: 0.6 }), brush('12,-66,17 0,-50,14 -11,-38,9.5 -9,-28,6 1,-27,3.4 4,-34,.8', { rough: 0.3 }));
    N.gloom = blot('-110,-110! 110,-110! 100,20! 80,34 64,18! 44,30 28,16! 12,28 0,20! -14,30 -32,16! -48,30 -64,18! -82,32 -100,18!', { rough: 0.9 });
    N.ear = form('0,-16 -16,-22 -26,-6 -20,14 -6,24 4,12', { w: [2, 5], shade: 2.4 }); N.earLn = merge(brush('-4,-10,.8 -17,-9,3.6 -11,11,.8'), brush('-6,2,.5 -12,2,2.4 -8,14,.6'));
    N.nose = form('-8,-8 -11,16 -21,36 -23,52 -13,63 0,60 12,63 23,52 20,36 11,16 8,-8 0,-12', { w: [1.4, 4.6], shade: 0.6, rough: 0.5 }); N.noseSh = blot('4,-14! 8,36! 5,66! 50,66! 40,-14!'); N.nostril = merge(brush('-19,52,.8 -12,48,3.8 -6,56,.8'), brush('18,52,.6 12,48,3.4 7,55,.8'), brush('-15,30,.4 -18,40,2 -17,48,.4'), brush('-8,24,.4 -11,33,1.8 -11,40,.4')); N.noseTip = blot('-40,80! -26,30 -10,27 6,31 13,34 14,70!', { rough: 0.8 });
    // what he wears
    N.body = form('-30,58! -62,72 -92,92 -108,130 -114,260! 114,260! 108,130 92,92 62,72 30,58! 0,70', { w: [2, 4.6], shade: 0.8 }); N.bodySh = blot('36,40! 48,80 42,120 52,170 44,270! 140,270! 140,40!', { rough: 1.2 }); N.shirt = form('-26,62! -36,84 0,128! 36,84 26,62! 0,80', { w: [1.4, 3] }); N.tie = blot('-9,86! 9,86! 5,102! 15,150! 0,166! -15,150! -5,102!'); N.tieLn = all(['-6,108,1 7,118,4', '-10,126,1 11,138,4.2', '-12,142,1 6,154,3.4'], brush, { rough: 0.3 });
    N.knit = all(['-40,78,.8 -30,120,4 -26,240,3.4', '40,78,.8 30,120,4 26,240,3.4', '-88,104,.6 -80,150,3 -84,230,1', '88,104,.6 80,150,3 84,230,1'], brush, { rough: 0.5 }); N.ribs = merge(feather('-100,110 -74,84 -46,70', { n: 9, len: [10, 26], w: 3.4, dir: 1.9 }), feather('56,74 76,84 92,98', { n: 6, len: [9, 20], w: 3, dir: 1.4 }));       // wool catches the light on his shoulders
    // the emperor's glove, side on: back of the hand, whatever shadow falls on it, the hem
    N.back = form('-24,-17! -4,-23 20,-23 35,-13 37,4 31,20 16,31 -4,33 -22,27! -26,6', { w: [1.8, 4.8], shade: 1.1, rough: 0.5 }); N.dusk = blot('15,-70! 10,-40 17,-24 10,-8 16,6 8,20 15,36 9,70! 120,70! 120,-70!', { rough: 0.8 }); N.hem = form('-40,-27! -24,-25! -21,0 -24,33! -40,35! -44,4', { w: [1.8, 4.6], shade: 1, rough: 0.5 });
    // the back of a hand that hangs over the page. 0,0 is the middle of the knuckles, the wrist is above
    N.paw = form('33,-114! 4,-104 -24,-86 -45,-62 -56,-40 -53,-22! -32,-20 -4,-12 24,-10 47,-14! 51,-30 53,-50 58,-68 61,-85!', { w: [2, 5], shade: 0.85, rough: 0.5 }); N.pawSh = blot('36,-140! 34,-88 39,-62 40,-40 47,-16 50,20! 90,20! 90,-140!');
    // what lands on him
    N.tome = [form('-104,34! -52,-34! 0,-54! 52,-34! 104,34! 60,20! 0,-14! -60,20!', { w: [2.6, 6], shade: 1.4, rough: 0.8 }), blot('0,-54! 14,-50! 20,-6! 0,-14!', { rough: 0.8 }), blot('56,24! 110,42! 56,-40! 72,4!'), form('-116,42! -58,-34! 0,-60! 58,-34! 116,42! 100,38! 52,-28! 0,-49! -52,-28! -100,38!', { w: [2, 5], shade: 1.4, rough: 0.8 })];
    N.fort = FORT.map((box, i) => F.sprite((g) => fort(g, i), box)); N.toys = [DRY, RICH].map((T) => F.sprite((g) => pony(g, T), [-74, -118, 62, 14]));
    N.sock = form('-14,-3! 14,-5! 15,14 16,30 24,42 40,47 53,54 57,66 51,77 36,81 14,80 -4,77 -17,66 -20,50 -16,32 -15,14', { w: [3, 6], shade: 0.9, rough: 0.5 }); N.sockLn = merge(brush('-19,37,2 1,48,3.4 7,62,3.4 3,82,2', { rough: 0.2 }), brush('45,45,2 37,58,3.4 38,70,3.4 43,84,2', { rough: 0.2 }), brush('-12,2,.6 0,5,2 12,1,.6', { rough: 0.2, seed: 10170 })); N.wood = [form('-5,66! -5,-58! 0,-72! 5,-58! 5,66!', { w: [1.8, 3.6] }), form('-6,66! 6,66! 6,80! -6,80!', { w: [1.8, 3.4] })];
    N.helm = form('-84,132! -90,20 -82,-44! 0,-66 82,-44! 90,20 84,132! 0,146', { w: [3, 6.5], shade: 0.6 }); N.helmSh = blot('26,-80! 34,0 24,60 34,160! 120,160! 120,-80!', { rough: 1 }); N.helmLn = brush('-82,-44,2 0,-28,5.4 82,-44,2');
    N.sprites.push(...N.fort, ...N.toys); buildToys();
  }
  /* the World, 1:1 */
  function atlas(g, T) { N.tome[0].draw(g, T.skin, INK); N.tome[1].fill(g, INK); N.tome[2].fill(g, INK); N.tome[3].draw(g, T.cover, INK); }
  /* on wheels. it has been looking the other way since the lesson began, surely. its eye is not in the picture, that one is alive */
  function pony(g, T) {
    seed(10900); brush('34,-60,5 48,-56,9 52,-40,7 46,-26,1.5', { rough: 0.6 }).fill(g, INK);
    const f = form('-24,-14! -25,-32 -31,-42 -38,-52 -37,-62! -46,-59 -58,-56 -65,-61 -64,-71 -53,-81 -45,-93 -38,-100! -35,-110! -28,-99! -19,-93 -10,-79 -2,-67 14,-65 30,-64 39,-54 37,-42 35,-28 36,-14! 23,-14! 22,-30 15,-38 0,-39 -7,-32 -9,-14!', { w: [2.2, 5], shade: 0.9, rough: 0.6 }); f.draw(g, T.horse, INK); f.within(g, () => blot('-12,-41! 8,-40 24,-46 34,-60! 60,-60! 60,-10! 31,-10! 29,-28 19,-39! 2,-39! -6,-32 -8,-10! -14,-10! -15,-28!', { rough: 0.7 }).fill(g, INK));
    form('0,-68! 24,-67! 27,-50 14,-44 1,-51!', { w: [1.6, 3.4] }).draw(g, T.saddle, INK); line(g, [[2, -63, 0.8], [13, -60, 3], [24, -62, 0.8]], T.stitch); line(g, [[6, -50, 0.8], [15, -48, 2.4], [24, -53, 0.8]], T.stitch); line(g, [[13, -46, 6], [14, -37, 6]], INK); line(g, [[13, -46, 2.8], [14, -38, 2.6]], T.trim);
    blot('-39,-101! -28,-99 -15,-85 -6,-69 5,-65! -4,-58! -14,-60 -12,-67! -24,-68 -20,-77! -32,-79 -28,-87! -40,-86 -47,-92! -40,-94!', { rough: 0.6 }).fill(g, INK); line(g, [[-51, -80, 3.6], [-46, -70, 3.6], [-48, -58, 3.2]], INK); dot(g, -47.5, -70, 3.6, 3.6, INK); dot(g, -47.5, -70, 1.8, 1.8, T.trim); line(g, [[-64, -61.5, 0.6], [-57, -60, 2], [-52, -62, 0.6]], INK);
    dot(g, -61, -66, 2, 2.8, INK, 0.4); form('-46,-16! 46,-16! 47,-8! -47,-8!', { w: [2, 3.6] }).draw(g, T.trim, INK);
    for (const x of [-30, 30]) { dot(g, x, -4, 11.5, 11.5, INK); dot(g, x, -4, 7.8, 7.8, T.trim); for (let i = 0; i < 2; i++) at(g, x, -4, i * Math.PI / 2 + 0.5, 1, () => { g.fillStyle = INK; g.fillRect(-8, -1.5, 16, 3); }); }
  }

  /* tall bored eyes with a projector square in them. o: lid, low, slant, pupil, look, wince, glow, dark: it is the one in the shadow */
  function owlEye(g, x, y, f, o, T) {
    at(g, x, y, 0, f, () => {
      if (o.wince > 0.5) { line(g, [[-24, -13, 1.6], [-2, -2, 8], [19, 4, 9, 1], [0, 8, 7], [-22, 17, 1.4]], INK); return; }
      line(g, [[-20, 26, 0.8], [-4, 34.5, 4.2], [15, 28, 0.8]], o.dark ? T.skin : INK); if (!o.dark) line(g, [[-14, 35, 0.8], [-1, 42.5, 3.6], [13, 37, 0.8]], INK);       // up late, reading, with a torch
      const rx = 22, ry = 25; g.lineJoin = 'round';
      if (o.lid > 0.93) { line(g, [[-25, 2, 1.4], [-10, 11, 6.5], [8, 11, 7], [24, 1, 1.4]], INK); return; }
      const lid = -ry + ry * 2 * o.lid * 0.86, a = o.slant * 9, oval = (k) => { g.beginPath(); g.ellipse(0, 0, rx + k, ry + k, 0, 0, TAU); };
      oval(2.5); g.fillStyle = INK; g.fill(); oval(0); g.fillStyle = o.glow || T.eye; g.fill(); g.save(); oval(0); g.clip();
      const r = 3 + 17 * o.pupil, px = o.look.x * 10 * f, py = o.look.y * 11 + 2; if (T.iris && !o.glow) dot(g, px, py, r + 3.6, r * 1.08 + 3.6, T.iris); dot(g, px, py, r, r * 1.08, INK); if (r > 6) { g.fillStyle = T.eye; g.save(); g.translate(px, py); g.rotate(-0.1); g.fillRect(-r * 0.62, -r * 0.66, r * 0.62, r * 0.5); g.restore(); }
      const up = o.low * 40, sill = (k) => { g.moveTo(-40, ry - o.low * 26 + 4 - k); g.quadraticCurveTo(0, ry - up - k, 40, ry - o.low * 26 + 4 - k); }; if (up > 9) { g.beginPath(); sill(0); g.lineTo(40, 50); g.lineTo(-40, 50); g.fillStyle = o.under || T.skin; g.fill(); g.beginPath(); sill(0); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
      g.restore(); if (up > 1 && up <= 9) { g.save(); g.beginPath(); sill(2); g.lineTo(40, 50); g.lineTo(-40, 50); g.clip(); oval(2.5); g.fillStyle = INK; g.fill(); g.restore(); }
      g.save(); g.beginPath(); g.moveTo(-40, -50); g.lineTo(40, -50); g.lineTo(40, lid + a + 2); g.quadraticCurveTo(0, lid - 5, -40, lid - a); g.clip(); oval(2.5); g.fillStyle = INK; g.fill(); g.restore();      // the lid is a little bigger than the eye, or a pale hair of it shows all round
    }, 1);
  }
  /* they lie on the fringe, so they bring a rim of skin along. On the dark side of the face they are light */
  function eyebrow(g, x, d, up, a, col, rim) { const q = (w) => [[x - d * 31, -23 - up - a * 8, 1.2 + w * 0.5], [x - d * 16, -33 - up - a * 5, 11 + w], [x + d * 6, -29 - up + a * 7, 12 + w], [x + d * 24, -21 - up + a * 14, 5 + w]]; if (rim) line(g, q(6.5), rim); line(g, q(0), col); }

  /* the cowlick: asks a question until it gets an answer */
  const lockAt = (t, k, blow, sway) => { const w = Math.sin(t * 2.3) * 6 * (1 - k) + Math.sin(t * 31) * 2.4 * clamp(k) + sway, up = lerp(1, 1.4, k); return (x, y, q, c) => { const v = -y / 120; return [lerp(x, x * 0.12 + 2, k) + w * v * (0.4 + 0.6 * v), -140 + y * 0.74 * up * (1 - blow * 0.4) + Math.abs(w) * v * v * 0.24, q * 0.92, c]; }; };
  function cowlick(g, t, k, blow, sway, T) {
    const P = lockAt(t, k, blow, sway);
    line(g, [P(-8, 14, 40), P(-6, -22, 27), P(6, -52, 21), P(30, -78, 18), P(26, -112, 17), P(-8, -120, 15), P(-28, -98, 11), P(-20, -78, 4)], INK);
    line(g, [P(-13, -8, 0.8), P(-2, -48, 4.6), P(22, -78, 0.8)], T.shine || T.sheen);
  }
  /* a train track across the top teeth, which are h high: one wire, five brackets */
  function braces(g, m, h) { const w = m.w, cy = 2 * m.top - (m.l + m.r) / 2, P = (k) => { const v = 1 - k; return [w * (k * k - v * v) + 2 * v * k * (m.skew || 0) * w * 0.6, v * v * m.l + 2 * v * k * cy + k * k * m.r + h * 0.5]; }, z = Math.min(5.4, w * 0.2); g.beginPath(); for (let i = 1; i <= 11; i++) g.lineTo(...P(i / 12)); g.lineWidth = 2.8; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; for (let i = 0; i < 5; i++) { const [x, y] = P((i + 0.8) / 5.6); g.fillRect(x - z / 2, y - z / 2, z, z); } }
  /* clenched: the line on which the upper teeth stand on the lower ones, and four gaps across it */
  function bite(g, m, ink) {
    const w = m.w, cy = 2 * m.top - (m.l + m.r) / 2, P = (k, z) => { const v = 1 - k, u = v * v * m.l + 2 * v * k * cy + k * k * m.r, d = lerp(m.l * v + m.r * k, m.top + m.open, Math.pow(4 * k * v, 0.55)) + 3; return [w * (k * k - v * v) + 2 * v * k * (m.skew || 0) * w * 0.6 * (1 - z), lerp(u, d, z)]; };
    if (m.open > 7) line(g, [0.05, 0.25, 0.5, 0.75, 0.95].map((k, i) => [...P(k, 0.52), [1, 3.2, 3.6, 3.2, 1][i]]), ink); if (m.open > 12 || m.open <= 7) for (const k of m.open > 7 ? [0.22, 0.4, 0.6, 0.78] : [0.34, 0.62]) line(g, [[...P(k, 0), 3], [...P(k, 1), 3]], ink);       // a small mouth has room for one or the other
  }
  /* it hangs over the wall. It was a famous drawing once. a which way it points, k how long it is */
  const nose = (g, a, k, T) => at(g, 0, 0, a, 1 - 0.18 * (k - 1), () => { N.nose.draw(g, T.skin, INK); N.nose.within(g, () => { if (T.blush) N.noseTip.fill(g, T.blush); N.noseSh.fill(g, INK); }); if (k < 1.3) N.nostril.fill(g, INK); }, k);
  /* THE END, with him still in it. When it lets go it drops behind the wall */
  function theEnd(g, t, a, k, nip, T) {
    const gone = 1 - clamp(nip), snap = clamp((1.3 - nip) * 4), x = 4 - Math.sin(a) * 56 * k, y = 6 + Math.cos(a) * 56 * k;
    at(g, x + 46 * gone, y - 60 * gone + 420 * gone * gone, 0.16 + Math.sin(t * 9) * 0.04 + gone * 1.6, 0.94, () => {
      g.fillStyle = INK; g.beginPath(); g.moveTo(-24, -38); g.lineTo(98, -46); g.lineTo(102, 40); g.lineTo(-24, 38); g.fill();
      g.fillStyle = PAPER; g.beginPath(); g.moveTo(-21, -34); g.lineTo(-9, -35); g.lineTo(-9, 34); g.lineTo(-21, 34); g.fill(); g.fillStyle = INK; for (let i = 0; i < 4; i++) g.fillRect(-21, -23 + i * 14, 12, 3.4);
      g.fillStyle = T.gilt; g.fillRect(2, -35, 88, 4); g.fillRect(2, 29, 88, 4); letters(g, 'THE', 46, -14, 27, -0.04, T.gilt, 'Thick'); letters(g, 'END', 46, 13, 31, -0.04, T.gilt, 'Thick');
    });
    if (!gone && snap) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (t * 1.7 + i / 3 + (d > 0 ? 0.2 : 0)) % 1; F.drop(g, d * (52 + u * 44), -4 - Math.sin(u * 2.8) * 34 + u * 26, 6.4 * (1 - u * 0.4), d > 0 ? -0.6 + u * 2 : Math.PI + 0.6 - u * 2, PAPER, INK); }
  }
  /* one size fits Richard the Lionheart. The hair has to come out somewhere */
  function helmet(g, k, look, pupil, T) {
    at(g, 0, -26 - 210 * (1 - k), 0.3 * (1 - k), 1, () => {
      N.helm.draw(g, T.steel, INK); N.helm.within(g, () => N.helmSh.fill(g, INK)); N.helmLn.fill(g, INK); g.fillStyle = INK; g.fillRect(-74, 4, 148, 44); g.fillRect(-9, 40, 18, 92);
      g.save(); g.beginPath(); g.rect(-71, 7, 142, 38); g.clip(); for (const x of [-31, 31]) { dot(g, x, 27, 24, 26, T.eye); dot(g, x + look.x * 12, 28 + look.y * 9, 3 + 12 * pupil, 3 + 12 * pupil, INK); } g.restore();
      g.fillStyle = INK; for (const d of [-1, 1]) for (let i = 0; i < 6; i++) dot(g, d * (28 + (i % 3) * 14), 72 + (i / 3 | 0) * 18, 4, 4, d > 0 ? T.steel : INK);
    });
  }

  // ---- hands
  const wool = (g, q, T, o) => tube(g, q, T.cloth, { w: [2.6, 3.6], ink: T.rim, ...o });
  const cuff = (g, x0, y0, x1, y1, w, T) => tube(g, [[x0, y0, w], [x1, y1, w * 0.97]], T.shirt, { w: [2.4, 4.4], blunt: 0.12 });
  /* four fingers over the wall, the first one nearest to his face. k: 0 not there .. 0.5 the tips look over it .. 1 a good grip */
  const GRIP = [[0, 0, 15.6, 25, 0.05], [16.6, -3, 16.6, 30, 0.02], [33.4, -1.5, 15.6, 27, -0.03], [49, 3, 12.8, 19, -0.1]];
  function fingers(g, x, y, d, k, T, drum) {
    const ink = T.ink || INK;
    for (let i = 3; i >= 0; i--) {
      const [a, b, w, l, r] = GRIP[i], up = drum(i), top = lerp(22, -8, clamp(k * 2)) - up * 3, tip = top + lerp(10, l + 8, clamp(k * 2 - 1)) - up * 9;
      at(g, x + d * a, y + b, r * d, 1, () => {
        tube(g, [[0, top + 2, w * 0.96], [d * 0.6, lerp(top, tip, 0.45), w * 1.04], [0, tip - w * 0.4, w * 0.86]], T.skin, { w: [2, 4.2], round: 1, blunt: 1.05, ink }); line(g, [[-w * 0.24, tip - w * 0.36, 1], [0, tip - w * 0.62, 3.2], [w * 0.24, tip - w * 0.36, 1]], ink);      // so that one can tell them from a row of teeth
      });
    }
  }
  /* shadow down the side of a finger that is away from the light, wherever the hand points */
  const dusky = (ang, ink = INK) => (g, s, M) => { const n = s.length, d = M[n >> 1][0] * Math.cos(0.8 - ang) + M[n >> 1][1] * Math.sin(0.8 - ang) > 0 ? 1 : -1, to = (i, k) => { const a = Math.floor(i), b = Math.min(n - 1, a + 1), u = i - a, z = k * lerp(s[a][2], s[b][2], u) * d; g.lineTo(lerp(s[a][0], s[b][0], u) + M[a][0] * z, lerp(s[a][1], s[b][1], u) + M[a][1] * z); }; g.beginPath(); for (let i = 0; i < n; i++) to(i, lerp(0.5, 0.26, Math.sin(Math.PI * i / (n - 1)))); for (let i = n - 1; i >= 0; i--) to(i, 0.8); g.closePath(); g.fillStyle = ink; g.fill(); };
  /* The white glove. 0,0 is the back of the hand, +x where it points, ang how it lies in the picture, so that the light stays where it is.
     p.f index, middle, ring, little: 0 folded .. 1 straight; p.th the thumb: 0 along the index .. 1 away; p.fan
     palm: we see the inside of it. Then it has no darts, the thumb is in front, and folded fingers lie on the palm. On the back of a hand the thumb comes from behind */
  const ROOT = [[24, -13], [27, -1], [24, 11], [14, 22]], FOLD = [[42, -9], [42, 4], [36, 16.5], [26, 27.5]], LONG = [[86, -17], [90, 0], [83, 17], [68, 33]], FAT = [18.5, 18, 17, 14.5];
  function mitt(g, p, ang, T, H = T, palm) {
    const ink = T.ink || INK, o = { w: [1.6, 4.4], shade: 0.9 - ang, ink }, q = { ...o, inside: dusky(ang, ink) };
    for (let i = 3; i >= 0; i--) {
      const k = clamp(p.f[i], 0, 1.15), a = p.fan * (i - 1.3) * 0.2, [rx, ry] = ROOT[i], [fx, fy] = FOLD[i], [lx, ly] = LONG[i], w = FAT[i], l = Math.hypot(lx - rx, ly - ry), b = Math.atan2(ly - ry, lx - rx) + a, ex = lerp(fx, rx + Math.cos(b) * l, k), ey = lerp(fy, ry + Math.sin(b) * l, k);
      if (k < 0.3) { if (!palm) tube(g, [[rx - 6, ry, w], [ex, ey, w * 1.1]], T.glove, { ...o, blunt: 0.95 }); }
      else { const mx = lerp(rx, ex, 0.56), my = lerp(ry, ey, 0.56) - (1 - k) * 9; tube(g, [[rx - 6, ry, w * 1.02], [mx, my, w * 0.98], [ex, ey, w * 0.8]], T.glove, { ...q, blunt: 1.15 }); }
    }
    const u = lerp(-0.1, -1.2, p.th), jx = 5 + Math.cos(u) * 23, jy = -15 + Math.sin(u) * 23, thumb = () => tube(g, [[-9, -11, 18], [jx, jy, 17], [jx + Math.cos(u + 0.22) * 18, jy + Math.sin(u + 0.22) * 18, 13.5]], T.glove, { ...q, blunt: 1.15 });
    if (!palm) thumb(); N.back.draw(g, T.glove, ink); N.back.within(g, () => at(g, 2, 4, 0.785 - ang, 1, () => N.dusk.fill(g, ink)));
    if (!palm) for (let i = 0; i < 3; i++) line(g, [[-8 - i, -7 + i * 11, 0.6], [6 - i, -8 + i * 11.6, 3], [19 - i * 3, -7 + i * 11, 0.6]], ink);       // three darts, like every glove in every museum, and like there on the back only
    else if (p.f[1] < 0.3) {                                               // a fist from the inside: the fingers come over the top and end on the palm, the thumb lies across them
      for (let i = 3; i >= 0; i--) { const [fx, fy] = FOLD[i], w = FAT[i]; if (p.f[i] < 0.3) tube(g, [[fx - 2, fy, w], [fx - 16, fy, w], [fx - 31, fy - 0.6, w * 0.9]], T.glove, { ...o, round: 1, blunt: 1 }); }
      tube(g, [[-12, -9, 20], [6, -16, 19], [16, -4, 17], [17, 11, 14]], T.glove, { ...q, blunt: 1.15, root: 16 });
    } else { thumb(); dot(g, -9, -7.6, 9.6, 8, T.glove); }
    N.hem.draw(g, H.hem, ink);
  }
  /* A hand that has hold of the page, seen from this side: the arm comes over from behind, four fingers are bent over the edge, the thumb is on the other side of the paper.
     0,0 is on the edge under the knuckles. lean: how far the wrist lies over to the right. c {fill, ink, glove}.
     o: drum(i) lifts finger i (3 is the index), grab 0..1 clings, free: it is in the air, and the thumb shows */
  const shady = (ink) => (g, s, M) => { const n = s.length - 1; g.beginPath(); for (let i = 0; i <= n; i++) { const k = 0.5 - 0.2 * Math.sin(Math.min(1, i / n * 1.15) * Math.PI); g.lineTo(s[i][0] - M[i][0] * s[i][2] * k * M.d, s[i][1] - M[i][1] * s[i][2] * k * M.d); } for (let i = n; i >= 0; i--) g.lineTo(s[i][0] - M[i][0] * s[i][2] * 0.7 * M.d, s[i][1] - M[i][1] * s[i][2] * 0.7 * M.d); g.closePath(); g.fillStyle = ink; g.fill(); };      // one calm shadow down the right side of a finger
  const OVER = [[-40, -28, -48, 8, -48, 27, 20.5], [-15, -21, -18, 11, -17, 38, 23.5], [11, -17, 12.5, 12, 14, 43, 24], [35, -19, 40, 10, 42, 35, 22.5]], EDGE = 17;       // each finger: its knuckle, the joint on the edge of the paper, the tip, how thick. They are short on this side: most of a finger is spent on going round the corner
  const wristOf = (x, y, k, lean) => [x + Math.sin(lean) * 66 * k, y - (42 + Math.cos(lean) * 66) * k];
  function holds(g, x, y, k, lean, c, o = {}) {
    const { fill, ink } = c, lift = o.drum || (() => 0), grab = o.grab || 0, q = { w: [2, 4.4], shade: 0.85, ink, blunt: 1.05, root: 30, inside: (c2, s, M) => { M.d = M[s.length >> 1][0] > 0 ? -1 : 1; shady(ink)(c2, s, M); } };
    const half = (y0, fn) => { g.save(); g.beginPath(); g.rect(-160, y0, 320, 200); g.clip(); fn(); g.restore(); };
    const bent = (u, v, z) => { const a = (lean - 0.62) * smooth(-24, -80, v), e = Math.cos(a), f = Math.sin(a); z[0] = u * e - (v + 42) * f; z[1] = -42 + u * f + (v + 42) * e; };        // the knuckles stay over the edge, the wrist goes where the sleeve is
    at(g, x, y, 0, k, () => {
      const P = OVER.map(([kx, ky, jx, jy, tx, ty, w], i) => { const u = lift(i), s = (i - 1.4) * grab * 3; return { u, w, r: i < 3 ? 1.2 : 1.08, kx: i < 3 ? kx : kx - 1, ky: i < 3 ? ky : ky - 4, jx: jx + s * 0.4, jy: jy - 9 * u, tx: tx + s, ty: ty - w * 0.42 - 22 * u + 3 * grab }; });
      const finger = (f, col, z, dx = 0, dy = 0) => tube(g, [[f.kx + dx, f.ky + dy, f.w * f.r], [f.jx + dx, f.jy + dy, f.w * 1.05], [f.tx + dx, f.ty + dy, f.w * 0.84]], col, z);
      if (!o.free) half(EDGE, () => { for (const f of P) finger(f, ink, { w: [0, 0], blunt: 1.05 }, 4 + 8 * f.u, 5 + 6 * f.u); });
      const thumb = () => tube(g, [[30, -56, 30], [58, -40, 27], [67, -10, 24], [62, 24, 18]], fill, { ...q, root: 0 });
      if (o.free) thumb();
      N.paw.draw(g, fill, ink, bent); N.paw.within(g, () => N.pawSh.fill(g, ink), bent);
      for (const f of P) finger(f, fill, q);        // the knuckle belongs to the hand: the line of a finger only begins where it leaves it
      for (const f of P) line(g, [[f.jx - f.w * 0.36, f.jy + 1, 0.6], [f.jx - 1, f.jy - 3, 4], [f.jx + f.w * 0.26, f.jy + 0.5, 0.6]], ink);       // where it bends
      if (c.glove) for (const b of [[4, -72, -8, -54, -20, -38], [16, -68, 9, -50, 3, -32], [28, -64, 26, -47, 24, -30]]) line(g, [[b[0], b[1], 0.8], [b[2], b[3], 4], [b[4], b[5], 0.8]], ink);
    });
  }
  /* the sock, on the end of the pencil. It is white and it hangs. 0,0 is where his fist goes round the wood, tilt: how the pencil leans in the picture */
  function whiteSock(g, T, t, tilt) {
    at(g, 0, -40, 0, 1, () => { N.wood[0].draw(g, T.wood, INK); N.wood[1].draw(g, T.band, INK); });
    at(g, 0, -106, -tilt + Math.sin(t * 4.6 - 1.2) * 0.13, 1, () => { N.sock.draw(g, T.sock, INK); N.sock.within(g, () => { line(g, [[-24, 13, 9], [0, 15.5, 9], [24, 12, 9]], T.band); N.sockLn.fill(g, INK); }); });
  }
  const PALM = (T) => (T === DRY ? { fill: PAPER, ink: INK, nail: INK, hi: PAPER } : { fill: C.pale, ink: INK, nail: INK, hi: C.pale });
  /* His fist round something: the pencil with the sock, the lock of his hair. x, y is the middle of the fist, lean how the thing stands in it, r half how thick it is, w where his wrist is.
     First the palm, then the sleeve, then the thing, then the fingers that go across it */
  function inFist(g, p, x, y, lean, r, w, thing) {
    const k = 0.92, c = Math.cos(lean) * k, d = Math.sin(lean) * k, wx = x + w[0] * c - w[1] * d, wy = y + w[0] * d + w[1] * c, [ex, ey] = p.elbow, l = Math.hypot(wx - ex, wy - ey) || 1, u = (wx - ex) / l, v = (wy - ey) / l, o = { r, wrist: w, slim: 0.96, part: 'behind' };
    paint(g, SKIN, x, y + 30, x, y - 60, (T) => at(g, x, y, lean, k, () => F.hold.shaft(g, PALM(T), o)));
    paint(g, CLOTH, ex, ey, wx, wy, (T) => { wool(g, [[ex, ey, 48], [lerp(ex, wx, 0.55), lerp(ey, wy, 0.55), 43], [wx - u * 14, wy - v * 14, 37]], T, { round: 1, blunt: 0.2 }); cuff(g, wx - u * 20, wy - v * 20, wx + u * 5, wy + v * 5, 38, T); });
    thing(); o.part = 'front';
    paint(g, SKIN, x, y + 30, x, y - 60, (T) => at(g, x, y, lean, k, () => F.hold.shaft(g, PALM(T), o)));
  }
  /* the bare arm, up in the air: behind the wall, in front of him. lock: {x, y, a, draw} his hair, where a hand can take hold of it */
  function bareArm(g, t, p, lock) {
    if (p.white > 0.5) { const [x, y] = p.hand, a = p.wrist + 1.6; inFist(g, p, x - 39, y - 12, a, 5.5, [36, 66], () => at(g, x - 39, y - 12, a, 1, () => whiteSock(g, wet[TOYS] > 0.5 ? RICH : DRY, t, a))); return; }
    if (p.twist > 0.9) { inFist(g, p, lock.x, lock.y, lock.a, 10, [66, 42], lock.draw); return; }
    const [hx, hy] = p.hand, [ex, ey] = p.elbow, c = Math.cos(p.wrist), d = Math.sin(p.wrist), wx = hx - d * 16, wy = hy + c * 16, over = p.wrist < -1;
    paint(g, CLOTH, ex, ey, wx, wy, (T) => { wool(g, [[ex, ey, 48], [lerp(ex, wx, 0.55), lerp(ey, wy, 0.55), 43], [lerp(ex, wx, 0.9), lerp(ey, wy, 0.9), 37]], T, { round: 1, blunt: 0.2 }); cuff(g, lerp(ex, wx, 0.86), lerp(ey, wy, 0.86), hx - d * 7, hy + c * 7, 38, T); });
    paint(g, SKIN, hx, hy, hx, hy - 90, (T) => at(g, hx, hy, p.wrist, 0.92, () => F.hand(g, p.fingers, PALM(T), { slim: 0.96, shade: c > 0.2 })));
  }
  function tuckedIn(g, t, x, y) {
    const w = Math.sin(t * 8) * 2; paint(g, CLOTH, x + 110, y + 90, x, y + 150, (T) => { wool(g, [[x + 82, y + 104, 46], [x + 112, y + 138, 46], [x + 70, y + 146, 42], [x + 40, y + 136, 38]], T, { blunt: 0.3, round: 1 }); cuff(g, x + 44, y + 137, x + 31, y + 133, 38, T); });
    paint(g, SKIN, x + 40, y, x, y, (T) => tube(g, [[x + 32, y + 134, 32], [x + 8, y + 130 + w, 34]], T.skin, { w: [2, 4.6], blunt: 0.4 })); for (const k of [0, 1]) line(g, [[x + 27, y + 127 + k * 11, 0.8], [x + 15, y + 125 + k * 11 + w, 3.4], [x + 5, y + 124 + k * 11 + w, 0.8]], INK); line(g, [[x + 4, y + 96, 2], [x + 9, y + 130, 10], [x + 2, y + 170, 2]], INK);
  }
  /* The arm that is out. It leaves over the wall by way of an elbow. w 0 out .. 0.58 home, behind the wall */
  const HOME = 0.58, away = (p, s) => Math.max(p.wall, p.gone, s.lift || 0), elbowOf = (p) => {
    const v = Stage.view, q = beside(45, -2, HIS), d = q.x + 151, near = v.side && Math.abs(d) < 30 ? 1 : 0; return [-113 + p.x * 0.25 + d * near, -112 + p.y * 0.06 + (q.y + 32) * near];      // across it goes along with the hand, or the wrist lies on the elbow and the sleeve does not know which way to point
  };
  function reach(g, t, p, s, live) {
    const w = away(p, s); if (w >= HOME) return; const fold = smooth(0, 0.4, w), down = smooth(0.3, HOME, w), q = beside(45, -2, HIS), [ex0, ey0] = elbowOf(p), high = p.aloft[1] < -50 || fold > 0.3, k = 0.88, lean = 0.62;
    const tick = p.tap ? Math.max(0, tock(t, 0.2, (i) => ((i % 7) < 4 && i & 1 ? 1 : 0), 0.05)) * p.tap * live : 0, x = q.x + p.aloft[0], y = q.y + p.aloft[1] + (s.hurt || 0) * 4 * live, page = wristOf(x, y, k, lean);
    /* When he throws himself to the left his elbow would come to lie on the wrong side of his wrist, and the sleeve folded up into a ball. As long as the two are close together it stays below and to the right, where the sleeve comes from */
    const near = 1 - smooth(20, 60, Math.hypot(page[0] - ex0, page[1] - ey0)), ex = ex0 + near * Math.max(0, page[0] + 4 - ex0), ey = ey0 + near * Math.max(0, page[1] + 4 - ey0) + down * 74;
    const wx = lerp(page[0], ex - 8, fold), wy = lerp(page[1], ey - 34, fold) + down * 150, a = Math.atan2(wy - ey, wx - ex), c = Math.cos(a), d = Math.sin(a);
    g.save(); if (down > 0) { g.beginPath(); g.rect(-420, -420, 840, 420 - 70); g.clip(); }
    if (high) paint(g, SKIN, wx, wy, wx, wy - 90, (T) => at(g, wx, wy, p.aim, -0.92, () => F.hand(g, F.hand.point, PALM(T), { slim: 0.96 }), 0.92));
    else paint(g, SKIN, wx, wy, x, y + 40, (T) => holds(g, x, y, k, lean, { fill: T.skin, ink: INK }, { grab: p.grab, free: p.aloft[1] < -8, drum: (i) => Math.max(i === 3 ? tick : 0, p.roll * live * Math.max(0, Math.sin(t * 9 + i * 0.9)) * 0.6) }));
    // The sleeve begins at his shoulder, not at the elbow: whatever of the upper arm looks over the wall is the same piece of wool
    const [ax0, ay] = N.side || [-76, 2], ax = Math.max(ax0, lerp(ax0, ex + 8, near)), u = Math.min(1, 52 / (Math.hypot(ax - ex, ay - ey) || 1)); g.save(); g.beginPath(); g.moveTo(-440, -440); g.lineTo(440, -440); g.lineTo(440, -74.5); g.lineTo(-124, -74.5); g.lineTo(-124, 300); g.lineTo(-440, 300); g.closePath(); g.clip();
    paint(g, CLOTH, ex, ey, wx, wy, (T) => { cuff(g, wx - c * 18, wy - d * 18, wx + c * 5, wy + d * 5, 44, T); wool(g, [[lerp(ex, ax, u), lerp(ey, ay, u), 46], [ex, ey, 44], [lerp(ex, wx, 0.5) - 2, lerp(ey, wy, 0.5) - 2, 43], [wx - c * 11, wy - d * 11, 41]], T, { root: 26, blunt: 0.2 }); }); g.restore();
    if (p.slam > 0.3) for (let i = 0; i < 8; i++) { const b = (i + 0.5) / 8 * TAU, r = 58 + 40 * (1 - p.slam), z = 44 * p.slam + 10, l = (n, u) => [x + Math.cos(b) * n, y + 12 + Math.sin(b) * n * 0.8, u]; line(g, [l(r, 0.8), l(r + z * 0.4, 7 * p.slam + 4), l(r + z, 0.8)], INK); }
    g.restore();
  }

  function student(g, t, s) {
    soak(t, s); const p = N.pose(s, t), live = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lit = clamp((s.morph || 0) * 6), bob = 1 - p.still, breath = Math.sin(t * 1.6);
    const x0 = p.x + Math.sin(t * 0.6) * 3 * bob, y0 = -114 + p.y - breath * 1.6 * bob - (s.beat || 0) * 3 * bob + 8 * blow, seen = N.look(s, t, x0, y0), ex = N.late.eyeX(t, seen.x) * (1 - p.lead[2]) * bob, ey = N.late.eyeY(t, seen.y) * (1 - p.lead[2]) * bob;      // the eyes are there at once, the head comes after them
    const hx = x0 + ex * 6, hy = y0 + ey * 3, tilt = p.turn * (1 - lit * 0.6) + ex * 0.03 + Math.sin(t * 0.62) * 0.012 * bob, big = 1.02 * p.size, look = { x: lerp(seen.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(seen.y, p.lead[1], p.lead[2]) * (1 - lit) }, quake = Math.max(p.quake, blow) * live;
    const lag = (v) => clamp(v, -44, 44) * live, dx = lag(N.late.x(t, hx) - hx), dy = lag(N.late.y(t, hy) - hy), da = lag((N.late.a(t, tilt) - tilt) * 190), wag = N.late.tail(t, hx * 0.9 + tilt * 60) - hx * 0.9 - tilt * 60, shut = p.gloom > 0.5 || lit > 0.5;      // how far his hair is behind
    const hold = p.tuck >= 0.5 ? 0 : p.hold, free = hold < 0.02 && p.tuck < 0.5, home = away(p, s), pinch = clamp(p.nip * 3 - 2), droop = lerp(1, 0.8, clamp((-hy - 124) / 40));
    const na = N.late.nose(t, pinch > 0 ? -1.02 - Math.sin(t * 9) * 0.03 * live : clamp(-dx * 0.012 - da * 0.004, -0.3, 0.3)) + p.sniff * 0.14 * Math.sin(t * 24), nk = N.late.long(t, pinch > 0 ? 1.5 * p.nip : droop * (1 + clamp(dy * 0.006, -0.16, 0.2))) * (1 - 0.07 * p.sniff * Math.abs(Math.sin(t * 24))), over = p.helm < 0.02 && hy > -142 && hy < -88 && pinch <= 0;
    let mouthAt = 66; const head = (fn) => at(g, hx, hy, tilt, big * (1 - blow * 0.05), fn, big * (1 - blow * 0.05) * (1 + clamp(dy * 0.0022, -0.07, 0.07)));

    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * live, 0);
    /* where on the lock his fist closes, in the picture, and that lock once more, to be drawn between his palm and his fingers. The rest of it, and the hair, stay as they are */
    const topLock = () => {
      const P = lockAt(t, N.lock[0], blow, N.lock[1]), [ax, ay] = P(-6, -22), [bx, by] = P(6, -52), z = big * (1 - blow * 0.05), zy = z * (1 + clamp(dy * 0.0022, -0.07, 0.07)), c = Math.cos(tilt), d = Math.sin(tilt), mx = lerp(ax, bx, 0.8) * z, my = lerp(ay, by, 0.8) * zy, x = hx + mx * c - my * d, y = hy + mx * d + my * c, a = tilt + Math.atan2(bx - ax, ay - by);
      return { x, y, a, draw: () => { g.save(); at(g, x, y, a, 1, () => { g.beginPath(); g.rect(-60, -46, 120, 78); }); g.clip(); head(() => paint(g, LOCKS, 0, -40, 0, -260, (T) => cowlick(g, t, N.lock[0], blow, N.lock[1], T))); g.restore(); } };
    };
    // ---- him, behind the wall
    N.side = [hx * 0.6 - 76, hy + 116]; if (home < HOME) { const [qx, qy] = elbowOf(p); paint(g, CLOTH, -60, hy, qx, qy, (T) => wool(g, [[hx * 0.6 - 76, hy + 116, 44], [lerp(hx * 0.6 - 76, qx, 0.6) - 8, lerp(hy + 116, qy, 0.6), 41], [qx, qy + smooth(0.38, HOME, home) * 74, 40]], T, { round: 1 })); }
    paint(g, CLOTH, hx - 80, hy + 40, hx + 90, hy + 190, (T) => at(g, hx * 0.6, hy, tilt * 0.3, 1, () => { N.body.draw(g, T.cloth, T.edge); N.body.within(g, () => { N.bodySh.fill(g, INK); N.ribs.fill(g, T.rim === PAPER ? PAPER : INK); }); N.shirt.draw(g, T.shirt, INK); at(g, 0, 84, clamp(-wag * 0.008, -0.3, 0.3), 1, () => { g.translate(0, -84); N.tie.fill(g, T.tie); N.tieLn.fill(g, T.tieLn); }); N.knit.fill(g, T.knit); }));
    if (free) paint(g, CLOTH, 60, -60, p.elbow[0], p.elbow[1], (T) => wool(g, [[hx * 0.5 + 74, Math.min(-20, hy + 116), 48], [p.elbow[0], p.elbow[1], 48]], T, { root: 30 }));
    if (p.tuck >= 0.5) tuckedIn(g, t, hx * 0.6 + 4, hy - 24);
    head(() => {
      const jolt = Math.max(p.curl, lit * 0.8), flat = p.helm, flop = (x, y, o) => { const d = clamp((Math.abs(x) - 50) / 200), e = d * d, u = Math.sin(t * 1.5 + x * 0.01) * 5 * bob + Math.sin(t * 9 + x * 0.02) * 3 * p.quake * live; o[0] = x * (1 + 0.02 * jolt) + dx * e - da * 0.2 * e * (y / 100); o[1] = (y + (u - jolt * 26 + dy * 1.15 + da * (x > 0 ? 0.55 : -0.55)) * d) * (1 - 0.36 * flat) + 60 * flat; };
      N.lock[0] = N.late.whip(t, jolt); N.lock[1] = N.late.lean(t, p.knock * 58 - dx * 1.1 - da * 0.6 - (p.y > 20 ? 6 : 0)); at(g, 0, 62 * flat, 0, 1, () => paint(g, LOCKS, 0, -40, 0, -260, (T) => cowlick(g, t, N.lock[0], blow, N.lock[1], T)));
      N.hair.fill(g, INK, flop); N.stray.fill(g, INK, flop); paint(g, LOCKS, 0, 40, 0, -170, (T) => { if (T.sheen) N.sheen.fill(g, T.sheen, flop); if (T.shine) { N.shine.fill(g, T.shine, flop); N.rim.fill(g, T.shine, flop); } });
      const drop = Math.max(0, p.mouth.open + s.talk * 9 - 8) * 0.9, jaw = (x, y, o) => { const k = smooth(34, 84, y); o[0] = x; o[1] = y + drop * k; }, blink = lit > 0 || p.still > 0.4 ? 0 : Math.max(F.blink(t, 4.4), p.flick, blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : null;
      paint(g, SKIN, -20, -70, 10, 100, (T) => {
        for (const d of [-1, 1]) at(g, d * 68, 4, Math.sin(t * 2.1) * 0.03 * d + clamp(dy * 0.006, -0.2, 0.2) * d, -d, () => { N.ear.draw(g, T.blush || T.skin, INK); N.earLn.fill(g, INK); }, 1);
        N.face.draw(g, T.skin, INK, jaw); N.face.within(g, () => { if (T.blush) N.blush.fill(g, T.blush, jaw); N.cheek.fill(g, INK, jaw); N.cheekFe.fill(g, INK, jaw); N.freckles.fill(g, INK); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 110 - 34, 0, 1, () => N.gloom.fill(g, INK)); }, jaw);
        N.fringe.fill(g, INK);
        for (const [i, x, f] of [[0, -31, 1], [1, 31, -1]]) owlEye(g, x, 0, f, { lid: p.helm > 0.5 ? 0 : lerp(p.lid[i], 1, blink) * (1 - lit), low: p.low[i] * (1 - lit), slant: p.slant[i], pupil: lerp(p.pupil, 0.16, lit), look: { x: lerp(look.x, i ? -1.15 : 1.15, p.cross), y: lerp(look.y, 0.9, p.cross) }, wince: p.wince * (1 - lit), glow, under: T.skin, dark: i === 1 }, T);
        for (const [i, x, d] of [[0, -31, 1], [1, 31, -1]]) { const up = p.brow[i][0] + s.talk * 4 + clamp(dy * -0.16, -5, 5); eyebrow(g, x, d, up, p.brow[i][1], shut || i ? T.skin : INK, shut || i ? null : T.skin); }
        const m = { ...p.mouth }; m.open += s.talk * 14 * Math.abs(Math.sin(t * 12)) + lit * 6; mouthAt = 66 + m.top; const side = p.mouth.r < 0 && p.gloom < 0.5 ? 0 : 1; at(g, -2 * side, 66, 0, 1, () => { F.mouth(g, m, { ink: INK, teeth: T.skin, tongue: T.blush || T.skin }, { n: 6 }); if (m.open > 12 && m.tooth > 6 && m.grit < 0.6) braces(g, m, lerp(m.tooth, m.open * 0.52 + 3, m.grit) * 0.95); else if (m.grit > 0.5 && m.open > 8) bite(g, m, INK); });
        if (!over && p.helm < 0.5) nose(g, na, nk, T);
      });
      if (p.nip > 0.02 && pinch <= 0 ? p.nip < 0.98 : pinch > 0) theEnd(g, t, na, nk, p.nip, wet[SHELF] > 0.5 ? RICH : DRY);
      paint(g, TOYS, -20, -140, 20, -60, (T) => at(g, 4 + dx * 0.05, -106 - 22 * p.helm, clamp(wag * 0.012, -0.5, 0.5) + Math.sin(t * 1.2) * 0.04, 1, () => { at(g, 0, 0, clamp(wag * 0.02, -0.7, 0.7), 1, () => { N.badge[4].fill(g, INK); N.badge[2].draw(g, T.tail, INK); N.badge[3].draw(g, T.tail, INK); }); N.badge[0].draw(g, T.rose[0], INK); N.folds.fill(g, INK); N.badge[1].fill(g, lit > 0.3 ? s.glow || INK : T.rose[1]); letters(g, '1st', 0, 1, 20, -0.08, lit > 0.3 ? INK : T.rose[2], WIDE); }));
      if (p.helm > 0.02) paint(g, TOYS, 0, -90, 0, 130, (T) => helmet(g, p.helm, look, p.pupil, T));
      if (p.drip > 0.4 && p.helm < 0.5) { const u = (t / lerp(2.6, 1.5, p.drip)) % 1; if (u < 0.8) F.drop(g, -54 - Math.sin(u * 3) * 7, lerp(-42, 44, u * u * 1.3), 8.4 * smooth(0.4, 0.7, p.drip) * smooth(0, 0.1, u) * Math.min(1, (0.8 - u) * 8), 1.57, PAPER, INK); }
      if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.27) % 1; F.drop(g, d * (92 + u * 60), -10 - i * 7 - Math.sin(u * 2.6) * 26 + u * u * 60, 7.6 * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : Math.PI - 0.5 - u, PAPER, INK); }
      if (p.tome > 0.05) at(g, 0, -148 - 130 * (1 - p.tome) + 34, 0.1 + 0.6 * (1 - p.tome), 1.3, () => atlas(g, wet[SHELF] > 0.5 ? RICH : DRY));
    });
    if (free) bareArm(g, t, p, p.twist > 0.9 ? topLock() : null);
    const drum = (i) => (p.drum > 0.5 && live ? Math.max(0, Math.sin(t * 13 - (3 - i) * 0.8)) * p.drum : i === 3 - (Math.floor(t * 1.3) % 9) ? 0.5 * live : 0), bare = (k) => paint(g, SKIN, 50, -90, 130, -60, (T) => fingers(g, 63, -72, 1, k, T, drum)), home2 = clamp((home - HOME) / (0.94 - HOME)) * (p.gone > 0.5 ? 0 : 1), other = (k) => paint(g, SKIN, -50, -90, -130, -60, (T) => fingers(g, -60, -72, -1, k, T, () => 0));
    if (hold >= 0.02 && hold < 0.5) bare(hold); if (home2 > 0.02 && home2 < 0.5) other(home2);

    // ---- the wall goes in front of all of him, and his nose over the wall
    N.fort.forEach((f, i) => at(g, noise1(t * 30, i) * 3 * quake, noise1(t * 27, i + 9) * 3 * quake, 0, 1, () => { covers(g, i); f.draw(g); }));
    if (over) head(() => paint(g, SKIN, -20, -70, 10, 100, (T) => nose(g, na, nk, T)));
    if (p.dust > 0 && p.dust < 1) for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 6), r = 30 + 90 * outCubic(p.dust) * (0.7 + 0.3 * hash(i * 7)), q = (13 + 4 * hash(i * 3)) * (1 - p.dust); dot(g, Math.cos(a) * r * 1.3, -70 + Math.sin(a) * r * 0.42, q + 2.4, q + 2.4, INK); dot(g, Math.cos(a) * r * 1.3 - 1, -71 + Math.sin(a) * r * 0.42, q, q, PAPER); }
    if (BT.Doodles) { g.save(); g.beginPath(); g.rect(-400, -460, 800, 418); g.clip(); head(() => BT.Doodles.draw(g, t, { eyes: [[-31, 0, 24], [31, 0, 24]], mouth: [0, Math.min(mouthAt, (-70 - hy) / 1.02), 32], chin: [0, 90], brow: [2, -66, 46], top: [2, -96, 80, 58], k: 0.95, away: (-70 - hy) / 1.02 < mouthAt - 6, only: p.helm > 0.5 ? ['horns'] : undefined })); g.restore(); }
    if (hold >= 0.5) bare(hold); if (home2 >= 0.5) other(home2);

    // ---- the horse stands on it
    const roll = N.late.toy(t, p.horse * -7 - p.bolt * 58 + quake * 3 * noise1(t * 20, 3)), sly = p.horse, gaze = clamp((s.look.x + 190) / 200, -1, 1); at(g, -186 + roll, -139, clamp(roll * 0.003, -0.14, 0.14), -0.98, () => { paint(g, TOYS, 60, -90, -60, 0, (T) => N.toys[T === DRY ? 0 : 1].draw(g)); dot(g, -46, -84, 6.6, 6.6, INK); dot(g, -46, -84, 4.8, 4.8, lit > 0.3 ? s.glow || PAPER : PAPER); dot(g, -46 + lerp(-gaze * 2.4, 2.6, sly), lerp(-82.4, -86, sly), 2.2, 2.2, INK); }, 0.98); toys(g, t, quake, live);       // look at it, and it looks at the ceiling
    g.restore();
  }
  function studentHand(g, t, s) { reach(g, t, N.pose(s, t), s, s.calm ? 0 : 1); }

  /* ================================================================ CAMPAIGN
     Four depths. Far away, in the dark, two armies on the horizon and the morning behind them. Before it hangs the tricolore, as large as the sky: it is black first, and the light only finds the ridges of its folds. Then the field with
     his cannon, his smoke and his lead soldiers, and then he.
     In the second round that flag hangs in burning rags, and what one sees through it is Moscow (L.night) */
  const SHADE = { deep: '#14276a', hot: '#790a1d', pale: '#b9a681', smoke: '#23121f', ember: '#4a0d1e' };
  /* The folds, from left to right: [middle, half width, color]. Every one is a ridge: its shady side, its lit side, and then the black is combed into it from the right, because the light comes from his right */
  const FOLDS = [[-410, 21, 'deep'], [-352, 34, 'deep'], [-296, 16, 'deep'], [-236, 37, 'deep'], [-180, 15, 'deep'], [-142, 18, 'deep'], [-90, 25, 'pale'], [-38, 17, 'pale'], [28, 34, 'pale'], [88, 17, 'pale'], [140, 21, 'hot'], [184, 15, 'hot'], [238, 35, 'hot'], [296, 17, 'hot'], [350, 32, 'hot'], [408, 20, 'hot']];
  const HEM = (x) => -84 - 15 * Math.abs(Math.sin(x * 0.021 + 1)) - 24 * clamp((Math.abs(x) - 120) / 260), TOP = -430;
  function drapery(g, rag) {
    seed(13200); const lit = (k) => (rag ? { deep: '#172c78', hot: '#8a0c22', pale: '#8f6a52' }[k] : C[k]), dim = (k) => (rag ? { deep: '#0f1a45', hot: '#4a0d1e', pale: '#54303a' }[k] : SHADE[k]); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-440, TOP); for (let x = -440; x <= 440; x += 11) g.lineTo(x, HEM(x) + 3 * noise1(x * 0.3, 8)); g.lineTo(440, TOP); g.fill();
    FOLDS.forEach(([x0, w, k], i) => {
      const Y = [TOP - 6, -372, -312, -250, -190, -140, HEM(x0) - 3], mid = (y) => x0 * (1 + (y + 200) * 0.0008) + (y + 200) * -0.05 + 9 * Math.sin(y * 0.016 + i * 2.1) * (0.4 + (y - TOP) / 400), half = (y, j) => w * (0.66 + 0.16 * Math.sin(y * 0.021 + i * 1.3) + 0.06 * j), q = (a, b) => Y.map((y, j) => `${(mid(y) + half(y, j) * a).toFixed(1)},${y}${j === 0 || j === 6 ? '!' : ''}`).concat(Y.map((y, j) => `${(mid(y) + half(y, j) * b).toFixed(1)},${y}${j === 0 || j === 6 ? '!' : ''}`).reverse()).join(' ');
      blot(q(-1, 1.02), { rough: 1.3, step: 8 }).fill(g, dim(k)); blot(q(-0.9, 0.34), { rough: 1.6, step: 8 }).fill(g, lit(k));
      const edge = (u, a = 0) => Y.slice(a).map((y, j) => `${(mid(y) + half(y, j + a) * u).toFixed(1)},${y}`).join(' ');
      feather(edge(0.38), { n: 17, len: [10, 46], w: 8, dir: 2.02, flat: 1 }).fill(g, dim(k)); feather(edge(1.06), { n: 17, len: [14, 58], w: 9, dir: 2.1, flat: 1 }).fill(g, C.ink);
      if (i % 2) brush(edge(0.02, 3).split(' ').map((p, j) => p + ',' + [0.6, 4.4, 6, 1][j]).join(' '), { rough: 1.4, dry: 0.2 }).fill(g, C.ink);      // a small fold begins half way down
      if (!rag && k !== 'pale' && i % 2 === 0) bristles(edge(-0.62, 1).split(' ').slice(0, 4).map((p, j) => p + ',' + [2, 7, 6, 2][j]).join(' '), { n: 3, w: 1.7 }).fill(g, C.pale); if (k === 'pale') hatch(q(-0.1, 0.36), { a: 2, s: 10, w: 1.5, fray: 5 }).fill(g, dim(k));
    });
    // a fringe of gold on the hem, as far as it is lit
    for (let x = -420, j = 0; x < 420; x += 6.4, j++) { if (rag) break; const f = FOLDS.find((q) => Math.abs(x - 5 - q[0] - 6 * Math.sin(HEM(q[0]) * 0.016) + 4) < q[1] * 0.8); brush(`${x},${HEM(x) - 3},3.4 ${x + 1},${HEM(x) + 9 + 2 * hash(j)},2.6`, { rough: 0.3 }).fill(g, f ? C.accent : C.ink); }
    if (!rag) return;
    /* what the fire has left of it. Everything is darker, and the edge of every hole glows */
    g.globalCompositeOperation = 'source-atop';
    const holes = ['-124,-440! -66,-320 -136,-246 -108,-170 -150,-40! 168,-40! 124,-160 156,-240 100,-310 132,-440!', '-452,-40! -452,-196! -420,-172 -404,-222! -378,-160 -338,-204! -318,-150 -276,-226! -262,-172 -222,-262! -196,-196 -160,-244! -130,-40!', '452,-40! 452,-240! 420,-186 392,-230! 366,-172 326,-158 300,-240! 272,-180 238,-206! 208,-160 172,-258! 140,-40!', '-262,-346! -236,-324 -244,-290 -270,-270! -292,-296 -286,-326!', '226,-350! 252,-326 246,-292! 222,-274 206,-306!', '-366,-320! -348,-296 -358,-266! -376,-282!', '346,-306! 364,-282 354,-246! 332,-266!'];
    for (const [w, c] of [[20, C.ink], [5.4, C.hot]]) for (const q of holes) { const f = form(q, { w: [w * 0.5, w * 1.2], shade: 1.6, rough: 2.4, step: 7 }); f.out.fill(g, c); }      // the light side of a burnt edge is the lower one
    for (const q of holes) { const f = form(q, { w: [0.3, 3.4], shade: 1.6, rough: 2.4, step: 7 }); f.out.fill(g, C.accent); } g.globalCompositeOperation = 'destination-out'; for (const q of holes) blot(q, { rough: 2.4, step: 7 }).fill(g, C.ink); g.globalCompositeOperation = 'source-over';
  }
  /* The cloth is one picture, and it moves all the same: it is laid down in strips, and every strip lies a pixel further to the side than the one above it. Whole pixels only: that is copying, and no chip has to think about it */
  function cloth(g, pic, t, live) {
    let was = null; const m = g.getTransform(); pic.draw(live && !m.b && !m.c ? { drawImage: (...a) => { was = a; }, getTransform: () => m } : g); if (!was) return;
    const [cv, x, y, w, h] = was, z = m.a * w / cv.width, X = Math.round(m.a * x + m.e), Y = Math.round(m.d * y + m.f), low = Stage.view.H * Stage.view.dpr, same = Math.abs(z - 1) < 1e-3, k = same ? 1 : z, more = same ? 0 : 1;
    const lean = (q) => { const u = y + q / cv.height * h; return Math.round(smooth(-430, -130, u) * (Math.sin(u * 0.013 - t * 1.5) * 13 + Math.sin(u * 0.031 - t * 2.3) * 4.5) * m.a); };
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let q = Math.max(0, Math.floor(-Y / k)), from = q, now = lean(q); q < cv.height; ) { q = Math.min(cv.height, q + 2); const next = q < cv.height ? lean(q) : now + 1; if (next === now) continue; if (Y + from * k > low) break; g.drawImage(cv, 0, from, cv.width, q - from, X + now, Y + from * k, cv.width * k, (q - from) * k + more); from = q; now = next; }      // a new strip wherever it has moved by one pixel: nobody sees a step
    g.restore();
  }
  function onion(g, x, y, s, fill, lean = 0) {                                  // one tower of the Kremlin, about to be somebody's problem
    at(g, x, y, lean, s, () => { blot('-15,0! -14,-46! -20,-48! -21,-60! -12,-62! -11,-72 -23,-86 -21,-104 -8,-118 0,-140! 8,-118 21,-104 23,-86 11,-72 12,-62! 21,-60! 20,-48! 14,-46! 15,0!', { rough: 0.8 }).fill(g, fill); brush('0,-134,3.4 0,-163,2.6', { rough: 0.2 }).fill(g, fill); dot(g, 0, -150, 4.6, 4.6, fill); });
  }
  /* the morning of a battle: streaks of light low in the sky, and against them bayonets, tents, flags and a wood that has seen better days */
  function paintFar(g) {
    seed(13050); g.fillStyle = C.ink; g.fillRect(-500, -150, 1000, 156);      // above that hangs the flag, and nobody sees through it
   
    for (const q of ['-430,-92,10 -300,-100,26 -150,-90,18 -40,-96,8', '60,-94,8 190,-102,22 310,-92,26 430,-98,10', '-430,-66,14 -250,-70,30 0,-64,20 240,-72,32 430,-64,14']) brush(q, { rough: 3, dry: 0.16, step: 6 }).fill(g, SHADE.hot); for (const q of ['-430,-76,3 -320,-82,13 -190,-74,7 -80,-78,1', '430,-78,3 330,-84,14 200,-74,8 90,-76,1', '-430,-54,8 -200,-58,15 0,-52,9 210,-60,17 430,-54,8']) brush(q, { rough: 2, dry: 0.2, step: 6 }).fill(g, C.hot); for (const q of ['-400,-62,1 -290,-66,7 -170,-60,4 -110,-62,.6', '390,-64,1 300,-68,8 180,-60,4 100,-62,.6', '-430,-46,5 -160,-49,9 120,-45,6 430,-48,5']) brush(q, { rough: 1.4, dry: 0.16, step: 5 }).fill(g, C.accent);
    blot('-520,-32! -430,-50 -380,-44 -330,-54 -270,-46 -210,-56 -150,-44 -60,-40 40,-42 130,-46 190,-58 250,-48 320,-56 372,-46 430,-54 520,-34! 520,30! -520,30!', { rough: 2.2 }).fill(g, C.ink); const Z = rnd(23);
    for (let x = -424; x < 424; x += 7.5) { if (Math.abs(x) < 84) continue; const y = -44 - 5 * Math.sin(x * 0.03), h = 20 + 9 * Z(); blot(`${x - 3},${y + 6}! ${x - 3},${y - 5}! ${x - 1.6},${y - 11} ${x + 1.6},${y - 11} ${x + 3},${y - 5}! ${x + 3},${y + 6}!`, { rough: 0.5 }).fill(g, C.ink); brush(`${x + 3},${y},1.5 ${x + 4 + 3 * Z()},${y - h},.6`, { rough: 0.2 }).fill(g, C.ink); }
    for (const [x, k] of [[-352, 1], [-128, 0.8], [226, 0.9], [392, 1]]) blot(`${x - 21 * k},-42! ${x},${-42 - 34 * k}! ${x + 21 * k},-42!`, { rough: 1 }).fill(g, C.ink); for (const [x, k] of [[-300, 1], [158, 0.9], [352, 1.1]]) { brush(`${x},-40,5 ${x + 4},${-40 - 30 * k},3.4 ${x - 2},${-40 - 62 * k},1`, { rough: 1 }).fill(g, C.ink); brush(`${x + 3},${-40 - 30 * k},2.6 ${x + 17},${-40 - 46 * k},.8`, { rough: 0.8 }).fill(g, C.ink); brush(`${x + 2},${-40 - 40 * k},2.2 ${x - 13},${-40 - 52 * k},.6`, { rough: 0.8 }).fill(g, C.ink); }
  }
  /* the day the plan stopped working. The sky is black, the smoke in it is only lit from below, and the whole horizon is on fire */
  function paintNight(g) {
    seed(13100); g.fillStyle = C.ink; g.fillRect(-500, -520, 1000, 526); const Z = rnd(61);
    for (let i = 0; i < 26; i++) { const x = -440 + 880 * ((i * 0.618) % 1), y = -400 + 230 * ((i * 0.377) % 1), r = 26 + 34 * Z(); blot(F.star(7, r * 0.84, r, 13110 + i, 1.5, 1), { rough: 3, step: 7 }).fill(g, SHADE.smoke); }
    for (const q of ['-460,-150,20 -380,-212,54 -300,-262,30 -330,-338,12 -270,-400,3', '-250,-140,14 -206,-206,40 -150,-250,22 -176,-320,5', '460,-160,20 372,-226,58 316,-286,30 352,-360,10 320,-420,2', '262,-150,12 214,-214,38 158,-262,20 182,-334,4', '-40,-130,16 20,-180,34 -14,-240,16 20,-300,3']) brush(q, { rough: 4, dry: 0.16, step: 7 }).fill(g, SHADE.ember);
    for (const q of ['-430,-142,2 -372,-186,13 -322,-214,8 -310,-262,1', '-236,-142,2 -206,-180,11 -168,-208,1', '430,-150,2 366,-196,14 322,-232,8 332,-286,1', '252,-148,2 214,-188,11 176,-226,1']) brush(q, { rough: 2.6, dry: 0.2, step: 6 }).fill(g, SHADE.hot);
    // the city burns from one end to the other: a wall of tongues, first the red ones, before them the yellow, and what is white hot right on the ground
    for (const [n, h0, h1, w, c, sd] of [[52, 150, 110, 34, SHADE.hot, 3], [50, 84, 84, 27, C.hot, 7], [44, 38, 60, 19, C.accent, 11], [34, 14, 26, 13, C.pale, 13]]) { const R = rnd(sd); blot(`-720,-26! -720,${-34 - h0 * 0.62}! -300,${-42 - h0 * 0.62} 0,${-28 - h0 * 0.5} 300,${-42 - h0 * 0.62} 720,${-34 - h0 * 0.62}! 720,-26!`, { rough: 3, step: 7 }).fill(g, c);
      for (let i = 0; i < n; i++) { const x = -480 + 960 * (i + 0.5 * R()) / n, h = (h0 + h1 * R() * R()) * (Math.abs(x) < 80 ? 0.7 : 1), b = (R() - 0.4) * 30; brush(`${x},-26,${w} ${x + b * 0.5},${-34 - h * 0.55},${w * 0.72} ${x + b},${-34 - h * 0.86},${w * 0.3} ${x + b * 0.5},${-38 - h * 1.1},.6`, { rough: 1.2, step: 6 }).fill(g, c); } }
    for (const [x, k, l] of [[-384, 0.94, 0.03], [-338, 0.62, 0], [-262, 0.9, -0.1], [-212, 0.66, 0], [-158, 0.86, 0.06], [158, 0.9, -0.05], [214, 0.64, 0], [306, 1, 0.13], [352, 0.66, 0], [404, 0.9, 0]]) { onion(g, x, -28, k, C.ink, l); g.fillStyle = C.accent; for (const d of [-5, 4]) at(g, x, -28, l, k, () => g.fillRect(d, -36, 3.4, 8)); }
    for (let x = -440, i = 0; x < 440; x += 24, i++) { const h = 9 + 12 * Z(); blot(`${x},-24! ${x},${-34 - h}! ${x + 11},${-44 - h * (i % 2 ? 1.1 : 1)}! ${x + 22},${-34 - h}! ${x + 22},-24!`, { rough: 1 }).fill(g, C.ink); if (i % 3) { g.fillStyle = i % 2 ? C.accent : C.hot; g.fillRect(x + 7, -33 - h * 0.6, 3.4, 5); } }      // roofs, and the wrong kind of light in the windows
    for (const q of ['-300,-34,7 -296,-88,5 -286,-104,1', '-286,-34,6 -282,-66,1', '278,-34,6 284,-92,4 280,-112,1', '-112,-34,7 -108,-70,1', '112,-34,6 110,-78,1']) brush(q, { rough: 1.2 }).fill(g, C.ink); g.fillStyle = C.ink; g.fillRect(-520, -37, 1040, 70);
  }
  function paintGround(g) {
    seed(13700);
    blot('-520,-30! -430,-46 -330,-36 -250,-50 -170,-34 -90,-26 0,-22 90,-28 170,-38 260,-52 340,-38 430,-50 520,-32! 520,40! -520,40!', { rough: 2 }).fill(g, C.ink);
    for (const q of ['-420,-38,1 -360,-32,4 -290,-34,1', '-280,-42,1 -246,-44,3.4 -206,-36,.6', '-190,-28,.6 -150,-25,3 -104,-20,.6', '120,-24,.6 160,-31,3 200,-36,.6', '214,-44,.6 256,-46,3.6 300,-38,.6', '318,-34,1 380,-38,4 424,-44,1', '-400,-20,.6 -300,-16,3.4 -210,-18,.6', '160,-18,.6 260,-22,3.4 390,-18,.6']) brush(q, { rough: 1.2, dry: 0.2 }).fill(g, SHADE.deep);
    // four cannon balls, and what is left of a wheel
    for (const [x, y] of [[-172, -29], [-157, -28], [-142, -27], [-164, -41], [-149, -40]]) { dot(g, x, y, 8.6, 8.6, C.ink); line(g, [[x - 5, y - 1, 0.6], [x - 3, y - 5, 2.4], [x + 1, y - 6, 0.6]], C.pale); }
  }
  function leadSoldier(g) {                                           // 60 high, feet at 0,0
    blot('-9,0! -10,-14 -11,-30! -9,-44! -8,-62 0,-69 8,-62 9,-44! 11,-30! 10,-14 9,0!', { rough: 0.4 }).fill(g, C.ink); brush('12,-8,4.4 13,-40,4.4 13.5,-78,1.6', { rough: 0.2 }).fill(g, C.ink);
    form('-8,-30! 8,-30! 8,-14! -8,-14!', { w: [1, 2] }).draw(g, C.deep, C.ink); brush('-7,-30,3 7,-15,3', { rough: 0.2 }).fill(g, C.pale); brush('7,-30,3 -7,-15,3', { rough: 0.2 }).fill(g, C.pale); g.fillStyle = C.pale; g.fillRect(-6, -13, 5, 10); g.fillRect(1, -13, 5, 10);
    blot('-6,-41! 6,-41! 6,-32! -6,-32!').fill(g, C.pale); g.fillStyle = C.ink; g.fillRect(-4, -38, 2.4, 3); g.fillRect(2, -38, 2.4, 3); dot(g, 0, -50, 2.6, 2.6, C.hot); line(g, [[-5, -48, 0.5], [-5, -60, 1.8], [0, -66, 0.5]], C.deep); brush('13.5,-52,1.4 13.8,-76,1.4', { rough: 0.2 }).fill(g, C.pale);
  }
  function gunner(g) {                                                // what makes the point, and what it stands on
    brush('10,-20,9 66,4,7', { rough: 0.4 }).fill(g, C.ink); at(g, 8, -18, 0.24, 1, () => { g.translate(-8, 18); const f = form('-58,-37! -52,-39! -50,-35! 20,-45 32,-35 28,-19! -50,-15! -52,-11! -58,-12!', { w: [2.4, 5], shade: 1.2 }); f.draw(g, C.accent, C.ink); f.within(g, () => { blot('-60,-20! 34,-27! 32,-12! -60,-8!').fill(g, C.ink); feather('-50,-20 -10,-23 28,-26', { n: 13, len: [4, 11], w: 5, dir: -1.3 }).fill(g, C.ink); }); brush('-36,-38,4 -34,-13,4', { rough: 0.3 }).fill(g, C.ink); brush('-46,-31,1 -10,-37,2.6 16,-39,1', { rough: 0.3 }).fill(g, C.pale); });
    dot(g, 8, -14, 22, 22, C.ink); dot(g, 8, -14, 17.4, 17.4, C.hot); dot(g, 8, -14, 12, 12, C.ink); for (let i = 0; i < 4; i++) at(g, 8, -14, i * Math.PI / 4 + 0.2, 1, () => { g.fillStyle = C.hot; g.fillRect(-14, -1.8, 28, 3.6); }); dot(g, 8, -14, 4.4, 4.4, C.accent);
  }
  function buildWar() {
    seed(13000); W = { sprites: [] }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); W.sprites.push(s); return s; }, e = 420;
    W.flag = bake((g) => drapery(g, 0), [-e, TOP, e, -60]); W.rag = bake((g) => drapery(g, 1), [-e, TOP, e, -60]);
    /* a clockwork soldier stands like this or like that, and there is nothing in between: leaning left, upright, leaning right, and down */
    W.lead = [-0.09, 0, 0.09, 1.5].map((a) => bake((g) => at(g, 0, 0, a, 0.8, () => leadSoldier(g)), [-34, -76, 72, 26])); W.fire = kindle((draw, box) => F.sprite(draw, box, { still: true })); for (const k in W.fire) W.sprites.push(...W.fire[k]);
    W.cannon = [0, -0.2].map((a) => bake((g) => at(g, 0, 0, a, 1.08, () => gunner(g)), [-90, -94, 96, 40]));
    const lump = ['-52,20! -66,0 -54,-26 -32,-30! -20,-50 18,-52 34,-30! 58,-28 70,0 54,22! 0,40', '-60,18! -72,-8 -52,-34 -24,-32! -10,-54 32,-48 42,-22! 70,-16 72,14 50,28! 0,44'];
    W.smoke = lump.map((q, i) => bake((g) => { const p = puff(q, 13500 + i * 9); p.lump(g, C.pale, C.accent, C.ink, 1); p.within(g, () => feather('-50,26 -20,30 10,22 44,24 66,8', { n: 11, len: [10, 24], w: 9, dir: -1.25 }).fill(g, C.ink)); }, [-84, -66, 86, 60]));
    W.far = bake((g) => { const p = puff(lump[1], 13540); p.lump(g, SHADE.pale, SHADE.hot, C.ink, 1); }, [-84, -66, 86, 60]);
    W.tear = blot(F.star(15, 70, 112, 13044), { rough: 1 });
    W.sign = bake((g) => { brush('0,4,7 1,-58,6', { rough: 0.4 }).fill(g, C.ink); form('-46,-68! 34,-72! 50,-58! 36,-44! -46,-42!', { w: [2, 4.4] }).draw(g, C.pale, C.ink); letters(g, 'ELBA', -4, -56, 20, -0.03, C.ink, WIDE); }, [-54, -80, 56, 8]);
    W.late = [W.rag]; for (const k in W.fire) W.late.push(...W.fire[k]);
    L.far = Stage.layer(paintFar); L.night = Stage.layer(paintNight); L.ground = Stage.layer(paintGround, 0);
  }
  /* a fire with hooked tongues that sits on a line, foot at 0,0. w half width, h height, belly 1: it sits on nothing and is round below. u 0..1: how far it has flickered, and at 1 it is where it was at 0.
     The bits that come off are the best of it */
  function blaze(g, w, h, u, sd, lean = 0, belly = 0) {
    const n = w > 26 ? 5 : 3, a = u * TAU, tip = (i, k) => { const v = (i + 0.5) / n * 2 - 1, up = h * k * (1 - 0.5 * v * v) * (i % 2 || i === 2 && n === 5 ? 1 : 0.72) * (0.8 + 0.2 * Math.sin(a + i * 2.3 + sd) + 0.05 * Math.sin(2 * a + i * 1.9)); return [v * w * k * 0.92 + lean * up + Math.sin(a + i * 1.7 + sd * 1.3) * w * 0.2 * k, -up]; };
    const pass = (k, col, pad) => {
      const l = -w * k - pad, r = w * k + pad, step = (r - l) / n; g.beginPath(); g.moveTo(l, pad);
      for (let i = 0; i < n; i++) { const [tx, ty] = tip(i, k), a0 = l + step * i, b = a0 + step, dip = i === n - 1 ? 0 : -ty * 0.24, up = -ty + pad * 2.4, c = Math.sin(a + i * 1.7 + sd) > 0 ? 1 : -1; g.bezierCurveTo(a0 - step * 0.24, -up * 0.4, tx - c * step * 0.5 - step * 0.1, -up * 0.62, tx, ty - pad * 2.4); g.bezierCurveTo(tx + step * 0.12 - c * step * 0.16, -up * 0.6, b + step * 0.3, -up * 0.42, b, -dip + (dip ? 0 : pad)); }
      if (belly) g.bezierCurveTo(r, (w * 1.1 * k + pad) * belly, l, (w * 1.1 * k + pad) * belly, l, pad); g.closePath(); g.fillStyle = col; g.fill();
    };
    pass(1, C.ink, 3.6); pass(1, C.hot, 0); pass(0.66, C.accent, 0); pass(0.32, C.pale, 0);
    if (h > 60) for (let i = 0; i < 2; i++) { const v = (u + i) / 2, r = w * 0.17 * Math.sin(v * Math.PI); if (r > 1) F.drop(g, lean * h * (0.8 + v * 0.5) + Math.sin(v * 7 + sd) * w * 0.3, -h * (0.7 + 0.62 * v), r, 1.57 + Math.sin(v * 7) * 0.5, C.accent, C.ink); }
  }
  /* Six pictures of each are enough, they flicker as fast as the eye wants it. [w, h, lean, belly, turn]: the wall behind him, and then what burns on his hat and along his sabre. Fire goes up, however he holds his head, so nobody ever has to turn one: see stamp */
  const FIRES = { tall: [30, 133, 0.14, 0, 0], broad: [41, 119, 0.14, 0, 0], low: [15, 54, 0.14, 0, 0], end: [50, 150, 0.3, 0, -0.5], horn: [44, 122, 0.3, 0, -0.5], crest: [25, 78, 0.12, 0.8, 0], spark: [15.5, 48, 0.12, 0.8, 0], edge: [13, 52, 0.1, 1, 0] }, FLICKS = 6;
  const kindle = (bake) => { const o = {}; Object.keys(FIRES).forEach((k, j) => { const [w, h, lean, belly, turn] = FIRES[k], R = Math.hypot(w, h * 1.5) + 24, box = turn ? [-R, -R, R * 0.7, w + 30] : [-w * 1.5 - 14, -h * 1.5 - 16, w * 1.5 + 16 + lean * h * 1.4, 16 + w * belly]; o[k] = [...Array(FLICKS)].map((q, i) => bake((g) => at(g, 0, 0, turn, 1, () => blaze(g, w, h, i / FLICKS, j * 2.3 + 1, lean, belly)), box)); }); return o; };
  /* size: below 1 it has only just caught */
  function fire(g, kind, x, y, t, sd, size = 1) { if (size < 0.04) return; const pic = W.fire[kind][BT.Ink.close ? 0 : Math.floor(t * 10.5 + sd * 1.37) % FLICKS]; if (size > 0.98) stamp(g, pic, x, y); else at(g, x, y, 0, size, () => pic.draw(g)); }
  function ash(g, t, n) {                                             // what used to be Moscow comes down in black flakes, and sparks go up
    const w = Math.min(420, Stage.view.r + 40); g.fillStyle = C.ink; g.beginPath();
    for (let i = 0; i < n; i++) { const v = 34 + 26 * hash(i * 13), y = ((t * v + i * 97) % 470) - 430, x = hash(i * 71) * w + Math.sin(t * 1.1 + i) * 26 - y * 0.12, r = 5 + 2.4 * hash(i * 5), a = t * (1 + hash(i * 3)) + i, c = Math.cos(a) * r, d = Math.sin(a) * r, k = 0.5 + 0.4 * Math.sin(t * 3 + i); g.moveTo(x + c, y + d); g.lineTo(x - d * k, y + c * k); g.lineTo(x - c * 0.8, y - d); g.lineTo(x + d * k * 0.7, y - c * k); g.closePath(); } g.fill();
    for (let i = 0; i < n * 0.7; i++) { const u = (t * (0.24 + 0.08 * hash(i * 17)) + i * 0.37) % 1, x = hash(i * 29 + 3) * w + Math.sin(u * 9 + i) * 18, r = (3 + 1.6 * hash(i * 7)) * Math.min(1, (1 - u) * 4); dot(g, x, -20 - 420 * u, r, r * 1.3, i % 3 ? C.accent : C.pale); }
  }
  function world(g, t, s) {
    WAR = true; const e = s.enraged, live = s.calm ? 0 : 1; if (L.night.dirty && (e > 0 || s.hp < 0.7)) { L.night.paint(); W.late.forEach((q) => q.bake()); B.caps[1].forEach((q) => q.bake()); }
    if (e < 1) { lay(g, L.far); skirmish(g, t, live); cloth(g, W.flag, t, live); }
    if (e >= 1) { lay(g, L.night); cloth(g, W.rag, t * 1.3, live); }
    else if (e > 0) {                                                  // the flag burns through from behind his head
      const k = e * e * 6.4, big = (q) => (x, y, o) => { o[0] = x * (k + q); o[1] = y * (k + q); };
      g.save(); g.translate(0, -200); W.tear.fill(g, C.ink, big(0.5)); W.tear.fill(g, C.accent, big(0.34)); W.tear.fill(g, C.hot, big(0.14)); W.tear.clip(g, big(0)); g.translate(0, 200); lay(g, L.night); cloth(g, W.rag, t * 1.3, live); g.restore();
    }
    if (e > 0.6) for (const [kind, x, sd] of [['tall', -262, 1], ['tall', 262, 3], ['broad', -372, 5], ['broad', 372, 7], ['low', -132, 8], ['low', 136, 10]]) { if (Math.abs(x) - 42 < Stage.view.r) fire(g, kind, x, -30, t, sd, smooth(0.6, 1, e)); }
    const gun = -Math.min(330, Stage.view.r - 44), u = ((t + 1.2) / 5.2) % 1, kick = live * 12 * Math.exp(-u * 26) * (1 - e);
    if (e < 0.5) for (let i = 0; i < 3; i++) {                                 // a cannon somewhere, making a point
      const v = (t + 1.2) / 5.2 - i * 0.05, w = ((v % 1) + 1) % 1, k = clamp(w * 7), z = 1 - smooth(0.42, 0.9, w); if (z <= 0) continue; at(g, Math.max(gun - 62 - i * 20 - w * 46 + i * i * 9, 20 - Stage.view.r + i * 13), -92 - i * 21 - w * 82, w + i, (0.3 + 0.46 * outCubic(k)) * z, () => W.smoke[i % 2].draw(g));
    }
    g.fillStyle = C.ink; g.fillRect(-500, 2, 1000, Stage.view.b + 20); lay(g, L.ground); army(g, t, s, gun + kick);
    if (e > 0.5) ash(g, t, 18);
  }
  /* The war is far away. One sees it before one hears it: a flash behind the bayonets, and then a little smoke that goes up. And standards, where somebody still holds them */
  function skirmish(g, t, live) {
    const r = Stage.view.r; for (let i = 0; i < 5; i++) {
      const every = 2.6 + i * 0.47, n = Math.floor(t / every + i * 0.3), u = (t / every + i * 0.3) % 1, x = (i % 2 ? 1 : -1) * (112 + Math.abs(hash(n * 7 + i)) * Math.max(60, r - 130)), y = -52; if (Math.abs(x) > r) continue;
      if (u < 0.06 && live) { dot(g, x, y, 17, 14, C.accent); dot(g, x, y, 9, 8, C.pale); } const z = (0.1 + 0.26 * u) * (1 - smooth(0.66, 1, u)); if (u > 0.03 && z > 0.03) at(g, x + u * 12, y - 6 - u * 44, i + u, z, () => W.far.draw(g));
    }
    for (const [x, h, c] of [[-226, 58, C.hot], [-118, 46, C.pale], [172, 54, C.pale], [286, 60, C.hot], [-372, 56, C.pale]]) { if (Math.abs(x) > r + 20) continue; const y = -40 - h; line(g, [[x, -36, 2.6], [x, y - 3, 1.6]], C.ink); g.beginPath(); g.moveTo(x, y); for (let k = 0; k <= 26; k += 6.5) g.lineTo(x + k, y + Math.sin(t * 5 * live - k * 0.24 + x) * 2.6 * (k / 20)); for (let k = 26; k >= 0; k -= 6.5) g.lineTo(x + k * 0.92, y + 15 + Math.sin(t * 5 * live - k * 0.24 + x - 0.4) * 2.6 * (k / 20)); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 1.6; g.strokeStyle = C.ink; g.stroke(); }
  }
  /* they march in place. Number four has not understood the exercise. In the second round nobody marches any more, and some have lain down */
  function army(g, t, s, gun) {
    const e = s.enraged, foot = s.calm || e > 0.5 ? 0 : 1, r = Stage.view.r + 14; stamp(g, W.cannon[e > 0.5 ? 1 : 0], gun, -38); if (r > 350 && e < 0.5) at(g, Math.min(368, r - 62), -30, 0.04, 0.9, () => W.sign.draw(g));
    for (let i = 0; i < 20; i++) {
      const left = i < 9, x = left ? -104 - i * 28 : 112 + (i - 9) * 27; if (Math.abs(x) > r || (left && Math.abs(x - gun) < 62)) continue; const odd = i === 12, step = tock(t + (odd ? 0.21 : 0) + (i % 9) * 0.012, 0.42, (k) => (k & 1 ? 1 : -1) * (odd ? -1 : 1), 0.09), lie = e > 0.5 && i % 3 === 1;
      const lean = e > 0.5 ? hash(i) * 1.3 : step * foot, flip = lie ? (i % 2 ? 1 : -1) : odd ? -1 : 1; at(g, x, -25 + (i % 2) * 4 - Math.max(0, step) * 5 * foot, 0, flip, () => stamp(g, W.lead[lie ? 3 : 1 + Math.round(clamp(lean * flip, -1, 1))]), 1);
    }
  }

  /* ================================================================ HORSE
     side-on, facing left, 0,0 at its eye */
  function buildHorse() {
    seed(14000); H = {};
    H.head = form('6,-42 -16,-32 -38,-6 -60,24 -84,52 -100,68! -110,78 -112,92 -104,100 -88,98! -60,92 -34,86 -12,80 10,70 26,56! 40,90 46,150 50,230! 190,230! 176,130 140,34 104,-20 64,-48 30,-52', { w: [2.4, 7], shade: 0.9, rough: 0.9 });
    H.headSh = blot('70,-70! 44,-30 40,4 26,30 4,50 -22,62 -52,74 -80,84 -104,86! -100,110! 0,110! 30,80! 34,130 26,190 30,240! 210,240! 200,0!', { rough: 1.3 });

    H.headFe = feather('44,-24 38,6 24,32 2,50 -24,62 -54,74', { n: 18, len: [10, 30], w: 7, dir: -2.3 }); H.night = merge(blot('22,-60! 16,-34 10,-16 24,6 18,28 -4,44 -38,60 -80,77! -110,90! -100,120! 0,120! 40,110! 30,240! 220,240! 220,-60!', { rough: 1.6 }), feather('17,-36 10,-16 24,6 18,28', { n: 19, len: [7, 30], w: 4.6, dir: -2.05, flat: 1 }), feather('14,30 -4,44 -38,60 -76,76', { n: 18, len: [6, 22], w: 4.6, dir: -2.0, flat: 1 })); H.ember = all(['-104,92,1 -84,80,4 -52,68,4.6 -24,52,1', '28,70,.8 40,110,4 46,170,3 48,220,.8'], brush, { rough: 1, dry: 0.15 });
    H.jaw = form('-96,94! -96,108 -84,118 -64,114 -40,102 -14,90 6,78! -20,76 -60,86', { w: [2, 5.5], shade: 1.2, rough: 0.7 });
    H.jawSh = blot('-86,116! -60,104 -34,94 10,76! 10,130! -80,130!');
    H.gum = blot('-98,92! -60,88 -20,76 -4,84 -30,98 -66,112 -90,112!', { rough: 0.4 });
    H.ears = ['6,-40! -8,-62 -2,-92! 16,-70 24,-46!', '30,-46! 30,-72 48,-98! 54,-70 48,-42!'].map((s) => form(s, { w: [2, 5], shade: 0.9 }));
    H.earSh = ['10,-42! 4,-60 2,-82! 18,-66 24,-46!', '38,-44! 40,-68 48,-92! 60,-70 50,-40!'].map((s) => blot(s));
    H.mane = blot('4,-52! -10,-40 -30,-22 -38,-2! -22,-12 -16,-14! -20,4 -16,16! -2,-6 14,-22 30,-34! 60,-30 84,0 104,50! 98,18! 122,60 128,120! 124,80! 150,130 150,190! 150,140! 176,190 180,240! 240,240! 236,120 200,20 150,-40 90,-72 40,-74', { rough: 1.6 });
    H.maneLn = thin(all(['60,-60,.6 110,-30,5.4 150,40,2', '90,-58,.6 160,0,6.4 196,90,2', '40,-62,.5 80,-36,3.8 106,6,1', '170,50,.6 200,120,6.4 206,200,2', '-2,-40,.4 -20,-24,2.8 -28,-8,.5', '126,60,.5 146,110,3.6 152,170,.6'], brush, { rough: 0.8 }), 2);
    H.neck = blot('28,180! 38,280 60,420! 160,420! 146,330 176,270 240,226! 236,110! 120,110!');
    H.nostril = merge(blot('-104,78! -98,70 -88,74 -90,84 -98,88', { rough: 0.4 }), brush('-110,68,.5 -98,62,2.8 -84,64,.6'), brush('-96,60,.4 -80,52,2.2 -66,40,.5'));
    H.cheek = merge(brush('-30,40,.8 -8,45,4 11,30,4 18,8,.8'), brush('-22,-16,.8 -4,-22,4 16,-12,.8'), brush('-20,14,.5 -4,18,2.8 14,10,.5'), brush('-58,40,.4 -44,30,2 -36,16,.4'));
    H.strap = [['26,-50,8 20,-20,9 22,20,9 12,72,8', '8,-46,7 -14,-34,8 -30,-14,7'], ['-52,12,8 -40,44,9 -34,88,8']].map((l) => all(l, brush, { rough: 0.4 }));
    H.strapHi = all(['26,-50,3 20,-20,3.6 22,20,3.6 12,72,3', '8,-46,2.6 -14,-34,3 -30,-14,2.6', '-52,12,3 -40,44,3.6 -34,88,3'], brush, { rough: 0.3 });
    H.sprites = []; H.eared = cel(H.sprites, [0, 1], (g, i) => { H.ears[i].draw(g, C.pale, C.ink); H.earSh[i].fill(g, C.ink); }, [-20, -106, 66, -30]); H.jawed = cel(H.sprites, [0, 1], (g, fire) => { H.jaw.draw(g, C.pale, C.ink); H.jaw.within(g, () => { if (fire) { blot('-70,128! -62,108 -40,98 -18,86 12,72! 30,80! 20,130!', { rough: 1 }).fill(g, C.ink); feather('-62,108 -40,98 -18,86 4,76', { n: 9, len: [5, 13], w: 4, dir: -2.2, flat: 1 }).fill(g, C.ink); } else H.jawSh.fill(g, C.ink); }); }, [-110, 66, 20, 128]);
    H.heads = cel(H.sprites, [0, 1], (g, fire) => { skull(g, fire); bridle(g, fire); }, [-126, -66, 200, 242], 0.84); H.skull = cel(H.sprites, [0, 1], skull, [-126, -66, 200, 242], 0.84); H.late = [H.heads[1], H.skull[1], H.jawed[1]];
  }
  const skull = (g, fire) => { H.head.draw(g, C.pale, C.ink); H.head.within(g, () => { if (fire) { H.night.fill(g, C.ink); H.ember.fill(g, C.hot); } else { H.headSh.fill(g, C.ink); H.headFe.fill(g, C.ink); } }); };      // by night only the fire is there to light it, from the front and from below
  function bridle(g, fire) { H.cheek.fill(g, C.ink); H.nostril.fill(g, C.ink); H.strap[0].fill(g, C.ink); H.strap[1].fill(g, C.ink); H.strapHi.fill(g, fire ? C.accent : C.hot); dot(g, 17, 46, 9, 9, C.ink); dot(g, 17, 46, 6, 6, C.accent); dot(g, -38, 60, 8, 8, C.ink); dot(g, -38, 60, 5, 5, C.accent); }
  /* h: x y turn size, jaw 0..1, lid 0..1, ear -1 back .. 1 up, blank (its eye burns), look */
  function horse(g, t, h) {
    const bite = h.jaw > 0.1 || h.grin > 0.4, f = h.fire ? 1 : 0;
    at(g, h.x, h.y, h.turn, h.size, () => {
      const sway = (x, y, o) => { const d = clamp((x - 20) / 160) + clamp((-y) / 90) * 0.2; o[0] = x + Math.sin(t * 1.9 + y * 0.03) * 7 * d; o[1] = y + Math.cos(t * 1.6 + x * 0.03) * 4 * d; };
      if (h.neck) H.neck.fill(g, C.ink);       // behind GO! more is seen of him than any window shows: he goes on down to the desk
      for (const i of [1, 0]) at(g, i ? 40 : 14, -44, -0.6 * Math.max(0, -h.ear) * -1 + Math.sin(t * 1.3 + i * 2) * 0.05 + (Math.sin(t * 0.9 + i) > 0.94 ? 0.3 : 0), 1, () => { g.translate(i ? -40 : -14, 44); H.eared[i].draw(g); });
      if (h.jaw > 0.02 || h.grin) H.gum.fill(g, C.ink);
      at(g, 4, 82, -0.42 * Math.max(h.jaw, (h.grin || 0) * 0.16), 1, () => { g.translate(-4, -82); H.jawed[f].draw(g); if (h.jaw > 0.1 || h.grin > 0.4) teeth(g, -92, 97, -40, 91, 5, -10); });
      if (bite) H.skull[f].draw(g); else H.heads[f].draw(g);
      if (bite) { teeth(g, -101, 90, -38, 82, 6, h.grin > 0.4 ? 9 : 12); bridle(g, f); }
      H.mane.fill(g, C.ink, sway); H.maneLn.fill(g, h.fire ? C.hot : C.deep, sway);
      if (h.lid > 0.55) { dot(g, -8, 0, 15.5, 14.5, C.ink); dot(g, -8, -0.4, 12.8, 12, C.pale); line(g, [[-20.5, 0.5, 1], [-14, 6.5, 4], [-5, 7, 4.4], [4.5, 1, 1]], C.ink); for (const [x, y] of [[-16, 5], [-9, 7.5], [-2, 6]]) line(g, [[x, y, 3.2], [x - 2.5, y + 6.5, 0.8]], C.ink); }        // asleep. A lid is as white as the rest of him: a black one looked like a hole in his head
      else F.ball(g, { x: -8, y: 0, r: 13, look: h.look, pupil: h.pupil || 0.5, top: h.lid, bot: 0.1, ang: 0.12, blank: h.blank }, { fill: h.blank ? C.accent : C.pale, hi: C.pale, ink: C.ink, vein: C.hot });
    });
  }
  /* a row of them in its gum. h < 0: the lower row */
  function teeth(g, x0, y0, x1, y1, n, h) {
    const d = Math.sign(h), T = (k, v) => [lerp(x0, x1, k), lerp(y0, y1, k) + Math.sin(k * Math.PI) * d * -2 + v]; g.beginPath(); g.moveTo(...T(-0.03, -d * 3)); g.lineTo(...T(1.02, -d * 3)); g.lineTo(...T(1.02, h * 0.5)); g.lineTo(...T(-0.03, h * 0.5)); g.fillStyle = C.hot; g.fill();
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, s = h * (1 - 0.3 * Math.abs(a - 0.2)); for (const [z, col] of [[1.5, C.ink], [0, C.pale]]) { const l = T(a + 0.012, 0), r = T(b - 0.012, 0); g.beginPath(); g.moveTo(l[0] - z, l[1] + d * 1.5 - d * z); g.lineTo(r[0] + z, r[1] + d * 1.5 - d * z); g.lineTo(r[0] + z, r[1] + s * 0.8 + d * z); g.quadraticCurveTo((l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + s * 1.16 + d * z, l[0] - z, l[1] + s * 0.8 + d * z); g.fillStyle = col; g.fill(); } }
  }

  /* ================================================================ NAPOLEON
     Head space: 0,0 is between his eyes; the head hangs at scene 0,-184. The hat has the same origin.
     Two hands. The big glove holds the page, on a brass arm with an elbow (off: folded away). The other one is in the coat (tuck), or it is out: hand [x, y] is the back
     of it, aim where it points, paw how the fingers stand, elbow. sabre: a hilt in it. glass: it holds the spyglass. hide: it has the brim of the hat and pulls. own: it lies on his own chest, so its back is towards us and the thumb is on top.
       hat [x, y, turn] off its place      open the lids      flush how red      steam      puff the cheeks      toes on tiptoe      still the clockwork has stopped
       horse [x, y, turn, size], ear, doze its lid, chew, grin      over: the arm is drawn in front of the page      walk, white: see dying */
  const SALUTE = { f: [1, 1, 1, 0.98], th: 0.24, fan: 0.05 }, HEART = { f: [1, 1.03, 1, 0.98], th: 0.85, fan: 0.55 };
  /* where he strikes, there lies the page: before him upright, beside him across, on the right or on the left */
  const onto = (down, right, left) => { const v = Stage.view; return !v.side ? down : v.flip ? left : right; };
  const EMPEROR = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, hat: [0, 0, 0], open: [0.62, 0.56], slant: [0.5, 0.5], pupil: 0.24, lead: [0, 0, 0], cross: 0, brow: [[0, 0.5], [0, 0.5]],
      mouth: { w: 19, l: 8, r: 6, top: -3, open: 4, skew: 0, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 5 }, flush: 0, gloom: 0, steam: 0, puff: 0, sweat: 0, drip: 0, sniff: 0,
      tuck: 1, hand: [66, -74], elbow: [124, -58], aim: -3, paw: FIST, sabre: 0, glass: 0, hide: 0, grip: 0, off: 0, over: 0, white: 0, walk: 0, own: 0,
      horse: [201, -128, -0.46, 0.8], ear: 1, doze: 0.36, chew: 1, grin: 0, still: 0, march: 0, tap: 0, toes: 0, stare: 0, mutter: 0,
    },
    /* salutes himself, on tiptoe */
    smug: (mt, t) => { const q = Math.max(0, mt - 0.2), ring = Math.exp(-q * 7) * Math.sin(q * 46) * 0.12; return {
      y: -4, turn: 0.09, open: [0, 0.4], slant: [0.1, 0], brow: [[9, -0.1], [15, -0.2]], hat: [2, -3, 0.05 - ring * 0.3], toes: 1,
      mouth: { w: 36, l: -9, r: -15, top: -1, open: 17, grit: 1, tooth: 8, lip: 5 }, tuck: 0, hand: [128, -190], elbow: [170, -108], aim: -2.46 + ring, paw: SALUTE, doze: 0.8,
    }; },
    /* inspects the enemy. the enemy is a sheet of paper */
    think: (mt, t) => ({
      x: -4, turn: -0.07, open: [0.16, 0.9], slant: [0.7, 0], brow: [[-4, 0.8], [15, -0.2]], mouth: { w: 15, l: 3, r: -4, top: 0, open: 3, skew: 0.9 },
      tuck: 0, hand: [140, -112], elbow: [178, -56], aim: -3.1, paw: FIST, glass: 1, march: 1, doze: 0.2,
    }),
    rattled: (mt, t) => { const w = Stage.calm ? 0 : 1; return {
      y: -10, x: -6, turn: -0.03 + Math.sin(t * 33) * 0.012 * w, open: [1.35, 1.2], slant: [-0.4, -0.5], pupil: 0.06, brow: [[17, -0.5], [21, -0.55]], hat: [0, -34 + Math.sin(t * 27) * 3 * w, 0.1],
      mouth: { w: 28, l: 10, r: 7, top: -1, open: 14 + Math.sin(t * 29) * 2 * w, grit: 1, tooth: 6, lip: 5 }, tuck: 0, hand: [152 + Math.sin(t * 36) * 2 * w, -168], elbow: [152, -84], aim: -1.36, paw: SPREAD, sweat: 1, grip: 1, doze: 0, ear: 0.4, chew: 0,
    }; },
    /* he holds his breath until Europe apologises. the hat is on the boil */
    hurt: (mt, t, s) => {
      const b = force(s), k = smooth(0.7, 1.3, mt), w = mt > 0.3 && !Stage.calm ? 1 : 0, hit = track(mt, [[0, 1], [0.16, 0]]);
      return {
        x: Math.sin(t * 43) * 2 * w - 20 * b * hit, y: -4 - 6 * b + 16 * b * hit, turn: -0.03 + Math.sin(t * 39) * 0.012 * w - 0.12 * b * hit, size: 1 + 0.12 * b, open: [1.35, 1.3], slant: [0.2, 0.2], pupil: 0.05, lead: [0, 0.1, 1], brow: [[8, 0.75], [8, 0.75]],
        hat: [track(mt, [[0, 0], [0.12, 16 * b], [0.4, 0]]), track(mt, [[0, 0], [0.12, -70 * b - 20], [0.4, -34 - 24 * b]]) + Math.abs(Math.sin(t * 17)) * -10 * w + 26 * k, track(mt, [[0, 0], [0.12, 0.2 * b], [0.4, 0]]) + Math.sin(t * 17) * 0.05 * w], flush: 1, steam: 0.6 + 0.7 * b, puff: (0.55 + 0.6 * b) * (1 - 0.5 * k) + Math.sin(t * 43) * 0.03 * w,
        mouth: { w: 13, l: 5, r: 4, top: 0, open: 5, grit: 1, tooth: 3, lip: 6 }, tuck: 0, hand: [154 + Math.sin(t * 41) * 1.6 * w, -118], elbow: [140, -50], aim: -1.5, paw: FIST, sweat: 0.8, grip: 1, doze: 0.05, ear: -0.8, chew: 0,
      };
    },
    /* if he cannot see the page, the page cannot see him */
    dread: (mt, t) => { const w = Stage.calm ? 0 : 1; return {
      y: 13, x: Math.sin(t * 40) * 1.6 * w, turn: -0.03 + Math.sin(t * 36) * 0.01 * w, open: [1.35, 1.3], slant: [-0.5, -0.5], pupil: 0.1, brow: [[0, 0], [0, 0]], hat: [2, 27 + Math.sin(t * 29) * 1.2 * w, 0.055], mouth: { w: 14, l: 8, r: 8, top: 0, open: 4, tooth: 0, lip: 5 },
      tuck: 0, hand: [112, -160], elbow: [152, -84], aim: -1.7, paw: FIST, hide: 1, grip: 1, doze: 0, ear: 0.6, chew: 0,
    }; },
    windup: (mt, t) => {
      const k = smooth(0.1, 0.8, mt), j = k * (Stage.calm ? 0 : 1);
      return {
        y: 3, turn: 0.05, size: 1.05, open: [0.86, 0.8], slant: [0.9, 0.9], pupil: 0.12, brow: [[-3, 1], [-3, 1]], hat: [-6, 13, -0.13], flush: k, gloom: 1, steam: k,
        mouth: { w: 40, l: -4, r: -8, top: -3, open: 21, grit: 1, tooth: 8, lip: 5 }, tuck: 0, hand: [152 + Math.sin(t * 45) * 1.6 * j, -192 + Math.sin(t * 39) * 1.6 * j], elbow: [156, -100], aim: -1.47 + Math.sin(t * 41) * 0.012 * j, sabre: 1,
        horse: [206, -140, -0.4, 0.84], ear: -1, doze: 0.1, chew: 0, grip: 1,
      };
    },
    /* points the whole cavalry at you. they leave at CHARGE.leaves seconds */
    attack: (mt) => ({
      y: track(mt, [[0, 3], [0.24, -20], [0.32, 12, 1], [1, 0]]), turn: track(mt, [[0, 0.05], [0.24, 0.15], [0.32, -0.12, 1], [1, 0]]), size: track(mt, [[0, 1.05], [0.24, 1], [0.32, 1.13, 1], [1, 1.02]]),
      open: [1, 1], slant: [0.7, 0.7], pupil: 0.1, brow: [[4, 0.9], [4, 0.9]], flush: 1, gloom: track(mt, [[0.18, 1], [0.32, 0]]), steam: 1, hat: [track(mt, [[0, -6], [0.24, 0]]), track(mt, [[0, 13], [0.24, -10], [0.32, 9, 1], [1, 0]]), track(mt, [[0, -0.13], [0.24, 0.13], [0.32, -0.1, 1], [1, 0]])],
      mouth: { w: 36, l: 2, r: 0, top: -8, open: track(mt, [[0, 22], [0.24, 32], [0.32, 56, 1], [1, 20]]), tooth: 9, low: 6, tongue: 1, lip: 5 },
      tuck: 0, hand: track(mt, [[0, [152, -192]], [0.22, [172, -230]], [0.27, [190, -150]], [0.32, onto([118, -60], [122, -84], [104, -52]), 1], [0.75, onto([118, -64], [122, -88], [104, -56])], [1.05, [142, -152]]]), elbow: track(mt, [[0.2, [158, -100]], [0.32, onto([160, -104], [92, -48], [160, -84]), 1], [1.05, [150, -92]]]), aim: track(mt, [[0, -1.47], [0.22, -0.72], [0.27, onto(-2.2, -1.4, -2.2)], [0.32, onto(-3.87, -0.16, -3.3), 1], [0.75, onto(-3.82, -0.12, -3.26)], [1.05, -1.8]]), sabre: 1,
      over: mt > 0.28 && mt < 0.8 ? 1 : 0, horse: [track(mt, [[0, 206], [0.2, 226], [0.34, 420, 1]]), track(mt, [[0, -140], [0.2, -176], [0.34, -260, 1]]), -0.5, 0.84], ear: -1, doze: 0, chew: 0, grip: 1,
    }),
    roar: (mt, t) => { const w = Stage.calm ? 0 : 1; return {
      y: -20 + Math.sin(t * 40) * 1.6 * w, turn: Math.sin(t * 3) * 0.05, size: 1.08, open: [1.05, 1], slant: [0.8, 0.8], pupil: 0.07, brow: [[5, 0.8], [5, 0.8]], flush: 1, steam: 1, hat: [0, -30 + Math.sin(t * 21) * 6 * w, Math.sin(t * 5) * 0.05],
      mouth: { w: 44, l: 0, r: 0, top: -14, open: 74 + Math.sin(t * 24) * 4 * w, tooth: 10, low: 7, tongue: 1.1, lip: 5 }, tuck: 0, hand: [162, -204 + Math.sin(t * 17) * 4 * w], elbow: [166, -112], aim: -1.4 + Math.sin(t * 17) * 0.1 * w, paw: FIST, ear: -1, doze: 0, chew: 0, grip: 1,
    }; },
    /* exile. again. the hat takes him, a white flag, and then the hat leaves on foot */
    dying: (mt, t) => {
      const go = track(mt, [[0.5, 0], [1.25, 3 / 11], [2.5, 3 / 11], [4.2, 1]]);
      return {
        x: 0, y: -4, turn: 0, open: [0.9, 0.9], slant: [-0.8, -0.8], pupil: 0.2, lead: [0, -0.7, 0.8], brow: [[15, -0.8], [17, -0.8]],
        mouth: { w: 17, l: 9, r: 9, top: -3 + Math.sin(t * 24) * 0.8, open: 7, lip: 5 }, hat: [0, track(mt, [[0.05, -30], [0.14, -58], [0.28, 158, true]]), track(mt, [[0.14, 0], [0.28, -0.07, true], [0.4, 0.05], [0.5, 0]])],
        tuck: 0, hand: [152, -160], elbow: [150, -90], aim: -1.36, paw: SPREAD, off: track(mt, [[0.14, 0], [0.28, 1, 1]]), white: track(mt, [[0.36, 0], [0.5, 1, 1]]), walk: go, grip: 1, doze: 0.8, ear: go > 0 ? 0.8 : -0.4, chew: 0.4, still: mt > 0.3 ? 1 : 0,
      };
    },
    /* right across his face. Nobody has ever. One hand goes to the medals. The horse saw it too */
    crossed: (mt, t) => { const lip = Stage.calm ? 0 : Math.sin(t * 31), k = smooth(0.5, 0.9, mt); return {
      x: track(mt, [[0, -10], [0.07, 34, 1], [0.22, 2], [0.36, 8]]), y: track(mt, [[0, -8], [0.07, 24, 1], [0.24, -4], [0.36, 0]]), turn: track(mt, [[0, -0.08], [0.07, 0.24, 1], [0.24, 0.03], [0.36, 0.075]]), size: 1.03, open: [1.3, 1.25], slant: [-0.1, 0.5], pupil: 0.16, cross: 1, brow: [[19, -0.35], [3, 0.9]],
      hat: [track(mt, [[0, 0], [0.09, 34, 1], [0.3, 14]]), track(mt, [[0, 0], [0.09, -44, 1], [0.34, -20]]), track(mt, [[0, 0], [0.09, 0.38, 1], [0.34, 0.24]])], flush: smooth(1, 1.8, mt), steam: smooth(1.5, 1.9, mt), puff: 0.3 * k, mouth: { w: 11, l: 6, r: 7, top: -2 + lip * 0.5, open: 3.4, skew: -0.4, tooth: 0, lip: 6 },
      tuck: 0, hand: [track(mt, [[0, 120], [0.24, 62]]), track(mt, [[0, -96], [0.24, -70]])], elbow: [142, -46], aim: -3.02, paw: HEART, own: 1, grip: 1, still: smooth(0.25, 0.45, mt), doze: 0.05, ear: 1, chew: 0, grin: smooth(0.4, 0.55, mt),
    }; },
  };
  const EMPEROR_MOVES = { idle: [0.46, 0.1, 1.9], smug: [0.42, 0.2, 2.3], think: [0.46, 0.14, 1.9], rattled: [0.22, 0.1, 2.8], hurt: [0.05, 0, 0, 1], dread: [0.3, 0.14, 2.3], windup: [0.54, 0.2, 1.9], attack: [0.08, 0, 0, 1], roar: [0.36, 0.26, 2.3], dying: [0.07, 0, 0, 1], crossed: [0.05, 0, 0, 1] };

  /* A wind-up emperor. What he does when nobody has told him to, a different thing every time. And how he takes it when something is loaded (s.load) */
  const DRILL = 'march toes slip horse tick sniff march slip toes tick horse march sniff slip'.split(' ');
  function strut(p, m, s, t) {
    const live = s.calm ? 0 : 1;
    if (m === 'idle') {
      const on = smooth(0.5, 1.3, s.moodT) * live, n = Math.floor(t / ROUND), u = t - n * ROUND, i = Math.floor(u / SLOT); p.tap = on;
      if (i < 2) {
        const v = clamp((u - i * SLOT) / 2.4), act = DRILL[(n * 2 + i) % DRILL.length], k = on * smooth(0, 0.14, v) * (1 - smooth(0.84, 1, v));
        if (act === 'march') p.march = on;
        else if (act === 'toes') { const up = on * smooth(0.04, 0.2, v) * (1 - smooth(0.72, 0.78, v)), wob = up * Math.sin(v * 40) * smooth(0.3, 0.7, v); p.toes = up; p.y += 9 * on * bump(0.76, 0.92, v); p.turn += 0.03 * wob; p.x += 3 * wob; p.brow[0][0] += 7 * up; p.brow[1][0] += 7 * up; p.tap = 0; }       // for the portrait
        else if (act === 'slip') { const d = on * smooth(0.06, 0.4, v) * (1 - smooth(0.6, 0.64, v)), up = on * bump(0.6, 0.86, v); p.hat = [p.hat[0], p.hat[1] + 36 * d - 26 * up, p.hat[2] + 0.05 * d]; p.y += 6 * d - 7 * up; p.turn -= 0.08 * up; p.stare = d; p.still = d > 0.5 ? 1 : 0; p.mouth.w -= 5 * d; }       // it was made to measure. it was not his measure
        else if (act === 'horse') { const q = on * smooth(0.08, 0.14, v) * (1 - smooth(0.6, 0.68, v)); p.lead = [1, 0.35, q]; p.turn += 0.07 * q; p.x += 6 * q; p.brow[1][0] += 8 * q; p.brow[1][1] -= 0.5 * q; p.chew *= 1 - q; p.doze = lerp(p.doze, 0, q); p.ear = lerp(p.ear, -0.4, q); }       // who said that
        else if (act === 'tick') { const c = on * (v < 0.12 ? 0 : v < 0.24 ? -1 : v < 0.36 ? -2 : v < 0.5 ? -3 : v < 0.62 ? 1 : v < 0.74 ? 2 : 0) / 3; p.turn += 0.09 * c; p.x += 9 * c; p.lead = [c, 0.1, Math.abs(c) > 0.1 ? 0.9 : 0]; }
        else if (act === 'sniff') { p.sniff = k; p.open = mix(p.open, [0.3, 0.34], k); p.y -= 5 * k; p.brow[0][0] += 5 * k; p.brow[1][0] += 9 * k; }
      } else {
        const v = clamp((u - 2 * SLOT) / 3), h = on * smooth(0, 0.16, v) * (1 - smooth(0.88, 1, v)); p.still = h; p.tap *= 1 - h;
        if (n % 2) { p.hat = [p.hat[0], p.hat[1] + 50 * h, p.hat[2]]; p.y += 5 * h; p.stare = h; p.doze = lerp(p.doze, 0.1, h); p.chew *= 1 - h; }                                                              // the hat comes down, and the rosette winds itself up
        else { p.horse = mix(p.horse, [168, -142, -0.36, 0.9], h); p.doze = lerp(p.doze, 0.12, h); p.mutter = h; p.open = mix(p.open, [1.12, 1.12], h); p.pupil = lerp(p.pupil, 0.08, h); p.slant = mix(p.slant, [0.15, 0.15], h); p.lead = [0.06, 0.34, h]; p.brow = mix(p.brow, [[6, 0], [6, 0]], h); p.stare = h; }       // clockwork stops. The horse leans in and tells him something about you
      }
    }
    const l = clamp(s.load || 0); if (l > 0.02 && (m === 'idle' || m === 'smug' || m === 'think')) {
      const a = smooth(0.12, 0.32, l), b = smooth(0.36, 0.62, l), c = smooth(0.7, 1, l), every = lerp(2.5, 1.3, l), u = (t % every) / every, q = a * Math.max(c, u < lerp(0.3, 0.7, b) ? smooth(0, 0.03, u) : 0), shy = live * Math.sin(t * 37) * c, w = smooth(0.68, 0.86, l), eye = m === 'think' ? 1 - w : 0;
      p.lead = mix(p.lead, [0.1, 1, 0.97], q * (1 - eye)); p.still = Math.max(p.still, b * 0.7); p.open = mix(p.open, [1.1, 1.1], Math.max(b, q * 0.7) * (1 - eye)); p.pupil = lerp(p.pupil, 0.1, b); p.slant = mix(p.slant, [-0.4, -0.4], b * (1 - eye)); p.brow = mix(p.brow, [[13, -0.65], [15, -0.7]], b * (1 - eye)); p.drip = b; p.tap *= 1 - b; p.march *= 1 - b;
      p.mouth = mix(p.mouth, { w: 31, l: -3, r: -2, top: 0, open: 14 + shy, skew: 0, tooth: 7, low: 0, grit: 1, tongue: 0, lip: 5 }, b * (1 - 0.5 * eye)); p.x = lerp(p.x, 20, c) + shy * 1.2; p.y = lerp(p.y, 5, c); p.turn = lerp(p.turn, 0.14, c); p.toes *= 1 - c; p.hat = mix(p.hat, [-6, 15, -0.05], c); p.grip = Math.max(p.grip, c);
      const y0 = p.hand; p.tuck = Math.min(p.tuck, l > 0.68 ? 0 : 1); p.glass = Math.min(p.glass, 1 - smooth(0.6, 0.7, l)); p.hand = mix(y0, [150, -214 + shy], w); p.elbow = mix(p.elbow, [178, -116], w); p.aim = lerp(p.aim, -1.82, w); p.paw = mix(p.paw, HEART, w); p.horse = mix(p.horse, [226, -140, -0.24, 0.8], c); p.doze = lerp(p.doze, 0, b); p.chew *= 1 - b; p.ear = lerp(p.ear, -0.7, c);
    }
    return p;
  }
  /* The felt, all that bends of it. Once as a picture for each half of his day, as he wears it when he sits there and when he draws his sabre (CAPS: size, turn). When he throws himself about it is drawn line by line */
  const CAPS = [[1, 0], [1.05, -0.08]];
  function felt(g, dark, flop) {
    const lit = dark ? C.hot : C.deep; B.hatAll.fill(g, C.ink, flop); B.liningLn.fill(g, lit, flop); if (dark) B.hatHot.fill(g, lit, flop); else { B.hatLit.fill(g, lit, flop); B.hatFe.fill(g, lit, flop); B.hatShine.fill(g, C.pale, flop); }
    B.hatFold.fill(g, lit, flop); B.braidBk.fill(g, C.ink, flop); B.braid.fill(g, C.accent, flop); B.braidLn.fill(g, C.ink, flop);
  }
  /* The picture bends like the flag does: in upright strips, each a pixel higher or lower than the one beside it. That does for a head that is held a little to one side as well. bend(x): how far the felt hangs down there. Says no if that would not be good enough */
  function cap(g, dark, bend) {
    const M = g.getTransform(), v = Stage.view, k = v.s * v.dpr * (v.side ? 1 : 0.93), z = Math.hypot(M.a, M.b) / k, i = CAPS.findIndex((c) => Math.abs(z / c[0] - 1) < 0.012 && Math.abs(M.b / M.a - c[1]) < 0.1); if (i < 0 || M.a < 0) return false;
    const c = Math.cos(CAPS[i][1]), d = Math.sin(CAPS[i][1]), m = { a: M.a * c - M.c * d, b: M.b * c - M.d * d, c: M.a * d + M.c * c, d: M.b * d + M.d * c, e: M.e, f: M.f };      // what is left to turn
    const q = peer(g, B.caps[dark ? 1 : 0][i]); if (!q) return false; const [cv, l, t, w] = q, r = cv.width / w, X = Math.round(m.a * l + m.c * -60 + m.e), drop = (p) => { const x = l + p / r; return Math.round(m.b * x + m.d * (t + bend(x)) + m.f); }, end = Math.min(cv.width, g.canvas.width - X);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (let p = Math.max(0, -X), from = p, y = drop(p); p < end; ) { p = Math.min(end, p + 3); const next = p < end ? drop(p) : y + 1; if (next === y) continue; g.drawImage(cv, from, 0, p - from, cv.height, X + from, y, p - from, cv.height); from = p; y = next; } g.restore(); return true;
  }
  function buildNapoleon() {
    seed(15000); B = { pose: actor(EMPEROR, EMPEROR_MOVES, strut), look: F.gaze(260), sprites: [], late: { x: spring(1.5, 0.22), y: spring(1.8, 0.2), a: spring(1.6, 0.2), eyeX: spring(0.9, 0.8), eyeY: spring(0.9, 0.8), fringe: spring(2.6, 0.16), blade: spring(3.4, 0.18), horse: spring(0.9, 0.35), cheek: spring(4, 0.16) } };
    const fine = { rough: 0.5 };
    // ---- the hat
    const crest = '-336,46! -296,6 -250,-42 -200,-84 -140,-116 -72,-134 0,-141 74,-133 142,-114 202,-81 252,-39 298,10 338,50!', under = '286,26 232,6 168,-14 96,-28 0,-34 -96,-28 -170,-13 -234,8 -284,26';
    B.hatBack = form('-322,40! -276,-34 -216,-104 -134,-154 -46,-180 48,-181 138,-155 222,-104 282,-32 324,42! 0,-60', { w: [3, 6], shade: 1.4, rough: 1.4, step: 9 });
    B.hat = form(`${crest} ${under}`, { w: [3, 8], shade: 1.4, rough: 1.4, step: 9 });
    B.hatAll = merge(B.hatBack.out, B.hat.out);          // ink on ink: all of it is one shape
    B.hatLit = merge(blot('-316,30! -262,-38 -204,-82 -138,-116 -66,-134! -96,-104 -146,-78 -194,-46 -230,-14 -252,12 -284,27!', { rough: 1.6, step: 9 }), blot('98,-132! 150,-112 210,-76 262,-32 306,14! 262,-14 212,-52 158,-86 124,-106!', { rough: 1.4, step: 9 }));       // the light comes from his right, as in all the paintings
    B.hatFe = thin(merge(feather('-258,8 -232,-16 -194,-48 -146,-80 -96,-106', { n: 26, len: [14, 46], w: 10, dir: 0.9 }), feather('124,-104 160,-82 214,-48 260,-12', { n: 23, len: [8, 38], w: 5.6, dir: 2.3 })), 2); B.liningLn = all(['-232,-112,.6 -196,-138,4.4 -150,-160,.6', '-170,-142,.5 -120,-166,3.4 -74,-176,.5', '76,-178,.5 122,-168,3.4 160,-150,.5', '150,-160,.6 196,-138,4.4 236,-110,.6'], brush, { rough: 0.8, step: 10 });      // the back flap, standing behind the front one
    B.hatShine = thin(merge(bristles('-262,-18,8 -206,-62,22 -146,-92,14', { n: 7, w: 2.8 }), bristles('-226,-10,6 -186,-44,14 -140,-70,8', { n: 5, w: 2.2 }), bristles('178,-82,5 222,-54,10 256,-24,5', { n: 4, w: 2 })), 5); B.hatHot = thin(merge(feather('-300,34 -262,-14 -204,-60 -138,-96 -70,-116', { n: 30, len: [10, 34], w: 9, dir: 0.8 }), feather('70,-116 150,-92 210,-58 262,-14 300,30', { n: 30, len: [10, 30], w: 9, dir: 2.2 })), 2);
    B.hatFold = all(['-30,-56,.6 -66,-80,4.4 -100,-110,1', '-34,-46,.6 -100,-58,6 -160,-84,1', '40,-56,.6 80,-78,4.4 108,-108,1', '44,-44,.6 110,-54,6 172,-78,1', '-120,-34,.6 -168,-26,3.6 -214,-4,.6', '120,-34,.6 168,-28,3.6 212,-8,.6'], brush, { rough: 0.8, step: 10 });
    // braid: walk the crest and lay a gold rope along it
    const q = sample(pts(crest), false, 11), nn = normals(q, false), rope = q.map((p, i) => [p[0] - nn[i][0] * 9, p[1] - nn[i][1] * 9]).filter((p, i) => i > 0 && i < q.length - 1);
    const lace = (off, w) => rope.map((p, i) => `${(p[0] - nn[i + 1][0] * off).toFixed(1)},${(p[1] - nn[i + 1][1] * off).toFixed(1)},${w}`).join(' ');
    B.braidBk = brush(lace(0, 20), { rough: 0.8, step: 9 }); B.braid = brush(lace(0, 14), { rough: 0.6, step: 9 }); B.braidLn = merge(brush(lace(-3.4, 1.8), { rough: 0.4, step: 9 }), ...rope.filter((p, i) => i % 4 === 1).map((p) => blot(`${p[0] - 6},${p[1]}! ${p[0]},${p[1] - 4}! ${p[0] + 6},${p[1]}! ${p[0]},${p[1] + 4}!`)));

    B.caps = [false, true].map((dark) => CAPS.map((c) => { const q = F.sprite((g) => at(g, 0, 0, c[1], 1, () => felt(g, dark)), [-356, -196 - 340 * Math.abs(c[1]), 358, 62 + 340 * Math.abs(c[1])], { still: true, get zoom() { return Stage.view.side ? c[0] : c[0] * 0.93; } }); B.sprites.push(q); return q; }));
    B.cockade = [form(pleats(14, 30, 38), { w: [2.8, 4.8], shade: 1.2, step: 3 }), blot(pleats(14, 21, 25), { step: 3 }), blot('-13,0 0,-13 13,0 0,13'), rays(14, 26, 33, 2.4)]; B.loop = [brush('2,-86,24 1,-60,22 0,-34,20', { rough: 0.5 }), brush('2,-86,16 1,-60,15 0,-38,13', { rough: 0.4 }), brush('2,-86,3 1,-60,3 0,-38,3', { rough: 0.3 })];
    // ---- the face
    B.face = form('-60,-60 -72,-20 -77,10 -72,34 -54,56 -26,69 2,72 28,69 56,55 73,32 77,8 72,-22 60,-60 0,-70', { w: [2, 5.5], shade: 0.7, rough: 0.6 });
    B.faceSh = blot('36,-80! 53,-46 59,-20 53,2 62,20 51,38 56,54 34,80! 110,90! 110,-80!', { rough: 0.9 }); B.faceFe = merge(feather('56,-44 58,-18 53,2 60,20 52,38 55,54', { n: 15, len: [8, 23], w: 5.4, dir: Math.PI + 0.2 }), feather('8,73 22,71 36,64', { n: 5, len: [6, 15], w: 5, dir: -1.9 }), feather('-72,-16 -76,8 -72,32', { n: 7, len: [6, 14], w: 4.4, dir: 0.1 }));
    B.brim = blot('-90,-90! 90,-90! 88,-34! 70,-30 58,-40! 40,-32 22,-41! 4,-34 -16,-42! -36,-34 -56,-42! -70,-32 -88,-36!', { rough: 0.8 });
    B.gloom = blot('-100,-110! 100,-110! 96,20! 78,26 62,14! 44,24 30,13! 12,22 0,16! -14,24 -30,13! -46,24 -62,15! -80,26 -96,18!', { rough: 0.9 });
    B.side = merge(blot('-62,-54! -78,-38 -88,-12 -84,14 -76,34 -67,47! -64,8 -56,-38!'), blot('62,-54! 78,-38 88,-12 84,14 76,34 67,47! 64,8 56,-38!'));
    B.lock = merge(brush('14,-54,18 3,-36,14 -9,-25,10 -8,-14,6.6 4,-13,4 6,-20,.8', { step: 3, rough: 0.3 }), brush('28,-52,9 23,-40,7 15,-32,3 10,-30,.6', { rough: 0.3 }), brush('-12,-52,8 -24,-41,6 -31,-35,.8', { rough: 0.3 })); B.sideLn = all(['-66,-44,.5 -80,-16,2.4 -78,14,.5', '-72,-30,.4 -84,-8,1.8 -81,18,.4', '80,-20,.5 80,0,2.2 76,20,.5'], brush, { rough: 0.5 });       // one, and he sleeps in a net for it
    B.nose = form('-8,-8 -11,12 -19,24 -22,35 -14,42 -3,40 3,45 10,40 20,40 23,31 18,22 11,10 8,-8 0,-12', { w: [1.2, 4.2], shade: 0.7, rough: 0.5 }); B.noseSh = blot('3,-14! 8,24! 6,48! 40,50! 40,-14!'); B.noseTip = blot('-30,60! -24,26 -10,22 0,26 6,40 4,60!'); B.nostril = merge(brush('-21,36,.8 -14,33.6,3.6 -8,39,.8'), brush('8,39,.6 13,34,2.8 19,36,.5'));
    B.ear = form('0,-14 -12,-18 -17,-4 -13,12 -3,18 4,8', { w: [2, 5], shade: 2.4 }); B.earLn = brush('-4,-8,.8 -11,-6,3.4 -8,7,.8');
    B.jowl = all(['-40,22,.8 -29,36,4 -30,51,.8', '40,22,.8 29,36,4 30,51,.8', '-8,66,.5 0,64,2.6 8,66,.5'], brush);
    B.flush = blot('-120,0! -96,-9 -76,2! -58,-10 -40,2! -22,-8 -4,3! 16,-9 34,2! 54,-10 74,2! 96,-8 120,0! 120,330! -120,330!', { rough: 0.8, step: 8 });
    // ---- the rest of him, scene space
    B.coat = form('-58,-124! -82,-112 -90,-92 -84,-70 -92,-52! -60,-40 -30,-46 0,-48 30,-46 62,-40 94,-52! 84,-70 90,-92 82,-112 58,-124! 0,-116', { w: [2.4, 6], shade: 0.9, rough: 0.7 });
    B.coatSh = blot('44,-130! 56,-100 50,-70 60,-30! 110,-20! 110,-130!', { rough: 1 }); B.coatFe = merge(feather('54,-116 56,-92 51,-68 58,-40', { n: 11, len: [9, 24], w: 6, dir: Math.PI }), feather('-88,-60 -72,-48 -56,-45', { n: 6, len: [6, 20], w: 5, dir: -0.9 })); B.coatNight = merge(blot('-60,-130! -66,-96 -62,-68 -76,-44! -76,-20! 110,-20! 110,-130!', { rough: 1 }), feather('-60,-118 -66,-94 -62,-70 -72,-50', { n: 10, len: [8, 20], w: 6, dir: Math.PI }));
        B.vest = form('-30,-122! -40,-94 -38,-66 -30,-48! 0,-42 30,-48! 40,-66 42,-94 32,-122!', { w: [2, 3.4] }); B.vestLn = all(['0,-112,.8 2,-80,3.4 0,-42,1.4', '-24,-60,.4 -12,-54,2 -2,-56,.4', '24,-58,.4 12,-52,2 4,-54,.4'], brush, { rough: 0.5 });
    B.lapel = [form('-30,-124! -44,-122 -58,-100 -46,-68 -44,-50! -30,-48 -38,-72 -40,-96!', { w: [1.4, 3.4] }), form('32,-124! 46,-122 60,-100 48,-68 46,-50! 30,-48 38,-72 42,-96!', { w: [1.4, 3.4] })];
    B.sash = form('-52,-120! -34,-124! 44,-54! 34,-38!', { w: [2, 4] }); B.sashLn = brush('-42,-120,.6 0,-84,2.6 36,-46,.8', { rough: 0.5 });
    B.collar = form('-46,-128! -40,-106 -18,-98 0,-108! 18,-98 40,-106 46,-128!', { w: [1.6, 4] }); B.stock = blot('-30,-132! -16,-108 0,-100 16,-108 30,-132!');
    B.legs = form('-40,-64! -46,-43! -9,-42! 0,-54! 9,-42! 46,-43! 40,-64!', { w: [1.6, 4] }); B.boots = [-1, 1].map((d) => blot(d < 0 ? '-45,-46! -8,-45! -8,-31! -20,-28 -46,-28 -62,-30 -58,-37 -45,-40!' : '45,-46! 8,-45! 8,-31! 20,-28 46,-28 62,-30 58,-37 45,-40!'));
    B.pad = form('-40,-4 -30,-16 0,-21 30,-15 40,-3 26,8 0,11 -28,8', { w: [2, 5], shade: 1.2 }); B.padSh = blot('4,-24! 14,-10 6,14! 50,20 50,-20!');
    B.hair = blot('-72,-20! -76,-54 -58,-80! -66,-88! -40,-88 -30,-94! -34,-108! -14,-96 2,-98! 6,-114! 18,-98 38,-92! 54,-98! 54,-82 72,-58 76,-20!', { rough: 0.8 });
    B.rim = merge(brush('-72,-2,.8 -68,28,5 -48,53,6 -12,68,.8'), bristles('-60,36,6 -40,54,12 -8,60,8', { n: 5, w: 2 }), bristles('-66,-2,5 -62,20,9 -54,36,5', { n: 4, w: 1.8 }));
    seed(15127); // what the hilt is made of: the piece across, and the bow that goes round in front of the fingers, down to the end of the grip
    B.blade = form('-6,-22! 7,-22! 8,-80 0,-130 -20,-174 -46,-206! -34,-160 -20,-120 -9,-76', { w: [2, 5], shade: 0.4, rough: 0.5 }); B.bladeSh = blot('3,-24! 7,-24! 8,-80 0,-130 -20,-174 -46,-206! -22,-168 -5,-128 3,-80', { rough: 0.5 });
    B.guard = form('-26,-33! -24,-43 0,-46 27,-42! 42,-28 44,4 29,32 5,45! 2,38! 22,26 35,3 32,-20 23,-32!', { w: [2, 4.6] });
    // felt does not burn at once: it gets holes, and the rim of every hole glows
    B.holes = [[-194, -26, 22, 1.1], [-126, -60, 16, 0.9], [160, -38, 18, 1], [214, -4, 13, 1]].map(([x, y, r, k], i) => { const cut = (q) => blot(F.star(8, r * q * 0.72, r * q, 15210 + i, k * 1.15, 0.9), { rough: 1.2, step: 5 }); return { x, y, sd: i * 2.7, cuts: [cut(1.26), cut(1.12), cut(0.94)] }; });
    B.glow = [6, 0].map((w) => all(['-296,35,8 -276,26,4 -258,19,8 -240,10,3.4 -220,4,7 -200,-5,3 -182,-10,6 -160,-15,2.4 -142,-20,4.6 -116,-26,.8', '296,35,8 276,26,4 258,18,8 240,9,3.4 220,3,7 200,-6,3 182,-11,6 160,-16,2.4 142,-21,4.6 114,-27,.8'], (q) => brush(q.replace(/,([\d.]+)(?= |$)/g, (m, z) => ',' + (+z + (+z > 1 ? w : 0.4))), { step: 6 })));
    B.atlas = F.sprite((g) => atlases(g), [-160, -36, 160, 44]); B.sprites.push(B.atlas);
    B.rosette = cel(B.sprites, [0], pleated, [-48, -48, 48, 48], 1.3)[0]; B.padded = cel(B.sprites, [0], (g) => { B.pad.draw(g, C.accent, C.ink); B.pad.within(g, () => B.padSh.fill(g, C.ink)); line(g, [[-26, -6, 0.6], [-6, -13, 3], [4, -13, 0.6]], C.pale); }, [-50, -30, 50, 20])[0];
  }
  function atlases(g) {
    seed(15600);
    const book = (x0, x1, y0, y1, fill, title, col) => { form(`${x0},${y0}! ${x1},${y0 + 1}! ${x1 + 2},${y1}! ${x0 - 1},${y1 - 1}!`, { w: [2, 4.6], shade: 1.2, rough: 0.7 }).draw(g, fill, C.ink); g.fillStyle = C.ink; g.fillRect(x1 - 26, y0, 9, y1 - y0); g.fillRect(x0 + 12, y0, 5, y1 - y0); g.fillRect(x1 - 33, y0, 2, y1 - y0); g.fillRect(x0 + 20, y0, 2, y1 - y0); hatch(`${x0},${y1 - 6}! ${x1},${y1 - 5}! ${x1},${y1}! ${x0},${y1}!`, { a: -0.9, s: 5, w: 1.5 }).fill(g, C.ink); letters(g, title, (x0 + x1) / 2 - 6, (y0 + y1) / 2 + 0.5, 17.5, 0, col, WIDE); };
    book(-122, 114, -26, -1, C.hot, 'EUROPE (MINE)', C.pale); book(-138, 134, 0, 28, C.deep, 'RUSSIA (LATER)', C.accent);
  }

  /* an eye that is all grudge: flat lid, small pupil. o: open 0..1.4, slant + angry, blank */
  function glare(g, x, y, f, o) {
    const Wd = 23, k = o.open;
    if (k < 0.08) { line(g, [[x - f * Wd, y - 2, 1], [x, y + 5, 5], [x + f * Wd * 0.9, y + 3, 1]], C.ink); return; }
    const top = -15 * k, a = o.slant, O = [-Wd, -1 - a * 7], I = [Wd * 0.92, 4 + a * 5], bot = 5 + 10 * Math.min(1, k * 1.2);
    at(g, x, y, 0, f, () => {
      const lid = () => { g.moveTo(O[0], O[1]); g.bezierCurveTo(-Wd * 0.7, top - 5 * k - a * 5, Wd * 0.3, top - 2 * k + a * 12, I[0], I[1]); };
      const path = () => { g.beginPath(); lid(); g.bezierCurveTo(Wd * 0.7, bot + 3, -Wd * 0.7, bot + 4, O[0], O[1]); g.closePath(); };
      path(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = o.fill || C.pale; g.fill();
      g.save(); path(); g.clip();
      if (!o.blank) { const px = o.look.x * 11 * f, py = o.look.y * 7 + 1, r = 3 + 13 * o.pupil; dot(g, px, py, r + 2.4, r + 2.4, C.deep); dot(g, px, py, r, r, C.ink); dot(g, px - f * r * 0.35, py - r * 0.4, r * 0.32, r * 0.32, C.pale); }
      g.restore();
      g.beginPath(); lid(); g.lineWidth = 6.5; g.lineCap = 'round'; g.stroke();
      line(g, [[-Wd * 0.84, bot + 4.5, 0.8], [0, bot + 10, 3.8], [Wd * 0.74, bot + 5, 0.8]], o.bag || C.hot);       // he has not slept since Austerlitz
    }, 1);
  }

  const HEAD = [0, -184], PAWS = { glove: C.pale, hem: C.pale, ink: C.ink };
  function boss(g, t, s) {
    const p = B.pose(s, t), live = s.calm ? 0 : 1, blow = s.hurt * s.hurt, e = s.enraged, dark = e > 0.5, go = live * (1 - p.still), D = B.late, idle = s.mood === 'idle';
    const x0 = HEAD[0] + p.x, y0 = HEAD[1] + p.y, seen = B.look(s, t, x0, y0), ex = D.eyeX(t, seen.x) * (1 - p.lead[2]) * go, ey = D.eyeY(t, seen.y) * (1 - p.lead[2]) * go, look = { x: lerp(seen.x, p.lead[0], p.lead[2]), y: lerp(seen.y, p.lead[1], p.lead[2]) };
    const hx = x0 + tock(t, 0.62, (i) => hash(i * 3) * 4) * go + ex * 5, hy = y0 - Math.abs(Math.sin(t * 2.5)) * 2.4 * go + 5 * blow - p.toes * 12 + ey * 2, tilt = p.turn + tock(t, 0.62, (i) => hash(i * 7) * 0.05) * go + ex * 0.03, body = p.y * 0.55 - p.toes * 11;
    const lag = (v, m) => clamp(v, -m, m) * live, dx = lag(D.x(t, hx + p.hat[0]) - hx - p.hat[0], 40), dy = lag(D.y(t, hy + p.hat[1]) - hy - p.hat[1], 46), da = lag(D.a(t, tilt + p.hat[2]) - tilt - p.hat[2], 0.3), wag = lag(D.fringe(t, body + hx * 0.4) - body - hx * 0.4, 16), free = p.tuck < 0.5 && p.off < 0.5, lens = [x0 + 71 + look.x * 24, y0 + 40 + look.y * 12];
    dusk = dark ? 0.24 : 0; g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * live, 0);

    // ---- behind him
    if (e < 0.55) { const q = p.horse, chewing = p.chew * Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 0.8) > -0.2 ? 0.3 : 0); horse(g, t, { neck: 1, x: q[0] + e * 560, y: q[1] + Math.sin(t * 1.1) * 3 * go, turn: q[2] + Math.sin(t * 0.7) * 0.02 * go + p.grin * Math.sin(t * 19) * 0.018 * live, size: q[3], ear: p.ear, lid: p.doze, pupil: lerp(0.5, 0.3, Math.max(p.mutter, p.grin)), look: p.mutter > 0.5 || p.grin > 0.5 ? { x: -0.7, y: p.grin > 0.5 ? -0.2 : 0.5 } : look, jaw: p.mutter > 0.6 ? 0.16 + 0.16 * Math.sin(t * 17) * Math.sin(t * 5) : chewing * go, grin: p.grin }); }

    // ---- body
    if (free) upperArm(g, p, body); outArm(g, holding(p, s), 0);
    if (Stage.view.side && s.mood !== 'dying') { g.save(); g.beginPath(); g.rect(-170, -40, 340, 39.4); g.clip(); B.atlas.draw(g); g.restore(); } else B.atlas.draw(g);        // across, the window ends just where the lower book begins: nothing but a blue hair of it
    const pace = p.walk * 11, step = Math.floor(pace), lift = Math.sin((pace % 1) * Math.PI) * (p.walk > 0 && p.walk < 1 ? 1 : 0), wx = -(step + smooth(0, 1, pace % 1)) * 46, wy = -5 * lift; g.save(); if (p.walk) g.translate(wx, wy);        // eleven short steps to Saint Helena
    B.boots.forEach((b, i) => { const d = i ? 1 : -1; if (p.walk) { const up = (step & 1) === i ? lift : 0; at(g, -10 * up, -15 * up, 0.24 * up, 1, () => b.fill(g, C.ink)); return; } const tap = i && idle ? Math.max(0, tock(t, 0.21, (k) => (k % 17 < 6 && k & 1 ? 1 : 0), 0.05)) * p.tap : 0; at(g, d * (i ? 40 - 16 * p.toes : 40), -28, d * (p.toes * 0.5 - tap * 0.24), 1, () => { g.translate(-d * 40, 28); b.fill(g, C.ink); }); });
    at(g, 0, -9 * p.toes, 0, 1, () => B.legs.draw(g, C.pale, C.ink));
    at(g, 0, body - 124, 0, 1, () => {
      g.translate(0, 124); B.coat.draw(g, C.deep, C.ink); B.coat.within(g, () => { if (dark) B.coatNight.fill(g, C.ink); else { B.coatSh.fill(g, C.ink); B.coatFe.fill(g, C.ink); } });
      B.vest.draw(g, C.pale, C.ink); B.vestLn.fill(g, C.ink); B.lapel.forEach((l) => l.draw(g, C.hot, C.ink)); B.sash.draw(g, C.hot, C.ink); B.sashLn.fill(g, C.ink);
      for (const [x, y] of [[-50, -102], [-46, -84], [-43, -66], [51, -102], [47, -84], [44, -66]]) { dot(g, x, y, 5, 5, C.ink); dot(g, x, y, 3.2, 3.2, C.accent); }
      if (p.tuck < 0.5) line(g, [[26, -98, 0.6], [31, -82, 5], [27, -62, 0.8]], C.ink);
      if (p.tuck >= 0.5) tucked(g, t, go);
      pads(g, t, wag);
      B.stock.fill(g, C.ink); B.collar.draw(g, C.hot, C.ink);
    }, 0.89);

    // ---- head
    if (p.white > 0.02) surrender(g, t, hx + p.hat[0] - 75, hy + p.hat[1] - 194 + dy * 0.4, p.white);
    const shake = p.flush > 0.8 && s.mood !== 'dying' ? noise1(t * 38, 3) * 2.4 * live : 0;
    if (p.steam > 0.05) for (const d of [-1, 1]) kettle(g, hx + d * 88, hy - 4, d, t + (d > 0 ? 0.31 : 0), p.steam, dark);
    at(g, hx + shake, hy, tilt, p.size * (1 - blow * 0.05), () => {
      const drop = Math.max(0, p.mouth.open + s.talk * 9 - 6) * 0.86, puff = Math.max(0, D.cheek(t, p.puff)), jaw = (x, y, o) => { const k = smooth(28, 70, y); o[0] = x * (1 + drop * 0.002 * k + puff * 0.62 * Math.exp(-Math.pow((y - 34) / 27, 2))) - ex * 0.8; o[1] = y + drop * k; };
      const red = Math.max(p.flush, e > 0.4 ? 1 : 0), dim = Math.max(p.gloom, dark ? 1.2 : 0), sn = p.sniff * Math.sin(t * 26) * live;
      if (p.hat[1] + dy < -8) B.hair.fill(g, C.ink);
      for (const d of [-1, 1]) at(g, d * 78, 2, clamp(dy * 0.008, -0.2, 0.2) * d, -d, () => { B.ear.draw(g, C.hot, C.ink); B.earLn.fill(g, C.ink); }, 1);
      B.face.draw(g, C.pale, C.ink, jaw);
      B.face.within(g, () => {
        for (const d of [-1, 1]) dot(g, d * 58, 28, 24, 24, C.hot);       // painted on, like everybody's who comes out of a box
        if (red > 0.02) at(g, Math.sin(t * 1.4) * 4, lerp(120, -82, red) + drop * 0.6, 0, 1, () => B.flush.fill(g, C.hot));       // it climbs like a thermometer
        B.faceSh.fill(g, C.ink, jaw); B.faceFe.fill(g, C.ink, jaw); B.brim.fill(g, C.ink);
        if (dim > 0.02) at(g, 0, (dim - 1) * 90 - 30, 0, 1, () => B.gloom.fill(g, C.ink));
        if (p.hat[1] > 60) at(g, 0, -30, 0, 1, () => B.gloom.fill(g, C.ink));        // the hat has gone over his head: only hair looks out of the top, no slits of forehead
      }, jaw);
      line(g, [[-60, -60], [0, -70], [60, -60], [72, -22], [77, 8], [73, 32], [54, 56]].map(([x, y]) => { const o = [0, 0]; jaw(x, y, o); return [o[0], o[1], 3.4]; }), C.ink);       // or the red shines through round the edge of his hair
      B.jowl.fill(g, C.ink); if (dark) B.rim.fill(g, C.accent, jaw); B.side.fill(g, C.ink); B.sideLn.fill(g, dark ? C.hot : C.deep);
      const shut = p.still > 0.4 ? 0 : Math.max(s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : F.blink(t, 3.7), p.flick, blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0), night = dim > 0.5;
      const eyes = () => { for (const [i, x, f] of [[0, -31, 1], [1, 31, -1]]) glare(g, x, -4, f, { open: p.open[i] * (1 - shut), slant: p.slant[i], pupil: lerp(p.pupil, 0.08, dark ? 0.8 : 0), look: { x: lerp(look.x, i ? -1 : 1, p.cross), y: lerp(look.y, 0.7, p.cross) }, fill: dark ? C.accent : C.pale, bag: night || p.hide > 0.5 ? C.hot : null }); }; eyes();
      if (p.hat[1] <= 60) for (const [i, x, d] of [[0, -31, 1], [1, 31, -1]]) { const b = p.brow[i], up = b[0] + s.talk * 3 + clamp(dy * -0.12, -4, 4), a = b[1]; line(g, [[x - d * 30, -23 - up - a * 8, 1.5], [x - d * 14, -31 - up - a * 5, 10], [x + d * 8, -23 - up + a * 9, 12], [x + d * 24, -14 - up + a * 14, 6]], night ? C.accent : C.ink); }
      at(g, sn * 1.4, 0, sn * 0.05 - ex * 0.05, 1, () => { B.nose.draw(g, red > 0.7 ? C.hot : C.pale, C.ink); B.nose.within(g, () => { B.noseTip.fill(g, C.hot); B.noseSh.fill(g, C.ink); }); B.nostril.fill(g, C.ink); if (red > 0.7) line(g, [[-6, 0, 0.6], [-9, 14, 3.6], [-15, 26, 0.8]], dark ? C.accent : C.pale); if (e > 0.75 && red > 0.7 && s.mood !== 'dying') { const u = (t / 1.7) % 1, f = Math.max(0, u - 0.6) * 1.7; F.drop(g, 1, 46 + 640 * f * f, 5.6 * smooth(0, 0.5, u) * Math.min(1, Math.max(0, 0.42 - f) * 9), 1.57, C.pale, C.ink); } }, 1 - 0.05 * p.sniff);      // it is warm under there
      const m = { ...p.mouth }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 13)) * (dark ? 0.35 : 1);
      g.save(); g.translate(0, 56); F.mouth(g, m, { ink: C.ink, teeth: C.pale, tongue: C.hot, throat: C.ink }, { n: 8 }); if (m.grit > 0.5 && m.open > 3) bite(g, m, C.ink); g.restore();
      if (puff > 0.1) for (const d of [-1, 1]) { line(g, [[d * 22, 40, 0.8], [d * 27, 54, 4.4], [d * 21, 68, 0.8]], C.ink); if (puff > 0.4) line(g, [[d * (60 + 36 * puff), 14, 0.6], [d * (68 + 42 * puff), 30, 5], [d * (66 + 40 * puff), 46, 0.6]], dark ? C.accent : C.pale); }
      at(g, 6, -48, clamp(-dx * 0.012 - da * 1.4, -0.4, 0.4), 1, () => { g.translate(-6, 48); B.lock.fill(g, C.ink); });
      if (p.drip > 0.4) { const u = (t / lerp(2.6, 1.5, p.drip)) % 1; if (u < 0.8) F.drop(g, -56 - Math.sin(u * 3) * 9, lerp(-30, 52, u * u * 1.3), 7.6 * smooth(0.4, 0.7, p.drip) * smooth(0, 0.1, u) * Math.min(1, (0.8 - u) * 8), 1.57, C.pale, C.ink); }
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-31, -4, 21], [31, -4, 21]], mouth: [0, 55 + m.top, Math.max(24, m.w)], chin: [0, 76 + drop], brow: [0, -38, 40], k: 0.9, only: FACE });
      if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.27) % 1; F.drop(g, d * (84 + u * 60), -14 - i * 7 - Math.sin(u * 2.6) * 26 + u * u * 60, 6.8 * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : Math.PI - 0.5 - u, C.pale, C.ink); }
      if (p.hide > 0.02) { B.face.within(g, () => at(g, 0, lerp(-110, 0, p.hide), 0, 1, () => B.gloom.fill(g, C.ink)), jaw); eyes(); }      // the brim takes the light off his eyes. Cheeks, nose and chin stay in it
      hat(g, t, p, e, live, dx, dy, da);
      if (BT.Doodles) at(g, p.hat[0] + dx * 0.4, p.hat[1] - 14 + dy * 0.4, p.hat[2] + da * 0.6, 1, () => { const y = 14 - p.hat[1]; BT.Doodles.draw(g, t, { eyes: [[0, y - 4, 21]], mouth: [0, y + 55, 20], chin: [0, y + 76], brow: [0, y - 38, 40], top: [2, -88, 50], k: 1.25, only: HAT, own: HATFUL, echo: true }); });
    });

    g.restore();
    if (e >= 0.55) {                                                   // it has stopped asking his permission
      const k = outBack(clamp((e - 0.55) / 0.45)), up = B.late.horse(t, s.mood === 'attack' ? track(s.moodT, [[0, -40], [0.24, -72], [0.34, 34, 1], [0.8, 0]]) : s.mood === 'windup' ? -46 : s.mood === 'roar' ? -38 : s.mood === 'smug' || s.mood === 'rattled' ? -26 : 0), q = EMPEROR.idle.horse, lean = p.mutter;
      horse(g, t, { neck: 1, x: 196 + Math.sin(t * 0.9) * 4 - lean * 22, y: -236 + (1 - k) * 330 + Math.sin(t * 1.3) * 5 + up + p.y * 0.4, turn: -0.62 + Math.sin(t * 0.7) * 0.03 + lean * 0.16 + p.grin * Math.sin(t * 19) * 0.016 * live, size: 1.36, ear: -1, lid: 0.16, blank: lean < 0.3, look, pupil: 0.3, fire: true, grin: p.grin, jaw: Math.max(s.talk * (0.5 + 0.5 * Math.sin(t * 13)), s.mood === 'roar' || s.mood === 'attack' ? 0.9 : s.mood === 'windup' ? 0.35 : 0.08, lean * (0.25 + 0.2 * Math.sin(t * 17) * Math.sin(t * 5))) });
    }
    if (free && p.over < 0.5) {
      const a = p.hat[2] + da * 0.6, u = p.hat[0] + dx * 0.4 + Math.cos(a) * 104 + Math.sin(a) * 26, v = p.hat[1] - 14 + dy * 0.4 + Math.sin(a) * 104 - Math.cos(a) * 26, b = tilt + a + 0.14;      // a place on the edge of the brim, on the side of his free hand
      limb(g, t, p, body, dark, lens, [hx + Math.cos(tilt) * u - Math.sin(tilt) * v, hy + Math.sin(tilt) * u + Math.cos(tilt) * v, b], look, [x0, y0]);
    }
    g.restore();
  }
  /* doodles go on his face. only what grows on a head goes on the hat */
  const FACE = ['glasses', 'moustache', 'tooth', 'pox', 'cross'], HAT = ['horns'], HATFUL = { horns: [{ on: 'top', s: ['=-2.7,1.02,1! -2.35,1.72,.9! -1.95,.94,1! -1.5,1.7,.9! -1.05,.86,1! -.55,1.6,.9! 0,.84,1! .5,1.62,.9! 1,.86,1! 1.5,1.7,.9! 1.95,.94,1! 2.35,1.74,.9! 2.7,1.04,1! 0,.76,1 -2.74,1.02,1!', '-1.1,-.62,1.2 -.5,-1.14,2 .9,-.72,1.4', '2.9,.5,1 3.12,.9,1.4 2.84,1.22,1', '-2.9,.5,1 -3.12,.9,1.4 -2.84,1.22,1'], drip: [[0, 0.2, 18], [0, 0.62, 30], [1, 0.4, 0]] }] };
  /* The arm that is out: from under the epaulette straight to the corner of the page. It is exactly long enough. Across the hand hangs beside him, and his elbow goes up over it (near: he stands behind it, and the elbow is out to the side). With lift and off he takes it back, and the hand goes behind his back, where an emperor keeps it */
  function holding(p, s) {
    const up = smooth(0, 1, Math.max(s.lift || 0, p.off)), q = beside(48, -3, MITT), body = p.y * 0.55 - p.toes * 11, sx = -78, sy = -98 + body, k = lerp(0.88, 0.7, up), side = Stage.view.side ? 1 - up : 0, lean = 0.72 - 0.66 * side;
    const x = lerp(q.x, sx - 30, up), y = lerp(q.y, sy + 70, up) - Math.sin(up * Math.PI) * 20 + (s.hurt || 0) * 4 * (s.calm ? 0 : 1) + p.grip * 2, w = wristOf(x, y, k, lean), near = side * smooth(-118, -96, w[0]); return { up, k, lean, x, y, sx, sy, w, near, e: [lerp(lerp(sx, w[0], 0.52) - 3, w[0] + 9 - 72 * near, side), lerp(lerp(sy, w[1], 0.52) - 5 - 6 * up, w[1] - 27, side)] };
  }
  /* half 0 the upper arm, behind him; half 1 the rest of it, in front of the page */
  function outArm(g, h, half) {
    const [wx, wy] = h.w, [mx, my] = h.e, a = Math.atan2(wy - my, wx - mx), c = Math.cos(a), d = Math.sin(a), o = { w: [2.4, 5.5], ink: C.ink, blunt: 0.2, inside: sleeve };
    if (!half) { tube(g, h.up > 0.6 ? [[h.sx, h.sy, 44], [h.sx - 38, h.sy + 26, 45], [h.sx - 4, h.sy + 56, 42]] : [[h.sx, h.sy, 44], [mx, my, 44], [wx, wy, 41]], C.deep, o); return; }
    tube(g, [[mx + c * 4, my + d * 4, 43], [wx - c * 4, wy - d * 4, 41]], C.deep, h.near > 0.5 ? { ...o, round: 1 } : { ...o, w: [0, 0], inside: null }); tube(g, [[wx - c * 15, wy - d * 15, 52], [wx + c * 7, wy + d * 7, 49]], C.hot, { w: [2.4, 5], ink: C.ink, blunt: 0.16, round: 0 }); dot(g, wx - c * 4 + d * 9, wy - d * 4 - c * 9, 4.8, 4.8, C.ink); dot(g, wx - c * 4 + d * 9, wy - d * 4 - c * 9, 3.1, 3.1, C.accent);
  }
  function pads(g, t, wag) { for (const d of [-1, 1]) at(g, d * 80, -108, d * 0.12, 1, () => epaulette(g, t, d, wag)); }
  function epaulette(g, t, d, wag) {
    const u = wag * 0.7, outer = [], inner = []; for (let i = -3; i <= 3; i++) { const x = i * 11, w = Math.sin(t * 2.5 + i * 0.6) * 2.4; outer.push([[x, 2, 10], [x + w + d * 1.5, 19 + u * 0.5, 9], [x + w * 1.6 + d * 2, 31 - Math.abs(i) * 1.4 + u, 7]]); if (i < 2) inner.push([[x, 2, 5.4], [x + w + d * 1.5, 18 + u * 0.5, 5], [x + w * 1.6 + d * 2, 28 - Math.abs(i) * 1.4 + u, 3.4]]); }
    F.lines(g, outer, C.ink); F.lines(g, inner, C.accent);
    B.padded.draw(g);
  }
  const sleeve = belly(0.4, C.ink);
  /* two jets out of two ears. The hat keeps the rest in */
  function kettle(g, x, y, d, t, k, dark) {
    const puffs = []; for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i / 4) % 1, r = (5 + 15 * u) * Math.min(1, k) * (1 - Math.pow(u, 5)); if (r > 1) puffs.push([x + d * (u * 78 * (0.6 + 0.4 * k)), y - u * u * 34 + noise1(t * 3 + i, i) * 4, r, i]); }
    const lumps = (pad, col, ox, oy, q) => { g.fillStyle = col; g.beginPath(); for (const [a, b, r, i] of puffs) for (let j = 0; j < 3; j++) { const z = j * 2.1 + i * 1.3 + t * 2 * d, x = a + Math.cos(z) * r * 0.62 + ox * r, s = r * q + pad; g.moveTo(x + s, b + Math.sin(z) * r * 0.5 + oy * r); g.arc(x, b + Math.sin(z) * r * 0.5 + oy * r, s, 0, Math.PI * 2); } g.fill(); };      // one fill for all the steam of one color: there are two kettles, and he boils for a whole round
    if (dark) { lumps(2.6, C.accent, 0.06, 0.12, 0.76); lumps(1, C.ink, 0, 0, 0.78); } else { lumps(3, C.ink, 0, 0, 0.78); lumps(0, C.accent, 0, 0, 0.78); lumps(0, C.pale, -0.16, -0.2, 0.66); } if (k > 0.3) for (const v of [-9, 9]) line(g, [[x - d * 2, y + v * 0.4, 0.6], [x + d * 13, y + v * 0.9 - 2, 3], [x + d * 30, y + v * 1.5 - 5, 0.6]], dark ? C.accent : C.ink);
  }
  /* the famous hand. it is warm in there */
  function tucked(g, t, go) {
    const w = Math.sin(t * 9) * 2.6 * (Math.sin(t * 0.9) > 0.1 ? 1 : 0) * go;
    tube(g, [[84, -100, 40], [120, -78, 40], [112, -58, 38], [78, -62, 36]], C.deep, { w: [2.4, 6], ink: C.ink, blunt: 0.2 });
    tube(g, [[84, -62, 42], [62, -68, 41]], C.hot, { w: [2.4, 5], ink: C.ink, blunt: 0.15, round: 1 }); dot(g, 76, -60, 4.6, 4.6, C.ink); dot(g, 76, -60, 3, 3, C.accent);
    tube(g, [[58, -69, 30], [40, -74 + w * 0.4, 33], [24, -77 + w, 30]], C.pale, { w: [1.8, 4.4], ink: C.ink, blunt: 0.5 });
    for (const k of [0, 1, 2]) line(g, [[47, -84 + k * 9.4, 0.8], [34, -86 + k * 9.6 + w * 0.6, 3.4], [22, -87 + k * 9.8 + w, 1]], C.ink);
    line(g, [[20, -108, 1.4], [27 + w * 0.5, -88, 6.5], [21 + w * 0.4, -66, 6], [27, -50, 1.4]], C.ink);
  }
  /* a glove round a hilt: the grip goes across the palm, comes out under the little finger, the thumb is over the fingers. The blade points along aim, w is where his wrist is, arm() draws the sleeve */
  const GLOVE = { fill: C.pale, ink: C.ink, nail: C.ink, hi: C.pale };
  function sabre(g, x, y, aim, dark, t, out, w, arm) {                       // out: how much of the blade is out of the coat
    const bend = clamp(B.late.blade(t, aim) - aim, -0.5, 0.5), long = smooth(0.1, 0.95, out), flex = (a, b, o) => { if (b < -30) b = -30 + (b + 30) * long; const u = clamp((-b - 30) / 176), v = bend * u * u * 90; o[0] = a + v; o[1] = b + Math.abs(v) * 0.16; }, o = { r: 6, wrist: w, part: 'behind' };
    at(g, x, y, aim + Math.PI / 2, SWORD, () => { g.save(); g.beginPath(); g.moveTo(-90, -80); g.lineTo(30, -80); g.lineTo(38, -28); g.lineTo(40, 4); g.lineTo(27, 30); g.lineTo(w[0] + 11, 42); g.lineTo(w[0] + 11, 70); g.lineTo(-90, 70); g.clip(); F.hold.shaft(g, GLOVE, o); g.restore(); }); arm(); o.part = 'front';      // nothing of the hand looks out on the far side of the bow
    at(g, x, y, aim + Math.PI / 2, SWORD, () => {
      at(g, 0, 0, 0, 1.06 / SWORD, () => {
        if (dark && long > 0.9) for (const [i, v, z] of [[0, 60, 13], [1, 112, 15], [2, 164, 17]]) { const o = [0, 0]; flex(-1 - v * 0.0011 * v, -v, o); at(g, o[0], o[1], -aim - Math.PI / 2, z / 15, () => fire(g, 'edge', 0, 6, t, i * 2.4)); }      // the fire goes up, whichever way he waves it
        B.blade.draw(g, dark ? C.accent : C.pale, C.ink, flex); B.bladeSh.fill(g, C.ink, flex);
      });
      tube(g, [[0, -34, 11], [0, 42, 11]], C.accent, { w: [2, 4], ink: C.ink, blunt: 0.6 }); F.hold.shaft(g, GLOVE, o); B.guard.draw(g, C.accent, C.ink);
    });
  }
  /* His own arm, the short one, in one piece from the shoulder to whatever is in the hand */
  function upperArm(g, p, body) { const [ex, ey] = p.elbow, y = ey + body * 0.6; tube(g, [[82, -102 + body, 38], [lerp(84, ex, 0.66), lerp(-102 + body, y, 0.6) + 8, 41], [ex, y, 39]], C.deep, { w: [2.4, 5.5], ink: C.ink, inside: sleeve }); }
  const SWORD = 0.96, turned = (x, y, a, o) => { const c = Math.cos(a), d = Math.sin(a); o[0] = x * c - y * d; o[1] = x * d + y * c; return o; };
  function limb(g, t, p, body, dark, lens, brim, look, eye) {
    const far = Math.max(p.glass, p.hide), to = p.glass > 0.02 ? [lens[0] + 62, lens[1] - 2] : p.hide > 0.02 ? [brim[0] + 3, brim[1] + 10] : p.hand, k = 0.82, sword = p.sabre > 0.12, down = sword ? F.below(p.hand[1], -Math.sin(p.aim) * 228 * p.sabre) : 0, hx = lerp(p.hand[0], to[0], far), hy = lerp(p.hand[1], to[1], far) + down, aim = lerp(p.aim, p.hide > 0.02 ? -1.65 : -2.2, far), ex = p.elbow[0], ey = p.elbow[1] + body * 0.6 + down * 0.7, W = [hx - Math.cos(aim) * 31 * k, hy - Math.sin(aim) * 31 * k], w = [0, 0];
    if (sword) { turned(ex - hx, ey - hy, -p.aim - Math.PI / 2, w); const b = clamp(Math.atan2(w[0], w[1]), 0.05, 1.25); w[0] = Math.sin(b) * 47; w[1] = Math.cos(b) * 47; turned(w[0] * 0.78 * SWORD, w[1] * 0.78 * SWORD, p.aim + Math.PI / 2, W); W[0] += hx; W[1] += hy; }      // his wrist is where the arm comes from, but a wrist only bends so far. The cuff goes over the end of the hand
    const [wx, wy] = W, a = Math.atan2(wy - ey, wx - ex), l = Math.hypot(wx - ex, wy - ey), c = Math.cos(a), d = Math.sin(a), q = Math.max(16, l), arm = () => {
      tube(g, [[ex, ey, 39], [ex + c * q * 0.62, ey + d * q * 0.62, 36]], C.deep, { w: [2.4, 5.5], ink: C.ink, round: 1, blunt: 0.2, inside: sleeve }); const u = Math.max(0.2, 1 - 38 / q); tube(g, [[ex + c * q * u, ey + d * q * u, 45], [ex + c * q, ey + d * q, 41]], C.hot, { w: [2.4, 5], ink: C.ink, blunt: 0.18 }); const z = q - 13; dot(g, ex + c * z - d * 8, ey + d * z + c * 8, 4.6, 4.6, C.ink); dot(g, ex + c * z - d * 8, ey + d * z + c * 8, 3, 3, C.accent);
    };
    if (sword) { sabre(g, hx, hy, p.aim, dark, t, p.sabre, w, arm); return; }
    if (p.hide > 0.5) { tug(g, brim[0], brim[1], brim[2]); arm(); return; }
    if (p.glass > 0.4) { spyglass(g, eye[0] + 31, eye[1] - 4, lens, look, p.glass, W); arm(); return; }
    const own = p.own > 0.5; at(g, hx, hy, aim, k, () => mitt(g, p.paw, own ? 1.6 - aim : aim, PAWS, PAWS, !own), own ? -k : k); arm(); if (p.glass > 0.02) spyglass(g, eye[0] + 31, eye[1] - 4, lens, look, p.glass);
  }
  /* his free hand has the brim, and pulls: the back of it comes up from below, four fingers lie over the edge, the little one nearest to his face, the thumb is under the brim. x, y is on the edge */
  function tug(g, x, y, a) {
    const o = { w: [1.8, 4.6], ink: C.ink };
    at(g, x, y, a, -0.94, () => {
      g.save(); g.beginPath(); g.rect(-80, 3, 160, 80); g.clip(); tube(g, [[-10, 34, 22], [-31, 14, 18], [-33, -14, 14]], C.pale, { ...o, blunt: 1.05 }); g.restore();
      tube(g, [[-7, 42, 36], [-3, 25, 47], [0, 5, 61]], C.pale, { ...o, blunt: 0.4 });
      for (const [i, X, w, l] of [[3, 23.5, 13.5, 17], [2, 8.5, 15.6, 24], [1, -7.5, 16.4, 27], [0, -23, 15.6, 22]]) { tube(g, [[X * 0.94, 9, w], [X, -4, w * 1.08], [X - 1, -l, w * 0.88]], C.pale, { ...o, root: 13, blunt: 1.05 }); }
      for (const X of [-13, 0, 13]) line(g, [[X * 0.75 - 1, 29, 0.6], [X * 0.9, 21, 2.6], [X, 13, 0.6]], C.ink);      // the darts on the back of the glove
    }, 0.94);
  }
  /* Pointed straight at you, with far too much eye in it. wrist: he has hold of it there. His hand is beside the tube and behind the big ring, four fingers go over the top, one behind the other, the little one nearest to us, the thumb is underneath */
  function spyglass(g, x, y, lens, look, k, wrist) {
    const lx = lerp(x, lens[0], k), ly = lerp(y, lens[1], k), z = 0.5 + 0.5 * k, o = { w: [1.8, 4.6], ink: C.ink, blunt: 1.05 };
    for (let i = 0; i <= 5; i++) {
      const u = i / 5, cx = lerp(x, lx, u), cy = lerp(y, ly, u), r = lerp(22, 52, u) * z, P = (a, e, w) => [cx + Math.cos(a) * (r + e), cy + Math.sin(a) * (r + e), w];
      if (wrist && i === 5) { tube(g, [P(0.75, 9, 20), P(1.25, 7, 18), P(1.75, 5, 13.5)], C.pale, o); tube(g, [[wrist[0], wrist[1], 33], [lerp(wrist[0], lx + r + 8, 0.6), lerp(wrist[1], ly, 0.55), 40], [lx + r + 1, ly - 10, 40]], C.pale, { ...o, blunt: 0.6 }); tube(g, [P(-0.02, 9, 24), P(-0.6, 8.6, 17), P(-1.25, 7, 14), P(-1.75, 5, 12)], C.pale, { ...o, root: 22 }); }
      dot(g, cx, cy, r + 3.4, r + 3.4, C.ink); dot(g, cx, cy, r, r, i % 2 ? C.accent : C.hot);
      if (wrist && i > 1 && i < 5) tube(g, [P(0, 10, 17), P(-0.6, 9, 17), P(-1.25, 8, 16), P(-1.85, 5, 13)], C.pale, o);
    }
    at(g, lx, ly, 0, z, () => { dot(g, 0, 0, 45, 45, C.ink); dot(g, 0, 0, 41, 41, C.pale); const px = look.x * 15, py = look.y * 12; dot(g, px, py, 25, 25, C.deep); dot(g, px, py, 12, 12, C.ink); dot(g, px - 8, py - 10, 6, 5, C.pale, -0.5); line(g, [[-37, -18, 1.6], [0, -37, 13], [37, -16, 1.6]], C.ink); line(g, [[-46, 14, 0.6], [-36, 32, 3.6], [-18, 45, 0.6]], C.pale); });
  }
  /* a small white glove comes up behind the brim, with a flag on a stick. 0,0 is where the stick goes through the fist */
  function surrender(g, t, x, y, k) {
    const o = { r: 3.4, wrist: [34, 58], thumb: 'up', part: 'behind' }, w = (u) => Math.sin(t * 9 - u * 0.08) * 5.4 * (u / 62);
    at(g, x, y + (1 - k) * 130, 0.05 + Math.sin(t * 5) * 0.17 * k, 1, () => {
      at(g, 0, 0, 0, 0.7, () => F.hold.shaft(g, GLOVE, o)); tube(g, [[30, 78, 32], [23, 38, 32]], C.hot, { w: [2.4, 5], ink: C.ink, blunt: 0.16 });
      tube(g, [[0, 36, 6.4], [0, -100, 5.4]], C.accent, { w: [2.6, 4.2], ink: C.ink, round: 1 });
      for (const [q, col] of [[4.6, C.ink], [0, C.pale]]) { g.beginPath(); g.moveTo(-1 - q * 0.6, -94 - q); for (let u = 0; u <= 62; u += 6.2) g.lineTo(u + (u > 58 ? q : 0), -94 - q + w(u)); for (let u = 62; u >= 0; u -= 6.2) g.lineTo(u * 0.97 + (u > 58 ? q : 0), -47 + q + w(u + 9)); g.lineTo(-1 - q * 0.6, -47 + q); g.closePath(); g.fillStyle = col; g.fill(); }
      for (const u of [18, 40]) line(g, [[u, -88 + w(u), 0.6], [u + 5, -70 + w(u + 4), 3], [u + 1, -53 + w(u + 8), 0.6]], C.ink);
      o.part = 'front'; at(g, 0, 0, 0, 0.7, () => F.hold.shaft(g, GLOVE, o));
    });
  }
  /* so vast it has its own weather. dx, dy, da: how far it is behind him */
  function hat(g, t, p, e, live, dx, dy, da) {
    const dark = e > 0.5, calm = 1 - p.still;
    at(g, p.hat[0] + dx * 0.4, p.hat[1] - 14 + dy * 0.4, p.hat[2] + da * 0.6 + Math.sin(t * 1.9) * 0.008 * calm, 1, () => {
      // a hat this size bends: the ends come after the middle, and lie flat when it sits on the ground
      const breath = Math.sin(t * 2.5 - 0.5) * 7 * calm * live - Math.max(0, p.hat[1] - 30) * 0.85, bend = (x) => (breath + dy * 1.5 + da * (x > 0 ? 150 : -150)) * x * x / 102400, flop = (x, y, o) => { const d = x * x / 102400; o[0] = x + dx * 0.5 * d; o[1] = y + bend(x); };
      if (Math.abs(dx) > 6 || !cap(g, dark, bend)) felt(g, dark, flop); B.loop[0].fill(g, C.ink); B.loop[1].fill(g, C.accent); B.loop[2].fill(g, C.ink);
      at(g, 2, -88, Math.sin(t * 0.6) * 0.06 + da + p.stare * Math.sin(t * 1.7) * 0.5, 1 + 0.12 * Math.max(p.stare, dark ? 1 : 0), () => rosette(g));
      dot(g, 1, -39, 8.4, 8.4, C.ink); dot(g, 1, -39, 5.6, 5.6, C.accent);
      if (e > 0.7) {                                                   // and it eats its way to the middle: small fires on the crest, holes in the felt, the lower edge glows
        const k = smooth(0.7, 1, e), o = [0, 0]; B.glow[0].fill(g, C.hot, flop); B.glow[1].fill(g, Math.sin(t * 6.3) > -0.7 ? C.accent : C.pale, flop);
        for (const h of B.holes) { flop(h.x, h.y, o); at(g, o[0], o[1], 0, 1, () => h.cuts.forEach((c, i) => c.fill(g, [C.ink, C.accent, C.ink][i]))); }
        for (const h of B.holes) { flop(h.x, h.y - 2, o); const X = o[0], Y = o[1], w = (u) => Math.sin(t * 2.4 - u * 5 + h.sd) * 9 * u; line(g, [0, 0.25, 0.5, 0.75, 1].map((u) => [X + w(u) * 1.2, Y + 4 - u * 66, [1, 5.4, 4.4, 3, 0.6][Math.round(u * 4)] * k]), C.pale); }
        for (const [kind, x, y, sd] of [['crest', -170, -96, 3], ['spark', -112, -120, 6], ['crest', 174, -92, 7], ['spark', 116, -118, 8]]) { flop(x, y, o); at(g, o[0], o[1], 0, x < 0 ? 1 : -1, () => fire(g, kind, 0, 4, t, sd, k), 1); }
      }
      if (e > 0.3) for (const [kind, x, y, sd] of [['end', -300, 40, 1], ['end', 300, 40, 4], ['horn', -226, -40, 2], ['horn', 236, -34, 5]]) { const f = clamp((e - 0.3) * 2 - sd * 0.06), o = [0, 0]; flop(x, y, o); at(g, o[0], o[1], 0, x < 0 ? 1 : -1, () => fire(g, kind, 8, 14, t, sd, f), 1); }      // it burns from both ends
    });
  }

  /* his initial goes in the middle: rings alone would be an eye */
  function rosette(g) { B.rosette.draw(g); }
  function pleated(g) { B.cockade[0].draw(g, C.hot, C.ink); B.cockade[3].fill(g, C.ink); B.cockade[1].fill(g, C.pale); at(g, 0, 0, 0, 1.3, () => B.cockade[2].fill(g, C.deep)); line(g, [[-6, 8, 3.2], [-6, -8, 3.6, 1], [6, 8, 3.6, 1], [6, -8, 3.2]], C.pale); }

  /* during the change: a bicorne falls out of nowhere, folded flat, and opens with a snap */
  function morphBeat(g, t, p) {
    const u = (p - 0.18) / 0.15; if (u < 0 || u > 1) return;
    const fall = clamp(u / 0.3), open = clamp((u - 0.3) / 0.16), shut = clamp((u - 0.86) / 0.14), sx = lerp(0.1, 1, outBack(open)) * (1 - shut * 0.6), sy = (fall < 1 ? 1.25 : lerp(0.7, 1, outBack(open))) * (1 - shut);
    if (sy < 0.16) return;      // flatter than that it is a line across his face
    at(g, -4, lerp(-640, -250, inCubic(fall)) + shut * 90, fall < 1 ? u * 9 : Math.sin(u * 60) * 0.03 * (1 - open), sx * 0.92, () => {
      B.hatAll.fill(g, C.ink); B.braidBk.fill(g, C.ink); B.braid.fill(g, C.accent); B.braidLn.fill(g, C.ink); at(g, 2, -88, 0, 1, () => rosette(g));
    }, sy * 0.92);
    if (open > 0 && open < 1) for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI, r = 250 + 90 * open; line(g, [[Math.cos(a) * r, -240 + Math.sin(a) * r * 0.5, 0.6], [Math.cos(a) * (r + 26), -240 + Math.sin(a) * (r + 26) * 0.5, 9 * (1 - open)], [Math.cos(a) * (r + 60), -240 + Math.sin(a) * (r + 60) * 0.5, 0.6]], C.accent); }
  }

  /* the hand that conquered Europe, on the corner of the page */
  function bossHand(g, t, s) {
    const p = B.pose(s, t), dark = s.enraged > 0.5, body = p.y * 0.5 - p.toes * 11, h = holding(p, s); dusk = dark ? 0.24 : 0; if (h.up <= 0.6) {
      const tick = tock(t, 0.26, (i) => ((i % 14) < 8 ? (i & 1 ? 1 : -1) : 0), 0.07) * p.march * (s.calm ? 0 : 1) * (1 - h.up);      // two fingers march on the spot
      holds(g, h.x, h.y, h.k, h.lean, { fill: C.pale, ink: C.ink, glove: true }, { grab: p.grip, free: h.up > 0.1, drum: (i) => (i > 1 ? Math.max(0, i === 3 ? tick : -tick) : 0) }); outArm(g, h, 1);
    }
    if (p.over > 0.5 && p.tuck < 0.5 && p.off < 0.5) limb(g, t, p, body, dark, [0, 0], [0, 0, 0], { x: 0, y: 1 }, HEAD);
  }

  /* ================================================================ CHARGE  (page space)
     telegraph: a horse looks in from the left, and on every square it will ride over lies a print of its hoof.
     attack: they gallop in along the row, one for each square, the first one rides furthest. Seconds from the start of the attack mood */
  const CHARGE = { dur: 1.2, leaves: 0.16, flight: 0.34, step: 0.08, hold: 0.2 };
  const landing = (i) => CHARGE.leaves + CHARGE.flight + i * CHARGE.step;
  function buildCharge() {
    seed(16000); Q = {};
    Q.shoe = form('-19,44! -36,30 -46,4 -40,-24 -20,-42 0,-46 20,-42 40,-24 46,4 36,30 19,44! 15,31! 26,18 32,2 27,-18 14,-29 0,-32 -14,-29 -27,-18 -32,2 -26,18 -15,31!', { w: [2.6, 5.6], shade: 0.9, rough: 0.6 });
    Q.nails = merge(...[-2.5, -1.9, -1.3, 0.7, 0.1, -0.5, -3.1].map((a) => blot(`${Math.cos(a) * 39 - 3},${Math.sin(a) * 38 - 3}! ${Math.cos(a) * 39 + 3},${Math.sin(a) * 38 - 2}! ${Math.cos(a) * 39 + 2},${Math.sin(a) * 38 + 3}! ${Math.cos(a) * 39 - 3},${Math.sin(a) * 38 + 2}!`, { rough: 0.3 })));
    // his horse, side on, times as many as there are squares
    Q.steed = form('-52,-62 -47,-77 -30,-83 -8,-78 8,-80! 17,-97 28,-114 39,-125! 39,-140! 49,-128 60,-121 74,-105 87,-95 89,-86 82,-79 72,-81 61,-87 54,-88! 51,-74 49,-58! 38,-43 14,-39 -10,-42! -28,-38 -46,-43', { w: [2.4, 5.6], shade: 0.9, rough: 0.6 });
    Q.steedSh = blot('-60,-52! -40,-52 -16,-54 10,-52 30,-60 40,-76 44,-92! 60,-84 78,-78 92,-84! 96,-60! 60,-20! -60,-20!', { rough: 0.8 }); Q.crest = blot('42,-128! 26,-124 12,-108! 16,-112 2,-94! 8,-98 -6,-78! 8,-76! 18,-94 32,-112 46,-121!', { rough: 0.6 }); Q.tail = brush('-46,-70,10 -66,-78,17 -88,-70,15 -108,-76,.6', { rough: 0.7, step: 6 });
    Q.cloth = form('-24,-84! 6,-82! 8,-58 -6,-50! -26,-56!', { w: [1.6, 3.6], shade: 0.9 });
  }
  /* 0,0 is on the ground under its belly. run: where it is in its gallop, rear 0..1: up on its hind legs */
  function steed(g, run, rear, t, sd) {
    const go = 1 - rear, flow = (x, y, o) => { const k = clamp((-x - 40) / 50); o[0] = x; o[1] = y + Math.sin(t * 16 + x * 0.06 + sd) * 9 * k; };
    const leg = (hx, hy, a, b, near) => { const kx = hx + Math.sin(a) * 25, ky = hy + Math.cos(a) * 25, fx = kx + Math.sin(a - b) * 25, fy = ky + Math.cos(a - b) * 25, u = a - b; tube(g, [[hx, hy, 23], [kx, ky, 13.5], [fx, fy, 10]], near ? C.pale : C.ink, { w: near ? [1.8, 4] : [1.2, 1.6], ink: near ? C.ink : C.pale, step: 5 }); at(g, fx, fy, -u, 1, () => { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-6, -4); g.lineTo(6, -4); g.lineTo(9, 7); g.lineTo(-7, 7); g.closePath(); g.fill(); }); };
    const fore = (q, near) => leg(36, -52, lerp(Math.sin(q) * 0.95 + 0.2, 1.15 + 0.2 * Math.sin(q), rear), lerp(Math.max(0, -Math.cos(q)) * 1.3, 1.7, rear), near), hind = (q, near) => leg(-38, -55, lerp(Math.sin(q) * 0.85 - 0.1, 0.5, rear), lerp(-Math.max(0, Math.cos(q)) * 0.9, 0.05, rear), near);
    at(g, -36 * rear, -7 * Math.abs(Math.sin(run)) * go, Math.sin(run + 0.6) * 0.07 * go - 0.5 * rear, 1, () => {
      g.translate(36 * rear, 0); Q.tail.fill(g, C.ink, flow); fore(run - 0.8, 0); hind(run + 1.5, 0);
      Q.steed.draw(g, C.pale, C.ink); Q.steed.within(g, () => Q.steedSh.fill(g, C.ink)); fore(run, 1); hind(run + 2.3, 1);
      Q.crest.fill(g, C.ink); Q.cloth.draw(g, C.hot, C.ink); line(g, [[-24, -59, 1.4], [-7, -54, 3], [6, -60, 1.4]], C.accent); line(g, [[70, -105, 2], [66, -94, 4.6], [65, -86, 2]], C.hot); line(g, [[67, -95, 2.6], [40, -96, 2.4], [6, -82, 2]], C.hot); dot(g, 58, -108, 3, 3.6, C.ink);
    });
  }
  /* a print of a hoof, on its way to the right */
  function shoe(g, x, y, k, fill) { if (k > 0.02) at(g, x, y, Math.PI / 2, k, () => { Q.shoe.draw(g, fill, C.ink); Q.nails.fill(g, C.ink); }); }
  function telegraph(g, t, a) {
    for (const c of a.cells) { const u = (t * 0.8 - (c.c || 0) * 0.16 + 9) % 1, hit = u < 0.14 ? 1 - u / 0.14 : 0; shoe(g, c.x, c.y, c.size / 100 * 0.6 * (1 + 0.14 * hit), C.hot); }
    g.save(); g.beginPath(); g.rect(-199, -400, 600, 800); g.clip();
    for (const r of (a.plan && a.plan.rows) || [...new Set(a.cells.map((c) => c.r))]) { const c = a.cells.find((q) => q.r === r); if (!c) continue; const z = c.size / 100; at(g, -192 + 5 * z * Math.max(0, Math.sin(t * 5 + r)), c.y - 14 * z, 0.06, -0.52 * z, () => horse(g, t + r, { x: 0, y: 0, turn: 0, size: 1, ear: 1, lid: 0.18, pupil: 0.4, look: { x: -0.8, y: 0.4 }, jaw: 0 }), 0.52 * z); }
    g.restore();
  }
  const attack = {
    dur: CHARGE.dur, hit: landing(0) / CHARGE.dur,
    draw(g, p, a) {
      const t = p * CHARGE.dur; if (!a.cells.length) return; const rows = new Map(); for (const c of a.cells) { const r = Math.round(c.y); rows.set(r, [...(rows.get(r) || []), c]); }
      const L = [...rows.keys()].sort((x, y) => x - y).flatMap((r) => rows.get(r).sort((x, y) => y.x - x.x).map((c, i) => ({ c, i }))), end = Math.min(CHARGE.dur - 0.2, Math.max(...L.map((q) => landing(q.i))) + CHARGE.hold), gone = clamp((t - CHARGE.dur + 0.14) / 0.12);
      for (const { c, i } of L) { const u = t - landing(i), z = c.size / 100; shoe(g, c.x, c.y, z * (u < 0 ? 0.6 : lerp(0.96, 0.72, clamp(u / 0.12))) * (1 - gone), C.hot); }
      for (const { c, i } of L) {
        const u = t - CHARGE.leaves - i * CHARGE.step; if (u < 0) continue; const z = c.size / 100, k = clamp(u / CHARGE.flight), sit = t - landing(i), die = clamp((t - end) / 0.16), x = lerp(-300, c.x, k), y = c.y + z * 42, rear = sit > 0 ? smooth(0, 0.07, sit) * (1 - smooth(0.16, 0.24, sit)) : 0; if (die >= 1) continue;
        if (k < 1) for (const [h, l] of [[-26, 150], [-62, 210], [-96, 170]]) line(g, [[x - (70 + l) * z, y + h * z, 0.6], [x - (64 + l * 0.5) * z, y + h * z, 6], [x - 66 * z, y + h * z, 0.6]], C.ink);
        at(g, x, y, 0, z * 0.84 * (1 + 0.4 * die * die), () => steed(g, k < 1 ? t * 26 + i * 1.7 : i * 1.7 + 0.8, rear, t, i * 5), z * 0.84 * (1 - die * die));
        if (sit > 0) for (const [pad, col] of [[2.6, C.ink], [0, C.pale]]) for (let j = 0; j < 4; j++) { const v = clamp(sit / 0.36 - j * 0.05), r = z * [17, 13, 15, 9][j] * Math.sin(Math.min(1, v * 1.3 + 0.12) * Math.PI); if (r > 1) dot(g, c.x - z * (40 + j * 17 + 34 * v), y - z * ([4, 15, 3, 10][j] + 10 * v), r + pad, r * 0.86 + pad, col); }       // the dust arrives a little later
      }
    },
  };

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildNorm(); buildWar(); buildHorse(); buildNapoleon(); buildCharge(); for (const k in L) if (k !== 'night') L[k].paint(); [...R.sprites, ...N.sprites, ...W.sprites, ...B.sprites, ...H.sprites].forEach((s) => { if (!H.late.includes(s) && !W.late.includes(s) && !B.caps[1].includes(s)) s.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...N.sprites, ...W.sprites, ...B.sprites, ...H.sprites].forEach((s) => s.free()); R = N = W = H = B = Q = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.history = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss: F.back(boss), bossHand: F.back(bossHand), telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

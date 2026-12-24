/* BLEEDTHROUGH: History. Norm behind his wall of books, and Napoleon, emperor of the board.

   The parts, in order:
     MOTION     who moves when: eyes first, hands last, hair and hats later still
     FLOOD      the classroom takes on colour, one shape after another
     ROOM       a slide show nobody asked for, on a slab of projector light
     NORM       poses, then parts, then draw
     CAMPAIGN   the world: the flag is the sky, and in phase two it burns away to Moscow
     HORSE      it lives in both worlds, and it is in charge of one of them
     NAPOLEON   poses, then parts, then draw
     CHARGE     telegraph and attack, in page space
   The echo: hair in the shape of a bicorne, the forehead curl, the rosette, the hand that goes into the
   cardigan, a brass arm that telescopes because the real one is too short, the wind-up soldiers and the horse.
   Two hands each, never more. Every pose says where both of them are, and each is drawn in one place only. */
(function (BT) {
  'use strict';
  const { Shape, TAU, INK, PAPER, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter, bristles, puff, sample, normals, pts } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, mix, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#101426', deep: '#1f3fa8', hot: '#c8102e', accent: '#f2b632', pale: '#f6ead2' };
  const GLOVE = { fill: C.pale, ink: C.ink, nail: C.pale, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* the same shape with one point in n. For what is bent every frame: a hair does not need a joint every three units */
  const thin = (s, n) => { s.part = true; return new Shape(() => s.v.map((polys) => polys.map((q) => { const m = q.length / 2, h = m >> 1, o = []; for (let i = 0; i < m; i++) if (i % n === 0 || i === h - 1 || i === h || i === m - 1) o.push(q[i * 2], q[i * 2 + 1]); return new Float32Array(o); }))); };
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');

  /* a rosette has pleats, and a fold between any two */
  const pleats = (n, r0, r1) => { const a = []; for (let i = 0; i < n; i++) { const q = i / n * TAU, w = Math.PI / n, P = (z, r, c = '') => a.push(`${(Math.cos(z) * r).toFixed(1)},${(Math.sin(z) * r).toFixed(1)}${c}`); P(q - w * 0.62, r1); P(q + w * 0.62, r1); P(q + w, r0, '!'); } return a.join(' '); };
  const rays = (n, r0, r1, w) => merge(...[...Array(n)].map((q, i) => { const a = (i + 0.5) / n * TAU, c = Math.cos(a), d = Math.sin(a); return brush(`${c * r0},${d * r0},.5 ${c * r1},${d * r1},${w}`, { rough: 0.1 }); }));

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0, grew = 0, seenT = 0;                                 // the hardest blow of this row of blows, and when it turned into a big one
  const force = (s) => { const T = s.moodT; if (T < 0.05 || T < seenT) { struck = s.hurt; grew = 0; } else if (s.hurt > struck) { if (struck < 0.6 && s.hurt >= 0.6) grew = T; struck = s.hurt; } seenT = T; return struck; };
  let R = null, N = null, W = null, H = null, B = null, Q = null, L = null, WAR = false;       // room, Norm, war, horse, Bonaparte, the charge, layers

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
  const LATE = { hold: [0.6, 1], tuck: [0.72, 0.9], glass: [0.24, 0.6], hug: [0.2, 0.6], sabre: [0.28, 0.6] }, EARLY = { hold: [0, 0.24], tuck: [0, 0.1], glass: [0, 0.24], hug: [0, 0.3], sabre: [0.34, 0.74] };      // a hand takes hold when it has arrived, and lets go before it leaves
  const PLAIN = new Set('lead cross pupil lid low open wince gloom fingers mitt paw hold tuck wall gone drum tap roll slam quake sweat drip tome white helm nip sniff dust still horse_ bolt flush steam puff sabre glass bottle hug grip off over walk ear doze chew grin march toes stare mutter'.split(' '));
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
     s.flood 0..1: how much of the subject has bled into the black and white room. Six goes, the biggest and loudest shape first: the light on the wall, the
     books, what he wears, his treasures, his hair, and his skin last. Each is wiped on in a fifth of a second, wet edge first, and nothing ever fades */
  const GOES = [[0.03, 0.3], [0.2, 0.4], [0.38, 0.2], [0.56, 0.2], [0.74, 0.2], [0.93, 0.2]], [LIGHT, SHELF, CLOTH, TOYS, LOCKS, SKIN] = [0, 1, 2, 3, 4, 5];
  const DRY = { skin: PAPER, eye: PAPER, iris: null, blush: null, cloth: INK, edge: INK, rim: PAPER, knit: PAPER, shirt: PAPER, tie: INK, tieLn: PAPER, brass: PAPER, gleam: INK, glove: PAPER, hem: PAPER, shine: PAPER, sheen: null, rose: [PAPER, INK, PAPER], tail: PAPER, horse: PAPER, saddle: PAPER, stitch: INK, trim: PAPER, patch: PAPER, coat: PAPER, belt: INK, sock: PAPER, band: INK, wood: PAPER, steel: PAPER, digits: INK, light: PAPER, gilt: PAPER, cover: INK };
  const RICH = { skin: C.pale, eye: C.pale, iris: C.deep, blush: C.hot, cloth: C.deep, edge: INK, rim: INK, knit: C.pale, shirt: C.pale, tie: C.hot, tieLn: C.accent, brass: C.accent, gleam: C.pale, glove: C.pale, hem: C.hot, shine: C.pale, sheen: C.deep, rose: [C.hot, C.pale, INK], tail: C.hot, horse: C.pale, saddle: C.hot, stitch: C.accent, trim: C.accent, patch: C.accent, coat: C.hot, belt: C.pale, sock: C.pale, band: C.hot, wood: C.accent, steel: C.pale, digits: C.hot, light: C.accent, gilt: C.accent, cover: C.hot };
  let wet = [0, 0, 0, 0, 0, 0], wetAt = -9;
  function soak(t, s) {
    const f = s.flood || 0, dt = t - wetAt; if (dt === 0) return; wetAt = t; const jump = dt < 0 || dt > 0.3 || s.calm;
    for (let i = 0; i < 6; i++) { const to = f >= GOES[i][0] ? 1 : 0; if (jump || !to) wet[i] = to; else if (wet[i] < 1 && (!i || wet[i - 1] > 0.7)) wet[i] = Math.min(1, wet[i] + dt / GOES[i][1]); }
  }
  /* everything behind the wet front on its way from x0,y0 to x1,y1. k 0..1 */
  function tide(g, k, x0, y0, x1, y1, sd) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, c = dx / l, d = dy / l, far = lerp(-0.25, 1.3, k) * l, P = (u, v) => g.lineTo(x0 + c * u - d * v, y0 + d * u + c * v); g.beginPath(); P(-l, -460);
    for (let v = -460; v <= 460; v += 13) P(far + l * 0.14 * noise1(v * 0.019, sd) + l * 0.2 * Math.max(0, noise1(v * 0.05, sd + 1) - 0.1), v); P(-l, 460); g.closePath();
  }
  /* draw(T) with the colours of step i: once when it is dry or done, twice while the ink is on its way */
  function paint(g, i, x0, y0, x1, y1, draw) { const k = wet[i]; if (k <= 0 || k >= 1) return draw(k ? RICH : DRY); draw(DRY); g.save(); tide(g, k, x0, y0, x1, y1, i * 7 + 3); g.clip(); draw(RICH); g.restore(); }

  /* ================================================================ ROOM
     Lights off, projector on. Norm has brought slides. The room is black with holes in it: whatever has a colour lies underneath and is one flat fill */
  const SLIDES = [['10', '66'], ['18', '12'], ['LU', 'NCH'], ['44', 'BC'], ['19', '89'], ['HOR', 'SE']], CLICK = 6.4;
  const letters = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const cut = (g, fn) => { g.globalCompositeOperation = 'destination-out'; fn(); g.globalCompositeOperation = 'source-over'; };
  const HOLES = [[-354, -340, 84, 288, C.pale], [262, -342, 104, 150, C.hot], [-500, 0, 1000, 900, C.accent]];       // height chart, his hero, the grain of the desk
  function paintRoom(g, v) {
    seed(11000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, 1500); cut(g, () => R.slab.fill(g, INK));
    for (const q of [['-240,-430 -238,-300 -260,-150 -288,-14', 15, 0.1, 16, 60], ['-250,-420 -244,-280 -268,-120 -288,-30', 9, 0.02, 40, 96]]) feather(q[0], { n: q[1], len: [q[3], q[4]], w: 15, dir: q[2], flat: 1 }).fill(g, INK);
    for (const q of [['258,-430 240,-300 262,-150 292,-14', 15, Math.PI + 0.08, 16, 60], ['262,-410 246,-270 268,-130 290,-40', 9, Math.PI - 0.04, 40, 92]]) feather(q[0], { n: q[1], len: [q[3], q[4]], w: 15, dir: q[2], flat: 1 }).fill(g, INK);
    // left wall: how tall Norm is, every year since he was seven
    g.save(); g.translate(26, 0);
    form('-376,-330! -302,-334! -300,-62! -374,-58!', { w: [2, 5], rough: 1 }).draw(g, INK); cut(g, () => blot('-376,-330! -302,-334! -300,-62! -374,-58!', { rough: 1 }).fill(g, INK));
    for (let i = 0; i < 13; i++) brush(`-376,${-74 - i * 19},2.4 ${i % 2 ? -362 : -350},${-74.5 - i * 19},1`, { rough: 0.3 }).fill(g, INK);
    for (let i = 0; i < 5; i++) brush(`${-348 + i * 7},${-146 - i * 2.6},1 ${-304},${-147 - i * 2.8},2.6`, { rough: 0.5 }).fill(g, INK);
    letters(g, '7, 8, 9,', -333, -174, 18, 0.03, INK); letters(g, '10, 11', -334, -126, 18, -0.03, INK); letters(g, 'any day', -336, -268, 19, -0.06, INK); letters(g, 'now', -331, -250, 19, -0.05, INK); brush('-330,-236,1 -326,-210,4 -329,-190,1.4', { rough: 0.4 }).fill(g, INK); brush('-344,-224,1 -330,-240,4 -316,-226,1', { rough: 0.4 }).fill(g, INK);
    g.restore(); g.save(); g.translate(-20, 0);
    // right wall: his hero
    form('288,-336! 376,-331! 373,-198! 286,-201!', { w: [2, 6], rough: 1 }).draw(g, INK); cut(g, () => blot('288,-336! 376,-331! 373,-198! 286,-201!', { rough: 1 }).fill(g, INK));
    g.save(); g.translate(331, -250); g.scale(0.16, 0.16); blot('-240,60! -200,-40 -100,-120 0,-140 100,-120 200,-40 240,60! 100,0 0,-10 -100,0!', { rough: 3 }).fill(g, INK); blot('-70,20! 70,20! 74,110 0,170 -74,110!', { rough: 3 }).fill(g, INK); blot('-170,190! -60,150 60,150 170,190! 180,300! -180,300!', { rough: 3 }).fill(g, INK); g.restore();
    letters(g, 'AVERAGE', 330, -181, 17, 0.02, PAPER, 'Display'); letters(g, 'HEIGHT', 330, -163, 17, 0.02, PAPER, 'Display'); g.restore();
    // the desk
    cut(g, () => { brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, INK); const Z = rnd(17); for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, y = 18 + Z() * Math.max(60, v.b - 24), x = side * Z.range(250, 420), l = Z.range(50, 150); brush(`${x - l},${y},.3 ${x - l * 0.3},${y + 2},${Z.range(1.6, 3.4)} ${x + l},${y - 1},.3`, { rough: 0.6, step: 9 }).fill(g, INK); } });
  }
  function buildRoom() {
    seed(10990); R = { slab: blot('-232,-470! 262,-470! 240,-300 262,-150 292,-10! -284,-6! -256,-150 -236,-300', { rough: 2.2, step: 7 }) };
    // the first blow lands behind his head and bursts over the wall
    const a = [], Z = rnd(77); for (let i = 0; i < 15; i++) { const q = i / 15 * TAU, w = TAU / 30, r = Z.range(1, 1.5), n = Z.range(0.72, 0.86); a.push([q - w * 0.5, n * 1.08], [q - w * 0.16, r * 0.97], [q, r * 1.06], [q + w * 0.16, r * 0.97], [q + w * 0.5, n * 1.08], [q + w, n]); }
    R.splash = blot(a.map(([q, r]) => `${(Math.cos(q) * r * 100).toFixed(1)},${(Math.sin(q) * r * 86).toFixed(1)}`).join(' '), { rough: 0.6, step: 5 }); L.room = Stage.layer(paintRoom);
  }
  /* ka-chunk: one black frame, then the next year. one of them is not a year */
  function classroom(g, t, s) {
    WAR = false; soak(t, s); const k = wet[LIGHT], black = t % CLICK < 0.1 && !s.calm, now = SLIDES[Math.floor(t / CLICK) % SLIDES.length], c = t % CLICK, y = -322 + (c < 0.34 ? 60 * Math.pow(1 - c / 0.34, 2) * Math.cos(c * 40) : 0);
    g.fillStyle = black ? INK : k >= 1 ? C.accent : PAPER; g.fillRect(-320, -520, 640, 520); if (k > 0 && k < 1 && !black) at(g, 0, -190, 0.2, 0.5 + 4.6 * outCubic(k), () => R.splash.fill(g, C.accent));
    HOLES.forEach((h, i) => { g.fillStyle = PAPER; g.fillRect(h[0], h[1], h[2], h[3]); const q = clamp(wet[TOYS] * 1.5 - i * 0.2); if (q > 0) { g.fillStyle = h[4]; if (q >= 1) g.fillRect(h[0], h[1], h[2], h[3]); else { g.save(); tide(g, q, h[0], h[1], h[0] + h[2], h[1] + 40, i); g.clip(); g.fillRect(h[0], h[1], h[2], h[3]); g.restore(); } } });
    lay(g, L.room); if (black) return;
    paint(g, TOYS, -200, -322, 200, -322, (T) => { letters(g, now[0], -58, y, 72, -0.05, T.digits, 'Display', 'right'); letters(g, now[1], 66, y + 4, 72, 0.04, T.digits, 'Display', 'left'); });
  }

  /* ================================================================ NORM
     Head space: 0,0 is between his eyes; the head hangs at scene 0,-114 and is mostly behind books.
       y        how far he has climbed: 0 only eyes, -90 standing on the chair
       eye      lid [l, r] 0 open .. 1 shut, low the lower lid, slant, pupil, lead [x, y, weight] where they look, cross at his own nose
       curl     the cowlick: 0 a question mark .. 1 an exclamation mark. knock: which way it has been hit
     Two hands. His left one is bare: over the wall (hold), in the cardigan (tuck), or up at hand, elbow, wrist, fingers.
     His right one wears a white glove, for old paper, and rides on a pointer up his sleeve because his arm is too short: on the corner of the page, aloft
     [x, y] away from there, turned by aim, shaped like mitt; wall 1: it has come home and holds the wall as well. gone: it is not coming back
       quake the wall shakes      tome the book that hit him      nip a book has him by the nose      helm a knight's bucket      white the sock */
  const TUTOR = { curl: [0, 0.97, 1, 1], spread: 0, thumb: 0.7, tuck: 0.6, lean: 0 };
  const POINT = { f: [1, 0, 0, 0], th: 0.04, fan: 0 }, FLAT = { f: [1, 1, 1, 1], th: 0.5, fan: 0.4 }, SPREAD = { f: [1.05, 1.1, 1.1, 1.05], th: 1, fan: 1.25 }, FIST = { f: [0, 0, 0, 0], th: 0, fan: 0 }, LIMP = { f: [0.62, 0.5, 0.45, 0.4], th: 0.2, fan: 0.1 };
  const KID = {
    idle: {
      x: 0, y: 0, turn: 0.03, size: 1, lid: [0.34, 0.5], low: [0.1, 0.18], slant: [0.4, 0.3], pupil: 0.5, wince: 0, lead: [0, 0, 0], cross: 0, brow: [[-1, 0.5], [9, -0.05]], gloom: 0,
      mouth: { w: 26, l: 3, r: -6, top: 2, open: 3, skew: 0.5, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 },
      hold: 1, tuck: 0, hand: [96, -34], elbow: [160, 26], wrist: 0, fingers: F.hand.limp, drum: 0,
      wall: 0, gone: 0, aloft: [0, 0], aim: 0, mitt: POINT, tap: 0, roll: 0, slam: 0,
      curl: 0, knock: 0, quake: 0, tome: 0, white: 0, sweat: 0, drip: 0, helm: 0, nip: 0, sniff: 0, dust: 0, still: 0, horse: 0, bolt: 0,
    },
    /* well, actually */
    smug: (mt, t) => { const wag = mt > 0.5 ? Math.sin((mt - 0.5) * 9) * Math.exp(-((mt - 0.5) % 2.6) * 1.6) : 0; return {
      y: -84, turn: -0.1 + Math.sin(t * 1.9) * 0.018, lid: [1, 0.62], low: [0, 0.2], slant: [0, 0], brow: [[13, -0.3], [18, -0.35]], mouth: { w: 34, l: -8, r: -14, top: 1, open: 19, grit: 0.4, tooth: 11, lip: 6 },
      hold: 0, hand: [142 + wag * 7, -166], elbow: [172, -50], wrist: 0.08 + wag * 0.2, fingers: TUTOR, mitt: FLAT, roll: 1, curl: 0.2,
    }; },
    think: (mt, t) => ({
      y: 8, x: -8, turn: 0.1, lid: [0.1, 0.4], low: [0, 0], slant: [0, 0.3], lead: [0.5, -0.9, 0.95], brow: [[14, -0.2], [-3, 0.5]], hold: 0, hand: [78 + Math.sin(t * 4.4) * 6, -262 + Math.cos(t * 4.4) * 6], elbow: [190, -122], wrist: -0.95 + Math.sin(t * 4.4) * 0.05, fingers: { curl: [0.5, 0.7, 0.9, 1], spread: 0, thumb: -0.1, tuck: 0.5, lean: -0.1 }, curl: 0.3 + Math.sin(t * 4.4) * 0.22, tap: 1,
    }),
    rattled: (mt, t) => { const w = Stage.calm ? 0 : Math.sin(t * 34); return {
      x: -14, y: -58, turn: -0.05 + w * 0.01, lid: [0, 0], low: [0, 0], slant: [-0.4, -0.4], pupil: 0.13, brow: [[24, -0.6], [27, -0.65]], mouth: { w: 17, l: 6, r: 6, top: -4, open: 32, tooth: 7, low: 0, tongue: 0.5, lip: 6 },
      hold: 0, hand: [140, -136 + w * 1.6], elbow: [178, -36], wrist: 0.2, fingers: { curl: [0, 0, 0.04, 0.1], spread: 0.6, thumb: -0.7, tuck: 0.2, lean: 0 }, aloft: [-2, -128 + w * 1.4], aim: 0.12, mitt: SPREAD, curl: 1, quake: 0.8, sweat: 1, bolt: 1,
    }; },
    /* a small one drops an atlas on his head. a big one closes a book on the nose */
    hurt: (mt, t, s) => {
      const b = force(s), k = smooth(0.4, 1.2, mt - grew), w = mt - grew > 0.34 && !Stage.calm ? Math.sin(t * 34) : 0;
      if (b < 0.6) return { x: -10, y: track(mt, [[0, 30], [0.09, 30], [0.24, -42], [0.42, -28]]), turn: track(mt, [[0.09, -0.04], [0.26, -0.26], [0.44, -0.18]]), size: 0.97, wince: 1, brow: [[-4, 0.1], [0, 0]], mouth: { w: 30, l: 12, r: 4, top: 0, open: 22, grit: 1, tooth: 8, lip: 6 }, curl: 0.8, quake: 0.8 * (1 - k), tome: 1, sweat: 0.4, mitt: FIST };
      const again = grew; mt -= grew;                                  // the chain got worse: the second book gets a beginning of its own, and knocks the first one off his head
      return {
        tome: again ? track(mt, [[0, 0.9], [0.16, 0]]) : 0, x: track(mt, [[0, -92], [0.1, -84], [0.3, -64]]), y: track(mt, [[0, -104], [0.12, -98], [0.34, -84]]), turn: track(mt, [[0, -0.2], [0.12, -0.14], [0.3, -0.05]]) + w * 0.012 + 0.05 * k, size: 1.05, lid: [0, 0], low: [0, 0], slant: [-0.9, -0.9], pupil: 0.24, lead: [1, 0.45, 1], cross: 0, brow: [[22, -1.1], [30, -1.2]], mouth: { w: 25 + w * 1.5, l: 13, r: 9, top: -2, open: 34, grit: 0, tooth: 9, low: 0, tongue: 0.9, skew: -0.3, lip: 7 },
        aloft: track(mt, [[0, [-14, -84]], [0.14, [-10, -72]], [0.36, [0, 0]]]), aim: track(mt, [[0, -1], [0.14, -0.8], [0.36, 0]]), mitt: track(mt, [[0.2, SPREAD], [0.4, FLAT]]), curl: 1, quake: 1 - k * 0.7, nip: 1.16 - 0.2 * k + w * 0.02,
      };
    },
    /* he has read about this. it did not go well for anybody without a helmet */
    dread: (mt, t) => { const w = Stage.calm ? 0 : 1; return {
      y: -56, x: Math.sin(t * 41) * 1.6 * w, turn: Math.sin(t * 37) * 0.012 * w, lid: [0, 0], low: [0, 0], slant: [-0.4, -0.4], pupil: 0.2, brow: [[14, -0.6], [14, -0.6]], mouth: { w: 14, l: 6, r: 6, top: 0, open: 4 }, curl: 0.9, quake: 0.7, sweat: 1, wall: 1, helm: 1,
    }; },
    /* one hand goes into the cardigan. it does not come back out. the other one is on its way up */
    windup: (mt, t) => { const w = Stage.calm ? 0 : Math.sin(t * 40); return {
      y: -96, x: 6, turn: 0.05, size: 1.03, lid: [0.2, 0.2], low: [0.3, 0.3], slant: [0.95, 0.95], pupil: 0.26, brow: [[-6, 0.95], [-6, 0.95]], gloom: 1, mouth: { w: 40, l: -10, r: -14, top: 2, open: 20, grit: 1, tooth: 9, lip: 6 }, hold: 0, tuck: 1, hand: [84, -62], elbow: [150, -50], wrist: -1.5, fingers: F.hand.limp,
      aloft: [6, -206 + w * 1.6], aim: 0.1 + w * 0.012, mitt: POINT, curl: 0.55 + w * 0.04, quake: 0.25, bolt: 0.8,
    }; },
    attack: (mt) => ({
      y: track(mt, [[0, -96], [0.2, -124], [0.28, -100, 1], [0.6, -102], [1, -70]]), x: track(mt, [[0.18, 8], [0.28, -26, 1], [0.6, -22], [1, 0]]), turn: track(mt, [[0, 0.05], [0.2, 0.2], [0.28, -0.16, 1], [1, 0]]), size: track(mt, [[0.2, 1], [0.28, 1.14, 1], [0.6, 1.12], [1, 1]]), lid: [0, 0], low: [0, 0], slant: [0.8, 0.8], pupil: 0.2, brow: [[3, 0.9], [3, 0.9]], gloom: track(mt, [[0.16, 1], [0.26, 0]]),
      mouth: { w: 36, l: 2, r: 0, top: -6, open: track(mt, [[0, 20], [0.2, 30], [0.28, 50, 1], [0.6, 46], [1, 22]]), tooth: 11, low: 6, tongue: 1, lip: 6 }, hold: 0, tuck: 1, hand: [84, -62], elbow: [150, -50], wrist: -1.5, curl: 1, bolt: 1, quake: mt > 0.26 ? 1.4 * Math.exp((0.26 - mt) * 6) : 0,
      aloft: track(mt, [[0, [6, -206]], [0.2, [38, -226]], [0.235, [-46, -112]], [0.27, [4, 10]], [0.52, [4, 10]], [0.72, [-4, -16]], [0.95, [0, 0]]]), aim: track(mt, [[0, 0.1], [0.2, 0.62], [0.235, -0.3], [0.27, 0], [1, 0]]), mitt: track(mt, [[0.06, POINT], [0.16, FLAT], [0.62, FLAT], [0.8, POINT]]), slam: mt > 0.26 && mt < 0.46 ? 1 - (mt - 0.26) / 0.2 : 0,
    }),
    /* he laughs with the whole table */
    roar: (mt, t) => { const v = Math.max(0, mt - 0.2) * 3.4, u = v % 1, hit = u < 0.16 ? 1 - u / 0.16 : 0; return {
      y: -98 + Math.sin(t * 26) * 3, turn: -0.12 + Math.sin(t * 5) * 0.04, size: 1.03, lid: [1, 1], brow: [[8, -0.2], [10, -0.25]], mouth: { w: 40, l: -8, r: -12, top: -4, open: 46 + Math.sin(t * 26) * 6, tooth: 12, tongue: 1, lip: 6 }, hold: 0, hand: [150, -170 + Math.sin(t * 13) * 5], elbow: [172, -48], wrist: 0.1 + Math.sin(t * 13) * 0.08, fingers: F.hand.fist, curl: 0.8, bolt: 0.4, quake: 0.3 + 0.5 * hit,
      aloft: [-4, -58 * Math.sin(Math.min(1, u * 1.06) * Math.PI)], aim: -0.4 * Math.sin(u * Math.PI), mitt: FLAT, slam: v > 0 ? hit : 0,
    }; },
    /* he surrenders the page. not the argument. the page. that is what the sock on the pencil means */
    dying: (mt, t) => { const wave = track(mt, [[0.5, 1], [1.8, 0.9], [2.8, 0.25]]); return {
      y: track(mt, [[0, -56], [0.12, -72], [0.34, 104, true], [0.86, 104], [1, -22, true], [1.7, -22], [1.92, 104, true]]), turn: track(mt, [[0.1, 0], [0.34, -0.12], [0.9, -0.12], [1.05, 0.06]]), lid: [0.05, 0.05], slant: [-0.8, -0.8], pupil: track(mt, [[0.3, 0.2], [0.5, 0.62]]), brow: [[19, -0.9], [22, -0.9]], mouth: { w: 18, l: 8, r: 8, top: -3, open: 9, lip: 6 },
      hold: 0, hand: [146 + Math.sin(t * 4.6) * 9 * wave, track(mt, [[0.32, -34], [0.48, -124, 1], [2, -118], [2.9, -100]])], elbow: [204, track(mt, [[0.32, 40], [0.48, -20, 1]])], wrist: -1.32 + Math.sin(t * 4.6 - 0.5) * 0.2 * wave, fingers: F.hand.fist, gone: track(mt, [[0.03, 0], [0.24, 1]]), aloft: track(mt, [[0, [0, 0]], [0.08, [6, -26], 1]]), mitt: SPREAD, curl: track(mt, [[0.2, 1], [0.5, 0.1]]), white: mt > 0.24 ? 1 : 0, quake: mt > 0.26 && mt < 0.5 ? 0.8 : 0,
    }; },
    /* it has gone across his whole face. He had raised a finger to object. There is no precedent */
    crossed: (mt, t) => { const wilt = smooth(0.95, 1.5, mt), tic = Stage.calm ? 0 : bump(0.62, 0.7, mt % 1.1) + bump(0.74, 0.82, mt % 1.1); return {
      x: track(mt, [[0, -8], [0.07, 34, 1], [0.24, 8], [0.36, 12]]), y: track(mt, [[0, -78], [0.07, -48, 1], [0.24, -66], [0.36, -62]]), turn: track(mt, [[0, -0.06], [0.07, 0.24, 1], [0.24, 0.05], [0.36, 0.085]]), lid: [0.02 + 0.5 * tic, 0.06], low: [0.1, 0.2 * tic], slant: [-0.1, 0.3], pupil: 0.3, cross: 1, brow: [[22, -0.35], [5 - 3 * tic, 0.75]], mouth: { w: 12, l: 3, r: 5, top: -1, open: 3, skew: -0.6, lip: 6 },
      hold: 0, hand: [144, track(mt, [[0.02, -126], [0.2, -146]]) + 26 * wilt], elbow: [174, -42], wrist: 0.02 - 0.12 * wilt, fingers: { curl: [0.06 + 0.52 * wilt, 0.9, 0.96, 1], spread: 0, thumb: 0.6 - 0.7 * wilt, tuck: 0.6, lean: 0 }, aloft: track(mt, [[0, [0, 0]], [0.07, [16, -26], 1], [0.24, [6, 0]]]), aim: track(mt, [[0, 0], [0.07, 0.34, 1], [0.26, 0.05]]), mitt: LIMP, curl: 0.12, knock: 1, still: smooth(0.3, 0.5, mt), quake: 0.9 * Math.exp(-mt * 9),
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

  /* Nine books. One of them is about you. It is the thin one. [part, x0, x1, y0, y1, black, title, size, title x, title y, colour when the colour comes, lean] */
  const BOOKS = [
    [0, -424, -132, -28, 6, 1, 'VOL. 9', 19, -316, -12, C.accent], [0, -416, -128, -56, -30, 0, 'HATS', 21, -322, -43, C.hot], [0, -424, -137, -113, -58, 1, 'WAR', 40, -197, -84, C.hot], [0, -400, -143, -134, -115, 0, 'PEACE', 17, -197, -124, C.pale],
    [1, -118, 104, -72, -23, 0, 'ME, BY NORM', 23, -10, -36.5, C.hot], [1, -124, 109, -21, 8, 1, 'YOU', 18, -10, -9, C.accent],
    [2, 108, 420, -32, 6, 0, 'ROME', 27, 172, -14, C.pale], [2, 113, 410, -74, -34, 1, 'MORE ROME', 17.5, 176, -53, C.accent], [2, 122, 424, -94, -76, 0, 'LESS ROME', 16.5, 181, -84.5, C.hot]];
  const FORT = [[-428, -200, -120, 14], [-128, -80, 114, 14], [104, -200, 428, 14]];
  /* everything he has read, as architecture. Only the ink of it: paper and covers are holes, and covers() fills them. part 0 left tower, 1 the wall he hides behind, 2 right tower */
  function fort(g, part) {
    seed(10500 + part * 100); g.fillStyle = INK; if (part === 0) g.fillRect(-424, -112, 292, 120); else if (part === 1) g.fillRect(-114, -66, 220, 74); else g.fillRect(116, -74, 308, 82);
    const wide = Stage.view.r > 300; for (const [q, x0, x1, y0, y1, dark, title, size, at0, ty] of BOOKS) {
      if (q !== part) continue; const tx = wide && !q && y1 < -57 ? -262 : at0;       // on a short phone his arm reaches further out, and the title moves over
      const box = `${x0},${y0}! ${x1},${y0 + 0.6}! ${x1 + 1},${y1}! ${x0 - 1},${y1 - 0.6}!`, bar = (x, w) => g.fillRect(x, y0 + 2.4, w, y1 - y0 - 4.8);
      if (dark) { const f = form(box, { w: [2.2, 4.2], shade: 1.3, rough: 0.8 }); cut(g, () => f.out.fill(g, INK)); f.inn.fill(g, INK); } else { const f = form(box, { w: [2.4, 5], shade: 1.3, rough: 0.8 }); f.out.fill(g, INK); cut(g, () => f.inn.fill(g, INK)); }
      const ends = () => { g.fillStyle = INK; if (q === 1) { bar(x0 + 5, 3.4); bar(x0 + 10.5, 1.6); bar(x1 - 8.4, 3.4); bar(x1 - 12, 1.6); } else { const d = q ? 1 : -1; if (tx * d < 250) { bar(tx + d * 76 - 1.5, 3); bar(tx + d * 150 - 4, 8); } else bar(tx - d * 74 - 2, 4); } letters(g, title, tx, ty, size, 0, INK, 'Display'); };
      if (dark) cut(g, ends); else ends();
    }
    // what stands about on top of them, for whoever has a wide phone
    const spine = (x, y0, h, w, dark, lean) => at(g, x, y0, lean, 1, () => { const f = form(`${-w / 2},0! ${-w / 2},${-h}! ${w / 2},${-h + 1}! ${w / 2},0!`, { w: [2, 4], shade: 0.6, rough: 0.7 }); f.out.fill(g, dark ? PAPER : INK); f.inn.fill(g, dark ? INK : PAPER); g.fillStyle = dark ? PAPER : INK; g.fillRect(-w / 2 + 2, -h + 10, w - 4, 4); g.fillRect(-w / 2 + 2, -h + 17, w - 4, 2); g.fillRect(-w / 2 + 2, -16, w - 4, 4); dot(g, 0, -h * 0.5, w * 0.17, w * 0.24, dark ? PAPER : INK); });
    if (part === 2) { spine(296, -93, 44, 25, 1, 0); spine(321, -93, 52, 21, 0, 0); spine(350, -93, 46, 26, 1, -0.16); }
  }
  /* the colour of a cover, under the ink. One after the other, from the middle outwards */
  function covers(g, part) {
    const w = wet[SHELF]; for (const dark of [1, 0]) BOOKS.forEach((b, i) => {
      if (b[0] !== part || b[5] !== dark) return; const pad = dark ? 4 : 1.4, x = b[1] - pad, y = b[3] - pad, wd = b[2] - b[1] + pad * 2, h = b[4] - b[3] + pad * 2, k = clamp(w * 2 - 0.12 * ((i * 5) % 9)); g.fillStyle = PAPER; if (k < 1) g.fillRect(x, y, wd, h); if (k <= 0) return; g.fillStyle = b[10]; if (k >= 1) return g.fillRect(x, y, wd, h);
      const from = part === 0 ? x + wd : x, d = part === 0 ? -1 : 1, e = (wd + 40) * k; g.beginPath(); g.moveTo(from, y); for (let j = 0; j <= 6; j++) g.lineTo(clamp(from + d * (e - 30 + 26 * hash(j * 7 + i)), x, x + wd), y + h * j / 6); g.lineTo(from, y + h); g.fill();
    });
  }

  function buildNorm() {
    seed(10100); N = { pose: actor(KID, KID_MOVES, fuss), look: F.gaze(240), sprites: [], late: { x: spring(1.7, 0.24), y: spring(2, 0.24), a: spring(1.8, 0.24), tail: spring(1.5, 0.16), whip: spring(3.2, 0.16), lean: spring(3, 0.13), nose: spring(3.6, 0.16), long: spring(5, 0.17), eyeX: spring(0.9, 0.8), eyeY: spring(0.9, 0.8), toy: spring(1.3, 0.12) } };
    // a bicorne that happens to be hair: two wings of locks swept out from the crown. his mother has given up
    N.hair = blot('-60,-34! -80,-58! -86,-42 -104,-22! -106,-40 -114,-54! -122,-30 -146,-6! -143,-28 -150,-46! -162,-18 -190,14! -185,-12 -190,-32! -204,4 -236,38! -230,12 -232,-10! -246,16 -276,42! -270,12 -260,-18 -242,-52 -218,-80! -248,-78! -214,-104 -172,-126! -196,-142! -154,-142 -110,-150 -82,-155! -98,-174! -56,-161 -22,-163! 0,-174! 18,-162 52,-160! 82,-173! 92,-153 132,-146! 186,-146! 168,-129 206,-108! 246,-84! 220,-81 246,-50 262,-14 280,40! 252,20 236,-8! 236,14 238,36! 208,8 194,-30! 190,-10 192,12! 164,-16 152,-44! 146,-26 148,-8! 124,-30 114,-54! 108,-38 106,-22! 88,-42 80,-58! 60,-36! 0,-60', { rough: 0.9, step: 9 });
    N.shine = thin(merge(...['-246,8,3 -226,-44,15 -178,-92,9 -128,-118,3|7', '-196,-2,3 -176,-44,13 -132,-86,7 -96,-104,2|6', '-128,-132,4 -84,-148,11 -34,-154,5|5', '216,-34,3 192,-78,13 150,-110,7 118,-122,2|6', '48,-151,4 92,-144,9 134,-126,3|4', '-104,-40,3 -90,-80,10 -54,-112,5 -34,-122,1|5', '104,-42,3 90,-80,9 58,-110,4|4'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 2.1 }); })), 5);
    N.sheen = merge(blot('-262,14! -244,-34 -206,-82 -150,-116 -92,-138 -34,-150! -70,-126 -112,-104 -146,-76 -164,-44 -172,-20! -196,-44 -206,-12 -222,16! -226,-14 -236,-18!', { rough: 1.4, step: 8 }), blot('62,-150! 118,-140 168,-116 210,-82 236,-46! 202,-62 170,-84 132,-108 96,-126!', { rough: 1.2, step: 8 }), feather('-160,-54 -146,-76 -112,-104 -70,-126 -34,-150', { n: 17, len: [12, 34], w: 9, dir: 0.75 }), feather('236,-46 202,-62 170,-84 132,-108 96,-126', { n: 12, len: [8, 22], w: 7, dir: 1.9 }));
    N.stray = all(['-262,24,5 -278,44,3.4 -274,60,.5', '272,26,5 286,46,3.2 282,60,.5', '-180,-134,4 -200,-152,3 -198,-168,.4', '166,-147,5 194,-160,3.4 214,-158,.5'], brush, { rough: 0.2 });
    // a rosette, first prize
    N.badge = [form(pleats(13, 24, 30), { w: [1.8, 3.4], shade: 1.2, rough: 0.4, step: 3 }), blot(pleats(13, 16.6, 19), { rough: 0.3, step: 3 }), form('-13,16! -23,58! -13,50! -4,60! 1,18!', { w: [1.6, 3] }), form('13,16! 25,56! 14,49! 6,59! -1,18!', { w: [1.6, 3] })]; N.folds = rays(13, 18, 24.5, 2);
    // the face
    N.face = form('-60,-46 -69,-10 -66,24 -54,54 -30,77 0,85 30,77 54,54 66,24 69,-10 60,-46 0,-62', { w: [1.6, 4.4], shade: 0.6 });
    N.cheek = blot('10,-90! 7,-50 13,-22 8,4 5,22! 24,27 38,40 34,56 22,66! 33,74 24,104! 110,104 110,-90!', { rough: 0.6 }); N.cheekFe = feather('12,23 27,29 38,42', { n: 4, len: [10, 17], w: 6, dir: Math.PI + 0.55 }); N.blush = merge(blot('-80,16! -62,14 -46,22 -39,36 -44,50 -60,58 -90,54!', { rough: 0.8 }), blot('24,20! 27,34 26,46 20,60! 50,66 50,20!', { rough: 0.6 }));
    N.fringe = merge(blot('-88,-74! 88,-74! 88,-14! 74,-20 62,-46! 46,-40 26,-58! 8,-50 -10,-61! -24,-50 -44,-58! -54,-36 -70,-22! -86,-30!', { rough: 0.6 }), brush('12,-66,17 0,-50,14 -11,-38,9 -8,-28,5 1,-29,2.4 2,-34,.6', { rough: 0.3 }));
    N.gloom = blot('-110,-110! 110,-110! 100,20! 80,34 64,18! 44,30 28,16! 12,28 0,20! -14,30 -32,16! -48,30 -64,18! -82,32 -100,18!', { rough: 0.9 });
    N.ear = form('0,-16 -16,-22 -26,-6 -20,14 -6,24 4,12', { w: [2, 5], shade: 2.4 }); N.earLn = merge(brush('-4,-10,.6 -17,-9,3 -12,8,.6'), brush('-6,2,.5 -12,2,2.4 -8,14,.6'));
    N.nose = form('-8,-8 -11,16 -21,36 -23,52 -13,63 0,60 12,63 23,52 20,36 11,16 8,-8 0,-12', { w: [1.4, 4.6], shade: 0.6, rough: 0.5 }); N.noseSh = blot('4,-14! 6,14 12,32 8,48 14,66! 50,66 40,-14!'); N.nostril = merge(brush('-19,52,.6 -12,48,3.4 -6,55,.8'), brush('18,52,.6 12,48,3.4 7,55,.8')); N.noseTip = blot('-40,80! -26,30 -10,27 6,31 13,34 14,70!', { rough: 0.8 });
    N.freckles = spatter(-44, 36, 0, 6, 15, 8, 1.6, 14);
    // what he wears
    N.body = form('-30,58! -62,72 -92,92 -108,130 -114,260! 114,260! 108,130 92,92 62,72 30,58! 0,70', { w: [2, 4.6], shade: 0.8 }); N.bodySh = blot('36,40! 48,80 42,120 52,170 44,270! 140,270! 140,40!', { rough: 1.2 }); N.shirt = form('-26,62! -36,84 0,128! 36,84 26,62! 0,80', { w: [1.4, 3] }); N.tie = blot('-9,86! 9,86! 5,102! 15,150! 0,166! -15,150! -5,102!'); N.tieLn = all(['-6,108,1 7,118,3.4', '-10,126,1 11,138,3.6', '-12,142,1 6,154,3'], brush, { rough: 0.3 });
    N.knit = all(['-40,78,.6 -30,120,4 -26,240,3', '40,78,.6 30,120,4 26,240,3', '-88,104,.6 -80,150,3 -84,230,1', '88,104,.6 80,150,3 84,230,1'], brush, { rough: 0.5 });
    // the glove: back of the hand, whatever shadow falls on it, the hem
    N.back = form('-24,-17! -4,-23 20,-23 35,-13 37,4 31,20 16,31 -4,33 -22,27! -26,6', { w: [1.8, 4.8], shade: 1.1, rough: 0.5 }); N.dusk = blot('15,-70! 10,-40 17,-24 10,-8 16,6 8,20 15,36 9,70! 120,70! 120,-70!', { rough: 0.8 }); N.hem = form('-40,-27! -24,-25! -21,0 -24,33! -40,35! -44,4', { w: [1.8, 4.6], shade: 1, rough: 0.5 });
    // what lands on him
    N.tome = [form('-104,34! -52,-34! 0,-54! 52,-34! 104,34! 60,20! 0,-14! -60,20!', { w: [2.6, 6], shade: 1.4, rough: 0.8 }), blot('0,-54! 14,-50! 20,-6! 0,-14!', { rough: 0.8 }), blot('60,20! 104,34! 52,-34! 72,4!', { rough: 0.8 }), all([0, 1, 2].flatMap((k) => [`${26},${-36 + k * 9},1 ${48},${-22 + k * 9},2 ${80 - k * 6},${20 - k * 2},1`, `${-92 + k * 4},${34 - k * 7},1 ${-50},${-32 + k * 9},1.8 ${-4},${-40 + k * 9},1`]), brush, { rough: 0.5 }), form('-116,42! -58,-34! 0,-60! 58,-34! 116,42! 100,38! 52,-28! 0,-49! -52,-28! -100,38!', { w: [2, 5], shade: 1.4, rough: 0.8 })];
    N.fort = FORT.map((box, i) => F.sprite((g) => fort(g, i), box)); N.toys = [DRY, RICH].map((T) => F.sprite((g) => pony(g, T), [-74, -118, 62, 14])); N.tins = [DRY, RICH].map((T) => F.sprite((g) => tin(g, T), [-22, -92, 26, 6]));
    N.sock = form('-10,-10! -13,-34 -12,-62! 12,-64! 13,-40 15,-26 32,-18 44,-8 42,4 28,10 8,8 -6,4', { w: [2, 4.4], shade: 0.9, rough: 0.6 }); N.sockSh = blot('6,-70! 8,-40 10,-24 26,-12 40,-2 30,20! -10,14! 60,20! 60,-70!', { rough: 0.8 }); N.patch = form('-7,-6! 6,-7! 7,5! -6,7!', { w: [1.2, 2.4] }); N.wood = [form('-5,66! -5,-58! 0,-72! 5,-58! 5,66!', { w: [1.8, 3.6] }), form('-6,66! 6,66! 6,80! -6,80!', { w: [1.8, 3.4] })];
    N.helm = form('-84,132! -90,20 -82,-44! 0,-66 82,-44! 90,20 84,132! 0,146', { w: [3, 6.5], shade: 0.6 }); N.helmSh = blot('26,-80! 34,0 24,60 34,160! 120,160! 120,-80!', { rough: 1 }); N.helmLn = all(['-82,-44,2 0,-28,5 82,-44,2', '-68,60,.6 -70,96,3 -64,124,.6', '-60,-30,.6 -66,-10,3 -66,0,.6'], brush, { rough: 0.4 });
    N.sprites.push(...N.fort, ...N.toys, ...N.tins);
  }
  /* the World, 1:1 */
  function atlas(g, T) { N.tome[0].draw(g, T.skin, INK); N.tome[1].fill(g, INK); N.tome[2].fill(g, INK); N.tome[3].fill(g, INK); N.tome[4].draw(g, T.cover, INK); }
  /* on wheels. it has been looking the other way since the lesson began, surely. its eye is not in the picture, that one is alive */
  function pony(g, T) {
    seed(10900); brush('34,-60,5 48,-56,9 52,-40,7 46,-26,1.5', { rough: 0.6 }).fill(g, INK);
    const f = form('-24,-14! -25,-32 -31,-42 -38,-52 -37,-62! -46,-59 -58,-56 -65,-61 -64,-71 -53,-81 -45,-93 -38,-100! -35,-110! -28,-99! -19,-93 -10,-79 -2,-67 14,-65 30,-64 39,-54 37,-42 35,-28 36,-14! 23,-14! 22,-30 15,-38 0,-39 -7,-32 -9,-14!', { w: [2.2, 5], shade: 0.9, rough: 0.6 }); f.draw(g, T.horse, INK); f.within(g, () => blot('-12,-41! 8,-40 24,-46 34,-60! 60,-60! 60,-10! 31,-10! 29,-28 19,-39! 2,-39! -6,-32 -8,-10! -14,-10! -15,-28!', { rough: 0.7 }).fill(g, INK));
    form('0,-68! 24,-67! 27,-50 14,-44 1,-51!', { w: [1.6, 3.4] }).draw(g, T.saddle, INK); line(g, [[2, -63, 0.8], [13, -60, 3], [24, -62, 0.8]], T.stitch); line(g, [[6, -50, 0.8], [15, -48, 2.4], [24, -53, 0.8]], T.stitch); line(g, [[13, -46, 6], [14, -37, 6]], INK); line(g, [[13, -46, 2.8], [14, -38, 2.6]], T.trim);
    blot('-39,-101! -28,-99 -15,-85 -6,-69 5,-65! -4,-58! -14,-60 -12,-67! -24,-68 -20,-77! -32,-79 -28,-87! -40,-86 -47,-92! -40,-94!', { rough: 0.6 }).fill(g, INK); line(g, [[-51, -80, 3.6], [-46, -70, 3.4], [-48, -58, 3]], INK); dot(g, -47.5, -70, 3.6, 3.6, INK); dot(g, -47.5, -70, 1.8, 1.8, T.trim);
    dot(g, -61, -66, 1.8, 2.6, INK, 0.4); line(g, [[-64, -61.5, 0.6], [-57, -60, 2], [-52, -62, 0.6]], INK); form('-46,-16! 46,-16! 47,-8! -47,-8!', { w: [1.8, 3.4] }).draw(g, T.trim, INK);
    for (const x of [-30, 30]) { dot(g, x, -4, 11, 11, INK); dot(g, x, -4, 7.4, 7.4, T.trim); for (let i = 0; i < 3; i++) at(g, x, -4, i * Math.PI / 3 + 0.3, 1, () => { g.fillStyle = INK; g.fillRect(-7.4, -1, 14.8, 2); }); dot(g, x, -4, 2.6, 2.6, INK); }
  }
  function tin(g, T) {                                                  // a sentry, before anybody got hurt. his hat is taller than he is
    seed(10950); form('-9,-14! -10,-1! -1,-1! 0,-12! 1,-1! 10,-1! 9,-14!', { w: [1.6, 3] }).draw(g, T.horse, INK); g.fillStyle = INK; g.fillRect(-11, -3, 11, 4); g.fillRect(1, -3, 11, 4);
    form('-12,-38! 0,-41 12,-38! 13,-24 11,-13! -11,-13! -13,-24', { w: [1.8, 3.6] }).draw(g, T.coat, INK); line(g, [[-9, -37, 3], [9, -15, 3]], T.belt); line(g, [[9, -37, 3], [-9, -15, 3]], T.belt); dot(g, 0, -26, 2.6, 2.6, T === DRY ? INK : C.accent);
    form('-8,-40! -9,-50! 9,-50! 8,-40! 0,-37', { w: [1.4, 2.6] }).draw(g, T.skin, INK); dot(g, -3.4, -46, 1.5, 1.9, INK); dot(g, 3.4, -46, 1.5, 1.9, INK); line(g, [[-6, -41.4, 0.6], [0, -42.6, 2.4], [6, -41.4, 0.6]], INK);
    form('-11,-49! -14,-62 -11,-78 0,-85 11,-78 14,-62 11,-49! 0,-52', { w: [2, 3] }).draw(g, INK, T.skin); line(g, [[-8, -60, 0.6], [-6, -73, 2.6], [1, -79, 0.6]], T.skin); dot(g, 0, -58, 2.4, 2.4, T.trim);
    line(g, [[17, -6, 5.4], [18, -44, 4.6], [18.4, -84, 1.2]], T.skin); line(g, [[17, -4, 3.4], [18, -44, 2.8], [18.4, -84, 0.8]], INK); tube(g, [[10, -34, 6], [15, -28, 5.4]], T.coat, { w: [1, 2], round: 1 });
  }

  /* tall bored eyes with a projector square in them. o: lid, low, slant, pupil, look, wince, glow */
  function owlEye(g, x, y, f, o, T) {
    at(g, x, y, 0, f, () => {
      if (o.wince > 0.5) { line(g, [[-24, -13, 1.6], [-2, -2, 8], [19, 4, 9, 1], [0, 8, 7], [-22, 17, 1.4]], INK); line(g, [[-14, 24, 0.5], [2, 21, 2.6], [16, 17, 0.5]], INK); return; }
      const rx = 22, ry = 25; g.lineJoin = 'round';
      if (o.lid > 0.93) { line(g, [[-25, 2, 1.4], [-10, 11, 6.5], [8, 11, 7], [24, 1, 1.4]], INK); for (const q of [-14, 0, 13]) line(g, [[q, 10, 2.4], [q - 2, 18, 0.5]], INK); return; }
      const lid = -ry + ry * 2 * o.lid * 0.86, a = o.slant * 9, oval = (k) => { g.beginPath(); g.ellipse(0, 0, rx + k, ry + k, 0, 0, TAU); };
      oval(2.5); g.fillStyle = INK; g.fill(); oval(0); g.fillStyle = o.glow || T.eye; g.fill(); g.save(); oval(0); g.clip();
      const r = 3 + 17 * o.pupil, px = o.look.x * 10 * f, py = o.look.y * 11 + 2; if (T.iris && !o.glow) dot(g, px, py, r + 3.6, r * 1.08 + 3.6, T.iris); dot(g, px, py, r, r * 1.08, INK); if (r > 6) { g.fillStyle = T.eye; g.save(); g.translate(px, py); g.rotate(-0.1); g.fillRect(-r * 0.62, -r * 0.66, r * 0.62, r * 0.5); g.restore(); }
      const up = o.low * 40, sill = (k) => { g.moveTo(-40, ry - o.low * 26 + 4 - k); g.quadraticCurveTo(0, ry - up - k, 40, ry - o.low * 26 + 4 - k); }; if (up > 9) { g.beginPath(); sill(0); g.lineTo(40, 50); g.lineTo(-40, 50); g.fillStyle = o.under || T.skin; g.fill(); g.beginPath(); sill(0); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
      g.restore(); if (up > 1 && up <= 9) { g.save(); g.beginPath(); sill(2); g.lineTo(40, 50); g.lineTo(-40, 50); g.clip(); oval(2.5); g.fillStyle = INK; g.fill(); g.restore(); }
      g.save(); g.beginPath(); g.moveTo(-40, -50); g.lineTo(40, -50); g.lineTo(40, lid + a + 2); g.quadraticCurveTo(0, lid - 5, -40, lid - a); g.clip(); oval(2.5); g.fillStyle = INK; g.fill(); g.restore();      // the lid is a little bigger than the eye, or a pale hair of it shows all round
      line(g, [[-19, 25, 0.6], [-4, 33, 3.4], [15, 27, 0.6]], INK); line(g, [[-12, 33, 0.4], [0, 39, 2.2], [12, 34, 0.4]], INK);       // up late, reading
    }, 1);
  }
  /* they lie on the fringe, so they bring a rim of skin along. On the dark side of the face they are light */
  function eyebrow(g, x, d, up, a, col, rim) { const q = (w) => [[x - d * 31, -23 - up - a * 8, 1.2 + w * 0.5], [x - d * 16, -33 - up - a * 5, 11 + w], [x + d * 6, -29 - up + a * 7, 12 + w], [x + d * 24, -21 - up + a * 14, 5 + w]]; if (rim) line(g, q(6.5), rim); line(g, q(0), col); }

  /* the cowlick: asks a question until it gets an answer */
  function cowlick(g, t, k, blow, sway, T) {
    const w = Math.sin(t * 2.3) * 6 * (1 - k) + Math.sin(t * 31) * 2.4 * clamp(k) + sway, up = lerp(1, 1.4, k), P = (x, y, q, c) => { const v = -y / 120; return [lerp(x, x * 0.12 + 2, k) + w * v * (0.4 + 0.6 * v), -140 + y * 0.74 * up * (1 - blow * 0.4) + Math.abs(w) * v * v * 0.24, q * 0.92, c]; };
    line(g, [P(-8, 14, 40), P(-6, -22, 27), P(6, -52, 21), P(30, -78, 18), P(26, -112, 17), P(-8, -120, 15), P(-28, -98, 11), P(-20, -78, 4)], INK);
    line(g, [P(-12, -10, 0.6), P(0, -48, 3.4), P(24, -76, 0.6)], T.shine); line(g, [P(28, -92, 0.6), P(14, -114, 3), P(-10, -113, 0.6)], T.shine);
  }
  /* a train track across the top teeth */
  function braces(g, m) { const w = m.w, cy = 2 * m.top - (m.l + m.r) / 2, P = (k) => { const v = 1 - k; return [w * (k * k - v * v) + 2 * v * k * (m.skew || 0) * w * 0.6, v * v * m.l + 2 * v * k * cy + k * k * m.r + 5.4]; }; g.beginPath(); for (let i = 1; i <= 11; i++) g.lineTo(...P(i / 12)); g.lineWidth = 1.7; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; for (let i = 0; i < 6; i++) { const [x, y] = P((i + 0.5) / 6); g.fillRect(x - 2.3, y - 2.3, 4.6, 4.6); } }
  /* it hangs over the wall. It was a famous drawing once. a which way it points, k how long it is */
  const nose = (g, a, k, T) => at(g, 0, 0, a, 1 - 0.18 * (k - 1), () => { N.nose.draw(g, T.skin, INK); N.nose.within(g, () => { if (T.blush) N.noseTip.fill(g, T.blush); N.noseSh.fill(g, INK); }); if (k < 1.3) N.nostril.fill(g, INK); }, k);
  /* THE END, with him still in it. When it lets go it drops behind the wall */
  function theEnd(g, t, a, k, nip, T) {
    const gone = 1 - clamp(nip), snap = clamp((1.3 - nip) * 4), x = 4 - Math.sin(a) * 56 * k, y = 6 + Math.cos(a) * 56 * k;
    at(g, x + 46 * gone, y - 60 * gone + 420 * gone * gone, 0.16 + Math.sin(t * 9) * 0.04 + gone * 1.6, 0.94, () => {
      if (!gone) for (let i = 0; i < 5; i++) { const b = -2.5 + i * 0.42, e = 1 + 0.1 * Math.sin(t * 30 + i); line(g, [[Math.cos(b) * 58 - 14, Math.sin(b) * 52, 1], [Math.cos(b) * 74 * e - 14, Math.sin(b) * 68 * e, 6], [Math.cos(b) * 88 * e - 14, Math.sin(b) * 82 * e, 0.8]], INK); }
      g.fillStyle = INK; g.beginPath(); g.moveTo(-24, -38); g.lineTo(98, -46); g.lineTo(102, 40); g.lineTo(-24, 38); g.fill();
      g.fillStyle = PAPER; g.beginPath(); g.moveTo(-21, -34); g.lineTo(-9, -35); g.lineTo(-9, 34); g.lineTo(-21, 34); g.fill(); g.fillStyle = INK; for (let i = 0; i < 6; i++) g.fillRect(-21, -29 + i * 11, 12, 2);
      g.fillStyle = T.gilt; g.fillRect(2, -34, 88, 3); g.fillRect(2, 29, 88, 3); letters(g, 'THE', 46, -14, 26, -0.04, T.gilt); letters(g, 'END', 46, 13, 30, -0.04, T.gilt);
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
  const knitted = (T) => (c, q, u) => { if (T.cloth !== INK) combed(c, q, u, 0.2, INK, 5); for (let i = 3; i < q.length - 1; i += 4) line(c, [[q[i][0] + u[i][0] * -q[i][2] * 0.5, q[i][1] + u[i][1] * -q[i][2] * 0.5, 0.6], [q[i][0] - u[i][0] * q[i][2] * 0.2, q[i][1] - u[i][1] * q[i][2] * 0.2, 3], [q[i][0], q[i][1], 0.5]], T.knit); };
  const wool = (g, q, T, o) => tube(g, q, T.cloth, { w: [1.6, 2.6], ink: T.rim, inside: knitted(T), ...o });
  const cuff = (g, x0, y0, x1, y1, w, T) => { tube(g, [[x0, y0, w], [x1, y1, w * 0.97]], T.shirt, { w: [2, 4.2], blunt: 0.12 }); const dx = x1 - x0, dy = y1 - y0; for (const k of [-0.28, 0, 0.28]) line(g, [[x0 - dy / Math.hypot(dx, dy) * w * k, y0 + dx / Math.hypot(dx, dy) * w * k, 0.8], [x1 - dy / Math.hypot(dx, dy) * w * k, y1 + dx / Math.hypot(dx, dy) * w * k, 1.8]], INK); };
  /* leather, sewn on by somebody who had better things to do */
  const patch = (g, x, y, a, T) => at(g, x, y, a, 1, () => { dot(g, -1, 0, 13.4, 11.4, INK); dot(g, -1, 0, 11, 9, T.patch); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + 0.3, u = Math.cos(q), v = Math.sin(q); line(g, [[-1 + u * 8, v * 6.2, 1.1], [-1 + u * 14.6, v * 12.6, 1.5]], i % 2 ? T.rim : INK); } });
  /* four fingers over the wall, the first one nearest to his face. k: 0 not there .. 0.5 the tips look over it .. 1 a good grip */
  const GRIP = [[0, 0, 15.6, 25, 0.05], [16.6, -3, 16.6, 30, 0.02], [33.4, -1.5, 15.6, 27, -0.03], [49, 3, 12.8, 19, -0.1]];
  function fingers(g, x, y, d, k, T, gloved, drum) {
    const ink = T.ink || INK;
    for (let i = 3; i >= 0; i--) {
      const [a, b, w, l, r] = GRIP[i], up = drum(i), top = lerp(22, -8, clamp(k * 2)) - up * 3, tip = top + lerp(10, l + 8, clamp(k * 2 - 1)) - up * 9;
      at(g, x + d * a, y + b, r * d, 1, () => {
        tube(g, [[0, top + 2, w * 0.96], [d * 0.6, lerp(top, tip, 0.45), w * 1.04], [0, tip - w * 0.4, w * 0.86]], gloved ? T.glove : T.skin, { w: [1.7, 4], round: 1, blunt: 1.05 }); line(g, [[-w * 0.26, top + 2.6, 0.5], [0, top + 1, 2.2], [w * 0.26, top + 3, 0.5]], ink);
        if (gloved) line(g, [[-w * 0.2, tip - 9, 0.5], [w * 0.02, tip - 4.4, 1.6], [w * 0.22, tip - 9.4, 0.5]], ink); else { dot(g, 0, tip - w * 0.36, w * 0.27, w * 0.36, ink); dot(g, -w * 0.09, tip - w * 0.44, 0.9, w * 0.14, T.skin, 0.2); }
      });
    }
  }
  /* shadow down the side of a finger that is away from the light, wherever the hand points */
  const dusky = (ang, ink = INK) => (g, s, M) => { const n = s.length, d = M[n >> 1][0] * Math.cos(0.8 - ang) + M[n >> 1][1] * Math.sin(0.8 - ang) > 0 ? 1 : -1, to = (i, k) => { const a = Math.floor(i), b = Math.min(n - 1, a + 1), u = i - a, z = k * lerp(s[a][2], s[b][2], u) * d; g.lineTo(lerp(s[a][0], s[b][0], u) + M[a][0] * z, lerp(s[a][1], s[b][1], u) + M[a][1] * z); }; g.beginPath(); for (let i = 0; i < n; i++) { to(i, 0.3 + noise1(i * 0.4, 3) * 0.05); if (i % 3 === 1 && i < n - 1) to(i + 0.6, 0.14 + 0.05 * hash(i * 31 + 5)); } for (let i = n - 1; i >= 0; i--) to(i, 0.8); g.closePath(); g.fillStyle = ink; g.fill(); };
  /* The white glove. 0,0 is the back of the hand, +x where it points, ang how it lies in the picture, so that the light stays where it is.
     p.f index, middle, ring, little: 0 folded .. 1 straight; p.th the thumb: 0 along the index .. 1 away; p.fan */
  const ROOT = [[24, -13], [27, -1], [24, 11], [14, 22]], FOLD = [[42, -9], [42, 4], [36, 16.5], [26, 27.5]], LONG = [[86, -17], [90, 0], [83, 17], [68, 33]], FAT = [18.5, 18, 17, 14.5];
  function mitt(g, p, ang, T, H = T, palm) {
    const ink = T.ink || INK, o = { w: [1.6, 4.4], shade: 0.9 - ang, ink }, q = { ...o, inside: dusky(ang, ink) };
    for (let i = 3; i >= 0; i--) {
      const k = clamp(p.f[i], 0, 1.15), a = p.fan * (i - 1.3) * 0.2, [rx, ry] = ROOT[i], [fx, fy] = FOLD[i], [lx, ly] = LONG[i], w = FAT[i], l = Math.hypot(lx - rx, ly - ry), b = Math.atan2(ly - ry, lx - rx) + a, ex = lerp(fx, rx + Math.cos(b) * l, k), ey = lerp(fy, ry + Math.sin(b) * l, k);
      if (k < 0.3) tube(g, [[rx - 6, ry, w], [ex, ey, w * 1.1]], T.glove, { ...o, blunt: 0.95 });
      else { const mx = lerp(rx, ex, 0.56), my = lerp(ry, ey, 0.56) - (1 - k) * 9; tube(g, [[rx - 6, ry, w * 1.02], [mx, my, w * 0.98], [ex, ey, w * 0.8]], T.glove, { ...q, blunt: 1.15 }); line(g, [[mx - 2, my - w * 0.36, 0.5], [mx + 1.4, my, 2], [mx - 2, my + w * 0.36, 0.5]], ink); }
    }
    N.back.draw(g, T.glove, ink); N.back.within(g, () => at(g, 2, 4, 0.785 - ang, 1, () => N.dusk.fill(g, ink))); if (palm) { line(g, [[-14, 6, 0.6], [2, 3, 2.6], [17, 10, 0.6]], ink); line(g, [[6, -8, 0.5], [18, -3, 2.2], [26, 6, 0.5]], ink); }
    else for (let i = 0; i < 3; i++) line(g, [[-8 - i, -7 + i * 11, 0.6], [6 - i, -8 + i * 11.6, 3], [19 - i * 3, -7 + i * 11, 0.6]], ink);       // three darts, like every glove in every museum
    const u = lerp(-0.1, -1.2, p.th), jx = 5 + Math.cos(u) * 23, jy = -15 + Math.sin(u) * 23; tube(g, [[-9, -11, 18], [jx, jy, 17], [jx + Math.cos(u + 0.22) * 18, jy + Math.sin(u + 0.22) * 18, 13.5]], T.glove, { ...q, blunt: 1.15 }); dot(g, -9, -7.6, 9.6, 8, T.glove); line(g, [[jx - 1, jy - 5, 0.5], [jx + 2, jy, 1.8], [jx, jy + 5, 0.5]], ink);
    N.hem.draw(g, H.hem, ink); line(g, [[-31, -24, 1], [-29, 4, 2.6], [-31, 32, 1]], ink);
  }
  /* a teacher's pointer, three sections, fat at a and thin at b */
  function pointer(g, ax, ay, bx, by, T) {
    const l = Math.hypot(bx - ax, by - ay); if (l < 4) return; at(g, ax, ay, Math.atan2(by - ay, bx - ax), 1, () => {
      const n = l < 34 ? 1 : l < 66 ? 2 : 3; for (let i = n - 1; i >= 0; i--) { const x0 = l * i / n - 4, x1 = l * (i + 1) / n + (i === n - 1 ? 4 : 0), w = 14.5 - i * 3.2; g.fillStyle = INK; g.fillRect(x0, -w / 2 - 2.6, x1 - x0, w + 6.4); g.fillStyle = T.brass; g.fillRect(x0, -w / 2, x1 - x0, w * 0.84); g.fillStyle = T.gleam; g.fillRect(x0 + 4, T === DRY ? w * 0.08 : -w * 0.3, Math.max(0, x1 - x0 - 12), T === DRY ? 1.7 : 2.2); if (i < n - 1 || n === 1) { const r = n === 1 ? l * 0.5 : x1; g.fillStyle = INK; g.fillRect(r - 5, -w / 2 - 4.4, 8.4, w + 9.6); g.fillStyle = T.brass; g.fillRect(r - 3, -w / 2 - 2, 4, w + 3); } }
    });
  }
  /* the sock, on the pencil, in his fist */
  function whiteSock(g, T, t) {
    N.wood[0].draw(g, T.wood, INK); line(g, [[1.4, 62, 2.4], [1.4, -56, 2.4]], INK); N.wood[1].draw(g, T.band, INK);
    at(g, 0, -40, Math.sin(t * 4.6 - 1) * 0.12, 1.15, () => { N.sock.draw(g, T.sock, INK); N.sock.within(g, () => N.sockSh.fill(g, INK)); line(g, [[-13, -56, 4], [0, -54.4, 5], [13, -57, 4]], T.band); line(g, [[-13, -48, 4], [0, -46.4, 5], [13, -49, 4]], T.band); at(g, 34, -4, 0.3, 1, () => { N.patch.draw(g, T.horse, INK); for (const q of [-4, 0, 4]) for (const y of [-7, 7]) line(g, [[q, y - 2, 1.4], [q, y + 2, 1.4]], INK); }); });
  }
  const PALM = (T) => (T === DRY ? { fill: PAPER, ink: INK, nail: INK, hi: PAPER } : { fill: C.pale, ink: INK, nail: INK, hi: C.pale });
  /* the bare arm, up in the air: behind the wall, in front of him */
  function bareArm(g, t, p) {
    const [hx, hy] = p.hand, [ex, ey] = p.elbow, c = Math.cos(p.wrist), d = Math.sin(p.wrist), wx = hx - d * 16, wy = hy + c * 16, over = p.wrist < -1;
    paint(g, CLOTH, ex, ey, wx, wy, (T) => { wool(g, [[ex, ey, 48], [lerp(ex, wx, 0.55), lerp(ey, wy, 0.55), 43], [lerp(ex, wx, 0.9), lerp(ey, wy, 0.9), 37]], T, { round: 1, blunt: 0.2 }); cuff(g, lerp(ex, wx, 0.86), lerp(ey, wy, 0.86), hx - d * 7, hy + c * 7, 38, T); });
    paint(g, SKIN, hx, hy, hx, hy - 90, (T) => at(g, hx, hy, p.wrist, 0.92, () => F.hand(g, p.fingers, PALM(T), { slim: 0.96, shade: c > 0.2, prop: p.white > 0.5 ? () => at(g, 2, -44, 1.72, 1 / 0.92, () => whiteSock(g, wet[TOYS] > 0.5 ? RICH : DRY, t)) : null })));
  }
  function tuckedIn(g, t, x, y) {
    const w = Math.sin(t * 8) * 2; paint(g, CLOTH, x + 110, y + 90, x, y + 150, (T) => { wool(g, [[x + 82, y + 104, 46], [x + 112, y + 138, 46], [x + 70, y + 146, 42], [x + 40, y + 136, 38]], T, { blunt: 0.3, round: 1, ink: INK, inside: null }); for (const [a, l] of [[-0.5, 25], [-0.05, 33], [0.42, 22]]) line(g, [[x + 66 + Math.cos(a) * 8, y + 122 + Math.sin(a) * 8, 0.8], [x + 66 + Math.cos(a) * l * 0.6, y + 120 + Math.sin(a) * l * 0.6, 4], [x + 66 + Math.cos(a) * l, y + 122 + Math.sin(a) * l, 0.6]], T.rim); cuff(g, x + 44, y + 137, x + 31, y + 133, 38, T); });
    paint(g, SKIN, x + 40, y, x, y, (T) => tube(g, [[x + 32, y + 134, 32], [x + 8, y + 130 + w, 34]], T.skin, { w: [2, 4.6], blunt: 0.4 })); for (const k of [0, 1, 2]) line(g, [[x + 26, y + 124 + k * 10, 0.5], [x + 14, y + 122 + k * 10 + w, 2.6], [x + 4, y + 121 + k * 10 + w, 0.8]], INK); line(g, [[x + 4, y + 96, 2], [x + 9, y + 130, 10], [x + 2, y + 170, 2]], INK);
  }
  /* The arm in the glove. It leaves over the wall, by way of an elbow, and what is missing is pointer. w 0 out .. 0.58 home, behind the wall */
  const HOME = 0.58, away = (p, s) => Math.max(p.wall, p.gone, s.lift || 0), elbowOf = (p) => [-113 + p.x * 0.25, -112 + p.y * 0.06];
  function reach(g, t, p, s, live) {
    const w = away(p, s); if (w >= HOME) return; const fold = smooth(0, 0.44, w), down = smooth(0.38, HOME, w), tip = corner(32, 44), [ex, ey0] = elbowOf(p), ey = ey0 + down * 74, a0 = Math.atan2(tip.y + 112, tip.x + 113);
    const beatk = p.tap ? Math.max(0, tock(t, 0.2, (i) => ((i % 7) < 4 && i & 1 ? 1 : 0), 0.05)) * p.tap * live : 0; let x = tip.x - Math.cos(a0) * 80 + p.aloft[0], y = tip.y - Math.sin(a0) * 80 + p.aloft[1] - beatk * 5 + (s.hurt || 0) * 4 * live; const b0 = Math.atan2(y - ey, x - ex);
    x = lerp(x, ex + Math.cos(b0) * 44, fold); y = lerp(y, ey + Math.sin(b0) * 44, fold); const b = Math.atan2(y - ey, x - ex) + p.aim * (1 - fold) - beatk * 0.13 + (N.late.eyeX(t, clamp((s.look.x - x) / 260, -1, 1)) * -0.05), k = 0.86 * (1 - 0.2 * fold), hx = x - Math.cos(b) * 35 * k, hy = y - Math.sin(b) * 35 * k, l = Math.hypot(hx - ex, hy - ey) || 1, c = (hx - ex) / l, d = (hy - ey) / l, arm = Math.min(50, l * 0.56), low = clamp(1 - Math.hypot(p.aloft[0], p.aloft[1] - beatk * 5) / 60) * (1 - fold);
    g.save(); if (down > 0) { g.beginPath(); g.rect(-420, -420, 840, 420 - 70); g.clip(); }
    if (low > 0.1) { const q = low * 0.86; at(g, x + 5 + 5 * (1 - low), y + 9 + 9 * (1 - low), b, 1, () => { dot(g, 4, 4, 34 * q, 25 * q, INK); dot(g, 48 * k * p.mitt.f[0], -13, 34 * q * p.mitt.f[0], 9 * q, INK); if (p.mitt.f[1] > 0.5) dot(g, 46, 12, 36 * q, 22 * q, INK); }); }
    paint(g, CLOTH, ex, ey, hx, hy, (T) => { pointer(g, ex + c * (arm - 6), ey + d * (arm - 6), hx, hy, T); wool(g, [[ex, ey, 40], [ex + c * arm * 0.5, ey + d * arm * 0.5, 38], [ex + c * (arm - 6), ey + d * (arm - 6), 34]], T, { round: 1, blunt: 0.2 }); cuff(g, ex + c * (arm - 9), ey + d * (arm - 9), ex + c * (arm + 3), ey + d * (arm + 3), 35, T); patch(g, ex, ey, Math.atan2(d, c), T); });
    paint(g, SKIN, hx, hy, x + Math.cos(b) * 70, y + Math.sin(b) * 70, (T) => at(g, x, y, b, k, () => { const m = p.roll > 0.05 ? { ...p.mitt, f: p.mitt.f.map((f, i) => f * (1 - 0.16 * p.roll * live * Math.max(0, Math.sin(t * 9 - i * 0.9)))) } : p.mitt; mitt(g, m, b, T, wet[CLOTH] >= 1 ? RICH : DRY); }));
    if (p.slam > 0.02) for (let i = 0; i < 8; i++) { const a = b + (i + 0.5) / 8 * TAU, r = 58 + 40 * (1 - p.slam), q = 44 * p.slam + 10; line(g, [[x + 22 * c + Math.cos(a) * r, y + 22 * d + Math.sin(a) * r * 0.8, 0.6], [x + 22 * c + Math.cos(a) * (r + q * 0.4), y + 22 * d + Math.sin(a) * (r + q * 0.4) * 0.8, 10 * p.slam + 1], [x + 22 * c + Math.cos(a) * (r + q), y + 22 * d + Math.sin(a) * (r + q) * 0.8, 0.5]], INK); }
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
    // ---- him, behind the wall
    if (home < HOME) { const [qx, qy] = elbowOf(p); paint(g, CLOTH, -60, hy, qx, qy, (T) => wool(g, [[hx * 0.6 - 76, hy + 116, 44], [lerp(hx * 0.6 - 76, qx, 0.6) - 8, lerp(hy + 116, qy, 0.6), 41], [qx, qy + smooth(0.38, HOME, home) * 74, 40]], T, { round: 1 })); }
    paint(g, CLOTH, hx - 80, hy + 40, hx + 90, hy + 190, (T) => at(g, hx * 0.6, hy, tilt * 0.3, 1, () => { N.body.draw(g, T.cloth, T.edge); N.body.within(g, () => N.bodySh.fill(g, INK)); N.shirt.draw(g, T.shirt, INK); at(g, 0, 84, clamp(-wag * 0.008, -0.3, 0.3), 1, () => { g.translate(0, -84); N.tie.fill(g, T.tie); N.tieLn.fill(g, T.tieLn); }); N.knit.fill(g, T.knit); }));
    if (free) paint(g, CLOTH, 60, -60, p.elbow[0], p.elbow[1], (T) => wool(g, [[hx * 0.5 + 74, Math.min(-20, hy + 116), 48], [p.elbow[0], p.elbow[1], 48]], T, {}));
    if (p.tuck >= 0.5) tuckedIn(g, t, hx * 0.6 + 4, hy - 24);
    head(() => {
      const jolt = Math.max(p.curl, lit * 0.8), flat = p.helm, flop = (x, y, o) => { const d = clamp((Math.abs(x) - 50) / 200), e = d * d, u = Math.sin(t * 1.5 + x * 0.01) * 5 * bob + Math.sin(t * 9 + x * 0.02) * 3 * p.quake * live; o[0] = x * (1 + 0.02 * jolt) + dx * e - da * 0.2 * e * (y / 100); o[1] = (y + (u - jolt * 26 + dy * 1.15 + da * (x > 0 ? 0.55 : -0.55)) * d) * (1 - 0.36 * flat) + 60 * flat; };
      at(g, 0, 62 * flat, 0, 1, () => paint(g, LOCKS, 0, -40, 0, -260, (T) => cowlick(g, t, N.late.whip(t, jolt), blow, N.late.lean(t, p.knock * 58 - dx * 1.1 - da * 0.6 - (p.y > 20 ? 6 : 0)), T)));
      N.stray.fill(g, INK, flop); N.hair.fill(g, INK, flop); paint(g, LOCKS, 0, 40, 0, -170, (T) => { if (T.sheen) N.sheen.fill(g, T.sheen, flop); N.shine.fill(g, T.shine, flop); });
      const drop = Math.max(0, p.mouth.open + s.talk * 9 - 8) * 0.9, jaw = (x, y, o) => { const k = smooth(34, 84, y); o[0] = x; o[1] = y + drop * k; }, blink = lit > 0 || p.still > 0.4 ? 0 : Math.max(F.blink(t, 4.4), p.flick, blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : null;
      paint(g, SKIN, -20, -70, 10, 100, (T) => {
        for (const d of [-1, 1]) at(g, d * 68, 4, Math.sin(t * 2.1) * 0.03 * d + clamp(dy * 0.006, -0.2, 0.2) * d, -d, () => { N.ear.draw(g, T.blush || T.skin, INK); N.earLn.fill(g, INK); }, 1);
        N.face.draw(g, T.skin, INK, jaw); N.face.within(g, () => { if (T.blush) N.blush.fill(g, T.blush, jaw); N.cheek.fill(g, INK, jaw); N.cheekFe.fill(g, INK, jaw); N.freckles.fill(g, INK); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 110 - 34, 0, 1, () => N.gloom.fill(g, INK)); }, jaw);
        N.fringe.fill(g, INK);
        for (const [i, x, f] of [[0, -31, 1], [1, 31, -1]]) owlEye(g, x, 0, f, { lid: p.helm > 0.5 ? 0 : lerp(p.lid[i], 1, blink) * (1 - lit), low: p.low[i] * (1 - lit), slant: p.slant[i], pupil: lerp(p.pupil, 0.16, lit), look: { x: lerp(look.x, i ? -1.15 : 1.15, p.cross), y: lerp(look.y, 0.9, p.cross) }, wince: p.wince * (1 - lit), glow, under: T.skin }, T);
        for (const [i, x, d] of [[0, -31, 1], [1, 31, -1]]) { const up = p.brow[i][0] + s.talk * 4 + clamp(dy * -0.16, -5, 5); eyebrow(g, x, d, up, p.brow[i][1], shut || i ? T.skin : INK, shut || i ? null : T.skin); }
        const m = { ...p.mouth }; m.open += s.talk * 14 * Math.abs(Math.sin(t * 12)) + lit * 6; mouthAt = 66 + m.top; const side = p.mouth.r < 0 && p.gloom < 0.5 ? 0 : 1; at(g, -2 * side, 66, 0, 1, () => { F.mouth(g, m, { ink: INK, teeth: T.skin, tongue: T.blush || T.skin }, { n: 6, gapAt: m.grit > 0.3 ? -1 : 2 }); if (m.open > 12 && m.tooth > 6 && m.grit < 0.6) braces(g, m); });
        if (!over && p.helm < 0.5) nose(g, na, nk, T);
      });
      if (p.nip > 0.02 && pinch <= 0 ? p.nip < 0.98 : pinch > 0) theEnd(g, t, na, nk, p.nip, wet[SHELF] > 0.5 ? RICH : DRY);
      paint(g, TOYS, -20, -140, 20, -60, (T) => at(g, 4 + dx * 0.05, -106 - 22 * p.helm, clamp(wag * 0.012, -0.5, 0.5) + Math.sin(t * 1.2) * 0.04, 1, () => { at(g, 0, 0, clamp(wag * 0.02, -0.7, 0.7), 1, () => { N.badge[2].draw(g, T.tail, INK); N.badge[3].draw(g, T.tail, INK); }); N.badge[0].draw(g, T.rose[0], INK); N.folds.fill(g, INK); N.badge[1].fill(g, lit > 0.3 ? s.glow || INK : T.rose[1]); letters(g, '1st', 0, 1, 19, -0.08, lit > 0.3 ? INK : T.rose[2]); }));
      if (p.helm > 0.02) paint(g, TOYS, 0, -90, 0, 130, (T) => helmet(g, p.helm, look, p.pupil, T));
      if (p.drip > 0.4 && p.helm < 0.5) { const u = (t / lerp(2.6, 1.5, p.drip)) % 1; if (u < 0.8) F.drop(g, -54 - Math.sin(u * 3) * 7, lerp(-42, 44, u * u * 1.3), 8.4 * smooth(0.4, 0.7, p.drip) * smooth(0, 0.1, u), 1.57, PAPER, INK); }
      if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.27) % 1; F.drop(g, d * (92 + u * 60), -10 - i * 7 - Math.sin(u * 2.6) * 26 + u * u * 60, 7.6 * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : Math.PI - 0.5 - u, PAPER, INK); }
      if (p.tome > 0.05) at(g, 0, -148 - 130 * (1 - p.tome) + 34, 0.1 + 0.6 * (1 - p.tome), 1.3, () => atlas(g, wet[SHELF] > 0.5 ? RICH : DRY));
    });
    if (free) bareArm(g, t, p);
    const drum = (i) => (p.drum > 0.5 && live ? Math.max(0, Math.sin(t * 13 - (3 - i) * 0.8)) * p.drum : i === 3 - (Math.floor(t * 1.3) % 9) ? 0.5 * live : 0), bare = (k) => paint(g, SKIN, 50, -90, 130, -60, (T) => fingers(g, 63, -72, 1, k, T, false, drum)), gloved = clamp((home - HOME) / (0.94 - HOME)) * (p.gone > 0.5 ? 0 : 1), white = (k) => paint(g, SKIN, -50, -90, -130, -60, (T) => fingers(g, -60, -72, -1, k, T, true, () => 0));
    if (hold >= 0.02 && hold < 0.5) bare(hold); if (gloved > 0.02 && gloved < 0.5) white(gloved);

    // ---- the wall goes in front of all of him, and his nose over the wall
    N.fort.forEach((f, i) => at(g, noise1(t * 30, i) * 3 * quake, noise1(t * 27, i + 9) * 3 * quake, 0, 1, () => { covers(g, i); f.draw(g); }));
    if (over) head(() => paint(g, SKIN, -20, -70, 10, 100, (T) => nose(g, na, nk, T)));
    if (p.dust > 0 && p.dust < 1) for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 6), r = 30 + 90 * outCubic(p.dust) * (0.7 + 0.3 * hash(i * 7)), q = (13 + 4 * hash(i * 3)) * (1 - p.dust); dot(g, Math.cos(a) * r * 1.3, -70 + Math.sin(a) * r * 0.42, q + 2.4, q + 2.4, INK); dot(g, Math.cos(a) * r * 1.3 - 1, -71 + Math.sin(a) * r * 0.42, q, q, PAPER); }
    if (BT.Doodles) { g.save(); g.beginPath(); g.rect(-400, -460, 800, 418); g.clip(); head(() => BT.Doodles.draw(g, t, { eyes: [[-31, 0, 24], [31, 0, 24]], mouth: [0, Math.min(mouthAt, (-70 - hy) / 1.02), 32], chin: [0, 90], brow: [2, -66, 46], top: [2, -96, 80, 58], k: 0.95, only: p.helm > 0.5 ? ['horns'] : undefined })); g.restore(); }
    if (hold >= 0.5) bare(hold); if (gloved >= 0.5) white(gloved);

    // ---- what stands on it
    const roll = N.late.toy(t, p.horse * -7 - p.bolt * 58 + quake * 3 * noise1(t * 20, 3)), sly = p.horse, gaze = clamp((s.look.x + 190) / 200, -1, 1); at(g, -196 + roll, -139, clamp(roll * 0.003, -0.14, 0.14), -0.92, () => { paint(g, TOYS, 60, -90, -60, 0, (T) => N.toys[T === DRY ? 0 : 1].draw(g)); dot(g, -46, -84, 6.6, 6.6, INK); dot(g, -46, -84, 4.8, 4.8, lit > 0.3 ? s.glow || PAPER : PAPER); dot(g, -46 + lerp(-gaze * 2.4, 2.6, sly), lerp(-82.4, -86, sly), 2.2, 2.2, INK); }, 0.92);       // look at it, and it looks at the ceiling
    const hop = tock(t, 0.36, (k) => (k & 1 ? 1 : -1), 0.08) * live * bob; for (const [x, k] of [[212, 1], [250, 0.96]]) at(g, x, -95 - Math.max(0, hop * (k < 1 ? -1 : 1)) * 4 - quake * 3 * Math.abs(noise1(t * 24, x)), hop * 0.06, k, () => paint(g, TOYS, -20, -80, 20, 0, (T) => N.tins[T === DRY ? 0 : 1].draw(g)));
    g.restore();
  }
  function studentHand(g, t, s) { reach(g, t, N.pose(s, t), s, s.calm ? 0 : 1); }
  /* somebody has to patrol the top of the page */
  function twist(g, t) {
    const h = Stage.view.pageH / 2, k = (t * 0.085) % 1, way = k < 0.5 ? 1 : -1, u = k < 0.5 ? k * 2 : 2 - k * 2, turn = clamp(Math.abs(Math.sin(k * TAU)) * 9), hop = tock(t, 0.3, (i) => (i & 1 ? 1 : -1), 0.07), x = lerp(66, 180, smooth(0.02, 0.98, u)), set = WAR ? W.lead : N.tins[wet[TOYS] > 0.5 ? 1 : 0];
    at(g, x, -h + 5 - Math.max(0, hop) * 3, hop * 0.08, 0.6 * way * Math.max(0.16, turn), () => set.draw(g), 0.6);
  }

  /* ================================================================ CAMPAIGN
     The tricolore is the sky. Everything under it is lead soldiers. */
  const SPLIT = [-118, 122];
  const wave = (t) => (x, y, o) => { o[0] = x + Math.sin(y * 0.013 - t * 1.5 + x * 0.004) * 17 + Math.sin(y * 0.031 - t * 2.3) * 5; o[1] = y + Math.sin(x * 0.014 - t * 1.7) * 9; };
  function flag(g, t) {
    const w = wave(t), q = [0, 0], edge = (x) => { for (let y = -470; y <= 40; y += 34) { w(x + (y + 200) * -0.07, y, q); g.lineTo(q[0], q[1]); } };
    g.fillStyle = C.hot; g.fillRect(-500, -500, 1000, 540);
    g.fillStyle = C.pale; g.beginPath(); g.moveTo(-500, -500); g.lineTo(100, -500); edge(SPLIT[1]); g.lineTo(-500, 60); g.fill();
    g.fillStyle = C.deep; g.beginPath(); g.moveTo(-500, -500); g.lineTo(-150, -500); edge(SPLIT[0]); g.lineTo(-500, 60); g.fill();
    W.folds.fill(g, C.ink, w); W.shine.fill(g, C.pale, w);
  }
  function onion(g, x, y, s, fill) {                                  // one tower of the Kremlin, about to be somebody's problem
    at(g, x, y, 0, s, () => { blot('-15,0! -14,-46! -20,-48! -21,-60! -12,-62! -11,-72 -23,-86 -21,-104 -8,-118 0,-140! 8,-118 21,-104 23,-86 11,-72 12,-62! 21,-60! 20,-48! 14,-46! 15,0!', { rough: 0.8 }).fill(g, fill); brush('0,-136,2.4 0,-160,2.4', { rough: 0.2 }).fill(g, fill); brush('-7,-152,2.4 7,-152,2.4', { rough: 0.2 }).fill(g, fill); });
  }
  function paintNight(g) {                                            // the day the plan stopped working
    seed(13100); g.fillStyle = C.hot; g.fillRect(-500, -520, 1000, 1400);
    for (const s of ['-520,-520! -520,-250! -440,-262 -400,-222! -350,-256 -306,-240! -262,-276 -240,-330 -196,-352! -170,-420 -100,-520!', '520,-520! 520,-236! 452,-250 410,-208! 352,-240 300,-226! 262,-262 236,-322 190,-344! 170,-420 90,-520!', '-90,-520! -60,-420 -20,-400! 10,-430 52,-410! 80,-460 96,-520!']) blot(s, { rough: 3 }).fill(g, C.ink);
    for (const s of ['-420,-300,2 -350,-330,12 -300,-306,8 -270,-350,2', '310,-290,2 350,-322,11 410,-296,7 450,-330,1', '-230,-400,1 -190,-430,8 -150,-420,2']) brush(s, { rough: 1.6 }).fill(g, C.hot);
    blot('-520,-60! -470,-150! -440,-110 -410,-190! -372,-120 -350,-140! -318,-210! -290,-130 -262,-150! -236,-196! -206,-110 -180,-138! -150,-90 -110,-112! -70,-70 0,-60 70,-74 108,-120! 146,-84 176,-150! 206,-110 236,-190! 268,-120 300,-140! 326,-216! 358,-130 390,-150! 420,-200! 460,-110 490,-140! 520,-60!', { rough: 2.4 }).fill(g, C.accent);
    for (const [x, y, k] of [[-352, -28, 1.05], [-300, -28, 0.8], [-404, -30, 0.78], [-214, -30, 0.74], [-176, -28, 0.52], [148, -30, 0.55], [196, -30, 0.86], [246, -28, 0.66], [318, -30, 1.12], [374, -28, 0.8], [424, -28, 0.9]]) onion(g, x, y, k, C.ink);
    g.fillStyle = C.ink; g.fillRect(-520, -36, 1040, 60); g.fillStyle = C.accent; for (const [x, y] of [[-352, -66], [-300, -54], [196, -58], [318, -70], [374, -50], [-214, -52]]) g.fillRect(x - 3, y, 6, 9);
  }
  function paintGround(g, v) {
    seed(13700); g.fillStyle = C.ink; g.fillRect(-500, 2, 1000, v.b + 20);
    blot('-520,-30! -430,-46 -330,-36 -250,-50 -170,-34 -90,-26 0,-22 90,-28 170,-38 260,-52 340,-38 430,-50 520,-32! 520,40! -520,40!', { rough: 2 }).fill(g, C.ink);
  }
  function leadSoldier(g) {                                           // 60 high, feet at 0,0
    blot('-9,0! -10,-14 -11,-30! -9,-44! -8,-62 0,-69 8,-62 9,-44! 11,-30! 10,-14 9,0!', { rough: 0.4 }).fill(g, C.ink); brush('12,-8,4.4 13,-40,4.4 13.5,-78,1.6', { rough: 0.2 }).fill(g, C.ink);
    form('-8,-30! 8,-30! 8,-14! -8,-14!', { w: [1, 2] }).draw(g, C.deep, C.ink); brush('-7,-30,3 7,-15,3', { rough: 0.2 }).fill(g, C.pale); brush('7,-30,3 -7,-15,3', { rough: 0.2 }).fill(g, C.pale); g.fillStyle = C.pale; g.fillRect(-6, -13, 5, 10); g.fillRect(1, -13, 5, 10);
    blot('-6,-41! 6,-41! 6,-32! -6,-32!').fill(g, C.pale); g.fillStyle = C.ink; g.fillRect(-4, -38, 2.4, 3); g.fillRect(2, -38, 2.4, 3); dot(g, 0, -50, 2.6, 2.6, C.hot);
    brush('13.5,-52,1.4 13.8,-76,1.4', { rough: 0.2 }).fill(g, C.pale);
  }
  function buildWar() {
    seed(13000); W = { sprites: [] };
    const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); W.sprites.push(s); return s; };
    W.folds = all(['-330,-470,4 -300,-330,26 -322,-190,12 -296,-60,2', '-226,-470,3 -204,-360,16 -214,-240,20 -196,-120,8 -206,-40,1', '-60,-470,2 -40,-380,14 -58,-290,6 -50,-230,1', '176,-470,3 196,-350,20 178,-230,9 190,-120,1', '262,-470,4 286,-330,30 262,-180,22 280,-40,3', '372,-470,3 392,-320,22 370,-170,14 384,-30,2'], brush, { rough: 2, dry: 0.12, step: 9 });
    W.shine = all(['-276,-440,1 -254,-330,7 -268,-200,3 -262,-140,.6', '232,-430,1 244,-320,6 230,-210,3 236,-150,.6', '340,-420,1 348,-300,8 336,-180,2'], brush, { rough: 1.2, step: 9 });
    W.lead = bake((g) => leadSoldier(g), [-18, -80, 20, 4]);
    W.cannon = bake((g) => {
      form('-46,-30! 22,-44 34,-34 30,-18! -40,-14!', { w: [2, 5], shade: 1.2 }).draw(g, C.accent, C.ink); blot('-46,-14! 34,-22! 32,-16! -40,-12!').fill(g, C.ink); brush('-46,-34,6 -44,-10,6', { rough: 0.3 }).fill(g, C.ink); brush('10,-20,9 62,2,7', { rough: 0.4 }).fill(g, C.ink);
      dot(g, 8, -14, 21, 21, C.ink); dot(g, 8, -14, 16, 16, C.hot); dot(g, 8, -14, 11, 11, C.ink); for (let i = 0; i < 4; i++) at(g, 8, -14, i * Math.PI / 4, 1, () => { g.fillStyle = C.hot; g.fillRect(-13, -1.7, 26, 3.4); }); dot(g, 8, -14, 4, 4, C.accent);
    }, [-60, -54, 72, 12]);
    const lump = ['-52,20! -66,0 -54,-26 -32,-30! -20,-50 18,-52 34,-30! 58,-28 70,0 54,22! 0,40', '-60,18! -72,-8 -52,-34 -24,-32! -10,-54 32,-48 42,-22! 70,-16 72,14 50,28! 0,44'].map((s, i) => puff(s, 13500 + i * 9));
    W.smoke = lump.map((l) => bake((g) => l.lump(g, C.pale, C.accent, C.ink, 1), [-84, -66, 86, 60]));
    W.tear = blot(F.star(15, 70, 112, 13044), { rough: 1 });
    W.sign = bake((g) => { brush('0,4,7 1,-58,6', { rough: 0.4 }).fill(g, C.ink); form('-46,-68! 34,-72! 50,-58! 36,-44! -46,-42!', { w: [2, 4.4] }).draw(g, C.pale, C.ink); g.fillStyle = C.ink; g.font = '20px Display'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ELBA', -4, -56); }, [-54, -80, 56, 8], { still: true });
    L.night = Stage.layer(paintNight); L.ground = Stage.layer(paintGround, 0);
  }
  /* a fire with hooked tongues that sits on a line, foot at x, y. w half width, h height, belly 1: it sits on nothing and is round below.
     The bits that come off are the best of it */
  function blaze(g, x, y, w, h, t, sd, lean = 0, belly = 0) {
    const n = w > 26 ? 5 : 3, tip = (i, k) => { const u = (i + 0.5) / n * 2 - 1, up = h * k * (1 - 0.5 * u * u) * (i % 2 ? 1 : 0.72) * (0.8 + 0.24 * Math.sin(t * 8.3 + i * 2.3 + sd)); return [x + u * w * k * 0.92 + lean * up + Math.sin(t * 5.6 + i * 1.7 + sd) * w * 0.2 * k, y - up]; };
    const pass = (k, col, pad) => {
      const l = x - w * k - pad, r = x + w * k + pad, step = (r - l) / n; g.beginPath(); g.moveTo(l, y + pad);
      for (let i = 0; i < n; i++) { const [tx, ty] = tip(i, k), a = l + step * i, b = a + step, dip = i === n - 1 ? 0 : (y - ty) * 0.24, up = y - ty + pad * 2.4, c = Math.sin(t * 5.6 + i * 1.7 + sd) > 0 ? 1 : -1; g.bezierCurveTo(a - step * 0.24, y - up * 0.4, tx - c * step * 0.5 - step * 0.1, y - up * 0.62, tx, ty - pad * 2.4); g.bezierCurveTo(tx + step * 0.12 - c * step * 0.16, y - up * 0.6, b + step * 0.3, y - up * 0.42, b, y - dip + (dip ? 0 : pad)); }
      if (belly) g.bezierCurveTo(r, y + (w * 1.1 * k + pad) * belly, l, y + (w * 1.1 * k + pad) * belly, l, y + pad); g.closePath(); g.fillStyle = col; g.fill();
    };
    pass(1, C.ink, 3.6); pass(1, C.hot, 0); pass(0.66, C.accent, 0); pass(0.32, C.pale, 0);
    if (h > 60) for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i * 0.5 + sd * 0.21) % 1, r = w * 0.17 * Math.sin(u * Math.PI), q = x + lean * h * (0.8 + u * 0.5) + (i ? 0.36 : -0.3) * w + Math.sin(u * 7 + sd) * w * 0.14; if (r > 1) { F.drop(g, q, y - h * (0.7 + 0.62 * u), r, 1.57 + Math.sin(u * 7) * 0.5, i ? C.accent : C.hot, C.ink); } }
  }
  function snow(g, t, n) {                                            // big wet Russian flakes
    g.fillStyle = C.pale; const w = Math.min(420, Stage.view.r + 40);
    for (let i = 0; i < n; i++) { const v = 60 + 50 * hash(i * 13), y = ((t * v + i * 97) % 470) - 430, x = hash(i * 71) * w + Math.sin(t * 1.3 + i) * 16 - y * 0.12, r = 3 + 2.6 * hash(i * 5); g.beginPath(); g.ellipse(x, y, r * 1.2, r, i, 0, TAU); g.fill(); }
  }
  function world(g, t, s) {
    WAR = true; const e = s.enraged; if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e < 1) flag(g, t);
    if (e >= 1) lay(g, L.night);
    else if (e > 0) {                                                  // the flag burns through from behind his head
      const k = e * e * 6.4, big = (q) => (x, y, o) => { o[0] = x * (k + q); o[1] = y * (k + q); };
      g.save(); g.translate(0, -200); W.tear.fill(g, C.ink, big(0.5)); W.tear.fill(g, C.accent, big(0.34)); W.tear.fill(g, C.hot, big(0.14)); W.tear.clip(g, big(0)); g.translate(0, 200); lay(g, L.night); g.restore();
    }
    if (e > 0.6) { for (const [x, y, w, h, sd] of [[-326, -30, 26, 150, 1], [-244, -30, 24, 118, 2], [170, -30, 24, 126, 3], [284, -30, 28, 158, 4], [-398, -30, 44, 116, 5], [404, -30, 46, 128, 6]]) blaze(g, x, y, w, h * smooth(0.6, 1, e), t, sd, 0.14); }
    else for (let i = 0; i < 3; i++) {                                 // a cannon somewhere, making a point
      const u = (t / 5.2 + i * 0.06) % 1, k = clamp(u * 7), z = 1 - smooth(0.4, 0.86, u); if (z <= 0) continue; at(g, -322 - i * 34 - u * 60, -86 - i * 24 - u * 70, u + i, (0.4 + 0.55 * outCubic(k)) * z, () => W.smoke[i % 2].draw(g));
    }
    lay(g, L.ground);
    army(g, t, s);
    if (e > 0.5) snow(g, t, 44);
  }
  /* they march in place. number four has not understood the exercise */
  function army(g, t, s) {
    const e = s.enraged, foot = s.calm ? 0 : 1;
    at(g, -292, -36, 0, 1.05, () => W.cannon.draw(g)); if (e < 0.5) at(g, 366, -30, 0.04, 0.9, () => W.sign.draw(g));
    for (const [x0, n, dir] of [[-388, 4, 1], [122, 9, 1]]) for (let i = 0; i < n; i++) {
      const odd = x0 > 0 && i === 3, step = tock(t + (odd ? 0.21 : 0) + i * 0.012, 0.42, (k) => (k & 1 ? 1 : -1) * (odd ? -1 : 1), 0.09), x = x0 + i * 27; if (Math.abs(x) > Stage.view.r + 20) continue;
      at(g, x, -26 + (i % 2) * 4 - Math.max(0, step) * 5 * foot, step * 0.09 * foot, odd ? -0.8 : 0.8, () => W.lead.draw(g), 0.8);
    }
  }

  /* ================================================================ HORSE
     side-on, facing left, 0,0 at its eye */
  function buildHorse() {
    seed(14000); H = {};
    H.head = form('6,-42 -16,-32 -38,-6 -60,24 -84,52 -100,68! -110,78 -112,92 -104,100 -88,98! -60,92 -34,86 -12,80 10,70 26,56! 40,90 46,150 50,230! 190,230! 176,130 140,34 104,-20 64,-48 30,-52', { w: [2.4, 7], shade: 0.9, rough: 0.9 });
    H.headSh = blot('70,-70! 44,-30 40,4 26,30 4,50 -22,62 -52,74 -80,84 -104,86! -100,110! 0,110! 30,80! 34,130 26,190 30,240! 210,240! 200,0!', { rough: 1.3 });
    H.headFe = feather('44,-24 38,6 24,32 2,50 -24,62 -54,74', { n: 16, len: [9, 26], w: 7, dir: -2.3 });
    H.jaw = form('-96,94! -96,108 -84,118 -64,114 -40,102 -14,90 6,78! -20,76 -60,86', { w: [2, 5.5], shade: 1.2, rough: 0.7 });
    H.jawSh = blot('-86,116! -60,104 -34,94 10,76! 10,130! -80,130!');
    H.gum = blot('-98,92! -60,88 -20,76 -4,84 -30,98 -66,112 -90,112!', { rough: 0.4 });
    H.ears = ['6,-40! -8,-62 -2,-92! 16,-70 24,-46!', '30,-46! 30,-72 48,-98! 54,-70 48,-42!'].map((s) => form(s, { w: [2, 5], shade: 0.9 }));
    H.earSh = ['10,-42! 4,-60 2,-82! 18,-66 24,-46!', '38,-44! 40,-68 48,-92! 60,-70 50,-40!'].map((s) => blot(s));
    H.mane = blot('4,-52! -10,-40 -30,-22 -38,-2! -22,-12 -16,-14! -20,4 -16,16! -2,-6 14,-22 30,-34! 60,-30 84,0 104,50! 98,18! 122,60 128,120! 124,80! 150,130 150,190! 150,140! 176,190 180,240! 240,240! 236,120 200,20 150,-40 90,-72 40,-74', { rough: 1.6 });
    H.maneLn = all(['60,-60,.6 110,-30,5 150,40,2', '90,-58,.6 160,0,6 196,90,2', '40,-62,.5 80,-36,3.6 106,6,1', '170,50,.6 200,120,6 206,200,2', '-2,-40,.4 -20,-24,2.6 -28,-8,.5'], brush, { rough: 0.8 });
    H.nostril = merge(blot('-104,78! -98,70 -88,74 -90,84 -98,88', { rough: 0.4 }), brush('-110,68,.5 -98,62,2.6 -84,64,.6'), brush('-96,60,.4 -80,52,2 -66,40,.5'));
    H.cheek = merge(brush('-30,40,.6 -8,44,3 10,30,3.4 18,8,.8'), brush('-22,-16,.5 -4,-22,3.4 16,-12,.6'), brush('-20,14,.5 -4,18,2.6 14,10,.5'));
    H.strap = [['26,-50,8 20,-20,9 22,20,9 12,72,8', '8,-46,7 -14,-34,8 -30,-14,7'], ['-52,12,8 -40,44,9 -34,88,8']].map((l) => all(l, brush, { rough: 0.4 }));
    H.strapHi = all(['26,-50,3 20,-20,3.6 22,20,3.6 12,72,3', '8,-46,2.6 -14,-34,3 -30,-14,2.6', '-52,12,3 -40,44,3.6 -34,88,3'], brush, { rough: 0.3 });
  }
  /* h: x y turn size, jaw 0..1, lid 0..1, ear -1 back .. 1 up, blank (its eye burns), look */
  function horse(g, t, h) {
    at(g, h.x, h.y, h.turn, h.size, () => {
      const sway = (x, y, o) => { const d = clamp((x - 20) / 160) + clamp((-y) / 90) * 0.2; o[0] = x + Math.sin(t * 1.9 + y * 0.03) * 7 * d; o[1] = y + Math.cos(t * 1.6 + x * 0.03) * 4 * d; };
      for (const i of [1, 0]) at(g, i ? 40 : 14, -44, -0.6 * Math.max(0, -h.ear) * -1 + Math.sin(t * 1.3 + i * 2) * 0.05 + (Math.sin(t * 0.9 + i) > 0.94 ? 0.3 : 0), 1, () => { g.translate(i ? -40 : -14, 44); H.ears[i].draw(g, C.pale, C.ink); H.earSh[i].fill(g, C.ink); });
      if (h.jaw > 0.02 || h.grin) H.gum.fill(g, C.ink);
      at(g, 4, 82, -0.42 * Math.max(h.jaw, (h.grin || 0) * 0.16), 1, () => { g.translate(-4, -82); H.jaw.draw(g, C.pale, C.ink); H.jaw.within(g, () => H.jawSh.fill(g, C.ink)); if (h.jaw > 0.1 || h.grin > 0.4) teeth(g, -92, 97, -40, 91, 5, -10); });
      H.head.draw(g, C.pale, C.ink); H.head.within(g, () => { H.headSh.fill(g, C.ink); H.headFe.fill(g, C.ink); });
      if (h.jaw > 0.1 || h.grin > 0.4) teeth(g, -101, 90, -38, 82, 6, h.grin > 0.4 ? 9 : 12);
      H.cheek.fill(g, C.ink); H.nostril.fill(g, C.ink);
      H.strap[0].fill(g, C.ink); H.strap[1].fill(g, C.ink); H.strapHi.fill(g, h.fire ? C.accent : C.hot); dot(g, 17, 46, 9, 9, C.ink); dot(g, 17, 46, 6, 6, C.accent); dot(g, -38, 60, 8, 8, C.ink); dot(g, -38, 60, 5, 5, C.accent);
      H.mane.fill(g, C.ink, sway); H.maneLn.fill(g, h.fire ? C.hot : C.deep, sway);
      F.ball(g, { x: -8, y: 0, r: 13, look: h.look, pupil: h.pupil || 0.5, top: h.lid, bot: 0.1, ang: 0.12, blank: h.blank }, { fill: h.blank ? C.accent : C.pale, hi: C.pale, ink: C.ink, vein: C.hot });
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
     of it, aim where it points, paw how the fingers stand, elbow. sabre: a hilt in it. glass: it holds the spyglass. hug: it holds the hot-water bottle.
       hat [x, y, turn] off its place      open the lids      flush how red      steam      puff the cheeks      toes on tiptoe      still the clockwork has stopped
       horse [x, y, turn, size], ear, doze its lid, chew, grin      over: the arm is drawn in front of the page      walk, white: see dying */
  const SALUTE = { f: [1, 1, 1, 0.98], th: 0.24, fan: 0.05 }, HEART = { f: [1, 1.03, 1, 0.98], th: 0.85, fan: 0.55 };
  const EMPEROR = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, hat: [0, 0, 0], open: [0.62, 0.56], slant: [0.5, 0.5], pupil: 0.24, lead: [0, 0, 0], cross: 0, brow: [[0, 0.5], [0, 0.5]],
      mouth: { w: 19, l: 8, r: 6, top: -3, open: 4, skew: 0, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 5 }, flush: 0, gloom: 0, steam: 0, puff: 0, sweat: 0, drip: 0, sniff: 0,
      tuck: 1, hand: [66, -74], elbow: [124, -58], aim: -3, paw: FIST, sabre: 0, glass: 0, bottle: 0, hug: 0, grip: 0, off: 0, over: 0, white: 0, walk: 0,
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
      mouth: { w: 28, l: 10, r: 7, top: -1, open: 14 + Math.sin(t * 29) * 2 * w, grit: 1, tooth: 6, lip: 5 }, tuck: 0, hand: [152 + Math.sin(t * 36) * 2 * w, -168], elbow: [152, -84], aim: -1.36, paw: SPREAD, bottle: 1, sweat: 1, grip: 1, doze: 0, ear: 0.4, chew: 0,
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
    /* so that is what is in the coat */
    dread: (mt, t) => { const w = Stage.calm ? 0 : 1; return {
      y: 4, x: Math.sin(t * 40) * 1.6 * w, turn: -0.05 + Math.sin(t * 36) * 0.01 * w, open: [1.35, 1.3], slant: [-0.6, -0.6], pupil: 0.1, brow: [[20, -0.75], [22, -0.8]], hat: [0, 4, -0.02], mouth: { w: 14, l: 8, r: 8, top: 0, open: 4, tooth: 0, lip: 5 },
      tuck: 0, hand: [96, -78], elbow: [150, -34], aim: -3, paw: FIST, hug: 1, sweat: 1, grip: 1, doze: 0, ear: 0.6, chew: 0,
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
      tuck: 0, hand: track(mt, [[0, [152, -192]], [0.22, [172, -230]], [0.27, [190, -150]], [0.32, [118, -60], 1], [0.75, [118, -64]], [1.05, [142, -152]]]), elbow: track(mt, [[0.2, [158, -100]], [0.32, [160, -104], 1], [1.05, [150, -92]]]), aim: track(mt, [[0, -1.47], [0.22, -0.72], [0.27, -2.2], [0.32, -3.87, 1], [0.75, -3.82], [1.05, -1.8]]), sabre: 1,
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
      tuck: 0, hand: [track(mt, [[0, 120], [0.24, 62]]), track(mt, [[0, -96], [0.24, -70]])], elbow: [142, -46], aim: -3.02, paw: HEART, grip: 1, still: smooth(0.25, 0.45, mt), doze: 0.05, ear: 1, chew: 0, grin: smooth(0.4, 0.55, mt),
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
        if (n % 2) { p.hat = [p.hat[0], p.hat[1] + 50 * h, p.hat[2]]; p.y += 5 * h; p.stare = h; p.doze = lerp(p.doze, 0.1, h); p.chew *= 1 - h; }                                                              // the hat comes down, and it is the hat that looks at you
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
  function buildNapoleon() {
    seed(15000); B = { pose: actor(EMPEROR, EMPEROR_MOVES, strut), look: F.gaze(260), sprites: [], late: { x: spring(1.5, 0.22), y: spring(1.8, 0.2), a: spring(1.6, 0.2), eyeX: spring(0.9, 0.8), eyeY: spring(0.9, 0.8), fringe: spring(2.6, 0.16), blade: spring(3.4, 0.18), horse: spring(0.9, 0.35), cheek: spring(4, 0.16) } };
    const fine = { rough: 0.5 };
    // ---- the hat
    const crest = '-336,46! -296,6 -250,-42 -200,-84 -140,-116 -72,-134 0,-141 74,-133 142,-114 202,-81 252,-39 298,10 338,50!', under = '286,26 232,6 168,-14 96,-28 0,-34 -96,-28 -170,-13 -234,8 -284,26';
    B.hatBack = form('-322,40! -276,-34 -216,-104 -134,-154 -46,-180 48,-181 138,-155 222,-104 282,-32 324,42! 0,-60', { w: [3, 6], shade: 1.4, rough: 1.4, step: 9 });
    B.hat = form(`${crest} ${under}`, { w: [3, 8], shade: 1.4, rough: 1.4, step: 9 });
    B.hatLit = merge(blot('-316,30! -262,-38 -204,-82 -138,-116 -66,-134! -92,-106 -138,-82 -184,-52 -222,-20 -246,10 -282,26!', { rough: 1.6, step: 9 }), blot('92,-134! 150,-112 210,-76 262,-32 306,14! 262,-10 214,-44 160,-78 120,-98!', { rough: 1.4, step: 9 })); B.liningLn = merge(...[-216, -186, -154, -122, -88, -54, 58, 92, 126, 158, 190].map((x) => brush(`${x},${-176 + x * x * 0.0014},.6 ${x * 0.97},${-140 + x * x * 0.0013},3.4`, { rough: 0.4, step: 12 })));
    B.hatFe = merge(feather('-250,10 -222,-20 -184,-52 -138,-82 -92,-106', { n: 26, len: [12, 40], w: 9, dir: 0.9 }), feather('124,-96 160,-76 214,-42 260,-8', { n: 14, len: [8, 24], w: 7, dir: 1.9 }));
    B.hatShine = thin(merge(bristles('-262,-18,8 -206,-62,22 -146,-92,14', { n: 7, w: 2.6 }), bristles('-226,-10,6 -186,-44,14 -140,-70,8', { n: 5, w: 2 }), bristles('178,-82,5 222,-54,10 256,-24,5', { n: 4, w: 1.8 })), 5);
    B.hatFold = all(['-30,-56,.6 -66,-80,4 -100,-110,1', '-34,-46,.6 -100,-58,5 -160,-84,1', '40,-56,.6 80,-78,4 108,-108,1', '44,-44,.6 110,-54,5 172,-78,1'], brush, { rough: 0.8, step: 10 });
    // braid: walk the crest and lay a gold rope along it
    const q = sample(pts(crest), false, 11), nn = normals(q, false), rope = q.map((p, i) => [p[0] - nn[i][0] * 9, p[1] - nn[i][1] * 9]).filter((p, i) => i > 0 && i < q.length - 1);
    const lace = (off, w) => rope.map((p, i) => `${(p[0] - nn[i + 1][0] * off).toFixed(1)},${(p[1] - nn[i + 1][1] * off).toFixed(1)},${w}`).join(' ');
    B.braidBk = brush(lace(0, 20), { rough: 0.8, step: 9 }); B.braid = brush(lace(0, 14), { rough: 0.6, step: 9 }); B.braidLn = merge(brush(lace(-3, 1.8), { rough: 0.4, step: 9 }), ...rope.filter((p, i) => i % 3 === 1).map((p, i) => blot(`${p[0] - 5},${p[1] + 2.5}! ${p[0]},${p[1] - 1} ${p[0] + 5},${p[1] + 2.5}! ${p[0]},${p[1] + 6}`, { rough: 0.2 })));
    B.loop = [brush('2,-86,24 1,-60,22 0,-34,20', { rough: 0.5 }), brush('2,-86,16 1,-60,15 0,-38,13', { rough: 0.4 }), brush('2,-86,3 1,-60,3 0,-38,3', { rough: 0.3 })];
    B.cockade = [form(pleats(15, 30, 37), { w: [2.4, 4.6], shade: 1.2, rough: 0.5, step: 3 }), blot(pleats(15, 21, 24), { rough: 0.4, step: 3 }), blot('-13,0 0,-13 13,0 0,13'), rays(15, 24, 31, 2.2)];
    // ---- the face
    B.face = form('-60,-60 -72,-20 -77,10 -72,34 -54,56 -26,69 2,72 28,69 56,55 73,32 77,8 72,-22 60,-60 0,-70', { w: [2, 5.5], shade: 0.7, rough: 0.6 });
    B.faceSh = blot('30,-80! 52,-46 58,-20 52,2 62,20 50,38 56,54 34,80! 110,90 110,-80!', { rough: 0.9 }); B.faceFe = feather('56,-44 58,-18 52,2 60,20 52,36', { n: 13, len: [7, 21], w: 5, dir: Math.PI + 0.2 });
    B.brim = blot('-90,-90! 90,-90! 88,-34! 70,-30 58,-40! 40,-32 22,-41! 4,-34 -16,-42! -36,-34 -56,-42! -70,-32 -88,-36!', { rough: 0.8 });
    B.gloom = blot('-100,-110! 100,-110! 96,20! 78,26 62,14! 44,24 30,13! 12,22 0,16! -14,24 -30,13! -46,24 -62,15! -80,26 -96,18!', { rough: 0.9 });
    B.side = merge(blot('-62,-54! -78,-38 -88,-12 -84,14 -76,34 -68,44! -70,22 -62,4 -66,-14 -56,-34!'), blot('62,-54! 78,-38 88,-12 84,14 76,34 68,46! 70,22 62,4 66,-14 56,-34!'));
    B.sideLn = all(['-66,-44,.5 -80,-16,2.2 -78,14,.5', '80,-20,.5 80,0,2 76,20,.5'], brush, fine);
    B.lock = merge(brush('10,-50,15 2,-34,12 -8,-24,8 -6,-15,5 4,-16,2.6 3,-21,.6', { rough: 0.3 }), brush('24,-50,9 20,-38,7 12,-30,3 8,-28,.6', { rough: 0.3 }), brush('-14,-52,8 -24,-40,6 -30,-34,.8', { rough: 0.3 }));
    B.nose = form('-8,-8 -11,12 -19,24 -22,35 -14,42 -3,40 3,45 10,40 20,40 23,31 18,22 11,10 8,-8 0,-12', { w: [1.2, 4.2], shade: 0.7, rough: 0.5 }); B.noseSh = blot('3,-14! 6,8 6,22 14,32 8,46! 40,50 30,-10!'); B.noseTip = blot('-30,60! -24,26 -10,22 0,26 6,40 4,60!'); B.nostril = merge(brush('-20,36,.5 -13,34,2.8 -8,39,.6'), brush('8,39,.6 13,34,2.8 19,36,.5'));
    B.ear = form('0,-14 -12,-18 -17,-4 -13,12 -3,18 4,8', { w: [2, 5], shade: 2.4 }); B.earLn = brush('-4,-8,.6 -11,-6,2.6 -8,6,.6', fine);
    B.jowl = merge(brush('-58,30,.6 -44,46,3 -30,50,.6'), brush('-44,18,.5 -34,30,2.6 -34,42,.6'), brush('44,18,.5 35,30,2.6 34,42,.6'));
    B.blush = merge(blot('-80,10! -58,8 -44,18 -40,32 -48,44 -80,50!', { rough: 0.7 }), blot('80,10! 58,8 44,18 40,32 48,44 80,50!', { rough: 0.7 })); B.blushFe = merge(feather('-52,12 -42,24 -46,42', { n: 7, len: [6, 15], w: 4, dir: 0.2 }), feather('52,12 42,24 46,42', { n: 7, len: [6, 15], w: 4, dir: Math.PI - 0.2 }));
    B.flush = blot('-120,0! -96,-9 -76,2! -58,-10 -40,2! -22,-8 -4,3! 16,-9 34,2! 54,-10 74,2! 96,-8 120,0! 120,330! -120,330!', { rough: 0.8, step: 8 });
    // ---- the rest of him, scene space
    B.coat = form('-58,-124! -82,-112 -90,-92 -84,-70 -92,-52! -60,-40 -30,-46 0,-48 30,-46 62,-40 94,-52! 84,-70 90,-92 82,-112 58,-124! 0,-116', { w: [2.4, 6], shade: 0.9, rough: 0.7 });
    B.coatSh = blot('44,-130! 56,-100 50,-70 60,-30! 110,-20! 110,-130!', { rough: 1 }); B.coatFe = feather('52,-112 54,-90 50,-66 56,-42', { n: 9, len: [7, 18], w: 5, dir: Math.PI });
    B.vest = form('-30,-122! -40,-94 -38,-66 -30,-48! 0,-42 30,-48! 40,-66 42,-94 32,-122!', { w: [1.4, 3] }); B.vestLn = all(['0,-112,.6 2,-80,2.4 0,-42,1', '-24,-60,.4 -12,-54,1.8 -2,-56,.4', '24,-58,.4 12,-52,1.8 4,-54,.4'], brush, fine);
    B.lapel = [form('-30,-124! -44,-122 -58,-100 -46,-68 -44,-50! -30,-48 -38,-72 -40,-96!', { w: [1.4, 3.4] }), form('32,-124! 46,-122 60,-100 48,-68 46,-50! 30,-48 38,-72 42,-96!', { w: [1.4, 3.4] })];
    B.sash = [form('-52,-120! -34,-124! 44,-54! 34,-38!', { w: [1.6, 3.6] }), brush('-42,-120,.6 0,-84,2.4 36,-46,.8', fine)];
    B.collar = form('-46,-128! -40,-106 -18,-98 0,-108! 18,-98 40,-106 46,-128!', { w: [1.6, 4] }); B.stock = blot('-30,-132! -16,-108 0,-100 16,-108 30,-132!');
    B.legs = form('-40,-64! -46,-43! -9,-42! 0,-54! 9,-42! 46,-43! 40,-64!', { w: [1.6, 4] }); B.boots = [-1, 1].map((d) => blot(d < 0 ? '-45,-46! -8,-45! -8,-31! -20,-28 -46,-28 -62,-30 -58,-37 -45,-40!' : '45,-46! 8,-45! 8,-31! 20,-28 46,-28 62,-30 58,-37 45,-40!'));
    B.pad = form('-40,-4 -30,-16 0,-21 30,-15 40,-3 26,8 0,11 -28,8', { w: [2, 5], shade: 1.2 }); B.padSh = blot('4,-24! 14,-10 6,14! 50,20 50,-20!');
    B.hair = blot('-72,-20! -76,-54 -58,-80! -66,-88! -40,-88 -30,-94! -34,-108! -14,-96 2,-98! 6,-114! 18,-98 38,-92! 54,-98! 54,-82 72,-58 76,-20!', { rough: 0.8 });
    B.rim = merge(bristles('-60,42,6 -40,60,12 -8,66,8', { n: 5, w: 2 }), bristles('-70,0,5 -70,20,9 -62,36,5', { n: 4, w: 1.8 }));
    B.bottle = form('-26,34! -30,0 -28,-28 -12,-40! 12,-40! 28,-28 30,0 26,34! 0,40', { w: [2.4, 6], shade: 0.8 }); B.bottleSh = blot('8,-50! 14,-20 10,10 16,50! 60,50! 60,-50!'); B.bottleLn = all(['-18,-20,.6 -20,4,3.4 -18,24,.6', '-8,-24,.6 -9,2,2.6 -8,26,.6'], brush, fine);
    // glove round a hilt
    B.fist = form('-23,-16! -18,-26 0,-30 18,-26 27,-12 27,12 19,25 0,28 -18,25 -26,14! -20,8 -27,2! -20,-4 -27,-10!', { w: [2, 5.5], shade: 0.8, rough: 0.4 }); B.fistSh = blot('10,-34! 16,-14 12,6 18,34! 50,30! 50,-34!'); B.fistLn = all(['-22,-8,.8 -6,-9,2.8 4,-6,.6', '-22,5,.8 -6,4,2.8 4,6,.6', '-20,17,.8 -6,16,2.4 2,17,.6', '-14,-22,.6 2,-18,3 14,-22,.6'], brush, fine);
    B.blade = form('-6,-22! 7,-22! 8,-80 0,-130 -20,-174 -46,-206! -34,-160 -20,-120 -9,-76', { w: [2, 5], shade: 0.4, rough: 0.5 }); B.bladeSh = blot('3,-24! 7,-24! 8,-80 0,-130 -20,-174 -46,-206! -22,-168 -5,-128 3,-80', { rough: 0.5 });
    B.guard = form('-26,-20! -24,-31 0,-34 26,-30! 34,-20 36,4 26,30! 20,26! 25,4 22,-14!', { w: [2, 4.6] });
    // the page hand: its back, the shadow on it, three darts, and the hem
    B.palm = form('-37,-36 -34,-58 -14,-79 14,-85! 40,-77 53,-54 49,-30 36,-14! 20,-20 11,-10! -2,-19 -14,-8! -26,-19 -34,-26!', { w: [2.4, 6], shade: 0.9, rough: 0.6 }); B.palmSh = blot('30,-100! 24,-76 33,-58 25,-42 30,-24 20,-10! 100,0! 100,-100!', { rough: 1 }); B.palmLn = all(['-24,-34,.6 -18,-52,4 -8,-66,.8', '-3,-32,.6 0,-52,4.4 5,-68,.8', '17,-33,.6 17,-50,3.6 18,-64,.8'], brush, fine); B.hem = form('-19,-71! -14,-101! 37,-105! 52,-76! 36,-78 14,-83 -6,-78!', { w: [2.2, 5], shade: 0.9, rough: 0.5 }); B.hemSh = blot('26,-120! 22,-100 30,-88 27,-60! 80,-60! 80,-120!', { rough: 0.8 });
    B.cuff = form('14,-32! 16,30! -14,38! -34,44! -36,-44! -14,-38!', { w: [2.6, 7], shade: 1.4, rough: 0.6 }); B.cuffSh = blot('30,8! -10,12 -40,10 -70,16! -70,70! 30,60!', { rough: 1 }); B.cuffRim = brush('-29,-41,10 -30,0,10 -28,41,10', { rough: 0.4 });
    B.ice = ['-7,0! 7,-1! 3,16 1,34! -2,18!', '-6,0! 8,0! 4,22 1,52! -3,24!'].map((s) => form(s, { w: [1.4, 3], shade: 0.3, rough: 0.5 }));
    B.atlas = F.sprite((g) => atlases(g), [-160, -36, 160, 44]); B.sprites.push(B.atlas);
  }
  function atlases(g) {
    seed(15600);
    const book = (x0, x1, y0, y1, fill, title, col) => { form(`${x0},${y0}! ${x1},${y0 + 1}! ${x1 + 2},${y1}! ${x0 - 1},${y1 - 1}!`, { w: [2, 4.6], shade: 1.2, rough: 0.7 }).draw(g, fill, C.ink); g.fillStyle = C.ink; g.fillRect(x1 - 26, y0, 9, y1 - y0); g.fillRect(x0 + 12, y0, 5, y1 - y0); g.fillStyle = col; g.font = '17px Display'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, (x0 + x1) / 2 - 6, (y0 + y1) / 2 + 1); };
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
      line(g, [[-Wd * 0.8, bot + 5, 0.6], [0, bot + 9.5, 2.6], [Wd * 0.7, bot + 5, 0.6]], o.bag || C.hot);
    }, 1);
  }
  /* brass segments from a to b, wa and wb wide. Lit from above, whichever way they point */
  function telescope(g, ax, ay, bx, by, wa, wb, n) {
    const a = Math.atan2(by - ay, bx - ax), l = Math.hypot(bx - ax, by - ay); if (l < 3) return;
    at(g, ax, ay, a, 1, () => {
      for (let i = 0; i < n; i++) {
        const x0 = l * i / n - (i ? 5 : 0), x1 = l * (i + 1) / n, w = lerp(wa, wb, i / Math.max(1, n - 1)), h = w / 2, s = x1 - x0;
        g.fillStyle = C.ink; g.fillRect(x0, -h - 2.6, s + 2.4, w + 6.6); g.fillRect(x1 - 13, -h - 5, 15.4, w + 11); g.fillStyle = C.accent; g.fillRect(x0 + (i ? 3 : 0), -h, Math.max(0, s - (i ? 16 : 13)), w * 0.68); g.fillRect(x1 - 9.6, -h - 2, 8.4, w * 0.8); g.fillStyle = C.pale; g.fillRect(x0 + 5, -h * 0.66, Math.max(0, s - 22), h * 0.24);
      }
    }, Math.cos(a) < 0 ? -1 : 1);
  }

  const HEAD = [0, -184], PAWS = { glove: C.pale, hem: C.pale, ink: C.ink };
  function boss(g, t, s) {
    const p = B.pose(s, t), live = s.calm ? 0 : 1, blow = s.hurt * s.hurt, e = s.enraged, dark = e > 0.5, go = live * (1 - p.still), D = B.late, idle = s.mood === 'idle';
    const x0 = HEAD[0] + p.x, y0 = HEAD[1] + p.y, seen = B.look(s, t, x0, y0), ex = D.eyeX(t, seen.x) * (1 - p.lead[2]) * go, ey = D.eyeY(t, seen.y) * (1 - p.lead[2]) * go, look = { x: lerp(seen.x, p.lead[0], p.lead[2]), y: lerp(seen.y, p.lead[1], p.lead[2]) };
    const hx = x0 + tock(t, 0.62, (i) => hash(i * 3) * 4) * go + ex * 5, hy = y0 - Math.abs(Math.sin(t * 2.5)) * 2.4 * go + 5 * blow - p.toes * 12 + ey * 2, tilt = p.turn + tock(t, 0.62, (i) => hash(i * 7) * 0.05) * go + ex * 0.03, body = p.y * 0.55 - p.toes * 11;
    const lag = (v, m) => clamp(v, -m, m) * live, dx = lag(D.x(t, hx + p.hat[0]) - hx - p.hat[0], 40), dy = lag(D.y(t, hy + p.hat[1]) - hy - p.hat[1], 46), da = lag(D.a(t, tilt + p.hat[2]) - tilt - p.hat[2], 0.3), wag = lag(D.fringe(t, body + hx * 0.4) - body - hx * 0.4, 16), free = p.tuck < 0.5 && p.off < 0.5, lens = [x0 + 71 + look.x * 24, y0 + 40 + look.y * 12];
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * live, 0);

    // ---- behind him
    if (e < 0.55) { const q = p.horse, chewing = p.chew * Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 0.8) > -0.2 ? 0.3 : 0); horse(g, t, { x: q[0] + e * 560, y: q[1] + Math.sin(t * 1.1) * 3 * go, turn: q[2] + Math.sin(t * 0.7) * 0.02 * go + p.grin * Math.sin(t * 19) * 0.018 * live, size: q[3], ear: p.ear, lid: p.doze, pupil: lerp(0.5, 0.3, Math.max(p.mutter, p.grin)), look: p.mutter > 0.5 || p.grin > 0.5 ? { x: -0.7, y: p.grin > 0.5 ? -0.2 : 0.5 } : look, jaw: p.mutter > 0.6 ? 0.16 + 0.16 * Math.sin(t * 17) * Math.sin(t * 5) : chewing * go, grin: p.grin }); }

    // ---- body
    if (free) upperArm(g, p, body);
    B.atlas.draw(g);
    const pace = p.walk * 11, step = Math.floor(pace), lift = Math.sin((pace % 1) * Math.PI) * (p.walk > 0 && p.walk < 1 ? 1 : 0), wx = -(step + smooth(0, 1, pace % 1)) * 46, wy = -5 * lift; g.save(); if (p.walk) g.translate(wx, wy);        // eleven short steps to Saint Helena
    B.boots.forEach((b, i) => { const d = i ? 1 : -1; if (p.walk) { const up = (step & 1) === i ? lift : 0; at(g, -10 * up, -15 * up, 0.24 * up, 1, () => b.fill(g, C.ink)); return; } const tap = i && idle ? Math.max(0, tock(t, 0.21, (k) => (k % 17 < 6 && k & 1 ? 1 : 0), 0.05)) * p.tap : 0; at(g, d * (i ? 40 - 16 * p.toes : 40), -28, d * (p.toes * 0.5 - tap * 0.24), 1, () => { g.translate(-d * 40, 28); b.fill(g, C.ink); }); });
    at(g, 0, -9 * p.toes, 0, 1, () => B.legs.draw(g, C.pale, C.ink));
    at(g, 0, body - 124, 0, 1, () => {
      g.translate(0, 124); B.coat.draw(g, C.deep, C.ink); B.coat.within(g, () => { B.coatSh.fill(g, C.ink); B.coatFe.fill(g, C.ink); });
      stub(g); B.vest.draw(g, C.pale, C.ink); B.vestLn.fill(g, C.ink); B.lapel.forEach((l) => l.draw(g, C.hot, C.ink)); B.sash[0].draw(g, C.hot, C.ink); B.sash[1].fill(g, C.ink);
      for (const [x, y] of [[-50, -102], [-46, -84], [-43, -66], [51, -102], [47, -84], [44, -66]]) { dot(g, x, y, 5, 5, C.ink); dot(g, x, y, 3.2, 3.2, C.accent); }
      if (p.bottle > 0.05) bottle(g, t, p.bottle); else if (p.tuck < 0.5) line(g, [[26, -98, 0.6], [31, -82, 5], [27, -62, 0.8]], C.ink);
      if (p.tuck >= 0.5) tucked(g, t, go);
      pads(g, t, wag);
      B.stock.fill(g, C.ink); B.collar.draw(g, C.hot, C.ink);
    }, 0.89);

    // ---- head
    const shake = p.flush > 0.8 && s.mood !== 'dying' ? noise1(t * 38, 3) * 2.4 * live : 0;
    if (p.steam > 0.05) for (const d of [-1, 1]) kettle(g, hx + d * 88, hy - 4, d, t + (d > 0 ? 0.31 : 0), p.steam, dark);
    at(g, hx + shake, hy, tilt, p.size * (1 - blow * 0.05), () => {
      const drop = Math.max(0, p.mouth.open + s.talk * 9 - 6) * 0.86, puff = Math.max(0, D.cheek(t, p.puff)), jaw = (x, y, o) => { const k = smooth(28, 70, y); o[0] = x * (1 + drop * 0.002 * k + puff * 0.62 * Math.exp(-Math.pow((y - 34) / 27, 2))) - ex * 0.8; o[1] = y + drop * k; };
      const red = Math.max(p.flush, e > 0.4 ? 1 : 0), dim = Math.max(p.gloom, dark ? 0.86 : 0), sn = p.sniff * Math.sin(t * 26) * live;
      if (p.hat[1] + dy < -8) B.hair.fill(g, C.ink);
      for (const d of [-1, 1]) at(g, d * 78, 2, clamp(dy * 0.008, -0.2, 0.2) * d, -d, () => { B.ear.draw(g, C.hot, C.ink); B.earLn.fill(g, C.ink); }, 1);
      B.face.draw(g, C.pale, C.ink, jaw);
      B.face.within(g, () => {
        B.blush.fill(g, C.hot); B.blushFe.fill(g, C.hot);
        if (red > 0.02) at(g, Math.sin(t * 1.4) * 4, lerp(120, -82, red) + drop * 0.6, 0, 1, () => B.flush.fill(g, C.hot));       // it climbs like a thermometer
        B.faceSh.fill(g, C.ink, jaw); B.faceFe.fill(g, C.ink, jaw); B.brim.fill(g, C.ink);
        if (dim > 0.02) at(g, 0, (dim - 1) * 90 - 30, 0, 1, () => B.gloom.fill(g, C.ink));
      }, jaw);
      B.jowl.fill(g, C.ink); if (dark) B.rim.fill(g, C.accent, jaw); B.side.fill(g, C.ink); B.sideLn.fill(g, dark ? C.accent : C.deep);
      const shut = p.still > 0.4 ? 0 : Math.max(s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : F.blink(t, 3.7), p.flick, blow > 0.5 && s.mood !== 'hurt' && s.mood !== 'dying' && s.mood !== 'crossed' ? 1 : 0), night = dim > 0.5;
      for (const [i, x, f] of [[0, -31, 1], [1, 31, -1]]) glare(g, x, -4, f, { open: p.open[i] * (1 - shut), slant: p.slant[i], pupil: lerp(p.pupil, 0.08, dark ? 0.8 : 0), look: { x: lerp(look.x, i ? -1 : 1, p.cross), y: lerp(look.y, 0.7, p.cross) }, fill: dark ? C.accent : C.pale, bag: night ? C.hot : null });
      for (const [i, x, d] of [[0, -31, 1], [1, 31, -1]]) { const b = p.brow[i], up = b[0] + s.talk * 3 + clamp(dy * -0.12, -4, 4), a = b[1]; line(g, [[x - d * 30, -23 - up - a * 8, 1.5], [x - d * 14, -31 - up - a * 5, 10], [x + d * 8, -23 - up + a * 9, 12], [x + d * 24, -14 - up + a * 14, 6]], night ? C.accent : C.ink); }
      at(g, sn * 1.4, 0, sn * 0.05 - ex * 0.05, 1, () => { B.nose.draw(g, red > 0.7 ? C.hot : C.pale, C.ink); B.nose.within(g, () => { B.noseTip.fill(g, C.hot); B.noseSh.fill(g, C.ink); }); B.nostril.fill(g, C.ink); if (red > 0.7) line(g, [[-6, 0, 0.6], [-9, 14, 3.6], [-15, 26, 0.8]], dark ? C.accent : C.pale); if (e > 0.75 && red > 0.7 && s.mood !== 'dying') at(g, 1, 43, 0, 0.6 * smooth(0.75, 1, e), () => B.ice[0].draw(g, C.pale, C.ink)); }, 1 - 0.05 * p.sniff);      // it is minus thirty
      const m = { ...p.mouth }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 13)) * (dark ? 0.35 : 1);
      g.save(); g.translate(0, 56); F.mouth(g, m, { ink: C.ink, teeth: C.pale, tongue: C.hot, throat: C.ink }, { n: 8 }); g.restore();
      line(g, [[-8, 67 + drop, 0.5], [0, 65 + drop, 2.6], [8, 67 + drop, 0.5]], C.ink);
      if (puff > 0.1) for (const d of [-1, 1]) { line(g, [[d * 22, 40, 0.8], [d * 27, 54, 4.4], [d * 21, 68, 0.8]], C.ink); if (puff > 0.4) line(g, [[d * (60 + 36 * puff), 14, 0.6], [d * (68 + 42 * puff), 30, 5], [d * (66 + 40 * puff), 46, 0.6]], dark ? C.accent : C.pale); }
      at(g, 6, -48, clamp(-dx * 0.012 - da * 1.4, -0.4, 0.4), 1, () => { g.translate(-6, 48); B.lock.fill(g, C.ink); });
      if (p.drip > 0.4) { const u = (t / lerp(2.6, 1.5, p.drip)) % 1; if (u < 0.8) F.drop(g, -56 - Math.sin(u * 3) * 9, lerp(-30, 52, u * u * 1.3), 7.6 * smooth(0.4, 0.7, p.drip) * smooth(0, 0.1, u), 1.57, C.pale, C.ink); }
      if (BT.Doodles && p.off < 0.5) BT.Doodles.draw(g, t, { eyes: [[-31, -4, 21], [31, -4, 21]], mouth: [0, 55 + m.top, Math.max(24, m.w)], chin: [0, 76 + drop], brow: [0, -38, 40], k: 0.9, only: FACE });
      if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.6 + i * 0.27) % 1; F.drop(g, d * (84 + u * 60), -14 - i * 7 - Math.sin(u * 2.6) * 26 + u * u * 60, 6.8 * p.sweat * (1 - u * 0.5), d > 0 ? 0.5 + u : Math.PI - 0.5 - u, C.pale, C.ink); }
      hat(g, t, p, look, e, live, dx, dy, da);
      if (BT.Doodles) at(g, p.hat[0] + dx * 0.4, p.hat[1] - 14 + dy * 0.4, p.hat[2] + da * 0.6, 1, () => { const y = 14 - p.hat[1]; BT.Doodles.draw(g, t, { eyes: [[0, y - 4, 21]], mouth: [0, y + 55, 20], chin: [0, y + 76], brow: [0, y - 38, 40], top: [2, -88, 50], k: 1.25, only: HAT, own: HATFUL }); });
    });

    g.restore();
    if (e >= 0.55) {                                                   // it has stopped asking his permission
      const k = outBack(clamp((e - 0.55) / 0.45)), up = B.late.horse(t, s.mood === 'attack' ? track(s.moodT, [[0, -40], [0.24, -72], [0.34, 34, 1], [0.8, 0]]) : s.mood === 'windup' ? -46 : s.mood === 'roar' ? -38 : s.mood === 'smug' || s.mood === 'rattled' ? -26 : 0), q = EMPEROR.idle.horse, lean = p.mutter;
      horse(g, t, { x: 196 + Math.sin(t * 0.9) * 4 - lean * 22, y: -236 + (1 - k) * 330 + Math.sin(t * 1.3) * 5 + up + p.y * 0.4, turn: -0.62 + Math.sin(t * 0.7) * 0.03 + lean * 0.16 + p.grin * Math.sin(t * 19) * 0.016 * live, size: 1.36, ear: -1, lid: 0.16, blank: lean < 0.3, look, pupil: 0.3, fire: true, grin: p.grin, jaw: Math.max(s.talk * (0.5 + 0.5 * Math.sin(t * 13)), s.mood === 'roar' || s.mood === 'attack' ? 0.9 : s.mood === 'windup' ? 0.35 : 0.08, lean * (0.25 + 0.2 * Math.sin(t * 17) * Math.sin(t * 5))) });
    }
    if (free && p.over < 0.5) limb(g, t, p, body, dark, lens, [hx + 2, hy + 92], look, [x0, y0]);
    if (p.white > 0.02) surrender(g, t, hx + 58 + wx, hy + 4 + wy, p.white);
    g.restore();
  }
  /* the rosette already looks like an eye. somebody noticed */
  const FACE = ['glasses', 'moustache', 'tooth', 'pox', 'cross'], HAT = ['horns'], HATFUL = { horns: [{ on: 'top', s: ['=-2.7,1.02,1! -2.35,1.72,.9! -1.95,.94,1! -1.5,1.7,.9! -1.05,.86,1! -.55,1.6,.9! 0,.84,1! .5,1.62,.9! 1,.86,1! 1.5,1.7,.9! 1.95,.94,1! 2.35,1.74,.9! 2.7,1.04,1! 0,.76,1 -2.74,1.02,1!', '-1.1,-.62,1.2 -.5,-1.14,2 .9,-.72,1.4', '2.9,.5,1 3.12,.9,1.4 2.84,1.22,1', '-2.9,.5,1 -3.12,.9,1.4 -2.84,1.22,1'], drip: [[0, 0.2, 18], [0, 0.62, 30], [1, 0.4, 0]] }] };
  const SHOULDER = [-100, -84];
  /* what is left of his sleeve: the arm was never long enough, so somebody built him a better one */
  function stub(g) { tube(g, [[-68, -104, 40], [-88, -94, 40], [-96, -87, 40]], C.deep, { w: [2.4, 5.5], ink: C.ink, blunt: 0.2, inside: sleeve(0.18, 5) }); at(g, -99, -85, 0.72, 1, () => { dot(g, 0, 0, 9, 22, C.ink); dot(g, 0.6, 0, 6, 18, C.accent); dot(g, 1.4, 0, 3.6, 14, C.ink); }); }
  function pads(g, t, wag) { for (const d of [-1, 1]) at(g, d * 80, -108, d * 0.12, 1, () => epaulette(g, t, d, wag)); }
  function epaulette(g, t, d, wag) {
    for (let i = -3; i <= 3; i++) { const x = i * 11, w = Math.sin(t * 2.5 + i * 0.6) * 2.4, u = wag * 0.7; line(g, [[x, 2, 10], [x + w + d * 1.5, 19 + u * 0.5, 9], [x + w * 1.6 + d * 2, 31 - Math.abs(i) * 1.4 + u, 7]], C.ink); line(g, [[x, 2, 5.4], [x + w + d * 1.5, 18 + u * 0.5, 5], [x + w * 1.6 + d * 2, 28 - Math.abs(i) * 1.4 + u, 3.4]], i > 1 ? C.ink : C.accent); }
    B.pad.draw(g, C.accent, C.ink); B.pad.within(g, () => B.padSh.fill(g, C.ink)); line(g, [[-26, -6, 0.6], [-6, -13, 3], [4, -13, 0.6]], C.pale);
  }
  const sleeve = (off, sd) => (c, q, u) => combed(c, q, u, off, C.ink, sd);
  /* two jets out of two ears. The hat keeps the rest in */
  function kettle(g, x, y, d, t, k, dark) {
    const puffs = []; for (let i = 0; i < 4; i++) { const u = (t * 1.7 + i / 4) % 1, r = (5 + 15 * u) * Math.min(1, k) * (1 - Math.pow(u, 5)); if (r > 1) puffs.push([x + d * (u * 78 * (0.6 + 0.4 * k)), y - u * u * 34 + noise1(t * 3 + i, i) * 4, r, i]); }
    const lumps = (pad, col, ox, oy, q) => { for (const [a, b, r, i] of puffs) for (let j = 0; j < 3; j++) { const z = j * 2.1 + i * 1.3 + t * 2 * d; dot(g, a + Math.cos(z) * r * 0.62 + ox * r, b + Math.sin(z) * r * 0.5 + oy * r, r * q + pad, r * q + pad, col); } };
    if (dark) { lumps(2.6, C.accent, 0.06, 0.12, 0.76); lumps(1, C.ink, 0, 0, 0.78); } else { lumps(3, C.ink, 0, 0, 0.78); lumps(0, C.accent, 0, 0, 0.78); lumps(0, C.pale, -0.16, -0.2, 0.66); } if (k > 0.3) for (const v of [-9, 9]) line(g, [[x - d * 2, y + v * 0.4, 0.6], [x + d * 13, y + v * 0.9 - 2, 3], [x + d * 30, y + v * 1.5 - 5, 0.6]], dark ? C.accent : C.ink);
  }
  /* the famous hand. it is warm in there */
  function tucked(g, t, go) {
    const w = Math.sin(t * 9) * 2.6 * (Math.sin(t * 0.9) > 0.1 ? 1 : 0) * go;
    tube(g, [[84, -100, 40], [120, -78, 40], [112, -58, 38], [78, -62, 36]], C.deep, { w: [2.4, 6], ink: C.ink, blunt: 0.2, inside: sleeve(0.24, 5) });
    tube(g, [[84, -62, 42], [62, -68, 41]], C.hot, { w: [2.4, 5], ink: C.ink, blunt: 0.15, round: 1, inside: sleeve(0.26, 7) }); dot(g, 76, -60, 4.6, 4.6, C.ink); dot(g, 76, -60, 3, 3, C.accent);
    tube(g, [[58, -69, 30], [40, -74 + w * 0.4, 33], [24, -77 + w, 30]], C.pale, { w: [1.8, 4.4], ink: C.ink, blunt: 0.5 });
    for (const k of [0, 1, 2]) line(g, [[44, -84 + k * 9, 0.5], [32, -86 + k * 9.4 + w * 0.6, 2.4], [22, -87 + k * 9.6 + w, 0.8]], C.ink);
    line(g, [[20, -108, 1.4], [27 + w * 0.5, -88, 6.5], [21 + w * 0.4, -66, 6], [27, -50, 1.4]], C.ink);
    for (const k of [0, 1, 2]) line(g, [[14, -84 + k * 10, 0.4], [4 + w, -83 + k * 10, 2.6], [-6 + w, -80 + k * 10, 0.4]], C.ink);
  }
  /* so that is what he keeps in there */
  function flask(g, t) {
    B.bottle.draw(g, C.hot, C.ink); B.bottle.within(g, () => B.bottleSh.fill(g, C.ink)); g.fillStyle = C.ink; g.fillRect(-11, -55, 22, 15); g.fillStyle = C.accent; g.fillRect(-8, -53, 16, 9); g.fillStyle = C.ink; for (const x of [-4, 0, 4]) g.fillRect(x - 0.8, -53, 1.6, 9);
  }
  function bottle(g, t, k) {
    at(g, 26, -70 - k * 22, 0.34 + Math.sin(t * 23) * 0.06, 0.4 + 0.72 * k, () => {
      flask(g, t); B.bottleLn.fill(g, C.pale); for (let i = 0; i < 3; i++) { const u = (t * 1.9 + i / 3) % 1; F.drop(g, (i - 1) * 16 * u, -58 - 74 * u + 70 * u * u, 6 * (1 - u * 0.4), -1.57 + (i - 1) * 0.4 * u, C.pale, C.ink); }
    });
  }
  /* a glove round a hilt. the blade points along aim */
  function sabre(g, x, y, aim, dark, t, out = 1) {                       // out: how much of the blade is out of the coat
    const bend = clamp(B.late.blade(t, aim) - aim, -0.5, 0.5), long = smooth(0.1, 0.95, out), flex = (a, b, o) => { if (b < -30) b = -30 + (b + 30) * long; const u = clamp((-b - 30) / 176), v = bend * u * u * 90; o[0] = a + v; o[1] = b + Math.abs(v) * 0.16; };
    at(g, x, y, aim + Math.PI / 2, 1.06, () => {
      if (dark && long > 0.9) for (const [i, v, z] of [[0, 60, 13], [1, 112, 15], [2, 164, 17]]) { const o = [0, 0]; flex(-1 - v * 0.0011 * v, -v, o); at(g, o[0], o[1], -aim - Math.PI / 2, 1, () => blaze(g, 0, 6, z * 0.86, z * 3.5, t, i * 2.4, 0.1, 1)); }      // the fire goes up, whichever way he waves it
      B.blade.draw(g, dark ? C.accent : C.pale, C.ink, flex); B.bladeSh.fill(g, C.ink, flex);
      B.guard.draw(g, C.accent, C.ink); B.fist.draw(g, C.pale, C.ink); B.fist.within(g, () => B.fistSh.fill(g, C.ink)); B.fistLn.fill(g, C.ink);
    });
  }
  /* His own arm, the short one, in one piece from the shoulder to whatever is in the hand */
  function upperArm(g, p, body) { const [ex, ey] = p.elbow, y = ey + body * 0.6; tube(g, [[82, -102 + body, 38], [lerp(84, ex, 0.66), lerp(-102 + body, y, 0.6) + 8, 41], [ex, y, 39]], C.deep, { w: [2.4, 5.5], ink: C.ink, inside: sleeve(0.2, 5) }); }
  function limb(g, t, p, body, dark, lens, lap, look, eye) {
    const far = Math.max(p.glass, p.hug), to = p.glass > 0.02 ? [lens[0] + 63, lens[1] + 5] : p.hug > 0.02 ? [lap[0] + 62, lap[1] + 6] : p.hand, k = 0.82, hx = lerp(p.hand[0], to[0], far), hy = lerp(p.hand[1], to[1], far), aim = lerp(p.aim, -3.05, far), ex = p.elbow[0], ey = p.elbow[1] + body * 0.6, back = p.sabre > 0.12 ? 20 : 31 * k, wx = hx - Math.cos(aim) * back, wy = hy - Math.sin(aim) * back;
    const sword = p.sabre > 0.12, a = sword ? Math.atan2(hy - ey, hx - ex) : Math.atan2(wy - ey, wx - ex), l = sword ? Math.hypot(hx - ex, hy - ey) - 22 : Math.hypot(wx - ex, wy - ey), c = Math.cos(a), d = Math.sin(a), q = Math.max(16, l), arm = () => {
      tube(g, [[ex, ey, 39], [ex + c * q * 0.62, ey + d * q * 0.62, 36]], C.deep, { w: [2.4, 5.5], ink: C.ink, round: 1, blunt: 0.2, inside: sleeve(0.2, 9) }); const u = Math.max(0.2, 1 - 38 / q); tube(g, [[ex + c * q * u, ey + d * q * u, 45], [ex + c * q, ey + d * q, 41]], C.hot, { w: [2.4, 5], ink: C.ink, blunt: 0.18, inside: sleeve(0.24, 7) }); const z = q - 13; dot(g, ex + c * z - d * 8, ey + d * z + c * 8, 4.6, 4.6, C.ink); dot(g, ex + c * z - d * 8, ey + d * z + c * 8, 3, 3, C.accent);
    };
    if (sword) { arm(); sabre(g, hx, hy, p.aim, dark, t, p.sabre); return; }
    at(g, hx, hy, aim, k, () => mitt(g, p.paw, aim, PAWS, PAWS, true)); arm(); const hold = (x, y, n) => at(g, x, y, Math.PI / 2, 0.84, () => fingers(g, 0, 0, 1, n, PAWS, true, () => 0));
    if (p.glass > 0.02) { spyglass(g, eye[0] + 31, eye[1] - 4, lens, look, p.glass); if (p.glass > 0.6) hold(lens[0] + 44, lens[1] - 19, p.glass); }
    if (p.hug > 0.02) { hugged(g, t, lap[0], lap[1], p.hug); if (p.hug > 0.6) hold(lap[0] + 51, lap[1] - 14, p.hug); }
  }
  /* and it has a name */
  function hugged(g, t, x, y, k) {
    at(g, x, y + (1 - k) * 80, 0.1 + Math.sin(t * 29) * 0.02, 1.65 * (0.5 + 0.5 * k), () => {
      flask(g, t); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-25, -14); g.lineTo(21, -17); g.lineTo(22, 7); g.lineTo(-24, 9); g.fill(); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-23, -12); g.lineTo(19, -15); g.lineTo(20, 5); g.lineTo(-22, 7); g.fill(); letters(g, 'maman', -5.4, -4, 10.4, -0.05, C.ink, 'Hand');
      for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2 + (d > 0 ? 0.25 : 0)) % 1, w = 3.4 * Math.sin(u * Math.PI), v = -58 - u * 34; line(g, [[d * 13 + Math.sin(u * 5) * 4, v, 0.5], [d * 15 + Math.sin(u * 5 + 1) * 5, v - 8, w], [d * 13 + Math.sin(u * 5 + 2) * 4, v - 17, 0.5]], C.ink); }      // it is still warm
    });
  }
  /* pointed straight at you, with far too much eye in it */
  function spyglass(g, x, y, lens, look, k) {
    const lx = lerp(x, lens[0], k), ly = lerp(y, lens[1], k), z = 0.5 + 0.5 * k;
    for (let i = 0; i <= 5; i++) { const u = i / 5, cx = lerp(x, lx, u), cy = lerp(y, ly, u), r = lerp(22, 52, u) * z; dot(g, cx, cy, r + 3.4, r + 3.4, C.ink); dot(g, cx, cy, r, r, i % 2 ? C.accent : C.hot); }
    at(g, lx, ly, 0, z, () => { dot(g, 0, 0, 45, 45, C.ink); dot(g, 0, 0, 41, 41, C.pale); const px = look.x * 15, py = look.y * 12; dot(g, px, py, 25, 25, C.deep); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(g, [[px + Math.cos(a) * 13, py + Math.sin(a) * 13, 0.6], [px + Math.cos(a) * 24, py + Math.sin(a) * 24, 2.8]], C.ink); } dot(g, px, py, 11, 11, C.ink); dot(g, px - 8, py - 10, 6, 5, C.pale, -0.5); line(g, [[-37, -18, 1.6], [0, -37, 13], [37, -16, 1.6]], C.ink); line(g, [[-46, 14, 0.6], [-36, 32, 3.6], [-18, 45, 0.6]], C.pale); });
  }
  function surrender(g, t, x, y, k) {
    at(g, x, y + (1 - k) * 90, 0.2 + Math.sin(t * 5) * 0.26 * k, 1.1, () => {
      brush('0,60,5 0,-78,4.4', { rough: 0.2, seed: 15901 }).fill(g, C.ink); const w = (u) => Math.sin(t * 9 - u * 0.08) * 6 * (u / 70);
      for (const [q, col] of [[3.4, C.ink], [0, C.pale]]) { g.beginPath(); g.moveTo(1 - q * 0.4, -80 - q); for (let u = 0; u <= 74; u += 12) g.lineTo(u + (u > 60 ? q : 0), -80 - q + w(u)); for (let u = 72; u >= 0; u -= 12) g.lineTo(u + (u > 60 ? q : 0), -34 + q + w(u + 10)); g.closePath(); g.fillStyle = col; g.fill(); }
      line(g, [[16, -72 + w(16), 0.6], [24, -56 + w(24), 3], [20, -38 + w(20), 0.6]], C.ink); line(g, [[44, -74 + w(44), 0.6], [50, -58 + w(50), 3], [46, -40 + w(46), 0.6]], C.ink);
    });
  }
  /* so vast it has opinions. the rosette watches you when he does not. dx, dy, da: how far it is behind him */
  function hat(g, t, p, look, e, live, dx, dy, da) {
    const dark = e > 0.5, calm = 1 - p.still;
    at(g, p.hat[0] + dx * 0.4, p.hat[1] - 14 + dy * 0.4, p.hat[2] + da * 0.6 + Math.sin(t * 1.9) * 0.008 * calm, 1, () => {
      // a hat this size bends: the ends come after the middle, and lie flat when it sits on the ground
      const breath = Math.sin(t * 2.5 - 0.5) * 7 * calm * live - Math.max(0, p.hat[1] - 30) * 0.85, flop = (x, y, o) => { const d = x * x / 102400; o[0] = x + dx * 0.5 * d; o[1] = y + (breath + dy * 1.5 + da * (x > 0 ? 150 : -150)) * d; }, lit = dark ? C.hot : C.deep;
      B.hatBack.draw(g, C.ink, C.ink, flop); B.liningLn.fill(g, lit, flop); B.hat.draw(g, C.ink, C.ink, flop);
      B.hatLit.fill(g, lit, flop); B.hatFe.fill(g, lit, flop); B.hatFold.fill(g, lit, flop);
      B.hatShine.fill(g, dark ? C.accent : C.pale, flop); B.braidBk.fill(g, C.ink, flop); B.braid.fill(g, C.accent, flop); B.braidLn.fill(g, C.ink, flop);
      B.loop[0].fill(g, C.ink); B.loop[1].fill(g, C.accent); B.loop[2].fill(g, C.ink);
      const wink = F.blink(t, 5.3, 1.7), stare = Math.max(p.stare, dark ? 1 : 0), ey = p.stare > 0.5 && p.stare > 0 ? { x: Math.sin(t * 1.7) * 0.8, y: 0.6 } : look;
      at(g, 2, -88, Math.sin(t * 0.6) * 0.06 + da, 1 + 0.12 * stare, () => {
        B.cockade[0].draw(g, C.hot, C.ink); B.cockade[3].fill(g, C.ink); B.cockade[1].fill(g, C.pale);
        at(g, ey.x * 7, ey.y * 6, 0, 1, () => { B.cockade[2].fill(g, C.deep); if (stare > 0.2) { dot(g, 0, 0, 2 + 2 * (1 - stare), 11 * stare, C.ink); } });
        if (stare > 0.2 && wink > 0.1) { g.fillStyle = C.hot; g.beginPath(); g.ellipse(0, -25 + 25 * wink, 27, 25 * wink, 0, 0, TAU); g.fill(); line(g, [[-24, -25 + 50 * wink, 1], [0, -22 + 50 * wink, 4], [24, -25 + 50 * wink, 1]], C.ink); }
      });
      dot(g, 0, -40, 7, 7, C.ink); dot(g, 0, -40, 4.6, 4.6, C.accent);
      if (e > 0.7) { const k = smooth(0.7, 1, e), o = [0, 0]; for (const [x, y, z, i] of [[-206, -2, 0.9, 0], [-176, -11, 1.1, 1], [-138, -20, 0.7, 0], [128, -22, 0.8, 0], [158, -16, 1.15, 1], [192, -6, 0.8, 0]]) { flop(x, y, o); at(g, o[0], o[1] - 3, -p.hat[2], z, () => B.ice[i].draw(g, C.pale, C.ink), z * k); } }      // and it freezes in the middle
      if (e > 0.3) for (const [x, y, w, h, sd] of [[-300, 40, 50, 150, 1], [300, 40, 50, 150, 4], [-226, -40, 46, 128, 2], [236, -34, 42, 116, 5]]) { const f = clamp((e - 0.3) * 2 - sd * 0.06), o = [0, 0]; if (f < 0.05) continue; flop(x, y, o); at(g, o[0], o[1], x < 0 ? -0.5 : 0.5, 1, () => blaze(g, 0, 16, w * (0.5 + 0.5 * f), h * f, t, sd, x < 0 ? 0.3 : -0.3)); }      // it burns from both ends
    });
  }

  /* during the change: a bicorne falls out of nowhere, folded flat, and opens with a snap */
  function morphBeat(g, t, p) {
    const u = (p - 0.18) / 0.15; if (u < 0 || u > 1) return;
    const fall = clamp(u / 0.3), open = clamp((u - 0.3) / 0.16), shut = clamp((u - 0.86) / 0.14), sx = lerp(0.1, 1, outBack(open)) * (1 - shut * 0.6), sy = (fall < 1 ? 1.25 : lerp(0.7, 1, outBack(open))) * (1 - shut);
    if (sy < 0.03) return;
    at(g, -4, lerp(-640, -250, inCubic(fall)) + shut * 90, fall < 1 ? u * 9 : Math.sin(u * 60) * 0.03 * (1 - open), sx * 0.92, () => {
      B.hatBack.draw(g, C.ink, C.ink); B.hat.draw(g, C.ink, C.ink); B.braidBk.fill(g, C.ink); B.braid.fill(g, C.accent); B.braidLn.fill(g, C.ink); B.loop[0].fill(g, C.ink); B.loop[1].fill(g, C.accent); at(g, 2, -88, 0, 1, () => { B.cockade[0].draw(g, C.hot, C.ink); B.cockade[3].fill(g, C.ink); B.cockade[1].fill(g, C.pale); B.cockade[2].fill(g, C.deep); });
    }, sy * 0.92);
    if (open > 0 && open < 1) for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI, r = 250 + 90 * open; line(g, [[Math.cos(a) * r, -240 + Math.sin(a) * r * 0.5, 0.6], [Math.cos(a) * (r + 26), -240 + Math.sin(a) * (r + 26) * 0.5, 9 * (1 - open)], [Math.cos(a) * (r + 60), -240 + Math.sin(a) * (r + 60) * 0.5, 0.6]], C.accent); }
  }

  /* The arm that conquered Europe: brass, two bends of it, folds away. lift folds it */
  function bossHand(g, t, s) {
    const p = B.pose(s, t), live = s.calm ? 0 : 1, up = smooth(0, 1, Math.max(s.lift || 0, p.off)), q = corner(66, -8), dark = s.enraged > 0.5, body = p.y * 0.5 - p.toes * 11; if (p.off < 0.97) {
      const sx = SHOULDER[0], sy = SHOULDER[1] + body * 0.9, bite = (s.hurt || 0) * 4 * live + p.grip * 3, x = lerp(q.x, sx - 48, up), y = lerp(q.y, sy + 2, up) - Math.sin(up * Math.PI) * 26, k = lerp(0.92, 0.56, up), wx = x + 24 * k, wy = y - 88 * k, tick = tock(t, 0.26, (i) => ((i % 14) < 8 ? (i & 1 ? 1 : -1) : 0), 0.07) * p.march * live * (1 - up);      // two fingers march on the spot
      const jx = lerp(sx, wx, 0.42) - 26 - 10 * up, jy = Math.min(sy, wy) - 46 - 16 * up + bite * 0.6;                   // the elbow. It is higher than he is
      telescope(g, sx + 6, sy - 4, jx, jy, 19, 23, 2); telescope(g, jx, jy, wx, wy + 8, 21, lerp(31, 26, up), 3); hinge(g, jx, jy, t, tick);
      glove(g, x, y + bite, k, [Math.max(0, tick), Math.max(0, -tick)], 1 - up, bite);
    }
    if (p.over > 0.5 && p.tuck < 0.5 && p.off < 0.5) limb(g, t, p, body, dark, [0, 0], [0, 0], { x: 0, y: 1 }, HEAD);
  }
  /* a wheel, a pin and a wing nut */
  function hinge(g, x, y, t, tick) { dot(g, x, y, 20, 20, C.ink); dot(g, x, y, 16, 16, C.accent); dot(g, x + 2, y + 2.4, 12, 12, C.ink); dot(g, x, y, 11.4, 11.4, C.accent); line(g, [[x - 11, y - 8, 0.8], [x - 5, y - 12.6, 2.8], [x + 3, y - 13, 0.8]], C.pale); at(g, x, y, 0.5 + tick * 0.5, 1, () => { dot(g, -6.4, 0, 6.6, 4.8, C.ink); dot(g, 6.4, 0, 6.6, 4.8, C.ink); dot(g, 0, 0, 4.4, 4.4, C.ink); dot(g, 0, 0, 2, 2, C.pale); }); }
  /* local 0,0 is on the page's edge under the knuckles. march lifts index and middle finger. The little finger is above this sort of thing */
  function glove(g, x, y, k, march, on, bite) {
    const o = { w: [2.2, 5.6], ink: C.ink, shade: 0.9, blunt: 1.1, inside: dusky(0, C.ink) };
    at(g, x, y, 0, k, () => {
      if (on > 0.6) for (const [a, b, r] of [[-22, 30, 12], [5, 40 - march[1] * 9, 13], [31, 35 - march[0] * 9, 12]]) dot(g, a, b + 5, r, 9, C.ink, 0.1);
      tube(g, [[-28, -36, 19], [-50, -45, 18.5], [-66, -62, 14.4]], C.pale, o); line(g, [[-52, -53, 0.5], [-55, -47, 2], [-53, -39, 0.5]], C.ink);
      const finger = (a, b, w, up, lean) => { tube(g, [[a, -24, w], [a + lean * 0.5, 8 - up * 10, w * 1.05], [a + lean, b - w * 0.45 - up * 15, w * 0.82]], C.pale, o); line(g, [[a + lean * 0.4 - w * 0.36, 8 - up * 10, 0.5], [a + lean * 0.4, 5 - up * 10, 2.4], [a + lean * 0.4 + w * 0.34, 8 - up * 10, 0.5]], C.ink); };
      finger(-19, 34, 21.5, 0, -4); finger(3, 44, 23, march[1], -1); finger(25, 39, 22, march[0], 4);
      B.palm.draw(g, C.pale, C.ink); B.palm.within(g, () => B.palmSh.fill(g, C.ink)); B.palmLn.fill(g, C.ink);
      tube(g, [[39, -50, 21], [57, -24, 22.5], [57, 3, 16.5]], C.pale, o); line(g, [[49, -21, 0.5], [57, -18, 2.2], [65, -21, 0.5]], C.ink);
      B.hem.draw(g, C.hot, C.ink); B.hem.within(g, () => { line(g, [[-24, -71, 6], [12, -85, 6.6], [58, -76, 6]], C.accent); line(g, [[-20, -78, 1.4], [12, -90.5, 1.8], [50, -83, 1.4]], C.ink); B.hemSh.fill(g, C.ink); }); dot(g, 2, -96, 4.4, 4.4, C.ink); dot(g, 2, -96, 2.8, 2.8, C.accent);
    });
  }

  /* ================================================================ CHARGE  (page space)
     telegraph: a horseshoe stamping round each square, open in the middle so what is there stays readable.
     attack: one horse per square, off his hat, over the edge and down. seconds from the start of the attack mood */
  const CHARGE = { dur: 1.3, leaves: 0.28, flight: 0.24, step: 0.09, hold: 0.16 };
  const landing = (i) => CHARGE.leaves + CHARGE.flight + i * CHARGE.step;
  function buildCharge() {
    seed(16000); Q = {};
    const U = '-19,44! -36,30 -46,4 -40,-24 -20,-42 0,-46 20,-42 40,-24 46,4 36,30 19,44! 15,31! 26,18 32,2 27,-18 14,-29 0,-32 -14,-29 -27,-18 -32,2 -26,18 -15,31!';
    Q.shoe = form(U, { w: [2.6, 5.6], shade: 0.9, rough: 0.6 }); Q.nails = merge(...[-2.5, -1.9, -1.3, 1.3 - Math.PI, 0.7, 0.1, -0.5, -3.1].filter((a, i) => i !== 3).map((a) => blot(`${Math.cos(a) * 39 - 3},${Math.sin(a) * 38 - 3}! ${Math.cos(a) * 39 + 3},${Math.sin(a) * 38 - 2}! ${Math.cos(a) * 39 + 2},${Math.sin(a) * 38 + 3}! ${Math.cos(a) * 39 - 3},${Math.sin(a) * 38 + 2}!`, { rough: 0.3 })));
    Q.shine = brush('-41,8,.8 -37,-20,4 -17,-37,1', { rough: 0.3 });
    // his horse, from in front, times as many as there are squares. Same white face, same mane, a hat of its own
    Q.chest = form('-40,-48! -55,-78 -50,-112 -32,-138 0,-150 32,-138 50,-112 55,-78 40,-48! 18,-32 0,-28 -18,-32', { w: [2, 3], rough: 1, step: 7 }); Q.rim = merge(bristles('-50,-70,6 -51,-102,12 -36,-128,6', { n: 5, w: 2.4 }), bristles('-34,-54,3 -22,-40,6 -6,-34,3', { n: 3, w: 1.8 }));
    Q.tail = brush('24,-96,20 48,-116,24 66,-146,20 66,-178,11 54,-200,.6', { rough: 1, step: 7 }); Q.mane = blot('-10,-70! -34,-66 -48,-44! -38,-46 -56,-16! -40,-26 -50,12! -32,-6 -34,26! -20,0 -16,-30! 0,-46 16,-30! 20,0 34,26! 32,-6 50,12! 40,-26 56,-16! 38,-46 48,-44! 34,-66 10,-70!', { rough: 1, step: 7 });
    Q.face = form('-19,-54! -27,-34 -24,-10 -18,12 -17,28 -22,40 -17,53 -7,58 0,56 7,58 17,53 22,40 17,28 18,12 24,-10 27,-34 19,-54! 0,-60', { w: [1.8, 4.4], shade: 0.8, rough: 0.6 }); Q.faceSh = merge(blot('8,-70! 10,-40 6,-14 11,8 8,28 14,44 6,70! 50,70 50,-70!', { rough: 1 }), feather('9,-44 6,-14 11,8 8,28', { n: 7, len: [6, 15], w: 4, dir: Math.PI + 0.2 }));
    Q.ear = form('-6,2! -10,-14 -4,-30! 5,-15 7,1!', { w: [1.6, 3.2], shade: 0.9 }); Q.fore = blot('-20,-74! 20,-74! 17,-46 8,-46! 7,-24 0,-6! -5,-26 -5,-44! -15,-38!', { rough: 0.7, step: 6 });
    Q.straps = all(['-23,8,4 0,13,7 22,8,4', '-27,-28,3 -20,-10,5 -20,8,4', '27,-28,3 20,-10,5 20,8,4'], brush, { rough: 0.4 }); Q.nose = merge(blot('-17,36! -12,31 -6,37 -8,45 -14,45!', { rough: 0.3 }), blot('17,36! 12,31 6,37 8,45 14,45!', { rough: 0.3 }));
    Q.hat = form('-60,-50! -46,-78 -20,-96 0,-100 20,-96 46,-78 60,-50! 30,-58 0,-61 -30,-58', { w: [2, 4], shade: 1.4 }); Q.lace = brush('-48,-65,4 -20,-87,5.4 0,-91,5.4 20,-87,5.4 48,-65,4', { rough: 0.3 });
  }
  /* 0,0 is where the hooves come down. up 1 in the air .. 0 landed, rear: hooves as high as they go, run: where it is in its gallop */
  function charger(g, size, up, rear, run, t, sd) {
    at(g, 0, 0, 0, size, () => {
      const wind = (x, y, o) => { const k = clamp((Math.abs(x) - 12) / 40); o[0] = x + Math.sin(t * 21 + y * 0.08 + sd) * 4 * k; o[1] = y - (10 * up + 4 * Math.sin(t * 17 + x * 0.1)) * k; }, lift = 16 * up + 12 * rear;
      at(g, 0, -lift, 0, 1, () => { Q.tail.fill(g, C.ink, wind); Q.chest.draw(g, C.ink, C.pale); Q.rim.fill(g, C.pale); line(g, [[-52, -84, 3], [-26, -58, 8], [0, -52, 9], [26, -58, 8], [52, -84, 3]], C.hot); dot(g, 0, -52, 8, 8, C.ink); dot(g, 0, -52, 5.4, 5.4, C.accent); });
      for (const d of [-1, 1]) {
        const q = up * (1 - rear) * Math.sin(run + (d > 0 ? Math.PI : 0)), kx = d * lerp(33, 44 + 4 * q, up), ky = lerp(-40, -74 - 16 * rear + 16 * q, up), hx = d * lerp(25, 30 + 8 * rear, up), hy = lerp(-10, -34 - 34 * rear + 24 * q, up);
        tube(g, [[d * 30, -84 - lift, 34], [kx, ky, 25], [hx, hy - 8, 19]], C.ink, { w: [1.6, 2.4], ink: C.pale, round: 1 }); line(g, [[d * 30 - 9, -76 - lift, 0.6], [kx - 8, ky - 2, 3.4], [hx - 7, hy - 14, 0.8]], C.pale);
        if (up > 0.2) { dot(g, hx, hy, 18, 16.5, C.ink); dot(g, hx, hy + 1, 14.6, 13, C.accent); dot(g, hx, hy + 3.4, 8.6, 8, C.ink); g.fillStyle = C.ink; g.fillRect(hx - 5, hy + 6, 10, 10); for (const a of [-2.7, -1.9, -1.2, -0.4]) dot(g, hx + Math.cos(a) * 11.6, hy + 1 + Math.sin(a) * 10.4, 1.3, 1.3, C.ink); }       // in the air one sees the iron
        else { g.beginPath(); g.moveTo(hx - 10, hy - 14); g.lineTo(hx + 10, hy - 14); g.lineTo(hx + 17, hy + 8); g.lineTo(hx - 17, hy + 8); g.closePath(); g.fillStyle = C.ink; g.fill(); line(g, [[hx - 17, hy + 6, 4], [hx, hy + 8, 6], [hx + 17, hy + 6, 4]], C.accent); line(g, [[hx - 9, hy - 8, 0.8], [hx - 11, hy + 1, 2.4]], C.pale); }
      }
      at(g, 0, -108 - lift * 0.9 + 16 * (1 - up), Math.sin(t * 13 + sd) * 0.05 - 0.05 * rear, 1.12, () => {
        Q.mane.fill(g, C.ink, wind); for (const d of [-1, 1]) at(g, d * 16, -54, d * (0.35 + 0.35 * up), d, () => Q.ear.draw(g, C.pale, C.ink), 1);
        Q.face.draw(g, C.pale, C.ink); Q.face.within(g, () => Q.faceSh.fill(g, C.ink)); Q.straps.fill(g, C.hot); Q.fore.fill(g, C.ink);
        for (const d of [-1, 1]) { dot(g, d * 17, -20, 8.4, 9.4, C.ink); dot(g, d * 17, -20, 6, 7, C.accent); dot(g, d * 16, -17, 2.4, 3, C.ink); line(g, [[d * 28, -33, 1], [d * 17, -31, 5], [d * 7, -21, 3]], d > 0 ? C.pale : C.ink); }
        const open = 10 * (1 - up) + 6 * rear; Q.nose.fill(g, C.ink); dot(g, 0, 54 + open * 0.4, 13, 3 + open, C.ink); if (open > 3) for (let i = -2; i <= 2; i++) { g.fillStyle = C.pale; g.fillRect(i * 4.4 - 1.8, 52, 3.6, 4 + open * 0.3); }
        Q.hat.draw(g, C.ink, C.pale); Q.lace.fill(g, C.accent); dot(g, 0, -80, 6.4, 6.4, C.hot); dot(g, 0, -80, 4, 4, C.pale); dot(g, 0, -80, 1.8, 1.8, C.deep);
      });
    });
  }
  function shoe(g, x, y, k, rot, fill, dirt) { at(g, x, y, rot, k, () => { Q.shoe.draw(g, fill, C.ink); if (dirt) Q.nails.fill(g, C.ink); if (fill === C.accent) Q.shine.fill(g, C.pale); }); }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, h = Stage.view.pageH / 2;
    a.cells.forEach((c, i) => {
      const z = c.size, every = near ? 0.5 : 1.1, u = ((t + i * every / 3) % every) / every, hit = u < 0.16 ? 1 - Math.pow(u / 0.16, 2) : u > 0.7 ? (u - 0.7) / 0.3 : 0, k = z / 100 * (near ? 1.02 : 0.94) * (1 + 0.16 * hit), beat = Math.floor((t + i * every / 3) / every);
      if (near) { const d = clamp(u / 0.4); if (u > 0.1 && d < 1) for (let j = 0; j < 5; j++) { const b = Math.PI * (0.1 + 0.8 * j / 4), r = z * (0.5 + 0.14 * d); line(g, [[c.x + Math.cos(b) * r, c.y + Math.sin(b) * r, 0.5], [c.x + Math.cos(b) * (r + z * 0.07), c.y + Math.sin(b) * (r + z * 0.07), 4 * (1 - d)], [c.x + Math.cos(b) * (r + z * 0.13), c.y + Math.sin(b) * (r + z * 0.13), 0.5]], C.ink); } }
      shoe(g, c.x, c.y - hit * z * 0.05, k, (beat % 2 ? 1 : -1) * 0.07, near && beat % 2 ? C.hot : C.accent, true);
      // somebody is already on the way: prints walk down from the edge
      if (near && i === a.cells.length >> 1) for (let j = 0; j < 4; j++) { const q = (t * 1.6 + i * 0.7) % 7, on = q - j; if (on < 0 || on > 3.4) continue; const v = (j + 0.6) / 4.6, x = lerp(lerp(0, c.x, 0.55), c.x, v) + (j % 2 ? 8 : -8), y = lerp(-h + 6, c.y - z * 0.5, v); if (y < c.y - z * 0.45) at(g, x, y, Math.PI + 0.1 * (j % 2 ? 1 : -1), 0.15 * (1 - clamp(on - 2.6)), () => Q.shoe.out.fill(g, C.ink)); }
    });
  }
  const attack = {
    dur: CHARGE.dur, hit: landing(0) / CHARGE.dur,
    draw(g, p, a) {
      const t = p * CHARGE.dur, n = a.cells.length, h = Stage.view.pageH / 2; if (!n) return;
      const cells = a.cells.slice().sort((x, y) => x.y - y.y || x.x - y.x), end = Math.min(CHARGE.dur - 0.24, landing(n - 1) + CHARGE.hold);
      cells.forEach((c, i) => { if (t < landing(i)) { const k = clamp(t / CHARGE.leaves); shoe(g, c.x, c.y, c.size / 100 * lerp(1.5, 0.96, k * k), Math.sin(t * 40 + i) * 0.08 * k, k > 0.7 ? C.hot : C.accent, true); } });
      cells.forEach((c, i) => {                                         // the squares first, the horses over all of them
        const u = t - landing(i); if (u < 0) return; const z = c.size, sd = a.seed * 13 + i * 97, die = clamp((t - end) / 0.2), pop = u < 0.05 ? lerp(0.4, 1.2, u / 0.05) : lerp(1.2, 1, clamp((u - 0.05) / 0.16));
        if (die < 1) { const q = pop * (1 - die * die); for (let j = 0; j < 6; j++) gash(g, c.x, c.y + z * 0.1, (j + 0.5) / 6 * TAU + hash(sd + j) * 0.4, z * (0.9 + 0.3 * hash(sd + j * 3)) * q, z * 0.11 * (1 - die), C.ink, sd + j); spiky(g, c.x, c.y + z * 0.08, z * 0.74 * q, C.ink, sd, 11); spiky(g, c.x, c.y + z * 0.08, z * 0.62 * q, C.hot, sd, 11); spiky(g, c.x, c.y + z * 0.08, z * 0.38 * q, C.accent, sd + 5, 9); }
        const fade = clamp((t - CHARGE.dur + 0.2) / 0.18); shoe(g, c.x, c.y, z / 100 * 0.9 * (1 - fade), 0.05, C.hot, true);
      });
      cells.forEach((c, i) => {                                         // over the hat, down his front, hang there for two frames, and then all at once
        const go = CHARGE.leaves + i * CHARGE.step, u = t - go, z = c.size; if (u < 0) return;
        const k = clamp(u / CHARGE.flight), sit = t - landing(i), die = clamp((t - end - i * 0.02) / 0.13), run = clamp(k / 0.68), fall = clamp((k - 0.88) / 0.12), rear = smooth(0.6, 0.76, k) * (1 - fall), foot = c.y + z * 0.32, air = c.y - z * 0.72, y = lerp(lerp(-h - 96, air, run * run * (3 - 2 * run)) - Math.sin(run * Math.PI) * 46, foot, fall * fall), x = lerp(a.from.x * 0.3 + (i - (n - 1) / 2) * 30, c.x, outCubic(run)), big = z / 90 * lerp(0.46, 1.2, Math.pow(run, 1.3)) * (1 - 0.06 * fall);
        if (die >= 1) return; const hit = sit > 0 ? Math.exp(-sit * 26) : 0, sx = 1 + 0.26 * hit + 0.5 * die * die, sy = (1 - 0.28 * hit) * (1 - die * die) * (k < 1 ? 1 + 0.3 * fall : 1);
        if (k > 0.3 && k < 1) for (let j = -2; j <= 2; j++) line(g, [[x + j * 26 * big, y - (190 + 60 * fall) * big, 0.6], [x + j * 24 * big, y - 130 * big, (5 + 7 * fall) * big], [x + j * 19 * big, y - 50 * big, 0.6]], C.ink);
        at(g, x, y, k < 1 ? (c.x - x) * -0.002 : 0, sx, () => charger(g, big, 1 - smooth(0.4, 1, fall), rear, t * 34 + i * 2, t, i * 5), Math.max(0.02, sy));
        if (sit > 0) { for (const d of [-1, 1]) for (let j = 0; j < 3; j++) { const v = clamp(sit / 0.42 - j * 0.06), q = z * (0.25 - j * 0.04) * Math.sin(Math.min(1, v * 1.5 + 0.12) * Math.PI) * (1 - die); if (q < 1) continue; const px = c.x + d * z * (0.42 + 0.5 * outCubic(v) + j * 0.1), py = foot - z * 0.06 * j - v * z * 0.1; dot(g, px, py, q + 2.6, q * 0.84 + 2.6, C.ink); dot(g, px - q * 0.1, py - q * 0.14, q * 0.86, q * 0.68, C.pale); } clods(g, c, sit, a.seed + i * 31); }       // dust goes off to both sides
      });
    },
  };
  function spiky(g, x, y, r, color, sd, n) { if (r < 1) return; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i + 0.4 * hash(i * 5 + sd)) / (n * 2) * TAU, q = i % 2 ? r * 0.56 : r * (1 + 0.28 * hash(i * 11 + sd)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = color; g.fill(); }
  function gash(g, x, y, a, l, w, color, sd) { const c = Math.cos(a), d = Math.sin(a), P = [0, 0.35, 0.7, 1].map((u, i) => [u * l, i && i < 3 ? hash(sd * 5 + i) * l * 0.12 : 0, w * (1 - u)]); g.beginPath(); for (const q of P) g.lineTo(x + c * q[0] - d * (q[1] + q[2]), y + d * q[0] + c * (q[1] + q[2])); for (const q of P.reverse()) g.lineTo(x + c * q[0] - d * (q[1] - q[2]), y + d * q[0] + c * (q[1] - q[2])); g.fillStyle = color; g.fill(); }
  /* bits of turf and paper */
  function clods(g, c, u, sd) {
    const Z = rnd(sd + 1);
    for (let i = 0; i < 11; i++) { const b = -Math.PI * Z.range(0.08, 0.92), v = Z.range(200, 520), life = Z.range(0.3, 0.6), r = Z.range(4, 11) * (1 - u / life), col = [C.ink, C.accent, C.ink, PAPER, C.hot][i % 5]; if (r <= 0.5) continue; const x = c.x + Math.cos(b) * v * u, y = c.y + c.size * 0.2 + Math.sin(b) * v * u + 900 * u * u, q = b + u * 11; g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(x + Math.cos(q + k * 1.6) * r * (k & 1 ? 0.8 : 1.4), y + Math.sin(q + k * 1.6) * r * (k & 1 ? 0.8 : 1.4)); g.closePath(); if (col === PAPER) { g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke(); } g.fillStyle = col; g.fill(); }
  }

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildNorm(); buildWar(); buildHorse(); buildNapoleon(); buildCharge(); for (const k in L) L[k].paint(); [...N.sprites, ...W.sprites, ...B.sprites].forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...N.sprites, ...W.sprites, ...B.sprites].forEach((s) => s.free()); R = N = W = H = B = Q = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.history = { palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, twist, morphBeat };
})(window.BT = window.BT || {});

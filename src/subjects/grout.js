/* TIC TAC GO: Detention. Mr. Grout, the janitor. He has cleaned up after everybody for thirty-one years and says nothing about it, slowly.

     YARN     one string of a mop. The mop is made of it, what he wears on his head is the other half of that mop, and his eyebrows are what was left over
     HANGING  weights on strings: everything on him arrives late
     ROOM     tiles. In the basement (run.deep) the door he guards as well
     MAN      poses, then parts, then draw. He stoops, and his arms come out of his shoulders like everybody else's
     SIGN     the only one of the two who talks. One word
     MOP      the only one who understands him
   Two hands, always: his right one never lets go of the mop, his left one leans on the sign unless it has something better to do.
   No metamorphosis and no boss: in Detention he is ink on bone until the last blow, down in the basement he is in colour (POT). From half health on (s.enraged) he stops keeping it in: it runs out of him at the top, and he drowns.
   He has spent thirty-one years under sinks: skin like the end of a finger after a bath, and the pale teal of his own gloves. No hair. That is a mop. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, rnd, noise1, seed, merge, form, blot, brush, sample, normals, area, hatch } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, mix, lay, corner, hash } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#0c1216', deep: '#35606e', hot: '#c9a227', accent: '#8fd0c7', pale: '#e9efe6' }, INK = '#14100f', BONE = '#f3ecdc';
  /* Two pots of paint. In Detention he is ink on bone like everybody else there, and his colours come back with the last blow (s.flood). Down in the basement he is one of the three who have theirs from the start: there only `full` is used.
     C is the pot the brush is in right now. What is painted ahead and kept says with dyed() which of them it is. lamp, lit, tile, far, hole: the wall, from the light outwards. T: what stands about in the dark (BT.Basement) */
  const POT = {
    bare: { ink: INK, deep: INK, hot: BONE, accent: BONE, pale: BONE, cloth: BONE, foam: BONE, wave: INK, water: INK, lamp: BONE, lit: BONE, tile: BONE, far: '#2b2421', hole: '#1e1815', T: { ink: INK, body: '#1e1815', rim: '#85786a', pale: '#b3a792', word: INK, glow: '#85786a' } },
    dusk: { lamp: PALETTE.hot, lit: PALETTE.hot },       // ink on bone, and only the lamp is yellow
    full: Object.assign({ cloth: '#5f959b', foam: PALETTE.pale, wave: PALETTE.accent, water: PALETTE.deep, lamp: PALETTE.hot, lit: '#4d8190', tile: PALETTE.deep, far: '#1e3a45', hole: '#14252d', T: { ink: PALETTE.ink, body: '#14252d', rim: '#4d8190', pale: '#7fb5ae', word: PALETTE.ink, glow: PALETTE.hot } }, PALETTE),
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const word = (g, str, x, y, size, turn, color, font = 'Thick') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, q, c) => { g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fillStyle = c; g.fill(); };

  let R = null, G = null, L = null;                                    // the room, the man, the layers
  /* everything about him that has a colour, dry and drowned, once out of every pot. K is the one he has on. Without colour the cotton is white as long as it is dry, and black when it is not */
  const WEAR = (() => {
    const P = PALETTE, dry = { fill: P.pale, cold: P.accent, ink: P.ink }, soaked = { fill: P.accent, cold: P.pale, ink: P.ink }, rubber = { fill: P.accent, ink: P.ink, hi: P.pale }, mono = { fill: BONE, ink: INK, hi: INK }, face = { fill: BONE, ink: INK, lid: INK, wet: BONE, white: BONE, fold: INK, prune: INK, tongue: INK, teeth: BONE, odd: INK };
    return { bare: { dry: { skin: face, yarn: { fill: BONE, cold: INK, ink: INK }, rubber: mono, clamp: INK }, wet: { wet: true, skin: face, yarn: { fill: INK, cold: BONE, ink: INK }, rubber: mono, clamp: INK } },
      full: { dry: { skin: { fill: P.accent, ink: P.ink, lid: P.deep, wet: P.deep, white: P.pale, fold: P.ink, prune: P.deep, tongue: P.deep, teeth: P.pale, odd: P.deep }, yarn: dry, rubber, clamp: P.deep }, wet: { wet: true, skin: { fill: P.pale, ink: P.ink, lid: P.deep, wet: P.accent, white: P.pale, fold: P.ink, prune: P.accent, tongue: P.deep, teeth: P.pale, odd: P.deep }, yarn: soaked, rubber, clamp: P.deep } } };
  })();
  const wear = (s) => { K = WEAR[pot][s.enraged > 0.5 ? 'wet' : 'dry']; };
  let K = WEAR.bare.dry;

  /* ================================================================ YARN
     q: points it runs through, w: how fat. Limp cotton: a lit side, a cold side, and an end that has come undone in three points. c: {fill, cold, ink} */
  const SX = new Float32Array(64), SY = new Float32Array(64), NX = new Float32Array(64), NY = new Float32Array(64), SW = new Float32Array(64), FRAY = [[1, 0], [1.04, 1.25], [0.34, 0.35], [0.02, 1.6], [-0.34, 0.35], [-1.04, 1.1], [-1, 0]];
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have, out of every pot. cel(list, colors, draw(g, color), box, zoom) -> { color + pot: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) for (const which of TONES) list.push(o[c + which] = Object.assign(F.sprite((g) => dyed(which, () => draw(g, c)), box, { still: true, zoom }), { pot: which })); return o; };
  function cord(g, q, w, c) {
    const m = q.length - 1, per = Math.min(3, Math.floor(63 / m)), n = m * per;
    for (let i = 0; i <= n; i++) {
      const k = Math.min(m - 1, i / per | 0), t = i / per - k, a = q[Math.max(0, k - 1)], b = q[k], d = q[k + 1], e = q[Math.min(m, k + 2)], t2 = t * t, t3 = t2 * t;
      SX[i] = 0.5 * (2 * b[0] + (d[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * d[0] - e[0]) * t2 + (3 * b[0] - a[0] - 3 * d[0] + e[0]) * t3);
      SY[i] = 0.5 * (2 * b[1] + (d[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * d[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * d[1] + e[1]) * t3);
    }
    for (let i = 0; i <= n; i++) { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = SX[b] - SX[a], dy = SY[b] - SY[a], l = Math.hypot(dx, dy) || 1; NX[i] = dy / l; NY[i] = -dx / l; SW[i] = w * 0.5 * (0.72 + 0.28 * smooth(0, 0.25, i / n)); }
    /* along one edge, from i to j, as curves through what was measured */
    const X = (i, u) => SX[i] + NX[i] * SW[i] * u, Yy = (i, u) => SY[i] + NY[i] * SW[i] * u, along = (i, j, u) => { const d = i < j ? 1 : -1, C0 = (k) => (k < 0 ? 0 : k > n ? n : k); g.lineTo(X(i, u), Yy(i, u)); for (; i !== j; i += d) { const a = C0(i - d), b = i + d, c = C0(b + d); g.bezierCurveTo(X(i, u) + (X(b, u) - X(a, u)) / 6, Yy(i, u) + (Yy(b, u) - Yy(a, u)) / 6, X(b, u) - (X(c, u) - X(i, u)) / 6, Yy(b, u) - (Yy(c, u) - Yy(i, u)) / 6, X(b, u), Yy(b, u)); } };
    const end = ([a, b]) => { const k = SW[n]; g.lineTo(SX[n] + (NX[n] * a - NY[n] * b) * k, SY[n] + (NY[n] * a + NX[n] * b) * k); };
    g.beginPath(); along(0, n, 1); FRAY.forEach(end); along(n, 0, -1); g.closePath(); g.lineWidth = 6.4; g.lineJoin = 'round'; g.strokeStyle = c.ink; g.stroke(); g.fillStyle = c.fill; g.fill();
    g.beginPath(); along(0, n, 1); end(FRAY[1]); end(FRAY[2]); along(n, 0, 0.34); g.closePath(); g.fillStyle = c.cold; g.fill();
  }

  /* ================================================================ HANGING
     Follows its goal like a weight on a string: late, and then too far. After a jump in time it is simply there */
  const hanger = (k, d) => {
    let x = 0, v = 0, on = false;
    return (goal, dt) => { if (!on || dt < 0 || dt > 0.3) { x = goal; v = 0; on = true; } else if (dt > 0) for (let n = Math.ceil(dt * 120), h = dt / n; n--;) { v += ((goal - x) * k - v * d) * h; x += v * h; } return x; };
  };
  /* BT.Figure.poser, for somebody who does not move in one piece: the eyes go first, then brows and mouth, then the head, then what the arms are carrying.
     speed: {mood: [seconds, how far he leans back first, how far he overshoots]} */
  const TURN = { lid: 0, lead: 0, pupil: 0, slant: 0, wince: 0, sag: 0, brow: 1, mouth: 1, yaw: 1, nod: 1, sweat: 1, x: 2, y: 2, turn: 2, size: 2, hair: 2, keys: 2 }, LATE = [[0, 0.5], [0.05, 0.75], [0.1, 0.95], [0.18, 1.02]];
  function lagging(poses, speed) {
    let now = null, from = null, mood = null, was = 0;
    const goal = (m, s, t) => { const p = poses[m], q = p === undefined || m === 'idle' ? poses.idle : mix(poses.idle, typeof p === 'function' ? p(s.moodT, t, s) : p, 1); return s.enraged > 0.5 ? worse(q, s, t) : q; };
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle'; if (m !== mood || s.moodT < was) { from = now; mood = m; } was = s.moodT;
      const [d, back, far] = speed[m] || speed.idle, to = goal(m, s, t), u = s.moodT / d; if (!from || u >= 1.2) return now = to;
      const o = {}; for (const k in to) { const n = TURN[k] === undefined ? 3 : TURN[k], v = clamp((u - LATE[n][0]) / LATE[n][1]), q = 0.24, e = d < 0.12 ? v : n > 0 && back && v < q ? -back * Math.sin(v / q * Math.PI) : (() => { const w = (back && n > 0 ? (v - q) / (1 - q) : v) - 1; return 1 + (far + 1) * w * w * w + far * w * w; })(); o[k] = mix(from[k], to[k], v >= 1 ? 1 : e); }
      return now = o;
    };
  }

  /* ================================================================ ROOM
     Tiles, and one lamp for all of them: round it they are clean, further out the shade is hatched over them, and behind that they are only where he remembers them. What he needs for his work stands in the dark (BT.Basement), and a picture of her.
     dark: from half health on. The pipe over the shelf has gone, the lamp is half full, and somebody has moved in */
  const TILE = 78, LEAN = -0.045, lampAt = (v) => (v.side ? [-158, v.t + 50] : [Math.max(v.l + 48, -306), -270]), leak = (v) => [Math.min(v.r - 34, 322), v.t + 19];
  function tiles(g, v, dark, deep) {
    seed(230000 + dark * 600); const Q = rnd(31 + dark), z = TILE, [X, Y] = lampAt(v), co = Math.cos(LEAN), si = Math.sin(LEAN), lx = X * co + (Y + 180) * si, ly = (Y + 180) * co - X * si, far = (dark ? 168 : 240) * (v.side ? 0.84 : 1), tint = deep ? { lit: C.tile, tile: C.far, far: C.hole } : C;
    g.fillStyle = C.ink; g.fillRect(-520, -520, 1040, 1600); g.save(); g.translate(0, -180); g.rotate(LEAN);
    for (let j = -5; j < 3; j++) for (let i = -7; i < 7; i++) {
      const x = i * z + 20, y = j * z + 8, jit = () => Q.range(-1.1, 1.1), w = 2.2, q = [[x + w + jit(), y + w + jit()], [x + z - w + jit(), y + w + jit()], [x + z - w + jit(), y + z - w + jit()], [x + w + jit(), y + z - w + jit()]], k = Q(), dx = x + z / 2 - lx, dy = y + z / 2 - ly, u = Math.hypot(dx * 0.86, dy) / far + (k - 0.5) * 0.16;
      if ((dark && k < 0.16) || u > 1.75) continue; const on = u < 1, str = q.map((n) => `${n[0]},${n[1]}!`).join(' ');
      if (!on) { if (k > 0.34) poly(g, q, u < 1.36 ? tint.far : C.hole); continue; }
      poly(g, q, u < 0.3 ? tint.lit : tint.tile); if (u < 0.3) continue;
      /* the shade comes from the side the lamp is not on, in strokes, and there are more of them the further one gets */
      const e = Math.atan2(dy, dx), deepIn = clamp((u - 0.3) / 0.56), cut = (o) => { g.save(); g.beginPath(); for (const n of q) g.lineTo(n[0], n[1]); g.closePath(); g.clip(); o(); g.restore(); };
      cut(() => { hatch(str, { a: e + 1.2, s: lerp(dark ? 9 : 13, 6.2, deepIn), w: lerp(dark ? 3.4 : 2.2, 5.4, deepIn), fray: lerp(38, 5, deepIn), bow: 2 }).fill(g, C.ink); if (dark && k > 0.62) brush(`${x + z * 0.2},${y},1 ${x + z * 0.44},${y + z * 0.4},4 ${x + z * 0.36},${y + z * 0.56},3 ${x + z * 0.7},${y + z},1`, { rough: 1 }).fill(g, C.ink); });
    }
    g.restore();
    const D = BT.Basement, T = C.T; if (D) {
      const [px, py] = leak(v), right = Math.min(v.r - 62, 312); if (!deep) { if (!v.side || v.r > 250) D.put(g, 'shelf', right, -236, v.r > 340 ? 0.94 : 0.8, T, -1); D.put(g, 'bucket', Math.min(v.r - 40, 340), 0, 0.92, T, -1); } else if (v.r > 300) { D.put(g, 'chairs', 300, 0, 1.06, T, -1); D.put(g, 'bucket', 366, 2, 0.84, T, -1); }
      D.across(g, -520, dark ? px - 16 : 520, py, 8, T, [-110, 120].filter((n) => n < v.r)); if (dark) D.across(g, px + 16, 520, py + 7, 8, T, []);
      if (!v.side && v.l < -340) D.put(g, 'wheel', v.l + 30, py + 4, 0.7, T, 1);
    }
    if (!deep && !v.side) at(g, 136, -284, dark ? 0.2 : 0.03, 0.8, () => her(g));
    lampOn(g, X, Y, dark); g.fillStyle = C.ink; g.fillRect(-520, 0, 1040, v.b + 20);
  }
  /* she has had it taken by somebody who knows how to do that */
  function her(g) {
    const T = C.T; form('-34,-46! 35,-47! 34,46! -35,45!', { w: [2, 4.6], rough: 0.6 }).draw(g, T.rim, C.ink); blot('-26,-38! 27,-38! 26,37! -27,37!', { rough: 0.5 }).fill(g, T.body); line(g, [[1, -36, 5], [0, 4, 5]], T.pale); poly(g, [[-9, 2], [10, 2], [12, 10], [-11, 10]], T.rim);
    for (let i = -3; i < 4; i++) line(g, [[i * 2.6, 10, 4.6], [i * 5.4, 20, 5.2], [i * 6 + 1, 32 - Math.abs(i) * 1.6, 2.6]], i % 2 ? T.rim : T.pale); line(g, [[-24, 20, 2.4], [-8, 38, 2.4]], T.body); g.save(); g.translate(0, 55); form('-20,-8! 20,-9! 21,8! -21,8!', { w: [1.4, 3], rough: 0.4 }).draw(g, T.pale, C.ink); word(g, 'HER', 0, 1, 14, 0, C.T.word); g.restore();
  }
  /* a lamp for cellars: glass, and a cage so that nobody gets at it */
  function lampOn(g, x, y, dark) {
    at(g, x, y, LEAN, 1, () => {
      dot(g, 3, 4, 39, 39, C.ink); dot(g, 0, 0, 33, 33, C.T.rim); dot(g, 0, 0, 28.5, 28.5, C.ink); dot(g, 0, 0, 24.5, 24.5, C.lamp);
      if (dark) { g.save(); g.beginPath(); g.arc(0, 0, 24.5, 0, TAU); g.clip(); poly(g, [[-30, 3], [-12, 0], [6, 4], [30, 1], [30, 30], [-30, 30]], C.ink); line(g, [[-26, 7, 1], [-10, 4, 2.2], [6, 8, 2.2], [24, 5, 1]], C.lamp); poly(g, [[-9, 15], [-2, 10.5], [6, 12.5], [12, 9.5], [11, 19.5], [6, 17], [-2, 19.5]], C.lamp); dot(g, -4, 14, 1.3, 1.3, C.ink); g.restore(); }
      for (const d of [-1, 1]) { line(g, [[d * 9, -31, 3.4], [d * 11, 0, 4], [d * 9, 31, 3.4]], C.ink); } line(g, [[-31, -2, 3.4], [0, 0, 4], [31, -2, 3.4]], C.ink);
    });
  }
  /* what comes out of the pipe, and who swims in it. e: how much of it there is */
  function burst(g, t, s) {
    const v = Stage.view, e = smooth(0.2, 0.9, s.enraged), [x, y] = leak(v); if (e < 0.02) return; const w = 15 * e, calm = s.calm, q = [], n = 9, end = tide(x, t, e) + 8;
    for (let i = 0; i <= n; i++) { const u = i / n; q.push([x - 30 * e * u * u * (v.side ? 0 : 1) + (calm ? 0 : Math.sin(u * 9 - t * 11) * 2.2 * u), lerp(y + 6, end, u), w * (0.62 + 0.5 * u + (calm ? 0 : 0.12 * Math.sin(u * 14 - t * 15)))]); }
    const body = (k, c, a = -1, b = 1) => { g.beginPath(); for (const p of q) g.lineTo(p[0] + p[2] * a - k, p[1]); for (let i = n; i >= 0; i--) g.lineTo(q[i][0] + q[i][2] * b + k, q[i][1]); g.closePath(); g.fillStyle = c; g.fill(); };
    body(5, C.ink); body(0, C.foam); body(0, pot === 'full' ? C.wave : C.ink, -0.62, 0.3); body(0, C.water, 0.1, 0.72);
    if (!calm) for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i * 0.37) % 1, d = i % 2 ? 1 : -1; F.drop(g, q[n][0] + d * (18 + 40 * u), end - 8 - 130 * u * (1 - u), 5 * (1 - u) + 1, Math.PI / 2, C.accent, C.ink); }
    const X = (v.r > 340 ? 262 : v.r > 270 && !v.side ? 96 : v.l + 24) + 5 * Math.sin(t * 0.3), Y = tide(X, t, e) + 60 * (1 - e); at(g, X, Y, 0.09 * Math.sin(t * 1.7 + 1), v.r > 340 ? 0.9 : 0.66, () => { G.duck['0' + pot].draw(g); });
  }
  /* Down in the basement he stands in front of a door, and it is the one of the film that comes after him (src/cine/door.js): in the same place as there, seen from his desk. The tiles are darker than upstairs, or nobody would see it */
  const below = () => { const run = BT.Game && BT.Game.run, D = BT.Cine && BT.Cine.door; return !!(run && run.deep && D && D.leaf); }, LOCK = [132, -276, 0.56];
  function doorway(g, v, dark) {
    const D = BT.Cine.door; tiles(g, v, dark, true);
    g.save(); g.beginPath(); g.rect(-520, -520, 1040, 520); g.clip(); g.translate(LOCK[0], LOCK[1]); g.scale(LOCK[2], LOCK[2]); D.standing(g, { brass: C.hot, bands: [-172, 240], sign: false, floor: -LOCK[1] / LOCK[2] }); g.restore();
  }
  /* s.flood. In the last quarter of his health (0.02 to 0.15, and by then all of it, because the game may stop there) the lamp gets its yellow back, and with it the tiles that are close to it. After that nothing, until the last blow: then everything else, out of his face.
     fn paints once with the pot it is given; only while it runs is anything painted twice. In the basement all of this has happened long ago */
  const soaked = (s) => (below() ? 1 : clamp(((s.flood || 0) - 0.36) / 0.6));
  function twice(g, s, fn) {
    const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn);
    g.save(); g.translate(-34, -190); G.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(34, 190); dyed('full', fn); g.restore();
  }
  function one(g, k, s) {
    const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return lay(g, L[k + 'Full']); if (f >= 1) return lay(g, L[k + 'Lamp']); lay(g, L[k]); if (f <= 0) return;
    const [X, Y] = lampAt(Stage.view); g.save(); g.translate(X, Y); G.wet.clip(g, (x, y, o) => { o[0] = x * 2.4 * f; o[1] = y * 2.4 * f; }); g.translate(-X, -Y); lay(g, L[k + 'Lamp']); g.restore();
  }
  function classroom(g, t, s) {
    const e = s.enraged, hp = s.hp === undefined ? 1 : s.hp, deep = below(), late = e > 0.12, k = late ? 'night' : 'room';
    for (const [n, due] of deep ? [['shut', e > 0 || hp < 0.7]] : [['night', e > 0 || hp < 0.7], [k + 'Lamp', hp < 0.34], [k + 'Full', hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); break; }       // painted in a quiet moment before anybody needs it, and one at a time
    twice(g, s, () => { if (deep) lay(g, late ? L.shut : L.door); else one(g, k, s); burst(g, t, s); });
  }
  /* ================================================================ MAN
     Head space: 0,0 is between his eyes. The head hangs at scene 0,-190 and everything that is loose on it hangs straight down, however he holds it.
       head   x y turn size, yaw -1..1 the features slide that way, nod
       eyes   lid 0 open .. 1 shut [l, r], slant (+ angry), pupil, sag 0..1 how far the lower lid has let go, wince 1 screws them shut, lead [x, y, weight]
       brow   [up, slant (+ angry)] each          mouth  w l r top open, teeth 0..1, tongue        hair  0 the mop sits on his head .. 1 it is in the air above it
       mop    [x, y] of the clamp, stay 1 it lies on the corner of the page instead, aim which way the stick goes from there, grab how far up his hand is
              fan, long, stiff 0..1 on end, wring 0..1 twisted into a rope between his fists
       hand   the other wrist, wrist its angle, fingers, on 1 it leans on the sign, both 1 it holds the stick too, reach along it
       sign   [x, y, turn]       sink  he leaves */
  const LIMP = { curl: [0.12, 0.08, 0.1, 0.16], spread: 0.16, thumb: -0.5, tuck: 0.2, lean: 0 }, WIDE = { curl: [0, 0, 0.02, 0.05], spread: 1.1, thumb: -1.05, tuck: 0.1, lean: 0 };
  /* a tremble. none in calm mode */
  const shiver = (t, speed, by) => (Stage.calm ? 0 : Math.sin(t * speed) * by);
  /* the slow waltz of a man and a mop */
  const waltz = (t) => Math.sin(t * 2.3);
  const MAN = {
    idle: {
      x: -34, y: 0, turn: 0.24, size: 1, yaw: -0.3, nod: 0,
      lid: [0.62, 0.55], slant: -0.16, pupil: 0.2, sag: 1, wince: [0, 0], brow: [[0, 0], [0, 0]], lead: [0, 0, 0], cross: 0, sweat: 0,
      mouth: { w: 14, l: 4, r: 6, top: 0, open: 0, teeth: 0, box: 2.4 }, hair: 0, sink: 0,
      mop: [-148, -46], stay: 1, aim: -1.75, grab: 76, fan: 1.25, long: 1, stiff: 0, wring: 0, veil: 0, wig: [70, 180], press: 0, over: 0, alone: 0,
      hand: [176, -198], wrist: 3.1, fingers: LIMP, on: 1, both: 0, reach: 150, left: [-250, -84], right: [268, -142], sign: [0, 0, 0],
    },
    /* cheek to cheek. She has the same hair */
    smug: (mt, t) => { const w = waltz(t); return {
      x: 30 + 9 * w, y: -8 + 4 * Math.abs(w), turn: -0.22 + 0.07 * w, yaw: -0.4, lid: [1, 1], slant: -0.2, sag: 0.6, brow: [[13, -0.2], [15, -0.25]], mouth: { w: 19, l: -4, r: -9, top: 3, open: 0 },
      mop: [-128 + 9 * w, -286 + 4 * Math.abs(w)], stay: 0, aim: -4.6 + 0.07 * w, grab: 186, fan: 1.7, long: 1.42, veil: 1, wig: [72, 176], left: [-254, -62],
    }; },
    /* it was somebody. It is always somebody */
    think: (mt, t) => { const n = shiver(t, 9, 1.2); return {
      x: -30, y: -6, turn: 0.12, yaw: 0.3, lid: [0.94, 0.06], slant: -0.05, pupil: 0.2, sag: 0.8, lead: [0.92, -0.05, 0.95], brow: [[-5, 0.35], [22, -0.2]], mouth: { w: 11, l: 3, r: 1, top: 1, open: 0 },
      on: 0, hand: [118 + n, -118], wrist: -0.42, fingers: { curl: [0.04, 0.92, 0.96, 1], spread: 0, thumb: -0.4, tuck: 0.3, lean: 0 }, right: [262, -70],
    }; },
    /* somebody took his square. It goes through both of them */
    rattled: (mt, t) => ({
      x: -4 + shiver(t, 36, 1.6), y: 22, turn: 0.02, size: 0.96, yaw: 0, lid: [-0.12, -0.12], slant: 0, pupil: 0.1, sag: 0.15, brow: [[30, -0.5], [34, -0.55]], mouth: { w: 10, l: 3, r: 3, top: -2, open: 19 + shiver(t, 31, 2), teeth: 0, box: 2 }, hair: 1, sweat: 0.6,
      mop: [-176, -142], stay: 0, aim: -1.62, grab: 66, stiff: 1, fan: 2.5, long: 0.86, on: 0, hand: [176, -210 + shiver(t, 38, 2)], wrist: 0.12, fingers: WIDE, right: [252, -120], left: [-256, -130], sign: [6, 0, 0.1 + 0.07 * Math.sin(t * 13) * Math.exp(-mt * 2)],
    }),
    /* thirty-one years of handles in the face */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.5, 1.3, mt) * 0.4, w = Math.sin(t * 17) * Math.exp(-mt * 1.6), dog = Stage.calm ? 0 : Math.sin(mt * 47) * smooth(0.42, 0.5, mt) * (1 - smooth(0.78, 0.95, mt)); return {
      x: 34 + 24 * b * k + 13 * dog, y: -20 - 8 * b, turn: 0.46 + 0.22 * b * k + 0.1 * w + 0.17 * dog - 0.2 * smooth(0.42, 0.6, mt), size: 1, yaw: 0.55 + 0.5 * dog, lid: [1, -0.1], wince: [1, 0], pupil: 0.12, sag: 0.4, brow: [[-10, 0.7], [26, -0.7]], lead: [0.3 + 0.5 * Math.cos(t * 9), 0.2 + 0.5 * Math.sin(t * 9), 1], mouth: { w: 20, l: 10, r: 4, top: 4, open: 15 + 6 * b, teeth: 1, box: 2.2 }, hair: 0.25 * b,
      aim: -1.5, grab: 84, on: 0, hand: [184, -196 + 30 * smooth(0.1, 0.6, mt)], wrist: 0.5 + 0.3 * w, fingers: { curl: [0.1, 0.2, 0.26, 0.3], spread: 0.8, thumb: -0.8, tuck: 0.3, lean: 0.1 }, right: [262, -110], sign: [8, 0, 0.34 * b],
    }; },
    /* there is nobody here. There are two mops here. She leans to one side, so that his nose is not above his fists: there it would be a finger */
    dread: (mt, t) => { const j = shiver(t, 41, 0.9); return {
      x: 2 + j, y: -18, turn: 0, size: 0.94, yaw: 0, lid: [-0.05, 0.9], pupil: 0.13, sag: 0.2, brow: [[24, -0.4], [6, -0.3]], lead: [0.5 * Math.sin(t * 2.6) - 0.1, 0.5, 0.9], mouth: { w: 9, l: 2, r: 2, top: 0, open: 0 }, sweat: 1,
      mop: [8 + j, -346], stay: 0, aim: -4.97, grab: 328, fan: 2.75, long: 1.7, veil: 1, wig: [104, 288], both: 1, reach: 273, on: 0, left: [-229, -76], right: [250, -110],
    }; },
    /* it has to be wrung. He does not look at it while he does it */
    windup: (mt, t) => { const k = smooth(0.1, 1.1, mt), j = shiver(t, 43, 1.6 * k); return {
      x: -12, y: -26 + 4 * k, turn: -0.04, size: 1.02, yaw: -0.1, nod: 0.6, lid: [0.4, 0.4], slant: 0.36, pupil: 0.14, sag: 1, brow: [[-9, 1], [-9, 1]], mouth: { w: 26, l: 7, r: 7, top: 1, open: 13 * k, teeth: 1, box: 5 },
      mop: [-108 + 8 * k + j, -34], stay: 0, aim: -3.02 - 0.1 * k, grab: 32, wring: 1, on: 0, both: 0, hand: [84 - 9 * k - j, -30 - 2 * k], wrist: 0, left: [-256, -140], right: [262, -150], sign: [10, 0, 0.02],
    }; },
    /* it is one long swipe. SWING knows where it is */
    attack: (mt) => ({ lid: [0.3, 0.3], slant: 0.3, pupil: 0.16, brow: [[-8, 0.8], [-8, 0.8]], on: 0, both: 1, ...swing(mt) }),
    /* a bloodhound has one thing to say as well, and it is this */
    roar: (mt, t) => { const v = shiver(t, 27, 1.6), c = mt % 3.6, air = smooth(2.6, 2.85, c) * (1 - smooth(3.1, 3.5, c)); return {
      x: 6 + v, y: -46 + 30 * air, turn: -0.1 + 0.05 * Math.sin(t * 1.9), size: 1, yaw: 0, nod: -1.6, wince: [1, 1], lid: [1, 1], sag: 0.6, brow: [[26, -0.6], [28, -0.6]], mouth: { w: 31, l: 12, r: 12, top: -8, open: lerp(104 + 6 * Math.sin(t * 1.9 + 1) + v, 30, air), teeth: 0.8, box: 2 }, hair: 0.45,
      mop: [-178, -262], stay: 0, aim: -4.62, grab: 150, fan: 2.2, stiff: 0.35, long: 1.1, on: 0, hand: [182, -196], wrist: 0.4, fingers: WIDE, right: [262, -96], left: [-258, -64], sign: [4 + v, 0, shiver(t, 29, 0.03)],
    }; },
    /* his shift is over. He looks at her, he lets go, and he goes down behind the desk. She stands there a moment longer. Then she falls over */
    dying: (mt, t) => { const z = smooth(0.12, 0.8, mt), off = smooth(1.2, 1.45, mt), k = clamp((mt - 1.4) / 1.15), sigh = Math.sin(Math.PI * clamp((mt - 0.65) / 0.7)), fall = clamp((mt - 2.5) / 0.5), hop = mt > 3 ? 0.12 * Math.abs(Math.sin((mt - 3) * 9)) * Math.exp(-(mt - 3) * 6) : 0; return {
      x: lerp(-4, -52, z), y: -28 + 46 * z + 9 * sigh - 16 * off, turn: 0.04 + 0.3 * z, yaw: lerp(0, -0.55, z), lid: [0.1 + 0.5 * z + 0.2 * sigh, 0.06 + 0.5 * z + 0.2 * sigh], slant: -0.36, pupil: 0.22, sag: 1.25, brow: [[18 - 12 * z, -0.9], [20 - 12 * z, -0.9]], lead: [-0.95, 0.62, z], mouth: { w: 14, l: 8, r: 9, top: -2, open: 9 * sigh, box: 2 }, sink: 340 * k * k,
      stay: 1, aim: -1.62 + 0.05 * Math.sin(mt * 6) * off * (1 - fall) - 1.72 * fall * fall + hop, grab: 80 + 26 * z, alone: off, on: mt < 1.2 ? 1 : 0, hand: [176 - 20 * off, -198 - 10 * off], wrist: 3.1 + 0.34 * Math.sin(mt * 13) * smooth(1.4, 1.55, mt) * (1 - smooth(2, 2.2, mt)), fingers: LIMP,
    }; },
    /* somebody will have to clean that off. It will be him */
    crossed: (mt, t, s) => { const c = s.cross > 0 && s.cross < 1 ? s.cross : 1, j = c < 1 ? Math.sin(c * Math.PI) : Math.sin(clamp(mt / 0.15) * Math.PI), up = c < 1 ? 0 : outBack(clamp((mt - 0.24) / 0.2)); return {
      x: -14 + 26 * j, y: -6 + 16 * j, lead: [c * 2 - 1, c * 2 - 1, c < 1 ? 1 : 0], turn: 0.04 + 0.16 * j, size: 1, yaw: 0, lid: [0.26, 0.26], slant: 0.05, pupil: 0.18, sag: 1, cross: c < 1 ? 0 : 1, brow: [[4, 0.5], [24, -0.5]], mouth: { w: 12, l: 6, r: 7, top: -2, open: 0 }, on: 1, stay: 1, sign: [-6 * up, -62 * up, -0.09 * up], hand: [176 - 6 * up, -198 - 62 * up], right: [268, -142 - 40 * up],
    }; },
  };
  const SPEED = { idle: [0.6, 0, 1.2], smug: [0.5, 0.1, 1.3], think: [0.38, 0.06, 1.4], rattled: [0.2, 0.18, 2.6], hurt: [0.06, 0, 1], dread: [0.24, 0.1, 1.6], windup: [0.5, 0.1, 1.2], attack: [0.09, 0, 1], roar: [0.34, 0.2, 2], dying: [0.12, 0, 1], crossed: [0.05, 0, 1] };
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face he pulls lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  function buildMan() {
    seed(231000); G = { pose: lagging(MAN, SPEED), look: F.gaze(300), t: -9, mood: '', mt: 0, lag: {}, falls: 0 };
    for (const [k, a, b] of [['hx', 90, 9], ['hy', 90, 9], ['jx', 170, 10], ['jy', 170, 10], ['kx', 60, 5], ['ky', 60, 5], ['mx', 110, 10], ['my', 110, 10]]) G.lag[k] = hanger(a, b);
    // ---- the face: a long way down, and thirty-one years of it under water. Skin like the end of a finger after a bath
    G.face = form('-44,-122 -62,-98 -71,-62 -70,-30 -76,0 -73,30 -68,56 -71,82 -81,108 -85,130 -77,150 -58,157 -40,149 -27,138! -14,147 0,150 14,147 27,138! 41,150 60,159 80,152 88,131 83,108 73,82 69,56 74,30 77,0 71,-30 72,-62 63,-98 45,-122 0,-132', { w: [2.4, 6.6], shade: 0.75, step: 5 });
    G.dark = blot('38,-150! 58,-66! 48,-18! 63,6! 47,52! 63,92! 50,124! 26,140! 22,190! 150,190! 150,-150!', { step: 6 });
    G.wrinkles = brush('-49,-73,1 -24,-87,5.6 0,-79,4.6 19,-86,4.6 33,-82,1');       // one, right across. it has been there since the first bucket
    G.folds = all(['-16,72,1 -31,92,5.4 -38,114,5 -34,138,1', '16,72,1 30,92,5.4 37,114,5 33,138,1'], brush);
    G.prune = all(['-64,64,1 -56,84,5.4 -64,108,5.4 -70,132,1', '-48,60,1 -43,82,4.6 -51,106,5 -55,140,1'], brush);
    // the nose hangs from between his eyes like something that is about to fall off a tap. 0,0 is where it hangs from
    G.nose = form('-6,-6 -7,16 -5.5,42 -7,62 -11,80 -12,94 -8,104 0,109 8,104 12,94 11,80 7,62 5.5,42 7,16 6,-6 0,-11', { w: [1.8, 4.6], shade: 0.5, rough: 0.5 });
    G.noseSh = blot('4,-20! 4,16 2.5,42 3,62 6,80 7,94 5,114! 60,130! 60,-20!');
    G.noseHi = brush('-3,46,1 -4.6,68,4 -5.6,84,4.4 -4.6,95,1');
    G.nostril = all(['-14,80,1 -18,92,4.4 -13,103,1', '14,80,1 18,92,4.4 13,103,1'], brush);
    G.ear = form('-66,-20! -80,-36 -96,-30 -100,-6 -95,20 -96,44 -88,62 -76,58 -70,38 -66,16!', { w: [2, 5], rough: 0.6 });
    G.long = form('64,-22! 80,-37 97,-31 101,-8 97,14 95,30 97,44 95,58 86,66 77,58 74,44 73,28 68,12!', { w: [2, 5], rough: 0.6, step: 5 }); G.longLn = brush('91,-15,1 82,-25,4 76,-11,4.4 84,6,3.6 85,24,1');
    // ---- the back: thirty-one years over a bucket. Sloping shoulders, and all of it in the dark
    G.body = blot('-46,-120 -92,-166 -140,-184 -182,-166 -204,-108 -216,60! 216,60! 204,-108 182,-166 140,-184 92,-166 46,-120', { rough: 1.4, step: 7 });
    G.shadow = blot('-96,-128 -40,-150 30,-150 92,-128 122,-84 128,-10 126,60 118,110 104,150 66,176 40,160 0,152 -60,168 -100,140 -110,40', { rough: 1.6, step: 8 });
    // ---- what he wears on it: the other half of hers. A flat steel clamp, and a screw that nobody has turned since the nineties
    G.bar = form('-55,-11! 55,-12! 58,5! 47,15! -46,15! -58,5!', { w: [2.4, 5.6], rough: 0.5 }); G.barSh = blot('-70,3.4! 40,2.4! 52,-18! 70,-18! 70,24! -70,24!', {}); G.barHi = blot('-52,-8! 47,-9.4! 38,0.4! -54,1.4!', { rough: 0.4 });
    G.screw = form('-6,2! -6.5,-19! -17,-20 -19,-27 -13,-34 0,-37 13,-34 19,-27 17,-20 6.5,-19! 6,2!', { w: [2, 4.8], rough: 0.4 });
    // ---- hands
    G.fistBack = form('-16,-44 -36,-42 -54,-26 -58,2 -50,30 -34,42 -18,42! -24,32 -20,24! -27,14 -20,6! -27,-4 -20,-12! -27,-22 -20,-30!', { w: [2, 5], rough: 0.5 }); G.fistSh = blot('-22,46! -30,30 -44,24 -60,30! -60,60! -10,60!', { rough: 0.6 });
    G.drape = form('-13,-68 -27,-44 -36,-20 -38,-2 -32,8! -26,0 -18,8! -10,-1 -1,8! 7,-1 16,8! 23,0 31,8! 38,-2 36,-20 28,-44 15,-68', { w: [1.8, 5], rough: 0.5 }); G.drapeLn = all(['-22,-24,.6 -18,-12,3 -22,-2,.8', '-6,-28,.6 -3,-14,3 -7,-4,.8', '11,-28,.6 13,-14,3 9,-4,.8', '26,-22,.6 27,-12,2.6 24,-3,.8'], brush, { rough: 0.3 });
    // ---- the clamp, and the end of the stick
    G.clamp = form('-26,-14! 26,-14! 30,10! 20,18! -20,18! -30,10!', { w: [2, 5], rough: 0.5 }); G.clampSh = blot('8,-20! 34,-20! 34,24! 2,24! 12,4!', {});
    // ---- the sign
    G.sign = form('-27,-132! -19,-137 19,-138 27,-133! 47,2! 34,7! 28,-7! -27,-6! -33,7! -46,3!', { w: [2.4, 6], shade: 0.5, rough: 0.5 }); G.signIn = blot('-23,-128! -18,-128! -33,-9! -39,-9!');
    G.sprites = []; G.board = cel(G.sprites, [0], (g) => { G.sign.draw(g, C.hot, C.ink); G.signIn.fill(g, C.pale); G.warn.fill(g, C.ink); }, [-60, -148, 60, 18], 1.3);
    G.wet = blot('-60,-88 -20,-112! -8,-96 30,-118! 44,-90 84,-92! 78,-54 116,-30! 92,-6 108,34! 76,44 74,86! 40,82 18,116! -6,92 -44,108! -52,76 -96,72! -84,30 -118,4! -90,-22 -104,-62! -70,-60', { rough: 2 });
    G.duck = cel(G.sprites, [0], (g) => { form('-34,2 -40,-16! -24,-8 -6,-10 -10,-26 0,-42 18,-42 26,-28 22,-14 34,-2 30,16 0,24 -26,18', { w: [2, 5], shade: 0.8, rough: 0.5 }).draw(g, C.hot, C.ink); form('24,-32! 44,-30 45,-24 25,-22!', { w: [1.4, 3], rough: 0.4 }).draw(g, C.pale, C.ink); dot(g, 11, -31, 4.6, 5, C.pale); dot(g, 12, -30, 2.4, 2.8, C.ink); line(g, [[4, -39, 1.6], [16, -37, 3]], C.ink); brush('-18,2,1 -4,8,4.4 14,2,1', { rough: 0.4 }).fill(g, C.ink); }, [-48, -52, 54, 32], 1.2);
    G.patch = cel(G.sprites, [0], (g) => { const q = '-14,-16! 13,-17! 15,15! -13,17!'; blot('-17,-19! 16,-20! 18,18! -16,20!', { rough: 0.8 }).fill(g, C.ink); blot(q, { rough: 0.8 }).fill(g, pot === 'full' ? C.deep : C.cloth); hatch('-12,-14! 12,-15! 13,13! -11,15!', { a: 0.5, s: 6.4, w: 2.4, fray: 5 }).fill(g, C.ink); for (const [x, y] of [[-16, -9], [-15, 7], [17, -9], [17, 7]]) line(g, [[x - 5, y, 1.6], [x + 5, y, 2]], C.ink); for (const [x, y] of [[-6, -18], [7, -19], [-6, 18], [8, 17]]) line(g, [[x, y - 5, 1.6], [x, y + 5, 2]], C.ink); }, [-26, -28, 28, 28], 1.2);
    G.warn = blot('0,-111 5,-107 33,-59 31,-54! -31,-53! -33,-58 -5,-107', { rough: 0.4 });
  }

  /* a hand in a rubber glove that was bought for somebody bigger: the ends of the fingers are empty. Same numbers as BT.Figure.hand: wrist at 0,0,
     fingers up, thumb on the left. down: which way is down, in here, for the empty ends */
  const PALM = sample([[-17, 6], [-26, -22], [-25, -50], [-10, -62], [9, -61], [24, -48], [26, -24], [18, 6]].map(([x, y]) => ({ x, y, w: 0, c: false })), true, 6), PALMN = (area(PALM) < 0 && PALM.reverse(), normals(PALM, true));
  const ROOT = [[-17, -54], [-5.5, -59], [7, -57], [18, -49]], LEN1 = [30, 34, 32, 24], LEN2 = [27, 31, 28, 21], FAT = [15.5, 16, 15.5, 13.5];
  function glove(g, p, o = {}) {
    const c = K.rubber, w = [1.8, 4.6], sh = o.shade === undefined ? 0.75 : o.shade, down = o.down || [0, 1], opt = { w, ink: c.ink, shade: sh }, sx = Math.cos(sh), sy = Math.sin(sh);
    const thumb = () => {
      const a = p.thumb === undefined ? -0.9 : p.thumb, b = p.tuck || 0, jx = -17 + Math.sin(a) * 25, jy = -14 - Math.cos(a) * 25, tx = jx + Math.sin(a + b) * 24, ty = jy - Math.cos(a + b) * 24;
    tube(g, [[-10, -6, 19], [jx, jy, 17], [tx + down[0] * 3, ty + down[1] * 3, 13.5]], c.fill, { ...opt, blunt: 1.2 }); dot(g, -9, -6, 8, 8, c.fill); line(g, [[jx - 5, jy + 1, 0.4], [jx, jy + 3, 2], [jx + 5, jy + 1, 0.4]], c.ink);
    }; if (o.back) thumb();                                         // on the back of a hand it comes out from behind
    for (let i = 3; i >= 0; i--) {
      const u = clamp(p.curl[i], -0.1, 1.1), a = (p.lean || 0) + (p.spread || 0) * (i - 1.45) * 0.24, t1 = u * 1.38, t2 = t1 + u * 1.7, dx = Math.sin(a), dy = -Math.cos(a), k = ROOT[i], f = FAT[i], bx = k[0] - dx * 10, by = k[1] - dy * 10, mx = k[0] + dx * LEN1[i] * Math.cos(t1), my = k[1] + dy * LEN1[i] * Math.cos(t1), x = mx + dx * LEN2[i] * Math.cos(t2), y = my + dy * LEN2[i] * Math.cos(t2), e = 3 * (1 - smooth(0.4, 0.8, u));
      tube(g, u > 0.55 ? [[bx, by, f], [mx, my, f * 1.06]] : [[bx, by, f * 1.04], [mx, my, f], [x + down[0] * e, y + down[1] * e, f * 0.86]], c.fill, { ...opt, blunt: 1.2 });
      if (u > 0.55) { if (!o.back) tube(g, [[mx, my, f * 1.08], [x, y, f * 0.94]], c.fill, { ...opt, round: 1 }); } else { line(g, [[mx - f * 0.34, my + 1, 0.5], [mx, my + 3, 2.2], [mx + f * 0.34, my + 1, 0.5]], c.ink); line(g, [[x - f * 0.36, y - 1, 0.4], [x, y + 1.6, 1.8], [x + f * 0.36, y - 1, 0.4]], c.ink); }
    }
    g.beginPath(); PALM.forEach((q, i) => { const e = 1.6 + 3.4 * clamp((PALMN[i][0] * sx + PALMN[i][1] * sy) * 0.5 + 0.5); g.lineTo(q[0] + PALMN[i][0] * e, q[1] + PALMN[i][1] * e); }); g.closePath(); g.fillStyle = c.ink; g.fill(); g.beginPath(); PALM.forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = c.fill; g.fill();
    if (o.back) for (const [x, y] of ROOT) line(g, [[x - 5, y + 9, 0.6], [x, y + 5, 2.6], [x + 5, y + 9, 0.6]], c.ink); else { line(g, [[-20, -30, 0.6], [-6, -28, 2.6], [2, -12, 0.8]], c.ink); line(g, [[-18, -46, 0.5], [2, -41, 2.2], [16, -45, 0.5]], c.ink); }
    if (!o.back) thumb();
    line(g, [[-20, -18, 0.6], [-22, -32, 3], [-18, -44, 0.6]], c.hi);
  }
  /* round a stick: his right hand from the outside. local y runs along it, the back of the hand is on the left, four fingers come round the front. The thumb goes round the other way: of it you see the tip, where it comes out from behind the stick and lies on the first finger. r: half of how thick the stick is. 0: there is another fist right above this one, and the thumb is behind that */
  function fist(g, r = 9) {
    const c = K.rubber, opt = { w: [1.8, 4.6], ink: c.ink };
    for (let i = 3; i >= 0; i--) { const y = -30 + i * 18.5, f = [18.5, 19.5, 18.5, 16][i]; tube(g, [[-30, y + 3, f], [-8, y - 2, f * 1.08], [15, y + 1, f], [25 - i, y + 9, f * 0.7]], c.fill, opt); line(g, [[-7, y - f * 0.42, 0.5], [-9.5, y, 2.6], [-6, y + f * 0.4, 0.6]], c.ink); }
    if (r) g.save(), g.beginPath(), g.rect(r, -80, 60, 90), g.clip(), tube(g, [[r - 9, -51, 15], [r + 8, -51, 16.5], [r + 21, -42, 17], [r + 22, -26, 12.5]], c.fill, { ...opt, blunt: 1.1 }), line(g, [[r + 11, -44, 0.5], [r + 16, -41.5, 2.2], [r + 18, -36, 0.5]], c.ink), g.restore(), line(g, [[r, -58, 2.2], [r, -42, 2.6]], c.ink);
    G.fistBack.draw(g, c.fill, c.ink); G.fistBack.within(g, () => G.fistSh.fill(g, c.ink)); line(g, [[-52, -14, 0.6], [-50, 4, 3.4], [-44, 18, 0.6]], c.hi);
  }
  /* over the top of something: 0,0 is the middle of its edge. The fingers hang down in front of it, the thumb goes down behind it. tap(i) 0..1 raises a finger */
  function drape(g, tap) {
    const c = K.rubber, opt = { w: [1.8, 4.6], ink: c.ink };
    tube(g, [[-22, -44, 17], [-38, -33, 16], [-41, -14, 14.5], [-27, 0, 11]], c.fill, { ...opt, blunt: 1.1 });
    for (let i = 3; i >= 0; i--) { const x = -28 + i * 17.6, l = [27, 33, 31, 23][i], u = tap(i), f = [15.5, 16.5, 16, 14][i]; tube(g, [[x, -12, f], [x - 0.5, 4 - u * 9, f * 1.06], [x + (i - 1.5) * 1.2, l - 4 - u * 13, f * 0.94], [x + (i - 1.5) * 2.4 - 1, l + 6 - u * 15, f * 0.6]], c.fill, { ...opt, blunt: 1.1 }); line(g, [[x - 5, l - 9 - u * 13, 0.4], [x, l - 6.6 - u * 13, 1.9], [x + 5, l - 9 - u * 13, 0.4]], c.ink); }
    G.drape.draw(g, c.fill, c.ink); G.drapeLn.fill(g, c.ink); line(g, [[-24, -30, 0.6], [-19, -46, 3], [-11, -58, 0.6]], c.hi);
  }
  /* An arm is one thing, from the neck to the cuff, in a tone between his skin and his tiles. upper: down to the elbow, drawn with the rest of him, behind the head. arm: from there on, in front of it. Its contour grows out of nothing where it leaves the upper half, so no line runs across an elbow: only the fold is left.
     The light lies along the top all the way. The dark below it runs out to a point before the bend and starts again behind it. After the sleeve the cuff of the glove with its rolled edge, always the same glove: the rest of a long reach is sleeve. S shoulder, E elbow, W wrist */
  const SHOULDER = [138, -140], OTHER = [-138, -140], ACROSS = 68;
  /* the dark side of a limb. edge(u, point): where it begins at u 0..1 of the way, -0.5 all of it is dark .. 0.5 nothing */
  function dark(c, s, N, edge) {
    const n = s.length; let a = 0; for (let i = 0; i < n; i++) a += N[i][0] * 0.6 + N[i][1] * 0.8; const k = clamp(a / n / 0.16, -1, 1), side = k < 0 ? -1 : 1, to = (i, v) => { const w = Math.max(-s[i][2] * 0.5 - 2.6, v) * side; c.lineTo(s[i][0] + N[i][0] * w, s[i][1] + N[i][1] * w); }, E = s.map((v, i) => Math.min(0.5, lerp(0.56, edge(i / (n - 1), v), Math.abs(k)))).map((e) => (e < -0.44 ? -0.6 : e));
    const q = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) || 1, bx = (s[0][0] - s[1][0]) / q * 1.6, by = (s[0][1] - s[1][1]) / q * 1.6, out = (i) => s[i][2] * 0.5 + (E[i] < 0.5 ? 3 : 0), first = (w) => c.lineTo(s[0][0] + N[0][0] * w * side + bx, s[0][1] + N[0][1] * w * side + by);
    c.beginPath(); if (E[0] < 0.4) first(E[0] * s[0][2] - 1.5); E.forEach((e, i) => to(i, e * s[i][2])); for (let i = n - 1; i >= 0; i--) to(i, out(i)); if (E[0] < 0.4) first(out(0)); c.closePath(); c.fillStyle = C.ink; c.fill();
    c.beginPath(); for (let i = 0; i < n; i++) if (E[i] < 0.47) to(i, s[i][2] * 0.5 + 1); c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = C.ink; c.stroke();        // and its outer edge once more: where the limb bends, that corner of the shape turns inside out
  }
  function upper(g, S, E, behind = 0) {                                // an arm that goes out to the side begins at his neck, one that hangs down or crosses over begins with the round of the shoulder. behind 1: his hand is in front of that shoulder, it stays in the dark
    const d = Math.sign(S[0]), out = smooth(-10, 60, (E[0] - S[0]) * d), dx = E[0] - S[0], dy = E[1] - S[1], m = Math.hypot(dx, dy) || 1, end = 1 - 36 / m, way = [[39, 16], [32, 48], [18, 71]].map(([b, w], i) => { const k = 1 - i / 3; return [lerp(S[0] - dx / m * b, S[0] * (1 - 0.4 * k), out), lerp(S[1] - dy / m * b, S[1] + 8 * k, out), lerp(w, 80 - 24 * k, out)]; });
    way.push([S[0], S[1], 80], [lerp(S[0], E[0], 0.55), lerp(S[1], E[1], 0.55), 74], [E[0], E[1], ACROSS]); const s = tube(g, way, C.cloth, { w: [3, 7], ink: C.ink });
    dark(g, s, normals(s, false), (u, v) => { const k = ((v[0] - S[0]) * dx + (v[1] - S[1]) * dy) / m / m, e = lerp(lerp(0.5, 0.2, smooth(-0.34, 0.2, k)), lerp(-0.6, 0.08, smooth(lerp(-0.4, -0.06, behind), lerp(0, 0.3, behind), k)), out); return lerp(e, 0.5, smooth(end - 0.36, end, k)); });
  }
  /* over 1: he reaches out over the page. The upper arm stays behind the desk (and the sign, and the water), so the elbow has to come along, or the sleeve begins with a cut */
  function arm(g, S, E, W, over = 0) {
    const dx = W[0] - E[0], dy = W[1] - E[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, cuff = Math.max(0.36, 1 - 84 / l), mx = lerp(E[0], W[0], cuff), my = lerp(E[1], W[1], cuff);
    const s = sample([[E[0], E[1], ACROSS], [lerp(E[0], mx, 0.5), lerp(E[1], my, 0.5), 60], [mx, my, 52]].map((q) => ({ x: q[0], y: q[1], w: q[2] })), false, 6), N = normals(s, false), n = s.length, fold = (S[0] - E[0]) * N[0][0] + (S[1] - E[1]) * N[0][1] > 0 ? 1 : -1;
    if (over) { const a = Math.hypot(S[0] - E[0], S[1] - E[1]) || 1, bx = -ux - (S[0] - E[0]) / a, by = -uy - (S[1] - E[1]) / a, b = Math.hypot(bx, by) || 1; dot(g, E[0] + bx / b * 5, E[1] + by / b * 5, ACROSS / 2 + 1, ACROSS / 2 + 1, C.ink); dot(g, E[0], E[1], ACROSS / 2, ACROSS / 2, C.cloth); }
    for (const ink of [1, 0]) {
      g.beginPath(); for (const d of [1, -1]) for (let k = 0; k < n; k++) { const i = d > 0 ? k : n - 1 - k, a = clamp((N[i][0] * 0.73 + N[i][1] * 0.68) * d * 0.5 + 0.5), h = d * (s[i][2] * 0.5 + ink * (3 + 4 * a * Math.sqrt(a)) * smooth(0, d === fold ? 46 : 18, i / (n - 1) * l * cuff)), b = i || ink ? 0 : 3; g.lineTo(s[i][0] + N[i][0] * h - ux * b, s[i][1] + N[i][1] * h - uy * b); }
      g.closePath(); g.fillStyle = ink ? C.ink : C.cloth; g.fill();
    }
    at(g, E[0] + (E[0] - S[0] > 0 ? 5 : -5), E[1] + 1, Math.atan2(uy, ux) + 0.16, 1, () => { G.patch['0' + pot].draw(g); });      // it has been through at the elbow for twenty years. And everybody sees that this is his elbow, and not where he ends
    const short = lerp(1.3, 0.4, smooth(42, 66, l * cuff)); dark(g, s, N, (u) => lerp(0.5, 0.12, smooth(0.04, short, u)));      // on a short sleeve the shade has no room to begin: it would look bitten off
    tube(g, [[mx - ux * 6, my - uy * 6, 45], [lerp(mx, W[0], 0.6), lerp(my, W[1], 0.6), 40], [W[0], W[1], 34]], K.rubber.fill, { w: [2.4, 5.6], ink: C.ink, blunt: 0.3, inside: (c, s, N) => { line(c, [[lerp(mx, W[0], 0.5) - uy * 16, lerp(my, W[1], 0.5) + ux * 16, 0.6], [lerp(mx, W[0], 0.56), lerp(my, W[1], 0.56), 2.6], [lerp(mx, W[0], 0.48) + uy * 12, lerp(my, W[1], 0.48) - ux * 12, 0.6]], C.ink); } });
    tube(g, [[mx - ux * 11, my - uy * 11, 55], [mx + ux * 3, my + uy * 3, 54]], K.rubber.fill, { w: [2.4, 5.4], ink: C.ink, blunt: 0.16 });
    if (pot === 'bare') line(g, [[mx - ux * 12 - uy * 28, my - uy * 12 + ux * 28, 3], [mx - ux * 14, my - uy * 14, 4.4], [mx - ux * 12 + uy * 28, my - uy * 12 - ux * 28, 3]], C.ink);      // without colour nobody would see where the glove ends
  }

  /* ================================================================ one frame of him: worked out once, used by both draw calls */
  const BONES = 0.95;
  /* what happens when nothing happens, over eighteen seconds: he notices you (the lids go all the way up, and he comes down to have a look), the mop drums its strings on your page,
     and he falls asleep standing. u -1..1 along the strings */
  const idling = () => smooth(0, 1, G.idle);                           // whatever he is in the middle of, he does not drop it from one frame to the next
  const notice = (t, s) => (G.idle > 0 && !s.calm ? idling() * smooth(5, 6.3, t % 18.4) * (1 - smooth(8.2, 8.8, t % 18.4)) : 0);
  const drum = (t, s, u) => { if (!(G.idle > 0) || s.calm) return 0; const k = (t % 18.4 - 9.7) * 2.7 - (u + 1) * 0.62, n = Math.floor(k / 1.9), q = k - n * 1.9; return n >= 0 && n < 2 && q > 0 && q < 0.62 ? idling() * Math.sin(q / 0.62 * Math.PI) : 0; };
  const asleep = (t, s) => (G.idle > 0 && s.enraged < 0.5 ? idling() * track(t % 18.4, [[12.2, 0], [13.9, 1], [14.7, 1], [14.78, -0.4, true], [15.5, 0]]) : 0);
  /* s.load: how much you have ready on the page and have not struck yet. A glance at it, then the lids go up and something runs down that long face, then he holds on to the only one he trusts */
  function nerves(p, s, t) {
    const n = s.load || 0; if (n <= 0 || (s.mood !== 'idle' && s.mood !== 'smug' && s.mood !== 'think')) return p;
    const a = smooth(0.12, 0.34, n), b = smooth(0.38, 0.66, n), c = smooth(0.66, 1, n), look = a * smooth(0.2, 0.32, (t % 1.7) / 1.7) * (1 - smooth(0.82, 0.92, (t % 1.7) / 1.7)), o = { ...p };
    o.lead = mix(p.lead, [0.45, 0.95, 1], look * (1 - c * 0.4)); o.lid = p.lid.map((v, i) => Math.min(v, lerp(v, [0.3, 0.24][i], a * 0.3 + b * 0.7))); o.sweat = Math.max(p.sweat, b * 0.7 + c * 0.3); o.pupil = lerp(p.pupil, 0.13, b); o.slant = lerp(p.slant, -0.3, b); o.mouth = mix(p.mouth, { w: 18, l: 2, r: 2, top: 1 }, b); o.brow = mix(p.brow, [[14, -0.45], [16, -0.5]], b * 0.5 + c * 0.5);
    if (c > 0) {                                                       // he picks her up and holds on
      const j = shiver(t, 31, c); o.x = lerp(p.x, -12, c) + j; o.y = lerp(p.y, -34, c); o.turn = lerp(p.turn, 0.34, c); o.size = lerp(p.size, 0.94, c); o.yaw = lerp(p.yaw, -0.4, c); o.hair = lerp(p.hair, 0.08, c); o.veil = lerp(p.veil, 0, c);
      o.stay = lerp(p.stay, 0, c); o.mop = mix(p.mop, [-104 + j, -138], c); o.aim = lerp(p.aim, -1.96, c); o.grab = lerp(p.grab, 72, c); o.fan = lerp(p.fan, 0.62, c); o.long = lerp(p.long, 1.16, c); o.left = mix(p.left, [-258, -236], c);
      o.on = c > 0.24 ? 0 : p.on; o.hug = c; o.hand = mix(p.hand, [-66 + j, -44], c); o.hand[1] += 46 * Math.sin(Math.PI * c); o.wrist = lerp(p.on > 0.5 ? 3.1 : p.wrist, 4.36, c); o.fingers = mix(p.fingers, { curl: [0.3, 0.34, 0.38, 0.42], spread: 0.3, thumb: -0.4, tuck: 0.4, lean: 0 }, c); o.right = mix(p.right, [246, -8], c); o.sign = [p.sign[0], p.sign[1], shiver(t, 31, 0.012 * c)];
    }
    return o;
  }
  /* when his trick goes off he does it, whatever the game has just told his face */
  const BUSY = { hurt: 1, dying: 1, crossed: 1, roar: 1, dread: 1 };
  function working(s, t) { const u = t - W.t0; return W.live && t - W.seen < 0.3 && u >= 0 && u < SWEEP.dur && !BUSY[s.mood] ? { ...s, mood: 'attack', moodT: u, lift: 0 } : s; }
  /* from half health on. The eyes are open now, and he smiles. Nobody had ever seen his teeth */
  function worse(p, s, t) {
    const o = { ...p }, m = s.mood, calmly = m === 'idle' || m === 'think' || m === 'smug' ? 1 : 0;
    if (calmly) { o.lid = m === 'smug' ? [0.05, 1] : [-0.1, -0.1]; o.pupil = 0.12; o.sag = 0.5; o.slant = 0; o.brow = [[17 + 2 * Math.sin(t * 1.1), -0.2], [19, -0.2]]; o.mouth = { w: 50, l: -14, r: -16, top: 5, open: 27 + 2 * Math.sin(t * 1.9), teeth: 1, box: 5, grit: 1 }; if (m === 'idle') { o.x = -14; o.y = 4; o.turn = 0.12 + 0.05 * Math.sin(t * 0.8); o.size = 1.05; o.yaw = 0; } }
    else if (m === 'windup' || m === 'attack') { if (m === 'windup') { o.mop = [p.mop[0], p.mop[1] - 30]; o.hand = [p.hand[0], p.hand[1] - 30]; o.y = p.y - 8; } o.lid = [0.12, 0.12]; o.mouth = { ...p.mouth, w: 32, l: 4, r: 4, open: 19, teeth: 1, box: 5, grit: 1 }; }
    return o;
  }
  /* where the mop stands when it rests: on the corner of the page. Across it stands on the edge of the desk, as far from his face as the window allows */
  const parked = () => { const v = Stage.view, q = corner(78, -44); if (v.side) { q.x = clamp(v.l + (v.flip ? 0 : v.safe.left / v.s * 0.4) - 4, -300, q.x - 78) + 78; if (!v.flip) q.x = Math.max(q.x, Math.min(-122, heart() + 24)); } return q; };
  /* and most of its strings lie to the right of your heart. The ones that would lie on it stay up on the desk */
  const heart = () => { const v = Stage.view; return (v.rest - v.cx - 9 * v.z) / v.s; };
  function frame(t, s0) {
    const s = working(s0, t); let p = G.pose(s, t); const jump = t === G.t && (s.mood !== G.mood || Math.abs(s.moodT - G.mt) > 0.05), dt = jump ? 9 : t - G.t, D = G.lag, calm = s.calm ? 0.35 : 1; G.t = t; G.mood = s.mood; G.mt = s.moodT;
    { const on = s.mood === 'idle' ? 1 : 0; G.idle = dt < 0 || dt > 0.3 || G.idle === undefined ? on : on ? Math.min(1, G.idle + dt / 0.5) : Math.max(0, G.idle - dt / 0.16); }
    const awake = 1 - smooth(0.3, 0.62, s.load || 0), see = notice(t, s) * awake, nap = asleep(t, s) * awake, still = 1 - see; p = nerves(p, s, t);
    const breath = Math.sin(t * 1.25), sway = Math.sin(t * 0.55), blow = s.hurt * s.hurt, hx = lerp(p.x + sway * 6 * calm, -8, see) + noise1(t * 40, 6) * 9 * blow * calm, hy = -190 + p.y - breath * 2.6 * calm * still + see * 30 + 20 * nap - 7 * blow - (s.beat || 0) * 2, a = lerp(p.turn + Math.sin(t * 0.55 - 0.5) * 0.03 * calm, 0.05, see) + 0.06 * Math.max(0, nap), k = p.size * BONES * (1 + see * 0.13), ca = Math.cos(a) * k, sa = Math.sin(a) * k;
    const q = parked(), lift = smooth(0, 1, s.lift) * p.stay, mx = lerp(p.mop[0], q.x, p.stay) - 26 * lift, my = lerp(p.mop[1], q.y, p.stay) - 108 * lift, aim = p.aim - 0.04 * lift + 0.022 * Math.sin(t * 0.47) * p.stay * calm, ux = Math.cos(aim), uy = Math.sin(aim);
    const two = [mx + ux * p.reach, my + uy * p.reach], afloat = smooth(0.4, 0.95, s.enraged) * (s.mood === 'dying' ? 1 - smooth(0.2, 1.7, s.moodT) : 1), rides = p.on > 0.5 ? afloat : 0, hand = [lerp(p.hand[0] + rides * (7 * Math.sin(t * 0.9) + 14), two[0], p.both), lerp(p.hand[1] + rides * (-22 + 5 * Math.sin(t * 1.7 + 4)), two[1], p.both) + (p.veil > 0.5 ? 0 : 84 * Math.sin(Math.PI * clamp(p.both)))];
    if (p.hair > 0.97) { if (!G.flying) { G.flying = true; G.falls++; } } else if (p.hair < 0.1) G.flying = false;
    const lx = D.hx(hx, dt) - hx, ly = D.hy(hy, dt) - hy, up = (x, y) => [hx + x * ca - y * sa, hy + x * sa + y * ca], top = up(1, -127), ask = [0, 0.15, -0.12, 0.2, -0.17][G.falls % 5] * (1 - p.hair), cap = { x: top[0] + clamp(lx * 0.2, -15, 15) + ask * 46, y: top[1] - 30 * p.hair + clamp(ly * 0.24, -16, 2), a: a * 0.9 + clamp(lx * 0.005, -0.25, 0.25) + ask };      // the clamp sits loose: his head moves, and it comes along. ask: and after a fright it never lands quite the way it was
    return G.now = { p, t, s, s0, afloat, calm, jump: dt < 0 || dt > 0.3, breath, see, nap, blow, hx, hy, a, k, up, cap, into: (x, y) => { const X = x - hx, Y = y - hy, d = k * k; return [(X * ca + Y * sa) / d, (Y * ca - X * sa) / d]; },
      lx, ly, kx: D.kx(hx, dt) - hx, ky: D.ky(hy, dt) - hy, jx: (D.jx(hx, dt) - hx) * still, jy: (D.jy(hy, dt) - hy) * still, mx: D.mx(mx, dt) - mx, my: D.my(my, dt) - my, mop: { x: mx, y: my, a: aim, ux, uy, lift }, rest: q, one: [mx + ux * p.grab, my + uy * p.grab], hand };
  }

  /* ================================================================ FACE */
  /* an eye with thirty-one years on it. The lid is a blind that is nearly down, the lower lid has let go, and you see the wet inside.
     e: x y r, top 0 open .. 1 shut, slant (+ angry), sag 0..1, look, pupil share of r. c: {lid, wet, white, ink, fold} */
  function lamp(g, d, e, c) {
    const { x, y, r } = e, sag = 11 * e.sag, top = clamp(e.top, -0.12, 1), h = y - r + 2 * r * top, a = e.slant * r * d;
    if (e.wince > 0.5) {                                               // screwed shut
      line(g, [[x - d * r * 0.9, y - 17, 1.6], [x + d * r * 0.1, y - 5, 7.4], [x + d * r * 0.8, y + 1, 8.6, 1], [x, y + 6, 7], [x - d * r * 0.8, y + 18, 1.4]].map((q) => [x * 2 - q[0], q[1], q[2], q[3]]), c.ink); for (const [u, v] of [[-10, -4], [2, 0], [14, -3]]) line(g, [[x - d * r * 1.02, y + u, 0.6], [x - d * (r * 1.24), y + u + v * 0.5, 3], [x - d * r * 1.5, y + u * 1.7, 0.6]], c.ink);
    } else {
      const socket = (k) => { g.beginPath(); g.moveTo(x - r * 1.1 - k, y); g.bezierCurveTo(x - r * 1.14 - k, y - r * 1.34 - k, x + r * 1.14 + k, y - r * 1.34 - k, x + r * 1.1 + k, y); g.bezierCurveTo(x + r * 1.1 + k, y + r * 1.1 + sag * 1.2 + k, x - r * 1.1 - k, y + r * 1.1 + sag * 1.2 + k, x - r * 1.1 - k, y); g.closePath(); };
      socket(3.4); g.fillStyle = c.ink; g.fill(); socket(0); g.fillStyle = c.wet; g.fill(); g.save(); socket(0); g.clip();
      dot(g, x, y, r + 2.4, r + 2.4, c.ink); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = c.white; g.fillRect(x - r, y - r, r * 2, r * 2);
      const p = Math.max(1.6, r * e.pupil), px = x + e.look.x * r * 0.56, py = y + e.look.y * r * 0.52 + 1; dot(g, px, py, p, p, c.ink); if (p > 4) dot(g, px - p * 0.34, py - p * 0.36, p * 0.3, p * 0.3, c.white); g.restore();
      if (top > 0.01) { g.beginPath(); g.moveTo(x - r * 1.3, y - r * 1.5); g.lineTo(x + r * 1.3, y - r * 1.5); g.lineTo(x + r * 1.3, h + a); g.quadraticCurveTo(x, h + r * 0.26, x - r * 1.3, h - a); g.closePath(); g.fillStyle = c.lid; g.fill(); { const k = pot === 'full' ? 0 : smooth(0.66, 0.98, top); if (k > 0) dot(g, x - r * 0.06, y + r * 0.62, r * 1.02, r * 0.95 * k, c.fill); } line(g, [[x - r * 1.3, h - a - 1, 4], [x, h + r * 0.13, 5.4], [x + r * 1.3, h + a - 1, 4]], c.ink); }
      g.restore(); if (top > 0.3) line(g, [[x - r * 0.96, y - r * 0.26, 1], [x, y - r * 0.68, 4.4], [x + r * 0.96, y - r * 0.26, 1]], c.ink);
    }
    const b = y + r + sag; line(g, [[x - r, b - 5, 1], [x - r * 0.1, b + 10, 5.6], [x + r * 1.04, b - 6, 1]], c.fold); line(g, [[x - r * 0.76, b + 9, 1], [x, b + 21, 4.6], [x + r * 0.84, b + 7, 1]], c.fold);       // two bags to an eye
  }
  /* m: w half width, l r corners (- is up), top the middle of the upper lip, open, teeth 0..1, box: 2 is a round hole, more is a letter box. His teeth are tiles. He did the bathroom at the same time */
  function gob(g, m, c) {
    const W = m.w, N = 16, box = m.box || 2.4, yt = (u) => lerp(u < 0 ? m.l : m.r, m.top, 1 - u * u), yb = (u) => yt(u) + Math.max(0, m.open) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), box)), 0.62);
    const path = (e) => { g.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; g.lineTo(u * (W + e), yt(u) - e * (0.35 + 0.65 * (1 - u * u))); } for (let i = N; i >= 0; i--) { const u = i / N * 2 - 1; g.lineTo(u * (W + e), yb(u) + e * (0.35 + 0.65 * (1 - u * u))); } g.closePath(); };
    path(m.open > 2 ? 4.6 : 2.8); g.fillStyle = c.ink; g.fill();
    { const z = Math.min(1, W / 26); for (const [d, y] of [[-1, m.l], [1, m.r]]) line(g, [[d * (W + 1), y - 7 * z, 0.6], [d * (W + 5 * z + 1), y + 2 * z, 3.6 * z + 0.4], [d * (W + 2), y + 12 * z, 0.6]], c.ink); }
    if (m.open < 4) { for (const [u, y] of [[-0.2, -10], [-0.55, 3.4], [0.36, 3.6]]) line(g, [[u * W - 0.6, yt(u) + y, 0.5], [u * W, yt(u) + y + 3.4, 2.2], [u * W + 0.8, yt(u) + y + 7, 0.5]], c.ink); return; }
    g.save(); path(0); g.clip(); if (m.open > 34) { dot(g, 2, yb(0) + 4, W * 0.72, m.open * 0.34, c.tongue); line(g, [[2, yb(0) - m.open * 0.24, 0.8], [3, yb(0) - 2, 3.6]], c.ink); if (box < 3) { line(g, [[1, yt(0) + 10, 5], [2, yt(0) + 28, 6]], c.tongue); dot(g, 2, yt(0) + 32, 6, 7, c.tongue); } }
    if (m.teeth > 0.05) {
      const grit = m.open < 30 || m.grit ? 1 : 0; g.fillStyle = c.teeth;          // every tooth has its place, 14.5 wide. A wider mouth shows more of them, at its corners
      const tile = (u0, u1, a, b) => { const e = 1.3; g.beginPath(); g.moveTo(u0 * W + e, a(u0) + e); g.lineTo(u1 * W - e, a(u1) + e); g.lineTo(u1 * W - e, b(u1) - e); g.lineTo(u0 * W + e, b(u0) - e); g.closePath(); g.fill(); }, mid = (u) => (yt(u) + yb(u)) / 2;
      for (let i = -5; i < 6; i++) { const u0 = Math.max(-1, (i - 0.5) * 14.5 / W), u1 = Math.min(1, (i + 0.5) * 14.5 / W); if ((u1 - u0) * W < 2.7) continue; g.fillStyle = i === 2 ? c.odd : c.teeth; tile(u0, u1, (u) => yt(u) - 2, (u) => (grit ? mid(u) : yt(u) + 15 * m.teeth)); g.fillStyle = c.teeth; if (grit) tile(u0, u1, (u) => (grit ? mid(u) : yb(u) - 12 * m.teeth), (u) => yb(u) + 2); }
    }
    g.restore();
  }

  /* The mop he wears: side, how far out it falls, how long. All of it comes out from under the clamp, goes over the edge and then straight down, whatever his head is doing. Side 0 hangs down in front.
     p.hair 1: it has left him. When the water is in, the ends lie on it and go wherever it goes */
  const HAIR = [[-1, 1, 146], [1, 1, 168], [-1, 0.42, 186], [1, 0.42, 212]], FRINGE = [[-1, 0.66, 118], [1, 0.4, 138], [0, -21, 38], [0, 16, 58]], STRAY = FRINGE.slice(2);
  function strands(g, Z, list, front) {
    const { p, t, up, lx, ly, calm, cap, k, afloat: wet } = Z, wild = p.hair, ca = Math.cos(cap.a) * k, sa = Math.sin(cap.a) * k, on = (x, y) => [cap.x + x * ca - y * sa, cap.y + x * sa + y * ca];
    list.forEach(([d, o, len], i) => {
      const w = Math.sin(t * 0.9 + i * 1.3) * 1.8 * calm;
      if (!d) { const q = on(o, 8), b = (o < 0 ? -1 : 1) * 1.5 * wild, f = (u) => [q[0] + Math.sin(b) * len * u + (lx * 0.5 + w) * u * u, q[1] + Math.cos(b) * len * u + ly * 0.4 * u]; cord(g, [q, f(0.33), f(0.66), f(1)], 17, K.yarn); return; }
      const r0 = on(d * (15 + o * 28), 7), r1 = front ? up(d * (36 + o * 26), -130 + o * 9) : up(d * (44 + o * 32), -134 + o * 8), r2 = front ? up(d * (66 + o * 24), -100 + o * 20) : up(d * (76 + o * 38), -100 + o * 30), bow = 4 * Math.sin(i * 2.7 + 1); if (front) r2[0] += d * 58 * k * Math.max(0, -d * Math.sin(Z.a));
      const b = cap.a + d * (1.1 + o * 0.8 - (front ? 0.3 : 0)) + 0.07 * hash(i * 7), ax = Math.sin(b), ay = -Math.cos(b), z = len * (front ? 0.5 : 0.62), kink = (i % 2 ? 1 : -1) * 3 + shiver(t + i, 34, 1.4), up_ = (u, q, n) => [lerp(q[0], r0[0] + ax * z * u - ay * n + lx * u * 0.8, wild), lerp(q[1], r0[1] + ay * z * u + ax * n + ly * u * 0.8, wild)];
      const f = (u) => {
        let X = r2[0] + bow * Math.sin(u * 4.4) + lx * u * u * 1.1 + w * u, Y = r2[1] + len * (1 + 0.42 * wet) * u + ly * u * 0.8; if (wild > 0.01) return up_(0.4 + u * 0.6, [X, Y], u === 0.7 ? kink : u === 0.4 ? -kink : 0);
        if (wet > 0.01) { const over = Y - tide(X, t, wet) + 5; if (over > 0) { X += d * over * 1.1 * wet; Y = lerp(Y, tide(X, t, wet) - 4 + 3 * hash(i), wet); } } return [X, Y];
      };
      cord(g, [r0, wild < 0.01 ? r1 : up_(0.2, r1, 0), wild < 0.01 ? r2 : up_(0.4, r2, 0), f(0.4), f(0.7), ...(wet > 0.01 ? [f(0.86)] : []), f(1)], 20, K.yarn);
    });
  }
  /* From half health on it is not cotton that comes out of the clamp. It runs, out of both ends and in a bow over his ears, and that is where the flood comes from.
     One fat stream a side, thick where a gulp is on its way down, and a thin one that got away. d, how far out it lands, how hard it starts, how fat */
  const JETS = [[-1, 150, 0.8, 3.4], [1, 152, 0.8, 3.4], [-1, 112, 0.5, 12.5], [1, 116, 0.5, 12.5]];
  function gush(g, Z) {
    const { t, cap, k, lx, ly, calm, afloat: wet } = Z, wild = Z.p.hair, ca = Math.cos(cap.a) * k, sa = Math.sin(cap.a) * k, Q = []; if (wet < 0.05) return;
    JETS.forEach(([d, far, up_, fat], i) => {
      const x0 = cap.x + d * 40 * ca, y0 = cap.y + d * 40 * sa + 3, p = [], reach = d * (far + 8 * Math.sin(t * 2.3 + i) * calm) * (0.6 + 0.4 * wet) * (1 + 0.3 * wild), vy = 150 * up_ * (1 + 1.4 * wild), fall = tide(x0 + reach, t, wet) - y0 + vy;
      for (let j = 0; j <= 17; j++) { const u = j / 17; p.push([x0 + reach * u + lx * u * u * 1.2, y0 - vy * u + fall * u * u + ly * 0.5 * u * (1 - u), Math.max(1.3, fat * wet * (0.55 + 0.5 * u + (0.08 + 0.2 * u) * Math.sin(j * 1.15 - t * (Z.s.calm ? 3 : 14) + i * 2.1)))]); }
      p.forEach((q, j) => { const a = p[Math.max(0, j - 1)], b = p[Math.min(17, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; q.push((b[1] - a[1]) / l, (a[0] - b[0]) / l); }); Q.push(p);
    });
    /* off: where in the stream, -1 .. 1, w(j): how wide there */
    const run = (p, off, w, j0 = 0, j1 = 17) => { for (let j = j0; j <= j1; j++) { const q = p[j], z = off * q[2] + w(q, j); g[j === j0 ? 'moveTo' : 'lineTo'](q[0] + q[3] * z, q[1] + q[4] * z); } for (let j = j1; j >= j0; j--) { const q = p[j], z = off * q[2] - w(q, j); g.lineTo(q[0] + q[3] * z, q[1] + q[4] * z); } g.closePath(); }, all_ = (fn, c) => { g.beginPath(); Q.forEach(fn); g.fillStyle = c; g.fill(); };
    all_((p) => run(p, 0, (q) => q[2] + 3.4), C.ink); all_((p) => run(p, 0, (q) => q[2]), C.accent); all_((p, i) => { if (i > 1) run(p, 0.62 * JETS[i][0], (q) => q[2] * 0.3); }, C.deep);
    all_((p, i) => { if (i < 2) return; for (const [o, off, w] of [[0, -0.52, 0.24], [0.5, -0.1, 0.15], [0.27, -0.74, 0.13]]) { const u = Stage.calm ? 0.3 : (t * 1.5 + o + i * 0.21) % 1.3 - 0.3, a = Math.max(0, Math.floor(u * 17)), b = Math.min(17, a + 6); if (b - a > 1) run(p, off * JETS[i][0], (q, j) => q[2] * w * Math.sin(Math.PI * (j - a) / (b - a)), a, b); } }, C.pale);
  }
  function clampOn(g, Z) { const q = Z.cap; at(g, q.x, q.y, q.a, Z.k, () => { G.screw.draw(g, C.pale, C.ink); G.screw.within(g, () => poly(g, [[6, -40], [24, -40], [24, 6], [1, 6], [1.6, -20]], C.accent)); line(g, [[-1.4, -38, 4.4], [1.6, -26, 3.4]], C.ink); for (const y of [-11.6, -16]) line(g, [[-7.4, y + 2.4, 1.4], [7.4, y, 2.8]], C.ink); G.bar.draw(g, K.clamp, C.ink); G.bar.within(g, () => { G.barSh.fill(g, C.deep); G.barHi.fill(g, C.pale); line(g, [[-60, 3.6, 2.4], [0, 3, 3.4], [44, 2.4, 2.4]], C.ink); }); for (const x of [-42, 32]) dot(g, x, -4, 3.2, 3.2, C.ink); }); }
  /* x, y, turn: it hangs from between his eyes, nearly straight down, and it comes last */
  const hung = (Z) => [lerp(Z.p.yaw, 0, Z.see) * 13, Z.p.nod * 10 - 12, -0.55 * Z.a - clamp(Z.jx * 0.007, -0.45, 0.45)];
  function nose(g, c) { G.nose.draw(g, c.fill, c.ink); G.nose.within(g, () => G.noseSh.fill(g, c.ink)); G.noseHi.fill(g, c.fill === C.pale ? C.accent : C.pale); G.nostril.fill(g, c.ink); }
  /* a blink takes him most of half a second */
  const heavy = (t, long = 0.44) => { const k = (t % 4.7 + 4.7) % 4.7 / long; return k < 1 ? Math.pow(Math.sin(k * Math.PI), 0.55) : 0; };
  const TIRED = [[9, 5], [26, -6], [48, -3], [66, 15], [74, 36]], ANGRY = [[7, 15], [25, 5], [46, -7], [64, -17], [80, -29]], SORRY = [[10, -13], [27, -14], [48, -4], [66, 16], [75, 38]];
  /* it grows, it lets go: [size, how far it has fallen] */
  const drip = (t, s) => { if (!(G.idle > 0) || s.calm) return null; const u = t % 7.3; if (u < 2.6 || u > 5.6) return null; const r = 6.6 * idling() * smooth(2, 5, u), f = Math.max(0, u - 5.1); return r < 2.8 ? null : [r, 1.5 * smooth(4.6, 5.1, u) + 900 * f * f]; };
  function head(g, Z) {
    const { p, t, s, hx, hy, a, k, jx, jy, see } = Z, c = K.skin, m = { ...p.mouth }, gx = Math.sin(a), gy = Math.cos(a), djx = (jx * gy + jy * gx) * 0.9 + gx * 8, djy = (jy * gy - jx * gx) * 0.7, Y = lerp(p.yaw, 0, see), drop = Math.max(0, m.open - 16) * 0.86;
    const flab = (x, y, o) => { const v = smooth(34, 140, y) * (0.35 + 0.65 * smooth(16, 70, Math.abs(x))), w = drop * smooth(84, 142, y) * (1 - 0.45 * smooth(34, 96, Math.abs(x))); o[0] = x * (1 - w * 0.0016) + djx * v; o[1] = y + djy * v + w; };
    g.save(); g.translate(hx, hy); g.rotate(a); g.scale(k, k);
    G.ear.draw(g, c.fill, c.ink);
    G.face.draw(g, c.fill, c.ink, flab); G.face.within(g, () => { G.dark.fill(g, c.ink, flab); }, flab);
    const ny = p.nod * 7; at(g, Y * 7, ny - 4 * see, 0, 1, () => { G.prune.fill(g, c.prune, flab); G.wrinkles.fill(g, c.fold); G.folds.fill(g, c.fold, flab); });
    // eyes
    const look0 = G.look(s, t, hx, hy), look = { x: lerp(lerp(look0.x, p.lead[0], p.lead[2]), 0.06, see), y: lerp(lerp(look0.y, p.lead[1], p.lead[2]), 0.3, see) }, shut = s.mood === 'dying' ? 1 : K.wet ? 0 : idling() * (1 - smooth(0, 0.1, see)), nap = Math.max(0, Z.nap);
    { const u = t % 7.3, q = !s.calm ? idling() * smooth(4.7, 4.85, u) * (1 - smooth(5.7, 5.9, u)) * (1 - see) : 0; look.y = lerp(look.y, 1, q); look.x = lerp(look.x, 0, q); }      // he watches it go
    if (s.talk > 0.05) { const q = Math.max(0, Math.sin(t * 9.5)) * (0.55 + 0.45 * Math.sin(t * 3.1)); m.open += s.talk * 6.5 * q * (m.open > 12 ? 1.6 : 1); m.w -= 4 * s.talk * q; if (s.mood === 'idle' && Math.sin(t * 0.9) > 0.35) { look.x = lerp(look.x, 0.95, s.talk); look.y = lerp(look.y, 0.5, s.talk); } }      // he hardly opens his mouth for it, and looks at the sign to see whether it agrees. It does
    for (const [i, d] of [[0, -1], [1, 1]]) lamp(g, d, { x: d * 35 + Y * 9, y: ny, r: 25 * (1 + 0.1 * see), top: lerp(Math.max(p.lid[i] + (1 - p.lid[i]) * nap, shut * heavy(t - i * 0.07, lerp(0.44, 0.2, smooth(0.3, 0.7, s.load || 0)))), -0.1, see), slant: p.slant * (1 - see), sag: p.sag, look: { x: lerp(look.x, -d * 1.16, p.cross), y: lerp(look.y, 0.12, p.cross) }, pupil: lerp(lerp(p.pupil, 0.27, p.cross), 0.13, see), wince: p.wince[i] }, c);
    for (const [i, d] of [[0, -1], [1, 1]]) {                          // his eyebrows are what was left of the mop
      const b = p.brow[i], x = Y * 8 + d * 3 * Math.max(0, -b[1]), y = -38 - b[0] + ny - 20 * see + 5 * nap, q = lerp(b[1], -0.1, see), to = q > 0 ? ANGRY : SORRY, u = Math.min(1.2, Math.abs(q)), e = 5, long = K.wet || q < 0 ? 1 : 1 - 0.17 * u; cord(g, TIRED.map((k, n) => [x + d * (lerp(k[0], to[n][0], u) * long - (n > 2 ? e * 0.5 : 0)) + (n > 3 ? jx * 0.1 : 0), y + lerp(k[1], to[n][1], u) - e * [0.4, 1, 0.7, 0.2, -0.3][n] + (n > 3 ? jy * 0.1 : 0)]), 18, K.yarn);
    }
    // mouth, nose
    at(g, Y * 9 + djx * 0.4, 118 + ny * 1.6 + djy * 0.4, 0, 1, () => { gob(g, m, c); });
    const [nx, nh, nr] = hung(Z); at(g, nx, nh, nr, 1, () => nose(g, c));
    const wet = drip(t, s); if (wet) at(g, nx - Math.sin(nr) * 105, nh + Math.cos(nr) * 105, -a, 1, () => { const [r, y] = wet; F.drop(g, 0, y + r * 1.2, r, Math.PI / 2, C.accent, c.ink); if (r > 3) dot(g, -r * 0.3, y + r * 1.1, r * 0.22, r * 0.36, C.pale); });
    if (p.sweat > 0.1) for (let i = 0; i < 2; i++) { const u = (t * 0.42 + i * 0.5) % 1, x = -68 + 4 * Math.sin(u * 6) - 14 * smooth(0.5, 1, u), y = -78 + u * 200; F.drop(g, x + (i ? 128 : 0), y, 6.4 * p.sweat * Math.min(1, u * 6, (1 - u) * 8), Math.PI / 2, C.accent, c.ink); }
    g.restore();
  }
  /* his other ear. It lies in front of the hair, and it is a little late as well */
  function farEar(g, Z) { const w = (x, y, o) => { const v = smooth(10, 66, y); o[0] = x + clamp(Z.kx * 0.12, -9, 9) * v; o[1] = y + clamp(Z.ky * 0.08, -6, 6) * v; }; at(g, Z.hx, Z.hy, Z.a, Z.k, () => { G.long.draw(g, K.skin.fill, C.ink, w); G.longLn.fill(g, C.ink, w); }); }
  /* ================================================================ MAN, all of him */
  const leftElbow = ({ p, one }) => [lerp(p.left[0], Math.min(p.left[0], one[0] - 92), p.stay), p.left[1]];        // on a wider phone the corner of the page is further away
  const withHim = (g, Z, fn) => { const y = Z.p.sink; if (y) { g.save(); g.translate(0, y); } fn(); if (y) g.restore(); };
  function him(g, t, s) {
    wear(s); const Z = frame(t, s), { p, hx, hy, a, k, up, hand } = Z;
    g.save(); if (p.sink) g.translate(0, p.sink);
    at(g, hx + 15, hy + 27, a * 0.7, k * 1.02, () => G.shadow.fill(g, C.ink));
    G.body.fill(g, C.ink); upper(g, OTHER, leftElbow(Z)); upper(g, SHOULDER, p.right, p.on);
    const wet = K.wet; if (wet) gush(g, Z); else strands(g, Z, HAIR, false); head(g, Z); strands(g, Z, wet ? STRAY : FRINGE, true); clampOn(g, Z);
    if (BT.Doodles) at(g, hx, hy, a, k, () => { const Y = p.yaw, m = p.mouth; BT.Doodles.draw(g, t, { eyes: [[-35 + Y * 9, p.nod * 7, 27], [35 + Y * 9, p.nod * 7, 27]], mouth: [Y * 9, 116 + m.top + p.nod * 11, Math.max(28, m.w)], chin: [0, 146 + Math.max(0, m.open - 16) * 0.86], brow: [0, -72, 50], top: [2, -118, 70, 60], k: 1 }); });
    farEar(g, Z);
    if (K.wet && !s.calm) for (let i = 0; i < 4; i++) { const u = (t * 0.7 + i * 0.27) % 1, q = up([-104, -78, 92, 112][i], [44, 78, 92, 70][i]); F.drop(g, q[0], q[1] + 44 + u * u * 120, 5.4 * Math.min(1, u * 5), Math.PI / 2, C.accent, C.ink); }      // he is not going to be dry again
    if (s.mood === 'hurt' && s.moodT < 1.1 && struck > 0.45) { const u = s.moodT, q = up(p.yaw * 9 - 14, 126), x = q[0] - 250 * u, y = q[1] - 330 * u + 560 * u * u; at(g, x, y, -u * 11, 1.1, () => { poly(g, [[-11, -10], [11, -11], [12, 11], [-10, 12]], C.ink); poly(g, [[-7.6, -7], [7.6, -7.6], [8.4, 7.6], [-7, 8.4]], C.pale); line(g, [[-4, -3, 0.6], [-3, -5, 2], [2, -5, 0.6]], C.accent); }); for (let i = 0; i < 4; i++) { const v = u * (0.7 + 0.22 * i), X = q[0] - (150 + 50 * i) * v, Y = q[1] - (190 + 70 * (i % 2)) * v + 520 * v * v, r = 6 * (1 - u); if (r > 1) F.drop(g, X, Y, r, Math.atan2(520 * v - 110, -150), C.accent, C.ink); } }
    g.restore();
    const e = smooth(0.2, 0.95, s.enraged) * (s.mood === 'dying' ? 1 - smooth(0.2, 1.7, s.moodT) : 1);
    signpost(g, Z); if (p.over < 0.5) { withHim(g, Z, () => other(g, Z)); mopping(g, Z); }
    if (e > 0) flood(g, t, e, s.wide || (Stage.view.side && Z.s.mood === 'dying') ? 3 : 1);
  }
  /* how high it stands at x */
  const tide = (x, t, e) => lerp(30, -30, e) + Math.sin(x * 0.026 + t * 1.7) * 4.6 + Math.sin(x * 0.061 - t * 2.3) * 2.2;
  function flood(g, t, e, wide) {        // wide: behind GO! more is seen than any window shows, and water does not stop in the middle of a desk
    const x0 = -430 * wide, x1 = 430 * wide, n = 44 * wide, m = 36 * wide, top = (d) => { for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); g.lineTo(x, tide(x, t, e) + d); } }, fill = (d, c, runs) => { g.beginPath(); top(d); g.lineTo(x1, 44); if (runs) for (let i = m - 1; i >= 0; i--) { const x = lerp(x0, x1, (i + 0.5) / m), l = 62 + 74 * Math.abs(hash(i * 5 + 2)) + 5 * Math.sin(t * 0.9 + i * 2); g.lineTo(x + 11, 46); g.quadraticCurveTo(x + 6, l * 0.7, x + 5, l); g.quadraticCurveTo(x, l + 8, x - 5, l); g.quadraticCurveTo(x - 6, l * 0.7, x - 11, 46); } g.lineTo(x0, 44); g.closePath(); g.fillStyle = c; g.fill(); };
    fill(-5, C.ink); fill(-1, C.foam); fill(5, C.wave); fill(17, C.water, 1);      // and it runs down the front of the desk
  }
  /* his left arm, and what it leans on */
  function other(g, Z) {
    const { p, t, s, hand } = Z, free = p.both < 0.5; arm(g, SHOULDER, p.right, free ? [hand[0] + (p.wring > 0.5 ? 30 : p.hug > HUG ? 42 : 1), hand[1] + 2] : [hand[0] + 40, hand[1] - 4], p.over > 0.5);
    if (free && p.on > 0.5) at(g, hand[0], hand[1] + 66, 0, 1, () => drape(g, (i) => { const u = (t % 5.2) * 2.6 - i * 0.42; return Z.see < 0.1 && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; }));
    else if (free && p.wring < 0.5 && !(p.hug > HUG)) at(g, hand[0], hand[1], p.wrist, 1, () => { const away = p.fingers.spread < 0.55; if (away) g.scale(-1, 1); glove(g, p.fingers, { back: away, down: [Math.sin(p.wrist), Math.cos(p.wrist)] }); });      // thrown up in the air you see the inside of it, and the thumb is on the side of his head
  }

  /* ================================================================ SIGN
     It has an opinion. For every mood: the word, and what the little man in the triangle is doing. o: hips x y, body, head, arms and legs [upper, lower] as angles (0 is up) */
  const SLIP = [3, -76, -0.66, 0.3, [-2, -1.2], [0.8, 1.7], [1.2, 0.9], [2.1, 1.5]], FLAT = [-5, -61, -1.52, 0, [-2.2, -2.7], [-0.9, -0.3], [1.5, 1.5], [1.72, 1.6]], PROUD = [0, -73, 0, 0.05, [-2.5, 2.2], [2.5, -2.2], [2.95, 3.14], [3.35, 3.14]];
  const SAYS = {
    idle: ['WET', (t) => { const u = t % 7.4, k = Math.sin(t * 9) * 0.16; return track(u, [[0, SLIP], [2.7, SLIP], [2.95, FLAT, true], [4.3, FLAT], [4.9, PROUD], [6.7, PROUD], [7.1, SLIP, true]]).map((q, i) => (u < 2.7 || u > 7 ? (i > 3 ? [q[0] + k * (i % 2 ? 1 : -1), q[1] + k] : q) : q)); }],
    smug: ['HA', (t) => { const k = Math.abs(Math.sin(t * 9)); return [0, -74 - 2 * k, 0.1, 0.5 * k, [-2.4, 2.4], [2.4, -2.4], [2.8, 3.3], [3.5, 3]]; }],
    think: ['HM', (t) => [0, -74, 0.05, 0.15, [-2.6, -0.5 + 0.2 * Math.sin(t * 9)], [2.7, 3.1], [2.95, 3.14], [3.35, 3.14]]],
    rattled: ['HEY', (t) => { const k = Math.sin(t * 24) * 0.2; return [0, -76, 0, 0, [-0.8 + k, -0.3], [0.8 - k, 0.3], [2.6, 3.2], [3.7, 3.1]]; }],
    hurt: ['OW', () => [-6, -62, -1.5, 0, [-0.9, -0.4], [-2.2, -2.6], [1.55, 1.5], [1.2, 2]]],
    dread: ['MOPS', null],
    windup: ['FEET', (t) => { const k = Math.abs(Math.sin(t * 8)); return [0, -74 - 5 * k, 0, 0, [-1.7, -1], [1.7, 1], [2.4 - 0.7 * k, 3.6], [3.9 + 0.7 * k, 2.7]]; }],
    attack: ['FEET', (t) => [0, -80, 0, 0, [-1.4, -0.7], [1.4, 0.7], [1.8, 3.6], [4.5, 2.7]]],
    roar: ['LOUD', (t) => [4, -73, -0.75, -0.6, [-2.6, -2.9], [-2.2, -2.6], [2.9, 3.3], [3.3, 3.1]]],
    dying: ['HOME', (t) => { const k = Math.sin(t * 5); return [-14 + (t * 7) % 34, -74, 0.1, 0, [2.8 + 0.4 * k, 2.4 + 0.4 * k], [3.5 - 0.4 * k, 3 - 0.4 * k], [3.14 + 0.5 * k, 3.4 + 0.3 * k], [3.14 - 0.5 * k, 3.4 - 0.3 * k]]; }],
    crossed: ['RUDE', () => [0, -74, 0, -0.2, [-2.2, 1.4], [2.2, -1.4], [2.95, 3.14], [3.35, 3.14]]],
    deep: ['DEEP', (t) => { const k = Math.sin(t * 5) * 0.4; return [0, -56, 0, 0, [-0.5 + k, -0.2 + k], [0.5 - k, 0.2 - k], [3, 3.1], [3.3, 3.1]]; }],
    load: ['UM', (t) => [Math.sin(t * 22), -74, 0, 0, [-2.4, 0.6], [2.4, -0.6], [2.95, 3.3], [3.35, 3]]],
  };
  function little(g, o, c) {
    const go = (x, y, a, l) => [x + Math.sin(a) * l, y - Math.cos(a) * l], [x, y, body, nod, aL, aR, lL, lR] = o, n = go(x, y, body, 13), h = go(n[0], n[1], body + nod, 7.4);
    for (const [q, r, l] of [[n, aL, 7.6], [n, aR, 7.6], [[x, y], lL, 8.6], [[x, y], lR, 8.6]]) { const e = go(q[0], q[1], r[0], l), f = go(e[0], e[1], r[1], l); line(g, [[q[0], q[1], 5], [e[0], e[1], 4.6], [f[0], f[1], 4.2]], c); }
    line(g, [[x, y + 1, 7], [n[0], n[1], 7.4]], c); dot(g, h[0], h[1], 4.7, 4.7, c);
  }
  function signpost(g, Z) {
    const { p, s, t, calm } = Z, q = p.sign, key = (s.load || 0) > 0.5 && (s.mood === 'idle' || s.mood === 'think' || s.mood === 'smug') ? 'load' : s.mood === 'idle' && s.enraged > 0.5 ? 'deep' : SAYS[s.mood] ? s.mood : 'idle', S = G.sg, afloat = Z.afloat, wx = 7 * afloat * Math.sin(t * 0.9), wy = -22 * afloat + 5 * afloat * Math.sin(t * 1.7 + 4), wr = afloat * (0.09 + 0.07 * Math.sin(t * 1.3));
    if (S.key !== key || Z.jump) { const u = (t - S.t) / 0.26; if (Z.jump || !S.key) { S.old = key; S.t = t - 9; } else if (!(u >= 0 && u < 0.5)) { S.old = S.key; S.t = u >= 0.5 && u < 1 ? t - 0.26 * (1 - u) : t; } S.key = key; } let u = clamp((t - S.t) / 0.26); if (t < S.t) u = 1; const show = u < 0.5 ? S.old : key, turn = u < 1 ? Math.cos(u * Math.PI) : -1, hop = Math.sin(u * Math.PI) * 16, chat = s.talk * Math.max(0, Math.sin(t * 9.5 - 0.9));
    at(g, 176 + q[0] + wx, 4 + q[1] - hop - 3 * chat + wy, 0.02 + q[2] + wr + 0.07 * chat, 1, () => {
      const wide = Math.max(0.1, Math.abs(turn)); at(g, 9, -1, 0.05, wide, () => G.sign.black(g, C.ink), 1); g.scale(wide, 1); G.board['0' + pot].draw(g);
      const man = (SAYS[show] || SAYS.idle)[1];
      G.warn.clip(g); if (man) little(g, man(t), C.hot); else for (const d of [-1, 1]) { line(g, [[d * 9, -92, 3.6], [d * 9, -70, 3.6]], C.hot); poly(g, [[d * 9 - 5, -72], [d * 9 + 5, -72], [d * 9 + 9, -58], [d * 9 - 9, -58]], C.hot); }
    });
    at(g, 176 + q[0] + wx, 4 + q[1] - hop - 3 * chat + wy, 0.02 + q[2] + wr + 0.07 * chat, Math.max(0.1, Math.abs(turn)), () => { const say = (SAYS[show] || SAYS.idle)[0]; word(g, say, 0, -33, say.length > 3 ? 25 : 28, -0.02, C.ink); }, 1);
  }

  /* ================================================================ MOP
     m: {x, y the clamp, a which way the stick goes from it}. The strings leave on the other side and gravity does the rest */
  const STRINGS = [], VEIL = [-1, 1, -0.83, 0.83, -0.66, 0.66, 0.5, 0.34, -0.12, 0.18, 0.03]; for (const first of [0, 1]) for (let i = first; i < 11; i += 2) STRINGS.push(i / 5 - 1);       // eleven fat ones
  function stick(g, m, from, to) { const a = [m.x + m.ux * from, m.y + m.uy * from], b = [m.x + m.ux * to, m.y + m.uy * to], nx = -m.uy, ny = m.ux, e = nx < 0 || (nx === 0 && ny < 0) ? -1 : 1; line(g, [[a[0] + nx * e, a[1] + ny * e, 18], [b[0] + nx * e, b[1] + ny * e, 18]], C.ink); line(g, [[...a, 11.5], [b[0] + m.ux * 1.5, b[1] + m.uy * 1.5, 11.5]], C.hot); line(g, [[a[0] - nx * e * 3, a[1] - ny * e * 3, 2.2], [b[0] - nx * e * 3, b[1] - ny * e * 3, 2.2]], C.pale); }
  /* all of it, twisted between two fists: every string goes round once more than it wants to */
  function wrung(g, A, M, B, w, tight, t) {
    const n = 7, at_ = (u) => { const v = 1 - u; return [v * v * A[0] + 2 * u * v * (2 * M[0] - (A[0] + B[0]) / 2) + u * u * B[0], v * v * A[1] + 2 * u * v * (2 * M[1] - (A[1] + B[1]) / 2) + u * u * B[1]]; }, fat = (u) => w * 0.5 * (1 - 0.2 * Math.sin(u * Math.PI) + 0.07 * Math.sin(u * 44)), edge = (s, e) => { for (let i = 0; i <= 14; i++) { const u = s > 0 ? i / 14 : 1 - i / 14, q = at_(u); g.lineTo(q[0], q[1] - s * (fat(u) + e)); } };
    for (const [e, c] of [[3.4, C.ink], [0, K.yarn.fill]]) { g.beginPath(); edge(1, e); edge(-1, e); g.closePath(); g.fillStyle = c; g.fill(); }
    g.save(); g.beginPath(); edge(1, 0); edge(-1, 0); g.closePath(); g.clip(); const lean = 26 + 12 * tight, z = (B[0] - A[0]) / n; for (const q of [0, 1]) { g.beginPath(); for (let i = -2; i <= n + 1; i++) { const x = A[0] + (i + 0.5 * tight) * z, y = at_(clamp((i + 0.5) / n))[1], h = w * 0.62; if (q) { g.moveTo(x - 2.6, y + h); g.quadraticCurveTo(x + lean * 0.42 - 1, y + 2, x + lean - 2.4, y - h); g.lineTo(x + lean + 2.4, y - h); g.quadraticCurveTo(x + lean * 0.42 + 1, y + 2, x + 2.6, y + h); } else { g.moveTo(x + z * 0.52, y + h); g.lineTo(x + z * 0.96, y + h); g.lineTo(x + z * 0.96 + lean, y - h); g.lineTo(x + z * 0.7 + lean, y - h); } g.closePath(); } g.fillStyle = q ? C.ink : K.yarn.cold; g.fill(); } g.restore();
  }
  function strings(g, Z) {
    const { p, t, mop: m, calm, hand } = Z, flat = Math.max(p.stay * (1 - m.lift), p.press), drag = p.press > 0.5 ? 1.7 : 0.7, nx = -Math.sin(m.a), ny = Math.cos(m.a), W = p.wring, stiff = p.stiff;
    const tight = clamp((p.mouth.open || 0) / 12), sag = 9 - 7 * tight, P = (k) => [lerp(m.x + 8, hand[0] - 6, k), lerp(m.y, hand[1], k) + Math.sin(k * Math.PI) * sag], tail = (i, k) => [hand[0] + 14 + k * (26 + 8 * hash(i * 5)) + 4 * Math.sin(i), hand[1] + (i - 4) * 3.4 * (1 - k * 0.4) + k * k * (30 + 7 * hash(i * 3)) + Z.my * 0.3 * k];
    const V0 = Stage.view, edge = V0.side && !V0.flip ? heart() + 12 : -9999;
    STRINGS.forEach((u, i) => {
      const under = i < 6 ? 1 : 0, r = Math.abs(u), h = hash(i * 9 + 4), h2 = hash(i * 5 + 1), b = m.a + Math.PI - u * p.fan, len = (80 + 24 * r + 13 * h + 9 * under) * p.long, dx = Math.cos(b) * len, dy = Math.sin(b) * len, far = 1 + 0.75 * clamp((1 - Math.sin(b)) / 2), hx = nx * u * 17, hy = ny * u * 17, sw = Math.sin(t * 1.15 + i * 1.9) * 2 * calm, lx = clamp(Z.mx * 0.9, -86, 86) + sw, ly = clamp(Z.my * 0.7, -70, 70), jag = (i % 2 ? 1 : -1) * 2.4 + Math.sin(t * 33 + i) * 1.4;
      const ex = dx * 0.62 * far + lx * far * far, ey = dy * 0.62 * far + len * 0.52 * far * far + ly * far * far, own = Math.hypot(dx * 0.62 * far, dy * 0.62 * far + len * 0.52 * far * far) + 12, taut = Math.min(1, own / (Math.hypot(ex, ey) || 1));      // they may fly, they may not stretch
      const hang = (k) => { const q = k * far, X = m.x - hx + (dx * 0.62 * q + lx * q * q) * taut, Y = m.y - hy + (dy * 0.62 * q + len * 0.52 * q * q + ly * q * q) * taut; if (!stiff) return [X, Y]; const z = k > 0.3 && k < 0.6 ? jag : k > 0.6 && k < 0.9 ? -jag : 0; return [lerp(X, m.x - hx + dx * 0.98 * k - dy / len * z, stiff), lerp(Y, m.y - hy + dy * 0.98 * k + dx / len * z, stiff)]; };
      /* on the page it slumps: down from the clamp, out over the paper, and the ends lie where they fell */
      const tap = flat > 0.9 && !p.press ? drum(t, Z.s, u) * 11 : 0, X = u * 66 + 3 + 2 * h2, Y = 67 - 8 * under - 15 * r * r + 5 * h - tap, slump = [[m.x - hx, m.y - hy], [m.x + X * 0.52, m.y + 15 + 4 * r], [m.x + X * 0.86, m.y + 30 - 4 * r], [m.x + X * 1.01 + lx * drag * 0.55, m.y + 0.5 * (32 + Y) + (p.press ? ly * drag * 0.3 : 0)], [m.x + X * 1.07 + 3 * h2 + lx * drag, m.y + Y + ly * (p.press ? drag * 0.6 : 0.4)]]; if (V0.side && !p.press) for (const e of slump) { const k = 1 - smooth(edge - 4, edge + 16, e[0]); e[1] = lerp(e[1] + 8 * smooth(0, 50, e[1] - m.y), Math.min(e[1], V0.b - 19 - 5 * h), k); }
      const to = VEIL[i] * p.wig[0], V = p.veil, low = p.wig[1] * (1 + 0.05 * h - 0.12 * Math.abs(VEIL[i])), hung = [[m.x + to * 0.1, m.y - 4], [m.x + to * 0.62, m.y + 6 + 26 * VEIL[i] * VEIL[i]], [m.x + to * 0.98, m.y + low * 0.26], [m.x + to + sw * 0.6 + Z.mx * 0.3, m.y + low * 0.56], [m.x + to * 1.02 + sw + Z.mx, m.y + low]];
      if (W > 0.5) return;                                              // from here on they are one rope
      cord(g, [0, 0.22, 0.48, 0.75, 1].map((k, n) => { const a = hang(k), c = slump[n], d = hung[n]; let x = lerp(a[0], c[0], flat), y = lerp(a[1], c[1], flat); if (V > 0) { x = lerp(x, d[0], V); y = lerp(y, d[1], V); } if (W > 0) { const z = W > 0.5 ? tail(i, k) : P(k); x = lerp(x, z[0], W); y = lerp(y, z[1], W); } return [x, y]; }), V > 0.5 ? lerp(16, 21, (p.wig[0] - 70) / 34) : 17, K.yarn);
    });
    if (W > 0.5) wrung(g, P(0), P(0.5), P(1), 38 - 9 * tight, tight, t);
    at(g, m.x, m.y, m.a + Math.PI / 2, 1, () => { G.clamp.draw(g, pot === 'full' ? K.clamp : C.pale, C.ink); G.clamp.within(g, () => G.clampSh.fill(g, C.ink)); dot(g, -12, 1, 3.4, 3.4, C.ink); dot(g, -12.6, 0.4, 1.6, 1.6, C.pale); });
  }
  /* a fist on something that runs in direction a. side -1: the right hand, its back wants to look left and up. 1: the other one. A stick has two ends, so a hand is turned round, never made into the other hand */
  function grasp(g, x, y, a, side, r) { const good = Math.sin(a) * side + Math.cos(a) * 0.8 >= 0; at(g, x, y, a + (good === side < 0 ? 0.5 : -0.5) * Math.PI, -side, () => fist(g, r), 1); }
  const HUG = 0.8;                                                     // from here on he has her by the hair
  const backOf = (a, side, d) => { const bx = Math.sin(a), by = -Math.cos(a), k = bx * side - by * 0.8 >= 0 ? 1 : -1; return [bx * k * d, by * k * d]; };
  function mopping(g, Z) {
    const { p, mop: m, one, hand } = Z, b = backOf(m.a, -1, 44), let_ = p.alone > 0.4, W = let_ ? [one[0] - 30 * p.alone, one[1] - 24 * p.alone] : [one[0] + b[0], one[1] + b[1] - 3];
    withHim(g, Z, () => arm(g, OTHER, leftElbow(Z), W, p.over > 0.5)); stick(g, m, 14, 520); if (p.wring > 0.5) strings(g, Z);
    if (let_) withHim(g, Z, () => at(g, W[0], W[1], 2.7 + 0.25 * Math.sin(Z.t * 3), 1, () => glove(g, LIMP, { back: true, down: [0, -1], shade: 0.75 + Math.PI }))); else grasp(g, one[0], one[1], m.a, -1);
    if (p.wring > 0.5) grasp(g, hand[0], hand[1], 0.05, 1, 15); else strings(g, Z); if (p.both >= 0.5) grasp(g, hand[0], hand[1], m.a, 1, p.over > 0.5 ? 0 : 9); if (p.hug > HUG) grasp(g, hand[0], hand[1], m.a, 1, 14);
    if (p.veil > 0.6) at(g, Z.hx, Z.hy, Z.a, Z.k, () => { const [x, y, r] = hung(Z); at(g, x, y, r, 1, () => nose(g, K.skin)); });      // it was always going to be the nose
  }
  /* it has been thirty-one years, and there is always more in it */
  function squeeze(g, Z) {
    const { p, t, mop: m, hand } = Z, k = clamp(p.mouth.open / 12); if (p.wring < 0.9) return; const x0 = m.x + 30, x1 = hand[0] - 40;
    for (let i = 0; i < 7; i++) { const u = (t * (1.1 + 0.25 * hash(i)) + i * 0.29) % 1, x = lerp(x0, x1, 0.5 + 0.46 * hash(i * 7)), y = m.y + 16 + u * u * 74, r = (4 + 2.6 * k) * Math.min(1, u * 5); if (y < 26) F.drop(g, x, y, r, Math.PI / 2, C.accent, C.ink); else { const q = (y - 26) / 32; dot(g, x, 26, 5 + 13 * q + 2.4, (2 + 3.6 * q) * (1 - q * 0.4) + 2.2, C.ink); dot(g, x, 26, 5 + 13 * q, (2 + 3.6 * q) * (1 - q * 0.4), C.accent); } }
  }
  function hisHand(g, t, s) {
    wear(s);     const Z = G.now && G.now.t === t && G.now.s0 === s ? G.now : frame(t, s), p = Z.p;
    if (p.over > 0.5) { if (W.live) { g.save(); Stage.page(g); push(g, t, t - W.t0); g.restore(); } other(g, Z); mopping(g, Z); return; }
    if (p.wring > 0.5) squeeze(g, Z);
    if (p.stay > 0.5) { const m = Z.mop, on = 1 - smooth(4, 34, Math.hypot(m.x - Z.rest.x, m.y - Z.rest.y) + Math.abs(Z.my) * 0.7); if (on > 0.05) dot(g, Z.rest.x + 9, Z.rest.y + 50, 70 * on, 25 * on, C.ink); stick(g, m, 14, 40); strings(g, Z); if (m.lift > 0.5 && !s.calm) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i * 0.37) % 1, y = m.y + 92 + u * u * 70; if (y < 34) F.drop(g, m.x + [4, -16, 17][i], y, 4.4 * Math.min(1, u * 6), Math.PI / 2, C.accent, C.ink); } }
  }

  /* ================================================================ SWIPE
     It is one long swipe. SWEEP holds the seconds, and both his arms and the page read it: up, slap, wait for it, go, off the edge. The row is marked by the page, before; he only does the work */
  const SWEEP = { dur: 1.3, lift: 0.17, slap: 0.24, go: 0.35, end: 0.87, off: 1.0 }, WAY = { A: [-152, -118], B: [184, -118], z: 84, ux: 1, uy: 0 };      // WAY: when nobody has said which row
  const W = { key: '', t0: -9, lane: null, live: false, seen: -9 };
  const gone = (u) => { const k = clamp((u - SWEEP.go) / (SWEEP.end - SWEEP.go)); return k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); };      // how much of the way is behind the mop
  function lane(a) {
    const wide = a.wide || 1;
    const c = a.cells || [], z = a.size || (c[0] && c[0].size) || 84, isRow = a.row !== undefined && a.row !== null ? true : a.col !== undefined && a.col !== null ? false : c.length < 2 || c[0].r === c[1].r;
    const x0 = a.x0 !== undefined ? a.x0 : c.length ? Math.min(...c.map((q) => q.x)) - z / 2 : -152, y0 = a.y0 !== undefined ? a.y0 : c.length ? Math.min(...c.map((q) => q.y)) - z / 2 : -168, n = isRow ? a.cols || c.length || 4 : a.rows || c.length || 4;
    const k = (wide - 1) / 2 * z + (isRow ? (a.row !== undefined && a.row !== null ? y0 + z * (a.row + 0.5) : c.length ? c[0].y : y0 + z / 2) : a.col !== undefined && a.col !== null ? x0 + z * (a.col + 0.5) : c[0].x);
    let A = isRow ? [x0, k] : [k, y0], B = isRow ? [x0 + z * n, k] : [k, y0 + z * n]; const back = a.dir < 0; if (back) [A, B] = [B, A];
    return { A, B, z, n, wide, row: isRow, back, len: z * n, ang: Math.atan2(B[1] - A[1], B[0] - A[0]), corner: isRow ? k - z < y0 : k - z < x0, ux: Math.sign(Math.round(B[0] - A[0])), uy: Math.sign(Math.round(B[1] - A[1])) };
  }
  /* what lay in the row, on its way out. It gets fatter the further it is pushed. x along the lane, y across */
  function sludge(g, x, z, k, t) {
    const n = 11, fat = z * (0.14 + 0.36 * k), q = [], R0 = rnd(Math.floor(t * 18) + 3), h = z * (0.34 + 0.14 * Math.min(1, k * 4)); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, b = Math.sqrt(Math.max(0, 1 - u * u * 0.86)); q.push([x + z * 0.12 + fat * b * (0.9 + 0.32 * (i % 2)) + R0() * 3, u * h]); }
    const body = (e, dx, c) => { g.beginPath(); g.moveTo(x - z * 0.12, -h * 0.94 - e); q.forEach((p, i) => { const o = q[i - 1]; if (!o) g.lineTo(p[0] + e - dx, p[1] - e); else g.quadraticCurveTo(o[0] + (e + fat * 0.3) * (i % 2 ? 1 : 0.7) - dx, (o[1] + p[1]) / 2, p[0] + e * 0.9 - dx, p[1] + (i === n ? e : 0)); }); g.lineTo(x - z * 0.12, h * 0.94 + e); g.closePath(); g.fillStyle = c; g.fill(); };
    body(4.4, 0, C.ink); body(0, 0, '#1729b4'); body(0, fat * 0.62, C.ink); line(g, [[x + z * 0.1 + fat * 0.3, -h * 0.72, 1], [x + z * 0.12 + fat * 0.92, -h * 0.12, 3 + 5 * k], [x + z * 0.1 + fat * 0.5, h * 0.62, 1]], '#d3231b'); line(g, [[x + z * 0.12 + fat * 0.7, -h * 0.66, 0.6], [x + z * 0.12 + fat * 0.94, -h * 0.42, 3.6], [x + z * 0.12 + fat, -h * 0.18, 0.6]], C.pale);
    for (let i = 0; i < 7; i++) { const u = R0() * 2 - 1, d = R0(), r = (2 + 5 * R0()) * (0.5 + k); dot(g, x + z * 0.16 + fat * 1.1 + d * z * (0.16 + 0.3 * k), u * h * 1.06, r + 2, r + 2, C.ink); dot(g, x + z * 0.16 + fat * 1.1 + d * z * (0.16 + 0.3 * k), u * h * 1.06, r, r, i % 3 ? '#1729b4' : '#d3231b'); }
  }
  /* page space, as long as the page likes. a: {stage: 'fire', row | col, wide, dir, size, x0, y0, rows, cols}: his mood does not matter, he does it (see working) */
  function twist(g, t, a) {
    if (!a || !(a.stage === 'fire' || a.fired) || ((a.row === undefined || a.row === null) && (a.col === undefined || a.col === null))) { W.live = false; return; }
    const key = [a.row, a.col, a.dir, a.wide].join(); if (key !== W.key || t < W.seen || t - W.seen > 0.6) { W.key = key; W.t0 = t; W.lane = lane(a); } W.live = true; W.seen = t; if (t - (G ? G.t : -9) > 0.3) push(g, t, t - W.t0);        // nobody is up there to hold it: a page without him
  }
  /* what the mop has in front of it, over the marks */
  function push(g, t, u) {
    const l = W.lane; if (u < SWEEP.slap || u > SWEEP.off + 0.3) return; const k = gone(u), z = l.z; g.save(); g.translate(l.A[0], l.A[1]); g.rotate(l.ang); g.scale(1, l.wide * (!l.row !== l.back ? -1 : 1));
    if (u < SWEEP.go) { const q = (u - SWEEP.slap) / (SWEEP.go - SWEEP.slap); for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + 0.3, d = z * (0.34 + 0.5 * outCubic(q)), r = 9 * (1 - q) * z / 88; if (r > 3) { dot(g, z * 0.1 + Math.cos(b) * d, Math.sin(b) * d, r + 2.4, r + 2.4, C.ink); dot(g, z * 0.1 + Math.cos(b) * d, Math.sin(b) * d, r, r, C.accent); } } }
    if (u >= SWEEP.go && u < SWEEP.end) sludge(g, k * l.len + z * 0.2, z, k, t);
    else if (u >= SWEEP.end) { const q = (u - SWEEP.end) / (SWEEP.off + 0.3 - SWEEP.end), Q = rnd(7); for (let i = 0; i < 12; i++) { const v = Q.range(0.5, 2.6), b = Q.range(-0.7, 0.7), r = Q.range(7, 12) * (1 - q) * z / 88; if (r < 3) continue; const x = l.len + Math.cos(b) * v * q * z * 1.5, y = Math.sin(b) * v * q * z * 1.7 + Q.range(-0.4, 0.4) * z; dot(g, x, y, r + 2.4, r + 2.4, C.ink); dot(g, x, y, r, r, ['#1729b4', '#1729b4', '#d3231b', C.accent][i % 4]); } }
    g.restore();
  }
  /* where the mop and both his hands are, u seconds into it. The stick swings from one side of his face to the other, and the hands stay under his chin */
  function swing(u) {
    const l = (W.live && W.lane) || WAY, k = gone(u), v = u > SWEEP.end ? clamp((u - SWEEP.end) / (SWEEP.off - SWEEP.end)) : 0, on = [lerp(l.A[0], l.B[0], k) + l.ux * l.z * (0.12 + v * 0.9), lerp(l.A[1], l.B[1], k) + l.uy * l.z * (0.12 + v * 0.7)], q = Stage.view.side ? { x: on[0], y: -12 } : Stage.pageToScene(on[0], on[1]), rest = parked();      // across the page is out of his reach: there he mops the edge of the desk
    const high = track(u, [[0, 0], [SWEEP.lift, 96], [SWEEP.slap, -6, true], [SWEEP.go, 0], [SWEEP.end, 0], [SWEEP.off, 74, true], [SWEEP.dur, 0]]), way = smooth(0, SWEEP.lift, u) * (1 - smooth(SWEEP.off, SWEEP.dur, u)), x = lerp(rest.x, q.x, way), y = lerp(rest.y, q.y - 40, way) - high;
    const px = q.x * 0.42 - 34, py = Math.min(-250, y - 230), aim = lerp(-1.75, Math.atan2(py - y, px - x), way), low = -30 + 0.2 * Math.max(0, y), d = Math.max(46, (y - low) / Math.max(0.4, -Math.sin(aim))), run = clamp((u - SWEEP.go) / (SWEEP.end - SWEEP.go)), hit = u > SWEEP.slap ? Math.exp(-(u - SWEEP.slap) * 12) : 0, side = clamp(q.x / 200, -1, 1), grim = smooth(SWEEP.lift, SWEEP.slap, u) * (1 - smooth(SWEEP.end, SWEEP.off, u)), hx = lerp(-34, -12 - side * 26, way), gx = x + Math.cos(aim) * (d + 24);      // gx: where his hands are. An elbow comes along when they go to the other side, no arm gets longer
    return { mop: [x, y], stay: 0, aim, grab: lerp(76, d + 47, way), reach: d, press: u > SWEEP.slap - 0.02 && u < SWEEP.end + 0.02 ? 1 : 0, over: 1, x: hx, y: -40 * way + 14 * hit - high * 0.08, turn: lerp(0.24, side * 0.22, way), yaw: side * 0.6 * way, lead: [clamp((q.x - hx) / 240, -1, 1), 0.8, way], mouth: { w: 25 + 5 * grim, l: 6 + 4 * grim, r: 6 + 4 * grim, top: -2, open: 13 * way + 8 * grim, teeth: 1, box: 5 }, brow: [[-8 - 3 * grim, 0.8 + 0.25 * grim], [-8 - 3 * grim, 0.8 + 0.25 * grim]], left: [lerp(-250, clamp(gx - 206, -236, -92), way), lerp(-84, lerp(-92, -44, clamp((gx + 30) / 144)), way)], right: [lerp(268, clamp(gx + 206, 92, 244), way), lerp(-142, lerp(-92, -44, clamp((38 - gx) / 152)), way)], sign: [130 * way, -52 * Math.sin(Math.PI * clamp((run - 0.35) / 0.6)), 0.12 * Math.sin(run * 9) * way], hand: [176, -198] };
  }

  /* ================================================================ */
  const student = (g, t, s) => twice(g, s, () => him(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => hisHand(g, t, s));
  function build() {
    L = {}; for (const [k, dark] of [['room', 0], ['night', 1]]) for (const [n, which] of [['', 'bare'], ['Lamp', 'dusk'], ['Full', 'full']]) L[k + n] = Stage.crisp((g, v) => dyed(which, () => tiles(g, v, dark)));
    L.door = Stage.crisp((g, v) => dyed('full', () => doorway(g, v, 0))); L.shut = Stage.crisp((g, v) => dyed('full', () => doorway(g, v, 1)));
    buildMan(); G.sg = { key: null, t: -9 }; const deep = below(); (deep ? L.door : L.room).paint(); G.sprites.forEach((q) => { if ((q.pot === 'full') === deep) q.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); G.sprites.forEach((s) => s.free()); R = G = L = null; W.lane = null; W.live = false; W.key = ''; W.seen = -9; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.grout = { moods: ['crossed'], solo: true, sleeve: true, palette: PALETTE, build, free, classroom, student, studentHand, twist, sweep: { dur: SWEEP.dur, hit: SWEEP.go / SWEEP.dur, when: (i, n) => { const k = (i + 0.35) / n, e = k < 0.5 ? Math.sqrt(k / 2) : 1 - Math.sqrt((1 - k) / 2); return lerp(SWEEP.go, SWEEP.end, e); } } };
})(window.BT = window.BT || {});

/* TIC TAC GO: Detention. Gwen, hall monitor. She has never broken a rule and has never been invited anywhere.

     LETTERS  the town's stencil: everything written round here
     SIGN     STOP on one side. The other side depends on how the fight is going
     HALL     the corridor, by day and with the alarm on
     GWEN     poses, parts, draw. Seen from below, like a monument to herself
     YOU      small, blue, in both of her lenses. You act as much as she does
   Nobody sees her eyes unless something has gone wrong: until then the lenses do the acting, and so do you in them.
   When half her health is gone the hair comes out of its band. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, noise1, seed, merge, form, blot, brush, feather, hatch, bristles, sample, normals, area } = BT.Ink.knife;
  const F = BT.Figure, { KEEP, at, dot, line, tube, combed, track, lay, corner } = F, Stage = BT.Stage;
  /* across the page ends the window earlier than any upright phone does: this much closer everything on their other side has to come, 0 .. -34, so that one sees what they hold */
  const tight = () => { const v = Stage.view; return v.side ? Math.max(-34, Math.min(0, (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) - 237)) : 0; };
  /* Where the hand lies. Upright: dx, dy from the corner of the page. Across it lies on the lower edge of their window, to the right of your heart: out is how far it is from its middle to the left of the finger next to the little one, which has to be seen.
     most: no further in than that, or it lies on the mouth. On a small glass one sees more of them below the mouth, and it may go further. With the left thumb there is no heart on that side, and half of it is what has to stay in the window. There the candy lies closer too, and it reaches less far over the edge */
  const beside = (dx, dy, o) => {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return q; const room = Math.max(0, q.y - dy + 30) * (o.room || 2.8); q.y -= v.flip ? 0 : room * 0.1;
    q.x = v.flip ? Math.max(dx - 300, Math.min(q.x, (v.pr - v.cx) / v.s + o.half)) : Math.min(o.most + room, (v.rest - (v.short ? 10 : 18) * v.z - v.cx) / v.s + o.out); return q;
  };
  /* how far to the side a hand goes that lets go. Across the window begins further left, and it leaves through the edge */
  const away = (x) => { const v = Stage.view; return v.side ? Math.max(190, x - v.l + 110) : 190; };
  /* across only the fingers go over the edge of their window: what is left of x, a sleeve or an arm, ends there. gone 0..1: the whole hand goes down behind it. The edge is taken in whole pixels, or a sleeve leaves a grey hair on it */
  const edge = () => { const v = Stage.view; return (v.hero[3] - v.desk) / v.s; };
  const sleeveless = (g, x, gone) => { if (!Stage.view.side) return; const y = edge(), w = y + (1 - gone) * 90; g.beginPath(); [[-3e3, -3e3], [3e3, -3e3], [3e3, w], [x, w], [x, y], [-3e3, y]].forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.clip(); };
  const HERS = { half: 64, out: 110, most: -92 };

  const PALETTE = { ink: '#10130f', deep: '#2f6b4f', hot: '#e5391d', accent: '#ffb800', pale: '#f4efdd' }, INK = '#14100f', BONE = '#f3ecdc', BLUE = '#1729b4';
  /* Two pots of paint, like the boy in the next room: the whole fight is ink on bone, and what she is really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything
     that is painted asks it at that moment; what is painted ahead and kept says with dyed() which of the two it is. Blue is you: that is never anybody's business */
  const POT = {
    bare: { ink: INK, pale: BONE, cloth: INK, nap: BONE, strand: BONE, edge: BONE, stop: INK, slow: BONE, go: INK, rim: BONE, sky: BONE, sun: BONE, sash: BONE, heart: BONE, star: BONE, tongue: BONE, vein: INK, iris: BONE, brace: BONE, pea: INK, line: BONE, flush: INK, dim: '#2b2421', far: '#3d3530', wall: '#201a18', door: INK, lit: BONE, pool: BONE, exit: BONE, tell: INK, tape: BONE, back: [BONE, BONE, BONE, BONE], note: [BONE, BONE, BONE, INK], word: [INK, INK, INK, BONE] },
    dusk: { lit: PALETTE.hot, exit: PALETTE.hot, tell: BONE },       // ink on bone, and only the light over the way out is red
    full: { ink: INK, pale: PALETTE.pale, cloth: PALETTE.deep, nap: INK, strand: PALETTE.deep, edge: PALETTE.deep, stop: PALETTE.hot, slow: PALETTE.accent, go: PALETTE.deep, rim: PALETTE.accent, sky: PALETTE.hot, sun: PALETTE.accent, sash: PALETTE.accent, heart: PALETTE.hot, star: PALETTE.accent, tongue: PALETTE.hot, vein: PALETTE.hot, iris: PALETTE.hot, brace: PALETTE.accent, pea: PALETTE.hot, line: INK, flush: PALETTE.hot, dim: '#1d4433', far: '#2f6b4f', wall: '#1d4433', door: PALETTE.deep, lit: PALETTE.hot, pool: PALETTE.pale, exit: PALETTE.accent, tell: INK, tape: PALETTE.accent, back: [PALETTE.hot, PALETTE.accent, PALETTE.hot, PALETTE.pale], note: [PALETTE.pale, PALETTE.accent, PALETTE.pale, PALETTE.hot], word: [PALETTE.hot, INK, INK, PALETTE.pale] },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  const SKIN = () => ({ fill: C.pale, ink: C.ink, nail: C.pale, hi: C.pale });
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const heap = (...list) => ({ fill: (g, c, w) => { for (const q of list) q.fill(g, c, w); } });       // like merge, for what lies on top of each other: in one path two strokes that run in opposite directions cut holes into each other

  /* how hard this blow was, .35 .. 1: s.hurt fades in half a second, the face lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* Figure.poser, but not everything at once: glasses and brows first, then the head, then what she holds, the shoulders last. And a move that has
     the time for it goes a little the other way before it goes. Hit twice in a row: she stays in the grimace.
     And if it ends while she is still behind her sign, both hands take it down first, and only then she salutes */
  const AFTER = { x: 0.03, y: 0.03, turn: 0.04, yaw: 0.02, tip: 0.03, size: 0.03, rise: 0.07, lean: 0.08, sign: 0.05, spin: 0.05, hand: 0.04, wrist: 0.06, fingers: 0.07, elbow: 0.02, flare: 0.08, stray: 0.1 };
  /* what moves but does not bend is painted once and stamped, one picture for every kind it comes in and for either pot. cel(list, kinds, draw(g, kind), box, zoom) -> own(kind): the picture for the pot the brush is in. They go on a list, and are let go with the scene */
  const cel = (list, kinds, draw, box, zoom = 1.2) => { const o = {}; for (const c of kinds) for (const which of TONES) list.push(o[c + which] = Object.assign(F.sprite((g) => dyed(which, () => draw(g, c)), box, { still: true, zoom }), { pot: which })); const own = (c) => o[c + pot]; own.live = draw; return own; };
  function acting(poses, speed) {
    let now = null, from = null, mood = null, was = 0, held = null; const goal = (m, s, t) => { const p = poses[m]; return m === 'idle' ? (s.enraged > 0.45 ? F.mix(poses.idle, WORSE, smooth(0.45, 1, s.enraged)) : poses.idle) : F.mix(poses.idle, typeof p === 'function' ? p(s.moodT, t, s) : p, 1); };
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle'; if (m !== mood || s.moodT < was) { from = m === 'hurt' && mood === 'hurt' ? null : now && Object.assign({}, now, { spin: now.spin - 2 * Math.round(now.spin / 2 - 0.01) }); held = m === 'dying' && now && now.clutch > 0.5 ? { sign: now.sign.slice(), spin: from.spin } : null; mood = m; } was = s.moodT;
      const d = speed[m] || 0.36, to = goal(m, s, t), slow = d >= 0.2; if (held && s.moodT < 0.5) { const v = held.sign, k = smooth(0.04, 0.3, s.moodT); to.leave = 1; to.spin = held.spin; to.sign = [v[0], lerp(v[1], 150, k * k), v[2], v[3]]; to.front = to.clutch = s.moodT < 0.32 ? 1 : 0; if (!to.front) to.sign[1] = 220; }
      if (!from || s.moodT >= d + 0.1) return (now = to);
      now = {}; for (const key in to) { const k = clamp((s.moodT - (slow ? AFTER[key] || 0 : 0)) / d); now[key] = F.mix(from[key], to[key], !slow ? k : k < 0.17 ? -0.06 * Math.sin(Math.PI * k / 0.17) : outBack((k - 0.17) / 0.83)); }
      return now;
    };
  }
  /* a value that comes after the one it is tied to and swings past it. After a jump in time it is simply there */
  function spring(k, d) {
    let x = null, v = 0, last = 0, goal = 0;
    return (t, to) => { const dt = t - last, moved = to !== goal; last = t; goal = to; if (x === null || dt < 0 || dt > 0.3 || (!dt && moved)) { x = to; v = 0; return x; } for (let n = Math.ceil(dt / 0.008), h = dt / n, i = 0; i < n; i++) { v += ((to - x) * k - v * d) * h; x += v * h; } return x; };
  }

  let H = null, G = null, L = null;                                   // hall, Gwen, layers

  /* ================================================================ LETTERS
     One stencil, cut with a knife, 60 high: [width, outline, hole] */
  const HOLE_P = '11,11! 17,11! 19,13! 19,24! 17,26! 11,26!', HOLE_O = '13,11! 17,11! 19,14! 19,46! 17,49! 13,49! 11,46! 11,14!';
  const CUT = {
    S: [30, '30,20! 30,9! 22,0! 8,0! 0,9! 0,26! 8,34! 19,37! 19,47! 17,49.5! 13,49.5! 11,47! 11,40! 0,40! 0,51! 8,60! 22,60! 30,51! 30,33! 22,26! 11,23! 11,13! 13,10.5! 17,10.5! 19,13! 19,20!'],
    T: [30, '0,0! 30,0! 30,11! 20.6,11! 20.6,60! 9.4,60! 9.4,11! 0,11!'], O: [30, '8,0! 22,0! 30,9! 30,51! 22,60! 8,60! 0,51! 0,9!', HOLE_O],
    P: [30, '0,0! 22,0! 30,9! 30,28! 22,37! 11,37! 11,60! 0,60!', HOLE_P], R: [31, '0,0! 22,0! 30,9! 30,27! 24,34.5! 31,60! 19.6,60! 13.8,37! 11,37! 11,60! 0,60!', HOLE_P],
    U: [30, '0,0! 11,0! 11,46! 13,49! 17,49! 19,46! 19,0! 30,0! 30,51! 22,60! 8,60! 0,51!'], N: [31, '0,0! 11,0! 20,31! 20,0! 31,0! 31,60! 20,60! 11,29! 11,60! 0,60!'],
    G: [30, '30,20! 30,9! 22,0! 8,0! 0,9! 0,51! 8,60! 22,60! 30,51! 30,28! 15,28! 15,38! 19,38! 19,46! 17,49! 13,49! 11,46! 11,14! 13,11! 17,11! 19,14! 19,20!'],
    L: [27, '0,0! 11,0! 11,49! 27,49! 27,60! 0,60!'], W: [42, '0,0! 11,0! 14,36! 17,14! 25,14! 28,36! 31,0! 42,0! 36,60! 24.6,60! 21,37! 17.4,60! 6,60!'],
    H: [30, '0,0! 11,0! 11,24! 19,24! 19,0! 30,0! 30,60! 19,60! 19,35! 11,35! 11,60! 0,60!'], A: [32, '10,0! 22,0! 32,60! 20.6,60! 19,48! 13,48! 11.4,60! 0,60!', '14.4,38! 17.6,38! 16,20!'],
    M: [38, '0,0! 12,0! 19,28! 26,0! 38,0! 38,60! 27.5,60! 27.5,29! 21.5,50! 16.5,50! 10.5,29! 10.5,60! 0,60!'], I: [11, '0,0! 11,0! 11,60! 0,60!'],
    E: [27, '0,0! 27,0! 27,11! 11,11! 11,24! 24,24! 24,35! 11,35! 11,49! 27,49! 27,60! 0,60!'], F: [26, '0,0! 26,0! 26,11! 11,11! 11,24! 23,24! 23,35! 11,35! 11,60! 0,60!'], K: [32, '0,0! 11,0! 11,22! 19,0! 31,0! 20.4,27! 32,60! 20,60! 11,35! 11,60! 0,60!'], ' ': [15, ''],
    1: [20, '8,0! 18,0! 18,60! 7,60! 7,17! 0,20! 0,8!'], 2: [30, '0,20! 0,9! 8,0! 22,0! 30,9! 30,25! 13,49! 30,49! 30,60! 0,60! 0,48! 19,22! 19,13! 17,10.5! 13,10.5! 11,13! 11,20!'],
    3: [30, '0,18! 0,9! 8,0! 22,0! 30,9! 30,24! 25,30! 30,36! 30,51! 22,60! 8,60! 0,51! 0,41! 11,41! 11,47! 13,49.5! 17,49.5! 19,47! 19,38! 16,35! 10,35! 10,25! 16,25! 19,22! 19,13! 17,10.5! 13,10.5! 11,13! 11,18!'],
    C: [30, '30,20! 30,9! 22,0! 8,0! 0,9! 0,51! 8,60! 22,60! 30,51! 30,40! 19,40! 19,46! 17,49! 13,49! 11,46! 11,14! 13,11! 17,11! 19,14! 19,20!'], D: [30, '0,0! 22,0! 30,9! 30,51! 22,60! 0,60!', '11,11! 17,11! 19,14! 19,46! 17,49! 11,49!'], V: [32, '0,0! 11,0! 16,36! 21,0! 32,0! 22,60! 10,60!'],
    4: [31, '14,0! 25,0! 25,36! 31,36! 31,46! 25,46! 25,60! 14,60! 14,46! 0,46! 0,36!', '14,36! 14,17! 9,36!'],
  };
  const move = (str, x, y, kx, ky = kx) => str.trim().split(/\s+/).map((q) => { const c = q.endsWith('!'), v = q.replace('!', '').split(',').map(Number); return `${(x + v[0] * kx).toFixed(2)},${(y + v[1] * ky).toFixed(2)}${c ? '!' : ''}`; }).join(' ');
  /* a word as two shapes, middle at x, y, h high. lay it on with word(g, w, color, what is behind it) */
  function letters(str, x, y, h, gap = 6, rough = 0.5) {
    const k = h / 60, a = [], b = []; let w = -gap; for (const c of str) w += CUT[c][0] + gap; let q = x - w * k / 2;
    for (const c of str) { const [n, o, i] = CUT[c]; if (o) a.push(blot(move(o, q, y - h / 2, k), { rough })); if (i) b.push(blot(move(i, q, y - h / 2, k), { rough: rough * 0.8 })); q += (n + gap) * k; }
    return [merge(...a), b.length ? merge(...b) : null];
  }
  const word = (g, w, color, back, warp) => { w[0].fill(g, color, warp); if (w[1]) w[1].fill(g, back, warp); };

  /* ================================================================ SIGN
     184 from the middle to an edge, the pole goes down. spin is in half turns: even is STOP, odd the other side.
     back: 0 SLOW, 1 RUN, 2 GO. big: the whole word; otherwise the letters stand aside for a head */
  const APO = 184;
  const eight = (r) => { const a = [], q = r / Math.cos(Math.PI / 8); for (let i = 0; i < 8; i++) { const b = (i + 0.5) / 8 * TAU; a.push(`${(Math.cos(b) * q).toFixed(1)},${(Math.sin(b) * q).toFixed(1)}!`); } return a.join(' '); };
  function buildSign() {
    seed(220100); const S = G.sign = {};
    S.plate = form(eight(APO), { w: [3, 9], rough: 0.8 }); S.field = blot(eight(APO - 11), { rough: 0.8 }); S.pole = form('-10,150! 10,150! 10,452! -10,452!', { w: [2.4, 5], rough: 0.6 }); S.tape = merge(...[0, 1, 2, 3, 4, 5].map((i) => blot(`-10,${196 + i * 38}! 10,${184 + i * 38}! 10,${200 + i * 38}! -10,${212 + i * 38}!`, { rough: 0.4 })));
    S.halo = [letters('ST', -138, -24, 58, 4), letters('OP', 138, -24, 58, 4)]; S.runs = [letters('RU', -138, -24, 58, 4), letters('N', 138, -24, 58, 4)]; S.slows = [letters('SL', -138, -24, 58, 4), letters('OW', 138, -24, 58, 4)];
    S.stop = [letters('STOP', 0, 2, 132, 9, 0.8)]; S.slow = [letters('SLOW', 0, 2, 118, 9, 0.8)]; S.run = [letters('RUN', 0, 2, 154, 10, 0.8)]; S.go = [letters('GO', 0, 2, 176, 14, 0.8)];
    S.lamp = heap(feather('-173,-20! -173,-71! -71,-173! 40,-173!', { n: 34, len: [9, 34], w: 5, dir: 0.72, flat: 1 }), brush('-171,40,.6 -171,-71,3! -71,-171,3! 60,-171,.8', { rough: 0.7 })); S.dusk = heap(feather('173,-60! 173,71! 71,173! -60,173!', { n: 30, len: [10, 40], w: 6, dir: 3.9, flat: 1 }), all(['96,-150,.6 120,-118,2 131,-96,.6', '-60,120,.6 -38,134,1.8 -4,140,.6'], brush, { rough: 0.6 }));      // the light comes from up there on the left, and she has hit things with it
    S.sheen = heap(bristles('-150,96,40 -40,-20,46 92,-156,40', { n: 15, w: 3.6 }), bristles('-96,150,12 30,18,14 146,-104,12', { n: 5, w: 2.8 }), all(['-120,-60,.8 -84,-20,2.4 -70,24,.6', '-40,-120,.6 10,-134,2 52,-126,.6', '96,60,.6 84,104,2.2 50,134,.6'], brush, { rough: 0.8 }));
    G.sprites = []; S.plates = cel(G.sprites, ['stop', 'slow', 'go', 'stop blank', 'slow blank', 'go blank'], (g, name) => { const [kind, blank] = name.split(' '), dark = C[kind] === C.ink; S.plate.draw(g, C.pale, C.ink); S.field.fill(g, C[kind]); if (dark) S.lamp.fill(g, C.pale); else S.dusk.fill(g, C.ink); if (blank) S.sheen.fill(g, dark ? C.pale : C.ink); for (const b of [-148, 148]) { dot(g, 1, b + 1.6, 7.6, 7.6, C.ink); dot(g, 0, b, 5.4, 5.4, C.pale); } }, [-214, -214, 216, 216], 1);
  }
  function board(g, x, y, a, k, spin, back, big, pole = 1) {
    const S = G.sign, c = Math.cos(spin * Math.PI), q = Math.abs(c), front = c > 0, side = Math.sin(spin * Math.PI) * (front ? 1 : -1);
    const kind = front ? 'stop' : back > 1.5 ? 'go' : 'slow', fill = C[kind], ink = front || back > 1.5 ? C.pale : C.ink, w = front ? (big ? S.stop : S.halo) : back > 1.5 ? S.go : back > 0.5 ? (big ? S.run : S.runs) : big ? S.slow : S.slows, read = big || Math.abs(a) < 0.12;        // behind her head it has two halves, one on each side. When it hangs crooked back there, half of them would be gone: then it says nothing, and only the light lies on it
    at(g, x, y, a, k, () => {
      if (pole) { S.pole.draw(g, C.pale, C.ink); S.tape.fill(g, C.ink); }
      if (q < 0.06) { g.fillStyle = C.ink; g.fillRect(-15, -199, 30, 398); g.fillStyle = C.pale; g.fillRect(-7, -190, 14, 380); return; }
      if (Math.abs(side) > 0.2) at(g, side * 15, 0, 0, q, () => S.plate.black(g, C.ink), 1);                  // it is an inch thick. she measured
      at(g, 0, 0, 0, q, () => { if (k > 1.3) S.plates.live(g, kind); else S.plates(read ? kind : kind + ' blank').draw(g); if (read) w.forEach((l) => word(g, l, ink, fill)); }, 1);
    });
  }

  /* ================================================================ HALL
     The corridor at night, from the height of somebody small. Everything runs to one point low behind her, and what is there is the way out: she stands in front of it. One lamp is still on, up on the left, and it lights what she has
     put up herself: the monitor of the month, every month. On the right the lockers, which only get what light comes through the glass of the door.
     mode 0 the lamp is on, 1 the alarm is: then the lamp is out, and all the light there is comes from behind her, in streaks along both walls
       L.hall L.alarm   in ink      + Red: the same, and the light over the way out has its color      + Full: the corridor in all of its colors */
  const VY = -90, near = (x, y, k) => [x * k, VY + (y - VY) * k];      // the same place, k times as near
  const cutout = (q, o) => blot(q.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}!`).join(' '), Object.assign({ rough: 0.9, step: 9 }, o));
  const box = (x0, y0, x1, y1, o) => cutout([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o);
  /* on a small glass the writing at the top of it comes down further: what hangs up there hangs lower */
  const low = (v) => (!v.side && v.t > -330 ? 1 : 0), lampAt = (v) => [Math.max(v.l + 56, -230), v.side ? -296 : low(v) ? -254 : -270], DOORS = [1.02, 1.3, 1.72, 2.3, 3.1, 4.2], FRAMES = [1.02, 1.33, 1.95, 2.95, 4.2];
  /* somebody we know, forty by fifty. she has sat for all of them herself. i: one of them has had a visitor with a felt pen */
  function portrait(g, back, mad, i) {
    const ln = (s) => (G.sat[s] || (G.sat[s] = brush(s, { rough: 0.2, step: 2 }))).fill(g, C.ink), sh = (s, c) => (G.sat[s] || (G.sat[s] = blot(s, { rough: 0.4, step: 3 }))).fill(g, c); g.fillStyle = back; g.fillRect(-20, -25, 40, 50);       // one sitting, and every month the same print
    sh('-20,25! -18,12 -7,8! 7,8! 18,12 20,25!', C.ink); sh('-20,18! 20,24! 20,17! -20,11!', back === C.sash ? C.pale : C.sash); sh('0,-20 -9,-18 -14,-10 -14,2 -19,9! -8,10! 8,10! 19,9! 14,2 14,-10 9,-18', C.ink); sh('0,-12 -9,-10 -11,-3 -11,4 -6,10 0,12 6,10 11,4 11,-3 9,-10', C.pale); sh('2,-12! 6,-2 4,10! 12,10! 12,-10!', C.ink);
    for (const d of [-1, 1]) { const y = -3 + (mad ? d * (i % 3 - 1) : 0); dot(g, d * 6, y, 6.8, 5.8, C.ink); dot(g, d * 6, y, 5.6, 4.7, C.rim); dot(g, d * 6, y, 3.4, 2.7, C.ink); } ln('-5,9.6,1 0,7.2,2.8 5,9.6,1');
    if (i % 4 === 1) for (const d of [-1, 1]) ln(`${d * 0.4},4,1.6 ${d * 4},3.6,3 ${d * 9},5.4,2 ${d * 12},1,.8`);
  }
  /* what she has put up, with a spirit level. The word she likes best is the large one */
  function notice(g, x, y, turn, i, rest, w = 84, h = 47) {
    const paper = C.note[i], col = C.word[i]; at(g, x, y, turn, 1, () => {
      box(-w / 2 + 4, -h / 2 + 6, w / 2 + 5, h / 2 + 6).fill(g, C.ink); form(`${-w / 2},${-h / 2}! ${w / 2},${-h / 2}! ${w / 2},${h / 2 - 7}! ${w / 2 - 8},${h / 2}! ${-w / 2},${h / 2}!`, { w: [1.6, 3.6], rough: 0.7 }).draw(g, paper, C.ink);
      if (rest) { word(g, letters('NO', 0, -9, 22, 6, 0.3), col, paper); word(g, letters(rest, 0, 12, 14.5, 9, 0), col, paper); } else word(g, letters('NO', 0, 0, 30, 6, 0.5), col, paper);
      hatch(`${w / 2 - 17},${h / 2}! ${w / 2 - 2},${h / 2 - 15}! ${w / 2 - 2},${h / 2 - 6}! ${w / 2 - 9},${h / 2 - 1}!`, { a: -0.7, s: 3.6, w: 1.3, fray: 5 }).fill(g, col); for (const d of [-1, 1]) at(g, d * (w / 2 - 4), -h / 2 + 2, d * 0.75, 1, () => box(-8, -3.4, 8, 3.4, { rough: 0.5, step: 4 }).fill(g, paper === C.pale ? C.far : C.pale));
    });
  }
  function paintHall(g, v, mode) {
    seed(220300 + mode * 300); const ink = C.ink, at2 = (d, K, i, u, y) => near(d * 140, y, lerp(K[i], K[i + 1], u)), part = (d, K, i, u0, u1, y0, y1, o) => cutout([at2(d, K, i, u0, y0), at2(d, K, i, u1, y0), at2(d, K, i, u1, y1), at2(d, K, i, u0, y1)], o);
    g.fillStyle = ink; g.fillRect(-520, -700, 1040, 780);
    // the ceiling: two rows of lamps, and the janitor has saved one of them
    for (const x of [-96, 96]) for (const [a, b] of [[1.03, 1.12], [1.2, 1.36], [1.5, 1.8], [2.05, 2.6]]) { const on = mode ? 0 : x < 0 && a > 1.1 && a < 1.3; cutout([near(x - 15, -300, a), near(x + 15, -300, a), near(x + 15, -300, b), near(x - 15, -300, b)]).fill(g, on ? C.lit : C.dim); }
    for (const x of [-52, -44, 40]) cutout([near(x - 1.4, -300, 1), near(x + 1.4, -300, 1), near(x + 1.4, -300, 3), near(x - 1.4, -300, 3)]).fill(g, C.far);
    // the walls: paint that has been wiped by three years of janitors, and the strip along the top
    for (const d of [-1, 1]) { cutout([near(d * 140, -300, 1), near(d * 140, -300, 4), near(d * 140, 60, 4), near(d * 140, 60, 1)]).fill(g, d < 0 || pot === 'full' ? C.wall : ink); cutout([near(d * 140, -300, 1), near(d * 140, -300, 4), near(d * 140, -288, 4), near(d * 140, -288, 1)]).fill(g, ink); }
    // right: lockers, one like the other. Only their edges get something, those that look at the door
    for (let i = 0; i < DOORS.length - 1; i++) {
      if (140 * DOORS[i] > v.r) break; const P = (u0, u1, y0, y1, o) => part(1, DOORS, i, u0, u1, y0, y1, o), z = (DOORS[i + 1] - DOORS[i]) * 140; if (pot === 'full') P(0, 1, -420, 60).fill(g, mode && i % 2 ? C.lit : mode ? ink : C.door);
      P(0, 0.07, -420, 60).fill(g, ink); P(0.86, 1, -420, 60).fill(g, ink); const [ax, ay] = at2(1, DOORS, i, 0.1, -420), [bx, by] = at2(1, DOORS, i, 0.1, 60), lit = pot === 'full' ? (mode ? C.exit : C.pool) : C.lit;
      brush(`${ax},${ay},${z * 0.03} ${bx},${lerp(ay, by, 0.42)},${z * 0.07} ${bx},${by},${z * 0.03}`, { rough: 1, dry: 0.16 }).fill(g, lit); brush(`${at2(1, DOORS, i, 0.86, -420)},1 ${at2(1, DOORS, i, 0.86, 60)},1.6`, { rough: 0.9, dry: 0.3 }).fill(g, C.far);
      if (mode) for (const [y, u, w] of [[-252, 0.5, 5], [-226, 0.34, 3.4], [-204, 0.56, 6], [-136, 0.44, 5], [-116, 0.3, 3], [-88, 0.5, 5]]) { const k = lerp(DOORS[i], DOORS[i + 1], 0.12), m = lerp(DOORS[i], DOORS[i + 1], 0.12 + u), h = w * lerp(1, k, 0.5); cutout([near(140, y, k), near(140, y + h, k), near(140, y + h * 0.5, m)], { rough: 0.6 }).fill(g, lit); }
      if (z < 30) continue; const V = pot === 'full' ? ink : C.far; for (const y of [-176, -169, -162, -155]) P(0.26, 0.74, y, y + 3.6, { rough: 0.5, step: 5 }).fill(g, V);       // the slits
      P(0.62, 0.72, -128, -104).fill(g, V); brush(`${at2(1, DOORS, i, 0.62, -128)},1 ${at2(1, DOORS, i, 0.62, -104)},2.2`, { rough: 0.5 }).fill(g, lit); for (const [a, b] of [[-240, -196], [-94, -40]]) hatch([[0.2, a], [0.8, a], [0.8, b], [0.2, b]].map(([u, y]) => `${at2(1, DOORS, i, u, y)}!`).join(' '), { a: 2.2, s: 11, w: 1.6, fray: 26 }).fill(g, pot === 'full' ? ink : C.dim);
    }
    // left: where the light falls. Round it, and on it, everybody who has ever been monitor of the month
    const [lx, ly] = lampAt(v), rows = [[-246, -194], [-183, -133], [-114, -62]]; let n = 0;
    if (!mode) {
      const A = [lx - 24, ly + 4], B = [lx - 104, 40], D = [lx + 24, ly + 4], E = [lx + 88, 40]; cutout([A, D, E, B], { rough: 1.2 }).fill(g, C.pool); for (const [p, q, d] of [[A, B, 2.9], [D, E, 0.24]]) feather(`${lerp(p[0], q[0], 0.1)},${lerp(p[1], q[1], 0.1)} ${q}`, { n: 40, len: [5, 30], w: 4.4, dir: d, flat: 1 }).fill(g, C.pool);
      hatch(`${lx - 78},${ly + 130}! ${lx + 66},${ly + 130}! ${lx + 90},34! ${lx - 104},34!`, { a: 0.3, s: 7.4, w: 2, fray: 60, dash: 60 }).fill(g, ink);
    } else for (const [y, a, b, w] of [[-262, 1.1, 2.6, 7], [-236, 1.3, 2.1, 4], [-205, 1.06, 2.9, 9], [-188, 1.4, 2.2, 3], [-166, 1.1, 2.4, 6], [-140, 1.2, 3.2, 8], [-118, 1.05, 2.2, 4], [-92, 1.2, 2.8, 7], [-60, 1.1, 2.4, 6]]) { const p = near(-140, y, a), q = near(-140, y, lerp(a, b, 0.55)), r = near(-140, y, b); brush(`${p},1.2 ${q},${w * 1.5} ${r},${w * 1.9}`, { rough: 1, dry: 0.3, bristle: 2 }).fill(g, C.lit); }
    for (let i = 0; i < FRAMES.length - 1; i++) for (const [y0, y1] of rows) {
      if (i === 1 && !v.side && (mode ? y1 < -190 : y0 !== -183)) { n++; continue; } const a = FRAMES[i], b = FRAMES[i + 1], k = lerp(a, b, 0.5), x0 = -140 * lerp(a, b, 0.86), x1 = -140 * lerp(a, b, 0.14), ya = VY + (y0 - VY) * k, yb = VY + (y1 - VY) * k, sl = ((y0 + y1) / 2 - VY) / -140, bright = !mode && !v.side && Math.abs((x0 + x1) / 2 - lx) < 60; n++;
      if (ya > 0 || yb < v.t - 20 || x1 < v.l + 12) continue; g.save(); g.transform(1, sl, 0, 1, 0, 0); g.translate((x0 + x1) / 2, (ya + yb) / 2 - (x0 + x1) / 2 * sl); if (mode) g.rotate([0.07, -0.09, 0.05, -0.16][n % 4]); g.scale((x1 - x0) / 46, (yb - ya) / 56);
      g.fillStyle = ink; g.fillRect(-26, -31, 54, 64); g.fillStyle = bright || pot === 'full' ? C.pale : C.far; g.fillRect(-23, -28, 46, 56); g.fillStyle = ink; g.fillRect(-21, -26, 42, 52); g.save(); g.beginPath(); g.rect(-20, -25, 40, 50); g.clip();
      if (bright || pot === 'full') portrait(g, mode && pot === 'full' ? C.lit : C.back[n % 4], mode, n); else { const was = [C.pale, C.sash, C.rim]; C.pale = C.sash = C.far; C.rim = mode ? C.lit : C.far; portrait(g, C.dim, mode, n); [C.pale, C.sash, C.rim] = was; } g.restore(); g.restore();
    }
    { const x = Math.max(v.l + 52, -236), w = 88; if (!v.side) at(g, x, -130, mode ? -0.1 : -0.01, 1, () => { box(-w / 2 - 2, -20, w / 2 + 3, 21).fill(g, ink); box(-w / 2, -18, w / 2, 18, { rough: 0.6 }).fill(g, C.pale); word(g, letters('MONITOR OF', 0, -7.6, 12, 9, 0), ink, C.pale); word(g, letters('THE MONTH', 0, 7.8, 12, 9, 0), ink, C.pale); }); }
    // the way out, and the sign that says so. she is standing in front of both
    box(-182, -560, 182, 60).fill(g, ink); for (const d of [-1, 1]) brush(`${d * 177},-420,1 ${d * 176},-240,3 ${d * 174},20,1.4`, { rough: 1, dry: 0.1 }).fill(g, C.lit);
    for (const d of [-1, 1]) { cutout([[d * 12, -222], [d * 162, -222], [d * 160, 60], [d * 12, 60]]).fill(g, C.lit); for (let i = -1; i < 7; i++) { const o = { rough: 0.3 }; g.save(); g.beginPath(); g.rect(d < 0 ? -162 : 12, -222, 150, 282); g.clip(); brush(`${d * 10},${-260 + i * 44},1.7 ${d * 170},${-160 + i * 44},1.7`, o).fill(g, ink); brush(`${d * 170},${-260 + i * 44},1.7 ${d * 10},${-160 + i * 44},1.7`, o).fill(g, ink); g.restore(); } feather(`${d * 164},-224 ${d * 164},40`, { n: 26, len: [14, 52], w: 9, dir: d > 0 ? Math.PI - 0.2 : 0.2, flat: 1 }).fill(g, ink); feather(`${d * 10},-224 ${d * 164},-224`, { n: 18, len: [8, 30], w: 8, dir: Math.PI / 2, flat: 1 }).fill(g, ink); }
    box(-170, -296, 170, -234).fill(g, C.exit); box(-166, -292, 166, -238).fill(g, ink); box(-163, -289, 163, -241).fill(g, C.exit); word(g, letters('E', -144, -265, 36, 6), C.tell, C.tell); for (const q of ['-126,-281,7.4 -106,-249,7.4', '-106,-281,7.4 -126,-249,7.4']) brush(q, { rough: 0.5 }).fill(g, C.tell); word(g, letters('IT', 127, -265, 36, 7), C.tell, C.tell);
    // the lamp: on, or out and hanging by its cable
    at(g, lx, ly, mode ? 0.34 : 0, 1, () => { brush('0,-36,3 0,-460,3', { rough: 0.5 }).fill(g, C.far); if (!mode) { dot(g, 0, 5, 16, 11, C.ink); dot(g, 0, 4, 13, 9, C.pool); } form('-9,-40! 9,-40! 12,-28! 38,-6! 42,2! -42,2! -38,-6! -12,-28!', { w: [1.6, 3], rough: 0.7 }).draw(g, ink, mode ? C.far : C.pool); hatch('10,-30! 36,-6! 40,0! 4,0!', { a: 2.3, s: 4.4, w: 1.4, fray: 6 }).fill(g, mode ? C.dim : C.far); });
    // her rules
    { const x = v.side ? v.r - 46 : 237, k = mode ? 1 : 0, d = low(v) * 17; notice(g, x, -262 + d + k * 4, 0.02 - k * 0.3, 0, 'RUNNING'); notice(g, x + 2, -138, -0.015 + k * 0.16, 1, 'TALKING'); if (v.r > 330) { notice(g, 344, -264 + d * 1.3, 0.01 + k * 0.1, 2, 'SIGNS'); notice(g, 346, -140 + k * 8, 0.02 + k * 0.6, 3, ''); } }
    // her desk, and where it begins
    g.fillStyle = ink; g.fillRect(-520, 0, 1040, 80); g.save(); g.beginPath(); g.rect(-520, 7, 1040, 15); g.clip(); for (let x = -540; x < 540; x += 34) cutout([[x + 12, 3], [x + 29, 3], [x + 15, 26], [x - 2, 26]], { step: 12 }).fill(g, C.tape); g.restore();
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there and nothing is to stay half red (the last quarter of her health) one single thing gets its color back: the light over the way out, and what it falls on, from the door towards us. After that nothing, until the last blow: then all the rest,
     her own colors too, breaks out of her face and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function spread(g, h, z) { g.save(); g.translate(0, -190); h.clip(g, (x, y, o) => { o[0] = x * z; o[1] = y * z; }); g.translate(0, 190); }
  function twice(g, s, fn) { const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn); spread(g, G.wet, 0.4 + 7 * k * (0.35 + 0.65 * k)); dyed('full', fn); g.restore(); }
  function one(g, k, s) { const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return lay(g, L[k + 'Full']); if (f >= 1) return lay(g, L[k + 'Red']); lay(g, L[k]); if (f <= 0) return; spread(g, G.wet, 1 + 5.4 * f * f); lay(g, L[k + 'Red']); g.restore(); }
  /* the alarm comes on from where she stands */
  function classroom(g, t, s) {
    const e = s.enraged, k = clamp((e - 0.18) / 0.5), hp = s.hp === undefined ? 1 : s.hp;
    for (const [n, due] of [['alarm', e > 0 || hp < 0.7], ['alarmRed', hp < 0.34], ['alarmFull', hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); break; }       // a picture nobody needs yet is painted in a quiet moment before that, and one at a time
    twice(g, s, () => { if (k < 1) { one(g, 'hall', s); lives(g, t, s); } if (k <= 0) return; if (k >= 1) return one(g, 'alarm', s); spread(g, G.tear, k * k * 6.4); one(g, 'alarm', s); g.restore(); });
  }
  /* who else is here. A moth; somebody in locker 2, who looks out through the slits and is not there when she turns round; and behind the glass somebody who is late, and comes up to look when things go badly for her */
  const SHY = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, dread: 1, crossed: 1, dying: 1 }, UP = { dread: 131, crossed: 134, hurt: -134, dying: 134 };
  function lives(g, t, s) {
    const v = Stage.view, [lx, ly] = lampAt(v), a = t * 2.1, mx = lx + Math.cos(a) * 42 + Math.sin(a * 2.7) * 7, my = ly + 26 + Math.sin(a * 1.3) * 17, w = s.calm ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t * 23)), up = -0.3 + Math.sin(a) * 0.5;
    at(g, mx, my, up, 1, () => { g.fillStyle = C.pale; g.strokeStyle = C.ink; g.lineWidth = 3; g.lineJoin = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(d * 9 * w, -12, d * 14 * w, -4); g.quadraticCurveTo(d * 11 * w, 3, d * 7 * w, 8); g.quadraticCurveTo(d * 2, 5, 0, 3); g.closePath(); g.stroke(); g.fill(); } line(g, [[0, -7, 2], [0, 0, 4], [0, 7, 1]], C.ink); });
    const look = G.q ? G.q.look.x : 0, quiet = SHY[s.mood] ? 0 : 1 - smooth(0.25, 0.5, look), hid = G.sp.locker(t, quiet), b = (t + 1.3) % 5.1 < 0.14 ? 0.12 : 1;
    if (hid > 0.05) { const k = lerp(DOORS[1], DOORS[2], 0.5), ex = 140 * k, ey = VY - 76 * k, m = -look; for (const d of [-9, 9]) { dot(g, ex + d, ey, 6.4, 7.4 * hid * b, C.pale); dot(g, ex + d + m * 2, ey + 0.6, 2.6, 3.4 * hid * b, C.ink); } g.fillStyle = C.ink; for (let i = -2; i < 3; i++) g.fillRect(ex - 19, ey + i * 7 * k * 0.66 - 1.6, 38, 2.9); }
    if (UP[s.mood]) G.spot = UP[s.mood]; const late = G.sp.late(t, UP[s.mood] ? 1 : 0); if (late > 0.03) { const x = G.spot || 131; g.save(); g.beginPath(); g.rect(x < 0 ? -161 : 13, -221, 148, 221); g.clip(); g.translate(x + Math.sin(t * 0.9) * 2, -168 + 190 * (1 - late)); G.late(0).draw(g); g.restore(); }
  }

  /* ================================================================ GWEN
     Head space: 0,0 is the bridge of the glasses; the head hangs at scene 0,-206.
       x y turn size      yaw -1..1 she turns away, tip + chin up .. - chin down: what is nearer moves further
       rise shoulders up  lean of the torso   fall she goes over in one piece   sink
       specs [x, y, turn] the glasses have moved   split they are two now   open [left, right] height of a lens, slant + angry
       brow [up, slant] each   eye [left, right] open, iris, squint 0..1 cross-eyed: only seen when the glasses are not where they belong
       mouth w, l r how far the corners hang, top, open, grit, skew
       flush how far up the red has got      sweat   stray hairs out of place 0..1   flare the ends of her hair blown up
       sign [x, y, turn, size] its middle, spin half turns, front 1 before her, hold 1 it is in her right hand (then the hand follows), reach where along the pole
       hand [x, y] wrist fingers elbow   hook 1 the hand has hold of the sash   over 1 the arm passes in front of the head
       leave 1 the left hand is not on the page   clutch 1 both are round the edges of the sign   me [size, nerve]: you, in the lens */
  const RAM = { leaves: 0.22, lands: 0.3, hold: 0.66, over: 0.8, dur: 1.1 };
  const SALUTE = { curl: [0, 0, 0, 0.02], spread: 0, thumb: 0.2, tuck: 0.1, lean: 0 };
  const POSE = {
    /* at attention. one hand is on your page, the other is where the rules say: at the side of the trousers */
    idle: {
      x: 0, y: 0, turn: 0, yaw: 0, tip: 0, size: 1, rise: 0, lean: 0, fall: 0, sink: 0, specs: [0, 0, 0], split: 0, open: [1, 1], slant: [1, 1], brow: [[0, 0], [0, 0]], eye: [1, 1], iris: 1, squint: 0, lead: [0, 0, 0],
      mouth: { w: 27, l: 10, r: 10, top: 0, open: 0, grit: 0, skew: 0 }, flush: 0, sweat: 0, stray: 0, flare: 0,
      sign: [0, -200, 0, 1], spin: 0, front: 0, hold: 0, reach: 240, hand: [266, 170], wrist: -0.3, fingers: F.hand.limp, elbow: [262, 6], over: 0, leave: 0, grab: 0, clutch: 0, cry: 0, ram: 0, me: [16, 0],
    },
    smug: (mt, t) => ({ x: -36, y: 2, turn: -0.06, yaw: -0.45, tip: 0.35, open: [0.66, 0.8], slant: [0.9, 0.6], brow: [[0, 0.2], [12, -0.3]], mouth: { w: 33, l: 2, r: -12, top: 2, open: 10, grit: 1, skew: 0.3 }, sign: [156, -256, 0.3 + Math.sin(t * 2.4) * 0.05, 0.43], spin: 1 + 2 * smooth(0, 1, ((mt + 1.9) % 3.1 - 2.4) / 0.6), hold: 1, reach: 330, wrist: -0.3, fingers: F.hand.fist, elbow: [214, -4], me: [13, 0] }),
    /* one finger, on the cheek. behind her the sign goes round and round: stop, or slow. she can not make up its mind */
    think: (mt, t) => ({ x: 6, y: -2, turn: 0.07, yaw: -0.4, tip: 0.5, open: [0.95, 0.75], slant: [0.4, 0.9], brow: [[13, -0.3], [-1, 0.3]], lead: [-0.7, -0.9, 0.9], mouth: { w: 15, l: 6, r: 4, top: 2, open: 0, grit: 0, skew: 0.4 }, hand: [126, -62 + 2 * Math.sin(t * 5)], wrist: -0.34, fingers: F.hand.point, elbow: [214, 10], over: 1, sign: [0, -200, 0.13, 1], spin: mt * 0.86 }),
    /* the halo slips. she has it, she has it */
    rattled: (mt, t) => ({ x: -12, y: -10, turn: -0.05, yaw: 0.1, tip: 0.1, size: 0.98, rise: -14, specs: [track(mt, [[0.4, 0], [0.55, 6]]), track(mt, [[0, 0], [0.1, -46, true], [0.4, -42], [0.55, 40], [0.66, 33]]), track(mt, [[0, 0], [0.1, 0.08, true], [0.4, 0.1], [0.55, -0.44], [0.66, -0.38]])], open: [1.15, 1.15], slant: [-0.2, -0.2], brow: [[16, -0.8], [14, -0.8]], eye: [1.25, 1.25], iris: 0.6, lead: [0.1, -0.5, 0.8], mouth: { w: 20, l: 6, r: 6, top: 0, open: 22 + Math.sin(t * 29) * 2, grit: 0, skew: 0 }, sweat: 1, stray: 0.6, flare: 0.5, sign: [14, -204, 0.3 + Math.sin(t * 31) * 0.01, 1], hand: [214, -196], elbow: [276, -76], grab: 1, me: [20, 0.6] }),
    /* the halo goes one way and she goes the other */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.42, 1.1, mt) * 0.55, w = Stage.calm ? 0 : Math.sin(mt * 19) * Math.exp(-mt * 4); return { x: 34 + 22 * b * k, y: -2 - 8 * b * k, turn: 0.16 + 0.18 * b * k + w * 0.06, yaw: 0.6, tip: 0.15, size: 0.98, specs: [16, -20 - 16 * k, 0.2 + 0.18 * k + w * 0.1], open: [1.1, 1.1], slant: [0, 0], brow: [[-6, 0.6], [10, -0.6]], eye: [0, 1.2], iris: 0.5, mouth: { w: 26, l: 10, r: 4, top: 0, open: 12 + 8 * b * k, grit: 1, skew: -0.4 }, sweat: 0.7, stray: 1, flare: 0.4 + 0.6 * k, sign: [-118 - 26 * b * k, -214 + 10 * w, -0.7 - 0.5 * b * k + w * 0.3, 0.74], hand: [184, -152 + 8 * w], wrist: 0.5 + w * 0.3, fingers: F.hand.open, elbow: [258, -20], me: [20, 1] }; },
    dread: (mt, t) => ({ y: 0, turn: Math.sin(t * 34) * 0.006, tip: -0.1, size: 0.97, rise: -12, open: [1.25, 1.25], slant: [-0.8, -0.8], brow: [[14, -1], [14, -1]], mouth: { w: 14, l: 6, r: 6, top: 0, open: 8, grit: 0, skew: 0 }, sweat: 1, stray: 1, sign: [0, -46 + Math.sin(t * 37) * 1.4, Math.sin(t * 31) * 0.01, 0.62], front: 1, elbow: [250, 20], leave: 1, clutch: 1, me: [28, 1] }),
    windup: (mt, t) => { const k = Stage.calm ? 0 : smooth(0, 0.9, mt); return { x: -34, y: 20, turn: -0.09, yaw: -0.1, tip: -0.6, size: 1.1, open: [0.56, 0.56], slant: [1.3, 1.3], brow: [[-9, 1.1], [-9, 1.1]], mouth: { w: 31, l: 7, r: 7, top: 0, open: 16, grit: 1, skew: 0 }, sign: [150 + Math.sin(t * 43) * 2 * k, -276 + Math.sin(t * 39) * 2 * k, 0.24 + 0.04 * k, 0.46], spin: 2, hold: 1, reach: 290, wrist: 0.05, fingers: F.hand.fist, elbow: [258, -72], me: [11, 0] }; },
    /* RAM.leaves: the sign is on its way to you. RAM.lands: it is there, and there is nothing else */
    attack: (mt, t) => ({
      x: track(mt, [[0, -20], [RAM.leaves, 14], [RAM.lands, 0, true]]), y: track(mt, [[0, 14], [RAM.leaves, -16], [RAM.lands, 26, true], [RAM.hold, 20], [RAM.dur, 0]]), turn: track(mt, [[0, -0.06], [RAM.leaves, 0.1], [RAM.lands, 0, true]]), tip: track(mt, [[0, -0.6], [RAM.leaves, 0.35], [RAM.lands, -0.5, true], [RAM.dur, 0]]), size: track(mt, [[0, 1.05], [RAM.leaves, 0.94], [RAM.lands, 1.12, true], [RAM.dur, 1]]),
      open: [0.7, 0.7], slant: [1.4, 1.4], brow: [[-4, 0.6], [-4, 0.6]], mouth: { w: 34, l: 6, r: 6, top: 0, open: track(mt, [[0, 20], [RAM.leaves, 34], [RAM.lands, 44, true], [RAM.dur, 6]]), grit: 0.4, skew: 0 }, flare: track(mt, [[RAM.leaves, 0], [RAM.lands, 1, true], [RAM.dur, 0]]),
      sign: mt < RAM.over ? track(mt, [[0, [152, -276, 0.28, 0.46]], [RAM.leaves, [184, -256, 0.72, 0.42]], [RAM.lands, [4, -150, -0.05, 1.12], true], [RAM.hold, [2, -148, -0.03, 1.08]], [RAM.over, [0, -570, 0.05, 1]]]).map((v, i) => (mt > RAM.lands && i > 1 && !Stage.calm ? v + (i > 2 ? 0.05 : 0.035) * Math.exp(-(mt - RAM.lands) * 8) * Math.cos((mt - RAM.lands) * 74) : v)) : track(mt, [[RAM.over, [0, -560, 0, 1]], [1.0, [0, -196, 0, 1], true]]),
      spin: 0, front: mt > RAM.leaves + 0.01 && mt < RAM.over ? 1 : 0, hold: mt < RAM.leaves + 0.02 ? 1 : 0, reach: 290, wrist: 0.2, fingers: F.hand.fist, hand: [220, 160], elbow: track(mt, [[0, [258, -72]], [RAM.leaves, [276, -84]], [RAM.lands, [270, 60], true]]), me: [12, 0], ram: mt > RAM.leaves + 0.01 && mt < RAM.over ? 1 : 0,
    }),
    /* so loud that it takes the halo off */
    roar: (mt, t) => { const u = clamp(mt / 0.5), w = Math.sin(t * 7) * 0.12; return { x: Math.sin(t * 47) * 2, y: 4 + Math.sin(t * 39) * 2, tip: 1, size: 1.1, rise: -8, open: [0.56, 0.56], slant: [1.2, 1.2], brow: [[0, 0.6], [0, 0.6]], mouth: { w: 52, l: 8, r: 8, top: -10, open: 80 + Math.sin(t * 23) * 4, grit: 0, skew: 0 }, flare: 1, sign: [lerp(-20, -158, outCubic(u)), lerp(-240, -302, outCubic(u)) + w * 20, -0.5 + w, 0.5], spin: 2 * u, hand: [186, -168 + 5 * Math.sin(t * 31)], wrist: 0.25, fingers: F.hand.claw, elbow: [254, -34], me: [10, 0] }; },
    /* somebody has drawn on her. somebody has drawn on her. the halo has already left */
    crossed: (mt, t) => { const k = smooth(0.2, 1, mt), z = Stage.calm ? 0 : k; return { x: track(mt, [[0, 0], [0.12, 18, true], [0.3, -4], [0.45, 0]]) + noise1(t * 40, 11) * 1.6 * smooth(0.8, 1, mt) * z, y: track(mt, [[0, 0], [0.12, 14, true], [0.3, -10], [0.45, -7]]), turn: track(mt, [[0, 0], [0.12, 0.13, true], [0.3, -0.04], [0.45, 0]]), rise: -10, split: smooth(0.05, 0.3, mt), open: [1.1, 1.1], slant: [0, 0], brow: [[4, -0.5], [4, -0.5]], eye: [1.3, 1.3], iris: 0.8, squint: 1, mouth: { w: 12, l: 5, r: 5, top: 2, open: 0, grit: 0, skew: 0 }, flush: k, stray: 1, sign: [track(mt, [[0, 0], [0.12, 24, true], [0.4, 30]]), track(mt, [[0, -200], [0.12, -186, true], [0.2, -180], [0.5, 220]]), track(mt, [[0, 0], [0.12, 0.24, true], [0.4, 0.6]]), 0.96], hand: [176, -150], wrist: 0.05, fingers: F.hand.point, elbow: [246, -16], me: [18, 1] }; },
    /* she goes the way of all monuments. and then, for the first time in living memory, it says GO */
    dying: (mt, t) => {
      const k = smooth(0.14, 0.5, mt), f = Math.max(0, mt - 1.2), u = mt - 2.1;
      return { y: -10 * (1 - k), tip: 0.2 * k, specs: [0, 46 * k, 0.03 * k], open: [0.8, 0.8], slant: [-0.6, -0.6], brow: [[-8, -1.3], [-8, -1.3]], eye: [0.9, 0.9], iris: 1.1, lead: [0, -0.1, 0.8], mouth: { w: 18, l: 11, r: 11, top: 4, open: 3 + 2 * Math.sin(t * 21), grit: 0, skew: 0 }, stray: 1, cry: k,
        sign: u < 0 ? [0, lerp(-200, 220, smooth(0.08, 0.5, mt)), 0, 1] : [0, lerp(190, -128, outBack(u / 0.24)) + 300 * inCubic(clamp((u - 1.7) / 0.5)), 0.05 * Math.sin(u * 14) * Math.exp(-u * 3), 0.66], spin: u < 0 ? 0 : 1, front: u < 0 ? 0 : 1,
        hand: track(mt, [[0.4, [266, 170]], [0.54, [256, -50]], [0.74, [128, -232], true]]), wrist: track(mt, [[0.44, -0.3], [0.56, 0.2], [0.74, -0.95, true]]), fingers: SALUTE, elbow: track(mt, [[0.44, [262, 6]], [0.74, [252, -130], true]]), over: mt > 0.5 ? 1 : 0, leave: k, fall: Math.min(2.5, 0.62 * f * f * (1 + f * 1.4)), me: [18, 1] };
    },
  };
  /* half her health is gone, and she stands like the other one, with the crown and the lamp */
  const WORSE = { x: -38, y: 28, turn: -0.05, tip: -0.12, size: 0.96, rise: -4, slant: [1.3, 1.3], brow: [[-3, 1], [-1, 1]], mouth: { w: 32, l: 11, r: 11, top: -2, open: 17, grit: 1, skew: 0 }, flare: 0.3, sign: [154, -284, 0.05, 0.44], hold: 1, reach: 300, wrist: 0, fingers: F.hand.fist, elbow: [244, -66] };
  const SHIELD = [38, -32, 0.07, 0.6];                                    // where the sign goes when there is too much loaded on that page
  const SPEED = { smug: 0.42, think: 0.38, hurt: 0.05, dread: 0.12, attack: 0.08, rattled: 0.1, windup: 0.45, roar: 0.14, dying: 0.1, crossed: 0.05 };

  function buildGwen() {
    seed(221000); const fine = { rough: 0.5 }; G.pose = acting(POSE, SPEED); G.look = F.gaze(280);
    G.sp = { load: spring(70, 15), rest: spring(120, 22), yaw: spring(90, 13), tip: spring(90, 13), body: spring(26, 7), swing: spring(120, 9), bounce: spring(150, 10), locker: spring(160, 20), late: spring(40, 12) };
    // the head, from below: a small chin, round cheeks, and a forehead a long way off
    G.face = form('0,-80 -42,-74 -70,-52 -82,-20 -87,12 -93,38 -90,62 -75,86 -50,104 -24,116 0,119 24,116 50,104 75,86 90,62 93,38 87,12 82,-20 70,-52 42,-74', { w: [1.6, 5.4], step: 5 });
    G.faceSh = blot('34,-100! 62,-66 72,-40 66,-4 70,20 58,40 50,56 62,72 46,90 22,104! 20,140! 140,140! 140,-100!', { rough: 0.8, step: 5 }); G.faceFe = heap(feather('68,-46 66,-10 70,20 57,42', { n: 11, len: [8, 30], w: 6.4, dir: Math.PI + 0.15 }), feather('51,56 62,72 46,90 24,104', { n: 9, len: [8, 26], w: 6, dir: Math.PI + 0.25 }));      // from her temple over the cheekbone to the chin, and combed into the light
    G.cast = merge(...[[-86, 42, 24], [-79, 49, 21], [-70, 55.5, 13], [26, 47, 12], [33, 52, 12]].map(([x, y, l]) => brush(`${x},${y},.6 ${x + l * 0.5},${y + 3.4},2.2 ${x + l},${y + 2.6},.5`, fine)));      // and what the glasses throw on her cheeks
    G.jaw = brush('88,24,.6 88.6,56,3.6 74,81,4 50,98,.8', { rough: 0.6 }); G.chin = brush('-84,78,.6 -62,97,3 -34,110,3.6 -4,114.5,1', fine);      // light from behind round the one cheek, and light from below under the other
    G.under = blot('-110,60! -80,84 -52,97 -24,104 0,106 24,104 52,97 80,84 110,60! 120,150! -120,150!', { step: 5 });
    G.neck = form('-30,90! -31,126 -40,190! 40,190! 31,126 30,90!', { w: [1.4, 4], rough: 0.6 }); G.neckSh = blot('-44,80! -36,122 -12,131 2,150 6,196! 70,196! 60,80!', { rough: 0.8 });
    G.nose = form('-6,20 -9,33 -19,41 -21,50 -13,56 -5,55 0,59 5,55 13,56 21,50 19,41 9,33 6,20 0,17', { w: [0.8, 3.8], shade: 0.9, rough: 0.3, step: 3 });
    G.noseSh = blot('4,14! 6,32 13,42 11,50 17,62! 34,60! 30,30! 12,12!', { rough: 0.4 }); G.nostril = merge(blot('-15.4,49.4 -13,44.6 -8,45 -5.6,49 -8.4,52 -13,52', { rough: 0.2, step: 2 }), blot('15.4,49.4 13,44.6 8,45 5.6,49 8.4,52 13,52', { rough: 0.2, step: 2 }));
    G.lines = all(['-27,45,.8 -34.5,55,3.6 -34,67,.8', '27,45,.8 34.5,55,3.6 34,67,.8', '-16,94,.8 0,99.5,3.4 16,94,.8'], brush, fine);
    G.freckles = merge(...[[-71, 59, 3.4], [-56, 62, 3], [-65, 73, 3], [48, 60, 2.8]].map(([x, y, r]) => blot(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, { step: 1.5 })));      // the sun does as it is told: three on this side, and one that got away
    G.ear = form('-4,-26 9,-29 20,-20 20,-2 11,14 2,26 -7,22', { w: [1.6, 4.6], rough: 0.4, step: 4 }); G.earLn = merge(brush('0,-15,.6 11,-19,3.2 12,-5,3.2 4,7,.8', { rough: 0.3 }), brush('2,-5,.5 7,0,2.4 2,10,.6', { rough: 0.3 }));
    // hair: parted with a ruler, held back by a band, and turned up at the ends on both sides at the same angle
    G.tear = blot(F.star(15, 70, 112, 44), { rough: 1 }); G.wet = blot(F.star(19, 78, 108, 31), { rough: 2 });
    G.mop = form('0,-124 -58,-113 -94,-80 -106,-34 -103,8 -99,42 -106,66 -124,82 -152,80! -140,98 -114,108 -86,104 -68,88! 68,88! 86,104 114,108 140,98 152,80! 124,82 106,66 99,42 103,8 106,-34 94,-80 58,-113', { w: [1, 2.6], rough: 0.7, step: 5 });
    G.mopLn = all(['-104,60,.6 -112,78,3.4 -132,88,.8', '-92,60,.6 -96,86,3 -114,99,.8', '104,60,.6 112,78,3 132,88,.8', '92,60,.6 96,86,2.8 114,99,.8', '-98,62,.5 -104,82,2 -124,94,.5', '-100,20,.5 -98,44,2 -102,62,.5', '98,62,.5 104,82,1.8 124,94,.5', '100,20,.5 98,44,1.8 102,62,.5'], brush, fine);
    G.dome = form('-90,34! -103,6 -107,-34 -95,-80 -59,-113 0,-125 59,-113 95,-80 107,-34 103,6 90,34! 83,-12 75,-49 48,-71 0,-79 -48,-71 -75,-49 -83,-12', { w: [1, 2.6], step: 5 });
    G.combed = all(['-66,-58,.8 -65,-79,5 -48,-95,.8', '-34,-74,.8 -33,-88,4 -22,-101,.8', '66,-58,.8 65,-79,5 48,-95,.8', '34,-74,.8 33,-88,4 22,-101,.8', '-83,-32,.6 -88,-60,3.4 -72,-84,.8', '83,-32,.6 88,-60,3 72,-84,.8'], brush, fine);
    G.gleam = heap(bristles('-97,-24,4 -94,-60,12 -76,-82,5', { n: 7, w: 2 }), bristles('-59,-66,4 -54,-84,10 -38,-98,3', { n: 6, w: 1.8 }), bristles('-32,-74,2 -28,-90,6 -18,-102,2', { n: 4, w: 1.4 }), bristles('40,-72,2 38,-87,5 28,-99,2', { n: 3, w: 1.3 })); G.crown = brush('-104,-20,.6 -101,-58,3.4 -66,-104,4 -10,-121,2.6 44,-114,.8', { rough: 0.8 });
    G.part = brush('0,-75,4 0,-90,2.4 0,-104,.8', { rough: 0.3 });
    G.band = form('-104,-6! -104,-46 -88,-83 -54,-106 0,-116 54,-106 88,-83 104,-46 104,-6! 94,-8! 94,-42 80,-75 49,-95 0,-104 -49,-95 -80,-75 -94,-42 -94,-8!', { w: [1.4, 3.4], rough: 0.4, step: 5 });
    G.wild = form('0,-122 -40,-118! -58,-140! -66,-108! -104,-122! -94,-82! -138,-78! -110,-50! -158,-28! -112,-14! -160,22! -112,22! -156,64! -110,54! -140,104! -98,80! -104,118! -70,88! 70,88! 100,122! 98,82! 138,100! 110,56! 160,58! 112,24! 156,12! 112,-12! 160,-40! 110,-50! 132,-86! 94,-82! 98,-126! 66,-108! 50,-144! 36,-118!', { w: [1, 2.6], rough: 0.9, step: 5 });
    G.wildLn = all(['-98,-60,.6 -118,-68,4 -134,-76,.6', '-104,-20,.6 -130,-24,4 -152,-27,.6', '-104,20,.6 -130,20,4 -154,22,.6', '-100,54,.6 -126,60,4 -150,63,.6', '-92,78,.6 -112,90,4 -134,101,.6', '98,-60,.6 116,-72,4 128,-83,.6', '104,-24,.6 130,-34,4 154,-39,.6', '104,14,.6 130,14,4 150,13,.6', '100,52,.6 126,56,4 152,58,.6', '92,78,.6 112,88,4 132,97,.6'], brush, fine);
    // body, scene space: the shoulders of a monument, bought two sizes ahead
    G.coat = form('-60,-90! -120,-101 -196,-98 -236,-84 -258,10 -280,110! 280,110! 258,10 236,-84 196,-98 120,-101 60,-90! 0,-50', { w: [3, 8], rough: 1.2, step: 7 });
    G.coatSh = heap(all(['60,-110! 104,-80 92,-40 118,0 110,110! 300,110! 300,-110!', '-70,-110! -60,-66 -44,-40 0,-24 44,-40 70,-110!'], blot, { rough: 1.4, step: 7 }), feather('104,-82 92,-40 118,0 112,80', { n: 14, len: [12, 46], w: 9, dir: Math.PI - 0.1, flat: 1 }));
    G.lit = heap(brush('-76,-92,3 -128,-97.5,6 -194,-93,7 -229,-79,5 -248,-6,2', { rough: 1, step: 6 }), brush('84,-92,2 128,-97,4.4 192,-93.5,4.6 229,-80,3 246,-20,1', { rough: 1, step: 6 }), feather('-92,-94 -128,-97 -194,-93 -229,-79 -248,-10 -262,60', { n: 46, len: [14, 62], w: 4.6, dir: 1.15, flat: 1 }), feather('146,-95 192,-93 226,-82', { n: 15, len: [8, 30], w: 3.6, dir: 1.35, flat: 1 }));      // wool, good for ten years: what the lamp finds of it
    G.pocket = heap(brush('126,-30,1 164,-25,3.4 198,-21,1', fine), hatch('128,-26! 196,-18! 196,-10! 128,-18!', { a: 0.9, s: 5, w: 1.3, fray: 3 }));
    G.collar = [form('-30,-84! -62,-88! -82,-62! -46,-34! -2,-56!', { w: [1.8, 5], rough: 0.5 }), form('30,-84! 62,-88! 82,-62! 48,-34! 2,-56!', { w: [1.8, 5], rough: 0.5 })];
    G.sash = form('-330,-29! 330,-29! 330,29! -330,29!', { w: [4, 6.5], rough: 0.7, step: 8 }); G.sashLn = merge(blot('-330,-23! 330,-23! 330,-20.6! -330,-20.6!', { rough: 0.3, step: 8 }), blot('-330,20.4! 330,20.4! 330,22.8! -330,22.8!', { rough: 0.3, step: 8 })); G.sashTx = [letters('HALL', -102, 2, 24, 5, 0.3), letters('MONITOR', 110, -3, 25, 7, 0.3)];
    // a pea whistle, by its ring on a cord round her neck. She has never once had to use it
    G.pea = form('-7,-7! 26,-9! 26,-3! 35,-4 49,3 54,16 47,29 32,33 19,26 14,12! 12,6! -7,6!', { w: [1.8, 4.8], rough: 0.4, step: 3 }); G.whistle = cel(G.sprites, [0], (g) => { dot(g, 54, 27, 8.4, 8.4, C.ink); dot(g, 54, 27, 6, 6, C.sash); dot(g, 54, 27, 3, 3, C.ink); G.pea.draw(g, C.pea, C.line); blot('17,-9! 26,-9.4! 24,1! 14,1!', { rough: 0.3 }).fill(g, C.line); brush('19,21,.6 27,29,2.6 40,28,.6', { rough: 0.2 }).fill(g, C.line); brush('38,1,.6 47,7,3 48,17,.6', { rough: 0.2 }).fill(g, C.pale); dot(g, 35, 15, 7.2, 7.2, C.line); if (pot === 'full') dot(g, 36, 17, 3.8, 3.8, C.brace); else dot(g, 32.6, 15.6, 6.6, 6.6, C.ink); }, [-14, -16, 68, 42], 1);
    G.sashSh = heap(hatch('-64,-30! 64,-30! 40,0! 0,10! -40,0!', { a: 1.1, s: 4.6, w: 2, fray: 12 }), hatch('196,-30! 330,-30! 330,30! 210,30!', { a: 1.1, s: 5, w: 2.4, fray: 20 }), hatch('-330,2! -150,2! -160,30! -330,30!', { a: 1.1, s: 6, w: 1.8, fray: 14 }));
    // two of a pair. usually somebody else has the other one
    G.half = form('0,14! -14,0 -16,-11 -9,-17 -1,-13! 2,-6! -3,-1! 2,5!', { w: [1.4, 3], rough: 0.3, step: 3 }); G.star = form(F.star(5, 6.4, 14.5, 5), { w: [1.4, 3], rough: 0.2, step: 3 });
    seed(222400);
    G.palm = form('-140,-50 -112,-65 -66,-72 -20,-69 24,-60 54,-41 67,-14 56,2! 44,-3 30,1! 18,-4 -4,0! -14,-5 -38,0! -50,-4 -72,3! -92,-4 -140,6', { w: [2, 5.4], rough: 0.5, step: 5 });
    G.wide = Math.min(300, Math.max(280, Stage.view.r + 50)); G.coats = cel(G.sprites, [0, 1], (g, top) => {
      if (!top) { G.coat.draw(g, C.cloth, C.ink); G.coat.within(g, () => { G.coatSh.fill(g, C.ink); G.lit.fill(g, C.nap); G.pocket.fill(g, C.nap); }); return; }
      at(g, 122, -72, 0.12, 1, () => G.half.draw(g, C.heart, C.ink)); at(g, 158, -72, 0.3, 1, () => G.star.draw(g, C.star, C.ink));
      G.coat.within(g, () => at(g, 0, -36, 0.2, 1, () => { G.sash.draw(g, C.sash, C.ink); G.sashLn.fill(g, C.ink); G.sashSh.fill(g, C.ink); for (const w of G.sashTx) word(g, w, C.ink, C.sash); })); G.collar.forEach((c) => c.draw(g, C.pale, C.ink)); hatch('36,-80! 64,-86! 80,-62! 60,-46!', { a: 2.3, s: 4.4, w: 1.6, fray: 8 }).fill(g, C.ink);
    }, [-G.wide, -112, G.wide, 122], 1);          // only as wide as the glass
    G.snout = cel(G.sprites, [0], (g) => { G.nose.draw(g, C.pale, C.ink); G.nose.within(g, () => { G.noseSh.fill(g, C.ink); feather('5,24 12,40 11,50', { n: 6, len: [3, 9], w: 2.6, dir: Math.PI, flat: 1 }).fill(g, C.ink); }); }, [-60, -60, 60, 63], 1.4); G.eared = cel(G.sprites, [0], (g) => { G.ear.draw(g, C.pale, C.ink); G.earLn.fill(g, C.ink); }, [-50, -60, 50, 60], 1.4);
    G.late = cel(G.sprites, [0], (g) => { blot('-17,-8 -19,-22 -12,-34! -8,-28! -3,-38! 1,-30! 8,-37! 9,-28! 17,-27 18,-12 13,3 6,9! 7,16! 22,22 29,44 30,140! -30,140! -29,44 -22,22 -7,16! -7,8!', { rough: 0.7, step: 3 }).fill(g, C.ink); for (const d of [-1, 1]) blot(`${d * 15},-6 ${d * 23},-10 ${d * 22},0 ${d * 15},3`, { rough: 0.4, step: 2 }).fill(g, C.ink); blot('18,20! 30,18 40,30 42,70! 20,70!', { rough: 0.8 }).fill(g, C.ink); for (const d of [-1, 1]) brush(`${d * 12},21,.8 ${d * 14},40,2.6 ${d * 13},64,1`, { rough: 0.5 }).fill(g, C.far); }, [-36, -44, 46, 142]);      // who is late: a head of hair, two ears and a school bag
  }

  /* ---------------------------------------------------------------- YOU
     nerve 0: hands up, knees together. 1: legs apart, and a grin she can feel through the glass */
  function you(g, t, x, y, z, nerve, blink) {
    const n = clamp(nerve), j = Stage.calm ? 0 : Math.sin(t * 36) * (1 - n) * 0.05 * z;
    const S = (d) => { const ax = x + d * z * lerp(0.84, 1.06, n) + j, ay = y - z * lerp(1.04, 0.98, n), lx = x - d * z * lerp(0.76, 1.02, n) - j * d, ly = y + z; return [[ax, ay, z * 0.36], [lerp(ax, x, 0.5), lerp(ay, y, 0.5), z * 0.46], [x, y, z * 0.5], [lerp(lx, x, 0.5) + d * z * 0.1 * (1 - n), lerp(ly, y, 0.45), z * 0.48], [lx, ly, z * lerp(0.34, 0.44, n)]]; };
    const a = S(-1), b = S(1); for (const [e, c] of [[z * 0.26, C.pale], [0, BLUE]]) { line(g, a.map((q) => [q[0], q[1], q[2] + e]), c); line(g, b.map((q) => [q[0], q[1], q[2] + e]), c); }
    const r = z * 0.27, lid = blink ? 0.12 : 1; for (const d of [-1, 1]) { dot(g, x + d * z * 0.27, y - z * 0.2, r, r * 1.16 * lid, C.pale); if (!blink) dot(g, x + d * z * 0.26, y - z * lerp(0.24, 0.16, n), z * lerp(0.09, 0.13, n), z * lerp(0.1, 0.15, n), C.ink); }
    if (n > 0.4) { for (const d of [-1, 1]) line(g, [[x + d * z * 0.64, y - z * 0.68, z * 0.05], [x + d * z * 0.32, y - z * 0.5, z * 0.2], [x + d * z * 0.06, y - z * 0.32, z * 0.05]], C.ink); g.beginPath(); g.moveTo(x - z * 0.4, y + z * 0.16); g.quadraticCurveTo(x, y + z * 0.34, x + z * 0.4, y + z * 0.12); g.quadraticCurveTo(x + z * 0.05, y + z * 0.9 * n, x - z * 0.4, y + z * 0.16); g.fillStyle = C.ink; g.fill(); line(g, [[x - z * 0.29, y + z * 0.27, z * 0.04], [x, y + z * 0.37, z * 0.15], [x + z * 0.3, y + z * 0.24, z * 0.04]], C.pale); }
    else dot(g, x, y + z * 0.3, z * 0.13, z * (0.12 + 0.05 * Math.sin(t * 27)), C.pale);
  }

  /* ---------------------------------------------------------------- the glasses
     Local: 0,0 the middle of a lens, x outward. open 1 as made, 0 a slit, 1.3 shock. They are the only eyes she admits to */
  function rimOf(o, sl) {
    const T = o < 1 ? o : 1 + (o - 1) * 0.6, B = o < 1 ? lerp(0.5, 1, o) : 1 + (o - 1) * 0.5;
    return sample([[-34, T * -25 + 9 * sl], [4, T * -34 + sl], [41, T * -37 - 5 * sl], [51, T * -12], [41, B * 22], [12, B * 43], [-19, B * 33], [-36, B * 6 + 4 * sl]].map((q) => ({ x: q[0], y: q[1], w: 0 })), true, 5);
  }
  const PATCH = rimOf(0.96, 0.8).map((v) => [v[0] * 0.96, v[1] * 0.96]);
  function lens(g, t, d, o) {
    const q = rimOf(o.open, o.slant), N = normals(q, true), n = q.length, up = area(q) < 0 ? -1 : 1, trace = (e, hv, back) => { for (let j = 0; j < n; j++) { const i = back ? n - 1 - j : j, nx = N[i][0] * up, ny = N[i][1] * up, k = e + hv * clamp((nx * 0.5 * d + ny) * 0.6 + 0.4); j ? g.lineTo(q[i][0] + nx * k, q[i][1] + ny * k) : g.moveTo(q[i][0] + nx * k, q[i][1] + ny * k); } g.closePath(); }, bare = o.state === 2;
    const ring = (e, hv, color, inner) => { g.beginPath(); trace(e, hv, false); if (bare) trace(inner ? 2.2 : 0, 0, true); g.fillStyle = color; g.fill(); };
    g.save(); g.scale(d, 1); ring(8.4, 4.8, C.ink); ring(7, 0, C.rim, 1);
    if (!bare) {
      g.beginPath(); trace(2.2, 0); g.fillStyle = C.ink; g.fill(); g.save(); g.beginPath(); trace(0, 0); g.clip(); g.scale(d, 1);
      if (o.state === 1) for (const [w, x, y, a, k] of SHARDS) { g.save(); g.beginPath(); for (const v of w) g.lineTo(v[0], v[1]); g.closePath(); g.clip(); g.translate(x, y); g.rotate(a); reflection(g, t + x * 0.02, { ...o, look: { x: o.look.x * 0.3, y: o.look.y }, me: [o.me[0] * 0.78 * k, o.me[1], o.me[2], o.me[3]] }); g.restore(); } else reflection(g, t, o);
      if (o.state === 1) for (const q2 of CRACKS) line(g, q2, C.ink); g.restore();
    } else { g.save(); g.beginPath(); trace(1, 0); g.clip(); g.scale(d, 1); for (const v of LEFT) { g.beginPath(); for (const w of v) g.lineTo(w[0], w[1]); g.closePath(); g.fillStyle = C.sun; g.fill(); g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke(); } g.restore(); }
    g.restore();
  }
  /* a lens after the first half of a fight: now there are three of you */
  const SHARDS = [[[[4, -30], [-90, -60], [-90, 90], [-22, 90]], -23, 1, -0.16, 0.9], [[[4, -30], [-22, 90], [24, 90]], 1, 7, 0.05, 0.8], [[[4, -30], [24, 90], [90, 90], [90, -60]], 25, -2, 0.15, 0.95]];
  const CRACKS = [[[4, -30, 6], [-2, -8, 3.6], [-9, 14, 3.2], [-11, 34, 2], [-16, 60, 1.4]], [[4, -30, 6], [9, -6, 3.6], [11, 14, 3], [17, 40, 2], [21, 62, 1.4]], [[4, -30, 5], [-16, -22, 2.8], [-32, -25, 2.2], [-60, -16, 1.2]], [[4, -30, 5], [22, -25, 2.8], [36, -16, 2.2], [62, -18, 1.2]], [[4, -30, 4], [6, -44, 2.6], [2, -60, 1.2]], [[-16, -22, 2.2], [-20, -36, 1.4], [-18, -50, 0.8]]];
  /* what is left of the other one, and what was behind it all this time. x, y: where it sits in her face, whatever the glasses do */
  const LEFT = [[[-60, -50], [-30, -50], [-39, -22]], [[34, 48], [60, 20], [40, 14]], [[-52, 30], [-20, 60], [-26, 30]], [[30, -60], [60, -30], [44, -24]]];
  function fury(g, t, x, y, o) {
    const r = 24, h = r * clamp(o.shut ? 0.08 : o.open > 0.9 ? 1 : lerp(0.5, 1, o.open / 0.9), 0.1, 1.2), j = Stage.calm ? 0 : 0.8, ix = lerp(o.look.x * 10, -13, o.squint) + noise1(t * 21, 3) * j, iy = 2 + o.look.y * 8 * (1 - o.squint * 0.6) + noise1(t * 19, 5) * j, sl = clamp(o.slant, -1, 1.6);
    at(g, x, y, 0, 1, () => {
      g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, 1, r + 6, h + 5, 0, 0, TAU); g.fill();
      if (o.shut) line(g, [[-26, -9, 1], [-2, 0, 5], [24, 7, 5, 1], [-2, 9, 4], [-26, 13, 1]], C.pale);
      else {
        dot(g, 0, 1, r, h, C.pale); g.save(); g.beginPath(); g.ellipse(0, 1, r, h, 0, 0, TAU); g.clip();
        for (const [a, l] of [[0.45, 15], [2.5, 14], [5.7, 15]]) line(g, [[Math.cos(a) * r, 1 + Math.sin(a) * r, 4.4], [Math.cos(a + 0.16) * (r - l * 0.5), 1 + Math.sin(a + 0.16) * (r - l * 0.5), 3], [Math.cos(a - 0.1) * (r - l), 1 + Math.sin(a - 0.1) * (r - l), 0.8]], C.vein);        // three veins. One for every rule
        dot(g, ix, iy, 10.6, 10.6, C.ink); dot(g, ix, iy, 8.4, 8.4, C.iris); dot(g, ix, iy, 4.2, 4.2, C.ink); dot(g, ix - 3, iy - 3.4, 2.2, 2.2, C.pale); g.restore();
        g.save(); g.beginPath(); g.ellipse(0, 1, r + 2, h + 2, 0, 0, TAU); g.clip(); const top = -r * 0.62 - (o.open - 1) * 20; g.beginPath(); g.moveTo(-40, -60); g.lineTo(40, -60); g.lineTo(40, top - 7 * sl); g.lineTo(-40, top + 7 * sl); g.fillStyle = C.ink; g.fill(); g.restore();
      }
      line(g, [[-21, h + 10, 0.8], [0, h + 15.5, 4], [21, h + 9, 0.8]], C.ink); line(g, [[-14, h + 18, 0.8], [1, h + 22.5, 3.2], [16, h + 17, 0.8]], C.ink);
    });
  }
  /* what is in front of her: a dark room, the lamp over the desk, a page, and you */
  function reflection(g, t, o) {
    g.fillStyle = C.ink; g.fillRect(-90, -90, 180, 180); g.save(); g.rotate(-o.level); g.translate(o.look.x * 4, o.look.y * 3 + (o.open < 0.6 ? (0.6 - o.open) * 34 : 0));
    if (pot === 'full') { g.fillStyle = C.sky; g.fillRect(-110, -15, 220, 12); g.fillStyle = C.sun; g.fillRect(-110, -7, 220, 60); } else { g.fillStyle = C.pale; for (const [y, h] of [[-19, 1.6], [-13, 3], [-5.6, 4.6]]) g.fillRect(-110, y, 220, h); }
    g.fillStyle = C.pale; g.beginPath(); g.moveTo(-110, 20); g.quadraticCurveTo(0, 4, 110, 20); g.lineTo(110, 90); g.lineTo(-110, 90); g.fill();
    you(g, t, o.look.x * 12 + o.me[2], 8 + o.look.y * 5 + o.me[3], o.me[0], o.me[1], t % 3.7 < 0.13); g.restore();
    const u = ((t + 1.1) % 5.3) / 0.5; if (u < 1) { const x = lerp(-90, 90, u); g.fillStyle = C.pale; g.beginPath(); g.moveTo(x, -60); g.lineTo(x + 16, -60); g.lineTo(x - 20, 60); g.lineTo(x - 36, 60); g.fill(); g.beginPath(); g.moveTo(x + 23, -60); g.lineTo(x + 28, -60); g.lineTo(x - 8, 60); g.lineTo(x - 13, 60); g.fill(); }
  }
  /* small, round, tired, and the frames have left their mark round them: she has not had these off since September */
  function peek(g, x, y, f, o) {
    g.save(); g.translate(x, y); g.scale(f, 1); const r = 14.5, h = r * clamp(o.open, 0.1, 1.4);
    if (!(o.flush > 0.1)) line(g, [[-52, 14, 0.8], [-31, 40, 4], [12, 25, 0.8]], C.vein);
    if (o.open < 0.08) line(g, [[-19, 1, 1.4], [-2, 9, 6.6], [16, 13, 7.4, 1], [-2, 18, 5.6], [-19, 24, 1.4]], C.ink);
    else {
      dot(g, 0, 0, r + 3.4, h + 3.4, C.ink); dot(g, 0, 0, r, h, C.pale); g.save(); g.beginPath(); g.ellipse(0, 0, r, h, 0, 0, TAU); g.clip(); const q = 6 * o.iris; dot(g, (o.look.x * (1 - o.squint) * f + o.squint * 0.95) * 8, o.look.y * 6 * Math.min(1, o.open), q, q, C.ink); dot(g, (o.look.x * (1 - o.squint) * f + o.squint * 0.95) * 8 - q * 0.3 * f, o.look.y * 6 * Math.min(1, o.open) - q * 0.4, q * 0.3, q * 0.3, C.pale); g.restore();
      line(g, [[-r * 0.95, h + 6, 0.8], [0, h + 10.4, 3.4], [r * 0.95, h + 6, 0.8]], C.ink);
    }
    g.restore();
  }

  /* shut it is a barrier. open, there is a fence behind it */
  function maw(g, m) {
    const W = m.w, sk = m.skew * W * 0.6, open = Math.max(0, m.open), l = m.l, r = m.r, top = m.top;
    if (open < 3.5) { line(g, [[-W - 2, l + 2, 1], [-W * 0.56 + sk * 0.4, lerp(l, top, 0.74), 4.6], [sk, top, 5.8], [W * 0.56 + sk * 0.4, lerp(r, top, 0.74), 4.6], [W + 2, r + 2, 1]], C.ink); return; }
    const cy = 2 * top - (l + r) / 2, low = (top + open - (l + r) * 0.125) / 0.75, T = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * sk + k * k * W, v * v * l + 2 * v * k * cy + k * k * r]; }, path = () => { g.beginPath(); g.moveTo(-W, l); g.quadraticCurveTo(sk, cy, W, r); g.bezierCurveTo(W * 0.95, lerp(r, low, 0.98), -W * 0.95, lerp(l, low, 0.98), -W, l); g.closePath(); };
    { const k = smooth(22, 40, open); if (k > 0) line(g, [[W * 0.9, r + 2, 2], [W * 0.98, lerp(r, top + open, 0.5), 30 * k], [W * 0.56, top + open + 3, 20 * k], [W * 0.1, top + open + 7, 2]], C.ink); }      // wide open it meets the shadow on her cheek, and nothing is left shining in between
    path(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); path(); g.clip();
    const n = 7, b = W * 2 / n, grit = clamp(m.grit), hU = lerp(Math.min(17, open * 0.45), open * 0.52 + 3, grit), hL = lerp(open > 40 ? 9 : 0, open * 0.56 + 3, grit), base = (k) => lerp(lerp(l, r, k), top + open, Math.pow(4 * k * (1 - k), 0.55)) + 3;
    if (grit < 0.5 && open > 18) { dot(g, sk * 0.5 + 2, top + open + 3, W * 0.56, open * 0.36, C.tongue); line(g, [[sk * 0.5, top + open * 0.72, 0.6], [sk * 0.5 + 1, top + open - 2, 2.6]], C.ink); }
    if (hL > 0.5) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; g.fillStyle = C.pale; g.fillRect(-W + b * i + 1.1, base(k) - hL, b - 2.2, hL + 6); }
    for (let i = 0; i < n; i++) { const p = T((i + 0.5) / n); g.fillStyle = C.pale; g.fillRect(p[0] - b * 0.44, p[1] - 5, b * 0.88, hU + 5); }
    const wire = (at2, h) => { const q = [], z = clamp(h * 0.24, 1.7, 2.3); for (let i = 0; i <= 8; i++) q.push(at2(i / 8)); line(g, q.map(([x, y]) => [x, y, z]), C.ink); for (let i = 0; i < n; i++) { const [x, y] = at2((i + 0.5) / n); g.fillStyle = C.ink; g.fillRect(x - z * 1.75, y - z * 1.75, z * 3.5, z * 3.5); g.fillStyle = C.brace; g.fillRect(x - z, y - z, z * 2, z * 2); } };      // braces
    if (hU > 6) wire((k) => { const p = T(k); return [p[0], p[1] + hU * 0.5 - (hU > 9 ? 1 : 0)]; }, hU); if (hL > 9) wire((k) => [-W + 2 * W * k, base(k) - hL * 0.5], hL);
    g.restore();
    for (const [x, y, d] of [[-W, l, -1], [W, r, 1]]) line(g, [[x + d * 4, y - 9, 0.6], [x + d * 9, y, 3.4], [x + d * 5, y + 9, 0.6]], C.ink);
  }

  /* everything that is true this frame: the pose, and on it her habits, what is loaded, and how the fight is going */
  function moment(t, s) {
    const p = G.pose(s, t), q = Object.assign({}, p, { specs: p.specs.slice(), open: p.open.slice(), slant: p.slant.slice(), mouth: Object.assign({}, p.mouth), sign: p.sign.slice(), me: p.me.concat(0, 0), hand: p.hand.slice() }), S = G.sp, blow = s.hurt * s.hurt, jig = s.calm ? 0 : 1;
    const quiet = s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think', load = clamp(S.load(t, quiet ? clamp(s.load || 0) : 0)), e = s.enraged, home = clamp(S.rest(t, s.mood === 'idle' ? 1 : 0)), bad = home * smooth(0.45, 1, e);
    const h = habits(t, s.calm, e), free = home * (1 - smooth(0.05, 0.5, load)); idling(t, q, free, h, e);
    if (bad > 0.001) { Object.assign(q, F.mix(q, WORSE, bad)); q.sign[0] += (Math.sin(t * 1.3) * 5 + noise1(t * 9, 21) * 2 * (s.calm ? 0 : 1)) * bad; q.sign[1] += Math.sin(t * 1.9 + 1) * 5 * bad; q.sign[2] += Math.sin(t * 1.6 + 2) * 0.035 * bad; q.tap = drumming((t * 0.7 % 3) / 0.7, 3).map((v) => v * bad); } if (e > 0.5 && !(s.mood === 'dying' && q.front > 0.5 && s.moodT > 1) && (s.mood === 'think' || Math.round(q.spin) % 2 === 0)) q.spin += smooth(0.5, 0.95, e);
    q.load = load; if (load > 0.004) heavy(t, q, load);
    const see = G.look(s, t, 0, -206); q.look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }; if (q.glance) { q.look.x *= 1 - q.glance; q.look.y = lerp(q.look.y, 1, q.glance); }
    q.look.x = lerp(q.look.x, (q.pan || 0) * 1.4, 0.55 * free); if (q.still) { q.look.x *= 1 - q.still; q.look.y = lerp(q.look.y, 0.2, q.still); } q.yaw = clamp(S.yaw(t, q.yaw + q.look.x * 0.35 + (q.pan || 0) * 0.55), -1, 1); q.tip = clamp(S.tip(t, q.tip), -1, 1); q.breath = Math.sin(t * 1.15) * (1 - (q.still || 0)); q.blow = blow; q.jig = jig;
    if (s.talk > 0.02) { const k = s.talk * Math.abs(Math.sin(t * 11.5)); q.mouth.open += 15 * k * (1 - 0.6 * clamp(q.mouth.grit)); q.mouth.w -= 3 * k; q.brow = q.brow.map(([u, v]) => [u + 4 * k, v]); }
    q.hx = q.x + noise1(t * 36, 2) * 11 * blow * jig; q.hy = -206 + q.y + q.rise * 0.4 - q.breath * 1.6 - 9 * blow - s.beat * 2.4; q.ang = q.turn + noise1(t * 30, 4) * 0.05 * blow * jig; q.big = q.size * (1 - blow * 0.05);
    if (q.front <= 0.5) q.ram = 0;          // off the page: then somebody has to hold it again
    q.swing = S.swing(t, q.hx + q.ang * 120) - (q.hx + q.ang * 120); q.bounce = S.bounce(t, q.hy) - q.hy;
    { const n = tight(), k = n * smooth(80, 150, q.hand[0]); if (n) { q.sign[0] += n * smooth(70, 150, q.sign[0]); q.hand[0] += k; q.elbow = [q.elbow[0] + k * 0.6, q.elbow[1]]; } }
    if (q.hold < 0.5) q.hand[0] -= F.within(q.hand[0], F.hand.out(q.fingers, q.wrist, 1.15, 0.9) * smooth(0, 0.5, Math.cos(q.wrist))) * (1 - q.hold * 2);          // an empty hand in the air has all its fingers in the window
    { const d = clamp(q.hold) * clamp((0.8 - q.sign[3]) * 5) * smooth(40, 90, q.sign[0]) * F.below(q.sign[1], 196 * q.sign[3]); q.sign[1] += d; q.sign[0] += d * 0.65; }          // what she holds up is there to be read: under the bar with it, and past her hair
    // the right hand: where the pose says, or where the sign is
    const [sx, sy, sa, sk] = q.sign, R = q.reach * sk, HK = 1.15, w = q.wrist + sa * q.hold, gx = sx - Math.sin(sa) * R, gy = sy + Math.cos(sa) * R; q.hk = HK; q.wr = w;
    q.on = [gx, gy, sa, sk]; const ox = gx - (Math.cos(w) * -2 + Math.sin(w) * 44) * HK, oy = gy - (Math.sin(w) * -2 - Math.cos(w) * 44) * HK; q.hd = [lerp(q.hand[0], ox, q.hold), lerp(q.hand[1], oy, q.hold)];
    return q;
  }
  /* Nobody stands as still as she does. What moves is the head, like the camera over the bicycle racks: at one speed, from here to there, and then it has
     seen you. Meanwhile the one in the lens tries his luck. 29 seconds, then from the start.
     returns pan, close 0..1 she comes nearer, warn 0..1..2 two fingers at her eyes, then at you, sneak and hop of the one in the lens, tap */
  const along = (k, keys) => { for (let i = 1; i < keys.length; i++) if (k < keys[i][0]) { const a = keys[i - 1], b = keys[i]; return a[1] + (b[1] - a[1]) * (k - a[0]) / (b[0] - a[0]); } return keys[keys.length - 1][1]; };
  const PAN = [[0, 0], [1.3, 0], [1.42, 0.08], [2.8, -0.8], [5, -0.8], [5.12, -0.88], [7.2, 0.7], [8.2, 0.7], [8.6, 0], [13.1, 0], [13.2, -0.07], [14.3, 0.62], [15.6, 0.62], [16.1, 0.1], [19.8, 0.1], [19.9, 0.18], [21.6, -0.72], [23, -0.72], [23.5, 0], [26.6, 0], [26.7, 0.06], [27.4, -0.4], [28.6, -0.4], [29.2, 0]];
  const SNEAK = [[0, 0], [3, 0], [4.8, 1], [6.2, 1], [6.6, 0], [21.9, 0], [23.2, -1], [23.6, -1], [23.9, 0], [29.2, 0]];
  const CLOSE = [[0, 0], [0.1, -0.08], [0.24, 0.5], [0.6, 0.52], [0.74, 1.04], [0.84, 1], [2.9, 1.05], [3.02, 1.09], [3.4, 0], [3.5, 0]], CAME = [8.9, 24], WARN = [[0, 0], [0.34, 1.06], [0.44, 1], [1.24, 1], [1.5, 2.05], [1.6, 2], [2.4, 2], [2.75, 0]];
  /* four fingers on your page, the little one first, n times over. u: seconds since the first */
  const drumming = (u, n) => [0, 1, 2, 3].map((i) => { const v = (u - i * 0.055) / 0.36; return v > 0 && v < n ? Math.max(0, Math.sin((v % 1) * TAU * 0.72)) : 0; });
  function habits(t, calm, e) {
    const k = ((t % 29.2) + 29.2) % 29.2, near = CAME.map((c) => k - c).find((u) => u >= 0 && u < 3.5), hop = Math.abs(along(k + 0.02, SNEAK) - along(k, SNEAK)) > 0.002 ? Math.abs(Math.sin(t * 13)) : 0, w = k - 16.2;
    const o = { pan: along(k, PAN) * (calm ? 0.5 : 1), close: calm || near === undefined ? 0 : along(near, CLOSE), warn: calm || e > 0.4 || w < 0 || w > 2.8 ? 0 : along(w, WARN), tink: w > 0.5 && w < 1.2 ? Math.max(0, Math.sin((w - 0.5) * 18)) : 0, sneak: along(k, SNEAK), hop, tap: drumming(k - ([0.9, 13.4, 20, 26.9].find((c) => k > c && k < c + 1.2) || 99), 2) };
    if (e > 0.6) { const n = Math.floor(t / 1.35), j = F.hash(n * 7); o.pan = calm ? o.pan : j * 0.6; }      // when it is worse she looks everywhere at once
    return o;
  }
  const TWO = { curl: [0, 0, 1, 1], spread: 0.6, thumb: 0.8, tuck: 0.6, lean: 0 }, EYES = { hand: [150, -128], wrist: -0.88, fingers: TWO, elbow: [250, -24], over: 1 }, ONYOU = { hand: [146, -122], wrist: -2.5, fingers: TWO, elbow: [252, -60], over: 1 };
  function idling(t, q, w, h, e) {
    q.pan = h.pan * 0.6 * w; const c = h.close * w; q.tap = h.tap.map((v) => v * w); q.still = clamp(c);
    q.me[2] += h.sneak * 22 * w * (1 - clamp(c)); q.me[3] -= h.hop * 4 * w; if (h.tink * w > 0) q.me[3] -= 3 * h.tink;
    if (c) {
      const u = c * (1 - clamp(q.hold)) * (1 - clamp(q.front)), f = 1 + 0.3 * u, v = q.sign; q.sign = [q.x + (v[0] - q.x) * f, v[1] + 26 * u + (v[1] + 206 - q.y) * (f - 1), v[2], v[3] * f];        // the sign behind her comes along, round the same centre: ST and OP stay beside her glasses
      q.size *= 1 + 0.3 * c; q.y += 26 * c; q.tip = lerp(q.tip, -0.42, clamp(c)); q.rise += 5 * c; q.open = q.open.map((v) => lerp(v, 0.86, clamp(c))); q.slant = q.slant.map((v) => lerp(v, 1.4, clamp(c))); q.pan *= 1 - clamp(c);
    }
    if (h.warn * w > 0.01) { const a = Math.min(1, h.warn) * w, b = clamp(h.warn - 1); Object.assign(q, F.mix(q, EYES, a)); if (b > 0) Object.assign(q, F.mix(q, ONYOU, b * w)); q.hand[0] -= h.tink * 9; q.over = h.warn > 0.3 ? 1 : 0; }
  }
  /* what is lying there and has not gone off yet. A glance at it; then the hair starts to come loose and she tries a smile; and then she would rather have the sign in front of her.
     In the lens you can see the same thing from the other side */
  function heavy(t, q, L) {
    const a = smooth(0.35, 0.68, L), b = smooth(0.7, 1, L), c = smooth(0.62, 1, L), m = q.mouth, k = ((t + 0.4) % 2.3) / 0.62;
    q.glance = smooth(0.08, 0.3, L) * (1 - b) * (k < 1 ? smooth(0, 0.18, k) * (1 - smooth(0.8, 1, k)) : 0); q.tip = lerp(q.tip, 0.25, b) - q.glance * 0.4;
    q.me[0] = lerp(q.me[0], 27, smooth(0.05, 1, L)); q.me[1] = Math.max(q.me[1], smooth(0.2, 0.9, L)); q.stray = Math.max(q.stray, L * 0.98); q.bead = a;
    q.open = q.open.map((v) => lerp(v, 1.2, a)); q.slant = q.slant.map((v) => lerp(v, -0.5, a)); q.brow = q.brow.map(([u, v]) => [lerp(u, 11, a), lerp(v, -0.8, a)]);
    q.mouth = { w: lerp(m.w, 27, a), l: lerp(m.l, -5, a), r: lerp(m.r, -6, a), top: lerp(m.top, 3, a), open: lerp(m.open, 9 + Math.sin(t * 33) * 0.8, a), grit: Math.max(m.grit, a), skew: m.skew * (1 - a) };
    q.x += 7 * b; q.y -= 5 * b; q.size *= 1 - 0.05 * b; q.rise -= 10 * b;
    if (c > 0.001) {                                                  // down behind her back, up again in front
      const s = q.sign, had = q.hold > 0.5; if (had || c > 0.5) { const u = q.hold > 0.5 ? c : (c - 0.5) * 2; q.sign = q.hold > 0.5 ? s.map((v, i) => lerp(v, SHIELD[i], u)) : [SHIELD[0], lerp(200, SHIELD[1], outBack(u)), SHIELD[2], SHIELD[3]]; q.front = u > 0.4 || q.hold < 0.5 ? 1 : 0; q.hold *= 1 - u; q.grab = !had || u > 0.3 ? 1 : 0; const stop = Math.round(q.spin / 2) * 2; q.spin = had ? lerp(q.spin, stop, smooth(0.02, 0.5, u)) : stop; } else q.sign = [s[0], lerp(s[1], 220, c * 2), s[2], s[3]];
    }
  }

  /* she has glasses already. so what they get is eyelashes. And there is not much room over her head: horns go into the hair */
  const LASH = ['-1.72,-.62,.8 -1.42,-1.18,1.3 -.7,-1.3,1.5 .2,-1.2,1.4 .92,-.84,.8', '-1.5,-1.1,1.5 -1.9,-1.42,1.2 -2.16,-1.5,.6', '-1.06,-1.28,1.5 -1.3,-1.72,1.2 -1.5,-1.96,.6', '-.5,-1.3,1.5 -.56,-1.8,1.2 -.64,-2.06,.6', '.06,-1.22,1.4 .16,-1.66,1.1 .16,-1.92,.6', '-1.2,1.02,1.2 -1.42,1.42,.7', '-.66,1.3,1.2 -.74,1.72,.7', '-.1,1.38,1.1 -.08,1.76,.6'];
  const OWN = { glasses: [{ on: 'l', s: LASH, drip: [[0, 0.06, 24]] }, { on: 'r', s: LASH.map((q) => (BT.Doodles ? BT.Doodles.mirror(q) : q)), drip: [[0, 0.06, 15]] }] };
  function head(g, t, s, q) {
    const e = s.enraged, X = (k) => q.yaw * k, Y = (up, down) => -q.tip * (q.tip > 0 ? up : down), drop = Math.max(0, q.mouth.open - 12) * 0.6, tf = q.tip > 0 ? 1 - 0.16 * q.tip : 1;
    const skin = (x, y, o) => { const k = smooth(14, 108, y), f = 1 - smooth(-80, -12, y); o[0] = x + X(4) + X(9) * k; o[1] = y + Y(22, 13) * k + Y(8, 10) * f + drop * smooth(56, 104, y); }, inner = (x, y, o) => { skin(x, y, o); o[0] += X(9); }, chin = [0, 0];
    for (const d of [-1, 1]) at(g, d * (91 - Math.max(0, d * q.yaw) * 13) - X(5), 40 + Y(-10, -14), 0, d * (1 - 0.35 * Math.max(0, d * q.yaw)), () => G.eared(0).draw(g), 1);
    G.face.draw(g, C.pale, C.ink, skin);
    G.face.within(g, () => { if (q.flush > 0.01) { const y = lerp(126, -40, q.flush); g.fillStyle = C.flush; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(-130 + i * 21.7, y + Math.sin(i * 1.9 + t * 7) * 3.4); for (const [a, b] of [[130, 60], [80, 89], [52, 102], [24, 109], [0, 111], [-24, 109], [-52, 102], [-80, 89], [-130, 60]]) { skin(a, b, chin); g.lineTo(chin[0], Math.max(y, chin[1] - (q.tip < 0 ? q.tip * 18 : q.tip * 8))); } if (pot === 'full') g.fill(); else { g.beginPath(); for (let i = 0; i < 34; i++) { const x = -112 + i * 6.8, h = F.hash(i * 5), top = y + Math.sin(i * 1.9 + t * 7) * 3 - 8 - 16 * h; g.moveTo(x - 7, 150); g.lineTo(x + 6, top); g.lineTo(x - 7 + 3.2 + 1.2 * h, 150); } g.fill(); } } G.freckles.fill(g, C.ink, inner); G.faceSh.fill(g, C.ink, inner); G.faceFe.fill(g, C.ink, inner); G.cast.fill(g, C.ink, inner); G.under.fill(g, C.ink, (x, y, o) => { skin(x, y, o); o[1] += q.tip < 0 ? -q.tip * 18 : -q.tip * 8; }); }, skin);
    G.chin.fill(g, C.pale, skin); G.jaw.fill(g, C.pale, skin); G.lines.fill(g, C.ink, inner);
    /* where the glasses always were the light never came, and the red does not get there either */
    const off = Math.hypot(q.specs[0], q.specs[1]) + q.split * 20, out = off > 6 || e > 0.45; if (out) for (const d of [-1, 1]) at(g, d * 49 + X(15), Y(20, 24), 0, d, () => { g.beginPath(); PATCH.forEach((v) => g.lineTo(v[0], v[1])); g.closePath(); g.fillStyle = C.pale; g.fill(); }, 1);
    at(g, X(17), 74 + Y(24, 17), 0, 1, () => maw(g, q.mouth));
    if (off >= 6) at(g, X(24), Y(28, 32), 0, 1, () => { G.snout(0).draw(g); if (q.tip > -0.7) G.nostril.fill(g, C.ink); }, q.tip < 0 ? 1 + q.tip * 0.18 : 1);
    if (out) for (const [i, d] of [[0, -1], [1, 1]]) if (i && e > 0.45) fury(g, t, 47 + X(15), Y(20, 24), { open: q.open[1], slant: q.slant[1], look: q.look, squint: q.squint, shut: q.eye[1] < 0.1 || q.blow > 0.5 }); else if (off > 6) peek(g, d * 34 + X(16), -3 + Y(20, 24), d < 0 ? 1 : -1, { open: q.eye[i], iris: q.iris, look: q.look, squint: q.squint, flush: q.flush });
    const away = Math.sign(q.yaw) * Math.max(0, Math.abs(q.yaw) - 0.24), near = !away ? undefined : (x, y, o) => { o[0] = x * away < 0 && Math.abs(x) < 88 && y > -86 ? x + away * 110 * (1 - 0.7 * smooth(0, 40, y)) : x; o[1] = y; }; at(g, X(4), Y(5, 24), 0, 1, () => { G.dome.black(g, C.ink, near); G.combed.fill(g, C.strand); G.gleam.fill(g, C.pale); G.crown.fill(g, C.edge, near); at(g, X(9), 0, 0, 1, () => G.part.fill(g, C.pale)); if (e < 0.25) G.band.draw(g, C.pale, C.ink); });
    if (e >= 0.25 && e < 0.98) { const k = (e - 0.25) / 0.73; at(g, 60 * k, -330 * k + 150 * k * k, 2.6 * k, 1 + 0.2 * k, () => G.band.draw(g, C.pale, C.ink)); }
    for (const [i, d] of [[0, -1], [1, 1]]) { const [up, sl] = q.brow[i], y = Y(15, 25) - up; for (const [w, col] of [[4.6, C.pale], [0, C.ink]]) line(g, [[d * 80 + X(12), -46 + y * 0.9 - sl * 4, 1.4 + w], [d * 53 + X(13), -55 + y, 10 + w], [d * 16 + X(15), -43 + y + sl * 9, 5 + w]], col); }
    // the glasses. cut in two they swing from the ears, one half on each
    const put = (d, fn) => { const k = q.split; if (k < 0.01) return at(g, X(15) + q.specs[0], Y(20, 24) + q.specs[1], q.specs[2], 1, fn, tf); at(g, d * lerp(98, 95, k), lerp(-14, 14, k), -d * k * (1.35 + 0.16 * Math.sin(s.moodT * 11 + d) * Math.exp(-s.moodT * 2.4)), 1, () => { g.translate(-d * 98, 14); fn(); }); };
    if (q.cry > 0.5) { const u = (t * 0.55) % 1, k = clamp((u - 0.42) / 0.5); F.drop(g, -49 + 5 * k, -6 + 121 * k * k, 6.4 * Math.min(1, u * 3.4) * (u > 0.88 ? Math.max(0, (0.95 - u) * 14) : 1), Math.PI / 2, C.pale, C.ink); }      // it wells up, goes behind the glasses, they have slid down, and drips off below them
    // one bridge. It hangs on the inner corner of either lens, behind the rims, and what is left of it does too
    const hinge = (i) => { const d = i ? 1 : -1, o = q.open[i]; return [d * (14 + 5 * Math.max(0, d * q.yaw)), (o < 1 ? o : 1 + (o - 1) * 0.6) * -25 + 9 * q.slant[i] + 7]; };
    if (q.split < 0.1) put(0, () => { const [a, b] = [hinge(0), hinge(1)]; for (const [w, c] of [[13.5, C.ink], [8, C.rim]]) line(g, [[...a, w], [0, (a[1] + b[1]) / 2 - 7, w], [...b, w]], c); });
    for (const [i, d] of [[0, -1], [1, 1]]) put(d, () => { const far = Math.max(0, d * q.yaw); if (q.split > 0.1) { const [x, y] = hinge(i); for (const [w, c, e] of [[13, C.ink, 0], [7.5, C.rim, 1.6]]) line(g, [[x + d * 3, y, w], [d * (3 + e), y - 6, w * 0.8]], c); } line(g, [[d * 92, -14, 8], [d * (104 - far * 14), 16 + Y(-10, -14) - q.specs[1] * 0.6, 9]], C.ink); at(g, d * 51 * (1 - far * 0.06), 0, 0, 1 - far * 0.16, () => lens(g, t, d, { open: q.open[i], slant: q.slant[i], look: q.look, level: q.ang + q.specs[2] - d * q.split * 1.35, me: q.me, state: e > (i ? 0.45 : 0.15) ? i + 1 : 0 }), 1); });
    if (e > 0.45 && e < 0.99) for (let i = 0; i < 7; i++) { const k = (e - 0.45) / 0.54, b = -2.4 + i * 0.62, v = 90 + 70 * Math.abs(F.hash(i * 3)), z = 9 + 6 * Math.abs(F.hash(i * 7)); at(g, 51 + X(15) + Math.cos(b) * (20 + v * k), Math.sin(b) * (20 + v * k) + 130 * k * k, i + k * 9, 1, () => { g.beginPath(); g.moveTo(-z, z * 0.5); g.lineTo(z * 0.9, z * 0.3); g.lineTo(-z * 0.1, -z); g.closePath(); g.fillStyle = [C.sun, C.ink, C.sky, C.pale][i % 4]; g.fill(); g.lineWidth = 2.8; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); }); }
    if (off < 6) at(g, X(24), Y(28, 32), 0, 1, () => { G.snout(0).draw(g); if (q.tip > -0.7) G.nostril.fill(g, C.ink); }, q.tip < 0 ? 1 + q.tip * 0.18 : 1);
    // what does not lie flat any more
    for (let i = 0; i < 3; i++) { const k = outBack(clamp((q.stray - 0.15 - i * 0.28) * 6)); if (k < 0.02) continue; const x = [-26, 38, 8][i], y = [-119, -114, -124][i], d = [-1, 1, 1][i], w = Math.sin(t * 5 + i * 2) * 3 + q.swing * 0.12; line(g, [[x, y + 3, 5], [x + d * 6 * k, y - 16 * k, 4.4], [x + d * 22 * k + w, y - 30 * k, 3.4], [x + d * (34 * k) + w * 1.6, y - 20 * k, 0.6]], C.ink); }
    if (q.bead > 0.1) { const u = (t * 0.42) % 1, v = smooth(0, 1, u); F.drop(g, lerp(-98, -90, v), lerp(-26, 66, v * v), 8.4 * q.bead * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, C.pale, C.ink); }
    if (q.sweat > 0.15) for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1, a = -0.9 - i * 0.16; F.drop(g, d * (104 + u * 60), -40 - 10 * i + Math.sin(a) * u * 60 + u * u * 96, (7.6 - i * 0.6) * q.sweat * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-51 + X(15), Y(20, 24), 34], [51 + X(15), Y(20, 24), 34]], mouth: [X(17), 72 + Y(24, 17), Math.max(26, q.mouth.w)], chin: [X(13), 112 + Y(22, 13) + drop], brow: [X(13), -52 + Y(15, 25), 44], top: [X(6), -84 + Y(5, 24), 64, 44], k: 1.12, own: OWN });
  }

  function coat(g, t, s, q) {
    at(g, 0, 60, q.lean, 1, () => { g.translate(0, -60 + q.rise - q.breath * 2);
      if (Stage.view.r + 40 > G.wide || Math.abs(q.lean) > 0.15) G.coats.live(g, 0); else G.coats(0).draw(g);
      G.neck.draw(g, C.pale, C.ink, (x, y, o) => { const k = 1 - smooth(100, 180, y); o[0] = x + q.hx * k; o[1] = y - 206 + (q.y + q.rise * -0.6) * k; }); G.neck.within(g, () => G.neckSh.fill(g, C.ink, (x, y, o) => { o[0] = x + q.hx * 0.6; o[1] = y - 206; }), (x, y, o) => { const k = 1 - smooth(100, 180, y); o[0] = x + q.hx * k; o[1] = y - 206 + (q.y + q.rise * -0.6) * k; });
      if (Stage.view.r + 40 > G.wide || Math.abs(q.lean) > 0.15) G.coats.live(g, 1); else G.coats(1).draw(g);       // the sash goes under the collar. There is a rule
      { const a = -2.08 + Math.sin(t * 2.3) * 0.04 + q.swing * 0.012 + noise1(t * 24, 8) * q.blow * 0.5, c = Math.cos(a) * 0.72, d = Math.sin(a) * 0.72, x = q.hx * 0.06 + 2, y = -43; for (const [w, col] of [[5.4, C.ink], [2, C.brace]]) for (const k of [-1, 1]) line(g, [[k * 5, -60, w], [x + k * 2.6, -50, w], [x, y, w]], col); at(g, x - (c * 54 - d * 27), y - (d * 54 + c * 27), a, 0.72, () => G.whistle(0).draw(g)); }
    });
  }
  /* wool is dark, and the light gets caught in it on one side: short strokes across the arm from the edge that looks at the lamp, and a thin line round it all, or nobody would know where she stops and the corridor begins */
  function nap(c, u, N) {
    c.fillStyle = C.nap; c.beginPath(); const n = u.length; for (let i = 1; i < n - 1; i++) for (let m = 0; m < 2; m++) { const [x, y, w] = u[i], b = -N[i][0] * 0.62 - N[i][1] * 0.78, d = b > 0 ? 1 : -1, h = Math.abs(F.hash(i * 9 + m * 4)), e = Math.abs(b), l = w * (0.1 + 0.42 * h) * clamp(e * 1.5 - 0.2); if (l < 3) continue; const o = m * 0.5 + 0.2 * h, sx = lerp(x, u[i + 1][0], o), sy = lerp(y, u[i + 1][1], o), ax = sx + N[i][0] * d * w * 0.52, ay = sy + N[i][1] * d * w * 0.52, tx = -N[i][1], ty = N[i][0], z = 1.5 + 1.2 * h; c.moveTo(ax - tx * z, ay - ty * z); c.lineTo(ax - N[i][0] * d * l + tx * l * 0.3, ay - N[i][1] * d * l + ty * l * 0.3); c.lineTo(ax + tx * z, ay + ty * z); } c.fill();
  }
  /* an arm in one piece or in two: the line runs round both of them together, and there is none where they meet */
  function sleeve(g, ...parts) {
    if (pot === 'full') { for (const q of parts) tube(g, q, C.cloth, { w: [3, 8], round: 1, blunt: 0.3, ink: C.ink, inside: (c, u, N) => combed(c, u, N, 0.1, C.ink, 5) }); return; }
    for (const q of parts) tube(g, q, C.ink, { w: [7, 7], round: 1, blunt: 0.3, ink: C.ink }); for (const q of parts) tube(g, q, C.cloth, { w: [1.4, 3.4], round: 1, blunt: 0.3, ink: C.nap }); for (const q of parts) tube(g, q, C.cloth, { w: [0, 0], round: 1, blunt: 0.3, inside: nap });
  }
  function cuff(g, x, y, a, w) { at(g, x, y, a, 1, () => { for (const [e, col] of [[3.6, C.ink], [0, C.pale]]) { g.beginPath(); g.moveTo(-w - e, -8 - e); g.quadraticCurveTo(0, -15 - e, w + e, -8 - e); g.lineTo(w + 1 + e, 12 + e); g.quadraticCurveTo(0, 5 + e, -w - 1 - e, 12 + e); g.closePath(); g.fillStyle = col; g.fill(); } dot(g, w * 0.5, -1, 3, 3, C.ink); }); }
  function rightArm(g, t, q) {
    const [x, y] = q.hd, [ex, ey] = q.elbow, c = Math.cos(q.wr), d = Math.sin(q.wr); if (q.hold > 0.5) { onPole(g, q, ex, ey); return; } const wx = x - d * 24, wy = y + c * 24;
    sleeve(g, [[196, -52 + q.rise, 96], [lerp(200, ex, 0.55) + 6, lerp(-52, ey, 0.5), 100], [ex, ey, 88]],
      [[ex, ey, 88], [lerp(ex, wx, 0.5) + 6, lerp(ey, wy, 0.5) + 2, 80], [wx, wy, 58]]); cuff(g, x - d * 14, y + c * 14, q.wr, 31);
    at(g, x, y, q.wr, q.hk, () => { F.hand(g, q.fingers, SKIN(), { long: 0.9, slim: 1.02, shade: c > 0.4 }); if (q.fingers.curl[0] < 0.3 && q.fingers.curl[1] > 0.7) dot(g, -20, -49, 7.2, 7, C.pale); });
  }
  /* a fist round the pole of the sign: four fingers across it, the thumb over them, and there is pole above it and below it. The wrist points at the elbow */
  function onPole(g, q, ex, ey) {
    const [x, y, a, sk] = q.on, K = 1.08, c = Math.cos(a), d = Math.sin(a), u = ex - x, v = ey - y, l = 62 / Math.hypot(u, v), W = [Math.max(34, (u * c + v * d) * l), Math.min(60, (v * c - u * d) * l)], wx = x + (W[0] * c - W[1] * d) * K, wy = y + (W[0] * d + W[1] * c) * K, turn = a + Math.atan2(W[1] - 6, W[0] - 14) - Math.PI / 2, o = { r: 5, wrist: W, part: 'behind' };
    sleeve(g, [[196, -52 + q.rise, 96], [lerp(200, ex, 0.55) + 6, lerp(-52, ey, 0.5), 100], [ex, ey, 88]],
      [[ex, ey, 88], [lerp(ex, wx, 0.5) + 4, lerp(ey, wy, 0.5) + 4, 80], [wx, wy, 60]]);
    at(g, x, y, a, K, () => F.hold.shaft(g, SKIN(), o)); cuff(g, wx, wy, turn, 27);
    g.save(); at(g, q.sign[0], q.sign[1], a, sk, () => { g.beginPath(); g.rect(-60, 193, 120, 400); g.clip(); G.sign.pole.draw(g, C.pale, C.ink); G.sign.tape.fill(g, C.ink); }); g.restore();
    at(g, x, y, a, K, () => { o.part = 'front'; F.hold.shaft(g, SKIN(), o); });
  }
  /* the edge of the sign, from both sides or from one: fingers in front, the rest of her behind. When it is in front of her she has it by the upper corners,
     elbows out: that way both arms can be seen. The sign is quicker than her left hand, which catches it on its way down */
  function edges(g, t, q) {
    const [sx, sy, sa, sk] = q.sign, R = APO * sk * Math.max(0.3, Math.abs(Math.cos(q.spin * Math.PI))), on = (d) => [sx + Math.cos(sa) * d * R, sy + Math.sin(sa) * d * R];
    if (q.front > 0.5) {
      const k = 0.58, out = 0.74, n = APO * sk - 2, m = 14;
      for (const d of q.left === 'edge' ? [-1, 1] : [1]) {
        const b = sa + d * (Math.PI / 2 - out), nx = Math.sin(d * out + sa), ny = -Math.cos(d * out + sa), ux = d * Math.cos(b), uy = d * Math.sin(b), late = d < 0 ? clamp((sx - 30) / 90) : 0, x = sx + nx * n + ux * m - late * 90, y = sy + ny * n + uy * m + late * 210, wx = x + ux * 92 + nx * 12, wy = y + uy * 92 + ny * 12;
        const ex = Math.max(178, d * wx + 74) * d, ey = Math.max(62, wy + 104);
        sleeve(g, [[ex, ey, 92], [lerp(wx, ex, 0.56) + d * 5, lerp(wy, ey, 0.44), 84], [wx, wy, 60]]); hold(g, x, y, b, k, -d, { arm: () => { cuff(g, -140, -22, -1.5, 38); } });
      }
      return;
    }
    for (const d of q.left === 'edge' ? [-1, 1] : [1]) { const [x, y] = on(d), k = 0.6; const ex = d * Math.max(222, d * x + 60), ey = Math.max(26, y + 150);
      sleeve(g, [[d * 196, -52 + q.rise, 92], [lerp(d * 200, ex, 0.6) + d * 6, lerp(-52, ey, 0.5), 96], [ex, ey, 90]], [[ex, ey, 90], [lerp(ex, x + d * 13, 0.5) + d * 8, lerp(ey, y + 88, 0.5), 80], [x + d * 13, y + 88, 60]]); hold(g, x + d * 3, y - 6, sa + d * Math.PI / 2, k, -d, { arm: () => { cuff(g, -140, -22, -1.5, 36); } }); }
  }
  /* She has two hands, and this is the only place that says where they are. left: 'page' or 'edge' of the sign. right: 'edge', 'side' (down, behind the coat), 'before' or 'behind' her head */
  function hands(q) { const both = q.clutch > 0.5; q.left = both ? 'edge' : 'page'; q.right = both || q.grab > 0.5 ? 'edge' : q.ram ? 'none' : q.hd[1] > 100 && q.hold < 0.5 ? 'side' : q.over > 0.5 ? 'before' : 'behind'; }
  function student(g, t, s) { const q = G.q = moment(t, s); hands(q); q.t = t; q.mood = s.mood; twice(g, s, () => her(g, t, s, q)); }
  function her(g, t, s, q) {
    const e = s.enraged, last = s.mood === 'dying' && q.front > 0.5 && s.moodT > 1, before = q.front > 0.5;
    const sign = () => board(g, q.sign[0], q.sign[1], q.sign[2] + noise1(t * 28, 9) * 0.06 * q.blow * q.jig, q.sign[3], q.spin, last ? 2 : e > 0.5 ? 1 : 0, q.hold > 0.5 || before);
    g.save(); g.beginPath(); g.rect(-700, -900, 1400, 906); g.clip(); if (!before) sign();      // there is a desk in front of her
    if (q.fall < 2.1) {
      g.save(); if (q.fall) { g.translate(190, 60); g.rotate(q.fall); g.translate(-190, -60); } if (q.sink) g.translate(0, q.sink);
      /* blown up it gets more, not less: the sides stand off her cheeks, and a whole lock is lifted, root and all, instead of being squeezed from below */
      const wm = (x, y, o) => { const d = smooth(34, 104, y); o[0] = x + q.swing * 0.5 * d + Math.sign(x) * q.flare * (14 * d + 15 * smooth(-90, -20, y) * (1 - d)); o[1] = y + q.bounce * 0.6 * d - q.flare * 34 * smooth(90, 144, Math.abs(x)) * smooth(34, 74, y); };
      at(g, q.hx, q.hy, q.ang, q.big, () => {
        const burst = clamp((e - 0.22) / 0.14); if (burst <= 0) { G.mop.draw(g, C.ink, C.edge, wm); G.mopLn.fill(g, C.strand, wm); return; }
        const z = 0.7 + 0.3 * outBack(burst), ww = (x, y, o) => { const r = Math.hypot(x, y), d = clamp((r - 104) / 60), a = Math.atan2(y, x); o[0] = x * lerp(1, z, clamp((r - 90) / 30)) + (Math.sin(t * 3.1 + a * 5) * 5 + q.swing * 0.5) * d; o[1] = y * lerp(1, z, clamp((r - 90) / 30)) + (Math.cos(t * 2.7 + a * 4) * 5 + q.bounce * 0.4 - q.flare * 16) * d; };
        G.wild.draw(g, C.ink, C.edge, ww); G.wildLn.fill(g, C.strand, ww);
      });
      if (q.left === 'page') { const c = beside(PAGE, 0, HERS), up = smooth(0, 1, Math.max(s.lift, q.leave)); if (Stage.view.side && s.mood === 'dying') sleeve(g, [[-190, -46 + q.rise, 92], [-228, -12, 98], [-234, 90, 96]]); else sleeve(g, [[-190, -46 + q.rise, 92], [lerp(-200, c.x - 180, 0.6), -58 - up * 60, 100], [c.x - 180 - up * away(c.x) * 0.63, -48 - up * 160, 96]]); }      // the last picture of a wide glass goes on past the end of a sleeve: there the arm hangs down behind the desk
      if (q.right === 'side') rightArm(g, t, q); coat(g, t, s, q); if (q.right === 'behind') rightArm(g, t, q); if (!before && q.right === 'edge') edges(g, t, q);
      at(g, q.hx, q.hy, q.ang, q.big, () => head(g, t, s, q)); if (q.right === 'before') rightArm(g, t, q);
      if (before && !last && !q.ram) { sign(); if (q.right === 'edge') edges(g, t, q); }
      g.restore();
    }
    if (last) sign(); g.restore();
  }
  /* round an edge, of the sign or of your page: four fingers, all the same length, nails cut straight across, and the thumb is on the far side of it, out of sight. x, y is on the edge, the
     fingers point down (turn it). f: 1 her left hand, -1 the right one     o: drum(i) lifts a finger, press, long: how much further the fingers reach, dark 0..1: shadow on what she
     holds, free: it is in the air, and the thumb shows, arm() is drawn behind the hand and over() on it */
  const PAGE = 104, KP = 0.65, TIPS = [[-74, 31], [-39, 33], [-4, 33], [30, 31]];
  const LONG = [-15, -2, 3, -7];      // except across, where they hang over the edge of her window side by side, and one would think somebody had cut them off: there each is as long as such a finger is
  function hold(g, x, y, turn, k, f, o = {}) {
    const drum = o.drum || (() => 0), tip = 42 + (o.long || 0) + (o.press || 0) * 5, lit = f * Math.cos(turn) > 0.3 ? 0.24 : 0.36;
    at(g, x, y, turn, k * f, () => {
      if (o.dark > 0.02) { g.save(); g.beginPath(); g.rect(-200, 0, 400, 200); g.clip(); TIPS.forEach(([a, w], i) => { const d = (11 + drum(i) * 5) * o.dark, u = drum(i) * -9 + (o.own ? LONG[i] : 0); tube(g, [[a + d, -20, w], [a + d, 10 + u, w], [a + d, tip - w * 0.5 + 4 + u, w * 0.9]], C.ink, { w: [0, 0] }); }); g.restore(); }
      if (o.arm) o.arm();
      const thumb = () => tube(g, [[34, -34, 34], [68, -26, 31], [82, -2, 27], [78, 30, 22]], C.pale, { w: [1.8, 5], ink: C.ink, blunt: 1.1 }); if (o.free) thumb();
      G.palm.draw(g, C.pale, C.ink);
      TIPS.forEach(([a, w], i) => {
        const u = drum(i) * 14, end = tip - u * 1.3 + (o.own ? LONG[i] : 0); tube(g, [[a, -34, w * 0.94], [a, 6 - u * 0.7, w * 1.06], [a, end - w * 0.5, w * 0.9]], C.pale, { w: [2, 5.4], ink: C.ink, blunt: 1.02, root: 30, inside: (h) => { h.fillStyle = C.ink; h.beginPath(); for (const [z, b] of [[0.56, -8], [lit, 20 - u], [lit, end - 12], [0.08, end + 6], [0.8, end + 6], [0.8, -8]]) h.lineTo(a + w * z, b); h.fill(); } });
        at(g, a - w * 0.06, end - w * (o.own ? 0.56 : 0.4), 0, 1, () => { const nail = (e, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(-7.4 - e, -8 - e); g.quadraticCurveTo(0, -12 - e, 7.4 + e, -8 - e); g.lineTo(7 + e, 7 + e); g.lineTo(-7 - e, 7 + e); g.closePath(); g.fill(); }; nail(3.2, C.ink); nail(0, C.pale); });
      });
      if (o.over) o.over();
    }, k);
  }
  function studentHand(g, t, s) { twice(g, s, () => herHand(g, t, s)); }
  function herHand(g, t, s) {
    let q = G.q; if (!q || q.mood !== s.mood || Math.abs(q.t - t) > 0.2) { q = moment(t, s); hands(q); } const lift = q.left === 'page' ? Math.max(s.lift, q.leave) : 1;
    const ram = () => { if (!q.ram) return; g.save(); sleeveless(g, 3e3, 1); const [x, y, a, k] = q.sign, u = clamp((s.moodT - RAM.lands) / 0.3), R = APO * k; board(g, x, y, a, k, q.spin, s.enraged > 0.5 ? 1 : 0, 1, 0); if (u < 1 && s.moodT > RAM.lands - 0.02 && !s.calm) for (let i = 0; i < 16; i++) { const b = i / 16 * TAU + 0.2, r0 = R * (1.1 + 0.14 * u), l = R * (0.3 + 0.24 * Math.abs(F.hash(i * 3))) * (1 - u * u); line(g, [[x + Math.cos(b) * r0, y + Math.sin(b) * r0, 0.8], [x + Math.cos(b) * (r0 + l * 0.4), y + Math.sin(b) * (r0 + l * 0.4), 24 * (1 - u)], [x + Math.cos(b) * (r0 + l), y + Math.sin(b) * (r0 + l), 0.6]], C.ink); } g.restore(); };
    if (lift > 0.985) { ram(); return; }
    const c = beside(PAGE, 0, HERS), at1 = (x, y, w) => [(x - c.x) / KP, (y - c.y) / KP, w / KP], up = smooth(0, 1, lift);
    const slip = Stage.view.side && s.mood === 'dying';      // across the arm goes down behind the desk when it is over (student), and the hand with it
    g.save(); sleeveless(g, c.x - up * (slip ? 20 : away(c.x)) - 62, slip ? smooth(0, 0.12, up) : 0); at(g, c.x - up * (slip ? 20 : away(c.x)), slip ? c.y + up * 240 : c.y - up * 250 - Math.sin(up * Math.PI) * 26, slip ? 0 : -0.5 * up, 1, () => hold(g, 0, 0, 0, KP, 1, { long: 24, free: lift > 0.3, dark: 1 - clamp(lift * 3), press: q.blow, drum: (i) => Math.max(q.tap ? q.tap[i] : 0, clamp(lift * 2.4 - (3 - i) * 0.16)), arm: () => sleeve(g, [at1(c.x - 180, -48, 88), at1(c.x - 146, -30, 76), [-146, -26, 88]]), over: () => cuff(g, -138, -26, -1.5, 44), own: Stage.view.side })); g.restore();
    ram();
  }

  function build() {
    L = {}; G = { sat: {} }; buildSign(); buildGwen(); [['hall', 0], ['alarm', 1]].forEach(([k, mode]) => { for (const [n, which] of [['', 'bare'], ['Red', 'dusk'], ['Full', 'full']]) L[k + n] = Stage.layer((g, v) => dyed(which, () => paintHall(g, v, mode)), 0.5); });
    L.hall.paint(); G.sprites.forEach((q) => { if (q.pot === 'bare') q.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); G.sprites.forEach((s) => s.free()); H = G = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.gwen = { moods: ['crossed'], solo: true, palette: PALETTE, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

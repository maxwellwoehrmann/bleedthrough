/* BLEEDTHROUGH: Detention. Gwen, hall monitor. She has never broken a rule and has never been invited anywhere.

     LETTERS  the town's stencil: everything written round here
     SIGN     STOP on one side. The other side depends on how the fight is going
     HALL     the corridor, by day and with the alarm on
     GWEN     poses, parts, draw. Seen from below, like a monument to herself
     YOU      small, blue, in both of her lenses. You act as much as she does
     TAPE     the trick, in page space: one row or column is closed, and the sign at its end says what it costs
   Nobody sees her eyes unless something has gone wrong: until then the lenses do the acting, and so do you in them.
   When half her health is gone the hair comes out of its band, and with it everything she ever took off anybody. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, bristles, sample, normals, area } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#10130f', deep: '#2f6b4f', hot: '#e5391d', accent: '#ffb800', pale: '#f4efdd' };
  const BLUE = '#1729b4', WET = '#4f68f2', SKIN = { fill: C.pale, ink: C.ink, nail: C.pale, hi: C.pale };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));

  /* how hard this blow was, .35 .. 1: s.hurt fades in half a second, the face lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* Figure.poser, but not everything at once: glasses and brows first, then the head, then what she holds, the shoulders last. And a move that has
     the time for it goes a little the other way before it goes. Hit twice in a row: she stays in the grimace.
     And if it ends while she is still behind her sign, both hands take it down first, and only then she salutes */
  const AFTER = { x: 0.03, y: 0.03, turn: 0.04, yaw: 0.02, tip: 0.03, size: 0.03, rise: 0.07, lean: 0.08, sign: 0.05, spin: 0.05, hand: 0.04, wrist: 0.06, fingers: 0.07, elbow: 0.02, pipe: 0.05, loose: 0.06, flare: 0.08, stray: 0.1 };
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
  const APO = 184, GRIP = 268;
  const eight = (r) => { const a = [], q = r / Math.cos(Math.PI / 8); for (let i = 0; i < 8; i++) { const b = (i + 0.5) / 8 * TAU; a.push(`${(Math.cos(b) * q).toFixed(1)},${(Math.sin(b) * q).toFixed(1)}!`); } return a.join(' '); };
  function buildSign() {
    seed(220100); const S = G.sign = {};
    S.plate = form(eight(APO), { w: [3, 9], rough: 0.8 }); S.field = blot(eight(APO - 11), { rough: 0.8 }); S.pole = form('-10,150! 10,150! 10,452! -10,452!', { w: [2.4, 5], rough: 0.6 }); S.tape = merge(...[0, 1, 2, 3, 4, 5].map((i) => blot(`-10,${196 + i * 38}! 10,${184 + i * 38}! 10,${200 + i * 38}! -10,${212 + i * 38}!`, { rough: 0.4 })));
    S.halo = [letters('ST', -137, -26, 66, 5), letters('OP', 137, -26, 66, 5)]; S.runs = [letters('RU', -137, -26, 66, 5), letters('N', 134, -26, 66, 5)];
    S.stop = [letters('STOP', 0, 2, 132, 9, 0.8)]; S.slow = [letters('SLOW', 0, 2, 118, 9, 0.8)]; S.run = [letters('RUN', 0, 2, 154, 10, 0.8)]; S.go = [letters('GO', 0, 2, 176, 14, 0.8)];
  }
  function board(g, x, y, a, k, spin, back, big, pole = 1) {
    const S = G.sign, c = Math.cos(spin * Math.PI), q = Math.abs(c), front = c > 0, side = Math.sin(spin * Math.PI) * (front ? 1 : -1);
    const fill = front ? C.hot : back > 1.5 ? C.deep : C.accent, ink = front || back > 1.5 ? C.pale : C.ink, w = front ? (big ? S.stop : S.halo) : back > 1.5 ? S.go : back > 0.5 ? (big ? S.run : S.runs) : S.slow;
    at(g, x, y, a, k, () => {
      if (pole) { S.pole.draw(g, C.pale, C.ink); S.tape.fill(g, C.ink); }
      if (q < 0.06) { g.fillStyle = C.ink; g.fillRect(-15, -199, 30, 398); g.fillStyle = C.pale; g.fillRect(-7, -190, 14, 380); return; }
      if (Math.abs(side) > 0.2) at(g, side * 15, 0, 0, q, () => S.plate.black(g, C.ink), 1);                  // it is an inch thick. she measured
      at(g, 0, 0, 0, q, () => { S.plate.draw(g, C.pale, C.ink); S.field.fill(g, fill); w.forEach((l) => word(g, l, ink, fill)); for (const b of [-148, 148]) { dot(g, 1, b + 1.6, 7.6, 7.6, C.ink); dot(g, 0, b, 5.4, 5.4, C.pale); } }, 1);
    });
  }

  /* ================================================================ HALL
     A corridor from the height of somebody small. Everything runs to one point low behind her, and what is there is the way out.
     mode 0 any day, 1 with the alarm on */
  const VY = -90, near = (x, y, k) => [x * k, VY + (y - VY) * k];      // the same place, k times as near
  const poly = (g, q, color) => { g.fillStyle = color; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const cutout = (q, o) => blot(q.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}!`).join(' '), Object.assign({ rough: 0.9, step: 9 }, o));
  /* monitor of the month. all of the months. 40 x 50, 0,0 in the middle */
  function portrait(g, back, mad, i) {
    const sh = (s, c, o) => blot(s, Object.assign({ rough: 0.4, step: 3 }, o)).fill(g, c); g.fillStyle = back; g.fillRect(-20, -25, 40, 50);
    sh('-20,25! -18,12 -7,8! 7,8! 18,12 20,25!', C.ink); sh('-20,18! 20,24! 20,17! -20,11!', back === C.accent ? C.pale : C.accent); sh('0,-20 -9,-18 -14,-10 -14,2 -19,9! -8,10! 8,10! 19,9! 14,2 14,-10 9,-18', C.ink); sh('0,-12 -9,-10 -11,-3 -11,4 -6,10 0,12 6,10 11,4 11,-3 9,-10', C.pale); sh('2,-12! 6,-2 4,10! 12,10! 12,-10!', C.ink);
    for (const d of [-1, 1]) { dot(g, d * 6, -3 + (mad ? d * (i % 3 - 1) : 0), 6.6, 5.6, C.ink); dot(g, d * 6, -3 + (mad ? d * (i % 3 - 1) : 0), 5, 4.1, C.accent); } line(g, [[-3.4, 7, 0.6], [0, 5.6, 1.7], [3.4, 7, 0.6]], C.ink);
  }
  function paintHall(g, v, mode) {
    seed(220300 + mode * 300); const wall = mode ? C.hot : C.deep, lit = mode ? C.hot : C.pale, ink = C.ink; g.fillStyle = ink; g.fillRect(-520, -560, 1040, 1600);
    // the ceiling, and its lamps
    for (const x of [-96, 96]) for (const [a, b] of [[1.02, 1.1], [1.16, 1.3], [1.4, 1.66], [1.85, 2.4]]) cutout([near(x - 15, -300, a), near(x + 15, -300, a), near(x + 15, -300, b), near(x - 15, -300, b)]).fill(g, lit);
    for (const x of [-48, 0, 48]) cutout([near(x - 1.6, -300, 1), near(x + 1.6, -300, 1), near(x + 1.6, -300, 3), near(x - 1.6, -300, 3)]).fill(g, wall);
    // two walls, and the light from the door running along them
    const K = [1, 1.17, 1.37, 1.63, 1.96, 2.4, 3, 3.9];
    for (const d of [-1, 1]) {
      cutout([near(d * 140, -300, 1), near(d * 140, -300, 4), near(d * 140, 60, 4), near(d * 140, 60, 1)]).fill(g, mode || d < 0 ? ink : wall);
      for (const [y0, y1] of [[-300, -286], [-10, 4]]) cutout([near(d * 140, y0, 1), near(d * 140, y0, 4), near(d * 140, y1, 4), near(d * 140, y1, 1)]).fill(g, ink);
    }
    // right: lockers
    for (let i = 0; i < K.length - 1; i++) {
      const a = K[i], b = K[i + 1], w = 140 * (b - a), at2 = (u, y) => near(140, y, lerp(a, b, u));
      if (mode && i % 2) cutout([at2(0.07, -286), at2(0.8, -286), at2(0.8, 60), at2(0.07, 60)]).fill(g, wall);
      cutout([at2(0, -286), at2(0.07, -286), at2(0.07, 60), at2(0, 60)]).fill(g, ink); cutout([at2(0.64, -286), at2(1, -286), at2(1, 60), at2(0.72, 60)]).fill(g, ink);
      if (w > 24) { for (const y of [-240, -231, -222]) cutout([at2(0.24, y), at2(0.56, y), at2(0.56, y + 4), at2(0.24, y + 4)]).fill(g, ink); cutout([at2(0.46, -140), at2(0.56, -140), at2(0.56, -112), at2(0.46, -112)]).fill(g, ink); cutout([at2(0.12, -278), at2(0.18, -278), at2(0.18, -20), at2(0.12, -60)]).fill(g, mode ? (i % 2 ? C.accent : wall) : lit); }
    }
    // left: her
    const rows = [[-276, -214], [-202, -140], [-128, -66]]; let n = 0;
    for (let i = 1; i < K.length - 1; i++) for (const [y0, y1] of rows) {
      const a = K[i], b = K[i + 1], k = lerp(a, b, 0.5), x0 = -140 * lerp(a, b, 0.92), x1 = -140 * lerp(a, b, 0.08), ya = VY + (y0 - VY) * k, yb = VY + (y1 - VY) * k, sl = ((y0 + y1) / 2 - VY) / -140; n++;
      if (ya > 0 || yb < -470) continue; g.save(); g.transform(1, sl, 0, 1, 0, 0); g.translate((x0 + x1) / 2, (ya + yb) / 2 - (x0 + x1) / 2 * sl); const sx = (x1 - x0) / 46, sy = (yb - ya) / 56; g.scale(sx, sy);
      g.fillStyle = ink; g.fillRect(-24, -29, 50, 60); g.fillStyle = mode ? C.hot : C.pale; g.fillRect(-23, -28, 46, 56); g.save(); g.beginPath(); g.rect(-20, -25, 40, 50); g.clip(); portrait(g, mode ? C.hot : [C.hot, C.accent, C.hot, C.pale][n % 4 === 3 ? 0 : n % 4], mode, n); g.restore(); g.restore();
    }
    // what she has put up herself, with a spirit level. The last one covers whatever is left
    const notice = (x, y, w, h, turn, paper, col, rows, size) => at(g, x, y, turn, 1, () => { cutout([[-w / 2 + 4, -h / 2 + 6], [w / 2 + 5, -h / 2 + 5], [w / 2 + 5, h / 2 + 6], [-w / 2 + 4, h / 2 + 6]]).fill(g, ink); form(`${-w / 2},${-h / 2}! ${w / 2},${-h / 2}! ${w / 2},${h / 2}! ${-w / 2},${h / 2}!`, { w: [2.4, 5], rough: 0.7 }).draw(g, paper, ink); rows.forEach((q, i) => word(g, letters(q, 0, (i - (rows.length - 1) / 2) * size * 1.32, size, 6, 0.7), col, paper)); for (const d of [-1, 1]) dot(g, d * (w / 2 - 6), -h / 2 + 7, 2.4, 2.4, col); });
    for (const [y, q, paper, col, fell] of [[-306, 'NO RUNNING', C.pale, C.hot, 0.05], [-258, 'NO TALKING', C.accent, ink, -0.34], [-210, 'NO SIGNS', C.pale, ink, 0.12], [-162, 'NO', C.hot, C.pale, 0.62]]) notice(306, y + (mode && fell > 0.2 ? 14 : 0), q.length > 3 ? 132 : 58, 37, mode ? fell : 0, mode && paper === C.hot ? C.accent : paper, mode && paper === C.hot ? ink : col, [q], 20.5);
    notice(-306, -297, 126, 58, mode ? -0.16 : 0, C.pale, ink, ['MONITOR OF', 'THE MONTH'], 17.5);
    // the way out, wide open and full of light, and the sign that says so. she is standing in front of both
    cutout([[-140, -300], [140, -300], [140, 60], [-140, 60]]).fill(g, ink);
    cutout([[-176, -346], [176, -346], [170, 60], [-170, 60]]).fill(g, ink); for (const d of [-1, 1]) cutout([[d * 5, -196], [d * 160, -196], [d * 156, 60], [d * 5, 60]]).fill(g, lit); cutout([[-160, -340], [160, -340], [160, -272], [-160, -272]]).fill(g, lit);
    for (const x of [-104, -52, 0, 52, 104]) cutout([[x - 2.4, -340], [x + 2.4, -340], [x + 2.4, -272], [x - 2.4, -272]]).fill(g, ink);
    cutout([[-168, -268], [168, -268], [168, -200], [-168, -200]]).fill(g, mode ? C.pale : C.accent); word(g, letters('E', -146, -234, 46, 6), ink, ink); for (const q of ['-125,-254,9 -101,-214,9', '-101,-254,9 -125,-214,9']) brush(q, { rough: 0.5 }).fill(g, ink); word(g, letters('IT', 128, -234, 46, 7), ink, ink);
    // her desk, and where it begins
    g.fillStyle = ink; g.fillRect(-520, 0, 1040, v.b + 20); g.save(); g.beginPath(); g.rect(-520, 7, 1040, 15); g.clip(); for (let x = -540; x < 540; x += 34) cutout([[x + 12, 3], [x + 29, 3], [x + 15, 26], [x - 2, 26]], { step: 12 }).fill(g, C.accent); g.restore();
  }
  /* the alarm comes on from where she stands */
  function classroom(g, t, s) {
    const e = s.enraged, k = clamp((e - 0.18) / 0.5); if (L.alarm.dirty && (e > 0 || s.hp < 0.7)) L.alarm.paint(); if (k < 1) lay(g, L.hall); if (k <= 0) return;
    g.save(); if (k < 1) { g.translate(0, -190); G.tear.clip(g, (x, y, o) => { const z = k * k * 6.4; o[0] = x * z; o[1] = y * z; }); g.translate(0, 190); } lay(g, L.alarm); g.restore();
  }

  /* ================================================================ GWEN
     Head space: 0,0 is the bridge of the glasses; the head hangs at scene 0,-206.
       x y turn size      yaw -1..1 she turns away, tip + chin up .. - chin down: what is nearer moves further
       rise shoulders up  lean of the torso   fall she goes over in one piece   sink
       specs [x, y, turn] the glasses have moved   split they are two now   open [left, right] height of a lens, slant + angry
       brow [up, slant] each   eye [left, right] open, iris, squint 0..1 cross-eyed: only seen when the glasses are not where they belong
       mouth w, l r how far the corners hang, top, open, grit, skew      pipe [x, y, turn] the whistle on her lip, loose 1 it hangs on its cord
       flush how far up the red has got      sweat   stray hairs out of place 0..1   flare the ends of her hair blown up
       sign [x, y, turn, size] its middle, spin half turns, front 1 before her, hold 1 it is in her right hand (then the hand follows), reach where along the pole
       hand [x, y] wrist fingers elbow   hook 1 the hand has hold of the sash   over 1 the arm passes in front of the head
       leave 1 the left hand is not on the page   clutch 1 both are round the edges of the sign   me [size, nerve]: you, in the lens */
  const RAM = { leaves: 0.22, lands: 0.3, hold: 0.66, over: 0.8, dur: 1.1 };
  const SALUTE = { curl: [0, 0, 0, 0.02], spread: 0, thumb: 0.2, tuck: 0.1, lean: 0 }, PINCH = { curl: [0.62, 0.74, 0.84, 0.92], spread: 0, thumb: 0.35, tuck: 0.5, lean: 0 };
  const POSE = {
    /* at attention. one hand is on your page, the other is where the rules say: at the side of the trousers */
    idle: {
      x: 0, y: 0, turn: 0, yaw: 0, tip: 0, size: 1, rise: 0, lean: 0, fall: 0, sink: 0, specs: [0, 0, 0], split: 0, open: [1, 1], slant: [1, 1], brow: [[0, 0], [0, 0]], eye: [1, 1], iris: 1, squint: 0, lead: [0, 0, 0],
      mouth: { w: 27, l: 10, r: 10, top: 0, open: 0, grit: 0, skew: 0 }, pipe: [-18, 4, 0.75], loose: 0, boil: 0, flush: 0, sweat: 0, stray: 0, flare: 0,
      sign: [0, -200, 0, 1], spin: 0, front: 0, hold: 0, reach: 240, hand: [266, 170], wrist: -0.3, fingers: F.hand.limp, elbow: [262, 6], over: 0, leave: 0, grab: 0, clutch: 0, cry: 0, ram: 0, me: [16, 0],
    },
    smug: (mt, t) => ({ x: -36, y: 2, turn: -0.06, yaw: -0.45, tip: 0.35, open: [0.66, 0.8], slant: [0.9, 0.6], brow: [[0, 0.2], [12, -0.3]], mouth: { w: 33, l: 2, r: -12, top: 2, open: 10, grit: 1, skew: 0.3 }, pipe: [-24, 3, 1], sign: [156, -256, 0.3 + Math.sin(t * 2.4) * 0.05, 0.43], spin: 1 + 2 * smooth(0, 1, ((mt + 1.9) % 3.1 - 2.4) / 0.6), hold: 1, reach: 330, wrist: -0.3, fingers: F.hand.fist, elbow: [214, -4], me: [13, 0] }),
    /* the whistle as a pipe. behind her the sign goes round and round: stop, or slow. she can not make up its mind */
    think: (mt, t) => ({ x: 6, y: -2, turn: 0.07, yaw: -0.4, tip: 0.5, open: [0.95, 0.75], slant: [0.4, 0.9], brow: [[13, -0.3], [-1, 0.3]], lead: [-0.7, -0.9, 0.9], mouth: { w: 15, l: 6, r: 4, top: 2, open: 0, grit: 0, skew: 0.4 }, pipe: [12, 0, -0.16 + 0.05 * Math.sin(t * 5)], hand: [116, -50 + 2 * Math.sin(t * 5)], wrist: -0.5, fingers: PINCH, elbow: [206, 8], over: 1, spin: mt * 0.86 }),
    /* the halo slips. she has it, she has it */
    rattled: (mt, t) => ({ x: -12, y: -10, turn: -0.05, yaw: 0.1, tip: 0.1, size: 0.98, rise: -14, specs: [track(mt, [[0.4, 0], [0.55, 6]]), track(mt, [[0, 0], [0.1, -46, true], [0.4, -42], [0.55, 40], [0.66, 33]]), track(mt, [[0, 0], [0.1, 0.08, true], [0.4, 0.1], [0.55, -0.44], [0.66, -0.38]])], open: [1.15, 1.15], slant: [-0.2, -0.2], brow: [[16, -0.8], [14, -0.8]], eye: [1.25, 1.25], iris: 0.6, lead: [0.1, -0.5, 0.8], mouth: { w: 20, l: 6, r: 6, top: 0, open: 22 + Math.sin(t * 29) * 2, grit: 0, skew: 0 }, loose: 1, sweat: 1, stray: 0.6, flare: 0.5, sign: [14, -204, 0.3 + Math.sin(t * 31) * 0.01, 1], hand: [214, -196], elbow: [276, -76], grab: 1, me: [20, 0.6] }),
    /* the halo goes one way and she goes the other */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.42, 1.1, mt) * 0.55, w = Stage.calm ? 0 : Math.sin(mt * 19) * Math.exp(-mt * 4); return { x: 34 + 22 * b * k, y: -2 - 8 * b * k, turn: 0.16 + 0.18 * b * k + w * 0.06, yaw: 0.6, tip: 0.15, size: 0.98, specs: [16, -20 - 16 * k, 0.2 + 0.18 * k + w * 0.1], open: [1.1, 1.1], slant: [0, 0], brow: [[-6, 0.6], [10, -0.6]], eye: [0, 1.2], iris: 0.5, mouth: { w: 26, l: 10, r: 4, top: 0, open: 12 + 8 * b * k, grit: 1, skew: -0.4 }, loose: 1, sweat: 0.7, stray: 1, flare: 0.4 + 0.6 * k, sign: [-118 - 26 * b * k, -214 + 10 * w, -0.7 - 0.5 * b * k + w * 0.3, 0.74], hand: [184, -152 + 8 * w], wrist: 0.5 + w * 0.3, fingers: F.hand.open, elbow: [258, -20], me: [20, 1] }; },
    dread: (mt, t) => ({ y: 0, turn: Math.sin(t * 34) * 0.006, tip: -0.1, size: 0.97, rise: -12, open: [1.25, 1.25], slant: [-0.8, -0.8], brow: [[14, -1], [14, -1]], mouth: { w: 14, l: 6, r: 6, top: 0, open: 8, grit: 0, skew: 0 }, sweat: 1, stray: 1, sign: [0, -46 + Math.sin(t * 37) * 1.4, Math.sin(t * 31) * 0.01, 0.62], front: 1, elbow: [250, 20], leave: 1, clutch: 1, me: [28, 1] }),
    windup: (mt, t) => { const k = Stage.calm ? 0 : smooth(0, 0.9, mt); return { x: -34, y: 20, turn: -0.09, yaw: -0.1, tip: -0.6, size: 1.1, open: [0.56, 0.56], slant: [1.3, 1.3], brow: [[-9, 1.1], [-9, 1.1]], mouth: { w: 31, l: 7, r: 7, top: 0, open: 16, grit: 1, skew: 0 }, pipe: [-10, 8, 0.9], sign: [166 + Math.sin(t * 43) * 2 * k, -276 + Math.sin(t * 39) * 2 * k, 0.4 + 0.05 * k, 0.54], spin: 2, hold: 1, wrist: 0.05, fingers: F.hand.fist, elbow: [258, -72], me: [11, 0] }; },
    /* RAM.leaves: the sign is on its way to you. RAM.lands: it is there, and there is nothing else */
    attack: (mt, t) => ({
      x: track(mt, [[0, -20], [RAM.leaves, 14], [RAM.lands, 0, true]]), y: track(mt, [[0, 14], [RAM.leaves, -16], [RAM.lands, 26, true], [RAM.hold, 20], [RAM.dur, 0]]), turn: track(mt, [[0, -0.06], [RAM.leaves, 0.1], [RAM.lands, 0, true]]), tip: track(mt, [[0, -0.6], [RAM.leaves, 0.35], [RAM.lands, -0.5, true], [RAM.dur, 0]]), size: track(mt, [[0, 1.05], [RAM.leaves, 0.94], [RAM.lands, 1.12, true], [RAM.dur, 1]]),
      open: [0.7, 0.7], slant: [1.4, 1.4], brow: [[-4, 0.6], [-4, 0.6]], mouth: { w: 34, l: 6, r: 6, top: 0, open: track(mt, [[0, 20], [RAM.leaves, 34], [RAM.lands, 44, true], [RAM.dur, 6]]), grit: 0.4, skew: 0 }, loose: 1, flare: track(mt, [[RAM.leaves, 0], [RAM.lands, 1, true], [RAM.dur, 0]]),
      sign: mt < RAM.over ? track(mt, [[0, [168, -276, 0.45, 0.56]], [RAM.leaves, [184, -256, 0.72, 0.42]], [RAM.lands, [4, -150, -0.05, 1.12], true], [RAM.hold, [2, -148, -0.03, 1.08]], [RAM.over, [0, -570, 0.05, 1]]]).map((v, i) => (mt > RAM.lands && i > 1 && !Stage.calm ? v + (i > 2 ? 0.05 : 0.035) * Math.exp(-(mt - RAM.lands) * 8) * Math.cos((mt - RAM.lands) * 74) : v)) : track(mt, [[RAM.over, [0, -560, 0, 1]], [1.0, [0, -196, 0, 1], true]]),
      spin: 0, front: mt > RAM.leaves + 0.01 && mt < RAM.over ? 1 : 0, hold: mt < RAM.leaves + 0.02 ? 1 : 0, wrist: 0.2, fingers: F.hand.fist, hand: [220, 160], elbow: track(mt, [[0, [258, -72]], [RAM.leaves, [276, -84]], [RAM.lands, [270, 60], true]]), me: [12, 0], ram: mt > RAM.leaves + 0.01 && mt < RAM.over ? 1 : 0,
    }),
    /* so loud that it takes the halo off */
    roar: (mt, t) => { const u = clamp(mt / 0.5), w = Math.sin(t * 7) * 0.12; return { x: Math.sin(t * 47) * 2, y: 4 + Math.sin(t * 39) * 2, tip: 1, size: 1.1, rise: -8, open: [0.56, 0.56], slant: [1.2, 1.2], brow: [[0, 0.6], [0, 0.6]], mouth: { w: 52, l: 8, r: 8, top: -10, open: 80 + Math.sin(t * 23) * 4, grit: 0, skew: 0 }, loose: 1, flare: 1, sign: [lerp(-20, -158, outCubic(u)), lerp(-240, -302, outCubic(u)) + w * 20, -0.5 + w, 0.5], spin: 2 * u, hand: [186, -168 + 5 * Math.sin(t * 31)], wrist: 0.25, fingers: F.hand.claw, elbow: [254, -34], me: [10, 0] }; },
    /* somebody has drawn on her. somebody has drawn on her. the halo has already left */
    crossed: (mt, t) => { const k = smooth(0.2, 1, mt), z = Stage.calm ? 0 : k; return { x: track(mt, [[0, 0], [0.12, 18, true], [0.3, -4], [0.45, 0]]) + noise1(t * 40, 11) * 1.6 * smooth(0.8, 1, mt) * z, y: track(mt, [[0, 0], [0.12, 14, true], [0.3, -10], [0.45, -7]]), turn: track(mt, [[0, 0], [0.12, 0.13, true], [0.3, -0.04], [0.45, 0]]), rise: -10, split: smooth(0.05, 0.3, mt), open: [1.1, 1.1], slant: [0, 0], brow: [[4, -0.5], [4, -0.5]], eye: [1.3, 1.3], iris: 0.8, squint: 1, mouth: { w: 12, l: 5, r: 5, top: 2, open: 0, grit: 0, skew: 0 }, pipe: [-3, 0, 1.12 + noise1(t * 30, 3) * 0.05 * z], boil: smooth(0.9, 1.05, mt), flush: k, stray: 1, sign: [track(mt, [[0, 0], [0.12, 24, true], [0.4, 30]]), track(mt, [[0, -200], [0.12, -186, true], [0.2, -180], [0.5, 220]]), track(mt, [[0, 0], [0.12, 0.24, true], [0.4, 0.6]]), 0.96], hand: [176, -150], wrist: 0.05, fingers: F.hand.point, elbow: [246, -16], me: [18, 1] }; },
    /* she goes the way of all monuments. and then, for the first time in living memory, it says GO */
    dying: (mt, t) => {
      const k = smooth(0.14, 0.5, mt), f = Math.max(0, mt - 1.2), u = mt - 2.1;
      return { y: -10 * (1 - k), tip: 0.2 * k, specs: [0, 46 * k, 0.03 * k], open: [0.8, 0.8], slant: [-0.6, -0.6], brow: [[-8, -1.3], [-8, -1.3]], eye: [0.9, 0.9], iris: 1.1, lead: [0, -0.1, 0.8], mouth: { w: 18, l: 11, r: 11, top: 4, open: 3 + 2 * Math.sin(t * 21), grit: 0, skew: 0 }, loose: 1, stray: 1, cry: k,
        sign: u < 0 ? [0, lerp(-200, 220, smooth(0.08, 0.5, mt)), 0, 1] : [0, lerp(190, -128, outBack(u / 0.24)) + 300 * inCubic(clamp((u - 1.7) / 0.5)), 0.05 * Math.sin(u * 14) * Math.exp(-u * 3), 0.66], spin: u < 0 ? 0 : 1, front: u < 0 ? 0 : 1,
        hand: track(mt, [[0.4, [266, 170]], [0.54, [256, -50]], [0.74, [128, -232], true]]), wrist: track(mt, [[0.44, -0.3], [0.56, 0.2], [0.74, -0.95, true]]), fingers: SALUTE, elbow: track(mt, [[0.44, [262, 6]], [0.74, [252, -130], true]]), over: mt > 0.5 ? 1 : 0, leave: k, fall: Math.min(2.5, 0.62 * f * f * (1 + f * 1.4)), me: [18, 1] };
    },
  };
  /* half her health is gone, and she stands like the other one, with the crown and the lamp */
  const WORSE = { x: -38, y: 28, turn: -0.05, tip: -0.12, size: 0.96, rise: -4, slant: [1.3, 1.3], brow: [[-3, 1], [-1, 1]], mouth: { w: 32, l: 11, r: 11, top: -2, open: 17, grit: 1, skew: 0 }, loose: 1, flare: 0.3, sign: [154, -284, 0.05, 0.44], hold: 1, reach: 250, wrist: 0, fingers: F.hand.fist, elbow: [244, -66] };
  const SHIELD = [38, -32, 0.07, 0.6];                                    // where the sign goes when there is too much loaded on that page
  const SPEED = { smug: 0.42, think: 0.38, hurt: 0.05, dread: 0.12, attack: 0.08, rattled: 0.1, windup: 0.45, roar: 0.14, dying: 0.1, crossed: 0.05 };

  function buildGwen() {
    seed(221000); const fine = { rough: 0.5 }; G.pose = acting(POSE, SPEED); G.look = F.gaze(280);
    G.sp = { load: spring(70, 15), rest: spring(120, 22), yaw: spring(90, 13), tip: spring(90, 13), body: spring(26, 7), swing: spring(120, 9), bounce: spring(150, 10), blowx: spring(150, 9), blowy: spring(170, 11) };
    // the head, from below: a small chin, round cheeks, and a forehead a long way off
    G.face = form('0,-80 -42,-74 -70,-52 -82,-20 -87,12 -93,38 -90,62 -75,86 -50,104 -24,116 0,119 24,116 50,104 75,86 90,62 93,38 87,12 82,-20 70,-52 42,-74', { w: [1.6, 5.4], rough: 0.5, step: 5 });
    G.faceSh = blot('34,-100! 62,-66 72,-40 66,-4 70,20 58,40 50,56 62,72 46,90 22,104! 20,140! 140,140! 140,-100!', { rough: 0.8, step: 5 });
    G.faceFe = merge(feather('67,-10 70,20 58,40', { n: 5, len: [8, 24], w: 7, dir: Math.PI + 0.15 }), feather('52,58 62,72 46,90', { n: 5, len: [8, 20], w: 7, dir: Math.PI + 0.25 }));
    G.under = blot('-110,60! -80,84 -52,97 -24,104 0,106 24,104 52,97 80,84 110,60! 120,150! -120,150!', { rough: 0.6, step: 5 });
    G.rim = brush('-84,78,.6 -62,97,3 -34,110,3.6 -4,114.5,1', fine);
    G.neck = form('-30,90! -31,126 -40,190! 40,190! 31,126 30,90!', { w: [1.4, 4], rough: 0.6 }); G.neckSh = blot('-44,80! -36,122 -12,131 2,150 6,196! 70,196! 60,80!', { rough: 0.8 });
    G.nose = form('-6,20 -9,33 -19,41 -21,50 -13,56 -5,55 0,59 5,55 13,56 21,50 19,41 9,33 6,20 0,17', { w: [0.8, 3.8], shade: 0.9, rough: 0.3, step: 3 });
    G.noseSh = blot('4,14! 6,32 13,42 11,50 17,62! 34,60! 30,30! 12,12!', { rough: 0.4 }); G.nostril = merge(blot('-15.4,49.4 -13,44.6 -8,45 -5.6,49 -8.4,52 -13,52', { rough: 0.2, step: 2 }), blot('15.4,49.4 13,44.6 8,45 5.6,49 8.4,52 13,52', { rough: 0.2, step: 2 }));
    G.lines = all(['-27,46,.6 -34,55,2.8 -34,66,.6', '27,46,.6 34,55,3 35,66,.7', '-15,95,.6 0,99.5,2.8 15,95,.6'], brush, fine);
    G.freckles = merge(...[[-66, 44, 2.4], [-55, 51, 2], [-73, 56, 2.1], [-46, 46, 1.7], [-61, 63, 1.8], [47, 50, 1.8], [40, 45, 1.6]].map(([x, y, r]) => blot(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, { rough: 0.3, step: 2 })));
    G.ear = form('-4,-26 9,-29 20,-20 20,-2 11,14 2,26 -7,22', { w: [1.6, 4.6], rough: 0.4, step: 4 }); G.earLn = merge(brush('0,-15,.6 11,-19,3.2 12,-5,3.2 4,7,.8', { rough: 0.3 }), brush('2,-5,.5 7,0,2.4 2,10,.6', { rough: 0.3 }));
    // hair: parted with a ruler, held back by a band, and turned up at the ends on both sides at the same angle
    G.tear = blot(F.star(15, 70, 112, 44), { rough: 1 });
    G.mop = form('0,-124 -58,-113 -94,-80 -106,-34 -103,8 -99,42 -106,66 -124,82 -152,80! -140,98 -114,108 -86,104 -68,88! 68,88! 86,104 114,108 140,98 152,80! 124,82 106,66 99,42 103,8 106,-34 94,-80 58,-113', { w: [1, 2.6], rough: 0.7, step: 5 });
    G.mopLn = all(['-104,60,.6 -112,78,3.4 -132,88,.8', '-92,60,.6 -96,86,3 -114,99,.8', '104,60,.6 112,78,3 132,88,.8', '92,60,.6 96,86,2.8 114,99,.8'], brush, fine);
    G.dome = form('-90,34! -103,6 -107,-34 -95,-80 -59,-113 0,-125 59,-113 95,-80 107,-34 103,6 90,34! 83,-12 75,-49 48,-72 4,-80! 0,-75! -4,-80! -48,-72 -75,-49 -83,-12', { w: [1, 2.6], rough: 0.5, step: 5 });
    G.combed = all(['-83,-32,.6 -88,-60,3.4 -72,-84,.8', '-64,-61,.6 -63,-80,2.8 -49,-94,.8', '-38,-75,.6 -36,-89,2.4 -26,-101,.6', '83,-32,.6 88,-60,3 72,-84,.8', '64,-61,.6 63,-80,2.6 49,-94,.8', '38,-75,.6 36,-89,2.2 26,-101,.6'], brush, fine);
    G.gleam = merge(bristles('-94,-30,4 -92,-60,9 -80,-76,4', { n: 4, w: 1.8 }), bristles('-55,-70,3 -51,-83,6 -44,-93,3', { n: 3, w: 1.5 })); G.part = brush('0,-77,2.6 0,-90,2.2 0,-104,.8', { rough: 0.3 });
    G.band = form('-104,-6! -104,-46 -88,-83 -54,-106 0,-116 54,-106 88,-83 104,-46 104,-6! 94,-8! 94,-42 80,-75 49,-95 0,-104 -49,-95 -80,-75 -94,-42 -94,-8!', { w: [1.4, 3.4], rough: 0.4, step: 5 });
    G.wild = form('0,-122 -40,-118! -58,-140! -66,-108! -104,-122! -94,-82! -138,-78! -110,-50! -158,-28! -112,-14! -160,22! -112,22! -156,64! -110,54! -140,104! -98,80! -104,118! -70,88! 70,88! 100,122! 98,82! 138,100! 110,56! 160,58! 112,24! 156,12! 112,-12! 160,-40! 110,-50! 132,-86! 94,-82! 98,-126! 66,-108! 50,-144! 36,-118!', { w: [1, 2.6], rough: 0.9, step: 5 });
    G.wildLn = all(['-98,-60,.6 -118,-68,4 -134,-76,.6', '-104,-20,.6 -130,-24,4 -152,-27,.6', '-104,20,.6 -130,20,4 -154,22,.6', '-100,54,.6 -126,60,4 -150,63,.6', '-92,78,.6 -112,90,4 -134,101,.6', '98,-60,.6 116,-72,4 128,-83,.6', '104,-24,.6 130,-34,4 154,-39,.6', '104,14,.6 130,14,4 150,13,.6', '100,52,.6 126,56,4 152,58,.6', '92,78,.6 112,88,4 132,97,.6'], brush, fine);
    // a pea whistle: the end that goes between the teeth is at 0,0
    G.pea = form('-7,-7! 26,-9! 26,-3! 35,-4 49,3 54,16 47,29 32,33 19,26 14,12! 12,6! -7,6!', { w: [1.8, 4.8], rough: 0.4, step: 3 }); G.peaLn = merge(blot('17,-9! 26,-9.4! 24,1! 14,1!', { rough: 0.3 }), brush('19,21,.6 27,29,2.6 40,28,.6', { rough: 0.2 })); G.peaHi = brush('38,1,.6 47,7,3 48,17,.6', { rough: 0.2 });
    // body, scene space: the shoulders of a monument, bought two sizes ahead
    G.coat = form('-60,-90! -120,-101 -196,-98 -236,-84 -258,10 -280,110! 280,110! 258,10 236,-84 196,-98 120,-101 60,-90! 0,-50', { w: [3, 8], rough: 1.2, step: 7 });
    G.coatSh = all(['60,-110! 104,-80 92,-40 118,0 110,110! 300,110! 300,-110!', '-70,-110! -60,-66 -44,-40 0,-24 44,-40 70,-110!'], blot, { rough: 1.4, step: 7 });
    G.collar = [form('-30,-84! -62,-88! -82,-62! -46,-34! -2,-56!', { w: [1.8, 5], rough: 0.5 }), form('30,-84! 62,-88! 82,-62! 48,-34! 2,-56!', { w: [1.8, 5], rough: 0.5 })];
    // two of a pair. usually somebody else has the other one
    G.half = form('0,14! -14,0 -16,-11 -9,-17 -1,-13! 2,-6! -3,-1! 2,5!', { w: [1.4, 3], rough: 0.3, step: 3 }); G.star = form(F.star(5, 6.4, 14.5, 5).replace(/!/g, '!'), { w: [1.4, 3], rough: 0.2, step: 3 });
    G.sash = form('-330,-29! 330,-29! 330,29! -330,29!', { w: [4, 6.5], rough: 0.7, step: 8 }); G.sashLn = merge(blot('-330,-22! 330,-22! 330,-19.4! -330,-19.4!', { rough: 0.3, step: 8 }), blot('-330,20.4! 330,20.4! 330,23! -330,23!', { rough: 0.3, step: 8 })); G.sashTx = letters('HALL  MONITOR', -4, 0.5, 33, 7);
    G.taken = TAKEN.map(([a, draw], i) => { seed(222000 + i * 20); const q = F.sprite(draw, [-32, -96, 32, 10]); G.sprites.push(q); return [a, q]; }); seed(222400);
    G.palm = form('-140,-46 -112,-55 -66,-56 -20,-52 24,-42 54,-26 64,-8 56,2! 44,-3 30,1! 18,-4 -4,0! -14,-5 -38,0! -50,-4 -72,3! -92,-4 -140,6', { w: [2, 5.4], rough: 0.5, step: 5 });
  }

  /* taken off people, in the order in which she stood behind them. The end that is stuck in her hair is at 0,0 */
  const poke = (s, c, w) => form(s, { w: w || [1.8, 4.6], rough: 0.4, step: 4 }).draw(c[0], c[1], C.ink), mark = (g, s, c = C.ink) => brush(s, { rough: 0.3 }).fill(g, c);
  const TAKEN = [
    [-1.5, (g) => { poke('0,2! -22,-60! -2,-54! 24,-72!', [g, C.pale]); mark(g, '0,0,1 -2,-28,3 -2,-54,1'); blot('0,2! 24,-72! 3,-54!', { rough: 0.4 }).fill(g, C.ink); mark(g, '6,-22,.6 12,-40,2 16,-56,.6', C.pale); }],      // a paper plane
    [-0.8, (g) => { poke('-5,4! 5,4! 4,-38! 13,-50 14,-68 13,-84! 7,-72! 2.6,-85! -2.6,-72! -8,-85! -13,-72! -14,-56 -11,-48 -4,-38!', [g, C.pale]); mark(g, '8,-50,.6 9,-60,3 6,-70,.6'); }],      // a spork
    [-0.45, (g) => { poke('-8,4! 8,4! 8,-52! 0,-76! -8,-52!', [g, C.accent]); poke('-8,-52! -4,-49 0,-53 4,-49 8,-52! 0,-76!', [g, C.pale], [0.6, 1.6]); blot('-3,-67! 0,-76! 3,-67!', { rough: 0.2 }).fill(g, C.ink); mark(g, '2,2,2.4 2,-24,2.8 2,-47,2'); }],
    [-0.12, (g) => { poke('-3,4! 3,4! 3,-40! -3,-40!', [g, C.pale], [1.6, 3]); poke('-20,-58 -14,-72 0,-78 14,-72 20,-58 14,-44 0,-38 -14,-44', [g, C.hot]); mark(g, '0,-58,2 7,-62,3.4 6,-50,3.8 -8,-49,3.8 -11,-62,3.8 0,-70,3 10,-68,1', C.pale); }],      // somebody's lollipop
    [0.24, (g) => { poke('-6,4! 6,4! 6,-32! 21,-52 24,-74! 13,-76! 11,-58 0,-44 -11,-58 -13,-76! -24,-74! -21,-52 -6,-32!', [g, C.deep]); mark(g, '-18,-70,3 -8,-60,4 0,-57,7 8,-60,4 18,-70,3', C.ink); }],
    [0.6, (g) => { poke('-6,4! 6,4! 7,-36! -7,-36!', [g, C.deep]); poke('-8,-34! 8,-34! 10,-50! -10,-50!', [g, C.accent], [1.4, 3]); poke('-10,-50! -13,-66 -5,-78 5,-90! 10,-74 13,-62 10,-50!', [g, C.hot]); mark(g, '-5,-54,.6 -5,-66,3 1,-78,.6', C.pale); }],      // and her best brush
    [-1.15, (g) => { poke('-10,4! 10,4! 10,-84! -10,-84!', [g, C.pale]); for (let i = 0; i < 8; i++) blot(`-10,${-6 - i * 10}! ${i % 2 ? -3 : 1},${-6 - i * 10}! ${i % 2 ? -3 : 1},${-8.6 - i * 10}! -10,${-8.6 - i * 10}!`, { rough: 0.2 }).fill(g, C.ink); }],
  ];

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
    const ring = (e, hv, color) => { g.beginPath(); trace(e, hv, false); if (bare) trace(color === C.accent ? 2.2 : 0, 0, true); g.fillStyle = color; g.fill(); };
    g.save(); g.scale(d, 1); ring(8.4, 4.8, C.ink); ring(7, 0, C.accent);
    if (!bare) {
      g.beginPath(); trace(2.2, 0); g.fillStyle = C.ink; g.fill(); g.save(); g.beginPath(); trace(0, 0); g.clip(); g.scale(d, 1);
      if (o.state === 1) for (const [w, x, y, a, k] of SHARDS) { g.save(); g.beginPath(); for (const v of w) g.lineTo(v[0], v[1]); g.closePath(); g.clip(); g.translate(x, y); g.rotate(a); reflection(g, t + x * 0.02, { ...o, look: { x: o.look.x * 0.3, y: o.look.y }, me: [o.me[0] * 0.78 * k, o.me[1], o.me[2], o.me[3]] }); g.restore(); } else reflection(g, t, o);
      if (o.state === 1) for (const q2 of CRACKS) line(g, q2, C.ink); g.restore();
    } else { g.save(); g.beginPath(); trace(1, 0); g.clip(); g.scale(d, 1); for (const v of LEFT) { g.beginPath(); for (const w of v) g.lineTo(w[0], w[1]); g.closePath(); g.fillStyle = C.accent; g.fill(); g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke(); } g.restore(); }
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
        for (const [a, l] of [[0.5, 15], [1.1, 11], [2.2, 14], [2.8, 10], [3.6, 12], [5.6, 13]]) line(g, [[Math.cos(a) * r, 1 + Math.sin(a) * r, 2.6], [Math.cos(a + 0.12) * (r - l * 0.5), 1 + Math.sin(a + 0.12) * (r - l * 0.5), 1.7], [Math.cos(a - 0.08) * (r - l), 1 + Math.sin(a - 0.08) * (r - l), 0.4]], C.hot);
        dot(g, ix, iy, 10.6, 10.6, C.ink); dot(g, ix, iy, 8.4, 8.4, C.hot); dot(g, ix, iy, 4.2, 4.2, C.ink); dot(g, ix - 3, iy - 3.4, 2.2, 2.2, C.pale); g.restore();
        g.save(); g.beginPath(); g.ellipse(0, 1, r + 2, h + 2, 0, 0, TAU); g.clip(); const top = -r * 0.62 - (o.open - 1) * 20; g.beginPath(); g.moveTo(-40, -60); g.lineTo(40, -60); g.lineTo(40, top - 7 * sl); g.lineTo(-40, top + 7 * sl); g.fillStyle = C.ink; g.fill(); g.restore();
      }
      line(g, [[-20, h + 11, 0.6], [0, h + 15, 3], [20, h + 10, 0.6]], C.ink); line(g, [[-13, h + 17, 0.5], [1, h + 21, 2.2], [15, h + 16, 0.5]], C.ink);
    });
  }
  /* what is in front of her: a dark room, the lamp over the desk, a page, and you */
  function reflection(g, t, o) {
    g.fillStyle = C.ink; g.fillRect(-90, -90, 180, 180); g.save(); g.rotate(-o.level); g.translate(o.look.x * 4, o.look.y * 3 + (o.open < 0.6 ? (0.6 - o.open) * 34 : 0));
    g.fillStyle = C.hot; g.fillRect(-110, -15, 220, 12); g.fillStyle = C.accent; g.fillRect(-110, -7, 220, 60); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-110, 20); g.quadraticCurveTo(0, 4, 110, 20); g.lineTo(110, 90); g.lineTo(-110, 90); g.fill();
    you(g, t, o.look.x * 12 + o.me[2], 8 + o.look.y * 5 + o.me[3], o.me[0], o.me[1], t % 3.7 < 0.13); g.restore();
    const u = ((t + 1.1) % 5.3) / 0.5; if (u < 1) { const x = lerp(-90, 90, u); g.fillStyle = C.pale; g.beginPath(); g.moveTo(x, -60); g.lineTo(x + 16, -60); g.lineTo(x - 20, 60); g.lineTo(x - 36, 60); g.fill(); g.beginPath(); g.moveTo(x + 23, -60); g.lineTo(x + 28, -60); g.lineTo(x - 8, 60); g.lineTo(x - 13, 60); g.fill(); }
  }
  /* small, round, tired, and the frames have left their mark round them: she has not had these off since September */
  function peek(g, x, y, f, o) {
    g.save(); g.translate(x, y); g.scale(f, 1); const r = 14.5, h = r * clamp(o.open, 0.1, 1.4);
    line(g, [[-52, 14, 0.6], [-40, 32, 2.2], [-22, 43, 2.4], [0, 38, 2], [13, 24, 0.6]], C.hot);
    if (o.open < 0.08) line(g, [[-17, -8, 1.4], [-2, 0, 6], [15, 4, 7, 1], [-2, 8, 5], [-17, 13, 1.4]], C.ink);
    else {
      dot(g, 0, 0, r + 3.4, h + 3.4, C.ink); dot(g, 0, 0, r, h, C.pale); g.save(); g.beginPath(); g.ellipse(0, 0, r, h, 0, 0, TAU); g.clip(); const q = 6 * o.iris; dot(g, (o.look.x * (1 - o.squint) * f + o.squint * 0.95) * 8, o.look.y * 6 * Math.min(1, o.open), q, q, C.ink); dot(g, (o.look.x * (1 - o.squint) * f + o.squint * 0.95) * 8 - q * 0.3 * f, o.look.y * 6 * Math.min(1, o.open) - q * 0.4, q * 0.3, q * 0.3, C.pale); g.restore();
      line(g, [[-r * 0.8, h + 5, 0.5], [0, h + 9, 2.6], [r * 0.8, h + 5, 0.5]], C.ink);
    }
    g.restore();
  }

  /* shut it is a barrier. open, there is a fence behind it */
  function maw(g, m) {
    const W = m.w, sk = m.skew * W * 0.6, open = Math.max(0, m.open), l = m.l, r = m.r, top = m.top;
    if (open < 3.5) { line(g, [[-W - 2, l + 2, 1], [-W * 0.56 + sk * 0.4, lerp(l, top, 0.74), 4.6], [sk, top, 5.8], [W * 0.56 + sk * 0.4, lerp(r, top, 0.74), 4.6], [W + 2, r + 2, 1]], C.ink); line(g, [[-W * 0.42 + sk, top + 11 + open, 0.5], [sk, top + 8 + open, 2.8], [W * 0.42 + sk, top + 11 + open, 0.5]], C.ink); return; }
    const cy = 2 * top - (l + r) / 2, low = (top + open - (l + r) * 0.125) / 0.75, T = (k) => { const v = 1 - k; return [v * v * -W + 2 * v * k * sk + k * k * W, v * v * l + 2 * v * k * cy + k * k * r]; }, path = () => { g.beginPath(); g.moveTo(-W, l); g.quadraticCurveTo(sk, cy, W, r); g.bezierCurveTo(W * 0.95, lerp(r, low, 0.98), -W * 0.95, lerp(l, low, 0.98), -W, l); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.ink; g.fill(); g.save(); path(); g.clip();
    const n = 7, b = W * 2 / n, grit = clamp(m.grit), hU = lerp(Math.min(17, open * 0.45), open * 0.52 + 3, grit), hL = lerp(open > 40 ? 9 : 0, open * 0.56 + 3, grit), base = (k) => lerp(lerp(l, r, k), top + open, Math.pow(4 * k * (1 - k), 0.55)) + 3;
    if (grit < 0.5 && open > 18) { dot(g, sk * 0.5 + 2, top + open + 3, W * 0.56, open * 0.36, C.hot); line(g, [[sk * 0.5, top + open * 0.72, 0.6], [sk * 0.5 + 1, top + open - 2, 2.6]], C.ink); }
    if (hL > 0.5) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; g.fillStyle = C.pale; g.fillRect(-W + b * i + 1.1, base(k) - hL, b - 2.2, hL + 6); }
    for (let i = 0; i < n; i++) { const p = T((i + 0.5) / n); g.fillStyle = C.pale; g.fillRect(p[0] - b * 0.44, p[1] - 5, b * 0.88, hU + 5); }
    const wire = (at2, h) => { const q = [], z = clamp(h * 0.24, 1.7, 2.3); for (let i = 0; i <= 8; i++) q.push(at2(i / 8)); line(g, q.map(([x, y]) => [x, y, z]), C.ink); for (let i = 0; i < n; i++) { const [x, y] = at2((i + 0.5) / n); g.fillStyle = C.ink; g.fillRect(x - z * 1.75, y - z * 1.75, z * 3.5, z * 3.5); g.fillStyle = C.accent; g.fillRect(x - z, y - z, z * 2, z * 2); } };      // braces
    if (hU > 6) wire((k) => { const p = T(k); return [p[0], p[1] + hU * 0.5 - (hU > 9 ? 1 : 0)]; }, hU); if (hL > 9) wire((k) => [-W + 2 * W * k, base(k) - hL * 0.5], hL);
    g.restore();
    for (const [x, y, d] of [[-W, l, -1], [W, r, 1]]) line(g, [[x + d * 4, y - 9, 0.6], [x + d * 9, y, 3.4], [x + d * 5, y + 9, 0.6]], C.ink);
  }

  /* everything that is true this frame: the pose, and on it her habits, what is loaded, and how the fight is going */
  function moment(t, s) {
    const p = G.pose(s, t), q = Object.assign({}, p, { specs: p.specs.slice(), open: p.open.slice(), slant: p.slant.slice(), mouth: Object.assign({}, p.mouth), sign: p.sign.slice(), pipe: p.pipe.slice(), me: p.me.concat(0, 0), hand: p.hand.slice() }), S = G.sp, blow = s.hurt * s.hurt, jig = s.calm ? 0 : 1;
    const quiet = s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think', load = clamp(S.load(t, quiet ? clamp(s.load || 0) : 0)), e = s.enraged, home = clamp(S.rest(t, s.mood === 'idle' ? 1 : 0)), bad = home * smooth(0.45, 1, e);
    const h = habits(t, s.calm, e), free = home * (1 - smooth(0.05, 0.5, load)); idling(t, q, free, h, e);
    if (bad > 0.001) { Object.assign(q, F.mix(q, WORSE, bad)); q.sign[0] += (Math.sin(t * 1.3) * 5 + noise1(t * 9, 21) * 2 * (s.calm ? 0 : 1)) * bad; q.sign[1] += Math.sin(t * 1.9 + 1) * 5 * bad; q.sign[2] += Math.sin(t * 1.6 + 2) * 0.035 * bad; q.tap = drumming((t * 0.7 % 3) / 0.7, 3).map((v) => v * bad); } if (e > 0.5 && !(s.mood === 'dying' && q.front > 0.5 && s.moodT > 1) && (s.mood === 'think' || Math.round(q.spin) % 2 === 0)) q.spin += smooth(0.5, 0.95, e);
    q.load = load; if (load > 0.004) heavy(t, q, load);
    const see = G.look(s, t, 0, -206); q.look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }; if (q.glance) { q.look.x *= 1 - q.glance; q.look.y = lerp(q.look.y, 1, q.glance); }
    q.look.x = lerp(q.look.x, (q.pan || 0) * 1.4, 0.55 * free); if (q.still) { q.look.x *= 1 - q.still; q.look.y = lerp(q.look.y, 0.2, q.still); } q.yaw = clamp(S.yaw(t, q.yaw + q.look.x * 0.35 + (q.pan || 0) * 0.55), -1, 1); q.tip = clamp(S.tip(t, q.tip), -1, 1); q.breath = Math.sin(t * 1.15) * (1 - (q.still || 0)); q.blow = blow; q.jig = jig;
    if (s.talk > 0.02) { const k = s.talk * Math.abs(Math.sin(t * 11.5)); q.mouth.open += 15 * k * (1 - 0.6 * clamp(q.mouth.grit)); q.mouth.w -= 3 * k; q.pipe[2] -= 0.34 * k; q.pipe[1] += 3 * k; q.brow = q.brow.map(([u, v]) => [u + 4 * k, v]); }
    q.hx = q.x + noise1(t * 36, 2) * 11 * blow * jig; q.hy = -206 + q.y + q.rise * 0.4 - q.breath * 1.6 - 9 * blow - s.beat * 2.4; q.ang = q.turn + noise1(t * 30, 4) * 0.05 * blow * jig; q.big = q.size * (1 - blow * 0.05);
    if (q.front <= 0.5) q.ram = 0;          // off the page: then somebody has to hold it again
    q.swing = S.swing(t, q.hx + q.ang * 120) - (q.hx + q.ang * 120); q.bounce = S.bounce(t, q.hy) - q.hy;
    // the right hand: where the pose says, or where the sign is
    const [sx, sy, sa, sk] = q.sign, R = q.reach * sk, HK = 1.15, w = q.wrist + sa * q.hold, gx = sx - Math.sin(sa) * R, gy = sy + Math.cos(sa) * R; q.hk = HK; q.wr = w;
    const ox = gx - (Math.cos(w) * -2 + Math.sin(w) * 44) * HK, oy = gy - (Math.sin(w) * -2 - Math.cos(w) * 44) * HK; q.hd = [lerp(q.hand[0], ox, q.hold), lerp(q.hand[1], oy, q.hold)];
    return q;
  }
  /* Nobody stands as still as she does. What moves is the head, like the camera over the bicycle racks: at one speed, from here to there, and then it has
     seen you. Meanwhile the one in the lens tries his luck. 29 seconds, then from the start.
     returns pan, close 0..1 she comes nearer, warn 0..1..2 two fingers at her eyes, then at you, roll -1..1 where the whistle is, sneak and hop of the one in the lens, tap */
  const along = (k, keys) => { for (let i = 1; i < keys.length; i++) if (k < keys[i][0]) { const a = keys[i - 1], b = keys[i]; return a[1] + (b[1] - a[1]) * (k - a[0]) / (b[0] - a[0]); } return keys[keys.length - 1][1]; };
  const PAN = [[0, 0], [1.3, 0], [1.42, 0.08], [2.8, -0.8], [5, -0.8], [5.12, -0.88], [7.2, 0.7], [8.2, 0.7], [8.6, 0], [13.1, 0], [13.2, -0.07], [14.3, 0.62], [15.6, 0.62], [16.1, 0.1], [19.8, 0.1], [19.9, 0.18], [21.6, -0.72], [23, -0.72], [23.5, 0], [26.6, 0], [26.7, 0.06], [27.4, -0.4], [28.6, -0.4], [29.2, 0]];
  const SNEAK = [[0, 0], [3, 0], [4.8, 1], [6.2, 1], [6.6, 0], [21.9, 0], [23.2, -1], [23.6, -1], [23.9, 0], [29.2, 0]];
  const CLOSE = [[0, 0], [0.1, -0.08], [0.24, 0.5], [0.6, 0.52], [0.74, 1.04], [0.84, 1], [2.9, 1.05], [3.02, 1.09], [3.4, 0], [3.5, 0]], CAME = [8.9, 24], WARN = [[0, 0], [0.34, 1.06], [0.44, 1], [1.24, 1], [1.5, 2.05], [1.6, 2], [2.4, 2], [2.75, 0]], ROLL = [[0, -1], [6.7, -1], [7.05, 1], [14.7, 1], [15.05, -1], [20.6, -1], [20.95, 1], [28, 1], [28.35, -1], [29.2, -1]];
  /* four fingers on your page, the little one first, n times over. u: seconds since the first */
  const drumming = (u, n) => [0, 1, 2, 3].map((i) => { const v = (u - i * 0.055) / 0.36; return v > 0 && v < n ? Math.max(0, Math.sin((v % 1) * TAU * 0.72)) : 0; });
  function habits(t, calm, e) {
    const k = ((t % 29.2) + 29.2) % 29.2, near = CAME.map((c) => k - c).find((u) => u >= 0 && u < 3.5), hop = Math.abs(along(k + 0.02, SNEAK) - along(k, SNEAK)) > 0.002 ? Math.abs(Math.sin(t * 13)) : 0, w = k - 16.2;
    const o = { pan: along(k, PAN) * (calm ? 0.5 : 1), close: calm || near === undefined ? 0 : along(near, CLOSE), warn: calm || e > 0.4 || w < 0 || w > 2.8 ? 0 : along(w, WARN), tink: w > 0.5 && w < 1.2 ? Math.max(0, Math.sin((w - 0.5) * 18)) : 0, roll: along(k, ROLL), sneak: along(k, SNEAK), hop, tap: drumming(k - ([0.9, 13.4, 20, 26.9].find((c) => k > c && k < c + 1.2) || 99), 2) };
    if (e > 0.6) { const n = Math.floor(t / 1.35), j = F.hash(n * 7); o.pan = calm ? o.pan : j * 0.6; }      // when it is worse she looks everywhere at once
    return o;
  }
  const TWO = { curl: [0, 0, 1, 1], spread: 0.6, thumb: 0.8, tuck: 0.6, lean: 0 }, EYES = { hand: [150, -128], wrist: -0.88, fingers: TWO, elbow: [250, -24], over: 1 }, ONYOU = { hand: [146, -122], wrist: -2.5, fingers: TWO, elbow: [252, -60], over: 1 };
  function idling(t, q, w, h, e) {
    q.pan = h.pan * 0.6 * w; q.pipe[0] += (h.roll + 1) * 16 * w; q.pipe[2] = lerp(q.pipe[2], h.roll > 0 ? 0.62 : q.pipe[2], w * clamp((h.roll + 1) / 2)); const c = h.close * w; q.tap = h.tap.map((v) => v * w); q.still = clamp(c);
    q.me[2] += h.sneak * 22 * w * (1 - clamp(c)); q.me[3] -= h.hop * 4 * w; if (h.tink * w > 0) q.me[3] -= 3 * h.tink;
    if (c) { q.size *= 1 + 0.3 * c; q.y += 26 * c; q.tip = lerp(q.tip, -0.42, clamp(c)); q.rise += 5 * c; q.open = q.open.map((v) => lerp(v, 0.86, clamp(c))); q.slant = q.slant.map((v) => lerp(v, 1.4, clamp(c))); q.pan *= 1 - clamp(c); }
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
  const onHead = (q, x, y) => { const c = Math.cos(q.ang), d = Math.sin(q.ang); return [q.hx + (x * c - y * d) * q.big, q.hy + (x * d + y * c) * q.big]; };

  /* she has glasses already. so what they get is eyelashes. And there is not much room over her head: horns go into the hair */
  const LASH = ['-1.72,-.62,.8 -1.42,-1.18,1.3 -.7,-1.3,1.5 .2,-1.2,1.4 .92,-.84,.8', '-1.5,-1.1,1.5 -1.9,-1.42,1.2 -2.16,-1.5,.6', '-1.06,-1.28,1.5 -1.3,-1.72,1.2 -1.5,-1.96,.6', '-.5,-1.3,1.5 -.56,-1.8,1.2 -.64,-2.06,.6', '.06,-1.22,1.4 .16,-1.66,1.1 .16,-1.92,.6', '-1.2,1.02,1.2 -1.42,1.42,.7', '-.66,1.3,1.2 -.74,1.72,.7', '-.1,1.38,1.1 -.08,1.76,.6'];
  const OWN = { glasses: [{ on: 'l', s: LASH, drip: [[0, 0.06, 24]] }, { on: 'r', s: LASH.map((q) => (BT.Doodles ? BT.Doodles.mirror(q) : q)), drip: [[0, 0.06, 15]] }] };
  function head(g, t, s, q) {
    const e = s.enraged, X = (k) => q.yaw * k, Y = (up, down) => -q.tip * (q.tip > 0 ? up : down), drop = Math.max(0, q.mouth.open - 12) * 0.6, tf = q.tip > 0 ? 1 - 0.16 * q.tip : 1;
    const skin = (x, y, o) => { const k = smooth(14, 108, y), f = 1 - smooth(-80, -12, y); o[0] = x + X(4) + X(9) * k; o[1] = y + Y(22, 13) * k + Y(8, 10) * f + drop * smooth(56, 104, y); }, inner = (x, y, o) => { skin(x, y, o); o[0] += X(9); };
    for (const d of [-1, 1]) at(g, d * (91 - Math.max(0, d * q.yaw) * 13) - X(5), 40 + Y(-10, -14), 0, d * (1 - 0.35 * Math.max(0, d * q.yaw)), () => { G.ear.draw(g, C.pale, C.ink); G.earLn.fill(g, C.ink); }, 1);
    G.face.draw(g, C.pale, C.ink, skin);
    G.face.within(g, () => { if (q.flush > 0.01) { const y = lerp(126, -40, q.flush); g.fillStyle = C.hot; g.beginPath(); g.moveTo(-130, 150); for (let i = 0; i <= 12; i++) g.lineTo(-130 + i * 21.7, y + Math.sin(i * 1.9 + t * 7) * 3.4); g.lineTo(130, 150); g.fill(); } G.freckles.fill(g, C.ink, inner); G.faceSh.fill(g, C.ink, inner); G.faceFe.fill(g, C.ink, inner); G.under.fill(g, C.ink, (x, y, o) => { skin(x, y, o); o[1] += q.tip < 0 ? -q.tip * 18 : -q.tip * 8; }); }, skin);
    G.rim.fill(g, C.pale, skin); G.lines.fill(g, C.ink, inner);
    /* where the glasses always were the light never came, and the red does not get there either */
    const off = Math.hypot(q.specs[0], q.specs[1]) + q.split * 20, out = off > 6 || e > 0.45; if (out) for (const d of [-1, 1]) at(g, d * 49 + X(15), Y(20, 24), 0, d, () => { g.beginPath(); PATCH.forEach((v) => g.lineTo(v[0], v[1])); g.closePath(); g.fillStyle = C.pale; g.fill(); }, 1);
    at(g, X(17), 74 + Y(24, 17), 0, 1, () => maw(g, q.mouth));
    at(g, X(24), Y(28, 32), 0, 1, () => { G.nose.draw(g, C.pale, C.ink); G.nose.within(g, () => G.noseSh.fill(g, C.ink)); if (q.tip > -0.7) G.nostril.fill(g, C.ink); }, q.tip < 0 ? 1 + q.tip * 0.18 : 1);
    if (out) for (const [i, d] of [[0, -1], [1, 1]]) if (i && e > 0.45) fury(g, t, 47 + X(15), Y(20, 24), { open: q.open[1], slant: q.slant[1], look: q.look, squint: q.squint, shut: q.eye[1] < 0.1 || q.blow > 0.5 }); else if (off > 6) peek(g, d * 34 + X(16), -3 + Y(20, 24), d < 0 ? 1 : -1, { open: q.eye[i], iris: q.iris, look: q.look, squint: q.squint });
    const near = Math.abs(q.yaw) < 0.2 ? undefined : (x, y, o) => { o[0] = x * q.yaw < 0 && Math.abs(x) < 88 ? x + q.yaw * 34 * (1 - smooth(-20, 34, y)) : x; o[1] = y; }; at(g, X(4), Y(5, 24), 0, 1, () => { G.dome.draw(g, C.ink, C.ink, near); G.combed.fill(g, C.deep); G.gleam.fill(g, C.pale); at(g, X(9), 0, 0, 1, () => G.part.fill(g, C.pale)); if (e < 0.25) G.band.draw(g, C.pale, C.ink); });
    if (e >= 0.25 && e < 0.98) { const k = (e - 0.25) / 0.73; at(g, 60 * k, -330 * k + 150 * k * k, 2.6 * k, 1 + 0.2 * k, () => G.band.draw(g, C.pale, C.ink)); }
    for (const [i, d] of [[0, -1], [1, 1]]) { const [up, sl] = q.brow[i], y = Y(15, 25) - up; for (const [w, col] of [[4.6, C.pale], [0, C.ink]]) line(g, [[d * 80 + X(12), -46 + y * 0.9 - sl * 4, 1.4 + w], [d * 53 + X(13), -55 + y, 10 + w], [d * 16 + X(15), -43 + y + sl * 9, 5 + w]], col); }
    // the glasses. cut in two they swing from the ears, one half on each
    const put = (d, fn) => { const k = q.split; if (k < 0.01) return at(g, X(15) + q.specs[0], Y(20, 24) + q.specs[1], q.specs[2], 1, fn, tf); at(g, d * lerp(98, 95, k), lerp(-14, 14, k), -d * k * (1.35 + 0.16 * Math.sin(s.moodT * 11 + d) * Math.exp(-s.moodT * 2.4)), 1, () => { g.translate(-d * 98, 14); fn(); }); };
    for (const [i, d] of [[0, -1], [1, 1]]) put(d, () => { const far = Math.max(0, d * q.yaw); line(g, [[d * 92, -14, 8], [d * (104 - far * 14), 16 + Y(-10, -14) - q.specs[1] * 0.6, 9]], C.ink); at(g, d * 51 * (1 - far * 0.06), 0, 0, 1 - far * 0.16, () => lens(g, t, d, { open: q.open[i], slant: q.slant[i], look: q.look, level: q.ang + q.specs[2] - d * q.split * 1.35, me: q.me, state: e > (i ? 0.45 : 0.15) ? i + 1 : 0 }), 1); if (q.split > 0.1) { line(g, [[d * 16, -20, 11], [d * 5, -23, 9]], C.ink); line(g, [[d * 17, -20, 6], [d * 6, -22.6, 4]], C.accent); } });
    if (q.split < 0.1) put(0, () => { for (const [y, w, b] of [[-19, 7, -4], [-1, 6, -7]]) { line(g, [[-15, y, w + 5], [0, y + b, w + 5], [15, y, w + 5]], C.ink); line(g, [[-16, y, w], [0, y + b, w], [16, y, w]], C.accent); } });
    if (e > 0.45 && e < 0.99) for (let i = 0; i < 7; i++) { const k = (e - 0.45) / 0.54, b = -2.4 + i * 0.62, v = 90 + 70 * Math.abs(F.hash(i * 3)), z = 9 + 6 * Math.abs(F.hash(i * 7)); at(g, 51 + X(15) + Math.cos(b) * (20 + v * k), Math.sin(b) * (20 + v * k) + 130 * k * k, i + k * 9, 1, () => { g.beginPath(); g.moveTo(-z, z * 0.5); g.lineTo(z * 0.9, z * 0.3); g.lineTo(-z * 0.1, -z); g.closePath(); g.fillStyle = [C.accent, C.ink, C.hot, C.pale][i % 4]; g.fill(); g.lineWidth = 2.8; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); }); }
    if (off < 6) at(g, X(24), Y(28, 32), 0, 1, () => { G.nose.draw(g, C.pale, C.ink); G.nose.within(g, () => G.noseSh.fill(g, C.ink)); if (q.tip > -0.7) G.nostril.fill(g, C.ink); }, q.tip < 0 ? 1 + q.tip * 0.18 : 1);
    // what does not lie flat any more
    for (let i = 0; i < 3; i++) { const k = outBack(clamp((q.stray - 0.15 - i * 0.28) * 6)); if (k < 0.02) continue; const x = [-26, 38, 8][i], y = [-119, -114, -124][i], d = [-1, 1, 1][i], w = Math.sin(t * 5 + i * 2) * 3 + q.swing * 0.12; line(g, [[x, y + 3, 5], [x + d * 6 * k, y - 16 * k, 4.4], [x + d * 22 * k + w, y - 30 * k, 3.4], [x + d * (34 * k) + w * 1.6, y - 20 * k, 0.6]], C.ink); }
    if (q.cry > 0.5) { const u = (t * 0.55) % 1; F.drop(g, -36 - 8 * u, lerp(18, 104, u * u), 6.4 * Math.min(1, u * 5) * (u > 0.9 ? (1 - u) * 10 : 1), Math.PI / 2, C.pale, C.ink); }
    if (q.bead > 0.1) { const u = (t * 0.42) % 1, v = smooth(0, 1, u); F.drop(g, lerp(-98, -90, v), lerp(-26, 66, v * v), 8.4 * q.bead * (u > 0.94 ? (1 - u) * 16 : 1), Math.PI / 2, C.pale, C.ink); }
    if (q.sweat > 0.15) for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.5 + i * 0.37) % 1, a = -0.9 - i * 0.16; F.drop(g, d * (104 + u * 60), -40 - 10 * i + Math.sin(a) * u * 60 + u * u * 96, (7.6 - i * 0.6) * q.sweat * (1 - u * 0.5), d > 0 ? 0.7 + u * 0.9 : Math.PI - 0.7 - u * 0.9, C.pale, C.ink); }
    if (q.boil > 0.1) for (const [w, col] of [[3.4, C.ink], [0, C.pale]]) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (t * 1.5 + i / 5) % 1, r = (6 + 16 * Math.sin(Math.min(1, u * 1.25) * 1.9)) * q.boil * (u > 0.82 ? (1 - u) * 5.5 : 1); dot(g, d * (106 + (d < 0 ? 40 : 16) * u) + 6 * Math.sin(u * 9 + i), 14 - 104 * u, r + w, r * 0.86 + w, col); }          // steam, out of the ears
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-51 + X(15), Y(20, 24), 34], [51 + X(15), Y(20, 24), 34]], mouth: [X(17), 72 + Y(24, 17), Math.max(26, q.mouth.w)], chin: [X(13), 112 + Y(22, 13) + drop], brow: [X(13), -52 + Y(15, 25), 44], top: [X(6), -84 + Y(5, 24), 64, 44], k: 1.12, own: OWN });
  }

  function coat(g, t, s, q) {
    at(g, 0, 60, q.lean, 1, () => { g.translate(0, -60 + q.rise - q.breath * 2);
      G.coat.draw(g, C.deep, C.ink); G.coat.within(g, () => G.coatSh.fill(g, C.ink));
      G.neck.draw(g, C.pale, C.ink, (x, y, o) => { const k = 1 - smooth(100, 180, y); o[0] = x + q.hx * k; o[1] = y - 206 + (q.y + q.rise * -0.6) * k; }); G.neck.within(g, () => G.neckSh.fill(g, C.ink, (x, y, o) => { o[0] = x + q.hx * 0.6; o[1] = y - 206; }), (x, y, o) => { const k = 1 - smooth(100, 180, y); o[0] = x + q.hx * k; o[1] = y - 206 + (q.y + q.rise * -0.6) * k; });
      G.collar.forEach((c) => c.draw(g, C.pale, C.ink)); at(g, 116, -80, 0.12, 1, () => { for (const d of [-1, 1]) at(g, d * 6, 0, d * 0.12, d, () => G.half.draw(g, C.hot, C.ink), 1); }); at(g, 156, -74, 0.3, 1, () => G.star.draw(g, C.accent, C.ink));
      G.coat.within(g, () => at(g, 0, -36, 0.2, 1, () => { G.sash.draw(g, C.accent, C.ink); word(g, G.sashTx, C.ink, C.accent); }));
    });
  }
  function sleeve(g, q, w, stripe) { tube(g, q, C.deep, { w: [3, 8], round: 1, blunt: 0.3, ink: C.ink, inside: (c, u, N) => combed(c, u, N, 0.1, C.ink, 5) }); }
  function cuff(g, x, y, a, w) { at(g, x, y, a, 1, () => { for (const [e, col] of [[3.6, C.ink], [0, C.pale]]) { g.beginPath(); g.moveTo(-w - e, -8 - e); g.quadraticCurveTo(0, -15 - e, w + e, -8 - e); g.lineTo(w + 1 + e, 12 + e); g.quadraticCurveTo(0, 5 + e, -w - 1 - e, 12 + e); g.closePath(); g.fillStyle = col; g.fill(); } dot(g, w * 0.5, -1, 3, 3, C.ink); }); }
  function rightArm(g, t, q) {
    const [x, y] = q.hd, [ex, ey] = q.elbow, c = Math.cos(q.wr), d = Math.sin(q.wr), wx = x - d * 24, wy = y + c * 24;
    sleeve(g, [[196, -52 + q.rise, 96], [lerp(200, ex, 0.55) + 6, lerp(-52, ey, 0.5), 100], [ex, ey, 88]]);
    sleeve(g, [[ex, ey, 88], [lerp(ex, wx, 0.5) + 6, lerp(ey, wy, 0.5) + 2, 80], [wx, wy, 58]]); cuff(g, x - d * 14, y + c * 14, q.wr, 31);
    if (q.hold > 0.5) { const [sx, sy, sa, sk] = q.sign, L0 = (q.reach - 60) * sk, L1 = Math.min(452, q.reach + 130) * sk; for (const [w, col] of [[20 * sk + 7, C.ink], [20 * sk, C.pale]]) line(g, [[sx - Math.sin(sa) * L0, sy + Math.cos(sa) * L0, w], [sx - Math.sin(sa) * L1, sy + Math.cos(sa) * L1, w]], col); }
    at(g, x, y, q.wr, q.hk, () => { F.hand(g, q.fingers, SKIN, { long: 0.9, slim: 1.02, shade: c > 0.4 }); if (q.fingers.curl[0] < 0.3 && q.fingers.curl[1] > 0.7) dot(g, -20, -49, 7.2, 7, C.pale); });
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
      sleeve(g, [[d * 196, -52 + q.rise, 92], [lerp(d * 200, ex, 0.6) + d * 6, lerp(-52, ey, 0.5), 96], [ex, ey, 90]]); sleeve(g, [[ex, ey, 90], [lerp(ex, x + d * 13, 0.5) + d * 8, lerp(ey, y + 88, 0.5), 80], [x + d * 13, y + 88, 60]]); hold(g, x + d * 3, y - 6, sa + d * Math.PI / 2, k, -d, { arm: () => { cuff(g, -140, -22, -1.5, 36); } }); }
  }
  /* on her lip, or on its cord: then it hangs by the ring, between the two words */
  const RING = [51, 25];
  function whistle(g, t, s, q) {
    const X = q.yaw * 17, Y = -q.tip * (q.tip > 0 ? 24 : 17), m = q.mouth, S = G.sp, [lx, ly] = onHead(q, q.pipe[0] + X, 78 + Y + q.pipe[1] + m.open * 0.5), k = lerp(0.86, 0.74, q.loose), la = q.pipe[2] + q.ang + Math.sin(t * 1.15 - 0.6) * 0.05 * (1 - (q.still || 0)) - q.swing * 0.012 + noise1(t * 24, 8) * q.blow * 0.6;
    const ring = (a) => [(Math.cos(a) * RING[0] - Math.sin(a) * RING[1]) * k, (Math.sin(a) * RING[0] + Math.cos(a) * RING[1]) * k], lr = ring(la), hang = [-31 + q.hx * 0.12, -66 + q.rise * 0.6 + Math.max(0, q.y) * 0.4];
    const rx = S.blowx(t, lerp(lx + lr[0], hang[0], q.loose)), ry = S.blowy(t, lerp(ly + lr[1], hang[1], q.loose)), a = lerp(la, -2.03 + (rx - hang[0]) * 0.02 + Math.sin(t * 2.3) * 0.05, q.loose), r = ring(a), x = lerp(lx, rx - r[0], q.loose), y = lerp(ly, ry - r[1], q.loose), ex = x + r[0], ey = y + r[1];
    for (const [w, col] of [[5.6, C.ink], [2.2, C.accent]]) for (const d of [-1, 1]) { const nx = q.hx * 0.6 + d * lerp(46, 17, q.loose), ny = lerp(-76, -100, q.loose) + q.rise; line(g, [[ex, ey, w], [lerp(ex, nx, 0.55), lerp(Math.max(ey - 6, -74 + q.rise) + 10, lerp(ey, ny, 0.5) + 3, q.loose), w], [nx, ny, w]], col); }
    at(g, x, y, a, k, () => { G.pea.draw(g, C.hot, C.ink); G.peaLn.fill(g, C.ink); G.peaHi.fill(g, C.pale); dot(g, 35, 15, 7.2, 7.2, C.ink); const w = t * 3; dot(g, 35 + Math.cos(w) * 2.4, 16.5 + Math.sin(w) * 1.6, 3.6, 3.6, C.accent); });
  }

  /* She has two hands, and this is the only place that says where they are. left: 'page' or 'edge' of the sign. right: 'edge', 'side' (down, behind the coat), 'before' or 'behind' her head */
  function hands(q) { const both = q.clutch > 0.5; q.left = both ? 'edge' : 'page'; q.right = both || q.grab > 0.5 ? 'edge' : q.ram ? 'none' : q.hd[1] > 100 && q.hold < 0.5 ? 'side' : q.over > 0.5 ? 'before' : 'behind'; }
  function student(g, t, s) {
    const q = G.q = moment(t, s), e = s.enraged, last = s.mood === 'dying' && q.front > 0.5 && s.moodT > 1, before = q.front > 0.5; hands(q); q.t = t; q.mood = s.mood;
    const sign = () => board(g, q.sign[0], q.sign[1], q.sign[2] + noise1(t * 28, 9) * 0.06 * q.blow * q.jig, q.sign[3], q.spin, last ? 2 : e > 0.5 ? 1 : 0, q.hold > 0.5 || before);
    g.save(); g.beginPath(); g.rect(-700, -900, 1400, 906); g.clip(); if (!before) sign();      // there is a desk in front of her
    if (q.fall < 2.1) {
      g.save(); if (q.fall) { g.translate(190, 60); g.rotate(q.fall); g.translate(-190, -60); } if (q.sink) g.translate(0, q.sink);
      const wm = (x, y, o) => { const d = smooth(34, 104, y); o[0] = x + q.swing * 0.5 * d + Math.sign(x) * q.flare * 14 * d; o[1] = y + (q.bounce * 0.6 - q.flare * 34) * d; };
      at(g, q.hx, q.hy, q.ang, q.big, () => {
        const burst = clamp((e - 0.22) / 0.14); if (burst <= 0) { G.mop.draw(g, C.ink, C.ink, wm); G.mopLn.fill(g, C.deep, wm); return; }
        G.taken.forEach(([a, q2], i) => { const k = outBack(clamp((e - 0.26 - i * 0.05) * 5)); if (k > 0.02) at(g, 0, -4, a + Math.sin(t * 2.1 + i * 1.7) * 0.03 + q.swing * 0.004, 1, () => { g.translate(0, -(58 + 34 * k)); q2.draw(g); }); });
        const z = 0.7 + 0.3 * outBack(burst), ww = (x, y, o) => { const r = Math.hypot(x, y), d = clamp((r - 104) / 60), a = Math.atan2(y, x); o[0] = x * lerp(1, z, clamp((r - 90) / 30)) + (Math.sin(t * 3.1 + a * 5) * 5 + q.swing * 0.5) * d; o[1] = y * lerp(1, z, clamp((r - 90) / 30)) + (Math.cos(t * 2.7 + a * 4) * 5 + q.bounce * 0.4 - q.flare * 16) * d; };
        G.wild.draw(g, C.ink, C.ink, ww); G.wildLn.fill(g, C.deep, ww);
      });
      if (q.left === 'page') { const c = corner(100, 0), up = smooth(0, 1, Math.max(s.lift, q.leave)), x = c.x - 200 - up * 120, y = c.y - 46 - up * 120; sleeve(g, [[-196, -50 + q.rise, 92], [lerp(-200, x, 0.5), lerp(-60, y, 0.5) + 4, 100], [x, y, 96]]); }
      if (q.right === 'side') rightArm(g, t, q); coat(g, t, s, q); if (q.loose > 0.5) whistle(g, t, s, q); if (q.right === 'behind') rightArm(g, t, q); if (!before && q.right === 'edge') edges(g, t, q);
      at(g, q.hx, q.hy, q.ang, q.big, () => head(g, t, s, q)); if (q.loose <= 0.5) whistle(g, t, s, q); if (q.right === 'before') rightArm(g, t, q);
      if (before && !last && !q.ram) { sign(); if (q.right === 'edge') edges(g, t, q); }
      g.restore();
    }
    if (last) sign(); g.restore();
  }
  /* four fingers over an edge, all the same length, and a thumb along it at a right angle. x, y is on the edge, the fingers point down (turn it).
     f: 1 her left hand, -1 the right one     o: drum(i) lifts a finger, press, dark: shadow on what she holds */
  const TIPS = [[-74, 31], [-39, 33], [-4, 33], [30, 31]];
  function hold(g, x, y, turn, k, f, o = {}) {
    const drum = o.drum || (() => 0), tip = 42 + (o.press || 0) * 5, lit = f * Math.cos(turn) > 0.3 ? 0.26 : 0.4;
    at(g, x, y, turn, k * f, () => {
      if (o.dark) { TIPS.forEach(([a, w], i) => dot(g, a + 9 + drum(i) * 4, tip - 16 + drum(i) * 10, w * (0.56 - drum(i) * 0.16), (17 - drum(i) * 12.5) * o.dark, C.ink, 0.1)); g.fillStyle = C.ink; g.fillRect(-92, 4, 150, 26 * o.dark); }
      if (o.arm) o.arm();
      tube(g, [[40, -30, 32], [72, -14, 29], [104, -9, 22]], C.pale, { w: [1.8, 5], ink: C.ink, blunt: 1.1 }); line(g, [[74, -21, 0.6], [78, -13, 2.6], [76, -6, 0.6]], C.ink); at(g, 105, -11, 1.45, 1, () => { dot(g, 0, 0, 7.4, 9, C.ink); dot(g, 0, 0.6, 5.2, 6.8, C.pale); });
      TIPS.forEach(([a, w], i) => {
        const u = drum(i) * 14; tube(g, [[a, -16, w * 0.98], [a, 12 - u, w * 1.06], [a, tip - w * 0.5 - u * 1.3, w * 0.9]], C.pale, { w: [2, 5.4], ink: C.ink, blunt: 1.02, inside: (h, v, N) => combed(h, v, N, lit, C.ink, 20 + i) }); line(g, [[a - 9, 13 - u, 0.6], [a - 1, 9 - u, 3], [a + 8, 12 - u, 0.6]], C.ink);
        at(g, a, tip - w * 0.42 - u * 1.3, 0, 1, () => { const nail = (e, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(-7.4 - e, -8 - e); g.quadraticCurveTo(0, -12 - e, 7.4 + e, -8 - e); g.lineTo(7 + e, 7 + e); g.lineTo(-7 - e, 7 + e); g.closePath(); g.fill(); }; nail(2.4, C.ink); nail(0, C.pale); });
      });
      G.palm.draw(g, C.pale, C.ink); for (const a of [-72, -37, -2, 30]) line(g, [[a - 26, -44, 0.6], [a - 10, -34, 3.4], [a - 3, -12, 0.8]], C.ink);
    }, k);
  }
  function studentHand(g, t, s) {
    let q = G.q; if (!q || q.mood !== s.mood || Math.abs(q.t - t) > 0.2) { q = moment(t, s); hands(q); } const lift = q.left === 'page' ? Math.max(s.lift, q.leave) : 1, up = smooth(0, 1, lift), c = corner(100, 0);
    const ram = () => { if (!q.ram) return; const [x, y, a, k] = q.sign, u = clamp((s.moodT - RAM.lands) / 0.3), R = APO * k; board(g, x, y, a, k, q.spin, s.enraged > 0.5 ? 1 : 0, 1, 0); if (u < 1 && s.moodT > RAM.lands - 0.02 && !s.calm) for (let i = 0; i < 16; i++) { const b = i / 16 * TAU + 0.2, r0 = R * (1.1 + 0.14 * u), l = R * (0.3 + 0.24 * Math.abs(F.hash(i * 3))) * (1 - u * u); line(g, [[x + Math.cos(b) * r0, y + Math.sin(b) * r0, 0.8], [x + Math.cos(b) * (r0 + l * 0.4), y + Math.sin(b) * (r0 + l * 0.4), 24 * (1 - u)], [x + Math.cos(b) * (r0 + l), y + Math.sin(b) * (r0 + l), 0.6]], C.ink); } };
    if (lift > 0.985) { ram(); return; }
    const own = smooth(0, 1, q.leave) > up - 0.01 ? 1 : 0; at(g, c.x - up * lerp(190, 250, own), c.y - up * lerp(240, 26, own) - Math.sin(up * Math.PI) * 24, up * lerp(-0.5, 0.14, own), 1, () => hold(g, 0, 0, 0, 1, 1, { dark: Math.max(0, 1 - up * 3), press: q.blow, drum: (i) => (q.tap ? q.tap[i] : 0), arm: () => { sleeve(g, [[-300, -40, 130], [-220, -34, 112], [-158, -26, 86]]); cuff(g, -146, -25, -1.5, 40); } }));
    ram();
  }

  /* ================================================================ TAPE  (page space)
     A row or a column is closed; two of them when it is worse. Two tapes run along each and change sides on every line of the grid, so they cross between
     the squares and never on one: what stands in a square, and what is still going to, stays readable. Her sign is where the lane begins and says what it costs to
     step over, there is a cone at the other end. Rows begin in the left margin, columns at the top, except where her hand lies: those begin at the bottom.
     What is read from a:
       row and / or col, or lanes [{row} | {col}, ..] (also in a.plan), or only cells: every whole row and column in it is a lane
       turnsLeft with plan.in: above 0 it is only announced, dashed, the sign is amber. Otherwise it is closed now
       cost (also in a.plan): the number on the sign, 2 if nobody says       dir -1: sign and cone change places
       fired, or stage 'fire': somebody stepped over it. The sign jumps, the tape cracks like a whip
     A lane that is new unrolls, one that is gone is torn off, by itself */
  const SHUT = { lanes: new Map(), t: -9, geo: '', fired: undefined, at: -9 };
  const HEART = 'M0,-3 C-3,-10 -13,-9 -12,-1 C-11,6 -4,10 0,14 C4,10 11,6 12,-1 C13,-9 3,-10 0,-3 Z';
  function buildToll() { seed(226000); G.toll = { plate: form(eight(20), { w: [1.6, 3], rough: 0.4, step: 3 }), field: blot(eight(17.6), { rough: 0.3, step: 3 }), heart: new Path2D(HEART), cone: form('-3.6,-15! 3.6,-15! 8.6,8! -8.6,8!', { w: [1.6, 3], rough: 0.4, step: 3 }), foot: form('-13,7! 13,7! 14,13! -14,13!', { w: [1.6, 3], rough: 0.4, step: 3 }), n: [null, 1, 2, 3, 4].map((n) => n && letters(String(n), 0, 0, 19, 3, 0.4)) }; }
  function ribbon(g, P, w, slide) {
    const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const side = (e) => { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(P[i][0] + N[i][0] * (w + e), P[i][1] + N[i][1] * (w + e)); for (let i = n - 1; i >= 0; i--) g.lineTo(P[i][0] - N[i][0] * (w + e), P[i][1] - N[i][1] * (w + e)); g.closePath(); };
    side(2.1); g.fillStyle = C.ink; g.fill(); side(0); g.fillStyle = C.accent; g.fill();
    // stripes, by the length of it
    const at2 = (d) => { while (j < n - 2 && D[j + 1] < d) j++; const k = clamp((d - D[j]) / ((D[j + 1] - D[j]) || 1)); return [lerp(P[j][0], P[j + 1][0], k), lerp(P[j][1], P[j + 1][1], k), N[j][0], N[j][1]]; }, D = [0]; let j = 0; for (let i = 1; i < n; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const gap = w * 3.5; g.beginPath(); for (let d = ((slide % gap) + gap) % gap - gap; d < D[n - 1]; d += gap) { const q = [d + w * 1.6, d + w * 3.3, d + w * 1.7, d].map((v) => clamp(v, 0, D[n - 1])); if (q[1] - q[3] < 1) continue; j = 0; const a = at2(q[0]), b = at2(q[1]); j = 0; const c = at2(q[3]), e = at2(q[2]); g.moveTo(a[0] + a[2] * w, a[1] + a[3] * w); g.lineTo(b[0] + b[2] * w, b[1] + b[3] * w); g.lineTo(e[0] - e[2] * w, e[1] - e[3] * w); g.lineTo(c[0] - c[2] * w, c[1] - c[3] * w); g.closePath(); } g.fillStyle = C.ink; g.fill();
  }
  /* what it costs, on a sign */
  function toll(g, x, y, r, turn, spin, n, soon, pole) {
    const T = G.toll, c = Math.cos(spin * Math.PI), q = Math.max(0.05, Math.abs(c)), fill = soon ? C.accent : C.hot, ink = soon ? C.ink : C.pale;
    at(g, x, y, turn, r / 20, () => {
      at(g, 0, 0, pole, 1, () => { g.fillStyle = C.ink; g.fillRect(-4.6, 14, 9.2, 60); g.fillStyle = C.pale; g.fillRect(-2.2, 14, 4.4, 60); });
      at(g, 1.6, 2.6, 0, q, () => T.plate.black(g, C.ink), 1); at(g, 0, 0, 0, q, () => { T.plate.draw(g, C.pale, C.ink); T.field.fill(g, fill); const w = T.n[clamp(Math.round(n), 1, 4)]; at(g, -6.2, 0, 0, 1, () => word(g, w, ink, fill)); at(g, 7, -1.4, 0, 0.64, () => { g.fillStyle = ink; g.fill(T.heart); }); }, 1);
    });
  }
  /* there is a cone there now */
  function cone(g, x, y, k, a) {
    at(g, x, y, a, k, () => { const T = G.toll; T.cone.draw(g, C.hot, C.ink); T.cone.within(g, () => { g.fillStyle = C.pale; g.fillRect(-14, -6.5, 28, 6); }); T.foot.draw(g, C.hot, C.ink); });
  }
  function lanesOf(a) {
    const p = a.plan || {}, cs = a.cells || [], out = [], add = (row, col, dir) => { if (!out.some((l) => l.row === row && l.col === col)) out.push({ row, col, dir }); };
    for (const l of a.lanes || p.lanes || []) add(l.row, l.row === undefined ? l.col : undefined, l.dir);
    if (!out.length) { if (a.row !== undefined) add(a.row, undefined, a.dir); if (a.col !== undefined) add(undefined, a.col, a.dir); }
    if (cs.length > 1) { for (let r = 0; r < a.rows; r++) if (new Set(cs.filter((c) => c.r === r).map((c) => c.c)).size >= a.cols) add(r, undefined, a.dir); for (let c = 0; c < a.cols; c++) if (new Set(cs.filter((q) => q.c === c).map((q) => q.r)).size >= a.rows) add(undefined, c, a.dir); }
    return out;
  }
  function lane(g, t, a, l, E) {
    const { z, x0, y0, n } = E, v = l.row === undefined, len = z * (v ? a.rows : a.cols), age = t - l.t0, gone = l.out === null ? 0 : clamp((t - l.out) / 0.22), bang = l.out === null ? E.bang : 0, mid = v ? x0 + z * (l.col + 0.5) : y0 + z * (l.row + 0.5);
    let far = v && mid < 18 ? 1 : 0; if (l.dir < 0) far = 1 - far;      // which end the sign is at
    g.save(); if (v) { g.translate(mid, y0); g.rotate(Math.PI / 2); } else g.translate(x0, mid);       // from here x runs along the lane
    const run = l.soon ? 1 - gone : outCubic(age / 0.26) * (1 - gone * gone), h = z * 0.41, w = z * 0.052, slack = 7 * Math.exp(-Math.max(0, age - 0.2) * 9) * Math.sin(age * 42) + gone * 9 * Math.sin(t * 60), from = far ? lerp(len + 5, -5, run) : -5, to = far ? len + 5 : lerp(-5, len + 5, run);
    if (l.soon) { if (run > 0.5) { g.lineCap = 'butt'; for (const y of [-h, h]) { g.setLineDash([z * 0.13, z * 0.1]); g.lineDashOffset = -t * 9; g.lineWidth = z * 0.05; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(2, y); g.lineTo(len - 2, y); g.stroke(); } g.setLineDash([]); } }
    else if (to - from > 8) {
      const q = [[], []], lv = (i) => (((i % 2) + 2) % 2 ? -1 : 1), step = z / 16; for (let x = from; ; x += step) { const X = Math.min(x, to), u = X / z, i = Math.floor(u), f = u - i, y = f > 0.87 ? lerp(lv(i), lv(i + 1), smooth(0, 1, (f - 0.87) / 0.26)) : f < 0.13 ? lerp(lv(i - 1), lv(i), smooth(0, 1, (f + 0.13) / 0.26)) : lv(i), wave = Math.sin(X * 0.05 + t * 2.2) * 0.9 + slack * Math.sin(X / len * Math.PI) + bang * Math.sin(X * 0.09 - t * 60) * 5; q[0].push([X, y * h + wave]); q[1].push([X, -y * h + wave * 0.7]); if (X >= to) break; }
      ribbon(g, q[0], w, 0); ribbon(g, q[1], w, z * 0.1);
      if (run < 1) { const X = far ? from : to; for (const y of [-h, h]) { dot(g, X, y, z * 0.13 + 2.4, z * 0.13 + 2.4, C.ink); dot(g, X, y, z * 0.13, z * 0.13, C.accent); dot(g, X, y, z * 0.055, z * 0.055, C.ink); } }      // the two rolls, running
    }
    g.restore();
    const r = clamp(z * 0.225, 14, 20), k = (l.soon ? 1 : outBack(clamp((age + 0.02) / 0.14)) * (1 + bang * 0.5)) * (1 - gone), e = far ? 1 : -1, rim = Stage.view.W / 2 / Stage.view.p - 3, end = v ? y0 + (far ? len + r * 0.42 : -r * 0.95) : far ? Math.min(x0 + len + r * 0.42, rim - r) : Math.max(x0 - r * 1.02, r - rim), S = (q) => (v ? [mid, q] : [q, mid]);
    if (!l.soon && age > 0.24 && gone < 0.6) { const u = clamp((age - 0.24) / 0.14), hop = u < 1 ? -34 * (1 - u * u) : -7 * Math.exp(-(age - 0.38) * 9) * Math.abs(Math.sin((age - 0.38) * 26)), [x, y] = v ? [mid, far ? y0 - 11 : y0 + len + 10] : [far ? x0 - 17 : Math.min(x0 + len - 2, rim - 13), mid + (far ? 3 : z * 0.3)]; cone(g, x, y + hop, z / 84 * (1 - gone), Math.sin(age * 30) * 0.3 * Math.exp(-Math.max(0, age - 0.38) * 7) + bang * 0.3 * Math.sin(t * 44)); }
    if (k > 0.02) { const [x, y] = S(end); toll(g, x, y, r * k, Math.sin(t * 1.7) * 0.03 + bang * Math.sin(t * 50) * 0.3, l.soon ? 0.14 * Math.sin(t * 2.2) : bang > 0 ? (1 - bang) * 2 : 0, n, l.soon, v ? (far ? 0 : Math.PI) : far ? -Math.PI / 2 : Math.PI / 2);
      if (!l.soon && (age < 0.4 || bang > 0.4) && !Stage.calm) for (let i = 0; i < 6; i++) { const b = i / 6 * TAU + 0.4, u = bang > 0.4 ? (1 - bang) / 0.6 : age / 0.4, X = x + Math.cos(b) * r * (1.1 + u), Y = y + Math.sin(b) * r * (1.1 + u); line(g, [[X, Y, 0.6], [X + Math.cos(b) * r * 0.4, Y + Math.sin(b) * r * 0.4, 5 * (1 - u)], [X + Math.cos(b) * r * 0.9, Y + Math.sin(b) * r * 0.9, 0.5]], C.ink); } }
  }
  function twist(g, t, a) {
    if (!G || !a.size) return; const cs = a.cells || [], p = a.plan || {}, z = a.size, c0 = cs[0], x0 = a.x0 === undefined ? (c0 ? c0.x - z * (c0.c + 0.5) : -152) : a.x0, y0 = a.y0 === undefined ? (c0 ? c0.y - z * (c0.r + 0.5) : -160) : a.y0;
    const soon = p.in === undefined && a.plan ? false : a.turnsLeft > 0 && a.stage !== 'fire', geo = [z, a.rows, a.cols].join(), M = SHUT.lanes;
    if (geo !== SHUT.geo || t < SHUT.t - 0.5) M.clear(); const still = t === SHUT.t; SHUT.geo = geo; SHUT.t = t;
    const now = lanesOf(a), key = (l) => [l.row, l.col, soon].join(); for (const l of now) { const k = key(l), old = M.get(k); if (!old || old.out !== null) M.set(k, { ...l, soon, t0: t, out: null }); }
    const keep = new Set(now.map(key)); for (const [k, l] of M) { if (!keep.has(k) && l.out === null) l.out = t; if (still) l.t0 = Math.min(l.t0, t - 9); if (l.out !== null && (still || t - l.out > 0.22)) M.delete(k); }      // asked twice for the same moment: a still picture
    if (a.fired !== undefined && a.fired !== SHUT.fired) SHUT.at = t; if (a.stage === 'fire' && SHUT.by !== a) { SHUT.by = a; SHUT.at = t; } SHUT.fired = a.fired; const hit = (t - SHUT.at) / 0.5;
    const E = { z, x0, y0, n: a.cost || p.cost || p.hearts || 2, bang: hit >= 0 && hit < 1 && !Stage.calm ? 1 - hit : 0 };
    for (const l of M.values()) lane(g, t, a, l, E);
  }

  function build() { L = {}; G = { sprites: [] }; buildSign(); buildGwen(); buildToll(); L.hall = Stage.layer((g, v) => paintHall(g, v, 0), 0.45); L.alarm = Stage.layer((g, v) => paintHall(g, v, 1), 0.45); L.hall.paint(); G.sprites.forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); G.sprites.forEach((s) => s.free()); H = G = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.gwen = { solo: true, palette: C, build, free, classroom, student, studentHand, twist };
})(window.BT = window.BT || {});

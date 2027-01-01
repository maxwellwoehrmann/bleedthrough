/* TIC TAC GO: Detention. Brick, repeating fifth grade for the third time.

     ROOM    a board, wiped. Two layers: he sits, he stands
     THINGS  the candy, his milk, and a desk that has not come off since the first fifth grade
     HANDS   two of them. One says MINE
     BRICK   poses, then parts, then draw
   He is a wall. A wall does not wave its arms: he is slow, he stops dead, and everything around him (desk, milk, candy)
   does the jumping. He never raises his voice, so when he roars he puts a finger to his lips.
   At half health he gets up, and the desk comes along. When he has lost it finally breaks, he can breathe, and you get it all back. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outCubic, noise1, seed, rnd, merge, form, blot, brush, feather, hatch, bristles, spatter } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, mix } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#170d0a', deep: '#7a3b1e', hot: '#e2451f', accent: '#f4b942', pale: '#f3e4c8' }, INK = '#14100f', BONE = '#f3ecdc';
  /* Two pots of paint. The whole fight is ink on bone; what he is really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything that is painted asks it
     at that moment: what is painted ahead and kept says with dyed() which of the two it is */
  const POT = {
    bare: { ink: INK, skin: BONE, pale: BONE, hair: INK, strand: BONE, lid: INK, brow: INK, wood: INK, grain: BONE, carve: BONE, red: INK, tongue: BONE, cloth: BONE, joint: BONE, dull: '#2e2723', dim: '#2b2421', far: '#3d3530', light: BONE, pane: BONE, shell: BONE, rim: BONE },
    dusk: { light: PALETTE.hot, pane: PALETTE.hot },       // ink on bone, and only the light is red
    full: { ink: INK, skin: PALETTE.accent, pale: PALETTE.pale, hair: PALETTE.deep, strand: INK, lid: PALETTE.deep, brow: PALETTE.deep, wood: PALETTE.deep, grain: INK, carve: PALETTE.pale, red: PALETTE.hot, tongue: PALETTE.hot, cloth: PALETTE.hot, joint: PALETTE.hot, dull: PALETTE.deep, dim: '#4a2212', far: '#5b2c16', light: PALETTE.hot, pane: PALETTE.accent, shell: PALETTE.hot, rim: PALETTE.accent },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, q, color) => { g.fillStyle = color; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const limb = (g, q, o) => { tube(g, q, C.skin, o); const a = q[0], b = q[1], n = Math.atan2(b[1] - a[1], b[0] - a[0]); dot(g, a[0], a[1], 4.5, a[2] * 0.46, C.skin, n); };      // no seam where it grows out of the rest of him
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) for (const which of TONES) list.push(o[c + which] = F.sprite((g) => dyed(which, () => draw(g, c)), box, { still: true, zoom })); return o; };
  const cut = (q, o) => blot(q.map(([x, y]) => `${x},${y}!`).join(' '), Object.assign({ rough: 1, step: 7 }, o));
  function ribbons(g, q, w, from, color, sides, shade = 0.9) {
    const s = BT.Ink.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, 7), N = BT.Ink.normals(s, false), n = s.length - 1, c = Math.cos(shade), e = Math.sin(shade); g.fillStyle = color;
    for (const d of sides) { g.beginPath(); for (let i = 0; i <= n; i++) { const k = d * (s[i][2] * 0.5 - 1.4); g.lineTo(s[i][0] + N[i][0] * k, s[i][1] + N[i][1] * k); } for (let i = n; i >= 0; i--) { const z = clamp((d * (N[i][0] * c + N[i][1] * e)) * 0.5 + 0.5), k = d * (s[i][2] * 0.5 + lerp(w[0], w[1], z * Math.sqrt(z)) * smooth(0, from, i / n)); g.lineTo(s[i][0] + N[i][0] * k, s[i][1] + N[i][1] * k); } g.closePath(); g.fill(); }
  }
  const bump = (u) => (u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0);

  let R = null, D = null, H = null, B = null, L = null;               // room, desk and things, hands, Brick, layers

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* hit again before the last one is over: he stays in the grimace, instead of coming to it once more from whatever he was doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };
  /* a thing on a spring: k stiff, d damped, hard: this once it has to be on time. Asked twice in one frame it stands still, after a jump in time it is where it belongs */
  function spring(k, d) {
    let x = null, v = 0, last = 0, was = ''; return (t, to, key, kick = 0, hard = 1) => {
      let dt = t - last; last = t; if (x === null || dt > 0.4 || dt < 0 || (dt === 0 && key !== was)) { x = to; v = 0; was = key; return x; } was = key; v += kick; const K = k * hard, Dd = d * Math.sqrt(hard);
      for (; dt > 1e-6; dt -= 1 / 120) { const h = Math.min(dt, 1 / 120); v += ((to - x) * K - v * Dd) * h; x += v * h; } return x;
    };
  }

  /* ================================================================ ROOM
     The last room in the corridor, long after everybody has gone home. One lamp, out in the yard, and a blind between it and him. Three depths: the wall with the window, which runs away from us on the left; the wall behind him, with
     the bars of that light on it and the shadow of a boy with a flat top; and in the far dark the tables, with the chairs put up for the night.
     When he stands up he stands in front of the lamp: then all there is of the light comes round him, from both sides.
       L.sit L.stand   in ink      + Red: the same, and the light has its colour      + Full: the room in all of its colours.      They are painted down to the edge of the desk and hardly further: there lies the page */
  const EYES = -200, CORNER = -165, aside = (x, h) => EYES + h * x / CORNER;      // the wall on the left: everything on it that is h high in the corner runs to one point, and that is between his eyes
  /* what is lit. The same seed for the ink and for the colour: one lies exactly on the other */
  function slits(up, d) {      // between the slats of the blind. Somebody has looked out between two of them
    const out = [], x0 = up ? 172 : 190, x1 = 420, n = up ? 13 : 11, st = up ? 16 : 14.6; for (let i = 0; i < n; i++) {
      const h = -34 - i * st, a = up ? 8.6 : 6.6, bent = !up && i === 3, mid = bent ? 292 : 300, k = bent ? 9 : 0, k2 = !up && i === 2 ? -7 : 0, y = (x, v) => aside(-x, v); out.push(cut([[x0, y(x0, h - a)], [mid, y(mid, h - a) - (k ? 1 : 0)], [x1, y(x1, h - a)], [x1, y(x1, h)], [mid + 14, y(mid + 14, h) + k2 * 0], [mid, y(mid, h) + k], [mid - 16, y(mid - 16, h)], [x0, y(x0, h)]].map(([x, v]) => [d * x, v]), { rough: 1.1, step: 9 }));
    } return merge(...out);
  }
  const BAR = (k, x) => -474 + 25.5 * k + 0.17 * (x - CORNER);      // the middle of bar k on the wall behind him
  function bars() { const out = []; for (let k = 0; k < 11; k++) { const end = 262 + 46 * F.hash(k * 7 + 2) - 12 * Math.abs(k - 4); for (const [a, b, w] of [[-162, 138, 8], [156, end, 8.6]]) out.push(brush(`${a},${BAR(k, a)},${w - 1} ${(a + b) / 2},${BAR(k, (a + b) / 2) + 0.8},${w + 0.8} ${b},${BAR(k, b)},${w - 2}`, { rough: 1.5, step: 7, dry: b > 200 ? 0.22 : 0 })); } return merge(...out); }      // (the gap is the frame of the window)
  function light(g, up) { seed(200300 + (up ? 50 : 0)); if (up) for (const d of [-1, 1]) slits(true, d).fill(g, C.light); else { slits(false, -1).fill(g, C.pane); bars().fill(g, C.light); } }
  /* a table, and the chair on it, upside down. 0,0 is the middle of the top of the table. body: what it is made of, rim: where the light gets to it */
  function chairUp(g, x, y, z, body, rim) { at(g, x, y, 0, z, () => {
    const legs = [[[-24, -8], [-29, -62]], [[-9, -12], [-11, -54]], [[14, -12], [17, -55]], [[25, -8], [31, -63]]];
    cut([[-64, 0], [66, -3], [66, 6], [-64, 8]]).fill(g, body); for (const d of [-54, 56]) cut([[d - 4, 6], [d + 4, 6], [d + 2.6, 110], [d - 2.6, 110]]).fill(g, body);      // the table
    for (const [[a, b], [c, d]] of legs) cut([[a - 3.4, b], [c - 2.6, d], [c + 2.6, d - 1], [a + 3.4, b]], { rough: 0.6 }).fill(g, body); cut([[-27, -38], [28, -40], [28, -35], [-27, -33]], { rough: 0.6 }).fill(g, body); cut([[-31, -13], [32, -15], [30, -3], [-30, -2]], { rough: 0.8 }).fill(g, body);      // its legs in the air, the seat on the wood
    for (const a of [-22, 20]) cut([[a - 3, 8], [a + 4, 8], [a + 9, 64], [a + 3, 65]], { rough: 0.6 }).fill(g, body); cut([[-18, 34], [26, 31], [29, 56], [-15, 60]], { rough: 0.8 }).fill(g, body);      // and its back hangs down in front
    if (!rim) return; const w = 1 / z; for (const [[a, b], [c, d]] of legs) brush(`${a - 3},${b - 4},${1.4 * w} ${c - 2.4},${d},${2.6 * w}`, { rough: 0.5 }).fill(g, rim);
    brush(`-64,0,${1.4 * w} -20,-1.4,${3.4 * w} 66,-3,${1.2 * w}`, { rough: 0.7 }).fill(g, rim); brush(`-31,-13,${1.6 * w} 0,-14.4,${2.6 * w} 32,-15,${1.2 * w}`, { rough: 0.6 }).fill(g, rim); brush(`-18,34,${1.2 * w} 0,32.6,${2.4 * w} 26,31,${w}`, { rough: 0.6 }).fill(g, rim); brush(`-57,8,${2 * w} -56,40,${1.2 * w} -55,80,.4`, { rough: 0.6 }).fill(g, rim);
  }); }
  /* five days, scratched into the wood with a compass */
  const tally = (x, y, n, z = 1) => { const out = []; for (let i = 0; i < Math.min(4, n); i++) out.push(brush(`${x + i * 9 * z},${y - 13 * z},1 ${x + i * 9 * z + (i % 2 ? 1.6 : -1)},${y},3 ${x + i * 9 * z - 1},${y + 13 * z},.8`, { rough: 0.7 })); if (n > 4) out.push(brush(`${x - 8 * z},${y + 8 * z},1 ${x + 14 * z},${y - 1},3.2 ${x + 36 * z},${y - 9 * z},.8`, { rough: 0.7 })); return merge(...out); };
  /* where the clock hangs: beside his shadow where there is room, over it where there is none */
  const clockAt = (v) => (v.r > 330 ? [318, -250, 1.1] : v.side ? [v.r - 42, v.t + 62, 1] : [234, -286, 0.9]);
  function paintRoom(g, v, up) {
    seed(200000 + (up ? 500 : 0)); g.fillStyle = C.ink; g.fillRect(-520, -700, 1040, 780);
    if (up) {
      light(g, true);
      for (const d of [-1, 1]) for (const x of [214, 322]) cut([[d * x, -700], [d * (x + 11), -700], [d * (x + 11), 20], [d * x, 20]]).fill(g, C.ink);      // the frame, and the tape the slats hang on
      g.fillStyle = C.ink; g.fillRect(-520, -58, 1040, 140); return;
    }
    // the wall behind him: what the sponge of three years has left on it, then the light, then him
    for (const q of ['-150,-372,10 20,-392,34 210,-372,30 400,-384,10', '-150,-300,8 60,-318,30 400,-292,20', '120,-232,10 260,-226,34 420,-214,14', '-420,-176,10 -300,-170,30 -180,-180,12']) brush(q, { rough: 2, dry: 0.5, bristle: 3.2, step: 9 }).fill(g, C.dim);
    light(g, false);
    // the far dark
    for (const [x, y, z] of [[240, -176, 0.56], [314, -178, 0.56], [388, -180, 0.56]]) chairUp(g, x, y, z, C.dim); for (const [x, y] of [[268, -122], [368, -128]]) chairUp(g, x, y, x > 300 ? 0.74 : 0.84, C.far, C.rim);
    // the corner, and the window: frame, tapes, the cord nobody is allowed to touch, and the board under it
    cut([[-172, -700], [-158, -700], [-158, 20], [-172, 20]], { rough: 1.2 }).fill(g, C.ink); brush('-164,-470,1 -165,-330,2.2 -164,-180,.8', { rough: 0.6, dry: 0.2 }).fill(g, C.rim);
    for (const x of [-236, -338]) cut([[x, -700], [x + 6, -700], [x + 6, -210], [x, -210]], { rough: 0.8 }).fill(g, C.ink);
    const S = (x, h) => `${x},${aside(x, h)}`; blot(`${S(-178, -33)}! ${S(-430, -33)}! ${S(-430, -14)}! ${S(-178, -14)}!`, { rough: 1 }).fill(g, C.ink); brush(`${S(-182, -30)},2 ${S(-300, -30)},5 ${S(-430, -30)},6`, { rough: 0.8 }).fill(g, C.rim); brush(`${S(-182, -17)},.8 ${S(-300, -17)},1.8 ${S(-430, -17)},2`, { rough: 0.8, dry: 0.2 }).fill(g, C.rim);
    for (let i = 0; i < 3; i++) hatch(`${S(-182, -12)}! ${S(-430, -12)}! ${S(-430, 30 + i * 9)}! ${S(-182, 4)}!`, { a: 0.35, s: 17, w: 1.5, fray: 50, dash: 60 }).fill(g, C.dim);
    // his desk ends somewhere down there. somebody has been counting
    g.fillStyle = C.ink; g.fillRect(-520, -58, 1040, 140); for (const [x, y, n] of [[226, -34, 5], [276, -33, 5], [326, -35, 5], [370, -33, 2], [-260, -34, 5], [-312, -33, 5], [-362, -35, 5]]) tally(x, y, n).fill(g, C.rim);
  }
  /* five to four, and it will not be four today */
  function clock(g) {
    form('0,-26 18,-19 26,0 18,19 0,26 -18,19 -26,0 -18,-19', { w: [4, 8], rough: 0.7 }).draw(g, C.pale, C.ink); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = i % 3 ? 20 : 17; line(g, [[Math.sin(a) * 23, -Math.cos(a) * 23, 2.6], [Math.sin(a) * r, -Math.cos(a) * r, i % 3 ? 2 : 3.6]], C.ink); }
    brush('0,0,5 7,5,4.4 12.5,8,3', { rough: 0.4 }).fill(g, C.ink); brush('1,2,4 -6,-12,3.6 -9.4,-19,2', { rough: 0.4 }).fill(g, C.ink); hatch('6,-24! 30,-24! 30,24! 2,26! 16,8 18,-8', { a: 2.2, s: 4.4, w: 1.7, fray: 6 }).fill(g, C.ink); dot(g, 0, 0, 3, 3, C.ink);
  }
  function buildRoom() {
    seed(200800); R = {
      // his shadow on the wall, a size larger than he is. It ducks when he ducks
      head: merge(blot('-96,-134! 97,-134! 101,-58 103,-34! 120,-38 131,-18 127,8 108,24! 112,60 104,104 66,134! -96,134!', { rough: 1.8 }), feather('97,-132 101,-58 103,-36 124,-36 131,-16 126,10 108,24 112,60 104,104', { n: 24, len: [7, 22], w: 6, dir: 0.17, flat: 1 })), body: merge(blot('-120,-150! 110,-150! 158,-128 184,-84 190,0! 190,90! -120,90!', { rough: 2 }), feather('110,-150 158,-128 184,-84 190,0 190,60', { n: 18, len: [8, 26], w: 7, dir: 0.17, flat: 1 })),
       tear: blot(F.star(15, 70, 112, 44), { rough: 1 }), wet: blot(F.star(19, 78, 108, 31), { rough: 2 }), shy: follow(7), zag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => 46 * F.hash(i * 7 + 3)) };
    for (const [k, up] of [['sit', false], ['stand', true]]) { L[k] = Stage.layer((g, v) => dyed('bare', () => paintRoom(g, v, up))); L[k + 'Red'] = Stage.layer((g, v) => dyed('dusk', () => paintRoom(g, v, up))); L[k + 'Full'] = Stage.layer((g, v) => dyed('full', () => paintRoom(g, v, up))); }
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there and nothing is to stay half red (the last quarter of his health) one single thing in the room gets its colour back: the light. It runs along the bars, from the window on. After that nothing, until the last blow: then all the rest of it, his own
     colours too, breaks out of his face and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function twice(g, s, fn) {
    const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn);
    g.save(); g.translate(0, -190); R.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(0, 190); dyed('full', fn); g.restore();
  }
  function one(g, k, s) {
    const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return lay(g, L[k + 'Full']); if (f >= 1) return lay(g, L[k + 'Red']); lay(g, L[k]); if (f <= 0) return;
    const X = lerp(-430, 500, f); g.save(); g.beginPath(); g.moveTo(-600, -720); R.zag.forEach((z, i) => { const y = -480 + i * 51; g.lineTo(X + z, y); g.lineTo(X + z + 9, y + 51); }); g.lineTo(-600, 80); g.closePath(); g.clip(); lay(g, L[k + 'Red']); g.restore();
  }
  function classroom(g, t, s) {
    const q = moment(s, t), u = q.up, hp = s.hp === undefined ? 1 : s.hp, k = u > 0.5 ? 'stand' : 'sit';
    for (const [n, due] of [['stand', s.enraged > 0 || hp < 0.7], [k + 'Red', hp < 0.34], ['sitFull', hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); break; }       // a picture nobody needs yet is painted in a quiet moment before that, and one at a time
    twice(g, s, () => {
      if (u <= 0.02) one(g, 'sit', s); else if (u >= 0.98) one(g, 'stand', s);
      else { one(g, 'sit', s); g.save(); g.translate(0, -190); R.tear.clip(g, (x, y, o) => { const z = u * u * 6.4; o[0] = x * z; o[1] = y * z; }); g.translate(0, 190); one(g, 'stand', s); g.restore(); }
      if (u < 0.5) { at(g, 74 + q.x * 1.3, -76 + q.y, q.lean, 1, () => R.body.fill(g, C.ink)); at(g, 122 + q.hx * 1.3, q.hy + 2, q.turn * 1.1, 0.98, () => R.head.fill(g, C.ink)); lives(g, t, s); }
    });
  }
  /* who else is here at this hour. The turtle of 5B on the window sill (somebody has to feed it); under the tables two eyes that are only there when it is quiet; and the second hand, which has been trying to get past the eleven for three years */
  const SHY = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, dread: 1 };
  function lives(g, t, s) {
    const v = Stage.view, [cx, cy, cz] = clockAt(v), c = t % 1, a = TAU * (55 + (c < 0.16 ? Math.sin(c / 0.16 * Math.PI) * 0.9 : 0) - 0.5) / 60, out = 1 - R.shy(t, SHY[s.mood] ? 1 : 0); at(g, cx, cy, 0.03, cz, () => { D.clock.draw(g); line(g, [[-Math.sin(a) * 6, Math.cos(a) * 6, 2.6], [Math.sin(a) * 21, -Math.cos(a) * 21, 1.4]], C.ink); });
    const x = Math.max(v.l + 34, -352), y = aside(x, -31), b = t % 7.3; at(g, x, y, 0.05, 0.88, () => {
      const X = lerp(12, 31, out) + 2 * out * Math.sin(t * 0.7), Y = lerp(-9, -19, out) + Math.sin(t * 0.9) * out, look = clamp(Math.sin(t * 0.37) * 3, -1, 1), lid = b < 0.16 ? 0.15 : 1;
      for (const d of [-17, 14]) tube(g, [[d, -8, 10], [d + 2 * out, 0, 10]], C.skin, { w: [1.6, 3], ink: C.ink }); tube(g, [[10, -9, 11], [lerp(13, X, 0.6), lerp(-9, Y, 0.5) + 1, 10], [X, Y + 2, 11]], C.skin, { w: [1.8, 3.4], ink: C.ink }); dot(g, X + 1, Y + 0.6, 12.4, 10.6, C.ink); dot(g, X + 1, Y, 10, 8.4, C.skin);
      dot(g, X + 4 + look * 1.4, Y - 1.6, 2.7, 2.9 * lid, C.ink); line(g, [[X - 1, Y - 6, 1], [X + 4, Y - 6.4, 2.6], [X + 8, Y - 5.4, 1]], C.ink); line(g, [[X + 3, Y + 4, 0.8], [X + 7, Y + 4, 1.8], [X + 10, Y + 2.6, 0.8]], C.ink); D.shell.draw(g);
    });
    const e = (t + 3) % 11, hush = out > 0.9 ? smooth(4, 4.2, e) * (1 - smooth(9.4, 9.5, e)) * (e > 6.6 && e < 6.75 ? 0 : 1) : 0; if (hush > 0.1) { const X = v.r > 330 ? 318 : v.r - 30, Y = -74; for (const d of [-5, 5]) { dot(g, X + d, Y, 3, 3.3 * hush, C.pane); dot(g, X + d + (e > 7.6 ? -1 : 1), Y, 1.2, 2 * hush, C.ink); } }
  }
  /* ================================================================ THINGS */
  function buildThings() {
    seed(201000); D = { sprites: [], tilt: spring(150, 9), lift: spring(210, 11), fan: spring(90, 5.5) };
    /* kept twice, once out of every pot */
    const bake = (draw, box, o) => { const own = {}; for (const k of TONES) D.sprites.push(own[k] = Object.assign(F.sprite((g) => dyed(k, () => draw(g)), box, o), { pot: k })); return { draw: (g) => own[pot].draw(g) }; };
    // the same sweet the game pays in, wrapped
    D.candy = bake((g) => {
      g.rotate(-0.12); for (const d of [-1, 1]) { g.save(); g.scale(d, 1); form('15,0! 38,-18! 36,-3! 41,3! 38,18!', { w: [2.4, 4] }).draw(g, C.pale, C.ink); brush('21,-3,.6 28,-7,2 34,-10,.5', { rough: 0.2 }).fill(g, C.ink); brush('21,2,.6 28,6,2 35,10,.5', { rough: 0.2 }).fill(g, C.ink); g.restore(); }
      const b = form('-20,0 -11,-17 0,-20 12,-17 20,0 12,17 0,20 -11,17', { w: [2, 4.4], rough: 0.4 }); b.draw(g, C.pale, C.ink);
      b.within(g, () => { const f = blot('0,0! 6,-11 14,-19 22,-18! 12,-6', { rough: 0.3 }); for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); f.fill(g, C.red); g.restore(); } brush('19,-6,1 14,12,4 -2,20,1', { rough: 0.3 }).fill(g, C.ink); }); brush('-12,-6,.6 -8,-12,3 -1,-14,.6', { rough: 0.2 }).fill(g, C.pale);
    }, [-50, -36, 52, 38], { zoom: 1.2 });
    D.milk = bake((g) => {

      brush('-5,-60,12 -8,-100,12').fill(g, C.ink); brush('-5,-60,6.4 -7.8,-97,6.4').fill(g, C.pale); brush('-6.6,-80,6.4 -7.2,-88,6.4').fill(g, C.red);
      form('-26,-43! -18,-61! 20,-61! 28,-43! 27,2! -25,2!', { w: [2.4, 6], rough: 0.5 }).draw(g, C.pale, C.ink); blot('14,-62! 22,-62! 31,-43! 30,3! 17,3! 19,-43!', { rough: 0.5 }).fill(g, C.ink); feather('19,-43 17,-20 17,0', { n: 8, len: [3, 9], w: 4, dir: Math.PI, flat: 1 }).fill(g, C.ink);
      form('-19,-73! 20,-73! 21,-61! -18,-61!', { w: [2, 4], rough: 0.4 }).draw(g, C.pale, C.ink); brush('-26,-43,2 0,-42,3 28,-43,2.4', { rough: 0.3 }).fill(g, C.ink); for (const q of ['-26,-40! -12,-41 -8,-30 -16,-20 -27,-22!', '-9,-14 0,-22 11,-17 10,-6 -2,-4', '6,-42! 17,-42! 18,-31 9,-33']) blot(q, { rough: 0.5 }).fill(g, C.ink);      // from a cow
    }, [-34, -102, 46, 10], { zoom: 1.2 });
    // test papers. what else would hang from his desk
    D.sheet = ['F', 'F', 'F+', 'F', 'see me'].map((q, i) => bake((g) => {
      const f = form(['-21,-8! 20,-7! 23,47! -18,50!', '-20,-8! 21,-8! 19,50! -23,46!', '-21,-8! 21,-7! 22,49! 4,46 -22,50!', '-20,-8! 20,-8! 24,45! 12,51! -20,49!', '-21,-8! 21,-8! 21,48! -20,51!'][i], { w: [1.6, 4], rough: 0.5 }); f.draw(g, C.pale, C.ink);
      f.within(g, () => { blot('14,-10! 17,20 13,54! 40,54! 40,-10!', { rough: 1 }).fill(g, i % 2 ? C.ink : C.pale); hatch('-30,-10! 30,-10! 30,4! -30,1!', { a: -0.5, s: 3.6, w: 2, fray: 4 }).fill(g, C.ink); for (const y of [36, 43]) brush(`-15,${y},.8 0,${y + 0.6},1.8 12,${y},.6`, { rough: 0.3 }).fill(g, C.ink); });
      if (q.length > 2) { say(g, 'see', -2, 12, 17, -0.1, C.red); say(g, 'me', 1, 27, 17, -0.1, C.red); } else say(g, q, -3, 20, 25, -0.12, C.red, 'Thick');
    }, [-28, -12, 30, 56]));
    /* the front of his desk. The first time he was in fifth grade he wrote it in chalk */
    D.front = bake((g) => board(g, 424), [-216, -6, 218, SLAB.h + 10], { still: true, zoom: 1.2 }); D.side = bake((g) => board(g, 124), [-68, -6, 70, SLAB.h + 10], { still: true });
    D.clock = bake(clock, [-36, -36, 38, 38], { still: true, zoom: 1.2 });
    D.shell = bake((g) => {
      const f = form('-28,1! -32,-9 -25,-23 -9,-32 9,-32 25,-23 32,-9 28,1! 0,4', { w: [2.2, 4.4], shade: 0.9, rough: 0.4, step: 3 }); f.black(g, C.ink); f.inn.fill(g, C.shell); const c = C.ink;
      f.within(g, () => { all(['-34,-9,1 -8,-11,2.8 12,-11,2.8 34,-9,1', '-27,-21,1 0,-22.5,2.8 27,-21,1', '-13,-11,1.6 -13,2,2.6', '8,-11,1.6 8,2,2.6', '-3,-22,1.6 -2,-12,2.4', '16,-21,1.4 18,-12,2.4', '-20,-20,1.4 -22,-11,2'], brush, { rough: 0.3, step: 4 }).fill(g, c); blot('18,-44! 15,-28 23,-20 17,-10 24,8! 44,8! 44,-44!', { rough: 0.5 }).fill(g, C.ink); brush('-27,-12,.6 -18,-25,2.6 -2,-29,.6', { rough: 0.3 }).fill(g, C.pale); });
    }, [-38, -40, 40, 10], { still: true, zoom: 1.4 });
  }
  /* a board of that desk, w wide, its upper edge at 0: grain, the light along its edge, and what somebody has cut into it */
  function board(g, w) {
    const h = SLAB.h, a = -w / 2, b = w / 2, big = w > 200; cut([[a - 4, -4], [b + 5, -4], [b + 6, h + 6], [a - 4, h + 5]], { rough: 0.8 }).fill(g, C.ink); cut([[a, 0], [b, 0], [b, h], [a, h]], { rough: 1 }).fill(g, C.wood); const R0 = rnd(big ? 61 : 62);
    for (let i = 0, n = Math.round(w / 15); i < n; i++) { const x = a + w * (i + R0()) / n, y = 5 + (h - 7) * R0(), l = 14 + 40 * R0(); if (big && y > 7 && y < h - 7 && x > -96 && x < 140) continue; brush(`${Math.max(a, x - l)},${y},.3 ${x},${y + R0.range(-1, 1)},${R0.range(1, 2.4)} ${Math.min(b, x + l)},${y + 0.6},.3`, { rough: 0.8 }).fill(g, C.grain); }
    brush(`${a},0,2 ${a * 0.4},-0.6,4.6 ${b * 0.5},0,3.4 ${b},0,1.4`, { rough: 1, dry: 0.05 }).fill(g, C.rim); brush(`${a},${h},1 0,${h + 0.4},2 ${b},${h},.8`, { rough: 1, dry: 0.2 }).fill(g, C.grain);
    const teeth = blot(`${b - 24},-6! ${b - 38},${h * 0.3}! ${b - 27},${h * 0.5}! ${b - 42},${h * 0.8}! ${b - 30},${h + 8}! ${b + 10},${h + 8}! ${b + 10},-6!`, { rough: 1 }); teeth.fill(g, C.ink);
    if (big) { say(g, 'BRICK WAS HERE', 22, h * 0.56, 25, 0, C.carve, 'Thick'); for (const q of ['-70,9,.6 20,13,1.8 120,8,.6', '-90,24,.6 10,21,1.6 126,25,.6']) brush(q, { rough: 1 }).fill(g, C.wood); }
  }
  /* The desk: a slab with a boy in it. Local space: 0,0 is the middle of the table top. spin turns it round him like a hoop */
  const SLAB = { a: 212, b: 62, h: 32, pitch: 0.32 }, DESK = -88;
  function slab(spin) { const c = Math.cos(spin), d = Math.sin(spin); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => { const X = i * SLAB.a * c - j * SLAB.b * d, Z = i * SLAB.a * d + j * SLAB.b * c, k = 1 + Z * 0.0009; return [X * k, Z * SLAB.pitch, Z]; }); }
  const deskTop = (g, p) => poly(g, slab(p.spin).map(([x, y]) => [x + (x > 0 ? 6 : -4), y + (y > 0 ? 6 : -4)]), C.ink);        // what you would see of the top is in his shadow. The front of it is the desk
  function plank(g, t, p) {
    const q = slab(p.spin), h = SLAB.h;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], z = (a[2] + b[2]) / 2; if (z < 2) continue; const l = a[0] < b[0] ? a : b, r = l === a ? b : a, big = i % 2 === 0, w = (r[0] - l[0]) / (big ? 424 : 124); if (w < 0.03) continue;
      g.save(); g.transform(w, (r[1] - l[1]) / (big ? 424 : 124), 0, 1, (l[0] + r[0]) / 2, (l[1] + r[1]) / 2); (big ? D.front : D.side).draw(g); g.restore();
    }
  }
  /* they hang from it, and swing when it does. flare: round he goes, and out they fly */
  const PAGES = [-0.96, -0.72, -0.47, -0.24, 0.02, 0.27, 0.5, 0.73, 0.95];
  function papers(g, t, p, fan) { PAGES.forEach((u, i) => { const a = u * (0.3 + p.flare * 1) + fan * (0.7 + 0.5 * F.hash(i * 7)) + Math.sin(t * 1.6 + i * 0.9) * 0.025 + 0.05 * F.hash(i * 11); at(g, u * SLAB.a, SLAB.b * SLAB.pitch + SLAB.h - 2 - Math.abs(u) * 2, -a, 1, () => D.sheet[i * 3 % 5].draw(g), (1.04 + 0.1 * F.hash(i * 5)) * (1 + p.up * 0.18) * (1 - 0.3 * p.flare * (1 - Math.abs(u)))); }); }

  /* ================================================================ HANDS
     Bags of sand with somebody's handwriting on them. Every one is drawn round its own 0,0; the arm finds it. */
  const PEN = { w: [2.6, 7.6], shade: 1, ink: C.ink, blunt: 1.05 };
  function buildHands() {
    seed(202000); H = {};
    H.tray = form('-34,-4 -10,-13 26,-12 56,-3 70,18 62,46 34,60 0,54 -26,40 -40,18', { w: [2.6, 8], shade: 1.1, rough: 0.6 });
    seed(202003); H.fist = form('-68,-30 -52,-52 -18,-59 18,-59 52,-52 69,-32 78,4 70,40 42,57 0,61 -42,57 -70,38 -77,4', { w: [3.4, 9.5], shade: 1, rough: 0.8 });
    H.fistFe = merge(blot('90,-60! 66,-50! 66,-14 58,10 62,30 40,48 30,70! 100,80!', { rough: 0.9 }), feather('62,-46 66,-14 57,10 62,30 42,46 34,60', { n: 13, len: [7, 18], w: 7, dir: Math.PI + 0.3 }));
    H.grab = form('-58,-14 -63,-46 -48,-82 -16,-97 20,-97 50,-82 62,-46 57,-14', { w: [3.2, 9], shade: 0.9, rough: 0.7 });
    H.open = form('-44,8 -53,-30 -47,-72! -20,-86 18,-86 47,-70! 53,-34 45,8 20,20 -20,20', { w: [2.8, 8], shade: 0.9, rough: 0.7 });
    H.openFe = merge(blot('60,-90! 40,-72 44,-46 29,-24 36,-4 14,24! 70,40!', { rough: 0.8 }), feather('40,-74 44,-46 29,-24 36,-4 18,18', { n: 9, len: [7, 18], w: 6, dir: Math.PI + 0.3 }));
  }
  const nail = (g, x, y, a, w) => at(g, x, y, a, 1, () => { dot(g, 0, 0, w * 0.32, w * 0.4, C.ink); dot(g, 0, 0.4, w * 0.32 - 2.2, w * 0.4 - 2.4, C.pale); });
  /* palm up at his shoulder, like somebody who weighs something. 0,0 is where the candy lies. The little finger is the furthest away, the thumb is on your side */
  function tray(g, between) {
    const o = { ...PEN, w: [2.4, 7], shade: 1.1 }; for (const q of [[[6, 4, 24], [-34, -4, 26], [-58, -24, 20]], [[4, 10, 28], [-42, 6, 30], [-70, -14, 23]], [[2, 18, 31], [-46, 19, 32], [-78, 0, 24]]]) tube(g, q, C.skin, o);
    H.tray.black(g, C.ink); if (between) between(); H.tray.inn.fill(g, C.skin);
    limb(g, [[6, 30, 32], [-42, 34, 33], [-74, 18, 26]], { ...o, root: 40 });
  }
  /* the sweet by one end of its paper, between the tips of thumb and first finger. It is his left hand and we see the back of it: the thumb is behind, only its tip looks out next to the finger, and the other three
     are folded away from us. 0,0 is where the two tips meet, the arm comes from W. open 0..1: he lets go of it, the two stand apart and wait until it is back */
  function pluck(g, open, W, thing) {
    const D1 = F.hold.digit, S = SKIN(), o = open, q = { bare: 1, root: 15 };
    D1(g, [[40, 40, 26], [13 - 2 * o, 24 - 1 * o, 24], [-15 - 5 * o, 5 + 8 * o, 19]], S, { bare: 1, root: 0 });
    thing();
    tube(g, [[W[0], W[1], 40], [lerp(W[0], 38, 0.5), lerp(W[1], 34, 0.5), 58], [36, 30, 72]], C.skin, { w: [1.6, 5.4], ink: C.ink }); dot(g, W[0], W[1], 16, 11, C.skin);
    /* three fingers folded into the palm: nothing of them but their backs, one under the other. Then the first finger, straight on from its knuckle to the sweet: whoever bends it over the others has drawn a hook */
    D1(g, [[26, 62, 22], [10, 55, 23], [1, 50, 21]], S, q); D1(g, [[32, 48, 24], [12, 39, 25], [2, 33, 23]], S, q); D1(g, [[40, 33, 25], [20, 22, 26], [9, 17, 23.5]], S, q);
    D1(g, [[56, 22, 30], [34 + 1 * o, 5 - 7 * o, 25], [14 + 3 * o, -5 - 16 * o, 22], [-5 + 3 * o, -12 - 26 * o, 17.5]], S, { bare: 1, root: 17 });
  }
  function trayThumb(g) { limb(g, [[48, 22, 34], [20, 8, 33], [-8, 12, 26]], { ...PEN, w: [2.4, 7], shade: 1.2, blunt: 1.1, root: 34 }); nail(g, -11, 10, -1.45, 25); }
  /* a fist with its knuckles in your face. word: one letter each. kept: the sweet is in it. index 0..1 that finger stands up, thumb 0..1 it sticks out (turn the lot by a quarter and it is a thumbs up).
     A finger that stands up, and a thumb that sticks out, show us their inside: the letter and the nail are on the far side, on ours are the creases. The other three stay folded with their backs, and their letters, to us */
  function fist(g, word, o = {}) {
    const up = clamp(o.index || 0), out = clamp(o.thumb || 0); if (out > 0.02) tube(g, [[-44, 18, 42], [lerp(-62, -96, out), lerp(36, 8, out), 40], [lerp(-30, -132, out), lerp(48, 0, out), 33]], C.skin, PEN);
    H.fist.draw(g, C.skin, C.ink); H.fist.within(g, () => H.fistFe.fill(g, C.ink)); if (o.kept) at(g, 34, -6, -0.12, 1.3, () => D.candy.draw(g));        // the fingers lie over it, the paper comes out where a fist is open: beside the little finger
    if (out <= 0.02) { limb(g, [[-58, 14, 34], [-58, 44, 37], [-12, 50, 32]], { ...PEN, shade: 1.3 }); nail(g, -7, 49, 1.5, 31); }
    if (up > 0.02) dot(g, -44, 28, 24, 19, C.skin);       // without the first finger on it one would see how the thumb is made
    [[-47, 33], [-15.5, 35], [16, 34.5], [46, 30]].forEach(([x, w], i) => {
      const y = i === 3 ? 4 : i ? 0 : 2; if (!i && up > 0.02) { limb(g, [[x, 6, w], [x - 1, lerp(-30, -66, up), w * 1.02], [x + 1, lerp(-20, -108, up), w * 0.88]], { ...PEN, root: 34 }); if (up < 0.5) at(g, x, lerp(-13, -44, up), 0, 1, () => say(g, word[i], 0, 0, 26, 0, C.ink, 'Thick'), 1 - up * 2); if (up > 0.6) for (const [cy, r] of [[-28, 9], [-70, 8]]) line(g, [[x - r, cy + 1, 0.8], [x, cy + 3, 3], [x + r, cy, 0.8]], C.ink); return; }
      tube(g, [[x, -36 + y, w], [x, -8 + y, w * 1.06], [x, 20 + y, w * 0.98]], C.skin, { ...PEN, round: 1 }); say(g, word[i], x, -11 + y, 27, 0, C.ink, 'Thick');
    });
    if (out > 0.6) line(g, [[-104, -11, 0.8], [-101, 0, 3], [-103, 10, 0.8]], C.ink);
  }
  /* a raised hand, its inside to you. 0,0 is the wrist, the thumb is on the left. h: curl [4], spread, thumb angle */
  const ROOT = [[-35, -74, 28, 27, 23], [-12, -82, 30, 31, 25], [13, -80, 29, 29, 24], [36, -67, 24, 22, 19]];
  const WIDE = { curl: [0, 0, 0, 0.06], spread: 1.05, thumb: -1.05 }, SHUT = { curl: [1, 1, 1, 1], spread: 0, thumb: 0.6 };
  function paw(g, h, between, to) {
    const tip = ROOT.map(([x, y, w, a, b], i) => { const u = clamp(h.curl[i]), r = h.spread * (i - 1.45) * 0.2, c = Math.cos(u * 1.4), d = Math.cos(u * 3), dx = Math.sin(r), dy = -Math.cos(r), mx = x + dx * a * c, my = y + dy * a * c; return { x, y, w, u, dx, dy, mx, my, ex: mx + dx * b * d, ey: my + dy * b * d }; });
    H.open.black(g, C.ink); if (between) between(); H.open.inn.fill(g, C.skin); H.open.within(g, () => H.openFe.fill(g, C.ink));
    if (to) { const l = Math.hypot(to[0], to[1]) || 1, b = clamp((Math.abs(Math.atan2(to[0], to[1])) - 0.2) / 0.2); if (b > 0) tube(g, [[2, 0, 34 * b], [2 + to[0] / l * 42, 6 + to[1] / l * 42, 52 * b]], C.skin, { w: [0, 0] }); }          // a wrist that is bent far: the arm comes in at the side where the hand has its shade, and is grown on to it all the same
    line(g, [[-30, -46, 0.8], [-10, -40, 4], [0, -20, 4], [-6, 6, 0.8]], C.ink);
    for (const q of [tip[3], tip[2], tip[1], tip[0]]) { limb(g, [[q.x - q.dx * 10, q.y - q.dy * 10, q.w], [q.mx, q.my, q.w * 1.04], [q.ex, q.ey, q.w * 0.9]], { ...PEN, root: 30 }); if (q.u > 0.6) nail(g, q.ex, q.ey, Math.PI, q.w * 0.9); }
    const a = h.thumb, jx = -34 + Math.sin(a) * 34, jy = -22 - Math.cos(a) * 34; tube(g, [[-22, -8, 34], [jx, jy, 31], [jx + Math.sin(a + 0.2) * 27, jy - Math.cos(a + 0.2) * 27, 24]], C.skin, { ...PEN, root: 34 }); dot(g, -20, -6, 15, 14, C.skin);
  }
  /* four fingers over an edge, which is y 0. back 0..1: and the rest of the hand behind it */
  function hook(g, t, word, back, between) {
    if (back > 0.05) { H.grab.black(g, C.ink); if (between) between(); H.grab.inn.fill(g, C.skin); for (const [x, y] of [[-31, -40], [0, -45], [30, -40]]) line(g, [[x - 3, y - 26, 0.8], [x - 1, y - 10, 4.4], [x, y + 4, 0.8]], C.ink); }
    [[-46, 32], [-15.5, 34], [15.5, 33], [45, 29]].forEach(([x, w], i) => { const q = Math.sin(t * 23 + i * 1.3) * 0.6, l = i === 3 ? 15 : i ? 21 : 18; tube(g, [[x, -26, w], [x, -4 + q, w * 1.06], [x + 1, l - 4 + q, w * 0.94]], C.skin, { ...PEN, round: 1 }); if (word) say(g, word[i], x, -19 + q, 19, 0, C.ink, 'Thick'); nail(g, x + 1, l + 1 + q, 0, w); });
  }
  /* ================================================================ BRICK
     Sitting, his head hangs at scene HEAD; standing, at TALL. Head space: 0,0 is between his eyes.
       x y lean size   the wall      shrug [left, right] lifts a shoulder      slump 0..1 the wall comes down
       head [x, y] turn big    top bot [l, r] lids, ang their slant, pupil, wide      lead [x, y, weight]      cross 1 cross-eyed      wince [l, r]
       brow [[up, slant (+ angry)] x 2]      gloom 0..1 his own shadow comes down over his eyes
       mouth w l r top open skew    lip how far it sticks out    tooth, tongue, wrap 1 some paper sticks out, milk how long the drips are, slip the milk slides, cheek a candy in it (-1..1)
       k [scales, fist, open, hook]: what the right hand is; the largest wins      hand, wrist, hs size, elbow, bow; rel [head, desk]: what it goes up with when he stands
       back 1 the arm goes behind his head      over 1 it comes down over the page      index, thumb      toss 0..1      give 1 it is full of candy
       loose [x, y, turn, 1] a candy in the air
       page 1 the left hand is on your page, press 0..1 it digs in
       tilt rise of the desk, duck 1 he is behind it, crack seconds since it broke      sweat, tear, calm 1 it is over, and he is glad */
  const HEAD = [0, -193, 0.93], TALL = [0, -238, 1.03], SCALES = [1, 0, 0, 0], FIST = [0, 1, 0, 0], OPEN = [0, 0, 1, 0], HOOK = [0, 0, 0, 1];
  const SELF = {
    idle: {
      x: 0, y: 0, lean: 0, size: 1, shrug: [0, 0], slump: 0, head: [0, 0], turn: 0, big: 1, top: [0.36, 0.42], bot: [0, 0], ang: [0, 0], pupil: 0.42, wide: 0, lead: [0, 0, 0], cross: 0, wince: [0, 0], brow: [[0, 0], [0, 0]], gloom: 0,
      mouth: { w: 42, l: 2, r: -1, top: 0, open: 0, skew: 0 }, lip: 1, tooth: 0, tongue: 0, wrap: 0, milk: 1, slip: 0, cheek: 0,
      k: SCALES, hand: [184, -226], wrist: -0.06, hs: 0.92, elbow: [226, -110], bow: 8, rel: [1, 0], back: 0, over: 0, fingers: SHUT, index: 0, thumb: 0, give: 0, toss: 1, loose: [182, -230, 0, 0],
      page: 1, press: 0, tilt: 0, rise: 0, duck: 0, crack: 0, sweat: 0, tear: 0, calm: 0, acts: 1,
    },
    /* flicks it up, catches it with the paper on, shuts his eyes, and points at who it belongs to. Every other bite one eye looks whether you are still watching */
    smug: (mt, t, s) => {
      const E = clamp(s.enraged || 0), u = clamp((mt - 0.16) / 0.3), had = smooth(0.44, 0.56, mt), chew = had * Math.sin(t * 5.2), k = (mt + 0.4) % 3.1, spy = had * smooth(2, 2.12, k) * (1 - smooth(2.86, 2.98, k));
      return {
        x: -6, lean: -0.018, shrug: [0, 16], head: [-8, -7 + chew * 1.6], turn: lerp(-0.075, -0.13, had) + chew * 0.008, top: [lerp(0.3, 0.26, spy), lerp(0.3, 0, had)].map((v, i) => (i ? v : v * Math.max(1 - had, spy))), bot: [lerp(lerp(0.1, 0.96, had), 0.3, spy), lerp(0.1, 0.96, had)], brow: [[lerp(8, 15, had) + 5 * spy, -0.2], [lerp(14, 19, had), -0.28]], lead: [0, 0.3, 0.3],
        mouth: { w: lerp(45, 56, had), l: lerp(-9, -21, had), r: lerp(-17, -27, had), top: lerp(3, 9, had), open: mt < 0.46 && mt > 0.14 ? 20 : 8 + 4 * chew, skew: 0.12 }, lip: 0.85, tooth: had, wrap: had, cheek: had * (1.7 + 0.2 * chew),
        k: mt < 0.36 ? SCALES : FIST, hand: track(mt, [[0, [184, -226]], [0.1, [186, -208]], [0.17, [182, -250], true], [0.3, [188, -240]], [0.5, [210 + 10 * E, -150 - 18 * E]]]), hs: lerp(0.92, 0.8, smooth(0.3, 0.5, mt)), elbow: track(mt, [[0.17, [226, -110]], [0.5, [252, -44]]]), wrist: mt < 0.36 ? -0.06 : 0.1 - 0.04 * chew, bow: 14, thumb: smooth(0.4, 0.52, mt),
        loose: [lerp(172, 0, u), lerp(-262, -124, u) - Math.sin(u * Math.PI) * 88, u * 9, mt > 0.16 && u < 1 ? 1 : 0], toss: 0,
      };
    },
    /* it hurts. he scratches the flat bit */
    think: (mt, t) => { const q = Math.sin(t * 9) * (Math.sin(t * 1.7) > -0.2 ? 1 : 0); return {
      x: 4, head: [6, 2], turn: 0.06, top: [0.12, 0.26], ang: [0, 0.06], lead: [0.45, -0.95, 0.92], brow: [[13, -0.12], [-3, 0.1]], mouth: { w: 26, l: 3, r: 0, top: 1, open: 0, skew: 0.7 }, lip: 0.8, tongue: 0.9,
      k: FIST, hand: [150 + q * 4, -232 + Math.abs(q) * 3], wrist: -0.5 + q * 0.05, hs: 0.74, elbow: [236, -120], bow: 14, index: 1, shrug: [0, 14], toss: 0,
    }; },
    /* nobody has taken anything from him before */
    rattled: (mt, t) => { const j = Math.sin(t * 37) * 1.3; return {
      x: j, y: track(mt, [[0, 6], [0.05, 9], [0.12, -9], [0.24, -4]]), shrug: track(mt, [[0, [-8, -8]], [0.05, [-10, -10]], [0.13, [58, 44], true], [0.28, [48, 30]]]), head: track(mt, [[0, [0, 10]], [0.05, [0, 14]], [0.13, [0, -6], true], [0.28, [0, 6]]]), turn: -0.03, top: [-0.08, -0.08], wide: 1, pupil: 0.2, brow: [[21, -0.2], [24, -0.24]], mouth: { w: 19, l: 1, r: 1, top: -3, open: 13 + Math.sin(t * 29) * 1.5, skew: 0 }, lip: 0.85, milk: 1.5,
      k: OPEN, hand: [194 + j, -222], wrist: 0.12, hs: 0.84, elbow: [246, -110], fingers: WIDE, loose: [180 + 26 * mt, -262 - 330 * mt + 640 * mt * mt, mt * 11, mt < 1.1 ? 1 : 0], toss: 0,
      rise: track(mt, [[0, 34], [0.22, 0]]), sweat: 0.8, acts: 0,
    }; },
    /* he goes round, all of him, and it takes a while */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.5, 1.25, mt) * 0.55, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0;
      return {
        x: (-14 - 16 * b) * k + w * 1.5, y: -4, lean: (-0.05 - 0.07 * b) * k, shrug: [-14, 34], head: [(-14 - 20 * b) * k + w * 2, 12 * b], turn: (-0.14 - 0.2 * b) * k + w * 0.012, top: [0.2, -0.06], wince: [1, 0], pupil: 0.24, wide: 0.8 * b, brow: [[-8, 0.26], [20 + 8 * b, -0.3]], lead: [0.4 + 0.5 * Math.cos(t * 8), 0.5 * Math.sin(t * 8), 1],
        mouth: { w: 40, l: 14, r: -4, top: -4, open: 16 + 14 * b + w, skew: -0.4 }, lip: 0.7, tooth: 1, milk: 1.7, slip: -20 * b * k, cheek: 0,
        k: OPEN, hand: [186, -226 + 18 * b], wrist: 0.62 + w * 0.05, hs: 0.82, elbow: [246, -112], bow: 10, fingers: { curl: [0.1, 0.2, 0.28, 0.36], spread: 0.9, thumb: -0.95 }, toss: 0, press: 0.4, sweat: 0.6 * b, loose: [184 + 120 * mt, -262 - 420 * mt + 900 * mt * mt, mt * 13, mt < 0.95 ? 1 : 0], acts: 0,
      };
    },
    /* the smallest wall in the school, and he is behind it. Nose over the edge, a hand on either side: he was here */
    dread: (mt, t) => { const j = Math.sin(t * 36) * 1.2; return {
      x: j * 0.6, y: track(mt, [[0, -8], [0.07, -20], [0.17, 92], [0.27, 82]]), size: 0.98, shrug: [34, 34], head: [j * 0.5, 11], top: [-0.08, -0.08], wide: 1, pupil: 0.2, brow: [[23, -0.22], [26, -0.26]], mouth: { w: 24, l: 6, r: 6, top: 0, open: 4, skew: 0 }, milk: 1.3,
      k: mt < 0.09 ? OPEN : HOOK, fingers: WIDE, hand: mt < 0.09 ? [190, -190] : [122, -68], wrist: 0, hs: 0.86, elbow: [230, -120], rel: [0, 1], toss: 0, page: mt < 0.09 ? 1 : 0, duck: mt < 0.09 ? 0 : 1, rise: track(mt, [[0.06, 26], [0.2, 12]]), tilt: Math.sin(t * 34) * 0.007, loose: [190 + 40 * mt, -236 - 200 * mt + 900 * mt * mt, mt * 9, mt < 0.72 ? 1 : 0], sweat: 1, acts: 0,
    }; },
    windup: (mt, t) => { const j = Stage.calm ? 0 : smooth(0, 0.8, mt); return {
      x: -14, lean: -0.05, shrug: [0, 38], head: [-16, 14], turn: -0.05, big: 1.07, top: [0.36, 0.36], ang: [0.14, 0.14], pupil: 0.3, brow: [[-8, 0.16], [-8, 0.16]], gloom: 0.9, mouth: { w: 46, l: 5, r: 5, top: 0, open: 0, skew: 0 }, lip: 0.75, milk: 1.2,
      k: FIST, hand: track(mt, [[0, [184, -190]], [0.12, [190, -164]], [0.36, [158, -278]], [0.5, [160, -266]], [9, [160, -266]]]).map((v, i) => v + Math.sin(t * (45 - i * 6)) * 1.8 * j), wrist: 0.08, hs: 0.94, elbow: track(mt, [[0.1, [240, -92]], [0.36, [258, -164]]]), toss: 0, press: 1, tilt: -0.03, acts: 0,
    }; },
    /* it is the noise he does not like. see his eyes */
    /* across, the lower edge of his window is the table he hits: the fist comes down on it, or half of it would be cut off */
    attack: (mt, t) => { const v = Stage.view, far = v.side ? 1 : 0, u = far * Math.max(0, 27 - v.b); return {
      x: track(mt, [[0, -14], [0.2, 10], [0.3, -10, true], [1.1, 0]]), lean: track(mt, [[0, -0.05], [0.2, -0.09], [0.3, 0.085, true], [0.72, 0.06], [1.1, 0]]), shrug: track(mt, [[0, [0, 38]], [0.2, [-6, 58]], [0.3, [40, -22], true], [0.72, [30, -16]], [1.1, [0, 0]]]),
      head: track(mt, [[0, [-16, 14]], [0.2, [2, -8]], [0.3, [-14, 26], true], [0.72, [-10, 16]], [1.1, [0, 0]]]), turn: track(mt, [[0, -0.05], [0.2, 0.05], [0.3, -0.09, true], [1.1, 0]]), big: track(mt, [[0, 1.07], [0.2, 1], [0.3, 1.13, true], [0.72, 1.07], [1.1, 1]]),
      top: track(mt, [[0.22, [0.34, 0.34]], [0.3, [1, 1], true], [0.56, [1, 1]], [0.7, [0.3, 0.44]]]), bot: track(mt, [[0.22, [0, 0]], [0.3, [0.4, 0.4], true], [0.56, [0.4, 0.4]], [0.7, [0, 0]]]), brow: track(mt, [[0.2, [[-8, 0.16], [-8, 0.16]]], [0.3, [[-6, -0.1], [-6, -0.1]], true], [0.56, [[-4, -0.1], [-4, -0.1]]], [0.8, [[6, -0.08], [8, -0.1]]]]), gloom: track(mt, [[0.2, 0.9], [0.3, 0, true]]),
      mouth: { w: track(mt, [[0.2, 46], [0.3, 22, true], [1, 38]]), l: 3, r: 2, top: 0, open: track(mt, [[0.2, 0], [0.3, 7, true], [0.8, 2]]), skew: 0 }, lip: 0.8, milk: 1.4,
      k: mt < 0.94 ? FIST : SCALES, hand: track(mt, [[0, [160, -266]], [0.2, [188, -300]], [0.3, [84, -16 - u], true], [0.72, [86, -14 - u]], [1.12, [184, -226]]]), hs: track(mt, [[0, 0.94], [0.2, 0.9], [0.3, 1.36 - 0.2 * far, true], [0.72, 1.3 - 0.18 * far], [1.12, 0.92]]), wrist: track(mt, [[0.2, 0.16], [0.3, -0.05, true], [1.1, -0.06]]), elbow: track(mt, [[0, [266, -150]], [0.2, [278, -214]], [0.3, [210, -128], true], [0.72, [212, -124]], [1.12, [226, -110]]]), rel: track(mt, [[0.2, [1, 0]], [0.3, [0, 0], true], [0.72, [0, 0]], [1.1, [1, 0]]]), over: mt > 0.255 && mt < 0.86 ? 1 : 0, toss: 0,
      press: track(mt, [[0.27, 1], [0.8, 0]]), rise: track(mt, [[0.29, 0], [0.31, 40, true], [0.42, 0]]), acts: 0,
    }; },
    /* Shh */
    roar: (mt, t) => { const k = smooth(0.08, 0.36, mt), j = Stage.calm ? 0 : 1; return {
      y: 4, size: 1.07, shrug: [34, 34], head: [Math.sin(t * 51) * 1.6 * j, track(mt, [[0, -8], [0.1, -15], [0.32, 26], [0.44, 22]])], big: 1 + 0.17 * k, top: [0.3, 0.34], ang: [0.08, 0.08], pupil: 0.3, lead: [0, 0.2, 1], brow: [[-3, 0.08], [6, 0]], gloom: 0.62, mouth: { w: 15, l: 0, r: 0, top: -4, open: 6 + Math.sin(t * 24) * 1.6, skew: 0 }, lip: 0.9, milk: 1.4,
      k: FIST, hand: [38, -20 + (1 - k) * 60], wrist: 0.02, hs: 0.82, elbow: [214, -10], bow: 20, index: 1, toss: 0, press: 1, rise: 8 + 4 * Math.sin(t * 31) * j, tilt: 0.012 * Math.sin(t * 27) * j, acts: 0,
    }; },
    /* the desk gives in before he does. then he sits on the floor and can breathe */
    dying: (mt, t) => {
      const fall = track(mt, [[0.56, 0], [0.74, 66], [0.82, 56], [0.9, 64]]), out = smooth(0.95, 1.9, mt), glad = smooth(1.5, 2.2, mt), br = Math.sin(t * 1.5);
      return {
        x: 0, y: fall - 6 * (1 - smooth(0, 0.3, mt)), slump: out * (0.86 + 0.08 * br), shrug: [lerp(30, 0, smooth(0.1, 0.5, mt)), lerp(30, 0, smooth(0.1, 0.5, mt))], head: [0, -8 * (1 - smooth(0, 0.3, mt)) + out * 8 - glad * 2 * br], turn: lerp(-0.08, 0, smooth(0, 0.3, mt)) + glad * 0.07,
        top: track(mt, [[0.1, [-0.08, -0.08]], [0.92, [-0.05, -0.05]], [1.2, [1, 1]], [1.62, [1, 1]], [1.85, [0.34, 0.38]]]), bot: [0.3 * glad, 0.34 * glad], wide: 1 - smooth(0.9, 1.1, mt), pupil: lerp(0.22, 0.46, out), lead: [0, 0.3 + 0.2 * glad, 0.8], brow: [[lerp(18, 10, out), -0.2], [lerp(20, 13, out), -0.24]],
        mouth: { w: track(mt, [[0.9, 24], [1.1, 17], [1.6, 20], [2.1, 50]]), l: lerp(4, -17, glad), r: lerp(4, -22, glad), top: lerp(0, 5, glad), open: track(mt, [[0.5, 3], [0.62, 16], [0.9, 8], [1.15, 14], [1.55, 9], [2.1, 17]]), skew: 0 }, lip: 0.85, tooth: glad, milk: 1.2,
        k: mt < 0.9 ? OPEN : SCALES, hand: track(mt, [[0, [190, -160]], [0.56, [190, -160]], [0.74, [206, -210]], [0.88, [190, 60]], [1.1, [176, 60]], [1.45, [158, -96], true]]), hs: 0.94, elbow: track(mt, [[0.56, [252, -70]], [0.74, [256, -140]], [0.9, [240, 40]], [1.45, [232, -8]]]), wrist: mt < 0.9 ? 0.1 : 0, fingers: WIDE, toss: 0, rel: [0, 0],
        give: smooth(1.35, 1.75, mt), crack: Math.max(0, mt - 0.55), sweat: 0, tear: glad, calm: smooth(0.62, 1.1, mt), acts: 0,
      };
    },
    /* somebody has crossed him out. he is trying to see what it says */
    crossed: (mt, t) => { const q = track(mt, [[0, [0, 0, 0]], [0.06, [30, 20, 0.17], true], [0.16, [10, 8, 0.05]], [0.24, [13, 10, 0.07]]]), lipQ = mt > 0.9 ? Math.sin(t * 27) * 0.8 : 0; return {
      x: q[0] * 0.5, lean: q[2] * 0.7, shrug: [40, -6], head: [q[0], q[1]], turn: q[2], top: [0.04, 0.06], pupil: 0.34, wide: 0.5, cross: 1, brow: [[14, -0.24], [2, 0.14]], mouth: { w: 30, l: 9, r: 9, top: 0, open: 0, skew: 0 }, lip: 1.5 + lipQ * 0.05, milk: 1.3,
      k: FIST, hand: [168, -134], wrist: -1.05, hs: 0.72, elbow: [240, -40], index: 1, toss: 0, rise: track(mt, [[0, 18], [0.16, 0]]), acts: 0,
    }; },
  };
  /* on his feet: what changes on top of that */
  const LOUD = {
    idle: { k: FIST, hand: [166, -82], wrist: -0.03, hs: 0.8, elbow: [240, -160], bow: 26, rel: [0, 1], toss: 0, top: [0.24, 0.27], ang: [0.1, 0.1], brow: [[-4, 0.13], [-4, 0.13]], gloom: 1.1, milk: 2, pupil: 0.3, mouth: { w: 44, l: 4, r: 3, top: 0, open: 0, skew: 0 } },
    smug: { gloom: 1.02, milk: 2 }, think: { gloom: 0.96, milk: 1.8 }, rattled: { gloom: 0.98, milk: 2.2 }, hurt: { gloom: 0.72, milk: 2.4 }, dread: { gloom: 0.9 }, windup: { gloom: 1.12, milk: 2.1 }, attack: { gloom: 1, milk: 2.1 }, roar: { gloom: 1.06, milk: 2.3 }, crossed: { gloom: 0.9, milk: 2 }, dying: { gloom: 0, milk: 1.2 },
  };
  const SPEED = { idle: 0.52, hurt: 0.05, dread: 0.1, attack: 0.08, rattled: 0.13, windup: 0.42, roar: 0.26, smug: 0.3, think: 0.4, dying: 0.07, crossed: 0.03 };
  /* three things on one line: with somebody sweating on the page he looks, then he stops playing, then he holds on to the furniture */
  function nervous(p, l, t) {
    const a = smooth(0.1, 0.34, l), b = smooth(0.42, 0.66, l), c = smooth(0.72, 1, l), j = Math.sin(t * 31) * c;
    if (a > 0) p = mix(p, { lead: [-0.06, 0.9, 0.95], toss: 0, acts: 0 }, a);
    if (b > 0) p = mix(p, { top: [0.2, 0.24], pupil: 0.34, brow: [[9, -0.1], [12, -0.13]], mouth: { w: 37, l: 3, r: 3, top: 0, open: 0, skew: 0 }, lip: 0.8, k: FIST, hand: [186, -222], wrist: 0.02, hs: 0.68, elbow: [236, -112], bow: 10, rel: [1, 0], back: 0, index: 0, cheek: 0, tongue: 0, sweat: 0.7, turn: 0, head: [2, 0] }, b);
    if (c > 0) p = mix(p, { x: 14, lean: 0.04, size: 0.98, shrug: [14, 30], head: [24 + j, -6], turn: 0.1, wide: 0.8, top: [0.02, 0.04], pupil: 0.27, brow: [[18, -0.2], [21, -0.24]], k: HOOK, hand: [172, -68], wrist: 0, hs: 0.86, elbow: [256, -150], rel: [0, 1], sweat: 1, press: 0.6, tilt: -0.028 + j * 0.003, rise: 9 }, c);
    return p;
  }
  /* what he does when nobody does anything. 18.6 seconds: he weighs it, he looks at it, he leans over you until the lamp is behind him,
     he weighs it again, he licks his lip (it is not coming off), he breathes in, and the desk has something to say about that */
  function acts(t) {
    const k = (((t + 1.4) % 18.6) + 18.6) % 18.6, o = { h: 0, dip: 0, peer: 0, loom: 0, lick: 0, heave: 0, thud: 0, spin: 0 }, g = 980;
    for (const [a, h] of [[0.3, 26], [1.5, 32], [2.8, 24], [10.9, 30], [12.1, 26], [13.2, 74]]) {
      const v = Math.sqrt(2 * g * h), T1 = 2 * v / g, u = k - a; if (u < -0.24 || u > T1 + 0.6) continue;
      if (u < 0) o.dip = 10 * Math.sin((u + 0.24) / 0.24 * Math.PI * 0.5); else if (u < T1) { o.h = v * u - g * u * u / 2; o.dip = u < 0.1 ? lerp(10, -9, u / 0.1) : lerp(-9, 0, clamp((u - 0.1) / 0.16)); o.spin = h > 60 ? u / T1 * TAU : Math.sin(u / T1 * Math.PI) * 0.6; } else o.dip = 13 * Math.exp(-(u - T1) * 8) * Math.cos((u - T1) * 15) + 0;
    }
    o.peer = smooth(4.2, 4.7, k) * (1 - smooth(6, 6.4, k)); o.loom = smooth(6.6, 8, k) * (1 - smooth(9.7, 10.2, k)); o.lick = clamp((k - 14.7) / 1.15); if (o.lick >= 1) o.lick = 0;
    o.heave = smooth(16, 17.6, k) * (1 - smooth(17.78, 17.86, k)); o.thud = k > 17.84 ? Math.exp(-(k - 17.84) * 7) : 0;
    return o;
  }
  function follow(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; if (v === null || dt < 0 || dt > 0.4) return (v = to); return (v += (to - v) * (1 - Math.exp(-dt * rate))); }; }

  // ---- the wall
  const WALL = '-204,-232 -197,-252 -166,-260! 166,-260! 197,-252 204,-232! 208,-150 203,-106! 176,-91 80,-85 0,-83 -80,-85 -176,-91 -203,-106! -208,-150', WAIST = -84, COURSE = 37, TOP = -262;
  /* the joints between the bricks: straight courses, pulled by hand, thick in the middle and thin where the brush was set down */
  function masonry(x0, x1, y0, rows, h, w, sd) {
    const Q = rnd(sd), out = [];
    for (let r = 0; r <= rows; r++) {
      const y = y0 + r * h; let x = x0;
      while (x < x1) { const e = Math.min(x1, x + w * Q.range(1.2, 2.6)); out.push(brush(`${x},${y + Q.range(-1, 1)},${Q.range(1, 2.6)} ${(x + e) / 2},${y + Q.range(-1.4, 1.4)},${Q.range(3.6, 5.4)} ${e},${y + Q.range(-1, 1)},${Q.range(1, 2.6)}`, { rough: 0.7, step: 12 })); if (e >= x1) break; x = e - 3; }
      if (r < rows) for (let c = x0 + (r % 2 ? w / 2 : 0); c < x1; c += w) out.push(brush(`${c + Q.range(-3, 3)},${y},${Q.range(2.4, 4)} ${c + Q.range(-2, 2)},${y + h * 0.5},${Q.range(3.4, 5)} ${c + Q.range(-3, 3)},${y + h},${Q.range(2, 3.6)}`, { rough: 0.6, step: 10 }));
    }
    return merge(...out);
  }
  function buildBrick() {
    seed(203000); B = { pose: steady(SELF, SPEED), look: F.gaze(300), sx: spring(230, 19), sl: spring(190, 15), sh: [spring(260, 20), spring(260, 20)], ax: spring(430, 34), ay: spring(270, 23), ex: spring(300, 25), ey: spring(230, 21), jowl: spring(150, 9), now: null, sweet: { none: false, had: true, t: null, m: null, mt: 0 }, rest: follow(9), spin: { x: 0, v: 0, t: 0, m: null, mt: 0 } };
    const two = { idle: mix(SELF.idle, LOUD.idle, 1) }; for (const m in SELF) if (m !== 'idle') { const f = SELF[m]; two[m] = (mt, t, s) => Object.assign({}, f(mt, t, s), LOUD[m]); } B.tall = steady(two, { ...SPEED });
    B.wall = form(WALL, { w: [4, 10], shade: 0.9, rough: 1.1, step: 7 });
    B.mortar = masonry(-369, 370, TOP - COURSE * 6, 13, COURSE, 82, 31);
    // the light along his other shoulder: without it he would end where the dark begins
    B.edge = all(['118,-259,.8 166,-256,4 196,-244,4.6 202,-214,2.4', '203,-226,.8 205,-190,3 202,-150,2.6 200,-120,.6', '-198,-224,.6 -194,-246,2.6 -160,-256,3 -100,-257,.6'], brush, { rough: 0.9, dry: 0.1 });
    B.wide = Math.min(369, Math.max(296, Stage.view.r + 62)); B.bolt = cel(D.sprites, [0, 1], weave, [-B.wide, -487, B.wide, 0], 1);
    // head space: 0,0 is between his eyes
    B.head = form('-98,-84! 98,-84! 105,-34 109,14 115,58 113,93 97,117 60,127 0,131 -60,127 -97,117 -113,93 -115,58 -109,14 -105,-34', { w: [2.8, 8.6], shade: 0.8, rough: 0.8 });
    // the dark half of his face, and how it is combed into the light one
    B.dark = blot('32,-94! 54,-62 31,-44 41,-26! 24,-14 11,2 17,17! 24,31 47,36 59,46! 70,57 77,72 72,88! 77,102 62,114 56,140! 150,140! 150,-94!', { rough: 0.9 }); B.darkFe = feather('36,-88 54,-62 31,-44 40,-26 24,-14 11,2 17,17 24,31 47,37 59,46 70,57 77,72 72,88 77,102 62,114 57,134', { n: 40, len: [8, 26], w: 7, dir: Math.PI + 0.15 });
    B.comb = hatch('46,64! 70,60! 76,76! 72,90! 74,108! 44,118! 30,112! 52,88!', { a: -0.35, s: 6.4, w: 2, fray: 16 });
    B.cheek = all(['111,22,.6 115,46,7 114,74,9 104,100,6.6 84,118,.8', '104,-20,.6 107,-2,4 109,10,.6'], brush, { rough: 0.6 });
    B.sides = merge(...[-1, 1].map((d) => { const f = (s) => s.split(' ').map((q) => { const [x, y] = q.replace('!', '').split(','); return `${d * x},${y}${q.endsWith('!') ? '!' : ''}`; }).join(' '); return merge(blot(f('130,-60! 98,0 95,26 104,48! 98,62 97,86 86,112! 74,140! 150,140! 150,-60!'), { rough: 0.8 }), brush(f('88,44,.8 82,64,5 86,84,.8'), { rough: 0.5 }), hatch(f('104,20! 70,34! 78,60! 64,92! 74,126! 104,126!'), { a: d > 0 ? 0.25 : -0.25, s: 6.6, w: 2, fray: 20 })); }));
    B.gloom = blot('-160,-190! 160,-190! 160,10! 118,8 84,13 58,18 34,12! 22,2 0,-4 -20,2! -34,13 -58,19 -84,14 -118,9 -160,12!', { rough: 1.1 }); B.gloomFe = merge(feather('-112,6 -84,11 -58,16 -34,10', { n: 11, len: [6, 17], w: 6, dir: Math.PI / 2, flat: 1 }), feather('112,6 84,11 58,16 34,10', { n: 11, len: [6, 17], w: 6, dir: Math.PI / 2, flat: 1 }));
    B.hair = form('-97,-30! -102,-70 -104,-127! -60,-131 0,-130 60,-132 104,-128! 102,-70 97,-30! 89,-42 86,-64! 62,-74 30,-68 0,-72 -30,-67 -62,-73 -84,-62! -89,-42', { w: [2.8, 8.4], rough: 0.6, step: 5 }); B.hairSh = blot('34,-150! 50,-124 38,-100 56,-80 46,-60! 140,-10! 140,-150!', { rough: 0.8 });
    // mown, not cut. In colour the strokes are ink; in ink they are the light on it: long where the lamp is, and only the tips of it on the far side
    const hairs = []; for (let i = 0; i < 27; i++) { const x = -99 + i * 7.4; hairs.push(`${x},${-131 + F.hash(i) * 2},3.6 ${x + 2},${-113 + F.hash(i * 3) * 7},.5`); } for (let i = 0; i < 12; i++) hairs.push(`${-88 + i * 13},${-79 + F.hash(i * 7) * 4},.4 ${-87 + i * 13},${-93},2.8 ${-86 + i * 13},${-105 + F.hash(i * 5) * 6},.4`);
    const shine = []; for (let i = 0; i < 31; i++) { const x = -100 + i * 6.6, k = 1 - i / 30, l = 7 + 46 * k * k * (0.55 + 0.45 * Math.abs(F.hash(i * 9 + 1))); if (i > 17 && i % 3 === 1) continue; shine.push(`${x},${-130 + F.hash(i) * 2},${1.8 + 1.5 * k} ${x + 1},${-130 + l * 0.5},${1.6 + 1.2 * k} ${x + 2 + F.hash(i * 3)},${-130 + l},.4`); } for (let i = 0; i < 8; i++) shine.push(`${-96 + i * 11},${-50 - i * 2.4 + F.hash(i * 7) * 3 - (i ? 14 : 0)},.4 ${-96 + i * 11},${-66 - (i ? 14 : 0)},${2.4 - i * 0.2} ${-95 + i * 11},${-82 - (i ? 8 : 0)},.4`);
    const round = []; for (const d of [-1, 1]) for (let i = 0; i < 16; i++) { const k = 1 - i / 16, x = d * (101 - i * 6.4); if (F.hash(i * 5 + d) > -0.3) round.push(`${x},${-131},${2 + k} ${x - d},${-131 + 22 * k},${1.4 + 1.6 * k} ${x - d * 2},${-131 + 20 + 40 * k * Math.abs(F.hash(i * 3 + d))},.4`); round.push(`${x * 0.86},${-62 - (i < 1 ? -14 : 10)},.4 ${x * 0.86},${-76 - 4 * k},${1.6 + 1.2 * k} ${x * 0.85},${-88 - 16 * k * Math.abs(F.hash(i * 7 + d))},.4`); }
    B.hairLn = { full: all(hairs, brush, { rough: 0.3 }), bare: all(shine, brush, { rough: 0.5 }), round: all(round, brush, { rough: 0.5 }) };
    B.under = merge(blot('-84,-66! -62,-76 -30,-70 0,-75 30,-71 50,-76! 46,-64 28,-61 0,-65 -28,-59 -60,-65 -80,-52! -86,-40', { rough: 0.5 }), feather('-82,-60 -62,-67 -30,-61 0,-66 40,-63', { n: 18, len: [5, 15], w: 5, dir: Math.PI / 2, flat: 1 }));
    B.ear = form('0,-8 12,-20 28,-15 32,8 20,26 2,28', { w: [2.4, 6.5], rough: 0.5 }); B.earLn = brush('10,-6,.8 22,-3,4.6 16,14,1', { rough: 0.3 });
    B.brow = blot('-28,-9! -9,-10.5! 8,-10! 28,-9! 29,9! 6,10.4 -28,9.6!', { rough: 0.8 }); B.browLn = { full: all(['-24,-4,.6 -6,-5,2 14,-4,.6', '-16,4,.6 4,3,2 22,4,.6'], brush, { rough: 0.5 }), bare: all(['-27,-7,1 -4,-9,3.4 26,-7.4,1.2', '-25,0,.8 2,-1.4,2.4 25,0,.8', '-26,7.6,1 2,8,3.2 27,7,1'], brush, { rough: 0.7, dry: 0.1 }) };
    B.nose = form('-17,30 -19,20 -11,11 0,8 11,11 19,20 17,30 8,35 -8,35', { w: [1.8, 6.4], shade: 0.8, rough: 0.4 });
    B.freckles = all([[-72, 37], [-57, 47], [-73, 55], [-54, 34], [-87, 45]].map(([x, y]) => `${x - 3.3},${y} ${x},${y - 3} ${x + 3.3},${y} ${x},${y + 3}`), blot, { rough: 0.3 });
  }

  /* everything about this moment in one bag: the pose, what he does by himself, and what the springs make of it. Worked out once a frame, for the face and for the hand */
  function moment(s, t) {
    const key = [t, s.mood, s.moodT, s.enraged, s.hurt, s.load].join(); if (B.now && B.now.key === key) return B.now;
    const E = clamp(s.enraged || 0), calm = s.calm ? 0 : 1; let p = B.pose(s, t); const wide = E > 0 ? B.tall(s, t) : null; if (wide) p = mix(p, wide, smooth(0, 1, E));
    const nerve = clamp(s.load || 0); if (nerve > 0.1 && (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think')) p = nervous(p, nerve, t);
    const up = smooth(0, 1, E) * (1 - p.calm), idle = B.rest(t, s.mood === 'idle' ? p.acts : 0) * (1 - clamp(s.talk || 0) * 0.5), a = idle > 0.02 ? acts(t) : acts(0), q = { key, p, up, idle, E };
    const w = (v) => v * idle, loom = w(a.loom) * calm, heave = w(a.heave) * calm, br = Math.sin(t * 1.15), late = Math.sin(t * 1.15 - 0.7), blow = s.hurt * s.hurt, buzz = noise1(t * 40, 6) * 11 * blow * calm;
    // weight goes from one side to the other, seldom, and then it stays there
    const side = lerp(-1, 1, smooth(-0.25, 0.25, Math.sin(t * 0.41) + 0.5 * Math.sin(t * 0.17 + 1)));
    q.a = a; q.mt = s.moodT; q.loom = loom; q.br = br; q.blow = blow; q.toss = p.toss * (s.calm ? 0.4 : 1) * idle;
    const now = s.mood === 'attack' || s.mood === 'hurt' ? 14 : s.mood === 'crossed' || s.mood === 'dying' || s.mood === 'dread' ? 4 : 1;
    q.x = B.sx(t, p.x, key, 0, now) + buzz + side * 2.4 * idle; q.y = p.y - 7 * blow; q.lean = B.sl(t, p.lean, key, 0, now) + side * 0.007 * idle; q.size = p.size * (1 + br * 0.006 + heave * 0.03 + loom * 0.03); q.shrug = p.shrug.map((v, i) => B.sh[i](t, v, key, 0, now) + heave * 22 + br * 1.4); q.slump = p.slump; q.puff = br * 0.5 + heave * 2.4;
    const H0 = HEAD.map((v, i) => lerp(v, TALL[i], up)), Z = H0[2] / HEAD[2]; q.hz = H0[2] * p.big * (1 + loom * 0.13 - blow * 0.04); q.hx = H0[0] + p.x * 0.9 + buzz + p.head[0] * Z + side * 1.6 * idle; q.hy = H0[1] + q.y + p.head[1] * Z + late * -1.8 - heave * 9 + loom * 17 + w(a.thud) * 7 - (s.beat || 0) * 2.4; q.turn = p.turn + side * 0.012 * idle + w(a.peer) * 0.05 + loom * -0.035 + 0.01 * Math.sin(t * 0.7) * idle; q.gloom = Math.max(p.gloom, loom * 0.92);
    // the desk: one spring for how high, one for how crooked, one for everything that hangs from it
    q.rise = D.lift(t, p.rise + br * 1.6 + heave * 16 - w(a.thud) * 5 + up * 34, key); q.tilt = D.tilt(t, p.tilt + side * 0.011 * idle - 0.004 + heave * 0.012 + blow * 0.05, key); q.hop = Math.max(0, p.rise - 10) / 30; q.fan = D.fan(t, clamp(q.lean * 1.6 + q.tilt * 2, -0.4, 0.4), key);
    // the hoop: every blow pushes it on
    const S = B.spin; { let dt = t - S.t; const fresh = s.mood === 'hurt' && (S.m !== 'hurt' || s.moodT < S.mt); S.t = t; S.m = s.mood; S.mt = s.moodT;
      if (dt <= 0 || dt > 0.4) { S.v = 0; S.x = s.mood === 'hurt' && s.moodT < 1.2 ? -TAU * outCubic((s.moodT + 0.02) / 1.2) : 0; if (dt === 0 && s.mood === 'hurt') S.v = -9 * (1 - clamp(s.moodT)); }
      else { if (fresh) S.v = Math.max(-26, S.v - 6 - 9 * s.hurt); S.x += S.v * dt; S.v *= Math.exp(-dt * 2.1); if (Math.abs(S.v) < 4.5) { const home = Math.round((S.x + S.v * 0.12) / TAU) * TAU; S.v += (home - S.x) * 60 * dt; S.v *= Math.exp(-dt * 7); } if (Math.abs(S.x) > 60) S.x %= TAU; } }
    q.spin = s.calm ? 0 : S.x; q.flare = s.calm ? 0 : clamp(Math.abs(S.v) / 10 - 0.1);
    // The candy is his: what he does not eat or drop he keeps in his fist, and the paper sticks out of it. When it is gone, his hand goes down behind the page and comes up with the next one
    const Y = B.sweet, lost = s.mood === 'smug' || s.mood === 'rattled' || s.mood === 'hurt' || s.mood === 'dread'; if (lost) { if (s.mood !== Y.m || s.moodT < Y.mt) Y.had = !Y.none; Y.none = true; } Y.m = s.mood; Y.mt = s.moodT;
    if (!Y.none || s.mood !== 'idle' || nerve > 0.4) Y.t = null; else { if (Y.t === null) Y.t = t; const u = t - Y.t; if (E > 0.5 || s.calm || u < 0 || u > 0.34) Y.none = false; else p = q.p = mix(p, { k: SCALES, hand: [206, 84], elbow: [246, 40] }, 1); }
    q.kept = !Y.none; q.candy = !Y.none || s.mood === 'smug' || (lost && Y.had); q.loose = p.loose[3] > 0.5 && (s.mood === 'smug' || Y.had);
    // the right hand, wherever it is
    const place = ([x, y]) => [lerp(x, x * 1.08, up * p.rel[0]) + q.x * 0.6, lerp(y, TALL[1] + (y - HEAD[1]) * 1.1, up * p.rel[0]) - q.rise * p.rel[1] + q.y * 0.5 * (1 - p.rel[1]) + late * -1.6 * p.rel[0]], kinds = p.k; let kind = 0; for (let i = 1; i < 4; i++) if (kinds[i] > kinds[kind]) kind = i;
    q.kind = kind; { const h = place(p.hand), e = place(p.elbow); if (kind === 1 || kind === 2) { const [up, out] = kind === 1 ? [72, 54] : [150, 60], k = F.within(h[0], out * p.hs * 1.1); h[0] -= k; e[0] -= k; h[1] += F.below(h[1], up * p.hs * 1.1); }          // a fist or five fingers in the air are to be read and counted, however tall he is
     q.hand = [B.ax(t, h[0], key, 0, now), B.ay(t, h[1], key, 0, now)]; q.elbow = [B.ex(t, e[0], key, 0, now), B.ey(t, e[1], key, 0, now)]; } q.sag = clamp((B.jowl(t, q.hx, key) - q.hx) * 0.5, -13, 13); if (kind === 0) q.hand[1] += a.dip * q.toss;
    const see = B.look(s, t, q.hx, q.hy), peer = w(a.peer); q.eye = { x: lerp(lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, loom), 0.95, peer), y: lerp(lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.34, loom), -0.32, peer) }; q.peer = peer; q.lick = idle > 0.6 ? a.lick : 0;
    return (B.now = q);
  }
  /* the wall gives, a little: shoulders go up, or everything comes down */
  const give = (q) => { const u = q.up, sl = q.slump, [a, b] = q.shrug, pf = q.puff * 0.006; return (x, y, o) => {
    const h = clamp((WAIST - y) / 178), e = Math.min(1.02, Math.abs(x) / 204), k = e * e * Math.sqrt(e); o[0] = x * (1 + pf * h * (1 - h * 0.4) - sl * 0.07 * h * h + u * 0.03 * h * (1 - k));
    o[1] = y + h * h * (k * (u * 96 + sl * 74) - (1 - k) * u * 30 + (1 - k) * sl * 10 - (x < 0 ? a : b) * smooth(46, 150, Math.abs(x))); }; };
  /* the bricks do not bend. A cloth like that is printed flat, and it runs on over his arms */
  const plan = (g, q, fn) => at(g, q.x, WAIST + q.y - q.up * 34, q.lean, q.size * (1 + 0.16 * q.up), () => { g.translate(0, -WAIST); fn(); });
  /* Brick by brick from the light into the dark: whole ones, ones with more and more ink over them, and in the end only the edge of one here and there. The shadow comes down him the way a wall comes down. When he has got up the lamp is
     behind him, and all of it is dark but the joints */
  const DARK = [[-188, 172], [-151, 128], [-114, 86], [-77, 45], [0, 30]], dusk = (x, y) => { for (const [to, e] of DARK) if (y < to) return e - x; return 20 - x; };
  function weave(g, tall) {
    seed(203300 + tall); g.fillStyle = C.ink; g.fillRect(-B.wide, -487, 2 * B.wide, 487); const bare = pot === 'bare';
    const clay = [], ink = [], thin = [], dull = []; for (let r = 0; r < 13; r++) for (let c = -1; c < 11; c++) {
      const x = -410 + 82 * c + (r % 2 ? 0 : 41) + 41, y = TOP - COURSE * 6 + r * COURSE, a = x + 3.4, b = x + 78.6, h0 = y + 3.4, h1 = y + 33.6, n = r * 17 + c * 5, u = F.hash(n), box = `${a},${h0 + u}! ${b},${h0}! ${b - 1},${h1}! ${a + 1},${h1 - u}!`; if (b < -B.wide || a > B.wide) continue;
      if (tall) { if (n % 7 === 3 || n % 11 === 5) dull.push(blot(box, { rough: 1.2 })); if (n % 3 === 1) thin.push(hatch(box, { a: -0.9, s: 9, w: 1.3, fray: 10 })); continue; }
      if (r === 6 && c === 4) continue;      // one is missing. He says he did not eat it
      const L = dusk(x + 41, y + 18) + 26 * u; if (L > 0) {
        clay.push(blot(box, { rough: 1.3 })); ink.push(brush(`${a + 4},${h1 - 2},1 ${x + 44},${h1 - 2.4},${bare ? 4 : 3} ${b},${h1 - 3},1.4`, { rough: 0.9 }), brush(`${b - 3},${h0 + 2},1 ${b - 3.4},${y + 20},${bare ? 4 : 3} ${b - 3},${h1},1.4`, { rough: 0.9 }));
        const k = clamp(bare ? 1.12 - L / 420 : 1 - L / 120); if (k > 0.05) ink.push(bare ? hatch(`${lerp(x + 26, a - 6, k) + 14 * u},${h1 + 1}! ${lerp(x + 50, a + 6, k) + 14 * u},${h0 - 1}! ${b + 2},${h0 - 1}! ${b + 2},${h1 + 1}!`, { a: -0.85 + 0.1 * u, s: lerp(7.4, 5.2, k), w: lerp(3, 4, k), fray: lerp(14, 3, k) }) : hatch(box, { a: -0.85 + 0.1 * u, s: lerp(8.4, 4.6, k), w: lerp(1.2, 3.6, k), fray: lerp(26, 3, k) })); if (Math.abs(F.hash(n * 3)) > 0.45) ink.push(spatter(x + 40 + 20 * u, y + 18, 0, 7, 26, 7, 2, n + 40));
      } else thin.push(brush(`${a + 2},${h0 + 1},.6 ${x + 30 + 20 * u},${h0},2 ${b - 8},${h0 + 1},.4`, { rough: 1, dry: 0.2 }), brush(`${a + 1},${h0 + 2},1.6 ${a + 1},${h1 - 6},.4`, { rough: 0.8 }));
    }
    if (tall) { dull.concat(thin).forEach((q) => q.fill(g, C.dull)); B.mortar.fill(g, C.joint); return; }
    for (const [list, color] of [[clay, C.cloth], [ink, C.ink], [thin, C.joint]]) list.forEach((q) => q.fill(g, color));      // one by one: all of them in one path takes ten times as long
  }
  function cloth(g, tall) { if (Stage.view.r + 60 > B.wide) weave(g, tall); else B.bolt[(tall ? 1 : 0) + pot].draw(g); }          // woven once, as wide as the glass. It lies on the wall and on both sleeves
  function wall(g, q) {
    const w = give(q), one = (tall) => { B.wall.black(g, C.ink, w); g.save(); (tall ? B.wall.mid : B.wall.inn).clip(g, w); cloth(g, tall); if (!tall) B.edge.fill(g, C.joint, w); g.restore(); };
    plan(g, q, () => {
      if (q.up <= 0.02) one(false); else if (q.up >= 0.98) one(true);
      else { one(false); g.save(); g.beginPath(); g.moveTo(-420, -420); const Y = lerp(-330, -60, q.up); for (let i = -10; i <= 10; i++) { const y = Math.round((Y + 14 * F.hash(i * 5)) / COURSE) * COURSE + (TOP % COURSE); g.lineTo(i * 41, y); g.lineTo(i * 41 + 41, y); } g.lineTo(420, -420); g.closePath(); g.clip(); one(true); g.restore(); }      // course by course the light goes out of him
    });
  }
  const onWall = (q, X, Y) => { const o = [0, 0], S = q.size * (1 + 0.16 * q.up); give(q)(X, Y, o); const x = o[0] * S, y = (o[1] - WAIST) * S, c = Math.cos(q.lean), n = Math.sin(q.lean); return [q.x + x * c - y * n, WAIST + q.y - q.up * 34 + x * n + y * c]; };
  const shoulder = (q, d) => onWall(q, d * 148, -226);
  /* a sleeve that was the right length two years ago. The light reaches all of it, from the shoulder to the elbow: an arm that only begins at the elbow belongs to nobody */
  function sleeve(g, q, d, e) {
    const s0 = shoulder(q, d), tall = q.up > 0.5, dx = e[0] - s0[0], dy = e[1] - s0[1], n = Math.hypot(dx, dy) || 1, bow = d > 0 ? q.p.bow : -8, m = [lerp(s0[0], e[0], 0.5) - dy / n * -bow, lerp(s0[1], e[1], 0.5) + dx / n * -bow], z = 1 + 0.12 * q.up;
    const way = [[s0[0], s0[1], 80 * z], [m[0], m[1], 82 * z], [e[0], e[1], 76 * z]];
    tube(g, way, C.ink, { w: [1, 1], ink: 'rgba(0,0,0,0)', blunt: 0.6, inside: (c, S, N) => { plan(c, q, () => cloth(c, tall)); if (!tall && d > 0) below(c, S, N, q.p.duck > 0.5 ? -0.8 : 0.4, 9); } }); if (!tall || d < 0) ribbons(g, way, [4, tall ? 12 : 9.5], 0.4, C.ink, d < 0 ? [1] : [-1, 1]);

    if (d > 0) tube(g, [[lerp(m[0], e[0], 0.74), lerp(m[1], e[1], 0.74), 84 * z], [e[0] + dx / n * 3, e[1] + dy / n * 3, 82 * z]], pot === 'full' && !tall ? C.hair : C.ink, { w: [3, 7], ink: C.ink, blunt: 0.3, inside: (c, S, N) => { const a = S[0], b = S[S.length - 1]; for (let i = -4; i <= 4; i++) { const k = i / 9 * a[2], w = pot === 'full' && !tall ? 1 : 0.55 + 0.1 * i; line(c, [[a[0] + N[0][0] * k, a[1] + N[0][1] * k, 2.6 * w], [b[0] + N[0][0] * k, b[1] + N[0][1] * k, 4 * w]], pot === 'full' && !tall ? C.ink : C.joint); } } });      // a cuff, knitted
  }
  /* the shadow on the underside of an arm, and its teeth */
  const below = (c, S, N, off, sd = 3) => {
    const n = S.length, m = N[n >> 1], side = m[0] * 0.55 + m[1] * 0.83 > 0 ? 1 : -1; c.beginPath(); for (let i = 0; i < n; i++) { const k = side * S[i][2] * (lerp(0.6, off, smooth(0, 0.42, i / n)) + noise1(i * 0.5, sd) * 0.05 - (i % 3 === 1 ? 0.15 * Math.abs(F.hash(i * 31 + sd)) : 0)); c.lineTo(S[i][0] + N[i][0] * k, S[i][1] + N[i][1] * k); } for (let i = n - 1; i >= 0; i--) { const k = side * S[i][2] * 0.8; c.lineTo(S[i][0] + N[i][0] * k, S[i][1] + N[i][1] * k); } c.closePath(); c.fillStyle = C.ink; c.fill(); };
  const crescent = (c, S, N) => { const n = S.length - 1, m = N[n >> 1], side = m[0] * 0.55 + m[1] * 0.83 > 0 ? 1 : -1, to = (i, v) => c.lineTo(S[i][0] + N[i][0] * side * S[i][2] * v, S[i][1] + N[i][1] * side * S[i][2] * v); c.beginPath(); for (let i = 0; i <= n; i++) to(i, 0.52 - 0.36 * Math.pow(Math.sin(Math.PI * clamp(i / n * 1.04 + 0.02)), 0.8)); for (let i = n; i >= 0; i--) to(i, 0.8); c.closePath(); c.fillStyle = C.ink; c.fill(); };
  function forearm(g, e, x, y, z, sd, ink, wrist = 0) { const q = [[e[0], e[1], 62 * z], [lerp(e[0], x, 0.48) + (sd > 5 ? 0 : 5), lerp(e[1], y, 0.48), 68 * z], [x, y, lerp(54, 48, wrist) * z]]; if (ink) tube(g, q, C.ink, { w: [3, 8.5], ink: C.ink, round: 1, blunt: 0.5 }); else tube(g, q, C.skin, { w: [1, 1], ink: C.ink, round: 1, blunt: 0.5, inside: (c, S, N) => (wrist || sd === 5 ? crescent(c, S, N) : below(c, S, N, sd > 5 ? 0.3 : 0.12, sd)) }); }
  /* the cuff from the front, pushed up to his elbow: in the dark his sleeve is black on black, and a forearm that ends round in the middle of nothing is a potato */
  function rolled(g, e, w, z) {
    const dx = w[0] - e[0], dy = w[1] - e[1], n = Math.hypot(dx, dy) || 1, X = dx / n, Y = dy / n, full = pot === 'full', at0 = (u, v) => [e[0] + X * u * z - Y * v * z, e[1] + Y * u * z + X * v * z], rib = (v, u0, u1, k) => { const a = at0(u0, v), b = at0(u1, v * 0.94); line(g, [[a[0], a[1], 1.2], [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5), 3.4 * k], [b[0], b[1], 1]], full ? C.ink : C.joint); };
    const a = at0(-36, 0), b = at0(10, 0), lip = (v) => 10 - 7 * (1 - (v / 40) * (v / 40)); tube(g, [[a[0], a[1], 74 * z], [b[0], b[1], 81 * z]], full ? C.hair : C.ink, { w: [3, 6], ink: C.ink, blunt: 0.3 });
    for (let i = -4; i <= 4; i++) rib(i * 8.6, lip(i * 8.6) - 5, -30 + 3 * Math.abs(i % 2), full ? 1 : 0.9 - 0.09 * i);      // the light comes from the left
  }
  /* the right arm from the shoulder to whatever it is doing */
  function rightArm(g, t, q) {
    const p = q.p, [x, y] = q.hand, z = p.hs * (1 + 0.1 * q.up), c = Math.cos(p.wrist), d = Math.sin(p.wrist), off = (a, b) => [x + (a * c - b * d) * z, y + (a * d + b * c) * z];
    if (q.kind === 0 && !p.crack) {                               // the sweet, by its paper. While it is in the air the two that held it stand apart
      const K = 1.25, own = p.loose[3] < 0.5 && q.candy, h = own ? q.a.h * q.toss : 0, open = own ? smooth(0, 9, h) : q.candy ? 1 : 0.25, w0 = off(4 + 40 * K, 8 + 74 * K), e = q.elbow, l = Math.hypot(e[0] - w0[0], e[1] - w0[1]) || 1, zz = z * K, bx = (e[0] - w0[0]) / l * 10 / zz, by = (e[1] - w0[1]) / l * 10 / zz;
      sleeve(g, q, 1, e); for (const ink of [true, false]) forearm(g, e, w0[0], w0[1], 1 + 0.08 * q.up, 5, ink, 1); rolled(g, e, w0, 1 + 0.08 * q.up);
      at(g, x, y, p.wrist, z, () => at(g, 4, 8, 0, K, () => pluck(g, open, [40 + bx * c + by * d, 74 + by * c - bx * d], () => { if (own) at(g, -15, -25 - h / K, 1.05 + q.a.spin * q.toss, 1.04, () => D.candy.draw(g)); }))); return;
    }
    const wr = q.kind === 0 ? off(40, 34) : q.kind === 1 ? off(6, p.thumb > 0.5 ? 34 : 34) : q.kind === 2 ? off(0, 8) : off(8, -66); if (q.kind === 1 && p.thumb > 0.02) { const f = off(30, 26); wr[0] = lerp(wr[0], f[0], p.thumb); wr[1] = lerp(wr[1], f[1], p.thumb); }
    sleeve(g, q, 1, q.elbow); const Z = 1 + 0.08 * q.up, tray0 = q.kind === 0 ? 1 : 0, flesh = () => forearm(g, q.elbow, wr[0], wr[1], Z, 5, false, tray0), between = () => { g.restore(); flesh(); g.save(); g.translate(x, y); g.rotate(p.wrist); g.scale(z, z); };      // skin of the arm, between the ink and the skin of the hand
    forearm(g, q.elbow, wr[0], wr[1], Z, 5, true, tray0); if (q.kind === 1) { flesh(); rolled(g, q.elbow, wr, Z); }
    at(g, x, y, p.wrist, z, () => {
      if (q.kind === 0) { tray(g, between); if (p.give > 0.5) GIFT.forEach(([a, b], i) => { const v = clamp((q.mt - 1.2 - i * 0.05) / 0.2); if (v > 0) at(g, a, b - 14 * bump(v), F.hash(i * 5 + 1) * 0.9, 0.86, () => D.candy.draw(g)); }); else if (p.loose[3] < 0.5 && !p.crack && q.candy) at(g, -16, -22 - q.a.h * q.toss, -0.1 + q.a.spin * q.toss, 1.3, () => D.candy.draw(g)); trayThumb(g); }
      else if (q.kind === 1) { fist(g, 'MINE', { index: p.index, thumb: p.thumb, kept: q.up < 0.5 && q.kept }); } else if (q.kind === 2) paw(g, p.fingers, between, [(q.elbow[0] - x) * c + (q.elbow[1] - y) * d, (q.elbow[1] - y) * c - (q.elbow[0] - x) * d]); else hook(g, t, 'MINE', 1 - p.duck, between);
    }); if (q.kind === 2) rolled(g, q.elbow, wr, Z);
  }
  /* everything he ever had from you */
  const GIFT = [[-52, -8], [-20, -4], [12, -8], [-38, -34], [-4, -34], [-22, -60]];

  // ---- the face
  function eye(g, d, e) {
    const { x, y, r } = e; if (e.wince > 0.5) { line(g, [[x - d * 24, y - 13, 2], [x + d * -2, y - 2, 8.4], [x - d * -19, y + 4, 9, 1], [x - d * 2, y + 8, 7.4], [x - d * 22, y + 17, 1.6]].map((q) => [d < 0 ? 2 * x - q[0] : q[0], q[1], q[2], q[3]]), d > 0 ? C.skin : C.ink); return; }
    const rx = r * (1 + 0.1 * e.wide), ry = rx * 0.9, top = clamp(e.top, -0.1, 1), h = y - ry + 2 * ry * top, a = e.ang * r, lid = e.dark ? C.lid : C.skin;       // in the dark the lid is dark too: what is left of the eye is its white
   
    dot(g, x + 0.6, y + 0.8, rx + 4, ry + 4, C.ink); if (top > 0.97) { dot(g, x, y, rx, ry, lid); line(g, [[x - rx + 1, y + ry * 0.34, 2], [x, y + ry * 0.62, 5.4], [x + rx - 1, y + ry * 0.34, 2]], e.dark ? C.skin : C.ink); return; }
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); g.fillStyle = lid; g.fillRect(x - rx - 1, y - ry - 1, rx * 2 + 2, ry * 2 + 2);       // white only where it is open, or a thin ring of it shines through round a dark lid
    { const w = rx + 2, u = top > 0.01 ? h : y - ry - 2, k = top > 0.01 ? a * d : 0, b = y + ry * (1.02 - e.bot * 1.3); g.fillStyle = C.pale; g.beginPath(); g.moveTo(x - w, u + k); g.lineTo(x + w, u - k); if (e.bot > 0.02) { g.lineTo(x + w, b + 9); g.quadraticCurveTo(x, b - 10, x - w, b + 9); } else { g.lineTo(x + w, y + ry + 2); g.lineTo(x - w, y + ry + 2); } g.closePath(); g.fill(); }
    const q = r * e.pupil, px = x + e.look.x * r * 0.56, py = y + e.look.y * r * 0.5 + 2; dot(g, px, py, q, q, C.ink); if (q > 4.6) dot(g, px - q * 0.36, py - q * 0.36, q * 0.27, q * 0.27, C.pale);
    if (top > 0.01) { poly(g, [[x - rx - 2, y - ry - 9], [x + rx + 2, y - ry - 9], [x + rx + 2, h - a * d], [x - rx - 2, h + a * d]], lid); line(g, [[x - rx - 1, h + a * d, 5], [x, h, 6.4], [x + rx + 1, h - a * d, 5]], C.ink); }
    if (e.bot > 0.02) { const b = y + ry * (1.02 - e.bot * 1.3); g.fillStyle = lid; g.beginPath(); g.moveTo(x - rx - 3, b + 9); g.quadraticCurveTo(x, b - 10, x + rx + 3, b + 9); g.lineTo(x + rx + 3, y + ry + 5); g.lineTo(x - rx - 3, y + ry + 5); g.fill(); line(g, [[x - rx, b + 8, 2], [x, b - 1, 4], [x + rx, b + 8, 2]], C.ink); }
    g.restore();
  }
  /* the mouth, the lip that sticks out under it, and the milk that has been on it since the first fifth grade */
  function maw(g, t, q, m) {
    const p = q.p, W = m.w, lip = p.lip, dk = q.gloom > 0.5, T1 = (k) => { const v = 1 - k, cy = 2 * m.top - (m.l + m.r) / 2; return [v * v * -W + 2 * v * k * m.skew * W * 0.6 + k * k * W, v * v * m.l + 2 * v * k * cy + k * k * m.r]; }, y1 = m.top + m.open;
    const chin = (e) => { const c = Math.max(m.l, m.r) * 0.3 - (e ? 0 : 5); g.beginPath(); g.moveTo(-W * 0.78 - e, c - 2); g.bezierCurveTo(-W * 0.8 - e, 23 * lip + e, W * 0.8 + e, 23 * lip + e, W * 0.78 + e, c - 2); g.closePath(); };
    g.save(); g.translate(0, y1 * 0.86); chin(4.6); g.fillStyle = C.ink; g.fill(); chin(0); g.fillStyle = C.skin; g.fill(); line(g, [[-W * 0.34, 10 * lip, 0.6], [0, 12.5 * lip, 2.8], [W * 0.3, 10 * lip, 0.6]], C.ink); g.restore();
    if (m.open > 1.5) { const gap = (e) => { g.beginPath(); const a = T1(0), b = T1(1); g.moveTo(a[0] - e, a[1]); for (let i = 1; i <= 8; i++) g.lineTo(...T1(i / 8)); g.bezierCurveTo(W * 0.92 + e, y1 + m.open * 0.36 + e, -W * 0.92 - e, y1 + m.open * 0.36 + e, a[0] - e, a[1]); g.closePath(); }; gap(3); g.fillStyle = C.ink; g.fill(); g.save(); gap(0); g.clip(); if (m.open > 10) dot(g, 2, y1 + m.open * 0.32, W * 0.5, m.open * 0.4, C.tongue);
      if (p.tooth > 0.3) { const y0 = m.top - 3, h = 15 * p.tooth; poly(g, [[-17, y0], [2, y0], [1, y0 + h], [-16, y0 + h - 1.4]], C.pale); line(g, [[2, y0, 2], [1, y0 + h, 2]], C.ink); } g.restore(); }
    if (p.wrap > 0.3) { const [X, Y] = T1(0.93); at(g, X + 3, Y + 5, -0.35 + 0.14 * Math.sin(t * 5.2 + 0.7), 1.3, () => { for (const [e, c] of [[3.2, C.ink], [0, C.pale]]) poly(g, [[-6, -2 - e * 0.4], [16 + e, -14 - e], [15 + e * 0.6, -1], [20 + e * 1.2, 5], [14 + e, 13 + e], [-6, 4 + e * 0.4]], c); poly(g, [[-2, -1], [14, -8], [13, -1], [14, 4]], C.red); }); }      // he eats them with the paper on. nobody has told him
    // tongue: thinking, or trying to get that milk off
    if (p.tongue > 0.3) tube(g, [[W * 0.5, T1(0.8)[1] + 1, 17], [W * 0.7, T1(0.8)[1] + 9, 17], [W * 0.78 + Math.sin(t * 5) * 1.5, T1(0.8)[1] + 17, 13]], C.tongue, { w: [2, 5], ink: C.ink });
    const wipe = q.lick, slide = p.slip * 0.6;
    g.save(); g.translate(slide, Math.abs(slide) * 0.2); g.rotate(p.slip * 0.006);
    const film = (e) => { const n = 18, up = [], lo = []; for (let i = 0; i <= n; i++) { const k = i / n, a = T1(k), h = 27 * Math.pow(Math.sin(Math.PI * clamp(k, 0.02, 0.98)), 0.5) * (0.8 + 0.2 * Math.abs(Math.sin(k * Math.PI * 4))) * (W < 30 ? lerp(1.1, 1, W / 30) : 1); up.push([a[0] * 1.2 + (a[0] < 0 ? -6 : 6) * clamp(1 - W / 34), a[1] - h - 4 - e]); lo.push([a[0] * 1.2 + (a[0] < 0 ? -6 : 6) * clamp(1 - W / 34), a[1] - 8 + e * 0.6]); } g.moveTo(up[0][0] - e, up[0][1] + 2); for (const a of up) g.lineTo(a[0], a[1]); g.lineTo(up[n][0] + e, up[n][1] + 2); for (const a of lo.reverse()) g.lineTo(a[0], a[1]); g.closePath(); };
    const runs = [[0.08, 25, 9.5, 7.3, 0], [0.2, 12, 7.5, 9.1, 3], [0.9, 17, 8.5, 8.3, 5]].map(([k, l, w, P, o]) => { const u = ((t + o) % P) / P, a = T1(k); return { x: a[0] * 1.16 + (a[0] < 0 ? -5 : 5) * clamp(1 - W / 34), y: a[1], w, l: l * p.milk * (0.78 + 0.34 * smooth(0, 0.8, u) - 0.3 * smooth(0.84, 0.9, u)) + Math.sin(t * 2 + o) * 0.8, off: (u - 0.86) * P }; });
    const drips = (e) => { for (const r of runs) { const h = r.w / 2 + e, L1 = r.l; g.moveTo(r.x - h, r.y - 12); g.lineTo(r.x - h * 0.84, r.y + L1 * 0.5); g.lineTo(r.x - h * 1.06, r.y + L1); g.arc(r.x, r.y + L1, h * 1.06, Math.PI, 0, true); g.lineTo(r.x + h * 0.84, r.y + L1 * 0.5); g.lineTo(r.x + h, r.y - 12); g.closePath(); } };
    for (const [e, c] of [[4.2, C.ink], [0, C.pale]]) { g.fillStyle = c; g.beginPath(); film(e); g.fill(); g.beginPath(); drips(e * 0.8); g.fill(); }
    line(g, [0.12, 0.3, 0.5, 0.7, 0.9].map((k, i) => { const a = T1(k); return [a[0], a[1] + 4, [1.6, 4.6, 4, 4.8, 1.6][i]]; }), C.ink);
    for (const r of runs) if (r.off > 0 && r.off < 0.42) F.drop(g, r.x, r.y + r.l + 8 + 620 * r.off * r.off, 4, Math.PI / 2, C.pale, C.ink);
    if (wipe > 0) { const k = lerp(0.06, 0.96, smooth(0.16, 0.86, wipe)), a = T1(k), o = bump(clamp(wipe * 1.02)) > 0 ? Math.min(1, wipe * 8, (1 - wipe) * 8) : 0; tube(g, [[a[0] * 0.8, a[1] + 8, 22], [a[0] * 0.96, a[1] - 6 * o, 23], [a[0] * 1.06, a[1] - 17 * o, 17]], C.tongue, { w: [2.2, 5.6], ink: C.ink, blunt: 1.1 }); line(g, [[a[0] * 0.86, a[1] + 3, 0.6], [a[0] * 0.98, a[1] - 7 * o, 2.6], [a[0] * 1.03, a[1] - 13 * o, 0.6]], C.ink); }
    g.restore();
  }
  function face(g, t, s, q) {
    const p = q.p, m = { ...p.mouth }, mt = s.moodT, whisper = clamp(s.talk || 0); m.open += whisper * (3 + 9 * Math.abs(Math.sin(t * 10))); if (q.loom > 0.01) { m.l = lerp(m.l, -4, q.loom); m.r = lerp(m.r, -9, q.loom); m.w = lerp(m.w, 47, q.loom); }
    const drop = Math.max(0, m.open - 5) * 0.62 + (p.lip - 1) * 6, ch = p.cheek, jelly = s.mood === 'hurt' ? Math.sin(mt * 34) * Math.exp(-mt * 4.5) * 9 * q.blow : 0, jaw = (x, y, o) => { const k = smooth(40, 112, y), c = ch ? Math.exp(-((y - 66) * (y - 66)) / 700) * clamp((Math.sign(-ch) * x - 40) / 60) * Math.abs(ch) * 17 : 0; o[0] = x + Math.sign(x) * c + (jelly * (1 + 0.4 * Math.sin(y * 0.06)) + q.sag) * k; o[1] = y + drop * k; };
    for (const d of [-1, 1]) at(g, d * 98, 4 + (d < 0 ? 0 : 1), d * -0.02 * p.brow[0][0] * 0.3, d, () => { B.ear.draw(g, C.skin, C.ink); B.earLn.fill(g, C.ink); }, 1);
    B.head.draw(g, C.skin, C.ink, jaw); B.head.within(g, () => {
      B.under.fill(g, C.ink); const away = q.up * 150; if (away < 149) { g.save(); g.translate(away, 0); B.dark.fill(g, C.ink, jaw); B.darkFe.fill(g, C.ink, jaw); B.comb.fill(g, C.ink, jaw); B.cheek.fill(g, C.skin, jaw); g.restore(); }
      if (q.up > 0.3) B.sides.fill(g, C.ink, jaw);
      if (q.gloom > 0.02) { g.save(); g.translate(0, (q.gloom - 1) * 96); B.gloom.fill(g, C.ink); B.gloomFe.fill(g, C.ink); g.restore(); }
    }, jaw);
    if (ch) { const d = -Math.sign(ch), c = d < 0 ? C.ink : C.skin; line(g, [[d * 101, 46, 0.8], [d * 87, 67, 4.4], [d * 102, 92, 0.8]], c); }
    B.freckles.fill(g, C.ink); line(g, [[-14, 116 + drop, 0.6], [2, 119 + drop, 3.4], [18, 115 + drop, 0.6]], C.ink);
    // hair. it does not move. nothing up here moves
    B.hair.draw(g, C.hair, C.ink); B.hair.within(g, () => { B.hairLn[pot === 'full' ? 'full' : q.up > 0.5 ? 'round' : 'bare'].fill(g, C.strand); if (pot === 'full' && q.up < 0.99) { g.save(); g.translate(q.up * 120, 0); B.hairSh.fill(g, C.ink); g.restore(); } });
    // eyes
    const night = q.gloom > 0.62, shut = q.loom > 0.1 || s.mood === 'smug' || s.mood === 'dread' || s.mood === 'crossed' || s.mood === 'hurt' || s.mood === 'roar' || s.mood === 'rattled' || s.mood === 'windup' || (s.mood === 'dying' && s.moodT < 2.4) ? 0 : Math.max(slow(t), q.blow > 0.45 && s.mood !== 'dying' ? 0.86 : 0), x0 = p.cross * 0.9;
    for (const [i, d] of [[0, -1], [1, 1]]) eye(g, d, { x: d * 35, y: 2, r: 21, top: Math.max(lerp(p.top[i], 0.3, q.loom), shut), bot: Math.max(p.bot[i], shut * 0.2), ang: p.ang[i], look: { x: lerp(q.eye.x, -d * 0.95, x0), y: lerp(q.eye.y, 0.12, x0) }, pupil: lerp(p.pupil, 0.3, q.loom), wide: p.wide, wince: p.wince[i], dark: d > 0 ? q.up < 0.5 || night : night });
    for (const [i, d] of [[0, -1], [1, 1]]) { const b = p.brow[i], lit = d > 0 ? q.up < 0.5 || night : night; at(g, d * 36, -23 - b[0] - (shut > 0.5 ? -2 : 0) + q.loom * 3 - q.peer * (d > 0 ? 6 : 0), d * b[1], d, () => { B.brow.fill(g, lit ? C.brow : C.ink); if (lit) B.browLn[pot].fill(g, C.strand); }, 1); }
    B.nose.draw(g, C.skin, C.ink); B.nose.within(g, () => { if (q.up < 0.5) poly(g, [[7, 0], [5, 16], [10, 24], [6, 40], [40, 40], [40, 0]], C.ink); }); line(g, [[-9, 17, 0.6], [-5, 13, 2.8], [1, 12, 0.6]], pot === 'full' ? C.pale : C.ink); dot(g, -7, 30, 3.6, 2.5, C.ink, 0.5); dot(g, 7, 30, 3.6, 2.5, q.up < 0.5 ? C.skin : C.ink, -0.5);
    g.save(); g.translate(0, 78); maw(g, t, q, m); g.restore();
    if (p.tear > 0.1) { const u = (t * 0.42) % 1; F.drop(g, -52 - u * 6, 26 + u * 74, 6.4 * Math.min(1, u * 5, (1 - u) * 8) * p.tear, Math.PI / 2, C.pale, C.ink); }
    if (p.sweat > 0.15 && s.mood !== 'hurt') for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i * 0.36) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (112 + u * 26), -44 - i * 9 + u * u * 116, 10 * p.sweat * (1 - u * 0.4), d > 0 ? 1.2 : 1.94, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-35, 2, 21], [35, 2, 21]], mouth: [p.slip * 0.6, 72 + m.top, Math.max(26, m.w)], chin: [0, 124 + drop], brow: [0, -50, 50], top: [0, lerp(-126, -84, q.up), 92, 34], k: 0.95, own: WALLS });
  }
  /* what you draw on a wall: somebody looking over it. And milk like that only needs its ends turned up */
  const mir = (s) => s.replace(/(^[=#]?|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const WALLS = {
    horns: [{ on: 'top', s: ['=-.3,.06,1.1! -.3,-.62,1.2 0,-1.04,1.3 .3,-.62,1.2 .3,.06,1.1!', '-.12,-.42,1.7', '.12,-.42,1.7', '=-.085,-.24,1 -.11,.5,1.2 0,.74,1.3 .11,.5,1.2 .085,-.24,1', ...['=-.74,-.1,1 -.74,.24,1.1 -.67,.36,1.1 -.6,.24,1.1 -.6,-.1,1', '=-.6,-.12,1 -.6,.28,1.1 -.53,.4,1.1 -.46,.28,1.1 -.46,-.1,1'].flatMap((q) => [q, mir(q)]), '-.46,.02,1 -.3,.03,1', '.3,.03,1 .46,.02,1'], drip: [[3, 0.5, 22], [4, 0.5, 12]] }],
    moustache: [{ on: 'mouth', s: ['1.02,-.16,1.7 1.42,.02,2 1.84,-.2,1.7 1.92,-.62,1.3 1.62,-.82,1.1 1.46,-.6,1 1.62,-.46,.7', '.16,-.5,.8 .5,-.42,1.7 .92,-.16,1', '.14,-.2,.8 .42,-.16,1.3 .7,-.06,.8'].flatMap((q) => [q, mir(q)]), drip: [[0, 0.4, 24], [1, 0.4, 13]] }],
  };
  /* he blinks like somebody who has all day */
  function slow(t) { const k = (t + 0.6) % 5.3; return k < 0.12 ? k / 0.12 : k < 0.24 ? 1 : k < 0.42 ? 1 - (k - 0.24) / 0.18 : 0; }

  // ---- desk, front to back
  function front(g, t, q) {
    const p = q.p, d = { spin: q.spin, flare: q.flare, up: q.up }; if (p.crack > 0) { wreck(g, t, p.crack, q); return; }
    at(g, q.x * 0.5, DESK - q.rise, q.tilt, 1, () => { g.fillStyle = C.ink; g.fillRect(-206, 30, 412, 190); papers(g, t, d, q.fan); plank(g, t, d); });
    if (Math.cos(q.spin) > 0.4) at(g, q.x * 0.5, -q.rise, q.tilt, 1, () => at(g, 150, -70 - q.hop * 18, 0.02 + q.hop * 0.2, 1.16, () => D.milk.draw(g)));
  }
  /* three years, and then the noise */
  function wreck(g, t, u, q) {
    const y = DESK - 4, h = SLAB.h; for (const d of [-1, 1]) { const f = Math.max(0, u - 0.05); at(g, d * (6 + 70 * f), y + 24 + 520 * f * f, d * (0.1 + f * 1.3), 1, () => { g.beginPath(); for (const [a, b] of [[226, -10], [226, h + 14], [13, h + 14], [0, h * 0.68], [11, h * 0.34], [-2, -10]]) g.lineTo(d * a, b); g.closePath(); g.clip(); D.front.draw(g); }); }
    PAGES.forEach((k, i) => { const f = Math.max(0, u - 0.03 * (i % 4)), w = Math.sin(f * 5 + i * 1.7); at(g, k * 200 + w * 34 * Math.min(1, f * 2), y + 34 - 60 * bump(f / 0.5) + 190 * f * f * (0.7 + 0.3 * F.hash(i)), w * 0.7, 1, () => D.sheet[i * 3 % 5].draw(g)); });      // and every test he ever wrote
    if (u < 0.6) for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 8), v = 240 + 130 * F.hash(i * 3), x = Math.cos(a) * v * u, yy = y + 20 + Math.sin(a) * v * u + 520 * u * u; at(g, x, yy, a + u * 14, 1, () => { poly(g, [[-13, -4], [15, -2], [11, 5], [-12, 4]], C.ink); poly(g, [[-10, -1.6], [11, -0.4], [8, 2.6], [-9, 2]], C.carve); }); }
  }
  const student = (g, t, s) => twice(g, s, () => him(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => hisHand(g, t, s));
  function him(g, t, s) {
    const q = moment(s, t), p = q.p, d = { spin: q.spin, flare: q.flare, up: q.up }, back = p.back > 0.5;
    if (!(p.crack > 0.02)) at(g, q.x * 0.5, DESK - q.rise, q.tilt, 1, () => deskTop(g, d));
    poly(g, [[-186, -96 - q.up * 34 + q.y], [186, -96 - q.up * 34 + q.y], [196, 90], [-196, 90]], C.ink);
    const duck = p.duck > 0.5; if (duck) { g.save(); g.beginPath(); g.rect(-520, -900, 1040, 842); g.clip(); wall(g, q); for (const d of [-1, 1]) sleeve(g, q, d, [d * 176, -48 - q.rise]); g.restore(); } else { wall(g, q); const e = leftElbow(q), k = smooth(0, 1, s.lift); sleeve(g, q, -1, [e[0] - 170 * k, e[1] - 190 * k]); } if (back && !p.over) rightArm(g, t, q);
    if (!duck) front(g, t, q);
    if (duck) { g.save(); g.beginPath(); g.rect(-520, -900, 1040, 900 + DESK - q.rise + 40); g.clip(); }      // behind the desk is behind the desk: no chin under the fringe
    at(g, q.hx, q.hy, q.turn, q.hz, () => face(g, t, s, q)); if (duck) g.restore();
    if (duck) { front(g, t, q); at(g, q.hx, q.hy, q.turn, q.hz, () => { B.nose.draw(g, C.skin, C.ink); dot(g, -7, 30, 3.6, 2.5, C.ink, 0.5); dot(g, 7, 30, 3.6, 2.5, C.ink, -0.5); }); at(g, -122 + q.x * 0.6, -68 - q.rise, 0, -0.86, () => hook(g, t, '', 0), 0.86); at(g, 122 + q.x * 0.6, -68 - q.rise, 0, 0.86, () => hook(g, t, 'MINE', 0)); }
    else if (!back && !(p.over > 0.5)) rightArm(g, t, q);
    if (q.loose) at(g, p.loose[0], p.loose[1] - q.up * 40, p.loose[2], 0.94, () => D.candy.draw(g));
    if (s.mood === 'hurt' && s.moodT < 0.7) for (let i = 0; i < 5; i++) { const u = s.moodT, a = -0.45 - i * 0.55, v = 190 + 90 * F.hash(i * 7 + 1); F.drop(g, q.hx + Math.cos(a) * v * u * -1, q.hy + 66 + Math.sin(a) * v * u + 520 * u * u, 10 * (1 - u), Math.atan2(Math.sin(a) * v + 1040 * u, -Math.cos(a) * v), C.pale, C.ink); }
    if (p.crack > 0.14 && p.crack < 0.75) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const u = clamp((p.crack - 0.16 - i * 0.02) / 0.5), r0 = (24 - i * 2) * Math.sin(Math.min(1, u * 1.1) * Math.PI) * (1 - u * 0.3), x = d * (176 + i * 15 + u * (60 + i * 16)), y = -8 - i * 7 - u * (16 + i * 9); if (r0 > 2) { dot(g, x, y, r0 + 4, r0 * 0.86 + 4, C.ink); dot(g, x - 2, y - 2, r0, r0 * 0.86, C.pale); } }
  }
  /* The hand that has hold of your page (BT.Figure.grip), and that arm: the sleeve ends above his elbow, the rest of it comes in from the side. Across, the elbow is outside of their window: there is no desk to hide it */
  const SKIN = () => ({ fill: C.skin, ink: C.ink, nail: C.pale, hi: C.pale, nails: true }), GRIP = 0.67, leftElbow = (q) => [Stage.view.side ? Math.min(corner(104, 0).x - 160, Stage.view.l - 40) : corner(104, 0).x - 160, -96 - q.up * 22 + q.y * 0.5];
  function hisHand(g, t, s) {
    const q = moment(s, t), p = q.p; if (p.over > 0.5) rightArm(g, t, q); if (p.page < 0.5) return;
    const v = Stage.view, c = corner(v.side ? 98 : 104, -17 * GRIP - (v.side ? 6 : 0)); if (v.side && !v.flip) c.x = Math.max(c.x, Math.min(-78, (v.rest - v.cx - 9 * v.z) / v.s + 70));      // on a narrow window it moves away from behind your heart
    const e = leftElbow(q), to = (x, y, w) => [(x - c.x) / GRIP, (y - c.y) / GRIP, w / GRIP], k = t % 4.6, tap = (i) => q.idle * bump((k - 1.2 - (3 - i) * 0.16) / 0.5);
    F.grip(g, c.x, c.y, SKIN(), { s: GRIP, slim: 1.06, claws: 0.86, drum: tap, lift: s.lift, press: p.press + s.hurt, arm: () => tube(g, [to(e[0], e[1], 70), to(c.x - 146, lerp(e[1], c.y - 12, 0.6), 76), [-150, -18, 92]], C.skin, { w: [3, 9], ink: C.ink, round: 1, inside: (g1, S, N) => below(g1, S, N, 0.24) }) });
  }
  function build() { L = {}; buildRoom(); buildThings(); buildHands(); buildBrick(); L.sit.paint(); D.sprites.forEach((s) => { if (s.pot === 'bare' || s === B.bolt['0bare']) s.bake(); }); }
  function free() { if (!L) return; for (const k in L) L[k].free(); D.sprites.forEach((s) => s.free()); R = D = H = B = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.brick = { moods: ['crossed'], sleeve: true,
    solo: true, palette: PALETTE, build, free,
    classroom, student, studentHand,
  };
})(window.BT = window.BT || {});

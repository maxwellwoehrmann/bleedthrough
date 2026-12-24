/* BLEEDTHROUGH: Detention. Brick, repeating fifth grade for the third time.

     ROOM    the board he has been made to write on. Two layers: he sits, he stands
     THINGS  your candy, his milk, and a desk that has not come off since the first fifth grade
     HANDS   two of them. One says MINE, the other one says ALSO
     BRICK   poses, then parts, then draw
     TOLL    the page: a candy that is being called
   He is a wall. A wall does not wave its arms: he is slow, he stops dead, and everything around him (desk, papers, milk, candy)
   does the jumping. He never raises his voice, so when he roars he puts a finger to his lips.
   At half health he gets up, and the desk comes along. When he has lost it finally breaks, and he can breathe. */
(function (BT) {
  'use strict';
  const { TAU, clamp, lerp, smooth, outCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, mix } = F, Stage = BT.Stage;

  const C = { ink: '#170d0a', deep: '#7a3b1e', hot: '#e2451f', accent: '#f4b942', pale: '#f3e4c8' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const poly = (g, q, color) => { g.fillStyle = color; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const limb = (g, q, o) => { tube(g, q, C.accent, o); const a = q[0], b = q[1], n = Math.atan2(b[1] - a[1], b[0] - a[0]); dot(g, a[0], a[1], 4.5, a[2] * 0.46, C.accent, n); };      // no seam where it grows out of the rest of him
  function ribbons(g, q, w, from, color, shade = 0.9) {
    const s = BT.Ink.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, 7), N = BT.Ink.normals(s, false), n = s.length - 1, c = Math.cos(shade), e = Math.sin(shade); g.fillStyle = color;
    for (const d of [-1, 1]) { g.beginPath(); for (let i = 0; i <= n; i++) { const k = d * (s[i][2] * 0.5 - 1.4); g.lineTo(s[i][0] + N[i][0] * k, s[i][1] + N[i][1] * k); } for (let i = n; i >= 0; i--) { const z = clamp((d * (N[i][0] * c + N[i][1] * e)) * 0.5 + 0.5), k = d * (s[i][2] * 0.5 + lerp(w[0], w[1], z * Math.sqrt(z)) * smooth(0, from, i / n)); g.lineTo(s[i][0] + N[i][0] * k, s[i][1] + N[i][1] * k); } g.closePath(); g.fill(); }
  }
  const bump = (u) => (u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0);

  let R = null, D = null, H = null, B = null, L = null;               // room, desk and things, hands, Brick, layers
  const T = { a: null, t0: -99, n: 0, fire: -99, took: 0, flee: -99, held: 0, own: 0, from: [0, 0], blow: 0 };      // the toll (see there): what is being called, since when, when it was taken, when it got away, and what he has had already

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
     Three lines on a board. His head is in front of the middle of two of them. */
  const LINES = [['I will not', 'take', 'candy'], ['I will not', 'take', 'candy'], ['I will', 'give back', 'candy']], ROW = (i) => -327 + i * 25;
  function paintRoom(g, v, up) {
    const bg = up ? C.hot : C.ink, fg = up ? C.ink : C.pale; seed(200000 + (up ? 500 : 0));
    g.fillStyle = bg; g.fillRect(-520, -560, 1040, 1800);
    // where the sponge has been
    if (!up) for (const s of ['-300,-296,8 -170,-314,36 20,-310,42 200,-318,8', '-60,-262,6 120,-276,26 250,-262,30 330,-270,6', '-290,-190,6 -180,-206,30 -60,-200,20', '150,-170,6 240,-186,26 320,-178,8']) brush(s, { rough: 2, dry: 0.72, bristle: 3.2, step: 9 }).fill(g, C.deep);
    LINES.forEach(([a, b, c], i) => { const y = ROW(i), w = (i - 1) * 0.005; say(g, up ? a.replace(' not', '') : a, -229, y, 25, w, fg, 'Hand', 'left'); say(g, b, 0, y, 25, 0, fg); say(g, c, 231, y - 1, 25, w, fg, 'Hand', 'right'); });
    if (v.r > 262) edges(g, v, up);
    // your own desk, on either side of the page. somebody has been counting
    g.fillStyle = C.ink; g.fillRect(-520, -58, 1040, 1400); const Q = rnd(up ? 8 : 7);
    for (let i = 0, y = 10; y < v.b + 20; y += 17, i++) for (const d of [-1, 1]) { const x = d * Q.range(236, 380), l = Q.range(50, 130); brush(`${x - l},${y},.2 ${x},${y + Q.range(-2, 3)},${Q.range(1.4, 3.4)} ${x + l},${y + 1},.2`, { rough: 0.8, step: 10 }).fill(g, up ? C.hot : C.deep); }
    for (const [x, y, n] of [[-342, 66, 5], [-336, 116, 5], [330, 82, 5], [326, 132, 5], [334, 184, 3], [-330, 168, 4]]) { for (let i = 0; i < Math.min(4, n); i++) brush(`${x + i * 11},${y - 15 + Q.range(-2, 2)},1.4 ${x + i * 11 + Q.range(-2, 2)},${y},4 ${x + i * 11 - 1},${y + 15},1.2`, { rough: 0.6 }).fill(g, C.pale); if (n > 4) brush(`${x - 9},${y + 9},1.4 ${x + 16},${y - 1},4.4 ${x + 43},${y - 10},1.2`, { rough: 0.6 }).fill(g, C.pale); }
  }
  /* what a wider phone shows. On the left the only window, on the right three class photos: 5B, 5B and 5B */
  function edges(g, v, up) {
    const plaster = up ? C.hot : C.deep, ink = C.ink;
    for (const d of [-1, 1]) { poly(g, [[d * 292, -560], [d * 560, -560], [d * 560, 20], [d * 296, 20]], plaster); poly(g, [[d * 284, -560], [d * 299, -560], [d * 303, 20], [d * 288, 20]], ink); poly(g, [[d * 287, -560], [d * 293, -560], [d * 297, 20], [d * 291, 20]], C.accent); }
    // chalk, sponge, ledge
    blot('-300,-84! 0,-80 300,-84! 302,-66! -302,-66!', { rough: 1 }).fill(g, up ? ink : C.deep); brush('-298,-84,2 0,-81,3.4 298,-84,2', { rough: 0.6 }).fill(g, C.accent); for (const [x, l] of [[-268, 20], [-240, 12]]) brush(`${x},-88,7 ${x + l},-88.6,6.4`, { rough: 0.4 }).fill(g, C.pale);
    // the window: high up, small, and yes, bars
    form('-364,-322! -310,-326! -308,-218! -366,-214!', { w: [4, 9], rough: 0.8 }).draw(g, up ? C.accent : C.pale, ink); for (const x of [-348, -327]) brush(`${x},-326,6 ${x + 1},-270,7 ${x - 1},-214,6`, { rough: 0.6 }).fill(g, ink); brush('-366,-272,5 -336,-270,6 -308,-273,5', { rough: 0.6 }).fill(g, ink);
    if (!up) blot('-366,-196! -306,-202! -300,-120! -372,-96!', { rough: 1.4 }).fill(g, C.pale); if (!up) for (const [a, b] of [[-350, -346], [-328, -322]]) poly(g, [[a, -204], [a + 7, -204], [b + 9, -90], [b, -90]], ink);
    // the photographs. everybody else is ten in all of them
    [0, 1, 2].forEach((n) => at(g, up ? [331, 338, 326][n] : 331, [-296, -218, -140][n] + (up ? [0, 7, 22][n] : 0), up ? [0.06, -0.3, 0.5][n] : [0.03, -0.02, 0.02][n], 1, () => {
      form('-32,-34! 32,-35! 33,34! -33,35!', { w: [2.4, 6], rough: 0.6 }).draw(g, C.pale, ink); poly(g, [[-26, -28], [26, -29], [27, 17], [-27, 18]], ink); g.save(); g.beginPath(); g.rect(-26, -28, 53, 46); g.clip(); const z = [1, 1.75, 3.1][n];
      at(g, 7, 20, 0, z, () => { poly(g, [[-9, 0], [-9, -14], [9, -14], [9, 0]], C.hot); poly(g, [[-5.6, -10], [-5.6, -23], [5.6, -23], [5.6, -10]], C.accent); poly(g, [[-6, -20], [-6, -27], [6, -27], [6, -20]], up ? C.hot : C.deep); });
      for (const [x, c] of [[-20, C.pale], [-9, C.accent], [21, C.pale]]) { dot(g, x, 16, 5.6, 9, up ? C.hot : C.deep); dot(g, x, 3, 4.4, 5, c); g.fillStyle = up ? C.hot : C.deep; g.fillRect(x - 5, -4, 10, 4); } g.restore();
      say(g, '5B', 0, 26, 15, 0, ink, 'Display');
    }));
  }
  function buildRoom() { seed(200800); R = { tear: blot(F.star(15, 70, 112, 44), { rough: 1 }) }; L.sit = Stage.layer((g, v) => paintRoom(g, v, false)); L.stand = Stage.layer((g, v) => paintRoom(g, v, true)); }
  function classroom(g, t, s) {
    const u = moment(s, t).up; if (L.stand.dirty && (s.enraged > 0 || s.hp < 0.7)) L.stand.paint();       // a picture nobody needs until he gets up is painted in a quiet moment before that
    if (u <= 0.02) lay(g, L.sit); else if (u >= 0.98) lay(g, L.stand);
    else { lay(g, L.sit); g.save(); g.translate(0, -190); R.tear.clip(g, (x, y, o) => { const k = u * u * 6.4; o[0] = x * k; o[1] = y * k; }); g.translate(0, 190); lay(g, L.stand); g.restore(); }
  }

  /* ================================================================ THINGS */
  function buildThings() {
    seed(201000); D = { sprites: [], tilt: spring(150, 9), lift: spring(210, 11), fan: spring(90, 5.5) }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); D.sprites.push(s); return s; };
    // the same sweet the game pays in, wrapped
    D.candy = bake((g) => {
      g.rotate(-0.12); for (const d of [-1, 1]) { g.save(); g.scale(d, 1); form('15,0! 35,-16 40,-4 35,3 39,16!', { w: [1.8, 3.6], rough: 0.4 }).draw(g, C.pale, C.ink); brush('20,-2,.6 28,-6,2 35,-9,.5', { rough: 0.2 }).fill(g, C.ink); brush('20,2,.6 28,5,2 35,9,.5', { rough: 0.2 }).fill(g, C.ink); g.restore(); }
      const b = form('-20,0 -11,-17 0,-20 12,-17 20,0 12,17 0,20 -11,17', { w: [2, 4.4], rough: 0.4 }); b.draw(g, C.pale, C.ink);
      b.within(g, () => { const f = blot('0,0! 6,-11 14,-19 22,-18! 12,-6', { rough: 0.3 }); for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); f.fill(g, C.hot); g.restore(); } brush('19,-6,1 14,12,4 -2,20,1', { rough: 0.3 }).fill(g, C.ink); }); brush('-12,-6,.6 -8,-12,3 -1,-14,.6', { rough: 0.2 }).fill(g, C.pale);
    }, [-48, -28, 50, 30], { zoom: 1.2 });
    D.milk = bake((g) => {
      brush('8,-60,9 13,-86,9 30,-93,8', { rough: 0.3 }).fill(g, C.ink); brush('8,-60,4.4 13,-85,4.4 30,-92,4', { rough: 0.2 }).fill(g, C.pale); for (const y of [-66, -74, -82]) brush(`${8 - (y + 60) * 0.2},${y},3 ${13 - (y + 60) * 0.2},${y - 1},3`, { rough: 0.2 }).fill(g, C.hot);
      form('-26,-43! -18,-61! 20,-61! 28,-43! 27,2! -25,2!', { w: [2.4, 6], rough: 0.5 }).draw(g, C.pale, C.ink); blot('14,-61! 20,-61! 28,-43! 27,2! 17,2! 19,-43!', { rough: 0.5 }).fill(g, C.ink);
      form('-19,-73! 20,-73! 21,-61! -18,-61!', { w: [2, 4], rough: 0.4 }).draw(g, C.pale, C.ink); brush('-26,-43,2 0,-42,3 28,-43,2.4', { rough: 0.3 }).fill(g, C.ink); poly(g, [[-25, -14], [17, -14], [17, -5], [-24.6, -5]], C.hot); say(g, 'MILK', -3.4, -27, 16.5, -0.02, C.ink, 'Display');
    }, [-34, -102, 46, 10], { zoom: 1.2 });
    // test papers. what else would you make a skirt of
    D.sheet = ['F', 'F', 'F+', 'F', 'see me'].map((q, i) => bake((g) => {
      const f = form(['-21,-8! 20,-7! 23,47! -18,50!', '-20,-8! 21,-8! 19,50! -23,46!', '-21,-8! 21,-7! 22,49! 4,46 -22,50!', '-20,-8! 20,-8! 24,45! 12,51! -20,49!', '-21,-8! 21,-8! 21,48! -20,51!'][i], { w: [1.6, 4], rough: 0.5 }); f.draw(g, C.pale, C.ink);
      f.within(g, () => { blot('14,-10! 17,20 13,54! 40,54! 40,-10!', { rough: 1 }).fill(g, i % 2 ? C.ink : C.pale); for (const y of [36, 43]) brush(`-15,${y},.8 0,${y + 0.6},1.8 12,${y},.6`, { rough: 0.3 }).fill(g, C.ink); });
      if (q.length > 2) { say(g, 'see', -2, 8, 17, -0.1, C.hot); say(g, 'me', 1, 23, 17, -0.1, C.hot); } else say(g, q, -3, 18, 25, -0.12, C.hot, 'Display');
    }, [-28, -12, 30, 56]));
  }
  /* The desk: a slab with a boy in it. Local space: 0,0 is the middle of the table top. spin turns it round him like a hoop */
  const SLAB = { a: 212, b: 62, h: 27, pitch: 0.32 }, DESK = -88;
  function slab(spin) { const c = Math.cos(spin), d = Math.sin(spin); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => { const X = i * SLAB.a * c - j * SLAB.b * d, Z = i * SLAB.a * d + j * SLAB.b * c, k = 1 + Z * 0.0009; return [X * k, Z * SLAB.pitch, Z]; }); }
  function deskTop(g, t, p) {
    const q = slab(p.spin); poly(g, q.map(([x, y]) => [x + (x > 0 ? 6 : -4), y + (y > 0 ? 6 : -4)]), C.ink); poly(g, q, C.deep);
    g.save(); g.beginPath(); q.forEach((c) => g.lineTo(c[0], c[1])); g.clip(); for (let i = 0; i < 5; i++) line(g, [[-240, -14 + i * 9, 0.6], [-150 + i * 20, -16 + i * 9.4, 2.4], [-60, -13 + i * 9, 0.6]], C.ink); for (let i = 0; i < 4; i++) line(g, [[80, -12 + i * 9, 0.6], [170 - i * 12, -14 + i * 9, 3], [240, -11 + i * 9, 0.8]], C.ink); g.restore();
  }
  function tutu(g, t, p, fan) {
    const h = SLAB.h, n = 15; for (const back of [1, 0]) for (let i = back; i < n; i++) { const u = (i - back * 0.5) / (n - 1) * 2 - 1, a = u * (0.5 + p.flare * 0.8) + fan * (0.7 + 0.5 * F.hash(i * 7)) + Math.sin(t * 1.6 + i * 0.9) * 0.025; at(g, u * SLAB.a * 1.02, SLAB.b * SLAB.pitch + h - 4 - Math.abs(u) * 2, -a, 1, () => D.sheet[(i * 3 + back * 2) % 5].draw(g), (0.98 + back * 0.12) * (1 + p.up * 0.18) * (1 - 0.3 * p.flare * (1 - Math.abs(u)))); }
  }
  function plank(g, t, p) {
    const q = slab(p.spin), h = SLAB.h;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], z = (a[2] + b[2]) / 2; if (z < 2) continue; const e = 4, l = a[0] < b[0] ? a : b, r = l === a ? b : a;
      poly(g, [[l[0] - e, l[1] - 3], [r[0] + e + 1, r[1] - 3], [r[0] + e + 2, r[1] + h + 6], [l[0] - e, l[1] + h + 5]], C.ink); poly(g, [[l[0], l[1]], [r[0], r[1]], [r[0], r[1] + h], [l[0], l[1] + h]], C.accent);
      const x1 = r[0], y1 = r[1]; poly(g, [[x1 - 28, y1], [x1 - 41, y1 + 8], [x1 - 33, y1 + 13], [x1 - 48, y1 + 21], [x1 - 39, y1 + h], [x1, y1 + h], [x1, y1]], C.ink);
      const c = Math.cos(p.spin), w = Math.abs(i % 2 ? Math.sin(p.spin) : c); if (i === 0 && w > 0.3) at(g, (l[0] + r[0]) / 2 + 26 * c, (l[1] + r[1]) / 2 + h * 0.55, Math.atan2(r[1] - l[1], r[0] - l[0]), w, () => { say(g, 'BRICK WAS HERE', 1.4, 1.5, 21, 0, C.pale, 'Display'); say(g, 'BRICK WAS HERE', 0, 0, 21, 0, C.ink, 'Display'); }, 1);
    }
  }
  /* what he has had from you so far, in a heap where you can see it */
  const HEAP = [[0, 0], [-18, 1], [18, 0], [-9, -13], [10, -14], [1, -27], [26, -13], [-16, -25]], HX = 122;
  function heap(g, t, n, hop) { for (let i = Math.min(8, n) - 1; i >= 0; i--) { const [x, y] = HEAP[i]; at(g, HX + x, -69 + y - hop * (1 + 0.3 * F.hash(i * 3)) * 16, F.hash(i * 5 + 2) * 0.8 + hop * F.hash(i) * 0.7, 0.5, () => D.candy.draw(g)); } }

  /* ================================================================ HANDS
     Bags of sand with somebody's handwriting on them. Every one is drawn round its own 0,0; the arm finds it. */
  const PEN = { w: [2.6, 7.6], shade: 1, ink: C.ink, blunt: 1.05 };
  function buildHands() {
    seed(202000); H = {};
    H.tray = form('-34,-4 -10,-13 26,-12 56,-3 70,18 62,46 34,60 0,54 -26,40 -40,18', { w: [2.6, 8], shade: 1.1, rough: 0.6 });
    H.trayFe = merge(blot('74,-10! 58,14 62,32 36,40 20,52 -10,48! -20,80! 90,80! 100,-10!', { rough: 0.8 }), feather('66,4 58,16 62,32 36,40 20,52 -8,48', { n: 12, len: [7, 18], w: 6, dir: -2.3 }));
    H.palm = form('-58,-90 -24,-108 30,-107 63,-88 75,-54 68,-20 34,-9 0,-8 -34,-10 -65,-18 -75,-52', { w: [3, 8.5], shade: 1, rough: 0.7 });
    H.palmFe = merge(blot('80,-100! 62,-84 66,-60 52,-40 60,-22 40,-4! 60,6! 100,0!', { rough: 0.8 }), feather('60,-88 66,-60 52,-40 60,-22 44,-8', { n: 9, len: [6, 15], w: 6, dir: Math.PI + 0.4 }));
    // a parking space for a candy, in his own red pen: every second stitch of its outline
    const dash = []; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.16, q = (b, w) => `${Math.cos(b) * 20},${Math.sin(b) * 20},${w}`; dash.push(`${q(a, 3)} ${q(a + 0.36, 4.8)} ${q(a + 0.72, 3)}`); } for (const d of [-1, 1]) dash.push(`${d * 23},-7,3 ${d * 31},-12,4.6 ${d * 38},-17,3`, `${d * 42},-11,3 ${d * 38},-2,4.6 ${d * 41},9,3`, `${d * 23},7,3 ${d * 31},11,4.6 ${d * 38},16,3`); H.slot = all(dash, brush, { rough: 0.4, step: 3 });
    H.fist = form('-68,-30 -52,-52 -18,-59 18,-59 52,-52 69,-32 78,4 70,40 42,57 0,61 -42,57 -70,38 -77,4', { w: [3.4, 9.5], shade: 1, rough: 0.8 });
    H.fistFe = merge(blot('90,-60! 60,-46 64,-14 54,10 62,30 44,44 30,70! 100,80!', { rough: 0.9 }), feather('58,-48 64,-14 54,10 62,30 44,44 34,60', { n: 12, len: [8, 20], w: 7, dir: Math.PI + 0.3 }));
    H.grab = form('-58,-14 -63,-46 -48,-82 -16,-97 20,-97 50,-82 62,-46 57,-14', { w: [3.2, 9], shade: 0.9, rough: 0.7 });
    H.open = form('-44,8 -53,-30 -47,-72! -20,-86 18,-86 47,-70! 53,-34 45,8 20,20 -20,20', { w: [2.8, 8], shade: 0.9, rough: 0.7 });
    H.openFe = merge(blot('60,-90! 34,-70 42,-46 26,-24 34,-4 14,24! 70,40!', { rough: 0.8 }), feather('36,-74 42,-46 26,-24 34,-4 18,18', { n: 9, len: [7, 18], w: 6, dir: Math.PI + 0.3 }));
  }
  const nail = (g, x, y, a, w) => at(g, x, y, a, 1, () => { dot(g, 0, 0, w * 0.32, w * 0.4, C.ink); dot(g, 0, 0.4, w * 0.32 - 2.2, w * 0.4 - 2.4, C.pale); });
  /* palm up at his shoulder, seen from the side. 0,0 is where the candy lies */
  function tray(g, between) {
    const o = { ...PEN, w: [2.4, 7], shade: 1.1 }; tube(g, [[-4, 2, 24], [-44, -8, 26], [-70, -30, 20]], C.accent, o); tube(g, [[-4, 8, 28], [-50, 4, 30], [-78, -10, 24]], C.accent, o); tube(g, [[-2, 15, 31], [-52, 15, 32], [-82, 6, 25]], C.accent, o); tube(g, [[0, 24, 31], [-46, 28, 32], [-74, 22, 25]], C.accent, o);
    H.tray.black(g, C.ink); if (between) between();
    H.tray.inn.fill(g, C.accent); H.tray.within(g, () => H.trayFe.fill(g, C.ink)); line(g, [[46, -9, 0.6], [57, 4, 3.4], [58, 18, 0.6]], C.ink); line(g, [[-28, 8, 0.6], [0, 2, 3], [30, 8, 0.8]], C.ink);
  }
  function trayThumb(g) { limb(g, [[46, 12, 33], [36, -16, 33], [14, -36, 26]], { ...PEN, w: [2.4, 7], shade: 0.9, blunt: 1.1 }); nail(g, 13, -38, -0.75, 25); line(g, [[40, -4, 0.6], [30, -2, 3], [24, -8, 0.6]], C.ink); }
  /* a fist with its knuckles in your face. word: one letter each. index 0..1 that finger stands up, thumb 0..1 it sticks out (turn the lot by a quarter and it is a thumbs up) */
  function fist(g, word, o = {}) {
    const up = clamp(o.index || 0), out = clamp(o.thumb || 0); if (out > 0.02) tube(g, [[-44, 18, 42], [lerp(-62, -96, out), lerp(36, 8, out), 40], [lerp(-30, -132, out), lerp(48, 0, out), 33]], C.accent, PEN);
    H.fist.draw(g, C.accent, C.ink); H.fist.within(g, () => H.fistFe.fill(g, C.ink));
    if (out <= 0.02) { limb(g, [[-58, 14, 34], [-58, 44, 37], [-12, 50, 32]], { ...PEN, shade: 1.3 }); nail(g, -7, 49, 1.5, 31); line(g, [[-66, 36, 0.6], [-54, 38, 3], [-46, 30, 0.6]], C.ink); }
    [[-47, 33], [-15.5, 35], [16, 34.5], [46, 30]].forEach(([x, w], i) => {
      const y = i === 3 ? 4 : i ? 0 : 2; if (!i && up > 0.02) { limb(g, [[x, 6, w], [x - 1, lerp(-30, -66, up), w * 1.02], [x + 1, lerp(-20, -108, up), w * 0.88]], PEN); if (up > 0.6) { nail(g, x + 1, -109, 0, w); line(g, [[x - 11, -70, 0.6], [x, -66, 3], [x + 11, -70, 0.6]], C.ink); line(g, [[x - 11, -36, 0.6], [x, -32, 3], [x + 11, -36, 0.6]], C.ink); } say(g, word[i], x, lerp(-13, -10, up), 26, 0, C.ink, 'Display'); return; }
      tube(g, [[x, -36 + y, w], [x, -8 + y, w * 1.06], [x, 20 + y, w * 0.98]], C.accent, { ...PEN, round: 1 }); line(g, [[x - w * 0.3, -40 + y, 0.6], [x, -46 + y, 3], [x + w * 0.3, -40 + y, 0.6]], C.ink); say(g, word[i], x, -11 + y, 26, 0, C.ink, 'Display');
    });
    if (out > 0.02) { nail(g, -136, lerp(48, 0, out), -1.57, 32); line(g, [[-96, -6, 0.6], [-92, 6, 3.4], [-97, 18, 0.6]], C.ink); }
  }
  /* a raised hand, its inside to you. 0,0 is the wrist, the thumb is on the left. h: curl [4], spread, thumb angle */
  const ROOT = [[-35, -74, 28, 27, 23], [-12, -82, 30, 31, 25], [13, -80, 29, 29, 24], [36, -67, 24, 22, 19]];
  const WIDE = { curl: [0, 0, 0, 0.06], spread: 1.05, thumb: -1.05 }, LIMP = { curl: [0.32, 0.42, 0.5, 0.56], spread: 0.35, thumb: -0.5 }, SHUT = { curl: [1, 1, 1, 1], spread: 0, thumb: 0.6 };
  function paw(g, h, between) {
    const tip = ROOT.map(([x, y, w, a, b], i) => { const u = clamp(h.curl[i]), r = h.spread * (i - 1.45) * 0.2, c = Math.cos(u * 1.4), d = Math.cos(u * 3), dx = Math.sin(r), dy = -Math.cos(r), mx = x + dx * a * c, my = y + dy * a * c; return { x, y, w, u, dx, dy, mx, my, ex: mx + dx * b * d, ey: my + dy * b * d }; });
    H.open.black(g, C.ink); if (between) between(); H.open.inn.fill(g, C.accent); H.open.within(g, () => H.openFe.fill(g, C.ink)); line(g, [[-30, -46, 0.8], [-10, -40, 3.4], [0, -20, 3], [-6, 6, 0.8]], C.ink); line(g, [[-26, -64, 0.6], [4, -57, 3], [26, -62, 0.6]], C.ink);
    for (const q of [tip[3], tip[2], tip[1], tip[0]]) { limb(g, [[q.x - q.dx * 10, q.y - q.dy * 10, q.w], [q.mx, q.my, q.w * 1.04], [q.ex, q.ey, q.w * 0.9]], PEN); line(g, [[q.mx - q.w * 0.32, q.my, 0.6], [q.mx, q.my + 3, 2.8], [q.mx + q.w * 0.32, q.my, 0.6]], C.ink); if (q.u > 0.6) nail(g, q.ex, q.ey, Math.PI, q.w * 0.9); }
    for (const [x, y] of [[-24, -80], [0.5, -84], [25, -76]]) line(g, [[x - 0.6, y - 9, 6.4], [x, y + 5, 3.6], [x + 0.8, y + 17, 0.5]], C.ink);
    const a = h.thumb, jx = -34 + Math.sin(a) * 34, jy = -22 - Math.cos(a) * 34; tube(g, [[-22, -8, 34], [jx, jy, 31], [jx + Math.sin(a + 0.2) * 27, jy - Math.cos(a + 0.2) * 27, 24]], C.accent, PEN); dot(g, -20, -6, 15, 14, C.accent); line(g, [[jx - 9, jy + 2, 0.6], [jx, jy + 5, 3], [jx + 9, jy + 1, 0.6]], C.ink);
  }
  /* four fingers over an edge, which is y 0. back 0..1: and the rest of the hand behind it */
  function hook(g, t, word, back, between) {
    if (back > 0.05) { H.grab.black(g, C.ink); if (between) between(); H.grab.inn.fill(g, C.accent); for (const [x, y] of [[-31, -40], [0, -45], [30, -40]]) line(g, [[x - 3, y - 26, 0.6], [x - 1, y - 10, 3.4], [x, y + 4, 0.8]], C.ink); }
    [[-46, 32], [-15.5, 34], [15.5, 33], [45, 29]].forEach(([x, w], i) => { const q = Math.sin(t * 23 + i * 1.3) * 0.6, l = i === 3 ? 15 : i ? 21 : 18; tube(g, [[x, -26, w], [x, -4 + q, w * 1.06], [x + 1, l - 4 + q, w * 0.94]], C.accent, { ...PEN, round: 1 }); say(g, word[i], x, -19 + q, 19, 0, C.ink, 'Display'); nail(g, x + 1, l + 1 + q, 0, w); line(g, [[x - 9, -5 + q, 0.5], [x, -8 + q, 2.4], [x + 9, -5 + q, 0.5]], C.ink); });
  }
  /* the open palm at the edge of your page. 0,0 is on the edge. curl [index .. little]: they come up, and what was written on their backs comes up with them */
  function toll(g, t, h, between) {
    const o = PEN, D4 = [[-47, 33, 27, 30, -0.1], [-15.5, 35, 31, 34, -0.02], [16.5, 34.5, 30, 33, 0.05], [47, 31, 24, 26, 0.14]].map(([x, w, l1, l2, r], i) => { const c = clamp(h.curl[i]), a = 0.1 + c * 1.38, b = a + 0.06 + c * 1.66, f = 0.92, u = 0.6, y = -20, y1 = y + l1 * (Math.cos(a) * f - Math.sin(a) * u), y2 = y1 + l2 * (Math.cos(b) * f - Math.sin(b) * u), k = r * h.spread; return { x, y, w, c, x1: x + k * l1, y1, x2: x + k * (l1 + l2 * Math.max(0, Math.cos(b))), y2 }; });
    const flat = 1 - h.air; if (flat > 0.02) for (const q of D4) dot(g, q.x2 + 10, Math.max(q.y2, q.y + 14) + 4, q.w * 0.55 * flat, 15 * flat, C.ink); if (flat > 0.02) g.fillRect(-60, 0, 128, 12 * flat);
    tube(g, [[-46, -60, 41], [lerp(-82, -78, h.thumb), lerp(-46, -76, h.thumb), 39], [lerp(-100, -68, h.thumb), lerp(-18, -100, h.thumb), 31]], C.accent, o); line(g, [[-92, -40, 0.6], [-82, -32, 3], [-72, -34, 0.6]], C.ink);
    H.palm.black(g, C.ink); if (between) between(); H.palm.inn.fill(g, C.accent); H.palm.within(g, () => H.palmFe.fill(g, C.ink)); dot(g, -62, -52, 9, 17, C.accent, 0.1);
    line(g, [[-38, -102, 0.8], [-27, -74, 4.4], [-42, -24, 1]], C.ink); line(g, [[-52, -98, 0.6], [-24, -104, 3], [2, -101, 0.6]], C.ink); at(g, 19, -58, 0.03, 0.9, () => H.slot.fill(g, C.hot));
    if (h.load) h.load(g); for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) if (Math.max(D4[a].c, D4[b].c) < 0.5) { const x = (D4[a].x + D4[b].x) / 2; line(g, [[x - 2, -44, 0.6], [x - 0.6, -34, 3], [x, -22, 5.4]], C.ink); }      // the gaps run on into the hand a little
    for (const q of D4) {
      const far = () => { tube(g, [[q.x1, q.y1, q.w * 1.02], [q.x2, q.y2, q.w * 0.88]], C.accent, { ...o, round: 1 }); const n = smooth(0.3, 0.5, q.c) * (1 - smooth(0.7, 0.86, q.c)); if (n > 0.1) at(g, q.x2, q.y2, 0, n, () => nail(g, 0, 0, Math.PI, q.w)); };
      if (q.c < 0.3) { limb(g, [[q.x, q.y - 6, q.w], [q.x1, q.y1, q.w * 1.04], [q.x2, q.y2, q.w * 0.9]], o); line(g, [[q.x - q.w * 0.36, q.y + 1, 0.6], [q.x, q.y + 4, 3.2], [q.x + q.w * 0.34, q.y + 1, 0.6]], C.ink); line(g, [[q.x1 - q.w * 0.32, q.y1 + 2, 0.5], [q.x1, q.y1 + 5, 2.6], [q.x1 + q.w * 0.3, q.y1 + 2, 0.5]], C.ink); }
      else if (q.c < 0.56) { limb(g, [[q.x, q.y - 6, q.w], [q.x1, q.y1, q.w * 1.04]], o); far(); }
      else { far(); tube(g, [[q.x, q.y + 8, q.w], [q.x1, q.y1 - 2, q.w * 1.06]], C.accent, { ...o, round: 1 }); const k = smooth(0.66, 0.84, q.c); if (k > 0.35) at(g, (q.x + q.x1) / 2, (q.y + 8 + q.y1) / 2 - 2, 0, 1, () => say(g, 'MINE'[D4.indexOf(q)], 0, 0, 27, 0, C.ink, 'Display'), k); }
    }
  }

  /* ================================================================ BRICK
     Sitting, his head hangs at scene HEAD; standing, at TALL. Head space: 0,0 is between his eyes.
       x y lean size   the wall      shrug [left, right] lifts a shoulder      slump 0..1 the wall comes down
       head [x, y] turn big    top bot [l, r] lids, ang their slant, pupil, wide      lead [x, y, weight]      cross 1 cross-eyed      wince [l, r]
       brow [[up, slant (+ angry)] x 2]      gloom 0..1 his own shadow comes down over his eyes
       mouth w l r top open skew    lip how far it sticks out    tooth, tongue, wrap 1 some paper sticks out, milk how long the drips are, slip the milk slides, cheek a candy in it (-1..1)
       k [scales, fist, open, hook]: what the right hand is; the largest wins      hand, wrist, hs size, elbow, bow; rel [head, desk]: what it goes up with when he stands
       back 1 the arm goes behind his head      over 1 it comes down over the page      index, thumb, pencil      toss 0..1
       loose [x, y, turn, 1] a candy in the air
       page 1 the left hand is on your page, curl of its fingers, beck 0..1 it beckons, give 1 it is full of candy
       tilt rise of the desk, duck 1 he is behind it, crack seconds since it broke      sweat, tear, calm 1 it is over, and he is glad */
  const HEAD = [0, -193, 0.93], TALL = [0, -238, 1.03], SCALES = [1, 0, 0, 0], FIST = [0, 1, 0, 0], OPEN = [0, 0, 1, 0], HOOK = [0, 0, 0, 1];
  const SELF = {
    idle: {
      x: 0, y: 0, lean: 0, size: 1, shrug: [0, 0], slump: 0, head: [0, 0], turn: 0, big: 1, top: [0.36, 0.42], bot: [0, 0], ang: [0, 0], pupil: 0.42, wide: 0, lead: [0, 0, 0], cross: 0, wince: [0, 0], brow: [[0, 0], [0, 0]], gloom: 0,
      mouth: { w: 42, l: 2, r: -1, top: 0, open: 0, skew: 0 }, lip: 1, tooth: 0, tongue: 0, wrap: 0, milk: 1, slip: 0, cheek: 0,
      k: SCALES, hand: [184, -226], wrist: -0.06, hs: 0.92, elbow: [226, -110], bow: 8, rel: [1, 0], back: 0, over: 0, fingers: SHUT, index: 0, thumb: 0, pencil: 0, toss: 1, loose: [182, -230, 0, 0],
      page: 1, curl: 0, beck: 1, give: 0, tilt: 0, rise: 0, duck: 0, crack: 0, sweat: 0, tear: 0, calm: 0, acts: 1,
    },
    /* flicks it up, catches it with the paper on, shuts his eyes, and points at who it belongs to. Every other bite one eye looks whether you are still watching */
    smug: (mt, t, s) => {
      const E = clamp(s.enraged || 0), u = clamp((mt - 0.16) / 0.3), had = smooth(0.44, 0.56, mt), chew = had * Math.sin(t * 5.2), k = (mt + 0.4) % 3.1, spy = had * smooth(2, 2.12, k) * (1 - smooth(2.86, 2.98, k));
      return {
        x: -6, lean: -0.018, shrug: [0, 16], head: [-8, -7 + chew * 1.6], turn: lerp(-0.075, -0.13, had) + chew * 0.008, top: [lerp(0.3, 0.26, spy), lerp(0.3, 0, had)].map((v, i) => (i ? v : v * Math.max(1 - had, spy))), bot: [lerp(lerp(0.1, 0.96, had), 0.3, spy), lerp(0.1, 0.96, had)], brow: [[lerp(8, 15, had) + 5 * spy, -0.2], [lerp(14, 19, had), -0.28]], lead: [0, 0.3, 0.3],
        mouth: { w: lerp(45, 56, had), l: lerp(-9, -21, had), r: lerp(-17, -27, had), top: lerp(3, 9, had), open: mt < 0.46 && mt > 0.14 ? 20 : 8 + 4 * chew, skew: 0.12 }, lip: 0.85, tooth: had, wrap: had, cheek: had * (1.7 + 0.2 * chew),
        k: mt < 0.36 ? SCALES : FIST, hand: track(mt, [[0, [184, -226]], [0.1, [186, -208]], [0.17, [182, -250], true], [0.3, [188, -240]], [0.5, [210 + 10 * E, -150 - 18 * E]]]), hs: lerp(0.92, 0.8, smooth(0.3, 0.5, mt)), elbow: track(mt, [[0.17, [226, -110]], [0.5, [252, -44]]]), wrist: mt < 0.36 ? -0.06 : 0.1 - 0.04 * chew, bow: 14, thumb: smooth(0.4, 0.52, mt),
        loose: [lerp(172, 0, u), lerp(-262, -124, u) - Math.sin(u * Math.PI) * 88, u * 9, mt > 0.16 && u < 1 ? 1 : 0], toss: 0, beck: 0.5,
      };
    },
    /* it hurts. he scratches the flat bit with the end of a pencil that used to be longer */
    think: (mt, t) => { const q = Math.sin(t * 9) * (Math.sin(t * 1.7) > -0.2 ? 1 : 0); return {
      x: 4, head: [6, 2], turn: 0.06, top: [0.12, 0.26], ang: [0, 0.06], lead: [0.45, -0.95, 0.92], brow: [[13, -0.12], [-3, 0.1]], mouth: { w: 26, l: 3, r: 0, top: 1, open: 0, skew: 0.7 }, lip: 0.8, tongue: 0.9,
      k: FIST, hand: [128 + q * 5, -300 + Math.abs(q) * 3], wrist: -0.62 + q * 0.05, hs: 0.68, elbow: [240, -196], bow: 18, pencil: 1, shrug: [0, 14], toss: 0, beck: 0.3, sweat: 0.3,
    }; },
    /* nobody has taken anything from him before */
    rattled: (mt, t) => { const j = Math.sin(t * 37) * 1.3; return {
      x: j, y: track(mt, [[0, 6], [0.05, 9], [0.12, -9], [0.24, -4]]), shrug: track(mt, [[0, [-8, -8]], [0.05, [-10, -10]], [0.13, [58, 44], true], [0.28, [48, 30]]]), head: track(mt, [[0, [0, 10]], [0.05, [0, 14]], [0.13, [0, -6], true], [0.28, [0, 6]]]), turn: -0.03, top: [-0.08, -0.08], wide: 1, pupil: 0.2, brow: [[21, -0.2], [24, -0.24]], mouth: { w: 19, l: 1, r: 1, top: -3, open: 13 + Math.sin(t * 29) * 1.5, skew: 0 }, lip: 0.85, milk: 1.5,
      k: OPEN, hand: [194 + j, -222], wrist: 0.12, hs: 0.84, elbow: [246, -110], fingers: WIDE, loose: [180 + 26 * mt, -262 - 330 * mt + 640 * mt * mt, mt * 11, mt < 1.1 ? 1 : 0], toss: 0,
      curl: -0.1, beck: 0, rise: track(mt, [[0, 34], [0.22, 0]]), sweat: 0.8, acts: 0,
    }; },
    /* he goes round. the arm goes up by itself: fifth position, for the third time */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.5, 1.25, mt) * 0.55, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 33) : 0;
      return {
        x: (-14 - 16 * b) * k + w * 1.5, y: -4, lean: (-0.05 - 0.07 * b) * k, shrug: [-14, 34], head: [(-14 - 20 * b) * k + w * 2, 12 * b], turn: (-0.14 - 0.2 * b) * k + w * 0.012, top: [0.2, -0.06], wince: [1, 0], pupil: 0.24, wide: 0.8 * b, brow: [[-8, 0.26], [20 + 8 * b, -0.3]], lead: [0.4 + 0.5 * Math.cos(t * 8), 0.5 * Math.sin(t * 8), 1],
        mouth: { w: 40, l: 14, r: -4, top: -4, open: 16 + 14 * b + w, skew: -0.4 }, lip: 0.7, tooth: 1, milk: 1.7, slip: -20 * b * k, cheek: 0,
        k: OPEN, hand: [128, -306], wrist: -2.15 + w * 0.05, hs: 0.78, elbow: [232, -276], bow: -26, fingers: LIMP, toss: 0, curl: 0.42, beck: 0, sweat: 0.6 * b, acts: 0,
      };
    },
    /* the smallest wall in the school, and he is behind it. Nose over the edge, a hand on either side: he was here */
    dread: (mt, t) => { const j = Math.sin(t * 36) * 1.2; return {
      x: j * 0.6, y: track(mt, [[0, -8], [0.07, -20], [0.17, 92], [0.27, 82]]), size: 0.98, shrug: [34, 34], head: [j * 0.5, 11], top: [-0.08, -0.08], wide: 1, pupil: 0.2, brow: [[23, -0.22], [26, -0.26]], mouth: { w: 24, l: 6, r: 6, top: 0, open: 4, skew: 0 }, milk: 1.3,
      k: mt < 0.09 ? OPEN : HOOK, fingers: WIDE, hand: mt < 0.09 ? [190, -190] : [122, -68], wrist: 0, hs: 0.86, elbow: [230, -120], rel: [0, 1], toss: 0, page: mt < 0.09 ? 1 : 0, duck: mt < 0.09 ? 0 : 1, rise: track(mt, [[0.06, 26], [0.2, 12]]), tilt: Math.sin(t * 34) * 0.007, sweat: 1, acts: 0, beck: 0,
    }; },
    windup: (mt, t) => { const j = Stage.calm ? 0 : smooth(0, 0.8, mt); return {
      x: -14, lean: -0.05, shrug: [0, 38], head: [-16, 14], turn: -0.05, big: 1.07, top: [0.36, 0.36], ang: [0.14, 0.14], pupil: 0.3, brow: [[-8, 0.16], [-8, 0.16]], gloom: 0.9, mouth: { w: 46, l: 5, r: 5, top: 0, open: 0, skew: 0 }, lip: 0.75, milk: 1.2,
      k: FIST, hand: track(mt, [[0, [184, -190]], [0.12, [190, -164]], [0.36, [158, -278]], [0.5, [160, -266]], [9, [160, -266]]]).map((v, i) => v + Math.sin(t * (45 - i * 6)) * 1.8 * j), wrist: 0.08, hs: 0.94, elbow: track(mt, [[0.1, [240, -92]], [0.36, [258, -164]]]), toss: 0, curl: 1, beck: 0, tilt: -0.03, acts: 0,
    }; },
    /* it is the noise he does not like. see his eyes */
    attack: (mt, t) => ({
      x: track(mt, [[0, -14], [0.2, 10], [0.3, -10, true], [1.1, 0]]), lean: track(mt, [[0, -0.05], [0.2, -0.09], [0.3, 0.085, true], [0.72, 0.06], [1.1, 0]]), shrug: track(mt, [[0, [0, 38]], [0.2, [-6, 58]], [0.3, [40, -22], true], [0.72, [30, -16]], [1.1, [0, 0]]]),
      head: track(mt, [[0, [-16, 14]], [0.2, [2, -8]], [0.3, [-14, 26], true], [0.72, [-10, 16]], [1.1, [0, 0]]]), turn: track(mt, [[0, -0.05], [0.2, 0.05], [0.3, -0.09, true], [1.1, 0]]), big: track(mt, [[0, 1.07], [0.2, 1], [0.3, 1.13, true], [0.72, 1.07], [1.1, 1]]),
      top: track(mt, [[0.22, [0.34, 0.34]], [0.3, [1, 1], true], [0.56, [1, 1]], [0.7, [0.3, 0.44]]]), bot: track(mt, [[0.22, [0, 0]], [0.3, [0.4, 0.4], true], [0.56, [0.4, 0.4]], [0.7, [0, 0]]]), brow: track(mt, [[0.2, [[-8, 0.16], [-8, 0.16]]], [0.3, [[-6, -0.1], [-6, -0.1]], true], [0.56, [[-4, -0.1], [-4, -0.1]]], [0.8, [[6, -0.08], [8, -0.1]]]]), gloom: track(mt, [[0.2, 0.9], [0.3, 0, true]]),
      mouth: { w: track(mt, [[0.2, 46], [0.3, 22, true], [1, 38]]), l: 3, r: 2, top: 0, open: track(mt, [[0.2, 0], [0.3, 7, true], [0.8, 2]]), skew: 0 }, lip: 0.8, milk: 1.4,
      k: mt < 0.94 ? FIST : SCALES, hand: track(mt, [[0, [160, -266]], [0.2, [188, -300]], [0.3, [84, -16], true], [0.72, [86, -14]], [1.12, [184, -226]]]), hs: track(mt, [[0, 0.94], [0.2, 0.9], [0.3, 1.36, true], [0.72, 1.3], [1.12, 0.92]]), wrist: track(mt, [[0.2, 0.16], [0.3, -0.05, true], [1.1, -0.06]]), elbow: track(mt, [[0, [266, -150]], [0.2, [278, -214]], [0.3, [210, -128], true], [0.72, [212, -124]], [1.12, [226, -110]]]), rel: track(mt, [[0.2, [1, 0]], [0.3, [0, 0], true], [0.72, [0, 0]], [1.1, [1, 0]]]), over: mt > 0.255 && mt < 0.86 ? 1 : 0, toss: 0,
      curl: track(mt, [[0.27, 1], [0.32, -0.1, true], [0.8, 0]]), beck: 0, rise: track(mt, [[0.29, 0], [0.31, 40, true], [0.42, 0]]), acts: 0,
    }),
    /* Shh */
    roar: (mt, t) => { const k = smooth(0.08, 0.36, mt), j = Stage.calm ? 0 : 1; return {
      y: 4, size: 1.07, shrug: [34, 34], head: [Math.sin(t * 51) * 1.6 * j, track(mt, [[0, -8], [0.1, -15], [0.32, 26], [0.44, 22]])], big: 1 + 0.17 * k, top: [0.3, 0.34], ang: [0.08, 0.08], pupil: 0.3, lead: [0, 0.2, 1], brow: [[-3, 0.08], [6, 0]], gloom: 0.62, mouth: { w: 15, l: 0, r: 0, top: -4, open: 6 + Math.sin(t * 24) * 1.6, skew: 0 }, lip: 0.9, milk: 1.4,
      k: FIST, hand: [38, -20 + (1 - k) * 60], wrist: 0.02, hs: 0.82, elbow: [214, -10], bow: 20, index: 1, toss: 0, curl: 1, beck: 0, rise: 8 + 4 * Math.sin(t * 31) * j, tilt: 0.012 * Math.sin(t * 27) * j, acts: 0,
    }; },
    /* the desk gives in before he does. then he sits on the floor and can breathe */
    dying: (mt, t) => {
      const fall = track(mt, [[0.56, 0], [0.74, 66], [0.82, 56], [0.9, 64]]), out = smooth(0.95, 1.9, mt), glad = smooth(1.5, 2.2, mt), br = Math.sin(t * 1.5);
      return {
        x: 0, y: fall - 6 * (1 - smooth(0, 0.3, mt)), slump: out * (0.86 + 0.08 * br), shrug: [lerp(30, 0, smooth(0.1, 0.5, mt)), lerp(30, 0, smooth(0.1, 0.5, mt))], head: [0, -8 * (1 - smooth(0, 0.3, mt)) + out * 8 - glad * 2 * br], turn: lerp(-0.08, 0, smooth(0, 0.3, mt)) + glad * 0.07,
        top: track(mt, [[0.1, [-0.08, -0.08]], [0.92, [-0.05, -0.05]], [1.2, [1, 1]], [1.62, [1, 1]], [1.85, [0.34, 0.38]]]), bot: [0.3 * glad, 0.34 * glad], wide: 1 - smooth(0.9, 1.1, mt), pupil: lerp(0.22, 0.46, out), lead: [0, 0.3 + 0.2 * glad, 0.8], brow: [[lerp(18, 10, out), -0.2], [lerp(20, 13, out), -0.24]],
        mouth: { w: track(mt, [[0.9, 24], [1.1, 17], [1.6, 20], [2.1, 50]]), l: lerp(4, -17, glad), r: lerp(4, -22, glad), top: lerp(0, 5, glad), open: track(mt, [[0.5, 3], [0.62, 16], [0.9, 8], [1.15, 14], [1.55, 9], [2.1, 17]]), skew: 0 }, lip: 0.85, tooth: glad, milk: 1.2,
        k: mt < 0.6 ? OPEN : FIST, hand: track(mt, [[0, [198, -160]], [0.56, [198, -160]], [0.74, [214, -210]], [1.3, [206, -40]], [1.7, [200, -40]], [2.05, [170, -128], true]]), hs: 0.78, elbow: track(mt, [[0.56, [252, -70]], [0.74, [256, -140]], [1.3, [248, -20]], [2.05, [244, -22]]]), wrist: mt < 0.6 ? 0.1 : mt < 1.5 ? 0.3 : lerp(0.3, Math.PI / 2, smooth(1.5, 1.9, mt)), fingers: WIDE, thumb: smooth(1.62, 1.9, mt), toss: 0, rel: [0, 0],
        curl: track(mt, [[0.5, 0.1], [0.74, -0.1], [1.2, 0.8], [1.6, 0.1]]), give: smooth(1.35, 1.75, mt), beck: 0, crack: Math.max(0, mt - 0.55), sweat: 0, tear: glad, calm: smooth(0.62, 1.1, mt), acts: 0,
      };
    },
    /* somebody has crossed him out. he is trying to see what it says */
    crossed: (mt, t) => { const q = track(mt, [[0, [0, 0, 0]], [0.06, [30, 20, 0.17], true], [0.16, [10, 8, 0.05]], [0.24, [13, 10, 0.07]]]), lipQ = mt > 0.9 ? Math.sin(t * 27) * 0.8 : 0; return {
      x: q[0] * 0.5, lean: q[2] * 0.7, shrug: [40, -6], head: [q[0], q[1]], turn: q[2], top: [0.04, 0.06], pupil: 0.34, wide: 0.5, cross: 1, brow: [[14, -0.24], [2, 0.14]], mouth: { w: 30, l: 9, r: 9, top: 0, open: 0, skew: 0 }, lip: 1.5 + lipQ * 0.05, milk: 1.3,
      k: FIST, hand: [168, -134], wrist: -1.05, hs: 0.72, elbow: [240, -40], index: 1, toss: 0, curl: 0.18, beck: 0, rise: track(mt, [[0, 18], [0.16, 0]]), acts: 0,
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
    if (a > 0) p = mix(p, { lead: [-0.06, 0.9, 0.95], toss: 0, beck: 0.25, acts: 0 }, a);
    if (b > 0) p = mix(p, { top: [0.2, 0.24], pupil: 0.34, brow: [[9, -0.1], [12, -0.13]], mouth: { w: 37, l: 3, r: 3, top: 0, open: 0, skew: 0 }, lip: 0.8, k: FIST, hand: [186, -222], wrist: 0.02, hs: 0.68, elbow: [236, -112], bow: 10, rel: [1, 0], back: 0, index: 0, pencil: 0, cheek: 0, tongue: 0, sweat: 0.7, turn: 0, head: [2, 0] }, b);
    if (c > 0) p = mix(p, { x: 14, lean: 0.04, size: 0.98, shrug: [14, 30], head: [24 + j, -6], turn: 0.1, wide: 0.8, top: [0.02, 0.04], pupil: 0.27, brow: [[18, -0.2], [21, -0.24]], k: HOOK, hand: [172, -68], wrist: 0, hs: 0.86, elbow: [256, -150], rel: [0, 1], sweat: 1, curl: 0.4, beck: 0, tilt: -0.028 + j * 0.003, rise: 9 }, c);
    return p;
  }
  /* what he does when nobody does anything. 18.6 seconds: he weighs it, he looks at it, he leans over you until the lamp is behind him,
     he weighs it again, he licks his lip (it is not coming off), he breathes in, and the desk has something to say about that */
  function acts(t) {
    const k = (((t + 1.4) % 18.6) + 18.6) % 18.6, o = { h: 0, dip: 0, peer: 0, loom: 0, lick: 0, heave: 0, thud: 0, creak: 0, spin: 0 }, g = 980;
    for (const [a, h] of [[0.3, 26], [1.5, 32], [2.8, 24], [10.9, 30], [12.1, 26], [13.2, 74]]) {
      const v = Math.sqrt(2 * g * h), T1 = 2 * v / g, u = k - a; if (u < -0.24 || u > T1 + 0.6) continue;
      if (u < 0) o.dip = 10 * Math.sin((u + 0.24) / 0.24 * Math.PI * 0.5); else if (u < T1) { o.h = v * u - g * u * u / 2; o.dip = u < 0.1 ? lerp(10, -9, u / 0.1) : lerp(-9, 0, clamp((u - 0.1) / 0.16)); o.spin = u / T1 * (h > 60 ? TAU : 0.6); } else o.dip = 13 * Math.exp(-(u - T1) * 8) * Math.cos((u - T1) * 15) + 0;
    }
    o.peer = smooth(4.2, 4.7, k) * (1 - smooth(6, 6.4, k)); o.loom = smooth(6.6, 8, k) * (1 - smooth(9.7, 10.2, k)); o.lick = clamp((k - 14.7) / 1.15); if (o.lick >= 1) o.lick = 0;
    o.heave = smooth(16, 17.6, k) * (1 - smooth(17.78, 17.86, k)); o.thud = k > 17.84 ? Math.exp(-(k - 17.84) * 7) : 0;
    o.creak = Math.max(bump((k - 6.8) / 0.9), bump((k - 16.5) / 1.1)); return o;
  }
  function follow(rate) { let v = null, last = 0; return (t, to) => { const dt = t - last; last = t; if (v === null || dt < 0 || dt > 0.4) return (v = to); return (v += (to - v) * (1 - Math.exp(-dt * rate))); }; }

  // ---- the wall
  const WALL = '-204,-232 -197,-253 -166,-262! -60,-265 60,-265 166,-262! 197,-253 204,-232! 208,-150 203,-106! 176,-91 80,-85 0,-83 -80,-85 -176,-91 -203,-106! -208,-150', WAIST = -84, COURSE = 37, TOP = -262;
  function masonry(x0, x1, y0, rows, h, w, sd) {
    const Q = rnd(sd), out = [];
    for (let r = 0; r <= rows; r++) {
      const y = y0 + r * h; let x = x0;
      while (x < x1) { const e = Math.min(x1, x + w * Q.range(1.2, 2.6)); out.push(brush(`${x},${y + Q.range(-1, 1)},${Q.range(1, 2.6)} ${(x + e) / 2},${y + Q.range(-1.4, 1.4)},${Q.range(3.6, 5.4)} ${e},${y + Q.range(-1, 1)},${Q.range(1, 2.6)}`, { rough: 0.7, step: 12 })); if (e >= x1) break; x = e - 3; }
      if (r < rows) for (let c = x0 + (r % 2 ? w / 2 : 0); c < x1; c += w) out.push(brush(`${c + Q.range(-3, 3)},${y},${Q.range(2.4, 4)} ${c + Q.range(-2, 2)},${y + h * 0.5},${Q.range(3.4, 5)} ${c + Q.range(-3, 3)},${y + h},${Q.range(2, 3.6)}`, { rough: 0.6, step: 10 }));
    }
    return merge(...out);
  }
  /* one brick of the pattern, r courses down from the top of his shoulders, c along */
  const brickAt = (r, c) => { const x = -328 + 82 * c + (((r % 2) + 2) % 2 ? 0 : 41) + 3, y = TOP + r * COURSE + 3; return `${x},${y}! ${x + 76},${y + 1}! ${x + 75},${y + 31}! ${x + 1},${y + 31}!`; };
  function buildBrick() {
    seed(203000); B = { pose: steady(SELF, SPEED), look: F.gaze(300), sx: spring(230, 19), sl: spring(190, 15), sh: [spring(260, 20), spring(260, 20)], ax: spring(430, 34), ay: spring(270, 23), ex: spring(300, 25), ey: spring(230, 21), jowl: spring(150, 9), now: null, rest: follow(9), wasE: null, notAt: -99, spin: { x: 0, v: 0, t: 0, m: null, mt: 0 }, tur: { x: 0, y: null, v: 0, a: 0, t: 0, out: 1, key: '', look: { x: 0, y: 0 } } };
    const two = { idle: mix(SELF.idle, LOUD.idle, 1) }; for (const m in SELF) if (m !== 'idle') { const f = SELF[m]; two[m] = (mt, t, s) => Object.assign({}, f(mt, t, s), LOUD[m]); } B.tall = steady(two, { ...SPEED });
    B.wall = form(WALL, { w: [4, 10], shade: 0.9, rough: 1.1, step: 7 });
    B.mortar = masonry(-369, 370, TOP - COURSE * 6, 13, COURSE, 82, 31);
    // the shadow comes down the wall the way a wall comes down: brick by brick
    B.shade = blot('260,-225! 206,-225! 165,-224! 165,-188! 124,-188! 124,-151! 82,-151! 82,-114! 41,-114! 41,-60! 260,-60!', { rough: 1.4 });
    B.gone = blot(brickAt(0, 6), { rough: 1 }); B.lit = all([brickAt(2, 6), brickAt(3, 6)], blot, { rough: 1 }); B.dull = all([brickAt(1, 1), brickAt(3, 2), brickAt(0, 5), brickAt(2, 6), brickAt(-1, 3), brickAt(4, 5)], blot, { rough: 1 });
    B.pores = merge(spatter(-168, -205, 0, 7, 34, 9, 2, 5), spatter(-150, -130, 0, 7, 30, 8, 2, 6), spatter(-190, -165, 0, 7, 20, 5, 1.8, 7), spatter(140, -244, 0, 7, 24, 6, 1.9, 8));
    B.lines = all(['-150,-90,.6 -110,-98,4 -76,-88,.8', '-60,-86,.6 -20,-94,4 20,-86,.8'], brush, { rough: 0.6 });
    // head space: 0,0 is between his eyes
    B.head = form('-98,-84! 98,-84! 105,-34 109,14 115,58 113,93 97,117 60,127 0,131 -60,127 -97,117 -113,93 -115,58 -109,14 -105,-34', { w: [2.8, 8.6], shade: 0.8, rough: 0.8 });
    B.dark = blot('32,-94! 54,-62 30,-44 42,-26! 24,-14 12,2 16,16! 22,30 46,36 58,46! 68,56 74,72 68,88! 72,102 56,112 50,140! 150,140! 150,-94!', { rough: 0.9 }); B.darkFe = feather('36,-88 54,-62 30,-44 40,-26 24,-14 12,2 16,16 22,30 46,36 58,46 68,56 74,72 68,88 72,102 56,112 51,134', { n: 34, len: [8, 24], w: 7, dir: Math.PI + 0.15 });
    B.cheek = all(['111,22,.6 115,46,7 114,74,9 104,100,6 84,118,.8', '104,-20,.6 107,-2,4 109,10,.6'], brush, { rough: 0.6 });
    B.sides = merge(...[-1, 1].map((d) => { const f = (s) => s.split(' ').map((q) => { const [x, y] = q.replace('!', '').split(','); return `${d * x},${y}${q.endsWith('!') ? '!' : ''}`; }).join(' '); return merge(blot(f('130,-60! 98,0 95,26 104,48! 98,62 97,86 86,112! 74,140! 150,140! 150,-60!'), { rough: 0.8 }), brush(f('88,44,.8 82,64,5 86,84,.8'), { rough: 0.5 })); }));
    B.gloom = blot('-160,-190! 160,-190! 160,10! 118,8 84,13 58,18 34,12! 22,2 0,-4 -20,2! -34,13 -58,19 -84,14 -118,9 -160,12!', { rough: 1.1 }); B.gloomFe = all(['-52,14! -44,30! -36,12!', '-30,10! -25,20! -20,8!', '40,12! 47,28! 55,12!', '62,14! 66,22! 71,12!'], blot, { rough: 0.3 });
    B.hair = form('-97,-30! -102,-70 -104,-127! -60,-131 0,-130 60,-132 104,-128! 102,-70 97,-30! 89,-42 86,-64! 62,-74 30,-68 0,-72 -30,-67 -62,-73 -84,-62! -89,-42', { w: [2.8, 8.4], rough: 0.6, step: 5 }); B.hairSh = blot('34,-150! 50,-124 38,-100 56,-80 46,-60! 140,-10! 140,-150!', { rough: 0.8 });
    const hairs = []; for (let i = 0; i < 27; i++) { const x = -99 + i * 7.4; hairs.push(`${x},${-131 + F.hash(i) * 2},3.6 ${x + 2},${-113 + F.hash(i * 3) * 7},.5`); } for (let i = 0; i < 12; i++) hairs.push(`${-88 + i * 13},${-79 + F.hash(i * 7) * 4},.4 ${-87 + i * 13},${-93},2.8 ${-86 + i * 13},${-105 + F.hash(i * 5) * 6},.4`); B.hairLn = all(hairs, brush, { rough: 0.3 });
    B.under = merge(blot('-84,-66! -62,-76 -30,-70 0,-75 30,-71 50,-76! 46,-64 28,-61 0,-65 -28,-59 -60,-65 -80,-52! -86,-40', { rough: 0.5 }), feather('-82,-60 -62,-67 -30,-61 0,-66 40,-63', { n: 18, len: [5, 13], w: 5, dir: Math.PI / 2, flat: 1 }));
    B.shell = form('-28,1! -32,-9 -25,-23 -9,-32 9,-32 25,-23 32,-9 28,1! 0,4', { w: [2.2, 5.4], shade: 0.9, rough: 0.4, step: 3 }); B.shellLn = all(['-34,-9,1 -8,-11,2.8 12,-11,2.8 34,-9,1', '-27,-21,1 0,-22.5,2.8 27,-21,1', '-13,-11,1.6 -13,2,2.6', '8,-11,1.6 8,2,2.6', '-3,-22,1.6 -2,-12,2.4', '16,-21,1.4 18,-12,2.4', '-20,-20,1.4 -22,-11,2'], brush, { rough: 0.3, step: 4 }); B.shellSh = blot('16,-44! 13,-28 21,-20 15,-10 22,8! 44,8! 44,-44!', { rough: 0.5 });
    B.ear = form('0,-8 12,-20 28,-15 32,8 20,26 2,28', { w: [2.4, 6.5], rough: 0.5 }); B.earLn = brush('10,-6,.8 22,-3,4.6 16,14,1', { rough: 0.3 });
    B.brow = blot('-28,-9! -9,-10.5! 8,-10! 28,-9! 29,9! 6,10.4 -28,9.6!', { rough: 0.5 });
    B.nose = form('-17,30 -19,20 -11,11 0,8 11,11 19,20 17,30 8,35 -8,35', { w: [1.8, 6.4], shade: 0.8, rough: 0.4 });
    B.freckles = all(['-74,30', '-62,38', '-76,44', '-58,26', '-86,36'].map((q) => { const [x, y] = q.split(',').map(Number); return `${x - 2.4},${y} ${x},${y - 2.2} ${x + 2.4},${y} ${x},${y + 2.2}`; }), blot, { rough: 0.2 });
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
    q.a = a; q.loom = loom; q.br = br; q.blow = blow; q.toss = p.toss * (s.calm ? 0.4 : 1) * idle;
    const now = s.mood === 'attack' || s.mood === 'hurt' ? 14 : s.mood === 'crossed' || s.mood === 'dying' || s.mood === 'dread' ? 4 : 1;
    q.x = B.sx(t, p.x, key, 0, now) + buzz + side * 2.4 * idle; q.y = p.y - 7 * blow; q.lean = B.sl(t, p.lean, key, 0, now) + side * 0.007 * idle; q.size = p.size * (1 + br * 0.006 + heave * 0.03 + loom * 0.03); q.shrug = p.shrug.map((v, i) => B.sh[i](t, v, key, 0, now) + heave * 22 + br * 1.4); q.slump = p.slump; q.puff = br * 0.5 + heave * 2.4;
    const H0 = HEAD.map((v, i) => lerp(v, TALL[i], up)), Z = H0[2] / HEAD[2]; q.hz = H0[2] * p.big * (1 + loom * 0.13 - blow * 0.04); q.hx = H0[0] + p.x * 0.9 + buzz + p.head[0] * Z + side * 1.6 * idle; q.hy = H0[1] + q.y + p.head[1] * Z + late * -1.8 - heave * 9 + loom * 17 + w(a.thud) * 7 - (s.beat || 0) * 2.4; q.turn = p.turn + side * 0.012 * idle + w(a.peer) * 0.05 + loom * -0.035 + 0.01 * Math.sin(t * 0.7) * idle; q.gloom = Math.max(p.gloom, loom * 0.92);
    // the desk: one spring for how high, one for how crooked, one for everything that hangs from it
    q.rise = D.lift(t, p.rise + br * 1.6 + heave * 16 - w(a.thud) * 5 + up * 34, key); q.tilt = D.tilt(t, p.tilt + side * 0.011 * idle - 0.004 + heave * 0.012 + blow * 0.05, key); q.fan = D.fan(t, (p.tilt * 2 + q.lean * 2) + w(a.thud) * 0.16, key); q.hop = Math.max(0, p.rise - 10) / 30;
    // the hoop: every blow pushes it on
    const S = B.spin; { let dt = t - S.t; const fresh = s.mood === 'hurt' && (S.m !== 'hurt' || s.moodT < S.mt); S.t = t; S.m = s.mood; S.mt = s.moodT;
      if (dt <= 0 || dt > 0.4) { S.v = 0; S.x = s.mood === 'hurt' && s.moodT < 1.2 ? -TAU * outCubic((s.moodT + 0.02) / 1.2) : 0; if (dt === 0 && s.mood === 'hurt') S.v = -9 * (1 - clamp(s.moodT)); }
      else { if (fresh) S.v = Math.max(-26, S.v - 6 - 9 * s.hurt); S.x += S.v * dt; S.v *= Math.exp(-dt * 2.1); if (Math.abs(S.v) < 4.5) { const home = Math.round((S.x + S.v * 0.12) / TAU) * TAU; S.v += (home - S.x) * 60 * dt; S.v *= Math.exp(-dt * 7); } if (Math.abs(S.x) > 60) S.x %= TAU; } }
    q.spin = s.calm ? 0 : S.x; q.flare = s.calm ? 0 : clamp(Math.abs(S.v) / 10 - 0.1);
    // the right hand, wherever it is
    const place = ([x, y]) => [lerp(x, x * 1.08, up * p.rel[0]) + q.x * 0.6, lerp(y, TALL[1] + (y - HEAD[1]) * 1.1, up * p.rel[0]) - q.rise * p.rel[1] + q.y * 0.5 * (1 - p.rel[1]) + late * -1.6 * p.rel[0]], kinds = p.k; let kind = 0; for (let i = 1; i < 4; i++) if (kinds[i] > kinds[kind]) kind = i;
    q.kind = kind; { const h = place(p.hand), e = place(p.elbow); q.hand = [B.ax(t, h[0], key, 0, now), B.ay(t, h[1], key, 0, now)]; q.elbow = [B.ex(t, e[0], key, 0, now), B.ey(t, e[1], key, 0, now)]; } q.sag = clamp((B.jowl(t, q.hx, key) - q.hx) * 0.5, -13, 13); if (kind === 0) q.hand[1] += a.dip * q.toss;
    if (B.wasE !== null && E > 0.3 && B.wasE <= 0.3) B.notAt = t; B.wasE = E; if (t < B.notAt) B.notAt = -99;
    if (t < T.fire || t < T.flee) T.fire = T.flee = -99; if (T.own && t - T.fire > 1.2) { T.held += T.own; T.own = 0; D.lift(t, q.rise, key, -90); } if (s.hurt > T.blow + 0.2 && T.a && T.flee < T.t0) T.flee = t; T.blow = s.hurt;      // hurt him and it is yours again
    const see = B.look(s, t, q.hx, q.hy), peer = w(a.peer); q.eye = { x: lerp(lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, loom), 0.95, peer), y: lerp(lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.34, loom), -0.32, peer) }; { const u = t - T.fire, k = u >= 0 && u < 1.3 && (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think') ? smooth(0, 0.12, u) * (1 - smooth(1.05, 1.3, u)) : 0; if (k > 0) { q.eye.x = lerp(q.eye.x, u < 0.8 ? -0.9 : 0.6, k); q.eye.y = lerp(q.eye.y, 0.85, k); } } q.peer = peer; q.lick = idle > 0.6 ? a.lick : 0; q.creak = w(a.creak);
    q.pet = pet(s, t, q, key); return (B.now = q);
  }
  /* the wall gives, a little: shoulders go up, or everything comes down */
  const give = (q) => { const u = q.up, sl = q.slump, [a, b] = q.shrug, pf = q.puff * 0.006; return (x, y, o) => {
    const h = clamp((WAIST - y) / 178), e = Math.min(1.02, Math.abs(x) / 204), k = e * e * Math.sqrt(e); o[0] = x * (1 + pf * h * (1 - h * 0.4) - sl * 0.07 * h * h + u * 0.03 * h * (1 - k));
    o[1] = y + h * h * (k * (u * 96 + sl * 74) - (1 - k) * u * 30 + (1 - k) * sl * 10 - (x < 0 ? a : b) * smooth(46, 150, Math.abs(x))); }; };
  /* the bricks do not bend. A cloth like that is printed flat, and it runs on over his arms */
  const plan = (g, q, fn) => at(g, q.x, WAIST + q.y - q.up * 34, q.lean, q.size * (1 + 0.16 * q.up), () => { g.translate(0, -WAIST); fn(); });
  function cloth(g, q, tall) { if (tall) { B.dull.fill(g, C.deep); B.mortar.fill(g, C.hot); } else { B.pores.fill(g, C.ink); B.mortar.fill(g, C.ink); } }
  function wall(g, q) {
    const w = give(q), one = (tall) => { B.wall.draw(g, tall ? C.ink : C.hot, C.ink, w); B.wall.within(g, () => { cloth(g, q, tall); if (!tall) { B.gone.fill(g, C.ink); B.shade.fill(g, C.ink); B.lit.fill(g, C.hot); } }, w); };
    plan(g, q, () => {
      if (q.up <= 0.02) one(false); else if (q.up >= 0.98) one(true);
      else { one(false); g.save(); g.beginPath(); g.moveTo(-420, -420); const Y = lerp(-330, -60, q.up); for (let i = -10; i <= 10; i++) { const y = Math.round((Y + 14 * F.hash(i * 5)) / COURSE) * COURSE + (TOP % COURSE); g.lineTo(i * 41, y); g.lineTo(i * 41 + 41, y); } g.lineTo(420, -420); g.closePath(); g.clip(); one(true); g.restore(); }      // course by course the light goes out of him
    });
  }
  const onWall = (q, X, Y) => { const o = [0, 0], S = q.size * (1 + 0.16 * q.up); give(q)(X, Y, o); const x = o[0] * S, y = (o[1] - WAIST) * S, c = Math.cos(q.lean), n = Math.sin(q.lean); return [q.x + x * c - y * n, WAIST + q.y - q.up * 34 + x * n + y * c]; };
  const shoulder = (q, d) => onWall(q, d * 148, -226);
  /* a sleeve that was the right length two years ago */
  function sleeve(g, q, d, e) {
    const s0 = shoulder(q, d), tall = q.up > 0.5, dx = e[0] - s0[0], dy = e[1] - s0[1], n = Math.hypot(dx, dy) || 1, bow = d > 0 ? q.p.bow : -8, m = [lerp(s0[0], e[0], 0.5) - dy / n * -bow, lerp(s0[1], e[1], 0.5) + dx / n * -bow], z = 1 + 0.12 * q.up;
    const way = [[s0[0], s0[1], 80 * z], [m[0], m[1], 82 * z], [e[0], e[1], 76 * z]];
    tube(g, way, tall ? C.ink : C.hot, { w: [0, 0], blunt: 0.6, inside: (c, S, N) => { plan(c, q, () => cloth(c, q, tall)); if (!tall && d > 0) below(c, S, N, dy > 40 ? -0.06 : 0.14, 9); } }); ribbons(g, way, [4, 9.5], 0.4, tall ? C.hot : C.ink); if (tall) ribbons(g, way, [2.4, 7], 0.05, C.ink);
    tube(g, [[lerp(m[0], e[0], 0.72), lerp(m[1], e[1], 0.72), 84 * z], [e[0] + dx / n * 3, e[1] + dy / n * 3, 82 * z]], tall ? C.ink : C.deep, { w: [3, 8], ink: tall ? C.hot : C.ink, blunt: 0.3, inside: (c, S, N) => { const a = S[0], b = S[S.length - 1]; for (let i = -4; i <= 4; i++) { const u = i / 9 * a[2]; line(c, [[a[0] + N[0][0] * u, a[1] + N[0][1] * u, 2.4], [b[0] + N[0][0] * u, b[1] + N[0][1] * u, 3.6]], tall ? C.hot : C.ink); } } });
  }
  const below = (c, S, N, off, sd) => { const n = S.length, m = N[n >> 1], side = m[0] * 0.55 + m[1] * 0.83 > 0 ? 1 : -1; c.beginPath(); for (let i = 0; i < n; i++) { const k = side * S[i][2] * (off + 0.42 * (1 - smooth(0, 0.42, i / n)) + noise1(i * 0.5, sd) * 0.05 - (i % 3 === 1 ? 0.13 * Math.abs(F.hash(i * 31 + sd)) : 0)); c.lineTo(S[i][0] + N[i][0] * k, S[i][1] + N[i][1] * k); } for (let i = n - 1; i >= 0; i--) { const k = side * S[i][2] * 0.8; c.lineTo(S[i][0] + N[i][0] * k, S[i][1] + N[i][1] * k); } c.closePath(); c.fillStyle = C.ink; c.fill(); };
  function forearm(g, e, x, y, z, sd, ink) { const q = [[e[0], e[1], 62 * z], [lerp(e[0], x, 0.48) + (sd > 5 ? 0 : 5), lerp(e[1], y, 0.48), 68 * z], [x, y, 54 * z]]; if (ink) tube(g, q, C.ink, { w: [3, 8.5], ink: C.ink, round: 1, blunt: 0.5 }); else tube(g, q, C.accent, { w: [1, 1], ink: C.ink, round: 1, blunt: 0.5, inside: (c, S, N) => below(c, S, N, sd > 5 ? 0.3 : 0.12, sd) }); }
  /* the right arm from the shoulder to whatever it is doing */
  function rightArm(g, t, q) {
    const p = q.p, [x, y] = q.hand, z = p.hs * (1 + 0.1 * q.up), c = Math.cos(p.wrist), d = Math.sin(p.wrist), off = (a, b) => [x + (a * c - b * d) * z, y + (a * d + b * c) * z];
    const wr = q.kind === 0 ? off(40, 34) : q.kind === 1 ? off(6, p.thumb > 0.5 ? 34 : 34) : q.kind === 2 ? off(0, 8) : off(8, -66); if (q.kind === 1 && p.thumb > 0.02) { const f = off(30, 26); wr[0] = lerp(wr[0], f[0], p.thumb); wr[1] = lerp(wr[1], f[1], p.thumb); }
    sleeve(g, q, 1, q.elbow); const Z = 1 + 0.08 * q.up, flesh = () => { forearm(g, q.elbow, wr[0], wr[1], Z, 5); beads(g, t, q.elbow, wr, Z); }, between = () => { g.restore(); flesh(); g.save(); g.translate(x, y); g.rotate(p.wrist); g.scale(z, z); };      // skin of the arm, between the ink and the skin of the hand
    forearm(g, q.elbow, wr[0], wr[1], Z, 5, true); if (q.kind === 1) flesh();
    at(g, x, y, p.wrist, z, () => {
      if (q.kind === 0) { tray(g, between); if (p.loose[3] < 0.5) at(g, -14, -24 - q.a.h * q.toss, -0.1 + q.a.spin * q.toss, 0.98, () => D.candy.draw(g)); trayThumb(g); }
      else if (q.kind === 1) { if (p.pencil > 0.5) stub(g); fist(g, 'ALSO', { index: p.index, thumb: p.thumb }); }
      else if (q.kind === 2) paw(g, p.fingers, between); else hook(g, t, 'ALSO', 1 - p.duck, between);
    });
  }
  /* a candy bracelet. he has eaten some of it */
  function beads(g, t, e, w, z) { const a = Math.atan2(w[1] - e[1], w[0] - e[0]), x = lerp(e[0], w[0], 0.42), y = lerp(e[1], w[1], 0.42); at(g, x, y, a, z, () => { line(g, [[-2, -31, 2], [7, 0, 3], [-2, 31, 2]], C.ink); for (const i of [-3, -2, -1, 1, 3]) { const u = i / 3.4, X = 7 - 9 * u * u, Y = u * 31; dot(g, X, Y, 6.6, 6, C.ink); dot(g, X, Y, 4.4, 3.9, [C.hot, C.pale, C.deep][(i + 6) % 3]); } }); }
  function stub(g) { at(g, -64, -30, -0.5, 1.5, () => { poly(g, [[-46, 0], [-26, -8], [18, -8], [18, 8], [-26, 8]], C.ink); poly(g, [[-26, -5.4], [16, -5.4], [16, 5.4], [-26, 5.4]], C.hot); poly(g, [[-41, 0], [-27, -5], [-27, 5]], C.pale); poly(g, [[-43, 0], [-37, -2], [-37, 2]], C.ink); }); }

  // ---- the face
  function eye(g, d, e) {
    const { x, y, r } = e; if (e.wince > 0.5) { line(g, [[x - d * 24, y - 13, 2], [x + d * -2, y - 2, 8.4], [x - d * -19, y + 4, 9, 1], [x - d * 2, y + 8, 7.4], [x - d * 22, y + 17, 1.6]].map((q) => [d < 0 ? 2 * x - q[0] : q[0], q[1], q[2], q[3]]), d > 0 ? C.accent : C.ink); return; }
    const rx = r * (1 + 0.1 * e.wide), ry = rx * 0.9, top = clamp(e.top, -0.1, 1), h = y - ry + 2 * ry * top, a = e.ang * r, lid = e.dark ? C.deep : C.accent;       // in the dark the lid is brown, so the eye stays a round one however tired he is
   
    dot(g, x + 0.6, y + 0.8, rx + 4, ry + 4, C.ink); if (top > 0.97) { dot(g, x, y, rx, ry, lid); line(g, [[x - rx + 1, y + ry * 0.34, 2], [x, y + ry * 0.62, 5.4], [x + rx - 1, y + ry * 0.34, 2]], e.dark ? C.accent : C.ink); return; }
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
    const chin = (e) => { const c = Math.max(m.l, m.r) * 0.3; g.beginPath(); g.moveTo(-W * 0.78 - e, c - 2); g.bezierCurveTo(-W * 0.8 - e, 23 * lip + e, W * 0.8 + e, 23 * lip + e, W * 0.78 + e, c - 2); g.closePath(); };
    g.save(); g.translate(0, y1 * 0.86); chin(4.6); g.fillStyle = C.ink; g.fill(); chin(0); g.fillStyle = C.accent; g.fill(); line(g, [[-W * 0.34, 10 * lip, 0.6], [0, 12.5 * lip, 2.8], [W * 0.3, 10 * lip, 0.6]], C.ink); g.restore();
    if (m.open > 1.5) { const gap = (e) => { g.beginPath(); const a = T1(0), b = T1(1); g.moveTo(a[0] - e, a[1]); for (let i = 1; i <= 8; i++) g.lineTo(...T1(i / 8)); g.bezierCurveTo(W * 0.92 + e, y1 + m.open * 0.36 + e, -W * 0.92 - e, y1 + m.open * 0.36 + e, a[0] - e, a[1]); g.closePath(); }; gap(3); g.fillStyle = C.ink; g.fill(); g.save(); gap(0); g.clip(); if (m.open > 10) dot(g, 2, y1 + m.open * 0.32, W * 0.5, m.open * 0.4, C.hot);
      if (p.tooth > 0.3) { const y0 = m.top - 3, h = 15 * p.tooth; poly(g, [[-17, y0], [2, y0], [1, y0 + h], [-16, y0 + h - 1.4]], C.pale); line(g, [[2, y0, 2], [1, y0 + h, 2]], C.ink); } g.restore(); }
    if (p.wrap > 0.3) { const [X, Y] = T1(0.93); at(g, X + 3, Y + 5, -0.35 + 0.14 * Math.sin(t * 5.2 + 0.7), 1, () => { for (const [e, c] of [[3.6, C.ink], [0, C.pale]]) poly(g, [[-6, -2 - e * 0.4], [14 + e, -13 - e], [18 + e * 1.2, -6], [15 + e * 0.6, -1], [20 + e * 1.2, 4], [15 + e, 12 + e], [-6, 4 + e * 0.4]], c); poly(g, [[0, 0], [15, -8], [16, -4]], C.hot); poly(g, [[0, 2], [17, 3], [14, 8]], C.hot); }); }      // he eats them with the paper on. nobody has told him
    // tongue: thinking, or trying to get that milk off
    if (p.tongue > 0.3) tube(g, [[W * 0.5, T1(0.8)[1] + 1, 17], [W * 0.7, T1(0.8)[1] + 9, 17], [W * 0.78 + Math.sin(t * 5) * 1.5, T1(0.8)[1] + 17, 13]], C.hot, { w: [2, 5], ink: C.ink });
    const wipe = q.lick, slide = p.slip * 0.6;
    g.save(); g.translate(slide, Math.abs(slide) * 0.2); g.rotate(p.slip * 0.006);
    const film = (e) => { const n = 18, up = [], lo = []; for (let i = 0; i <= n; i++) { const k = i / n, a = T1(k), h = 27 * Math.pow(Math.sin(Math.PI * clamp(k, 0.02, 0.98)), 0.5) * (0.8 + 0.2 * Math.abs(Math.sin(k * Math.PI * 4))) * (W < 30 ? lerp(1.1, 1, W / 30) : 1); up.push([a[0] * 1.2 + (a[0] < 0 ? -6 : 6) * clamp(1 - W / 34), a[1] - h - 4 - e]); lo.push([a[0] * 1.2 + (a[0] < 0 ? -6 : 6) * clamp(1 - W / 34), a[1] - 8 + e * 0.6]); } g.moveTo(up[0][0] - e, up[0][1] + 2); for (const a of up) g.lineTo(a[0], a[1]); g.lineTo(up[n][0] + e, up[n][1] + 2); for (const a of lo.reverse()) g.lineTo(a[0], a[1]); g.closePath(); };
    const runs = [[0.08, 25, 9.5, 7.3, 0], [0.2, 12, 7.5, 9.1, 3], [0.9, 17, 8.5, 8.3, 5]].map(([k, l, w, P, o]) => { const u = ((t + o) % P) / P, a = T1(k); return { x: a[0] * 1.16 + (a[0] < 0 ? -5 : 5) * clamp(1 - W / 34), y: a[1], w, l: l * p.milk * (0.78 + 0.34 * smooth(0, 0.8, u) - 0.3 * smooth(0.84, 0.9, u)) + Math.sin(t * 2 + o) * 0.8, off: (u - 0.86) * P }; });
    const drips = (e) => { for (const r of runs) { const h = r.w / 2 + e, L1 = r.l; g.moveTo(r.x - h, r.y - 12); g.lineTo(r.x - h * 0.84, r.y + L1 * 0.5); g.lineTo(r.x - h * 1.06, r.y + L1); g.arc(r.x, r.y + L1, h * 1.06, Math.PI, 0, true); g.lineTo(r.x + h * 0.84, r.y + L1 * 0.5); g.lineTo(r.x + h, r.y - 12); g.closePath(); } };
    for (const [e, c] of [[4.2, C.ink], [0, C.pale]]) { g.fillStyle = c; g.beginPath(); film(e); g.fill(); g.beginPath(); drips(e * 0.8); g.fill(); }
    line(g, [0.12, 0.3, 0.5, 0.7, 0.9].map((k, i) => { const a = T1(k); return [a[0], a[1] + 4, [1.6, 4.6, 4, 4.8, 1.6][i]]; }), C.ink);
    for (const r of runs) if (r.off > 0 && r.off < 0.42) F.drop(g, r.x, r.y + r.l + 8 + 620 * r.off * r.off, 4, Math.PI / 2, C.pale, C.ink);
    if (wipe > 0) { const k = lerp(0.06, 0.96, smooth(0.16, 0.86, wipe)), a = T1(k), o = bump(clamp(wipe * 1.02)) > 0 ? Math.min(1, wipe * 8, (1 - wipe) * 8) : 0; tube(g, [[a[0] * 0.8, a[1] + 8, 22], [a[0] * 0.96, a[1] - 6 * o, 23], [a[0] * 1.06, a[1] - 17 * o, 17]], C.hot, { w: [2.2, 5.6], ink: C.ink, blunt: 1.1 }); line(g, [[a[0] * 0.86, a[1] + 3, 0.6], [a[0] * 0.98, a[1] - 7 * o, 2.6], [a[0] * 1.03, a[1] - 13 * o, 0.6]], C.ink); }
    g.restore();
  }
  function face(g, t, s, q) {
    const p = q.p, m = { ...p.mouth }, mt = s.moodT, whisper = clamp(s.talk || 0); m.open += whisper * (3 + 9 * Math.abs(Math.sin(t * 10))); if (q.loom > 0.01) { m.l = lerp(m.l, -4, q.loom); m.r = lerp(m.r, -9, q.loom); m.w = lerp(m.w, 47, q.loom); }
    const drop = Math.max(0, m.open - 5) * 0.62 + (p.lip - 1) * 6, ch = p.cheek, jelly = s.mood === 'hurt' ? Math.sin(mt * 34) * Math.exp(-mt * 4.5) * 9 * q.blow : 0, jaw = (x, y, o) => { const k = smooth(40, 112, y), c = ch ? Math.exp(-((y - 66) * (y - 66)) / 700) * clamp((Math.sign(-ch) * x - 40) / 60) * Math.abs(ch) * 17 : 0; o[0] = x + Math.sign(x) * c + (jelly * (1 + 0.4 * Math.sin(y * 0.06)) + q.sag) * k; o[1] = y + drop * k; };
    for (const d of [-1, 1]) at(g, d * 98, 4 + (d < 0 ? 0 : 1), d * -0.02 * p.brow[0][0] * 0.3, d, () => { B.ear.draw(g, C.accent, C.ink); B.earLn.fill(g, C.ink); }, 1);
    B.head.draw(g, C.accent, C.ink, jaw); B.head.within(g, () => {
      B.under.fill(g, C.ink); const away = q.up * 150; if (away < 149) { g.save(); g.translate(away, 0); B.dark.fill(g, C.ink, jaw); B.darkFe.fill(g, C.ink, jaw); B.cheek.fill(g, C.accent, jaw); g.restore(); }
      if (q.up > 0.3) B.sides.fill(g, C.ink, jaw);
      if (q.gloom > 0.02) { g.save(); g.translate(0, (q.gloom - 1) * 96); B.gloom.fill(g, C.ink); B.gloomFe.fill(g, C.ink); g.restore(); }
    }, jaw);
    if (ch) { const d = -Math.sign(ch), c = d < 0 ? C.ink : C.accent; line(g, [[d * 92, 40, 0.8], [d * 78, 62, 4], [d * 94, 88, 0.8]], c); }
    B.freckles.fill(g, C.ink); line(g, [[-14, 116 + drop, 0.6], [2, 119 + drop, 3.4], [18, 115 + drop, 0.6]], C.ink);
    // hair. it does not move. nothing up here moves
    B.hair.draw(g, C.deep, C.ink); B.hair.within(g, () => { B.hairLn.fill(g, C.ink); if (q.up < 0.99) { g.save(); g.translate(q.up * 120, 0); B.hairSh.fill(g, C.ink); g.restore(); } });
    // eyes
    const night = q.gloom > 0.62, shut = q.loom > 0.1 || s.mood === 'smug' || s.mood === 'dread' || s.mood === 'crossed' || s.mood === 'hurt' || s.mood === 'roar' || s.mood === 'rattled' || s.mood === 'windup' || (s.mood === 'dying' && s.moodT < 2.4) ? 0 : Math.max(slow(t), q.blow > 0.45 && s.mood !== 'dying' ? 0.86 : 0), x0 = p.cross * 0.9;
    for (const [i, d] of [[0, -1], [1, 1]]) eye(g, d, { x: d * 35, y: 2, r: 21, top: Math.max(lerp(p.top[i], 0.3, q.loom), shut), bot: Math.max(p.bot[i], shut * 0.2), ang: p.ang[i], look: { x: lerp(q.eye.x, -d * 0.95, x0), y: lerp(q.eye.y, 0.12, x0) }, pupil: lerp(p.pupil, 0.3, q.loom), wide: p.wide, wince: p.wince[i], dark: d > 0 ? q.up < 0.5 || night : night });
    for (const [i, d] of [[0, -1], [1, 1]]) { const b = p.brow[i], lit = d > 0 ? q.up < 0.5 || night : night; at(g, d * 36, -23 - b[0] - (shut > 0.5 ? -2 : 0) + q.loom * 3 - q.peer * (d > 0 ? 6 : 0), d * b[1], d, () => { B.brow.fill(g, lit ? C.deep : C.ink); }, 1); }
    B.nose.draw(g, C.accent, C.ink); B.nose.within(g, () => { if (q.up < 0.5) poly(g, [[7, 0], [5, 16], [10, 24], [6, 40], [40, 40], [40, 0]], C.ink); }); dot(g, -7, 30, 3.6, 2.5, C.ink, 0.5); dot(g, 7, 30, 3.6, 2.5, q.up < 0.5 ? C.accent : C.ink, -0.5); line(g, [[-9, 17, 0.6], [-5, 13, 2.8], [1, 12, 0.6]], C.pale);
    g.save(); g.translate(0, 78); maw(g, t, q, m); g.restore();
    if (p.tear > 0.1) { const u = (t * 0.42) % 1; F.drop(g, -52 - u * 6, 26 + u * 74, 6.4 * Math.min(1, u * 5) * p.tear, Math.PI / 2, C.pale, C.ink); }
    if (p.sweat > 0.15) for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i * 0.27) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (106 + u * 26), -44 - i * 9 + u * u * 116, (7.4 - i * 0.5) * p.sweat * (1 - u * 0.5), d > 0 ? 1.2 : 1.94, C.pale, C.ink); }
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
  function front(g, t, q, s) {
    const p = q.p, d = { spin: q.spin, flare: q.flare, up: q.up }; if (p.crack > 0) { wreck(g, t, p.crack, q); return; }
    at(g, q.x * 0.5, DESK - q.rise, q.tilt, 1, () => { tutu(g, t, d, q.fan); plank(g, t, d); });
    if (Math.cos(q.spin) > 0.4) at(g, q.x * 0.5, -q.rise, q.tilt, 1, () => { const j = q.hop; at(g, 156, -68 - j * 18, 0.02 + j * 0.2, 0.92, () => D.milk.draw(g)); heap(g, t, T.held, j); });
  }
  /* three years, and then the noise */
  function wreck(g, t, u, q) {
    const y = DESK - 4; for (const d of [-1, 1]) { const f = Math.max(0, u - 0.05); at(g, d * (6 + 70 * f), y + 24 + 520 * f * f, d * (0.1 + f * 1.3), 1, () => { const x0 = d * 4, x1 = d * SLAB.a; poly(g, [[x0 - d * 4, -4], [x1 + d * 5, -4], [x1 + d * 5, 33], [x0 + d * 10, 33], [x0 - d * 6, 20], [x0 + d * 8, 10]], C.ink); poly(g, [[x0, 0], [x1, 0], [x1, 27], [x0 + d * 13, 27], [x0, 18], [x0 + d * 11, 9]], C.accent); say(g, d < 0 ? 'BRICK' : 'WAS HERE', d < 0 ? -44 : 64, 15, 21, 0, C.ink, 'Display'); }); }
    for (let i = 0; i < 11; i++) { const f = Math.max(0, u - 0.03 * (i % 4)), x = (i / 10 * 2 - 1) * 200, w = Math.sin(f * 5 + i * 1.7); at(g, x + w * 34 * Math.min(1, f * 2), y + 34 - 60 * bump(f / 0.5) + 190 * f * f * (0.7 + 0.3 * F.hash(i)), w * 0.7, 1, () => D.sheet[i % 5].draw(g)); }
    if (u < 0.6) for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 8), v = 240 + 130 * F.hash(i * 3), x = Math.cos(a) * v * u, yy = y + 20 + Math.sin(a) * v * u + 520 * u * u; at(g, x, yy, a + u * 14, 1, () => { poly(g, [[-13, -4], [15, -2], [11, 5], [-12, 4]], C.ink); poly(g, [[-10, -1.6], [11, -0.4], [8, 2.6], [-9, 2]], C.accent); }); }
  }
  function student(g, t, s) {
    const q = moment(s, t), p = q.p, d = { spin: q.spin, flare: q.flare, up: q.up }, back = p.back > 0.5;
    if (!(p.crack > 0.02)) at(g, q.x * 0.5, DESK - q.rise, q.tilt, 1, () => deskTop(g, t, d));
    poly(g, [[-186, -96 - q.up * 34 + q.y], [186, -96 - q.up * 34 + q.y], [196, 90], [-196, 90]], C.ink);
    const duck = p.duck > 0.5; wall(g, q); if (duck) for (const d of [-1, 1]) sleeve(g, q, d, [d * 226, -92 - q.rise]); else sleeve(g, q, -1, leftElbow(q)); if (back && !p.over) rightArm(g, t, q);
    if (!duck) front(g, t, q, s);
    if (duck) { g.save(); g.beginPath(); g.rect(-520, -900, 1040, 900 + DESK - q.rise + 40); g.clip(); }      // behind the desk is behind the desk: no chin under the fringe
    at(g, q.hx, q.hy, q.turn, q.hz, () => face(g, t, s, q)); if (duck) g.restore(); turtle(g, t, q);
    if (duck) { front(g, t, q, s); at(g, q.hx, q.hy, q.turn, q.hz, () => { B.nose.draw(g, C.accent, C.ink); dot(g, -7, 30, 3.6, 2.5, C.ink, 0.5); dot(g, 7, 30, 3.6, 2.5, C.ink, -0.5); }); at(g, -122 + q.x * 0.6, -68 - q.rise, 0, 0.86, () => hook(g, t, 'MINE', 0)); at(g, 122 + q.x * 0.6, -68 - q.rise, 0, 0.86, () => hook(g, t, 'ALSO', 0)); }
    else if (!back && !(p.over > 0.5)) rightArm(g, t, q);
    if (p.loose[3] > 0.5) at(g, p.loose[0], p.loose[1] - q.up * 40, p.loose[2], 0.94, () => D.candy.draw(g));
    if (s.mood === 'hurt' && s.moodT < 0.7) for (let i = 0; i < 7; i++) { const u = s.moodT, a = -0.5 - i * 0.36, v = 190 + 90 * F.hash(i * 7 + 1); F.drop(g, q.hx + Math.cos(a) * v * u * -1, q.hy + 66 + Math.sin(a) * v * u + 520 * u * u, 7 * (1 - u), Math.atan2(Math.sin(a) * v + 1040 * u, -Math.cos(a) * v), C.pale, C.ink); }
    { const u0 = t - B.notAt; if (u0 >= 0 && u0 < 1.5) for (const i of [0, 1]) { const u = u0 - 0.1 - i * 0.16; if (u < 0) continue; const y1 = DESK - q.rise + 4 + ROW(0) * 0, y0 = ROW(i), fall = y0 + 620 * u * u, T0 = Math.sqrt((y1 - y0) / 620), v = u - T0, y = v < 0 ? fall : y1 - 210 * v + 620 * v * v, x = -160 + (v < 0 ? -6 * u : -8 - 90 * v) + i * 30; if (y < 40) at(g, x, y, (v < 0 ? 0.5 * u : 0.3 + 5 * v) * (i ? -1 : 1), 1, () => { g.font = '27px Hand'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink; g.strokeText('not', 0, 0); g.fillStyle = C.pale; g.fillText('not', 0, 0); }); } }
    if (p.crack > 0.14 && p.crack < 0.75) for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const u = clamp((p.crack - 0.16 - i * 0.02) / 0.5), r0 = (24 - i * 2) * Math.sin(Math.min(1, u * 1.1) * Math.PI) * (1 - u * 0.3), x = d * (176 + i * 15 + u * (60 + i * 16)), y = -8 - i * 7 - u * (16 + i * 9); if (r0 > 2) { dot(g, x, y, r0 + 4, r0 * 0.86 + 4, C.ink); dot(g, x - 2, y - 2, r0, r0 * 0.86, C.pale); } }
    if (q.creak > 0.1) { const z = 0.6 + 0.4 * q.creak; at(g, 104, -132 - q.up * 40, -0.2, z, () => { let x = 0; [...'creeeak'].forEach((c, i) => { const h = 19 + 12 * Math.sin((i + 0.6) / 7 * Math.PI); say(g, c, x + h * 0.25, -3 * Math.sin(i / 6 * Math.PI) + noise1(t * 22 + i * 7, 5) * 2.4, h, noise1(t * 16 + i * 3, 8) * 0.16, q.up > 0.5 ? C.hot : C.pale); x += h * 0.53; }); }); }
  }
  /* The turtle of 5B. Who would feed it? It has his sweater, his eyebrows and, if you look closely, his milk. It lives on the flat bit; when he gets up it has to make do
     with a shoulder. Its own weight, its own nerves: what goes down under it too fast leaves it in the air, and it is the first to know when something is coming.
     0,0 is where it stands, the head is on the right. out 0 only two eyes in the dark .. 1 .. 1.3 all neck */
  function turtle(g, t, q) {
    const z = q.pet, o = z.out, X = lerp(12, 35, Math.min(1, o)) + Math.max(0, o - 1) * 22, Y = lerp(-8, -17, Math.min(1, o)) - Math.max(0, o - 1) * 12, b = z.shut ? 0.12 : F.blink(t, 3.7, 1) > 0.5 ? 0.12 : 1;
    at(g, z.x, z.y, z.a, 0.98, () => {
      if (o > 0.25) for (const x of [-16, 13]) { dot(g, x, -1, 8.4 * o, 6.4 * o, C.ink); dot(g, x - 0.4, -1.8, 5.6 * o, 4 * o, C.accent); } B.shell.draw(g, C.hot, C.ink); B.shell.within(g, () => { B.shellLn.fill(g, C.ink); B.shellSh.fill(g, C.ink); }); line(g, [[-19, -19, 0.6], [-10, -26, 2.8], [2, -28, 0.6]], C.accent);
      if (o < 0.6) { dot(g, 19, -9, 10, 8.4, C.ink); for (const d of [-1, 1]) { dot(g, 19 + d * 4, -10, 2.7, 2.9 * b, C.pale); if (b > 0.5) dot(g, 19 + d * 4 + z.look.x, -9.6 + z.look.y, 1.2, 1.2, C.ink); } return; }
      tube(g, [[15, -7, 13], [lerp(15, X, 0.6), lerp(-7, Y, 0.5) + 2, 12], [X, Y + 3, 13]], C.accent, { w: [1.8, 4], ink: C.ink }); dot(g, X + 0.8, Y + 0.8, 14.6, 12.6, C.ink); dot(g, X, Y, 11.6, 9.8, C.accent);
      for (const d of [-1, 1]) { dot(g, X + d * 5, Y - 1.6, 4.3, 4.3 * b + 0.4, C.ink); if (b > 0.5) { dot(g, X + d * 5, Y - 1.6, 3.2, 3.2, C.pale); dot(g, X + d * 5 + z.look.x * 1.3, Y - 1.2 + z.look.y * 1.2, 1.6, 1.6, C.ink); } g.fillStyle = C.ink; g.fillRect(X + d * 5 - 4.4, Y - 8.4, 8.8, 2.9); }
      dot(g, X, Y + 4.6, 5.4, 2.6, C.ink); dot(g, X, Y + 3.9, 4.2, 1.7, C.pale);
    });
  }
  function pet(s, t, q, key) {
    const p = q.p, z = B.tur, c = Math.cos(q.turn), d = Math.sin(q.turn), k = smooth(0.2, 0.9, q.up), hair = [q.hx + (52 * c + 126 * d) * q.hz, q.hy + (52 * d - 126 * c) * q.hz], A = onWall(q, -166, -262), M = onWall(q, -146, -262), C1 = onWall(q, -126, -262), slope = Math.atan2(C1[1] - A[1], C1[0] - A[0]);
    const px = lerp(hair[0], M[0], k), py = lerp(hair[1], M[1] + 3, k) - 96 * 4 * k * (1 - k), dt = t - z.t, jump = z.key !== key && (dt <= 0 || dt > 0.4); if (jump || z.y === null) { z.y = py; z.v = 0; z.py = py; }
    else if (dt > 0) { const pv = clamp((py - z.py) / dt, -700, 900); z.v += 1700 * dt; z.y += z.v * dt; if (z.y >= py || k > 0.02 && k < 0.98) { z.y = py; z.v = pv < -150 ? pv * 0.85 : Math.max(0, pv); } z.py = py; }
    const air = py - z.y > 5, m = s.mood, easy = m === 'idle' || m === 'smug', want = air || q.kind === 1 && p.pencil > 0.5 ? 0 : m === 'dying' ? smooth(2.1, 2.5, s.moodT) * 1.2 : easy ? (q.loom > 0.25 ? 1.3 : 0.95 + 0.08 * Math.sin(t * 0.9)) * (1 - smooth(0.3, 0.75, s.load || 0)) * (q.up > 0.5 ? 0.86 : 1) : 0;
    z.out = jump ? want : z.out + (want - z.out) * (1 - Math.exp(-Math.max(0, dt) * (want > z.out ? 4 : 22))); z.t = t; z.key = key; z.x = px; z.a = lerp(q.turn, slope * 0.8, k) + (air ? 0.12 : 0); z.look = q.loom > 0.25 || m === 'dying' ? { x: 0, y: 0.5 } : { x: clamp(Math.sin(t * 0.63) * 1.6, -1, 1), y: 0.3 }; z.shut = easy && !q.loom && Math.sin(t * 0.31 + 2) > 0.82; return z;
  }
  const leftElbow = (q) => { const c = corner(84, 0); return [Math.max(-226, Math.min(-206, c.x - 34)) + q.x * 0.4, -104 - q.up * 22 + q.y * 0.5]; };
  function studentHand(g, t, s) {
    const q = moment(s, t), p = q.p; if (p.over > 0.5) rightArm(g, t, q); if (p.page < 0.5) return;
    const c = corner(84, 0), e = leftElbow(q), lift = clamp(s.lift), z = 0.86, u = t - T.fire, sting = t - T.flee;
    const x = c.x + lift * 10 + q.x * 0.25, y = c.y - 2 - lift * 56 - q.br * 1 - 4 * q.blow, P = 3.7 - q.up, k = (t % P), w = q.idle > 0.3 || s.mood === 'smug' || s.mood === 'think' ? p.beck * (1 - lift * 0.6) : 0;
    const taken = u >= 0 && u < 1.3, grab = taken ? smooth(0.1, 0.17, u) * (1 - smooth(0.74, 0.86, u)) : 0, sulk = T.flee > T.t0 && T.a ? 1 - smooth(0, 0.25, 0.25 - sting) : 0, weigh = taken ? 9 * bump((u - 0.26) / 0.2) + 6 * bump((u - 0.5) / 0.2) - 16 * bump((u - 0.74) / 0.18) : 0;
    const curl = [0, 1, 2, 3].map((i) => clamp(Math.max(p.curl, call(t, k, i) * w * (1 - sulk), lift * 0.34, grab, sulk > 0.5 && p.give < 0.1 ? (sting < 0.2 ? 0.2 : 0.4) : 0) + 0.04 * Math.sin(t * 1.3 + i), -0.1, 1)), jab = sulk > 0.5 && sting < 0.5 ? Math.sin(sting * 44) * 7 * (1 - sting * 2) : 0;
    const X = x + jab, Y = y + weigh - (sulk > 0.5 ? 14 * bump(sting / 0.5) : 0); const bend = (ink) => forearm(g, e, X - 6 * z, Y - 74 * z, 1.12 + 0.08 * q.up, 7, ink); bend(true);
    at(g, X, Y, -0.02, z, () => toll(g, t, { curl, spread: 1 + (p.curl < 0 ? 1.4 : 0), thumb: Math.max(0, curl[0] * 0.8), air: lift, load: () => {
      if (taken && u > 0.13 && u < 0.78) for (let i = 0; i < T.took; i++) at(g, 20 + i * 9, -56 - i * 12, 0.04 + i * 0.3, 0.8, () => D.candy.draw(g));
      if (p.give > 0.02) for (let i = 0; i < GIFT.length; i++) if (s.moodT > 1.12 + i * 0.06) { const [a, b] = GIFT[i], v = clamp((s.moodT - 1.12 - i * 0.06) / 0.2); at(g, 6 + a, -46 + b - 9 * bump(v), F.hash(i * 5 + 1) * 0.9, 0.72, () => D.candy.draw(g)); }
    } }, () => { g.restore(); bend(false); g.save(); g.translate(X, Y); g.rotate(-0.02); g.scale(z, z); }));
    if (grab > 0.9 && u < 0.34 && !s.calm) for (let i = 0; i < 6; i++) { const b = -2.9 + i * 0.52, r0 = 84, v = (u - 0.15) / 0.19; line(g, [[X + 4 + Math.cos(b) * (r0 + 14 * v), Y - 34 + Math.sin(b) * (r0 - 8 + 14 * v), 0.8], [X + 4 + Math.cos(b) * (r0 + 14 + 14 * v), Y - 34 + Math.sin(b) * (r0 + 4 + 14 * v), 6 * (1 - v)], [X + 4 + Math.cos(b) * (r0 + 34 * v + 12), Y - 34 + Math.sin(b) * (r0 + 24 * v + 6), 0.6]], C.hot); }
    // in the air: from the page into the palm, from the palm to the heap, and in the end all of it back
    const fly = (a, b, v, h, i, k0) => { if (v > 0 && v < 1) at(g, lerp(a[0], b[0], v), lerp(a[1], b[1], v) - 4 * h * v * (1 - v), v * 7 + i, k0, () => D.candy.draw(g)); }, palm = [X + 16, Y - 48], pile = (i) => [HX + HEAP[i % 8][0], -69 + HEAP[i % 8][1] - q.rise];
    if (taken) for (let i = 0; i < T.took; i++) { fly([T.from[0] + i * 24, T.from[1]], palm, u / 0.13, 34, i, 0.7); fly(palm, pile(T.held + i), (u - 0.78 - i * 0.05) / 0.38, 110, i, lerp(0.7, 0.5, clamp((u - 0.78) / 0.38))); }
    if (s.mood === 'dying') for (let i = 0; i < GIFT.length; i++) { const v = (s.moodT - 0.58 - i * 0.06) / 0.54; fly(i < T.held ? [pile(i)[0], pile(i)[1] + 20] : [156, -110], [X + (6 + GIFT[i][0]) * z, Y + (-46 + GIFT[i][1]) * z], v, 190 + 20 * F.hash(i), i, 0.62); }
  }
  const GIFT = [[-26, 2], [14, 6], [44, -2], [-8, -16], [30, -20], [10, -36]];
  /* how far finger i is up at this moment. When something of yours has just been put on the edge it is called three times, quickly; after that he has patience */
  function call(t, k, i) { const u = t - T.t0, d = 3 - i; if (T.a && u < 2.1) return 1.12 * Math.max(bump((u - 0.42 - d * 0.05) / 0.36), bump((u - 0.92 - d * 0.05) / 0.36), bump((u - 1.42 - d * 0.05) / 0.36)); return 1.15 * Math.max(bump((k - 1.2 - d * 0.09) / 0.42), bump((k - 1.74 - d * 0.07) / 0.42)); }
  const beckoning = (t) => { const k = t % 3.7; return Math.max(call(t, k, 1), call(t, k, 2)); };

  /* ================================================================ TOLL  (page space)
     Every turn you do not hurt him he takes a candy. The palm on the edge of the page is his left hand (see toll and studentHand); this is what it is
     talking to: one of yours, that has to come along the top margin, a hop for every time the fingers call. At the hand it waits, and shakes.
       a.plan.n     how many he will take at the end of this turn. Default 1. 0: he has been hurt, nothing to fetch
       a.plan.held  how many he has had so far: the heap on his desk. Without it the heap counts for itself
       a.turnsLeft  1 this turn; more: it is still that many hops away
       a.fired      set by the page when it happens: into the palm, MINE, and over to the heap */
  const HOP = 38;
  function twist(g, t, a) {
    const plan = a.plan || {}, n = clamp(plan.n === undefined ? 1 : plan.n, 0, 3), h = -Stage.view.pageH / 2, y = lerp(h, a.y0 === undefined ? h + 38 : a.y0, 0.5) + 1, z = Stage.view.s / Stage.view.p, c = corner(84 + 74, 0), q = Stage.sceneToScreen(c.x, 0), X0 = Stage.screenToPage(q.x, q.y).x + 24, far = Math.max(0, 3 - Math.max(0, a.turnsLeft - 1));
    if (T.a !== a) { T.a = a; T.t0 = t; T.gone = false; T.blow = 1; if (plan.held !== undefined && t - T.fire > 1.3) { T.held = plan.held; T.own = 0; } }
    if (a.fired !== undefined && !T.gone) { T.gone = true; if (n > 0 && T.flee < T.t0) { T.fire = t; T.took = T.own = n; const f = Stage.pageToScene(X0, y); T.from = [f.x, f.y]; } }
    const u = t - T.t0, went = [0, 1, 2].map((i) => (i < far ? clamp((u - 0.56 - i * 0.5) / 0.24) : 0)), at0 = went[0] + went[1] + went[2], lost = n < 1 || T.flee >= T.t0, run = lost ? t - Math.max(T.flee, T.t0) : 0, pull = beckoning(t) * (at0 >= far ? 1 : 0);
    // the way it goes: hops, in pencil, and the last one is not up to the candy
    const x1 = X0 + HOP * 3; g.lineCap = 'round'; const arc = (x, w, k, col, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.setLineDash([4.5, 6]); g.beginPath(); for (let i = 0; i <= 10 * k; i++) { const v = i / 10; g.lineTo(x - w * v, y + 6 - 15 * 4 * v * (1 - v) * 0.8); } g.stroke(); };
    if (!T.gone || t - T.fire < 0.3) for (let i = 0; i < 3; i++) if (went[i] > 0) arc(x1 - HOP * i, HOP - 6, went[i], C.ink, 2.8);
    if (!lost && !T.gone) { g.lineDashOffset = t * 26; arc(X0 - 16, 30, 1, C.hot, 4.2); g.lineDashOffset = 0; }
    g.setLineDash([]);
    if (T.gone || (lost && run > 0.7)) return;
    for (let i = n < 1 ? 0 : n - 1; i >= 0; i--) {
      let x = x1 - HOP * at0 + i * 25, yy = y, r0 = -0.1, sq = 0; const w = at0 % 1; if (lost) { const k = clamp(run / 0.7), j = (run * 6) % 1; x += 240 * k; yy -= 20 * 4 * j * (1 - j); r0 = k * 9; } else if (w > 0 && at0 < far) { yy -= 20 * 4 * w * (1 - w); r0 = -w * 0.7; } else { sq = 0.24 * Math.exp(-Math.max(0, u - 0.8 - 0.5 * (far - 1)) * 9); x -= 9 * pull; r0 = -0.1 - 0.3 * pull + Math.sin(t * 41 + i) * 0.05; x += Math.sin(t * 47 + i * 2) * 0.8; }
      if (x < 206) at(g, x, yy + sq * 8, r0, 0.5 * z * (1 + sq), () => D.candy.draw(g), 0.5 * z * (1 - sq));
    }
    if (!lost && at0 >= far) for (let i = 0; i < 2; i++) { const v = (t * 1.3 + i * 0.5) % 1; F.drop(g, X0 + (i ? 15 : -13), y - 10 - v * 12, 2.6 * (1 - v), i ? -0.9 : -2.2, C.pale, C.ink); }        // candies sweat
  }

  function build() { L = {}; Object.assign(T, { a: null, t0: -99, fire: -99, took: 0, flee: -99, held: 0, own: 0, blow: 0 }); buildRoom(); buildThings(); buildHands(); buildBrick(); for (const k in L) if (k !== 'stand') L[k].paint(); D.sprites.forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); D.sprites.forEach((s) => s.free()); R = D = H = B = L = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.brick = {
    solo: true, palette: C, build, free,
    classroom, student, studentHand, twist,
    /* the middle of the open hand in screen pixels, for whoever wants to send a candy there */
    palm() { const c = corner(84, 0); return Stage.sceneToScreen(c.x + 14, c.y - 46); },
  };
})(window.BT = window.BT || {});

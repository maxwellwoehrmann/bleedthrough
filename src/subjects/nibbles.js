/* TIC TAC GO: Detention. Mr. Nibbles, the class hamster. Nobody closed the cage.

     COAT     hair: outlines that grow tufts, stand on end and lie down again
     ROOM     the pets' corner, one lamp on a poster, and the wall of fur that has moved in in front of it
     HAM      poses, then parts, then draw
     TINY     the same hamster, the size he is
   He wears the cage for a hat. What he has in his cheek is yours. When it gets worse there is a wheel in each of his eyes.
   He moves the way small animals do: a dart, a stop, a dart. Nothing about him ever eases. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { TAU, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, sample, pts, normals, area } = Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, hash } = F, Stage = BT.Stage;

  const PALETTE = { ink: '#1a0f0a', deep: '#c96a2b', hot: '#ff8fa3', accent: '#ffcf5c', pale: '#fff1dd' }, INK = '#14100f', BONE = '#f3ecdc', BLUE = '#1729b4';      // blue is yours: the only color he did not bring himself
  /* Two pots of paint, like everybody in here: the whole fight is ink on bone, and what he is really made of comes back with the last blow (s.flood), all of it at once. C is the pot the brush is in right now, and everything
     that is painted asks it at that moment; what is painted ahead and kept says with dyed() which of the two it is. In ink his coat is black, and what one sees of it is the light on its edges */
  const POT = {
    bare: { ink: INK, pale: BONE, fur: INK, line: BONE, nap: BONE, skin: BONE, pad: INK, nose: INK, tooth: BONE, tray: BONE, wood: BONE, grain: INK, rub: BONE, ear: '#4a403a', gum: INK, ridge: BONE, tongue: BONE, iris: BONE, ring: BONE, wheel: BONE, tight: BONE, rule: '#8d8375', light: BONE, paper: BONE, cross: INK, wall: INK, dim: '#2b2421', far: '#3d3530', rim: BONE, tuft: '#2b2421', sheen: '#51463f', coat: ['#2b2421', '#2b2421', '#2b2421', '#2b2421'] },
    dusk: { light: PALETTE.accent },                                     // ink on bone, and only the light is yellow
    full: { ink: INK, pale: PALETTE.pale, fur: PALETTE.deep, line: INK, nap: INK, skin: PALETTE.hot, pad: PALETTE.pale, nose: PALETTE.hot, tooth: PALETTE.accent, tray: PALETTE.accent, wood: PALETTE.accent, grain: PALETTE.deep, rub: PALETTE.hot, ear: PALETTE.hot, gum: PALETTE.hot, ridge: PALETTE.hot, tongue: PALETTE.hot, iris: PALETTE.deep, ring: INK, wheel: PALETTE.accent, tight: PALETTE.hot, rule: PALETTE.deep, light: PALETTE.accent, paper: PALETTE.pale, cross: '#d8321f', wall: PALETTE.hot, dim: '#e8738a', far: PALETTE.deep, rim: PALETTE.accent, tuft: PALETTE.deep, sheen: PALETTE.deep, coat: [PALETTE.hot, PALETTE.accent, PALETTE.pale, PALETTE.deep] },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const C = Object.assign({}, POT.bare), TONES = ['bare', 'full']; let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); pot = which; Object.assign(C, POT[which]); try { return fn(); } finally { pot = was; Object.assign(C, POT[was]); } };
  /* what does not bend is painted once and stamped, one picture for either pot. They go on a list, and are let go with the scene */
  const cel = (list, draw, box, zoom) => { const o = {}; for (const which of TONES) list.push(o[which] = Object.assign(F.sprite((g) => dyed(which, () => draw(g)), box, { still: true, zoom }), { pot: which })); return { draw: (g) => o[pot].draw(g) }; };
  /* Where the hand lies. Upright: dx, dy from the corner of the page. Across it lies on the lower edge of their window, to the right of your heart: out is how far it is from its middle to the left of the finger next to the little one, which has to be seen.
     most: no further in than that, or it lies on the mouth. On a small glass one sees more of them below the mouth, and it may go further. With the left thumb there is no heart on that side, and half of it is what has to stay in the window. low: so much further over the edge */
  const beside = (dx, dy, o) => {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return q; const room = Math.max(0, q.y - dy + 30) * (o.room || 2.8); q.y += (o.low || 0) - (v.flip ? 0 : room * 0.1);
    q.x = v.flip ? Math.max(dx - 300, Math.min(q.x, (v.pr - v.cx) / v.s + o.half)) : Math.min(o.most + room, (v.rest - (v.short ? 10 : 18) * v.z - v.cx) / v.s + o.out); return q;
  };
  const PAW = { half: 50, out: 90, most: -112, low: -9, room: 2.6 };
  /* the lower edge of his window, in whole pixels, and nothing under it */
  const edge = () => { const v = Stage.view; return (v.hero[3] - v.desk) / v.s; };
  const indoors = (g) => { if (!Stage.view.side) return; g.beginPath(); g.rect(-3e3, -3e3, 6e3, 3e3 + edge()); g.clip(); };

  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));

  let R = null, G = null, L = null;                                     // room, hamster, layers

  /* ================================================================ COAT
     A smooth closed outline that has grown hair: a few big points, not many small ones. Every point remembers the skin it stands on, so hair can be made longer or shorter in any frame:
     grow 0 shaved, 1 as drawn, 2.5 he has seen something. flow(x, y) says which way it lies. gap, len: how far apart, how long. bald: how much of it lies flat, skip(x, y): where none grows.
     Its edge is thick where the shadow is when it is ink (O), and where the lamp is when it is light on black (I) */
  function coat(str, o = {}) {
    const sd = o.seed || 1, gap = o.gap || 56, len = o.len || 22, flow = o.flow || (() => [0, 1]), w = o.w || [3, 8], sh = o.shade === undefined ? 0.8 : o.shade, K = 9; let V = null;
    function make() {
      if (V) return V; const q = sample(pts(str), true, 2.5); if (area(q) < 0) q.reverse(); const N = normals(q, true), n = q.length, S = [0], Z = rnd(sd); for (let i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(q[i % n][0] - q[i - 1][0], q[i % n][1] - q[i - 1][1]));
      const T = S[n], on = (s) => { s = ((s % T) + T) % T; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const k = (s - S[a]) / ((S[a + 1] - S[a]) || 1), c = q[a], d = q[(a + 1) % n]; return [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, N[a][0], N[a][1]]; };
      const tufts = []; for (let s = 0; s < T - 0.5;) {
        let l = gap * Z.range(0.78, 1.25); if (s + l > T - gap * 0.6) l = T - s; const m = on(s + l / 2), f = flow(m[0], m[1]), fl = Math.hypot(f[0], f[1]) || 1, c = clamp((-m[3] * f[0] + m[2] * f[1]) / fl, -1, 1), flat = Z() < (o.bald || 0) || (o.skip && o.skip(m[0], m[1]));
        tufts.push({ s, l, c, nx: m[2], ny: m[3], d: flat ? 0 : len * Z.range(0.8, 1.2) * (0.4 + 0.6 * l / gap) }); s += l;
      }
      const m = tufts.length * K, B = new Float32Array(m * 2), H = new Float32Array(m * 2), O = new Float32Array(m * 2), I = new Float32Array(m * 2); let j = 0;
      for (const u of tufts) { const top = 0.5 + 0.38 * u.c; for (let k = 0; k < K; k++, j += 2) {
        const x = k / K, p = on(u.s + u.l * x), h = x < top ? Math.pow(x / top, u.c > 0 ? 0.8 : 1.4) : Math.pow((1 - x) / (1 - top), u.c > 0 ? 1.4 : 0.8);
        B[j] = p[0]; B[j + 1] = p[1]; H[j] = (u.nx * 0.86 - u.ny * u.c * 0.72) * u.d * h; H[j + 1] = (u.ny * 0.86 + u.nx * u.c * 0.72) * u.d * h;
      } }
      for (let i = 0; i < m; i++) {
        const a = ((i + m - 1) % m) * 2, b = ((i + 1) % m) * 2, dx = B[b] + H[b] - B[a] - H[a], dy = B[b + 1] + H[b + 1] - B[a + 1] - H[a + 1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, k = (nx * Math.cos(sh) + ny * Math.sin(sh)) * 0.5, e = lerp(w[0], w[1], Math.pow(clamp(0.5 + k), 1.3)), z = lerp(Math.min(1.6, w[0]), w[1] * 0.8, Math.pow(clamp(0.5 - k), 1.5));
        O[i * 2] = nx * e; O[i * 2 + 1] = ny * e; I[i * 2] = nx * z; I[i * 2 + 1] = ny * z;
      }
      return (V = { B, H, O, I, m });
    }
    const o2 = [0, 0];
    function trace(g, ink, grow, warp, lit) {
      const { B, H, m, [lit ? 'I' : 'O']: O } = make(); g.beginPath();
      for (let i = 0; i < m * 2; i += 2) { let x = B[i] + H[i] * grow + O[i] * ink, y = B[i + 1] + H[i + 1] * grow + O[i + 1] * ink; if (warp) { warp(x, y, o2); x = o2[0]; y = o2[1]; } i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
    }
    if (Ink.later) Ink.later.push(() => { make(); });          // whoever runs this list takes an array for more errands
    return {
      draw(g, fill, ink, grow = 1, warp) { trace(g, 1, grow, warp, pot === 'bare' && ink !== C.ink); g.fillStyle = ink; g.fill(); trace(g, 0, grow, warp); g.fillStyle = fill; g.fill(); },
      fill(g, color, grow = 1, warp) { trace(g, 0, grow, warp); g.fillStyle = color; g.fill(); },
      within(g, fn, grow = 1, warp) { g.save(); trace(g, 0.12, grow, warp); g.clip(); fn(g); g.restore(); },
    };
  }
  /* whatever hangs on him arrives late and swings past. One of these per loose thing; time that jumps (a new page, a frozen picture) puts it where it belongs */
  function spring(k, c) { let x = null, v = 0, last = 0; const f = (t, to) => { let dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.35) { v = 0; return (x = to); } for (; dt > 1e-5; dt -= 1 / 120) { const h = Math.min(dt, 1 / 120); v += ((to - x) * k - v * c) * h; x += v * h; } return x; }; f.drop = () => { x = null; }; return f; }

  /* ================================================================ ROOM
     The pets' corner at the back of 3B, after school. One lamp is on, the kind that is there to keep somebody warm, and it shines on the poster of the class pets: there used to be four of them. Under the lamp a shelf with what he was supposed to live on.
     In front of all that, from the middle to the right, the wall of fur. Only when that is gone one sees that there is a row of coats behind it, and the window on the wall.
     mode 0 the lamp is on, 1 he has been at the wall: then the lamp is out, and what light there is comes from next door, through the cuts
       L.room L.night   in ink      + Red: the same, and the light has its color      + Full: in all of its colors */
  const quad = (g, q, color) => { g.fillStyle = color; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const say = (g, str, x, y, size, turn, color, font = 'Display') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* hair that lies on hair: rows of commas. list: [x, y, length, angle, weight], drawn as one shape */
  const commas = (list, sd = 1) => { const Z = rnd(sd); return merge(...list.map(([x, y, l, a, w]) => { const c = Math.cos(a), s = Math.sin(a), b = l * Z.range(0.1, 0.2) * (Z() < 0.5 ? -1 : 1); return brush(`${x.toFixed(1)},${y.toFixed(1)},.5 ${(x + c * l * 0.4 - s * b).toFixed(1)},${(y + s * l * 0.4 + c * b).toFixed(1)},${w.toFixed(1)} ${(x + c * l).toFixed(1)},${(y + s * l).toFixed(1)},.4`, { rough: 0.5, step: 5 }); })); };
  /* fish, turtle, snake and him, 40 units each. Three of them are crossed out */
  const PETS = [
    (g) => { blot('-20,1 -9,-12 6,-11 15,-1! 25,-13! 23,14! 15,4! 6,12 -9,13', { rough: 0.3 }).fill(g, C.ink); dot(g, -10, -2, 2.8, 2.8, C.paper); brush('-2,-7,.6 1,1,2.6 -2,8,.6', { rough: 0.2 }).fill(g, C.paper); },
    (g) => { blot('-15,7 -14,-6 -3,-14 10,-10 17,2 17,8!', { rough: 0.3 }).fill(g, C.ink); blot('-14,4! -23,-4 -25,4 -20,9 -14,9!', { rough: 0.3 }).fill(g, C.ink); for (const x of [-9, 10]) brush(`${x},7,7 ${x},16,7`, { rough: 0.2 }).fill(g, C.ink); dot(g, -21, 2, 1.7, 1.7, C.paper); for (const q of ['-9,-5,.6 -7,1,2.4 -10,6,.6', '0,-10,.6 2,-2,2.6 0,6,.6', '9,-6,.6 10,0,2.4 9,6,.6']) brush(q, { rough: 0.2 }).fill(g, C.paper); },
    (g) => { brush('-20,13,4 -6,16,8 10,12,8 7,3,8 -8,0,8 -10,-9,8 4,-13,8.6 16,-11,10', { rough: 0.3 }).fill(g, C.ink); dot(g, 17, -13, 2, 2, C.paper); brush('21,-10,2 27,-8,1.4 31,-11,.5', { rough: 0.2 }).fill(g, C.cross); },
    (g) => { for (const x of [-13, 13]) { dot(g, x, -12, 7.4, 7.4, C.ink); dot(g, x, -12, 4.4, 4.4, pot === 'full' ? C.fur : C.paper); } form('-20,10 -18,-7 0,-16 18,-7 20,10 0,18', { w: [1.4, 3], rough: 0.4 }).draw(g, C.fur, C.ink); blot('-17,11 -10,-1 0,3 10,-1 17,11 0,16', { rough: 0.4 }).fill(g, C.paper); for (const x of [-7.4, 7.4]) { dot(g, x, -4, 4.4, 4.8, C.paper); dot(g, x, -4, 2.8, 3.2, C.ink); } dot(g, 0, 1.6, 2.6, 1.8, C.ink); line(g, [[-5, 6, 0.8], [0, 8.6, 1.8], [5, 6, 0.8]], C.ink); },
  ];
  function poster(g, x, y, turn, bitten) {
    at(g, x, y, turn, 1, () => {
      blot('-43,-64! 54,-66! 56,76! -40,78!', { rough: 1 }).fill(g, C.ink); form('-47,-68! 47,-69! 47,68! -46,69!', { w: [2.4, 5], rough: 0.7 }).draw(g, C.paper, C.ink); quad(g, [[-44, -65], [44, -66], [44, -41], [-44, -40]], C.ink); say(g, 'PETS', 0, -52.5, 23, 0, C.paper);
      PETS.forEach((draw, i) => at(g, i % 2 ? 23 : -22, i > 1 ? 43 : -13, 0, 0.94, () => { draw(g); if (i < 3) for (const [w, c] of pot === 'full' ? [[4.4, C.cross]] : [[8.6, C.paper], [4.6, C.cross]]) for (const d of [-1, 1]) line(g, [[-21 * d, -19, w * 0.6], [d, 0, w], [20 * d, 19, w * 0.7]], c); }));
      hatch('10,70! 46,20! 46,68! 30,70!', { a: -0.9, s: 5, w: 1.5, fray: 8 }).fill(g, C.ink);      // the corner the lamp does not reach
      if (bitten) for (const [a, b, r] of [[-52, -70, 22], [-30, -76, 20], [-50, -44, 15], [-54, -20, 13], [56, 74, 21], [32, 82, 17], [60, 46, 15], [8, 84, 15], [-14, 82, 9]]) dot(g, a, b, r, r, C.ink);
      dot(g, bitten ? 30 : 0, -66, 5.4, 5.4, C.ink); dot(g, bitten ? 29 : -1, -67, 3.4, 3.4, C.rim);
    });
  }
  /* the lamp that was meant for the turtle. 0,0 is where its cable comes in; it looks along its own axis, down */
  function heater(g, x, y, a) { at(g, x, y, a, 1.3, () => {
    dot(g, 0, 51, 38, 15, C.ink); dot(g, 0, 52, 33, 11, C.light); dot(g, 0, 53, 12, 8, C.ink); dot(g, 0, 54, 9, 6, C.pale); form('-9,-6! 9,-6! 12,8 34,34 37,50! 18,45 -18,45 -37,50! -34,34 -12,8', { w: [2, 3.4], rough: 0.7 }).draw(g, pot === 'full' ? C.far : C.ink, pot === 'full' ? C.ink : C.rim);
    hatch('6,0! 30,30! 36,46! 4,42!', { a: 1.9, s: 5, w: 1.7, fray: 6 }).fill(g, pot === 'full' ? C.ink : C.far); brush('-7,2,1 -26,28,4.4 -32,44,1.4', { rough: 0.6, dry: 0.2 }).fill(g, C.rim);
  }); }
  /* glass with a lid. tip: it has been knocked over */
  function jar(g, x, y, k, label) { at(g, x, y, 0, k, () => {
    form('-27,0! -30,-10 -30,-58 -22,-68! 22,-68! 30,-58 30,-10 27,0!', { w: [1.8, 3.6], rough: 0.6 }).draw(g, pot === 'full' ? C.pale : C.wall === INK ? '#201a18' : C.dim, C.rim); for (let i = 0; i < 26; i++) { const r = i % 5, q = Math.floor(i / 5); at(g, -21 + r * 10.4 + (q % 2) * 4 - (r > 3 ? 4 : 0), -6 - q * 6.6, hash(i * 7) * 3, 1, () => dot(g, 0, 0, 4.6, 2.5, i % 3 ? C.far : pot === 'full' ? C.ink : C.sheen)); }
    form('-25,-80! 25,-80! 26,-67! -26,-67!', { w: [1.6, 3.4], rough: 0.5 }).draw(g, pot === 'full' ? C.rim : C.ink, pot === 'full' ? C.ink : C.rim); brush('-22,-60,1 -23,-34,4 -22,-10,1', { rough: 0.5, dry: 0.2 }).fill(g, C.pale);
    quad(g, [[-26, -50], [27, -51], [27, -27], [-26, -27]], C.ink); quad(g, [[-24, -48], [25, -49], [25, -29], [-24, -29]], C.paper); say(g, label, 0.5, -37.6, 15, 0, C.ink);
  }); }
  /* a row of hooks. The coats are still there */
  function coats(g) {
    form('30,-286! 250,-289! 250,-270! 30,-266!', { w: [2, 5] }).draw(g, pot === 'full' ? C.far : C.ink, pot === 'full' ? C.ink : C.far); for (let i = 0; i < 3; i++) { const x = 62 + i * 62; brush(`${x},-276,4 ${x},-260,6 ${x + 8},-256,5 ${x + 12},-262,3`, { rough: 0.3 }).fill(g, pot === 'full' ? C.ink : C.far); }
    const hung = (x, k, body, shade, fill, extra) => at(g, x, -262, 0, k, () => { form(body, { w: [2.4, 6], rough: 0.8 }).draw(g, fill, C.ink); blot(shade, { rough: 1 }).fill(g, C.ink); if (extra) extra(); }), K = C.coat;
    hung(64, 1, '-6,-4! 8,-4! 22,8 30,30 36,72! 22,76! 20,60! 22,104 -20,104! -20,58! -24,74! -37,70! -30,28 -20,8', '10,-2! 24,12 30,34 36,72! 24,75! 20,46! 24,104! 4,104! 12,60', K[0], () => { for (const y of [30, 52, 74]) dot(g, -3, y, 3, 3, C.ink); });
    hung(126, 1, '-16,20! -20,58 -14,66 16,66 20,56 16,20!', '4,20! 16,20! 20,56 16,66 6,66 12,44', K[1], () => { g.lineWidth = 4; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(-14, 22); g.quadraticCurveTo(0, -18, 14, 22); g.stroke(); form('-18,18! 18,18! 16,40 0,46 -16,40', { w: [2, 4] }).draw(g, K[3], C.ink); });
    hung(188, 0.94, '-6,-4! 8,-4! 22,8 30,30 34,66! 22,70! 20,54! 24,92 -24,92! -20,54! -24,70! -36,66! -30,28 -20,8', '10,-2! 24,12 30,34 34,66! 24,69! 20,44! 25,92! 2,92! 12,56', K[2], () => { for (let i = 0; i < 4; i++) brush(`-20,${36 + i * 15},1 0,${39 + i * 15},4 20,${35 + i * 15},1`, { rough: 0.4 }).fill(g, K[3]); });
  }
  /* the window, and the yard behind it at night. The sill is at SILL: that is where the cat sits */
  const SILL = -186;
  function pane(g) {
    const full = pot === 'full'; blot(`252,-430! 430,-434! 430,${SILL - 2}! 252,${SILL}!`, { rough: 1 }).fill(g, full ? '#7fb7e8' : '#473d36'); if (!full) { dot(g, 356, -306, 22, 22, '#a89c8a'); dot(g, 347, -311, 19, 19, '#473d36'); for (const [x, y, w] of [[300, -322, 2], [326, -286, 1.6], [318, -352, 2], [380, -338, 1.8], [290, -262, 1.7]]) dot(g, x, y, w, w, '#a89c8a'); }
    brush('430,-262,9 392,-286,6 372,-282,2', { rough: 1 }).fill(g, C.ink); brush('404,-278,4 396,-306,1', { rough: 1 }).fill(g, C.ink); brush('424,-238,6 398,-246,1.4', { rough: 1 }).fill(g, C.ink);
    for (const q of ['252,-430,9 252,-300,9 253,-180,9', '326,-430,6 326,-300,6 327,-184,6', '246,-258,6 330,-259,6 430,-261,6']) brush(q, { rough: 0.7 }).fill(g, full ? C.paper : C.ink); brush(`247,-400,1 247,-290,2.4 248,${SILL},1.4`, { rough: 0.6, dry: 0.2 }).fill(g, full ? C.ink : C.far);
    blot(`238,${SILL}! 430,${SILL - 3}! 430,${SILL + 13}! 262,${SILL + 14}!`, { rough: 0.8 }).fill(g, full ? C.paper : C.ink); brush(`238,${SILL},2 340,${SILL - 1},4 430,${SILL - 2},3`, { rough: 0.8 }).fill(g, full ? C.ink : C.sheen);
  }
  /* where the health bar reaches far down, what hangs under it hangs lower (dy, in paintRoom), or one would read half a word */
  const postAt = (v) => Math.max(v.l + 52, -218), SHELF = -126;
  /* where the lamp falls on the wall. The same seed for the ink and for the colour: one lies exactly on the other */
  const pool = (g, x) => { seed(250400); const q = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 1 + 0.05 * hash(i * 5); q.push(`${(x + 16 + Math.cos(a) * 118 * r).toFixed(1)},${(-284 + Math.sin(a) * 112 * r).toFixed(1)}`); } blot(q.join(' '), { rough: 2, step: 8 }).fill(g, C.light); feather(q.concat(q[0]).join(' '), { n: 90, len: [8, 30], w: 7, flat: 1, flip: 1 }).fill(g, C.light); };
  /* four of them, side by side: he has gone through it once with his hand. Seen from the poster */
  const CUTS = ['-150,-128,2 -126,-34,22 -84,62,20 -34,148,2', '-96,-142,2 -66,-38,29 -24,62,25 26,150,2', '-36,-140,2 -4,-40,27 38,54,24 84,140,2', '28,-122,2 56,-44,20 92,30,17 126,96,2'];
  const cuts = (g, x, y) => { seed(250500); for (const [w, c] of [[9, C.ink], [0, C.light]]) for (const q of CUTS) { const p = q.split(' ').map((a) => a.split(',').map(Number)); brush(p.map(([a, b, l]) => `${x + a},${y + b},${l + w}`).join(' '), { rough: w ? 1 : 2.2, step: 6, seed: 250510 + p[0][0] }).fill(g, c); if (!w) for (const d of [0, 1]) feather(p.map(([a, b, l], i) => `${x + a + (d ? 0.42 : -0.42) * l},${y + b}`).join(' '), { n: 11, len: [6, 22], w: 7, dir: d ? -0.5 : 2.6 }).fill(g, c); } };
  function paintRoom(g, mode, v) {
    seed(250000 + mode * 60); const px = postAt(v), full = pot === 'full', dy = clamp(v.t + 368, 0, 32), lower = (fn) => at(g, 0, dy, 0, 1, fn); g.fillStyle = full && !mode ? C.wall : C.ink; g.fillRect(-520, -560, 1040, 620);
    if (!full || mode) for (const q of ['-500,-330,8 -430,-344,34 -330,-326,10', '-500,-210,10 -420,-196,36 -300,-206,12', '-470,-88,8 -390,-70,30 -290,-84,10', '20,-380,10 210,-360,34 430,-372,12', '60,-150,10 240,-130,36 430,-146,14']) brush(q, { rough: 2, dry: 0.5, bristle: 3.2, step: 9 }).fill(g, full ? C.wall : C.dim);      // what the sponge of three years has left on the wall
    if (!mode) {
      // the sun comes in low there, as soon as there is somebody whom it can shine on
      if (full) for (const [x, y, w, h] of [[36, -236, 118, 98], [168, -240, 118, 98], [44, -126, 118, 92], [176, -130, 118, 92]]) quad(g, [[x, y], [x + w, y - 6], [x + w + 26, y + h - 6], [x + 26, y + h]], C.light); pane(g); coats(g);
      lower(() => { hatch(`-352,-334! ${px - 40},-404! ${px - 20},-176! -366,-296!`, { a: -0.06, s: 8.4, w: 2.2, fray: 30, dash: 90 }).fill(g, full ? C.light : C.far); pool(g, px);
        hatch(`${px - 130},-214! ${px + 130},-214! ${px + 120},-160! ${px - 120},-160!`, { a: 0.16, s: 7, w: 3.2, fray: 30 }).fill(g, full ? C.wall : C.ink); brush(`${px + 44},-204,2 ${px + 60},-280,12 ${px + 52},-350,2`, { rough: 1.4, dry: 0.4 }).fill(g, full ? C.wall : C.ink); });      // it is round, and nobody has dusted it
      if (full) { for (const q of ['-520,-560! -250,-560! -330,-400! -396,-250! -520,-120!', '250,-560! 520,-560! 520,-60! 430,-60! 420,-330!']) hatch(q, { a: 0.9, s: 11, w: 5, fray: 60 }).fill(g, C.ink); hatch('40,-170! 236,-176! 226,-120! 60,-112!', { a: 0.7, s: 8, w: 2.6, fray: 40 }).fill(g, C.ink); feather('-520,-4 520,-4', { n: 60, len: [3, 13], w: 15, dir: -1.3, flat: 1 }).fill(g, C.ink); }
      lower(() => { poster(g, px, -278, -0.045, false); brush('-370,-520,3 -371,-400,3.4 -366,-346,3.4', { rough: 0.5 }).fill(g, C.far); heater(g, -366, -348, -0.7); });
      g.fillStyle = C.ink; blot(`-520,${SHELF}! -300,${SHELF - 3}! -300,${SHELF + 14}! -520,${SHELF + 16}!`, { rough: 0.8 }).fill(g, C.ink); brush(`-520,${SHELF},3 -400,${SHELF - 1},5 -304,${SHELF - 2},3`, { rough: 0.8 }).fill(g, C.rim); hatch(`-520,${SHELF + 16}! -300,${SHELF + 12}! -310,${SHELF + 50}! -520,${SHELF + 60}!`, { a: 0.1, s: 8, w: 2, fray: 40 }).fill(g, full ? C.ink : C.dim);
      jar(g, -352, SHELF - 2, 0.9, 'SEEDS'); jar(g, -424, SHELF - 2, 1, 'MORE');
    } else {
      pane(g); lower(() => { poster(g, px + 4, -270, 0.16, true); cuts(g, px - 26, -284); }); brush('-372,-470,3 -374,-420,3.4 -368,-360,2.4 -362,-352,1', { rough: 0.5 }).fill(g, C.far);      // there is the cable, and there is no lamp
      // the shelf has come off on one side, and the seeds are wherever seeds go
      at(g, -350, SHELF + 6, 0.22, 1, () => { blot('-150,0! 46,-3! 46,12! -150,14!', { rough: 0.8 }).fill(g, C.ink); brush('-150,0,3 -40,-1,5 44,-2,3', { rough: 0.8 }).fill(g, C.rim); }); at(g, -376, SHELF - 6, -1.2, 0.9, () => jar(g, 0, 34, 1, 'SEEDS'));
      const Z = rnd(250030); for (let i = 0; i < 26; i++) { const u = Z(), x = -352 + u * 46 + Z.range(-9, 9), y = SHELF + 2 + u * 100 + Z.range(-16, 16); at(g, x, y, Z() * TAU, 1, () => dot(g, 0, 0, 4.4, 2.3, C.rim)); }
    }
    g.fillStyle = C.ink; g.fillRect(-520, -2, 1040, v.b + 20);
  }
  function buildRoom() {
    R = { sprites: [] }; for (const [k, mode] of [['room', 0], ['night', 1]]) for (const [n, which] of [['', 'bare'], ['Red', 'dusk'], ['Full', 'full']]) L[k + n] = Stage.layer((g, v) => dyed(which, () => paintRoom(g, mode, v)), 0.5);
    R.wall = coat('-250,90 -262,-40 -214,-150 -130,-236 -46,-290 10,-338 66,-392 132,-420 196,-392 246,-326 280,-236 302,-120 312,90', { seed: 250203, gap: 62, len: 50, w: [1.4, 4.4], shade: 2.6, flow: (x, y) => [x < 120 ? -0.7 : 0.5, -1] });
    const Z = rnd(250201), low = [], high = []; for (let i = 0; i < 190; i++) { const x = Z.range(30, 340), y = Z.range(-440, -14); if ((y > -330 && x < 190) || Math.pow((x - 120) / 180, 2) + Math.pow((y + 60) / 340, 2) > 1) continue; const a = 1.9 + Z.range(-0.24, 0.24) - (x - 200) * 0.0044; (i % 4 ? low : high).push([x, y, Z.range(20, 50), a, Z.range(3.4, 9)]); } R.tufts = commas(low, 250203); R.sheen = commas(high, 250204);      // so that one sees it is fur, and that it breathes
    R.gleam = brush('124,-372,1 98,-322,9 92,-268,1'); R.wet = blot(F.star(19, 78, 108, 31), { rough: 2, seed: 250600 });
    R.cat = cel(R.sprites, (g) => { blot('-24,6! -27,-18 -18,-38 -21,-52 -23,-76! -13,-68! 7,-69! 17,-79! 17,-54 12,-40 22,-20 24,6!', { rough: 0.7, seed: 250710 }).fill(g, C.ink); brush('-24,-4,.8 -25,-20,2.4 -17,-38,.8', { rough: 0.5, seed: 250711 }).fill(g, C.sheen); brush('-21,-52,.8 -23,-74,2.2! -13,-67,1.8 6,-68,1.6 16,-77,.8', { rough: 0.5, seed: 250712 }).fill(g, C.sheen); }, [-34, -86, 34, 10], 1);
    // a chair from the back row. Somebody was sitting on it
    R.chair = cel(R.sprites, (g) => {
      const edge = pot === 'full' ? C.pale : C.sheen, tubeline = (q) => { line(g, q.map(([x, y]) => [x, y, 9]), C.ink); line(g, q.map(([x, y]) => [x, y, 4]), edge); }; tubeline([[-24, 0], [-26, 40]]); tubeline([[20, 4], [28, 42]]); tubeline([[-20, -4], [-30, -34], [-26, -62]]); tubeline([[-10, 4], [-12, 44]]); tubeline([[32, -2], [42, 34]]);
      for (const [q, sd] of [['-28,-6 -10,-12 28,-10 38,-4 34,6 4,8 -26,6', 250210], ['-40,-72 -30,-78 -14,-74 -16,-46 -28,-42 -38,-46', 250211]]) form(q, { w: [2.4, 4.4], rough: 0.5, seed: sd }).draw(g, pot === 'full' ? C.nose : C.ink, pot === 'full' ? C.ink : C.rim); line(g, [[-32, -70, 0.8], [-24, -72, 3.4], [-19, -69, 0.8]], C.pale); line(g, [[-14, -6, 0.8], [4, -8, 3], [22, -6, 0.8]], C.pale);
    }, [-54, -90, 58, 56], 1);
  }
  /* s.flood. Up to 0.3, and all of it by 0.15, because the game may stop there and nothing is to stay half yellow (the last quarter of his health) one single thing gets its color back: the light. After that nothing, until the last blow: then all the
     rest, his own colors too, breaks out of his face and over everything. fn paints once with the pot it is given; only while it runs is anything painted twice */
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  function spread(g, h, z, x = HOME[0], y = HOME[1]) { g.save(); g.translate(x, y); h.clip(g, (a, b, o) => { o[0] = a * z; o[1] = b * z; }); g.translate(-x, -y); }
  function twice(g, s, fn) { const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn); spread(g, R.wet, 0.4 + 7 * k * (0.35 + 0.65 * k)); dyed('full', fn); g.restore(); }
  function one(g, k, s) { const f = smooth(0.02, 0.15, s.flood || 0); if (pot === 'full') return lay(g, L[k + 'Full']); if (f >= 1) return lay(g, L[k + 'Red']); lay(g, L[k]); if (f <= 0) return; spread(g, R.wet, 4.4 * f * f, postAt(Stage.view), -284); lay(g, L[k + 'Red']); g.restore(); }
  /* the lamp goes out, and he takes the wall with him. It comes back when he has turned out to be small */
  function classroom(g, t, s) {
    const e = s.enraged, gone = s.mood === 'dying', away = gone ? smooth(0.62, 1.05, s.moodT) : 0, k = (e <= 0 ? 0 : smooth(0, 0.6, e)) * (1 - away), hp = s.hp === undefined ? 1 : s.hp;
    for (const [n, due] of [['night', e > 0 || hp < 0.7], ['nightRed', hp < 0.34], ['nightFull', hp < 0.34], ['roomFull', hp < 0.34]]) if (due && L[n].dirty) { L[n].paint(); break; }       // a picture nobody needs yet is painted in a quiet moment before that, and one at a time
    twice(g, s, () => {
      if (k < 1) { one(g, 'room', s); if (gone && s.moodT > 1.05) { bubbles(g, t, s.moodT - 1.05); cat(g, t, s, smooth(1.4, 1.9, s.moodT)); } else lives(g, t, s); }
      if (k >= 1) { one(g, 'night', s); cat(g, t, s); } else if (k > 0) { g.save(); g.beginPath(); const x = lerp(-470, 470, k); g.moveTo(-520, -520); for (let i = 0; i <= 18; i++) g.lineTo(x + (i % 2) * 46 + Math.sin(i * 2.1) * 20, -480 + i * 40); g.lineTo(-520, 260); g.closePath(); g.clip(); one(g, 'night', s); cat(g, t, s); g.restore(); }
      if (!gone || s.moodT < 1.02) shrink(g, gone ? s.moodT : 0, () => bulk(g, t, s, live(t, s)));
    });
  }
  /* and something else has been sitting out there every night since September, and looks at him the way one looks at a cake. When he gets angry it is not so sure any more */
  function cat(g, t, s, gone = 0) {
    if (Stage.view.r < 300) return; const low = smooth(0.25, 0.8, s.enraged) * (1 - gone), x = 352, y = SILL, look = [clamp((-30 - x) / 300, -1, 1), 0.5], lid = (t + 1) % 4.3 < 0.14 ? 0.12 : 1, z = low > 0.5 && !s.calm ? Math.sin(t * 43) * 0.9 : 0; g.save(); g.beginPath(); g.rect(256, -440, 180, 440 + y); g.clip(); g.translate(x + z, y + 52 * low);
    R.cat.draw(g); for (const d of [-1, 1]) { dot(g, d * 8.4 - 2, -60, 5.8, (low > 0.5 ? 6.4 : 4.6) * lid, C.pale); dot(g, d * 8.4 - 2 + look[0] * 2, -60 + look[1], low > 0.5 ? 1.5 : 2.3, 4 * lid, C.ink); } tube(g, [[20, -6, 9], [30 + 3 * Math.sin(t * 1.3), -20, 8], [27 + 7 * Math.sin(t * 1.3 - 0.6), -38, 7]], C.ink, { w: [0, 0], round: 1 }); g.restore();
  }
  /* the snake is not gone at all. It is in with the seeds, and as soon as it is quiet it has a look whether he is still there */
  const SHY = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, dread: 1, crossed: 1, dying: 1 };
  function lives(g, t, s) {
    cat(g, t, s); if (Stage.view.l > -330) return; const u = (t + 2) % 11, up = SHY[s.mood] || s.enraged > 0.2 ? 0 : smooth(3, 3.5, u) * (1 - smooth(8.4, 8.6, u)), x = -352, y = SHELF - 73, look = clamp(Math.sin(t * 0.9) * 2, -1, 1), lid = t % 3.1 < 0.13 ? 0.15 : 1; if (up < 0.02) return;
    at(g, x, y, 0, 1, () => { g.fillStyle = C.ink; g.fillRect(-22, -12 * up, 44, 13 * up + 1); for (const d of [-1, 1]) { dot(g, d * 7 + 1, -6 * up, 4.6, 5 * up * lid, C.pale); dot(g, d * 7 + 1 + look * 2, -6 * up, 2, 3.2 * up * lid, C.ink); } at(g, 0, -12 * up, -0.1 * up, 1, () => { quad(g, [[-25, -12], [25, -12], [26, 1], [-26, 1]], C.rim); quad(g, [[-22, -9.6], [22, -9.6], [23, -1.6], [-23, -1.6]], C.ink); }); });
  }
  /* and the fish is back in its bowl. It will not say a word about it. u: seconds since he is small */
  function bubbles(g, t, u) {
    const x = 196, y = -4, k = outBack(clamp((u - 0.25) / 0.3)); if (k <= 0) return; at(g, x, y, 0, k, () => {
      form('-32,-66! -44,-40 -34,-10 -14,0 14,0 34,-10 44,-40 32,-66!', { w: [2.4, 5.4], rough: 0.5, seed: 250700 }).draw(g, C.pale, C.ink); blot('-41,-42! 0,-38 41,-43! 34,-14 14,-3 -14,-3 -34,-14', { rough: 0.6, seed: 250701 }).fill(g, pot === 'full' ? '#7fb7e8' : C.dim); brush('-34,-52,1 -38,-38,4 -31,-18,1', { rough: 0.4, seed: 250702 }).fill(g, C.pale);
      const a = Math.sin(t * 1.4) * 15, d = Math.cos(t * 1.4) > 0 ? 1 : -1; at(g, a, -23 + Math.sin(t * 1.7) * 2, 0, 1, () => { g.scale(d, 1); G.fish.fill(g, C.ink); g.scale(0.8, 0.74); G.fish.fill(g, pot === 'full' ? C.wood : C.pale); dot(g, 8, -2.4, 2.6, 2.6, C.ink); }); const q = (t * 0.6) % 1; dot(g, a + d * 15, -30 - q * 12, 2.4 * (1 - q) + 1, 2.4 * (1 - q) + 1, C.pale);
    }, Math.max(0.01, k));
  }
  /* there is a lot of him, and as it turns out it is all hair. mt: seconds since he began to go */
  function shrink(g, mt, fn) { const small = smooth(0.5, 1.02, mt), k = (1 - small) * (1 - small), w = Math.sin(mt * 47) * 46 * small * (1 - small); g.save(); if (small > 0) { g.translate(14 + w, -6 - Math.sin(small * Math.PI) * 40); g.rotate(w * 0.006); g.scale(lerp(0.13, 1, k), lerp(0.13, 1, k)); g.translate(-14, 6); } fn(); g.restore(); }
  function bulk(g, t, s, f) {
    const b = Math.sin(t * 1.15), push = f.q.puff, heave = (x, y, o) => { const k = clamp((-y) / 400); o[0] = x - b * 5 * k - f.wall * 0.3; o[1] = y - b * 4 * k; }, e = s.enraged;
    R.wall.draw(g, C.ink, pot === 'full' ? C.ink : C.sheen, 1 + push * 0.4, heave); R.tufts.fill(g, C.tuft, heave); R.sheen.fill(g, C.sheen, heave); R.gleam.fill(g, C.rim, heave);
    if (e > 0.3) { const h = [0, 0], k = outBack(clamp((e - 0.3) / 0.25)); heave(286, -172, h); at(g, h[0], h[1], 0.62 + b * 0.02 + f.turn * 0.2, Math.max(0.01, k), () => R.chair.draw(g)); for (const [x, y, a] of [[258, -150, -1.1], [304, -158, -2.2], [286, -218, 1.9]]) line(g, [[x, y, 1], [x + Math.cos(a) * 16, y + Math.sin(a) * 16, 9], [x + Math.cos(a) * 34, y + Math.sin(a) * 34, 0.8]], C.ink); }       // and hair over it
  }

  /* ================================================================ HAM
     Head space: 0,0 is between his eyes, and that hangs at scene HOME. He stands at y 204. He is seen from his left: the far eye and cheek are on our left, smaller */
  const HOME = [-34, -192];
  const lies = (x, y) => [(x + 30) * 0.7, (y - 40) * 0.6 + 36];         // hair grows away from the nose, and hangs
  /* A pose is plain numbers, so any two moods blend.
       x y turn size  tall stretches him upward from the desk (- squats)      puff 0..1 his hair stands on end      live how much he darts about      dusk 0..1 the light leaves his face
       ear [far, near] turned away from the middle, fold 0..1 pulled down      lid bot 0 open .. 1 shut, happy closed the other way round, wince screwed shut, white 0..1 the eye swells and shows its rim
       lash [far, near] the heavy line over the eye: [up, ang (+ angry)]      wheel how fast it turns      lead [x, y, weight] looks elsewhere, cross 1 at his own nose
       gape 0 the small mouth .. 1 the real one      m open smile teeth      cheek [far, near] how full, push the X wants out, chew, whisk whiskers forward, twitch the nose
       paw [x, y, rot] his near hand, coming up under the chin: the wrist, and where the fingers point. spread, curl. side 1: the same arm goes round behind the cheek instead, to high
       root [near x y, far x y] where the arms come out of him      hold 1: the far hand lies on your page, 0: it is up here too, at left      pen 0..1 how much is left of a pencil
       hat [x, y, turn]      cage 1: he holds it in front of his face      door 1 shut      sweat, spill what flies out of him, kept 0: his cheeks are really empty, over 1 the mouth comes down over the page, scrap how much of it still hangs out */
  const REST = [56, 158, -1.4], ELBOW = [172, 232, -42, 146], SIDES = [118, 232, -120, 232];      // he rests his hands on what he has eaten. The elbows are down behind the desk: an arm that starts at the chin is a tusk
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  const HAM = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, tall: 0, puff: 0, live: 1, dusk: 0, ear: [0, 0], fold: [0, 0], lid: [0, 0], bot: [0, 0], happy: [0, 0], wince: 0, white: 0, lash: [[0, 0], [0, 0]],
      wheel: 1, lead: [0, 0, 0], cross: 0, gape: 0, m: { open: 0, smile: 0, teeth: 34 }, cheek: [1, 1], push: 0, chew: 1, whisk: 0, twitch: 1,
      paw: REST, spread: 0.7, curl: 0, side: 0, high: [252, 40, 0.2], root: ELBOW, hold: 1, left: [-58, 162, -4.88], pen: 0,
      hat: [0, 0, 0], cage: 0, door: 0, sweat: 0, spill: 0, kept: 1, over: 0, scrap: 0,
    },
    /* he washes. He has all day. One eye checks that you are watching */
    smug: (mt, t) => {
      const u = mt % 3.6, k = track(u, [[0.12, 0], [0.62, 1], [0.86, 0.1, true], [1.36, 1], [1.6, 0, true], [9, 0]]), rub = smooth(1.62, 1.7, u) * (1 - smooth(2.2, 2.3, u)), z = Math.sin(t * 71) * rub, peek = smooth(2.34, 2.42, u) * (1 - smooth(3.3, 3.4, u));
      return { x: -14 + z * 1.6, y: 9 + 5 * k, turn: 0.07 + 0.09 * k + 0.05 * rub + z * 0.012 - 0.05 * peek, live: 0.2, ear: [-0.08, -0.12 * rub + z * 0.09], fold: [0, k + 0.16 * rub], happy: [0, peek > 0.5 ? 0 : 1], lid: [lerp(0.36, 0.3, peek), 0.2 * peek], bot: [0.16, 0.2 * peek], lash: [[7, 0], [8 * peek, 0]], lead: [0.25 * (1 - peek), lerp(0.2, 0.55, peek), 0.8], m: { open: 0, smile: 1, teeth: 34 }, cheek: [1.08, 1.12], chew: 0, whisk: 0.3,
        side: 1, high: [lerp(206, 172, k) + z * 5 - 6 * rub, lerp(-112, -8, k) + Math.cos(t * 71) * 5 * rub + 10 * rub, lerp(-0.55, -1.15, k) - 0.3 * rub], spread: 0.8, curl: 0.15 + 0.35 * rub, hat: [-3, 0, -0.05] };
    },
    /* he thinks best on a full mouth. That was your pencil */
    think: (mt, t) => {
      const left = 1 - clamp(((mt + 0.05) % 3.4) / 2.7), gnaw = left > 0 ? Math.sin(t * 34) : 0;
      return { x: -8, y: -6 + gnaw * 0.8, turn: -0.07, tall: 0.035, live: 0.35, ear: [-0.16, -0.12], lash: [[9, -0.1], [3, 0.1]], lid: [0, 0.16], lead: [-0.6, -0.95, 0.95], wheel: 2.4, m: { open: 3 + gnaw * 2, smile: 0.1, teeth: 36 }, cheek: [1.04, 0.98], chew: 0.25, whisk: 0.7,
        paw: [lerp(41, 93, left) + gnaw, lerp(122, 136, left) + gnaw, -0.4], curl: 0.75, spread: 0.1, pen: left };
    },
    /* you took it. It was right there and you took it */
    rattled: (mt, t) => {
      const hop = track(mt, [[0, 1], [0.1, 1.25], [0.34, 0, true], [9, 0]]), z = Math.sin(t * 57);
      return { x: z * 1.3, y: -10 - 20 * hop, tall: 0.05 + 0.03 * hop, turn: 0.03, puff: 1, live: 0, ear: [-0.3, -0.26], white: 1, lash: [[17, -0.12], [18, -0.12]], wheel: 9, lead: [0, 0.4, 0.4], m: { open: 13, smile: -0.4, teeth: 30 }, cheek: [1.06, 1.08], chew: 0, whisk: 1, twitch: 0, push: 0.3,
        paw: [88, 122 - 10 * hop + z, -0.3], spread: 1.35, hat: [3, -30 * hop - 4, 0.16 + 0.12 * hop], sweat: 1 };
    },
    /* it all comes out */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.4, 1.1, mt), w = Math.sin(t * 46) * (mt > 0.2 ? 1 : 0) * k;
      return { x: 12 + 20 * b * k + w, y: -4 - 12 * b * k, turn: 0.06 + 0.15 * b * k, tall: -0.05 * b * k, live: 0, puff: 0.6 * b, ear: [0.3, 0.42], wince: 1, lash: [[-4, 0.2], [-4, 0.2]], wheel: 6, gape: 0.12 + 0.34 * b * k, m: { open: 12, smile: -0.7, teeth: 36 }, cheek: [lerp(0.86, 0.72, b), lerp(0.84, 0.66, b)], chew: 0, whisk: -0.8,
        root: [112, 232, -42, 146], paw: [84, 126, 0.75], spread: 1.2, hat: [-22 * b * k, -16 * b * k, -0.36 * b * k], spill: b, sweat: 0.6 };
    },
    /* he has changed his mind about the cage */
    dread: (mt, t) => {
      const z = Math.sin(t * 61) * 1.4; return { x: 4 + z, y: 20, turn: 0.02, tall: -0.05, size: 0.97, live: 0, puff: 0.8, ear: [0.52, 0.5], white: 1, lash: [[14, -0.3], [15, -0.3]], wheel: 7, lead: [0.05, -0.9, 0.75], m: { open: 5, smile: -0.8, teeth: 28 }, cheek: [1.04, 1.04], chew: 0, whisk: -0.5, twitch: 1.6,
        cage: 1, door: smooth(0.16, 0.24, mt), root: SIDES, paw: [127, 124, -1.02], spread: 0.25, curl: 0.24, hold: 0, left: [-155, 127, 1.0], sweat: 1 };
    },
    /* nothing moves but the wheel */
    windup: (mt, t) => {
      const k = smooth(0, 0.9, mt), z = Math.sin(t * 52) * k; return { x: -12 + z * 0.8, y: 22, turn: -0.04, size: 1.06, tall: -0.05, live: 0, dusk: 1, puff: 0.35 + 0.4 * k, ear: [0.42, 0.36], lid: [0.24, 0.26], lash: [[-6, 0.62], [-6, 0.62]], wheel: 4 + 12 * k, lead: [0, 0.6, 0.5], gape: 0.24 + 0.2 * k, m: { open: 7, smile: 0.7, teeth: 44 }, cheek: [1.12 + 0.05 * z, 1.14 - 0.05 * z], chew: 0, whisk: -0.4, twitch: 2,
        root: [150, 232, -42, 146], paw: [128, 110, 0.3], spread: 1.1 + 0.35 * Math.sin(t * 17), curl: 0.24 + 0.2 * Math.sin(t * 13) };
    },
    /* the mouth goes up, comes down over the edge of the page, and shuts */
    attack: (mt, t) => ({
      x: track(mt, [[0, -8], [0.2, 10], [0.33, -14, true], [1.2, 0]]), y: track(mt, [[0, 16], [0.2, -34], [0.33, 62, true], [0.56, 58], [0.86, 4], [1.2, 0]]), turn: track(mt, [[0, 0], [0.2, 0.07], [0.33, -0.05, true], [1.2, 0]]), size: track(mt, [[0, 1.04], [0.2, 1], [0.33, 1.15, true], [0.6, 1.12], [1, 1]]), tall: track(mt, [[0, 0], [0.2, 0.07], [0.33, -0.05, true], [0.9, 0]]), live: 0,
      dusk: mt < 0.8 ? 1 : 0, puff: 0.4, ear: [0.4, 0.4], lid: [0.1, 0.1], lash: [[-4, 0.45], [-4, 0.45]], wheel: 10, gape: track(mt, [[0, 0.2], [0.2, 1.05], [0.3, 1.1], [0.345, 0, true]]), m: { open: 0, smile: 0.4, teeth: 42 }, cheek: track(mt, [[0.34, [1, 1]], [0.44, [1.2, 1.26], true], [1.2, [1.12, 1.16]]]), chew: mt > 0.62 ? 1.6 : 0, whisk: 0.8, root: [164, 232, -268, 150], over: mt > 0.22 && mt < 0.84 ? 1 : 0, scrap: mt < 0.34 ? 0 : track(mt, [[0.56, 1], [1.16, 0]]),
      paw: track(mt, [[0, [128, 110, 0.3]], [0.2, [178, 80, 0.5]], [0.36, [142, 108, -0.6], true], [0.58, [138, 112, -0.7]], [0.88, [72, 156, -1.3]]]), spread: 1.2, hat: track(mt, [[0, [0, 0, 0]], [0.2, [0, -4, 0.05]], [0.34, [4, -34, 0.2], true], [0.6, [0, 0, 0], true]]),
    }),
    /* you have seen hamsters yawn. You have not seen this one */
    roar: (mt, t) => ({
      x: Math.sin(t * 49) * 2.2, y: 12 + Math.sin(t * 43) * 1.6, turn: Math.sin(t * 2.9) * 0.03, size: 1.08, tall: 0.05, live: 0, puff: 1, ear: [0.46, 0.44], bot: [0.42, 0.4], lid: [0.24, 0.22], lash: [[-4, 0.8], [-4, 0.8]], wheel: 14, gape: 1.06 + Math.sin(t * 23) * 0.03, cheek: [1.05, 1.08], chew: 0, whisk: 1.1, twitch: 0,
      root: [176, 232, -176, 232], paw: [214, 118, 0.5], spread: 1.35, hold: 0, left: [-176, 122, -0.45], hat: [Math.sin(t * 31) * 3, -16, Math.sin(t * 27) * 0.08],
    }),
    /* see SHRUNK: he is not that big. He never was */
    dying: (mt, t) => ({
      x: Math.sin(t * 51) * 2 * (1 - smooth(0.3, 0.5, mt)), y: track(mt, [[0, -14], [0.14, -10], [0.42, -4]]), live: 0, puff: track(mt, [[0, 1], [0.4, 0.4]]), white: 1, lash: [[16, -0.3], [18, -0.3]], wheel: 8, lead: [0, 0.1, 1], ear: [-0.2, -0.2], gape: track(mt, [[0.42, 0], [0.5, 0.62, true]]), m: { open: 2, smile: -0.8, teeth: 30 }, cheek: track(mt, [[0, [1, 1]], [0.12, [1, 1]], [0.4, [1.42, 1.44]], [0.9, [0.6, 0.6]]]), chew: 0, whisk: -0.3,
      root: SIDES, paw: [70, 92, -0.7], spread: 1.1, hold: 0, left: [-104, 96, 0.7], hat: [0, 0, 0], sweat: mt < 0.42 ? 1 : 0, spill: mt > 0.44 ? 1 : 0, kept: mt < 0.45 ? 1 : 0,
    }),
    /* there is something on his nose */
    crossed: (mt, t) => {
      const j = track(mt, [[0, 0], [0.07, 1.2], [0.15, 1], [0.26, 0.28, true], [9, 0.28]]), sn = mt > 0.95 && mt < 1.35 ? 1 : 0;
      return { x: 30 * j, y: 20 * j, turn: 0.16 * j, live: 0, tall: -0.02, ear: [-0.06, 0.2], fold: [0.75, 0], cross: 1, white: 0.62, lid: [0.26, 0.16], lash: [[-3, 0.3], [5, 0.1]], wheel: 0.25, m: { open: 0, smile: -1, teeth: 34 }, cheek: [1.02, 1.16], chew: 0, whisk: -0.5 + 0.8 * sn, twitch: sn * 4,
        paw: [46, 150, -1.5], spread: 0.3, curl: 0.3, hat: [-7, 2, -0.2] };
    },
  };
  const HAM_SPEED = { hurt: 0.05, dread: 0.12, attack: 0.06, rattled: 0.09, windup: 0.3, roar: 0.14, smug: 0.22, think: 0.2, dying: 0.06, crossed: 0.03 };
  /* hit again before the last one is over: he stays in it */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };

  /* what a hamster does all day */
  const DAY = 13.4;
  function habit(t) {
    const u = ((t % DAY) + DAY) % DAY, n = Math.floor(t / DAY), on = (a, b, i = 0.08, o = 0.1) => smooth(a, a + i, u) * (1 - smooth(b - o, b, u)), burst = u % 1.25 < 0.86 ? 1 : 0;
    return { chew: (on(0, 2.4) + on(5.5, 6.9, 0.05, 0.02) + on(11.5, DAY)) * burst, sniff: on(2.4, 3.6) + on(12.3, 13.1), way: n % 2 ? 1 : -1, wash: u > 3.6 && u < 5.5 ? (u - 3.6) / 1.9 : -1, stop: on(6.9, 10.9, 0.02, 0.05), out: u > 7.4 && u < 10.9 ? (u - 7.4) / 3.5 : -1, shake: on(10.9, 11.5, 0.03, 0.15) };
  }
  /* small animals do not glide from one place to another, they are simply there. every: how often, about */
  function dart(t, every, sd) { const k = t / every + 0.3 * Math.sin(t * 0.9 + sd), i = Math.floor(k), u = (k - i) * every, q = 1 - Math.exp(-u * 36) * Math.cos(u * 48), a = hash(i * 7 + sd), b = hash(i * 7 + 7 + sd); return a + (b - a) * q; }
  /* what the habits do to a pose */
  const OVER = {
    sniff: (h, t) => ({ tall: 0.05, y: -8, x: h.way * 14, turn: h.way * 0.07, ear: [-0.2, -0.18], lead: [h.way * 0.7, -0.6, 0.9], m: { open: 0, smile: 0, teeth: 34 }, chew: 0, whisk: 1, twitch: 2.6, paw: [50, 146, -1.25], curl: 0.35 }),
    wash: (h, t) => { const u = (h.wash * 2.999) % 1, k = Math.sin(u * Math.PI); return { turn: 0.09 * k - 0.02, y: 7, x: -4 + 9 * k, lid: [0.5 * k, 0], happy: [0, k > 0.25 ? 1 : 0], ear: [0, 0.34 * k], chew: 0, root: [62, 238, -42, 146], paw: [lerp(30, 92, k), lerp(96, 18, k), lerp(-0.5, 0.35, k)], spread: 0.5, curl: 0.25, m: { open: 0, smile: 0.5, teeth: 34 }, twitch: 1.6 }; },
    /* it tries, about every quarter of a minute. He does not even look */
    out: (h, t) => { const o = h.out, shove = Math.max(0, Math.sin(o * 38)) * smooth(0.08, 0.2, o) * (1 - smooth(0.6, 0.64, o)), go = smooth(0.5, 0.6, o) * (1 - smooth(0.84, 0.95, o)), tap = go * (0.86 + 0.14 * Math.sin(clamp((o - 0.6) / 0.05) * Math.PI)); return { size: 1 + 0.085 * smooth(0, 0.45, o) * (1 - smooth(0.88, 1, o)), y: 9 * smooth(0, 0.45, o), x: 3, lead: [0.06, 0.34, 1], lash: [[4, 0.05], [4, 0.05]], push: smooth(0.06, 0.3, o) * (1 - smooth(0.6, 0.64, o)) * (0.6 + 0.6 * shove) - 0.35 * tap * (o > 0.6 ? 1 : 0), chew: 0, live: 0, twitch: 0, wheel: 0.5, paw: [lerp(REST[0], 122, tap), lerp(REST[1], 112, tap), lerp(REST[2], 1.15, tap)], spread: 0.45, curl: 0.2 * tap }; },
    /* you have something ready. He holds on to what he has */
    load: (l, t) => { const k = smooth(0.72, 1, l), z = Math.sin(t * 47) * k; return { x: 26 * k + z, y: 10 * k, turn: 0.1 * k, tall: -0.03 * k, live: 0, ear: [0.3 * k, 0.34 * k], fold: [0, 0], lash: [[10 * k + 4, -0.12], [12 * k + 4, -0.14]], white: 0.5 * smooth(0.5, 0.8, l), happy: [0, 0], lid: [0, 0], bot: [0, 0], wheel: 3 + 5 * k, lead: [0, 0, 0], m: { open: 0, smile: 0.85, teeth: lerp(34, 40, l) }, chew: 0, whisk: -0.5 * k, twitch: 1 + 2 * k, cheek: [1 + 0.1 * k, 1 + 0.12 * k], push: 0.45 * k + 0.1 * z, side: 0, paw: k > 0 ? [lerp(REST[0], 120, k), lerp(REST[1], 122, k), lerp(REST[2], 1.1, k)] : REST, spread: 1, curl: 0.1, pen: 0, hold: 1 - smooth(0.4, 0.8, k), left: [-136, 122, -1.1], sweat: smooth(0.5, 0.75, l), hat: [0, -3 * k, 0.05 * k] }; },
  };

  function buildHam() {
    seed(251000); G = { pose: steady(HAM, HAM_SPEED), look: F.gaze(300), sprites: [], spin: 0, now: null, free: 0, eager: 0, munch: 0, gl: 0, lag: { cx: spring(230, 11), cy: spring(280, 12), hat: spring(190, 9), hatY: spring(260, 11), door: spring(90, 5) } };
    const soft = { rough: 0.7 };
    // ears: the near one has been in a fight
    G.earF = coat('-34,20! -48,-30 -36,-74 -4,-86 28,-66 36,-22 28,20!', { seed: 251010, gap: 44, len: 13, w: [3.4, 7], flow: (x, y) => [x, -60], skip: (x, y) => y < -40 });
    G.earFin = blot('-22,12! -32,-26 -24,-58 -4,-68 16,-52 20,-20 12,12!', soft);
    G.earN = coat('-50,30! -62,-14 -54,-62 -20,-92 22,-90 34,-66! 46,-74! 60,-38 56,8 38,38!', { seed: 251011, gap: 46, len: 14, w: [3.4, 8], flow: (x, y) => [x, -60], skip: (x, y) => (x < 30 ? y < -50 : y > -24) });
    G.earNin = blot('-32,24! -44,-14 -36,-52 -12,-72 14,-70 26,-46! 40,-50! 42,-20 28,24!', soft); G.earNsh = blot('30,-60! 12,-34 16,-6 -2,14 2,40! 70,40! 70,-60!', soft);
    // the skull, and what the light does to it
    G.skull = coat('-196,264! -206,144 -182,56 -146,-14 -80,-64 10,-84 100,-86 182,-58 250,4 280,94 294,264!', { seed: 251020, gap: 62, len: 24, w: [4, 9], flow: lies, bald: 0.2 });
    G.blaze = coat('-28,-130! -24,-70 -2,2 32,-56 58,-130!', { seed: 251021, gap: 38, len: 16, flow: lies });
    G.shade = coat('214,-150! 216,-78 206,-50 222,-30 186,-14 220,22 180,42 230,76 210,264! 520,264! 520,-150!', { seed: 251022, gap: 54, len: 40, flow: () => [-1, 0.25] });
    G.mask = coat('-32,4 14,16 46,52 92,72 124,100 110,264! -200,264! -190,130 -160,66 -112,50 -66,30', { seed: 251023, gap: 54, len: 22, flow: lies });
    // under his chin it is night
    G.throat = coat('-96,276! -92,190 -70,122 -36,96 14,100 60,124 72,190 80,276!', { seed: 251026, gap: 40, len: 20, flow: () => [0, 1] });
    // in ink his coat is black. What makes it a coat is the lamp: dry strokes, the way the hair lies, thick where it looks at the light and thinning out towards the dark side of his face
    G.comb = merge(...[[-128, -40, -150, -2, 7], [-112, -54, -134, -22, 5], [-70, -66, -92, -52, 5], [-54, -60, -50, -34, 6], [-36, -70, -34, -38, 8], [-18, -66, -18, -30, 7], [0, -74, -4, -34, 8], [18, -66, 8, -26, 6], [34, -74, 20, -40, 6], [60, -74, 44, -52, 5], [92, -78, 84, -62, 4], [126, -72, 122, -58, 4], [-20, -20, -14, 10, 6], [-6, -24, -4, 14, 7], [10, -18, 4, 8, 5], [-38, -22, -28, 0, 4], [194, -30, 180, -10, 4], [-158, 14, -168, 44, 5]].map(([x0, y0, x1, y1, w]) => brush(`${x0},${y0},.5 ${lerp(x0, x1, 0.45) + (y1 - y0) * 0.06},${lerp(y0, y1, 0.45)},${w} ${x1},${y1},.5`, { rough: 0.9, dry: 0.2 })));
    // cheeks. 0,0 is where they are sewn on
    G.farCheek = coat('10,-34 -40,-62 -104,-58 -150,-18 -166,48 -140,112 -80,138 -18,122 20,70 26,14', { seed: 251030, gap: 58, len: 20, w: [4, 8], flow: (x, y) => [x, y * 0.6 + 30], skip: (x, y) => x > -110 && y < 0 });
    G.nearCheek = coat('-18,-26 30,-72 104,-88 182,-54 218,14 204,88 142,128 62,122 0,84 -28,28', { seed: 251031, gap: 58, len: 24, w: [4, 10], flow: (x, y) => [x, y * 0.6 + 30], skip: (x, y) => x < 80 && y < 60 });
    G.fish = blot('20,0! 11,-7 1,-9 -9,-4 -20,-10! -17,0 -20,10! -9,4 1,9 11,7', { rough: 0.3, step: 3 });
    G.cheekSh = coat('70,150! 124,104 172,70 196,6 186,-80! 300,-80! 300,150!', { seed: 251032, gap: 50, len: 36, flow: () => [-0.8, -0.6] });
    G.farSh = merge(blot('-170,150! -184,20! -158,58 -120,84 -66,92 -16,84! 10,150!', { rough: 0.8 }), feather('-178,26 -156,58 -118,82 -64,90 -18,82', { n: 26, len: [12, 42], w: 9, dir: -1.2, flat: 1 }));       // in round two the light comes from the cuts, and that is not enough for all of it
    G.armSh = blot('-96,150! -90,112 -52,96 0,84! 40,76! 40,150!', { rough: 0.8 });       // what lies in the shadow of his arm
    G.stretch = [brush('-34,-44,1 -84,-32,5 -126,2,1'), brush('34,-50,1 96,-66,6 158,-36,1')];      // as full as this one can get
    // the muzzle: one soft shape without an edge at the top, and a small nose. All of him is big except what he smells and holds with
    G.muzzle = blot('-44,-22 -58,-4 -56,20 -42,34 -18,34 0,24! 18,37 44,39 64,22 66,-6 50,-26 2,-32', { rough: 0.6 });
    G.lips = all(['-59,0,1.2 -57,18,4 -43,34,6.4 -20,35,6.4 0,24,5!', '0,24,5! 17,38,6.6 44,40,6.8 63,23,4.2 67,0,1.2', '0,8,3.4 -1,16,4.6 0,26,5'], brush);
    G.jaw = coat('-62,-10! -112,34 -134,92 -122,152 -78,196 0,212 78,196 122,152 134,92 112,34 62,-10! 0,-24', { seed: 251050, gap: 46, len: 22, w: [4, 8], shade: 1.57, flow: (x, y) => [x, y - 60], skip: (x, y) => y < 48 });
    G.gum = form('-50,-6 -96,34 -116,90 -106,146 -66,184 0,196 66,184 106,146 116,90 96,34 50,-6 0,-18', { w: [5, 7], rough: 0.8 }); G.gullet = blot('-42,8 -82,42 -99,92 -90,140 -56,170 0,179 56,170 90,140 99,92 82,42 42,8 0,-4', { rough: 1 });
    G.nose = form('-20,-8 -9,-14 8,-14 22,-7 16,6 2,15 -13,6', { w: [2.2, 5.4], rough: 0.5 }); G.noseSh = blot('5,-20! 11,-4 2,8 3,20! 30,20! 30,-20!', { rough: 0.6 });
    G.snout = cel(G.sprites, (g) => { G.nose.draw(g, C.nose, C.ink); G.nose.within(g, () => G.noseSh.fill(g, C.ink)); dot(g, -8, -8, 4.4, 2.6, C.pale, -0.3); if (pot === 'bare') brush('-13,-5,.6 -14,2,2.6 -6,9,.6', { rough: 0.2, seed: 251041 }).fill(g, C.pale); }, [-28, -22, 30, 24], 1.2);
    G.chin = form('-26,-22 -30,-4 -22,13 -4,20 14,17 27,4 26,-22', { w: [1.6, 6], shade: 1.5, rough: 0.6 });
    // what he has in there, pressed against the skin from inside. An X as a shape: how far its arms reach, half their width, how deep it is cut in between
    const cross = (r, h, cut) => [0, 1, 2, 3].map((i) => { const a = (i + 0.5) * TAU / 4, c = Math.cos(a), z = Math.sin(a), at2 = (u, v) => `${(c * u - z * v).toFixed(1)},${(z * u + c * v).toFixed(1)}`; return `${(Math.cos(a - TAU / 8) * cut).toFixed(1)},${(Math.sin(a - TAU / 8) * cut).toFixed(1)}! ${at2(r - h, -h)}! ${at2(r - h * 0.3, -h * 0.71)} ${at2(r, 0)} ${at2(r - h * 0.3, h * 0.71)} ${at2(r - h, h)}!`; }).join(' ');
    G.tentX = form(cross(64, 15, 23), { w: [0, 9], shade: 0.8, step: 3 }); G.bareX = blot(cross(57, 9.6, 14), { step: 3 }); G.inkX = blot(cross(51, 5, 7), { step: 3 });
    // where it all began
    const bar = (g, q) => { line(g, q.map(([x, y]) => [x, y, 10]), C.ink); line(g, q.map(([x, y]) => [x, y, 4.6]), C.pale); };
    const wires = (g) => {
      for (const x of [-50, -4, 22, 50]) bar(g, [[x, -8], [x, -38], [x * 0.74, -62], [x * 0.12, -76]]); bar(g, [[-27, -37], [-19, -60], [-3, -76]]);
      bar(g, [[-54, -38], [0, -35], [54, -38]]); g.lineWidth = 10; g.strokeStyle = C.ink; g.beginPath(); g.arc(0, -82, 7, 0, TAU); g.stroke(); g.lineWidth = 4.6; g.strokeStyle = C.pale; g.stroke();
    };
    G.cage = cel(G.sprites, (g) => { wires(g); form('-66,-13! 66,-13! 61,11! -61,11!', { w: [3, 7], rough: 0.5, seed: 251040 }).draw(g, C.tray, C.ink); BT.Type.small(g, 'KEEP SHUT', 4, 1.6, 17, C.ink, 'center', 'Thick'); }, [-80, -102, 80, 30], 1.7);
    G.home = cel(G.sprites, (g) => { wires(g); form('-66,-13! 66,-13! 59,14! -59,14!', { w: [3, 7], rough: 0.5, seed: 251040 }).draw(g, C.tray, C.ink); BT.Type.small(g, 'KEEP SHUT', 6, 4, 16.6, C.ink, 'center', 'Thick');        // clear of the door, which hangs open on the left
    }, [-80, -102, 80, 28], 1.7);
    G.door = cel(G.sprites, (g) => { g.fillStyle = C.ink; g.fillRect(0, -36, 36, 38); for (const w of [10, 4.6]) { const c = w > 5 ? C.ink : C.pale; for (const q of [[[0, 0], [36, 4], [36, -34], [0, -36], [0, 0]], [[12, 0], [12, -36]], [[24, 2], [24, -35]]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); q.forEach((a) => g.lineTo(a[0], a[1])); g.stroke(); } } }, [-10, -46, 48, 14], 1.7);
    G.dusk = coat('-300,-150! -300,30 -214,40 -150,34 -108,64 -60,34 -24,16 16,34 60,40 98,68 150,44 230,50 330,40! 330,-150!', { seed: 251028, gap: 50, len: 30, flow: () => [0.1, 1] });
    G.root = coat('-10,-34! 8,-30 14,-12 10,4 14,18 8,32 -10,36! -16,0', { seed: 251027, gap: 26, len: 22, flow: () => [1, 0], skip: (x, y) => Math.abs(y) > 24 });
    // hands. There is not much to them
    G.palm = form('-17,-4 -11,-15 11,-15 17,-4 15,11 7,18 -7,18 -15,11', { w: [1.8, 4.6], rough: 0.4 });
  }

  /* ---------------------------------------------------------------- one frame of him, in numbers
     The arms are drawn after the page and have to agree with the head, so all of it is worked out once */
  function live(t, s) {
    const was = G.now, load = s.load || 0; if (was && was.t === t && was.mood === s.mood && was.mt === s.moodT && was.e === s.enraged && was.load === load && was.hurt === s.hurt && was.lift === s.lift) return was;
    if (was && (t <= was.t || t - was.t > 0.35)) { for (const k in G.lag) G.lag[k].drop(); G.spin = t; }
    const dt = was ? clamp(t - was.t, 0, 0.1) : 0, jig = s.calm ? 0 : 1, e = s.enraged, blow = s.hurt * s.hurt, can = s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think', h = habit(t), mix = F.mix;
    let q = G.pose(s, t);
    const ease = (k, to, rate) => (G[k] = dt ? G[k] + clamp(to - G[k], -dt * rate, dt * rate) : to), free = smooth(0, 1, ease('free', s.mood === 'idle' && jig ? smooth(0, 0.3, s.moodT) * (1 - smooth(0.1, 0.35, load)) : 0, 9)), eager = smooth(0, 1, ease('eager', can ? 1 : 0, 11)), env = (u) => (u < 0 ? 0 : smooth(0, 0.07, u) * (1 - smooth(0.93, 1, u)));
    if (free > 0.01) {
      if (h.sniff > 0.01) q = mix(q, OVER.sniff(h, t), free * h.sniff); if (h.wash >= 0) q = mix(q, OVER.wash(h, t), free * env(h.wash)); if (h.out >= 0) q = mix(q, OVER.out(h, t), free * env(h.out));
      if (h.stop > 0.01) q = mix(q, { chew: 0, live: 0, twitch: 0 }, free * h.stop); if (h.shake > 0.01) q = mix(q, { puff: 0.8, turn: Math.sin(t * 58) * 0.07, happy: [1, 1], chew: 0, x: Math.sin(t * 58 + 1) * 5 }, free * h.shake);
    }
    if (eager > 0.01 && load > 0) { const g0 = smooth(0.08, 0.28, load) * (1 - smooth(0.4, 0.62, load)) * (t % 1.7 < 0.62 || !jig ? 1 : 0) * eager; G.gl += (g0 - G.gl) * (dt ? 1 - Math.exp(-dt * 26) : 1); const away = smooth(0.08, 0.24, load) * (1 - smooth(0.42, 0.62, load)) * eager; if (away > 0.01) q = mix(q, { lead: [0.02, -0.32, 0.9], happy: [0, 0] }, away * (1 - G.gl)); if (G.gl > 0.01) q = mix(q, { x: q.x - 9, y: q.y + 13, tall: -0.035, turn: q.turn - 0.05, live: 0, chew: 0, ear: [-0.2, -0.16], lid: [0.2, 0.16], lash: [[3, 0.15], [4, 0.15]], lead: [0, 0, 0], happy: [0, 0], wheel: 2, whisk: 0.8 }, G.gl); q = mix(q, OVER.load(load, t), smooth(0.36, 0.66, load) * eager); }
    if (e > 0) q = mix(q, { size: q.size * 1.045, puff: Math.max(q.puff, 0.5), gape: Math.max(q.gape, q.cage > 0.5 || s.mood === 'crossed' ? 0 : 0.11 + 0.03 * Math.sin(t * 5)), wheel: q.wheel * 2.4, m: { open: q.m.open, smile: q.m.smile, teeth: q.m.teeth + 9 }, cheek: [q.cheek[0] * 1.05, q.cheek[1] * 1.06] }, e);
    const calmly = jig ? 1 : 0.35, still = 1 - free * h.stop, breath = Math.sin(t * 6.3) * still * calmly, lv = q.live * jig, chew = q.chew * (s.calm ? 0.5 : ease('munch', idleChew(s, h, q), 8)), ch = t * 25, look0 = G.look(s, t, HOME[0], HOME[1]);
    const f = { t, mood: s.mood, mt: s.moodT, e, load, hurt: s.hurt, lift: s.lift, q, h, breath, blow };
    f.x = HOME[0] + q.x + dart(t, 0.71, 11) * 5 * lv + noise1(t * 40, 6) * 13 * blow * jig; f.y = HOME[1] + q.y + dart(t, 0.93, 23) * 3.4 * lv + breath * 1.1 - 7 * blow; f.turn = q.turn + dart(t, 1.37, 31) * 0.022 * lv + s.beat * 0.01 * Math.sin(t * 6); f.size = q.size * (1 - blow * 0.03); f.tall = q.tall + breath * 0.0035 - blow * 0.05;
    const c = Math.cos(f.turn), z = Math.sin(f.turn); f.to = (x, y) => { const X = x * (1 - f.tall * 0.6) * f.size, Y = ((y - 204) * (1 + f.tall) + 204) * f.size; return { x: f.x + X * c - Y * z, y: f.y + X * z + Y * c }; };
    // what hangs on him
    const L2 = G.lag, sway = f.x + f.turn * 150; f.jig = [clamp(L2.cx(t, sway) - sway, -30, 30) * jig, clamp(L2.cy(t, f.y - f.tall * 160) - f.y + f.tall * 160, -30, 34) * jig]; f.wall = f.x - HOME[0];
    f.hat = [clamp(L2.hat(t, sway) - sway, -26, 26) * jig * 0.7, Math.min(0, clamp(L2.hatY(t, f.y) - f.y, -30, 20)) * jig]; f.door = L2.door(t, (f.hat[0] * 0.03 + q.hat[2]) * 1.4) + Math.sin(t * 1.7) * 0.05 * calmly; const flick = (sd) => { const u = (t * 0.41 + sd) % 1; return u < 0.05 && jig ? Math.sin(u / 0.05 * Math.PI) * 0.22 : 0; }; f.ear = [q.ear[0] + flick(0.2) + f.jig[0] * 0.004, q.ear[1] + flick(0.71) - f.jig[0] * 0.004 + s.beat * 0.05];
    f.jaw = [Math.sin(ch) * 6 * chew, Math.abs(Math.cos(ch * 0.5)) * 5 * chew]; f.chew = chew * Math.sin(ch);
    // eyes
    const lead = q.lead, lk = { x: lerp(look0.x, lead[0], lead[2]), y: lerp(look0.y, lead[1], lead[2]) }; f.look = lk; const cr = s.mood === 'crossed' && s.cross > 0 && s.cross < 1 ? s.cross : -1; if (cr >= 0) { lk.x = lerp(-1.1, 1.1, cr); lk.y = lerp(-1, 1, cr); q.cross = 0; } f.eyes = [{ x: lerp(lk.x, 1.15, q.cross), y: lerp(lk.y, 0.75, q.cross) }, { x: lerp(lk.x, -1.2, q.cross), y: lerp(lk.y, 0.7, q.cross) }];
    f.blink = free * (h.out >= 0 ? 1 : 0) > 0.4 || q.white > 0.6 || q.gape > 0.2 || s.mood === 'windup' || s.mood === 'attack' ? 0 : Math.max(F.blink(t, 3.7), (s.mood === 'idle' || s.mood === 'think') && s.moodT < 0.15 ? Math.sin(s.moodT / 0.15 * Math.PI) : 0); G.spin += dt * q.wheel * 1.15; if (!dt) G.spin = t * 1.1; f.spin = G.spin;
    const tw = q.twitch * jig * (t % 0.9 < 0.5 ? 1 : 0.15) * still; f.sniff = [Math.sin(t * 31) * 0.8 * tw, -Math.abs(Math.sin(t * 24)) * 2.1 * tw, 0.03 * Math.sin(t * 24) * tw]; f.peek = F.beat(t, 9.7, 2.6, 0.1, 0.08, 4);
    return (G.now = f);
  }
  const idleChew = (s, h, q) => (s.mood === 'idle' ? Math.max(h.chew, q.chew > 1 ? 1 : 0) : 1);

  /* ---------------------------------------------------------------- parts */
  /* a wet black eye. e: x y r, sq how narrow it is from here, d -1 the far one 1 the near one, look, lid bot happy wince white, lash [up, ang], spin of the wheel, lit: the light is on, dark: his face is in the shadow
     The lids are two lines that sweep over the ball: the upper one carries the heavy lash and comes down, the lower one is his cheek and comes up */
  function eye(g, e) {
    const { x, y, sq, d } = e, r = e.r, rx = r * sq, night = e.lit || e.dark, skin = night ? C.ink : C.fur, edge = night ? (pot === 'full' ? C.fur : C.line) : C.ink, u8 = [-1, -0.82, -0.5, 0, 0.5, 0.82, 1], bow = (u) => Math.sqrt(Math.max(0, 1 - u * u));
    if (e.wince > 0.5) { dot(g, x, y, rx + 3, r + 1, skin); const k = d; line(g, [[x + k * rx * 0.9, y - r * 0.62, 2], [x - k * rx * 0.1, y - r * 0.12, 10], [x - k * rx * 0.72, y + r * 0.1, 12, 1], [x - k * rx * 0.1, y + r * 0.26, 10], [x + k * rx * 0.86, y + r * 0.66, 2]], edge); line(g, [[x - k * rx * 0.9, y - r * 0.4, 0.8], [x - k * rx * 1.12, y, 4], [x - k * rx * 0.94, y + r * 0.44, 0.8]], edge); return; }
    const w = clamp(e.white, 0, 1.2), R1 = r * (1 + 0.1 * w), k = 1 - 0.34 * w, lx = e.look.x, ly = e.look.y, ix = x + lx * rx * 0.3, iy = y + ly * r * 0.26 + r * 0.06, q = r * 0.6 * k, lid = clamp(e.lid), up = clamp(e.bot), joy = clamp(e.happy), arch = (u) => y - bow(u) * r * 0.34 + r * 0.1, an = e.lash[1] * r * 0.8, tilt = (u) => (u * -d > 0 ? an : -an * 0.5) * Math.abs(u);
    const top = (u) => lerp(lerp(y - bow(u) * R1, y + bow(u) * r * 0.42, lid) + tilt(u) * (0.5 + 0.5 * lid), arch(u), joy), low = (u) => lerp(lerp(y + bow(u) * R1, y - bow(u) * r * 0.34, up), arch(u), joy), shut = top(0) >= low(0) - r * 0.1;
    dot(g, x, y, R1 * sq + 6, R1 + 6, C.ink);
    if (!shut) {
      g.save(); g.beginPath(); g.ellipse(x, y, R1 * sq, R1, 0, 0, TAU); g.clip();
      const wide = w > 0.02 ? 1 : 0, z = wide ? k : 1, X = x + clamp(lx, -1, 1) * (R1 - r * k) * sq * 0.92 * wide, Y = y + clamp(ly, -1, 1) * (R1 - r * k) * 0.8 * wide; if (wide) { g.fillStyle = C.pale; g.fillRect(x - R1, y - R1, R1 * 2, R1 * 2); dot(g, X, Y, rx * z + (e.lit ? 4 : 0), r * z + (e.lit ? 4 : 0), C.ink); }
      if (e.lit) {                                                       // a wheel, and it never stops
        dot(g, X, Y, rx * z - 1, r * z - 1, C.wheel); g.strokeStyle = C.ink; g.lineWidth = r * 0.13; g.beginPath(); g.ellipse(ix, iy, q * sq, q, 0, 0, TAU); g.stroke(); g.lineWidth = r * 0.1; g.beginPath(); for (let i = 0; i < 6; i++) { const a = e.spin + i / 6 * TAU; g.moveTo(ix, iy); g.lineTo(ix + Math.cos(a) * q * sq, iy + Math.sin(a) * q); } g.stroke(); dot(g, ix, iy, r * 0.15 * sq, r * 0.15, C.ink);
      } else { const o = 0.14 * z / Math.max(0.4, Math.hypot(lx, ly)); dot(g, X, Y, rx * z - 3.4 * wide, r * z - 3.4 * wide, C.iris); dot(g, X + lx * o * rx, Y + ly * o * r, rx * z * 0.89, r * z * 0.89, C.ink); }      // a black bead with one brown crescent: that is how one sees where it looks
      dot(g, x - rx * 0.34, y - r * 0.4, rx * 0.32 * (1 - w * 0.4), r * 0.27 * (1 - w * 0.4), C.pale, -0.5); g.restore(); g.beginPath(); g.ellipse(x, y, R1 * sq + 1, R1 + 1, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = w > 0.3 ? C.ink : C.ring; g.stroke();
    }
    // skin over the ball, down to the one line and up to the other
    if (lid > 0.02 || up > 0.02 || joy > 0.02 || shut) {
      g.save(); g.beginPath(); g.ellipse(x, y, R1 * sq + 7.5, R1 + 7.5, 0, 0, TAU); g.clip(); g.fillStyle = skin; const X = (u) => x + u * (R1 * sq + 8);
      if (lid > 0.02 || joy > 0.02 || shut) { g.beginPath(); g.moveTo(X(-1), y - r * 1.5); for (let i = -6; i <= 6; i++) g.lineTo(X(i / 6), Math.min(top(i / 6), shut ? 1e9 : low(i / 6))); g.lineTo(X(1), y - r * 1.5); g.fill(); }
      if (up > 0.02 || joy > 0.02 || shut) { g.beginPath(); g.moveTo(X(-1), y + r * 1.5); for (let i = -6; i <= 6; i++) g.lineTo(X(i / 6), shut ? Math.min(top(i / 6), low(i / 6)) : low(i / 6)); g.lineTo(X(1), y + r * 1.5); g.fill(); }
      g.restore(); if (Math.max(up, joy) > 0.02 && !shut) line(g, [-1.02, -0.6, 0, 0.6, 1.02].map((u, i) => [x + u * rx, low(clamp(u, -1, 1)), [1, 4.4, 6, 4.4, 1][i]]), edge);
    }
    if (shut) {                                                         // a content little arch when the cheek did it, a hanging one when the lid did
      const glad = Math.max(up, joy) > lid, f = (u) => (glad ? low(u) : top(u)); line(g, u8.map((u, i) => [x + u * rx * 1.06, f(u) + (Math.abs(u) === 1 ? (glad ? 5 : -3) : 0), [1.6, 6, 9, 9.6, 9, 6, 1.6][i]]), edge); for (const u of [-0.84, 0.86]) line(g, [[x + u * rx, f(u), 4], [x + u * rx * 1.3, f(u) + (glad ? 7 : -7), 0.8]], edge); return;
    }
    const raise = e.lash[0] * (1 - joy); line(g, [[x - rx * 1.34, top(-1) - r * 0.24 - raise, 1], [x - rx * 0.56, top(-0.56) - r * 0.2 * (1 - joy) - raise * (1 - lid), r * 0.17], [x + rx * 0.6, top(0.6) - r * 0.2 * (1 - joy) - raise * (1 - lid), r * 0.17], [x + rx * 1.32, top(1) - r * 0.26 - raise, 1]], edge);
  }
  /* nose, lips, teeth. Local: 0,0 is the tip of the nose */
  function muzzle(g, t, q, f) {
    const m = q.m, jx = f.jaw[0], jy = f.jaw[1] + m.open, up = m.smile * 9;
    if (q.scrap > 0.03) at(g, 4 + jx, 40, 0.16 + jx * 0.03, 1, () => {                                // it was the corner with your name on it
      const h = 74 * q.scrap, w = 40, q2 = [[-w * 0.5, -6], [w * 0.62, -6], [w * 0.78, h * 0.3], [w * 0.5, h * 0.52], [w * 0.7, h * 0.74], [w * 0.3, h * 0.86], [w * 0.1, h], [-w * 0.2, h * 0.8], [-w * 0.46, h * 0.88], [-w * 0.6, h * 0.5], [-w * 0.42, h * 0.3]], path = () => { g.beginPath(); for (const [x, y] of q2) g.lineTo(x, y); g.closePath(); };
      path(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = '#f7f1e3'; g.fill(); g.save(); path(); g.clip(); g.fillStyle = C.rule; for (let y = h - 14; y > -6; y -= 14) g.fillRect(-w, y, w * 2, 1.8); g.fillStyle = C.ink; g.fillRect(-w * 0.34, h * 0.42 - 6, 3.6, 12); g.fillRect(-w * 0.34, h * 0.42 - 1.6, 12, 3.6); g.restore();
    });
    if (q.gape < 0.2) {
      at(g, 2 + jx, 50 + jy + q.gape * 60, jx * 0.012, 1, () => G.chin.draw(g, C.pale, C.ink)); const op = m.open + q.gape * 60; if (op > 1) { g.fillStyle = C.ink; g.beginPath(); g.ellipse(2 + jx * 0.6, 40 + op * 0.4, 19, 7 + op * 0.62, 0, 0, TAU); g.fill(); }
      incisors(g, -11.5, 26, 11.5, m.teeth, 0); incisors(g, 1.5, 26, 11.5, m.teeth - 3, 0);        // they never stop growing, that is why he has to chew
    }
    const curl = (x, y, o) => { const a = Math.abs(x); o[0] = x * (1 + q.gape * 0.16); o[1] = y - (up + q.gape * 16) * smooth(16, 56, a) * smooth(0, 20, y); };
    G.muzzle.fill(g, C.pale, curl); G.lips.fill(g, C.ink, curl);
    at(g, f.sniff[0], f.sniff[1] - q.gape * 4, 0, 1 + f.sniff[2], () => G.snout.draw(g));
  }
  /* one long yellow tooth, hanging from x, y. up 1: it stands instead */
  function incisors(g, x, y, w, l, bend, up = 0) {
    const s = up ? -1 : 1, path = (e) => { g.beginPath(); g.moveTo(x - e, y); g.lineTo(x + w + e, y); g.quadraticCurveTo(x + w + bend * 0.4 + e, y + s * l * 0.5, x + w - 0.6 + bend + e * 0.8, y + s * (l - 1 + e * 0.6)); g.quadraticCurveTo(x + w / 2 + bend, y + s * (l + w * 0.3 + e * 1.2), x + 0.6 + bend - e * 0.8, y + s * (l - 1 + e * 0.6)); g.quadraticCurveTo(x + bend * 0.4 - e, y + s * l * 0.5, x - e, y); g.closePath(); };
    path(3.2); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.tooth; g.fill(); if (pot === 'bare') line(g, [[x + w * 0.74, y + s * l * 0.05, 0.8], [x + w * 0.78 + bend * 0.5, y + s * l * 0.5, w * 0.16], [x + w * 0.74 + bend * 0.9, y + s * l * 0.92, 0.6]], C.ink); else line(g, [[x + w * 0.27, y + s * l * 0.18, 1], [x + w * 0.27 + bend * 0.5, y + s * l * 0.55, w * 0.2], [x + w * 0.27 + bend * 0.9, y + s * l * 0.88, 0.6]], C.pale);
  }
  /* the other mouth. k 0.2 .. 1.1. Local space of the muzzle, which has gone up with it. 0,0 of the shapes is where his lip parts */
  function maw(g, t, k, q, e) {
    const sx = lerp(0.24, 1, k), sy = lerp(0.1, 1, k), cx = 2, y0 = 30 - 6 * k, H = 190 * sy, W = 104 * sx, wm = (x, y, o) => { o[0] = cx + x * sx + Math.sin(y * 0.05 + t * 3) * 1.4 * k; o[1] = y0 + y * sy; };
    G.jaw.draw(g, C.pale, C.ink, 1 + q.puff * 0.4, wm); G.gum.draw(g, C.gum, C.ink, wm); G.gullet.fill(g, C.ink, wm);                       // and then it is dark for a long way
    g.save(); G.gum.inn.clip(g, wm);
    for (let i = 0; i < 3; i++) { const y = y0 + (22 + i * 19) * sy, w = W * (0.46 + i * 0.09); line(g, [[cx - w, y + 12 * k, 1.6], [cx, y, 7 * k], [cx + w, y + 12 * k, 1.6]], C.ridge); }
    const ty = y0 + H, lick = Math.sin(t * 7) * 6 * k; g.fillStyle = C.ink; g.beginPath(); g.moveTo(cx - W * 0.66, ty + 20); g.bezierCurveTo(cx - W * 0.74, ty - H * 0.3 - 4, cx - W * 0.3, ty - H * 0.46 + lick - 5, cx + lick, ty - H * 0.42 + lick - 5); g.bezierCurveTo(cx + W * 0.5, ty - H * 0.38 + lick - 4, cx + W * 0.76, ty - H * 0.2, cx + W * 0.68, ty + 20); g.fill();
    g.fillStyle = C.tongue; g.beginPath(); g.moveTo(cx - W * 0.6, ty + 20); g.bezierCurveTo(cx - W * 0.68, ty - H * 0.28, cx - W * 0.28, ty - H * 0.42 + lick, cx + lick, ty - H * 0.38 + lick); g.bezierCurveTo(cx + W * 0.46, ty - H * 0.35 + lick, cx + W * 0.7, ty - H * 0.18, cx + W * 0.62, ty + 20); g.fill(); line(g, [[cx + lick * 0.6, ty - H * 0.33 + lick, 1], [cx + 2, ty - H * 0.16, 6 * k], [cx, ty + 6, 3]], C.ink); line(g, [[cx - W * 0.44, ty - H * 0.13, 0.8], [cx - W * 0.32, ty - H * 0.27 + lick * 0.6, 6 * k], [cx - W * 0.1, ty - H * 0.34 + lick, 0.8]], C.pale);
    g.restore();
    const lt = q.m.teeth, a = lerp(lt * 0.8, 92, k), b = lerp(6, 74, k); for (const d of [0, 1]) incisors(g, cx + (d ? 2 : -14 - 5 * k), y0 + H + 4, 12 + 5 * k, b, d ? 5 * k : -5 * k, 1);
    for (const d of [0, 1]) incisors(g, cx + (d ? 1.5 : -13 - 11 * k), y0 - 6, 11.5 + 11 * k, a, d ? 9 * k : -7 * k);
  }
  /* they stay on his cheeks: a hair across an eye is a scratch */
  function whiskers(g, t, q, f) {
    if (q.cage > 0.5) return; const k = q.whisk; for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
      const tr = Math.sin(t * 21 + i * 1.9 + d) * (0.8 + 2 * Math.abs(k)) + f.chew * 3 * d, x = d * (40 + (i % 2) * 7), y = 9 + i * 7.6 - q.gape * 8, l = (d < 0 ? 92 : 112) - Math.abs(i - 1) * 16, a = (i - (d < 0 ? 0.1 : 0.7)) * 0.27 - Math.min(k, 0.4) * (d < 0 ? 0.2 : 0.36); line(g, [[x, y, 4.6], [x + d * l * 0.5 * Math.cos(a) - f.jig[0] * 0.2, y + l * 0.5 * Math.sin(a) - 9 + tr * 0.4, 3.8], [x + d * l * Math.cos(a * 1.1) - f.jig[0] * 0.8, y + l * Math.sin(a * 1.1) + 4 + tr, 0.8]], C.ink);
    }
  }
  /* an X of yours. It would like to come out, and the skin over it is so thin that you can read it */
  const swallowed = (g, x, y, k, rot) => at(g, x, y, rot, k, () => { G.tentX.draw(g, C.pale, C.ink); G.bareX.fill(g, C.tight); G.inkX.fill(g, BLUE); });
  /* one cheek, i 0 the far one, 1 the near one, and what is in that */
  const SEWN = [[-92, 92], [58, 118]], KEPT = [[-50, 26], [88, 18]];
  function cheek(g, t, i, f, e) {
    const q = f.q, k = q.cheek[i] * (1 + 0.012 * f.breath), near = i === 1, jx = f.jig[0] * (near ? 1 : 0.8) + (near ? 1 : -1) * f.chew * 3.4 + (near ? 26 : -26) * Math.max(0, q.gape - 0.2), jy = f.jig[1] + (near ? 1 : -1) * f.chew * 2.6 + 6 * Math.max(0, q.gape - 0.2), sag = Math.max(0, 0.95 - k) * 120, [bx, by] = KEPT[i], push = near ? q.push : 0, wild = push > 0 ? 1 : 0.2;
    const warp = (x, y, o) => { const d = clamp(Math.hypot(x, y) / 170), u = x - bx, v = y - by, b = push * 26 * Math.exp(-(u * u + v * v) / 5200); o[0] = x * (1 + (k - 1) * 1.1) + jx * d + b * (0.5 + u * 0.016); o[1] = y * (1 + (k - 1) * 0.9) + jy * d + sag * d * d - b * (0.8 - v * 0.016); }, c = [0, 0];
    const worse = pot === 'full' ? 0 : smooth(0.3, 0.9, e), pulled = e > (near ? 0.62 : 0.5), skin = pulled ? C.tight : C.pale; g.save(); g.translate(...SEWN[i]);
    const body = near ? G.nearCheek : G.farCheek; body.draw(g, skin, C.ink, 1 + q.puff * 0.7, warp); body.within(g, () => { if (near) G.cheekSh.fill(g, C.ink, 1, worse ? (x, y, o) => warp(x - 30 * worse, y - 8 * worse, o) : warp); else if (pot === 'bare') { G.armSh.fill(g, C.ink, warp); if (worse > 0.4) G.farSh.fill(g, C.ink, warp); } if (pulled) G.stretch[i].fill(g, C.ink, warp); }, 1 + q.puff * 0.7, warp);
    if (near && q.kept > 0.5) { warp(bx, by, c); swallowed(g, c[0], c[1], 1.14 * lerp(0.7, 1, smooth(0.68, 0.96, k)) * (1 + 0.2 * push) * (1 + 0.04 * f.chew * wild), 0.24 + Math.sin(t * 1.3) * 0.05 + push * 0.24 * Math.sin(t * 11)); }
    g.restore();
  }
  const HAND = 1.46, GRIP = 19 * HAND;                                 // GRIP: from his wrist to what he has in his hand
  /* a little pink hand with four fingers and no thumb: that is how hamsters are made. x, y is the wrist, fingers point along rot (0 is up). spread 0..1.4, curl 0 straight .. 1 fist, tap(i) lifts one, prop(g) lies across the palm, and all four come over the top of it towards you, back: we see the back of it */
  function paw(g, x, y, rot, k, o = {}) {
    const sp = o.spread === undefined ? 0.7 : o.spread, cu = o.curl || 0, finger = (i) => { const u = i - 1.5, a = u * 0.34 * sp + (o.lean || 0), l = (i === 0 || i === 3 ? 18 : 23) * (1 - cu * 0.55), up = o.tap ? o.tap(i) * 6 : 0, bx = u * 7.8, by = -13 + Math.abs(u) * 3.6 + up, tx = bx + Math.sin(a) * l, ty = by - Math.cos(a) * l; tube(g, [[bx, by + 6, 9.6], [lerp(bx, tx, 0.5), lerp(by, ty, 0.5), 9.4], [tx, ty, 8]], C.skin, { w: [1.8, 4.4], ink: C.ink, blunt: 1.15, step: 4 }); line(g, [[tx + Math.sin(a) * 3.8, ty - Math.cos(a) * 3.8, 4.6], [tx + Math.sin(a) * 12, ty - Math.cos(a) * 12, 0.8]], C.ink); };
    const palm = () => at(g, 0, -4, 0, 0.92, () => { G.palm.draw(g, C.skin, C.ink); if (o.back) { for (const q of [-5.6, 0, 5.6]) line(g, [[q * 0.8, 3, 0.8], [q, -7, 3], [q * 1.2, -16, 2.6]], C.ink); } else { dot(g, 0, 6, 5.4, 4, C.pad); for (const q of [-8, 0, 8]) dot(g, q, -5 + Math.abs(q) * 0.24, 2.7, 3, C.pad); } });
    at(g, x, y, rot, k, () => { if (o.prop) { palm(); o.prop(g); for (const i of [0, 3, 1, 2]) { const u = i - 1.5, X = u * 8.2, Y = -29 + Math.abs(u) * 2.6; tube(g, [[X, Y + 1, 9.4], [X * 1.02, Y + 11, 10], [X * 0.96, Y + 19, 8.4]], C.skin, { w: [1.8, 4.4], ink: C.ink, blunt: 1.15, round: 1, step: 4 }); line(g, [[X * 0.96, Y + 23, 4.4], [X * 0.92, Y + 30, 0.8]], C.ink); } return; } for (const i of [0, 3, 1, 2]) finger(i); palm(); });
  }
  /* a short sleeve of fur, root to wrist. It comes out of the dark under his chin. fur: the color of it */
  /* an arm that lies straight across the light would be dark on one side at the elbow and on the other at the wrist. who: 0 the far one, 1 the near one. It keeps the side it had until there is a reason */
  const LEE = [1, 1], lee = (N, who) => { let d = 0; for (const n of N) d += n[0] + n[1]; d /= N.length; if (Math.abs(d) > 0.2) LEE[who] = d > 0 ? 1 : -1; const k = LEE[who]; return N.map((n) => [n[0] * k + 0.3, n[1] * k + 0.3]); };
  /* black hair, and the light caught in it on one side: short strokes across the arm, from the edge that looks at the lamp */
  function nap(c, u, N) {
    c.fillStyle = C.nap; c.beginPath(); const n = u.length; for (let i = 2; i < n - 1; i++) { const [x, y, w] = u[i], b = -N[i][0] * 0.62 - N[i][1] * 0.78, d = b > 0 ? 1 : -1, h = Math.abs(hash(i * 9)), l = w * (0.14 + 0.5 * h) * clamp(Math.abs(b) * 1.5 - 0.2); if (l < 4) continue; const ax = x + N[i][0] * d * w * 0.52, ay = y + N[i][1] * d * w * 0.52, tx = -N[i][1], ty = N[i][0], z = 2 + 1.8 * h; c.moveTo(ax - tx * z, ay - ty * z); c.lineTo(ax - N[i][0] * d * l + tx * l * 0.7, ay - N[i][1] * d * l + ty * l * 0.7); c.lineTo(ax + tx * z, ay + ty * z); } c.fill();
  }
  function sleeve(g, q, root = 1, who = 1) {
    const n = q.length, e = q[n - 1], d = q[n - 2], a = Math.atan2(e[1] - d[1], e[0] - d[0]), r0 = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]);
    if (pot === 'full') tube(g, q, C.fur, { w: [2.6, 7], ink: C.ink, blunt: 0.5, inside: (c, S, N) => F.combed(c, S, lee(N, who), 0.12, C.ink, 5) }); else { tube(g, q, C.ink, { w: [8, 8], ink: C.ink, blunt: 0.5 }); tube(g, q, C.fur, { w: [1, 4.4], shade: 4, ink: C.line, blunt: 0.5, inside: nap }); }
    if (root) at(g, q[0][0], q[0][1], r0, q[0][2] / 58 * root, () => G.root.fill(g, C.ink));
    at(g, e[0], e[1], a, 1, () => { const r = e[2] * 0.56; for (const [k, col] of [[3, C.ink], [0, C.pale]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-10 - k, -r - k); for (let i = 0; i <= 4; i++) { const y = lerp(-r, r, i / 4), y2 = lerp(-r, r, (i + 0.5) / 4); g.lineTo(3 + k, y); if (i < 4) g.lineTo(13 + k * 1.6 - Math.abs(i - 1.5) * 2, y2 + 2); } g.lineTo(-10 - k, r + k); g.quadraticCurveTo(-2 - k, 0, -10 - k, -r - k); g.fill(); } });
  }
  /* on the way from one pose to the next a shoulder can pass right behind its own hand. Then it goes round above it: a paw without an arm belongs to nobody */
  const above = (rx, ry, wx, wy) => ry - Math.max(0, 84 - Math.hypot(wx - rx, wy - ry)) * (1 - smooth(-10, 24, ry - wy));
  /* wrist and elbow of an arm that is a little too short for everything */
  const reach = (x0, y0, x, y, rot, bend) => { const wx = x - Math.sin(rot) * 8, wy = y + Math.cos(rot) * 8, mx = lerp(x0, wx, 0.55), my = lerp(y0, wy, 0.5), dx = wx - x0, dy = wy - y0, l = Math.hypot(dx, dy) || 1; return [[x0, y0, 58], [mx - dy / l * bend, my + dx / l * bend, 54], [wx, wy, 38]]; };
  /* the end of the pencil is at x1, y1, his teeth are at x0, y0. It was yours */
  function pencil(g, x0, y0, x1, y1) {
    const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); at(g, x0, y0, a, 1, () => {
      const box = (x, w, h, c) => { g.fillStyle = c; g.fillRect(x, -h / 2, Math.max(0, w), h); }, bite = Math.min(8, l * 0.4); box(-2, l + 3, 20, C.ink); box(bite, l - bite, 13.4, C.wood); g.fillStyle = C.wood; g.beginPath(); g.moveTo(bite, -6.7); g.lineTo(2, -5); g.lineTo(6, -1.4); g.lineTo(0, 1); g.lineTo(5, 4); g.lineTo(3, 6.7); g.lineTo(bite, 6.7); g.fill(); box(bite, l - bite - 14, 3.4, C.grain);
      if (l > 26) { box(l - 24, 9, 13.4, C.pale); box(l - 21, 2.4, 13.4, C.ink); box(l - 15, 14, 13.4, C.rub); box(l - 16, 2.4, 15, C.ink); }
    });
  }
  function drops(g, t, k, x, y) { if (k < 0.15) return; for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.35 + i * 0.17) % 1; F.drop(g, d * (x + u * 64) + (d > 0 ? 40 : -20), y + i * 5 - 40 * Math.sin(u * 2) + u * u * 120, 9 * k * (1 - u * 0.5), d > 0 ? 0.9 : 2.24, C.pale, C.ink); } }
  /* what leaves him, u seconds ago, from a point in head space: seeds, and what he has eaten. He eats your X's and nothing else, so there is never an O among it */
  const LOOT = [['seed', 0.2, 1], ['X', -0.5, 1.15], ['seed', -1, 0.9], ['X', 0.9, 0.95], ['seed', -0.2, 1.3], ['seed', 0.8, 0.8], ['seed', -1.3, 1.1], ['seed', 0.5, 1.4]];
  function spill(g, u, k, x0, y0, up) {
    LOOT.forEach(([what, a, v], i) => {
      const s = u - i * 0.014; if (s < 0 || (k < 0.5 && i % 2)) return; const an = -Math.PI / 2 + a * 1.05 + up, sp = (430 + 170 * v) * (0.55 + 0.45 * k), x = x0 + Math.cos(an) * sp * s, y = y0 + Math.sin(an) * sp * s + 900 * s * s, r = s * (9 + v * 5) * (i % 2 ? 1 : -1); if (y > 300 || s > 1.2) return;
      at(g, x, y, r, what === 'seed' ? 1.1 : 1, () => {
        if (what === 'seed') { dot(g, 0, 0, 8.4, 12.4, C.ink); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-1, -9); g.quadraticCurveTo(-8, 4, 0, 9.4); g.quadraticCurveTo(-3, 0, -1, -9); g.fill(); g.beginPath(); g.moveTo(2, -9); g.quadraticCurveTo(8.6, 3, 3, 9); g.quadraticCurveTo(4.6, 0, 2, -9); g.fill(); }
        else for (const [w, c] of [[22, C.ink], [12, BLUE]]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24, -24); g.lineTo(24, 24); g.moveTo(24, -24); g.lineTo(-24, 24); g.stroke(); }
      });
    });
  }
  /* the cage, wherever it is: on his head, or between him and you. */
  function cage(g, t, f) {
    const q = f.q, k = q.cage, on = (a, b) => lerp(a, b, k); at(g, on(38 + q.hat[0] + f.hat[0], -16), on(-64 + q.hat[1] + f.hat[1], 116) - Math.sin(k * Math.PI) * 40, on(-0.1 + q.hat[2] + f.hat[0] * 0.012, 0.03 + Math.sin(t * 53) * 0.006), on(0.92, 1.86), () => {
      G.cage.draw(g); door(g, q.door, -0.92 + 0.12 * Math.sin(f.door * 3), 0.24 + f.door * 0.5);
    });
  }
  /* shut 0 hangs open to the left, 1 closed */
  function door(g, shut, open, sag) { const sx = lerp(open, 1.24, shut); at(g, -51, -11, lerp(sag, 0, shut), 1, () => { g.scale(Math.abs(sx) < 0.08 ? 0.08 : sx, 1.02); G.door.draw(g); }); }
  /* where the far hand is: up 0 on your page .. 1 up here with him */
  const farHand = (f, s) => { const q = f.q, up = clamp(Math.max(smooth(0, 1, s.lift), 1 - q.hold)), c = beside(84, -4, PAW), l = f.to(q.left[0], q.left[1]), low = up * (1 - smooth(160, 230, q.root[3])), round = (a, b, c) => lerp(lerp(a, b, low), lerp(b, c, low), low), root = f.to(round(q.root[2], -207, -164), round(q.root[3], 54, 234)), x = lerp(c.x, l.x, up), y = lerp(c.y, l.y, up) - Math.sin(up * Math.PI) * 26;
    // his far arm comes from over his chest, or from outside a page that stands upright. Across, the window is so low that it would lie on his mouth, or begin in the middle of his cheek: there it comes up from behind the desk, until the paw is up here with him
    const desk = Stage.view.side ? 1 - smooth(0.7, 1, up) : 0; if (desk) { root.x = lerp(root.x, x - 88, desk); root.y = lerp(root.y, 64, desk); } return { up, x, y, desk, rot: lerp(-Math.PI + 0.3, q.left[2] + f.turn, up), rx: root.x, ry: above(root.x, root.y, x, y) }; };

  /* everything that is him. Head space, already turned */
  function head(g, t, s, f) {
    const q = f.q, e = s.enraged, dark = pot !== 'full', hair = 1 + q.puff * 0.75, fur = C.fur, line2 = C.line, rim = q.dusk > 0.5 && !dark ? C.fur : line2, lx = f.look.x, ly = f.look.y, lids = (i) => Math.max(q.lid[i], f.blink);
    at(g, -66 - f.jig[0] * 0.1, -66, -0.12 - f.ear[0], 1, () => { g.scale(1, 1 - q.fold[0] * 0.62); G.earF.draw(g, fur, line2, hair); G.earFin.fill(g, dark ? C.ear : C.ink); });
    // pulled down it is two things: what still stands, with its pink, and what hangs over in front of it
    const flap = clamp(q.fold[1] * 2 - 1, 0, 1.25), ear = (fn) => at(g, 184 - f.jig[0] * 0.1 - flap * 6, -36, 0.22 + f.ear[1], 1, fn);
    ear(() => { g.scale(1, lerp(1, 0.66, clamp(q.fold[1] * 2))); G.earN.draw(g, fur, line2, hair); G.earN.within(g, () => { G.earNin.fill(g, C.ear); G.earNsh.fill(g, C.ink); }, hair); });
    const swell = (x, y, o) => { o[0] = x + f.jig[0] * 0.35 * clamp((y + 40) / 200); o[1] = y; };
    G.skull.draw(g, fur, rim, hair, swell); G.skull.within(g, () => { G.mask.draw(g, C.pale, C.ink, hair); if (!dark) { G.shade.fill(g, C.ink); G.blaze.fill(g, C.ink); } else G.comb.fill(g, C.nap, swell); if (q.dusk > 0.02 && !dark) { g.save(); g.translate(0, -58 - (1 - outBack(q.dusk)) * 120); G.dusk.fill(g, C.ink); g.restore(); } G.throat.fill(g, C.ink); }, hair, swell);
    if (q.cage < 0.5 && !(s.mood === 'dying' && s.moodT > 0.46)) cage(g, t, f);
    const gy = -16 * clamp(q.gape), lit = [e > 0.55, e > 0.4], base = { dark, spin: f.spin, wince: q.wince, white: q.white };
    eye(g, { ...base, x: -102 + lx * 3 - 6 * q.gape, y: gy, r: 41, sq: 0.74, d: -1, look: f.eyes[0], lid: lids(0), bot: q.bot[0], happy: q.happy[0], lash: q.lash[0], lit: lit[0] }); cheek(g, t, 0, f, e); eye(g, { ...base, x: 96 + lx * 3 + 8 * q.gape, y: -8 + gy, r: 54, sq: 1, d: 1, look: f.eyes[1], lid: lids(1), bot: q.bot[1], happy: q.happy[1], lash: q.lash[1], lit: lit[1] });
    if (flap > 0.2) ear(() => { g.translate(-13, -5); g.rotate(-0.22); g.scale(0.86, -0.48 * flap); G.earN.draw(g, fur, line2, hair); G.earN.within(g, () => { g.scale(1, -1); line(g, [[-30, 46, 0.8], [-20, 62, 5], [-14, 80, 0.8]], line2); line(g, [[2, 52, 0.8], [6, 68, 5], [4, 86, 0.8]], line2); line(g, [[28, 40, 0.8], [28, 56, 5], [22, 72, 0.8]], line2); g.scale(1, -1); }, hair); });
    if (q.side > 0.5) { const k = (q.side - 0.5) * 2, x = lerp(212, q.high[0], k), y = lerp(200, q.high[1], k); /* it comes up from behind the cheek, so nobody sees where it begins */ sleeve(g, [[212, 214, 62], [lerp(212, 246, k), lerp(200, 84, k), 58], [x - Math.sin(q.high[2]) * 8, y + Math.cos(q.high[2]) * 8, 40]]); paw(g, x, y, q.high[2], HAND, { spread: q.spread, curl: q.curl, back: true }); }
    cheek(g, t, 1, f, e);
    if (!q.over) snout(g, t, s, f);
  }
  const NOSE = (f) => [-26 + f.look.x * 7, 40 + f.look.y * 4 - 46 * clamp(f.q.gape)];
  function snout(g, t, s, f) { const q = f.q, [nx, ny] = NOSE(f); at(g, nx, ny, 0.05, 1 + 0.12 * clamp(q.gape), () => { if (q.gape >= 0.2) maw(g, t, q.gape, q, s.enraged); if (s.talk > 0.05) { q.m = { ...q.m, open: q.m.open + s.talk * 9 * Math.abs(Math.sin(t * 21)) }; } muzzle(g, t, q, f); whiskers(g, t, q, f); }); }
  function nearArm(g, t, s, f) {
    const q = f.q; if (q.side >= 0.5) return; const k = q.side * 2, x = lerp(q.paw[0], 120, k), y = lerp(q.paw[1], 238, k), rot = q.paw[2], arm = reach(q.root[0], above(q.root[0], q.root[1], x, y), x, y, rot, lerp(-10, 16, smooth(36, 84, x))), [nx, ny] = NOSE(f);
    sleeve(g, arm, 0.72); const px = x + Math.sin(rot) * GRIP, py = y - Math.cos(rot) * GRIP, mx = nx + 4, my = ny + 48, a = Math.atan2(py - my, px - mx), l = 16 + 76 * q.pen;
    const prop = q.pen > 0.02 ? (c) => at(c, 0, 0, -rot, 1 / HAND, () => { c.translate(-x, -y); pencil(c, mx, my, px + Math.cos(a) * l, py + Math.sin(a) * l); }) : null;
    paw(g, x, y, rot, HAND, { prop, spread: q.spread, curl: q.curl, back: Math.cos(rot) < 0.34 || q.cage > 0.5 });
    if (q.pen > 0.02) for (let i = 0; i < 5; i++) { const u = (t * 2.6 + i * 0.2) % 1, d = i % 2 ? 1 : -1; at(g, nx + d * (14 + u * 44), ny + 46 - 26 * u + 96 * u * u, u * 9, 1 - u * 0.5, () => { g.fillStyle = C.ink; g.fillRect(-6, -4.6, 12, 9); g.fillStyle = i % 2 ? C.wood : C.pale; g.fillRect(-3.6, -2.2, 7, 4.4); }); }
  }
  const pose2 = (g, f) => { g.translate(f.x, f.y); g.rotate(f.turn); g.scale(f.size, f.size); g.translate(0, 204); g.scale(1 - f.tall * 0.6, 1 + f.tall); g.translate(0, -204); };
  const FACE = (f, only) => { const q = f.q, [nx, ny] = NOSE(f), gy = -16 * clamp(q.gape); return { eyes: [[-102, gy, 40], [96, -8 + gy, 54]], mouth: [nx + 2, ny + 24, 36], chin: [nx + 4, ny + 76 + 110 * clamp(q.gape)], brow: [-8, -46, 58], top: [52, -78, 104, 66], k: 1.5, only }; };

  const student = (g, t, s) => twice(g, s, () => him(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => hisHand(g, t, s));
  function him(g, t, s) {
    const f = live(t, s), q = f.q, mt = s.moodT, small = s.mood === 'dying' ? smooth(0.5, 1.02, mt) : 0;
    if (small < 1) {
      shrink(g, s.mood === 'dying' ? mt : 0, () => {
      g.save(); pose2(g, f); head(g, t, s, f); drops(g, t, q.sweat, 118, -84); if (BT.Doodles) BT.Doodles.draw(g, t, FACE(f, q.over ? ['glasses', 'horns', 'pox', 'cross'] : undefined)); if (q.cage >= 0.5) cage(g, t, f); nearArm(g, t, s, f);
      g.restore(); { const h = farHand(f, s); if (h.up > 0.5) farArm(g, t, s, f, h); }
      });
    }
    const far = Stage.view.side ? Math.max(340, Stage.view.r + 12) : 540; g.fillStyle = C.ink; g.fillRect(-far, -2, far * 2, 1000);               // the desk is in front of all that. Across, the last GO! shows more than his room, and there it is no wider than he is
    if (q.spill > 0.05 && (s.mood === 'hurt' || s.mood === 'dying')) { const c = f.to(-20, 92); spill(g, s.mood === 'dying' ? mt - 0.46 : mt, q.spill, c.x, c.y, s.mood === 'dying' ? 0 : 0.35); }
    if (s.mood === 'dying') { const v = mt - 0.46; if (v > 0 && v < 0.5) at(g, HOME[0] + 46 - v * 130, HOME[1] - 80 - v * 1150, -0.1 - v * 5, 0.95, () => { G.cage.draw(g); door(g, 0, -0.92, 0.3); }); } if (small >= 1) at(g, 0, Stage.view.side ? Math.min(0, Stage.view.b - 6) : 0, 0, 1, () => shrunk(g, t, mt));      // on a phone that lies across, their window ends above the desk. He is small: he stands where it ends
  }
  /* the far arm. On your page it is drawn after the page, up here before it. page: its corner. His hand is in front of the page, his elbow is not */
  function farArm(g, t, s, f, h, page) {
    const q = f.q, tap = (i) => { const u = (t % 2.9) * 4 - i * 0.4; return h.up < 0.05 && !s.calm && s.mood === 'idle' && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
    const mid = [lerp(h.rx, h.x, 0.55), lerp(h.ry, h.y, 0.5) - 8 * (1 - h.up), 58 - 4 * h.up]; g.save(); if (page && Stage.view.side) indoors(g); else if (page) { const y = (x) => page.y + 1 + Math.tan(Stage.TILT) * (x - page.x); g.beginPath(); g.moveTo(-700, -900); g.lineTo(700, -900); g.lineTo(700, y(700)); g.lineTo(-700, y(-700)); g.closePath(); g.clip(); }
    sleeve(g, [[h.rx, h.ry, 62 - 6 * h.up], mid, [h.x - Math.sin(h.rot) * 12, h.y + Math.cos(h.rot) * 12, 40]], (q.root[2] > -60 ? 1 : 0) * (1 - h.desk), 0); g.restore(); paw(g, h.x, h.y, h.rot, HAND, { spread: h.up > 0.5 ? q.spread : 0.75, curl: h.up > 0.5 ? q.curl : 0, tap, back: Math.cos(h.rot) < 0.34 || q.cage > 0.5 });
  }
  function hisHand(g, t, s) {
    const f = live(t, s), q = f.q; if (s.mood === 'dying' && s.moodT > 0.5) return;
    if (q.over) { g.save(); indoors(g); pose2(g, f); snout(g, t, s, f); if (BT.Doodles) BT.Doodles.draw(g, t, FACE(f, ['moustache', 'tooth'])); g.restore(); }
    const h = farHand(f, s); if (h.up <= 0.5) farArm(g, t, s, f, h, corner(0, 0));
  }
  /* nobody closed it. So he does */
  function shrunk(g, t, mt) {
    const u = mt - 1.02, HOUSE = -92, walk = smooth(1.0, 1.5, u), land = u < 0.2 ? Math.sin(u / 0.2 * Math.PI) * 0.22 : 0, fall = clamp(u / 0.2), hop = u > 0.2 ? Math.abs(Math.sin((u - 0.2) * 17)) * 26 * Math.exp(-(u - 0.2) * 8) : 0, cy = lerp(-330, -14, fall * fall) - hop, x = lerp(14, HOUSE + 8, walk), going = walk > 0 && walk < 1, inside = walk > 0.62, shut = smooth(1.78, 1.87, u), hic = u > 0.6 && u < 0.8 ? Math.sin((u - 0.6) / 0.2 * Math.PI) : 0;
    const look = u < 0.3 ? 0 : u < 0.42 ? -1 : u < 0.54 ? 1 : u < 1 ? 0 : u < 1.7 ? -1 : 0, wink = t % 2.7 < 0.12 || (u > 0.6 && u < 0.7) || (u > 1.88 && u < 2);
    const him = () => at(g, x, -6 - hic * 9, 0, 1 + land * 0.5, () => tiny(g, 1.2, { t, walk: going ? 1 : 0, ph: u * 30, wash: u > 3 && (u % 4.6) > 3.4 ? 1 : 0, chew: Math.sin(t * 25) * 0.5, puff: 0, sniff: Math.sin(t * 29) * 0.8, ear: 0, blink: wink, look: [look * 1.4, 0], squash: 0 }), 1 - land);
    if (!inside) him(); at(g, HOUSE, cy, u < 0.2 ? (1 - fall) * 0.8 : 0, 1.12, () => { if (inside) at(g, -HOUSE / 1.12, -cy / 1.12, 0, 1 / 1.12, him); G.home.draw(g); door(g, shut, -0.92 + 0.3 * Math.sin(u * 9) * Math.exp(-u * 1.4), 0.16); });
    if (u > 0.64 && u < 1.5) { const v = u - 0.64; at(g, 18 + v * 78, -46 - Math.sin(clamp(v / 0.6) * Math.PI) * 60 + v * v * 90, v * 6, 0.42, () => { for (const [w, c] of [[22, C.ink], [12, BLUE]]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24, -24); g.lineTo(24, 24); g.moveTo(24, -24); g.lineTo(-24, 24); g.stroke(); } }); }      // one of yours. He is sorry
  }

  /* ================================================================ TINY
     He is not that big. He never was. 0,0 is between his feet, 64 units high */
  function tiny(g, k, o) {
    const w = o.walk, st = Math.sin(o.ph), foot = (x, y) => { dot(g, x, y - 4, 8.6, 5.8, C.ink); dot(g, x, y - 4.4, 6.4, 3.8, C.skin); };
    dot(g, 3 * k, k, 33 * k, 8 * k, C.ink);
    at(g, 0, -Math.abs(st) * 3 * w * k, st * 0.09 * w, k, () => {
      foot(-15, -Math.max(0, st) * 5 * w); foot(15, -Math.max(0, -st) * 5 * w);
      for (const d of [-1, 1]) at(g, d * 20, -56, d * 0.35, 1, () => { dot(g, 0, 0, 11, 11.6, C.line); dot(g, 0, 0, 8.6, 9.2, C.fur); dot(g, 0, 1, 5, 5.6, C.ear); });
      W0.front.draw(g, C.fur, C.line); W0.front.within(g, () => { W0.mask.fill(g, C.pale); W0.blaze.fill(g, C.ink); W0.dark.fill(g, C.ink); });
      for (const d of [-1, 1]) { dot(g, d * 24, -24 + o.chew * 0.8 * d, 13.4, 13.4, C.ink); dot(g, d * 24 - 0.6, -24.8 + o.chew * 0.8 * d, 10.8, 10.8, C.pale); for (let i = 0; i < 2; i++) line(g, [[d * 11, -30 + i * 4, 2.6], [d * 32, -34 + i * 9, 1]], C.ink, 2.6); }
      g.fillStyle = C.ink; g.fillRect(-4.6, -26, 9.2, 10); g.fillStyle = C.tooth; g.fillRect(-3.2, -26, 2.8, 8); g.fillRect(0.6, -26, 2.8, 7.4); dot(g, -5.4, -27.6, 6, 4.4, C.pale); dot(g, 5.4, -27.6, 6, 4.4, C.pale); line(g, [[-10.5, -27, 1], [-4.6, -23.4, 3], [0, -27.6, 2.8], [4.6, -23.4, 3], [10.5, -27, 1]], C.ink);
      dot(g, 0, -33 + o.sniff, 5, 3.8, C.ink); dot(g, 0, -33.4 + o.sniff, 3.4, 2.4, C.nose);
      for (const x of [-13.6, 13.6]) if (o.blink) line(g, [[x - 6, -42, 1], [x, -39.6, 3.4], [x + 6, -42, 1]], C.ink); else { if (pot === 'bare') dot(g, x, -42, 8.4, 9, C.ring); dot(g, x, -42, 6.6, 7.2, C.ink); dot(g, x - 2 + o.look[0], -44.6 + o.look[1], 2.1, 2.3, C.pale); }
      for (const d of [-1, 1]) { const u = o.wash > 0 ? Math.max(0, Math.sin(o.t * 13)) : 0; dot(g, d * lerp(6.6, 15, u), lerp(-13, -44, u), 6.4, 5.8, C.ink); dot(g, d * lerp(6.6, 15, u), lerp(-13, -44, u) - 0.4, 4.3, 3.8, C.skin); }
    }, k);
  }
  let W0 = null;
  function buildTiny() {
    seed(253000); const o = (sd, more) => Object.assign({ seed: sd, gap: 20, len: 6.4, w: [2.4, 5], bald: 0.3 }, more); W0 = {
      front: coat('-30,0! -36,-16 -35,-36 -27,-54 -9,-63 9,-63 27,-54 35,-36 36,-16 30,0! 0,4', o(253001, { flow: (x, y) => [x * 0.6, 14] })), mask: blot('-26,4! -34,-18 -30,-34 -15,-29 0,-37 15,-29 30,-34 34,-18 26,4!', { rough: 0.8 }), blaze: blot('-8,-70! -4,-52 0,-41 4,-52 8,-70!', { rough: 0.6 }), dark: blot('24,10! 31,-6 28,-22 36,-36 30,-52! 54,-50! 54,10!', { rough: 1 })
    };
  }

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildHam(); buildTiny(); L.room.paint(); R.sprites.concat(G.sprites).forEach((s) => { if (s.pot === 'bare') s.bake(); }); }        // the rest is painted in a quiet moment before anybody needs it: classroom()
  function free() { if (!L) return; for (const k in L) L[k].free(); R.sprites.concat(G.sprites).forEach((s) => s.free()); R = G = L = W0 = null; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.nibbles = { moods: ['crossed'], solo: true, palette: PALETTE, build, free, classroom, student, studentHand };
})(window.BT = window.BT || {});

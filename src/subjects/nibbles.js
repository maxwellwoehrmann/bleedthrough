/* BLEEDTHROUGH: Detention. Mr. Nibbles, the class hamster. Nobody closed the cage.

     COAT     hair: outlines that grow tufts, stand on end and lie down again
     ROOM     the corner he used to live in, and the wall of fur that has moved in instead
     HAM      poses, then parts, then draw
     SMALL    the same hamster, the size he is, on your page: where he goes, what he eats (twist, in page space)
   He wears the cage for a hat. There is a wheel in each of his eyes, and somebody is running in it. What he has in his cheeks is yours.
   He moves the way small animals do: a dart, a stop, a dart. Nothing about him ever eases. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { TAU, clamp, lerp, smooth, outBack, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, bristles, sample, pts, normals, area } = Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#1a0f0a', deep: '#c96a2b', hot: '#ff8fa3', accent: '#ffcf5c', pale: '#fff1dd' };
  const BLUE = '#1729b4', RED = '#d3231b';                              // yours and theirs: the only colors he did not bring himself
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));

  let R = null, G = null, L = null;                                     // room, hamster, layers

  /* ================================================================ COAT
     A smooth closed outline that has grown hair. Every tuft remembers the skin it stands on, so hair can be made longer or shorter in any frame:
     grow 0 shaved, 1 as drawn, 2.5 he has seen something. flow(x, y) says which way it lies. gap, len: how far apart, how long. bald: how much of it lies flat */
  function coat(str, o = {}) {
    const sd = o.seed || 1, gap = o.gap || 30, len = o.len || 15, flow = o.flow || (() => [0, 1]), w = o.w || [2.6, 8], sh = o.shade === undefined ? 0.8 : o.shade, K = o.fine || 11; let V = null;
    function make() {
      if (V) return V; const q = sample(pts(str), true, 2.5); if (area(q) < 0) q.reverse(); const N = normals(q, true), n = q.length, S = [0], Z = rnd(sd); for (let i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(q[i % n][0] - q[i - 1][0], q[i % n][1] - q[i - 1][1]));
      const T = S[n], on = (s) => { s = ((s % T) + T) % T; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const k = (s - S[a]) / ((S[a + 1] - S[a]) || 1), c = q[a], d = q[(a + 1) % n]; return [c[0] + (d[0] - c[0]) * k, c[1] + (d[1] - c[1]) * k, N[a][0], N[a][1]]; };
      const tufts = []; for (let s = 0; s < T - 0.5;) {
        let l = gap * Z.range(0.55, 1.5); if (s + l > T - gap * 0.5) l = T - s; const m = on(s + l / 2), f = flow(m[0], m[1]), fl = Math.hypot(f[0], f[1]) || 1, c = clamp((-m[3] * f[0] + m[2] * f[1]) / fl, -1, 1), flat = Z() < (o.bald === undefined ? 0.2 : o.bald) || (o.skip && o.skip(m[0], m[1]));
        tufts.push({ s, l, c, nx: m[2], ny: m[3], d: flat ? 0 : len * Z.range(0.5, 1.3) * (0.45 + 0.55 * l / gap) }); s += l;
      }
      return (V = [0, 1, 2].map((v) => {
        const m = tufts.length * K, B = new Float32Array(m * 2), H = new Float32Array(m * 2), O = new Float32Array(m * 2); let j = 0;
        tufts.forEach((u, i) => { const top = 0.5 + 0.38 * u.c, d = u.d * (1 + 0.13 * noise1(i * 3.7, sd + v * 31)); for (let k = 0; k < K; k++, j += 2) {
          const x = k / K, p = on(u.s + u.l * x), h = x < top ? Math.pow(x / top, u.c > 0 ? 0.72 : 1.5) : Math.pow((1 - x) / (1 - top), u.c > 0 ? 1.5 : 0.72), r = 0.5 * noise1((u.s + u.l * x) * 0.11, sd + v * 17);
          B[j] = p[0] + p[2] * r; B[j + 1] = p[1] + p[3] * r; H[j] = (u.nx * 0.86 - u.ny * u.c * 0.72) * d * h; H[j + 1] = (u.ny * 0.86 + u.nx * u.c * 0.72) * d * h;
        } });
        for (let i = 0; i < m; i++) {
          const a = ((i + m - 1) % m) * 2, b = ((i + 1) % m) * 2, dx = B[b] + H[b] - B[a] - H[a], dy = B[b + 1] + H[b + 1] - B[a + 1] - H[a + 1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, k = Math.pow(clamp((nx * Math.cos(sh) + ny * Math.sin(sh)) * 0.5 + 0.5), 1.3), e = lerp(w[0], w[1], k) * (1 + 0.28 * noise1(i * 0.21, sd + 5));
          O[i * 2] = nx * e; O[i * 2 + 1] = ny * e;
        }
        return { B, H, O, m };
      }));
    }
    const o2 = [0, 0];
    function trace(g, ink, grow, warp) {
      const { B, H, O, m } = make()[Ink.boil % 3]; g.beginPath();
      for (let i = 0; i < m * 2; i += 2) { let x = B[i] + H[i] * grow + O[i] * ink, y = B[i + 1] + H[i + 1] * grow + O[i + 1] * ink; if (warp) { warp(x, y, o2); x = o2[0]; y = o2[1]; } i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath();
    }
    if (Ink.later) Ink.later.push(() => { make(); });          // whoever runs this list takes an array for more errands
    return {
      draw(g, fill, ink, grow = 1, warp) { trace(g, 1, grow, warp); g.fillStyle = ink; g.fill(); trace(g, 0, grow, warp); g.fillStyle = fill; g.fill(); },
      fill(g, color, grow = 1, warp) { trace(g, 0, grow, warp); g.fillStyle = color; g.fill(); },
      within(g, fn, grow = 1, warp) { g.save(); trace(g, 0.12, grow, warp); g.clip(); fn(g); g.restore(); },
    };
  }
  /* hair that lies on hair: rows of commas. list: [x, y, length, angle, weight], drawn as one shape */
  const commas = (list, sd = 1) => { const Z = rnd(sd); return merge(...list.map(([x, y, l, a, w]) => { const c = Math.cos(a), s = Math.sin(a), b = l * Z.range(0.1, 0.2) * (Z() < 0.5 ? -1 : 1); return brush(`${x.toFixed(1)},${y.toFixed(1)},.5 ${(x + c * l * 0.4 - s * b).toFixed(1)},${(y + s * l * 0.4 + c * b).toFixed(1)},${w.toFixed(1)} ${(x + c * l).toFixed(1)},${(y + s * l).toFixed(1)},.4`, { rough: 0.5, step: 5 }); })); };
  /* three to five of them growing out of one spot, the way fur is written down */
  const clump = (x, y, l, a, w, n = 3) => Array.from({ length: n }, (_, i) => { const u = i - (n - 1) / 2, p = a + Math.PI / 2; return [x + Math.cos(p) * u * w * 1.5, y + Math.sin(p) * u * w * 1.5, l * (1 - Math.abs(u) * 0.22), a + u * 0.13, w]; });

  /* whatever hangs on him arrives late and swings past. One of these per loose thing; time that jumps (a new page, a frozen picture) puts it where it belongs */
  function spring(k, c) { let x = null, v = 0, last = 0; const f = (t, to) => { let dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.35) { v = 0; return (x = to); } for (; dt > 1e-5; dt -= 1 / 120) { const h = Math.min(dt, 1 / 120); v += ((to - x) * k - v * c) * h; x += v * h; } return x; }; f.drop = () => { x = null; }; return f; }

  /* ================================================================ ROOM
     Afternoon sun, pink paint, a poster about the class pets. There used to be four of them */
  const quad = (g, q, color) => { g.fillStyle = color; g.beginPath(); for (const p of q) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  const say = (g, str, x, y, size, turn, color, font = 'Display') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* fish, turtle, snake and him, 40 units each. Three of them are obituaries */
  const PETS = [
    (g) => { blot('-20,1 -9,-12 6,-11 15,-1! 25,-13! 23,14! 15,4! 6,12 -9,13', { rough: 0.3 }).fill(g, C.ink); dot(g, -10, -2, 2.8, 2.8, C.pale); brush('-2,-7,.6 1,1,2.6 -2,8,.6', { rough: 0.2 }).fill(g, C.pale); },
    (g) => { blot('-15,7 -14,-6 -3,-14 10,-10 17,2 17,8!', { rough: 0.3 }).fill(g, C.ink); blot('-14,4! -23,-4 -25,4 -20,9 -14,9!', { rough: 0.3 }).fill(g, C.ink); for (const x of [-9, 10]) brush(`${x},7,7 ${x},16,7`, { rough: 0.2 }).fill(g, C.ink); dot(g, -21, 2, 1.7, 1.7, C.pale); for (const q of ['-9,-5,.6 -7,1,2.4 -10,6,.6', '0,-10,.6 2,-2,2.6 0,6,.6', '9,-6,.6 10,0,2.4 9,6,.6']) brush(q, { rough: 0.2 }).fill(g, C.pale); },
    (g) => { brush('-20,13,4 -6,16,8 10,12,8 7,3,8 -8,0,8 -10,-9,8 4,-13,8.6 16,-11,10', { rough: 0.3 }).fill(g, C.ink); dot(g, 17, -13, 2, 2, C.pale); brush('21,-10,2 27,-8,1.4 31,-11,.5', { rough: 0.2 }).fill(g, RED); },
    (g) => { for (const x of [-13, 13]) { dot(g, x, -12, 7.4, 7.4, C.ink); dot(g, x, -12, 5, 5, C.deep); } form('-20,10 -18,-7 0,-16 18,-7 20,10 0,18', { w: [1.4, 3], rough: 0.4 }).draw(g, C.deep, C.ink); blot('-17,11 -10,-1 0,3 10,-1 17,11 0,16', { rough: 0.4 }).fill(g, C.pale); for (const x of [-7.4, 7.4]) dot(g, x, -4, 3, 3.4, C.ink); dot(g, 0, 1.6, 2.6, 1.8, C.hot); line(g, [[-5, 6, 0.8], [0, 8.6, 1.8], [5, 6, 0.8]], C.ink); },
  ];
  const STAR = '0,-11! 3.2,-3.6! 11,-3.2! 5,2! 7,10! 0,5.6! -7,10! -5,2! -11,-3.2! -3.2,-3.6!';
  function poster(g, bitten) {
    seed(250050); blot('-42,-62! 52,-64! 54,74! -39,76!', { rough: 1 }).fill(g, C.ink); form('-47,-68! 47,-69! 47,68! -46,69!', { w: [2.4, 5], rough: 0.7 }).draw(g, C.pale, C.ink); quad(g, [[-45, -66], [45, -67], [45, -42], [-45, -41]], C.ink); say(g, 'PETS', 0, -53, 22, 0, C.pale);
    PETS.forEach((draw, i) => at(g, i % 2 ? 23 : -22, i > 1 ? 43 : -13, 0, 0.94, () => { draw(g); if (i < 3) { brush('-21,-18,2 -2,-1,4.2 20,18,2.6', { rough: 0.6 }).fill(g, RED); brush('19,-19,2.6 1,1,4.2 -20,19,2', { rough: 0.6 }).fill(g, RED); } else at(g, 14, -20, 0.2, 1, () => form(STAR, { w: [1.6, 3], rough: 0.2 }).draw(g, C.accent, C.ink)); }));
    if (bitten) { g.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of [[-52, -70, 22], [-30, -76, 20], [-50, -44, 15], [-54, -20, 13], [56, 74, 17], [38, 80, 13], [58, 50, 11], [-52, 76, 12], [6, -78, 12]]) { dot(g, x, y, r, r, C.ink); } g.globalCompositeOperation = 'source-over'; return; }
    dot(g, 0, -67, 5.4, 5.4, C.ink); dot(g, -1, -68, 3.4, 3.4, C.hot);
  }
  /* a row of hooks. The coats are still there */
  function coats(g) {
    form('30,-286! 420,-292! 420,-272! 30,-266!', { w: [2, 6] }).draw(g, C.deep, C.ink); for (let i = 0; i < 6; i++) { const x = 62 + i * 62; brush(`${x},-276,4 ${x},-260,6 ${x + 8},-256,5 ${x + 12},-262,3`, { rough: 0.3 }).fill(g, C.ink); }
    const hung = (x, k, body, shade, fill, extra) => at(g, x, -262, 0, k, () => { form(body, { w: [2.4, 6], rough: 0.8 }).draw(g, fill, C.ink); blot(shade, { rough: 1 }).fill(g, C.ink); if (extra) extra(); });
    hung(64, 1, '-6,-4! 8,-4! 22,8 30,30 36,72! 22,76! 20,60! 22,104 -20,104! -20,58! -24,74! -37,70! -30,28 -20,8', '10,-2! 24,12 30,34 36,72! 24,75! 20,46! 24,104! 4,104! 12,60', C.hot, () => { for (const y of [30, 52, 74]) dot(g, -3, y, 3, 3, C.ink); });
    hung(126, 1, '-16,20! -20,58 -14,66 16,66 20,56 16,20!', '4,20! 16,20! 20,56 16,66 6,66 12,44', C.accent, () => { g.lineWidth = 4; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(-14, 22); g.quadraticCurveTo(0, -18, 14, 22); g.stroke(); form('-18,18! 18,18! 16,40 0,46 -16,40', { w: [2, 4] }).draw(g, C.deep, C.ink); });
    hung(188, 0.94, '-6,-4! 8,-4! 22,8 30,30 34,66! 22,70! 20,54! 24,92 -24,92! -20,54! -24,70! -36,66! -30,28 -20,8', '10,-2! 24,12 30,34 34,66! 24,69! 20,44! 25,92! 2,92! 12,56', C.pale, () => { for (let i = 0; i < 4; i++) brush(`-20,${36 + i * 15},1 0,${39 + i * 15},4 20,${35 + i * 15},1`, { rough: 0.4 }).fill(g, C.deep); });
    hung(312, 1, '-6,-4! 8,-4! 22,8 30,30 36,72! 22,76! 20,60! 22,104 -20,104! -20,58! -24,74! -37,70! -30,28 -20,8', '10,-2! 24,12 30,34 36,72! 24,75! 20,46! 24,104! 4,104! 12,60', C.deep, null);
  }
  function paintRoom(g, mode, v) {
    seed(250000 + mode * 60); g.fillStyle = mode ? C.ink : C.accent; g.fillRect(-500, -560, 1000, 1500);
    if (mode === 0) {
      blot('-520,-560! -318,-560! -292,-440! -312,-428! -270,-330 -300,-318! -262,-196 -286,-186! -258,-60 -300,20! -520,20!', { rough: 1.8 }).fill(g, C.hot); feather('-292,-440 -268,-330 -262,-196 -258,-60', { n: 13, len: [14, 52], w: 10, dir: 0.15 }).fill(g, C.hot);
      // the sun comes in low, through a window behind you
      for (const [x, y, w, h] of [[36, -236, 118, 98], [168, -240, 118, 98], [44, -126, 118, 92], [176, -130, 118, 92]]) quad(g, [[x, y], [x + w, y - 6], [x + w + 26, y + h - 6], [x + 26, y + h]], C.pale); coats(g);
      // a shelf, and what used to be on it
      form('-420,-128! -262,-134! -264,-116! -420,-110!', { w: [2, 6] }).draw(g, C.deep, C.ink); blot('-420,-110! -270,-115! -300,-88! -420,-84!', { rough: 1 }).fill(g, C.ink);
      form('-356,-196! -366,-172 -354,-140 -330,-130 -304,-131 -282,-144 -274,-172 -282,-200! -290,-192! -296,-202! -306,-190! -314,-198! -322,-190!', { w: [2.4, 6], rough: 0.5 }).draw(g, C.pale, C.ink); blot('-364,-166! -320,-161 -276,-168! -284,-144 -304,-131 -330,-130 -354,-140', { rough: 0.8 }).fill(g, C.accent); brush('-352,-182,1 -355,-164,4 -347,-147,1', { rough: 0.4 }).fill(g, C.pale); say(g, 'BUBBLES', -319, -121, 17, -0.02, C.pale);
    } else {
      // the light went, and somebody has been at the wall
      blot('-520,-560! -40,-560! -70,-430 -110,-300! -84,-296! -150,-180 -210,-60! -196,-50! -260,20! -520,20!', { rough: 2 }).fill(g, C.hot); feather('-70,-430 -110,-300 -150,-180 -210,-60', { n: 14, len: [16, 60], w: 12, dir: 0.5 }).fill(g, C.hot);
      form('-420,-128! -262,-134! -264,-116! -420,-110!', { w: [2, 6] }).draw(g, C.ink, C.ink); blot('-420,-110! -270,-115! -300,-60! -420,-40!', { rough: 1 }).fill(g, C.ink); form('-356,-160! -366,-150 -354,-140 -330,-130 -304,-131 -282,-144 -278,-166! -290,-150! -300,-166! -312,-148! -326,-160! -340,-146!', { w: [2.4, 6], rough: 0.5 }).draw(g, C.pale, C.ink); say(g, 'BUBBLES', -319, -121, 17, -0.02, C.pale);
      for (let i = 0; i < 4; i++) { const x = -330 + i * 30, y = -352 + i * 9; blot(`${x},${y}! ${x + 26},${y + 70} ${x + 34},${y + 150}! ${x + 14},${y + 78}!`, { rough: 1.4 }).fill(g, C.ink); }
    }
    g.fillStyle = C.ink; g.fillRect(-500, -2, 1000, v.b + 20);
    // shavings. They get everywhere
    const Z = rnd(250030); for (let i = 0; i < 46; i++) { const d = i % 2 ? 1 : -1, x = d * Z.range(196, 420), y = i < 26 ? Z.range(-9, 6) : Z.range(8, v.b), r = Z.range(5, 11), a = Z() * TAU; if (y > 8 && Math.abs(x) < 236) continue; const q = (w) => [0, 1, 2, 3].map((k) => { const u = a + k * 0.9; return `${(x + Math.cos(u) * r).toFixed(1)},${(y + Math.sin(u) * r * 0.72).toFixed(1)},${[1, 5, 5, 1][k] + w}`; }).join(' '); brush(q(4), { rough: 0.3 }).fill(g, C.ink); brush(q(0), { rough: 0.3 }).fill(g, i % 5 ? C.accent : C.pale); }
  }
  function buildRoom() {
    R = { sprites: [] }; R.poster = [false, true].map((q) => { const p = F.sprite((g) => poster(g, q), [-60, -84, 66, 84], { still: true, zoom: 1.25 }); R.sprites.push(p); return p; });
    L.room = Stage.layer((g, v) => paintRoom(g, 0, v)); L.night = Stage.layer((g, v) => paintRoom(g, 1, v));
    seed(250200);
    const Z = rnd(250201), list = [], hotter = [];
    for (let i = 0; i < 120; i++) { const x = Z.range(30, 430), y = Z.range(-440, -14); if (y > -330 && x < 190) continue; const a = 2 + Z.range(-0.28, 0.28) + (x - 200) * 0.0012 + (y + 200) * 0.0008; (i % 9 ? list : hotter).push([x, y, Z.range(18, 46), a, Z.range(3, 8)]); }
    R.wall = coat('-250,90 -262,-40 -214,-150 -130,-236 -46,-290 10,-338 60,-400 130,-460 540,-470 540,90', { seed: 250202, gap: 44, len: 30, w: [3, 5], flow: (x, y) => [-0.7, -1] });
    R.tufts = commas(list, 250203); R.hotter = commas(hotter, 250204);
    // a chair from the back row. Somebody was sitting on it
    R.chair = F.sprite((g) => {
      const tubeline = (q) => { line(g, q.map(([x, y]) => [x, y, 9]), C.ink); line(g, q.map(([x, y]) => [x, y, 4]), C.pale); }; tubeline([[-24, 0], [-26, 40]]); tubeline([[20, 4], [28, 42]]); tubeline([[-20, -4], [-30, -34], [-26, -62]]); tubeline([[-10, 4], [-12, 44]]); tubeline([[32, -2], [42, 34]]);
      form('-28,-6 -10,-12 28,-10 38,-4 34,6 4,8 -26,6', { w: [2.4, 5.4], rough: 0.5, seed: 250210 }).draw(g, C.hot, C.ink); form('-40,-72 -30,-78 -14,-74 -16,-46 -28,-42 -38,-46', { w: [2.4, 5.4], rough: 0.5, seed: 250211 }).draw(g, C.hot, C.ink); line(g, [[-32, -70, 0.8], [-24, -72, 3.4], [-19, -69, 0.8]], C.pale); line(g, [[-14, -6, 0.8], [4, -8, 3], [22, -6, 0.8]], C.pale);
    }, [-54, -90, 58, 56], { still: true }); R.sprites.push(R.chair);
    // somebody lives in there: x, y, size, and how much of him has to go wrong before they show themselves
    R.lodgers = [[122, -330, 6.4, -1], [214, -168, 8, 0.3], [84, -352, 6, 0.5], [178, -346, 7.4, 0.42], [226, -96, 6.4, 0.55], [206, -318, 5, 0.66], [226, -230, 6, 0.75], [152, -318, 4.6, 0.8], [276, -300, 8.4, 0.35], [330, -230, 7, 0.45], [268, -214, 6, 0.6], [306, -140, 9, 0.4], [352, -100, 6, 0.7], [262, -62, 7, 0.65], [344, -320, 6, 0.5], [318, -50, 5.4, 0.85], [364, -176, 5, 0.6], [292, -354, 5, 0.75]];
  }
  /* the sun goes, and takes the paint with it. It comes back when he has turned out to be small */
  function classroom(g, t, s) {
    const e = s.enraged, gone = s.mood === 'dying', away = gone ? smooth(0.62, 1.05, s.moodT) : 0, k = (e <= 0 ? 0 : smooth(0, 0.6, e)) * (1 - away); if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    const hang = (i) => at(g, -192, i ? -270 : -278, i ? -0.2 + Math.sin(t * 1.3) * 0.02 : -0.05, 1, () => R.poster[i].draw(g));
    if (k < 1) { lay(g, L.room); hang(0); if (gone && s.moodT > 1.05) bubbles(g, t); }
    if (k >= 1) { lay(g, L.night); hang(1); } else if (k > 0) { g.save(); g.beginPath(); const x = lerp(-420, 470, k); g.moveTo(-520, -520); for (let i = 0; i <= 18; i++) g.lineTo(x + (i % 2) * 46 + Math.sin(i * 2.1) * 20, -480 + i * 40); g.lineTo(-520, 260); g.closePath(); g.clip(); lay(g, L.night); hang(1); g.restore(); }
    // and what has moved in. It is part of the room by now
    if (gone && s.moodT > 0.56) scatter(g, t, s.moodT); else bulk(g, t, s, live(t, s));
  }
  /* he is back in his bowl. He will not say a word about it */
  function bubbles(g, t) {
    const x = -319 + Math.sin(t * 0.8) * 13, d = Math.cos(t * 0.8) > 0 ? 1 : -1; at(g, x, -150 + Math.sin(t * 1.7) * 2, 0, 0.44 * d, () => { G.fish.fill(g, C.ink); g.save(); g.scale(0.84, 0.8); G.fish.fill(g, C.deep); g.restore(); dot(g, 18, -4, 6.4, 6.4, C.pale); dot(g, 19, -4, 3, 3, C.ink); }, 0.44);
    const u = (t * 0.6) % 1; dot(g, x + d * 16, -156 - u * 14, 2.6 * (1 - u) + 1, 2.6 * (1 - u) + 1, C.pale);
  }
  /* there is a lot of him. As it turns out, there are a lot of them */
  function bulk(g, t, s, f) {
    const e = s.enraged, b = Math.sin(t * 1.15), push = f.q.puff, heave = (x, y, o) => { const k = clamp((-y) / 400); o[0] = x - b * 5 * k - f.wall * 0.3; o[1] = y - b * 4 * k; };
    R.wall.fill(g, C.ink, 1 + push * 0.4, heave); R.tufts.fill(g, C.deep, heave); R.hotter.fill(g, C.hot, heave);
    { const h = [0, 0]; heave(314, -196, h); at(g, h[0], h[1], 0.62 + b * 0.02 + f.turn * 0.2, 1, () => R.chair.draw(g)); for (const [x, y, a] of [[290, -168, -1.1], [336, -176, -2.2], [318, -236, 1.9]]) line(g, [[x, y, 1], [x + Math.cos(a) * 16, y + Math.sin(a) * 16, 9], [x + Math.cos(a) * 34, y + Math.sin(a) * 34, 0.8]], C.ink); }       // and hair over it
    R.lodgers.forEach(([x, y, r, at0], i) => {
      let open = at0 < 0 ? (s.calm || e > 0.2 ? 1 : f.peek) : outBack(clamp((e - at0) / 0.12)); if (at0 < 0 && e > 0.2) open = 1; if (open < 0.05) return; const u = (t * 0.31 + i * 0.37) % 1; if (u < 0.035) open *= 0.1; if (s.mood === 'dread' || s.mood === 'hurt') open *= i % 3 ? 1.15 : 0.1;
      const lx = clamp((s.look.x - x) / 240, -1, 1), ly = clamp((s.look.y - y) / 240, -1, 1), h = [0, 0]; heave(x, y, h); for (const d of [-1, 1]) { dot(g, h[0] + d * r * 1.28, h[1] + d * r * 0.12, r, r * open, C.accent, d * 0.2); dot(g, h[0] + d * r * 1.28 + lx * r * 0.36, h[1] + d * r * 0.12 + ly * r * 0.34, r * 0.42, r * 0.5 * open, C.ink); }
    });
  }

  /* ================================================================ HAM
     Head space: 0,0 is between his eyes, and that hangs at scene HOME. The desk is at y 204. He is seen from his left: the far eye and cheek are on our left, smaller */
  const HOME = [-34, -204];
  const lies = (x, y) => [(x + 30) * 0.7, (y - 40) * 0.6 + 36];         // hair grows away from the nose, and hangs
  /* A pose is plain numbers, so any two moods blend.
       x y turn size  tall stretches him upward from the desk (- squats)      puff 0..1 his hair stands on end      live how much he darts about      dusk 0..1 the light leaves his face
       ear [far, near] turned away from the middle, fold 0..1 pulled down      lid bot 0 open .. 1 shut, happy closed the other way round, wince screwed shut, white 0..1 the eye swells and shows its rim
       lash [far, near] the heavy line over the eye: [up, ang (+ angry)]      wheel how fast it turns, tumble 1: whoever is in there has lost his footing      lead [x, y, weight] looks elsewhere, cross 1 at his own nose
       gape 0 the small mouth .. 1 the real one      m open smile teeth      cheek [far, near] how full, push the X wants out, chew, whisk whiskers forward, twitch the nose
       paw [x, y, rot] his near hand, coming up under the chin: the wrist, and where the fingers point. spread, curl. side 1: the same arm goes round behind the cheek instead, to high
       root [near x y, far x y] where the arms come out of him      hold 1: the far hand lies on your page, 0: it is up here too, at left      pen 0..1 how much is left of a pencil
       hat [x, y, turn]      cage 1: he holds it in front of his face      door 1 shut      sweat, drool, spill what flies out of him, kept 0: his cheeks are really empty, over 1 the mouth comes down over the page, scrap how much of it still hangs out */
  const REST = [56, 158, -1.4], ELBOW = [172, 232, -34, 134], SIDES = [118, 232, -120, 232];      // he rests his hands on what he has eaten. The elbows are down behind the desk: an arm that starts at the chin is a tusk
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  const HAM = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, tall: 0, puff: 0, live: 1, dusk: 0, ear: [0, 0], fold: [0, 0], lid: [0, 0], bot: [0, 0], happy: [0, 0], wince: 0, white: 0, lash: [[0, 0], [0, 0]],
      wheel: 1, tumble: 0, lead: [0, 0, 0], cross: 0, gape: 0, m: { open: 0, smile: 0, teeth: 34 }, cheek: [1, 1], push: 0, chew: 1, whisk: 0, twitch: 1,
      paw: REST, spread: 0.7, curl: 0, side: 0, high: [252, 40, 0.2], root: ELBOW, hold: 1, left: [-58, 162, -4.88], pen: 0,
      hat: [0, 0, 0], cage: 0, door: 0, sweat: 0, drool: 0, spill: 0, kept: 1, over: 0, scrap: 0,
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
        paw: [lerp(46, 86, left) + gnaw, lerp(104, 116, left) + gnaw, -1.19], curl: 0.75, spread: 0.1, pen: left };
    },
    /* you took it. It was right there and you took it */
    rattled: (mt, t) => {
      const hop = track(mt, [[0, 1], [0.1, 1.25], [0.34, 0, true], [9, 0]]), z = Math.sin(t * 57);
      return { x: z * 1.3, y: -10 - 20 * hop, tall: 0.05 + 0.03 * hop, turn: 0.03, puff: 1, live: 0, ear: [-0.3, -0.26], white: 1, lash: [[17, -0.12], [18, -0.12]], wheel: 9, tumble: 1, lead: [0, 0.4, 0.4], m: { open: 13, smile: -0.4, teeth: 30 }, cheek: [1.06, 1.08], chew: 0, whisk: 1, twitch: 0, push: 0.3,
        paw: [88, 122 - 10 * hop + z, -0.3], spread: 1.35, hat: [3, -30 * hop - 4, 0.16 + 0.12 * hop], sweat: 1 };
    },
    /* it all comes out */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.4, 1.1, mt), w = Math.sin(t * 46) * (mt > 0.2 ? 1 : 0) * k;
      return { x: 12 + 20 * b * k + w, y: -4 - 12 * b * k, turn: 0.06 + 0.15 * b * k, tall: -0.05 * b * k, live: 0, puff: 0.6 * b, ear: [0.3, 0.42], wince: 1, lash: [[-4, 0.2], [-4, 0.2]], wheel: 6, tumble: 1, gape: 0.12 + 0.34 * b * k, m: { open: 12, smile: -0.7, teeth: 36 }, cheek: [lerp(0.86, 0.72, b), lerp(0.84, 0.66, b)], chew: 0, whisk: -0.8,
        root: [112, 232, -96, 190], paw: [84, 126, 0.75], spread: 1.2, hat: [-22 * b * k, -16 * b * k, -0.36 * b * k], spill: b, sweat: 0.6 };
    },
    /* he has changed his mind about the cage */
    dread: (mt, t) => {
      const z = Math.sin(t * 61) * 1.4; return { x: 4 + z, y: 20, turn: 0.02, tall: -0.05, size: 0.97, live: 0, puff: 0.8, ear: [0.52, 0.5], white: 1, lash: [[14, -0.3], [15, -0.3]], wheel: 7, tumble: 0, lead: [0.05, -0.9, 0.75], m: { open: 5, smile: -0.8, teeth: 28 }, cheek: [1.04, 1.04], chew: 0, whisk: -0.5, twitch: 1.6,
        cage: 1, door: smooth(0.16, 0.24, mt), root: SIDES, paw: [108, 96, -0.75], spread: 0.4, curl: 0.55, hold: 0, left: [-134, 100, 0.7], sweat: 1 };
    },
    /* nothing moves but the wheel */
    windup: (mt, t) => {
      const k = smooth(0, 0.9, mt), z = Math.sin(t * 52) * k; return { x: -12 + z * 0.8, y: 22, turn: -0.04, size: 1.06, tall: -0.05, live: 0, dusk: 1, puff: 0.35 + 0.4 * k, ear: [0.42, 0.36], lid: [0.24, 0.26], lash: [[-6, 0.62], [-6, 0.62]], wheel: 4 + 12 * k, lead: [0, 0.6, 0.5], gape: 0.24 + 0.2 * k, m: { open: 7, smile: 0.7, teeth: 44 }, cheek: [1.12 + 0.05 * z, 1.14 - 0.05 * z], chew: 0, whisk: -0.4, twitch: 2,
        root: [150, 232, -168, 166], paw: [128, 110, 0.3], spread: 1.1 + 0.35 * Math.sin(t * 17), curl: 0.24 + 0.2 * Math.sin(t * 13), drool: 1 };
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
      root: [176, 232, -176, 232], paw: [214, 118, 0.5], spread: 1.35, hold: 0, left: [-176, 122, -0.45], hat: [Math.sin(t * 31) * 3, -16, Math.sin(t * 27) * 0.08], drool: 1,
    }),
    /* see SHRUNK: he is not that big. He never was */
    dying: (mt, t) => ({
      x: Math.sin(t * 51) * 2 * (1 - smooth(0.3, 0.5, mt)), y: track(mt, [[0, -14], [0.14, -10], [0.42, -4]]), live: 0, puff: track(mt, [[0, 1], [0.4, 0.4]]), white: 1, lash: [[16, -0.3], [18, -0.3]], wheel: 8, tumble: 1, lead: [0, 0.1, 1], ear: [-0.2, -0.2], gape: track(mt, [[0.42, 0], [0.5, 0.62, true]]), m: { open: 2, smile: -0.8, teeth: 30 }, cheek: track(mt, [[0, [1, 1]], [0.12, [1, 1]], [0.4, [1.42, 1.44]], [0.9, [0.6, 0.6]]]), chew: 0, whisk: -0.3,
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

  /* what a hamster does all day. The small one on your page keeps the same hours, so the two of them are always at the same thing */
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
    wash: (h, t) => { const u = (h.wash * 2.999) % 1, k = Math.sin(u * Math.PI); return { turn: 0.09 * k - 0.02, y: 7, x: -4 + 9 * k, lid: [0.5 * k, 0], happy: [0, k > 0.25 ? 1 : 0], ear: [0, 0.34 * k], chew: 0, root: [62, 238, -34, 134], paw: [lerp(30, 92, k), lerp(96, 18, k), lerp(-0.5, 0.35, k)], spread: 0.5, curl: 0.25, m: { open: 0, smile: 0.5, teeth: 34 }, twitch: 1.6 }; },
    /* it tries, about every quarter of a minute. He does not even look */
    out: (h, t) => { const o = h.out, shove = Math.max(0, Math.sin(o * 38)) * smooth(0.08, 0.2, o) * (1 - smooth(0.6, 0.64, o)), go = smooth(0.5, 0.6, o) * (1 - smooth(0.84, 0.95, o)), tap = go * (0.86 + 0.14 * Math.sin(clamp((o - 0.6) / 0.05) * Math.PI)); return { size: 1 + 0.085 * smooth(0, 0.45, o) * (1 - smooth(0.88, 1, o)), y: 9 * smooth(0, 0.45, o), x: 3, lead: [0.06, 0.34, 1], lash: [[4, 0.05], [4, 0.05]], push: smooth(0.06, 0.3, o) * (1 - smooth(0.6, 0.64, o)) * (0.6 + 0.6 * shove) - 0.35 * tap * (o > 0.6 ? 1 : 0), chew: 0, live: 0, twitch: 0, wheel: 0.5, paw: [lerp(REST[0], 122, tap), lerp(REST[1], 112, tap), lerp(REST[2], 1.15, tap)], spread: 0.45, curl: 0.2 * tap }; },
    /* you have something ready. He holds on to what he has */
    load: (l, t) => { const k = smooth(0.72, 1, l), z = Math.sin(t * 47) * k; return { x: 26 * k + z, y: 10 * k, turn: 0.1 * k, tall: -0.03 * k, live: 0, ear: [0.3 * k, 0.34 * k], fold: [0, 0], lash: [[10 * k + 4, -0.12], [12 * k + 4, -0.14]], white: 0.5 * smooth(0.5, 0.8, l), happy: [0, 0], lid: [0, 0], bot: [0, 0], wheel: 3 + 5 * k, lead: [0, 0, 0], m: { open: 0, smile: 0.85, teeth: lerp(34, 40, l) }, chew: 0, whisk: -0.5 * k, twitch: 1 + 2 * k, cheek: [1 + 0.1 * k, 1 + 0.12 * k], push: 0.45 * k + 0.1 * z, side: 0, paw: k > 0 ? [lerp(REST[0], 120, k), lerp(REST[1], 122, k), lerp(REST[2], 1.1, k)] : REST, spread: 1, curl: 0.1, pen: 0, hold: 1 - smooth(0.4, 0.8, k), left: [-136, 122, -1.1], sweat: smooth(0.5, 0.75, l), hat: [0, -3 * k, 0.05 * k] }; },
    /* what he is fed. k 0..1: both hands, four times, very fast */
    stuff: (k, t) => { const z = Math.sin(k * TAU * 3.5), y = 1 - smooth(0.75, 1, k); return { y: 8 * y, turn: 0.03 * z, live: 0, chew: 0, gape: 0.13 * Math.max(0, z) * y, lid: [0, 0], happy: [0, 0], lash: [[8, 0], [8, 0]], paw: [lerp(34, 18, z * 0.5 + 0.5), lerp(112, 84, z * 0.5 + 0.5), -0.5], spread: 0.3, curl: 0.5, side: 0, hold: 1 - y, left: [lerp(-66, -50, 0.5 - z * 0.5), lerp(112, 84, 0.5 - z * 0.5), 0.5], cheek: M.what === 'O' ? [1 + 0.34 * k, 1 + 0.04 * k] : [1 + 0.04 * k, 1 + 0.26 * k] }; },
  };

  function buildHam() {
    seed(251000); G = { pose: steady(HAM, HAM_SPEED), look: F.gaze(300), sprites: [], spin: 0, now: null, free: 0, eager: 0, off: 0, gl: 0, lag: { cx: spring(230, 11), cy: spring(280, 12), hat: spring(190, 9), hatY: spring(260, 11), door: spring(90, 5) } };
    const soft = { rough: 0.7 }, bake = (draw, box, o) => { const s = F.sprite(draw, box, o); G.sprites.push(s); return s; };
    // ears: the near one has been in a fight
    G.earF = coat('-34,20! -48,-30 -36,-74 -4,-86 28,-66 36,-22 28,20!', { seed: 251010, gap: 24, len: 8, w: [3, 8], flow: (x, y) => [x, -60], bald: 0.3 });
    G.earFin = blot('-22,12! -32,-26 -24,-58 -4,-68 16,-52 20,-20 12,12!', soft);
    G.earN = coat('-50,30! -62,-14 -54,-62 -20,-92 22,-90 34,-66! 46,-74! 60,-38 56,8 38,38!', { seed: 251011, gap: 27, len: 9, w: [3, 9], flow: (x, y) => [x, -60], bald: 0.35 });
    G.earNin = blot('-32,24! -44,-14 -36,-52 -12,-72 14,-70 26,-46! 40,-50! 42,-20 28,24!', soft); G.earNsh = merge(blot('30,-60! 12,-34 16,-6 -2,14 2,40! 70,40! 70,-60!', { rough: 0.9 }), feather('22,-52 12,-32 16,-6 0,12', { n: 8, len: [6, 18], w: 6, dir: Math.PI + 0.3 }));
    // the skull, and what the light does to it
    G.skull = coat('-196,264! -206,144 -182,56 -146,-14 -80,-64 10,-84 100,-86 182,-58 250,4 280,94 294,264!', { seed: 251020, gap: 36, len: 17, w: [4, 10], flow: lies, bald: 0.34 });
    G.blaze = coat('-28,-130! -24,-70 -2,2 32,-56 58,-130!', { seed: 251021, gap: 19, len: 11, flow: lies, bald: 0.1 });
    G.shade = coat('300,-130! 268,-70 214,-50 224,-30 184,-16 222,22 178,40 232,74 210,264! 520,264! 520,-130!', { seed: 251022, gap: 26, len: 24, flow: () => [-1, 0.25], bald: 0.05 });
    G.mask = coat('-32,4 14,16 46,52 92,72 124,100 110,264! -200,264! -190,130 -160,66 -112,50 -66,30', { seed: 251023, gap: 28, len: 14, flow: lies });
    G.furD = commas([].concat(clump(-122, -44, 20, 3.4, 4), clump(-56, -58, 18, 4.1, 4), clump(168, -40, 18, 5.6, 4), clump(196, 0, 16, 0.1, 4)), 251024);
    G.furP = commas([].concat(clump(-132, -32, 18, 3.4, 3), clump(-84, -50, 16, 3.9, 3), clump(92, -78, 14, 5, 3)), 251025);
    // under his chin it is night
    G.throat = coat('-96,276! -92,190 -70,122 -36,96 14,100 60,124 72,190 80,276!', { seed: 251026, gap: 24, len: 15, flow: () => [0, 1], bald: 0.1 });
    // cheeks. 0,0 is where they are sewn on
    G.farCheek = coat('10,-34 -40,-62 -104,-58 -150,-18 -166,48 -140,112 -80,138 -18,122 20,70 26,14', { seed: 251030, gap: 32, len: 13, w: [3.4, 9], flow: (x, y) => [x, y * 0.6 + 30] });
    G.nearCheek = coat('-18,-26 30,-72 104,-88 182,-54 218,14 204,88 142,128 62,122 0,84 -28,28', { seed: 251031, gap: 34, len: 14, w: [3.4, 11], flow: (x, y) => [x, y * 0.6 + 30] });
    G.cheekSh = coat('70,150! 124,104 172,70 196,6 186,-80! 300,-80! 300,150!', { seed: 251032, gap: 26, len: 24, flow: () => [-0.8, -0.6], bald: 0.05 });
    G.stretch = [all(['-30,-46,.6 -84,-34,3 -128,2,.6', '-120,104,.6 -76,122,3 -24,106,.6'], brush, { rough: 0.5 }), all(['30,-52,.6 96,-70,3.4 160,-38,.6', '176,-30,.6 200,14,3 190,60,.6', '20,92,.6 70,112,3 128,112,.6'], brush, { rough: 0.5 })];
    // the muzzle: one soft shape without an edge at the top, and a small nose. All of him is big except what he smells and holds with
    G.muzzle = blot('-44,-22 -58,-4 -56,20 -42,34 -18,34 0,24! 18,37 44,39 64,22 66,-6 50,-26 2,-32', { rough: 0.6 });
    G.lips = all(['-59,-2,.5 -58,18,3 -43,34,6.4 -20,35,6.4 0,24,5!', '0,24,5! 17,38,6.6 44,40,6.8 64,23,3.4 67,-4,.5', '0,8,3 -1,16,4.6 0,26,5'], brush, { rough: 0.4 });
    G.jaw = coat('-62,-10! -112,34 -134,92 -122,152 -78,196 0,212 78,196 122,152 134,92 112,34 62,-10! 0,-24', { seed: 251050, gap: 25, len: 15, w: [4, 8], shade: 1.57, flow: (x, y) => [x, y - 60], bald: 0.12, skip: (x, y) => y < 48 });
    G.gum = form('-50,-6 -96,34 -116,90 -106,146 -66,184 0,196 66,184 106,146 116,90 96,34 50,-6 0,-18', { w: [5, 7], rough: 0.8 }); G.gullet = blot('-42,8 -82,42 -99,92 -90,140 -56,170 0,179 56,170 90,140 99,92 82,42 42,8 0,-4', { rough: 1 });
    G.nose = form('-20,-8 -9,-14 8,-14 22,-7 16,6 2,15 -13,6', { w: [2.2, 5.4], rough: 0.5 }); G.noseSh = blot('5,-20! 11,-4 2,8 3,20! 30,20! 30,-20!', { rough: 0.6 });
    G.chin = form('-26,-22 -30,-4 -22,13 -4,20 14,17 27,4 26,-22', { w: [1.6, 6], shade: 1.5, rough: 0.6 });
    // what he has in there, pressed against the skin from inside
    const arms = '-46,-37 -37,-46 -24,-36 -9,-19 0,-15 9,-19 25,-36 38,-46 47,-36 37,-23 20,-8 16,0 20,9 38,25 47,38 37,47 23,38 8,20 0,16 -8,20 -24,37 -38,46 -47,36 -37,24 -19,8 -15,0 -20,-9 -36,-24';
    G.tentX = form(arms, { w: [0, 10], shade: 0.8, rough: 0.9, step: 3 }); G.bareX = coat('-40,-33 -33,-40 -20,-29 -5,-13 5,-14 21,-31 34,-40 41,-32 30,-18 14,-3 15,5 32,22 41,34 32,41 18,30 4,14 -5,14 -20,30 -33,40 -41,32 -30,19 -14,4 -15,-5 -31,-20', { seed: 251036, gap: 11, len: 5, bald: 0.1, flow: (x, y) => [-x, -y] });
    G.inkX = all(['-31,-31,7 -4,-3,10 31,32,7', '31,-31,7 3,-4,10 -32,31,7'], brush, { rough: 1.6 });
    G.hiX = all(['-39,-32,1 -34,-38,4 -24,-31,3 -10,-16,1', '22,-28,1 32,-37,3.6 38,-35,1', '-30,20,1 -38,31,3 -36,37,1', '-6,-5,.6 2,-7,3 9,-4,.6'], brush, { rough: 0.4 });
    G.tentO = form('0,-46 33,-33 46,0 33,33 0,46 -33,33 -46,0 -33,-33', { w: [0, 10], shade: 0.8, rough: 0.9, step: 3 }); G.bareO = coat('0,-39 28,-28 39,0 28,28 0,39 -28,28 -39,0 -28,-28', { seed: 251038, gap: 12, len: 6, bald: 0.1, flow: (x, y) => [-x, -y] });
    G.inkO = brush('10,-28,4 -18,-23,8 -29,2,9 -18,24,8 6,29,9 26,16,8 28,-8,9 15,-24,7 4,-28,4', { rough: 1.6 }); G.dimple = form('-14,-4 -4,-15 10,-12 15,2 6,14 -9,12', { w: [0, 6], shade: 0.8 + Math.PI, rough: 0.6 }); G.hiO = brush('-34,-10,1 -27,-27,4.6 -8,-36,1', { rough: 0.4 });
    G.parted = commas([].concat(...[[-60, -40, 3.9], [-34, -62, 4.4], [34, -62, 5.1], [62, -36, 5.8], [64, 36, 0.5], [36, 62, 1.1], [-36, 60, 2.1], [-62, 34, 2.6]].map(([x, y, q]) => clump(x, y, 13, q, 2.6, 2))), 251037);
    // his name was Bubbles
    G.tentF = form('-8,-29 18,-29 42,-14 52,2 40,18 16,30 -12,28 -28,16 -46,34 -58,28 -52,2 -60,-26 -48,-34 -28,-17', { w: [0, 10], shade: 0.8, rough: 0.9, step: 3 }); G.bareF = coat('-8,-23 16,-23 37,-10 46,2 35,14 14,24 -12,22 -27,10 -45,27 -51,22 -46,2 -53,-20 -46,-27 -27,-11', { seed: 251039, gap: 12, len: 5, bald: 0.1, flow: (x, y) => [-x, -y] });
    G.fish = blot('-6,-15 14,-16 31,-6 38,2 30,10 12,17 -10,14 -23,3! -41,19! -38,1 -44,-15! -23,-4!', { rough: 0.7, step: 3 }); G.fishLn = all(['10,-12,.6 4,0,3.4 9,12,.6', '-8,-6,.5 -13,0,2.6 -9,7,.5', '-30,-6,.5 -38,-10,2 -42,-12,.5', '-30,4,.5 -36,10,2 -40,15,.5'], brush, { rough: 0.3 }); G.hiF = all(['-6,-25,1 10,-27,4.4 28,-20,1', '-50,-29,.6 -45,-31,3 -36,-24,.6'], brush, { rough: 0.4 });
    // where it all began
    const bar = (g, q) => { line(g, q.map(([x, y]) => [x, y, 10]), C.ink); line(g, q.map(([x, y]) => [x, y, 4.6]), C.pale); };
    G.cage = bake((g) => {
      for (const x of [-50, -4, 22, 50]) bar(g, [[x, -8], [x, -38], [x * 0.74, -62], [x * 0.12, -76]]); bar(g, [[-27, -37], [-19, -60], [-3, -76]]);
      bar(g, [[-54, -38], [0, -35], [54, -38]]); g.lineWidth = 10; g.strokeStyle = C.ink; g.beginPath(); g.arc(0, -82, 7, 0, TAU); g.stroke(); g.lineWidth = 4.6; g.strokeStyle = C.pale; g.stroke();
      form('-66,-13! 66,-13! 59,14! -59,14!', { w: [3, 7], rough: 0.5, seed: 251040 }).draw(g, C.accent, C.ink); BT.Type.small(g, 'KEEP SHUT', 0, 1, 19, C.ink, 'center', 'Display');
    }, [-80, -102, 80, 28], { still: true, zoom: 1.7 });
    G.door = bake((g) => { for (const w of [10, 4.6]) { const c = w > 5 ? C.ink : C.pale; for (const q of [[[0, 0], [36, 4], [36, -34], [0, -36], [0, 0]], [[12, 0], [12, -36]], [[24, 2], [24, -35]]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); q.forEach((a) => g.lineTo(a[0], a[1])); g.stroke(); } } }, [-10, -46, 48, 14], { still: true, zoom: 1.7 });
    G.dusk = coat('-300,-150! -300,30 -214,40 -150,34 -108,64 -60,34 -24,16 16,34 60,40 98,68 150,44 230,50 330,40! 330,-150!', { seed: 251028, gap: 26, len: 20, flow: () => [0.1, 1], bald: 0 });
    // the others
    G.pup = [form('-19,6! -23,-3 -17,-13 -3,-17 11,-15 21,-8 27,-1 21,6!', { w: [2, 3.4], rough: 0.8, seed: 251061 }), blot('6,-14 5,-22 13,-24 17,-15', { seed: 251062 })];
    G.root = coat('-10,-34! 8,-30 14,-12 10,4 14,18 8,32 -10,36! -16,0', { seed: 251027, gap: 13, len: 15, flow: () => [1, 0], bald: 0 });
    // hands. There is not much to them
    G.palm = form('-17,-4 -11,-15 11,-15 17,-4 15,11 7,18 -7,18 -15,11', { w: [1.8, 4.6], rough: 0.4 });
  }

  /* ---------------------------------------------------------------- one frame of him, in numbers
     The arms are drawn after the page and have to agree with the head, so all of it is worked out once */
  const M = { seen: -9, x: 0, y: 0, go: 0, eat: -1, corner: false, ate: [], what: 'X', last: -9 };                   // what the small one is doing right now, for the big one to copy
  function live(t, s) {
    const was = G.now, load = s.load || 0; if (was && was.t === t && was.mood === s.mood && was.mt === s.moodT && was.e === s.enraged && was.load === load && was.hurt === s.hurt && was.lift === s.lift) return was;
    if (was && (t <= was.t || t - was.t > 0.35)) { for (const k in G.lag) G.lag[k].drop(); G.spin = t; }
    const dt = was ? clamp(t - was.t, 0, 0.1) : 0, jig = s.calm ? 0 : 1, e = s.enraged, blow = s.hurt * s.hurt, fed = M.eat >= 0 && t - M.seen < 0.2 && t >= M.seen, can = s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think', h = habit(t), mix = F.mix;
    let q = G.pose(s, t);
    const ease = (k, to, rate) => (G[k] = dt ? G[k] + clamp(to - G[k], -dt * rate, dt * rate) : to), free = smooth(0, 1, ease('free', s.mood === 'idle' && jig && !fed ? smooth(0, 0.3, s.moodT) * (1 - smooth(0.1, 0.35, load)) : 0, 9)), eager = smooth(0, 1, ease('eager', can ? 1 : 0, 11)), env = (u) => (u < 0 ? 0 : smooth(0, 0.07, u) * (1 - smooth(0.93, 1, u)));
    if (free > 0.01) {
      if (h.sniff > 0.01) q = mix(q, OVER.sniff(h, t), free * h.sniff); if (h.wash >= 0) q = mix(q, OVER.wash(h, t), free * env(h.wash)); if (h.out >= 0) q = mix(q, OVER.out(h, t), free * env(h.out));
      if (h.stop > 0.01) q = mix(q, { chew: 0, live: 0, twitch: 0 }, free * h.stop); if (h.shake > 0.01) q = mix(q, { puff: 0.8, turn: Math.sin(t * 58) * 0.07, happy: [1, 1], chew: 0, x: Math.sin(t * 58 + 1) * 5 }, free * h.shake);
    }
    if (eager > 0.01 && load > 0) { const g0 = smooth(0.08, 0.28, load) * (1 - smooth(0.4, 0.62, load)) * (t % 1.7 < 0.62 || !jig ? 1 : 0) * eager; G.gl += (g0 - G.gl) * (dt ? 1 - Math.exp(-dt * 26) : 1); const away = smooth(0.08, 0.24, load) * (1 - smooth(0.42, 0.62, load)) * eager; if (away > 0.01) q = mix(q, { lead: [0.02, -0.32, 0.9], happy: [0, 0] }, away * (1 - G.gl)); if (G.gl > 0.01) q = mix(q, { x: q.x - 9, y: q.y + 13, tall: -0.035, turn: q.turn - 0.05, live: 0, chew: 0, ear: [-0.2, -0.16], lid: [0.2, 0.16], lash: [[3, 0.15], [4, 0.15]], lead: [0, 0, 0], happy: [0, 0], wheel: 2, whisk: 0.8 }, G.gl); q = mix(q, OVER.load(load, t), smooth(0.36, 0.66, load) * eager); }
    if (fed) q = mix(q, OVER.stuff(M.eat, t), smooth(0, 0.08, M.eat) * (1 - smooth(0.9, 1, M.eat)));
    { const off = M.corner && t - M.seen < 0.2 && t >= M.seen ? 1 : 0; G.off = dt ? G.off + (off - G.off) * (1 - Math.exp(-dt * 13)) : off; if (G.off > 0.01) q = mix(q, { hold: Math.min(q.hold, 1 - G.off) }, 1); }       // his hand is not allowed to hide where he is
    if (M.go > 0 && t - M.seen < 0.2 && t >= M.seen && s.mood === 'idle') q = mix(q, { turn: q.turn + 0.05 * Math.sin(t * 27), y: q.y + 5 * Math.abs(Math.sin(t * 27)), chew: 0, live: 0 }, 1);       // whatever the small one does
    if (e > 0) q = mix(q, { size: q.size * 1.045, puff: Math.max(q.puff, 0.5), gape: Math.max(q.gape, q.cage > 0.5 || s.mood === 'crossed' ? 0 : 0.11 + 0.03 * Math.sin(t * 5)), wheel: q.wheel * 2.4, drool: Math.max(q.drool, 0.7), m: { open: q.m.open, smile: q.m.smile, teeth: q.m.teeth + 9 }, cheek: [q.cheek[0] * 1.05, q.cheek[1] * 1.06] }, e);
    const calmly = jig ? 1 : 0.35, still = 1 - free * h.stop, breath = Math.sin(t * 6.3) * still * calmly, lv = q.live * jig, chew = q.chew * (s.calm ? 0.5 : ease('munch', idleChew(s, h, q), 8)), ch = t * 25, look0 = G.look(s, t, HOME[0], HOME[1]);
    const f = { t, mood: s.mood, mt: s.moodT, e, load, hurt: s.hurt, lift: s.lift, q, h, breath, blow };
    f.x = HOME[0] + q.x + dart(t, 0.71, 11) * 5 * lv + noise1(t * 40, 6) * 13 * blow * jig; f.y = HOME[1] + q.y + dart(t, 0.93, 23) * 3.4 * lv + breath * 1.1 - 7 * blow; f.turn = q.turn + dart(t, 1.37, 31) * 0.022 * lv + s.beat * 0.01 * Math.sin(t * 6); f.size = q.size * (1 - blow * 0.03); f.tall = q.tall + breath * 0.0035 - blow * 0.05;
    const c = Math.cos(f.turn), z = Math.sin(f.turn); f.to = (x, y) => { const X = x * (1 - f.tall * 0.6) * f.size, Y = ((y - 204) * (1 + f.tall) + 204) * f.size; return { x: f.x + X * c - Y * z, y: f.y + X * z + Y * c }; };
    // what hangs on him
    const L2 = G.lag, sway = f.x + f.turn * 150; f.jig = [clamp(L2.cx(t, sway) - sway, -30, 30) * jig, clamp(L2.cy(t, f.y - f.tall * 160) - f.y + f.tall * 160, -30, 34) * jig]; f.wall = f.x - HOME[0];
    f.hat = [clamp(L2.hat(t, sway) - sway, -26, 26) * jig * 0.7, Math.min(0, clamp(L2.hatY(t, f.y) - f.y, -30, 20)) * jig]; f.door = L2.door(t, (f.hat[0] * 0.03 + q.hat[2]) * 1.4) + Math.sin(t * 1.7) * 0.05 * calmly; const flick = (sd) => { const u = (t * 0.41 + sd) % 1; return u < 0.05 && jig ? Math.sin(u / 0.05 * Math.PI) * 0.22 : 0; }; f.ear = [q.ear[0] + flick(0.2) + f.jig[0] * 0.004, q.ear[1] + flick(0.71) - f.jig[0] * 0.004 + s.beat * 0.05];
    f.jaw = [Math.sin(ch) * 6 * chew, Math.abs(Math.cos(ch * 0.5)) * 5 * chew]; f.chew = chew * Math.sin(ch);
    // eyes
    const lead = q.lead, track1 = M.go > 0 && t - M.seen < 0.2 && t >= M.seen && s.mood !== 'hurt' ? { x: clamp((M.x - f.x) / 260, -1, 1), y: clamp((M.y - f.y) / 260, -1, 1) } : null, lk = track1 || { x: lerp(look0.x, lead[0], lead[2]), y: lerp(look0.y, lead[1], lead[2]) }; f.look = lk; const cr = s.mood === 'crossed' && s.cross > 0 && s.cross < 1 ? s.cross : -1; if (cr >= 0) { lk.x = lerp(-1.1, 1.1, cr); lk.y = lerp(-1, 1, cr); q.cross = 0; } f.eyes = [{ x: lerp(lk.x, 1.15, q.cross), y: lerp(lk.y, 0.75, q.cross) }, { x: lerp(lk.x, -1.2, q.cross), y: lerp(lk.y, 0.7, q.cross) }];
    f.blink = free * (h.out >= 0 ? 1 : 0) > 0.4 || q.white > 0.6 || q.gape > 0.2 || s.mood === 'windup' || s.mood === 'attack' ? 0 : Math.max(F.blink(t, 3.7), (s.mood === 'idle' || s.mood === 'think') && s.moodT < 0.15 ? Math.sin(s.moodT / 0.15 * Math.PI) : 0); G.spin += dt * q.wheel * 1.15; if (!dt) G.spin = t * 1.1; f.spin = G.spin; f.legs = G.spin * 1.5;
    const tw = q.twitch * jig * (t % 0.9 < 0.5 ? 1 : 0.15) * still; f.sniff = [Math.sin(t * 31) * 0.8 * tw, -Math.abs(Math.sin(t * 24)) * 2.1 * tw, 0.03 * Math.sin(t * 24) * tw]; f.peek = F.beat(t, 9.7, 2.6, 0.1, 0.08, 4);
    return (G.now = f);
  }
  const idleChew = (s, h, q) => (s.mood === 'idle' ? Math.max(h.chew, q.chew > 1 ? 1 : 0) : 1);

  /* ---------------------------------------------------------------- parts */
  /* a wet black eye. e: x y r, sq how narrow it is from here, d -1 the far one 1 the near one, look, lid bot happy wince white, lash [up, ang], spin and legs of whoever is in there, lit: the light is on, dark: his face is in the shadow
     The lids are two lines that sweep over the ball: the upper one carries the heavy lash and comes down, the lower one is his cheek and comes up */
  function eye(g, e) {
    const { x, y, sq, d } = e, r = e.r, rx = r * sq, night = e.lit || e.dark, skin = night ? C.ink : C.deep, edge = night ? C.deep : C.ink, wire = e.lit ? C.ink : C.deep, u8 = [-1, -0.82, -0.5, 0, 0.5, 0.82, 1], bow = (u) => Math.sqrt(Math.max(0, 1 - u * u));
    if (e.wince > 0.5) { dot(g, x, y, rx + 3, r + 1, skin); const k = d; line(g, [[x + k * rx * 0.9, y - r * 0.62, 2], [x - k * rx * 0.1, y - r * 0.12, 10], [x - k * rx * 0.72, y + r * 0.1, 12, 1], [x - k * rx * 0.1, y + r * 0.26, 10], [x + k * rx * 0.86, y + r * 0.66, 2]], edge); line(g, [[x - k * rx * 0.9, y - r * 0.4, 0.8], [x - k * rx * 1.12, y, 4], [x - k * rx * 0.94, y + r * 0.44, 0.8]], edge); return; }
    const w = clamp(e.white, 0, 1.2), R1 = r * (1 + 0.1 * w), k = 1 - 0.34 * w, lx = e.look.x, ly = e.look.y, ix = x + lx * rx * 0.3, iy = y + ly * r * 0.26 + r * 0.06, q = r * 0.6 * k, lid = clamp(e.lid), up = clamp(e.bot), joy = clamp(e.happy), arch = (u) => y - bow(u) * r * 0.34 + r * 0.1, an = e.lash[1] * r * 0.8, tilt = (u) => (u * -d > 0 ? an : -an * 0.5) * Math.abs(u);
    const top = (u) => lerp(lerp(y - bow(u) * R1, y + bow(u) * r * 0.42, lid) + tilt(u) * (0.5 + 0.5 * lid), arch(u), joy), low = (u) => lerp(lerp(y + bow(u) * R1, y - bow(u) * r * 0.34, up), arch(u), joy), shut = top(0) >= low(0) - r * 0.1;
    dot(g, x, y, R1 * sq + 6, R1 + 6, C.ink);
    if (!shut) {
      g.save(); g.beginPath(); g.ellipse(x, y, R1 * sq, R1, 0, 0, TAU); g.clip();
      if (w > 0.02) { g.fillStyle = C.pale; g.fillRect(x - R1, y - R1, R1 * 2, R1 * 2); } if (w > 0.02 || e.lit) { const z = w > 0.02 ? k : 1, X = x + clamp(lx, -1, 1) * (R1 - r * k) * sq * 0.92 * (w > 0.02 ? 1 : 0), Y = y + clamp(ly, -1, 1) * (R1 - r * k) * 0.8 * (w > 0.02 ? 1 : 0); if (w > 0.02) dot(g, X, Y, rx * z + (e.lit ? 4 : 0), r * z + (e.lit ? 4 : 0), C.ink); if (e.lit) dot(g, X, Y, rx * z - 1, r * z - 1, C.accent); }
      if (w < 0.3) line(g, [[x - rx * 0.86, y + r * 0.34, 0.6], [x - rx * 0.16, y + r * 0.9, r * 0.12], [x + rx * 0.84, y + r * 0.36, 0.6]], e.lit ? C.hot : C.pale);       // wet
      // a wheel, and it never stops
      g.strokeStyle = wire; g.lineWidth = r * (e.lit ? 0.1 : 0.075); g.beginPath(); g.ellipse(ix, iy, q * sq, q, 0, 0, TAU); g.stroke(); g.lineWidth = r * (e.lit ? 0.07 : 0.05); g.beginPath(); for (let i = 0; i < 8; i++) { const a = e.spin + i / 8 * TAU; g.moveTo(ix + Math.cos(a) * q * 0.14 * sq, iy + Math.sin(a) * q * 0.14); g.lineTo(ix + Math.cos(a) * q * sq, iy + Math.sin(a) * q); } g.stroke();
      if (e.tumble > 0.5) at(g, ix, iy, e.spin, 1, () => runner(g, 0, q * 0.93, r * 0.6 * k, sq, 0.3, e.lit ? C.ink : C.accent)); else runner(g, ix, iy + q * 0.93, r * 0.62 * k, sq, e.legs, e.lit ? C.ink : C.accent);
      dot(g, x - rx * 0.4, y - r * 0.46, rx * 0.27 * (1 - w * 0.4), r * 0.22 * (1 - w * 0.4), C.pale, -0.5); dot(g, x + rx * 0.5, y - r * 0.22, r * 0.085, r * 0.085, C.pale); g.restore();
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
  /* four drawings of somebody running, feet at x, y */
  function runner(g, x, y, h, sq, k, color) {
    const u = k * TAU, c = Math.cos(u), s = Math.sin(u), w = h * 0.11, X = (v) => x + v * h * sq, Y = (v) => y - v * h; const limb = (q) => { g.moveTo(X(q[0][0]), Y(q[0][1])); for (let i = 1; i < q.length; i++) g.lineTo(X(q[i][0]), Y(q[i][1])); };
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); limb([[0.02, 0.42], [0.1, 0.72]]);
    for (const d of [1, -1]) { limb([[0.02, 0.42], [0.14 * d * c + 0.08, 0.22 + 0.05 * d * s], [0.26 * d * c - 0.04, 0.02 + Math.max(0, d * s) * 0.16]]); limb([[0.09, 0.68], [0.09 - 0.14 * d * c, 0.54], [0.2 - 0.2 * d * c, 0.56 + 0.06 * d * c]]); } g.stroke();
    dot(g, X(0.14), Y(0.88), h * 0.13 * sq, h * 0.13, color);
  }
  /* nose, lips, teeth. Local: 0,0 is the tip of the nose */
  function muzzle(g, t, q, f) {
    const m = q.m, jx = f.jaw[0], jy = f.jaw[1] + m.open, up = m.smile * 9;
    if (q.scrap > 0.03) at(g, 4 + jx, 40, 0.16 + jx * 0.03, 1, () => {                                // it was the corner with your name on it
      const h = 74 * q.scrap, w = 40, q2 = [[-w * 0.5, -6], [w * 0.62, -6], [w * 0.78, h * 0.3], [w * 0.5, h * 0.52], [w * 0.7, h * 0.74], [w * 0.3, h * 0.86], [w * 0.1, h], [-w * 0.2, h * 0.8], [-w * 0.46, h * 0.88], [-w * 0.6, h * 0.5], [-w * 0.42, h * 0.3]], path = () => { g.beginPath(); for (const [x, y] of q2) g.lineTo(x, y); g.closePath(); };
      path(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = '#f7f1e3'; g.fill(); g.save(); path(); g.clip(); g.fillStyle = C.deep; for (let y = h - 14; y > -6; y -= 14) g.fillRect(-w, y, w * 2, 1.8); g.fillStyle = C.ink; g.fillRect(-w * 0.34, h * 0.42 - 6, 3.6, 12); g.fillRect(-w * 0.34, h * 0.42 - 1.6, 12, 3.6); g.restore();
    });
    if (q.gape < 0.2) {
      at(g, 2 + jx, 50 + jy + q.gape * 60, jx * 0.012, 1, () => G.chin.draw(g, C.pale, C.ink)); const op = m.open + q.gape * 60; if (op > 1) { g.fillStyle = C.ink; g.beginPath(); g.ellipse(2 + jx * 0.6, 40 + op * 0.4, 19, 7 + op * 0.62, 0, 0, TAU); g.fill(); }
      incisors(g, -11.5, 26, 11.5, m.teeth, 0); incisors(g, 1.5, 26, 11.5, m.teeth - 3, 0);        // they never stop growing, that is why he has to chew
    }
    const curl = (x, y, o) => { const a = Math.abs(x); o[0] = x * (1 + q.gape * 0.16); o[1] = y - (up + q.gape * 16) * smooth(16, 56, a) * smooth(0, 20, y); };
    G.muzzle.fill(g, C.pale, curl); G.lips.fill(g, C.ink, curl);
    for (const [x, y, r] of [[-30, 14, 2.4], [-44, 8, 2.2], [-40, 22, 2], [30, 14, 2.6], [46, 8, 2.4], [44, 24, 2.2]]) dot(g, x, y - q.gape * 5, r, r, C.ink);
    if (M.ate.length && t >= M.seen && t - M.seen < 0.3) for (const [i, x, y, r] of [[0, -31, 33, 4], [1, 34, 37, 4.6], [2, -22, 39, 2.6], [3, 45, 33, 2.4], [4, 24, 43, 2.2]]) { const c = M.ate[M.ate.length - 1 - i % M.ate.length]; if (i < 1 + M.ate.length) dot(g, x, y - q.gape * 10, r, r * 1.25, c === 'O' ? RED : BLUE); }       // ink. It does not come off
    at(g, f.sniff[0], f.sniff[1] - q.gape * 4, 0, 1 + f.sniff[2], () => { G.nose.draw(g, C.hot, C.ink); G.nose.within(g, () => G.noseSh.fill(g, C.ink)); dot(g, -8, -8, 4.4, 2.6, C.pale, -0.3); });
  }
  /* one long yellow tooth, hanging from x, y. up 1: it stands instead */
  function incisors(g, x, y, w, l, bend, up = 0) {
    const s = up ? -1 : 1, path = (e) => { g.beginPath(); g.moveTo(x - e, y); g.lineTo(x + w + e, y); g.quadraticCurveTo(x + w + bend * 0.4 + e, y + s * l * 0.5, x + w - 0.6 + bend + e * 0.8, y + s * (l - 1 + e * 0.6)); g.quadraticCurveTo(x + w / 2 + bend, y + s * (l + w * 0.3 + e * 1.2), x + 0.6 + bend - e * 0.8, y + s * (l - 1 + e * 0.6)); g.quadraticCurveTo(x + bend * 0.4 - e, y + s * l * 0.5, x - e, y); g.closePath(); };
    path(3.2); g.fillStyle = C.ink; g.fill(); path(0); g.fillStyle = C.accent; g.fill(); line(g, [[x + w * 0.27, y + s * l * 0.18, 1], [x + w * 0.27 + bend * 0.5, y + s * l * 0.55, w * 0.2], [x + w * 0.27 + bend * 0.9, y + s * l * 0.88, 0.6]], C.pale);
  }
  /* the other mouth. k 0.2 .. 1.1. Local space of the muzzle, which has gone up with it. 0,0 of the shapes is where his lip parts */
  function maw(g, t, k, q, e) {
    const sx = lerp(0.24, 1, k), sy = lerp(0.1, 1, k), cx = 2, y0 = 30 - 6 * k, H = 190 * sy, W = 104 * sx, wm = (x, y, o) => { o[0] = cx + x * sx + Math.sin(y * 0.05 + t * 3) * 1.4 * k; o[1] = y0 + y * sy; };
    G.jaw.draw(g, C.pale, C.ink, 1 + q.puff * 0.4, wm); G.gum.draw(g, C.hot, C.ink, wm); G.gullet.fill(g, C.ink, wm);                       // and then it is dark for a long way
    g.save(); G.gum.inn.clip(g, wm);
    for (let i = 0; i < 4; i++) { const y = y0 + (20 + i * 15) * sy, w = W * (0.5 + i * 0.07); line(g, [[cx - w, y + 12 * k, 0.8], [cx, y, (6.4 - i) * k], [cx + w, y + 12 * k, 0.8]], C.hot); }
    if (k > 0.7) [[-56, 0.46, 7.4], [54, 0.52, 6], [-46, 0.66, 4.4]].forEach(([x, v, r], i) => { const b = (t * 0.7 + i * 0.41) % 1 < 0.07 ? 0.1 : 1, y = y0 + H * v; for (const d of [-1, 1]) { dot(g, cx + x + d * r * 1.25, y, r, r * b, C.pale); dot(g, cx + x + d * r * 1.25 + Math.sin(t * 2 + i) * r * 0.3, y + r * 0.2, r * 0.42, r * 0.5 * b, C.ink); } });       // nobody down there knows how long it has been
    const ty = y0 + H, lick = Math.sin(t * 7) * 6 * k; g.fillStyle = C.ink; g.beginPath(); g.moveTo(cx - W * 0.66, ty + 20); g.bezierCurveTo(cx - W * 0.74, ty - H * 0.3 - 4, cx - W * 0.3, ty - H * 0.46 + lick - 5, cx + lick, ty - H * 0.42 + lick - 5); g.bezierCurveTo(cx + W * 0.5, ty - H * 0.38 + lick - 4, cx + W * 0.76, ty - H * 0.2, cx + W * 0.68, ty + 20); g.fill();
    g.fillStyle = C.hot; g.beginPath(); g.moveTo(cx - W * 0.6, ty + 20); g.bezierCurveTo(cx - W * 0.68, ty - H * 0.28, cx - W * 0.28, ty - H * 0.42 + lick, cx + lick, ty - H * 0.38 + lick); g.bezierCurveTo(cx + W * 0.46, ty - H * 0.35 + lick, cx + W * 0.7, ty - H * 0.18, cx + W * 0.62, ty + 20); g.fill(); line(g, [[cx + lick * 0.6, ty - H * 0.33 + lick, 1], [cx + 2, ty - H * 0.16, 6 * k], [cx, ty + 6, 3]], C.ink); line(g, [[cx - W * 0.44, ty - H * 0.13, 0.8], [cx - W * 0.32, ty - H * 0.27 + lick * 0.6, 6 * k], [cx - W * 0.1, ty - H * 0.34 + lick, 0.8]], C.pale);
    if (q.drool > 0.2 && k > 0.4) { drip(g, t, cx - W * 0.6, y0 + H * 0.2, H * 0.34, 0.1); drip(g, t, cx + W * 0.66, y0 + H * 0.24, H * 0.24, 0.6); }
    g.restore();
    const lt = q.m.teeth, a = lerp(lt * 0.8, 92, k), b = lerp(6, 74, k); for (const d of [0, 1]) incisors(g, cx + (d ? 2 : -14 - 5 * k), y0 + H + 4, 12 + 5 * k, b, d ? 5 * k : -5 * k, 1);
    for (const d of [0, 1]) incisors(g, cx + (d ? 1.5 : -13 - 11 * k), y0 - 6, 11.5 + 11 * k, a, d ? 9 * k : -7 * k);
  }
  /* spit: it hangs, it stretches, it lets go */
  function drip(g, t, x, y, l, off) {
    const u = (t * 0.42 + off) % 1, s = l * (0.35 + 0.65 * smooth(0, 0.7, u)), go = u > 0.74 ? Math.pow((u - 0.74) / 0.26, 2) : 0, r = 4.4 * smooth(0, 0.4, u) + 1.4; for (const [e, c] of [[2.2, C.ink], [0, C.pale]]) { if (go < 0.4) line(g, [[x, y - 3, 7 + e * 2], [x + 0.6, y + s * 0.4 * (1 - go), 2.4 + e * 2], [x, y + s * (1 - go) - r, 1.6 + e * 2]], c); dot(g, x, y + s + go * 150, r + e, r * 1.2 + e, c); }
  }
  function whiskers(g, t, q, f) {
    const k = q.whisk; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) {
      const tr = Math.sin(t * 21 + i * 1.9 + d) * (0.8 + 2 * Math.abs(k)) + f.chew * 3 * d, x = d * (34 + (i % 2) * 11), y = 8 + i * 4.6 - q.gape * 8, l = (d < 0 ? 92 : 112) - Math.abs(i - 1.4) * 14, a = (i - 1.6) * 0.2 - k * 0.42; line(g, [[x, y, 3.4], [x + d * l * 0.5 * Math.cos(a) - f.jig[0] * 0.2, y + l * 0.5 * Math.sin(a) - 9 + tr * 0.4, 2.6], [x + d * l * Math.cos(a * 1.1) - f.jig[0] * 0.8, y + l * Math.sin(a * 1.1) + 4 + tr, 0.6]], C.ink);
    }
  }
  /* an X of yours, an O, or Bubbles. It would like to come out. The coat parts over it, and the skin is so thin there that you can read it */
  function swallowed(g, t, x, y, k, rot, what, fright = 0) {
    at(g, x, y, rot, k, () => {
      if (what === 'fish') {
        const tail = (px, py, o) => { const v = clamp((-14 - px) / 40); o[0] = px; o[1] = py + Math.sin(t * (5.3 + fright * 14)) * 9 * v; }, gulp = Math.max(0, Math.sin(t * (2.6 + fright * 8))) * 3;
        { const u = (t % 41) / 0.4, d = (Math.floor(t / 41) % 2 ? -1 : 1) * (u < 1 ? -Math.cos(u * Math.PI) : 1); g.scale(Math.abs(d) < 0.14 ? 0.14 : d, 1); }      // Bubbles is all right. There is room to turn round
        G.tentF.draw(g, C.pale, C.ink, tail); G.bareF.fill(g, C.hot, 1, tail); G.fish.fill(g, C.deep, tail); G.fishLn.fill(g, C.ink, tail); dot(g, 35, 3, 3 + gulp * 0.4, 1.6 + gulp, C.ink); G.hiF.fill(g, C.pale, tail);
        const b = t % 3.4 < 0.12 && !fright ? 0.15 : 1, r = 1 + fright * 0.35; dot(g, 21, -5, 7.4 * r, 7.4 * b * r, C.ink); dot(g, 21, -5, 5.4 * r, 5.4 * b * r, C.pale); dot(g, 22.6 + Math.sin(t * 0.9) * 1.6, -4.4, 2.6 - fright, (2.6 - fright) * b, C.ink); return;
      }
      if (what === 'O') { G.tentO.draw(g, C.pale, C.ink); G.bareO.fill(g, C.hot); G.inkO.fill(g, RED); G.dimple.draw(g, C.pale, C.ink); G.hiO.fill(g, C.pale); return; }
      G.tentX.draw(g, C.pale, C.ink); G.bareX.fill(g, C.hot); G.inkX.fill(g, BLUE); G.hiX.fill(g, C.pale); G.parted.fill(g, C.ink);
    });
  }
  /* one cheek and what is in it. i 0 the far one, 1 the near one */
  const SEWN = [[-92, 92], [58, 118]], KEPT = [[-50, 26], [88, 18]];
  function cheek(g, t, i, f, e) {
    const q = f.q, k = q.cheek[i] * (1 + 0.012 * f.breath) + (t - M.seen < 0.3 && t >= M.seen ? 0.014 * M.ate.length : 0), near = i === 1, jx = f.jig[0] * (near ? 1 : 0.8) + (near ? 1 : -1) * f.chew * 3.4 + (near ? 26 : -26) * Math.max(0, q.gape - 0.2), jy = f.jig[1] + (near ? 1 : -1) * f.chew * 2.6 + 6 * Math.max(0, q.gape - 0.2), sag = Math.max(0, 0.95 - k) * 120, [bx, by] = KEPT[i], push = near ? q.push : 0, wild = push > 0 ? 1 : 0.2;
    const warp = (x, y, o) => { const d = clamp(Math.hypot(x, y) / 170), u = x - bx, v = y - by, b = push * 26 * Math.exp(-(u * u + v * v) / 5200); o[0] = x * (1 + (k - 1) * 1.1) + jx * d + b * (0.5 + u * 0.016); o[1] = y * (1 + (k - 1) * 0.9) + jy * d + sag * d * d - b * (0.8 - v * 0.016); }, c = [0, 0];
    const pulled = e > (near ? 0.62 : 0.5), skin = pulled ? C.hot : C.pale; g.save(); g.translate(...SEWN[i]);
    const body = near ? G.nearCheek : G.farCheek; body.draw(g, skin, C.ink, 1 + q.puff * 0.7, warp); body.within(g, () => { if (near) G.cheekSh.fill(g, C.ink, 1, warp); if (pulled) G.stretch[i].fill(g, C.ink, warp); }, 1 + q.puff * 0.7, warp);
    warp(bx, by, c); const wob = near ? Math.sin(t * 1.3) * 0.05 + push * 0.24 * Math.sin(t * 11) : Math.sin(t * 0.9) * 0.05; if (q.kept > 0.5) { swallowed(g, t, c[0], c[1], (near ? 1.02 : 0.9) * lerp(0.7, 1, smooth(0.68, 0.96, k)) * (1 + 0.2 * push) * (1 + 0.04 * f.chew * wild), (near ? 0.24 : 0.3) + wob, near ? 'X' : 'fish', near ? 0 : Math.max(e, q.white > 0.5 ? 1 : 0));       // and what he had today: the last one up here, the one before that on the far side
      const had = M.ate.length && t >= M.seen && t - M.seen < 0.3 ? M.ate[M.ate.length - (near ? 1 : 2)] : null, what = had || (e > 0.7 ? (near ? 'O' : 'X') : null); if (what && k > 0.8) { warp(near ? 166 : -112, near ? -18 : 66, c); swallowed(g, t, c[0], c[1], 0.6 * (near && had ? outBack(clamp((t - M.last) / 0.24)) : 1) + 0.01, near ? -0.3 + Math.sin(t * 1.7) * 0.06 : 0.5, what); }
    }
    g.restore();
  }
  /* a little pink hand with four fingers. x, y is the wrist, fingers point along rot (0 is up). spread 0..1.4, curl 0 straight .. 1 fist, tap(i) lifts one, prop(g) lies in the grip, back: we see the back of it */
  function paw(g, x, y, rot, k, o = {}) {
    const sp = o.spread === undefined ? 0.7 : o.spread, cu = o.curl || 0, finger = (i) => { const u = i - 1.5, a = u * 0.34 * sp + (o.lean || 0), l = (i === 0 || i === 3 ? 18 : 23) * (1 - cu * 0.55), up = o.tap ? o.tap(i) * 6 : 0, bx = u * 7.8, by = -13 + Math.abs(u) * 3.6 + up, tx = bx + Math.sin(a) * l, ty = by - Math.cos(a) * l; tube(g, [[bx, by + 6, 9.6], [lerp(bx, tx, 0.5), lerp(by, ty, 0.5), 9.4], [tx, ty, 8]], C.hot, { w: [1.8, 4.4], ink: C.ink, blunt: 1.15, step: 4 }); line(g, [[tx + Math.sin(a) * 2, ty - Math.cos(a) * 2, 4.4], [tx + Math.sin(a) * 11, ty - Math.cos(a) * 11, 0.8]], C.ink); if (o.back) line(g, [[lerp(bx, tx, 0.5) - 3, lerp(by, ty, 0.5) + 1, 0.5], [lerp(bx, tx, 0.5), lerp(by, ty, 0.5) + 2.6, 1.6], [lerp(bx, tx, 0.5) + 3, lerp(by, ty, 0.5) + 1, 0.5]], C.ink); };
    const palm = () => at(g, 0, -4, 0, 0.92, () => { G.palm.draw(g, C.hot, C.ink); if (o.back) { for (const q of [-7, 0, 7]) line(g, [[q * 0.7, 4, 0.6], [q, -8, 2.2], [q * 1.1, -13, 0.6]], C.ink); } else { dot(g, 0, 6, 5.4, 4, C.pale); for (const q of [-8, 0, 8]) dot(g, q, -5 + Math.abs(q) * 0.24, 2.7, 3, C.pale); } });
    at(g, x, y, rot, k, () => { if (o.prop) { palm(); o.prop(g); for (const i of [0, 3, 1, 2]) finger(i); return; } for (const i of [0, 3, 1, 2]) finger(i); palm(); });
  }
  /* a short sleeve of fur, root to wrist. It comes out of the dark under his chin. fur: the color of it */
  /* an arm that lies straight across the light would be dark on one side at the elbow and on the other at the wrist. who: 0 the far one, 1 the near one. It keeps the side it had until there is a reason */
  const LEE = [1, 1], lee = (N, who) => { let d = 0; for (const n of N) d += n[0] + n[1]; d /= N.length; if (Math.abs(d) > 0.2) LEE[who] = d > 0 ? 1 : -1; const k = LEE[who]; return N.map((n) => [n[0] * k + 0.3, n[1] * k + 0.3]); };
  function sleeve(g, q, fur = C.deep, edge = C.ink, root = 1, who = 1) {
    const n = q.length, e = q[n - 1], d = q[n - 2], a = Math.atan2(e[1] - d[1], e[0] - d[0]), r0 = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]);
    tube(g, q, fur, { w: [2.6, 7], ink: edge, blunt: 0.5, inside: (c, S, N) => F.combed(c, S, lee(N, who), 0.12, C.ink, 5) });
    at(g, q[0][0], q[0][1], r0, q[0][2] / 58 * root, () => G.root.fill(g, C.ink));
    at(g, e[0], e[1], a, 1, () => { const r = e[2] * 0.56; for (const [k, col] of [[3, C.ink], [0, C.pale]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-10 - k, -r - k); for (let i = 0; i <= 4; i++) { const y = lerp(-r, r, i / 4), y2 = lerp(-r, r, (i + 0.5) / 4); g.lineTo(3 + k, y); if (i < 4) g.lineTo(13 + k * 1.6 - Math.abs(i - 1.5) * 2, y2 + 2); } g.lineTo(-10 - k, r + k); g.quadraticCurveTo(-2 - k, 0, -10 - k, -r - k); g.fill(); } });
  }
  /* on the way from one pose to the next a shoulder can pass right behind its own hand. Then it goes round above it: a paw without an arm belongs to nobody */
  const above = (rx, ry, wx, wy) => ry - Math.max(0, 84 - Math.hypot(wx - rx, wy - ry)) * (1 - smooth(-10, 24, ry - wy));
  /* wrist and elbow of an arm that is a little too short for everything */
  const reach = (x0, y0, x, y, rot, bend) => { const wx = x - Math.sin(rot) * 8, wy = y + Math.cos(rot) * 8, mx = lerp(x0, wx, 0.55), my = lerp(y0, wy, 0.5), dx = wx - x0, dy = wy - y0, l = Math.hypot(dx, dy) || 1; return [[x0, y0, 40], [mx - dy / l * bend, my + dx / l * bend, 41], [wx, wy, 32]]; };
  /* the end of the pencil is at x1, y1, his teeth are at x0, y0. It was yours */
  function pencil(g, x0, y0, x1, y1) {
    const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); at(g, x0, y0, a, 1, () => {
      const box = (x, w, h, c) => { g.fillStyle = c; g.fillRect(x, -h / 2, Math.max(0, w), h); }, bite = Math.min(8, l * 0.4); box(-2, l + 3, 20, C.ink); box(bite, l - bite, 13.4, C.accent); g.fillStyle = C.accent; g.beginPath(); g.moveTo(bite, -6.7); g.lineTo(2, -5); g.lineTo(6, -1.4); g.lineTo(0, 1); g.lineTo(5, 4); g.lineTo(3, 6.7); g.lineTo(bite, 6.7); g.fill(); box(bite, l - bite - 14, 3.4, C.deep);
      if (l > 26) { box(l - 24, 9, 13.4, C.pale); box(l - 21, 2.4, 13.4, C.ink); box(l - 15, 14, 13.4, C.hot); box(l - 16, 2.4, 15, C.ink); }
    });
  }
  function drops(g, t, k, x, y) { if (k < 0.15) return; for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, u = (t * 1.35 + i * 0.17) % 1; F.drop(g, d * (x + u * 64) + (d > 0 ? 40 : -20), y + i * 5 - 40 * Math.sin(u * 2) + u * u * 120, 9 * k * (1 - u * 0.5), d > 0 ? 0.9 : 2.24, C.pale, C.ink); } }
  /* Bubbles goes home by air */
  function flight(g, t, u) { const k = clamp(u / 0.62); if (k <= 0 || k >= 1) return; const x = lerp(-60, -319, k), y = lerp(-110, -152, k) - Math.sin(k * Math.PI) * 190, wag = (px, py, o) => { o[0] = px; o[1] = py + Math.sin(t * 40) * 9 * clamp((-10 - px) / 40); }; at(g, x, y, -k * 5.4 + 0.6, 1.1, () => { for (const [q, c] of [[1.16, C.ink], [1, C.deep]]) { g.save(); g.scale(q, q * (q > 1 ? 1.1 : 1)); G.fish.fill(g, c, wag); g.restore(); } G.fishLn.fill(g, C.ink, wag); dot(g, 21, -5, 8, 8, C.ink); dot(g, 21, -5, 6, 6, C.pale); dot(g, 22, -5, 2, 2, C.ink); }); }
  /* what leaves him, u seconds ago, from a point in head space */
  const LOOT = [['seed', 0.2, 1], ['X', -0.5, 1.15], ['seed', -1, 0.9], ['pen', 0.1, 1.2], ['seed', -0.2, 1.3], ['O', 0.6, 1.05], ['seed', 0.8, 0.8], ['clip', -0.8, 1.2], ['seed', -1.3, 1.1], ['X', 0.9, 0.95], ['seed', 0.5, 1.4], ['seed', -0.6, 0.7]];
  function spill(g, u, k, x0, y0, up) {
    LOOT.forEach(([what, a, v], i) => {
      const s = u - i * 0.014; if (s < 0 || (k < 0.5 && i % 2)) return; const an = -Math.PI / 2 + a * 1.05 + up, sp = (430 + 170 * v) * (0.55 + 0.45 * k), x = x0 + Math.cos(an) * sp * s, y = y0 + Math.sin(an) * sp * s + 900 * s * s, r = s * (9 + v * 5) * (i % 2 ? 1 : -1); if (y > 300 || s > 1.2) return;
      at(g, x, y, r, what === 'seed' ? 1.1 : 0.78, () => {
        if (what === 'seed') { dot(g, 0, 0, 8.4, 12.4, C.ink); g.fillStyle = C.pale; g.beginPath(); g.moveTo(-1, -9); g.quadraticCurveTo(-8, 4, 0, 9.4); g.quadraticCurveTo(-3, 0, -1, -9); g.fill(); g.beginPath(); g.moveTo(2, -9); g.quadraticCurveTo(8.6, 3, 3, 9); g.quadraticCurveTo(4.6, 0, 2, -9); g.fill(); }
        else if (what === 'pen') pencil(g, -34, 0, 34, 0); else if (what === 'clip') { g.lineWidth = 9; g.strokeStyle = C.ink; g.lineJoin = 'round'; const p = () => { g.beginPath(); g.moveTo(-8, 16); g.lineTo(-8, -16); g.quadraticCurveTo(0, -26, 8, -16); g.lineTo(8, 20); g.quadraticCurveTo(2, 27, -3, 20); g.lineTo(-3, -10); g.stroke(); }; p(); g.lineWidth = 3.8; g.strokeStyle = C.pale; p(); }
        else if (what === 'O') { g.lineWidth = 22; g.strokeStyle = C.ink; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.stroke(); g.lineWidth = 12; g.strokeStyle = RED; g.stroke(); }
        else for (const [w, c] of [[22, C.ink], [12, BLUE]]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24, -24); g.lineTo(24, 24); g.moveTo(24, -24); g.lineTo(-24, 24); g.stroke(); }
      });
    });
  }
  /* the cage, wherever it is: on his head, or between him and you. When he gets worse it turns out that it was let */
  function cage(g, t, f, e) {
    const q = f.q, k = q.cage, on = (a, b) => lerp(a, b, k); at(g, on(46 + q.hat[0] + f.hat[0], -16), on(-73 + q.hat[1] + f.hat[1], 128) - Math.sin(k * Math.PI) * 40, on(-0.1 + q.hat[2] + f.hat[0] * 0.012, 0.03 + Math.sin(t * 53) * 0.006), on(0.95, 1.86), () => {
      if (e > 0.5) tenant(g, t, outBack(clamp((e - 0.5) / 0.4)), f); G.cage.draw(g); door(g, q.door, -0.92 + 0.12 * Math.sin(f.door * 3), 0.24 + f.door * 0.5);
    });
  }
  /* shut 0 hangs open to the left, 1 closed */
  function door(g, shut, open, sag) { const sx = lerp(open, 1.24, shut); at(g, -51, -11, lerp(sag, 0, shut), 1, () => { g.scale(Math.abs(sx) < 0.08 ? 0.08 : sx, 1.02); G.door.draw(g); }); }
  function tenant(g, t, k, f) {
    const y = -21 + (1 - k) * 40 + Math.sin(t * 3.1) * 1.2, x = 10 + Math.sin(t * 0.7) * 7, b = (t * 0.4) % 1 < 0.05 ? 0.1 : 1; for (const d of [-1, 1]) { dot(g, x + d * 16, y - 20, 9, 9.4, C.deep); dot(g, x + d * 16, y - 20, 6.4, 6.8, C.hot); } dot(g, x, y, 28, 25, C.deep); dot(g, x, y + 1, 25.4, 23, C.ink); for (const d of [-1, 1]) { dot(g, x + d * 11, y - 3, 8, 8 * b, C.accent); dot(g, x + d * 11 + f.look.x * 3, y - 2 + f.look.y * 3, 3, 3.6 * b, C.ink); }
  }
  /* where the far hand is: up 0 on your page .. 1 up here with him */
  const farHand = (f, s) => { const q = f.q, up = clamp(Math.max(smooth(0, 1, s.lift), 1 - q.hold)), c = corner(84, -4), l = f.to(q.left[0], q.left[1]), low = up * (1 - smooth(140, 230, q.root[3])), round = (a, b, c) => lerp(lerp(a, b, low), lerp(b, c, low), low), root = f.to(round(q.root[2], -207, -164), round(q.root[3], 54, 234)), x = lerp(c.x, l.x, up), y = lerp(c.y, l.y, up) - Math.sin(up * Math.PI) * 26; return { up, x, y, rot: lerp(-Math.PI + 0.3, q.left[2] + f.turn, up), rx: root.x, ry: above(root.x, root.y, x, y) }; };

  /* everything that is him. Head space, already turned */
  function head(g, t, s, f) {
    const q = f.q, e = s.enraged, dark = e > 0.26, hair = 1 + q.puff * 1.25, fur = dark ? C.ink : C.deep, line2 = dark ? C.deep : C.ink, rim = q.dusk > 0.5 ? C.deep : line2, lx = f.look.x, ly = f.look.y, lids = (i) => Math.max(q.lid[i], f.blink);
    at(g, -66 - f.jig[0] * 0.1, -66, -0.12 - f.ear[0], 1, () => { g.scale(1, 1 - q.fold[0] * 0.62); G.earF.draw(g, fur, line2, hair); G.earFin.fill(g, dark ? C.hot : C.ink); });
    // pulled down it is two things: what still stands, with its pink, and what hangs over in front of it
    const flap = clamp(q.fold[1] * 2 - 1, 0, 1.25), ear = (fn) => at(g, 184 - f.jig[0] * 0.1 - flap * 6, -36, 0.22 + f.ear[1], 1, fn);
    ear(() => { g.scale(1, lerp(1, 0.66, clamp(q.fold[1] * 2))); G.earN.draw(g, fur, line2, hair); G.earN.within(g, () => { G.earNin.fill(g, C.hot); G.earNsh.fill(g, C.ink); }, hair); });
    const swell = (x, y, o) => { o[0] = x + f.jig[0] * 0.35 * clamp((y + 40) / 200); o[1] = y; };
    G.skull.draw(g, fur, rim, hair, swell); G.skull.within(g, () => { G.mask.draw(g, C.pale, C.ink, hair); if (!dark) { G.shade.fill(g, C.ink); G.blaze.fill(g, C.ink); G.furD.fill(g, C.ink); G.furP.fill(g, C.pale); } else G.furD.fill(g, C.deep); if (q.dusk > 0.02 && !dark) { g.save(); g.translate(0, -58 - (1 - outBack(q.dusk)) * 120); G.dusk.fill(g, C.ink); g.restore(); } G.throat.fill(g, C.ink); }, hair, swell);
    if (q.cage < 0.5 && !(s.mood === 'dying' && s.moodT > 0.46)) cage(g, t, f, e);
    cheek(g, t, 0, f, e);
    const gy = -16 * clamp(q.gape), lit = [e > 0.55, e > 0.4], base = { dark, spin: f.spin, legs: f.legs, tumble: q.tumble, wince: q.wince, white: q.white };
    eye(g, { ...base, x: -102 + lx * 3 - 6 * q.gape, y: gy, r: 41, sq: 0.74, d: -1, look: f.eyes[0], lid: lids(0), bot: q.bot[0], happy: q.happy[0], lash: q.lash[0], lit: lit[0] }); eye(g, { ...base, x: 96 + lx * 3 + 8 * q.gape, y: -8 + gy, r: 54, sq: 1, d: 1, look: f.eyes[1], lid: lids(1), bot: q.bot[1], happy: q.happy[1], lash: q.lash[1], lit: lit[1] });
    if (flap > 0.02) ear(() => { g.translate(-13, -5); g.rotate(-0.22); g.scale(0.86, -0.48 * flap); G.earN.draw(g, fur, line2, hair); G.earN.within(g, () => { g.scale(1, -1); line(g, [[-30, 46, 0.8], [-20, 62, 5], [-14, 80, 0.8]], line2); line(g, [[2, 52, 0.8], [6, 68, 5], [4, 86, 0.8]], line2); line(g, [[28, 40, 0.8], [28, 56, 5], [22, 72, 0.8]], line2); g.scale(1, -1); }, hair); });
    if (q.side > 0.5) { const k = (q.side - 0.5) * 2, x = lerp(262, q.high[0], k), y = lerp(200, q.high[1], k); sleeve(g, [[262, 214, 44], [lerp(262, 284, k), lerp(200, 70, k), 44], [x - Math.sin(q.high[2]) * 8, y + Math.cos(q.high[2]) * 8, 33]], fur, line2); paw(g, x, y, q.high[2], 1.25, { spread: q.spread, curl: q.curl, back: true }); }
    cheek(g, t, 1, f, e);
    if (!q.over) snout(g, t, s, f);
  }
  const NOSE = (f) => [-26 + f.look.x * 7, 40 + f.look.y * 4 - 46 * clamp(f.q.gape)];
  function snout(g, t, s, f) { const q = f.q, [nx, ny] = NOSE(f); at(g, nx, ny, 0.05, 1 + 0.12 * clamp(q.gape), () => { if (q.gape >= 0.2) maw(g, t, q.gape, q, s.enraged); if (s.talk > 0.05) { q.m = { ...q.m, open: q.m.open + s.talk * 9 * Math.abs(Math.sin(t * 21)) }; } muzzle(g, t, q, f); whiskers(g, t, q, f); if (q.drool > 0.3 && q.gape < 0.2) drip(g, t, 1, 25 + q.m.teeth, 34, 0.3); }); }
  function nearArm(g, t, s, f) {
    const q = f.q; if (q.side >= 0.5) return; const k = q.side * 2, x = lerp(q.paw[0], 120, k), y = lerp(q.paw[1], 238, k), rot = q.paw[2], arm = reach(q.root[0], above(q.root[0], q.root[1], x, y), x, y, rot, lerp(-10, 16, smooth(36, 84, x))), fur = s.enraged > 0.26 ? C.ink : C.deep, edge = s.enraged > 0.26 ? C.deep : C.ink, [nx, ny] = NOSE(f);
    sleeve(g, arm, fur, edge, 0.72); if (q.pen > 0.02) { const mx = nx + 4, my = ny + 48, a = Math.atan2(y - my, x - mx), l = 12 + 66 * q.pen; pencil(g, mx, my, x + Math.cos(a) * l, y + Math.sin(a) * l); }
    paw(g, x, y, rot, 1.25, { spread: q.spread, curl: q.curl, back: Math.cos(rot) < 0.34 });
    if (q.pen > 0.02) for (let i = 0; i < 5; i++) { const u = (t * 2.6 + i * 0.2) % 1, d = i % 2 ? 1 : -1; at(g, nx + d * (14 + u * 44), ny + 46 - 26 * u + 96 * u * u, u * 9, 1 - u * 0.5, () => { g.fillStyle = C.ink; g.fillRect(-6, -4.6, 12, 9); g.fillStyle = i % 2 ? C.accent : C.pale; g.fillRect(-3.6, -2.2, 7, 4.4); }); }
  }
  const pose2 = (g, f) => { g.translate(f.x, f.y); g.rotate(f.turn); g.scale(f.size, f.size); g.translate(0, 204); g.scale(1 - f.tall * 0.6, 1 + f.tall); g.translate(0, -204); };
  const FACE = (f, only) => { const q = f.q, [nx, ny] = NOSE(f), gy = -16 * clamp(q.gape); return { eyes: [[-102, gy, 40], [96, -8 + gy, 54]], mouth: [nx + 2, ny + 24, 36], chin: [nx + 4, ny + 76 + 110 * clamp(q.gape)], brow: [-8, -46, 58], top: [52, -78, 104, 66], k: 1.5, only }; };

  function student(g, t, s) {
    const f = live(t, s), q = f.q, mt = s.moodT, small = s.mood === 'dying' ? smooth(0.5, 1.02, mt) : 0;
    if (small < 1) {
      g.save(); if (small > 0) { const k = 1 - small, w = Math.sin(mt * 47) * 46 * small * k; g.translate(14 + w, -6 - Math.sin(small * Math.PI) * 40); g.rotate(w * 0.006); g.scale(lerp(0.13, 1, k * k), lerp(0.13, 1, k * k)); g.translate(-14, 6); }
      g.save(); pose2(g, f); head(g, t, s, f); drops(g, t, q.sweat, 118, -84); if (BT.Doodles) BT.Doodles.draw(g, t, FACE(f, q.over ? ['glasses', 'horns', 'pox', 'cross'] : undefined)); if (q.cage >= 0.5) cage(g, t, f, s.enraged); nearArm(g, t, s, f);
      g.restore(); { const h = farHand(f, s); if (h.up > 0.5) farArm(g, t, s, f, h); } g.restore();
    }
    if (q.spill > 0.05 && (s.mood === 'hurt' || s.mood === 'dying')) { const c = f.to(-20, 92); spill(g, s.mood === 'dying' ? mt - 0.46 : mt, q.spill, c.x, c.y, s.mood === 'dying' ? 0 : 0.35); }
    if (s.mood === 'dying') { flight(g, t, mt - 0.47); const v = mt - 0.46; if (v > 0 && v < 0.5) at(g, HOME[0] + 46 - v * 130, HOME[1] - 80 - v * 1150, -0.1 - v * 5, 0.95, () => { G.cage.draw(g); door(g, 0, -0.92, 0.3); }); } if (small >= 1) shrunk(g, t, mt);
  }
  /* the far arm. On your page it is drawn after the page, up here before it */
  function farArm(g, t, s, f, h) {
    const q = f.q, dark = s.enraged > 0.26, tap = (i) => { const u = (t % 2.9) * 4 - i * 0.4; return h.up < 0.05 && !s.calm && s.mood === 'idle' && u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
    const mid = [lerp(h.rx, h.x, 0.55), lerp(h.ry, h.y, 0.5) - 8 * (1 - h.up), 48 - 6 * h.up]; sleeve(g, [[h.rx, h.ry, 48 - 6 * h.up], mid, [h.x - Math.sin(h.rot) * 12, h.y + Math.cos(h.rot) * 12, 35]], dark ? C.ink : C.deep, dark ? C.deep : C.ink, 1, 0); paw(g, h.x, h.y, h.rot, 1.25, { spread: h.up > 0.5 ? q.spread : 0.75, curl: h.up > 0.5 ? q.curl : 0, tap, back: Math.cos(h.rot) < 0.34 });
  }
  function studentHand(g, t, s) {
    const f = live(t, s), q = f.q; if (s.mood === 'dying' && s.moodT > 0.5) return;
    if (q.over) { g.save(); pose2(g, f); snout(g, t, s, f); if (BT.Doodles) BT.Doodles.draw(g, t, FACE(f, ['moustache', 'tooth'])); g.restore(); }
    const h = farHand(f, s); if (h.up <= 0.5) farArm(g, t, s, f, h);
  }
  /* the wall of fur has heard enough. It leaves, all of it, on a hundred and sixty feet */
  function pup(g, x, y, k, dir, u) {
    at(g, x, y - Math.abs(Math.sin(u)) * 7 * k, Math.sin(u) * 0.12 * dir, k * dir, () => { for (const [a, b] of [[-13, 0], [-6, 2], [9, 1], [16, 3]]) line(g, [[a, 3, 6], [a + Math.sin(u + b) * 7, 11, 3.6]], C.hot); G.pup[1].fill(g, C.deep); G.pup[0].draw(g, C.ink, C.deep); dot(g, 17, -5, 3.4, 3.4, C.accent); dot(g, 18, -5, 1.4, 1.8, C.ink); }, k);
  }
  function scatter(g, t, mt) {
    const u = mt - 0.56; if (u < 0.3) { g.save(); g.translate(u * u * 5200, u * u * 900); R.wall.fill(g, C.ink, 2); R.tufts.fill(g, C.deep); g.restore(); } if (u < 0.62) at(g, 314 - u * 30, -196 + 1100 * u * u, 0.62 + u * 4, 1, () => R.chair.draw(g));
    for (let i = 0; i < 40; i++) {
      const a = hash(i * 13 + 5), b = hash(i * 7 + 2), c = hash(i * 29 + 11), dir = i % 4 ? 1 : -1, x0 = 170 + a * 200, y0 = -170 + b * 150, late = 0.12 * Math.abs(c), v = u - late; if (v < 0) continue;
      const land = Math.sqrt(Math.max(0, -y0 - 6) / 900), y = v < land ? y0 + 900 * v * v : -6 - Math.abs(Math.sin((v - land) * 13 + i)) * 24 * Math.exp(-(v - land) * 1.6), run = Math.max(0, v - land * 0.5), x = x0 + dir * (run * (330 + 260 * Math.abs(b)) + run * run * 420); if (Math.abs(x) > 440) continue; pup(g, x, y, 0.95 + 0.4 * Math.abs(a), dir, t * 31 + i * 2);
    }
  }
  /* nobody closed it. So he does */
  function shrunk(g, t, mt) {
    const u = mt - 1.02, HOUSE = -92, walk = smooth(1.0, 1.5, u), land = u < 0.2 ? Math.sin(u / 0.2 * Math.PI) * 0.22 : 0, fall = clamp(u / 0.2), hop = u > 0.2 ? Math.abs(Math.sin((u - 0.2) * 17)) * 26 * Math.exp(-(u - 0.2) * 8) : 0, cy = lerp(-330, -14, fall * fall) - hop, x = lerp(14, HOUSE + 8, walk), going = walk > 0 && walk < 1, inside = walk > 0.62, shut = smooth(1.78, 1.87, u), hic = u > 0.6 && u < 0.8 ? Math.sin((u - 0.6) / 0.2 * Math.PI) : 0;
    const look = u < 0.3 ? 0 : u < 0.42 ? -1 : u < 0.54 ? 1 : u < 1 ? 0 : u < 1.7 ? -1 : 0, wink = t % 2.7 < 0.12 || (u > 0.6 && u < 0.7) || (u > 1.88 && u < 2);
    const him = () => at(g, x, -6 - hic * 9, 0, 1 + land * 0.5, () => tiny(g, 0, 0, 1.06, 0, 1, { t, walk: going ? 1 : 0, ph: u * 30, eat: -1, now: null, ate: [], worse: false, wash: u > 3 && (u % 4.6) > 3.4 ? 1 : 0, chew: Math.sin(t * 25) * 0.5, puff: 0, sniff: Math.sin(t * 29) * 0.8, ear: 0, blink: wink, look: [look * 1.4, 0], squash: 0 }), 1 - land);
    if (!inside) him(); at(g, HOUSE, cy, u < 0.2 ? (1 - fall) * 0.8 : 0, 1.12, () => { if (inside) at(g, -HOUSE / 1.12, -cy / 1.12, 0, 1 / 1.12, him); G.cage.draw(g); door(g, shut, -0.92 + 0.3 * Math.sin(u * 9) * Math.exp(-u * 1.4), 0.16); });
    if (u > 0.64 && u < 1.5) { const v = u - 0.64; at(g, 18 + v * 78, -46 - Math.sin(clamp(v / 0.6) * Math.PI) * 60 + v * v * 90, v * 6, 0.42, () => { for (const [w, c] of [[22, C.ink], [12, BLUE]]) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.moveTo(-24, -24); g.lineTo(24, 24); g.moveTo(24, -24); g.lineTo(-24, 24); g.stroke(); } }); }      // one of yours. He is sorry
  }

  /* ================================================================ SMALL  (page space)
     The same hamster, the size he is, seen the way old adventure games see people. He sits in a square of your page. Prints show where he goes, teeth show what he will eat there.
     What the rules tell us, in a:  plan.at {r, c} the square he sits in      cells [..] the squares he walks to and empties, in order: one, two when he is hungrier, each with its mark
     When it goes off (a.fired, or a.stage 'fire') he walks: STEP seconds a square, and BITE after he set out the first mark is in his cheeks. A new plan finds him wherever he is */
  const STEP = 0.44, BITE = 0.34, CHEWS = 0.62;
  let W = null;                                                         // where he is: x y, heading, the way still to go, what he has eaten
  const spotOf = (a, q) => a.cells.find((c) => c.r === q.r && c.c === q.c) || (a.cell ? Object.assign({ r: q.r, c: q.c, mark: null }, a.cell(q.r, q.c)) : null);
  function route(a) {
    const p = a.plan || a, sits = [p.at, p.sits, p.from].find((q) => q && q.r !== undefined); let go = a.cells.slice(), at0 = sits && spotOf(a, sits);
    if (at0) { if (go.length && go[0].r === at0.r && go[0].c === at0.c) go = go.slice(1); } else if (go.length > 1) at0 = go.shift(); else if (go.length) at0 = Object.assign({}, go[0], { x: go[0].x + (go[0].c > 0 ? -1 : 1) * go[0].size, mark: null });
    return { at: at0, go };
  }
  function step(t, a) {
    const Z = route(a); if (!Z.at) return null; const same = W && W.seed === a.seed && W.rows === a.rows && t >= W.t - 0.01, fresh = !same || t - W.t > 1.5;
    if (fresh) W = { seed: a.seed, rows: a.rows, x: Z.at.x, y: Z.at.y, a: null, way: [], ate: same ? W.ate : [], head: 0, turn: 0, born: t, seg: null, eat: null, t };
    if (W.a !== a) { const key = [Z.at].concat(Z.go).map((c) => c.r + ',' + c.c + (c.mark || '')).join(' '); if (W.key !== key || fresh) W.since = t; W.key = key; W.a = a; const last = W.way.length ? W.way[W.way.length - 1] : W.seg ? W.seg.to : W; if (Math.hypot(last.x - Z.at.x, last.y - Z.at.y) > 4) W.way.push({ x: Z.at.x, y: Z.at.y, fast: true }); }
    if ((a.fired !== undefined || a.stage === 'fire') && !W.a.gone) { W.a.gone = true; Z.go.forEach((c) => W.way.push({ x: c.x, y: c.y, mark: c.mark })); }
    // one square at a time, and he does not start on the next before he has swallowed
    if (W.seg && t >= W.seg.t0 + W.seg.dur) { W.x = W.seg.to.x; W.y = W.seg.to.y; W.seg = null; }
    if (!W.seg && W.way.length) { const to = W.way.shift(), d = Math.hypot(to.x - W.x, to.y - W.y); W.seg = { x: W.x, y: W.y, to, t0: t, dur: Math.max(0.12, STEP * (to.fast || W.way.length > 2 ? 0.55 : 1) * Math.min(2, d / a.size)) }; W.head = Math.atan2(to.y - W.y, to.x - W.x) + Math.PI / 2; if (to.mark) W.eat = { t0: t + BITE, mark: to.mark, noted: false }; }
    let walk = 0, x = W.x, y = W.y; if (W.seg) { const u = clamp((t - W.seg.t0) / W.seg.dur), n = 3, k = (Math.floor(u * n) + smooth(0.1, 0.9, u * n % 1)) / n; x = lerp(W.seg.x, W.seg.to.x, Math.min(1, k)); y = lerp(W.seg.y, W.seg.to.y, Math.min(1, k)); walk = 1; }
    const eat = W.eat && t >= W.eat.t0 ? (t - W.eat.t0) / CHEWS : -1; if (eat >= 0 && !W.eat.noted) { W.eat.noted = true; M.last = t; W.ate.push(W.eat.mark); if (W.ate.length > 6) W.ate.shift(); } if (eat >= 1) W.eat = null;
    // he looks where he will go. Now and then he looks at you
    const next = Z.go[0], idle = !walk && eat < 0, want = walk ? W.head : next && idle && t - W.since > 0.25 ? Math.atan2(next.y - y, next.x - x) + Math.PI / 2 : W.turn; let d = want - W.turn; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; W.turn += d * (fresh ? 1 : 1 - Math.exp(-(t - W.t) * 17)); W.t = t;
    const q = Stage.pageToScene(x, y); M.seen = t; M.x = q.x; M.y = q.y; M.go = walk; M.eat = eat >= 0 && eat < 1 ? eat : -1; M.ate = W.ate; if (W.eat) M.what = W.eat.mark; M.corner = [Z.at].concat(Z.go).some((c) => c.r === 0 && c.c === 0);
    return { x, y, walk, eat, go: Z.go, at: Z.at, idle };
  }
  /* one print: a palm and four toes, pointing along a */
  function print(g, x, y, a, k, color, rim) { at(g, x, y, a + Math.PI / 2, k, () => { const p = (e, c) => { dot(g, 0, 2.6, 5 + e, 4.2 + e, c); for (const [i, j] of [[-6.4, -2.8], [-2.3, -6.2], [2.3, -6.2], [6.4, -2.8]]) dot(g, i, j, 1.9 + e, 2.6 + e, c); }; if (rim) p(1.6, rim); p(0, color); }); }
  /* two on this side, two on that side, across the way he comes from. The mark in between stays readable */
  function teeth(g, c, k, shut, turn) {
    const z = c.size, w = z * 0.115, l = z * (0.17 + 0.05 * shut), y = z * (0.56 - 0.07 * shut); at(g, c.x, c.y, turn, k, () => { for (const up of [0, 1]) { const s = up ? 1 : -1; g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, s * (y + 1), w * 1.75, z * 0.062, 0, 0, TAU); g.fill(); g.fillStyle = C.hot; g.beginPath(); g.ellipse(0, s * (y + 1), w * 1.75 - 2.4, z * 0.062 - 2.2, 0, 0, TAU); g.fill(); for (const d of [0, 1]) incisors(g, d ? 1 : -w - 1, s * y, w, l * (d ? 0.94 : 1), 0, up); } });
  }
  /* what he has in one cheek: the skin is thin, you can read it */
  function pouch(g, x, y, r, what, n, worse, squash) {
    dot(g, x, y, r * (1 + squash) + 2.6, r * (1 - squash) + 2.6, C.ink); dot(g, x - 0.6, y - 0.8, r * (1 + squash), r * (1 - squash), worse ? C.hot : C.pale); if (!n) return; const q = r * 0.5;
    if (what === 'O') { g.lineWidth = r * 0.3; g.strokeStyle = RED; g.beginPath(); g.ellipse(x, y, q, q, 0, 0, TAU); g.stroke(); } else for (const s of [1, -1]) line(g, [[x - q, y - q * s, r * 0.22], [x, y, r * 0.36], [x + q, y + q * s, r * 0.22]], BLUE);
  }
  /* his feet are at x, y; 88 units to the square. view: 0 towards you, 1 from the side (dir 1 right, -1 left), 2 from behind */
  function tiny(g, x, y, k, view, dir, o) {
    const w = o.walk, st = Math.sin(o.ph), worse = o.worse, coat1 = worse ? C.ink : C.deep, edge = worse ? C.deep : C.ink, nO = o.ate.filter((q) => q === 'O').length, nX = o.ate.length - nO, eating = o.eat >= 0 && o.eat < 1, stuff = eating ? Math.sin(o.eat * TAU * 3.5) : 0, r = (n, what) => 10.5 + 2.6 * Math.min(3, n) + (eating && o.now === what ? 1.6 + 1.8 * Math.abs(stuff) : 0), foot = (fx, fy, up) => { dot(g, fx, fy - up, 8.6, 5.4, C.ink); dot(g, fx, fy - 0.6 - up, 6.2, 3.3, C.hot); }, hair = 1 + (worse ? 0.7 : 0) + o.puff;
    const ear = (ex, ey, back, q = 1) => at(g, ex, ey, back, q, () => { dot(g, 0, 0, 11, 11.6, edge); dot(g, 0, 0, 8.6, 9.2, coat1); if (!o.behind) dot(g, 0, 1, 5, 5.6, C.hot); }), eyeAt = (ex, ey, q = 1) => { if (o.blink) { line(g, [[ex - 6 * q, ey, 1], [ex, ey + 2.4, 3.4], [ex + 6 * q, ey, 1]], worse ? C.accent : C.ink); return; } dot(g, ex, ey, 6.8 * q, 7.8, C.ink); if (worse) { dot(g, ex, ey, 5 * q, 6, C.accent); dot(g, ex + o.look[0] * 2, ey + o.look[1] * 2, 2, 2.6, C.ink); } dot(g, ex - 2 * q + o.look[0] * 1.6, ey - 3 + o.look[1], 2.3, 2.5, C.pale); };
    dot(g, x + 3 * k, y + 1 * k, 33 * k, 8 * k, C.ink);
    at(g, x, y - Math.abs(st) * 3 * w * k, st * 0.09 * w, k * (1 + o.squash), () => {
      if (view === 1) {
        g.scale(dir, 1); dot(g, -35, -12, 5.6, 5, C.ink); dot(g, -35, -12, 3.4, 3, C.hot);
        foot(-20, 0, Math.max(0, st) * 6 * w); foot(16, 0, Math.max(0, -st) * 6 * w);
        ear(4, -47, -0.3, 0.9); W0.side.draw(g, coat1, edge, hair); W0.side.within(g, () => { W0.sideLo.fill(g, C.pale); W0.sideSt.fill(g, worse ? C.deep : C.ink); }, hair);
        foot(-9, 1.6, Math.max(0, -st) * 6 * w); if (!eating) foot(25, 1.6, Math.max(0, st) * 6 * w); ear(12, -45, 0.2);
        pouch(g, 21, -14, r(nX, 'X') * (nX || !nO ? 1 : 1.05), nX >= nO ? 'X' : 'O', nX + nO, worse, 0.05 * stuff); eyeAt(25, -33, 0.86);
        for (let i = 0; i < 3; i++) line(g, [[36, -22 + i * 2, 1.4], [21, -25 + i * 6, 0.5]], C.ink); dot(g, 41, -26 + o.sniff, 4.8, 4, C.ink); dot(g, 41, -26.4 + o.sniff, 3.2, 2.5, C.hot); g.fillStyle = C.ink; g.fillRect(33.4, -20, 7, 9); g.fillStyle = C.accent; g.fillRect(34.8, -20, 4.2, 7);
        if (eating) { foot(37, -14 + stuff * 3, 0); foot(33, -9 - stuff * 3, 0); }
      } else {
        const behind = view === 2; foot(-15, 0, Math.max(0, st) * 5 * w); foot(15, 0, Math.max(0, -st) * 5 * w);
        for (const d of [-1, 1]) ear(d * 20, -56, d * (0.35 + o.ear * 0.4));
        if (behind) { pouch(g, -27, -26, r(nO, 'O'), 'O', 0, worse, 0); pouch(g, 27, -26, r(nX, 'X'), 'X', 0, worse, 0); }
        W0.front.draw(g, coat1, edge, hair); if (behind) { W0.front.within(g, () => { W0.spine.fill(g, worse ? C.deep : C.ink); W0.rump.fill(g, C.pale); }, hair); dot(g, 0, -9, 6, 5.4, C.ink); dot(g, 0, -9.4, 3.8, 3.4, C.hot); } else {
          W0.front.within(g, () => { W0.mask.fill(g, C.pale); if (!worse) W0.blaze.fill(g, C.ink); W0.dark.fill(g, C.ink); }, hair);
          pouch(g, -24, -24, r(nO, 'O') + o.chew * 0.8, 'O', nO, worse, 0.05 * stuff); pouch(g, 24, -24, r(nX, 'X') - o.chew * 0.8, 'X', nX, worse, -0.05 * stuff);
          for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[d * 8, -31 + i * 2, 1.2], [d * 30, -36 + i * 6, 0.5]], C.ink);
          g.fillStyle = C.ink; g.fillRect(-4.6, -26, 9.2, 10); g.fillStyle = C.accent; g.fillRect(-3.2, -26, 2.8, 8); g.fillRect(0.6, -26, 2.8, 7.4); dot(g, -5.4, -27.6, 6, 4.4, C.pale); dot(g, 5.4, -27.6, 6, 4.4, C.pale); line(g, [[-10, -27, 0.8], [-4, -23.6, 2.6], [0, -27.4, 2.4], [4, -23.6, 2.6], [10, -27, 0.8]], C.ink);
          dot(g, 0, -33 + o.sniff, 5, 3.8, C.ink); dot(g, 0, -33.4 + o.sniff, 3.4, 2.4, C.hot); eyeAt(-13.6, -42); eyeAt(13.6, -42);
          for (const d of [-1, 1]) { const u = o.wash > 0 ? Math.max(0, Math.sin(o.t * 13)) : 0, hx = eating ? 6 + 3 * stuff * d : lerp(6.6, 15, u), hy = eating ? -20 - 4 * stuff * d : lerp(-13, -44, u); dot(g, d * hx, hy, 6.4, 5.8, C.ink); dot(g, d * hx, hy - 0.4, 4.3, 3.8, C.hot); }
        }
      }
    }, k * (1 - o.squash));
    if (eating && o.eat < 0.8) for (let i = 0; i < 7; i++) { const u = (o.eat * 1.6 + i / 7) % 1, an = -Math.PI / 2 + hash(i * 5) * 2.2; dot(g, x + Math.cos(an) * (18 + u * 44) * k, y - 24 * k + Math.sin(an) * (18 + u * 36) * k + u * u * 30 * k, 3.8 * k * (1 - u), 3.4 * k * (1 - u), i % 2 ? (o.now === 'O' ? RED : BLUE) : C.ink); }
  }
  let W0 = null;
  function buildSmall() {
    seed(253000); W = null; const o = (sd, more) => Object.assign({ seed: sd, gap: 12, len: 4.4, w: [1.8, 5.4], bald: 0.35 }, more); W0 = {
      front: coat('-30,0! -36,-16 -35,-36 -27,-54 -9,-63 9,-63 27,-54 35,-36 36,-16 30,0! 0,4', o(253001, { flow: (x, y) => [x * 0.6, 14] })), mask: blot('-26,4! -34,-18 -30,-34 -15,-29 0,-37 15,-29 30,-34 34,-18 26,4!', { rough: 0.8 }), blaze: blot('-8,-70! -4,-52 0,-41 4,-52 8,-70!', { rough: 0.6 }), dark: blot('24,10! 31,-6 28,-22 36,-36 30,-52! 54,-50! 54,10!', { rough: 1 }), spine: blot('-7,-72! -5,-50 -6,-30 0,-18 6,-30 5,-50 7,-72!', { rough: 0.8 }), rump: blot('-20,6! -16,-6 0,-3 16,-6 20,6!', { rough: 0.8 }),
      side: coat('-28,0! -38,-12 -36,-32 -22,-46 -2,-49 14,-50 30,-42 40,-28 38,-14 28,-2 14,1!', o(253002, { flow: () => [-1, 0.6] })), sideLo: blot('-34,6! -24,-8 -4,-10 6,-18 16,-26 32,-24 44,-22 40,6!', { rough: 0.8 }), sideSt: blot('-40,-30! -24,-42 0,-46 16,-47! 0,-39 -22,-34 -36,-20!', { rough: 0.8 }),
    };
  }
  /* before it happens and while it happens */
  function twist(g, t, a) {
    if (!W0 || !a || !a.cells) return; const w = step(t, a); if (!w) return; const z = a.size, k = z / 88, worse = !!(G && G.now && G.now.e > 0.5) || !!(a.plan && (a.plan.hungry || a.plan.enraged)), waits = w.idle && !W.way.length, calm = Stage.calm, h = habit(t), since = t - W.since, soon = a.turnsLeft === undefined || a.turnsLeft <= 1;
    if (waits && since > 0) {
      let p = { x: w.x, y: w.y }, n = 0; const tick = Math.floor(t * 4);
      w.go.forEach((c, j) => { const dx = c.x - p.x, dy = c.y - p.y, d = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx), us = c.mark ? (j ? [0.4, 0.62] : [0.5, 0.7]) : j ? [0.4, 0.66, 0.92] : [0.5, 0.74, 0.98]; us.forEach((u, i) => { const m = n++, s = i % 2 ? 1 : -1, v = since - m * 0.06; if (v < 0) return; const now = !calm && tick % 6 === m, pop = outBack(clamp(v / 0.14)); print(g, p.x + dx * u - dy / d * 11 * k * s, p.y + dy * u + dx / d * 11 * k * s, an, k * (soon ? 1.25 : 1) * pop * (now ? 1.35 : 1), now ? C.accent : C.hot, C.ink); }); c.across = Math.abs(dx) > Math.abs(dy) ? 0 : Math.PI / 2; p = c; });
      w.go.forEach((c, j) => { if (!c.mark) return; const v = since - 0.2 - j * 0.12; if (v <= 0) return; const gnaw = calm ? 0.4 : Math.max(0, Math.sin(t * 9 - j * 1.4)) * ((t * 0.8 + j * 0.3) % 1 < 0.55 ? 1 : 0); teeth(g, c, outBack(clamp(v / 0.16)), gnaw, c.across); });
    }
    // sitting he looks at you, and now and then at dinner
    const wash = w.idle && h.wash > 0.08 && h.wash < 0.92 && !calm ? 1 : 0, still = h.stop > 0.5 && w.idle, next = w.go[0], peeks = next && w.idle && !wash && !still && (t * 0.37) % 1 < 0.42, dx = next ? Math.sign(Math.round((next.x - w.x) / z)) : 0, dy = next ? Math.sign(Math.round((next.y - w.y) / z)) : 0, hd = [Math.sin(W.head), -Math.cos(W.head)], view = w.walk ? (Math.abs(hd[0]) > 0.5 ? 1 : hd[1] < 0 ? 2 : 0) : w.eat >= 0 && Math.abs(hd[0]) > 0.5 ? 1 : 0, dir = hd[0] < 0 ? -1 : 1;
    if (view !== W.view) { W.view = view; W.flip = t; } const flip = clamp((t - (W.flip || -9)) / 0.12);
    tiny(g, w.x, w.y + 29 * k, k * (worse ? 1.08 : 1), view, dir, { t, walk: w.walk, ph: t * 27, eat: w.eat, now: W.eat ? W.eat.mark : null, ate: W.ate, worse, wash, behind: view === 2, chew: w.idle && !still ? Math.sin(t * 25) * h.chew : 0, puff: G && G.now ? G.now.q.puff * 1.2 : 0, sniff: Math.sin(t * 29) * (still ? 0 : 0.8) - (h.sniff > 0.3 && w.idle ? 1.5 : 0), ear: (t * 0.43) % 1 < 0.05 ? 1 : 0, blink: wash ? Math.sin(t * 13) > 0.2 : t % 3.1 < 0.11 && !still, look: peeks ? [dx * 1.5, dy * 1.2] : [0, 0], squash: flip < 1 ? 0.12 * Math.sin(flip * Math.PI) : w.idle && !still ? 0.012 * Math.sin(t * 6.3) : 0 });
  }
  /* for the preview page, which knows nothing of his square: he stands next to the first one it names, and has been standing there for a while */
  let demo = null;
  const telegraph = (g, t, a) => { const c = a.cells[0]; if (!c) return; if (!demo || demo.of !== c) { demo = Object.assign({ of: c }, a, { cells: [Object.assign({}, c)], plan: { at: { r: c.r, c: c.c + 1 } }, cell: () => ({ x: c.x + c.size, y: c.y, size: c.size }) }); W = null; } step(t, demo); if (t - W.since < 0.1) W.since = t - 2; twist(g, t, demo); };

  /* ================================================================ */
  function build() { L = {}; buildRoom(); buildHam(); buildSmall(); for (const k in L) if (k !== 'night') L[k].paint(); [...R.sprites, ...G.sprites].forEach((s) => s.bake()); }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...R.sprites, ...G.sprites].forEach((s) => s.free()); R = G = L = W = W0 = demo = null; M.seen = -9; M.ate = []; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.nibbles = {
    solo: true, palette: C, build, free,
    classroom, student, studentHand,
    twist, telegraph, twistOver: true,                                  // he walks over the marks, not under them
    /* for board.js: how long he needs. bite: seconds from the start until the first mark is in his cheeks, step: for every further square */
    trick: { step: STEP, bite: BITE },
  };
})(window.BT = window.BT || {});

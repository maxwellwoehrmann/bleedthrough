/* TIC TAC GO: what happens in the hallway, pictures one to seven, and the Study Hall. (The other seven are in vignettes-b.js.)

     const V = BT.Vignettes.vending            vending lostfound firedrill photo swap nurse gum study
     V.build(w, h)                             the picture is w x h CSS pixels: 340 to 480 wide, 160 to 400 high. draw() does it by itself if nobody has. Called a moment
                                               earlier, with Ink.queue there, everything is painted in small helpings
     V.draw(g, t, {w, h, p, pick, won})        0,0 of g is the upper left corner of the picture. t seconds, for ever. p 0 or nothing: they wait for you.
                                               p 0..1: what comes of choice `pick` (its name in R.EVENTS, or its number). Leave p at 1 while people read
     V.free()
     V.dur[n]  V.picks[n]                      seconds p should take from 0 to 1, and the names of the choices
     more, all optional: won false when a gamble goes wrong; look {x, y} in the picture: they follow your thumb. Knickknacks by id: item what he holds (lostfound),
     give what you put down and items the three that come out of the bags (swap)

   Each is the school at night in ink, bone, teal, vermilion and sulphur, one loud color that belongs to nobody else, and one thing that looks at you.
   The picture ends in solid ink at the bottom, so it can lie on anything black.

   They are drawn in a box 340 high, y 0 at the top, x 0 in the middle. x -170..170 is always in view, a flat picture shows ±234, so paint goes out to ±250.
   When there is less room than that, the camera stays on the face (`eye`), and when something lands on the floor it goes down with it. The purse of the hallway
   lies over the upper right corner (x > -18, y < 54), a title over the lowest 40 to 80. */
(function (BT) {
  'use strict';
  const I = BT.Ink.knife, F = BT.Figure, { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, form, blot, brush, merge, normals, canvas } = I;
  const { at, dot, line, combed, stripes, mix, track, blink, hash } = F;
  const NIGHT = '#14100f', TEAL = '#0d6a72', HOT = '#df3d1c', SUN = '#ffc914', BONE = '#f9ebd0';
  const V = (BT.Vignettes = BT.Vignettes || {}), HIGH = 340;
  const calm = () => !!(BT.Stage && BT.Stage.calm), dpr = () => (BT.Stage && BT.Stage.view ? BT.Stage.view.dpr : Math.min(2, window.devicePixelRatio || 1));

  // ============================================================ the stage they all share
  let S = null;                                                      // whoever is being built or drawn just now: how far the paint goes, how fine it is, what has been baked
  const zoom = (w, h) => Math.max(clamp(h / HIGH, w / 468, w / 330), h / 374);

  /* a picture painted once and then only shown. box [l, t, r, b]; zoom: painted finer, if it will be shown bigger. Signs up on Ink.queue when there is one, and is
     painted on the spot when it is drawn before its turn */
  function bake(draw, box, o = {}) {
    const [l, t, r, b] = box, mine = S; let pic = null, asked = false, life = 0;
    const now = () => { const z = mine.fine * dpr() * (o.zoom || 1), was = I.boil, c = canvas((r - l) * z, (b - t) * z), g = c.getContext('2d'); I.boil = 0; g.scale(z, z); g.translate(-l, -t); try { draw(g); } finally { I.boil = was; } const q = I.crop(c); pic = { cv: q.cv, x: q.x / z, y: q.y / z, z, era: BT.Stage.epoch }; };
    const p = {
      paint() { if (asked || pic) return; asked = true; if (!I.queue) return now(); const me = life; I.queue.push(() => { if (me === life && !pic) now(); return null; }); },
      draw(g, dx = 0, dy = 0) { if (pic && pic.era !== BT.Stage.epoch) { I.drop(pic.cv); pic = null; } if (!pic) now(); g.drawImage(pic.cv, l + pic.x + dx, t + pic.y + dy, pic.cv.width / pic.z, pic.cv.height / pic.z); },
      free() { life++; asked = false; if (pic) I.drop(pic.cv); pic = null; } };
    S.bakes.push(p); if (I.queue && I.queue.born) I.queue.born.push(p); return p;
  }
  /* the whole picture and a bit more, for shaking */
  const all = () => [S.l - 14, S.t - 14, S.r + 14, S.b + 4];

  /* one of them. o: picks, dur, eye(q) the height the camera looks at, up: how far above 0 it may look, for a head with something on top of it, make(Q) builds the parts, draw(g, t, q, Q) paints them.
     q {p, pick (-1: nothing yet), won, u: seconds since the choice, calm, see(x, y, otherwise): where an eye at x, y looks, item, items, give, got,
        half: how far the picture goes to the left and to the right, 138 on a tall phone .. 260,
        clock: the time of what they do while they wait, it stands still during a reaction; still: 1 while they wait, gone within a blink once you have chosen} */
  function scene(id, o) {
    let me = null, Q = null;
    const A = {
      picks: o.picks, dur: o.dur,
      build(w = 390, h = 340) { A.free(); S = me = { w, fine: Math.max(zoom(w, h), w / 390), l: -236, r: 236, t: -26, b: HIGH, bakes: [] }; const mine = I.queue && !I.later; if (mine) I.later = [];       // somebody is painting ahead: then the outlines go on the list as well
        Q = {}; try { o.make(Q); } finally { if (mine) { I.queue.push(...I.later); I.later = null; } } Q.hem = bake(hem, [S.l - 4, 296, S.r + 4, 344]); if (!(I.queue && I.queue.born)) S.bakes.forEach((b) => b.paint()); },
      draw(g, t, a = {}) {
        const w = a.w || 390, h = a.h || 340; if (!me || Math.abs(me.w - w) > 1) A.build(w, h); S = me;       // only the width counts: papers come and go below, and the picture must not hiccup for that
        const n = typeof a.pick === 'string' ? Math.max(0, o.picks.indexOf(a.pick)) : a.pick | 0, p = clamp(a.p || 0), q = Object.assign({ won: true }, a, { p, pick: p > 0 ? n : -1, u: p * o.dur[n], calm: calm() }); if (a.won === undefined || a.won === null) q.won = true; q.still = p > 0 ? 1 - smooth(0, 0.12, q.u) : 1; q.clock = p > 0 ? t - q.u : t;
        const k = zoom(w, h), H = h / k; q.half = S.half = w / 2 / k; const spare = HIGH - H, top = clamp(o.eye(q) - (H - 12) / 2, Math.min(-(o.up || 0), spare), Math.max(0, spare) + (p > 0 ? 64 : 0));
        q.see = (x, y, other) => { if (!a.look) return other; const dx = (a.look.x - w / 2) / k - x, dy = a.look.y / k + top - y, m = Math.max(150, Math.hypot(dx, dy)); return [dx / m, dy / m]; };
        g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); g.translate(w / 2, 0); g.scale(k, k); g.translate(0, -top); o.draw(g, t, q, Q); if (top > spare) { g.fillStyle = NIGHT; g.fillRect(S.l - 20, HIGH, 520, 80); } Q.hem.draw(g, 0, Math.min(0, top - spare)); g.restore();
      },
      free() { if (me) me.bakes.forEach((b) => b.free()); me = Q = null; },
    };
    V[id] = Object.assign((g, t, w, h, p, pick) => A.draw(g, t, { w, h, p, pick }), A);
  }
  /* the ink every picture stands in. It is combed up into the light, like every black in here */
  function hem(g) { dark(g, [S.l - 9, 331, S.r + 9, 332, S.r + 9, 350, S.l - 9, 350], { len: [5, 19], w: 8 }); }

  // ============================================================ tools
  /* BT.Figure's tube. With a pattern in it the dark side gets one more line of ink, or the pattern shines along the rim */
  function tube(g, q, fill, o) {
    const s = F.tube(g, q, fill, o); if (!o.inside) return s; const N = normals(s, false); let L = [], was = 0; const put = () => { if (L.length > 1) line(g, L, o.ink, 2.4); L = []; };
    s.forEach((p, i) => { const d = N[i][0] + N[i][1] > 0 ? 1 : -1; if (d !== was) put(); was = d; if (L.length && i % 3 && i < s.length - 1) return; L.push([p[0] + N[i][0] * d * (p[2] * 0.5 + 0.2), p[1] + N[i][1] * d * (p[2] * 0.5 + 0.2), 2.4]); }); put(); return s;      // where the limb turns over, the dark side does too
  }
  /* the blacks are combed into the light (src/cine/cine.js) */
  const { join, shade, dark, glow } = BT.Cine.kit;
  /* One lamp at x, y, and how its light dies away over a wall that is painted already: outside of every ring there is more of the night, and the dark has teeth that reach into the light. Everything on the wall goes dark with it, so
     it comes after the wall and the things that hang far back, and before whatever stands in front. rx, ry: how far the light reaches. steps [[how many times as far, how much of the night], ...]. Only for what is baked */
  const fall = (g, x, y, rx, ry, steps = [[1, 0.34], [1.36, 0.42], [1.78, 0.5]], box = [-262, -84, 262, 364]) => { steps.forEach(([k, a], i) => {
    const R = rnd(Math.round(x * 3 + y + rx) + i * 31), n = Math.round((rx + ry) * k / 5.4) * 2; g.save(); g.beginPath(); g.rect(box[0], box[1], box[2] - box[0], box[3] - box[1]); g.clip(); g.beginPath(); g.rect(-400, -400, 800, 1000);
    for (let j = 0; j < n; j++) { const b = -j / n * TAU, wave = 1 + 0.03 * Math.sin(b * 3 + i * 2) + 0.02 * Math.sin(b * 7 + i), d = j % 2 ? 0 : 4 + 20 * R() * R(), X = Math.cos(b) * rx * k * wave, Y = Math.sin(b) * ry * k * wave, m = Math.hypot(X, Y) || 1; g[j ? 'lineTo' : 'moveTo'](x + X * (1 - d / m), y + Y * (1 - d / m)); }
    g.closePath(); g.globalAlpha = a; g.fillStyle = NIGHT; g.fill('evenodd'); g.restore(); }); };
  /* what stands in a black corner and is only just there */
  const GLOOM = '#2c231d', GLOOM2 = '#1f1915';
  const quad = (g, q, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.fill(); };
  const pen = (g, str, x, y, size, turn, col, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* an ink ring, fat towards the lower right */
  const ring = (g, x, y, rx, ry, w, col, rot = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx + w / 2, ry + w / 2, rot, 0, TAU); g.ellipse(x - w * 0.16, y - w * 0.16, Math.max(0.1, rx - w / 2), Math.max(0.1, ry - w / 2), rot, 0, TAU, true); g.fill('evenodd'); };
  /* a ball, with a crescent of ink on the far side. rim: how fat its line is */
  const orb = (g, x, y, r, col, rim = 4) => { dot(g, x + rim * 0.3, y + rim * 0.4, r + rim, r + rim, NIGHT); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); dot(g, x - r * 0.24, y - r * 0.16, r * 1.04, r * 1.04, col); g.restore(); };
  /* a shape with something clipped into it, contour and all */
  const cut = (g, f, fill, inside, ink = NIGHT, warp) => { f.draw(g, fill, ink, warp); if (!inside) return; f.within(g, inside, warp); if (warp) return; if (!f.rim) { f.rim = new Path2D(); f.rim.addPath(f.out.p[0]); f.rim.addPath(f.inn.p[0]); } g.fillStyle = ink; g.fill(f.rim, 'evenodd'); };      // the contour goes on once more, or what is clipped leaves a breath of its color in it
  /* how far a stretch of time has got: 0 before a, 1 after b */
  const part = (u, a, b) => clamp((u - a) / (b - a));
  /* 0 before a, up to 1 and past it, and back */
  const spring = (u, a, d = 0.35, s = 1.9) => { const k = part(u, a, a + d) - 1; return 1 + (s + 1) * k * k * k + s * k * k; };
  /* shaking that dies out: x and y */
  const quake = (g, t, k) => { if (k > 0.02 && !calm()) g.translate(noise1(t * 41, 3) * k * 7, noise1(t * 37, 4) * k * 7); };

  /* two black lids over everything: height of the upper one at the sides and in the middle, then of the lower one */
  const lids = (g, a, b, c, d) => { const X = S.l - 14, R = S.r + 14; g.fillStyle = NIGHT; g.beginPath(); g.moveTo(X, S.t - 14); g.lineTo(R, S.t - 14); g.lineTo(R, a); g.quadraticCurveTo(0, b, X, a); g.closePath(); g.fill(); g.beginPath(); g.moveTo(X, HIGH + 90); g.lineTo(R, HIGH + 90); g.lineTo(R, c); g.quadraticCurveTo(0, d, X, c); g.closePath(); g.fill(); };

  /* a round eye with a lid. s -1 left, 1 right. e: x y r, look [x, y], pupil share of r, lid 0 open .. 1 shut, ang + angry - pleading, low 0..1 the cheek comes up.
     c: white, lid, ink, iris, slit (a cat's) */
  function peep(g, s, e, c = {}) {
    const { x, y, r } = e, ink = c.ink || NIGHT, white = c.white || BONE, ry = r * (e.tall || 1), lid = clamp(e.lid || 0), rim = c.rim === undefined ? 3.4 : c.rim, skin = c.lid || ink;
    if (rim) dot(g, x + 0.8, y + 0.8, r + rim, ry + rim, ink); if (lid > 0.96) { if (rim || skin !== ink) dot(g, x, y, r + rim * 0.2, ry + rim * 0.2, skin); line(g, [[x - r * 0.96, y + ry * 0.12, 1], [x, y + ry * 0.5, 4], [x + r * 0.96, y + ry * 0.12, 1]], skin === ink ? white : ink); return; }
    if (rim || skin !== ink) dot(g, x, y, r, ry, skin);
    const h = y - ry + 2 * ry * lid, a = (e.ang || 0) * ry * s, low = e.low > 0.02 ? y + ry * (1.1 - e.low) : 0, over = lid > 0.02 || Math.abs(a) > 0.5, sag = ry * 0.12;
    g.save(); g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.clip(); g.beginPath(); if (over) { g.moveTo(x - r * 1.2, h + a); g.quadraticCurveTo(x, h + sag, x + r * 1.2, h - a); } else { g.moveTo(x - r * 1.2, y - ry * 1.2); g.lineTo(x + r * 1.2, y - ry * 1.2); } if (low) { g.lineTo(x + r * 1.2, low + 5); g.quadraticCurveTo(x, low - 8, x - r * 1.2, low + 5); } else { g.lineTo(x + r * 1.2, y + ry * 1.2); g.lineTo(x - r * 1.2, y + ry * 1.2); } g.closePath();
    g.save(); g.clip(); g.fillStyle = white; g.fillRect(x - r - 1, y - ry - 1, r * 2 + 2, ry * 2 + 2);
    const p = Math.max(1.4, r * (e.pupil || 0.46)), px = x + (e.look ? e.look[0] : 0) * (r - p * 0.7), py = y + (e.look ? e.look[1] : 0) * (ry - p * 0.7); if (c.iris) { dot(g, px, py, p * 1.75 + 1.6, p * 1.75 + 1.6, ink); dot(g, px, py, p * 1.75, p * 1.75, c.iris); } dot(g, px, py, c.slit ? p * c.slit : p, c.slit ? p * 1.5 : p, ink); if (p > 2.6) dot(g, px - p * 0.36, py - p * 0.4, p * 0.3, p * 0.32, white); g.restore();
    if (over && skin !== ink) line(g, [[x - r * 1.05, h + a * 0.9, 2.6], [x, h + ry * 0.06, 3.6], [x + r * 1.05, h - a * 0.9, 2.6]], ink); if (low && skin !== ink) line(g, [[x - r, low + 4, 1.4], [x, low - 2, 3.2], [x + r, low + 4, 1.4]], ink); g.restore();
  }
  /* a drop that is not there before it can be seen */
  const drip = (g, x, y, r, ...o) => { if (r > 1.8) F.drop(g, x, y, r, ...o); };
  /* the money of this school: a wrapped mint */
  function sweet(g, x, y, r, turn = 0) {
    at(g, x, y, turn, r / 10, () => { for (const s of [-1, 1]) { quad(g, [s * 7, 0, s * 20, -9, s * 16.4, 0, s * 20, 9], NIGHT); quad(g, [s * 8, 0, s * 17, -5.6, s * 14, 0, s * 17, 5.6], HOT); } dot(g, 0.5, 0.5, 12, 12, NIGHT); dot(g, 0, 0, 9.4, 9.4, BONE); g.fillStyle = HOT;
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 6 - Math.sin(a) * 3, Math.sin(a) * 6 + Math.cos(a) * 3, Math.cos(a) * 9.4, Math.sin(a) * 9.4); g.arc(0, 0, 9.4, a, a + 0.8); g.fill(); } });
  }
  /* contraband: a detention slip, folded round something it should not be folded round */
  function parcel(g, x, y, turn, s) {
    at(g, x, y, turn, s, () => { quad(g, [-17, -13, 16, -16, 20, 14, -14, 18, -19, 4], NIGHT); quad(g, [-14.6, -10.6, 14, -13, 16.6, 11.4, -12.4, 15, -16, 3.6], SUN); quad(g, [4, -12.2, 14, -13, 16.6, 11.4, 7, 12.6, 10, 0], NIGHT); line(g, [[-15.6, 2.6, 2], [0, 0, 3.6], [15.4, -1.6, 2]], HOT); line(g, [[-2, -11.6, 2], [0, 1, 3.6], [2.4, 13.4, 2]], HOT);
      for (const s of [-1, 1]) line(g, [[0, 0, 3], [s * 8, -9, 3.4], [s * 11, -1, 3], [0, 0.6, 2]], HOT); });
  }
  /* a bang: a star with an ink rim, no two points alike. ink null: no rim. n points */
  function bang(g, x, y, r, sd, col, ink = NIGHT, n = 11) {
    const R = rnd(sd), L = []; for (let i = 0; i < n; i++) L.push(0.86 + 0.3 * R(), 0.52); const P = (k) => { g.beginPath(); L.forEach((l, i) => { const a = i / (n * 2) * TAU + 0.2, d = l * r + (i % 2 ? k * 0.6 : k * 1.9); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }); g.closePath(); };
    if (ink) { P(Math.min(5, 1.6 + r * 0.09)); g.fillStyle = ink; g.fill(); } P(0); g.fillStyle = col; g.fill();
  }

  /* a very small fist round something upright at x 0: F.hold.shaft for people who are too small for it. A left hand, scale x by -1 for a right one. thing(g) is what goes through it */
  function mite(g, fill, ink, thing) {
    dot(g, 5, 0.4, 6.6, 7.6, ink); dot(g, 5, 0.4, 5.2, 6.2, fill); for (const [w, c] of [[5.4, ink], [2.8, fill]]) line(g, [[7, -4, w], [2, -8, w], [-5.6, -7.2, w * 0.8]], c, w); thing(g); for (let i = 3; i >= 0; i--) { const y = -4.8 + i * 3.4, x = i === 3 ? -2.6 : -4; for (const [w, c] of [[5, ink], [2.6, fill]]) line(g, [[8, y, w], [x, y, w], [x - 1.2 - (w > 3 ? 0.8 : 0), y, w * 0.6]], c, w); }
  }

  // ============================================================ 1 B4 HAS BEEN STUCK SINCE SPRING. He counts the days on the glass
  const LIME = '#b9ef1d';
  /* the machine is bigger at the top: it is taller than you. x of a point at height y (0 the floor, -300 the roof) */
  const loom = (x, y) => x * (0.94 - y * 0.00032);
  const LP = (...q) => { let s = ''; for (let i = 0; i < q.length; i += 2) s += `${loom(q[i], q[i + 1]).toFixed(1)},${q[i + 1]}! `; return s; };
  scene('vending', {
    picks: ['pay', 'shake'], dur: [1.15, 1.3], eye: (q) => (q.pick < 0 ? 120 : q.won || q.pick === 0 ? lerp(120, 214, smooth(0.42, 0.66, q.u)) : lerp(120, 160, smooth(0.5, 0.74, q.u))),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // lockers in the dark. Only the side that faces the machine gets any light
        for (let i = 0; i < 4; i++) { const x = -250 + i * 46; quad(g, [x + 18, -70, x + 45, -70, x + 45, 273, x + 18, 273], TEAL); quad(g, [x + 41, -70, x + 45, -70, x + 45, 273, x + 41, 273], LIME); dark(g, [x + 8, -70, x + 20, -70, x + 22, 60, x + 19, 150, x + 21, 275, x + 8, 275], { len: [3, 11], w: 7 }); for (let j = 0; j < 3; j++) quad(g, [x + 23, 42 + j * 11, x + 36, 42 + j * 11, x + 36, 47 + j * 11, x + 23, 47 + j * 11], NIGHT); dot(g, x + 29, 158, 3.4, 5.4, NIGHT); }
        for (let i = 0; i < 3; i++) quad(g, [152 + i * 46, -70, 163 + i * 46, -70, 163 + i * 46, 273, 152 + i * 46, 273], TEAL); for (let i = 0; i < 3; i++) dark(g, [160 + i * 46, -70, 176 + i * 46, -70, 176 + i * 46, 275, 161 + i * 46, 275], { len: [2, 7] });
        // what else stands in this hallway: a fountain nobody drinks from, a sign for when it is wet, and the lamp that gave up. The machine only catches their edges
        quad(g, [-250, -12, 250, -30, 250, -24, -250, -6], GLOOM); quad(g, [-110, -14, 40, -20, 44, -8, -112, -2], GLOOM); quad(g, [152, 166, 236, 162, 236, 184, 226, 198, 222, 270, 176, 270, 172, 200, 152, 186], NIGHT); quad(g, [157, 170, 236, 167, 236, 182, 224, 194, 174, 196, 157, 184], GLOOM); quad(g, [178, 200, 218, 198, 216, 268, 181, 268], GLOOM2); quad(g, [157, 170, 236, 167, 236, 170, 157, 173], LIME); quad(g, [157, 172, 160, 172, 160, 185, 157, 184], LIME); line(g, [[170, 166, 4], [170, 156, 4], [178, 154, 4]], GLOOM); line(g, [[168.6, 166, 1.4], [168.6, 156, 1.6], [176, 152.6, 1]], LIME);
        fall(g, -40, 150, 190, 210, [[1, 0.36], [1.3, 0.46]]);
        // floor, and what light there is on it
        quad(g, [-250, 270, 250, 270, 250, 275, -250, 275], BONE); quad(g, [-250, 275, 250, 275, 250, 360, -250, 360], NIGHT);
        quad(g, [-86, 292, 70, 292, 10, 354, -230, 354], LIME); for (const [a, c] of [[-52, -160], [12, -62]]) quad(g, [a - 3, 290, a + 3, 290, c + 6, 356, c - 6, 356], NIGHT); fall(g, -50, 290, 84, 40, [[1, 0.4], [1.5, 0.5]], [-262, 276, 262, 364]); dark(g, [-250, -80, 250, -80, 250, 10, 60, 2, -90, 12, -250, 4], { len: [6, 24], w: 9 });
      }, all());
      Q.shelf = bake((g) => {
        const base = [-218, -157, -96], X = [-88, -47, -6, 36];
        for (const y of base) blot(LP(-118, y, 66, y - 1, 66, y + 6, -118, y + 7)).fill(g, NIGHT);
        SNACKS.forEach(([x, y, f]) => at(g, loom(x, y), y, 0, 1, f));
        for (const y of base) X.forEach((x0, i) => { const x = loom(x0, y); if (y > -157 || i < 3) for (const j of y === -157 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1]) ring(g, x + j * 7.2, y - 6.6, 5.8, 7.6, 3, NIGHT, 0.16); quad(g, [x - 9, y - 1, x + 9, y - 2, x + 9, y + 9.6, x - 9, y + 10], NIGHT); quad(g, [x - 7.2, y + 0.4, x + 7.2, y - 0.2, x + 7.2, y + 7.8, x - 7.2, y + 8.2], BONE); pen(g, 'ABC'[base.indexOf(y)] + (i + 1), x, y + 4.4, 9, 0, NIGHT, 'Thick'); });
        // days, in fives, scratched from the inside
        for (const [x, y, n] of [[-96, -211, 5], [-66, -209, 5], [-36, -212, 5], [-96, -191, 5], [-66, -189, 5], [-36, -190, 3]]) { for (let i = 0; i < Math.min(4, n); i++) line(g, [[x + i * 5.6, y - 1, 2], [x + i * 5.6 - 1.4, y + 15, 3.2]], NIGHT); if (n > 4) line(g, [[x - 6, y + 12, 2], [x + 22, y + 2, 3.2]], NIGHT); }
      }, [-124, -290, 76, -76]);
      Q.body = bake((g) => {
        form(LP(-118, 0, -118, -302, -140, -290, -140, -12), { w: [2, 5] }).draw(g, NIGHT, NIGHT); brush(`${loom(-140, -288)},-288,1.4 ${loom(-140, -150)},-150,3 ${loom(-140, -14)},-14,1.2`).fill(g, HOT);
        const f = form(LP(-120, 2, -119, -304, 0, -307, 124, -304, 124, 2), { w: [3.4, 10] }); f.draw(g, HOT, NIGHT);
        f.within(g, (g) => { quad(g, [109, -320, 170, -320, 170, 20, 97, 20], NIGHT); quad(g, [-130, -13, 130, -17, 130, 20, -130, 20], NIGHT); brush(`${loom(-114, -262)},-262,1 ${loom(-114, -140)},-140,3.6 ${loom(-114, -30)},-30,1`).fill(g, BONE); });
        // the sign on top
        form(LP(-112, -299, 114, -299, 114, -267, -112, -266), { w: [2.4, 5] }).draw(g, LIME, NIGHT); pen(g, 'SNACKS', -2, -283, 31, 0, NIGHT, 'Thick');
        // frame of the window
        form(LP(-115, -263, 60, -264, 60, -83, -115, -82), { w: [3, 5.4] }).draw(g, BONE, NIGHT); blot(LP(52, -263, 66, -265, 66, -79, -118, -79, -118, -88, 52, -89)).fill(g, NIGHT);
        // the numbers, the buttons, the slot
        form(LP(68, -262, 118, -262, 118, -238, 68, -238), { w: [2, 4] }).draw(g, NIGHT, NIGHT); quad(g, [70, -261, 119, -261, 118, -239, 70, -239], TEAL); quad(g, [72.6, -258.6, 119, -258.6, 118, -239, 72.6, -239], NIGHT); pen(g, 'B4', 95, -249, 21, 0, LIME, 'Thick');
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) form(`${71 + c * 14.6},${-231 + r * 12.6}! ${81.6 + c * 14.6},${-231 + r * 12.6}! ${81.6 + c * 14.6},${-222 + r * 12.6}! ${71 + c * 14.6},${-222 + r * 12.6}!`, { w: [1.4, 3] }).draw(g, r === 1 && c === 1 ? LIME : BONE, NIGHT);
        form('70,-188! 113,-188! 113,-161! 70,-161!', { w: [1.8, 4.4] }).draw(g, BONE, NIGHT); quad(g, [87, -184, 95.6, -184, 95.6, -165, 87, -165], NIGHT); quad(g, [75, -175, 83, -178.6, 83, -171.4], HOT); quad(g, [108, -175, 100, -178.6, 100, -171.4], HOT);
        // what the insurance made them put up
        form('64,-155! 117,-157! 116,-100! 65,-99!', { w: [2.4, 5] }).draw(g, SUN, NIGHT); at(g, 96, -104, -0.46, 1, () => { quad(g, [0, -40, 23, -40, 23, 0, 0, 0], NIGHT); quad(g, [4, -36, 14, -36, 14, -16, 4, -16], SUN); quad(g, [4, -10, 19, -10, 19, -5, 4, -5], SUN); });
        dot(g, 74, -122, 5, 5, NIGHT); line(g, [[74, -118, 4.6], [74, -109, 4.6]], NIGHT); line(g, [[74, -115, 3], [84, -119, 3]], NIGHT); line(g, [[74, -114, 3], [68, -107, 3]], NIGHT); for (const s of [-1, 1]) line(g, [[74, -110, 3.6], [74 + s * 5, -102, 3.2]], NIGHT);
        // the tray, and what people think of this machine
        form(LP(-106, -72, 42, -73, 42, -22, -106, -21), { w: [3, 6] }).draw(g, NIGHT, NIGHT);
        for (const [x, y, a, z] of [[78, -78, 0.5, 1], [96, -40, -0.35, 1.1], [62, -30, 1.1, 0.9]]) at(g, x, y, a, z, () => { blot('-6,-16 0,-19 6,-15 7,-4 4,3 -4,3 -7,-5').fill(g, BONE); blot('-5,7! 5,7! 5,14 0,17 -5,14').fill(g, BONE); for (const q of [-11, -4]) quad(g, [-6.6, q - 1.6, 6.6, q - 1.6, 6.6, q + 1.6, -6.6, q + 1.6], NIGHT); });
        g.globalCompositeOperation = 'destination-out'; blot(LP(-108, -257, 52, -258, 52, -90, -108, -89)).fill(g, '#000'); blot(LP(-100, -67, 36, -68, 36, -27, -100, -26)).fill(g, '#000');
      }, [-150, -320, 140, 12]);
      Q.flap = form(LP(-102, -69, 38, -70, 38, -26, -102, -25), { w: [2, 5] });
      // him
      Q.bag = form('-37,-50! -31,-43! -25,-51! -18,-44! -12,-52! -5,-45! 1,-53! 8,-45! 14,-52! 21,-44! 27,-51! 32,-43! 38,-49! 37,-32 42,-10 41,14 38,34 39,50! 32,44! 26,52! 19,45! 13,53! 6,46! 0,54! -7,46! -13,53! -20,45! -26,52! -32,44! -38,50! -37,32 -42,12 -42,-10 -37,-32', { w: [2.6, 7], shade: 0.7, step: 3 });
      Q.bagSh = shade('24,-60! 60,-60! 60,60! 18,60! 34,8');
      Q.bagLn = merge(brush('-38,-38,2 0,-41,3 38,-37,2'), brush('-37,38,2 0,41,3 38,37,2'), brush('-32,-38,1 -27,-30,3.4 -32,-22,1'), brush('-30,37,1 -23,29,3.4 -28,21,1'));
    },
    draw(g, t, q, Q) {
      const u = q.u, pay = q.pick === 0, shake = q.pick === 1, flat = shake && !q.won, hit = flat ? 0.74 : 9;
      if (flat && u >= hit) return under(g, t, u - hit, q, Q);
      /* hope, once every six seconds: the coil gives, he slides, and it takes him back */
      const c = ((q.clock + 2.2) % 6.2) / 6.2, sag = c < 0.5 ? c / 0.5 : 1, slip = c < 0.5 ? 0 : c < 0.8 ? spring(c, 0.5, 0.05, 2.4) : 1 - spring(c, 0.8, 0.06, 2.6), joy = clamp(slip) * q.still, sad = (c > 0.84 ? 1 : c < 0.16 ? 1 - c / 0.16 : 0) * q.still;
      const rock = shake ? track(u, [[0, 0], [0.1, 0.035], [0.22, -0.085], [0.38, 0.1], [0.54, flat ? -0.05 : -0.1], [0.7, flat ? 0 : 0.06], [0.84, -0.02], [0.94, 0]]) : 0, thud = pay ? 1 - part(u, 0.66, 0.9) : 0, tip = flat ? inCubic(part(u, 0.44, hit)) : 0;
      g.save(); if (shake) quake(g, t, Math.abs(rock) * 6); Q.back.draw(g); if (tip) { g.fillStyle = NIGHT; g.beginPath(); g.ellipse(20, 330, 170 + tip * 160, 26 + tip * 300, 0, 0, TAU); g.fill(); }
      g.translate(26, 306); if (rock) { const s = rock > 0 ? 1 : -1; g.translate(s * 110, 0); g.rotate(rock); g.translate(-s * 110, 0); } g.rotate(-0.035); if (tip) { g.translate(-14 * tip, 80 * tip); g.scale(1 + tip * 1.5, 1 + tip * 1.9); } if (pay && u > 0.66) g.translate(0, -5 * thud * Math.abs(Math.sin(u * 40)));
      // the light: it buzzes, and now and then it forgets
      const hum = !q.calm && ((t % 7.3) < 0.07 || ((t % 7.3) > 0.16 && (t % 7.3) < 0.21)); quad(g, [-112, -259, 55, -260, 53, -87, -106, -86], hum ? TEAL : LIME);
      Q.shelf.draw(g);
      // the one that comes out instead: C4, right under him
      const go = pay ? part(u, 0.18, 0.46) : 0, fall = pay ? inCubic(part(u, 0.46, 0.64)) : shake && q.won ? inCubic(part(u, 0.4, 0.58)) : 0, fall2 = shake && q.won ? inCubic(part(u, 0.56, 0.74)) : 0;
      if (fall < 1) parcel(g, 34 + rock * 60, -114 + go * 7 + fall * 60, rock * 2 + fall * 1.4, 1.02 + go * 0.2); if (shake && q.won && fall2 < 1) parcel(g, -46 + rock * 90, -116 + fall2 * 64, fall2 * -2 + rock * 2, 1.02);
      const turnC = go * 3; for (let j = 0; j < 3; j++) ring(g, 34 + ((j + 0.5 + turnC) % 3 - 1.5) * 7.2, -102.6, 5.8, 7.6, 3, NIGHT, 0.16);
      // B4
      const tum = shake ? smooth(0.2, 0.82, u) : 0, ang = lerp(-0.2 - sag * 0.05 - slip * 0.13 + rock * 1.4, shake && q.won ? 2.86 : -0.4, tum) + Math.sin(t * 2.1) * 0.012 + (joy > 0.5 ? Math.sin(t * 34) * 0.008 : 0), by = -174 + sag * 2 + slip * 9 + tum * 5, watch = pay && u > 0.2 && u < 0.8, done = pay && u > 0.86, dizzy = shake && u > 0.7;
      const look = dizzy ? [Math.cos(t * 9) * 0.6, Math.sin(t * 9) * 0.6] : watch ? [0.35, 0.95] : joy > 0.4 ? [Math.sin(t * 3) * 0.1, 0.75] : q.see(30, 130, [-0.06 + Math.sin(t * 0.7) * 0.05, 0.06]);
      at(g, 3, by, ang, 1.06, () => crisp(g, t, { look, lid: done ? 0.46 : sad * 0.2, brow: done ? 0.35 : joy > 0.4 ? -0.35 : -0.8, open: joy > 0.4 ? 0.8 : dizzy ? 1 : watch ? 0.6 : 0, curve: joy > 0.4 ? 1 : done ? 0 : -1, pupil: joy > 0.4 || watch ? 0.6 : 0.46, still: watch, bt: q.pick < 0 ? undefined : u < 1.1 ? 1 : t }, Q));
      // the loop that has him by the corner
      const gx = 34, gy = -144 + slip * 5; ring(g, gx, gy, 9, 16, 7, NIGHT, 0.24 + slip * 0.3); ring(g, gx - 0.4, gy - 0.4, 9, 16, 3, BONE, 0.24 + slip * 0.3);
      // glass
      quad(g, [-112, -224, -70, -260, -58, -260, -112, -202], BONE); quad(g, [-111, -192, -50, -260, -45, -260, -111, -183], BONE);
      Q.body.draw(g);
      // the tray
      const land = pay ? 0.64 : 0.58, open = pay || (shake && q.won) ? spring(u, land, 0.2, 3) * (u > land ? 1 : 0) : 0; quad(g, [-98, -67, 35, -68, 34, -27, -96, -26], NIGHT);
      g.save(); g.translate(0, -68); g.scale(1, 1 - open * 0.62); g.translate(0, 68); Q.flap.draw(g, TEAL, NIGHT); if (open < 0.5) pen(g, 'PUSH', -31, -46.4, 25, 0.01, BONE, 'Thick'); g.restore();
      if (open > 0.3) { const k = spring(u, land, 0.26, 2.6); parcel(g, -38, -32 - k * 9, -0.16 + 0.2 * (1 - k), 1.32 * k); if (shake && u > 0.74) parcel(g, 4, -30 - spring(u, 0.74, 0.24, 2.6) * 7, 0.34, 1.24); if (u < land + 0.16) for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.52, d = 44 + (u - land) * 160; line(g, [[-32 + Math.cos(a) * d, -42 + Math.sin(a) * d * 0.7, 5], [-32 + Math.cos(a) * (d + 22), -42 + Math.sin(a) * (d + 22) * 0.7, 1]], BONE); } }
      if (pay && u < 0.22) { const k = u / 0.22; sweet(g, lerp(-150, 91, outCubic(k)), lerp(-10, -175, k) - Math.sin(k * Math.PI) * 60, 13 - k * 6, u * 26); }
      g.restore();
    },
  });
  /* what else it sells. x, foot of the thing, how to draw it */
  const SNACKS = [
    [-88, -218, (g) => { const f = form('-15,-40! 15,-40! 12,-21 16,0! -16,0! -12,-21', { w: [1.4, 3.6] }); cut(g, f, TEAL, (g) => blot('5,-50! 20,-50! 20,6! 6,6! 10,-22').fill(g, NIGHT)); dot(g, -2, -22, 9, 9, BONE); pen(g, 'air', -2, -23, 10, -0.1, NIGHT); }],
    [-47, -218, (g) => { cut(g, form('-9,-41! 10,-41! 10,0! -9,0!', { w: [1.4, 3.6] }), HOT, (g) => { quad(g, [-12, -34, 14, -40, 14, -30, -12, -24], SUN); quad(g, [-12, -18, 14, -24, 14, -14, -12, -8], SUN); quad(g, [5, -60, 14, -60, 14, 6, 6, 6], NIGHT); }); }],
    [-6, -218, (g) => { cut(g, form('-12,-36 0,-40 12,-36 12,-3 0,1 -12,-3', { w: [1.4, 3.6] }), BONE, (g) => { quad(g, [-14, -27, 14, -29, 14, -12, -14, -10], HOT); quad(g, [5, -50, 16, -50, 16, 6, 6, 6], NIGHT); }); line(g, [[-10, -34, 1.4], [0, -32, 3], [10, -34, 1.4]], NIGHT); }],
    [36, -218, (g) => { cut(g, form('-13,-31! 13,-31! 11,0! -11,0!', { w: [1.4, 3.6] }), SUN, (g) => quad(g, [5, -50, 16, -50, 16, 6, 6, 6], NIGHT)); line(g, [[-6, -31, 3], [-5, 0, 3]], NIGHT); line(g, [[1, -31, 3], [1, 0, 3]], NIGHT); }],
    [-88, -96, (g) => { cut(g, form('-16,-2! -17,-20 -14,-28! -4,-27! 2,-18 14,-13 18,-4 17,0! -15,1!', { w: [1.4, 3.6] }), HOT, (g) => { quad(g, [-20, -6, 22, -6, 22, 6, -20, 6], BONE); quad(g, [-14, -20, -4, -22, -6, -14, -16, -12], NIGHT); }); line(g, [[-20, -6, 3], [19, -6, 3]], NIGHT); for (const d of [0, 7]) line(g, [[-3 + d, -19 + d, 3], [4 + d, -23 + d, 3]], BONE); }],
    [-47, -96, (g) => { cut(g, form('0,-40 11,-24 12,-12 6,-3 0,-1 -7,-3 -12,-12 -11,-24', { w: [1.4, 3.6] }), BONE, (g) => blot('8,-46! 20,-46! 20,6! -4,6! 7,-8 9,-20').fill(g, NIGHT)); line(g, [[-12, -27, 3], [-6, -21, 3, 1], [-1, -27, 3, 1], [4, -20, 3, 1], [9, -25, 1.6]], NIGHT); }],
    [-6, -96, (g) => { cut(g, form('0,-47! 9,-37 11,-25 4,-11! 9,-2! 0,-5 -9,-2! -4,-11! -11,-25 -9,-37', { w: [1.4, 3.6] }), TEAL, (g) => { blot('2,-60! 20,-60! 20,4! 2,4! 5,-26').fill(g, NIGHT); }); line(g, [[-8, -38, 3], [-2, -31, 3]], BONE); line(g, [[-2, -38, 3], [-8, -31, 3]], BONE); }],
  ];
  /* a bag of something, and it knows. o: look, lid, brow - pleading + fed up, open 0..1 mouth, curve + smile, pupil */
  function crisp(g, t, o, Q) {
    cut(g, Q.bag, HOT, (g) => { quad(g, [-44, -40, 44, -39, 44, -60, -44, -60], SUN); quad(g, [-44, 39, 44, 40, 44, 62, -44, 62], SUN); Q.bagSh.fill(g, NIGHT); Q.bagLn.fill(g, NIGHT); line(g, [[-35, -28, 0.8], [-37.4, -6, 3.4], [-35, 14, 0.8]], BONE); });
    const bl = o.still ? 0 : blink(o.bt === undefined ? t : o.bt, 3.7, 1), lid = clamp(Math.max(o.lid, bl)), pr = o.pupil;
    peep(g, -1, { x: -15, y: -10, r: 13.4, tall: 1.14, look: o.look, pupil: pr, lid, ang: o.brow > 0 ? o.brow : 0 }, { lid: HOT }); peep(g, 1, { x: 15, y: -11, r: 14.4, tall: 1.14, look: o.look, pupil: pr, lid, ang: o.brow > 0 ? o.brow : 0 }, { lid: HOT });
    for (const s of [-1, 1]) { const x = s * 15, y = -31 - (o.brow < 0 ? 1.5 : -3), a = o.brow * 9; line(g, [[x - s * 10, y + a * 0.8, 3], [x, y - 1.5, 5.4], [x + s * 11, y - a * 0.7, 1.6]], NIGHT); }
    // a nose, flat against the glass
    ring(g, 0, 8, 7, 4.6, 3, NIGHT);
    const w = 11, c = o.curve; if (o.open > 0.05) { dot(g, 0, 23, 9 * (0.7 + o.open * 0.3), 3 + o.open * 6.4, NIGHT); dot(g, 0, 26 + o.open * 2, 5, 1 + o.open * 2.6, SUN); } else line(g, [[-w, 22 - c * 4, 1.6], [-w * 0.4, 22 + c * 2 + Math.sin(t * 9) * 0.4, 3.8], [w * 0.5, 22 + c * 2 - Math.sin(t * 9) * 0.4, 3.8], [w, 22 - c * 4, 1.6]], NIGHT);
    if (c < 0) line(g, [[-6, 32, 1], [0, 30, 3], [6, 32, 1]], NIGHT);
  }
  /* it is dark under a vending machine. There are two of you now */
  function under(g, t, u, q, Q) {
    g.fillStyle = NIGHT; g.fillRect(S.l - 9, S.t - 9, S.r - S.l + 18, S.b - S.t + 18); if (u < 0.09) { bang(g, 0, 170, 260, 5, BONE, null, 13); bang(g, 0, 170, 150, 8, NIGHT, null, 11); return; }
    const on = q.calm || u > 0.34 ? !((t % 5.1) < 0.06) || q.calm : u > 0.16 && u < 0.24, k = 1 - part(u, 0.09, 0.5); g.save(); quake(g, t, k * 1.6); g.translate(0, 172); g.rotate(-0.16);
    quad(g, [-176, -112, 158, -140, 186, 104, -150, 134], on ? LIME : TEAL); quad(g, [-176, 96, 186, 66, 188, 82, -174, 112], NIGHT); quad(g, [-190, -96, 190, -126, 190, -112, -190, -82], NIGHT);
    at(g, 4, 2 + Math.sin(t * 1.4) * 1.5, 0.05, 2.34, () => crisp(g, t, { look: [Math.sin(t * 0.8) * 0.06, 0], lid: 0.02, brow: -0.5, open: 0, curve: u > 0.4 ? 0.8 : -0.4, pupil: 0.5, still: u < 0.55 }, Q));
    // the glass did not enjoy it either
    for (const [a, l, sd] of [[-2.6, 124, 1], [-1.6, 96, 2], [-0.6, 138, 3], [0.7, 124, 5], [2.3, 112, 7]]) { const R = rnd(sd), P = [[-52, -46, 11, 1]]; let x = -52, y = -46, b = a; for (let i = 1; i < 4; i++) { b += (i % 2 ? 1 : -1) * R.range(0.3, 0.7); x += Math.cos(b) * l / 3; y += Math.sin(b) * l / 3; P.push([x, y, [0, 7, 4.4, 1][i], 1]); } line(g, P.map((z) => [z[0] + 1.6, z[1] + 1.8, z[2] + 5, 1]), NIGHT); line(g, P, BONE); }
    g.restore();
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + hash(i) * 0.3, d = 140 + (i % 4) * 14 + outCubic(part(u, 0.09, 0.56)) * (26 + (i % 3) * 18), r = (5 + (i * 5) % 11) * (1 - part(u, 0.12, 0.46 + (i % 3) * 0.06)); if (r > 2) { dot(g, Math.cos(a) * d * 1.1 + 2, 172 + Math.sin(a) * d * 0.9 + 2, r + 3, r + 3, NIGHT); dot(g, Math.cos(a) * d * 1.1, 172 + Math.sin(a) * d * 0.9, r, r, BONE); } }
  }

  // ============================================================ 2 LOST AND FOUND. Nobody has asked for him yet
  const ROSE = '#f0218b';
  /* any knickknack, as large as you like. A gap in the drawings shows as a parcel */
  function thing(g, id, x, y, size, t, turn = 0) { at(g, x, y, turn, 1, () => { if (BT.Icons && BT.IconArt && BT.IconArt[id]) BT.Icons.draw(g, id, 0, 0, size, { palette: 'color', t }); else parcel(g, 0, 0, 0, size / 40); }); }
  scene('lostfound', {
    picks: ['take', 'dig'], dur: [1.2, 1.3], eye: (q) => (q.pick === 0 ? lerp(166, 200, smooth(0.5, 0.75, q.u)) : 166),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = ROSE; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // far back: a rail with hooks, and on every hook something that was a present once
        { const D = '#b3115f', H = (str) => blot(str).fill(g, D); quad(g, [-250, 46, 250, 40, 250, 47, -250, 53], D); for (const x of [-64, -22, 24, 66, 112, 158, 204]) line(g, [[x, 44, 4], [x + 1, 56, 4], [x + 7, 58, 2]], D);
          H('-78,56! -52,56! -48,86 -52,112! -60,112! -64,90 -68,112! -78,112! -82,84'); H('12,58! 36,58! 42,76 36,104! 30,128 24,140 18,128 12,104! 6,78'); line(g, [[24, 138, 4], [25, 154, 5], [33, 156, 3]], D); H('54,58! 78,56! 84,70 104,96! 92,102! 82,88! 84,128! 50,130! 52,90! 42,106! 32,98! 50,68'); H('150,60! 168,60! 174,80 172,120! 180,138! 146,138! 152,118! 146,80'); }
        fall(g, -96, 62, 132, 124, [[1, 0.3], [1.5, 0.42], [2.1, 0.5]]); dark(g, [-260, -60, 260, -60, 260, 26, 110, 10, -20, 14, -150, 2, -260, 8], { len: [6, 26], w: 9 }); dark(g, [186, -60, 260, -60, 260, 270, 210, 270, 194, 170, 200, 70], { len: [8, 34], w: 10 }); dark(g, [-260, -60, -196, -60, -206, 40, -224, 130, -212, 270, -260, 270], { len: [8, 30], w: 10 }); quad(g, [-260, 262, 260, 262, 260, 360, -260, 360], NIGHT);
        // shelves of things that nobody came back for, with a label on every one
        for (const [x0, x1, y] of [[-236, -92, 118], [-236, -112, 204]]) { quad(g, [x0, y, x1, y, x1, y + 9, x0, y + 9], NIGHT); for (const x of [x0 + 24, x1 - 16]) quad(g, [x, y + 8, x + 7, y + 8, x, y + 26], NIGHT); }
        const K = (str) => blot(str).fill(g, NIGHT);
        K('-196,118! -194,92 -180,84 -166,92 -164,118!'); ring(g, -180, 100, 24, 24, 5, NIGHT); K('-188,122! -172,122! -170,116! -190,116!');                    // a globe
        K('-148,118! -150,84! -140,72! -118,70! -114,84 -100,100 -96,118!'); K('-152,70! -118,64! -118,74! -150,80!');                              // a boot
        K('-190,204! -188,176! -170,170! -168,160! -156,160! -154,170! -136,176! -134,204!');                                                       // a jar
        for (const [x, y, a] of [[-170, 130, 0.1], [-122, 131, -0.14], [-160, 216, 0.12]]) { at(g, x + 2, y + 4, a, 1, () => { quad(g, [-8, -8, 0, -12, 8, -8, 8, 9, -8, 9], NIGHT); quad(g, [-6, -7, 0, -9.6, 6, -7, 6, 7, -6, 7], BONE); line(g, [[-3.6, 1, 3], [3.6, 1, 3]], NIGHT); }); }
      }, all());
      Q.shade = blot('-86,250! -88,80 -64,-40 -44,-70! -62,-82! -35,-88! -38,-128! -14,-130! 4,-180! 20,-130! 37,-128! 35,-88! 64,-80! 46,-70! 72,-36 94,80 92,250!');
      // ---- the hats. 0,0 is between his eyes
      Q.crown = form('-60,-28! -65,-52 -46,-70 0,-76 46,-70 65,-52 60,-28! 0,-34', { w: [2.6, 7], shade: 0.7 });
      Q.fur = form('-72,-24 -81,-38! -74,-41 -77,-54! -60,-52 -54,-61! -42,-53 -32,-61! -20,-53 -6,-60! 4,-53 18,-60! 26,-52 42,-60! 48,-52 65,-56! 66,-47 81,-46! 74,-35 80,-21! 66,-20 58,-10! 42,-19 28,-11! 16,-20 2,-12! -10,-20 -24,-11! -36,-19 -52,-10! -60,-19', { w: [2.2, 5.6], step: 3 }); Q.furLn = merge(...['-50,-46,1 -46,-35,4 -49,-25,1', '-12,-46,1 -11,-35,4 -14,-25,1', '24,-45,1 26,-35,4 23,-25,1'].map((q) => brush(q))); Q.furSh = shade('46,-70! 90,-66! 90,0! 48,0! 58,-19 52,-39');
      const flap = (s) => form(`${s * 54},-34! ${s * 78},-26 ${s * 92},6 ${s * 88},42! ${s * 82},40 ${s * 79},57! ${s * 71},53 ${s * 63},63! ${s * 57},51 ${s * 47},51! ${s * 50},16 ${s * 52},-10!`, { w: [2.2, 5.6], shade: s < 0 ? 1.6 : 0.7, step: 3 });
      Q.flapL = flap(-1); Q.flapR = flap(1); Q.flapLn = brush('-68,-8,1 -74,14,4 -69,36,1'); Q.flapSh = shade('72,-40! 104,-40! 104,70! 56,70! 68,44 64,8');
      Q.tall = form('-37,2! -34,-16 -39,-41! 0,-46 37,-43! 32,-18 36,0! 0,7', { w: [2, 5] }); Q.tallHi = brush('-29,-40,1 -25,-28,5 -28,-17,1'); Q.brim = form('-58,0 -48,-7 0,2 48,-9 58,-3 44,11 0,16 -44,13', { w: [2, 5] });
      Q.cone = form('-19,4! 1,-36! 20,2! 0,9', { w: [2, 5.4] }); Q.coneSh = shade('2,-40! 28,6! 8,14!');
      // ---- scarf, coat
      Q.loop = form('-66,34 -60,18 -30,25 0,27 30,25 60,17 67,34 62,52 32,62 0,65 -32,62 -62,53', { w: [2.4, 6.4] }); Q.loop2 = form('-80,68 -72,50 -34,60 0,63 36,59 74,49 82,67 76,92 36,104 0,107 -38,104 -76,93', { w: [2.4, 7] });
      Q.str = ['-52,10! -39,10! -43,74! -56,74!', '-23,10! -8,10! -10,78! -25,78!', '8,10! 23,10! 25,78! 10,78!', '39,10! 53,10! 58,74! 45,74!'].map((q) => blot(q)); Q.str2 = ['-66,44! -51,44! -55,112! -70,112!', '-35,48! -18,48! -20,116! -37,116!', '-4,48! 12,48! 14,116! -2,116!', '29,48! 44,48! 48,114! 33,114!', '59,44! 74,44! 78,110! 65,110!'].map((q) => blot(q));
      Q.loopSh = shade('40,0! 96,0! 96,124! 48,124!');
      Q.coat = form('-70,70 -104,92 -118,130 -122,190! 122,190! 118,130 104,92 70,70 0,60', { w: [2, 5] });
      // ---- hands. One of them is for a hot tray
      Q.mitten = form('-19,17! -21,-6 -15,-24 1,-31 14,-23 20,-4 18,17! 0,20', { w: [2, 5.6] }); Q.mitThumb = form('16,6! 14,-8 26,-20 34,-13 30,2 18,14!', { w: [2, 4.8] }); Q.cuff = form('-21,15! 20,15! 21,29! -22,29!', { w: [2, 4.6] });
      Q.oven = form('-24,20! -27,-10 -20,-33 0,-41 19,-33 26,-10 23,20! 0,23', { w: [2, 6] }); Q.ovThumb = form('-20,8! -20,-10 -34,-22 -42,-12 -36,4 -22,16!', { w: [2, 5] });
      Q.boot = form('-15,14! -16,-8 -14,-22! 6,-26 26,-24 32,-14 26,-6 14,-4! 14,14!', { w: [2, 5.4] });
      // ---- the box, and what else is in it
      Q.junk = bake((g) => {
        // left: an umbrella, a stick. right: a racket somebody has served with
        const U = (w, c) => { brush(`-118,250,${w} -132,170,${w} -139,132,${w}`).fill(g, c); brush(`-139,134,${w} -142,112,${w} -157,106,${w} -165,120,${w * 0.8}`).fill(g, c); }; U(17, NIGHT); U(9.4, HOT); brush('-136,130,.8 -139,114,2.6 -150,108,.8').fill(g, BONE); form('-128,262! -134,196! -150,188! -146,176 -120,172 -106,184! -112,192! -100,258!', { w: [2, 5.4] }).draw(g, TEAL, NIGHT); brush('-122,186,1 -114,220,3.6 -112,250,1').fill(g, NIGHT); brush('-134,190,1 -128,220,3 -124,250,1').fill(g, NIGHT);
        const H = (w, c) => { brush(`120,262,${w} 138,206,${w} 144,186,${w}`).fill(g, c); }; H(17, NIGHT); H(9, SUN); at(g, 156, 142, 0.34, 1, () => { ring(g, 0, 0, 25, 34, 16, NIGHT); ring(g, 0, 0, 25, 34, 8, SUN); g.save(); g.beginPath(); g.ellipse(0, 0, 21, 30, 0, 0, TAU); g.clip(); for (const x of [-10, 0, 10]) line(g, [[x, -34, 3], [x, 34, 3]], NIGHT); for (const y of [-20, -7, 6, 19]) line(g, [[-26, y, 3], [26, y, 3]], NIGHT); quad(g, [-7, -16, 1, -10, 9, -17, 8, -4, 16, 2, 7, 6, 5, 16, -3, 8, -13, 9, -7, -2], ROSE); g.restore(); });
      }, [-180, 90, 200, 262]);
      Q.box = bake((g) => {
        const pile = (str, c, o) => { const f = form(str, Object.assign({ w: [2, 5.6] }, o)); f.draw(g, c, NIGHT); return f; };
        // the clothes on top
        pile('-152,262! -150,240 -128,228 -104,232 -92,246 -88,262!', BONE).within(g, (g) => { for (let i = 0; i < 6; i++) dot(g, -140 + i * 11, 240 + (i % 2) * 9, 3.4, 3.4, HOT); }); pile('84,262! 88,242 104,230 126,232 144,240 150,262!', HOT).within(g, (g) => { for (let i = 0; i < 4; i++) quad(g, [92 + i * 16, 220, 99 + i * 16, 220, 103 + i * 16, 270, 95 + i * 16, 270], BONE); });
        pile('40,264! 44,244 62,237 80,241 94,250 96,264!', TEAL); 
        // flaps, then the front
        pile('-150,252! -204,262! -226,296! -168,290!', SUN, { w: [2.4, 6] }).within(g, (g) => { blot('-240,280! -150,268! -150,310! -240,310!').fill(g, NIGHT); }); pile('150,252! 206,266! 224,300! 166,290!', SUN, { w: [2.4, 6] }).within(g, (g) => { blot('176,240! 240,240! 240,320! 190,320!').fill(g, NIGHT); });
        const f = form('-152,252! 0,255 152,251! 146,360! -146,360!', { w: [3, 8] }); cut(g, f, SUN, (g) => quad(g, [106, 240, 170, 240, 170, 370, 88, 370], NIGHT));
        pen(g, 'LOST', -58, 296, 41, -0.025, NIGHT, 'Thick'); line(g, [[-112, 317, 2], [-60, 314, 5], [-2, 315, 1.6]], HOT);
      }, [-232, 222, 232, 344]);
      Q.teethT = form('-17,2! -18,-10 -8,-17 8,-17 18,-10 17,2!', { w: [1.8, 4.4] }); Q.teethB = form('-17,-1! 17,-1! 16,10 8,15 -8,15 -16,10', { w: [1.8, 4.4] });
    },
    draw(g, t, q, Q) {
      const u = q.u, take = q.pick === 0, dig = q.pick === 1, sw = Math.sin(t * 1.1) * 0.09, id = dig ? (u > 0.8 ? q.got || q.item || 'whoopee' : null) : q.item || q.got || 'stopwatch';
      g.save(); Q.back.draw(g);
      /* now and then the teeth have something to say, and he looks round. Then he remembers you */
      const c = q.clock % 6.4, chat = q.pick < 0 && c > 4 && c < 5.1 ? 1 : 0, glance = smooth(4.1, 4.25, c) * (1 - smooth(5.3, 5.45, c)) * q.still, wary = (smooth(5.6, 5.8, c) + (1 - smooth(1.1, 1.4, c)) * (q.clock > 6 ? 1 : 0)) * q.still;
      // how far he is out of the box: 0 all the way, 1 gone
      const sink = dig ? track(u, [[0, 0], [0.12, -0.05], [0.3, 1, true], [0.78, 1], [0.92, 0, true]]) : 0, duck = dig ? (u < 0.12 ? u / 0.12 : u > 0.78 ? -spring(u, 0.8, 0.22, 3) + 1 : 0) : 0, breathe = Math.sin(t * 1.9) * 1.6, X = -28, Y = 174 + breathe + sink * 190 - (take ? 6 * spring(u, 0.1, 0.2) * (1 - part(u, 0.62, 0.8)) : 0);
      // his shadow does not quite believe in him either
      at(g, X + 98 - sw * 170, Y + 16, sw * 0.5, 1.04, () => Q.shade.fill(g, NIGHT));
      { const a = sw * 0.9; at(g, -112, -20, -a, 1, () => { line(g, [[0, 0, 3], [0, 38, 3.4]], NIGHT); quad(g, [-7, 36, 7, 36, 8, 48, -8, 48], NIGHT); dot(g, 0.8, 58, 14.6, 15.6, NIGHT); dot(g, 0, 57, 11, 12, BONE); line(g, [[-5, 48, 3], [-3.4, 57, 3, 1], [0, 51, 3, 1], [3.4, 57, 3, 1], [5, 48, 3]], HOT); for (let i = 0; i < 9; i++) { const b = i / 9 * TAU + 0.35; if (Math.sin(b) < -0.72) continue; line(g, [[Math.cos(b) * 21, 57 + Math.sin(b) * 21, 1], [Math.cos(b) * 27, 57 + Math.sin(b) * 27, 4], [Math.cos(b) * (34 + (i % 2) * 6), 57 + Math.sin(b) * (34 + (i % 2) * 6), 0.8]], BONE); } }); }
      Q.junk.draw(g);
      const lean = noise1(t * 0.5, 9) * 0.03 + glance * 0.05 + (take ? 0.05 * part(u, 0.1, 0.3) * (1 - part(u, 0.6, 0.7)) * Math.sin(u * 60) : 0);
      if (sink < 0.99) at(g, X, Y, 0, 0.9, () => {
        Q.coat.draw(g, NIGHT, NIGHT);
        g.save(); g.rotate(lean); cut(g, Q.loop2, TEAL, (g) => { Q.str2.forEach((b) => b.fill(g, BONE)); Q.loopSh.fill(g, NIGHT); });
        // a face, probably
        dot(g, 0, 4, 62, 38, NIGHT); dot(g, -2, 4, 53, 33, BONE); blot2(g, [24, -34, 70, -34, 70, 40, 34, 40, 46, 26, 48, 4, 42, -20], NIGHT); const wet = take ? part(u, 0.2, 0.4) : 0, happy = dig && u > 0.8 ? 1 : 0, bl = q.pick < 0 ? blink(t, 3.3, 0.4) : 0, lid = Math.max(bl, wary * 0.36), L = q.pick < 0 ? (glance > 0.02 ? [lerp(0, 0.8, glance), lerp(0.05, 0.6, glance)] : q.see(X, Y, [Math.sin(t * 0.6) * 0.06, 0.05])) : take ? (u < 0.16 ? [0, 0.9] : u < 0.66 ? [0, 0.35] : [0, 0.7 * (1 - part(u, 0.9, 1))]) : [0, 0.1];
        for (const s of [-1, 1]) peep(g, s, { x: s * 23, y: 3, r: 17.5 + wet * 2, tall: 1.12, look: L, pupil: 0.44 + wet * 0.2 + happy * 0.12, lid, ang: wary * 0.22 - wet * 0.3, low: Math.max(wary * 0.24, happy * 0.42) }, { rim: 3.6, lid: BONE }); dot(g, 0.6, 17.6, 8.6, 6.8, NIGHT); dot(g, 0, 17, 6, 4.6, HOT); if (wet) for (const s of [-1, 1]) dot(g, s * 23 + 6, 12, 3.4, 2.6, BONE);
        cut(g, Q.loop, TEAL, (g) => { Q.str.forEach((b) => b.fill(g, BONE)); Q.loopSh.fill(g, NIGHT); });
        // everybody else's hats
        const up = wet * 4 - wary * 6 + glance * 2, H = (i) => Math.sin(t * 1.5 - i * 0.55) * 0.028 * i + sw * 0.1 * i + duck * 0.1 * i;
        g.translate(0, -up); Q.flapR.draw(g, HOT, NIGHT); Q.flapR.within(g, (g) => Q.flapSh.fill(g, NIGHT)); Q.flapL.draw(g, HOT, NIGHT); Q.flapLn.fill(g, NIGHT); Q.crown.draw(g, NIGHT, NIGHT);
        at(g, -3 + H(1) * 60, -73 - duck * 8, H(1) - 0.1, 1, () => { cut(g, Q.tall, NIGHT, (g) => { quad(g, [-50, -15, 50, -17, 50, -5, -50, -3], SUN); Q.tallHi.fill(g, BONE); }); Q.brim.draw(g, NIGHT, NIGHT);
          at(g, 5 + H(2) * 50, -45 - duck * 12, H(2) + 0.12, 1, () => { cut(g, Q.cone, SUN, (g) => { for (const [x, y] of [[-10, -3], [-1, -17], [5, 1], [-2, 6], [2, -29]]) dot(g, x, y, 3.8, 3.8, ROSE); Q.coneSh.fill(g, NIGHT); });
            const w = 16 * Math.abs(Math.cos(t * 5)) + 1; line(g, [[1, -34, 3.4], [1, -41, 3]], NIGHT); for (const s of [-1, 1]) { quad(g, [1, -44, 1 + s * w, -49, 1 + s * w, -38], NIGHT); quad(g, [1 + s * 2, -43.6, 1 + s * (w - 2), -46.6, 1 + s * (w - 2), -40.6], s < 0 ? BONE : HOT); } dot(g, 1, -43.4, 3, 3, NIGHT); }); });
        cut(g, Q.fur, BONE, (g) => { Q.furLn.fill(g, NIGHT); Q.furSh.fill(g, NIGHT); });
        // his own label
        g.save(); g.translate(55 + H(1) * 60, -79); g.rotate(sw * 1.6 - lean + Math.sin(t * 1.7) * 0.07); line(g, [[0, -4, 3], [6, 20, 3]], BONE); at(g, 6, 34, 0.08, 1.1, () => { quad(g, [-19, -13, 0, -21, 19, -13, 19, 21, -19, 21], NIGHT); quad(g, [-16, -11.4, 0, -18, 16, -11.4, 16, 18, -16, 18], BONE); dot(g, 0, -11.4, 2.6, 2.6, NIGHT); pen(g, '1 kid', 0, 0.6, 14, 0, NIGHT); pen(g, '1974', 0, 12.4, 12, 0, HOT); }); g.restore(); g.restore();
      });
      // upside down in it: somebody's left boot, somebody else's right
      if (dig && sink > 0.6) for (const s of [-1, 1]) { const k = part(u, 0.26, 0.36) * (1 - part(u, 0.72, 0.8)), kick = Math.sin(u * 34 + (s > 0 ? 1.6 : 0)); at(g, X + s * 30, 262, s * 0.1 + kick * 0.2, 1, () => { g.translate(0, (1 - k) * 110); tube(g, [[0, 20, 34], [s * 4, -30, 31], [s * 2 + kick * 8, -66, 27]], NIGHT, { w: [2, 4], ink: NIGHT }); line(g, [[-9, 10, 1], [-8, -26, 3.6], [-6 + kick * 6, -58, 1]], TEAL); at(g, s * 2 + kick * 8, -74, s * 0.2 + kick * 0.3, s, () => { const c = s < 0 ? SUN : HOT; cut(g, Q.boot, c, (g) => { quad(g, [-20, -30, 40, -34, 40, -21, -20, -17], NIGHT); quad(g, [-20, 5, 20, 5, 20, 10, -20, 10], s < 0 ? NIGHT : BONE); }, NIGHT); }, 1); }); }
      Q.box.draw(g);
      // the end of the scarf hangs over the edge
      if (sink < 0.5) { const w = (i) => Math.sin(t * 1.6 - i * 0.7) * (1 + i) * 0.9, x0 = X + 77 + w(2), y0 = Y + 140; for (let i = 0; i < 4; i++) line(g, [[x0 - 11 + i * 7.4, y0 - 6, 5], [x0 - 12 + i * 8 + w(3) * 0.7, y0 + 15, 4.4]], NIGHT); tube(g, [[X + 58, Y + 66, 30], [X + 76 + w(0), Y + 92, 30], [X + 79 + w(1), Y + 118, 30], [x0, y0, 31]], TEAL, { w: [2, 6], ink: NIGHT, blunt: 0.05, inside: (g, s, N) => { stripes(g, s, N, { gap: 12, color: BONE, bow: 0 }); combed(g, s, N, 0.3, NIGHT, 5); } }); }
      // two hands, no two alike, and what he has in them
      const hold = take ? track(u, [[0, 0], [0.14, 0], [0.36, 1], [0.6, 1], [0.7, 0.1, true], [1.2, 0]]) : 0, tug = take && u > 0.34 && u < 0.62 ? Math.sin((u - 0.34) * 46) * 7 : 0, gone = take && u > 0.6, z = dig && u > 0.8 ? spring(u, 0.8, 0.24, 3) : 1, ix = X, iy = Y + 57 + hold * 15 + Math.sin(t * 1.9 - 0.6) * 1.4 + (dig && u > 0.8 ? 8 : 0), size = 66 * (1 + hold * 0.62) * (dig ? 1.22 * z : 1);
      if (sink < 0.5) {
        const wave = gone ? Math.sin(t * 7) * 0.28 : 0, both = !gone && id, gap = gone ? 50 : 12 + size * 0.31, hy = iy + 14 + hold * 10 + tug, ly = gone ? iy + 14 : hy, rise = gone ? 52 * smooth(0.72, 0.9, u) : 0, sc = 0.82 + hold * 0.34;
        if (dig && u > 0.8) { g.save(); g.translate(ix, iy); g.rotate(t * 0.4); bang(g, 0, 0, 56 * z, 77, SUN); g.restore(); }
        for (const s of [-1, 1]) tube(g, [[X + s * 86, Y + 74, 34], [X + s * 96, Y + 92, 34], [X + s * (gap + 22), (s < 0 ? ly : hy - rise) + 20, 27]], NIGHT, { w: [2, 4], ink: NIGHT, round: 1 }); line(g, [[X - 104, Y + 82, 1], [X - 102, Y + 97, 3.4], [X - gap - 28, ly + 24, 1]], TEAL);
        // he holds it out to you with both hands: the palms are behind it, the thumbs lie on it. When he pulls, all of it moves
        g.save(); if (both) g.translate(tug * 0.4, 0);
        at(g, X - gap, ly + 6, both ? 0.8 : 0.42, sc, () => { Q.cuff.draw(g, HOT, NIGHT); cut(g, Q.mitten, BONE, (g) => { quad(g, [-30, -8, 30, -8, 30, 0, -30, 0], HOT); quad(g, [13, -40, 40, -40, 40, 40, 10, 40], NIGHT); }); if (!both) Q.mitThumb.draw(g, BONE, NIGHT); });
        at(g, X + gap + 2, hy + 6 - rise, both ? -0.74 : -0.36 + wave, sc * 0.92, () => { cut(g, Q.oven, SUN, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) quad(g, [-26 + i * 13, -40 + j * 13, -13 + i * 13, -40 + j * 13, -13 + i * 13, -27 + j * 13, -26 + i * 13, -27 + j * 13], ROSE); quad(g, [-30, 9, 30, 9, 30, 30, -30, 30], NIGHT); quad(g, [-30, 13, 30, 13, 30, 19, -30, 19], BONE); }); if (!both) Q.ovThumb.draw(g, SUN, NIGHT); });
        g.restore(); if (both) { thing(g, id, ix + tug * 0.4, iy + tug, size, t, tug * 0.02 + Math.sin(t * 1.3) * 0.04); for (const s of [-1, 1]) at(g, X + tug * 0.4 + s * (gap + 5 * sc), hy + 13 * sc, 0, -s * sc, () => tube(g, [[-6, 7, 20], [9, 0, 21.4], [gap / sc * 0.62, -7, 18.6], [gap / sc + (s < 0 ? 1 : -4), -17, 13.6]], s < 0 ? BONE : SUN, { w: [1.8, 4.8], ink: NIGHT, root: s < 0 ? 10 : 0, round: s > 0, blunt: 1.1 }), sc); }
      }
      // somebody's teeth, walking along the edge
      { const k = chat ? Math.abs(Math.sin(t * 30)) : 0.06, x = 122 - Math.floor(clamp((c - 4) / 1.1) * 5) * 1.6 + smooth(5.4, 6.3, c) * 8, y = 239 - k * 5; at(g, x, y, -0.06, 1, () => { at(g, 0, 3 + k * 3, k * 0.1, 1, () => cut(g, Q.teethB, HOT, (g) => { for (let i = -3; i < 3; i++) { quad(g, [i * 5.6 + 0.6, -4, i * 5.6 + 5, -4, i * 5.6 + 4.6, 6, i * 5.6 + 1, 6], BONE); } })); at(g, 0, -k * 6, -k * 0.2, 1, () => cut(g, Q.teethT, HOT, (g) => { for (let i = -3; i < 3; i++) quad(g, [i * 5.6 + 1, -7, i * 5.6 + 4.6, -7, i * 5.6 + 5, 4, i * 5.6 + 0.6, 4], BONE); })); line(g, [[17, -2, 3], [24, -3, 3]], NIGHT); ring(g, 28, -3, 4 * Math.abs(Math.cos(t * (chat ? 16 : 0.8))) + 1, 5, 3, NIGHT); }); }
      if (gone) { const k = part(u, 0.6, 0.76), b = spring(u, 0.6, 0.26, 2.4); if (k < 1) { bang(g, X, 226, 46 + k * 50, 9, BONE); } at(g, X, lerp(230, 262, b), Math.sin(t * 1.2) * 0.03, 1, () => { g.save(); g.rotate(t * 0.3); bang(g, 0, 0, 58, 21, ROSE); g.restore(); thing(g, id, 0, 0, 96 * (0.9 + 0.1 * b), t); }); }
      if (dig) for (let i = 0; i < 9; i++) { const a = u - 0.3 - i * 0.045; if (a < 0 || a > 0.75) continue; const d = i % 2 ? 1 : -1, x = X + d * (20 + i * 7) + d * a * (130 + i * 26), y = 240 - a * (620 + hash(i * 5) * 120) + a * a * 1000, r = a * (7 + i) * d; at(g, x, y, r, 1.35, () => scrap(g, i)); }
      g.restore();
    },
  });
  /* what comes out of a box when somebody is looking for something */
  function scrap(g, i) {
    const k = i % 5;
    if (k === 0) { quad(g, [-15, -10, 6, -13, 8, 2, 22, 4, 22, 16, -13, 16], NIGHT); quad(g, [-12, -7, 3, -10, 5, 5, 19, 7, 19, 13, -10, 13], TEAL); quad(g, [-12.4, -7, 3, -10, 3.4, -4, -12, -1], BONE); }
    else if (k === 1) { dot(g, 0, 0, 14, 14, NIGHT); dot(g, -0.6, -0.6, 11, 11, SUN); dot(g, 9, -10, 9, 9, NIGHT); dot(g, 9, -10, 6.6, 6.6, SUN); quad(g, [14, -11, 23, -9, 14, -5], NIGHT); dot(g, 10.6, -12, 1.6, 1.6, NIGHT); }
    else if (k === 2) { quad(g, [-17, -11, 15, -13, 17, 11, -16, 13], NIGHT); quad(g, [-14, -8, 12, -10, 14, 8, -13, 10], BONE); line(g, [[-9, -3, 3], [7, -4, 3]], NIGHT); pen(g, 'F', 6, 4, 14, 0, HOT, 'Thick'); }
    else if (k === 3) { ring(g, 0, 0, 10, 12, 9, NIGHT); ring(g, 0, 0, 10, 12, 4.6, HOT); }
    else { quad(g, [-13, -12, 13, -12, 13, 9, 9, 15, 4, 9, 0, 15, -4, 9, -9, 15, -13, 9], NIGHT); quad(g, [-10, -9, 10, -9, 10, 7, -10, 7], ROSE); quad(g, [-10, -3, 10, -3, 10, 1, -10, 1], BONE); }
  }

  // ============================================================ 3 FIRE DRILL. Everybody is outside. Almost everybody
  const BLAZE = '#ff8413';
  /* a flame that stands on x, y. lean: which way the draught goes. The tips never agree with each other */
  function flame(g, t, x, y, w, h, sd, lean = 0, rim = 3.2) {
    const tip = (i) => noise1(t * 3.1 + i * 7.3, sd + i) * 0.16, up = (i) => 1 + noise1(t * 4.3 + i * 3.1, sd + 20 + i) * 0.13;
    const path = (k, dy, o) => { const W = w * k * 0.5, H = h * k, X = (u, i, v) => x + W * u + (lean + tip(i)) * H * v, Y = (v, i) => y + dy - H * v * up(i); g.beginPath(); g.moveTo(x - W * 0.72, y + dy + o); g.bezierCurveTo(x - W * 1.35 - o, y + dy - H * 0.2, X(-1.02, 1, 0.4) - o, Y(0.42, 1), X(-0.96, 1, 0.7) - o * 0.4, Y(0.8, 1) - o * 2.2); g.quadraticCurveTo(X(-0.52, 1, 0.5), Y(0.7, 1), X(-0.42, 2, 0.4), Y(0.64, 2) - o * 0.6); g.quadraticCurveTo(X(-0.36, 2, 0.8), Y(0.86, 2), X(-0.04, 2, 1), Y(1, 2) - o * 2.6); g.quadraticCurveTo(X(0.52, 2, 0.7), Y(0.82, 2), X(0.44, 3, 0.4), Y(0.63, 3) - o * 0.6); g.quadraticCurveTo(X(0.7, 3, 0.5), Y(0.66, 3), X(0.96, 3, 0.7) + o * 0.4, Y(0.74, 3) - o * 2.2); g.bezierCurveTo(X(1.06, 3, 0.4) + o, Y(0.4, 3), x + W * 1.35 + o, y + dy - H * 0.2, x + W * 0.72, y + dy + o); g.quadraticCurveTo(x, y + dy + H * 0.06 + o * 1.4, x - W * 0.72, y + dy + o); g.closePath(); };
    if (rim) { path(1, 0, rim); g.fillStyle = NIGHT; g.fill(); } path(1, 0, 0); g.fillStyle = HOT; g.fill(); path(0.8, h * 0.004, 0); g.fillStyle = BLAZE; g.fill(); path(0.58, h * 0.01, 0); g.fillStyle = SUN; g.fill();
  }
  /* the thing on the wall that never means it. on: how hard it rings */
  function alarm(g, t, x, y, on) {
    const j = on && !calm() ? Math.sin(t * 90) * 1.7 * on : 0; if (on > 0.1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const r = 36 + i * 11 + (calm() ? 0 : (t * 60 + i * 4) % 5), w = 5 - i; line(g, [-0.5, 0, 0.5].map((a, n) => [x + s * Math.cos(a) * r, y + Math.sin(a) * r, n === 1 ? w : 0.8]), BONE, w); }
    at(g, x + j, y, j * 0.03, 1, () => { quad(g, [-9, -32, 9, -32, 9, 0, -9, 0], NIGHT); dot(g, 1.4, 1.8, 27, 27, NIGHT); dot(g, 0, 0, 23, 23, HOT); line(g, [[-16, -3, 1], [-12, -12, 5], [-2, -17, 1]], BONE); dot(g, 0.6, 0.6, 7.6, 7.6, NIGHT); dot(g, 0, 0, 4.8, 4.8, SUN); });
    at(g, x - j * 2, y + 24, 0, 1, () => { quad(g, [-3, -4, 3, -4, 3, 10, -3, 10], NIGHT); dot(g, 0, 12, 7.4, 7.4, NIGHT); dot(g, -0.6, 11.4, 4.4, 4.4, BONE); });
  }
  const blot2 = (g, q, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(q[0], q[1]); for (let i = 2; i < q.length - 2; i += 2) g.quadraticCurveTo(q[i], q[i + 1], (q[i] + q[i + 2]) / 2, (q[i + 1] + q[i + 3]) / 2); g.lineTo(q[q.length - 2], q[q.length - 1]); g.closePath(); g.fill(); };
  scene('firedrill', {
    picks: ['out', 'coats'], dur: [1.25, 1.3], eye: (q) => (q.pick === 0 ? lerp(140, 190, smooth(0.2, 0.5, q.u)) : q.pick === 1 ? lerp(140, 202, smooth(0.66, 0.95, q.u)) : 140),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // wall: tiles as high as a child, then nothing
        for (let r = 0; r < 4; r++) for (let c = -7; c < 8; c++) { const x = c * 36 + (r % 2) * 18, y = 196 + r * 26; quad(g, [x - 16, y, x + 16, y, x + 16, y + 22, x - 16, y + 22], TEAL); }
        quad(g, [-250, 188, 250, 188, 250, 193, -250, 193], BONE); quad(g, [-250, 300, 250, 300, 250, 360, -250, 360], NIGHT);
        fall(g, 55, 190, 190, 150, [[1, 0.36], [1.3, 0.44]]);
        // the light that should not be there
        g.save(); g.beginPath(); g.rect(-260, -60, 520, 360); g.clip(); dot(g, 55, 134, 152, 152, BLAZE); g.restore(); fall(g, 55, 134, 100, 100, [[1, 0.3], [1.28, 0.34]], [-100, -60, 210, 292]); glow(g, 55, 134, 148, 156, { len: [6, 24], w: 9 }); g.save(); g.globalAlpha = 0.5; g.fillStyle = NIGHT; g.fillRect(-262, 194, 158, 105); g.restore(); quad(g, [-250, 299, 250, 299, 250, 304, -250, 304], BONE);
        // a pipe, and what hangs from it
        quad(g, [-250, -20, 250, -20, 250, 19, -250, 19], NIGHT); quad(g, [-250, -20, 250, -20, 250, 14, -250, 14], HOT); for (const x of [-196, -8]) { quad(g, [x - 13, -20, x + 13, -20, x + 13, 26, x - 13, 26], NIGHT); quad(g, [x - 8, -20, x + 8, -20, x + 8, 22, x - 8, 22], HOT); }
        g.save(); g.globalAlpha = 0.34; quad(g, [-250, 4, 250, 4, 250, 14, -250, 14], NIGHT); g.restore(); line(g, [[-180, -6, 1], [-96, -7, 3.2], [-30, -6, 1]], BONE); line(g, [[10, -6, 1], [50, -7, 3.4], [112, -6, 1]], BONE); fall(g, 50, 30, 128, 120, [[1, 0.36], [1.5, 0.44]], [-262, -84, 262, 27]);
        form('50,16! 60,16! 59,27! 66,31! 44,31! 51,27!', { w: [2.4, 4] }).draw(g, SUN, NIGHT);
        // the rail
        form('-58,60! 250,56! 250,72! -58,76!', { w: [2.4, 5] }).draw(g, BONE, NIGHT);
      }, all());
      // window, and the yard behind it. The yard is a picture of its own: you can go there
      Q.frame = bake((g) => { g.translate(0, 24); const f = form('-178,42! -66,40! -65,176! -179,178!', { w: [3, 7] }); f.draw(g, BONE, NIGHT); blot('-76,34! -60,34! -60,184! -184,184! -184,170! -78,168!').fill(g, NIGHT); form('-188,176! -56,173! -54,186! -190,190!', { w: [2, 5] }).draw(g, BONE, NIGHT); g.globalCompositeOperation = 'destination-out'; quad(g, [-168, 52, -77, 51, -76, 165, -169, 167], '#000'); g.globalCompositeOperation = 'source-over'; quad(g, [-124.6, 50, -119.4, 50, -118.4, 166, -123.6, 166], NIGHT); quad(g, [-170, 105.4, -76, 103.6, -76, 108.6, -170, 110.4], NIGHT); }, [-196, 54, -50, 220]);
      Q.yard = bake((g) => {
        g.fillStyle = TEAL; g.fillRect(-260, -80, 520, 440); blot('-250,-90! 250,-90! 250,58 190,40 150,66 96,44 40,70 -20,46 -70,68 -130,42 -180,64 -250,46!').fill(g, NIGHT);
        for (let i = 0; i < 13; i++) { const x = -234 + i * 40; quad(g, [x - 3, 150, x + 3, 150, x + 3, 262, x - 3, 262], NIGHT); quad(g, [x - 7, 153, x, 137, x + 7, 153], NIGHT); } for (const y of [178, 236]) quad(g, [-250, y - 2.6, 250, y - 2.6, 250, y + 2.6, -250, y + 2.6], NIGHT);
        blot('-250,262 -90,256 60,262 250,256! 250,360! -250,360!').fill(g, NIGHT); for (const [x, y, w] of [[-150, 292, 70], [10, 306, 90], [150, 288, 60]]) { blot(`${x - w},${y} ${x - w * 0.4},${y - 9} ${x + w * 0.5},${y - 8} ${x + w},${y + 1} ${x + w * 0.3},${y + 9} ${x - w * 0.6},${y + 8}`).fill(g, TEAL); brush(`${x - w * 0.5},${y},.8 ${x},${y + 2},3 ${x + w * 0.4},${y},.8`).fill(g, BONE); }
      }, [-250, -30, 250, 345], { zoom: 0.62 });
      Q.folk = { long: '-26,0! -30,-60 -34,-96! -14,-108 -18,-120 -22,-140 -14,-158 4,-162 20,-156 26,-138 20,-120 18,-108 38,-96! 34,-50 30,0!', round: '-28,0! -30,-24 -20,-36! -28,-50 -26,-70 -10,-80 10,-80 26,-68 28,-50 20,-36! 30,-24 28,0!', small: '-30,0! -32,-24 -24,-36! -30,-52 -20,-74 0,-82! 20,-74 30,-52 24,-36! 32,-24 30,1!' }; for (const k in Q.folk) Q.folk[k] = form(Q.folk[k], { w: [2.4, 6], step: 6 });
      // the other coats
      const coat = (str, sh) => ({ f: form(str, { w: [2.6, 7], shade: 0.7 }), s: sh });
      Q.rain = coat('-13,0! 13,0! 30,16 40,60 46,140 50,206! 26,214 0,208 -26,214 -50,205! -46,140 -40,60 -30,16', blot('9,-6! 60,-6! 60,220! 32,220!'));
      Q.hatR = form('-34,2! -28,-20 -12,-32 8,-33 24,-22 30,2! 44,12 0,20 -50,12', { w: [2.4, 6.4] });
      Q.duf = coat('-14,0! 14,0! 34,18 44,70 48,150 50,204! 0,212 -50,204! -48,150 -44,70 -34,18', blot('14,-6! 70,-6! 70,220! 34,220!'));
      Q.puf = coat('-14,0! 14,0! 40,22 44,48 38,60! 48,86 46,100 40,108! 50,134 44,152! -44,152! -50,134 -40,108! -46,100 -48,86 -38,60! -44,48 -40,22', blot('14,-6! 70,-6! 70,170! 26,170!'));
      // ---- his. 0,0 is the hook
      Q.body = form('-32,66 -56,92 -66,150 -76,236! -40,244 0,240 40,244 76,235! 66,150 56,92 32,66 0,58', { w: [3, 8], shade: 0.7 });
      Q.hood = form('0,-10! 30,-4 52,22 58,58 48,84! 24,96 0,98 -24,96 -48,84! -58,58 -52,22 -30,-4', { w: [3, 8], shade: 0.7 }); Q.hoodHi = brush('-52,46,1 -44,12,7 -14,-4,1'); Q.hole = blot('0,10 24,16 38,38 38,62 24,84 0,90 -24,84 -38,62 -38,38 -24,16'); Q.lining = form('0,4 28,11 44,36 44,64 28,90 0,96 -28,90 -44,64 -44,36 -28,11', { w: [1, 3] });
      const arm = (s) => form(`${s * 44},78! ${s * 62},84 ${s * 78},120 ${s * 86},170 ${s * 90},208! ${s * 64},214! ${s * 58},170 ${s * 50},130`, { w: [2.4, 7], shade: s < 0 ? 2 : 0.7 }); Q.armL = arm(-1); Q.armR = arm(1); Q.armHi = brush('-66,100,1 -76,148,6 -80,192,1');
      Q.rag = blot('-14,0! 14,0! 36,16 44,44! 30,38! 27,74! 13,48! 3,92! -7,50! -17,70! -25,40! -42,58! -36,16');
      Q.black = bake((g) => { g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500); blot('-128,62! -104,100 -138,132! -112,172 -140,214! -108,236 -134,274! -100,302! 260,302! 260,10! 214,34 196,2! 166,36 142,4! 108,34 84,-8! 50,26 18,-2! -8,34 -44,4! -62,40 -100,22! -96,54').fill(g, HOT); blot('-104,84! -84,112 -108,150! -84,188 -104,232! -80,252 -96,300! 250,300! 250,40! 214,56 196,26! 160,56 138,28! 108,54 82,18! 52,48 22,22! -4,54 -40,30! -56,62 -88,48! -80,72').fill(g, BLAZE); quad(g, [-62, 58, 260, 54, 260, 77, -62, 81], NIGHT); quad(g, [-250, 299, 250, 299, 250, 304, -250, 304], HOT); quad(g, [-250, 304, 250, 304, 250, 360, -250, 360], NIGHT); }, all());
      Q.can = bake((g) => { cut(g, form('-17,0! -18,-58 -14,-72 0,-78 14,-72 18,-58 17,0! 0,4', { w: [2.4, 6.4] }), HOT, (g) => { quad(g, [7, -90, 30, -90, 30, 10, 7, 10], NIGHT); quad(g, [-20, -44, 7, -44, 7, -23, -20, -23], BONE); }); form('-6,-76! -7,-88! 7,-88! 6,-76!', { w: [2, 4] }).draw(g, SUN, NIGHT); brush('4,-85,6 22,-90,6 30,-70,6 27,-40,7 25,-24,5').fill(g, NIGHT); brush('-4,-88,4 8,-98,5 22,-99,4').fill(g, NIGHT); }, [-30, -106, 44, 10]);
    },
    draw(g, t, q, Q) {
      const u = q.u, out = q.pick === 0, loot = q.pick === 1, boom = 0.62; if (loot && u > boom) return soot(g, t, u - boom, q, Q);
      const z = out ? smooth(0.16, 0.56, u) : 0, k = lerp(1, 3.95, z * z * (3 - 2 * z)), wx = -122, wy = 132;
      g.save(); if (z) { g.translate(lerp(wx, 0, z) - clamp(220 - S.half, 0, 56) * smooth(0.6, 0.9, u), lerp(wy, 170, z));       /* he is the last in the line: where the picture is narrow the camera goes along to him */ g.scale(k, k); g.translate(-wx, -wy); }
      if (z < 0.98) Q.back.draw(g);
      // what the others are doing
      g.save(); if (z < 0.98) { g.beginPath(); g.rect(-172, 70, 100, 124); g.clip(); } g.translate(wx, wy); g.scale(1 / 3.95, 1 / 3.95); g.translate(0, -170); yard(g, t, u, out, Q, z); g.restore(); if (z < 0.98) Q.frame.draw(g);
      if (z < 0.9) {
        const c = q.clock % 6.2, wetT = 4.3, ring2 = q.pick >= 0 ? 1 : c < 2.8 ? 1 : 0; alarm(g, t, -134, 34, ring2); Q.can.draw(g, -122, 298);
        const shake = (i) => (loot ? Math.sin(u * 46 + i * 2) * 0.09 * part(u, i * 0.05, i * 0.05 + 0.08) * (1 - part(u, 0.42, 0.5)) : Math.sin(t * 1.2 + i * 1.7) * 0.012);
        const hang = (x, y, i, fn) => { ring(g, x, y - 8, 5, 7, 4.4, NIGHT); ring(g, x - 0.6, y - 8.6, 5, 7, 1.6, BONE); at(g, x, y - 4, shake(i), 1, fn); };
        hang(-54, 76, 0, () => { cut(g, Q.rain.f, SUN, (g) => { Q.rain.s.fill(g, NIGHT); line(g, [[-2, 20, 1], [0, 100, 3], [-3, 212, 1]], NIGHT); for (const y of [44, 78, 112]) dot(g, -11, y, 3.6, 3.6, NIGHT); line(g, [[-40, 128, 1], [-28, 131, 3.4], [-15, 128, 1]], NIGHT); line(g, [[-37, 50, 1], [-40, 110, 3], [-42, 180, 1]], BONE); }); sweet(g, -30, 121, 7, 0.5); at(g, 2, -2, 0.1, 1, () => cut(g, Q.hatR, SUN, (g) => { quad(g, [-60, -4, 60, -6, 60, 2, -60, 4], NIGHT); blot2(g, [8, -40, 40, -30, 50, 30, 6, 30, 16, 0], NIGHT); })); });
        hang(238, 70, 3, () => cut(g, Q.puf.f, HOT, (g) => { Q.puf.s.fill(g, NIGHT); for (const y of [30, 58, 106]) line(g, [[-50, y, 1], [0, y + 5, 3.4], [50, y, 1]], NIGHT); }));
        hang(178, 72, 2, () => { cut(g, Q.duf.f, TEAL, (g) => { Q.duf.s.fill(g, NIGHT); line(g, [[0, 6, 1], [-2, 100, 3], [1, 212, 1]], NIGHT); line(g, [[-36, 40, 1], [-41, 110, 3], [-43, 180, 1]], BONE); line(g, [[-40, 122, 1], [-28, 125, 3.4], [-14, 122, 1]], NIGHT); }); for (const y of [40, 72, 104]) { line(g, [[-13, y, 6], [8, y + 1, 6]], NIGHT); line(g, [[-11, y, 3.4], [6, y + 1, 3.4]], BONE); } sweet(g, -27, 114, 7, -0.4); });
        // the one with the light on
        const inh = loot ? smooth(0.36, 0.56, u) : 0, dropT = c - 3.5, hit = smooth(wetT, wetT + 0.06, c) * (1 - smooth(wetT + 0.5, wetT + 0.95, c)) * q.still, up2 = smooth(3.3, 3.45, c) * (1 - smooth(wetT, wetT + 0.05, c)) * q.still;
        hang(55, 74, 1, () => hero(g, t, Q, { inh, hit, look: loot ? (u < 0.4 ? [Math.sin(u * 20) * 0.6, 0.5] : [0, 0]) : out ? [-0.9, 0.2] : up2 > 0.3 ? [0, -0.95] : c > wetT + 0.9 && c < wetT + 1.6 ? [0.75, 0.1] : q.see(55, 128, [Math.sin(t * 0.8) * 0.05, 0.08]), whistle: q.pick < 0 && c < 3.2 ? 1 : 0, tune: smooth(0, 0.3, c) * (1 - smooth(2.9, 3.2, c)), shut: loot && u > 0.42, wave: out ? Math.sin(t * 9) * part(u, 0.05, 0.15) : 0, bt: q.pick < 0 ? t : 1 }));
        // the sprinkler does what it can
        if (q.pick < 0 && dropT > 0 && c < wetT + 0.02) { const f = part(c, 3.95, wetT); drip(g, 55, 36 + f * f * 24 + dropT * 2, 3 + Math.min(1.6, dropT * 4), Math.PI / 2, BONE, NIGHT); } if (hit > 0.02) for (let i = 0; i < 4; i++) { const a = (c - wetT) * 1.4, r = (9 + i * 2) * Math.sin(Math.PI * clamp(a)); dot(g, 34 + i * 15 + a * (i - 1.5) * 12, 66 - a * (34 + i % 2 * 14), r + 2.4, r + 2.4, NIGHT); dot(g, 34 + i * 15 + a * (i - 1.5) * 12, 66 - a * (34 + i % 2 * 14), r, r, BONE); }
        if (loot) for (let i = 0; i < 9; i++) { const a = u - 0.06 - i * 0.035; if (a < 0) continue; const x = [-80, 150, 20, 190, -60, 160, -30, 100, 176][i], d = hash(i * 9) * 90; sweet(g, x + d * a * 1.4, 200 - a * (560 + hash(i * 3) * 140) + a * a * 1150, 8, a * 9 * (i % 2 ? 1 : -1)); }
      }
      g.restore();
    },
  });
  /* a coat with somebody warm in it. inh 0..1 he takes a breath, hit 0..1 he got wet, wave: one sleeve says goodbye, busy: the other one is wanted elsewhere */
  function hero(g, t, Q, o) {
    const b = 1 + o.inh * 0.16, puff = Math.sin(t * 2.3) * 0.01, fire = (1 - o.hit * 0.72) * (1 + o.inh * 0.3);
    for (const s of o.busy ? [-1] : [-1, 1]) { const a = s * (0.02 + Math.sin(t * 1.7 + s) * 0.02 + o.inh * 0.5) + (s < 0 ? o.wave * 0.18 + Math.abs(o.wave) * 0.5 + (o.wave ? 0.5 : 0) : 0); at(g, s * 50, 88, a, 1, () => { g.translate(-s * 50, -88); flame(g, t + s, s * 78, 214, 22, 30 * fire, 50 + s, 0, 3); (s < 0 ? Q.armL : Q.armR).draw(g, NIGHT, NIGHT); if (s < 0) Q.armHi.fill(g, BONE); quad(g, s < 0 ? [-92, 198, -61, 204, -62, 212, -92, 206] : [92, 198, 61, 204, 62, 212, 92, 206], HOT); }); }
    at(g, 0, 60, 0, b + puff, () => { g.translate(0, -60);
      cut(g, Q.body, NIGHT, (g) => {
        // it shows between the buttons
        const slit = (a, b, jag, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(-a - i * b - (i % 2) * jag * (1 + noise1(t * 5 + i, 7) * 0.6), 96 + i * 18.6); for (let i = 8; i >= 0; i--) g.lineTo(a + i * b + ((i + 1) % 2) * jag * (1 + noise1(t * 5 + i, 9) * 0.6), 96 + i * 18.6); g.closePath(); g.fill(); }; slit(6, 1, 5, HOT); slit(2, 0.8, 2.4, SUN); });
      for (const y of [122, 156, 190]) { line(g, [[-20, y, 3], [18, y + 1, 3]], NIGHT); at(g, 0, y, 0.1, 1, () => { quad(g, [-11, -5, 11, -5, 11, 5, -11, 5], NIGHT); quad(g, [-8.6, -2.8, 8.6, -2.8, 8.6, 2.8, -8.6, 2.8], BONE); }); } line(g, [[-58, 170, 1.4], [-44, 175, 4], [-26, 172, 1.4]], BONE); sweet(g, -42, 163, 8, 0.3);
      Q.hood.draw(g, NIGHT, NIGHT); Q.hoodHi.fill(g, BONE); Q.lining.draw(g, HOT, NIGHT); Q.hole.fill(g, NIGHT); });
    // him. He is not here
    g.save(); g.beginPath(); g.ellipse(0, 40, 56 * b, 58 * b, 0, 0, TAU); g.clip(); flame(g, t, 0, 90, 66 * (1 + o.inh * 0.12), 88 * fire, 33, 0, 0); g.restore(); const ey = 58, r = 11.6 * (1 + o.hit * 0.14);
    const bl = blink(o.bt, 2.9, 0.7); for (const s of [-1, 1]) { if (o.shut) line(g, [[s * 22, ey - 7, 2], [s * 6, ey, 5, 1], [s * 21, ey + 6, 2]], NIGHT); else { peep(g, s, { x: s * 13.4, y: ey, r, tall: 1.16, look: o.look, pupil: 0.48 - o.hit * 0.26, lid: o.hit > 0.1 ? 0 : bl }, { lid: BLAZE, rim: 2.8 }); if (o.hit < 0.3) line(g, [[s * 5, ey - 18 - o.whistle * 2, 2.4], [s * 13, ey - 21 - o.whistle * 3, 4.4], [s * 22, ey - 16, 1.2]], NIGHT); } }
    if (o.whistle) { const w = 1 + Math.sin(t * 7) * 0.18; dot(g, 3, ey + 21, 5 * w, 5.6 * w, NIGHT); for (let i = 0; i < 2; i++) { const a = (t * 0.5 + i * 0.5) % 1, z = smooth(0.02, 0.2, a) * (1 - smooth(0.84, 1, a)) * (o.tune === undefined ? 1 : o.tune); if (z > 0.05) at(g, 24 + a * 58, ey + 12 - a * 62 + Math.sin(a * 9) * 5, 0.2 + Math.sin(a * 8) * 0.24, z * 1.1, () => note(g, i)); } } else if (o.inh > 0.1) dot(g, 0, ey + 22, 9 * o.inh, 11 * o.inh, NIGHT); else if (o.hit < 0.4) line(g, [[-8, ey + 20, 1.4], [0, ey + 17, 3.4], [8, ey + 20, 1.4]], NIGHT);
  }
  /* half a tune */
  function note(g, two) { for (const [k, c] of [[3, NIGHT], [0, BONE]]) { dot(g, -5, 6, 5.6 + k, 4.4 + k, c, -0.3); if (two) dot(g, 9, 3, 5.6 + k, 4.4 + k, c, -0.3); g.fillStyle = c; g.fillRect(-2.6 - k, -13 - k, 3 + k * 2, 19 + k * 2); if (two) { g.fillRect(11.4 - k, -16 - k, 3 + k * 2, 19 + k * 2); quad(g, [-2.6 - k, -14 - k, 14.4 + k, -17.4 - k, 14.4 + k, -10.6 + k, -2.6 - k, -7.2 + k], c); } else quad(g, [-1 - k, -14 - k * 1.6, 9 + k, -7 - k * 0.4, 8 + k, 0.6 + k, -1 - k, -6 + k], c); } }
  /* everybody, in a line, in the rain. come: you do as you are told, and you are not the last. near 0 seen through the window, a quarter as large .. 1 */
  function yard(g, t, u, come, Q, near) {
    Q.yard.draw(g); const rain = (n, w, c, sd) => { for (let i = 0; i < n; i++) { const a = ((t * (1.5 + (i % 3) * 0.2) + hash(i * 7 + sd)) % 1 + 1) % 1, x = -210 + ((i * 47 + sd * 13) % 430), y = -30 + a * 380; line(g, [[x + 7, y - 26, 0.6], [x + 2, y - 8, w], [x, y, w * 0.6]], c); } }; rain(near > 0.1 ? 12 : 7, lerp(10, 4, near), BONE, 2);
    const kid = (x, y, z, o) => at(g, x, y - Math.abs(Math.sin(t * 2.2 + x)) * 2, Math.sin(t * 1.3 + x) * 0.015, z, () => {
      if (o.brolly) { g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-46, -84); g.quadraticCurveTo(-30, -146, 20, -148); g.quadraticCurveTo(74, -146, 90, -82); g.closePath(); g.fill(); g.fillStyle = o.brolly; g.beginPath(); g.moveTo(-40, -89); g.quadraticCurveTo(-26, -141, 20, -143); g.quadraticCurveTo(68, -141, 83, -87); g.quadraticCurveTo(68, -98, 53, -86); g.quadraticCurveTo(37, -98, 21, -86); g.quadraticCurveTo(4, -98, -10, -87); g.quadraticCurveTo(-26, -98, -40, -89); g.fill(); line(g, [[20, -142, 1], [6, -118, 3], [-9, -88, 2]], NIGHT); line(g, [[21, -142, 1], [38, -118, 3], [52, -87, 2]], NIGHT); blot2(g, [50, -140, 74, -124, 84, -86, 60, -90, 62, -112], NIGHT); line(g, [[20, -148, 5], [20, -156, 2]], NIGHT); }
      o.body(); if (o.brolly) at(g, 25, -27, 0.05, 1, () => mite(g, NIGHT, BONE, (g) => { line(g, [[1, 17, 6], [-1, -58, 6]], NIGHT); line(g, [[1, 15, 3], [-1, -58, 3]], BONE); }));        // the fist is as black as the rest: what it holds is not
      for (const s of [-1, 1]) { const ex = (o.ex || 0) + s * 11, ey = o.ey || -52; peep(g, s, { x: ex, y: ey, r: o.er || 8.4, look: o.look || [0.1, 0.1], pupil: 0.44, lid: Math.max(o.lid === undefined ? 0.42 : o.lid, blink(t, 3.1 + (Math.abs(x) % 7) * 0.2, Math.abs(x) * 0.01)), ang: 0 }, { rim: 0, lid: o.skin || NIGHT }); } });
    const body = (f, col, extra) => () => { f.draw(g, col, NIGHT); if (extra) extra(f); };
    kid(-142, 280, 1.12, { ey: -128, ex: 2, er: 7.6, lid: 0.55, look: [0.7, 0.4], body: body(Q.folk.long, NIGHT, () => { line(g, [[-30, -60, 1], [-31, -84, 3.6], [-14, -106, 1]], BONE); at(g, 14, -64, -0.12, 1, () => { quad(g, [-20, -20, 18, -20, 18, 24, -20, 24], NIGHT); quad(g, [-17, -17, 15, -17, 15, 21, -17, 21], BONE); for (let i = 0; i < 3; i++) line(g, [[-3, -6 + i * 9, 3.4], [11, -6 + i * 9, 3.4]], NIGHT); quad(g, [-7, -23, 5, -23, 5, -14, -7, -14], HOT); for (let i = 0; i < 4; i++) line(g, [[-21, -7 + i * 6.2, 4.6], [-12 + (i % 3 ? 1.6 : 0), -7 + i * 6.2, 4.6], [-9 + (i % 3 ? 1.6 : 0), -7 + i * 6.2, 2]], NIGHT); });       // four fingers round the edge, the thumb is on his side of it
      }) });
    kid(-76, 286, 1.06, { brolly: HOT, body: body(Q.folk.round, NIGHT) });
    if (!come || u < 0.62) kid(-4, 290, 1, { ey: -44, skin: SUN, body: body(Q.folk.small, SUN, (f) => { f.within(g, (g) => { blot2(g, [10, -90, 44, -80, 44, 10, 8, 10, 20, -30], NIGHT); dot(g, 0, -46, 21, 17, NIGHT); }); }) });
    else { const k = spring(u, 0.62, 0.22, 2.6); kid(-4, 290, 1, { ey: -44, skin: SUN, look: [0.9, 0.2], lid: 0.2, body: body(Q.folk.small, SUN, (f) => { f.within(g, (g) => { blot2(g, [10, -90, 44, -80, 44, 10, 8, 10, 20, -30], NIGHT); dot(g, 0, -46, 21, 17, NIGHT); }); }) });
      // and him. He has brought his own weather
      if (u > 0.82) { const m = spring(u, 0.82, 0.24, 2.4), hx = 168, hy = 196, a = -0.2, skin = { fill: BLAZE, ink: NIGHT, nail: BLAZE, hi: SUN }; g.save(); g.translate(0, (1 - m) * 260);
        at(g, 130, 136, 0, 0.68, () => hero(g, t, Q, { inh: 0, hit: 0.15, look: [-0.25, 0], whistle: 1, shut: false, wave: 0, bt: t, busy: true }));
        const brolly = (g) => { line(g, [[0, 30, 7], [0, -66, 7]], NIGHT); line(g, [[0, 28, 3.2], [0, -66, 3.2]], BONE); at(g, -27, 97, 0, 1.2, () => { g.translate(0, -8); g.fillStyle = NIGHT; g.beginPath(); g.moveTo(-46, -124); g.quadraticCurveTo(-30, -176, 20, -178); g.quadraticCurveTo(74, -176, 90, -122); g.closePath(); g.fill(); g.fillStyle = SUN; g.beginPath(); g.moveTo(-40, -129); g.quadraticCurveTo(-26, -171, 20, -173); g.quadraticCurveTo(68, -171, 83, -127); g.quadraticCurveTo(68, -138, 53, -126); g.quadraticCurveTo(37, -138, 21, -126); g.quadraticCurveTo(4, -138, -10, -127); g.quadraticCurveTo(-26, -138, -40, -129); g.fill(); line(g, [[20, -172, 1], [6, -152, 3], [-9, -128, 2]], NIGHT); line(g, [[21, -172, 1], [38, -152, 3], [52, -127, 2]], NIGHT); }); };
        // his hand is a flame like the rest of him, and it goes round the handle like any other hand
        tube(g, [[158, 216, 22], [188, 236, 23], [186, 220, 18]], NIGHT, { w: [1.6, 4], ink: NIGHT, round: 1 }); line(g, [[168, 231, 1], [185, 242, 3.4], [196, 230, 1]], BONE); line(g, [[177, 217, 4], [195, 216, 4]], HOT); flame(g, t, 180, 211, 17, 34, 52, 0.1, 2.4);
        at(g, hx, hy, a, 0.4, () => F.hold.shaft(g, skin, { r: 7, wrist: [38, 50] }, (g) => { g.scale(2.5, 2.5); brolly(g); g.scale(0.4, 0.4); })); g.restore(); }
      // you
      at(g, 58, 302 + (1 - k) * 130, 0, 0.29, () => { BT.Hero.stand(g); BT.Hero.head(g); BT.Hero.look(g, { look: u > 0.98 ? { x: 0.9, y: 0.1 } : { x: 0, y: 0.1 }, blink: Math.max(u > 0.98 ? 0 : 0.35, blink(t, 3.3, 0.8)) }); line(g, [[-12, -202, 2], [2, -205, 5], [16, -201, 2]], NIGHT); BT.Hero.hat(g); }); }
    if (near > 0.1) rain(8, 4.6, BONE, 5);
  }
  /* it was in the third pocket */
  function soot(g, t, u, q, Q) {
    if (u < 0.13) { const white = u < 0.05 && !q.calm; g.fillStyle = white ? SUN : HOT; g.fillRect(S.l - 9, S.t - 9, 500, 460); bang(g, 55, 140, 330, 5, white ? BONE : SUN, NIGHT, 13); if (!white) bang(g, 55, 140, 170, 8, NIGHT, null, 11); return; }
    const glow = Math.max(0, 1 - part(u, 0.13, 0.5)); Q.black.draw(g);
    for (const [x, y, i] of [[-54, 74, 0], [178, 70, 1]]) { ring(g, x, y - 8, 5, 7, 4, NIGHT); at(g, x, y, Math.sin(t * 1.1 + i) * 0.03 + glow * Math.sin(u * 30 + i) * 0.2, 1, () => { Q.rag.fill(g, NIGHT); for (let j = 0; j < 4; j++) dot(g, -24 + j * 15, 34 + (j % 2) * 16, 2.4 + glow * 3 + Math.max(0, Math.sin(t * 2 + j * 2 + i)) * 1.4, 2 + glow * 2, j % 2 ? HOT : BLAZE); }); }
    // what is left of the coat, and of him
    at(g, 55, 70, Math.sin(t * 1.2) * 0.015, 1, () => { for (const f of [Q.armL, Q.armR, Q.body, Q.hood]) f.out.fill(g, NIGHT); for (const [x, y, r, i] of [[-34, 130, 9, 1], [30, 176, 12, 2], [-20, 206, 7, 3], [44, 120, 6, 4], [-74, 160, 6, 5]]) { bang(g, x, y, r, i, HOT, null, 7); bang(g, x, y, r * 0.6, i, BLAZE, null, 7); }
      const k = spring(u, 0.16, 0.3, 2.4); g.translate(0, 70); g.scale(1.42, 1.42); g.translate(0, -68); flame(g, t, 0, 90, 46 * k, 52 * k, 33, 0, 0); for (const s of [-1, 1]) { peep(g, s, { x: s * 12.6, y: 66, r: 11 * k, tall: 1.14, look: [-0.75, 0.75], pupil: 0.5, lid: blink(t, 2.9, 0.7) }, { lid: BLAZE, rim: 2.6 }); line(g, [[s * 4, 43, 4], [s * 13, 46, 4.6], [s * 23, 54, 1.2]], SUN); } line(g, [[-6, 86, 1.4], [0, 83.6, 3], [6, 86, 1.4]], NIGHT); });
    // worth it
    for (let i = 0; i < 9; i++) { const k = part(u, 0.13 + i * 0.02, 0.4 + i * 0.02), x = -96 + i * 31 + hash(i) * 6; sweet(g, x, 312 - (i % 3) * 8 - (1 - k) * 200 + Math.sin(k * Math.PI) * -20, 9.4, i * 1.3); }
    // you
    const e = blink(t, 2.3, 0.3), k = spring(u, 0.3, 0.24, 2); if (u > 0.3) for (const s of [-1, 1]) peep(g, s, { x: -150 + s * 16, y: 256, r: 13.4 * k, tall: 1.12, look: [0.5 * smooth(0.5, 0.7, u) * (Math.sin(t * 0.9) > 0.3 ? 1 : 0), -0.1], pupil: 0.4, lid: e }, { rim: 0, lid: NIGHT });
    for (let i = 0; i < 5; i++) { const a = (t * 0.32 + i * 0.21) % 1, x = -158 + (i - 2) * 7, w = 1.6 + 4 * Math.sin(a * Math.PI); if (w > 3) line(g, [[x + Math.sin(a * 6 + i) * 6, 226 - a * 70, 0.8], [x + 3 + Math.sin(a * 6 + i + 0.6) * 8, 212 - a * 70, w], [x - 2, 194 - a * 70, 0.6]], BONE); }
  }

  // ============================================================ 4 CLASS PHOTO. Watch the birdie. It has been watching you
  const GRAPE = '#8b3ff2', SKIN = { fill: BONE, ink: NIGHT, nail: BONE, hi: BONE };
  scene('photo', {
    picks: ['smile', 'face'], dur: [1.35, 1.35], eye: (q) => (q.pick < 0 ? 120 : lerp(120, 178, smooth(0.5, 0.8, q.u))),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = GRAPE; g.fillRect(S.l - 20, S.t - 20, 700, 500); fall(g, 10, 120, 92, 118, [[1, 0.3], [1.38, 0.4], [1.8, 0.5]]);
        // a curtain, one fold after the other
        for (const [x, w] of [[-226, 34], [-176, 9], [-128, 20], [-76, 9], [-22, 18], [44, 9], [104, 18], [150, 9], [196, 22], [246, 24]]) dark(g, [x - w * 0.24, -70, x + w * 0.24, -70, x + w * 0.34, 120, x + w, 290, x - w, 290, x - w * 0.4, 140], { len: w > 15 ? [5, 21] : [3, 9], w: 7 });
        dark(g, [-260, -80, 260, -80, 260, 10, 150, 16, 60, 4, -40, 16, -140, 4, -260, 12], { len: [5, 22], w: 9 }); dark(g, [-260, 288, 260, 288, 260, 360, -260, 360], { len: [6, 22], w: 9 });
      }, all());
      // ---- he is under there somewhere
      Q.cloth = form('36,98 -4,104 -40,128 -58,170 -66,220 -92,272 -102,330! 176,330! 160,272 134,220 124,170 106,128 72,104', { w: [3, 8], shade: 0.7 }); Q.clothLn = merge(...['-26,124,1 -50,172,5 -62,250,2', '88,126,.8 112,174,4 132,246,1.4', '-70,236,1 -84,278,5 -88,316,1', '124,236,1 144,278,4 152,314,1'].map((q) => brush(q))); Q.fold = blot('60,250! 107,260 116,286 105,306 112,346! 40,350!'); Q.foldLn = brush('102,262,1 113,286,4.6 102,306,4 107,340,1');
      Q.cam = bake((g) => {
        g.translate(-6, -192); const f = form('-66,122! 78,120! 80,262! -68,264!', { w: [3.4, 8] }); cut(g, f, SUN, (g) => { quad(g, [56, 110, 100, 110, 100, 280, 48, 280], NIGHT); quad(g, [-80, 254, 100, 250, 100, 280, -80, 280], NIGHT); });
        for (const y of [132, 245]) { dot(g, -55, y, 6, 6, NIGHT); dot(g, -55, y, 3.4, 3.4, BONE); }
        // the ring of the lens
        dot(g, 9, 196, 58, 58, NIGHT); dot(g, 6, 192, 53, 53, BONE); g.save(); g.beginPath(); g.arc(6.4, 192.4, 54, 0, TAU); g.clip(); quad(g, [52, 110, 90, 110, 90, 280, 20, 280], NIGHT); g.restore();
      }, [-126, -94, 124, 154]);
      // ---- the birdie. 0,0 is where it stands
      Q.bird = form('-34,2 -50,-22 -56,-56 -44,-82! -24,-92 0,-84 26,-92 46,-80! 57,-54 50,-20 36,2 0,10', { w: [3, 7], shade: 0.7 }); Q.birdLn = merge(brush('-39,-74,1 -50,-48,6 -41,-16,1'), brush('-20,-30,1 -14,-12,4.6 -18,2,1'), brush('14,-30,1 20,-12,4.6 14,2,1'), brush('40,-66,1 47,-44,4.6 42,-18,1'));
      Q.ruff = form('-34,-74! -44,-86 -30,-90! -32,-104 -14,-98! -8,-110 4,-99! 18,-108 20,-96! 36,-100 32,-86! 44,-78 30,-72! 26,-60 12,-68! 2,-56 -8,-68! -24,-58', { w: [2, 5.4], step: 3 });
      Q.skull = form('-24,-16 -22,-36 -6,-48 12,-46 26,-32 27,-12 18,4 4,12 -12,8', { w: [2.2, 5.6], shade: 0.7 }); Q.skullSh = shade('14,-54! 40,-50! 40,20! 2,20! 16,0 18,-26'); Q.beak = form('-13,-6 0,-12 13,-6 16,8 10,22 3,38! -4,24 -14,12', { w: [2, 5] }); Q.beakSh = shade('4,-14! 24,-10! 24,40! 2,42!'); Q.wattle = form('-6,10 6,10 9,24 2,34 -6,24', { w: [1.6, 3.6] });
      Q.wing = form('0,0! 26,-20 60,-34 98,-32! 88,-20! 104,-10! 86,-4! 98,10! 76,10! 82,24! 50,20 18,16!', { w: [2.4, 6] });
      // ---- paper
      Q.print = form('-92,-116! 91,-118! 93,118! -90,116!', { w: [2.4, 9] }); const you = (box, fn) => bake((g) => { g.scale(0.72, 0.72); g.translate(0, 243); fn(g, BT.Hero); }, box);
      Q.you = you([-104, -146, 104, 112], (g, H) => { H.stand(g, 0); H.head(g); }); Q.brim = you([-104, -146, 104, 20], (g, H) => H.hat(g)); Q.lens = bake((g) => { g.scale(0.9, 0.9); g.translate(0, 243); for (const f of ['head', 'look', 'hat']) BT.Hero[f](g); line(g, [[-20, -207, 1], [2, -200, 4], [24, -207, 3]], NIGHT); }, [-126, -172, 126, 60], { zoom: 0.4 });
      Q.fall = [0, 1, 2, 3, 4, 5].map((i) => ({ x: hash(i * 7) * 60, d: 0.4 + Math.abs(hash(i * 3)) * 0.4, s: hash(i * 11) }));
    },
    draw(g, t, q, Q) {
      const u = q.u, on = q.pick >= 0, face = q.pick === 1, snap = 0.24, after = on ? u - snap : -1, press = on ? smooth(0.1, snap, u) * (1 - smooth(snap + 0.12, snap + 0.3, u)) : 0;
      if (on && after >= 0 && after < 0.11 && !q.calm) { // there it goes
        g.fillStyle = BONE; g.fillRect(S.l - 9, S.t - 9, 500, 460); if (after > 0.045) { g.save(); g.scale(-1, 1); Q.cloth.out.fill(g, NIGHT); at(g, 41, 146, 0, 1, () => { Q.bird.out.fill(g, NIGHT); dot(g, 0, -104, 34, 36, NIGHT); for (const s of [-1, 1]) dot(g, s * 13, -110, 10, 10, BONE); }); dot(g, 32, 228, 60, 60, NIGHT); dot(g, 32, 228, 40, 40, BONE); for (const x of [-196, -120, 128, 200]) quad(g, [x - 6, -40, x + 6, -40, x + 12, 290, x - 14, 290], NIGHT); g.restore(); } return; }
      g.save(); g.scale(-1, 1); Q.back.draw(g); const hum = Math.sin(t * 1.6), ko = face ? inCubic(part(after, 0.1, 0.42)) : 0, lift = Math.sin(t * 0.9) * 5 + press * -6, CX = 32, CY = 228;
      g.save(); if (on && after < 0.4 && after > 0) quake(g, t, (0.4 - after) * 1.6);
      // the birdie. Every few seconds it tries the other eye
      const c = q.clock % 5.2, tilt = 0.34 * (smooth(1.5, 1.62, c) * (1 - smooth(3.1, 3.2, c)) * 2 - 1) * (c > 4.6 ? 1 - smooth(4.6, 4.7, c) : smooth(0, 0.1, c)) * q.still, near = press * 8 + 6 * F.beat(q.clock, 9.4, 2.6) * q.still;
      const bird = () => at(g, CX + 9, 149 + hum * 1.2 + ko * 30, ko * 2.6, 0.98, () => {
        const open = face && after > 0 ? spring(after, 0.02, 0.16, 2) : 0; if (open > 0.05) for (const s of [-1, 1]) at(g, s * 34, -58, 0, s, () => { g.rotate(-0.2 - Math.sin(u * 40) * 0.24); cut(g, Q.wing, NIGHT, (g) => { for (const y of [-18, -2, 12]) line(g, [[20, y * 0.4, 1], [56, y, 3.6], [88, y, 1]], GRAPE); }); }, 1);
        cut(g, Q.bird, NIGHT, (g) => Q.birdLn.fill(g, GRAPE)); for (const s of [-1, 1]) for (const d of [-7, 0, 7]) { line(g, [[s * 16, 0, 7], [s * 16 + d * 1.2, 10, 7], [s * 16 + d * 1.6, 17, 3]], NIGHT); line(g, [[s * 16, 0, 3.4], [s * 16 + d * 1.2, 9, 3.6], [s * 16 + d * 1.5, 14, 1.4]], SUN); }
        at(g, 0, -10, 0, 1, () => cut(g, Q.ruff, BONE, (g) => quad(g, [22, -120, 60, -120, 60, -40, 6, -40], NIGHT)));
        const dead = face && after > 0.06; at(g, 0, -92 + near, tilt * (1 - ko), 1.12 + near * 0.014, () => { const bl = dead ? 0 : blink(on ? 1 : t, 3.4, 0.5); const L = q.see(-41, 52, [0.02 - tilt * 0.3, 0.16]); buzzard(g, t, Q, { look: q.look ? [-L[0], L[1]] : L, wide: dead ? 1 : 0, out: dead && after > 0.3, lid: dead ? 0 : Math.max(bl, on && after > 0 ? 1 : 0.24 - near * 0.03) }); });
        // it dressed for this
        if (!dead) at(g, 1, -48, tilt * 0.3, 1.1, () => { for (const s of [-1, 1]) { quad(g, [0, 0, s * 21, -11, s * 21, 11], NIGHT); quad(g, [s * 2, 0, s * 17.6, -7.4, s * 17.6, 7.4], SUN); } dot(g, 0, 0, 5.6, 5.6, NIGHT); dot(g, -0.4, -0.4, 3.2, 3.2, HOT); }); });
      if (ko > 0) bird();
      cut(g, Q.cloth, NIGHT, (g) => Q.clothLn.fill(g, GRAPE));
      // his two hands: one keeps the powder up, one keeps you waiting
      const px = -116, py = 92 + lift; tube(g, [[-52, 238, 40], [-72, 220, 38], [px + 15, py + 104, 31], [px + 3, py + 81, 25]], BONE, { w: [2, 6], ink: NIGHT, blunt: 0.2, inside: (g, s, N) => { stripes(g, s, N, { gap: 11, color: HOT, bow: 4 }); combed(g, s, N, 0.24, NIGHT, 7); } });
      // like a torch: the handle stands across his fist and looks out below it
      at(g, px, py + 39, 0, -0.62, () => F.hold.shaft(g, SKIN, { r: 6.5, wrist: [2, 62] }, (g) => { line(g, [[0, 58, 13], [0, -60, 13]], NIGHT); line(g, [[-1, 55, 7], [-1, -60, 7]], SUN); }), 0.62);
      quad(g, [px - 54, py - 10, px + 52, py - 12, px + 46, py + 8, px - 48, py + 10], NIGHT); quad(g, [px - 49, py - 6, px + 46, py - 8, px + 42, py + 3.4, px - 44, py + 5.4], TEAL); if (after < 0) { blot2(g, [px - 38, py - 8, px - 22, py - 24, px + 2, py - 27, px + 24, py - 22, px + 36, py - 9], NIGHT); blot2(g, [px - 30, py - 9, px - 18, py - 21, px + 2, py - 23, px + 20, py - 19, px + 28, py - 9], BONE); if (press > 0.3) bang(g, px, py - 20, 26 * press, 3, SUN); }
      Q.cam.draw(g, CX, CY);
      // the lens. You are in there, and you are the wrong way up
      at(g, CX, CY, 0, 1, () => { const hunt = Math.sin(q.clock * 0.7), ra = lerp(15 + press * 14, 19 + 5 * hunt + 1.6 * Math.sin(t * 5) * clamp(hunt * 6), q.still), a0 = t * 0.12 + ra * 0.03, blade = (r) => { g.beginPath(); for (let i = 0; i < 7; i++) { const a = a0 + i / 7 * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }; dot(g, 1, 1, 43, 43, NIGHT); g.save(); g.beginPath(); g.arc(0, 0, 39, 0, TAU); g.clip(); g.fillStyle = TEAL; g.fillRect(-40, -40, 80, 80); for (let i = 0; i < 7; i++) { const a = a0 + i / 7 * TAU; line(g, [[Math.cos(a) * ra, Math.sin(a) * ra, 1.6], [Math.cos(a + 0.62) * 28, Math.sin(a + 0.62) * 28, 3], [Math.cos(a + 1.05) * 41, Math.sin(a + 1.05) * 41, 3]], NIGHT); }
        blade(ra + 3); g.fillStyle = NIGHT; g.fill(); g.save(); blade(ra); g.fillStyle = SUN; g.fill(); g.clip(); at(g, 0, -7, Math.PI + Math.sin(t * 1.3) * 0.06, 0.24, () => { Q.lens.draw(g); }); g.restore();
        blot2(g, [-44, -6, -34, -34, -4, -44, -6, -36, -26, -26, -32, -2], BONE); g.restore(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + hunt * 0.5, x = Math.cos(a), y = Math.sin(a); if (x * 50 < 44 - (y * 50 + 82) * 0.19) line(g, [[x * 43, y * 43, 3.4], [x * 50, y * 50, 3.4]], NIGHT); }
        if (face && after > 0) for (const [a, l, sd] of [[-2.3, 48, 1], [-1, 54, 2], [0.2, 50, 3], [1.5, 46, 4], [2.8, 48, 6]]) { const R = rnd(sd), P = [[4, -8, 9, 1]]; let x = 4, y = -8, b = a; for (let i = 1; i < 4; i++) { b += (i % 2 ? 1 : -1) * R.range(0.3, 0.7); x += Math.cos(b) * l / 3; y += Math.sin(b) * l / 3; P.push([x, y, [0, 6, 4, 1][i], 1]); } line(g, P.map((z) => [z[0] + 1.4, z[1] + 1.6, z[2] + 4, 1]), NIGHT); line(g, P, BONE); } });
      if (ko <= 0) bird();
      // the bulb
      const bx = 150, by = 220 + Math.sin(t * 1.6 + 1) * 2; tube(g, [[78, 302, 40], [120, 311, 38], [bx - 4, by + 80, 32], [bx, by + 62, 28]], BONE, { w: [2, 6], ink: NIGHT, blunt: 0.2, inside: (g, s, N) => { stripes(g, s, N, { gap: 11, color: HOT, bow: 4, start: 1 }); combed(g, s, N, 0.2, NIGHT, 9); } }); Q.fold.fill(g, NIGHT); Q.foldLn.fill(g, GRAPE); { // the bulb lies in his hand, the thumb comes round the front of it and presses. One hose from the camera to the bulb, in front of the cloth, and in under the thumb
        const z = 1 - press * 0.24, breath = Math.max(0, Math.sin(t * 3.1)) * 0.02; at(g, bx, by + 12, 0.06, 0.62, () => F.hold.cup(g, SKIN, { r: 34 * z, wrist: [-2, 88] }, (g) => { g.save(); g.scale(1 / 0.62, 1 / 0.62); g.rotate(-0.06); g.translate(-bx, -by - 12); line(g, [[CX + 50, 236, 8], [CX + 74, 262, 8], [CX + 96, 254, 8], [bx - 12, by + 20, 8]], NIGHT); line(g, [[CX + 50, 235, 3], [CX + 74, 261, 3], [CX + 96, 253, 3], [bx - 12, by + 20, 3]], HOT); g.restore();
          const k = z - breath; dot(g, 1, 1, 34 * k + 4, 38 * k + 4, NIGHT); dot(g, 0, 0, 34 * k, 38 * k, HOT); dot(g, 12, -18, 6, 9, BONE, -0.5); })); }
      if (after > 0 && after < 0.9) for (let i = 0; i < 7; i++) { const a = part(after, i * 0.02, 0.6 + i * 0.04), x = px - 40 + i * 13 + hash(i) * 14 * a, y = py - 14 - outCubic(a) * (60 + (i % 3) * 22), r = (10 + (i % 3) * 5) * Math.sin(Math.PI * Math.min(1, a * 0.9 + 0.12)); if (r > 2) { dot(g, x + 2, y + 2.4, r + 3, r + 3, NIGHT); dot(g, x, y, r, r, BONE); } }
      if (ko >= 1) for (const s of [-1, 1]) { const X = CX + 14, k = Math.sin(t * 2 + s) * 0.05, y = 104 + (1 - spring(after, 0.42, 0.24, 2.4)) * 40; line(g, [[X + s * 13, 122, 9], [X + s * 14, y - 6, 9]], NIGHT); line(g, [[X + s * 13, 122, 4.6], [X + s * 14, y - 6, 4.6]], SUN); for (const d of [-1, 0, 1]) { line(g, [[X + s * 14, y - 4, 8], [X + s * 14 + d * 9 + k * 20, y - 16, 7], [X + s * 14 + d * 13 + k * 30, y - 24, 2.4]], NIGHT); line(g, [[X + s * 14, y - 4, 4], [X + s * 14 + d * 9 + k * 20, y - 15, 3.4], [X + s * 14 + d * 12.4 + k * 30, y - 21, 1]], SUN); } }
      if (face && after > 0.1) for (const f of Q.fall) { const a = (after - 0.1) * f.d, y = 40 + a * 260; if (y < 300) at(g, CX + 20 + f.x + Math.sin(a * 9 + f.s * 5) * 20, y, Math.sin(a * 9 + f.s * 5) * 0.8, 1, () => { quad(g, [-13, 0, 0, -7, 14, 0, 0, 7], NIGHT); line(g, [[-10, 0, 2], [10, 0, 3]], BONE); }); }
      g.restore(); g.restore();
      // and there you are, for ever
      if (after > 0.2) { const k = spring(after, 0.2, 0.34, 2.2), sway = Math.sin(t * 1.3) * 0.012; at(g, Math.min(80, S.half - 92), lerp(-240, 184, k), 0.09 + sway - (1 - k) * 0.6, 0.94, () => portrait(g, t, face, Q)); }
    },
  });
  /* its head. 0,0 is between the eyes. o: look, lid, wide 0..1 it has seen your face, out: that was too much */
  function buzzard(g, t, Q, o) {
    Q.wattle.draw(g, HOT, NIGHT); cut(g, Q.skull, HOT, (g) => Q.skullSh.fill(g, NIGHT)); for (const h of [-10, 0, 9]) line(g, [[h * 0.6, -44, 3.4], [h * 1.1, -56, 3], [h * 1.9, -65 - Math.sin(t * 3 + h) * 1.5, 1]], NIGHT);
    for (const s of [-1, 1]) { if (o.out) { line(g, [[s * 11 - 5, -20, 2], [s * 11 + 5, -10, 3.4]], BONE); line(g, [[s * 11 + 5, -20, 2], [s * 11 - 5, -10, 3.4]], BONE); } else peep(g, s, { x: s * 11, y: -16, r: 9.6 + o.wide * 3, look: o.look, pupil: o.wide ? 0.2 : 0.34, lid: o.lid, ang: o.wide ? 0 : 0.2 }, { lid: HOT, white: SUN, rim: 2.8 }); }
    cut(g, Q.beak, BONE, (g) => Q.beakSh.fill(g, NIGHT)); dot(g, -5, -1, 2, 3, NIGHT);
  }
  /* one print. pull: the face you make when they say one more, a nice one */
  function portrait(g, t, pull, Q) {
    Q.print.draw(g, BONE, NIGHT); g.save(); g.beginPath(); g.moveTo(-79, -104); g.lineTo(78, -105); g.lineTo(79, 78); g.lineTo(-78, 77); g.closePath(); g.fillStyle = NIGHT; g.fill(); g.clip(); g.fillStyle = TEAL; g.fillRect(-90, -110, 180, 200); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2; quad(g, [0, -20, Math.cos(a) * 170, -20 + Math.sin(a) * 170, Math.cos(a + 0.34) * 170, -20 + Math.sin(a + 0.34) * 170], GRAPE); }
    if (!pull) at(g, 48, -40, 0.2, 0.96, () => { at(g, 2, 98, 0, 1, () => { Q.bird.draw(g, NIGHT, NIGHT); at(g, -34, -52, 0, -1, () => cut(g, Q.wing, NIGHT, (g) => { for (const y of [-18, -2, 12]) line(g, [[20, y * 0.4, 1], [56, y, 3.6], [88, y, 1]], GRAPE); }), 1); cut(g, Q.ruff, BONE); }); buzzard(g, t, Q, { look: [0, 0], lid: 1, wide: 0 }); });
    at(g, pull ? 2 : -18, pull ? 10 : 24, pull ? 0.05 : -0.05, pull ? 0.86 : 0.92, () => {
      Q.you.draw(g); if (pull) g.translate(0, -8);
      if (pull) {
        for (const s of [-1, 1]) peep(g, s, { x: s * 18, y: 4, r: s < 0 ? 13 : 10, look: [-s * 0.95, 0.3], pupil: 0.36, lid: 0 }, { rim: 3.2 });
        dot(g, 0, 21, 6, 5, NIGHT); dot(g, -0.5, 20, 3.4, 2.4, HOT); blot2(g, [-40, 30, -20, 24, 0, 28, 20, 24, 40, 30, 30, 50, 0, 58, -30, 50], NIGHT); for (let i = -3; i < 4; i++) quad(g, [i * 9 - 4, 29, i * 9 + 4, 29, i * 9 + 3.4, 36, i * 9 - 3.4, 36], BONE); const w = Math.sin(t * 9) * 2; tube(g, [[0, 44, 19], [2 + w * 0.4, 62, 20], [5 + w, 80, 17]], HOT, { w: [2, 5], ink: NIGHT }); line(g, [[1, 48, 1], [3 + w * 0.4, 62, 3.4], [5 + w, 74, 1]], NIGHT);
        for (const s of [-1, 1]) { BT.Hero.sleeve(g, [[s * 81, 92, 27], [s * 66, 54, 22]], { w: [2, 5], gap: 8, start: 1, bare: 1 }); // one finger is hooked into the corner of the mouth, the other three are folded away from us: we see the backs of two hands
          tube(g, [[s * 69, 63, 22], [s * 65, 51, 26]], BONE, { w: [1.8, 4], ink: NIGHT, round: 1 }); for (let i = 2; i >= 0; i--) tube(g, [[s * 64, 50 + i * 6.6, 8], [s * (52 + i * 1.6), 50 + i * 6.8, 7.6]], BONE, { w: [1.6, 3.4], ink: NIGHT, root: 7 }); tube(g, [[s * 65, 44, 13], [s * 52, 38, 12], [s * 38, 38, 10]], BONE, { w: [1.8, 4], ink: NIGHT, root: 9 }); }
      } else {
        at(g, 0, 0, 0, 0.72, () => { g.translate(0, 243); BT.Hero.look(g, { look: { x: 0, y: 0 }, blink: 0.12 }); BT.Hero.grin(g); }); const z = 0.8 + 0.2 * Math.sin(t * 5); bang(g, 25, 20, 11 * z, 2, SUN, NIGHT, 4);
      }
      Q.brim.draw(g);
    }); g.restore();
    pen(g, pull ? 'retake' : 'nice', -4, 97, 24, -0.03, pull ? HOT : NIGHT);
  }

  // ============================================================ 5 SWAP MEET BEHIND THE GYM. They wear the masks all day
  const VOLT = '#2b7cff', CLAWS = { fill: NIGHT, ink: NIGHT, nail: BONE, hi: VOLT };
  scene('swap', {
    picks: ['swap', 'leave'], dur: [1.6, 1.1], eye: (q) => (q.pick === 0 ? lerp(146, 186, smooth(0.8, 1.1, q.u)) : q.pick === 1 ? lerp(146, 206, smooth(0.2, 0.5, q.u)) : 146),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // a brick wall, and one lamp on it
        for (const [r, c] of [[0, 3], [1, -5], [2, 4], [3, -5], [4, 4], [5, -5], [6, -5], [6, 4], [7, 4], [8, -5], [8, 4]]) { const x = c * 46 + (r % 2) * 23, y = r * 24 - 14; quad(g, [x + 2, y + 2, x + 44, y + 2, x + 44, y + 22, x + 2, y + 22], TEAL); }
        dot(g, 0, 112, 176, 176, NIGHT); g.save(); g.beginPath(); g.arc(0, 112, 168, 0, TAU); g.clip(); g.fillStyle = SUN; g.fillRect(-200, -80, 400, 400); for (let r = -3; r < 12; r++) { const y = r * 24 - 14; quad(g, [-200, y - 1.8, 200, y - 1.8, 200, y + 1.8, -200, y + 1.8], NIGHT); for (let c = -5; c < 6; c++) { const x = c * 46 + (Math.abs(r) % 2) * 23; quad(g, [x - 1.8, y, x + 1.8, y, x + 1.8, y + 24, x - 1.8, y + 24], NIGHT); } }
        // a brick here and there has seen more weather than the others
        g.globalAlpha = 0.2; for (const [r, c] of [[0, -2], [1, 1], [2, -4], [3, 2], [4, -3], [5, 0], [6, 2], [2, 0], [8, -2]]) { const x = c * 46 + (r % 2) * 23, y = r * 24 - 14; quad(g, [x + 2, y + 2, x + 44, y + 2, x + 44, y + 22, x + 2, y + 22], HOT); } g.globalAlpha = 1; g.restore();
        fall(g, 0, 60, 84, 84, [[1, 0.22], [1.36, 0.34], [1.72, 0.44]]); glow(g, 0, 112, 158, 176);
        // a pipe down the wall, a wire, and two who are waiting to see how this goes
        for (const x of [-196, 190]) { quad(g, [x - 9, -60, x + 9, -60, x + 9, 300, x - 9, 300], GLOOM); quad(g, [x - 9, -60, x - 4, -60, x - 4, 300, x - 9, 300], '#4a3a2c'); for (const y of [40, 190]) quad(g, [x - 13, y, x + 13, y, x + 13, y + 10, x - 13, y + 10], GLOOM); }
      }, all());
      Q.bin = bake((g) => {
        const f = form('-196,226! 192,224! 178,360! -182,360!', { w: [3, 8] });
        cut(g, f, TEAL, (g) => { quad(g, [118, 210, 220, 210, 220, 380, 96, 380], NIGHT); for (const x of [-150, -86, 74]) quad(g, [x - 3, 246, x + 3, 246, x + 5, 352, x - 1, 352], NIGHT); });
        form('-206,220! 202,217! 203,234! -207,237!', { w: [2.6, 6] }).draw(g, BONE, NIGHT);
        // what they do here, for people in a hurry
        const c = form('-62,250! 58,246! 60,322! -58,326!', { w: [2.4, 6] }); c.draw(g, BONE, NIGHT); for (const [y, s, col] of [[271, 1, HOT], [302, -1, NIGHT]]) { const q = (x) => -1 + s * x; quad(g, [q(-44), y - 6, q(16), y - 7, q(16), y - 17, q(46), y, q(16), y + 16, q(16), y + 6, q(-44), y + 7], col); } for (const x of [-50, 48]) dot(g, x, x < 0 ? 258 : 254, 3, 3, NIGHT);
      }, [-214, 208, 210, 344]);
      // ---- one of them. 0,0 is between the eyes
      const both = (str) => { const m = str.trim().split(/\s+/).map((q) => { const c = q.endsWith('!'), a = q.replace('!', '').split(',').map(Number); return [a, c]; }); return [...m.map(([a, c]) => `${a[0]},${a[1]}${c ? '!' : ''}`), ...m.slice().reverse().filter(([a]) => a[0]).map(([a, c]) => `${-a[0]},${a[1]}${c ? '!' : ''}`)].join(' '); };
      Q.head = form(both('0,-44 -20,-45 -34,-50 -44,-66! -56,-50 -57,-32! -58,-12 -80,8! -64,14 -72,28! -52,32 -54,46! -34,46 -18,54 0,58'), { w: [2.6, 7], shade: 0.7, step: 3 });
      Q.headSh = shade('46,-80! 110,-80! 110,80! 24,80!'); Q.ear = merge(blot('-44,-58! -51,-48 -51,-38! -42,-44!'), blot('44,-58! 51,-48 51,-38! 42,-44!'));
      Q.mask = blot(both('0,2 -8,-8 -20,-17 -36,-16 -50,-4 -64,16! -44,19 -28,19 -12,14 0,20')); Q.browL = blot('-9,-19! -20,-31 -38,-31 -53,-13! -36,-23 -20,-23'); Q.browR = blot('9,-19! 20,-31 38,-31 53,-13! 36,-23 20,-23'); Q.blaze = blot('0,-46! 6,-30 4,-12! 0,-6 -4,-12! -6,-30');
      Q.snout = form('0,8 -9,11 -24,24 -26,38 -16,50 0,55 16,50 26,38 24,24 9,11', { w: [2, 5] }); Q.snoutSh = shade('12,2! 40,2! 40,64! 4,64!');
      Q.chest = form('-34,40 -62,70 -76,120 -80,170! 80,170! 76,120 62,70 34,40 0,34', { w: [2.6, 7] }); Q.chestSh = shade('32,30! 100,30! 100,180! 44,180!');
      Q.fedora = form('-34,2! -40,-24 -30,-46 -12,-40! 0,-34 14,-42! 34,-46 42,-22 36,3!', { w: [2.4, 6] }); Q.brim = form('-66,4 -40,-8! 0,-2 42,-9! 68,2 50,16 0,20 -48,17', { w: [2.4, 6] }); Q.fedSh = shade('16,-52! 60,-52! 60,20! 10,20! 22,-14'); Q.tin = form('-34,6! -33,-34! 33,-37! 35,4! 0,14', { w: [2.4, 6] }); Q.tinLid = form('-33,-34 -14,-43 14,-45 33,-37 14,-29 -14,-27', { w: [1.8, 4] }); Q.lidUp = form('-26,-31! -44,-58 -28,-76 2,-72 16,-54 -4,-36!', { w: [2, 4.6] });
      Q.bag2 = form('-22,-22! -16,-30! -9,-23! -2,-31! 5,-23! 12,-30! 21,-21! 24,24 0,28 -24,24', { w: [2.2, 6] }); Q.bagSh2 = shade('11,-36! 40,-36! 40,40! 7,40!');
      Q.sock = form('-42,-6! -46,-34 -28,-56 -4,-60! 10,-78 34,-76 30,-54! 42,-40 45,-6! 0,2', { w: [2.4, 6] });
      Q.lid = bake((g) => { cut(g, form('-212,-22! 208,-26! 206,4! -210,8!', { w: [3, 7] }), TEAL, (g) => { quad(g, [112, -40, 230, -40, 230, 20, 102, 20], NIGHT); quad(g, [-220, 1, 220, -3, 220, 20, -220, 20], NIGHT); }); form('-26,-34! 26,-36! 24,-22! -24,-20!', { w: [2, 5] }).draw(g, BONE, NIGHT); }, [-220, -44, 216, 18]);
    },
    draw(g, t, q, Q) {
      const u = q.u, deal = q.pick === 0, go = q.pick === 1, items = q.items && q.items.length ? q.items : ['ruler', 'stopwatch', 'magnet'], give = q.give || q.item || 'eraser', slam = 0.46;
      g.save(); g.translate(0, 18); if (go && u > slam) quake(g, t, (1 - part(u, slam, slam + 0.3)) * 1.2); Q.back.draw(g);

      const sink = (i) => (go ? inCubic(part(u, 0.1 + i * 0.05, 0.32 + i * 0.05)) * 190 : 0), c = q.clock % 7, nod = (i) => Math.sin(t * 1.7 + i * 1.9) * 1.6;
      /* who looks at whom: at you, except when somebody has a thought about your coat */
      const side = Math.max(smooth(4.2, 4.35, c) * (1 - smooth(5.4, 5.55, c)) * q.still, go ? smooth(0, 0.06, u) * (1 - smooth(0.12, 0.16, u)) : 0), you = q.see(0, 130, [0, 0.12]);
      /* he bites it, he nods, it goes under the hat. Then the bags are opened, and not before */
      const bite = deal ? smooth(0.3, 0.38, u) * (1 - smooth(0.54, 0.6, u)) : 0, chomp = deal && u > 0.38 && u < 0.56 ? Math.abs(Math.sin((u - 0.38) * 34)) : 0, yes = deal ? part(u, 0.88, 0.94) : 0, hat = deal ? spring(u, 0.58, 0.12, 2) * (1 - inCubic(part(u, 0.78, 0.84))) : 0, open = (i) => (deal ? u - [0.94, 1.14, 1.04][i] : -9);
      // tails first. When they duck, nothing of them shows below the edge, not even next to it
      g.save(); if (go) { g.beginPath(); g.rect(S.l - 20, S.t - 60, 520, 232 - S.t + 60); g.clip(); } for (const [x, y, s, i] of [[-158, 232, -1, 0], [150, 232, 1, 2]]) { const w = Math.sin(t * 1.5 + i * 2), Y = y + sink(i); if (sink(i) < 170) tube(g, [[x, Y, 24], [x + s * 30, Y - 48, 34], [x + s * (28 + w * 5), Y - 98, 37], [x + s * (40 + w * 12), Y - 148, 18]], VOLT, { w: [2.6, 6], ink: NIGHT, inside: (g, s2, N) => stripes(g, s2, N, { gap: 21, bow: 6, start: 1, color: NIGHT }) }); } g.restore();
      /* two paws. how: 'open' has nothing in them; 'keep' has hold of the bag from both sides, 'give' of what was in it, further down: the palms and the thumbs are behind it, four fingers each come round to our side.
         behind: only what is behind the thing, else only what is in front of it */
      const paws = (behind, x, y, z, gap, rub, how) => { for (const s of [-1, 1]) { const px = x + s * gap, py = y + rub * s * 3, open = how === 'open';
        if (behind) { tube(g, [[x + s * 56 * z, y - 28 * z, 27 * z], [x + s * 58 * z, y - 6 * z, 30 * z], [px + s * 20 * z, py + 8 * z, 27 * z]], VOLT, { w: [2, 5.4], ink: NIGHT, round: 1 }); at(g, px, py, s * -0.5 + rub * 0.16 * s, z, () => { dot(g, 0, 4, 13, 12, NIGHT); if (!open) return; line(g, [[s * -4, 0, 8], [s * -15, -3, 6.4], [s * -20, -8, 1.6]], NIGHT); for (let i = 0; i < 4; i++) { const b = -2.2 + i * 0.4, l = 17 + (i === 1 || i === 2 ? 4 : 0); line(g, [[Math.cos(b) * -8 * s, 2 + Math.sin(b) * 8, 9], [Math.cos(b) * -l * s, 2 + Math.sin(b) * l, 6.4], [Math.cos(b) * -(l + 4) * s, 2 + Math.sin(b) * (l + 4), 1.6]], NIGHT); } }); }
        else if (!open) at(g, px, py + (how === 'give' ? 5 * z : 0), s * (how === 'give' ? 0.34 : 0.06), -s * z, () => { for (let i = 3; i >= 0; i--) { const Y = -7 + i * 6.6, l = (how === 'give' ? 21 : 17) + [0, 4, 2, -5][i]; tube(g, [[-5, Y + 1, 5.6], [6, Y - 0.6, 6.4], [l, Y + 0.6, 5.2]], NIGHT, { w: [0.9, 1.5], ink: BONE, root: 8 }); quad(g, [l + 0.6, Y - 1.8, l + 6.6, Y + 2.4, l + 0.6, Y + 3], NIGHT); } }, z); } };
      /* what is in the bags is nobody's business. One of them moves */
      const show = (i, x, y, z) => {
        const o = open(i), Y = y + sink(i); if (o >= 0) { const l = spring(o, 0, 0.28, 2.6); at(g, x, Y - 4, t * 0.3 * (i % 2 ? 1 : -1), 1, () => bang(g, 0, 0, (o < 0.12 ? 50 : 38) * (0.6 + 0.4 * l), 21 + i, i === 1 ? SUN : BONE)); thing(g, items[i % items.length], x, Y - 4 - 16 * Math.sin(clamp(o / 0.28) * Math.PI), z * l, t, Math.sin(t * 1.5 + i * 2) * 0.08); return; }
        const near = deal ? smooth(-0.14, 0, o) : 0, hop = i === 2 ? Math.max(0, Math.sin(t * 11)) * ((q.pick < 0 && c > 2 && c < 2.6) || near > 0 ? 1 : 0) : near * Math.abs(Math.sin(t * 24)); at(g, x, Y + 26 - hop * 5, Math.sin(t * 1.1 + i * 2) * 0.03 + (hop ? Math.sin(t * 31) * 0.07 : 0), z / 58, () => { g.scale(1 + near * 0.12, 1 - near * 0.12); g.translate(0, -26); cut(g, Q.bag2, BONE, (g) => Q.bagSh2.fill(g, NIGHT)); pen(g, '?', -5, 5, 31, -0.06, HOT, 'Thick'); });
      };
      // the thin one, the nervous one, and the one you talk to
      const y0 = 118 + nod(0) + sink(0), y2 = 140 + nod(2) + sink(2), jit = Math.sin(t * 27) * 0.5, by = 112 + nod(1) + sink(1) + bite * 26, wink = q.pick < 0 && c > 5.9 && c < 6.3 ? 1 : 0, shy = q.pick < 0 && c > 2 && c < 2.6;
      at(g, -114, y0, 0.04 + side * 0.05, 0.8, () => coon(g, t, Q, { look: [lerp(0.1, 0.9, side), 0.14], lid: 0.3, hat: 'sock', bt: t + 1, smile: yes }));
      at(g, 122 + jit, y2, -0.06 - side * 0.05, 0.72, () => coon(g, t, Q, { look: [lerp(-0.1, -0.9, side) + (shy ? -0.6 : 0), shy ? -0.7 : 0.14], lid: 0, wide: 1, hat: 'tin', bt: t * 1.6, smile: yes }));
      at(g, 2, by, side * -0.03 + bite * 0.08 - yes * 0.06 * Math.sin(part(u, 0.7, 0.9) * TAU), 1.06, () => coon(g, t, Q, { look: deal && u < 0.56 && u > 0.1 ? [0, 0.9] : deal && u < 0.8 && u > 0.6 ? [0, -0.9] : you, lid: deal && u > 0.46 && u < 0.56 ? 1 : 0.22 + bite * 0.2, hat: deal ? null : 'fedora', bare: hat > 0.1, boss: 1, bt: q.pick < 0 ? t : 1, wink, smile: Math.max(yes, 0.4), open: bite * (1 - chomp) }));
      if (deal) { const k = part(u, 0.6, 0.72), d = part(u, 0.74, 0.82); if (k > 0 && d < 1) thing(g, give, 2, lerp(190, by - 88, outCubic(k)) + d * 40, lerp(54, 46, k) * (1 - d * 0.6), t, k * 0.3); at(g, 2, by, -yes * 0.06 * Math.sin(part(u, 0.88, 1.08) * TAU), 1.06, () => fedora(g, Q, hat)); }
      Q.bin.draw(g);
      const rub = Math.sin(t * 7) * lerp(0.15, 1, smooth(0.4, 0.6, c) * (1 - smooth(3.2, 3.4, c))) * q.still, low = (i) => Math.min(1, sink(i) / 60); g.save(); g.beginPath(); g.rect(-250, -40, 500, go ? 259 : 282); g.clip();
      /* the hands fly apart when a bag bursts, and close round what was in it */
      const has = (i) => (open(i) < 0 ? 'keep' : open(i) < 0.16 ? 'open' : 'give'), wide = (i, k, b) => (open(i) < 0 ? k : lerp(k + 12, b, smooth(0.08, 0.24, open(i)))), hold = (i, x, y, z, gap, rub, fn, how = has(i)) => { if (low(i) < 1) paws(true, x, y, z, gap, rub, how); fn(); if (low(i) < 1) paws(false, x, y, z, gap, rub, how); };
      hold(0, -112, 214 + sink(0) + nod(0.4), 0.82, wide(0, 31, 27), 0, () => show(0, -112, 203 + nod(0.4), 58)); hold(2, 118, 217 + sink(2) + nod(2.4), 0.78, wide(2, 30, 26), 0, () => show(2, 118, 207 + nod(2.4), 56));
      const away = deal ? smooth(0.1, 0.26, u) * (1 - smooth(0.84, 0.94, u)) : 0, mine = deal && u > 0.06 && u < 0.92 ? (u > 0.27 && u < 0.58 ? 'give' : 'open') : has(1), bag = () => show(1, 2 - away * 50, 200 + nod(1.3) + away * 8, 62 - away * 12); if (mine !== has(1)) bag();
      hold(1, 2, 213 + sink(1) + nod(1.3) - bite * 30, 0.98, mine === has(1) ? wide(1, 35, 31) - Math.abs(rub) * 5 : mine === 'give' ? 29 : lerp(44, 34, smooth(0.6, 0.9, u)), rub, () => { if (mine === has(1)) bag();
      if (deal && u < 0.6) { const k = part(u, 0.06, 0.3), hy = 202 - bite * 34; thing(g, give, lerp(30, 2, k), lerp(360, hy, outCubic(k)) - Math.sin(k * Math.PI) * 20, lerp(92, 54, k), t, (1 - k) * 3 + chomp * 0.1); if (chomp > 0.7) for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.55; line(g, [[4 + Math.cos(a) * 34, 176 + Math.sin(a) * 26, 1], [4 + Math.cos(a) * 46, 176 + Math.sin(a) * 38, 4.4], [4 + Math.cos(a) * 56, 176 + Math.sin(a) * 48, 1]], BONE); } } }, mine); g.restore();
      if (go) {                                                // nobody was ever here
        const k = inCubic(part(u, 0.24, slam)), peek = smooth(0.74, 0.86, u), y = lerp(-70, 224, k) - Math.sin(part(u, slam, slam + 0.26) * Math.PI) * 14 - peek * 33; if (k > 0) { if (u > slam) quad(g, [-198, 188, 196, 186, 194, 228, -196, 230], NIGHT);
          if (peek > 0.1) for (const [x, i] of [[-112, 0], [2, 1], [118, 2]]) for (const s of [-1, 1]) peep(g, s, { x: x + s * 14, y: 209, r: 9.4, look: [Math.sin(t * 0.9 + i) > 0.5 ? 0.8 : Math.sin(t * 0.9 + i) < -0.6 ? -0.8 : 0, 0], pupil: 0.42, lid: blink(t, 2.7 + i * 0.6, i) }, { white: SUN, lid: NIGHT, rim: 0 });
          at(g, 0, y, (1 - k) * -0.16, 1, () => Q.lid.draw(g)); if (u > slam && u < slam + 0.34) for (let i = 0; i < 12; i++) { const a = part(u, slam, slam + 0.3 + (i % 4) * 0.03), s = i % 2 ? 1 : -1, x = s * (150 + (i >> 1) * 9 + a * (26 + (i % 5) * 14)), y2 = 226 - (i % 3) * 9 - a * (12 + (i % 4) * 11), r = (5 + (i * 7) % 9) * (1 - a * a); if (r > 2) { dot(g, x + 1, y2 + 1, r + 3, r + 3, NIGHT); dot(g, x, y2, r, r, BONE); } } } }
      g.restore();
    },
  });
  const fedora = (g, Q, up) => at(g, 1, -42 - up * 34, -0.1 - up * 0.16, 1, () => { cut(g, Q.fedora, HOT, (g) => { Q.fedSh.fill(g, NIGHT); quad(g, [-50, -13, 50, -16, 50, 0, -50, 4], NIGHT); }); cut(g, Q.brim, HOT, (g) => quad(g, [22, -30, 90, -30, 90, 40, 8, 40], NIGHT)); });
  /* nobody you know. o: look, lid, wide 0..1 nervous, hat, boss: gold chain and a gold tooth, wink, smile 0..1, open 0..1 the mouth, bt */
  function coon(g, t, Q, o) {
    cut(g, Q.chest, VOLT, (g) => Q.chestSh.fill(g, NIGHT));
    if (o.boss) { const w = Math.sin(t * 1.4) * 2; for (let i = -5; i < 6; i++) { const a = i * 0.2, x = Math.sin(a) * 47 + w * Math.cos(a), y = 38 + Math.cos(a) * 58 - i * i * 0.5; dot(g, x, y, 8, 8, NIGHT); dot(g, x, y, 5, 5, SUN); } }
    cut(g, Q.head, VOLT, (g) => { Q.headSh.fill(g, NIGHT); Q.ear.fill(g, NIGHT); }); Q.blaze.fill(g, NIGHT); Q.mask.fill(g, NIGHT);
    const lift = o.wide * 3 || 0; if (!o.boss || o.bare) at(g, 0, -lift, 0, 1, () => { Q.browL.fill(g, BONE); at(g, 0, o.boss ? -3 : 0, 0, 1, () => Q.browR.fill(g, BONE)); });
    const bl = blink(o.bt, 3.9, 0.3), r = 11 + (o.wide || 0) * 1.6; for (const s of [-1, 1]) { const w = o.wink && s > 0; peep(g, s, { x: s * 25, y: 0, r, look: o.look, pupil: o.wide ? 0.3 : 0.44, lid: w ? 1 : Math.max(bl, o.lid), low: o.smile * 0.34, ang: o.wide ? -0.1 : 0.12 }, { white: SUN, lid: NIGHT, rim: 0 }); if (w || bl > 0.9) line(g, [[s * 25 - 11, 0, 1], [s * 25, 4, 3], [s * 25 + 11, 0, 1]], SUN); }
    cut(g, Q.snout, BONE, (g) => Q.snoutSh.fill(g, NIGHT)); dot(g, 0.4, 19, 11, 8, NIGHT); dot(g, -3.4, 15.6, 3.2, 1.8, BONE, -0.3);
    const k = o.smile || 0; if (o.open > 0.05) { dot(g, 0, 40, 14, 3 + o.open * 9, NIGHT); quad(g, [-9, 33, -3, 33, -6, 41], BONE); quad(g, [3, 33, 9, 33, 6, 41], o.boss ? SUN : BONE); } else { line(g, [[0, 26, 3], [0, 34, 3]], NIGHT); line(g, [[-18 - k * 3, 33 - k * 5, 1.4], [-9, 40, 3.6], [0, 34, 2.6, 1], [9, 40, 3.6], [18 + k * 3, 33 - k * 5, 1.4]], NIGHT); if (o.boss) { quad(g, [-14, 37, -4, 37, -9, 50], NIGHT); quad(g, [-11.6, 39, -6.4, 39, -9, 46], SUN); } }

    if (o.hat === 'fedora') fedora(g, Q, 0);
    if (o.hat === 'tin') at(g, 2, -46, 0.12 + Math.sin(t * 27) * 0.01, 1, () => { Q.lidUp.draw(g, TEAL, NIGHT); cut(g, Q.tin, BONE, (g) => { quad(g, [-40, -22, 40, -25, 40, -4, -40, 0], HOT); pen(g, 'beans', -7, -14, 15, -0.06, BONE); quad(g, [14, -50, 50, -50, 50, 20, 12, 20], NIGHT); }); Q.tinLid.draw(g, NIGHT, NIGHT); });
    if (o.hat === 'sock') at(g, 0, -38, 0.04, 1, () => cut(g, Q.sock, BONE, (g) => { for (const y of [-20, -44]) quad(g, [-60, y, 60, y - 4, 60, y - 14, -60, y - 9], HOT); quad(g, [24, -100, 70, -100, 70, 20, 14, 20], NIGHT); }));
  }

  // ============================================================ 6 THE NURSE IS NOT A NURSE. She does care, though
  const SWAMP = '#35c653', MAW = [-140, 158, 96, 156, 106, 150, 108, 170, 60, 186, 0, 180, -60, 182, -110, 176, -140, 176];      // what is between the jaws: nobody should see the wall through her
  scene('nurse', {
    picks: ['bandage', 'good', 'clean'], dur: [1.2, 1.5, 1.1], eye: (q) => (q.pick === 0 || q.pick === 2 ? lerp(112, 178, smooth(q.pick ? 0.05 : 0.25, q.pick ? 0.25 : 0.5, q.u)) : q.pick === 1 ? lerp(112, 172, smooth(0.3, 0.6, q.u)) : 112),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = BONE; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // tiles, and a big shadow where the light from the window does not reach
        for (let r = 0; r < 8; r++) { const y = r * 40 + 12; quad(g, [-250, y - 1.6, 250, y - 1.6, 250, y + 1.6, -250, y + 1.6], TEAL); for (let c = -5; c < 4; c++) { const x = c * 58 + (r % 2) * 29; quad(g, [x - 1.6, y, x + 1.6, y, x + 1.6, y + 40, x - 1.6, y + 40], TEAL); } }
        fall(g, -66, 112, 100, 128, [[1, 0.2], [1.42, 0.3], [1.9, 0.46]]);
        dark(g, [96, -60, 260, -60, 260, 360, 62, 360, 98, 240, 76, 170, 104, 96, 72, 30], { len: [10, 46], w: 13 }); quad(g, [-250, 299, 250, 299, 250, 360, -250, 360], NIGHT); dark(g, [-250, -60, 250, -60, 250, 2, 60, 9, -90, 1, -250, 11], { len: [5, 20], w: 9 });
        // somebody who has been waiting longer than you. He belongs to the room, every school has one
        at(g, 157, 44, 0.04, 1, () => { const C = '#57493c'; line(g, [[0, -60, 4], [0, -24, 3]], GLOOM); blot('-17,-10 -12,-24 0,-28 13,-24 17,-10 12,1 9,10! -8,10! -11,1').fill(g, C); for (const q of [-1, 1]) dot(g, q * 6.6, -9, 4.6, 5.4, NIGHT); dot(g, 0, 0, 1.8, 2.6, NIGHT); for (const q of [-5, 0, 5]) line(g, [[q, 5, 1.4], [q, 10, 1.4]], NIGHT);
          line(g, [[0, 12, 5], [1, 92, 5]], C); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) line(g, [[0, 26 + i * 11, 4], [q * (20 - Math.abs(i - 1.6) * 2.4), 24 + i * 11, 4.4], [q * (19 - Math.abs(i - 1.6) * 3), 33 + i * 11, 2]], C); blot('-20,92 0,96 20,92 17,108 4,112 0,104 -4,112 -17,108').fill(g, C);
          for (const q of [-1, 1]) { line(g, [[q * 20, 24, 5], [q * 27, 62, 4.4], [q * 25, 100, 4]], C); line(g, [[q * 11, 110, 6], [q * 12, 160, 5], [q * 13, 214, 4.4]], C); } });
        // read the smallest line you can
        g.save(); g.translate(-34, -2); form('-72,14! 10,12! 12,106! -74,107!', { w: [2.4, 6] }).draw(g, BONE, NIGHT); pen(g, 'YOU', -31, 34, 31, 0, NIGHT, 'Thick'); pen(g, 'LOOK', -31, 60, 20, 0, NIGHT, 'Thick'); pen(g, 'TASTY', -31, 81, 14.6, 0, HOT, 'Thick'); for (let i = 0; i < 5; i++) dot(g, -51 + i * 10, 97, 2, 2.6, NIGHT);
        g.restore();
        // the shelf
        g.save(); g.translate(-36, 0); quad(g, [-240, 82, -96, 82, -96, 93, -240, 93], NIGHT); for (const x of [-206, -118]) quad(g, [x, 90, x + 9, 90, x, 114], NIGHT);
        cut(g, form('-172,82! -174,50 -166,40! -136,40! -128,50 -130,82!', { w: [2, 5.4] }), TEAL, (g) => { quad(g, [-142, 30, -120, 30, -120, 90, -142, 90], NIGHT); quad(g, [-176, 58, -142, 58, -142, 75, -176, 75], BONE); pen(g, 'teeth', -158, 66, 12, -0.04, NIGHT); }); form('-170,41! -168,30! -134,30! -132,41!', { w: [2, 4] }).draw(g, HOT, NIGHT);
        cut(g, form('-214,82! -216,46 -208,34! -186,34! -178,46 -180,82!', { w: [2, 5.4] }), SUN, (g) => quad(g, [-191, 30, -170, 30, -170, 90, -191, 90], NIGHT)); g.restore();
        // everybody she has helped so far took their shoes off
        for (const [x, c] of [[-206, TEAL], [-160, HOT], [-114, SUN]]) for (const d of [0, 17]) at(g, x + d, 306 - d * 0.2, 0, 0.9, () => { cut(g, form('-17,0! -18,-18 -14,-27! -3,-26! 3,-16 15,-11 20,-3 19,2! -16,3!', { w: [1.8, 4.6] }), c, (g) => { quad(g, [-24, -5, 26, -5, 26, 8, -24, 8], BONE); quad(g, [-13, -22, -4, -22, -5, -13, -14, -12], NIGHT); }); line(g, [[-20, -5, 3], [20, -5, 3]], NIGHT); });
      }, all());
      // ---- her. The far side of the head, the long part, and the part it closes on
      Q.jaw = form('112,150 96,188 58,214 6,222 -52,219 -102,209 -138,191! -146,172! -110,172 -60,178 0,176 60,180 100,160!', { w: [3, 9], shade: 1.3 }); Q.jawSh = shade('-150,192! -96,199 -30,204 30,202 78,186 112,146! 150,150! 150,240! -150,240!');
      Q.head = form('164,214! 158,150 146,104 124,76 104,68! 98,44 80,34 60,38 50,58! 32,78 0,96 -40,110 -84,120! -96,104 -118,100 -136,112! -152,120 -160,140 -154,160! -138,172 -118,164 -98,174 -74,166 -50,177 -24,168 2,178 28,169 52,177 78,166! 96,152 104,166 112,186 124,214!', { w: [3, 9], shade: 0.9 });
      Q.headSh = join(shade('190,240! 190,40! 104,58! 119,80 131,112 137,150 138,188 134,240!'), blot('-150,170! -118,158 -98,168 -74,160 -50,171 -24,162 2,172 28,163 52,171 76,160! 80,178! -150,178!'));
      Q.scute = merge(...['14,86,1 25,98,6 40,91,1', '-32,108,1 -22,119,5.6 -7,114,1', '34,112,1 45,124,6 60,117,1', '-4,130,1 7,141,5.4 21,135,1', '-68,128,1 -58,138,5 -44,133,1', '42,144,1 52,152,4.4 63,148,1'].map((q) => brush(q))); Q.hi = merge(brush('-146,138,1 -140,122,5 -122,112,1'), brush('-78,126,1 -40,117,5 -4,103,1'), brush('62,48,1 74,41,5 88,46,1'));
      Q.far = form('16,82! 12,58 26,42 46,44 58,60 60,84!', { w: [2.6, 6] }); Q.nost = merge(blot('-124,114 -114,110 -108,117 -117,121'), blot('-140,122 -134,117 -130,123 -137,127'));
      Q.ridge = [0, 1, 2, 3].map((i) => blot(`${132 + i * 9},${84 + i * 32}! ${156 + i * 8},${76 + i * 34}! ${146 + i * 8},${106 + i * 32}!`));
      Q.cap = form('-34,16! -40,-14 -30,-26! 0,-32 32,-27! 40,-12 35,15! 0,22', { w: [2.4, 6.4] }); Q.capSh = shade('22,-40! 60,-40! 60,40! 17,40!');
      Q.gown = form('66,216! 92,198 130,196 170,206! 214,236 240,300 246,360! 20,360! 26,300 40,250', { w: [3, 8] }); Q.gownSh = shade('150,180! 260,180! 260,370! 118,370!'); Q.lapel = form('80,206! 106,238! 70,254! 50,228!', { w: [2, 5] });
      Q.puffy = form('104,236! 128,226 156,236 170,262 164,286! 148,296 122,298 98,288! 94,262', { w: [2.4, 6.4] }); Q.puffySh = join(shade('146,210! 190,210! 190,320! 138,320!'), brush('98,280,1 116,287,4 142,285,2'));
      Q.jug = bake((g) => { cut(g, form('-19,0! -24,-14 -24,-44 -16,-58 -9,-63! -9,-80! 9,-80! 9,-63! 16,-58 24,-44 24,-14 19,0! 0,4', { w: [2.6, 7] }), HOT, (g) => { quad(g, [9, -90, 40, -90, 40, 10, 9, 10], NIGHT); quad(g, [-30, -43, 9, -43, 9, -15, -30, -15], BONE); bang(g, -8, -29, 9, 3, SUN, NIGHT, 5); }); form('-12,-78! 12,-78! 11,-92! -11,-92!', { w: [2, 4.6] }).draw(g, SUN, NIGHT); }, [-34, -100, 34, 10]);
      // ---- what she looks like after two spoonfuls
      Q.hair = blot('0,-86 -44,-80 -78,-46 -84,0 -76,44 -92,74! -56,76 -40,58! 40,58! 56,76 92,74! 76,44 84,0 78,-46 44,-80'); Q.hairIn = blot('0,-80 -42,-74 -72,-42 -77,0 -69,42 -78,66! -54,68 -44,52! 44,52! 54,68 78,66! 69,42 77,0 72,-42 42,-74'); Q.face = form('0,-52 -38,-46 -56,-14 -54,20 -34,50 0,64 34,50 54,20 56,-14 38,-46', { w: [2.6, 6.4] }); Q.bang = blot('-64,-6! -60,-44 -30,-70 0,-72 34,-70 60,-44 64,-6! 48,-34 20,-44! 4,-36 -20,-24 -44,-24!');
      Q.blouse = form('-34,52! -74,70 -104,112 -118,200! 118,200! 104,112 74,70 34,52! 0,72', { w: [3, 8] });
    },
    draw(g, t, q, Q) {
      const u = q.u, stick = q.pick === 0, good = q.pick === 1, well = q.pick === 2; if (good && u > 0.62) return lovely(g, t, u - 0.62, q, Q);
      g.save(); Q.back.draw(g); const c = q.clock % 6.8, hum = Math.sin(t * 1.5) * 1.6, near = stick ? smooth(0.02, 0.3, u) * (1 - smooth(0.5, 0.75, u)) : 0;
      /* she smiles a little more than she means to, and hides it. Then her stomach says something */
      const grin = smooth(2, 2.3, c) * (1 - smooth(3.5, 3.6, c)) * q.still, growl = q.pick < 0 && c > 4.6 && c < 5.5 ? 1 : 0, oops = smooth(4.7, 4.8, c) * (1 - smooth(5.9, 6.1, c)) * q.still, pat = stick && u > 0.62 ? Math.max(0, Math.sin((u - 0.62) * 22)) * (1 - part(u, 1.05, 1.2)) : 0;
      // the good stuff has a shelf of its own
      if (!good || u < 0.1) Q.jug.draw(g, -137, 84 - (good ? inCubic(part(u, 0, 0.1)) * 130 : 0));       // she takes it down, it does not just stop being there
      at(g, 0, hum * 0.6, 0, 1, () => { const w = growl ? Math.sin(t * 46) * 1.6 : 0; g.save(); g.translate(w, 0); cut(g, Q.gown, BONE, (g) => { Q.gownSh.fill(g, NIGHT); }); Q.lapel.draw(g, SWAMP, NIGHT); love(g, 72, 276, 1.15, HOT, 0.06); g.restore(); if (growl) for (let i = 0; i < 3; i++) line(g, [[20 - i * 9, 292 + i * 4, 0.8], [14 - i * 9 + w, 304 + i * 4, 4], [20 - i * 9, 316 + i * 4, 0.8]], NIGHT); });
      at(g, 54 - near * 10, 152 + hum + near * 6, Math.sin(t * 0.8) * 0.012 - near * 0.06 + oops * 0.03, 0.87 * (1 + near * 0.05), () => { g.translate(-60, -140);
        for (const r of Q.ridge) r.fill(g, NIGHT);
        cut(g, Q.far, SWAMP); peep(g, -1, { x: 36, y: 62, r: 12.6, look: oops > 0.5 ? [0.6, 0.9] : q.see(34, 86, [-0.24, 0.24]), pupil: 0.3 + 0.16 * (1 + Math.sin(t * 0.6)) * 0.5, lid: Math.max(blink(q.pick < 0 ? t : 1, 4.7, 0.5), 0.2, pat ? 1 : 0), ang: -0.16 }, { white: SUN, lid: SWAMP, slit: 0.42, rim: 2.6 });
        // the lower jaw, the head on it, and both rows of teeth in front of that
        at(g, 100, 160, -grin * 0.03 - pat * 0.02, 1, () => { g.translate(-100, -160); cut(g, Q.jaw, SWAMP, (g) => Q.jawSh.fill(g, NIGHT)); });
        quad(g, MAW, NIGHT); cut(g, Q.head, SWAMP, (g) => { Q.headSh.fill(g, NIGHT); Q.scute.fill(g, NIGHT); Q.hi.fill(g, BONE); });
        for (const [x, y, z] of [[-142, 164, 1], [-108, 166, 1.2], [-62, 170, 1.05], [-12, 172, 1.2], [40, 172, 1.05], [82, 164, 0.8]]) { const h = 17 * z + grin * 7; quad(g, [x - 9 * z, y + 4, x + 9 * z, y + 4, x + 1, y + h + 5], NIGHT); quad(g, [x - 5.4 * z, y + 6, x + 5.6 * z, y + 6, x + 0.6, y + h - 2], BONE); }
        for (const [x, y, z] of [[-126, 180, 1], [-86, 182, 0.9], [-36, 186, 1.1], [15, 185, 0.9], [63, 180, 1]]) { const h = 20 * z + grin * 6; quad(g, [x - 9 * z, y + 3 + grin * 5, x + 1, y - h - 4, x + 9 * z, y + 3 + grin * 5], NIGHT); quad(g, [x - 5.6 * z, y + 1 + grin * 5, x + 1, y - h + 4, x + 6 * z, y + 1 + grin * 5], BONE); }
        Q.nost.fill(g, NIGHT); line(g, [[70, 170, 1], [90, 158, 4.6], [104, 142 - grin * 7, 5], [108, 130 - grin * 9, 1]], NIGHT); dot(g, 78, 142 - grin * 3, 11, 7, HOT, -0.3);
        peep(g, 1, { x: 78, y: 64, r: 19, look: oops > 0.5 ? [-0.1, 0.95] : q.see(70, 88, [-0.2, 0.24]), pupil: 0.3 + 0.16 * (1 + Math.sin(t * 0.6)) * 0.5, lid: Math.max(blink(q.pick < 0 ? t : 1, 4.7, 0.5), 0.2, pat ? 1 : 0), ang: -0.22 }, { white: SUN, lid: SWAMP, slit: 0.42, rim: 3 }); for (const [a, l] of [[-0.5, 13], [-0.1, 15], [0.3, 13]]) line(g, [[96, 58 + a * 22, 5], [96 + l, 50 + a * 30, 1]], NIGHT);
        // that is what they are called
        { const k = (t * 0.24) % 1, y = 84 + inCubic(part(k, 0.35, 1)) * 120, r = 5.6 * smooth(0, 0.3, k); if (k < 0.9) drip(g, 62 - part(k, 0.35, 1) * 6, y, r, Math.PI / 2, BONE, NIGHT); }
        at(g, 122, 52, 0.3 + Math.sin(t * 1.5 - 0.6) * 0.03, 1, () => cut(g, Q.cap, BONE, (g) => { Q.capSh.fill(g, NIGHT); cross(g, -11.5, -2.5, 13, TEAL); })); });
      /* Two hands and one very small plaster. Her arms have two bones each: from the shoulder one goes down to the elbow, and from there the other comes up to the hand, never the other way round.
         arm(shoulder, elbow, wrist, i, over): [x, y, width] each. Both bones are inked before either is painted, so that there is no seam where they meet. over() lies on the upper one, under the lower one */
      const bone = (q, i, w) => (w[1] ? F.tube : tube)(g, q, SWAMP, { w, ink: NIGHT, round: 1, inside: w[1] ? null : (g, s, N) => { const a = s[0], r = a[2] * 0.55; combed(g, [[a[0] + N[0][1] * r, a[1] - N[0][0] * r, a[2]], ...s], [N[0], ...N], 0.18, NIGHT, 4 + i); for (const k of [0.4, 0.68]) { const e = s[Math.floor(s.length * k)], z = e[2] / 42; line(g, [[e[0] - 11 * z, e[1] - 6 * z, 1], [e[0] - z, e[1] + 2 * z, 5 * z], [e[0] + 10 * z, e[1] - 4 * z, 1]], NIGHT); } } });
      const arm = (S, E, H, i, over) => { const up = [S, [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2, (S[2] + E[2]) / 2 + 2], E], low = [E, [lerp(E[0], H[0], 0.4), lerp(E[1], H[1], 0.4), Math.max(E[2], H[2]) + 1], H], w = [2.6, 8]; bone(up, i, w); if (!over) bone(low, i, w); bone(up, i, [0, 0]); if (over) { over(); bone(low, i, w); } bone(low, i, [0, 0]); };
      const sleeve = () => cut(g, Q.puffy, BONE, (g) => Q.puffySh.fill(g, NIGHT)), behind = (paint) => { const P = new Path2D(); P.rect(S.l - 60, S.t - 60, 700, 640); P.addPath(Q.gown.out.p[0]); g.save(); g.translate(0, hum * 0.6); g.clip(P, 'evenodd'); g.translate(0, -hum * 0.6); paint(); g.restore(); };
      const slap = stick ? part(u, 0.12, 0.44) : 0, on = stick && u > 0.44, k = inCubic(slap), fall = good || well ? inCubic(part(u, 0, 0.1)) * 150 : 0, hx = lerp(-34, 0, k), hy = lerp(240, 200, k) + hum * 1.4 + fall, wide = lerp(44, 150, k), z = lerp(1, 2.7, k), hands = !(good || well) || u < 0.1;
      if (hands && !on) {
        const ph = Math.sin(t * 2.6) * 2, tip = (s) => [hx + s * (wide + 13 * z), hy + 24 * z, 31 * z], bend = lerp(43, 70, k);
        behind(() => arm([46, 262, 42], [lerp(-60, -150, k), lerp(316, 392, k) + hum * 0.5 + fall * 0.6, bend], tip(-1), 0));
        arm([136, 264, 44], [lerp(108, 196, k), lerp(318, 392, k) + hum * 0.5 + fall * 0.6, bend], tip(1), 1); sleeve();
        // the palms are behind it, the claws come round its ends
        for (const how of ['palm', '', 'over']) { if (!how) plaster(g, hx, hy + ph * 0.3, wide * 2, 26 * z, 0.04 + ph * 0.008); else for (const s of [-1, 1]) grabber(g, hx + s * wide, hy + ph * 0.3 + s * wide * 0.04 + 1, s, z * 0.92, how, s < 0 ? 0.16 * (1 - k) : 0.02); }
      }
      if (on) { const b = spring(u, 0.44, 0.24, 2.6); if (u <= 0.56) sleeve(); if (u < 0.52) bang(g, 0, 208, 210, 4, BONE, NIGHT, 13); plaster(g, 0, 216, 366 * (0.94 + 0.06 * b), 88 * (1.1 - 0.1 * b), -0.13); if (u > 0.56) { const r = spring(u, 0.56, 0.16, 1.6), X = lerp(150, 78, r), Y = lerp(290, 182, r) + pat * 15; arm([138, 262, 44], [168, 322 + pat * 4, 48], [X + 34, Y + 22, 44], 2, sleeve); at(g, X, Y, 0.34, 1, () => grabber(g, 0, 0, 1, 1.8, 'pat')); } } else if (good && !hands) sleeve();
      /* nothing the matter with you. She signs for it all the same: a slip with a heart on it, and a tick that she presses onto it */
      if (well && !hands) {
        const y = lerp(490, 260, spring(u, 0.06, 0.15, 1.1)), hit = u >= 0.3, b = spring(u, 0.3, 0.16, 2.6), up = inCubic(part(u, 0.1, 0.2)), down = inCubic(part(u, 0.22, 0.3)), off = smooth(0.36, 0.52, u), X = lerp(lerp(lerp(150, 92, up), 20, down), 106, off), Y = lerp(lerp(lerp(340, 166, up), 220, down), 218, off);
        at(g, -34, y, hit ? -0.07 : -0.05, 1, () => { cut(g, form('-108,-60! 104,-64! 108,60! -104,65!', { w: [2.6, 7], seed: 26 }), BONE); love(g, -56, -2, 2.5, HOT, -0.08); for (const [i, w] of [[0, 84], [1, 66]]) line(g, [[-8, -38 + i * 17, 1.6], [-8 + w * 0.5, -40 + i * 17, 3.4], [-8 + w, -38.6 + i * 17, 1.4]], TEAL);
          if (hit) at(g, 46, 24, -0.12, 0.7 + 0.3 * b, () => { if (u < 0.37) bang(g, 0, 0, 60, 6, SUN, NIGHT, 11); ring(g, 0, 0, 29, 25, 5, TEAL); line(g, [[-15, -1, 4], [-4, 11, 8, 1], [18, -13, 3.4]], TEAL); }); });
        arm([138, 262, 44], [lerp(178, 158, down * (1 - off)), 330, 47], [X + 12, Y + 6, 34], 2, sleeve);
        // her fist goes round the stem
        grabber(g, X - 2, Y - 8, 1, 1.15, 'fist', 0, (g) => at(g, 0, 8 / 1.15, 0, 1 / 1.15, () => { dot(g, 0, -40, 15, 11, NIGHT); quad(g, [-10, -40, 11, -40, 9, 20, 17, 26, -16, 26, -8, 20], NIGHT); quad(g, [-34, 22, 35, 22, 35, 46, -34, 46], NIGHT); quad(g, [-30, 25.6, 31, 25.6, 31, 37, -30, 37], HOT); }));
      }
      if (good) { const e = part(u, 0.1, 0.5), m = inCubic(e); if (u > 0.1) { const X = lerp(40, 0, outCubic(e)), Y = lerp(270, 222, outCubic(e)) + Math.sin(t * 20) * m * 2, z = 0.7 + m * 3.2, hx2 = X + 68 * z, hy2 = Y + 29 * z, q = lerp(1, 1.8, clamp((z - 0.7) / 1.3)); if (z < 2) arm([136, 264, 44], [hx2 + 58 * q, hy2 + 66 * q, 44 * q], [hx2 + 14 * q, hy2 + 20 * q, 31 * q], 3, sleeve); if (z < 2) grabber(g, hx2, hy2, -1, q * 0.94, 'fist', -1.06, (g) => { g.save(); g.scale(1 / (q * 0.94), 1 / (q * 0.94)); g.rotate(1.06); spoon(g, X - hx2, Y - hy2, z, t); g.restore(); }); else spoon(g, X, Y, z, t); } if (u > 0.5) { const l = part(u, 0.5, 0.6); lids(g, 175 * l, 260 * l, 345 - 174 * l, 345 - 110 * l); } }
      g.restore();
    },
  });
  const cross = (g, x, y, r, c) => { const k = r * 0.34; quad(g, [x - k, y - r, x + k, y - r, x + k, y - k, x + r, y - k, x + r, y + k, x + k, y + k, x + k, y + r, x - k, y + r, x - k, y + k, x - r, y + k, x - r, y - k, x - k, y - k], c); };
  const love = (g, x, y, s, c, turn = 0) => at(g, x, y, turn, s, () => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 16); g.bezierCurveTo(-26, -2, -16, -20, 0, -8); g.bezierCurveTo(16, -20, 26, -2, 0, 16); g.fill(); });
  /* a sticking plaster with a pattern for brave little people */
  function plaster(g, x, y, w, h, turn) {
    at(g, x, y, turn, 1, () => { const P = (k) => { const a = w / 2 + k, b = h / 2 + k, r = h * 0.42; g.beginPath(); g.moveTo(-a + r, -b); g.quadraticCurveTo(0, -b + h * 0.05, a - r, -b); g.quadraticCurveTo(a, -b, a, 0); g.quadraticCurveTo(a, b, a - r, b); g.quadraticCurveTo(0, b - h * 0.05, -a + r, b); g.quadraticCurveTo(-a, b, -a, 0); g.quadraticCurveTo(-a, -b, -a + r, -b); g.closePath(); }; g.save(); g.translate(h * 0.04, h * 0.06); P(h * 0.06 + 2); g.fillStyle = NIGHT; g.fill(); g.restore(); P(0); g.fillStyle = SUN; g.fill(); g.save(); g.clip();
      quad(g, [-w * 0.17, -h, w * 0.17, -h, w * 0.16, h, -w * 0.16, h], BONE); for (const s of [-1, 1]) line(g, [[s * w * 0.165, -h * 0.5, Math.max(3, h * 0.06)], [s * w * 0.16, h * 0.5, Math.max(3, h * 0.07)]], NIGHT); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) dot(g, s * w * (0.24 + i * 0.085), j * h * 0.24, h * 0.045, h * 0.045, NIGHT); love(g, 0, 0, h / 60, HOT, 0.1); quad(g, [-w, h * 0.3, w, h * 0.34, w, h, -w, h], NIGHT); g.restore(); P(0.4); g.strokeStyle = NIGHT; g.lineWidth = 1.8; g.stroke(); });
  }
  /* four claws, being careful. side s: -1 is the hand on the left. up: how much further the claws point upwards, for an arm that comes from below. What it does:
     'palm' is all that is behind a plaster held by its end, 'over' the three claws that come round that end to our side (the thumb is on hers); 'pat' is the back of an open hand;
     'fist' goes round a rod that stands at x 0 and is painted by thing(g): palm behind it, claws across it, the thumb from the other side. 'fist' with s -1: the arm is on the side of the thumb */
  const claw = (g, q, w = 13, root = 9, round = 0) => { const a = q[q.length - 2], b = q[q.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, r = w * 0.42, nib = (r, l, c) => quad(g, [b[0] - y * r, b[1] + x * r, b[0] + x * l + y * r * 0.3, b[1] + y * l - x * r * 0.3, b[0] + y * r, b[1] - x * r], c); nib(r, 16, NIGHT); nib(r * 0.6, 12.6, BONE); tube(g, q.map((p, i) => [p[0], p[1], w * (1 - i * 0.1)]), SWAMP, { w: [1.8, 4.4], ink: NIGHT, root, round }); };
  function grabber(g, x, y, s, z, how, up = 0, thing) {
    const ball = (x, y, rx, ry) => { dot(g, x + 1, y + 1.4, rx + 3.4, ry + 3.4, NIGHT); dot(g, x, y, rx, ry, SWAMP); };
    at(g, x, y, how === 'fist' ? up : s * (0.12 + up), z, () => {
      if (how === 'palm') ball(s * 14, 7.6, 17.6, 16);
      if (how === 'over') { for (let i = 2; i >= 0; i--) claw(g, [[s * 15, 3 + (i - 1) * 5], [s * 3, (i - 1) * 9.4 - 1.6], [-s * (i === 1 ? 7 : 4), (i - 1) * 9.4]], 12.4); }
      if (how === 'pat') { claw(g, [[s * 17, -2], [s * 8, -15], [-s * 1, -22]], 13, 0); ball(s * 14, 7.6, 17.6, 16); for (let i = 2; i >= 0; i--) claw(g, [[s * 13, 2 + i * 7], [s * 0, -4 + i * 10.4], [-s * (i === 1 ? 14 : 11), -3 + i * 11]], 13); }
      if (how === 'fist') { ball(s * 9, 6, 16, 18); thing(g); if (s > 0) claw(g, [[-7, -6], [-12, -16], [-1, -22]], 12.4, 0, 1); for (let i = 2; i >= 0; i--) claw(g, [[s < 0 ? 11 : 15, (s < 0 ? -9 : -4) + i * (s < 0 ? 11 : 9)], [2, -9 + i * 11], [-9 + i, -8 + i * 11]], 12.4, s < 0 ? 0 : 9, s < 0); if (s < 0) claw(g, [[-15, 6], [-16, -10], [-5, -19]], 12.4, 9); }
    }, z);
  }
  /* open wide */
  function spoon(g, x, y, z, t) { at(g, x, y, 0, z, () => { line(g, [[26, 4, 12], [64, 26, 13], [110, 60, 17]], NIGHT); line(g, [[26, 3, 6], [64, 25, 7], [110, 59, 10]], BONE); dot(g, 1, 2, 34, 23, NIGHT); dot(g, 0, 0, 30, 19, BONE); dot(g, 0, 2, 25, 14, NIGHT); g.save(); g.beginPath(); g.ellipse(0, 2, 23, 12.4, 0, 0, TAU); g.clip(); g.fillStyle = HOT; g.fillRect(-40, 0 + Math.sin(t * 9), 80, 30); g.restore(); dot(g, -8, 4, 5, 2.6, BONE, -0.2); }); }
  /* so that is why everybody likes her */
  function lovely(g, t, u, q, Q) {
    const open = smooth(0, 0.16, u), spin = q.calm ? 0 : t * 0.24, H = SWAMP; g.fillStyle = H; g.fillRect(S.l - 9, S.t - 9, 500, 460); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + spin, c = i % 3 === 0 ? SUN : i % 3 === 1 ? HOT : SUN; quad(g, [4, 130, 4 + Math.cos(a) * 420, 130 + Math.sin(a) * 420, 4 + Math.cos(a + 0.38) * 420, 130 + Math.sin(a + 0.38) * 420], c); }
    const w = Math.sin(t * 1.4) * 0.02, b = Math.sin(t * 1.8) * 2;
    // the wall does not take medicine
    g.save(); g.translate(20 - Math.sin(t * 1.4) * 5, -34); g.scale(1.3, 1.3); g.beginPath(); for (const f of [Q.head, Q.jaw, Q.far]) f.out.fill(g, NIGHT); quad(g, MAW, NIGHT); quad(g, [106, 40, 150, 62, 160, 110, 172, 160, 176, 214, 126, 214, 112, 176], NIGHT); for (const r of Q.ridge) r.fill(g, NIGHT); at(g, 118, 50, 0.3, 1, () => Q.cap.out.fill(g, NIGHT)); for (const x of [-136, -112, -88]) quad(g, [x - 9, 170, x + 9, 170, x, 188], BONE); dot(g, -118, 124, 7, 4, BONE, -0.4); g.restore();
    at(g, 0, 156 + b, w, 1.06, () => { Q.hair.fill(g, NIGHT); Q.hairIn.fill(g, SUN); quad(g, [-20, 40, 20, 40, 24, 84, -24, 84], NIGHT); quad(g, [-16, 40, 16, 40, 19, 80, -19, 80], BONE); quad(g, [-16, 56, 16, 60, 19, 80, -8, 78], NIGHT); cut(g, Q.blouse, BONE, (g) => { blot2(g, [46, 40, 130, 60, 130, 220, 40, 220, 60, 130], NIGHT);  }); cut(g, Q.face, BONE, (g) => blot2(g, [36, -60, 80, -40, 80, 80, 4, 80, 34, 40, 42, 0], NIGHT));
      for (const s of [-1, 1]) { line(g, [[s * 22 - 13, -2, 2], [s * 22, -12, 6], [s * 22 + 13, -2, 2]], NIGHT); for (const d of [-9, 0, 9]) line(g, [[s * 22 + d * 1.1, -8 + Math.abs(d) * 0.4, 4], [s * 22 + d * 1.7, -18 + Math.abs(d) * 0.5, 0.8]], NIGHT); dot(g, s * 34, 16, 10, 7, HOT); } line(g, [[-2, 8, 0.8], [3, 15, 3], [-2, 18, 1]], NIGHT); blot2(g, [-17, 26, -7, 22, 0, 26, 7, 22, 17, 26, 10, 38, 0, 41, -10, 38], NIGHT); blot2(g, [-13, 27, -6, 24.6, 0, 28, 6, 24.6, 13, 27, 8, 35, 0, 37.6, -8, 35], HOT); quad(g, [-8, 28.4, 8, 28.4, 6, 32, -6, 32], BONE);
      Q.bang.fill(g, NIGHT); at(g, 0, 2, 0, 0.93, () => Q.bang.fill(g, SUN)); line(g, [[-50, -30, 1], [-36, -52, 4], [-14, -62, 1]], BONE); at(g, 4, -76, 0.04, 1.08, () => cut(g, Q.cap, BONE, (g) => { Q.capSh.fill(g, NIGHT); cross(g, -7.5, -2.5, 13, TEAL); }));
      const z = 1 + Math.sin(t * 5) * 0.1; for (const [x, y, r] of [[-64, -58, 12], [66, -40, 9], [54, 62, 8]]) bang(g, x, y, r * z, 3, BONE, NIGHT, 4); });
    // two hands. Do not look at the hands
    const hy = 268 + b; tube(g, [[-104, 330, 44], [-92, 300, 40], [-62, hy + 16, 30]], BONE, { w: [2.6, 7], ink: NIGHT }); tube(g, [[104, 330, 44], [92, 300, 40], [62, hy + 16, 30]], BONE, { w: [2.6, 7], ink: NIGHT }); for (const how of ['palm', '', 'over']) { if (!how) plaster(g, 0, hy, 112, 30, w * 2); else for (const s of [-1, 1]) grabber(g, s * 56, hy, s, 1, how, 0.04); }
    for (let i = 0; i < 6; i++) { const a = (t * 0.22 + i / 6) % 1, x = (i % 2 ? 1 : -1) * (96 + (i * 37) % 60) + Math.sin(a * 8 + i) * 8, y = 300 - a * 280, r = 9 * Math.sin(a * Math.PI); if (r > 3) { love(g, x + 0.6, y + 0.6, r / 9, NIGHT, Math.sin(a * 7) * 0.3); love(g, x, y, r / 12, HOT, Math.sin(a * 7) * 0.3); } }
    if (open < 1) { const l = 1 - open; lids(g, 175 * l, 260 * l, 345 - 174 * l, 345 - 110 * l); }
  }

  // ============================================================ 7 GUM UNDER THE DESK. Some of it is older than the desk
  const CHEW = '#ff7dbd';
  scene('gum', {
    picks: ['chew', 'peel'], dur: [1.5, 1.3], eye: (q) => (q.pick === 0 ? lerp(190, 172, smooth(0.2, 0.3, q.u)) : q.pick === 1 ? lerp(190, 216, smooth(0.62, 0.9, q.u)) : 190),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = SUN; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // the room, from where the gum sees it: a floor, and everybody's feet
        quad(g, [-250, 60, 250, 60, 250, 206, -250, 206], TEAL); quad(g, [-250, 194, 250, 194, 250, 202, -250, 202], BONE); quad(g, [-250, 202, 250, 202, 250, 208, -250, 208], NIGHT);
        for (const x of [-210, -96, 12, 108, 210]) quad(g, [x * 0.72 - 1.6, 206, x * 0.72 + 1.6, 206, x * 1.3 + 2.8, 352, x * 1.3 - 2.8, 352], NIGHT); for (const [y, w] of [[232, 1.6], [272, 2]]) quad(g, [-250, y - w, 250, y - w, 250, y + w, -250, y + w], NIGHT);
        fall(g, -6, 262, 138, 62, [[1, 0.3], [1.42, 0.4]], [-262, 207, 262, 364]); fall(g, 30, 150, 110, 70, [[1, 0.34], [1.5, 0.44]], [-262, 60, 262, 207]);
        for (const [x, z] of [[-58, 0.8], [112, 0.7]]) { for (const d of [0, 46]) quad(g, [x + d * z - 4, 108, x + d * z + 4, 108, x + d * z + 5, 215, x + d * z - 2, 215], NIGHT); quad(g, [x - 5, 147, x + 52 * z, 147, x + 52 * z, 153, x - 5, 153], NIGHT); }
        // the desk above us. The front edge is where the light ends
        dark(g, [-260, 90, -182, 90, -190, 150, -182, 210, -204, 360, -260, 360], { len: [6, 24], w: 9 }); dark(g, [176, 90, 260, 90, 260, 360, 196, 360, 176, 260, 184, 170], { len: [8, 32], w: 10 }); dark(g, [-260, 90, 260, 90, 260, 108, 90, 116, -60, 108, -260, 118], { len: [5, 20], w: 9 }); quad(g, [-250, -90, 250, -90, 250, 92, -250, 92], NIGHT);
        // the underside: boards, a screw that is missing, and what was scratched into it by somebody lying down
        for (const [y, a, b] of [[6, -250, 250], [44, -250, 250]]) line(g, [[a, y, 2.4], [-40, y + 2, 3.2], [b, y - 1, 2.4]], GLOOM); for (const x of [-96, 64, 190]) line(g, [[x, 7, 2.4], [x + 2, 43, 2.4]], GLOOM); for (const [x, y] of [[-88, 18], [-88, 33], [196, 20]]) dot(g, x, y, 2.6, 2.6, GLOOM); line(g, [[56, 62, 1], [66, 74, 3], [76, 60, 3], [84, 74, 1]], GLOOM); line(g, [[-30, 20, 1], [-6, 24, 2.4], [30, 20, 1]], GLOOM);
        form('-250,84! 250,82! 250,100! -250,102!', { w: [2, 6] }).draw(g, HOT, NIGHT);
        // the leg it stands on
        cut(g, form('-206,40! -178,40! -170,360! -204,360!', { w: [3, 7] }), HOT, (g) => quad(g, [-188, 30, -160, 30, -160, 370, -184, 370], NIGHT));
        // years
        for (const [str, x, y, r] of [["'74", -146, 28, -0.2], ["'88", 122, 22, 0.14], ["'93", -166, 60, 0.1]]) pen(g, str, x, y, 19, r, BONE);
      }, all());
      // somebody's cousins
      const lump = (str) => form(str, { w: [2.2, 6], shade: 0.8 }); Q.lumps = [['-20,-6 -14,-15 2,-18 18,-12 22,0 14,16 0,24 -14,14', TEAL, -118, 56, 1.1], ['-22,-6 -10,-16 10,-15 22,-6 20,8 8,12 4,28 -4,13 -18,9', BONE, 104, 58, 1.15], ['-16,-6 -4,-13 12,-10 17,0 10,12 -6,13 -16,6', HOT, 148, 48, 1], ['-15,-4 -6,-12 8,-12 16,-3 10,14 3,30 -4,12', SUN, 178, 40, 0.9], ['-12,-5 0,-11 12,-5 10,8 -3,12 -12,6', HOT, -108, 18, 0.8]].map(([q, c, x, y, z]) => ({ f: lump(q), c, x, y, z }));
      Q.root = form('-104,26 -92,12 -64,10 -36,16 -8,8 26,13 60,8 94,14 104,28 92,42 70,46 54,66 46,96 50,130! -50,130! -44,98 -52,72 -66,56 -84,62 -94,50', { w: [2.6, 7] }); Q.rootSh = shade('76,-10! 140,-10! 140,150! 24,150! 34,86'); Q.rootHi = brush('-84,22,1 -58,30,6 -40,58,6 -36,92,1.4');
      Q.left = form('-104,26 -92,12 -64,10 -36,16 -8,8 26,13 60,8 94,14 104,28 90,40 66,38 56,50 48,40 22,42 14,86 6,92 0,84 -2,44 -30,42 -40,62 -46,64 -52,44 -76,42 -94,40', { w: [2.6, 7] }); Q.leftHi = brush('-84,22,1 -50,24,5 -10,22,1.4');
      Q.blob = form('0,-92 -44,-84 -74,-52 -88,-6 -84,40 -58,74 -18,92 24,90 62,70 84,36 88,-8 74,-52 44,-84', { w: [3, 9], shade: 0.8, step: 5 }); Q.blobSh = shade('46,-120! 74,-50 74,20 44,70 -24,112! 140,130! 140,-120!'); Q.blobHi = merge(brush('-52,-66,1.4 -72,-34,9 -76,6,2'), brush('-34,-78,1 -26,-82,6 -14,-84,1.4'));
      // what is stuck in it: a coin, a clip, somebody's hair
      Q.coin = bake((g) => { dot(g, 1, 1, 16, 16, NIGHT); dot(g, 0, 0, 13, 13, SUN); pen(g, '5', 0, 0, 19, 0.2, NIGHT, 'Thick'); }, [-20, -20, 20, 20]);
      Q.shoe = form('-17,-26! 17,-27! 18,0 24,22 25,39! -54,40! -59,28 -50,16 -30,7 -19,-6', { w: [2.6, 7] });
      Q.gums = form('-36,-12 -20,-20 0,-17 20,-20 36,-12 38,4 24,17 0,20 -24,17 -38,4', { w: [2, 5] });
      // ---- for one hand, very polite. 0,0 is what it has between thumb and finger
      Q.sack = form('-4,-8! 12,-2 24,16 52,40 64,80 50,114 6,126 -40,116 -62,82 -50,42 -22,16 -14,2!', { w: [2.6, 7] }); Q.sackLn = brush('-4,2,1 -14,22,4 -34,40,1'); Q.slit = form('-46,62 -26,46 8,42 38,50 50,66 34,86 0,92 -34,86', { w: [1.6, 4] }); Q.flap = form('-22,-20! 2,-30! 24,-16! 18,4! 26,26! 0,20! -20,32! -16,6!', { w: [2, 5.6] });
      // ---- in there
      Q.lipT = blot('-260,-90! 260,-90! 260,30 170,8 80,-6 0,2 -80,-6 -170,8 -260,30!'); Q.lipB = blot('-260,430! 260,430! 260,306 170,330 80,342 0,336 -80,342 -170,330 -260,306!');
      Q.tooth = form('-24,-40! 24,-41! 26,8 18,30 0,34 -18,30 -26,8', { w: [2.6, 7], shade: 0.6 });
    },
    draw(g, t, q, Q) {
      const u = q.u, chew = q.pick === 0, peel = q.pick === 1; if (chew && u > 0.26) return mouthful(g, t, u - 0.26, q, Q);
      g.save(); Q.back.draw(g);
      // feet that have nothing to do until the bell
      g.save(); g.beginPath(); g.rect(-240, 104, 480, 300); g.clip(); for (const [x, i] of [[92, 0], [146, 1]]) { const a = Math.sin(t * 1.7 + i * 2.6) * 0.2; at(g, x, 76, a, 1, () => { tube(g, [[0, 0, 42], [1, 60, 36], [0, 122, 27]], BONE, { w: [2.4, 6], ink: NIGHT, inside: (g, s, N) => { stripes(g, s, N, { gap: 13, start: 2, color: TEAL, bow: 4 }); combed(g, s, N, 0.14, NIGHT, 5 + i); } });
        at(g, 0, 126, -a * 0.4 + 0.05, 1, () => { cut(g, Q.shoe, HOT, (g) => { blot2(g, [-70, 0, -40, 6, -34, 30, -34, 60, -80, 60], BONE); quad(g, [-70, 27, 40, 28, 40, 50, -70, 50], BONE); blot2(g, [8, -40, 40, -40, 40, 60, -6, 60, 10, 26, 6, 0], NIGHT); }); line(g, [[-57, 27, 2], [-16, 26, 3.4], [23, 27, 2]], NIGHT); for (const d of [0, 11]) line(g, [[-29 + d * 0.8, 4 - d, 3.6], [-14 + d * 0.6, 12 - d, 3.6]], BONE); }); }); } g.restore();
      for (const [i, l] of Q.lumps.entries()) at(g, l.x, l.y, 0, l.z, () => { cut(g, l.f, l.c, (g) => blot2(g, [10, -24, 34, -24, 34, 44, 2, 44, 15, 10], NIGHT)); if (i < 2) { for (const s of [-1, 1]) line(g, [[-3 + s * 8 - 6, -2, 1], [-3 + s * 8, 2, 3.4], [-3 + s * 8 + 6, -2, 1]], NIGHT); dot(g, -3, 9, 2 + Math.sin(t * 1.6 + i) * 0.8, 1.6 + Math.sin(t * 1.6 + i) * 0.8, NIGHT); } });
      /* he hangs around. Every now and then he blows one, for you */
      const c = q.clock % 7, sag = Math.sin(t * 1.1) * 0.5 + 0.5, blow = (c > 3 && c < 5.2 ? outCubic((c - 3) / 2.2) : 0) * q.still, burst = q.pick < 0 ? part(c, 5.2, 5.5) : 0, shock = q.pick < 0 && c >= 5.2 && c < 6 ? 1 : 0, wink = q.pick < 0 && c > 1.7 && c < 2.15 ? 1 : 0, sway = Math.sin(t * 0.9) * 0.04;
      const pull = peel ? smooth(0.18, 0.62, u) : chew ? smooth(0, 0.1, u) : 0, off = peel && u > 0.66, dx = peel ? pull * 34 + (off ? 0 : Math.sin(u * 50) * pull * 2) : 0, dy = sag * 7 + pull * 26, grab = chew ? inCubic(part(u, 0.1, 0.26)) : 0;
      if (!off) { g.save(); g.translate(0, 186); g.scale(1 + grab * 1.7, 1 + grab * 1.7); g.translate(0, -186 - grab * 6);
        at(g, 0, 28, sway * 0.4, 1, () => { g.translate(0, -28); const long = (x, y, o) => { const k = clamp((y - 40) / 90); o[0] = lerp(x, x * (0.72 - pull * 0.34) + dx, k * k) + sway * 60 * k; o[1] = y + dy * k; }; Q.root.draw(g, CHEW, NIGHT, long); Q.root.within(g, (g) => { Q.rootSh.fill(g, NIGHT, long); Q.rootHi.fill(g, BONE, long); }, long); });
        at(g, dx + sway * 60, 196 + dy, sway + (peel ? pull * 0.12 : 0), 1, () => { const sx = 1 - sag * 0.025 - pull * 0.05 + (shock ? Math.sin(c * 40) * 0.02 * (6 - c) : 0); g.scale(sx * 0.95, (2 - sx) * 0.95); wad(g, t, Q, { look: peel ? [0.7, 0.2] : blow > 0.3 ? [0, 0.3] : q.see(0, 176, [0, 0.1]), lid: shock || peel || chew ? 0 : 0.36, wink, wide: shock || pull > 0.2 ? 1 : 0, grin: blow > 0.02 || shock ? 0 : 1, blow, burst: burst > 0 && burst < 1 ? burst : 0, bt: q.pick < 0 ? t : 1 }); }); g.restore(); }
      if (peel) {
        const inn = outCubic(part(u, 0, 0.2)), pop = off ? spring(u, 0.66, 0.3, 2.4) : 0, X = off ? lerp(118, 26, pop) : lerp(270, 82, inn) + pull * 40, Y = off ? lerp(240, 142, pop) : 208 + dy;
        if (off) { const w = Math.sin(u * 34) * (1 - part(u, 0.66, 1.1)), warp = (x, y, o) => { const k = clamp((y - 40) / 50); o[0] = x + Math.sin(t * 2 + x) * k * 2; o[1] = 28 + (y - 28) * (1 + w * 0.4 * k); }; Q.left.draw(g, CHEW, NIGHT, warp); Q.leftHi.fill(g, BONE);
          for (let i = 0; i < 4; i++) { const a = part(u, 0.68 + i * 0.04, 1.02 + i * 0.04), x = -106 + i * 28; sweet(g, x, lerp(60, 298, inCubic(a)) - (a >= 1 ? Math.abs(Math.sin(clamp((u - 1.02 - i * 0.04) * 6) * Math.PI)) * 10 : 0), 11.4, i + a * 4); } }
        at(g, X, Y, off ? Math.sin(t * 1.6) * 0.05 + (1 - pop) * 0.2 : -0.05, 1, () => {
          /* your right hand, its palm to you: the first finger is behind what it has, the thumb in front of it. The kit's hand is a left one, so it is turned over (the scale of y is negative) and turned back for the thing */
          const Z = 1.3, a = off ? 1.44 : 1.2, W = off ? [107, 67] : [120, 39]; BT.Hero.sleeve(g, [[W[0] + 142, W[1] + 104, 74], [W[0] + 58, W[1] + 40, 62], W.concat(50)], { start: 2 });
          at(g, 0, 0, a, Z, () => F.hold.pinch(g, SKIN, { wrist: [59, 77], curl: 1 }, (g) => { g.save(); g.scale(1 / Z, -1 / Z); g.rotate(-a);
            if (off) { cut(g, Q.sack, BONE, (g) => { for (let i = -3; i < 4; i++) line(g, [[i * 7, 0, 2], [i * 17, 60, 5.4], [i * 16, 130, 5]], HOT); Q.sackLn.fill(g, NIGHT); blot2(g, [30, 0, 90, 20, 90, 140, -20, 140, 30, 108, 44, 70], NIGHT); }); Q.slit.draw(g, NIGHT, NIGHT); g.save(); Q.slit.within(g, (g) => at(g, 2, 88, 0, 0.74, () => wad(g, t, Q, { look: [-0.1, 0.1], lid: 0.42, wide: 0, grin: 0, sulk: 1, wink: 0, blow: 0, burst: 0, bt: t }))); g.restore(); }
            else cut(g, Q.flap, BONE, (g) => { for (let i = -2; i < 3; i++) line(g, [[i * 11 - 4, -40, 3], [i * 11 + 4, 40, 3]], HOT); }); g.restore(); }), -Z); });
        if (off && u < 0.73) bang(g, 44, 206, 112, 4, BONE, NIGHT, 12);        // snap: between hanging there and being wrapped up
      }
      g.restore();
    },
  });
  /* the oldest one. 0,0 is between his eyes, a bit lower. The teeth are somebody's, they are not his.
     o: look, lid, wink, wide 0..1, grin, sulk, blow 0..1 a bubble, burst 0..1 not any more */
  function wad(g, t, Q, o) {
    cut(g, Q.blob, CHEW, (g) => { Q.blobSh.fill(g, NIGHT); Q.blobHi.fill(g, BONE); });
    at(g, -60, 34, -0.3, 0.9, () => Q.coin.draw(g)); at(g, 52, 44, 0.7, 1, () => { line(g, [[-14, -4, 3], [10, -5, 3], [15, 0, 3], [10, 5, 3], [-10, 4, 3], [-12, 0, 2.4], [6, 0, 2.4]], BONE); }); line(g, [[44, -74, 3], [57, -92, 3.4], [80 + Math.sin(t * 1.3) * 3, -96, 3], [88 + Math.sin(t * 1.3) * 4, -80, 1]], NIGHT);
    const bl = blink(o.bt, 3.5, 0.4), r = 19 + o.wide * 3.4; for (const s of [-1, 1]) { const w = o.wink && s > 0; peep(g, s, { x: s * 27, y: -22, r: r * (s < 0 ? 1 : 0.92), look: o.look, pupil: o.wide ? 0.3 : 0.48, lid: w ? 1 : Math.max(o.wide ? 0 : bl, o.lid), ang: o.sulk ? 0.2 : 0, low: o.grin * 0.12 }, { lid: CHEW, rim: 3.2 }); const y = -52 - o.wide * 7 - (s < 0 && !o.sulk ? 7 : 0) + (o.sulk ? 5 : 0); line(g, [[s * 11, y + (o.sulk ? 6 : 3), 2], [s * 26, y - 3, 7], [s * 45, y + 6, 1.6]], NIGHT); if (!o.wide) for (const d of [0, 1]) line(g, [[s * (43 + d * 3), -24 + d * 6, 3.4], [s * (53 + d * 2), -30 + d * 9, 0.8]], NIGHT); }
    if (o.grin) { at(g, 0, 28, 0, 1, () => { Q.gums.draw(g, HOT, NIGHT); g.save(); Q.gums.within(g, (g) => { for (let i = -3; i < 4; i++) { const x = i * 10.4, top = -12 - Math.cos(i * 0.5) * 2; quad(g, [x - 4.7, top, x + 4.7, top, x + 4.2, 0, x - 4.2, 0], i === 2 ? SUN : BONE); quad(g, [x - 4.2, 2, x + 4.2, 2, x + 4, 13, x - 4, 13], BONE); } line(g, [[-40, 1, 2.6], [0, 2.4, 3], [40, 1, 2.6]], NIGHT); }); g.restore(); line(g, [[-37, -6, 3], [0, -7.4, 3], [37, -6, 3]], TEAL); line(g, [[-46, 2, 1], [-40, -10, 4.4], [-46, -20, 1]], NIGHT); line(g, [[46, 2, 1], [40, -10, 4.4], [47, -20, 1]], NIGHT); }); }
    else if (o.sulk) line(g, [[-20, 34, 2], [0, 27, 6], [20, 34, 2]], NIGHT); else if (o.blow < 0.02) dot(g, 0, 28, 9, 11, NIGHT);
    if (o.blow > 0.02) { const b = 8 + o.blow * 46, y = 26 + b * 0.62; dot(g, 0, 26, 11, 8, NIGHT); orb(g, 0, y, b, CHEW, 5); line(g, [[-b * 0.72, y - b * 0.1, 1], [-b * 0.56, y - b * 0.5, b * 0.13], [-b * 0.2, y - b * 0.74, 1]], BONE); }
    if (o.burst) { const k = o.burst, b = 54 + k * 26; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, x = Math.cos(a) * b, y = 56 + Math.sin(a) * b, z = 9 * (1 - k); dot(g, x, y, z + 3, z + 3, NIGHT); dot(g, x, y, z, z, CHEW); } }
  }
  /* it still tastes of something */
  function mouthful(g, t, u, q, Q) {
    const bites = [0.16, 0.38, 0.58], pop = 1.02, X = S.l - 9, Y = S.t - 9; let bite = 0; for (const b of bites) bite = Math.max(bite, u < b ? smooth(b - 0.1, b, u) : 1 - smooth(b + 0.05, b + 0.13, u)); const n = bites.filter((b) => u > b).length, swell = smooth(0.7, pop, u);
    if (u < pop) {
      g.fillStyle = NIGHT; g.fillRect(X, Y, 500, 460); blot2(g, [-90, 340, -110, 270, -60, 226, 0, 240, 60, 226, 110, 270, 90, 340], HOT); line(g, [[0, 244, 1], [2, 290, 6], [0, 340, 2]], NIGHT); const gap = 1 - bite;
      if (n > 0 || u > 0.08) at(g, Math.sin(n * 2.2) * 26, 172, [0.1, -0.5, 0.7, -0.2][n] * (1 - bite * 0.7), 1, () => { const sq = 1 - bite * 0.56; g.scale((2 - sq) * 0.84, sq * 0.86); wad(g, t, Q, { look: [0, bite > 0.5 ? 0 : -0.2], lid: bite > 0.5 ? 1 : n > 1 ? 0.5 : 0, wide: n < 2 && bite < 0.5 ? 1 : 0, wink: 0, grin: 0, sulk: n > 2 ? 1 : 0, blow: 0, burst: 0, bt: 1 }); });
      const row = (y, s) => { for (let i = -5; i < 6; i++) { const a = Math.abs(i), k = 1.06 - a * 0.065; at(g, i * 47, y - s * a * a * 3.4, i * 0.05 * -s, k, () => { g.scale(1, s); cut(g, Q.tooth, BONE, (g) => { quad(g, s > 0 ? [10, -50, 40, -50, 40, 50, 4, 50, 14, 10] : [-40, 14, 40, 20, 40, 50, -40, 50], NIGHT); }); }); } };
      row(66 + bite * 58 - gap * 8, 1); row(286 - bite * 60 + gap * 8, -1); g.save(); g.translate(0, bite * 34 - 6); Q.lipT.fill(g, HOT); line(g, [[-240, 22, 4], [-90, 0, 8], [0, 6, 6], [90, 0, 8], [240, 22, 4]], NIGHT); g.restore(); g.save(); g.translate(0, -bite * 34 + 4); Q.lipB.fill(g, HOT); line(g, [[-240, 312, 4], [-90, 338, 8], [0, 332, 6], [90, 338, 8], [240, 312, 4]], NIGHT); g.restore();
      if (bite > 0.8 && !q.calm) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(g, [[s * (110 + i * 9), 150 + i * 18, 1], [s * (134 + i * 9), 142 + i * 22, 6], [s * (160 + i * 9), 132 + i * 28, 1]], CHEW);
    }
    if (swell > 0 && u < pop) { const r = 12 + swell * 236; orb(g, 0, 180, r, CHEW, 9); line(g, [[-r * 0.74, 180 - r * 0.1, 2], [-r * 0.58, 180 - r * 0.48, r * 0.1], [-r * 0.24, 180 - r * 0.72, 2]], BONE); const z = swell * 1.9; if (z > 0.2) at(g, 0, 176, 0, z, () => { for (const s of [-1, 1]) peep(g, s, { x: s * 20, y: -10, r: 11 + swell * 4, look: [0, 0], pupil: 0.26, lid: 0 }, { rim: 2.6 }); dot(g, 0, 22, 6 + swell * 4, 8 + swell * 5, NIGHT); }); }
    if (u >= pop) { // and everybody saw it
      const k = u - pop, b = spring(k, 0, 0.2, 2.6); g.fillStyle = TEAL; g.fillRect(X, Y, 500, 460); if (k < 0.07 && !q.calm) { g.fillStyle = BONE; g.fillRect(X, Y, 500, 460); }
      for (const [x, y, z, i] of [[-212, 222, 0.95, 4], [232, 214, 1, 6], [-150, 210, 1, 0], [-88, 226, 0.9, 1], [-22, 214, 1.05, 2], [46, 228, 0.9, 3], [112, 212, 1, 4], [172, 226, 0.95, 5]]) at(g, x, y + Math.sin(t * 1.4 + i) * 2, 0, z, () => { dot(g, 0, 0, 33, 36, NIGHT); if (i % 3 === 0) for (let j = -2; j < 3; j++) quad(g, [j * 12 - 8, -24, j * 14, -52 - (j % 2) * 6, j * 12 + 8, -24], NIGHT); if (i % 3 === 1) for (const s of [-1, 1]) dot(g, s * 30, -26, 14, 14, NIGHT); quad(g, [-44, 140, -38, 46, -18, 28, 18, 28, 38, 46, 44, 140], NIGHT); for (const s of [-1, 1]) peep(g, s, { x: s * 12, y: -2, r: 9.6, look: [clamp((20 - x) / 160, -0.8, 0.8), -0.1], pupil: 0.4, lid: blink(t, 2.9 + i * 0.4, i) }, { rim: 0, lid: NIGHT }); });
      blot2(g, [-250, 260, -120, 268, 0, 262, 120, 270, 250, 262, 250, 360, -250, 360], NIGHT);
      // all over you
      const drip = (x, w, l, i) => { const L = (l + Math.sin(t * 0.8 + i * 2) * 7) * b; for (const [d, c] of [[5, NIGHT], [0, CHEW]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w - d, Y); g.quadraticCurveTo(x - w * 0.5 - d, L * 0.5, x - w * 0.42 - d, L); g.quadraticCurveTo(x - w * 0.4 - d, L + w * 0.62 + d, x, L + w * 0.62 + d); g.quadraticCurveTo(x + w * 0.4 + d, L + w * 0.62 + d, x + w * 0.42 + d, L); g.quadraticCurveTo(x + w * 0.5 + d, L * 0.5, x + w + d, Y); g.closePath(); g.fill(); } }; const D = [[-190, 40, 120, 0], [-132, 34, 66, 1], [-74, 30, 98, 2], [66, 30, 52, 3], [186, 42, 132, 5]];
      for (const d of D) drip(...d); for (const [d, c] of [[5, NIGHT], [0, CHEW]]) blot2(g, [-250, -40, -200, 34 + d, -150, 26 + d, -100, 40 + d, -40, 26 + d, 20, 36 + d, 80, 24 + d, 140, 38 + d, 200, 28 + d, 250, 40 + d, 250, -40], c); for (const [x, w, l, i] of D) line(g, [[x - w * 0.22, 10, 1], [x - w * 0.2, l * 0.6, 5], [x - w * 0.18, l * 0.86, 1]], BONE);
      const y = 122 * b + Math.sin(t * 1.2) * 6; g.save(); g.translate(Math.min(0, S.half - 184), 0);       // where it is narrow it hangs further in
      for (const [d, c] of [[5, NIGHT], [0, CHEW]]) { g.fillStyle = c; g.beginPath(); g.moveTo(92 - d, Y); g.quadraticCurveTo(114 - d, y * 0.4, 112 - d, y - 20); g.lineTo(140 + d, y - 20); g.quadraticCurveTo(138 + d, y * 0.4, 164 + d, Y); g.closePath(); g.fill(); } at(g, 126, y + 22, Math.PI + Math.sin(t * 0.9) * 0.06, 0.58, () => wad(g, t, Q, { look: [0, 0.1], lid: 0.36, wink: 0, wide: 0, grin: 1, blow: 0, burst: 0, bt: t })); g.restore();
    }
  }

  // ============================================================ THE STUDY HALL. Mr. Snood has not missed anything since 1961
  const DUSK = '#a994ff';
  scene('study', {
    picks: ['sleep', 'learn'], dur: [1.5, 1.4], eye: (q) => (q.pick === 0 ? lerp(112, 140, smooth(0.8, 1, q.u)) : 112),
    make(Q) {
      Q.back = bake((g) => {
        g.fillStyle = NIGHT; g.fillRect(S.l - 20, S.t - 20, 700, 500);
        // one tall window, and the evening in it
        const w = blot('-118,250! -118,64 -100,18 -60,-14 0,-26 60,-14 100,18 118,64 118,250!'); form('-128,256! -129,62 -108,10 -64,-24 0,-37 64,-24 108,10 129,62 128,256!', { w: [2, 6] }).draw(g, BONE, NIGHT); w.fill(g, NIGHT); g.save(); g.clip(w.p[0]);
        blot('-112,250! -112,64 -95,22 -57,-8 0,-20 57,-8 95,22 112,64 112,250!').fill(g, DUSK); fall(g, -58, 66, 78, 82, [[1, 0.26], [1.5, 0.34], [2.1, 0.44]], [-116, -30, 116, 254]); dot(g, -66, 60, 27, 27, BONE); dot(g, -58, 54, 4.6, 3.8, '#d8cbb0'); dot(g, -74, 68, 6.4, 5, '#d8cbb0'); dot(g, -58, 73, 3, 2.4, '#d8cbb0'); for (const [x, y, r] of [[-22, 24, 8], [66, 40, 9], [94, 88, 7], [-96, 104, 7]]) bang(g, x, y, r, 3, BONE, null, 4);
        blot('-130,206 -100,190 -84,198! -70,176 -44,170 -30,184! 40,196! 58,178 88,176 104,192! 130,200! 130,270! -130,270!').fill(g, NIGHT);
        for (const x of [-38, 38]) quad(g, [x - 3.4, -30, x + 3.4, -30, x + 3.4, 250, x - 3.4, 250], NIGHT); for (const y of [36, 110, 180]) quad(g, [-118, y - 3, 118, y - 3, 118, y + 3, -118, y + 3], NIGHT); g.restore();
        // shelves up to the ceiling, where no lamp goes any more
        { const R = rnd(77); for (const sd of [-1, 1]) for (let y = 10; y < 300; y += 50) { quad(g, [sd * 132, y, sd * 250, y, sd * 250, y + 5, sd * 132, y + 5], GLOOM); for (let x = 136; x < 244;) { const w = R.range(7, 13), h = R.range(26, 40); if (R() > 0.16) quad(g, [sd * x, y - h, sd * (x + w - 2.4), y - h, sd * (x + w - 2.4), y, sd * x, y], R() > 0.5 ? GLOOM : GLOOM2); x += w; } } quad(g, [-142, 92, -142, 190, -250, 190, -250, 36, -142, 36], NIGHT); quad(g, [142, 126, 142, 196, 250, 196, 250, 126], NIGHT); }
        // books nobody has asked for, and a clock that has given up
        for (const [x0, x1, y] of [[-240, -142, 96], [-240, -142, 176], [142, 240, 186]]) { quad(g, [x0, y, x1, y, x1, y + 8, x0, y + 8], BONE); const R = rnd(x0 + y + 900); for (let x = x0 + 3; x < x1 - 9;) { const bw = R.range(8, 15), bh = R.range(36, 56), c = R.pick([TEAL, TEAL, DUSK, HOT, TEAL]); if (R() > 0.14) { quad(g, [x, y - bh, x + bw - 3, y - bh, x + bw - 3, y, x, y], c); quad(g, [x, y - bh + 7, x + bw - 3, y - bh + 7, x + bw - 3, y - bh + 11, x, y - bh + 11], BONE); } x += bw; } }
        at(g, 166, 78, 0.06, 1, () => { dot(g, 2, 2, 33, 33, NIGHT); dot(g, 0, 0, 28, 28, BONE); for (const [x, y] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) line(g, [[x * 18, y * 18, 4], [x * 25, y * 25, 4]], NIGHT); dot(g, 0, 0, 3.4, 3.4, NIGHT); line(g, [[-19, 10, 4], [2, 17, 4]], NIGHT); line(g, [[-12, 19, 4], [6, 8, 4]], NIGHT); });       // both hands have come off
      }, all());
      // ---- Mr. Snood. A gown, and a head on the end of it. 0,0 of the head is between where his eyes would be
      Q.gown = form('-8,150 -40,160 -72,184 -100,226 -122,300 -130,360! 150,360! 142,300 118,230 84,184 46,158 20,150', { w: [3, 9], shade: 0.7 }); Q.gownLn = merge(brush('-46,176,1 -66,220,6 -72,280,1.4'), brush('-2,186,1 -9,226,5 -5,266,1'), brush('38,186,1 46,222,5 42,258,1'));
      Q.ruffL = form('-6,150! -40,146 -52,168! -26,178 6,172!', { w: [2, 5] }); Q.ruffR = form('8,172! 38,180 62,166! 46,146 14,150!', { w: [2, 5.4] });
      Q.head = form('0,-78 -34,-70 -52,-40 -54,-4 -48,30 -40,60 -20,82 2,88 26,80 42,58 50,28 54,-6 50,-42 32,-70', { w: [2.8, 8], shade: 0.7 }); Q.headSh = shade('35,-90! 80,-90! 80,100! 35,100!');
      const ear = (s) => form(`${s * 50},-16! ${s * 70},-30 ${s * 84},-12 ${s * 78},14 ${s * 62},30 ${s * 48},22!`, { w: [2, 5.4], shade: s < 0 ? 2.2 : 0.7 }); Q.earL = ear(-1); Q.earR = ear(1); Q.earLn = merge(brush('-56,-12,1 -72,-16,4 -74,0,3.4 -62,14,1'), brush('56,-12,1 72,-16,4 74,0,3.4 62,14,1'));
      Q.nose = form('-6,-10 -11,8 -17,24 -20,38 -12,48 0,51 12,48 20,38 17,24 10,8 6,-10', { w: [2, 5.4], shade: 0.7 }); Q.wrk = merge(...['-30,-51,1 -4,-58,4 22,-53,1', '-34,-38,1 -6,-45,4 22,-40,1'].map((q) => brush(q)));
      Q.tash = form('0,44! -14,42 -34,50 -52,46 -66,54! -58,66 -38,70 -18,64 0,56! 18,64 38,70 58,66 66,54! 52,46 34,50 14,42', { w: [2.2, 6] }); Q.tashLn = merge(brush('-22,53,1 -38,59,4 -56,56,1'), brush('22,53,1 38,59,4 56,56,1'));
      Q.note = form('-21,-19! 20,-21! 21,17! 8,21 -20,20!', { w: [1.8, 5] });
      // ---- the desk in front of him
      Q.desk = bake((g) => {
        cut(g, form('-190,250! 190,246! 206,372! -206,372!', { w: [3, 8] }), HOT, (g) => quad(g, [168, 240, 240, 240, 240, 380, 184, 380], NIGHT));
        form('-204,238! 203,234! 206,252! -207,256!', { w: [2.6, 6] }).draw(g, BONE, NIGHT);
        form('-62,264! 58,261! 60,305! -60,308!', { w: [2.4, 6] }).draw(g, BONE, NIGHT); pen(g, 'SHHH', -1, 285, 33, -0.02, NIGHT, 'Thick');
      }, [-214, 226, 214, 346]);
      // ---- a lamp
      Q.lamp = bake((g) => { quad(g, [-7, -60, 7, -60, 7, -6, -7, -6], NIGHT); quad(g, [-3, -60, 3, -60, 3, -6, -3, -6], SUN); form('-26,0! 26,0! 20,-10! -20,-10!', { w: [2, 5] }).draw(g, SUN, NIGHT); cut(g, form('-44,-52! -36,-78 -20,-88 20,-88 36,-78 44,-52!', { w: [2.6, 6.4] }), TEAL, (g) => { quad(g, [16, -100, 60, -100, 60, -40, 22, -40], NIGHT); brush('-32,-60,1 -27,-74,5 -16,-81,1').fill(g, BONE); }); }, [-52, -96, 52, 6]);
      // ---- yours: the book in front of you
      Q.page = [-1, 1].map((s) => form(`0,6! ${s * 26},-8 ${s * 66},-10 ${s * 98},2! ${s * 112},46! ${s * 70},34 ${s * 28},36 0,50!`, { w: [2.4, 6] }));
      Q.lash = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9];
    },
    draw(g, t, q, Q) {
      const u = q.u, sleep = q.pick === 0, learn = q.pick === 1;
      /* in for two seconds, out for two. The paper lifts when he breathes out, and then you see. Every third time he forgets how it goes on, until he remembers */
      const T = t % 12.6, big = T > 8.4, c = (t % 4.2) / 4.2, inn = big ? 1.3 * smooth(0, 0.46, c) * (1 - smooth(0.8, 0.85, c)) : c < 0.42 ? smooth(0, 0.42, c) : 1 - smooth(0.46, 0.92, c), puffs = big ? (c > 0.8 && c < 0.97 ? 1.5 * Math.sin((c - 0.8) / 0.17 * Math.PI) : 0) : c > 0.46 && c < 0.94 ? Math.sin((c - 0.46) / 0.48 * Math.PI) : 0;
      const bub = big ? 1.5 * smooth(0.44, 0.79, c) * (c < 0.8 ? 1 : 0) : c > 0.4 ? smooth(0.42, 0.9, c) * (1 - smooth(0.97, 1, c)) : 0, jolt = big && c > 0.8 ? Math.sin((c - 0.8) * 90) * (1 - part(c, 0.8, 0.95)) : 0;
      const lit = learn ? smooth(0.16, 0.36, u) : 0, eye = learn && u > 0.86 ? spring(u, 0.86, 0.2, 2.6) : 0; g.save(); Q.back.draw(g);
      // light falls out of the lamp, and out of anything worth reading
      quad(g, [106, 172, 178, 170, 220, 247, 60, 250], SUN);
      if (lit > 0.02) for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.33 + Math.sin(t * 0.5) * 0.05, r = lit * 330, w = 0.075 + 0.02 * hash(I.boil * 3 + i); quad(g, [0, 262, Math.cos(a - w) * r, 262 + Math.sin(a - w) * r, Math.cos(a + w) * r, 262 + Math.sin(a + w) * r], SUN); }
      const hx = 6, hy = 108 - inn * 5; cut(g, Q.gown, NIGHT, (g) => { g.save(); g.translate(0, -inn * 3); Q.gownLn.fill(g, DUSK); g.restore(); });
      Q.ruffL.draw(g, BONE, NIGHT); Q.ruffR.draw(g, BONE, NIGHT);
      // the arm that has held up this head for sixty years
      tube(g, [[-104, 262, 58], [-96, 214, 50], [-66, 184, 38]], NIGHT, { w: [2.6, 6], ink: NIGHT }); line(g, [[-120, 240, 1], [-108, 212, 4.4], [-82, 188, 1.4]], DUSK); tube(g, [[-76, 192, 31], [-62, 176, 28]], BONE, { w: [2, 5], ink: NIGHT });
      at(g, hx, hy + 52 - Math.abs(jolt) * 6, -0.13 + inn * 0.02 + jolt * 0.05 + (eye ? 0.03 : 0), 1, () => { g.translate(0, -52); Q.earL.draw(g, BONE, NIGHT); Q.earR.draw(g, BONE, NIGHT); Q.earLn.fill(g, NIGHT);
        cut(g, Q.head, BONE, (g) => { Q.headSh.fill(g, NIGHT); Q.wrk.fill(g, NIGHT); }); for (const [x, a] of [[-10, -0.4], [0, 0], [11, 0.4]]) { const w = Math.sin(t * 1.5 + x) * 3 - inn * 8 * (a || 0.3); line(g, [[x, -74, 4], [x + a * 14 + w * 0.4, -90, 3.4], [x + a * 34 + w, -102, 1]], NIGHT); }
        // shut. Since the spring of 1961
        for (const s of [-1, 1]) { const real = s < 0 && eye; dot(g, s * 24, -8, 20, 17, NIGHT); if (real) { at(g, -25, -9, 0, Math.min(1.14, eye), () => { dot(g, 0, 0, 25, 25, NIGHT); peep(g, -1, { x: 0, y: 0, r: 19.5, tall: 1.04, look: [0.12, 0.16], pupil: 0.3, lid: blink(u > 1.36 ? t : 1, 5.3, 1) }, { rim: 0, lid: BONE }); for (const [a, l] of [[2.7, 12], [3.5, 10], [0.5, 11], [5.6, 9], [1.7, 9]]) line(g, [[Math.cos(a) * 19, Math.sin(a) * 19.6, 3], [Math.cos(a + 0.2) * (18 - l * 0.6), Math.sin(a + 0.2) * (18 - l * 0.6), 1.7], [Math.cos(a) * (18 - l), Math.sin(a) * (18 - l), 0.4]], HOT); line(g, [[-22, -27, 2], [-4, -35, 7], [18, -29, 2]], NIGHT); }); } else { dot(g, s * 24, -9, 17, 14, BONE); line(g, [[s * 24 - 16, -3, 1.4], [s * 24, 3, 4.6], [s * 24 + 16, -3, 1.4]], NIGHT); } }
        // snoring
        const mo = 3 + puffs * 9 + inn * 5; dot(g, 0, 70, 12, mo + 2, NIGHT); if (mo > 9) dot(g, 0, 70 + mo * 0.4, 6, mo * 0.36, HOT); const tw = puffs * 0.1; for (const s of [-1, 1]) at(g, 0, 50, -s * tw * 1.6, 1, () => { g.save(); g.beginPath(); g.rect(s < 0 ? -90 : 0, -60, 90, 120); g.clip(); g.translate(0, -50); cut(g, Q.tash, NIGHT, (g) => Q.tashLn.fill(g, BONE)); g.restore(); });
        cut(g, Q.nose, BONE, (g) => quad(g, [9, -20, 40, -20, 40, 60, 11, 60], NIGHT)); for (const s of [-1, 1]) line(g, [[s * 4, 44, 1.6], [s * 9, 41, 4], [s * 14, 44, 1.4]], NIGHT); line(g, [[-14, 30, 1], [-16, 38, 3], [-11, 43, 1]], DUSK);
        if (bub > 0.03) { const r = 3 + bub * 19, bx = 13 + r * 0.7, y = 50 + r * 0.5; ring(g, bx, y, r + 2, r + 2, 6, NIGHT); ring(g, bx, y, r + 1.6, r + 1.6, 2.6, DUSK); line(g, [[bx - r * 0.6, y - r * 0.1, 1], [bx - r * 0.42, y - r * 0.5, 3], [bx, y - r * 0.66, 0.8]], BONE); }
        // the eyes he is paid for
        for (const s of [-1, 1]) { if (s < 0 && learn && u > 0.62) continue; stare(g, s * 24 + (s < 0 ? -1 : 2), -10, s < 0 ? -0.1 : 0.13, puffs * (s < 0 ? 1 : 0.7), s, Q); } });
      // a hand under a cheek
at(g, -52, 160 - inn * 4, 0.5, 0.92, () => { tube(g, [[-4, 8, 17], [-21, -2, 13.6], [-27, -20, 10]], BONE, { w: [1.6, 4], ink: NIGHT }); dot(g, 0, 2, 21, 18, NIGHT); dot(g, -1, 0, 18, 15, BONE);       // the thumb goes up behind the jaw, to the ear
        for (let i = 3; i >= 0; i--) { const a = -2.2 + i * 0.42, l = i === 3 ? 0.86 : 1; tube(g, [[Math.cos(a) * 8, Math.sin(a) * 6, 13], [Math.cos(a) * 24 * l, -4 + Math.sin(a) * 20 * l, 12], [Math.cos(a + 0.24) * 34 * l, -6 + Math.sin(a + 0.24) * 30 * l, 9.4]], BONE, { w: [1.6, 4], ink: NIGHT, root: 11 }); } });
      Q.desk.draw(g); Q.lamp.draw(g, 142, 247);
      // the other one, on the bell
      { const tap = Math.max(0, Math.sin(t * 1.5) - 0.94) * 40; tube(g, [[110, 206, 52], [96, 232, 44], [66, 240, 36]], NIGHT, { w: [2.6, 6], ink: NIGHT }); line(g, [[100, 206, 1], [92, 222, 4], [72, 230, 1.2]], DUSK); tube(g, [[58, 236, 14], [44, 226, 12], [31, 225, 9.4]], BONE, { w: [1.6, 4], ink: NIGHT }); for (let i = 0; i < 4; i++) { const y = 230 + i * 6.4; tube(g, [[56, y + 2, 13], [38, y - (i === 0 ? tap : 0), 12], [22 + Math.abs(i - 1.4) * 4, y + 3 - (i === 0 ? tap * 1.6 : 0), 9.4]], BONE, { w: [1.6, 4], ink: NIGHT }); } dot(g, 54, 240, 9, 12.6, BONE); tube(g, [[84, 236, 27], [68, 239, 28], [60, 240, 27]], BONE, { w: [2, 5], ink: NIGHT, blunt: 0.3 }); }
      // the first row is doing its best
      for (const [x, y, z, i] of [[-150, 318, 1, 0], [152, 322, 1.04, 1]]) { const b = Math.sin(t * 1.3 + i * 2) * 1.6; at(g, x, y + b, i ? -0.12 : 0.1, z, () => { quad(g, [-70, 60, -58, 10, -30, -4, 30, -4, 58, 10, 70, 60], NIGHT); dot(g, 0, -18, 33, 30, NIGHT); if (i) { for (let j = -2; j < 3; j++) { const a = j * 0.44, P = (d, r) => [Math.sin(a + d) * r, -18 - Math.cos(a + d) * r]; quad(g, [...P(-0.3, 24), ...P(-0.04, 58 - Math.abs(j) * 3), ...P(0.3, 24)], NIGHT); } line(g, [[-32, -8, 1], [-31, -21, 3.6], [-26, -31, 1]], DUSK); } else { for (const s of [-1, 1]) dot(g, s * 27, -40, 14, 14, NIGHT); line(g, [[-37, -42, 1], [-34, -51, 3], [-24, -53, 1]], DUSK); line(g, [[-28, -12, 1], [-31, -24, 3.4], [-22, -40, 1]], DUSK); } line(g, [[-54, 14, 1], [-44, 4, 4], [-28, 0, 1]], DUSK); }); if (!learn || u < 0.3) zeds(g, t + i * 1.7, x + (i ? -20 : 20), y - 52, 1); }
      zeds(g, t * 0.8 + 0.6, hx + 74, hy - 40, 1.5);
      if (learn) study2(g, t, u, lit, q, Q);
      if (sleep) doze(g, t, u, q, Q);
      g.restore();
    },
  });
  /* one Z after the other */
  function zeds(g, t, x, y, z) { for (let i = 0; i < 3; i++) { const a = (t * 0.26 + i / 3) % 1, k = Math.sin(a * Math.PI) * z * (0.5 + a * 0.6), X = x + a * 26 + Math.sin(a * 9 + i) * 5, Y = y - a * 58; if (k > 0.3) at(g, X, Y, -0.16 + Math.sin(a * 7) * 0.2, k, () => { for (const [w, c] of [[7.4, NIGHT], [3.4, DUSK]]) line(g, [[-8, -9, w], [8, -10, w * 0.9, 1], [-8, 9, w, 1], [9, 8, w * 0.8]], c); }); } }
  /* paper, ball pen, tape. up: how far the breath lifts it */
  function stare(g, x, y, a, up, s, Q) {
    at(g, x, y - 20, a, 1, () => { g.translate(0, 20 - up * 7); g.scale(1, 1 - up * 0.34); g.transform(1, 0, up * 0.16 * s, 1, 0, 0); Q.note.draw(g, SUN, NIGHT); quad(g, [-20, -19, 20, -21, 20, -14, -20, -12], NIGHT); quad(g, [-18, -17.6, 18, -19, 18, -16, -18, -14.6], BONE);
      ring(g, 0, 3, 13.6, 11.4, 3.4, NIGHT); dot(g, 0, 3, 12, 9.8, BONE); dot(g, -0.6, 3.6, 6.4, 6.4, NIGHT); dot(g, -2.6, 1.4, 2, 2, BONE); for (const d of [-9, 0, 9]) line(g, [[d, -7 + Math.abs(d) * 0.24, 3.4], [d * 1.5, -14 + Math.abs(d) * 0.3, 1.4]], NIGHT); });
  }
  /* it turns out there is something in books */
  function study2(g, t, u, lit, q, Q) {
    const b = 292 + 100 * (1 - outBack(part(u, 0, 0.24))), n = 9;
    at(g, 0, b, 0, 1.2, () => { for (const s of [-1, 1]) { const f = Q.page[s < 0 ? 0 : 1]; f.draw(g, BONE, NIGHT); f.within(g, (g) => { for (let i = 0; i < 3; i++) line(g, [[s * 14, 8 + i * 11, 2.4], [s * 48, 1 + i * 11, 3.6], [s * 86, 6 + i * 12, 2.4]], i === 0 ? HOT : NIGHT); if (s > 0) blot2(g, [72, -20, 130, -20, 130, 60, 20, 60, 78, 34], NIGHT); }); }
      const fl = u < 0.72 ? (u * 5) % 1 : -1; if (fl >= 0 && u > 0.14) { const a = fl * Math.PI, x = Math.cos(a) * 94, y = -Math.sin(a) * 60; for (const [k, c] of [[5, NIGHT], [0, BONE]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-k, 8 - k); g.quadraticCurveTo(x * 0.5, y * 1.2 - 14 - k, x + Math.sign(x) * k, y - k); g.lineTo(x * 1.1 + Math.sign(x) * k, y + 44 + k); g.quadraticCurveTo(x * 0.5, y * 0.9 + 22 + k, k, 50 + k); g.closePath(); g.fill(); } } });
    // what gets out
    for (let i = 0; i < n; i++) { const a = (u - 0.26) * 0.9 - i * 0.07, w = a <= 0 ? 0 : u >= 1.4 ? (t * 0.2 + i / n + 0.1) % 1 : Math.min(1, a), s = i % 2 ? 1 : -1, x = s * (26 + w * (70 + (i % 3) * 46)) + Math.sin(w * 7 + i) * 6, y = b - 14 - w * 236, z = Math.sin(Math.min(1, w * 1.05) * Math.PI) * 1.45, m = [0, 2, 1, 3, 4, 0, 3, 2, 4][i]; if (z < 0.55) continue;
      at(g, x, y, Math.sin(w * 6 + i * 2) * 0.42, z, () => { if (m === 0) for (const [d, c] of [[8.4, NIGHT], [4.4, '#4d63ff']]) { line(g, [[-8, -8, d], [8, 8, d]], c); line(g, [[8, -8, d], [-8, 8, d]], c); } else if (m === 1) { ring(g, 0, 0, 9, 9, 9, NIGHT); ring(g, 0, 0, 9, 9, 4.6, HOT); } else { const ch = 'A7?'[m - 2]; g.font = '27px Thick'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = NIGHT; g.lineJoin = 'round'; g.strokeText(ch, 0, 0); g.fillStyle = m === 2 ? BONE : m === 3 ? SUN : DUSK; g.fillText(ch, 0, 0); } }); }
    // one of his eyes comes off duty
    if (u > 0.62) { const k = Math.min(1, (u - 0.62) / 0.62); stare(g, -22 - Math.sin(k * 7) * 26 - k * 44, lerp(96, 262, inCubic(k)), Math.sin(k * 7 + 1) * 0.7 * (1 - k * 0.6), 0, -1, Q); }
  }
  /* only for a minute */
  function doze(g, t, u, q, Q) {
    const shut = track(u, [[0, 0.04], [0.2, 0.62], [0.4, 0.3], [0.62, 0.8], [0.76, 0.66], [1, 1]]), top = lerp(-60, 196, shut), low = lerp(400, 196, shut), bow = 74 * (1 - shut) + 26;
    lids(g, top + bow, top - bow, low - bow, low + bow * 0.9);
    if (shut < 0.98) for (const e of Q.lash) { const x = e * 190, y = lerp(top, top + bow, e * e); line(g, [[x, y - 4, 13], [x + e * 14, y + 14, 8], [x + e * 34, y + 24, 1]], NIGHT); }
    const d = part(u, 0.98, 1.2); if (d > 0) { // it is not quite dark in here
      line(g, [[-150, 170, 1.4], [-80, 199, 5 * d], [0, 209, 7 * d], [80, 199, 5 * d], [150, 170, 1.4]], DUSK); for (const e of Q.lash) { const x = e * 142, y = 208 - e * e * 36; line(g, [[x, y, 5 * d], [x + e * 10, y + 11, 4 * d], [x + e * 24, y + 20 - Math.abs(e) * 4, 1]], DUSK); }
      zeds(g, t, 44, 168, 2.1); zeds(g, t * 0.9 + 1.4, -70, 176, 1.6);
      // paper does not need any light
      const z = spring(u, 1.18, 0.24, 2.4); if (u > 1.18) for (const s of [-1, 1]) at(g, -4 + s * 34, 88 + Math.sin(t * 1.3) * 3, 0, z * 1.2, () => stare(g, 0, 0, s < 0 ? -0.1 : 0.13, Math.max(0, Math.sin(t * 1.5)) * 0.5, s, Q)); }
  }

  /* what the other files with pictures borrow from this one. The paint goes from x -236 to 236 and from y -26 down to 340 */
  BT.VignetteKit = { NIGHT, TEAL, HOT, SUN, BONE, HIGH, all, bake, scene, tube, quad, pen, ring, cut, part, spring, quake, lids, peep, sweet, bang, blot2, thing, love, orb, drip, mite, shade, dark, glow, join, fall, GLOOM, GLOOM2 };
})(window.BT = window.BT || {});

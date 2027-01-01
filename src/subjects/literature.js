/* TIC TAC GO: Literature. Paige, who is reading a book about you, and The Raven, who wrote it.

   The parts, in order:
     ROOM     the library corner: baked, plus a crow that taps on the glass
     PAIGE    poses, then parts, then draw
     NIGHT    the world: a churchyard under a huge low moon, a library tower, one candle. Second round: the moon goes out
     RAVEN    poses, then parts, then draw
     MURDER   a friend or two: telegraph and attack, in page space
   The echo: her fringe is his beak, her folded collar is his ruff of torn pages, and the crow at her window.
   And she never leaves: his eye is a round window, and the pupil in it is Paige, reading by a candle.
   In phase two she has finished the book. The window is as big as he is, the glass is out, and so, very nearly, is she. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles, sample, pts, normals } = BT.Ink.knife;
  const F = BT.Figure, { KEEP, at, dot, line, tube, track, lay, corner, hash } = F, Stage = BT.Stage;
  /* across the page ends the window earlier than any upright phone does: this much closer everything on their other side has to come, 0 .. -34, so that one sees what they hold */
  const tight = () => { const v = Stage.view; return v.side ? Math.max(-34, Math.min(0, (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) - 237)) : 0; };
  /* Where the hand lies. Upright: dx, dy from the corner of the page. Across it lies on the lower edge of their window, to the right of your heart: out is how far it is from its middle to the left of the finger next to the little one, which has to be seen.
     most: no further in than that, or it lies on the mouth. On a small glass one sees more of them below the mouth, and it may go further. With the left thumb there is no heart on that side, and half of it is what has to stay in the window. low: so much further over the edge */
  const beside = (dx, dy, o) => {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return q; const room = Math.max(0, q.y - dy + 30) * (o.room || 2.8); q.y += (o.low || 0) - (v.flip ? 0 : room * (o.high || 0.05));
    q.x = v.flip ? Math.max(dx - 300, Math.min(q.x, (v.pr - v.cx) / v.s + o.half)) : Math.min(o.most + room, (v.rest - (v.short ? 10 : 18) * v.z - v.cx) / v.s + o.out); return q;
  };
  /* across only the fingers go over the edge of their window: what is left of x, a sleeve or an arm, ends there. gone 0..1: the whole hand goes down behind it. The edge is taken in whole pixels, or a sleeve leaves a grey hair on it */
  const edge = () => { const v = Stage.view; return (v.hero[3] - v.desk) / v.s; };
  const sleeveless = (g, x, gone) => { if (!Stage.view.side) return; const y = edge(), w = y + (1 - gone) * 90; g.beginPath(); [[-3e3, -3e3], [3e3, -3e3], [3e3, w], [x, w], [x, y], [-3e3, y]].forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.clip(); };
  const PAGE = { half: 75, out: 62, most: -136, room: 2.2 }, FOOT = { half: 78, out: 98, most: -80, low: -7, high: 0.09, room: 2.2 };      // Paige's hand, as a girl and as the reader, and the bird's foot

  const C = { ink: '#0d0d12', deep: '#2c2f78', hot: '#b3122c', accent: '#ff9a2b', pale: '#efe6d0' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* feathers that are filled sixty times a second: a wedge has twelve points where five do */
  const comb = (...list) => { const f = merge(...list); return new BT.Ink.Shape(() => f.v.map((polys) => polys.map((q) => (q.length === 24 ? new Float32Array([0, 3, 5, 8, 11].flatMap((i) => [q[i * 2], q[i * 2 + 1]])) : q)))); };
  /* pulls of a nearly dry brush, as one shape: 'x,y,w x,y,w ..|how many hairs' */
  const thin = (q) => { const n = q.length >> 2, o = []; for (let h = 0; h < 2; h++) for (let i = 0; i < n; i++) if (i % 3 === 0 || i === n - 1) { const k = (h * n + i) * 2; o.push(q[k], q[k + 1]); } return new Float32Array(o); };       // a hair needs a third of its points, and there are forty of them in every frame
  const pulls = (list, w) => { const all = merge(...list.map((s) => { const [p, n] = s.split('|'); return bristles(p, { n: +n, w }); })); return new BT.Ink.Shape(() => all.v.map((one) => one.map(thin))); };

  let R = null, P = null, N = null, V = null, M = null, L = null;     // room, Paige, night, raven, the crow, layers

  /* force()(mood seconds, s): how hard the blow was, 0 a scratch .. 1. s.hurt falls by itself, so its top is remembered until the next one */
  function force() { let top = 0, last = 9; return (mt, s) => { if (mt < last) top = 0; last = mt; top = Math.max(top, s.hurt); return clamp((top - 0.35) / 0.6); }; }
  const kidHit = force(), birdHit = force(), birdHit2 = force();
  /* the last mood plays once and is then held at `rest` seconds, still there to be melted. Whoever sees the boss out may start that mood
     from the beginning again, and nobody should lose the same thing twice */
  function once(rest) {
    let seen = null, raw = 0, eff = 0;
    return (s, t) => {
      if (s.mood !== 'dying') { seen = null; return s; }
      if (seen === null || t < seen) eff = s.moodT; else if (t > seen) eff += Math.max(0, s.moodT - raw);
      seen = t; raw = s.moodT; return Object.assign({}, s, { moodT: Math.min(eff, rest) });
    };
  }
  const leaving = once(1.35);
  /* the fringe, blown off the face it was hiding: every strand stands up from the hairline. sw is what the hair is doing anyway */
  const blown = (sw, k) => (k < 0.02 ? sw : (x, y, o) => { sw(x, y, o); if (o[1] > -112) { const d = o[1] + 112; o[1] = lerp(o[1], -112 - d * 0.56, k); o[0] += o[0] * 0.2 * k * clamp(d / 120); } });
  /* an eyebrow that goes up takes the edge of the fringe with it: it is never half hidden. up: how far it has gone */
  const nudged = (sw, up) => (up < 1 ? sw : (x, y, o) => { sw(x, y, o); o[1] -= up * 1.2 * smooth(-88, -48, y) * smooth(-104, -78, x) * (1 - smooth(-16, 52, x)); });
  /* and what the mouth was hiding. m as for BT.Figure.mouth, in its space */
  function braces(g, m, ink, pale) { const y = (u) => lerp(m.l * (1 - (u + 1) / 2) + m.r * (u + 1) / 2, m.top + m.open * 0.5, Math.pow(1 - u * u, 0.6)); line(g, [-0.94, -0.5, 0, 0.5, 0.94].map((u) => [u * m.w, y(u), 3.4]), ink); for (let i = 0; i < 5; i++) { const u = -0.74 + i * 0.37; g.fillStyle = ink; g.fillRect(u * m.w - 5, y(u) - 5, 10, 10); g.fillStyle = pale; g.fillRect(u * m.w - 2, y(u) - 2, 4, 4); } }
  /* teeth that are together can be counted: a few cuts from the upper lip down. Same space, n teeth */
  function counted(g, m, n, ink) {
    if (m.open < 3 || m.tooth < 6 || (m.open > 16 && !(m.grit > 0.7))) return; const sk = (m.skew || 0) * m.w * 0.6, cy = 2 * m.top - (m.l + m.r) / 2;
    for (let i = 1; i < n; i++) { const k = i / n, v = 1 - k, x = v * v * -m.w + 2 * v * k * sk + k * k * m.w, y = v * v * m.l + 2 * v * k * cy + k * k * m.r, h = m.open * Math.pow(4 * k * v, 0.6); if (h > 3) line(g, [[x, y - 1, 3.6], [x + (k - 0.5) * 3, y + h, 1.2]], ink); }
  }

  /* writing nobody can quite read. h: height of a line */
  function scrawl(g, x0, x1, y, h, color, sd) {
    const Q = rnd(sd); g.strokeStyle = color; g.lineWidth = h * 0.2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    for (let x = x0; x < x1 - h;) {
      const w = Q.range(h * 1.4, h * 4.5), end = Math.min(x1, x + w); g.moveTo(x, y);
      for (let u = x; u < end; u += h * 0.42) g.lineTo(u + h * 0.2, y + (Q() < 0.22 ? (Q() < 0.5 ? -h * 0.8 : h * 0.5) : Q.range(-h * 0.34, h * 0.1)));
      x = end + h * 0.7;
    }
    g.stroke();
  }
  const say = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });

  /* ================================================================ ACTING
     Figure.poser brings all of a pose home at the same moment, and nobody moves like that. Here every part keeps its own time: the eyes are
     there first, then the lids and the mouth, the head, the arm on an arc, and last whatever hangs on it.
     A clock: [delay, seconds, how far past the goal, how far the other way first]. */
  const swing = (u, over, anti) => {
    if (u <= 0) return 0; if (u >= 1) return 1; const a = anti ? 0.26 : 0, b = over ? 0.62 : 1;
    if (u < a) return -anti * Math.sin(u / a * Math.PI / 2); if (u < b) return lerp(-anti, 1 + over, 1 - Math.pow(1 - (u - a) / (b - a), 2.6));
    const w = (u - b) / (1 - b); return 1 + over * Math.cos(w * Math.PI * 1.5) * (1 - w) * (1 - w);
  };
  /* poses {rest: complete, mood: what differs, or (seconds, t, s) => what differs}, parts {part: [keys]}, clocks {all: {part: clock}, mood: {part or any: clock}}
     o: arc {key: [share, x, y]} points that travel on an arc, bulging away from x, y      via(from, to, key) a point the way leads through: nothing is taken out of the air
        day [timetable, round] what idle is made of: [when, how long, which pose], unless asleep(s)          nerves(to, load, t, name) the last word on a goal      wide(from, to) a big turn: a blink on the way
     returns pose(s, t), one object a frame. It starts from what was on the picture, so nothing can jump. pose.at: [what it is doing, for how long] */
  function cast(poses, parts, clocks, o) {
    const of = {}; for (const p in parts) for (const k of parts[p]) of[k] = p;
    let now = null, from = null, real = null, name = null, was = 0, t0 = 0, key = '', wink = false; const arc = o.arc || {}, nerve = weight(1.5, 0.8);
    const goal = (m, mt, s, t, L) => { const p = poses[m], to = F.mix(poses.rest, typeof p === 'function' ? p(mt, t, s) : p, 1); return L > 0.01 ? o.nerves(to, L, t, m) : to; };
    const pose = (s, t) => {
      const same = `${t}|${s.mood}|${s.moodT}|${s.load || 0}|${s.enraged}|${s.hurt}`; if (now && same === key) return now; key = same;                      // the hand asks again in the same frame
      const L = o.nerves ? clamp(nerve(s.load || 0, t)) : 0, m = poses[s.mood] ? s.mood : 'idle', fresh = m !== real || s.moodT < was; real = m; was = s.moodT; let want = m;
      if (m === 'idle' && o.day && !(o.asleep && o.asleep(s)) && !s.calm && !(s.talk > 0.15) && L < 0.2) { const c = t % o.day[1]; for (const [a, l, what] of o.day[0]) if (c >= a && c < a + l && ((!fresh && name === what) || (c - a < 0.12 && s.moodT > 0.4))) want = what; }        // a thing that was missed is not begun in the middle
      if (fresh || want !== name) { from = now; t0 = fresh ? t - s.moodT : t; name = want; }
      const mt = m === 'idle' ? Math.max(0, t - t0) : s.moodT; pose.at = [name, mt]; const to = goal(name, mt, s, t, L), own = clocks[name] || {};
      if (from && mt < 0.05 && o.wide) wink = o.wide(from, to, name); if (!from) return (now = to);
      const p = {}; let busy = false;
      for (const k in to) {
        const c = own[of[k]] || own.any || clocks.all[of[k]], u = (mt - c[0]) / c[1]; if (u >= 1) { p[k] = to[k]; continue; } busy = true; const w = c[4] ? smooth(0, 1, u) : swing(u, c[2], c[3]);
        p[k] = F.mix(from[k], to[k], w); if (!arc[k]) continue;
        const [share, ox, oy] = arc[k], v = o.via && o.via(from, to, k), a = from[k], b = to[k], z = clamp(w);
        if (v) { const q = 4 * z * (1 - z); p[k][0] += (v[0] - (a[0] + b[0]) / 2) * q; p[k][1] += (v[1] - (a[1] + b[1]) / 2) * q; continue; }
        const dx = b[0] - a[0], dy = b[1] - a[1], q = Math.sin(z * Math.PI) * share * (dy * ((a[0] + b[0]) / 2 - ox) - dx * ((a[1] + b[1]) / 2 - oy) > 0 ? 1 : -1); p[k][0] += dy * q; p[k][1] -= dx * q;
      }
      if (!busy) from = null; else if (wink && mt < 0.17) p.wink = Math.max(p.wink || 0, Math.sin(clamp((mt - 0.02) / 0.14) * Math.PI));
      return (now = p);
    };
    return pose;
  }
  /* a weight on a rubber band: it follows a little late, and swings. f beats a second, z how soon it gives up. A jump in time puts it to rest */
  function weight(f, z) {
    let p = 0, v = 0, was = -9, goal = 0; const k = (TAU * f) ** 2, c = 2 * z * TAU * f;
    return (x, t) => { const d = t - was, still = d === 0 && x !== goal; was = t; goal = x; if (!(d >= 0 && d < 0.25) || still) { p = x; v = 0; } else for (let n = Math.ceil(d * 120), h = d / n; n > 0; n--) { v += (k * (x - p) - c * v) * h; p += v * h; } return p; };
  }
  /* ================================================================ HANDS
     Paige's, in both her lives: long, thin, black to the nail. Figure.hand and Figure.grip are too stout for somebody who has never thrown a ball.
     Units and finger poses are Figure.hand's: the wrist at 0,0, fingers up, thumb on the left. A line swells on the side away from the light, however the hand is held. */
  const closed = (str) => { const s = sample(pts(str), true, 4); let a = 0; for (let i = 0; i < s.length; i++) { const p = s[i], q = s[(i + 1) % s.length]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0) s.reverse(); return { s, n: normals(s, true) }; };
  /* a flat shape with such a line. o: w [thin, thick], shade: where the dark side is, deep: how far the shadow comes in from there, inside(g) drawn on it */
  function slab(g, q, fill, ink, o) {
    const w = o.w, a = o.shade === undefined ? 0.75 : o.shade, c = Math.cos(a), d = Math.sin(a), path = (f, x = 0, y = 0) => { q.s.forEach((p, i) => { const n = q.n[i], k = f ? f(n) : 0, X = p[0] + n[0] * k + x, Y = p[1] + n[1] * k + y; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
    g.beginPath(); path((n) => { const k = clamp((n[0] * c + n[1] * d) * 0.5 + 0.5); return w[0] + (w[1] - w[0]) * k * Math.sqrt(k); }); g.fillStyle = ink; g.fill(); g.beginPath(); path(); g.fillStyle = fill; g.fill();
    if (!o.deep && !o.inside) return; g.save(); g.beginPath(); path(() => 0.6); g.clip(); if (o.inside) o.inside(g);
    if (o.deep) { g.beginPath(); g.rect(-300, -300, 600, 600); path(null, -c * o.deep, -d * o.deep); g.fillStyle = ink; g.fill('evenodd'); } g.restore();
  }
  /* the light, as a hand sees it that is mirrored and turned by a */
  const lightFor = (flip, a) => Math.atan2(Math.sin(0.75), flip * Math.cos(0.75)) - flip * a;
  /* her nails are black, and so is half of what she holds them in front of: so there is always a little finger round them. A claw (0..1) brings its own edge of light */
  function nail(g, x, y, a, w, skin, claws, k) {
    at(g, x, y, a, k, () => {
      const r = w * 0.31, z = lerp(0.34, 0.1, claws), top = lerp(-w * 0.34, -w * 1.5, claws), path = (e) => { g.beginPath(); g.moveTo(-r - e, w * 0.34 + e); g.quadraticCurveTo(-r * 1.3 - e, -w * 0.16, -r * z - e * 0.7, top - e); g.quadraticCurveTo(0, top - r * 0.5 - e * 1.4, r * z + e * 0.7, top - e); g.quadraticCurveTo(r * 1.3 + e, -w * 0.16, r + e, w * 0.34 + e); g.quadraticCurveTo(0, w * 0.62 + e, -r - e, w * 0.34 + e); };
      if (claws > 0.02) { path(2.4); g.fillStyle = skin.ink; g.fill(); path(1.1); g.fillStyle = skin.fill; g.fill(); }
      path(0); g.fillStyle = skin.ink; g.fill();
    });
  }
  const PALM = closed('-13,14 -17,0 -23,-14 -27,-34 -27,-52 -13,-60 6,-60 22,-51 26,-38 24,-18 16,2 13,14'), CUFF = closed('-17,1! -8,4 7,4 17,1! 19.6,14 22,32! 8,37 -8,37 -22,32! -19.6,14'), KN = [[-19, -50], [-6.4, -55], [7, -53], [18.8, -44.5]], B1 = [31, 34, 32, 24.5], B2 = [30, 33, 30, 23], FAT = [13.8, 14.3, 13.6, 11.8];
  const cuff = (g, knit, ink, shade) => slab(g, CUFF, knit, ink, { w: [1.6, 4.4], shade, deep: 7, inside: () => { for (let i = -2; i < 3; i++) line(g, [[i * 7, 0, 1], [i * 7.7, 18, 3], [i * 8.6, 40, 1.4]], ink); } });
  /* any raised hand at x, y, pointing where a says (0 is up). p: curl, spread, thumb, tuck, lean. skin {fill, ink}
     o: s size, side 1 the hand on your right .. -1, back 0 palm .. 1 back (it turns over on the way), claws, prop(g) between palm and fingers, hid: the thumb is on the far side of what the hand holds */
  function paw(g, x, y, a, p, skin, o) {
    const { fill, ink } = skin, back = o.back > 0.5, flip = o.side * (back ? -1 : 1), s = o.s || 1, claws = o.claws || 0, sh = lightFor(flip, a), c = { w: [1.2, 3.9], ink, shade: sh, step: 5 };
    g.save(); g.translate(x, y); g.scale(flip * s * Math.max(0.34, Math.abs(Math.cos((o.back || 0) * Math.PI))), s); g.rotate(flip * a);
    const J = KN.map((k, i) => {
      const u = clamp(p.curl[i], -0.1, 1.1), q = (p.lean || 0) + (p.spread || 0) * (i - 1.4) * 0.21, t1 = u * 1.38, t2 = t1 + u * 1.72, dx = Math.sin(q), dy = -Math.cos(q), l1 = B1[i] * Math.cos(t1), l2 = B2[i] * Math.cos(t2), w = FAT[i] * (1 + 0.16 * u), bow = (1.4 - i) * 1.6 * (1 - u), mx = k[0] + dx * l1, my = k[1] + dy * l1;
      return { u, a: q, w, dx, dy, k, mx, my, x: mx + dx * l2 + bow, y: my + dy * l2 };
    });
    const thumb = () => {
      if (o.hid) return; const q = p.thumb, b = q + (p.tuck || 0), jx = -18 + Math.sin(q) * 28, jy = -16 - Math.cos(q) * 28, tx = jx + Math.sin(b) * 24, ty = jy - Math.cos(b) * 24;
      tube(g, [[-9, -4, 19], [lerp(-14, jx, 0.5), lerp(-9, jy, 0.5), 17.5], [jx, jy, 15.6], [lerp(jx, tx, 0.55), lerp(jy, ty, 0.55), 13.4], [tx, ty, 9.6]], fill, { ...c, blunt: 1.3 }); dot(g, -8, -5, 9.4, 9.6, fill, -0.3); if (!back) line(g, [[-22, -38, 0.8], [-3, -29, 3.4], [-6, 1, 0.8]], ink);         // the one line in her palm. It is short
      if (back || q > -0.1) nail(g, tx - Math.sin(b) * 0.6, ty + Math.cos(b) * 0.6, b, 12, skin, claws, 1);
    };
    if (back) thumb();        // from behind the hand
    if (claws > 0.02 && !back) for (const f of J) if (f.u < 0.5) nail(g, f.x + f.dx * f.w * 0.2, f.y + f.dy * f.w * 0.2, f.a, f.w, skin, claws, 1);       // from the front only the points of them show
    for (let i = 3; i >= 0; i--) { const f = J[i], { dx, dy, w, k } = f; if (f.u >= 0.5 && back) tube(g, [[k[0] - dx * 8, k[1] - dy * 8, w * 0.94], [f.mx, f.my, w]], fill, c); else if (f.u < 0.5) tube(g, [[k[0] - dx * 8, k[1] - dy * 8, w * 0.96], [lerp(k[0], f.mx, 0.45), lerp(k[1], f.my, 0.45), w * 0.94], [f.mx, f.my, w * 1.04], [lerp(f.mx, f.x, 0.5), lerp(f.my, f.y, 0.5), w * 0.9], [f.x, f.y, w * 0.68]], fill, { ...c, blunt: 1.25 }); }
    slab(g, PALM, fill, ink, { w: [1.3, 4], shade: sh, deep: back ? 5 : 8 });
    for (const f of J) if (f.u < 0.5 || back) tube(g, [[f.k[0] - f.dx * 13, f.k[1] - f.dy * 13, f.w * 0.5], [f.k[0] - f.dx * 4, f.k[1] - f.dy * 4, f.w * 0.92], [f.k[0] + f.dx * 7, f.k[1] + f.dy * 7, f.w * 0.94]], fill, { w: [0, 0], blunt: 0.2, step: 5 });       // a finger grows out of the hand, it is not stuck on
    if (o.prop) o.prop(g);
    for (let i = 3; i >= 0; i--) {
      const f = J[i], w = f.w; if (f.u >= 0.5 && !back) { tube(g, [[f.k[0] - f.dx * 9, f.k[1] - f.dy * 9, w], [f.mx, f.my, w * 1.06]], fill, c); tube(g, [[f.mx, f.my, w * 1.08], [f.x, f.y, w * 0.86]], fill, { ...c, round: 1 }); }
      const n = back ? (f.u < 0.5 ? 1 : 0) : smooth(0.55, 0.8, f.u), z = f.u > 0.5 ? -1 : 1; if (n > 0.05) nail(g, f.x - f.dx * z * w * 0.06, f.y - f.dy * z * w * 0.06, f.a + (z < 0 ? Math.PI : 0), w, skin, z < 0 ? claws * 0.25 : claws, n);
    }
    if (!back) thumb();
    if (o.knit) cuff(g, o.knit, ink, sh);
    g.restore();
  }
  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function resting(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0].concat(key);
      if (!near(on, k)) {
        const X = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.a * p + m.c * q + m.e)), Y = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.b * p + m.d * q + m.f)), l = Math.floor(Math.max(-30, Math.min(...X))), t = Math.floor(Math.max(-30, Math.min(...Y))), w = Math.ceil(Math.min(v.W * v.dpr + 30, Math.max(...X))) - l, d = Math.ceil(Math.min(v.H * v.dpr + 30, Math.max(...Y))) - t;
        if (w > 0 && d > 0 && (!cv || cv.width < w || cv.height < d) && !(cv && near(was, k))) { if (cv) BT.Ink.drop(cv); cv = BT.Ink.canvas(w + 2, d + 2); on = null; }
        if (!near(was, k) || g.canvas.width < 16 || !cv || cv.width < w || cv.height < d) { was = k; paint(g); return; }
        const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); q.setTransform(m.a, m.b, m.c, m.d, m.e - l, m.f - t); q.save(); paint(q); q.restore(); on = k; x = l; y = t; e = m.e; f = m.f;
      }
      was = k; g.save(); g.setTransform(1, 0, 0, 1, x + Math.round(m.e - e), y + Math.round(m.f - f)); g.drawImage(cv, 0, 0); g.restore();
    } };
    list.push(h); return h;
  }
  /* a hand that has hold of an edge: the knuckles are on this side of it, the last two joints of every finger go over it, 44 units at most. The edge is y 0 and
     the wrist on the left. o: s, side, a: the edge turned (0 a table, -1.57 the left side of a book), drum(i) 0..1 lifts finger i (0 is the little one), press 0..1 digs in,
     claws, knit, off 0..1 it lets go, top 1 the wrist is not on the left but behind the knuckles: the arm comes over the edge from the other side */
  const HILL = closed('-78,-13 -62,-24 -42,-31 -16,-35 10,-31 30,-20 38,-8 34,4 0,8 -40,8 -70,8 -80,2'), HF = [[-49, -17, -56, 1, -57, 20, -55, 32, 10.6], [-28, -23, -32, -1, -32, 25, -30, 40, 12.6], [-5, -25, -7, -2, -6, 27, -4, 44, 13.2], [18, -18, 20, 1, 20, 25, 17, 40, 12.8]], BAND = closed('-108,-21! -92,-25 -75,-22! -72,-8 -76,12! -92,15 -110,13! -113,-4'),
    HILL2 = closed('-62,-10 -52,-24 -38,-40 -27,-62 -23,-80! 13,-80! 17,-62 24,-42 38,-24 43,-6 36,7 -10,9 -52,8 -63,0'), BAND2 = closed('-29,-66! -8,-69 19,-66! 24,-82 26,-98! -4,-103 -36,-98! -34,-82');
  function hold(g, x, y, skin, o) {
    const { fill, ink } = skin, press = o.press || 0, claws = o.claws || 0, off = o.off || 0, flip = o.side || 1, a = o.a || 0, sh = Math.atan2(Math.sin(0.75), flip * Math.cos(0.75)) - a, c = { w: [1.2, 4], ink, shade: sh, step: 4 };
    const J = HF.map((f, i) => { const d = clamp(Math.max(o.drum ? o.drum(i) : 0, off * 1.5 - (3 - i) * 0.12)), b = Math.sin(d * Math.PI / 2), z = i - 1.5; return { i, d, w: f[8], a: [f[0], f[1]], b: [f[2], f[3] - 5 * b + press], m: [f[4] + z * 2 * b, f[5] - 14 * b - press], t: [f[6] + z * 5 * b, f[7] - 24 * b - press * 2.4] }; });
    const finger = (f, col, q, dx = 0, dy = 0) => tube(g, [[f.a[0] + dx, f.a[1] + dy, f.w * 0.98], [f.b[0] + dx, f.b[1] + dy, f.w * 1.08], [f.m[0] + dx, f.m[1] + dy, f.w * 0.9], [f.t[0] + dx, f.t[1] + dy, f.w * 0.68]], col, q);
    g.save(); g.translate(x, y); g.scale(flip * (o.s || 1), o.s || 1); if (a) g.rotate(a);
    if (off < 0.3 && !o.bare) { const lx = Math.cos(sh) * 9, ly = Math.abs(Math.sin(sh)) * 4; g.save(); g.beginPath(); g.rect(-140, 0, 260, 90); g.clip(); for (const f of J) finger(f, ink, { w: [0, 0], blunt: 1.25 }, lx * (1 + f.d), ly + f.d * 7); g.restore(); }      // the shadow a finger throws has the shape of the finger
    slab(g, o.top ? HILL2 : HILL, fill, ink, { w: [1.4, 4], shade: sh, deep: o.top ? 5 : 0 });
    for (const f of J) {
      const { w, m, t } = f; finger(f, fill, { ...c, blunt: 1.25, root: 26 });       // the line begins at the knuckle, out of nothing: a finger grows out of the hand
      nail(g, t[0], t[1] - 0.4, Math.atan2(t[1] - m[1], t[0] - m[0]) + Math.PI / 2, w * 0.98, skin, claws, 1);
    }
    if (o.knit) slab(g, o.top ? BAND2 : BAND, o.knit, ink, { w: [1.6, 4.4], shade: sh, deep: 5, inside: () => { for (let i = -2; i < 3; i++) line(g, o.top ? [[-5 + i * 7.6, -62, 1], [-5 + i * 8.6, -82, 3], [-5 + i * 10.4, -106, 1.4]] : [[-72, -5 + i * 6.6, 1], [-92, -5 + i * 7.6, 3], [-114, -4 + i * 7.4, 1.4]], ink); } });
    g.restore();
  }
  /* ================================================================ ROOM
     The corner of the library where the returns go to be judged. Black ink on paper, tilted, a crow at the glass.
     It is painted twice: once in ink, and once the way it looks when enough of your ink has got into it. */
  /* a painted picture remembers its shapes until the window changes: they can be worked out beforehand, and the second room costs next to nothing.
     Everything in a painting asks in the same order every time */
  let kept = {}, turn = 0, page0 = null; const keep = (make) => { const i = turn++; return page0.s[i] || (page0.s[i] = make()); };
  const remember = (name, v) => { page0 = kept[name]; if (!page0 || page0.r !== v.r || page0.b !== v.b) page0 = kept[name] = { r: v.r, b: v.b, s: [] }; turn = 0; };
  const DUTCH = 0.055;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); fn(); g.restore(); };
  const tilt = (str) => pts(str).map((q) => { const c = Math.cos(DUTCH), d = Math.sin(DUTCH), y = q.y + 180; return [q.x * c - y * d, q.x * d + y * c - 180]; });
  const BOOKS = [[C.hot, C.pale], [C.pale, INK], [C.deep, C.accent], [INK, C.hot], [C.accent, INK], [C.hot, C.accent], [C.deep, C.pale], [INK, C.accent]];        // cloth, and what is stamped on it
  /* Two inks thinned with water. DIM is what stands in the dark behind something else in here, FAR is what stands outside, in the evening. Both are still black to whoever prints this in one colour */
  const DIM = '#352e29', FAR = '#6a6055', STORM = '#4a4139';

  /* a brush line that lies outside this window altogether is not worth an ink stroke */
  const inView = (v) => (q) => { const a = q.split(' ').map((k) => k.split(',').map(parseFloat)); return a.some((k) => k[0] - (k[2] || 0) < v.r + 26) && a.some((k) => k[0] + (k[2] || 0) > -v.r - 26); };
  /* one row of spines standing on y, everything between x0 and x1. The window is on their right: that is the side that catches the light, the other one is black, and the further from the window the more of them are black altogether. Behind them, as dark as it gets, stands a second row */
  function shelf(g, x0, x1, y, h, sd, tint) {
    const Q = rnd(sd); let x = x1, was = -1;
    for (let u = x1 - Q.range(0, 14); u > x0;) { const w = Q.range(12, 24), k = h * Q.range(0.9, 1.06); u -= w + Q.range(1, 16); g.fillStyle = DIM; g.fillRect(u, y - k, w, k); g.fillStyle = INK; g.fillRect(u, y - k + 7, w, 3); }
    while (x > x0) {
      const w = Q.range(14, 29), k = h * Q.range(0.58, 0.94), lean = Q() < 0.2 ? Q.range(0.08, 0.22) : 0, black = Q() < 0.4 + 0.3 * clamp((x1 - x) / 190); let c = Q() * BOOKS.length | 0; if (c === was) c = (c + 3) % BOOKS.length; was = c; x -= w + 1.5 + lean * k * 0.6; const [cloth, gilt] = tint ? BOOKS[c] : black ? [INK, PAPER] : [PAPER, INK];
      at(g, x, y, lean, 1, () => {
        keep(() => form(`0,${-k}! ${w * 0.5},${-k - 1.6} ${w},${-k + 1}! ${w},0! 0,0!`, { w: [1, 2.4], rough: 0.7 })).draw(g, cloth, cloth === INK ? DIM : INK);
        g.fillStyle = INK; if (cloth !== INK) g.fillRect(0, -k + 1, w * 0.3, k - 1); else { g.fillStyle = gilt; g.fillRect(w - 2.4, -k + 3, 2.4, k - 5); g.fillRect(w * 0.35, -k + 0.6, w * 0.62, 1.8); }
        g.fillStyle = gilt; const m = Q() * 3 | 0, a = w * 0.36, b = w * 0.5; if (m === 0) { g.fillRect(a, -k * 0.86, b, 3); g.fillRect(a, -k * 0.78, b, 2); g.fillRect(a, -k * 0.16, b, 3); } else if (m === 1) { dot(g, w * 0.62, -k * 0.7, w * 0.19, w * 0.19, gilt); g.fillRect(a, -k * 0.14, b, 2.4); } else for (let i = 0; i < 3; i++) g.fillRect(a + 1, -k * 0.7 + i * 8, b * 0.7, 4);
      });
    }
  }
  const PANE = '-170,-6! -170,-470! 130,-470! 200,-414 250,-336 290,-246 314,-150 322,-60 322,-6!';           // a pointed one, in a wall as black as the hair before it
  const SKY = tilt('-152,-12 -152,-470 130,-470 200,-414 250,-336 290,-246 314,-150 322,-60 322,-18');
  const ROWS = [[-324, 62, 'SAD', -206], [-250, 62, 'SADDER', -210], [-175, 63, 'HORSES', -212], [-100, 63, '', 0], [-26, 62, '', 0], [-398, 62, '', 0]], CAT = -258;             // alphabetical by mood. The names are where her hair does not cover them
  const sunk = () => { const v = Stage.view; return v.side ? 0 : Math.round(Math.max(0, v.t + 24 / v.s + 350)); };             // upright, what she does is written over the top of the room (src/ui/hud.js). SAD is no good to anybody behind it: all the shelves hang lower there
  function paintRoom(g, v, tint) {
    const seen = inView(v), sky = tint ? C.accent : PAPER, paper = tint ? C.pale : PAPER, ink = (qs, o, color) => { for (const q of qs.filter(seen)) { const b = keep(() => brush(q, o)); if (color !== null) b.fill(g, color || INK); } }; remember('room', v); seed(121000); g.fillStyle = INK; g.fillRect(-500, -520, 1000, tint ? 530 : 1500);       // below the desk nothing changes, and nobody pays for pixels that are the same
    tilted(g, () => {
      // the window. it is always a dark and stormy third period out there
      const w = keep(() => blot(PANE, { rough: 2.2, step: 7 })); w.fill(g, sky); g.save(); w.clip(g);
      ink(['-140,-206,2 60,-214,10 200,-204,15 360,-216,26', '-140,-84,8 120,-66,20 440,-92,30'], { rough: 3, step: 8 }, tint ? C.hot : null);       // and now one can see how stormy
      // far away: a hill, and a school with the light on
      const far = tint ? '#7d1230' : FAR; keep(() => blot('-170,0! -170,-40 40,-34 150,-52 236,-66 330,-52! 330,0!', { rough: 1.6 })).fill(g, far);
      keep(() => blot('238,-50! 240,-132! 233,-130! 236,-140! 257,-196! 260,-212! 263,-196! 284,-138! 287,-128! 280,-130! 282,-50!', { rough: 0.9 })).fill(g, far); dot(g, 260, -122, 9.5, 9.5, sky); ink(['260,-122,1.4 260,-129,1.8', '260,-122,1.4 265,-119,1.8'], { rough: 0.2 }, INK);
      // the storm hangs into the picture, and it comes down in rags
      const storm = tint ? '#7d1230' : STORM; keep(() => blot('-180,-500! 420,-500! 420,-246 356,-258 322,-246 290,-280 262,-268 232,-300 204,-288 180,-308 150,-292 122,-304 84,-284 40,-300 -20,-280 -80,-296 -180,-276!', { rough: 2.6 })).fill(g, storm);
      keep(() => feather('420,-250 340,-256 290,-276 232,-296 180,-304 120,-300 60,-290 -20,-284 -170,-280', { n: 52, len: [10, 46], w: 9, dir: 1.95, flat: 1 })).fill(g, storm);
      ink(['300,-230,1 236,-240,7 150,-248,2', '60,-262,1 130,-256,7 200,-262,2', '-40,-250,1 30,-242,8 90,-250,1'], { rough: 2, dry: 0.5 }, storm);
      keep(() => hatch('-180,-500! 420,-500! 420,-300! 260,-340! 120,-350! -20,-330! -180,-340!', { a: -0.28, s: 7, w: 5, fray: 40, bow: 3 })).fill(g, INK);
      // a tree with bad news
      ink(['326,-20,66 300,-110,44 304,-210,32 282,-310,24 268,-420,15', '302,-170,24 276,-226,17 240,-262,12 196,-272,8 160,-296,5 118,-292,1.4', '246,-258,12 222,-304,8 214,-350,5 190,-400,2', '292,-262,16 262,-322,11 262,-380,6 244,-440,3', '200,-272,8 176,-318,5 138,-338,1.4', '214,-330,6 180,-356,1.6', '304,-122,16 276,-146,9 250,-146,4 232,-156,1', '226,-266,6 206,-250,3.4 188,-250,1', '298,-210,10 330,-250,7 380,-262,3'], { rough: 1.6 });
      // somebody lies here, and somebody here
      keep(() => merge(blot('228,0! 229,-34 240,-46 252,-34 253,0!', { rough: 0.8 }), blot('270,2! 266,-44 281,-58 297,-46 296,2!', { rough: 0.8 }), blot('206,0! 208,-26! 198,-27! 198,-35! 209,-35! 210,-48! 218,-47! 217,-34! 227,-33! 227,-25! 217,-25! 217,0!', { rough: 0.6 }))).fill(g, INK);
      keep(() => blot('-180,10! -180,-18 60,-14 180,-20 250,-10 340,-22! 340,10!', { rough: 2 })).fill(g, INK);
      g.restore();
      keep(() => feather('130,-470 200,-414 250,-336 290,-246 314,-150 322,-60 322,-10', { n: 34, len: [8, 30], w: 9, dir: Math.PI - 0.1, flat: 1 })).fill(g, INK);
      ink(['118,-480,13 122,-240,11 116,0,14', '-160,-300,14 120,-292,12 430,-304,15', '-160,-163,15 130,-157,13 430,-165,16', '-160,-76,10 130,-70,9 430,-78,10']);
      // the wall it is in: big stones, a curtain that nobody draws
      if (v.r > 250) { ink(['214,-426,1 262,-450,3 300,-456,1', '262,-344,1 300,-356,3 420,-352,1', '302,-250,1 336,-256,3 430,-250,1', '326,-150,1 360,-152,3 430,-148,1', '346,-352,1 342,-300,3 346,-256,1', '372,-250,1 376,-200,3 370,-152,1'], { rough: 1.4 }, DIM);
        ink(['352,-470,3 346,-300,5 362,-160,4 350,0,2', '374,-470,2 372,-280,6 384,-140,3 378,0,2', '396,-470,3 392,-300,4 400,-150,5 396,0,3'], { rough: 1.4, dry: 0.3 }, tint ? C.hot : PAPER); }
      // the bookcase. it is dark in there, and somebody lives in it
      const end = Math.max(-420, -v.r - 34);      // no book is bound that nobody can see
      g.save(); g.beginPath(); g.rect(-520, -480, 362, 560); g.clip(); g.fillStyle = INK; g.fillRect(-520, -480, 362, 560);
      const dy = sunk(); g.translate(0, dy); ROWS.forEach(([y, h], i) => {
        if (y + dy < v.t - 20 || y - h + dy > 4) return;
        shelf(g, end, i === 2 ? CAT : -168, y, h, 11 + i * 7, tint); ink([`-430,${y + 8},17 -300,${y + 10},14 -156,${y + 8},17`], { rough: 1 }); ink([`-430,${y + 2},1.6 -300,${y + 3},2.4 -160,${y + 1},3.4`], { rough: 0.6 }, paper);
      });
      ROWS.forEach(([y, h, name, x0], i) => { if (!name) return; const f = v.r > 250 ? 19 : v.l > -232 ? 13.5 : 15; g.font = `${f}px Thick`; const z = g.measureText(name).width / 2 + 5; for (const x of [Math.max(x0, v.l + 5 + z), x0 - 132]) if (x + z > end) at(g, x, y + 9, -0.05 + 0.04 * hash(i + x), 1, () => { keep(() => form(`${-z},${-f * 0.68}! ${z},${-f * 0.68}! ${z},${f * 0.68}! ${-z},${f * 0.68}!`, { w: [1.6, 4], rough: 0.6 })).draw(g, paper, INK); say(g, name, 0, 1, f, 0, INK, 'Thick'); }); });
      ink(['-250,-182,1 -252,-204,2.6 -240,-222,2.4 -238,-238,1', '-237,-238,1 -228,-226,2.6 -214,-227,2.4 -202,-240,1', '-202,-240,1 -198,-222,4 -190,-204,4.4 -186,-180,2'], { rough: 0.6 }, paper);       // the light finds the edge of something in the gap between two books
      g.translate(0, -dy);
      ink(['-163,-480,3 -161,-240,4.4 -163,0,3'], { rough: 1 }, paper); g.restore();
    });
    // the desk
    seed(121400); g.fillStyle = INK; g.fillRect(-500, 2, 1000, tint ? 8 : v.b + 20);
    keep(() => brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 })).fill(g, tint ? C.accent : PAPER);
  }

  /* ---- the colour. The whole fight is ink on paper: only the evening comes up behind the glass (dusk). Then the last blow opens her, and everything she is made of comes at once: one wave from where she was hit, in less than half a second.
     k is 0 or 6, u 0..1 how far the wave has got. The other room is painted as soon as the evening begins, long before anybody needs it */
  const BURST = 0.5;
  function wetness(t, s) {
    const w = P.wet, f = s.flood || 0, d = t - w.t, want = f >= BURST ? 6 : 0; w.t = t; if (f > 0.03 && L.tint.dirty) L.tint.paint();
    if (!(d >= 0 && d < 0.4) || (d === 0 && want !== w.want) || want < w.k || s.calm) { w.want = want; w.k = L.tint.dirty && f < 1 ? 0 : want; w.u = 0; return w; } w.want = want;              // a jump in time, or a new day: there is nothing to watch, unless the other room is still being painted. All of it at once is the raven gone home, and that does not wait (somebody may have tapped it away)
    if (w.u > 0) { w.u += d / 0.42; if (w.u >= 1) { w.k = want; w.u = 0; } } else if (w.k < want && !L.tint.dirty) w.u = 0.001; return w;
  }
  /* what is wet already, and the edge of what is getting wet. edge: draw that too, once in a frame */
  function flooded(g, t, s, fn, edge) {
    if (g.canvas.width < 16) { fn(P.tone(0), 0); if (s.mood === 'hurt' || (s.flood || 0) >= 1) fn(P.tone(6), 6); return; }         // somebody only wants to know what will be needed: with the first blow, all of it, and when the raven has gone home as well: she comes back in colour
    const w = wetness(t, s); fn(P.tone(w.k), w.k); if (w.u <= 0) return;
    const r = lerp(40, 700, 1 - Math.pow(1 - w.u, 1.5)), n = 40, lobe = (i) => { const j = i % n; return 1 + 0.09 * hash(j * 7) + 0.16 * Math.pow(Math.abs(hash(j * 13)), 3); }, ring = (k, z) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * lobe(i) * k + z * (0.35 + 0.65 * Math.abs(hash(i * 5))); P.push([-20 + Math.cos(a) * q, -170 + Math.sin(a) * q * 0.86]); } g.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2); for (let i = 0; i < n; i++) { const b = P[(i + 1) % n]; g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + b[0]) / 2, (P[i][1] + b[1]) / 2); } g.closePath(); };
    g.save(); g.beginPath(); ring(1, 0); g.clip(); fn(P.tone(6), 6); g.restore();
    if (edge) for (const [q, z, c] of [[1, 44, C.hot], [0.96, 26, C.accent]]) { const y = z * (1 - w.u) + 4; g.fillStyle = c; g.beginPath(); ring(q, y); ring(q * 0.985, -y * 0.5); g.fill('evenodd'); for (let i = 0; i < 7; i++) { const a = hash(i * 17 + z) * Math.PI, l = r * (1.14 + 0.24 * Math.abs(hash(i * 5 + z))); dot(g, -20 + Math.cos(a) * l, -170 + Math.sin(a) * l * 0.86, 12 * (1 - w.u) + 2, 7 * (1 - w.u) + 2, c, a); } }
  }
  /* one crow, sitting. local 0,0 is where its feet are, about 80 high, facing right. used at the window and all over your page
     look -1..1, peck 0..1 leans down and in, wings 0..1 open, c {ink, eye, rim} */
  function buildCrow() {
    seed(121600); M = { dusk: blot('-200,20! -200,-214 -150,-232! -60,-222 -90,-212! 40,-206 130,-230! 180,-238 240,-224! 200,-214! 300,-222 440,-246! 440,20!', { rough: 3 }),
      body: form('-40,-14! -66,6! -58,-10 -38,-36 -20,-58 2,-66 20,-58 26,-38 18,-18 2,-8 -16,-8', { w: [2.4, 3], rough: 0.7 }), wing: blot('-44,-14! -56,-2! -34,-34 -12,-52 6,-46 0,-26 -18,-14', { rough: 0.6 }), wingLn: all(['-52,-6,.6 -32,-24,3.4 -2,-42,.8', '-42,-10,.6 -22,-22,3 0,-32,.8', '-30,-12,.5 -14,-18,2.2 0,-23,.6'], brush, { rough: 0.3 }),
      head: form('-18,8 -21,-8 -10,-22 8,-24 18,-15! 34,-14 48,-3! 30,-1 17,4 10,16 -4,20', { w: [2.4, 3], rough: 0.6 }), shout: form('-18,8 -21,-8 -10,-22 8,-24 17,-17! 34,-23 52,-19! 34,-11 18,-3! 30,4 42,14! 26,13 14,10 8,17 -4,20', { w: [2.4, 3], rough: 0.6 }), hackle: blot('-16,14! -12,25! -4,17! 2,28! 8,16! 14,20! 10,2', { rough: 0.4 }), open: [blot('-10,0! -50,-22 -96,-22! -76,-6! -92,4! -68,8! -78,22! -52,18! -54,32! -32,22! -10,20!', { rough: 0.8 }), blot('10,0! 50,-22 96,-22! 76,-6! 92,4! 68,8! 78,22! 52,18! 54,32! 32,22! 10,20!', { rough: 0.8 })],
    };
  }
  function crow(g, t, o, c) {
    const pk = o.peck || 0, w = o.wings || 0;
    for (const d of [-1, 1]) line(g, [[d * 6 - 4, -14, 3.4], [d * 7 - 2, -5, 2.6], [d * 9, 0, 3], [d * 9 + 9, 2, 1]], c.ink);
    if (w > 0.02) at(g, -4, -44, 0, 1, () => { M.open.forEach((q, i) => at(g, 0, 0, (i ? -1 : 1) * lerp(0.9, o.beat || 0, w), lerp(0.4, 1, w), () => q.fill(g, c.ink))); });
    at(g, 0, -10, pk * 0.34, 1, () => { g.translate(0, 10); M.body.draw(g, c.ink, c.rim || c.ink); if (w < 0.5) { M.wing.fill(g, c.ink); M.wingLn.fill(g, c.sheen || c.rim); } });
    at(g, 14 + pk * 16, -66 + pk * 18, pk * 0.8 + (o.tilt || 0), 1, () => {
      M.hackle.fill(g, c.ink); if (o.caw) { M.shout.draw(g, c.ink, c.rim || c.ink); if (c.gape) { g.fillStyle = c.gape; g.beginPath(); g.moveTo(15, -5); g.lineTo(37, -15); g.quadraticCurveTo(28, -4, 31, 7); g.closePath(); g.fill(); } } else M.head.draw(g, c.ink, c.rim || c.ink); M.hackle.fill(g, c.ink);
      const e = o.shut ? 0 : 1; if (e) { dot(g, 3, -8, 7.4, 7.4, c.eye); dot(g, 3 + (o.look || 0) * 3, -7.6 + (o.down || 0) * 3, 3.2, 3.2, c.ink); if (o.cross) { g.fillStyle = c.ink; g.beginPath(); g.moveTo(-7, -18); g.lineTo(13, -9); g.lineTo(13, -20); g.fill(); } } else line(g, [[-4, -8, 1], [3, -5, 2.6], [10, -8, 1]], c.eye);
    });
  }
  function buildRoom() { buildCrow(); L.room = Stage.layer((g, v) => paintRoom(g, v, false)); L.tint = Stage.layer((g, v) => paintRoom(g, v, true)); L.dusk = Stage.crisp((g) => { lay(g, L.room); dusk(g, (L.dusk.step || 0) / 20); }); }
  /* what the crow at the window makes of it. It raps three times, waits, looks at you, and raps again. When a hand goes up in there it would rather be somewhere else: half behind the edge of the window, or quite gone, but never only the tip of a beak */
  const SCARED = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, crossed: 1 };
  function atWindow(g, t, s, p, K) {
    const w = P.crow, d = t - w.t, want = SCARED[s.mood] && !s.morph ? 1 : 0, [what, u] = P.pose.at; w.t = t; w.k = d > 0 && d < 0.4 || (d === 0 && w.want === want) ? clamp(w.k + Math.sign(want - w.k) * d / (want ? 0.34 : 0.62), Math.min(w.k, want), Math.max(w.k, want)) : want; w.want = want;
    const k = w.k, fly = k > 0.001 && k < 0.999, c = t % 5.2, knock = what === 'knock', c2 = knock ? u : c, rap = !fly && c2 < 1.1 && what !== 'lean' ? Math.pow(Math.abs(Math.sin(c2 / 1.1 * Math.PI * 3)), 3) : 0, stare = what === 'lean' || (knock ? u > 2.05 : c > 2.6 && c < 4.6), nerve = clamp(s.load || 0), dread = s.mood === 'dread', e = smooth(0, 1, k), x = 184 + (F.within(344, 0) > 20 ? 200 : 160) * e + 26 * nerve, y = -163 - Math.sin(k * Math.PI) * 74, turned = want && fly ? 1 : -1;
    g.save(); g.translate(x, y); g.rotate(fly ? turned * 0.3 * Math.cos(k * Math.PI) : 0); g.scale(1.18 * turned, 1.18);
    crow(g, t, { peck: dread ? 0.5 : rap * 0.55, wings: fly ? 1 : dread ? 0.12 : 0, beat: Math.sin(t * 34) * 0.8, caw: fly || (dread && Math.sin(t * 22) > -0.4) || (s.mood === 'smug' && Math.sin(t * 9) > 0.5), tilt: stare ? -0.36 : s.mood === 'think' ? 0.24 : 0, look: stare ? -0.6 : 0.9, down: nerve > 0.4 ? 0.9 : stare ? 0.6 : 0, shut: dread || (c > 4.7 && c < 4.86) }, K.bird); g.restore();
    if (rap > 0.8 && x < 360) for (let i = 0; i < 3; i++) { const a = Math.PI + (i - 1) * 0.6, X = x - 68, Y = y - 64; line(g, [[X + Math.cos(a) * 12, Y + Math.sin(a) * 12, 0.8], [X + Math.cos(a) * 20, Y + Math.sin(a) * 20, 3.6], [X + Math.cos(a) * 30, Y + Math.sin(a) * 30, 0.6]], INK); }
    if (fly) for (let i = 0; i < 2; i++) { const q = clamp(k * 1.2 - i * 0.2), a = 0.6 + q * 3 + i; if (want && q > 0.02 && q < 1) plume(g, 206 + i * 26 + Math.sin(q * 7) * 9, -190 + q * 130 + i * 20, a, 0.5, INK); }
  }
  /* The one colour that comes before the end: evening. It climbs up the window while they have less and less left (flood 0 .. 0.3), behind everything that stands out there, for it only dyes what is light */
  function dusk(g, a) {
    const k = smooth(0.02, 0.3, a); if (k <= 0) return; g.save(); g.beginPath(); SKY.forEach((c, i) => (i ? g.lineTo(c[0], c[1]) : g.moveTo(c[0], c[1]))); g.clip(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5 + 0.4 * k; at(g, 0, 150 * (1 - k), 0, 1, () => M.dusk.fill(g, C.accent)); g.restore();
  }
  /* That colour is laid into a copy of the room, in six steps: the room itself is painted once for every size, and the copy once for every step. Until a step is ready (and it is never waited for) the colour is laid on by hand */
  function evening(g, f) {
    const l = L.dusk, n = Math.round(clamp(f / 0.3) * 6); if (!n) return lay(g, L.room); if (n !== l.step && !l.asked) { l.step = n; l.key = ''; }
    if (l.key && l.step === n) return lay(g, l); lay(g, L.room); dusk(g, f); if (g.canvas.width > 16) l.paint();
  }
  /* Somebody is asleep between SADDER and HORSES. One eye opens now and then, both do when something hits the desk, and the tail has a life of its own */
  function cat(g, t, s, K) {
    const wide = s.hurt > 0.05 || SCARED[s.mood] ? 1 : 0, c = t % 9.4, peek = c > 5.2 && c < 8 ? 1 : 0, n = s.load > 0.4 ? 1 : 0, lx = clamp((s.look ? s.look.x : 0) / 160, -1, 1) * 2.4 + 1;
    for (const [x, o] of [[-230, Math.max(wide, n, peek)], [-208, Math.max(wide, n)]]) { if (o && !(t % 4.1 < 0.1)) { dot(g, x, -208, 7.6, wide ? 7.6 : 5.6, K.cat); dot(g, x + lx, -208, wide ? 3.6 : 1.9, wide ? 6.4 : 5.2, INK); } else line(g, [[x - 7, -209, 0.8], [x, -205, 3], [x + 7, -209, 0.8]], K.cat); }
    const w = Math.sin(t * 1.7) * 5 + Math.sin(t * 3.1) * 2; line(g, [[-246, -180, 9], [-258, -172, 9], [-262 + w * 0.3, -150, 8], [-258 + w, -130, 7], [-250 + w * 1.6, -120, 3]], INK);
  }
  function classroom(g, t, s) {
    const p = P.pose(s, t); flooded(g, t, s, (K, k) => {
      if (k > 5) { lay(g, L.room); if (!L.tint.dirty || g.canvas.width < 16 || (s.flood || 0) >= 1) lay(g, L.tint); } else evening(g, s.flood || 0);
      tilted(g, () => {
        g.translate(0, sunk()); cat(g, t, s, K); g.translate(0, -sunk()); atWindow(g, t, s, p, K); g.fillStyle = INK; g.beginPath();                               // rain, slanting, on the far side of the glass
        for (let i = 0; i < 46; i++) { const speed = 640 + 200 * hash(i * 13), l = 22 + 12 * hash(i * 5), y = ((t * speed + i * 137) % 440) - 450, x = 140 + hash(i * 71) * 230 - (y + 200) * 0.3; if (x < 60 || x > 300 || y > -16 || y < -290) continue; g.moveTo(x, y); g.lineTo(x + l * 0.3 + 1.6, y - l); g.lineTo(x + 1.6, y + 1); }
        g.fill();
      });
    });
  }

  /* ================================================================ PAIGE
     Head space: 0,0 is between her eyes; the head hangs at scene -34,-200. You only ever get the left one.
       x y turn size        the head                      open [seen, unseen]   the eye you see, and the one behind the fringe
       sq slant iris        see BT.Figure.eye             brow [up, slant]      lead [x, y, weight] looks somewhere else    cross 0..1 at her own nose
       mouth                see BT.Figure.mouth           hide   0 collar under her chin .. 1 she has gone inside it         lens [apart, tilt, slipped]
       hand [x, y] wrist    fingers, back, elbow          quill  1 in her hand, else it is in her hair. pen [where the feather points, how far up she holds it]       over 1 the arm crosses the page, -1 it is behind the book. front 1 all of the arm is before the book
       clasp 1              the hand is round the edge of the book    two 0..1 the hand from the page comes up as well: hand2, elbow2       leaf 0..1 a page is being turned
       book [x, y, turn]    big, flip 0 the cover .. 1 she shows you the picture, end 0..1 she has skipped to the last page                    fly 0..1 hair lifts like wings
       bare 0..1 the fringe is off, both eyes are out, and so are the braces      lean 0..1 she has noticed you      tear 0..1, sweat 0..1     grip drum sink gloom shoulders: as for any student */
  const PEN = { curl: [0.34, 0.62, 0.92, 1], spread: 0, thumb: 0.16, tuck: 0.4, lean: 0.06 }, FLAT = { curl: [0.06, 0.04, 0.06, 0.12], spread: 0.5, thumb: -0.7, tuck: 0.2, lean: 0 }, POINT = { curl: [0, 0.95, 1, 1], spread: 0, thumb: 0.5, tuck: 0.5, lean: 0 };
  const HAIRPIN = [116, -196];                                          // where her quill is when it is not in her hand
  /* her book stands on the desk by itself, whatever her hand is doing, and does not come and go with her moods. When something hits the desk it hops, once or twice, and stands again. k: how high */
  const jolt = (mt, k) => { const u = Math.max(0, mt), q = Stage.calm ? 0 : k * Math.exp(-u * 6); return [136, -66 - 34 * q * Math.abs(Math.sin(u * 13)), 0.04 + 0.11 * q * Math.sin(u * 13)]; };
  /* it stands, or it is a hand's breadth up and she holds it: four fingers from below on the cover, the thumb on the side she reads */
  const STANDS = [136, -66, 0.04], HELD = [136, -90, 0.03];
  const KID = {
    rest: {
      x: 0, y: 0, turn: -0.05, size: 1, open: [0.5, 0], sq: 0.14, slant: 0.02, iris: 1, wink: 0, brow: [0, -0.05], lead: [0, 0, 0], cross: 0, hide: 0, fly: 0, gloom: 0, lens: [0, 0, 0],
      mouth: { w: 22, l: 2, r: -5, top: 2, open: 0.5, skew: 0.4, tooth: 0, low: 0, grit: 0, tongue: 0, lip: 6 },
      hand: [92, 26], wrist: -0.1, fingers: FLAT, back: 1, clasp: 0, elbow: [176, 110], quill: 0, pen: [0.6, 0], over: 0, front: 0, two: 0, hand2: [-120, 40], elbow2: [-190, 80],
      book: HELD, big: 1, flip: 0, leaf: 0, grip: 0, drum: 1, sink: 0, shoulders: 0, bare: 0, lean: 0, end: 0, tear: 0, sweat: 0,
    },
    idle: (mt, t) => ({ x: noise1(t * 0.23, 41) * 7, turn: -0.05 + noise1(t * 0.19, 42) * 0.035, brow: [noise1(t * 0.31, 43) * 2, -0.05], hand: [92 + noise1(t * 0.23, 41) * 4, 26], book: [136 + noise1(t * 0.23, 41) * 4, -90, 0.03 + noise1(t * 0.27, 44) * 0.02] }),
    // ---- what she does when nobody does anything. See DAY
    /* she has stopped reading. she is looking at you. so is the other one */
    lean: (mt, t) => ({ x: 2, y: 8, turn: 0, size: 1.09, lean: 1, open: [1, 1.1], sq: 0, brow: [4, -0.05], lead: [0, 0.24, 1], iris: 0.9, mouth: { w: 34, l: -7, r: -14 }, drum: 0 }),
    /* three lines, and then the next page */
    read: (mt, t) => { const i = Math.floor(mt / 0.24), k = i % 4, turn = track(mt, [[2.06, 0], [2.5, 0.5], [2.84, 1]]); return {
      x: 5, y: 3, turn: 0.05, open: [0.4, 0], sq: 0.1, lead: [0.38 + k * 0.17, 0.46 + Math.floor(i / 4) * 0.12, 0.95], brow: [mt > 1.3 && mt < 2.2 ? 10 : -2, -0.02], mouth: { w: 17, l: 1, r: mt > 1.3 ? -6 : 0, top: 1, open: mt < 1.2 ? 0.8 + 1.4 * Math.max(0, Math.sin(mt * 19)) : 0.5, skew: 0.5, lip: 6 },
      hand: track(mt, [[1.72, [92, 26]], [2.02, [62, -66]], [2.24, [150, -106]], [2.62, [226, -58]], [3.1, [92, 26]]]), book: track(mt, [[1.66, HELD], [1.8, STANDS], [2.95, STANDS], [3.14, HELD]]), wrist: track(mt, [[1.72, -0.1], [2.02, 0], [2.24, 0.16], [2.62, 0.34], [3.1, -0.1]]), back: 1, fingers: mt > 1.9 && mt < 2.7 ? { curl: [0.1, 0.16, 0.42, 0.48], spread: 0.3, thumb: -0.3, tuck: 0.4, lean: 0 } : FLAT, elbow: track(mt, [[1.75, [176, 110]], [2.4, [214, 20]], [3.1, [176, 110]]]), leaf: turn >= 1 ? 0 : turn, drum: 0,
    }; },
    /* they slide. she knows they slide */
    specs: (mt, t) => { const push = smooth(0.72, 0.8, mt), k = smooth(0.34, 0.66, mt) * (1 - smooth(1.05, 1.3, mt)); return {
      y: 2 - 7 * push * (1 - smooth(0.9, 1.2, mt)), turn: 0.02, lens: [0, 0.05 * (1 - push), 11 * smooth(0.05, 0.4, mt) * (1 - push)], lead: [0, 0.6, 0.8 * (1 - push)], open: [0.62, 0], brow: [push ? 6 : 1, -0.05], mouth: { w: 16, l: 1, r: 0, top: 1, open: 0.5 },
      book: F.mix(HELD, STANDS, smooth(0.28, 0.42, mt) * (1 - smooth(1.2, 1.34, mt))), hand: [lerp(92, 23, k), lerp(26, -71, k)], wrist: lerp(-0.1, -0.72, k), back: 1, fingers: k > 0.4 ? POINT : FLAT, elbow: [lerp(176, 184, k), lerp(110, 40, k)], drum: 0,
    }; },
    /* she has thought of something. it is about you, and it wants two lines under it */
    note: (mt, t) => { const w = mt > 0.55 && mt < 2 ? 1 : 0, u = track(mt, [[2.3, 0], [2.5, 1, true], [2.62, 0], [2.86, 1.1, true], [3.2, 1.1]]), x = 116 + (w ? ((mt - 0.55) % 0.7) * 46 : 0) + u * 34; return {
      x: 4, y: 4, turn: 0.06, open: [0.5, 0], sq: 0.2, slant: 0.14, lead: [0.62, 0.5, 0.95], brow: [mt > 2.2 ? -4 : 6, mt > 2.2 ? 0.2 : -0.1], mouth: { w: 20, l: 1, r: mt > 2.2 ? -11 : -4, top: 2, open: 0.6, skew: 0.6, lip: 6 },
      hand: [x + 31 + (w ? Math.sin(mt * 31) * 2.5 : 0), -35 + (w ? Math.cos(mt * 24) * 3 : 0)], wrist: 0.06 + (w ? Math.sin(mt * 29) * 0.1 : u * 0.24 - 0.05), back: 0, fingers: PEN, elbow: [214, 60], quill: 1, pen: [0.2 + (w ? Math.sin(mt * 29) * 0.14 : u * 0.3 - 0.05), 0], over: -1, book: [138, -66 + (w ? Math.sin(mt * 31) * 0.6 : 0), 0.05], drum: 0,
    }; },
    /* a strand in the way. pff. it lives there */
    puff: (mt, t) => { const k = smooth(0.42, 0.5, mt) * (1 - smooth(0.62, 0.9, mt)); return {
      y: -2 - 3 * k, turn: -0.02, lead: [0.4, -0.95, mt < 0.9 ? 0.95 : 0], open: [0.9, mt > 0.46 && mt < 0.86 ? 1.1 : 0], sq: 0, brow: [14, -0.1], bare: 0.5 * k, fly: 0.2 * k, mouth: { w: lerp(17, 9, smooth(0.1, 0.3, mt) * (1 - smooth(0.8, 1.1, mt))), l: 3, r: 2, top: lerp(1, -4, smooth(0.1, 0.4, mt)), open: 9 * smooth(0.38, 0.44, mt) * (1 - smooth(0.66, 0.8, mt)), skew: 0, lip: 7 }, drum: 0,
    }; },
    /* the best seat in the house is behind the book. she reads you over the top of it */
    cover: (mt, t) => ({
      x: 6, y: -6, turn: 0, open: [mt > 1.7 ? 0.5 : 1, 0], sq: mt > 1.7 ? 0.5 : 0, slant: mt > 1.7 ? 0.2 : 0, lead: [mt < 0.9 ? -0.9 : 0.9, 0, mt < 1.6 ? 0.95 : 0], brow: [mt > 1.7 ? 2 : 14, 0], mouth: { w: 20, l: -4, r: -8, open: 1 }, two: 1, hand2: [-122, -44], elbow2: [-196, 34],
      hand: [92, -44], wrist: 0, clasp: 1, elbow: [190, 38], book: [-15, -80, 0.01], big: 1.3, drum: 0,
    }),
    /* it knocks, she knocks. neither of them looks up. then both of them do */
    knock: (mt, t) => ({ turn: -0.03, lead: [mt < 1.9 ? 0.75 : 0, mt < 1.9 ? 0.5 : 0, mt < 1.9 ? 0.9 : 0], open: [mt < 1.9 ? 0.42 : 0.8, 0], brow: [mt > 1.9 ? 12 : 0, -0.1], mouth: { w: 18, l: 1, r: mt > 1.9 ? -7 : 0, top: 1, open: 0.5 }, drum: mt > 1.02 && mt < 1.8 ? -1 : 0 }),

    // ---- what you do to her
    /* she turns the book round, so you can see the illustration, and shakes with it, silently */
    smug: (mt, t) => { const h = mt > 0.34 && mt < 1.25 ? Math.abs(Math.sin((mt - 0.34) * 10.4)) : 0, tap = mt > 0.5 && mt < 1 ? Math.abs(Math.sin((mt - 0.5) * 12.6)) : 0; return {
      x: -8, y: -5 - h * 4, turn: -0.13 - Math.sin(t * 1.1) * 0.015, open: [0.44, 0], sq: 0.46, slant: -0.02, brow: [12 + h * 2, -0.18], shoulders: -h * 6, mouth: { w: 28, l: -5, r: -13, top: 3, open: 6 + h * 5, skew: 0.3, tooth: 7 },
      hand: [112 + tap * 5, -10 - tap * 5], wrist: 0.7, back: 0, fingers: POINT, elbow: [70, 112], book: [140, -98 - h * 3, -0.1 + Math.sin(t * 1.3) * 0.012], big: 1.08, flip: 1, two: 1, hand2: [44, -72 - h * 3], elbow2: [-150, 60], drum: 0,
    }; },
    /* tickling her own lip with the feather, looking for a crueller word */
    think: (mt, t) => { const k = Math.sin(t * 6.2), idea = mt > 2.4 && mt % 4 < 0.9; return {
      x: 4, y: 1, turn: 0.1, open: [idea ? 1 : 0.6, 0], sq: 0.05, slant: 0.1, lead: idea ? [0.2, 0.9, 0.9] : [-0.55, -0.95, 0.95], brow: [idea ? 18 : 12, -0.12], mouth: { w: 13 + k * 1.2, l: 1 + k, r: -1 - k, top: 0, open: 1.4 + k * 0.8, skew: 0.8, lip: 6.5 },
      hand: [161 + k * 1.6, 43 + Math.cos(t * 6.2) * 1.2], wrist: -0.1 + k * 0.02, back: 0, fingers: PEN, elbow: [190, 130], quill: 1, pen: [-1.12 + k * 0.03, 0], book: STANDS, drum: 2.2,
    }; },
    /* down, up, and then slowly indoors. the eye does all of it */
    rattled: (mt, t) => { const pop = track(mt, [[0, 0], [0.06, -0.7], [0.17, 1, true], [0.3, 0.72], [1.4, 0.6]]), z = smooth(0.45, 1.15, mt), jump = mt > 0.34 && mt < 0.95 ? (Math.floor(mt * 7) % 2 ? 1 : -1) : 0; return {
      x: -8, y: -12 * pop, turn: 0.05 + Math.sin(t * 34) * 0.008, size: 1 + 0.035 * pop, open: [mt < 0.07 ? 0.2 : 1.36, 0], sq: 0, slant: -0.4, iris: 0.32, lead: [0.55 * jump, 0.5, jump ? 0.9 : 0], brow: [24 + 3 * pop, -0.5], hide: 0.1 + 0.3 * z, fly: clamp(0.3 + 0.4 * pop), mouth: { w: 18, l: 7, r: 6, top: 0, open: 14, grit: 1, tooth: 8 },
      hand: [146 + Math.sin(t * 38) * 1.6, -140 + 6 * z], wrist: 0.16, back: 0, fingers: F.hand.open, over: -1, elbow: [226, 0], book: jolt(mt, 0.7), grip: 1, drum: 0, shoulders: -12 * clamp(pop + 0.3),
    }; },
    /* nobody has seen her forehead since the second grade. or the braces. then she is gone; please leave a message at the collar */
    hurt: (mt, t, s) => { const f = kidHit(mt, s), hold = 0.38 + 0.24 * f, k = smooth(hold, hold + 0.13, mt), peek = smooth(hold + 0.36, hold + 0.48, mt), rock = Math.exp(-mt * 7) * Math.cos(mt * 30), up = smooth(0, hold, mt); return {
      x: lerp(-24 - 12 * f, -14, up) + rock * 5, y: lerp(-16 - 6 * f, -3, up) + 17 * k, turn: lerp(-0.14 - 0.07 * f, 0.1, clamp(up * 1.6)) + rock * 0.03, size: 1.04 + 0.05 * f - 0.03 * up, open: [1.36, 1.36 * (1 - k)], sq: 0, slant: -0.3, iris: 0.24, lead: [0.05, lerp(-0.95, 0.5, k), 0.9], cross: 0.25 * (1 - k), brow: [22 + 6 * f, -0.5],
      bare: (1 - 0.1 * up) * (1 - k), hide: 0.96 * k - 0.32 * peek, fly: 0.9 - 0.3 * up - 0.4 * k, lens: [0, 0.12 * rock, -20 * Math.max(0, Math.sin(clamp(mt / 0.24) * Math.PI))], mouth: { w: 34 + 8 * f, l: 4 + 4 * f, r: 2 + 4 * f, top: -6, open: 26 + 12 * f - 5 * up, grit: 1, skew: 0, tooth: 10, low: 10, lip: 6 },
      hand: k < 0.02 ? [148 + 10 * f + Math.sin(t * 33) * 1.8, -150 - 10 * f + 12 * up] : [lerp(148, 58, k), lerp(-138, -146 + 12 * peek, k)], wrist: k < 0.02 ? 0.34 : lerp(0.34, -0.62, k), back: smooth(0.3, 0.7, k), fingers: k > 0.5 ? F.hand.fist : F.hand.open, over: -1, elbow: [lerp(212, 196, k), lerp(-2, 26, k)],
      book: jolt(mt, 1.5 * f), grip: 1, drum: 0, shoulders: -16,
    }; },
    /* she never does this. she thinks people who do this are animals */
    dread: (mt, t) => ({
      x: -4, y: 4, turn: Math.sin(t * 36) * 0.006, size: 1.02, open: [1.34, 0], sq: 0, slant: -0.4, iris: 0.34, brow: [24, -0.5], hide: 0.06, fly: 0.3, mouth: { w: 13, l: 6, r: 5, top: 0, open: 7, grit: 1, tooth: 5, lip: 6 }, two: 1, hand2: [-116 + Math.sin(t * 36) * 1.2, -50], elbow2: [-196, 26],
      hand: [100 + Math.sin(t * 36) * 1.2, -50], wrist: 0, clasp: 1, elbow: [196, 28], book: [-8 + Math.sin(t * 36) * 1.2, -72, 0], big: 1.18, flip: 1, end: 1, grip: 1, drum: 0, shoulders: -14,
    }),
    windup: (mt, t) => { const k = smooth(0.2, 1, mt), j = Stage.calm ? 0 : k; return {
      x: -8, y: 14 + 5 * k, turn: 0.08 + 0.02 * k, size: 1.07 + 0.03 * k, open: [0.9, 0.95], sq: 0.3, slant: 0.7, iris: 0.42, brow: [-7 - 2 * k, 0.72], gloom: 1, fly: 0.3 * k, mouth: { w: 31 + 5 * k, l: -7 - 2 * k, r: -11 - 2 * k, top: 2, open: 12 + 2 * k, grit: 1, tooth: 8, lip: 6 },
      hand: [158 + Math.sin(t * 46) * 1.8 * j, -164 - 8 * k + Math.sin(t * 41) * 1.8 * j], wrist: -0.9 - 0.1 * k, back: 0, fingers: F.hand.fist, over: -1, elbow: [232, -40], quill: 1, pen: [0.5 - 0.1 * k, 0], book: STANDS, grip: 1, drum: 0, shoulders: -10,
    }; },
    /* she crosses something out, and it is you */
    attack: (mt) => ({
      x: track(mt, [[0, -8], [0.24, 14], [0.33, -14, 1], [0.6, -10], [1, 0]]), y: track(mt, [[0, 19], [0.24, -14], [0.33, 28, 1], [0.7, 22], [1, 0]]), size: track(mt, [[0, 1.1], [0.24, 1], [0.33, 1.18, 1], [0.7, 1.15], [1, 1]]), turn: track(mt, [[0, 0.1], [0.24, 0.18], [0.33, -0.1, 1], [0.48, -0.02], [0.6, -0.12, 1], [1, 0]]),
      open: [1.2, 1.2], slant: 0.7, iris: 0.44, brow: [2, 0.7], gloom: track(mt, [[0.2, 1], [0.34, 0]]), fly: track(mt, [[0, 0.3], [0.24, 0.5], [0.36, 1, 1], [1, 0.2]]), mouth: { w: 30, l: 0, r: 0, top: -4, open: track(mt, [[0, 14], [0.24, 26], [0.33, 40, 1], [1, 12]]), tooth: 9, low: 6, tongue: 1 },
      hand: track(mt, [[0, [158, -172]], [0.24, [176, -212]], [0.33, [146, -8], 1], [0.43, [58, 26], 1], [0.52, [130, -16]], [0.62, [50, 34], 1], [0.78, [52, 34]], [1.1, [128, -24]]]), wrist: track(mt, [[0, -1], [0.24, -0.6], [0.33, -0.9, 1], [0.43, -1.15, 1], [0.52, -0.85], [0.62, -1.2, 1], [0.78, -1.15], [1.1, -0.3]]), back: 0, fingers: F.hand.fist, front: 1, elbow: track(mt, [[0, [232, -40]], [0.24, [236, -96]], [0.33, [224, -84], 1], [0.78, [214, -70]], [1.1, [206, 62]]]), quill: 1, pen: [track(mt, [[0, 0.4], [0.24, 0.9], [0.33, 0.55, 1], [0.43, 0.2, 1], [0.52, 0.6], [0.62, 0.2, 1], [1.1, 0.7]]), 0], over: mt > 0.28 && mt < 0.88 ? 1 : 0, book: jolt(mt - 0.33, 1), grip: 1, drum: 0, shoulders: -8,
    }),
    /* reading aloud. all the voices */
    roar: (mt, t) => { const v = Math.floor(t / 1.7) % 3, w = Math.abs(Math.sin(t * 12)); return {                     // the hero, the villain, the horse
      x: -4 + [0, 10, -8][v], y: -4 + Math.sin(t * 26) * 1.6, turn: [-0.15, 0.1, -0.05][v] + Math.sin(t * 5) * 0.03, size: 1.05, open: [[1.25, 0.9, 1.3][v], [1.25, 1.1, 1.3][v]], sq: v === 1 ? 0.3 : 0, slant: [0.5, 0.75, -0.3][v], iris: 0.4, brow: [[8, -4, 22][v], [0.4, 0.7, -0.4][v]], fly: 0.9, mouth: { w: [34, 36, 26][v], l: -6, r: -8, top: -4, open: 26 + 22 * w, tooth: 11, low: 6, tongue: 1, lip: 6 },
      hand: [[146, 158, 138][v] + Math.sin(t * 9) * 4, [-156, -142, -166][v] + Math.cos(t * 9) * 5], wrist: [0.1, 0.5, -0.24][v] + Math.sin(t * 9) * 0.12, back: 0, fingers: [F.hand.open, F.hand.claw, F.hand.limp][v], over: -1, elbow: [228, 0], book: STANDS, grip: 1, drum: 0, shoulders: -10,
    }; },
    /* the end: one tear, a good one, and then she pulls the collar up over her head like a blanket */
    dying: (mt, t) => { const k = smooth(0.62, 0.86, mt), z = smooth(0.05, 0.3, mt), out = smooth(1.5, 2.6, mt); return {
      x: track(mt, [[0, -12], [0.3, -16], [0.62, -12], [0.86, -4]]), y: 6 * z + 14 * k, turn: track(mt, [[0, 0.08], [0.3, -0.22], [0.62, -0.19], [0.86, 0.05], [2.6, -0.02]]), open: [lerp(1.1, 0.66, z), 0], sq: 0.05, slant: -0.7, lead: [-0.35, -0.85, 0.85 * z], brow: [18, -0.7], hide: 1.12 * k, tear: smooth(0.12, 0.5, mt) * (1 - smooth(0.62, 0.7, mt)), mouth: { w: 15, l: 8, r: 8, top: 0, open: 6 + 8 * Math.sin(z * Math.PI), tooth: 0 },
      hand: track(mt, [[0, [150, -90]], [0.24, [66, -234], 1], [0.58, [68, -232]], [0.7, [70, -92], 1], [0.86, [66, -226], 1], [1.2, [66, -222]], [1.6, [150, 44]]]), wrist: track(mt, [[0, 0], [0.24, -1.25, 1], [0.58, -1.2], [0.7, -0.8, 1], [0.86, -0.9], [1.5, -0.2]]), back: 1, fingers: mt < 0.62 ? F.hand.limp : F.hand.fist, front: 1, elbow: track(mt, [[0, [226, -20]], [0.24, [206, -132], 1], [0.58, [206, -130]], [0.7, [200, 10], 1], [0.86, [200, -96], 1], [1.5, [212, 40]]]), book: [track(mt, [[0, 140], [0.4, 172]]), track(mt, [[0, -60], [0.16, -78], [0.42, 24, 1]]) + 60 * out, 0.24], flip: 1, end: 1, drum: 0, sink: 250 * out * out, shoulders: 6,
    }; },
    /* your line has gone through her like a line through a bad sentence. She raises a finger. There is no word for it, and she knows all of them. The finger goes down again */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.09, 1, true], [0.2, 0.42], [0.3, 0.56], [0.42, 0.5]]), fall = smooth(1.35, 1.62, mt); return {
      x: -16 + 46 * j, y: -8 + 30 * j, turn: -0.08 + 0.32 * j, size: 1.03, open: [1.22, 1.18], sq: 0, slant: -0.12, iris: 0.62, cross: smooth(0.12, 0.3, mt), lead: [0, 0.62, 0.95], brow: [mt < 0.1 ? 20 : 15, -0.34], fly: 0.7 * Math.exp(-mt * 6), lens: [smooth(0.03, 0.12, mt), 0.34, 26 * fall * fall], mouth: { w: 12, l: 6, r: 3, top: 0, open: mt < 0.12 ? 9 : 0.6, skew: -0.7, lip: 6.5 },
      hand: [track(mt, [[0, 112], [0.12, 176, true], [0.34, 164], [1.3, 164], [1.7, 162]]), track(mt, [[0, -20], [0.12, -152, true], [0.34, -138], [1.3, -138], [1.7, -92]])], wrist: 0.06, back: 0, fingers: mt < 0.16 ? F.hand.open : { ...POINT, curl: [0.62 * fall, 0.95, 1, 1] }, over: -1, elbow: [230, 22], book: jolt(mt, 0.8), grip: 1, drum: 0, shoulders: -8,
    }; },
  };
  const KID_PARTS = { eyes: ['lead', 'cross'], lids: ['open', 'sq', 'slant', 'iris', 'wink', 'brow', 'gloom', 'tear', 'sweat', 'lean'], mouth: ['mouth'], head: ['x', 'y', 'turn', 'size'], neck: ['hide', 'shoulders', 'sink'], hair: ['fly', 'bare', 'lens'], arm: ['hand', 'wrist', 'back', 'clasp', 'elbow', 'quill', 'pen', 'over', 'front'], fingers: ['fingers'], second: ['two', 'hand2', 'elbow2', 'grip', 'drum'], prop: ['book', 'big', 'flip', 'end', 'leaf'] };
  const KID_WHEN = {
    all: { eyes: [0, 0.09, 0, 0], lids: [0.02, 0.15, 0.12, 0], mouth: [0.06, 0.2, 0.18, 0], head: [0.04, 0.34, 0.14, 0.12], neck: [0.1, 0.32, 0.16, 0.08], hair: [0.02, 0.2, 0, 0], arm: [0.05, 0.34, 0.1, 0.08], fingers: [0.12, 0.2, 0.15, 0], second: [0.03, 0.34, 0.1, 0], prop: [0.09, 0.4, 0.14, 0.12] },
    lean: { any: [0, 1.15, 0, 0], lids: [0.75, 0.2, 0.1, 0], mouth: [0.5, 1, 0, 0], arm: [0, 0.3, 0, 0], second: [0, 0.2, 0, 0] }, note: { arm: [0, 0.5, 0, 0] }, cover: { prop: [0.02, 0.4, 0.12, 0.12], arm: [0, 0.38, 0.1, 0.06] },
    hurt: { any: [0, 0.045, 0, 0] }, rattled: { any: [0, 0.06, 0, 0], arm: [0.05, 0.2, 0.24, 0], fingers: [0.05, 0.14, 0.2, 0] }, dread: { any: [0.05, 0.26, 0.16, 0.1], eyes: [0, 0.04, 0, 0], lids: [0, 0.07, 0.2, 0], prop: [0.02, 0.26, 0.2, 0.14], arm: [0, 0.24, 0.14, 0] },
    windup: { arm: [0, 0.46, 0.12, 0], head: [0.04, 0.42, 0.1, 0.24], lids: [0.1, 0.2, 0.1, 0] }, attack: { any: [0, 0.08, 0, 0] }, roar: { any: [0, 0.18, 0.2, 0] }, dying: { any: [0, 0.12, 0, 0] }, crossed: { any: [0, 0.035, 0, 0] },
  };
  /* small business, so that a minute with her is a minute: [when, how long, what]. Then it starts again */
  const DAY = [[5.6, 3.3, 'lean'], [10.6, 3.3, 'read'], [15.8, 1.5, 'specs'], [19, 3.6, 'note'], [24.6, 1.4, 'puff'], [28, 3.2, 'cover'], [33.4, 3.3, 'read'], [38.8, 2.7, 'knock']], ROUND = 43.4;
  /* how your lines get on her nerves. L 0..1 is what is loaded on the page: a look at it, a smile with nothing behind it, and then she holds on to the only friend she has */
  const STIFF = { mouth: { w: 25, l: -3, r: -3, top: 3, open: 7, skew: 0, tooth: 8, low: 0, grit: 1, tongue: 0, lip: 6 }, drum: 0, sq: 0.05 }, CLUTCH = { x: -32, y: -7, turn: -0.17, size: 0.97, shoulders: -13, iris: 0.5, two: 1, hand2: [-104, -32], elbow2: [-196, 40], hand: [72, -32], wrist: 0, clasp: 1, elbow: [190, 44], book: [-16, -48, -0.03], big: 1, flip: 0, leaf: 0 };
  function nerves(p, L, t, name) {
    if (name !== 'idle' && name !== 'smug' && name !== 'think') return p;
    const a = smooth(0.1, 0.32, L), b = smooth(0.4, 0.64, L), c = smooth(0.72, 1, L), look = Math.max(a * F.beat(t, lerp(2.7, 1.7, b), lerp(0.7, 1.1, b), 0.08, 0.12), c);
    if (b > 0) p = F.mix(p, STIFF, b); if (c > 0) p = F.mix(p, p.quill > 0.5 ? { ...CLUTCH, clasp: 0, wrist: p.wrist, hand: [184, 26], elbow: [216, 110], pen: [-1.24, 0] } : CLUTCH, c);
    const j = c * Math.sin(t * 31) * 0.8; p = { ...p, lead: F.mix(p.lead, [0.3, 0.95, 0.95], look), open: [Math.max(p.open[0], lerp(p.open[0], 1.12, Math.max(look * 0.6, b * 0.7, c))), p.open[1]], brow: [p.brow[0] + 9 * b + 6 * c + 3 * look, p.brow[1] - 0.24 * b], sweat: b };
    if (j) { p.book = [p.book[0] + j, p.book[1], p.book[2]]; p.hand = [p.hand[0] + j, p.hand[1]]; p.hand2 = [p.hand2[0] + j, p.hand2[1]]; } return p;
  }
  const kidVia = (a, b, k) => (k === 'hand' && (a.quill < 0.5) !== (b.quill < 0.5) ? HAIRPIN : null);       // the quill comes out of her hair and goes back into it

  function buildPaige() {
    seed(120100); P = { pose: cast(KID, KID_PARTS, KID_WHEN, { arc: { hand: [0.2, 126, -8], hand2: [0.2, -120, -8], book: [0.12, 126, 60] }, via: kidVia, day: [DAY, ROUND], nerves, wide: (a, b, m) => m !== 'hurt' && m !== 'rattled' && m !== 'dread' && m !== 'crossed' && m !== 'attack' && (Math.abs(a.turn - b.turn) > 0.1 || Math.abs(a.x - b.x) > 14 || a.lead[2] !== b.lead[2]) }), look: F.gaze(240), sprites: [], hang: [weight(2.2, 0.3), weight(2.5, 0.34), weight(1.7, 0.26)], slip: weight(3.4, 0.3), pin: weight(2.6, 0.2) };
    /* her book and the hand that goes with it come nearer when the page would lie on them */
    const pose = P.pose; P.pose = (s, t) => { const p = pose(s, t), n = tight(); if (!n) return p; const k = n * smooth(60, 120, p.hand[0]), b = n * smooth(40, 120, p.book[0]); return { ...p, hand: [p.hand[0] + k, p.hand[1]], elbow: [p.elbow[0] + k, p.elbow[1]], book: [p.book[0] + b, p.book[1], p.book[2]] }; }; Object.defineProperty(P.pose, 'at', { get: () => pose.at });
    const bake = (draw, box, o = {}) => { const q = F.sprite(draw, box, o); q.late = o.late; P.sprites.push(q); return q; };
    // hair: two folded wings
    P.hair = blot('4,-150 62,-140 108,-104 126,-46 130,20 138,84 150,140 176,206! 148,192! 150,232! 118,200! 108,240! 70,200 -70,200! -104,240! -114,200! -146,232! -146,190! -176,206! -152,140 -140,84 -134,20 -128,-46 -108,-104 -58,-142', { rough: 0.7, step: 6 });
    P.shine = pulls(['86,-118,4 117,-66,9 124,-4,5|5', '-100,-92,6 -116,-40,12 -116,16,7|6', '-122,40,6 -132,90,14 -146,140,7|6', '118,20,6 124,80,12 138,130,6|5', '-134,150,6 -136,176,10 -146,206,5|4', '132,150,6 134,180,10 140,206,5|4'], 2);
    /* the ends of the mass, combed into the light: single strands that leave it on both sides, and a few at the top that never lie down */
    P.comb = merge(feather('118,-70 130,-20 133,30 140,84 152,140 164,186', { n: 17, len: [22, 64], w: 8, dir: 1.28, flat: 1, curve: 0.12 }), feather('-120,-60 -133,10 -139,70 -150,130 -164,186', { n: 14, len: [22, 58], w: 8, dir: 1.86, flat: 1, curve: -0.12 }));
    P.stray = all(['-20,-148,3 -44,-172,2.4 -84,-172,.6', '40,-146,3 66,-170,2.4 100,-160,.6', '96,-116,3 128,-124,2.4 150,-96,.6'], brush, { rough: 0.3 });
    P.face = form('-76,-60 -82,-14 -77,26 -60,60 -32,90 -6,103 20,96 48,70 66,34 74,-8 70,-60 0,-96', { w: [1.2, 3], shade: 0.5 });
    // the fringe. in the right light it is a beak
    P.fringe = blot('-102,-60! -96,-100 -60,-140 0,-152 62,-140 110,-100 128,-40 132,40 140,120! 116,90 104,96! 96,70 84,80! 82,56 72,84 50,104! 58,70 50,34 34,6 8,-20 -24,-38 -56,-44 -80,-36! -88,-4 -84,72! -106,30 -112,-30', { rough: 0.6 });
    P.fringeLn = pulls(['-58,-70,4 -8,-74,10 40,-40,9 70,10,6 76,54,3|6'], 1.8);
    P.cast = feather('-82,-38 -56,-45 -24,-39 8,-21 34,5 50,33 57,64', { n: 15, len: [5, 21], w: 5.6, dir: 1.5, flat: 1, curve: 0.14 });       // what the fringe leaves on her forehead
    P.fringeHi = brush('-30,-104,1 30,-96,8 74,-58,9 96,-6,6 102,40,1', { rough: 0.6, dry: 0.16 });
    P.gloom = blot('-120,-150! 120,-150! 110,30! 84,38 70,22! 54,42 36,24! 22,44 4,24! -14,42 -30,20! -46,40 -60,18! -78,34 -94,14!', { rough: 1 });
    P.shade = blot('60,-20! 44,24 52,52 30,78 16,108! 90,100 90,-20!', { rough: 0.8 }); P.shadeFe = feather('58,0 46,28 50,52 30,78', { n: 12, len: [7, 18], w: 4.4, dir: Math.PI + 0.3 });
    P.nose = blot('2,10! 7,28 16,42 8,49 -3,49! 4,43 0,30!', { rough: 0.3 }); P.bag = all(['-58,22,.5 -40,28,2.4 -20,25,.5', '-52,30,.4 -40,34,1.6 -26,32,.4'], brush, { rough: 0.3 });
    P.glow = blot('66,-20! 50,24 58,52 36,78 22,110!  12,108! 24,78 44,52 38,24 52,-20!', { rough: 0.8 }); P.glowFe = feather('52,0 40,28 44,50 24,78', { n: 12, len: [6, 15], w: 4.4, dir: Math.PI + 0.3 });        // the window, on her cheek
    // half-moon glasses, for looking over
    const lens = (glass, glint) => (g) => { const D = (k) => { g.beginPath(); g.moveTo(-26 - k, -k); g.lineTo(26 + k, -k); g.bezierCurveTo(27 + k, 18 + k, 13, 26 + k, 0, 26 + k); g.bezierCurveTo(-13, 26 + k, -27 - k, 18 + k, -26 - k, -k); g.closePath(); }; D(3.4); g.fillStyle = INK; g.fill(); D(0); g.fillStyle = glass; g.fill(); g.save(); D(0.4); g.clip(); g.fillStyle = glint; g.beginPath(); g.moveTo(10, -2); g.lineTo(18, -2); g.lineTo(2, 30); g.lineTo(-6, 30); g.fill(); g.fillStyle = INK; g.fillRect(-27, -2, 54, 4.2); g.restore(); };
    P.lens = [bake(lens(PAPER, INK), [-34, -8, 34, 34], { still: true }), bake(lens(C.accent, C.pale), [-34, -8, 34, 34], { still: true, late: true })];
    // the collar goes up when the world comes near. scene space of the head, 0,0 the chin
    P.collar = form('-84,0! -60,-10 0,-14 58,-10 82,0! 86,34 80,64! 40,74 -40,74 -82,64! -88,34', { w: [2, 6], shade: 1.1, rough: 0.8 });
    P.fold = form('-90,-4! -62,-18 0,-23 60,-18 88,-4! 92,16 88,34! 46,46 0,50 -48,46 -90,34! -94,16', { w: [2, 6], shade: 1.2, rough: 0.8 });
    P.ribs = all([-76, -60, -44, -27, -10, 8, 26, 43, 59, 74].map((x) => `${x * 0.94},-20,1 ${x},8,${x > 20 ? 6 : 3.4} ${x * 1.02},46,1.4`), brush, { rough: 0.4 });
    P.ribs2 = all([-74, -54, -33, -11, 12, 34, 55, 73].map((x) => `${x * 0.94},30,1 ${x},52,${x > 10 ? 7 : 4} ${x * 1.04},80,1.4`), brush, { rough: 0.4 });
    P.foldSh = blot('30,-30! 40,0 34,30 44,56! 100,60! 100,-30!', { rough: 1 });
    P.torso = form('-176,60! -170,10 -146,-32 -100,-56 -40,-66 40,-66 104,-56 150,-30 178,10 190,60!', { w: [2, 3] });
    // a feather. it is not from a goose
    const quill = (vane, shaft) => (g) => {
      brush('0,30,5 -1,90,4').fill(g, INK); form('-3,44! -18,14! -9,16! -26,-22! -14,-18! -28,-58! -20,-96 -6,-126 12,-146! 21,-104 20,-58! 27,-46! 18,-44! 20,-2! 12,-4! 6,44!', { w: [2.6, 2.6] }).draw(g, INK, vane === INK ? PAPER : INK); if (vane !== INK) blot('-3,40! -14,12! -8,12! -21,-20! -10,-18! -23,-56! -16,-92 -4,-120 9,-136! 2,-90 -1,-30').fill(g, vane);
      pulls(['-14,24,3 -16,-30,11 -4,-108,4|3', '12,20,3 15,-30,9 12,-100,3|2'], 1.3).fill(g, shaft); brush('10,-136,.8 2,-60,3.6 0,44,4.4').fill(g, shaft); blot('-6,80! 4,80! 0,112!').fill(g, INK);
    };
    P.quill = bake(quill(INK, PAPER), [-34, -152, 34, 114]); const quill2 = bake(quill(C.deep, C.pale), [-34, -152, 34, 114], { late: true });
    // THE BOOK. it is about you
    const cover = (cloth, line1, title, page) => (g) => {
      for (const [q, x] of [['0,-60! -82,-74! -86,50! 0,64!', -1], ['0,-60! 84,-76! 88,48! 0,64!', 1]]) { const f = form(q, { w: [2.4, 3.4], rough: 0.7 }); f.draw(g, cloth, cloth === INK ? page : INK); if (cloth !== INK) f.within(g, () => { blot(x < 0 ? '-26,-80! -20,-20 -30,30 -22,80! 4,80! 4,-80!' : '74,-90! 70,-20 76,60! 100,60! 100,-90!', { rough: 1 }).fill(g, INK); }); }
      form('0,-62! -40,-72 -80,-76! -80,-83! -40,-80 0,-70! 40,-82 82,-86! 82,-78! 40,-74', { w: [1.4, 2.4], rough: 0.5 }).draw(g, page, INK); brush('0,-58,3 1,0,4.4 0,62,3', { rough: 0.5 }).fill(g, cloth === INK ? page : INK);
      g.save(); g.transform(1, -0.16, 0, 1, 0, 0); g.strokeStyle = line1; g.lineWidth = 2.2; g.strokeRect(9, -50, 68, 96); g.fillStyle = cloth; g.fillRect(6, -40, 74, 62); at(g, 43, -16, 0, 1.06, () => say(g, 'YOU', 0, 0, 35, 0, title, 'Thick'), 1.6); say(g, 'a tragedy', 43, 14, 17, 0, title, 'Hand'); for (const x of [-1, 1]) line(g, [[43 + x * 5, 33, 3.4], [43 + x * 18, 33, 1]], line1, KEEP); dot(g, 43, 33, 2.8, 2.8, line1); g.restore();
      g.save(); g.transform(1, 0.15, 0, 1, 0, 0); g.fillStyle = page; g.fillRect(-72, 24, 34, 22); g.fillStyle = INK; for (let i = 0; i < 8; i++) g.fillRect(-69 + i * 3.8, 26, i % 3 ? 1.4 : 2.4, 18); say(g, '0 stars', -43, -34, 19, 0, line1, 'Hand'); for (let i = 0; i < 2; i++) scrawl(g, -72, -18, -10 + i * 14, 8, title, 300 + i); g.restore();
    };
    const spread = (page, stone) => (g) => {                             // and this is how it ends
      form('0,-60! -84,-74! -88,50! 0,64!', { w: [3, 6], rough: 0.7 }).draw(g, page, INK); form('0,-60! 86,-76! 90,48! 0,64!', { w: [3, 6], rough: 0.7 }).draw(g, page, INK); blot('0,-60! 10,-62! 5,0 10,63! 0,64!').fill(g, INK);
      g.save(); g.transform(1, 0.15, 0, 1, 0, 0); for (let i = 0; i < 5; i++) scrawl(g, -73, i === 4 ? -40 : -12, -43 + i * 20, 10, INK, 320 + i); g.restore();
      g.save(); g.transform(1, -0.16, 0, 1, 0, 0);                    // a small X, in a small grave. The only blue thing in the whole book
      blot('10,42! 16,30 28,25 62,25 78,31 84,44!', { rough: 0.8 }).fill(g, INK); form('21,28! 21,-26 31,-46 48,-51 65,-44 74,-25 73,28!', { w: [2, 5], rough: 0.5 }).draw(g, stone, INK); say(g, 'RIP', 47, -27, 21, 0, INK, 'Thick');
      for (const q of ['33,-10,5 47,4,8 61,19,5', '61,-11,5 47,4,8 33,20,5']) brush(q, { rough: 0.4 }).fill(g, '#1729b4'); g.restore();
    };
    const finis = (page, under) => (g) => {                              // she knows. she looked
      form('0,-62! -88,-78! -94,54! 0,68!', { w: [4, 8], rough: 0.7 }).draw(g, page, INK); form('0,-62! 90,-80! 96,52! 0,68!', { w: [4, 8], rough: 0.7 }).draw(g, page, INK); blot('0,-62! 10,-64! 5,0 10,67! 0,68!').fill(g, INK);
      g.save(); g.transform(1, 0.15, 0, 1, 0, 0); say(g, 'THE', -48, -6, 37, 0, INK, 'Thick'); brush('-80,26,1 -46,24,4 -12,26,1').fill(g, under); g.restore(); g.save(); g.transform(1, -0.16, 0, 1, 0, 0); say(g, 'END', 53, -6, 37, 0, INK, 'Thick'); brush('16,26,1 50,24,4 84,26,1').fill(g, under); g.restore();
    };
    const [A, B, D] = [[-96, -96, 98, 74], [-96, -88, 100, 76], [-104, -90, 106, 80]], still = { still: true }, later = { still: true, late: true };
    P.cover = [bake(cover(INK, PAPER, PAPER, PAPER), A, still), bake(cover(C.deep, C.accent, C.pale, C.pale), A, later)]; P.spread = [bake(spread(PAPER, PAPER), B, { late: true }), bake(spread(C.pale, C.accent), B, { late: true })]; P.finis = [bake(finis(PAPER, INK), D, later), bake(finis(C.pale, C.hot), D, later)];
    /* what everything is dipped in, by how much of the colour has come through. The black stays black */
    const tones = [0, 1, 2, 3, 4, 5, 6].map((k) => { const skin = k > 5 ? C.pale : PAPER, q = k > 4 ? 1 : 0; return {
      ink: INK, skin, hand: { fill: skin, ink: INK }, eye: PAPER, knit: k > 2 ? C.hot : PAPER, shine: k > 3 ? C.deep : PAPER, rim: k > 3 ? C.accent : PAPER, tongue: k > 5 ? C.hot : PAPER, blush: k > 5 ? C.hot : INK, make: k > 5,
      quill: q ? quill2 : P.quill, lens: P.lens[q], cover: P.cover[q], spread: P.spread[q], finis: P.finis[q], page: q ? C.pale : PAPER, ring: k > 5 ? C.accent : null, shadow: k > 5 ? C.deep : null,
      cat: k > 5 ? C.accent : PAPER, bird: { ink: INK, eye: q ? C.accent : PAPER, rim: k ? INK : PAPER, sheen: q ? C.deep : PAPER, gape: q ? C.hot : PAPER },
    }; });
    P.tone = (k) => tones[k]; P.wet = { k: 0, u: 0, t: -9 }; P.crow = { k: 0, t: -9 };
  }
  /* Paige's eye. Figure.eye with a ring of color in it, and with what she puts on in the morning. e and c as there, and c: ring (the iris; ink if there is none), shadow (over the lid) */
  function oculus(g, e, c) {
    const ink = c.ink, f = e.flip || 1, W = 25, ang = e.ang || 0, sq = clamp(e.sq || 0), lash = e.lash || 1, tilt = e.tilt || 0; g.save(); g.translate(e.x, e.y); g.scale(e.s * f, e.s);
    const shut = lerp(8, -7, sq), open = clamp(e.open, 0, 1.35), top = lerp(shut, -17, open), bot = lerp(shut, 14, clamp(open * 1.6) * (1 - sq * 0.62)), O = [-W, 3 - tilt * 7], I = [W * 0.92, 7 + ang * 2.5], u1 = [-W * 0.62, top - 3 - ang * 2], u2 = [W * 0.4, top - 1 + ang * 12];
    const up = (k) => { const v = 1 - k, a = v * v * v, b = 3 * v * v * k, d = 3 * v * k * k, h = k * k * k; return [a * O[0] + b * u1[0] + d * u2[0] + h * I[0], a * O[1] + b * u1[1] + d * u2[1] + h * I[1]]; };
    if (c.shadow) { g.beginPath(); g.moveTo(-W * 1.3, O[1] - 5); g.bezierCurveTo(u1[0] - 6, u1[1] - 15, u2[0], u2[1] - 14, I[0] - 1, I[1] - 2); g.bezierCurveTo(u2[0], u2[1] + 1, u1[0], u1[1] + 4, O[0], O[1]); g.closePath(); g.fillStyle = c.shadow; g.fill(); }
    if (open > 0.05) {
      g.beginPath(); g.moveTo(O[0], O[1]); g.bezierCurveTo(u1[0], u1[1], u2[0], u2[1], I[0], I[1]); g.bezierCurveTo(W * 0.55, bot + 3, -W * 0.55, bot + 3, O[0], O[1]); g.closePath(); g.fillStyle = c.glow || c.pale; g.fill(); g.save(); g.clip();
      const r = 13.5 * (e.iris === undefined ? 1 : e.iris), ix = e.look.x * 13 * f, iy = e.look.y * 9 - 1; dot(g, ix, iy, r, r * 1.04, ink);
      if (c.ring && r > 5) { dot(g, ix, iy + r * 0.05, r * 0.8, r * 0.82, c.ring); dot(g, ix, iy, r * 0.5, r * 0.52, ink); for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.55; line(g, [[ix + Math.cos(a) * r * 0.5, iy + Math.sin(a) * r * 0.5, r * 0.1], [ix + Math.cos(a) * r * 0.82, iy + Math.sin(a) * r * 0.84, 0.3]], ink); } }
      if (r > 5) { dot(g, ix - r * 0.3 * f, iy - r * 0.24, r * 0.26, r * 0.31, c.pale); }
      g.beginPath(); g.moveTo(O[0] - 4, O[1]); g.bezierCurveTo(u1[0], u1[1] + 4, u2[0], u2[1] + 4.5, I[0] + 3, I[1] + 2); g.lineTo(I[0], -40); g.lineTo(O[0] - 4, -40); g.fillStyle = ink; g.fill(); g.restore();
    }
    const a = up(0.02), b = up(0.25), m = up(0.5), d = up(0.78);
    line(g, [[-W * 1.56, O[1] - 10 - tilt * 5, 0.3], [-W * 1.18, O[1] - 1, 4.6 * lash], [a[0], a[1], 6.4 * lash], [b[0], b[1], 8 * lash], [m[0], m[1], 8.2 * lash], [d[0], d[1], 6.4 * lash], [I[0] + 3, I[1] + 3, 1]], ink);
    if (open > 0.05) { line(g, [[-W * 0.86, lerp(O[1], bot, 0.7), 0.8], [-W * 0.08, bot + 1.2, 3.4], [W * 0.68, bot - 0.9, 0.8]], ink); if (ang < 0.3 && open < 1.16) line(g, [[-W * 0.86, u1[1] - 2, 0.7], [-W * 0.08, top - 10 + ang * 1.5, 2.8], [W * 0.62, top + ang * 9, 0.7]], ink, 2.8); }      // the lid under the eye, and the fold over it. Wide open there is no fold left
    g.restore();
  }
  /* where her head is in this frame, and how far everything that hangs on it is behind */
  function stance(t, s, p) {
    const calm = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.3), still = 1 - p.lean, hx = -34 + p.x + Math.sin(t * 0.55) * 2.4 * still, hy = -200 + p.y - breath * 1.6 * still - s.beat * 2, turn = p.turn * (1 - lit) + Math.sin(t * 0.4) * 0.012 * still, size = 1.05 * p.size * (1 - blow * 0.04);
    const [X, Y, A] = P.hang, lx = (X(hx, t) - hx) * calm, ly = (Y(hy, t) - hy) * calm, la = (A(turn, t) - turn) * calm, fly = Math.max(p.fly, lit * 0.8), hang = la - turn * 0.42;
    /* hair is two wings that hang: down is down, whatever the head does, and it comes after */
    const sw = (x, y, o) => { const d = clamp((y + 40) / 240), side = x < 0 ? -1 : 1, k = fly * d; o[0] = x * (1 + k * 0.5) + Math.sin(t * 1.1 + y * 0.016) * 4 * d + side * k * 14 * Math.max(0, Math.sin(y * 0.13 + Math.floor(t * 9))) + lx * d * 1.15 - (y + 150) * hang * d; o[1] = y * (1 - k * 0.26) + Math.cos(t * 0.9 + x * 0.02) * 2 * d + ly * d * 0.8; };
    return { calm, lit, blow, breath, still, hx, hy, turn, size, la, ly, fly, sw, slide: clamp((P.slip(hy, t) - hy) * 0.45 * calm, -9, 9), pin: (P.pin(turn * 90 + hx * 0.6, t) - turn * 90 - hx * 0.6) * 0.011 * calm };
  }
  function student(g, t, s) { const p = P.pose(s, t), q = stance(t, s, p); flooded(g, t, s, (K) => girlAt(g, t, s, p, q, K), true); }
  function girlAt(g, t, s, p, q, K) {
    const { calm, lit, blow, breath, still, hx, hy, turn, size, fly, sw } = q, lean = p.lean;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 6 * blow);
    const head = (fn) => at(g, hx, hy, turn, size, fn);
    head(() => { if (p.quill < 0.5) at(g, 112, -96, 0.62 + fly * 0.2 + Math.sin(t * 1.1) * 0.03 + q.pin, 0.96, () => K.quill.draw(g)); P.comb.fill(g, INK, sw); P.stray.fill(g, INK, sw); P.hair.fill(g, INK, sw); P.shine.fill(g, K.shine, sw); });
    // ---- body
    const lift = breath * -1.4 + p.shoulders; g.save(); g.translate(0, lift); { const k = slip(s), e = lerp(beside(112, 0, PAGE).x - 196, -176, k); tube(g, [[-116, 0, 72], [lerp(-116, e, 0.5), 4, 66], [e, lerp(34, 90, k), 58]], INK, { w: [-3, 4.4], ink: K.rim, shade: -1.4, root: 120 }); dot(g, -112, -6, 44, 36, INK); } P.torso.draw(g, INK, INK); g.restore();      // the last picture of a wide glass goes on past the end of a sleeve: there the arm hangs down
    // ---- head
    head(() => {
      const drop = Math.max(0, p.mouth.open + s.talk * 8 - 8) * 0.8, jaw = (x, y, o) => { const k = smooth(34, 100, y); o[0] = x; o[1] = y + drop * k; }, up = clamp(p.hide), gone = smooth(0.62, 0.9, up);
      P.face.draw(g, K.skin, INK, jaw); P.face.within(g, () => { if (K.make) { P.glow.fill(g, C.accent, jaw); P.glowFe.fill(g, C.accent, jaw); } P.shade.fill(g, INK, jaw); P.shadeFe.fill(g, INK, jaw); const k = Math.max(p.gloom, lit); if (k > 0.02) at(g, 0, (k - 1) * 110 - 50, 0, 1, () => P.gloom.fill(g, INK)); }, jaw);
      const fw = blown(nudged(sw, p.brow[0] + 3), p.bare); if (p.bare < 0.3) P.face.within(g, () => P.cast.fill(g, INK, fw), jaw);
      const see = P.look(s, t, hx, hy), look = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(see.y, p.lead[1], p.lead[2]) * (1 - lit) }, shut = lit > 0 || lean > 0.1 || p.bare > 0.3 || p.end > 0.1 || p.cross > 0.2 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 5.1) > 0.45 ? 1 : 0, p.wink, blow > 0.5 ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : null, dark = p.gloom > 0.5 || lit > 0.5, tone = { ink: INK, pale: K.eye, glow, ring: K.ring, shadow: lit > 0 || p.gloom > 0.5 ? null : K.shadow };
      const at1 = (d) => ({ x: lerp(look.x, d * 0.95, p.cross), y: lerp(look.y, 0.5, p.cross) });
      oculus(g, { x: -37, y: 2, s: 1.3, open: lerp(p.open[0] * (1 - shut), 1.2, lit), sq: p.sq * (1 - lit), ang: p.slant, tilt: 0.1, iris: p.iris * (1 - lit * 0.75), look: at1(1), lash: 1.1 }, tone);
      if (!dark) eyebrow(g, -38, 0, { up: p.brow[0], ang: p.brow[1], w: 0.72, s: 1.15 }, INK);
      if (p.bare > 0.3) eyebrow(g, 38, 0, { up: p.brow[0] + 4, ang: p.brow[1], w: 0.72, s: 1.15, flip: -1 }, INK), F.lines(g, [0, 1, 2, 3].map((i) => [[-52 + i * 7, 46, 0.8], [-56 + i * 7, 57, 3]]), K.blush, KEEP), dot(g, 14, -66, 5, 4.6, INK), dot(g, 13, -67, 2.6, 2.2, K.skin);          // and there is the pimple
      if (!dark) P.bag.fill(g, INK); P.nose.fill(g, INK); if (p.mouth.w < 29) dot(g, -46, 68, 3.4, 3.4, INK);        // a wide smile folds her mole away
      const m = { ...p.mouth }; m.open += s.talk * 13 * Math.abs(Math.sin(t * 11)) + lit * 8;
      g.save(); g.translate(-8, 70); F.mouth(g, m, { ink: INK, teeth: K.eye, tongue: K.tongue }, { n: 7, fang: p.bare > 0.3 ? -9 : 5 }); if (p.bare > 0.3) braces(g, m, INK, K.eye); else counted(g, m, 6, INK); if (m.r < -1) line(g, [[m.w + 4, m.r - 8, 0.8], [m.w + 8.4, m.r, 3.8], [m.w + 4, m.r + 8, 0.8]], INK); g.restore();
      // half-moon glasses. [apart, tilt, slipped]: they can be cut in two like anything else
      { const [cut, tilt, slip] = p.lens, y = 3 + q.slide + 70 * smooth(0.12, 0.36, up) + (cut > 0.5 ? 0 : slip);        // behind the collar they go down before she does, or their upper edge would look over it
        if (cut < 0.3) line(g, [[-9, 34 + y, 2.4], [0, 29 + y, 2.6], [10, 33 + y, 2.4]], INK); else { line(g, [[-9 - 3 * cut, 33 + 5 * cut, 2.4], [-3 - 4 * cut, 28 + 8 * cut, 0.8]], INK); line(g, [[10 + 3 * cut, 33 + 6 * cut, 2.4], [4 + 4 * cut, 27 + 9 * cut, 0.8]], INK); }
        at(g, -36 - 4 * cut, 32 + y + 6 * cut + (cut > 0.5 ? slip * 3 : 0), -0.06 + (cut ? cut : 1) * tilt * (cut ? 1 : 0.5) + (cut > 0.5 ? slip * 0.03 : 0), 0.92, () => K.lens.draw(g)); at(g, 34 + 4 * cut, 33 + y + 7 * cut, 0.04 - (cut ? cut * tilt * 0.8 : -tilt * 0.5), 0.86, () => K.lens.draw(g)); }
      // the collar, and as much of her as is in it
      const cy = lerp(114 + drop * 0.8, -26, up) - blow * 16 + q.ly * 0.35, T = (x, y, o) => { o[0] = x * (1 + up * 0.17) - up * 3; o[1] = y * (1 + up * 0.5) + (y > 40 ? up * 60 : 0); };
      at(g, 0, cy, q.la * 0.3, 1, () => { P.collar.draw(g, K.knit, INK, T); P.collar.within(g, () => { P.ribs2.fill(g, INK, T); P.foldSh.fill(g, INK, (x, y, o) => { o[0] = x + 8; o[1] = y * (1.4 + up) + 20; }); }, T); P.fold.draw(g, K.knit, INK, T); P.fold.within(g, () => { P.ribs.fill(g, INK, T); P.foldSh.fill(g, INK, T); }, T); });
      P.fringe.fill(g, INK, fw); P.fringeLn.fill(g, K.shine, fw); P.fringeHi.fill(g, K.shine, fw);
      // the other eye. it has been there the whole time
      const other = Math.max(p.open[1] * (1 - gone), lit * 1.2); if (other > 0.05) {
        g.save(); P.fringe.clip(g, fw); dot(g, 40, -6, 46 * clamp(other * 2), 34 * clamp(other * 2), INK); g.restore();        // the shine of the hair makes room for it
        oculus(g, { x: 36, y: 4, flip: -1, s: 1.16, open: other * (1 - shut), sq: 0, ang: p.slant, tilt: 0.2, iris: (1 - lean * 0.35) * (1 - lit * 0.7) * (p.bare > 0.02 || p.cross > 0.2 ? p.iris * 1.1 : 1), look: at1(-1), lash: 1 }, tone); }
      if (p.sweat > 0.05) { const u = (t * 0.62) % 1, z = p.sweat * Math.min(1, u * 6, (1 - u) * 5); F.drop(g, -62 - 9 * Math.sin(u * 1.6), -40 + 92 * u * u, 8.5 * z, Math.PI / 2, K.eye, INK); }
      if (p.tear > 0.02) { const u = p.tear; line(g, [[-46, 16, 1], [-50, 16 + 24 * u, 3], [-49, 16 + 50 * u, 6]], INK); F.drop(g, -49, 20 + 54 * u, 9, Math.PI / 2, K.eye, INK); }
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-37, 2, 32], [36, 4, 30]], mouth: [-8, 70, Math.max(25, m.w)], chin: [-4, 104 + drop], brow: [-14, -58, 58], top: [0, -122, 84, 66], k: 1 });
    });
    if (p.over < 0.5) deskSide(g, t, s, p, K, lift);
    g.restore();
  }
  /* an eyebrow that gives out at both ends */
  function eyebrow(g, x, y, b, color) { const f = b.flip || 1, s = b.s, w = b.w, q = (px, py, wd) => { const k = (px + 4) / 30; return [x + px * s * f, y + (py + k * b.ang * 15 - b.up - 0.9 * (1 - k * k)) * s, wd * w * s]; }; line(g, [q(-37, -18, 0.6), q(-25, -27, 7.5), q(-6, -31, 11), q(12, -28, 10), q(24, -24.4, 5.4), q(33, -20.5, 0.5)], color); }
  /* a sleeve, in two halves, because a book fits between them. Black on black: the light from the window runs along the upper side */
  const upper = (g, S, E, K, z = 1) => tube(g, [[S[0], S[1], 68 * z], [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5) - 3, 64 * z], [E[0], E[1], 58 * z]], K.ink, { w: [-3, 4.4], ink: K.rim, shade: -1.3, step: 8, root: 110 });
  const fore = (g, E, W, K, z = 1) => tube(g, [[E[0], E[1], 58 * z], [lerp(E[0], W[0], 0.45), lerp(E[1], W[1], 0.45), 50 * z], [W[0], W[1], 36 * z]], K.ink, { w: [-3, 4.4], ink: K.rim, shade: -1.3, step: 8, round: 1, blunt: 0.2 });
  /* the hand on your right, or both when she holds on to the book. PEN: the quill lies between thumb and finger; a fist has it like a dagger. pen: where its feather points */
  function rightArm(g, p, K, quill) {
    const [x, y] = p.hand, a = p.wrist; if (p.clasp > 0.5) { fore(g, p.elbow, [x + 4, y + 86], K); hold(g, x, y, K.hand, { side: -1, a: -Math.PI / 2, s: 0.92, knit: K.knit, bare: 1, press: p.grip }); return; }
    if (p.quill > 0.5) { quilled(g, p, K); return; }
    fore(g, p.elbow, [x - Math.sin(a) * 27, y + Math.cos(a) * 27], K); paw(g, x, y, a, p.fingers, K.hand, { s: 0.92, side: 1, back: p.back, hid: p.back > 0.5 && (y > 4 && p.front < 0.5 || p.fingers.curl[2] > 0.6), knit: K.knit });
  }
  /* the hand with the quill. To write or to tickle it lies as a pen does, out between thumb and finger; as a dagger it goes through the fist, the back of the hand to us, the point below and the feather above. 0,0 of a grip is where the quill goes through */
  function quilled(g, p, K) {
    const s = 0.92, [x, y] = p.hand, a = p.wrist, pen = p.pen[0], fist = p.fingers.curl[0] > 0.7, S = { fill: K.hand.fill, ink: K.hand.ink, nail: K.hand.ink, hi: K.hand.fill, nails: true }, c = Math.cos(a), d = Math.sin(a), E = p.elbow;
    const u = fist ? 60 : 52, m = fist ? 1 : -1, turn = fist ? pen : pen + 0.6; let X = x - (6 * c - 92 * d) * s, Y = y - (6 * d + 92 * c) * s, W = p.hand;
    if (fist) { X = x + (4 * c + 44 * d) * s + Math.sin(pen) * (34 - u); Y = y + (4 * d - 44 * c) * s - Math.cos(pen) * (34 - u); const l = Math.hypot(E[0] - X, E[1] - Y) || 1; W = [X + (E[0] - X) / l * 62, Y + (E[1] - Y) / l * 62]; }
    const l = Math.hypot(E[0] - W[0], E[1] - W[1]) || 1, ex = (E[0] - W[0]) / l, ey = (E[1] - W[1]) / l, r = Math.cos(turn), q = Math.sin(turn), wx = (W[0] - X) / s, wy = (W[1] - Y) / s;
    fore(g, E, [W[0] + ex * 26, W[1] + ey * 26], K);
    at(g, X, Y, turn, s * m, () => (fist ? F.hold.back : F.hold.write)(g, S, { r: 4, slim: 0.9, wrist: [(wx * r + wy * q) * m, wy * r - wx * q] }, () => at(g, 0, 0, fist ? 0 : 0.6, 1.09 * m, () => { g.translate(0, -u); K.quill.draw(g); }, 1.09)), s);
    const b = Math.atan2(-ex, ey); at(g, W[0] - ex * 5, W[1] - ey * 5, b, s, () => cuff(g, K.knit, K.hand.ink, 0.75 - b));
  }
  function deskSide(g, t, s, p, K, lift) {
    const [bx, by, br] = p.book, turned = Math.cos(p.flip * Math.PI), z = p.big, S = [98, -12 + lift], sh2 = [-92, -12 + lift], arm = () => { const E = p.elbow, W = p.hand, k = p.front < 0.5 || p.clasp > 0.5 ? 0 : smooth(-34, -12, E[1]) * smooth(-30, -80, W[1]); upper(g, S, E, K); dot(g, S[0], S[1], 39, 39, INK); if (k > 0.02) line(g, [[S[0], S[1] - 6, 66 * k], [lerp(S[0], E[0], 0.55), lerp(S[1], lerp(E[1], W[1], 0.35), 0.6) - 8, 86 * k], [lerp(E[0], W[0], 0.35), lerp(E[1], W[1], 0.35), 40 * k]], INK); };        // where the light on a sleeve begins it comes out from under her hair
    const book = () => { if (by < 96) at(g, bx, by + Math.sin(t * 1.3) * 1.2, br, Math.max(0.05, Math.abs(turned)) * z, () => { if (p.leaf > 0.01) leafOver(g, p.leaf, K); (turned > 0 ? K.cover : p.end > 0.3 ? K.finis : K.spread).draw(g); }, z); };
    if (p.front < 0.5) arm(); if (p.two > 0.3 && bx < 60) { upper(g, sh2, p.elbow2, K); dot(g, sh2[0], sh2[1], 39, 39, INK); }
    if (p.over < -0.5) { rightArm(g, p, K); book(); return; } book(); if (p.front >= 0.5) arm();
    if (p.two > 0.3) { const [x, y] = p.hand2; fore(g, p.elbow2, [x - 4, y + 86], K); hold(g, x, y, K.hand, { side: 1, a: -Math.PI / 2, s: 0.92, knit: K.knit, bare: 1, press: p.grip }); }
    rightArm(g, p, K);
  }
  /* the page she is turning, as much of it as looks over the top of the cover */
  function leafOver(g, k, K) {
    const a = k * Math.PI, up = Math.sin(a), x = -Math.cos(a) * 82, y = -74 - up * 82, b = up * 30 * (k < 0.5 ? 1 : -1); g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(x * 0.2, -76 - up * 40, x * 0.5 - b, y + 4, x, y); g.lineTo(x * 0.96, y + 90); g.quadraticCurveTo(x * 0.4, -10 - up * 20, 0, 6); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = K.page; g.fill(); for (let i = 0; i < 4; i++) line(g, [[x * 0.24, -54 + i * 13 - up * 36, 0.6], [x * 0.55, -58 + i * 14 - up * 62, 2.4], [x * 0.84, y + 14 + i * 15, 0.6]], INK);
  }
  const slip = (s) => (Stage.view.side && s.mood === 'dying' ? smooth(0.14, 0.5, s.moodT) : 0);        // the last picture of a wide glass shows them without the hand on the desk, and further to the side than an arm goes: so hand and arm slip down behind the desk. 0..1
  function studentHand(g, t, s) {
    const p = P.pose(s, t); flooded(g, t, s, (K) => {
      const q = beside(112, -2, PAGE), off = clamp(Math.max(s.lift, p.two)), S = [-116, -8 + p.shoulders], view = Stage.view;
      /* they drum when she is bored, and knock back when something knocks */
      const tap = (i) => { if (p.drum < -0.5) { const k = ((t * 3.7) % 1); return i > 1 ? Math.pow(Math.max(0, Math.sin(k * Math.PI)), 2) : 0; } const k = ((t * Math.max(1, p.drum)) % 2.9) * 3.2 - (3 - i) * 0.5; return p.drum > 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
      g.save(); if (p.sink) g.translate(-p.sink * 0.5, p.sink * 0.3);
      if (off < 0.985) {
        g.save(); if (view.side) sleeveless(g, off > 0.3 ? 3e3 : q.x - 84, smooth(0, 0.08, slip(s))); else if (off > 0.3) { const y = q.y + 2; g.beginPath(); g.moveTo(-700, -700); g.lineTo(700, -700); g.lineTo(700, y - 16); g.lineTo(-700, y + 12); g.closePath(); g.clip(); }       // she takes it off the page and puts it in her lap: from here on the page is in front of it
        g.translate(0, (off < 0.32 ? -26 * Math.sin(off / 0.32 * Math.PI / 2) : lerp(-26, 128, smooth(0.32, 1, off))) + 200 * slip(s));
        if (view.side && off < 0.3) { g.fillStyle = K.ink; g.fillRect(q.x - 66, q.y - 8, 92, 60 * (1 - off / 0.3)); }      // it is dark under a hand: the hem of her jumper does not look out between two fingers
        fore(g, [q.x - 250, q.y + 12], [q.x - 98, q.y - 6], K, 0.92); hold(g, q.x, q.y, K.hand, { drum: tap, press: clamp(p.grip + s.hurt), off: off / 0.32, knit: K.knit }); g.restore();
      }
      if (p.over >= 0.5) { sleeveless(g, 3e3, 1); deskSide(g, t, s, view.side && p.front ? { ...p, hand: [p.hand[0], p.hand[1] + (edge() - 36) * smooth(-60, 20, p.hand[1])] } : p, K, p.shoulders); } g.restore();      // across the desk ends where one's view of her does, and that is where the quill goes in
    });
  }

  /* ================================================================ NIGHT
     A churchyard, and behind it the library, which has a tower. From the back to the front:
       the moon       huge and low, and the storm is combed across it. Whatever stands in front of it is black, with a thin edge of fire
       the tower      the reading room is open late
       a bare tree    others like him, waiting for their turn
       the yard       here lie the books that nobody brought back. One stone is near enough to read, and has a candle
       the wind       what was torn out of them goes by
     In round two the moon goes out behind him. A sliver of it is left on the right, that is all the light there is, and it falls on her. Round that the storm turns, with the birds and the pages in it */
  const GLOOM = { hot: '#5e0d1c', ember: '#2e0b14', accent: '#a4540f', moon: '#e5821f', deep: '#191b47', pale: '#a39878' };        // the same colors where the light does not get to
  const MOON = [40, -186, 288], STONE = (v) => v.r - 66, SPIRE = (v) => v.r - 56;
  /* strokes that run round a point, the way one cuts a night into wood */
  const round = (x, y) => (r, a) => `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`;
  /* a cloud that is being pulled across: black, its edge torn off in the direction of the wind, and inside it a little of the light it is keeping from us */
  function storm(g, q, o = {}) {
    brush(q, { rough: 2.6, dry: 0.24, step: 5 }).fill(g, C.ink); const a = q.split(' ').map((k) => k.split(',').map(Number)), off = (d, z) => a.map(([x, y, w]) => `${x},${(y + w * d).toFixed(1)},${(w * z).toFixed(1)}`).join(' ');
    for (const d of [0.34, -0.3]) feather(a.map(([x, y, w]) => `${x},${(y + w * d).toFixed(1)}`).join(' '), { n: o.n || 20, len: [26, 92], w: 7, dir: d > 0 ? 0.1 : -0.08, flat: 1 }).fill(g, C.ink);
    brush(off(-0.16, 0.34), { rough: 2, dry: 0.34, step: 6 }).fill(g, o.in || GLOOM.ember); brush(off(0.18, 0.13), { rough: 1.4, dry: 0.3, step: 6 }).fill(g, o.in || GLOOM.ember); if (o.rim) brush(off(-0.5, 0.1), { rough: 1, dry: 0.3, step: 6 }).fill(g, o.rim);
  }
  /* a tower full of books. lit: the color in its window, rim: the edge that looks at the moon */
  function tower(g, x, y, lit, glow, rim) {
    at(g, x, y, 0, 1, () => {
      const wall = blot('-44,40! -40,-60 -38,-150! -46,-154! -46,-166! -38,-170! -37,-226! -50,-232! -50,-246! 50,-246! 50,-232! 37,-226! 38,-170! 46,-166! 46,-154! 38,-150! 40,-60 46,40!', { rough: 0.9, step: 6 }); wall.fill(g, C.ink);
      const roof = blot('-54,-246! -34,-284 -16,-326 0,-376! 15,-326 34,-284 54,-246!', { rough: 0.9, step: 6 }); roof.fill(g, C.ink);
      // brick, where one still sees it
      g.save(); wall.clip(g); const Z = rnd(911); for (let r = 0; r < 27; r++) for (let i = 0; i < 6; i++) { if (Z() > 0.72 - i * 0.12) continue; const u = -38 + i * 13 + (r % 2) * 6, yy = -222 + r * 10; brush(`${u},${yy},1 ${u + 4},${yy},5 ${u + 9},${yy},1`, { rough: 0.8 }).fill(g, GLOOM.deep); } g.restore();
      g.save(); roof.clip(g); for (const q of ['-46,-246,5 -28,-282,5 -4,-360,1', '-30,-246,4 -18,-284,4 -2,-340,1', '-12,-246,4 -6,-290,3 0,-330,1', '8,-246,3 6,-284,2 2,-310,.6']) brush(q, { rough: 1, dry: 0.3 }).fill(g, GLOOM.deep); g.restore();
      for (const q of ['-43,30,1 -39,-60,4 -37,-148,3.4', '-45,-156,2 -45,-164,3 -38,-169,1', '-36,-172,1 -36,-200,3.4 -36,-226,1', '-49,-234,2 -49,-244,3.4 -40,-262,4 -20,-316,2.6 -1,-372,.8']) brush(q, { rough: 0.9 }).fill(g, rim);
      // the reading room: a pointed window, and shelves up to the top of it
      const arch = (x0, y0, w, h) => `${x0 - w},${y0}! ${x0 - w},${y0 - h * 0.6} ${x0 - w * 0.6},${y0 - h * 0.86} ${x0},${y0 - h}! ${x0 + w * 0.6},${y0 - h * 0.86} ${x0 + w},${y0 - h * 0.6} ${x0 + w},${y0}!`;
      blot(arch(2, -174, 20, 54), { rough: 0.5 }).fill(g, rim); blot(arch(3, -175, 18, 50), { rough: 0.5 }).fill(g, C.ink); const room = blot(arch(3, -177, 15, 45), { rough: 0.4 }); room.fill(g, lit); g.save(); room.clip(g);
      dot(g, 1, -188, 11, 13, glow); g.fillStyle = C.ink; for (const sy of [-177, -192, -206]) { g.fillRect(-14, sy - 2, 34, 3); for (let u = -13; u < 18;) { const w = 2.4 + 2.6 * Z(), h = 6 + 5 * Z(); if (Math.abs(u) > 4) g.fillRect(u, sy - h, w, h); u += w + 1 + (Z() < 0.2 ? 4 : 0); } } g.fillRect(2, -230, 2.6, 60); g.restore();
      for (const [wx, wy, k] of [[-10, -96, 1], [17, -40, 0.8]]) { blot(arch(wx, wy, 8 * k, 30 * k), { rough: 0.4 }).fill(g, GLOOM.accent); g.fillStyle = C.ink; g.fillRect(wx - 1.2, wy - 30, 2.4, 32); g.fillRect(wx - 9, wy - 13, 18, 2.4); }
    });
  }
  /* where a book lies. text: two lines of it, if it is near enough */
  function stone(g, x, y, k, turn, kind, rim) {
    at(g, x, y, turn, k, () => { const q = [`-30,30! -29,-50! -22,-70 0,-82 22,-70 29,-50! 30,30!`, `-7,30! -7,-34! -26,-34! -26,-50! -7,-50! -7,-78! 8,-78! 8,-50! 26,-50! 26,-34! 8,-34! 8,30!`, `-27,30! -27,-70! -18,-70! 0,-88! 18,-70! 27,-70! 27,30!`][kind], f = blot(q, { rough: 1.2 }); f.fill(g, rim); g.save(); f.clip(g); g.translate(3.4 / k, 2 / k); f.fill(g, C.ink); g.restore(); });
  }
  /* the one that can be read. The candle on it does what it can */
  function headstone(g, x, read) {
    at(g, x, 0, 0.035, 1, () => {
      blot('-64,40! -62,-70 -52,-106 -24,-122 4,-126 32,-120 56,-102 64,-66 66,40!', { rough: 1 }).fill(g, C.ink); const f = blot('-54,40! -53,-66 -44,-96 -20,-111 4,-114 28,-109 48,-94 55,-64 56,40!', { rough: 1.1 }); f.fill(g, GLOOM.pale); g.save(); f.clip(g);
      blot('-60,-130! 60,-130! 52,-82 30,-58 -4,-50 -36,-62 -54,-84!', { rough: 1 }).fill(g, C.pale); feather('-50,-80 -34,-62 -4,-50 28,-58 50,-80', { n: 20, len: [8, 30], w: 8, dir: Math.PI / 2, flat: 1 }).fill(g, C.pale);
      blot('60,-130! 36,-92 44,-50 32,-20 40,40! 80,40!', { rough: 1 }).fill(g, C.ink); feather('38,-92 44,-50 32,-20 38,20', { n: 16, len: [8, 26], w: 7, dir: Math.PI, flat: 1 }).fill(g, C.ink); feather('-50,6 -10,0 40,6', { n: 16, len: [8, 26], w: 8, dir: -Math.PI / 2, flat: 1 }).fill(g, C.ink);
      for (const q of ['-54,-40,1 -42,-44,3 -38,-34,2.4 -30,-32,.6', '-20,-112,1 -16,-102,3 -22,-94,.6']) brush(q, { rough: 1 }).fill(g, C.ink); g.restore();
      if (read) { say(g, 'THE', -6, -79, 27, -0.02, C.ink, 'Thick'); say(g, 'END', -6, -48, 31, 0.01, C.ink, 'Thick'); }         // on a narrow phone his bill would be in front of half of it
      form('-20,-112! -19,-136! -8,-137! -7,-112! -2,-106 -14,-100 -25,-106!', { w: [1.4, 3], rough: 0.5 }).draw(g, C.pale, C.ink); blot('-11,-134! -6,-134! -5,-108! -12,-106!', { rough: 0.4 }).fill(g, GLOOM.pale);
    });
  }
  /* bare, and there are some in it already. tip: how far it reaches into the picture */
  function bareTree(g, x, d, birds, rim) {
    const q = (list, c, dx = 0) => { for (const s of list) brush(s.split(' ').map((k) => { const [a, b, w] = k.split(',').map(Number); return `${(x + d * a + dx).toFixed(1)},${b},${w}`; }).join(' '), { rough: 1.7, step: 5 }).fill(g, c); };
    const limbs = ['-34,10,60 -14,-110,38 -24,-200,30 -8,-290,22 -12,-420,12', '-20,-176,22 18,-226,13 56,-240,8 92,-268,4 104,-292,1', '52,-238,7 78,-234,4 100,-216,1', '18,-226,8 30,-262,5 26,-290,1', '-10,-278,16 24,-316,10 64,-330,6 104,-362,2', '24,-316,7 30,-352,4 54,-380,1', '60,-330,5 84,-318,3 102,-322,.8'];
    q(limbs, rim, d * 2.6); q(limbs, C.ink); for (const s of ['-22,-60,1 -8,-120,5 -16,-190,1', '-34,-20,1 -22,-110,4 -28,-170,1']) q([s], GLOOM.ember);
    for (const [a, b, k, o] of birds) { g.save(); g.translate(x + d * a, b); g.scale(d * k, k); crow(g, 0, o, { ink: C.ink, eye: C.accent, rim: C.hot, sheen: C.deep }); g.restore(); }
  }
  function paintNight(g, mode, v) {
    const R = v.r, Z = rnd(57 + mode), P = mode ? round(0, -190) : round(MOON[0], MOON[1]), arc = (r, a0, a1, w, c, o) => brush(`${P(r, a0)},.4 ${P(r, lerp(a0, a1, 0.3))},${w} ${P(r, lerp(a0, a1, 0.7))},${w * 0.8} ${P(r, a1)},.4`, o || { rough: 0.8, step: 7 }).fill(g, c), ray = (a, r0, r1, w, c) => brush(`${P(r0, a)},${w} ${P(lerp(r0, r1, 0.5), a + 0.01)},${w * 0.56} ${P(r1, a + 0.02)},.4`, { rough: 0.9, step: 8 }).fill(g, c), near = (r, a, x0) => { const x = x0 + Math.cos(a) * r, y = (mode ? -190 : MOON[1]) + Math.sin(a) * r; return Math.abs(x) < R + 40 && y > v.t - 40 && y < 20; };
    seed(123000 + mode * 300); g.fillStyle = C.ink; g.fillRect(-500, -520, 1000, v.b + 560);
    if (!mode) {
      const [mx, my, mr] = MOON;
      // what the moon does to the sky round it
      for (let r = mr + 11, n = 0; r < mr + 260; r += 9 + n * 0.34, n++) for (let a = Z() * 0.3; a < TAU;) { const l = (30 + 110 * Z()) / r; if (near(r, a + l / 2, mx) && Z() < 0.97 - n * 0.026) arc(r + 3 * Z(), a, a + l, (n < 5 ? 6.4 : 5) * (0.6 + 0.6 * Z()), n < 2 ? C.hot : n < 6 ? GLOOM.hot : n < 11 ? GLOOM.ember : '#15163a'); a += l + (6 + 22 * Z()) / r; }
      dot(g, mx, my, mr, mr, C.accent); g.save(); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.clip();
      // it has seen better days
      for (const q of ['120,-330! 170,-340 214,-318 206,-286 170,-276 132,-292', '214,-236! 262,-250 300,-226 292,-190 250,-178 222,-200', '20,-300! 60,-310 84,-294 66,-272 30,-276', '-120,-330! -60,-350 -20,-330 -50,-300 -110,-300', '230,-130! 270,-140 290,-112 262,-92 232,-104']) { blot(q, { rough: 2 }).fill(g, GLOOM.moon); feather(q.replace(/!/g, ''), { n: 12, len: [8, 30], w: 7, dir: 0.5, flat: 1 }).fill(g, GLOOM.moon); }
      const rim = []; for (let a = -0.9; a < 1.3; a += 0.12) rim.push(P(mr + 1, a)); for (const [len, w, c] of [[[24, 70], 12, GLOOM.moon], [[8, 34], 9, GLOOM.accent]]) for (let i = 0; i + 6 < rim.length; i += 5) feather(rim.slice(i, i + 7).join(' '), { n: 15, len, w, dir: Math.PI - 0.9 + (i + 3) * 0.12 + 0.1, flat: 1 }).fill(g, c); g.restore();
      // the storm
      storm(g, '-440,-338,20 -240,-324,34 -60,-332,26 70,-322,13 150,-326,1', { n: 26 }); storm(g, '150,-352,1 230,-334,18 320,-338,40 450,-330,46', { rim: GLOOM.hot }); storm(g, '-440,-250,26 -340,-242,34 -250,-252,18 -170,-240,2', { n: 16 }); storm(g, '206,-262,1 262,-266,13 340,-258,30 450,-262,34', { rim: GLOOM.hot, n: 14 }); storm(g, '120,-108,1 210,-118,11 290,-108,26 450,-116,30', { in: GLOOM.hot, n: 16 });
      tower(g, SPIRE(v), -40, C.accent, C.pale, C.accent);
      // the yard
      blot(`-500,-70 -300,-58 -100,-44 80,-46 ${R - 170},-56 ${R - 90},-68 ${R},-62 500,-76! 500,40! -500,40!`, { rough: 2 }).fill(g, C.ink); feather(`60,-46 ${R - 170},-54 ${R - 90},-66 ${R + 20},-64`, { n: 54, len: [6, 19], w: 3.6, dir: -Math.PI / 2 + 0.2, flat: 1 }).fill(g, C.ink);
      for (const [x, y, k, a, kind] of [[R - 214, -46, 0.42, -0.1, 0], [R - 186, -50, 0.5, 0.05, 1], [R - 158, -50, 0.62, 0.12, 2], [R - 132, -48, 0.78, -0.12, 0]]) stone(g, x, y, k, a, kind, C.accent);
      for (const q of [`${R - 230},-30,1 ${R - 150},-34,5 ${R - 90},-28,1`, `${R - 190},-16,1 ${R - 120},-18,5 ${R - 50},-12,1`]) brush(q, { rough: 1.6, dry: 0.4 }).fill(g, GLOOM.ember); g.fillStyle = C.ink; g.fillRect(-500, 16, 1000, v.b + 60); if (!v.side) headstone(g, STONE(v), R > 330); feather(`${R - 150},30 ${R + 30},30`, { n: 40, len: [12, 34], w: 6, dir: -Math.PI / 2 + 0.16, flat: 1 }).fill(g, C.ink); g.fillRect(-500, 28, 1000, v.b + 60);
      if (R > 320) bareTree(g, -R + 4, 1, [[46, -243, 0.52, { look: 0.9, down: 0.3 }], [78, -331, 0.36, { look: 0.6, down: 0.8 }], [88, -236, 0.3, { look: 0.9, tilt: -0.2 }]], GLOOM.hot);
      return;
    }
    // what is left of it: a ring, and all the light on the right
    const mr = R > 330 ? 326 : 298, side = (a) => 0.5 + 0.5 * Math.cos(a + 0.35);
    for (let i = 0; i < 150; i++) { const a = i / 150 * TAU + 0.03 * Z(), k = side(a); if (!near(mr - 70, a, 0)) continue; ray(a, mr - 130, mr + 40 + 150 * Z() * (0.3 + k), 15, GLOOM.ember); } for (let i = 0; i < 170; i++) { const a = i / 170 * TAU + 0.03 * Z(), k = side(a); if (k > 0.3 && near(mr - 90, a, 0)) ray(a, mr - 130, mr - 50 + (40 + 110 * Z()) * k, 13, GLOOM.hot); }
    for (let i = 0; i < 170; i++) { const a = i / 170 * TAU + 0.03 * Z(), k = side(a); if (k > 0.34 && near(mr - 90, a, 0)) ray(a, mr - 130, mr - 40 + (30 + 74 * Z()) * k, 11, C.hot); }
    g.save(); g.beginPath(); g.arc(0, -190, mr + 2, 0, TAU); g.arc(-38, -178, mr - 6, 0, TAU, true); g.clip(); g.fillStyle = C.accent; g.fillRect(0, -520, 500, 560); g.restore(); { const q = []; for (let a = -1.05; a < 0.62; a += 0.14) q.push(P(mr + 1, a)); for (let i = 0; i + 4 < q.length; i += 3) feather(q.slice(i, i + 5).join(' '), { n: 11, len: [5, 26], w: 6, dir: -1.05 + (i + 2) * 0.14, flat: 1 }).fill(g, C.accent); brush([-0.75, -0.55, -0.35, -0.15].map((a, i) => `${P(mr - 3, a)},${[0.6, 4.6, 4.6, 0.6][i]}`).join(' '), { rough: 0.6 }).fill(g, C.pale); }
    // and the storm goes round it
    for (const [r, a0, a1, w] of [[mr + 24, -2.9, -2.1, 24], [mr + 62, -2.3, -1.2, 30], [mr + 40, -0.95, -0.5, 15], [mr + 78, -0.62, 0.16, 26], [mr + 30, 0.05, 0.42, 13], [mr + 56, 2.9, 3.5, 30]]) { const n = 5, q = Array.from({ length: n }, (_, i) => `${P(r + i * 7, lerp(a0, a1, i / (n - 1)))},${(w * Math.sin((i + 0.35) / (n - 0.3) * Math.PI)).toFixed(1)}`).join(' '); brush(q, { rough: 2.4, dry: 0.26, step: 5 }).fill(g, C.ink); arc(r + 9, lerp(a0, a1, 0.2), lerp(a0, a1, 0.7), w * 0.16, GLOOM.ember, { rough: 1.6, dry: 0.3, step: 6 }); for (let i = 0; i < 7; i++) { const u = a0 + (a1 - a0) * Z(), d = (Z() - 0.5) * w * 1.5; arc(r + d + 10, u, u + 0.16 + 0.16 * Z(), 4.6, C.ink); } }
    if (R > 320) bareTree(g, -R - 2, 1, [], GLOOM.hot);      // and nobody is sitting in it any more
    g.fillStyle = C.ink; g.fillRect(-500, -26, 1000, v.b + 60);
  }
  function buildNight() {
    seed(123600); N = { sprites: [] };
    // three beats of a crow's wing. facing right, about 80 across
    const wing = ['-14,-2! -30,-30 -34,-60! -22,-50! -16,-66! -8,-50! 0,-60! 6,-34 14,-4!', '-16,-2! -44,-14 -66,-20! -52,-8! -62,-2! -42,2! -44,10! -20,8 10,2!', '-14,2! -24,24 -20,48! -10,36! -4,46! 2,32! 10,38! 12,16 12,0!'], far = ['6,-6! 14,-34 30,-54! 30,-40! 40,-42! 32,-26! 20,-4!', '8,-6! 34,-20 56,-16! 44,-10! 50,-4! 24,0!', '4,4! 16,22 32,32! 26,20! 34,16! 18,2!'];
    N.crow = [1, 0].flatMap((awake) => wing.map((w, k) => { const b = blot('-46,10! -30,2 -16,-8 6,-12 20,-15 30,-11! 46,-6! 30,-3 18,6 0,11 -20,9 -34,14!', { rough: 0.6 }), n = blot(w, { rough: 0.6 }), f = blot(far[k], { rough: 0.6 }); const sp = F.sprite((g) => { f.fill(g, C.ink); b.fill(g, C.ink); n.fill(g, C.ink); if (awake) dot(g, 23, -10, 3.4, 3.4, C.pale); }, [-70, -70, 60, 54], { still: true }); N.sprites.push(sp); return sp; }));
    // what the wind has got hold of: 0 near, 1 further away
    N.sheet = [[C.pale, GLOOM.pale], [GLOOM.pale, '#5d5648']].map(([lit, low], k) => { const sp = F.sprite((g) => { seed(123700 + k * 20); const f = form('-22,-27! -4,-32 20,-25! 17,0 25,25! 4,21 -19,31! -26,4', { w: [1.4, 3.4], rough: 0.9 }); f.draw(g, lit, C.ink); f.within(g, () => { blot('8,-40! 2,-8 10,40! 40,40! 40,-40!', { rough: 0.8 }).fill(g, low); feather('8,-34 2,-8 9,32', { n: 9, len: [5, 15], w: 5, dir: Math.PI, flat: 1 }).fill(g, low); for (let i = 0; i < 4; i++) scrawl(g, -17, i === 3 ? 2 : 14, -17 + i * 11, 8, C.ink, 31 + k * 9 + i); }); }, [-32, -38, 32, 38], { still: true }); N.sprites.push(sp); return sp; });
    L.sky = Stage.crisp((g, v) => paintNight(g, 0, v), 0); L.fire = Stage.crisp((g, v) => paintNight(g, 1, v));
  }
  /* flap 0..1 through one beat of the wings: up, level, down, level. asleep: a crow that is a part of him keeps its eyes shut */
  const flier = (g, x, y, a, k, flap, left, asleep) => at(g, x, y, a, left ? -k : k, () => N.crow[[0, 1, 2, 1][Math.floor(((flap % 1) + 1) % 1 * 4)] + (asleep ? 3 : 0)].draw(g), k);
  function world(g, t, s) {
    const e = s.enraged;
    if (L.fire.dirty && (e > 0 || s.hp < 0.7)) L.fire.paint();
    lay(g, e > 0.5 ? L.fire : L.sky);
    const R = Stage.view.r, slow = s.calm ? 0.3 : 1;
    if (e < 0.5) {
      const a = t * 0.34, z = Math.sin(a); flier(g, 146 + Math.cos(a) * 104, -290 + z * 34, -z * 0.3, 0.7 + 0.24 * z, t * 2.2, z > 0);        // one of them is always about. Above his bill: between the two halves of it a crow is a crumb
      for (let i = 0; i < 2; i++) { const u = (t * slow * 0.075 + i * 0.47) % 1; at(g, lerp(R + 50, -R - 50, u), -286 + i * 62 + Math.sin(u * 17 + i) * 22, Math.sin(t * 1.9 * slow + i * 2) * 0.9 + u * 5, 0.62 + 0.2 * i, () => N.sheet[1 - i].draw(g)); }
      if (!Stage.view.side) { const f = noise1(t * 8, 9) * slow, x = STONE(Stage.view) - 9, y = -147; F.drop(g, x + f, y, 10 + f * 1.6, Math.PI / 2 + f * 0.3, C.accent, C.ink); dot(g, x + f * 0.6, y + 2.6, 3, 4.4, C.pale); }
      return;
    }
    // round him, and the nearer they are the faster
    for (let i = 0; i < 5; i++) { const a = -t * slow * (0.5 + 0.06 * (i % 3)) + i * 1.26, r = 316 + 62 * hash(i * 9), x = Math.cos(a) * r, y = -190 + Math.sin(a) * r * 0.62; if (Math.abs(x) > R + 30 || y > 20) continue; at(g, x, y, t * slow * (1.3 + hash(i)) + i, 0.74 + 0.4 * Math.cos(a), () => N.sheet[Math.cos(a) > 0.2 ? 0 : 1].draw(g)); }
    for (let i = 0; i < 5; i++) { const a = t * slow * (0.6 + i * 0.05) + i * 1.26, r = 300 + 60 * hash(i * 7), z = Math.sin(a); flier(g, Math.cos(a) * r, -190 + z * r * 0.56, 0, 0.72 + 0.3 * z, t * 2.6 + i * 0.37, z > 0); }
  }

  /* ================================================================ RAVEN
     Head space: 0,0 is the middle of the eye, which hangs at scene -84,-236. Bill space: 0,0 is the hinge, x runs out along the bill.
       x y turn size        the head                     open   0..1 of the bill           tongue   lead [x, y, weight] looks somewhere else
       lid [top, bottom]    slant (+ angry)              brow   [up, slant]                crest  0..1 hackles up
       ruff 0..1 pages bristle, shed 0..1 they leave
       wing [x, y] wrist, elbow, aim spread curl of the feathers          span 0 a hand .. 1 the whole wing is open. It is one arm: a hand or a cloak, never both
       over 1 the head comes down over the page          near 1 the hand is in front of the bill          page 1 one of his own pages in the bill, .. 2 on its way down
       note 0..1 a correction      bent 0..1 the bill, like a nail      pluck 0..1 he has left without his feathers      sweat 0..1      chatter 0..1
       sit  [x, y] of the reader in the eye, rise 0..1 she stands up, close 0..1 her nose is on the glass, wick 0..1 her candle */
  const plumes = (y) => y + F.below(y, 196);                            // a wing in the air, and every feather of it under the bar at the top
  const BIRD = {
    rest: {
      x: 0, y: 0, turn: 0, size: 1, open: 0.04, lid: [0.25, 0.06], slant: 0.32, brow: [0, 0.08], crest: 0, ruff: 0, shed: 0, wing: [134, -18], aim: -0.8, spread: 0.72, curl: -0.26, elbow: [150, 62], span: 0,
      over: 0, near: 0, page: 0, sit: [0, 0], rise: 0, close: 0, wick: 1, grip: 0, sink: 0, stare: 1, lead: [0, 0, 0], tongue: 0, note: 0, bent: 0, pluck: 0, sweat: 0, chatter: 0, lean: 0, wink: 0,
    },
    idle: (mt, t) => ({ x: noise1(t * 0.21, 51) * 6, brow: [noise1(t * 0.3, 52) * 2, 0.08], wing: [134 + noise1(t * 0.24, 53) * 4, -18 + noise1(t * 0.31, 54) * 4], aim: -0.8 + noise1(t * 0.27, 55) * 0.05 }),
    // ---- what he does when nobody does anything. See NIGHTLY
    /* he has stopped blinking. so has she */
    lean: { x: 20, y: 12, turn: 0.06, size: 1.13, lean: 1, lid: [0.05, 0.02], slant: 0.2, brow: [5, 0.05], open: 0.14, rise: 1, close: 1, lead: [0.02, 0.2, 1], stare: 0, wing: [140, -10] },
    /* he pulls out a page, reads his own handwriting, and lets it go */
    preen: (mt, t) => { const down = smooth(0.1, 0.4, mt) * (1 - smooth(0.62, 0.8, mt)), read = smooth(0.7, 0.9, mt) * (1 - smooth(2.3, 2.5, mt)); return {
      x: -10 * down - 6 * read, y: 38 * down - 10 * read, turn: 0.62 * down - 0.1 * read, open: mt < 0.45 ? 0.2 * smooth(0.1, 0.3, mt) : mt > 2.32 ? 0.34 * (1 - smooth(2.5, 2.8, mt)) : 0.1, page: mt < 0.5 ? 0 : mt < 2.34 ? 1 : 1 + (mt - 2.34) / 0.56, lead: read > 0.5 ? [0.85, 0.5 + 0.12 * (Math.floor(mt * 4) % 3), 0.95] : [0.3, 0.9, down], lid: [read > 0.5 ? 0.12 : 0.3, 0.1], brow: [mt > 1.7 && mt < 2.4 ? 16 : 2, mt > 1.7 ? -0.2 : 0.08], stare: 0, ruff: 0.3 * down,
    }; },
 
 

    // ---- what you do to him
    /* a dry little cough of a laugh, behind the feathers, so as not to be rude */
    smug: (mt, t) => { const h = Math.abs(Math.sin(mt * 8.5)) * (mt % 1.7 < 1.05 ? 1 : 0.1); return {
      x: -6, y: -8 - h * 6, turn: -0.17 - h * 0.035, open: 0.1 + h * 0.22, lid: [0.36, 0.3], slant: -0.16, brow: [13, -0.16], crest: 0.1, wing: [142, -84 - h * 6], aim: -1.02, spread: 0.62, curl: -0.28, elbow: [176, 40], sit: [0, h * 2], stare: 0, near: 1,
    }; },
    /* bends over your page as if it were handwriting, and scratches his chin with one feather */
    think: (mt, t) => { const k = Math.max(0, Math.sin(t * 2.4)); return {
      x: -20, y: 2, turn: 0.27, open: 0.16, lid: [0.16, 0.12], slant: 0.12, brow: [12, -0.1], lead: [0.55, 0.85, 0.9], wing: [116, -62 - k * 7], aim: -0.56, spread: 0.34, curl: -0.12, elbow: [182, 40], stare: 0, near: 1,
    }; },
    /* that was HIS perch */
    rattled: (mt, t) => { const pop = track(mt, [[0, 0], [0.05, -0.8], [0.15, 1, true], [0.28, 0.7], [1.4, 0.55]]); return {
      x: -10, y: -16 * pop, turn: -0.14 * pop + Math.sin(t * 36) * 0.01, size: 1 - 0.02 * pop, open: 0.42 + 0.1 * pop + Math.sin(t * 25) * 0.06, lid: [mt < 0.06 ? 0.7 : -0.05, -0.05], slant: -0.2, brow: [24 + 4 * pop, -0.26], crest: clamp(pop + 0.3), ruff: clamp(pop + 0.3),
      wing: [172 + Math.sin(t * 41) * 2, -122], aim: 0.02, spread: 1.4, curl: -0.12, elbow: [196, 20], sit: [0, -2], rise: 1, close: 1, stare: 0, tongue: 1, near: 1,
    }; },
    /* the plumage jumps; the bird is a little slower. underneath he is mostly goose pimples */
    hurt: (mt, t, s) => { const f = birdHit(mt, s), hold = 0.36 + 0.26 * f, k = smooth(hold, hold + 0.1, mt), z = 1 - k, wob = Math.sin((mt - 0.1) * 34) * Math.exp(-Math.max(0, mt - 0.1) * 5) * (mt > 0.1 ? 1 : 0), rock = Math.exp(-mt * 7) * Math.cos(mt * 28); return {
      x: -16 - 14 * f * z + rock * 8, y: 14 * z - 6 - 10 * rock, turn: -0.14 - 0.1 * f - 0.05 * rock, size: 0.98, open: lerp(0.3, 0.62 + 0.2 * f, z), lid: [lerp(0.5, -0.05, z), lerp(0.2, -0.05, z)], slant: -0.3, brow: [lerp(8, 24 + 12 * f, z), -0.34], crest: 1, ruff: 0.9, pluck: z * (1 + 0.12 * rock), bent: (0.5 + 0.4 * f + 0.16 * wob) * (1 - 0.6 * smooth(0.1, 0.4, mt - hold)),
      wing: [178 + rock * 12, -86 - 16 * f * z], aim: 0.5 + 0.2 * rock, spread: 1.5, curl: 0.3, elbow: [186, 20], sit: [0, -2], rise: 1, close: 1, stare: 0, tongue: 1,
    }; },
    /* he would like to revise his statement */
    dread: (mt, t) => ({ x: -28, y: -6, turn: -0.13 + Math.sin(t * 34) * 0.008, open: 0.13, lid: [-0.05, -0.05], slant: -0.24, brow: [22, -0.3], crest: 0.8, ruff: 0.7, note: 1, wing: [182, -48], aim: 0.6, spread: 1.1, curl: 0.2, elbow: [178, 40], sit: [0, -2], rise: 1, close: 1, stare: 0 }),
    /* the cloak goes up. the bill comes down. somebody in there has stopped reading */
    windup: (mt, t) => { const k = smooth(0.1, 0.9, mt), q = Stage.calm ? 0 : k; return {
      x: -30 + Math.sin(t * 39) * 1.6 * q, y: 16 + 8 * k, turn: 0.1 + 0.05 * k, size: 1.05 + 0.03 * k, open: 0.08 + 0.05 * Math.sin(t * 30) * q, lid: [0.4, 0.2], slant: 0.62, brow: [-10, 0.24], crest: 0.6, ruff: 0.5, span: 1, wing: [152 + Math.sin(t * 43) * 2 * q, plumes(-206 - 10 * k)], aim: 0.1, spread: 1.05, curl: -0.3, elbow: [176, -96], sit: [0, -4], rise: 1, stare: 0, grip: 1,
    }; },
    /* rears, then the whole neck comes over the edge of the desk. MURDER.hit is the same instant */
    attack: (mt) => ({
      x: track(mt, [[0, -30], [0.27, -48], [0.4, 6, 1], [0.74, 2], [1.2, 0]]), y: track(mt, [[0, 24], [0.27, -10], [0.4, 52, 1], [0.46, 46], [0.52, 52], [0.74, 46], [1.2, 0]]), turn: track(mt, [[0, 0.15], [0.27, -0.52], [0.4, 0.34, 1], [0.74, 0.3], [1.2, 0]]), size: track(mt, [[0, 1.08], [0.27, 1], [0.4, 1.17, 1], [0.74, 1.14], [1.2, 1]]),
      open: track(mt, [[0, 0.08], [0.27, 0.9], [0.4, 1.1, 1], [0.74, 0.95], [1.05, 0.05]]), lid: [track(mt, [[0.2, 0], [1.2, 0.3]]), 0], slant: 0.4, brow: [-2, 0.16], crest: 1, ruff: 1, over: mt > 0.3 && mt < 0.95 ? 1 : 0, tongue: 1, rise: 1, stare: 0, grip: 1,
      span: track(mt, [[0, 1], [0.27, 1.1], [0.42, 0.75, 1], [0.74, 0.7], [1.15, 0]]), wing: track(mt, [[0, [152, plumes(-216)]], [0.27, [168, plumes(-240) - 8]], [0.4, [214, -96], 1], [0.74, [210, -84]], [1.2, [134, -18]]]), aim: track(mt, [[0, 0.1], [0.27, -0.2], [0.4, 2.1, 1], [0.74, 1.9], [1.2, -0.8]]), spread: 1.05, curl: 0.1, elbow: track(mt, [[0, [176, -96]], [0.27, [184, -120]], [0.4, [160, -120], 1], [1.2, [150, 62]]]),
    }),
    /* the word. you know the word */
    roar: (mt, t) => ({
      x: -44, y: 26 + Math.sin(t * 40) * 2, turn: -0.12 + Math.sin(t * 4) * 0.05, size: 0.94, open: 1.5 + Math.sin(t * 27) * 0.07, lid: [0.02, 0.05], slant: 0.44, brow: [2, 0.16], crest: 1, ruff: 1, span: 1.05, wing: [152, plumes(-196) + 5 + Math.sin(t * 13) * 5], aim: 0.2 + Math.sin(t * 13) * 0.05, spread: 1.25, curl: 0.1, elbow: [170, -80], rise: 1, close: 1, stare: 0, grip: 1, tongue: 1,
    }),
    /* one last remark. the head goes down on the page like a dropped book, and somebody blows out the candle */
    dying: (mt, t) => { const k = smooth(0.36, 1.05, mt), thud = Math.sin(clamp((mt - 0.6) * 5) * Math.PI) * (mt < 0.8 ? 1 : 0), late = smooth(1.35, 3, mt); return {
      x: track(mt, [[0, -24], [0.34, -30], [0.6, 14, 1], [3, 26]]), y: track(mt, [[0, -14], [0.34, -26], [0.6, 40, 1], [0.7, 32], [0.8, 40], [3, 44]]), turn: track(mt, [[0, -0.3], [0.34, -0.5], [0.6, 0.42, 1], [0.7, 0.36], [0.8, 0.42], [3, 0.52]]), open: track(mt, [[0, 0.4], [0.2, 1], [0.34, 0.9], [0.6, 0.05, 1], [0.66, 0.34], [0.8, 0.1]]), lid: [track(mt, [[0, -0.05], [0.34, 0], [0.62, 0.3, 1], [1.1, 0.42], [2.4, 0.74]]), 0.05], slant: -0.36, brow: [16 - 6 * k, -0.34], crest: 0.7 * (1 - k), ruff: 0.6 * (1 - k), shed: smooth(0.6, 3, mt), tongue: mt < 0.5 ? 1 : 0,
      wing: track(mt, [[0, [176, -150]], [0.34, [186, -196]], [0.62, [196, -26], 1], [3, [170, 10]]]), aim: track(mt, [[0, -0.2], [0.34, -0.7], [0.62, 1.5, 1]]), spread: 0.9, curl: 0.5, elbow: track(mt, [[0, [190, -10]], [0.62, [150, 40], 1]]), sit: [0, 0], rise: 1 - late, wick: mt > 1.02 ? 0 : 1, sink: 150 * late * late, stare: 0, grip: 1 - k,
    }; },
    /* somebody has corrected him. In ink. The bill is open and nothing comes out of it, and he holds his pages closed like a dressing gown */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.08, 1, true], [0.19, 0.3], [0.28, 0.46], [0.38, 0.4]]), off = smooth(1.3, 1.6, mt); return {
      x: -22 + 52 * j, y: -12 + 40 * j, turn: -0.12 + 0.36 * j, size: 1.01, open: mt < 0.12 ? 0.7 : 0.44, tongue: 1, lid: [-0.05, -0.05], slant: -0.3, brow: [26, -0.36], crest: 0.9 * Math.exp(-mt * 3.4), ruff: 0.55 * Math.exp(-mt * 4), lead: [0.95, 0.3, 0.95], rise: 1, close: 1, sit: [5, 0], stare: 0, grip: 1,
      wing: [track(mt, [[0, 150], [0.12, 172, true], [0.4, 84]]), track(mt, [[0, -30], [0.12, -96, true], [0.4, -36]])], aim: track(mt, [[0, -0.4], [0.12, 0.4, true], [0.4, -1.24]]), spread: track(mt, [[0, 0.7], [0.12, 1.5, true], [0.4, 0.8]]), curl: -0.2, elbow: [164, 44],
    }; },
  };
  const BIRD_PARTS = { eyes: ['lead', 'sit'], lids: ['lid', 'slant', 'brow', 'rise', 'close', 'wink', 'sweat', 'wick', 'lean'], head: ['x', 'y', 'turn', 'size'], bill: ['open', 'tongue', 'bent', 'chatter'], plume: ['crest', 'ruff', 'pluck'], prop: ['page', 'note'], wing: ['wing', 'elbow', 'span'], quills: ['aim', 'spread', 'curl'], rest: ['shed', 'over', 'near', 'grip', 'sink', 'stare'] };
  /* a bird does not ease. It is here, and then it is there, and only the feathers take their time */
  const BIRD_WHEN = {
    all: { eyes: [0, 0.05, 0, 0], lids: [0, 0.1, 0.1, 0], head: [0.03, 0.22, 0.2, 0.24], bill: [0.05, 0.16, 0.3, 0], plume: [0.05, 0.26, 0.3, 0], prop: [0.05, 0.34, 0.3, 0.1], wing: [0.05, 0.34, 0.14, 0.12], quills: [0.1, 0.34, 0.3, 0.1], rest: [0, 0.12, 0, 0] },
    lean: { any: [0, 1.1, 0, 0, 1], lids: [0.7, 0.3, 0.1, 0], quills: [0, 0.4, 0, 0] }, hurt: { any: [0, 0.045, 0, 0], wing: [0.03, 0.14, 0.2, 0], quills: [0.05, 0.2, 0.3, 0] }, rattled: { any: [0, 0.05, 0, 0], wing: [0.05, 0.2, 0.24, 0], quills: [0.08, 0.24, 0.3, 0] }, dread: { any: [0.04, 0.2, 0.2, 0.14], lids: [0, 0.05, 0, 0] },
    windup: { wing: [0, 0.62, 0.1, 0.2], quills: [0.12, 0.6, 0.2, 0.1], head: [0.04, 0.4, 0.1, 0.24] }, attack: { any: [0, 0.07, 0, 0] }, roar: { any: [0, 0.16, 0.2, 0.2], wing: [0, 0.26, 0.2, 0] }, dying: { any: [0, 0.12, 0, 0] }, crossed: { any: [0, 0.035, 0, 0] },
  };
  const NIGHTLY = [[5.4, 3.6, 'lean'], [12, 2.9, 'preen'], [19.4, 3.6, 'lean'], [26, 2.9, 'preen']], NIGHT = 30;
  /* what is loaded on the page. L 0..1: a glance, a bill that will not keep still, and then he is as far away as his feet allow and has hold of his pearls */
  function flutter(p, L, t, name) {
    if (name !== 'idle' && name !== 'smug' && name !== 'think') return p;
    const a = smooth(0.1, 0.32, L), b = smooth(0.4, 0.64, L), c = smooth(0.72, 1, L), look = Math.max(a * F.beat(t, lerp(2.5, 1.5, b), lerp(0.6, 0.9, b), 0.06, 0.1), c);
    if (b > 0) p = F.mix(p, { open: 0.07, lid: [0.02, 0], slant: -0.2, brow: [p.brow[0] + 14, -0.24], page: 0, stare: 0, chatter: 1, crest: 0.25 }, b);
    if (c > 0) p = F.mix(p, { x: -40, y: -14, turn: -0.2, size: 0.95, crest: 0.55, ruff: 0.5, wing: [80, -40], aim: -1.2, spread: 0.72, curl: -0.2, elbow: [164, 44], rise: 1, close: 1 }, c);
    return { ...p, lead: F.mix(p.lead, [0.35, 0.95, 0.95], look), turn: p.turn + 0.09 * look * (1 - c), sweat: b, wing: c > 0 ? [p.wing[0] + Math.sin(t * 33) * 1.2 * c, p.wing[1]] : p.wing };
  }
  /* and in the second round: the reader. She has finished the book, and she comes out of him by the front door. Scene space, but x y are how far her head is from its place.
     One hand has come all the way out and holds your page. The other one has its claws in his upper bill, or in the air. That is two, and there are no more: it never was his foot
       x y turn size, out   0 inside .. 1 leaning over you       eye, other: the one behind the fringe     sq ang iris brow mouth gloom fly bare lead cross: as in KID
       gape                 how far his bill is open: 1 wider than it was meant to be, 0 as wide as she needs it, -1 nearly shut        over 0..1 she hangs out over the lower half of it
       free 0..1            the claws let go of the bill: at [x, y] the wrist, wrist where it points, fingers, back, bow [x, y] how the elbow hangs
       shut 0..1            the bill closes over her
       off 0..1             the long arm comes home and helps to push       tap 0 still, 1 bored */
  const reachOut = (x) => (Stage.view.side ? Math.min(x, (Stage.view.r - 50) / 1.08) : x);       // across, your page begins where the picture ends
  const HER = {
    rest: {
      x: 0, y: 0, turn: -0.07, size: 1, out: 0.45, eye: 1.2, other: 0, sq: 0, ang: 0.02, iris: 0.62, wink: 0, brow: [9, -0.2], gloom: 0, fly: 0, bare: 0, cross: 0, lead: [0, 0, 0], lean: 0, sweat: 0, mouth: { w: 34, l: -9, r: -15, top: 5, open: 5, skew: 0.2, tooth: 9, low: 0, grit: 1, tongue: 0, lip: 6 },
      gape: 0, over: 0, free: 0, at: [110, -131], wrist: 0.77, fingers: F.hand.claw, back: 1, bow: [6, 0], off: 0, press: 0, tap: 1, note: 0, shut: 0,
    },
    idle: (mt, t) => ({ x: noise1(t * 0.22, 61) * 6, turn: -0.07 + noise1(t * 0.19, 62) * 0.05, brow: [9 + noise1(t * 0.3, 63) * 3, -0.2], out: 0.45 + noise1(t * 0.17, 64) * 0.06 }),
    /* further out than anybody ought to be able to lean */
    lean: { x: 0, y: -8, turn: 0.05, size: 1.04, out: 1.02, eye: 1.3, other: 1.25, lean: 1, lead: [0, 0.22, 1], iris: 0.4, brow: [14, -0.15], mouth: { w: 48, l: -22, r: -28, top: 6, open: 13 }, gape: 0.25, tap: 0 },
    /* he says what she says. She has him by the bill, and it opens and shuts */
    puppet: (mt, t) => { const k = mt < 2.2 ? Math.max(0, Math.sin(mt * 14)) : 0; return { x: 4, y: 4, turn: 0.08, out: 0.5, eye: 0.7, sq: 0.45, lead: [0.42, -0.85, 0.95], brow: [14, -0.24], mouth: { w: 26, l: -5, r: -14, top: 4, open: 6 + 8 * k, grit: 0.4 }, gape: mt < 2.2 ? 1.5 * k - 0.8 : 0, tap: 0 }; },
    /* where were we */
    read: (mt, t) => ({ x: -10, y: 8, turn: -0.12, out: 0.38, eye: 0.62, lead: [-0.6 + (Math.floor(mt * 4.2) % 4) * 0.34, 0.85, 0.95], brow: [mt > 1.6 ? 18 : 2, -0.1], mouth: { w: 22, l: 0, r: mt > 1.6 ? -13 : -2, top: 3, open: 3, grit: 1 }, tap: 0 }),
    smug: (mt, t) => { const h = Math.abs(Math.sin(mt * 8.5)) * (mt % 1.7 < 1.05 ? 1 : 0.1); return { x: -4, y: -h * 5, turn: -0.2 - h * 0.04, out: 0.5 + h * 0.08, eye: 0.62, sq: 0.55, iris: 0.8, brow: [15, -0.3], mouth: { w: 42, l: -18, r: -24, top: 6, open: 12 + h * 12, grit: 1 - h }, gape: h * 0.2, tap: 0 }; },
    think: (mt, t) => ({ x: 6, y: -2, turn: 0.12, out: 0.25, eye: 0.8, iris: 0.8, brow: [16, -0.1], lead: [-0.5, -0.95, 0.9], mouth: { w: 16, l: 2, r: -3, top: 3, open: 1, skew: 0.8, grit: 0, tooth: 0 }, free: 1, at: [96 + Math.sin(t * 2.4) * 3, -46], wrist: -0.42, fingers: POINT, back: 0, bow: [70, 8], tap: 0 }),
    rattled: (mt, t) => { const pop = track(mt, [[0, 0], [0.05, -0.6], [0.15, 1, true], [0.28, 0.8], [1.4, 0.7]]); return { y: 74 * pop, turn: 0.04 + Math.sin(t * 34) * 0.01, out: lerp(0.45, 0.1, clamp(pop)), eye: mt < 0.06 ? 0.2 : 1.36, other: 1.2, iris: 0.3, brow: [26, -0.6], mouth: { w: 20, l: 8, r: 8, top: 0, open: 14 }, gape: -1.5 * pop, press: 1, tap: 0 }; },
    hurt: (mt, t, s) => { const f = birdHit2(mt, s), hold = 0.36 + 0.26 * f, z = 1 - smooth(hold, hold + 0.1, mt), rock = Math.exp(-mt * 7) * Math.cos(mt * 28); return { x: -10 - 12 * f * z + rock * 6, y: 4 - 8 * rock, turn: 0.12 + 0.1 * f + 0.05 * rock, out: 0.5 * z + 0.2, eye: 1.36, other: 1.3 * z, iris: 0.26, cross: 0.2 * z, brow: [22, -0.5], bare: z, fly: 0.8, lead: [0.05, -0.8, 0.8], mouth: { w: 42, l: 6 + 3 * f, r: 4 + 3 * f, top: -6, open: 28 + 12 * f, low: 12, tooth: 12 }, gape: track(mt, [[0, -0.2], [0.05, -1.2, true], [0.12, -0.85], [hold, -0.7], [hold + 0.16, 0.25], [hold + 0.4, 0]]), press: 1, tap: 0 }; },
    dread: (mt, t) => ({ x: -16, y: 10, turn: -0.06, out: 0.3, eye: 1.32, other: 1.2, iris: 0.3, brow: [24, -0.6], mouth: { w: 18, l: 8, r: 7, top: 0, open: 11 }, gape: -0.3, free: 1, at: [122 + Math.sin(t * 35) * 1.5, -78], wrist: 0.05, fingers: { curl: [0.6, 0.66, 0.7, 0.76], spread: 0.3, thumb: 0.7, tuck: 0.5, lean: 0 }, back: 0, bow: [56, 20], press: 1, tap: 0, note: 1 }),
    windup: (mt, t) => { const k = smooth(0.1, 0.9, mt), q = Stage.calm ? 0 : k; return { x: 2, y: -6, turn: 0.1, out: 0.5 + 0.5 * k, eye: 1, other: 1, sq: 0.3, ang: 0.8, iris: 0.42, brow: [-6, 0.8], gloom: k, fly: 0.35 * k, mouth: { w: 46, l: -16, r: -20, top: 3, open: 16 }, gape: 0.35 * k, free: 1, at: [reachOut(184) + Math.sin(t * 43) * 2 * q, -186 - 14 * k], wrist: 0.3 - 0.14 * k, fingers: F.hand.claw, back: 0, bow: [58, 34], press: 1, tap: 0 }; },
    /* she draws back, and then she is out over your page with everything she has got, and goes in again before he can shut it */
    attack: (mt) => { const v = Stage.view, side = v.side, hit = side ? [Math.min(128, v.r - 112), -150] : [168, -6], a = side ? 2.35 : 2.8, x = side ? -8 : 26, y = side ? -20 : 22; return {
      x: track(mt, [[0, 2], [0.27, -20], [0.4, x, 1], [0.74, x * 0.9], [1.2, 0]]), y: track(mt, [[0, -6], [0.27, -24], [0.4, y, 1], [0.46, y - 6], [0.52, y], [0.74, y - 4], [1.06, -4], [1.2, 0]]), turn: track(mt, [[0, 0.1], [0.27, 0.3], [0.4, -0.16, 1], [1.2, -0.06]]), out: track(mt, [[0, 1], [0.27, 0.5], [0.4, 1.2, 1], [0.74, 1.1], [1.06, 0.4], [1.2, 0.45]]), over: track(mt, [[0, 0], [0.29, 0], [0.38, 1], [0.76, 1], [1.08, 0]]), gape: track(mt, [[0, 0.35], [0.27, 0.5], [0.4, 1.1, 1], [0.76, 1], [1.12, 0]]), eye: 1.25, other: 1.2, ang: 0.7, iris: 0.4, brow: [2, 0.7], gloom: track(mt, [[0.2, 1], [0.32, 0]]), fly: 1, mouth: { w: 40, l: -6, r: -8, top: -6, open: track(mt, [[0, 16], [0.27, 26], [0.4, 54, 1], [0.8, 40], [1.2, 8]]), tooth: 12, low: 8, tongue: 1, grit: 0 },
      free: 1, at: track(mt, [[0, [reachOut(184), -200]], [0.27, [reachOut(196), -214]], [0.4, hit, 1], [0.74, [hit[0] - 2, hit[1] - 4]], [1.2, [122, -140]]]), wrist: track(mt, [[0, 0.16], [0.27, -0.06], [0.4, a, 1], [0.74, a], [1.2, 0.8]]), fingers: F.hand.claw, back: track(mt, [[0.27, 0], [0.4, 1, 1]]), bow: track(mt, [[0, [58, 34]], [0.27, [58, 30]], [0.4, [52, -10], 1], [0.74, [52, -10]], [1.2, [20, 14]]]), press: 1, tap: 0,
    }; },
    /* and he has to say it with her: she pushes with both hands */
    roar: (mt, t) => ({ x: 6, y: -6 + Math.sin(t * 26) * 2, turn: -0.12 + Math.sin(t * 5) * 0.06, out: 0.95, eye: 1.32, other: 1.3, ang: 0.5, iris: 0.3, brow: [10, 0.4], fly: 1, mouth: { w: 42, l: -6, r: -8, top: -8, open: 62 + Math.sin(t * 27) * 5, tooth: 13, low: 9, tongue: 1, grit: 0 }, gape: 0.8 + Math.sin(t * 26) * 0.06, off: 1, press: 1, tap: 0 }),
    dying: (mt, t) => { const k = smooth(0.36, 1.05, mt), late = smooth(1.35, 3, mt), puff = mt > 0.86 && mt < 1.1; return { x: 0, y: 6 + 20 * late, turn: track(mt, [[0, 0.1], [0.5, -0.2], [0.9, -0.12]]), out: lerp(0.5, -0.35, late), eye: lerp(1.2, 0.62, k) - 0.3 * late, ang: -0.7, iris: 0.8, brow: [20, -0.7], mouth: puff ? { w: 9, l: 1, r: 1, top: -3, open: 11, tooth: 0, grit: 0 } : { w: 15, l: 7, r: 7, top: 0, open: 4 + 16 * (1 - k), tooth: 0, grit: 0 }, tap: 0, off: smooth(0.7, 1.05, mt), shut: track(mt, [[0, 0], [1.28, 0], [1.38, 1, 1], [1.44, 0.9], [1.5, 1]]) }; },
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.09, 1, true], [0.2, 0.42], [0.3, 0.56], [0.42, 0.5]]); return { x: -20 + 44 * j, y: -8 + 28 * j, turn: -0.1 + 0.34 * j, out: 0.4, eye: 1.24, other: 1.2, iris: 0.62, cross: smooth(0.12, 0.3, mt), brow: [18, -0.36], fly: 0.7 * Math.exp(-mt * 6), lead: [0, 0.6, 0.95], mouth: { w: 13, l: 7, r: 3, top: 0, open: mt < 0.12 ? 10 : 0.6, skew: -0.7, grit: 0, tooth: 0 }, gape: track(mt, [[0, -0.6], [0.12, 0.5, true], [0.36, 0]]), free: 1, at: [track(mt, [[0, 140], [0.12, reachOut(182), true], [0.36, reachOut(160)]]), track(mt, [[0, -140], [0.12, -190, true], [0.36, -128]])], wrist: 0.1, fingers: mt < 0.16 ? F.hand.open : { ...POINT, curl: [0.62 * smooth(1.35, 1.62, mt), 0.95, 1, 1] }, back: 0, bow: [50, 34], press: 1, tap: 0 }; },
  };
  const HER_PARTS = { eyes: ['lead', 'cross'], lids: ['eye', 'other', 'sq', 'ang', 'iris', 'wink', 'brow', 'gloom', 'sweat', 'lean'], mouth: ['mouth'], head: ['x', 'y', 'turn', 'size', 'out'], hair: ['fly', 'bare'], arm: ['at', 'wrist', 'back', 'bow', 'note'], grip: ['free'], fingers: ['fingers'], jaw: ['gape'], second: ['off', 'press', 'tap', 'over', 'shut'] };
  const HER_WHEN = {
    all: { eyes: [0, 0.08, 0, 0], lids: [0.02, 0.15, 0.12, 0], mouth: [0.06, 0.2, 0.18, 0], head: [0.04, 0.34, 0.16, 0.14], hair: [0.02, 0.2, 0, 0], arm: [0.05, 0.34, 0.12, 0.1], fingers: [0.1, 0.22, 0.2, 0], jaw: [0.02, 0.18, 0.2, 0], grip: [0.05, 0.28, 0, 0], second: [0, 0.2, 0, 0] },
    lean: { any: [0, 1.3, 0, 0, 1], lids: [0.9, 0.2, 0.1, 0], mouth: [0.6, 1, 0, 0, 1] }, hurt: { any: [0, 0.045, 0, 0] }, rattled: { any: [0, 0.05, 0, 0] }, dread: { any: [0.04, 0.24, 0.18, 0.12], lids: [0, 0.06, 0, 0] }, windup: { arm: [0, 0.5, 0.12, 0.2], grip: [0, 0.4, 0, 0], head: [0.04, 0.4, 0.1, 0.24] }, attack: { any: [0, 0.07, 0, 0] }, roar: { any: [0, 0.16, 0.2, 0] }, dying: { any: [0, 0.12, 0, 0] }, crossed: { any: [0, 0.035, 0, 0] },
  };
  const WITCHING = [[5.4, 3.7, 'lean'], [11.6, 2.8, 'puppet'], [17.4, 2.7, 'read'], [23, 3.7, 'lean'], [29.4, 2.8, 'puppet']], DAWN = 34.6;
  /* she is not afraid of you. It is only that she would rather be inside, with both hands on something */
  function shudder(h, L, t, name) {
    if (name !== 'idle' && name !== 'smug' && name !== 'think') return h;
    const a = smooth(0.1, 0.32, L), b = smooth(0.4, 0.64, L), c = smooth(0.72, 1, L), look = Math.max(a * F.beat(t, lerp(2.7, 1.7, b), lerp(0.7, 1.1, b), 0.08, 0.12), c);
    if (b > 0) h = F.mix(h, { sq: 0.05, eye: 1.2, brow: [20, -0.4], mouth: { w: 34, l: -8, r: -8, top: 4, open: 9, skew: 0, tooth: 9, grit: 1 }, tap: 0 }, b);
    if (c > 0) h = F.mix(h, { x: -4, y: 54, turn: -0.1, size: 0.96, out: 0.02, iris: 0.36, other: 1.1, free: 0, gape: -0.95, off: 1, press: 1 }, c);
    return { ...h, lead: F.mix(h.lead, [0.2, 0.95, 0.95], look), sweat: b };
  }
  const EYE = [-84, -236], HINGE = [72, 44], BILL = 0.27, BK = 0.9;

  function buildRaven() {
    seed(125000); V = { pose: cast(BIRD, BIRD_PARTS, BIRD_WHEN, { arc: { wing: [0.22, 60, -30] }, day: [NIGHTLY, NIGHT], asleep: (s) => s.enraged > 0.5, nerves: flutter }), her: cast(HER, HER_PARTS, HER_WHEN, { arc: { at: [0.18, 40, 60] }, day: [WITCHING, DAWN], nerves: shudder, wide: (a, b, m) => (m === 'smug' || m === 'think' || m === 'puppet' || m === 'read') && Math.abs(a.turn - b.turn) > 0.08 }), look: F.gaze(260), sprites: [], coat: [weight(2.6, 0.24), weight(2.9, 0.26), weight(2.2, 0.22)], slip: weight(3.2, 0.28), hang: [weight(2.2, 0.3), weight(1.7, 0.26)], fan: weight(3, 0.26) };
    const bake = (draw, box, o = {}) => { const s = F.sprite(draw, box, { still: true, ...o }); s.late = o.late; V.sprites.push(s); return s; };
    // the head: everything sweeps back from the bill
    const head = '92,10! 84,-44 46,-82 6,-98! -8,-88 -44,-118! -48,-96 -92,-122! -90,-94 -140,-104! -128,-78 -178,-74! -156,-52 -206,-34! -174,-20 -222,20! -178,28 -214,76! -174,72 -186,112! -120,116 -30,110 44,92 92,60';
    V.head = blot(head, { rough: 0.9, step: 6 });
    V.sheen = all(['-20,-74,1 -70,-86,12 -118,-74,1', '-64,-46,1 -110,-54,13 -150,-42,1'], brush);       // two feathers catch the light. All the others are night
    // and behind them a great many that do not: a dry brush, from the eye backwards
    V.plume = all(['-58,-62,.6 -96,-74,7 -140,-66,.6', '-78,-98,.6 -108,-104,6 -136,-98,.6', '-36,-100,.6 -62,-106,6 -88,-112,.6', '-70,-34,.6 -116,-42,8 -168,-26,.6', '-120,-58,.6 -156,-62,6 -186,-46,.6', '-72,-8,.6 -124,-12,8 -180,8,.6', '-66,20,.6 -118,20,8 -172,38,.6', '-130,0,.6 -172,8,6 -206,20,.6', '-58,46,.6 -108,52,8 -158,70,.6', '-122,38,.6 -160,48,6 -194,66,.6', '-40,70,.6 -84,82,7 -130,92,.6', '-10,84,.6 -52,98,6 -96,104,.6', '30,82,.6 -4,96,5 -36,102,.6'], brush, { rough: 1, dry: 0.16, step: 11 });
    // the bill. a scythe that went to university
    V.up = form('-26,-84! 30,-96 96,-92 164,-74 224,-40 264,8 282,72! 258,34 222,8 176,-8 110,-12 50,-8 0,2!', { w: [2, 6], shade: 1.2, rough: 0.6 });
    V.upLit = blot('-10,-86! 34,-92 98,-88 162,-70 220,-36 258,10 276,56! 244,4 200,-30 146,-50 88,-58 30,-56 -10,-50!', { rough: 0.8 });
    V.upHi = brush('40,-80,.8 162,-62,10 252,18,.8'); V.upComb = comb(feather('264,46 240,2 198,-31 146,-50 88,-58 34,-56', { n: 24, len: [8, 24], w: 7, dir: -Math.PI * 0.72, flat: 1 }), brush('70,-82,.5 130,-76,2.6 176,-58,.5', { rough: 0.8, dry: 0.3 }), brush('120,-60,.5 176,-36,3 222,2,.5', { rough: 1, dry: 0.3 }));        // horn: the dark is combed up into the light
    V.low = form('-14,-4! 60,0 130,6 206,22! 150,40 90,50 30,50 -24,40!', { w: [2, 6], shade: 1.4, rough: 0.6 });
    V.lowLit = blot('46,34! 80,40 124,36 178,23! 130,25 84,27!', { rough: 0.6 });
    V.lowComb = all(['60,37,.5 96,35,3 134,30,.5', '92,42,.5 124,34,2.6 160,27,.5'], brush, { rough: 1, dry: 0.3 });
    V.tongue = form('16,4! 60,-8 104,-16 138,-15 152,-8! 141,-5! 150,0! 122,6 80,11 24,14!', { w: [1.6, 3.6] });
    V.nares = blot('38,-68! 54,-74 78,-66! 56,-61!');
    V.tuft = blot('-60,-92! -20,-98 14,-88! 6,-80 40,-72! 18,-66 60,-52! 22,-50 52,-34! 14,-34 40,-14! 0,-18 14,2! -40,16 -70,-40', { rough: 0.8 });
    V.tuftLn = brush('-34,-46,.8 4,-46,6 44,-32,.8');
    // where the bill comes out of the skin, for the moment when there is nothing else to see: so that it grows there and is not plugged in
    V.gape = blot('-46,-104! -8,-102 14,-94! 2,-84 20,-74! 4,-64 18,-50! 0,-40 14,-26! -4,-16 6,0! -20,10 -50,8!');
    // the brow is a ledge of feathers. What light there is lies on top of it
    V.brow = blot('-72,2! -62,-26 -30,-50 14,-55 58,-44 112,-6! 82,-12! 70,-8! 58,-22 40,-21! 24,-31 2,-29! -14,-20 -30,-23! -42,-10 -56,-10!', { rough: 0.7 });
    V.browLit = blot('-66,-8! -54,-30 -26,-49 14,-53 56,-43 92,-21! 52,-33 14,-41 -20,-38 -46,-24!', { rough: 0.6 });
    // body
    const back = '-470,120! -470,-30 -436,-116! -424,-84 -392,-160! -378,-122 -338,-196! -322,-158 -280,-218! -258,-172 -210,-200 -120,-160 0,-120 70,-70 104,-10 112,90!';
    V.back = blot(back, { step: 6 }); V.behind = bake((g) => {
      V.back.fill(g, C.ink); g.save(); V.back.clip(g); const Z = rnd(417); for (const [x, y, a, l, c] of [[-432, -86, 2.2, 70, C.deep], [-388, -130, 2.1, 66, C.deep], [-330, -168, 2, 60, C.deep], [-276, -186, 1.9, 60, C.deep], [-420, -30, 2.3, 70, GLOOM.deep], [-370, -76, 2.2, 74, GLOOM.deep], [-318, -112, 2.1, 72, GLOOM.deep], [-262, -132, 2, 70, GLOOM.deep], [-210, -150, 1.9, 60, GLOOM.deep], [-340, -30, 2.2, 70, GLOOM.deep], [-280, -64, 2.1, 72, GLOOM.deep], [-226, -90, 2, 70, GLOOM.deep]]) for (let i = 0; i < 3; i++) { const b = a + (i - 1) * 0.16, m = l * (0.8 + 0.4 * Z()), X = x + (i - 1) * 9, Y = y + 6 * Z(); brush(`${X},${Y},.6 ${X + Math.cos(b) * m * 0.5},${Y + Math.sin(b) * m * 0.5},${7 - i * 1.4} ${X + Math.cos(b + 0.16) * m},${Y + Math.sin(b + 0.16) * m},.6`, { rough: 1, dry: 0.3 }).fill(g, c); } g.restore();
    }, [-474, -222, 116, 124]);
    // torn pages
    const cut = ['-26,-14! 26,-16! 36,50 27,96! 16,84! 5,122! -8,98! -20,112! -36,44', '-28,-14! 28,-14! 34,40 36,92! 22,80! 12,104! 0,90! -14,124! -24,96! -37,50', '-24,-14! 27,-14! 38,46 30,100! 20,88! 4,112! -4,96! -18,120! -30,88! -36,40', '-28,-14! 24,-14! 36,44 34,86! 24,78! 14,116! 2,94! -12,108! -26,88! -35,40'];
    const leaf = (g, kind, far) => {
      const f = form(cut[kind], { w: [1.8, 5], shade: 0.6, seed: 125300 + kind }), pen = C.ink, sc = (x0, x1, y, i) => scrawl(g, x0, x1, y, 11, pen, 60 + kind * 20 + i);
      f.draw(g, far ? GLOOM.pale : C.pale, C.ink);
      f.within(g, () => {
        // his own handwriting, and somebody has been over it in red
        for (let i = 0; i < 6; i++) { const y = 10 + i * 16; if (kind === 1 && i > 1 && i < 5) continue; sc(-22, i % 3 === 2 ? 4 : 17, y, i); if (!far && (i + kind) % 4 === 1) brush(`-25,${y + 1},1 -4,${y - 3},3 17,${y},1`, { rough: 1 }).fill(g, C.hot); }
        if (kind === 1) at(g, -3, 60, -0.1, 1, () => { say(g, 'OVER', 0, -9, 20, 0, far ? GLOOM.hot : C.hot, 'Thick'); say(g, 'DUE', 0, 9, 20, 0, far ? GLOOM.hot : C.hot, 'Thick'); });
        blot('27,-20! 19,130! 60,130! 60,-20!', { seed: 125340 + kind }).fill(g, C.ink); feather('26,-6 22,60 19,116', { n: 15, len: [4, 15], w: 7, dir: Math.PI + 0.2, flat: 1, seed: 125350 + kind }).fill(g, C.ink); feather('-34,-12 0,-12 30,-12', { n: 10, len: [10, 30], w: 9, dir: Math.PI / 2 + 0.16, flat: 1, seed: 125360 + kind }).fill(g, C.ink);
      });
    };
    V.leaf = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => bake((g) => leaf(g, k % 4, k > 3), [-44, -22, 46, 130], { late: true }));       // 4 to 7 hang further back, where the light does not get to
    // x, y, turn, size, kind. back row first
    V.leaves = [[-190, -78, 0.5, 1.1, 3], [-124, -58, 0.26, 1.14, 0], [-58, -46, 0.06, 1.14, 3], [6, -48, -0.14, 1.12, 0], [62, -62, -0.34, 1.04, 2],
      [-158, -120, 0.42, 1.08, 0], [-92, -104, 0.18, 1.12, 2], [-26, -100, -0.02, 1.12, 1], [36, -110, -0.26, 1.04, 0],
      [-126, -158, 0.36, 0.92, 2], [-62, -146, 0.1, 0.96, 0], [2, -148, -0.14, 0.94, 3]];
    // one flight feather, a little the worse for wear. Four of them are fingers, a short one is a thumb, and the big ones are a cloak
    V.quill = form('-6,8! -13,-26 -17,-62! -11,-58! -16,-82 -9,-116 3,-138! 12,-108 15,-80! 9,-76! 15,-66 12,-28 6,8!', { w: [0.9, 2.6], rough: 0.5, step: 8 });
    V.quillLit = blot('-6,2! -11,-28 -13,-56! -8,-54! -12,-80 -7,-112 1,-131! 1,-84 -1,-34 0,2!', { rough: 0.6, step: 8 });
    V.palm = form('-23,22! -33,8 -31,-14! -21,-8! -19,-34! -8,-20! -1,-46! 9,-22! 19,-36! 21,-12! 32,-20! 34,6 24,22! 0,30', { w: [0.8, 2.6], shade: -2.3, rough: 0.5, step: 6 });
    V.palmLit = all(['-20,14,1 -24,-4,7 -20,-26,1', '-5,14,1 -4,-8,9 -1,-38,1', '12,13,1 15,-6,8 19,-29,1'], brush);
    V.great = bake((g) => { form('-10,10! -20,-60 -25,-118! -19,-112! -24,-160 -14,-230! -6,-222! 2,-262! 14,-210 21,-150! 15,-144! 20,-120 15,-50 8,10!', { w: [1.6, 4], rough: 0.9 }).draw(g, C.ink, C.ink); blot('-9,-2! -16,-60 -19,-106! -14,-104! -18,-160 -10,-222! -3,-160 -3,-70 -1,-2!', { rough: 0.8 }).fill(g, C.deep); for (const [y, l] of [[-34, 1], [-88, 0.6], [-134, 1], [-196, 0.7]]) line(g, [[-20, y + 12 * l, 3], [-11, y - 4 * l, 2.2], [-3, y - 30 * l, 0.4]], C.ink); }, [-32, -270, 30, 18], { late: true });
    V.note = bake((g) => {
      form('-98,-16! -30,-10 40,-18 100,-12! 94,50 102,112! 62,106 42,120! 10,110 -22,124! -50,112 -96,118! -102,50', { w: [3, 7], shade: 0.7, rough: 1 }).draw(g, C.pale, C.ink); say(g, 'NEVER', 0, 40, 45, -0.02, C.ink, 'Thick'); say(g, 'MIND', 0, 82, 45, 0.02, C.hot, 'Thick');
    }, [-112, -28, 112, 134], { still: true, late: true });
    const ring = (str, every, k) => { const q = sample(pts(str), true, 6), N2 = normals(q, true), out = []; for (let i = 0; i < q.length; i += every) out.push([q[i][0], q[i][1], N2[i][0] * k, N2[i][1] * k]); return out; };
    // the foot: three toes over the edge, and a claw on each that has never been cut
    V.toe = [[[-6, -50], [-46, -50], [-76, -26], [-84, 6], 1], [[0, -48], [-2, -36], [-5, -14], [-8, 12], 1], [[6, -50], [42, -48], [66, -24], [70, 6], -1]];
    V.claw = form('-10,-12! -15,6 -13,26 3,58! 9,38 13,14 10,-12!', { w: [0, 0], rough: 0.4 }).inn; V.clawRim = blot('-10,-12! -15,6 -13,26 3,62! 13,40 17.4,14 13,-12!', { rough: 0.4 });
    // and the leg it belongs to: a thigh in feather trousers. It comes up from behind the edge, bends at the knee, and only the shin has nothing on
    V.thigh = form('-330,300! -330,60 -306,-22 -262,-80 -204,-116 -146,-130 -92,-132 -50,-122! -62,-108 -36,-100! -60,-95 -46,-81! -70,-82 -66,-62! -86,-72 -92,-48! -104,-62 -124,-34! -120,-8 -128,30 -132,300!', { w: [2, 4.6], shade: 1, rough: 0.5 });
    V.thighLit = ['-290,0,1 -246,-66,9 -190,-102,14 -136,-115,10 -88,-117,1', '-276,70,1 -246,-2,8 -200,-52,10 -150,-76,1', '-216,60,1 -196,4,7 -158,-34,1', '-136,-92,1 -104,-94,7 -74,-78,1'].map((q) => brush(q));
    // the bill is of horn: unless somebody bends it, each half is one picture
    V.bills = [bake((g) => { V.low.draw(g, C.ink, C.ink); V.lowLit.fill(g, C.deep); V.lowComb.fill(g, C.ink); }, [-34, -14, 216, 62]), bake((g) => { V.up.draw(g, C.ink, C.ink); V.upLit.fill(g, C.deep); V.upComb.fill(g, C.ink); V.upHi.fill(g, C.pale); V.nares.fill(g, C.ink); V.tuft.fill(g, C.ink); V.tuftLn.fill(g, C.deep); }, [-84, -110, 294, 84])];
    // PHASE TWO, straight at you. Scene space. Everything on him is the same on both sides, so only his right half is written down: from the top of the middle to the bottom of it
    const twin = (str) => { const a = str.trim().split(/\s+/); return a.concat(a.filter((q) => parseFloat(q) !== 0).reverse().map((q) => (q[0] === '-' ? q.slice(1) : '-' + q))).join(' '); }, both = (list, make, o) => all(list.concat(list.map((q) => q.split(' ').map((k) => (k[0] === '-' ? k.slice(1) : '-' + k)).join(' '))), make, o);
    const star = twin('0,-536! -16,-488 -28,-452! -52,-480 -84,-502! -74,-452 -72,-408! -90,-424 -112,-438! -102,-396 -98,-350! -112,-374 -138,-406! -131,-372 -133,-344! -154,-368 -190,-400! -180,-366 -179,-338! -204,-354 -244,-378! -228,-350 -220,-328! -250,-336 -294,-354! -266,-318 -248,-290! -286,-290 -346,-312! -310,-266 -272,-240! -318,-232 -382,-246! -336,-204 -284,-184! -332,-170 -396,-172! -346,-134 -288,-120! -330,-100 -384,-84! -330,-64 -274,-58! -300,-34 -330,4! -270,60! 0,60!');
    seed(125500); V.star = blot(star, { rough: 0.9, step: 6 }); V.starLit = both(['-218,-186,1 -262,-200,10 -330,-216,1', '-272,-146,1 -312,-152,9 -362,-158,1', '-270,-88,1 -306,-86,8 -350,-80,1'], brush);
    V.flare = [-1, 1].map((d) => bake((g) => {        // every spike of him is a feather with a shaft. They never change, so they are pictures, one for each side: the middle is behind the bill. On the right they have the last of the moon on them
      g.save(); V.star.clip(g); const Z = rnd(733 + d); seed(125520 + d * 10);
      for (const [tx, ty] of [[84, -502], [112, -438], [138, -406], [190, -400], [244, -378], [294, -354], [346, -312], [382, -246], [396, -172], [384, -84], [330, 4]]) {
        const x = d * tx, cx = d * 40, cy = -170, L = Math.hypot(x - cx, ty - cy), ux = (x - cx) / L, uy = (ty - cy) / L, P = (u, v, w) => `${(cx + ux * L * u - uy * v).toFixed(1)},${(cy + uy * L * u + ux * v).toFixed(1)},${w}`, up = d * -1;
        for (let i = 0; i < 9; i++) { const u = 0.6 + i * 0.042, l = (19 - i * 1.7) * (0.8 + 0.4 * Z()); for (const e of [-1, 1]) brush(`${P(u, e * 1, 0.6)} ${P(u + 0.035, e * l * 0.5, 3.4)} ${P(u + 0.085, e * l, 0.5)}`, { rough: 0.7, step: 5 }).fill(g, e === up ? (d > 0 ? C.deep : GLOOM.deep) : GLOOM.deep); }
        brush(`${P(0.56, 0, 0.8)} ${P(0.78, 0, 4)} ${P(0.97, 0, 0.6)}`, { rough: 0.8, dry: 0.2 }).fill(g, C.deep); if (d > 0) brush(`${P(0.8, 11 * up, 0.6)} ${P(0.9, 6.4 * up, 3.8)} ${P(0.995, 0.6 * up, 0.5)}`, { rough: 0.7 }).fill(g, ty < -60 && ty > -400 ? C.accent : C.hot); else brush(`${P(0.82, 10 * up, 0.6)} ${P(0.91, 6 * up, 2.8)} ${P(0.99, 0.6 * up, 0.5)}`, { rough: 0.7 }).fill(g, GLOOM.hot);
      }
      g.restore(); V.starLit.fill(g, C.deep);
    }, d < 0 ? [-402, -420, -128, 30] : [128, -420, 402, 30]));
    V.rise2 = blot(twin('0,-60! -200,-60 -282,-72! -288,-44 -346,-64! -350,-26 -410,-36! -414,4 -470,0! -470,80! 0,80!'), { step: 6 });
    V.ledge = both(['-118,-306! -160,-330 -210,-330 -262,-312! -244,-300 -252,-286! -234,-284 -226,-270! -200,-280 -164,-280 -126,-262!'], blot); V.ledgeLit = both(['-134,-276! -164,-292 -204,-294 -244,-292! -232,-286 -224,-278! -196,-286 -164,-284!'], blot);
    V.maw = form(twin('0,-310 -60,-290 -112,-246 -164,-184 -218,-116! -160,-60 -90,-20 0,-6'), { w: [3, 3], rough: 0.5 });
    // the light comes from your right here too. On the left the roof of his mouth is as good as black, and all along the edge the upper half throws its shadow on it
    V.mawDim = comb(blot('-214,-116! -161,-183 -109,-244 -58,-287 4,-306! -6,-250 -44,-208 -74,-150 -92,-96 -110,-36! -158,-62!', { rough: 1 }), feather('-110,-40 -92,-96 -74,-150 -44,-208 -6,-250', { n: 18, len: [12, 44], w: 11, dir: 0.14, flat: 1 }));
    V.eaves = comb(feather('-238,-112 -198,-142 -154,-192 -108,-244 -68,-280 -36,-302', { n: 30, len: [16, 56], w: 11, dir: 1.02, flat: 1 }), feather('36,-302 68,-280 108,-244 154,-192 198,-142 238,-112', { n: 30, len: [10, 40], w: 10, dir: Math.PI - 1.02, flat: 1 }));
    V.topComb = comb(feather('-164,-184 -144,-208 -104,-254 -64,-288', { n: 17, len: [8, 30], w: 8, dir: -Math.PI + 0.72, flat: 1 }), feather('64,-288 104,-254 144,-208 164,-184', { n: 17, len: [6, 22], w: 7, dir: -0.72, flat: 1 }), feather('-32,-306 -27,-272 -14,-246', { n: 7, len: [6, 16], w: 6, dir: -0.5, flat: 1 }));
    V.throat = blot(twin('0,-150 -60,-142 -92,-110 -104,-70 -96,-34 0,-10'), { rough: 0.8 });
    // the upper half, seen from below the tip: a gable with a ridge down the middle and a hook at the end of it. Past the nostrils the light lies on both roofs
    const roof = '0,-440! -46,-400 -88,-342 -130,-268 -176,-192 -240,-108! -198,-138 -154,-188 -108,-240 -68,-276 -36,-298! -33,-268 -18,-238 0,-214!'; V.top = blot(twin(roof));
    V.topLit = all(['-7,-430! -50,-378 -92,-316 -134,-244 -180,-178 -222,-122! -186,-156 -144,-208 -104,-254 -64,-286 -30,-310! -27,-272 -8,-240!', '18,-430! 50,-378 92,-316 134,-244 180,-178 222,-122! 186,-156 144,-208 104,-254 64,-286 36,-306! 20,-330 16,-380'], blot);
    V.hook = brush('-37,-299,1 -34,-268,3 -18,-237,3.8 0,-212,3! 18,-237,3.8 34,-268,3 37,-299,1');
    V.topHi = brush('-98,-304,1 -134,-244,8 -180,-178,1'); V.ridge = brush('4,-440,6 3,-360,12 5,-300,10 1,-226,1');
    V.nose2 = both(['-86,-294! -76,-322 -48,-338! -54,-306!'], blot); V.bristle = both(['-120,-450! -108,-366! -90,-392! -76,-350! -60,-388! -42,-356! -28,-394! -8,-366! 0,-450!'], blot);
    // the lower half: a boat, with her in it. Its bow goes over the edge of your page
    V.keel = form(twin('0,-26! -56,-38 -112,-60 -166,-88 -240,-108! -206,-50 -140,-6 -60,16 0,38!'), { w: [2, 5], shade: 1.4, rough: 0.6 });
    V.keelLit = both(['-9,-13! -60,-26 -114,-48 -164,-75 -218,-95! -186,-52 -128,-13 -56,8 -9,25!'], blot); V.keelHi = all(['212,-95,1 166,-76,5.4 112,-49,6 56,-27,5 0,-14,3! -56,-27,5 -112,-49,6 -166,-76,5.4 -212,-95,1', '-2,4,1 -3,15,6 -1,31,1'], brush);
    V.bow = bake((g) => {
      V.keel.draw(g, C.ink, C.ink); V.keelLit.fill(g, C.deep); g.save(); V.keelLit.clip(g); for (const q of ['-226,-92 -186,-50 -128,-11 -56,10 -9,27', '9,27 56,10 128,-11 186,-50 226,-92']) feather(q, { n: 30, len: [7, 30], w: 8, dir: -Math.PI / 2 + (q[0] === '-' ? 0.3 : -0.3), flat: 1 }).fill(g, C.ink);
      for (const q of ['-168,-62,.6 -124,-36,3.6 -76,-18,.6', '-120,-22,.6 -80,-6,3 -40,4,.6', '196,-80,.6 150,-52,3.6 104,-32,.6', '110,-20,.6 74,-6,3 36,4,.6']) brush(q, { rough: 1, dry: 0.3 }).fill(g, GLOOM.deep); g.restore(); V.keelHi.fill(g, C.pale);
    }, [-252, -122, 252, 50]);
    V.scars = all(['80,-284,1 103,-254,5 124,-224,1', '90,-294,1 116,-259,5 137,-226,1', '101,-298,1 127,-262,4.4 148,-228,1'], brush);
    V.licker = [form('56,-100! 104,-110 144,-98 172,-80! 150,-58 118,-48 56,-62!', { w: [2, 5], shade: 1.2 }), form('110,-68! 124,-82 146,-94 163,-90! 174,-62 178,-28 172,4! 156,-10 141,-34 124,-54!', { w: [2, 5], shade: 1.2 })];        // as much of his tongue as is inside, and the end that hangs over the edge
    V.flock = ring(star, 26, 1).filter((q) => q[1] > -400 && q[1] < -20);        // where the flock hangs on while it pretends to be one bird
    V.rest = [resting(V.sprites), resting(V.sprites)];
  }

  /* the reader in the window. she is the pupil. close 0..1: she has put the book down and her nose against the glass */
  function reader(g, t, r, p) {
    const stand = p.rise, near = p.close;
    at(g, 0, 0, 0, r / 44, () => {
      g.fillStyle = C.ink;
      const y = lerp(8, -2, stand), b = Math.sin(t * 1.3) * 0.6, k = lerp(lerp(1, 1.12, stand), 1.42, near), nod = stand < 0.4 && t % 7.3 > 6.4 ? Math.sin((t % 7.3 - 6.4) / 0.9 * Math.PI) : 0;       // and now and then she turns a page
      g.save(); g.scale(k, k);
      g.beginPath(); g.moveTo(-17, 40); g.bezierCurveTo(-19, y + 13, -14, y + 7, -6, y + 5); g.lineTo(7, y + 5); g.bezierCurveTo(14, y + 8, 17, y + 15, 17, 40); g.fill();
      g.beginPath(); g.moveTo(-15, y + 10); g.bezierCurveTo(-18, y - 8, -13, y - 23 + b, 0, y - 23 + b); g.bezierCurveTo(14, y - 23 + b, 17, y - 7, 16, y + 11); g.lineTo(7, y + 4); g.lineTo(-7, y + 4); g.fill();
      if (stand < 0.6) { g.fillStyle = C.pale; g.beginPath(); g.moveTo(-9, y - 8); g.quadraticCurveTo(1, y - 6, 6, y + 1); g.quadraticCurveTo(-1, y + 5, -7, y + 1); g.closePath(); g.fill(); line(g, [[-7, y - 3, 0.8], [-3.5, y - 1.8, 1.8], [0, y - 2.4, 0.8]], C.ink); }
      else {                                                     // and she is not looking at the book: her face, pale under the fringe, both eyes on you
        g.fillStyle = C.pale; g.beginPath(); g.moveTo(-11.5, y - 9); g.quadraticCurveTo(-2, y - 15, 10.5, y - 11); g.bezierCurveTo(12.5, y + 2, 7, y + 11, -0.5, y + 12.5); g.bezierCurveTo(-8, y + 11, -13, y + 2, -11.5, y - 9); g.fill();
        for (const d of [-1, 1]) { const z = lerp(1.7, 2.4, near), x = d * lerp(4.6, 5, near) - 0.6; dot(g, x, y - 3.4, z, z * 1.25, C.ink); dot(g, x - 0.7, y - 4.4, 0.7, 0.8, C.pale); line(g, [[x - 3.2, y - 8.6 - d * 0.5, 0.6], [x, y - 9.4, 1.5], [x + 3.2, y - 8.6 + d * 0.5, 0.6]], C.ink); }
        if (near < 0.4) line(g, [[-3, y + 5.6, 0.6], [0, y + 6.2, 1.4], [3, y + 5.2, 0.6]], C.ink);
      }
      if (near < 0.4) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(-16, 16); g.lineTo(0, 21); g.lineTo(16, 15); g.lineTo(17, 28); g.lineTo(0, 32); g.lineTo(-17, 29); g.fill(); g.fillStyle = C.accent; g.beginPath(); g.moveTo(-12, 19.5); g.lineTo(-1, 23); g.lineTo(-1, 27.5); g.lineTo(-13, 25); g.fill(); if (nod) { g.fillStyle = C.pale; g.beginPath(); g.moveTo(0, 21); g.quadraticCurveTo(lerp(12, -12, nod), 6, lerp(15, -14, nod), 13); g.lineTo(lerp(14, -13, nod), 20); g.closePath(); g.fill(); } }
      else dot(g, -0.6, y + 6.4, 2.1, 1.9 + 0.5 * Math.sin(t * 3), C.ink);
      g.restore();
    });
  }
  /* the round window. e: x, y, r, look, top, bot, ang */
  function pane(g, t, e, p) {
    const { x, y, r } = e, out = p.wick < 0.5;
    dot(g, x, y, r + 12, r + 12, C.ink); dot(g, x, y, r + 7.5, r + 7.5, C.hot); dot(g, x, y, r + 2.5, r + 2.5, C.ink);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    g.fillStyle = out ? C.deep : C.accent; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = C.ink; g.fillRect(x - 1.6, y - r, 3.2, r * 2); g.fillRect(x - r, y - r * 0.3, r * 2, 3.2);
    const lx = x + e.look.x * r * 0.5 + p.sit[0], ly = y + e.look.y * r * 0.34 + p.sit[1];
    if (!out) { const f = 1 + 0.04 * noise1(t * 9, 3); dot(g, lx, ly - r * 0.04, r * 0.68 * f, r * 0.66 * f, C.pale); }       // candle light
    g.save(); g.translate(lx, ly); reader(g, t, r, p); g.restore();
    if (e.top > 0.01) { const h = y - r + r * 2 * e.top, d = e.ang * r; g.fillStyle = C.ink; g.beginPath(); g.moveTo(x - r * 1.2, y - r * 1.3); g.lineTo(x + r * 1.2, y - r * 1.3); g.lineTo(x + r * 1.2, h + d); g.quadraticCurveTo(x, h - r * 0.2, x - r * 1.2, h - d); g.fill(); }
    if (e.bot > 0.01) { const h = y + r - r * 2 * e.bot; g.fillStyle = C.ink; g.beginPath(); g.moveTo(x - r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, y + r * 1.2); g.lineTo(x + r * 1.2, h + r * 0.3); g.quadraticCurveTo(x, h - r * 0.22, x - r * 1.2, h + r * 0.1); g.fill(); }
    g.restore(); g.lineWidth = 3.4; g.strokeStyle = C.ink; g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.stroke();
    if (e.top > 0.7 && !out) { line(g, [[x - r * 0.95, y - r * 0.44, 1], [x - r * 0.1, y + r * 0.02, 7], [x + r * 0.62, y + r * 0.12, 8, 1], [x, y + r * 0.26, 6], [x - r * 0.8, y + r * 0.62, 1]], C.accent); }
  }

  /* a bird never eases: the head is in one place, then it is in another. And never on the beat */
  const HOPS = [1.3, 0.45, 2.4, 0.9, 1.8, 0.4, 3, 1.2], HOP = 11.45;
  function perch(t) { let k = ((t % HOP) + HOP) % HOP, i = 0; while (i < 7 && k >= HOPS[i]) k -= HOPS[i++]; const n = Math.floor(t / HOP) * 8 + i, a = (j) => hash(j * 37 + 5) * 0.19; return lerp(a(n - 1), a(n), outBack(clamp(k / 0.1))); }
  /* phase two: how far the flock has flown apart, 0 one bird .. 1 no bird. It comes back bigger */
  function scatter(t, s) {
    if (s.enraged < 0.5) return 0; const e = clamp((s.enraged - 0.5) * 2), born = e < 1 ? 1 - e : 0, k = (t % 6.4) / 1.5;
    return Math.max(born, s.calm || s.mood !== 'idle' || k > 1 ? 0 : Math.sin(Math.min(1, k) * Math.PI) * 0.85, s.mood === 'hurt' ? 0.5 * (1 - clamp(s.moodT / 0.5)) : 0);
  }
  /* where his head is in this frame, and how far his coat is behind it */
  function poise(t, s, p) {
    const calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, breath = Math.sin(t * 1.2), still = 1 - p.lean, jog = calm ? perch(t) * still * p.stare : 0, x = EYE[0] + p.x + jog * 60, y = EYE[1] + p.y - breath * 3 * still - blow * 8 - Math.abs(jog) * 26, turn = p.turn + jog + s.beat * 0.012 + p.chatter * Math.sin(t * 38) * 0.006 * calm;
    const [X, Y, A] = V.coat, lx = (X(x, t) - x) * calm, ly = (Y(y, t) - y) * calm, la = (A(turn, t) - turn) * calm, k = p.crest;
    const sw = (hx, hy, o) => { const r = Math.hypot(hx, hy), d = clamp((r - 70) / 120) * (hx < 40 ? 1 : 0), a = Math.atan2(hy, hx), w = k * d * (0.1 + 0.12 * Math.max(0, Math.sin(a * 17 + Math.floor(t * 10) * calm))); o[0] = hx * (1 + w) + Math.sin(t * 1.1 + hy * 0.02) * 3 * d + (lx - hy * la) * d * 0.9; o[1] = hy * (1 + w) - k * d * 10 + Math.cos(t * 0.9 + hx * 0.02) * 2.4 * d + (ly + hx * la) * d * 0.9; };
    return { calm, blow, breath, still, jog, x: x + noise1(t * 34, 2) * blow * 10 * calm, y, turn, size: p.size * (1 - blow * 0.04), lx, ly, la, sw, slide: clamp((V.slip(y, t) - y) * 0.6 * calm, -14, 14) };
  }

  function boss(g, t, s) {
    s = leaving(s, t);
    const p = V.pose(s, t), dark = s.enraged > 0.5, q = poise(t, s, p), away = scatter(t, s), breath = q.breath;
    g.save(); if (p.sink) g.translate(0, p.sink);
    if (p.span > 0.02) for (const side of dark ? [-1, 1] : [-1]) for (let i = 0; i < 6; i++) { const k = clamp(p.span * 1.5 - i * 0.08); at(g, side * 230, -110, side * (0.1 + i * 0.24 * k) + Math.sin(t * 2 + i) * 0.02, lerp(0.3, 1.35, k) * (1 - i * 0.05), () => V.great.draw(g)); }
    if (!dark) at(g, 0, 60, 0, 1 - away * 0.66, () => { g.translate(0, -60 - breath * 3); V.behind.draw(g); if (Stage.view.side && s.mood === 'dying') { g.fillStyle = C.ink; g.beginPath(); [[-440, -110], [-486, -30], [-476, -34], [-520, 46], [-506, 40], [-540, 130], [-440, 130]].forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); } });      // the last picture of a wide glass shows where his back ends
    if (!dark) wingArm(g, t, s, p, q, 0);
    // ---- the ruff, and the way it leaves
    const n = V.leaves.length;
    if (!dark) V.leaves.forEach((l, i) => {
      const off = clamp(p.shed * 1.5 - i / n * 0.5), up = p.ruff * (l[0] < -60 ? 1 : -1), w = Math.sin(t * 1.3 + i * 1.9) * 0.05 * q.still + (p.ruff > 0.05 ? noise1(t * 14, i) * 0.07 * p.ruff * q.calm : 0) + (q.lx * -0.006 + q.la * 0.8) * (0.7 + 0.4 * hash(i * 3));
      if (off >= 1) return;
      at(g, l[0] + p.x * 0.3 + off * off * 260 + away * hash(i * 5) * 40, l[1] - breath * 2 + p.y * 0.3 - off * 360 * off + Math.sin(off * 6) * 20, l[2] + w + up * 0.24 + off * 4, l[3] * (1 + p.ruff * 0.06), () => V.leaf[l[4] + (i < 5 ? 4 : 0)].draw(g));
    });
    if (!dark && p.near < 0.5) wingArm(g, t, s, p, q, 1); if (dark) gaping(g, t, s, p, q, away); else if (p.over < 0.5) raven(g, t, s, p, q); if (!dark && p.near >= 0.5) wingArm(g, t, s, p, q, 1);
    g.restore();
  }
  /* a bill that has met something harder. k 0..1: everything past the nostrils follows a curve instead of a line */
  const bentBy = (k) => (Math.abs(k) < 0.02 ? undefined : (x, y, o) => { if (x < 64) { o[0] = x; o[1] = y; return; } const R = 104 / k, a = Math.min((x - 64) / R, 2.9), q = R + y; o[0] = 64 + q * Math.sin(a); o[1] = q * Math.cos(a) - R; });
  /* what a raven is under the raven. k 0..1 how far the coat has jumped */
  function plucked(g, t, k, coat) {
    const skin = (pad) => (x, y, o) => { const r = Math.hypot(x, y) || 1, q = Math.min(r, 90 + (r - 90) * 0.06) * 0.98 + pad; o[0] = x / r * q; o[1] = y / r * q; }, neck = [[-160, 210, 74], [-104, 134, 58], [-40, 56, 78]];
    at(g, -64 * k, -78 * k, -0.42 * k, 1, coat);
    for (const [e, c] of [[9, C.ink], [0, C.pale]]) { line(g, neck.map((q) => [q[0], q[1], q[2] + e]), c); V.head.fill(g, c, skin(e ? 5 : 0)); }
    for (let i = 0; i < 7; i++) { const a = 1.8 + i * 0.52, r = i % 2 ? 66 : 79, x = Math.cos(a) * r, y = Math.sin(a) * r; line(g, [[x - 7, y + 2, 0.8], [x, y - 4, 4.4], [x + 7, y + 2, 0.8]], C.ink); }
    for (let i = 0; i < 4; i++) { const x = -128 + i * 26 + (i % 2) * 14, y = 156 - i * 24; line(g, [[x - 7, y + 2, 0.8], [x, y - 4, 4.4], [x + 7, y + 2, 0.8]], C.ink); }
    for (const [x, a] of [[-34, -0.5], [-20, 0.1], [-6, 0.6]]) line(g, [[x, -84, 3], [x + a * 26, -112, 3.4], [x + a * 58 + Math.sin(t * 9 + x) * 4, -126, 0.8]], C.ink);      // three he is still attached to
  }
  function raven(g, t, s, p, q) {
    const { calm, blow, jog, sw } = q, lean = p.lean;
    at(g, q.x, q.y, q.turn, q.size, () => {
      const jaw = p.open + s.talk * 0.34 * Math.abs(Math.sin(t * 13)) + p.chatter * 0.05 * Math.abs(Math.sin(t * 40)) * calm, up = BILL - jaw * 0.3, low = BILL + jaw * 0.42;
      const coat = () => { V.head.fill(g, C.ink, sw); V.plume.fill(g, GLOOM.deep, sw); V.sheen.fill(g, C.deep, sw); }, bare = p.pluck > 0.02, iron = bentBy(p.bent); if (bare) plucked(g, t, p.pluck, coat);
      if (jaw <= 0.12) at(g, HINGE[0], HINGE[1], lerp(up, low, 0.5), BK, () => line(g, [[-12, 2, 26], [60, 4, 22], [120, 6, 1]], C.ink));        // shut is shut: no sky between the two halves
      else {                                                          // the inside of the argument
        const z = (a, r, k) => [HINGE[0] + Math.cos(a) * r * BK - Math.sin(a) * k * BK, HINGE[1] + Math.sin(a) * r * BK + Math.cos(a) * k * BK], m = lerp(up, low, 0.5), A = z(up, 176, -10), B = z(low, 150, 10), H = z(m, -30, 0), I = z(m, 66 + 30 * jaw, 0);
        g.beginPath(); g.moveTo(...H); g.lineTo(...A); g.quadraticCurveTo(...I, ...B); g.closePath(); g.fillStyle = C.hot; g.fill(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke();
        const D = z(m, 92, 0); g.beginPath(); g.moveTo(...H); g.quadraticCurveTo(...z(up, 84, -4), ...D); g.quadraticCurveTo(...z(low, 84, 4), ...H); g.fillStyle = C.ink; g.fill();
      }
      at(g, HINGE[0], HINGE[1], low, BK, () => { if (jaw > 0.12) at(g, 0, 0, -jaw * 0.26 + Math.sin(t * 31) * 0.03 * jaw, 1, () => { V.tongue.draw(g, C.accent, C.ink); line(g, [[40, 4, 0.6], [84, -4, 3], [128, -7, 0.6]], C.ink); }); V.bills[0].draw(g); });
      if (!bare) coat();
      if (p.note > 0.05) at(g, HINGE[0] + 78, HINGE[1] + 36 + (1 - p.note) * 120, -q.turn + Math.sin(t * 27) * 0.025 * calm - q.la * 1.4, 1, () => V.note.draw(g));
      if (p.page > 0.5 && p.page < 1.99) { const f = Math.max(0, p.page - 1); at(g, HINGE[0] + 118 + Math.sin(f * 7) * 26, HINGE[1] + 62 + 230 * f * f + 20 * f, 0.5 - q.turn * 0.6 + Math.sin(t * 2.4) * 0.05 - q.la * 2 + Math.sin(f * 7) * 0.7, 0.92, () => V.leaf[0].draw(g)); }
      at(g, HINGE[0], HINGE[1], up, BK, () => {
        if (!bare && !iron) { V.bills[1].draw(g); return; } V.up.draw(g, C.ink, C.ink, iron); V.upLit.fill(g, C.deep, iron); V.upComb.fill(g, C.ink, iron); V.upHi.fill(g, C.pale, iron); V.nares.fill(g, C.ink); if (bare) V.gape.fill(g, C.pale); else { V.tuft.fill(g, C.ink); V.tuftLn.fill(g, C.deep); }
      });
      const see = V.look(s, t, q.x, q.y), look = { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = lean > 0.1 || p.wick < 0.5 || p.note > 0.1 || p.bent > 0.02 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 4.7), F.blink(t, 7.9, 2), blow > 0.5 ? 0.8 : 0);
      pane(g, t, { x: 0, y: 0, r: 45 + lean * 5, look, top: Math.max(p.lid[0], shut), bot: Math.max(p.lid[1], shut * 0.3), ang: p.slant * (1 - shut * 0.7) }, p);
      at(g, 0, -p.brow[0] - s.talk * 3 - q.ly * 0.3, p.brow[1] + jog * 0.3, 1, () => { V.brow.fill(g, C.ink); V.browLit.fill(g, C.deep); });
      if (p.sweat > 0.05) for (let i = 0; i < 2; i++) { const u = (t * 0.72 + i * 0.5) % 1, z = p.sweat * Math.min(1, u * 6, (1 - u) * 4); F.drop(g, lerp(-40, -64, u) - i * 26, -52 + i * 16 + 130 * u * u, 9 * z, Math.PI / 2 - q.turn, C.pale, C.ink); }
      if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[0, 0, 40 + lean * 4]], mouth: [118, 86, 40], chin: [118, 120], brow: [-62, -46, 40], top: [-52, -96, 70, 62], k: 1.15, own: p.note > 0.2 ? HOLDING : BILLED });
    });
  }
  /* there is nowhere on a beak for a moustache, so it goes on the beak. and somebody has given it lips */
  const BILLED = {
    moustache: [{ on: 'face', s: ['112,48,1.6 140,20,3 172,36,3 196,70,2 218,66,1.4 222,42,1 206,34,1', '112,50,1.6 96,18,3 64,8,3 38,28,2 24,16,1.4 30,-6,1 46,-4,1'], drip: [[0, 0.5, 22], [1, 0.5, 34]] }],
    tooth: [{ on: 'face', s: ['=96,82,1! 108,112,1! 120,88,1! 96,82,1!', '=128,92,1! 138,122,1! 150,102,1! 128,92,1!'], drip: [[0, 0.4, 16]] }],
  };
  const HOLDING = { ...BILLED, tooth: [] };                             // his mouth is full of paper, and it says something

  /* one arm: shoulder, elbow, wrist, and on the wrist four feathers that think they are fingers, and a thumb. span opens it: the fingers grow and the
     sleeve lets down everything it has been holding back. So there is a hand or there is a cloak, and never one too many */
  function wingArm(g, t, s, p, q, half) {                              // half 0: down to the elbow, behind his pages. half 1: the rest
    const sp = clamp(p.span, 0, 1.1), slide = (1 - clamp(sp * 2)) * Math.min(60, F.within(p.wing[0], 26 + 116 * Math.sin(p.aim + 0.58 * p.spread + 0.06) + 40 * p.curl)), x = p.wing[0] - slide, y = p.wing[1], E = [p.elbow[0] - slide, p.elbow[1]], S = [40, -30], idle = p.stare > 0.5 && !s.calm ? 1 : 0, droop = clamp((V.fan(y - x * 0.3, t) - y + x * 0.3) * 0.006, -0.5, 0.5);
    const o = { w: [-3, 5], ink: C.deep, shade: -1.3, step: 9 };          // slide: as long as it is a hand, its last feather stays in the window
    if (!half) {
      if (sp > 0.03) for (let i = 8; i >= 0; i--) {
        const f = i / 8, k = smooth(0.04 + f * 0.3, 0.6 + f * 0.36, sp), b = f < 0.5 ? [lerp(x, E[0], f * 2), lerp(y, E[1], f * 2)] : [lerp(E[0], S[0], f * 2 - 1), lerp(E[1], S[1], f * 2 - 1)];
        at(g, b[0], b[1], lerp(p.aim + 2.2, lerp(p.aim + 0.62, 2.85, Math.pow(f, 0.8)), k) + droop * (1 - f * 0.5) + Math.sin(t * 2 + i) * 0.02, lerp(0.25, 1.28 - 0.3 * f, k), () => V.great.draw(g));
      }
      tube(g, [[S[0], S[1], 104], [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5), 96], [E[0], E[1], 82]], C.ink, o); return;
    }
    tube(g, [[E[0], E[1], 82], [lerp(E[0], x, 0.55), lerp(E[1], y, 0.55), 64], [x, y, 44]], C.ink, { ...o, round: 1, blunt: 0.4 });
    const c = Math.cos(p.aim), d = Math.sin(p.aim), grow = 1 + 0.42 * sp, quill = (i, u, k, a) => { const bend = (px, py, o) => { const z = clamp(-py / 130), v = p.curl + droop * 0.7; o[0] = px + v * z * z * 54; o[1] = py + Math.abs(v) * z * z * 22; }; at(g, x + c * u * 9, y + d * u * 9, a, k, () => { V.quill.draw(g, C.ink, C.pale, bend); V.quillLit.fill(g, C.deep, bend); }); };
    quill(9, -2.1, 0.6 * grow, p.aim - 0.42 - 0.5 * p.spread + droop * 0.4);
    for (let i = 0; i < 4; i++) { const u = i - 1.3, d0 = ((t * 1.1) % 2.6) * 4 - i * 0.55, drum = idle && d0 > 0 && d0 < 1 ? Math.sin(d0 * Math.PI) * 0.16 : 0; quill(i, u, [0.92, 1.04, 0.98, 0.82][i] * grow, p.aim + u * 0.34 * p.spread + 0.06 - drum + droop * (0.4 + 0.12 * i)); }
    at(g, x, y, p.aim, 1 + 0.2 * sp, () => { V.palm.draw(g, C.ink, C.pale); V.palmLit.fill(g, C.deep); dot(g, 0, 22, 22, 13, C.ink); });
  }
  /* phase two, straight at you: he has turned to face you, his bill stands open like a church door, and she comes out of it.
     Scene space, turned and sized round MAW */
  const MAW = [0, -165];
  /* She opens him herself. enraged 0.5: he has come up again, he has turned round, and his bill is shut. Then claws come out of it, over the upper edge and over the lower one. Twice he gets it shut again, nearly. The third time he does not (PRY.burst), and by 1 her long arm lies on your page.
     shut 0..1      right, left: how far those claws are out      hard: she is pulling      null: it is done */
  const PRY = { secs: 1.95, burst: 1.62, sounds: [[0.36, 'pencil_squeak', { vol: 0.6 }], [0.58, 'pencil_squeak', { vol: 0.6, pitch: -4 }], [0.72, 'arm_strain'], [1.06, 'door_close', { vol: 0.5, pitch: 5 }]] };
  function pried(s) {
    if (s.enraged >= 1 || s.enraged <= 0.5) return s.enraged >= 1 ? null : { u: 0, shut: 1, right: 0, left: 0, hard: 0 }; const u = (s.enraged - 0.5) * 2 * PRY.secs;
    return { u, shut: track(u, [[0, 1], [0.8, 1], [0.92, 0.8, 1], [1.02, 0.84], [1.08, 0.95, 1], [1.16, 0.93], [1.28, 0.52, 1], [1.4, 0.58], [1.54, 0.66], [PRY.burst, 0, 1]]), right: outBack(clamp((u - 0.36) / 0.12)), left: outBack(clamp((u - 0.58) / 0.12)), hard: u > PRY.burst ? 0 : Math.max(smooth(0.78, 0.9, u) * (1 - smooth(1.02, 1.08, u)), smooth(1.16, 1.28, u)), arm: smooth(PRY.burst, PRY.secs, u) };
  }
  /* the line his upper half ends in, the line it begins at, and the line the lower half begins at, by how far it is from the middle. Shut, the first lies on the third */
  const LIP = [[0, -214], [18, -238], [33, -268], [37, -298], [68, -276], [108, -240], [154, -188], [198, -138], [240, -108]], EAVE = [[0, -440], [46, -400], [88, -342], [130, -268], [176, -192], [240, -108]], SILL = [[0, -26], [56, -38], [112, -60], [166, -88], [240, -108]];
  const along = (l, u) => { u = Math.min(240, Math.abs(u)); let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; const a = l[i - 1], b = l[i]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); };
  const drop = (u, shut) => shut * (along(SILL, u) + 12 + 24 * clamp(1 - Math.abs(u) / 37) - along(LIP, u)), closing = (shut) => (shut > 0.004 ? (u, v, o) => { const a = along(EAVE, u), b = along(LIP, u); o[0] = u; o[1] = v + drop(u, shut) * clamp((v - a) / Math.max(1, b - a)); } : undefined), along2 = (shut, k) => (shut > 0.004 ? (u, v, o) => { o[0] = u; o[1] = v + drop(u, shut) * k; } : undefined);      // the second one is for what does not stretch with it: a nostril, a light
  /* what lies between them. half 1: only what is outside, on the upper bill. -1: on the lower one */
  function between(g, w, half) {
    const n = 24, x = (i) => (i / n * 2 - 1) * 240, top = (i) => along(LIP, x(i)) + drop(x(i), w.shut) + w.up, low = (i) => along(SILL, x(i)) + w.low; g.beginPath();
    if (half === 1) { g.moveTo(-400, -700); for (let i = 0; i <= n; i++) g.lineTo(x(i), top(i) + 3); g.lineTo(400, -700); } else if (half === -1) { g.moveTo(-400, 200); for (let i = 0; i <= n; i++) g.lineTo(x(i), low(i) - 3); g.lineTo(400, 200); } else { for (let i = 0; i <= n; i++) g[i ? 'lineTo' : 'moveTo'](x(i), top(i) - 2); for (let i = n; i >= 0; i--) g.lineTo(x(i), low(i) + 6); }
    g.closePath(); g.clip();
  }
  function gaped(t, s, p, q) {
    const h = V.her(s, t), turn = (p.turn * 0.2 + q.jog * 0.12), x = p.x * 0.3 + noise1(t * 34, 2) * q.blow * 10 * q.calm, y = MAW[1] + (Stage.view.side && s.mood !== 'dying' ? Math.min(p.y, 0) : p.y) * 0.4 - q.breath * 2 * (1 - h.lean) - q.blow * 8, size = p.size * (1 - q.blow * 0.04), out = h.out, pry = pried(s), shut = clamp(pry ? pry.shut : h.shut), inside = pry ? pry.u < PRY.burst : shut > 0.02, grip = pry || { right: 1 - smooth(0.3, 0.9, shut), left: 0, hard: 0 }, gape = h.gape * (pry ? pry.arm : 1), sag = Math.max(shut, -gape * 0.17);
    const hx = -4 + h.x * (1 - shut), hy = -146 + h.y * (1 - shut) + out * 22 + shut * 104, ht = h.turn + Math.sin(t * 0.5) * 0.02 * q.calm, k = (0.73 + out * 0.24) * h.size * (1 - shut * 0.1);
    const jaw = p.open + s.talk * 0.3 * Math.abs(Math.sin(t * 13)), shake = noise1(t * 11, 71) * 1.4 * q.calm + (pry ? noise1(t * 38, 72) * 5 * pry.hard * q.calm : 0), bite = pry ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.45)), 6) * 7 * q.calm, up = Math.min(60, bite - jaw * 16 - Math.max(0, gape) * 34 - shake), low = jaw * 8 + gape * (gape < 0 ? 7 : 12) + h.over * (Stage.view.side ? 6 : 60) + shake * 0.6 - bite * 0.3;        // every now and then it tries to shut, and she will not have it
    const c = Math.cos(turn) * size, d = Math.sin(turn) * size, [X, A] = V.hang, lx = (X(x + hx, t) - x - hx) * q.calm, la = (A(turn + ht, t) - turn - ht) * q.calm, hang = la - ht * 0.42;
    const sw = (u, v, o) => { const e = clamp((v + 30) / 230), side = u < 0 ? -1 : 1, f = h.fly * e; o[0] = u * (1 + f * 0.5) + Math.sin(t * 1.1 + v * 0.016) * 5 * e + side * f * 14 * Math.max(0, Math.sin(v * 0.13 + Math.floor(t * 9))) + lx * e - (v + 150) * hang * e; o[1] = v * (1 - f * 0.26) + Math.cos(t * 0.9 + u * 0.02) * 2 * e; };
    return { h, x, y, turn, size, out, hx, hy, ht, k, sw, la, up, low, pry, shut, inside, grip, sag, S: [hx + 86 * k, Math.min(hy + 60 * k, lerp(-78, 300, h.over))], free: pry || inside || h.free < 0.02 ? 0 : h.free, claw: [152, -176 + up + drop(152, sag), lerp(-0.8, -1.42, clamp(shut))], at: (u, v) => { v -= MAW[1]; return [x + u * c - v * d, y + u * d + v * c]; } };
  }
  /* the lower half of his bill */
  function bow(g) { V.bow.draw(g); }
  /* his tongue has come out with her, and lies over the edge. end 1: the part outside */
  function licker(g, end) { V.licker[end].draw(g, C.accent, C.ink); line(g, end ? [[139, -76, 0.8], [154, -50, 3.4], [164, -16, 0.8]] : [[84, -84, 0.8], [116, -84, 3.4], [142, -74, 1.6]], C.ink); }
  function lick(g, w, end) { const k = w.pry ? outBack(clamp((w.pry.u - PRY.burst - 0.05) / 0.16)) : 1 - smooth(0.1, 0.8, w.shut); if (k > 0.98 && k < 1.02) licker(g, end); else if (k > 0.02) at(g, 100, -96, 0, 1, () => { g.scale(1, k); g.translate(-100, 96); licker(g, end); }); }
  /* his eyes: two round windows with the glass gone, and nobody at home. whole: he is still himself, and she has not come through yet. d -1 the one on your left. No feathers over them: a brow is all it takes to make a face, and there is only one in this picture */
  const GLASS = [[[2.24, 0.62, 33], [0.42, 0.2, 15], [1.3, 0.22, 13], [5.3, 0.3, 24]], [[0.1, 0.24, 17], [0.72, 0.3, 23], [1.35, 0.22, 13], [1.95, 0.3, 25], [2.7, 0.26, 16], [3.3, 0.2, 20]]];
  function darkPane(g, d, whole) {
    const r = 36; dot(g, 0, 0, r + 11, r + 11, C.hot); dot(g, 0, 0, r + 5, r + 5, C.ink); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = C.deep;
    if (whole) { g.fillRect(-r, -r, r * 2, r * 2); g.fillStyle = C.ink; g.fillRect(-3, -r, 6, r * 2); g.fillRect(-r, -3, r * 2, 6); g.restore(); return; }
    for (const [a, e, l] of GLASS[d < 0 ? 0 : 1]) { g.beginPath(); for (const [u, m] of [[a - e, r + 9], [a + e * 0.4, r - l], [a + e, r + 9]]) g.lineTo(Math.cos(u) * m, Math.sin(u) * m); g.closePath(); g.fill(); }
    if (d < 0) { g.fillRect(-2.6, -r, 5.2, r * 2); g.fillRect(-r, -3, r * 2, 5.2); } g.restore();
  }
  /* What is drawn when: he, the inside of him, his tongue, she, the lower half of his bill, the upper half, her hands. She is out as far as that order lets her. When she hangs over the edge (over),
     she is painted later, over the lower half and over your page, and what is still inside is cut off along the edge: so she can slide back in, and nothing changes places */
  function gaping(g, t, s, p, q, away) {
    const w = gaped(t, s, p, q), out = w.h.over > 0;
    V.rise2.fill(g, C.ink);
    at(g, w.x, w.y, w.turn, w.size, () => {
      g.translate(0, -MAW[1]); const { up, low } = w;
      if (away > 0.02) flock(g, t, p, away); V.star.fill(g, C.ink); V.flare.forEach((q) => q.draw(g));
      for (const d of [-1, 1]) at(g, d * 188, -262, 0, 1, () => darkPane(g, d, w.pry && w.inside)); if (w.pry && w.inside) { V.ledge.fill(g, C.ink); V.ledgeLit.fill(g, C.deep); }
      V.maw.draw(g, C.hot, C.ink, (x, y, o) => { o[0] = x; o[1] = y + up * smooth(-116, -190, y); }); { const horn = closing(w.sag); V.mawDim.fill(g, GLOOM.hot, (x, y, o) => { o[0] = x; o[1] = y + up * smooth(-116, -190, y); }); at(g, 0, up, 0, 1, () => V.eaves.fill(g, C.ink, horn)); } V.throat.fill(g, C.ink);
      at(g, 0, low, 0, 1, () => lick(g, w, 0)); if (w.inside) { g.save(); between(g, w, 0); herself(g, t, s, w, q); g.restore(); } else if (!out) herself(g, t, s, w, q);      // until it is open, she is what one sees between the two halves
      if (w.free <= 0 && !w.inside) gripArm(g, w);
      at(g, 0, low, 0, 1, () => { at(g, 0, 26, 0, 1, () => V.keel.draw(g, C.ink, C.ink)); bow(g); lick(g, w, 1); });        // under his chin it is black, and nothing of her looks out there
      if (!out) { gable(g, w); if (w.inside) fingertips(g, w); else if (w.free <= 0 || Stage.view.side) rightHand(g, t, w); }
    });
    if (w.inside) V.reach = null; else if (!out) longArm(g, t, s, w, p.sink);
  }
  /* the part of it that is not behind the page */
  function outside(g, t, s, p, q) {
    const w = gaped(t, s, p, q), o = w.h.over, side = Stage.view.side;
    if (!side) { g.save(); const m = g.getTransform(), cut = (Math.round(m.f - m.d * 4) - m.f) / m.d; g.beginPath(); g.rect(-300, cut, 600, 260); g.clip(); at(g, w.x, w.y, w.turn, w.size, () => { g.translate(0, -MAW[1] + w.low); bow(g); lick(g, w, 1); }); g.restore(); }
    if (o > 0 || (!side && w.free > 0)) at(g, w.x, w.y, w.turn, w.size, () => {
      g.translate(0, -MAW[1]); if (o > 0) { g.save(); g.beginPath(); g.moveTo(-460, -700); g.lineTo(460, -700); for (const [x, y] of EDGE) g.lineTo(x, y + w.low - 5 + o * 330); g.closePath(); g.clip(); herself(g, t, s, w, q); g.restore(); at(g, 0, w.low, 0, 1, () => lick(g, w, 1)); gable(g, w); }
      rightHand(g, t, w);
    });
    if (o > 0) longArm(g, t, s, w, p.sink);
  }
  const EDGE = [[460, -108], [240, -108], [166, -88], [112, -60], [56, -38], [0, -26], [-56, -38], [-112, -60], [-166, -88], [-240, -108], [-460, -108]];       // of the lower half
  /* all of her but the hands */
  function herself(g, t, s, w, q) {
    const { h, hx, hy, ht, k, sw } = w, head = (fn) => at(g, hx, hy, ht, k, fn);
    head(() => { P.hair.fill(g, C.ink, sw); P.shine.fill(g, C.deep, sw); });
    for (const d of [-1, 1]) tube(g, [[hx + d * 30, -50, 76], [hx + d * 84, -10, 90]], C.ink, { w: [0, 0] });
    if (h.over > 0) tube(g, [[0, -70, 150], [hx * 0.6, lerp(-70, hy + 118 * k, 0.6), 190 * k], [hx, hy + 100 * k, 220 * k]], C.ink, { w: [0, 0], blunt: 0.5 });       // as long as she has to be
    head(() => girl(g, t, s, w, q)); if (h.over > 0) tube(g, [[hx - 128 * k, hy + 104 * k, 70 * k], [hx - 56 * k, hy + (146 + h.mouth.open * 0.3) * k, 56 * k], [hx + 46 * k, hy + (147 + h.mouth.open * 0.3) * k, 56 * k], [hx + 122 * k, hy + 104 * k, 70 * k]], C.ink, { w: [0, 0], blunt: 0.5 }); tube(g, [[hx - 90 * k, hy + 77 * k, 40 * k], [hx - 102 * k, hy + 104 * k, 62 * k], [hx - 100 * k, hy + 146 * k, 66 * k]], C.ink, { w: [0, 0] });        // hair on the shoulder: no more of the collar than that
  }
  /* the upper half of his bill */
  function gable(g, w) { const horn = closing(w.sag), slow = (k) => along2(w.sag, k); at(g, 0, w.up, 0, 1, () => { V.top.fill(g, C.ink, horn); V.topLit.fill(g, C.deep, horn); V.topComb.fill(g, C.ink, horn); V.topHi.fill(g, C.pale, slow(0.4)); if (w.shut < 0.9) V.hook.fill(g, C.pale, horn); V.ridge.fill(g, C.pale, horn); V.nose2.fill(g, C.ink, slow(0.34)); V.bristle.fill(g, C.ink); if (!w.pry || w.shut < 0.4) V.scars.fill(g, C.pale, slow(0.4)); }); }        // a scar goes along with the bill when it shuts, but it does not get fat
  /* and as long as it is not open, that is all one sees of her hands: claws over the edge of the upper half, claws over the edge of the lower one */
  function fingertips(g, w) {
    const { grip, low } = w, slide = (x, y, a, k) => { g.save(); between(g, w, a < 0 ? 1 : -1); g.translate(Math.cos(a) * -80 * (1 - k), Math.sin(a) * -80 * (1 - k)); hold(g, x, y, PALLOR, { side: a < 0 ? -1 : 1, a: a < 0 ? -(a - Math.PI / 2) : a - Math.PI / 2, s: 0.94, top: 1, press: 0.4 + grip.hard, claws: 0.5, bare: 1 }); g.restore(); };
    if (grip.right > 0) slide(w.claw[0] - 14 * w.shut, w.claw[1], w.claw[2], grip.right); if (grip.left > 0) slide(-138, along(SILL, 138) + low - 4, Math.PI / 2 + 0.36, grip.left);
  }
  /* the hand on your right. Its claws are in his bill: then the arm is inside, and only the hand is out */
  function gripArm(g, w) { const [x, y, a] = w.claw, c = Math.cos(a), d = Math.sin(a), S = w.S; tube(g, [[S[0], S[1], 62], [lerp(S[0], x - c * 74, 0.5) + 6, lerp(S[1], y - d * 74, 0.5), 54], [x - c * 74, y - d * 74, 40]], C.ink, { w: [-3, 4.4], ink: C.accent, shade: -0.2, step: 8, blunt: 0.1, root: 60 }); }
  function rightHand(g, t, w) {
    const { h, S, free } = w, [cx, cy, ca] = w.claw;
    const claws = (dx, dy, da) => hold(g, cx + dx, cy + dy, PALLOR, { side: -1, a: -(ca + da - Math.PI / 2), s: 0.94, top: 1, press: 0.4 + 0.6 * h.press, claws: 0.5, knit: C.pale, bare: 1, drum: (i) => { const u = ((t * 0.7 + 3) % 3.3) * 3 - i * 0.5; return h.tap > 0.5 && u > 0 && u < 1 ? Math.sin(u * Math.PI) * 0.5 : 0; } });
    if (free <= 0) { claws(0, 0, 0); return; }
    /* or it has let go. It starts where it was: the same wrist, the same fingers, and only when it is on its way it turns over */
    const x0 = cx - 62 * Math.cos(ca), y0 = cy - 62 * Math.sin(ca), x = lerp(x0, h.at[0], free), y = lerp(y0, h.at[1], free), a = lerp(ca + 1.35, h.wrist, free), z = lerp(0.96, 1.04, free), back = lerp(1, h.back, smooth(0.15, 0.8, free)), E = [(S[0] + x) / 2 + lerp(6, h.bow[0], free), (S[1] + y) / 2 + h.bow[1] * free], W = [x - Math.sin(a) * 29, y + Math.cos(a) * 29], lit = { w: [-3, 4.4], ink: C.accent, shade: lerp(-0.2, -1.1, free), step: 8 };
    tube(g, [[...S, 62], [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2, 60], [...E, 55]], C.ink, { ...lit, root: 60 }); tube(g, [[...E, 55], [lerp(E[0], W[0], 0.45), lerp(E[1], W[1], 0.45), 48], [...W, 35]], C.ink, { ...lit, round: 1, blunt: 0.2 });
    if (free < 0.18) { claws(x - x0, y - y0, a - ca - 1.35); return; }
    if (h.note > 0.05) {        // the page stands on her hand: fingers behind it, only the thumb comes round onto our side
      paw(g, x, y, a, UNDER, PALLOR, { s: z, side: 1, back: 0, hid: 1, knit: C.pale });
      at(g, x, y, a, z, () => { const n = smooth(0.05, 0.7, h.note); at(g, 0, -50 - 106 * n, -a, 0.86 * n, () => V.note.draw(g)); F.hold.digit(g, [[-3, -9, 27], [-18, -24, 21], [-19, -42, 18], [-11, -56, 13.6]], { fill: PALLOR.fill, ink: PALLOR.ink, nail: PALLOR.ink, hi: PALLOR.fill, nails: true }, { root: 30 }); }); return;
    }
    paw(g, x, y, a, F.mix(GRIP, h.fingers, free), PALLOR, { s: z, side: 1, back, hid: free < 0.3, claws: 0.55, knit: C.pale });
  }
  const UNDER = { curl: [0, 0, 0, 0], spread: 0, thumb: 0, tuck: 0, lean: 0 }, GRIP = { curl: [0.3, 0.24, 0.24, 0.32], spread: 0.55, thumb: -0.1, tuck: 0.4, lean: 0 };
  const PALLOR = { fill: C.pale, ink: C.ink }, DUSK = { ink: C.ink, rim: C.accent };
  /* it is the face from this morning. nothing has been changed except the light */
  function girl(g, t, s, w, q) {
    const { h, hx, hy, sw } = w, lean = h.lean, drop = Math.max(0, h.mouth.open + s.talk * 8 - 8) * 0.8, jaw = (x, y, o) => { const k = smooth(34, 100, y); o[0] = x; o[1] = y + drop * k; };
    at(g, 0, 108 + drop * 0.8, w.la * 0.4, 1, () => { P.fold.draw(g, C.pale, C.ink); P.fold.within(g, () => { P.ribs.fill(g, C.ink); P.foldSh.fill(g, C.ink); }); });
    P.face.draw(g, C.pale, C.ink, jaw); P.face.within(g, () => { P.glow.fill(g, C.accent, jaw); P.shade.fill(g, C.ink, jaw); if (h.gloom > 0.02) at(g, 0, (h.gloom - 1) * 110 - 50, 0, 1, () => P.gloom.fill(g, C.ink)); }, jaw);
    const see = V.look(s, t, w.x + hx, w.y + hy), look = { x: lerp(see.x, h.lead[0], h.lead[2]), y: lerp(see.y, h.lead[1], h.lead[2]) }, shut = lean > 0.1 || h.eye > 1.22 || h.bare > 0.02 || h.cross > 0.1 || s.mood === 'dying' ? 0 : Math.max(F.blink(t, 5.3) > 0.45 ? 1 : 0, h.wink, q.blow > 0.5 ? 1 : 0), dark = h.gloom > 0.5, tone = { ink: C.ink, pale: C.pale, ring: C.accent }, at1 = (d) => ({ x: lerp(look.x, d * 0.95, h.cross), y: lerp(look.y, 0.5, h.cross) });
    oculus(g, { x: -37, y: 2, s: 1.5, open: h.eye * (1 - shut), sq: h.sq, ang: h.ang, tilt: 0.1, iris: h.iris, look: at1(1), lash: 1.15 }, tone);
    eyebrow(g, -38, dark ? 4 : -4, { up: h.brow[0], ang: h.brow[1], w: 0.8, s: 1.2 }, C.ink);
    if (!dark) P.bag.fill(g, C.ink); P.nose.fill(g, C.ink); if (h.mouth.w < 29) dot(g, -46, 68, 3.4, 3.4, C.ink);
    const m = { ...h.mouth }; m.open += s.talk * 15 * Math.abs(Math.sin(t * 11));
    g.save(); g.translate(-8, 68); F.mouth(g, m, { ink: C.ink, teeth: C.pale, tongue: C.hot }, { n: 9, fang: h.bare > 0.3 ? -9 : 7 }); if (h.bare > 0.3) braces(g, m, C.ink, C.accent); else counted(g, m, 7, C.ink); if (m.r < -1) line(g, [[m.w + 3, m.r - 9, 0.8], [m.w + 8, m.r, 3.8], [m.w + 3, m.r + 8, 0.8]], C.ink); g.restore();
    if (h.bare > 0.3) { eyebrow(g, 38, -4, { up: h.brow[0], ang: h.brow[1], w: 0.8, s: 1.2, flip: -1 }, C.ink); dot(g, -53, 46, 6, 5.6, C.ink); dot(g, -53, 46, 3.8, 3.4, C.hot); }      // and a spot, on the cheek. one dot in the middle of a forehead is something else
    const fw = blown(nudged(sw, h.brow[0] + 9), h.bare); P.fringe.fill(g, C.ink, fw); P.fringeHi.fill(g, C.deep, fw);
    if (h.other > 0.05) { g.save(); P.fringe.clip(g, fw); dot(g, 41, -6, 52 * clamp(h.other * 2), 40 * clamp(h.other * 2), C.ink); g.restore(); oculus(g, { x: 36, y: 4, flip: -1, s: 1.34, open: h.other * (1 - shut), sq: 0, ang: h.ang, tilt: 0.2, iris: h.iris * (h.bare > 0.02 || h.cross > 0.1 ? 1 : 0.86), look: at1(-1), lash: 1 }, tone); }
    if (h.sweat > 0.05) { const u = (t * 0.62) % 1, z = h.sweat * Math.min(1, u * 6, (1 - u) * 5); F.drop(g, -62 - 9 * Math.sin(u * 1.6), -40 + 92 * u * u, 9.5 * z, Math.PI / 2, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-37, 2, 34], [36, 4, 33]], mouth: [-8, 68, Math.max(28, m.w * 0.95)], chin: [-4, 104 + drop], brow: [-14, -58, 58], top: [0, -118, 84, 66], k: 1.1 });
  }
  /* and the one on your left, which has come all the way out, over the edge and down on to your page. off 1: it has gone home again, and they both push */
  function longReach(t, s, w) {
    const { h, hx, hy } = w, z0 = w.k, off = Math.max(h.off, s.lift, w.pry ? 1 - outBack(w.pry.arm) : 0), k = smooth(0, 1, off), q = beside(112, -3, PAGE), high = s.mood === 'dying' ? 1 - smooth(0, 0.3, s.moodT) : 1, a = lerp(2.46, Math.PI - w.claw[2], high), rim = w.at(lerp(-150, -w.claw[0], high), lerp(-90, w.claw[1], high)), x = lerp(q.x, rim[0], k) - Math.sin(k * Math.PI) * 26, y = lerp(q.y, rim[1], k) - Math.sin(k * Math.PI) * 18;
    const turn = (a - Math.PI / 2 + w.turn) * k, z = lerp(1.02, 0.94, k), c = Math.cos(turn), d = Math.sin(turn), S = w.at(hx - lerp(126, lerp(126, 102 + 30 * smooth(-130, -90, hy), high), k) * z0, Math.min(hy + 55 * z0, lerp(-82, 300, h.over))), W = [x + (-6 * c + 88 * d) * z, y + (-6 * d - 88 * c) * z];
    return { x, y, turn, z, k, S, W, E: [lerp(Math.min(S[0] - 86, W[0] - 40), lerp(S[0] - 34, (S[0] + W[0]) / 2 - 10, high), k), lerp(Math.min(S[1], W[1]) - 50, lerp(S[1] + 40, (S[1] + W[1]) / 2 + 6, high), k)] };
  }
  function longArm(g, t, s, w, sink) { const r = longReach(t, s, w); V.reach = r; fore(g, r.E, r.W, DUSK, 0.94); upper(g, r.S, r.E, DUSK, 0.94); dot(g, r.S[0], r.S[1], 37, 37, C.ink); if (r.k > 0.5) longHand(g, t, r); }
  function longHand(g, t, r) { const tap = (i) => { const u = ((t * 0.9) % 3.1) * 3 - (3 - i) * 0.55, h = V.her.at[0]; return (h === 'idle' || h === 'read') && u > 0 && u < 1 ? Math.sin(u * Math.PI) * (1 - r.k) : 0; }; V.rest[1].draw(g, r.k > 0 ? null : [r.x, r.y, r.turn, tap(0), tap(1), tap(2), tap(3)], [r.x - 130, r.y - 160, r.x + 130, r.y + 100], (g) => hold(g, r.x, r.y, PALLOR, { s: r.z, a: r.turn, top: 1, claws: 0.34, knit: C.pale, drum: tap, press: 0.2, bare: r.k > 0.5 })); }
  /* each bird keeps its place in the outline, and comes back to it from the storm */
  function flock(g, t, p, away) {
    V.flock.forEach((q, i) => {
      const h = hash(i * 13), v = hash(i * 29 + 4), out = 9 + Math.sin(t * 2.1 + i * 2.4) * 6 + p.crest * 12, k = smooth(0, 0.8, away - Math.abs(v) * 0.16), a = t * (1.5 + 0.5 * h) + i * 2.39, rx = 130 + 130 * Math.abs(h);
      const x = lerp(q[0] + q[2] * out, Math.cos(a) * rx, k), y = lerp(q[1] + q[3] * out, -170 + Math.sin(a) * rx * 0.72, k), left = k > 0.3 ? Math.sin(a) > 0 : q[2] < 0.1, turn = k > 0.3 ? 0.3 * Math.cos(a) * (left ? -1 : 1) : left ? 0.25 + h * 0.3 : -0.3 + h * 0.3;
      flier(g, x, y, turn, 0.74 + 0.34 * Math.abs(v) + k * 0.2, t * (2.4 + h) + i * 0.31, left, k < 0.3);
    });
  }

  /* the foot on the corner of the page. it taps. gently. off 0..1: it lets go, closes, is lifted over the edge, and the whole leg goes down behind it */
  function talon(g, t, s, p, off) {
    if (off > 0.985) return; const q = beside(104, -17, FOOT), press = p.grip + s.hurt, k = t % 3.7, tap = p.grip < 0.5 && !s.calm && off < 0.1 && k < 0.84 ? Math.pow(Math.abs(Math.sin(k / 0.84 * Math.PI * 3)), 0.7) : 0, curl = smooth(0, 0.45, off), home = -74 * smooth(0, 0.4, off) + 330 * smooth(0.36, 1, off), skin = C.accent;
    const dusk = (c, u, n) => { const m = u.length, side = (i) => (n[i][0] * 0.7 + n[i][1] * 0.7 > 0 ? 1 : -1), to = (i, z) => { const e = z * u[i][2] * side(i); c.lineTo(u[i][0] + n[i][0] * e, u[i][1] + n[i][1] * e); }; c.beginPath(); for (let i = 0; i < m; i++) to(i, 0.2 + 0.36 * smooth(0.62, 1, i / (m - 1))); for (let i = m - 1; i >= 0; i--) to(i, 0.8); c.closePath(); c.fillStyle = C.ink; c.fill(); };
    /* a bird's foot is made of rings. Three or four to a toe */
    const scute = (c, u, n) => { for (let i = 3; i < u.length - 2; i += 4) { const h = u[i][2] * 0.55, b = 5; line(c, [[u[i][0] - n[i][0] * h, u[i][1] - n[i][1] * h, 2], [u[i][0] - n[i][1] * -b, u[i][1] + n[i][0] * -b, 4.6], [u[i][0] + n[i][0] * h, u[i][1] + n[i][1] * h, 2]], C.ink); } dusk(c, u, n); };
    V.rest[0].draw(g, off > 0 ? null : [q.x, q.y, press, tap], [q.x - 310, q.y - 140, q.x + 100, q.y + 90], (g) => at(g, q.x, q.y, 0, 0.92, () => {
      const brim = ((Stage.view.side ? edge() : 1.5) - q.y) / 0.92, behind = (e = 0) => { g.beginPath(); g.rect(-500, -700, 1000, 700 + brim + e); g.clip(); }; g.save(); if (off > 0.34) behind();       // where the paper begins: everything but the toes is on the far side of it
      const toes = V.toe.map(([a, b, c, d, side], i) => { const up = (i === 2 ? tap * 15 : 0) + curl * 34, e = [lerp(d[0], d[0] * 0.55, curl) - side * press * 2, d[1] - up], m = [lerp(c[0], c[0] * 0.8, curl), c[1] - up * 0.7]; return { a, b: [b[0], b[1] - up * 0.3], m, e, side, i, turn: [0.14, 0.04, -0.12][i] + side * (press * 0.06 - curl * 0.5) }; });
      const claw = (f, fn, x = 0, y = 0) => { g.save(); g.translate(f.e[0] + x, f.e[1] + 5 + press * 2 + y); g.scale(f.side, 1); g.rotate(f.turn * f.side); fn(); g.restore(); };
      if (off < 0.12) { g.save(); g.beginPath(); g.rect(-160, 4, 340, 110); g.clip(); for (const f of toes) claw(f, () => V.claw.fill(g, C.ink), 11 + (f.i === 2 ? tap * 9 : 0), 7 + (f.i === 2 ? tap * 10 : 0)); g.restore(); }       // each claw throws the shadow of a claw
      g.translate(0, home); tube(g, [[-98, -112, 30], [-66, -96, 31], [-28, -68, 32], [0, -48, 42]], skin, { w: [2.6, 7], ink: C.ink, inside: scute });
      g.save(); g.translate(0, -home); behind(1.4); g.save(); behind(); g.translate(0, home - press * 2); V.thigh.draw(g, C.ink, C.pale); for (const q of V.thighLit) q.fill(g, C.deep); g.restore(); g.translate(0, home - press * 2); g.beginPath(); g.rect(-320, brim - home - 2, 188, 40); g.fillStyle = C.ink; g.fill(); g.restore();       // a cut through a light edge and the dark on it leaves a grey hair: ink over it
      for (const f of toes) {
        claw(f, () => { V.clawRim.fill(g, C.pale); V.claw.fill(g, C.ink); line(g, [[-8, 0, 0.8], [-7.6, 18, 4.4], [-1, 40, 0.6]], C.pale); });            // the claw first, so the toe sits on it
        tube(g, [[...f.a, 36], [...f.b, 34], [...f.m, 29], [...f.e, 25]], skin, { w: [2.6, 7], ink: C.ink, blunt: 1.15, per: [6, 5, 5], inside: scute });
      }
      dot(g, -1, -51, 21, 16, skin); line(g, [[-18, -56, 1], [0, -45, 4.6], [17, -56, 1]], C.ink); g.restore();
    }));
  }
  function bossHand(g, t, s) {
    s = leaving(s, t);
    const p = V.pose(s, t), dark = s.enraged > 0.5, q = poise(t, s, p); g.save(); if (Stage.view.side && p.sink) sleeveless(g, -3e3, smooth(0, 12, p.sink * 0.3)); if (p.sink) g.translate(0, p.sink * 0.3); if (s.enraged < 0.56) talon(g, t, s, p, Math.max(smooth(0, 1, s.lift), smooth(0.5, 0.56, s.enraged))); g.restore();
    if (!dark && p.over >= 0.5) { g.save(); sleeveless(g, 3e3, 1); if (p.sink) g.translate(0, p.sink); raven(g, t, s, p, q); g.restore(); }
    if (dark) { g.save(); sleeveless(g, 3e3, 1); if (p.sink) g.translate(0, p.sink); outside(g, t, s, p, q); g.restore(); }
    if (dark && V.reach && V.reach.k <= 0.5) { g.save(); if (p.sink) g.translate(0, p.sink * 0.6); longHand(g, t, V.reach); g.restore(); }
  }

  /* ================================================================ MURDER  (page space)
     Somebody he knows. It sits down next to the X it wants, and nobody has to guess which, because there is an arrow. At MURDER.hit it has it in its claws, BT.Board moves the
     mark, in MURDER.carry seconds, and the crow goes the same way at the same time. Then it lets go, and is off without it. */
  const MURDER = { dur: 1.25, hit: 0.42, carry: 0.24 };
  const FEATHERS = { ink: C.ink, eye: C.accent, rim: C.pale, sheen: C.deep, gape: C.hot };
  /* where four squares meet, so that it hides none of them. On the edge of the page it sits on the inner side */
  const seat = (c, i, a) => { const d = c.c === 0 ? 1 : c.c === a.cols - 1 ? -1 : i % 2 ? -1 : 1; return [c.x + d * c.size * 0.5, c.y - c.size * 0.26, c.size / 146, d]; };
  function telegraph(g, t, a) {
    if (!M) throw new Error('not built');
    a.cells.forEach((c, i) => {
      const [x, y, k, d] = seat(c, i, a), u = (t + i * 1.3) % 2.6, o = { peck: u < 0.9 ? Math.pow(Math.abs(Math.sin(u / 0.9 * Math.PI * 2)), 3) * 0.9 : 0.12, look: 0.9, down: 0.8, tilt: u > 1.5 && u < 2.1 ? -0.3 : 0 };
      g.save(); g.translate(x, y); g.scale(d > 0 ? -k : k, k); crow(g, t, o, FEATHERS); g.restore();             // facing what it is sitting next to
    });
  }
  function plume(g, x, y, a, k, color) { at(g, x, y, a, k, () => { g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-12, 8, -6, -14); g.lineTo(-10, -12); g.quadraticCurveTo(-4, -26, 6, -32); g.quadraticCurveTo(12, -10, 7, 4); g.lineTo(12, 4); g.quadraticCurveTo(8, 16, 0, 26); g.fillStyle = color; g.fill(); }); }
  const attack = {
    dur: MURDER.dur, hit: MURDER.hit / MURDER.dur,
    draw(g, p, a) {
      if (!M) throw new Error('not built');
      const t = p * MURDER.dur, u = t - MURDER.hit, way = (a.plan && a.plan.arrows) || [];
      a.cells.forEach((c, i) => {
        const [sx, sy, sk, d] = seat(c, i, a), z = c.size, q = way[i], b = q ? a.cell(q.to.r, q.to.c) : c, far = Math.hypot(b.x - c.x, b.y - c.y), show = (x, y, f, k, turn, o) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(f * k, k); crow(g, t, o, FEATHERS); g.restore(); };
        if (u < 0) {                                                 // it crouches, it goes straight up, and it comes straight down: two frames for the last part
          const k = clamp(t / 0.34), up = smooth(0.17, 0.32, t), fall = clamp((t - 0.35) / 0.07), h = up * (1 - fall * fall);
          show(lerp(sx, c.x, Math.max(up * 0.8, fall)), lerp(sy + k * 5 * (1 - up), c.y - z * 0.16, fall) - h * z * 0.95, d > 0 ? -1 : 1, sk * (1 + 0.5 * Math.max(up, fall)), 0, { peck: 0.25 * k * (1 - up) + 0.5 * fall, look: 0.9, down: up > 0.5 ? 0.9 : -0.6, cross: true, wings: Math.max(k * 0.6, up), beat: up > 0.4 ? lerp(-0.6, 1.1, fall) : 0.75, caw: up > 0.3 }); return;
        }
        const v = clamp(u / MURDER.carry), e = 1 - Math.pow(1 - v, 1.7), off = clamp((u - MURDER.carry - 0.06) / 0.5), f = b.x < c.x ? -1 : 1; if (off >= 1) return;
        for (let j = 0; j < 3; j++) { const w = u / (0.5 + 0.1 * j); if (w < 1) plume(g, c.x + (j - 1) * z * (0.3 + 0.5 * w) + Math.sin(w * 8 + j) * 6, c.y - z * 0.2 + (w * w * 1.1 - Math.sin(w * Math.PI) * 0.5) * z, j * 2 + w * 4, (1 - w * 0.7) * z / 86, C.ink); }
        show(lerp(c.x, b.x, e) + f * 170 * off * off, lerp(c.y, b.y, e) - z * 0.16 - Math.sin(v * Math.PI) * (12 + far * 0.12) - 360 * Math.pow(off, 1.5), f, sk * 1.5, f * (v < 1 ? 0.12 : -0.3 * off), { wings: 1, beat: Math.sin(u * 27) * 0.8, look: 0.7, down: v < 1 ? -0.3 : 0.7 - off, caw: off > 0.1 });
      });
    },
  };
  /* during the change: the ink on her fingers grows feathers */
  function morphBeat(g, t, p) {
    const k = (p - 0.24) / 0.13; if (k < 0 || k > 1) return;
    const out = outBack(clamp(k * 2.2)), back = 1 - smooth(0.72, 1, k);
    for (let i = 0; i < 15; i++) { const u = (i - 7) / 7, a = u * 2.1, r = 60 + 66 * out; at(g, -34 + Math.sin(a) * r * 1.05, -196 - Math.cos(a) * r, a + noise1(t * 20, i) * 0.03, (0.16 + 0.62 * out) * (i % 2 ? 0.78 : 1) * back + 0.01, () => V.great.draw(g)); }       // a crown of them, and her eyes in the middle
  }

  function build() {
    L = {}; buildRoom(); buildPaige(); buildNight(); buildRaven();
    for (const k in L) if (k !== 'fire' && k !== 'tint' && k !== 'dusk') L[k].paint();
    seed(Stage.view.r > 258 ? 123003 : 123002);      // her pictures are inked from here on, and nothing that was drawn before them (his churchyard) may move a hair of hers
    // what she is seen with comes first. His pages, the last page and the props can wait: for a quiet moment if somebody keeps a list of those, else until they are asked for
    [...P.sprites, ...N.sprites, ...V.sprites].forEach((s) => { if (!s.late || BT.Ink.queue) s.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...P.sprites, ...N.sprites, ...V.sprites].forEach((s) => s.free()); R = P = N = V = M = L = null; kept = {}; }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.literature = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat, pry: PRY };
})(window.BT = window.BT || {});

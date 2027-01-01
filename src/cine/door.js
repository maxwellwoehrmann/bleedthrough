/* TIC TAC GO: the basement door. Mr. Grout has stepped aside, and the key that we have taped together ourselves does the rest. On its own.
     Cine.door({ run }) -> Promise      the film. After it comes the map of what is down there (src/cine/down.js)
     Cine.door.draw(g, u)               any second of it on its own, on the whole glass. Nothing in it remembers anything. at: the seconds, dur, haste, calm: four pictures and nothing that moves
     Cine.door.ahead() -> [jobs]        what can be painted before it begins
     Cine.door.standing(g, o)           the door in its frame, shut, for a room in which somebody stands in front of it (src/subjects/grout.js). o.brass: the color of its lock where nothing may be as yellow as GO!
   The space of the film is that of the lock: 0,0 is the keyhole. The door is hung on the left and has its lock on the right.
   NOBODY HOLDS THE KEY. It hangs in the air and looks at the lock, because something behind the door wants it to. It has no face that moves, it is a key: all it has is a light in its eyes */
(function (BT) {
  'use strict';
  const Cine = BT.Cine, Stage = BT.Stage, F = BT.Figure, { clamp, lerp, smooth, outCubic, inCubic, outBack, rnd, TAU } = BT.Ink, { track, line, at, dot } = F, { sin, cos, max, min, abs, PI } = Math;
  const INK = '#0c1216', NIGHT = '#14100f', STEEL = '#35606e', TILES = '#1e3a45', LIT = '#8fd0c7', PALE = '#e9efe6', BRASS = '#ffc914', V = ['#1a1230', '#2d2166', '#5238b0', '#9a82f5'], RED = '#d3231b';
  /* in     the door, shut, and what presses out round it. Then closer          key hang look   the key comes, hangs there, and there is a light in its eyes, and one in the keyhole          aim shoot home   it takes a run and is in
     stick  it does not want to          hold   a moment in which nothing happens          turn   and then it does, slowly, and one strip of tape comes loose at one end          snap clunk   round, and back go the bolts
     back   a step back          open   by itself, and the key stays where it is          go   over the threshold          end */
  const T = { in: 0.2, near: 0.62, key: 0.24, hang: 0.72, look: 0.8, aim: 1.16, shoot: 1.36, home: 1.44, stick: 1.62, hold: 1.76, turn: 2.0, snap: 2.36, clunk: 2.46, bolt: 2.56, back: 2.66, open: 2.8, wide: 3.7, go: 3.28, sill: 4.18, end: 4.4 }, STILLS = [[0, T.look + 0.24], [1, T.open - 0.01], [2, 3.2], [2.9, T.end]];

  // ================================================================ THE DOOR
  const HINGE = -470, EDGE = 96, TOP = -470, FLOOR = 430, WIDE = EDGE - HINGE, HIGH = FLOOR - TOP, POST = 46, MID = (HINGE + EDGE) / 2, BANDS = [TOP + 74, FLOOR - 168];
  const quad = (g, a, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]); g.closePath(); g.fill(); }, box = (x, y, w, h, c = 0) => (c ? `${x + c},${y}! ${x + w - c},${y}! ${x + w},${y + c}! ${x + w},${y + h - c}! ${x + w - c},${y + h}! ${x + c},${y + h}! ${x},${y + h - c}! ${x},${y + c}!` : `${x},${y}! ${x + w},${y}! ${x + w},${y + h}! ${x},${y + h}!`);
  /* like BT.Cut.body, which is made for things of the size of a knickknack and has no room for a door */
  const shapes = new Map(); function body(g, str, color, dark, inside, w = [4, 11]) {
    const key = str + w, f = shapes.get(key) || (() => { const q = BT.Ink.knife.form(str, { w, shade: 1, step: 3 }), rest = new Path2D(); rest.rect(-3e3, -3e3, 6e3, 6e3); rest.addPath(q.inn.p[0]); const r = { mid: q.mid.p[0], out: q.out.p[0], rest }; shapes.set(key, r); return r; })();
    g.fillStyle = color; g.fill(f.mid); if (dark || inside) { g.save(); g.clip(f.mid); if (inside) inside(g); if (dark) BT.Cut.flat(g, dark, INK); g.restore(); } g.save(); g.clip(f.rest, 'evenodd'); g.fillStyle = INK; g.fill(f.out); g.restore();
  }
  const rivet = (g, x, y, r = 9) => { dot(g, x + 1.6, y + 2, r + 3, r + 3, INK); dot(g, x, y, r, r, LIT); dot(g, x + r * 0.3, y + r * 0.34, r * 0.66, r * 0.62, STEEL); }, words = (g, s, x, y, z, c, font, a = 0) => at(g, x, y, a, 1, () => { g.font = `${z}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 0); });
  /* where the light lets go of the steel it does so in strokes: down the side of the lock, and up from the floor. Made once */
  let comb = null; const combed = () => comb || (comb = (() => { const { feather, merge, seed } = BT.Ink.knife; seed(417000); const side = `${EDGE - 24},${TOP} ${EDGE - 24},-240 ${EDGE - 24},0 ${EDGE - 24},${FLOOR - 250} ${MID + 120},${FLOOR - 104} ${MID + 32},${FLOOR + 30}`, foot = `${HINGE},${FLOOR + 4} ${MID - 60},${FLOOR + 4} ${MID + 40},${FLOOR + 4}`;
    return merge(feather(side, { n: 46, len: [22, 74], w: 20, dir: PI - 0.12, flat: 1 }), feather(side, { n: 20, len: [74, 168], w: 13, dir: PI - 0.12, flat: 1 }), feather(foot, { n: 30, len: [20, 90], w: 20, dir: -PI / 2 + 0.16, flat: 1 })); })());
  /* one leaf of steel that has been painted over too often, two bands with rivets, a lock that means it. bolts: how far they are back, or false: no lock yet, somebody still has to paint something under it */
  function leaf(g, o = {}) {
    const { flat } = BT.Cut;
    body(g, box(HINGE, TOP, WIDE, HIGH), STEEL, `${EDGE - 26},${TOP - 40}! 200,${TOP - 40}! 200,${FLOOR + 40}! ${MID + 30},${FLOOR + 40}! ${EDGE - 26},${FLOOR - 250}!`, () => {
      combed().fill(g, INK); flat(g, box(HINGE - 20, TOP - 20, 36, HIGH + 40), LIT); flat(g, `${HINGE + 60},${TOP - 20}! ${HINGE + 116},${TOP - 20}! ${HINGE + 10},${TOP + 160}! ${HINGE + 10},${TOP + 66}!`, LIT);
      /* somebody has wanted to get out, once. Seen from here that is three dents that stand out */
      for (const [x, y, r] of [[-190, 128, 30], [-118, 176, 22], [-226, 206, 17]]) { line(g, [[x - r, y + r * 0.4, 1], [x - r * 0.7, y - r * 0.6, 6], [x + r * 0.2, y - r, 1]], LIT); line(g, [[x + r, y - r * 0.3, 1], [x + r * 0.7, y + r * 0.7, 9], [x - r * 0.3, y + r, 1]], INK); }
    }, [5, 13]);
    for (const y of o.bands || BANDS) { body(g, box(HINGE - 12, y, WIDE + 2, 74, 10), STEEL, `${HINGE - 40},${y + 52}! 200,${y + 48}! 200,${y + 120}! ${HINGE - 40},${y + 120}!`, () => flat(g, box(HINGE - 40, y - 6, WIDE * 0.62, 16), LIT), [4, 11]); for (let i = 0; i < 5; i++) rivet(g, HINGE + 42 + i * 121, y + 35, 12); }
    for (const y of (o.bands || BANDS).map((y) => y - 14)) { body(g, box(HINGE - 34, y, 40, 102, 12), INK, null, () => flat(g, box(HINGE - 30, y + 8, 10, 80), LIT), [3, 6]); }
    /* it says so on the door, and the one who wrote it has been asked */
    if (o.sign !== false) at(g, MID - 30, -262, -0.035, 1, () => { body(g, box(-168, -66, 336, 118), PALE, null, () => flat(g, '-200,40! 200,30! 200,90! -200,90!', LIT), [4, 11]); words(g, 'KEEP OUT', 0, -2, 78, INK, 'Thick'); for (const [x, y] of [[-152, -50], [152, -51], [-152, 36], [152, 35]]) dot(g, x, y, 5, 5, INK); });
    if (o.sign !== false) at(g, MID + 92, -166, 0.06, 1, () => { body(g, '-108,-28! 106,-32! 110,24! 30,28! 22,20! 8,29! -110,26!', PALE, null, null, [3, 8]); words(g, 'this means me too. G.', 0, -2, 20, RED, 'Hand'); });
    if (o.bolts === false) return; g.save(); if (o.bolts) { g.beginPath(); g.rect(HINGE, TOP, WIDE - 4, HIGH); g.clip(); } bolts(g, o.bolts || 0); g.restore(); lock(g, o.brass, o.glow);
  }
  /* the plate. glow: what shines through the hole as long as nothing is in it */
  function lock(g, brass = BRASS, glow = false) {
    body(g, box(-58, -92, 116, 196, 14), brass, '34,-140! 100,-140! 100,160! -20,160! -14,84! 34,60!', () => BT.Cut.flat(g, '-80,-110! -34,-110! -70,40! -90,40!', PALE));
    for (const [x, y] of [[-40, -74], [40, -74], [-40, 86], [40, 86]]) { dot(g, x, y, 9, 9, INK); dot(g, x - 1, y - 1, 5.4, 5.4, x > 0 ? STEEL : PALE); } hole(g); if (glow) { at(g, 0, 3, 0, 0.7, () => hole(g, V[2])); dot(g, -2, 1, 7, 8, V[3]); }
  }
  /* shut, with its frame, its bolts and whatever comes out beside it: for a room in which somebody stands in front of it. o as for leaf; bands: somewhere else, where one can see them; sign: false where somebody's head would be in front of it */
  function standing(g, o = {}) { frame(g); leaf(g, { ...o, bolts: false }); behind(g, 3, { p: 0.9 }); bolts(g, 0); lock(g, o.brass, true); loops(g); }
  const slot = (g) => { g.beginPath(); g.arc(0, 0, 22, PI * 0.76, PI * 2.24); g.lineTo(21, 60); g.lineTo(-21, 60); g.closePath(); }, hole = (g, c = INK) => { g.fillStyle = c; slot(g); g.fill(); };
  /* two of them, out of the lock and into the wall. Back is back: k 1 */
  function bolts(g, k, k2 = k) { const { flat } = BT.Cut; for (const [y, q] of [[-66, k], [56, k2]]) at(g, -62 * q, 0, 0, 1, () => { body(g, box(-20, y, 162, 34, 5), LIT, `-40,${y + 22}! 200,${y + 20}! 200,${y + 60}! -40,${y + 60}!`, () => flat(g, box(-30, y + 4, 200, 6), PALE), [4, 9]); }); }
  /* where they go in: two iron loops on the frame, in front of them */
  function loops(g) { for (const y of [-66, 56]) body(g, box(EDGE + 15, y - 13, 30, 60, 6), STEEL, `${EDGE + 34},${y - 40}! 200,${y - 40}! 200,${y + 90}! ${EDGE + 34},${y + 90}!`, null, [4, 9]); }
  /* his tiles, and the frame. Where the light does not get to there are none */
  let wall = null; const TILE = 118, AWAY = Math.atan2(0.8, 0.5);      // that way the light goes
  function tiles() { if (wall) return wall; const Q = rnd(417), a = new Path2D(), b = new Path2D(), c_ = [], poly = (p, q) => { q.forEach((z, i) => (i ? p.lineTo(z[0], z[1]) : p.moveTo(z[0], z[1]))); p.closePath(); };
    for (let j = -14; j < 5; j++) for (let i = -22; i < 19; i++) { const x = i * TILE - 14, y = FLOOR + j * TILE - 8 - TILE + 118, J = () => Q.range(-1.6, 1.6), w = 4, c = TILE - w, k = Q(), u = x * 0.5 + y * 0.8 + (k - 0.5) * 90; if (y > FLOOR - 30 || u > 210 || k < 0.05) continue; const q = [[x + w + J(), y + w + J()], [x + c + J(), y + w + J()], [x + c + J(), min(FLOOR - 12, y + c + J())], [x + w + J(), min(FLOOR - 12, y + c + J())]]; poly(a, q); { const d = clamp((u + 330) / 480); if (d > 0) c_.push([x, y, BT.Ink.knife.hatch(q.map((z) => `${z[0]},${z[1]}!`).join(' '), { a: AWAY - 1.2 + k * 0.5, s: lerp(20, 9, d), w: lerp(3, 8.4, d), fray: lerp(60, 8, d), bow: 2, seed: 9000 + i * 31 + j * 7 })]); } if (k > 0.93) poly(b, [q[1], q[2], q[3], [x + 40, y + 70]]); else if (k > 0.86) poly(b, [[x + 30, y], [x + 38, y], [x + 62, y + 58], [x + 50, y + TILE], [x + 42, y + TILE], [x + 52, y + 60]]); }
    return (wall = { a, b, c: c_ }); }
  function room(g, [x0, x1, y0, y1]) {
    const w = tiles(); g.fillStyle = INK; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.fillStyle = TILES; g.fill(w.a); g.fillStyle = INK; g.fill(w.b); for (const [x, y, h] of w.c) if (x < x1 && x + TILE > x0 && y < y1 && y + TILE > y0) h.fill(g, INK);
frame(g);
  }
  function frame(g) {
    quad(g, [HINGE - POST, TOP - POST, EDGE + POST, TOP - POST, EDGE + POST, FLOOR, HINGE - POST, FLOOR], INK); quad(g, [HINGE - POST + 12, TOP - POST + 12, EDGE + POST - 10, TOP - POST + 12, EDGE + POST - 24, TOP - POST + 26, HINGE - POST + 24, TOP - POST + 26, HINGE - POST + 24, FLOOR, HINGE - POST + 12, FLOOR], LIT); quad(g, [EDGE + POST - 24, TOP - POST + 26, EDGE + POST - 12, TOP - POST + 14, EDGE + POST - 12, FLOOR, EDGE + POST - 24, FLOOR], STEEL);
  }

  // ================================================================ WHAT IS BEHIND IT
  /* p 0..1: how hard it presses. Beside the door it runs down, under the door it lies already. All of it stays outside of the door: that is painted afterwards */
  function behind(g, t, o = {}) {
    const p = o.p === undefined ? 1 : o.p, G = BT.Goo, w = (i) => (0.82 + 0.18 * sin(t * 2.1 + i * 1.7)) * p, X = EDGE + 6; if (p <= 0.02) return;
    [['astronomy', TOP + 40, 250, 21], ['gym', -176, 92, 19], ['chemistry', 142, 190, 23]].forEach(([id, y, l, z], i) => { l *= 0.55 + 0.45 * min(1.4, p); const e = z * w(i); if (e > 1.5) G.run(g, [[X + 4, y - 4, e * 0.3], [X - 1, y + l * 0.25, e * 0.95], [X - 3 + 2 * sin(t + i), y + l * 0.68, e * 0.72], [X - 6, y + l + 6 * sin(t * 0.9 + i), e * 1.75]], id, { edge: 4 }); });
    /* under it a puddle, all of them in one */
    const x0 = HINGE + 26, x1 = EDGE + 30, edge = (x, h) => { const u = (x - x0) / (x1 - x0); return FLOOR + 3 + h + p * (16 + 9 * sin(u * 15 + 1 + sin(t * 0.8) * 0.3) + 7 * sin(u * 6.1 + 4)) * Math.pow(max(0, sin(PI * clamp(u))), 0.4); };
    const pool = (h) => { g.beginPath(); g.moveTo(x0 - h, FLOOR - 7 - h * 0.6); for (let i = 0; i <= 48; i++) g.lineTo(lerp(x0 - h, x1 + h, i / 48), edge(lerp(x0, x1, i / 48), h)); g.lineTo(x1 + h, FLOOR - 7 - h * 0.6); g.closePath(); }; pool(5); g.fillStyle = NIGHT; g.fill();
    g.save(); pool(0); g.clip(); G.bands(g, ['art', 'gym', 'astronomy', 'chemistry'], x0 - 8, x1 + 8, (i, x) => FLOOR - 12 + i * 11 + 4 * sin(x / 46 + i * 1.9 + t * (i % 2 ? 1.1 : -0.9)), { low: FLOOR + 60, thick: [2.4, 7], step: 9 }); g.restore();
  }
  /* The stair, in glass pixels: x, y where it leads to, k: 1 when it fills the glass. One looks down it, so of every step there is the tread and its far edge, and the light comes from below. up: how far it has come up already */
  const STEPS = 9, FALL = 0.79, TREADS = ['#0e0b14', '#0f0b17', '#130e20', V[0], '#231a4a', V[1], '#3d2c8a', V[2], '#7259d2'], NOSE = [V[1], V[2], '#df3d1c', V[2], '#1f9d8b', V[3], '#e0288a', V[3], PALE];
  function stair(g, t, x, y, k, up, W, H) {
    const q = Math.hypot(W, H) * k * 0.5, near = min(H * 0.62, H * 0.5 + W * 0.05) * k, far = -H * 0.13 * k, wn = max(W * 0.62, H * 0.42) * k, wf = max(W * 0.1, H * 0.085) * k, all = 1 - Math.pow(FALL, STEPS), way = (s) => (1 - Math.pow(FALL, s * STEPS)) / all, Y = (s) => lerp(near, far, way(s)), Z = (s) => lerp(wn, wf, way(s)), br = 1 + 0.03 * sin(t * 1.7);
    g.save(); g.translate(x, y); g.fillStyle = NIGHT; g.fillRect(-W * 2, -H * 2, W * 4, H * 4);
    /* light: three sheets of it, one behind the other */
    const fan = (r, c, seed, lift) => { const Q = rnd(seed), n = 11; g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) { const a = PI + i / n * PI, e = r * (i % 2 ? 1 : 0.72 + 0.12 * Q()) * (1 + 0.04 * sin(t * 1.4 + i * 2 + seed)); g.lineTo(cos(a) * e * 1.05, far + lift + sin(a) * e * 0.92); } g.lineTo(wn * 1.4 * r / q, near); g.lineTo(-wn * 1.4 * r / q, near); g.closePath(); g.fill(); };
    fan(q * 0.74, V[0], 5, 0); fan(q * 0.47 * br, V[1], 9, 0); fan(q * 0.27 * br, V[2], 13, 0); fan(q * 0.145 * br, V[3], 17, 0);
    /* the lake it all comes out of */
    BT.Goo.bands(g, ['art', 'gym', 'astronomy', 'chemistry'], -wf * 1.7, wf * 1.7, (i, X) => far - wf * 0.52 + i * wf * 0.2 - wf * 0.05 * sin(X / wf * 4 + i * 2 + t * (i % 2 ? 1.3 : -1.1)), { low: far + 4, thick: [max(1.6, wf * 0.035), max(4, wf * 0.12)], step: max(3, wf * 0.06) });
    for (const d of [-1, 1]) { quad(g, [d * wf, far, d * wf * 1.75, far - wf * 0.9, d * wn * 1.9, near - wn * 0.5, d * wn * 1.9, near + H, d * wn, near], NIGHT); quad(g, [d * wf, far, d * wf * 1.75, far - wf * 0.9, d * wf * 2.7, far - wf * 1.05, d * wf * 1.62, far + wf * 0.32], V[2]); quad(g, [d * wf * 1.62, far + wf * 0.32, d * wf * 2.7, far - wf * 1.05, d * wf * 4.2, far - wf * 1.2, d * wf * 2.6, far + wf * 0.95], V[1]); quad(g, [d * wf * 2.6, far + wf * 0.95, d * wf * 4.2, far - wf * 1.2, d * wf * 7, far - wf * 1.5, d * wf * 4.4, far + wf * 1.98], V[0]); }
    for (let i = STEPS - 1; i >= 0; i--) { const a = i / STEPS, b = (i + 1) / STEPS, ya = i ? Y(a) : near + H, yb = Y(b), za = i ? Z(a) * 0.985 : wn * 1.7, zb = Z(b) * 1.07, h = max(1.4, (Y(a) - yb) * 0.14); quad(g, [-za, ya, za, ya, zb, yb, -zb, yb], TREADS[i]); quad(g, [-zb * 1.01, yb - h * 0.5, zb * 1.01, yb - h * 0.5, zb * 1.012, yb + h * 0.7, -zb * 1.012, yb + h * 0.7], NIGHT); quad(g, [-zb * 0.98, yb + h * 0.7, zb * 0.98, yb + h * 0.7, zb * 0.95, yb + h * 1.25, -zb * 0.95, yb + h * 1.25], NOSE[i]); }
    /* it comes up. One after the other, along the walls and down the middle, over one edge and the next */
    const runs = [['chemistry', -0.82, 0.12, 0.62, 0], ['astronomy', 0.8, 0.16, 0.86, 0.06], ['gym', -0.42, 0.11, 0.5, 0.18], ['art', 0.34, 0.15, 0.74, 0.12], ['myth', -0.12, 0.09, 0.36, 0.26]];
    for (const [id, X, z, far1, wait] of runs) { const e = outCubic(clamp((up - wait) / (1 - wait))) * far1; if (e < 0.03) continue; const pts = [], n = max(3, Math.ceil(e * 9)); for (let i = 0; i <= n; i++) { const s = lerp(1.02, 1 - e, i / n), W1 = Z(s); pts.push([W1 * (X + 0.05 * sin(s * 21 + X * 9 + t * 0.6)), Y(s) - W1 * 0.03 * abs(sin(s * STEPS * PI)), W1 * z * (i === n ? 1.5 : i === n - 1 ? 1.05 : 0.85 + 0.14 * sin(s * 17 + t))]); } BT.Goo.run(g, pts, id, { edge: max(2, 5 * k) }); }
    g.restore();
  }

  // ================================================================ THE KEY
  /* Its own drawing (BT.Key), in two halves: the skull, which turns like a wheel, and the shaft behind it with the ribs and the bit.
     x, y: the middle of the skull. phi: which way the shaft points. f: how much of its length one sees, 1 from the side and less when it points into the door. s: how large. psi: the skull. a: how far the shaft has turned. cut: where along the shaft the door begins, whatever is behind that is in the lock and gone. h: how far it is away from the door */
  const NECK = 28, RIBS = 48, ESSENCE = [V[2], '#e0288a', '#ff9d2e'];
  function pose(u) {
    const calm = Stage.calm, come = outCubic((u - T.key) / (T.hang - T.key)), aim = smooth(T.aim, T.shoot - 0.05, u), shoot = inCubic((u - T.shoot) / (T.home - T.shoot)), sway = calm ? 0 : sin((u - T.key) * 6.2) * (1 - aim), run = track(u, [[T.aim, 0], [T.shoot - 0.06, 18, true], [T.shoot, 20]]);
    const shiver = calm ? 0 : sin(u * 74) * (smooth(T.stick, T.stick + 0.06, u) * (1 - smooth(T.hold - 0.06, T.hold, u)) * 1.4 + smooth(T.turn - 0.14, T.turn, u) * (1 - smooth(T.snap - 0.02, T.snap, u)) * 1.2);
    const th = track(u, [[T.stick, 0], [T.stick + 0.06, 17, true], [T.stick + 0.13, 11], [T.hold, 12], [T.turn, 12], [T.turn + 0.08, 21], [T.turn + 0.17, 23], [T.snap, 40], [T.clunk, 197, true], [T.clunk + 0.1, 174], [T.clunk + 0.2, 180]]), lag = track(u, [[T.stick, 0], [T.stick + 0.06, 9, true], [T.turn, 7], [T.snap, 16], [T.clunk, 0, true]]);
    const phi = lerp(lerp(2.23 + 0.05 * sway + 0.5 * (1 - come), 2.72, aim), 2.45, shoot), s = lerp(1.5, 1.44, shoot), f = lerp(1, 0.62, shoot), d = lerp(lerp(219, 195, aim) + run, (RIBS + NECK) * 1.44 * 0.62, shoot), up = u < T.home ? 1 : 1 - outBack(clamp((u - T.home) / 0.16)), D = PI / 180;
    return { x: -d * cos(phi) + 40 * (1 - aim) + 380 * (1 - come), y: -d * sin(phi) + (85 + 5 * sway) * (1 - aim) + 60 * (1 - come), phi, f, s, psi: (phi - PI / 2) * up + (th + shiver) * D, a: (th - lag + shiver * 0.4) * D, cut: shoot > 0 ? min(78, d / (s * f) - NECK) : 78, h: 1 - shoot, in_: shoot >= 1, there: u > T.key,
      lift: track(u, [[T.turn, 0], [T.turn + 0.08, 0.45, true], [T.turn + 0.17, 0.4], [T.turn + 0.26, 0.8, true], [T.snap, 0.75], [T.clunk, 1, true], [T.clunk + 0.2, 0.75]]), glow: smooth(T.look, T.look + 0.18, u) * (calm ? 1 : 0.9 + 0.1 * sin(u * 9)) };
  }
  /* seen a little from the side even then, so the wheel is not quite round */
  const wheel = (g, p, fn) => { g.save(); g.translate(p.x, p.y); if (p.in_) { g.rotate(p.phi); g.scale(0.94, 1); g.rotate(-p.phi); } g.rotate(p.psi); g.scale(p.s, p.s); g.translate(0, NECK); fn(); g.restore(); };
  const shaft = (g, p, fn) => { const w = 1 - 0.36 * sin(p.a) * sin(p.a); g.save(); g.transform(sin(p.phi) * p.s * w, -cos(p.phi) * p.s * w, cos(p.phi) * p.s * p.f, sin(p.phi) * p.s * p.f, p.x, p.y); g.translate(0, NECK); g.beginPath(); g.rect(-60, -NECK, 120, NECK + p.cut); g.clip(); fn(); g.restore(); };
  function key(g, p) {
    const kept = pictures(Stage.view), tape = ([x, y, l, a, seed]) => BT.Paper.tape(g, x, y, l, a, { w: 11.6, seed }), S = BT.Key.STRAPS; shaft(g, p, () => { kept.low.draw(g, 0, 40); tape(S[1]); tape(S[0]); });
    wheel(g, p, () => { kept.top.draw(g, 0, -26);
      if (p.glow > 0.02) for (const x of [-12, 10.8]) ESSENCE.forEach((c, i) => dot(g, x, -34 + i * 0.5, [6.4, 4.3, 2.2][i] * p.glow, [7, 4.8, 2.5][i] * p.glow, c));
      if (p.lift <= 0) return tape(S[2]); const [x, y, l, a, seed] = S[2], d = 11 * p.lift;
      at(g, x, y, a, 1, () => { g.save(); g.beginPath(); g.rect(-l, -30, l * 1.5 - d, 60); g.clip(); BT.Paper.tape(g, 0, 0, l, 0, { w: 11.6, seed }); g.restore();
        /* what is loose stands up and shows its other side */
        at(g, l / 2 - d, 0, 0, 1, () => { const e = d * 1.15, b = 0.5 + 0.9 * p.lift, X = cos(b) * e, Y = sin(b) * e; quad(g, [-1.6, 7.4, 1.6, 8.6, X - 2, Y + 8, X + 3, Y + 7.4, X + 2.6, Y - 6, -1.6, -8.6], NIGHT); quad(g, [0, 5.8, X + 0.4, Y + 5.6, X - 0.8, Y + 1.6, X + 0.8, Y - 1.4, X, Y - 5, 0, -5.8], '#fff3cf'); }); }); });
  }
  /* what falls onto the door, in one flat shape: all of it as long as it hangs there, afterwards only the skull */
  function shade(g, p) { const kept = pictures(Stage.view); g.save(); g.globalAlpha *= 0.42; g.translate(-13 - 26 * p.h, 17 + 40 * p.h); if (p.in_) wheel(g, p, () => kept.castTop.draw(g, 0, -26)); else { g.translate(p.x, p.y); g.rotate(p.phi - PI / 2); g.scale(p.s, p.s * lerp(p.f, 1, 0.5)); g.translate(0, NECK); kept.castAll.draw(g, 0, 8); } g.restore(); }
  /* the keyhole answers */
  function answer(g, k) { if (k > 0.02) ESSENCE.forEach((c, i) => at(g, 0, 3 + i * 2, 0, [0.72, 0.5, 0.28][i] * (i ? k : 1), () => hole(g, c))); }
  /* it goes in hard, and off comes some paint */
  function dust(g, v) { if (v <= 0 || v >= 1) return; const Q = rnd(77); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + Q() * 0.4, r = 34 + (46 + 60 * Q()) * outCubic(v), z = (4 + 5 * Q()) * (1 - v * v), q = a * 3 + v * 4; g.save(); g.translate(cos(a) * r, 8 + sin(a) * r + 40 * v * v); g.rotate(q); quad(g, [-z - 2, -z - 1, z + 2, -z * 0.6 - 2, z + 1, z + 2, -z * 0.7 - 2, z + 1], NIGHT); quad(g, [-z, -z + 1, z, -z * 0.6, z - 1, z, -z * 0.7, z - 1], i % 3 ? PALE : LIT); g.restore(); } }

  // ================================================================ THE FILM
  /* k, and which place of the film lies in the middle of the glass */
  function camera(u, v) {
    const { W, H } = v, wide = W > H, far = min(H / 870, W / 660), end = max(W / WIDE, H / HIGH) * 1.5, m = (p, q, e) => [Math.exp(lerp(Math.log(p[0]), Math.log(q[0]), e)), lerp(p[1], q[1], e), lerp(p[2], q[2], e)];
    const door = [far, wide ? MID + 20 : MID + 4, wide ? 52 : -22], show = [min(H / 344, W / 376), wide ? 84 : 104, wide ? -6 : 0], lock = wide ? [H / 308, 36, 2] : [W / 296, 28, 8];
    let q = m(door, show, smooth(T.in, T.near, u)); const a = smooth(T.shoot + 0.02, T.home + 0.12, u), b = u < T.back ? 0 : outCubic((u - T.back) / 0.3), c = smooth(T.go, T.sill, u);
    if (a > 0) q = m(show, lock, a); if (a >= 1 && u < T.back + 0.3) q[0] *= 1 + 0.04 * smooth(T.hold, T.snap, u); if (b > 0) q = m(q, door, b); if (c > 0) q = m(door, [end, MID, 60], c * c * (3 - 2 * c) * 0.5 + c * 0.5); return q.concat(c);
  }
  /* what is kept: the key in its two halves, its shadow, and the leaf as large as it is when it swings, with the key in it. For this size of the glass, and only as long as the film runs */
  let kept = null, size = ''; const strike = () => { if (kept) for (const c of Object.values(kept)) c.free(); kept = null; size = ''; };
  function pictures(v) {
    const now = [v.W, v.H, v.dpr, Stage.epoch].join(); if (kept && size === now) return kept; strike(); size = now; const { cutout } = Cine.kit, K = BT.Key.P, z = v.dpr * 1.2, far = min(v.H / 870, v.W / 660) * z, near = min(v.H / 336, v.W / 292) * z * 1.5, put = (y, ...f) => (g) => { g.translate(0, -y); f.forEach((p) => p(g)); }, black = (y, ...f) => (g) => { put(y, ...f)(g); g.globalCompositeOperation = 'source-atop'; g.fillStyle = INK; g.fillRect(-200, -200, 400, 400); };
    kept = { top: cutout(84, 100, put(-26, K.head, K.jaw), near, 1), low: cutout(72, 104, put(40, K.stub, K.ribs, K.bit), near, 1), castTop: cutout(84, 100, black(-26, K.head, K.jaw), near * 0.5, 1), castAll: cutout(84, 170, black(8, K.stub, K.ribs, K.bit, K.head, K.jaw), near * 0.5, 1) };
    kept.leaf = cutout(WIDE + 90, HIGH + 30, (g) => { g.translate(-MID, -(TOP + FLOOR) / 2); leaf(g, { bolts: 1 }); const p = pose(T.open); shade(g, p); key(g, p); }, far, 1); return kept;
  }
  const burst = (g, x, y, r, n, seed, c) => { for (const [e, col] of [[1.16, NIGHT], [1, c]]) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * PI + seed, R = (i % 2 ? 0.56 : 1 + 0.2 * sin(i * 2.7 + seed)) * r * e; g.lineTo(x + cos(a) * R, y + sin(a) * R); } g.closePath(); g.fillStyle = col; g.fill(); } };
  function draw(g, u0) {
    const calm = Stage.calm, v = Stage.view, { W, H } = v, u = calm ? STILLS.reduce((a, [s, w]) => (u0 >= s ? w : a), STILLS[0][1]) : clamp(u0, 0, T.end), t = u + 3, [k, cx, cy, into] = camera(u, v), hit = (s, a, f = 13) => (calm || u < s ? 0 : a * Math.exp(-(u - s) * f));
    const jolt = hit(T.home, 9, 16) + hit(T.stick + 0.05, 4, 16) + hit(T.clunk, 11) + hit(T.bolt, 6), press = track(u, [[0, 0.72], [T.look, 0.76], [T.look + 0.2, 1.05], [T.aim, 0.9], [T.stick, 0.8], [T.hold, 0.62], [T.turn, 0.7], [T.clunk, 1.5, true], [T.open, 1.25]]);
    Stage.screen(g); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.translate(W / 2 + sin(u * 71) * jolt * v.z, H / 2 + cos(u * 83) * jolt * v.z); g.scale(k, k); g.translate(-cx, -cy); const seen = [cx - W / 2 / k - 20, cx + W / 2 / k + 20, cy - H / 2 / k - 20, cy + H / 2 / k + 20];
    room(g, seen); const wide = u < T.open ? 0 : track(u, [[T.open, 0], [T.open + 0.22, 0.2, true], [T.open + 0.4, 0.24], [T.wide, 1.36]]), rise = smooth(T.open, T.end, u);
    if (wide > 0) {
      g.save(); g.beginPath(); g.rect(HINGE, TOP, WIDE, HIGH); g.clip(); Stage.screen(g); const X = W / 2 + (MID - cx) * k, Y = H / 2 + (((TOP + FLOOR) / 2) - cy) * k * lerp(0.4, 1, into) * (1 - into), s = lerp(0.62, 1, into); stair(g, t, lerp(X, W / 2, into), Y, s, rise, W, H); g.restore();
      /* the light falls out over the floor and catches the frame */
      const e = smooth(0, 0.7, wide); quad(g, [lerp(EDGE, HINGE + 60, e), FLOOR + 6, EDGE, FLOOR + 6, EDGE + 120, FLOOR + 260, lerp(EDGE, HINGE - 160, e), FLOOR + 260], V[1]); quad(g, [lerp(EDGE, HINGE + 170, e), FLOOR + 6, EDGE - 40, FLOOR + 6, EDGE - 10, FLOOR + 170, lerp(EDGE, HINGE + 90, e), FLOOR + 170], V[2]); quad(g, [EDGE, TOP, EDGE + 15 * e, TOP - 10, EDGE + 15 * e, FLOOR, EDGE, FLOOR], V[3]);
      at(g, MID, FLOOR, 0, 1, () => Cine.kit.hinge(g, pictures(v).leaf, WIDE, HIGH, -1, wide));
    } else leaf(g, { bolts: false });
    if (wide < 0.3) behind(g, t, { p: press * (1 - wide / 0.3) });
    const p = pose(u), b = (s) => outBack(clamp((u - s) / 0.09)), rattle = hit(T.home, 5, 18);
    if (wide <= 0) { if (u > T.clunk && u < T.clunk + 0.12 && !calm) burst(g, 0, 6, 158, 13, 0.3, PALE); bolts(g, b(T.clunk), b(T.bolt)); at(g, sin(u * 190) * rattle, cos(u * 160) * rattle, 0, 1, () => { lock(g, BRASS, u < T.home); if (u < T.home) answer(g, p.glow); }); } loops(g);
    if (wide <= 0 && p.there) { if (!calm) dust(g, (u - T.home) / 0.34); shade(g, p); key(g, p); }
    g.restore(); Stage.screen(g);
  }
  const CUES = [[0.04, 'bubble', { pitch: -7 }], [0.3, 'bubble', { pitch: -4, vol: 0.8 }], [T.look, 'bubble', { pitch: 3, vol: 0.7 }], [T.look + 0.16, 'bubble', { pitch: 6, vol: 0.6 }], [T.home - 0.255, 'key_in'], [T.stick + 0.02, 'key_no'], [T.turn - 0.02, 'key_turn'], [T.clunk - 0.015, 'lock_clunk'], [T.open - 0.03, 'steel_open'], [T.open + 0.36, 'deep_breath']];
  function door() {
    let n = 0; const Q = Stage.calm ? [] : CUES, film = { get dur() { return door.dur; }, tapped() { if (film.rush) return false; film.rush = door.haste; return true; }, begin() { pictures(Stage.view); }, draw(g, t, dt, u) { while (n < Q.length && Q[n][0] <= u) { const q = Q[n++]; Cine.kit.sfx(q[1], q[2]); } draw(g, u); }, end: strike }; return Cine.play(film);
  }
  Object.defineProperty(door, 'dur', { get: () => (Stage.calm ? 3.8 : T.end) });
  Cine.door = Object.assign(door, { at: T, haste: 3, calm: STILLS, cues: CUES, draw, standing, leaf, behind, pose, key, ahead: () => [() => { if (BT.Audio && BT.Audio.heard) BT.Audio.heard([...new Set(CUES.map((q) => q[1]))]); }, () => { pictures(Stage.view); }], free: strike, camera, box: { HINGE, EDGE, TOP, FLOOR, POST } });
})(window.BT = window.BT || {});

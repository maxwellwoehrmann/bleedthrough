/* TIC TAC GO: Lunch. Patty across the tray, and the Lunch Lady, keeper of the ladle.

     TOOLS    slop, sausages, a sporkful of anything
     ROOM     the canteen after closing time: one bright hatch, chairs on the tables, somebody still cooking
     COLOUR   the oven glows first, and with the last blow everything does
     PATTY    poses, then parts, then draw
     KITCHEN  a furnace, lit from below, and a pot that has been on since 1974. In round two it boils over
     LADY     poses, then parts, then draw. MEATLOAF: phase two, and nobody asked for it
     CLEAN PLATE   telegraph and attack, in page space
   The echo: hairnet, curler, mole, spork (now a ladle), chewing, eyelids like roller shutters,
   and lunch, which looks back at Patty. It gets promoted: in round two it wears the hairnet.
   Everybody here is round, slow and heavy: a long wait, a tip, then all of it at once. Nothing has a corner except the tray. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;
  /* Where the hand lies. Upright: dx, dy from the corner of the page. Across it lies on the lower edge of their window, to the right of your heart: out is how far it is from its middle to the left of the finger next to the little one, which has to be seen.
     most: no further in than that, or it lies on the mouth. On a small glass one sees more of them below the mouth, and it may go further. With the left thumb there is no heart on that side, and half of it is what has to stay in the window. low: so much further over the edge */
  const beside = (dx, dy, o) => {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return q; const room = Math.max(0, q.y - dy + 30) * (o.room || 2.8); q.y += (o.low || 0) - (v.flip ? 0 : room * (o.high || 0.05));
    q.x = v.flip ? Math.max(dx - 300, Math.min(q.x, (v.pr - v.cx) / v.s + o.half)) : Math.min(o.most + room, (v.rest - (v.short ? 10 : 18) * v.z - v.cx) / v.s + o.out); return q;
  };
  /* how far to the side a hand goes that lets go. Across the window begins further left, and it leaves through the edge */
  const away = (x) => { const v = Stage.view; return v.side ? Math.max(190, x - v.l + 110) : 190; };
  /* across only the fingers go over the edge of their window: what is left of x, a sleeve or an arm, ends there. gone 0..1: the whole hand goes down behind it. The edge is taken in whole pixels, or a sleeve leaves a grey hair on it */
  const edge = () => { const v = Stage.view; return (v.hero[3] - v.desk) / v.s; };
  const sleeveless = (g, x, gone) => { if (!Stage.view.side) return; const y = edge(), w = y + (1 - gone) * 90; g.beginPath(); [[-3e3, -3e3], [3e3, -3e3], [3e3, w], [x, w], [x, y], [-3e3, y]].forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.clip(); };

  const C = { ink: '#1a0f0c', deep: '#3f7f6b', hot: '#cc2a1a', accent: '#e8b21a', pale: '#f4ecd0' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* over a small page the picture comes closer: this much of each side is gone then, 0 .. -34. Whatever has to be seen whole moves in by as much, and so does the arm that acts */
  const tight = () => { const v = Stage.view; return Math.max(-34, Math.min(0, (v.side ? (v.flip ? v.r - v.safe.right / v.s * 0.5 : (v.pl - v.cx) / v.s) : v.r) - 237)); };          // across it is the page that ends the window, or half a notch
  const narrow = (p, hand, elbow, f = 1) => { const n = tight() * f; if (!n) return p; const k = n * smooth(90, 170, p[hand][0]), q = (a) => [a[0] + k, ...a.slice(1)]; return { ...p, [hand]: q(p[hand]), [elbow]: q(p[elbow]) }; };
  const hand = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  let R = null, P = null, W = null, Q = null, L = null, colour = false;       // room, Patty, world, the queen of it, layers; colour: whose page it is

  /* ================================================================ TOOLS */
  /* a lump of something. wet edge, a cold side, one highlight, and peas. squash flattens it */
  function glob(g, x, y, r, t, sd, c, squash = 0, peas = 3) {
    if (r < 1.5) return; const n = 14, rx = r * (1 + squash * 0.5), ry = r * (1 - squash * 0.55), sx = x + rx * (c.thin || 0), sy = y + ry * (c.thin || 0), Q2 = [], q = (i) => Q2[(i + n) % n];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + 0.11 * Math.sin(a * 3 + sd + t * 2.6) + 0.06 * Math.sin(a * 5 - t * 3.7 + sd * 2); Q2.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k, Math.cos(a), Math.sin(a)]); }
    const path = (k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = q(i), b = q(i + 1), mx = x + (a[0] + b[0]) / 2 + (a[2] + b[2]) / 2 * k, my = y + (a[1] + b[1]) / 2 + (a[3] + b[3]) / 2 * k; i ? g.quadraticCurveTo(x + a[0] + a[2] * k, y + a[1] + a[3] * k, mx, my) : g.moveTo(mx, my); } g.closePath(); };
    path(Math.max(2.4, r * 0.1)); g.fillStyle = c.ink; g.fill(); path(0); g.fillStyle = c.fill; g.fill();
    if (c.shade) { g.save(); if (c.shade === c.ink) path(Math.max(2.4, r * 0.1)); g.clip(); g.fillStyle = c.shade; g.beginPath(); g.moveTo(sx - rx * 1.3, sy + ry * 0.5); g.quadraticCurveTo(sx - rx * 0.3, sy + ry * 0.1, sx + rx * 0.1, sy + ry * 0.42); g.quadraticCurveTo(sx + rx * 0.5, sy + ry * 0.5, sx + rx * 0.66, sy - ry * 1.1); g.lineTo(x + rx * 1.4, y - ry); g.lineTo(x + rx * 1.4, y + ry * 1.5); g.lineTo(x - rx * 1.4, y + ry * 1.5); g.fill(); g.restore(); }
    line(g, [[x - rx * 0.68, y - ry * 0.06, 0.6], [x - rx * 0.5, y - ry * 0.5, r * 0.15], [x - rx * 0.08, y - ry * 0.72, 0.8]], c.hi);
    for (let i = 0; i < peas; i++) { const a = sd * 1.7 + i * 2.2, d = 0.36 + 0.18 * F.hash(i * 7 + sd), z = r * 0.12, X = x + Math.cos(a) * rx * d, Y = y + Math.sin(a) * ry * d + ry * 0.1; dot(g, X, Y, z + 1.8, z + 1.8, c.ink); dot(g, X, Y, z, z, c.pea); }
  }
  const GRAVY = { fill: C.accent, shade: C.deep, ink: C.ink, hi: C.pale, pea: C.pale }, LOOSE = { ...GRAVY, thin: 0.26 }, MASH = { fill: PAPER, shade: INK, ink: INK, hi: INK, pea: PAPER };
  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function hold(list) {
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
  /* a finger you could serve in a bun, and polish on it. root: over this length its line grows from nothing, so that it comes out of the hand it lies on. Stuck on from below, four of them are a loaf of bread */
  function sausage(g, q, skin, o = {}) {
    tube(g, q, skin.fill, { w: o.w || [2.6, 7], shade: o.shade === undefined ? 0.9 : o.shade, blunt: 1.05, ink: skin.ink, root: o.root }); if (o.nail === 0) return;
    const n = q.length, a = q[n - 2], b = q[n - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), w = b[2];
    at(g, b[0] + Math.cos(an) * w * 0.12, b[1] + Math.sin(an) * w * 0.12, an - Math.PI / 2, 1, () => { dot(g, 0, 0, w * 0.34, w * 0.42, skin.ink); dot(g, 0, 0, w * 0.34 - 2, w * 0.42 - 2.4, skin.nail); if (skin.gloss) dot(g, -w * 0.12, -w * 0.08, w * 0.05 + 0.8, w * 0.16, skin.gloss); });
  }
  /* eyes with a roller shutter. d: -1 the left one, 1 the right. e: x y r, top 0 open .. 1 shut, ang + angry - worried, look, pupil share of r, wide: the white swells,
     bot 0..1 the cheek pushes up. c: {lid, white, ink, iris, skin (the cheek), liner weight, lashes} */
  function shutter(g, d, e, c) {
    const { x, y, r } = e, k = 1 + (e.wide || 0) * 0.16, rx = r * 1.18 * k, ry = r * k, top = e.top > 0.86 && !c.bare ? 1 : clamp(e.top, -0.1, 1), h = y - ry + 2 * ry * top, a = (e.ang || 0) * r, fat = c.liner || 1;
    const rim = (u) => { const w = (1 - u) / 2, v = (1 + u) / 2; return w * w * (h + a) + 2 * w * v * (h + ry * 0.2) + v * v * (h - a); };      // height of the lid's edge, u -1 at the nose .. 1 outside
    if (!c.bare) dot(g, x, y, rx + 4, ry + 4, c.ink); g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip();
    const lidPath = (up) => { g.beginPath(); for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; g.lineTo(x + d * u * rx * 1.05, rim(u)); } g.lineTo(x + d * rx * 1.05, y + up * ry * 1.2); g.lineTo(x - d * rx * 1.05, y + up * ry * 1.2); g.closePath(); };
    if (top < 0.97) {
      g.save(); lidPath(1); g.clip(); g.fillStyle = c.white; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
      const p = Math.max(2.4, r * e.pupil), x9 = e.cross || 0, px = x + lerp(e.look.x * r * 0.6, -d * r * 0.62, x9), py = Math.max(y + lerp(e.look.y * r * 0.56, r * 0.3, x9) + r * 0.05, c.bare && top > 0.62 ? rim(0) + p * 0.45 : -1e9); if (c.iris) { dot(g, px, py, p * 1.7 + 2, p * 1.7 + 2, c.ink); dot(g, px, py, p * 1.7, p * 1.7, c.iris); } dot(g, px, py, p, p, c.ink); if (p > 4 && !(c.bare && top > 0.62)) dot(g, px - p * 0.34, py - p * 0.36, p * 0.28, p * 0.28, c.white); g.restore();
    }
    if (top > 0.02) { lidPath(-1); g.fillStyle = c.lid; g.fill(); }
    if (top > 0.4 && !c.bare) { const v = lerp(0.62, 0.4, smooth(0.5, 0.9, top)); line(g, [[x - rx * 0.72, y - ry * (v - 0.3), 0.8], [x, y - ry * v, 3.8], [x + rx * 0.72, y - ry * (v - 0.3), 0.8]], c.ink); }       // where a heavy lid folds. Without it a shut eye is an egg
    const cheek = e.bot > (c.bare ? 0.18 : 0.02), b = y + ry * (1.05 - e.bot);
    if (cheek) { g.fillStyle = c.skin; g.beginPath(); g.moveTo(x - rx * 1.1, b + 8); g.quadraticCurveTo(x, b - 12, x + rx * 1.1, b + 8); g.lineTo(x + rx, y + ry * 2); g.lineTo(x - rx, y + ry * 2); g.fill(); if (!c.bare) line(g, [[x - rx, b + 7, 1.6], [x, b - 2, 3.4], [x + rx, b + 7, 1.6]], c.ink); }
    g.restore();
    if (c.bare) {                                                      // a lid the color of the face: only its crease, and the edge underneath
      const arc = (a0, a1, w, out = 1) => { const q = []; for (let i = 0; i <= 6; i++) { const b = lerp(a0, a1, i / 6), u = Math.sin(Math.PI * i / 6); q.push([x + Math.cos(b) * (rx + 1), y + Math.sin(b) * (ry + out * u), 0.8 + w * u]); } line(g, q, c.ink); };
      if (cheek) { g.lineWidth = 3; g.strokeStyle = c.skin; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0.1, Math.PI - 0.1); g.stroke(); if (top < 0.9) line(g, [[x - rx * 0.9, b + 4.6, 0.8], [x, b - 2, 4], [x + rx * 0.9, b + 4.6, 0.8]], c.ink); } else if (top < 0.62) arc(0.25, Math.PI - 0.25, 3);       // further down than that, there is no white left to put a line under
      if (top < 0.15) arc(-0.2, -Math.PI + 0.2, 9, 3); else { const u = (k) => [x + d * k * rx, rim(k) - ry * 0.34]; line(g, [[...u(-0.62), 0.8], [...u(0.05), 3.6], [...u(0.74), 0.8]], c.ink); }
    }
    const at0 = (u) => { const yy = rim(u), q = clamp((yy - y) / ry, -0.98, 0.98); return [x + d * u * rx * Math.max(0.32, Math.sqrt(1 - q * q)), yy]; }, i0 = at0(-1), m = at0(0), o = at0(1);
    if (top > 0.02) line(g, [[i0[0], i0[1], 2.6 * fat], [m[0], m[1], 5.4 * fat], [o[0], o[1], 7 * fat], [o[0] + d * 12 * fat, o[1] - 7 * fat, 0.9]], c.ink);
    if (c.lashes && top > 0.3) for (const [u, l, q] of [[0.96, 20, -0.5], [0.66, 17, 0], [0.34, 13, 0.55]]) { const s = at0(u); line(g, [[s[0], s[1], 6], [s[0] + d * l * Math.cos(q), s[1] + l * Math.sin(q), 0.8]], c.ink); }
  }
  /* ================================================================ ROOM
     The canteen after closing time. All the light there is comes through the serving hatch, and in there somebody is still cooking. Three depths: the hatch, with everything that hangs in it black against the light; the edge of it, the week's menu and a sign they are proud of;
     and the room, which is dark, with the chairs up on the tables. One oven is on. L.room is all of that in ink, L.loud the same in colour; alive are the steam, a lamp that flies should not go near, and whoever walks up and down in there */
  const quad = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); }, cut = (q, o) => blot(q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}!`).join(' '), Object.assign({ rough: 1, step: 7 }, o));
  const DRY = { light: PAPER, air: '#cdc3ae', bone: PAPER, dim: '#554b42', far: '#2c2622', gold: PAPER, glow: PAPER }, RICH = { light: C.hot, air: '#a11d11', bone: C.pale, dim: '#2b5b4c', far: '#132a23', gold: C.accent, glow: C.hot };
  /* what there is room for on this glass. l r: the edges of the hatch. Where one sees past it: the sign on the left and the menu on the right, below the line that says what she does */
  const spots = (v) => { const r = v.side ? Math.min(v.r, (v.pl - v.cx) / v.s) : v.r, wide = r > 330; return { l: Math.max(-226, -r + 12), r: Math.min(212, r - 14), wide, top: v.t, oven: [Math.min(166, r - 54), -158], sign: [-308, v.t + 97], menu: [307, v.t + 128], lamp: [-358, Math.max(-152, v.t + 182)] }; };
  /* a table for the night: the chairs are on it. k how near, c its colour, lit the side of it the light finds (1 right, -1 left) */
  function table(g, x, y, k, c, edge, lit) { at(g, x, y, 0, k, () => {
    for (const d of [-40, 40]) {      // a chair, head down: the seat lies on the table, four legs in the air with a bar between them, and its back hangs over the edge
      for (const [a, b, h, w] of [[-10, -13, -60, 4], [12, 11, -60, 4], [-20, -29, -72, 6], [20, 27, -72, 6]]) brush(`${d + a},-10,${w} ${d + b},${h},${w * 0.9}`, { rough: 0.4 }).fill(g, c); brush(`${d - 24},-40,3.6 ${d + 23},-41,3.6`, { rough: 0.3 }).fill(g, c); cut([[d - 27, -16], [d + 27, -17], [d + 24, -3], [d - 25, -3]], { rough: 0.6 }).fill(g, c);
      if (edge) { const e = lit > 0 ? [22, 29] : [-22, -31]; brush(`${d + e[0]},-18,.6 ${d + (e[0] + e[1]) / 2},-44,2.2 ${d + e[1]},-72,1.4`, { rough: 0.3 }).fill(g, edge); }
    }
    cut([[-96, -4], [94, -6], [98, 7], [-99, 8]], { rough: 0.9 }).fill(g, c); brush('0,8,12 1,110,12', { rough: 0.6 }).fill(g, c); for (const d of [-40, 40]) { for (const a of [-17, 17]) brush(`${d + a},6,4.4 ${d + a * 1.1},46,4`, { rough: 0.3 }).fill(g, c); for (const q of [22, 38]) brush(`${d - 19},${q},6 ${d + 19},${q},6`, { rough: 0.3 }).fill(g, c); }
    if (edge) brush('-94,-4,1 -10,-6,3.4 92,-6.4,1', { rough: 0.7 }).fill(g, edge);
  }); }
  function paintRoom(g, v, T) {
    seed(91000); const W = spots(v), Z = rnd(91), l = W.l, r = W.r, up = Math.min(-372, v.t - 20); g.fillStyle = INK; g.fillRect(-520, -660, 1040, 1700);
    // ---- the room. One row behind the other, until it is too dark to count them
    for (const d of [-1, 1]) { brush(`${d * 240},-100,3 ${d * 330},-98,7 ${d * 440},-100,3`, { rough: 1.2 }).fill(g, T.far); table(g, d * 300, -116, 0.5, T.far, null, 1); table(g, d * 392, -113, 0.52, T.far, null, 1); } table(g, -326, -34, 1, T.dim, T.bone, 1); table(g, 322, -34, 1, T.dim, T.bone, -1);
    // ---- the light, and what hangs in it
    cut([[l, up], [r, up - 6], [r + 5, -210], [r + 9, -58], [l - 9, -58], [l - 4, -210]], { rough: 1.6 }).fill(g, T.light);
    if (T === RICH) { cut([[l + 2, up], [-40, up], [86, -58], [-120, -58], [l, -230]], { rough: 2 }).fill(g, C.accent); feather('-40,-400 86,-58', { n: 34, len: [16, 64], w: 11, dir: 0.62, flat: 1 }).fill(g, C.accent); }
    for (let y = -330, i = 0; y < -70; y += 33, i++) for (let x = l + 8 + (i % 2) * 21; x < r - 20; x += 43) if (Z() > 0.5) { brush(`${x},${y},1 ${x + 18},${y + 0.6},2 ${x + 38},${y},.8`, { rough: 0.5 }).fill(g, T.air); if (Z() > 0.5) brush(`${x + 1},${y},1.8 ${x},${y + 30},1.2`, { rough: 0.4 }).fill(g, T.air); }      // tiles. They are wiped once a year
    for (let i = 0; i < 9; i++) { const a = lerp(0.28, 1.35, (i + 0.5 * Z()) / 9), q = 120 + 150 * Z(), x = l + 34, y = -318; brush(`${x + Math.cos(a) * 46},${y + Math.sin(a) * 46},.6 ${x + Math.cos(a) * q * 0.7},${y + Math.sin(a) * q * 0.7},${4 + 5 * Z()} ${x + Math.cos(a) * q},${y + Math.sin(a) * q},.5`, { rough: 1, step: 8 }).fill(g, T.air); }
    brush(`${l - 6},-304,7 0,-307,8 ${r + 6},-310,7`, { rough: 0.8 }).fill(g, INK);      // the rail
    at(g, l + 34, -300, 0.06, 1, () => { brush('0,-120,4 0,-6,4', { rough: 0.3 }).fill(g, INK); cut([[-9, -12], [9, -12], [31, 15], [-31, 16]], { rough: 0.6 }).fill(g, INK); dot(g, 0, 17, 16, 6.4, T === RICH ? C.pale : PAPER); });      // keeps it warm. Nobody has asked what
    at(g, l + 20, -302, 0.03, 1, () => {}); at(g, l + 78, -303, -0.05, 1, () => { brush('0,0,4 1,62,5', { rough: 0.3 }).fill(g, INK); dot(g, 2, 74, 15, 13, INK); for (const [a, b] of [[-5, 70], [3, 69], [9, 74], [-2, 78], [5, 80]]) dot(g, a, b, 1.7, 1.7, T.light); });
    const pan = (x, y, k, a) => at(g, x, y, a, k, () => { brush('0,0,5 1,46,7', { rough: 0.4 }).fill(g, INK); dot(g, 2, 74, 33, 31, INK); brush('-22,62,.8 -26,76,3.4 -16,94,.8', { rough: 0.4 }).fill(g, T.light); });
    pan(r - 72, -304, 0.86, 0.04); at(g, r - 24, -306, -0.03, 1, () => { brush('0,0,4.4 1,52,5', { rough: 0.3 }).fill(g, INK); blot('-14,50! 16,50! 13,68 1,74 -11,68', { rough: 0.4 }).fill(g, INK); });
    // ---- the counter: the pots stand on it, black, and behind them it steams
    cut([[l + 2, -106], [l + 58, -108], [l + 54, -56], [l + 6, -56]], { rough: 0.8 }).fill(g, INK); cut([[l - 1, -112], [l + 62, -114], [l + 62, -106], [l - 1, -104]], { rough: 0.6 }).fill(g, INK); brush(`${l + 28},-114,8 ${l + 31},-122,10`, { rough: 0.3 }).fill(g, INK);
    for (const s of [`${l},${up} ${l - 4},-210 ${l - 9},-62`]) feather(s, { n: 30, len: [8, 30], w: 9, dir: 0.16, flat: 1 }).fill(g, INK); feather(`${r},${up} ${r + 5},-210 ${r + 9},-62`, { n: 30, len: [8, 34], w: 9, dir: Math.PI - 0.16, flat: 1 }).fill(g, INK);
    // ---- the shutter, two thirds of the way up
    const s0 = Math.min(-322, v.t + (v.side ? 62 : 20)); cut([[l - 18, -660], [r + 18, -660], [r + 18, s0 - 5], [l - 18, s0 + 5]], { rough: 0.9 }).fill(g, INK); for (let y = s0 - 10; y > up - 30; y -= 13) brush(`${l},${y + 3},1.4 ${(l + r) / 2},${y},3 ${r},${y - 4},1.2`, { rough: 0.7 }).fill(g, T.dim); brush(`${l - 10},${s0 + 2},3 0,${s0 - 1},4.6 ${r + 10},${s0 - 5},3`, { rough: 0.6 }).fill(g, T.gold);
    // ---- its frame: light on the edge of everything that faces it
    brush(`${l - 12},${s0},2 ${l - 15},-210,4.6 ${l - 19},-64,2.4`, { rough: 1 }).fill(g, T.bone); brush(`${r + 12},${s0 - 6},1.4 ${r + 15},-210,3.4 ${r + 18},-64,1.6`, { rough: 1 }).fill(g, T.bone);
    if (W.wide) {
      const [SX, SY] = W.sign; brush(`${SX - 30},${SY - 90},2.4 ${SX - 34},${SY - 46},2.4`, { rough: 0.3 }).fill(g, T.dim); brush(`${SX + 30},${SY - 90},2.4 ${SX + 34},${SY - 48},2.4`, { rough: 0.3 }).fill(g, T.dim);
      at(g, SX, SY, 0.03, 1, () => { form('-67,-50! 65,-52! 67,50! -66,51!', { w: [2.4, 5.4], rough: 0.8 }).draw(g, T.bone, INK); hatch('50,-54! 72,-54! 72,54! -30,54! 30,36 54,0', { a: -0.9, s: 6, w: 2.2, fray: 9 }).fill(g, INK); hand(g, 'DAYS SINCE', -2, -33, 18.5, 0, INK, 'Display'); hand(g, 'somebody asked', -3, -13, 18, 0, INK); hand(g, "what's in it", -6, 4, 18, 0, INK); hand(g, '0', -4, 31, 36, 0, T === RICH ? C.hot : INK, 'Display'); });
      const [MX, MY] = W.menu; for (const d of [-50, 48]) brush(`${MX + d},${MY - 130},3 ${MX + d * 0.98},${MY - 78},3`, { rough: 0.3 }).fill(g, T.dim);
      at(g, MX, MY, -0.025, 1, () => { form('-78,-82! 76,-84! 78,84! -77,83!', { w: [2, 3], rough: 0.8 }).draw(g, INK, T.dim); brush('-78,-80,4 -79,0,3 -77,80,1', { rough: 0.7 }).fill(g, T.bone); brush('-77,-81,3.6 0,-84,3 70,-83,.8', { rough: 0.7 }).fill(g, T.bone); hand(g, 'MENU', 0, -59, 26, -0.02, T.gold, 'Display'); brush('-48,-43,.8 0,-45,3 46,-44,.8', { rough: 0.5 }).fill(g, T.gold);
        [['MON', 'meatloaf'], ['TUE', 'Monday'], ['WED', 'Tuesday'], ['THU', 'you'], ['FRI', 'closed']].forEach(([a, b], i) => { hand(g, a, -66, -26 + i * 23, 17, 0, T.gold, 'Display', 'left'); hand(g, b, -18, -27 + i * 23, 19, -0.02, T.bone, 'Hand', 'left'); }); });
    }
    // ---- the edge of the desk, and it is dark under it
    g.fillStyle = INK; g.fillRect(-520, -56, 1040, 20); cut([[l - 30, -66], [r + 30, -68], [r + 30, -40], [l - 30, -40]], { rough: 0.8 }).fill(g, INK); g.fillRect(-520, 8, 1040, v.b + 60); brush('-480,3,3 -260,1,5 0,3,4 260,1,5 480,3,3', { rough: 1 }).fill(g, T.bone);
  }
  function buildRoom() {
    seed(91900); R = { sprites: [], wet: blot(F.star(17, 84, 112, 37), { rough: 2 }) }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); R.sprites.push(s); return s; };
    const COOK = ['#3b322b', '#4f0f09']; [R.shape, R.arm] = [(c) => (g) => { blot('-190,340! -176,160 -120,110 -70,92! -88,56 -82,8 -62,-24 -70,-50 -44,-60! -34,-78 -8,-74! 6,-88 34,-80 36,-66! 58,-66 66,-46 60,-22! 82,8 90,56 72,92! 122,110 176,160 190,340!', { rough: 1.4 }).fill(g, c); }, (c) => (g) => { brush('0,20,46 34,-30,36 40,-70,26', { rough: 1 }).fill(g, c); brush('44,-30,9 38,-150,8', { rough: 0.6 }).fill(g, c); blot('8,-152! 68,-156! 60,-132 38,-122 14,-132').fill(g, c); }].map((q, i) => COOK.map((c) => bake(q(c), [[-196, -96, 196, 342], [-30, -170, 84, 50]][i], { still: true })));      // a shade lighter than ink: she is further away than the hair in front of her
    R.fire = [[PAPER, INK], [C.hot, INK], [C.hot, C.accent]].map(([c, f]) => bake((g) => { cut([[-40, -8], [48, -10], [50, 62], [-42, 62]], { rough: 0.8 }).fill(g, c); blot('-42,62! -36,34 -28,48 -18,18 -8,42 4,10 14,40 24,24 34,48 42,30 52,62!', { rough: 0.8 }).fill(g, f); for (const y of [4, 20, 36]) brush(`-42,${y},3.6 50,${y - 1.4},3.6`, { rough: 0.4 }).fill(g, INK); blot('-24,50! -18,34 2,28 22,33 30,49!', { rough: 0.5 }).fill(g, INK); }, [-46, -14, 54, 66], { still: true }));      // and something is in it
    R.oven = [DRY, RICH].map((T) => bake((g) => { cut([[-50, -34], [60, -36], [64, 110], [-54, 110]], { rough: 1 }).fill(g, INK); brush('-50,-32,1.4 0,-35,4 58,-34.6,1.2', { rough: 0.6 }).fill(g, T.bone); brush('-50,-30,3 -52,20,2 -53,80,.6', { rough: 0.6 }).fill(g, T.bone); for (const x of [-34, -14, 6]) { dot(g, x, -21, 5.6, 5.6, T.bone); dot(g, x + 0.8, -20.4, 3.6, 3.6, INK); } }, [-60, -42, 70, 114], { still: true }));      // its door does not close any more
    R.zap = [DRY, RICH].map((T) => bake((g) => { form('-17,-30! 17,-30! 21,-22! -21,-22!', { w: [1.6, 3], rough: 0.4 }).draw(g, T.dim, INK); cut([[-18, -22], [18, -22], [18, 22], [-18, 22]], { rough: 0.4 }).fill(g, INK); for (const x of [-7.5, 7.5]) brush(`${x},-20,6 ${x},20,6`, { rough: 0.3 }).fill(g, T.gold); for (const y of [-14, -5, 4, 13]) brush(`-19,${y},2.2 19,${y},2.2`, { rough: 0.2 }).fill(g, INK); for (const x of [-18, 0, 18]) brush(`${x},-22,2.4 ${x},22,2.4`, { rough: 0.2 }).fill(g, x ? T.dim : INK); form('-21,22! 21,22! 15,31! -15,31!', { w: [1.6, 3], rough: 0.4 }).draw(g, T.dim, INK); }, [-28, -36, 28, 38], { still: true }));
    L.room = Stage.layer((g, v) => paintRoom(g, v, DRY)); L.loud = Stage.layer((g, v) => paintRoom(g, v, RICH));
  }
  /* ================================================================ COLOUR
     The whole fight is ink on paper. Up to a flood of 0.3, and all of it by 0.15, because the game may stop there, one single thing gets its colour: the oven in the kitchen behind her. After that nothing, until the last blow: then everything breaks out of her face at once.
     full: which of the two is being painted right now. Only while it runs is anything painted twice */
  let full = false; const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6), one = (s) => smooth(0.02, 0.15, s.flood || 0);
  function twice(g, s, fn) {
    const k = soaked(s); full = false; if (k < 1) fn(); if (k <= 0) return; full = true; if (k >= 1) fn();
    else { g.save(); g.translate(-22, -150); R.wet.clip(g, (x, y, o) => { const z = 0.4 + 7 * k * (0.35 + 0.65 * k); o[0] = x * z; o[1] = y * z; }); g.translate(22, 150); fn(); g.restore(); } full = false;
  }
  const wash = (old, now, paint) => paint(full ? now : old), tint = (old, now) => (full ? now : old);
  /* her sleeves: black with a white edge, and later a proper colour with a black side */
  const sleeveOf = (g, q, o) => (full ? tube(g, q, C.deep, { ...o, w: [3, 7], ink: INK, inside: (h, S, N) => F.combed(h, S, N, 0.06, INK, 4) }) : tube(g, q, INK, { ...o, ink: PAPER }));
  /* one ribbon of steam climbing from x, y */
  function wisp(g, t, x, y, h, w, sd, color) {
    const u = ((t * 0.16 + sd * 0.37) % 1 + 1) % 1, q = [], n = 6, env = Math.sin(u * Math.PI); if (env < 0.16) return;
    for (let i = 0; i <= n; i++) { const k = i / n; q.push([x + Math.sin(k * 5 - t * 1.5 + sd * 2) * (4 + 16 * k), y - h * (k * 0.75 + u * 0.4), w * Math.pow(Math.sin(Math.PI * clamp(k * 0.94 + 0.03)), 0.8) * env + 0.3]); } line(g, q, color);
  }
  /* she has not noticed. she must not notice */
  function classroom(g, t, s) {
    colour = false; if (L.loud.dirty && ((s.flood || 0) > 0.02 || s.hp < 0.34 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint(); const W = spots(Stage.view), calm = s.calm ? 0 : 1, hot = one(s), l = W.l, r = W.r, top = Math.min(-322, W.top + (Stage.view.side ? 62 : 20));
    twice(g, s, () => {
      const T = full ? RICH : DRY; lay(g, full ? L.loud : L.room);
      g.save(); g.beginPath(); g.moveTo(l, top + 6); g.lineTo(r, top - 4); g.lineTo(r + 8, -66); g.lineTo(l - 8, -66); g.closePath(); g.clip();
      for (let i = 0; i < 3; i++) wisp(g, t * calm + 1.5, l + 18 + i * 20, -112, 150, 13, i, T.air);
      // ---- whoever is still cooking. She walks up and down, and at either end she has a look at you
      const w = Math.sin(t * 0.32 * calm + 0.6), stare = smooth(0.9, 0.96, Math.abs(w)), x = w * 176 - 6, step = Math.abs(Math.sin(t * 1.7)) * 5 * (1 - stare) * calm;
      at(g, x, -238 - step, Math.sin(t * 1.7) * 0.03 * (1 - stare) * calm, 1.04, () => { at(g, 128, 70, 0.1 + Math.sin(t * 1.7) * 0.05 * calm, 1, () => R.arm[full ? 1 : 0].draw(g)); R.shape[full ? 1 : 0].draw(g); if (stare > 0.05) for (const d of [-1, 1]) { dot(g, d * 27 + 2, 8, 15, 11 * stare, full ? C.pale : PAPER); dot(g, d * 27 + 2 - w * 7, 10, 4.4, 4.4 * stare, INK); } });
      // ---- the oven, and it breathes
      at(g, W.oven[0], W.oven[1], 0, 1, () => { R.oven[full ? 1 : 0].draw(g); if (full || hot >= 1) R.fire[full ? 2 : 1].draw(g); else { R.fire[0].draw(g); if (hot > 0) { g.save(); g.beginPath(); g.arc(4, 62, 104 * hot, 0, TAU); g.clip(); R.fire[1].draw(g); g.restore(); } } });
      g.restore();
      if (W.wide) {      // the lamp for the flies. It has had a few, and it is not finished
        const [x, y] = W.lamp, buzz = calm && ((t * 0.31) % 1 > 0.94 || F.hash(Math.floor(t * 12)) > 0.94), a = t * 2.6 * calm; at(g, x, y, 0.03, 1, () => { R.zap[full ? 1 : 0].draw(g); if (buzz) { g.fillStyle = INK; g.fillRect(-16, -20, 32, 40); line(g, [[-7, -16, 1], [5, -4, 3.4], [-4, 2, 3.4], [6, 17, 1]], T.gold); } });
        g.fillStyle = T.bone; g.beginPath(); for (let i = 0; i < 3; i++) { const q = a * (0.8 + 0.23 * i) + i * 2, X = x + 3 + Math.cos(q) * (31 + 9 * Math.sin(q * 2.3)), Y = y - 2 + Math.sin(q * 1.31) * 27; g.moveTo(X + 1.9, Y); g.arc(X, Y, 1.9, 0, TAU); } g.fill();
      }
    });
  }

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));
  /* something heavy on a spring: it comes after what it hangs on, goes past it and settles. pull: how hard, quiet 0..1 */
  function spring(w, z, dt) { const a = z * w, d = w * Math.sqrt(1 - Math.min(0.9999, z * z)), e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt) / d; return [e * (c + a * s), e * s, -e * w * w * s, e * (c - a * s)]; }
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } f.v = v; return x; }; f.v = 0; f.cut = () => { x = null; f.v = 0; }; return f; }
  /* hit again before the last one is over: they stay in the grimace, instead of coming to it once more from whatever they were doing before */
  const steady = (poses, speed) => { const pose = F.poser(poses, speed), first = speed.hurt; let m = null, u = 0; return (s, t) => { if (s.mood !== m) speed.hurt = first; else if (m === 'hurt' && s.moodT < u) speed.hurt = -1; m = s.mood; u = s.moodT; return pose(s, t); }; };
  /* ================================================================ PATTY
     Chin on the tray, cheek on a fist, mouth full. HEAD space: 0,0 is between her eyes; it hangs at scene -14,-158.
       top [l, r] how far her lids are down, ang (+ angry), bot a cheek pushes up, pupil, wide, brow [up, slant (+ angry)] each
       mouth w l r top open     cheeks [l, r] 0..1 how full     chew 0..1     net [y, turn]
       rest 1: her cheek is on her fist, else the hand is at wrist, turned by rot, with fingers (BT.Figure.hand) and elbow
       spork 0..1 in her hand (else behind her ear), bend of the spork, ammo how much is on it, milk 0..1 the carton is in her hand     splat how much of it is in her face     flag, sweat, sink */
  const BLUNT = { fill: PAPER, ink: INK, nail: INK, hi: PAPER, gloss: PAPER, nails: true }, HOLD = { curl: [0.62, 0.7, 0.8, 0.86], spread: 0, thumb: 0.55, tuck: 0.5, lean: 0 }, WIDE = { curl: [0, 0.03, 0, 0.06], spread: 1.05, thumb: -1.05, tuck: 0.1, lean: 0 };
  const PATTY = {
    idle: {
      x: 0, y: 0, turn: 0.12, size: 1, top: [0.5, 0.6], ang: [0.02, 0.02], bot: [0, 0.3], pupil: 0.4, wide: 0, brow: [[3, 0.05], [-3, 0.2]],
      mouth: { w: 25, l: 5, r: 1, top: 0, open: 0 }, cheeks: [0.3, 0.45], chew: 1, net: [0, 0], rest: 1, wrist: [150, -60], rot: -0.4, fingers: HOLD, elbow: [226, 10], cross: 0, spork: 0, bend: 0, ammo: 0, milk: 0, flag: 0, sweat: 0, sink: 0, lead: [0, 0, 0], grip: 0, hood: 0, splat: 0,
    },
    /* chocolate. she traded a third grader for it */
    smug: (mt, t) => { const sip = Math.max(0, Math.sin(t * 3.4)); return {
      x: -8, y: -12, turn: -0.07, top: [0.74, 0.66], ang: [-0.06, -0.06], bot: [0.1, 0.1], brow: [[10, -0.1], [18 + sip * 5, -0.15]], mouth: { w: 11, l: 1, r: 1, top: 1, open: 5 }, cheeks: [-0.3 * sip, -0.3 * sip], chew: 0, rest: 0, wrist: [126, -42], rot: -0.12, fingers: { curl: [0.5, 0.55, 0.62, 0.2], spread: 0.35, thumb: -0.5, tuck: 0.4, lean: 0 }, elbow: [226, 20], milk: 1,
    }; },
    think: (mt, t) => ({
      x: 4, y: -5, turn: 0.07, top: [0.02, 0.24], ang: [-0.04, 0.1], bot: [0, 0], lead: [-0.55, -0.6, 0.95], brow: [[15, -0.1], [-3, 0.35]], mouth: { w: 17, l: 0, r: -2, top: 1, open: 1 }, cheeks: [0.1, 0.75], chew: 0.35, rest: 0, wrist: [152, -40], rot: -1.12 + Math.sin(t * 5) * 0.05, elbow: [236, 16], spork: 1, ammo: 0,
    }),
    rattled: (mt, t) => ({
      x: -4 + Math.sin(t * 35) * 1.6, y: -18, turn: -0.04, top: [-0.1, -0.1], ang: [-0.1, -0.1], bot: [0, 0], pupil: 0.17, wide: 1, brow: [[24, -0.35], [26, -0.35]], mouth: { w: 12, l: 3, r: 3, top: 0, open: 9 + Math.sin(t * 29) * 1.5 }, cheeks: [1.1, 1.1], chew: 0, net: [-12, 0.06], rest: 0, wrist: [184, -66 + Math.sin(t * 33) * 3], rot: 0.18, fingers: WIDE, elbow: [236, 24], sweat: 1, grip: 1,
    }),
    /* lunch is served */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.55, 1.2, mt), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 37) : 0;
      return {
        x: 8 + w * 2, y: -14 - 8 * b, turn: 0.1 + 0.14 * b * k + w * 0.01, size: 1 + 0.06 * b, top: [-0.12, 1], bot: [0, 0.6], ang: [-0.3, 0.3], pupil: 0.15, wide: 0.7 + 0.5 * b, lead: [0.25, 0.5, 1], brow: [[26 + 6 * b, -0.6], [-9, 0.6]], mouth: { w: 14, l: 5, r: 3, top: 2, open: 4 + w }, cheeks: [1.2 + 0.9 * b * k + w * 0.06, 1 + 0.8 * b * k - w * 0.06], chew: 0, net: [-10 - 12 * b, 0.1 * b], splat: 0.7 + 0.4 * b,
        rest: 0, wrist: [190, -62], rot: 0.36, fingers: { curl: [0.3, 0.1, 0.2, 0.4], spread: 1.2, thumb: -1, tuck: 0.5, lean: 0 }, elbow: [240, 26], grip: 1,
      };
    },
    /* company policy: the net protects the food from you */
    dread: (mt, t) => ({
      x: -2 + Math.sin(t * 36) * 1.2, y: -6, turn: -0.02, size: 1.03, top: [-0.12, -0.12], ang: [-0.2, -0.2], bot: [0, 0], pupil: 0.2, wide: 1, brow: [[20, -0.4], [22, -0.4]], mouth: { w: 15, l: 6, r: 6, top: 2, open: 3 }, cheeks: [0.7, 0.7], chew: 0, net: [6, 0], hood: 1,
      rest: 0, wrist: [122, -24], rot: -0.75, fingers: { curl: [0.86, 0.92, 0.96, 0.9], spread: 0, thumb: 0.7, tuck: 0.6, lean: 0 }, elbow: [214, 40], sweat: 1, grip: 1,
    }),
    /* one eye shut. she was banned from three tables for this */
    windup: (mt, t) => { const k = smooth(0, 0.7, mt); return {
      x: -16, y: -2, turn: -0.1, size: 1.04, top: [0.2, 1], ang: [0.24, 0.1], bot: [0.1, 0.42], pupil: 0.3, brow: [[-4, 0.5], [-8, 0.5]], mouth: { w: 27, l: -3, r: -12, top: 2, open: 7, tongue: 1 }, cheeks: [0.2, 0.3], chew: 0, rest: 0, wrist: [146 + Math.sin(t * 41) * 1.4 * k, -50], rot: -0.08, elbow: [236, 24], spork: 1, bend: 0.75 * k, ammo: 1, grip: 1,
    }; },
    attack: (mt) => ({
      x: track(mt, [[0, -14], [0.2, 4], [0.28, -20, 1], [1, 0]]), y: track(mt, [[0, -2], [0.2, -14], [0.28, 14, 1], [1, 0]]), size: track(mt, [[0, 1.04], [0.2, 1], [0.28, 1.1, 1], [1, 1.01]]), turn: track(mt, [[0, -0.1], [0.28, 0.06, 1], [1, 0.05]]), top: [0, 0], ang: [0.2, 0.2], bot: [0, 0], pupil: 0.24, wide: 0.5, brow: [[8, 0.4], [8, 0.4]], mouth: { w: 30, l: -6, r: -8, top: -2, open: track(mt, [[0, 6], [0.28, 30, 1], [1, 12]]) }, cheeks: [0, 0], chew: 0, net: [-6, 0.03],
      rest: 0, wrist: track(mt, [[0, [146, -50]], [0.2, [140, -72]], [0.28, [150, -60], 1], [1, [150, -50]]]), rot: track(mt, [[0, -0.08], [0.2, -0.02], [0.28, -0.7, 1], [1, -0.4]]), elbow: [240, 20], spork: 1, bend: track(mt, [[0, 0.75], [0.2, 0.86], [0.26, -0.7, 1], [0.4, 0.3], [0.55, -0.1], [0.7, 0]]), ammo: mt < 0.24 ? 1 : 0, grip: 1,
    }),
    /* better out than in */
    roar: (mt, t) => ({
      x: Math.sin(t * 41) * 2, y: -16, turn: -0.03, size: 1.04, top: [1, 1], ang: [-0.1, -0.1], bot: [0.3, 0.3], brow: [[16, -0.3], [16, -0.3]], mouth: { w: 34, l: -2, r: -2, top: -14, open: 56 + Math.sin(t * 31) * 5 }, cheeks: [0.2, 0.2], chew: 0, net: [-22, Math.sin(t * 19) * 0.05], rest: 0, wrist: [178, -48], rot: 0.3, fingers: HOLD, elbow: [238, 24], grip: 1,
    }),
    /* there is a line on her face. she would like to speak to whoever is in charge of lines */
    crossed: (mt) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]), w = Math.exp(-Math.max(0, mt - 0.06) * 8), up = smooth(0.12, 0.34, mt); return {
      x: 26 * j, y: 16 * j - 12, turn: 0.1 + 0.16 * j, top: [0.02, 0.02], ang: [0.04, 0.04], bot: [0, 0], pupil: 0.34, wide: 0.45, cross: smooth(0.05, 0.16, mt), brow: [[17, 0.1], [2, 0.5]], mouth: { w: 12 - 3 * up, l: 5, r: 4, top: 0, open: 1 }, cheeks: [0.95 + 0.5 * w, 0.95 - 0.5 * w], chew: 0, net: [8 * j, 0.09 * j], rest: 0, wrist: [178, lerp(-44, -74, up) - 8 * w], rot: 0.16 - 0.1 * up, fingers: { curl: [0.02, 0.86, 0.92, 0.94], spread: 0.1, thumb: 0.6, tuck: 0.6, lean: 0 }, elbow: [238, 22], grip: 1,
    }; },
    /* face down in the mash. then, after a while, a napkin */
    dying: (mt, t) => { const f = track(mt, [[0, -8], [0.14, -18], [0.28, 84, 1], [6, 84]]), k = smooth(2.6, 4, mt); return {
      x: 0, y: f, turn: track(mt, [[0.14, -0.04], [0.28, 0.14, 1]]), top: [mt > 0.2 ? 1 : 0.2, mt > 0.2 ? 1 : 0.5], pupil: 0.2, ang: [-0.3, -0.3], bot: [0, 0], brow: [[12, -0.5], [12, -0.5]], mouth: { w: 14, l: 6, r: 6, top: 0, open: 3 }, cheeks: [0.3, 0.3], chew: 0, rest: 0, wrist: track(mt, [[0, [180, 170]], [0.58, [180, 170]], [0.82, [165, -100], 1], [6, [165, -100]]]), rot: Math.sin(t * 8) * 0.2, fingers: { curl: [0.2, 0.75, 0.85, 0.9], spread: 0.1, thumb: 0.5, tuck: 0.4, lean: 0 }, elbow: [214, 40], flag: 1, sink: 250 * k * k,
    }; },
  };
  /* s.load: there is something on the page, and it was not her. she looks, she forgets to chew, and then she pulls the net down like a helmet */
  function hungry(p, n, t) {
    if (n < 0.02) return p; const a = smooth(0.08, 0.3, n), b = smooth(0.36, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1, peek = Math.max(a * smooth(0.3, 0.35, u) * (1 - smooth(0.6 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.92), w = Math.max(b * 0.7, c), m = p.mouth, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3, mix = F.mix;
    return { ...p, x: lerp(p.x, -20, c), y: p.y + 5 * c - 3 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.04 * c), top: mix(p.top, [0.02, 0.02], w), ang: mix(p.ang, [-0.14, -0.14], b), bot: mix(p.bot, [0, 0], b), pupil: p.pupil * (1 - 0.42 * w), wide: Math.max(p.wide, 0.7 * c), brow: mix(p.brow, [[16, -0.35], [18, -0.35]], b), lead: mix(p.lead, [-0.1, 0.95, 1], peek), chew: p.chew * (1 - b), cheeks: mix(p.cheeks, [0.95, 0.95], b), sweat: Math.max(p.sweat, b * 0.7 + 0.3 * c), grip: Math.max(p.grip, c),
      mouth: { ...m, w: lerp(m.w, 27 - 11 * c, b), l: lerp(m.l, -2 + 8 * c, b), r: lerp(m.r, -2 + 8 * c, b), top: lerp(m.top, 0, b), open: lerp(m.open, 1 + 3 * c, b) }, net: mix(p.net, [15, 0.05], c), rest: c > 0.3 ? 0 : p.rest, milk: c > 0.3 ? 0 : p.milk, spork: c > 0.3 ? 0 : p.spork, wrist: mix(p.wrist, [106 + j, -152], smooth(0.2, 1, c)), rot: lerp(p.rot, -0.5, c), fingers: mix(p.fingers, GRAB, c), elbow: mix(p.elbow, [232, -26], c) };
  }
  const TURNS = { idle: 1, smug: 1, think: 1, windup: 1 };           // a new thought starts with a blink
  const GRAB = { curl: [0.8, 0.85, 0.88, 0.9], spread: 0, thumb: 0.6, tuck: 0.5, lean: 0 };
  const PATTY_SPEED = { crossed: 0.04,  hurt: 0.05, dread: 0.1, attack: 0.07, rattled: 0.15, windup: 0.4, smug: 0.4, think: 0.36, roar: 0.14, dying: 0.07 };

  function buildPatty() {
    seed(90300); const nerve = late(7, 1), girl = steady(PATTY, PATTY_SPEED); P = { lx: late(15, 0.26), ly: late(18, 0.24), pose: (s, t) => narrow(hungry(girl(s, t), nerve(t, s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0), t), 'wrist', 'elbow'), look: F.gaze(240) }; const E = { rough: 0.7, step: 6 };
    P.face = form('-86,-52 -98,-10 -104,34 -92,78 -54,106 0,113 56,106 94,78 106,34 100,-10 88,-52 0,-92', { w: [1.6, 4], shade: 0.6, rough: 0.7, step: 5 });
    P.dark = blot('100,-70! 80,-40! 62,-24! 82,-10 89,18 80,42! 58,53! 68,66! 44,82! 48,96! 30,120! 150,130! 150,-70!', E);       // the light gives up at the cheekbone, and again at the jowl
    P.darkFe = merge(feather('86,-38 63,-24! 82,-10 89,18 80,42! 58,53! 68,66! 44,82! 48,96! 31,116', { n: 26, len: [7, 22], w: 5.4, dir: Math.PI + 0.3, flat: 1 })); P.temple = hatch('-104,10! -84,4! -72,44! -84,84! -104,60!', { a: 0.8, s: 6, w: 1.9, fray: 9 });      // ... and what is left of it is combed into her cheek
    P.hair = blot('-94,0! -124,-16 -138,-58 -124,-106 -86,-142 -28,-160 34,-160 92,-140 126,-104 140,-56 126,-14 98,0! 92,-40 46,-58 0,-54 -46,-58 -90,-40', { step: 6 });
    P.bob = blot('-96,-40! -136,-30 -146,20 -140,70 -116,124! 112,124! 146,70 150,20 140,-30 100,-40!', { step: 6 });
    P.bang = blot('-98,-60! -104,0! -90,-18 -66,-27 -40,-27 -13,-14! 0,-24 13,-14! 40,-27 66,-27 92,-18 106,0! 102,-62! 0,-100!', {});       // it hangs in her eyes, and that is where it stays
    P.gleam = merge(brush('-126,-10,0.6 -138,34,5 -126,84,0.6', {}), bristles('-116,-8,2 -126,36,9 -114,96,3', { n: 5, w: 1.7 })); P.gleam2 = bristles('118,-20,2 131,28,10 122,96,3', { n: 5, w: 1.7 });
    P.net = netting('-98,-2! -130,-18 -142,-60 -128,-108 -88,-146 -28,-164 34,-164 94,-144 130,-106 144,-58 132,-16 102,-2! 95,-46 48,-66 0,-63 -48,-66 -93,-46', 48, -12);
    [P.curl, P.curl2] = [PAPER, C.hot].map((c) => roll(c, INK));
    P.nose = form('-12,22 -19,36 -12,49 0,53 13,49 20,36 13,22 0,17', { w: [1.4, 4.4], shade: 0.8, rough: 0.4 }); P.noseSh = blot('9,14! 13,30 9,45 -4,58! 30,64! 30,14!', {});
    P.torso = blot('-230,60! -216,-10 -176,-52 -110,-74 -40,-80! 60,-80! 120,-72 180,-50 222,-8 236,60!', { rough: 1, step: 7 });
    P.tray = form('-134,-24! 158,-30! 178,6! -152,8!', { w: [2.4, 6], rough: 0.7 });
    // something with gravy. it has eyes, so that it can see you coming
    P.heap = form('-78,6 -76,-14 -58,-26 -50,-44 -26,-52 -8,-68 18,-66 32,-50 54,-42 62,-22 78,-10 80,6', { w: [2.4, 6], shade: 0.8, rough: 0.8 }); P.heapSh = blot('46,-70! 60,-34 58,-12 68,12! 100,12! 100,-70!', {});
    P.gravy = blot('-54,-46! -28,-58 -9,-73! 19,-72 37,-54 59,-43! 50,-30 48,-12 42,-12 38,-32 26,-40! 20,-36 -4,-44! -14,-38 -22,-40! -30,-30 -32,-8 -39,-8 -40,-32!', { rough: 0.7 });
    P.fist = form('-36,-8 -34,-28 -22,-38! -16,-44 -4,-42! 2,-47 14,-43! 22,-42 32,-30 40,-8 38,18 24,36 0,42 -24,34 -36,14', { w: [2, 5.4], shade: 0.9, rough: 0.5, step: 4 }); P.fistSh = blot('40,-44! 27,-16 29,14 4,50! 60,60! 60,-44!', {});
    P.carton = F.sprite((g) => { form('-26,-34! 26,-34! 26,38! -26,38!', { w: [2, 4], rough: 0.4 }).draw(g, PAPER, INK); form('-26,-34! -14,-58! 14,-58! 26,-34!', { w: [2, 4], rough: 0.4 }).draw(g, PAPER, INK); form('-15,-70! 15,-70! 15,-57! -15,-57!', { w: [1.6, 3], rough: 0.3 }).draw(g, PAPER, INK); blot('17,-34! 26,-34! 26,38! 19,38!').fill(g, INK); hand(g, 'MILK', -4, -20, 16, 0, INK, 'Thick'); }, [-32, -76, 32, 44], { still: true, zoom: 1.3 });      
    P.splat = form('-62,-12 -55,-23 -41,-24 -30,-33 -14,-28 -5,-16 9,-18 18,-31 34,-33 45,-20 41,-8 53,1 55,17 46,24 44,32 41,40 32,44 23,39 20,31 8,26 -3,32 -16,26 -19,13 -33,10 -39,0 -53,0', { w: [2.4, 6.4], shade: 0.8, rough: 0.5, step: 4 }); P.splatSh = blot('66,-12! 50,6 44,28 26,50! 36,66! 80,66!');
    P.sprites = [P.curl, P.curl2, P.carton];
  }

  /* what she sleeps in: a roll with three slots */
  const roll = (color, ink) => F.sprite((g) => { form('-29,-16! 29,-16! 36,0 29,16! -29,16! -36,0', { w: [2.6, 5] }).draw(g, color, ink); for (const x of [-17, 0, 17]) brush(`${x},-8,5.4 ${x},8,5.4`, {}).fill(g, ink); }, [-44, -24, 44, 26], { still: true });
  /* she has not slept, she has only rested her eyes. x y: the eye, d which one */
  const bag = (g, x, y, d) => line(g, [[x - d * 22, y - 1, 0.8], [x, y + 6, 4.8], [x + d * 25, y - 5, 0.8]], INK);
  /* and what the sun left on her in second grade. She has not been out since */
  const FRECKLES = [[-67, 48, 2.6], [-55, 54, 3.4], [-40, 50, 2.6], [-47, 63, 3]];
  /* half spoon, half fork, no regrets. the end of the handle at 0,0. bend 0..1 pulls its head back. held: it ends in a fist */
  function sporkAt(g, t, bend, ammo, held) {
    const P2 = [0, 1, 2, 3, 4, 5].map((i) => { const u = held ? 0.28 + i * 0.144 : i / 5; return [bend * 62 * u * u, 26 - u * 138 + Math.abs(bend) * 20 * u * u]; }), e = P2[5], d = P2[4], a = Math.atan2(e[0] - d[0], d[1] - e[1]);
    line(g, P2.map((q, i) => [q[0], q[1] + (i ? 0 : 4), 14.6]), INK); line(g, P2.map((q) => [q[0], q[1], 7.4]), PAPER);
    at(g, e[0], e[1], a, 1, () => { g.beginPath(); g.moveTo(-6, 6); g.quadraticCurveTo(-29, -8, -23, -52); for (const [x, y] of [[-15, -60], [-8, -53], [0, -62], [8, -53], [15, -60], [23, -52]]) g.lineTo(x, y); g.quadraticCurveTo(29, -8, 6, 6); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.fillStyle = PAPER; g.fill(); for (const x of [-8, 8]) line(g, [[x, -56, 5], [x * 0.96, -32, 4.4]], INK); if (ammo > 0.1) glob(g, 1, -40, 28 * ammo, t, 4, tint(MASH, GRAVY), 0.1, 0); });
  }
  function munch(g, m) {
    const w = m.w, low = m.top + m.open, cy = 2 * m.top - (m.l + m.r) / 2, path = () => { g.beginPath(); g.moveTo(-w, m.l); g.quadraticCurveTo(0, cy, w, m.r); g.bezierCurveTo(w * 0.94, low * 1.3 + 2, -w * 0.94, low * 1.3 + 2, -w, m.l); g.closePath(); };
    g.lineJoin = 'round'; path(); g.lineWidth = 6.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.fill();
    if (m.open > 11) { g.save(); path(); g.clip(); dot(g, 0, low + 2, w * 0.62, m.open * 0.3, PAPER); g.fillStyle = PAPER; const h = Math.min(11, m.open * 0.3), b = w * 0.4; for (const x of [-1.5, -0.5, 0.6]) g.fillRect(x * b - b * 0.44, m.top - 3 + Math.abs(x) * 2, b * 0.86, h + 3); if (m.open > 34) for (const [x, y, r] of [[-w * 0.3, low - 9, 6], [w * 0.24, low - 12, 7]]) { dot(g, x, y, r + 3, r + 3, INK); dot(g, x, y, r, r, PAPER); } g.restore(); }       // peas
    if (m.tongue > 0.3) { const x = w * 0.62, y = m.r + 5; dot(g, x, y + 5, 10.6, 12.6, INK); dot(g, x, y + 4, 7.6, 9.8, PAPER); line(g, [[x, y - 2, 0.6], [x, y + 5, 2], [x, y + 9, 0.5]], INK); }
    for (const [d, y] of [[-1, m.l], [1, m.r]]) line(g, [[d * (w + 4), y - 8, 0.5], [d * (w + 8), y, 3], [d * (w + 4), y + 8, 0.5]], INK);
  }
  const student = (g, t, s) => twice(g, s, () => girl(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => girlHand(g, t, s));
  function girl(g, t, s) {
    const p = P.pose(s, t), jig = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.2), gulp = s.mood === 'idle' && !s.morph ? F.beat(t, 8.7, 3.2, 0.08, 0.1, 2.6) * jig * (1 - clamp((s.load || 0) * 3)) : 0;        // the chewing stops. she swallows. she looks at you
    const chew = p.chew * (1 - gulp) * (1 - lit), ch = t * 5.4, side = Math.sin(ch) * chew, bite = Math.max(0, Math.sin(ch * 2)) * chew;
    g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, p.sink - 6 * blow);
    // ---- a large black hoodie
    sleeveOf(g, [[-120, -30, 90], [-200, 6, 96], [-260, 50, 90]], { w: [2, 3] }); wash(INK, C.deep, (c) => P.torso.fill(g, c)); if (full) { const k = slip(s), x = lerp(-420, -150, k); quad(g, [[x, lerp(-72, 60, clamp(k * 8))], [-150, -72], [96, -72], [128, -30], [134, 60], [x, 60]], INK); }          // under her chin it is always night
    // ---- head. hair, net and cheeks come after it
    if (s.mood !== P.wore) { if (s.moodT > 0.2) { P.lx.cut(); P.ly.cut(); } P.wore = s.mood; } const dx = clamp(p.x - P.lx(t, p.x), -26, 26) * jig, dy = clamp(p.y - P.ly(t, p.y), -26, 26) * jig, turned = s.moodT > 0.02 && s.moodT < 0.1 && TURNS[s.mood] ? 1 : 0;
    const hx = -22 + p.x + side * 2, hy = -150 + p.y + breath * -1.4 + bite * 1.6 - s.beat * 2 + gulp * -4, size = 1.02 * p.size * (1 + gulp * 0.05 - blow * 0.04), turn = p.turn * (1 - gulp * 0.8) * (1 - lit) + side * 0.012;
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const push = p.rest * (1 - gulp * 0.3), drop = Math.max(0, p.mouth.open + s.talk * 8 - 8) * 0.78, puff = (x, y, o) => { const c = Math.exp(-((y - 62) * (y - 62)) / 1500), full = x < 0 ? p.cheeks[0] - side * 0.75 * (side < 0 ? 1 : 0.4) : p.cheeks[1] + side * 0.75 * (side > 0 ? 1 : 0.4), q = x > 0 ? Math.exp(-((y - 58) * (y - 58)) / 1900) * push * clamp(x / 90) : 0; o[0] = x + Math.sign(x) * full * 13 * c * clamp(Math.abs(x) / 60) - q * 17; const f = smooth(36, 108, y); o[0] -= dx * 0.42 * f; o[1] = y + drop * smooth(54, 104, y) - q * 13 + bite * 3 * smooth(40, 100, y) - dy * 0.36 * f; };
    const sway = (x, y, o) => { const k = clamp((y + 20) / 130); o[0] = x + Math.sin(t * 1.3 + y * 0.02) * 4 * k - dx * 1.1 * k; o[1] = y - dy * 0.6 * k; }; P.bob.fill(g, INK, sway); P.gleam.fill(g, PAPER, sway); P.gleam2.fill(g, full ? '#7d1a10' : '#554b42', sway);
    at(g, -dx * 0.15, p.net[0] * 0.5 - dy * 0.12, p.net[1] * 0.6 - dx * 0.002, 1, () => P.hair.fill(g, INK));
    wash(PAPER, C.pale, (c) => P.face.draw(g, c, INK, puff)); P.face.within(g, () => { P.dark.fill(g, INK, puff); P.darkFe.fill(g, INK, puff); P.temple.fill(g, INK, puff); }, puff); if (p.hood < 0.5) { for (const [x, y, r] of FRECKLES) dot(g, x, y, r, r, INK); dot(g, -80, 76, 5.2, 5.2, INK); }
    if (p.hood > 0.02) hood(g, p.hood, 0);                            // the eyes and the nose come through
    const see = P.look(s, t, hx, hy), look = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit) * (1 - gulp), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.12, gulp) * (1 - lit) }, shut = lit || gulp > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(turned, F.blink(t, 6.1), blow > 0.5 && s.mood !== 'dying' ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : PAPER, sleepy = 0.06 * Math.sin(t * 0.8);
    for (const [i, d] of [[0, -1], [1, 1]]) {
      shutter(g, d, { x: d * 42, y: 0, r: 26, cross: p.cross, top: Math.max(lerp(lerp(p.top[i] + (p.top[i] > 0.1 && p.top[i] < 0.9 ? sleepy : 0), 0.02, gulp), 0.1, lit), shut), ang: p.ang[i] * (1 - lit), look, pupil: p.pupil * (1 - gulp * 0.3 - lit * 0.6), wide: Math.max(p.wide, gulp * 0.4), bot: p.bot[i] * (1 - gulp * 0.7) * (1 - lit) }, { lid: tint(PAPER, C.deep), white: glow, ink: INK, iris: full ? C.deep : null, skin: tint(PAPER, C.pale), liner: 1.25, bare: true });
      bag(g, d * 42, 35 - (d > 0 ? 7 * push : 0), d);
    }
    P.bang.fill(g, INK); for (const [i, d] of [[0, -1], [1, 1]]) {
      const b = p.brow[i], u0 = b[0] + gulp * 9 + lit * 4, up = u0 > 8 ? 8 + (u0 - 8) * 0.2 : u0, hair = (y, c) => line(g, [[d * 15, -27 - up + b[1] * 14 - y, 3.4], [d * 40, -36.5 - up - y, 9.4], [d * 65, -30 - up - b[1] * 10 - y, 5.4], [d * 78, -22 - up - b[1] * 12 - y, 0.8]], c); hair(5, tint(PAPER, C.pale)); hair(0, INK);       // black on black: only the light on top of a brow says where it is
    }
    if (p.hood > 0.5) at(g, 9, 34, -1.1, 1.06, () => { g.translate(0, -34); P.nose.draw(g, tint(PAPER, C.pale), INK); line(g, [[-12, 45, 0.6], [0, 47, 6], [13, 41, 0.8]], INK); line(g, [[-24, 24, 0.6], [-27, 35, 3.4], [-23, 46, 0.6]], INK); }, 0.84); else { P.nose.draw(g, tint(PAPER, C.pale), INK); P.nose.within(g, () => P.noseSh.fill(g, INK)); dot(g, -7, 45, 3, 2, INK); }
    const m = { ...p.mouth }; m.open += s.talk * 11 * Math.abs(Math.sin(t * 11)) + lit * 5; m.w += bite * -4 + gulp * 15; m.l += side * 4 - gulp * 15; m.r -= side * 4 + gulp * 13; if (gulp > 0.2) m.open += 2;
    g.save(); g.translate(side * 11 + (p.milk > 0.5 ? 12 : 0), 74 + bite * 3); munch(g, m); g.restore();
    const gk = gulp > 0 ? clamp(((t + 2.6) % 8.7) / 0.5) : 1; if (gk < 1) line(g, [[-20, 92 + gk * 18, 1], [0, 98 + gk * 18, 6], [20, 92 + gk * 18, 1]], INK);
    if (p.hood > 0.02) hood(g, p.hood, 1);
    if (p.splat > 0.05) splat(g, p.splat, t, s.mood === 'hurt' ? s.moodT : null);
    // the net, the curler, the good spork
    at(g, -dx * 0.3, p.net[0] - dy * 0.3, p.net[1] - dx * 0.004, 1, () => { wash(PAPER, C.accent, (c) => P.net.draw(g, c, c === C.accent ? C.pale : c)); at(g, 2 - dx * 0.2, -86, 0.04, 1.06, () => (full ? P.curl2 : P.curl).draw(g)); });
    if (p.spork < 0.5) at(g, 112, -14 + p.net[0] * 0.4, 0.98 + Math.sin(t * 1.1) * 0.02 + (s.mood === 'rattled' ? Math.sin(t * 21) * 0.08 : 0) - dx * 0.012 + dy * 0.012 - p.flag * 1.2, 0.74, () => sporkAt(g, t, 0, 0));
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * 0.25) % 1; F.drop(g, (i % 2 ? 1 : -1) * (108 + u * 44), -20 - i * 8 + u * u * 84, 7 * p.sweat * (1 - u * 0.5), i % 2 ? 1.1 : 2.04, PAPER, INK); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-42, 0, 27], [42, 0, 27]], mouth: [side * 11, 72 + m.top, Math.max(24, m.w)], chin: [0, 116 + drop], brow: [0, -54, 54], top: [0, -124, 84, 62], k: 1.05 });
    g.restore();
    // ---- lunch
    if (p.rest >= 0.5) knuckles(g, t, p, push, side); else arm(g, t, p, breath);
    lunch(g, t, s, p, gulp, breath); if (s.mood === 'hurt') drops(g, hx + 34, hy + 34, s.moodT);
    if (p.flag > 0.5 && s.moodT < 0.86 && s.moodT > 0.18) for (let i = 0; i < 12; i++) { const k = s.moodT - 0.22, a = -0.3 - i / 11 * 2.5, v = 230 + 90 * F.hash(i * 7); if (k > 0) glob(g, -10 + Math.cos(a) * v * k, -30 + Math.sin(a) * v * k + 620 * k * k, 11 * (1 - k), t, i, tint(MASH, GRAVY), 0, 0); }
    g.restore();
  }
  /* some of it is in her face: one flat blob, from the bridge of the nose over the dark cheek. The tip of the nose stays out, or it would be a snout. HEAD space, k how much. It moves with the head and touches nothing else */
  function splat(g, k, t, u) {
    const wet = u === null ? 1 : outBack(clamp(u / 0.09)); at(g, 48, 35, 0.02 * Math.sin(t * 2), Math.max(0.05, k * 1.1 * wet), () => { P.splat.draw(g, tint(PAPER, C.accent), INK); P.splat.within(g, () => P.splatSh.fill(g, tint(INK, C.deep))); }, Math.max(0.05, k * 1.1 * (1.25 * wet - 0.25 * wet * wet)));
  }
  /* and three drops of it are still on their way. u: seconds since it landed */
  function drops(g, x, y, u) {
    if (u > 0.9) return; const far = 1 - Math.exp(-u * 8); for (const [dx, dy, r] of [[-250, -122, 11], [122, -46, 11], [-206, 4, 9]]) { const v = 1 - far, vx = dx * v * 8, vy = dy * v * 8 + 1100 * u; F.drop(g, x + dx * (0.2 + 0.8 * far), y + dy * (0.2 + 0.8 * far) + 550 * u * u, r, Math.atan2(vy, vx), tint(PAPER, C.accent), INK); }
  }
  /* pulled down to the chin. there is a reason banks do not like this */
  function hood(g, k, band) {
    const low = lerp(-30, 118, k), path = () => { g.beginPath(); g.moveTo(-112, low - 40); g.bezierCurveTo(-124, 10, -112, -60, -96, -78); g.lineTo(98, -78); g.bezierCurveTo(116, -60, 126, 10, 114, low - 40); g.quadraticCurveTo(80, low + 6, 0, low + 8); g.quadraticCurveTo(-78, low + 6, -112, low - 40); g.closePath(); };
    if (!band) { g.save(); path(); g.clip(); g.lineWidth = 3.6; g.strokeStyle = INK; g.beginPath(); for (let i = -6; i < 7; i++) { const x = i * 42, b = 1 + 0.13 * Math.abs(i); g.moveTo(x - 90, -90); g.quadraticCurveTo(x * b + 4, 20, x + 90, 140); g.moveTo(x + 90, -90); g.quadraticCurveTo(x * b - 4, 20, x - 90, 140); } g.stroke(); g.restore(); return; }
    for (const [w, c] of [[16, INK], [7, PAPER]]) line(g, [[-99, -4, w], [-118, low * 0.36, w], [-112, low - 40, w], [-74, low - 4, w], [0, low + 8, w], [76, low - 4, w], [114, low - 40, w], [120, low * 0.36, w], [103, -4, w]], c);
  }
  /* lunch. it looks back */
  function lunch(g, t, s, p, gulp, breath) {
    const j = s.mood === 'hurt' || s.mood === 'rattled' ? Math.sin(t * 40) * 1.6 : 0, sq = 0.025 * Math.sin(t * 2.1) + 0.05 * Math.exp(-((t % 4.2) * 1.6)) * Math.sin(t * 9); g.save(); g.translate(0, j);
    wash(PAPER, C.pale, (c) => P.tray.draw(g, c, INK));
    at(g, 38, -5, 0, 0.84 * (1 + sq), () => {
      wash(PAPER, C.accent, (c) => P.heap.draw(g, c, INK)); P.heap.within(g, () => P.heapSh.fill(g, INK)); P.gravy.fill(g, tint(INK, C.deep));
      const hit = s.mood === 'hurt', b = !hit && t % 3.9 < 0.13 ? 0.12 : 1, big = hit ? 1.24 : 1, lx = hit ? -0.1 : clamp((s.look.x - 38) / 220, -1, 1), ly = hit ? -0.7 : clamp((s.look.y + 40) / 160, -0.4, 1); for (const [x, y, r0] of [[-17, -24, 12.4], [14, -26, 10.4]]) { const r = r0 * big, z = hit ? 0.26 : 0.42; dot(g, x * big, y, r + 3.2, (r + 3.2) * Math.max(0.4, b), INK); dot(g, x * big, y, r, r * b, PAPER); if (b > 0.5) dot(g, x * big + lx * r * 0.42, y + ly * r * 0.36, r * z, r * z * 1.05, INK); }
    }, 0.84 * (1 - sq));
    g.restore();
  }
  const FLESH = { fill: C.pale, ink: INK, nail: C.hot, hi: C.pale, gloss: C.pale, nails: true }, flesh = () => tint(BLUNT, FLESH);
  /* the fist she keeps her face on */
  function knuckles(g, t, p, push, side) {
    const x = 88 + side * 2, y = -82 + side;
    const skin = flesh(); sleeveOf(g, [[236, 60, 92], [210, -8, 88], [x + 40, y + 34, 66]], { w: [2.4, 3.4], round: 1, blunt: 0.3 });
    tube(g, [[x + 62, y + 48, 58], [x + 34, y + 26, 54]], skin.fill, { w: [1.8, 5], blunt: 0.4 });
    at(g, x + 10, y + 2, 0.1, 1, () => {
      P.fist.draw(g, skin.fill, INK); P.fist.within(g, () => P.fistSh.fill(g, INK));
      for (const [a, b, c, d] of [[-20, -34, -26, 4], [-3, -38, -10, 6], [14, -36, 8, 4]]) line(g, [[a, b, 1], [a - 5, (b + d) / 2, 4.4], [c, d, 1]], INK);
      sausage(g, [[-27, 17, 25], [-6, 27, 25], [15, 21, 21]], skin, { w: [1.8, 5], root: 24 });        // her left hand from the inside: the thumb starts next to her face
    });
  }
  function arm(g, t, p, breath) {
    const x = p.wrist[0], y = p.wrist[1] - breath * 1.4, c = Math.cos(p.rot), d = Math.sin(p.rot), skin = flesh(); if (p.spork > 0.5 || p.milk > 0.5 || p.flag > 0.5) { grip(g, t, p, x, y, skin); return; }
    tube(g, [[x - d * 20, y + c * 20, 32], [x - d * 8, y + c * 8, 38]], skin.fill, { w: [2, 5], ink: INK, blunt: 0.1 }); sleeveOf(g, [[p.elbow[0] + 10, p.elbow[1] + 50, 96], [p.elbow[0], p.elbow[1], 90], [x - d * 24, y + c * 24, 60]], { w: [2.4, 3.4], blunt: 0.25 });
    at(g, x, y, p.rot, 1, () => { F.hand(g, p.fingers, skin, { long: 0.8, slim: 1.34, shade: false }); dot(g, 0, 9, 18, 8, skin.fill); });       // hand and arm are one piece
  }
  /* her hand round something. x y: where the wrist of an empty hand would be, what she holds stands on it. The spork: back of the hand to us, thumb up along the handle. The milk: from behind, so that we can read it. The napkin: as the spork */
  function grip(g, t, p, x, y, skin) {
    const k = 1.1, E = p.elbow, milk = p.milk > 0.5, fork = p.spork > 0.5, a = milk ? 0 : p.rot, q = fork ? p.bend * 0.28 : 0, X = x + Math.sin(a) * 46, Y = y - (milk ? 56 : Math.cos(a) * 46), l = Math.hypot(E[0] - X, E[1] - Y) || 1, wx = fork ? (E[0] - X) / l * 72 : milk ? -6 : 38, wy = fork ? (E[1] - Y) / l * 72 : milk ? 76 : 60, c = Math.cos(a + q), d = Math.sin(a + q), m = Math.hypot(E[0] - X - wx, E[1] - Y - wy) || 1;
    at(g, X, Y, a + q, k, () => (milk ? F.hold.show : F.hold.back)(g, skin, { r: milk ? 31 : 7, slim: 1.14, wrist: [(wx * c + wy * d) / k, (wy * c - wx * d) / k] }, () => at(g, 0, 0, -q, 1 / k, () => {
      if (milk) at(g, 0, -33, 0, 1.16, () => { const q = [[4, -56], [-4, -88], [-36, -98], [-82, -50], [-113, 39]]; line(g, q.map((k) => [k[0], k[1], 12]), INK); line(g, q.map((k) => [k[0], k[1], 5.6]), PAPER); P.carton.draw(g); });
      else if (fork) at(g, 0, 27, 0, 1, () => sporkAt(g, t, p.bend, p.ammo));
      else { line(g, [[1, 58, 9], [0, -98, 8]], INK); line(g, [[1, 58, 3.6], [0, -98, 3]], PAPER); const f = (u) => Math.sin(t * 7 - u * 4) * 7 * u; g.beginPath(); for (const [u, y2] of [[0, -100], [0.5, -102], [1, -96], [1, -48], [0.5, -54], [0, -52]]) g.lineTo(2 + u * 62, y2 + f(u)); g.closePath(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = PAPER; g.fill(); }
    })));
    sleeveOf(g, [[E[0] + 10, E[1] + 50, 96], [E[0], E[1], 90], [X + wx - (E[0] - X - wx) / m * 6, Y + wy - (E[1] - Y - wy) / m * 6, 60]], { w: [2.4, 3.4], blunt: 0.25 });
  }
  const slip = (s) => (Stage.view.side && s.mood === 'dying' ? smooth(0.14, 0.5, s.moodT) : 0);        // the last picture of a wide glass shows them without the hand on the desk, and further to the side than an arm goes: so hand and arm slip down behind the desk. 0..1
  function girlHand(g, t, s) {
    const skin = flesh(), MASH2 = tint(MASH, GRAVY), p = P.pose(s, t), q = beside(100, -12, { half: 74, out: 48, most: -145, low: 3 }), slow = (t % 5.1) * 2.4, tap = (i) => { const k = slow - (3 - i) * 0.6; return s.mood === 'idle' && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    g.save(); const up = smooth(0, 1, s.lift); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2); g.save(); sleeveless(g, q.x - up * away(q.x) - 78, smooth(0, 0.08, slip(s))); if (s.lift < 0.985) at(g, q.x - up * away(q.x), q.y + 200 * slip(s) - up * 250 - Math.sin(up * Math.PI) * 24, -0.5 * up, 0.74, () => {
      sleeveOf(g, [...(s.wide ? [[-1400, 30, 168]] : []), [-400, 24, 168], [-260, -4, 156], [-166, -20, 128]], { w: [3, 5], blunt: 0.25 });
      if (Stage.view.side && up < 0.33) { g.fillStyle = INK; g.fillRect(-190, -10, 104, 80 * (1 - up * 3)); }      // it is dark under the wrist: nothing of her shoulder looks out between the hand and your heart
      if (up < 0.3) for (let i = 0; i < 4; i++) dot(g, -76 + i * 44, 16, 25, 30 * (1 - up * 3), INK);
      P.back = P.back || form('-160,-78 -104,-88 -34,-80 42,-54 78,-22 72,6 52,16 36,4! 24,20 4,23 -10,7! -22,21 -42,23 -54,7! -64,19 -84,19 -98,5! -124,14 -160,10', { w: [2, 6], shade: 0.9, rough: 0.6, seed: 90990 }); P.back.draw(g, skin.fill, INK);
      for (let i = 0; i < 4; i++) { const Y0 = [-25, -37, -38, -28], x = -78 + i * 42, l = [48, 64, 66, 55][i] + (p.grip + s.hurt) * 5, k = tap(i) * 13 + up * 12; sausage(g, [[x, Y0[i], 37], [x, 10 - k, 41], [x + (i - 1.5) * 3, l - 15 - k * 1.3, 33]], skin, { w: [2.2, 6], root: 60 }); }
      for (let i = 0; i < 3; i++) { const x = -57 + i * 42; line(g, [[x - 1, -22 + Math.abs(i - 1) * 6, 0.8], [x, 4, 5], [x + (i - 1) * 1.5, 26, 5]], skin.ink); }       // where one ends and the next begins
    }); g.restore();
    if (s.mood === 'attack' && s.moodT > 0.24 && s.moodT < 0.62) { const u = (s.moodT - 0.24) / 0.16, x = lerp(130, 20, clamp(u)), y = lerp(-190, 110, clamp(u) * clamp(u)); if (u < 1) glob(g, x, y, 24, t, 4, MASH2, -0.2, 2); else { const k = clamp((s.moodT - 0.4) / 0.22); glob(g, 20, 110, 42 * outBack(clamp(k * 5)) * (1 - k * k), t, 4, MASH2, 0.5, 3); } }
    g.restore();
  }
  /* the shutters go up. then a ladle. then the arm. then more arm */
  function morphBeat(g, t, p) {
    const k = (p - 0.262) / 0.135; if (k <= 0 || k >= 1) return;
    const down = k < 0.36 ? inCubic(k / 0.36) : 1, up = k > 0.8 ? (k - 0.8) / 0.2 : 0, y = lerp(-560, -318, down) - up * 300, tip = smooth(0.3, 0.46, k) * 1.5;
    if (k > 0.42) { const u = clamp((k - 0.42) / 0.16), v = clamp((k - 0.78) / 0.22), w = 54; g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(-20 - w * (1 - 0.2 * Math.sin(i + t * 20)) * (1 - v), lerp(-300, lerp(-300, 40, u), i / 8)); for (let i = 8; i >= 0; i--) g.lineTo(-20 + w * (1 - 0.2 * Math.sin(i * 1.3 + t * 17)) * (1 - v), lerp(-300, lerp(-300, 40, u), i / 8)); g.closePath(); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill(); if (u >= 1) for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI, r = 60 + (k - 0.58) * 420; glob(g, -20 + Math.cos(a) * r * 1.4, -20 + Math.sin(a) * r + (k - 0.58) * (k - 0.58) * 900, 22 * (1 - v), t, i, GRAVY, 0, 1); } }
    at(g, 40, y, 0, 2.3, () => { line(g, [[30, 0, 30], [70, -150, 26]], C.ink); line(g, [[30, 0, 18], [70, -150, 15]], C.pale); at(g, 0, 10, -tip, 1.15, () => { Q.lip.draw(g); Q.bowl.draw(g); }); });
  }

  /* ================================================================ KITCHEN
     A furnace, and never inspected. All the light comes from below: from the fire under the pot on the left, which has been on since 1974 and has opinions, and from an oven far back whose door nobody has shut since. Above that hang her tools, black against the light,
     and then it is only black. L.sky is that, L.night the same kitchen after the pot has boiled over: the upper half is gone, the fire stands behind everything, and somebody who was in a pot is not in it any more. Alive are the lid, the ears, the steam, two ladles and the sparks */
  const POT = { x: -214, y: -252 };                                    // middle of its rim
  const EMBER = '#6d150c', SOOT = '#330d08', IRON = '#1f4138';
  /* what there is room for on this glass: the oven and the rabbit's pot before it, and the tins where it is wide enough */
  const places = (v) => { const r = v.side ? Math.min(v.r, (v.pl - v.cx) / v.s) : v.r, wide = r > 330; return { r, wide, side: v.side, top: v.t, pan: wide ? [r - 140, -190, 1] : v.side ? [112, -322, 0.62] : [r - 30, -196, 0.9], tins: [r - 47, -160] }; };
  /* light out of a fire: a fan round x y from the angle a0 to a1, and no two rays are as long as each other. Ink combs it from outside */
  function rays(g, Z, x, y, a0, a1, n, near, far, color, comb) {
    const q = [[x, y + 90]], P = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r]; for (let i = 0; i <= n; i++) q.push(P(lerp(a0, a1, (i + 0.5 * Z() - 0.25) / n), i % 2 ? far * (0.72 + 0.28 * Z()) : near * (0.8 + 0.3 * Z()))); cut(q, { rough: 2 }).fill(g, color);
    for (let i = 0; i < comb; i++) { const a = lerp(a0, a1, (i + Z()) / comb), r = near * (0.72 + 0.3 * Z()), [x0, y0] = P(a, r), [x1, y1] = P(a + 0.01, r + 40), [x2, y2] = P(a + 0.03, far * 1.05); brush(`${x0},${y0},.6 ${x1},${y1},${3 + 4 * Z()} ${x2},${y2},${7 + 8 * Z()}`, { rough: 1.2, step: 8 }).fill(g, C.ink); }
  }
  const shapeOf = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  /* what hangs on the rail. 0,0 is the hook */
  const TOOLS = [
    (g, c) => { brush('0,0,4.4 1,64,5.6', { rough: 0.3 }).fill(g, c); blot('-20,60! 22,59! 19,78 2,88 -16,79', { rough: 0.5 }).fill(g, c); },      // a ladle
    (g, c) => { brush('0,0,4 0,40,6', { rough: 0.3 }).fill(g, c); for (const d of [-13, -6, 0, 6, 13]) brush(`0,38,1.6 ${d * 1.25},66,2.4 ${d * 0.3},92,1.6`, { rough: 0.2 }).fill(g, c); },      // a whisk
    (g, c) => { brush('0,0,4 0,34,8', { rough: 0.3 }).fill(g, c); cut([[-16, 32], [15, 31], [17, 84], [-13, 87]], { rough: 0.5 }).fill(g, c); },      // a cleaver
    (g, c) => { brush('0,0,4 1,52,6', { rough: 0.3 }).fill(g, c); dot(g, 2, 74, 25, 24, c); },      // a pan
    (g, c) => { brush('0,0,4 0,52,5', { rough: 0.3 }).fill(g, c); for (const d of [-8, 0, 8]) brush(`${d},52,4 ${d},82,3`, { rough: 0.3 }).fill(g, c); brush('-10,54,6 10,54,6', { rough: 0.3 }).fill(g, c); },      // a fork for something big
  ];
  const UNDER = ['-16,80,.8 2,88,4 20,78,.8', '-8,90,.8 0,94,3 8,90,.8', '-12,87,1 2,86.5,3.6 16,84,1', '-18,88,.8 2,99,4.4 22,87,.8', '-8,83,2 0,84,3 8,83,2'];       // and where the fire finds it
  const tool = (g, i, x, y, k, a, c, lit) => at(g, x, y, a, k, () => { TOOLS[i](g, c); if (lit) brush(UNDER[i], { rough: 0.5 }).fill(g, lit); });
  function paintKitchen(g, two, v) {
    seed(two ? 93900 : 93800); const S = places(v), Z = rnd(two ? 95 : 94), up = Math.min(-400, v.t - 30), rail = Math.max(v.t - 6, -372), [px, py, pk] = two && S.side ? [S.r - 40, -250, 0.8] : S.pan; g.fillStyle = C.ink; g.fillRect(-500, -560, 1000, 1500);
    // ---- the far wall: tiles, and they stop where nobody has wiped for thirty years
    for (let y = up + 20, i = 0; y < -90; y += 30, i++) for (let x = -430 + (i % 2) * 22; x < 430; x += 44) { const near = Math.hypot(x + 214, (y + 130) * 1.1) < 300 || Math.hypot(x - px, y - py) < 170; if (Z() > (near ? 0.35 : 0.72)) { brush(`${x},${y},1 ${x + 20},${y + 0.8},2.2 ${x + 40},${y},.8`, { rough: 0.5 }).fill(g, SOOT); if (Z() > 0.4) brush(`${x},${y},2 ${x - 0.6},${y + 28},1.2`, { rough: 0.5 }).fill(g, SOOT); } }
    // ---- the fire under the pot, and what it does to the wall behind it
    if (two) { rays(g, Z, -250, -60, -3.3, -0.5, 26, 230, 360, EMBER, 9); rays(g, Z, -250, -50, -3.3, -0.5, 22, 200, 300, C.hot, 12); rays(g, Z, -262, -40, -3.3, -0.9, 20, 120, 232, C.accent, 9); }
    else { rays(g, Z, -250, -90, -3.3, -0.42, 26, 320, 470, EMBER, 9); rays(g, Z, -250, -90, -3.3, -0.6, 22, 262, 372, C.hot, 11); rays(g, Z, -262, -84, -3.3, -1.2, 20, 128, 262, C.accent, 10); }
    // ---- the oven at the back, and its door is open
    at(g, px, py, 0, pk, () => {
      blot('-92,210! -96,-20 -84,-72 -50,-98 0,-106 50,-98 84,-72 96,-20 92,210!', { rough: 1.6 }).fill(g, two ? C.hot : EMBER); blot('-74,210! -76,-14 -64,-58 -36,-80 0,-86 36,-80 64,-58 76,-14 74,210!', { rough: 1.2 }).fill(g, two ? C.accent : C.hot);
      if (!two) blot('-74,210! -72,16 -58,-22! -50,2 -40,-44! -26,-8 -10,-62! 2,-20 20,-52! 28,-6 46,-34! 52,4 66,-16! 74,20 74,210!', { rough: 1 }).fill(g, C.accent);
      for (const x of [-46, -16, 16, 46]) brush(`${x},-92,7 ${x + 0.6},210,7`, { rough: 0.6 }).fill(g, C.ink);      // it has bars
      feather('-96,-20 -84,-72 -50,-98 0,-106 50,-98 84,-72 96,-20', { n: 30, len: [10, 44], w: 9, dir: -1.57, flat: 1 }).fill(g, two ? C.hot : EMBER);
    });
    // ---- the rail, and what hangs on it: small and dim at the back, black at the front with light from below
    brush(`-460,${rail + 26},2.4 0,${rail + 22},3 460,${rail + 27},2.4`, { rough: 0.6 }).fill(g, two ? SOOT : EMBER); for (let i = 0, x = -96; x < S.r + 30; x += 39 + 8 * Z(), i++) tool(g, (i * 3 + 1) % 5, x, rail + 24, 0.62, 0.06 * (Z() - 0.5), two ? SOOT : EMBER);
    brush(`-460,${rail},9 0,${rail - 4},10 460,${rail + 1},9`, { rough: 0.8 }).fill(g, C.ink); brush(`-460,${rail + 5},1 -230,${rail + 3},3 -60,${rail + 2},.8`, { rough: 0.6 }).fill(g, C.accent);
    for (const [i, x, k, a] of [[3, -362, 0.9, 0.05], [0, -318, 0.86, -0.06], [4, -104, 0.9, 0.04], [2, -62, 0.9, -0.05], [1, 128, 0.92, 0.04]]) if (!two || x > -330) tool(g, i, x, rail, k, a, C.ink, x < 0 ? C.accent : C.hot);
    // ---- somebody orders by the tin. The third one is open by round two, and now you know where that went
    if (S.wide) { const [x, y] = S.tins; brush(`${x - 46},${y + 3},6 ${x + 70},${y + 2},7`, { rough: 0.5 }).fill(g, C.ink); [['BEANS', 0, 1, -2], ['BEANS ?', 1, -1, 3], ['NOT BEANS', 2, 1, -3]].slice(0, two ? 2 : 3).forEach(([w, i, d, o]) => at(g, x + o, y - 3 - i * 42, 0.02 * d * (1 + i), 1, () => {
      form('-40,-38! 40,-39! 41,0! -41,1!', { w: [1.6, 4], rough: 0.5 }).draw(g, IRON, C.ink); g.fillStyle = '#d8c6a0'; g.fillRect(-39, -31, 78, 23); hatch('28,-40! 42,-40! 42,2! 22,2! 30,-20', { a: -1.3, s: 5, w: 2, fray: 5 }).fill(g, C.ink); g.font = '15px Display'; hand(g, w, -2, -19, Math.min(15, 15 * 68 / g.measureText(w).width), 0, C.ink, 'Display'); brush('-40,-1,1 -8,0,4 26,0,1', { rough: 0.4 }).fill(g, C.hot); brush('-40,-34,2.6 -40,-4,1.4', { rough: 0.3 }).fill(g, C.hot);      // the lettering is as wide as the tin allows, whatever it says
    })); }
    // ---- steam, on its way into the black
    if (!two) for (const [x, y, k, c] of [[-236, -330, 1, SOOT], [S.wide ? px - 56 : 190, -300, 0.8, SOOT]]) brush(`${x},${y},2 ${x + 16 * k},${y - 26 * k},12 ${x - 10 * k},${y - 58 * k},14 ${x + 12 * k},${y - 92 * k},2`, { rough: 1.4 }).fill(g, c);
    g.fillStyle = C.ink; g.fillRect(-500, 0, 1000, v.b + 20);          // the counter, and a floor nobody mentions
  }
  function buildKitchen() {
    seed(93700); W = { sprites: [] }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, { still: true, ...o }); W.sprites.push(s); return s; };
    W.pot = bake((g) => {
      const belly = form('-104,0 -100,118 -84,190! 84,190! 100,118 104,0!', { w: [3, 8], rough: 1 }); belly.draw(g, C.ink, C.ink); belly.within(g, () => { blot('-110,10! -84,30 -82,110 -66,176 30,186 70,200! -110,200!', { rough: 1.2 }).fill(g, C.hot); feather('-84,24 -82,110 -66,174 20,186', { n: 46, len: [14, 46], w: 8, dir: -0.42, flat: 1 }).fill(g, C.hot); brush('-101,20,1 -96,104,10 -80,182,13 0,189,8 60,189,1', { rough: 0.8 }).fill(g, C.accent); });
      form('-112,-6 0,-26 112,-6 106,14 0,26 -106,14', { w: [2, 5], rough: 0.6 }).draw(g, C.deep, C.ink); blot('-98,-3 0,-19 98,-3 92,8 0,16 -92,8').fill(g, C.ink); brush('-106,9,1 -52,21,4 20,23,1', { rough: 0.4 }).fill(g, C.accent);
      for (const d of [-1, 1]) { brush(`${d * 100},40,9 ${d * 128},44,10 ${d * 126},72,10 ${d * 98},70,9`, {}).fill(g, C.ink); brush(`${d * 103},74,1 ${d * 120},77,3 ${d * 130},66,1`, { rough: 0.3 }).fill(g, d < 0 ? C.accent : C.hot); }
    }, [-140, -34, 140, 200]);
    W.lid = bake((g) => { form('-108,2 -92,-26 -40,-44 40,-44 92,-26 108,2 0,16', { w: [3, 7], rough: 0.7 }).draw(g, C.deep, C.ink); blot('20,-46! 40,-30 60,14! 120,10! 100,-40!').fill(g, C.ink); feather('32,-44 48,-28 66,8', { n: 14, len: [14, 34], w: 7, dir: 2.9, flat: 1 }).fill(g, C.ink); brush('-98,3,1 -50,11,4 24,12,1', { rough: 0.4 }).fill(g, C.accent); form('-14,-44 -16,-60 0,-66 16,-60 14,-44', { w: [2, 5] }).draw(g, C.accent, C.ink); }, [-118, -72, 123, 24]);
    W.shield = bake((g) => { form('-107,5! -108,-9 -96,-34 -66,-54 -24,-64 24,-64 66,-54 96,-34 108,-9 107,5! 60,17 0,21 -60,17', { w: [3, 7], rough: 0.6, seed: 93760 }).draw(g, C.deep, C.ink); blot('70,-66! 86,-34 90,24! 130,20! 130,-50!', { seed: 93761 }).fill(g, C.ink); brush('-105,-10,1.6 -56,1,4.4 0,5,5 56,1,4.4 105,-10,1.6', { rough: 0.4, seed: 93762 }).fill(g, C.ink); brush('-88,-22,1 -64,-43,7 -22,-54,1', { seed: 93763 }).fill(g, C.pale); form('-16,-62 -19,-80 0,-88 19,-80 16,-62', { w: [2, 5], seed: 93764 }).draw(g, C.accent, C.ink); }, [-118, -96, 134, 30], { zoom: 1.1 });      // the same one off the pot, seen from the front
    W.since = bake((g) => hand(g, 'since 1974', 0, 0, 25, -0.02, C.pale), [-70, -18, 70, 18]);
    W.foam = bake((g) => {      // everything since 1974, at once
      const f = form('-112,14 -128,-10 -112,-36 -92,-38! -92,-60 -56,-70 -36,-58! -22,-80 26,-80 38,-58! 62,-70 96,-54 92,-34! 118,-34 130,-8 112,14! 116,60 108,112 96,118 86,108 84,60 74,34! 62,26 48,34! 44,92 30,100 20,88 16,36! -10,24 -30,34! -32,110 -38,158 -52,164 -64,154 -64,80 -70,36! -84,50 -88,86 -100,90 -110,80', { w: [3, 7], rough: 0.8 }); f.draw(g, C.accent, C.ink);
      f.within(g, () => { const S = '34,-100! 20,-50 44,-20 30,10 12,40 24,120'; blot(`${S}! 160,120! 160,-100!`, { rough: 1 }).fill(g, C.ink); feather(S, { n: 34, len: [14, 56], w: 9, dir: 2.9, flat: 1 }).fill(g, C.ink); brush('112,-26,1 122,-6,5 104,16,4 110,60,4 98,112,1', { rough: 0.5 }).fill(g, C.accent); });      // it has a dark side too, or it runs into her net
      for (const [x, y, r] of [[-84, -28, 20], [-28, -44, 23], [-54, 6, 12]]) brush(`${x + r},${y - r * 0.5},1 ${x + r * 0.8},${y + r * 0.7},5 ${x - r * 0.2},${y + r},5.4 ${x - r * 0.9},${y + r * 0.5},1`, { rough: 0.4 }).fill(g, C.ink);
      for (const q of ['-102,-20,1 -92,-30,5 -80,-32,1', '-68,-52,1 -56,-62,6 -42,-56,1', '-14,-64,1 0,-72,6 14,-69,1', '-56,60,1 -57,100,5 -54,136,1']) brush(q, { rough: 0.3 }).fill(g, C.pale);
    }, [-138, -106, 138, 172]);
    // a pot, and who is in it. 0,0 is the middle of its rim
    W.pan = bake((g) => { const b = form('-50,0 -48,40 -40,86! 40,86! 48,40 50,0!', { w: [2.4, 6], rough: 0.8 }); b.draw(g, C.ink, C.ink); for (const d of [-1, 1]) brush(`${d * 47},18,6 ${d * 65},20,7 ${d * 64},36,7 ${d * 46},35,6`, { rough: 0.3 }).fill(g, C.ink); brush('-46,10,.8 -45,44,4 -37,80,1', { rough: 0.5 }).fill(g, C.hot); form('-54,-4 0,-13 54,-4 51,7 0,13 -51,7', { w: [1.6, 4], rough: 0.5 }).draw(g, IRON, C.ink); blot('-46,-2 0,-9 46,-2 43,4 0,8 -43,4').fill(g, C.ink); }, [-76, -20, 76, 92]);
    W.brim = bake((g) => { blot('-53,-1! -30,7 0,10 30,7 53,-1! 51,9 0,16 -51,9', { rough: 0.4 }).fill(g, C.ink); brush('-50,4,1 0,11,4.4 50,4,1', { rough: 0.4 }).fill(g, IRON); }, [-60, -6, 60, 20]);
    W.ear = bake((g) => { form('-11,8! -17,-26 -13,-62 0,-82! 12,-62 15,-26 11,8!', { w: [2, 4.6], shade: 1, rough: 0.6 }).draw(g, C.pale, C.ink); blot('-4,0! -7,-28 -5,-52 1,-66! 6,-50 7,-26 4,0!', { rough: 0.5 }).fill(g, C.hot); }, [-24, -90, 22, 14]);
    W.bun = bake((g) => { form('-34,40! -36,8 -24,-14 0,-20 24,-14 36,8 34,40!', { w: [2, 5], shade: 1, rough: 0.6 }).draw(g, C.pale, C.ink); blot('14,-20! 24,4 22,42! 42,42! 42,-20!', { rough: 0.6 }).fill(g, C.ink); }, [-44, -28, 44, 46]);
    W.sit = bake((g) => { form('-26,-12! -38,20 -46,62 -40,112! 40,112! 47,62 38,20 26,-12!', { w: [2, 5], shade: 1, rough: 0.7 }).draw(g, C.pale, C.ink); blot('14,-20! 30,30 26,112! 60,112! 60,-20!', { rough: 0.8 }).fill(g, C.ink); for (const d of [-1, 1]) form(`${d * 4},112! ${d * 6},98 ${d * 20},92 ${d * 36},99 ${d * 38},112!`, { w: [1.6, 4], rough: 0.5 }).draw(g, C.pale, C.ink); form('50,66! 96,66! 98,110! 48,110!', { w: [2, 4.6], shade: 1, rough: 0.6 }).draw(g, C.deep, C.ink); brush('64,66,4 66,54,4 82,54,4 84,66,4', { rough: 0.3 }).fill(g, C.ink); brush('50,84,2.6 97,84,2.6', { rough: 0.4 }).fill(g, C.ink); }, [-56, -18, 106, 118]);      // and it has packed
    W.hang = TOOLS.slice(0, 3).map((f, i) => bake((g) => { f(g, C.ink); brush(UNDER[i], { rough: 0.4 }).fill(g, i ? C.hot : C.accent); }, [-32, -8, 32, 102]));
    W.closed = bake((g) => { line(g, [[-40, -22, 2.4], [-2, -74, 2.6], [40, -22, 2.4]], EMBER); form('-56,-24! 55,-26! 57,24! -55,26!', { w: [2, 5], rough: 0.6 }).draw(g, C.accent, C.ink); hatch('18,-30! 60,-30! 60,30! -10,30! 24,6', { a: -1, s: 6, w: 2.4, fray: 8 }).fill(g, C.hot); hand(g, 'CLOSED', 0, 1, 27, 0, C.ink, 'Thick'); }, [-64, -80, 64, 32]);
    L.sky = Stage.crisp((g, v) => paintKitchen(g, 0, v)); L.night = Stage.crisp((g, v) => paintKitchen(g, 1, v), 0.6);
  }
  /* how far round two has got, 0..1. the game turns the number over at once, in the dark, so the change is played here, from the first frame of the roar:
     up to 0.3 somebody pulls her under the counter. 0.28 to 0.6 it gets up, with everything on that she had on. 0.5 to 0.66 its paw lands on your page. from 0.6 on it has the ladle */
  const change = { t: -9, k: 0 };
  function risen(t, s) {
    if (t === change.t) return change.k; const dt = t - change.t, to = s.enraged; change.t = t;
    if (dt < 0 || dt > 0.4 || s.calm || to < change.k) change.k = to; else if (to > change.k && !(change.k === 0 && s.mood === 'windup' && s.moodT < 0.6)) change.k = Math.min(to, change.k + dt / 0.95);
    return change.k;
  }
  /* two eyes somewhere in the dark, and they look where you write. open 0..1 */
  function peepers(g, s, x, y, gap, r, open, lid) {
    if (open < 0.06) return; const lx = clamp((s.look.x - x) / 260, -1, 1), ly = clamp((s.look.y - y) / 300, -1, 1); for (const d of [-1, 1]) { dot(g, d * gap, 0, r, r * open * (lid || 1), C.pale); if (open > 0.3) dot(g, d * gap + lx * r * 0.45, ly * r * 0.4, r * 0.42, r * 0.42 * Math.min(1, open * 1.2), C.ink); }
  }
  function world(g, t, s) {
    colour = true; const e = risen(t, s), calm = s.calm ? 0.3 : 1, S = places(Stage.view); if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e < 1) lay(g, L.sky);
    if (e > 0) { if (e >= 1) lay(g, L.night); else { g.save(); g.beginPath(); const y = lerp(80, -470, smooth(0, 0.8, e)); g.moveTo(-520, 900); for (let i = 0; i <= 16; i++) g.lineTo(-520 + i * 65, y + Math.sin(i * 1.7 + t * 5) * 26 + (i % 2) * 34); g.lineTo(520, 900); g.closePath(); g.clip(); lay(g, L.night); g.restore(); } }        // it comes up like milk
    // what hangs there moves a little, and since it boiled over a little more
    const rail = Math.max(Stage.view.t - 6, -372), q = calm * (0.05 + 0.13 * e), jolt = s.hurt * s.hurt * 0.3 * calm; [[-276, 1], [-146, 0], [S.r - (S.wide ? 214 : 74), 2]].forEach(([x, i], n) => at(g, x, rail, Math.sin(t * (1.1 + 2.4 * e) + n * 1.9) * (q + jolt), 0.94, () => W.hang[i].draw(g)));
    for (let i = 0; i < 7; i++) { const u = (t * (0.16 + 0.1 * e) + F.hash(i * 7)) % 1, left = i % 3, x = left ? -400 + 300 * F.hash(i * 3 + 1) : S.pan[0] - 50 + 100 * F.hash(i + 4), r = (2.2 + 2.6 * F.hash(i * 5)) * (1 - u); dot(g, x + Math.sin(t * 2 + i * 3) * 8, -150 - u * 210, r, r, i % 2 ? C.accent : C.pale); }      // sparks
    hare(g, t, s, S, e); pot(g, t, s, e);
  }
  /* it was going to be Thursday. Mostly one sees the ears. Once the pot has boiled over there is nobody in it, but next to the tins somebody is waiting for the bus */
  function hare(g, t, s, S, e) {
    const [x, y, k] = S.pan, out = smooth(0.3, 0.6, e), dip = smooth(0, 0.2, e) * (1 - out), fear = s.hurt > 0.2 || s.mood === 'roar' || s.mood === 'attack' ? 1 : 0, look = F.beat(t, 6.1, 2.3, 0.16, 0.14, 1.2) * (1 - fear), tw = (i) => Math.sin(t * 1.3 + i) * 0.04 + (F.hash(Math.floor(t * 0.7) * 3 + i) > 0.7 ? Math.sin(t * 31) * 0.05 * Math.max(0, Math.sin(t * 0.7 * TAU)) : 0);
    const body = (up, wide) => { for (const d of [-1, 1]) at(g, d * 15, 2 - up, d * (0.13 + 0.16 * fear) + tw(d) * (s.calm ? 0.3 : 1), 0.8, () => W.ear.draw(g), 0.8 * (1 - 0.3 * fear)); if (up > 14) { at(g, 0, 14 - up + 10, 0, 1, () => W.bun.draw(g)); at(g, 0, 20 - up, 0, 1, () => { peepers(g, s, x, y, 12, 8.4, F.blink(t, 3.9) > 0.5 ? 0.12 : 1); dot(g, 0, 11, 4, 3, C.hot); }); } };
    if (S.side && e > 0.5) return; at(g, x, y, 0, k, () => { W.pan.draw(g); if (out < 1) { g.save(); g.beginPath(); g.rect(-80, -140, 160, 146); g.clip(); g.translate(0, 70 * dip * 1.4); body(6 + 30 * look); g.restore(); W.brim.draw(g); } });
    if (out > 0 && S.wide) at(g, S.tins[0] - 50 - 5 * (1 - fear), -108 + 130 * (1 - out), 0, 1, () => { W.sit.draw(g); body(44); });
    if (out > 0 && S.wide) at(g, S.tins[0] - 14, Math.max(Stage.view.t - 10, -372) + 84 - 160 * (1 - out), 0.08 + Math.sin(t * 2.1) * 0.06 * (s.calm ? 0.4 : 1), 0.94, () => W.closed.draw(g));       // and that is that. On a narrow glass the ladle hangs there
  }
  function pot(g, t, s, e) {
    const k = Math.min(1, e * 1.6), boil = Math.max(0, Math.sin(t * 9)) * (1.4 + e * 14), up = k * 46 + boil + (e > 0.2 ? (e - 0.2) * 900 : 0), lid = e < 0.62 && Q.pose(s, t).lid < 0.5 && !(BT.Light && BT.Light.room >= 1), peek = lid && e < 0.05 ? F.beat(t, 7.3, 2.6, 0.14, 0.1, 2) : 0; at(g, POT.x, POT.y, 0, 1, () => {
      W.pot.draw(g); if (e < 0.25) at(g, 12, 47, 0, 1, () => W.since.draw(g)); if (e < 0.1 && (!lid || peek > 0.1)) at(g, 0, lid ? -8 : -3, 0, 1, () => { if (lid) dot(g, 0, 2, 88, 20, C.ink); peepers(g, s, POT.x, POT.y, 17, 10, lid ? peek : 1, F.blink(t, 2.9) > 0.5 ? 0.15 : 1); });
      if (e > 0.1) { const f = outBack(clamp((e - 0.1) / 0.3)), b = s.calm ? 0.3 : 1; at(g, 0, 4, Math.sin(t * 2.2) * 0.012 * b, f * (1 + 0.02 * Math.sin(t * 7) * b), () => W.foam.draw(g), 0.84 * f * (1 + 0.05 * Math.sin(t * 5.3) * b)); for (let i = 0; i < 4; i++) { const u = (t * 0.9 + i * 0.27) % 1, x = -92 + 36 * i + 10 * F.hash(i), r = 13 * Math.sin(Math.min(1, u * 1.2) * 1.57) * (u > 0.84 ? 0 : 1) * f; if (r > 1) { dot(g, x, -34 - 14 * u - 20 * F.hash(i * 3), r + 3.4, r + 3.4, C.ink); dot(g, x, -34 - 14 * u - 20 * F.hash(i * 3), r, r, C.accent); dot(g, x - r * 0.35, -38 - 14 * u - 20 * F.hash(i * 3), r * 0.24, r * 0.24, C.pale); } } }
      if (lid) at(g, 0, -up - 4 - 22 * peek, Math.sin(t * 7) * 0.012 * (1 + e * 8) - k * 0.1 - (e > 0.2 ? e : 0) + 0.07 * peek, 1, () => W.lid.draw(g));        // there is only one. In dread she has it, and a room that sleeps is a photograph: in there the pot is always open, or there would be two
    });
  }
  /* ================================================================ THE LUNCH LADY
     A mountain leaning on a counter. The body and arms are in scene space; HEAD space has 0,0 between her eyes and hangs at scene 0,-200.
       x y turn size        top [l, r] how far the shutters are down, ang (+ angry), bot the cheeks push up, pupil, wide, brow [up, up]
       mouth w l r top open grit     chew 0..1     specs 0 up in her hair .. 1 on her nose     net [x, y, turn] knocks the hairnet about
       fist where the ladle hand is, tip the angle of the ladle (0 straight up, + to the right), reach how much of the handle shows, bowl its tilt, load how much is in it
       pour 1: she is serving, slowly (see serving)     let 0..1 the hand lets go     lid 1 she hides behind the lid of the big pot     spit how hard it comes out
       jowl extra wobble, sweat, steam out of the ears, sink, pops 0..1 curlers come loose */
  const LADY = {
    idle: {
      x: 0, y: 0, turn: 0.03, size: 1, top: [0.6, 0.53], ang: [0.05, 0.02], bot: [0, 0], pupil: 0.24, wide: 0, brow: [0, 9],
      mouth: { w: 48, l: 13, r: 8, top: -2, open: 3, grit: 0 }, chew: 1, specs: 0, net: [0, 0, 0],
      puff: 0, cross: 0, fist: [110, -62], tip: 0.36, reach: 1, bowl: 0, load: 1, pour: 1, let: 0, jowl: 0, sweat: 0, steam: 0, sink: 0, pops: 0, lead: [0, 0, 0], grip: 0, lid: 0, spit: 0, shutter: 0,
    },
    /* clean your plate */
    smug: (mt, t) => ({
      x: -6, y: -4, turn: -0.09, top: [0.74, 0.68], ang: [-0.08, -0.08], bot: [0.24, 0.28], brow: [10, 16], mouth: { w: 50, l: -10, r: -18, top: 3, open: 2 }, chew: 0.4,
      fist: [126, -72], tip: 0.24 + Math.sin(t * 2.6) * 0.17, pour: 0, bowl: Math.sin(t * 2.6) * 0.1,
    }),
    /* a little salt. a little something */
    think: (mt, t) => ({
      x: -10, y: 2, turn: 0.09, top: [0.24, 0.42], ang: [-0.05, 0.12], pupil: 0.22, lead: [0.4, -0.85, 0.92], brow: [16, 2], mouth: { w: 22, l: 2, r: 0, top: 0, open: 5 + Math.max(0, Math.sin(t * 7)) * 3 }, chew: 0.3, specs: 1,
      fist: [176, -54], tip: -0.98 + Math.sin(t * 1.8) * 0.05, reach: 0.5, pour: 0, bowl: -0.35, load: 0.6,
    }),
    rattled: (mt, t) => ({
      x: -6 + Math.sin(t * 33) * 2, y: -8, turn: -0.05, size: 0.98, top: [-0.1, -0.1], ang: [-0.1, -0.1], pupil: 0.12, wide: 1, brow: [30, 34], mouth: { w: 26, l: 8, r: 8, top: 0, open: 17 + Math.sin(t * 27) * 2 }, chew: 0, specs: -0.35, net: [6, -16, 0.1],
      fist: [186, -128 + Math.sin(t * 31) * 3], tip: track(mt, [[0, 0.5], [0.34, 2.5]]), reach: track(mt, [[0, 1], [0.34, 1.1]]), pour: 0, let: 1, load: 0, sweat: 1, pops: 0.8, jowl: 0.6, grip: 1,
    }),
    /* out it comes, and it is exactly what she has been serving all day. the scoop is empty: it was that one */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.3, mt) * 0.4, w = mt > 0.35 && !Stage.calm ? Math.sin(t * 34) : 0;
      return {
        x: -14 - 16 * b * k + w * 2, y: -12, turn: -0.08 - 0.16 * b * k, size: 1, top: [1, -0.1], ang: [0.3, -0.3], bot: [0.6, 0], pupil: 0.13, wide: 1.1 * b, brow: [-8, 30], lead: [0.6, 0.35, 1], mouth: { w: 21 + w, l: 7, r: 6, top: 0, open: 21 }, chew: 0, specs: 0.7 + 0.2 * b, net: [-20 * b, -16 * b, -0.24 * b], spit: b,
        fist: [146, -76], tip: 0.9, pour: 0, bowl: 0.8, load: 0, jowl: 1.2 * b, sweat: 0.6, pops: 1, grip: 1,
      };
    },
    /* thirty years in this kitchen. she has a stance for it */
    dread: (mt, t) => ({
      x: -4 + Math.sin(t * 35) * 1.4, y: 2, turn: -0.03, size: 0.98, top: [-0.1, -0.1], ang: [-0.1, -0.1], pupil: 0.15, wide: 1, brow: [28, 30], mouth: { w: 22, l: 9, r: 9, top: 0, open: 4 }, chew: 0, specs: -0.1, net: [0, -4, 0.04],
      fist: [34 + Math.sin(t * 33) * 2, -84], tip: 2.4, reach: 0.3, load: 0, pour: 0, lid: 1, sweat: 1, pops: 0.5, jowl: 0.4, grip: 1,
    }),
    /* it has been almost ready for a week */
    windup: (mt, t) => { const k = smooth(0, 0.9, mt); return {
      x: -14, y: 10, turn: 0.07, size: 1.06, top: [0.5, 0.48], ang: [0.3, 0.3], pupil: 0.18, brow: [-10, -10], mouth: { w: 56, l: 14, r: 12, top: 0, open: 17, grit: 1 }, chew: 0,
      fist: [146 + Math.sin(t * 37) * 1.6 * k, -58 + Math.sin(t * 41) * 1.6 * k], tip: 0.2, pour: 0, load: 1 + 0.95 * k, bowl: 0.04, steam: 1, grip: 1, jowl: 0.2,
    }; },
    /* open wide. the scoop stays up here with her, what comes down is the mouth (see CLEAN PLATE) */
    attack: (mt, t) => ({
      x: track(mt, [[0, -14], [0.16, 14], [0.3, -26, 1], [1.2, 0]]), y: track(mt, [[0, 8], [0.16, -20], [0.3, 22, 1], [1.2, 2]]), size: track(mt, [[0, 1.05], [0.16, 0.99], [0.3, 1.12, 1], [1.2, 1.01]]), turn: track(mt, [[0, 0.05], [0.16, 0.14], [0.3, -0.12, 1], [1.2, 0.02]]),
      top: [0.12, 0.12], ang: [0.3, 0.3], pupil: 0.16, wide: 0.4, brow: [-2, -2], chew: 0, mouth: { w: 50, l: 8, r: 6, top: -4, open: track(mt, [[0, 14], [0.16, 26], [0.3, 46, 1], [1.2, 12]]) },
      fist: track(mt, [[0, [146, -58]], [0.16, [150, -104]], [0.3, [148, -62], 1], [0.75, [146, -66]], [1.15, [128, -62]]]), tip: track(mt, [[0, 0.2], [0.16, 0.02], [0.3, 0.3, 1], [0.75, 0.26], [1.15, 0.3]]), bowl: track(mt, [[0.16, 0.04], [0.3, -0.12, 1], [0.75, 0]]),
      load: track(mt, [[0, 1.95], [0.3, 1.7], [1.15, 1.2]]), pour: 0, jowl: 0.7, steam: 0.6, grip: 1, pops: 0.4,
    }),
    roar: (mt, t) => ({
      x: Math.sin(t * 47) * 2.4, y: -12 + Math.sin(t * 39) * 2, turn: Math.sin(t * 2.7) * 0.05, size: 1.07, top: [0.02, 0.02], ang: [0.3, 0.3], pupil: 0.1, wide: 0.7, brow: [6, 6], mouth: { w: 52, l: 6, r: 6, top: -16, open: 66 + Math.sin(t * 21) * 4 }, chew: 0, specs: -0.2, net: [0, -10, Math.sin(t * 9) * 0.05],
      fist: [150, -100], tip: 0.24 + Math.sin(t * 17) * 0.12, pour: 0, load: 1.3, jowl: 1, steam: 1, pops: 1, grip: 1,
    }),
    /* thirty years, and nobody has ever drawn on her */
    crossed: (mt) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.4]]), w = Math.exp(-Math.max(0, mt - 0.06) * 8); return {
      x: 24 * j, y: 14 * j - 4, turn: 0.2 * j - 0.02, top: [0.02, 0.02], ang: [0.06, 0.06], pupil: 0.21, wide: 0.5, cross: smooth(0.05, 0.16, mt), brow: [30, 12], mouth: { w: 15 - 3 * smooth(0.1, 0.24, mt), l: 9, r: 9, top: -1, open: 1 }, chew: 0, net: [10 * j, 5 * j, 0.1 * j], specs: -0.1, puff: 0.12 * smooth(0.12, 0.3, mt), jowl: 1.1 * w,
      fist: [112, -58 - 14 * w], tip: track(mt, [[0.08, 0.36], [0.34, 0.5]]), bowl: track(mt, [[0.2, 0], [0.5, 0.42]]), pour: 0, load: track(mt, [[0.4, 1], [1.2, 0.55]]), grip: 1,
    }; },
    /* the shutter comes down in the middle of her goodbye. she has done it to thousands */
    dying: (mt, t) => { const k = smooth(2.6, 4.4, mt), wave = smooth(0.3, 0.5, mt); return {
      x: 0, y: track(mt, [[0.1, -8], [0.4, 0], [0.66, 0], [0.72, 46, true], [0.86, 36]]), turn: track(mt, [[0.08, 0.05], [0.4, -0.06], [0.66, -0.06], [0.72, 0.09, true]]), size: 0.98, top: [0.1 + 0.3 * wave, 0.06 + 0.3 * wave], ang: [-0.36, -0.36], pupil: 0.2, brow: [26, 28], chew: 0, mouth: { w: 26, l: 14, r: 14, top: 0, open: 6 + 3 * Math.sin(t * 6) }, specs: track(mt, [[0.12, -0.2], [0.26, 0.8, true]]), net: [0, track(mt, [[0.1, 0], [0.9, -120]]), 0.4 * smooth(0.1, 0.9, mt)],
      fist: [168, lerp(-60, -128, wave)], tip: 1.5, pour: 0, let: mt > 0.12 ? 1 : 0, load: 0, reach: 0.02, sweat: 0.5, sink: 290 * k * k, pops: 0.6, grip: 0, shutter: track(mt, [[0.5, 0], [0.68, 0.42], [2.7, 0.42], [2.86, 1, true]]),
    }; },
  };
  /* ROUND TWO. Nobody has ever asked what is in the meatloaf. There is one face, and it is this one: her hairnet is on it, her glasses, and it knows how to hold a ladle.
       x y lean the meatloaf, gape its jaw, lid [l, r], pupil, wide, lead where it looks, sly 0..1 it looks at what is in the ladle
       fist where the ladle hand is, tip its angle (0 straight up, + to the right), bowl its tilt, load how much is in it, spit 0..1 how hard that comes out, let 1 the hand has let go, bead cold sweat */
  const BEAST = {
    idle: { x: 0, y: 0, lean: 0, gape: 9, lid: [0.3, 0.3], pupil: 0.2, wide: 0, lead: [0, 0, 0], sly: 0, cross: 0, fist: [204, -62], tip: 0.1, bowl: 0, load: 1, spit: 0, let: 0, bead: 0, page: 0 },
    /* it has cooked this itself. it is this itself */
    smug: (mt, t) => ({ lean: -0.05, x: -6, gape: 20, lid: [0.56, 0.5], sly: smooth(0.3, 0.7, Math.sin(t * 1.1)), fist: [204, -70 + Math.abs(Math.cos(t * 3.1)) * -9], tip: 0.08 + Math.sin(t * 3.1) * 0.13, load: 1.3 }),
    /* a little more salt, perhaps. or a little more of somebody */
    think: (mt, t) => ({ lean: 0.09, x: 4, gape: 3, lid: [0.12, 0.42], sly: 1, fist: [198, -64 + Math.sin(t * 2.2) * 3], tip: -0.1, load: 1.2 }),
    rattled: (mt, t) => ({ x: -8, y: -10, lean: -0.05, gape: 34, lid: [-0.05, -0.05], pupil: 0.12, wide: 0.7, fist: [208 + Math.sin(t * 29) * 3, -86], tip: 0.3 + Math.sin(t * 31) * 0.03, load: 0.5 }),
    /* everything that was in the ladle is on the wall */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.5, 1.2, mt) * 0.5; return { x: -12 * b, lean: -0.14 * b, gape: 24, lid: [0.92, 0.1], pupil: 0.13, wide: 0.5, fist: [214 + 6 * b * k, -52], tip: 0.1 + 0.5 * b * k, bowl: 0.5 * b * k, load: 0, spit: b }; },
    /* thirty years in this kitchen, and all of them as lunch */
    dread: (mt, t) => ({ x: -8 + Math.sin(t * 33) * 1.4, y: 6, gape: 10, lid: [-0.05, -0.05], pupil: 0.14, wide: 0.8, fist: [190 + Math.sin(t * 35) * 2, -46], tip: -0.24, load: 0.4, bead: 1, page: 1 }),
    windup: (mt, t) => { const k = smooth(0, 0.75, mt), j = Stage.calm ? 0 : k; return { x: -10, y: 4, lean: -0.05, gape: 13 + 7 * k, lid: [0.46, 0.5], pupil: 0.16, fist: [212 + Math.sin(t * 39) * 1.7 * j, -72 - 14 * k + Math.sin(t * 43) * 1.7 * j], tip: 0.12 + 0.16 * k, load: 1 + 0.9 * k, page: 1 }; },
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.17, -26], [0.27, 26, 1], [0.75, 20], [1.2, 0]]), y: track(mt, [[0, 4], [0.17, -10], [0.27, 26, 1], [0.75, 22], [1.2, 0]]), lean: track(mt, [[0, -0.05], [0.17, -0.12], [0.27, 0.1, 1], [0.75, 0.08], [1.2, 0]]), gape: track(mt, [[0, 20], [0.17, 30], [0.25, 62, 1], [0.7, 54], [0.82, 9, 1], [1.2, 9]]), lid: [-0.02, -0.02], pupil: 0.14, wide: 0.6,
      fist: track(mt, [[0, [212, -86]], [0.17, [218, -112]], [0.26, [220, -30], 1], [0.72, [218, -36]], [1.15, [204, -62]]]), tip: track(mt, [[0, 0.28], [0.17, 0.42], [0.26, -0.36, 1], [0.72, -0.3], [1.15, 0.1]]), bowl: track(mt, [[0.17, 0], [0.26, -0.5, 1], [0.72, -0.4], [1.15, 0]]), load: track(mt, [[0, 1.9], [0.24, 1.9], [0.27, 0.2, 1], [0.8, 0.2], [1.2, 1]]), page: 1,
    }),
    roar: (mt, t) => ({ y: -10, x: Math.sin(t * 43) * 2, gape: 84 + Math.sin(t * 24) * 6, lid: [-0.05, -0.05], pupil: 0.12, wide: 0.7, fist: [212 + Math.sin(t * 14) * 6, -98 + Math.sin(t * 19) * 5], tip: 0.16 + Math.sin(t * 14 - 0.6) * 0.14, load: 1.4 }),
    /* it comes off in slices, and what it was wearing stays on the counter */
    dying: (mt, t) => { const k = smooth(0.3, 1.3, mt); return { gape: 20, lid: [0.3 + 0.6 * k, 0.3 + 0.6 * k], fist: [206, -62 + 300 * k * k], tip: 0.1 + 0.5 * k, load: 0.6 * (1 - k), let: 0 }; },
    crossed: (mt) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]); return { x: 22 * j, y: 10 * j, lean: 0.09 * j, gape: 5, lid: [0.02, 0.02], pupil: 0.17, wide: 0.35, cross: smooth(0.05, 0.16, mt), fist: [208 + 8 * j, -58], tip: 0.1 + 0.2 * j, load: 0.7 }; },
  };
  const BEAST_SPEED = { hurt: 0.05, dread: 0.2, attack: 0.06, rattled: 0.16, windup: 0.4, roar: 0.16, smug: 0.5, think: 0.5, dying: 0.12, crossed: 0.04 };
  /* s.load: there is a thing on the page and it is not lunch. a glance, then she stops chewing and serving, then she holds on to the ladle with all she has */
  const steps = (n, t) => { const a = smooth(0.08, 0.3, n), b = smooth(0.36, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1; return [Math.max(a * smooth(0.3, 0.35, u) * (1 - smooth(0.6 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.92), b, c]; };
  function uneasy(p, n, t) {
    if (n < 0.02) return p; const [peek, b, c] = steps(n, t), m = p.mouth, w = Math.max(b * 0.7, c), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, -26, c), y: p.y + 8 * c - 4 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.05 * c), top: [lerp(p.top[0], 0.02, w), lerp(p.top[1], 0.02, w)], ang: [lerp(p.ang[0], -0.14, b), lerp(p.ang[1], -0.14, b)], bot: [p.bot[0] * (1 - b), p.bot[1] * (1 - b)], pupil: p.pupil * (1 - 0.35 * w), wide: Math.max(p.wide, 0.6 * c), brow: [lerp(p.brow[0], 20, b), lerp(p.brow[1], 24, b)], lead: F.mix(p.lead, [-0.1, 0.95, 1], peek), chew: p.chew * (1 - b), pour: p.pour * (1 - b), sweat: Math.max(p.sweat, b * 0.5 + 0.5 * c), jowl: p.jowl + 0.3 * c, grip: Math.max(p.grip, c), specs: p.specs * (1 - b),
      mouth: { ...m, w: lerp(m.w, 40 - 8 * c, b), l: lerp(m.l, 6 + 6 * c, b), r: lerp(m.r, 4 + 8 * c, b), top: lerp(m.top, 0, b), open: lerp(m.open, 13, b), grit: Math.max(m.grit, b) }, fist: F.mix(p.fist, [84 + j, -58], c), tip: lerp(p.tip, 0.5 + j * 0.01, c), reach: lerp(p.reach, 0.72, c), bowl: p.bowl * (1 - b), load: lerp(p.load, 0.8, c) };
  }
  /* the same for what comes after her: it stops grinning, and in the end the ladle is in between */
  function shy(p, n, t) {
    if (n < 0.02) return p; const [peek, b, c] = steps(n, t), j = Stage.calm ? 0 : c * Math.sin(t * 33) * 1.6;
    return { ...p, x: p.x - 14 * c, y: p.y + 6 * c, lean: lerp(p.lean, -0.06, c), gape: lerp(p.gape, 12, b), sly: p.sly * (1 - Math.max(b, peek)), lead: F.mix(p.lead, [0.2, 1, 1], peek), lid: [lerp(p.lid[0], 0, b), lerp(p.lid[1], 0, b)], pupil: p.pupil * (1 - 0.3 * b), wide: Math.max(p.wide, 0.6 * c), bead: Math.max(p.bead, b), page: b > 0.5 ? 1 : p.page, fist: F.mix(p.fist, [190 + j, -50], c), tip: lerp(p.tip, -0.24, c), load: lerp(p.load, 0.5, c) };
  }
  const LADY_SPEED = { crossed: 0.04,  hurt: 0.05, dread: 0.1, attack: 0.07, rattled: 0.16, windup: 0.6, roar: 0.2, smug: 0.5, think: 0.5, dying: 0.08 };
  const SKIN = { fill: C.pale, ink: C.ink, nail: C.hot, gloss: C.pale }, MEAT = { fill: C.hot, ink: C.ink, nail: C.accent, gloss: C.pale };

  function buildLady() {
    seed(95000); const nerve = late(7, 1), calm = (s) => (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0), lady = steady(LADY, LADY_SPEED), beast = steady(BEAST, BEAST_SPEED);
    Q = { pose: (s, t) => uneasy(lady(s, t), nerve(t, calm(s)), t), beast: (s, t) => shy(beast(s, t), nerve(t, calm(s)), t), look: F.gaze(300), sprites: [], px: late(21, 0.42), py: late(24, 0.46), pr: late(17, 0.34), lx: late(13, 0.22), ly: late(16, 0.22), spout: [60, -118] }; const E = { rough: 0.9, step: 7 }, bake = (draw, box, o) => { const s = F.sprite(draw, box, o); Q.sprites.push(s); return s; };
    Q.body = form('-520,80! -510,-30 -430,-104 -330,-156 -230,-182 -130,-196! 140,-196! 240,-184 336,-156 440,-104 516,-30 530,80!', { w: [4, 9], rough: 1.4, step: 8 });
    Q.bodySh = all(['-110,-210! -150,-120 -146,-60 -170,80! 190,80! 176,-60 172,-120 130,-210!', '250,-190! 290,-120 270,-60 290,80! 540,80! 530,-60 440,-130!', '-440,-120! -390,-90 -420,-40 -406,80! -330,80! -346,-40 -316,-100 -340,-160!'], blot, E);
    Q.shadow = blot('-190,240! -186,120 -150,60 -120,20! -138,-30 -128,-66! -60,-78 0,-72 36,-58! 62,-36 66,4 72,30! 120,58 200,90 260,240!', { rough: 1.6, step: 8 });
    Q.tag = bake((g) => { form('-47,-20! 47,-20! 47,20! -47,20!', { w: [2, 4.4], rough: 0.4 }).draw(g, C.pale, C.ink); g.fillStyle = C.hot; g.fillRect(-46, -19, 92, 9); hand(g, 'TRAINEE', 0, 6, 19, 0, C.ink, 'Thick'); }, [-54, -26, 54, 28], { still: true, zoom: 1.2 });
    Q.bodyFe = [['-94,-206 -137,-120 -134,-60 -158,70', 3.0], ['123,-206 163,-120 168,-60 180,70', 0.1], ['260,-190 298,-120 279,-60 298,70', 3.1], ['-430,-120 -381,-90 -410,-40 -397,70', 3.1]].map(([q, a]) => feather(q, { n: 30, len: [14, 60], w: 11, dir: a, flat: 1 })); Q.bodyRim = brush('-510,-34,1 -430,-106,5 -330,-158,8 -232,-184,9 -140,-195,2', { rough: 1 });      // the fire is behind her, on that side
    Q.collar = form('-150,92! -190,124 -186,164 -128,196 -44,206 -10,202! 0,172! 12,202! 48,206 128,195 188,164 192,122 150,92!', { w: [2.6, 7], shade: 1.4, rough: 0.8, step: 6 });
    // a face that slid down and stayed there
    Q.head = form('-80,-74 -96,-30 -104,8 -136,42 -158,88 -142,132 -92,156 0,162 94,156 146,130 162,86 138,40 108,6 98,-32 82,-74 0,-104', { w: [2.6, 7], rough: 0.9, step: 6 });
    Q.dark = blot('52,-110! 80,-50 82,20! 120,60 120,108 84,142 30,176! 200,176! 200,-120!', E);
    Q.darkFe = [feather('60,-112 76,-84 88,-52', { n: 14, len: [10, 26], w: 7, dir: 2.98, flat: 1 }), feather('112,44 129,62 127,110 92,146 40,178', { n: 40, len: [16, 44], w: 9, dir: 2.98, flat: 1 })];      // not beside her eye: it needs the quiet
    Q.folds = all(['-40,58,1 -66,80,7 -72,112,4 -62,134,.8', '42,58,1 68,78,7 74,110,4 64,132,.8', '-30,140,.6 0,146,4.6 32,139,.6'], brush, { rough: 0.6 });
    Q.hair = form('-98,-24! -124,-38 -132,-68 -114,-102 -78,-128 -30,-142 32,-142 80,-128 116,-102 134,-68 126,-38 100,-24! 88,-54 44,-70 0,-68 -44,-70 -86,-54', { w: [3, 7], rough: 0.9, step: 6 }); Q.hairSh = blot('62,-150! 84,-98 92,-20! 150,-20! 150,-150!', E);
    Q.sprites.push(Q.curler = roll(C.hot, C.ink));
    Q.net = netting('-104,-22! -134,-36 -144,-68 -124,-108 -82,-138 -30,-154 32,-154 84,-138 126,-108 146,-68 136,-36 106,-22! 92,-52 46,-67 0,-65 -46,-67 -90,-52', 42);
    Q.specs = bake((g) => {
      for (const d of [-1, 1]) { g.save(); g.scale(d, 1); const o = '14,-10 34,-22 66,-27! 98,-40! 92,-12 82,14 56,25 28,21 14,6', i = '22,-7 36,-15 64,-19 83,-24! 80,-8 73,8 54,17 32,14 22,4'; g.beginPath(); for (const [s, r] of [[o, 0], [i, 1]]) { const q = BT.Ink.sample(BT.Ink.pts(s), true, 4); if (r) q.reverse(); q.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); } g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill('evenodd'); dot(g, 86, -29, 3.4, 3.4, C.pale); g.restore(); }
      brush('-16,-4,8 0,-11,9 16,-4,8', { rough: 0.3 }).fill(g, C.ink); brush('-16,-4,3.4 0,-11,4 16,-4,3.4', { rough: 0.2 }).fill(g, C.accent);
    }, [-110, -52, 110, 36], { still: true, zoom: 1.1 });
    Q.nose = form('-15,14 -36,42 -35,66 -16,75 0,81 18,75 36,66 38,42 18,14 0,8', { w: [2.4, 6], shade: 0.7, rough: 0.6 }); Q.noseSh = blot('12,0! 25,30 25,56 4,92! 60,92! 50,0!', E);
    Q.paw = form('34,-62 66,-56 90,-24 94,18 78,52 50,66 36,60! 46,46 36,36! 48,24 38,10! 48,-2 38,-18! 48,-28 36,-44!', { w: [2.6, 7], rough: 0.5, shade: 1.1 });
    // the tool of her trade. local space: the end of the handle at 0,0, the bowl 214 units up
    Q.shaft = bake((g) => { brush('0,92,19 0,-212,14.6', { rough: 0.5 }).fill(g, C.ink); brush('0,88,10 0,-211,7.2', { rough: 0.4 }).fill(g, C.pale); }, [-14, -222, 14, 104]);        // long enough to look out under her fist, and up to the middle of the bowl: when she tips it over it does not come off its handle
    Q.bowl = bake((g) => { form('-60,0! -56,28 -34,50 0,57 34,50 56,28 60,0!', { w: [4, 9], rough: 0.6 }).draw(g, C.pale, C.ink); blot('14,0! 60,-1! 57,28 34,50 -4,57 22,34').fill(g, C.deep); }, [-74, -10, 74, 72]);
    Q.lip = bake((g) => { form('-61,0 -40,-9 0,-12 40,-9 61,0 40,9 0,12 -40,9', { w: [2.4, 4.4], rough: 0.4 }).draw(g, C.deep, C.ink); }, [-70, -20, 70, 22]);
    // MEATLOAF
    Q.loaf = form('-168,360! -176,60 -172,-50 -146,-112 -80,-138 0,-144 84,-136 146,-110 174,-46 178,60 174,360!', { w: [4, 10], rough: 2.2, step: 7 });
    Q.loafSh = blot('60,-150! 104,-40 112,80 84,360! 220,360! 220,-150!', E);
    Q.loafFe = feather('74,-146 114,-40 122,80 96,350', { n: 50, len: [16, 64], w: 12, dir: 3.0, flat: 1 });
    Q.burnt = all(['-190,-120! -156,-60 -150,60 -160,360! -200,360!', '-128,-10! -118,-50 -86,-66 -40,-62 -8,-44 2,-14! 20,-52 50,-62 82,-48 96,-16! 88,16 54,26 26,14 4,-4! -4,28 -36,52 -80,50 -114,28!'], blot, { rough: 1.8, step: 6 });
    Q.glaze = form('-174,-30 -156,-104 -84,-142 0,-150 86,-140 152,-106 172,-34 162,-6 150,-36! 134,-58 118,-20 104,20 90,-20 82,-60! 52,-76 34,-52 20,-74! -14,-84 -34,-40 -48,6 -64,-38 -74,-74! -104,-76 -124,-48 -136,-4 -152,-26', { w: [2.6, 6], shade: 1.3, rough: 0.9, step: 6 });
    Q.loafNet = netting('-168,-26! -182,-60 -152,-122 -84,-152 0,-160 88,-150 154,-120 184,-62 172,-24! 150,-70 90,-104 0,-112 -88,-106 -146,-74', 42);
    // what does not bend is painted once, and then it is a picture. Her hand on the page is one while it rests
    const still = { still: true }; Q.bulk = bake((g) => { Q.body.draw(g, C.deep, C.ink); Q.body.within(g, () => { Q.bodySh.fill(g, C.ink); for (const f of Q.bodyFe) f.fill(g, C.ink); g.translate(0, 7); Q.bodyRim.fill(g, C.accent); }); }, [-532, -210, 542, 94], still); Q.ruff = bake((g) => Q.collar.draw(g, C.pale, C.ink), [-202, 82, 206, 220], still);
    Q.perm = bake((g) => { Q.hair.draw(g, C.accent, C.ink); Q.hair.within(g, () => Q.hairSh.fill(g, C.ink)); }, [-144, -154, 148, -12], still); Q.nets = [bake((g) => Q.net.draw(g, C.ink, C.ink), [-158, -166, 160, -10], still), bake((g) => Q.loafNet.draw(g, C.ink, C.pale), [-198, -172, 200, -10], still)];
    Q.beak = bake((g) => { Q.nose.draw(g, C.pale, C.ink); Q.nose.within(g, () => Q.noseSh.fill(g, C.ink)); dot(g, -14, 68, 6, 3.6, C.ink, 0.2); }, [-46, -2, 50, 92], still); Q.rest = hold(Q.sprites);
  }
  /* a hairnet in one piece: the outline, a few strong threads, gap apart, and a tired elastic with round ends. low: where the threads stop, before the corners get too narrow for them */
  function netting(str, gap, low = 80) {
    const f = form(str, { w: [2.4, 4], step: 6 }), q = BT.Ink.pts(str), i0 = q.findIndex((p, i) => i > 3 && p.c), edge = q.slice(i0).concat([q[0]]);
    return { f, draw(g, ink, elastic) {
      f.within(g, () => { g.beginPath(); g.rect(-300, -300, 600, 300 + low); g.clip(); g.lineWidth = 3.8; g.strokeStyle = ink; g.beginPath(); for (let i = Math.ceil(-250 / gap); i * gap <= 250; i++) { const x = i * gap; g.moveTo(x - 120, -170); g.quadraticCurveTo(x - 10, -90, x + 40, 0); g.moveTo(x + 120, -170); g.quadraticCurveTo(x + 10, -90, x - 40, 0); } g.stroke(); });
      line(g, q.slice(0, i0 + 1).map((p) => [p.x, p.y, 4.6]), ink); for (const [w, c] of [[13, ink], [5.4, elastic]]) { line(g, edge.map((p) => [p.x, p.y, w]), c); for (const p of [edge[0], q[0]]) dot(g, p.x, p.y, w / 2, w / 2, c); }
    } };
  }
  /* thin, painted on in 1974, and never happy */
  function lips(g, m, o = {}) {
    const W2 = m.w, cy = 2 * m.top - (m.l + m.r) / 2, low = m.top + m.open, path = () => { g.beginPath(); g.moveTo(-W2, m.l); g.bezierCurveTo(-W2 * 0.55, lerp(cy, m.l, 0.3), -W2 * 0.26, cy, 0, m.top + 3); g.bezierCurveTo(W2 * 0.26, cy, W2 * 0.55, lerp(cy, m.r, 0.3), W2, m.r); g.bezierCurveTo(W2 * 0.86, low * 1.3 + 3, -W2 * 0.86, low * 1.3 + 3, -W2, m.l); g.closePath(); };
    g.lineJoin = 'round'; path(); g.lineWidth = 19; g.strokeStyle = C.ink; g.stroke(); path(); g.lineWidth = 10.5; g.strokeStyle = C.hot; g.stroke(); path(); g.fillStyle = C.ink; g.fill();
    if (m.open > 9) {
      g.save(); path(); g.clip(); if (m.open > 34) dot(g, 4, low + 4, W2 * 0.5, m.open * 0.3, C.hot);
      const n = 6, b = W2 * 1.7 / n, h = m.grit > 0.5 ? m.open * 0.9 : Math.min(15, m.open * 0.46); for (let i = 0; i < n; i++) { const x = -W2 * 0.85 + b * i, k = (x + b / 2) / W2, y = m.top + (k < 0 ? m.l : m.r) * k * k - 2; g.fillStyle = i === 1 ? C.accent : C.pale; g.fillRect(x + 1.5, y - 2, b - 3, h + 4 + (i % 2) * 2); if (i === 3) shapeOf(g, [[x + 1, y + h * 0.5], [x + b * 0.4, y + h * 0.3], [x + b - 1, y + h * 0.42], [x + b * 0.75, y + h * 0.7], [x + b * 0.3, y + h * 0.82]], C.deep); if (i === 4) { g.fillStyle = C.hot; g.fillRect(x + 4, y + 3, b * 0.45, 3.6); } }      // that is spinach, and that is lipstick
      if (m.grit > 0.5) line(g, [[-W2, m.top + m.open * 0.55, 2], [0, m.top + m.open * 0.5, 3], [W2, m.top + m.open * 0.55, 2]], C.ink); g.restore();
    }
    for (const [d, y] of [[-1, m.l], [1, m.r]]) line(g, [[d * (W2 + 9), y - 9, 0.8], [d * (W2 + 14), y + 1, 4], [d * (W2 + 9), y + 13, 0.8]], C.ink);
  }
  /* one serving takes her five and a half seconds: she lifts it, thinks better of you, and tips */
  function serving(t) {
    const k = ((t % 5.6) + 5.6) % 5.6, tip = track(k, [[0, 0], [1.5, 0.12], [2.5, -1.45], [3.4, -1.5], [4.4, 0]]), u = (k - 2.3) / 1.2;
    return { tip, load: track(k, [[0, 1], [2.3, 1], [3.1, 0.12], [4.3, 0.12], [5.3, 1]]), hang: u > 0 && u < 1 ? u : 0, fall: clamp((k - 3.1) / 0.26), splat: clamp((k - 3.36) / 1.7), live: k > 3.1 };
  }
  /* the unsettling idle. she stops chewing, the shutters go all the way up, and she smiles */
  const notice = (t, s) => (s.mood === 'idle' && !s.calm ? F.beat(t, 9.4, 3.6, 0.3, 0.12, 1.4) : 0);
  /* where the ladle is this frame, for the drawing and for whatever falls out of it */
  function ladle(t, p) {
    const s = p.pour > 0.02 ? serving(t) : null; return seen({ s, x: p.fist[0] + tight() * smooth(90, 170, p.fist[0]), y: p.fist[1] + Math.sin(t * 0.9) * -2, a: p.tip + (s ? Math.sin(t * 0.7) * 0.03 : 0), len: 214 * p.reach, bx: 0, by: 0, tilt: p.bowl + (s ? s.tip * p.pour : 0), load: p.load * (s ? lerp(1, s.load, clamp(p.pour)) : 1) });
  }
  /* What is waved about is lunch, and lunch is to be seen: a full bowl stays in the window, whatever shape that has. First the hand gives way, then the ladle stands up straighter */
  function seen(l) {
    const w = smooth(1.1, 0.8, Math.abs(l.a)) * smooth(60, 120, l.len);
    if (w) { const over = F.within(l.x + Math.sin(l.a) * l.len, 58); if (over) { l.x -= Math.min(24, over * 0.5) * w; l.a = lerp(l.a, Math.min(l.a, Math.asin(clamp((Stage.view.r - 63 - l.x) / l.len, -0.3, 1))), w); } l.y += F.below(l.y - Math.cos(l.a) * l.len, 58 * Math.sqrt(l.load)) * w; }
    l.bx = l.x + Math.sin(l.a) * l.len; l.by = l.y - Math.cos(l.a) * l.len; return l;
  }
  /* what is for lunch: the same lump in the scoop and out of it. y: what it lies on, r how big, wide: it is on its way */
  const mash = (g, y, r, t, squash, wide) => glob(g, 0, y - r * 0.42, r, t, 3, wide ? LOOSE : GRAVY, squash, 0);
  function drawLadle(g, t, l, p) {
    if (p.lid > 0.5 || p.reach < 0.1) return;
    at(g, l.x, l.y, l.a, 1, () => { g.save(); g.translate(0, 214 - l.len); g.beginPath(); g.rect(-20, -216, 40, 256 - 214 + l.len + 66); g.clip(); Q.shaft.draw(g); g.restore(); });
    const down = Math.abs(l.a) > 1.57, r = 44 * Math.sqrt(Math.max(0, l.load)); at(g, l.bx, l.by, (down ? l.a + Math.PI : 0) + l.tilt, 0.94, () => { if (r > 4) mash(g, 0, r, t, 0.22 - (l.load - 1) * 0.14); else Q.lip.draw(g); Q.bowl.draw(g); });
  }
  /* four sausages round a handle, and the little one out, because she was raised properly. We see the back of that hand and the nails, so the thumb is on the far side, along the handle: it is drawn first, and its nail looks away from us. The lid hides all of it */
  const mittThumb = (g, l, skin) => at(g, l.x, l.y, l.a, 1, () => sausage(g, [[40, -34, 34], [16, -58, 33], [-1, -84, 28]], skin, { shade: 0.9 - l.a, nail: 0 }));
  function mitt(g, t, l, skin) {
    at(g, l.x, l.y, l.a, 1, () => {
      for (const i of [2, 1, 0]) { const y = 22 - i * 27; sausage(g, [[46, y + 5, 33], [6, y - 3, 36], [-27, y + 2, 31]], skin, { shade: 0.9 - l.a }); }
      sausage(g, [[44, 46, 29], [18, 52, 28], [-14 + Math.sin(t * 2) * 2, 66 + Math.sin(t * 2) * 3, 23]], skin, { shade: 0.9 - l.a });
      Q.paw.draw(g, skin.fill, C.ink);
    });
  }
  /* the lid of the big pot, held up like a shield (the pot has none meanwhile): she has it by the rim. x y the middle of the rim, a how far it leans */
  const SHIELD = { x: 34, y: 8, a: -0.08, k: 1.04, grip: 146 };
  function shield(g, t, x, y) { at(g, x + SHIELD.x, y + SHIELD.y, SHIELD.a + 0.012 * Math.sin(t * 37), SHIELD.k, () => W.shield.draw(g)); }
  /* out of her mouth, right into the dark, and gone. x y: her mouth, in the scene, k how hard, z how big she is, u seconds, dx dy how far it gets. From the third frame on there is a hand's breadth of air behind it */
  function spit(g, t, x, y, k, z, u, dx, dy) {
    const out = 1 - Math.pow(1 - clamp(u / 0.08), 3), on = Math.max(0, u - 0.3), d = (0.82 + 0.3 * k) * z; if (u > 1.1) return;
    at(g, x + (dx * out + 40 * Math.min(u, 0.3)) * d + 500 * on, y - dy * out * d - 170 * on + 900 * on * on, 0.2 + 7 * on, (0.45 + 0.55 * out) * (0.9 + 0.2 * k) * z, () => mash(g, 20, 48, t, 0.12, true));
  }
  /* 'open' until somebody is full. y0 is where it hangs, k 0..1 how far down it is */
  function shutterDown(g, k, t) {
    const v = Stage.view, y0 = -430, y1 = lerp(y0 + 60, 6, k), x = v.side ? 1300 : Math.max(380, v.r + 10, 10 - v.l); g.fillStyle = C.ink; g.fillRect(-x, y0, x * 2, y1 - y0 + 8);
    for (let y = y1 - 22, i = 0; y > y0; y -= 23, i++) { g.fillStyle = i ? C.deep : C.pale; g.fillRect(-x, y - 1, x * 2, i ? 17 : 21); g.fillStyle = C.pale; if (i) g.fillRect(-x, y, x * 2, 2.6); }
    g.fillStyle = C.ink; for (let i = 0; i < 5; i++) g.fillRect(-150 + i * 78 - 4, y1 - 14, 8, 6); at(g, 14, y1 - lerp(58, 108, clamp(k * 4 - 1.8)), 0.05 + 0.12 * Math.sin(t * 7) * (1 - k * 0.7), 1, () => { line(g, [[-60, -32, 3], [0, -62, 3.4], [60, -32, 3]], C.ink); shapeOf(g, [[-98, -36], [96, -40], [100, 36], [-95, 40]], C.ink); shapeOf(g, [[-92, -30], [90, -34], [93, 30], [-89, 34]], C.accent); hand(g, 'CLOSED', 1, 2, 40, 0, C.ink, 'Thick'); });
  }
  function rightArm(g, t, s, p) {
    const l = ladle(t, p), ey = -34, wob = Math.sin(t * 1.8) * 2 + p.jowl * Math.sin(t * 23) * 4;
    if (p.let <= 0.5 && p.lid <= 0.5) mittThumb(g, l, SKIN); drawLadle(g, t, l, p);
    const up = clamp(p.let * 2 - 1), rim = p.lid > 0.5 ? SHIELD.grip : 0;         // an open hand goes up on a raised arm, a fist comes in from the side, on the lid it has hold of the rim
    const skin = { w: [4, 10], shade: 1.4, ink: C.ink, blunt: 0.6, inside: (c, S, N) => F.combed(c, S, N, 0.16, C.ink, 5) }, elbow = [lerp(lerp(330, l.x + rim, 0.62), l.x + 62, up), lerp(lerp(ey, l.y, 0.7) - 2, l.y + 142, up) + wob * 0.6], wrist = [lerp(l.x + 50 + rim, l.x + 12, up), l.y + 8 + 58 * up];
    const root = s.wide || (Stage.view.side && s.mood === 'dying') ? [[1200, ey, 214], [500, ey, 214]] : [[500, ey, 214]];      // the last picture of a wide glass goes on past the end of an arm
    if (up > 0.6) { tube(g, [...root, [330, ey - 22 + wob + 40 * up, 190], [elbow[0] + 10, elbow[1], 150]], C.pale, skin); tube(g, [[elbow[0], elbow[1] + 20, 150], [lerp(elbow[0], wrist[0], 0.5), lerp(elbow[1], wrist[1], 0.5), 124], [wrist[0], wrist[1], 90]], C.pale, skin); }      // bent as far as this, one tube would tear open at the elbow
    else tube(g, [...root, [330, ey - 22 + wob + 40 * up, 190], [elbow[0], elbow[1], 142], [wrist[0], wrist[1], 96]], C.pale, skin);
    if (p.let > 0.5) at(g, l.x, l.y + 24, 0.02, 1.22, () => { F.hand(g, { curl: [0.06, 0, 0.02, 0.1], spread: 1.15, thumb: -1.1, tuck: 0.1, lean: 0 }, SKIN, { long: 0.82, slim: 1.42, shade: false }); }); else if (p.lid > 0.5) { l.x += tight() * 0.8; shield(g, t, l.x, l.y); mitt(g, t, { x: l.x + rim, y: l.y + 2, a: 0.1 }, SKIN); } else mitt(g, t, l, SKIN);
    return l;
  }

  function boss(g, t, s) {
    const e = risen(t, s), b = e > 0.02 ? Q.beast(s, t) : null, p = Q.pose(s, t), jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, breath = Math.sin(t * 0.95), see = notice(t, s);
    const wide = Stage.view.side ? 1300 : 560; g.save(); g.beginPath(); g.rect(-wide, -620, wide * 2, 632); g.clip(); if (p.sink) g.translate(0, p.sink); if (blow) g.translate(noise1(t * 36, 6) * 11 * blow * jig, -5 * blow);       // all of this is behind the counter
    if (s.mood !== Q.was) { if (s.moodT > 0.2) { Q.lx.cut(); Q.ly.cut(); } Q.was = s.mood; } const dx = clamp(p.x - Q.lx(t, p.x), -26, 26) * jig, dy = clamp(p.y - Q.ly(t, p.y), -26, 26) * jig, turned = s.moodT > 0.02 && s.moodT < 0.1 && TURNS[s.mood] ? 1 : 0;
    const heave = breath * -3.2, under = track(e, [[0, 0], [0.09, -20], [0.13, -14], [0.32, 470]]);
    if (e > 0.28) loaf(g, t, s, b, clamp((e - 0.28) / 0.34)); if (e > 0.6) spoon(g, t, s, b, clamp((e - 0.6) / 0.4));
    if (under > 460) { g.restore(); if (p.shutter > 0.01) shutterDown(g, p.shutter, t); return; }      // from here on there is only what she has cooked
    // ---- the mountain
    {
      if (under) g.translate(0, under); at(g, 104 + p.x * 0.6 + Math.sin(t * 0.55) * 7, -218 + heave * 1.6 + p.y * 0.7, 0.05 + Math.sin(t * 0.55) * 0.012, 1.22 + p.mouth.open * 0.0012, () => Q.shadow.fill(g, C.ink)); shapeOf(g, [[-126, -262], [-50, -262], [-50, -120], [-140, -120]], C.ink);       // no daylight between her and the pot
      g.save(); g.translate(0, heave); Q.bulk.draw(g); g.restore();
      const room = tight() < -8 ? 1 - smooth(1, 1.05, p.size) : 1; if (room > 0.03) at(g, -195 - tight() * 0.86, -150 + heave, -0.08, (0.86 + tight() * 0.0035) * room, () => Q.tag.draw(g));       // a word is there or it is not: when her cheek needs the place, it goes
    }
    // ---- the face at the top of it
    const chewing = p.chew * (1 - see), ch = t * 3.1, side = Math.sin(ch) * chewing, bite = Math.max(0, Math.sin(ch * 2)) * chewing;
    const size = 0.95 * p.size * (1 + see * 0.12 - blow * 0.04), hx = p.x, hy = -200 + p.y + heave * 0.8 + see * 16;
    g.save(); g.translate(hx, hy); g.rotate(p.turn * (1 - see) + Math.sin(t * 0.55) * 0.018); g.scale(size, size);
    const wob = (0.25 + p.jowl + blow * 1.4) * jig, drop = Math.max(0, p.mouth.open + s.talk * 12 - 10) * 0.7, flab = (x, y, o) => { const k = clamp((y - 6) / 110), w = Math.sin(t * 13 - y * 0.03 + (x > 0 ? 1.4 : 0)) * wob * 4.6 * k, c = Math.exp(-((y - 78) * (y - 78)) / 2600); o[0] = x * (1 - 0.15 * smooth(14, 96, y)) + (w + p.puff * 58 * c * clamp(Math.abs(x) / 60)) * Math.sign(x) + side * 13 * c + (x * side > 0 ? side * 9 * c : 0) - dx * 0.62 * k; o[1] = y - 9 * k - dy * 0.5 * k + drop * smooth(70, 150, y) + Math.sin(t * 0.95 - 0.7) * 2 * k + bite * 5 * k; };
    Q.ruff.draw(g);
    // hair, and what holds it
    const loose = p.pops; Q.perm.draw(g); at(g, p.net[0] - dx * 0.3, p.net[1] - dy * 0.35, p.net[2] - dx * 0.004, 1, () => Q.nets[0].draw(g));
    [[-66, -100, -0.5], [0, -122, 0.02], [68, -100, 0.52]].forEach(([x, y, r], i) => at(g, x * (1 + loose * 0.24) - dx * 0.35, y - dy * 0.4 - loose * (10 + 8 * Math.abs(Math.sin(t * 9 + i * 2))), r + loose * Math.sin(t * 8 + i) * 0.3, 0.92, () => Q.curler.draw(g)));
    if (p.steam > 0.3) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (t * 1.7 + i / 3) % 1; dot(g, d * (112 + u * 96), -6 - u * 34 + i * 4, 6 + u * 20 * (1 - u * 0.5) + 3, 5 + u * 17 * (1 - u * 0.5) + 3, C.ink); dot(g, d * (112 + u * 96), -6 - u * 34 + i * 4, 6 + u * 20 * (1 - u * 0.5), 5 + u * 17 * (1 - u * 0.5), C.pale); }
    Q.head.draw(g, C.pale, C.ink, flab); Q.head.within(g, () => { Q.dark.fill(g, C.ink, flab); for (const f of Q.darkFe) f.fill(g, C.ink, flab); }, flab); Q.folds.fill(g, C.ink, flab);
    // eyes
    const lk = Q.look(s, t, hx, hy), look = { x: lerp(lerp(lk.x, p.lead[0], p.lead[2]), 0, see), y: lerp(lerp(lk.y, p.lead[1], p.lead[2]), 0.3, see) }, shut = see > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(turned, F.blink(t, 5.2), blow > 0.45 && s.mood !== 'dying' ? 0.75 : 0), big = clamp(p.specs) * 0.22, paint = { lid: C.deep, white: C.pale, ink: C.ink, iris: C.hot, skin: C.pale, liner: 1.15, lashes: true };
    for (const [i, d] of [[0, -1], [1, 1]]) {
      shutter(g, d, { x: d * 47, y: 0, r: 30 * (1 + big), cross: p.cross, top: Math.max(lerp(p.top[i], -0.05, see), shut), ang: p.ang[i] * (1 - see), look, pupil: p.pupil * (1 - see * 0.35), bot: p.bot[i], wide: Math.max(p.wide, see * 0.5) }, paint);
      line(g, [[d * 20, 40, 0.8], [d * 48, 48, 4.4], [d * 84, 34, 0.8]], C.ink);
      const up = p.brow[i] + see * 16, an = -p.ang[i] * 26; if (p.specs > 0.3) line(g, [[d * 16, -44 - up * 0.7 - an, 1.4], [d * 44, -58 - up, 5.6], [d * 74, -50 - up * 0.9 + an * 0.4, 4], [d * 92, -34 - up * 0.6 + an * 0.6, 0.8]], C.ink);       // drawn on, both of them. Under the glasses, unless she has those on
    }
    Q.beak.draw(g);
    dot(g, -86, 82, 6, 6, C.ink);
    // mouth
    const m = { ...p.mouth }; m.open += s.talk * 15 * Math.abs(Math.sin(t * 9)) + bite * 5; m.l += side * 7; m.r -= side * 7; if (see) { m.l = lerp(m.l, -21, see); m.r = lerp(m.r, -24, see); m.w += 16 * see; m.top += 4 * see; m.open += 20 * see; m.grit = Math.max(m.grit, see); }
    g.save(); g.translate(side * 12, 112 + bite * 3); lips(g, m); g.restore();
    // her glasses: up in her hair, dark, until she wants to see what this is
    const sy = p.specs > 0 ? lerp(-60, 8, p.specs) : -60 + p.specs * 40;
    at(g, 0, sy, p.specs < 0 ? p.specs * 0.3 : 0.02, 0.98, () => { if (p.specs < 0.4) night(g); Q.specs.draw(g); });
    if (p.sweat > 0.15) for (let i = 0; i < 5; i++) { const u = (t * 1.2 + i * 0.2) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (104 + u * 46), -30 - i * 7 + u * u * 110, 8.4 * (1 - u * 0.55), d > 0 ? 1.1 : 2.04, C.pale, C.ink); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-47, 0, 31], [47, 0, 31]], mouth: [side * 12, 108 + m.top, Math.max(34, m.w)], chin: [0, 164 + drop], brow: [0, -78, 62], top: [0, -104, 92, 74], k: 1.25, own: MOULD });
    g.restore();
    rightArm(g, t, s, p);
    if (p.spit > 0.05 && s.mood === 'hurt') { const v = 116 * size; spit(g, t, hx - Math.sin(p.turn) * v, hy + Math.cos(p.turn) * v, p.spit, 1, s.moodT, 156, 128); }
    g.restore();
    if (p.shutter > 0.01) shutterDown(g, p.shutter, t);
  }
  /* what is behind her glasses while they are up in her hair */
  const night = (g) => { for (const d of [-1, 1]) { shapeOf(g, [[d * 20, -8], [d * 38, -18], [d * 86, -28], [d * 82, -4], [d * 72, 11], [d * 54, 21], [d * 30, 17]], C.ink); line(g, [[d * 54 - 14, 4, 0.8], [d * 54 - 4, -9, 5], [d * 54 + 14, -15, 0.8]], C.pale); } };
  /* a woman like that should have a jelly on her head */
  const MOULD = { horns: [{ on: 'top', s: ['=-.86,.36,1.1! -.9,-.02,1 -.7,-.12,1! -.66,-.42,1 -.46,-.5,1! -.3,-.76,1 0,-.8,1.1 .3,-.76,1 .46,-.5,1! .66,-.42,1 .7,-.12,1! .9,-.02,1 .86,.36,1.1! 0,.48,1.1 -.88,.35,1!', '-.44,-.46,.8 -.36,0,.9 -.4,.38,.7', '0,-.76,.8 .02,-.2,.9 0,.42,.7', '.44,-.46,.8 .38,0,.9 .42,.38,.7', '-1.24,.44,1 0,.62,1.3 1.24,.42,1'], drip: [[0, 0.5, 26], [4, 0.72, 34]] }] };

  /* its right arm, and the ladle. k 0..1 how far it has come up */
  function spoon(g, t, s, b, k) {
    if (s.mood !== Q.wore) { if (s.moodT > 0.2) for (const f of [Q.px, Q.py, Q.pr]) f.cut(); Q.wore = s.mood; }          // a still picture has no time to settle
    const near = tight(), limp = s.mood === 'idle' ? stare(t, s) : 0, x = Q.px(t, b.fist[0] + near * 1.2 + Math.sin(t * 0.9) * 3), y = Q.py(t, b.fist[1] + Math.sin(t * 1.3 + 0.8) * 3 + 12 * limp) + (1 - outBack(clamp(k))) * 420, a = Q.pr(t, b.tip + Math.sin(t * 0.7) * 0.02 + 0.3 * limp) + clamp(Q.px.v / 900, -0.4, 0.4), l = seen({ x, y, a, len: 186, bx: 0, by: 0, tilt: b.bowl, load: b.load });
    mittThumb(g, l, MEAT); drawLadle(g, t, l, { lid: 0, reach: 1 });
    tube(g, [...(s.wide || (Stage.view.side && s.mood === 'dying') ? [[1200, 90, 200]] : []), [500, 60, 200], [360 + near, y * 0.4 + 26, 176], [lerp(330 + near, x, 0.6), lerp(y * 0.4 + 22, y, 0.62) + 8, 136], [x + 50, y + 8, 100]], C.hot, { w: [4, 10], shade: 1.4, ink: C.ink, blunt: 0.6, inside: under });
    mitt(g, t, l, MEAT); if (b.spit > 0.05 && s.mood === 'hurt') spit(g, t, l.bx, l.by, b.spit, 0.8, s.moodT, 50, 60);
  }
  /* the dark side of an arm that turns a corner: always the same edge */
  const under = (g, S, N) => {                                        // all in one fill. Where it folds over itself a piece lies the other way round: that one is turned, or it would be a hole
    const n = S.length, at2 = (i, k) => [S[i][0] + N[i][0] * k * S[i][2], S[i][1] + N[i][1] * k * S[i][2]], side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), odd = []; g.fillStyle = C.ink; g.beginPath();
    const add = (q) => { q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
    for (let i = 0; i + 1 < n; i++) { const j = Math.min(n - 1, i + 2), q = [at2(i, -0.2), at2(j, -0.2), at2(j, -0.75), at2(i, -0.75)], u = side(q[0], q[1], q[2]), v = side(q[0], q[2], q[3]); if (u * v < 0) odd.push(q); else add(u + v < 0 ? q.reverse() : q); }
    g.fill(); for (const q of odd) { g.beginPath(); add(q); g.fill(); }
  };
  /* now and then it stops, leans in and looks at you. the ladle forgets itself */
  const stare = (t, s) => (s.mood === 'idle' && !s.calm ? F.beat(t, 8.9, 3.1, 0.2, 0.14, 2.2) : 0);

  /* ================================================================ THE MEATLOAF
     It has her hairnet on, and her glasses up in it. Local space: 0,0 between its eyes. k 0..1 how far it has got up, b its pose */
  function loaf(g, t, s, b, k) {
    const m = s.mood, mt = s.moodT, rise = outBack(clamp(k)), jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, breath = Math.sin(t * 1.3), end = m === 'dying' ? smooth(0.06, 1.5, mt) : 0, near = stare(t, s) * k;
    const gape = b.gape * (1 - near * 0.6) + s.talk * 5 + Math.max(0, breath) * 4, lean = b.lean + near * 0.05, x = -26 + b.x + near * 12 + noise1(t * 38, 9) * 12 * blow * jig, y = -194 + (1 - rise) * 430 + breath * 4 + b.y + near * 12;
    const flesh = (dx, dy, o) => { const u = clamp((dy + 150) / 380), w = Math.sin(t * 2.4 - dy * 0.016) * (5 + blow * 16) * (1 - u * 0.5); o[0] = dx * (1 + breath * 0.012 * u) + w; o[1] = dy + Math.sin(t * 2.4 + dx * 0.02) * 3 + (dy > 60 ? gape * 0.24 : 0); };
    const worn = () => {      // everything on it that was hers
      Q.nets[1].draw(g); for (const [cx, cy, r] of [[-92, -124, -0.5], [6, -144, 0], [100, -122, 0.5]]) at(g, cx, cy, r + Math.sin(t * 2 + cx) * 0.05, 0.9, () => Q.curler.draw(g)); at(g, 2, -88, -0.04, 1.16, () => { night(g); Q.specs.draw(g); });
    };
    const whole = () => {
      Q.loaf.draw(g, C.hot, C.ink, flesh); Q.loaf.within(g, () => { Q.loafSh.fill(g, C.ink, flesh); Q.loafFe.fill(g, C.ink, flesh); Q.burnt.fill(g, C.ink, flesh); }, flesh); Q.glaze.draw(g, C.accent, C.ink, flesh);
      line(g, [[-140, -92, 1], [-96, -124, 8], [-30, -134, 1]], C.pale); if (end <= 0) worn();
      const sly = b.sly * (1 - near), lk = lerp(lerp(lerp(clamp((s.look.x - x) / 260, -1, 1), b.lead[0], b.lead[2]), 0.95, sly), 0.1, near), ly = lerp(lerp(lerp(clamp((s.look.y - y) / 300, -1, 1), b.lead[1], b.lead[2]), 0.15, sly), 0.1, near), awake = near > 0.1 || m === 'crossed' || m === 'dread' ? 0 : 1, paint = { lid: C.hot, white: C.pale, ink: C.ink, iris: C.accent, skin: C.hot, liner: 1.3 }, blinkL = F.blink(t, 3.3), blinkR = F.blink(t, 4.7, 1);       // not at the same time. never at the same time
      const lid = (i, bl) => Math.max(m === 'hurt' || m === 'dying' || blow < 0.5 ? lerp(b.lid[i], -0.05, near) : 0.9, bl * awake), pu = b.pupil * (1 - near * 0.35), wide = Math.max(b.wide, near * 0.5), look = { x: lk, y: ly };
      shutter(g, -1, { x: -64, y: -8, r: 41, top: lid(0, blinkL), ang: 0.2 * (1 - b.cross), cross: b.cross, look, pupil: pu, wide, bot: 0 }, paint); shutter(g, 1, { x: 50, y: -20, r: 30, top: lid(1, blinkR), ang: 0.2 * (1 - b.cross), cross: b.cross, look: { x: lk * 0.8 + 0.2 * (1 - near), y: ly }, pupil: pu * 1.3, wide, bot: 0 }, paint);
      maw(g, t, -8, 62, 116, gape); if (b.bead > 0.1) for (const [i, bx, by] of [[0, -128, -46], [1, 96, -40]]) { const u = (t * 0.7 + i * 0.5) % 1; F.drop(g, bx + (i ? 1 : -1) * u * 8, by + u * u * 90, 13 * b.bead * Math.min(1, u * 6, (1 - u) * 6) * (1 - u * 0.4), Math.PI / 2, C.pale, C.ink); }
      if (BT.Doodles && k > 0.6) BT.Doodles.draw(g, t, { eyes: [[-64, -8, 42], [50, -20, 32]], mouth: [-8, 58, 74], chin: [0, 120 + gape], brow: [-4, -76, 62], top: [6, -112, 100, 60], k: 1.5 });
    };
    g.save(); g.translate(x, y); g.rotate(-0.05 + lean + Math.sin(t * 0.8) * 0.02);
    if (end <= 0) whole(); else for (let i = 0; i < 4; i++) { const u = smooth(0, 1, clamp(end * 2.2 - i * 0.34)), l = -200 + i * 100; if (u > 0.98) continue; if (u < 0.002) { g.save(); g.beginPath(); g.rect(l - 1, -220, 420, 480); g.clip(); whole(); g.restore(); break; } g.save(); g.translate(l + 100, 210); g.rotate(-u * u * 1.35); g.translate(-l - 100 - u * 40, -210 + u * u * 110); g.beginPath(); g.rect(l - 1, -220, 102, 480); g.clip(); whole(); g.restore(); }        // sliced
    if (end > 0) { const d = smooth(0.3, 0.62, end); g.translate(-4 * d, 208 * d * d); g.scale(lerp(1, 0.92, d), lerp(1, 0.62, d)); worn(); }
    g.restore();
  }
  /* onions for teeth */
  function maw(g, t, x, y, w, open) {
    const n = 7, top = (u) => y + Math.sin(u * 5 + 1) * 4 - (1 - u * u) * -10 - Math.abs(u) * 16, low = (u) => top(u) + open * (1 - u * u * 0.75) + 4; const path = (k) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; g.lineTo(x + u * (w + k), top(u) - k * (1 - Math.abs(u) * 0.5)); } for (let i = 14; i >= 0; i--) { const u = i / 7 - 1; g.lineTo(x + u * (w + k), low(u) + k * (1 - Math.abs(u) * 0.5)); } g.closePath(); };
    path(9); g.fillStyle = C.ink; g.fill(); if (open > 24) { g.save(); path(0); g.clip(); dot(g, x + 8, low(0) + 6, w * 0.52, open * 0.36, C.deep); g.restore(); }
    g.save(); path(0); g.clip(); g.fillStyle = C.pale; for (const [d, off, m] of [[1, 0.5, n], [-1, 1, n - 1]]) { if (d < 0 && open < 26) continue; for (let i = 0; i < m; i++) { if (i === (d > 0 ? 4 : 1)) continue; const u = (i + off) / n * 2 - 1, X = x + u * w, yy = d > 0 ? top(u) : low(u), h = d * (17 + 5 * F.hash(i * 5 + 2)) * Math.min(1, 0.45 + open / 40), b = w / n * 0.74; g.beginPath(); g.moveTo(X - b, yy - d * 24); g.lineTo(X + b, yy - d * 24); g.lineTo(X + b * 0.9, yy + h * 0.5); g.quadraticCurveTo(X + b * 0.7, yy + h, X, yy + h); g.quadraticCurveTo(X - b * 0.7, yy + h, X - b * 0.9, yy + h * 0.5); g.closePath(); g.fill(); } } g.restore();       // two of them are in somebody's sandwich
    for (let i = 0; i < 2; i++) { const u = (t * 0.5 + i * 0.5) % 1, X = x + (i ? 60 : -40); if (open > 12) { F.drop(g, X, low(0.4) + u * u * 90, 7 * Math.min(1, u * 6, (1 - u) * 6) * (1 - u * 0.4), Math.PI / 2, C.accent, C.ink); } }
  }

  function bossHand(g, t, s) {
    const p = Q.pose(s, t), e = risen(t, s), meat = e > 0.45, melts = meat && s.mood === 'dying' && Stage.view.side ? smooth(0.72, 1.2, s.moodT) : 0, off = melts ? 0 : s.mood === 'dying' ? (meat ? smooth(0.9, 1.5, s.moodT) : smooth(30, 240, p.sink)) : e >= 1 ? 0 : meat ? 1 - inCubic(clamp((e - 0.5) / 0.16)) : smooth(0.06, 0.26, e); g.save(); if (p.sink) g.translate(0, p.sink * 0.4); if (melts) g.translate(0, melts * melts * 230);        // the rest of it goes down behind the counter, so its paw does too, and does not rise without an arm
    pageHand(g, t, off ? { ...s, lift: Math.max(s.lift, off) } : s, p, meat); if (e > 0.02) { slam(g, clamp((e - 0.66) / 0.3)); g.restore(); return; }          // from here on it is its paw that lies there
    g.restore();
  }
  const HERS = (back = 0) => beside(104, -14, { half: 80, out: 52 - back, most: -152 - back, low: 8, room: 2.2 });      // back: its mouth is wider than hers, so its paw lies a little further out
  /* the desk noticed */
  function slam(g, k) { if (k <= 0 || k >= 1) return; let q = corner(74, 30); if (Stage.view.side) { q = HERS(10); q.x -= 26; q.y += 38; } for (let i = 0; i < 9; i++) { const a = -0.7 + i * 0.36, r = 76 + 90 * (1 - (1 - k) * (1 - k)), l = (26 + 22 * F.hash(i * 5)) * (1 - k); for (const [w, c] of [[6, C.ink], [0, C.accent]]) line(g, [[q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.7, 2 + w], [q.x + Math.cos(a) * (r + l), q.y + Math.sin(a) * (r + l) * 0.7, 9 * (1 - k) + w], [q.x + Math.cos(a) * (r + l * 1.9), q.y + Math.sin(a) * (r + l * 1.9) * 0.7, 0.6 + w * 0.6]], c); } }
  /* she holds your page down the way she holds everything down. in phase two it is not her hand */
  function pageHand(g, t, s, p, meat) {
    if (s.lift > 0.985) return; const up = smooth(0, 1, s.lift), q = HERS(meat ? 10 : 0), z = Stage.view.side ? 0.86 : 1, skin = meat ? MEAT : SKIN, tap = (i) => { const k = (t % 4.4) * 2.2 - i * 0.42; return p.grip < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }, breath = Math.sin(t * 0.95);
    g.save(); sleeveless(g, q.x - up * away(q.x) - 100 * z, 0); at(g, q.x - up * away(q.x), q.y - up * 250 - Math.sin(up * Math.PI) * 24 - breath, -0.5 * up, z, () => Q.rest.draw(g, up > 0 ? null : [p.grip, s.hurt, meat ? 1 : 0, tap(0), tap(1), tap(2), tap(3), s.wide ? 1 : 0], [s.wide ? -1400 : -560, -150, 130, 112], (g) => {
      const on = (y, w) => (s.wide ? [[-1300, y, w]] : []); tube(g, [...on(2, 178), [-430, 2, 178], [-280, -30, 170], [-156, -48, 118]], skin.fill, { w: [4, 10], shade: 1.4, ink: C.ink, inside: (c, S, N) => { F.combed(c, S, N, -0.03, C.ink, 7); } });
      if (!meat) { tube(g, [...on(-6, 196), [-430, -6, 196], [-330, -22, 188]], C.deep, { w: [4, 9], ink: C.ink, blunt: 0.2 }); tube(g, [[-344, -20, 200], [-318, -24, 196]], C.pale, { w: [4, 9], ink: C.ink, blunt: 0.2 }); }
      if (up < 0.3) for (let i = 0; i < 4; i++) dot(g, -76 + i * 43, 13, 25, 26 * (1 - up * 3), C.ink);
      Q.back = Q.back || form('-176,-108 -112,-116 -34,-104 42,-72 78,-36 74,-8 56,6 38,-4! 26,10 6,13 -8,-2! -20,11 -40,13 -52,-2! -62,9 -84,9 -98,-4! -122,4 -176,-4', { w: [3, 8], shade: 1, seed: 95900 }); Q.back.draw(g, skin.fill, C.ink);
      for (let i = 0; i < 4; i++) { const Y0 = [-38, -50, -52, -42], x = -78 + i * 41, l = [37, 48, 50, 42][i] + p.grip * 4 + s.hurt * 5, k = tap(i) * 13 + up * 12; sausage(g, [[x, Y0[i], 39], [x, 2 - k * 0.7, 43], [x + (i - 1.5) * 3, l - 14 - k * 1.3, 35]], skin, { root: 66 }); }
      if (!meat) for (let i = 0; i < 3; i++) { const x = -57.5 + i * 41; line(g, [[x - 2, -44 + Math.abs(i - 1) * 7, 0.8], [x - 0.5, -8, 6], [x + (i - 1) * 1.5, 18, 6]], C.ink); }
      if (meat) { Q.drool = Q.drool || form('-172,-112 -110,-120 -30,-108 44,-74 66,-46 50,-40! 30,-52 18,-20 6,-54! -22,-74 -40,-34 -54,-78! -84,-84 -100,-44 -116,-84! -140,-86 -172,-80', { w: [2.4, 6], seed: 95950 }); Q.drool.draw(g, C.accent, C.ink); }
    })); g.restore();
  }
  /* ================================================================ CLEAN PLATE  (page space)
     Telegraph: a plate on every square she means. What you write there is on the plate.
     Attack: a mouth comes for everything that is on one, one after the other. Not enough of it, and it bites the page. */
  const EAT = { dur: 1.34, first: 0.4, step: 0.12, gone: 1.0, bite: 0.86 };
  /* a clean plate: cream, one thin dark ring round the edge and one round the middle, a small shadow. hole: something lies on it that was drawn before it */
  function plate(g, x, y, r, tilt, hole) {
    if (r < 4) return; const c = (dx, dy, k) => { g.moveTo(dx + k, dy); g.ellipse(dx, dy, k, k * 0.97, 0, 0, TAU); g.closePath(); }, disc = (dx, dy, k, inner, color) => { g.fillStyle = color; g.beginPath(); c(dx, dy, k); if (inner) c(0, 0, inner); g.fill('evenodd'); }, e = Math.max(1.6, r * 0.05), in1 = r * 0.7;
    at(g, x, y, tilt, 1, () => { disc(r * 0.07, r * 0.11, r + e, hole ? in1 - e : 0, C.ink); disc(0, 0, r + e, hole ? in1 - e : 0, C.ink); disc(0, 0, r, hole ? in1 : 0, C.pale); g.fillStyle = C.ink; g.beginPath(); c(0, 0, in1 + e * 0.3); c(r * 0.012, r * 0.02, in1 - e * 0.75); g.fill('evenodd'); });
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1; a.cells.forEach((c, i) => { const b = (t * (near ? 1.3 : 0.6) + i * 0.33) % 1, hop = Stage.calm || b > 0.24 ? 0 : Math.sin(b / 0.24 * Math.PI), z = c.size; plate(g, c.x, c.y - hop * z * 0.03, z * 0.44, Math.sin(t * 30) * 0.05 * hop); });
  }
  /* a mouth: red lips, square teeth. open 0 shut .. 1 as wide as it goes; full: there is something in it, or you can look through */
  function jaws(g, x, y, r, open, full) {
    if (r < 3) return; at(g, x, y, 0, 1, () => {
      const h = r * (0.2 + 0.72 * open), lips = (k, e, back) => { const R = r * k + e, T = h * k + e, P = [[-R, 0], [-R * 0.86, -T, -r * 0.28 * k, -T], [0, -T * 0.82, r * 0.28 * k, -T], [R * 0.86, -T, R, 0], [R * 0.7, T, 0, T], [-R * 0.7, T, -R, 0]]; if (!back) { g.moveTo(...P[0]); for (const q of P.slice(1)) g.quadraticCurveTo(...q); } else { g.moveTo(-R, 0); g.quadraticCurveTo(-R * 0.7, T, 0, T); g.quadraticCurveTo(R * 0.7, T, R, 0); g.quadraticCurveTo(R * 0.86, -T, r * 0.28 * k, -T); g.quadraticCurveTo(0, -T * 0.82, -r * 0.28 * k, -T); g.quadraticCurveTo(-R * 0.86, -T, -R, 0); } g.closePath(); };
      g.fillStyle = C.ink; g.beginPath(); lips(1, r * 0.075); if (!full) lips(0.74, 0, true); g.fill();
      g.save(); g.beginPath(); lips(0.8, 0); g.clip(); const n = 6, b = r * 1.6 / n, th = Math.min(h * 0.74, r * 0.34); for (let i = 0; i < n; i++) { const X = -r * 0.8 + b * i, u = Math.abs((i + 0.5) / n - 0.5) * 2, d = h * 0.3 * u * u; for (const [Y, H2] of [[-h * 0.84 + d, th], [h * 0.84 - d - th * 0.86, th * 0.86]]) { g.fillStyle = C.ink; g.fillRect(X - 1, Y - r * 0.2, b + 2, H2 + r * 0.24); g.fillStyle = C.pale; g.fillRect(X + r * 0.022, Y - (Y < 0 ? r * 0.2 : 0), b - r * 0.044, H2 + r * 0.2); } } g.restore();
      g.fillStyle = C.hot; g.beginPath(); lips(1, 0); lips(0.8, 0, true); g.fill(); line(g, [[-r * 0.7, -h * 0.66, 0.8], [-r * 0.46, -h * 0.9, r * 0.05], [-r * 0.2, -h * 0.9, 0.8]], C.pale);
    });
  }
  const attack = {
    dur: EAT.dur, hit: (EAT.first + 0.05) / EAT.dur,
    draw(g, p, a) {
      const t = p * EAT.dur, calm = Stage.calm, H = Stage.view.pageH / 2, fed = a.cells.filter((c) => c.mark).length; let k = 0;
      a.cells.forEach((c, i) => {
        const z = c.size, u = t - EAT.first - (c.mark ? k++ : 0) * EAT.step, out = clamp((t - EAT.gone - i * 0.03) / 0.12), wait = u < 0 && !calm ? Math.sin(t * 50 + i) * 0.05 * clamp(t / 0.3) : 0; plate(g, c.x, c.y, z * 0.44 * (1 - out * out), wait, true); if (!c.mark || u < -0.09 || u > 0.56) return;
        const come = clamp((u + 0.09) / 0.07), open = u < 0 ? 1 : u < 0.05 ? 1 - u / 0.05 : u < 0.42 ? 0.2 * Math.abs(Math.sin((u - 0.05) * 17)) : 0, go = clamp((u - 0.44) / 0.12); jaws(g, c.x, c.y, z * 0.54 * lerp(0.4, 1, come) * (1 - go * go), open, u > 0.02);
        if (u > 0.04 && u < 0.16) for (const d of [-1, 1]) for (const q of [-1, 0, 1]) line(g, [[c.x + d * z * 0.62, c.y + q * z * 0.12, 0.6], [c.x + d * z * 0.72, c.y + q * z * 0.2, z * 0.06], [c.x + d * z * 0.84, c.y + q * z * 0.28, 0.6]], C.ink);
      });
      if (fed >= ((a.plan && a.plan.wants) || 1)) return;
      const b = t - EAT.bite; if (b < -0.2) return; const come = clamp((b + 0.2) / 0.16), go = clamp((b - 0.24) / 0.16), y = lerp(-H - 300, -H + 34, come * come) - go * go * 340, end = 1 - clamp((t - EAT.dur + 0.1) / 0.09);      // nobody has fed her
      if (b > 0.03) for (let i = 0; i < 6; i++) { const v = (i + 0.5) / 6, q = Math.sin(v * Math.PI); dot(g, -118 + i * 47, -H - 4 + 62 * q * end, 31 * end, 31 * end, C.ink); }
      if (go < 1) { if (b > 0.03 && b < 0.14 && !calm) for (let i = 0; i < 9; i++) { const w = 0.3 + i / 8 * 2.54, r = 196 + 260 * (b - 0.03); line(g, [[Math.cos(w) * r, -H + 20 + Math.sin(w) * r * 0.8, 0.8], [Math.cos(w) * (r + 26), -H + 20 + Math.sin(w) * (r + 26) * 0.8, 12], [Math.cos(w) * (r + 66), -H + 20 + Math.sin(w) * (r + 66) * 0.8, 0.8]], C.ink); } jaws(g, 0, y, 172, b < 0 ? 0.86 : Math.max(0, 0.86 * (1 - b / 0.045)), true); }
    },
  };

  /* ================================================================ */
  function build() {
    L = {}; buildRoom(); buildPatty(); buildKitchen(); buildLady();
    for (const k in L) if (k !== 'night' && k !== 'loud') L[k].paint();
    [...R.sprites, ...P.sprites, ...W.sprites, ...Q.sprites].forEach((s) => s.bake());
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...R.sprites, ...P.sprites, ...W.sprites, ...Q.sprites].forEach((s) => s.free());
    R = P = W = Q = L = null;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.lunch = { moods: ['crossed'], sleeve: true,
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss, bossHand,
    telegraph, attack, morphBeat,
  };
})(window.BT = window.BT || {});

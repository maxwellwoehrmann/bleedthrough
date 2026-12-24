/* BLEEDTHROUGH: Lunch. Patty across the tray, and the Lunch Lady, keeper of the ladle.

     TOOLS    slop, steam, sausages, a sporkful of anything
     ROOM     the serving hatch. somebody is already in there
     PATTY    poses, then parts, then draw
     KITCHEN  red tiles, one oven, and a pot that has been on since 1974
     LADY     poses, then parts, then draw. MEATLOAF: phase two, and nobody asked for it
     SPLAT    telegraph, attack and twist, in page space
   The echo: hairnet, curler, mole, spork (now a ladle), chewing, the plaster on one finger, eyelids like roller shutters,
   and the jello, which has been promoted.
   Everybody here is round, slow and heavy: a long wait, a tip, then all of it at once. Nothing has a corner except the tray. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, inCubic, rnd, noise1, seed, merge, form, blot, brush, feather, spatter } = BT.Ink;
  const F = BT.Figure, { at, dot, line, tube, track, lay, corner } = F, Stage = BT.Stage;

  const C = { ink: '#1a0f0c', deep: '#3f7f6b', hot: '#cc2a1a', accent: '#e8b21a', pale: '#f4ecd0' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const hand = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  let R = null, P = null, W = null, Q = null, L = null, colour = false;       // room, Patty, world, the queen of it, layers; colour: whose page it is

  /* ================================================================ TOOLS */
  /* a lump of something. wet edge, a cold side, one highlight, and peas. squash flattens it */
  function glob(g, x, y, r, t, sd, c, squash = 0, peas = 3) {
    if (r < 1.5) return; const n = 14, rx = r * (1 + squash * 0.5), ry = r * (1 - squash * 0.55), Q2 = [], q = (i) => Q2[(i + n) % n];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 + 0.11 * Math.sin(a * 3 + sd + t * 2.6) + 0.06 * Math.sin(a * 5 - t * 3.7 + sd * 2); Q2.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k, Math.cos(a), Math.sin(a)]); }
    const path = (k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = q(i), b = q(i + 1), mx = x + (a[0] + b[0]) / 2 + (a[2] + b[2]) / 2 * k, my = y + (a[1] + b[1]) / 2 + (a[3] + b[3]) / 2 * k; i ? g.quadraticCurveTo(x + a[0] + a[2] * k, y + a[1] + a[3] * k, mx, my) : g.moveTo(mx, my); } g.closePath(); };
    path(Math.max(2.4, r * 0.1)); g.fillStyle = c.ink; g.fill(); path(0); g.fillStyle = c.fill; g.fill();
    if (c.shade) { g.save(); g.clip(); g.fillStyle = c.shade; g.beginPath(); g.moveTo(x - rx * 1.3, y + ry * 0.5); g.quadraticCurveTo(x - rx * 0.3, y + ry * 0.1, x + rx * 0.1, y + ry * 0.42); g.quadraticCurveTo(x + rx * 0.5, y + ry * 0.5, x + rx * 0.66, y - ry * 1.1); g.lineTo(x + rx * 1.4, y - ry); g.lineTo(x + rx * 1.4, y + ry * 1.5); g.lineTo(x - rx * 1.4, y + ry * 1.5); g.fill(); g.restore(); }
    line(g, [[x - rx * 0.68, y - ry * 0.06, 0.6], [x - rx * 0.5, y - ry * 0.5, r * 0.15], [x - rx * 0.08, y - ry * 0.72, 0.8]], c.hi);
    for (let i = 0; i < peas; i++) { const a = sd * 1.7 + i * 2.2, d = 0.36 + 0.18 * F.hash(i * 7 + sd), z = r * 0.12, X = x + Math.cos(a) * rx * d, Y = y + Math.sin(a) * ry * d + ry * 0.1; dot(g, X, Y, z + 1.8, z + 1.8, c.ink); dot(g, X, Y, z, z, c.pea); }
  }
  const GRAVY = { fill: C.accent, shade: C.deep, ink: C.ink, hi: C.pale, pea: C.pale }, MASH = { fill: PAPER, shade: INK, ink: INK, hi: INK, pea: PAPER };
  /* one ribbon of steam climbing from x, y */
  function wisp(g, t, x, y, h, w, sd, color, ink, sway = 1) {
    const u = ((t * 0.16 + sd * 0.37) % 1 + 1) % 1, q = [], n = 6, env = Math.sin(u * Math.PI); if (env < 0.16) return;
    for (let i = 0; i <= n; i++) { const k = i / n; q.push([x + Math.sin(k * 5 - t * 1.5 + sd * 2) * (6 + 24 * k) * sway, y - h * (k * 0.75 + u * 0.4), w * Math.pow(Math.sin(Math.PI * clamp(k * 0.94 + 0.03)), 0.8) * env + 0.3]); }
    line(g, q.map((p) => [p[0], p[1], p[2] + (p[2] > 1.5 ? 6 : 0)]), ink); line(g, q, color);
  }
  /* a finger you could serve in a bun */
  function sausage(g, q, skin, o = {}) {
    tube(g, q, skin.fill, { w: o.w || [2.6, 7], shade: o.shade === undefined ? 0.9 : o.shade, blunt: 1.05, ink: skin.ink, round: o.round });
    const n = q.length, a = q[n - 2], b = q[n - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), w = b[2];
    if (o.crease !== 0) for (let i = 1; i < n - 1; i++) { const p = q[i], c = Math.cos(an), d = Math.sin(an); line(g, [[p[0] - d * p[2] * 0.36, p[1] + c * p[2] * 0.36, 0.8], [p[0] + c * 4, p[1] + d * 4, 3.4], [p[0] + d * p[2] * 0.36, p[1] - c * p[2] * 0.36, 0.8]], skin.ink); }
    if (o.nail !== 0) at(g, b[0] + Math.cos(an) * w * 0.12, b[1] + Math.sin(an) * w * 0.12, an - Math.PI / 2, 1, () => { dot(g, 0, 0, w * 0.34, w * 0.42, skin.ink); dot(g, 0, 0, w * 0.34 - 2, w * 0.42 - 2.4, skin.nail); if (skin.gloss) { dot(g, -w * 0.12, -w * 0.08, w * 0.05 + 0.8, w * 0.16, skin.gloss); if (o.chip) { g.fillStyle = skin.fill; g.beginPath(); g.moveTo(w * 0.04, w * 0.42 - 2); g.lineTo(w * 0.3, w * 0.06); g.lineTo(w * 0.3, w * 0.36); g.fill(); } } });
  }
  /* eyes with a roller shutter. d: -1 the left one, 1 the right. e: x y r, top 0 open .. 1 shut, ang + angry - worried, look, pupil share of r, wide: the white swells,
     bot 0..1 the cheek pushes up. c: {lid, white, ink, iris, skin (the cheek), liner weight, lashes} */
  function shutter(g, d, e, c) {
    const { x, y, r } = e, k = 1 + (e.wide || 0) * 0.16, rx = r * 1.18 * k, ry = r * k, top = clamp(e.top, -0.1, 1), h = y - ry + 2 * ry * top, a = (e.ang || 0) * r, fat = c.liner || 1;
    const rim = (u) => { const w = (1 - u) / 2, v = (1 + u) / 2; return w * w * (h + a) + 2 * w * v * (h + ry * 0.2) + v * v * (h - a); };      // height of the lid's edge, u -1 at the nose .. 1 outside
    if (!c.bare) dot(g, x, y, rx + 4, ry + 4, c.ink); g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip();
    const lidPath = (up) => { g.beginPath(); for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; g.lineTo(x + d * u * rx * 1.05, rim(u)); } g.lineTo(x + d * rx * 1.05, y + up * ry * 1.2); g.lineTo(x - d * rx * 1.05, y + up * ry * 1.2); g.closePath(); };
    if (top < 0.97) {
      g.save(); lidPath(1); g.clip(); g.fillStyle = c.white; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
      const p = Math.max(2.4, r * e.pupil), x9 = e.cross || 0, px = x + lerp(e.look.x * r * 0.6, -d * r * 0.62, x9), py = y + lerp(e.look.y * r * 0.56, r * 0.3, x9) + r * 0.05; if (c.iris) { dot(g, px, py, p * 1.7 + 2, p * 1.7 + 2, c.ink); dot(g, px, py, p * 1.7, p * 1.7, c.iris); } dot(g, px, py, p, p, c.ink); if (p > 4) dot(g, px - p * 0.34, py - p * 0.36, p * 0.28, p * 0.28, c.white); g.restore();
    }
    if (top > 0.02) { lidPath(-1); g.fillStyle = c.lid; g.fill(); }
    if (top > 0.3 && !c.bare) line(g, [[x - rx * 0.84, y - ry * 0.3, 0.6], [x, y - ry * 0.66, 2.6], [x + rx * 0.84, y - ry * 0.3, 0.6]], c.ink);
    if (e.bot > 0.02) { const b = y + ry * (1.05 - e.bot); g.fillStyle = c.skin; g.beginPath(); g.moveTo(x - rx * 1.1, b + 8); g.quadraticCurveTo(x, b - 12, x + rx * 1.1, b + 8); g.lineTo(x + rx, y + ry * 2); g.lineTo(x - rx, y + ry * 2); g.fill(); line(g, [[x - rx, b + 7, 1.6], [x, b - 2, 3.4], [x + rx, b + 7, 1.6]], c.ink); }
    g.restore();
    if (c.bare) {                                                      // a lid the color of the face: only its crease, and the edge underneath
      const arc = (a0, a1, w) => { const q = []; for (let i = 0; i <= 6; i++) { const b = lerp(a0, a1, i / 6); q.push([x + Math.cos(b) * (rx + 1), y + Math.sin(b) * (ry + 1), 0.8 + w * Math.sin(Math.PI * i / 6)]); } line(g, q, c.ink); };
      if (top < 0.9 && !(e.bot > 0.02)) arc(0.25, Math.PI - 0.25, 3); if (top < 0.15) arc(-0.2, -Math.PI + 0.2, 6); else arc(-0.75, -Math.PI + 0.75, 3.4);
    }
    const at0 = (u) => { const yy = rim(u), q = clamp((yy - y) / ry, -0.98, 0.98); return [x + d * u * rx * Math.max(0.32, Math.sqrt(1 - q * q)), yy]; }, i0 = at0(-1), m = at0(0), o = at0(1);
    if (top > 0.02) line(g, [[i0[0], i0[1], 2.6 * fat], [m[0], m[1], 5.4 * fat], [o[0], o[1], 7 * fat], [o[0] + d * 12 * fat, o[1] - 7 * fat, 0.9]], c.ink);
    if (c.lashes) for (const [u, l, q] of [[0.96, 20, -0.5], [0.66, 17, 0], [0.34, 13, 0.55]]) { const s = at0(u); line(g, [[s[0], s[1], 6], [s[0] + d * l * Math.cos(q), s[1] + l * Math.sin(q), 0.8]], c.ink); }
  }
  /* ================================================================ ROOM
     The cafeteria after everyone sensible has left. The hatch is open, the light is on, and somebody large is walking up and down in it. */
  function paintRoom(g, v, n) {
    const paper = n ? C.pale : PAPER, gold = n ? C.accent : PAPER, deep = n ? C.deep : PAPER;
    seed(91000); g.fillStyle = INK; g.fillRect(-500, -560, 1000, 1500);
    blot('-204,-352! 196,-362! 206,-120 204,-60! -214,-60! -212,-140', { rough: 1.6, step: 8 }).fill(g, n ? C.hot : PAPER); if (n) quad(g, [[-203, -351], [195, -361], [198, -318], [22, -307], [20, -305], [-28, -303], [-206, -309]], C.accent);
    for (const s of ['-214,-346,15 0,-354,13 206,-364,16', '-208,-352,14 -216,-200,12 -214,-60,16', '200,-360,14 208,-200,12 206,-60,16']) brush(s, { rough: 1.2 }).fill(g, INK);
    for (const y of [-338, -326, -315]) brush(`-206,${y},5 0,${y - 4},6 200,${y - 9},5`, { rough: 0.8 }).fill(g, INK); blot('-30,-318! 22,-320! 20,-306! -28,-304!').fill(g, INK);       // the shutter, two thirds of the way up
    for (const [x, y, w, h] of [[-372, -230, 66, 50], [-300, -230, 66, 50], [-372, -174, 66, 50], [232, -120, 60, 46], [298, -120, 60, 46], [298, -68, 60, 46], [-300, -118, 66, 50]]) brush(`${x},${y},1.6 ${x + w},${y + 1},2 ${x + w},${y + h},2.6 ${x + 1},${y + h},2 ${x},${y},1.6`.replace(/(\S+)/g, '$1!'), { rough: 0.7 }).fill(g, deep);
    // left: a proud record
    form('-366,-352! -236,-344! -238,-246! -368,-250!', { w: [2, 5], rough: 0.8 }).draw(g, gold, INK); hand(g, 'DAYS SINCE', -302, -330, 18.5, 0.06, INK, 'Display'); hand(g, "somebody asked", -302, -311, 17, 0.05, INK); hand(g, "what's in it", -302, -295, 17, 0.05, INK); hand(g, '0', -302, -267, 38, 0.05, n ? C.hot : INK, 'Display');
    // right: the week, as planned
    form('220,-356! 364,-364! 368,-140! 224,-136!', { w: [2, 5], rough: 0.8 }).draw(g, INK, paper); hand(g, 'MENU', 292, -338, 25, -0.05, gold, 'Display'); line(g, [[238, -322, 1], [292, -326, 3], [350, -328, 1]], gold);
    [['MON', 'meatloaf'], ['TUE', 'Monday'], ['WED', 'Tuesday'], ['THU', 'you'], ['FRI', 'closed']].forEach(([a, b], i) => { hand(g, a, 234, -300 + i * 32, 17, -0.04, gold, 'Display', 'left'); hand(g, b, 279, -302 + i * 32, 18.5, -0.05, paper, 'Hand', 'left'); });
    seed(91400); g.fillStyle = INK; g.fillRect(-500, -62, 1000, v.b + 90); brush('-480,-58,3 -200,-61,5 0,-60,4 240,-61,5 480,-58,3', { rough: 1 }).fill(g, paper); brush('-480,3,3 -260,1,5 0,3,4 260,1,5 480,3,3', { rough: 1 }).fill(g, paper);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) for (const d of [-1, 1]) { const y = 26 + i * 40, x = 236 + j * 46; if (y < v.b + 20) quad(g, [[d * x, y], [d * (x + 43), y + 3], [d * (x + 44), y + 40], [d * (x + 1), y + 37]], deep); }
  }
  const quad = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  function buildRoom() {
    seed(91900); R = { sprites: [] }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); R.sprites.push(s); return s; };
    R.shape = bake((g) => { blot('-190,340! -176,160 -120,110 -70,92! -88,56 -82,8 -62,-24 -70,-50 -44,-60! -34,-78 -8,-74! 6,-88 34,-80 36,-66! 58,-66 66,-46 60,-22! 82,8 90,56 72,92! 122,110 176,160 190,340!', { rough: 1.4 }).fill(g, INK); }, [-196, -96, 196, 342]);
    R.arm = bake((g) => { brush('0,20,46 34,-30,36 40,-70,26', { rough: 1 }).fill(g, INK); brush('44,-30,9 38,-150,8', { rough: 0.6 }).fill(g, INK); blot('8,-152! 68,-156! 60,-132 38,-122 14,-132').fill(g, INK); }, [-30, -170, 84, 50]);
    R.jello = bake((g) => jello(g, INK, PAPER, PAPER, INK), [-50, -66, 50, 10]); R.jello2 = bake((g) => jello(g, C.hot, INK, C.pale, INK), [-50, -66, 50, 10]);
    L.room = Stage.layer((g, v) => paintRoom(g, v, 0)); L.loud = Stage.layer((g, v) => paintRoom(g, v, 1));
    // the wall behind her on its own: it turns red before the rest of the room does
    seed(91000); R.wall = blot('-204,-352! 196,-362! 206,-120 204,-60! -214,-60! -212,-140', { rough: 1.6, step: 8 }); R.edge = all(['-214,-346,15 0,-354,13 206,-364,16', '-208,-352,14 -216,-200,12 -214,-60,16', '200,-360,14 208,-200,12 206,-60,16'], brush, { rough: 1.2 }); R.slats = merge(...[-338, -326, -315].map((y) => brush(`-206,${y},5 0,${y - 4},6 200,${y - 9},5`, { rough: 0.8 })), blot('-30,-318! 22,-320! 20,-306! -28,-304!'));
  }
  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, 1 is as loud as her own kitchen will be. Six things change on the way, the biggest first and the skin last, each of them in one go:
     a wet front runs out from her face, where you hit her, with a dark rim, and is through in a fifth of a second. The black hair, the monitor in the hatch and the dark side of everything stay */
  const WASH = [0.03, 0.2, 0.37, 0.54, 0.71, 0.88], REACH = [[80, 330], [60, 330], [90, 470], [40, 270], [40, 230], [10, 340]], WALL = 0, HOODIE = 1, ROOM = 2, FOOD = 3, NET = 4, SKIN6 = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < 6; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !(i === ROOM && L.loud.dirty)) wet.k[i] = Math.min(1, k + dt / 0.21); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.6 && f >= WASH[i]) open = false; }      // one after the other, even if one blow was enough for three
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * F.hash(j * 7 + i) : 1 + 0.13 * F.hash(j * 13 + i * 5); g.lineTo(-22 + Math.cos(q) * r * z, -150 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch
  /* her sleeves: black with a white edge, and later a proper colour with a black side */
  const sleeveOf = (g, q, o) => wash(g, HOODIE, INK, C.deep, (c) => (c === C.deep ? tube(g, q, c, { ...o, w: [3, 7], ink: INK, inside: (h, S, N) => F.combed(h, S, N, 0.06, INK, 4) }) : tube(g, q, INK, { ...o, ink: c === INK && wet.on === HOODIE ? INK : PAPER })));
  /* she has not noticed. she must not notice */
  function classroom(g, t, s) {
    colour = false; seep(g, t, s); if (L.loud.dirty && ((s.flood || 0) > 0.02 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint();
    const all6 = wet.k[ROOM] >= 1; lay(g, all6 ? L.loud : L.room); if (wet.k[WALL] > 0 && !all6) { if (wet.k[WALL] >= 1) { R.wall.fill(g, C.hot); R.edge.fill(g, INK); } else for (const [pad, c] of [[7, INK], [0, C.hot]]) { g.save(); front(g, WALL, pad); g.clip(); R.wall.fill(g, c); R.edge.fill(g, INK); g.restore(); } R.slats.fill(g, INK); }
    if (wet.k[ROOM] > 0 && !all6) { g.save(); front(g, ROOM, 0); g.clip(); lay(g, L.loud); g.restore(); }
    g.save(); g.beginPath(); g.moveTo(-207, -312); g.lineTo(198, -320); g.lineTo(202, -66); g.lineTo(-208, -66); g.closePath(); g.clip();
    for (let i = 0; i < 4; i++) wisp(g, t, -170 + i * 112, -90, 190, 13, i, tint(WALL, INK, C.pale), tint(WALL, PAPER, INK));
    const w = Math.sin(t * 0.32 + 0.6), stare = smooth(0.9, 0.96, Math.abs(w)), x = w * 164, step = Math.abs(Math.sin(t * 1.7)) * 5 * (1 - stare);
    at(g, x, -262 - step, Math.sin(t * 1.7) * 0.03 * (1 - stare), 1.12, () => { at(g, 128, 70, 0.1 + Math.sin(t * 1.7) * 0.05, 1, () => R.arm.draw(g)); R.shape.draw(g); if (stare > 0.05) for (const d of [-1, 1]) { dot(g, d * 27 + 2, 8, 15, 11 * stare, PAPER); dot(g, d * 27 + 2 - w * 7, 10, 4.4, 4.4 * stare, INK); } });
    g.restore(); g.fillStyle = INK; g.fillRect(-216, -72, 424, 12);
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
       spork 0..1 in her hand (else behind her ear), bend of the spork, ammo how much is on it, milk 0..1 the carton is in her hand     flag, sweat, sink */
  const BLUNT = { fill: PAPER, ink: INK, nail: INK, hi: PAPER, gloss: PAPER }, HOLD = { curl: [0.62, 0.7, 0.8, 0.86], spread: 0, thumb: 0.55, tuck: 0.5, lean: 0 }, WIDE = { curl: [0, 0.03, 0, 0.06], spread: 1.05, thumb: -1.05, tuck: 0.1, lean: 0 };
  const PATTY = {
    idle: {
      x: 0, y: 0, turn: 0.12, size: 1, top: [0.5, 0.6], ang: [0.02, 0.02], bot: [0, 0.3], pupil: 0.4, wide: 0, brow: [[3, 0.05], [-3, 0.2]],
      mouth: { w: 25, l: 5, r: 1, top: 0, open: 0 }, cheeks: [0.3, 0.45], chew: 1, net: [0, 0], rest: 1, wrist: [150, -60], rot: -0.4, fingers: HOLD, elbow: [226, 10], cross: 0, spork: 0, bend: 0, ammo: 0, milk: 0, flag: 0, sweat: 0, sink: 0, lead: [0, 0, 0], grip: 0, hood: 0, snort: 0,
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
    /* it is the milk. it is always the milk */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.55, 1.2, mt), w = mt > 0.3 && !Stage.calm ? Math.sin(t * 37) : 0;
      return {
        x: 8 + w * 2, y: -14 - 8 * b, turn: 0.1 + 0.14 * b * k + w * 0.01, size: 1 + 0.06 * b, top: [-0.12, 1], bot: [0, 0.6], ang: [-0.3, 0.3], pupil: 0.15, wide: 0.7 + 0.5 * b, lead: [0.25, 0.5, 1], brow: [[26 + 6 * b, -0.6], [-9, 0.6]], mouth: { w: 14, l: 5, r: 3, top: 2, open: 4 + w }, cheeks: [1.2 + 0.9 * b * k + w * 0.06, 1 + 0.8 * b * k - w * 0.06], chew: 0, net: [-10 - 12 * b, 0.1 * b], snort: b * (0.35 + 0.65 * k),
        rest: 0, wrist: [190, -62], rot: 0.36, fingers: { curl: [0.3, 0.1, 0.2, 0.4], spread: 1.2, thumb: -1, tuck: 0.5, lean: 0 }, elbow: [240, 26], sweat: 0.4, grip: 1,
      };
    },
    /* company policy: the net protects the food from you */
    dread: (mt, t) => ({
      x: -2 + Math.sin(t * 36) * 1.2, y: -6, turn: -0.02, size: 1.03, top: [-0.12, -0.12], ang: [-0.2, -0.2], bot: [0, 0], pupil: 0.2, wide: 1, brow: [[20, -0.4], [22, -0.4]], mouth: { w: 15, l: 6, r: 6, top: 2, open: 3 }, cheeks: [0.7, 0.7], chew: 0, net: [6, 0], hood: 1,
      rest: 0, wrist: [96, 4], rot: -0.75, fingers: { curl: [0.86, 0.92, 0.96, 0.9], spread: 0, thumb: 0.7, tuck: 0.6, lean: 0 }, elbow: [214, 40], sweat: 1, grip: 1,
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
      x: 0, y: f, turn: track(mt, [[0.14, -0.04], [0.28, 0.14, 1]]), top: [mt > 0.2 ? 1 : 0.2, mt > 0.2 ? 1 : 0.5], pupil: 0.2, ang: [-0.3, -0.3], bot: [0, 0], brow: [[12, -0.5], [12, -0.5]], mouth: { w: 14, l: 6, r: 6, top: 0, open: 3 }, cheeks: [0.3, 0.3], chew: 0, rest: 0, wrist: track(mt, [[0, [180, 170]], [0.58, [180, 170]], [0.82, [172, -100], 1], [6, [172, -100]]]), rot: Math.sin(t * 8) * 0.2, fingers: { curl: [0.2, 0.75, 0.85, 0.9], spread: 0.1, thumb: 0.5, tuck: 0.4, lean: 0 }, elbow: [214, 40], flag: 1, sink: 250 * k * k,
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
    seed(90300); const nerve = late(7, 1), girl = steady(PATTY, PATTY_SPEED); P = { lx: late(15, 0.26), ly: late(18, 0.24), pose: (s, t) => hungry(girl(s, t), nerve(t, s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0), t), look: F.gaze(240) }; const E = { rough: 0.7, step: 6 };
    P.face = form('-86,-52 -98,-10 -104,34 -92,78 -54,106 0,113 56,106 94,78 106,34 100,-10 88,-52 0,-92', { w: [1.6, 4], shade: 0.6, rough: 0.7, step: 5 });
    P.dark = blot('108,-60! 78,-34 88,-6 74,30 84,60 62,84 58,120! 140,120! 140,-60!', E); P.darkFe = feather('80,-36 88,-6 74,30 84,60 62,84 58,110', { n: 18, len: [8, 26], w: 6, dir: Math.PI + 0.2 });
    P.hair = form('-94,0! -124,-16 -138,-58 -124,-106 -86,-142 -28,-160 34,-160 92,-140 126,-104 140,-56 126,-14 98,0! 92,-40 46,-58 0,-54 -46,-58 -90,-40', { w: [2.4, 5.4], rough: 0.9, step: 6 });
    P.bob = blot('-96,-40! -136,-30 -146,20 -140,70 -118,112 -84,122! -96,96 -90,60! -80,96 -56,118! 60,118! 86,96 96,60! 100,98 88,124! 124,112 146,70 150,20 140,-30 100,-40!', { rough: 0.9, step: 6 });
    P.bang = blot('-98,-60! -100,-8! -84,-22 -78,-14! -62,-26 -54,-17! -36,-28 -28,-19! -8,-30 0,-20! 18,-30 28,-19! 46,-29 54,-17! 70,-27 78,-14! 90,-22 104,-8! 102,-62! 0,-100!', { rough: 0.6, step: 4 });
    P.bobLn = merge(...['-128,-6,2 -134,34,9 -124,76,4', '128,-4,2 134,30,8 126,66,4'].map((q) => BT.Ink.bristles(q, { n: 4, w: 2 })), brush('-70,-54,1 -40,-62,5 -8,-60,1', { rough: 0.4 }), brush('30,-60,1 54,-58,4 72,-50,1', { rough: 0.4 }));
    P.net = netting('-98,-2! -130,-18 -142,-60 -128,-108 -88,-146 -28,-164 34,-164 94,-144 130,-106 144,-58 132,-16 102,-2! 94,-40 46,-57 0,-53 -46,-57 -92,-40', 27);
    [P.curl, P.curl2] = [PAPER, C.hot].map((c) => F.sprite((g) => { seed(90700); form('-30,-15 30,-15 35,0 30,15 -30,15 -35,0', { w: [1.8, 4], rough: 0.4 }).draw(g, c, INK); for (const x of [-18, -2, 14]) brush(`${x},-13,1 ${x + 3},0,5 ${x},13,1`, { rough: 0.3 }).fill(g, INK); }, [-40, -22, 40, 22], { still: true }));
    P.nose = form('-12,22 -19,36 -12,49 0,53 13,49 20,36 13,22 0,17', { w: [1.4, 4.4], shade: 0.8, rough: 0.4 }); P.noseSh = blot('6,14! 10,30 4,38 12,46 8,60! 30,60! 30,14!', { rough: 0.4 });
    P.spots = spatter(-50, 48, 0, 6, 20, 8, 1.5, 4);
    P.torso = blot('-230,60! -216,-10 -176,-52 -110,-74 -40,-80! 60,-80! 120,-72 180,-50 222,-8 236,60!', { rough: 1, step: 7 });
    P.tray = form('-134,-24! 158,-30! 178,6! -152,8!', { w: [2.4, 6], rough: 0.7 }); P.well = all(['-52,-18! 16,-19! 20,0! -56,1!', '28,-20! 78,-21! 86,-1! 32,0!', '90,-21! 146,-23! 160,-2! 98,-1!'], blot, { rough: 0.5 });
    P.mash = form('-44,2 -40,-22 -18,-46! -8,-40 2,-47! 24,-24 34,2', { w: [2, 5], rough: 0.8 }); P.mashSh = blot('4,-50! 6,-30 16,-20 8,4! 44,6! 40,-30!', E);
    P.fist = form('-36,-8 -34,-28 -22,-38! -16,-44 -4,-42! 2,-47 14,-43! 22,-42 32,-30 40,-8 38,18 24,36 0,42 -24,34 -36,14', { w: [2, 5.4], shade: 0.9, rough: 0.5, step: 4 });
    P.carton = F.sprite((g) => { form('-26,-34! 26,-34! 26,38! -26,38!', { w: [2, 4], rough: 0.4 }).draw(g, PAPER, INK); form('-26,-34! -14,-58! 14,-58! 26,-34!', { w: [2, 4], rough: 0.4 }).draw(g, PAPER, INK); form('-15,-70! 15,-70! 15,-57! -15,-57!', { w: [1.6, 3], rough: 0.3 }).draw(g, PAPER, INK); blot('8,-34! 26,-34! 26,38! 14,38!').fill(g, INK); hand(g, 'MILK', -7, -15, 16, 0, INK, 'Display'); hand(g, 'missing:', -6, 4, 9.5, 0, INK); dot(g, -8, 22, 8.4, 10, INK); dot(g, -8, 23, 5.4, 7, PAPER); blot('-18,18! -8,8 3,18! -2,19 -8,15 -14,19!', { rough: 0.2, step: 2 }).fill(g, INK); }, [-32, -76, 32, 44], { still: true, zoom: 1.3 });       // it is the recipe that is missing. look closer: it is her
    R.sprites.push(P.curl, P.curl2, P.carton);
  }

  /* half spoon, half fork, no regrets. the end of the handle at 0,0. bend 0..1 pulls its head back */
  function sporkAt(g, t, bend, ammo) {
    const P2 = [0, 1, 2, 3, 4, 5].map((i) => { const u = i / 5; return [bend * 62 * u * u, 26 - u * 138 + Math.abs(bend) * 20 * u * u]; }), e = P2[5], d = P2[4], a = Math.atan2(e[0] - d[0], d[1] - e[1]);
    line(g, P2.map((q) => [q[0], q[1], 14]), INK); line(g, P2.map((q) => [q[0], q[1], 7]), PAPER);
    at(g, e[0], e[1], a, 1, () => { for (const [k, c] of [[4, INK], [0, PAPER]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-6 - k, 6); g.quadraticCurveTo(-24 - k, -10, -20 - k, -36); for (const x of [-20, -7, 6]) { g.lineTo(x - (x === -20 ? k : 0), -52 - k); g.lineTo(x + 11 + (x === 6 ? k : 0), -52 - k); if (x < 6) { g.lineTo(x + 11, -36); g.lineTo(x + 13, -36); } } g.quadraticCurveTo(24 + k, -10, 6 + k, 6); g.closePath(); g.fill(); } line(g, [[-8, -8, 0.6], [-12, -22, 3], [-8, -34, 0.6]], INK); if (ammo > 0.1) glob(g, 1, -34, 27 * ammo, t, 4, tint(FOOD, MASH, GRAVY), 0.1, 3); });
  }
  function munch(g, m) {
    const w = m.w, low = m.top + m.open, cy = 2 * m.top - (m.l + m.r) / 2, path = () => { g.beginPath(); g.moveTo(-w, m.l); g.quadraticCurveTo(0, cy, w, m.r); g.bezierCurveTo(w * 0.94, low * 1.3 + 2, -w * 0.94, low * 1.3 + 2, -w, m.l); g.closePath(); };
    g.lineJoin = 'round'; path(); g.lineWidth = 6.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.fill();
    if (m.open > 11) { g.save(); path(); g.clip(); dot(g, 0, low + 2, w * 0.62, m.open * 0.3, PAPER); g.fillStyle = PAPER; const h = Math.min(11, m.open * 0.3), b = w * 0.4; for (const x of [-1.5, -0.5, 0.6]) g.fillRect(x * b - b * 0.44, m.top - 3 + Math.abs(x) * 2, b * 0.86, h + 3); if (m.open > 34) { for (const [x, y, r] of [[-w * 0.3, low - 4, 4], [w * 0.2, low - 9, 5], [w * 0.42, low, 3.6]]) { dot(g, x, y, r + 1.6, r + 1.6, INK); dot(g, x, y, r, r, PAPER); } } g.restore(); }
    if (m.tongue > 0.3) { const x = w * 0.62, y = m.r + 5; dot(g, x, y + 5, 10.6, 12.6, INK); dot(g, x, y + 4, 7.6, 9.8, PAPER); line(g, [[x, y - 2, 0.6], [x, y + 5, 2], [x, y + 9, 0.5]], INK); }
    for (const [d, y] of [[-1, m.l], [1, m.r]]) line(g, [[d * (w + 4), y - 8, 0.5], [d * (w + 8), y, 3], [d * (w + 4), y + 8, 0.5]], INK);
  }
  function student(g, t, s) {
    const p = P.pose(s, t), jig = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, breath = Math.sin(t * 1.2), gulp = s.mood === 'idle' && !s.morph ? F.beat(t, 8.7, 3.2, 0.08, 0.1, 2.6) * jig * (1 - clamp((s.load || 0) * 3)) : 0;        // the chewing stops. she swallows. she looks at you
    const chew = p.chew * (1 - gulp) * (1 - lit), ch = t * 5.4, side = Math.sin(ch) * chew, bite = Math.max(0, Math.sin(ch * 2)) * chew;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, p.sink - 6 * blow);
    // ---- a large black hoodie
    seep(g, t, s); sleeveOf(g, [[-120, -30, 90], [-200, 6, 96], [-260, 50, 90]], { w: [2, 3] }); wash(g, HOODIE, INK, C.deep, (c) => P.torso.fill(g, c)); if (wet.k[HOODIE] > 0.5) quad(g, [[-66, -74], [96, -74], [128, -30], [120, 0], [134, 58], [-70, 58], [-58, 0], [-78, -36]], INK);          // under her chin it is always night
    // ---- head. hair, net and cheeks come after it
    if (s.mood !== P.wore) { if (s.moodT > 0.2) { P.lx.cut(); P.ly.cut(); } P.wore = s.mood; } const dx = clamp(p.x - P.lx(t, p.x), -26, 26) * jig, dy = clamp(p.y - P.ly(t, p.y), -26, 26) * jig, turned = s.moodT > 0.02 && s.moodT < 0.1 && TURNS[s.mood] ? 1 : 0;
    const hx = -22 + p.x + side * 2, hy = -150 + p.y + breath * -1.4 + bite * 1.6 - s.beat * 2 + gulp * -4, size = 1.02 * p.size * (1 + gulp * 0.05 - blow * 0.04), turn = p.turn * (1 - gulp * 0.8) * (1 - lit) + side * 0.012;
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const push = p.rest * (1 - gulp * 0.3), drop = Math.max(0, p.mouth.open + s.talk * 8 - 8) * 0.78, puff = (x, y, o) => { const c = Math.exp(-((y - 62) * (y - 62)) / 1500), full = x < 0 ? p.cheeks[0] - side * 0.75 * (side < 0 ? 1 : 0.4) : p.cheeks[1] + side * 0.75 * (side > 0 ? 1 : 0.4), q = x > 0 ? Math.exp(-((y - 58) * (y - 58)) / 1900) * push * clamp(x / 90) : 0; o[0] = x + Math.sign(x) * full * 13 * c * clamp(Math.abs(x) / 60) - q * 17; const f = smooth(36, 108, y); o[0] -= dx * 0.42 * f; o[1] = y + drop * smooth(54, 104, y) - q * 13 + bite * 3 * smooth(40, 100, y) - dy * 0.36 * f; };
    const sway = (x, y, o) => { const k = clamp((y + 20) / 130); o[0] = x + Math.sin(t * 1.3 + y * 0.02) * 4 * k - dx * 1.1 * k; o[1] = y - dy * 0.6 * k; }; P.bob.fill(g, INK, sway); P.bobLn.fill(g, PAPER, sway);
    at(g, -dx * 0.15, p.net[0] * 0.5 - dy * 0.12, p.net[1] * 0.6 - dx * 0.002, 1, () => P.hair.draw(g, INK, tint(NET, PAPER, C.accent)));
    wash(g, SKIN6, PAPER, C.pale, (c) => P.face.draw(g, c, INK, puff)); P.face.within(g, () => { P.dark.fill(g, INK, puff); P.darkFe.fill(g, INK, puff); P.spots.fill(g, INK); }, puff); P.bang.fill(g, INK);
    if (push > 0.5) { line(g, [[54, 38, 0.8], [74, 26, 4.4], [92, 6, 1]], INK); line(g, [[50, 50, 0.6], [66, 42, 3], [80, 30, 0.6]], INK); }
    if (p.hood > 0.02) hood(g, p.hood, 0);                            // the eyes and the nose come through
    const see = P.look(s, t, hx, hy), look = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit) * (1 - gulp), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.12, gulp) * (1 - lit) }, shut = lit || gulp > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(turned, F.blink(t, 6.1), blow > 0.5 && s.mood !== 'dying' ? 1 : 0), glow = lit > 0.3 ? s.glow || PAPER : PAPER, sleepy = 0.06 * Math.sin(t * 0.8);
    for (const [i, d] of [[0, -1], [1, 1]]) {
      shutter(g, d, { x: d * 42, y: 0, r: 26, cross: p.cross, top: Math.max(lerp(lerp(p.top[i] + (p.top[i] > 0.1 && p.top[i] < 0.9 ? sleepy : 0), 0.02, gulp), 0.1, lit), shut), ang: p.ang[i] * (1 - lit), look, pupil: p.pupil * (1 - gulp * 0.3 - lit * 0.6), wide: Math.max(p.wide, gulp * 0.4), bot: p.bot[i] * (1 - gulp * 0.7) * (1 - lit) }, { lid: tint(SKIN6, PAPER, C.deep), white: glow, ink: INK, iris: wet.k[SKIN6] >= 0.5 ? C.deep : null, skin: tint(SKIN6, PAPER, C.pale), liner: 1.25, bare: true });
      line(g, [[d * 22, 34, 0.5], [d * 42, 39, 3], [d * 66, 30, 0.5]], INK); const b = p.brow[i], up = b[0] + gulp * 9 + lit * 4; line(g, [[d * 15, -27 - up + b[1] * 14, 6], [d * 40, -37 - up, 13], [d * 66, -30 - up - b[1] * 10, 8], [d * 82, -20 - up - b[1] * 12, 1]], PAPER); line(g, [[d * 17, -27 - up + b[1] * 14, 2.6], [d * 40, -36.5 - up, 7.6], [d * 65, -30 - up - b[1] * 10, 4], [d * 75, -24 - up - b[1] * 12, 0.6]], INK);
    }
    if (p.hood > 0.5) at(g, 9, 34, -1.1, 1.06, () => { g.translate(0, -34); P.nose.draw(g, tint(SKIN6, PAPER, C.pale), INK); line(g, [[-12, 45, 0.6], [0, 47, 6], [13, 41, 0.8]], INK); line(g, [[-24, 24, 0.6], [-27, 35, 3.4], [-23, 46, 0.6]], INK); }, 0.84); else { P.nose.draw(g, tint(SKIN6, PAPER, C.pale), INK); P.nose.within(g, () => P.noseSh.fill(g, INK)); dot(g, -7, 45, 3, 2, INK); }
    dot(g, -72, 60, 3.4, 3.4, INK);
    const m = { ...p.mouth }; m.open += s.talk * 11 * Math.abs(Math.sin(t * 11)) + lit * 5; m.w += bite * -4 + gulp * 15; m.l += side * 4 - gulp * 15; m.r -= side * 4 + gulp * 13; if (gulp > 0.2) m.open += 2;
    g.save(); g.translate(side * 11 + (p.milk > 0.5 ? 12 : 0), 74 + bite * 3); munch(g, m); if (p.milk < 0.5) { line(g, [[-m.w - 12, -14, 0.8], [-m.w - 15, -8, 4.6], [-m.w - 11, -3, 0.8]], INK); } g.restore();       // sauce. probably
    const gk = gulp > 0 ? clamp(((t + 2.6) % 8.7) / 0.5) : 1; if (gk < 1) line(g, [[-20, 92 + gk * 18, 1], [0, 98 + gk * 18, 6], [20, 92 + gk * 18, 1]], INK);
    if (p.hood > 0.02) hood(g, p.hood, 1);
    // the net, the curler, the good spork
    at(g, -dx * 0.3, p.net[0] - dy * 0.3, p.net[1] - dx * 0.004, 1, () => { at(g, 2 - dx * 0.2, -78, 0.04, 1.06, () => (wet.k[NET] >= 0.5 ? P.curl2 : P.curl).draw(g)); wash(g, NET, PAPER, C.accent, (c) => P.net.draw(g, c, c === C.accent ? C.pale : c)); });
    if (p.spork < 0.5) at(g, 112, -14 + p.net[0] * 0.4, 0.98 + Math.sin(t * 1.1) * 0.02 + (s.mood === 'rattled' ? Math.sin(t * 21) * 0.08 : 0) - dx * 0.012 + dy * 0.012, 0.74, () => sporkAt(g, t, 0, 0));
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * 0.25) % 1; F.drop(g, (i % 2 ? 1 : -1) * (108 + u * 44), -20 - i * 8 + u * u * 84, 7 * p.sweat * (1 - u * 0.5), i % 2 ? 1.1 : 2.04, PAPER, INK); }
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-42, 0, 27], [42, 0, 27]], mouth: [side * 11, 72 + m.top, Math.max(24, m.w)], chin: [0, 116 + drop], brow: [0, -54, 54], top: [0, -124, 84, 62], k: 1.05 });
    if (s.mood === 'roar') for (let i = 0; i < 9; i++) { const a = 0.35 + i / 8 * 2.44, u = (t * 2.4 + i * 0.13) % 1, r = 58 + u * 96; line(g, [[Math.cos(a) * r, 84 + Math.sin(a) * r * 0.7, 0.8], [Math.cos(a) * (r + 18), 84 + Math.sin(a) * (r + 18) * 0.7, 6 * (1 - u)], [Math.cos(a) * (r + 40), 84 + Math.sin(a) * (r + 40) * 0.7, 0.6]], INK); }
    if (s.mood === 'rattled') for (let i = 0; i < 7; i++) { const k = s.moodT - i * 0.075; if (k < 0 || k > 0.8) continue; const x = [70, -90, 30, 120, -40, 90, -10][i] * k, y = 80 - 70 * k + 520 * k * k; dot(g, x, y, 7.6, 7.6, INK); if (wet.k[FOOD] >= 0.5) dot(g, x, y, 5.4, 5.4, C.deep); dot(g, x - 2, y - 2, 1.9, 1.9, PAPER); }        // peas
    g.restore();
    // ---- lunch
    if (p.rest >= 0.5) knuckles(g, t, p, push, side); else arm(g, t, p, breath);
    lunch(g, t, s, p, gulp, breath); if (p.snort > 0.02) snort(g, t, p.snort, hx + size * (4 * Math.cos(turn) - 45 * Math.sin(turn)), hy + size * (4 * Math.sin(turn) + 45 * Math.cos(turn)), s.mood === 'hurt' ? s.moodT / 0.11 : 9);
    if (p.flag > 0.5 && s.moodT < 0.86 && s.moodT > 0.18) for (let i = 0; i < 12; i++) { const k = s.moodT - 0.22, a = -0.3 - i / 11 * 2.5, v = 230 + 90 * F.hash(i * 7); if (k > 0) glob(g, -10 + Math.cos(a) * v * k, -30 + Math.sin(a) * v * k + 620 * k * k, 11 * (1 - k), t, i, tint(FOOD, MASH, GRAVY), 0, 0); }
    g.restore();
  }
  /* two percent, both nostrils, and all of it on the jello. x0 y0 her nose, in the scene, k how much, u how far it has got */
  function snort(g, t, k, x0, y0, u) {
    const x1 = lerp(62, 122, k), y1 = lerp(-36, -56, k), n = 9, thick = 0.5 + 0.5 * k, from = clamp(1 - k * 5), to = clamp(u * 1.1), z = Math.floor(t * 14), flow = (d, v) => [lerp(x0 + d * 7, x1 + d * 8, v), lerp(y0 + d * 2, y1, v) - 92 * k * v * (1 - v), (11 + 17 * v) * thick * (1 + 0.17 * Math.sin(v * 12 - t * 37 + d))];
    for (const d of [-1, 1]) { const q = Array.from({ length: n + 1 }, (_, i) => flow(d, lerp(from, to, i / n))); line(g, q.map((p) => [p[0], p[1], p[2] + 8]), INK); line(g, q, PAPER); const w = [0.18, 0.4, 0.66].map((v, i) => { const p = flow(d, lerp(from, to, v)); return [p[0], p[1] + p[2] * 0.12, i === 1 ? 2.8 : 0.5]; }); line(g, w, INK); }
    if (u < 0.9) return; const far = outBack(clamp((u - 0.9) * 2.4)), list = [];
    for (let i = 0; i < 7; i++) { const a = -2.86 + i * 0.43, l = (36 + 28 * Math.abs(F.hash(i * 5 + z))) * thick * far; list.push([[x1 + Math.cos(a) * 10, y1 + 2, 15 * thick], [x1 + Math.cos(a) * l * 0.74, y1 + Math.sin(a) * l * 0.7, 9 * thick], [x1 + Math.cos(a) * l * 1.16, y1 + Math.sin(a) * l, 3]]); }
    for (const [x, l] of [[-24, 22], [2, 34], [23, 17]]) list.push([[x1 + x * thick, y1, 13 * thick], [x1 + x * thick, y1 + l * 0.6, 8 * thick], [x1 + x * thick, y1 + l * far + 2 * Math.sin(t * 9 + x), 11 * thick]]);        // down its sides
    for (const [e, c] of [[7, INK], [0, PAPER]]) { list.forEach((q) => line(g, q.map((p) => [p[0], p[1], p[2] + e]), c)); dot(g, x1, y1 + 1, 32 * thick + e / 2, 9 * thick + e / 2, c); }
    for (let i = 0; i < 8; i++) { const v = (t * 1.9 + i * 0.37) % 1, a = -2.7 + (i * 3 % 8) * 0.32, r = (7.6 - i * 0.5) * thick * (1 - v * 0.6), x = x1 + Math.cos(a) * (26 + 78 * v) * thick, y = y1 - 12 + Math.sin(a) * (20 + 96 * v) * thick + 130 * v * v * thick; dot(g, x, y, r + 3, r + 3, INK); dot(g, x, y, r, r * 1.12, PAPER); }
  }
  /* pulled down to the chin. there is a reason banks do not like this */
  function hood(g, k, band) {
    const low = lerp(-30, 118, k), path = () => { g.beginPath(); g.moveTo(-112, low - 40); g.bezierCurveTo(-124, 10, -112, -60, -96, -78); g.lineTo(98, -78); g.bezierCurveTo(116, -60, 126, 10, 114, low - 40); g.quadraticCurveTo(80, low + 6, 0, low + 8); g.quadraticCurveTo(-78, low + 6, -112, low - 40); g.closePath(); };
    if (!band) { g.save(); path(); g.clip(); g.lineWidth = 2.8; g.strokeStyle = INK; g.beginPath(); for (let i = -8; i < 9; i++) { const x = i * 31, b = 1 + 0.1 * Math.abs(i); g.moveTo(x - 90, -90); g.quadraticCurveTo(x * b + 4, 20, x + 90, 140); g.moveTo(x + 90, -90); g.quadraticCurveTo(x * b - 4, 20, x - 90, 140); } g.stroke(); g.restore(); return; }
    line(g, [[-114, low - 44, 9], [-80, low - 6, 15], [0, low + 8, 16], [82, low - 6, 15], [116, low - 44, 9]], INK); line(g, [[-113, low - 43, 3], [-80, low - 6, 6.4], [0, low + 8, 7], [82, low - 6, 6.4], [115, low - 43, 3]], PAPER);
  }
  const bounceOf = (t, i) => (i === 7 ? Math.max(0, Math.sin(t * 6.3)) * 5 : 0);
  function lunch(g, t, s, p, gulp, breath) {
    const j = s.mood === 'hurt' || s.mood === 'rattled' ? Math.sin(t * 40) * 1.6 : 0; g.save(); g.translate(0, j);
    wash(g, FOOD, PAPER, C.pale, (c) => P.tray.draw(g, c, INK)); P.well.fill(g, INK);
    at(g, -14, 0, 0, 1, () => { wash(g, FOOD, PAPER, C.accent, (c) => P.mash.draw(g, c, INK)); P.mash.within(g, () => P.mashSh.fill(g, INK)); });
    [[38, -8], [52, -7], [66, -8], [45, -19], [59, -19], [80, -7], [73, -18], [52, -30], [66, -29]].forEach(([x, y], i) => { const h = bounceOf(t, i); dot(g, x, y - h, 8.4, 8.4, INK); dot(g, x - 0.8, y - 0.8 - h, 6, 6, tint(FOOD, PAPER, C.deep)); dot(g, x + 1.6, y + 1.6 - h, 1.6, 1.6, INK); });
    // ignore the jello
    const w = Math.sin(t * 6.3) * (0.02 + 0.09 * Math.exp(-((t % 4.2) * 1.6))), look = Math.max(gulp, F.beat(t, 11, 1.7, 0.1, 0.1, 5)); at(g, 126, -4, w, 0.94, () => { g.transform(1, 0, w * 2.4, 1, 0, 0); (wet.k[FOOD] >= 0.5 ? R.jello2 : R.jello).draw(g); if (look > 0.05) for (const x of [-16, 4]) { dot(g, x, -20, 7.4, 8.4 * look, PAPER); dot(g, x - 1.4, -19, 2.4, 2.8 * look, INK); } });
    g.restore();
  }
  const FLESH = { fill: C.pale, ink: INK, nail: C.hot, hi: C.pale, gloss: C.pale }, flesh = () => tint(SKIN6, BLUNT, FLESH);
  /* the fist she keeps her face on */
  function knuckles(g, t, p, push, side) {
    const x = 88 + side * 2, y = -82 + side;
    const skin = flesh(); sleeveOf(g, [[236, 60, 92], [210, -8, 88], [x + 40, y + 34, 66]], { w: [2.4, 3.4], round: 1, blunt: 0.3 });
    tube(g, [[x + 62, y + 48, 58], [x + 34, y + 26, 54]], skin.fill, { w: [1.8, 5], blunt: 0.4 });
    at(g, x + 10, y + 2, 0.1, 1, () => {
      P.fist.draw(g, skin.fill, INK); P.fist.within(g, () => { quad(g, [[44, -30], [22, -6], [30, 14], [10, 30], [14, 60], [60, 60], [60, -30]], INK); });
      for (const [a, b, c, d] of [[-20, -30, -26, 4], [-2, -36, -10, 6], [16, -33, 8, 4]]) line(g, [[a, b, 1], [a - 6, (b + d) / 2, 4], [c, d, 1]], INK);
      sausage(g, [[26, 22, 25], [2, 27, 25], [-15, 20, 21]], skin, { w: [1.8, 5], crease: 0 });
      g.save(); g.translate(-8, -30); g.rotate(0.12); quad(g, [[-13, -6], [13, -6], [13, 7], [-13, 7]], INK); quad(g, [[-10, -3.4], [10, -3.4], [10, 4.4], [-10, 4.4]], tint(SKIN6, PAPER, C.accent)); dot(g, -2.4, 0.5, 1.2, 1.2, INK); dot(g, 2.4, 0.5, 1.2, 1.2, INK); g.restore();
    });
  }
  function arm(g, t, p, breath) {
    const x = p.wrist[0], y = p.wrist[1] - breath * 1.4, c = Math.cos(p.rot), d = Math.sin(p.rot);
    sleeveOf(g, [[p.elbow[0] + 10, p.elbow[1] + 50, 96], [p.elbow[0], p.elbow[1], 90], [x - d * 24, y + c * 24, 60]], { w: [2.4, 3.4], blunt: 0.25 });
    at(g, x, y, p.rot, 1, () => {
      const prop = p.spork > 0.5 ? () => at(g, 4, -30, 0, 1, () => sporkAt(g, t, p.bend, p.ammo)) : p.milk > 0.5 ? () => at(g, -2, -82, -p.rot, 1.16, () => { const q = [[4, -56], [-4, -88], [-34, -98], [-74, -52], [-96, 30]]; line(g, q.map((k) => [k[0], k[1], 12]), INK); line(g, q.map((k) => [k[0], k[1], 5.6]), PAPER); P.carton.draw(g); }) : p.flag > 0.5 ? () => { line(g, [[4, 0, 9], [0, -120, 8]], INK); line(g, [[4, 0, 3.6], [0, -120, 3]], PAPER); const f = (u) => Math.sin(t * 7 - u * 4) * 7 * u; g.beginPath(); for (const [u, y2] of [[0, -122], [0.5, -124], [1, -118], [1, -70], [0.5, -76], [0, -74]]) g.lineTo(2 + u * 62, y2 + f(u)); g.closePath(); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = PAPER; g.fill(); } : null;
      F.hand(g, p.fingers, flesh(), { long: 0.8, slim: 1.34, shade: c > 0.3, prop });
    });
  }
  function studentHand(g, t, s) {
    seep(g, t, s); const skin = flesh(), MASH2 = tint(FOOD, MASH, GRAVY), p = P.pose(s, t), q = corner(100, -12), slow = (t % 5.1) * 2.4, tap = (i) => { const k = slow - (3 - i) * 0.6; return s.mood === 'idle' && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2); const up = smooth(0, 1, s.lift); if (s.lift < 0.985) at(g, q.x - up * 190, q.y - up * 250 - Math.sin(up * Math.PI) * 24, -0.5 * up, 0.74, () => {
      sleeveOf(g, [[-400, 24, 168], [-260, -4, 156], [-166, -20, 128]], { w: [3, 5], blunt: 0.25 }); for (const y of [-44, -22, 0, 20]) line(g, [[-176, y - 6, 1.4], [-160, y, 3.4], [-148, y + 3, 1.4]], PAPER);
      if (up < 0.3) for (let i = 0; i < 4; i++) dot(g, -76 + i * 44, 16, 25, 30 * (1 - up * 3), INK);
      for (let i = 0; i < 4; i++) { const x = -78 + i * 42, l = [54, 66, 64, 48][i] + (p.grip + s.hurt) * 5, k = tap(i) * 13 + up * 12; sausage(g, [[x, -30, 37], [x, 12 - k, 40], [x + (i - 1.5) * 3, l - 15 - k * 1.3, 33]], skin, { w: [2.2, 6], chip: i === 2 }); if (i === 0) { const Y = l - 32 - k; quad(g, [[x - 21, Y - 9], [x + 21, Y - 7], [x + 21, Y + 10], [x - 21, Y + 8]], INK); quad(g, [[x - 18, Y - 6], [x + 18, Y - 4], [x + 18, Y + 7], [x - 18, Y + 5]], tint(SKIN6, PAPER, C.accent)); for (const z of [-3, 3]) dot(g, x + z, Y + 1, 1.3, 1.3, INK); } }
      P.back = P.back || form('-160,-78 -104,-88 -34,-80 42,-54 78,-22 72,6 52,16 36,4! 24,20 4,23 -10,7! -22,21 -42,23 -54,7! -64,19 -84,19 -98,5! -124,14 -160,10', { w: [2, 6], shade: 0.9, rough: 0.6, seed: 90990 }); P.back.draw(g, skin.fill, INK); for (const [x, y] of [[-90, -18], [-46, -14], [-4, -14], [36, -18]]) line(g, [[x - 9, y - 6, 0.6], [x, y + 1, 4], [x + 9, y - 6, 0.6]], INK);
    });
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
     Red, hot and never inspected. The pot on the left has been on since 1974 and has opinions. */
  const POT = { x: -214, y: -252 };                                    // middle of its rim
  function paintKitchen(g, mode, v) {
    seed(93000 + mode * 300); const back = mode ? C.ink : C.hot; g.fillStyle = back; g.fillRect(-500, -560, 1000, 1500);
    if (mode === 0) {
      for (const [x, y, w, h] of [[-460, -372, 74, 60], [-380, -372, 74, 60], [-460, -306, 74, 60], [126, -372, 70, 58], [202, -372, 70, 58], [202, -308, 70, 58], [278, -308, 70, 58], [354, -372, 70, 58], [278, -244, 70, 40]]) brush(`${x + 5},${y + 3},2 ${x + w - 4},${y + 4},3 ${x + w - 3},${y + h - 4},4 ${x + 4},${y + h - 3},3 ${x + 5},${y + 3},2`.replace(/(\S+)/g, '$1!'), { rough: 0.8 }).fill(g, C.ink);
      blot('-520,-400! -344,-400! -338,-250! -348,-120! -340,10! -520,10!', { rough: 1.4 }).fill(g, C.ink); brush('-352,-360,1 -349,-280,5 -354,-210,1', { rough: 0.7 }).fill(g, C.pale); blot('-344,-150! -250,-120! -250,10! -344,10!', { rough: 1.4 }).fill(g, C.ink);       // the walk-in freezer. nobody walks out
      // a shelf of things in tins
      for (const [x, a, b, c, h] of [[266, 'BEANS', '', C.accent, 58], [318, 'BEANS', '?', C.pale, 54], [370, 'NOT', 'BEANS', C.deep, 62]]) { form(`${x - 23},${-196 - h}! ${x + 23},${-196 - h}! ${x + 23},-196! ${x - 23},-196!`, { w: [2, 5], rough: 0.6 }).draw(g, c, C.ink); g.fillStyle = C.ink; g.fillRect(x - 23, -196 - h + 7, 46, 3); g.fillRect(x - 23, -205, 46, 3); blot(`${x + 10},${-196 - h}! ${x + 24},${-196 - h}! ${x + 24},-196! ${x + 14},-196!`).fill(g, C.ink); hand(g, a, x - 5, b ? -234 : -224, 12.5, 0, C.ink, 'Display'); if (b) hand(g, b, x - 5, -219, b === '?' ? 20 : 12.5, 0, C.ink, 'Display'); }
      brush('238,-190,10 320,-192,12 460,-189,10', { rough: 0.8 }).fill(g, C.ink);
    } else {
      // lights out. only the oven is still awake
      for (const [x, y, r] of [[-330, -250, 128], [-240, -330, 90], [330, -120, 120], [250, -330, 104], [380, -270, 90], [-420, -120, 110]]) blot(F.star(11, r * 0.86, r, Math.round(x + y), 1, 0.86).replace(/!/g, ''), { rough: 2 }).fill(g, C.deep);
      for (const [x, y, r] of [[-316, -226, 104], [-222, -308, 74], [344, -98, 96], [266, -308, 84], [394, -246, 70], [-404, -96, 90]]) blot(F.star(11, r * 0.86, r, Math.round(x + y) + 3, 1, 0.86).replace(/!/g, ''), { rough: 2 }).fill(g, C.ink);
      form('262,-250! 402,-258! 406,-116! 258,-112!', { w: [4, 9], rough: 1 }).draw(g, C.hot, C.deep); g.save(); g.beginPath(); g.rect(272, -240, 122, 118); g.clip(); for (let i = 0; i < 7; i++) blot(`${258 + i * 24},-110! ${262 + i * 24},-160 ${274 + i * 24},${-206 - (i * 37) % 30}! ${280 + i * 24},-160 ${288 + i * 24},-110!`).fill(g, C.accent); g.restore(); for (let i = 0; i < 6; i++) brush(`${276 + i * 23},-252,7 ${277 + i * 23},-114,7`, { rough: 0.6 }).fill(g, C.ink);
      at(g, 330, -316, 0.16, 1, () => { form('-62,-24! 62,-24! 62,24! -62,24!', { w: [3, 6] }).draw(g, C.pale, C.ink); hand(g, 'CLOSED', 0, 1, 27, 0, C.hot, 'Display'); }); brush('300,-380,2 296,-342,2', {}).fill(g, C.pale); brush('372,-380,2 378,-330,2', {}).fill(g, C.pale);
    }
    g.fillStyle = C.ink; g.fillRect(-500, 0, 1000, v.b + 20);          // the counter, and a floor nobody mentions
    for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) { const y = 60 + i * 40, x = -480 + j * 70 + i * 4; if (y < v.b + 20) shapeOf(g, [[x, y], [x + 66, y + 2], [x + 68, y + 38], [x + 2, y + 37]], mode ? C.deep : C.hot); }
    brush('-500,16,5 -240,13,7 0,15,5 240,13,7 500,16,5', { rough: 1 }).fill(g, C.pale);
  }
  const shapeOf = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
  function buildKitchen() {
    seed(93700); W = { sprites: [] }; const bake = (draw, box, o) => { const s = F.sprite(draw, box, o); W.sprites.push(s); return s; }, still = { still: true };
    W.pot = bake((g) => {
      form('-104,0 -100,118 -84,190! 84,190! 100,118 104,0!', { w: [3, 8], rough: 1 }).draw(g, C.ink, C.ink); brush('-78,20,2 -80,70,14 -72,150,3', { rough: 1 }).fill(g, C.pale); brush('-54,30,1 -56,60,5 -52,100,1', { rough: 1 }).fill(g, C.pale); brush('60,40,1 62,90,7 54,150,1', { rough: 1 }).fill(g, C.deep);
      form('-112,-6 0,-26 112,-6 106,14 0,26 -106,14', { w: [2, 5], rough: 0.6 }).draw(g, C.deep, C.ink); blot('-98,-3 0,-19 98,-3 92,8 0,16 -92,8').fill(g, C.ink);
      for (const d of [-1, 1]) brush(`${d * 100},40,9 ${d * 128},44,10 ${d * 126},72,10 ${d * 98},70,9`, {}).fill(g, C.ink); hand(g, 'since', -4, 78, 24, -0.05, C.pale); hand(g, '1974', 0, 106, 30, -0.05, C.pale, 'Display');
    }, [-140, -34, 140, 196]);
    W.lid = bake((g) => { form('-108,2 -92,-26 -40,-44 40,-44 92,-26 108,2 0,16', { w: [3, 7], rough: 0.7 }).draw(g, C.deep, C.ink); blot('20,-46! 40,-30 60,14! 120,10! 100,-40!').fill(g, C.ink); brush('-84,-14,1 -56,-30,6 -14,-36,1', {}).fill(g, C.pale); form('-14,-44 -16,-60 0,-66 16,-60 14,-44', { w: [2, 5] }).draw(g, C.accent, C.ink); }, [-118, -72, 118, 24]);
    // hung up to dry. most of it has dried
    const pole = '0,-120,5 1,-10,6';
    W.tools = [
      bake((g) => { brush(pole, {}).fill(g, C.ink); blot('-34,-14! 34,-14! 30,14 14,32 -14,32 -30,14').fill(g, C.ink); brush('-20,0,1 -16,14,5 -4,22,1').fill(g, C.pale); }, [-40, -124, 40, 40], still),
      bake((g) => { brush(pole, {}).fill(g, C.ink); for (const x of [-22, -11, 0, 11, 22]) brush(`0,-16,3 ${x * 1.2},14,3 ${x * 0.7},46,3 0,54,2`, {}).fill(g, C.ink); }, [-40, -124, 40, 62], still),
      bake((g) => { brush('0,-120,8 1,-22,9', {}).fill(g, C.ink); blot('-12,-24! 40,-20! 44,50! -10,54!').fill(g, C.ink); brush('38,-10,1 40,20,4 41,44,1').fill(g, C.pale); dot(g, 30, -10, 4, 4, C.pale); }, [-20, -124, 52, 62], still),
      bake((g) => { brush(pole, {}).fill(g, C.ink); for (const x of [-15, -5, 5, 15]) brush(`${x},10,5 ${x},44,3`, {}).fill(g, C.ink); blot('-19,-12 19,-12 20,14! -20,14!').fill(g, C.ink); }, [-30, -124, 30, 52], still),
    ];
    W.jello = bake((g) => { jello(g, C.deep, C.ink, C.pale, C.ink); form('-20,-14! 18,-16! 19,-3! -19,-1!', { w: [1.4, 2.6], rough: 0.3 }).draw(g, C.pale, C.ink); hand(g, 'MGR', -1, -8, 11, -0.04, C.ink, 'Display'); }, [-50, -66, 50, 10]);
    L.sky = Stage.layer((g, v) => paintKitchen(g, 0, v)); L.night = Stage.layer((g, v) => paintKitchen(g, 1, v), 0.6);
  }
  /* how far round two has got, 0..1. the game turns the number over at once, in the dark, so the change is played here, from the first frame of the roar:
     up to 0.3 somebody pulls her under the counter. 0.28 to 0.6 it gets up. 0.5 to 0.66 its paw lands on your page. from 0.6 on she is back, and she is not standing on her own */
  const change = { t: -9, k: 0 };
  function risen(t, s) {
    if (t === change.t) return change.k; const dt = t - change.t, to = s.enraged; change.t = t;
    if (dt < 0 || dt > 0.4 || s.calm || to < change.k) change.k = to; else if (to > change.k && !(change.k === 0 && s.mood === 'windup' && s.moodT < 0.6)) change.k = Math.min(to, change.k + dt / 0.95);
    return change.k;
  }
  /* what is under the lid: 0 nothing .. 1 looking at you */
  const peek = (t) => F.beat(t, 7.3, 2.6, 0.14, 0.1, 2);
  function world(g, t, s) {
    colour = true; const e = risen(t, s); if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e < 1) lay(g, L.sky);
    if (e > 0) { if (e >= 1) lay(g, L.night); else { g.save(); g.beginPath(); const y = lerp(80, -470, smooth(0, 0.8, e)); g.moveTo(-520, 900); for (let i = 0; i <= 16; i++) g.lineTo(-520 + i * 65, y + Math.sin(i * 1.7 + t * 5) * 26 + (i % 2) * 34); g.lineTo(520, 900); g.closePath(); g.clip(); lay(g, L.night); g.restore(); } }        // it comes up like milk
    [[-150, 0], [158, 1], [232, 2], [312, 3], [-318, 1], [-392, 3]].forEach(([x, i], k) => { if (e > 0.5 && x < 0) return; at(g, x, -392, Math.sin(t * 1.1 + k * 1.7) * (0.07 + e * 0.06), 0.92, () => { g.translate(0, 60); W.tools[i].draw(g); }); });
    if (e < 0.5) at(g, 318, -252, Math.sin(t * 6.3) * (0.02 + 0.08 * Math.exp(-((t % 5.3) * 1.5))), 0.74, () => { W.jello.draw(g); const b = t % 4.1 < 0.13 ? 0.15 : 1; for (const x of [-13, 7]) { dot(g, x, -31, 7, 7 * b, C.ink); dot(g, x, -31, 5, 5 * b, C.pale); dot(g, x - 1.6, -30, 2.2, 2.2 * b, C.ink); } });       // management
    if (e < 0.62) pot(g, t, s, e);
    const st = e > 0.5 ? C.deep : C.pale; for (const [x, y, h, w, i] of [[-250, -262, 190, 24, 0], [-180, -258, 170, 18, 1], [-214, -270, 210, 30, 2], [330, -180, 200, 24, 3], [262, -60, 210, 22, 4], [-340, -90, 220, 26, 5]]) { if (e > 0.5 && i < 3) continue; wisp(g, t * (1 + e), x, y, h, w, i, st, C.ink); }
  }
  function pot(g, t, s, e) {
    const k = Math.max(peek(t), e * 1.6), boil = Math.max(0, Math.sin(t * 9)) * (1.4 + e * 14), up = k * 46 + boil + (e > 0.2 ? (e - 0.2) * 900 : 0); at(g, POT.x, POT.y, 0, 1, () => {
      W.pot.draw(g);
      if (e > 0.12) { for (let i = 0; i < 5; i++) glob(g, -70 + i * 34, -6 - Math.sin(t * 6 + i * 2) * 9 - e * 26, 26 + e * 18, t, i, { ...GRAVY, fill: C.hot, shade: C.ink }, 0.1, 1); }
      else if (k > 0.05) { shapeOf(g, [[-96, 2], [96, 2], [92, -up * 0.9 - 6], [-92, -up * 0.7 - 6]], C.ink); for (const x of [18, 62]) { dot(g, x, -up * 0.42, 15, 15 * Math.min(1, k * 1.3), C.pale); const lx = clamp((s.look.x - POT.x) / 300, -1, 1), sh = t % 1.9 < 0.1 ? 0 : 1; dot(g, x + lx * 7, -up * 0.42 + 3, 5, 6 * sh, C.ink); } }
      at(g, 0, -up - 4, Math.sin(t * 7) * 0.012 * (1 + e * 8) - k * 0.1 - (e > 0.2 ? e : 0), 1, () => W.lid.draw(g));
    });
  }
  /* it moved. ignore it */
  function jello(g, fill, ink, pale, dark) { form('-38,4! -42,-8 -34,-46 -24,-54! 24,-56! 34,-46 42,-8 38,4!', { w: [2.4, 5], rough: 0.5 }).draw(g, fill, ink); if (dark !== fill) blot('14,-54! 33,-49 44,-8 40,5! 20,5! 24,-20').fill(g, dark); brush('-26,-42,1 -31,-22,7 -29,-6,1', { rough: 0.3 }).fill(g, pale); brush('-14,-47,1 0,-49,4 14,-48,1', { rough: 0.3 }).fill(g, pale); brush('27,-36,1 31,-18,4 30,-6,1', { rough: 0.3 }).fill(g, pale); }

  /* ================================================================ THE LUNCH LADY
     A mountain leaning on a counter. The body and arms are in scene space; HEAD space has 0,0 between her eyes and hangs at scene 0,-200.
       x y turn size        top [l, r] how far the shutters are down, ang (+ angry), bot the cheeks push up, pupil, wide, brow [up, up]
       mouth w l r top open grit     chew 0..1     specs 0 up in her hair .. 1 on her nose     net [x, y, turn] knocks the hairnet about
       fist where the ladle hand is, tip the angle of the ladle (0 straight up, + to the right), reach how much of the handle shows, bowl its tilt, load how much is in it
       pour 1: she is serving, slowly (see serving)     let 0..1 the hand lets go     over 1 the ladle passes over the page
       jowl extra wobble, sweat, steam out of the ears, sink, pops 0..1 curlers come loose */
  const LADY = {
    idle: {
      x: 0, y: 0, turn: 0.03, size: 1, top: [0.6, 0.53], ang: [0.05, 0.02], bot: [0, 0], pupil: 0.24, wide: 0, brow: [0, 9],
      mouth: { w: 48, l: 13, r: 8, top: -2, open: 3, grit: 0 }, chew: 1, specs: 0, net: [0, 0, 0],
      puff: 0, cross: 0, fist: [110, -62], tip: 0.36, reach: 1, bowl: 0, load: 1, pour: 1, let: 0, over: 0, jowl: 0, sweat: 0, steam: 0, sink: 0, pops: 0, lead: [0, 0, 0], grip: 0, lid: 0, bite: 0, shutter: 0,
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
    /* out comes what she has been chewing all day */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.3, mt) * 0.4, w = mt > 0.35 && !Stage.calm ? Math.sin(t * 34) : 0;
      return {
        x: -14 - 16 * b * k + w * 2, y: -12, turn: -0.08 - 0.16 * b * k, size: 1, top: [1, -0.1], ang: [0.3, -0.3], bot: [0.6, 0], pupil: 0.13, wide: 1.1 * b, brow: [-8, 30], lead: [0.6, 0.35, 1], mouth: { w: 17 + w, l: 7, r: 6, top: 2, open: 8 }, chew: 0, specs: 0.7 + 0.2 * b, net: [-20 * b, -16 * b, -0.24 * b], bite: b,
        fist: [146, -76], tip: 0.9, pour: 0, bowl: 0.8, load: 0.3, jowl: 1.2 * b, sweat: 0.6, pops: 1, grip: 1,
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
    /* scoop, tip */
    attack: (mt, t) => ({
      x: track(mt, [[0, -14], [0.16, 14], [0.3, -26, 1], [1.2, 0]]), y: track(mt, [[0, 8], [0.16, -20], [0.3, 22, 1], [1.2, 2]]), size: track(mt, [[0, 1.05], [0.16, 0.99], [0.3, 1.12, 1], [1.2, 1.01]]), turn: track(mt, [[0, 0.05], [0.16, 0.14], [0.3, -0.12, 1], [1.2, 0.02]]),
      top: [0.12, 0.12], ang: [0.3, 0.3], pupil: 0.16, wide: 0.4, brow: [-2, -2], chew: 0, mouth: { w: 50, l: 8, r: 6, top: -4, open: track(mt, [[0, 14], [0.16, 26], [0.3, 46, 1], [1.2, 12]]) },
      fist: track(mt, [[0, [146, -58]], [0.16, [140, -112]], [0.3, [92, -40], 1], [0.75, [96, -36]], [1.15, [110, -62]]]), tip: track(mt, [[0, 0.2], [0.16, 0.44], [0.3, 2.72, 1], [0.75, 2.66], [1.15, 0.36]]), reach: track(mt, [[0.16, 1], [0.3, 0.86, 1], [0.75, 0.86], [1.1, 1]]), bowl: track(mt, [[0.16, 0.1], [0.3, 0, 1], [0.75, 0]]),
      load: mt < 0.27 ? 1.95 : 0, over: mt > 0.22 && mt < 0.95 ? 1 : 0, pour: 0, jowl: 0.7, steam: 0.6, grip: 1, pops: 0.4,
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
      fist: [150, lerp(-60, -128, wave)], tip: 1.5, pour: 0, let: mt > 0.12 ? 1 : 0, load: 0, reach: 0.02, sweat: 0.5, sink: 290 * k * k, pops: 0.6, grip: 0, shutter: track(mt, [[0.5, 0], [0.68, 0.42], [2.7, 0.42], [2.86, 1, true]]),
    }; },
  };
  /* ROUND TWO. It wears her like a glove: one paw is on your page, the other one is inside her. She has no hands left at all.
       x y lean the meatloaf, gape its jaw, lid [l, r], pupil, wide, lead where it looks, sly 0..1 it looks at her
       her [x, y] turn big: how it holds her up, puff 0..1 her cheeks are full, m [w, corners, open, grit] what it does with her mouth, sl [l, r] where her sleeves fly, glad 0..1 how open her eyes are */
  const BEAST = {
    idle: { x: 0, y: 0, lean: 0, gape: 9, lid: [0.3, 0.3], pupil: 0.2, wide: 0, lead: [0, 0, 0], sly: 0, cross: 0, her: [0, 0], turn: 0.04, big: 1, puff: 0, bead: 0, m: [34, 12, 15, 1], sl: [0.35, 0.35], page: 0 },
    /* it makes her smile. the eyes were not asked */
    smug: (mt, t) => ({ lean: -0.05, x: -6, gape: 20, lid: [0.56, 0.5], sly: smooth(0.3, 0.7, Math.sin(t * 1.1)), her: [Math.sin(t * 3.1) * 7, -8 + Math.abs(Math.cos(t * 3.1)) * -7], turn: Math.sin(t * 3.1) * 0.15, m: [44, -15, 12, 1], sl: [-0.5 + Math.sin(t * 6.2) * 0.4, -0.5 - Math.sin(t * 6.2) * 0.4] }),
    /* it asks her. she has no opinion */
    think: (mt, t) => ({ lean: 0.09, x: 4, gape: 3, lid: [0.12, 0.42], sly: 1, her: [6, -2 + Math.sin(t * 2.2) * 3], turn: -0.2, m: [17, 8, 4, 0], sl: [0.5, 0.1] }),
    rattled: (mt, t) => ({ x: -8, y: -10, lean: -0.05, gape: 34, lid: [-0.05, -0.05], pupil: 0.12, wide: 0.7, her: [10 + Math.sin(t * 29) * 3, -22], turn: 0.13 + Math.sin(t * 31) * 0.03, m: [27, 9, 34, 0], sl: [-1.1, -1.1] }),
    /* it hits itself with her */
    hurt: (mt, t, s) => { const b = force(s), k = 1 - smooth(0.5, 1.2, mt) * 0.5; return { x: -12 * b, lean: -0.14 * b, gape: 24, lid: [0.92, 0.1], pupil: 0.13, wide: 0.5, her: [-30 * b * k, 12 * b], turn: -0.3 * b * k, m: [17, 7, 9, 0], sl: [-0.9, -1.2] }; },
    /* and that is what she is for */
    dread: (mt, t) => ({ x: -8 + Math.sin(t * 33) * 1.4, y: 6, gape: 10, lid: [-0.05, -0.05], pupil: 0.14, wide: 0.8, her: [-80 + Math.sin(t * 35) * 2, 46], turn: -0.05, big: 1.16, m: [25, 12, 17, 1], sl: [-1.2, -1.2], page: 1 }),
    windup: (mt, t) => { const k = smooth(0, 0.75, mt), j = Stage.calm ? 0 : k; return { x: -10, y: 4, lean: -0.05, gape: 13 + 7 * k, lid: [0.46, 0.5], pupil: 0.16, her: [16 + Math.sin(t * 39) * 1.7 * j, -26 + Math.sin(t * 43) * 1.7 * j], turn: 0.17, big: 0.98 + 0.05 * k, puff: k, m: [12 - 3 * k, 3, 1, 0], sl: [-0.2 - 0.9 * k, -0.2 - 0.9 * k], page: 1 }; },
    attack: (mt) => ({
      x: track(mt, [[0, -10], [0.17, -26], [0.27, 26, 1], [0.75, 20], [1.2, 0]]), y: track(mt, [[0, 4], [0.17, -10], [0.27, 26, 1], [0.75, 22], [1.2, 0]]), lean: track(mt, [[0, -0.05], [0.17, -0.12], [0.27, 0.1, 1], [0.75, 0.08], [1.2, 0]]), gape: track(mt, [[0, 20], [0.17, 30], [0.25, 62, 1], [0.7, 54], [0.82, 9, 1], [1.2, 9]]), lid: [-0.02, -0.02], pupil: 0.14, wide: 0.6,
      her: track(mt, [[0, [16, -26]], [0.17, [38, -44]], [0.26, [-34, 48], 1], [0.72, [-30, 44]], [1.15, [0, 0]]]), turn: track(mt, [[0, 0.17], [0.17, 0.32], [0.26, -0.2, 1], [0.72, -0.16], [1.15, 0.04]]), big: track(mt, [[0, 1.03], [0.17, 0.97], [0.26, 1.34, 1], [0.72, 1.28], [1.1, 1]]), puff: track(mt, [[0.18, 1.12], [0.25, -0.35, 1], [0.8, 0]]),
      m: track(mt, [[0.18, [9, 3, 1, 0]], [0.25, [38, 3, 66, 0], 1], [0.7, [34, 6, 52, 0]], [1.1, [34, 12, 15, 1]]]), sl: track(mt, [[0.16, [-1.1, -1.1]], [0.26, [-1.5, -1.5], 1], [1.1, [0.35, 0.35]]]), page: 1,
    }),
    roar: (mt, t) => ({ y: -10, x: Math.sin(t * 43) * 2, gape: 84 + Math.sin(t * 24) * 6, lid: [-0.05, -0.05], pupil: 0.12, wide: 0.7, her: [8 + Math.sin(t * 14) * 9, -20 + Math.sin(t * 19) * 5], turn: Math.sin(t * 14 - 0.6) * 0.16, m: [31, 9, 46 + Math.sin(t * 27) * 4, 0], sl: [-1 + Math.sin(t * 15) * 0.4, -1 - Math.sin(t * 15) * 0.4] }),
    /* it comes off in slices, and what it was wearing hangs over the counter */
    dying: (mt, t) => { const k = smooth(0.3, 1.3, mt); return { gape: 20, lid: [0.3 + 0.6 * k, 0.3 + 0.6 * k], her: [-24 * k, 146 * k], turn: -0.13 * k + Math.sin(t * 1.3) * 0.03, m: [24, 13, 7 + 3 * Math.sin(t * 6), 0], sl: [0.9, 0.9] }; },
    crossed: (mt) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]); return { x: 22 * j, y: 10 * j, lean: 0.09 * j, gape: 5, lid: [0.02, 0.02], pupil: 0.17, wide: 0.35, cross: smooth(0.05, 0.16, mt), her: [18 * j, 16 * j], turn: 0.24 * j, m: [13, 7, 2, 0], sl: [0.5, 0.5] }; },
  };
  const BEAST_SPEED = { hurt: 0.05, dread: 0.2, attack: 0.06, rattled: 0.16, windup: 0.4, roar: 0.16, smug: 0.5, think: 0.5, dying: 0.12, crossed: 0.04 };
  /* s.load: there is a thing on the page and it is not lunch. a glance, then she stops chewing and serving, then she holds on to the ladle with all she has */
  const steps = (n, t) => { const a = smooth(0.08, 0.3, n), b = smooth(0.36, 0.62, n), c = smooth(0.64, 1, n), u = (t * 0.5) % 1; return [Math.max(a * smooth(0.3, 0.35, u) * (1 - smooth(0.6 + 0.2 * b, 0.68 + 0.2 * b, u)), c * 0.92), b, c]; };
  function uneasy(p, n, t) {
    if (n < 0.02) return p; const [peek, b, c] = steps(n, t), m = p.mouth, w = Math.max(b * 0.7, c), j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.4;
    return { ...p, x: lerp(p.x, -26, c), y: p.y + 8 * c - 4 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.05 * c), top: [lerp(p.top[0], 0.02, w), lerp(p.top[1], 0.02, w)], ang: [lerp(p.ang[0], -0.14, b), lerp(p.ang[1], -0.14, b)], bot: [p.bot[0] * (1 - b), p.bot[1] * (1 - b)], pupil: p.pupil * (1 - 0.35 * w), wide: Math.max(p.wide, 0.6 * c), brow: [lerp(p.brow[0], 20, b), lerp(p.brow[1], 24, b)], lead: F.mix(p.lead, [-0.1, 0.95, 1], peek), chew: p.chew * (1 - b), pour: p.pour * (1 - b), sweat: Math.max(p.sweat, b * 0.5 + 0.5 * c), jowl: p.jowl + 0.3 * c, grip: Math.max(p.grip, c), specs: p.specs * (1 - b),
      mouth: { ...m, w: lerp(m.w, 40 - 8 * c, b), l: lerp(m.l, 6 + 6 * c, b), r: lerp(m.r, 4 + 8 * c, b), top: lerp(m.top, 0, b), open: lerp(m.open, 13, b), grit: Math.max(m.grit, b) }, fist: F.mix(p.fist, [84 + j, -58], c), tip: lerp(p.tip, 0.5 + j * 0.01, c), reach: lerp(p.reach, 0.72, c), bowl: p.bowl * (1 - b), load: lerp(p.load, 0.8, c) };
  }
  /* the same for the two of them: it stops grinning at her, and in the end it holds her in between */
  function shy(p, n, t) {
    if (n < 0.02) return p; const [peek, b, c] = steps(n, t), j = Stage.calm ? 0 : c * Math.sin(t * 33) * 1.6;
    return { ...p, x: p.x - 14 * c, y: p.y + 6 * c, lean: lerp(p.lean, -0.06, c), gape: lerp(p.gape, 12, b), sly: p.sly * (1 - Math.max(b, peek)), lead: F.mix(p.lead, [0.2, 1, 1], peek), lid: [lerp(p.lid[0], 0, b), lerp(p.lid[1], 0, b)], pupil: p.pupil * (1 - 0.3 * b), wide: Math.max(p.wide, 0.6 * c), bead: b, page: b > 0.5 ? 1 : p.page, her: F.mix([p.her[0] * (1 - b), p.her[1] * (1 - b)], [-62 + j, 26], c), turn: lerp(p.turn, -0.03, Math.max(b, c)), big: lerp(p.big, 1.08, c), m: F.mix(p.m, [29, 13, 15, 1], b), sl: F.mix(p.sl, [-1.1, -1.1], c) };
  }
  const LADY_SPEED = { crossed: 0.04,  hurt: 0.05, dread: 0.1, attack: 0.07, rattled: 0.16, windup: 0.6, roar: 0.2, smug: 0.5, think: 0.5, dying: 0.08 };
  const SKIN = { fill: C.pale, ink: C.ink, nail: C.hot, gloss: C.pale }, MEAT = { fill: C.hot, ink: C.ink, nail: C.accent, gloss: C.pale };

  function buildLady() {
    seed(95000); const nerve = late(7, 1), calm = (s) => (s.mood === 'idle' || s.mood === 'smug' || s.mood === 'think' ? s.load || 0 : 0), lady = steady(LADY, LADY_SPEED), beast = steady(BEAST, BEAST_SPEED);
    Q = { pose: (s, t) => uneasy(lady(s, t), nerve(t, calm(s)), t), beast: (s, t) => shy(beast(s, t), nerve(t, calm(s)), t), look: F.gaze(300), sprites: [], px: late(21, 0.42), py: late(24, 0.46), pr: late(17, 0.34), sl: late(13, 0.24), sr: late(11, 0.22), lx: late(13, 0.22), ly: late(16, 0.22), spout: [60, -118] }; const E = { rough: 0.9, step: 7 }, bake = (draw, box, o) => { const s = F.sprite(draw, box, o); Q.sprites.push(s); return s; };
    Q.body = form('-520,80! -510,-30 -430,-104 -330,-156 -230,-182 -130,-196! 140,-196! 240,-184 336,-156 440,-104 516,-30 530,80!', { w: [4, 9], rough: 1.4, step: 8 });
    Q.bodySh = all(['-110,-210! -150,-120 -146,-60 -170,80! 190,80! 176,-60 172,-120 130,-210!', '250,-190! 290,-120 270,-60 290,80! 540,80! 530,-60 440,-130!', '-440,-120! -390,-90 -420,-40 -406,80! -330,80! -346,-40 -316,-100 -340,-160!'], blot, E);
    Q.shadow = blot('-190,240! -186,120 -150,60 -120,20! -138,-30 -128,-86 -92,-128! -70,-150 -44,-146 -30,-160! -6,-176 26,-172 40,-158! 66,-164 92,-146 96,-126! 132,-96 142,-40 128,4 118,30! 180,58 260,90 320,240!', { rough: 1.6, step: 8 });
    Q.tag = bake((g) => { form('-47,-20! 47,-20! 47,20! -47,20!', { w: [2, 4.4], rough: 0.4 }).draw(g, C.pale, C.ink); g.fillStyle = C.hot; g.fillRect(-46, -19, 92, 9); hand(g, 'TRAINEE', 0, 6, 19, 0, C.ink, 'Display'); }, [-54, -26, 54, 28], { still: true, zoom: 1.2 });
    Q.collar = form('-150,92! -190,124 -186,164 -128,196 -44,206 -10,202! 0,172! 12,202! 48,206 128,195 188,164 192,122 150,92!', { w: [2.6, 7], shade: 1.4, rough: 0.8, step: 6 }); Q.piping = all(['-176,132,1 -164,160,5.4 -112,181,6.4 -26,190,4', '178,130,1 166,159,5.4 114,180,6.4 28,190,4'], brush, { rough: 0.5 });
    // a face that slid down and stayed there
    Q.head = form('-80,-74 -96,-30 -104,8 -136,42 -158,88 -142,132 -92,156 0,162 94,156 146,130 162,86 138,40 108,6 98,-32 82,-74 0,-104', { w: [2.6, 7], rough: 0.9, step: 6 });
    Q.dark = blot('40,-110! 58,-70! 88,-40! 92,4! 80,32! 106,54 110,84 88,108 96,136 40,152 40,176! 200,176! 200,-120!', E); Q.darkFe = merge(feather('90,-34 92,4 84,32', { n: 9, len: [10, 28], w: 8, dir: Math.PI + 0.2 }), feather('111,58 114,84 94,106', { n: 6, len: [8, 17], w: 8, dir: Math.PI + 0.2 }));
    Q.folds = all(['-40,58,1 -66,80,7 -72,112,4 -62,134,.8', '42,58,1 68,78,7 74,110,4 64,132,.8', '-30,140,.6 0,146,4.6 32,139,.6'], brush, { rough: 0.6 });
    Q.brows = all(['-50,-60,.5 -20,-66,2.4 14,-65,2.4 46,-60,.5'], brush, { rough: 0.5 });
    Q.hair = form('-98,-24! -124,-38 -132,-68 -114,-102 -78,-128 -30,-142 32,-142 80,-128 116,-102 134,-68 126,-38 100,-24! 88,-54 44,-70 0,-68 -44,-70 -86,-54', { w: [3, 7], rough: 0.9, step: 6 }); Q.hairSh = blot('60,-150! 78,-110 70,-80 92,-54 100,-20! 150,-20! 150,-150!', E);
    Q.hairLn = all(['-108,-40,1 -118,-66,5 -100,-92,1', '-90,-52,1 -98,-74,4 -84,-100,1', '104,-46,1 116,-70,5 100,-96,1'], brush, { rough: 0.6 });
    Q.wild = form('-98,-24! -140,-10! -124,-40! -170,-46! -134,-66! -164,-96! -118,-92! -130,-134! -84,-114! -72,-156! -36,-124! -6,-164! 14,-122! 54,-158! 62,-116! 112,-140! 104,-98! 156,-104! 126,-70! 168,-54! 124,-40! 146,-12! 100,-24! 88,-54 44,-70 0,-68 -44,-70 -86,-54', { w: [2.6, 6], rough: 0.9, step: 6 });
    Q.curler = bake((g) => { form('-30,-17 30,-17 36,0 30,17 -30,17 -36,0', { w: [2.2, 5], rough: 0.4 }).draw(g, C.hot, C.ink); for (const x of [-18, -2, 14]) brush(`${x},-14,1 ${x + 3},0,4 ${x},14,1`, { rough: 0.3 }).fill(g, C.ink); brush('-28,-8,1 -26,0,3 -28,8,1', { rough: 0.3 }).fill(g, C.pale); }, [-42, -24, 42, 26], { still: true });
    Q.net = netting('-104,-22! -134,-36 -144,-68 -124,-108 -82,-138 -30,-154 32,-154 84,-138 126,-108 146,-68 136,-36 106,-22! 92,-52 46,-67 0,-65 -46,-67 -90,-52', 26);
    Q.specs = bake((g) => {
      for (const d of [-1, 1]) { g.save(); g.scale(d, 1); const o = '14,-10 34,-22 66,-27! 98,-40! 92,-12 82,14 56,25 28,21 14,6', i = '22,-7 36,-15 64,-19 83,-24! 80,-8 73,8 54,17 32,14 22,4'; g.beginPath(); for (const [s, r] of [[o, 0], [i, 1]]) { const q = BT.Ink.sample(BT.Ink.pts(s), true, 4); if (r) q.reverse(); q.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); } g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill('evenodd'); for (const [x, y] of [[88, -30], [80, -26]]) dot(g, x, y, 2.2, 2.2, C.pale); g.restore(); }
      brush('-16,-4,8 0,-11,9 16,-4,8', { rough: 0.3 }).fill(g, C.ink); brush('-16,-4,3.4 0,-11,4 16,-4,3.4', { rough: 0.2 }).fill(g, C.accent);
    }, [-110, -52, 110, 36], { still: true, zoom: 1.1 });
    Q.nose = form('-15,14 -36,42 -35,66 -16,75 0,81 18,75 36,66 38,42 18,14 0,8', { w: [2.4, 6], shade: 0.7, rough: 0.6 }); Q.noseSh = blot('8,0! 26,34 14,52 24,66 8,90! 60,90! 50,0!', E);
    Q.paw = form('34,-62 66,-56 90,-24 94,18 78,52 50,66 36,60! 46,46 36,36! 48,24 38,10! 48,-2 38,-18! 48,-28 36,-44!', { w: [2.6, 7], rough: 0.5, shade: 1.1 });
    // the tool of her trade. local space: the end of the handle at 0,0, the bowl 214 units up
    Q.shaft = bake((g) => { brush('0,24,19 0,-190,15', { rough: 0.5 }).fill(g, C.ink); brush('0,20,10 0,-188,7.4', { rough: 0.4 }).fill(g, C.pale); brush('3.4,20,3 3,-188,2.4', { rough: 0.3 }).fill(g, C.ink); dot(g, 0, 13, 3.4, 4.4, C.ink); }, [-14, -200, 14, 42]);
    Q.bowl = bake((g) => { form('-60,0! -56,28 -34,50 0,57 34,50 56,28 60,0!', { w: [4, 9], rough: 0.6 }).draw(g, C.pale, C.ink); blot('12,0! 63,-1! 59,29 36,53 -6,61 26,34').fill(g, C.ink); brush('-46,12,2 -40,28,6 -24,42,2').fill(g, C.ink); }, [-74, -10, 74, 72]);
    Q.lip = bake((g) => { form('-61,0 -40,-9 0,-12 40,-9 61,0 40,9 0,12 -40,9', { w: [2.4, 4.4], rough: 0.4 }).draw(g, C.deep, C.ink); }, [-70, -20, 70, 22]);
    Q.loafat = form('0,14 -16,-2 -14,-16 -4,-18 0,-10 4,-18 14,-16 16,-2', { w: [1.8, 3.4], rough: 0.3 });
    // MEATLOAF
    Q.loaf = form('-164,230! -176,60 -172,-50 -146,-112 -80,-138 0,-144 84,-136 146,-110 174,-46 178,60 170,230!', { w: [4, 10], rough: 2.2, step: 7 });
    Q.loafSh = blot('52,-150! 86,-90 70,-30 104,20 84,90 114,140 98,240! 220,240! 220,-150!', E); Q.loafFe = feather('60,-130 86,-88 72,-30 104,22 86,90 112,140', { n: 20, len: [14, 40], w: 11, dir: Math.PI + 0.1 });
    Q.burnt = all(['-190,-120! -152,-96 -166,-50 -146,-6 -162,50 -142,110 -156,240! -200,240!', '-128,-10! -118,-50 -86,-66 -40,-62 -8,-44 2,-14! 20,-52 50,-62 82,-48 96,-16! 88,16 54,26 26,14 4,-4! -4,28 -36,52 -80,50 -114,28!', '-150,176! -90,160 -20,176 50,158 110,176! 110,250! -160,250!'], blot, { rough: 1.8, step: 6 }); Q.burntFe = merge(feather('-152,-96 -166,-50 -146,-6 -162,50 -142,110 -154,200', { n: 22, len: [10, 26], w: 8, dir: 0.1 }), feather('-112,30 -80,50 -36,52 -6,30', { n: 9, len: [8, 18], w: 7, dir: 1.6 }));
    Q.glaze = form('-174,-30 -156,-104 -84,-142 0,-150 86,-140 152,-106 172,-34 162,-6 150,-36! 134,-58 118,-20 104,20 90,-20 82,-60! 52,-76 34,-52 20,-74! -14,-84 -34,-40 -48,6 -64,-38 -74,-74! -104,-76 -124,-48 -136,-4 -152,-26', { w: [2.6, 6], shade: 1.3, rough: 0.9, step: 6 });
    Q.bits = all(['-130,60 -118,50 -108,62 -120,70', '-94,150 -80,142 -74,156 -88,162', '20,160 34,150 42,164 28,172', '-150,110 -142,104 -136,114 -144,120', '-20,184 -8,178 -2,190 -14,194'], blot, {}); Q.crumb = all(['-110,100,1 -98,108,5 -84,104,1', '-150,20,1 -140,30,5 -128,26,1', '-60,170,1 -48,178,5 -34,172,1', '40,120,1 52,128,5 64,122,1', '-20,140,1 -8,146,4 4,142,1'], brush, {});
    Q.loafNet = netting('-168,-26! -182,-60 -152,-122 -84,-152 0,-160 88,-150 154,-120 184,-62 172,-24! 150,-70 90,-104 0,-112 -88,-106 -146,-74', 30);
  }
  /* a hairnet in one piece: the outline, the mesh, and a tired elastic */
  function netting(str, gap) {
    const f = form(str, { w: [2.4, 4], rough: 0.5, step: 6 });
    return { f, draw(g, ink, elastic) {
      f.within(g, () => { g.lineWidth = 2.2; g.strokeStyle = ink; g.beginPath(); for (let i = -11; i < 12; i++) { const x = i * gap; g.moveTo(x - 120, -170); g.quadraticCurveTo(x - 10, -90, x + 40, 0); g.moveTo(x + 120, -170); g.quadraticCurveTo(x + 10, -90, x - 40, 0); } g.stroke(); });
      const q = BT.Ink.pts(str), n = q.length, i0 = q.findIndex((p, i) => i > 3 && p.c), edge = q.slice(i0).concat([q[0]]); line(g, q.slice(0, i0 + 1).map((p) => [p.x, p.y, 4]), ink); line(g, edge.map((p, i) => [p.x, p.y, i && i < edge.length - 1 ? 13 : 9]), ink); line(g, edge.map((p) => [p.x, p.y, 5.4]), elastic);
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
    const s = p.pour > 0.02 ? serving(t) : null, x = p.fist[0], y = p.fist[1] + Math.sin(t * 0.9) * -2, a = p.tip + (s ? Math.sin(t * 0.7) * 0.03 : 0), len = 214 * p.reach; return { s, x, y, a, len, bx: x + Math.sin(a) * len, by: y - Math.cos(a) * len, tilt: p.bowl + (s ? s.tip * p.pour : 0), load: p.load * (s ? lerp(1, s.load, clamp(p.pour)) : 1) };
  }
  function drawLadle(g, t, l, p) {
    if (p.lid > 0.5 || p.reach < 0.1) return;
    at(g, l.x, l.y, l.a, 1, () => { g.save(); g.translate(0, 214 - l.len); g.beginPath(); g.rect(-20, -210, 40, 250 - 214 + l.len + 30); g.clip(); Q.shaft.draw(g); g.restore(); });
    const down = Math.abs(l.a) > 1.57, r = 44 * Math.sqrt(Math.max(0, l.load)); at(g, l.bx, l.by, (down ? l.a + Math.PI : 0) + l.tilt, 0.94, () => { Q.lip.draw(g); if (r > 4) { glob(g, 0, -r * 0.42, r, t, 3, GRAVY, 0.22 - (l.load - 1) * 0.14, l.load > 0.5 ? 4 : 1); if (r > 34) { dot(g, -8, -r * 0.62, r * 0.27 + 3, r * 0.27 + 3, C.ink); dot(g, -8, -r * 0.62, r * 0.27, r * 0.27, C.pale); dot(g, -8 + Math.sin(t * 0.8) * 4, -r * 0.6, 4.6, t % 3.7 < 0.14 ? 0.5 : 4.6, C.ink); } } Q.bowl.draw(g); });
  }
  /* four sausages round a handle, and the little one out, because she was raised properly */
  function mitt(g, t, l, skin) {
    const c = Math.sin(l.a), d = -Math.cos(l.a);
    at(g, l.x, l.y, l.a, 1, () => {
      sausage(g, [[40, -34, 34], [14, -56, 33], [-8, -74, 27]], skin, { shade: 0.9 - l.a });
      for (const i of [2, 1, 0]) { const y = 22 - i * 27; sausage(g, [[46, y + 5, 33], [6, y - 3, 36], [-27, y + 2, 31]], skin, { shade: 0.9 - l.a, chip: i === 1 }); }
      if (skin === SKIN) { const y = -5; line(g, [[10, y - 18, 11], [7, y, 12], [10, y + 15, 11]], C.ink); line(g, [[10, y - 15, 6], [7, y, 7], [10, y + 12, 6]], C.accent); }
      sausage(g, [[44, 46, 29], [18, 52, 28], [-14 + Math.sin(t * 2) * 2, 66 + Math.sin(t * 2) * 3, 23]], skin, { shade: 0.9 - l.a });
      Q.paw.draw(g, skin.fill, C.ink); for (const y of [-31, -4, 23]) line(g, [[58, y - 7, 0.6], [64, y, 4], [58, y + 7, 0.6]], C.ink);
    });
  }
  /* it says SOUP on the inside. nobody has checked since. She holds it by the rim, like a shield, with the handle outwards */
  function potLid(g, x, y, k) {
    at(g, x, y, 0, k, () => {
      dot(g, 5, 8, 100, 98, C.ink); dot(g, 0, 0, 94, 93, C.ink); dot(g, 0, 0, 88, 87, C.pale); dot(g, 0, 0, 74, 73, C.ink); dot(g, 0, 0, 70, 69, C.deep);
      g.save(); g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.clip(); g.beginPath(); g.moveTo(44, -80); g.quadraticCurveTo(10, 10, -50, 62); g.lineTo(80, 90); g.lineTo(90, -80); g.fillStyle = C.ink; g.fill(); g.restore();
      line(g, [[-54, 14, 1], [-52, -28, 9], [-20, -58, 1.4]], C.pale);
      line(g, [[-36, 12, 14], [2, 20, 20], [40, 10, 14]], C.ink); for (const d of [-1, 1]) { dot(g, d * 34, 2, 14, 15, C.ink); dot(g, d * 34, 2, 9.4, 10.4, C.hot); } line(g, [[-38, -2, 21], [0, -9, 28], [38, -2, 21]], C.ink); line(g, [[-37, -2, 11], [0, -9, 17], [37, -2, 11]], C.hot); line(g, [[-24, -9, 0.8], [-6, -14, 4], [14, -12, 0.8]], C.pale);
      for (const [a, b, r] of [[-44, 44, 9], [30, -46, 7], [46, 30, 8]]) { dot(g, a, b, r, r * 0.8, C.ink); dot(g, a - 1.6, b - 1.6, r * 0.5, r * 0.36, C.deep); }
    });
  }
  /* the bite. It is alive, it has gravy on its head, and it had a few things to say about being chewed. (There is more where it came from.) x0 y0: her mouth */
  const BITE = { fill: C.hot, ink: C.ink, hi: C.pale };
  function morsel(g, t, x, y, a, k, x0, y0) {
    const far = Math.hypot(x - x0, y - y0), yell = 0.5 + 0.5 * Math.abs(Math.sin(t * 17)); if (k < 0.1) return;
    if (far > 20 && far < 150) for (const [e, c] of [[7, C.ink], [0, C.accent]]) line(g, [[x0, y0, 13 + e], [lerp(x0, x, 0.5), lerp(y0, y, 0.5) + 14, 4 + 300 / far + e], [x, y, 15 + e]], c);        // it is still attached
    at(g, x, y, a, k, () => {
      glob(g, 0, 0, 38, t, 2, BITE, 0, 0); g.beginPath(); g.moveTo(30, -22); g.quadraticCurveTo(46, 14, 14, 35); g.quadraticCurveTo(-8, 42, -24, 27); g.quadraticCurveTo(18, 34, 30, -22); g.fillStyle = C.ink; g.fill();
      g.beginPath(); g.moveTo(-37, -4); g.quadraticCurveTo(-36, -43, 0, -43); g.quadraticCurveTo(38, -42, 39, 0); g.quadraticCurveTo(34, 12, 29, -2); g.quadraticCurveTo(24, -18, 15, -17); g.quadraticCurveTo(4, -30, -8, -19); g.quadraticCurveTo(-20, -22, -24, -4); g.quadraticCurveTo(-30, 14, -37, -4); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.accent; g.fill(); line(g, [[-26, -24, 0.8], [-14, -35, 4.6], [4, -37, 0.8]], C.pale);
      for (const [ex, ey, r] of [[-10, -1, 14.5], [18, -4, 10]]) { dot(g, ex, ey, r + 3.4, r + 3.4, C.ink); dot(g, ex, ey, r, r, C.pale); dot(g, ex + r * 0.24, ey - r * 0.1, r * 0.46, r * 0.46, C.accent); dot(g, ex + r * 0.24, ey - r * 0.1, r * 0.22, r * 0.22, C.ink); }
      if (Q.outs > 3) at(g, -5, -46, -0.16 + 0.1 * Math.sin(t * 23), 0.62, () => Q.curler.draw(g));        // it has been in there for so long that it has started to look like her
      dot(g, 5, 22, 14, 5 + 7 * yell, C.ink); shapeOf(g, [[-5, 17 - 4 * yell], [3, 16 - 4 * yell], [0, 22 - 2 * yell]], C.pale); shapeOf(g, [[7, 16 - 4 * yell], [15, 18 - 4 * yell], [10, 23 - 2 * yell]], C.pale);
    });
  }
  /* 'open' until somebody is full. y0 is where it hangs, k 0..1 how far down it is */
  function shutterDown(g, k, t) {
    const v = Stage.view, y0 = -430, y1 = lerp(y0 + 60, 6, k), x = Math.max(380, v.r + 10); g.fillStyle = C.ink; g.fillRect(-x, y0, x * 2, y1 - y0 + 8);
    for (let y = y1 - 22, i = 0; y > y0; y -= 23, i++) { g.fillStyle = i ? C.deep : C.pale; g.fillRect(-x, y - 1, x * 2, i ? 17 : 21); g.fillStyle = C.pale; if (i) g.fillRect(-x, y, x * 2, 2.6); }
    g.fillStyle = C.ink; for (let i = 0; i < 5; i++) g.fillRect(-150 + i * 78 - 4, y1 - 14, 8, 6); at(g, 14, y1 - lerp(58, 108, clamp(k * 4 - 1.8)), 0.05 + 0.12 * Math.sin(t * 7) * (1 - k * 0.7), 1, () => { line(g, [[-52, -30, 3], [0, -58, 3.4], [52, -30, 3]], C.ink); shapeOf(g, [[-86, -34], [84, -38], [88, 34], [-83, 38]], C.ink); shapeOf(g, [[-80, -28], [78, -32], [81, 28], [-77, 32]], C.accent); hand(g, 'CLOSED', 0, -5, 36, 0, C.ink, 'Display'); hand(g, 'forever. or lunch', 1, 19, 15, 0, C.ink); });
  }
  function rightArm(g, t, s, p) {
    const l = ladle(t, p), ey = -34, wob = Math.sin(t * 1.8) * 2 + p.jowl * Math.sin(t * 23) * 4;
    if (!p.over) drawLadle(g, t, l, p);
    const up = clamp(p.let * 2 - 1), rim = p.lid > 0.5 ? 96 : 0;         // an open hand goes up on a raised arm, a fist comes in from the side, on the lid it has hold of the rim
    tube(g, [[500, ey, 214], [330, ey - 22 + wob + 40 * up, 190], [lerp(lerp(330, l.x, 0.62), l.x + 62, up), lerp(lerp(ey, l.y, 0.7) - 2, l.y + 142, up) + wob * 0.6, 142], [lerp(l.x + 50 + rim, l.x + 12, up), l.y + 8 + 58 * up, 96 - 6 * up]], C.pale, { w: [4, 10], shade: 1.4, ink: C.ink, blunt: 0.6, inside: (c, S, N) => F.combed(c, S, N, -0.02, C.ink, 5) });
    const hx = lerp(lerp(330, l.x, 0.6) + 6, l.x + 36, up), hy = lerp(lerp(ey, l.y, 0.7) - 14, l.y + 104, up); at(g, hx, hy + wob * 0.6, 0.1, 1.32, () => { Q.loafat.draw(g, C.hot, C.ink); g.fillStyle = C.pale; }); at(g, hx, hy + 8, -0.1, 1, () => { shapeOf(g, [[-34, -10], [34, -12], [30, -3], [35, 7], [-33, 8], [-28, -1]], C.ink); shapeOf(g, [[-29, -7.5], [29, -9], [26, -2.5], [29, 4.5], [-28, 5.5], [-24, -1]], C.pale); hand(g, 'LOAF', 0, -1.4, 14, -0.02, C.ink, 'Display'); });
    if (p.let > 0.5) at(g, l.x, l.y + 24, 0.12, 1.22, () => { g.scale(-1, 1); F.hand(g, { curl: [0.06, 0, 0.02, 0.1], spread: 1.15, thumb: -1.1, tuck: 0.1, lean: 0 }, SKIN, { long: 0.82, slim: 1.42 }); }); else if (p.lid > 0.5) { potLid(g, l.x, l.y, 1 + 0.02 * Math.sin(t * 37)); mitt(g, t, { x: l.x + rim, y: l.y - 4, a: 0.1 }, SKIN); } else mitt(g, t, l, SKIN);
    return l;
  }

  function boss(g, t, s) {
    const e = risen(t, s), worn = e > 0.6, e2 = worn ? 1 : 0, b = e > 0.02 ? Q.beast(s, t) : null, p = worn ? glove(Q.pose(s, t), b) : Q.pose(s, t), jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, breath = Math.sin(t * 0.95), see = notice(t, s) * (1 - e2);
    g.save(); if (p.sink) g.translate(0, p.sink); if (blow) g.translate(noise1(t * 36, 6) * 11 * blow * jig, -5 * blow);
    if (s.mood !== Q.was) { if (s.moodT > 0.2) { Q.lx.cut(); Q.ly.cut(); } Q.was = s.mood; } const dx = worn ? clamp(Q.px.v * 0.05, -26, 26) : clamp(p.x - Q.lx(t, p.x), -26, 26) * jig, dy = worn ? clamp(Q.py.v * 0.05, -26, 26) : clamp(p.y - Q.ly(t, p.y), -26, 26) * jig, turned = s.moodT > 0.02 && s.moodT < 0.1 && TURNS[s.mood] ? 1 : 0;
    const heave = breath * -3.2, under = worn ? 0 : track(e, [[0, 0], [0.09, -20], [0.13, -14], [0.32, 470]]); let hand2 = null;
    if (e > 0.28) loaf(g, t, s, b, clamp((e - 0.28) / 0.34));
    if (worn) hand2 = sleeve(g, t, s, b, clamp((e - 0.6) / 0.4)); else if (under > 460) { g.restore(); return; }
    // ---- the mountain
    if (!worn) {
      if (under) g.translate(0, under); at(g, 104 + p.x * 0.6 + Math.sin(t * 0.55) * 7, -218 + heave * 1.6 + p.y * 0.7, 0.05 + Math.sin(t * 0.55) * 0.012, 1.22 + p.mouth.open * 0.0012, () => Q.shadow.fill(g, C.ink));
      g.save(); g.translate(0, heave); Q.body.draw(g, C.deep, C.ink); Q.body.within(g, () => Q.bodySh.fill(g, C.ink)); g.restore();
      at(g, -196, -146 + heave, -0.1, 0.94, () => Q.tag.draw(g));
    }
    // ---- the face at the top of it
    const chewing = p.chew * (1 - see), ch = t * 3.1, side = Math.sin(ch) * chewing, bite = Math.max(0, Math.sin(ch * 2)) * chewing, scared = e2 * (s.mood === 'dying' ? 0.2 : s.mood === 'hurt' || s.mood === 'crossed' ? 0 : 1);
    const size = worn ? hand2.k : 0.95 * p.size * (1 + see * 0.12 - blow * 0.04), hx = worn ? hand2.x : p.x, hy = worn ? hand2.y : -200 + p.y + heave * 0.8 + see * 16;
    g.save(); g.translate(hx, hy); g.rotate(worn ? hand2.a : p.turn * (1 - see) + Math.sin(t * 0.55) * 0.018); g.scale(size, size);
    const wob = (0.25 + p.jowl + blow * 1.4) * jig, drop = Math.max(0, p.mouth.open + s.talk * 12 - 10) * 0.7, flab = (x, y, o) => { const k = clamp((y - 6) / 110), w = Math.sin(t * 13 - y * 0.03 + (x > 0 ? 1.4 : 0)) * wob * 4.6 * k, c = Math.exp(-((y - 78) * (y - 78)) / 2600); o[0] = x + (w + p.puff * 58 * c * clamp(Math.abs(x) / 60)) * Math.sign(x) + side * 13 * c + (x * side > 0 ? side * 9 * c : 0) - dx * 0.62 * k; o[1] = y - dy * 0.5 * k + drop * smooth(70, 150, y) + Math.sin(t * 0.95 - 0.7) * 2 * k + bite * 5 * k; };
    Q.collar.draw(g, C.pale, C.ink); Q.piping.fill(g, C.deep); dot(g, 1, 193, 8.4, 8.4, C.ink); dot(g, 0, 192, 5, 5, C.hot);
    // hair, and what holds it
    const loose = Math.max(p.pops, e2 * 0.7); (worn ? Q.wild : Q.hair).draw(g, C.accent, C.ink); if (!worn) { Q.hair.within(g, () => Q.hairSh.fill(g, C.ink)); Q.hairLn.fill(g, C.ink); }
    [[-66, -100, -0.5], [0, -122, 0.02], [68, -100, 0.52]].forEach(([x, y, r], i) => at(g, x * (1 + loose * 0.24) - dx * 0.35, y - dy * 0.4 - loose * (10 + 8 * Math.abs(Math.sin(t * 9 + i * 2))), r + loose * Math.sin(t * 8 + i) * 0.3, 0.92, () => Q.curler.draw(g)));
    if (!worn) at(g, p.net[0] - dx * 0.3, p.net[1] - dy * 0.35, p.net[2] - dx * 0.004, 1, () => Q.net.draw(g, C.ink, C.pale));
    if (p.steam > 0.3) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (t * 1.7 + i / 3) % 1; dot(g, d * (112 + u * 96), -6 - u * 34 + i * 4, 6 + u * 20 * (1 - u * 0.5) + 3, 5 + u * 17 * (1 - u * 0.5) + 3, C.ink); dot(g, d * (112 + u * 96), -6 - u * 34 + i * 4, 6 + u * 20 * (1 - u * 0.5), 5 + u * 17 * (1 - u * 0.5), C.pale); }
    Q.head.draw(g, C.pale, C.ink, flab); Q.head.within(g, () => { Q.dark.fill(g, C.ink, flab); Q.darkFe.fill(g, C.ink, flab); }, flab); Q.folds.fill(g, C.ink, flab); Q.brows.fill(g, C.ink);
    // eyes
    const lk = Q.look(s, t, hx, hy), pot2 = scared * (b && b.page ? 0 : smooth(-0.3, -0.1, Math.sin(t * 1.3))), look = { x: lerp(lerp(lerp(lk.x, p.lead[0], p.lead[2]), 0, see), -0.95, pot2), y: lerp(lerp(lerp(lk.y, p.lead[1], p.lead[2]), 0.3, see), -0.55, pot2) }, shut = see > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(turned, F.blink(t, 5.2), blow > 0.45 && s.mood !== 'dying' ? 0.75 : 0), big = clamp(p.specs) * 0.22, paint = { lid: C.deep, white: C.pale, ink: C.ink, iris: C.hot, skin: C.pale, liner: 1.15, lashes: true };
    for (const [i, d] of [[0, -1], [1, 1]]) {
      shutter(g, d, { x: d * 47, y: 0, r: 30 * (1 + big), cross: p.cross, top: Math.max(lerp(lerp(p.top[i], -0.05, see), Math.min(p.top[i], 0.1), scared), shut), ang: lerp(p.ang[i] * (1 - see), -0.22, scared), look, pupil: p.pupil * (1 - scared * 0.4 - see * 0.35), bot: p.bot[i] * (1 - scared), wide: Math.max(p.wide, scared * 0.6, see * 0.5) }, paint);
      line(g, [[d * 20, 40, 0.8], [d * 48, 48, 4.4], [d * 84, 34, 0.8]], C.ink);
      const up = lerp(p.brow[i], 26, scared) + see * 16, an = scared * 12 - p.ang[i] * 26; line(g, [[d * 16, -44 - up * 0.7 - an, 1.4], [d * 44, -58 - up, 5.6], [d * 74, -50 - up * 0.9 + an * 0.4, 4], [d * 92, -34 - up * 0.6 + an * 0.6, 0.8]], C.ink);       // drawn on, both of them
    }
    Q.nose.draw(g, C.pale, C.ink); Q.nose.within(g, () => Q.noseSh.fill(g, C.ink)); dot(g, -14, 68, 6, 3.6, C.ink, 0.2); line(g, [[-26, 28, 0.6], [-30, 44, 4], [-24, 56, 0.6]], C.ink);
    dot(g, -86, 82, 5.4, 5.4, C.ink);
    // mouth
    const m = { ...p.mouth }; m.open += s.talk * 15 * Math.abs(Math.sin(t * 9)) + bite * 5; m.l += side * 7; m.r -= side * 7; if (see) { m.l = lerp(m.l, -21, see); m.r = lerp(m.r, -24, see); m.w += 16 * see; m.top += 4 * see; m.open += 20 * see; m.grit = Math.max(m.grit, see); } if (worn && m.grit > 0.5 && !s.talk) m.open += Math.sin(t * 25) * 1.6 * jig;
    g.save(); g.translate(side * 12, 112 + bite * 3); lips(g, m); if (!worn && m.open < 24) { at(g, m.w * 0.86, m.r * 0.6 + 2, 0.5 + side * 0.24, 1, () => { line(g, [[0, 0, 8], [40, -6, 6]], C.ink); line(g, [[0, 0, 3.6], [38, -5.6, 1.6]], C.accent); }); } g.restore();
    if (worn) drool(g, t, s, m, b);
    // her glasses live on a chain so that they can never leave
    const sy = p.specs > 0 ? lerp(-58, 8, p.specs) : -58 + p.specs * 40; for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { const u = i / 8, x = d * lerp(94, 146, Math.sin(u * Math.PI * 0.6)) - dx * 0.9 * Math.sin(u * Math.PI), y = lerp(sy - 24, 118, u) + Math.sin(u * Math.PI) * (14 - dy * 0.7) + Math.sin(t * 1.9 + u * 4) * 2.4; dot(g, x, y, 5.4, 5.4, C.ink); dot(g, x, y, 3, 3, C.accent); }
    at(g, 0, sy, p.specs < 0 ? p.specs * 0.3 : 0.02, 0.98, () => Q.specs.draw(g));
    if (Math.max(p.sweat, scared) > 0.15) for (let i = 0; i < 5; i++) { const u = (t * 1.2 + i * 0.2) % 1, d = i % 2 ? 1 : -1; F.drop(g, d * (104 + u * 46), -30 - i * 7 + u * u * 110, 8.4 * (1 - u * 0.55), d > 0 ? 1.1 : 2.04, C.pale, C.ink); }
    if (p.bite < 0.05) Q.out = false; else if (!Q.out) { Q.out = true; Q.outs = (Q.outs || 0) + 1; }
    if (p.bite > 0.05) { const u = 0.2 * clamp(s.moodT / 0.06) + Math.max(0, s.moodT - 0.32), b = p.bite, on = s.mood === 'hurt'; morsel(g, t, 12 + 480 * b * u, 118 - 250 * b * u + 340 * u * u * (on ? 1 : b), on ? 0.24 * Math.sin(t * 29) * jig + Math.max(0, u - 0.2) * 6 : 0, (0.4 + 1.1 * b) * clamp(b * 4), side * 12, 112 + p.mouth.open * 0.5); }        // and in she goes with it again
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-47, 0, 31], [47, 0, 31]], mouth: [side * 12, 108 + m.top, Math.max(34, m.w)], chin: [0, 164 + drop], brow: [0, -78, 62], top: [0, -104, 92, 74], k: 1.25, own: MOULD });
    g.restore();
    if (!worn) rightArm(g, t, s, p);
    g.restore();
    if (p.shutter > 0.01) shutterDown(g, p.shutter, t);
  }
  /* a woman like that should have a jelly on her head */
  const MOULD = { horns: [{ on: 'top', s: ['=-.86,.36,1.1! -.9,-.02,1 -.7,-.12,1! -.66,-.42,1 -.46,-.5,1! -.3,-.76,1 0,-.8,1.1 .3,-.76,1 .46,-.5,1! .66,-.42,1 .7,-.12,1! .9,-.02,1 .86,.36,1.1! 0,.48,1.1 -.88,.35,1!', '-.44,-.46,.8 -.36,0,.9 -.4,.38,.7', '0,-.76,.8 .02,-.2,.9 0,.42,.7', '.44,-.46,.8 .38,0,.9 .42,.38,.7', '-1.24,.44,1 0,.62,1.3 1.24,.42,1'], drip: [[0, 0.5, 26], [4, 0.72, 34]] }] };

  /* she used to have a mind of her own. b: what the hand inside her is doing */
  function glove(p, b) { return { ...p, x: 0, y: 0, turn: 0, size: 1, chew: 0, net: [0, 0, 0], specs: b.m[1] < 0 ? 0 : p.specs * 0.5, puff: b.puff, cross: Math.max(p.cross, b.cross), lid: 0, bot: [0, 0], brow: [26, 26], pupil: 0.15, wide: 0.7, mouth: { w: b.m[0], l: b.m[1], r: b.m[1], top: -b.puff * 4, open: b.m[2], grit: b.m[3] } }; }
  /* its right arm, up to the wrist, and then her: a frock with nobody in it, and two sleeves with nothing in them. returns where her head sits */
  function sleeve(g, t, s, b, k) {
    const jig = s.calm ? 0 : 1, up = outBack(clamp(k)), limp = s.mood === 'idle' ? stare(t, s) : 0; if (s.mood !== Q.wore) { if (s.moodT > 0.2) for (const f of [Q.px, Q.py, Q.pr, Q.sl, Q.sr]) f.cut(); Q.wore = s.mood; }          // a still picture has no time to settle
    const x = Q.px(t, 98 + b.her[0] + Math.sin(t * 0.9) * 4 + 6 * limp), y = Q.py(t, -246 + b.her[1] + Math.sin(t * 1.3 + 0.8) * 4 + 16 * limp) + (1 - up) * 420, k0 = 0.57 * b.big, vx = clamp(Q.px.v / 900, -0.5, 0.5), a = Q.pr(t, b.turn + Math.sin(t * 0.7) * 0.03 + 0.34 * limp) + vx * 0.5 + Math.sin(t * 31) * 0.012 * jig, c = Math.cos(a), d = Math.sin(a), P2 = (u, v) => [x + (u * c - v * d) * k0, y + (u * d + v * c) * k0];
    const w = P2(0, 330), ex = lerp(262, w[0], 0.12), ey = lerp(26, w[1], 0.1);
    tube(g, [[480, 96, 200], [ex + 86, ey + 24, 164], [ex, ey, 138], [lerp(ex, w[0], 0.55), lerp(ey, w[1], 0.4) + 6, 118], [w[0] + 9, w[1] + 16, 104 * b.big], [...P2(0, 200), 88 * b.big]], C.hot, { w: [4, 10], shade: 1.4, ink: C.ink, blunt: 0.6, inside: under });
    const hx = lerp(ex, w[0], 0.34), hy = lerp(ey, w[1], 0.26) - 15; at(g, hx, hy, 0.1, 1.2, () => Q.loafat.draw(g, C.pale, C.ink)); at(g, hx, hy + 8, -0.1, 0.94, () => { shapeOf(g, [[-34, -10], [34, -12], [30, -3], [35, 7], [-33, 8], [-28, -1]], C.ink); shapeOf(g, [[-29, -7.5], [29, -9], [26, -2.5], [29, 4.5], [-28, 5.5], [-24, -1]], C.accent); hand(g, 'LADY', 0, -1.4, 14, -0.02, C.ink, 'Display'); });       // it was the other way round before
    const fly = clamp(-Q.py.v / 700, -0.7, 0.7) + Math.sin(t * 2.3) * 0.06, L2 = Q.sl(t, b.sl[0] + fly + vx), R2 = Q.sr(t, b.sl[1] + fly - vx), wag = (v) => Math.sin(t * 2.1 + v * 0.02) * 5 + vx * 26;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(k0, k0);
    for (const [q, r] of [[-1, L2], [1, R2]]) { const sx = q * 92, sy = 196, m = r * 0.6 + 0.1, l1 = 62, l2 = 74, mx = sx + q * Math.cos(m) * l1, my = sy + Math.sin(m) * l1, ez = r * 1.25 + 0.1, tx = mx + q * Math.cos(ez) * l2, ty = my + Math.sin(ez) * l2; tube(g, [[q * 40, 190, 70], [sx, sy, 72], [mx, my, 70], [tx, ty, 84]], C.deep, { w: [5, 12], ink: C.ink, blunt: 0.16, inside: (h, S, N) => F.combed(h, S, N, 0.1, C.ink, 4) }); at(g, tx, ty, Math.atan2(ty - my, tx - mx), 1, () => { dot(g, 2, 0, 22, 53, C.ink); dot(g, 2, 0, 16, 46, C.pale); dot(g, 6, 0, 11, 35, C.ink); }); }
    const skirt = (e) => { g.beginPath(); g.moveTo(-74 - e, 176); g.quadraticCurveTo(-78 - e, 250, -104 - e + wag(0), 330 + e); for (let i = 0; i < 6; i++) g.quadraticCurveTo(-86 + i * 34.6 + wag(i * 40), 352 + e + (i % 2) * 5, -69.4 + i * 34.6 + wag(i * 40), 330 + e); g.lineTo(104 + e + wag(200), 330); g.quadraticCurveTo(80 + e, 250, 76 + e, 176); g.closePath(); };
    skirt(9); g.fillStyle = C.ink; g.fill(); skirt(0); g.save(); g.clip(); shapeOf(g, [[22, 170], [44, 250], [34, 300], [62, 370], [-160, 370], [-130, 170]], C.deep); line(g, [[-50, 236, 1], [-60, 280, 8], [-74, 330, 1]], C.ink); line(g, [[-14, 246, 1], [-16, 290, 6], [-22, 326, 1]], C.ink);
    g.beginPath(); g.moveTo(-140, 306); g.quadraticCurveTo(0, 330, 150, 304); g.lineTo(150, 390); g.lineTo(-140, 390); g.closePath(); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill(); g.restore(); g.restore();
    Q.spout = P2(0, 128); return { x, y, a, k: k0, limp };
  }
  /* the dark side of an arm that turns a corner: always the same edge, with fur */
  const under = (g, S, N) => { const n = S.length, to = (i, k) => g.lineTo(S[i][0] + N[i][0] * k * S[i][2], S[i][1] + N[i][1] * k * S[i][2]); g.fillStyle = C.ink; g.beginPath(); for (let i = 0; i < n; i++) { const w = 0.2 + 0.04 * F.hash(i * 7); to(i, -w); if (i % 2 && i < n - 1) to(i, -w + 0.05 + 0.16 * F.hash(i * 13)); } for (let i = n - 1; i >= 0; i--) to(i, -0.8); g.closePath(); g.fill(); };
  /* what is in her cheeks, before and after */
  function drool(g, t, s, m, b) {
    if (b.puff > 0.35) for (let i = 0; i < 2; i++) { const u = (t * 1.3 + i * 0.5) % 1, x = (i ? 1 : -1) * (m.w + 3), y = 112 + m.l; line(g, [[x, y, 11], [x + (i ? 5 : -5), y + 26 + u * 22, 13]], C.ink); line(g, [[x, y, 5], [x + (i ? 5 : -5), y + 26 + u * 22, 7]], C.accent); }
  }
  /* and there it goes: out of her, over the edge, on to your page. The front of it falls, it runs for a third of a second, then the end of it falls */
  function gush(g, t, mt) {
    const [x0, yy] = Q.spout, y0 = yy + 4, x1 = x0 - 6, y1 = 34, a = clamp((mt - 0.21) / 0.12), b = clamp((mt - 0.56) / 0.17), land = clamp((mt - 0.32) / 0.12), gone = clamp((mt - 0.7) / 0.22); if (mt < 0.21 || gone >= 1) return;
    if (land > 0) { const r = 58 * outBack(land) * (1 - inCubic(gone)); glob(g, x1 + 4, y1 + 6, r, t, 5, GRAVY, 0.84, 3); for (let i = 0; i < 9; i++) { const u = (mt - 0.32) * 2.6 - (i % 3) * 0.14, an = -0.24 - i * 0.33, v = 60 + 74 * Math.abs(F.hash(i * 7)), z = (10 - i * 0.5) * (1 - u); if (u < 0 || z < 1.4) continue; const x = x1 + Math.cos(an) * (34 + v * u), y = y1 + Math.sin(an) * (12 + v * u) + 96 * u * u; dot(g, x, y, z + 3, z + 3, C.ink); dot(g, x, y, z, z, i % 3 ? C.accent : C.deep); } }
    if (b >= 1) return; const n = 9, from = b * b, to = a * a, q = Array.from({ length: n + 1 }, (_, i) => { const u = lerp(from, to, i / n); return [lerp(x0, x1, u) + Math.sin(u * 6 - t * 21) * 3.4 * u, lerp(y0, y1, u), (34 - 26 * u + 40 * u * u) * (1 + 0.13 * Math.sin(u * 14 - t * 33)) * (1 - 0.5 * b * (1 - i / n))]; });
    line(g, q.map((p) => [p[0], p[1], p[2] + 11]), C.ink); line(g, q, C.accent); line(g, q.map((p) => [p[0] + p[2] * 0.27, p[1], p[2] * 0.3]), C.deep); line(g, q.map((p, i) => [p[0] - p[2] * 0.26, p[1], i === 0 || i === n ? 0.6 : 3.6]), C.pale);
    for (let i = 0; i < 4; i++) { const u = (t * 2.6 + i * 0.27) % 1; if (u < from + 0.06 || u > to - 0.06) continue; const p = q[Math.round((u - from) / (to - from) * n)]; dot(g, p[0] + (i % 2 ? 4 : -3), p[1], 5.4, 5.4, C.ink); dot(g, p[0] + (i % 2 ? 4 : -3) - 0.6, p[1] - 0.6, 3.4, 3.4, C.pale); }        // peas, along for the ride
  }
  /* now and then it stops, leans in and looks at you. what is on its hand goes limp */
  const stare = (t, s) => (s.mood === 'idle' && !s.calm ? F.beat(t, 8.9, 3.1, 0.2, 0.14, 2.2) : 0);

  /* ================================================================ THE MEATLOAF
     It has her hairnet on. Local space: 0,0 between its eyes. k 0..1 how far it has got up, b its pose */
  function loaf(g, t, s, b, k) {
    const m = s.mood, mt = s.moodT, rise = outBack(clamp(k)), jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, breath = Math.sin(t * 1.3), end = m === 'dying' ? smooth(0.06, 1.5, mt) : 0, near = stare(t, s) * k;
    const gape = b.gape * (1 - near * 0.6) + s.talk * 5 + Math.max(0, breath) * 4, lean = b.lean + near * 0.05, x = -84 + b.x + near * 12 + noise1(t * 38, 9) * 12 * blow * jig, y = -262 + (1 - rise) * 430 + breath * 4 + b.y + near * 12;
    const flesh = (dx, dy, o) => { const u = clamp((dy + 150) / 380), w = Math.sin(t * 2.4 - dy * 0.016) * (5 + blow * 16) * (1 - u * 0.5); o[0] = dx * (1 + breath * 0.012 * u) + w; o[1] = dy + Math.sin(t * 2.4 + dx * 0.02) * 3 + (dy > 60 ? gape * 0.24 : 0); };
    const whole = () => {
      Q.loaf.draw(g, C.hot, C.ink, flesh); Q.loaf.within(g, () => { Q.crumb.fill(g, C.ink, flesh); Q.bits.fill(g, C.pale, flesh); Q.loafSh.fill(g, C.ink, flesh); Q.loafFe.fill(g, C.ink, flesh); Q.burnt.fill(g, C.ink, flesh); Q.burntFe.fill(g, C.ink, flesh); }, flesh); Q.glaze.draw(g, C.accent, C.ink, flesh);
      line(g, [[-140, -92, 1], [-96, -124, 8], [-30, -134, 1]], C.pale); Q.loafNet.draw(g, C.ink, C.pale); for (const [cx, cy, r] of [[-92, -124, -0.5], [6, -144, 0], [100, -122, 0.5]]) at(g, cx, cy, r + Math.sin(t * 2 + cx) * 0.05, 0.9, () => Q.curler.draw(g));
      const sly = b.sly * (1 - near), lk = lerp(lerp(lerp(clamp((s.look.x - x) / 260, -1, 1), b.lead[0], b.lead[2]), 0.95, sly), 0.1, near), ly = lerp(lerp(lerp(clamp((s.look.y - y) / 300, -1, 1), b.lead[1], b.lead[2]), 0.15, sly), 0.1, near), awake = near > 0.1 || m === 'crossed' || m === 'dread' ? 0 : 1, paint = { lid: C.hot, white: C.pale, ink: C.ink, iris: C.accent, skin: C.hot, liner: 1.3 }, blinkL = F.blink(t, 3.3), blinkR = F.blink(t, 4.7, 1);       // not at the same time. never at the same time
      const lid = (i, bl) => Math.max(m === 'hurt' || m === 'dying' || blow < 0.5 ? lerp(b.lid[i], -0.05, near) : 0.9, bl * awake), pu = b.pupil * (1 - near * 0.35), wide = Math.max(b.wide, near * 0.5), look = { x: lk, y: ly };
      shutter(g, -1, { x: -64, y: -8, r: 41, top: lid(0, blinkL), ang: 0.2 * (1 - b.cross), cross: b.cross, look, pupil: pu, wide, bot: 0 }, paint); shutter(g, 1, { x: 50, y: -20, r: 30, top: lid(1, blinkR), ang: 0.2 * (1 - b.cross), cross: b.cross, look: { x: lk * 0.8 + 0.2 * (1 - near), y: ly }, pupil: pu * 1.3, wide, bot: 0 }, paint);
      maw(g, t, -8, 62, 116, gape); if (b.bead > 0.1) for (const [i, bx, by] of [[0, -128, -46], [1, 96, -40]]) { const u = (t * 0.7 + i * 0.5) % 1; F.drop(g, bx + (i ? 1 : -1) * u * 8, by + u * u * 90, 13 * b.bead * (1 - u * 0.4), Math.PI / 2, C.pale, C.ink); }
      if (BT.Doodles && k > 0.6) BT.Doodles.draw(g, t, { eyes: [[-64, -8, 42], [50, -20, 32]], mouth: [-8, 58, 74], chin: [0, 120 + gape], brow: [-4, -76, 62], top: [6, -112, 100, 60], k: 1.5 });
    };
    g.save(); g.translate(x, y); g.rotate(-0.05 + lean + Math.sin(t * 0.8) * 0.02);
    if (end <= 0) whole(); else for (let i = 0; i < 4; i++) { const u = smooth(0, 1, clamp(end * 2.2 - i * 0.34)), l = -200 + i * 100; if (u > 0.98) continue; if (u < 0.002) { g.save(); g.beginPath(); g.rect(l - 1, -220, 420, 480); g.clip(); whole(); g.restore(); break; } g.save(); g.translate(l + 100, 210); g.rotate(-u * u * 1.35); g.translate(-l - 100 - u * 40, -210 + u * u * 110); g.beginPath(); g.rect(l - 1, -220, 102, 480); g.clip(); whole(); g.restore(); }        // sliced
    g.restore();
  }
  /* onions for teeth */
  function maw(g, t, x, y, w, open) {
    const n = 9, top = (u) => y + Math.sin(u * 5 + 1) * 4 - (1 - u * u) * -10 - Math.abs(u) * 16, low = (u) => top(u) + open * (1 - u * u * 0.75) + 4; const path = (k) => { g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; g.lineTo(x + u * (w + k), top(u) - k * (1 - Math.abs(u) * 0.5)); } for (let i = 14; i >= 0; i--) { const u = i / 7 - 1; g.lineTo(x + u * (w + k), low(u) + k * (1 - Math.abs(u) * 0.5)); } g.closePath(); };
    path(9); g.fillStyle = C.ink; g.fill(); if (open > 24) { g.save(); path(0); g.clip(); dot(g, x + 8, low(0) + 6, w * 0.52, open * 0.36, C.deep); g.restore(); }
    g.fillStyle = C.pale; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, h = (14 + 9 * F.hash(i * 5 + 2)) * Math.min(1, 0.45 + open / 40), b = w * 2 / n * 0.4; for (const [yy, d] of [[top(u), 1], [low(u), -1]]) { if (d < 0 && i % 2) continue; g.beginPath(); g.moveTo(x + u * w - b, yy - d * 2); g.lineTo(x + u * w + b, yy - d * 2); g.quadraticCurveTo(x + u * w + b * 0.8, yy + d * h, x + u * w, yy + d * h * 1.1); g.quadraticCurveTo(x + u * w - b * 0.8, yy + d * h, x + u * w - b, yy - d * 2); g.fill(); } }
    for (let i = 0; i < 2; i++) { const u = (t * 0.5 + i * 0.5) % 1, X = x + (i ? 60 : -40); if (open > 12) { F.drop(g, X, low(0.4) + u * u * 90, 7 * (1 - u * 0.4), Math.PI / 2, C.accent, C.ink); } }
  }

  function bossHand(g, t, s) {
    const p = Q.pose(s, t), e = risen(t, s), meat = e > 0.45, off = s.mood === 'dying' ? (meat ? smooth(0.9, 1.5, s.moodT) : smooth(30, 240, p.sink)) : e >= 1 ? 0 : meat ? 1 - inCubic(clamp((e - 0.5) / 0.16)) : smooth(0.06, 0.26, e); g.save(); if (p.sink) g.translate(0, p.sink * 0.4);
    pageHand(g, t, off ? { ...s, lift: Math.max(s.lift, off) } : s, p, meat); if (e > 0.02) { slam(g, clamp((e - 0.66) / 0.3)); if (e > 0.6 && s.mood === 'attack' && Q.spout) gush(g, t, s.moodT); g.restore(); return; }          // from here on she has only what it gives her
    if (p.over) { const l = ladle(t, p); drawLadle(g, t, l, p); mitt(g, t, l, SKIN); }
    else if (p.pour > 0.02) {                                           // the drop lets go, falls the length of her arm and lands on the edge of your page
      const l = ladle(t, p), q = l.s, big = clamp(p.pour * 1.6), x = l.bx - 50, y0 = l.by + 12, y1 = 8; if (q.hang > 0 && big > 0.9) { const u = q.hang, y = lerp(y0, y0 + 78, u * u); line(g, [[x + 7, y0 - 14, 26], [x, lerp(y0, y, 0.5), 17 - u * 7], [x, y, 20]], C.ink); line(g, [[x + 7, y0 - 14, 17], [x, lerp(y0, y, 0.5), 9 - u * 5], [x, y, 12]], C.accent); glob(g, x, y, 14 + 9 * u, t, 5, GRAVY, -0.3, 1); }
      if (q.live && q.fall < 1) glob(g, x, lerp(y0 + 78, y1, q.fall * q.fall), 22 * big, t, 5, GRAVY, -0.4, 1);
      if (q.fall >= 1 && q.splat < 1) { const k = q.splat, r = 34 * big * outBack(clamp(k * 9)) * (1 - inCubic(clamp((k - 0.55) / 0.45))); if (r > 3) { glob(g, x, y1 + 4, r, t, 5, GRAVY, 0.75, 2); for (let i = 0; i < 6; i++) { const a = -0.4 - i * 0.46, v = k * 9; if (v < 1) dot(g, x + Math.cos(a) * (20 + v * 50), y1 + Math.sin(a) * (10 + v * 54) + v * v * 26, 6 * (1 - v), 6 * (1 - v), C.ink); } } }
    }
    g.restore();
  }
  /* the desk noticed */
  function slam(g, k) { if (k <= 0 || k >= 1) return; const q = corner(74, 30); for (let i = 0; i < 9; i++) { const a = -0.7 + i * 0.36, r = 76 + 90 * (1 - (1 - k) * (1 - k)), l = (26 + 22 * F.hash(i * 5)) * (1 - k); for (const [w, c] of [[6, C.ink], [0, C.accent]]) line(g, [[q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.7, 2 + w], [q.x + Math.cos(a) * (r + l), q.y + Math.sin(a) * (r + l) * 0.7, 9 * (1 - k) + w], [q.x + Math.cos(a) * (r + l * 1.9), q.y + Math.sin(a) * (r + l * 1.9) * 0.7, 0.6 + w * 0.6]], c); } }
  /* she holds your page down the way she holds everything down. in phase two it is not her hand */
  function pageHand(g, t, s, p, meat) {
    if (s.lift > 0.985) return; const up = smooth(0, 1, s.lift), q = corner(104, -14), skin = meat ? MEAT : SKIN, tap = (i) => { const k = (t % 4.4) * 2.2 - i * 0.42; return p.grip < 0.5 && k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; }, breath = Math.sin(t * 0.95);
    at(g, q.x - up * 190, q.y - up * 250 - Math.sin(up * Math.PI) * 24 - breath, -0.5 * up, 1, () => {
      tube(g, [[-430, 2, 178], [-280, -30, 170], [-156, -48, 118]], skin.fill, { w: [4, 10], shade: 1.4, ink: C.ink, inside: (c, S, N) => { F.combed(c, S, N, -0.03, C.ink, 7); } });
      if (!meat) { tube(g, [[-430, -6, 196], [-330, -22, 188]], C.deep, { w: [4, 9], ink: C.ink, blunt: 0.2 }); tube(g, [[-344, -20, 200], [-318, -24, 196]], C.pale, { w: [4, 9], ink: C.ink, blunt: 0.2 }); }
      if (up < 0.3) for (let i = 0; i < 4; i++) dot(g, -76 + i * 43, 13, 25, 26 * (1 - up * 3), C.ink);
      for (let i = 0; i < 4; i++) { const x = -78 + i * 41, l = [44, 53, 51, 40][i] + p.grip * 4 + s.hurt * 5, k = tap(i) * 13 + up * 12; sausage(g, [[x, -40, 40], [x, 4 - k, 43], [x + (i - 1.5) * 3, l - 16 - k * 1.3, 36]], skin, { chip: i === 2 }); if (!meat && i === 0) at(g, x - 1, l - 33 - k, 0.12, 1, () => { shapeOf(g, [[-23, -9], [23, -9], [23, 10], [-23, 10]], C.ink); shapeOf(g, [[-20, -6], [20, -6], [20, 7], [-20, 7]], C.accent); shapeOf(g, [[-7, -6], [7, -6], [7, 7], [-7, 7]], C.pale); }); }        // a plaster, blue ones only, the sign says
      if (!meat && up < 0.9) { const x = 4, k = tap(2) * 13; line(g, [[x - 21, 8 - k, 9], [x, 15 - k, 11], [x + 21, 8 - k, 9]], C.ink); line(g, [[x - 19, 8 - k, 4.6], [x, 15 - k, 6], [x + 19, 8 - k, 4.6]], C.accent); }
      Q.back = Q.back || form('-176,-108 -112,-116 -34,-104 42,-72 78,-36 74,-8 56,6 38,-4! 26,10 6,13 -8,-2! -20,11 -40,13 -52,-2! -62,9 -84,9 -98,-4! -122,4 -176,-4', { w: [3, 8], shade: 1, seed: 95900 }); Q.back.draw(g, skin.fill, C.ink);
      for (const [x, y] of [[-90, -30], [-46, -26], [-4, -26], [36, -30]]) line(g, [[x - 9, y - 6, 0.8], [x, y + 1, 4.6], [x + 9, y - 6, 0.8]], C.ink);
      line(g, [[-160, -92, 1], [-104, -101, 6], [-44, -90, 1]], meat ? C.accent : C.ink); if (!meat) line(g, [[-160, -92, 0.8], [-104, -101, 0.8], [-44, -90, 0.8]], C.pale);
      if (meat) { Q.drool = Q.drool || form('-172,-112 -110,-120 -30,-108 44,-74 66,-46 50,-40! 30,-52 18,-20 6,-54! -22,-74 -40,-34 -54,-78! -84,-84 -100,-44 -116,-84! -140,-86 -172,-80', { w: [2.4, 6], seed: 95950 }); Q.drool.draw(g, C.accent, C.ink); }
    });
  }
  /* ================================================================ SPLAT  (page space)
     Telegraph: three places are laid. Whatever is on the square is on the plate.
     Attack: one heap leaves the ladle, comes apart in the air, lands, and then it eats. */
  const SPLAT = { dur: 1.34, leaves: 0.25, lands: 0.38, chomp: [0.62, 0.8], gone: 1.08 };
  const MUCK = () => GRAVY;                                            // same recipe in every room
  /* yellow, wide-rimmed and chipped, so that nobody takes it for a nought */
  function plate(g, x, y, r, tilt, near) {
    const ring = (a, b) => { g.beginPath(); g.ellipse(0, 0, a, a * 0.97, 0, 0, TAU); g.ellipse(0, 0, b, b * 0.97, 0, 0, TAU, true); }; at(g, x, y, tilt, 1, () => {
      ring(r + 3.4, r * 0.755); g.fillStyle = C.ink; g.fill(); ring(r, r * 0.815); g.fillStyle = C.accent; g.fill(); g.fillStyle = near ? C.hot : C.deep; g.beginPath();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = a + 0.26; g.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.97); g.lineTo(Math.cos(b) * r, Math.sin(b) * r * 0.97); g.lineTo(Math.cos(b) * r * 0.815, Math.sin(b) * r * 0.79); g.lineTo(Math.cos(a) * r * 0.815, Math.sin(a) * r * 0.79); g.closePath(); } g.fill();
    });
  }
  function cutlery(g, x, y, h, kind, turn) {
    at(g, x, y, turn, h / 50, () => { for (const [k, c] of [[5, C.ink], [0, C.pale]]) { g.fillStyle = c; g.beginPath(); if (kind) { g.moveTo(-2.4 - k / 2, 25 + k / 2); g.lineTo(-3 - k / 2, -25 - k / 2); g.quadraticCurveTo(7 + k / 2, -18, 5 + k / 2, 2); g.lineTo(3 + k / 2, 5); g.lineTo(3 + k / 2, 25 + k / 2); } else { g.moveTo(-2.4 - k / 2, 25 + k / 2); g.lineTo(-2.4 - k / 2, 2); g.lineTo(-8 - k / 2, -6); g.lineTo(-8 - k / 2, -25 - k / 2); if (!k) { for (const q of [-5, -1.5, 2, 5]) { g.lineTo(q, -25); g.lineTo(q, -10); g.lineTo(q + 1.6, -10); g.lineTo(q + 1.6, -25); } } g.lineTo(8 + k / 2, -25 - k / 2); g.lineTo(8 + k / 2, -6); g.lineTo(2.4 + k / 2, 2); g.lineTo(2.4 + k / 2, 25 + k / 2); } g.closePath(); g.fill(); } });
  }
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1;
    a.cells.forEach((c, i) => {
      const z = c.size, beat = (t * (near ? 1.7 : 0.7) + i * 0.33) % 1, hop = near ? Math.max(0, Math.sin(beat * TAU * 1.5)) * (beat < 0.67 ? 1 : 0) : 0, r = z * 0.5 + hop * 2;
      plate(g, c.x, c.y, r, near ? Math.sin(t * 19 + i) * 0.03 * hop : 0, near);
      const bang = near ? 0.9 - hop : 0; cutlery(g, c.x - z * 0.5, c.y + z * 0.04 - hop * 7, z * 0.62, 0, -0.08 - hop * 0.07); cutlery(g, c.x + z * 0.5, c.y + z * 0.04 - bang * 6, z * 0.62, 1, 0.08 + hop * 0.07);        // the table is laid. next turn they bang on it
      if (near) {
        const u = (t * 0.62 + i * 0.29) % 1, X = c.x + z * 0.05, len = z * (0.1 + 0.26 * smooth(0, 0.8, u)), top = c.y - z * 0.66, r2 = z * (0.07 + 0.06 * u); if (u < 0.86) { line(g, [[X, top - 7, z * 0.17], [X, top + len * 0.5, z * 0.09], [X, top + len, z * 0.1]], C.ink); line(g, [[X, top - 7, z * 0.11], [X, top + len * 0.5, z * 0.04], [X, top + len, z * 0.05]], C.accent); glob(g, X, top + len, r2, t, i, MUCK(), -0.3, 0); } else { const v = (u - 0.86) / 0.14; glob(g, X, lerp(top + len, c.y - z * 0.1, v * v), r2 * (1 - v * 0.6), t, i, MUCK(), -0.3, 0); }
      } else for (let k = 0; k < 2; k++) { const u = (t * 0.5 + k * 0.5 + i * 0.2) % 1, x = c.x + (k - 0.5) * z * 0.3, y = c.y - z * 0.34 - u * z * 0.4; line(g, [[x, y + 10, 0.4], [x + 4, y + 2, 4 * Math.sin(u * Math.PI)], [x - 2, y - 8, 0.4]], C.ink); }
    });
  }
  const spoon = () => { const m = change.k > 0.6 ? [58, -112] : [160, -86], q = Stage.sceneToScreen(m[0], m[1]);        // a ladle, and later on her mouth
     return Stage.screenToPage(q.x, q.y); };
  const attack = {
    dur: SPLAT.dur, hit: (SPLAT.lands + 0.01) / SPLAT.dur,
    draw(g, p, a) {
      const n = a.cells.length; if (!n) return; const t = p * SPLAT.dur, from = spoon(), calm = Stage.calm, muck = MUCK();
      a.cells.forEach((c, i) => {
        const z = c.size, sd = a.seed * 7 + i * 31, land = SPLAT.lands + (i % 3) * 0.03, u = t - land;
        if (u < 0) {
          const k = clamp(t / SPLAT.leaves), v = clamp((t - SPLAT.leaves) / (land - SPLAT.leaves)); plate(g, c.x, c.y, z * 0.5, Math.sin(t * 50) * 0.04, true); g.fillStyle = C.ink; g.beginPath(); g.ellipse(c.x, c.y + z * 0.06, z * 0.4 * v, z * 0.34 * v, 0, 0, TAU); g.fill();
          if (v > 0 && v < 1) { const x = lerp(from.x, c.x, v), y = lerp(from.y, c.y, v) - Math.sin(v * Math.PI) * 74, r = z * lerp(0.34, 0.5, Math.sin(v * Math.PI)); for (let j = 1; j < 4; j++) { const w = clamp(v - j * 0.1); glob(g, lerp(from.x, c.x, w) + F.hash(sd + j) * 16, lerp(from.y, c.y, w) - Math.sin(w * Math.PI) * 74, r * (0.5 - j * 0.1), t, j, muck, 0, 0); } glob(g, x, y, r, t * 3, i, muck, -0.15, 3); }
          if (k < 0.2) return; return;
        }
        const pop = u < 0.05 ? lerp(0.5, 1.28, u / 0.05) : lerp(1.28, 1, outBack(clamp((u - 0.05) / 0.16))), out = clamp((t - SPLAT.gone) / (SPLAT.dur - SPLAT.gone)), k = pop * (1 - out * out);
        // droplets, thrown flat and falling
        const Z = rnd(sd); for (let j = 0; j < 15; j++) { const b = Z() * TAU, v = Z.range(140, 470), life = Z.range(0.3, 0.62), r = Z.range(4, 11) * (1 - u / life), x = c.x + Math.cos(b) * v * u, y = c.y + Math.sin(b) * v * u * 0.8 + 560 * u * u; if (r < 1) continue; dot(g, x, y, r + 2.4, r + 2.4, C.ink); dot(g, x, y, r, r, j % 5 === 0 ? (c.mark === 'X' ? '#1729b4' : c.mark === 'O' ? '#d3231b' : C.pale) : j % 2 ? C.accent : C.deep); }
        if (k < 0.03) return;
        // it eats. twice, if there was something on the plate
        const eats = !!c.mark, bite = Math.max(...SPLAT.chomp.map((q) => 1 - clamp(Math.abs(t - q - (i % 3) * 0.04) / 0.075))), open = eats ? clamp((t - land - 0.1) / 0.1) * (1 - bite) * (t > 0.9 ? 1 - clamp((t - 0.9) / 0.06) : 1) : 0, sq = u < 0.1 ? 0.3 * (1 - u / 0.1) : bite * 0.22;
        at(g, c.x, c.y + out * z * 0.1, 0, k, () => {
          for (const [e, col] of [[4.4, C.ink], [0, C.accent]]) { g.fillStyle = col; g.beginPath(); for (let j = 0; j <= 26; j++) { const b = j / 26 * TAU, arm = j % 26 % 3 === 0 ? 0.58 + 0.1 * F.hash(sd + (j % 26) * 3) : 0.43; const x = Math.cos(b) * (z * arm + e) * (1 + sq), y = Math.sin(b) * (z * arm + e) * (1 - sq); if (j === 0) g.moveTo(x, y); else { const b2 = (j - 0.5) / 26 * TAU, q = 0.46; g.quadraticCurveTo(Math.cos(b2) * (z * q + e) * (1 + sq), Math.sin(b2) * (z * q + e) * (1 - sq), x, y); } } g.fill(); }
          g.fillStyle = C.deep; g.beginPath(); g.moveTo(-z * 0.42, z * 0.12); g.quadraticCurveTo(-z * 0.1, z * 0.36, z * 0.14, z * 0.22); g.quadraticCurveTo(z * 0.36, z * 0.08, z * 0.34, -z * 0.24); g.quadraticCurveTo(z * 0.56, z * 0.1, z * 0.26, z * 0.38); g.quadraticCurveTo(-z * 0.1, z * 0.52, -z * 0.42, z * 0.12); g.fill();
          line(g, [[-z * 0.33, -z * 0.08, 0.8], [-z * 0.22, -z * 0.3, z * 0.06], [0, -z * 0.36, 0.8]], C.pale);
          if (u > 0.09 && !(calm && out > 0)) {
            const ey = -z * 0.17, ex = z * 0.13, lids = t % 0.9 > 0.84 ? 0.2 : 1; for (const [x, r] of [[-ex, z * 0.115], [ex * 1.1, z * 0.09]]) { dot(g, x, ey, r + 3, r + 3, C.ink); dot(g, x, ey, r, r * lids, C.pale); dot(g, x + Math.sin(t * 5 + i) * r * 0.3, ey + r * 0.2, r * 0.44, r * 0.44 * lids, C.ink); }
            const mh = z * (0.03 + 0.2 * open), mw = z * 0.24; g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, z * 0.13, mw, mh + 2, 0, 0, TAU); g.fill();
            if (open > 0.3) { g.fillStyle = c.mark === 'X' ? '#1729b4' : c.mark === 'O' ? '#d3231b' : C.hot; g.fillRect(-z * 0.11, z * 0.11, z * 0.22, z * 0.05); g.fillStyle = C.pale; for (let j = 0; j < 4; j++) { const x = (j - 1.5) * mw * 0.42, w = mw * 0.17, h = Math.sqrt(1 - Math.pow((j - 1.5) * 0.42, 2)); g.beginPath(); g.moveTo(x - w, z * 0.13 - mh * h); g.lineTo(x + w, z * 0.13 - mh * h); g.lineTo(x, z * 0.13 - mh * h * 0.35); g.fill(); g.beginPath(); g.moveTo(x - w, z * 0.13 + mh * h); g.lineTo(x + w, z * 0.13 + mh * h); g.lineTo(x, z * 0.13 + mh * h * 0.35); g.fill(); } }
          }
        }, k);
        if (eats && bite > 0.3) for (const d of [-1, 1]) for (const e of [-1, 0, 1]) line(g, [[c.x + d * z * 0.56, c.y + z * 0.1 + e * 9, 0.6], [c.x + d * z * 0.64, c.y + z * 0.1 + e * 15, 5], [c.x + d * z * 0.74, c.y + z * 0.1 + e * 22, 0.6]], C.ink);
      });
    },
  };
  /* the twist: every third turn something comes loose from the ceiling. until then it gathers on the top edge of the page */
  function twist(g, t, a) {
    const muck = colour ? GRAVY : { fill: PAPER, shade: INK, ink: INK, hi: INK, pea: INK }, top = -Stage.view.pageH / 2 + 4;
    if (!a.cells.length) {
      const left = a.plan && a.plan.in ? a.plan.in : 2, k = left > 1 ? 0 : 1, x = a.x0 + a.size * a.cols - 30, len = 9 + k * 10 + Math.sin(t * (1.6 + k * 2)) * (1.5 + k * 2); shapeOf(g, [[x - 20, top - 2], [x + 20, top - 2], [x + 8, top + 5], [x + 4, top + len], [x - 4, top + len], [x - 8, top + 5]], INK); glob(g, x, top + len, 7 + k * 5, t, 2, muck, -0.25, 0); return;
    }
    a.cells.forEach((c) => {
      const z = c.size, u = (t * 0.75) % 1, sag = Math.sin(u * Math.PI), y = c.y - z * 0.2 + sag * z * 0.09, r = z * (0.17 + 0.04 * sag);
      g.lineCap = 'round'; g.setLineDash([8, 7]); g.lineDashOffset = -t * 22; g.lineWidth = 3.4; g.strokeStyle = INK; g.beginPath(); g.ellipse(c.x, c.y + z * 0.26, z * (0.34 - 0.03 * sag), z * 0.15, 0, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = INK; g.beginPath(); g.ellipse(c.x, c.y + z * 0.26, z * (0.1 + 0.07 * sag), z * (0.04 + 0.028 * sag), 0, 0, TAU); g.fill();
      line(g, [[c.x - 1, c.y - z * 0.5, z * 0.3], [c.x, lerp(c.y - z * 0.5, y, 0.5), z * 0.13], [c.x, y, z * 0.2]], INK); line(g, [[c.x - 1, c.y - z * 0.5, z * 0.22], [c.x, lerp(c.y - z * 0.5, y, 0.5), z * 0.07], [c.x, y, z * 0.12]], muck.fill); glob(g, c.x, y, r, t, 4, muck, -0.25, 0);
      const b = t % 2.7 < 0.12 ? 0.15 : 1; dot(g, c.x, y + r * 0.12, r * 0.46, r * 0.46 * b, INK); dot(g, c.x, y + r * 0.12, r * 0.46 - 2.2, (r * 0.46 - 2.2) * b, PAPER); dot(g, c.x, y + r * 0.26, r * 0.17, r * 0.17 * b, INK);        // it is looking where it will land
    });
  }

  /* ================================================================ */
  function build() {
    L = {}; buildRoom(); buildPatty(); buildKitchen(); buildLady();
    for (const k in L) if (k !== 'night' && k !== 'loud') L[k].paint();
    [...R.sprites, ...W.sprites, ...Q.sprites].forEach((s) => s.bake());
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...R.sprites, ...W.sprites, ...Q.sprites].forEach((s) => s.free());
    R = P = W = Q = L = null;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.lunch = {
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss, bossHand,
    telegraph, attack, twist, morphBeat,
  };
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: BT.Fx, everything that flies: ink, paper, candy, numbers, words, and one big effect per gadget.

   Drawn last on the canvas, over the opponent's hand. Positions come in page units (0,0 the middle of the page) unless
   space says 'screen' or 'scene', and are turned into screen pixels at birth, so nothing here follows the page around.
   Time runs at Board.speed. Flat shapes only: things shrink away, they never fade to a haze.

   Fx.draw(g, t, dt)
   Fx.gadget(id, {from, cells}) -> Promise    resolves at the moment of impact; Board.play calls it for you
   Fx.splash(x, y, {space, color, n, dir})    Fx.number(x, y, text, {size, color, space, dur, rise})
   Fx.word(x, y, text, {size, color, rank})   Fx.callout(text|null, tier, {lines, step, seed, rank, page})   null picks from the ladder
   Fx.slam(tier, {x, y, step})                Fx.damage(n, tier)      Fx.candy(from, to, n)   screen pixels
   Fx.scene({...})                            what kind of blow the next score is; src/game.js knows the whole turn and says so before each. See "how big"
   Fx.total(n)                                the sum of a chain, once, across the page     Fx.flying   a number is still on its way to their health
   Fx.silence(secs)                           an empty stage                                Fx.topic    what the page is about to talk about: ranks its words
   Fx.prime(trinketIds)                       paint the props of what the player owns ahead of time (Board.open does it when
                                              given {trinkets})     Fx.warm() one more letter or prop; Board.warm calls it
   Fx.clear() */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage;
  const { TAU, INK, clamp, lerp, outBack, outCubic, inCubic, rnd, noise1, brush, form, canvas } = Ink;
  const SHEET = '#f7f1e3', LIGHT = '#fffaf0', DARK = '#0b1470', BLUE = '#1729b4', BLUE_L = '#4058ea', RED = '#d3231b';

  let now = 0, bits = [], acts = [], queue = [], R = rnd(77);
  const last = {};
  const B = () => BT.Board, pal = () => (B() && B().state ? B().state.pal : { ink: INK, deep: INK, hot: INK, accent: LIGHT, pale: LIGHT, world: false });
  const V = () => Stage.view, U = () => V().p;                      // one page unit in pixels
  const at = (x, y, space) => (space === 'screen' ? { x, y } : space === 'scene' ? Stage.sceneToScreen(x, y) : Stage.pageToScreen(x, y));
  const later = (s, fn) => queue.push({ t: now + s, fn });
  const wait = (s) => new Promise((ok) => queue.push({ t: now + s, fn: ok, wait: true }));
  const act = (dur, draw, o = {}) => { const a = Object.assign({ t0: now + (o.delay || 0), dur, draw }, o); acts.push(a); return a; };
  /* out of the way: it is squashed flat where it stands (a.x, a.y), whatever it was in the middle of */
  function cut(a, secs = 0.06) { if (a.quit && a.t0 + a.dur <= now + secs) return; if (a.t0 > now) { a.t0 = -9; a.dur = 0; return; } a.full = a.full || a.dur; a.dur = Math.min(a.dur, now - a.t0 + secs); a.quit = secs; }
  const sfx = (id, o) => { if (B() && B().sound && BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };
  const lit = () => (pal().world ? pal().accent : LIGHT);

  // ================================================================ particles
  /* kinds: ink (a drop, stretched along its flight), scrap (torn paper), puff (dust, outlined), bub (rises and pops),
     crumb (eraser), spark (a hard little star), candy */
  const CAP = 260;
  function bit(o) { if (bits.length >= CAP) bits.splice(0, bits.length - CAP + 1); o.t0 = now + (o.delay || 0); bits.push(o); }
  const many = (n) => Math.max(1, Math.round(n * (Stage.calm ? 0.5 : 1) * ((Stage.extras && Stage.extras.spray) || 1)));      // a phone out of breath throws fewer drops

  function burst(x, y, o = {}) {
    const p = at(x, y, o.space), n = many(o.n || 10), v = (o.speed || 220) * (o.space === 'screen' ? 1 : U()), dir = o.dir, sp = o.spread || (dir === undefined ? TAU : 1.1);
    for (let i = 0; i < n; i++) { const a = dir === undefined ? i / n * TAU + R.range(-0.3, 0.3) : dir + (R() - 0.5) * sp, s = v * (0.35 + R() * 0.95); bit({ k: 'ink', x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.25, g: 900, r: (o.size || 6) * (0.35 + Math.pow(R(), 2)), life: 0.3 + R() * 0.35, color: o.color || BLUE }); }
  }
  /* a wet hit: drops, plus a splat that stays a beat and runs */
  function splash(x, y, o = {}) {
    const p = at(x, y, o.space), color = o.color || BLUE, size = o.size || 46;
    burst(p.x, p.y, { space: 'screen', n: o.n || 14, color, dir: o.dir, spread: 2.2, speed: 380, size: 8 });
    act(o.dur || 0.55, (g, u) => splat(g, p.x, p.y, size * (u < 0.12 ? outBack(u / 0.12) : 1 - inCubic(clamp((u - 0.45) / 0.55))), color, (o.seed || R() * 9) | 0, u), { under: true, y: p.y });
  }
  function flecks(x, y, o = {}) { const p = at(x, y); for (let i = 0; i < many(o.n || 4); i++) { const a = R() * TAU, s = (90 + R() * 160) * U(); bit({ k: 'ink', x: p.x + Math.cos(a) * 14 * U(), y: p.y + Math.sin(a) * 14 * U(), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 700, r: 1.4 + R() * 2.4, life: 0.22 + R() * 0.2, color: o.color || BLUE }); } }
  /* one grain of whatever is being rubbed off, blown to the right */
  function crumbs(x, y, color) { const p = at(x, y); bit({ k: 'crumb', x: p.x, y: p.y, vx: 160 + R() * 260, vy: R.range(-120, 40), g: 300, r: 1.4 + R() * 2.4, rot: R() * 6, vr: 9, life: 0.3 + R() * 0.25, color }); }
  function scraps(x, y, n, color = SHEET) { const p = at(x, y); for (let i = 0; i < many(n); i++) { const a = R() * TAU, s = (120 + R() * 260) * U(); bit({ k: 'scrap', x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 200, g: 760, drag: 1.6, r: 4 + R() * 7, rot: R() * 6, vr: R.range(-12, 12), life: 0.6 + R() * 0.5, color }); } }
  function dust(x, y, n) { const p = at(x, y); for (let i = 0; i < many(n); i++) { const a = -Math.PI * R(), s = 30 + R() * 80; bit({ k: 'puff', x: p.x + R.range(-14, 14), y: p.y + R.range(-3, 3), vx: Math.cos(a) * s * 1.6, vy: Math.sin(a) * s * 0.6, g: -40, drag: 3, r: 3.5 + R() * 5.5, life: 0.28 + R() * 0.24, color: LIGHT }); } }
  function bubbles(x, y, n) { const p = at(x, y); for (let i = 0; i < many(n); i++) bit({ k: 'bub', x: p.x + R.range(-24, 24) * U(), y: p.y + R.range(-14, 24) * U(), vx: R.range(-20, 20), vy: -50 - R() * 90, g: -60, r: 3 + R() * 6, life: 0.4 + R() * 0.4, delay: R() * 0.2, color: lit() }); }
  function sparks(x, y, n, color, o = {}) { const p = at(x, y, o.space); for (let i = 0; i < many(n); i++) { const a = R() * TAU, s = (o.speed || 300) * (0.4 + R()); bit({ k: 'spark', x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 4, g: 0, r: 4 + R() * 7, rot: R() * 3, life: 0.2 + R() * 0.24, color }); } }

  function drawBits(g, dt) {
    if (!bits.length) return;
    const drops = new Map(); let dead = false;
    for (const b of bits) {
      const age = now - b.t0; if (age < 0) continue; if (age >= b.life) { b.dead = dead = true; continue; }
      b.vy += (b.g || 0) * dt; if (b.drag) { const d = Math.max(0, 1 - b.drag * dt); b.vx *= d; b.vy *= d; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.vr) b.rot += b.vr * dt;
      const z = 1 - Math.pow(age / b.life, 2.2);
      if (b.k === 'ink') { let l = drops.get(b.color); if (!l) drops.set(b.color, l = []); l.push(b, z); continue; }
      if (b.k === 'crumb') { let l = drops.get(b.color); if (!l) drops.set(b.color, l = []); l.push(b, z); continue; }
      if (b.k === 'scrap') { const c = Math.cos(b.rot), s = Math.sin(b.rot), f = Math.cos(b.rot * 1.7), r = b.r * Math.min(1, z * 2); g.beginPath(); for (const [x, y] of [[-1, -0.7], [0.8, -0.9], [1, 0.6], [-0.7, 0.9]]) { const X = x * r, Y = y * r * f; g.lineTo(b.x + X * c - Y * s, b.y + X * s + Y * c); } g.closePath(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = f > 0 ? b.color : '#d8ccb2'; g.fill(); continue; }
      if (b.k === 'puff' || b.k === 'bub') { const r = b.r * (b.k === 'bub' ? (z < 0.25 ? 1.5 : 1) : Math.min(1, z * 1.6) * (1 + (1 - z) * 0.7)); g.beginPath(); g.arc(b.x, b.y, r, 0, TAU); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); if (b.k === 'puff' || z >= 0.25) { g.fillStyle = b.color; g.fill(); } continue; }
      if (b.k === 'spark') { const r = b.r * z; g.beginPath(); for (let i = 0; i < 8; i++) { const a = b.rot + i * TAU / 8, q = i % 2 ? r * 0.28 : r; g.lineTo(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q); } g.closePath(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = b.color; g.fill(); continue; }
      if (b.k === 'candy') { icon(g, 'candy', b.x, b.y, b.r * 2, b.rot); }
    }
    drops.forEach((l, color) => {                             // every drop of one colour is a single path
      g.fillStyle = color; g.beginPath();
      for (let i = 0; i < l.length; i += 2) {
        const b = l[i], r = b.r * l[i + 1], v = Math.hypot(b.vx, b.vy) || 1;
        if (b.k === 'crumb') { const c = Math.cos(b.rot) * r, s = Math.sin(b.rot) * r; g.moveTo(b.x - c - s * 0.5, b.y - s + c * 0.5); g.lineTo(b.x + c - s * 0.5, b.y + s + c * 0.5); g.lineTo(b.x + c + s * 0.5, b.y + s - c * 0.5); g.lineTo(b.x - c + s * 0.5, b.y - s - c * 0.5); g.closePath(); continue; }
        const st = 1 + Math.min(2.4, v / 260), dx = b.vx / v, dy = b.vy / v, tx = b.x - dx * r * st * 1.7, ty = b.y - dy * r * st * 1.7;
        g.moveTo(tx, ty); g.quadraticCurveTo(b.x - dy * r * 1.25, b.y + dx * r * 1.25, b.x + dx * r, b.y + dy * r); g.quadraticCurveTo(b.x + dy * r * 1.25, b.y - dx * r * 1.25, tx, ty);
      }
      g.fill();
    });
    if (dead) bits = bits.filter((b) => !b.dead);
  }

  // ---------------------------------------------------------------- shapes
  const splats = [];
  function splat(g, x, y, r, color, seed = 0, run = 0) {
    if (r <= 0.5) return; const id = ((seed % 5) + 5) % 5;
    if (!splats[id]) {
      const Q = rnd(500 + id * 9), p = new Path2D(), n = 17;
      const ring = []; for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU, out = i % 2 ? Q.range(0.52, 0.72) : (Q() < 0.45 ? Q.range(1.0, 1.35) : Q.range(0.74, 0.92)); ring.push([Math.cos(a) * out, Math.sin(a) * out, i % 2]); }
      p.moveTo((ring[0][0] + ring[1][0]) / 2, (ring[0][1] + ring[1][1]) / 2);
      for (let i = 1; i <= ring.length; i++) { const a = ring[i % ring.length], b = ring[(i + 1) % ring.length]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      for (let i = 0; i < 7; i++) { const a = Q() * TAU, d = Q.range(1.15, 1.75), s = Q.range(0.03, 0.12); p.moveTo(Math.cos(a) * d + s, Math.sin(a) * d); p.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, TAU); }
      splats[id] = p;
    }
    g.save(); g.translate(x, y); g.fillStyle = color; if (run > 0) for (let i = 0; i < 3; i++) { const X = (i - 1) * r * 0.42 + r * 0.1 * (seed % 3 - 1), l = r * (0.6 + 0.5 * ((i * 7 + seed) % 3)) * Math.min(1, run * 1.6); g.beginPath(); g.moveTo(X - r * 0.1, 0); g.lineTo(X + r * 0.1, 0); g.lineTo(X + r * 0.05, r * 0.5 + l); g.arc(X, r * 0.5 + l, r * 0.075, 0, Math.PI); g.fill(); }
    g.scale(r, r); g.rotate(seed); g.fill(splats[id]); g.restore();
  }
  /* a hard comic star: n points between two radii, redrawn rough every frame */
  function star(g, x, y, r0, r1, n, color, seed, rot = 0) {
    const Q = rnd(seed + 3); g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i + Q.range(-0.22, 0.22)) / n / 2 * TAU, r = i % 2 ? r0 * Q.range(0.85, 1.15) : r1 * Q.range(0.62, 1.2); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fillStyle = color; g.fill();
  }
  /* focus lines: ink rushing in from every edge toward the blow */
  function rush(g, x, y, k, color, seed) {
    const { W, H } = V(), Q = rnd(seed), far = Math.hypot(W, H), n = 46; g.fillStyle = color; g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i + Q.range(-0.4, 0.4)) / n * TAU, c = Math.cos(a), s = Math.sin(a), edge = Math.min(c > 0 ? (W - x) / c : c < 0 ? -x / c : 1e9, s > 0 ? (H - y) / s : s < 0 ? -y / s : 1e9), tip = edge - (30 + 190 * Math.pow(Q(), 1.6)) * k, w = Q.range(0.008, 0.05) * (0.4 + k);
      g.moveTo(x + c * tip, y + s * tip); g.lineTo(x + Math.cos(a - w) * far, y + Math.sin(a - w) * far); g.lineTo(x + Math.cos(a + w) * far, y + Math.sin(a + w) * far); g.closePath();
    }
    g.fill();
  }
  function icon(g, id, x, y, size, rot = 0, k = 1, flip = 1) {        // the player's own tools, borrowed from the shelf
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k * flip, k);
    if (BT.Icons) BT.Icons.draw(g, id, 0, 0, size, { palette: pal().world ? pal() : 'ink' }); else { g.fillStyle = LIGHT; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, size * 0.3, 0, TAU); g.fill(); g.stroke(); }
    g.restore();
  }

  // ================================================================ lettering
  /* One letter is two sprites: a fat ink backing and a dry-brushed face, kept apart so neighbours never cut into each
     other. Only three sizes are ever painted; everything between is scaled, so a slam never waits for lettering. */
  const glyphs = Ink.shelf(5e6), SIZES = [36, 60, 84]; let inked = 0, refill = 0;
  const step = (n, str) => (n > 68 ? 84 : n > 42 || /[A-Z]/.test(str) ? 60 : 36);
  function letter(ch, size, color) {
    const d = Math.min(V().dpr, size > 80 ? 1.5 : 2), id = ch + size + color; let s = glyphs.get(id);
    if (s && s.d >= d) return s; if (s) { const t = performance.now(); if (t - refill > 12) { refill = t; inked = 2; } if (inked-- <= 0) return s; }      // the picture got finer: the old letters will do until it is their turn
    const m = letter.c || (letter.c = canvas(1, 1).getContext('2d')); m.font = `${size}px Display`;
    const w = m.measureText(ch).width, pad = size * 0.3, h = size * 1.7, Q = rnd(ch.charCodeAt(0) * 7 + size), tilt = Q.range(-0.05, 0.05), c = canvas((w + pad * 2) * d, h * d), g = c.getContext('2d');
    g.scale(d, d); g.font = `${size}px Display`; g.translate(pad + w / 2, size * 0.85); g.rotate(tilt); g.transform(1, 0, -0.08, 1, 0, 0);
    if (!color) { g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = size * 0.26; g.strokeText(ch, -w / 2, size * 0.36); g.translate(size * 0.05, size * 0.09); g.strokeText(ch, -w / 2, size * 0.36); }
    else {
      g.fillStyle = color; g.fillText(ch, -w / 2, size * 0.36);
      if (size > 40) { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { const x = Q.range(-w * 0.35, w * 0.2), y = Q.range(-size * 0.2, size * 0.26), l = Q.range(size * 0.12, size * 0.4); g.save(); g.translate(x, y); g.rotate(-0.6); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, -size * 0.022, l, 0); g.quadraticCurveTo(l / 2, size * 0.022, 0, 0); g.fill(); g.restore(); } }
    }
    const q = color ? Ink.inkCut(c, Math.min(1.3, 0.3 + size * 0.012) * d) : Ink.crop(c); return glyphs.put(id, { cv: q.cv, d, w, px: pad - q.x / d, py: h / 2 - q.y / d, iw: q.cv.width / d, ih: q.cv.height / d });
  }
  const widths = new Map();
  function widthOf(str, size) { let w = 0; const m = widthOf.g || (widthOf.g = canvas(1, 1).getContext('2d')); for (const ch of str) { let k = widths.get(ch); if (k === undefined) { m.font = '100px Display'; widths.set(ch, k = m.measureText(ch).width / 100); } w += (k + 0.02) * size; } return w; }
  /* paint what a fight will need, one letter per call */
  const warmList = () => { const l = lit(), out = []; for (const ch of '0123456789+,.KMB×') for (const z of SIZES) for (const c of ['', SHEET, ...(z > 40 && l !== LIGHT ? [l] : [])]) out.push([ch, z, c]); for (const ch of 'ETAOINSRHLDCUMFPGWYBVKXQJZ!,') for (const c of ['', SHEET, ...(l !== LIGHT ? [l] : [])]) out.push([ch, 60, c]); return out; };
  let todo = null, todoFor = '', tools = [];
  const HELD = new Set(['fork', 'eraser', 'magnet', 'stamp', 'fountainPen', 'flask', 'principalsPhone', 'whoopee']);
  /* the trinkets this player owns, so their first use does not have to stop and paint the prop */
  function prime(ids) { tools = [...new Set((ids || []).filter((id) => HELD.has(id)))].concat('candy'); }
  function warm() {
    if (!V()) return false; const k = lit() + V().dpr; if (todoFor !== k) { todoFor = k; todo = warmList(); }
    if (tools.length && BT.Icons) { icon(canvas(8, 8).getContext('2d'), tools.pop(), 0, 0, 100 * V().dpr); return true; }
    while (todo.length) { const [ch, z, c] = todo.shift(), e = glyphs.get(ch + z + c); if (e && e.d >= Math.min(V().dpr, z > 80 ? 1.5 : 2)) continue; letter(ch, z, c); return true; }
    return false;
  }
  /* centred on x,y. pop(i, n) gives each letter {s, y, r} */
  function letters(g, str, x, y, size, color, edge, pop) {
    const z = step(size, str), k = size / z, n = str.length, list = []; let w = 0;
    for (const ch of str) { const s = letter(ch, z, color); list.push([ch, s, w + s.w / 2]); w += s.w + z * 0.02; }
    g.save(); g.translate(x, y); g.scale(k, k);
    for (const back of edge ? [true, false] : [false]) list.forEach(([ch, face, cx], i) => {
      const p = pop ? pop(i, n) : null; if (p && p.s <= 0) return; const s = back ? letter(ch, z, '') : face;
      if (!p) { g.drawImage(s.cv, cx - w / 2 - s.w / 2 - s.px, -s.py, s.iw, s.ih); return; }
      g.save(); g.translate(cx - w / 2, (p.y || 0) / k); if (p.r) g.rotate(p.r); g.scale(p.s, p.s); g.drawImage(s.cv, -s.w / 2 - s.px, -s.py, s.iw, s.ih); g.restore();
    });
    g.restore(); return w * k;
  }

  function number(x, y, text, o = {}) {
    if (scene.told && (o.space || 'page') === 'page') return;      // there is one number on the page, and it is the sum
    const p = at(x, y, o.space || 'page'), k = o.space === 'screen' ? 1 : Math.max(0.8, U()), size = (o.size || 30) * k, rise = (o.rise === undefined ? 34 : o.rise) * k, color = o.color || SHEET, tilt = R.range(-0.09, 0.09);
    act(o.dur || 0.6, (g, u) => { const s = u < 0.16 ? outBack(u / 0.16) * 1.12 : u > 0.72 ? 1 - inCubic((u - 0.72) / 0.28) : 1; if (s <= 0.02) return; g.save(); g.translate(p.x, p.y - rise * outCubic(u)); g.rotate(tilt); g.scale(s, s); letters(g, String(text), 0, 0, size, color, INK); g.restore(); }, { top: true, tag: true, y: p.y });
  }
  /* ---- one voice. Everything somebody says or prints in the air stands in a queue of one: a sign that matters more has the old one out of the way in
     60 ms, a sign that matters less is dropped. Not later: a remark that comes after its moment is worse than none.
     'bill' is not a sign but a list, and lists stand together */
  const RANK = { slogan: 1, rattled: 2, tool: 3, combo: 4, last: 5, fizzle: 6, phase: 7, warn: 8 };
  let voice = null, topic = null;
  function say(rank, dur, draw, o = {}) {
    if (rank === 'bill') return act(dur, draw, Object.assign({ top: true }, o)); const r = RANK[rank] || 2;
    if (voice && now < voice.a.t0 + voice.a.dur && voice.r > r) return null; if (voice) cut(voice.a);
    voice = { r, a: act(dur, draw, Object.assign({ top: true, sign: true }, o)) }; return voice.a;
  }
  function word(x, y, text, o = {}) {
    const p = at(x, y, o.space), size = o.size || 34, w = widthOf(text, size), half = Math.min(w / 2 + 8, V().W / 2 - 4), X = clamp(p.x, half, V().W - half), dur = o.dur || 0.75;
    say(o.rank || topic || 'rattled', dur, (g, u) => { g.save(); g.translate(X, p.y - 12 * outCubic(u)); g.rotate(-0.07); const z = u > 0.78 ? 1 - inCubic((u - 0.78) / 0.22) : 1; g.scale(Math.min(1, (V().W - 12) / w), z); letters(g, text, 0, 0, size, o.color || SHEET, INK, (i) => { const e = clamp((u * dur - i * 0.018) / 0.1); return { s: e <= 0 ? 0 : outBack(e), y: (1 - e) * -14, r: (1 - e) * 0.5 }; }); g.restore(); }, { y: p.y });
  }

  /* The report card, live. Rows are tiers 0..5; words that fit a phone at a size you feel. */
  const LADDER = [
    ['OK', 'SURE', 'NOTED', 'PRESENT', 'THAT COUNTS', 'C MINUS', 'ALRIGHT THEN'],
    ['SHOWS EFFORT', 'PARTIAL CREDIT', 'NICE MARGINS', 'NEATER THAN USUAL', 'SPELLED CORRECTLY', 'A PLEASURE TO HAVE IN CLASS', 'USES BOTH SIDES OF THE PAPER'],
    ['SEE ME AFTER CLASS', 'SHOW YOUR WORK', 'HALL PASS REVOKED', 'NO TALKING', 'EYES ON YOUR OWN PAGE', 'WHO TAUGHT YOU THAT', 'PUT THE PENCIL DOWN', 'IS THAT PEN?'],
    ['WAKE THE JANITOR', 'CALL A SUBSTITUTE', 'TEACHER IS CRYING', 'MOVE THE OTHER DESKS', 'A NOTE WILL BE SENT HOME', 'THE CHALK FELT THAT', 'NURSE TO ROOM 3', 'WE LIKED THAT DESK'],
    ['CALL YOUR PARENTS', 'BANNED FROM THE BAKE SALE', 'SKIP A GRADE', 'EVERYONE STOP WRITING', 'CHANGE THE LOCKS', 'THAT WAS A LOAD-BEARING WALL', 'CANCEL THE FIELD TRIP'],
    ['EXPELLED (COMPLIMENTARY)', 'BURN THE CURRICULUM', 'THE SCHOOL IS YOURS NOW', 'SUMMER STARTS TODAY', 'YOU ARE THE MASCOT NOW', 'RENAME THE BUILDING', 'THERE USED TO BE A SCHOOL HERE', 'SENT TO THE PRINCIPAL. AS HIS BOSS'],
  ];
  const COMBO = { 2: ['DOUBLE PERIOD', 'TWO BIRDS, ONE PEN', 'COPYING OFF YOURSELF', 'BRING A FRIEND'], 3: ['TRIPLE MAJOR', 'THREE-RING BINDER', 'THREE-LEGGED RACE', 'CARPOOL'], 4: ['GROUP PROJECT (JUST YOU)', 'FOUR SQUARE CHAMPION', 'THE WHOLE BACK ROW', 'PARENT-TEACHER RIOT'] };
  const CHAIN = ['', '', 'AND ANOTHER THING', 'RUN-ON SENTENCE', 'CHAIN LETTER', 'DOMINO THEORY', 'FIRE DRILL', 'EVACUATE THE GYM', 'NOT IN THE SYLLABUS', 'CALL THE FIRE MARSHAL', 'THE BELL IS SCARED OF YOU', 'NOBODY IS TEACHING ANYMORE', 'WHO IS STILL COUNTING', 'THE INK HAS A LAWYER'];
  const LAST = { page: ['PENCILS DOWN', 'NEXT', 'SIT DOWN', 'THIS SEAT IS FREE', 'MARKED ABSENT', 'ERASED'], boss: ['TENURE REVOKED', 'EARLY RETIREMENT', 'POSITION NOW OPEN', 'CLASS DISMISSED'] };
  /* The first time a day gets that far. The room says it, not the teacher */
  const MILE = ['', 'THE DESK FELT THAT', 'WHO SMELLS SMOKE', 'THE NOTEBOOK IS SMOKING', 'ONE MILLION. ON PAPER'];
  /* the blow that ends it gets its own words, bigger than it earned. When the game directs the scene it calls for them itself, after the face */
  function finish(boss, tier, seed) { if (scene.room === undefined) parting(boss, seed); }
  const parting = (boss, seed) => callout(choose(LAST[boss ? 'boss' : 'page'], 'end' + !!boss, seed), boss ? 5 : 3, { dur: boss ? 0.82 : 1, rank: 'last', low: true });
  const said = {};
  function choose(list, id, seed) { let i = Math.abs((seed || Math.floor(R() * 99)) * 7 + 3) % list.length; if (said[id] === i) i = (i + 1) % list.length; said[id] = i; return list[i]; }

  let swash = null;
  /* Along the bottom edge of the page, where nothing is going on and nobody has a face. o.page: across the middle of it; o.low: a little under the middle.
     null: whatever the ladder says about a blow like that, and that is only said from tier 3 on, when the number has left the paper */
  function callout(text, tier = 1, o = {}) {
    const step2 = o.step || 1, many2 = o.lines || 1;
    if (!text) {
      if (scene.mute || scene.fold) return; const lv = level(tier), combo = many2 > 1 && tier < 5; if (lv < 3 && !(combo && lv > 0)) return;
      text = step2 > 1 && (step2 > 2 || tier < 4) ? chainWord(step2) : combo ? choose(COMBO[Math.min(4, many2)], 'c' + many2, o.seed) : choose(LADDER[clamp(Math.max(3, tier), 0, 5)], 't' + tier, o.seed);
      later(stay(lv), () => callout(text, lv, { rank: combo ? 'combo' : 'slogan' })); return;
    }
    const W = V().W, w0 = where(), big = (o.page || o.low ? [20, 27, 33, 39, 45, 52] : [20, 23, 26, 29, 33, 37])[clamp(tier, 0, 5)] * clamp(W / 390, 0.9, 1.2), words = text.split(' '), fit = W - 40;
    let rows = [text]; const wide = widthOf;
    if (wide(text, big) > fit && words.length > 1) { let best = 1e9; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(wide(a, big), wide(b, big)); if (m < best) { best = m; rows = [a, b]; } } }
    const size = Math.min(big, big * fit / Math.max(...rows.map((r) => wide(r, big)))), w = Math.max(...rows.map((r) => wide(r, size))), dur = o.dur || lerp(0.8, 1.2, clamp(tier / 5)), y = o.page ? w0.y : o.low ? w0.y + w0.h * 0.22 : w0.bottom - 6 - rows.length * size * 0.5, tilt = (o.page || o.low ? -0.075 : -0.045) + R.range(-0.015, 0.015), color = tier >= 3 && pal().world ? lit() : SHEET;
    if (!swash) { const k = Ink.boil; Ink.seed(5200); swash = brush('-172,4,20 -130,1,66 -40,-3,84 60,2,80 140,-3,70 190,2,44', { rough: 2.4, dry: 0.2, bristle: 2.4, step: 6 }); Ink.boil = k; }
    say(o.rank || 'slogan', dur, (g, u) => {
      const s = u * dur, z = clamp((u * dur - (dur - 0.16)) / 0.16), open = outCubic(clamp(s / 0.09)); g.save(); g.translate(W / 2, y); g.rotate(tilt); if (!Stage.calm && tier > 2) g.translate(noise1(now * 30, 3) * tier * 0.5, noise1(now * 30, 5) * tier * 0.5);
      g.save(); const sx = (w + 74) / 340, sy = (rows.length * size * 1.02 + 26) / 80 * (1 - inCubic(z)); g.scale(sx, Math.max(0.001, sy)); g.beginPath(); g.rect(-220, -80, 440 * open, 160); g.clip(); swash.fill(g, INK); g.restore();
      rows.forEach((r, j) => letters(g, r, 0, (j - (rows.length - 1) / 2) * size * 0.98, size, color, INK, (i) => { const e = clamp((s - 0.03 - j * 0.07 - i * 0.013) / 0.09); return { s: e <= 0 ? 0 : lerp(1.9, 1, outBack(e)) * (1 - inCubic(z)), y: 0, r: (1 - e) * -0.3 }; }));
      g.restore();
    }, { callout: true, y });
  }
  const chainWord = (n) => CHAIN[clamp(n, 2, CHAIN.length - 1)];
  /* the chain counter: it stays up and gets angrier. It hangs over the top right corner of the paper: up in the room they are talking, and a bubble would lie on it */
  function chain(n) {
    const size = Math.min(92, 40 + n * 7) * clamp(V().W / 390, 0.85, 1.2), x = V().W - 14 - size * 0.62, y = Math.max(V().top + size * 0.72, where().top - size * 0.4); if (scene.fold || scene.told || scene.mute) return; acts.filter((a) => a.chain).forEach((a) => { a.dur = 0; });
    act(1.15, (g, u) => { const s = u < 0.08 ? lerp(2, 1, u / 0.08) : u > 0.87 ? 1 - inCubic((u - 0.87) / 0.13) : 1, c = n > 2 && pal().world ? lit() : SHEET; if (s < 0.02) return; g.save(); g.translate(x + noise1(now * 26, 1) * n * 0.5, y + noise1(now * 26, 2) * n * 0.5); g.rotate(0.1); g.scale(s, s); letters(g, '×' + n, 0, 0, size, c, INK); letters(g, 'THROUGH', -size * 0.12, size * 0.62, size * 0.27, c, INK); g.restore(); }, { top: true, chain: true, y });
  }

  // ================================================================ how big
  /* Two different questions. How much of them did it take? That is the tier of the score, and it is written on their face: src/game.js does the acting.
     How big was it, by itself? That is the room: 50 rattles a pencil, 50,000 shakes the building, and what a day has got used to counts for less.
     scene, set before every score: {tier, room 0..5, kill: it is over, hold: more is coming, do not send the number off yet, fold: a link worth nothing,
     mute: no remarks, told: BT.Epic writes the number and keeps the count, own: what to print instead of the sum so far, strike: called in the very frame it lands, black: this one may turn the room black, link: which of a chain} */
  let scene = {};
  const level = (tier) => (scene.room === undefined ? tier : clamp(Math.max(scene.room, Math.min(scene.tier || 0, scene.room + 1)), 0, 5));
  const where = () => { const b = B(), w = b && b.where && b.where(); if (w) return w; const v = V(), h = v.pageH * v.p; return { x: v.cx, y: v.pageY, w: 400 * v.p, h, top: v.pageY - h / 2, bottom: v.pageY + h / 2, line: { x: v.cx, y: v.pageY } }; };
  const stay = (lv) => [0.24, 0.28, 0.32, 0.36, 0.39, 0.42][lv], FLY = 0.14, fmt = (n) => BT.util.fmt(n);
  let flying = null;                                          // the number on its way: {t: when it gets there, land()}
  /* It lands on the paper, where the line was, stands there long enough to be read, and then it goes where it hurts: round the face, never across it,
     into the health bar, and a piece of that breaks off. hold: it stays until something takes its place, or Fx.send() */
  function strike(n, o) {
    const v = V(), str = (o.plus ? '+' : '') + fmt(n), lv = o.level, hot = lv > 2 && pal().world ? lit() : SHEET, k = clamp(v.W / 390, 0.85, 1.2), size = Math.min(o.size * k, (v.W - 34) / Math.max(1.6, widthOf(str, 1) * 1.04)), half = widthOf(str, size) / 2 + 8, w = where();
    const x = clamp(o.x, half, v.W - half), y = clamp(o.y, w.top + size * 0.46, w.bottom - size * 0.5), sway = R.range(-0.07, -0.02), side = x < v.W * 0.4 ? -1 : 1; let go = o.hold ? Infinity : now + stay(lv);
    acts.forEach((a) => { if (a.damage || a.tag) cut(a, 0.05); }); if (flying && !flying.hold) flying.land();      // a number that was waiting for the rest of its chain is in the next one
    const a = act(o.hold ? 30 : stay(lv) + FLY, (g) => {
      const s = now - a.t0, f = clamp((now - go) / FLY), z = s < 0.05 ? lerp(1.9, 0.9, s / 0.05) : s < 0.13 ? lerp(0.9, 1, (s - 0.05) / 0.08) : 1;
      if (f <= 0) { g.save(); g.translate(x, y + (o.drop ? o.drop * Math.exp(-s * 16) * Math.cos(s * 44) : 0)); g.rotate(sway); g.scale(z, z); letters(g, str, 0, 0, size, hot, INK, lv > 2 && !Stage.calm ? (i) => ({ s: 1, y: noise1(now * 22, i) * (lv - 1), r: 0 }) : null); g.restore(); return; }
      const T = goal(), cx = side > 0 ? v.W * 1.16 : -v.W * 0.16, cy = lerp(y, T.y, 0.5), P = (q) => { const m = 1 - q; return { x: m * m * x + 2 * m * q * cx + q * q * T.x, y: m * m * y + 2 * m * q * cy + q * q * T.y }; }, e = f * (0.45 + 0.55 * f), p = P(e), b = P(Math.max(0, e - 0.34)), c = P(Math.max(0, e - 0.17));
      const wd = lerp(size * 0.3, 7, e); g.lineCap = 'round'; for (const [col, q] of [[INK, wd + 8], [BLUE, wd]]) { g.strokeStyle = col; g.lineWidth = q; g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(c.x * 2 - (b.x + p.x) / 2, c.y * 2 - (b.y + p.y) / 2, p.x, p.y); g.stroke(); }
      g.save(); g.translate(p.x, p.y); g.rotate(sway + side * f * 0.4); g.scale(1 - 0.66 * e, 1 - 0.66 * e); letters(g, str, 0, 0, size, hot, INK); g.restore();
    }, { top: true, damage: true, y });
    const me = (flying = { t: go + FLY, hold: !!o.hold, land() { if (flying !== me) return; flying = null; const T = goal(); if (BT.Hud && BT.Hud.land) BT.Hud.land(lv); if (scene.kill) return; burst(T.x, T.y, { space: 'screen', n: 4 + lv * 2, color: BLUE, speed: 130 + lv * 30, size: 4 }); if (lv > 1) Stage.shake(0.1 + lv * 0.05); sfx('pop', { pitch: -7 - lv, vol: 0.35 + lv * 0.08 }); } });
    a.send = () => { if (go > now) { go = now; a.dur = now - a.t0 + FLY; me.t = now + FLY; me.hold = false; } }; me.act = a; return a;
  }
  const goal = () => (BT.Hud && BT.Hud.edge && BT.Hud.edge()) || { x: V().W * 0.6, y: V().top + 18 };
  const SIZE = [44, 50, 58, 68, 78, 88];
  /* the page calls it when a score lands, with everything this turn has done so far. In a chain that ends in a sum the links show what each of them is worth
     (scene.own), or there would be nothing left to say at the end. With a plus from the second one on: the books below stand at everything before it */
  function damage(n, tier = 0) { if (scene.fold || scene.told) return; const w = where(), lv = level(tier); strike(scene.own || n, { x: w.line.x, y: w.line.y, size: scene.kill ? Math.max(66, SIZE[lv]) : SIZE[lv], level: lv, hold: scene.hold || scene.kill, plus: !!scene.own && scene.link > 1 }); }
  /* the coins falling: everything a chain was worth, once, across the soaked page */
  function total(n, lv, hold) { const w = where(); strike(n, { x: w.x, y: w.y, size: 96, level: Math.max(3, lv), hold, drop: 10 }); }
  /* the opponent has the stage. Numbers still on the page are paid out on the spot (owing: not yet, the sum is still to come); candy on its way to somebody stays in the air */
  function silence(secs = 0.08, owing) { acts.forEach((a) => { if (!a.keep) cut(a, secs); }); if (flying && !owing) flying.land(); flying = voice = null; bits.forEach((b) => { if (b.k !== 'candy') b.life = Math.min(b.life, Math.max(0.02, now - b.t0 + secs)); }); queue = queue.filter((q) => q.wait || q.keep); }

  // ================================================================ impact
  /* where their face is, in screen pixels: src/game.js keeps it up to date from what the characters tell the doodles */
  let face = null;
  const mug = () => { if (face) return face; const p = Stage.sceneToScreen(0, -190), k = V().s; return { x: p.x, y: p.y, w: 88 * k, h: 96 * k }; };
  /* the ink leaves the line before the blow lands, so your eye is already on them when it does */
  /* What was too much for him runs off him and down onto the page: a drop for every square that soaks it up. cells: which */
  function pour(cells) {
    const seen = new Set(), list = (cells || []).filter((c) => { const k = c.r + '.' + c.c; return !seen.has(k) && seen.add(k); }).slice(0, 14); if (!list.length || !B()) return; const foe = mug();
    list.forEach((c, i) => {
      const q = B().cell(c.r, c.c), p = at(q.x, q.y), x0 = foe.x + R.range(-0.8, 0.8) * foe.w, y0 = foe.y + R.range(0, 0.6) * foe.h, sz = R.range(8, 13) * V().p, go = 0.12 + i * 0.05, dur = 0.4;
      act(dur, (g, u) => { const X = lerp(x0, p.x, u), Y = (k) => lerp(y0, p.y, k * k * 1.12 - 0.12 * k), y = Y(u), L = 1.4 + 3.4 * u; for (const [col, w] of [[LIGHT, sz + 3.4], [INK, sz + 2], [BLUE, sz]]) { g.fillStyle = col; g.beginPath(); g.moveTo(X, y - w * L); g.quadraticCurveTo(X + w * 0.3, y - w, X + w * 0.8, y); g.arc(X, y, w * 0.8, 0, Math.PI); g.quadraticCurveTo(X - w * 0.3, y - w, X, y - w * L); g.fill(); } }, { delay: go });
      later(go + dur, () => { splash(q.x, q.y, { n: 6, size: q.size * 0.62 }); sfx('bubble', { vol: 0.5, pitch: i % 5 * 2 }); });
    });
  }
  function throwInk(x, y, tier, dur = 0.1) {
    if (scene.fold) return; const p = at(x, y), foe = mug(), lv = Math.max(tier, Math.min(level(tier), tier + 2)), n = 2 + lv * 2;
    for (let i = 0; i < n; i++) { const dx = R.range(-0.7, 0.7) * foe.w, dy = R.range(-0.4, 0.4) * foe.h, bend = R.range(-90, 90), sz = R.range(4, 9) + lv * 1.3; act(dur + 0.04 - i % 3 * 0.012, (g, u) => {
      const e = Math.pow(u, 1.5), X = (k) => lerp(p.x, foe.x + dx, k) + Math.sin(k * Math.PI) * bend, Y = (k) => lerp(p.y, foe.y + dy, k), b = Math.max(0, e - 0.26), hx = X(e), hy = Y(e);
      for (const [c, w] of [[INK, sz + 3], [i % 2 ? BLUE : BLUE_L, sz]]) {                // a gob with a tail, not a stick
        const mx = X((e + b) / 2), my = Y((e + b) / 2), tx = X(b), ty = Y(b), L = Math.hypot(hx - tx, hy - ty) || 1, nx = -(hy - ty) / L * w * 0.62, ny = (hx - tx) / L * w * 0.62;
        g.fillStyle = c; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx + nx * 0.4, my + ny * 0.4, hx + nx, hy + ny); g.lineTo(hx - nx, hy - ny); g.quadraticCurveTo(mx - nx * 0.4, my - ny * 0.4, tx, ty); g.fill(); g.beginPath(); g.arc(hx, hy, w * 0.64, 0, TAU); g.fill();
      }
    }); }
    later(dur, () => soak(tier));
  }
  /* The ink in their face covers it for the frame of contact and no longer: two frames later it has been blown apart, into the hair, over the ears and
     onto the shoulders, where it hangs and drips. What is left in the middle is the best drawing in the game, and nothing lies on top of it */
  const SIDES = [[1.62, -0.35], [-1.62, 0.9], [-1.35, -0.95], [1.4, 1.2], [0.8, -1.5], [-2.05, 0.1], [2.1, 0.5], [-0.6, -1.6]];
  function soak(tier) {
    const f = mug(), k = V().s / 0.82, n = scene.link > 1 ? Math.min(3, 1 + tier) : clamp(2 + tier, 2, 7), big = (24 + tier * 9) * k, first = !(scene.link > 1), off = Math.floor(R() * 2); if (scene.kill) return;
    burst(f.x, f.y, { space: 'screen', n: 6 + tier * 3, color: BLUE, speed: 380, size: 7 });
    if (first) { const sd = Math.floor(R() * 5), r = (40 + tier * 13) * k; act(0.075, (g, u) => { splat(g, f.x, f.y, r * (u < 0.3 ? 1.12 : 1), BLUE, sd); if (tier > 1) splat(g, f.x + r * 0.7, f.y + r * 0.4, r * 0.55, DARK, sd + 1); }, { under: true }); }
    for (let i = 0; i < n; i++) {                              // it hangs on to them: when they reel, it reels
      const [ax, ay] = SIDES[(i * (off ? 3 : 1) + off) % SIDES.length], rx = ax * R.range(0.95, 1.14), ry = ay * R.range(0.9, 1.1), s = big * (1 - i * 0.07) * R.range(0.75, 1.1), c = i % 3 === 2 ? DARK : BLUE, dur = 0.5 + tier * 0.09, sd = i + tier;
      act(dur, (g, u) => { const f = mug(), q = u * dur, m = lerp(0.42, 1, outCubic(clamp(q / 0.055))); splat(g, f.x + rx * f.w * m, clamp(f.y + ry * f.h * m, V().top + 58, V().desk - 14), s * (1 - inCubic(clamp((u - 0.45) / 0.55))), c, sd, clamp((q - 0.05) / (dur - 0.05))); }, { under: true, delay: first ? 0.05 : 0, mid: () => clamp(mug().y + ry * mug().h, V().top + 58, V().desk - 14) });
    }
  }
  let flashed = -9;
  function slam(tier = 0, o = {}) {
    if (scene.fold) { bump0(o); return; } if (scene.strike) scene.strike(); 
    const lv = level(tier), p = at(o.x || 0, o.y || 0), v = V(), k = v.W / 390, seed = Math.floor(R() * 900), W0 = pal().world, hot = W0 ? pal().accent : LIGHT, calm = Stage.calm, top = where().top, tier0 = lv; tier = scene.kill ? Math.min(2, lv) : lv;
    Stage.shake([0.18, 0.3, 0.46, 0.66, 0.85, 1][tier0]);
    burst(p.x, p.y, { space: 'screen', n: 8 + tier * 7, color: BLUE, speed: 330 + tier * 90, size: 6 + tier * 1.3 }); if (tier > 1) burst(p.x, p.y, { space: 'screen', n: 6 + tier * 4, color: INK, speed: 420 + tier * 90, size: 8 + tier });
    if (tier > 0) act(0.1 + tier * 0.014, (g, u) => { if (calm) return; const r = (54 + tier * 26) * k * (1 + u * 0.5), z = 1 - inCubic(u); star(g, p.x, p.y, r * 0.62 * z, r * 1.5 * z, 11 + tier * 2, INK, seed + Math.floor(u * 3)); star(g, p.x, p.y, r * 0.42 * z, r * 1.12 * z, 11 + tier * 2, hot, seed + 9 + Math.floor(u * 3)); star(g, p.x, p.y, r * 0.2 * z, r * 0.6 * z, 9, W0 ? pal().hot : INK, seed + 5); }, { under: true });
    if ((scene.room === undefined ? tier > 2 : scene.black) && !calm && now - flashed > 0.4) {             // one impact frame, never two close together, and never for small change
      flashed = now; act(0.05, (g) => { g.fillStyle = INK; g.fillRect(0, 0, v.W, v.H); star(g, p.x, p.y, 60 * k, v.H * 0.95, 26, hot, seed); star(g, p.x, p.y, 30 * k, v.H * 0.42, 22, W0 ? pal().hot : SHEET, seed + 2); star(g, p.x, p.y, 20 * k, 120 * k, 14, INK, seed + 4); }, { delay: 0.012 });
    }
    if (tier > 1) act(0.2 + tier * 0.05, (g, u) => { const s = u * (0.2 + tier * 0.05); g.save(); if (s > 0.09) { g.beginPath(); g.rect(0, top - 6, v.W, v.H); g.clip(); } rush(g, p.x, p.y, (0.25 + tier * 0.2) * (1 - inCubic(u)), INK, seed + Math.floor(u * 5)); g.restore(); }, { under: true });      // the lines let go of the face first
    if (tier > 3) for (let i = 0; i < tier + 1; i++) { const edge = i % 2, x = edge ? (i % 4 === 1 ? R.range(-0.02, 0.09) : R.range(0.91, 1.02)) * v.W : R() * v.W, y = edge ? R.range(0.1, 0.45) * v.H : lerp(top + 20, v.stripY - 20, R()), s = R.range(22, 60) * k, c = i % 3 === 2 && W0 ? pal().hot : i % 2 ? INK : BLUE; act(0.6 + R() * 0.3, (g, u) => splat(g, x, y, s * (u < 0.08 ? u / 0.08 : 1 - inCubic(clamp((u - 0.5) / 0.5))), c, i, u), { delay: 0.05 + i * 0.03, under: true, y }); }
    if (tier > 4) for (let i = 0; i < 18; i++) bit({ k: 'scrap', x: (i % 2 ? R.range(0, 0.15) : R.range(0.85, 1)) * v.W, y: -20 - R() * 120, vx: R.range(-20, 20), vy: 120 + R() * 200, g: 120, drag: 0.4, r: 6 + R() * 7, rot: R() * 6, vr: R.range(-9, 9), life: 1.5 + R() * 0.6, color: i % 3 ? SHEET : hot });
  }
  const bump0 = (o) => { const p = at(o.x || 0, o.y || 0); burst(p.x, p.y, { space: 'screen', n: 5, color: BLUE, speed: 200, size: 4 }); };
  const HURT = { ink: INK, deep: '#8d0f10', hot: RED, accent: RED, pale: LIGHT };
  function bitten(g, x, y, size, rot) { if (!BT.Icons) return; g.save(); g.translate(x, y); g.rotate(rot); BT.Icons.draw(g, 'heart', 0, 0, size, { palette: HURT }); g.restore(); }      // always red: it is yours
  function hurt(n) {
    const seed = Math.floor(R() * 99), v = V(); act(0.36, (g, u) => rush(g, v.cx, v.pageY, 0.95 * (1 - inCubic(u)), RED, seed + Math.floor(u * 5)), { under: true });
    const X = v.W * 0.66, Y = Math.min(v.pageY + v.pageH * v.p * 0.5 - 22, v.stripY - 42);                       // near the heart, off the squares
    act(0.8, (g, u) => { const s = u < 0.09 ? lerp(2.2, 1, u / 0.09) : u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1; if (s < 0.02) return; g.save(); g.translate(X, Y + noise1(now * 30, 2) * 6 * (1 - u)); g.rotate(-0.08); g.scale(s, s); g.lineCap = 'round'; for (const [c, w] of [[INK, 25], [RED, 11]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-68, 3); g.lineTo(-46, -1); g.stroke(); } letters(g, String(n), -8, 0, 68, RED, INK); bitten(g, 48, 2, 58, u * 0.6 - 0.3); g.restore(); }, { top: true });
  }
  function ring(x, y, size, color) { const p = at(x, y), r = size * U(); act(0.28, (g, u) => { const e = outCubic(u); g.strokeStyle = INK; g.lineWidth = 11 * (1 - u) + 0.1; g.beginPath(); g.arc(p.x, p.y, r * lerp(0.4, 0.95, e), 0, TAU); g.stroke(); g.strokeStyle = color; g.lineWidth = 6 * (1 - u) + 0.1; g.stroke(); }); }
  function wash(x, y, size) { const p = at(x, y), r = size * U() * 0.5; act(0.4, (g, u) => { g.strokeStyle = '#9fb0ff'; g.lineWidth = 5 * (1 - u) + 0.1; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; g.lineTo(p.x + Math.cos(a) * r * (0.5 + u) * (1 + noise1(i, 4) * 0.12), p.y + Math.sin(a) * r * (0.5 + u) * (1 + noise1(i + 9, 4) * 0.12)); } g.stroke(); }); }
  function drop(x, y, color) { const p = at(x, y); act(0.2, (g, u) => { const Y = lerp(-40, p.y, u * u), r = 22 * U(); g.fillStyle = INK; g.beginPath(); g.ellipse(p.x, Y, r * 0.8 + 3, r * 1.3 + 3, 0, 0, TAU); g.fill(); g.fillStyle = color; g.beginPath(); g.ellipse(p.x, Y, r * 0.8, r * 1.3, 0, 0, TAU); g.fill(); }); }
  /* a dodgeball along a row; returns the seconds until it connects */
  function throwBall(a, b, pl) {
    const s = Math.hypot(b.x - a.x, b.y - a.y), d = 0.1 + s / 1500, p = Stage.pageToScreen(a.x + (a.x - b.x) / (s || 1) * 90, a.y + (a.y - b.y) / (s || 1) * 90), q = Stage.pageToScreen(b.x, b.y);
    act(d, (g, u) => { const e = u * u * 0.4 + u * 0.6, x = lerp(p.x, q.x, e), y = lerp(p.y, q.y, e); trail(g, p, { x, y }, 15 * U(), pl.world ? pl.accent : LIGHT, 0.4); B().ball(g, x, y, 17 * U(), u * 14, pl); });
    act(0.5, (g, u) => { const x = q.x + (p.x - q.x) * 0.5 * u, y = q.y - Math.sin(u * Math.PI) * 110 + u * u * 160; B().ball(g, x, y, 17 * U(), u * -11, pl); }, { delay: d }); later(d, () => { sparks(b.x, b.y, 8, lit()); Stage.shake(0.4); }); sfx('whoosh'); return d;
  }
  function trail(g, a, b, w, color, share) { const x = lerp(b.x, a.x, share), y = lerp(b.y, a.y, share), n = Math.hypot(b.x - x, b.y - y) || 1, px = -(b.y - y) / n * w * 0.5, py = (b.x - x) / n * w * 0.5; g.fillStyle = INK; g.beginPath(); g.moveTo(b.x + px * 1.5, b.y + py * 1.5); g.lineTo(x, y); g.lineTo(b.x - px * 1.5, b.y - py * 1.5); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(b.x + px, b.y + py); g.lineTo(lerp(b.x, x, 0.8), lerp(b.y, y, 0.8)); g.lineTo(b.x - px, b.y - py); g.fill(); }
  /* sweets from one place to another, screen pixels */
  function candy(from, to, n) {
    for (let i = 0; i < Math.min(12, n); i++) { const d = 0.42 + i * 0.05, bx = R.range(-70, 70), by = -60 - R() * 90; act(d, (g, u) => { const e = u * u * (3 - 2 * u); icon(g, 'candy', lerp(from.x, to.x, e) + Math.sin(e * Math.PI) * bx, lerp(from.y, to.y, e) + Math.sin(e * Math.PI) * by, 30, u * 9); }, { delay: i * 0.05, top: true, keep: true }); queue.push({ keep: true, t: now + d + i * 0.05, fn: () => { sfx('candy_gain', { step: i }); sparks(to.x, to.y, 3, lit(), { space: 'screen', speed: 140 }); } }); }
  }

  // ================================================================ one effect per gadget
  /* Each gets C (squares in screen pixels), F (where it comes from), z (a square's side in pixels), quick (the same tool
     again within the second: skip the entrance). Returns seconds until the page should react. */
  const bolt = (g, a, b, w, seed, color) => { const Q = rnd(seed), n = 5, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, pt = [[a.x, a.y]]; for (let i = 1; i < n; i++) { const k = i / n, o = (i % 2 ? 1 : -1) * Q.range(0.08, 0.2) * L; pt.push([a.x + dx * k - dy / L * o, a.y + dy * k + dx / L * o]); } pt.push([b.x, b.y]); g.lineJoin = 'miter'; g.lineCap = 'butt'; for (const [c, lw] of [[INK, w + 7], [color, w]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pt.forEach((p) => g.lineTo(p[0], p[1])); g.stroke(); } };
  const mid = (C) => ({ x: C.reduce((s, c) => s + c.x, 0) / (C.length || 1), y: C.reduce((s, c) => s + c.y, 0) / (C.length || 1) });
  const SFX = { stamp: 'stamp', firecracker: 'pop', photocopier: 'sparkle', carbon: 'slide', fountainPen: 'draw_x1', flask: 'bubble', pocketVoid: 'whoosh', mirrorTape: 'slide', whoopee: 'bubble' };
  const G = {
    fork(C, F, z) {
      const c = C[0], s = z * 1.5;
      act(0.62, (g, u) => { const t = u * 0.62, y = t < 0.15 ? lerp(-s * 1.4, 0, inCubic(t / 0.15)) : t < 0.42 ? 0 : -inCubic((t - 0.42) / 0.2) * (c.y + s), twang = t > 0.15 && t < 0.42 ? Math.sin((t - 0.15) * 95) * 0.14 * (1 - (t - 0.15) / 0.27) : 0; g.save(); g.translate(c.x, c.y + y); g.rotate(Math.PI + twang); icon(g, 'fork', 0, s * 0.44, s, -0.42 + 0.4); g.restore(); });
      later(0.15, () => { sparks(C[0].px, C[0].py, 7, lit()); }); return 0.15;
    },
    eraser(C, F, z) {
      const c = C[0], s = z * 1.05;
      act(0.46, (g, u) => { const a = clamp(u / 0.12), o = clamp((u - 0.86) / 0.14), x = Math.sin(u * 26) * z * 0.34, y = lerp(-z * 0.34, z * 0.34, u) - (1 - a) * z - o * z * 1.2; icon(g, 'eraser', c.x + x, c.y + y, s, -0.3 + Math.sin(u * 26) * 0.2, outBack(a) * (1 - o * 0.6)); if (u > 0.12 && u < 0.85 && R() < 0.75) for (let i = 0; i < 2; i++) bit({ k: 'crumb', x: c.x + x, y: c.y + y + s * 0.3, vx: R.range(-130, 130), vy: R.range(-140, 20), g: 700, r: 2 + R() * 3.6, rot: R() * 6, vr: R.range(-9, 9), life: 0.4 + R() * 0.35, color: R() < 0.7 ? '#f29aa0' : RED }); });
      return 0.06;
    },
    magnet(C, F, z) {
      const c = C[0], an = Math.atan2(c.y - F.y, c.x - F.x), ox = Math.cos(an), oy = Math.sin(an);
      act(0.5, (g, u) => { const a = clamp(u / 0.2), o = clamp((u - 0.76) / 0.24), d = z * (0.95 + o * 1.1) + (1 - a) * z, x = c.x + ox * d, y = c.y + oy * d; for (let i = 0; i < 3; i++) { const k = (u * 3.2 + i / 3) % 1; if (o) break; g.strokeStyle = i % 2 ? lit() : INK; g.lineWidth = 3.4; g.beginPath(); g.arc(x, y, z * (0.5 + (1 - k) * 0.95), an + Math.PI - 0.55, an + Math.PI + 0.55); g.stroke(); } icon(g, 'magnet', x + noise1(now * 40, 1) * 3, y + noise1(now * 40, 2) * 3, z * 1.05, an + Math.PI / 2, outBack(a) * (1 - inCubic(o))); });
      return 0.17;
    },
    compass(C, F, z) {
      const c = C[0], m = Stage.pageToScreen(0, 0), an = Math.atan2(m.y - c.y, m.x - c.x), r = Math.min(z * 2.1, Math.hypot(m.x - c.x, m.y - c.y)), p = { x: c.x + Math.cos(an) * r, y: c.y + Math.sin(an) * r }, a1 = an + Math.PI, a0 = a1 - 1.9;
      act(0.55, (g, u) => { const e = clamp(u / 0.47), k = e * e * (3 - 2 * e), o = clamp((u - 0.75) / 0.25), a = lerp(a0, a1, k); g.lineCap = 'round'; g.strokeStyle = BLUE; g.lineWidth = 3.4; g.setLineDash([9, 7]); g.beginPath(); g.arc(p.x, p.y, r, a0 + o * 1.9, a); g.stroke(); g.setLineDash([]); if (o >= 1) return; const h = { x: p.x + Math.cos(a) * r * 0.5, y: p.y + Math.sin(a) * r * 0.5 - r * 0.62 - o * 80 }, tip = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r - o * 80 }; for (const [col, w] of [[INK, 12], [pal().world ? pal().accent : LIGHT, 5.5]]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p.x, p.y - o * 80); g.lineTo(h.x, h.y); g.lineTo(tip.x, tip.y); g.stroke(); } g.fillStyle = INK; g.beginPath(); g.arc(h.x, h.y, 11, 0, TAU); g.fill(); g.fillStyle = lit(); g.beginPath(); g.arc(h.x, h.y, 5, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(p.x, p.y, 4, 0, TAU); g.fill(); });
      return 0.27;
    },
    candycane(C, F, z) { (C.length ? C : [F]).forEach((c) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bit({ k: i % 3 ? 'crumb' : 'candy', x: c.x, y: c.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240 - 140, g: 800, r: i % 3 ? 5 : 11, rot: a, vr: 9, life: 0.6 + R() * 0.3, color: i % 2 ? RED : BLUE_L }); } }); return 0.04; },
    ruler(C, F, z) {
      const c = C[0], list = B().state ? [...B().state.on.values()].filter((m) => m.who === 'X') : [], s = Stage.pageToScreen(0, 0); let an = Math.atan2(c.y - s.y, c.x - s.x), best = 1e9; list.forEach((m) => { const q = B().cell(m.r, m.c), p = Stage.pageToScreen(q.x, q.y), d = Math.hypot(p.x - c.x, p.y - c.y); if (d < best) { best = d; an = Math.atan2(c.y - p.y, c.x - p.x); } });
      const L = z * 3.5, w = z * 0.34, X = c.x - Math.cos(an) * z, Y = c.y - Math.sin(an) * z;
      act(0.46, (g, u) => { const t = u * 0.46, a = clamp(t / 0.12), o = clamp((t - 0.32) / 0.14), lift = (1 - inCubic(a)) * 170 + inCubic(o) * 240, snap = t > 0.12 ? Math.sin((t - 0.12) * 80) * 0.05 * (1 - clamp((t - 0.12) / 0.16)) : -0.5 * (1 - a); g.save(); g.translate(X, Y - lift); g.rotate(an + snap); g.fillStyle = INK; g.fillRect(-L / 2 - 4, -w * 0.5 - 4, L + 11, w + 12); g.fillStyle = pal().world ? pal().accent : LIGHT; g.fillRect(-L / 2, -w * 0.5, L, w); g.fillStyle = INK; for (let i = 1; i < 24; i++) g.fillRect(-L / 2 + i / 24 * L - 1, -w * 0.5, 2, w * (i % 4 ? 0.26 : 0.5)); g.beginPath(); g.arc(L / 2 - w * 0.5, w * 0.1, w * 0.14, 0, TAU); g.fill(); g.restore(); });
      later(0.12, () => { Stage.shake(0.35); for (let i = 0; i < 12; i++) { const k = R.range(-0.5, 0.5) * L, d = R() < 0.5 ? 1 : -1; bit({ k: 'puff', x: X + Math.cos(an) * k, y: Y + Math.sin(an) * k, vx: -Math.sin(an) * d * 150, vy: Math.cos(an) * d * 150, drag: 4, r: 3 + R() * 5, life: 0.3 + R() * 0.2, color: LIGHT }); } }); return 0.13;
    },
    bicorneHat(C, F, z, quick) {
      const c = C[0], dir = c.x > V().W / 2 ? 1 : -1, x0 = dir > 0 ? -90 : V().W + 90, reach = (c.x - x0) / (V().W - x0 * 2) * 0.62;
      if (quick) { later(reach, () => dust(c.px, c.py + 20, 5)); return Math.max(0.05, reach - 0.02); }
      for (let i = 0; i < 3; i++) act(0.62, (g, u) => { const x = lerp(x0, V().W - x0, u), hop = Math.abs(Math.sin(u * 17 + i)) * z * 0.22; horse(g, x - dir * i * z * 0.62, c.y - z * 0.5 + (i - 1) * z * 0.36 - hop, z / 88 * 1.05, dir, u * 17 + i); if (R() < 0.35) bit({ k: 'puff', x: x - dir * 30, y: c.y + 10 + (i - 1) * 20, vx: -dir * 60, vy: -40, drag: 3, r: 4 + R() * 5, life: 0.35, color: LIGHT }); }, { delay: i * 0.03 });
      Stage.shake(0.3); return reach;
    },
    stolenThunder(C, F, z) { const c = C[0]; act(0.2, (g, u) => { if (u < 0.85) bolt(g, F, c, lerp(9, 3, u), Math.floor(u * 5) + (c.x | 0), pal().world ? pal().accent : LIGHT); }); act(0.16, (g, u) => star(g, c.x, c.y, z * 0.2 * (1 - u), z * 0.8 * (1 - u), 8, u < 0.4 ? INK : lit(), 4, u)); later(0.05, () => sparks(c.px, c.py, 6, lit())); return 0.06; },
    beanstalk(C, F, z) {
      const c = C[0], dx = c.x - F.x, dy = c.y - F.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, P = (k) => [F.x + dx * k + nx * Math.sin(k * Math.PI * 2) * z * 0.24, F.y + dy * k + ny * Math.sin(k * Math.PI * 2) * z * 0.24], col = pal().world ? pal().deep : LIGHT;
      act(0.8, (g, u) => { const t = u * 0.8, e = outCubic(clamp(t / 0.28)), b = inCubic(clamp((t - 0.5) / 0.3)), n = 16; if (b >= e) return; g.lineCap = g.lineJoin = 'round'; for (const [cc, w] of [[INK, 13], [col, 6.5]]) { g.strokeStyle = cc; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...P(lerp(b, e, i / n))); g.stroke(); } for (let i = 1; i < 5; i++) { const k = i / 5; if (k > e || k < b) continue; const p = P(k), s = outBack(clamp((e - k) / 0.25)) * 11, a = Math.atan2(dy, dx) + (i % 2 ? 1 : -1) * 1.1; g.beginPath(); g.moveTo(...p); g.quadraticCurveTo(p[0] + Math.cos(a - 0.5) * s, p[1] + Math.sin(a - 0.5) * s, p[0] + Math.cos(a) * s * 1.9, p[1] + Math.sin(a) * s * 1.9); g.quadraticCurveTo(p[0] + Math.cos(a + 0.5) * s, p[1] + Math.sin(a + 0.5) * s, ...p); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.fillStyle = pal().world ? pal().accent : LIGHT; g.fill(); } });
      return 0.27;
    },
    mastersBrush(C, F, z) {
      const c = C[0]; act(0.52, (g, u) => { const e = clamp(u / 0.5), x = Math.sin(e * 9.5) * z * 0.44, y = lerp(-0.46, 0.46, e) * z, o = clamp((u - 0.6) / 0.4); if (e > 0.02) { g.lineCap = g.lineJoin = 'round'; for (const [col, w] of [[INK, z * 0.36], [BLUE, z * 0.29]]) { g.strokeStyle = col; g.lineWidth = w * (1 - inCubic(o)) + 0.1; g.beginPath(); for (let i = 0; i <= 18; i++) { const k = e * i / 18; g.lineTo(c.x + Math.sin(k * 9.5) * z * 0.44, c.y + lerp(-0.46, 0.46, k) * z); } g.stroke(); } } paintbrush(g, c.x + x + o * 60, c.y + y - inCubic(o) * 320, z * 1.9, 0.62 + Math.cos(e * 9.5) * 0.22 - o * 0.5); }); return 0.24;
    },
    dodgeball(C, F, z) {
      const row = C.every((c) => Math.abs(c.r - C[0].r) < 0.1), a = row ? { x: -200, y: C[0].py } : { x: C[0].px, y: -240 }, b = row ? { x: 230, y: C[0].py } : { x: C[0].px, y: 260 }, p = Stage.pageToScreen(a.x * 1.35, a.y * (row ? 1 : 1.2)), q = Stage.pageToScreen(b.x * 1.35, b.y * (row ? 1 : 1.2)); if (B().state) B().state.ballDir = row ? 0.001 : Math.PI / 2;
      act(0.34, (g, u) => { const x = lerp(p.x, q.x, u), y = lerp(p.y, q.y, u) - Math.abs(Math.sin(u * 9)) * 8; trail(g, p, { x, y }, z * 0.5, lit(), 0.34); B().ball(g, x, y, z * 0.27, u * 20, pal()); }); later(0.12, () => Stage.shake(0.5)); return 0.11;
    },
    pangaea(C, F, z) { C.forEach((c, i) => { if (i < 6) dust(c.px, c.py + 26, 2); }); const m = mid(C), row = C.every((c) => c.r === C[0].r), v = V(); act(0.3, (g, u) => { g.strokeStyle = INK; g.lineWidth = 7 * (1 - u) + 0.1; g.lineCap = 'round'; const o = z * 0.5; for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 12; i++) { const k = i / 12, j = noise1(i * 1.9 + s, 5) * 7; if (row) g.lineTo(lerp(14, v.W - 14, k), m.y + s * o + j); else g.lineTo(m.x + s * o + j, lerp(v.pageY - v.pageH * v.p / 2, v.pageY + v.pageH * v.p / 2, k)); } g.stroke(); } }); Stage.shake(0.3); return 0.05; },
    ctrlV(C, F, z) {
      const v = V(), w = v.W * 0.62, h = v.W * 0.4, x = v.cx, y = v.pageY;
      for (let i = 0; i < 4; i++) act(0.5 - i * 0.05, (g, u) => { const e = outBack(clamp(u * 4)), o = clamp((u - 0.65) / 0.35), d = i * 13; g.save(); g.translate(x + d - 20, y + d - 20 - inCubic(o) * 190); g.scale(e * (1 - o * 0.4), e * (1 - o * 0.4)); g.fillStyle = INK; g.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); g.fillStyle = i === 3 ? SHEET : i % 2 ? BLUE_L : BLUE; g.fillRect(-w / 2, -h / 2, w, h); if (i === 3) { g.strokeStyle = BLUE; g.lineWidth = 4; g.setLineDash([11, 8]); g.lineDashOffset = -now * 60; g.strokeRect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22); g.setLineDash([]); letters(g, 'PASTE', 0, 0, 60, BLUE, null); } g.restore(); }, { delay: i * 0.05 });
      return 0.24;
    },
    principalsPhone(C, F, z) {
      const v = V(), y = v.desk - 26; act(1.0, (g, u) => { const t = u, a = clamp(t / 0.1), o = clamp((t - 0.85) / 0.15), r = t < 0.5 && Math.floor(t * 11) % 3 < 2; icon(g, 'principalsPhone', v.cx + (r ? noise1(now * 60, 1) * 9 : 0), y + (1 - outBack(a)) * 90, 118, r ? noise1(now * 50, 3) * 0.3 : -0.05, a * (1 - inCubic(o))); if (r) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(v.cx, y, 72 + i * 15, d > 0 ? -0.45 : Math.PI - 0.45, d > 0 ? 0.45 : Math.PI + 0.45); g.stroke(); } }, { top: true });
      later(0.36, () => word(v.cx, y + 66, 'TO THE OFFICE', { rank: 'tool', space: 'screen', size: 40, dur: 0.95 })); return 0.45;
    },
    stamp(C, F, z, quick) {
      const c = C[0], d = quick ? 0.055 : 0.1; act(d + 0.2, (g, u) => { const t = u * (d + 0.2), h = t < d ? 1 - inCubic(t / d) : inCubic((t - d - 0.03 > 0 ? t - d - 0.03 : 0) / 0.17), sq = t > d && t < d + 0.05 ? 0.82 : 1; g.save(); g.translate(c.x + h * 26, c.y - h * 210); g.scale(1, sq); icon(g, 'stamp', 0, -z * 0.34, z * 1.15, h * 0.35); g.restore(); });
      later(d, () => { Stage.shake(0.22); flecks(c.px, c.py, { n: 5 }); if (!quick) word(c.px, c.py - 40, 'APPROVED', { rank: 'tool', size: 26, dur: 0.55 }); }); return d;
    },
    firecracker(C, F, z) {
      C.forEach((c, i) => { const d = 0.08 + i * 0.05; act(d, (g, u) => { g.fillStyle = INK; g.save(); g.translate(c.x, c.y); g.rotate(-0.5); g.fillRect(-7, -14, 14, 28); g.fillStyle = pal().world ? pal().hot : LIGHT; g.fillRect(-4.5, -11.5, 9, 23); g.restore(); star(g, c.x + 13, c.y - 22, 3, 10 + R() * 5, 6, lit(), (now * 60) | 0); }); act(0.17, (g, u) => { const r = z * (0.55 + u * 0.55) * (1 - inCubic(u)); star(g, c.x, c.y, r * 0.75, r * 1.5, 12, INK, i); star(g, c.x, c.y, r * 0.5, r * 1.12, 12, pal().world ? pal().accent : LIGHT, i + 3); star(g, c.x, c.y, r * 0.2, r * 0.6, 9, RED, i + 5); }, { delay: d }); later(d, () => { sparks(c.px, c.py, 7, lit(), { speed: 420 }); Stage.shake(0.4); if (i) sfx('pop'); }); }); return 0.1;
    },
    carbon(C, F, z) { const c = C[0], s = z * 0.44; act(0.3, (g, u) => { const a = clamp(u / 0.3), o = clamp((u - 0.42) / 0.58), k = inCubic(o); g.save(); g.translate(c.x, c.y - (1 - a) * 50); g.rotate(0.05); g.beginPath(); g.moveTo(-s, -s); g.lineTo(s, -s); g.lineTo(s, s - k * s * 2); g.lineTo(s - k * s * 2, s); g.lineTo(-s, s); g.closePath(); if (k > 0.5) { g.beginPath(); g.moveTo(-s, -s); g.lineTo(s - (k - 0.5) * s * 4, -s); g.lineTo(-s, s - (k - 0.5) * s * 4); g.closePath(); } g.fillStyle = '#0b1470'; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke(); g.fill(); if (k > 0.02 && k < 0.98) { const e = s - k * s * 2; g.beginPath(); if (k < 0.5) { g.moveTo(s, e); g.lineTo(e, s); g.lineTo(e, e); } else { const f = s - (k - 0.5) * s * 4; g.moveTo(f, -s); g.lineTo(-s, f); g.lineTo(-s + (s - f) * 0.1, -s + (s - f) * 0.1); } g.closePath(); g.stroke(); g.fillStyle = LIGHT; g.fill(); } g.restore(); }); return 0.11; },
    fountainPen(C, F, z) { const c = C[0]; act(0.34, (g, u) => { const a = clamp(u / 0.35), o = clamp((u - 0.65) / 0.35), x = c.x + Math.sin(u * 20) * z * 0.12; icon(g, 'fountainPen', x + z * 0.42, c.y - z * 0.42 - (1 - a) * 80 - inCubic(o) * 220, z * 1.2, 0.1); if (u < 0.5) splat(g, c.x, c.y, z * 0.3 * a * (1 - clamp((u - 0.35) / 0.15)), BLUE, 2); }); return 0.12; },
    mirrorTape(C, F, z) { const v = V(), c = C[0]; act(0.24, (g, u) => { const y0 = v.pageY - v.pageH * v.p / 2, y1 = v.pageY + v.pageH * v.p / 2, e = outCubic(u); g.strokeStyle = INK; g.lineWidth = 9 * (1 - u) + 0.1; g.setLineDash([16, 10]); g.beginPath(); g.moveTo(v.cx, y0); g.lineTo(v.cx, lerp(y0, y1, e)); g.stroke(); g.strokeStyle = BLUE_L; g.lineWidth = 4 * (1 - u) + 0.1; g.stroke(); g.setLineDash([]); trail(g, F, { x: lerp(F.x, c.x, e), y: lerp(F.y, c.y, e) }, 12 * (1 - u), BLUE_L, 0.5); }); return 0.1; },
    pocketVoid(C, F, z) { const p = Stage.pageToScreen(0, 0), W0 = pal().world; act(0.5, (g, u) => { for (let i = 0; i < 4; i++) { const k = clamp(u * 1.5 - i * 0.12); if (k <= 0 || k >= 1) continue; const r = z * 2.6 * (1 - inCubic(k)) + 4; g.strokeStyle = i % 2 ? (W0 ? pal().hot : LIGHT) : INK; g.lineWidth = 8 * (1 - k) + 1; g.lineCap = 'round'; g.beginPath(); g.arc(p.x, p.y, r, k * 5 + i, k * 5 + i + 4.4); g.stroke(); } const s = z * 0.34 * Math.sin(Math.min(1, u * 1.2) * Math.PI); if (s > 0) { g.fillStyle = INK; g.beginPath(); g.arc(p.x, p.y, s, 0, TAU); g.fill(); } }); return 0.02; },
    photocopier(C) { const v = V(), y0 = v.pageY - v.pageH * v.p / 2, h = v.pageH * v.p, x = v.cx - 200 * v.p, w = 400 * v.p, col = pal().world ? pal().accent : LIGHT; act(0.3, (g, u) => { const y = y0 + h * u; g.fillStyle = INK; g.fillRect(x - 6, y - 15, w + 12, 30); g.fillStyle = col; g.fillRect(x - 6, y - 10, w + 12, 20); g.fillStyle = '#fff'; g.fillRect(x - 6, y - 3, w + 12, 6); }); C.slice(0, 9).forEach((c) => act(0.4, (g, u) => { const s = c.z * 0.4; g.strokeStyle = BLUE_L; g.lineWidth = 5 * (1 - u) + 0.1; g.lineCap = 'round'; g.beginPath(); const X = c.x + 16 * outCubic(u), Y = c.y - 16 * outCubic(u); g.moveTo(X - s, Y - s); g.lineTo(X + s, Y + s); g.moveTo(X + s, Y - s); g.lineTo(X - s, Y + s); g.stroke(); }, { delay: 0.05 })); word(v.cx, y0 + 20, 'COPY!', { rank: 'tool', space: 'screen', size: 40, dur: 0.5 }); return 0.12; },
    flask(C, F, z) { C.forEach((c, i) => { act(0.3, (g, u) => { const a = clamp(u / 0.4), y = lerp(c.y - 120, c.y, inCubic(a)); if (a < 1) icon(g, 'flask', c.x, y, z * 0.7, a * 5); else splat(g, c.x, c.y, z * 0.62 * (1 - inCubic((u - 0.4) / 0.6)), pal().world ? pal().accent : LIGHT, i); }, { delay: i * 0.05 }); later(0.12 + i * 0.05, () => bubbles(c.px, c.py, 6)); }); return 0.12; },
    whoopee(C, F, z) { const v = V(), y = v.pageY + v.pageH * v.p * 0.4; for (let i = 0; i < 16; i++) bit({ k: 'puff', x: v.cx + R.range(-30, 30), y, vx: R.range(-190, 190), vy: -R() * 260, drag: 2.6, g: -30, r: 7 + R() * 13, life: 0.6 + R() * 0.5, delay: R() * 0.12, color: i % 3 && pal().world ? pal().accent : LIGHT }); icon0('whoopee', v.cx, y, 86, 0.55); word(v.cx, y - 96, 'PFFFFT', { rank: 'tool', space: 'screen', size: 56, dur: 0.9 }); return 0.1; },
  };
  const icon0 = (id, x, y, size, dur) => act(dur, (g, u) => icon(g, id, x, y, size, Math.sin(u * 30) * 0.1 * (1 - u), u < 0.15 ? outBack(u / 0.15) : u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1));
  /* the tip is at x,y and the handle leans back over the page */
  function paintbrush(g, x, y, L, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(L / 100, L / 100); g.lineJoin = 'round'; const P = pal(), part = (pts, fill) => { g.beginPath(); pts.forEach((p) => (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p))); g.closePath(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = fill; g.fill(); };
    part([[-4, -38], [-7, -66, -3, -102], [3, -102], [7, -66, 4, -38]], P.world ? P.hot : LIGHT); part([[-7, -26], [-5, -41], [5, -41], [7, -26]], P.world ? P.accent : LIGHT); part([[-7, -26], [-14, -12, 0, 3], [14, -12, 7, -26]], BLUE); g.fillStyle = INK; g.fillRect(-5.6, -34, 11, 2.6); g.fillStyle = BLUE_L; g.beginPath(); g.moveTo(-4, -22); g.quadraticCurveTo(-8, -12, -1, -4); g.quadraticCurveTo(-3, -12, -1, -22); g.fill(); g.restore();
  }
  let nag = null;
  function horse(g, x, y, s, dir, ph) {                       // three of them make a cavalry
    if (!nag) { const k = Ink.boil; Ink.seed(5400); nag = form('-52,-6 -34,-18 0,-14 24,-20 34,-44 40,-52! 45,-45 62,-34 64,-26! 52,-24 42,-20 34,2 20,10 -20,9 -44,10 -60,22! -62,2', { w: [2, 5], rough: 0.7, step: 4 }); Ink.boil = k; }
    g.save(); g.translate(x, y); g.scale(s * dir, s); g.rotate(Math.sin(ph) * 0.09); g.lineCap = 'round'; for (const [bx, o] of [[-36, 0], [-26, 1.6], [18, 0.6], [28, 2.2]]) { const a = Math.sin(ph + o) * 0.95; g.strokeStyle = INK; g.lineWidth = 7.5; g.beginPath(); g.moveTo(bx, 6); g.lineTo(bx + Math.sin(a) * 15, 20); g.lineTo(bx + Math.sin(a) * 29, 32 - Math.abs(a) * 5); g.stroke(); }
    nag.draw(g, INK, INK); g.fillStyle = pal().world ? pal().accent : SHEET; g.beginPath(); g.moveTo(24, -50); g.quadraticCurveTo(44, -80, 66, -46); g.lineTo(24, -50); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fill(); g.fillStyle = SHEET; g.beginPath(); g.arc(49, -38, 2.6, 0, TAU); g.fill(); g.strokeStyle = SHEET; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-30, -11); g.quadraticCurveTo(0, -8, 22, -14); g.stroke(); g.restore();
  }

  function gadget(id, o = {}) {
    const f = G[id]; sfx(SFX[id] || 'gad_' + id);
    if (!f || !V()) return wait(0.03);
    const U0 = U(), conv = (c) => { const q = c.size ? c : c.r !== undefined && B() ? Object.assign({ r: c.r, c: c.c }, B().cell(c.r, c.c)) : Object.assign({ size: 88 }, c), p = Stage.pageToScreen(q.x, q.y); return { x: p.x, y: p.y, px: q.x, py: q.y, z: q.size * U0, r: q.r, c: q.c }; };
    const C = (o.cells || []).map(conv), F = o.from ? conv(o.from) : C[0] || conv({ x: 0, y: 0 }), z = B() && B().state ? B().state.geo.cell * U0 : 80, quick = now - (last[id] === undefined ? -9 : last[id]) < 0.6; last[id] = now;
    if (!C.length && !/pocketVoid|ctrlV|photocopier|whoopee|principalsPhone|candycane/.test(id)) return wait(0.03);
    try { return wait(f(C, F, z, quick)); } catch (e) { console.error('BT.Fx: ' + id, e); return wait(0); }
  }

  // ================================================================ one frame
  function run(g, list) {
    for (const a of list) {
      const s = now - a.t0, u = s / Math.max(0.001, a.full || a.dur); if (u < 0 || u >= 1 || s >= a.dur) continue; if (!a.quit) { a.draw(g, u); continue; }
      const k = clamp((a.dur - s) / a.quit), y = a.mid ? a.mid() : a.y === undefined ? V().pageY : a.y; g.save(); g.translate(0, y); g.scale(1, Math.max(0.02, k)); g.translate(0, -y); a.draw(g, u); g.restore();
    }
  }
  function draw(g, t, dt) {
    const b = B(); if (b && b.state) b.over(g, t);
    dt *= b ? b.speed : 1; now += dt;
    if (queue.length) { const due = queue.filter((q) => q.t <= now); if (due.length) { queue = queue.filter((q) => q.t > now); due.sort((a, c) => a.t - c.t).forEach((q) => q.fn()); } }
    if (!acts.length && !bits.length) { if (flying) flying.land(); return; }
    Stage.screen(g); g.globalAlpha = 1; g.lineJoin = 'round';
    acts = acts.filter((a) => now < a.t0 + a.dur); if (flying && !flying.hold && now >= flying.t) flying.land();
    run(g, acts.filter((a) => a.under)); drawBits(g, dt); run(g, acts.filter((a) => !a.under && !a.top)); run(g, acts.filter((a) => a.top));
  }
  BT.Fx = { draw, letters, gadget, prime, warm, splash, burst, flecks, scraps, dust, crumbs, bubbles, sparks, number, word, callout, finish, parting, chain, chainWord, damage, total, silence, MILE, slam, throwInk, pour, hurt, ring, wash, drop, throwBall, candy,
    /* the last boss's color is never needed again */
    tidy() { glyphs.sweep((k) => !k.endsWith(SHEET) && !k.endsWith(LIGHT) && k.includes('#')); }, sweep() { glyphs.sweep(); }, get held() { return glyphs.held; },
    scene(o) { scene = o || {}; }, set topic(k) { topic = k; }, get topic() { return topic; }, get flying() { return !!flying && !flying.hold; }, get face() { return face; }, get speaking() { return !!voice && now < voice.a.t0 + voice.a.dur; }, set face(f) { face = f; },
    /* a number that was told to wait may go now */
    send() { if (flying && flying.hold) flying.act.send(); },
    clear() { const q = queue; bits = []; acts = []; queue = []; flying = voice = null; scene = {}; topic = null; q.forEach((e) => { if (e.wait) e.fn(); }); }, get busy() { return acts.length + bits.length; }, LADDER, CHAIN, COMBO, gadgets: Object.keys(G) };
})(window.BT = window.BT || {});

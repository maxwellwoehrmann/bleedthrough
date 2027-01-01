/* TIC TAC GO — BT.Board: the page, and everything that happens on it. docs/STAGE.md is the agreement.

   Board.open(run | null)       the page of run.duel lies there as it stands. null: an empty desk        Board.sync()   snap to the truth        Board.wrong() -> []   what on the paper disagrees with the rules        Board.free()   let go of every picture
   Board.play(event) -> Promise | undefined    one event of the rules (PLAY). It resolves when the next may begin, the picture keeps moving
   Board.rest({r,c} | null, what)     your next mark lies there in pencil, see-through and not yet written: at once, and with what (R.whatif, and red: the pencils that would still be open) the lines it would light, paler than what is lit, and what it stops
   Board.caret({r,c} | null)    the square a mouse or the arrow keys are on        Board.deny(r, c)  a tap that cannot count        Board.nudge()   nothing lies there yet: the sheet hops
   Board.threat(on)             a finger rests on HOLD: the red pencils jump        Board.targets(list | null, {id})  Board.pick(x0, y0, x1, y1)   where a gadget may go, and which one that thumb meant
   Board.count(part)            one part of a GO! is being counted: that X answers        Board.hide(cells | null)   they are in the air, somebody else draws them        Board.photo() -> canvas   the page as it stands, in full light: draw it at where()
   Board.at(r, c) Board.hit(x, y) Board.where()   stage pixels        Board.glyph(g, kind, x, y, size, {col, v})   a mark as it looks on the page        Board.warm() -> bool   paints one picture ahead
   Board.draw(g, t, dt)  Board.over(g, t)   under and over their hand        Board.busy  Board.speed  Board.sound  Board.state

   HOW IT IS PAINTED. All of it in stage pixels. The sheet itself (torn, dirty, with the rest of the pad below it) is painted once for every size of page. Two pictures lie still: the paper with what has soaked into it, and on glass above it the lines and the marks. Each has a name made of what is on it, and is painted again when that name changes: nobody has
   to remember to say so. Whatever moves is left out of them and drawn in between or on top. While something is lit brushed black comes in round the page (gloom), below the ink, and the paper stays white. What matters now lies above all of it: the yellow, the X's on it, what has just been written.
   X, O, soaked paper, red pencils and the yellow come from BT.Look and nowhere else, the sheet, its lines and the desk from BT.Marx.sheet. Red on the page is them, yellow is GO!, blue is you. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, Light = BT.Light, Marks = BT.Marks, Look = BT.Look, { TAU, clamp, lerp, outBack, outCubic, inCubic, noise1, rnd, canvas, drop } = Ink;
  const C = Look.C, NONE = [], PALE = '#ebe5d8', ROOM = 26, Sheet = BT.Marx.sheet;      // ROOM: so far the picture of the page goes on under the panel
  const Board = (BT.Board = { speed: 1, sound: true, TILT: 0 }); let S = null;

  // ================================================================ time
  const clock = {
    t: 0, q: [], in(s, fn) { if (s <= 0) fn(); else this.q.push({ t: this.t + s, fn }); }, wait(s) { return s <= 0 ? Promise.resolve() : new Promise((ok) => this.q.push({ t: this.t + s, fn: ok, wait: true })); },
    drop() { const q = this.q; this.q = []; q.forEach((e) => { if (e.wait) e.fn(); }); },      // forget the show, but leave nobody waiting
    tick(dt) { this.t += dt; if (!this.q.length) return; const due = this.q.filter((e) => e.t <= this.t); if (!due.length) return; this.q = this.q.filter((e) => e.t > this.t); due.sort((a, b) => a.t - b.t).forEach((e) => e.fn()); },
  };
  const calm = () => !!Stage.calm, up = (t0, dur) => (calm() ? 1 : clamp((clock.t - t0) / dur)), sfx = (id, i, o) => { if (Board.sound && BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, Object.assign(i === undefined || i === null ? {} : { pan: clamp((mid(i).x - S.mx) / (S.W * 0.65), -0.8, 0.8) }, o)); };

  // ================================================================ where things are
  /* left, right, top, foot: the sheet, before it was torn. bottom: what can be used of it. deep: where its picture ends; that is a little wider than the sheet, because the pad below it sticks out */
  /* A page has a margin on the left, for the holes and for whatever somebody had to write there. Three and four squares in a row give way for it, as far as a thumb allows (THUMB); more of them are small enough as it is and go from side to side, as the stage has laid them out.
     They still end at the right where they always did, and what is left over above and below them goes above, where the number of the page stands, and below, where the corner curls up. This is the only place that knows about it, everybody else asks for x0, y0 and z.
     With a margin there is room to be exact: the grid begins on a pixel of the glass and a square is an even number of them. So the pictures of the marks (pic: even too) lie pixel on pixel, which is sharper, and quicker as well because nothing has to be smoothed */
  const MARGIN = 35, THUMB = 84;
  function measure(rows, cols) {
    const v = Stage.view, n = Math.max(rows, cols), u = v.z || 1, side = !!v.side, more = side ? 7 * u : 0, left = v.pl + (side ? 2 : 4.5) * u, end = v.x0 + v.grid, want = Math.max(end - left - MARGIN * u, THUMB * n), own = n < 5 && want < v.grid, two = v.dpr / 2, pixel = (q) => (own ? Math.round(q * v.dpr) / v.dpr : q);
    const z = own ? Math.max(Math.floor(want / n * two), Math.ceil(THUMB * two)) / two : v.grid / n, all = z * n, spare = v.grid - all, x0 = pixel(end - all) + (n - cols) * z / 2, y0 = pixel(v.y0 + spare * (side ? 0.7 : 0.5)) + (n - rows) * z / 2;
    return { rows, cols, z, u, side, W: v.pr - v.pl + more * 2, ox: Math.round((v.pl - more) * v.dpr) / v.dpr, mx: v.pcx, D: v.dpr, key: [v.W, v.H, v.pl, v.flip].join(), x0, y0,
      left: v.pl + (side ? 2 : 4.5) * u, right: v.pr - (side ? 3 : 5) * u, top: v.pt + 1, foot: v.pb - (side ? 3 * u : 7), bottom: v.pb - (side ? ROOM : 0), deep: v.pb + (side ? 9 * u : ROOM), edge: v.pb - (side ? 4 : 0), cy: v.pt - 4, from: v.col && v.flip ? v.pl : 0, end: v.col && !v.flip ? v.pr : v.W, roof: v.short ? 0 : v.side ? v.top : v.pt - 8, floor: v.short ? v.H : v.side ? v.stripY : v.pb };
  }
  const id = (p) => (typeof p === 'number' ? p : p.r * S.cols + p.c), mid = (i) => ({ x: S.x0 + (i % S.cols + 0.5) * S.z, y: S.y0 + (Math.floor(i / S.cols) + 0.5) * S.z }), seedOf = (i) => Math.floor(i / S.cols) * 7 + (i % S.cols) * 3, pos = (i) => ({ r: Math.floor(i / S.cols), c: i % S.cols });
  Board.at = (r, c) => { const q = S ? mid(r * S.cols + c) : { x: 0, y: 0 }; return { x: q.x, y: q.y, size: S ? S.z : 0 }; };
  Board.hit = (x, y) => { if (!S) return null; const c = (x - S.x0) / S.z, r = (y - S.y0) / S.z, m = 12 * S.u / S.z; return c < -m || r < -m || c > S.cols + m || r > S.rows + m ? null : { r: clamp(Math.floor(r), 0, S.rows - 1), c: clamp(Math.floor(c), 0, S.cols - 1) }; };
  Board.where = () => { const q = S || measure(3, 3); return { x: (q.left + q.right) / 2, y: (q.top + q.foot) / 2, w: q.right - q.left, h: q.foot - q.top, tilt: 0 }; };

  // ================================================================ pictures
  /* small ones that are used again and again: painted once, as fine as the glass, 0,0 in the middle. side: how large, in stage pixels */
  const shelf = new Map(); let held = 0;
  const empty = () => { shelf.forEach((c) => drop(c)); shelf.clear(); held = 0; };
  function pic(name, side, draw) { const px = Math.ceil(side * S.D / 2) * 2, key = name + '@' + px; let c = shelf.get(key); if (!c) { if (held > 2.6e7) empty(); c = canvas(px, px); held += px * px * 4; const q = c.getContext('2d'); q.setTransform(S.D, 0, 0, S.D, px / 2, px / 2); draw(q); shelf.set(key, c); } return c; }
  const lay = (g, c) => { const w = c.width / S.D; g.drawImage(c, -w / 2, -w / 2, w, w); };
  /* large ones: as wide as the paper (upright that is the glass), from its upper edge to under the panel. ox, cy: where they begin */
  const large = (c) => { const w = Math.round(S.W * S.D), h = Math.round((S.deep - S.cy) * S.D); if (!c) return canvas(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  const onto = (c, draw) => { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(S.D, 0, 0, S.D, -S.ox * S.D, -S.cy * S.D); draw(g); g.restore(); return c; }, blit = (g, c) => g.drawImage(c, S.ox, S.cy, c.width / S.D, c.height / S.D), part = (g, c, [x, y, w, h]) => { const k = S.D; g.drawImage(c, (x - S.ox) * k, (y - S.cy) * k, w * k, h * k, x, y, w, h); }, at = (g, i, f) => { const p = mid(i), D = S.D; g.save(); g.translate(Math.round(p.x * D) / D, Math.round(p.y * D) / D); f(g); g.restore(); };

  /* where it is torn, and the lines on it. q: what has been measured */
  const torn = (q) => { q.seed = S.seed; q.cut = Sheet.cut(q); q.rim = q.cut.rim; q.lattice = Sheet.grid(q); return q; }, ruled = (g, q) => { const keep = Ink.boil; Ink.boil = 0; q.lattice.forEach((l) => l.fill(g, C.ink)); Ink.boil = keep; }, grid = (g) => ruled(g, S);
  /* The sheet with nothing on it but what somebody has written in its margin. A boss has unfolded his: it shows where. Paint and noise are a picture of their own, because the number at the top is another one on every page */
  const clean = (g) => {
    if (!S.names.sheet) { S.names.sheet = 'there'; S.sheet = onto(large(S.sheet), (h) => Sheet.paint(h, S, S.cut)); } blit(g, S.sheet); const d = D(), foe = d && d.foe; if (foe && foe.boss && S.rows > 3 && S.rows === S.cols) Sheet.folded(g, S, S.x0 + S.z * (S.rows - 1), S.y0 + S.z * (S.rows - 1)); Sheet.jot(g, S, { subject: foe && foe.subject, page: S.n || 1 });
  };
  /* While something is lit it gets dark round the page, and the page itself stays white: brushed black comes in from its corners. Once it is there it lies in S.both with everything else; on its way it grows towards the middle. It goes onto the paper and under the ink, so no mark is ever darker than another */
  const gloomy = () => { if (!S.names.gloom) { S.names.gloom = 'there'; S.gloom = onto(large(S.gloom), (h) => Sheet.gloom(h, S)); } return S.gloom; };
  function gloom(g, e) { if (e <= 0.01) return; const c = gloomy(); if (e >= 1) return blit(g, c); const x = (S.left + S.right) / 2, y = (S.top + S.foot) / 2, k = 1 + 0.22 * (1 - e) * (1 - e); g.save(); g.globalAlpha = e; g.translate(x, y); g.scale(k, k); g.translate(-x, -y); blit(g, c); g.restore(); }

  // ================================================================ marks
  const SOAK = 0.26, damp = (i) => (S.soak[i] ? S.soak[i].n : 0), sunk = (q, t) => (!q ? 0 : q.t0 < 0 || t >= q.t0 + SOAK || (t >= q.t0 && q.n < q.was) ? q.n : q.was);      // sunk: what the picture of the paper shows of it just now
  const make = (q, i) => ({ id: q.id, i, who: q.who || q.m || 'X', k: q.k && q.k !== 'x' ? q.k : null, by: q.by || null, up: q.up || 0, v: Look.v(q.id), t0: -9, glow: 0, anims: [], seed: q.id * 13 % 97 });
  const alone = new Set(), safe = (name, f) => { if (alone.has(name)) return undefined; try { return f(); } catch (e) { alone.add(name); console.error('BT.Board: ' + name, e); return undefined; } };      // a picture that goes wrong is left out from then on
  /* an O that somebody has brought up differently: his horse, her ears. The O itself is the one of everybody */
  const dressed = (g, m, wet) => { const flip = m.i % S.cols > (S.cols - 1) / 2; lay(g, pic('O' + m.k + m.v + flip + (wet > 1), S.z * 1.5, (q) => { q.scale(S.z / 100, S.z / 100); const M = { v: m.v, flip, pale: false, red: C.red, dark: '#8d0f10', C: Marks.C, F: (s, w, o) => Ink.form(s, Object.assign({ w: w || [1.4, 3.4], step: 3 }, o)), o(k = 1, x = 0, y = 0) { q.save(); q.translate(x, y); q.scale(k, k); Look.O(q, 100, { v: m.v, wet: wet > 1 ? 4 : 0 }); q.restore(); } }; safe('O ' + m.k, () => Marks.OKIND[m.k](q, M)); if (wet > 1) Marks.halo(q, S.z * S.D * 0.046); })); };
  /* the mark as it is, its middle at 0,0. k: as far as it is written */
  function ink(g, m, k = 1) {
    const z = S.z, wet = m.hot ? 2 : damp(m.i); if (m.who === 'O') { if (m.k && Marks.OKIND && Marks.OKIND[m.k] && k >= 1) dressed(g, m, wet); else Look.O(g, z, { v: m.v, k, soak: wet }); if (S.masks && BT.Feats) safe('mask', () => BT.Feats.mask(g, 0, 0, z * 0.86)); return; }
    if (!m.k) { Look[m.by === 'brother' ? 'crayon' : 'X'](g, z, { v: m.v, k, soak: wet }); if (m.up && k >= 1) foot(g, m.up); return; }
    if (!safe('X ' + m.k, () => { Marks.draw(g, m.k, z, { v: m.v, k, up: m.up, px: S.px, soak: wet }); return true; })) Look.X(g, z, { v: m.v, k, soak: wet }); if (m.up && k >= 1 && m.k !== 'dice') foot(g, m.up);
  }
  /* ink it has grown, at its foot */
  const foot = (g, n) => tag(g, '+' + n, 0, S.z * 0.4, Math.max(11, S.z * 0.17), C.cream, C.blue);

  // ================================================================ letters
  const word = (g, s, x, y, z, col) => { g.font = z + 'px Thick'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y + z * 0.355); }, wide = (g, s, z) => { g.font = z + 'px Thick'; return g.measureText(s).width; };
  /* a word on a dab of paint: one short flat pull of a brush, with a lively edge, and split where it ends. A thin line round it, paper round dark paint and ink round light, so that it can be read at once wherever it hops off. For a letter of size 1 */
  const DABS = new Map(), light = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 140; };
  function dab(w, v) {
    const key = Math.round(w * 5) + '/' + v; let p = DABS.get(key); if (p) return p; const R = rnd(v * 71 + 9), a = Math.round(w * 5) / 10, b = 0.62, m = Math.max(3, Math.round(a * 2 / 0.3)), P = []; for (let i = 0; i <= m; i++) P.push([-a + a * 2 * i / m, -b + R.range(-0.05, 0.05) - 0.04 * Math.sin(i / m * 3.1)]);
    [[0.2, -0.44], [0.05, -0.3], [0.38, -0.12], [0.1, 0.06], [0.28, 0.2], [0.04, 0.38], [0.14, 0.5]].forEach(([x, y]) => P.push([a + x * R.range(0.7, 1.25), y + R.range(-0.04, 0.04)])); for (let i = m; i >= 0; i--) P.push([-a + a * 2 * i / m, b + R.range(-0.05, 0.05)]); [[0.09, 0.34], [0.02, 0.1], [0.12, -0.14], [0.05, -0.38]].forEach(([x, y]) => P.push([-a - x * R.range(0.6, 1.3), y]));
    p = new Path2D(); P.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); DABS.set(key, p); return p;
  }
  function tag(g, s, x, y, z, back, col, k = 1) {
    s = String(s); const w = wide(g, s, z) + z * 0.36, v = (s.length * 3 + s.charCodeAt(s.length - 1)) % 5, a = w / 2, m = a + z * 0.5; if (k <= 0.02) return; g.save(); const x1 = clamp(x, S.ox + m, S.ox + S.W - m); g.translate(x1, y); if (x - S.ox < a) g.translate(x - x1, 0); g.scale(k, k); g.rotate((v - 2) * 0.018);
    g.save(); g.scale(z, z); const p = dab(w / z, v); g.lineJoin = 'round'; g.lineWidth = 0.2; g.strokeStyle = light(back) ? C.ink : C.cream; g.stroke(p); g.fillStyle = back; g.fill(p); g.restore(); word(g, s, 0, 0, z, col); g.restore();
  }

  // ================================================================ how things move
  /* an animation bends the pose of a mark for a while: fn(P, u, m). Several can run at once */
  const anim = (m, dur, fn, o = {}) => { if (calm()) { if (o.done) o.done(); return; } m.anims.push({ t0: clock.t + (o.delay || 0), dur, fn, pre: o.pre, done: o.done }); };
  const punch = (k) => (P, u) => { const s = 1 + k * Math.pow(1 - u, 2.2) * Math.cos(u * 8); P.sx *= s; P.sy *= s; }, away = (P) => { P.hide = true; };
  function pose(m, t) {
    const q = mid(m.i), P = (m.P = m.P || {}); Object.assign(P, { x: q.x, y: q.y, sx: 1, sy: 1, rot: 0, a: 1, k: 1, lift: 0, hide: false, cut: 0 }); if (!m.anims.length) return P; let over = null;
    for (const a of m.anims) { const u = (t - a.t0) / a.dur; if (u < 0) { if (a.pre) a.pre(P); continue; } a.fn(P, Math.min(1, u), m); if (u >= 1) (over = over || []).push(a); } if (over) { m.anims = m.anims.filter((a) => !over.includes(a)); over.forEach((a) => a.done && a.done()); } return P;
  }
  function put(g, m, a = 1) {
    const P = m.P; if (P.hide || P.a * a < 0.02) return; g.save(); g.translate(P.x, P.y - P.lift); if (P.a * a < 1) g.globalAlpha = P.a * a; if (P.cut) { halves(g, P, (q) => ink(q, m)); g.restore(); return; } if (P.rot) g.rotate(P.rot); if (P.sx !== 1 || P.sy !== 1) g.scale(P.sx, P.sy); ink(g, m, P.k); g.restore();
  }
  /* something has been cut through: P.dir the way the cut went, P.cut 0..1 how far the halves have fallen apart */
  function halves(g, P, draw) { const u = P.cut, z = S.z, s = 1 - u * u; for (const d of [-1, 1]) { g.save(); g.rotate(P.dir); g.translate(z * 0.34 * u * (P.on || 0), d * z * 0.3 * outCubic(u)); g.rotate(d * 0.5 * u); g.scale(s, s); g.beginPath(); if (d < 0) g.rect(-z, -z, z * 2, z); else g.rect(-z, 0, z * 2, z); g.clip(); g.rotate(-P.dir); draw(g); g.restore(); } }
  /* the sheet is loose: what lands on one side of it tips it */
  const bump = (i, f) => { const k = S.kick, q = mid(i); if (calm()) return; k.vy += 34 * f * S.u; k.vr += (q.x - S.mx) * 0.0011 * f; };
  function spring(dt) { const k = S.kick, n = Math.max(1, Math.ceil(Math.min(dt, 0.25) / 0.012)); dt = Math.min(dt, 0.25) / n; for (let i = 0; i < n; i++) for (const a of ['y', 'r']) { const v = 'v' + a; k[v] += (-1200 * k[a] - 30 * k[v]) * dt; k[a] += k[v] * dt; } }
  /* the pen comes down: a few short cuts all round it, and they are gone */
  const spray = (i, col, o) => { if (!calm()) S.sprays.push(Object.assign({ i, col, t0: clock.t, n: 8, r: 0.5, l: 0.2 }, o)); };
  function sprays(g, t) {
    if (!S.sprays.length) return; S.sprays = S.sprays.filter((q) => t - q.t0 < 0.17); for (const q of S.sprays) { const u = (t - q.t0) / 0.17; if (u < 0) continue; const p = q.x === undefined ? mid(q.i) : q, z = S.z; g.fillStyle = q.col; g.beginPath(); for (let k = 0; k < q.n; k++) { const a = (k + 0.5) / q.n * TAU + 0.16 * noise1(k * 3.1, q.i), c = Math.cos(a), s = Math.sin(a), sq = q.r > 0.7 ? 1 / Math.max(Math.abs(c), Math.abs(s)) : 1, r0 = z * (q.r * sq + 0.16 * outCubic(u)), r1 = r0 + z * q.l * (0.7 + 0.5 * ((k * 5) % 3) / 2) * (1 - u), w = z * 0.034 * (1 - u); g.moveTo(p.x + c * r0 - s * w, p.y + s * r0 + c * w); g.lineTo(p.x + c * r1, p.y + s * r1); g.lineTo(p.x + c * r0 + s * w, p.y + s * r0 - c * w); g.closePath(); } g.fill(); }
  }
  /* X: two pulls, a little too big, and home. O: one pull. by: it writes itself, quicker and from above */
  const X_IN = 0.13, O_IN = 0.2;
  function write(m, o = {}) {
    const x = m.who === 'X', T = o.dur || (x ? X_IN : O_IN), delay = o.delay || 0; m.t0 = clock.t + delay; if (calm()) return; m.glow = clock.t + delay + 0.55;
    anim(m, T, (P, u) => { P.k = x ? Math.max(0.05, u) : 0.05 + 0.95 * (1 - Math.pow(1 - u, 1.4)); if (o.from) { const s = 1 + o.from * (1 - u) * (1 - u); P.sx *= s; P.sy *= s; } }, { delay, pre: away, done: () => { if (!S) return; anim(m, 0.2, punch(x ? 0.17 : 0.13)); bump(m.i, x ? 0.9 : 0.7); spray(m.i, x ? C.blue : C.red); } });
  }
  /* somebody small writes it for you. He takes his time, and nobody waits for him: it is there already, and it counts */
  const SMALL = 0.66; function scribble(m) { m.t0 = clock.t; if (calm()) return; m.till = clock.t + SMALL; m.glow = m.till + 0.5; anim(m, SMALL, (P, u) => { P.k = clamp(u, 0.01, 0.999); }, { pre: away, done: () => { if (S) anim(m, 0.2, punch(0.1)); } }); [0, 0.56].forEach((u) => clock.in(u * SMALL, () => { if (S && S.on[m.i] === m) sfx('pencil_line', m.i, { secs: 0.25, pitch: -5 }); })); }
  /* comes down in one piece: a stamp */
  const drops = (m, delay, from = 0.8) => { m.t0 = clock.t + delay; if (calm()) return; m.glow = clock.t + delay + 0.6; anim(m, 0.1, (P, u) => { const s = 1 + from * (1 - u * u); P.sx *= s; P.sy *= s; P.a = clamp(u * 4); }, { delay: Math.max(0, delay - 0.1), pre: away, done: () => anim(m, 0.18, punch(-0.12)) }); };
  const leave = (m, dur, fn, delay = 0) => { m.faint = covers(m.i); if (S.on[m.i] === m) S.on[m.i] = null; m.anims = []; if (calm()) return; S.gone.push(m); anim(m, dur, fn, { delay, done: () => { if (S) S.gone = S.gone.filter((q) => q !== m); } }); };
  const shrink = (P, u) => { const s = 1 - inCubic(u); P.sx *= s * (1 + 0.3 * u); P.sy *= s; P.rot += u * 0.5; };
  const say = (i, text, back = C.ink, col = C.cream, o) => { if (text !== undefined && text !== null && text !== '') S.tags.push(Object.assign({ i, text: String(text).toUpperCase(), back, col, t0: clock.t, dur: 0.6, z: clamp(S.z * 0.24, 17, 26) * S.u }, o)); };

  // ================================================================ open, sync, wrong
  const fresh = () => ({ on: Array(S.rows * S.cols).fill(null), soak: Array(S.rows * S.cols).fill(null), gone: [], lines: new Map(), plan: new Map(), fallen: [], shut: new Map(), signs: NONE, signT: 0, omen: null, frog: null, bolt: null, moments: [], his: null, slits: [], creases: [], press: null, feats: [], feat: null, masks: false, tags: [], sprays: [], finger: null, caret: null, targets: null, grab: null, away: new Set(), batch: null, film: null });
  const D = () => S.run.duel, layout = () => { Object.assign(S, measure(S.rows, S.cols)); if (S.finger) S.finger.box = null; S.px = Marks ? Marks.step(S.z * S.D) : 0; torn(S); S.names = {}; };
  const lineOf = (l) => ({ key: l.key || l.cells.map(id).sort((a, b) => a - b).join('.'), c: l.cells.map(id), dir: l.dir || way(l.cells), t0: -9, off: 0 });
  const way = (L) => { if (L.length < 2) return null; let n = 1; while (n < L.length - 1 && Math.max(Math.abs(L[n].r - L[n - 1].r), Math.abs(L[n].c - L[n - 1].c)) > 1) n++; const dr = Math.sign(L[n].r - L[n - 1].r), dc = Math.sign(L[n].c - L[n - 1].c), one = (d, k, all) => d === k || (L.length > 2 && d === k - Math.sign(k) * all); return L.every((q, i) => !i || (one(q.r - L[i - 1].r, dr, S.rows) && one(q.c - L[i - 1].c, dc, S.cols))) ? (dr ? (dc ? (dr === dc ? 'd' : 'a') : 'v') : 'h') : null; };
  Board.open = (run) => {
    clock.drop(); if (S) pictures(S).forEach((c) => drop(c)); S = null; Light.lit = false; const d = run && run.duel; if (!d) { if (BT.Feats) BT.Feats.sweep(); return Board; }
    S = { run, seed: BT.util.hash(run.seed + '/' + d.foe.subject + '/' + run.period) % 997, rows: d.size.rows, cols: d.size.cols, kick: { y: 0, r: 0, vy: 0, vr: 0 }, n: d.page || 1, jobs: null, shows: {} }; layout(); Object.assign(S, fresh()); Board.sync(); return Board;
  };
  const pictures = (q) => [q.sheet, q.gloom, q.desk, q.paper, q.glass, q.low, q.both, q.strips, q.ghost, q.old, q.big, q.small];
  Board.free = () => { clock.drop(); if (S) pictures(S).forEach((c) => drop(c)); S = null; empty(); Look.clear(); Light.lit = false; };
  Board.sync = () => {
    if (!S || !D()) return; const d = D(); S.n = d.page || 1; if (d.size.rows !== S.rows || d.size.cols !== S.cols) return void Board.open(S.run); const was = new Map(S.on.filter(Boolean).map((m) => [m.id, m.v])), keep = { finger: S.finger, caret: S.caret, targets: S.targets }; clock.drop(); Object.assign(S, fresh(), keep, { line: null, until: 0, gen: (S.gen || 0) + 1 });
    d.cells.forEach((c, i) => { if (c.m) { const m = make(c, i); if (was.has(c.id)) m.v = was.get(c.id); S.on[i] = m; } if (c.shut) S.shut.set(i, { why: c.why, t0: -9 }); if (c.soak) S.soak[i] = { n: c.soak, was: 0, t0: -9 }; });
    if (d.lit.length) { let L = NONE; try { L = BT.Rules.imagine(S.run).rows('X'); } catch (e) { /* then by their names */ } d.lit.forEach((key) => { const q = L.find((l) => l.key === key), c = q ? q.i : (key.match(/\d+/g) || NONE).map(Number); S.lines.set(key, lineOf({ key, cells: c.map(pos), dir: q && q.dir })); }); }
    (d.plan || NONE).forEach((i) => S.plan.set(i, { t0: -9, v: penOf(i) })); S.signs = d.signs || NONE; S.signT = -9; S.omen = d.omen ? Object.assign({ t0: -9 }, d.omen) : null; if (d.mem && d.mem.frog !== undefined && d.mem.frog !== null) S.frog = { i: d.mem.frog, from: null, t0: -9 }; S.masks = !!(d.mem && d.mem.twoFaces); Light.lit = S.lines.size > 0;
  };
  const penOf = (i) => (i * 7 + S.seed) % 5;      // whose hand holds the red pencil there, and will hold the pen
  Board.wrong = () => {
    if (!S || !D() || D().over) return []; const d = D(), out = [], say2 = (what, a, b) => { if (a !== b) out.push(`${what}: ${a || '-'} is drawn, ${b || '-'} is there`); };
    d.cells.forEach((c, i) => { const m = S.on[i]; say2('square ' + i, m ? m.who + (m.k || '') + '#' + m.id + (m.by || '') : '', c.m ? c.m + (c.k || '') + '#' + c.id + (c.by || '') : ''); say2('soaked ' + i, damp(i), c.soak); say2('shut ' + i, S.shut.has(i), !!c.shut); });
    say2('lit', [...S.lines.values()].filter((l) => !l.off).map((l) => l.key).sort().join(' '), d.lit.slice().sort().join(' ')); say2('red pencils', [...S.plan.keys()].sort((a, b) => a - b).join(), (d.plan || NONE).slice().sort((a, b) => a - b).join()); if (S.away.size) out.push('somebody has not put down ' + [...S.away].join()); return out;
  };
  Object.defineProperty(Board, 'busy', { get: () => !!S && (!!S.film || S.feats.length > 0 || clock.q.some((e) => e.wait) || S.on.some((m) => m && m.anims.length)) });
  /* a film waits until the show before it has got to the point (the metronome swings, and then it hits) */
  Board.shown = () => { const f = S && S.feat, left = f && !calm() ? f.t0 + f.hold - clock.t : 0; return left > 0 ? clock.wait(left) : null; };
  Object.defineProperty(Board, 'state', { get: () => S });
  /* half of it is said: what is to be moved. The next tap says where to */
  Object.defineProperty(Board, 'grab', { get: () => !!(S && S.grab) });
  /* every picture has come back empty: they go, and page and warm see that they are not there. A film of the page goes on if all it needs is the page as it is now. What lay there before cannot be painted any more: then the new page simply lies there */
  const ALIVE = ['in', 'unfold', 'fold', 'globe', 'swirl']; Ink.onWiped(() => { empty(); if (!S) return; drop(...pictures(S), S.dry); S.sheet = S.gloom = S.desk = S.paper = S.glass = S.low = S.both = S.strips = S.ghost = S.old = S.big = S.small = S.dry = S.jobs = null; S.names = {}; S.warmOf = ''; });
  Stage.onResize((v, lost) => { if (!S) return; const F = S.film; if (lost && F && ALIVE.includes(F.kind)) F.name = null; else S.film = null; layout(); if (S.film && F.kind === 'unfold') { S.small = onto(large(S.small), (g) => bare(g, torn(measure(F.from, F.from)))); S.big = onto(large(S.big), (g) => bare(g, S)); } });

  // ================================================================ events
  const LATE = 0.5, BLOCK = { stamp: 1, mirrorTape: 0.5, butterfly: 0.6, projector: 0.5 };      // whoever puts many X's down at once, and how hard
  /* A line that runs over the edge and in again on the other side (Pangaea) lies there in pieces: each [its squares, is it cut off at its near end, at its far end] */
  const STEP = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] };
  const runs = (l) => { const w = STEP[l.dir], out = [[l.c.slice(0, 1), false, false]]; for (let i = 1; i < l.c.length; i++) { const p = pos(l.c[i - 1]), q = pos(l.c[i]); if (w && ((q.r - p.r) * w[0] < -1 || (q.c - p.c) * w[1] < -1)) { out[out.length - 1][2] = true; out.push([[], true, false]); } out[out.length - 1][0].push(l.c[i]); } return out; };
  const pieces = (l) => runs(l).map(([c]) => ({ dir: l.dir, c }));
  /* the whole row, column or slanted line a stroke runs through: from edge to edge */
  function ray(l) {
    const [dr, dc] = STEP[l.dir] || [0, 0]; if (!dr && !dc) return null; let r = Math.floor(l.c[0] / S.cols), c = l.c[0] % S.cols; const inside = (y, x) => y >= 0 && x >= 0 && y < S.rows && x < S.cols, on = []; while (inside(r - dr, c - dc)) { r -= dr; c -= dc; } for (; inside(r, c); r += dr, c += dc) on.push(r * S.cols + c);
    return { on, dir: Math.atan2(dr, dc), a: mid(on[0]), b: mid(on[on.length - 1]) };
  }
  const block = (src) => {      // all of them hang in the air until the last one is there, and come down in one picture
    const land = clock.t + 0.15, B = (S.batch = { src, cells: [], land, t0: clock.t }); S.until = land + 0.08; const me = S;
    clock.in(calm() ? 0.01 : 0.15, () => {
      if (S !== me || !B.cells.length) return; const f = BLOCK[src] || 0.5, hand = B.hand === undefined || src !== 'stamp' ? [] : [B.hand], L = B.cells.concat(hand), R = L.map((i) => Math.floor(i / S.cols)), Q = L.map((i) => i % S.cols), r0 = Math.min(...R), r1 = Math.max(...R), c0 = Math.min(...Q), c1 = Math.max(...Q), x = S.x0 + (c0 + c1 + 1) / 2 * S.z, y = S.y0 + (r0 + r1 + 1) / 2 * S.z;
      Stage.shake(0.34 * f); S.kick.vy += 90 * f * S.u; S.kick.vr += (x - S.mx) * 0.002 * f; sfx('block', L[L.length >> 1], { tier: src === 'stamp' ? 1 : 0 }); if (src === 'stamp') { S.print = { x, y, w: (c1 - c0 + 1) * S.z, h: (r1 - r0 + 1) * S.z, t0: clock.t }; spray(L[0], C.blue, { x, y, n: 16, r: (c1 - c0 + 1.2) / 2, l: 0.34 }); hand.forEach((i) => { if (S.on[i]) anim(S.on[i], 0.2, punch(-0.14)); }); } else B.cells.forEach((i) => spray(i, C.blue, { n: 6 }));
    }); return B;
  };
  const PLAY = {
    page(e) {
      const { rows, cols } = D().size, grows = Math.max(rows, cols) > Math.max(S.rows, S.cols), first = !(e.n > 1), t = clock.t, soaks = e.soaks || NONE, back = S.soak, from = S.rows, set = (after) => soaks.forEach((q) => { S.soak[id(q)] = { n: q.n, was: 0, t0: calm() ? -9 : t + after(id(q)) }; });
      if (!calm()) { if (!first) S.old = onto(large(S.old), still); else if (grows) S.small = onto(large(S.small), (g) => bare(g, S)); }
      S.n = e.n || 1; if (rows !== S.rows || cols !== S.cols) { Object.assign(S, { rows, cols }); layout(); } Object.assign(S, fresh()); S.until = 0; Light.lit = false; (e.marks || NONE).forEach((q) => { S.on[id(q)] = make(q, id(q)); }); if (calm()) { set(() => 0); return 0; }
      if (!first) { S.film = { kind: 'turn', t0: t, dur: 0.6, back }; sfx('page_full'); set((i) => 0.54 * (1.02 - (mid(i).x - S.left) / (S.right - S.left)) + 0.12); if (soaks.length) clock.in(0.2, () => sfx('soak', null, { n: Math.min(5, soaks.length), gap: 0.07, vol: 0.6, pan: 0.6, to: -0.6 })); return 0.76; }
      set(() => 0.2); if (grows) { S.film = { kind: 'unfold', t0: t, dur: 0.74, from }; S.big = onto(large(S.big), (g) => bare(g, S)); sfx('page_big'); clock.in(0.3, () => { S.kick.vr += 0.1; }); clock.in(0.5, () => { S.kick.vy += 130 * S.u; Stage.shake(0.22); }); return 0.74; }
      if (S.seen) return 0.05; S.film = { kind: 'in', t0: t, dur: 0.26 }; sfx('paper_slide'); return 0.24;      // it lies there already, or they push it over to you
    },
    turn(e) { S.nth = 0; S.masks = false; S.spent = null; plan(e.plan || NONE); S.omen = e.omen ? (S.omen && S.omen.id === e.omen.id ? Object.assign(S.omen, e.omen) : Object.assign({ t0: clock.t }, e.omen)) : null; S.on.forEach((m, i) => { const c = D().cells[i]; if (m && c && c.id === m.id) m.up = c.up || 0; }); return 0; },
    plan(e) { plan(e.plan || NONE, e.src); return 0; },
    mark(e) {
      const i = id(e), x = e.who === 'X', red = S.plan.get(i), m = make(e, i), t = clock.t, step = (S.nth = (S.nth || 0) + 1); if (S.on[i]) leave(S.on[i], 0.1, shrink); if (S.finger) { if (x && e.src === 'hand' && S.finger.i === i) { S.finger.done = t; S.finger.gone = t + 0.6; } else if (S.finger.i === i) Board.rest(null); } S.away.delete(i); S.on[i] = m;
      if (red) { if (x && printing(e)) S.plan.delete(i); else fall(i, x ? 'cut' : 'taken'); if (!x) m.v = red.v; }
      const due = x ? dueAt(e, i) : -1; if (due >= 0) { lands(m, due); return 0; }
      if (x && e.src in BLOCK) { const B = S.batch && S.batch.src === e.src && t < S.batch.land ? S.batch : block(e.src); if (B.hand === undefined) B.hand = S.hand; B.cells.push(i); drops(m, Math.max(0, B.land - t)); return 0; }
      if (x && S.press && e.src === S.press.src) { m.glow = S.press.end + 0.5; if (t >= S.press.end) printed([i]); return 0; } if (x && e.by === 'brother') { scribble(m); return 0.06; }
      if (x && S.press && t < S.press.end) { write(m, { dur: 0.1, from: 0.35, delay: S.press.end - t }); return 0; }      // somebody else writes something as well: when the paper is flat again
      if (e.src === 'hand') { S.hand = i; write(m); sfx(red ? 'blocked' : 'draw_x', i); return 0.12; } if (x) { write(m, { dur: 0.1, from: 0.35 }); sfx('draw_back', i, { step }); return 0.08; }
      const way = !calm() && BT.Signs && BT.Signs.enter ? BT.Signs.enter(e, seen(t)) : null; if (way) { m.t0 = t; m.glow = t + 0.6; anim(m, way.dur, way.fn, { done: () => { if (S) { anim(m, 0.18, punch(-0.14)); bump(i, 0.9); spray(i, C.red); } } }); sfx('draw_o', i, { vol: 0.8 }); return way.wait; }
      write(m, e.src === 'lead' ? { dur: 0.16 } : {}); sfx('draw_o', i, { vol: e.src === 'lead' ? 0.4 : 0.8 }); return e.src === 'lead' ? 0.09 : 0.2;
    },
    lit(e) {
      if (S.finger && S.finger.done !== undefined) S.finger.gone = clock.t + SHOOT; const now = new Set(e.lines.map((l) => l.key)), t = clock.t, gap = Math.min(0.08, 0.36 / Math.max(1, e.fresh ? e.fresh.length : 1)); let j = 0; S.lines.forEach((l, k) => { if (!now.has(k) && !l.off) l.off = t; });
      e.lines.forEach((l) => { const old = S.lines.get(l.key); if (old && !old.off) return; const q = lineOf(l); q.t0 = t + gap * j++ + q.c.reduce((a, i) => Math.max(a, S.on[i] && S.on[i].till ? S.on[i].till - t : 0), 0); S.lines.delete(l.key); S.lines.set(l.key, q); q.c.forEach((i, n) => { const m = S.on[i]; if (m) anim(m, 0.28, punch(0.26), { delay: q.t0 - t + 0.04 * n }); }); });
      Light.lit = [...S.lines.values()].some((l) => !l.off); if (!j) return 0; const fresh = [...S.lines.values()].filter((l) => !l.off && l.t0 >= t), was = S.lines.size - fresh.length, one = fresh[fresh.length - 1]; fresh.slice(0, 3).forEach((l, n) => clock.in(l.t0 - t, () => sfx('lit', l.c[l.c.length >> 1], { step: was + n + 1, n: l.c.length }))); bump(one.c[1], 1); return calm() ? 0.05 : 0.12 + gap * j;
    },
    hold() { S.masks = false; S.lines.forEach((l) => { if (!l.off) l.c.forEach((i, n) => { const m = S.on[i]; if (m && !m.anims.length) anim(m, 0.3, punch(-0.13), { delay: 0.02 * n }); }); }); return 0.12; },
    go(e) { S.going = e.lines.map(lineOf); S.targets = null; done(); return 0; },
    clear(e) {
      S.tags = []; const t = clock.t, gone = (c, f, dur, delay) => { const i = id(c), m = S.on[i]; if (!m) return; if (S.away.has(i)) { S.on[i] = null; m.anims = []; } else leave(m, dur, f, delay); };
      if (e.who === 'O') { if (S.his) S.his.off = t; e.cells.forEach((c, n) => gone(c, shrink, 0.18, 0.02 * n)); S.away.clear(); return 0.1; }
      const L = (S.going || [...S.lines.values()]).reduce((a, l) => a.concat(pieces(l)), []).map(ray).filter(Boolean), far = (i, q) => Math.hypot(mid(i).x - q.a.x, mid(i).y - q.a.y) / S.z; S.lines.clear(); S.going = null; Light.lit = false; S.slits = calm() ? [] : L.map((q) => ({ q, t0: t }));
      e.cells.forEach((c) => gone(c, (P, u) => { const s = 1 - inCubic(u); P.sx *= s; P.sy *= s; P.lift = S.z * 0.3 * u; }, 0.12)); (e.stay || NONE).forEach((c) => { const m = S.on[id(c)]; if (m) anim(m, 0.3, punch(0.24)); }); S.away.clear();
      e.wiped.forEach((c) => { const i = id(c), q = L.find((k) => k.on.includes(i)), a = q ? q.dir : 0.5; gone(c, (P, u) => { P.dir = a; P.on = 1; P.cut = Math.max(0.001, u); }, 0.3, q ? 0.018 * far(i, q) : 0); }); e.soaks.forEach((c) => { const i = id(c), q = L.find((k) => k.on.includes(i)); bloom(i, c.n, 0.06 + (q ? 0.03 * far(i, q) : 0)); }); return 0.16;
    },
    /* three of theirs: they stand in ink now, one after the other */
    his(e) { S.plan.clear(); S.fallen = []; S.targets = null; done(); S.his = { lines: e.lines.map(lineOf), t0: clock.t }; S.his.lines.forEach((l) => l.c.forEach((i, n) => { const m = S.on[i]; if (m) anim(m, 0.3, punch(0.34), { delay: 0.05 + 0.07 * n }); })); return 0.26; },
    /* The inkblot: one half of the page comes over the other, and what lies face to face prints. It tells of the fold first, and of everything it leaves behind while the paper is still shut (printing): so it is there when it opens, and not before.
       Whoever wants no movement sees where the crease is, and then the prints */
    fold(e) {
      if (e.way === 'flat') return 0; const t = clock.t, side = e.way !== 'down', still = calm(), all = still ? CREASE : SHUT + LIE + OPEN + REST, end = t + (still ? CREASE : SHUT + LIE + OPEN); S.press = { src: e.src, open: t + (still ? CREASE : SHUT + LIE), end }; S.until = t + all; S.creases.forEach((q) => { q.off += all; }); S.creases.push({ side, t0: still ? t : t + SHUT, off: end + 0.3 }); if (still) return 0.3;
      const L = e.cells.map(id), a = L.length ? mid(L[0]).x : S.mx; S.film = { kind: 'fold', t0: t, dur: SHUT + LIE + OPEN, side }; sfx('paper_turn', null, { vol: 1 }); clock.in(SHUT, () => { S.kick.vy += 170 * S.u; S.kick.vr += side ? 0.05 : 0; Stage.shake(0.3); sfx('block', null, { vol: 0.9 }); if (L.length) sfx('stain', L[0], { vol: 0.8 }); });
      clock.in(SHUT + LIE, () => sfx('paper_lift', null, { vol: 1.2, pan: clamp((a - S.mx) / S.W, -0.6, 0.6) })); clock.in(SHUT + LIE + OPEN, () => printed(L)); return SHUT;
    },
    soak(e) { if (printing(e)) { e.cells.forEach((c, n) => bloom(id(c), c.n, Math.max(0, S.press.open - clock.t) + 0.05 + 0.02 * n)); return 0; } e.cells.forEach((c, n) => bloom(id(c), c.n, 0.03 * n)); const a = id(e.cells[0]), z = id(e.cells[e.cells.length - 1]); sfx('soak', a, { n: e.cells.length, deep: e.cells.filter((c) => c.n > 1).length, to: clamp((mid(z).x - S.mx) / (S.W * 0.65), -0.8, 0.8) }); return 0.14; },
    rub(e) {
      outage(e.cells.map(id)); if (printing(e)) { e.cells.forEach((c) => { S.on[id(c)] = null; }); return 0; }      // printed over
      const L = e.cells.map((c) => S.on[id(c)]).filter(Boolean), T = BT.Signs; if (!L.length) return 0; if (dueAt(e) >= 0) { const o = S.feat.out || { dur: 0.14, fn: shrink }; L.forEach((m) => leave(m, o.dur, o.fn, dueAt(e, m.i))); return 0; }
      /* a hole on the page: they go round it once and are gone */
      if (e.src === 'pocketVoid' && T && !calm()) { const holes = [...S.shut].filter((q) => q[1].why === 'void').map((q) => q[0]); if (holes.length) { L.forEach((m, n) => { const a = mid(m.i), far = (i) => Math.hypot(mid(i).x - a.x, mid(i).y - a.y), h = holes.reduce((x, y) => (far(y) < far(x) ? y : x)), b = mid(h); leave(m, 0.42, (P, u) => T.swallow(P, u, { x: b.x - a.x, y: b.y - a.y }), 0.04 * n); }); sfx('erase', L[0].i, { vol: 0.7 }); return 0.36; } }
      /* somebody has taken them: they go the way he does it */
      const way = T && T.leave && !calm() ? T.leave(e, seen(clock.t), S.moments) : null; if (way) { L.forEach((m, n) => leave(m, way.dur, way.fn, way.after ? way.after(m) : (way.step || 0) * n)); sfx('pop', L[0].i, { vol: 0.8 }); return way.wait; }
      /* a cherry bomb: they fly, away from it */
      const boom = e.src === 'bomb' && !calm() ? S.on.filter((m) => m && m.k === 'bomb').sort((a, b) => b.id - a.id)[0] : null; if (boom) { const o = mid(boom.i); spray(boom.i, C.ink, { n: 12, r: 0.62, l: 0.9 }); Stage.shake(0.3); bump(boom.i, 2); L.forEach((m) => { const p = mid(m.i), d = Math.hypot(p.x - o.x, p.y - o.y) || 1; m.anims = []; leave(m, 0.36, (P, u) => { const k = S.z * 2.4 * outCubic(u); P.x += (p.x - o.x) / d * k; P.y += (p.y - o.y) / d * k + S.z * 1.6 * u * u; P.rot += (p.x < o.x ? -5 : 5) * u; const s = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4; P.sx *= s; P.sy *= s; }); }); sfx('bomb', boom.i); return 0.22; }
      L.forEach((m, n) => leave(m, 0.24, (P, u, q) => { P.x += Math.sin(u * 26 + q.seed) * S.z * 0.06 * (1 - u); if (u > 0.35) shrink(P, (u - 0.35) / 0.65); }, 0.03 * n)); sfx('erase', L[0].i, { vol: 0.7 }); return 0.14;
    },
    flip(e) { outage(e.cells.map(id)); e.cells.forEach((c, n) => { const i = id(c), m = S.on[i]; if (!m) return; const turn = () => { m.who = c.to; m.k = m.by = null; m.up = 0; }; if (calm()) return turn(); const due = dueAt(e, i); if (due >= 0) { m.glow = clock.t + due + 0.6; anim(m, Math.max(0.01, due), () => { }, { done: () => { turn(); if (S) anim(m, 0.2, punch(0.24)); } }); return; } m.glow = clock.t + 0.7; anim(m, 0.24, (P, u) => { if (u >= 0.5 && m.who !== c.to) turn(); P.sx *= Math.max(0.05, Math.abs(Math.cos(u * Math.PI))); P.lift = Math.sin(u * Math.PI) * S.z * 0.16; }, { delay: n * 0.05, done: () => { turn(); if (S) { anim(m, 0.18, punch(0.14)); spray(i, c.to === 'X' ? C.blue : C.red); } } }); }); if (dueAt(e) >= 0) return 0; sfx('pop', id(e.cells[0])); return 0.24 + 0.05 * (e.cells.length - 1); },
    move(e) {
      outage(e.moves.map((q) => id(q.from)));
      const T = 0.22, L = e.moves.map((q) => ({ m: S.on[id(q.from)], a: id(q.from), b: q.to ? id(q.to) : null })).filter((q) => q.m); if (!L.length) return 0; L.forEach((q) => { S.on[q.a] = null; });
      L.forEach(({ m, a, b }) => { if (b === null) { const p = mid(a), d = Math.sign(p.x - S.mx) || 1; m.i = a; leave(m, 0.3, (P, u) => { P.x += d * S.z * 1.4 * u; P.y += S.z * 0.9 * u * u; P.rot += d * 1.4 * u; const s = 1 - inCubic(u); P.sx *= s; P.sy *= s; }); return; } const old = S.on[b]; if (old && !L.some((x) => x.m === old)) leave(old, 0.1, shrink); m.i = b; S.on[b] = m; if (calm()) return; const p = mid(a), q = mid(b); m.glow = clock.t + 0.6; const wx = e.src === 'geography' && Math.abs(q.x - p.x) > S.z * S.cols / 2 ? Math.sign(p.x - q.x) * S.z * S.cols : 0, wy = e.src === 'geography' && Math.abs(q.y - p.y) > S.z * S.rows / 2 ? Math.sign(p.y - q.y) * S.z * S.rows : 0; if (wx || wy) { anim(m, T * 1.2, (P, u) => { const k = 1 - Math.pow(1 - u, 1.7), half = k < 0.5; P.x += (q.x + wx - p.x) * k + (half ? p.x - q.x : -wx + p.x - q.x); P.y += (q.y + wy - p.y) * k + (half ? p.y - q.y : -wy + p.y - q.y); const d = 1 - Math.abs(2 * k - 1); P.sx *= 1 - 0.5 * d; P.sy *= 1 - 0.5 * d; }); return; }
        anim(m, T, (P, u) => { const k = 1 - Math.pow(1 - u, 1.7); P.x += (p.x - q.x) * (1 - k); P.y += (p.y - q.y) * (1 - k); P.lift = Math.sin(u * Math.PI) * S.z * 0.16; }, { done: () => { if (S) { anim(m, 0.18, punch(-0.14)); bump(b, 0.8); } } }); }); sfx('slide', L[0].a); return T + 0.04;
    },
    shut(e) { e.cells.forEach((c, n) => S.shut.set(id(c), { why: e.why, t0: clock.t + Math.max(0, dueAt(e, id(c))) + n * 0.05 })); if (dueAt(e) >= 0) return 0; sfx('block', id(e.cells[0]), { vol: 0.8 }); return 0.14; },
    unshut(e) { e.cells.forEach((c) => { const q = S.shut.get(id(c)); if (q) { S.shut.delete(id(c)); if (!calm() && q.why !== 'crow') S.tags.push({ cover: q.why, i: id(c), t0: clock.t, dur: 0.14 }); } }); return 0; },
    shatter(e) { const i = id(e), m = S.on[i]; if (!m) return 0; spray(i, '#9fb0ff', { n: 12, l: 0.4 }); anim(m, 0.3, (P, u) => { P.x += noise1(clock.t * 34, m.seed) * S.z * 0.08 * (1 - u); }); sfx('shatter', i); return 0.12; },
    kind(e) { const m = S.on[id(e)]; if (!m) return 0; m.k = e.k && e.k !== 'x' ? e.k : null; anim(m, 0.26, punch(0.26)); return 0.06; },
    signs(e) { const was = JSON.stringify(S.signs); S.signs = e.signs || NONE; if (JSON.stringify(S.signs) !== was) S.signT = clock.t; return S.signs.length ? 0.08 : 0; },
    omen(e) { S.omen = Object.assign({}, e, { t0: e.again ? -9 : clock.t }); return e.again ? 0 : 0.2; },
    /* a trick does something (src/gfx/signs.js). What it takes off the page waits until it gets there */
    twist(e) { const T = BT.Signs, s = T && !calm() ? T.lasts(e) : 0; if (e.stage === 'wake') S.dream = S.signs.filter((q) => q.icon === 'sleep').flatMap((q) => (q.cells || NONE).map(id)); if (!s) return 0; S.moments.push({ e, t0: clock.t, s }); if (T.spends(e)) S.spent = S.signs; S.until = Math.max(S.until || 0, clock.t + T.lands(e)); if (e.stage === 'boom') { bump(id(e), 2.6); Stage.shake(0.5); } return 0; },
    /* What was announced is here. The scene knows when the hand of the boss comes down: in that moment it hits the page (src/gfx/signs.js), and until then the announcement stands there. Nobody waits longer than LATE for a hand */
    special(e) {
      const T = BT.Signs, sc = BT.Scenes && BT.Scenes[S.run.duel.foe.subject], a = sc && sc.attack, q = Object.assign({}, e, { t: 'special' }), lasts = T && T.lasts ? T.lasts(q) : 0; if (calm() || !lasts) { const o = S.omen; clock.in(0.3, () => { if (S && S.omen === o) S.omen = null; }); return 0.3; }
      const lands = T.lands(q), ends = S.omen, hit = clamp(a ? (a.dur || 0.9) * (a.hit || 0.5) : 0.2, lands, LATE), L = (e.cells || NONE).map(id), me = S, gen = S.gen; S.moments.push({ e: q, t0: clock.t + hit - lands, s: lasts }); if (ends) ends.now = clock.t + hit - lands;
      if (T.spends(q)) clock.in(hit - lands, () => { if (S === me && S.gen === gen) S.spent = S.signs; }); clock.in(hit, () => { if (S !== me || S.gen !== gen) return; if (S.omen === ends) S.omen = null; Stage.shake(0.4); S.kick.vy += 60 * S.u; L.slice(0, 4).forEach((i) => bump(i, 1.2 / Math.max(1, L.length * 0.5))); }); return hit;
    },
    /* What a boss has left behind puts on its show (src/gfx/feats.js). It says when every square has it coming: whatever is told of these squares while it runs lands in that moment, and everybody else waits until it is over. Whoever wants no movement sees one picture of it, and nobody waits */
    feat(e) {
      const T = BT.Feats, t = clock.t, nth = (S.shows[e.id] = (S.shows[e.id] || 0) + 1), f = T ? safe('feat ' + e.id, () => T.begin(e, seen(t), nth)) : null; if (!f) return 0; f.t0 = t; const me = S, gen = S.gen; if (f.masks !== null) clock.in(calm() ? 0 : f.masks, () => { if (S === me && S.gen === gen) S.masks = !!D().mem.twoFaces; });
      if (calm()) { f.lasts = 0.6; S.feats = f.still < 0 ? [] : [f]; if (f.beats[0] && f.beats[0][1].sfx) sfx(f.beats[0][1].sfx, null, f.beats[0][1].o); return 0; }
      S.feats.push(f); if (f.hold) { S.feat = f; S.until = Math.max(S.until || 0, t + f.hold); } if (f.film) S.film = Object.assign({ t0: t }, f.film);
      f.beats.forEach(([s, q]) => clock.in(s, () => { if (S !== me || S.gen !== gen) return; if (q.sfx) sfx(q.sfx, null, q.o); if (q.serve && BT.Hud) BT.Hud.serve(); if (q.shake) Stage.shake(q.shake); S.kick.vy += (q.y || 0) * S.u; S.kick.vr += q.r || 0; })); return 0;
    },
    frog(e) { S.frog = e.at === null || e.at === undefined ? null : { i: id(e.at), from: e.from === undefined || e.from === null ? null : id(e.from), t0: clock.t }; return 0; },
    spark(e) { const i = id(e), m = S.on[i]; if (m) { if (/^\+\d+$/.test(e.text)) m.up += +e.text; anim(m, 0.28, punch(0.2)); } if (e.k !== 'dice') say(i, e.text, C.blue); return 0.04; },
    pop(e) { if (e.r === undefined || e.id in BLOCK) return 0; if (e.from && BT.Signs) { S.bolt = { a: id(e.from), b: id(e), t0: clock.t }; return 0.1; } const m = S.on[id(e)], wait = m && m.till ? m.till - clock.t : 0; if (wait > 0) { clock.in(wait, () => { if (S && S.on[m.i] === m) say(m.i, e.text); }); return 0; } say(id(e), e.text); return e.text ? 0.04 : 0; },
  };
  /* What the folded page leaves behind happens inside of it, and nobody waits for it. When it lies flat again the prints stand up for a moment */
  const SHUT = 0.2, LIE = 0.12, OPEN = 0.26, REST = 0.07, CREASE = 0.62, printing = (e) => !!S.press && e.src === S.press.src && clock.t < S.press.end, under = (e) => !!S.press && (/^(mark|rub|soak)$/.test(e.t) && e.src === S.press.src || (clock.t < S.press.open && /^(mark|pop|spark)$/.test(e.t))), printed = (L) => { if (S) L.forEach((i) => { const m = S.on[i]; if (!m) return; anim(m, 0.24, punch(0.2)); spray(i, C.blue, { n: 6 }); }); };
  /* how long until the show that is on gets to this square, or -1: it has nothing to do with it */
  const dueAt = (e, i) => { const f = S.feat; return f && (e.src === f.id || (e.t === 'shut' && e.why === 'void' && f.id === 'pocketVoid')) && clock.t < f.t0 + f.hold && !calm() ? Math.max(0, f.t0 + (i === undefined ? 0 : f.due(i)) - clock.t) : -1; };
  const lands = (m, due) => { const f = S.feat; if (f.how === 'drop') return drops(m, Math.max(0.02, due)); m.t0 = clock.t + due; m.glow = clock.t + due + 0.6; anim(m, f.how === 'sprout' ? 0.2 : 0.02, (P, u) => { if (f.how !== 'sprout') return; const k = Math.max(0.05, outBack(u)); P.sx *= k; P.sy *= k; P.rot += (1 - u) * 1.2; }, { delay: due, pre: away, done: () => { if (S) anim(m, 0.2, punch(0.14)); } }); };
  /* An X has been taken out of a lit line: it goes out now, and not when somebody says so (duel.lit is what is left when all of this is over) */
  const outage = (cells) => { const now = new Set(D().lit); let any = false; S.lines.forEach((l) => { if (!l.off && !now.has(l.key) && l.c.some((i) => cells.includes(i))) { l.off = clock.t; any = true; } }); if (any) Light.lit = [...S.lines.values()].some((l) => !l.off); };
  /* ink goes into the paper */
  const bloom = (i, n, delay) => { const q = S.soak[i]; S.soak[i] = { n, was: q ? q.n : 0, t0: calm() ? -9 : clock.t + delay }; };
  /* the red pencils there are now. src 'hit': the others have been knocked out of their hand, and picking them up again takes a moment */
  function plan(list, src) { const L = list.map(id), t = clock.t, late = S.fallen.some((q) => q.how === 'drop') ? 0.24 : 0; let j = 0, lost = null; [...S.plan.keys()].forEach((i) => { if (!L.includes(i)) { fall(i, src === 'hit' ? 'drop' : 'gone'); lost = i; } }); if (lost !== null && src === 'hit') sfx('red_drop', lost); L.forEach((i) => { if (!S.plan.has(i)) S.plan.set(i, { t0: t + late + 0.07 * j++, v: penOf(i) }); }); if (j) { const n = j, i = L.find((q) => S.plan.get(q).t0 >= t); clock.in(late, () => sfx('red', i, { step: n })); } }
  function now(e) { if (!S) return undefined; let s = 0; try { s = PLAY[e.t](e) || 0; } catch (err) { console.error('BT.Board: ' + e.t, err); Board.sync(); } return s > 0 ? clock.wait(s) : undefined; }
  /* A block comes down as one, a trick has to get where it is going: whatever happens after that waits for it, in its order */
  Board.play = (e) => {
    if (!S || !PLAY[e.t]) return (S && S.line) || undefined;      // nothing to see here: it is true as soon as the page has got that far
    const me = S, gen = S.gen, same = under(e) || (!S.line && dueAt(e) >= 0) || (S.batch && e.t === 'mark' && e.src === S.batch.src && clock.t < S.batch.land), till = S.until || 0; if (!S.line && (same || till <= clock.t)) return now(e);
    const p = (S.line ? S.line.then(() => clock.wait(till - clock.t)) : clock.wait(till - clock.t)).then(() => (S === me && S.gen === gen ? now(e) : undefined)); S.line = p; p.then(() => { if (S === me && S.line === p) S.line = null; }); return p;
  };

  // ================================================================ GO! asks
  Board.hide = (cells) => { if (!S) return; if (!cells) return S.away.clear(); cells.forEach((c) => S.away.add(id(c))); S.tags = S.tags.filter((q) => !S.away.has(q.i)); };
  /* what is counted answers in its own place: INK is blue, PRESS is black */
  Board.count = (p) => {
    if (!S || !p) return; const n = p.xpress ? '×' + p.xpress : (p.ink || p.press) > 0 ? '+' + (p.ink || p.press) : String(p.ink || p.press || ''), back = p.ink ? C.blue : C.ink, l = p.line !== undefined && S.going ? S.going[p.line] : null, o = { dur: 0.42, z: clamp(S.z * (p.r === undefined ? 0.32 : 0.27), 17, 36) * S.u };
    if (p.r !== undefined) { const i = id(p), m = S.on[i]; if (m) { m.anims = []; anim(m, 0.24, punch(0.34)); } S.tags = S.tags.filter((q) => q.i !== i || q.mid || q.low); say(i, n, back, C.cream, o); return; }
    if (l && p.soaked) (p.cells || NONE).map(id).forEach((i) => { say(i, '+' + p.press / p.cells.length, back, C.cream, { dur: 0.42, z: clamp(S.z * 0.22, 14, 24) * S.u, low: true }); }); else if (l) { const a = mid(l.c[0]), b = mid(l.c[l.c.length - 1]); say(l.c[0], n, back, C.cream, Object.assign(o, { mid: true, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (p.id ? S.z * 0.34 : 0) })); l.c.forEach((i) => { const m = S.on[i]; if (m) anim(m, 0.2, punch(0.12)); }); }
  };

  // ================================================================ the thumb
  /* What lies there in pencil already has the shape it will have when it is written, so the pen goes over it and nothing jumps. done: that is what is happening just now, and it stays below until the ink is there and the lines are lit (gone) */
  Board.rest = (q, what) => {
    if (!S) return; if (!q) { S.finger = null; return; } const i = id(q), d = D(), k = d && d.hand ? d.hand.find((x) => x) : null; let F = S.finger; if (!F || F.i !== i || F.done !== undefined) F = S.finger = { i, t0: clock.t };
    Object.assign(F, { top: !!S.on[i], k: k && k !== 'x' ? k : null, v: Look.v(d ? d.nextId : 1), t1: clock.t, what: what || null, box: null, new: NONE, theirs: null }); if (!what) return; F.theirs = Signs() ? Signs().foresee(S.run, q.r, q.c) : null;
    F.new = what.lit.filter((l) => !S.lines.has(lineOf({ cells: l }).key) && ![...S.lines.values()].some((o) => !o.off && o.c.length === l.length && l.every((c) => o.c.includes(id(c))))).map((l) => lineOf({ cells: l }));
  };
  /* does it stop this red pencil? */
  const stops = (i) => { const F = S.finger; return !!F && F.done === undefined && (F.i === i || !!(F.what && F.what.red) && !F.what.red.some((c) => id(c) === i)); };
  const done = () => { if (S.finger && S.finger.done !== undefined) S.finger = null; };
  Board.caret = (q) => { if (S) S.caret = q ? id(q) : null; };
  Board.nudge = () => { if (S && !calm()) { S.kick.vy -= 150 * S.u; S.kick.vr += 0.12; } };
  Board.threat = (on) => { if (!S) return false; S.threat = on ? { t0: clock.t } : null; return on && S.plan.size > 0; };
  Board.deny = (r, c) => { if (!S) return; const i = r * S.cols + c, m = S.on[i], no = (P, u) => { P.x += Math.sin(u * 20) * S.z * 0.07 * (1 - u); }; if (m) { if (!m.anims.length) anim(m, 0.28, no); } else if (S.shut.has(i)) S.shut.get(i).no = clock.t; sfx('deny', i); };
  Board.targets = (list) => { if (!S) return; S.aimed = list && list.length ? (S.targets ? S.aimed : clock.t) : 0; S.targets = list && list.length ? list : null; S.grab = null; };
  /* Whose squares they are: { r, c }, a whole { row } or { col }, or { from, to }: one tap on what is moved, one where it goes, or a swipe that does both */
  Board.pick = (x0, y0, x1 = x0, y1 = y0) => {
    const L = S && S.targets; if (!L) return null; const q0 = L[0]; if (q0.r === undefined && !q0.from && q0.row === undefined && q0.col === undefined) return q0; const a = Board.hit(x0, y0), b = Board.hit(x1, y1), dx = x1 - x0, dy = y1 - y0, far = Math.hypot(dx, dy) > S.z * 0.4, on = (p, q) => p && q && p.r === q.r && p.c === q.c;
    if (q0.r !== undefined) return (b && L.find((q) => on(q, b))) || null; if (!a) return null;
    if (q0.from) { const mine = L.filter((q) => on(q.from, a)); if (mine.length && far) { const there = mine.find((q) => on(q.to, b)); if (there) return there; const an = Math.atan2(dy, dx); let best = null, m = 0.9; mine.forEach((q) => { const e = Math.abs(((Math.atan2(q.to.r - q.from.r, q.to.c - q.from.c) - an + Math.PI * 3) % TAU) - Math.PI); if (e < m) { m = e; best = q; } }); return best; } const q = S.grab && b && L.find((z) => on(z.from, S.grab) && on(z.to, b)); if (q) return q; S.grab = mine.length ? a : null; return mine.length === 1 && !far ? mine[0] : null; }
    const rows = L.filter((q) => q.row === a.r), cols = L.filter((q) => q.col === a.c); if (far) return (Math.abs(dx) > Math.abs(dy) ? rows : cols)[0] || null; if (!rows.length || !cols.length) return rows[0] || cols[0] || null; const m = mid(a.r * S.cols + a.c); return Math.abs(x0 - m.x) > Math.abs(y0 - m.y) ? rows[0] : cols[0];      // near the left or right rim of the square: the row
  };

  // ================================================================ on the paper, under the lines
  /* How the pictures move: they would go on for ever, here they go to and fro over a few that are painted once. red: from, to, seconds there and back */
  const RED = [-0.2417, 0.2417, 0.967], FRAMES = 8, tri = (x) => { x = ((x % 1) + 1) % 1; return x < 0.5 ? x * 2 : 2 - x * 2; };
  const red = (v, f, wet) => { const [a, b] = RED; return pic('red' + v + '.' + f + (wet ? 'w' : ''), S.z * 1.3, (q) => Look.red(q, S.z, { v, soak: wet ? 2 : 0, t: lerp(a, b, f / (FRAMES - 1)) })); }, SPLIT = 0.26, CUT = 0.42;      // CUT: a mark in pencil has cut it so far, and no further
  /* The O they can finish with, in red pencil. A finger on HOLD: it jumps. It never touches the lines of the page, so it is laid down last, above everything. What they will do next can be read in any light */
  function reds(g, t) {
    S.plan.forEach((q, i) => {
      if (t < q.t0) return; if (stops(i)) { const u = CUT * up(S.finger.t0, 0.1); at(g, i, (h) => { h.globalAlpha = 0.62; halves(h, { cut: Math.max(0.001, u), dir: 0.8, on: 0 }, (w) => lay(w, red(q.v, 0, damp(i) > 1))); }); return; } const f = calm() ? 0 : Math.round(tri(t / RED[2] + i * 0.13) * (FRAMES - 1)), u = up(q.t0, 0.16), H = S.threat, j = H && !calm() ? Math.abs(Math.sin((t - H.t0) * 9 + i)) : 0;
      at(g, i, (h) => { if (u < 1) { h.beginPath(); h.moveTo(0, 0); h.arc(0, 0, S.z, -1.2, -1.2 - TAU * Math.max(0.02, u), true); h.closePath(); h.clip(); } if (j) { h.translate(0, -j * S.z * 0.09); h.scale(1 + j * 0.08, 1 + j * 0.08); } const n = damp(i); if (n > 1) h.scale(0.88, 0.88); lay(h, red(q.v, f, n > 1)); });
    });
  }
  /* and how it goes. 'taken': their pen writes over it. 'cut': you have written there. 'drop': you have struck first, and it falls out of their hand */
  const fall = (i, how) => { const q = S.plan.get(i); if (!q) return; S.plan.delete(i); if (!calm()) S.fallen.push({ i, v: q.v, how, t0: clock.t - (how === 'cut' && S.finger && S.finger.i === i ? CUT * SPLIT : 0) }); };
  function fallen(g, t, taken) {
    if (!S.fallen.length) return; if (taken) S.fallen = S.fallen.filter((q) => t - q.t0 < (q.how === 'taken' ? O_IN : SPLIT)); for (const q of S.fallen) {
      if ((q.how === 'taken') !== taken) continue; const u = clamp((t - q.t0) / SPLIT), c = red(q.v, 0, damp(q.i) > 1); at(g, q.i, (h) => { if (taken) return lay(h, c); if (q.how === 'cut') return halves(h, { cut: Math.max(0.001, u), dir: 0.8, on: 0 }, (w) => lay(w, c)); if (q.how === 'drop') { h.translate(0, S.z * (1.5 * u * u - 0.35 * u)); h.rotate(u * 1.1); } const s = 1 - inCubic(u); h.scale(s, s); lay(h, c); });
    }
  }
  /* ink that is just spreading: the finished picture, seen through a blot that grows. What dries goes the other way. Nothing runs off the sheet */
  function soaks(g, t) {
    let on = false; S.soak.forEach((q, i) => {
      if (!q || t < q.t0 || q.t0 < 0) return; const u = (t - q.t0) / SOAK; if (u >= 1) return; const more = q.n > q.was, r = S.z * (more ? 0.14 + 0.76 * outCubic(u) : 0.9 * (1 - inCubic(u))), k = seedOf(i); if (!on) { on = true; g.save(); g.clip(S.cut.wet); }
      at(g, i, (h) => { h.beginPath(); for (let j = 0; j < 40; j++) { const a = j / 40 * TAU + k, w = r * (1 + 0.16 * noise1(j * 0.9, k + 3) + (j % 2 ? -0.07 : 0.07)); h.lineTo(Math.cos(a) * w, Math.sin(a) * w); } h.closePath(); h.clip(); Look.soak(h, S.z, Math.max(q.n, q.was), { seed: k }); });
    }); if (on) g.restore();
  }

  // ================================================================ signs: what somebody's trick has put there
  const BACK = { good: '#dfe5fb', bad: '#ffd9cf' }, OVER = new Set(['squiggle', 'frame']), Signs = () => BT.Signs;
  /* what src/gfx/signs.js gets to see of the page. u: how far a sign has come. */
  const seen = (t, u = 1) => ({ z: S.z, rows: S.rows, cols: S.cols, x0: S.x0, y0: S.y0, top: S.top, bottom: S.bottom, edge: S.edge, left: S.left, right: S.right, from: S.from, end: S.end, roof: S.roof, floor: S.floor, t, u, faint: 0, calm: calm(), dim: (c) => c, mid, id, on: (i) => S.on[i], shut: (i) => (S.shut.has(i) ? S.shut.get(i).why || 'any' : null), lies: (i) => S.shut.has(i) && resting(S.shut.get(i), t), eyes: (i) => S.plan.has(i), duel: D(), dream: S.dream, price: fee, tag });
  const label = (g, str, x, y, z, back, col, icon) => { str = String(str || '').replace('x', '×'); if (!str && !icon) return; const w = str ? wide(g, str, z) + z * 0.6 : 0, k = icon ? z * 1.3 : 0; if (icon) { g.save(); g.translate(x - w / 2, y); Marks.sign(g, icon, z * 1.35, C.ink); g.restore(); } if (str) tag(g, str, x + k / 2, y, z, back, col); };
  /* what it costs: so many hearts, in red */
  const HEART = new Path2D('M0 46L-18 30Q-34 18 -42 4Q-50 -14 -40 -30Q-28 -44 -14 -38Q-4 -33 0 -23Q6 -36 17 -40Q33 -42 43 -28Q51 -12 41 6Q33 18 20 29Z'), fee = (g, x, y, n) => { const z = 14 * S.u, s = '−' + n, w = wide(g, s, z), h = z * 0.8, a = w + h * 1.7; g.save(); g.translate(clamp(x, S.left + a / 2 + 4, S.right - a / 2 - 6), clamp(y, S.top + z, S.bottom - z)); g.fillStyle = C.ink; g.fillRect(-a / 2 - 2, -z * 0.66 - 1.4, a + 6, z * 1.32 + 5); g.fillStyle = C.red; g.fillRect(-a / 2, -z * 0.66, a, z * 1.32); word(g, s, -h * 0.55, 0, z, C.cream); g.translate(a / 2 - h * 0.75, 0); g.scale(h / 92, h / 92); g.fill(HEART); g.restore(); };
  const landed = (t) => calm() || !S.signs.length || t - S.signT - 0.1 * (S.signs.length - 1) >= 0.16;
  function signs(g, t) {
    let n = 0; for (const s of S.signs) {
      if (S.spent === S.signs && !s.by) continue; const v = calm() ? 1 : clamp((t - S.signT - 0.1 * n++) / 0.16), z = S.z, good = s.tone === 'good'; if (v <= 0) continue; const own = Signs() && Signs().under(g, s, seen(t, v)); if (own === true) continue;
      if (s.kind === 'band') { const col = s.row === undefined, x = col ? S.x0 + s.col * z : S.x0, y = col ? S.y0 : S.y0 + s.row * z, w = col ? z : z * S.cols, h = col ? z * S.rows : z; if (!own) { g.fillStyle = BACK[good ? 'good' : 'bad']; g.fillRect(x, y, w * (col ? 1 : outCubic(v)), h * (col ? outCubic(v) : 1)); } }
      else if (s.kind === 'cells') (s.cells || NONE).forEach((c) => at(g, id(c), (h) => { const q = z * v; h.fillStyle = BACK[good ? 'good' : 'bad']; h.fillRect(-q / 2, -q / 2, q, q); if (s.icon && !OVER.has(s.icon) && !S.on[id(c)] && !S.shut.has(id(c))) Marks.sign(h, s.icon, z * 0.6, '#8c8378'); }));
    }
  }
  /* and what has to stand above the marks: arrows, frames, words in the margin */
  function signsOver(g, t) {
    for (const s of S.signs) {
      if (S.spent === S.signs && !s.by) continue; const u = up(S.signT, 0.2), z = S.z, good = s.tone === 'good'; const own = Signs() && Signs().over(g, s, seen(t, u)), back = good ? C.blue : C.ink; if (own) continue; if (s.kind === 'cells' && s.text) s.cells.forEach((c) => { const p = mid(id(c)); label(g, s.text, p.x + z * 0.24, p.y + z * 0.34, clamp(z * 0.17, 12, 18) * S.u, back, C.cream); });
      if (s.kind === 'arrow' && s.from && s.to) { const m = S.on[id(s.from)]; if (m && !m.anims.length) arrow(g, mid(id(s.from)), mid(id(s.to)), C.ink, u); } else if (s.kind === 'cells' && OVER.has(s.icon)) (s.cells || NONE).forEach((c) => at(g, id(c), (h) => Marks.sign(h, s.icon, z * 0.95, s.icon === 'frame' ? C.ink : C.red)));
      if (s.kind === 'band' && (s.text || s.icon)) { const col = s.row === undefined; label(g, s.text, col ? S.x0 + (s.col + 0.5) * z : S.x0 + 6 * S.u, col ? S.y0 + z * S.rows - 4 * S.u : S.y0 + (s.row + 0.5) * z, 15 * S.u, back, C.cream, s.icon); }
      if (s.kind === 'edge' && (s.text || s.icon)) { const m = { left: [S.x0 + 10 * S.u, 0.5], right: [S.right - 12 * S.u, 0.5], top: [lerp(S.left, S.right, 0.66), 0], bottom: [lerp(S.left, S.right, 0.66), 0] }[s.side] || [S.right, 0.5]; label(g, s.text, m[0], lerp(S.top + 12 * S.u, S.bottom - 8 * S.u, m[1]), 15 * S.u, s.tone === 'bad' ? C.red : back, C.cream, s.icon); }
    }
  }
  function arrow(g, a, b, col, u = 1) { const z = S.z, an = Math.atan2(b.y - a.y, b.x - a.x), L = Math.hypot(b.x - a.x, b.y - a.y), x0 = z * 0.3, x1 = lerp(x0 + 8, Math.max(x0 + 12, L - z * 0.28), outCubic(u)), w = z * 0.05, h = z * 0.15; g.save(); g.translate(a.x, a.y); g.rotate(an); for (const [c, o] of [[C.cream, z * 0.045], [col, 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x0 - o, -w * 0.4 - o); g.lineTo(x1 - h, -w - o); g.lineTo(x1 - h * 1.25, -h - o * 1.6); g.lineTo(x1 + h * 0.5 + o * 2, 0); g.lineTo(x1 - h * 1.25, h + o * 1.6); g.lineTo(x1 - h, w + o); g.lineTo(x0 - o, w * 0.4 + o); g.closePath(); g.fill(); } g.restore(); }
  /* four corners cut out of card: this square is meant */
  function corners(g, x, y, w, h, col, o = 0, m = 1) { const u = S.u, k = S.z * 0.27 * m, d = clamp(S.z * 0.075, 4 * u, 8 * u) * m, a = w / 2 - 3 * u + o, b = h / 2 - 3 * u + o; for (const [c, e] of [[C.ink, 1.7 * u], [col, 0]]) { g.fillStyle = c; g.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) [[a + e, b + e], [a - k - e, b + e], [a - k + d * 0.5 - e, b - d - e], [a - d - e, b - d - e], [a - d - e, b - k + d * 0.5 - e], [a + e, b - k - e]].forEach(([p, q], n) => (n ? g.lineTo(x + i * p, y + j * q) : g.moveTo(x + i * p, y + j * q))); g.fill(); } }
  /* what a boss has announced stands there until it hits. src/gfx/signs.js draws it, below the marks and above them; somebody it does not know gets four corners and an arrow */
  function omen(g, t, above) {
    const o = S.omen; if (!o || t < o.t0) return; const u = up(o.t0, 0.2); if (Signs() && Signs().omen(g, o, Object.assign(seen(t, u), { now: o.now !== undefined && t >= o.now }), above)) return; if (!above) return;
    const s = u < 1 ? (1 - outCubic(u)) * S.z * 0.4 : 0; (o.cells || NONE).forEach((c) => { const p = mid(id(c)); corners(g, p.x, p.y, S.z, S.z, C.red, s - S.z * 0.03); }); (o.arrows || NONE).forEach((q) => { if (q.from && q.to) arrow(g, mid(id(q.from)), mid(id(q.to)), C.red, u); });
  }

  // ================================================================ what matters now, in full light
  const SHOOT = 0.16, CLOSE = 0.1;
  /* where it is cut off, the blade goes a little further, off the page */
  const told = (l) => runs(l).map(([c, near, far]) => { const w = STEP[l.dir], cells = c.map((i) => Object.assign(pos(i), { soak: damp(i), seed: seedOf(i) })), on = (q, k) => Object.assign({}, q, { r: q.r + w[0] * k, c: q.c + w[1] * k }); if (near) cells.unshift(on(cells[0], -0.16)); if (far) cells.push(on(cells[cells.length - 1], 0.16)); return { dir: l.dir, cells }; }), toldAll = (L) => L.reduce((a, l) => a.concat(told(l)), []), where = (o) => Object.assign({ size: S.z, x0: S.x0 + S.z / 2, y0: S.y0 + S.z / 2, t: 1 }, o);
  /* the part of the page that these lines need: whole pixels */
  const around = (L) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; L.forEach((l) => l.c.forEach((i) => { const p = mid(i); a = Math.min(a, p.x); b = Math.min(b, p.y); c = Math.max(c, p.x); d = Math.max(d, p.y); })); const m = S.z * 0.9, x = Math.max(S.ox, Math.floor(a - m)), y = Math.max(S.cy, Math.floor(b - m)); return [x, y, Math.min(S.ox + S.W, Math.ceil(c + m)) - x, Math.min(S.deep - 2, Math.ceil(d + m)) - y]; };
  /* The yellow under the lines that are ready. It shoots out, and from then on it is a picture */
  function strips(g, t) {
    S.lines.forEach((l, k) => { if (l.off && (calm() || t - l.off > CLOSE)) S.lines.delete(k); }); if (!S.lines.size) return; const all = [...S.lines.values()], done = all.filter((l) => !l.off && up(l.t0, SHOOT) >= 1);
    if (done.length) { const name = done.map((l) => l.key + l.c.map(damp).join('')).join(); if (S.names.strips !== name) { S.names.strips = name; S.strips = onto(large(S.strips), (q) => { q.clip(S.cut.wet); Look.ready(q, toldAll(done), where()); }); S.box = around(done); } part(g, S.strips, S.box); if (!calm()) done.forEach((l, j) => pieces(l).forEach((q) => glint(g, q, ((t - j * 0.12) % 1.5) / 0.42))); }
    all.forEach((l) => {
      if (done.includes(l)) return; const k = l.off ? 1 - (t - l.off) / CLOSE : outCubic(clamp((t - l.t0) / SHOOT)); if (k <= 0) return; g.save(); g.clip(S.cut.wet); Look.ready(g, told(l), where({ k })); g.restore();      // no paint without paper
    });
  }
  /* a light runs down the blade */
  function glint(g, l, u) { if (u <= 0 || u >= 1 || !l.dir || l.c.length < 2) return; const a = mid(l.c[0]), b = mid(l.c[l.c.length - 1]), z = S.z, L = Math.hypot(b.x - a.x, b.y - a.y), h = z * (z < 60 ? 0.33 : 0.26), x = lerp(-z * 0.2, L - z * 0.1, u), w = z * 0.18; g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x)); g.fillStyle = C.cream; g.globalAlpha = 0.55; for (const [o, q] of [[0, w], [-w * 0.9, w * 0.3]]) { g.beginPath(); g.moveTo(x + o - h * 0.45, -h); g.lineTo(x + o - h * 0.45 + q, -h); g.lineTo(x + o + h * 0.45 + q, h); g.lineTo(x + o + h * 0.45, h); g.closePath(); g.fill(); } g.restore(); }
  /* an X in such a line, the way its artist lets it wait. In the last square its tip goes under the corner that has curled up */
  const blaze = (v) => pic('lit' + v, S.z * 1.5, (h) => Look.lit(h, S.z, { v, t: 0 }));
  function shine(g, m, q, t) {
    const P = m.P, z = S.z; if (P.hide || P.cut || m.who !== 'X' || P.k < 1) return put(g, m); if (calm()) t = 0; g.save(); if (m.i === S.rows * S.cols - 1 && P.lift < 1) g.clip(S.cut.under); g.translate(P.x, P.y - P.lift); if (P.rot) g.rotate(P.rot); g.scale(P.sx, P.sy);
    if (m.k || m.by) { const s = calm() ? 1 : 1 + 0.035 * Math.max(0, Math.sin(t * 6.9 - q.j * 0.9)); g.scale(s, s); ink(g, m); }
    else lay(g, blaze(m.v)); if (m.up && !m.k) foot(g, m.up); g.restore();
  }
  /* three O's of theirs lie on the same stroke in ink */
  const INKY = [C.ink, '#000000', '#4a3c34'];
  function theirs(g, t) { const H = S.his; if (!H) return; const z = S.z, c = H.off ? 1 - inCubic(clamp((t - H.off) / 0.16)) : 1; if (c <= 0 || (H.off && calm())) { S.his = null; return; } H.lines.forEach((l, j) => { const a = mid(l.c[0]), b = mid(l.c[l.c.length - 1]), L = Math.hypot(b.x - a.x, b.y - a.y); g.save(); g.clip(S.cut.wet); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x)); g.scale(1, c); BT.Marx.swipe(g, [-z * 0.54, 0], [L + z * 0.62, 0], { w: z * 0.42, col: INKY, ink: null, seed: j + 2, k: outCubic(up(H.t0, 0.16)) }); g.restore(); }); }
  /* where the stroke has gone through the page there is a slit, and it closes */
  const slits = (g, t) => { if (!S.slits.length) return; S.slits = S.slits.filter((q) => t - q.t0 < 0.2); g.fillStyle = C.ink; S.slits.forEach(({ q, t0 }) => { const u = (t - t0) / 0.2, z = S.z, L = Math.hypot(q.b.x - q.a.x, q.b.y - q.a.y) + z * 0.9, w = z * 0.13 * (1 - u) * (1 - u); g.save(); g.translate((q.a.x + q.b.x) / 2, (q.a.y + q.b.y) / 2); g.rotate(q.dir); g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(-L * 0.1, -w); g.lineTo(L / 2, 0); g.lineTo(L * 0.1, w); g.closePath(); g.fill(); g.restore(); }); };
  /* the edge of the stamp, for a blink */
  const print = (g, t) => { const q = S.print; if (!q) return; const u = (t - q.t0) / 0.22; if (u >= 1) { S.print = null; return; } const w = S.z * 0.11 * (1 - u), e = S.z * (0.05 + 0.1 * outCubic(u)); g.lineJoin = 'miter'; g.strokeStyle = C.ink; g.lineWidth = w + 3 * S.u * (1 - u); g.strokeRect(q.x - q.w / 2 - e, q.y - q.h / 2 - e, q.w + e * 2, q.h + e * 2); g.strokeStyle = C.blue; g.lineWidth = w; g.strokeRect(q.x - q.w / 2 - e, q.y - q.h / 2 - e, q.w + e * 2, q.h + e * 2); };

  // ================================================================ finger, targets, words
  /* one picture, so that nothing of it lies over itself when it is see-through */
  const PROMISE = { col: ['#ffe58c', '#f3cc5e', '#fff4cb'], ink: '#dcb64e' }, pale = (g, i, v, k, a) => at(g, i, (h) => { h.globalAlpha = a; Board.glyph(h, k, 0, 0, S.z, { v, soak: damp(i) }); });
  /* the lines it would light: the same strokes, paler and without their ink, below whatever is lit already. The lines of the page go on above them */
  function maybe(g, t) {
    const F = S.finger; if (!F || !F.new.length) return; const u = calm() ? 1 : clamp((t - F.t1) / 0.1); if (!F.box) { S.ghost = onto(large(S.ghost), (q) => { q.clip(S.cut.wet); Look.ready(q, toldAll(F.new), where(PROMISE)); q.globalCompositeOperation = 'source-atop'; grid(q); q.globalCompositeOperation = 'source-over'; }); F.box = around(F.new); }
    g.save(); if (u < 1) g.globalAlpha = u; part(g, S.ghost, F.box); g.restore(); F.new.forEach((l) => l.c.forEach((i) => { const m = S.on[i]; if (m && m.who === 'X' && !m.anims.length) at(g, i, (h) => ink(h, m)); }));
  }
  /* a mark that may be written on top of an O lies there in pencil like any other, and the O below it goes pale */
  const covers = (i) => { const F = S.finger; return !!F && F.done === undefined && F.i === i && !!S.on[i]; };
  /* Before that nobody knows that he may. So the O's that can be written over have corners in your blue, as long as such a mark is the next one */
  function overs(g, t) {
    const d = D(), F = S.finger, k = d && !d.over && !d.choosing && d.hand.find((x) => x); if (!k || !(BT.Rules.MARKS[k] || NONE).over || S.targets || !Light.on('write') || Board.busy || (F && F.done !== undefined)) { S.overs = null; return; } const of = [d.turn, d.seq, S.on.filter(Boolean).length].join();
    if (!S.overs || S.overs.of !== of) S.overs = { of, t0: clock.t, l: S.on.map((m, i) => (m && BT.Rules.canPlace(S.run, Math.floor(i / S.cols), i % S.cols) ? i : -1)).filter((i) => i >= 0) }; const u = calm() ? 1 : outCubic(up(S.overs.t0, 0.18)); if (u <= 0) return;
    g.save(); g.globalAlpha = u; S.overs.l.forEach((i) => { if (F && F.i === i) return; const p = mid(i); corners(g, p.x, p.y, S.z, S.z, C.blue, -2 * S.u + (1 - u) * S.z * 0.16 + (calm() ? 0 : 1.2 * S.u * Math.sin(t * 3.4)), 0.7); }); g.restore();
  }
  /* It breathes a little, so that nobody takes it for ink. Whatever would come with it (a stamp, a mirror) lies there as well, and what they would do about it */
  function finger(g, t) {
    const F = S.finger; if (!F) return; if (t >= F.gone) { S.finger = null; return; } if (F.what && F.what.also) F.what.also.forEach((q) => { if (q.who === 'X' && id(q) !== F.i && !S.on[id(q)]) pale(g, id(q), 1, q.k, 0.4); });
    if (F.done === undefined || t - F.done < X_IN) pale(g, F.i, F.v, F.k, (F.top ? 0.82 : damp(F.i) > 1 ? 0.7 : 0.55) + (calm() || F.done !== undefined ? 0 : 0.09 * Math.sin((t - F.t0) * 4.2))); if (F.theirs && F.done === undefined) Signs().promise(g, F.theirs, seen(t, calm() ? 1 : clamp((t - F.t1) / 0.12)));
  }
  const meant = () => { const L = S.targets || NONE, out = new Set(); L.forEach((q) => { if (q.r !== undefined) out.add(id(q)); else if (q.from) { if (!S.grab) out.add(id(q.from)); else if (S.grab.r === q.from.r && S.grab.c === q.from.c) { out.add(id(q.from)); out.add(id(q.to)); } } else for (let i = 0; i < S.on.length; i++) if (q.row === Math.floor(i / S.cols) || q.col === i % S.cols) out.add(i); }); return out; };
  function aim(g, t) {
    if (!S.targets) return; const o = calm() ? 0 : 1.4 * Math.sin(t * 7) * S.u; meant().forEach((i) => { if (S.targets[0].row === undefined && S.targets[0].col === undefined) { const p = mid(i); corners(g, p.x, p.y, S.z, S.z, S.grab && S.grab.r === Math.floor(i / S.cols) && S.grab.c === i % S.cols ? C.cream : C.blue, o - 2 * S.u); } });
    S.targets.forEach((q) => { if (q.row === undefined && q.col === undefined) return; const v = q.row === undefined, z = S.z, x = v ? S.x0 + (q.col + 0.5) * z : S.x0 + 3 * S.u + o, y = v ? S.y0 + 1 * S.u + o : S.y0 + (q.row + 0.5) * z, h = Math.min(z * 0.2, 17 * S.u); g.save(); g.translate(x, y); if (v) g.rotate(Math.PI / 2); for (const [c, e] of [[C.ink, 2.4 * S.u], [C.blue, 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-h * 0.7 - e, -h - e * 1.6); g.lineTo(h + e * 1.7, 0); g.lineTo(-h * 0.7 - e, h + e * 1.6); g.lineTo(-h * 0.3 - e * 0.6, 0); g.closePath(); g.fill(); } g.restore(); });
  }
  function tags(g, t) {
    if (!S.tags.length) return; S.tags = S.tags.filter((q) => t - q.t0 < q.dur); for (const q of S.tags) { const u = (t - q.t0) / q.dur; if (q.cover) { at(g, q.i, (h) => safe('cover ' + q.cover, () => Marks.cover(h, q.cover, S.z * 0.94 * (1 - inCubic(u)) + 0.01))); continue; } const p = q.x === undefined ? mid(q.i) : q, s = calm() ? 1 : u < 0.2 ? outBack(u / 0.2) : u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1; tag(g, q.text, p.x, p.y + (q.mid ? 0 : q.low ? S.z * 0.33 : -S.z * (0.36 + 0.06 * outCubic(u))), q.z, q.back, q.col, s); }
  }
  /* the frog somebody brought to school sits in the corner of its square, looks at what is going on, and hops: down, up in a bow, flat, and home */
  function hopper(g, t) {
    const F = S.frog; if (!F) return; const z = S.z, spot = (i) => { const p = mid(i); return { x: p.x + z * 0.2, y: p.y + z * 0.47 }; }, b = spot(F.i); let { x, y } = b, h = 0, sx = 1, sy = 1, rot = 0, d = t - F.t0; const flat = (k) => { sy *= 1 - 0.3 * k; sx *= 1 + 0.22 * k; };
    if (F.from !== null && !calm() && d < 0.64) { const a = spot(F.from), far = Math.hypot(b.x - a.x, b.y - a.y) || 1; if (d < 0.1) { x = a.x; y = a.y; flat(Math.sin(d / 0.1 * 1.57)); } else if (d < 0.4) { const u = (d - 0.1) / 0.3; x = lerp(a.x, b.x, u); y = lerp(a.y, b.y, u); h = (z * 0.4 + far * 0.24) * 4 * u * (1 - u); sy = 1 + 0.2 * Math.abs(1 - 2 * u); sx = 1 - 0.13 * Math.abs(1 - 2 * u); rot = (b.x - a.x) / far * 0.4 * (2 * u - 1); } else { d = (d - 0.4) / 0.24; flat((1 - d) * Math.cos(d * 7)); } }
    const m = S.finger ? mid(S.finger.i) : S.plan.size ? mid([...S.plan.keys()][0]) : { x: S.mx, y: (S.top + S.bottom) / 2 }, ex = m.x - x, ey = m.y - y + z * 0.3, l = Math.hypot(ex, ey) || 1; g.save(); g.translate(x, y - h); Marks.frog(g, { k: z * 0.0068, sx, sy, rot, ex: ex / l, ey: ey / l, lid: !calm() && t % 4.3 < 0.13 ? 1 : 0.3 }); g.restore();
  }

  // ================================================================ one page, all of it
  const AWAY = '#bdb7ad', resting = (q, t) => calm() || (t - q.t0 >= 0.14 && !(t - q.no < 0.28));
  /* flat: the page as it stands, in full light, without a finger on it */
  function page(g, t, flat) {
    const k = flat ? 0 : Light.page, hot = new Map(), loose = []; S.lines.forEach((l) => { if (!l.off) l.c.forEach((i, j) => { const q = hot.get(i); if (q) q.twice = true; else hot.set(i, { j, twice: false }); }); }); if (S.his && !S.his.off) S.his.lines.forEach((l) => l.c.forEach((i, j) => hot.set(i, { j })));
    let faint = null; S.on.forEach((m, i) => { if (!m) return; if (S.away.has(i)) { m.still = false; return; } if (!flat && covers(i)) { m.still = false; pose(m, t); faint = m; return; } const on = (m.hot = hot.has(i)); if (!(m.still = !m.anims.length && !on && (m.glow <= t || calm()))) { pose(m, t); loose.push([m, on && hot.get(i)]); } });
    /* two pictures that lie still, and what is just going into the paper between them */
    const a = S.soak.map((q) => sunk(q, t)).join('') + '/' + S.n; if (S.names.paper !== a) { S.names.paper = a; S.paper = onto(large(S.paper), (h) => { clean(h); h.clip(S.cut.wet); S.soak.forEach((q, i) => { const n = sunk(q, t); if (n) at(h, i, (w) => Look.soak(w, S.z, n, { seed: seedOf(i) })); }); }); }
    const b = S.on.map((m, i) => (m && m.still ? m.who + (m.k || '') + (m.by || '') + m.v + '+' + m.up + damp(i) : '')).join() + [...S.shut].map(([i, q]) => (resting(q, t) ? i + q.why : '')).join() + (S.masks ? 'M' : ''); if (S.names.glass !== b) { S.names.glass = b; S.glass = onto(large(S.glass), (h) => { grid(h); S.shut.forEach((q, i) => { if (resting(q, t)) at(h, i, (w) => safe('cover ' + q.why, () => Marks.cover(w, q.why, S.z * 0.94))); }); S.on.forEach((m, i) => { if (m && m.still) at(h, i, (w) => ink(w, m)); }); }); }
    const F = !flat && S.creases.length, full = k >= 1;
    /* Most of the time nothing between the two is moving but red pencils. Then both of them are one picture, with the signs that lie there and with the dark round the page */
    const quiet = !flat && !F && !S.threat && landed(t) && (!S.omen || (up(S.omen.t0, 0.2) >= 1 && S.omen.now === undefined)) && !S.fallen.some((q) => q.how === 'taken') && !S.soak.some((q) => q && q.t0 >= 0 && t < q.t0 + SOAK);
    if (quiet) {
      const o = S.omen, below = S.signs.length || o ? a + JSON.stringify([S.signs, o, S.spent === S.signs, S.dream, S.on.map((m) => (m ? m.who + m.id + m.anims.some((q) => q.dur < 0.1) : 0)), [...S.plan.keys()], [...S.shut].map(([i, q]) => i + (q.why || '')), !!D().foe.enraged]) : ''; let low = S.paper;
      if (below) { if (S.names.low !== below) { S.names.low = below; S.low = onto(large(S.low), (h) => { blit(h, S.paper); if (S.signs.length) signs(h, t); if (o) omen(h, t, false); }); } low = S.low; }
      if (k > 0.01 && !full) { blit(g, low); gloom(g, k); blit(g, S.glass); } else { const name = [a, below, b, full].join('/'); if (S.names.both !== name) { S.names.both = name; S.both = onto(large(S.both), (h) => { blit(h, low); if (full) gloom(h, 1); blit(h, S.glass); }); } blit(g, S.both); }
    } else { blit(g, S.paper); if (S.signs.length) signs(g, t); if (S.omen && !flat) omen(g, t, false); soaks(g, t); fallen(g, t, true); if (F) creases(g, t, false); gloom(g, k); blit(g, S.glass); if (F) creases(g, t, true); }
    S.shut.forEach((q, i) => { if (resting(q, t)) return; const u = clamp((t - q.t0) / 0.14); if (u > 0) at(g, i, (h) => { if (t - q.no < 0.28) h.translate(Math.sin((t - q.no) * 70) * S.z * 0.06 * (1 - (t - q.no) / 0.28), 0); safe('cover ' + q.why, () => Marks.cover(h, q.why, S.z * lerp(1.3, 0.94, outCubic(u)))); }); });
    fallen(g, t, false);
    /* a thing looks for a square: all the others step back */
    if (S.targets && !flat) { const p = new Path2D(S.rim); meant().forEach((i) => { const q = mid(i); p.rect(q.x - S.z / 2, q.y - S.z / 2, S.z, S.z); }); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = up(S.aimed, 0.12); g.fillStyle = AWAY; g.fill(p, 'evenodd'); g.restore(); }
    if (S.plan.size) reds(g, t); if (faint) put(g, faint, 0.3); if (!flat) maybe(g, t); strips(g, t); theirs(g, t); loose.forEach(([m, on]) => { if (on) shine(g, m, on, t); else put(g, m); }); slits(g, t); for (const m of S.gone.slice()) { pose(m, t); put(g, m, m.faint ? 0.3 : 1); } sprays(g, t); if (S.print) print(g, t);
    hopper(g, t); if (S.signs.length && !S.his) signsOver(g, t); if (S.shut.size && !flat && !S.his && Signs()) Signs().lurk(g, seen(t)); if (S.omen && !flat && !S.his) omen(g, t, true); if (S.bolt) { const u = (t - S.bolt.t0) / 0.34; if (u >= 1) S.bolt = null; else Signs().bolt(g, S.bolt.a, S.bolt.b, u, seen(t)); } if (S.moments.length) { S.moments = S.moments.filter((q) => t - q.t0 < q.s); S.moments.forEach((q) => { if (t >= q.t0) Signs().moment(g, q.e, clamp((t - q.t0) / q.s), seen(t)); }); } if (!flat) finger(g, t);
  }
  const still = (g) => page(g, clock.t, true), bare = (g, q) => { if (q === S) clean(g); else Sheet.paint(g, q, q.cut); ruled(g, q); };
  Board.photo = () => { if (!S) return canvas(1, 1); const w = Board.where(), c = canvas(w.w * S.D, w.h * S.D), g = c.getContext('2d'); g.setTransform(S.D, 0, 0, S.D, -S.left * S.D, -S.top * S.D); g.save(); g.clip(S.rim); still(g); g.restore(); return c; };

  // ================================================================ a page comes, a page goes
  /* they push it over to you */
  function comes(g, t, u) { g.save(); g.beginPath(); g.rect(S.ox - 20, S.top - 2, S.W + 40, 2000); g.clip(); g.translate(0, -(S.deep - S.top) * (1 - outCubic(u))); page(g, t); g.restore(); }
  /* A boss unfolds a bigger one. It is the page you know, it moves up to make room, and then one flap falls open to the side and one towards you */
  function unfolds(g, t) {
    const F = S.film, s = t - F.t0, e = (a, b) => clamp((s - a) / (b - a)), slam = (x) => (x < 0.7 ? (x / 0.7) * (x / 0.7) : 1 - 0.07 * Math.sin((x - 0.7) / 0.3 * Math.PI)), A = measure(F.from, F.from), f = S.z / A.z, X = S.x0 + S.z * F.from, Y = S.y0 + S.z * F.from, D0 = S.D, low = S.deep;
    if (s < 0.18) { const w = lerp(1, f, Ink.smooth(0.04, 0.18, s)); const h = f < 1 ? (1 - w) / (1 - f) : 1; g.save(); g.translate(lerp(A.x0, S.x0, h), lerp(A.y0, S.y0, h)); g.scale(w, w); g.translate(-A.x0, -A.y0); blit(g, S.small); g.restore(); return; }
    const flap = (x0, y0, x1, y1, kx, ky) => { if (kx <= 0 || ky <= 0) return; g.drawImage(S.big, (x0 - S.ox) * D0, (y0 - S.cy) * D0, (x1 - x0) * D0, (y1 - y0) * D0, x0, y0, (x1 - x0) * kx, (y1 - y0) * ky); const d = 1 - Math.min(kx, ky); if (d > 0.02) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = Light.shade('page', d); g.fillRect(x0, y0, (x1 - x0) * kx, (y1 - y0) * ky); g.restore(); } };
    const R = S.ox + S.W; flap(S.ox, S.cy, X, Y, 1, 1); flap(X, S.cy, R, Y, slam(e(0.2, 0.36)), 1); flap(S.ox, Y, R, low, 1, slam(e(0.38, 0.56)));
  }
  /* The page is full. Its corner is picked up and it goes over to the left: what has soaked in shows on its back, and on the fresh one below it comes through */
  function turns(g, t, u) {
    page(g, t); const a = S.left, b = S.right, T = S.top, B = S.foot, e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u), an = lerp(0.6, 0.05, outCubic(clamp(u * 1.3))), nx = Math.cos(an), ny = Math.sin(an), h = (B - T) / 2, tilt = Math.tan(an) * h, px = lerp(b + tilt, a - tilt - 6, e), py = T + h, dot = px * nx + py * ny;
    const half = (d) => { const p = new Path2D(), L = 2400, x = -ny, y = nx; p.moveTo(px + x * L, py + y * L); p.lineTo(px - x * L, py - y * L); p.lineTo(px - x * L + nx * d * L, py - y * L + ny * d * L); p.lineTo(px + x * L + nx * d * L, py + y * L + ny * d * L); p.closePath(); return p; }, over = () => g.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * dot * nx, 2 * dot * ny), rest = half(-1), flap = half(1);
    g.save(); g.clip(rest); blit(g, S.old); g.restore(); g.save(); g.translate(7 * S.u, 10 * S.u); over(); g.clip(flap); g.fillStyle = C.ink; g.fill(S.rim); g.restore();
    g.save(); over(); g.clip(flap); g.fillStyle = PALE; g.fill(S.rim); g.save(); g.clip(S.rim); S.film.back.forEach((q, i) => { if (q && q.n) at(g, i, (w) => Look.soak(w, S.z, q.n, { seed: seedOf(i), dull: true })); }); g.restore(); g.strokeStyle = C.ink; g.lineWidth = 3.4 * S.u; g.stroke(S.rim); g.restore(); g.save(); g.clip(S.rim); g.fillStyle = C.ink; g.translate(px, py); g.rotate(an); g.fillRect(-1.6 * S.u, -2000, 3 * S.u, 4000); g.restore();
  }

  /* Where the page has been folded, for as long as anybody wants to know: dashes, as on a sheet that says fold here. If a line of the grid runs there it is cut into dashes instead (cut). Then they close again */
  function creases(g, t, cut) {
    S.creases = S.creases.filter((q) => t < q.off); g.save(); g.clip(S.rim); for (const q of S.creases) {
      const on = (q.side ? S.cols : S.rows) % 2 === 0; if (t < q.t0 || on !== cut) continue; const k = calm() ? 1 : clamp((q.off - t) / 0.2), [x, y] = middle(), a = q.side ? S.top : S.left, b = q.side ? S.foot : S.right, w = (on ? 11 : 3) * S.u, n = Math.round((b - a) / (12 * S.u) / 2) * 2 + 1, l = (b - a) / n, h = l * (on ? 0.7 : 1) * k;
      g.fillStyle = on ? C.cream : C.ink; g.beginPath(); for (let i = 0; i < n; i += 2) { const m = a + (i + 0.5) * l - h / 2; if (q.side) g.rect(x - w / 2, m, w, h); else g.rect(m, y - w / 2, h, w); } g.fill();
    } g.restore();
  }
  const middle = () => [S.x0 + S.cols * S.z / 2, S.y0 + S.rows * S.z / 2];
  /* One half of the page comes over: the left one, or the top one. It stands up towards you, so it gets larger, and then you see its back, and what is on it through the paper. The other half lies still. What is under the page is the desk.
     The half that moves is a picture (S.old) that is cut into strips, each a little larger than the one before. It is painted again when something on it changes: that is how the prints get there */
  function folds(g, t) {
    const F = S.film, s = t - F.t0, side = F.side, ease = (u) => u * u * (3 - 2 * u), u = s < SHUT ? Math.pow(s / SHUT, 1.6) : s < SHUT + LIE ? 1 : 1 - ease(clamp((s - SHUT - LIE) / OPEN)), a = Math.PI * u, cos = Math.cos(a), sin = Math.sin(a), [X, Y] = middle(), low = S.foot, far = side ? X - S.left : Y - S.top, eye = 1500 * S.u, across = side ? (S.top + low) / 2 : S.mx;
    /* what is on its back it has had there before. The prints are only seen when it opens */
    const back = cos < 0, wet = S.soak.some((q) => q && q.t0 >= 0 && t < q.t0 + SOAK), name = S.on.map((m) => (m ? m.id : '')).join() + S.soak.map((q) => (q ? q.n : '')).join() + Math.round(Light.page * 30) + (wet ? t : ''); if (!F.name || (!back && F.name !== name)) { F.name = name; F.pale = false; S.old = onto(large(S.old), (q) => page(q, t)); }
    if (back && !F.pale) { F.pale = true; F.name = 'its back'; const q = S.old.getContext('2d'); q.save(); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.72; q.fillStyle = PALE; q.setTransform(1, 0, 0, 1, 0, 0); q.fillRect(0, 0, S.old.width, S.old.height); q.restore(); }      // from behind one sees it through the paper, and no further than the paper goes
    const big = (d) => 1 / (1 - d * sin / eye), reach = (d) => (side ? X : Y) - d * cos * big(d), line = (d, v) => { const p = big(d), c = across + ((v < 0 ? (side ? S.top : S.left) : (side ? low : S.right)) - across) * p; return side ? [reach(d), c] : [c, reach(d)]; };
    g.save(); g.beginPath(); if (side) g.rect(X, -200, S.W, 4000); else g.rect(S.ox - 50, Y, S.W + 100, 4000); g.clip(); page(g, t); g.restore(); if (u <= 0) return;
    const shape = new Path2D(); [line(0, -1), line(far, -1), line(far, 1), line(0, 1)].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y))); shape.closePath(); const night = Light.shade('page', Math.max(0.3 * Light.page, 0.75 * sin));
    if (back && u < 1) { g.save(); g.clip(S.rim); g.translate(side ? 5 * S.u + far * 0.09 * sin : 6 * S.u, side ? 9 * S.u : 5 * S.u + far * 0.09 * sin); g.fillStyle = C.ink; g.fill(shape); g.restore(); }
    g.save(); g.clip(shape);
    const n = 24, D = S.D; for (let i = 0; i < n; i++) { const d0 = far * i / n, d1 = far * (i + 1) / n, p = big((d0 + d1) / 2), r0 = reach(d0), r1 = reach(d1), k = (r0 - r1) / (d1 - d0), o = Math.abs(k) > 0.05 ? 0.7 / Math.abs(k) : 0; if (Math.abs(k) < 0.01) continue; g.save(); if (side) { g.transform(k, 0, 0, p, r0 - k * (X - d0), across * (1 - p)); part(g, S.old, [X - d1 - o, S.cy, d1 - d0 + o, S.deep - S.cy]); } else { g.transform(p, 0, 0, k, across * (1 - p), r0 - k * (Y - d0)); part(g, S.old, [S.ox, Y - d1 - o, S.W, d1 - d0 + o]); } g.restore(); }
    g.globalCompositeOperation = 'multiply'; g.fillStyle = back ? night : Light.shade('page', 0.75 * sin); g.fill(shape); g.restore(); g.strokeStyle = C.ink; g.lineWidth = 3.2 * S.u; g.lineJoin = 'miter'; g.stroke(shape);
  }

  /* The page is a map of the world, and somebody rolls it up: so its two sides meet. It turns once and lies flat again. side: from left to right, or else from top to bottom. One picture of the page, cut into strips */
  function globe(g, t, u) {
    const F = S.film, side = F.side, D = S.D, low = S.foot, name = S.on.map((m) => (m ? m.id : '')).join() + Math.round(Light.page * 30); if (F.name !== name) { F.name = name; S.old = onto(large(S.old), (q) => page(q, t)); }
    const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, k = ease(u / 0.3) * (1 - ease((u - 0.72) / 0.28)), turn = ease((u - 0.12) / 0.76), W = S.right - S.left, H = low - S.top, X = (S.left + S.right) / 2, Y = lerp((S.top + low) / 2, (S.top + S.bottom) / 2, k), R = Math.min(W, S.bottom - S.top) * 0.44, long = side ? W : H, wide = side ? H : W, n = 150, y0 = Y - S.u * 10 * k;
    const edge = (v) => { const a = v * Math.PI / 2; return [lerp(v * long / 2, R * Math.sin(a), k), lerp(wide / 2, R * Math.max(0.02, Math.cos(a)), k)]; }, shape = new Path2D(), P = []; for (let i = 0; i <= n; i++) P.push(edge(i / n * 2 - 1)); P.forEach(([a, b], i) => (side ? shape[i ? 'lineTo' : 'moveTo'](X + a, y0 - b) : shape[i ? 'lineTo' : 'moveTo'](X - b, y0 + a))); P.slice().reverse().forEach(([a, b]) => (side ? shape.lineTo(X + a, y0 + b) : shape.lineTo(X + b, y0 + a))); shape.closePath();
    if (BT.Feats && k > 0.3) BT.Feats.stand(g, X, y0, R, clamp((k - 0.3) / 0.5)); const solid = clamp(k * 5); g.globalAlpha = solid; g.save(); g.translate(5 * S.u, 9 * S.u); g.fillStyle = C.ink; g.fill(shape); g.restore(); g.save(); g.clip(shape); g.fillStyle = C.paper; g.fill(shape); g.globalAlpha = 1;      // a sheet with torn sides becomes a ball with none
    for (let i = 0; i < n; i++) { const [a0] = P[i], [a1] = P[i + 1], b = (P[i][1] + P[i + 1][1]) / 2; let from = ((i / n - turn) % 1 + 1) % 1, left = 1 / n, a = a0; while (left > 1e-6) { const part1 = Math.min(left, 1 - from), da = (a1 - a0) * part1 * n; const s0 = from * long, sl = part1 * long; if (side) g.drawImage(S.old, (S.left - S.ox + s0) * D, (S.top - S.cy) * D, Math.max(1, sl * D), H * D, X + a - 0.3, y0 - b, da + 0.6, b * 2); else g.drawImage(S.old, (S.left - S.ox) * D, (S.top - S.cy + s0) * D, W * D, Math.max(1, sl * D), X - b, y0 + a - 0.3, b * 2, da + 0.6); a += da; left -= part1; from = 0; } }
    if (k > 0.05) { g.globalCompositeOperation = 'multiply'; g.fillStyle = Light.shade('page', 0.7 * k); g.beginPath(); g.rect(X - R * 3, y0 - R * 3, R * 6, R * 6); g.ellipse(X - R * 0.3, y0 - R * 0.34, lerp(long, R * 1.02, k), lerp(long, R * 1.02, k), 0, 0, TAU); g.fill('evenodd'); } g.restore(); g.strokeStyle = C.ink; g.lineJoin = 'round'; g.lineWidth = lerp(1, 5, k) * S.u; g.globalAlpha = solid; g.stroke(shape); g.globalAlpha = 1;
  }
  /* The page goes round the plughole and comes back. It is drawn anew with bent lines, that is less work than a picture in rings, and there is no step in it */
  function swirl(g, t, u) {
    const F = S.film, z = S.z, R = Math.max(Math.hypot(F.x - S.left, F.y - S.top), Math.hypot(S.right - F.x, F.y - S.top)), a = F.a * Math.sin(Math.PI * Math.pow(u, 0.72)) * (1 - 0.35 * u), pull = 0.42 * Math.sin(Math.PI * u), x1 = S.x0 + S.cols * z, y1 = S.y0 + S.rows * z;
    const bend = (x, y) => { const dx = x - F.x, dy = y - F.y, k = Math.pow(clamp(1 - Math.hypot(dx, dy) / R), 1.4), w = a * k, r = 1 - pull * k; return [F.x + (dx * Math.cos(w) - dy * Math.sin(w)) * r, F.y + (dx * Math.sin(w) + dy * Math.cos(w)) * r, w, r]; }, trail = (xa, ya, xb, yb, n, first) => { for (let i = first ? 0 : 1; i <= n; i++) { const [x, y] = bend(lerp(xa, xb, i / n), lerp(ya, yb, i / n)); if (i || !first) g.lineTo(x, y); else g.moveTo(x, y); } };
    blit(g, S.sheet); g.save(); g.clip(S.cut.wet); const carry = (i, f) => { const p = mid(i), [x, y, w, r] = bend(p.x, p.y); g.save(); g.translate(x, y); g.rotate(w); g.scale(r, r); g.translate(-p.x, -p.y); f(); g.restore(); }; S.soak.forEach((q, i) => { if (q && q.n) carry(i, () => at(g, i, (h) => Look.soak(h, z, q.n, { seed: seedOf(i) }))); });
    g.strokeStyle = C.ink; g.lineWidth = 4.4 * S.u; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let i = 1; i < S.cols; i++) trail(S.x0 + i * z, S.y0 + z * 0.08, S.x0 + i * z, y1 - z * 0.08, 22, true); for (let i = 1; i < S.rows; i++) trail(S.x0 + z * 0.08, S.y0 + i * z, x1 - z * 0.08, S.y0 + i * z, 22, true); g.stroke();
    S.shut.forEach((q, i) => { if (t >= q.t0) carry(i, () => at(g, i, (h) => safe('cover ' + q.why, () => Marks.cover(h, q.why, z * 0.94)))); }); S.on.forEach((m, i) => { if (!m) return; pose(m, t); carry(i, () => put(g, m)); }); fallen(g, t, false); g.restore();
  }

  // ================================================================ a frame
  /* stage pixels, with the shaking of the stage and the give of the sheet */
  function base(g) { const v = Stage.view, k = S.kick; Stage.page(g); g.scale(1 / v.p, 1 / v.p); g.translate(-v.pcx, -v.pageY); if (Math.abs(k.y) + Math.abs(k.r) * 200 > 0.05) { const x = S.mx, y = (S.top + S.bottom) / 2; g.translate(x, y + k.y); g.rotate(k.r); g.translate(-x, -y); } }
  /* Across: everything round their window is the dark desk, scratched and cracked, and the paper lies on it. One picture, laid down in strips: what the paper hides anyway is left out */
  function night(g, v, m) {
    const [x, , w] = v.hero, [a, b] = v.flip ? [0, x] : [x + w, v.W], [l, r, t, d] = S.film || Math.abs(S.kick.y) + Math.abs(S.kick.r) * v.W > 9 ? [b, b, 0, 0] : [S.left + m, S.right - m, S.top + m, S.foot - m], k = Math.min(S.D, 4096 / Math.max(b - a, v.H)), on = (x) => Math.round(x * k) / k;      // as sharp as the screen, without holes, and cut where a pixel ends: then it is copied and not stretched, and that is half the time
    if (!S.names.desk) { S.names.desk = 'there'; drop(S.desk); S.desk = canvas(Math.ceil((b - a) * k), Math.ceil(v.H * k)); const q = S.desk.getContext('2d', { alpha: false }); q.setTransform(k, 0, 0, k, -on(a) * k, 0); Sheet.desk(q, S, [a, 0, b - a, v.H]); }
    const strip = (x0, y0, x1, y1) => { x0 = on(x0); y0 = on(y0); x1 = Math.min(on(x1), on(a) + S.desk.width / k); y1 = Math.min(on(y1), S.desk.height / k); if (x1 > x0 && y1 > y0) g.drawImage(S.desk, (x0 - on(a)) * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0); }; if (l >= r) return strip(a, 0, b, v.H);
    strip(a, 0, b, t + 1); strip(a, d - 1, b, v.H); strip(a, t, l + 1, d); strip(r - 1, t, b, d);
  }
  Board.draw = (g, t, dt = 0) => {
    const v = Stage.view; Stage.screen(g); g.fillStyle = C.ink; const top = v.desk - 1.5, high = v.stripY - v.desk + ROOM, m = 30 * (v.z || 1); if (v.side) { if (S) night(g, v, m); } else if (!S || S.film || Math.abs(S.kick.y) + Math.abs(S.kick.r) * v.W > 9) g.fillRect(0, top, v.W, high); else { const l = S.left + m, r = S.right - m, y = S.bottom - m; g.fillRect(0, top, v.W, S.top + m - top); g.fillRect(0, top, l, high); g.fillRect(r, top, v.W - r, high); g.fillRect(l, y, r - l, top + high - y); } if (!S) return; if (BT.Hud && BT.Hud.desk) BT.Hud.desk(g, S); if (S.D !== v.dpr || S.key !== [v.W, v.H, v.pl, v.flip].join()) layout(); clock.tick(dt * Board.speed); if (!S) return; spring(dt * Board.speed); const now = clock.t, F = S.film, u = F ? (now - F.t0) / F.dur : 0; g.save(); base(g);
    if (F && u < 1) { if (F.kind === 'in') comes(g, now, u); else if (F.kind === 'unfold') unfolds(g, now); else if (F.kind === 'fold') folds(g, now); else if (F.kind === 'globe') globe(g, now, u); else if (F.kind === 'swirl') swirl(g, now, u); else turns(g, now, u); } else { if (F) { S.film = null; if (F.kind === 'in') S.kick.vy += 60 * S.u; [S.old, S.big, S.small].forEach((c) => c && drop(c)); S.old = S.big = S.small = null; } S.seen = true; page(g, now); } g.restore();
  };
  /* on top of everything, their hand as well */
  function shows(g, t) { if (!S.feats.length) return; S.feats = S.feats.filter((f) => t - f.t0 < f.lasts); S.feats.forEach((f) => { g.save(); safe('show ' + f.id, () => f.draw(g, calm() ? f.still : (t - f.t0) * f.k, seen(t))); g.restore(); }); }
  Board.over = (g, t) => { if (!S) return; const now = clock.t; g.save(); base(g); shows(g, now); if (!S.film) { if (S.caret !== null) { const p = mid(S.caret); corners(g, p.x, p.y, S.z, S.z, C.cream, -2 * S.u); } overs(g, now); aim(g, now); tags(g, now); } g.restore(); };
  /* While nobody needs it: what comes next is painted now, one picture at a time */
  Board.warm = () => {
    if (!S || Board.busy) return false; const name = [S.px, S.z].join(); if (S.warmOf !== name) { S.warmOf = name; S.jobs = []; const z = S.z, dry = (f) => S.jobs.push(() => { const g = (S.dry = S.dry || canvas(1, 1)).getContext('2d'); g.setTransform(S.D, 0, 0, S.D, 0, 0); f(g); }); for (let v = 0; v < 5; v++) { dry((g) => Look.X(g, z, { v })); dry((g) => Look.O(g, z, { v })); } new Set((S.run.marks || NONE).filter((k) => k && k !== 'x')).forEach((k) => dry((g) => safe('X ' + k, () => Marks.draw(g, k, z, { px: S.px })))); S.jobs.push(...Look.soak.ahead()); S.jobs.push(gloomy); for (let v = 0; v < 5; v++) { S.jobs.push(() => red(v, 0)); S.jobs.push(() => blaze(v)); }
      /* what a GO! will need: the sheets for the yellow and for a line that is only thought of, his two sheets. And all of what a red pencil goes through */
      S.jobs.push(() => { S.strips = large(S.strips); S.strips.getContext('2d'); }, () => { S.ghost = large(S.ghost); S.ghost.getContext('2d'); }, () => { if (S.signs.length || D().foe.boss) { S.low = large(S.low); S.low.getContext('2d'); } }); if (BT.Go && BT.Go.ahead) S.jobs.push(...BT.Go.ahead()); for (let v = 0; v < 5; v++) for (let f = 1; f < FRAMES; f++) S.jobs.push(() => red(v, f)); }
    const job = S.jobs.shift(); if (!job) return false; job(); return true;
  };
  /* one colour: a shape in the dark. kind 'O' or 'o': one of theirs */
  Board.glyph = (g, kind, x, y, size, o = {}) => {
    const v = o.v || 0, own = kind && !/^[xo]$/i.test(kind), bare = !!o.col, soak = o.soak, draw = (q) => (own ? safe('X ' + kind, () => Marks.draw(q, kind, size, { v, up: o.up, bare, soak })) : /^o$/i.test(kind || '') ? Look.O(q, size, { v, bare, soak }) : Look.X(q, size, { v, bare, soak })); g.save(); g.translate(x, y); if (!o.col) draw(g); else { const m = g.getTransform(), k = Math.hypot(m.a, m.b), px = Math.ceil(size * 1.5 * k), name = 'flat' + kind + v + o.col + '@' + px; let c = shelf.get(name); if (!c) { c = canvas(px, px); held += px * px * 4; const q = c.getContext('2d'); q.setTransform(k, 0, 0, k, px / 2, px / 2); draw(q); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = o.col; q.fillRect(0, 0, px, px); shelf.set(name, c); } g.drawImage(c, -px / 2 / k, -px / 2 / k, px / k, px / k); } g.restore();
  };
})(window.BT = window.BT || {});

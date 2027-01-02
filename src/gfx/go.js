/* TIC TAC GO — BT.Go, the big moments: a GO! being counted and landing, three O's that hit you, a boss who gets up again, the final blow. docs/STAGE.md is the agreement.

     Go.play(events, stage)  Go.theirs(events, stage)  Go.down(events, stage)  Go.out(events, stage) -> Promise: the next thing may begin
     Go.draw(g, t, dt)    after everything else      Go.busy      Go.rush()  a tap: faster, a second one: to the end, nothing lost (in the final blow a tap is a stroke)      Go.clear()  the page is out of sight
     Go.covers   true: the room, them, their hand and the page are painted in here (Board.draw too), nobody else paints them. Hud.draw is asked before Go.draw as always, but it only remembers the time that has gone by (Hud.late): it is painted once, on top, when Go asks for it with dt 0
     Go.hand     true: their hand is in the film            Go.letters(g, str, x, y, size, color)  Go.wide(str, size)   the letters of the cover, cut out, for whoever needs a number that carries
     stage: { run, act: { s, must(mood, secs) }, boss, then, sfx(id, o), buzz(ms), hurry() -> bool, play(event) }      play: "this happens now": the page, the panel, their health, their face

   ONE BLOW.  count (on the page and in the panel, everybody who adds something has his moment) · both boxes crash into one number, the light goes out: from here on nothing on the glass is alive but your ink, everything else is one held picture, ink on paper (src/gfx/epic.js) ·
             the X's are one stroke. It fills up and holds its breath · CONTACT: the picture is cut along the stroke, the page is black and its lines are bone · then the world comes back out of the stroke, the head flies, the number goes to their health. No fades: whatever goes, closes like a cut
   MORE OF THEM   every further line, link of a chain or time round washes one more flat colour over all of it, them included: dark, hot, bright. What comes back is written and counted over the picture that hangs there. The number on the page is struck out, goes up into the corner, and the next one is larger
   A film is one clock and pictures that are functions of it: so nothing waits for something that never comes, a tap only makes the clock faster, and nothing has to be cleaned up */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, Epic = BT.Epic, { TAU, clamp, lerp, outBack, outCubic, inCubic, rnd, canvas } = Ink, PI = Math.PI, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const C = { ink: '#14100f', cream: '#fffaf0', blue: '#1729b4', deep: '#0b1470', red: '#d3231b' };
  const V = () => Stage.view, B = () => BT.Board || {}, H = () => BT.Hud || {}, calm = () => !!Stage.calm, soft = (f, ...a) => { try { return f && f(...a); } catch (e) { console.error('BT.Go', e); return undefined; } };
  const whole = (n) => BT.util.whole(n), calls = (k) => ((BT.Rules || {}).WORDS || {}).calls[k], lamp = (m) => { if (BT.Light) BT.Light.set(m); };
  /* Across they sit at one side and the page lies beside them, and the glass is as wide as three phones. Upright a film is measured by the width of the phone. Here it is measured by them: K, how much larger they are than on a phone held upright (1 upright, whatever
     it is), so a stroke, a push and a number are to their face what they are there, and BIG is as wide as that phone would be. What goes over all of the glass (light, needles, close-ups) takes the glass itself. J: how far the glass itself is pushed about */
  const K = () => { const v = V(); return v.side ? v.s / 0.65 : 1; }, BIG = () => { const v = V(); return v.side ? 390 * K() : v.W; }, J = () => clamp(K(), 1, 2), FAR_OFF = () => { const v = V(); return v.side ? v.W + v.H : 1900; };
  let films = [], owe = 0, painted = false, mine0 = false, sofar = 0;      // mine0: in this frame nobody but us has painted anything
  // ================================================================ a film
  class Film {
    constructor(stage, how, events = []) { Object.assign(this, { stage: stage || {}, how, t: 0, v: 1, cues: [], links: [], open: 0, told: false, owes: new Set(events), bad: 0 }); this.cast = soft(castOf, this.stage) || null; this.done = new Promise((ok) => { this.ok = ok; }); }
    at(t, f, heard) { this.cues.push({ t: t >= 0 ? t : 0, f, heard, n: this.cues.length }); return this; }      // (a time nobody can work out is now. Never is not a time)
    sound(t, id, o) { return this.at(t, () => this.stage.sfx && this.stage.sfx(id, o), true); }
    /* Everything that has happened is told, and told once. What is left over is told at the end (settle), and only then does whoever has asked for the film get his answer */
    tell(e) { if (!this.owes.delete(e) || !this.stage.play) return; const r = soft(this.stage.play, e); if (r && r.catch) r.catch((err) => console.error('BT.Go', err)); }
    settle() { if (this.told) return; [...this.owes].forEach((e) => this.tell(e)); this.told = true; this.ok(); }
    /* a film that cannot be made or cannot be painted: it is over at once, and the fight goes on */
    fail() { films.forEach((f) => f !== this && f.free()); films = []; this.cues = []; this.settle(); this.free(); soft(lamp, 'write'); return this.done; }
    feel(mood, secs) { const a = this.stage.act; if (a && a.must) a.must(mood, secs); }
    /* films that wait for the next one (it ends them) go when it is there */
    roll() { if (!(this.open >= 0 && this.open < 1e3)) throw new Error('a film without an end'); this.cues.sort((a, b) => a.t - b.t || a.n - b.n); films.forEach((f) => f.free()); films = [this]; this.step(0); return this.done; }
    step(dt) {
      if (this.v < 2.6 && !this.own && this.stage.hurry && soft(this.stage.hurry)) this.v = 2.6; const was = this.t; this.t += dt * this.v * (Go.speed || 1);
      while (this.cues.length && this.cues[0].t <= this.t) { const c = this.cues.shift(); if (!(c.heard && this.t - was > 0.25 && c.t < this.t - 0.12)) soft(c.f, this); }
      if (this.t >= this.open) this.settle();
    }
    /* straight to the end. Everything that is still to come happens, only nobody hears it */
    end() { this.t = Math.max(this.t, this.open); const l = this.cues; this.cues = []; l.forEach((c) => { if (!c.heard) soft(c.f, this); }); this.settle(); }
    free() { this.end(); const l = this.trash || []; this.trash = null; soft(() => Ink.drop(...l)); }
    /* every picture has come back empty (Ink.wiped): the film goes on, and what it has taken it takes once more when it next needs it. Its clock and what is still to be told do not know about it */
    wiped() { const l = this.trash || []; this.trash = null; Ink.drop(...l); this.big = null; if (this.again) this.again(); }
  }
  /* make: puts a film together. It is handed only what really is an event, and whatever goes wrong while it does it, there is an answer */
  const film = (how, make) => (events, stage) => { const list = (events || []).filter(Boolean), F = new Film(stage, how, list); try { return make(F, list, F.stage) || F.done; } catch (e) { console.error('BT.Go.' + how, e); return F.fail(); } };

  // ================================================================ whoever sits there
  const castOf = (st) => { const D = (st.run || {}).duel, sc = D && D.foe && BT.Scenes && BT.Scenes[D.foe.subject]; return sc ? { sc, boss: st.boss === undefined ? !!D.foe.boss : !!st.boss, s: (st.act && st.act.s) || { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 190 }, lift: 0, beat: 0, load: 0, flood: D.foe.boss ? 1 : 0 } } : null; };
  /* tips: their hand once more, for whoever has just painted the edge of the desk over it. Across its fingers reach over that edge and no further, as they do over the panel. near: the same hand under that edge, whole, so that the two are one picture */
  function part(g, F, what, t) { const c = F.cast, v = V(), tips = what === 'tips', whole = tips || what === 'near', f = c && c.sc[(c.boss ? { room: 'world', who: 'boss', hand: 'bossHand' } : { room: 'classroom', who: 'student', hand: 'studentHand' })[whole ? 'hand' : what]]; if (!f) return; g.save(); if (tips && v.side) { g.beginPath(); g.rect(-v.W, 0, 3 * v.W, v.lip[3]); g.clip(); } g.translate(v.cx, v.desk); g.scale(v.s, v.s); c.s.tips = whole; soft(() => f.call(c.sc, g, t, c.s)); c.s.tips = false; g.restore(); }
  const feels = (c, mood, moodT, hurt, more) => { if (c) Object.assign(c.s, { mood, moodT, hurt }, more); };
  /* Everybody tells BT.Doodles, in every frame, where his eyes, his mouth, his brow and his chin are. That is a face, from ear to ear and from the hair to the chin */
  let seen = null, fresh = false, probing = false;
  if (BT.Doodles) { const was = BT.Doodles.draw; BT.Doodles.draw = (g, t, f) => {
    if (f && f.eyes && f.eyes.length && !f.echo && (probing || g.canvas === Stage.canvas || g.canvas.glass)) { const m = g.getTransform(), d = V().dpr, at = (x, y) => ({ x: (m.a * x + m.c * y + m.e) / d, y: (m.b * x + m.d * y + m.f) / d }), k = Math.hypot(m.a, m.b) / d; if (!fresh || f.eyes.length >= seen.eyes.length) { seen = { eyes: f.eyes.map((e) => Object.assign(at(e[0], e[1]), { r: e[2] * k })), mouth: at(...f.mouth), chin: at(...f.chin), brow: at(...f.brow) }; fresh = true; } }
    was(g, t, f); }; }
  function faceOf(a) {
    const v = V(); if (!a) return { x: v.cx, y: lerp(v.top, v.desk, 0.56), w: 150 * v.s / 0.62, h: 180 * v.s / 0.62 }; const E = a.eyes, x0 = Math.min(...E.map((e) => e.x - e.r)), x1 = Math.max(...E.map((e) => e.x + e.r)), h = Math.max(60, Math.hypot(a.chin.x - a.brow.x, a.chin.y - a.brow.y)) * 1.2, w = Math.max((x1 - x0) * 1.32, h * 0.72);
    return { x: E.length > 1 ? (x0 + x1) / 2 : (x0 + x1 + a.mouth.x) / 3, y: lerp(a.brow.y, a.chin.y, 0.42), w: E.length > 2 ? w : Math.min(w, h * 1.15), h };      // (more than two eyes: there are two of them)
  }

  // ================================================================ the ink
  /* a drop on its way: the point is where it comes from */
  function bead(g, x, y, a, l, w, line = 2.6, col = C.blue) {
    if (l < 2 || w < 1) return; const p = (k, dx, dy) => { const L = l + k * 3, W = w + k * 2; g.beginPath(); g.moveTo(-L * 0.74 + dx, dy); g.quadraticCurveTo(-L * 0.1 + dx, W * 0.3 + dy, L * 0.1 + dx, W * 0.5 + dy); g.quadraticCurveTo(L * 0.28 + dx, W * 0.4 + dy, L * 0.4 + dx, W * 0.04 + dy); g.quadraticCurveTo(L * 0.26 + dx, -W * 0.46 + dy, L * 0.06 + dx, -W * 0.5 + dy); g.quadraticCurveTo(-L * 0.14 + dx, -W * 0.3 + dy, -L * 0.74 + dx, dy); g.closePath(); };
    g.save(); g.translate(x, y); g.rotate(a); const s = Math.sin(0.95 - a), c = Math.cos(0.95 - a), d = s > 0 ? 1 : -1; p(line * 0.8, c * line * 0.35, s * line * 0.35); g.fillStyle = C.ink; g.fill(); p(0, 0, 0); g.fillStyle = col; g.fill();
    if (w > 7) { g.fillStyle = C.deep; g.beginPath(); g.moveTo(-l * 0.3, w * 0.12 * d); g.lineTo(l * 0.1, w * 0.24 * d); g.lineTo(l * 0.36, 0); g.quadraticCurveTo(l * 0.27, w * 0.38 * d, l * 0.09, w * 0.46 * d); g.closePath(); g.fill(); g.fillStyle = C.cream; g.beginPath(); g.moveTo(-l * 0.22, -w * 0.12 * d); g.lineTo(l * 0.05, -w * 0.36 * d); g.lineTo(l * 0.12, -w * 0.2 * d); g.closePath(); g.fill(); } g.restore();
  }

  // ================================================================ words and numbers: the letters of the cover, cut out
  let ruler = null; const wide = (s, size) => { ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = '100px Thick'; return ruler.measureText(String(s)).width * size / 100; };
  /* where every letter of a word stands, from its middle, for letters of size 1 */
  const rows = new Map(); const spots = (s) => { let l = rows.get(s); if (!l) { if (rows.size > 300) rows.clear(); const w = wide(s, 1); l = [...s].map((c, i, a) => [c, wide(a.slice(0, i + 1).join(''), 1) - wide(c, 1) / 2 - w / 2]).filter((q) => q[0].trim()); if (document.fonts.check('100px Thick')) rows.set(s, l); } return l; };
  /* x, y: its middle. o: { rot, kx, ky: stretched, fat: how much ink is round it (a block, as if it had been cut out of thick card) }. The block is a picture of every letter by itself, in ink, in a few sizes, and the face is written on top.
     So a number that climbs needs nothing new: a chain late in the day has forty of them, and a picture for each was what a phone stumbled over. All figures in all sizes a GO! needs have room on the shelf: the largest is blown up a little, it is only ink */
  const cards = Ink.shelf(3.2e6), FIG = '0123456789,', NUM = 0.09, room = (size, c) => Math.ceil(Math.pow(1.25, Math.min(FIG.includes(c) ? 22 : 99, Math.ceil(Math.log(size * 0.999) / Math.log(1.25))))); let rough = null;      // the sheet on which the block is pushed along: always the same one
  /* how far the ink of a letter goes to the left and to the right of its middle, and below the line: T, J and F reach over the letter beside them, g and j hang down */
  const brim = (c, z) => { const w = wide(c, z) / 2, q = ruler.measureText(c), k = z / 100; return q.actualBoundingBoxLeft === undefined ? [w, w, 0.165] : [Math.max(w, w + q.actualBoundingBoxLeft * k), Math.max(w, q.actualBoundingBoxRight * k - w), Math.max(0.165, q.actualBoundingBoxDescent / 100 + 0.03)]; };
  function card(c, size, fat) {
    const d = Math.min(2, V().dpr), z = room(size, c), key = [c, z, fat, d].join('|'), old = cards.get(key); if (old) return old; const e = z * fat, w = wide(c, z), [l, r, low] = brim(c, z), m = e * 1.7 + 2, dx = e * 0.72, dy = e * 0.96, W = l + r + m * 2 + dx, h = z * (0.875 + low) + m * 2 + dy, cv = canvas(Math.ceil(W * d), Math.ceil(h * d)), q = cv.getContext('2d'), px = m + l, py = m + z * 0.52;
    q.scale(d, d); q.translate(px, py + z * 0.355); q.font = `${z}px Thick`; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.lineJoin = 'miter'; q.miterLimit = 3; q.fillStyle = q.strokeStyle = C.ink; q.lineWidth = e * 1.3; q.strokeText(c, 0, 0); q.fillText(c, 0, 0);
    /* the block: the outline once, and then its picture pushed along, twice as far every time. Drawing the outline again for every step took a tenth of a second, in the most important moment */
    const X = Math.round(dx * d), Y = Math.round(dy * d), far = Math.max(X, Y), b = rough && rough.width >= cv.width && rough.height >= cv.height ? rough : (Ink.drop(rough), (rough = canvas(Math.max(cv.width, rough ? rough.width : 0), Math.max(cv.height, rough ? rough.height : 0)))), g = b.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 1; i <= far; i *= 2) { const r = Math.min(i, far - i + 1); if (r < 1) break; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(cv, 0, 0); q.drawImage(b, 0, 0, cv.width, cv.height, Math.round(X * r / far), Math.round(Y * r / far), cv.width, cv.height); }
    return cards.put(key, { cv, px, py, d, z });
  }
  /* They are cut out before anybody needs them, one at a time from a to b, in the clock of the film: a large one takes a phone as long as a whole frame, and four of them in one frame are a picture that stands still. list: [what will be written, how large, fat] */
  function cutAhead(F, a, b, list) { const want = new Map(); for (const [s, size, fat] of list) { const z = Math.round(size); if (z > 1) for (const c of String(s).replace(/\s/g, '')) want.set([c, room(z, c), fat].join(), () => card(c, z, fat)); } let i = 0; want.forEach((f) => F.at(lerp(a, b, i++ / want.size), f, true)); }
  function word(g, s, x, y, size, col = C.cream, o = {}) {
    s = String(s); size = Math.round(size); const kx = o.kx === undefined ? 1 : o.kx, ky = o.ky === undefined ? 1 : o.ky, fat = o.fat === undefined ? 0.1 : o.fat; if (kx <= 0.01 || ky <= 0.01 || size < 2) return; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(kx, ky);
    if (fat) for (const [c, at] of spots(s)) { const p = card(c, size, fat), k = size / p.z / p.d; g.drawImage(p.cv, at * size - p.px * k * p.d, -p.py * k * p.d, p.cv.width * k, p.cv.height * k); }
    g.font = `${size}px Thick`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, 0, size * 0.355); g.restore();
  }
  /* an X or an O that is thrown about: the picture that lies on the page, however it is turned and squeezed */
  const token = (g, what, size, v = 0) => BT.Look[what](g, size, { v, px: size * V().dpr * 1.4 });
  const letters = (g, str, x, y, size, col = C.cream) => { word(g, str, x, y, size, col, { fat: 0.14 }); return wide(str, size); };

  // ================================================================ what goes over all of the glass
  /* black shards lying in the light, all of them pointing the way it went */
  function shards(g, c, n, k, seed, col = C.ink) {
    if (!n || k <= 0) return; const v = V(), R = rnd(seed * 13 + 1), z = K(), tall = BIG(); g.save(); g.translate(c.cx, c.cy); g.rotate(c.a); g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, y = side * lerp(0.4, 1.05, (i >> 1) / Math.max(1, (n >> 1) - 1)) * tall * 0.5 + R.range(-10, 10) * z, w = R.range(6, 17) * k * z, x = -v.W * R.range(0.5, 1), l = v.W * R.range(0.6, 1.1), m = R.range(0.14, 0.3), e = R.range(-4, 4); g.moveTo(x, y); g.lineTo(x + l * m, y - w * 0.6); g.lineTo(x + l, y + e); g.lineTo(x + l * m * 1.4, y + w * 0.4); g.closePath(); } g.fill(); g.restore();
  }
  /* needles that all point at one place */
  function needles(g, x, y, n, r, seed, col, fat = 1) { const R = rnd(seed); g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i + R.range(-0.4, 0.4)) / n * TAU, w = R.range(0.008, 0.034) * fat, far = V().side ? FAR_OFF() : 1000, k = R.range(0.92, 1.5); g.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * 1.35 * r * k); g.lineTo(x + Math.cos(a - w) * far, y + Math.sin(a - w) * 1.35 * far); g.lineTo(x + Math.cos(a + w) * far, y + Math.sin(a + w) * 1.35 * far); g.closePath(); } g.fill(); }
  /* a star with a heavy contour: something has gone off here */
  function rays(g, x, y, r, n, seed, less) { const R = rnd(seed); g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -PI / 2 + (i + (i % 2 ? 0 : R.range(-0.3, 0.3))) / (n * 2) * TAU, k = (i % 2 ? r * R.range(0.52, 0.64) : r * R.range(0.84, 1.16)) - less * (i % 2 ? 1 : 3.6); g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); }
  function star(g, x, y, r, n, seed, col, line = 7) { const p = (less) => rays(g, x, y, r, n, seed, less); g.fillStyle = C.ink; g.save(); g.translate(line * 0.5, line * 0.8); p(0); g.fill(); g.restore(); p(0); g.fill(); g.fillStyle = col; p(line); g.fill(); }
  /* The picture, cut in two along the stroke: one half has gone further than the other. slip: how far, up: how much of that is the upper half's, gap: how wide it gapes */
  function parted(g, c, slip, gap, low, fn, up = 1) {
    const far = FAR_OFF(); for (const side of [-1, 1]) { const nx = -c.y * side, ny = c.x * side, k = c.dir === 'v' ? side * -0.3 : side < 0 ? up : up - 1.5; g.save(); g.translate(nx * gap + c.x * slip * k, ny * gap + c.y * slip * k); g.beginPath(); g.moveTo(c.cx - c.x * far, c.cy - c.y * far); g.lineTo(c.cx + c.x * far, c.cy + c.y * far); g.lineTo(c.cx + c.x * far + nx * far, c.cy + c.y * far + ny * far); g.lineTo(c.cx - c.x * far + nx * far, c.cy - c.y * far + ny * far); g.closePath(); g.clip(); if (c.dir === 'v') { g.translate(c.cx, low); g.rotate(side * 0.05); g.translate(-c.cx, -low); } fn(g); g.restore(); }
  }
  /* from close by there is no page, only the edge of the desk, black */
  function slab(g, y) { const v = V(); y = Math.min(v.H - 50, y); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-60, y + 14); g.lineTo(v.W + 60, y - 14); g.lineTo(v.W + 60, v.H + 60); g.lineTo(-60, v.H + 60); g.closePath(); g.fill(); }
  /* what lies on that edge and reaches over it. It is painted a second time exactly over itself, so the cut goes along the edge in small steps that lie between two pixels: a slanting one would be seen as a thin line across the hand */
  const over = (g, y, fn) => {
    const v = V(), m = g.getTransform(), X = (x) => (Math.round(m.e + x * m.a) - m.e) / m.a, n = 40, w = (v.W + 120) / n; y = Math.min(v.H - 50, y); g.save(); g.beginPath();
    for (let i = 0; i < n; i++) { const l = X(i * w - 60), top = (Math.floor(m.f + (y + 14 - 28 * (i + 1) / n) * m.d) - 1 - m.f) / m.d; g.rect(l, top, X((i + 1) * w - 60) - l, v.H + 60 - top); }
    g.clip(); fn(g); g.restore();
  };
  const black = (g) => { const v = V(); g.fillStyle = C.ink; g.fillRect(-60, -60, v.W + 120, v.H + 120); };
  /* everything behind the desk. What is under it lies under the page and the panel as well, and they are painted over it anyway */
  const behind = (g, f) => { const v = V(); g.save(); if (v.side) black(g); g.beginPath(); g.rect(-60, -60, v.W + 120, v.side ? v.hero[3] + 60 : v.desk + 64); g.clip(); f(); g.restore(); };
  /* Across: the window through which one sees them. Without a light behind them nothing of theirs goes beyond it */
  const frame = (g) => { const v = V(); if (v.side) { g.beginPath(); g.rect(...v.hero); g.clip(); } };
  /* Across: what is to be seen round the page, up to the edges of the glass. The board has just painted the desk black there. On a computer it ends where the panel begins, on a phone the column with the buttons belongs to it,
     but only while they are gone (shut: they are there). Otherwise the light would be a hair of yellow along them, and a corner over them */
  function around(g, f, shut) { const v = V(), on = shut && v.short, x = v.flip ? (on ? v.pl : -60) : v.hero[0] + v.hero[2], w = v.flip ? v.hero[0] - x : (on ? v.pr : v.W + 60) - x; g.save(); g.beginPath(); g.rect(x, -60, w, (v.short ? v.pb : v.hero[3]) + 60); const a = Math.max(v.pl, x), b = Math.min(v.pr, x + w); g.rect(a, v.pt, b - a, v.pb - v.pt); g.clip('evenodd'); f(); g.restore(); }      // (the place of the page reaches a little under their window: only what lies in both counts, or the light would stand there as a strip)

  // ================================================================ GO!: what is counted, when it lands
  const FREEZE = [0.06, 0.07, 0.085, 0.1, 0.12, 0.14], BREATH = [0.14, 0.17, 0.25, 0.34, 0.45, 0.54], FAT = [40, 44, 52, 64, 86, 120, 140, 160], COMES = 0.05, WAVE = 0.15, OPENS = 0.13, COLOUR = 0.25, TURN = 0.26, FLY = 0.11;
  const FAR = { h: -0.09, v: PI / 2 + 0.07, d: 0.72, a: PI - 0.72 }, SIGN = { h: [1, 0], v: [0, 1], d: [1, 1], a: [-1, 1] }, NEAR = { h: -0.13, v: PI / 2 + 0.06, d: 1.02, a: PI - 1.02 };      // how a line of the page cuts a face: seen from here, and from close by
  /* If the page lies on the right of them a line that lies flat comes from there: over the page and into their face, and not out of the edge of the glass on to the page */
  const turned = () => V().side && !V().flip, lean = (dir, near) => { const a = (near ? NEAR : FAR)[dir]; return dir === 'h' && turned() ? PI - a : a; };
  const colours = (stage) => { const f = ((stage.run || {}).duel || {}).foe || {}; return (f.subject && BT.Cine && BT.Cine.kit && soft(BT.Cine.kit.palette, f.subject)) || null; };
  const last = (l) => l[l.length - 1], cell = (F, r, c) => { const q = B().at && B().at(r, c); if (q) return q; const v = V(), D = (F.stage.run || {}).duel, z = v.grid / (D && D.size ? D.size.cols : 3); return { x: v.x0 + (c + 0.5) * z, y: v.y0 + (r + 0.5) * z, size: z }; };
  /* The counting, moment by moment. Line by line: every X, then what the line is worth. Then everybody who adds something, each of them once with all of it, and then everybody who multiplies: they get the longest moments, because that is what you have
     bought them for. [{ p: what Hud and Board are told, all: the parts it stands for, x: it is an X, ink, press: what has come together then }] */
  function score(go) {
    const lines = [], add = [], times = [], by = new Map(); for (const p of go.parts || []) {
      if (p.line !== undefined && !p.id && !p.foe && !p.k) { lines.push({ p, all: [p], x: p.r !== undefined }); continue; } if (p.xpress) { times.push({ p, all: [p], who: 2 }); continue; }
      const key = [p.id || p.k || (p.foe ? 'foe' : 'link'), p.ink ? 'ink' : 'press'].join(' '), q = by.get(key); if (!q) { const n = { p: Object.assign({}, p), all: [p], who: 1 }; by.set(key, n); add.push(n); continue; } q.all.push(p); for (const k of ['ink', 'press']) if (p[k]) q.p[k] += p[k]; delete q.p.r; delete q.p.c; delete q.p.line; }
    let ink = 0, press = 0; const list = lines.concat(add, times); list.forEach((q) => { ink += q.p.ink || 0; press = (press + (q.p.press || 0)) * (q.p.xpress || 1); q.ink = Math.round(ink); q.press = Math.round(press * 100) / 100; }); if (list.length) Object.assign(last(list), { ink: go.ink, press: go.press }); return list;
  }
  /* The strokes of a line: what the X's become on the page (page: [[a, b]]; two of them if it runs over the edge and in again on the other side), and which way it cuts. Four in a square and the four corners are a cross: two strokes. Any other shape: from one end of it to the other */
  function strokesOf(F, l) { const S = strokes1(F, l); if (turned()) S.forEach((s) => { if (s.dir === 'h') s.page = s.page.map(([a, b]) => [b, a]); }); return S; }
  function strokes1(F, l) {
    const at = (c) => Object.assign({ r: c.r, c: c.c }, cell(F, c.r, c.c)), q = l.cells.map(at), n = l.len || q.length, way = (a, b) => { const x = Math.abs(b.x - a.x), y = Math.abs(b.y - a.y); return y < x * 0.4 ? 'h' : x < y * 0.4 ? 'v' : (b.x - a.x) * (b.y - a.y) > 0 ? 'd' : 'a'; };
    if (l.dir === 'square' || l.dir === 'corners') return [[q[0], q[2]], [q[1], q[3]]].map(([a, b], i) => ({ dir: i ? 'a' : 'd', page: [[a, b]], n }));
    if (!FAR[l.dir]) { let best = [q[0], last(q)], far = 0; for (const a of q) for (const b of q) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > far + 1 && (a.y < b.y - 1 || (Math.abs(a.y - b.y) < 1 && a.x < b.x))) { far = d; best = [a, b]; } } return [{ dir: way(...best), page: [best], n }]; }
    const page = [], [sx, sy] = SIGN[l.dir]; let from = q[0]; for (let i = 1; i <= q.length; i++) if (i === q.length || (q[i].x - q[i - 1].x) * sx < -1 || (q[i].y - q[i - 1].y) * sy < -1) { page.push([from, q[i - 1]]); from = q[i]; } return [{ dir: l.dir, page, n }];
  }
  /* When what happens. All of it in seconds of the film. Every stroke that lands is a blow, and every blow after the first brings a colour: so they stand a quarter of a second apart, as long as there are not too many of them. The links of a chain take
     0.6 s and a little from blow to blow, and every one is a bit faster than the one before. loud: this is more than one small blow */
  function timing(L, at, hold, loud) {
    if (L.flick) { L.at = L.fear = L.join = L.dark = L.leave = 0; L.strokes[0].u = L.first = L.last = 0.02; L.free = L.burst = L.fly = 0.08; L.gives = 0.1; L.away = 0.28; L.end = 0.4; return; }
    const i = Math.max(L.i, L.k), k = i ? 0.6 * Math.pow(0.88, i - 1) : 1, T = L.tier, b = L.beats, n = (f) => Math.max(1, b.filter(f).length), step = clamp(0.4 / n((q) => q.x), 0.02, 0.07), press = clamp(0.3 / n((q) => !q.x && !q.who), 0.03, 0.08), moment = clamp(0.9 / n((q) => q.who), 0.09, 0.18), from = at + (i ? 0.01 : 0.05), most = i ? 0.3 * k : 0.95;
    let u = 0; b.forEach((q, j) => { if (q.who && j && !b[j - 1].who) u += 0.05; q.u = u; u += q.x ? step : q.who ? moment * (q.who > 1 ? 1.2 : 1) : press; }); const fit = Math.min(k, most / Math.max(u, 0.01)); b.forEach((q) => { q.u = from + q.u * fit; }); u = from + u * fit; L.at = at; L.fear = T > 1 && b.length ? (b.find((q) => !q.x) || b[0]).u : u;
    L.join = u + (0.04 + 0.014 * T) * k; L.dark = L.join + 0.11 * k; L.leave = L.dark + (i ? (0.05 + 0.012 * T) * k : BREATH[T]); L.first = L.leave + COMES; const m = L.strokes.length, gap = i ? Math.min(0.26 * Math.pow(0.9, i - 1), 0.5 / m) : clamp(0.78 / Math.max(1, m - 1), 0.1, 0.26); L.strokes.forEach((s, j) => { s.u = L.first + j * gap; }); L.last = last(L.strokes).u; L.free = L.last + FREEZE[T]; L.burst = L.fly = L.away = 1e9; L.again = loud === 1 ? L.last + 0.27 : 0;
    /* what comes back is written one after the other over the picture that hangs there, and then it is counted. If somebody shakes a tree for it, that takes its time */
    if (L.more) { const back = L.rest.filter((e) => e.t !== 'say' && e.t !== 'lit'), gone = back.length ? Math.min(0.045, 0.2 / back.length) : 0; L.gives = L.free + 0.05; L.back = gone; L.next = L.free + 0.1 + gone * back.length + 0.05 + (back.some((e) => e.t === 'feat') && !calm() ? 0.4 : 0); L.end = L.next; return; }
    /* the cut does not stop, it lies down as an eight (Infinity Sign, src/gfx/feats.js): one more blow for every time round */
    let change = L.again || L.last; if (L.laps > 0) { L.lap = clamp(0.38 - 0.05 * L.laps, 0.13, 0.3); L.round = L.free + 0.16; change = L.round + L.lap * L.laps; }
    /* and then the world comes back, and the number goes to their health. Whoever is finished stays where they are: the next film takes that picture off the wall */
    if (hold) { L.gives = L.laps > 0 ? L.free + 0.1 : change + 0.13; L.end = change + 0.36; return; }
    L.burst = L.fly = loud ? change + 0.3 + 0.03 * T : L.free; L.away = L.burst + (loud ? 0.2 : 0.27 + 0.03 * T); L.gives = L.laps > 0 ? L.free + 0.1 : L.away + FLY; L.end = L.away + FLY + 0.07;
  }
  /* where on the glass a line of the page cuts: the way it lay on the page, through the face, as far from its middle as it was from the middle of the page. cam: seen from close by */
  function place(L, s, f, cam) {
    const v = V(), a = lean(s.dir, cam), x = Math.cos(a), y = Math.sin(a), m = [0, 1].map((i) => s.page.reduce((t, p) => t + (p[0][i ? 'y' : 'x'] + p[1][i ? 'y' : 'x']) / 2 / s.page.length, 0)), u = [(m[0] - v.x0 - v.grid / 2) / (v.grid / 2), (m[1] - v.y0 - v.grid / 2) / (v.grid / 2)], k = cam ? cam.z : 1, off = (u[0] * f.w * 0.42 * -y + (cam && s.dir === 'h' ? u[1] * 0.24 + 0.28 : u[1] * 0.34 + 0.15) * f.h * x) * k, X = cam ? cam.x : f.x, Y = cam ? cam.y : f.y, cx = X - y * off, cy = Y + x * off;
    let w = FAT[clamp(s.n, 0, 7)] * (1 + 0.05 * L.tier + 0.07 * Math.min(L.i, 4)) * (v.side ? clamp(f.h / 178 / K(), 0.78, 1.3) * K() * (v.short ? 1.3 : 1.15) : clamp(f.h / 178, 0.78, 1.3) * Math.min(1.5, v.W / 390)); if (cam) w = v.side ? Math.min(w * 1.4, v.H * (0.2 + 0.018 * s.n)) : Math.min(w, v.W * (0.23 + 0.018 * s.n)); w *= clamp(1.24 - 0.1 * L.strokes.length, 0.5, 1);
    /* it comes from beyond the edge of the glass and ends in a point that can be seen */
    const reach = (sx, sy, x0, y0, x1, y1) => Math.min(sx > 0 ? (x1 - cx) / sx : sx < 0 ? (x0 - cx) / sx : 1e9, sy > 0 ? (y1 - cy) / sy : sy < 0 ? (y0 - cy) / sy : 1e9), back = reach(-x, -y, -30, -34, v.W + 30, v.H) + 12 + w * 0.3, ahead = cam ? reach(x, y, 10, 0, v.W - 10, v.H - 60) : reach(x, y, 34, 0, v.W - 34, Math.min(v.H - 12, v.foot + ((s.dir === 'v' ? 60 : 20) + L.tier * 6) * K()));
    return { a, x, y, cx, cy, w, back: Math.max(60, back), ahead: Math.max(60, ahead), dir: s.dir, n: s.n, u: s.u, seed: 1 + ((L.i * 3 + s.i) % 5), i: s.i };
  }
  /* rest: their face as it was, struck: where the blow finds it (they lean away as they always do). From close by only the last one of all: before that the page is needed */
  function aim(L, rest, struck) {
    const v = V(), [hx, , hw] = v.side ? v.hero : [0, 0, v.W]; L.struck = struck; struck = Object.assign({}, struck, { x: clamp(struck.x, hx + hw * 0.2, hx + hw * 0.8), y: clamp(struck.y, v.top + 20, v.foot - 10) }); const f = { x: lerp(rest.x, struck.x, 0.5), y: lerp(rest.y, struck.y, 0.5), w: rest.w, h: rest.h }, full = !calm() && !L.more && !L.flick && (L.tier >= 5 || Math.max(...L.strokes.map((s) => s.n)) >= 5 || (L.i > 1 && L.tier > 2)), z = full ? Math.min(v.W * 0.78 / f.w, v.H * (v.side ? 0.7 : 0.5) / f.h) : 1 + 0.03 * L.tier + 0.03 * Math.min(4, L.i);
    /* across, the side of their window has to be off the glass: an arm that comes in from there would end in the middle of the picture */
    L.f = f; L.cam = full ? { full, z, fx: struck.x, fy: struck.y, x: v.side ? clamp((struck.x - hx) * z, v.W * 0.41, v.W / 2) : v.W / 2, y: v.side ? clamp(v.H * 0.9 - (v.desk - struck.y) * z, v.H * 0.42, v.H * 0.52) : clamp(v.H * 0.8 - (v.desk - struck.y) * z, v.H * 0.41, v.H * 0.54) } : { z, fx: f.x, fy: f.y, x: f.x, y: f.y }; L.cuts = L.strokes.map((s) => { const c = place(L, s, f, null); c.near = full ? place(L, s, f, L.cam) : c; return c; }); return L;
  }

  // ---------------------------------------------------------------- whoever is hit
  /* x, y: pushed, t: turned, s: flat. In a held picture they stand the way that blow has thrown them, in every one a little differently. When the world is back the head flies, and comes back, a little too far, and is still */
  const REST = { x: 0, y: 0, t: 0, s: 0, a: 0 }, strong = (L) => 0.62 + 0.13 * L.tier + 0.1 * Math.min(4, L.i);
  function stance(b) { const L = b.L, c = cutOf(b), k = strong(L), p = (13 + 8 * (b.n % 3)) * k * K(), odd = b.n % 2; return { x: c.x * p, y: c.y * p * 0.7, t: (odd ? -0.7 : 1) * 0.05 * k * (c.dir === 'v' ? 0.25 : Math.sign(c.x) || 1), s: (0.15 + 0.012 * L.tier) * (odd ? 0.5 : 1), a: c.a, f: L.f }; }
  function thrown(F, L, u) {
    if (!L || !L.cuts || calm() || u < L.fly) return REST; const c = last(L.cuts), k = strong(L), v = u - L.fly, out = 1 - ease(L.end - 0.2, L.end, u), e = Math.exp(-v * 7.5) * out, p = (v < 0.05 ? lerp(12, 42, outCubic(v / 0.05)) : 42 * Math.exp(-(v - 0.05) * 7.5) * Math.cos((v - 0.05) * 14)) * k * out * K(), t = Math.sin(Math.min(v, 0.05) / 0.05 * PI / 2) * e * Math.cos(v * 17) * 0.085 * k;
    return { x: c.x * p, y: c.y * p * 0.7, t: t * (c.dir === 'v' ? 0.25 : Math.sign(c.x) || 1), s: (0.15 + 0.012 * L.tier) * Math.exp(-v * 20) - 0.055 * k * e * Math.sin(v * 17), a: c.a, f: L.f };
  }
  /* into their place: everything that is drawn after this sits on them */
  function pose(g, m, cam) {
    const base = V().desk + 30 * K(), f = m.f || { x: 0, y: 0 }; if (cam && !calm()) { g.translate(cam.x, cam.y); g.scale(cam.z, cam.z); g.translate(-cam.fx, -cam.fy); } if (!cam || !cam.full) g.translate(m.x, m.y); if (m.t) { g.translate(f.x, base); g.rotate(m.t); g.translate(-f.x, -base); }
    if (Math.abs(m.s) > 0.001) { if (Math.abs(Math.sin(m.a)) > 0.95) { g.translate(f.x, base); g.scale(1 + m.s * 0.7, 1 - m.s * 1.2); g.translate(-f.x, -base); } else { g.translate(f.x, f.y); g.rotate(m.a); g.scale(1 - m.s, 1 + m.s * 0.5); g.rotate(-m.a); g.translate(-f.x, -f.y); } }
  }
  /* What sticks to them: one splat for every blow, round the face and never across it. They come with the head, and shut one after the other when the film is over. No more than five at once */
  const ROUND = [[0.92, 0.42], [-0.95, -0.32], [0.72, -0.78], [-0.82, 0.62], [0.12, -1.02]];
  function wet(g, F, u, end = F.hold ? 1e9 : last(F.links).end) {
    const l = F.blows.filter((b) => b.L.f && u >= b.u + 0.03), m = l.length; for (const b of l) {
      if (b.n < last(l).n - 4) continue; const f = b.L.f, [x, y] = ROUND[b.n % 5], s = u - b.u - 0.03, shut = clamp((u - end + 0.2 - (b.n % 5) * 0.03) / 0.1), r = f.h * (0.15 + 0.016 * b.L.tier + 0.012 * Math.min(4, b.n)) * (calm() ? 1 : outBack(clamp(s / 0.09))) * (1 - inCubic(shut)); Epic.splat(g, f.x + x * f.w * 0.72, clamp(f.y + y * f.h * 0.62, V().top + r * 0.9, V().foot - r * 0.5), r, b.n * 3 + b.L.tier, { run: calm() ? 1 : outCubic(clamp((s - 0.05) / 0.7)) });
    } return m;
  }
  /* how far their clock is behind ours: it stands while a picture hangs there, and has caught up half a second after that */
  const lag = (F, u) => { const a = F.links[0].dark, b = Math.max(a, last(F.links).fly); return u <= a ? 0 : (Math.min(u, b) - a) * (1 - ease(b, b + 0.5, u)); };
  /* what their face does. It is theirs again as soon as the film is over */
  const dreads = (F, L, u) => { const c = F.cast; if (!c) return; const q = L.strokes[0].page[0][1], v = V(); feels(c, L.tier > 1 ? 'dread' : 'rattled', Math.max(0, u - L.fear), 0, { look: { x: (q.x - v.cx) / v.s, y: (q.y - v.desk) / v.s } }); };
  /* (a little colour comes into the room when they are nearly finished, and not before: Epic.colour) */
  const aches = (F, L, e, hurt) => { const c = F.cast, h = last(L.hits), foe = ((F.stage.run || {}).duel || {}).foe; if (!c) return; if (h && foe && !c.boss && h.hp > 0) c.s.flood = Math.max(c.s.flood, Epic.colour(1 - h.hp / foe.hpMax)); feels(c, 'hurt', e, hurt); };

  // ---------------------------------------------------------------- on the page
  /* the page as it lies there. Across their hand lies on the desk in front of them, and never on the paper, and past the paper one sees what is behind it (round). hand: whether it is there; "alone": it is, and nobody behind it yet */
  function page(g, F, t, hand, round, shut) {
    const v = V(); if (hand && v.side) { g.save(); g.beginPath(); g.rect(...v.lip); g.clip(); part(g, F, hand === 'alone' ? 'tips' : 'hand', t); g.restore(); } if (B().draw) soft(() => B().draw(g, t, owe)); owe = 0; Stage.screen(g); if (round && v.side) around(g, round, shut); if (B().over) soft(() => B().over(g, t)); Stage.screen(g);
    if (hand && !v.side) part(g, F, hand === 'alone' ? 'tips' : 'hand', t);
  }
  /* The X's lie down and are one stroke. It fills up with ink until it can hardly hold it, trembles, and is gone */
  function lines(g, F, L, u) {
    if (L.flick || u < L.join || u >= L.leave + 0.07) return; const gone = clamp((u - L.leave) / 0.06), z0 = L.cells.length ? L.cells[0].size : 60, j = clamp((u - L.join) / 0.05), still = calm();
    if (j < 1 && !still) for (const c of L.cells) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.scale(1 + j * 0.5, 1 - j * 0.86); g.rotate(-c.a); if (L.i) Epic.cross(g, 0, 0, z0, c.r * 3 + c.c); else token(g, 'X', z0, BT.Look.v(c.id)); g.restore(); }
    const o = still ? 1 : outBack(clamp((u - L.join) / 0.07)), k = ease(L.dark, L.leave, u), trem = still ? 0 : k * k * 2.4;
    for (const s of L.paths) for (const [a, b] of s.page) { const l = Math.hypot(b.x - a.x, b.y - a.y), [x, y] = l ? [b.x - a.x, b.y - a.y] : SIGN[s.dir], z = a.size; Epic.brush(g, { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, a: Math.atan2(y, x), back: l / 2 + z * 0.5, ahead: l / 2 + z * 0.5, w: z * (0.34 + 0.03 * s.n), seed: 1 + s.n % 5 }, { sy: o * (1 + 0.34 * k), sx: 1 + 0.03 * k, dx: Math.sin(u * 97) * trem, dy: Math.cos(u * 83) * trem, from: gone && (still ? 1 : 0.2 + 0.8 * gone), dry: 0.35, blunt: true }); }
  }
  const tail = (s) => (/,/.test(s) ? 1 : 0);      // a comma hangs lower than the figures, and across the edge of the glass is close
  const worthOf = (L) => { const v = V(), s = whole(L.go.damage), z = 100 + 6 * L.tier; return [s, v.short ? Math.min(z * v.z, Math.max(room1(v, 0.86) / wide(s, 1), Math.min((L.i ? 30 : 74) * v.z, v.W * 0.46 / wide(s, 1)))) : v.side ? Math.min(z * 1.5 * v.z, (v.W - 50) / wide(s, 1), (v.strip - v.safe.bottom) * (tail(s) ? 0.98 : 1.1)) : Math.min(z * v.z, (v.W - 50) / wide(s, 1), (v.strip - v.safe.bottom) * 0.72)]; };
  /* on a phone that lies across the number is born between the two boxes, one above the other, and stays there, in the dark column beside the page. One that is too long for that goes on over the page, but not in a chain: there the number of the blow before stands on the page */
  const room1 = (v, k = 1) => (v.W - v.pr - v.safe.right) * k, column = (v, w) => { const l = v.flip ? v.safe.left + 6 : v.pr + 4, r = v.flip ? v.pl - 4 : v.W - v.safe.right - 6, m = (l + r) / 2; return { x: v.flip ? Math.max(m, l + w / 2) : Math.min(m, r - w / 2), y: v.H * 0.46 }; };
  /* The boxes have crashed (the panel does that), and what comes out of it is one number, in your ink. Then it is alone in the dark where the panel was, holds its breath with the line, and leaves with it */
  function product(g, F, L, u) {
    const v = V(), born = L.join + 0.05; if (L.flick || u < born || u >= L.leave) return;
    const [s, z] = worthOf(L), low = v.strip - v.safe.bottom, grow = 1 + (0.03 + 0.012 * L.tier) * clamp((u - L.dark) / (L.leave - L.dark)), from = (!L.i && H().spot && soft(() => H().spot('sum'))) || (v.short ? column(v, 0) : { x: v.W / 2, y: v.stripY + low / 2 }), k = calm() ? 1 : clamp((u - born) / 0.08), e = outCubic(k), to = v.short ? column(v, wide(s, z) * grow) : { x: v.W / 2, y: v.stripY + low / 2 - (v.side ? tail(s) * z * 0.08 : 0) };
    const kx = lerp(Math.min(1.7, (v.short ? v.W * 0.5 : v.W - 16) / wide(s, z)), 1, e) * grow, half = Math.min(v.W / 2, wide(s, z) * kx / 2 + 6), x = lerp(from.x, to.x, e);      // it is born wide, and the boxes lie close to the edge of the glass: a long one keeps away from that from the first moment
    Epic.number(g, s, clamp(x, half, v.W - half), lerp(from.y, to.y, e), z, { kx, ky: lerp(0.3, 1, outBack(k)) * grow });
  }
  /* A link of a chain is counted in the dark where the panel was: INK in your ink, PRESS in paper, and whoever adds something has his moment there, the same ones as in the panel (score) */
  function counts(g, F, L, u) {
    if (!L.i || u < L.at || u >= L.join + 0.05) return; const v = V(), done = L.beats.filter((q) => u >= q.u), now = last(done) || { ink: 0, press: 0 }, low = v.strip - v.safe.bottom, z = v.short ? 46 * v.z : Math.min(low * 0.58, 92 * (v.z || 1)), ink = whole(now.ink), press = String(now.press), crash = calm() ? 0 : ease(L.join, L.join + 0.05, u), mid = v.short ? column(v, 0) : { x: v.W / 2, y: v.stripY + low / 2 };
    const pop = (what) => { const q = last(done.filter((d) => (what === 'ink' ? d.p.ink : d.p.press || d.p.xpress))); return q && !calm() ? 1 + 0.42 * Math.exp(-(u - q.u) * 17) * clamp((u - q.u) / 0.016) : 1; }, wi = wide(ink, z), wp = wide(press, z), gap = z * 0.62, all = Math.min(1, (v.short ? room1(v) : v.W - 24) / Math.max(1, v.short ? Math.max(wi, wp) : wi + wp + gap * 2));
    const X = v.short ? [0, 0, 0] : [-(wp + gap * 2) / 2, (wi - wp) / 2, (wi + gap * 2) / 2], Y = v.short ? [-z * 1.05, 0, z * 1.05] : [0, 0, 0], at = (i) => [mid.x + X[i] * all * (1 - crash * 0.8), mid.y + Y[i] * all * (1 - crash * 0.8)];
    Epic.number(g, ink, ...at(0), z * all * pop('ink')); word(g, '×', ...at(1), z * 0.6 * all, C.cream, { fat: 0 }); word(g, press, ...at(2), z * all * pop('press'), C.cream, { fat: 0 });
    const who = last(done); if (who && who.who && BT.Icons) { const s = u - who.u, i = who.p.ink ? 0 : 2, [x, y] = at(i), up = calm() ? 1 : outBack(clamp(s / 0.07)), q = who.p; g.save(); g.translate(x, y - z * all * 0.62); g.scale(up, up); if (q.id && BT.Icons.has(q.id)) soft(() => BT.Icons.draw(g, q.id, -z * 0.34, 0, z * 0.62)); word(g, q.xpress ? '×' + q.xpress : '+' + (q.ink || q.press || ''), z * (q.id ? 0.3 : 0), 0, z * 0.42, C.cream, { fat: 0.12 }); g.restore(); }
  }
  /* What comes back, and what lights up: blue, with a rim of paper, over the picture that hangs there. First written, one after the other, and every one hops when it is counted */
  function stamps(g, F, L, u) {
    if (!L.i || u >= L.join) return; const P = F.links[L.i - 1], seen1 = new Set(); for (const l of L.go.lines) for (const c of l.cells) {
      const key = c.r + ',' + c.c; if (seen1.has(key)) continue; seen1.add(key); const q = cell(F, c.r, c.c), beat = L.beats.find((b) => b.p.r === c.r && b.p.c === c.c), on = P.wrote[key] !== undefined ? P.wrote[key] : beat ? beat.u : L.at, s = u - on; if (s < 0) continue;
      const hop = beat && u >= beat.u && !calm() ? 0.2 * Math.exp(-(u - beat.u) * 15) : 0, k = calm() ? 1 : lerp(1.5, 1, outCubic(clamp(s / 0.07))); Epic.cross(g, q.x, q.y - hop * q.size * 0.3, q.size * 0.9 * (k + hop), c.r * 3 + c.c, calm() ? 1 : clamp(s / 0.06));
    }
  }

  // ---------------------------------------------------------------- what they have got so far
  /* The number stands on the page, where the next ones are not being counted, and is as large as there is room. It lands with the head, not with the stroke. When the next one comes it is struck out, and goes up into the corner */
  const sheetAt = () => { const S = B().state, v = V(); return S && S.right > S.left ? { x: S.left, y: S.top, w: S.right - S.left, h: Math.min(S.bottom, v.side ? v.H : v.stripY) - S.top } : v.side ? { x: v.pl, y: v.pt, w: v.pr - v.pl, h: v.pb - v.pt } : { x: 8, y: v.desk, w: v.W - 16, h: v.stripY - v.desk }; };
  function seat(F, b) {
    const v = V(), P = sheetAt(), L = b.L, s = whole(b.sum), n = F.links[L.i + 1]; if (L.cam && L.cam.full) { const z = Math.min(BIG() * 0.34, v.H * 0.3, v.W * 0.86 / wide(s, 1)); return { x: v.W / 2, y: v.H - v.safe.bottom - z * 0.72, z, s }; }
    const z = Math.min(P.h * 0.36, P.w * 0.92 / wide(s, 1), P.w * 0.34 * ([0.8, 0.84, 0.9, 0.96, 1, 1.06][L.tier] + 0.03 * Math.min(4, b.n)));
    /* the rows that will be lit: it keeps off them as far as it can */
    const busy = n ? [].concat(...n.go.lines.map((l) => l.cells.map((c) => cell(F, c.r, c.c)))) : [], at = [0.63, 0.5, 0.8, 0.24].map((k) => { const y = P.y + P.h * k; return [y, busy.reduce((m, c) => m + Math.max(0, 1 - Math.abs(c.y - y) / (c.size * 0.5 + z * 0.4)), 0)]; }), low = Math.min(...at.map((q) => q[1])); return { x: P.x + P.w / 2, y: at.find((q) => q[1] <= low + 0.25)[0], z, s };
  }
  const corner = (P, i, s, z) => ({ x: P.x + Math.max(wide(s, z) / 2, z * 0.9) + z * 0.7, y: P.y + z * (0.75 + 1.06 * i) });
  function tally(g, F, u) {
    const P = sheetAt(), N = F.numbers, v = V(), still = calm(), L = last(F.links), small = clamp(P.h * 0.085, 20, 40 * (v.z || 1)); let i = -1; while (i + 1 < N.length && u >= N[i + 1].b.u) i++; if (i < 0 || u >= L.away + FLY) return;
    if (u < L.burst) for (let j = Math.max(0, i - 4); j < i; j++) { const q = N[j], s = u - N[j + 1].b.u, a = seat(F, q.b), row = j - Math.max(0, i - 4), to = corner(P, row, a.s, small), e = still ? 1 : ease(0.04, 0.17, s), z = lerp(a.z, small, e); Epic.slip(g, a.s, lerp(a.x, to.x, e), lerp(a.y, to.y, e) - Math.sin(e * PI) * 20 * K(), z, j + 2, still ? 1 : clamp(0.3 + s / 0.05)); }
    const q = N[i]; if (u < q.slam) return; const a = seat(F, q.b), s = u - q.slam, hit = last(F.blows.filter((b) => b.again && u >= b.u)), k = (still ? 1 : lerp(1.75, 1, outCubic(clamp(s / 0.07)))) * (1 + (hit && !still ? 0.14 * Math.exp(-(u - hit.u) * 16) : 0)), off = still ? (u >= L.away ? 1 : 0) : ease(0, 1, (u - L.away) / FLY);
    /* (and at the end it goes to their health, and that is when it falls) */
    if (off > 0) { const h = (H().spot && soft(() => H().spot('hp'))) || { x: v.cx, y: v.top / 2 }; if (still) return; Epic.number(g, a.s, lerp(a.x, h.x, off), lerp(a.y, h.y, off * off), lerp(a.z, 18, off), { rot: -0.03 - 0.3 * off }); return; }
    Epic.number(g, a.s, a.x, a.y, a.z, { rot: -0.03, kx: k, ky: k, pop: still ? null : (j, n) => outBack(clamp((s - j * 0.016) / 0.05)) });
  }
  /* it dies quickly, and goes the way of the stroke. The whole glass goes, whatever is on it */
  function shake(L, u) { if (!L.cuts || calm()) return; const v = u - L.fly; if (v < 0 || v > 0.5) return; const e = (5 + 2.6 * L.tier + 2 * Math.min(4, L.i)) * J() * Math.exp(-v * 13), c = last(L.cuts), o = Math.cos(v * 95); jolt(c.x * e * o + Math.sin(v * 71) * e * 0.25, c.y * e * o + Math.cos(v * 83) * e * 0.25); }
  /* (the glass itself is moved, not what is painted on it: painting it a second time would be the most expensive thing in the most important moment) */
  let push = null, at = ''; const jolt = (x, y) => { push = [x, y]; };
  function glass() { const d = window.devicePixelRatio || 1, [x, y] = (push || [0, 0]).map((n) => Math.round(n * d) / d), to = x || y ? `translate(${x}px, ${y}px)` : ''; push = null; if (to !== at) Stage.canvas.style.transform = at = to; }
  // ---------------------------------------------------------------- the pictures that hang there
  /* From the moment the light goes out until the world comes back nothing on the glass is alive but your ink. What hangs there is one picture, painted once for every blow (Epic): ink on paper while it holds its breath. CONTACT: the page is turned over, and the whole glass, the
     bar with their name and all, is cut in two along the stroke. Then one more flat colour over everything for every blow. A small one by itself stays ink on paper, and bursts */
  const cutOf = (b) => { const l = b.L.cuts, c = l[Math.min(b.i, l.length - 1)]; return c.near || c; }, blowAt = (F, u) => { let b = null; for (const q of F.blows) if (u >= q.u) b = q; return b; }, skin = (F) => { const D = (F.stage.run || {}).duel, c = F.cast; return { pal: F.pal, boss: c && c.boss && D ? D.foe.subject : null, kid: c && !c.boss && D ? D.foe.subject : null, turned: health() }; },
    /* (what is left of their health is red with a light name on it, and so would be all ink. In these pictures it is the other way round: paper with a dark name) */
    health = () => { const q = H().spot && soft(() => H().spot('hp')); if (!q || !(q.w > 7)) return null; const x = q.x - q.w / 2, y = q.y - q.h / 2, b = q.h * 0.16; return [[x, y], [x + q.w + b, y], [x + q.w - b, y + q.h], [x, y + q.h]]; };
  const probe = canvas(8, 8).getContext('2d'), air = canvas(1, 1).getContext('2d');
  /* the living picture, for a sheet: first the room and them, then what lies in front of them. cam: from close by, and then there is no page, only the edge of the desk */
  function them(g, F, m, t, cam) {
    const full = cam && cam.full, all = () => { g.save(); if (full) { g.translate(cam.x, cam.y); g.scale(cam.z, cam.z); g.translate(-cam.fx, -cam.fy); } else frame(g); part(g, F, 'room', t); g.restore(); g.save(); if (!full) frame(g); pose(g, m, cam); part(g, F, 'who', t); if (full) part(g, F, 'near', t); g.restore(); }; if (full) all(); else behind(g, all);
  }
  /* the page as it is meant in a picture: without the dark that comes in from its corners while something is lit, turned over that would be a burst of white. And without the strip of light under a line: the edge of one that is just closing would be an empty outline, and look like a knife, and so would the slit the stroke has left there */
  const even = (f) => { const L = BT.Light, k = L ? L.page : 0, S = B().state, l = S && S.lines, c = S && S.slits; if (k) L.page = 0; if (l) { S.lines = new Map(); S.slits = []; } try { f(); } finally { if (k) L.page = k; if (l) { S.lines = l; S.slits = c; } } };
  function front(g, F, m, t, cam, hand = true, round = null) { const v = V(); if (cam && cam.full) { const edge = cam.y + (v.desk - cam.fy) * cam.z - 30 * K(); slab(g, edge); over(g, edge, (q) => { q.save(); pose(q, m, cam); part(q, F, 'tips', t); q.restore(); }); } else { even(() => page(g, F, t, hand, round)); if (!v.side) { g.fillStyle = C.ink; g.beginPath(); Epic.brink().forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(v.W + 3, v.H + 3); g.lineTo(-3, v.H + 3); g.closePath(); g.fill(); } } top(g, F, t, true); }
  /* Everything a blow needs is made while the one before it still hangs there, a bit in every frame: where their face will be, them, the page, the colour. So none of these frames has much to do, and the one of contact has nothing to do at all */
  const LEAD = [0.085, 0.068, 0.045, 0.022], STEPS = [
    (F, b, t) => { const L = b.L, v = V(); if (!L.cuts) { aches(F, L, 0.24 + 0.1 * (b.n % 4), 1); probe.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); probing = true; fresh = false; part(probe, F, 'who', t); probing = false; aim(L, F.rest, faceOf(fresh ? seen : null)); fresh = false; } choose(F, b); },
    (F, b, t) => { aches(F, b.L, 0.24 + 0.1 * (b.n % 4), 1); them(Epic.take(), F, stance(b), t, b.L.cam); },
    (F, b, t) => { front(Epic.sheet('tone'), F, stance(b), t, b.L.cam); Epic.drain(Object.assign({ close: b.L.cam.full }, skin(F))); },
    (F, b, t) => { Epic.hang(b.id, b.tint, b.tint === 'neg' && !V().side ? (q) => part(q, F, 'hand', t) : null); F.on[b.id] = b; }];
  /* which colour it brings. No more than four of them in a second, whoever is in a hurry: then two blows share one */
  function choose(F, b) {
    if (b.pic) return; const P = F.newest; if (P && (!F.loud || b.u - P.u < COLOUR * 0.97 * Math.max(1, F.v * (Go.speed || 1)))) { b.pic = P; return; }
    b.pic = F.newest = b; b.old = P; b.id = ++F.pics % 2 ? 'b' : 'a'; if (!F.loud) b.tint = 'bone'; else if (!P) b.tint = b.L.cam.full ? 'bone' : 'neg'; else { const n = F.pics - 2; b.tint = F.dyes[n < 3 ? n : 1 + (n + 1) % 2]; }
  }
  function ready(F, u, t) {
    for (const b of F.blows) { const due = u >= b.u, next = F.blows[b.n + 1]; if (b.work > 3 || (b.pic && b.pic !== b)) continue; if (due && next && u >= next.u) { if (!b.work) { STEPS[0](F, b, t); b.work = 1; } continue; } while (b.work < 4 && (!b.pic || b.pic === b) && (due || u >= b.u - LEAD[b.work])) { STEPS[b.work](F, b, t + b.n * 0.07); b.work++; if (!due) break; } if (!due) break; }
    const b = blowAt(F, u), p = b && b.pic; if (p && F.on[p.id] !== p && p.n <= b.n) { for (let i = 1; i < 4; i++) STEPS[i](F, p, t); p.work = 4; }      // (a graphics chip has forgotten it, or the phone has been turned: once more)
  }
  /* the strokes that are just passing: in three frames across the glass, there they stand, and the end of them runs after its beginning */
  function strikes(g, F, u) {
    if (!calm()) for (const b of F.blows) if (b.L.cuts && u >= b.u && u < b.u + 0.8) { const c = cutOf(b), full = b.L.cam.full, k = K() * (full ? 1.3 : 1), n = Math.round((7 + 2 * b.L.tier) * (b.lap || b.again ? 0.7 : 1)); if (!b.again && !b.lap) Epic.drops(g, c.cx + c.x * c.ahead * 0.7, c.cy + c.y * c.ahead * 0.7, u - b.u, n, b.n + 1, { a: c.a, wide: 1.5, v: 820, r: 9 + b.L.tier, k }); Epic.drops(g, c.cx, c.cy, u - b.u, n, b.n + 9, { v: 700, r: 8 + b.L.tier, k }); }
    for (const b of F.blows) {
      if (b.again || b.lap || !b.L.cuts) continue; const s = u - b.u, stay = b.n ? 0.09 : FREEZE[b.L.tier] + 0.02, c = cutOf(b), fat = calm() ? 1 : 1 + 0.2 * Math.exp(-Math.max(0, s) * 38); if (s < -COMES || s > stay + 0.11) continue; if (calm()) { if (s >= 0 && s < stay) Epic.brush(g, c); continue; }
      if (s < 0) Epic.brush(g, c, { to: 0.16 + 0.84 * clamp((s + COMES) / COMES), sy: 0.72 }); else { const k = clamp((s - stay) / 0.1); Epic.brush(g, c, { from: k * k * 0.98, sy: fat * (1 - 0.3 * k) }); }
    }
  }
  const eight = (g, F, L, u) => { const v = V(); if (L.laps > 0 && L.f && u >= L.free && BT.Feats) BT.Feats.loop(g, calm() ? (u > L.round ? 0.98 : 0) : Math.min(L.laps, (u - L.round) / L.lap), v.side ? { x: v.cx, y: clamp(L.f.y, v.top + BIG() * 0.24, v.foot - BIG() * 0.16), w: Math.min(BIG(), v.hero[2]) * 0.92 } : { x: v.W / 2, y: clamp(L.f.y, v.top + v.W * 0.24, v.desk - v.W * 0.16), w: v.W * 0.92 }, F.hold ? 1 : 1 - ease(L.end - 0.2, L.end - 0.04, u)); };
  /* the first of them, while it holds its breath. It is made while the X's lie down, one step in every frame */
  const HUSH = [(F, t) => them(Epic.take(), F, REST, t), (F, t) => front(Epic.sheet('tone'), F, REST, t), (F) => Epic.drain(skin(F)), (F) => { Epic.hang('a', 'bone'); F.on.a = 'hush'; }];
  function hush(F, u, t) { const L = F.links[0], now = u >= L.dark; if (L.flick || F.on.a || u < L.join + 0.03) return; if (now) dreads(F, L, u); do { HUSH[F.hushed++](F, t); } while (now && F.hushed < HUSH.length); }
  function held(g, F, L, u, t) {
    const first = F.blows[0], still = calm(), tt = t - lag(F, u); if (u < first.u) hush(F, u, tt);
    if (B().draw) soft(() => B().draw(air, t, owe)); owe = 0; ready(F, u, tt); const b = blowAt(F, u), p = b && b.pic;
    if (!p) Epic.show(g, 'a'); else {
      const v = u - b.u, s = u - p.u, fz = FREEZE[p.L.tier], c = cutOf(p), cut = !still && p === first && s < fz, e = still || cut ? 0 : b === first ? 0.8 * Math.exp(-(v - fz) * 21) : (b === p || b.again ? 1 : 0.7) * Math.exp(-v * 21);
      if (cut) { black(g); parted(g, c, (20 + 8 * p.L.tier) * K(), Math.min(c.w * 0.3, (8 + 3 * p.L.tier) * K()), V().H, (q) => Epic.show(q, p.id), 0.6); } else { const o = p.old, run = !still && o && s < WAVE && F.on[o.id] === o; if (run) Epic.flood(o.id, c.cx, c.cy, s / WAVE, p.n); Epic.show(g, p.id, e, p.n); if (!still && !p.L.cam.full) lands(g, F, p, u, e); if (run) Epic.show(g, o.id, e, p.n); }
      g.save(); if (e > 0.004) { const q = Epic.sway(e, p.n); g.translate(q.x, q.y); g.scale(q.z, q.z); } if (!cut) { g.save(); if (!p.L.cam.full) frame(g); pose(g, stance(p), p.L.cam); wet(g, F, u); g.restore(); } g.restore();
    }
    if (p && !still && b !== first && u - b.u < 0.1) needles(g, cutOf(b).cx, cutOf(b).cy, 24, (150 + 2600 * (u - b.u)) * K(), 3 + b.n, C.ink, 0.9);      // (lines that run away from the place: three or four frames of them)
    stamps(g, F, L, u); lines(g, F, L, u); counts(g, F, L, u); product(g, F, L, u); strikes(g, F, u); eight(g, F, last(F.links), u); tally(g, F, u); if (b && !calm() && b !== first) { const e = 5 * J() * Math.exp(-(u - b.u) * 16); if (e > 0.3) jolt(Math.sin(u * 91) * e, Math.cos(u * 77) * e); }
  }
  /* The number falls on the page, and the page jumps: more with every blow. Two swings, and it lies still */
  function lands(g, F, p, u, e) { const q = last(F.numbers.filter((n) => u >= n.slam)), s = q ? u - q.slam : 1; if (s < 0.26) { const n = Math.min(4, q.b.n), a = (0.03 + 0.005 * q.b.L.tier + 0.012 * n) * Math.exp(-s * 13); Epic.give(g, p.id, a * Math.cos(s * 48), (n % 2 ? -1 : 1) * a * 0.3 * Math.cos(s * 48 + 0.5), e, p.n); } }
  /* The world comes back out of the stroke, and the head flies */
  function world(g, F, L, u, t) {
    const tt = t - lag(F, u), m = thrown(F, L, u), s = u - L.fly, p = F.newest; aches(F, L, 0.15 + Math.max(0, s), clamp(1 - Math.max(0, s) * 1.9));
    behind(g, () => { black(g); g.save(); frame(g); part(g, F, 'room', tt); g.restore(); g.save(); frame(g); pose(g, m); part(g, F, 'who', tt); wet(g, F, u); g.restore(); }); page(g, F, tt, true); top(g, F, t, false);
    if (p && !calm() && s < OPENS && F.on[p.id] === p) { Epic.burst(p.id, L.cuts.map((c) => c.near), s / OPENS); Epic.show(g, p.id); } strikes(g, F, u); eight(g, F, L, u); tally(g, F, u); shake(L, u);
  }
  function paintGo(g, F, u, t) {
    let L = F.links[0]; for (const q of F.links) if (u >= q.at) L = q; if (!F.covers(u)) { if (!F.told) { lines(g, F, L, u); product(g, F, L, u); hush(F, u, t); } return; }
    painted = true; const E = last(F.links); if (u >= E.burst) { ready(F, u, t); world(g, F, E, u, t); } else held(g, F, L, u, t); if (F.wins) early(F, u, t);
  }
  /* the bar with their name and the panel, on top of what we have painted. head: only the bar */
  function top(g, F, t, head) { if (!H().draw) return; const v = V(); g.save(); if (head) { g.beginPath(); g.rect(-9, -9, v.W + 18, v.top + 11); g.clip(); } soft(() => H().draw(g, t, 0)); g.restore(); Stage.screen(g); }

  // ---------------------------------------------------------------- and all of it in its order
  const play = film('play', (F, events, stage) => {
    const links = F.links, before = [], hold = (F.hold = (F.wins = stage.then === 'win') || stage.then === 'phase'), foe = ((stage.run || {}).duel || {}).foe || {}, link = (go, flick) => { const L = { i: links.length, k: go.k || 0, said: go, go: Object.assign({}, go, { ink: go.ink || 0, press: go.press || 0, damage: go.damage || 0, parts: (go.parts || []).filter(Boolean), lines: (go.lines || []).filter((l) => l && l.cells && l.cells.length) }), flick, clear: null, hits: [], rest: [], wrote: {} }; links.push(L); return L; }; let L = null, sum = 0, at = 0;
    /* a hit that nobody has counted (a knickknack hits back): one flick of the brush, in full light, over in a third of a second */
    const lone = events.some((e) => e.t === 'go') ? [] : events.filter((e) => e.t === 'hit'); if (lone.length) L = link({ damage: lone.reduce((n, e) => n + (e.damage || 0), 0), parts: [], lines: [] }, true);
    for (const e of events) { if (e.t === 'go') L = link(e); else if (!L) before.push(e); else if (e.t === 'clear' && e.who !== 'O' && !L.clear) L.clear = e; else (e.t === 'hit' ? L.hits : L.rest).push(e); }
    if (!links.length) { F.settle(); return F.done; }
    before.forEach((e) => { F.at(at, () => F.tell(e)); at += e.t === 'mark' ? 0.12 : 0.08; }); if (!lone) lamp('go'); if (links[0].k) sum = sofar;      // a boss has got up again in the middle of a chain
    F.rest = faceOf(seen); F.covers = (u) => u >= (links[0].flick ? links[0].first : links[0].dark) && (!F.told || hold); F.paint = paintGo; F.blows = []; F.numbers = []; F.on = {}; F.pics = F.hushed = 0; F.pal = colours(stage); F.dyes = Epic.dyes(F.pal);
    /* the phone has been turned: the lines are somewhere else on the glass now, and so is the face. What time it is stays as it was */
    F.again = () => { F.on = {}; F.hushed = F.early = 0; F.blows.forEach((b) => { b.work = Math.min(b.work, 1); }); };
    F.turn = (move) => { F.rest = move(F.rest); links.forEach((L) => { const u = L.strokes.map((s) => s.u); L.trace(); L.strokes.forEach((s, i) => { s.u = u[i]; }); if (L.cuts) aim(L, F.rest, move(L.struck)); }); F.again(); };
    for (const L of links) {
      const go = L.go, gone = (L.clear && L.clear.cells) || []; L.more = L.i < links.length - 1; L.sum = sum += go.damage; const eight = L.rest.find((e) => e.t === 'feat' && e.id === 'infinitySign'); L.laps = eight ? Math.min(eight.n || 0, L.hits.length - 1) : 0; L.tier = clamp(L.hits.length ? L.hits[0].tier | 0 : 0, 0, 5); L.beats = score(go);
      /* its strokes on the page, all of them, and on the face, no more than eight. worth: how much of the blow is theirs, so that the number grows with every one */
      L.trace = () => {
        if (!L.flick) L.paths = [].concat(...go.lines.map((l) => { const S = strokesOf(F, l); S.forEach((s) => { s.worth = Math.max(1, (l.ink || 1) * (l.press || 1)) / S.length; }); return S; })); if (L.flick || !L.paths.length) { const v = V(), m = { x: v.side ? v.pcx : v.cx, y: v.y0 + v.grid / 2, size: 60 }; L.paths = [{ dir: go.damage % 2 ? 'd' : 'a', page: [[m, m]], n: 3, worth: 1 }]; } L.strokes = L.paths.length > 8 ? L.paths.slice().sort((a, b) => b.n - a.n).slice(0, 8) : L.paths; L.strokes.forEach((s, i) => { s.i = i; });
        L.cells = gone.map((c) => { const j = go.lines.findIndex((q) => q.cells.some((e) => e.r === c.r && e.c === c.c)), [a, b] = j < 0 ? [] : strokesOf(F, go.lines[j])[0].page[0]; return Object.assign({ id: c.id, r: c.r, c: c.c, a: a ? Math.atan2(b.y - a.y, b.x - a.x) : 0 }, cell(F, c.r, c.c)); });
      }; L.trace();
    }
    /* More than one small blow? Then it gets all of it. A single one that takes a third of them, or could be the end, gets one colour as well */
    const many = links.length > 1 || links[0].strokes.length > 1 || links[0].laps > 0, big = !lone.length && (hold || links[0].go.damage >= (foe.hpMax || 1e9) / 3 || links[0].hits.some((h) => h.hp <= 0)); F.loud = many ? 2 : big ? 1 : 0;
    for (const L of links) {
      const go = L.go, k = L.k, gone = (L.clear && L.clear.cells) || [], now = { ink: go.ink, press: go.press, damage: go.damage, k }, blow = (o) => { const b = Object.assign({ n: F.blows.length, L, i: 0, work: 0, pic: null, sum: 0 }, o), was = last(F.numbers); F.blows.push(b); if (b.slam !== undefined && !(was && was.b.sum === b.sum)) F.numbers.push({ b, slam: b.slam }); };
      timing(L, at, hold, F.loud); at = L.next; { const all = L.strokes.reduce((n, s) => n + s.worth, 0), base = L.sum - go.damage, step = go.damage >= 200 ? 10 : 1; let n = 0; L.strokes.forEach((s, i) => { n += s.worth; const end = i === L.strokes.length - 1; blow({ i, u: s.u, sum: end ? L.sum : base + Math.max(1, Math.min(go.damage, Math.round(go.damage * n / all / step) * step)), slam: end ? L.free + 0.02 : s.u + 0.05 }); }); }
      if (L.again) blow({ u: L.again, again: true, sum: L.sum }); for (let i = 1, n = L.sum; i <= L.laps; i++) { n += L.hits[i].damage || 0; blow({ u: L.round + L.lap * i, lap: i, sum: n, slam: L.round + L.lap * i + 0.02 }); }

      if (!L.flick) {
        { const l = Epic.spell(whole(go.damage) + whole(L.sum)); l.forEach((f, i) => F.at(lerp(L.at + 0.01, L.join, i / l.length), f, true)); } F.at(L.at, () => F.tell(L.said)); if (!k) F.sound(L.at, 'go_press').at(L.fear, () => F.feel(L.tier > 1 ? 'dread' : 'rattled', 4)); let step = 0, line = -1;
        L.beats.forEach((q, i) => { if (q.p.line !== line) { line = q.p.line; step = 0; } const n = step++; F.at(q.u, () => { if (B().count) q.all.forEach((p) => { if (p.r !== undefined) B().count(p); }); count({ ink: q.ink, press: q.press, damage: Math.round(q.ink * q.press), stage: q.p.ink ? 'ink' : 'press', part: q.p, k }); }).sound(q.u, ...(q.x ? ['go_ink', { line, wet: q.p.soak | 0, k, step: n }] : q.who ? ['go_knack', { what: q.p.xpress ? 2 : q.p.ink ? 0 : 1, k, lag: Math.max(0, Math.min(0.16, (L.beats[i + 1] ? L.beats[i + 1].u + 0.1 : L.join) - q.u - 0.02)) }] : ['go_stamp', { len: q.p.len, wet: !!q.p.soaked, line, k }])); });      // lag: what somebody adds is in the air until then
        F.at(L.join, () => { if (B().hide) B().hide(gone); count(Object.assign({ stage: 'slam' }, now)); }).sound(L.join, 'go_crash', { tier: L.tier, k }).sound(L.dark, 'hush', { secs: L.first - L.dark, tier: L.tier }).at(L.dark + 0.02, () => { count(Object.assign({ stage: 'gone' }, now)); lamp('hit'); });
      }
      if (!L.i) F.at(L.dark - 1e-4, () => { F.rest = faceOf(seen); }); if (L.clear) F.at(L.leave, () => F.tell(L.clear));
      L.strokes.forEach((s) => F.at(s.u, () => { if (stage.buzz) stage.buzz(14 + L.tier * 9); }).sound(s.u, 'go_cut', { tier: L.tier, k, i: s.i, of: L.strokes.length, more: L.more, ends: hold && !L.more, flick: L.flick })); if (!L.flick) F.sound(L.free + 0.02, 'go_number', { tier: L.tier, k, more: L.more }); L.hits.forEach((h, i) => { const u = i && L.laps > 0 ? L.round + L.lap * i : L.gives + i * 0.12; F.at(u, () => { F.tell(h); if (i && L.laps > 0 && stage.shake) stage.shake(0.3); }); if (i && L.laps > 0) F.sound(u, 'go_cut', { tier: Math.min(2, L.tier), k: Math.min(4, i), i: 0, of: 1, more: false, ends: false, flick: true }); });
      /* what comes back, and what else has happened. After the last blow it waits until the light comes back */
      let w = L.more ? L.free + 0.07 : Math.max(L.free + 0.16, L.end - 0.16); L.rest.forEach((e) => { if (e.t === 'mark' && e.who === 'X') L.wrote[e.r + ',' + e.c] = w; F.at(L.more ? (e.t === 'lit' ? L.next - 0.03 : w) : Math.min(w, L.end - 0.004), () => F.tell(e)); w += L.more ? L.back : e.t === 'mark' ? 0.055 : 0.02; });
    }
    /* the page is in the light again, and what the strokes have run over is seen to be wet */
    if (!lone.length && !hold) { const S = [].concat(...links.map((L) => (L.clear ? L.clear.soaks || [] : []))), deep = S.filter((c) => c.n > 1).length; if (S.length) F.sound(last(links).end - 0.12, 'soak', { n: Math.min(4, S.length), deep, gap: 0.04, vol: 0.8, pan: -0.4, to: 0.4 }); }
    if (events.some((e) => e.t === 'reel')) F.sound(last(links).free + 0.17, 'go_reel');
    sofar = sum; F.open = last(links).end; if (!hold && !lone.length) F.at(last(links).burst, () => lamp('write')); return F.roll();
  });
  const count = (o) => { if (H().count) soft(() => H().count(o)); };

  // ================================================================ three O's: they hit you
  /* One after the other they jump, run together and are one. It ducks, it comes out of the page straight at the glass, and for a moment you see nothing but it, and through its hole whoever has done that to you. Then it falls on your heart */
  const theirs = film('theirs', (F, events, stage) => {
    const his = events.find((e) => e.t === 'his') || { lines: [], hearts: 0 }, gone = events.find((e) => e.t === 'clear' && e.who === 'O'), seenAt = new Set(), all = ((gone && gone.cells) || [].concat(...(his.lines || []).map((l) => (l && l.cells) || []))).filter((c) => { if (!c) return false; const k = c.r + ',' + c.c, n = !seenAt.has(k); seenAt.add(k); return n; }).map((c) => Object.assign({ r: c.r, c: c.c, id: c.id, v: BT.Look.v(c.id || 0) }, cell(F, c.r, c.c)));
    if (!all.length) { F.settle(); return F.done; } let v = V(); const n = all.length, step = Math.min(0.06, 0.24 / n), run = 0.05 + n * step + 0.06, one = run + 0.09, up = one + 0.07, hit = up + 0.1, off = hit + (calm() ? 0.34 : 0.24), home = off + 0.14, lost = '−' + (his.hearts || (events.find((e) => e.t === 'hurt') || {}).hearts || ''); let size, mid, zoom;
    const place = () => { v = V(); const z = BIG() / 390; size = all[0].size; mid = { x: all.reduce((a, c) => a + c.x / n, 0), y: all.reduce((a, c) => a + c.y / n, 0) }; zoom = Math.min(2.2 * BIG(), 610 * z); }, heart = () => { const q = H().spot && soft(() => H().spot('hearts')); return q ? { x: q.x, y: q.y, w: q.w || 50 } : { x: 36 * v.z, y: v.stripY + 104 * v.z, w: 50 }; };
    lamp('theirs'); F.at(0, () => F.tell(his)).at(0.03, () => { if (B().hide) B().hide(all); }); all.forEach((c, i) => F.sound(0.05 + i * step, 'go_o', { step: i, of: n })); F.sound(up, 'go_fly', { tier: 2 }).sound(hit, 'go_glass').at(hit, () => { if (stage.buzz) stage.buzz(40); });
    F.at(one, () => { if (gone) F.tell(gone); }); let w = home + 0.02; events.forEach((e) => { if (e === his || e === gone) return; if (e.t === 'hurt') F.at(home, () => F.tell(e)); else F.at((w += 0.02), () => F.tell(e)); }); F.open = Math.max(home + 0.2, w + 0.04); F.covers = (u) => u >= hit && u < off; F.pal = colours(stage); Epic.spell(lost, 100, true).forEach((f, i) => F.at(0.04 + i * 0.02, f, true));
    /* Everything that is on the glass, them and the page and the panel, in black and in their red, and once more in ink on paper, for what is seen through the hole. Made while it is on its way */
    const shots = [(t) => them(Epic.take(), F, REST, t), (t) => { const q = Epic.sheet('tone'); even(() => page(q, F, t, true)); top(q, F, t, false); Epic.drain(skin(F)); }, () => { Epic.hang('a', C.red); Epic.hang('b', 'bone'); }]; let shot = 0; F.again = () => { shot = 0; };
    /* the big one is painted once, as large as it will be */
    const big = (s) => { const d = Math.min(v.dpr, 1.6), px = Math.ceil(s * 1.2 * d); if (!F.big) { F.big = canvas(px, px); (F.trash = F.trash || []).push(F.big); const q = F.big.getContext('2d'); q.translate(px / 2, px / 2); q.scale(d, d); Epic.hoop(q, s); } return F.big; }, ring = (g, x, y, s, sx = 1, sy = 1) => { const c = big(zoom), k = s * 1.2; g.save(); g.translate(x, y); g.scale(sx, sy); g.drawImage(c, -k / 2, -k / 2, k, k); g.restore(); };
    place(); F.turn = () => { all.forEach((c) => Object.assign(c, cell(F, c.r, c.c))); place(); F.big = null; F.again(); big(zoom); };
    /* what it has cost: theirs, in red, with a heart. It lands with the O and stays until the hearts in the panel have gone */
    const cost = (g, u, X, Y) => { const s = u - hit - 0.03, end = F.open + 0.26; if (s < 0 || !(lost.length > 1)) return; const P = sheetAt(), z = Math.min(P.w * 0.3, P.h * 0.36), w = Epic.wide(lost, z), k = calm() ? 1 : lerp(2, 1, outCubic(clamp(s / 0.07))) * (1 - inCubic(clamp((u - end + 0.1) / 0.1))); g.save(); g.translate(P.x + P.w * 0.54, P.y + P.h * 0.7); g.rotate(-0.07); g.scale(k, k); Epic.number(g, lost, -z * 0.5, 0, z, { red: true }); Epic.heart(g, w / 2 + z * 0.08, z * 0.02, z * 0.84 * (calm() ? 1 : 1 + 0.16 * Math.exp(-Math.max(0, s - 0.1) * 9) * Math.cos(s * 30))); g.restore(); };
    big(zoom); F.paint = (g, F, u, t) => {
      if (u < 0.03) return; const f = faceOf(seen), X = v.side ? v.cx + (f.x - v.cx) * 0.6 : v.W / 2 + (f.x - v.W / 2) * 0.6, Y = f.y + f.h * 0.06, still = calm();
      if (u >= up && u < off) { if (shot < 3) shots[shot++](t); if (u >= hit) { while (shot < 3) shots[shot++](t); } }
      if (u < one) { for (let i = 0; i < n; i++) { const c = all[i], a = u - 0.05 - i * step, h = a < 0 ? 0 : Math.sin(clamp(a / 0.13) * PI), e = Math.pow(clamp((u - run) / (one - run)), 2.4), x = lerp(c.x, mid.x, e), y = lerp(c.y, mid.y, e) - h * size * 0.16; g.save(); g.translate(x, y); g.scale(1 + 0.16 * h, 1 + 0.16 * h); token(g, 'O', size, c.v); g.restore(); } return; }
      if (u < up) { const k = clamp((u - one) / (up - one)), s = size * lerp(1.42, 1.16, k); ring(g, mid.x, mid.y + size * 0.05 * k, s, 1 + 0.16 * k, 1 - 0.16 * k); return; }
      if (u < hit) { const k = clamp((u - up) / (hit - up)), e = Math.pow(k, 2.6); if (still) return ring(g, mid.x, mid.y, size * 1.2); ring(g, lerp(mid.x, X, k * k), lerp(mid.y, Y, k), lerp(size * 1.3, zoom, e)); return; }
      /* it is at the glass: all of it is red and black, and only in the hole of the O are they still to be seen as they are */
      const s = u - hit, blown = still ? 0 : Math.exp(-s * 15), r = zoom * 0.33;
      if (u < off) { painted = true; Epic.show(g, 'a', blown, 3); needles(g, X, Y, 46, r * (1.5 + 0.5 * blown), 5, C.ink, v.side ? 2.2 : 1.7); g.save(); g.beginPath(); g.ellipse(X, Y, r, r, 0, 0, TAU); g.clip(); Epic.show(g, 'b', blown, 3); g.restore(); Epic.drops(g, X, Y + zoom * 0.38, s, 16, 5, { col: C.red, v: 900, r: 13, k: K() }); ring(g, X, Y, zoom * (1 + 0.07 * blown)); cost(g, u); return; }
      /* and the world comes back out of that hole, with the red still running off to all sides */
      if (mine0) { painted = true; g.save(); frame(g); part(g, F, 'room', t); part(g, F, 'who', t); g.restore(); page(g, F, t, true); top(g, F, t); }
      const k = clamp((u - off) / (home - off)), e = Math.pow(k, 1.7), h = heart(), w = clamp((u - off) / WAVE); if (!still && w < 1 && shot > 2) { Epic.flood('a', X, Y, w, 2, Epic.edges(Epic.C.rim, Epic.C.blood, C.red)); Epic.show(g, 'a'); }
      if (!still && u < home + 0.3) needles(g, X, Y, 26, r * lerp(1.6, 4, outCubic((u - off) / (home + 0.3 - off))), 9, C.red, v.side ? 1.6 : 1.2); if (k < 1) ring(g, lerp(still ? mid.x : X, h.x, e), lerp(still ? mid.y : Y, h.y, Math.pow(k, 2.2)), lerp(still ? size * 1.2 : zoom, h.w * 0.9, Math.pow(k, 0.55))); cost(g, u);
    };
    F.after = (u) => { const t = u - hit, s = u - home; if (!calm()) { if (t >= 0.1 && t < 0.3) jolt(Math.sin(t * 90) * 9 * J() * Math.exp(-(t - 0.1) * 16), Math.cos(t * 80) * 13 * J() * Math.exp(-(t - 0.1) * 16)); else if (s >= 0 && s < 0.25) jolt(0, Math.cos(s * 80) * 7 * J() * Math.exp(-s * 18)); } }; return F.roll();
  });

  // ================================================================ a boss gets up again
  /* The blow has landed and there is nobody left to see: half a second of an empty desk in the dark, long enough to believe it. Then a hand comes down on the edge of the page, and there he is again: bigger, worse, and his colours come out of him, one after the other, over all of it */
  /* the sheet with the last picture of the film before this one, if it still hangs there */
  const hangs = (was) => (was && was.newest && was.on && was.on[was.newest.id] === was.newest ? was.newest.id : null), standing = (g, was, id) => { Epic.show(g, id); g.save(); if (V().side) frame(g); wet(g, was, was.t, 1e9); g.restore(); tally(g, was, was.t); };
  const down = film('down', (F, events, stage) => {
    /* was: the blow before it, if there was one. A round may also end without one, or right after another round, and then there is no ink on them */
    const was = films[0]; let v = V(), z = BIG() / 390; const e0 = events.find((e) => e.t === 'phase') || { n: 2 }, foe = ((stage.run || {}).duel || {}).foe || {}, all = e0.solo ? 1 : ((BT.Rules.TUNING.rounds[foe.subject] || [0]).length), n = e0.n || 2, rage = clamp((n - 1) / all); let f = was && was.rest ? was.rest : faceOf(seen); const text = e0.solo || !calls('round') ? '' : BT.Rules.WORDS.put(calls('round'), { n });
    const sc = F.cast && F.cast.boss && rage >= 1 ? F.cast.sc : {}, pry = sc.pry || null, wait = pry ? pry.burst : 0;       // the last round of the Raven: he comes up with his bill shut, and somebody opens it from inside. Only then is it round two
    const go = 0.08, fall = 0.26, slap = 0.56, rises = 0.76, up = rises + wait, shut = up + 0.52, end = up + 0.84; let base, size, tall, t0 = 0; const since = F.cast ? F.cast.s.moodT : 0; F.own = true; F.covers = (u) => !F.told; F.rest = f; F.pal = was && was.pal ? was.pal : colours(stage); const INKS = Epic.dyes(F.pal);
    F.sound(0.04, 'go_fall').sound(slap, 'arm_slam').at(slap, () => { if (stage.buzz) stage.buzz(20); }).sound(up, 'go_up'); if (pry) (pry.sounds || []).forEach(([t, id, o]) => F.sound(rises + t, id, o)); F.at(up - 0.01, () => { F.tell(e0); if (stage.buzz) stage.buzz([30, 40, 90]); }); let w = up + 0.3; events.forEach((e) => { if (e !== e0) F.at(e.t === 'say' ? shut : Math.min((w += e.t === 'mark' ? 0.06 : 0.03), end - 0.01), () => F.tell(e)); }); F.at(shut + 0.1, () => lamp('write')); F.open = end;
    /* the words are as wide as the page, and across as wide as the page and they together. They are cut out while nobody sits there */
    const place = () => { v = V(); z = BIG() / 390; base = v.desk + 30 * K(); size = !text ? 0 : v.side ? Math.min(v.H * 0.25, v.W * 0.64 / wide(text, 1)) : Math.min(84 * z, (BIG() - 70 * z) / wide(text, 1)); tall = v.desk - v.top; }; place(); cutAhead(F, fall + 0.02, slap - 0.03, [[text, size, 0.12]]);
    /* The pictures that hang there, one after the other on the two sheets: he as he was hit, alone in the dark (he falls, so he is a picture of his own). The page, black, and nobody behind it. The same with a hand on it. Then his hot colour over all of it, then his bright one. He himself is the only one who is
       alive, in front of them. What was there before hangs until the first two are made */
    const shown = hangs(was), X = shown === 'a' ? 'b' : 'a', P = shown === 'a' ? 'a' : 'b', round = (g) => { g.fillStyle = C.cream; g.fillRect(-60, -60, v.W + 120, v.H + 120); }, LATE = 1e9, c = F.cast;
    const sheets = (hand, lit) => () => { const g = Epic.take(); if (lit) round(g); front(g, F, REST, t0, null, hand, lit ? () => round(g) : null); if (lit && v.side) { const [x, y, w, h] = v.hero; g.fillStyle = C.ink; g.fillRect(x - 2, y + h, w + 4, v.H); } Epic.drain(skin(F)); }, tips = (q) => part(q, F, 'tips', t0), work = [
      [0, 0, () => { const g = Epic.take(); g.save(); if (v.side) frame(g); if (c) { part(g, F, 'who', t0); part(g, F, 'hand', t0); } if (was && was.blows && was.blows.length) wet(g, was, was.t, LATE); g.restore(); Epic.drain(Object.assign(skin(F), { close: true, head: false })); }], [0, go, () => Epic.hang(X, 'bone')], [0, go, sheets(null)], [go, go, () => Epic.hang(P, 'neg')],
      [fall + 0.03, slap, sheets('alone')], [fall + 0.03, slap, () => Epic.hang(X, 'neg', v.side ? null : tips)], [slap + 0.03, rises, sheets(null, !wait)]].concat(wait ? [[slap + 0.03, rises, () => Epic.hang(P, 'neg')], [rises + 0.05, up, sheets(null, true)], [rises + 0.05, up, () => Epic.hang(X, INKS[1])], [up + WAVE + 0.01, up + TURN, () => Epic.hang(P, INKS[2])]] : [[slap + 0.03, rises, () => Epic.hang(P, INKS[1])], [up + WAVE + 0.01, up + TURN, () => Epic.hang(X, INKS[2])]]); let at = 0;
    const ready = (u) => { let one = false; while (at < work.length && (u >= work[at][1] || (!one && u >= work[at][0]))) { work[at++][2](); one = true; } }, FIRST = wait ? X : P, SECOND = wait ? P : X;
    F.again = () => { at = 0; }; F.turn = (move) => { F.rest = f = move(f); if (was && was.turn) was.turn(move); place(); F.again(); };
    /* where he is to be seen: behind the page and under his name. Across, when he is larger than his window, he goes on as far as the page */
    const window1 = (g, open) => { const S = B().state || {}, top = v.top + 2, low = (v.side ? v.desk + 8 * K() : (S.top || v.desk) - 2) - top; g.beginPath(); if (!v.side) g.rect(-60, top, v.W + 120, low); else if (!open) g.rect(v.hero[0], top, v.hero[2], low); else if (v.flip) g.rect(S.right + 2, top, v.W + 60 - S.right, low); else g.rect(-60, top, S.left + 58, low); g.clip(); };
    const him = (g, u, t, open) => { const rise = calm() ? 1 : outBack(clamp((u - rises) / 0.11)), tug = pry && u < up ? (u - rises) / wait : 0, k = calm() ? 1 : u < up ? 1 + 0.16 * tug : u < shut ? lerp(1.34, 1.24, outCubic((u - up) / 0.4)) : lerp(1.24, 1, ease(shut, end, u)), sill = tug ? base : f.y; g.translate(f.x, sill + (1 - rise) * tall); g.scale(k, k); g.translate(-f.x, -sill); part(g, F, 'who', t); };
    const hand1 = (g, t) => { if (v.side) { g.save(); g.beginPath(); g.rect(...v.lip); g.clip(); part(g, F, 'tips', t); g.restore(); } else part(g, F, 'hand', t); };
    F.paint = (g, F, u, t) => {
      if (!t0) t0 = t; const still = calm(); if (!(at > 3) && !shown && u < go) { ready(u); return; } painted = true;
      if (c) { const eyes = { enraged: pry ? 0.5 + 0.5 * clamp((u - rises) / pry.secs, 0.0002, 1) : rage, look: { x: 0, y: 190 } }; if (u < rises) feels(c, 'hurt', since + u, 0); else if (u < up) feels(c, 'windup', u - rises, 0, eyes); else feels(c, 'roar', u - up, 0, eyes); }
      ready(u); if (u < go) { if (shown) standing(g, was, shown); return; }
      if (u < rises) { Epic.show(g, u < slap ? P : X); if (u < fall) { const q = (u - go) / (fall - go), e = q * q; g.save(); window1(g); g.translate(f.x, base); g.rotate(0.14 * e); g.translate(-f.x, -base + (tall + 90 * K()) * e); Epic.show(g, X); g.restore(); } return; }
      const s = u - up, old = s < 0 ? null : s < TURN ? (wait ? P : X) : s < shut - up ? FIRST : SECOND, now = s < 0 ? P : s < TURN ? FIRST : SECOND, k = clamp((s < TURN ? s : s < shut - up ? s - TURN : u - shut) / WAVE), runs = !still && old && k < 1, big = u < shut;
      if (big) Epic.show(g, now); else { behind(g, () => { black(g); g.save(); frame(g); part(g, F, 'room', t); g.restore(); if (!runs) { g.save(); frame(g); him(g, u, t); g.restore(); } }); page(g, F, t, !runs, null, true); top(g, F, t, false); }
      if (runs) { Epic.flood(old, f.x, f.y, k, s < TURN ? 1 : 2, Epic.edges(Epic.C.rim, C.ink, big ? INKS[s < TURN ? 1 : 2] : C.ink)); Epic.show(g, old); }
      if (s >= 0 && big) { needles(g, f.x, f.y, 30, 170 * z * (1 + 0.5 * (still ? 0 : Math.exp(-s * 16))), 9, C.ink, 2); needles(g, f.x, f.y, 21, 260 * z, 4, INKS[0], 1.1); }
      if (big || runs) { g.save(); window1(g, s >= 0); him(g, u, t, true); g.restore(); hand1(g, t); }
      if (text && u >= up + 0.16) { const q = u - up - 0.16, p = clamp(q / 0.07), off = clamp((u - shut - 0.04) / 0.09), s = size, tall = lerp(2.2, 1, outCubic(p)); word(g, text, v.W / 2, v.side ? v.H - v.safe.bottom * 0.6 - s * (0.62 + 0.4 * (tall - 1)) : v.desk + s * 0.62, s, C.cream, { fat: 0.12, rot: -0.03, kx: lerp(1.2, 1, outCubic(p)), ky: tall * (1 - inCubic(off)) }); }      // (across it stands at the lower edge of the glass: it stretches upwards from there)
    };
    F.after = (u) => { if (calm()) return; const a = u - slap, b = u - up; if (b >= 0 && b < 0.5) jolt(Math.sin(b * 71) * 12 * J() * Math.exp(-b * 9), Math.cos(b * 90) * 15 * J() * Math.exp(-b * 9)); else if (a >= 0 && a < 0.15) jolt(0, Math.cos(a * 90) * 7 * J() * Math.exp(-a * 20)); }; return F.roll();
  });

  // ================================================================ the final blow
  /* Everything stops. Close by, in the dark: they see it coming. TIC. TAC. The X of the game, right across their face, and with every stroke a flat colour over all of it. The second one stays: nothing at all for half a second, in that colour (ink on paper once more in between was seen as a white flash). And the X was a cut: the picture falls
     into four pieces, GO! stands behind it, in every colour they have, the first time in this fight, and they leave the way only they do.
     Two taps give the two strokes, a third one breaks the silence. Without them all of it comes by itself */
  const SAID = { after: 0.1, vol: 1.2 };
  /* A face ends at the brow (faceOf), a head does not: hair goes on above it, a hat, a crown. Close by that much more, in heights of the face, belongs to it, or the glass would cut it off */
  const ABOVE = { eddie: 0.3, myth: 0.34, music: 0.36, literature: 0.34, biology: 0.3, math: 0.26, gym: 0.26 }, headOf = (F) => { const D = (F.stage.run || {}).duel, f = D && D.foe; return (f && f.boss && ABOVE[f.subject]) || 0.2; };
  /* Close by: where their face stands on the glass, how large it is, and where the edge of their desk runs */
  const lens = (F, f, struck) => { const v = V(), up = headOf(F), cx = v.W * 0.5, cy = v.H * (v.side ? 0.45 : 0.43), close = 1.05 * Math.min(v.W * 0.96 / (f.w * (v.side ? 1 : 1.3)), v.H * (v.side ? 0.7 : 0.6) / (f.h * (1 + up))); return { v, cx, cy, close, struck, up, edge: Math.min(v.H - 50, cy + (v.desk - struck.y + struck.h * up / 2) * close - 6) }; };
  /* what somebody has scribbled on the face would be blue on blue under the X: it is gone for these two strokes, and back for the way home */
  /* wide: from this far back one sees more to the sides than there is of an arm or a cape in their window, most of all on a phone on its side. Whoever would end there goes on (s.wide in src/subjects) */
  const near = (g, F, A, t, tips) => { const L = BT.Doodles && BT.Doodles.list, q = F.cast && F.cast.s, v = A.v; if (q) q.wide = v.side; g.translate(A.cx, A.cy); g.scale(A.close, A.close); g.translate(-A.struck.x, A.struck.h * A.up / 2 - A.struck.y); if (L) BT.Doodles.list = null; BT.Ink.close = true; try { if (!tips) part(g, F, 'who', t); if (v.side) part(g, F, tips ? 'tips' : 'near', t); } finally { BT.Ink.close = false; if (L) BT.Doodles.list = L; if (q) q.wide = false; } };
  const POSE = [['dread', 0.9, 0, -320, -460], ['hurt', 0.2, 1, 320, -460], ['hurt', 0.36, 1, 0, 190]];
  /* one of the three pictures of them. behind: what is to stand behind them, if it is not the dark */
  function portrait(F, A, n, t, behind) {
    const g = Epic.take(), c = F.cast, [mood, mt, hurt, x, y] = POSE[n], had = c && c.s.flood; if (c) { feels(c, mood, mt, hurt, { look: { x, y } }); if (!c.boss) c.s.flood = 0; } if (behind) behind(g); g.save(); near(g, F, A, t); g.restore(); slab(g, A.edge); if (A.v.side && c) over(g, A.edge, (q) => { q.save(); near(q, F, A, t, true); q.restore(); }); if (c) c.s.flood = had;      // (across a hand lies on that edge, and its fingers reach over it. Upright the face is as wide as the glass, and no hand is in the picture)
  }
  /* Of all the pictures the first one is the most work: nobody has seen them from so close before. So it is made while the last blow still hangs there and nothing moves but a number, a step in a frame, on the sheet nobody needs any more */
  function early(F, u, t) {
    const b = last(F.blows), P = F.newest; if (!F.wins || F.early > 2 || !P || F.on[P.id] !== P || u < b.u + WAVE + 0.06 || u < b.slam + 0.16) return; const n = (F.early = F.early | 0);
    if (!n) portrait(F, lens(F, F.rest, last(F.links).f || F.rest), 0, t); else if (n < 2) Epic.drain(Object.assign(skin(F), { close: true, head: false })); else Epic.hang(P.id === 'a' ? 'b' : 'a', 'bone'); F.early++;
  }
  const out = film('out', (F, events, stage) => {
    const was = films[0]; let v, z, cx, cy, S, D1, D2, A0, f = was && was.rest ? was.rest : faceOf(seen), struck = (was && was.links.length && last(was.links).f) || f; F.own = true; F.covers = () => true; F.rest = f; F.pal = was && was.pal ? was.pal : colours(stage); const INKS = Epic.dyes(F.pal);
    const T = (F.T = { one: 0.6, two: 1.05, cut: 1.74 }), hold = 0.12, HUSH = 0.1, SWING = 0.075, quiet = () => T.two + hold + HUSH;
    /* Upright the X is as wide as the glass, and TIC and TAC stand under it, one in the place of the other. Across it is as high as the glass, and they stand on both sides of it */
    const place = () => {
      A0 = lens(F, f, struck); v = A0.v; cx = A0.cx; cy = A0.cy; S = Math.min(v.W * 1.36, v.H * (v.side ? 0.92 : 0.8)); z = v.side ? S / 530 : v.W / 390;
      const arm = (a, dir, seed) => ({ a, x: Math.cos(a), y: Math.sin(a), cx, cy, dir, seed, w: S * 0.17, back: S * 0.72, ahead: S * 0.56 }); D1 = arm(PI / 4, 'd', 4); D2 = arm(PI * 0.75, 'a', 2);
    }; place(); T.end = T.cut + 1.05; F.open = 60;
    /* how large TIC and TAC are, and GO! */
    const beside = () => cx - S * 0.4 - Math.max(v.safe.left, v.safe.right), ticks = (w) => (v.side ? clamp(beside() / wide(w, 1) * 0.86, v.H * 0.2, v.H * 0.32) : Math.min(150 * z, v.H * 0.2)), loud = () => (v.side ? v.H * 0.44 : Math.min(176 * z, v.H * 0.25)), LETTERS = [['G', -0.68, 1], ['O', 0.06, 1.05], ['!', 0.72, 1.08]];
    /* and somebody says it: where it is struck, a blink later, so that the T is not under the knife, and a little louder than on the title, but the strokes stay on top. Only here, a GO! in the middle of a fight is silent (src/audio/voice.js) */
    const strike = (i) => { if (stage.sfx) { stage.sfx(i ? 'go_tac' : 'go_tic'); stage.sfx(i ? 'voice_tac' : 'voice_tic', SAID); } if (stage.buzz) stage.buzz(i ? 60 : 40); }, done = [false, false, false];
    F.at(0, () => { lamp('hit'); if (stage.sfx) stage.sfx('hush', { secs: 0.6, tier: 5 }); }); { const l = ['tic', 'tac'].map(calls).concat('GO!').flatMap((w, i) => Epic.spell(w, i > 1 ? loud() : ticks(w))); l.forEach((q, i) => F.at(lerp(0.2, T.one - 0.05, i / l.length), q, true)); } events.forEach((e) => { if (e.t !== 'win') F.at(0.01, () => F.tell(e)); }); const wins = events.filter((e) => e.t === 'win');
    /* a tap: the next stroke, now. The first one after the last blow does not count: it was meant for that one */
    F.tap = () => { const u = F.t; if (u < 0.16) return; if (u < T.one - 0.05) T.one = u + 0.05; else if (u > T.one + 0.06 && u < T.two - 0.05) T.two = u + 0.05; else if (u > T.two + 0.3 && u < T.cut) T.cut = u; else if (u > T.cut + 0.35) return F.finish(); else return; T.two = Math.min(Math.max(T.two, T.one + 0.2), T.one + 0.45); T.cut = Math.min(Math.max(T.cut, T.two + 0.3), T.two + 0.69); T.end = T.cut + 1.05; };
    F.finish = () => { if (F.told) return; if (!done[2]) { T.cut = Math.min(T.cut, F.t); return; } F.settle(); };
    /* What hangs there: one picture for every stroke, and never anything of their colours in it. Nothing but their face in the dark, then one flat colour over all of it, then the next, and at last that one with the X on it, which is what will fall apart.
       Each is made while the one before it still hangs there (from, by: when there is time for it, when it has to be there), one thing in a frame */
    const shown = hangs(was), A = shown === 'a' ? 'b' : 'a', B1 = shown === 'a' ? 'a' : 'b', made = shown && was.early === 3; let t0 = 0, go = shown && !made ? 0.045 : 0;      // go: so long the last picture of the blow before still hangs there, while the first one is made on the other sheet. made: it is there already (early)
    const shot = (n) => () => portrait(F, A0, n, t0 + n * 0.07, n && ((g) => { g.fillStyle = C.cream; g.fillRect(0, 0, v.W, v.H); if (!calm()) shards(g, n > 1 ? D2 : D1, 12, 1, 3 + n); })), drain = (n) => () => Epic.drain(Object.assign(skin(F), { close: true, struck: n > 0, head: false })), hang = (id, tint) => () => Epic.hang(id, tint), crossed = () => { const g = Epic.sheet(B1); Epic.show(g, A); Epic.brush(g, D1); Epic.brush(g, D2); };
    const work = [].concat(...[[() => 0, () => go, shot(0), drain(0), hang(A, 'bone')], [() => 0.1, () => T.one, shot(1), drain(1), hang(B1, INKS[1])], [() => T.one + 0.05, () => T.two, shot(2), drain(2), hang(A, INKS[2])], [() => T.two + 0.04, () => T.cut, crossed]].map(([from, by, ...steps]) => steps.map((f) => [from, by, f]))); let at = made ? 3 : 0;
    const ready = (u) => { let one = false; while (at < work.length && (u >= work[at][1]() || (!one && u >= work[at][0]()))) { work[at++][2](); one = true; } };
    F.again = () => { const u = F.t; at = u < T.one ? 0 : u < T.two ? 3 : 6; go = 0; }; F.turn = (move) => { if (was && was.turn) was.turn(move); F.rest = f = move(f); struck = move(struck); place(); F.again(); };
    F.paint = (g, F, u, t) => {
      painted = true; const c = F.cast, still = calm(); if (!t0) t0 = t; if (!done[0] && u >= T.one) { done[0] = true; strike(0); } if (!done[1] && u >= T.two) { done[1] = true; strike(1); } if (!done[2] && u >= T.cut) { done[2] = true; if (stage.sfx) { stage.sfx('go_go'); stage.sfx('voice_go', SAID); } if (stage.buzz) stage.buzz([20, 30, 60]); wins.forEach((e) => F.tell(e)); if (c && !c.boss) { c.s.flood = 1; part(air, F, 'room', t); } }      // (the color comes in with the room: whoever only paints them would wait for it forever)
      ready(u); if (u < go) return standing(g, was, shown); if (u >= T.end) F.finish(); if (u >= T.cut) return pieces(g, u - T.cut, t, c, still); picture(g, u, still);
    };
    /* what is seen of them, until it falls apart */
    function picture(g, u, still) {
      const n = u >= T.two ? 2 : u >= T.one ? 1 : 0, D = n > 1 ? D2 : D1, s = u - (n > 1 ? T.two : T.one), hush = n > 1 && u >= quiet(), on = n ? clamp(1 - Math.max(0, s - hold) / 0.08) : 0, id = n === 1 ? B1 : A;
      if (!n) { const k = 1 + (still ? 0 : 0.06 * outCubic(clamp(u / T.one))); g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); Epic.show(g, id); g.restore(); } else if (on > 0 && !still) { black(g); const far = on * on * z, k = 1 + 76 * far / Math.min(v.W, v.H); parted(g, D, 30 * far, 11 * far, v.H, (q) => { q.save(); q.translate(cx, cy); q.scale(k, k); q.translate(-cx, -cy); Epic.show(q, id); q.restore(); }); } else Epic.show(g, id);      // as far as the halves have slid, so much larger they are: the edge of the glass stays covered
      /* A stroke is not there until it is drawn. In SWING it runs across the whole face, from its own beginning to its end, and where it ends TIC is heard. Nothing waits in a corner before that: it looked like a thing somebody had forgotten there */
      const arm = (D, to) => { const e = u - to; if (e >= 0) Epic.brush(g, D, { sy: still ? 1 : 1 + 0.24 * Math.exp(-e * 34) }); else if (!still && e > -SWING) Epic.brush(g, D, { to: 0.14 + 0.86 * (1 + e / SWING), sy: 0.74 }); }; if (n && !still) { const w = T.one; Epic.drops(g, cx, cy, u - w, 12, 5, { v: 800, r: 12, k: z }); if (n > 1) Epic.drops(g, cx, cy, u - T.two, 16, 8, { v: 900, r: 13, k: z }); Epic.drops(g, cx + D.x * S * 0.44, cy + D.y * S * 0.44, s, 9, 11 + n, { a: D.a, wide: 1.3, v: 800, r: 12, k: z }); } arm(D1, T.one); arm(D2, T.two);
      if (n && !hush) { const w = calls(n > 1 ? 'tac' : 'tic'), rim = Math.max(v.safe.left, v.safe.right), size = ticks(w), p = still ? 1 : clamp(s / 0.06), off = still ? 0 : n > 1 ? clamp((s - hold) / HUSH) : clamp((u - T.two + 0.1) / 0.08), y = v.H - size * 0.72 - v.safe.bottom * 0.5, k = lerp(1.7, 1, outCubic(p)); Epic.number(g, w, v.side ? cx + (n > 1 ? 1 : -1) * (cx - rim - Math.max(beside() / 2, 8 + wide(w, size) * 0.54)) : cx, y, size, { rot: n > 1 ? 0.03 : -0.04, kx: k, ky: k * (1 - inCubic(off)) }); }
      if (hush) { const q = u - quiet(), m = clamp(q / 0.08), y = cy + S * 0.1 + 26 * q + 520 * Math.max(0, q - 0.16) * Math.max(0, q - 0.16) * 2.4; bead(g, cx - S * 0.012, y + 20, PI / 2, (30 + 60 * q) * z * m, 15 * z * m, 3.4); }
    }
    /* The X was a cut. And what has been kept back all the time comes at once: their dark, their hot, their bright colour and their pale one, one out of the other, and they themselves are soaked through */
    function pieces(g, s, t, c, still) {
      if (c) feels(c, 'dying', Math.max(0, s - 0.05), 0, { look: { x: 0, y: 190 } }); const [deep, hot, bright] = INKS, my = v.H * 0.47, far = Math.hypot(v.W, v.H) * 0.72, run = still ? 1 : outCubic(clamp(s / 0.24));
      g.save(); g.fillStyle = deep; g.fillRect(-60, -60, v.W + 120, v.H + 120); if (run < 1) { g.fillStyle = C.ink; g.beginPath(); Epic.front(g, cx, my, far * run, 1, 10 * z); g.fill(); g.fillStyle = hot; g.beginPath(); Epic.front(g, cx, my, far * run, 1); g.fill(); } else { g.fillStyle = hot; g.fillRect(-60, -60, v.W + 120, v.H + 120); } needles(g, cx, my, 26, 200 * z, 21, deep, 2.5); needles(g, cx, my, 15, 250 * z, 8, C.ink, 0.9);
      const pop = outBack(clamp((s - 0.02) / 0.14)), size = loud(), Y = v.H * (v.side ? 0.735 : 0.6), k = lerp(1.36, 1.2, clamp(s / 0.3)) * (v.side ? (Y - size * 0.34) / (500 * v.s) : Math.min(1, v.H / 780)), R = v.side ? v.H * 0.95 : v.W * 0.8, line = v.side ? 8 * z : 8; star(g, cx, my, R * 1.27 * outBack(clamp((s - 0.05) / 0.15)), 17, 9, bright, line); star(g, cx, my, R * pop, 17, 5, C.cream, line);
      const low = Y - size * 0.34;      // the edge of their desk. Upright the word lies over all of it. Across it does not reach that far: they end there, behind one stroke of ink, and behind the word there is nothing but ink
      const seated = (what) => { g.save(); if (v.side ? what === 'near' || (F.cast && F.cast.sc.sleeve) : F.cast && F.cast.sc.fills) { rays(g, cx, my, R * Math.max(1, pop), 17, 5, line); g.clip(); } g.beginPath(); if (v.side) { g.rect(-60, -200, v.W + 120, low + 200); } else g.rect(-60, -200, v.W + 120, Y + 200); g.clip(); g.translate(cx, low); g.scale(k, k); g.translate(v.side ? -v.cx : -f.x, -v.desk); part(g, F, what, t); g.restore(); };
      seated('who'); seated('near');      // the hand on the desk is a layer of its own, and with most of them the arm belongs to the body: without it that arm ends in a stump. Across some arms come in from the side of their window. Here the star is the window, open from the start, for the body as well if part of the arm belongs to it (sleeve). And who is all mouth, from one side to the other, has the star for a window upright too (fills)
      if (v.side) { const L = size * 1.95 * pop, h = size * 0.055; g.fillStyle = C.ink; g.beginPath(); g.moveTo(cx - L, low + h * 0.9); g.lineTo(cx - L * 0.5, low - h * 0.8); g.lineTo(cx + L * 0.4, low - h); g.lineTo(cx + L, low - h * 0.5); g.lineTo(cx + L * 0.93, low + h * 0.2); g.lineTo(cx + L * 0.97, low + h * 0.5); g.lineTo(cx + L * 0.3, low + h * 1.5); g.lineTo(cx - L * 0.6, low + h * 1.4); g.closePath(); g.fill(); }
      const q = still ? 1 : outBack(clamp((s - 0.03) / 0.13)); if (v.side && q > 0.02) { g.fillStyle = C.ink; g.fillRect(cx - size * 0.76 * q, low, size * 1.56 * q, size * 0.44 * q); }      // (between the letters are gaps: small bits of a coat in there looked like dirt)
      const j = !still && s > 0.16 ? Math.exp(-(s - 0.16) / 0.1) * Math.sin((s - 0.16) * 40) * 0.05 : 0; if (q > 0.02) LETTERS.forEach(([c, x, big], i) => Epic.number(g, c, cx + x * (v.side ? 1.12 : 1) * size * q, Y + [6, -4, -10][i] * z, size * big, { rot: [-0.05, -0.015, 0.05][i] + j * (i - 1), kx: q * (1 + j), ky: q * (1 - j) }));
      if (!still) [hot, bright, C.blue, deep].forEach((col, i) => Epic.drops(g, cx, my, s, 11, 31 + i, { col, v: 1300, r: 15, k: z, from: 60 }));
      if (s < 0.5 && !still) { const low = v.H - cy, a = v.side ? [cx - cy, 0] : [0, cy - cx], b = v.side ? [cx + cy, 0] : [v.W, cy - cx], p = v.side ? [cx - low, v.H] : [0, cy + cx], r = v.side ? [cx + low, v.H] : [v.W, cy + cx], o = [cx, cy], d = 22 * outCubic(clamp(s / 0.045)) + 2600 * Math.max(0, s - 0.085) ** 2 + 240 * Math.max(0, s - 0.085);
        for (const [P, dx, dy, w] of v.side ? [[[a, b, o], 0, -1.2 * v.H / 780, -0.1], [[b, [v.W, 0], [v.W, v.H], r, o], v.W / 780, 0.06, 0.16], [[[0, 0], a, o, p, [0, v.H]], -v.W / 780, -0.05, -0.18], [[p, o, r], 0.02, 1.3 * v.H / 780, 0.08]] : [[[[0, 0], [v.W, 0], b, o, a], 0, -1, -0.1], [[b, r, o], 1, 0.06, 0.3], [[a, o, p], -1, -0.05, -0.34], [[p, o, r, [v.W, v.H], [0, v.H]], 0.02, 1, 0.08]]) { const mx = P.reduce((n, q) => n + q[0], 0) / P.length, my = P.reduce((n, q) => n + q[1], 0) / P.length, m = 1 + 0.5 * Math.max(0, s - 0.06); g.save(); g.translate(mx + dx * d, my + dy * d + 300 * Math.max(0, s - 0.085) ** 2); g.rotate(w * (0.1 * outCubic(clamp(s / 0.045)) + 5 * Math.max(0, s - 0.085))); g.scale(m, m); g.translate(-mx, -my); g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.lineJoin = 'miter'; g.miterLimit = 3; g.strokeStyle = C.ink; g.lineWidth = 17 * z; g.stroke(); g.strokeStyle = C.cream; g.lineWidth = 8 * z; g.stroke(); g.clip(); Epic.show(g, B1); g.restore(); } }
      g.restore();
    }
    F.after = (u) => { if (calm()) return; const n = u >= T.cut ? T.cut : u >= T.two ? T.two + hold : u >= T.one ? T.one + hold : 9e9, s = u - n; if (s >= 0 && s < 0.3) jolt(Math.sin(s * 77) * 8 * J() * Math.exp(-s * 14), Math.cos(s * 90) * 14 * J() * Math.exp(-s * 14)); }; return F.roll();
  });

  // ================================================================ every frame
  /* The phone is turned in the middle of a film: the film goes on, only everything in it has another place. Their face is where it was on them */
  let before = null; function follow() {
    const v = V(), b = before; before = v; if (!b || b === v || !(b.side || v.side) || ['W', 'H', 'dpr', 'flip', 'cx', 's', 'grid', 'foot'].every((k) => b[k] === v[k])) return; const k = v.s / b.s, at = (p) => Object.assign({}, p, { x: v.cx + (p.x - b.cx) * k, y: v.desk + (p.y - b.desk) * k }), move = (f) => f && Object.assign(at(f), { w: f.w * k, h: f.h * k });
    if (seen) seen = { eyes: seen.eyes.map((e) => Object.assign(at(e), { r: e.r * k })), mouth: at(seen.mouth), chin: at(seen.chin), brow: at(seen.brow) }; films.forEach((f) => { if (f.turn) soft(f.turn, move); });
  }
  function draw(g, t, dt) {
    follow(); const F = films[0], mine = (mine0 = !!F && Go.covers); owe = mine ? dt : 0; painted = false; if (!F) { fresh = false; glass(); return; } F.step(dt); const f = films[0]; Stage.screen(g);
    if (f) { g.save(); try { f.paint(g, f, f.t, t); f.bad = 0; } catch (e) { painted = false; if (!f.bad++) console.error('BT.Go.' + f.how, e); for (let i = 0; i < 9; i++) g.restore(); } g.restore(); Stage.screen(g); if (f.after) soft(() => f.after(f.t)); if (f.bad > 5) f.end(); }      // (a picture that cannot be painted: them and the page, as they are, instead. Six of them and the film is over)
    /* the last picture of a film: they are in it, and the page, and nobody else has painted them */
    if (mine && !painted) { const c = f || F; g.save(); frame(g); part(g, c, 'room', t); part(g, c, 'who', t); g.restore(); page(g, c, t, true); top(g, c, t); } if (f && f.told && !(f.covers && f.covers(f.t)) && !f.cues.length && f.t > f.open + 0.3) { f.free(); films = films.filter((q) => q !== f); } if (H().late) soft(() => H().draw(air, t, 0)); fresh = false; glass();
  }
  const bare = () => { Ink.drop(rough); rough = null; Epic.free(); }; Ink.onWiped(() => { films.forEach((f) => f.wiped()); bare(); ruler = null; });
  const Go = (BT.Go = { play, theirs, down, out, draw, letters, wide, speed: 1, get covers() { const f = films[0]; return !!(f && f.covers && f.covers(f.t)); }, get hand() { return Go.covers; }, get busy() { return films.some((f) => !f.told); }, get film() { return films[0] || null; },
    rush() { const f = films[0]; if (!f || (f.told && !f.tap)) return; if (f.tap) return f.tap(); if (f.v < 2.6) f.v = 2.6; else f.end(); },
    /* somebody left: nothing is shown any more, and nobody is left waiting */
    clear() { const l = films; films = []; l.forEach((f) => f.free()); push = null; glass(); bare(); }, free() { Go.clear(); Epic.clear(); cards.sweep(); },
    /* a list of jobs for when nothing happens: what the next GO! would otherwise have to make in the middle of itself */
    ahead: () => Epic.ahead().concat([19, 20, 21, 22].flatMap((n) => [...FIG].map((c) => () => { card(c, Math.pow(1.25, n), NUM); }))) });
})(window.BT = window.BT || {});

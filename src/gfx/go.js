/* TIC TAC GO — BT.Go, the big moments: a GO! being counted and landing, three O's that hit you, a boss who gets up again, the final blow. docs/STAGE.md is the agreement.

     Go.play(events, stage)  Go.theirs(events, stage)  Go.down(events, stage)  Go.out(events, stage) -> Promise: the next thing may begin
     Go.draw(g, t, dt)    after everything else      Go.busy      Go.rush()  a tap: faster, a second one: to the end, nothing lost (in the final blow a tap is a stroke)      Go.clear()  the page is out of sight
     Go.covers   true: the room, them, their hand and the page are painted in here (Board.draw too), nobody else paints them. Hud.draw is asked before Go.draw as always, but it only remembers the time that has gone by (Hud.late): it is painted once, on top, when Go asks for it with dt 0
     Go.hand     true: their hand is in the film            Go.letters(g, str, x, y, size, color)  Go.wide(str, size)   the letters of the cover, cut out, for whoever needs a number that carries
     stage: { run, act: { s, must(mood, secs) }, boss, then, sfx(id, o), buzz(ms), hurry() -> bool, play(event) }      play: "this happens now": the page, the panel, their health, their face

   ONE CUT.  count (on the page and in the panel, everybody who adds something has his moment) · both boxes crash into one number, the light goes out: only their face, the line, the number · the X's are one stroke. It draws back
             and holds its breath · three frames of nothing but a hair of light · CONTACT on one frame: yellow falls out of the cut, the picture has slipped along it, squashed, and stands still · then what follows: the head flies,
             the ink flies on, the number, their health, nothing. No fades: whatever goes, closes like a cut. Big ones are a close-up, that is what grows: the camera, not the noise
   A CHAIN   goes on in the dark: what comes back is written, counted, and there is the next cut, in half the time, while the head is still flying. The number under their face climbs
   A film is one clock and pictures that are functions of it: so nothing waits for something that never comes, a tap only makes the clock faster, and nothing has to be cleaned up */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Knife = Ink.knife, Stage = BT.Stage, { TAU, clamp, lerp, outBack, outCubic, inCubic, rnd, canvas } = Ink, PI = Math.PI, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const C = { ink: '#14100f', cream: '#fffaf0', yellow: '#ffc914', blue: '#1729b4', deep: '#0b1470', red: '#d3231b', dim: '#4d4562' };
  const V = () => Stage.view, B = () => BT.Board || {}, H = () => BT.Hud || {}, calm = () => !!Stage.calm, soft = (f, ...a) => { try { return f && f(...a); } catch (e) { console.error('BT.Go', e); return undefined; } };
  const whole = (n) => BT.util.whole(n), calls = (k) => ((BT.Rules || {}).WORDS || {}).calls[k], ground = () => (calm() ? C.dim : C.yellow), lamp = (m) => { if (BT.Light) BT.Light.set(m); };      // less motion: nothing flashes, slips or shakes
  /* Across they sit at one side and the page lies beside them, and the glass is as wide as three phones. Upright a film is measured by the width of the phone. Here it is measured by them: K, how much larger they are than on a phone held upright (1 upright, whatever
     it is), so a stroke, a push and a number are to their face what they are there, and BIG is as wide as that phone would be. What goes over all of the glass (light, needles, close-ups) takes the glass itself. J: how far the glass itself is pushed about */
  const K = () => { const v = V(); return v.side ? v.s / 0.65 : 1; }, BIG = () => { const v = V(); return v.side ? 390 * K() : v.W; }, J = () => clamp(K(), 1, 2), FAR_OFF = () => { const v = V(); return v.side ? v.W + v.H : 1900; };
  const MORE = () => (V().side ? Math.ceil(44 * clamp(K(), 1, 2.5)) : 44); let films = [], owe = 0, painted = false, sofar = 0;
  /* two sheets every GO! needs, one for them and one for the moment of contact. They are made while nothing happens and stay as long as the page is in sight */
  const own = {}, sheetOf = (name, W, H) => { let c = own[name]; if (!c || c.width !== W || c.height !== H) { Ink.drop(c); c = own[name] = canvas(W, H); } return c; }, px = (n) => Math.ceil(n * V().dpr);

  // ================================================================ a film
  const OWN = { who: MORE, poster: () => 0 };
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
    wiped() { const l = this.trash || []; this.trash = null; Ink.drop(...l); this.sheets = this.taken = this.poster = this.shot = this.closeKey = this.big = null; }
    /* a canvas as large as the glass (or w x h of it), given back when the film is over */
    sheet(name, w = V().W, h = V().H) { const d = V().dpr, W = px(w), HH = px(h), all = (this.sheets = this.sheets || {}); let c = all[name]; if (name in OWN) c = all[name] = sheetOf(name, W, HH); else if (!c || c.width !== W || c.height !== HH) { c = all[name] = canvas(W, HH); (this.trash = this.trash || []).push(c); } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, HH); g.setTransform(d, 0, 0, d, 0, 0); return g; }
    /* and one that goes on beyond the edges: for a picture that is about to slip */
    wider() { const m = MORE(), g = this.sheet('who', V().W + m * 2, V().H + m * 2); g.translate(m, m); return g; }
  }
  /* make: puts a film together. It is handed only what really is an event, and whatever goes wrong while it does it, there is an answer */
  const film = (how, make) => (events, stage) => { const list = (events || []).filter(Boolean), F = new Film(stage, how, list); try { return make(F, list, F.stage) || F.done; } catch (e) { console.error('BT.Go.' + how, e); return F.fail(); } };
  const lay = (g, c, x = 0, y = 0) => { const d = V().dpr; g.drawImage(c.canvas || c, x, y, (c.canvas || c).width / d, (c.canvas || c).height / d); };

  // ================================================================ whoever sits there
  const castOf = (st) => { const D = (st.run || {}).duel, sc = D && D.foe && BT.Scenes && BT.Scenes[D.foe.subject]; return sc ? { sc, boss: st.boss === undefined ? !!D.foe.boss : !!st.boss, s: (st.act && st.act.s) || { mood: 'idle', moodT: 0, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 190 }, lift: 0, beat: 0, load: 0, flood: D.foe.boss ? 1 : 0 } } : null; };
  /* tips: their hand once more, for whoever has just painted the edge of the desk over it. Across its fingers reach over that edge and no further, as they do over the panel. near: the same hand under that edge, whole, so that the two are one picture */
  function part(g, F, what, t) { const c = F.cast, v = V(), tips = what === 'tips', whole = tips || what === 'near', f = c && c.sc[(c.boss ? { room: 'world', who: 'boss', hand: 'bossHand' } : { room: 'classroom', who: 'student', hand: 'studentHand' })[whole ? 'hand' : what]]; if (!f) return; g.save(); if (tips && v.side) { g.beginPath(); g.rect(-v.W, 0, 3 * v.W, v.lip[3]); g.clip(); } g.translate(v.cx, v.desk); g.scale(v.s, v.s); c.s.tips = whole; soft(() => f.call(c.sc, g, t, c.s)); c.s.tips = false; g.restore(); }
  const feels = (c, mood, moodT, hurt, more) => { if (c) Object.assign(c.s, { mood, moodT, hurt }, more); };
  /* Everybody tells BT.Doodles, in every frame, where his eyes, his mouth, his brow and his chin are. That is a face, from ear to ear and from the hair to the chin */
  let seen = null, fresh = false, probing = false;
  if (BT.Doodles) { const was = BT.Doodles.draw; BT.Doodles.draw = (g, t, f) => {
    if (f && f.eyes && f.eyes.length && !f.echo && (probing || g.canvas === Stage.canvas)) { const m = g.getTransform(), d = V().dpr, at = (x, y) => ({ x: (m.a * x + m.c * y + m.e) / d, y: (m.b * x + m.d * y + m.f) / d }), k = Math.hypot(m.a, m.b) / d; if (!fresh || f.eyes.length >= seen.eyes.length) { seen = { eyes: f.eyes.map((e) => Object.assign(at(e[0], e[1]), { r: e[2] * k })), mouth: at(...f.mouth), chin: at(...f.chin), brow: at(...f.brow) }; fresh = true; } }
    was(g, t, f); }; }
  function faceOf(a) {
    const v = V(); if (!a) return { x: v.cx, y: lerp(v.top, v.desk, 0.56), w: 150 * v.s / 0.62, h: 180 * v.s / 0.62 }; const E = a.eyes, x0 = Math.min(...E.map((e) => e.x - e.r)), x1 = Math.max(...E.map((e) => e.x + e.r)), h = Math.max(60, Math.hypot(a.chin.x - a.brow.x, a.chin.y - a.brow.y)) * 1.2, w = Math.max((x1 - x0) * 1.32, h * 0.72);
    return { x: E.length > 1 ? (x0 + x1) / 2 : (x0 + x1 + a.mouth.x) / 3, y: lerp(a.brow.y, a.chin.y, 0.42), w: E.length > 2 ? w : Math.min(w, h * 1.15), h };      // (more than two eyes: there are two of them)
  }

  // ================================================================ the ink
  /* one pull of a full brush, cut out with a knife. Along x, from -back to ahead: set down hard, all of its weight over the face, and at the end it tears into tongues. [how far 0..1, how far across -1..1, 1: a corner] */
  const TOP = [[0, -0.34, 1], [0.03, -0.8, 1], [0.15, -0.8], [0.36, -1.02], [0.56, -0.96], [0.74, -0.84], [0.88, -0.92], [1, -1.12, 1]], END = [[0.79, -0.44, 1], [0.6, -0.32, 1], [0.8, -0.24, 1], [0.955, -0.26, 1], [0.78, 0.06, 1], [0.56, 0.14, 1], [0.8, 0.24, 1], [0.985, 0.42, 1], [0.8, 0.52, 1], [0.66, 0.54, 1], [0.88, 1.04, 1]], LOW = [[0.68, 0.86], [0.5, 0.94, 1], [0.476, 0.7, 1], [0.43, 1, 1], [0.26, 0.96], [0.1, 0.84], [0.016, 0.62, 1], [0.036, 0.12, 1]];
  const kept = new Map(), grid = (v, n) => Math.max(n, Math.round(v / n) * n);
  /* they are cut in steps and stretched to the last bit, so that one that has been made ready while the counting went on is the one that lands */
  function blade(len, w, turn, seed, line = 1) {
    const L = grid(len, len > 260 ? 60 : 24), W = grid(w, 4), u = K(), key = [L, W, Math.round(turn * 8), seed, line, u > 1 ? u.toFixed(1) : ''].join(); let b = kept.get(key); if (b) return b; if (kept.size > 160) kept.clear(); turn = Math.round(turn * 8) / 8;
    const R = rnd(seed * 17 + 3), h = W / 2, up = Math.sin(0.95 - turn) < 0 ? -1 : 1, bow = (t) => -Math.sin(t * PI) * h * 0.26 * (seed % 2 ? up : -up * 0.6), P = (t, v, c) => { const T = clamp(t + (t > 0.02 && t < 0.98 ? R.range(-0.012, 0.012) : 0)); return `${(T * L).toFixed(1)},${(bow(T) + v * h * up).toFixed(1)}${c ? '!' : ''}`; }, S = (list) => list.map((p) => P(p[0], p[1] + (p[2] ? 0 : R.range(-0.05, 0.05)), p[2])).join(' '), o = { step: 3 };
    const heavy = clamp(W * 0.08, 3, 13 * Math.max(1, u)) * line, ring = { w: [heavy * 0.34, heavy], shade: 0.95 - turn, step: 3 }; b = { L, W };
    b.body = Knife.form(S(TOP.concat(END, LOW)), ring); b.sliver = Knife.form(S([[0.2, -1.42, 1], [0.42, -1.5], [0.62, -1.36, 1], [0.44, -1.36]]), { w: [heavy * 0.24, heavy * 0.6], shade: 0.95 - turn, step: 3 });
    b.dark = Knife.blot(S([[0.02, 0.42, 1], [0.13, 0.26], [0.3, 0.44], [0.43, 0.34, 1], [0.42, 0.46, 1], [0.56, 0.34], [0.72, 0.36, 1], [0.99, 0.4, 1], [0.9, 1.6, 1], [0.4, 1.8], [0, 1.4, 1]]), o);
    b.gleam = Knife.blot(S([[0.07, -0.56, 1], [0.2, -0.7], [0.36, -0.8], [0.5, -0.74, 1], [0.36, -0.62], [0.2, -0.54]]), o); b.spark = Knife.blot(S([[0.54, -0.74, 1], [0.6, -0.7, 1], [0.655, -0.58, 1], [0.57, -0.6, 1]]), o);
    [b.body.out, b.body.inn, b.body.mid, b.dark, b.gleam, b.spark].forEach((q) => q.p); kept.set(key, b); return b;
  }
  /* a stroke on the glass: c { cx, cy, a: turned, back, ahead, w, seed }. sy: how far it is open, 0 a hair .. 1, sx: how long, line: how heavy its contour is, sliver: what has come off beside it */
  function stroke(g, c, o = {}) {
    const sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy, len = c.back + c.ahead; if (sy <= 0.01 || sx <= 0.01) return; const b = blade(len, c.w, c.a, c.seed, o.line);
    g.save(); g.translate(c.cx + (o.dx || 0), c.cy + (o.dy || 0)); g.rotate(c.a); g.scale(sx * len / b.L, sy * c.w / b.W); g.translate(-c.back * b.L / len, 0); if (o.sliver) b.sliver.draw(g, C.blue, C.ink); b.body.draw(g, C.blue, C.ink); b.body.within(g, () => { b.dark.fill(g, C.deep); b.gleam.fill(g, C.cream); b.spark.fill(g, C.cream); }); g.restore();
  }
  const hair = (g, x0, y0, x1, y1, w, col) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2, mx = lerp(x0, x1, 0.45), my = lerp(y0, y1, 0.45); g.fillStyle = col; g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx + nx, my + ny); g.lineTo(x1, y1); g.lineTo(mx - nx, my - ny); g.closePath(); g.fill(); };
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

  // ================================================================ the light that falls out of a cut
  /* a band along the stroke, open 0..1, its edges torn into long teeth the way it went */
  function light(g, c, open, half, col, seed) {
    if (open <= 0.004) return; const v = V(), R = rnd(seed * 11 + 5), h = half * open, l = v.W + v.H; g.save(); g.translate(c.cx, c.cy); g.rotate(c.a); g.fillStyle = col; g.fillRect(-l, -h, l * 2, h * 2);
    g.beginPath(); for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const x = v.W * R.range(-0.7, 0.62), d = v.W * R.range(0.28, 0.6), k = h * R.range(0.06, 0.3), e = side * (h - 1.5); g.moveTo(x - d, e + side * k); g.lineTo(x, e - side * 2); g.lineTo(x + d * 0.3, e - side * 2); g.lineTo(x + d * 0.12, e + side * k * 0.12); g.closePath(); } g.fill(); g.restore();
  }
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
  const FREEZE = [0.06, 0.07, 0.085, 0.1, 0.12, 0.14], BREATH = [0.12, 0.13, 0.22, 0.34, 0.45, 0.54], AFTER = [0.4, 0.46, 0.58, 0.72, 0.82, 0.88], FAT = [44, 48, 56, 70, 96, 136, 160, 184], OPEN = [122, 140, 168, 215, 300, 420];
  const FAR = { h: -0.09, v: PI / 2 + 0.07, d: 0.72, a: PI - 0.72 }, SIGN = { h: [1, 0], v: [0, 1], d: [1, 1], a: [-1, 1] }, NEAR = { h: -0.13, v: PI / 2 + 0.06, d: 1.02, a: PI - 1.02 };      // how a line of the page cuts a face: seen from here, and from close by
  /* If the page lies on the right of them a line that lies flat comes from there: over the page and into their face, and not out of the edge of the glass on to the page */
  const turned = () => V().side && !V().flip, lean = (dir, near) => { const a = (near ? NEAR : FAR)[dir]; return dir === 'h' && turned() ? PI - a : a; };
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
  /* When what happens. All of it in seconds of the film. The links of a chain take 0.6 s and a little from blow to blow, and every one is a bit faster than the one before */
  function timing(L, at, hold) {
    if (L.flick) { L.at = L.fear = L.join = L.dark = L.leave = 0; L.strokes[0].u = L.first = L.last = 0.02; L.free = 0.08; L.gives = 0.1; L.end = 0.4; return; }
    const i = Math.max(L.i, L.k), k = i ? 0.6 * Math.pow(0.88, i - 1) : 1, T = L.tier, b = L.beats, n = (f) => Math.max(1, b.filter(f).length), step = clamp(0.4 / n((q) => q.x), 0.02, 0.07), press = clamp(0.3 / n((q) => !q.x && !q.who), 0.03, 0.08), moment = clamp(0.9 / n((q) => q.who), 0.09, 0.18), from = at + (i ? 0.01 : 0.05), most = i ? 0.3 * k : 0.95;
    let u = 0; b.forEach((q, j) => { if (q.who && j && !b[j - 1].who) u += 0.05; q.u = u; u += q.x ? step : q.who ? moment * (q.who > 1 ? 1.2 : 1) : press; }); const fit = Math.min(k, most / Math.max(u, 0.01)); b.forEach((q) => { q.u = from + q.u * fit; }); u = from + u * fit; L.at = at; L.fear = T > 1 && b.length ? (b.find((q) => !q.x) || b[0]).u : u;
    L.join = u + (0.04 + 0.014 * T) * k; L.dark = L.join + 0.11 * k; L.leave = L.dark + (i ? (0.05 + 0.012 * T) * k : BREATH[T]); L.first = L.leave + (i ? 0.034 : 0.05); const m = L.strokes.length, gap = Math.min(m > 4 ? 0.05 : m > 2 ? 0.085 : 0.12, i ? 0.2 / m : 9); L.strokes.forEach((s, j) => { s.u = L.first + j * gap; }); L.last = last(L.strokes).u; L.free = L.last + FREEZE[T]; L.gives = L.free + (L.more ? 0.05 : 0.13); L.end = L.free + (hold ? 0.34 : AFTER[T]);
    /* the cut does not stop, it lies down as an eight (Infinity Sign, src/gfx/feats.js): one more blow for every time round */
    if (L.laps > 0) { L.lap = clamp(0.38 - 0.05 * L.laps, 0.13, 0.3); L.round = L.gives + 0.03; L.end = L.round + L.lap * L.laps + (hold ? 0.3 : 0.26); }
    /* what comes back is written one after the other while the head is still flying, and then it is counted. If somebody shakes a tree for it, that takes its time */
    if (L.more) { const back = L.rest.filter((e) => e.t !== 'say' && e.t !== 'lit'), gone = back.length ? Math.min(0.045, 0.2 / back.length) : 0; L.back = gone; L.next = L.free + 0.1 + gone * back.length + 0.05 + (back.some((e) => e.t === 'feat') && !calm() ? 0.4 : 0); }
  }
  /* where on the glass a line of the page cuts: the way it lay on the page, through the face, as far from its middle as it was from the middle of the page. cam: seen from close by */
  function place(L, s, f, cam) {
    const v = V(), a = lean(s.dir, cam), x = Math.cos(a), y = Math.sin(a), m = [0, 1].map((i) => s.page.reduce((t, p) => t + (p[0][i ? 'y' : 'x'] + p[1][i ? 'y' : 'x']) / 2 / s.page.length, 0)), u = [(m[0] - v.x0 - v.grid / 2) / (v.grid / 2), (m[1] - v.y0 - v.grid / 2) / (v.grid / 2)], k = cam ? cam.z : 1, off = (u[0] * f.w * 0.42 * -y + (cam && s.dir === 'h' ? u[1] * 0.24 + 0.28 : u[1] * 0.34 + 0.15) * f.h * x) * k, X = cam ? cam.x : f.x, Y = cam ? cam.y : f.y, cx = X - y * off, cy = Y + x * off;
    let w = FAT[clamp(s.n, 0, 7)] * (1 + 0.05 * L.tier + 0.07 * Math.min(L.i, 4)) * (v.side ? clamp(f.h / 178 / K(), 0.78, 1.3) * K() * (v.short ? 1.3 : 1.15) : clamp(f.h / 178, 0.78, 1.3) * Math.min(1.5, v.W / 390)); if (cam) w = v.side ? Math.min(w * 1.4, v.H * (0.2 + 0.018 * s.n)) : Math.min(w, v.W * (0.23 + 0.018 * s.n)); w *= clamp(1.24 - 0.1 * L.strokes.length, 0.5, 1);
    /* it comes from beyond the edge of the glass and ends in a point that can be seen */
    const reach = (sx, sy, x0, y0, x1, y1) => Math.min(sx > 0 ? (x1 - cx) / sx : sx < 0 ? (x0 - cx) / sx : 1e9, sy > 0 ? (y1 - cy) / sy : sy < 0 ? (y0 - cy) / sy : 1e9), back = reach(-x, -y, -30, -34, v.W + 30, v.H) + 12 + w * 0.3, ahead = cam ? reach(x, y, 10, 0, v.W - 10, v.H - 60) : reach(x, y, 34, 0, v.W - 34, Math.min(v.H - 12, v.foot + ((s.dir === 'v' ? 60 : 20) + L.tier * 6) * K()));
    return { a, x, y, cx, cy, w, back: Math.max(60, back), ahead: Math.max(60, ahead), dir: s.dir, n: s.n, u: s.u, seed: 1 + ((L.i * 3 + s.i) % 5), i: s.i };
  }
  /* rest: their face as it was, struck: where the blow finds it (they lean away as they always do) */
  function aim(L, rest, struck) {
    const v = V(), [hx, , hw] = v.side ? v.hero : [0, 0, v.W]; L.struck = struck; struck = Object.assign({}, struck, { x: clamp(struck.x, hx + hw * 0.2, hx + hw * 0.8), y: clamp(struck.y, v.top + 20, v.foot - 10) }); const f = { x: lerp(rest.x, struck.x, 0.5), y: lerp(rest.y, struck.y, 0.5), w: rest.w, h: rest.h }, full = !calm() && (L.tier >= 5 || Math.max(...L.strokes.map((s) => s.n)) >= 5 || (L.i > 1 && L.tier > 2)), z = full ? Math.min(v.W * 0.78 / f.w, v.H * (v.side ? 0.7 : 0.5) / f.h) : 1 + 0.03 * L.tier + 0.03 * Math.min(4, L.i);
    /* across, the side of their window has to be off the glass: an arm that comes in from there would end in the middle of the picture */
    L.f = f; L.cam = full ? { full, z, fx: struck.x, fy: struck.y, x: v.side ? clamp((struck.x - hx) * z, v.W * 0.41, v.W / 2) : v.W / 2, y: v.side ? clamp(v.H * 0.9 - (v.desk - struck.y) * z, v.H * 0.42, v.H * 0.52) : clamp(v.H * 0.8 - (v.desk - struck.y) * z, v.H * 0.41, v.H * 0.54) } : { z, fx: f.x, fy: f.y, x: f.x, y: f.y }; L.cuts = L.strokes.map((s) => { const c = place(L, s, f, null); c.near = full ? place(L, s, f, L.cam) : c; return c; }); return L;
  }

  // ---------------------------------------------------------------- whoever is hit
  /* how they stand at u: pushed the way the stroke went, and back again, a little too far, and still. x, y: pushed, t: turned, s: flat */
  const REST = { x: 0, y: 0, t: 0, s: 0, a: 0 };
  function thrown(F, L, u) {
    while (L && (!L.cuts || u < L.first)) L = F.links[L.i - 1]; if (!L || calm()) return REST; const c = last(L.cuts), k = 0.62 + 0.13 * L.tier + 0.1 * Math.min(4, L.i), far = K(); let p = 12 * k, t = 0, s = 0.15 + 0.012 * L.tier;
    if (u >= L.free) { const v = u - L.free, e = Math.exp(-v * 7.5) * (L.more ? 1 : 1 - ease(L.end - 0.2, L.end, u)); p = (v < 0.05 ? lerp(12, 42, outCubic(v / 0.05)) : 42 * Math.exp(-(v - 0.05) * 7.5) * Math.cos((v - 0.05) * 14)) * k * (L.more ? 1 : 1 - ease(L.end - 0.2, L.end, u)); t = Math.sin(Math.min(v, 0.05) / 0.05 * PI / 2) * e * Math.cos(v * 17) * 0.085 * k; s = s * Math.exp(-v * 20) - 0.055 * k * e * Math.sin(v * 17); }
    p *= far; return { x: c.x * p, y: c.y * p * 0.7, t: t * (c.dir === 'v' ? 0.25 : Math.sign(c.x) || 1), s, a: c.a, f: L.f };
  }
  /* into their place: everything that is drawn after this sits on them */
  function pose(g, m, cam) {
    const base = V().desk + 30 * K(), f = m.f || { x: 0, y: 0 }; if (cam && !calm()) { g.translate(cam.x, cam.y); g.scale(cam.z, cam.z); g.translate(-cam.fx, -cam.fy); } if (!cam || !cam.full) g.translate(m.x, m.y); if (m.t) { g.translate(f.x, base); g.rotate(m.t); g.translate(-f.x, -base); }
    if (Math.abs(m.s) > 0.001) { if (Math.abs(Math.sin(m.a)) > 0.95) { g.translate(f.x, base); g.scale(1 + m.s * 0.7, 1 - m.s * 1.2); g.translate(-f.x, -base); } else { g.translate(f.x, f.y); g.rotate(m.a); g.scale(1 - m.s, 1 + m.s * 0.5); g.rotate(-m.a); g.translate(-f.x, -f.y); } }
  }
  /* the marks on them, wet: in the same place as the blow, only as big as a face. They come with the head, and close like a cut, one after the other. No more than three blows at once. before: only those of the links before that one, from: only that one and what comes after it */
  function wet(g, F, u, thin = 1, before = 1e9, from = 0) {
    if (!F.links.length) return; const end = F.hold ? 1e9 : last(F.links).end; for (const L of F.links) {
      if (!L.cuts || u < L.first || L.i >= before || L.i < from || F.links.some((q) => q.i > L.i + 2 && q.cuts && u >= q.free)) continue; const v = u - L.free, on = v <= 0 ? 0 : outCubic(v / 0.09), f = L.f, fat = f.h * (L.cuts.length > 2 ? 0.74 : 1);
      for (const c of L.cuts) { if (u < c.u) continue; const shut = clamp((u - end + (L.more ? 0.3 : 0.24) - c.i * 0.05) / 0.12), sx = lerp(1, clamp(Math.max(f.w, f.h) * 1.5 / (c.back + c.ahead), V().side ? 0.2 : 0.3, 0.8), on), sy = lerp(L.cam.full ? 0.9 : 1, clamp(fat * (0.165 + 0.012 * (c.n - 3)) / c.w, 0.2, 0.62), on) * (1 - inCubic(shut)) * (v > 0 ? thin : 1); stroke(g, c, { sx, sy, dx: c.x * on * c.ahead * 0.04, dy: c.y * on * c.ahead * 0.04 }); }
    }
  }
  /* Ink that flies on. It hangs in the air while the picture stands, and then it is off, the way the stroke went, and falls */
  function flying(g, L, c, v) {
    const R = rnd(c.seed * 101 + c.n), q = v > 0 ? c : c.near, m = K(), n = Math.max(2, Math.round((3 + L.tier + Math.min(4, L.i)) / Math.sqrt(L.cuts.length))), z = m * (0.72 + 0.12 * L.tier + 0.1 * (c.n - 3)) * (q === c ? 1 : 1.25), x0 = q.cx + q.x * q.ahead * 0.9, y0 = q.cy + q.y * q.ahead * 0.9;
    for (let i = 0; i < n; i++) { const s = ((i + R.range(0.15, 0.85)) / n - 0.5) * 1.15, a = q.a + s, d = R.range(-30, 58) * z, sp = R.range(620, 1300) * m * (1 - Math.abs(s) * 0.7), life = R.range(0.2, 0.42), size = R.range(8, 21) * z, e = clamp(v / life); if (e >= 1) continue; const go = sp * (1 - Math.exp(-v * 5)) / 5, vx = Math.cos(a) * sp * Math.exp(-v * 5), vy = Math.sin(a) * sp * Math.exp(-v * 5) + 1700 * m * v, w = size * (1 - e * e * e); bead(g, x0 + Math.cos(a) * (d + go) - q.y * s * q.w * 0.9, y0 + Math.sin(a) * (d + go) + q.x * s * q.w * 0.9 + 850 * m * v * v, v ? Math.atan2(vy, vx) : a, w * lerp(3.6, 2, e), w * 0.72, 1.8 + z); }
  }
  /* how far their clock is behind ours: it stands while the picture stands, and has caught up half a second later */
  const lag = (F, u) => F.links.reduce((l, L) => (L.cuts && u > L.first ? l + (Math.min(u, L.free) - L.first) * (1 - ease(L.free, L.free + 0.5, u)) : l), 0);
  /* what their face does. It is theirs again as soon as the film is over */
  function act(F, L, u) { const c = F.cast, P = u < L.leave ? F.links[L.i - 1] : L; if (!c) return; if (!P) { const q = L.strokes[0].page[0][1], v = V(); return feels(c, L.tier > 1 ? 'dread' : 'rattled', Math.max(0, u - L.fear), 0, { look: { x: (q.x - v.cx) / v.s, y: (q.y - v.desk) / v.s } }); } const e = u < P.first ? (u - P.leave) * 3 : 0.15 + Math.max(0, u - P.free), h = last(P.hits), foe = ((F.stage.run || {}).duel || {}).foe; if (h && foe && !c.boss) c.s.flood = Math.max(c.s.flood, clamp(1 - h.hp / foe.hpMax) || 0);      // (the blow brings the color)
    feels(c, 'hurt', e, clamp(1 - Math.max(0, u - P.free) * 1.9)); }

  // ---------------------------------------------------------------- on the page
  const NIGHT = [69, 61, 88], shade = (k) => `rgb(${NIGHT.map((v) => Math.round(255 + (v - 255) * k)).join()})`;
  /* the page as it lies there. dark 0..1: the light is out, but for what lies in the holes (strokes that are about to go). Across their hand lies on the desk in front of them, and never on the paper, and past the paper one sees what is behind it (round). hand: whether it is there; "alone": it is, and nobody behind it yet */
  function page(g, F, t, dark, holes, hand, round, shut) {
    const v = V(); if (hand && v.side) { g.save(); g.beginPath(); g.rect(...v.lip); g.clip(); part(g, F, hand === 'alone' ? 'tips' : 'hand', F.laid = t - lag(F, F.t)); g.restore(); } if (B().draw) soft(() => B().draw(g, t, owe)); owe = 0; Stage.screen(g); if (round && v.side) around(g, round, shut); if (B().over) soft(() => B().over(g, t)); Stage.screen(g);
    if (dark > 0) { g.save(); for (const s of holes || []) for (const [a, b] of s.page) { const l = Math.hypot(b.x - a.x, b.y - a.y), q = SIGN[s.dir], w = Math.hypot(...q), x = l ? (b.x - a.x) / l : q[0] / w, y = l ? (b.y - a.y) / l : q[1] / w, slant = Math.abs(x * y) > 0.1, e = a.size * (slant ? 0.62 : 0.5), h = a.size * (slant ? 0.37 : 0.49), p = (c, k, m) => [c.x + x * e * k - y * h * m, c.y + y * e * k + x * h * m]; g.beginPath(); g.rect(-60, 0, v.W + 120, v.H + 60); [p(a, -1, -1), p(b, 1, -1), p(b, 1, 1), p(a, -1, 1)].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.clip('evenodd'); } g.globalCompositeOperation = 'multiply'; g.fillStyle = shade(dark); if (v.side) { const S = B().state || { left: v.pl, right: v.pr }; g.fillRect(S.left - 1, v.pt - 4, S.right - S.left + 2, v.pb - v.pt + 8); } else g.fillRect(-60, v.desk - 2, v.W + 120, v.stripY - v.desk + 30); g.restore(); }
    if (hand && !v.side) part(g, F, hand === 'alone' ? 'tips' : 'hand', t - lag(F, F.t));
  }
  /* The X's lie down and are one stroke. It draws back, and holds its breath. What it leaves behind is a cut through the whole row, and through everything of theirs that stood on it: that is the page's (`clear`) */
  function lines(g, F, L, u) {
    if (u < L.join || u >= L.leave) return; const z0 = L.cells.length ? L.cells[0].size : 60;
    const j = clamp((u - L.join) / 0.05); if (j < 1) for (const c of L.cells) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.scale(1 + j * 0.5, 1 - j * 0.86); g.rotate(-c.a); token(g, 'X', z0, BT.Look.v(c.id)); g.restore(); }
    const o = outBack(clamp((u - L.join) / 0.07)), k = ease(L.leave - Math.min(0.26, (L.leave - L.join) * 0.7), L.leave, u);
    for (const s of L.paths) for (const [a, b] of s.page) { const l = Math.hypot(b.x - a.x, b.y - a.y), [x, y] = l ? [b.x - a.x, b.y - a.y] : SIGN[s.dir], d = l || 1, z = a.size, back = z * 0.17 * k; stroke(g, { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, a: Math.atan2(y, x), back: l / 2 + z * 0.52, ahead: l / 2 + z * 0.56, w: z * (0.5 + 0.03 * s.n), seed: 1 + s.n % 5 }, { sx: 1 - 0.05 * k, sy: o * (1 + 0.1 * k), line: 1.15, dx: -x / d * back, dy: -y / d * back }); }
  }
  const tail = (s) => (/,/.test(s) ? 1 : 0);      // a comma hangs lower than the figures, and across the edge of the glass is close
  const worthOf = (L) => { const v = V(), s = whole(L.go.damage), z = 100 + 6 * L.tier; return [s, v.short ? Math.min(z * v.z, Math.max(room1(v, 0.86) / wide(s, 1), Math.min(74 * v.z, v.W * 0.46 / wide(s, 1)))) : v.side ? Math.min(z * 1.5 * v.z, (v.W - 50) / wide(s, 1), (v.strip - v.safe.bottom) * (tail(s) ? 0.98 : 1.1)) : Math.min(z * v.z, (v.W - 50) / wide(s, 1), (v.strip - v.safe.bottom) * 0.72)]; }, STEPS = 6;
  /* on a phone that lies across the number is born between the two boxes, one above the other, and stays there, in the dark column beside the page. One that is too long for that goes on over the page */
  const room1 = (v, k = 1) => (v.W - v.pr - v.safe.right) * k, column = (v, w) => { const l = v.flip ? v.safe.left + 6 : v.pr + 4, r = v.flip ? v.pl - 4 : v.W - v.safe.right - 6, m = (l + r) / 2; return { x: v.flip ? Math.max(m, l + w / 2) : Math.min(m, r - w / 2), y: v.H * 0.46 }; };
  /* how large the number under their face is, and what it says on its way up (0..STEPS) */
  const sizeOf = (F, L) => { const w = V(); return Math.min((Math.max(...F.links.slice(0, L.i + 1).map((q) => [64, 72, 86, 102, 122, 142][q.tier])) + 8 * Math.min(5, L.i)) * (w.side ? K() * (w.short ? 1.15 : 0.95) : w.z), (w.side ? w.W * 0.72 : w.W - 44) / Math.max(0.1, wide(whole(L.total || L.sum), 1))); }, climb = (L, i) => whole(Math.round(lerp(L.k ? L.sum - L.go.damage : L.sum, L.sum, i / STEPS)));
  /* these numbers are cut out of card while there is still time for it: not when the blow lands */
  function cutOut(F, L) { const list = [[...worthOf(L), NUM]], z = sizeOf(F, L); for (let i = L.k ? 1 : STEPS; i <= STEPS; i++) list.push([climb(L, i), z, NUM]); cutAhead(F, L.at + 0.01, L.join, list); if (L.laps > 0) cutAhead(F, L.free + 0.03, L.round, [[FIG, z, NUM]]); }
  /* The boxes have crashed (the panel does that), and what comes out of it is one number. Then it is alone in the dark where the panel was, holds its breath with the line, and leaves with it */
  const alone = (L, u) => !L.flick && u >= L.dark && u < L.free + 0.1;
  function product(g, F, L, u) {
    const v = V(); if (L.flick) return; if (v.short) { if (alone(L, u)) { g.fillStyle = C.ink; g.fillRect(v.flip ? v.pr : -60, v.hero[3], (v.flip ? v.W - v.pr : v.pl) + 60, v.H); if (F.laid !== undefined) { g.save(); g.beginPath(); g.rect(v.hero[0], v.hero[3], v.hero[2], v.lip[3] - v.hero[3]); g.clip(); part(g, F, 'hand', F.laid); g.restore(); } } }      // the panel is gone, but the fingers that reach over the edge are not
    else if (u >= L.dark && u < L.free + 0.1) { g.fillStyle = C.ink; g.beginPath(); [[-3, -2], [v.W * 0.3, -5], [v.W * 0.62, -1.5], [v.W + 3, -6]].forEach(([x, y]) => g.lineTo(x, v.stripY + y)); g.lineTo(v.W + 3, v.H + 3); g.lineTo(-3, v.H + 3); g.closePath(); g.fill(); } const born = L.join + 0.05; if (u < born || u >= L.leave) return;
    const [s, z] = worthOf(L), low = v.strip - v.safe.bottom, grow = 1 + (0.03 + 0.012 * L.tier) * clamp((u - L.dark) / (L.leave - L.dark)), from = (H().spot && soft(() => H().spot('sum'))) || { x: v.W / 2, y: v.stripY + low / 2 }, k = clamp((u - born) / 0.08), e = outCubic(k), to = v.short ? column(v, wide(s, z) * grow) : { x: v.W / 2, y: v.stripY + low / 2 - (v.side ? tail(s) * z * 0.08 : 0) };
    const kx = lerp(Math.min(1.7, (v.short ? v.W * 0.5 : v.W - 16) / wide(s, z)), 1, e) * grow, half = Math.min(v.W / 2, wide(s, z) * kx / 2 + 6), x = lerp(from.x, to.x, e);      // it is born wide, and the boxes lie close to the edge of the glass: a long one keeps away from that from the first moment
    word(g, s, clamp(x, half, v.W - half), lerp(from.y, to.y, e), z, C.yellow, { fat: u < L.dark || v.short ? NUM : 0, kx, ky: lerp(0.3, 1, outBack(k)) * grow });
  }
  /* across it lands at their feet, on the edge of the desk, and what is wider than they are goes on in front of the page */
  const below = (v, z, w, k, s) => { const m = 12 + (v.flip ? v.safe.right : v.safe.left) + w * 0.54, c = v.cx; return { x: v.flip ? Math.min(c, v.W - m) : Math.max(c, m), y: Math.min(v.foot + z * k, v.H - v.safe.bottom - z * (0.5 + 0.1 * tail(s))) }; };
  /* What it was worth. It lands with the head, not with the stroke. In a chain it climbs: this is what they have got so far */
  function tally(g, F, u) {
    const L = F.links.filter((q) => u >= q.free + 0.02).pop(); if (!L || !L.cuts || (u >= last(F.links).end && !F.hold)) return; const w = V(), v = u - L.free - 0.02, round = L.laps > 0 ? clamp(Math.floor((u - L.round) / L.lap), 0, L.laps) : 0, s = round ? whole(L.sum + L.hits.slice(1, 1 + round).reduce((n, h) => n + (h.damage || 0), 0)) : climb(L, Math.ceil(clamp(v / 0.12) * STEPS)), z = sizeOf(F, L), k = clamp((round ? u - L.round - L.lap * round : v) / 0.07), shut = L.more || F.hold ? 0 : clamp((u - (L.end - 0.1)) / 0.09), c = last(L.cuts), big = Math.min(1.7, w.W * 1.08 / wide(whole(L.sum), z)), sw = (calm() ? 0 : Math.exp(-v * 9)) * K(), at = w.side ? below(w, z, Math.max(wide(whole(L.total || L.sum), z), wide(s, z) * lerp(big, 1, outCubic(k))), F.links.length > 1 ? 0.04 : 0.14, s) : { x: w.W / 2, y: w.desk + z * (F.links.length > 1 ? 0.04 : 0.14) };
    word(g, s, at.x + c.x * 16 * sw, at.y + c.y * 10 * sw, z, C.cream, { rot: -0.03, fat: NUM, kx: lerp(big, 1, outCubic(k)), ky: lerp(big, 1, outCubic(k)) * (1 - inCubic(shut)) });
  }
  /* it dies quickly, and goes the way of the stroke. The whole glass goes, whatever is on it */
  function shake(L, u) { if (!L.cuts || calm()) return; const v = u - L.free; if (v < 0 || v > 0.5) return; const e = (5 + 2.6 * L.tier + 2 * Math.min(4, L.i)) * J() * Math.exp(-v * 13), c = last(L.cuts), o = Math.cos(v * 95); jolt(c.x * e * o + Math.sin(v * 71) * e * 0.25, c.y * e * o + Math.cos(v * 83) * e * 0.25); }
  /* (the glass itself is moved, not what is painted on it: painting it a second time would be the most expensive thing in the most important moment) */
  let push = null, at = ''; const jolt = (x, y) => { push = [x, y]; };
  function glass() { const d = window.devicePixelRatio || 1, [x, y] = (push || [0, 0]).map((n) => Math.round(n * d) / d), to = x || y ? `translate(${x}px, ${y}px)` : ''; push = null; if (to !== at) Stage.canvas.style.transform = at = to; }

  // ---------------------------------------------------------------- the picture
  /* CONTACT: the light, them, cut in two, the edge of the desk. Painted once for every stroke that lands, and it stands still */
  const take = (F, L, u, t) => { if (F.taken === L.i) return; F.taken = L.i; const p = F.wider(), cam = L.cam; pose(p, thrown(F, L, u), cam); part(p, F, 'who', t); if (cam.full) part(p, F, 'near', t); wet(p, F, u, cam.full ? 0.34 : 1, L.i); };      // (their hand lies on the page, and that is painted by itself. From close by there is no page)
  function poster(F, L, u, t) {
    const v = V(), on = L.cuts.filter((c) => u >= c.u).length, key = L.i + '.' + on; if (F.poster === key) return F.sheets.poster; const c = L.cuts[on - 1].near, cam = L.cam, T = L.tier, i = Math.min(4, L.i);
    const split = (g, fn) => parted(g, c, (10 + 5 * T + 3 * i) * (cam.full ? 1.3 : 1) * K(), Math.min(c.w * 0.2, (5 + 2 * T) * K()), cam.full ? v.H : v.desk, fn, cam.full ? 0.5 : 1), fingers = (q) => { q.save(); pose(q, thrown(F, L, u), cam); part(q, F, 'tips', t); q.restore(); };
    take(F, L, u, t); const g = F.sheet('poster');
    if (calm()) { light(g, c, 1, OPEN[T] * K(), ground(), c.seed); lay(g, F.sheets.who, -MORE(), -MORE()); } else { light(g, c, 1, cam.full ? (v.side ? FAR_OFF() : 1400) : (OPEN[T] + 45 * i) * K(), ground(), c.seed); shards(g, c, T + i < 2 ? 0 : 2 + 2 * T + 2 * i, 1, c.seed); split(g, (q) => lay(q, F.sheets.who, -MORE(), -MORE())); }
    if (cam.full) { const edge = cam.y + (v.desk - cam.fy) * cam.z - 30 * K(); slab(g, edge); over(g, edge, (q) => split(q, fingers)); } F.poster = key; return F.sheets.poster;
  }
  const probe = canvas(8, 8).getContext('2d'), air = canvas(1, 1).getContext('2d');
  function paintGo(g, F, u, t) {
    let L = F.links[0]; for (const q of F.links) if (u >= q.at) L = q; const v = V(), P = F.links[L.i - 1], tt = t - lag(F, u); if (!F.covers(u)) { if (!F.told) { lines(g, F, L, u); product(g, F, L, u); } return; }
    act(F, L, u); painted = true; if (u >= L.leave && u < L.free) black(g);
    /* It is on its way: for three frames there is nothing on the glass but a hair of light. They are used for what will be needed when it lands: where their face will be then, in the next one their picture, in the last one the blow. So none of the four has much to do */
    if (u >= L.leave && u < L.first) {
      const then = tt + L.first - u; if (!L.cuts) { act(F, L, L.first - 1e-4); probe.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); probing = true; fresh = false; part(probe, F, 'who', then); probing = false; aim(L, F.rest, faceOf(fresh ? seen : null)); fresh = false; } else { act(F, L, L.first); if (F.taken !== L.i) take(F, L, L.first, then); else poster(F, L, L.first, then); } if (!L.cam.full) { page(g, F, t, L.flick ? 0 : 1); if (!v.short) product(g, F, L, u); } top(g, F, t, !L.flick);      // (the dark where the panel was stays, or the paper grows by a finger's width for these three frames)
      if (!calm()) { const c = L.cuts[0].near, k = (u - L.leave) / (L.first - L.leave), l = (c.back + c.ahead) * outCubic(k * 1.4 + 0.25); hair(g, c.cx - c.x * c.back, c.cy - c.y * c.back, c.cx - c.x * (c.back - l), c.cy - c.y * (c.back - l), (3 + 4 * k + L.tier) * J(), C.cream); } return;
    }
    if (u >= L.first && !L.cuts) aim(L, F.rest, F.rest);      // (somebody was in a hurry)
    if (u >= L.first && u < L.free) {
      const pic = poster(F, L, u, tt), full = L.cam.full; if (full) lay(g, pic); else { g.save(); g.beginPath(); g.rect(-60, -60, v.W + 120, v.side ? v.hero[3] + 60 : v.desk + 62); g.clip(); lay(g, pic); g.restore(); page(g, F, t, L.flick ? 0 : 1, null, true, () => lay(g, pic)); }
      if (!full && v.side) product(g, F, L, u); for (const c of L.cuts) if (u >= c.u) { stroke(g, c.near, { sliver: !full }); flying(g, L, c, 0); } top(g, F, t, full, alone(L, u)); if (!full && !v.side) product(g, F, L, u); return;      // (across the dark where the panel was comes first: a stroke that goes down ends in it, and its tongues are to be seen)
    }
    /* what falls out of the cut closes again as soon as the head flies. In a chain it stays open, and the next blow opens it further. But whoever is finished stays in the light */
    const hit = u >= L.free ? L : P, c = hit && hit.cuts ? last(hit.cuts) : null, stay = !!hit && (hit.more || F.hold), open = !c ? 0 : u < L.leave ? 0.62 : stay ? lerp(1, 0.62, outCubic((u - L.free) / 0.12)) : 1 - ease(L.free + 0.02, L.free + 0.15, u);
    const shine = () => { if (open > 0) light(g, c, open, (OPEN[hit.tier] + 45 * Math.min(4, hit.i)) * K(), ground(), c.seed); };
    behind(g, () => { black(g); if (c && !stay) { g.save(); frame(g); part(g, F, 'room', tt); g.restore(); } shine(); g.save(); if (open <= 0) frame(g); pose(g, thrown(F, L, u)); part(g, F, 'who', tt); wet(g, F, u); g.restore(); });
    const wake = stay || !c ? 0 : clamp((u - (L.end - 0.16)) / 0.16), dark = !L.flick && (u >= L.dark || !!P); page(g, F, t, dark ? 1 - wake : 0, u < L.leave ? L.paths : null, true, open > 0 ? shine : null, !alone(L, u)); lines(g, F, L, u); top(g, F, t, false, alone(L, u)); product(g, F, L, u);
    if (v.side && hit === L && alone(L, u)) { g.save(); pose(g, thrown(F, L, u)); wet(g, F, u, 1, 1e9, L.i); g.restore(); }      // across the stroke is longer than their window until it has shrunk on to the face: so long it lies over the page and over the dark, and is not cut off along their edges
    for (const q of F.links) if (q.cuts && u >= q.free && u < q.free + 0.45) for (const k of q.cuts) flying(g, q, k, u - q.free); if (hit === L && L.laps > 0 && L.f && BT.Feats) BT.Feats.loop(g, calm() ? (u > L.round ? 0.98 : 0) : Math.min(L.laps, (u - L.round) / L.lap), v.side ? { x: v.cx, y: clamp(L.f.y, v.top + BIG() * 0.24, v.foot - BIG() * 0.16), w: Math.min(BIG(), v.hero[2]) * 0.92 } : { x: v.W / 2, y: clamp(L.f.y, v.top + v.W * 0.24, v.desk - v.W * 0.16), w: v.W * 0.92 }, F.hold ? 1 : 1 - ease(L.end - 0.2, L.end - 0.04, u)); tally(g, F, u); if (hit) shake(hit, u);
  }
  /* the head and the panel, on top of what we have painted. head: only the bar with their name. alone: across the number is all there is of the panel (upright it is painted over, but here GO! stands half on the page, and beside it). 2: only the buttons are gone, on a phone, where the light comes in */
  function top(g, F, t, head, alone) { if (!H().draw) return; const v = V(); g.save(); if (alone && !head && v.side) { g.beginPath(); g.rect(-9, -9, v.W + 18, v.top + 11); g.rect(v.hero[0], v.top + 2, v.hero[2], (alone > 1 ? v.H : v.stripY - 12 * v.z) - v.top - 2); g.clip(); } if (head) { g.beginPath(); g.rect(-9, -9, v.W + 18, v.top + 11); g.clip(); } soft(() => H().draw(g, t, 0)); g.restore(); Stage.screen(g); }

  // ---------------------------------------------------------------- and all of it in its order
  const play = film('play', (F, events, stage) => {
    const links = F.links, before = [], hold = (F.hold = stage.then === 'win' || stage.then === 'phase'), link = (go, flick) => { const L = { i: links.length, k: go.k || 0, said: go, go: Object.assign({}, go, { ink: go.ink || 0, press: go.press || 0, damage: go.damage || 0, parts: (go.parts || []).filter(Boolean), lines: (go.lines || []).filter((l) => l && l.cells && l.cells.length) }), flick, clear: null, hits: [], rest: [] }; links.push(L); return L; }; let L = null, sum = 0, at = 0;
    /* a hit that nobody has counted (a knickknack hits back): one flick of the brush, in full light, over in a third of a second */
    const lone = events.some((e) => e.t === 'go') ? [] : events.filter((e) => e.t === 'hit'); if (lone.length) L = link({ damage: lone.reduce((n, e) => n + (e.damage || 0), 0), parts: [], lines: [] }, true);
    for (const e of events) { if (e.t === 'go') L = link(e); else if (!L) before.push(e); else if (e.t === 'clear' && e.who !== 'O' && !L.clear) L.clear = e; else (e.t === 'hit' ? L.hits : L.rest).push(e); }
    if (!links.length) { F.settle(); return F.done; }
    before.forEach((e) => { F.at(at, () => F.tell(e)); at += e.t === 'mark' ? 0.12 : 0.08; }); if (!lone) lamp('go'); if (links[0].k) sum = sofar;      // a boss has got up again in the middle of a chain
    F.rest = faceOf(seen); F.covers = (u) => u >= links[0].dark && (!F.told || hold); F.paint = paintGo;
    /* the phone has been turned: the lines are somewhere else on the glass now, and so is the face. What time it is stays as it was */
    F.turn = (move) => { F.rest = move(F.rest); links.forEach((L) => { const u = L.strokes.map((s) => s.u); L.trace(); L.strokes.forEach((s, i) => { s.u = u[i]; }); if (L.cuts) aim(L, F.rest, move(L.struck)); }); F.poster = F.taken = null; };
    for (const L of links) {
      const go = L.go, k = L.k, gone = (L.clear && L.clear.cells) || [], now = { ink: go.ink, press: go.press, damage: go.damage, k }; L.more = L.i < links.length - 1; L.sum = sum += go.damage; const eight = L.rest.find((e) => e.t === 'feat' && e.id === 'infinitySign'); L.laps = eight ? Math.min(eight.n || 0, L.hits.length - 1) : 0; L.total = L.sum + L.hits.slice(1).reduce((n, h) => n + (L.laps > 0 ? h.damage || 0 : 0), 0); L.tier = clamp(L.hits.length ? L.hits[0].tier | 0 : 0, 0, 5); L.beats = score(go);
      /* its strokes on the page, all of them, and on the face, no more than eight */
      L.trace = () => {
        if (!L.flick) L.paths = [].concat(...go.lines.map((l) => strokesOf(F, l))); if (L.flick || !L.paths.length) { const v = V(), m = { x: v.side ? v.pcx : v.cx, y: v.y0 + v.grid / 2, size: 60 }; L.paths = [{ dir: go.damage % 2 ? 'd' : 'a', page: [[m, m]], n: 3 }]; } L.strokes = L.paths.length > 8 ? L.paths.slice().sort((a, b) => b.n - a.n).slice(0, 8) : L.paths; L.strokes.forEach((s, i) => { s.i = i; });
        L.cells = gone.map((c) => { const j = go.lines.findIndex((q) => q.cells.some((e) => e.r === c.r && e.c === c.c)), [a, b] = j < 0 ? [] : strokesOf(F, go.lines[j])[0].page[0]; return Object.assign({ id: c.id, a: a ? Math.atan2(b.y - a.y, b.x - a.x) : 0 }, cell(F, c.r, c.c)); });
      }; L.trace(); timing(L, at, hold && !L.more); at = L.next;

      if (!L.flick) {
        cutOut(F, L); F.at(L.at, () => F.tell(L.said)); if (!k) F.sound(L.at, 'go_press').at(L.fear, () => F.feel(L.tier > 1 ? 'dread' : 'rattled', 4)); let step = 0, line = -1;
        L.beats.forEach((q, i) => { if (q.p.line !== line) { line = q.p.line; step = 0; } const n = step++; F.at(q.u, () => { if (B().count) q.all.forEach((p) => { if (p.r !== undefined) B().count(p); }); count({ ink: q.ink, press: q.press, damage: Math.round(q.ink * q.press), stage: q.p.ink ? 'ink' : 'press', part: q.p, k }); }).sound(q.u, ...(q.x ? ['go_ink', { line, wet: q.p.soak | 0, k, step: n }] : q.who ? ['go_knack', { what: q.p.xpress ? 2 : q.p.ink ? 0 : 1, k, lag: Math.max(0, Math.min(0.16, (L.beats[i + 1] ? L.beats[i + 1].u + 0.1 : L.join) - q.u - 0.02)) }] : ['go_stamp', { len: q.p.len, wet: !!q.p.soaked, line, k }])); });      // lag: what somebody adds is in the air until then
        /* the X's lie down. What will be needed in the frame of contact is made ready now, while nothing moves */
        F.at(L.join, () => { if (B().hide) B().hide(gone); count(Object.assign({ stage: 'slam' }, now)); F.wider(); F.sheet('poster'); L.strokes.forEach((s) => { const c = place(L, s, F.rest, null); blade(c.back + c.ahead, c.w, c.a, c.seed); }); }).sound(L.join, 'go_crash', { tier: L.tier, k }).sound(L.dark, 'hush', { secs: L.first - L.dark, tier: L.tier }).at(L.dark + 0.02, () => { count(Object.assign({ stage: 'gone' }, now)); lamp('hit'); });
      }
      if (!L.i) F.at(L.dark - 1e-4, () => { F.rest = faceOf(seen); }); if (L.clear) F.at(L.leave, () => F.tell(L.clear));
      L.strokes.forEach((s) => F.at(s.u, () => { if (stage.buzz) stage.buzz(14 + L.tier * 9); }).sound(s.u, 'go_cut', { tier: L.tier, k, i: s.i, of: L.strokes.length, more: L.more, ends: hold && !L.more, flick: L.flick })); if (!L.flick) F.sound(L.free + 0.02, 'go_number', { tier: L.tier, k, more: L.more }); L.hits.forEach((h, i) => { const u = i && L.laps > 0 ? L.round + L.lap * i : L.gives + i * 0.12; F.at(u, () => { F.tell(h); if (i && L.laps > 0 && stage.shake) stage.shake(0.3); }); if (i && L.laps > 0) F.sound(u, 'go_cut', { tier: Math.min(2, L.tier), k: Math.min(4, i), i: 0, of: 1, more: false, ends: false, flick: true }); });
      /* what comes back, and what else has happened. After the last blow it waits until the light comes back */
      let w = L.more ? L.free + 0.07 : Math.max(L.free + 0.16, L.end - 0.16); L.rest.forEach((e) => { F.at(L.more ? (e.t === 'lit' ? L.next - 0.03 : w) : Math.min(w, L.end - 0.004), () => F.tell(e)); w += L.more ? L.back : e.t === 'mark' ? 0.055 : 0.02; });
    }
    /* the page is in the light again, and what the strokes have run over is seen to be wet */
    if (!lone.length && !hold) { const S = [].concat(...links.map((L) => (L.clear ? L.clear.soaks || [] : []))), deep = S.filter((c) => c.n > 1).length; if (S.length) F.sound(last(links).end - 0.12, 'soak', { n: Math.min(4, S.length), deep, gap: 0.04, vol: 0.8, pan: -0.4, to: 0.4 }); }
    if (events.some((e) => e.t === 'reel')) F.sound(last(links).free + 0.17, 'go_reel');
    sofar = sum; F.open = last(links).end; if (!hold && !lone) F.at(F.open - 0.16, () => lamp('write')); return F.roll();
  });
  const count = (o) => { if (H().count) soft(() => H().count(o)); };

  // ================================================================ three O's: they hit you
  /* One after the other they jump, run together and are one. It ducks, it comes out of the page straight at the glass, and for a moment you see nothing but it, and through its hole whoever has done that to you. Then it falls on your heart */
  const HOLE = 0.19;      // how wide the hole of an O is (half of it)
  const theirs = film('theirs', (F, events, stage) => {
    const his = events.find((e) => e.t === 'his') || { lines: [], hearts: 0 }, gone = events.find((e) => e.t === 'clear' && e.who === 'O'), seenAt = new Set(), all = ((gone && gone.cells) || [].concat(...(his.lines || []).map((l) => (l && l.cells) || []))).filter((c) => { if (!c) return false; const k = c.r + ',' + c.c, n = !seenAt.has(k); seenAt.add(k); return n; }).map((c) => Object.assign({ r: c.r, c: c.c, id: c.id, v: BT.Look.v(c.id || 0) }, cell(F, c.r, c.c)));
    if (!all.length) { F.settle(); return F.done; } let v = V(); const n = all.length, step = Math.min(0.06, 0.24 / n), run = 0.05 + n * step + 0.06, one = run + 0.09, up = one + 0.07, hit = up + 0.1, off = hit + 0.1, home = off + 0.14; let size, mid, zoom;
    const place = () => { v = V(); const z = BIG() / 390; size = all[0].size; mid = { x: all.reduce((a, c) => a + c.x / n, 0), y: all.reduce((a, c) => a + c.y / n, 0) }; zoom = Math.min(2.2 * BIG(), 116 * z / HOLE); }, heart = () => { const q = H().spot && soft(() => H().spot('hearts')); return q ? { x: q.x, y: q.y, w: q.w || 50 } : { x: 36 * v.z, y: v.stripY + 104 * v.z, w: 50 }; };
    lamp('theirs'); F.at(0, () => F.tell(his)).at(0.03, () => { if (B().hide) B().hide(all); }); all.forEach((c, i) => F.sound(0.05 + i * step, 'go_o', { step: i, of: n })); F.sound(up, 'go_fly', { tier: 2 }).sound(hit, 'go_glass').at(hit, () => { if (stage.buzz) stage.buzz(40); });
    F.at(one, () => { if (gone) F.tell(gone); }); let w = home + 0.02; events.forEach((e) => { if (e === his || e === gone) return; if (e.t === 'hurt') F.at(home, () => F.tell(e)); else F.at((w += 0.02), () => F.tell(e)); }); F.open = Math.max(home + 0.2, w + 0.04); F.covers = () => false;
    /* the big one is painted once, as large as it will be */
    const big = (s) => { const d = Math.min(v.dpr, 1.6), px = Math.ceil(s * 1.2 * d); if (!F.big) { F.big = canvas(px, px); (F.trash = F.trash || []).push(F.big); const q = F.big.getContext('2d'); q.translate(px / 2, px / 2); q.scale(s * d / 100, s * d / 100); BT.Look.art.O(q, { v: all[0].v, k: 1, px: s }); } return F.big; }, ring = (g, x, y, s, sx = 1, sy = 1) => { const c = big(zoom), k = s * 1.2; g.save(); g.translate(x, y); g.scale(sx, sy); g.drawImage(c, -k / 2, -k / 2, k, k); g.restore(); };
    place(); F.turn = () => { all.forEach((c) => Object.assign(c, cell(F, c.r, c.c))); place(); F.big = null; big(zoom); };
    big(zoom); F.paint = (g, F, u) => {
      if (u < 0.03 || u >= home) return; const f = faceOf(seen), X = v.side ? v.cx + (f.x - v.cx) * 0.6 : v.W / 2 + (f.x - v.W / 2) * 0.6, Y = f.y + f.h * 0.06, still = calm();
      if (u < one) { for (let i = 0; i < n; i++) { const c = all[i], a = u - 0.05 - i * step, h = a < 0 ? 0 : Math.sin(clamp(a / 0.13) * PI), e = Math.pow(clamp((u - run) / (one - run)), 2.4), x = lerp(c.x, mid.x, e), y = lerp(c.y, mid.y, e) - h * size * 0.16; g.save(); g.translate(x, y); g.scale(1 + 0.16 * h, 1 + 0.16 * h); token(g, 'O', size, c.v); g.restore(); } return; }
      if (u < up) { const k = clamp((u - one) / (up - one)), s = size * lerp(1.42, 1.16, k); ring(g, mid.x, mid.y + size * 0.05 * k, s, 1 + 0.16 * k, 1 - 0.16 * k); return; }
      if (u < hit) { const k = clamp((u - up) / (hit - up)), e = Math.pow(k, 2.6); if (still) return ring(g, mid.x, mid.y, size * 1.2); ring(g, lerp(mid.x, X, k * k), lerp(mid.y, Y, k), lerp(size * 1.3, zoom, e)); return; }
      if (u < off) { if (still) return ring(g, mid.x, mid.y, size * 1.2); const r = zoom * 0.33; g.fillStyle = C.ink; g.beginPath(); g.rect(-60, -60, v.W + 120, v.H + 120); g.ellipse(X, Y, r, r, 0, 0, TAU, true); g.fill(); g.fillRect(-60, -60, v.W + 120, v.top + 60 + (v.short ? 40 : 22) * v.z); if (v.side) g.fillRect(-60, v.hero[3], v.W + 120, v.H); needles(g, X, Y, 40, zoom * 0.34, 5, C.red, v.side ? 2.2 : 1.6); ring(g, X, Y, zoom); return; }
      const k = clamp((u - off) / (home - off)), e = Math.pow(k, 1.7), h = heart(); ring(g, lerp(still ? mid.x : X, h.x, e), lerp(still ? mid.y : Y, h.y, Math.pow(k, 2.2)), lerp(still ? size * 1.2 : zoom, h.w * 0.9, Math.pow(k, 0.55)));
    };
    F.after = (u) => { const t = u - hit, s = u - home; if (!calm()) { if (t >= 0.1 && t < 0.3) jolt(Math.sin(t * 90) * 9 * J() * Math.exp(-(t - 0.1) * 16), Math.cos(t * 80) * 13 * J() * Math.exp(-(t - 0.1) * 16)); else if (s >= 0 && s < 0.25) jolt(0, Math.cos(s * 80) * 7 * J() * Math.exp(-s * 18)); } }; return F.roll();
  });

  // ================================================================ a boss gets up again
  /* The blow has landed and there is nobody left to see. Half a second of an empty desk, long enough to believe it. Then a hand comes down on the edge of the page, and there he is again: bigger, worse, and in front of all of his own light */
  const down = film('down', (F, events, stage) => {
    /* was: the blow before it, if there was one. A round may also end without one, or right after another round, and then there is no ink on them */
    const was = films[0]; let v = V(), z = BIG() / 390; const e0 = events.find((e) => e.t === 'phase') || { n: 2 }, foe = ((stage.run || {}).duel || {}).foe || {}, all = e0.solo ? 1 : ((BT.Rules.TUNING.rounds[foe.subject] || [0]).length), n = e0.n || 2, rage = clamp((n - 1) / all); let f = was && was.rest ? was.rest : faceOf(seen); const links = was ? was.links : [], text = e0.solo || !calls('round') ? '' : BT.Rules.WORDS.put(calls('round'), { n });
    const sc = F.cast && F.cast.boss && rage >= 1 ? F.cast.sc : {}, pry = sc.pry || null, wait = pry ? pry.burst : 0;       // the last round of the Raven: he comes up with his bill shut, and somebody opens it from inside. Only then is it round two
    const go = 0.08, fall = 0.26, slap = 0.56, rises = 0.76, up = rises + wait, shut = up + 0.52, end = up + 0.84; let c0, up1, base, size, tall; const since = F.cast ? F.cast.s.moodT : 0; F.own = true; F.covers = (u) => !F.told; F.rest = f;
    F.sound(0.04, 'go_fall').sound(slap, 'arm_slam').at(slap, () => { if (stage.buzz) stage.buzz(20); }).sound(up, 'go_up'); if (pry) (pry.sounds || []).forEach(([t, id, o]) => F.sound(rises + t, id, o)); F.at(up - 0.01, () => { F.tell(e0); if (stage.buzz) stage.buzz([30, 40, 90]); }); let w = up + 0.3; events.forEach((e) => { if (e !== e0) F.at(e.t === 'say' ? shut : Math.min((w += e.t === 'mark' ? 0.06 : 0.03), end - 0.01), () => F.tell(e)); }); F.at(shut + 0.1, () => lamp('write')); F.open = end;
    /* the words are cut out while nobody sits there */
    /* across the light goes round the page as well, and the words are as wide as the page and they together */
    const place = () => {
      v = V(); z = BIG() / 390; c0 = links.length && last(links).cuts ? last(last(links).cuts) : { a: -0.09, x: 1, y: 0, cx: f.x, cy: f.y, seed: 2, dir: 'h' }; up1 = { a: -PI / 2 + 0.04, x: 0, y: -1, cx: f.x, cy: f.y, seed: 3, dir: 'v' }; base = v.desk + 30 * K(); size = !text ? 0 : v.side ? Math.min(v.H * 0.25, v.W * 0.64 / wide(text, 1)) : Math.min(84 * z, (BIG() - 70 * z) / wide(text, 1)); tall = v.desk - v.top;
    }; place(); F.turn = (move) => { F.rest = f = move(f); if (was && was.turn) was.turn(move); place(); }; cutAhead(F, fall + 0.02, slap - 0.03, [[text, size, 0.12]]);
    F.paint = (g, F, u, t) => {
      const c = F.cast; painted = true; const gone = u >= fall && u < rises, big = !calm() && u >= up, tug = pry && u >= rises && u < up ? (u - rises) / wait : 0, k = !big ? 1 + 0.16 * tug * (calm() ? 0 : 1) : u < shut ? lerp(1.34, 1.24, outCubic((u - up) / 0.4)) : lerp(1.24, 1, ease(shut, end, u)), rise = u < rises ? 0 : calm() ? 1 : outBack(clamp((u - rises) / 0.11)), open = !big ? 0 : u < shut ? 1 : 1 - ease(shut, shut + 0.16, u), lampK = 1 - clamp((u - (end - 0.2)) / 0.2);
      if (c) { const eyes = { enraged: pry ? 0.5 + 0.5 * clamp((u - rises) / pry.secs, 0.0002, 1) : rage, look: { x: 0, y: 190 } }; if (u < rises) feels(c, 'hurt', since + u, 0); else if (u < up) feels(c, 'windup', u - rises, 0, eyes); else feels(c, 'roar', u - up, 0, eyes); }
      const glow = () => { if (open > 0) { light(g, up1, open, v.W, C.red, 7); g.save(); g.beginPath(); g.rect(f.x - v.W * open, -60, v.W * 2 * open, v.H + 120); g.clip(); needles(g, f.x, f.y, 26, 150 * z, 9, C.ink, 2.4 * open); g.restore(); } if (!gone && u < 0.12) light(g, c0, 1 - u / 0.12, 220 * K(), ground(), c0.seed); };
      behind(g, () => { black(g); if (u >= shut || (calm() && u >= up)) { g.save(); frame(g); part(g, F, 'room', t); g.restore(); } glow();
      if (!gone) { g.save(); if (u >= fall && open <= 0) frame(g); if (u < fall) { const q = Math.max(0, u - go) / (fall - go); g.translate(f.x, base); g.rotate(0.14 * q * q); g.translate(-f.x, -base + (tall + 90 * K()) * q * q); part(g, F, 'who', t); if (u >= go) part(g, F, 'hand', t); if (links.length) wet(g, was, was.t + u); } else { const sill = tug ? base : f.y; g.translate(f.x, sill + (1 - rise) * tall); g.scale(k, k); g.translate(-f.x, -sill); part(g, F, 'who', t); } g.restore(); } });
      page(g, F, t, lampK, null, u >= slap && u < rises ? 'alone' : u < go || u >= slap, open > 0 || u < 0.12 ? glow : null, !(open > 0)); top(g, F, t, false, v.short && open > 0 ? 2 : 0);
      if (text && u >= up + 0.16) { const q = u - up - 0.16, p = clamp(q / 0.07), off = clamp((u - shut - 0.04) / 0.09), s = size, tall = lerp(2.2, 1, outCubic(p)); word(g, text, v.W / 2, v.side ? v.H - v.safe.bottom * 0.6 - s * (0.62 + 0.4 * (tall - 1)) : v.desk + s * 0.62, s, C.cream, { fat: 0.12, rot: -0.03, kx: lerp(1.2, 1, outCubic(p)), ky: tall * (1 - inCubic(off)) }); }      // (across it stands at the lower edge of the glass: it stretches upwards from there)
    };
    F.after = (u) => { if (calm()) return; const a = u - slap, b = u - up; if (b >= 0 && b < 0.5) jolt(Math.sin(b * 71) * 12 * J() * Math.exp(-b * 9), Math.cos(b * 90) * 15 * J() * Math.exp(-b * 9)); else if (a >= 0 && a < 0.15) jolt(0, Math.cos(a * 90) * 7 * J() * Math.exp(-a * 20)); }; return F.roll();
  });

  // ================================================================ the final blow
  /* Everything stops. Close by, in the dark: they see it coming. TIC. TAC. The X of the game, right across their face. Then nothing at all for half a second. And the X was a cut: the picture falls into four pieces, GO! stands behind it, and they leave the way only they do.
     Two taps give the two strokes, a third one breaks the silence. Without them all of it comes by itself */
  const SAID = { after: 0.1, vol: 1.2 }, HALF = 0.5, HAND = 0;      // where the first stroke of an X is finished, and which of the five X's it is, by who has drawn it
  /* A face ends at the brow (faceOf), a head does not: hair goes on above it, a hat, a crown. Close by that much more, in heights of the face, belongs to it, or the glass would cut it off */
  const ABOVE = { eddie: 0.3, myth: 0.34, music: 0.36, literature: 0.34, biology: 0.3, math: 0.26, gym: 0.26 }, headOf = (F) => { const D = (F.stage.run || {}).duel, f = D && D.foe; return (f && f.boss && ABOVE[f.subject]) || 0.2; };
  const out = film('out', (F, events, stage) => {
    const was = films[0]; let v, z, cx, cy, close, S, D1, D2, f = was && was.rest ? was.rest : faceOf(seen), struck = (was && was.links.length && last(was.links).f) || f; const up = headOf(F); F.own = true; F.covers = () => true; F.rest = f;
    const T = (F.T = { one: 0.6, two: 1.05, cut: 1.74 }), hold = 0.12, HUSH = 0.1, SWING = 0.075;
    /* Upright the X is as wide as the glass, and TIC and TAC stand under it, one in the place of the other. Across it is as high as the glass, and they stand on both sides of it */
    const place = () => {
      v = V(); cx = v.W * 0.5; cy = v.H * (v.side ? 0.45 : 0.43); close = Math.min(v.W * 0.96 / (f.w * (v.side ? 1 : 1.3)), v.H * (v.side ? 0.7 : 0.6) / (f.h * (1 + up))); S = Math.min(v.W * 1.36, v.H * (v.side ? 0.92 : 0.8)); z = v.side ? S / 530 : v.W / 390;
      D1 = { a: PI / 4, x: 0.707, y: 0.707, cx, cy, dir: 'd', seed: 4, w: S * 0.22 }; D2 = { a: PI * 0.75, x: -0.707, y: 0.707, cx, cy, dir: 'a', seed: 3, w: S * 0.22 };
    }; place(); F.turn = (move) => { if (was && was.turn) was.turn(move); F.rest = f = move(f); struck = move(struck); place(); if (F.sheets) F.sheets.x1 = F.sheets.x2 = null; F.shot = F.closeKey = null; }; T.end = T.cut + 1.05; F.open = 60;
    /* how large TIC and TAC are, and GO! */
    const beside = () => cx - S * 0.4 - Math.max(v.safe.left, v.safe.right), ticks = (w) => (v.side ? clamp(beside() / wide(w, 1) * 0.86, v.H * 0.2, v.H * 0.32) : Math.min(150 * z, v.H * 0.2)), loud = () => (v.side ? v.H * 0.44 : Math.min(176 * z, v.H * 0.25)), LETTERS = [['G', -0.68, 1], ['O', 0.06, 1.05], ['!', 0.72, 1.08]];
    /* the two pictures of the X: one stroke, both strokes. On its way a stroke ends in a long thin point, as it does when it is done: a blunt one has level and upright edges at this angle and looks cut off */
    const mark = (n) => { const id = 'x' + n, c = F.sheets && F.sheets[id]; if (c) return c; const d = v.dpr, W = S * 1.3, g = F.sheet(id, W, W); g.translate(W / 2, W / 2); g.scale(S / 100, S / 100); BT.Look.art.X(g, { v: HAND, k: n > 1 ? 1 : HALF, wet: 1, px: S }); return F.sheets[id]; };
    const put = (g, n, k, D) => { const W = S * 1.3; g.save(); if (k < 1) { const l = lerp(-0.6, 0.62, k) * S * 1.1; g.translate(cx, cy); g.rotate(D.a); g.beginPath(); g.moveTo(l - S * 2.3, -S * 0.7); g.lineTo(l + S * 0.12, S * 0.02); g.lineTo(l - S * 2.3, S * 0.7); g.closePath(); g.clip(); g.rotate(-D.a); g.translate(-cx, -cy); } lay(g, mark(n), cx - W / 2, cy - W / 2); g.restore(); };
    /* and somebody says it: where it is struck, a blink later, so that the T is not under the knife, and a little louder than on the title, but the strokes stay on top. Only here, a GO! in the middle of a fight is silent (src/audio/voice.js) */
    const strike = (i) => { if (stage.sfx) { stage.sfx(i ? 'go_tac' : 'go_tic'); stage.sfx(i ? 'voice_tac' : 'voice_tic', SAID); } if (stage.buzz) stage.buzz(i ? 60 : 40); }, done = [false, false, false];
    F.at(0, () => { lamp('hit'); if (stage.sfx) stage.sfx('hush', { secs: 0.6, tier: 5 }); }).at(0.02, () => mark(1)).at(0.06, () => mark(2)); cutAhead(F, 0.1, T.one - 0.05, [...['tic', 'tac'].map((k) => [calls(k), ticks(calls(k)), 0.13]), ...LETTERS.map(([c, , k]) => [c, loud() * k, 0.15])]); events.forEach((e) => { if (e.t !== 'win') F.at(0.01, () => F.tell(e)); }); const wins = events.filter((e) => e.t === 'win');
    /* a tap: the next stroke, now. The first one after the last blow does not count: it was meant for that one */
    F.tap = () => { const u = F.t; if (u < 0.16) return; if (u < T.one - 0.05) T.one = u + 0.05; else if (u > T.one + 0.06 && u < T.two - 0.05) T.two = u + 0.05; else if (u > T.two + 0.3 && u < T.cut) T.cut = u; else if (u > T.cut + 0.35) return F.finish(); else return; T.two = Math.min(Math.max(T.two, T.one + 0.2), T.one + 0.45); T.cut = Math.min(Math.max(T.cut, T.two + 0.3), T.two + 0.69); T.end = T.cut + 1.05; };
    F.finish = () => { if (F.told) return; if (!done[2]) { T.cut = Math.min(T.cut, F.t); return; } F.settle(); };
    /* what somebody has scribbled on the face would be blue on blue under the X: it is gone for these two strokes, and back for the way home */
    /* wide: from this far back one sees more to the sides than there is of an arm or a cape in their window, most of all on a phone on its side. Whoever would end there goes on (s.wide in src/subjects) */
    const near = (g, k, t, tips) => { const L = BT.Doodles && BT.Doodles.list, q = F.cast && F.cast.s; if (q) q.wide = v.side; g.translate(cx, cy); g.scale(k, k); g.translate(-struck.x, struck.h * up / 2 - struck.y); if (L) BT.Doodles.list = null; BT.Ink.close = true; try { if (!tips) part(g, F, 'who', t); if (v.side) part(g, F, tips ? 'tips' : 'near', t); } finally { BT.Ink.close = false; if (L) BT.Doodles.list = L; if (q) q.wide = false; } };
    F.paint = (g, F, u, t) => {
      painted = true; const c = F.cast, still = calm(); if (!done[0] && u >= T.one) { done[0] = true; strike(0); } if (!done[1] && u >= T.two) { done[1] = true; strike(1); } if (!done[2] && u >= T.cut) { done[2] = true; if (stage.sfx) { stage.sfx('go_go'); stage.sfx('voice_go', SAID); } if (stage.buzz) stage.buzz([20, 30, 60]); wins.forEach((e) => F.tell(e)); }
      if (u >= T.end) F.finish(); if (u >= T.cut) return pieces(g, u - T.cut, t, c, still); picture(g, u, t, c, still); if (u > T.two + hold + HUSH + 0.06 && !F.shot) shoot(t + T.cut - u, c, still);
    };
    /* the last picture before it falls apart. It is taken while everything holds its breath, and once more if a tap has changed the moment */
    const shoot = (t, c, still) => { const p = F.sheet('poster'); F.shotAt = T.cut; picture(p, T.cut - 1e-3, t, c, still); F.shot = F.sheets.poster; };
    /* what is seen of them, until it falls apart */
    function picture(g, u, t, c, still) {
      const n = u >= T.two ? 2 : u >= T.one ? 1 : 0, D = n > 1 ? D2 : D1, h = n ? (n > 1 ? T.two : T.one) : 0, s = u - h, held = n > 0 && s < hold, hush = n > 1 && s >= hold + HUSH, on = n ? clamp(1 - Math.max(0, s - hold) / 0.08) : 0, stop = (n > 0 ? Math.min(u - T.one, hold) : 0) + (n > 1 ? Math.min(u - T.two, hold) : 0) + (hush ? s - hold - HUSH : 0), tt = t - stop;
      if (c) { if (!n) feels(c, 'dread', 0.3 + u, 0, { look: { x: -320, y: -460 } }); else feels(c, 'hurt', 0.14 + Math.max(0, Math.min(s, n > 1 ? hold + HUSH : 9) - hold), held ? 1 : clamp(1 - (s - hold) * 1.4) * (hush ? 0 : 1), { look: { x: n > 1 ? 0 : 320, y: n > 1 ? 190 : -460 } }); }
      g.fillStyle = !n ? C.ink : hush ? C.cream : ground(); g.fillRect(-60, -60, v.W + 120, v.H + 120); if (n && !hush && !still) shards(g, D, 12, 1, 3 + n);
      const k = close * (n ? 1.05 : 1 + 0.05 * clamp(u / T.one)); if (n && on > 0 && !still) { const key = 'close' + n; if (F.closeKey !== key || !held) { F.closeKey = key; const p = F.wider(); near(p, k, tt); } parted(g, D, 30 * on * on, 10 * on * on, v.H, (q) => lay(q, F.sheets.who, -MORE(), -MORE())); } else { g.save(); near(g, k, tt); g.restore(); }
      const edge = Math.min(v.H - 50, cy + (v.desk - struck.y + struck.h * up / 2) * close - 6); slab(g, edge);
      /* across, a hand lies on that edge and its fingers reach over it, here as well: only what is below the edge is drawn a second time. Upright the face is as wide as the glass, and no hand is in the picture */
      if (v.side && c) { const tips = (q) => { q.save(); near(q, k, tt, true); q.restore(); }; over(g, edge, (q) => (n && on > 0 && !still ? parted(q, D, 30 * on * on, 10 * on * on, v.H, tips) : tips(q))); }
      /* a stroke is not there until it is drawn. In SWING it runs across the whole face, from its own beginning to its end, and where it ends TIC is heard. Nothing waits in a corner before that: it looked like a thing somebody had forgotten there */
      const drawn = (to) => (still || u < to - SWING ? 0 : lerp(0.12, 0.9, clamp((u - to + SWING) / SWING))), k1 = drawn(T.one), k2 = drawn(T.two); if (n > 1) put(g, 2, 1, D2); else if (n) { put(g, 1, 1, D1); if (k2) put(g, 2, k2, D2); } else if (k1) put(g, 1, k1, D1);
      if (n && !hush) { const w = calls(n > 1 ? 'tac' : 'tic'), rim = Math.max(v.safe.left, v.safe.right), size = ticks(w), p = clamp(s / 0.05), off = n > 1 ? clamp((s - hold) / HUSH) : clamp((u - T.two + 0.12) / 0.08), y = v.H - size * 0.72 - v.safe.bottom * 0.5; word(g, w, v.side ? cx + (n > 1 ? 1 : -1) * (cx - rim - Math.max(beside() / 2, 8 + wide(w, size) * 0.54)) : cx, y, size, C.cream, { fat: 0.13, rot: n > 1 ? 0.03 : -0.04, kx: lerp(1.3, 1, outCubic(p)), ky: lerp(1.3, 1, outCubic(p)) * (1 - inCubic(off)) }); }
      if (hush) { const q = u - T.two - hold - HUSH, m = clamp(q / 0.08), y = cy + S * 0.1 + 26 * q + 520 * Math.max(0, q - 0.16) * Math.max(0, q - 0.16) * 2.4; bead(g, cx - S * 0.012, y + 20, PI / 2, (30 + 60 * q) * z * m, 15 * z * m, 3.4); }
    }
    /* The X was a cut */
    function pieces(g, s, t, c, still) {
      if (!F.shot || F.shotAt !== T.cut) shoot(t, c, still); if (c) feels(c, 'dying', Math.max(0, s - 0.05), 0, { look: { x: 0, y: 190 } });
      g.save(); g.fillStyle = still ? C.dim : C.yellow; g.fillRect(-60, -60, v.W + 120, v.H + 120); needles(g, cx, v.H * 0.5, 30, 200 * z, 21, C.ink, 1.9); const pop = outBack(clamp((s - 0.02) / 0.14)), size = loud(), Y = v.H * (v.side ? 0.735 : 0.6), k = lerp(1.36, 1.2, clamp(s / 0.3)) * (v.side ? (Y - size * 0.34) / (500 * v.s) : Math.min(1, v.H / 780)), R = v.side ? v.H * 0.95 : v.W * 0.8, line = v.side ? 8 * z : 8; star(g, cx, v.H * 0.47, R * pop, 17, 5, C.cream, line);
      const low = Y - size * 0.34;      // the edge of their desk. Upright the word lies over all of it. Across it does not reach that far: they end there, behind one stroke of ink, and behind the word there is nothing but ink
      const seated = (what) => { g.save(); if (v.side ? what === 'near' || (F.cast && F.cast.sc.sleeve) : F.cast && F.cast.sc.fills) { rays(g, cx, v.H * 0.47, R * Math.max(1, pop), 17, 5, line); g.clip(); } g.beginPath(); if (v.side) { g.rect(-60, -200, v.W + 120, low + 200); } else g.rect(-60, -200, v.W + 120, Y + 200); g.clip(); g.translate(cx, low); g.scale(k, k); g.translate(v.side ? -v.cx : -f.x, -v.desk); part(g, F, what, t); g.restore(); };
      seated('who'); seated('near');      // the hand on the desk is a layer of its own, and with most of them the arm belongs to the body: without it that arm ends in a stump. Across some arms come in from the side of their window. Here the star is the window, open from the start, for the body as well if part of the arm belongs to it (sleeve). And who is all mouth, from one side to the other, has the star for a window upright too (fills)
      if (v.side) { const L = size * 1.95 * pop, h = size * 0.055; g.fillStyle = C.ink; g.beginPath(); g.moveTo(cx - L, low + h * 0.9); g.lineTo(cx - L * 0.5, low - h * 0.8); g.lineTo(cx + L * 0.4, low - h); g.lineTo(cx + L, low - h * 0.5); g.lineTo(cx + L * 0.93, low + h * 0.2); g.lineTo(cx + L * 0.97, low + h * 0.5); g.lineTo(cx + L * 0.3, low + h * 1.5); g.lineTo(cx - L * 0.6, low + h * 1.4); g.closePath(); g.fill(); }
      const q = still ? 1 : outBack(clamp((s - 0.03) / 0.13)); if (v.side && q > 0.02) { g.fillStyle = C.ink; g.fillRect(cx - size * 0.76 * q, low, size * 1.56 * q, size * 0.44 * q); }      // (between the letters are gaps: small bits of a coat in there looked like dirt)
      const j = !still && s > 0.16 ? Math.exp(-(s - 0.16) / 0.1) * Math.sin((s - 0.16) * 40) * 0.05 : 0; if (q > 0.02) LETTERS.forEach(([c, x, big], i) => word(g, c, cx + x * (v.side ? 1.12 : 1) * size * q, Y + [6, -4, -10][i] * z, size * big, C.yellow, { fat: 0.15, rot: [-0.05, -0.015, 0.05][i] + j * (i - 1), kx: q * (1 + j), ky: q * (1 - j) }));
      if (s < 0.5 && !still) { const low = v.H - cy, a = v.side ? [cx - cy, 0] : [0, cy - cx], b = v.side ? [cx + cy, 0] : [v.W, cy - cx], p = v.side ? [cx - low, v.H] : [0, cy + cx], r = v.side ? [cx + low, v.H] : [v.W, cy + cx], o = [cx, cy], d = 22 * outCubic(clamp(s / 0.045)) + 2600 * Math.max(0, s - 0.085) ** 2 + 240 * Math.max(0, s - 0.085);
        for (const [P, dx, dy, w] of v.side ? [[[a, b, o], 0, -1.2 * v.H / 780, -0.1], [[b, [v.W, 0], [v.W, v.H], r, o], v.W / 780, 0.06, 0.16], [[[0, 0], a, o, p, [0, v.H]], -v.W / 780, -0.05, -0.18], [[p, o, r], 0.02, 1.3 * v.H / 780, 0.08]] : [[[[0, 0], [v.W, 0], b, o, a], 0, -1, -0.1], [[b, r, o], 1, 0.06, 0.3], [[a, o, p], -1, -0.05, -0.34], [[p, o, r, [v.W, v.H], [0, v.H]], 0.02, 1, 0.08]]) { const mx = P.reduce((n, q) => n + q[0], 0) / P.length, my = P.reduce((n, q) => n + q[1], 0) / P.length, m = 1 + 0.5 * Math.max(0, s - 0.06); g.save(); g.translate(mx + dx * d, my + dy * d + 300 * Math.max(0, s - 0.085) ** 2); g.rotate(w * (0.1 * outCubic(clamp(s / 0.045)) + 5 * Math.max(0, s - 0.085))); g.scale(m, m); g.translate(-mx, -my); g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.lineJoin = 'miter'; g.miterLimit = 3; g.strokeStyle = C.ink; g.lineWidth = 17 * z; g.stroke(); g.strokeStyle = C.cream; g.lineWidth = 8 * z; g.stroke(); g.clip(); lay(g, F.shot); g.restore(); } }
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
    follow(); const F = films[0], mine = !!F && Go.covers; owe = mine ? dt : 0; painted = false; if (!F) { fresh = false; glass(); return; } F.step(dt); const f = films[0]; Stage.screen(g);
    if (f) { g.save(); try { f.paint(g, f, f.t, t); f.bad = 0; } catch (e) { painted = false; if (!f.bad++) console.error('BT.Go.' + f.how, e); for (let i = 0; i < 9; i++) g.restore(); } g.restore(); Stage.screen(g); if (f.after) soft(() => f.after(f.t)); if (f.bad > 5) f.end(); }      // (a picture that cannot be painted: them and the page, as they are, instead. Six of them and the film is over)
    /* the last picture of a film: they are in it, and the page, and nobody else has painted them */
    if (mine && !painted) { const c = f || F; g.save(); frame(g); part(g, c, 'room', t); part(g, c, 'who', t); g.restore(); page(g, c, t, 0, null, true); top(g, c, t); } if (f && f.told && !(f.covers && f.covers(f.t)) && !f.cues.length && f.t > f.open + 0.3) { f.free(); films = films.filter((q) => q !== f); } if (H().late) soft(() => H().draw(air, t, 0)); fresh = false; glass();
  }
  const bare = () => { Ink.drop(own.who, own.poster, rough); own.who = own.poster = rough = null; }; Ink.onWiped(() => { films.forEach((f) => f.wiped()); bare(); ruler = null; });
  const Go = (BT.Go = { play, theirs, down, out, draw, letters, wide, speed: 1, get covers() { const f = films[0]; return !!(f && f.covers && f.covers(f.t)); }, get hand() { return Go.covers; }, get busy() { return films.some((f) => !f.told); }, get film() { return films[0] || null; },
    rush() { const f = films[0]; if (!f || (f.told && !f.tap)) return; if (f.tap) return f.tap(); if (f.v < 2.6) f.v = 2.6; else f.end(); },
    /* somebody left: nothing is shown any more, and nobody is left waiting */
    clear() { const l = films; films = []; l.forEach((f) => f.free()); push = null; glass(); bare(); }, free() { Go.clear(); kept.clear(); cards.sweep(); },
    /* a list of jobs for when nothing happens: what the next GO! would otherwise have to make in the middle of itself */
    ahead: () => Object.keys(OWN).map((k) => () => { sheetOf(k, px(V().W + OWN[k]() * 2), px(V().H + OWN[k]() * 2)).getContext('2d').clearRect(0, 0, 1, 1); }).concat([19, 20, 21, 22].flatMap((n) => [...FIG].map((c) => () => { card(c, Math.pow(1.25, n), NUM); }))) });
})(window.BT = window.BT || {});

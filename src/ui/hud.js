/* TIC TAC GO: BT.Hud, the head and the panel. Cut with the knife the people are cut with: flat colour, one black that is thin towards the light and thick away from it.
   In the demo with the dramatic look this is the quiet part: nothing is brushed here. What belongs to the other look is the wood round the page (Hud.desk), the torn and brushed pieces that hang on the page (Hud.scrap, Hud.slip), what they say and what is announced.

   The head     one bar is their name, their health and how much that is. A boss shows the round he is in, and a small red mark for every round to come. Under the name, on a tab, their trick; when something is announced, that, on paper. On the right, on a tab of its own, your candy
   The panel    INK x PRESS and GO!. It is black and asleep as long as nothing is lit. Something lit: the yellow of the page slides in under it. GO! pressed: PRESS swallows the button, both boxes grow, and they are the only thing that moves until they
                run into each other. Beside them HOLD and what it costs; before you have written, in the same place, the mark in your hand, if there is anything special in your case. Your heart, how full it is; five slots, two pockets

     Hud.sync(run, soft)          snap to the truth. soft: the same truth, whatever is still falling may finish             Hud.wrong() -> []   strings: what stands here and the rules do not say
     Hud.play(event)              all events are safe. A promise if the next has to wait
     Hud.count({ink, press, stage: 'ink'|'press'|'slam'|'gone', part, k})     ink and press after this part. An X makes INK hop, a line stamps PRESS, whoever has an id (or stands on a square, or is them) throws a tag into the box it adds to:
                                  the number jumps when the tag lands, 0.16 s later. slam: the boxes crash at spot('sum'), in that frame the number is BT.Go's. What has been counted hangs in yellow on their health until the `hit`
     Hud.ask = true               a decision is waiting, HOLD is awake          Hud.weigh()   the page has changed and no event has said so            Hud.land()   it is your turn and nothing moves
     Hud.dream(q)                 a mark lies there in pencil: from now on the panel says what it would be worth (q: dream in src/game.js). HOLD is awake if there would be something to hold, and if not, WRITE is, in the same place. null: not any more. (null, true): it is being written, the events say what comes of it
     Hud.armed = id | null        that one is being aimed                      Hud.nudge()   GO! and HOLD hop          Hud.thump()   the heart beats once
     Hud.press(x, y) -> bool      true: something is under this finger, and it is ours until Hud.release(x, y) -> action | null          Hud.drag(x, y) -> {kind: 'aim', id, x, y} | null     a gadget is pulled out of its slot
     Hud.resting                  what the finger is on          Hud.tell(what) -> {name, text}     what that is about to do, in whole sentences.
     Hud.say(line, {mouth}) -> Promise       a small bubble beside their head. null: they stop            Hud.band(small, big) -> Promise       an announcement across the picture
     Hud.spot(what) -> {x, y, w, h}          x, y is the middle, in stage pixels. go hold mark ink press sum hearts hp bite foe menu chart, or the name of a thing            Hud.under(x, y) -> the zone a mouse is on, or null      Hud.zones()   everything one can touch, with a name for whoever listens
     Hud.scrap(g, w, h, color, seed)   the torn or brushed piece under a word that hangs on the page or over their head, its middle at 0,0 (Board's tags, BT.Signs, the word of the director)          Hud.slip(g, w, h, seed)   the same for something in the document
     Hud.draw(g, t, dt)           with dt 0 nothing moves          Hud.desk(g, S)   the wood round the page (S: where that lies). Board.draw asks for it before it lays the paper down
   Everything is drawn in units of the stage (Stage.view.z): 1 on every phone. The noises of its own it makes itself: every heart that goes, the bar that breaks. All others are the director's and BT.Go's. */
(function (BT) {
  'use strict';
  const { Ink, Stage } = BT, { clamp, lerp, TAU, noise1, outBack } = Ink, { min, max, round, abs, sin, cos, exp, hypot, sqrt, PI } = Math, fmt = BT.util.fmt, R = () => BT.Rules, NONE = [];
  const SAY = R().WORDS.hud, put = R().WORDS.put, curly = R().WORDS.curly;
  const C = Object.assign({}, BT.Look.C, { sleep: '#2b2536', dream: '#5b5068', quiet: '#8f8699', card: '#fffaf0', back: '#37303f', deep1: '#7f0d16', rose: '#ffb7a6', bone: '#cfc6d6', dim: '#a79fb4', ochre: '#e5ad00' });

  const S = {      // the truth, as last told
    name: '', boss: false, subject: null, hp: 1, hpMax: 1, phase: 1, ends: NONE, trick: '', omen: null, hearts: 1, heartsMax: 1, candy: null, hand: NONE, next: null, special: false, worth: null, risk: null, ask: false, tent: null, mine: false, slots: [], pockets: [], charges: {}, disabled: NONE, over: false, flying: false,      // flying: an attack is on its way
  };
  let theRun = null, C0 = null, now = 0;      // C0: the attack that is being counted

  // ---------------------------------------------------------------- time
  let ran = 0, timers = [];
  const calm = () => !!Stage.calm, wait = (s) => new Promise((ok) => timers.push({ at: ran + s, ok }));
  function clock(dt) { now += dt; ran += dt; const due = timers.filter((w) => w.at <= ran); if (due.length) { timers = timers.filter((w) => w.at > ran); due.forEach((w) => w.ok()); } }
  /* whatever jumps hangs on one of these: once past where it wants to be, and then it stands */
  const spring = (x = 1, k = 900, c = 30) => ({ x, v: 0, to: x, set(q) { this.x = this.to = q; this.v = 0; return this; }, kick(v) { if (!calm()) this.v = max(this.v, v); }, step(dt) { if (calm()) { this.x = this.to; this.v = 0; } else for (let h = dt; h > 0; h -= 0.006) { const q = min(h, 0.006); this.v += ((this.to - this.x) * k - this.v * c) * q; this.x += this.v * q; } if (abs(this.x - this.to) < 0.0015 && abs(this.v) < 0.02) { this.x = this.to; this.v = 0; } return this.x; } });
  const walk = (x, to, step) => (x < to ? min(to, x + step) : max(to, x - step)), sfx = (id, o) => { if (Hud.sound && BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };

  // ---------------------------------------------------------------- the knife
  const trace = (g, P) => { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); }, area = (g, P, col) => { trace(g, P); g.fillStyle = col; g.fill(); };
  /* the ink round something with straight sides: thin towards the light, thick away from it (what Ink.form does for whatever is round) */
  function rim(P, thin, thick) {
    const n = P.length, E = P.map((a, i) => { const b = P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / l, y = (a[0] - b[0]) / l; return [x, y, lerp(thin, thick, Math.pow(clamp((x * 0.454 + y * 0.891) * 0.5 + 0.5), 1.5))]; });
    return P.map((p, i) => { const [ax, ay, aw] = E[(i + n - 1) % n], [bx, by, bw] = E[i], c = ax * by - ay * bx; return abs(c) < 0.05 ? [p[0] + ax * (aw + bw) / 2, p[1] + ay * (aw + bw) / 2] : [p[0] + (aw * by - bw * ay) / c, p[1] + (bw * ax - aw * bx) / c]; });
  }
  const card = (g, P, col, thin = 1.4, thick = 5, ink = C.ink) => { area(g, rim(P, thin, thick), ink); area(g, P, col); };
  /* a box cut by hand: no side is quite straight, no two are parallel. k: which cut */
  const CUT = [[0, 2, 1, -1, -1, 1, 2, -1], [1, -1, -1, 2, 1, -1, -1, 1], [1, 0, 0, 1, -1, 0, 0, 1], [0, 1, 0, 0, -1, 0, 1, 0], [0, 0, 1, 1, 0, -1, -1, 0]];
  const cut = (b, k) => { const d = CUT[k], x = b.x, y = b.y, w = b.w, h = b.h; return [[x + d[0], y + d[1]], [x + w * 0.52, y + (d[1] + d[3]) / 2 - 0.8], [x + w + d[2], y + d[3]], [x + w + d[4], y + h + d[5]], [x + w * 0.45, y + h + (d[5] + d[7]) / 2 + 0.8], [x + d[6], y + h + d[7]]]; };
  const mixed = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) }), mid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h });

  let art = null;
  function build() {
    Ink.seed(41000); const round1 = (a) => { const p = new Path2D(), n = 72; for (let i = 0; i < n; i++) { const q = i / n * TAU + a, k = 100 * (1 + 0.012 * cos(3 * q + a) + 0.008 * cos(5 * q)); p.lineTo(cos(q) * k, sin(q) * k); } p.closePath(); return p; };
    art = {
      heart: Ink.form('0,46! -18,30 -40,10 -47,-14 -36,-37 -15,-39 0,-23! 14,-41 36,-39 47,-16 41,8 20,29', { w: [3, 11], shade: 1.1, step: 2 }), dark: Ink.blot('60,-40! 46,-24! 40,-2 26,15 6,33! -12,42! 0,64! 60,50!'), shine: Ink.brush('-36,-10,.6 -33,-24,5.4 -20,-31,.6'),
      disc: [round1(0), round1(0.4)],
      /* the letters of the poster, to the point, and a K of the same bar and the same circle */
      go: new Path2D('M161.04 577A63.94 63.94 0 1 1 154.61 549.06L97.1 549.06L97.1 549.06A27.66 27.66 0 0 0 97.1 604.94L97.1 577Z M299.71 577A63.3 63.3 0 0 1 171.84 577A63.3 63.3 0 0 1 299.71 577ZM263.71 577A27.66 27.66 0 0 0 207.84 577A27.66 27.66 0 0 0 263.71 577Z M314.83 514L350.83 514L350.83 586L314.83 586ZM353.35 619.48A20.31 20.31 0 0 1 312.31 619.48A20.31 20.31 0 0 1 353.35 619.48Z'),
      ko: new Path2D('M40 514L76 514L76 556L112 514L157 514L107.5 571L161 640L116 640L83 596L76 604L76 640L40 640Z M299.71 577A63.3 63.3 0 0 1 171.84 577A63.3 63.3 0 0 1 299.71 577ZM263.71 577A27.66 27.66 0 0 0 207.84 577A27.66 27.66 0 0 0 263.71 577Z M314.83 514L350.83 514L350.83 586L314.83 586ZM353.35 619.48A20.31 20.31 0 0 1 312.31 619.48A20.31 20.31 0 0 1 353.35 619.48Z'),
    };
  }
  const at = (g, x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(g); g.restore(); };
  const shout = (g, x, y, w, col, ko) => at(g, x, y, w / 320, () => { g.translate(-193, -577); g.fillStyle = col; g.fill(ko ? art.ko : art.go); }), disc = (g, x, y, r, i, col) => at(g, x, y, r / 100, () => { g.fillStyle = col; g.fill(art.disc[i]); });
  /* "times": two cuts across each other */
  const times = (g, x, y, k, col) => at(g, x, y, k, () => { area(g, [[-9.5, -7], [-6.5, -10.5], [10.5, 7], [6.5, 10]], col); area(g, [[7, -10.5], [10.5, -7], [-7, 10.5], [-10.5, 6.5]], col); });
  const small = (g, x, y, z, col) => at(g, x, y, z / 100, () => { art.heart.inn.fill(g, col); });

  // ---------------------------------------------------------------- the brush, the paper and the desk
  /* Something torn, brushed or blotted is painted once, for the size it has when it rests, and after that it is one picture that hops, grows and is squashed. name: all it depends on. b: where it lies now. pad: how far it may reach over its box. rest: the size it is painted in, if that is not the one it has just now */
  const shelf = Ink.shelf(2.6e6), rnd = Ink.rnd;
  function stamp(g, name, b, pad, paint, rest = b) {
    const v = Stage.view, D = v.dpr * (v.z || 1), w = max(2, round(rest.w)), h = max(2, round(rest.h)), k = [name, w, h, D, Stage.epoch].join('|'); let e = shelf.get(k);
    if (!e) { const cv = Ink.canvas((w + pad * 2) * D, (h + pad * 2) * D), q = cv.getContext('2d'); q.setTransform(D, 0, 0, D, pad * D, pad * D); paint(q, w, h); e = shelf.put(k, { cv }); }
    const x = b.w / w, y = b.h / h; g.drawImage(e.cv, b.x - pad * x, b.y - pad * y, e.cv.width / D * x, e.cv.height / D * y);
  }
  /* the way an edge goes that nobody has cut: a long wave and a short one. It is drawn and not photographed, so there are no fibers. Corners stay where they are */
  function rag(P, sd, amp, step = 3.4) {
    const out = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n = max(1, round(l / step)); for (let j = 0; j < n; j++) { const t = (j + (j ? 0.35 * noise1(j * 5.3, sd + i) : 0)) / n * l, e = min(1, min(t, l - t) / 7), d = amp * (1.1 * noise1(t * 0.04 + i * 9.7, sd) + 1.05 * noise1(t * 0.19 + i * 5.1, sd + 1)) * (0.25 + 0.75 * e); out.push([a[0] + ux * t + uy * d, a[1] + uy * t - ux * d]); } }); return out;
  }
  const crook = (w, h, sd, k = 1) => { const n = (i) => noise1(i * 3.7 + 0.5, sd) * k; return [[n(1) * 2.4, 0.6 + n(2) * 2.2], [w + n(3) * 2.4, 0.6 + n(4) * 2.2], [w + n(5) * 2.4, h - 0.6 + n(6) * 2.2], [n(7) * 2.4, h - 0.6 + n(8) * 2.2]]; }, inset = (P, k) => { const x = (P[0][0] + P[2][0]) / 2, y = (P[0][1] + P[2][1]) / 2; return P.map((p) => [p[0] + (p[0] < x ? k : -k), p[1] + (p[1] < y ? k : -k)]); };
  const line1 = (g, P, w, col) => { trace(g, P); g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  /* A piece of paper somebody has torn off something: the white inside of it shows along the edge, more on one stretch than on the next. halo: an outline in that color round all of it */
  function torn(g, w, h, sd, col, o = {}) {
    const P = o.P || crook(w, h, sd, o.lean), amp = o.amp || 1.5, A = rag(P, sd, amp), Z = rnd(sd + 3);
    if (o.halo) { line1(g, A, 9, C.ink); line1(g, A, 5.6, o.halo); } if (o.rim) line1(g, A, o.rim * 2, C.ink); if (o.drop !== 0) { g.save(); g.translate(1.3, 2.4); line1(g, A, 2.4, C.ink); area(g, A, C.ink); g.restore(); }
    area(g, A, o.core || '#fffdf6'); g.save(); trace(g, A); g.clip(); area(g, rag(inset(P, o.lip === undefined ? 1.5 : o.lip), sd + 40, amp * 1.3), col);
    g.restore();
  }
  /* hairs of a brush, along the way it went: thin where they touch and where they let go */
  function hairs(g, n, Z, at1, col) { g.fillStyle = col; g.beginPath(); for (; n > 0; n--) { const [x0, y0, x1, y1, t] = at1(Z), l = hypot(x1 - x0, y1 - y0) || 1, nx = (y0 - y1) / l * t, ny = (x1 - x0) / l * t, mx = lerp(x0, x1, 0.4), my = lerp(y0, y1, 0.4); g.moveTo(x0, y0); g.lineTo(mx + nx, my + ny); g.lineTo(x1, y1); g.lineTo(mx - nx, my - ny); g.closePath(); } g.fill(); }
  /* which way the brush went: a few flat strokes, all in one darker tone. More of them, or a lighter one, and it looks like a photograph of paint (the owner: no ultra-realistic painted stroke) */
  function streaks(g, x, y, w, h, Z, col, n = clamp(round(h / 11), 2, 6)) { const s = n; let i = 0; hairs(g, n, Z, (Z) => { const t = y + h * (i++ + Z.range(0.25, 0.75)) / s, a = x + w * Z.range(-0.06, 0.5); return [a, t, a + w * Z.range(0.28, 0.6), t + Z.range(-1, 1), Z.range(0.9, 1.8)]; }, col); }
  /* One pull of a wide brush, from left to right: it starts blunt, and at the other end the hairs let go one after the other. cols: what it is full of, and a darker one. rim: the paper it was cut out with, or nothing */
  function pull(g, w, h, sd, cols, rim = C.card, tail = 9, more = 0) {
    const Z = rnd(sd), e = rim ? 2.2 : 0, n = max(5, round(h / 4.6)) | 1, P = [], top = (x) => e + 0.6 + 1.1 * noise1(x * 0.035, sd) + 0.5 * noise1(x * 0.3, sd + 1), low1 = (x) => h - e - 0.6 + 1.1 * noise1(x * 0.03, sd + 2) + 0.5 * noise1(x * 0.3, sd + 3);
    for (let x = e + 3; x < w - tail; x += 3.4) P.push([x, top(x)]); for (let i = 0; i <= n; i++) P.push([w - e - (i % 2 ? Z.range(0, tail * 0.55) : Z.range(tail * 0.25, tail)), lerp(top(w), low1(w), clamp((i + (i && i < n ? Z.range(-0.36, 0.36) : 0)) / n))]); for (let x = w - tail; x > e + 3; x -= 3.4) P.push([x, low1(x)]); for (let i = n; i >= 0; i--) P.push([e + (i % 2 ? Z.range(0, 1) : Z.range(1.4, 3.6)), lerp(top(0), low1(0), i / n)]);
    if (rim) line1(g, P, e * 2 + more, rim); area(g, P, cols[0]); if (more) return; g.save(); trace(g, P); g.clip();
    streaks(g, 0, 0, w, h, Z, cols[1]); g.restore();
  }
  const INKY = [C.blue, '#0b1470'], SUNNY = [C.yellow, C.ochre];
  /* What hangs on the page or over their head and is no bigger than what is written on it: a word about them on a piece of torn paper, a number that counts on one pull of the brush in its own colour. w by h, its middle at 0,0. Whoever asks writes on it, and lets it hop with his own scale: it is one picture.
     It has an edge of ink all round, because it may lie on white paper as well as in the dark */
  const RED = [C.red, '#a3150e'], DIP = { [C.blue]: INKY, [C.red]: RED, [C.yellow]: SUNNY, [C.ink]: [C.ink, '#2c241f'] };
  function scrap(g, w, h, col, sd = 5) {
    const cols = DIP[col]; stamp(g, 'scrap' + col + sd, { x: -w / 2, y: -h / 2, w, h }, 7, (c, w, h) => {
      if (!cols) { torn(c, w, h, sd, col, { amp: clamp(h * 0.05, 0.9, 2), lean: 1, lip: clamp(h * 0.06, 1, 2), rim: min(2.4, h * 0.085) }); return; } const t = min(9, h * 0.34), dark = [C.ink, C.ink]; if (col === C.ink) { pull(c, w, h, sd, cols, null, t); return; } for (const [x, y] of [[0, 0], [1.2, 2.2]]) { c.save(); c.translate(x, y); pull(c, w, h, sd, dark, C.ink, t, 3.4); c.restore(); } pull(c, w, h, sd, cols, C.card, t);
    });
  }
  /* the same for whatever lies in the document: a slip of paper as large as its element (UI.toast) */
  const slip1 = (g, w, h, sd) => torn(g, w, h, sd % 997, C.paper, { amp: 1.7, lean: 1.3, lip: 1.8, rim: 1.4 });
  /* The desk: black wood and its grain, two knots, where it has cracked, and what the points of compasses have left in it. All of it belongs to the glass, so the lines go on from one piece of it to the next, whoever paints that. Nothing of it is as light as anything one has to read */
  let wood = null;
  function grown1(L) {
    const key = [L.W, L.H].join(); if (wood && wood.key === key) return wood; const Z = rnd(7), W = L.W, H = L.H, grain = [], cracks = [], nicks = [], knots = [[W * 0.86, H * 0.965, 9], [W * 0.1, H * 0.55, 12], [W * 0.93, H * 0.34, 10]];
    for (let y = 4; y < H + 10; y += Z.range(5, 15)) { let x = -20 - Z() * 90; while (x < W) { const l = Z.range(40, 190), R1 = []; for (let t = 0; t <= l; t += 9) { let Y = y + 2.4 * noise1((x + t) * 0.012, 3) + 1.1 * noise1((x + t) * 0.03 + y, 5); for (const [kx, ky, r] of knots) { const d = Y - ky, e = exp(-((x + t - kx) ** 2) / (7 * r * r)) * exp(-abs(d) / (r * 2)); Y += (d < 0 ? -1 : 1) * r * 1.2 * e; } R1.push([x + t, Y]); } grain.push([R1, Z.range(0.35, 1.05)]); x += l + Z.range(14, 120); } }
    const grow1 = (x, y, a, n, w, deep) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { a += Z.range(-0.75, 0.75); const l = Z.range(11, 34); x += cos(a) * l; y += sin(a) * l; P.push([x, y]); if (deep && Z() < 0.3) grow1(x, y, a + (Z() < 0.5 ? -1 : 1) * Z.range(0.6, 1.2), 1 + Z() * 3 | 0, w * 0.7, 0); } cracks.push([P, w]); };
    for (let i = round(W * H / 30000) + 4; i > 0; i--) grow1(Z() * W, Z() * H, Z() * TAU, 3 + Z() * 5 | 0, Z.range(0.8, 1.5), 1); for (let i = 0; i < 4; i++) grow1(W * (0.12 + 0.25 * i) + Z.range(-14, 14), L.py + Z.range(-4, 30), 1.57 + Z.range(-0.5, 0.5), 5, 1.35, 1);      // out from under the page, where it has been hit most
    for (let i = round(W * H / 21000); i > 0; i--) { let x = Z() * W, y = Z() * H, a = Z.range(-1.5, 1.5); const P = [[x, y]]; for (let n = 1 + (Z() < 0.6 ? 1 : 0); n >= 0; n--) { const l = Z.range(26, 74); x += cos(a) * l; y += sin(a) * l; P.push([x, y]); a += Z.range(-0.5, 0.5); } cracks.push([P, Z.range(0.5, 0.95), 1]); }      // long ones, somebody with a pair of compasses and a whole school year. They have no depth
    for (let i = round(W * H / 5200); i > 0; i--) { const x = Z() * W, y = Z() * H, a = Z() < 0.7 ? Z.range(-0.9, -0.4) : Z() * TAU, l = Z.range(3, 15); nicks.push([x, y, x + cos(a) * l, y + sin(a) * l, Z.range(0.25, 0.6)]); }
    return (wood = { key, grain, cracks, nicks, knots });
  }
  /* The wood round the page, and across all of it that is not under somebody's hand (Board.draw, before the paper is laid on it). m: so far it goes on under the paper, which gives a little when it is hit */
  function around(g, S) {
    const v = Stage.view, z = v.z || 1, L = { W: v.W / z, H: v.H / z, py: v.stripY / z }, m = 9, a = S.left / z + m, b = S.right / z - m, t = S.top / z + m, d = S.bottom / z - m, low = v.side ? (v.lip[1] + v.lip[3]) / z : 0, [x0, x1] = !v.side ? [0, L.W] : v.flip ? [0, v.hero[0] / z] : [(v.hero[0] + v.hero[2]) / z, L.W], y0 = v.side ? 0 : v.desk / z - 1, y1 = v.side ? L.H : L.py + 2, key = [L.W, L.H, a, b, t, d].join(); if (b - a < 60) return; g.save(); Stage.screen(g); g.scale(z, z);
    [[x0, y0, a, y1], [b, y0, x1, y1], ...(v.side ? [[a, 0, b, t], [a, d, b, L.H], v.flip ? [x1, low, L.W, L.H, 1] : [0, low, x0, L.H, 1]] : [])].forEach(([p, q, r, s, whole], i) => { if (r - p > 2 && s - q > 2) keep(g, 'wood' + i, key, q, s - q, (c) => desk(c, L, p, q, r, s, whole), p, r - p); }); g.restore();
  }
  function desk(g, L, x0, y0, x1, y1, whole) {      // whole: no crack is cut off at the upper edge, because nothing lies there that it could come out from
    const q = grown1(L), near = (P, m = 20) => P.some(([x, y]) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m); g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = C.ink; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.lineCap = 'round'; g.lineJoin = 'round';
    const ribbon = (P, w) => { const n = P.length - 1, side = (i, s) => { const a = P[max(0, i - 1)], b = P[min(n, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, k = w * s * min(1, i / 1.4 + 0.15, (n - i) / 1.4 + 0.1); return [P[i][0] + (b[1] - a[1]) / l * k, P[i][1] - (b[0] - a[0]) / l * k]; }; for (let i = 0; i <= n; i++) { const [x, y] = side(i, 1); i ? g.lineTo(x, y) : g.moveTo(x, y); } for (let i = n; i >= 0; i--) { const [x, y] = side(i, -1); g.lineTo(x, y); } g.closePath(); };
    g.fillStyle = '#29211c'; g.beginPath(); q.grain.forEach(([P, w]) => { if (near(P)) ribbon(P, w); }); g.fill(); g.strokeStyle = '#29211c'; q.knots.forEach(([x, y, r]) => { if (near([[x, y]], r * 3)) for (const z of [1.2, 0.75, 0.3]) { g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, r * z * 1.6, r * z, 0.1, 0, TAU); g.stroke(); } });
    const cracks = whole ? q.cracks.filter(([P]) => P.every(([, y]) => y > y0 + 4)) : q.cracks; g.fillStyle = '#080605'; g.beginPath(); cracks.forEach(([P, w, thin]) => { if (!thin && near(P)) ribbon(P.map(([x, y]) => [x + 0.9, y + 1.3]), w * 1.2); }); g.fill(); g.fillStyle = '#62574b'; g.beginPath(); cracks.forEach(([P, w]) => { if (near(P)) ribbon(P, w * 0.62); }); g.fill();
    g.fillStyle = '#6a5e50'; g.beginPath(); q.nicks.forEach(([a, b, c, d, w]) => { if (near([[a, b]])) ribbon([[a, b], [(a + c) / 2, (b + d) / 2 + 0.2], [c, d]], w); }); g.fill(); g.restore();
  }

  // ---------------------------------------------------------------- letters
  const known = new Map(); let ruler = null; { const again = () => { ruler = null; known.clear(); if (said) said.W = 0; }; if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', again); Ink.onWiped(again); }      // whatever was measured before the letters were there was measured wrong. Safari never says 'loadingdone' (webkit.org/b/304091); there the lettering that came late says it (Stage.lost in boot, src/game.js)
  const wide = (s, z, font = 'Thick') => { const k = font + s; let w = known.get(k); if (w === undefined) { ruler = ruler || Ink.canvas(1, 1).getContext('2d'); ruler.font = `100px ${font}`; if (known.size > 3000) known.clear(); known.set(k, w = ruler.measureText(s).width); } return w * z / 100; };
  const text = (g, s, x, y, z, col, align = 'left', font = 'Thick') => { g.font = `${z}px ${font}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y + z * 0.355); }, fell = (g, s, x, y, z, col, align = 'left') => { g.font = `${z}px Pencil`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y + z * 0.29); };
  const fit = (s, z, room, font) => min(z, floor2(room / max(0.01, wide(s, 1, font)))), floor2 = (z) => Math.floor(z * 2) / 2;
  const brief = (n) => (n >= 1000 ? fmt(round(n)) : String(round(n * 100) / 100)), broad = (n) => brief(n).replace(/\d/g, '0');      // as wide as it can get while it rolls

  /* what has not changed is not drawn again: it is one picture. key: everything it depends on. y, h, x, w: how much of the glass it takes, all of its width if nobody says */
  const kept = {};
  function keep(g, name, key, y, h, paint, x = 0, w = 0) {
    const v = Stage.view, k = v.dpr * (v.z || 1), Y = Math.floor(y * k) / k, X = Math.floor(x * k) / k, W = w ? Math.ceil((w + x - X) * k) : Math.ceil(v.W * v.dpr), H = Math.ceil((h + y - Y) * k), q = kept[name] || (kept[name] = { cv: Ink.canvas(1, 1), key: '' }), id = [key, W, H, X, Y, k, Stage.epoch].join('|');
    if (q.key !== id) { const c = q.cv.getContext('2d'); if (q.cv.width !== W || q.cv.height !== H) { q.cv.width = W; q.cv.height = H; } else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); } c.setTransform(k, 0, 0, k, -X * k, -Y * k); paint(c); q.key = id; }
    g.drawImage(q.cv, X, Y, W / k, H / k);
  }

  /* something small round 0,0 that stands still or moves as a whole: r units to every side (or [across, up and down]), painted as large as it is at rest (k). It lies on whole pixels while nothing moves */
  function still1(g, name, key, r, k, paint, begin) {
    const v = Stage.view, D = v.dpr * (v.z || 1) * k, [n, l] = [r[0] || r, r[1] || r].map((a) => 2 * Math.ceil(a * D) + 2), q = kept[name] || (kept[name] = { cv: Ink.canvas(1, 1), key: '' }), m = g.getTransform(), id0 = [key, n, l, D, Stage.epoch].join('|'), rest = abs(m.a - D) < 0.004 * D && !m.b, fx = m.e - Math.floor(m.e), fy = m.f - Math.floor(m.f), id = rest ? [id0, fx.toFixed(2), fy.toFixed(2)].join('|') : q.key.startsWith(id0) ? q.key : [id0, 0, 0].join('|');
    if (q.key !== id) { const c = q.cv.getContext('2d'); if (q.cv.width !== n || q.cv.height !== l) { q.cv.width = n; q.cv.height = l; } else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, l); } [q.x, q.y] = id.split('|').slice(-2).map(Number); c.setTransform(D, 0, 0, D, n / 2 + q.x, l / 2 + q.y); if (begin) begin(c); paint(c); q.key = id; }
    if (rest) { g.save(); g.setTransform(1, 0, 0, 1, Math.floor(m.e) - n / 2, Math.floor(m.f) - l / 2); g.drawImage(q.cv, 0, 0); g.restore(); } else g.drawImage(q.cv, -(n / 2 + q.x) / D, -(l / 2 + q.y) / D, n / D, l / D);
  }

  // ---------------------------------------------------------------- where things are
  function place() {
    if (Stage.view.side) return beside(); const v = Stage.view, z = v.z || 1, W = v.W / z, H = v.H / z, py = v.stripY / z, end = H - v.safe.bottom / z, tall = end - py > 155, flip = !!Hud.lefty, m = 10, GAP = 26, BIG = 36, box = (x, y, w, h) => ({ x: flip ? W - x - w : x, y, w, h });
    const r = tall ? 66 : 52, right = W - 2 * r - 23, a = py + (tall ? 12 : 8), h1 = tall ? 60 : 48, wp = round((right - m - GAP) * 0.41), wi = right - m - GAP - wp, b = a + h1 + (tall ? 9 : 6), hh = tall ? 42 : 36, zh = tall ? 50 : 42, x1 = m + zh + 11, c = b + hh + (tall ? 8 : 6), side = flip ? W - right : m;
    const L = { W, H, z, py, end, tall, flip, top: v.top / z, safe: v.safe.top / z, desk: v.foot / z, right, r, gx: flip ? r + 11 : W - r - 11, gy: py + (tall ? 12 : 8) + r, side, ink: { x: side, y: a, w: wi, h: h1 }, press: { x: side + wi + GAP, y: a, w: wp, h: h1 }, heart: box(m, b + (hh - zh) / 2 - 3, zh, zh), hold: box(x1, b, right - x1, hh), c };
    /* the counter: as large as the panel lets it, the heart keeps its place */
    { const x = flip ? m : x1, w = W - m - x1 - BIG, wp2 = round(w * 0.41), y = a - 3, h = b + hh - y; L.INK = { x, y, w: w - wp2, h }; L.PRESS = { x: x + w - wp2 + BIG, y, w: wp2, h }; }
    /* slots, a little gap, pockets, which are smaller. Fewer things have more room */
    const n = max(1, S.slots.length), p = S.pockets.length, hs = end - c - (tall ? 7 : 5), g1 = 5, free = right - m - (p ? 6 + (p - 1) * g1 + p * (tall ? 25 : 24) : 0), w1 = min(hs + 3, (free - (n - 1) * g1) / n); let x = side; L.at = []; for (let i = 0; i < n; i++) { L.at.push({ x, y: c, w: w1, h: hs }); x += w1 + g1; } x += 6 - g1; L.pocket = []; for (let i = 0; i < p; i++) { L.pocket.push({ x: x + 1, y: c, w: tall ? 25 : 24, h: hs }); x += (tall ? 25 : 24) + g1; }
    return L;
  }
  /* The same when everything lies across (Stage.layout, across). With room: under them your heart, your knickknacks and your pockets, under the page INK, PRESS, HOLD and GO!. On a phone: all of yours in two rows under them, and
     the buttons in a column at the edge, with GO! where the thumb is. While a GO! is counted INK and PRESS lie one above the other there (stack), so that the numbers get as large as anywhere else.
     Everything is laid out for a right thumb and mirrored for a left one. zone: what a finger hits, talk: from where to where a bubble may reach, room: the same for the line under their name */
  function beside() {
    const v = Stage.view, z = v.z, W = v.W / z, H = v.H / z, flip = v.flip, short = v.short, end = H - v.safe.bottom / z, st = v.safe.top / z, a = (flip ? v.safe.right : v.safe.left) / z, e = (flip ? v.safe.left : v.safe.right) / z, py = v.stripY / z, them = v.hero[2] / z, X = (x) => (flip ? W - x : x), box = (x, y, w, h) => ({ x: flip ? W - x - w : x, y, w, h }), two = (x, w1, gap, w2, y, h) => { const l = flip ? W - x - w1 - gap - w2 : x; return [{ x: l, y, w: w1, h }, { x: l + w1 + gap, y, w: w2, h }]; }, poly = (P) => { const Q = P.map(([x, y]) => [X(x), y]); return flip ? Q.reverse() : Q; };
    const n = max(1, S.slots.length), p = S.pockets.length, top = v.top / z, L = { W, H, z, py, end, tall: !short, flip, short, across: true, top, safe: st, desk: v.foot / z, key: [v.W, v.H, flip].join(), at: [], pocket: [], talk: flip ? [W - them + 4, W - a * 0.6] : [a * 0.6, them - 4], room: them - a, a }, row = (x, x1, y, h, most) => { const w = min(most, (x1 - x - (n - 1) * 5) / n); for (let i = 0; i < n; i++) L.at.push(box(x + i * (w + 5), y, w, h)); };
    if (short) {
      const R = W - e - 6, C1 = R - 140, r = 69, gy = end - r - 3, y1 = st + 52, room = gy - r - y1 - 14, h1 = min(74, room * 0.56), hy = y1 + h1 + 8, wi = 75, wp = 47; Object.assign(L, { r, gx: X(R - r), gy, hold: box(C1, hy, 140, min(58, room - h1)), stack: true, z0: 32, z1: 74, bar: box(a + 6, st + 6, them - a - 14, 28), menu: { x: X(R - 20), y: st + 22 }, map: { x: X(R - 66), y: st + 22 } });
      [L.ink, L.press] = two(C1, wi, 140 - wi - wp, wp, y1, h1); const h2 = (end - y1 - 26) / 2; L.INK = box(C1, y1, 140, h2); L.PRESS = box(C1, y1 + h2 + 22, 140, h2); L.heart = box(a + 6, py + 1, 52, 52); const x1 = them - 10; for (let i = 0; i < p; i++) L.pocket.push(box(x1 - (p - i) * 32 + 4, py + 6, 28, 42)); row(a + 6, x1, py + 55, min(50, end - py - 60), 60); L.purse = { x: x1 - p * 32 - (p ? 8 : 0), y: py + 14 };
      L.ground = poly([[C1 - 6, y1 - 7], [R - 40, y1 - 4], [W + 4, y1 - 8], [W + 4, H + 4], [C1 - 9, H + 4]]); L.gy0 = y1 - 10; L.gl = C1 - 10; const low = gy - r - 4;
      L.zone = { go: box(C1 - 8, low, W - C1 + 8, H - low), sum: box(C1 - 8, y1 - 6, W - C1 + 8, h1 + 9), hold: box(C1 - 8, hy - 3, W - C1 + 8, low - hy + 3), hearts: box(0, py - 4, a + 62, 53), foe: box(0, 0, them, top + 26), chart: box(R - 92, 0, 48, st + 44), menu: box(R - 44, 0, W - R + 44, st + 44) };
    } else {
      const more = end - py - 108, k = clamp((W - a - e) / 1024, 0.86, 1), r = 72 + more * 0.25, R = W - e, gx = R - r - 1, wh = 128 * k, wp = 94 * k, wi = 126 * k, h1 = 77 + more * 0.5, y1 = py + (end - py - h1) / 2 + 3, xh = gx - r - 5 - wh, xp = xh - 11 - wp, xi = xp - 30 - wi, left = xi - 11, hh = 54 + more * 0.3; Object.assign(L, { r, gx: X(gx), gy: end - r - 3, hold: box(xh, y1 + (h1 - hh) / 2, wh, hh), z0: 54, z1: 72, bar: box(a + 11, st + 10, R - a - 104, 35), menu: { x: X(R - 27), y: st + 26 }, map: { x: X(R - 68), y: st + 26 } });
      const big = R - 14 - xi - 36, w2 = round(big * 0.41); [L.ink, L.press] = two(xi, wi, 30, wp, y1, h1); [L.INK, L.PRESS] = two(xi, big - w2, 36, w2, py + 11, end - py - 20); L.heart = box(a + 6, py + 11 + more * 0.3, 83, 83); const hs = 54 + more * 0.6, ys = end - hs - 13, x1 = left - 14; for (let i = 0; i < p; i++) L.pocket.push(box(x1 - (p - i) * 38 + 4, ys, 34, hs)); row(a + 104, x1 - p * 38 - (p ? 8 : 0), ys, hs, hs + 8); L.purse = { x: x1, y: py + 8 };
      L.ground = poly([[left + 1, py + 1], [lerp(left, W, 0.45), py + 4], [W + 4, py - 2], [W + 4, H + 4], [left - 10, H + 4]]); L.gy0 = py - 8; L.gl = left - 14;
      L.zone = { go: box(gx - r - 2, L.gy - r, W, H), disc: py, sum: box(left, py, xh - 3 - left, H - py), hold: box(xh - 3, py, wh + 6, H - py), hearts: box(0, py, a + 98, H - py), foe: box(0, 0, R - 92, top + 26), chart: box(R - 90, 0, 44, top), menu: box(R - 46, 0, W - R + 46, top) };
    }
    if (flip) { L.at.reverse(); L.pocket.reverse(); } L.gr = flip ? W - L.gl : W + 4; L.gl = flip ? -4 : L.gl; L.c = L.at[0].y; L.right = L.side = 0; return L;
  }
  const seam = (L) => { const [a, b] = boxes(L, true); if (L.stack && (C0 || crash)) return { x: a.x + a.w / 2, y: (a.y + a.h + b.y) / 2, w: a.w, h: 40 }; return { x: (a.x + a.w + b.x) / 2, y: b.y + b.h / 2, w: 40, h: b.h }; }, boxes = (L, there) => (there && (C0 || crash) ? [L.INK, L.PRESS] : [mixed(L.ink, L.INK, grow), mixed(L.press, L.PRESS, grow)]);

  // ---------------------------------------------------------------- the head
  /* A boss has more than one life, and the bar is the one he is in: from where the last round ended to where this one does. No blow goes past that end (Step.floor), so whatever GO! promises beyond it is simply more than enough */
  const endOf = () => S.ends[S.phase - 1] || 0, roundOf = () => max(1, ((S.phase > 1 && S.ends[S.phase - 2]) || S.hpMax) - endOf()), leftOf = (hp) => max(0, hp - endOf()), toCome = () => max(0, S.ends.length + 1 - S.phase), share = (hp) => clamp(leftOf(hp) / roundOf());
  const bar = { part: 1, read: 1, born: 9, hurt: 9, line: 9, flash: null, bits: [] };
  let owed = 0;      // promised or counted, and not taken yet
  const biting = () => (C0 || owed ? max(owed, C0 ? C0.now : 0) : S.worth ? S.worth.total : 0);
  /* the widest number that can come up in this round: 25K is short, 18.3K and 8,400 are not */
  const widest = (z) => (roundOf() >= 1e4 ? max(wide('0,000', z), wide('00.0K', z)) : wide(fmt(roundOf()).replace(/\d/g, '0'), z));
  /* the map lies next to the menu, if there is a day with a map: what comes after this fight is worth knowing in the middle of it */
  const charted = () => !!(theRun && !theRun.toy && theRun.map);
  const barAt = (L) => { if (L.across) return Object.assign({}, L.bar, { z: round(L.bar.h * 0.7), num: widest(round(L.bar.h * 0.7)) + 20 + 11 * toCome() }); const y = L.safe + (L.tall ? 9 : 7), h = L.top - y - 10, m = charted() ? 38 : 0, x = L.flip ? 42 + m : 9, w = L.W - 51 - m; return { x, y, w, h, z: round(h * 0.72), num: widest(round(h * 0.72)) + 20 + 11 * toCome() }; };
  /* what is said under the name. a: loud and red, b: the sentence, paper: it lies on a strip of paper */
  function line() {
    if (S.hp <= 0 || S.flying) return null; const f = bar.flash; if (f && ran < f.until) return { a: f.text, b: '', paper: true }; const q = S.omen;
    if (q) { const sp = ((R().SUBJECTS || {})[q.id] || {}).special || {}, n = q.in || 1; return { a: n > 1 ? put(SAY.later, { n }) : SAY.next, b: sp.short || sp.name || '', name: sp.name, paper: true }; } return S.trick ? { b: S.trick, loud: bar.line < 1.4 } : null;
  }
  function drawHead(g, L, dt) {
    bar.hurt += dt; bar.line += dt; bar.born += dt; const goal = leftOf(S.hp); bar.read = abs(bar.read - goal) < 1 ? goal : lerp(bar.read, goal, 1 - exp(-dt * 14)); const b = barAt(L), max1 = b.w - b.num, full = calm() ? 1 : clamp(bar.born / 0.34), u = bar.part * full, take = min(u, biting() / roundOf()), said = S.name ? line() : null, menu = pressed('menu'), chart = pressed('chart'); purse.down = crowded(L, said);
    keep(g, 'head', [S.name, S.hpMax, S.phase, u.toFixed(4), take.toFixed(4), round(bar.read), said && said.a, said && said.b, said && said.loud, menu, L.flip, charted(), chart, String(S.candy).length].join('~'), 0, L.top + (L.short ? 50 : 30), (q) => {
      { const v = Stage.view, W = L.short ? L.room + L.a : L.W, w = L.short ? min(W + 2, L.flip ? L.W - v.pr / v.z + 7.6 : v.pl / v.z + 7.6) : W + 2, up = v.pt / v.z, P = [[-2, -2], [L.short ? w + 9 : w, -2], ...(L.short ? [[w + 9, up], [w, up + 1]] : []), [w, L.top - 3], [W * 0.6, L.top - 1], [-2, L.top + 2]];      /* w: on a phone lying across it ends where the paper begins, or it would cut a step into its edge. Above the paper (up) it goes on, or their window would look out there */ area(q, L.flip && L.across ? P.map(([x, y]) => [L.W - x, y]).reverse() : P, C.ink); }
      { const x = L.across ? L.menu.x : L.flip ? 23 : L.W - 22, y = L.across ? L.menu.y : b.y + b.h / 2, c = menu ? C.card : C.quiet; if (theRun && theRun.toy) fell(q, SAY.skip, x, y - 1, 19, c, 'center'); else { area(q, [[x - 11, y - 9], [x + 11, y - 8.4], [x + 10, y - 5], [x - 11, y - 5.4]], c); area(q, [[x - 10.4, y - 1.6], [x + 11, y - 2], [x + 11, y + 1.6], [x - 11, y + 1.8]], c); area(q, [[x - 11, y + 5], [x + 10.4, y + 5.4], [x + 11, y + 9], [x - 10, y + 8.4]], c); } }
      if (charted()) paintMap(q, L.across ? L.map.x : L.flip ? 62 : L.W - 61, (L.across ? L.map.y : b.y + b.h / 2) + (chart ? 1 : 0), chart ? 0.92 : 1);
      if (!S.name) return; const P = cut(b, 2), z = b.z, y = b.y + b.h / 2, tx = b.x + 11, name = fit(S.name, z, max1 - 20); area(q, P, C.back); text(q, S.name, tx, y, name, C.bone);      // as bright as the number beside it: in a dim gray the last letters looked as if they were missing (BLUE SCREE)
      text(q, fmt(round(bar.read)), b.x + b.w - 10, y, z, bar.hurt < 0.5 ? C.card : C.bone, 'right');
      const piece = (a, c, col, over) => { if (c - a < 0.002) return; q.save(); slice(q, b, max1, a, c); q.clip(); trace(q, P); q.clip(); q.fillStyle = col; q.fillRect(0, 0, L.W, L.top + 10); text(q, S.name, tx, y, name, over); q.restore(); }; piece(0, u - take, C.red, C.card); piece(u - take, u, C.yellow, C.ink);
      for (let i = toCome(); i > 0; i--) { const x = b.x + b.w - 10 - widest(z) - 11 * i; area(q, [[x + 2, b.y + 6], [x + 9, b.y + 6], [x + 6, b.y + b.h - 6], [x - 1, b.y + b.h - 6]], C.red); }
      if (said) tab(q, L, said);
    });
    /* what has just been cut off: pale for a moment, and it falls */
    bar.bits = bar.bits.filter((s) => (s.t += dt) < 0.42); bar.bits.forEach((s) => {
      const white = s.t < 0.06, f = max(0, s.t - 0.06) / 0.36, w1 = max1 * (s.b - s.a), x = b.x + max1 * (s.a + s.b) / 2, k = 1 - f * f; if (w1 < 3) return; g.save(); g.translate(x + 14 * f * s.turn, b.y + b.h / 2 + (white ? 0 : 6 + 96 * f * f)); g.rotate(s.turn * f * min(0.7, 22 / w1)); g.scale(k, k); const l = -w1 / 2, r = w1 / 2, h = b.h / 2 + (white ? 2 : 0); card(g, [[l + 5, -h], [r + 5, -h], [r - 5, h], [l - 5, h]], white ? C.card : s.col, 1, white ? 1 : 3.4); g.restore();
    });
  }
  /* a stretch of the bar, both ends cut on the slant */
  const slice = (g, b, w, a, c) => { const l = a > 0 ? b.x + w * a : b.x - 20, r = b.x + w * c, k = 5; trace(g, [[l + (a > 0 ? k : 0), b.y - 4], [r + k, b.y - 4], [r - k, b.y + b.h + 4], [l - (a > 0 ? k : 0), b.y + b.h + 4]]); };
  /* how wide the words may get. The candy lies on the same line, at the other end. If an announcement needs all of it, the candy hangs a little lower as long as that is there */
  const crowd = { key: '', v: false }, spare = (L, q) => (L.across ? L.room : L.W) - 34 - (q.a ? wide(q.a, 17) + (q.b ? 8 : 0) : 0);
  function crowded(L, q) { if (S.candy === null || !q || !q.b || L.across) return false; const key = [L.W, S.candy, q.a, q.b].join('|'); if (crowd.key !== key) { crowd.key = key; crowd.v = wide(curly(q.b), 14.5, 'Pencil') > spare(L, q) - purseWide() - 4; } return crowd.v; }
  const roomFor = (L, q) => spare(L, q) - (S.candy === null || L.across || crowded(L, q) ? 0 : purseWide() + 4);
  /* the black behind a line goes up to the bar and no further, or the bar would be thinner over the words than beside them */
  const plate = (L, y) => (L.across ? max(y - 5, L.bar.y + L.bar.h + 1) : y - 5);
  function tab(g, L, q) {
    if (L.short) return strip(g, L, q); const y = L.top - 1, h = q.paper ? 25 : 21, z = 17, a = q.a ? wide(q.a, z) + (q.b ? 8 : 0) : 0, room = roomFor(L, q); let s = curly(q.b), k = q.paper ? 17 : 16; const wideOf = () => wide(s, k, 'Pencil'); while (k > 14 && wideOf() > room) k -= 0.5; if (wideOf() > room) { while (s.includes(' ') && wide(s + '\u2026', k, 'Pencil') > room) s = s.replace(/[\s,]*\s\S*$/, ''); s += '\u2026'; }
    const w = 11 + a + (s ? wideOf() : 0) + 13, X = (x) => (L.flip ? L.W - x : x), P = [[X(-4), y], [X(w + 5), y], [X(w - 2), y + h], [X(-4), y + h + 0.6]]; if (L.flip) P.reverse(); const y5 = plate(L, y); area(g, [[X(-4), y5], [X(w + 6.4), y5], [X(w + 4), y + 3], [X(-4), y + 3]], C.ink); if (q.paper) card(g, P, C.card, 1, 4.6); else area(g, P, C.ink); const x0 = L.flip ? L.W - w + 2 : 11, m = y + h / 2 - (q.paper ? 0 : 1.4);
    if (q.a) text(g, q.a, x0, m, z, C.red); if (s) fell(g, s, x0 + a, m, k, q.paper ? C.ink : q.loud ? C.card : C.bone);
  }
  /* the same on a phone that lies across: there is less room beside each other and more below, so it may take two lines */
  function strip(g, L, q) {
    const z = 16, room = L.room - 24, s = curly(q.b || ''), wideOf = (t, k) => wide(t, k, 'Pencil'), a = q.a ? wide(q.a, z) + (s ? 7 : 0) : 0, words = s.split(' '); let best = [s], k = 16, w1 = a + wideOf(s, k);
    if (w1 > room && words.length > 1) { w1 = 1e9; for (let i = q.a ? 0 : 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], w = max(a + wideOf(l[0], k), wideOf(l[1], k)); if (w < w1) { w1 = w; best = l; } } }
    if (w1 > room) { const f = max(0.8, room / w1); k = floor2(k * f); w1 = max(a + wideOf(best[0], k), best[1] ? wideOf(best[1], k) : 0); } const w = w1 + 22, h = best.length > 1 ? 37 : 23, y = L.top - 1, X = (x) => (L.flip ? L.W - x : x), P = [[X(-4), y], [X(L.a + w + 5), y], [X(L.a + w - 2), y + h], [X(-4), y + h + 0.6]]; if (L.flip) P.reverse();
    const y5 = plate(L, y); area(g, [[X(-4), y5], [X(L.a + w + 6), y5], [X(L.a + w + 4), y + 3], [X(-4), y + 3]], C.ink); if (q.paper) card(g, P, C.card, 1, 4.6); else area(g, P, C.ink); const x0 = L.flip ? L.W - L.a - w + 6 : L.a + 9, y0 = y + (best.length > 1 ? 11 : h / 2 - (q.paper ? 0 : 1)), col = q.paper ? C.ink : q.loud ? C.card : C.bone;
    if (q.a) text(g, q.a, x0, y0, z, C.red); fell(g, best[0], x0 + a, y0, k, col); if (best[1]) fell(g, best[1], x0, y0 + 15.5, k, col);
  }
  /* your candy, on a tab of its own under the lines. Some HOLDs cost it, some things of yours eat it: it says how much is left, and hops when that changes */
  const purse = { pop: spring(), t: 9, up: false, low: 0, down: false }, purseWide = () => 47 + wide(String(S.candy), 19), purseAt = (L) => { if (L.across) { const w = purseWide(); return { x: !L.flip ? L.purse.x - w : L.short ? L.W - L.purse.x : L.W - L.room - L.a + L.purse.x - w, y: L.purse.y, w, h: 25 }; } const w = purseWide(), y = L.top - 1 + 25 * (1 - (1 - purse.low) ** 3); return { x: L.flip ? 0 : L.W - w, y, w, h: 25 }; };
  /* Mirrored on a computer it does not go to the other side: they are not mirrored, and there hangs the hand they lean on */
  /* t: where its black begins. Hanging lower it ends at the strip of paper above it, or it would bite a piece out of that */
  function drawPurse(g, L, dt) {
    if (S.candy === null || !S.name) return; purse.pop.step(dt); purse.t += dt; purse.low = calm() ? +purse.down : clamp(purse.low + (purse.down ? dt : -dt) / 0.16); const b = purseAt(L), X = (x) => (L.flip && !L.across ? L.W - x : x), l = L.across ? b.x : L.W - b.w, y = b.y, h = b.h, k = purse.pop.x, hot = purse.t < 0.6, t = y - 4 + 5 * purse.low, P = [[X(l - 5), t], [X(L.W + 4), t], [X(L.W + 4), y + h], [X(l + 2), y + h - 0.6]]; if (L.flip) P.reverse(); if (!L.across) area(g, P, C.ink);
    const cx = X(l + 18), m = y + h / 2 - 2; at(g, cx, m, k, () => BT.Icons.draw(g, 'candy', 0, 0, 29)); at(g, X(l + 35 + (b.w - 9 - 35) / 2), m, k, () => text(g, String(S.candy), 0, 0, 19, hot ? (purse.up ? C.yellow : C.rose) : S.candy ? C.card : C.rose, 'center'));
  }
  function drain(hp, col) { const a = share(hp), b = bar.part; if (a < b - 0.0005) { if (!calm()) bar.bits.push({ a, b, t: 0, turn: bar.bits.length % 2 ? -1 : 1, col }); bar.hurt = 0; } S.hp = hp; bar.part = a; }

  // ---------------------------------------------------------------- INK x PRESS
  /* open: how far the yellow has slid in. grow: 0 the panel, 1 the counter. crash: they have just run into each other */
  let open = 0, shut = null, grow = 0, crash = null, shake = 0, chips = [], shards = [], tail = false;
  const num = { ink: { x: 0, to: 0, pop: spring(), y: spring(0, 1500, 52), turned: 0 }, press: { x: 0, to: 0, pop: spring(), y: spring(0, 1500, 52), turned: 0 }, go: { x: 0, to: 0, pop: spring(), y: spring(0), turned: 0 } }, go = { size: spring(), push: spring(0, 1400, 60), breath: 0.3, sent: 0 }, slip = { size: spring(), push: spring(0, 1400, 60) };
  const lit = () => !!S.worth, awake = () => lit() || !!C0 || tail;
  function drawPanel(g, L, dt) {
    const on = awake(), few = low(); if (on) { shut = null; open = calm() ? 1 : walk(open, 1, dt / 0.17); } else if (open > 0) { if (!shut) shut = { crash: !!crash }; open = calm() ? 0 : walk(open, 0, dt / (shut.crash ? 0.11 : 0.15)); } if (C0 || tail) grow = calm() ? 1 : walk(grow, 1, dt / 0.09); else if (lit()) grow = calm() ? 0 : walk(grow, 0, dt / 0.12); else if (open <= 0) grow = 0; shake *= exp(-dt * 16);
    for (const k of ['ink', 'press', 'go']) { const q = num[k]; q.x = C0 || abs(q.to - q.x) <= 1 || calm() ? q.to : lerp(q.x, q.to, 1 - exp(-dt * 34)); q.pop.step(dt); q.y.step(dt); q.turned = max(0, q.turned - dt); } go.breath = lerp(asks() && !few && !calm() ? 0.5 - 0.5 * cos(now * TAU * 1.1) : 0.3, go.breath, exp(-dt * 12)); go.size.step(dt); go.sent = max(0, go.sent - dt); go.push.to = pressed('go') || S.flying || go.sent > 0 ? 1 : 0; go.push.step(dt); slip.push.to = pressed('hold') ? 1 : 0; slip.push.step(dt); slip.size.step(dt);
    const ground = L.ground || [[-3, L.py + 1], [L.W * 0.3, L.py - 2], [L.W * 0.62, L.py + 1.5], [L.W + 3, L.py - 3], [L.W + 3, L.H + 3], [-3, L.H + 3]], y0 = L.across ? L.gy0 : L.py - 8, gl = L.across ? L.gl : 0, gr = L.across ? L.gr : L.W, gw = L.across ? gr - gl : 0;
    const y9 = L.across ? min(y0, L.gy - L.r - 4) : y0;      // GO! sticks out of the strip, asleep as well
    if (open < 1) keep(g, 'night', [L.flip, L.tall].join(), y9, L.H - y9, (q) => {
      q.save(); q.translate(0, -3); area(q, ground, C.ink); q.restore(); if (L.short) { q.fillStyle = C.ink; q.fillRect(L.flip ? gr - 7 : gl, y9, 7, L.H - y9); }      // it begins on the slant, and in the wedge beside the page a little of what the blow has left behind would shine through
      const z = L.tall ? 17 : 15, word = (b, k, s, f, n = 1) => { const m = mid(b); area(q, cut(b, k), C.sleep); text(q, s, m.x, m.y, fit(s, z * n, b.w - 8, f), C.dream, 'center', f); };      // the three words have the same letters here as on every card (BT.Type.KEYS)
      word(L.ink, 0, SAY.ink, 'KeyInk', 1.12); word(L.press, 1, SAY.press, 'KeyPress', 0.92); times(q, (L.ink.x + L.ink.w + L.press.x) / 2, L.ink.y + L.ink.h / 2, L.stack ? 0.55 : 0.95, C.sleep); word(L.hold, 2, SAY.write, 'Thick', 1.04); disc(q, L.gx, L.gy, L.r * 0.97, 0, C.sleep); shout(q, L.gx, L.gy, L.r * 1.36, C.ink);
    }, gl, gw);
    if (open > 0) {
      g.save(); const e = open * open * (3 - 2 * open), k = 22;
      if (open < 1) { const q = seam(L), A = shut && shut.crash ? lerp(q.x, gl - k * 2, e) : shut ? lerp(gr + k * 2, gl - k * 2, e) : gl - k * 2, B = shut && shut.crash ? lerp(q.x, gr + k * 2, e) : shut ? gr + k * 3 : lerp(gl - k, gr + k * 2, e); trace(g, [[A + k, y0 - 4], [B + k, y0 - 4], [B - k, L.H + 4], [A - k, L.H + 4]]); g.clip(); }
      /* nothing moves on it but the two discs: the rest is a picture */
      const flat = open >= 1 && grow <= 0 && !crash && !shut && !(shake > 0.05) && !C0 && slip.push.x === 0 && slip.size.x === 1 && ['ink', 'press'].every((k) => { const q = num[k]; return q.x === q.to && q.pop.x === 1 && q.y.x === 0 && q.turned <= 0; });
      if (flat) { keep(g, 'day', [L.flip, L.tall, num.ink.to, num.ink.any, num.press.to, num.press.any, tail, lit(), asks(), !!S.tent, S.hand.join(), S.next, S.hearts, S.risk ? JSON.stringify(S.risk) : ''].join('~'), y0 - 1, L.H - y0 + 1, (q) => { area(q, ground.map(([x, y]) => [x, y - 3]), C.ink); area(q, ground, C.yellow); drawHold(q, L); counter(q, L); }, gl, gw); drawGo(g, L); }
      else { area(g, ground.map(([x, y]) => [x, y - 3]), C.ink); area(g, ground, C.yellow); if (shake > 0.05 && !calm()) g.translate(noise1(now * 60, 1) * shake, noise1(now * 60, 2) * shake);
      if (!crash && !(shut && shut.crash)) { if (grow < 0.6) drawHold(g, L); if (grow < 1) drawGo(g, L); counter(g, L); } } g.restore();
    }
    drawCrash(g, L, dt);
  }
  /* pop: a number hops when something is added, but one that fills its box already does not hop out of it. Hop on hop it would grow over the edge of the screen just when it is big */
  function counter(g, L) {
    const [A, B] = boxes(L), u = grow, z0 = L.z0 || (L.tall ? 47 : 37), z1 = L.z1 || (L.tall ? 92 : 74), count = !!C0 || tail || !lit();
    const one = (b, k, word, q, own, f, n) => {
      const flip = q.turned > 0, col = flip ? C.card : own, over = flip ? C.ink : C.card, m = mid(b), p = 1 + (q.pop.x - 1) * lerp(0.35, 0.22, u), s = count && !q.any ? '' : brief(abs(q.to - q.x) < 1 ? q.to : round(q.x)); g.save(); g.translate(m.x, m.y + q.y.x); g.scale(p, p); g.translate(-m.x, -m.y); card(g, cut(b, k), col, 1.4, lerp(5, 7, u)); const zw = lerp(L.tall ? 13 : 11.5, L.tall ? 19 : 16, u) * n, in1 = L.stack ? lerp(5, 11, u) : lerp(9, 11, u); text(g, word, b.x + in1, b.y + lerp(L.tall ? 12.5 : 10, L.tall ? 17 : 14, u), L.stack ? fit(word, zw, b.w - in1 * 2, f) : zw, over, 'left', f);
      if (s) { const z = fit(broad(q.to), lerp(z0, z1, u), b.w - lerp(14, 18, u)), w = wide(s, z), x = lerp(b.x + b.w - 8 - w / 2, m.x, u), y = b.y + b.h - lerp(z0 * 0.355 + (L.tall ? 7 : 5.5), (b.h - 18) / 2 + 3, u); const pop = min(q.pop.x, max(1, min((b.w - 4) / w, u > 0.5 ? (b.h / 2 - 7) / (z * 0.36) : 9))); g.translate(x, y); g.scale(pop, pop); text(g, s, 0, 0, z, over, 'center'); } g.restore();
    };
    one(A, 0, SAY.ink, num.ink, C.blue, 'KeyInk', 1.2); one(B, 1, SAY.press, num.press, C.ink, 'KeyPress', 0.92); if (L.stack) { const p = L.ink, q = L.INK; times(g, lerp((p.x + p.w + L.press.x) / 2 + 1, q.x + q.w / 2, u), lerp(p.y + p.h / 2, (q.y + q.h + L.PRESS.y) / 2, u), lerp(0.55, 0.9, u), C.ink); } else times(g, (A.x + A.w + B.x) / 2 + lerp(1.4, 2.2, u), mid(A).y + 1, lerp(0.92, 1.38, u), C.ink);
  }
  /* the poster's two discs, and black where they lie over each other. gap: how far they are apart. While it waits they breathe, unless somebody's heart has something more important to say */
  function drawGo(g, L) {
    const u = grow, b = go.breath, p = go.push.x, R1 = L.r * go.size.x * (1 - 0.04 * p) * (1 - 0.3 * u), d = L.r * (0.07 + 0.022 * b) * (1 - 0.9 * p) * (1 - u) * (1 + (go.size.x - 1) * 2), x = lerp(L.gx, mid(L.PRESS).x, u), y = L.gy;
    disc(g, x - d, y - d, R1, 0, C.blue); disc(g, x + d, y + d, R1, 1, C.red); g.save(); g.translate(x - d, y - d); g.scale(R1 / 100, R1 / 100); g.clip(art.disc[0]); g.translate(2 * d * 100 / R1, 2 * d * 100 / R1); g.fillStyle = C.ink; g.fill(art.disc[1]); g.restore(); if (u > 0.3) return;
    const w = S.worth, ko = w && w.ends === 'it', q = num.go; shout(g, x, y - R1 * 0.27, R1 * 1.36, C.yellow, ko); if (!w && !tail) return; const s = brief(abs(q.to - q.x) < 1 ? q.to : round(q.x)) + (w && (!w.sure || w.total > w.damage) ? '+' : ''); at(g, x, y + R1 * 0.42, q.pop.x, () => text(g, s, 0, 0, fit(broad(q.to) + (s.endsWith('+') ? '+' : ''), R1 * 0.66, R1 * 1.42), C.card, 'center'));
  }
  /* HOLD, and what it costs for sure. If the next mark is a special one it lies there as well: that is what waiting is good for. As long as there is nothing to decide its place belongs to the mark in your hand, if there is anything special in your case */
  const asks = () => S.ask || !!(S.tent && S.tent.hold), showsMark = () => S.special && !S.ask && !S.tent && !S.over && !S.flying;
  /* WRITE is another button that lies in the same place: yours, so it is blue, with the mark on it. Nobody shall look for HOLD in it */
  function drawWrite(g, L) {
    if (!S.tent || asks() || S.flying) return; const b = L.hold, m = mid(b), z = L.tall ? 25 : 22, p = slip.push.x, k = slip.size.x, w = wide(SAY.write, z), i = z * 1.15; g.save(); g.translate(m.x, m.y + 3 * p); g.scale(k, k); g.translate(-m.x, -m.y); card(g, cut(b, 2), C.blue, 1.4, 5 - 3 * p, open > 0.5 ? C.ink : C.card); text(g, SAY.write, m.x - w / 2 + i / 2, m.y, z, C.card); nib(g, m.x - w / 2 - i / 2, m.y, i); g.restore();
  }
  /* a pencil, its point down */
  const nib = (g, x, y, z) => at(g, x, y, z / 100, () => { g.rotate(0.62); area(g, [[-17, -50], [17, -50], [17, 22], [0, 56], [-17, 22]], C.card); area(g, [[-17, -34], [17, -34], [17, -25], [-17, -25]], C.blue); area(g, [[-7, 42], [7, 42], [0, 57]], C.ink); area(g, [[-17, 20], [17, 20], [15, 25], [-15, 25]], C.blue); });
  function drawHold(g, L) {
    const b = L.hold, m = mid(b), z = L.tall ? 24 : 21; if (!asks()) { if (S.tent) return; const two = S.hand.filter((k) => k).length > 1; area(g, cut(b, 2), C.ochre); text(g, two ? SAY.write : SAY.hold, m.x, m.y, z - 4, '#b98700', 'center', two ? 'Thick' : 'KeyHold'); return; }
    const lost = S.risk ? S.risk.hearts : 0, dead = lost >= S.hearts && lost > 0, pay = !lost && S.risk ? S.risk.candy || 0 : 0, n = lost || pay, p = slip.push.x, k = slip.size.x; g.save(); g.translate(m.x, m.y + 3 * p); g.scale(k, k); g.translate(-m.x, -m.y); card(g, cut(b, 2), dead ? C.red : C.card, 1.4, 5 - 3 * p); const ink = dead ? C.card : C.ink, red = dead ? C.card : C.red, next = S.next && S.next !== 'x' && !dead ? (L.tall ? 28 : 24) : 0; if (next) glyph(g, S.next, b.x + b.w - 8 - next / 2, m.y, next);
    /* where a HOLD has a price in candy it also says how many of them you can still pay for, in small letters under the word */
    const q = S.risk || {}, sub = q.holds === undefined || dead ? '' : pay ? put(SAY.enough, { n: q.holds }) : !q.holds && q.takes ? put(SAY.broke, { n: q.takes }) : '', up = sub ? (L.tall ? 6 : 5) : 0, zs = L.tall ? 14 : 12.5;
    if (!n) { text(g, SAY.hold, m.x - next / 2, m.y - up, z + 3 - up * 0.7, ink, 'center', 'KeyHold'); if (sub) fell(g, sub, m.x - next / 2, b.y + b.h - 9.5, zs, red, 'center'); } else {
      /* the word, what it costs and the heart lie side by side: where that is too wide for the button all of it gets a little smaller, so that the minus does not end up on the D */
      const s = '\u2212' + n, gap = pay ? 10 : 4, z0 = z + (next ? -3 : 1), z1 = (next || sub ? z - 4 : z) * 0.96, need = wide(SAY.hold, z1, 'KeyHold') + 5 + wide(s, z0) + gap + z0 * 0.86, side = (next ? 9 : 12) + need + 12 + (next && next + 2) > b.w ? 8 : 12, x0 = b.x + (next ? min(9, side) : side), k1 = min(1, (b.w - (x0 - b.x) - side - (next && next + 2)) / need), zn = z0 * k1;
      text(g, SAY.hold, x0, m.y - up, z1 * k1, ink, 'left', 'KeyHold'); if (sub) fell(g, sub, x0, b.y + b.h - 9.5, zs, ink); const x = b.x + b.w - side - zn * 0.86 - (next && next + 2); if (pay) BT.Icons.draw(g, 'candy', x + zn * 0.43, m.y + 0.5, zn * 1.25); else small(g, x + zn * 0.43, m.y + 0.5, zn * 0.98, red); text(g, s, x - gap, m.y, zn, pay ? ink : red, 'right');
    } g.restore();
  }
  /* What you write now is big, and small arrows lead to what comes after it. Everything on the paper is yours before they write a thing; behind the tear lies what you get when they are done. When your turn begins that one moves over. Only a special one lies on white paper and says its name.
     More than there is room for: the last of them is a number (row). On a phone on its side the name has a line for every word */
  let dealt = 9; const pointer = (g, x, y, z, col) => at(g, x, y, z / 20, () => area(g, [[-10, -2.2], [1.5, -1.6], [0.6, -7.4], [10.4, 0.4], [-0.4, 7.6], [1.2, 2], [-9.6, 2.4]], col));
  /* so many small ones fit between x and end: { z, step, n, more } */
  function row(n, room, z) { let k = 1; const step = (q) => z * 0.86 * q + 10; while (n * step(k) > room && z * k > 19.5) k -= 0.03; if (n * step(k) <= room) return { z: z * k, step: step(k), n, more: 0 }; const fit1 = max(0, Math.floor((room - 19) / step(k) + 0.01)); return { z: z * k, step: step(k), n: fit1, more: n - fit1 }; }
  function drawMark(g, L, dt) {
    dealt += dt; if (!showsMark()) return; const b = L.hold, m = mid(b), hand = S.hand.filter((k) => k), k0 = hand[0], rest = hand.slice(1), odd = hand.some((k) => k !== 'x') || rest.length > 0, z = (b.h - 6) * (rest.length > 1 && !L.tall ? 0.78 : 1), nz = L.tall ? 25 : 23, tab = S.next ? nz + 16 : 0, u = calm() ? 1 : Ink.outCubic(dealt / 0.15), nx = b.x + b.w - 5 - nz / 2;
    card(g, cut(b, 2), odd ? C.card : C.dim, odd ? 1.4 : 0.6, odd ? 5 : 3); if (tab && odd) { const x = b.x + b.w - tab, y = b.y, h = b.h; area(g, [[x + 3, y + 1.5], [b.x + b.w - 1.5, y + 1.5], [b.x + b.w - 1.5, y + h - 1.5], [x - 1, y + h - 1.5], [x + 3, y + h * 0.72], [x - 2, y + h * 0.5], [x + 4, y + h * 0.26]], C.dim); }
    let x = b.x + 6 + z / 2; if (k0) glyph(g, k0, lerp(nx, x, u), m.y, lerp(nz, z, u)); x += z / 2 + 1; if (u < 0.97) return; if (S.next) { glyph(g, S.next, nx, m.y, nz); pointer(g, b.x + b.w - tab + 7, m.y, 10.5, odd ? C.ink : C.dream); }
    const end = b.x + b.w - tab; if (rest.length) { const q = row(rest.length, end - x, min(z * 0.72, 38)); for (let i = 0; i < q.n; i++, x += q.step) { pointer(g, x + 5, m.y, 10, C.ink); glyph(g, rest[i], x + 10 + q.z * 0.43, m.y, q.z); } if (q.more) { if (!q.n) { pointer(g, x + 5, m.y, 10, C.ink); x += 10; } text(g, '+' + q.more, x + 2, m.y, 16, C.blue); } return; }
    const M = R().MARKS[k0], room = end - x - 3; if (k0 === 'x' || !M || room < 24) return; x += 3; const w = M.name.split(' '); if (!L.tall) { const q = min(14, ...w.map((s) => fit(s, 14, room))), h = q * 1.02; if (q >= 9.5) w.forEach((s, i) => text(g, s, x, m.y + (i - (w.length - 1) / 2) * h, q, C.ink)); return; } const two = wide(M.name, 15) > room && w.length > 1, a = two ? w.slice(0, -1).join(' ') : M.name, c = two ? w[w.length - 1] : '', q = min(fit(a, 15, room), c ? fit(c, 15, room) : 15); text(g, a, x, m.y - (c ? 7 : 0), q, C.ink); if (c) text(g, c, x, m.y + 8, q, C.ink);
  }
  const glyph = (g, k, x, y, z) => { g.save(); if (BT.Board && BT.Board.glyph) BT.Board.glyph(g, k || 'x', x, y, z, { v: 3 }); else { g.translate(x, y); BT.Look.X(g, z, { v: 3 }); } g.restore(); };

  // ---------------------------------------------------------------- a GO! is counted
  /* two empty boxes, for the next link of the chain */
  function ready() { tail = true; for (const k of ['ink', 'press']) { num[k].any = false; num[k].x = num[k].to = 0; num[k].pop.set(calm() ? 1 : 0.8); num[k].pop.to = 1; } }
  function count(o) {
    if (o.stage === 'gone') { C0 = null; tail = false; chips = []; S.worth = null; return; }
    if (o.stage === 'slam') { if (!C0) return; chips.forEach((q) => q.land()); const L = place(); C0.now = o.damage || round(num.ink.to * num.press.to); owed = max(owed, C0.now); crash = { t: 0, at: seam(L) }; tail = C0.links > C0.k + 1 || C0.k > 0; burst(L, tail); S.worth = null; C0 = null; chips = []; if (tail) ready(); return; }
    if (!C0) { const w = S.worth; if (!(o.k > 0)) { owed = w ? w.total : 0; links = w ? w.links : 1; } C0 = { k: o.k || 0, now: 0, links, ink: 0, press: 0 }; crash = null; for (const k of ['ink', 'press']) { num[k].x = num[k].to = 0; num[k].any = false; num[k].pop.set(1); num[k].y.set(0); num[k].turned = 0; } S.ask = false; S.flying = true; if (said) said.t = max(said.t, said.dur); }
    const p = o.part || {}, ink = o.ink === undefined ? C0.ink : o.ink, press = o.press === undefined ? C0.press : o.press, which = p.press !== undefined || p.xpress !== undefined || p.link ? 'press' : p.ink !== undefined ? 'ink' : o.stage; C0.ink = ink; C0.press = press; if (ink && press) C0.now = max(C0.now, round(ink * press));
    /* the numbers are what has been counted by now, whoever lands first */
    const land = (hard) => { if (!C0) return; const q = num[which], n = C0[which]; q.any = true; q.pop.kick(hard ? 15 : which === 'press' ? 7 : min(10, 5 + abs(n - q.to) / 14)); q.to = n; if (!calm()) { q.y.x = which === 'ink' ? -5 : hard ? -24 : -13; q.y.v = 0; if (hard) q.turned = 0.05; } if (which === 'press') shake = max(shake, hard ? 9 : 4); };
    const id = p.id, by = p.xpress !== undefined, n = by ? p.xpress : which === 'ink' ? p.ink : p.press; if (id) wake(id); if (p.foe) bar.line = 0;
    if (!(id || p.foe || p.k) || n === undefined || calm()) return land();
    /* one tag for everything one and the same thing adds X by X: it adds up in its slot */
    const perX = id && p.r !== undefined, s = by ? '\u00d7' + brief(n) : (n < 0 ? '\u2212' : '+') + brief(abs(n)), old = perX && chips.find((q) => q.id === id && q.which === which && !q.gone); if (perX) { land(); if (old) { old.n += n; old.s = '+' + brief(old.n); old.t = min(old.t, 0.06); return; } }
    const a = id ? spot1(id) : p.r !== undefined && BT.Board && BT.Board.at ? unit(BT.Board.at(p.r, p.c)) : null, to = mid(place()[which === 'ink' ? 'INK' : 'PRESS']); chips.push({ id, n, s, which, foe: p.foe, big: by, x: a ? a.x : to.x, y: a ? a.y - (id ? a.h / 2 + 7 : 0) : to.y - 130, t: 0, wait: perX ? 0.16 : 0.05, land: once(() => { if (!perX) land(by); }) });
  }
  let links = 1; const once = (f) => { let on = true; return () => { if (on) { on = false; f(); } }; }, unit = (q) => { const z = Stage.view.z || 1; return q && { x: q.x / z, y: q.y / z }; };
  /* what somebody adds stands on him for a moment, then it is thrown into the box */
  function drawChips(g, L, dt) {
    chips = chips.filter((q) => {
      q.t += dt; const u = clamp((q.t - q.wait) / 0.11), o = L[q.which === 'ink' ? 'INK' : 'PRESS'], b = { x: q.id ? clamp(q.x, o.x + 24, o.x + o.w - 24) : o.x + o.w / 2, y: q.id ? o.y + o.h - 1 : o.y + 2 }; if (u >= 1) { q.gone = true; q.land(); return false; } const e = u * u, x = lerp(q.x, b.x, e), y = lerp(q.y, b.y, e) - (q.id ? 6 : 20) * sin(u * PI), z = q.big ? 30 : 23, k = (q.t < 0.05 ? lerp(1.6, 1, q.t / 0.05) : 1) * lerp(1, 0.9, u), w = wide(q.s, z) / 2 + 9, h = z * 0.56;
      at(g, clamp(x, w * k + 5, L.W - w * k - 5), y, k, () => { card(g, [[-w, -h + 1], [w + 1, -h], [w, h], [-w + 1, h - 1]], q.foe ? C.red : q.which === 'ink' ? C.blue : C.ink, 1.6, 4, q.which === 'ink' || q.foe ? C.ink : C.card); text(g, q.s, 0, 0, z, C.card, 'center'); }); return true;
    });
  }
  /* they run into each other, and for a moment there are splinters of both */
  function burst(L, stays) { if (calm()) return; const q = seam(L); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU + (Math.random() - 0.5) * 0.5, v = 300 + Math.random() * 260; shards.push({ x: q.x + cos(a) * 34, y: q.y + sin(a) * 22, vx: cos(a) * v, vy: sin(a) * v * 0.7, a: a + (Math.random() - 0.5), w: (Math.random() - 0.5) * 16, z: 11 + Math.random() * 11, k: 0.3 + Math.random() * 0.4, col: i % 3 ? C.blue : stays ? C.ink : C.yellow, t: 0 }); } }
  function drawCrash(g, L, dt) {
    if (crash) { const q = crash, t = (q.t += dt), A = L.INK, B = L.PRESS; if (t > 0.15 || calm()) crash = null; else { const e = clamp(t / 0.045), f = clamp((t - 0.05) / 0.09), w = (1 - f * f), one = (b, k, col, side) => { if (L.stack) { const y0 = side < 0 ? b.y : lerp(b.y, q.at.y - 6, e), y1 = side < 0 ? lerp(b.y + b.h, q.at.y + 6, e) : b.y + b.h, c = { x: 0, y: lerp(y0, q.at.y - 10, max(f, side < 0 ? e * 0.42 : 0)), w: max(2, b.w * w * (1 + 0.1 * sin(e * PI))), h: 0 }; c.h = max(3, lerp(y1, q.at.y + 10, max(f, side > 0 ? e * 0.42 : 0)) - c.y); c.x = q.at.x - c.w / 2; return card(g, cut(c, k), col, 1.4, 6 * w); } const x0 = side < 0 ? b.x : lerp(b.x, q.at.x - 6, e), x1 = side < 0 ? lerp(b.x + b.w, q.at.x + 6, e) : b.x + b.w, c = { x: lerp(x0, q.at.x - 10, max(f, side < 0 ? e * 0.42 : 0)), y: 0, w: 0, h: max(2, b.h * w * (1 + 0.1 * sin(e * PI))) }; c.w = max(3, lerp(x1, q.at.x + 10, max(f, side > 0 ? e * 0.42 : 0)) - c.x); c.y = q.at.y - c.h / 2; card(g, cut(c, k), col, 1.4, 6 * w); }; one(A, 0, C.blue, -1); one(B, 1, C.ink, 1); } }
    shards = shards.filter((s) => (s.t += dt) < 0.24); shards.forEach((s) => { const u = s.t, k = s.z * (1 - (u / 0.24) * (u / 0.24)); g.save(); g.translate(s.x + s.vx * u, s.y + s.vy * u + 900 * u * u); g.rotate(s.a + s.w * u); card(g, [[-k, -k * s.k], [k, -k * 0.2], [-k * 0.3, k * s.k]], s.col, 0.8, 2.4); g.restore(); });
  }

  // ---------------------------------------------------------------- your heart
  /* How full it is one can see from the door, how many that are stands on it. With few left it beats, and nothing else does */
  const low = () => S.hearts <= max(3, S.heartsMax * 0.2), life = { level: 1, hurt: 9, gain: 9, beat: 9, asked: 9, bits: [] };
  function lose(n, left) { S.hearts = left; if (n > 0) { life.white = life.hurt > 0.34; life.hurt = 0; if (!calm()) for (let i = 0; i < min(7, 2 + n); i++) { const a = -0.4 - Math.random() * 2.4, v = 90 + Math.random() * 150; life.bits.push({ vx: cos(a) * v, vy: sin(a) * v, a: Math.random() * 6, w: 14 * (Math.random() - 0.5), z: 3 + Math.random() * 5, t: 0 }); } } else life.gain = 0; }
  /* they bite, and one hears every heart of it. A big mouthful goes faster, never slower than a blow would last */
  let bite = 0, eating = null;      // while they are at it: a second mouthful goes on from there, and what gives you hearts back waits until they have finished
  async function bitten(n, left) { const me = ++bite, steps = min(n, 6), pause = clamp(0.5 / max(1, steps), 0.08, 0.16); let gone = 0; for (let i = 0; i < steps; i++) { if (me !== bite) return; const m = round(n * (i + 1) / steps) - gone; gone += m; lose(m, left + n - gone); sfx('heart_bite', { more: true, vol: 0.8 + 0.2 * (i === steps - 1), pitch: -1.5 * i }); await wait(i === steps - 1 ? 0.12 : pause); } }
  const lub = (q) => (q < 0 ? 0 : min(1, q / 0.05) * exp(-max(0, q - 0.05) * 9));
  function drawHeart(g, L, dt) {
    const h = life, b = mid(L.heart), still = calm(), to = clamp(S.hearts / max(1, S.heartsMax)); h.level = still ? to : lerp(h.level, to, 1 - exp(-dt * 16)); h.beat += dt; h.hurt += dt; h.gain += dt; h.asked += dt; if (low() && S.hearts > 0 && h.beat > 0.95 && h.asked > 1.6) h.beat = 0;
    const p = still ? 0 : lub(h.beat) + 0.7 * lub(h.beat - 0.22), e = still ? 0 : exp(-h.hurt * 9), z = b.w / 100 * (1 + 0.14 * p * (low() ? 1 : 0.5) - 0.2 * e * cos(h.hurt * 34) + (still ? 0 : 0.22 * exp(-h.gain * 7) * sin(h.gain * 24))), dark = L.across || open < 0.5, white = h.white && h.hurt < 0.05 && !still, A = art.heart;
    h.bits = h.bits.filter((q) => (q.t += dt) < 0.5); h.bits.forEach((q) => { const u = q.t, k = q.z * (1 - u / 0.55); g.save(); g.translate(b.x + q.vx * u, b.y - 6 + q.vy * u + 620 * u * u); g.rotate(q.a + q.w * u); area(g, [[-k, -k * 0.6], [k, 0], [-k * 0.4, k]], C.red); g.restore(); });
    g.save(); g.translate(b.x + noise1(now * 40, 3) * e * 6, b.y + 1 + noise1(now * 40, 4) * e * 4); g.scale(z, z); g.lineJoin = 'miter'; g.miterLimit = 3;
    /* as long as nothing in it is changing it is a picture, whatever it does as a whole */
    const s = String(max(0, S.hearts)), z0 = b.w / 100, body = (g) => {
    if (dark) { g.lineWidth = 9; g.strokeStyle = C.card; g.stroke(A.out.p[0]); }
    A.out.fill(g, C.ink); if (white) A.inn.fill(g, C.card); else { A.inn.fill(g, low() ? C.deep1 : C.ink); g.save(); A.inn.clip(g); const y = h.level > 0.995 ? -60 : lerp(24, -40, h.level), s = 7; area(g, [[-60, y + s], [60, y - s], [60, 70], [-60, 70]], C.red); g.restore(); g.save(); A.out.clip(g); art.dark.fill(g, C.ink); g.restore(); if (h.level > 0.72) art.shine.fill(g, C.rose); }
    text(g, s, -2, -4, s.length > 2 ? 36 : s.length > 1 ? 45 : 54, white ? C.red : C.card, 'center'); };
    if (white || abs(h.level - to) > 0.002) body(g); else { h.level = to; still1(g, 'heart', [to, dark, low(), s].join(), 66, z0, body, (q) => { q.lineJoin = 'miter'; q.miterLimit = 3; }); } g.restore();
    /* and out of how many. Smaller, at its foot, and it does not beat */
    const m = '/' + S.heartsMax, k = L.tall ? 17 : 16, x = (L.across && L.flip ? min(b.x + b.w * 0.5 + 8, L.W - 5) : b.x + b.w * 0.5 + 8) - wide(m, k), y = b.y + b.w * 0.36; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.font = `${k}px Thick`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.strokeText(m, x, y + k * 0.355); text(g, m, x, y, k, C.card);
  }

  // ---------------------------------------------------------------- what you carry
  /* asleep it is a thing in the dark. A gadget that can be used now lies on paper, with its number of uses. Who does something stands up */
  const things = new Map(), thing = (id) => { let q = things.get(id); if (!q) things.set(id, q = { pop: 9, text: '', tag: null, grew: 9 }); return q; }, slotOf = (id) => S.slots.findIndex((e) => e.ids && e.ids.includes(id)), left = (id) => S.charges[id], usable = (id) => left(id) > 0 && !S.disabled.includes(id);
  const serve = () => things.forEach((q) => { if (q.wait) { q.wait = false; q.pop = 0; q.text = ''; } }), waits = (id) => !!(things.get(id) && things.get(id).wait);
  function wake(id, s) { const j = S.pockets.indexOf(id); if (slotOf(id) < 0 && j < 0) return false; const q = thing(id); if (q.pop > 0.12) q.pop = 0; q.text = s || ''; tags([id]); return true; }
  function tags(ids, quiet) { if (theRun && R().tag) ids.forEach((id) => { let v = null; try { v = R().tag(theRun, id); } catch (e) { /* somebody is rewriting it: no number */ } const q = thing(id), was = q.tag; q.tag = v === null || v === undefined || v === '' || v === 0 ? null : typeof v === 'number' ? brief(v) : String(v).slice(0, 5); if (!quiet && q.tag !== was && was !== null) q.grew = 0; }); }
  function icon(g, id, x, y, z, col = C.bone) { if (BT.Icons && BT.IconArt && BT.IconArt[id]) return BT.Icons.draw(g, id, x, y, z, { palette: 'color' }); const key = id.replace(/^pocket_/, ''), t = (R().TRINKETS || {})[key] || (R().CONTRABAND || {})[key]; text(g, (t ? t.name : key)[0].toUpperCase(), x, y, z * 0.62, col, 'center'); }
  function drawCase(g, L, dt) {
    things.forEach((q) => { q.pop += dt; q.grew += dt; }); const aim = Hud.armed, busy = (id) => { const q = things.get(id); return id === aim || (q && (q.pop < 0.5 || q.grew < 0.4)); }, touched = (id) => pressed('knack', id) || pressed('pocket', id);
    const shelf = [[L.side - 16, L.c - 6], [L.side + L.right - 10 + 8, L.c - 4], [L.side + L.right - 10 + 16, L.H + 9], [L.side - 16, L.H + 9]];
    const slot = (q, b, e, up, i) => {
      const ids = e.ids && !waits(e.ids[0]) ? e.ids : NONE, m = mid(b), can = ids.some(usable), out = ids.length && ids.every((id) => S.disabled.includes(id)), t = up ? min(...ids.map((id) => (id === aim ? 0.2 : thing(id).pop))) : 9, hop = up && !calm() ? 9 * exp(-t * 7) * abs(cos(t * 13)) + (ids.includes(aim) ? 4 + 1.5 * sin(now * 9) : 0) : 0, k = up && !calm() ? 1 + 0.3 * exp(-t * 12) : ids.some(touched) ? 1.08 : 1; q.save(); q.translate(m.x, m.y - hop); q.scale(k, k); q.translate(-m.x, -m.y);
      if (up || can) card(q, cut(b, 3), C.card, 0.8, up ? 3.4 : 2.4); else area(q, cut(b, 3), C.sleep); if (e.gum) area(q, [[m.x - 9, m.y + 4], [m.x - 4, m.y - 8], [m.x + 6, m.y - 7], [m.x + 9, m.y + 3], [m.x + 2, m.y + 9]], '#c9647a');
      const z = min(b.h, b.w * 1.06); q.globalAlpha = up || can ? 1 : 0.62; if (e.taped) { icon(q, ids[0], m.x - z * 0.17, m.y - z * 0.15, z * 0.8); icon(q, ids[1], m.x + z * 0.17, m.y + z * 0.17, z * 0.8); } else if (e.box && BT.Icons) BT.Icons.boxed(q, ids[0], m.x, m.y, z, { palette: 'color' }); else if (ids[0]) icon(q, ids[0], m.x, m.y, z, up || can ? C.ink : C.bone); q.globalAlpha = 1; if (e.taped) { const syn = BT.Type.KEYS[R().bondOf ? R().bondOf(ids[0], ids[1]) : '']; area(q, [[m.x - z * 0.5, m.y + z * 0.16], [m.x + z * 0.4, m.y - z * 0.34], [m.x + z * 0.5, m.y - z * 0.16], [m.x - z * 0.4, m.y + z * 0.34]], syn ? syn.tape : up || can ? '#e9d9a8' : '#8d8371'); if (syn && BT.Paper.spark) BT.Paper.spark(q, b.x + b.w - 3, b.y + 4, 7.5); }
      if (out) area(q, [[b.x - 1, b.y + b.h - 5], [b.x + b.w - 4, b.y - 1], [b.x + b.w + 1, b.y + 4], [b.x + 4, b.y + b.h + 1]], C.red);
      const uses = ids.filter((id) => left(id) !== undefined).reduce((a, id) => a + left(id), 0), g1 = ids.map((id) => things.get(id)).find((o) => o && o.tag !== null), badge = (s, x, y, col, bg) => { const w = max(13, wide(s, 13) + 7); area(q, [[x - w, y - 7], [x + 1, y - 7.6], [x + 1.6, y + 6.6], [x - w + 1, y + 7]], bg); text(q, s, x - w / 2 + 0.6, y - 0.2, 13, col, 'center'); };
      if (can && uses > 0) badge(String(uses), b.x + b.w + 2, b.y + b.h - 4, C.card, C.ink); else if (g1) { const r = calm() ? 1 : 1 + 0.6 * exp(-g1.grew * 8); q.translate(b.x + b.w, b.y + b.h - 5); q.scale(r, r); q.translate(-b.x - b.w, -b.y - b.h + 5); badge(g1.tag, b.x + b.w + 1, b.y + b.h - 5, up ? C.card : C.bone, C.ink); } q.restore();
    };
    const pocket = (q, b, id, up) => { const m = mid(b); q.save(); if (up && !calm()) q.translate(0, -5); if (id) { icon(q, 'pocket_' + id, m.x, m.y - 5, b.w * 1.12); } const y = b.y + b.h * (id ? 0.5 : 0.24), P = [[b.x, y], [b.x + b.w, y + 0.8], [b.x + b.w - 0.6, y + (b.y + b.h - y) * 0.62], [m.x, b.y + b.h + 1], [b.x + 0.6, y + (b.y + b.h - y) * 0.62]]; area(q, P, id ? '#232c63' : C.sleep); area(q, [[b.x - 0.6, y + 2.6], [b.x + b.w + 0.4, y + 3.4], [b.x + b.w + 0.4, y + 4.8], [b.x - 0.6, y + 4.2]], C.ink); q.restore(); };
    const lively = S.slots.map((e) => (e.ids || NONE).some(busy)); const key = [L.flip, open > 0, S.slots.map((e, i) => (lively[i] ? '*' : (e.box ? '#' : '') + (e.ids || [e.gum ? 'gum' : '']).map((id) => id + (waits(id) ? '?' : '') + (usable(id) ? left(id) : '-') + S.disabled.includes(id) + (things.get(id) ? things.get(id).tag : '') + touched(id)).join('+'))), S.pockets.map((id) => (id || '') + (id && (id === aim || touched(id))))].join('~');
    if (open > 0 && !L.across) area(g, shelf, C.ink); const y0 = L.across ? min(L.c, ...L.pocket.map((b) => b.y)) - 8 : L.c - 8;
    keep(g, 'case', key, y0, L.H - y0, (q) => { S.slots.forEach((e, i) => { if (!lively[i]) slot(q, L.at[i], e, false, i); else area(q, cut(L.at[i], 3), C.sleep); }); S.pockets.forEach((id, i) => pocket(q, L.pocket[i], id, id && (id === aim || touched(id)))); });
    return () => { S.slots.forEach((e, i) => { if (lively[i]) slot(g, L.at[i], e, true, i); }); S.slots.forEach((e, i) => (e.ids || NONE).forEach((id) => { const q = things.get(id); if (!q || !q.text || q.pop > 0.8 || C0) return; const z = 17, w = wide(q.text, z) / 2 + 8, b = mid(L.at[i]), k = calm() ? 1 : lerp(min(1.6, L.W * 0.46 / w), 1, clamp(q.pop / 0.08)); at(g, L.across ? clamp(b.x, L.talk[0] + w * k, L.talk[1] - w * k) : clamp(b.x, w * k + (L.flip ? 6 : L.heart.x + L.heart.w + 6), (L.flip ? L.heart.x - 4 : L.W - 6) - w * k), L.c - 13, k, () => { card(g, [[-w, -11], [w + 1, -12], [w, 11], [-w + 1, 10]], C.ink, 1.4, 3, C.card); text(g, q.text, 0, 0, z, C.card, 'center'); }); })); };
  }

  // ---------------------------------------------------------------- what they say
  let said = null, banner = null;
  /* face: { x, y, w, h, eyes: [{ x, y, r }], mouth }, in stage pixels. Left out: the one the director is looking at */
  function say(s, o = {}) { if (said) { const q = said; said = null; q.ok(); } if (!s) return Promise.resolve(); const q = (said = { line: curly(s), t: 0, face: o.face || (BT.Game && BT.Game.face) || null, mouth: o.mouth, W: 0 }); q.dur = clamp(1.1 + q.line.length * 0.04, 1.8, 4.6); return new Promise((ok) => { q.ok = ok; }); }
  /* A small bubble beside their head. Every width and every corner is tried, and the one that hides least of the face wins: an eye or the mouth counts most. The last sentence stays in one piece if it can (voices.js glues it) */
  function lay(s, L, z, row) {
    const [x0, x1] = L.talk || [0, L.W], half = (x0 + x1) / 2, under = L.top + (L.short ? 41 : 30), f = s.face, u = 1 / L.z, M = s.mouth || (f && f.mouth) || { x: half * L.z, y: lerp(L.top, L.desk, 0.62) * L.z }, m = (s.M = { x: M.x * u, y: M.y * u }), H = L.desk - L.top, k = f ? { x: f.x * u, y: f.y * u, w: f.w * u, h: (f.h || f.w * 1.2) * u } : { x: m.x, y: m.y - H * 0.22, w: H * 0.5, h: H * 0.75 }, spots = ((f && f.eyes) || [{ x: (m.x - H * 0.13) * L.z, y: (m.y - H * 0.28) * L.z }, { x: (m.x + H * 0.13) * L.z, y: (m.y - H * 0.28) * L.z }]).map((e) => [e.x * u, e.y * u, max(14, (e.r || 10) * u * 1.4), 9]).concat([[m.x, m.y, L.across ? 24 : 15, L.across ? 10 : 6]]);
    const over = (x, y, w, h, a, b, c, d) => max(0, min(x + w, a + c) - max(x, a)) * max(0, min(y + h, b + d) - max(y, b)); let best = 1e9;
    for (const most of [148, 130, 112, 96, 172, 200]) {
      const bits = s.line.split(' ').flatMap((q) => (wide(q, z, 'Pencil') > most - 20 ? q.split('\u00a0') : [q])), cut = (to) => { const out = []; let cur = ''; bits.forEach((q) => { const n = cur ? cur + ' ' + q : q; if (cur && wide(n, z, 'Pencil') > to) { out.push(cur); cur = q; } else cur = n; }); out.push(cur); return out; }; let out = cut(most - 20);
      if (L.across && out.length > 1) for (let to = most - 24, least = max(...bits.map((q) => wide(q, z, 'Pencil'))); to >= least; to -= 4) { const n = cut(to); if (n.length > out.length) break; out = n; }      // as narrow as it goes with as many lines: none of them is left with two short words
      const w = max(...out.map((q) => wide(q, z, 'Pencil'))) + 20, h = out.length * row + 13;
      for (const y of [under, L.desk - h - 7]) for (const right of [true, false]) {
        const x = right ? min(x1 - 8 - w, max(half, k.x + k.w / 2 + 12)) : max(x0 + 8, min(half, k.x - k.w / 2 - 12) - w), cost = over(x, y, w, h, k.x - k.w / 2, k.y - k.h / 2, k.w, k.h) * 0.3 + spots.reduce((a, [a1, b1, r, c]) => a + c * over(x, y, w, h, a1 - r, b1 - r, r * 2, r * 2), 0) + (y > under + 1 ? (L.short ? 150 : 700) : 0) + (y < under - 1 || y + h > L.desk - 4 ? 4000 : 0) + abs(out.length - 3) * 60;
        if (cost < best) { best = cost; Object.assign(s, { x, y, w, h, lines: out }); }
      }
    }
  }
  /* if they have only just looked up, or the picture has only just come to rest, and an eye is behind the words now, those move once more before anybody reads them */
  const hides = (s, L) => { const f = BT.Game && BT.Game.face; if (s.moved > 1 || !f || !f.eyes || !s.w || !f.eyes.concat(f.mouth || []).some((e) => { const x = e.x / L.z, y = e.y / L.z; return x > s.x - 4 && x < s.x + s.w + 4 && y > s.y - 4 && y < s.y + s.h + 4; })) return false; s.moved = (s.moved || 0) + 1; return true; };
  function drawSaid(g, L, dt) {
    const s = said; if (!s) return; s.t += dt; if (s.t > s.dur + 0.1) { said = null; s.ok(); return; } const z = L.tall ? 17 : 16, row = z * 1.1, e = calm() ? 1 : outBack(clamp(s.t / 0.12)) * (1 - clamp((s.t - s.dur) / 0.1)); const W1 = L.key || L.W; if (s.t < 0.6 && s.W === W1 && hides(s, L)) s.W = -1; if (s.W !== W1) { if (s.W) { s.face = (BT.Game && BT.Game.face) || null; s.mouth = null; } s.W = W1; lay(s, L, z, row); } if (e <= 0.02) return;      // the phone has been turned while they were talking: their head is somewhere else now
    /* the tail comes out of the side that is nearest to the mouth, and is one piece with the bubble */
    const { x, y, w, h, M } = s, q = { x: clamp(M.x, x + 14, x + w - 14), y: clamp(M.y, y + 13, y + h - 11) }, dx = M.x - q.x, dy = M.y - q.y; if (abs(dx) > abs(dy)) q.x = dx < 0 ? x + 3 : x + w - 3; else q.y = dy < 0 ? y + 3 : y + h - 3; const l = hypot(M.x - q.x, M.y - q.y) || 1, a = (M.x - q.x) / l, b = (M.y - q.y) / l, far = min(21, l * 0.8), T = [[q.x - b * 8, q.y + a * 8], [q.x + a * far, q.y + b * far], [q.x + b * 8, q.y - a * 8]];
    const cx = x + w / 2, cy = y + h / 2, n = s.lines.length, sd = s.line.length, body = (g) => {
      /* every line on a strip of its own, torn off and laid down in a hurry. First all the strips, then all the words, so that no strip lies over a word */
      const on = (i, f) => { const l = s.lines[i], a = (n > 1 ? 1 : 0.6) * (i % 2 ? 1 : -1) * (0.006 + 0.006 * abs(noise1(i * 2.7 + sd, 3))), w1 = wide(l, z, 'Pencil') + 20, dx = clamp(4 * noise1(i * 3.1 + sd, 5), -3, 3), cx1 = x + w1 / 2 + (i ? dx : 0), cy1 = y + 6.5 + row * (i + 0.5); g.save(); g.translate(cx1, cy1); g.rotate(a); f(l, w1, row + 7); g.restore(); }, tail1 = rag([[T[0][0], T[0][1]], [T[1][0], T[1][1]], [T[2][0], T[2][1]]], 73, 0.8);
      line1(g, tail1, 3.4, C.ink); for (let i = 0; i < n; i++) on(i, (l, w1, h1) => { g.translate(-w1 / 2, -h1 / 2); const A = rag(crook(w1, h1, sd + i * 7, 0.7), sd + i * 7, 1.5); g.save(); g.translate(0.9, 1.5); line1(g, A, 3, C.ink); g.restore(); });
      for (let i = 0; i < n; i++) on(i, (l, w1, h1) => { g.translate(-w1 / 2, -h1 / 2); torn(g, w1, h1, sd + i * 7, C.paper, { drop: i ? 1 : 0, lean: 0.7 }); }); area(g, tail1, C.paper); for (let i = 0; i < n; i++) on(i, (l, w1) => fell(g, l, -w1 / 2 + 10, 0, z, C.ink)); };
    at(g, q.x, q.y, e, () => { if (e !== 1) { g.translate(-q.x, -q.y); return body(g); } g.translate(cx - q.x, cy - q.y); still1(g, 'said', [s.line, x, y, w, h].join(), [w / 2 + 28, h / 2 + 28], 1, (c) => { c.translate(-cx, -cy); body(c); }); });
  }
  /* something is announced: one strip across the picture. The next may begin when it has been read */
  function band(a, b) { if (banner && banner.ok) banner.ok(); return new Promise((ok) => { banner = { a, b, t: 0, ok }; }); }
  function drawBand(g, L, dt) {
    const q = banner; if (!q) return; const stay = 1.3; q.t += dt; if (q.t > stay - 0.12 && q.ok) { q.ok(); q.ok = null; } if (q.t > stay + 0.14) { banner = null; return; } const u = calm() ? 1 : clamp(q.t / 0.1), v = calm() ? 0 : clamp((q.t - stay) / 0.12), W = L.across ? L.talk[1] - L.talk[0] + 8 : L.W, y = L.desk - 46, X = (u - 1 + v) * (W + 40), z = fit(q.b, 42, W - 40, 'Display');
    g.save(); if (L.across) { g.beginPath(); g.rect(L.talk[0] - 4, 0, W, L.H); g.clip(); g.translate(L.talk[0] - 4, 0); } g.translate(X, y); stamp(g, 'band', { x: -14, y: -37, w: W + 28, h: 76 }, 8, (c, w, h) => { const P = [[0, 5], [w * 0.4, 0], [w, 4], [w, h - 6], [w * 0.55, h], [0, h - 5]]; c.save(); c.translate(0, 3.5); line1(c, rag(P, 48, 3, 5), 7, C.ink); area(c, rag(P, 48, 3, 5), C.red); c.restore(); torn(c, w, h - 5, 47, C.paper, { P: P.map(([x, y]) => [x, y * 0.93]), amp: 3, lip: 2.4, drop: 0 }); }); text(g, q.a, 20, -19, 18, C.red); at(g, 20, 11, calm() ? 1 : 1 + 0.3 * exp(-max(0, q.t - 0.1) * 24), () => BT.Type.big(g, q.b, 0, 0, z, C.ink, { dry: C.paper })); g.restore();
  }

  // ---------------------------------------------------------------- one frame
  let hold = null, lastTap = null;
  const pressed = (kind, id) => !!(hold && hold.mode === 'tap' && hold.z && hold.z.kind === kind && (id === undefined || hold.z.id === id));
  let late = 0;      // so much time has gone by, and nobody has seen it
  function draw(g, t, dt) {
    if (dt > 0 && BT.Go && BT.Go.covers) { late += min(dt, 0.05); return; }      // a film is about to paint over all of this. It puts the panel on top itself, once (dt 0)
    if (!art) build(); dt = clamp(dt + late, 0, late ? 0.4 : 0.05) * (Hud.speed || 1); late = 0; clock(dt); Stage.screen(g); g.globalAlpha = 1; const z = Stage.view.z || 1; g.scale(z, z); const L = place();
    drawBand(g, L, dt); drawHead(g, L, dt); drawPurse(g, L, dt); drawSaid(g, L, dt); drawPanel(g, L, dt); if (S.name) { drawMark(g, L, dt); drawWrite(g, L); drawHeart(g, L, dt); } const lively = drawCase(g, L, dt); lively(); drawChips(g, L, dt);
    if (hold && hold.mode === 'aim') at(g, hold.x / z, hold.y / z - 38, 1, () => icon(g, (hold.z.kind === 'pocket' ? 'pocket_' : '') + hold.z.id, 0, 0, 64));      // carried on a fingertip, held up where the thumb does not hide it
    if (Hud.focus) { const q = zones(L).find((o) => o.key === Hud.focus); if (q) { g.strokeStyle = C.card; g.lineWidth = 3; const a = q.x / z + 2, b = q.y / z + 2, c = (q.x + q.w) / z - 2, d = (q.y + q.h) / z - 2; g.beginPath(); [[a, b, 1, 1], [c, b, -1, 1], [c, d, -1, -1], [a, d, 1, -1]].forEach(([x, y, i, j]) => { g.moveTo(x + 12 * i, y); g.lineTo(x, y); g.lineTo(x, y + 12 * j); }); g.stroke(); } }      // keyboard: a bracket round the thing
    Stage.screen(g);
  }

  // ---------------------------------------------------------------- telling it things
  /* box: it sits in the shoebox (Icons.boxed), and is what it is */
  function carry(run) {
    const Q = R(), D = run.duel; if (Q.synergies) Q.synergies(run); S.slots = Q.spots(run).map((q) => (q && q.ids ? { ids: q.ids, taped: !!q.taped, box: !!q.box && !q.taped } : { gum: !!(q && q.gum) })); if (D) (D.ghosts || NONE).forEach((id) => { if (slotOf(id) < 0) S.slots.push({ ids: [id] }); });
    S.pockets = Array.from({ length: max(run.pocketMax === undefined ? 2 : run.pocketMax, run.pockets.length) }, (_, i) => run.pockets[i] || null); if (run.first || run.toy) S.pockets = S.pockets.filter(Boolean);      /* nobody has a pocket before there is something in it */ S.charges = D ? Object.assign({}, D.charges) : {}; S.disabled = D ? D.disabled.slice() : [];
    const ids = S.slots.flatMap((e) => e.ids || NONE); ids.forEach(thing); tags(ids, true); if (BT.Icons && Ink.haste) { const d = Stage.view.dpr, seen = S.slots.flatMap((e) => (e.ids || NONE).concat(e.box ? 'kit_tray' : NONE)), key = seen.join() + S.pockets.join() + d; if (key !== inked) { inked = key; seen.concat(S.pockets.filter(Boolean).map((id) => 'pocket_' + id)).forEach((id) => { if (BT.IconArt && BT.IconArt[id]) Ink.haste.push(...BT.Icons.order(id, 36 * d, { palette: 'color' })); }); } }
  }
  let inked = '';
  /* What GO! would do now, and what HOLD would cost. Numbers that have changed hop: first INK, then PRESS, then what both of them make */
  function weigh() {
    const Q = R(), run = theRun, D = run && run.duel; if (C0) return; const q = S.tent, w = q ? q.worth : D && !D.over ? Q.worth(run) : null; show(w && w.lines ? w : null); S.risk = !S.worth ? null : q ? q.risk : D.choosing ? Q.risk(run) : null;
  }
  /* it is your turn, and nothing moves. After a GO! at the beginning of a turn no event says so */
  function land() { tail = S.flying = false; }
  function dream(q, quiet) { const was = S.tent; S.tent = q || null; if (q && !was) { slip.size.set(calm() ? 1 : 0.86); slip.size.to = 1; } if (!quiet && (q || was)) weigh(); }
  function show(w) {
    const was = S.worth; S.worth = w; if (!w) return; owed = 0; if (!was) { num.ink.x = num.press.x = num.go.x = 0; } for (const [k, v, z] of [['ink', w.ink, 5], ['press', w.press, 6], ['go', w.damage, 6]]) { const q = num[k]; q.any = true; if (q.to !== v) { q.to = v; q.pop.kick(z); } } if (!was) go.size.kick(3);
  }
  function hands(D) { S.hand = D.hand.slice(); S.next = D.bag[0] || null; S.special = theRun.marks.some((k) => k !== 'x') || S.hand.concat(S.next || 'x').some((k) => k && k !== 'x') || S.hand.filter((k) => k).length > 1; }
  function sync(run, soft) {
    if (!art) build(); const D = run.duel, Q = R(), F = D && D.foe; soft = !!(soft && theRun === run && F && S.name === F.name.toUpperCase() && S.hpMax === F.hpMax); theRun = run; C0 = null; owed = 0; S.tent = null; bite++; eating = null; tail = S.flying = false; S.hearts = run.hearts; S.heartsMax = run.heartsMax; S.candy = run.toy ? null : run.candy; carry(run);
    if (!soft) { known.clear(); chips = []; shards = []; crash = null; life.bits = []; life.level = clamp(S.hearts / max(1, S.heartsMax)); bar.bits = []; bar.flash = null; } if (!D) { S.name = ''; S.worth = null; return; }
    const who = (Q.SUBJECTS || {})[F.subject] || {}, tw = who.twist || {}; Object.assign(S, { name: F.name.toUpperCase(), boss: F.boss, subject: F.subject, hp: F.hp, hpMax: F.hpMax, phase: F.boss ? F.phase : 1, ends: F.boss ? (Q.TUNING.rounds[F.subject] || Q.TUNING.rounds.boss).map((x) => Math.floor(F.hpMax * x)) : NONE, trick: run.toy ? '' : tw.short || tw.text || '', omen: D.omen, ask: D.choosing && !D.over, mine: !D.over && D.turn > 0, over: !!D.over });
    hands(D); weigh(); bar.part = share(S.hp); if (!soft) { bar.read = leftOf(S.hp); bar.born = 9; open = awake() ? 1 : 0; grow = 0; for (const k of ['ink', 'press', 'go']) { num[k].x = num[k].to; num[k].pop.set(1); } go.size.set(1); slip.size.set(1); }
  }
  /* what stands here and the rules do not say. Asked when everything has come to rest */
  function wrong() {
    const run = theRun, D = run && run.duel, out = []; if (!D || !S.name || C0) return out; const eq = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`panel: ${what} ${JSON.stringify(a)}, rules ${JSON.stringify(b)}`); }; eq('health', S.hp, D.foe.hp); if (!eating) eq('hearts', S.hearts, run.hearts); if (S.candy !== null) eq('candy', S.candy, run.candy); if (D.over) return out;
    const w = S.tent ? S.tent.worth : R().worth(run); eq('ink', S.worth ? num.ink.to : 0, w.ink); eq('press', S.worth ? num.press.to : 0, w.press); eq('GO!', S.worth ? S.worth.damage : 0, w.damage); eq('asks', S.ask, D.choosing); eq('uses', S.charges, D.charges); eq('pockets', S.pockets.filter(Boolean), run.pockets); return out;
  }

  /* one event of the rules */
  function play(e) {
    if (!art) build(); if (e.src && e.t !== 'mark' && e.t !== 'hit' && things.has(e.src)) wake(e.src, e.delta && (e.t === 'candy' || e.t === 'heart') ? (e.delta > 0 ? '+' : '\u2212') + abs(e.delta) : '');
    switch (e.t) {
      case 'turn': serve(); owed = 0; tail = S.flying = false; S.omen = e.omen; S.ask = false; S.mine = true; if (theRun && theRun.duel) { carry(theRun); if (theRun.duel.over) return; hands(theRun.duel); S.hand = e.hand.slice(); S.next = (e.next || NONE)[0] || null; dealt = 0; weigh(); } return;
      case 'more': S.hand = e.hand.slice(); S.special = true; dealt = 0; S.ask = false; S.mine = true; wake(e.src); slip.size.kick(5); return;
      case 'mark': if (e.src === 'hand') { S.hand[e.slot === undefined ? S.hand.findIndex((k) => k) : e.slot] = null; } else if (e.who === 'O') { if (e.src === 'foe') S.mine = false; } else if (things.has(e.src)) wake(e.src); return;
      case 'lit': if (C0) return; if (!S.flying) return show(e.lines.length ? e.worth || S.worth : null); if (e.lines.length) ready(); return;      // what lights up in the middle of an attack goes off by itself: the next link
      case 'choose': S.ask = true; S.mine = true; S.flying = false; S.risk = e.risk || null; slip.size.set(calm() ? 1 : 0.86); slip.size.to = 1; if (theRun && theRun.duel && !theRun.duel.over && theRun.duel.choosing) weigh(); S.risk = e.risk || S.risk; return;
      case 'hold': S.ask = false; S.mine = false; S.risk = null; return;
      case 'go': S.ask = false; S.risk = null; return;
      case 'clear': if (e.who === 'X' && !C0) S.worth = null; return;
      case 'hit': S.hpMax = e.hpMax; drain(e.hp, C.yellow); owed = tail ? max(0, owed - e.damage) : 0; if (e.hp <= 0) sfx('bar_break'); return e.hp <= 0 || e.tier > 2 ? wait(0.12) : undefined;
      case 'chain': owed = 0; tail = false; return;
      case 'reel': tail = false; return;
      case 'foeheal': S.hp = e.hp; bar.part = share(e.hp); bar.hurt = 0; if (e.hp >= e.hpMax && e.amount > e.hpMax * 0.4) bar.flash = { text: SAY.strong, until: ran + 2.2 }; if (lit()) weigh(); return;
      case 'page': S.worth = null; S.ask = false; S.mine = false; S.risk = null; return;
      case 'hurt': { const b = (eating = bitten(clamp(S.hearts - e.left, 0, S.heartsMax), e.left)); b.then(() => { if (eating === b) eating = null; }); return b; }
      case 'heart': { const me = bite, gain = () => { if (me !== bite) return; lose(-e.delta, e.left); if (e.max) S.heartsMax = e.max; }; return eating ? eating.then(gain) : gain(); }
      case 'candy': if (S.candy !== null) { S.candy = max(0, e.left === undefined ? S.candy + e.delta : e.left); purse.t = 0; purse.up = e.delta > 0; purse.pop.kick(8); } return;
      case 'phase': owed = 0; tail = S.flying = false; if (e.solo) { bar.flash = { text: SAY.worse, until: ran + 2.2 }; return; } S.phase = e.n; S.omen = null; bar.part = share(S.hp); bar.read = 0; bar.born = 0; return;
      case 'twist': bar.line = 0; return;
      case 'omen': { S.omen = e; const q = line(); return q && q.name && !e.again ? band(q.a, q.name.toUpperCase()) : undefined; }
      case 'special': S.omen = null; bar.line = 0; return;
      case 'pop': if (e.used && e.left !== undefined) S.charges[e.id] = e.left; wake(e.id, e.text === undefined || waits(e.served) ? '' : String(e.text)); return;
      case 'pocket': { const i = S.pockets.indexOf(e.got ? null : e.id); if (i >= 0) S.pockets[i] = e.got ? e.id : null; return; }
      case 'say': say(e.line); return;
      case 'win': case 'loss': S.ask = S.mine = tail = false; S.over = true; S.worth = null; return;
    }
  }

  // ---------------------------------------------------------------- touch
  /* they have lost the turn before this one: then nobody loses this one as well (daze in fight.js) */
  const shakes = () => { const D = theRun && theRun.duel, n = D && D.reeled !== undefined && D.away !== D.turn ? D.turn - D.reeled : 0; return n > 0 && n <= R().TUNING.reel; };
  /* what a button is about to do, in whole sentences */
  function tell(what) {
    if (what === 'hold' && !asks()) what = 'write'; const T = SAY.tell, w = S.worth, all = (...l) => l.filter(Boolean).join(' ');
    if (what === 'hold') { const q = S.risk || {}, n = q.hearts || 0, red = (q.squares || []).length > 0, end = n > 0 && n >= S.hearts, calm1 = q.takes === 0; return { name: SAY.hold, text: all(calm1 ? T.still : T.hold, n ? put(red ? (end ? T.dead : T.risk) : end ? T.last : T.toll, { n }) : !calm1 && T.block, q.candy > 0 && put(T.price, { n: q.candy }), q.candy > 0 && q.holds && S.candy !== null && put(T.left, { n: S.candy, k: q.holds }), q.holds === 0 && q.takes > 0 && put(T.broke, { n: q.takes }), S.next && S.next !== 'x' && !end && put(T.next, { mark: (R().MARKS[S.next] || {}).name })) }; }
    if (what === 'mark') { const k = S.hand.find((q) => q) || 'x', m = (R().MARKS || {})[k]; return m ? { name: m.name, text: typeof m.text === 'function' ? m.text(theRun) : m.text } : null; }
    if (what === 'write') return { name: SAY.write, text: !S.tent ? T.first : S.tent.run.duel.left > 0 ? T.pen + ' ' + T.more : T.pen }; if (what !== 'go' && what !== 'sum') return null; if (!w) return { name: what === 'go' ? SAY.go : SAY.ink + ' \u00d7 ' + SAY.press, text: what === 'go' ? T.dark : T.how };
    const n = { ink: brief(w.ink), press: brief(w.press), n: brief(w.damage), all: brief(w.total) }; return { name: w.ends === 'it' ? SAY.last : SAY.go, text: all(put(T.sum, n), !w.sure && T.luck, w.ends === 'it' ? T.all : w.total > w.damage ? put(T.chain, n) : shakes() ? T.shake : T.reel) };
  }
  /* every place one can touch, in stage pixels, with a name for the keyboard and the screen reader (BT.UI) */
  function zones(L = place()) {
    const Q = R(), T = Q.TRINKETS || {}, K = Q.CONTRABAND || {}, z = L.z, out = [], add = (key, kind, label, b, o) => out.push(Object.assign({ key, kind, label, x: b.x * z, y: b.y * z, w: b.w * z, h: b.h * z }, o)), s = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`, words = (what) => { const q = tell(what); return q ? `${q.name}. ${q.text}` : ''; }, foeSays = () => `${S.name}, ${fmt(leftOf(S.hp))} of ${fmt(roundOf())} health${S.ends.length ? ` in round ${min(S.phase, S.ends.length + 1)} of ${S.ends.length + 1}` : ''}. ${S.trick}`;
    if (S.name && L.across) {
      const Z = L.zone; add('go', 'go', words('go'), Z.go, Z.disc ? { disc: [L.gx * z, L.gy * z, L.r * z, Z.disc * z] } : null); add('sum', 'sum', lit() ? `${SAY.ink} ${brief(num.ink.to)}, ${SAY.press} ${brief(num.press.to)}` : `${SAY.ink} \u00d7 ${SAY.press}`, Z.sum);
      if (asks()) add('hold', 'hold', words('hold'), Z.hold); else if (S.tent || !S.special) add('write', 'hold', words('write'), Z.hold); else if (showsMark()) add('mark', 'mark', words('mark'), Z.hold, { id: S.hand.find((k) => k) || 'x' }); add('hearts', 'hearts', `You have ${S.hearts} of ${s(S.heartsMax, 'heart')}`, Z.hearts);
      add('foe', 'foe', foeSays(), Z.foe); if (S.candy !== null) { const b = purseAt(L); add('candy', 'candy', `You have ${S.candy} candy`, { x: b.x - 4, y: b.y - 6, w: b.w + 8, h: b.h + 8 }); }
    } else if (S.name) {
      const x1 = L.flip ? 0 : L.right + 5, half = (L.ink.y + L.ink.h + L.hold.y) / 2; add('go', 'go', words('go'), { x: x1, y: L.py, w: L.W - L.right - 5, h: L.H - L.py });
      add('sum', 'sum', lit() ? `${SAY.ink} ${brief(num.ink.to)}, ${SAY.press} ${brief(num.press.to)}` : `${SAY.ink} \u00d7 ${SAY.press}`, { x: L.side - 10, y: L.py, w: L.right - 5, h: half - L.py }); const b = { x: L.hold.x - 3, y: half, w: L.hold.w + 6, h: L.c - 5 - half };
      if (asks()) add('hold', 'hold', words('hold'), b); else if (S.tent || !S.special) add('write', 'hold', words('write'), b); else if (showsMark()) add('mark', 'mark', words('mark'), b, { id: S.hand.find((k) => k) || 'x' }); add('hearts', 'hearts', `You have ${S.hearts} of ${s(S.heartsMax, 'heart')}`, { x: L.heart.x - 10, y: half, w: L.heart.w + 12, h: L.c - 5 - half });
      add('foe', 'foe', foeSays(), { x: L.flip ? 46 + (charted() ? 34 : 0) : 0, y: 0, w: L.W - 46 - (charted() ? 34 : 0), h: L.top + 26 }); if (S.candy !== null) { const b = purseAt(L); add('candy', 'candy', `You have ${S.candy} candy`, { x: b.x - 4, y: L.top + 6, w: b.w + 8, h: b.h + 6 }); }
    }
    if (charted()) add('chart', 'chart', R().WORDS.map.open || 'The map', L.across ? L.zone.chart : { x: L.flip ? 46 : L.W - 80, y: 0, w: 34, h: L.top + 6 });
    add('menu', 'menu', theRun && theRun.toy ? SAY.skip : 'Menu', L.across ? L.zone.menu : { x: L.flip ? 0 : L.W - 46, y: 0, w: 46, h: L.top + 6 }); const low1 = (b) => (L.across ? { x: b.x - 2, y: b.y - 5, w: b.w + 4, h: b.y + b.h + 24 > L.end ? L.H - b.y + 5 : b.h + 7 } : { x: b.x - 2.5, y: L.c - 5, w: b.w + 5, h: L.H - L.c + 5 });
    S.slots.forEach((e, i) => { if (!e.ids) return; const id = e.ids.find(usable) || e.ids[0], away = e.ids.every((q) => S.disabled.includes(q)) ? ', taken away' : ''; add(e.ids[0], 'knack', e.ids.map((q) => (T[q] || { name: q }).name).join(' and ') + (e.taped ? ', taped together' : '') + (left(id) === undefined ? '' : `, ${s(left(id), 'use')} left`) + away, low1(L.at[i]), { id, gadget: usable(id) }); });
    S.pockets.forEach((id, i) => { if (id) add('pocket' + i, 'pocket', `In your pocket: ${(K[id] || { name: id }).name}`, low1(L.pocket[i]), { id, gadget: true }); }); return out;
  }
  /* what a finger or a mouse is on. disc: above the strip only GO! itself counts, not the corners around it */
  const under = (x, y) => zones().find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h && (!q.disc || y >= q.disc[3] || hypot(x - q.disc[0], y - q.disc[1]) <= q.disc[2])) || null;
  function press(x, y) { if (S.flying) return false; const z = under(x, y); hold = z ? { z, x, y, x0: x, y0: y, mode: 'tap' } : null; return !!z; }
  /* a gadget can be pulled out of its slot and carried to where it is meant to work */
  function drag(x, y) { const h = hold; if (!h) return null; const dx = x - h.x0, dy = y - h.y0; h.x = x; h.y = y; if (h.mode === 'tap') { if (h.z.gadget && (Stage.view.side ? hypot(dx, dy) > 18 && dy < 14 : dy < -16 && -dy > abs(dx) * 0.8)) {      // across the page lies beside it, not above it
      h.mode = 'aim'; sfx('card_pick'); } else if (hypot(dx, dy) > 28) h.mode = 'none'; } return h.mode === 'aim' ? { kind: 'aim', id: h.z.id, x, y } : null; }
  const onPanel = (x, y) => { const v = Stage.view; if (!v.side) return y > v.stripY; const [a, , w] = v.hero, in1 = x >= a && x <= a + w; return in1 || !v.short ? y > v.stripY : v.flip ? x < v.pl : x > v.pr; };
  function release(x, y) {
    const h = hold; hold = null; if (!h) return null; const z = h.z; if (h.mode === 'aim') return onPanel(x, y) ? null : { kind: z.kind === 'pocket' ? 'pocket' : 'use', id: z.id, x, y }; if (h.mode !== 'tap') return null; if (z.kind === 'go' && lit()) go.sent = 0.25;      // it stays down until the count begins
    if (z.kind === 'knack' && z.gadget && lastTap && lastTap.id === z.id && now - lastTap.t < 0.34) { lastTap = null; return { kind: 'use', id: z.id }; } lastTap = z.id ? { id: z.id, t: now } : null; return z.id ? { kind: z.kind, id: z.id } : { kind: z.kind };
  }
  function spot1(what) {
    const L = place(), i = slotOf(what), j = S.pockets.indexOf(what), b = barAt(L), w = b.w - b.num, part = (a, c) => ({ x: b.x + w * a, y: b.y, w: max(6, w * (c - a)), h: b.h }); if (i >= 0) return mid(L.at[i]); if (j >= 0) return mid(L.pocket[j]); if (what === 'sum') return seam(L); const [A, B] = boxes(L, true), take = min(bar.part, biting() / roundOf());
    return mid({ go: { x: L.gx - L.r, y: L.gy - L.r, w: 2 * L.r, h: 2 * L.r }, hold: L.hold, write: L.hold, mark: L.hold, ink: A, press: B, hearts: L.heart, hp: part(0, bar.part), bite: part(bar.part - take, bar.part), foe: { x: L.across ? L.talk[0] : 0, y: L.top, w: 200, h: 22 }, menu: L.across ? { x: L.menu.x - 22, y: L.menu.y - 15, w: 44, h: 30 } : { x: L.flip ? 0 : L.W - 44, y: b.y, w: 44, h: b.h }, chart: L.across ? { x: L.map.x - 17, y: L.map.y - 15, w: 34, h: 30 } : { x: L.flip ? 46 : L.W - 80, y: b.y, w: 34, h: b.h } }[what] || L.hold);
  }
  const spot = (what) => { const q = spot1(what), z = Stage.view.z || 1; return { x: q.x * z, y: q.y * z, w: q.w * z, h: q.h * z }; };

  /* one wrapped candy, 88 unit box centred on 0,0. The map, the desk and the shop borrow it */
  let sweet;
  function paintCandy(g, p) {
    if (!sweet) { const F = (s) => Ink.form(s, { w: [0.2, 0.2] }); Ink.seed(41500); sweet = { l: F('-17,0! -36,-15 -39,-3 -35,3 -38,15!'), r: F('17,0! 36,-15 39,-3 35,3 38,15!'), ball: F('-20,0 -11,-17 0,-20 12,-17 20,0 12,17 0,20 -11,17'), leaf: Ink.blot('0,0! 6,-11 14,-19 22,-18! 12,-6'), folds: Ink.merge(...['-22,-3,.4 -30,-7,2 -36,-10,.4', '-22,3,.4 -30,6,2 -35,10,.4', '22,-3,.4 30,-7,2 36,-10,.4', '22,3,.4 30,6,2 35,10,.4'].map((s) => Ink.brush(s))), shine: Ink.brush('-13,-6,.6 -9,-12,3 -2,-15,.6') }; }
    const c = sweet; g.save(); g.rotate(-0.3); c.l.draw(g, p.pale, p.pale); c.r.draw(g, p.pale, p.pale); c.ball.draw(g, p.pale, p.pale); c.ball.within(g, (q) => { for (let i = 0; i < 6; i++) { q.save(); q.rotate(i * TAU / 6); c.leaf.fill(q, p.hot); q.restore(); } }); c.folds.fill(g, p.ink); c.shine.fill(g, p.pale); g.restore();
  }

  /* a map that has been folded, 30 wide, its middle at x, y. The rooms with a story borrow it for their corner */
  function paintMap(g, x, y, k = 1) {
    at(g, x, y, k, () => {
      g.rotate(-0.06); const X = [-13, -5, 4, 13], A = [-8, -11, -7, -10], B = [11, 8, 12, 9]; area(g, [[-15, -10], [-5, -13.5], [4, -9.5], [15, -12.5], [15.4, 11.6], [4.4, 15.4], [-5, 11], [-15, 14.4]], C.ink);
      for (let i = 0; i < 3; i++) area(g, [[X[i], A[i]], [X[i + 1], A[i + 1]], [X[i + 1], B[i + 1]], [X[i], B[i]]], i % 2 ? '#e4d3ac' : '#fff3d6');
      for (const [a, b] of [[-10.4, 5.4], [-7.4, 0.4], [-3, -0.6], [0.6, 3], [4.6, 1.8]]) { g.beginPath(); g.arc(a, b, 1.45, 0, TAU); g.fillStyle = C.red; g.fill(); }
      area(g, [[5.2, -6], [6.8, -7.6], [11.4, -2.6], [9.8, -1.2]], C.blue); area(g, [[9.8, -7.8], [11.4, -6.4], [6.4, -1], [5, -2.4]], C.blue);
    });
  }

  const Hud = {
    desk: around, scrap, slip: slip1, paintMap, sync, play, count, draw, press, drag, release, spot, zones, under, say, get bubble() { const L = said && said.w ? place() : null; return L && [said.x * L.z, said.y * L.z, said.w * L.z, said.h * L.z]; }, band, tell, wrong, dream, land, paintCandy, weigh() { if (theRun && theRun.duel && !theRun.duel.over) weigh(); }, get resting() { return hold && hold.mode === 'tap' ? hold.z.kind : null; },
    nudge() { go.size.kick(4); slip.size.kick(4); }, thump() { life.beat = 0; life.asked = 0; }, cancel() { hold = null; }, hush() { if (said) said.t = max(said.t, said.dur); }, used: (run, id) => !!(run && run.duel && run.duel.charges[id] === 0),
    /* what is under the lid of the Mystery Meat is not on the shelf before it has been served (src/gfx/feats.js) */
    promise(events) { if (!calm()) events.forEach((e) => { if (e.t === 'feat' && e.served) e.served.forEach((id) => { thing(id).wait = true; }); }); }, serve,
    /* forget the last fight before somebody else sits down */
    clear() { Object.assign(S, { name: '', worth: null, risk: null, omen: null, ask: false, tent: null, mine: false, hand: NONE }); C0 = crash = null; owed = 0; tail = false; chips = []; shards = []; life.bits = []; bar.bits = []; bar.flash = null; if (said) say(null); if (banner) { if (banner.ok) banner.ok(); banner = null; } timers.forEach((w) => w.ok()); timers = []; for (const k in kept) { Ink.drop(kept[k].cv); delete kept[k]; } shelf.sweep(); },
    get late() { return late > 0; }, get ask() { return S.ask; }, set ask(v) { if (!!v === S.ask) return; S.ask = !!v; if (v) { S.mine = true; if (theRun && theRun.duel) S.risk = R().risk(theRun); } }, get busy() { return timers.length > 0 || chips.length > 0 || !!crash; }, get state() { return S; }, armed: null, speed: 1, lefty: false, sound: true, focus: null,
  };
  BT.Hud = Hud;
})(window.BT = window.BT || {});

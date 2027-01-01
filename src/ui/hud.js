/* TIC TAC GO: BT.Hud, the head and the panel. Nothing here is a box: the head is a red banner off a wide brush, the panel is the black desk with forty years of scratches in it, and what one can touch lies on it, torn out of paper or pulled with a full brush.
   The brush, the paper and the desk are painted once for every state and kept (keep, stamp), only numbers are written in every frame.

   The head     one bar is their name, their health and how much that is. A boss shows the round he is in, and a small red mark for every round to come. Under the name, on a tab, their trick; when something is announced, that, on paper. On the right, on a tab of its own, your candy
   The panel    INK x PRESS and GO!. It is black and asleep as long as nothing is lit. Something lit: one pull of a yellow brush goes across, and INK is wet blue, PRESS a torn black card, GO! a yellow blot. GO! pressed: PRESS swallows the button, both boxes grow, and they are the only thing that moves until they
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
  const C = Object.assign({}, BT.Look.C, { ink: Ink.INK, paper: Ink.PAPER, sleep: '#1f1915', edge: '#41372e', dream: '#85786a', quiet: '#b3a692', card: '#fffaf0', deep1: '#7f0d16', dry: '#4a1512', rose: '#ff8a7a', bone: '#e9dfcb', shade: '#cdbd9c', doze: '#b9a782', ochre: '#e5ad00', blueD: '#0b1470' });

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

  // ---------------------------------------------------------------- shapes
  const trace = (g, P) => { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); }, area = (g, P, col) => { trace(g, P); g.fillStyle = col; g.fill(); };
  const mixed = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) }), mid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h });

  let art = null;
  function build() {
    Ink.seed(41000);
    art = {
      heart: Ink.form('0,46! -18,30 -40,10 -47,-14 -36,-37 -15,-39 0,-23! 14,-41 36,-39 47,-16 41,8 20,29', { w: [3, 11], shade: 1.1, step: 2 }),
      /* the letters of the poster, to the point, and a K of the same bar and the same circle */
      go: new Path2D('M161.04 577A63.94 63.94 0 1 1 154.61 549.06L97.1 549.06L97.1 549.06A27.66 27.66 0 0 0 97.1 604.94L97.1 577Z M299.71 577A63.3 63.3 0 0 1 171.84 577A63.3 63.3 0 0 1 299.71 577ZM263.71 577A27.66 27.66 0 0 0 207.84 577A27.66 27.66 0 0 0 263.71 577Z M314.83 514L350.83 514L350.83 586L314.83 586ZM353.35 619.48A20.31 20.31 0 0 1 312.31 619.48A20.31 20.31 0 0 1 353.35 619.48Z'),
      ko: new Path2D('M40 514L76 514L76 556L112 514L157 514L107.5 571L161 640L116 640L83 596L76 604L76 640L40 640Z M299.71 577A63.3 63.3 0 0 1 171.84 577A63.3 63.3 0 0 1 299.71 577ZM263.71 577A27.66 27.66 0 0 0 207.84 577A27.66 27.66 0 0 0 263.71 577Z M314.83 514L350.83 514L350.83 586L314.83 586ZM353.35 619.48A20.31 20.31 0 0 1 312.31 619.48A20.31 20.31 0 0 1 353.35 619.48Z'),
      menu: Ink.merge(Ink.brush('-12,-8.6,2.6 0,-9.4,4.6 12,-8,2', { rough: 0.6 }), Ink.brush('-11.6,.2,2.2 2,.8,4.6 11.6,-.2,2.6', { rough: 0.6 }), Ink.brush('-12,9,2.8 -1,8.2,4.6 8.6,9,1.6', { rough: 0.6, dry: 0.16 })),
      times: Ink.merge(Ink.brush('-10.5,-11,2.6 0,0,5.6 11,11.6,2.2', { rough: 0.7, step: 2 }), Ink.brush('11,-11.6,2.4 0,0,6 -11.4,11,1.8', { rough: 0.7, step: 2 })),
      strike: Ink.merge(Ink.brush('-20,-18,2.6 0,2,6.4 19,20,1.8', { rough: 0.7 }), Ink.brush('20,-19,1.8 0,0,6 -20,18,1.8', { rough: 0.7 })), gum: Ink.blot('-15,3 -13,-7 -4,-12 7,-10 15,-3 14,7 5,9 7,17 1,19 0,9 -9,11', { rough: 0.8, step: 2 }), gumLit: Ink.brush('-9,-3,1 -4,-7.4,3 3,-7,1'), gumDark: Ink.merge(Ink.brush('4,3,1 9,1,2.4 10,-3,1'), Ink.brush('-8,5,.6 -3,6.6,1.8 1,5,.6')), rule: Ink.brush('0,0,.8 60,-1,2.6 200,.6,1.9 330,-.4,.7', { rough: 0.9, dry: 0.3, bristle: 1.2 }),
    }; art.life = heartMade();
  }
  const at = (g, x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(g); g.restore(); };
  const shout = (g, x, y, w, col, ko) => at(g, x, y, w / 320, () => { g.translate(-193, -577); g.fillStyle = col; g.fill(ko ? art.ko : art.go); });
  /* "times": two pulls of a brush across each other */
  const times = (g, x, y, k, col) => at(g, x, y, k, () => { art.times.fill(g, col); });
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
  /* what something was before anybody has used it: a dark piece of card on the dark desk. One sees that it is there, and nothing calls */
  const asleep = (g, w, h, sd) => { torn(g, w, h, sd, C.sleep, { core: C.edge, drop: 0, lip: 1.1, amp: 1.3 }); };
  const INKY = [C.blue, C.blueD], SUNNY = [C.yellow, C.ochre];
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
  /* A blot, r units to every side: round, but not one bit of its edge is. It was painted round and round, and where the brush came off its edge is rougher */
  function blot(g, r, sd, cols, o = {}) {
    const Z = rnd(sd), n = 150, P = [], from = 0.7, spikes = Array.from({ length: 15 }, () => [Z() * TAU, Z.range(0.025, 0.075), Z.range(0.02, 0.05)]);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, off = abs(((a - from + PI * 3) % TAU) - PI), dry1 = off < 0.62 ? (i % 4 < 2 ? -0.07 : 0.015) * (1 - off / 0.62) * Z.range(0.3, 1) : 0; let k = 0.935 + 0.017 * noise1(a * 2.3, sd) + 0.011 * noise1(a * 9, sd + 1) + dry1; for (const [b, l, w] of spikes) { const d = abs(((a - b + PI * 3) % TAU) - PI); if (d < w) k += l * (1 - d / w); } P.push([cos(a) * r * k, sin(a) * r * k]); }
    if (o.rim) line1(g, P, o.rim[1], o.rim[0]); area(g, P, cols[0]); g.save(); trace(g, P); g.clip();
    g.fillStyle = cols[1]; g.beginPath(); for (let m = 0; m < 5; m++) { const q = r * (0.88 - m * 0.1) + Z.range(-1, 1), a = Z.range(-0.3, 1.5), l = Z.range(0.5, 1.2), t = r * Z.range(0.009, 0.02) + 0.3; for (let i = 0; i < 24; i++) { const k = (i < 12 ? i : 24 - i) / 12, b = a + l * k, d = q + (i < 12 ? t : -t) * sin(PI * k); g[i ? 'lineTo' : 'moveTo'](cos(b) * d, sin(b) * d); } g.closePath(); } g.fill(); g.restore();
    if (o.drops !== 0) { g.fillStyle = cols[0]; for (let i = 0; i < 7; i++) { const a = Z() * TAU, d = r * Z.range(1.02, 1.1), q = r * Z.range(0.008, 0.028); g.beginPath(); g.ellipse(cos(a) * d, sin(a) * d, q * 1.6, q, a, 0, TAU); g.fill(); } }
  }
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
  /* numbers and names are lettered with the wide brush. They have their own shadow, or they would swim on what has been brushed under them */
  const big = (g, s, x, y, z, col, align = 'left', dark = C.ink) => { const d = max(1, z * 0.045); if (dark) text(g, s, x + d, y + d * 1.5, z, dark, align, 'Display'); text(g, s, x, y, z, col, align, 'Display'); };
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
    const v = Stage.view, z = v.z, W = v.W / z, H = v.H / z, flip = v.flip, short = v.short, end = H - v.safe.bottom / z, st = v.safe.top / z, a = (flip ? v.safe.right : v.safe.left) / z, e = (flip ? v.safe.left : v.safe.right) / z, py = v.stripY / z, them = v.hero[2] / z, X = (x) => (flip ? W - x : x), box = (x, y, w, h) => ({ x: flip ? W - x - w : x, y, w, h }), two = (x, w1, gap, w2, y, h) => { const l = flip ? W - x - w1 - gap - w2 : x; return [{ x: l, y, w: w1, h }, { x: l + w1 + gap, y, w: w2, h }]; };
    const n = max(1, S.slots.length), p = S.pockets.length, top = v.top / z, L = { W, H, z, py, end, tall: !short, flip, short, across: true, top, safe: st, desk: v.foot / z, key: [v.W, v.H, flip].join(), at: [], pocket: [], talk: flip ? [W - them + 4, W - a * 0.6] : [a * 0.6, them - 4], room: them - a, a }, row = (x, x1, y, h, most) => { const w = min(most, (x1 - x - (n - 1) * 5) / n); for (let i = 0; i < n; i++) L.at.push(box(x + i * (w + 5), y, w, h)); };
    if (short) {
      const R = W - e - 6, C1 = R - 140, r = 69, gy = end - r - 3, y1 = st + 52, room = gy - r - y1 - 14, h1 = min(74, room * 0.56), hy = y1 + h1 + 8, wi = 75, wp = 47; Object.assign(L, { r, gx: X(R - r), gy, hold: box(C1, hy, 140, min(58, room - h1)), stack: true, z0: 32, z1: 74, bar: box(a + 6, st + 6, them - a - 14, 28), menu: { x: X(R - 20), y: st + 22 }, map: { x: X(R - 66), y: st + 22 } });
      [L.ink, L.press] = two(C1, wi, 140 - wi - wp, wp, y1, h1); const h2 = (end - y1 - 26) / 2; L.INK = box(C1, y1, 140, h2); L.PRESS = box(C1, y1 + h2 + 22, 140, h2); L.heart = box(a + 6, py + 1, 52, 52); const x1 = them - 10; for (let i = 0; i < p; i++) L.pocket.push(box(x1 - (p - i) * 32 + 4, py + 6, 28, 42)); row(a + 6, x1, py + 55, min(50, end - py - 60), 60); L.purse = { x: x1 - p * 32 - (p ? 8 : 0), y: py + 14 };
      L.gy0 = y1 - 10; L.gl = C1 - 10; const low = gy - r - 4;
      L.zone = { go: box(C1 - 8, low, W - C1 + 8, H - low), sum: box(C1 - 8, y1 - 6, W - C1 + 8, h1 + 9), hold: box(C1 - 8, hy - 3, W - C1 + 8, low - hy + 3), hearts: box(0, py - 4, a + 62, 53), foe: box(0, 0, them, top + 26), chart: box(R - 92, 0, 48, st + 44), menu: box(R - 44, 0, W - R + 44, st + 44) };
    } else {
      const more = end - py - 108, k = clamp((W - a - e) / 1024, 0.86, 1), r = 72 + more * 0.25, R = W - e, gx = R - r - 1, wh = 128 * k, wp = 94 * k, wi = 126 * k, h1 = 77 + more * 0.5, y1 = py + (end - py - h1) / 2 + 3, xh = gx - r - 5 - wh, xp = xh - 11 - wp, xi = xp - 30 - wi, left = xi - 11, hh = 54 + more * 0.3; Object.assign(L, { r, gx: X(gx), gy: end - r - 3, hold: box(xh, y1 + (h1 - hh) / 2, wh, hh), z0: 54, z1: 72, bar: box(a + 11, st + 10, R - a - 104, 35), menu: { x: X(R - 27), y: st + 26 }, map: { x: X(R - 68), y: st + 26 } });
      const big = R - 14 - xi - 36, w2 = round(big * 0.41); [L.ink, L.press] = two(xi, wi, 30, wp, y1, h1); [L.INK, L.PRESS] = two(xi, big - w2, 36, w2, py + 11, end - py - 20); L.heart = box(a + 6, py + 11 + more * 0.3, 83, 83); const hs = 54 + more * 0.6, ys = end - hs - 13, x1 = left - 14; for (let i = 0; i < p; i++) L.pocket.push(box(x1 - (p - i) * 38 + 4, ys, 34, hs)); row(a + 104, x1 - p * 38 - (p ? 8 : 0), ys, hs, hs + 8); L.purse = { x: x1, y: py + 8 };
      L.gy0 = py - 8; L.gl = left - 14;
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
  const widest = (z) => (roundOf() >= 1e4 ? max(wide('0,000', z, 'Display'), wide('00.0K', z, 'Display')) : wide(fmt(roundOf()).replace(/\d/g, '0'), z, 'Display'));
  /* the map lies next to the menu, if there is a day with a map: what comes after this fight is worth knowing in the middle of it */
  const charted = () => !!(theRun && !theRun.toy && theRun.map);
  const barAt = (L) => { if (L.across) return Object.assign({}, L.bar, { z: round(L.bar.h * 0.7), num: widest(round(L.bar.h * 0.7)) + 20 + 11 * toCome() }); const y = L.safe + (L.tall ? 9 : 7), h = L.top - y - 10, m = charted() ? 38 : 0, x = L.flip ? 42 + m : 9, w = L.W - 51 - m; return { x, y, w, h, z: round(h * 0.72), num: widest(round(h * 0.72)) + 20 + 11 * toCome() }; };
  /* what is said under the name. a: loud and red, b: the sentence, paper: it lies on a strip of paper */
  function line() {
    if (S.hp <= 0 || S.flying) return null; const f = bar.flash; if (f && ran < f.until) return { a: f.text, b: '', paper: true }; const q = S.omen;
    if (q) { const sp = ((R().SUBJECTS || {})[q.id] || {}).special || {}, n = q.in || 1; return { a: n > 1 ? put(SAY.later, { n }) : SAY.next, b: sp.short || sp.name || '', name: sp.name, paper: true }; } return S.trick ? { b: S.trick, loud: bar.line < 1.4 } : null;
  }
  function drawHead(g, L, dt) {
    bar.hurt += dt; bar.line += dt; bar.born += dt; const goal = leftOf(S.hp); bar.read = abs(bar.read - goal) < 1 ? goal : lerp(bar.read, goal, 1 - exp(-dt * 14)); const b = barAt(L), max1 = b.w - b.num, full = calm() ? 1 : clamp(bar.born / 0.34), u = bar.part * full, take = min(u, biting() / roundOf()), z1 = b.z, said = S.name ? line() : null, menu = pressed('menu'), chart = pressed('chart'); purse.down = crowded(L, said);
    keep(g, 'head', [S.name, S.hpMax, S.phase, u.toFixed(4), take.toFixed(4), round(bar.read), said && said.a, said && said.b, said && said.loud, menu, L.flip, charted(), chart, String(S.candy).length].join('~'), 0, L.top + (L.short ? 50 : 30), (q) => {
      { const v = Stage.view, W = L.short ? L.room + L.a : L.W, w = L.short ? min(W + 2, L.flip ? L.W - v.pr / v.z + 7.6 : v.pl / v.z + 7.6) : W + 2, up = v.pt / v.z, P = [[-2, -2], [L.short ? w + 9 : w, -2], ...(L.short ? [[w + 9, up], [w, up + 1]] : []), [w, L.top - 3], [W * 0.6, L.top - 1], [-2, L.top + 2]], Q = L.flip && L.across ? P.map(([x, y]) => [L.W - x, y]).reverse() : P;      /* w: on a phone lying across it ends where the paper begins, or it would cut a step into its edge. Above the paper (up) it goes on, or their window would look out there */
        q.save(); trace(q, Q); q.clip(); desk(q, L, -2, -2, L.W + 2, L.top + 3); q.restore(); if (!L.across) at(q, 0, L.top - 0.4, 1, () => { q.scale(L.W / 330, 0.8); art.rule.fill(q, C.bone); }); }
      { const x = L.across ? L.menu.x : L.flip ? 23 : L.W - 22, y = L.across ? L.menu.y : b.y + b.h / 2, c = menu ? C.yellow : C.bone; if (theRun && theRun.toy) fell(q, SAY.skip, x, y - 1, 19, c, 'center'); else at(q, x, y, menu ? 0.92 : 1, () => art.menu.fill(q, c)); }
      if (charted()) paintMap(q, L.across ? L.map.x : L.flip ? 62 : L.W - 61, (L.across ? L.map.y : b.y + b.h / 2) + (chart ? 1 : 0), chart ? 0.92 : 1);
      if (!S.name) return; const y = b.y + b.h / 2, tx = b.x + 9, name = min(b.h * 0.98, (max1 - 18) / max(0.01, BT.Type.bigWidth(S.name, 1))), word = (col, dry) => BT.Type.big(q, S.name, tx, y + 0.5, name, col, { dry, rim: [C.ink, 4.4] });
      /* the wall it is brushed on: two lines somebody has ruled for it, and where it has come off one still sees how it went */
      q.fillStyle = '#a89b86'; hairs(q, 4, rnd(12), (Z) => { const t = Z() < 0.5 ? b.y - 1 : b.y + b.h + 1, x = b.x + Z() * b.w * 0.35; return [x, t, b.x + b.w * Z.range(0.7, 1.02), t + Z.range(-1.2, 1.2), Z.range(0.5, 0.9)]; }, '#a89b86');
      if (u < 1) { q.save(); trace(q, sash(b, max1, max(0, u - 0.02), 1)); q.clip(); const Z = rnd(23); hairs(q, max1 / 7.5, { range: Z.range, x: b.x + 2 }, (o) => { const x = (o.x += 7.5 + Z.range(-1, 1)); return [x + 7, b.y + Z.range(1, 4), x - 8 + Z.range(-1.5, 1.5), b.y + b.h - Z.range(1, 5), Z.range(1.2, 1.9)]; }, '#8f1a13'); q.restore(); }
      word(C.bone); const piece = (a, c, cols, over, dry) => { if (c - a < 0.002) return; q.save(); trace(q, sash(b, max1, a, c)); q.clip(); q.fillStyle = cols[0]; q.fillRect(b.x - 12, b.y - 6, max1 + 30, b.h + 12); streaks(q, b.x, b.y, max1, b.h, rnd(77), cols[1], 5); BT.Type.big(q, S.name, tx, y + 0.5, name, over, { dry, rim: over === C.ink ? null : [C.ink, 4.4] }); q.restore(); };
      piece(0, u - take, RED, C.card, C.red); piece(u - take, u, SUNNY, C.ink, C.yellow);
      big(q, fmt(round(bar.read)), b.x + b.w - 5, y, z1, bar.hurt < 0.5 ? C.yellow : C.card, 'right');
      for (let i = toCome(); i > 0; i--) { const x = b.x + b.w - 7 - widest(z1) - 11 * i; hairs(q, 1, null, () => [x + 7, b.y + 3, x, b.y + b.h - 3, 3], C.red); }
      if (said) tab(q, L, said);
    });
    /* what has just been torn off: the paper under it is white for a moment, and then it falls */
    bar.bits = bar.bits.filter((s) => (s.t += dt) < 0.56); bar.bits.forEach((s) => {
      const white = s.t < 0.1, f = max(0, s.t - 0.1) / 0.46, w1 = max1 * (s.b - s.a), x = b.x + max1 * (s.a + s.b) / 2, k = 1 - f * f; if (w1 < 3) return; if (!s.P) { s.P = sash(b, max1, s.a, s.b).map(([X, Y]) => [X - x, Y - b.y - b.h / 2]); } g.save(); g.translate(x + 14 * f * s.turn, b.y + b.h / 2 + (white ? 0 : 6 + 96 * f * f)); g.rotate(s.turn * f * min(0.7, 22 / w1)); g.scale(k, k * (white ? 1.16 : 1)); line1(g, s.P, white ? 7 : 4, C.ink); area(g, s.P, white ? C.card : s.col); if (!white) { streaks(g, -w1 / 2, 3 - b.h / 2, w1, b.h - 6, rnd(29), s.col === C.red ? RED[1] : C.ochre, 3); } g.restore();
    });
  }
  /* a stretch of the banner, from a to c of it: where it has been torn it is torn the same way on both sides, and at the beginning there are the ends of the brush */
  function sash(b, w, a, c) {
    const P = [], m = b.y + b.h / 2, x0 = b.x + (a > 0 ? w * a : 0), x1 = b.x + w * c, tear = (x, y) => x + 3.6 * noise1(y * 0.33, 5) + 2.6 * noise1(y * 1.15, 6) - (y - m) * 0.16, e = (x, s) => 0.9 * noise1(x * 0.05, s) + 0.7 * noise1(x * 0.4, s + 1);
    for (let x = x0 + 4; x < x1 - 4; x += 4) P.push([x, b.y + e(x, 31)]); for (let y = b.y + 1; y < b.y + b.h; y += 1.7) P.push([tear(x1, y), y]); for (let x = x1 - 4; x > x0 + 4; x -= 4) P.push([x, b.y + b.h + e(x, 33)]); for (let y = b.y + b.h - 1; y > b.y; y -= 1.7) P.push([a > 0 ? tear(x0, y) : x0 + 1.5 + 2.6 * noise1(y * 0.7, 8) + 1.6 * noise1(y * 2.3, 9), y]); return P;
  }
  /* how wide the words may get. The candy lies on the same line, at the other end. If an announcement needs all of it, the candy hangs a little lower as long as that is there */
  const crowd = { key: '', v: false }, spare = (L, q) => (L.across ? L.room : L.W) - 34 - (q.a ? wide(q.a, 17) + (q.b ? 8 : 0) : 0);
  function crowded(L, q) { if (S.candy === null || !q || !q.b || L.across) return false; const key = [L.W, S.candy, q.a, q.b].join('|'); if (crowd.key !== key) { crowd.key = key; crowd.v = wide(curly(q.b), 14.5, 'Pencil') > spare(L, q) - purseWide() - 4; } return crowd.v; }
  const roomFor = (L, q) => spare(L, q) - (S.candy === null || L.across || crowded(L, q) ? 0 : purseWide() + 4);
  /* the black behind a line goes up to the bar and no further, or the bar would be thinner over the words than beside them */
  const plate = (L, y) => (L.across ? max(y - 5, L.bar.y + L.bar.h + 1) : y - 5);
  /* What the words lie on: a stroke of black that dries up where they end, or a strip somebody has torn off a sheet */
  function under1(g, L, q, X, w, y, h) {
    const y5 = plate(L, y), l = L.flip ? X(w + 7) : -4; if (!q.paper) y += 0; const P = [[X(-4), y5], [X(w + 4), y5], [X(w + 7), y + h - 2], [X(-4), y + h + 0.6]]; if (L.flip) P.reverse(); if (q.paper) { area(g, [[X(-4), y5], [X(w + 6), y5], [X(w + 4), y + 4], [X(-4), y + 4]], C.ink); g.save(); g.translate(l, y + 0.4); torn(g, w + 11, h, 61, C.paper, { amp: 2, lean: 1.5, lip: 2 }); g.restore(); return; }
    area(g, rag(P, 64, 1.5), C.ink); hairs(g, 6, rnd(9), (Z) => { const t = y5 + 2 + Z() * (h + y - y5 - 4); return [X(w - 4), t, X(w + Z.range(8, 17)), t + Z.range(-0.8, 0.8), Z.range(1.2, 2.2)]; }, C.ink); hairs(g, 2, rnd(19), (Z) => [X(Z.range(-4, w * 0.3)), y + h - 0.4, X(w * Z.range(0.7, 1)), y + h + Z.range(-0.7, 0.7), Z.range(0.3, 0.7)], '#8f8270');
  }
  function tab(g, L, q) {
    if (L.short) return strip(g, L, q); const y = L.top - 1, h = q.paper ? 25 : 21, z = 17, a = q.a ? wide(q.a, z) + (q.b ? 8 : 0) : 0, room = roomFor(L, q); let s = curly(q.b), k = q.paper ? 17 : 16; const wideOf = () => wide(s, k, 'Pencil'); while (k > 14 && wideOf() > room) k -= 0.5; if (wideOf() > room) { while (s.includes(' ') && wide(s + '\u2026', k, 'Pencil') > room) s = s.replace(/[\s,]*\s\S*$/, ''); s += '\u2026'; }
    const w = 11 + a + (s ? wideOf() : 0) + 13, X = (x) => (L.flip ? L.W - x : x); under1(g, L, q, X, w, y, h); const x0 = L.flip ? L.W - w + 2 : 11, m = y + h / 2 - (q.paper ? 0 : 1.4);
    if (q.a) text(g, q.a, x0, m, z, C.red); if (s) fell(g, s, x0 + a, m, k, q.paper ? C.ink : q.loud ? C.card : C.bone);
  }
  /* the same on a phone that lies across: there is less room beside each other and more below, so it may take two lines */
  function strip(g, L, q) {
    const z = 16, room = L.room - 24, s = curly(q.b || ''), wideOf = (t, k) => wide(t, k, 'Pencil'), a = q.a ? wide(q.a, z) + (s ? 7 : 0) : 0, words = s.split(' '); let best = [s], k = 16, w1 = a + wideOf(s, k);
    if (w1 > room && words.length > 1) { w1 = 1e9; for (let i = q.a ? 0 : 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], w = max(a + wideOf(l[0], k), wideOf(l[1], k)); if (w < w1) { w1 = w; best = l; } } }
    if (w1 > room) { const f = max(0.8, room / w1); k = floor2(k * f); w1 = max(a + wideOf(best[0], k), best[1] ? wideOf(best[1], k) : 0); } const w = w1 + 22, h = best.length > 1 ? 37 : 23, y = L.top - 1, X = (x) => (L.flip ? L.W - x : x);
    under1(g, L, q, X, L.a + w, y, h); const x0 = L.flip ? L.W - L.a - w + 6 : L.a + 9, y0 = y + (best.length > 1 ? 11 : h / 2 - (q.paper ? 0 : 1)), col = q.paper ? C.ink : q.loud ? C.card : C.bone;
    if (q.a) text(g, q.a, x0, y0, z, C.red); fell(g, best[0], x0 + a, y0, k, col); if (best[1]) fell(g, best[1], x0, y0 + 15.5, k, col);
  }
  /* your candy, on a tab of its own under the lines. Some HOLDs cost it, some things of yours eat it: it says how much is left, and hops when that changes */
  const purse = { pop: spring(), t: 9, up: false, low: 0, down: false }, purseWide = () => 47 + wide(String(S.candy), 18, 'Display'), purseAt = (L) => { if (L.across) { const w = purseWide(); return { x: !L.flip ? L.purse.x - w : L.short ? L.W - L.purse.x : L.W - L.room - L.a + L.purse.x - w, y: L.purse.y, w, h: 25 }; } const w = purseWide(), y = L.top - 1 + 25 * (1 - (1 - purse.low) ** 3); return { x: L.flip ? 0 : L.W - w, y, w, h: 25 }; };
  /* Mirrored on a computer it does not go to the other side: they are not mirrored, and there hangs the hand they lean on */
  /* t: where its black begins. Hanging lower it ends at the strip of paper above it, or it would bite a piece out of that */
  function drawPurse(g, L, dt) {
    if (S.candy === null || !S.name) return; purse.pop.step(dt); purse.t += dt; purse.low = calm() ? +purse.down : clamp(purse.low + (purse.down ? dt : -dt) / 0.16); const b = purseAt(L), X = (x) => (L.flip && !L.across ? L.W - x : x), l = L.across ? b.x : L.W - b.w, y = b.y, h = b.h, k = purse.pop.x, hot = purse.t < 0.6, t = y - 4 + 5 * purse.low, P = [[X(l - 2), t], [X(L.W + 4), t], [X(L.W + 4), y + h], [X(l - 4), y + h - 1.6]]; if (L.flip) P.reverse(); if (!L.across) { const k5 = [l, L.flip, t].join(); if (purse.k !== k5) { purse.k = k5; purse.P = rag(P, 71, 1.5); } area(g, purse.P, C.ink); }
    const cx = X(l + 18), m = y + h / 2 - 2; at(g, cx, m, k, () => { if (hot) BT.Icons.draw(g, 'candy', 0, 0, 29, {}); else still1(g, 'sweet', '', 17, 1, (q) => { q.scale(0.38, 0.38); paintCandy(q, { pale: C.bone, hot: C.ink, ink: C.ink }); }); }); at(g, X(l + 35 + (b.w - 9 - 35) / 2), m, k, () => big(g, String(S.candy), 0, 0, 18, hot ? (purse.up ? C.yellow : C.rose) : S.candy ? C.card : C.rose, 'center', null));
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
    const y0 = L.across ? min(L.gy0, L.gy - L.r - 6) : L.py + 1, gl = 0, gw = L.W, wood1 = (q) => { if (!L.across) keep(q, 'desk', String(L.tall), y0, L.H - y0, (c) => desk(c, L, 0, y0, L.W, L.H), gl, gw); }, ground = (q) => { wood1(q); stains(q, L); }; spilt.L.forEach((q) => { q.t += dt; });      // across the wood is there already (Hud.desk): their hand lies on it, and the page
    /* while it lights up or goes dark there is a slanting edge between the two: on the one side everything is awake, on the other everything is asleep, and nothing shines through */
    const e = open * open * (3 - 2 * open), k = 22, l = L.across ? L.gl : 0, r = L.across ? L.gr : L.W; let edges = null, band1 = null;
    if (open > 0 && open < 1) { const q = seam(L), A = shut && shut.crash ? lerp(q.x, l - k * 2, e) : shut ? lerp(r + k * 2, l - k * 2, e) : l - k * 2, B = shut && shut.crash ? lerp(q.x, r + k * 2, e) : shut ? r + k * 3 : lerp(l - k, r + k * 2, e); edges = shut && !shut.crash ? [A] : shut ? [] : [B]; band1 = [[A + k, y0 - 4], [B + k, y0 - 4], [B - k, L.H + 4], [A - k, L.H + 4]]; }
    if (open < 1) { g.save(); if (band1) { g.beginPath(); g.rect(-9, y0 - 9, L.W + 18, L.H - y0 + 18); band1.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.clip('evenodd'); } keep(g, 'night', [L.flip, L.tall, spiltKey()].join(), y0, L.H - y0, (q) => {
      /* the three words have the same letters here as on every card (BT.Type.KEYS). What has been spilt lies on the sleeping cards as well, under the words; the ones that light up are clean */
      wood1(q); const z = L.tall ? 17 : 15, rest1 = [[L.ink, 11, SAY.ink, 'KeyInk', 1.12], [L.press, 12, SAY.press, 'KeyPress', 0.92], [L.hold, 13, SAY.write, 'Thick', 1.04]]; rest1.forEach(([b, sd]) => stamp(q, 'night' + sd, b, 5, (c, w, h) => asleep(c, w, h, sd))); stains(q, L);
      rest1.forEach(([b, , s, f, n]) => text(q, s, mid(b).x, mid(b).y, fit(s, z * n, b.w - 8, f), C.dream, 'center', f)); times(q, (L.ink.x + L.ink.w + L.press.x) / 2, L.ink.y + L.ink.h / 2, L.stack ? 0.5 : 0.85, C.edge); disc(q, L, 'off', L.gx, L.gy, L.r, 1);
    }, gl, gw); g.restore(); }
    if (open === 0) ahead(L); else {
      g.save(); if (band1) { trace(g, band1); g.clip(); }
      /* nothing moves on it but GO!: the rest is a picture */
      const flat = open >= 1 && grow <= 0 && !crash && !shut && !(shake > 0.05) && !C0 && slip.push.x === 0 && slip.size.x === 1 && ['ink', 'press'].every((k) => { const q = num[k]; return q.x === q.to && q.pop.x === 1 && q.y.x === 0 && q.turned <= 0; });
      if (flat) { keep(g, 'day', [L.flip, L.tall, num.ink.to, num.ink.any, num.press.to, num.press.any, tail, lit(), asks(), !!S.tent, S.hand.join(), S.next, S.hearts, S.risk ? JSON.stringify(S.risk) : '', spiltKey()].join('~'), y0, L.H - y0, (q) => { ground(q); drawHold(q, L); counter(q, L); }, gl, gw); drawGo(g, L); }
      else { ground(g); if (shake > 0.05 && !calm()) g.translate(noise1(now * 60, 1) * shake, noise1(now * 60, 2) * shake);
      if (!crash && !(shut && shut.crash)) { if (grow < 0.6) drawHold(g, L); if (grow < 1) drawGo(g, L); counter(g, L); } } g.restore();
      /* the brush that wakes it all up, and the same one when it goes dark again */
      if (edges && !calm()) edges.forEach((X) => { g.save(); g.beginPath(); g.rect(l, y0, r - l, L.H - y0); g.clip(); stamp(g, 'sweep', { x: X - 40, y: y0 - 6, w: 84, h: L.H - y0 + 12 }, 2, (c, w, h) => { c.transform(1, 0, -2 * k / h, 1, k, 0); hairs(c, 42, rnd(17), (Z) => { const y = Z() * h, x = w - 26 - Z() * 14; return [x, y, x - Z.range(18, 50), y + Z.range(-2, 2), Z.range(2, 4.4)]; }, shut ? C.edge : C.yellow); }); g.restore(); });
    }
    drawCrash(g, L, dt);
  }
  /* pop: a number hops when something is added, but one that fills its box already does not hop out of it. Hop on hop it would grow over the edge of the screen just when it is big */
  function counter(g, L) {
    const [A, B] = boxes(L), u = grow, z0 = L.z0 || (L.tall ? 46 : 36), z1 = L.z1 || (L.tall ? 92 : 74), count = !!C0 || tail || !lit();
    const one = (b, kind, word, q, f, n) => {
      const white = q.turned > 0, over = white ? C.ink : C.card, m = mid(b), p = 1 + (q.pop.x - 1) * lerp(0.35, 0.22, u), s = count && !q.any ? '' : brief(abs(q.to - q.x) < 1 ? q.to : round(q.x)), rest = (u > 0.5 ? (kind === 'ink' ? L.INK : L.PRESS) : kind === 'ink' ? L.ink : L.press); g.save(); g.translate(m.x, m.y + q.y.x); g.scale(p, p); g.translate(-m.x, -m.y); slab(g, white ? 'white' : kind, b, rest); const zw = lerp(L.tall ? 13 : 11.5, L.tall ? 19 : 16, u) * n, in1 = L.stack ? lerp(6, 11, u) : lerp(9, 12, u); text(g, word, b.x + in1, b.y + lerp(L.tall ? 12.5 : 10.5, L.tall ? 17 : 14.5, u), L.stack ? fit(word, zw, b.w - in1 * 2, f) : zw, over, 'left', f);
      if (s) { const z = fit(broad(q.to), lerp(z0, z1, u), b.w - lerp(16, 22, u), 'Display'), w = wide(s, z, 'Display'), x = lerp(b.x + b.w - 9 - w / 2, m.x, u), y = b.y + b.h - lerp(z * 0.355 + (L.tall ? 5.5 : 4), (b.h - 18) / 2 - 2, u); const pop = min(q.pop.x, max(1, min((b.w - 4) / w, u > 0.5 ? (b.h / 2 - 11) / (z * 0.36) : 9))); g.translate(x, y); g.scale(pop, pop); big(g, s, 0, 0, z, over, 'center', white ? null : kind === 'ink' ? C.blueD : null); } g.restore();
    };
    one(A, 'ink', SAY.ink, num.ink, 'KeyInk', 1.2); one(B, 'press', SAY.press, num.press, 'KeyPress', 0.92); if (L.stack) { const p = L.ink, q = L.INK; times(g, lerp((p.x + p.w + L.press.x) / 2 + 1, q.x + q.w / 2, u), lerp(p.y + p.h / 2, (q.y + q.h + L.PRESS.y) / 2, u), lerp(0.56, 0.9, u), C.card); } else times(g, (A.x + A.w + B.x) / 2 + lerp(1, 2, u), mid(A).y + 1, lerp(0.95, 1.4, u), C.card);
  }
  /* INK is one pull of a full brush, PRESS a torn black card, as heavy as what it does */
  const slab = (g, kind, b, rest) => stamp(g, kind, b, 6, (c, w, h) => { if (kind === 'ink') pull(c, w, h, 21, INKY); else if (kind === 'white') torn(c, w, h, 22, C.card); else if (kind === 'sun') pull(c, w, h, 23, SUNNY, null); else { torn(c, w, h, 22, '#0a0807', { core: C.paper, lip: 2.5, amp: 1.5, drop: 0 }); } }, rest);
  /* GO!: asleep it is a black spot on the desk. As soon as something is lit it is a blot of yellow that is still wet, its edge never stands quite still, and the strokes around it breathe, unless somebody's heart has something more important to say */
  function disc(g, L, how, x, y, r, k, one) {
    const v = one !== undefined ? one : how === 'off' || calm() ? 0 : Ink.boil % 3, R1 = round(r), b = { x: x - r * k, y: y - r * k, w: 2 * r * k, h: 2 * r * k };
    stamp(g, 'go' + how + v, b, R1 * 0.14, (c) => {
      c.translate(R1, R1); if (how === 'off') { blot(c, R1 * 0.985, 31, [C.edge, C.edge], { drops: 0 }); blot(c, R1 * 0.95, 31, [C.sleep, '#2c241f'], { drops: 0 }); shout(c, 0, 0, R1 * 1.36, '#5f5346'); return; }
      const ko = how.endsWith('ko'), dn = how.startsWith('down'); blot(c, R1, 31 + v * 3, dn ? [C.ochre, '#b98700'] : SUNNY); shout(c, 0, -R1 * 0.27, R1 * 1.36, C.ink, ko);
    }, { w: 2 * R1, h: 2 * R1 });
  }
  /* hairs of yellow all round, and when this blow is the last one they are as long as there is room, with paper between them */
  const rays = (g, L, x, y, r, k, ko) => stamp(g, 'rays' + ko, { x: x - r * k, y: y - r * k, w: 2 * r * k, h: 2 * r * k }, 2, (c, w) => { c.translate(w / 2, w / 2); const r1 = w / 2, one = (n, lo, hi, t, col, sd) => hairs(c, n, Object.assign(rnd(sd), { i: 0 }), (Z) => { const a = (Z.i++ + Z.range(-0.3, 0.3)) / n * TAU, p = lo * r1, q = Z.range(hi * 0.9, hi) * r1; return [cos(a) * p, sin(a) * p, cos(a) * q, sin(a) * q, Z.range(0.6, 1) * t]; }, col); if (ko) one(23, 0.74, 1, 3.1, C.card, 51); one(ko ? 23 : 31, 0.74, ko ? 0.97 : 0.93, ko ? 2.4 : 1.5, C.yellow, 52); }, { w: 2 * r, h: 2 * r });
  function drawGo(g, L) {
    const u = grow, b = go.breath, p = go.push.x, x = lerp(L.gx, mid(L.PRESS).x, u), y = L.gy, w = S.worth, ko = !!(w && w.ends === 'it'), k = go.size.x * (1 - 0.06 * p) * (1 - 0.3 * u) * (calm() ? 1 : 1 + 0.022 * b * (1 - u));
    if (u < 0.3 && p < 0.5) rays(g, L, x, y, L.r * 1.2, go.size.x * (1 + (ko ? 0.07 : 0.045) * b), ko); disc(g, L, p > 0.5 ? 'down' + (ko ? 'ko' : '') : ko ? 'ko' : 'on', x, y, L.r, k); if (u > 0.3 || (!w && !tail)) return;
    const q = num.go, s = brief(abs(q.to - q.x) < 1 ? q.to : round(q.x)) + (w && (!w.sure || w.total > w.damage) ? '+' : ''), R1 = L.r * k; at(g, x, y + R1 * 0.4, q.pop.x, () => big(g, s, 0, 0, fit(broad(q.to) + (s.endsWith('+') ? '+' : ''), R1 * 0.62, R1 * 1.36, 'Display'), C.ink, 'center', null));
  }
  const sheet = (g, b, dead) => stamp(g, dead ? 'dead' : 'hold', b, 6, (c, w, h) => torn(c, w, h, 35, dead ? C.red : C.paper, dead ? {} : {}));
  /* As long as it is dark nobody needs anything here: then whatever will light up is painted, one piece in every frame, and not all of it in the one that has enough to do */
  const SOON = [(g, L) => slab(g, 'ink', L.ink, L.ink), (g, L) => slab(g, 'press', L.press, L.press), (g, L) => sheet(g, L.hold, false), (g, L) => rays(g, L, 0, 0, L.r * 1.2, 1, false), ...[0, 1, 2].map((v) => (g, L) => { if (!v || !calm()) disc(g, L, 'on', 0, 0, L.r, 1, v); }), (g, L) => slab(g, 'ink', L.INK, L.INK), (g, L) => slab(g, 'press', L.PRESS, L.PRESS), (g, L) => slab(g, 'white', L.ink, L.ink), (g, L) => slab(g, 'white', L.press, L.press)], soon = { key: '', i: 0, air: null };
  function ahead(L) { const key = [L.W, L.H, L.r, L.flip, Stage.view.dpr, Stage.epoch].join(); if (soon.key !== key) { soon.key = key; soon.i = 0; } if (soon.i >= SOON.length) return; soon.air = soon.air || Ink.canvas(1, 1).getContext('2d'); SOON[soon.i++](soon.air, L); }
  /* HOLD, and what it costs for sure. If the next mark is a special one it lies there as well: that is what waiting is good for. As long as there is nothing to decide its place belongs to the mark in your hand, if there is anything special in your case */
  const asks = () => S.ask || !!(S.tent && S.tent.hold), showsMark = () => S.special && !S.ask && !S.tent && !S.over && !S.flying;
  /* WRITE is another button that lies in the same place: yours, so it is blue, with the mark on it. Nobody shall look for HOLD in it */
  function drawWrite(g, L) {
    if (!S.tent || asks() || S.flying) return; const b = L.hold, m = mid(b), z = L.tall ? 25 : 22, p = slip.push.x, k = slip.size.x, w = wide(SAY.write, z), i = z * 1.15; g.save(); g.translate(m.x, m.y + 3 * p); g.scale(k, k); g.translate(-m.x, -m.y); stamp(g, 'write', b, 6, (c, w1, h) => pull(c, w1, h, 27, INKY)); text(g, SAY.write, m.x - w / 2 + i / 2, m.y, z, C.card); nib(g, m.x - w / 2 - i / 2, m.y, i); g.restore();
  }
  /* a pencil, its point down */
  const nib = (g, x, y, z) => at(g, x, y, z / 100, () => { g.rotate(0.62); area(g, [[-17, -50], [17, -50], [17, 22], [0, 56], [-17, 22]], C.card); area(g, [[-17, -34], [17, -34], [17, -25], [-17, -25]], C.blue); area(g, [[-7, 42], [7, 42], [0, 57]], C.ink); area(g, [[-17, 20], [17, 20], [15, 25], [-15, 25]], C.blue); });
  function drawHold(g, L) {
    const b = L.hold, m = mid(b), z = L.tall ? 24 : 21; if (!asks()) { if (S.tent) return; const two = S.hand.filter((k) => k).length > 1; stamp(g, 'night13', b, 5, (c, w, h) => asleep(c, w, h, 13)); text(g, two ? SAY.write : SAY.hold, m.x, m.y, z - 4, C.dream, 'center', two ? 'Thick' : 'KeyHold'); return; }
    const lost = S.risk ? S.risk.hearts : 0, dead = lost >= S.hearts && lost > 0, pay = !lost && S.risk ? S.risk.candy || 0 : 0, n = lost || pay, p = slip.push.x, k = slip.size.x; g.save(); g.translate(m.x, m.y + 3 * p); g.scale(k, k); g.translate(-m.x, -m.y); sheet(g, b, dead); const ink = dead ? C.card : C.ink, red = dead ? C.card : C.red, next = S.next && S.next !== 'x' && !dead ? (L.tall ? 28 : 24) : 0; if (next) glyph(g, S.next, b.x + b.w - 8 - next / 2, m.y, next);
    /* where a HOLD has a price in candy it also says how many of them you can still pay for, in small letters under the word */
    const q = S.risk || {}, sub = q.holds === undefined || dead ? '' : pay ? put(SAY.enough, { n: q.holds }) : !q.holds && q.takes ? put(SAY.broke, { n: q.takes }) : '', up = sub ? (L.tall ? 6 : 5) : 0, zs = L.tall ? 14 : 12.5;
    if (!n) { text(g, SAY.hold, m.x - next / 2, m.y - up, z + 3 - up * 0.7, ink, 'center', 'KeyHold'); if (sub) fell(g, sub, m.x - next / 2, b.y + b.h - 9.5, zs, red, 'center'); } else {
      /* the word, what it costs and the heart lie side by side: where that is too wide for the button all of it gets a little smaller, so that the minus does not end up on the D */
      const s = '\u2212' + n, gap = pay ? 10 : 4, z0 = z + (next ? -4 : -1), z1 = (next || sub ? z - 4 : z) * 0.96, need = wide(SAY.hold, z1, 'KeyHold') + 5 + wide(s, z0, 'Display') + gap + z0 * 0.86, side = (next ? 9 : 12) + need + 12 + (next && next + 2) > b.w ? 8 : 12, x0 = b.x + (next ? min(9, side) : side), k1 = min(1, (b.w - (x0 - b.x) - side - (next && next + 2)) / need), zn = z0 * k1;
      text(g, SAY.hold, x0, m.y - up, z1 * k1, ink, 'left', 'KeyHold'); if (sub) fell(g, sub, x0, b.y + b.h - 9.5, zs, ink); const x = b.x + b.w - side - zn * 0.86 - (next && next + 2); if (pay) BT.Icons.draw(g, 'candy', x + zn * 0.43, m.y + 0.5, zn * 1.25); else small(g, x + zn * 0.43, m.y + 0.5, zn * 0.98, red); big(g, s, x - gap, m.y, zn, pay ? ink : red, 'right', null);
    } g.restore();
  }
  /* What you write now is big, and small arrows lead to what comes after it. Everything on the paper is yours before they write a thing; behind the tear lies what you get when they are done. When your turn begins that one moves over. Only a special one lies on white paper and says its name.
     More than there is room for: the last of them is a number (row). On a phone on its side the name has a line for every word */
  let dealt = 9; const pointer = (g, x, y, z, col) => at(g, x, y, z / 20, () => area(g, [[-10, -2.2], [1.5, -1.6], [0.6, -7.4], [10.4, 0.4], [-0.4, 7.6], [1.2, 2], [-9.6, 2.4]], col));
  /* so many small ones fit between x and end: { z, step, n, more } */
  function row(n, room, z) { let k = 1; const step = (q) => z * 0.86 * q + 10; while (n * step(k) > room && z * k > 19.5) k -= 0.03; if (n * step(k) <= room) return { z: z * k, step: step(k), n, more: 0 }; const fit1 = max(0, Math.floor((room - 19) / step(k) + 0.01)); return { z: z * k, step: step(k), n: fit1, more: n - fit1 }; }
  function drawMark(g, L, dt) {
    dealt += dt; if (!showsMark()) return; const b = L.hold, m = mid(b), hand = S.hand.filter((k) => k), k0 = hand[0], rest = hand.slice(1), odd = hand.some((k) => k !== 'x') || rest.length > 0, z = (b.h - 6) * (rest.length > 1 && !L.tall ? 0.78 : 1), nz = L.tall ? 25 : 23, tab = S.next ? nz + 16 : 0, u = calm() ? 1 : Ink.outCubic(dealt / 0.15), nx = b.x + b.w - 5 - nz / 2;
    /* A strip that waits lies in the shadow: the same bone paper, and the shadow is drawn with the pen like every other one here. It stays light where a mark is. Behind the tear lies another piece of the same kind */
    const wait1 = (sd, clear) => (c, w, h) => { const P = crook(w, h, sd), Z = rnd(sd + 9); torn(c, w, h, sd, C.doze, { P, core: C.paper }); c.save(); trace(c, inset(P, 1.5)); c.clip(); hairs(c, w / 7 + 8, { range: Z.range, x: -14 }, (o) => { const x = (o.x += 7 + Z.range(-0.8, 0.8)), d = clear.reduce((a, [p, q]) => min(a, max(0, abs(x - 4 - p) - q)), 99), l = h * clamp(0.16 + d / 46, 0.16, 0.92); return [x + 5, -2, x + 5 - l * 0.55, l, 0.7 + min(1, d / 30)]; }, C.ink); c.restore(); };
    if (tab && odd) stamp(g, 'later', { x: b.x + b.w - tab - 12, y: b.y + 1, w: tab + 12, h: b.h - 2 }, 6, wait1(37, [[tab / 2 + 12, tab]])); { const w0 = tab && odd ? b.w - tab - 2 : b.w; stamp(g, 'mark' + odd + tab, { x: b.x, y: b.y, w: w0, h: b.h }, 6, odd ? (c, w, h) => torn(c, w, h, 36, C.paper) : wait1(36, [[6 + z / 2, z / 2], ...(tab ? [[w0 - 5 - nz / 2, nz / 2 + 12]] : [])])); }
    let x = b.x + 6 + z / 2; if (k0) glyph(g, k0, lerp(nx, x, u), m.y, lerp(nz, z, u)); x += z / 2 + 1; if (u < 0.97) return; if (S.next) { glyph(g, S.next, nx, m.y, nz); pointer(g, b.x + b.w - tab + 7, m.y, 10.5, C.ink); }
    const end = b.x + b.w - tab; if (rest.length) { const q = row(rest.length, end - x, min(z * 0.72, 38)); for (let i = 0; i < q.n; i++, x += q.step) { pointer(g, x + 5, m.y, 10, C.ink); glyph(g, rest[i], x + 10 + q.z * 0.43, m.y, q.z); } if (q.more) { if (!q.n) { pointer(g, x + 5, m.y, 10, C.ink); x += 10; } big(g, '+' + q.more, x + 2, m.y, 15, C.blue, 'left', null); } return; }
    const M = R().MARKS[k0], room = end - x - 3; if (k0 === 'x' || !M || room < 24) return; x += 3; const w = M.name.split(' '); if (!L.tall) { const q = min(14, ...w.map((s) => fit(s, 14, room))), h = q * 1.02; if (q >= 9.5) w.forEach((s, i) => text(g, s, x, m.y + (i - (w.length - 1) / 2) * h, q, C.ink)); return; } const two = wide(M.name, 15) > room && w.length > 1, a = two ? w.slice(0, -1).join(' ') : M.name, c = two ? w[w.length - 1] : '', q = min(fit(a, 15, room), c ? fit(c, 15, room) : 15); text(g, a, x, m.y - (c ? 7 : 0), q, C.ink); if (c) text(g, c, x, m.y + 8, q, C.ink);
  }
  const glyph = (g, k, x, y, z) => { g.save(); if (BT.Board && BT.Board.glyph) BT.Board.glyph(g, k || 'x', x, y, z, { v: 3 }); else { g.translate(x, y); BT.Look.X(g, z, { v: 3 }); } g.restore(); };

  // ---------------------------------------------------------------- a GO! is counted
  /* two empty boxes, for the next link of the chain */
  function ready() { tail = true; for (const k of ['ink', 'press']) { num[k].any = false; num[k].x = num[k].to = 0; num[k].pop.set(calm() ? 1 : 0.8); num[k].pop.to = 1; } }
  function count(o) {
    if (o.stage === 'gone') { C0 = null; tail = false; chips = []; S.worth = null; return; }
    if (o.stage === 'slam') { if (!C0) return; chips.forEach((q) => q.land()); const L = place(); C0.now = o.damage || round(num.ink.to * num.press.to); owed = max(owed, C0.now); crash = { t: 0, at: seam(L) }; spill(false, clamp(0.8 + 0.12 * Math.log10(max(1, C0.now)), 0.8, 1.35)); tail = C0.links > C0.k + 1 || C0.k > 0; burst(L, tail); S.worth = null; C0 = null; chips = []; if (tail) ready(); return; }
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
      q.t += dt; const u = clamp((q.t - q.wait) / 0.11), o = L[q.which === 'ink' ? 'INK' : 'PRESS'], b = { x: q.id ? clamp(q.x, o.x + 24, o.x + o.w - 24) : o.x + o.w / 2, y: q.id ? o.y + o.h - 1 : o.y + 2 }; if (u >= 1) { q.gone = true; q.land(); return false; } const e = u * u, x = lerp(q.x, b.x, e), y = lerp(q.y, b.y, e) - (q.id ? 6 : 20) * sin(u * PI), z = q.big ? 29 : 22, k = (q.t < 0.05 ? lerp(1.6, 1, q.t / 0.05) : 1) * lerp(1, 0.9, u), w = wide(q.s, z, 'Display') / 2 + 9, h = z * 0.6;
      at(g, clamp(x, w * k + 5, L.W - w * k - 5), y, k, () => { const col = q.foe ? 'red' : q.which; stamp(g, 'tag' + col, { x: -w, y: -h, w: 2 * w, h: 2 * h }, 6, (c, w1, h1) => torn(c, w1, h1, 41, col === 'red' ? C.red : col === 'ink' ? C.blue : '#0a0807', { core: C.card, lip: 2, grain: col === 'red' ? '#a3150e' : C.blueD }), { w: round(w / 8) * 16, h: 2 * h }); big(g, q.s, 0, 0, z, C.card, 'center', null); }); return true;
    });
  }
  /* they run into each other, and for a moment there are splinters of both */
  /* what flies off when the two of them meet: drops of ink with a tail, and bits of paper */
  const DROP = [[1, 0], [0.86, 0.2], [0.6, 0.3], [0.3, 0.25], [-0.2, 0.11], [-1.3, 0.02], [-0.3, -0.13], [0.3, -0.27], [0.62, -0.3], [0.88, -0.18]], SCRAP = [[-0.9, -0.5], [-0.3, -0.66], [0.1, -0.5], [0.7, -0.62], [0.9, -0.1], [0.74, 0.5], [0.2, 0.42], [-0.3, 0.64], [-0.96, 0.36], [-0.8, 0]];
  function burst(L, stays) { if (calm()) return; const q = seam(L); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU + (Math.random() - 0.5) * 0.5, v = 300 + Math.random() * 260; shards.push({ x: q.x + cos(a) * 34, y: q.y + sin(a) * 22, vx: cos(a) * v, vy: sin(a) * v * 0.7, a: a + (Math.random() - 0.5), w: (Math.random() - 0.5) * 16, z: 11 + Math.random() * 11, P: i % 3 ? DROP : SCRAP, col: i % 3 ? C.blue : stays ? C.paper : C.yellow, t: 0 }); } }
  function drawCrash(g, L, dt) {
    if (crash) { const q = crash, t = (q.t += dt), A = L.INK, B = L.PRESS; if (t > 0.15 || calm()) crash = null; else { const e = clamp(t / 0.045), f = clamp((t - 0.05) / 0.09), w = (1 - f * f), one = (b, k, side) => { if (L.stack) { const y0 = side < 0 ? b.y : lerp(b.y, q.at.y - 6, e), y1 = side < 0 ? lerp(b.y + b.h, q.at.y + 6, e) : b.y + b.h, c = { x: 0, y: lerp(y0, q.at.y - 10, max(f, side < 0 ? e * 0.42 : 0)), w: max(2, b.w * w * (1 + 0.1 * sin(e * PI))), h: 0 }; c.h = max(3, lerp(y1, q.at.y + 10, max(f, side > 0 ? e * 0.42 : 0)) - c.y); c.x = q.at.x - c.w / 2; return slab(g, k ? 'press' : 'ink', c, k ? L.PRESS : L.INK); } const x0 = side < 0 ? b.x : lerp(b.x, q.at.x - 6, e), x1 = side < 0 ? lerp(b.x + b.w, q.at.x + 6, e) : b.x + b.w, c = { x: lerp(x0, q.at.x - 10, max(f, side < 0 ? e * 0.42 : 0)), y: 0, w: 0, h: max(2, b.h * w * (1 + 0.1 * sin(e * PI))) }; c.w = max(3, lerp(x1, q.at.x + 10, max(f, side > 0 ? e * 0.42 : 0)) - c.x); c.y = q.at.y - c.h / 2; slab(g, k ? 'press' : 'ink', c, k ? L.PRESS : L.INK); }; one(A, 0, -1); one(B, 1, 1); } }
    shards = shards.filter((s) => (s.t += dt) < 0.24); shards.forEach((s) => { const u = s.t, k = s.z * (1 - (u / 0.24) * (u / 0.24)), fly = s.P === DROP, vy = s.vy + 1800 * u; if (k < 1) return; g.save(); g.translate(s.x + s.vx * u, s.y + s.vy * u + 900 * u * u); g.rotate(fly ? Math.atan2(vy, s.vx) : s.a + s.w * u); g.scale(k, k); line1(g, s.P, 3.4 / k, C.ink); area(g, s.P, s.col); g.restore(); });
  }

  // ---------------------------------------------------------------- what is left of it on the desk
  /* The desk remembers the whole fight. Where INK and PRESS run into each other blue goes over the wood, every bite out of you throws red round your heart. For a moment it is fresh and then it dries; it lies under everything there is to read and on none that is lit, and the next one sits down at a clean desk */
  const spilt = { of: null, n: 0, L: [] }, WET = 0.5, damp = () => spilt.L.filter((q) => q.t < WET).length, spiltKey = () => spilt.n + ':' + damp();
  function spill(red, much) { const Z = rnd(700 + spilt.n * 13 + (red ? 5 : 0)); spilt.n++; spilt.L.push({ red, sd: spilt.n % 7, t: 0, a: Z() * TAU, far: Z(), r: (red ? 23 : 36) * (0.8 + 0.35 * Z()) * much }); if (spilt.L.length > 14) spilt.L.shift(); }
  function splat(g, r, sd, col) {
    const Z = rnd(900 + sd * 31), P = [], n = 11; for (let i = 0; i < n * 2; i++) { const a = (i + Z.range(-0.3, 0.3)) / (n * 2) * TAU, d = r * (i % 2 ? Z.range(0.3, 0.42) : Z() < 0.34 ? Z.range(0.75, 1) : Z.range(0.45, 0.62)); P.push([cos(a) * d, sin(a) * d, i % 2]); }
    g.fillStyle = col; g.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); }); { const p = P[0], q = P[1]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.closePath(); g.fill();
    for (let i = 0; i < 12; i++) { const a = Z() * TAU, d = r * Z.range(0.8, 2.1), q = r * Z.range(0.025, 0.09); g.beginPath(); g.ellipse(cos(a) * d, sin(a) * d, q * Z.range(1.2, 2.8), q, a, 0, TAU); g.fill(); }
  }
  /* none of it may get onto the page, where blue means something, nor onto their sleeve: only the wood */
  function stains(g, L) {
    if (!spilt.L.length) return; const v = Stage.view, one = (red, x0, y0, x1) => { if (!spilt.L.some((q) => q.red === red)) return; g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, L.H - y0); g.clip(); for (const q of spilt.L) if (q.red === red) {
      const wet1 = q.t < WET, b = red ? mid(L.heart) : seam1(L), d = red ? L.heart.w * (0.45 + 0.35 * q.far) : 16 + 60 * q.far, r = q.r * (L.across ? 1.25 : 1), x = b.x + cos(q.a) * d, y = b.y + sin(q.a) * d * (red ? 1 : 0.55); stamp(g, 'spilt' + q.sd + red + wet1, { x: x - r * 2.2, y: y - r * 2.2, w: r * 4.4, h: r * 4.4 }, 1, (c, w) => { c.translate(w / 2, w / 2); splat(c, w / 4.4, q.sd, red ? (wet1 ? C.red : '#5e1712') : wet1 ? C.blue : '#1a257a'); });
    } g.restore(); };
    one(true, 0, L.py + 1, L.W); if (!L.across) one(false, 0, L.py + 1, L.W); else one(false, L.gl, L.short ? 0 : v.pb / v.z + 4, L.gr);
  }
  const seam1 = (L) => (L.stack ? { x: L.ink.x + L.ink.w / 2, y: L.ink.y + L.ink.h } : { x: (L.ink.x + L.ink.w + L.press.x) / 2, y: L.ink.y + L.ink.h * 0.6 });

  // ---------------------------------------------------------------- your heart
  /* Red ink, and what they have had of it is gone, bite by bite, teeth marks and all: every bite that hurt you is still there to be seen. One heart is so much of its area, so what is left of the shape is what is left of you; how many that are stands on it.
     With few left it beats, and nothing else does */
  const low = () => S.hearts <= max(3, S.heartsMax * 0.2), life = { bites: [], of: 0, mouth: null, shown: null, hurt: 9, gain: 9, beat: 9, asked: 9, bits: [] };      // bites: { x, y, r, n: hearts, p: its outline }, all of them together are what is gone. of: how many hearts the whole one is. mouth: the bite that is being taken just now
  const HEARTED = '0,38 -24,18 -39,-2 -38,-22 -22,-34 -6,-30 0,-18! 7,-31 24,-34 39,-21 39,0 24,19', FROM = [-48, 8, -88, 42, -22, 100, -62, 24, -100, 62, -8, 80].map((a) => a * PI / 180);
  function heartMade() {
    const q = Ink.sample(Ink.pts(HEARTED), true, 2.5), x = [], y = [], inside = (x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
    for (let a = -40; a <= 40; a += 2) for (let b = -36; b <= 40; b += 2) if (inside(a, b)) { x.push(a); y.push(b); }
    const p = new Path2D(), o = new Path2D(), e = new Path2D(), n = q.length, edge = []; q.forEach((c, i) => { const a = q[(i + n - 1) % n], b = q[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l, s = c[0] * nx + (c[1] - 2) * ny < 0 ? -1 : 1, r = 0.8 * noise1(i * 0.5, 4) + 0.5 * noise1(i * 1.7, 6), X = c[0] + nx * s * r, Y = c[1] + ny * s * r, go1 = (P, d) => P[i ? 'lineTo' : 'moveTo'](X + nx * s * d, Y + ny * s * d); go1(p, 0); go1(o, 3.4 + 0.9 * noise1(i * 0.6, 8)); go1(e, 4.6); edge.push([X + nx * s * 2.6, Y + ny * s * 2.6]); }); [p, o, e].forEach((P) => P.closePath());
    return { p, o, e, edge, x: Float32Array.from(x), y: Float32Array.from(y), d: new Float32Array(x.length), wet: Ink.brush('-6,31,1 13,20,4.4 28,4,1.4', { rough: 0.5 }) };
  }
  /* where the next one goes, and how wide the mouth opens for n hearts. They come from the right, and a bit from everywhere */
  function biteOf(list, n, of) {
    const H = art.life, a = FROM[list.length % FROM.length], cx = cos(a), cy = sin(a), want = max(1, round(H.x.length * n / of)), here = (i) => { for (const b of list) { const x = H.x[i] - b.x, y = H.y[i] - b.y; if (x * x + y * y <= b.r * b.r) return false; } return true; };
    let m = 0, best = -1e9, x0 = 0, y0 = 0; for (let i = 0; i < H.x.length; i++) { if (!here(i)) { H.d[i] = 1e9; continue; } H.d[i] = 0; m++; const v = H.x[i] * cx + H.y[i] * cy; if (v > best) { best = v; x0 = H.x[i]; y0 = H.y[i]; } } if (m <= want + 6) return teeth({ x: 0, y: 0, r: 99, n });
    const out = sqrt(want) * 0.9, x = x0 + cx * out, y = y0 + cy * out; for (let i = 0; i < H.d.length; i++) if (!H.d[i]) { const p = H.x[i] - x, q = H.y[i] - y; H.d[i] = p * p + q * q; } return teeth({ x, y, r: sqrt(H.d.slice().sort()[want - 1]) + 1, n });
  }
  /* the edge of a mouthful: every tooth leaves its own hollow */
  function teeth(b) { const n = max(5, round(b.r * 0.72)), p = (b.p = new Path2D()); for (let i = 0; i < n * 6; i++) { const a = i / (n * 6) * TAU + b.x, u = (i % 6) / 6 * 2 - 1, d = b.r - 1.6 + 3.2 * sqrt(max(0, 1 - u * u)); p[i ? 'lineTo' : 'moveTo'](b.x + cos(a) * d, b.y + sin(a) * d); } p.closePath(); return b; }
  /* as many bites as are missing: the ones that are remembered, and for what was lost before anybody looked some of an ordinary size */
  function chewed(left, of) {
    const lost = clamp(of - left, 0, of); if (life.of !== of) { life.bites = []; life.of = of; } const L = life.bites; let sum = L.reduce((n, b) => n + b.n, 0);
    while (sum > lost && L.length) sum -= L.pop().n; for (const most = max(2, round(of * 0.11)); sum < lost;) { const n = min(most, lost - sum); L.push(biteOf(L, n, of)); sum += n; }
  }
  /* what is left of it, with a rim of paper that follows every tooth. Where something is missing the ink is dry */
  function flesh(g, fill, bites, only) {
    const H = art.life; g.save(); if (only) g.clip(only.p); g.save(); g.clip(H.e); g.fillStyle = C.card; g.fill(H.o); g.fillStyle = fill; g.fill(H.p); if (fill === C.red) { H.wet.fill(g, '#9c130e'); }
    g.strokeStyle = C.card; g.lineWidth = 5; g.lineJoin = 'round'; bites.forEach((b) => g.stroke(b.p)); if (only) g.stroke(only.p); g.fillStyle = C.ink; bites.forEach((b) => g.fill(b.p)); g.restore(); g.clip(H.o); g.fillStyle = low() ? '#5a120d' : C.dry; bites.forEach((b) => g.fill(b.p)); { const U = new Path2D(); bites.forEach((b) => U.addPath(b.p)); g.clip(U); const Z = rnd(57); hairs(g, 16, { range: Z.range, x: -54 }, (o) => { const x = (o.x += 7); return [x + 9, -36 + Z.range(0, 6), x - 9 + Z.range(-2, 2), 40 - Z.range(0, 8), Z.range(1.3, 2)]; }, low() ? '#a81f16' : '#7a1a14'); } g.restore();
    if (low() && !only) line1(g, H.edge, 1.9, C.card);      // hardly anything is left of it: then one has to see at least what it was
  }
  function lose(n, left) {
    const of = max(1, S.heartsMax); if (n <= 0) { S.hearts = left; life.gain = 0; chewed(left, of); return; } if (!life.mouth) chewed(min(of, left + n), of);
    S.hearts = left; const M = life.mouth || { was: life.bites.slice(), n: 0 }, b = biteOf(M.was, (M.n += n), of), a = b.r > 90 ? -0.8 : Math.atan2(b.y, b.x); life.bites = M.was.concat(b); life.white = life.hurt > 0.34; life.hurt = 0; if (life.white) spill(true, min(1.6, 0.9 + n * 0.1));
    if (!calm()) { life.bits.push({ was: M.was, b: biteOf(M.was, n, of), a, t: 0 }); for (let i = 0; i < min(8, 3 + n * 2); i++) life.bits.push({ drop: 1.4 + Math.random() * 3.2, a: a - 0.9 + Math.random() * 1.8, v: 70 + Math.random() * 150, t: 0 }); }
  }
  /* they bite, and one hears every heart of it. A big mouthful goes faster, never slower than a blow would last. It is one bite that gets deeper with every heart */
  let bite = 0, eating = null;      // while they are at it: a second mouthful goes on from there, and what gives you hearts back waits until they have finished
  async function bitten(n, left) { const me = ++bite, steps = min(n, 6), pause = clamp(0.5 / max(1, steps), 0.08, 0.16); let gone = 0; chewed(min(S.heartsMax, left + n), max(1, S.heartsMax)); life.mouth = { was: life.bites.slice(), n: 0 }; for (let i = 0; i < steps; i++) { if (me !== bite) return; const m = round(n * (i + 1) / steps) - gone; gone += m; lose(m, left + n - gone); sfx('heart_bite', { more: true, vol: 0.8 + 0.2 * (i === steps - 1), pitch: -1.5 * i }); await wait(i === steps - 1 ? 0.12 : pause); } if (me === bite) life.mouth = null; }
  const lub = (q) => (q < 0 ? 0 : min(1, q / 0.05) * exp(-max(0, q - 0.05) * 9));
  function drawHeart(g, L, dt) {
    const h = life, b = mid(L.heart), still = calm(), of = max(1, S.heartsMax); h.beat += dt; h.hurt += dt; h.gain += dt; h.asked += dt; if (low() && S.hearts > 0 && h.beat > 0.95 && h.asked > 1.6) h.beat = 0;
    let lost = 0; for (const q of h.bites) lost += q.n; if (h.of !== of || lost !== clamp(of - S.hearts, 0, of)) chewed(S.hearts, of);
    const p = still ? 0 : lub(h.beat) + 0.7 * lub(h.beat - 0.22), e = still ? 0 : exp(-h.hurt * 9), z0 = b.w / 71, z = z0 * (1 + 0.14 * p * (low() ? 1 : 0.5) - 0.2 * e * cos(h.hurt * 34) + (still ? 0 : 0.22 * exp(-h.gain * 7) * sin(h.gain * 24))), white = h.white && h.hurt < 0.05 && !still, s = String(max(0, S.hearts));
    g.save(); g.translate(b.x + noise1(now * 40, 3) * e * 6, b.y + 1 + noise1(now * 40, 4) * e * 4); g.scale(z, z);
    /* as long as nothing in it is changing it is a picture, whatever it does as a whole */
    const size = s.length > 2 ? 29 : s.length > 1 ? 37 : 43, body = (g) => { g.fillStyle = C.ink; g.save(); g.translate(1.6, 3); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke(art.life.o); g.fill(art.life.o); g.restore(); g.fillStyle = C.dry; g.fill(art.life.o); flesh(g, white ? C.card : C.red, h.bites); BT.Type.big(g, s, 0, -1, size, white ? C.red : C.card, { align: 'center', still: true, rim: white ? null : [C.ink, 7] }); };
    if (white) body(g); else still1(g, 'heart', [h.bites.map((q) => q.n + ':' + round(q.r * 9)).join(), low(), s, of].join(), 52, z0, body); g.restore();
    h.bits = h.bits.filter((q) => (q.t += dt) < 0.8); h.bits.forEach((q) => {
      const u = q.t; if (q.drop) { g.fillStyle = C.red; g.beginPath(); g.ellipse(b.x + cos(q.a) * (14 + q.v * u), b.y + sin(q.a) * (14 + q.v * u) + 420 * u * u, q.drop * 0.8, q.drop * 1.3 * clamp((0.8 - u) * 4), 0, 0, TAU); g.fill(); return; }
      g.save(); g.translate(b.x + cos(q.a) * (4 + 60 * u), b.y + sin(q.a) * (4 + 60 * u) - 50 * u + 420 * u * u); g.scale(z0, z0); g.rotate(u * 2.2); flesh(g, u < 0.06 ? C.card : '#ff5a48', q.was, q.b); g.restore();
    });
    /* and out of how many. Smaller, at its foot, and it does not beat */
    const m = '/' + S.heartsMax, k = L.tall ? 15 : 14, x = (L.across && L.flip ? min(b.x + b.w * 0.5 + 9, L.W - 5) : b.x + b.w * 0.5 + 9) - wide(m, k, 'Display'), y = b.y + b.w * 0.42; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = C.ink; g.font = `${k}px Display`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.strokeText(m, x, y + k * 0.355); text(g, m, x, y, k, C.card, 'left', 'Display');
  }

  // ---------------------------------------------------------------- what you carry
  /* asleep it is a thing in the dark. A gadget that can be used now lies on paper, with its number of uses. Who does something stands up */
  const things = new Map(), thing = (id) => { let q = things.get(id); if (!q) things.set(id, q = { pop: 9, text: '', tag: null, grew: 9 }); return q; }, slotOf = (id) => S.slots.findIndex((e) => e.ids && e.ids.includes(id)), left = (id) => S.charges[id], usable = (id) => left(id) > 0 && !S.disabled.includes(id);
  const serve = () => things.forEach((q) => { if (q.wait) { q.wait = false; q.pop = 0; q.text = ''; } }), waits = (id) => !!(things.get(id) && things.get(id).wait);
  function wake(id, s) { const j = S.pockets.indexOf(id); if (slotOf(id) < 0 && j < 0) return false; const q = thing(id); if (q.pop > 0.12) q.pop = 0; q.text = s || ''; tags([id]); return true; }
  function tags(ids, quiet) { if (theRun && R().tag) ids.forEach((id) => { let v = null; try { v = R().tag(theRun, id); } catch (e) { /* somebody is rewriting it: no number */ } const q = thing(id), was = q.tag; q.tag = v === null || v === undefined || v === '' || v === 0 ? null : typeof v === 'number' ? brief(v) : String(v).slice(0, 5); if (!quiet && q.tag !== was && was !== null) q.grew = 0; }); }
  function icon(g, id, x, y, z, col = C.bone, look) { if (BT.Icons && BT.IconArt && BT.IconArt[id]) return BT.Icons.draw(g, id, x, y, z, look || {}); const key = id.replace(/^pocket_/, ''), t = (R().TRINKETS || {})[key] || (R().CONTRABAND || {})[key]; text(g, (t ? t.name : key)[0].toUpperCase(), x, y, z * 0.62, col, 'center'); }
  function drawCase(g, L, dt) {
    things.forEach((q) => { q.pop += dt; q.grew += dt; }); const aim = Hud.armed, busy = (id) => { const q = things.get(id); return id === aim || (q && (q.pop < 0.5 || q.grew < 0.4)); }, touched = (id) => pressed('knack', id) || pressed('pocket', id);
    const ring = (c, w, h, sd, col) => { const Z = rnd(sd), r = 5, side = (x0, y0, x1, y1) => { const l = hypot(x1 - x0, y1 - y0), n = max(2, round(l / 7.6)); for (let j = 0; j < n; j++) { const a = (j + 0.2) / n, d = (j + 0.78) / n, k = Z.range(-0.7, 0.7); hairs(c, 1, Z, () => [lerp(x0, x1, a) + k, lerp(y0, y1, a) - k, lerp(x0, x1, d) - k, lerp(y0, y1, d) + k, Z.range(0.85, 1.15)], col); } }; side(r, 0, w - r, 0); side(w, r, w, h - r); side(w - r, h, r, h); side(0, h - r, 0, r); };
    const PEN = { bone: true }, slot = (q, b, e, up, i) => {
      const ids = e.ids && !waits(e.ids[0]) ? e.ids : NONE, m = mid(b), can = ids.some(usable), out = ids.length && ids.every((id) => S.disabled.includes(id)), t = up ? min(...ids.map((id) => (id === aim ? 0.2 : thing(id).pop))) : 9, hop = up && !calm() ? 9 * exp(-t * 7) * abs(cos(t * 13)) + (ids.includes(aim) ? 4 + 1.5 * sin(now * 9) : 0) : 0, hot = up || ids.some(touched), k = up && !calm() ? 1.08 + 0.3 * exp(-t * 12) : ids.some(touched) ? 1.1 : 1;
      if (!ids.length) { stamp(q, 'hole' + i % 3, { x: b.x + 1.5, y: b.y + 1.5, w: b.w - 3, h: b.h - 3 }, 4, (c, w, h) => { area(c, rag(crook(w, h, 50 + i % 3), 50 + i % 3, 1), '#0b0807'); ring(c, w, h, 53 + i % 3, '#8d8170'); }); if (e.gum) at(q, m.x, m.y - 2, b.w / 40, () => { q.rotate(-0.1); art.gum.fill(q, '#e8909f'); art.gumLit.fill(q, C.card); art.gumDark.fill(q, '#a8465a'); }); return; }
      q.save(); q.translate(m.x, m.y - hop); q.scale(k, k); q.translate(-m.x, -m.y); const paper = hot || can; if (paper) stamp(q, 'scrap' + i % 3 + !!hot, b, 9, (c, w, h) => torn(c, w, h, 90 + i % 3, C.paper, { amp: 1.3, halo: hot ? C.yellow : null }));
      const z = min(b.h, b.w * 1.06) * (paper ? 0.96 : 1), look = paper ? null : PEN; q.globalAlpha = out && !hot ? 0.45 : 1; if (e.taped) { icon(q, ids[0], m.x - z * 0.17, m.y - z * 0.15, z * 0.8, C.bone, look); icon(q, ids[1], m.x + z * 0.17, m.y + z * 0.17, z * 0.8, C.bone, look); } else if (e.box && BT.Icons) BT.Icons.boxed(q, ids[0], m.x, m.y, z, look || {}); else icon(q, ids[0], m.x, m.y, z, paper ? C.ink : C.bone, look); q.globalAlpha = 1;
      if (e.taped) { const syn = BT.Type.KEYS[R().bondOf ? R().bondOf(ids[0], ids[1]) : '']; area(q, rag([[m.x - z * 0.5, m.y + z * 0.16], [m.x + z * 0.4, m.y - z * 0.34], [m.x + z * 0.5, m.y - z * 0.16], [m.x - z * 0.4, m.y + z * 0.34]], 8, 0.7), syn ? syn.tape : '#e0d2ae'); if (syn && BT.Paper.spark) BT.Paper.spark(q, b.x + b.w - 3, b.y + 4, 7.5); }
      if (out) at(q, m.x, m.y, b.w / 46, () => art.strike.fill(q, C.red));
      /* how often it can still be used, or how far it has got: a number beside it, with the black of the desk round it */
      const uses = ids.filter((id) => left(id) !== undefined).reduce((a, id) => a + left(id), 0), g1 = ids.map((id) => things.get(id)).find((o) => o && o.tag !== null), badge = (s, x, y, col) => { const z = 13.5; q.font = `${z}px Display`; q.textAlign = 'right'; q.textBaseline = 'alphabetic'; q.lineJoin = 'round'; q.lineWidth = 5; q.strokeStyle = C.ink; q.strokeText(s, x, y + z * 0.355); q.fillStyle = col; q.fillText(s, x, y + z * 0.355); };
      if (can && uses > 0) badge(String(uses), b.x + b.w + 3, b.y + b.h - 4, C.card); else if (g1) { const r = calm() ? 1 : 1 + 0.6 * exp(-g1.grew * 8); q.translate(b.x + b.w, b.y + b.h - 5); q.scale(r, r); q.translate(-b.x - b.w, -b.y - b.h + 5); badge(g1.tag, b.x + b.w + 1, b.y + b.h - 5, g1.grew < 0.4 ? C.yellow : C.bone); } q.restore();
    };
    /* off an old pair of jeans. Something in it looks out */
    const pocket = (q, b, id, up) => { const m = mid(b), full = !!id; q.save(); if (up && !calm()) q.translate(0, -5); if (id) icon(q, 'pocket_' + id, m.x, m.y - b.h * 0.15, b.w * 1.14, C.bone, up ? null : PEN); const y = b.y + b.h * (id ? 0.46 : 0.3), h = b.y + b.h - y;
      stamp(q, 'jeans' + full + up, { x: b.x, y, w: b.w, h }, 4, (c, w, h) => { const P = rag([[0, 0.5], [w / 2, 1.4], [w, 0], [w - 0.6, h * 0.58], [w * 0.8, h * 0.84], [w / 2, h], [w * 0.2, h * 0.84], [0.6, h * 0.58]], 81, 0.7); line1(c, P, 2.6, C.ink); area(c, P, full ? '#2a3a9c' : '#1c2660'); c.save(); trace(c, P); c.clip(); streaks(c, 0, 5, w, h - 5, rnd(83), full ? '#1b2777' : '#141b47', 3); area(c, [[-2, -2], [w + 2, -2], [w + 2, 4.6], [w / 2, 5.6], [-2, 4.8]], up ? C.yellow : full ? '#4356bd' : '#27336f'); c.restore();
        const Q = [[2.6, 7], [2.8, h * 0.55], [w * 0.24, h * 0.78], [w / 2, h - 3.4], [w * 0.76, h * 0.78], [w - 2.8, h * 0.55], [w - 2.6, 7]]; for (let i = 0; i < Q.length - 1; i++) { const [a, d] = [Q[i], Q[i + 1]], l = hypot(d[0] - a[0], d[1] - a[1]), n = max(1, round(l / 4.6)); for (let j = 0; j < n; j++) hairs(c, 1, null, () => [lerp(a[0], d[0], (j + 0.15) / n), lerp(a[1], d[1], (j + 0.15) / n), lerp(a[0], d[0], (j + 0.75) / n), lerp(a[1], d[1], (j + 0.75) / n), 0.62], full ? C.card : '#8d8fb0'); } }); q.restore(); };
    const lively = S.slots.map((e) => (e.ids || NONE).some(busy)); const key = [L.flip, S.slots.map((e, i) => (lively[i] ? '*' : (e.box ? '#' : '') + (e.ids || [e.gum ? 'gum' : '']).map((id) => id + (waits(id) ? '?' : '') + (usable(id) ? left(id) : '-') + S.disabled.includes(id) + (things.get(id) ? things.get(id).tag : '') + touched(id)).join('+'))), S.pockets.map((id) => (id || '') + (id && (id === aim || touched(id))))].join('~');
    const y0 = L.across ? min(L.c, ...L.pocket.map((b) => b.y)) - 8 : L.c - 8;
    keep(g, 'case', key, y0, L.H - y0, (q) => { S.slots.forEach((e, i) => { if (!lively[i]) slot(q, L.at[i], e, false, i); }); S.pockets.forEach((id, i) => pocket(q, L.pocket[i], id, id && (id === aim || touched(id)))); });
    return () => { S.slots.forEach((e, i) => { if (lively[i]) slot(g, L.at[i], e, true, i); }); S.slots.forEach((e, i) => (e.ids || NONE).forEach((id) => { const q = things.get(id); if (!q || !q.text || q.pop > 0.8 || C0) return; const z = 16, w = wide(q.text, z, 'Display') / 2 + 8, b = mid(L.at[i]), k = calm() ? 1 : lerp(min(1.6, L.W * 0.46 / w), 1, clamp(q.pop / 0.08)); at(g, L.across ? clamp(b.x, L.talk[0] + w * k, L.talk[1] - w * k) : clamp(b.x, w * k + (L.flip ? 6 : L.heart.x + L.heart.w + 6), (L.flip ? L.heart.x - 4 : L.W - 6) - w * k), L.c - 13, k, () => { stamp(g, 'shout', { x: -w, y: -12, w: 2 * w, h: 24 }, 5, (c, w1, h) => torn(c, w1, h, 43, C.yellow, { core: C.card, lip: 1.8, grain: C.ochre }), { w: max(24, round(w / 8) * 16), h: 24 }); big(g, q.text, 0, 0, z, C.ink, 'center', null); }); })); };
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
    if (spilt.of !== run.duel) { spilt.of = run.duel; spilt.L = []; spilt.n++; }
    if (!art) build(); const D = run.duel, Q = R(), F = D && D.foe; soft = !!(soft && theRun === run && F && S.name === F.name.toUpperCase() && S.hpMax === F.hpMax); theRun = run; C0 = null; owed = 0; S.tent = null; bite++; eating = null; tail = S.flying = false; S.hearts = run.hearts; S.heartsMax = run.heartsMax; S.candy = run.toy ? null : run.candy; carry(run);
    if (!soft) { known.clear(); chips = []; shards = []; crash = null; life.bits = []; life.bites = []; life.mouth = null; chewed(S.hearts, max(1, S.heartsMax)); bar.bits = []; bar.flash = null; } if (!D) { S.name = ''; S.worth = null; return; }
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
      /* three folds of bone paper, a way with the pen, and where you are: an X out of your own hand. As heavy as the three strokes beside it */
      g.rotate(-0.06); const X = [-14, -5, 4.4, 14], A = [-8.4, -11.6, -7.6, -10.8], B = [11, 8, 12, 9]; for (let i = 0; i < 3; i++) { const P = rag([[X[i], A[i]], [X[i + 1], A[i + 1]], [X[i + 1], B[i + 1]], [X[i], B[i]]], 300 + i, 0.55, 3); line1(g, P, 2.2, C.ink); area(g, P, i % 2 ? C.shade : C.bone); }
      hairs(g, 4, { i: 0 }, (o) => [[-11.4, 7.4, -8.4, 3], [-7, 1, -2.6, -1.4], [-0.4, 0.4, 2.6, 3.4], [5, 3.6, 8, 1.6]][o.i++], C.ink); if (BT.Board) BT.Board.glyph(g, 'x', 8.8, -4, 9.5, { v: 3 });
    });
  }

  const Hud = {
    desk: around, scrap, slip: slip1, paintMap, sync, play, count, draw, press, drag, release, spot, zones, under, say, get bubble() { const L = said && said.w ? place() : null; return L && [said.x * L.z, said.y * L.z, said.w * L.z, said.h * L.z]; }, band, tell, wrong, dream, land, paintCandy, weigh() { if (theRun && theRun.duel && !theRun.duel.over) weigh(); }, get resting() { return hold && hold.mode === 'tap' ? hold.z.kind : null; },
    nudge() { go.size.kick(4); slip.size.kick(4); }, thump() { life.beat = 0; life.asked = 0; }, cancel() { hold = null; }, hush() { if (said) said.t = max(said.t, said.dur); }, used: (run, id) => !!(run && run.duel && run.duel.charges[id] === 0),
    /* what is under the lid of the Mystery Meat is not on the shelf before it has been served (src/gfx/feats.js) */
    promise(events) { if (!calm()) events.forEach((e) => { if (e.t === 'feat' && e.served) e.served.forEach((id) => { thing(id).wait = true; }); }); }, serve,
    /* forget the last fight before somebody else sits down */
    clear() { Object.assign(S, { name: '', worth: null, risk: null, omen: null, ask: false, tent: null, mine: false, hand: NONE }); C0 = crash = null; owed = 0; tail = false; chips = []; shards = []; life.bits = []; bar.bits = []; bar.flash = null; if (said) say(null); if (banner) { if (banner.ok) banner.ok(); banner = null; } timers.forEach((w) => w.ok()); timers = []; for (const k in kept) { Ink.drop(kept[k].cv); delete kept[k]; } shelf.sweep(); soon.key = ''; },
    get late() { return late > 0; }, get ask() { return S.ask; }, set ask(v) { if (!!v === S.ask) return; S.ask = !!v; if (v) { S.mine = true; if (theRun && theRun.duel) S.risk = R().risk(theRun); } }, get busy() { return timers.length > 0 || chips.length > 0 || !!crash; }, get state() { return S; }, armed: null, speed: 1, lefty: false, sound: true, focus: null,
  };
  BT.Hud = Hud;
})(window.BT = window.BT || {});

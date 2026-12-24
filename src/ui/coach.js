/* BLEEDTHROUGH: whoever explains something. Two people do: a teacher long ago, and somebody behind you who passes notes.

   UI.kinder(table) -> Promise     Kindergarten. Six small pages, one idea each, played with the real rules on the real page against Timmy, who is five. It says
                                   what to do in crayon on the sheet that lies over the strip, a wooden pointer shows how, and whatever somebody does
                                   instead is answered kindly: the page is dealt once more, and the third time it plays itself. table: see kinder() in src/game.js
   BT.Tutor.CLASS, .toy(i), .judge(i, events, run)     the six pages, one of them dealt, and what somebody made of it. Runs in bun and node after src/rules

   UI.tutor.point(id, text, cells) a note, any time later, with a ring round what it is about. Goes away with the next move, or after a while.
                                  Which one and when is decided in src/game.js (lessons): one page teaches one thing
   UI.tutor.point(id, text, zone, side)   the same about something that is no square: zone {x, y, w, h} on the glass, side 'page' the note lies above it, 'head' below it
   UI.tutor.hush()                a move has been made: put the note away while it plays out
   UI.tutor.after(events, run)    after every action has been presented
   UI.tutor.stop()                page over
   UI.tutor.allows(r, c) -> bool  Kindergarten wants an X on one square only, or none
   UI.tutor.held()                they stayed on a square and saw the sum: nobody has to tell them that they can
   UI.tutor.hand(g, x, y, t)      the teacher's wooden hand taps there: "tap", without a word. t: for how long
   UI.tutor.strikes               STRIKE and HOLD are there although somebody is explaining, and they work
   BT.Tutor.shiny(run)            -> {r, c} | null   a full square that some X can score through right now
   BT.Tutor.four(run)             -> {r, c} | null   the square to play first, if three in a row is there for the taking and four could be
   BT.Tutor.scores(run)           -> bool   some square finishes a line

   UI.coach({id, text, cells, cellOf, zone, side}) draws one note and an arrow. UI.coach(null) puts it away.               */
/* ---------------------------------------------------------------- what to say. No screen needed for this half */
(function (BT) {
  'use strict';
  const R = BT.Rules;
  const same = (a, b) => a.r === b.r && a.c === b.c;
  /* every line they are about to finish and every O they are about to write, as the rules see it. Before R.threats there was only the plan */
  function coming(run, at) {
    if (R.threats) return R.threats(run, at); const D = run.duel, P = D.plan.places.filter((p) => !p.fake && !(at && same(p, at))), O = (r, c) => D.cells.some((q) => q.r === r && q.c === c && q.m === 'O') || P.some((q) => q.r === r && q.c === c), lines = [];
    for (const p of P) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const ln = [{ r: p.r, c: p.c }]; for (const d of [-1, 1]) for (let k = 1; O(p.r + a * d * k, p.c + b * d * k); k++) ln.push({ r: p.r + a * d * k, c: p.c + b * d * k }); if (ln.length >= 3) lines.push(ln); }
    return { marks: P.map((p, i) => ({ r: p.r, c: p.c, i, kind: 'write' })), lines };
  }
  /* ---------- Kindergarten ----------
     rows: X O .   stain: how often each square has been hit   plan: where he will write   put: the one square that takes an X, else nothing does
     way: what the pointer shows, square by square. Off the page is allowed. asked: the X is down already, strike or hold. next: where he pencils after that */
  const CLASS = [
    { id: 'line', hp: 70, rows: ['O..', 'XXX', '.O.'], plan: [0, 2], way: [[1, -0.3], [1, 2.3]] },
    { id: 'sum', hp: 260, rows: ['.O..', 'XXXX', '..O.', 'O...'], plan: [3, 2], way: [[1, -0.3], [1, 3.3]] },
    { id: 'hold', hp: 900, rows: ['.O..', '...X', 'XXXX', 'O...'], plan: [1, 1], asked: true, next: [3, 1], put: [0, 3], way: [[2, -0.3], [2, 3.3]] },      // a full row: no pen can make that one any longer, so here waiting is worth it
    { id: 'turn', hp: 800, rows: ['O...', 'XXX.', '.O.X', '...X'], plan: [3, 0], way: [[1, -0.3], [1, 3], [3.3, 3]] },
    { id: 'shiny', hp: 4600, rows: ['O..O', '.O..', 'XXX.', '..O.'], stain: [2, 2], plan: [0, 1], way: [[2, -0.3], [2, 3.3]] },
    { id: 'pencil', hp: 260, rows: ['OO.', '..X', 'X..'], plan: [0, 2], put: [0, 2] },
  ];
  function toy(i) {
    const q = CLASS[i] || { hp: 260, rows: ['...', '...', '...'] }, run = R.newRun({ seed: 5, kit: 'backpack' }), n = run.map.rows[0][0], B = R.Board;
    run.trinkets = []; run.desk = []; run.box = null; run.tv++; run.first = false; run.mem.pencils = 1; run.stats.pages = 3; run.stats.bestHit = 60; run.hearts = run.heartsMax = 5; Object.assign(n, { foe: 'timmy', kind: 'class' }); R.walk(run, n.id); R.startPage(run); run.opening = undefined;
    const D = run.duel; D.size = { rows: q.rows.length, cols: q.rows[0].length }; D.cells = B.makeCells(D.size.rows, D.size.cols);
    q.rows.forEach((row, r) => [...row].forEach((ch, c) => { const cell = B.at(D, r, c); if (q.stain && r === q.stain[0]) cell.stain = q.stain[1]; if (ch !== '.') B.setMark(cell, ch, { id: D.nextId++, seq: ++D.seq }); }));
    D.turn = 2; D.bell = 99; Object.assign(D.foe, { hp: q.hp, hpMax: q.hp, wit: 0, os: 1, bite: 3, atk: 3 }); D.plan = { places: q.plan ? [{ r: q.plan[0], c: q.plan[1], kind: null }] : [], special: null, twist: null }; D.eraser = null; D.loadKey = ''; D.loadN = 0; R.step(run).tell(); D.eraser = null; if (q.asked) D.placesLeft = 0; return run;      // nobody has an eraser before the third page has said so
  }
  /* what they made of it. 'good' · 'on' the page goes on · 'held' and it does as well · 'early' 'left' 'bitten' 'rubbed' 'missed' 'gone': something else happened, and something else is said */
  function judge(i, ev, run) {
    const id = CLASS[i].id, lift = ev.find((e) => e.t === 'lift'), has = (t) => ev.some((e) => e.t === t), L = R.loaded(run);
    if (id === 'pencil') return has('foeLine') || has('hit') ? 'bitten' : 'good';
    if (lift) return id === 'hold' && run.klass !== 'four' ? 'early' : id === 'turn' && lift.n < 2 ? 'left' : 'good';
    if (id === 'hold' && !run.klass && has('hold')) { run.klass = 'held'; return L.n ? 'held' : 'gone'; }
    if (id === 'hold' && ev.some((e) => e.t === 'mark' && e.src === 'tap')) run.klass = 'four';
    const rub = ev.find((e) => e.t === 'rub'); return !L.n ? 'gone' : rub ? (rub.hit === 'X' ? 'rubbed' : 'missed') : 'on';
  }
  const looks = (run) => R.moves(run).map((q) => ({ q, p: R.preview(run, q.r, q.c) })).filter((o) => o.p && o.p.lines.length);
  /* the whole idea of the game, at the first moment it can be used: score through this one and it gives an X back. Rather one whose shine can be seen than one
     with an X on it */
  function shiny(run) {
    const bare = (b) => !run.duel.cells.some((c) => c.m && same(c, b)), at = looks(run).filter((o) => (o.p.bleeds || []).length).map((o) => ({ b: o.p.bleeds.find(bare), any: o.p.bleeds[0], d: o.p.damage })).sort((a, b) => !!b.b - !!a.b || b.d - a.d)[0]; if (!at) return null;
    const c = at.b || at.any; return { r: c.r, c: c.c };
  }
  /* X X _ _ : three is one tap away, and so is the square that turns it into four. Not when that is where they are going, and not when something of theirs has to be stopped first.
     Where everything falls R.canPlace says yes to the whole column: only the square an X comes to rest on is one to point at */
  function four(run) {
    const D = run.duel, T = coming(run), lands = (q) => R.canPlace(run, q.r, q.c) && (!D.gravity || same(R.Board.landing(D, q.c, 'X'), q)); if (T.lines.length) return null; const taken = (q) => T.marks.some((m) => same(m, q) || (m.from && same(m.from, q))) || D.plan.places.some((p) => same(p, q)), X = (q) => D.cells.some((c) => c.m === 'X' && same(c, q));
    for (const { q, p } of looks(run)) for (const ln of p.lines) { if (ln.length !== 3 || !ln.some((c) => same(c, q))) continue; const [a, , b] = ln, dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c);
      for (const far of [{ r: b.r + dr, c: b.c + dc }, { r: a.r - dr, c: a.c - dc }]) if (lands(far) && !X(far) && !taken(far) && !taken(q) && !R.preview(run, far.r, far.c).lines.length && !coming(run, far).trap && !coming(run, far).lines.length) return far; }
    return null;
  }
  const scores = (run) => R.moves(run).some((q) => { const p = R.preview(run, q.r, q.c); return !!p && p.lines.length > 0; });
  BT.Tutor = { coming, same, shiny, four, scores, CLASS, toy, judge };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* ---------------------------------------------------------------- saying it */
if (typeof document !== 'undefined') (function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, { h } = UI, { sfx, calm } = UI.fx, { brush, merge, noise1, TAU } = BT.Ink;
  const R = BT.Rules;
  const TEXT = { 4: 'Dark blue is soaked. Hit it again and an X comes back by itself.' };
  let now = null;

  function wipe() { if (!now) return; const old = now; now = null; clearInterval(old.beat); old.box.classList.add('leaving'); setTimeout(() => old.box.remove(), 200); }

  UI.coach = (step) => {
    const root = UI.mount(); wipe(); if (!step) return null;
    const v = BT.Stage.view, text = step.text || TEXT[step.id] || '', cellOf = step.cellOf || ((r, c) => BT.Board.cell(r, c));
    const zone = step.zone, at = zone ? [{ x: zone.x + zone.w / 2, y: zone.y + zone.h / 2, r: zone.w / 2 + 7, ry: zone.h / 2 + 7 }] : (step.cells || []).filter(Boolean).slice(0, 4).map((q) => { const c = cellOf(q.r, q.c), s = BT.Stage.pageToScreen(c.x, c.y); return { x: s.x, y: s.y, r: c.size * v.p * 0.5 }; });
    const cv = h('canvas.over', { 'aria-hidden': 'true' }), note = h('div.note', h('p', text)), box = h('div.coach', cv, note);
    K.paper(note, { seed: 'note' + step.id, lines: 0, w: [1.4, 6], jitter: 3 }); root.append(box);
    note.style.top = v.stripY + 5 + 'px'; let tail = null;
    /* about a button: the note lies right beside it, on the page or under the head, and points at it */
    if (zone) { const c = at[0], head = step.side === 'head'; const h1 = note.offsetHeight, y = head ? zone.y + zone.h + 16 : zone.y - h1 - 17; note.style.top = y + 'px'; tail = head ? [c.x, y + 5, zone.y + zone.h + 3] : [c.x, y + h1 - 5, zone.y - 3]; }
    const D = K.dpr(), g = cv.getContext('2d'); cv.width = v.W * D; cv.height = v.H * D; g.scale(D, D);
    const rings = [], arrows = [];
    at.forEach((c, k) => {
      const p = []; for (let i = 0; i <= 11; i++) { const a = i / 10 * TAU - 0.8, r = 0.94 + 0.05 * noise1(i * 1.3, k); p.push(`${(c.x + Math.cos(a) * r * c.r).toFixed(1)},${(c.y + Math.sin(a) * r * (c.ry || c.r)).toFixed(1)},${(2.4 + 2.2 * Math.abs(Math.sin(a * 1.5))).toFixed(1)}`); }
      rings.push(brush(p.join(' '), { rough: 1.1, seed: 47000 + k, dry: 0.08 }));
    });
    if (at[0] && !zone) {                              // a short hooked arrow from the note's side. It never starts on somebody else's mark if it can help it
      const c = at[0], side = c.x < v.cx ? 1 : -1, len = Math.min(66, v.stripY - 2 - (c.y + c.r)), x1 = c.x + side * c.r * 0.62, y1 = c.y + c.r * 0.8, x0 = x1 + side * Math.min(46, len * 0.7), y0 = y1 + len, bx = x1 + side * len * 0.42, by = y1 + len * 0.42, a = Math.atan2(y1 - by, x1 - bx);
      if (len > 14) arrows.push(merge(brush(`${x0},${y0},3 ${bx},${by},7 ${x1},${y1},4`, { rough: 1, seed: 47100 }), brush(`${x1 - Math.cos(a - 0.6) * 20},${y1 - Math.sin(a - 0.6) * 20},2 ${x1},${y1},6 ${x1 - Math.cos(a + 0.6) * 20},${y1 - Math.sin(a + 0.6) * 20},2`, { rough: 0.8, seed: 47101 })));
    }
    const t0 = performance.now(), paint = () => {
      const u = calm() ? 1 : Math.min(1, (performance.now() - t0) / 260); g.clearRect(0, 0, v.W, v.H); g.save();
      if (u < 1) { const y = v.stripY * (1 - u); g.beginPath(); g.rect(0, y, v.W, v.H - y); g.clip(); }
      arrows.concat(rings).forEach((s) => { g.save(); g.translate(1.5, 2); s.fill(g, C.ink); g.restore(); s.fill(g, C.hot); }); g.restore();
      if (tail) { const [x, y0, y1] = tail; g.beginPath(); g.moveTo(x - 15, y0); g.lineTo(x + 1, y1); g.lineTo(x + 12, y0); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke(); g.fillStyle = C.paper; g.fill(); }
    };
    paint(); now = { box, note, beat: setInterval(paint, calm() ? 100000 : 70), step }; UI.live(text); sfx('pencil_in');
    return note;
  };
  UI.coach.TEXT = TEXT;

  // ---------------------------------------------------------------- notes, later in the day
  let timer = 0, lesson = null;                                // lesson: Kindergarten, while it lasts
  UI.tutor = {
    hush(what) { clearTimeout(timer); UI.coach(null); if (lesson) lesson.moved(what); },
    after(events, run) { if (lesson) lesson.after(events, run); },
    point(id, text, what, side) { clearTimeout(timer); UI.coach(side ? { id, text, zone: what, side } : { id, text, cells: what }); timer = setTimeout(() => UI.coach(null), 9000); },
    held() { if (lesson) lesson.looked(); const tips = UI.meta.get().tips || []; if (!tips.includes('hold')) UI.meta.set({ tips: tips.concat('hold') }); },
    stop() { clearTimeout(timer); UI.coach(null); },
    allows(r, c) { return !lesson || lesson.allows(r, c); },
    steer(ev) { if (lesson) lesson.steer(ev); },                // Kindergarten knows what he does next before he does
    get only() { return !!lesson && lesson.only(); },             // there is nothing to do but slash
    get active() { return !!lesson || !!now; },                // while it is quiet everybody else may talk
    get strikes() { return lesson ? !!lesson.buttons : !!now && !!now.step.zone; },     // Kindergarten has moved its paper aside, or the note lies beside the strip and not on it: the two real buttons are there, and they work
    /* "tap", without a word: the teacher's wooden hand taps at x, y on the glass. t: how long it has been there */
    hand(g, x, y, t) { const u = calm() ? 0 : Math.max(0, Math.sin(t * 5 - 0.6)), e = calm() ? 1 : outBack(clamp(t / 0.2)); if (t > 0) pointer(g, x + 7 + 11 * u + (1 - e) * 90, y + 8 + 14 * u + (1 - e) * 120, 0.74); },
  };
  /* a finger on the page wants to see the sum, and the sum lies where the note does */
  const peek = (on) => { if (now) now.box.classList.toggle('peek', on); }; document.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'CANVAS') peek(true); }, true); ['pointerup', 'pointercancel'].forEach((k) => document.addEventListener(k, () => peek(false), true));
  /* a finger on the note itself has read it. The note goes, and what lies under it has not been touched */
  document.addEventListener('pointerdown', (e) => { if (!now || lesson) return; const b = now.note.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) return; e.stopPropagation(); e.preventDefault(); sfx('paper_slide'); UI.coach(null); }, true);

  // ================================================================ Kindergarten
  const Stage = BT.Stage, Ink = BT.Ink, { clamp, lerp, smooth, outBack, rnd } = Ink, KC = { ink: '#1b1512', blue: '#1729b4', red: '#e0351c', sun: '#ffd400', sheet: '#fff7e3', wood: '#e8a33a' };
  const Words = () => (R.WORDS || {}).kindergarten || {};
  /* writing in crayon: the letters, and then the grain of the paper that the wax did not reach. Kept for as long as the lesson lasts */
  const waxed = new Map();
  function wax(text, size, col) {
    const d = Stage.view.dpr, key = [text, size, col, d].join('|'); let w = waxed.get(key); if (w) return w;
    const cv = Ink.canvas(8, 8), m = cv.getContext('2d'), font = `${size}px Hand, sans-serif`; m.font = font; const W = Math.ceil(m.measureText(text).width) + 10, H = Math.ceil(size * 1.4); cv.width = W * d; cv.height = H * d;
    const g = cv.getContext('2d'), Q = rnd(text.length * 31 + Math.round(size)); g.scale(d, d); g.font = font; g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = col; g.lineWidth = size * 0.055; g.lineJoin = 'round'; g.fillText(text, 5, H / 2); g.strokeText(text, 5, H / 2);
    g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = Math.max(0.7, size * 0.022); g.beginPath(); for (let i = W * H / 34; i > 0; i--) { const x = Q() * W, y = Q() * H, l = 0.6 + Q() * size * 0.07; g.moveTo(x, y); g.lineTo(x + l, y - l * 0.7); } g.stroke();
    w = { cv, W, H, w: W - 10 }; waxed.set(key, w); return w;
  }
  /* x: the middle (al 0.5), the left (0) or the right (1) of it. room: no wider than that. u: how much of it has been written */
  function write(g, text, x, y, size, col, o = {}) {
    if (!text) return 0; let w = wax(text, size, col); if (o.room && w.w > o.room) { size = Math.floor(size * o.room / w.w); w = wax(text, size, col); }
    const al = o.al === undefined ? 0.5 : o.al, u = o.u === undefined || calm() ? 1 : clamp(o.u), k = o.k || 1; if (u <= 0) return w.w;
    g.save(); g.translate(x, y); g.rotate(o.a || 0); g.scale(k, k); const d = w.cv.width / w.W; g.drawImage(w.cv, 0, 0, w.W * d * u, w.cv.height, -w.w * al - 5, -w.H / 2, w.W * u, w.H); g.restore(); return w.w;
  }
  const lines = (text, size, room) => { if (wax(text, size, KC.ink).w <= room) return [text]; const m = /^(.+?[.?!]) (.+)$/.exec(text); if (m && wax(m[1], size, KC.ink).w <= room && wax(m[2], size, KC.ink).w <= room) return [m[1], m[2]]; const q = text.split(' '); let best = null; for (let i = 1; i < q.length; i++) { const a = q.slice(0, i).join(' '), b = q.slice(i).join(' '), w = Math.max(a.length, b.length); if (!best || w < best.w) best = { w, l: [a, b] }; } return best ? best.l : [text]; };

  /* the wooden pointer every teacher has: a stick with a little hand on it. It is nobody's hand. 0,0 is the tip */
  let stick = null;
  function pointer(g, x, y, k = 1) {
    if (!stick) { const f = (s, o) => Ink.blot(s, Object.assign({ rough: 0.6 }, o)); stick = { rod: brush('26,50,9 74,128,10 150,250,12', { rough: 0.7, seed: 61 }), rodIn: brush('27,52,4.5 74,128,5.5 149,249,7', { rough: 0.3, seed: 61 }), hand: f('-3,-4 5,-5 17,14! 27,12 38,20 45,36 40,52 24,57 13,48 9,30! 6,24'), fold: brush('17,15,1 21,24,3 24,30,1', { seed: 62 }), fold2: brush('27,14,1 31,22,3 33,28,1', { seed: 63 }), cuff: f('18,58! 42,46! 47,56! 24,69!') }; }
    g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; stick.rod.fill(g, KC.ink); stick.rodIn.fill(g, KC.wood);
    outline(g, stick.hand, KC.sheet, 6); stick.fold.fill(g, KC.ink); stick.fold2.fill(g, KC.ink); outline(g, stick.cuff, KC.red, 5); g.restore();
  }
  function outline(g, s, col, w) { g.lineWidth = w; g.strokeStyle = KC.ink; g.lineJoin = 'round'; g.stroke(s.p[Ink.boil % s.p.length]); s.fill(g, col); }
  function heart(g, x, y, r, col) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.3, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.7, y - r * 0.1, x, y + r); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = KC.ink; g.stroke(); g.fillStyle = col; g.fill(); }

  UI.kinder = (T) => {
    const W = Words(), P = W.pages || {}, CLASS = BT.Tutor.CLASS, GONE = {};
    let run = null, page = 0, over = false, heard = null, busy = false, tries = 0, ring = null, stay = false, way = null, since = 0, hop = null, lost = 0, sheet = null, bites = 0, crumbs = [], still = 0, frameT = 0, boo = 9, title = null, stuck = 0;
    const card = { text: '', t: 9, sum: null, two: null, hearts: 0, low: false, y: 0 };      // low: it has been pulled down, and the real buttons look out over it
    const button = () => (card.low && !busy ? BT.Hud.zones().find((z) => z.key === 'hold') : null);
    const sq = (r, c) => { const n = CLASS[page] ? CLASS[page].rows.length : 3, a = BT.Board.cell(0, 0), b = BT.Board.cell(n - 1, n - 1), k = (b.x - a.x) / (n - 1), s = Stage.pageToScreen(a.x + c * k, a.y + r * k); return { x: s.x, y: s.y, z: k * Stage.view.p }; };

    /* ---------- what is on the sheet over the strip ---------- */
    const say = (text, o = {}) => { if (card.text !== text) { card.text = text; card.t = 0; UI.live(text); T.sfx('pencil_in'); } if (!o.keep) card.sum = card.two = null; };
    const slam = (what) => { T.sfx('tap', what); };
    function drawCard(g, dt) {
      const v = Stage.view, room = v.W - 28, to = card.low ? 64 : 0; card.t += dt; card.y = calm() || Math.abs(to - card.y) < 0.5 ? to : card.y + (to - card.y) * (1 - Math.exp(-dt * 13)); const y0 = v.stripY - 4 + card.y;
      g.fillStyle = KC.ink; g.fillRect(0, y0 - 5, v.W, v.H - y0 + 5); g.fillStyle = KC.sheet; g.beginPath(); g.moveTo(0, v.H); g.lineTo(0, y0 + 2); for (let i = 0; i <= 18; i++) g.lineTo(i / 18 * v.W, y0 + 1.5 + 2.4 * noise1(i * 1.7, 5)); g.lineTo(v.W, v.H); g.closePath(); g.fill();
      const full = card.sum || card.two || card.hearts, one = !!full || card.low, size = card.low ? 24 : one ? 26 : 32, L = one ? [card.text] : lines(card.text, size, room), wob = boo < 0.3 && !calm() ? Math.sin(boo * 60) * 6 * (1 - boo / 0.3) : 0; boo += dt;
      L.forEach((s, i) => write(g, s, 14 + wob, y0 + (one ? 23 : L.length > 1 ? 37 + i * 41 : 56), size, KC.ink, { al: 0, room, u: card.t / 0.28 - i * 0.7 }));
      if (card.sum) drawSum(g, card.sum, y0, v, dt); if (card.two) drawTwo(g, card.two, y0, v, dt);
      if (card.hearts) for (let i = 0; i < 5; i++) { const gone = i >= 5 - lost, shy = i >= 5 - card.hearts && !gone, q = shy && !calm() ? noise1(frameT * 14, i) * 2.5 : 0; heart(g, 38 + i * 52 + q, y0 + 77, 18, gone ? KC.sheet : KC.red); }
    }
    const pop = (t) => (calm() ? 1 : t < 0.24 ? lerp(1.7, 1, outBack(clamp(t / 0.24))) : 1);
    /* 40 x 3 = 120, one part after the other, with its name under it. s: {ink, press, n, sum, show: how many parts} */
    function drawSum(g, s, y0, v, dt) {
      const all = [[String(s.ink), KC.blue, W.ink || 'ink'], ['\u00d7', KC.ink], [String(s.press), KC.red, W.press || 'press']].concat(s.n > 1 ? [['\u00d7', KC.ink], [String(s.n), KC.red, W.lines || 'lines']] : [], [['=', KC.ink], [String(s.sum), KC.ink]]), room = v.W - 34; let size = 60, w;
      const wide = (z) => all.reduce((n, q) => n + wax(q[0], z, q[1]).w + z * 0.24, 0); while ((w = wide(size)) > room && size > 26) size -= 2; let x = 14;
      all.forEach((q, i) => { const cw = wax(q[0], size, q[1]).w; if (i < s.show) { if (!q.t) q.t = 0; s.at = s.at || []; s.at[i] = (s.at[i] === undefined ? 0 : s.at[i] + dt); write(g, q[0], x + cw / 2, y0 + 68, size, q[1], { k: pop(s.at[i]) }); if (q[2]) write(g, q[2], x + cw / 2, y0 + 107, 19, q[1], {}); } x += cw + size * 0.24; });
    }
    /* what it is worth now, and one X later */
    function drawTwo(g, s, y0, v, dt) {
      s.t = (s.t || 0) + dt; const w = (v.W - 28) / 2; s.list.forEach((q, i) => { s.at = s.at || []; s.at[i] = (s.at[i] === undefined ? 0 : s.at[i] + dt); const x = 14 + w * (i + 0.42), big = i === 1; write(g, String(q.v), x, y0 + 68, big ? 66 : 38, big ? KC.red : KC.blue, { k: pop(s.at[i]) }); write(g, q.l, x, y0 + 107, 20, KC.blue, {}); });
    }

    /* ---------- the pointer, and a ring round the square that is meant ---------- */
    function drawWay(g, dt) {
      const show = !busy && !over && still > 0.35; since = show ? since + dt : 0; if (!show) return;
      const round = (x, y, rx, ry, k = 1) => { const p = [], n = Math.max(2, Math.round(11 * k)); for (let i = 0; i <= n; i++) { const a = i / 10 * TAU - 0.8, r = 0.93 + 0.05 * noise1(i * 1.3, 4); p.push(`${(x + Math.cos(a) * r * rx).toFixed(1)},${(y + Math.sin(a) * r * ry).toFixed(1)},${(3 + 2.4 * Math.abs(Math.sin(a * 1.5))).toFixed(1)}`); } brush(p.join(' '), { rough: 1, seed: 47000 + Ink.boil }).fill(g, KC.red); };
      const b = button(); if (b) { const x = b.x + b.w / 2, y = b.y + b.h / 2, u = calm() ? 0 : Math.max(0, Math.sin(since * 4.4)); round(x, y, b.w / 2 + 9, b.h / 2 + 8); pointer(g, x + 10 + 10 * u, y + 12 + 14 * u, 0.86); return; }
      if (card.low) return;
      /* stay: it comes down and does not go away again before the ring round it is closed */
      if (ring) { const q = sq(ring[0], ring[1]), t = since % 2.7, u = calm() ? 0 : stay ? (t < 0.3 ? 1 - t / 0.3 : t < 2 ? 0 : Math.min(1, (t - 2) / 0.25)) : Math.max(0, Math.sin(since * 4.4)); round(q.x, q.y, q.z * 0.5, q.z * 0.5, stay && !calm() ? clamp((t - 0.3) / 0.9, 0.18, 1) : 1); pointer(g, q.x + 8 + (stay ? 22 : 10) * u, q.y + 10 + (stay ? 30 : 14) * u, 0.86); return; }
      if (!way) return; const Q = way.map(([r, c]) => sq(r, c)), legs = Q.slice(1).map((b, i) => Math.hypot(b.x - Q[i].x, b.y - Q[i].y)), len = legs.reduce((a, b) => a + b, 0), D = 0.35 + 0.62 * legs.length, t = calm() ? 0.25 + D : since % (D + 1.15);
      const at = (s) => { for (let i = 0; i < legs.length; i++) { if (s <= legs[i] || i === legs.length - 1) { const k = legs[i] ? s / legs[i] : 0; return [lerp(Q[i].x, Q[i + 1].x, k), lerp(Q[i].y, Q[i + 1].y, k)]; } s -= legs[i]; } return [Q[0].x, Q[0].y]; };
      const go = len * smooth(0.25, 0.25 + D, t), from = len * smooth(0.25 + D + 0.2, 0.25 + D + 0.6, t); if (go - from > 6) { const p = [], n = 16; for (let i = 0; i <= n; i++) { const a = at(lerp(from, go, i / n)); p.push(`${a[0].toFixed(1)},${a[1].toFixed(1)},${(i === 0 || i === n ? 5 : 11 + noise1(i, 3) * 2).toFixed(1)}`); } let acc = 0; brush(p.join(' '), { rough: 1.4, seed: 47200 + Ink.boil, dry: 0.35 }).fill(g, KC.sun); }
      const a = at(go); if (t < 0.25 + D + 0.75) pointer(g, a[0], a[1], 0.86);
    }
    /* the ink of every square jumps out of it as it is counted */
    function drawHops(g, dt) { if (!hop) return; hop.forEach((q) => { q.t += dt; const u = clamp(q.t / 0.3), s = sq(q.r, q.c); const x = s.x, y = s.y - s.z * (0.2 + 0.36 * (calm() ? 1 : outBack(u))), k = pop(q.t); g.fillStyle = KC.ink; g.beginPath(); g.ellipse(x, y, 25 * k, 20 * k, -0.1, 0, TAU); g.fill(); g.fillStyle = KC.sun; g.beginPath(); g.ellipse(x, y, 21.5 * k, 16.5 * k, -0.1, 0, TAU); g.fill(); write(g, String(q.v), x, y, 25, KC.ink, { k }); }); }

    /* ---------- the page that is finished: torn off, or eaten ---------- */
    /* a photograph of the page alone: whoever has a hand on it keeps the hand */
    function snap() {
      const v = Stage.view, w = 400 * v.p + 12, h = v.pageH * v.p + 12, cv = Ink.canvas(w * v.dpr, h * v.dpr), full = Ink.canvas(v.W * v.dpr, v.H * v.dpr), c = full.getContext('2d'); try { Stage.page(c); BT.Board.draw(c, frameT, 0); cv.getContext('2d').drawImage(full, (v.cx - w / 2) * v.dpr, (v.pageY - h / 2) * v.dpr, w * v.dpr, h * v.dpr, 0, 0, cv.width, cv.height); } catch (e) { return null; } finally { full.width = full.height = 0; }
      return { cv, w, h, x: v.cx, y: v.pageY, t: 0, how: 'off' };
    }
    function drawSheet(g, dt) {
      const s = sheet; if (!s) return; const v = Stage.view; s.t += dt;
      if (s.how === 'off') { const u = clamp(s.t / (calm() ? 0.15 : 0.42)), k = u * u; if (u >= 1) { sheet = null; Ink.drop && Ink.drop(s.cv); return; } g.save(); g.beginPath(); g.rect(0, 0, v.W, v.stripY); g.clip(); g.translate(s.x - v.W * 1.25 * k, s.y - 60 * Math.sin(u * 2.4)); g.rotate(-0.5 * k); g.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); g.restore(); return; }
      const f = T.face || { x: v.cx, y: v.desk - 120, h: 60 }, mx = f.x, my = f.y + f.h * 0.4 - bites * s.h * 0.078, u = calm() ? 1 : smooth(0, 0.55, s.t), k = lerp(1, 0.29, u), x = lerp(s.x, mx, u), y = lerp(s.y, my + s.h * 0.25 * 0.42, u) - 40 * Math.sin(u * Math.PI);
      g.save(); g.translate(x, y); g.rotate(0.35 * Math.sin(u * Math.PI) + 0.06); g.scale(k, k); if (bites < 3) g.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h); g.restore();
      crumbs.forEach((c) => { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 900 * dt; g.fillStyle = c.col; g.save(); g.translate(c.x, c.y); g.rotate(c.t * c.w); g.fillRect(-c.r, -c.r * 0.7, c.r * 2, c.r * 1.4); g.restore(); });
    }
    function bite(n) { bites = n; T.sfx('crumple', { vol: 0.5, pitch: n * 2 }); if (sheet && n < 3) { const g = sheet.cv.getContext('2d'), w = sheet.cv.width, h = sheet.cv.height, Q = rnd(n * 7); g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 6; g.moveTo(w * a + w * 0.16, h * 0.32 * n); g.arc(w * a, h * (0.32 * n - 0.1), w * (0.13 + 0.03 * Q()), 0, TAU); } g.rect(0, 0, w, h * (0.32 * n - 0.1)); g.fill(); g.globalCompositeOperation = 'source-over'; }
      if (calm()) return; const f = T.face, Q = rnd(n * 13); if (f) for (let i = 0; i < 9; i++) crumbs.push({ x: f.x + Q.range(-24, 24), y: f.y + f.h * 0.7, vx: Q.range(-150, 150), vy: Q.range(-220, -40), r: Q.range(2.5, 6), w: Q.range(-9, 9), t: 0, col: i % 3 ? KC.sheet : i % 2 ? KC.blue : KC.red }); }

    T.on((g, t, dt) => {
      if (over) return; frameT = t; stuck = busy && heard && T.still ? stuck + dt : 0; if (stuck > 1.2) busy = false;      // a move that came to nothing
      still = T.still && !busy ? still + dt : 0; g.save(); Stage.screen(g); g.lineCap = 'round';
      if (sheet && sheet.how === 'off') drawSheet(g, dt); if (!sheet && !card.low) drawWay(g, dt); drawCard(g, dt); if (!sheet && card.low) drawWay(g, dt); drawHops(g, dt); if (sheet && sheet.how !== 'off') drawSheet(g, dt);
      if (title) { title.t += dt; const v = Stage.view, u = clamp(title.t / 0.3), k = calm() ? 1 : lerp(1.4, 1, outBack(u)); g.fillStyle = KC.sun; const y = v.pageY, h = 74; g.save(); g.translate(v.cx, y); g.rotate(-0.05); g.fillStyle = KC.ink; g.fillRect(-v.W, -h - 7, v.W * 2, h * 2 + 14); g.fillStyle = KC.sun; g.fillRect(-v.W, -h, v.W * 2, h * 2); write(g, title.a, 0, title.b ? -20 : 0, 50, KC.red, { room: v.W - 40, k }); if (title.b) write(g, title.b, 0, 36, 27, KC.ink, { room: v.W - 40, u: title.t / 0.3 - 1 }); g.restore(); }
      g.restore();
    });

    /* ---------- the lesson itself ---------- */
    /* what the pointer shows just now, for whoever plays this without eyes (tools/play.mjs) */
    UI.kinder.wants = () => { const b = busy || over || sheet ? null : button(); return busy || over || sheet || (card.low && !b) ? null : { press: b && { x: b.x + b.w / 2, y: b.y + b.h / 2 }, put: ring, stay, way: way && way.map(([r, c]) => sq(r, c)) }; };
    let quit; const out = new Promise((ok) => { quit = ok; }), box = h('div.coach'), btn = h('button.know', { onclick: () => { T.sfx('tap'); quit(false); } }, W.skip || 'Skip');
    Object.assign(btn.style, { position: 'absolute', right: 0, top: Stage.view.safe.top + 'px', width: '66px', height: Stage.view.top - Stage.view.safe.top - 3 + 'px', font: '22px/1 Hand', color: KC.sheet, background: KC.ink, padding: 0, textDecorationThickness: '2px' }); box.append(btn); UI.mount().append(box);
    const ok = async (p) => { const v = await p; if (over) throw GONE; return v; };
    let hurry = null; const tapped = () => { if (hurry) hurry(); }; document.addEventListener('pointerdown', tapped, true);
    /* time to look at something. Whoever has seen it taps */
    const look = async (s, least = 0.35) => { await ok(T.wait(least)); await ok(Promise.race([T.wait(Math.max(0, s - least)), new Promise((f) => { hurry = f; })])); hurry = null; };
    const turn = () => new Promise((f) => { heard = f; });
    lesson = {
      only: () => !ring, get buttons() { return card.low; },
      /* he pencils where he likes and his erasers fly where they like, but here not onto the one square that is still needed */
      steer(ev) {
        const q = CLASS[page], D = run.duel; if (!q || !q.next) return; const one = () => [{ r: q.next[0], c: q.next[1], kind: null }], off = (L) => (L || []).forEach((c) => { if (c.r === q.put[0] && c.c === q.put[1]) Object.assign(c, { r: 3, c: 3, on: false }); });
        D.plan.places = one(); off(D.eraser && D.eraser.cells); ev.forEach((e) => { if (e.t === 'intent') e.places = one(); if (e.t === 'eraser') off(e.cells); });
      },
      /* they have stayed, and read it, and gone again */
      looked() { if (!stay || busy) return; stay = false; still = 0; say((P.hold || {}).tap, { keep: true }); T.sfx('press_up'); },
      moved(what) { busy = true; hop = null; const q = CLASS[page], i = page; if (card.low) { card.low = false; if (what === 'hold') say((P.hold || {}).his); } if (q && q.id === 'shiny') T.wait(calm() ? 0.6 : 1.3).then(() => { if (!over && busy && page === i) say(P.shiny.done); }); },
      after(ev, r) { busy = false; still = 0; const f = heard; heard = null; if (f) f(BT.Tutor.judge(page, ev, r)); },
      allows(r, c) { const q = CLASS[page], put = ring && q && q.put; if (put && !busy && (q.id === 'pencil' && !tries || (put[0] === r && put[1] === c))) return true; if (BT.Board.queued) BT.Board.queued(null); boo = 0; still = 0.36; since = 0; T.sfx('deny', { vol: 0.5 }); return false; },
    };
    const open = (i) => { page = i; busy = false; still = 0; hop = null; ring = way = null; stay = card.low = false; card.hearts = lost = 0; const s = run ? snap() : null; run = BT.Tutor.toy(i); T.page(run); if (s) { sheet = s; T.sfx('page_tear'); } };
    const timmy = (line) => { if (line) BT.Hud.say(line); };
    const show = (q) => { way = q.way; ring = null; };
    /* ink x press, written out big. The squares first, one by one, then the rest */
    async function sums(L, stop) {
      const s = card.sum = { ink: 0, press: L.press, n: L.n, sum: L.sum, show: 1 }; hop = [];
      for (const q of L.tally.filter((e) => e.ink)) { if (stop()) break; s.ink += q.ink; hop.push({ r: q.r, c: q.c, v: q.ink, t: 0 }); s.at = [0]; slam({ pitch: hop.length * 2 }); await ok(T.wait(0.36)); } s.ink = L.ink; return s;
    }
    const PLAY = {
      async line(q, w) { say(w.say); show(q); await ok(turn()); },
      async sum(q, w) {
        const did = turn(); let done = false; did.then(() => { done = true; }); const stop = () => busy || done, L = R.loaded(run); say(w.say); await ok(T.wait(0.7)); const s = await sums(L, stop);
        if (!stop()) { await ok(T.wait(0.5)); hop = null; } if (!stop()) { say(w.press, { keep: true }); s.show = 3; slam({ pitch: 9 }); await ok(T.wait(1.5)); } s.show = 9; slam({ pitch: 12 }); if (!stop()) await ok(T.wait(0.6)); if (!stop()) { say(w.go, { keep: true }); show(q); } await ok(did);
      },
      async hold(q, w) {
        /* the paper over the strip is pulled down a little, and what looks out is the real thing */
        const small = R.loaded(run).sum; let did = turn(); say(w.say); card.low = true; let v = await ok(did); card.low = false; if (v !== 'held') return v;
        say(w.his); did = turn(); await ok(T.wait(0.8)); say(w.look); card.two = { list: [{ v: small, l: w.one }] }; ring = q.put; stay = true; v = await ok(did); stay = false;
        if (v === 'early') return v; if (v !== 'on') return 'good'; did = turn(); ring = null; say(w.four, { keep: true }); card.two.list.push({ v: R.loaded(run).sum, l: w.two }); slam({ pitch: 12 }); let done = false; did.then(() => { done = true; }); await ok(Promise.race([T.wait(2.6), did]));
        if (!busy && !done) { say(w.eraser, { keep: true }); T.feel('smug', 2); show(q); } v = await ok(did); for (let i = 0; (v === 'rubbed' || v === 'missed') && i < 5; i++) { say(w[v]); show(q); v = await ok(turn()); } return v === 'on' ? 'good' : v;
      },
      async turn(q, w) { const did = turn(); let done = false; did.then(() => { done = true; }); say(w.say); await ok(Promise.race([T.wait(tries ? 0.2 : 2.3), did])); if (!done && !busy) { say(tries ? w.left : w.go); show(q); } return ok(did); },
      async shiny(q, w) { say(w.say); show(q); await ok(turn()); },
      async pencil(q, w) { const did = turn(); say(w.say); card.hearts = 3; let done = false; did.then(() => { done = true; }); if (!tries) { ring = q.put; await ok(Promise.race([T.wait(2.4), did])); } if (!done && !busy) say(w.go); ring = q.put; const v = await ok(did); if (v === 'bitten') lost = 3; return v; },
    };
    async function story() {
      open(0); page = 0; title = { a: W.title, b: W.text, t: 0 }; busy = true; await look(2.1, 0.9); title = null; busy = false;
      for (let i = 0; i < CLASS.length; i++) {
        const q = CLASS[i], w = P[q.id] || {}; tries = 0; if (i) { open(i); await ok(T.wait(0.3)); }
        for (;;) {
          const did = PLAY[q.id](q, w), v = await ok(did); ring = way = hop = null; busy = false; if (v === undefined || v === 'good' || ++tries > 2) break; card.low = stay = false;
          say(w[v] || w.again || W.again1); await look(2, 0.6); open(i); await ok(T.wait(0.3));      // once more, with the same page
        }
        busy = true; if (w.sum && UI.lastSum && UI.lastSum[0]) { const e = UI.lastSum[0], ink = e.tally.reduce((n, k) => n + (k.ink || 0), 0), n = e.lines.length; card.sum = { ink, n, press: Math.round(e.damage / ink / n), sum: e.damage, show: 9 }; }
        say(w.done, { keep: true }); if (q.id === 'pencil') card.hearts = 0.001; timmy(w.timmy); if (w.done) await look(w.wait || 1.9); busy = false;
      }
      /* and then he eats it */
      sheet = snap(); if (sheet) sheet.how = 'eat'; run = BT.Tutor.toy(CLASS.length); page = CLASS.length; T.page(run); BT.Hud.say(null); busy = true; card.hearts = 0; T.sfx('page_turn'); say(W.no); await ok(T.wait(0.62)); T.feel('attack', 1.4); T.sfx('atk_timmy'); for (const [n, s] of [[1, 0.17], [2, 0.17], [3, 0.7]]) { bite(n); await ok(T.wait(s)); }
      say(W.end); await look(1.7, 0.6); title = { a: W.go, b: '', t: 0 }; await look(1.5, 0.5); return true;
    }
    const end = () => { over = true; lesson = null; UI.kinder.wants = null; box.remove(); document.removeEventListener('pointerdown', tapped, true); Ink.drop && Ink.drop(...[...waxed.values()].map((w) => w.cv), ...(sheet ? [sheet.cv] : [])); waxed.clear(); BT.Hud.say(null); };
    return Promise.race([story(), out]).then((all) => { end(); if (all) { if (UI.meta.met) UI.meta.met('timmy', true, 0, false); if (UI.photo) try { UI.photo('timmy'); } catch (e) { /* he moved */ } const m = UI.meta.get(); UI.meta.set({ struck: Math.max(m.struck || 0, 2), held: Math.max(m.held || 0, 1), turned: Math.max(m.turned || 0, 1), tips: [...new Set((m.tips || []).concat('bleed', 'four'))] }); } return all; }, (e) => { end(); if (e !== GONE) throw e; });
  };
})(window.BT = window.BT || {});

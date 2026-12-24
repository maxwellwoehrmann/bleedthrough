/* BLEEDTHROUGH: the desk. Everything you win is flung on it as paper, and your pencil case lies open at its edge.

     UI.desk(run, {on})      after a fight: the bag of candy, hearts, tape, then the picks, one after the other, until nothing lies there any more.
                             Does the taking itself; on(events) after every change, with the list the rules gave
     UI.stickOn(run)         -> {r, c}: the sticker you chose (run.peel) goes on a square of your page. Whoever calls hands it to R.stick
     UI.case(run, {on})      your five slots: look, trade in, tape two together
     UI.desk.ahead(run)      a list of small jobs that paint the next desk before anybody looks at it

   Everything you see is on one canvas (BT.Paper.table); what you press, and what a screen reader reads, are real buttons over it. data-id: the id of the
   thing, or ok pass leave sell tape out:<id>. Nothing is remembered here: close the page in the middle of it and it opens again from `run` alone. */
(function (BT) {
  'use strict';
  const UI = BT.UI, P = BT.Paper, K = BT.Skin, Ink = BT.Ink, R = BT.Rules, { h, ask } = UI, { calm } = UI.fx;
  const { clamp, lerp, smooth, outBack, outCubic, inCubic, noise1, rnd, canvas, drop, TAU } = Ink, C = P.C, W = () => R.WORDS || {};
  const RARE = { common: '#3b332f', uncommon: C.deep, rare: C.hot, mythical: C.sun }, PEN = { common: C.blue, uncommon: C.deep, rare: C.red, mythical: C.ink }, GRADES = () => R.GRADES || ['C', 'B', 'A', 'A+'];
  const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); }, buzz = (n) => { if (navigator.vibrate && !calm()) navigator.vibrate(n); };
  const put = (s, v) => (W().put ? W().put(s, v) : String(s)), curly = (s) => (W().curly ? W().curly(s) : String(s)), pickOne = (list, seed) => (list && list.length ? list[Math.abs(seed | 0) % list.length] : '');
  /* what stands on the scraps and buttons of this file. Every one can be replaced by a line of the same name in R.WORDS.desk */
  const SAY = { case: ['Your case', ['Everything you own. Mind the elastic.', 'It closes if nobody breathes.', 'One of these is still warm.']], stick: ['Stick it on', ['Any square. It stays there all day.', 'Straight, if you can. Nobody can.']], take: 'Take {thing}', leave: 'Leave it', styles: 'goes with', same: 'Things with the same picture help each other.', pals: 'Your {things} and this one help each other.', touch: 'Touch a card. Blue words will explain.', yours2: 'You have one. Two of the same melt into one, and that one is better.', yours: 'yours', level: 'level {a} to {b}', then: '{was} until now. Then {now}, every time.', from: 'Then {now}, every time.', which: 'Which goes?', trade: 'Trade', swap: 'Swap', up: '{thing} up to {grade}', sell: '+{n} candy', square: 'Tap a square', keep: 'Keep it there', later: 'Not yet', fine: 'Keep it', tape2: 'Tape two', zip: 'Zip it up', notnow: 'Not now', tradein: 'Trade in', tape: 'Tape', empty: 'Nothing in it. It rattles anyway.', shoebox: ['A shoebox', 'Something is in it. Nobody looks before the first fight.'], full: 'You carry {n} things. Which one goes?', goes: 'This goes, and {other} comes.', fullPockets: 'Both pockets are full. Which one goes?', proof: 'best hit last fight', melts: 'Two of the same melt into one.' };
  const own = (k) => { const w = (W().desk || {})[k], d = SAY[k]; return w === undefined || (Array.isArray(d) !== Array.isArray(w)) ? d : w; }, tell1 = (k, v) => curly(put(own(k), v || {}));
  const thingOf = (id, kind) => (R.thing ? R.thing(id, kind) : (kind === 'contraband' ? R.CONTRABAND : kind === 'sticker' ? R.STICKERS : kind === 'sheet' ? R.MOVES : R.TRINKETS)[id]) || { name: id, text: '', flavor: '' };
  const quiet = (run) => Object.assign({}, run, { duel: null }), textOf = (run, id, grade) => curly(R.text(quiet(run), id, grade === undefined ? undefined : { grade }));
  const cssPx = (k) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(k)) || 0, vh = () => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.append(p); const s = getComputedStyle(p), v = [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0]; p.remove(); return v; };
  const hump = (t) => Math.sin(clamp(t) * Math.PI), wobble = (t, f = 18, d = 6) => Math.exp(-t * d) * Math.sin(t * f);

  // ================================================================ small things that are not paper
  const icon = (g, id, x, y, size, o) => BT.Icons.draw(g, id, x, y, size, o), drawn = (id) => BT.Icons.has(id);
  /* how much room a picture really takes: its ink, as shares of its size, seen from the middle. Some are tall, some are wide, and sparks fly */
  const extents = new Map(); function extent(id, of) {
    const key = of + id; let e = extents.get(key); if (e) return e; const n = 96, c = canvas(n, n), g = c.getContext('2d', { willReadFrequently: true }); if (of === 'sticker') BT.Stickers.draw(g, id, n / 2, n / 2, n * 0.7, { shadow: false }); else icon(g, id, n / 2, n / 2, 60, { palette: 'color' }); const k = of === 'sticker' ? n * 0.7 : 60, d = new Uint32Array(g.getImageData(0, 0, n, n).data.buffer); let l = n, r = 0, t = n, b = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x] >>> 24 > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    drop(c); e = r < l ? { l: -0.5, r: 0.5, t: -0.5, b: 0.5 } : { l: (l - n / 2) / k, r: (r + 1 - n / 2) / k, t: (t - n / 2) / k, b: (b + 1 - n / 2) / k }; e.w = e.r - e.l; e.h = e.b - e.t; extents.set(key, e); return e;
  }
  const SWEETS = [['#f9ebd0', '#df3d1c'], ['#f9ebd0', '#0d6a72'], ['#fff3c4', '#ffc914'], ['#f9ebd0', '#c8201a']];
  /* one wrapped candy, `size` from one twist of paper to the other, 0..3 which color. The same one that is on the page and in the fight */
  function sweet(g, x, y, size, rot = 0, n = 0, sx = 1, sy = 1) {
    const [pale, hot] = SWEETS[n % 4], paint = P.bit('sweet' + n % 4, [96, 60], (q) => { const one = (p) => BT.Hud.paintCandy(q, p); for (let i = 0; i < 10; i++) { q.save(); q.translate(Math.cos(i / 10 * TAU) * 2.6 + 1, Math.sin(i / 10 * TAU) * 2.6 + 1.6); one({ pale: C.ink, hot: C.ink, ink: C.ink }); q.restore(); } one({ pale, hot, ink: C.ink }); }, 0.5);
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(size / 78 * sx, size / 78 * sy); paint(g, 0, 0); g.restore();
  }
  /* a grade the way it is sewn into a collar */
  function label(g, x, y, s, c = C.red) { const w = s.length > 1 ? 27 : 20; P.bit('label' + s + c, [38, 28], (q) => { const b = P.outline([[-w / 2, -9], [w / 2, -9.6], [w / 2 + 0.6, 9], [-w / 2, 9.4]], ['cut', 'cut', 'cut', 'cut'], 5 + s.charCodeAt(0)).q; P.poly(q, P.contour(b, 1.2, 2.6, 3), C.ink); P.poly(q, b, C.pale); P.print(q, s, 0, 6.4, 17, c, { align: 'center' }); }, 0.3)(g, x, y); }
  /* and what you would get for it, in the same place, in yellow. k: turned over to this side, 0..1 */
  function price(g, x, y, n, k = 1, on = false) { const w = n > 9 ? 53 : 45; g.save(); g.translate(x, y); g.scale(on ? 1.14 : 1, Math.max(0.02, k) * (on ? 1.14 : 1)); P.bit(['price', n].join(), [w + 14, 40], (q) => { const b = P.outline([[-w / 2, -12], [w / 2, -12.6], [w / 2 + 0.6, 12], [-w / 2, 12.4]], ['cut', 'cut', 'cut', 'cut'], 15).q; P.poly(q, P.contour(b, 1.4, 3, 3), C.ink); P.poly(q, b, C.sun); P.print(q, '+' + n, -w / 2 + 3.5, 6.6, 17, C.ink); }, 0.3)(g, 0, 0); sweet(g, w / 2 - 10.5, 0.5, 19, 0.25, 1); g.restore(); }
  /* what stands behind a thing you want: a splash in the color of how rare it is */
  function splash(g, x, y, r, c, seed) { const q = rnd(seed), p = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, d = r * (i % 2 ? q.range(0.78, 0.94) : q.range(0.96, 1.16)); p.push(`${(x + Math.cos(a) * d * 1.05).toFixed(1)},${(y + Math.sin(a) * d * 0.94).toFixed(1)}`); } Ink.blot(p.join(' '), { seed, rough: 1.3, step: 3 }).fill(g, c); Ink.spatter(x, y, 2.4, 5, r * 1.36, 9, 4, seed).fill(g, c); }
  /* the same as something that comes and goes: painted once */
  const lightUp = (g, x, y, r, c, seed) => P.bit(['light', c, seed % 5].join(), [190, 190], (q) => splash(q, 0, 0, 50, c, 70 + seed % 5), 0.4)(g, x, y, 0, r / 50);
  /* eight ways to look at a page, as eight signs. Until somebody has drawn them a doodle does it */
  const SIGN = { strike: 'loop', double: 'three', long: 'under', angles: 'x', thief: 'eye', show: 'star', sweet: 'heart', sore: 'skull' };
  const mark = (g, s, x, y, size, c = C.ink) => { if (drawn('style_' + s)) icon(g, 'style_' + s, x, y, size, { palette: 'color' }); else P.doodle(g, SIGN[s] || 'star', x, y, size, c); };
  /* somebody drew an arrow with a red pencil */
  const red = (g, s, x, y, size, o) => P.hand(g, s, x, y, size, C.red, Object.assign({ who: 'teacher', fat: 0.03 }, o));

  // ================================================================ what is yours: the pencil case, two pockets, or what you know, and the bag of candy next to it
  /* a slot, wherever it is drawn: spot is an entry of R.spots(run). size: how big one thing is */
  function drawSpot(g, spot, x, y, size, o = {}) {
    if (!spot || spot.gum) return; const q = { palette: 'color', t: o.t };
    if (spot.box && spot.shut) { if (drawn('kit_shoebox')) icon(g, 'kit_shoebox', x, y, size, q); else P.bit('shoebox', [90, 90], (g) => { P.shape(g, '-32,-8! 28,-14! 32,22! -28,30!', C.kraft, [1.6, 5]); P.shape(g, '-36,-22! 32,-29! 36,-10! -34,-3!', C.sun, [1.6, 5]); P.print(g, '?', 0, 22, 26, C.ink, { align: 'center' }); })(g, x, y, 0, size / 70); return; }
    if (spot.ids.length > 1) P.pair(g, spot.ids[0], spot.ids[1], x, y, size * 0.86, q); else fit(g, spot.ids[0], 'trinket', x, y, size, size * 0.98, q);
  }
  /* zipped open, lying on its back: red cloth, the teeth of the zip, dark inside. w, h without the ink */
  function paintCase(g, w, h, seed, rows = 1) {
    const r = 17, o = P.outline([[r, 1], [w - r, -1], [w - 4, 5], [w + 1, r], [w, h - r], [w - 5, h - 4], [w - r, h + 1], [r, h], [4, h - 4], [-1, h - r], [0, r], [5, 4]], ['soft', 'fold', 'fold', 'soft', 'fold', 'fold', 'soft', 'fold', 'fold', 'soft', 'fold', 'fold'], seed).q; P.poly(g, P.contour(o, 2, 7, seed), C.ink); P.poly(g, o, C.hot);
    const q = rnd(seed); g.save(); g.beginPath(); o.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip(); Ink.feather(`${w},8 ${w + 2},${h * 0.5} ${w},${h - 6}`, { n: 9, len: [7, 13], w: 6, dir: Math.PI, seed }).fill(g, C.ink); Ink.feather(`10,${h + 2} ${w * 0.5},${h + 3} ${w - 8},${h + 2}`, { n: Math.round(w / 15), len: [3, 9], w: 6, dir: -Math.PI / 2 - 0.3, seed: seed + 1 }).fill(g, C.ink); g.restore();
    const m = 10, i1 = P.outline([[m + 9, m + 1], [w - m - 9, m], [w - m - 2, m + 4], [w - m, m + 11], [w - m, h - m - 10], [w - m - 3, h - m - 3], [w - m - 10, h - m], [m + 9, h - m], [m + 2, h - m - 3], [m, h - m - 10], [m, m + 11], [m + 3, m + 4]], Array(12).fill('fold'), seed + 3), I = i1.q; P.poly(g, I, C.ink);
    if (rows > 1) { const y = h / 2, b = P.outline([[m - 4, y - 5], [w - m + 4, y - 6], [w - m + 4, y + 5], [m - 4, y + 6]], ['soft', 'cut', 'soft', 'cut'], seed + 9).q; P.poly(g, b, C.hot); for (let x = m + 4; x < w - m - 4; x += 10) P.rule(g, x, y, x + 5, y + 0.4, 1.8, C.pale, seed + x | 0); }
    // teeth, all the way round
    let L = 0; for (let i = 0; i < I.length; i++) { const a = I[i], b = I[(i + 1) % I.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = 5.6 - (L % 5.6); while (t < d) { const x = lerp(a[0], b[0], t / d), y = lerp(a[1], b[1], t / d), an = Math.atan2(b[1] - a[1], b[0] - a[0]); g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = C.pale; g.fillRect(-1.5, 0.6, 3, 4.2 + q.range(-0.5, 0.5)); g.restore(); t += 5.6; } L += d; }
    g.save(); g.translate(w - m - 24, m + 2); g.rotate(-0.12); P.shape(g, '-7,-5! 8,-5! 9,6! -8,6!', C.pale, [1.4, 3]); P.line(g, '2,4,3 12,14,3 20,25,3', C.ink); P.shape(g, '15,16! 27,20! 24,37 15,37 10,28', C.sun, [1.4, 3.6]); g.restore();
  }
  /* geo: {x, y, w, h} the case, {px, py} the middle of the candy bag */
  function strip(T, run, geo) {
    const S = Object.assign({ kind: null, slots: [], shown: run.candy, kick: 0, t: 0, dy: 0, bag: 0, rows: 1 }, geo), D = T.D, M = 12, cv = canvas((S.w + 40) * D, (S.h + 52) * D), g0 = cv.getContext('2d');
    const bag = P.make('bag', S.bw, S.bh, { seed: 'purse', wild: 1.5 }), paper = {};
    /* where the things of a strip are */
    S.at = (i) => {
      const n = Math.max(1, S.slots.length), a = S.x + 15, b = S.x + S.w - 15; if (S.rows === 1 || S.kind !== 'case') { const d = (b - a) / n; return { x: a + d * (i + 0.5), y: S.y + S.dy + S.h * 0.42, d, by: S.y + S.dy + S.h * 0.69 }; }
      const cols = n < 5 ? 2 : 3, d = (b - a) / cols, rh = (S.h - 18) / 2, r = i / cols | 0, top = S.y + S.dy + 9 + r * rh; return { x: a + d * (i % cols + 0.5), y: top + rh * 0.39, d, by: top + rh * 0.8, r };
    };
    S.size = () => (S.rows > 1 ? Math.min((S.h / 2) * 0.63, S.at(0).d * 0.86) : Math.min(S.h * 0.6, S.at(0).d * 0.94));
    /* how a picture has to lie to be exactly where the strip is going to draw it: for things that fly in and out. {x, y, size} as Icons.draw wants it */
    S.pose = (i, id) => { const p = S.at(i), pk = S.kind === 'pockets', name = pk && drawn('pocket_' + id) ? 'pocket_' + id : id, E = extent(name, pk ? 'contraband' : 'trinket'), z = pk ? S.h * 0.8 : S.size(), s = Math.min(z * (pk ? 0.92 : 1) / E.w, z * (pk ? 0.86 : 0.98) / E.h); return { x: p.x - (E.l + E.r) / 2 * s, y: p.y - (pk ? S.h * 0.14 : 0) - (E.t + E.b) / 2 * s, size: s }; };
    /* what lies in it now. kind: case, pockets, moves or none */
    S.sync = (kind) => {
      if (kind && kind !== S.kind) { S.kind = kind; g0.setTransform(D, 0, 0, D, 0, 0); g0.clearRect(0, 0, S.w + 40, S.h + 52); g0.translate(M, M); if (kind === 'case') { paintCase(g0, S.w, S.h, 40, S.rows); Ink.inkEdge(cv, 0.6 * D); } else if (kind === 'pockets') paintPockets(g0, S.w, S.h, run.pocketMax || 2); else if (kind === 'moves') { const s = P.make('squared', S.w, S.h + 14, { seed: 'moves', side: ['ring', 'torn', 'cut', 'torn'], D }); g0.drawImage(s.front, -14, -14, s.front.width / D, s.front.height / D); s.free(); } }
      const list = S.kind === 'case' ? R.spots(run) : S.kind === 'pockets' ? Array.from({ length: run.pocketMax || 2 }, (_, i) => (run.pockets[i] ? { ids: [run.pockets[i]] } : null)) : S.kind === 'moves' ? Object.keys(R.MOVES).map((id) => ({ ids: [id], move: true })) : [];
      if (T.unbutton) S.slots.forEach((q) => T.unbutton(q)); S.slots = list.map((spot, i) => ({ spot, i, hop: 0, rot: 0, k: 1, open: 0, tag: 0, away: 0, over: 0 })); T.wake();      // whoever wants buttons on them puts them there again
    };
    S.add = (n) => { S.shown += n; S.kick = 1; T.wake(); };
    S.draw = (g, me) => {
      S.t = T.t; const dt = 0.016 * T.rate; void me; if (S.kick > 0) { S.kick = Math.max(0, S.kick - dt * 5); T.dirty = true; }
      if (S.kind && S.kind !== 'none') g.drawImage(cv, S.x - M, S.y + S.dy - M, cv.width / D, cv.height / D);
      if (S.kind === 'case') drawLoops(g); else if (S.kind === 'pockets') drawPockets(g); else if (S.kind === 'moves') drawMoves(g);
      if (S.bag >= 1) return; const a = S.kick * 0.09, lx = S.px, ly = S.py + S.bag * 130; g.save(); g.translate(lx, ly + S.bh / 2); g.scale(1 + a * 1.4, 1 - a * 1.2); g.translate(0, -S.bh / 2); bag.draw(g, 0, 0, { rot: 0.03 }); const n = String(S.shown), z = n.length > 2 ? 22 : 27;
      P.bit('patch' + n.length, [70, 44], (q) => { const w = 25 + n.length * 7; const b = P.outline([[-w / 2, -13], [w / 2, -15], [w / 2 + 2, 14], [-w / 2 - 1, 15]], ['soft', 'soft', 'soft', 'soft'], 77).q; P.poly(q, P.contour(b, 2, 3, 3), C.pale); P.poly(q, b, C.ink); }, 0.3)(g, 0, 11); BT.Type.text(g, n, 0, 11, z, C.pale, { align: 'center', dry: false }); g.restore();
    };
    /* five loops in two rows leave a corner over: the roll of tape hangs there, or the name somebody's mother has sewn in */
    function corner(g, i) { const p = S.at(i); if (run.tape > 0 && !S.noRoll) { roll(g, p.x, p.y + 2, S.size() * 0.86, 0.3, 1); return; } P.bit('sewn', [96, 62], (g) => { const q = P.outline([[-38, -20], [38, -22], [40, 20], [-39, 22]], ['soft', 'cut', 'soft', 'cut'], 23).q; P.poly(g, P.contour(q, 1.4, 4, 3), C.ink); P.poly(g, q, C.pale); P.hand(g, 'Me', 0, 11, 34, C.blue, { align: 'center', who: 'e', fat: 0.1 }); for (const [x, y] of [[-34, -15], [34, -17], [35, 15], [-34, 16]]) { P.line(g, `${x - 4},${y - 4},2 ${x + 4},${y + 4},2`, C.hot, { seed: x }); P.line(g, `${x + 4},${y - 4},2 ${x - 4},${y + 4},2`, C.hot, { seed: y }); } }, 0.4)(g, p.x, p.y + 2, -0.05, Math.min(1.2, S.size() / 76)); }
    function drawLoops(g) {
      const size = S.size(), bh = S.rows > 1 ? 19 : 15, n = S.slots.length, cols = S.rows > 1 ? (n < 5 ? 2 : 3) : n;
      S.slots.forEach((q, i) => { const p = S.at(i); if (q.spot && !q.spot.gum && !q.away) { if (q.over > 0.02) lightUp(g, p.x, p.y + 2, size * 0.56 * q.over, C.sun, i); g.save(); g.translate(p.x + (q.dx || 0), p.y - q.hop); g.rotate(q.rot + (i % 2 ? 0.05 : -0.06)); g.scale(q.k, q.k); drawSpot(g, q.spot, 0, 0, size, { t: q.live ? S.t : undefined }); g.restore(); } });
      // the elastic goes over them, sewn down between two loops. An open one hangs forward
      for (let r = 0; r * cols < Math.max(n, S.rows * cols); r++) {
        const list = []; for (let c = 0; c < cols; c++) list.push(r * cols + c); const by = S.at(r * cols).by, a0 = S.x + 11, b0 = S.x + S.w - 11;
        const edge = (up) => { const pts = []; list.forEach((i) => { const p = S.at(i), q = S.slots[i] || { open: 0 }, full = q.spot && !q.away ? 1 : 0, bow = up ? -1.5 * full + 9 * q.open : 2.5 * full + 11 * q.open + (full ? 0 : 1.5); for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([p.x + (u - 0.5) * p.d, by + (up ? -bh / 2 : bh / 2) + Math.sin(u * Math.PI) * bow]); } }); pts[0][0] = a0; pts[pts.length - 1][0] = b0; return pts; }, top = edge(true), low = edge(false);
        P.poly(g, top.map(([x, y]) => [x, y - 2]).concat(low.map(([x, y]) => [x, y + 3.4]).reverse()), C.ink); P.poly(g, top.concat(low.slice().reverse()), C.deep); g.fillStyle = C.pale; for (let i = 0; i < top.length; i++) { const [x, y] = top[i], [x2, y2] = low[i]; if (i % 9 && i % 2 === 0) { g.fillRect(x - 2.4, y + 2.4, 4.6, 1.3); g.fillRect(x2 - 2.4, y2 - 3.8, 4.6, 1.3); } }
        g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); for (let c = 1; c < cols; c++) { const p = S.at(r * cols + c), x = p.x - p.d / 2; g.moveTo(x - 3.4, by - 5); g.lineTo(x + 3.4, by + 5); g.moveTo(x + 3.4, by - 5); g.lineTo(x - 3.4, by + 5); } g.stroke();
      }
      if (S.rows > 1 && n % cols) corner(g, n);
      S.slots.forEach((q, i) => {
        const p = S.at(i), by = p.by; if (!q.spot || q.away) return; if (q.spot.gum) { P.bit('gum', [70, 60], (g) => { Ink.spatter(0, 0, 1, 6, 26, 6, 4, 8).fill(g, '#ff8fa3'); P.shape(g, '-22,-4 -13,-16 4,-14 19,-18 23,-3 17,12 3,10 -8,17 -21,10', '#ff8fa3', [1.6, 4.4]); P.line(g, '-12,-8,1 -4,-11,3 4,-9,1', '#ffd0da'); P.line(g, '-9,3,1 0,6,2.6 10,2,1', C.ink); })(g, p.x, by - 6); return; }
        const L = q.spot.ids, y = by + 1.5 - q.hop * 0.3; if (q.tag > 0.5) { g.save(); g.translate(p.x + (q.dx || 0), y); const z = Math.min(1, p.d / 51); g.scale(z, z); price(g, 0, 0, q.pay, (q.tag - 0.5) * 2, q.over > 0.5); g.restore(); return; } if (q.spot.box && q.spot.shut) return;
        g.save(); g.translate(p.x + (q.dx || 0), y); if (q.tag) g.scale(1, Math.max(0.02, 1 - q.tag * 2)); if (L.length > 1) { label(g, -11, 0, gradeOf(run, L[0])); label(g, 11, 0, gradeOf(run, L[1])); } else label(g, 0, 0, q.letter || gradeOf(run, L[0])); g.restore();
      });
    }
    function drawPockets(g) { S.slots.forEach((q, i) => { const p = S.at(i), z = S.h * 0.8, w = pocketW(S.w, S.slots.length); if (q.spot && !q.away) { const id = 'pocket_' + q.spot.ids[0]; g.save(); g.translate(p.x, p.y - S.h * 0.14 - q.hop); g.rotate(q.rot + (i ? 0.12 : -0.1)); g.scale(q.k, q.k); if (q.over > 0.02) lightUp(g, 0, 0, z * 0.5 * q.over, C.sun, i); fit(g, drawn(id) ? id : q.spot.ids[0], 'contraband', 0, 0, z * 0.92, z * 0.86, { t: q.live ? S.t : undefined }); g.restore(); } pocketFront(g, p.x, S.y + S.dy + S.h * 0.52, w, S.h * 0.5, q.open, i); }); }
    function drawMoves(g) { S.slots.forEach((q, i) => { const p = S.at(i), id = q.spot.ids[0], z = Math.min(p.d * 0.74, 40); if (q.over) lightUp(g, p.x, S.y + S.dy + S.h * 0.4, z * 0.62 * q.over, C.sun, i); g.save(); g.translate(p.x, S.y + S.dy + S.h * 0.38 - q.hop); g.scale(q.k, q.k); moveSign(g, id, 0, 0, z); g.restore(); P.hand(g, String(q.level || run.moves[id] || 1), p.x, S.y + S.dy + S.h * 0.94, 23, q.level ? C.red : C.ink, { align: 'center', who: 'a', fat: 0.06 }); }); }
    S.free = () => { drop(cv); bag.free(); }; return S;
  }
  const gradeOf = (run, id) => GRADES()[R.grade(run, id)] || 'C';
  /* two pockets of somebody's jeans */
  const pocketW = (w, n) => Math.min(116, (w - 20) / n - 14);
  function paintPockets(g, w, h, n) { const q = P.outline([[4, h * 0.2], [w - 2, h * 0.16], [w + 6, h + 30], [-6, h + 30]], ['soft', 'soft', 'cut', 'soft'], 12).q; P.poly(g, P.contour(q, 2, 6, 5), C.ink); P.poly(g, q, C.blue); g.save(); g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip(); for (let i = 0; i < 26; i++) P.line(g, `${i * w / 25 - 14},${h * 0.1},.6 ${i * w / 25 + 6},${h * 0.6},1.8 ${i * w / 25 + 22},${h + 20},.6`, '#0b1470', { seed: i }); for (let x = 6; x < w; x += 9) P.rule(g, x, h * 0.27, x + 5, h * 0.268, 1.8, C.sun, x); g.restore(); void n; }
  function pocketFront(g, x, y, w, ph, open, i) { P.bit(['pocket', w | 0, ph | 0, Math.round(open * 4), i].join(), [w + 24, ph + 34], (g) => { const b = 5 + open * 9, q = P.outline([[-w / 2, -ph / 2], [0, -ph / 2 + b], [w / 2, -ph / 2 - 1], [w / 2 - 3, ph / 2 + 12], [-w / 2 + 3, ph / 2 + 12]], ['soft', 'soft', 'cut', 'cut', 'cut'], 30 + i).q; P.poly(g, P.contour(q, 2, 5, 6), C.ink); P.poly(g, q, '#2439cf'); for (let k = 0; k <= 13; k++) { const u = k / 13, X = lerp(-w / 2 + 5, w / 2 - 5, u); P.rule(g, X - 2.4, -ph / 2 + 5 + Math.sin(u * Math.PI) * b, X + 2.4, -ph / 2 + 5 + Math.sin(u * Math.PI) * b, 1.9, C.sun, k); } P.oval(g, -w / 2 + 6, -ph / 2 + 6, 3.2, 3.2, C.ink); P.oval(g, -w / 2 + 5.4, -ph / 2 + 5.4, 2.4, 2.4, C.sun); P.oval(g, w / 2 - 6, -ph / 2 + 5, 3.2, 3.2, C.ink); P.oval(g, w / 2 - 6.6, -ph / 2 + 4.4, 2.4, 2.4, C.sun); }, 0.5)(g, x, y); }
  /* a move, as whoever sold you the sheet has drawn it: X's, and the stroke through them */
  const LINES = { straight: [[[0, 1], [1, 1], [2, 1]]], slant: [[[0, 2], [1, 1], [2, 0]]], long: [[[-0.5, 1], [0.5, 1], [1.5, 1], [2.5, 1]]], double: [[[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [0, 2]]], strike: [[[0, 1.6], [1, 1.6], [2, 1.6]]], steal: [] };
  function moveSign(g, id, x, y, size, o = {}) {
    if (!o.own && drawn('move_' + id)) { icon(g, 'move_' + id, x, y, size * 1.05, { palette: 'color' }); return; }
    P.bit(['move', id, o.ink || ''].join(), [104, 104], (g) => {
      const u = 27, at = ([c, r]) => [(c - 1) * u, (r - 1) * u], X = ([a, b], c, k = 1) => { P.line(g, `${a - 8 * k},${b - 8 * k},2 ${a},${b + 0.4},4.6 ${a + 9 * k},${b + 9 * k},2`, c, { seed: a * 7 + b | 0 }); P.line(g, `${a + 9 * k},${b - 9 * k},2 ${a},${b},4.6 ${a - 8 * k},${b + 9 * k},1.6`, c, { seed: a * 3 + b + 5 | 0 }); }, ink = o.ink || C.blue, seen = new Set();
      (LINES[id] || []).forEach((l) => l.forEach((p) => { const k = p.join(); if (!seen.has(k)) { seen.add(k); X(at(p), ink); } }));
      if (id === 'steal') { P.line(g, '-20,-4,2 -14,-20,3.4 6,-22,3 21,-6,3.4 15,15,3 -4,21,3.4 -20,9,2.4 -20,-6,1', C.ink, { seed: 3, dry: 0.1 }); X([0, 0], ink, 1.7); P.line(g, '26,-30,1 34,-22,4 30,-10,1', C.red); }
      if (id === 'strike') { for (const a of [0, 2]) { const [q, w] = at([a, 0]); P.line(g, `${q},${w + 20},1.4 ${q + 1},${w + 6},3 ${q},${w - 6},3`, C.red, { seed: a }); P.line(g, `${q - 7},${w + 1},1.6 ${q},${w - 8},3! ${q + 7},${w + 1},1.6`, C.red, { seed: a + 4 }); } }
      (LINES[id] || []).forEach((l, i) => { const a = at(l[0]), b = at(l[l.length - 1]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = 13 / d, x0 = a[0] - (b[0] - a[0]) * e, y0 = a[1] - (b[1] - a[1]) * e, x1 = b[0] + (b[0] - a[0]) * e, y1 = b[1] + (b[1] - a[1]) * e; P.line(g, `${x0},${y0 + 2},3 ${lerp(x0, x1, 0.4)},${lerp(y0, y1, 0.4) - 2},8 ${x1},${y1},3`, C.red, { seed: 50 + i, dry: 0.24, bristle: 1.6 }); });
    }, 0.5)(g, x, y, 0, size / 88);
  }

  // ================================================================ something you may take, on its own kind of paper
  const PAPER = { trinket: 'corner', trophy: 'poster', sheet: 'squared', sticker: 'backing', contraband: 'slip' }, STRIP = { trinket: 'case', trophy: 'case', sheet: 'moves', sticker: 'none', contraband: 'pockets' };
  /* the numbers in b that are not the same in a: those are written in red */
  const fresh = (a, b) => { const x = a.split(/\s+/), y = b.split(/\s+/); return x.length === y.length ? (i) => x[i] !== y[i] : () => false; };
  /* what the player reads about one thing on the desk */
  function say(run, id, of) {
    const t = thingOf(id, of === 'trophy' ? 'trinket' : of), how = R.room(run, id, of), F = R.fits ? R.fits(run, id, of === 'trophy' ? 'trinket' : of) : { styles: [], with: [], score: 0 }, o = { id, of, how, name: curly(t.name), flavor: curly(t.flavor || ''), styles: F.styles || [], with: F.with || [], score: F.score || 0, rarity: t.rarity || 'common', text: curly(t.text || ''), diff: null, plain: curly(W().plainOf ? W().plainOf(id, of) : '') };
    if (of === 'trinket' || of === 'trophy') { const g = R.grade(run, id); o.from = GRADES()[g]; if (how === 'better') { o.up = true; o.to = GRADES()[g + 1]; const a = textOf(run, id), b = textOf(run, id, g + 1); o.text = b; o.diff = fresh(a, b); } else if (how === 'best') { o.pay = Math.max(1, R.priceOf(run, id)); o.text = textOf(run, id); } else o.text = textOf(run, id); }
    if (of === 'sheet') { const l = (run.moves && run.moves[id]) || 1; o.who = t.hand; o.quote = curly(t.sheet || ''); o.level = l; if (R.moveAt) { o.was = R.moveAt(id, l).say; o.now = R.moveAt(id, l + 1).say; } }
    o.known = W().known ? W().known(o.text) : []; return o;
  }
  /* pieces of a notebook page, as they come off when somebody is in a hurry. The thing lies on the left of the first three, on the right of the others; the slanting rips are where nothing is written */
  const RIP = [
    { side: ['cut', 'torn', 'torn', 'torn', 'cut'], from: 0, q: (w, h) => [[0, 0], [w, h * 0.03], [w - 2, h * 0.62], [w - 52, h], [2, h * 0.95]] },
    { side: ['torn', 'torn', 'cut', 'cut', 'torn'], from: 4, q: (w, h) => [[4, h * 0.24], [w * 0.2, 0], [w, h * 0.05], [w, h], [0, h * 0.97]] },
    { side: ['torn', 'torn', 'torn', 'torn', 'ring'], from: 5, q: (w, h) => [[0, 0], [w * 0.9, h * 0.04], [w, h * 0.3], [w * 0.95, h * 0.96], [0, h]] },
    { side: ['torn', 'torn', 'cut', 'cut', 'torn'], from: 2, q: (w, h) => [[3, h * 0.09], [w * 0.74, 0], [w, h * 0.24], [w, h], [0, h]] },
    { side: ['torn', 'cut', 'torn', 'torn', 'torn'], from: 4, q: (w, h) => [[w * 0.03, 0], [w, h * 0.06], [w, h * 0.7], [w * 0.82, h], [0, h * 0.95]] },
    { side: ['torn', 'torn', 'torn', 'cut', 'cut'], from: 3, q: (w, h) => [[0, h * 0.05], [w * 0.6, 0], [w, h * 0.14], [w * 0.96, h * 0.98], [0, h]] },
  ];
  const hashy = (s, n) => BT.util.hash('q' + s) % n;
  /* which corner of a scrap stands up: the first of these under which nothing is written, or none. q: its corners, boxes: [x, y, w, h] of all that can be read */
  function folded(q, list, size, boxes) {
    const m = q.length, free = (i) => {
      const p = q[i], go = (b) => { const L = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; return [(b[0] - p[0]) / L * size * 1.4, (b[1] - p[1]) / L * size * 1.4]; }, a = go(q[(i + m - 1) % m]), b = go(q[(i + 1) % m]);
      for (let j = 0; j <= 8; j++) for (let l = 0; l <= 8; l++) { const x = p[0] + (a[0] * j + b[0] * l) / 8, y = p[1] + (a[1] * j + b[1] * l) / 8; if (boxes.some(([X, Y, w, h]) => x > X - 5 && x < X + w + 5 && y > Y - 5 && y < Y + h + 5)) return false; } return true;
    }, i = list.find(free); return i === undefined ? false : [i, size];
  }
  /* how one thing lies on its scrap, as big as it needs to be and no bigger. i: which one it is; they alternate, so that three scraps never look like a list
     lim: {w, h, roomy}. -> {kind, o (for Paper.make), w, h, ix, iy (the thing, from the middle), z} */
  function compose(s, lim, i, colors) {
    const flip = i % 2 === 1, of = s.of, kind = PAPER[of], big = lim.roomy, head = kind === 'slip' ? 35 : kind === 'backing' ? 26 : 0, dark = kind === 'poster', pid = of === 'contraband' && drawn('pocket_' + s.id) ? 'pocket_' + s.id : s.id, E = of === 'sheet' ? { l: -0.52, r: 0.52, t: -0.46, b: 0.46, w: 1.04, h: 0.92 } : extent(pid, of), g0 = P.ruler(), who = s.who || s.id;
    const rip = kind === 'corner' ? RIP[(hashy(s.id, 3) + i) % 3 + (flip ? 3 : 0)] : null, edge = !rip ? (dark ? 27 : 16) : rip.from === 5 ? 40 : rip.from === 0 || rip.from === 3 ? 29 : 20, pad = dark ? 24 : 18, tz0 = big ? 19 : 17, nz0 = big ? 32 : 27, foot = s.styles.length || s.with.length ? (big ? 35 : 28) : 0, more = of === 'sheet' ? (big ? 26 : 21) : 0;
    let z, iw, ih, tw, names, nz, f, nl, tall, share = 0.36;
    for (; ; share -= 0.03) {                                  // a long sentence gets more room, the thing a little less
      z = Math.min(lim.w * share / E.w, (lim.h - head) * (kind === 'squared' ? 0.72 : 0.88) / E.h, of === 'sticker' ? 150 : 182); iw = E.w * z; ih = E.h * z; const most = lim.w - iw - 8 - 13 - (flip ? edge : pad);
      nz = nz0; names = [s.name]; const one = P.handWidth(s.name, nz, { who }); if (one > most) { const k = most / one; if (nz * k >= 21.5 || !/\s/.test(s.name)) nz *= k; else { const q = s.name.split(' '); let best = 1e9; for (let j = 1; j < q.length; j++) { const a = q.slice(0, j).join(' '), b = q.slice(j).join(' '), m = Math.max(P.handWidth(a, 100, { who }), P.handWidth(b, 100, { who })); if (m < best) { best = m; names = [a, b]; } } nz = Math.min(big ? 30 : 25, 100 * most / best); } } nl = nz * 0.95;
      f = P.flow(g0, s.text, 0, 0, most, { size: tz0, dry: true, lines: 3 }); if (f.n > 3) f = P.flow(g0, s.text, 0, 0, most, { size: tz0, dry: true, lines: 4 }); const gap = f.size * (big ? 1.25 : 1.2); f.gap = gap; tall = names.length * nl + 3 + f.n * gap + more + foot; tw = Math.min(most, Math.max(f.w, 100, ...names.map((q) => P.handWidth(q, nz, { who })), s.footW = footing(g0, s, 0, 0, big, most, null)));
      if ((f.n <= 3 && tall <= lim.h - head - 18) || share <= 0.25) break;
    }
    const w = Math.round(Math.min(lim.w, iw + 8 + 13 + tw + (flip ? edge : pad))), h = Math.round(clamp(Math.max(ih * (rip || dark ? 0.94 : 1) + 14, tall + (dark ? 30 : 22)) + head, 96, Math.max(lim.h, tall + head + 20))), mid = flip ? w - 8 - iw / 2 : 8 + iw / 2, ix = mid - (E.l + E.r) / 2 * z, iy = head + (h - head) / 2 - (E.t + E.b) / 2 * z, x0 = flip ? edge : 8 + iw + 13, y0 = head + (h - head - tall) / 2 + nz * 0.8 + (dark ? 0 : 1), ty = y0 + (names.length - 1) * nl + f.gap * 1.06 + 2, ry = ty + (f.n - 1) * f.gap + more + foot * 0.76;
    const o = { seed: s.id + of, margin: 28, curl: false }, flowed = { size: f.size, gap: f.gap, lines: f.n, balance: true, known: s.known }, spots = [], feet = foot ? footing(g0, s, x0, ry, big, tw, null, spots) : 0;
    P.flow(g0, s.text, x0, ty, tw + 1, Object.assign({ dry: true }, flowed)).known.forEach((q) => spots.push({ word: q.id, x: q.x, y: q.y, w: q.w, h: q.h })); if (more) spots.push({ word: 'level', x: x0, y: ty + (f.n - 1) * f.gap + more - 20, w: 120, h: 24 });
    /* all that is written on it. No corner may be folded over any of that */
    const written = names.map((q, j) => [x0, y0 + j * nl - nz * 0.76, P.handWidth(q, nz, { who }), nz]).concat([[x0, ty - f.size * 0.8, f.w, f.n * f.gap]], foot ? [[x0, ry - 24, feet, 28]] : []);
    if (rip) { const q = rip.q(w, h); Object.assign(o, { from: rip.from, side: rip.side, corners: q, wild: 4, line: Math.round(ty + 4.5), gap: f.gap, holes: flip ? undefined : false, curl: folded(q, flip ? [3] : rip.from === 4 ? [2, 3] : [1, 3], big ? 20 : 16, written) }); }
    if (kind === 'slip') Object.assign(o, { title: ((W().paper || {}).slip || {}).title, curl: folded([[0, 0], [w, 0], [w, h], [0, h]], flip ? [3, 2] : [2, 3], 18, written) }); if (kind === 'squared') Object.assign(o, { square: big ? 14 : 13 }); if (dark) Object.assign(o, { colors, at: [mid, iy], quiet: [x0 - 9, 10, tw + 18, h - 20] });
    o.paint = (g, S) => {
      const ink = dark ? (colors || {}).pale || C.pale : C.ink; if (kind === 'corner' || kind === 'slip') splash(g, mid, head + (h - head) / 2, Math.min(iw, ih) * 0.53, of === 'contraband' ? C.sun : RARE[s.rarity], BT.util.hash(s.id) % 9999); if (kind === 'squared') scribbles(g, S, w, h, flip);
      const pen = dark ? (colors || {}).accent || C.sun : of === 'contraband' || of === 'sticker' ? C.ink : of === 'sheet' ? C.blue : PEN[s.rarity]; names.forEach((q, j) => P.hand(g, q, x0, y0 + j * nl, nz, pen, { who }));
      P.flow(g, s.text, x0, ty, tw + 1, Object.assign({ color: ink, num: s.diff ? undefined : dark ? pen : undefined, marked: s.diff, blue: dark ? pen : undefined }, flowed)); if (of === 'sheet') P.hand(g, tell1('level', { a: s.level, b: s.level + 1 }), x0, ty + (f.n - 1) * f.gap + more, big ? 22 : 19, C.red, { who: 'teacher', fat: 0.03 });
      footing(g, s, x0, ry, big, tw, dark ? ink : null);
    };
    return { kind, o, w, h, ix: ix - w / 2, iy: iy - h / 2, z, flip, spots, name: nz, size: f.size, lines: f.n, tall: tall + head, written };      // spots: what explains itself when it is touched. The last five only for whoever checks that everything can be read
  }
  /* the last line: which ways of playing it is for, and what of yours it goes with. dry (nothing to draw on): only how wide it would like to be. spots: where its pictures are, for the finger */
  function footing(g, s, x, y, big, most, light, spots = []) {
    const m = big ? 28 : 23, dry = light === null && g === P.ruler(), c = light || C.red, word = tell1('styles'), mineW = tell1('yours'), wide = (t, z) => P.handWidth(t, z, { who: 'teacher' }), upW = s.up ? wide(mineW, 17) + wide(s.from, 22) + wide(s.to, 28) + 37 : 0; let X = x; if (!s.up || upW + s.styles.length * (m + 4) <= most - (s.to.length > 1 ? 44 : 14)) s.styles.forEach((q) => { if (!dry) mark(g, q, X + m / 2, y - m * 0.2, m, light || C.ink); spots.push({ style: q, x: X, y: y - m * 0.7, w: m, h: m }); X += m + 4; });
    if (s.up) { X += 4; spots.push({ word: 'grade', up: true, x: X, y: y - 22, w: upW, h: 26 }); if (!dry) P.hand(g, mineW, X, y, 17, c, { who: 'teacher', fat: 0.02 }); X += P.handWidth(mineW, 17, { who: 'teacher' }) + 5; if (!dry) P.hand(g, s.from, X, y, 22, c, { who: 'teacher', fat: 0.05 }); X += P.handWidth(s.from, 22, { who: 'teacher' }) + 3; if (!dry) P.doodle(g, 'arrow', X + 11, y - 6, 24, c); X += 25; if (!dry) P.hand(g, s.to, X, y + 1, 28, c, { who: 'teacher', fat: 0.09 }); X += P.handWidth(s.to, 28, { who: 'teacher' }); return X - x; }
    if (s.with.length) { X += 5; const w1 = P.handWidth(word, 17, { who: 'teacher' }); if (!dry) P.hand(g, word, X, y, 17, c, { who: 'teacher', fat: 0.02 }); X += w1 + 5; const q = m * 1.16, n = Math.max(1, Math.min(3, s.with.length, Math.floor((x + most - X) / q + 0.15))); spots.push({ pals: s.with.slice(0, n), x: X - w1 - 5, y: y - m * 0.8, w: w1 + 5 + n * q, h: m * 1.1 }); for (let i = 0; i < n; i++) { if (!dry) fit(g, s.with[i], 'trinket', X + q / 2, y - m * 0.24, q * 0.94, q * 0.94); X += q; } }
    else for (const q of s.styles.slice(0, 1)) { const t = ((R.STYLES || {})[q] || {}).name; if (!t || s.styles.length > 1) break; g.font = '17px FellSC'; const tw = g.measureText(t).width; if (X + 2 + tw - x > most) break; if (!dry) P.print(g, t, X + 2, y, 17, light || C.ink, { font: 'FellSC' }); X += 2 + tw; spots[spots.length - 1].w += tw; }
    return X - x;
  }
  /* a picture as big as it can be in a box, whatever its shape */
  function fit(g, id, of, x, y, w, h, o) { const E = extent(id, of), z = Math.min(w / E.w, h / E.h); icon(g, id, x - (E.l + E.r) / 2 * z, y - (E.t + E.b) / 2 * z, z, Object.assign({ palette: 'color' }, o)); return z; }
  /* a sheet somebody has filled to the last square: rows of writing that nobody but him can read */
  function scribbles(g, S, w, h, flip) { const n = Math.floor((h - 26) / 11); for (let i = 0; i < n; i++) { const y = 28 + i * 11, l = 12 + 30 * S.R(); if (i % 6 === 3) continue; P.scrawl(g, flip ? 14 : w - 13 - l, y, l, 4.2, '#7f9fd8', S.seed + i); if (i < 2 || i > n - 3) P.scrawl(g, flip ? w - 20 - l * 2 : 16, y, l * 2, 4.2, '#7f9fd8', S.seed + i + 50); } }

  // ================================================================ the desk itself
  /* where things are, for a desk of this size. big: the screen of the case, which lies on top and is large there */
  function planOf(w, h1, st, sb, big) {
    const low = h1 < 700, stripH = low ? 82 : 94, top = st + (low ? 74 : 104), floor = h1 - sb - stripH - (low ? 12 : 22), y = floor + (low ? 6 : 10), bw = 54;
    return { W: w, H: h1, st, sb, low, stripH, top, floor, strip: big ? { x: 10, y: top + 2, w: w - 20, h: low ? 226 : Math.min(300, h1 * 0.36), rows: 2, bw: 50, bh: low ? 56 : 64, px: w - 36, py: st + (low ? 34 : 46) } : { x: 9, y, w: w - bw - 34, h: stripH, bw, bh: stripH * 0.82, px: w - bw / 2 - 11, py: y + stripH * 0.52 } };
  }
  /* pictures painted before anybody looks (UI.desk.ahead, or while the candy is being counted), and used up by whoever needs them */
  const ready = new Map(), once = (key, make) => { const v = ready.get(key); if (v) { ready.delete(key); return v; } return make(); }, forget = () => { ready.forEach((v) => { if (v.free) v.free(); else drop(v); }); ready.clear(); };
  const woodKey = (run, G, d, light, big) => ['wood', G.W, G.H, d, light, !!big, run.seed, run.period, run.stats ? run.stats.pages : 0].join();
  /* cut into this desk: other people's names, and a few of the words that belong here. Every room has another desk */
  function woodOf(run, G, d, light, big) {
    const w = G.W, h1 = G.H, cv = canvas(Math.round(w * d), Math.round(h1 * d)), g = cv.getContext('2d'), sd = BT.util.hash('desk' + run.seed + run.period + (run.stats ? run.stats.pages : 0)), words = ((W().paper || {}).carved || ['help', 'X + O']).slice(), q = rnd(sd % 9999 + 1), got = []; while (got.length < 4 && words.length) got.push(words.splice(q() * words.length | 0, 1)[0]);
    g.setTransform(d, 0, 0, d, 0, 0); const y = G.top - 6, cy = (k) => lerp(y + 30, G.floor - 20, k);
    cv.lit = P.wood(g, w, h1, { seed: sd % 99991, light, pane: [w * 0.16, y, w * 0.9, G.floor - y + 26, -0.24], hole: big ? null : [w - 31, G.st + 31, 19], carved: [[got[0], w * 0.24, cy(0.09), 17, -0.04, { max: w * 0.66 }], [['#', '\u2665', '*', '@'][sd % 4], w * 0.78, cy(0.46), 44, 0.14], [got[1], w * 0.1, cy(0.68), 17, 0.03, { max: w * 0.55 }], [got[2], w * 0.42, cy(0.9), 15, -0.05, { max: w * 0.5 }]] }).lit; return cv;
  }
  /* everything the screens share: the wood, the strip of what is yours, the words cut into the desk, and how a scrap comes, is held and goes */
  function open(p, run, on, o = {}) {
    const D = { run, on: on || (() => {}), over: false, cut: null, scraps: [], loose: [], world: o.world || null }, [st, sb] = vh(), light = (o.world && o.world.deep) || C.deep; let wd = null, T = null;
    P.table(p, { back: (g) => { if (wd) g.drawImage(wd, 0, 0, T.W, T.H); if (D.by && wd) passing(g); if (D.cut) heading(g); }, over: (g) => { if (D.front) D.front(g); },
      size: (t) => { if (T && o.again) { o.again(); return; } T = D.T = t; Object.assign(D, planOf(T.W, T.H, st, sb, o.case)); drop(wd); wd = once(woodKey(run, D, T.D, light, o.case), () => woodOf(run, D, T.D, light, o.case)); },
      free: () => { drop(wd); if (D.mine) D.mine.free(); forget(); if (D.free) D.free(); } });
    /* what is yours lies at the lower edge */
    const lay = D.lay = (kind) => { if (!D.belt) { D.mine = strip(T, run, D.strip); D.belt = T.add({ z: 3, x: 0, y: 0, draw: D.mine.draw }); } D.mine.sync(kind); return D.mine; };

    /* somebody walks past the window outside, stops, and looks in. It is whoever waits at the end of this period */
    function passing(g) {
      const { p: u, dir } = D.by, room = BT.Cine && BT.Cine.ROOMS && BT.Cine.ROOMS[run.map && run.map.boss], who = (room && room.who) || '-46,60! -38,26 -14,16 -18,-4 -24,-22 -14,-40 4,-44 20,-34 22,-14 15,6 14,16 38,26 46,60!', E = (room && room.eyes) || [-6, -14, 10, -14, 4], k = (D.floor - D.top) / 128, a = clamp(u / 0.4), b = clamp((u - 0.64) / 0.36), x = lerp(T.W * 1.5, T.W * 0.56, a * (2 - a)) - T.W * 1.3 * b * b, step = (a < 1 ? 1 - a : b) * 7 * Math.abs(Math.sin(u * 26));
      D.by.path = D.by.path || new Path2D(Ink.sample(Ink.pts(who), true, 3).map(([X, Y], i) => (i ? 'L' : 'M') + X.toFixed(1) + ' ' + Y.toFixed(1)).join('') + 'Z'); g.save(); g.clip(wd.lit); g.translate(dir > 0 ? x : T.W * 1.1 - x, D.floor + 26); g.transform(1, 0, -0.24, 1, 0, 0); g.translate(0, -60 * k - step); g.scale(k * dir, k); g.fillStyle = C.ink; g.fill(D.by.path); g.fillRect(-46, 58, 92, 40);
      const open = clamp((u - 0.45) / 0.03) * clamp((0.62 - u) / 0.03) * (Math.abs(u - 0.54) < 0.008 ? 0.1 : 1); if (open > 0) { g.fillStyle = light; for (const [ex, ey] of [[E[0], E[1]], [E[2], E[3]]]) { g.beginPath(); g.ellipse(ex, ey, E[4] * 1.1, E[4] * open, 0, 0, TAU); g.fill(); } g.fillStyle = C.ink; for (const [ex, ey] of [[E[0], E[1]], [E[2], E[3]]]) { g.beginPath(); g.ellipse(ex + 0.8, ey + E[4] * 0.35, E[4] * 0.36, E[4] * 0.42 * open, 0, 0, TAU); g.fill(); } } g.restore();
    }
    (async () => { for (let i = 0; !D.over; i++) { await T.wait(i ? 24000 : 7000 + hashy(run.seed + 'w' + run.candy, 3000)); if (D.over || T.moving || calm()) continue; D.by = { p: 0, dir: hashy(run.seed + 'd' + run.candy + i, 2) ? 1 : -1 }; sfx('passer_by'); await T.play(3600, (q) => { D.by.p = q; }); D.by = null; T.wake(); } })();

    // ---- the words in the wood: they are cut while the first things land
    function heading(g) { const c = D.cut, x = 16, y = st + (D.low ? 37 : 50), size = D.low ? 27 : 36; P.carve(g, c.big, x, y, size, { max: T.W - (o.case ? 150 : 88), upto: c.p, w: 2, color: C.sun, dark: null, seed: 7 }); if ((c.p >= 1 || calm()) && !D.hush) { g.save(); P.flow(g, c.small, x, y + (D.low ? 29 : 27), subW(), { size: D.low ? 16 : 19, color: C.pale, num: C.pale, lines: D.low ? 1 : 2, min: 16, italic: true, balance: false }); g.restore(); } }
    /* on a short telephone there is one line under the heading, right below the moon: of all that could stand there, one that fits */
    const subW = () => T.W - (o.case ? 140 : D.low ? 26 : 84); D.sub = (list, seed) => { const ok = (list || []).filter((q) => P.flow(P.ruler(), curly(q), 0, 0, subW(), { size: D.low ? 16 : 19, min: 16, italic: true, dry: true, lines: D.low ? 1 : 2, balance: false }).n <= (D.low ? 1 : 2)); return pickOne(ok.length ? ok : list, seed); };
    D.title = (big, small) => { big = curly(big); small = curly(small || ''); if (D.cut && D.cut.big === big) { if (D.cut.small !== small) { D.cut.small = small; T.wake(); } return; } D.cut = { big, small, p: 0 }; T.play(Math.min(420, 30 * big.length), (q) => { if (D.cut) D.cut.p = q; }); UI.live(big + '. ' + D.cut.small); };

    // ---- a scrap: anything with a sheet. dark 0..1: it has sunk back into the night. mine 0..1: this is the one, with a yellow rim round it and a strip of tape on it
    D.scrap = (sheet, x, y, more) => T.add(Object.assign({ sheet, x, y, z: 10, rot: 0, k: 1, lift: 0, bend: 0, turn: 0, act: null, ap: 0, dark: 0, mine: 0, w: sheet.w, h: sheet.h, draw(g, q) {
      if (q.act) P.act[q.act](g, sheet, q.x, q.y, q.ap, Object.assign({ rot: q.rot, k: q.k }, q.ao)); else if (q.dark > 0.99) { inTheDark(g, q, 1); return; } else if (q.mine > 0) { rim(g, q); sheet.draw(g, q.x, q.y, Object.assign({ shadow: false }, pick6(q))); } else sheet.draw(g, q.x, q.y, q);
      if (q.top) { const a = q.act && P.pose[q.act] ? P.pose[q.act](q.ap, q.ao) : null, k = q.k * (a ? a.k : 1) * (1 + (a ? a.lift : q.lift) * 0.035); g.translate(q.x + (a ? a.x : 0), q.y + (a ? a.y - (a.wave ? a.wave(0) * 0.55 : 0) : 0)); g.rotate(q.rot + (a ? a.rot : 0)); g.scale(k, k); q.top(g, q); }
      if (q.dark > 0 && !q.act) { if (q.top) g.setTransform(T.D, 0, 0, T.D, 0, 0); inTheDark(g, q, q.dark); }
    }, free() { sheet.free(); } }, more));
    const pick6 = (q) => ({ rot: q.rot, k: q.k, lift: q.lift, bend: q.bend, sx: q.sx, sy: q.sy });
    /* the same scrap in the one colour of the night, painted once */
    function inTheDark(g, q, a) { const s = q.sheet, f = s.front; if (!f) return; if (!q.night) q.night = nightOf(s, light); s.front = q.night; g.save(); g.globalAlpha = a; s.draw(g, q.x, q.y, Object.assign({ shadow: a > 0.99 ? undefined : false }, pick6(q))); g.restore(); s.front = f; }
    D.act = (q, act, ms, ao, keep) => { q.act = act; q.ao = ao || {}; q.ap = 0; return T.play(ms || P.TIME[act], (t) => { q.ap = t; }).then(() => { if (!keep) q.act = null; }); };
    D.fling = async (q, from, spin, pitch = 0) => { q.hide = false; D.act(q, 'land', P.TIME.land, { from, spin }); await T.wait(P.TIME.land * 0.52); sfx('paper_land', { pitch }); buzz(7); if (D.belt) D.jolt = 1; await T.wait(P.TIME.land * 0.48); };
    /* A note is held up over the title. What the thing does for you, big enough to read at arm's length, and the joke below it, smaller. Or one word, or one little picture, if that is what you touched.
       o: {hit: [tag, was, now], sign: a style, head, text, small, plain: the small line is no joke} */
    D.note = null; D.hold = (o, tilt) => {
      const w2 = Math.min(T.W - 12, 430), room = w2 - 32, g0 = P.ruler(), f = P.flow(g0, curly(o.text), 0, 0, room, { size: D.low ? 17.5 : 19.5, gap: D.low ? 20 : 22.5, dry: true, lines: 3 }), s = o.small ? P.flow(g0, curly(o.small), 0, 0, room, { size: 16, gap: 18, dry: true, lines: 2, italic: !o.plain }) : null, top = D.low ? 9 : 12, a = o.hit ? 25 : 0, b = o.head ? (D.low ? 25 : 28) : 0, h2 = Math.round(top + a + b + f.h + (s ? s.h + 4 : 0) + top - 1);
      const sheet = P.make('sticky', w2, h2, { seed: o.text, curl: folded([[0, 0], [w2, 0], [w2, h2], [0, h2]], [2], 13, [[16, 0, s ? s.w : f.w, h2]]), print: () => {}, paint(g) {
        let y = top, X = 16; if (o.hit) { X += red(g, o.hit[0], X, y + 17, 19) + 8; X += P.hand(g, o.hit[1], X, y + 17, 21, C.ink, { who: 'teacher', fat: 0.03 }) + 4; P.doodle(g, 'arrow', X + 12, y + 11, 24, C.red); red(g, o.hit[2], X + 28, y + 18, 26, { fat: 0.09 }); y += a; }
        if (o.head) { X = 16; if (o.sign) { mark(g, o.sign, X + 13, y + 11, 28, C.ink); X += 33; } red(g, o.head, X, y + 18, D.low ? 22 : 24, { fat: 0.05, max: room - X + 16 }); y += b; }
        P.flow(g, curly(o.text), 16, y + f.size * 0.84, room, { size: f.size, gap: f.gap, lines: 3 }); y += f.h + 4; if (s) P.flow(g, curly(o.small), 16, y + 13, room, { size: s.size, gap: 18, lines: 2, italic: !o.plain, color: o.plain ? C.red : C.ink, num: o.plain ? C.red : C.ink });
      } });
      D.unhold(true); D.hush = true; const me = D.note = D.scrap(sheet, T.W / 2, -h2, { rot: tilt ? 0.009 : -0.009, z: 28 }); const y3 = D.st + 5 + h2 / 2; me.end = y3 + h2 / 2; T.move(me, { y: y3 }, 270, outBack); UI.live((o.head ? o.head + '. ' : '') + o.text);
    };
    D.unhold = (gone) => { const me = D.note; if (!me) return; D.note = null; if (!gone) { D.hush = false; T.wake(); } T.play(120, (p) => { me.y -= 14 * p; me.rot += 0.004; }, inCubic).then(() => { T.remove(me); if (me.free) me.free(); }); };
    /* what lies under the finger: a word or a picture (spots, in the scrap's own coordinates), or nothing of the kind. A finger is wider than a word, so the nearest one counts, but only if it is really meant */
    D.under = (q, e, spots, reach) => {
      if (!e || !e.detail || !T.spot || !spots) return null; const [x, y] = T.spot(e), k = q.k * (1 + q.lift * 0.035), c = Math.cos(-q.rot), n = Math.sin(-q.rot), dx = (x - q.x) / k, dy = (y - q.y) / k, X = dx * c - dy * n + q.w / 2, Y = dx * n + dy * c + q.h / 2, far = (z) => Math.hypot(Math.max(z.x - X, 0, X - z.x - z.w), Math.max(z.y - Y, 0, Y - z.y - z.h) * 1.3);
      const best = spots.reduce((a, z) => (!a || far(z) < far(a) ? z : a), null); return best && far(best) <= reach ? best : null;
    };
    /* one word, or one of the little pictures: exactly that one */
    D.explain = (z) => {
      const G = (W().glossary || {})[z.word]; sfx('card_hover'); buzz(5); { const tips = (UI.meta && UI.meta.get().tips) || []; if (UI.meta && !tips.includes('words')) UI.meta.set({ tips: tips.concat('words') }); }
      if (z.style) { const t = (R.STYLES || {})[z.style] || {}; D.hold({ sign: z.style, head: t.name, text: t.text, small: tell1('same'), plain: true }, 1); } else if (z.pals) { const l = z.pals.map((id) => R.TRINKETS[id].name); D.hold({ head: tell1('styles') + ' ' + l[0], text: tell1('pals', { things: l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] }) }, 0); } else if (G) D.hold({ head: G.name, text: z.up ? tell1('yours2') : G.say, small: z.up ? G.say : '', plain: true }, 0);
    };
    /* outside of a pick a note goes away with the next touch */
    p.addEventListener('pointerdown', () => { if (D.note && !D.scraps.length) D.unhold(); }, true);
    /* into a ball and off the desk, away from where your thumb is */
    D.toss = async (q, dir) => { T.unbutton(q); q.z = 30; sfx('crumple', { vol: 0.8 }); if (q.dress) q.dress(); if (q.dark > 0.5 && q.night && q.sheet.front) { drop(q.sheet.front); q.sheet.front = q.night; q.night = null; } q.dark = 0; await D.act(q, 'crumple', P.TIME.crumple, {}, true); sfx('paper_flick'); await D.act(q, 'flick', P.TIME.flick, { to: dir || [T.W * 1.1, -T.H * 0.35] }, true); T.remove(q); sheetGone(q); };
    const sheetGone = (q) => { drop(q.night); q.night = null; if (q.free) q.free(); };
    /* n candies hop from a to the bag, one after the other. count: they are added to the number on it as they fall in */
    D.sweets = (n, from, o2 = {}) => { const S = D.mine, many = Math.min(n, 12), gap = o2.gap || 45, all = []; for (let i = 0; i < many; i++) { const a = typeof from === 'function' ? from(i) : { x: from.x + (hashy(i, 9) - 4) * 5, y: from.y + (hashy(i + 'y', 7) - 3) * 4, rot: i }, worth = Math.floor(n * (i + 1) / many) - Math.floor(n * i / many), q = T.add({ x: a.x, y: a.y, z: 40 + i * 0.01, rot: a.rot || 0, hide: !!o2.late, draw(g, q) { sweet(g, q.x, q.y, 50 * (q.s || 1), q.rot, i); } }); all.push((async () => { await T.wait(i * gap); q.hide = false; const x = q.x, y = q.y, r = q.rot, tx = S.px, ty = S.y + 4, up = Math.min(70, 26 + Math.abs(y - ty) * 0.18); await T.play(230, (p) => { q.x = lerp(x, tx, p); q.y = lerp(y, ty, p * p) - up * hump(p) * (1 - p * 0.4); q.rot = r + p * 5; q.s = 1 - 0.35 * p; }); T.remove(q); S.add(worth); sfx('candy_one', { step: i }); })()); } return Promise.all(all); };
    /* a tap on nothing hurries whatever is still moving */
    p.addEventListener('pointerdown', (e) => { if (D.over || (e.target.closest('button') && !T.moving)) return; const me = D.haste = {}; T.rate = 3.4; T.wait(2600).then(() => { if (D.haste === me) T.rate = 1; }); });
    D.done = () => { D.over = true; T.free(); };
    return D;
  }

  // ================================================================ pick one
  /* the picture of a thing, live, as it is held: a shadow of ink under it that moves away as it comes up */
  function item(g, id, of, x, y, size, o = {}) {
    const up = o.up || 0; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(o.sx || 1, o.sy || 1);
    if (of === 'sticker') BT.Stickers.draw(g, id, 0, 0, size, { t: o.t, lift: up, gloss: o.gloss }); else if (of === 'sheet') moveSign(g, id, 0, 0, size, { own: true, ink: C.blue }); else { const q = of === 'contraband' && drawn('pocket_' + id) ? 'pocket_' + id : id; if (up > 0.02) { g.save(); const c = Math.cos(-(o.rot || 0)), s = Math.sin(-(o.rot || 0)), dx = 4 + up * 9, dy = 6 + up * 15; g.translate(dx * c - dy * s, dx * s + dy * c); icon(g, q, 0, 0, size, { solid: C.ink }); g.restore(); } icon(g, q, 0, 0, size, { palette: 'color', t: o.t }); }
    g.restore();
  }
  function nightOf(sheet, light) {
    const f = sheet.front, cv = canvas(f.width, f.height), g = cv.getContext('2d'), [r, b, c] = [1, 3, 5].map((i) => parseInt(light.slice(i, i + 2), 16)); g.drawImage(f, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${r * 0.72 + 62 | 0}, ${b * 0.72 + 62 | 0}, ${c * 0.72 + 62 | 0})`; g.fillRect(0, 0, f.width, f.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(f, 0, 0); return cv;
  }
  /* under the one that has been chosen: its shadow, and a fat yellow edge with ink round it. mine: 0..1 how far it has come out */
  function rim(g, q) {
    const s = q.sheet, k = q.k * (1 + q.lift * 0.035), e = q.mine, R0 = q.rims || (q.rims = [[3.4, 7], [8.5, 13]].map(([a, b], i) => { const p = new Path2D(); P.contour(s.ink, a, b, 77 + i).forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }));
    g.save(); g.translate(q.x + 2.4 + q.lift * 8, q.y + 3.8 + q.lift * 12); g.rotate(q.rot); g.scale(k, k); g.fillStyle = C.ink; g.fill(R0[1]); g.restore();
    g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(k * lerp(0.96, 1, e), k * lerp(0.9, 1, e)); g.fillStyle = C.ink; g.fill(R0[1]); g.fillStyle = C.sun; g.fill(R0[0]); g.restore();
  }
  /* a scrap as a picture: painted with the thing on it, the bare paper under the thing kept, so that it can be taken off */
  function bakeScrap(of, s, m, light) {
    const sheet = P.make(m.kind, m.w, m.h, m.o), d = sheet.D, r = m.z * 0.8, lx = m.ix + m.w / 2, ly = m.iy + m.h / 2, patch = canvas(r * 2 * d, r * 2 * d), X = Math.round((lx - r + sheet.m) * d), Y = Math.round((ly - r + sheet.m) * d); patch.getContext('2d').drawImage(sheet.front, -X, -Y); let on = false;
    const b = { sheet, dress() { if (on || !sheet.front.width) return; on = true; sheet.mark((g) => { if (of === 'sheet') moveSign(g, s.id, lx, ly, m.z, { own: true, ink: C.blue }); else item(g, s.id, of, lx, ly, m.z, { up: of === 'sticker' ? 0 : 0.05 }); }); },
      bare() { if (!on || !sheet.front.width) return; if (of === 'sheet') return; on = false; const g = sheet.front.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(X, Y, patch.width, patch.height); g.drawImage(patch, X, Y); if (of === 'sticker') sheet.mark((g) => BT.Stickers.hole(g, s.id, lx, ly, m.z)); }, get on() { return on; }, free() { sheet.free(); drop(patch); drop(b.night); } };
    b.dress(); b.night = light ? nightOf(sheet, light) : null; return b;
  }
  /* what lies where for a pick of n. Every scrap is as big as what is on it. What is left of the desk is shared out between them; if they need more they lie on each other a little */
  function layOut(G, run, lot, colors) {
    const n = lot.ids.length, rowH = G.low ? 45 : 54, y1 = G.floor - rowH, pitch = (y1 - G.top) / n, lim = { w: Math.min(G.W - 14, 420), h: Math.min(pitch * 1.06 + 2, 222), roomy: pitch > 168 }, says = lot.ids.map((id) => say(run, id, lot.of)), forms = says.map((s, i) => compose(s, lim, i, colors)), sum = forms.reduce((q, m) => q + m.h, 0), free = y1 - G.top + 3 - sum, between = clamp(free / Math.max(1, n - (free > 0 ? 0 : 1)), -40, 26); let y2 = G.top + (free > 0 ? Math.max(0, (free - between * (n - 1)) * 0.45) : 0);
    const boxes = forms.map((m, i) => { const y = y2 + m.h / 2, room = Math.max(0, G.W - 8 - m.w) / 2, side = n === 1 ? 0 : i % 2 ? 1 : -1; y2 += m.h + between; return { x: G.W / 2 + side * Math.min(room, 26) * 0.92, y, rot: [-0.026, 0.021, -0.014, 0.026][i % 4] * (m.w > G.W * 0.9 ? 0.85 : 1.25) }; });
    return { rowH, y1, between, says, forms, boxes, keys: says.map((s, i) => ['scrap', lot.of, s.id, i, n, G.W, G.H, run.tv, s.how].join()) };
  }
  /* nothing of yours is in the way when it is about stickers: the scraps get that room as well */
  const roomFor = (G, of) => (of === 'sticker' ? Object.assign({}, G, { floor: G.H - G.sb - (G.low ? 8 : 18) }) : G);
  /* jobs that paint the scraps of a pick, one each */
  const bakery = (run, G0, lot, colors) => { const G = roomFor(G0, lot.of); let L = null; return lot.ids.map((id, i) => () => { L = L || layOut(G, run, lot, colors); if (!ready.has(L.keys[i])) ready.set(L.keys[i], bakeScrap(lot.of, L.says[i], L.forms[i], (colors && colors.deep) || C.deep)); }); };
  function makeScrap(D, lot, s, m, i, box, key) {
    const { T } = D, id = s.id, of = lot.of, b = once(key, () => bakeScrap(of, s, m, (D.world && D.world.deep) || C.deep));
    return D.scrap(b.sheet, box.x, box.y, { id, i, of, say: s, m, box, rot: box.rot, hide: true, dress: b.dress, bare: b.bare, free: b.free, night: b.night,
      /* where the thing is on the screen right now */
      spot() { const q = this, k = q.k * (1 + q.lift * 0.035), c = Math.cos(q.rot), n = Math.sin(q.rot); return { x: q.x + (m.ix * c - m.iy * n) * k, y: q.y + (m.ix * n + m.iy * c) * k, size: m.z * k }; },
      top(g, q) { if (b.on || q.empty || of === 'sheet') return; const v = calm() ? 0 : Math.sin(T.t * 3.2 + i); item(g, id, of, m.ix, m.iy - 5 * q.lift - v * 1.6, m.z * (1 + 0.07 * q.lift), { up: q.lift * 0.7, rot: v * 0.035, t: T.t }); } });
  }
  const fly = (D, id, of, a, b, ms, o = {}) => { const T = D.T, q = T.add({ x: a.x, y: a.y, z: o.z || 45, draw(g, q) { item(g, id, of, q.x, q.y, q.size, { up: q.up, rot: q.rot, sx: q.sx, sy: q.sy, t: T.t }); } }); Object.assign(q, { size: a.size, up: 0.4, rot: 0, sx: 1, sy: 1 }); const arc = o.arc === undefined ? Math.min(120, 40 + Math.hypot(b.x - a.x, b.y - a.y) * 0.22) : o.arc;
    return T.play(ms, (p) => { const e = p * (0.35 + 0.65 * p); q.x = lerp(a.x, b.x, e); q.y = lerp(a.y, b.y, e) - arc * hump(p) * (1 - 0.3 * p); q.size = lerp(a.size, b.size, smooth(0.1, 1, p)); q.up = 0.4 + 0.5 * hump(p) - 0.4 * p; q.rot = (o.spin || 0) * (1 - Math.cos(p * Math.PI)) / 2 * TAU + 0.35 * hump(p); q.sx = 1 - 0.1 * hump(p); q.sy = 1 + 0.12 * hump(p); }).then(() => { T.remove(q); }); };
  /* it goes into a loop: the elastic gives, snaps back, and what lies next to it feels it */
  async function into(D, i) { const S = D.mine, T = D.T, q = S.slots[i]; if (!q) return; sfx('case_in'); buzz(12); await T.play(380, (p) => { q.k = 1 + 0.26 * wobble(p, 22, 6); q.open = (1 - p) * 0.5 * Math.abs(Math.cos(p * 14)); q.hop = 7 * wobble(p, 16, 6); for (const d of [-1, 1]) { const z = S.slots[i + d]; if (z) z.rot = d * 0.11 * wobble(p, 20, 6); } }); q.k = 1; q.open = q.hop = 0; S.slots.forEach((z) => { z.rot = 0; }); }

  async function pick(D, lot) {
    const { T, run } = D, of = lot.of, ids = lot.ids.slice(), n = ids.length, Wd = W().desk || {}, words = (n === 1 && Wd.one) || Wd[lot.why === 'kit' || lot.why === 'detention' && of === 'trinket' ? lot.why : of] || ['Pick one', ['']], S = D.lay(STRIP[of]), isThing = of === 'trinket' || of === 'trophy';
    const G = roomFor(D, of), { rowH, y1, between, says, forms, boxes, keys } = layOut(G, run, lot, D.world); T.play(200, (p) => { S.bag = of === 'sticker' ? p : S.bag * (1 - p); });
    let cur = null, busy = true, go = null, out = null, held = null, over = null, finish; const end = new Promise((ok) => { finish = ok; });
    D.title(words[0], run.period < 2 && of !== 'trophy' && UI.meta && !(UI.meta.get().tips || []).includes('words') && says.some((q) => q.known.length) ? tell1('touch') : D.sub(words[1], run.seed + (run.stats ? run.stats.pages * 7 : 0) + n));      // whoever has never touched a blue word is told once a day that it answers
    const scraps = []; for (let i = 0; i < n; i++) { scraps.push(makeScrap(D, lot, says[i], forms[i], i, boxes[i], keys[i])); await T.wait(1); } D.scraps = scraps;

    // ---- the little ones: leave it, take it
    const BACK = 0.87, row = y1 + rowH / 2 + 1, small = (kind, text, w2, o, paint) => P.make(kind, w2, D.low ? 40 : 46, Object.assign({ seed: text, curl: false, paint }, o));
    const n0 = lot.pass || 1, passW = 158, pass = D.scrap(small('corner', 'pass', passW, { from: 4, holes: false, line: 31, wild: 4 }, (g, q) => { const y = q.h / 2 + 8, a = P.hand(g, tell1('leave'), 14, y, 23, C.ink, { who: 'c', max: 84 }), b = P.hand(g, '+' + n0, 21 + a, y, 22, C.red, { who: 'teacher', fat: 0.06 }); sweet(g, 21 + a + b + 20, y - 7, 32, 0.2, 1); }), 10 + passW / 2, row, { rot: 0.03, hide: true, z: 26 });
    const goMax = T.W - 24 - passW * BACK, wide = (t, z) => BT.Type.width(t, z), cta = (text, on, pay) => {
      const tail = pay ? (pay > 9 ? 70 : 58) : 0, room = goMax - 24 - tail, w1 = text.split(' '); let rows = [text], z = Math.min(23, 23 * room / wide(text, 23)); if (z < 19.5 && w1.length > 1) { let best = 1e9; for (let i = 1; i < w1.length; i++) { const a = w1.slice(0, i).join(' '), b = w1.slice(i).join(' '), m = Math.max(wide(a, 20), wide(b, 20)); if (m < best) { best = m; rows = [a, b]; } } z = Math.max(z, Math.min(D.low ? 18.5 : 20, 20 * room / best)); }
      const tw = Math.max(...rows.map((q) => wide(q, z))), goW = Math.round(clamp(tw + 26 + tail, 148, goMax)), h1 = rows.length > 1 ? (D.low ? 47 : 53) : D.low ? 42 : 48;
      return P.make('sticky', goW, h1, { seed: text, curl: false, fill: on ? C.sun : '#b9ae9d', w: [1.6, 6], print: () => {}, paint: (g) => { const X = goW / 2 - tail / 2; rows.forEach((q, i) => BT.Type.text(g, q, X, h1 / 2 + 1 + (i - (rows.length - 1) / 2) * z * 1.03, z, on ? C.ink : '#574e47', { align: 'center', dry: false })); if (pay) { const x = X + tw / 2 + 6, y = h1 / 2 + 1; BT.Type.text(g, '+' + pay, x, y, 22, C.red, { dry: false }); sweet(g, x + wide('+' + pay, 22) + 17, y, 31, 0.2, 1); } } });
    };

    // ---- lift, look, put down
    function react(q) {                                       // what is yours looks up when something wants to join it
      const s = q.say; S.slots.forEach((z) => { z.want = false; }); if (s.how === 'free') { const z = S.slots.find((z) => !z.spot); if (z) T.play(260, (p) => { if (cur === q) z.open = 0.8 * outBack(p); }); }
      if (!isThing) { if (of === 'sheet') { const z = S.slots.find((z) => z.spot.ids[0] === q.id); if (z) T.play(260, (p) => { z.over = outBack(p); z.hop = 7 * outBack(p); }); } if (of === 'contraband' && s.how === 'full') tags(true); return; }
      const mine = S.slots.filter((z) => z.spot && z.spot.ids); mine.forEach((z) => { const same = z.spot.ids.includes(q.id), likes = z.spot.ids.some((id) => s.with.includes(id)); if (same) T.play(300, (p) => { z.over = outBack(p); z.hop = 9 * outBack(p); }); else if (likes && s.how !== 'full') T.wait(90 + z.i * 50).then(() => cur === q && T.play(420, (p) => { z.hop = 13 * Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p); z.rot = 0.16 * wobble(p, 16, 4); })); }); if (s.how === 'full') tags(true);
    }
    /* a full case: everything in it gets a price */
    function tags(on) {
      S.slots.forEach((z, i) => { if (!z.spot || !z.spot.ids) return; if (isThing) { z.pay = R.priceOf(run, z.spot.ids[0]); if (!z.pay) return; T.wait(on ? i * 35 : 0).then(() => T.play(on ? 240 : 120, (p) => { z.tag = on ? outBack(p) : z.tag * (1 - p); })); } z.want = on; });
      S.slots.forEach((z, i) => { if (on && z.want) outButton(z, i); else if (!on) plainButton(z, i); });
    }
    const at = (i) => S.at(i), slotBox = () => ({ w: Math.min(S.at(0).d, 120), h: S.h });
    function outButton(z, i) { const p = at(i), b = slotBox(); z.x = p.x; z.y = p.y + 6; z.z = 50; T.button(z, { id: 'out:' + z.spot.ids[0], label: `${thingOf(z.spot.ids[0], isThing ? 'trinket' : of).name}: ` + (isThing ? put((W().full || {}).give || '{n}', { n: z.pay }) : ''), w: b.w, h: b.h, tap: () => choose(i) }); }
    function plainButton(z, i) { if (!z.spot || !z.spot.ids) { T.unbutton(z); return; } const p = at(i), b = slotBox(); z.x = p.x; z.y = p.y + 6; z.z = 5; T.button(z, { id: 'mine:' + z.spot.ids.join('+'), label: `${z.spot.ids.map((id) => thingOf(id, isThing ? 'trinket' : of).name).join(' and ')}. Yours`, w: b.w, h: b.h, tap: () => { if (!busy) D.look(z, i, of); } }); }
    function choose(i) {                                       // which one goes. The second tap means it
      if (busy || !cur) return; if (out === i) { take(); return; } if (out !== null) { const z = S.slots[out]; T.play(140, (p) => { z.over = 1 - p; z.hop = 14 * (1 - p); }); }
      out = i; const z = S.slots[i], L = z.spot.ids, names = L.map((id) => thingOf(id, isThing ? 'trinket' : of).name); D.hold({ head: names.join(' and '), text: L.length > 1 ? (W().sell || {}).pair || '' : isThing ? textOf(run, L[0]) : thingOf(L[0], of).text || '', small: tell1('goes', { thing: names.join(' and '), other: cur.say.name }), plain: true }, 1); makeRoom(); sfx('paper_lift', { pitch: 4 }); T.play(220, (p) => { z.over = outBack(p); z.hop = 14 * outBack(p); }); setGo();
    }
    function setGo() {
      const s = cur && cur.say; if (go) { const old = go; T.unbutton(old); T.move(old, { x: T.W + old.w }, 140, inCubic).then(() => { T.remove(old); old.free(); }); go = null; } if (!cur) return;
      const full = s.how === 'full', z = full && out !== null ? S.slots[out] : null, text = full && !z ? tell1('which') : s.up ? tell1('up', { thing: s.name, grade: s.to }) : s.how === 'best' ? tell1('sell', { n: s.pay }) : tell1('take', { thing: s.name }), on = !(full && !z), sheet = cta(text, on, z && isThing ? z.pay : 0), goW = sheet.w;
      go = D.scrap(sheet, T.W + goW, row - (sheet.h > 50 ? 3 : 0), { rot: -0.022, z: 27 }); const me = go; T.button(me, { id: 'ok', label: text, w: goW, h: Math.max(48, sheet.h), tap: () => { if (me === go) take(); } }); T.move(me, { x: T.W - 10 - goW / 2 }, 230, outBack);
    }
    /* what it would have made of the best thing you did in the last fight, worked out by the rules while nobody is waiting for it. Two numbers that read the same prove nothing */
    const proof = (s) => { if (s.proof === undefined) { s.proof = null; if (isThing && D.tape && UI.proof) try { const v = UI.proof(D.tape, run, s.id), f = BT.util.fmt; if (v && f(v.was) !== f(v.now)) s.proof = [v.tag || tell1('proof'), f(v.was), f(v.now)]; } catch (e) { /* then not */ } } return s.proof; };
    function slip(q) {
      const s = q.say, hit = s.how === 'full' ? null : proof(s), more = s.how === 'full' ? tell1(isThing ? 'full' : 'fullPockets', { n: run.slots }) : s.up ? tell1('melts') : s.how === 'best' ? put(Wd.best || '', { n: s.pay }) : of === 'sheet' && s.now ? tell1(s.was && !/^\+0 \w+$/.test(s.was) ? 'then' : 'from', { was: s.was, now: s.now }) : '';
      s.asked = null; D.hold({ hit, text: s.plain || s.text, small: more || (hit && D.low ? '' : s.flavor), plain: !!more }, q.i % 2);
    }
    function explain(q, z) { const key = z.word || z.style || 'pals'; if (q.say.asked === key) { slip(q); return; } q.say.asked = key; D.explain(z); }      // the same word again: back to what the thing does
    const under = (q, e) => D.under(q, e, q.m.spots, cur === q ? 17 : 3), unslip = () => D.unhold();
    /* Where every scrap lies now. Nothing chosen: where it fell. One chosen: that one comes forward and lies straight, the others make room for it and sink back into the dark, and nothing is under the note */
    function stand(ms) {
      const at0 = cur ? cur.i : -1, up = cur ? Math.min(1.08, (T.W - 13) / 1.035 / cur.w) : 1, top = Math.max(G.top - 8, D.note ? D.note.end + 7 : 0), tall = cur ? cur.h * up * 1.035 : 0, under2 = 27, rest = scraps.reduce((a, q) => a + (q === cur ? 0 : q.h), 0), back = cur && rest ? clamp((y1 + 1 - top - tall - under2) / rest, 0.74, BACK) : BACK;
      const ks = scraps.map((q) => (q === cur ? up : cur ? back : 1)), hs = scraps.map((q, i) => (q === cur ? tall : q.h * ks[i])), sum = hs.reduce((a, v) => a + v, cur ? under2 : 0), free = y1 + 1 - top - sum, gap = n > 1 ? clamp(free / n, -46, 18) : 0; let y = top + Math.max(0, (free - gap * (n - 1)) * 0.42);      // under2: its shadow, which must not fall on the next name
      if (cur && n === 1) y = clamp(cur.box.y - hs[0] / 2, top, Math.max(top, y1 - hs[0]));
      scraps.forEach((q, i) => {
        const me = q.tok = {}, on = q === cur, to = at0 < 0 ? { x: q.box.x, y: q.box.y, rot: q.box.rot } : { x: on ? T.W / 2 : q.box.x + (i % 2 ? 1 : -1) * 3, y: y + hs[i] / 2, rot: on ? 0 : q.box.rot * 1.3 }, a = { x: q.x, y: q.y, rot: q.rot, k: q.k, lift: q.lift, dark: q.dark, mine: q.mine, bend: q.bend }; y += hs[i] + gap + (on ? under2 : 0); if (on) q.mine = a.mine = Math.max(a.mine, 0.01);
        T.play(ms || (on ? P.TIME.lift : 260), (p) => { if (q.tok !== me) return; const e = on ? outBack(p) : outCubic(p); q.x = lerp(a.x, to.x, e); q.y = lerp(a.y, to.y, e); q.rot = lerp(a.rot, to.rot, e); q.k = lerp(a.k, ks[i], e); q.lift = lerp(a.lift, on ? 1 : 0, clamp(e, 0, 1.1)); q.dark = lerp(a.dark, cur && !on ? 1 : 0, Math.min(1, p * 1.4)); q.mine = lerp(a.mine, on ? 1 : 0, clamp(p * 1.5)); q.bend = on ? -14 * hump(p) - 2 * p : lerp(a.bend, 0, p) + 4 * hump(p); })
          .then(() => { if (q.tok !== me || on) return; q.bend = 0; q.dress(); });
      });
      { const me = pass.tok = {}, a = { x: pass.x, k: pass.k, dark: pass.dark }, k = cur ? BACK : 1, x = cur ? 6 + passW * k / 2 : 10 + passW / 2; T.play(ms || 240, (p) => { if (pass.tok !== me || pass.hide) return; const e = outCubic(p); pass.x = lerp(a.x, x, e); pass.k = lerp(a.k, k, e); pass.dark = lerp(a.dark, cur ? 1 : 0, p); }); }
    }
    const makeRoom = () => { if (D.note && Math.min(...scraps.map((q) => q.y - q.h * q.k * 0.5)) < D.note.end - 3) stand(220); };
    function lift(i, hand, z) {
      const q = scraps[i]; if (busy || cur === q) return; hideCard(); if (cur) lay(cur, true); cur = q; out = null; q.z = 25; q.bare(); q.empty = !!hand; sfx('paper_lift'); buzz(5); T.rate = 1; q.say.asked = null; q.btn && q.btn.setAttribute('aria-pressed', true);
      if (hand) unslip(); else if (z) explain(q, z); else slip(q); stand(); setGo(); react(q); if (q.say.up) T.wait(260).then(() => rehearse(D, q, () => cur === q && !busy)); T.live = !calm(); UI.live(`${q.say.name}. ${q.say.text} ${q.say.plain}`);
    }
    function lay(q, quick) {                                   // back where it was
      if (cur === q) cur = null; q.z = 10; q.empty = false; q.btn && q.btn.setAttribute('aria-pressed', false); if (!quick) sfx('paper_land', { pitch: 4, vol: 0.5 });
      S.slots.forEach((z) => { const a = z.over, b = z.hop, c = z.open; if (a || b || c || z.tag) T.play(130, (p) => { z.over = a * (1 - p); z.hop = b * (1 - p); z.open = c * (1 - p); }); }); tags(false); if (!quick) { unslip(); stand(); setGo(); T.live = false; }
    }
    /* touched again: it is not taken by accident. The button says how */
    function nudge(q) { if (q.say.asked) { slip(q); return; } if (!go) return; const me = go; sfx('tap'); T.play(420, (p) => { if (me !== go) return; me.k = 1 + 0.12 * Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p); me.rot = -0.022 + 0.06 * wobble(p, 22, 5); }); }

    /* a tap on something of yours while nothing is held: its card comes up from behind the case */
    let card = null; const hideCard = () => { if (!card) return; const q = card; card = null; T.unbutton(q); if (!cur) D.unhold(); T.move(q, { y: S.y + q.h }, 150, inCubic).then(() => { T.remove(q); q.free(); }); };
    D.look = (z) => {
      const again = card && card.of === z; hideCard(); if (again) return; const w2 = T.W - 28, L = z.spot.ids, sh = z.spot.box && z.spot.shut, g0 = P.ruler(), rowsOf = sh ? [{ name: own('shoebox')[0], text: own('shoebox')[1], id: 'box' }] : L.map((id) => ({ id, name: curly(thingOf(id, isThing ? 'trinket' : of).name), text: isThing ? textOf(run, id) : curly(thingOf(id, of).text || ''), help: L.length < 2 && W().plainOf ? curly(W().plainOf(id, isThing ? 'trinket' : of)) : '', g: isThing ? gradeOf(run, id) : of === 'sheet' ? String(run.moves[id] || 1) : '', c: isThing ? PEN[thingOf(id, 'trinket').rarity] : C.blue })); const spots = []; { let y = 31; rowsOf.forEach((q) => { q.f = P.flow(g0, q.text, 0, 0, w2 - 40, { size: 17, dry: true, lines: 3 }); q.p = q.help ? P.flow(g0, q.help, 0, 0, w2 - 40, { size: 16, gap: 18, dry: true }) : null; y += q.f.gap + 4; q.known = W().known ? W().known(q.text) : []; P.flow(g0, q.text, 20, y, w2 - 40, { size: q.f.size, lines: 3, known: q.known, dry: true }).known.forEach((z) => spots.push({ word: z.id, x: z.x, y: z.y, w: z.w, h: z.h })); y += (q.f.n - 1) * q.f.gap + 32; }); } const h2 = 24 + rowsOf.reduce((a, q) => a + 34 + q.f.h + (q.p ? q.p.h + 5 : 0), 0);
      card = D.scrap(P.make('index', w2, h2, { seed: L.join(), line: 38, gap: rowsOf[0].f.gap, print: () => {}, paint(g) { let y = 31; rowsOf.forEach((q) => { P.hand(g, q.name, 20, y, 25, q.c || C.ink, { who: q.id, max: w2 - 90 }); if (q.g) red(g, q.g, w2 - 20, y + 2, 32, { align: 'right', fat: 0.09 }); y += q.f.gap + 4; P.flow(g, q.text, 20, y, w2 - 40, { size: q.f.size, lines: 3, known: q.known }); y += (q.f.n - 1) * q.f.gap; if (q.p) { P.flow(g, q.help, 20, y + 23, w2 - 40, { size: 16, gap: 18, color: '#3b2f28', num: '#3b2f28' }); } y += 32; }); } }), T.W / 2, S.y + h2, { z: 70, rot: -0.008 }); card.of = z; const me = card; sfx('paper_slide', { pitch: 3 }); T.move(me, { y: S.y - h2 / 2 - 5 }, 250, outBack); T.play(230, (p) => { z.hop = 9 * outBack(p); }).then(() => T.play(200, (p) => { z.hop = 9 * (1 - p); })); T.button(me, { id: 'words', label: rowsOf.map((q) => q.text + ' ' + (q.help || '')).join(' '), w: w2, h: h2, tap: (e) => { const q = D.under(me, e, spots, 15); if (q) { me.stay = true; D.explain(q); } else hideCard(); } }); T.wait(rowsOf[0].p ? 7000 : 4200).then(() => { if (card === me && !me.stay) hideCard(); });
      UI.live(rowsOf.map((q) => `${q.name}${q.g ? ', ' + q.g : ''}. ${q.text}`).join(' '));
    };

    // ---- take it
    async function take() {
      if (busy || !cur) return; T.rate = 1; const q = cur, s = q.say, full = s.how === 'full'; if (full && out === null) { sfx('deny'); S.slots.forEach((z) => { if (z.want) T.play(300, (p) => { z.rot = 0.14 * wobble(p, 30, 4); }); }); return; }
      const gone = full ? S.slots[out] : null, i0 = out, was = S.slots.slice(), arg = full ? { out: isThing ? gone.spot.ids[0] : i0 } : undefined, ev = R.take(run, q.id, arg), left = R.lot(run); if (left === lot || (left && JSON.stringify(left) === JSON.stringify(lot) && R.phase(run) === 'desk' && !ev.length)) { sfx('deny'); return; }
      busy = true; hideCard(); D.on(ev); T.live = true; scraps.concat(pass).forEach((z) => { z.tok = null; }); q.mine = 0; T.unbutton(q); scraps.forEach((z) => T.unbutton(z)); T.unbutton(pass); S.slots.forEach((z) => T.unbutton(z)); unslip(); setGo2(); sfx('card_pick'); buzz([10, 40, 10]);
      const rest = scraps.filter((z) => z !== q), toss = rest.map((z, j) => Promise.all([T.wait(130 + j * 85), z.down]).then(() => D.toss(z, [(z.i % 2 ? 1 : -1) * T.W * 1.15, -T.H * (0.2 + 0.12 * j)]))); toss.push(Promise.all([T.wait(120), pass.down]).then(() => T.move(pass, { x: -passW, rot: -0.3 }, 200, inCubic)).then(() => { T.remove(pass); pass.free(); }));
      const a = held ? { x: held.x, y: held.y, size: held.size } : q.spot(); q.empty = true; if (held) { T.remove(held); held = null; }
      if (of === 'sticker') { await Promise.all([away(q, 1), ...toss]); finish({ from: a }); return; }
      if (of === 'sheet') { await sheetIn(q); await Promise.all(toss); finish({}); return; }
      if (s.how === 'better') { await melt(D, q, was.find((z) => z.spot && z.spot.ids && z.spot.ids.includes(q.id)), a); await Promise.all(toss); finish({}); return; }
      if (s.how === 'best') { away(q); await D.sweets(s.pay, a); await Promise.all(toss); finish({}); return; }
      if (full) { const p = at(i0); gone.tag = 0; gone.away = 1; const n1 = gone.pay || 0; sfx('sell', { step: n1 }); const p0 = S.pose(i0, gone.spot.ids[0]); fly(D, gone.spot.ids[0], isThing ? 'trinket' : of, { x: p0.x, y: p0.y - 14, size: p0.size }, { x: T.W + 90, y: p.y - 260, size: p0.size * 1.5 }, 420, { spin: 1, arc: 60 }); if (n1) T.wait(120).then(() => D.sweets(n1, { x: T.W - 30, y: S.y - 120 })); S.slots.forEach((z) => { z.tag = 0; z.over = 0; }); }
      const i1 = full ? i0 : S.slots.findIndex((z) => !z.spot), z1 = S.slots[i1]; away(q, 0.35); T.wait(130).then(() => T.play(150, (p) => { z1.open = outCubic(p); }));
      await fly(D, q.id, of, a, S.pose(i1, q.id), 330, {}); S.slots.forEach((z) => { z.hop = z.over = 0; }); if (full) { z1.spot = { ids: [q.id] }; z1.away = 0; z1.letter = GRADES()[0]; } else S.sync(); await into(D, i1); if (full) { z1.letter = null; await settle(S); } if (of === 'contraband') sfx('pocket_get'); await Promise.all(toss); finish({});
    }
    /* when something has left the middle of the case the others move up, and what is new goes to the end */
    function settle(Q) { const old = Q.slots.map((z, i) => ({ key: z.spot && z.spot.ids ? z.spot.ids.join() : '-', x: at(i).x })); Q.sync(); const gone2 = Q.slots.map((z, i) => { const o = z.spot && z.spot.ids && old.find((q) => q.key === z.spot.ids.join()); return o ? o.x - at(i).x : 0; }); if (!gone2.some((d) => Math.abs(d) > 1)) return; Q.slots.forEach((z, i) => { z.dx = gone2[i]; }); sfx('slide', { pitch: 4, vol: 0.5 }); return T.play(240, (p) => { const e = outBack(p); Q.slots.forEach((z, i) => { z.dx = gone2[i] * (1 - e); z.rot = 0.12 * Math.sign(gone2[i]) * hump(p) * (Math.abs(gone2[i]) > 1 ? 1 : 0); }); }); }
    const setGo2 = () => { if (!go) return; const old = go; go = null; T.unbutton(old); D.act(old, 'crumple', 200, {}, true).then(() => { T.remove(old); old.free(); }); };
    /* the paper it lay on is folded once and pushed under the case */
    async function away(q, wait = 0) { if (wait) await T.wait(wait * 300); q.z = 2.5; const x = q.x, y = q.y, r = q.rot, k0 = q.k, l = q.lift; sfx('paper_turn', { vol: 0.6 }); await T.play(170, (p) => { q.fold = { a: 0, d: lerp(q.w / 2 + 12, 4, smooth(0, 1, p)) }; q.bend = 0; }); await T.play(230, (p) => { q.x = lerp(x, T.W * 0.42, p); q.y = lerp(y, S.y + S.h * 0.9, p * p); q.rot = r + 0.25 * p; q.k = lerp(k0, 0.5, p); q.lift = l * (1 - p); }); T.remove(q); q.free(); }
    async function sheetIn(q) {                                // learned by heart, then up the sleeve
      const z = S.slots.find((v) => v.spot.ids[0] === q.id), i = S.slots.indexOf(z), p = at(i), x = q.x, y = q.y, r = q.rot, k0 = q.k; q.dress(); q.z = 30; sfx('paper_turn'); await T.play(180, (t) => { q.fold = { a: 0, d: lerp(q.w / 2 + 12, 0, smooth(0, 1, t)) }; q.bend = 0; }); await T.play(260, (t) => { q.x = lerp(x, p.x + q.w * 0.06, t); q.y = lerp(y, p.y, t * t) - 50 * hump(t); q.rot = r + 0.5 * t; q.k = lerp(k0, 0.12, t); }); T.remove(q); q.free();
      z.level = run.moves[q.id]; sfx('level_up', { move: q.id, step: z.level }); buzz(14); z.over = 1; const burst = T.add({ z: 60, x: 0, y: 0, draw(g, b) { rays(g, p.x, p.y, 24 + 30 * outCubic(b.p), b.p, 11); } }); burst.p = 0; await T.play(520, (t) => { burst.p = t; z.k = 1 + 0.4 * wobble(t, 20, 5); z.hop = 7 * (1 - t); z.over = 1 - smooth(0.6, 1, t); }); T.remove(burst); await T.wait(180); z.level = 0; S.sync();
    }

    // ---- fingers
    const seat = (i) => { const q = scraps[i]; T.button(q, { id: q.id, label: `${q.say.name}. ${q.say.text}`, first: i === 0, pressed: false, w: q.w, h: Math.max(60, Math.min(q.h, q.h + between - 2)), tap: (e) => { if (busy) return; const z = under(q, e); if (cur !== q) lift(i, false, z); else if (z) { explain(q, z); makeRoom(); } else { nudge(q); makeRoom(); } },
      press: () => { if (!busy && cur !== q) { q.lift = Math.max(q.lift, 0.12); T.wake(); } }, release: () => { if (cur !== q && q.lift <= 0.13) { q.lift = 0; T.wake(); } },
      grab: () => { if (busy) return false; if (cur !== q) lift(i, true); else unslip(); q.empty = true; const a = q.spot(); held = T.add({ x: a.x, y: a.y, size: a.size, z: 80, rot: 0, draw(g, v) { if (of === 'sheet') { g.translate(v.x, v.y); g.rotate(v.rot); g.scale(0.42, 0.42); q.sheet.draw(g, 0, 0, { lift: 1 }); } else item(g, q.id, of, v.x, v.y, v.size, { up: 1, rot: v.rot, t: T.t }); } }); q.hide = of === 'sheet'; sfx('sticker_peel', { vol: 0.5 }); T.live = true; },
      drag: (x, y, touch) => { if (!held) return; const ty = y - (touch ? 46 : 0), dx = x - held.x; held.x = x; held.y = ty; held.rot = lerp(held.rot, clamp(dx * 0.02, -0.5, 0.5), 0.3); hover(slotAt(x, y)); },
      drop: (x, y, cancel) => { if (!held) return; q.hide = false; const i2 = cancel ? -1 : slotAt(x, y), s = q.say, full = s.how === 'full'; hover(-1); if (i2 >= 0 && (!full || (S.slots[i2].spot && S.slots[i2].want))) { if (full) out = i2; take(); return; } const v = held, a = q.spot(), x0 = v.x, y0 = v.y; held = null; sfx('paper_land', { pitch: 5, vol: 0.5 }); T.play(200, (p) => { const e = outBack(p); v.x = lerp(x0, a.x, e); v.y = lerp(y0, a.y, e); v.rot *= 0.8; }).then(() => { T.remove(v); q.empty = false; if (cur === q && !D.note) { slip(q); stand(); } T.live = !!cur && !calm(); }); } }); };
    function slotAt(x, y) { if (of === 'sticker') return cur && Math.hypot(x - cur.box.x, y - cur.box.y) > 120 ? 0 : -1; if (y < S.y - 40) return -1; if (of === 'sheet') return 0; const n2 = S.slots.length; let best = -1, d = 1e9; for (let i = 0; i < n2; i++) { const e = Math.abs(at(i).x - x); if (e < d) { d = e; best = i; } } return cur && cur.say.how === 'full' ? best : best < 0 ? -1 : 0; }
    function hover(i) { if (over === i) return; if (over !== null && over >= 0 && S.slots[over] && cur && cur.say.how === 'full') { const z = S.slots[over]; T.play(120, (p) => { z.over = 1 - p; z.hop = 14 * (1 - p); }); } over = i; if (i >= 0 && cur && cur.say.how === 'full' && S.slots[i].want) { const z = S.slots[i]; sfx('hover'); T.play(160, (p) => { z.over = p; z.hop = 14 * outBack(p); }); } }

    // ---- here they come
    /* something rare does not simply lie there */
    const shiny = (q) => { if (calm() || !(of === 'trophy' ? q.i === 0 : isThing && /rare|mythical/.test(q.say.rarity))) return; const a = q.spot(), b = T.add({ x: 0, y: 0, z: 9, p: 0, draw(g, v) { rays(g, a.x, a.y, a.size * (0.5 + 0.3 * outCubic(v.p)), v.p, 18, q.say.rarity === 'rare' ? C.hot : C.sun); } }); b.z = 11; sfx('sparkle', { vol: 0.7 }); T.play(520, (p) => { b.p = p; if (cur !== q) q.k = 1 + 0.035 * wobble(p, 16, 5); }).then(() => T.remove(b)); };
    D.put = () => { hideCard(); if (cur && !busy) lay(cur); else if (!busy) D.unhold(); }; const from = [[T.W * 0.9, -T.H * 0.5], [-T.W * 0.95, -T.H * 0.4], [T.W * 0.9, -T.H * 0.34], [-T.W * 0.9, -T.H * 0.3]], sp = [1.1, -0.9, 0.8, -1];
    /* whoever knows what he wants does not have to wait for the last one: every scrap can be taken up as soon as it lies there */
    S.slots.forEach((z, i) => plainButton(z, i)); busy = false; scraps.forEach((q, i) => { q.down = T.wait(i * 115).then(() => D.fling(q, from[i % 4], sp[i % 4], 2 - i)).then(() => { q.act = null; if (!busy) seat(i); shiny(q); }); q.down.then(() => T.wait(500 + i * 60)).then(() => proof(q.say)); }); pass.down = T.wait(n * 115 + 40).then(() => D.fling(pass, [-180, 130], -0.6, 6)).then(() => { pass.act = null; if (!busy) leaveIt(); });
    function leaveIt() { T.button(pass, { id: 'pass', label: `${tell1('leave')}. ${put(Wd.instead || '{n} candy instead', { n: n0 })}`, w: passW, h: 48, tap: async () => { if (busy) return; busy = true; const ev = R.pass(run); D.on(ev); T.unbutton(pass); scraps.forEach((z) => T.unbutton(z)); S.slots.forEach((z) => T.unbutton(z)); if (cur) { cur.empty = false; cur.dress(); } unslip(); setGo2(); T.live = true; if (S.bag) T.play(200, (p) => { S.bag = Math.min(S.bag, 1 - p); }); await Promise.all([T.wait(S.bag ? 180 : 0).then(() => D.sweets(n0, { x: pass.x + 40, y: pass.y })), ...scraps.map((z, j) => Promise.all([T.wait(60 + j * 85), z.down]).then(() => D.toss(z, [(j % 2 ? 1 : -1) * T.W * 1.15, -T.H * 0.3]))), T.wait(180).then(() => D.toss(pass, [-T.W, 60]))]); finish({}); } }); }
    T.place();
    const res = await end; T.live = false; D.put = null; D.scraps = []; S.slots.forEach((z) => T.unbutton(z)); return res;
  }
  /* short strokes all round something good. p 0..1 */
  function rays(g, x, y, r, p, n = 12, c = C.sun) { if (p >= 1) return; g.save(); g.translate(x, y); for (const [k, w, col] of [[1, 5.4, C.ink], [0.72, 3, c]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, l = (i % 2 ? 12 : 20) * (1 - p) * (k === 1 ? 1.15 : 1), ux = Math.cos(a), uy = Math.sin(a), q = r + (i % 2) * 4, m = w * (1 - p * 0.6) / 2; g.moveTo(ux * q - uy * m, uy * q + ux * m); g.lineTo(ux * (q + l), uy * (q + l)); g.lineTo(ux * q + uy * m, uy * q - ux * m); g.closePath(); } g.fill(); } g.restore(); }

  /* behind something that has just become better: one flat star, torn out of yellow paper. p 0..1 it jumps up, 1..2 it is gone */
  function star(g, x, y, r, p, seed, c = C.sun) {
    const q = rnd(seed), e = p < 1 ? outBack(clamp(p)) : 1 - inCubic(clamp(p - 1)), N = 13, pts = []; if (e < 0.03) return; for (let i = 0; i < N * 2; i++) { const a = (i + q.range(-0.22, 0.22)) / N * Math.PI, d = r * (i % 2 ? q.range(0.6, 0.68) : q.range(0.9, 1.18)); pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
    g.save(); g.translate(x, y); g.rotate(0.5 * (1 - Math.min(1, p)) - 0.35 * Math.max(0, p - 1)); g.scale(e, e); g.lineJoin = 'miter'; g.miterLimit = 3; for (const [col, dx, dy, w] of [[C.ink, 5, 8, 9], [C.ink, 0, 0, 9], [c, 0, 0, 0]]) { g.beginPath(); pts.forEach(([X, Y], i) => (i ? g.lineTo(X + dx, Y + dy) : g.moveTo(X + dx, Y + dy))); g.closePath(); g.fillStyle = g.strokeStyle = col; if (w) { g.lineWidth = w; g.stroke(); } g.fill(); } g.restore();
  }
  /* two of the same. The desk is cleared for it: the paper slides to the middle, both things are held up over it, big, and they are one before anybody can object.
     Then the teacher's stamp where the thing lay, a breath to look at it, and home */
  const bigAs = (D, id, of) => { const E = extent(id, of); return Math.min(D.T.W * 0.5, (D.floor - D.top) * 0.4, 210) / Math.max(E.w, E.h); };
  /* the big pictures for it are inked while somebody reads what will happen, one a frame, so that nothing stumbles when it does */
  async function rehearse(D, q, still) { const g = P.ruler(), z = bigAs(D, q.id, q.of); for (const o of [{ palette: 'color', t: D.T.t }, { solid: C.ink }]) { await D.T.wait(60); if (!still()) return; g.save(); g.setTransform(D.T.D, 0, 0, D.T.D, 0, 0); icon(g, q.id, 0, 0, z, o); g.restore(); } }
  async function melt(D, q, z, a) {
    const { T, run } = D, S = D.mine, i = S.slots.indexOf(z), id = q.id, p = S.pose(i, id), pair = z.spot.ids.length > 1, to = q.say.to, H = D.floor - D.top, E = extent(id, q.of), Z = bigAs(D, id, q.of), cx = T.W / 2, py = D.floor - q.h / 2 - Math.max(8, (H - q.h - Z * E.h) * 0.24), ix = (E.l + E.r) / 2 * Z, iy = (E.t + E.b) / 2 * Z, cy = Math.max(D.top + Z * E.h * 0.56, (D.top + py - q.h / 2) / 2), r = Math.max(E.w, E.h) * Z; q.empty = true; z.over = 0; z.hop = 0;
    const lower = T.add({ x: a.x, y: a.y, z: 40, s: a.size, p: 0, m: 0, draw(g, v) { const m = v.m; item(g, id, q.of, v.x - ix * v.p + 11 * (1 - m) * v.p, v.y - iy * v.p + 9 * (1 - m) * v.p, v.s * (1 + 0.05 * hump(m)), { up: 0.5 * v.p, sx: 1 + 0.16 * hump(m), sy: 1 - 0.14 * hump(m), rot: 0.12 * v.p * (1 - m), t: T.t }); } });
    q.z = 25; T.move(q, { x: cx, y: py, rot: -0.018, lift: 0.25, bend: 0 }, 360); const rise = T.play(360, (t) => { const e = outCubic(t); lower.x = lerp(a.x, cx, e); lower.y = lerp(a.y, cy, e); lower.s = lerp(a.size, Z, e); lower.p = e; });
    await T.wait(150); if (!pair) z.away = 1; sfx('whoosh', { pitch: 4 }); await Promise.all([rise, fly(D, id, q.of, p, { x: cx - ix - 9, y: cy - iy - 10, size: Z }, 380, { z: 44, arc: 30, spin: 1 })]);
    const ink = T.add({ x: cx, y: cy, z: 46, p: 0, draw(g, v) { puddle(g, v.x, v.y, r * 0.6, v.p, 5); if (v.p < 0.42) item(g, id, q.of, v.x - ix - 9 * (1 - v.p * 2.2), v.y - iy - 10 * (1 - v.p * 2.2), Z, { up: 0.5 * (1 - v.p * 2), sx: 1 + 0.4 * v.p, sy: 1 - 0.4 * v.p }); } }); sfx('melt', { step: R.grade(run, id) }); buzz([8, 30, 20]);
    await T.play(480, (t) => { ink.p = t; lower.m = clamp(t * 2.4); if (t > 0.5) lower.hide = true; }); T.remove(lower);
    const done = T.add({ x: cx, y: cy, z: 45, k: 1, p: 0, s: 0, draw(g, v) { star(g, v.x, v.y, Math.min(r * 0.8, (py - q.h / 2 - cy) * 0.95), v.s, BT.util.hash(id) % 999); item(g, id, q.of, v.x - ix * v.k, v.y - iy * v.k - (calm() ? 0 : Math.sin(T.t * 3.2) * 2), Z * v.k, { up: 0.6, t: T.t, rot: v.r || 0 }); if (v.p < 1) rays(g, v.x, v.y, r * (0.86 + 0.24 * outCubic(v.p)), v.p, 16); } }); buzz(18); T.play(300, (t) => { ink.p = 1 + t; }).then(() => T.remove(ink)); T.play(260, (t) => { done.s = t; }); T.play(460, (t) => { done.p = t; done.k = 1 + 0.3 * wobble(t, 17, 5); done.r = 0.12 * wobble(t, 13, 5); }); await T.wait(330);
    // the letter, where the thing lay. Its own round of clean paper under it, whatever colour was spilled there
    const w = clamp(q.m.z * 0.6, 70, 104), at = q.spot(), lx = q.m.ix + q.m.w / 2, ly = q.m.iy + q.m.h / 2, markOf = (g) => { P.bit('seal' + to, [130, 120], (g) => { const ring = '-6,-37,4 -34,-22,7 -40,8,5 -22,34,8 8,39,5 35,22,8 39,-10,5 18,-35,7 -10,-38,3'; g.fillStyle = C.paper || '#fbf1dc'; g.beginPath(); g.ellipse(0, 0, 45, 43, 0.2, 0, TAU); g.fill(); P.line(g, ring, C.red, { seed: 12, rough: 0.8 }); BT.Type.text(g, to, 0, 2, to.length > 1 ? 44 : 56, C.red, { align: 'center' }); }, 0.8)(g, 0, 0, -0.18, w / 74); };
    const st = T.add({ x: at.x, y: at.y, z: 60, p: 0, draw(g, v) { P.stamp(g, v.x, v.y, v.p, { w: w * 1.1, mark: markOf }); } }); T.wait(P.TIME.stamp * 0.3).then(() => { sfx('stamp'); buzz(22); T.play(260, (t) => { q.k = 1.035 * (1 - 0.03 * wobble(t, 24, 6)); done.k = 1 + 0.12 * wobble(t, 18, 5); }); sfx('grade_up', { step: R.grade(run, id) }); }); UI.live(put((W().melt || {}).up || '', { thing: q.say.name, grade: to })); await T.play(P.TIME.stamp, (t) => { st.p = t; });
    await T.wait(560); T.play(170, (t) => { done.s = 1 + t; }); await T.wait(90); T.remove(done); z.letter = to; const home = fly(D, id, q.of, { x: cx - ix, y: cy - iy, size: Z }, p, 330, {}); T.wait(60).then(() => { T.remove(st); q.sheet.mark((g) => { g.save(); g.translate(lx, ly); markOf(g); g.restore(); }); D.toss(q, [T.W * 1.2, -T.H * 0.3]); }); await home; S.sync(); await into(D, i);
  }
  /* a drop of your own ink that swallows whatever is under it. p 0..1 it spreads, 1..2 it bursts and what was in it is one thing */
  function puddle(g, x, y, r, p, seed) {
    const R1 = rnd(seed), out = clamp(p - 1), e = p < 1 ? outBack(clamp(p * 1.5)) : Math.max(0, 1 - out * 3.2), N = 72, drops = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU + R1.range(-0.2, 0.2); return { a, d: r * R1.range(1.1, 2.1), s: r * R1.range(0.07, 0.19) }; });
    for (const [c, m] of [[C.ink, 4.5], [C.blue, 0]]) { g.fillStyle = c; g.beginPath(); if (e > 0.02) { for (let i = 0; i <= N; i++) { const a = i / N * TAU, n = noise1(Math.cos(a) * 1.7 + 5, seed) * 0.6 + noise1(Math.sin(a) * 2.1 + 11, seed + 1) * 0.6, d = r * e * (0.96 + 0.16 * n + 0.05 * Math.sin(a * 5 + p * 9)) + m; i ? g.lineTo(x + Math.cos(a) * d * 1.04, y + Math.sin(a) * d) : g.moveTo(x + Math.cos(a) * d * 1.04, y + Math.sin(a) * d); } g.closePath(); }
      if (p > 1 || p < 0.7) for (const q of drops) { const t = p > 1 ? outCubic(out) : p * 0.5, s = q.s * (p > 1 ? 1 - out * out : 1 - p) + m * (p > 1 ? 1 - out : 0.6), d = r * 0.8 + q.d * t, X = x + Math.cos(q.a) * d, Y = y + Math.sin(q.a) * d + (p > 1 ? 40 * out * out : 0); if (s < 0.6) continue; g.moveTo(X + s * 1.5, Y); g.ellipse(X, Y, s * (p > 1 ? 1.5 : 1.1), s, q.a, 0, TAU); } g.fill(); }
    if (e > 0.5) { P.line(g, `${x - r * 0.62 * e},${y - r * 0.1},1 ${x - r * 0.52 * e},${y - r * 0.46 * e},6 ${x - r * 0.12},${y - r * 0.68 * e},1.4`, '#5b73f5', { seed: 3 }); P.oval(g, x + r * 0.16, y - r * 0.66 * e, 3.4, 2.6, '#5b73f5', 0.3); }
  }

  // ================================================================ what is not a choice: candy, hearts, tape
  /* a bag comes flying, falls over, and everything that was in it is counted. n pieces, at most a dozen are drawn */
  async function candy(D, lot) {
    const { T } = D, words = (W().desk || {}).candy || ['{n} candy', ['']], n = lot.n; D.lay(D.belt ? D.mine.kind : 'case'); D.title(put(words[0], { n }), D.sub(words[1], D.run.seed + n));
    const many = Math.min(n, 12), bw = D.low ? 132 : 158, bh = bw * 1.2, x = T.W * 0.34, y = lerp(D.top, D.floor, D.low ? 0.36 : 0.34), sheet = P.make('bag', bw, bh, { seed: 'won' + n }), bag = D.scrap(sheet, x, y, { rot: 0.1, hide: true, z: 12 });
    const shine = { n: 0 }, big = T.add({ x: T.W * 0.69, y: Math.max(D.top + 34, y - bh * 0.52), k: 0, z: 14, hide: true, draw(g, q) { g.translate(q.x, q.y); g.scale(1 + 0.3 * q.k, 1 + 0.3 * q.k); g.rotate(-0.06); const s = '+' + shine.n, z = D.low ? 78 : 96; for (const [dx, dy, c] of [[5, 7, C.ink], [-2.5, -2.5, C.ink], [2.5, -2.5, C.ink], [-2.5, 2.5, C.ink], [2.5, 2.5, C.ink], [0, 0, C.sun]]) BT.Type.text(g, s, dx, dy, z, c, { align: 'center', dry: c === C.sun }); } });
    await D.fling(bag, [T.W * 0.9, -T.H * 0.45], 2.4, -3);
    /* it lands on its feet, thinks about it, and goes over */
    const x0 = x + bw * 0.52, y0 = y + bh * 0.2, pieces = Array.from({ length: many }, (_, i) => { const a = -0.18 + (i * 0.618 % 1) * 1.72, d = bw * (0.42 + 1.05 * Math.sqrt((i * 0.37 + 0.2) % 1)); return { x: clamp(x0 + Math.cos(a) * d * 0.98, 30, T.W - 32), y: y0 + Math.sin(a) * d * 1.05, h: 34 + 30 * ((i * 0.71) % 1), t0: 0.05 * i, spin: (i % 2 ? 1 : -1) * (2 + i % 3), n: i, at: [x0, y0, 0, 0] }; });
    const heap = T.add({ x: 0, y: 0, z: 13, p: 0, draw(g, q) { pieces.forEach((c) => { if (c.gone || q.p <= c.t0) return; const [X, Y, Z, r] = c.at; P.oval(g, X + 3 + Z * 0.16, Y + 7 + Z * 0.12, 19 - Z * 0.1, 10 - Z * 0.07, C.ink); sweet(g, X, Y - Z, 62, r, c.n); }); } });
    await T.play(180, (p) => { bag.rot = lerp(0.1, 1.72, p * p); bag.x = x + 12 * p; bag.y = y + bh * 0.16 * p * p; }); sfx('candy_spill', { step: n }); sfx('paper_land', { pitch: -4 }); T.play(240, (p) => { bag.rot = 1.72 + 0.1 * wobble(p, 20, 6); bag.k = 1 - 0.03 * wobble(p, 24, 6); }); big.hide = false;
    const total = 0.05 * many + 0.5; let hit = 0; await T.play(total * 1000, (p) => { const t = heap.p = p * total; pieces.forEach((c) => { const u = clamp((t - c.t0) / 0.5), e = outCubic(u), b = u < 0.55 ? Math.sin(u / 0.55 * Math.PI) * c.h : u < 0.82 ? Math.sin((u - 0.55) / 0.27 * Math.PI) * c.h * 0.32 : 0; c.at = [lerp(x0, c.x, e), lerp(y0, c.y, e), b, c.spin * e * 2.2 + c.n]; if (u > 0.55 && !c.hit) { c.hit = true; hit++; shine.n = Math.round(n * hit / many); big.k = 1; sfx('candy_one', { step: hit }); } }); big.k = Math.max(0, big.k - 0.09); });
    shine.n = n; await T.wait(calm() ? 900 : 260); T.wait(60).then(() => D.toss(bag, [-T.W, -T.H * 0.25])); T.play(240, (p) => { big.k = -p * 3; }, inCubic).then(() => T.remove(big));
    /* while they are still hopping into the bag the next thing may come already */
    D.loose.push(D.sweets(n, (i) => { const c = pieces[i]; T.wait(i * 45).then(() => { c.gone = true; }); return { x: c.at[0], y: c.at[1], rot: c.at[3] }; }, { late: true }).then(() => T.remove(heap))); await T.wait(Math.min(240, many * 45));
  }
  /* the heart you have, red ink in it as high as it goes. full 0..1 */
  const HEART = '0,38 -24,18 -39,-2 -38,-22 -22,-34 -6,-30 0,-18! 7,-31 24,-34 39,-21 39,0 24,19';
  function heart(g, x, y, size, full, t, k = 1) {
    g.save(); g.translate(x, y); g.scale(size / 80 * k, size / 80 * k); const q = heart.q || (heart.q = Ink.sample(Ink.pts(HEART), true, 3)), o = heart.o || (heart.o = P.contour(Ink.area(q) < 0 ? q.slice().reverse() : q, 2.6, 7, 9)); P.poly(g, o.map(([a, b]) => [a + 3, b + 5]), C.ink); P.poly(g, o, C.ink); P.poly(g, q, C.core); g.save(); g.beginPath(); q.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.clip();
    const top = lerp(42, -36, full); g.fillStyle = C.red; g.beginPath(); g.moveTo(-50, 60); for (let i = 0; i <= 12; i++) g.lineTo(-50 + i * 100 / 12, top + 2.6 * Math.sin(i * 1.1 + t * 7) * (full < 1 ? 1 : 0.3)); g.lineTo(50, 60); g.closePath(); g.fill(); P.line(g, '-28,-8,2 -29,-19,7 -19,-25,2', '#ff8a7a', { seed: 3 }); g.restore(); g.restore();
  }
  /* somebody lets you sit down for a minute. It is written on a hall pass */
  async function hearts(D, lot) {
    const { T, run } = D, words = (W().desk || {}).hearts || ['{n} hearts', ['']], n = lot.n, w = Math.min(T.W - 44, 330), h1 = D.low ? 176 : 206, line = pickOne((((W().paper || {}).pass) || {}).lines || [''], run.seed + run.period); D.lay(D.belt ? D.mine.kind : 'case'); D.title(put(words[0], { n }), D.sub(words[1], run.seed + n));
    const s = P.make('pass', w, h1, { seed: 'break' + run.period, paint(g) { P.hand(g, curly(line), w - 26, h1 - 25, 19, C.ink, { align: 'right', who: 'b', max: w * 0.62 }); } }), st = { v: run.hearts - n, k: 1, p: 0 }, z = D.low ? 96 : 116;
    const q = D.scrap(s, T.W / 2, lerp(D.top, D.floor, 0.4), { rot: -0.035, hide: true, z: 12, top(g) { heart(g, -w / 2 + 32 + z / 2, 14, z, clamp(st.v / run.heartsMax), T.t, st.k); const x = -w / 2 + 48 + z + (w - z - 66) / 2; BT.Type.text(g, String(Math.round(st.v)), x, 0, D.low ? 62 : 74, C.red, { align: 'center' }); P.print(g, `of ${run.heartsMax}`, x, D.low ? 43 : 52, 18, C.ink, { align: 'center', font: 'FellSC' }); } });
    await D.fling(q, [T.W * 0.8, -T.H * 0.5], -1.2, -1); T.live = !calm(); sfx('heart_heal', { step: n }); buzz([8, 60, 8, 60, 8]); await T.play(Math.min(1100, 320 + n * 60), (p) => { st.v = run.hearts - n + n * p; st.k = 1 + 0.07 * Math.abs(Math.sin(p * Math.PI * 3)); }); T.play(320, (p) => { st.k = 1 + 0.16 * wobble(p, 18, 5); }); await T.wait(calm() ? 1300 : 620); T.live = false;
    sfx('paper_slide'); await T.play(240, (p) => { q.y += 9 * p; q.x -= 5 * p; q.rot -= 0.02 * p; q.lift = 0.3 * p; q.y += 16 * p * p; q.k = 1 - 0.2 * p; }); T.remove(q); q.free();
  }
  /* a roll of tape, seen from where you sit. tip 0: it stands on its edge, 1: it has fallen flat. turn: how far it has rolled */
  function roll(g, x, y, size, turn = 0, tip = 1, o = {}) {
    const k = size / 100, sq = lerp(1, 0.86, tip); g.save(); g.translate(x, y); g.scale(k, k); if (o.shadow !== false) P.oval(g, 6 + 4 * tip, 10 + 5 * tip, 50, 50 * sq, C.ink);
    P.bit(['roll', tip > 0.5 ? 1 : 0].join(), [130, 130], (g) => { const f = tip > 0.5, sy = f ? 0.86 : 1, d = f ? 15 : 7; P.oval(g, 1, d + 3, 52.5, 51 * sy, C.ink); P.oval(g, 0, d, 49, 48 * sy, C.amber); for (let i = 0; i < 7; i++) P.line(g, `${-46 + i * 3},${18 + i * 4 + d * 0.4},.6 ${-20 + i * 4},${36 + i * 2.2 + d * 0.5},1.8 ${14 + i * 3},${39 - i * 0.6 + d * 0.5},.6`, C.ink, { seed: i }); P.oval(g, 0, 0, 51.6, 50.4 * sy, C.ink); P.oval(g, -0.6, -0.8, 49, 48 * sy, P.TAPE); }, 0.6)(g, 0, 0);
    g.save(); g.scale(1, sq); g.rotate(turn); P.bit('rollring', [110, 110], (g) => { P.line(g, '-41,-6,1 -32,-27,4 -10,-41,1.4', C.core, { seed: 1 }); P.line(g, '40,12,1 30,30,3.4 8,42,1', C.amber, { seed: 2 }); P.line(g, '18,-40,1.4 31,-33,2.6 43,-21,1.4', C.ink, { seed: 4 }); P.oval(g, 0.6, 0.8, 30.5, 30.5, C.ink); P.oval(g, 0, 0, 27.6, 27.6, C.pale); P.line(g, '-22,-4,1 -14,-17,3 2,-23,1', C.core, { seed: 5 }); for (const a of [0.4, 1.9, 3.3, 4.9]) P.line(g, `${Math.cos(a) * 26},${Math.sin(a) * 26},2 ${Math.cos(a + 0.16) * 21},${Math.sin(a + 0.16) * 21},.8`, C.hot, { seed: a * 10 | 0 }); P.oval(g, 0.6, 1, 20.5, 20.5, C.ink); }, 0.4)(g, 0, 0); g.restore(); g.restore();
  }
  /* buttons that are scraps as well. b: {id, text, on, w, kind: 'go' yellow | 'plain' a piece of paper | 'tape' a strip of it | 'price'} */
  function chip(D, b, x, y) {
    const w = b.w, h1 = b.h || (D.low ? 42 : 48), T = D.T, look = { go: ['sticky', { fill: b.off ? '#b9ae9d' : C.sun, w: [1.6, 6] }], plain: ['corner', { from: 4, holes: false, line: 30, wild: 3 }], tape: ['sticky', { fill: b.off ? '#b9ae9d' : P.TAPE, side: ['cut', 'zig', 'cut', 'zig'], print(g) { P.rule(g, 0, h1 * 0.2, w, h1 * 0.22, h1 * 0.16, C.core, 4); P.rule(g, 0, h1 * 0.9, w, h1 * 0.91, 4, C.amber, 5); } }], price: ['sticky', { fill: b.off ? '#b9ae9d' : C.pale, w: [1.6, 6] }] }[b.kind || 'go'];
    const s = P.make(look[0], w, h1, Object.assign({ seed: b.id + b.text, curl: false, paint(g) { const tail = b.pay ? (b.pay > 9 ? 68 : 56) : 0, max = w - 22 - tail, z = Math.min(b.size || 22, 22 * max / BT.Type.width(b.text, 22)); if (b.kind === 'plain') P.hand(g, b.text, w / 2 - tail / 2, h1 / 2 + 8, 24, C.ink, { align: 'center', who: 'c', max }); else BT.Type.text(g, b.text, w / 2 - tail / 2, h1 / 2 + 1, z, b.off ? '#574e47' : C.ink, { align: 'center', dry: false }); if (b.pay) { const X = w / 2 - tail / 2 + (b.kind === 'plain' ? P.handWidth(b.text, 24, { who: 'c' }) : BT.Type.width(b.text, z)) / 2 + 5; BT.Type.text(g, '+' + b.pay, X, h1 / 2 + 1, 20, C.red, { dry: false }); sweet(g, X + BT.Type.width('+' + b.pay, 20) + 17, h1 / 2, 30, 0.2, 1); } } }, look[1]));
    const q = D.scrap(s, x, y, { rot: b.rot || 0, z: b.z || 28, ox: x, oy: y }); T.button(q, { id: b.id, label: b.text, w, h: Math.max(48, h1), tap: () => { if (b.off) { sfx('deny'); T.play(280, (p) => { q.x = x + 9 * wobble(p, 34, 4); }); return; } b.tap(q); }, press: () => { q.k = 0.95; T.wake(); }, release: () => { q.k = 1; T.wake(); } }); return q;
  }
  async function tapeLot(D, lot) {
    const { T, run } = D, words = (W().desk || {}).tape || ['Tape', ['']], w = Math.min(T.W - 40, 340), z = D.low ? 132 : 160; D.lay('case'); D.title(put(words[0], { n: lot.n }), D.sub(words[1], run.seed + run.period)); const y = lerp(D.top, D.floor, 0.3), r = T.add({ x: -z, y, z: 12, turn: -5, tip: 0, draw(g, q) { roll(g, q.x, q.y, z, q.turn, q.tip); } });
    sfx('tape_pull', { vol: 0.5 }); await T.play(520, (p) => { const e = outCubic(p); r.x = lerp(-z, T.W * 0.5, e); r.turn = -6.5 * (1 - e); }); sfx('land'); buzz(9); await T.play(360, (p) => { r.tip = p < 0.35 ? p / 0.35 : 1; r.turn = 0.12 * wobble(p, 22, 5); r.y = y + 5 * Math.abs(wobble(p, 20, 6)); });
    const text = curly((W().tape || {}).text || ''), f = P.flow(P.ruler(), text, 0, 0, w - 40, { size: D.low ? 18 : 20, dry: true }), s = P.make('index', w, f.h + 62, { seed: 'tape', line: 36, gap: f.gap, paint(g) { P.hand(g, (W().tape || {}).name || 'Tape', 20, 29, 27, C.red, { who: 'b' }); P.flow(g, text, 20, 36 + f.gap - 5, w - 40, { size: f.size, gap: f.gap }); } }), note = D.scrap(s, T.W / 2, y + z * 0.62 + f.h / 2 + 34, { rot: 0.02, hide: true, z: 11 });
    await D.fling(note, [-T.W, -120], -0.5, 1); const two = R.spots(run).filter((q) => q && q.ids && q.ids.length === 1 && !(q.box && q.shut)).length > 1, row = D.floor - (D.low ? 22 : 28);
    const what = await new Promise((ok) => { const b = [chip(D, { id: 'ok', text: tell1(two ? 'later' : 'fine'), kind: two ? 'plain' : 'go', w: two ? 122 : 170, tap: () => ok('later') }, two ? 16 + 61 : T.W / 2, row)]; if (two) b.push(chip(D, { id: 'tape', text: tell1('tape2'), kind: 'tape', w: T.W - 160, size: 23, rot: -0.02, tap: () => ok('now') }, T.W - 12 - (T.W - 160) / 2, row)); D.chips = b; });
    D.chips.forEach((q) => { T.unbutton(q); T.move(q, { y: q.y + 90 }, 180, inCubic).then(() => { T.remove(q); q.free(); }); }); await Promise.all([D.toss(note, [-T.W, -160]), T.play(260, (p) => { r.k = 1 - p; r.x = lerp(T.W * 0.5, D.mine.px, p); r.y = lerp(y, D.mine.y, p * p) - 60 * hump(p); r.turn = 4 * p; })]); T.remove(r); return what;
  }

  // ================================================================ a sticker for your page
  async function stick(D, from) {
    const { T, run } = D, S = BT.Stickers, id = run.peel, t = thingOf(id, 'sticker'), pg = R.stickerPage ? R.stickerPage(run) : { rows: 4, cols: 4 }, rows = pg.rows, cols = pg.cols, old = (run.stickers || []).filter((q) => q.r < rows && q.c < cols), may = (r, c) => (R.canStick ? R.canStick(run, r, c) : !old.some((q) => q.r === r && q.c === c)); D.lay(D.belt ? D.mine.kind : 'none'); const S0 = D.mine, bag0 = S0.bag, dy0 = S0.dy; T.play(220, (p) => { S0.bag = Math.max(bag0, p); S0.dy = lerp(dy0, D.stripH + 50, p); });
    { const w = own('stick'); D.title(w[0], D.sub(w[1], run.seed + old.length)); } const row = T.H - D.sb - (D.low ? 32 : 44), infoH = D.low ? 74 : 92, side = 36, rim = 14, s = Math.floor(Math.min((T.W - 24 - side - rim) / cols, (row - 30 - infoH - D.top - rim * 2 - 6) / rows, 100)), w = s * cols + side + rim, h1 = s * rows + rim * 2, px = T.W / 2, py = D.top + 4 + h1 / 2 + Math.max(0, row - 40 - infoH - D.top - h1) * 0.42;
    /* your notebook, and what is on it already */
    const page = P.make('corner', w, h1, { seed: 'mine', from: 5, side: ['cut', 'cut', 'cut', 'ring'], curl: [2, 20], gap: Math.max(15, s / 4), line: 20, wild: 2, paint(g) { const R1 = rnd(4711), j = () => R1.range(-1.4, 1.4); g.translate(side, rim); for (let i = 1; i < cols; i++) P.line(g, `${i * s + j()},${3 + j()},2.4 ${i * s + j()},${rows * s * 0.4},5 ${i * s + j()},${rows * s - 3},2.6`, C.ink, { rough: 0.9, dry: 0.1, seed: 88200 + i }); for (let i = 1; i < rows; i++) P.line(g, `${2 + j()},${i * s + j()},2.6 ${cols * s * 0.6},${i * s + j()},5 ${cols * s - 3},${i * s + j()},2.2`, C.ink, { rough: 0.9, dry: 0.1, seed: 88240 + i }); old.forEach((q) => S.draw(g, q.id, (q.c + 0.5) * s, (q.r + 0.5) * s, s * 0.95, { wear: 0.34 })); } });
    const st = { x: from ? from.x : T.W * 0.7, y: from ? from.y : -100, size: from ? from.size : s * 1.4, on: null, slap: 1, lift: 1, rot: 0 }, at = (r, c) => ({ x: px - w / 2 + side + (c + 0.5) * s, y: py - h1 / 2 + rim + (r + 0.5) * s }); let over = null, go = null, finish, busy = true; const end = new Promise((ok) => { finish = ok; });
    const q = D.scrap(page, px, py, { hide: true, z: 8, top(g) { if ((st.on && !st.up) || st.done) return; const [cx, cy] = [-w / 2 + side, -h1 / 2 + rim]; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const ok = may(r, c), here = over && over.r === r && over.c === c; if (!ok && !here) continue; const X = cx + (c + 0.5) * s, Y = cy + (r + 0.5) * s, e = s * (here ? 0.44 : 0.33 + (calm() ? 0 : 0.02 * Math.sin(T.t * 4 + r + c))), n = s * (here ? 0.2 : 0.1); if (here && ok) { P.poly(g, [[X - s * 0.47, Y - s * 0.45], [X + s * 0.46, Y - s * 0.47], [X + s * 0.47, Y + s * 0.46], [X - s * 0.46, Y + s * 0.47]], '#ffe14a'); } g.strokeStyle = ok ? C.blue : C.red; g.lineWidth = here ? 4.5 : 2; g.lineCap = 'round'; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(X + a * e, Y + b * (e - n)); g.lineTo(X + a * e, Y + b * e); g.lineTo(X + a * (e - n), Y + b * e); } g.stroke(); } } });
    const hand = T.add({ x: 0, y: 0, z: 60, draw(g) { if (st.on && !st.up) { if (st.slap < 1) S.slap(g, id, st.x, st.y, s * 0.95, st.slap); else S.draw(g, id, st.x, st.y, s * 0.95, { t: T.t }); } else S.draw(g, id, st.x, st.y + (calm() || st.held || st.up ? 0 : 3 * Math.sin(T.t * 3)), st.size, { lift: st.lift, rot: st.rot + (calm() ? 0 : 0.05 * Math.sin(T.t * 2.3)), gloss: clamp(st.rot * 2 + 0.3, -1, 1), t: T.t }); } });
    /* what it does, on the wax paper it came on. There it waits, below the page and over none of the squares, until one of them is touched */
    const iw = Math.min(T.W - 24, 380), big = D.low ? 80 : 96, info = D.scrap(P.make('backing', iw, infoH + 26, { seed: 'one' + id, title: curly(t.name).toUpperCase(), small: ' ', paint(g) { const f = P.flow(P.ruler(), curly(t.text || ''), 0, 0, iw - 38 - big, { size: D.low ? 18 : 20, lines: 3, dry: true }); P.flow(g, curly(t.text || ''), 16, 26 + (infoH - f.h) / 2 + f.size * 0.82, iw - 38 - big, { size: f.size, lines: 3 }); } }), T.W / 2, row - 34 - infoH / 2 + 4, { rot: -0.012, hide: true, z: 7 }), nest = { x: T.W / 2 + iw / 2 - big / 2 - 9, y: info.y + 9, size: big };
    T.live = !calm(); T.wait(60).then(() => D.fling(info, [T.W, 60], 0.3, 2)); await D.fling(q, [-T.W * 0.6, -T.H * 0.6], -0.7, -4); T.move(st, nest, 240); T.move(st, { lift: 0.45 }, 240);
    const setGo = () => { if (go) { if (go.live === !!st.on) return; T.unbutton(go); T.remove(go); go.free(); } go = chip(D, { id: 'ok', text: tell1(st.on ? 'keep' : 'square'), off: !st.on, w: Math.min(230, T.W - 60), size: 23, rot: 0.012, tap: () => keep() }, T.W / 2, row); go.live = !!st.on; };
    /* it lands on the square that was touched, and on no other. The same square again does not mean yes: the button does */
    async function place(r, c) {
      if (busy) return; if (st.on && st.on.r === r && st.on.c === c) { const b = go; if (b && !st.up) { sfx('tap'); T.play(420, (p) => { b.k = 1 + 0.12 * Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p); }); } return; } if (!may(r, c)) { sfx('deny'); over = { r, c }; T.wait(260).then(() => { over = null; T.wake(); }); return; }
      const m = at(r, c), a = { x: st.x, y: st.y, size: st.on && !st.up ? s * 0.95 : st.size, lift: st.on && !st.up ? 0 : st.lift }, me = st.go = {}; st.on = { r, c }; st.up = true; st.hit = false; over = { r, c }; seat(m); setGo(); UI.live(`${t.name}, row ${r + 1}, column ${c + 1}.`); sfx('whoosh', { pitch: 6, vol: 0.4 });
      await T.play(Math.min(210, 90 + Math.hypot(m.x - a.x, m.y - a.y) * 0.35), (p) => { if (st.go !== me) return; const e = outCubic(p); st.x = lerp(a.x, m.x, e); st.y = lerp(a.y, m.y, e) - 30 * hump(p); st.size = lerp(a.size, s * 1.12, e); st.lift = lerp(a.lift, 1, Math.min(1, p * 2)); st.rot = 0.16 * hump(p); }); if (st.go !== me) return;
      st.x = m.x; st.y = m.y; st.rot = 0; st.up = false; st.slap = 0; over = null; await T.play(S.SLAP * 1000 + 120, (p) => { if (st.go !== me) return; st.slap = p; if (p > 0.3 && !st.hit) { st.hit = true; sfx('sticker_slap'); buzz([14, 60, 8]); T.play(260, (v) => { q.y = py + 4 * wobble(v, 24, 7); q.rot = 0.012 * wobble(v, 20, 6); }); } }); if (st.go === me) { st.slap = 1; st.hit = false; }
    }
    function keep() { if (busy || !st.on || st.up) return; busy = true; st.go = null; st.slap = 1; finish({ r: st.on.r, c: st.on.c }); }
    const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const m = at(r, c), z = { x: m.x, y: m.y, z: 1, r, c }; cells.push(z); T.button(z, { id: `${r},${c}`, label: `Row ${r + 1}, column ${c + 1}` + (may(r, c) ? '' : ', taken'), w: s, h: s, tap: () => place(r, c), look: (on) => { if (on && !st.on && document.querySelector('#ui.keys')) { over = { r, c }; T.wake(); } } }); }
    /* or take it between two fingers */
    const cellAt = (x, y) => { const c = Math.floor((x - (px - w / 2 + side)) / s), r = Math.floor((y - (py - h1 / 2 + rim)) / s); return r >= 0 && c >= 0 && r < rows && c < cols ? { r, c } : null; }, grip = { x: 0, y: 0, z: 2, get rot() { return 0; } }; function seat(m = st) { grip.x = m.x; grip.y = m.y; T.place(); }
    /* it hangs a little above the finger, so that one can see it. Where the finger is, there it lands. Let go anywhere else, and it goes back to its wax paper */
    T.button(grip, { id: 'peel', label: t.name + '. ' + (t.text || ''), w: s, h: s, tap: () => { if (st.on) place(st.on.r, st.on.c); else { sfx('tap'); T.play(360, (p) => { st.rot = 0.2 * wobble(p, 22, 5); }); } }, grab: () => { if (busy) return false; st.go = null; st.on = null; st.up = false; st.held = true; st.lift = 1; sfx('sticker_peel'); setGo(); return true; }, drag: (x, y, touch) => { const ny = y - (touch ? s * 0.5 : 0); st.rot = clamp(lerp(st.rot, (x - st.x) * 0.03, 0.3), -0.4, 0.4); st.x = x; st.y = ny; st.size = s * 1.2; over = cellAt(x, y); }, drop: (x, y, cancel) => { st.held = false; st.rot = 0; const z = cancel ? null : cellAt(x, y); over = null; if (z && may(z.r, z.c)) { place(z.r, z.c); return; } sfx('paper_land', { pitch: 5, vol: 0.5 }); T.move(st, nest, 200); T.move(st, { lift: 0.45 }, 200); seat(nest); } });
    busy = false; setGo(); seat(nest); const v = await end; cells.forEach((z) => T.unbutton(z)); T.unbutton(grip); T.unbutton(go); st.done = true; T.live = true; sfx('paper_lift'); D.act(go, 'crumple', 200, {}, true).then(() => { T.remove(go); go.free(); });
    page.mark((g) => { S.draw(g, id, side + (v.c + 0.5) * s, rim + (v.r + 0.5) * s, s * 0.95, {}); }); T.remove(hand); await T.play(200, (p) => { q.lift = p; q.k = 1 + 0.05 * hump(p); }); D.act(info, 'crumple', 260, {}, true).then(() => { T.remove(info); info.free(); }); sfx('paper_slide'); await T.play(260, (p) => { q.y = py - (T.H * 0.95) * p * p; q.rot = 0.1 * p; }); T.remove(q); q.free(); T.live = false; S0.dy = dy0; S0.bag = 0; return v;
  }

  // ================================================================ the screens
  const worldOf = (run) => { const id = run.duel && run.duel.foe && (run.duel.foe.boss || run.duel.foe.solo) ? run.duel.foe.subject : null, S = id && BT.Scenes && BT.Scenes[id]; return S && S.palette ? S.palette : null; };
  /* UI.ask hangs the panel in the page only after it has been filled, and a desk needs to know how big it is */
  /* a phone that is turned, or that slides its address bar away, gives a desk of another size: everything is laid out again. `run` knows how far we were */
  const screen = (o, make) => ask(Object.assign({ full: true, cls: 'desk' }, o), (p, done) => {
    let D = null, t = 0, over = false; const again = () => { clearTimeout(t); t = setTimeout(() => { if (over || !p.isConnected) return; if (D) D.done(); go(); }, 160); }, go = () => { make(p, (v) => { over = true; const d = D; done(v); setTimeout(() => d.done(), 260); }, (run, on, more) => (D = open(p, run, on, Object.assign({ again }, more)))); }; Promise.resolve().then(go);
  });
  UI.desk = (run, o = {}) => screen({ label: 'Your desk' }, async (p, done, lay) => {
    if (BT.Depth && BT.Depth.free) BT.Depth.free();          // the floors of a fall that did not happen: nine megabytes, and this is where the most is held at once
    const D = lay(run, o.on, { world: worldOf(run) }), { T } = D; D.tape = o.tape;
    /* everything on the desk is booked already or is booked by R.take. The number on the bag starts where it was before the first candy of this desk */
    const L0 = R.lot(run); D.lay(L0 && L0.kind === 'pick' ? STRIP[L0.of] : 'case'); D.mine.shown = Math.max(0, run.candy - run.desk.filter((q) => q.kind === 'candy').reduce((n, q) => n + q.n, 0));
    p.addEventListener('click', (e) => { if (!D.over && !e.target.closest('button') && D.put) D.put(); }); await T.wait(110); let from = null;
    while (!D.over) {
      const at = R.phase(run); T.rate = 1; if (at === 'stick') { const v = await stick(D, from); D.on(R.stick(run, v.r, v.c)); from = null; if (R.phase(run) === 'stick') break; continue; } if (at !== 'desk') break; const lot = R.lot(run);
      /* somebody has put it into your hand already: there is nothing to pick, only somewhere to stick it */
      if (lot.kind === 'pick' && lot.of === 'sticker' && lot.why === 'event' && lot.ids.length === 1) { const ev = R.take(run, lot.ids[0]); if (R.phase(run) === 'stick') { D.on(ev); from = { x: T.W / 2, y: -90, size: 110 }; continue; } }
      if (lot.kind === 'pick') { const r = await pick(D, lot); from = r && r.from; continue; }
      const next = run.desk.find((q) => q.kind === 'pick'); if (next) bakery(run, D, next, D.world).forEach((job, i) => T.wait(420 + i * 150).then(job));
      const what = lot.kind === 'candy' ? await candy(D, lot) : lot.kind === 'hearts' ? await hearts(D, lot) : lot.kind === 'tape' ? await tapeLot(D, lot) : null; D.on(R.take(run)); if (what === 'now') { await UI.case(run, { on: D.on, tape: true }); D.mine.sync(); }
    }
    await Promise.all(D.loose); await T.wait(90); done(true);
  });
  UI.stickOn = (run, o = {}) => screen({ label: 'Put the sticker on your page' }, async (p, done, lay) => { const D = lay(run, o.on, { world: worldOf(run) }); D.lay('none'); D.mine.bag = 1; await D.T.wait(110); done(await stick(D, null)); });

  // ================================================================ tape: two different things become one
  /* a strip across the pair. full: how long it is going to be, len: how much of it has come off the roll (from the end s stands for), up [start, end] 0..1: how far its ends still stand up */
  function strap(g, x, y, full, len, s0, rot, w, up, seed) {
    if (len < 4) return; g.save(); g.translate(x, y); g.rotate(rot); const L = full / 2, e = 24, shut = len < full - 1, a = [up[0] > 0.03 ? e : 0, up[1] > 0.03 && !shut ? e : 0];
    if (shut) { g.beginPath(); if (s0 > 0) g.rect(-L - 30, -90, len + 30, 180); else g.rect(L - len, -90, len + 30, 180); g.clip(); }
    const ends = [[-s0, up[0]], [s0, shut ? 0 : up[1]]]; for (const [s, u] of ends) if (u > 0.03) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(s * (L - e), -w / 2); g.lineTo(s * (L + 3), -w / 2 + 9 * u); g.lineTo(s * (L + 3), w / 2 + 11 * u); g.lineTo(s * (L - e), w / 2 + 2); g.fill(); }
    const l = s0 > 0 ? a[0] : a[1], r = s0 > 0 ? a[1] : a[0]; g.save(); g.beginPath(); g.rect(-L - (l ? -l : 14), -w, full - (l || -14) - (r || -14), w * 2); g.clip(); P.tape(g, 0, 0, full, 0, { w, seed }); g.restore();
    for (const [s, u] of ends) if (u > 0.03) { g.save(); g.translate(s * (L - e), 0); g.transform(1 - 0.22 * u, s * -0.34 * u, 0, 1 + 0.05 * u, 0, 0); g.translate(-s * (L - e), 0); g.beginPath(); g.rect(s > 0 ? L - e - 0.5 : -L - 12, -w, e + 12.5, w * 2); g.clip(); P.tape(g, 0, 0, full, 0, { w, seed }); g.fillStyle = C.ink; for (let i = 0; i < 4; i++) { const Y = -w / 2 + (i + 0.6) * w / 4; g.beginPath(); g.moveTo(s * (L - e), Y - 1.6); g.lineTo(s * (L - e + 9 * u), Y); g.lineTo(s * (L - e), Y + 1.6); g.fill(); } g.restore(); }
    g.restore();
  }
  /* the ceremony. a and b: {id, x, y, size} where the two are now; at: {x, y, size} where it happens. Ends with both of them strapped together there.
     Whoever likes it presses the four ends down himself, one tap each; whoever waits gets a thumb */
  async function taping(D, a, b, at) {
    const { T } = D, z = at.size, dx = z * 0.24, pr = { p: 0, sq: 0 }, tapes = P.STRAPS.map(([l, rot, seed]) => ({ rot, seed, full: l * z, len: 0, up: [0, 0] })), w = z * 0.15, ends = []; let thumb = null, waiting = null;
    const A = { x: a.x, y: a.y, size: a.size }, B = { x: b.x, y: b.y, size: b.size }, R0 = { x: at.x, y: at.y, on: false, turn: 0, k: 1 };
    const two = T.add({ x: at.x, y: at.y, z: 62, draw(g) { g.save(); g.translate(at.x, at.y); g.scale(1 + pr.sq * 0.12, 1 - pr.sq * 0.12); g.translate(-at.x, -at.y); for (const [q, v] of [[a, A], [b, B]]) { const E = extent(q.id, 'trinket'), s = Math.min(v.size / E.w, v.size / E.h); item(g, q.id, 'trinket', v.x - (E.l + E.r) / 2 * s, v.y - (E.t + E.b) / 2 * s, s, { up: v.up || 0, rot: v.rot || 0 }); } tapes.forEach((q, i) => { if (q.len > 0) strap(g, at.x, at.y, q.full, q.len, i ? -1 : 1, q.rot, w, q.up, q.seed); }); g.restore(); if (R0.on) { roll(g, R0.x, R0.y, z * 0.74 * R0.k, R0.turn, 0); } if (thumb) { g.save(); g.translate(thumb.x, thumb.y); g.scale(z / 150, z / 150); BT.Stickers.press(g, 0, 0, thumb.sq); g.restore(); } } });
    /* they are pushed together, and neither of them wanted that */
    sfx('paper_slide', { pitch: 5 }); const a0 = Object.assign({}, A), b0 = Object.assign({}, B); await T.play(330, (p) => { const e = p * (0.4 + 0.6 * p); A.x = lerp(a0.x, at.x - dx, e); A.y = lerp(a0.y, at.y - dx * 0.62, e) - 60 * hump(p); A.size = lerp(a0.size, z * 0.8, p); B.x = lerp(b0.x, at.x + dx, e); B.y = lerp(b0.y, at.y + dx * 0.62, e) - 60 * hump(p); B.size = lerp(b0.size, z * 0.8, p); A.rot = -0.5 * hump(p); B.rot = 0.5 * hump(p); A.up = B.up = 1 - p; }); sfx('land', { pitch: 5 }); buzz(10); await T.play(220, (p) => { pr.sq = wobble(p, 22, 6); A.rot = -0.07 * wobble(p, 20, 5); B.rot = 0.07 * wobble(p, 18, 5); }); pr.sq = 0;
    /* over, then across. The strip comes off the roll with that noise */
    for (let i = 0; i < 2; i++) {
      const q = tapes[i], full = q.full, s = i ? -1 : 1, c = Math.cos(q.rot), n = Math.sin(q.rot), from = { x: at.x - c * full / 2 * s, y: at.y - n * full / 2 * s }, to = { x: at.x + c * (full / 2 + z * 0.1) * s, y: at.y + n * (full / 2 + z * 0.1) * s }, r = z * 0.37; R0.on = true; const r0 = { x: R0.x, y: R0.y }; if (!i) { r0.x = at.x - T.W; r0.y = at.y + 60; }
      await T.play(i ? 170 : 260, (p) => { const e = outCubic(p); R0.x = lerp(r0.x, from.x, e); R0.y = lerp(r0.y, from.y - r * 0.8, e); R0.turn = 6 * p; }); sfx('tape_pull', { pitch: i * 2 }); await T.play(i ? 300 : 430, (p) => { const e = p * p * (3 - 2 * p); q.len = Math.max(0.01, full * e); q.up = [0.85, 0]; R0.x = lerp(from.x, to.x, e); R0.y = lerp(from.y, to.y, e) - r * 0.8; R0.turn = 6 + 9 * e * s; pr.sq = 0.1 * Math.sin(p * 40) * (1 - p); });
      sfx('paper_rip'); buzz(14); q.up = [1, 1]; T.play(200, (p) => { pr.sq = 0.6 * wobble(p, 24, 6); }); await T.play(120, (p) => { R0.y -= 5 * p; }); ends.push([i, 0, from], [i, 1, { x: at.x + c * full / 2 * s, y: at.y + n * full / 2 * s }]);
    }
    const out = { x: R0.x, y: R0.y }; T.play(260, (p) => { R0.x = out.x - T.W * 0.9 * p * p; R0.y = out.y - 80 * p; R0.turn -= 0.3; }).then(() => { R0.on = false; });
    /* pressed down, one end after the other */
    const press = (k) => { const [i, jj] = ends[k], q = tapes[i]; ends.splice(k, 1); sfx('tape_press', { pitch: 3 - ends.length }); buzz(8); const v = q.up[jj]; T.play(90, (p) => { q.up[jj] = v * (1 - p); pr.sq = 0.25 * hump(p); }); if (!ends.length && waiting) waiting(); };
    const pad = { x: at.x, y: at.y, z: 90 }; T.button(pad, { id: 'press', label: 'Press it down', w: z * 1.4, h: z * 1.4, press: (x, y) => { if (!ends.length) return; pad.mine = true; let k = 0, d = 1e9; ends.forEach((e, i) => { const l = Math.hypot(e[2].x - x, e[2].y - y); if (l < d) { d = l; k = i; } }); press(k); }, tap: () => { if (ends.length && !pad.mine) press(0); } });
    await T.wait(340); while (ends.length) { if (pad.mine) { await Promise.race([new Promise((ok) => { waiting = ok; }), T.wait(1500)]); pad.mine = false; if (!ends.length) break; } const e = ends[0], m = { x: e[2].x + 5, y: e[2].y + 6 }, t0 = thumb || { x: T.W + 60, y: at.y + 200 }; thumb = { x: t0.x, y: t0.y, sq: 0 }; const x0 = thumb.x, y0 = thumb.y; await T.play(120, (p) => { thumb.x = lerp(x0, m.x, outCubic(p)); thumb.y = lerp(y0, m.y, outCubic(p)) - 22 * hump(p); }); const k = ends.indexOf(e); if (k >= 0) press(k); await T.play(90, (p) => { thumb.sq = hump(p); }); }
    T.unbutton(pad); if (thumb) { const x0 = thumb.x, y0 = thumb.y; T.play(200, (p) => { thumb.x = x0 + 260 * p * p; thumb.y = y0 + 260 * p * p; }).then(() => { thumb = null; }); }
    const burst = T.add({ x: at.x, y: at.y, z: 61, p: 0, draw(g, q) { rays(g, at.x, at.y, z * (0.72 + 0.24 * outCubic(q.p)), q.p, 16); } }); sfx('grade_up', { step: 2 }); buzz([12, 40, 24]); const sun = T.add({ x: at.x, y: at.y, z: 60, p: 0, draw(g, q) { star(g, at.x, at.y, z * 0.86, q.p, 31); } }); T.play(260, (p) => { sun.p = p; }).then(() => T.wait(620)).then(() => T.play(200, (p) => { sun.p = 1 + p; })).then(() => T.remove(sun)); await T.play(520, (p) => { burst.p = p; pr.sq = 0.9 * wobble(p, 19, 5); }); T.remove(burst); return two;
  }

  /* the lid, and the zip that goes round it. p 0: open, 1: shut */
  function lid(g, S, p) {
    if (p <= 0) return; const x0 = S.x + 9, y0 = S.y + S.dy + 9, w = S.w - 18, h1 = S.h - 18, X = lerp(x0 + w + 40, x0 - 46, p), lean = 34, edge = []; for (let i = 0; i <= 14; i++) { const u = i / 14; edge.push([X + lean * (1 - u * 2) + 5 * Math.sin(u * 7 + p * 9), y0 + h1 * u]); }
    g.save(); g.beginPath(); g.rect(x0, y0, w, h1); g.clip(); g.save(); g.beginPath(); edge.concat([[x0 + w + 60, y0 + h1], [x0 + w + 60, y0]]).forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fillStyle = C.hot; g.fill(); g.clip();
    P.bit(['lid', w | 0, h1 | 0].join(), [w + 20, h1 + 20], (g) => { for (const [a, b, c] of [[-0.42, -0.3, 0.5], [0.24, 0.36, -0.4], [-0.3, 0.4, 0.2], [0.2, -0.36, 0.3]]) P.line(g, `${a * w},${b * h1},1 ${a * w + 34},${b * h1 + 14 * c},6 ${a * w + 74},${b * h1 + 30 * c},1`, C.ink, { seed: Math.abs(a * 100) | 0 }); const q = P.outline([[-58, -34], [57, -37], [60, 33], [-59, 36]], ['soft', 'cut', 'soft', 'cut'], 23).q; P.poly(g, P.contour(q, 1.6, 5, 3), C.ink); P.poly(g, q, C.pale); P.hand(g, 'Me', 0, 17, 56, C.blue, { align: 'center', who: 'e', fat: 0.1 }); for (const [x, y] of [[-52, -27], [51, -30], [53, 26], [-52, 28]]) { P.line(g, `${x - 5},${y - 5},2.4 ${x + 5},${y + 5},2.4`, C.hot, { seed: x + 90 }); P.line(g, `${x + 5},${y - 5},2.4 ${x - 5},${y + 5},2.4`, C.hot, { seed: y + 90 }); } }, 0.5)(g, x0 + w * 0.5, y0 + h1 * 0.5); g.restore();
    g.strokeStyle = C.ink; g.lineWidth = 9; g.beginPath(); edge.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); g.fillStyle = C.pale; for (let i = 0; i < 42; i++) { const u = i / 41 * 14, j = Math.min(13, u | 0), t = u - j, a = lerp(edge[j][0], edge[j + 1][0], t), b = lerp(edge[j][1], edge[j + 1][1], t); g.fillRect(a - 4.4, b - 1.4, 6, 2.9); } g.restore();
    const [sx, sy] = edge[4]; if (p < 1 && sx > x0 && sx < x0 + w) P.bit('slider', [60, 60], (g) => { P.shape(g, '-9,-12! 9,-12! 11,10! -11,10!', C.sun, [1.8, 4.4]); P.line(g, '0,8,3 -13,17,3', C.ink); P.shape(g, '-14,14! -4,21! -14,28 -24,22!', C.sun, [1.6, 4]); }, 0.4)(g, sx, sy);
  }

  // ================================================================ the whole case
  UI.case = (run, o = {}) => screen({ label: 'Your pencil case' }, async (p, done, lay) => {
    const D = lay(run, o.on, { world: o.tape ? worldOf(run) : null, case: true }), { T } = D; let cur = null, first = null, asking = false, info = null, chips = [], busy = true, over = false;
    const Wt = W().tape || {}, Ws = W().sell || {}, S = D.lay('case'), row = T.H - D.sb - (D.low ? 30 : 42), row1 = row - (D.low ? 50 : 62), top = S.y + S.h + (D.low ? 7 : 16), room = row1 - (D.low ? 22 : 30) - top, name = (id) => curly(thingOf(id, 'trinket').name), full = () => S.slots.filter((z) => z.spot && z.spot.ids), can = (z) => run.tape > 0 && z.spot.ids.length === 1 && full().some((q) => q !== z && q.spot.ids.length === 1 && R.canTape(run, z.spot.ids[0], q.spot.ids[0]));
    const title = () => { const n = full().length; const w = own('case'); D.title(w[0], run.tape > 0 ? put(Wt.left || '{n} tape', { n: run.tape }) : D.sub(w[1], run.seed + n)); };
    D.front = (g) => lid(g, S, D.zip || 0); D.zip = calm() ? 0 : 1; title(); if ((run.slots || 5) % 3 === 0 || run.slots === 4) T.add({ x: 0, y: 0, z: 4, draw(g) { if (run.tape > 0 && !S.noRoll) roll(g, S.px - 62, S.py + 4, D.low ? 40 : 50, 0.3, 1); } });

    // ---- the page about one of them
    function clearInfo() { if (!info) return; const q = info; info = null; T.unbutton(q); T.play(150, (p) => { q.x -= 34 * p; q.rot -= 0.02; }, inCubic).then(() => { T.remove(q); q.free(); }); }
    function tell(z) {
      clearInfo(); const w = T.W - 20, ids = z.spot.ids, two = ids.length > 1, shut = z.spot.box && z.spot.shut, g0 = P.ruler(), x0 = 30, tw = w - x0 - 22, blocks = [], spots = [], written = [];
      const say1 = (id) => { const t = thingOf(id, 'trinket'), nz = two ? 25 : D.low ? 29 : 33, text = textOf(run, id), known = W().known ? W().known(text) : [], f = P.flow(g0, text, 0, 0, tw, { size: two ? 17 : D.low ? 18 : 20, dry: true, lines: two ? 3 : 4 }), help = !two && W().plainOf ? curly(W().plainOf(id, 'trinket')) : ''; return { id, t, nz, text, known, f, help, p: help ? P.flow(g0, help, 0, 0, tw, { size: D.low ? 16 : 18, gap: D.low ? 18 : 20.5, dry: true }) : null, g: gradeOf(run, id), styles: (R.stylesOf ? R.stylesOf(id, 'trinket') : []) || [] }; };
      if (!shut) ids.forEach((id) => blocks.push(say1(id))); const m = D.low ? 24 : 28, one = blocks[0], jz = { size: D.low ? 16 : 18, italic: true, color: '#574e47' };
      /* what it does for you comes first, the joke only if there is room for it */
      const base = shut ? 110 : 12 + blocks.reduce((n, b) => n + b.nz * 0.86 + b.f.gap * 1.12 + (b.f.n - 1) * b.f.gap + (two ? 17 : 8), 0) + (two ? 8 : (one.p ? one.p.h + 5 : 0) + m * 0.9 + 14), joke = !two && !shut && one.t.flavor ? P.flow(g0, curly(one.t.flavor), 0, 0, tw, Object.assign({ dry: true }, jz)) : null, jh = joke && base + joke.h + (D.low ? 12 : 20) + 12 <= room ? joke.h + (D.low ? 12 : 20) : 0, h1 = clamp(base + jh + 12, 120, room);
      const write = (g, dry) => {                              // once dry, to know where everything stands
        let y = 12; blocks.forEach((b, j) => {
          y += b.nz * 0.86; if (dry) written.push([x0, y - b.nz * 0.78, Math.min(tw - 48, P.handWidth(curly(b.t.name), b.nz, { who: b.id })), b.nz], [w - 58, y - b.nz, 36, b.nz * 1.2]); else { P.hand(g, curly(b.t.name), x0, y, b.nz, PEN[b.t.rarity] || C.blue, { who: b.id, max: tw - 48 }); red(g, b.g, w - 24, y + 2, b.nz * 1.3, { align: 'right', fat: 0.09 }); }
          y += b.f.gap * 1.12; const at = P.flow(dry ? g0 : g, b.text, x0, y, tw, { size: b.f.size, lines: b.f.n, known: b.known, dry }); if (dry) { at.known.forEach((q) => spots.push({ word: q.id, x: q.x, y: q.y, w: q.w, h: q.h })); written.push([x0, y - b.f.size, at.w, at.h]); } y += (b.f.n - 1) * b.f.gap + (two ? 9 : 8);
          if (two) { if (!j && !dry) P.rule(g, x0, y + 5, w - 40, y + 4, 2.4, C.blush, 4); y += 8; return; }
          if (b.p) { if (!dry) P.flow(g, b.help, x0, y + b.p.size * 0.98, tw, { size: b.p.size, gap: b.p.gap, color: '#3b2f28', num: '#3b2f28' }); y += b.p.h + 5; }
          let X = x0; y += m * 0.9; b.styles.forEach((q) => { const n = ((R.STYLES || {})[q] || {}).name || q; g0.font = '17px FellSC'; const l = g0.measureText(n).width; if (dry) spots.push({ style: q, x: X, y: y - m * 0.75, w: m + 4 + l, h: m }); else { mark(g, q, X + m / 2, y - m * 0.24, m); P.print(g, n, X + m + 4, y, 17, C.ink, { font: 'FellSC' }); } X += m + l + 18; }); if (dry) written.push([x0, y - m * 0.8, X - x0, m]);
          if (jh && !dry) P.flow(g, curly(b.t.flavor), x0, y + (D.low ? 26 : 32), tw, jz);
        });
      };
      if (!shut) write(g0, true); const corners = [[0, 0], [w, 0], [w, h1], [0, h1]];
      const s = P.make('corner', w, h1, { seed: ids.join() + ids.map((id) => run.grades[id]).join(), from: 3, side: ['torn', 'torn', 'cut', 'cut'], line: 34, gap: 22, wild: 4, curl: shut ? [1, 20] : folded(corners, [1, 2, 3], 18, written.concat(jh ? [[x0, h1 - joke.h - 12, joke.w, joke.h]] : [])), print: () => {}, paint(g) { if (shut) { const w2 = own('shoebox'); P.hand(g, w2[0], x0, 40, 30, C.ink, { who: 'b' }); P.flow(g, w2[1], x0, 72, tw, { size: 18 }); return; } write(g, false); } });
      info = D.scrap(s, T.W / 2 + T.W, top + h1 / 2, { rot: 0.012, z: 9 }); const me = info; T.move(me, { x: T.W / 2 }, 240, outBack); if (spots.length) T.button(me, { id: 'words', label: blocks.map((q) => q.text + ' ' + q.help).join(' '), w, h: h1, tap: (e) => { const q = D.under(me, e, spots, 15); if (q) D.explain(q); } });
    }
    const plain = (text) => { clearInfo(); const w = T.W - 40, f = P.flow(P.ruler(), curly(text), 0, 0, w - 44, { size: 19, dry: true }), s = P.make('sticky', w, f.h + 40, { seed: text, paint(g) { P.flow(g, curly(text), 22, 36, w - 44, { size: 19 }); } }); info = D.scrap(s, T.W / 2 + T.W, top + 12 + f.h / 2 + 20, { rot: -0.015, z: 9 }); const me = info; T.move(me, { x: T.W / 2 }, 240, outBack); };

    // ---- the buttons under it
    function buttons(list) {                                   // up to two under the page, and the way out below them
      chips.forEach((q) => { T.unbutton(q); T.move(q, { y: q.y + 110 }, 140, inCubic).then(() => { T.remove(q); q.free(); }); }); chips = []; const up = list.filter((b) => b.id !== 'leave'), low = list.filter((b) => b.id === 'leave'), y1 = low.length && info && info.h ? Math.min(row1, top + info.h + (D.low ? 26 : 36)) : row1;
      [[up, y1], [low, row]].forEach(([l, y]) => { const gap = 9, sum = l.reduce((n, b) => n + b.share, 0), all = Math.min(T.W - 20, 400) - gap * (l.length - 1); let x = (T.W - all - gap * (l.length - 1)) / 2; l.forEach((b, i) => { b.w = Math.min(all, Math.floor(all * b.share / Math.max(sum, 1.6))); if (l.length === 1) x = (T.W - b.w) / 2; const q = chip(D, Object.assign({ rot: [-0.012, 0.016, -0.01][i % 3], h: D.low ? 43 : 50 }, b), x + b.w / 2, y); x += b.w + gap; q.y += 110; T.move(q, { y }, 230 + i * 40, outBack); chips.push(q); }); });
    }
    /* as long as there is something to tape the way out is a quiet one: yellow is what you came for */
    const leave = () => { const some = full().some(can); return { id: 'leave', text: tell1(some ? 'notnow' : 'zip'), kind: some ? 'plain' : 'go', share: some ? 1.1 : 1.6, size: 24, tap: () => shut() }; };
    function main() { const z = cur, list = []; if (z && !(z.spot.box)) list.push({ id: 'sell', text: tell1('tradein'), pay: R.priceOf(run, z.spot.ids[0]), kind: 'plain', share: 1.35, tap: () => sure(z) }); if (z && can(z)) list.push({ id: 'tape', text: tell1('tape'), kind: 'tape', share: 1, size: 23, tap: () => begin(z) }); list.push(leave()); buttons(list); }
    function choose(z, quiet) {
      if (busy) return; if (first) { if (z === first) { stop(); return; } if (z.spot.ids.length > 1) { sfx('deny'); plain(Wt.taken || ''); return; } both(first, z); return; }
      if (asking) { if (!can(z)) { sfx('deny'); plain(z.spot.ids.length > 1 ? Wt.taken || '' : Wt.none || ''); return; } asking = false; cur = z; T.play(230, (p) => { const e = outBack(p); z.over = e; z.hop = 10 * e; z.k = 1 + 0.06 * e; }); begin(z); return; }
      if (cur && cur !== z) { const q = cur; T.play(120, (p) => { q.over = 1 - p; q.hop = 10 * (1 - p); q.k = 1 + 0.06 * (1 - p); }); } if (cur === z) { T.play(240, (p) => { z.rot = 0.12 * wobble(p, 18, 5); }); return; } cur = z; if (!quiet) { sfx('paper_lift', { pitch: 3 }); buzz(5); } T.play(230, (p) => { const e = outBack(p); z.over = e; z.hop = 10 * e; z.k = 1 + 0.06 * e; }); tell(z); main(); UI.live(z.spot.ids.map((id) => `${name(id)}, ${gradeOf(run, id)}. ${textOf(run, id)}`).join(' '));
    }
    function seat() { S.slots.forEach((z, i) => { T.unbutton(z); if (!z.spot || !z.spot.ids) return; const a = S.at(i); z.x = a.x; z.y = a.y + S.h * 0.06; z.z = 6; T.button(z, { id: z.spot.ids[0], label: z.spot.ids.map((id) => `${name(id)}, ${gradeOf(run, id)}`).join(' and '), first: i === 0, w: a.d - 6, h: S.h / 2 - 16, tap: () => choose(z), grab: () => { if (busy || first || z.spot.ids.length > 1 && !run.candy && false) return false; choose(z); z.away = 1; held = { z, i, x: a.x, y: a.y }; hv = T.add({ x: a.x, y: a.y, z: 80, rot: 0, draw(g, v) { g.save(); g.translate(v.x, v.y); g.rotate(v.rot); drawSpot(g, z.spot, 0, 0, S.size() * 1.12, { t: T.t }); g.restore(); } }); return true; },
      drag: (x, y, touch) => { if (!held) return; hv.rot = clamp(lerp(hv.rot, (x - hv.x) * 0.02, 0.3), -0.5, 0.5); hv.x = x; hv.y = y - (touch ? 40 : 0); const t = under(x, y); if (t !== held.over) { if (held.over) { const q = held.over; T.play(120, (p) => { q.over = 1 - p; }); } held.over = t; if (t) { sfx('hover'); T.play(140, (p) => { t.over = p; }); } } },
      drop: (x, y) => { if (!held) return; const { over: t } = held, bag = Math.hypot(x - S.px, y - S.py) < 62; held = null; const v = hv; hv = null; if (bag && !z.spot.box) { T.remove(v); sell(z, { x: v.x, y: v.y }); return; } if (t && can(z) && t.spot.ids.length === 1) { T.remove(v); z.away = 0; T.play(100, (p) => { t.over = 1 - p; }); first = z; asking = false; both(z, t); return; } if (t) { T.play(100, (p) => { t.over = 1 - p; }); if (!run.tape) plain(Wt.none || ''); } const x0 = v.x, y0 = v.y; T.play(200, (p) => { const e = outBack(p); v.x = lerp(x0, a.x, e); v.y = lerp(y0, a.y - 10, e); v.rot *= 0.8; }).then(() => { T.remove(v); z.away = 0; sfx('case_in', { vol: 0.6 }); }); } }); }); }
    let held = null, hv = null; const under = (x, y) => full().find((q) => { const i = S.slots.indexOf(q), a = S.at(i); return held && q !== held.z && Math.abs(a.x - x) < a.d / 2 && Math.abs(a.y - y) < S.h / 4; }) || null;

    // ---- trade it in
    function sure(z) { const n = R.priceOf(run, z.spot.ids[0]); plain(put(Ws.sure || '', { thing: z.spot.ids.map(name).join(' and '), n })); buttons([{ id: 'keep', text: Ws.no || 'Keep it', kind: 'plain', share: 1.3, tap: () => { tell(z); main(); } }, { id: 'ok', text: Ws.button || 'Trade it in', kind: 'go', share: 1.2, size: 21, tap: () => sell(z) }]); }
    async function sell(z, from) { if (busy) return; busy = true; first = null; asking = false; const n = R.priceOf(run, z.spot.ids[0]), i = S.slots.indexOf(z), a = from || S.at(i), ev = R.sell(run, z.spot.ids[0]); if (!ev.length) { busy = false; z.away = 0; sfx('deny'); return; } D.on(ev); clearInfo(); z.away = 1; z.over = 0; cur = null; sfx('sell', { step: n }); const spot = z.spot, f = T.add({ x: a.x, y: a.y, z: 70, r: 0, s: 1, draw(g, v) { g.translate(v.x, v.y); g.rotate(v.r); g.scale(v.s, v.s); drawSpot(g, spot, 0, 0, S.size() * 1.1); } }); await T.play(420, (p) => { f.x = lerp(a.x, T.W + 90, p * p); f.y = a.y - 130 * hump(p * 0.8) - 40 * p; f.r = 3 * p; f.s = 1 + 0.3 * p; }); T.remove(f); await D.sweets(n, { x: T.W - 10, y: S.y + 30 }); S.sync(); title(); seat(); busy = false; const l = full(); if (l.length) choose(l[Math.min(i, l.length - 1)], true); else { plain(tell1('empty')); main(); } }

    // ---- tape
    function begin(z) { if (busy) return; first = z; sfx('tape_pull', { vol: 0.4 }); plain(Wt.second || 'And which one?'); full().forEach((q, k) => { if (q !== z && q.spot.ids.length === 1) T.wait(k * 60).then(() => first && T.play(500, (p) => { q.rot = 0.13 * wobble(p, 20, 3.4); q.hop = 8 * hump(p); })); }); buttons([{ id: 'stop', text: Wt.stop || 'Let go', kind: 'plain', share: 1, tap: () => stop() }]); }
    function stop() { const z = first; if (busy || !z) return; first = null; S.slots.forEach((q) => { if (q !== z && (q.over || q.hop)) { const o0 = q.over; T.play(120, (p) => { q.over = o0 * (1 - p); q.hop *= 1 - p; }); } }); cur = null; choose(z); }
    function both(a, b) { T.play(200, (p) => { b.over = outBack(p); b.hop = 10 * outBack(p); }); sfx('paper_lift', { pitch: 5 }); plain(put(Wt.sure || '', { a: name(a.spot.ids[0]), b: name(b.spot.ids[0]) })); buttons([{ id: 'stop', text: Wt.stop || 'Let go', kind: 'plain', share: 0.9, tap: () => stop() }, { id: 'ok', text: Wt.go || 'Tape them', kind: 'go', share: 1.4, size: 23, tap: () => tape(a, b) }]); }
    async function tape(a, b) {
      if (busy) return; const ida = a.spot.ids[0], idb = b.spot.ids[0], ia = S.slots.indexOf(a), ib = S.slots.indexOf(b), pa = S.at(ia), pb = S.at(ib), ev = R.tapeUp(run, ida, idb); if (!ev.length) { sfx('deny'); return; } busy = true; D.on(ev); title(); T.live = !calm(); clearInfo(); buttons([]); S.noRoll = true; S.slots.forEach((z) => { T.unbutton(z); z.over = 0; z.hop = 0; z.k = 1; }); a.away = b.away = 1; const z = Math.min(room * 0.8, D.low ? 158 : 200), at = { x: T.W / 2, y: top + room * 0.52, size: z };
      const two = await taping(D, { id: ida, x: pa.x, y: pa.y - 10, size: S.size() * 1.05 }, { id: idb, x: pb.x, y: pb.y - 10, size: S.size() * 1.05 }, at); const line = P.make('corner', T.W - 36, 62, { seed: ida + idb, from: 4, line: 42, gap: 23, holes: false, paint(g, s) { P.hand(g, curly(pickOne(Wt.after, run.seed + run.taped.length * 3) || ''), s.w / 2, 38, 22, C.ink, { align: 'center', max: s.w - 34, who: 'b' }); } }), q = D.scrap(line, T.W / 2, row - 6, { rot: -0.02, hide: true, z: 65 }); D.fling(q, [-T.W, 90], -0.4, 4); await T.wait(900);
      S.sync(); first = null; const j = S.slots.findIndex((v) => v.spot && v.spot.ids && v.spot.ids.includes(ida)), v = S.slots[j], pj = S.at(j); v.away = 1; T.remove(two); const f = T.add({ x: at.x, y: at.y, z: 64, s: 1, draw(g, u) { P.pair(g, ida, idb, u.x, u.y, u.s, { palette: 'color' }); } }); f.s = z; const s1 = S.size() * 0.86; await T.play(330, (p) => { const e = p * (0.4 + 0.6 * p); f.x = lerp(at.x, pj.x, e); f.y = lerp(at.y, pj.y, e) - 50 * hump(p); f.s = lerp(z, s1, p); }); T.remove(f); v.away = 0; await into(D, j); D.toss(q, [T.W, -200]); S.noRoll = false; title(); seat(); T.live = false; busy = false; cur = null; choose(S.slots[j], true);
    }

    async function shut() { if (busy || over) return; over = true; busy = true; sfx('case_zip'); chips.forEach((q) => T.unbutton(q)); S.slots.forEach((z) => T.unbutton(z)); clearInfo(); await T.play(330, (p) => { D.zip = p; }); await T.wait(130); done(true); }
    p.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !D.over) shut(); });
    await T.wait(calm() ? 10 : 330); sfx('case_zip', { pitch: 3 }); await T.play(360, (p) => { D.zip = 1 - p * p * (3 - 2 * p); }); seat(); busy = false; const l = full(); if (o.tape && l.some(can)) { asking = true; plain(Wt.first || 'Which one?'); l.forEach((q, k) => { if (can(q)) T.wait(k * 60).then(() => T.play(500, (p) => { q.rot = 0.13 * wobble(p, 20, 3.4); q.hop = 8 * hump(p); })); }); buttons([leave()]); } else if (l.length) choose(l[0], true); else { plain(tell1('empty')); main(); }
  });

  /* a list of small jobs that paint the next desk before anybody looks at it, for whoever has a second to spare (while a fight is being signed). Calling it twice does no harm */
  UI.desk.ahead = (run) => {
    const S = BT.Stage && BT.Stage.view, at = R.phase(run); if (!S || at !== 'desk') return []; const [st, sb] = vh(), G = planOf(S.W, S.H, st, sb), d = P.dpr(), world = worldOf(run), light = (world && world.deep) || C.deep, key = woodKey(run, G, d, light), lot = run.desk.find((q) => q.kind === 'pick');
    return [() => { if (!ready.has(key)) ready.set(key, woodOf(run, G, d, light)); }].concat(lot ? bakery(run, G, lot, world) : []);
  };
  UI.desk.layOut = (run, lot, w, h) => layOut(roomFor(planOf(w, h, 0, 0), lot.of), run, lot, null);
  /* for Eddie's counter: the same case, and the same picture of what is in a loop */
  UI.desk.strip = strip; UI.desk.drawSpot = drawSpot;
})(window.BT = window.BT || {});

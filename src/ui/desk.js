/* TIC TAC GO: what lies between two fights. An old teal school desk that everybody has scratched something into, a lamp over it, and torn pieces of paper with the things you may take.

     UI.desk(run, {on})      after a fight: candy and hearts come by themselves, then the picks, one after the other, until nothing lies there any more. Does the taking itself;
                             on(events) after every change, with the list the rules gave
     UI.desk.ahead(run)      a list of small jobs that paint the next desk before anybody looks at it
     UI.tiny(kind)           what a special mark does, on a page of three by three, played by the real rules: {secs, draw(g, size, t)}. null for a plain one
     UI.bench(el, {seed, room, x, y, lamp, rings, quiet, night})   the same desk behind a page made of elements     UI.carved(text, o)   the scratched yellow heading as an element
     UI.night                what the other quiet screens borrow (src/ui/shop.js, src/ui/rooms.js):
       open(panel, run, on, o)   a table with the strip below it          screen(o, make)   the layer it lives in
       bar                       the strip: what it is in a fight it is here. Your hearts and your candy on the left, what you say no with where HOLD is, what you say yes with where GO is, what you carry below
       scrap card pic look fly   a piece of paper with something on it, and what it can do

   One canvas (BT.Paper.table) and real buttons over it, for thumbs, keys and screen readers. data-id: the id of the thing, or ok pass leave sell tape out:<id> mine:<id>.
   The ladder of docs/ART.md holds here too: what you may choose is lit, and as soon as you take up one of them it comes towards you, with yellow paint all the way round its torn edge, and the others sink into the teal shade of the desk. Yellow is that edge, the strip that says what it is good for, and the one button that does it.
   Speed: the wood is one picture, every paper is one (P.lay: its shadow, the sheet and the thing on it), and growing is only a transform.
   Nothing is remembered here: close the page in the middle of it and it opens again from `run` alone. */
(function (BT) {
  'use strict';
  const UI = BT.UI, P = BT.Paper, Ink = BT.Ink, R = BT.Rules, { ask } = UI, { calm } = UI.fx, Type = BT.Type;
  const { clamp, lerp, smooth, outBack, outCubic, inCubic, blot, brush, form, rnd, canvas, drop, TAU } = Ink, W = () => R.WORDS || {};
  const N = { ink: '#14100f', dark: '#1e2729', asleep: '#3b4749', grey: '#68736f', quiet: '#a0aaa4', slip: '#f6ecd6', paper: '#f7f1e3', cream: '#fffaf0', yellow: '#ffc914', side: '#9a6f04', red: '#d3231b', blue: '#1729b4' };
  /* a picture that sleeps, and a small one that somebody has only sketched in the corner of a scrap */
  const SLEEP = { ink: '#0b0d10', deep: '#2b4549', hot: '#6c6a68', accent: '#8f8d78', pale: '#aab0a6' }, FAINT = { ink: '#7d7568', deep: '#b6ab9c', hot: '#a4998a', accent: '#cec2b1', pale: '#efe6de' };
  let back1 = null;      // the desk that is only being laid out again, because the phone was turned: that makes no sound
  const sfx = (id, o) => { if (back1 && !back1.over) return; if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); }, buzz = (n) => { if (navigator.vibrate && !calm()) navigator.vibrate(n); };
  const put = (s, v) => (W().put ? W().put(s, v) : String(s)), curly = (s) => (W().curly ? W().curly(s) : String(s)), GRADES = () => R.GRADES || ['C', 'B', 'A', 'A+'];
  const thingOf = (id, of) => (R.thing ? R.thing(id, of === 'trophy' ? 'trinket' : of) : null) || (of === 'tape' ? Object.assign({ name: 'Tape', text: '' }, W().tape) : null) || { name: id, text: '' };
  const quietly = (run) => Object.assign({}, run, { duel: null }), textOf = (run, id, of, grade) => curly(of === 'trinket' || of === 'trophy' ? R.text(quietly(run), id, grade === undefined ? undefined : { grade }) : thingOf(id, of).text || '');
  const hump = (t) => Math.sin(clamp(t) * Math.PI), hash = (s, n) => BT.util.hash('q' + s) % n, text = (g, s, x, y, z, c, align) => Type.text(g, s, x, y, z, c, { align: align || 'left', dry: false }), wide = (s, z) => Type.width(s, z);
  const safe = () => { if (BT.Stage && BT.Stage.ui && BT.Stage.ui.side) return [BT.Stage.ui.safe.top, BT.Stage.ui.safe.bottom]; const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.append(p); const s = getComputedStyle(p), v = [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0]; p.remove(); return v; };
  /* what this file says itself. Every word can be replaced by one of the same name in R.WORDS.desk */
  const SAY = { yes: 'TAKE IT', no: 'LEAVE IT', better: 'UP TO {grade}', swap: 'SWAP', which: 'WHICH GOES?', later: 'LATER', trade: 'TRADE IN', tapeTwo: 'TAPE TWO', got: 'GOT IT', ntimes: 'You have {n} of these.' };
  const word = (k, v) => { const w = (W().desk || {})[k]; return put(typeof w === 'string' ? w : SAY[k], v || {}); };

  // ================================================================ pictures
  const icon = (g, id, x, y, size, o) => BT.Icons.draw(g, id, x, y, size, o), drawn = (id) => !!id && BT.Icons.has(id), pid = (id, of) => (of === 'contraband' && drawn('pocket_' + id) ? 'pocket_' + id : of === 'tape' ? 'tape' : id);
  /* how much room a picture really takes: its ink, as shares of its size, seen from the middle. Some are tall, some are wide */
  const extents = new Map(); function extent(id) {
    let e = extents.get(id); if (e) return e; const n = 96, c = canvas(n, n), g = c.getContext('2d', { willReadFrequently: true }), k = 60; icon(g, id, n / 2, n / 2, k, { palette: 'color' });
    const im = BT.Ink.peek(g, 0, 0, n, n), d = im && new Uint32Array(im.data.buffer); let l = n, r = 0, t = n, b = 0; if (d) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x] >>> 24 > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    drop(c); e = r < l ? { l: -0.5, r: 0.5, t: -0.5, b: 0.5 } : { l: (l - n / 2) / k, r: (r + 1 - n / 2) / k, t: (t - n / 2) / k, b: (b + 1 - n / 2) / k }; e.w = e.r - e.l; e.h = e.b - e.t; if (r >= l) extents.set(id, e); return e;      // nothing there: a browser that has just lost all its pictures. That is not kept
  }
  /* as big as it can be in a box, whatever its shape */
  function fit(g, id, x, y, w, h, o) { const E = extent(id), z = Math.min(w / E.w, h / E.h); icon(g, id, x - (E.l + E.r) / 2 * z, y - (E.t + E.b) / 2 * z, z, Object.assign({ palette: 'color' }, o)); return z; }
  const SWEET = { pale: '#f9ebd0', hot: '#df3d1c', ink: '#14100f' };
  /* one wrapped candy, `size` from one twist of paper to the other */
  function sweet(g, x, y, size, rot = 0, asleep) { P.bit(asleep ? 'candy0' : 'candy1', [96, 60], (q) => { for (let i = 0; i < 10; i++) { q.save(); q.translate(Math.cos(i / 10 * TAU) * 2.4 + 1, Math.sin(i / 10 * TAU) * 2.4 + 1.4); BT.Hud.paintCandy(q, { pale: N.ink, hot: N.ink, ink: N.ink }); q.restore(); } BT.Hud.paintCandy(q, asleep ? { pale: N.quiet, hot: N.grey, ink: N.ink } : SWEET); }, 0.5)(g, x, y, rot, size / 78); }
  const HEART = '0,38 -24,18 -39,-2 -38,-22 -22,-34 -6,-30 0,-18! 7,-31 24,-34 39,-21 39,0 24,19', HURT = {};
  function heart(g, x, y, size, col = N.red) { HURT.a = HURT.a || form(HEART, { w: [3, 5], seed: 81001, rough: 0.4 }); HURT.s = HURT.s || brush('-27,-6,1.6 -29,-18,6.4 -18,-25.6,1.8', { rough: 0.5 }); g.save(); g.translate(x, y); g.scale(size / 82, size / 82); HURT.a.draw(g, col, N.cream); if (col === N.red) HURT.s.fill(g, '#ff8a7a'); g.restore(); }
  /* a roll of tape. The drawer of icons has a good one; until it is there a ring does it */
  function roll(g, x, y, size) { if (drawn('tape')) { fit(g, 'tape', x, y, size, size); return; } P.bit('roll', [90, 90], (q) => { P.oval(q, 2, 4, 36, 33, N.ink); P.oval(q, 0, 0, 34, 31, '#e9d9a8'); P.oval(q, 0, 0, 17, 15, N.ink); P.shape(q, '18,20! 44,24! 43,34! 14,30!', '#e9d9a8', [1.4, 3.4]); }, 0.4)(g, x, y, 0, size / 80); }
  /* any thing of any kind, in a box of `size`. night: it sleeps. act 0..1: a knickknack does what it does */
  function pic(g, id, of, x, y, size, o = {}) {
    if (of === 'mark') { BT.Board.glyph(g, id, x, y, size, o.night ? { col: N.quiet } : undefined); return; } if (of === 'tape') { roll(g, x, y, size); return; } if (of === 'candy') { sweet(g, x, y, size, 0.25, o.night); return; } if (of === 'hearts') { heart(g, x, y, size); return; } if (of === 'coat') { text(g, '?', x, y, size, N.ink, 'center'); return; }
    if (o.pair) { P.pair(g, id, o.pair, x, y, size * 0.9, { palette: o.night ? SLEEP : 'color' }); return; }
    const q = pid(id, of), E = extent(q), z = Math.min(size / E.w, size / E.h), X = x - (E.l + E.r) / 2 * z, Y = y - (E.t + E.b) / 2 * z; if (o.act !== undefined && o.act < 1 && BT.Acts && BT.Acts.has(id) && of !== 'contraband') { BT.Acts.draw(g, id, X, Y, z, o.act, { palette: 'color', big: 0.8, seed: 1 }); return; }
    icon(g, q, X, Y, z, { palette: o.night ? SLEEP : 'color', solid: o.solid });
  }

  // ================================================================ a mark shows what it does
  /* A page of three by three, and the real rules write on it (src/rules/fight.js): what you see here is what happens in a fight. [the page before, where it goes, what happens then].
     go: GO!, and the number. hold: HOLD, and they do not write. hold5: they write on square 5. first: another mark is written before it. wet: squares that are soaked already */
  const TRY = {
    bold: ['X.X......', 1, 'go'], wet: ['X.X......', 1, 'go'], star: ['.X.X.X.X.', 4, 'go'], twin: ['X........', 1, 'go'], bomb: ['O.O....O.', 4], ghost: ['XOX......', 1, 'go'], glue: ['X.X......', 1, 'go'], gold: ['X.X......', 1, 'go'], bridge: ['X........', 2, 'go'],
    ivy: ['......XX.', 8, 'hold go'], trap: ['.........', 4, 'hold1'], glass: ['X.X......', 1, 'go'], dice: ['X.X......', 1, 'go'], copycat: ['..X......', 1, 'go', { first: ['bold', 0] }],
  };
  const NOBODY = { id: 'nobody', student: '', boss: '', twist: null, special: null, say: {} }, films = new Map();
  function rehearse(kind) {
    const [page, at, then, more = {}] = TRY[kind], run = R.newRun({ seed: 5 }), F = { marks: [], soak: [], lit: [], words: [], calls: [], total: null, secs: 0 }; let t = 0.1; run.trinkets = []; run.desk = []; run.marks = Array(8).fill('x'); run.mem = {}; run.hearts = 20;
    const D = run.duel = { size: { rows: 3, cols: 3 }, cells: Array.from({ length: 9 }, (_, i) => ({ r: i / 3 | 0, c: i % 3, i, m: null, k: null, id: 0, soak: (more.wet || []).includes(i) ? 1 : 0, up: 0, at: 0, hand: false, shut: 0, why: null })), page: 1, turn: 1, spoke: 9, held: 0, fulls: 0, left: 0, lit: [], hand: [], bag: [], plan: [], takes: 0, choosing: false, omen: null, signs: [], goes: 0, links: 0, sum: 0,
      foe: { subject: 'nobody', boss: false, solo: false, name: '', hp: 1e6, hpMax: 1e6, bite: 1, os: 0, lead: 0, wit: 0, sees: 0, mind: 1, phase: 1, enraged: false }, charges: {}, disabled: [], ghosts: [], tw: {}, mem: {}, nextId: 20, seq: 9, over: null, finished: false, dealt: 0, excess: 0 };
    const mark = (id) => F.marks.find((m) => m.id === id && !m.gone), i9 = (q) => q.r * 3 + q.c, wet = (l) => l.forEach((c) => F.soak.push({ t, i: i9(c), n: c.n })), dark = () => { const o = F.lit[F.lit.length - 1]; if (o && !o.to) o.to = t; };
    [...page].forEach((ch, i) => { if (ch === '.') return; const c = D.cells[i]; c.m = ch; c.id = D.nextId++; c.at = i; F.marks.push({ id: c.id, who: ch, k: [[-1, null]], at: [[-1, -1, i]], born: -1 }); });
    const step = (fn) => {
      const S = R.step(run); fn(S); for (const e of S.close()) {
        if (e.t === 'turn') break; if (e.t === 'mark') { F.marks.push({ id: e.id, who: e.who, k: e.was ? [[-1, e.was], [t + 0.3, e.k]] : [[-1, e.k || null]], at: [[-1, -1, i9(e)]], born: t, hand: e.src === 'hand' }); t += e.src === 'hand' ? 0.32 : e.who === 'O' ? 0.3 : 0.17; }
        else if (e.t === 'rub' || (e.t === 'clear' && e.who === 'X')) { e.cells.concat(e.wiped || []).forEach((c) => { const m = mark(c.id); if (m) m.gone = [t, e.src]; }); if (e.soaks) { dark(); wet(e.soaks); } t += 0.24; } else if (e.t === 'soak') { wet(e.cells); t += 0.2; } else if (e.t === 'shatter') { const m = mark(e.id); if (m) m.gone = [t, 'rub']; t += 0.2; }
        else if (e.t === 'flip') { e.cells.forEach((c) => { const m = mark(c.id); if (m) { m.gone = [t, 'rub']; F.marks.push({ id: c.id, who: c.to || 'X', k: [[-1, null]], at: [[-1, -1, i9(c)]], born: t + 0.06 }); } }); t += 0.26; }
        else if (e.t === 'move') { e.moves.forEach((q) => { const m = mark(q.id); if (!m) return; const a = m.at[m.at.length - 1][2], o = q.to ? i9(q.to) : null; if (o === null) m.gone = [t, 'off', at]; else m.at.push([t, t + 0.2, o, a]); }); t += 0.28; }
        else if (e.t === 'kind') { const m = mark(e.id); if (m) m.k.push([t, e.k || null]); t += 0.06; } else if (e.t === 'spark') { F.words.push({ t, i: i9(e), s: String(e.text || '').replace('x', '\u00d7') }); t += 0.3; }
        else if (e.t === 'candy') { F.words.push({ t, i: at, sweet: true }); t += 0.4; } else if (e.t === 'heart') { F.words.push({ t, i: at, heart: true }); t += 0.4; }
        else if (e.t === 'lit') { dark(); if (e.lines.length) { F.lit.push({ t, lines: e.lines }); if (e.fresh && e.fresh.length) t += 0.2; } } else if (e.t === 'hold') { F.calls.push({ t, s: 'HOLD' }); t += 0.34; }
        else if (e.t === 'go') { F.calls.push({ t, s: 'GO!' }); t += 0.16; e.parts.forEach((q) => { if (q.r === undefined || !(q.ink || q.press || q.xpress)) return; F.words.push({ t, i: i9(q), s: q.ink ? String(q.ink) : (q.xpress ? '\u00d7' + q.xpress : '+' + q.press), up: !!q.ink, press: !q.ink }); t += q.ink ? 0.1 : 0.24; }); t += 0.12; F.total = { t, n: e.damage }; t += 0.5; }
      } D.plan = []; D.takes = 0;
    };
    const write = (k, i) => step((S) => { D.hand = [k]; D.left = 1; D.choosing = false; S.tap(D.cells[i], 0); });
    if (more.first) write(...more.first); write(kind, at); t += 0.08;
    for (const w of (then || '').split(' ').filter(Boolean)) {
      if (w.startsWith('hold')) { step((S) => { D.choosing = true; if (w[4]) { D.takes = 1; S.wish = () => D.cells[+w[4]]; } S.keep(); }); t += 0.06; } else step((S) => { S.refresh(); S.blow('go'); });
    }
    F.secs = t + 0.12; return F;
  }
  const shapes = {}, once = (k, make) => shapes[k] || (shapes[k] = make()), GRID = ['-17,-49,.8 -17,0,2.6 -17,49,.8', '17,-49,.8 17,0,2.6 17,49,.8', '-49,-17,.8 0,-17,2.6 49,-17,.8', '-49,17,.8 0,17,2.6 49,17,.8'], LEAF = '-50,-50! 0,-51 50,-50! 51,0 50,50! 4,51 -50,50! -51,-4';
  const halo = (g, s, x, y, z, c, rim = N.cream) => { for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) text(g, s, x + a, y + b, z, rim, 'center'); text(g, s, x, y, z, c, 'center'); };
  function screenOf(F) {
    /* t seconds into it, on a page `size` wide with its middle at 0,0 */
    return { secs: F.secs, draw(g, size, t) {
      const L = BT.Look, S = 33.4, X = (i) => (i % 3 - 1) * S, Y = (i) => (Math.floor(i / 3) - 1) * S, put = (x, y, k, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(k, k); f(); g.restore(); }, one = (m, x, y, k, a, kind, w = 1) => put(x, y, k, a, () => (m.who === 'O' ? L.O(g, S, { v: L.v(m.id), k: w }) : kind ? BT.Board.glyph(g, kind, 0, 0, S * 0.96, { v: L.v(m.id) }) : L.X(g, S, { v: L.v(m.id), k: w })));
      g.save(); g.scale(size / 100, size / 100); once('leaf', () => form(LEAF, { w: [0.8, 2.4], seed: 9100 })).draw(g, N.cream, N.ink); const wet = Array(9).fill(0); F.soak.forEach((q) => { if (q.t <= t) wet[q.i] = q.n; }); wet.forEach((n, i) => { if (n) put(X(i), Y(i), 1, 0, () => L.soak(g, S, n, { seed: i })); });
      once('grid', () => GRID.map((q, i) => brush(q, { seed: 9110 + i, step: 2 }))).forEach((l) => l.fill(g, N.ink)); const lit = F.lit.filter((l) => l.t <= t && !(l.to && l.to <= t)).pop(); if (lit) L.ready(g, lit.lines.map((l) => ({ dir: l.dir, cells: l.cells.map((c) => ({ r: c.r, c: c.c, soak: wet[c.r * 3 + c.c], seed: c.r * 3 + c.c })) })), { size: S, x0: -S, y0: -S, t: 0.4, k: calm() ? 1 : clamp((t - lit.t) / 0.14) });
      F.marks.forEach((m) => {
        if (m.born > t) return; const p = m.at.filter((q) => q[0] <= t).pop(), u = p[1] < 0 ? 1 : clamp((t - p[0]) / (p[1] - p[0])), e = outCubic(u), x = p[3] === undefined ? X(p[2]) : lerp(X(p[3]), X(p[2]), e), y = p[3] === undefined ? Y(p[2]) : lerp(Y(p[3]), Y(p[2]), e), kind = m.k.filter((q) => q[0] <= t).pop()[1];
        if (m.gone && m.gone[0] <= t) { const [t0, how, from] = m.gone, q = clamp((t - t0) / 0.2); if (q >= 1) return; const dx = how === 'off' ? X(p[2]) - X(from) : how === 'bomb' ? x : 0, dy = how === 'off' ? Y(p[2]) - Y(from) : how === 'bomb' ? y : 0; one(m, x + dx * q, y + dy * q, 1 - q, dx || dy ? 2 * q : 0, kind); return; }
        const w = calm() ? 1 : clamp((t - m.born) / (m.hand ? 0.2 : 0.14)); one(m, x, y, kind && w < 1 ? outBack(w) : 1, 0, kind, w);
      });
      const T = F.total, done = T && T.t <= t; F.words.forEach((w) => { const u = (t - w.t) / (w.up ? 0.6 : 0.8); if (u < 0 || u > 1 || (done && w.up)) return; const k = outBack(clamp(u * 6)); put(X(w.i), Y(w.i) - 5 - 9 * outCubic(clamp(u * 2)), k, 0, () => { if (w.sweet) sweet(g, 0, 0, 26); else if (w.heart) heart(g, 0, 0, 22); else halo(g, w.s, 0, 0, w.s.length > 4 ? 11 : 15, w.up ? N.blue : N.ink); }); });
      const c = F.calls.filter((q) => q.t <= t && t - q.t < 0.42).pop(); if (c) put(0, 46, outBack(clamp((t - c.t) / 0.1)), 0, () => { const go = c.s === 'GO!'; once('call' + go, () => form(go ? '-20,-9! 20,-9.6! 21,9! -21,9.4!' : '-25,-9! 24,-9.6! 25,9! -24,9.4!', { w: [0.8, 2.2], seed: 9130, step: 2 })).draw(g, go ? N.yellow : N.cream, N.ink); text(g, c.s, 0, 0.5, 13.5, N.ink, 'center'); });
      if (done) put(0, 31, outBack(clamp((t - T.t) / 0.12)), 0, () => { const s = String(T.n), zz = s.length > 2 ? 34 : 42; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [2.4, 3.4], [-2, -2], [2, -2], [-2, 2.4]]) text(g, s, a, b, zz, N.ink, 'center'); text(g, s, 0, 0, zz, N.cream, 'center'); });
      g.restore();
    } };
  }
  UI.tiny = (kind) => { if (!TRY[kind]) return null; if (!films.has(kind)) { let f = null; R.SUBJECTS.nobody = NOBODY; try { f = screenOf(rehearse(kind)); } catch (e) { console.error('a mark that does not know what it does: ' + kind, e); } delete R.SUBJECTS.nobody; films.set(kind, f); } return films.get(kind); };

  // ================================================================ the strip
  /* cut with the same knife as the panel in a fight (src/ui/hud.js): the yellow one leans forward, the paper one stands still. And the cards that lie in your hand */
  const cuts = new Map(); function slab(kind, w, h) {
    w = Math.round(w); h = Math.round(h); const key = kind + w + 'x' + h; let q = cuts.get(key); if (q) return q; const a = w / 2, b = h / 2;
    q = blot(kind === 'go' ? `${-a + 7},${-b + 2}! ${a - 1},${-b}! ${a - 5},${b - 1}! ${-a + 1},${b - 3}!` : `${-a},${-b + 2.4}! ${a - 2},${-b}! ${a},${b - 1.4}! ${-a + 2.6},${b}!`, { step: 6 }); if (cuts.size > 24) cuts.clear(); cuts.set(key, q); return q;
  }
  /* The same three as what they are made of: a strip ripped off a yellow pad, a scrap of a page, a length of tape. They are as large as the slab, torn at both ends, with their own thickness under them, and painted once */
  const CHIT = { go: { fill: '#ffc914', core: '#fff3b8', tip: '#b8890088', side: ['soft', 'nick', 'soft', 'nick'] }, hot: { fill: '#d3231b', core: '#ffb9a6', tip: '#7a120e88', side: ['soft', 'nick', 'soft', 'nick'] }, hold: { fill: '#f8efdc', core: '#fffdf6', side: ['nick', 'nick', 'nick', 'soft'] }, also: { fill: '#e9d9a8', core: '#f8efcf', side: ['soft', 'zig', 'soft', 'zig'] }, off: { fill: '#1e2729', core: '#2c383a', side: ['soft', 'nick', 'soft', 'nick'] } }, chits = new Map(); Ink.onWiped(() => { chits.clear(); cuts.clear(); });
  function chit(g, kind, w, h, edge) {
    w = Math.round(w); h = Math.round(h); const key = [kind, w, h, P.dpr()].join(); let s = chits.get(key); if (!s) { const c = CHIT[kind]; if (chits.size > 14) { chits.forEach((v) => v.free()); chits.clear(); }
      chits.set(key, s = P.strip(c.fill, w, h, { seed: 40 + kind.length * 2 + w, core: c.core, side: c.side, tip: c.tip, corners: kind === 'hold' || kind === 'also' ? [[0, 1], [w - 2, -1], [w, h - 1], [2, h]] : [[5, 1], [w - 1, -1], [w - 5, h], [0, h - 2]] })); }
    if (edge) { g.save(); g.translate(0, edge[1]); g.fillStyle = edge[0]; g.fill(s.path); g.restore(); } s.draw(g, 0, edge && edge[2] || 0, { shadow: false });
  }
  const CARDS = ['-50,-48! 49,-51! 51,49! -48,51!', '-51,-50! 50,-48! 48,51! -50,49!', '-49,-51! 51,-50! 50,50! -51,48!'];
  function cardOf(g, id, x, y, w, h, i, col, side, ink) { const f = once('card' + i % 3, () => blot(CARDS[i % 3], { rough: 0.8, step: 4, seed: 41000 + i % 3 })); g.save(); g.translate(x, y); g.scale(w / 101, h / 101); if (side) { g.save(); g.translate(1.5, 6); f.fill(g, side); g.restore(); } f.fill(g, col); g.restore(); BT.Board.glyph(g, id, x, y, Math.min(w, h) * 1.02, ink ? { col: ink } : undefined); }
  /* a slot nobody has put anything in: a dashed thread. A pocket: only its hem and its seam */
  const thread = () => once('sewn', () => Ink.merge(...Array.from({ length: 20 }, (_, i) => { const n = (i + 0.5) / 20 * TAU, c = Math.cos(n), s = Math.sin(n), k = 18 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2), x = c * k, y = s * k, up = Math.abs(c) > Math.abs(s); return brush(`${x - (up ? 0 : 2.5)},${y - (up ? 2.5 : 0)},1.2 ${x},${y},2.1 ${x + (up ? 0 : 2.5)},${y + (up ? 2.5 : 0)},1`, { rough: 0.3, seed: 41100 + i }); })));
  /* What you carry lies in your pencil case: red cloth, unzipped, with the teeth of the zip all the way round and the slider at its end. A rim of it is enough, for what is in there has to be seen: it lies on the dark inside and sticks out over the teeth. x, y, w, h: the outside of it */
  function satchel(g, x, y, w, h, k = 1) {
    const r = 11 * k, m = 5 * k, oval = (a, b, c, d, q) => [[a + q, b], [c - q, b - 0.6], [c - q * 0.3, b + q * 0.3], [c, b + q], [c, d - q], [c - q * 0.3, d - q * 0.3], [c - q, d], [a + q, d + 0.5], [a + q * 0.3, d - q * 0.3], [a, d - q], [a, b + q], [a + q * 0.3, b + q * 0.3]], path = (q) => { g.beginPath(); q.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); }, side = ['soft', 'fold', 'fold', 'soft', 'fold', 'fold', 'soft', 'fold', 'fold', 'soft', 'fold', 'fold'];
    const o = P.outline(oval(x, y, x + w, y + h, r), side, 40).q, i = P.outline(oval(x + m, y + m, x + w - m, y + h - m, r - m * 0.5), side, 43).q; path(o); g.fillStyle = N.red; g.fill(); g.save(); g.clip(); g.fillStyle = '#8a1410'; g.beginPath(); g.moveTo(x, y + h - 2 * k); g.lineTo(x + w, y + h - 2.6 * k); g.lineTo(x + w, y + h + 9); g.lineTo(x, y + h + 9); g.fill(); g.fillStyle = '#ff6a50'; g.fillRect(x + r, y + 0.4 * k, w - 2 * r, 1.1 * k); g.restore(); path(i); g.fillStyle = '#0c0f11'; g.fill();
    /* the teeth: one on this side of the tape, the next on the other */
    let L = 0; const step = 4.4 * k, q = rnd(40); g.fillStyle = '#f3e7cc'; for (let j = 0; j < i.length; j++) { const a = i[j], b = i[(j + 1) % i.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = step - (L % step); while (t < d) { g.save(); g.translate(lerp(a[0], b[0], t / d), lerp(a[1], b[1], t / d)); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.fillRect(-1.1 * k, -0.9 * k, 2.1 * k, (2.9 + q.range(-0.3, 0.4)) * k); g.restore(); t += step; } L += d; }
    g.save(); g.translate(x + w - m * 0.5, y + m + 10 * k); g.scale(k * 0.92, k * 0.92); g.rotate(-0.1); P.shape(g, '-3.4,-5! 3.4,-5! 4,3! -4,3!', '#f3e7cc', [1, 2]); P.shape(g, '-2.6,3! 2.8,3! 3.6,14 0,17 -3.4,14', N.yellow, [1, 2]); g.restore();
  }
  const pocket = () => once('pocket', () => ({ cloth: blot('-19,-9! 0,-7.4 19,-9.6! 18.6,9 13,19 0,23.6 -13,19 -18.6,9', { rough: 0.6, step: 3, seed: 41150 }), hem: brush('-20,-7.4,4 0,-5.6,6.4 20,-8,4', { rough: 0.5, seed: 41151 }), seam: Ink.merge(...['-15.4,-2 -15.4,3', '-15,7 -13.2,11.4', '-10.6,14.6 -6.8,17', '-2.6,18.6 2.4,18.6', '6.6,17.2 10.4,14.8', '13,11.6 14.8,7.2', '15.2,3 15.4,-2'].map((s, i) => { const [p, q] = s.split(' '); return brush(`${p},1 ${q},1.7`, { rough: 0.2, seed: 41152 + i }); })) }));

  /* It lies across (BT.Stage.ui): then the strip has another shape, and so has everything on this desk. With room it is the panel of the fight: along the lower edge, your heart, your candy and what you carry on the left, the buttons on the right.
     On a phone held sideways what you carry is a low strip along the lower edge, and the buttons stand in a column at the side, the yellow one in the corner under the thumb. All of it is mirrored for a left one.
     nook (o.nook, short only): beside a picture on the left. Then what you carry lies in two rows under that one, exactly where it is in the fight, and whatever is between the picture and the column is as high as the glass */
  const lies = () => (BT.Stage && BT.Stage.ui) || {}, across = () => !!lies().side, stripAt = (H, sb, nook) => { const v = lies(); return !v.side ? H - sb - (H >= 740 ? 134 : 118) : v.short ? H - sb - (nook ? 104 : 56) : H - v.strip; };
  /* the window in which they sit in the fight, for whoever has a picture to show */
  const windowOf = () => { const v = BT.Stage.view, k = v.z || 1; return { x: v.hero[0] / k, w: v.hero[2] / k, h: BT.Stage.ui.short ? stripAt(BT.Stage.ui.H, BT.Stage.ui.safe.bottom, true) : stripAt(BT.Stage.ui.H) }; };
  /* what the strip, the column and the window leave of the glass, without what the phone keeps for itself. Pure, for whoever has to know it before there is a table. v: BT.Stage.ui, across */
  const free = (v, nook) => { const { left, right, top, bottom } = v.safe, y = v.short ? v.H - bottom - (nook ? 104 : 56) : v.H - v.strip, side = v.short ? 6 + 140 + 8 : 0, w = nook ? windowOf().w : 0, x0 = v.flip ? left + side : w || left, x1 = v.flip ? v.W - (w || right) : v.W - right - side; return { x: x0, y: top, w: x1 - x0, h: (nook && v.short ? v.H - bottom : y - 5) - top }; };
  /* It lies on a table T. sb: what the phone keeps for itself at the lower edge
       B.sync(kind)     what lies in the row: 'case' (knickknacks and pockets, exactly where they are in a fight) or 'marks' (your pencil case)       B.at(i) -> {x, y, w, h}, x and y the middle
       B.yes(text, o)   the yellow one: {n: candy, plus, tap, on, id, label}. on: false, and it is a dark sign       B.no(text, o)   the other one, {n, plus, sub, tap, id, label}. Without a word they are gone
       B.also(text, o)  a third one between the two, on a strip of tape: TAPE TWO beside SWAP. Then all three are narrower and say it on two lines. Call it before the others       {hot: true} makes the yellow one red: that costs something
       B.wake(fn)       which places are awake: fn(slot)       B.sweets(n, from)  B.heal(n, from)   they come one after the other and are counted as they fall in
       B.y0             where the strip begins       B.free       across: {x, y, w, h}, what it leaves of the table       B.L.head     on a phone held sideways: the piece of the column above the buttons */
  function bar(T, run, sb = 0, o = {}) {
    const B = { kind: null, slots: [], hearts: run.hearts, candy: run.candy, hot: { hearts: 0, candy: 0 }, dy: 0 }; let L = null;
    B.measure = () => {
      if (across()) { beside(); return; } const tall = T.H >= 740, w = Math.min(T.W, 480), x0 = (T.W - w) / 2, m = tall ? 10 : 6, A = tall ? 68 : 60, C = tall ? 48 : 46, y0 = T.H - sb - (tall ? 134 : 118), y1 = y0 + (tall ? 8 : 6), hw = tall ? 58 : 50, gap = tall ? 8 : 6, full = clamp(w * 0.45, 160, 214), a = m + hw + gap, flip = !!(BT.Hud && BT.Hud.lefty), pad = w < 372 ? 36 : 46, side = w < 372 ? 2 : 4;
      const box = (x, y, bw, h) => ({ x: x0 + (flip ? w - x - bw : x), y, w: bw, h }); L = B.L = { tall, w, x0, y0, y1, y2: y1 + A + (tall ? 5 : 2), A, C, side, heart: box(m, y1 + (A - hw) / 2, hw, hw), no: box(a, y1, w - m - full - gap - a, A), yes: box(w - m - full, y1, full, A), row: { x: x0 + m + pad + side, w: w - m - pad - 3 * side } }; const c = x0 + m + pad / 2; L.sweet = { x: c, y: L.y2 + 13, z: 31 }; L.count = { x: c, y: L.y2 + 34, z: 19 }; B.y0 = y0;
    };
    /* The same across, in the units of the fight (src/ui/hud.js, beside). sl pk mk: where the knickknacks, the pockets and the marks lie, most: how wide one of them may get, end: they are pushed together at the right end of it, k: how large everything in there is */
    function beside() {
      const v = lies(), { short, flip } = v, W = T.W, end = T.H - sb, a = flip ? v.safe.right : v.safe.left, e = flip ? v.safe.left : v.safe.right, y0 = stripAt(T.H, sb, o.nook), box = (x, y, w, h, more) => Object.assign({ x: flip ? W - x - w : x, y, w, h }, more), at = (x) => (flip ? W - x : x), p = run.pocketMax || 2; L = B.L = { tall: !short, w: W, x0: 0, y0, across: true, short, flip, end }; B.y0 = y0; B.free = free(v, o.nook);
      if (short) {
        const R = W - e - 6, C1 = R - 140, h = 92, h1 = 60, x1 = o.nook ? windowOf().w - 10 : C1 - 12, y = end - 6 - h; L.yes = box(C1, y, 140, h); L.no = box(C1, y - 8 - h1, 140, h1); L.also = box(C1, y - 16 - 2 * h1, 140, h1); L.column = C1 - 8; L.head = box(C1, v.safe.top + 8, 140, y - 24 - 2 * h1 - v.safe.top - 8);
        if (o.nook) { const c = a + 90, hs = Math.min(50, end - y0 - 60); L.heart = box(a + 6, y0 + 1, 52, 52); L.sweet = { x: at(c), y: y0 + 15, z: 28 }; L.count = { x: at(c), y: y0 + 37, z: 19 }; L.pk = box(x1 - p * 34, y0 + 7, p * 34, 44, { most: 40, end: !flip, k: 1 }); L.sl = box(a + 6, y0 + 55, x1 - a - 6, hs, { most: 52, end: flip, k: 1 }); L.mk = L.sl; }
        else { const c = a + 95, x = c + 24; L.heart = box(a + 6, y0 + 2, 50, 50); L.sweet = { x: at(c), y: y0 + 16, z: 30 }; L.count = { x: at(c), y: y0 + 38, z: 19 }; L.pk = box(x1 - p * 44, y0 + 4, p * 44, 46, { most: 44, end: !flip, k: 1 }); L.sl = box(x, y0 + 4, x1 - p * 44 - 6 - x, 46, { most: 54, end: flip, k: 1 }); L.mk = box(x, y0 + 4, x1 - x, 46, { most: 54, end: flip, k: 1 }); }
      } else {
        const more = Math.max(0, end - y0 - 108), R = W - e - 14, big = clamp((W - a - e) / 1024, 1, 1.25), wy = 236 * big, wn = 184 * big, h = 80 + more * 0.45, y = y0 + 4 + (end - y0 - 4 - h) / 2, left = R - wy - 10 - wn, x1 = left - 18, hs = 54 + more * 0.6, k = hs / 46, dp = 46 * Math.min(k, 1.3), ys = end - hs - 9, c = a + 106, z = 31 + more * 0.12, yc = y0 + 4 + (ys - y0 - 4) / 2; L.r = h / 68; L.head = null;
        L.yes = box(R - wy, y, wy, h); L.no = box(left, y, wn, h); L.heart = box(a + 10, y0 + 11 + more * 0.3, 83, 83); L.sweet = { x: at(c + z / 2), y: yc, z }; L.count = { x: at(c + z + 6), y: yc + 1, z: 22 + more * 0.1, align: flip ? 'right' : 'left' };
        L.pk = box(x1 - p * dp, ys, p * dp, hs, { most: dp, end: !flip, k: Math.min(k, 1.3) }); L.sl = box(c - 4, ys, x1 - p * dp - 8 - c + 4, hs, { most: hs + 10, end: flip, k }); L.mk = box(c - 4, ys, x1 - c + 4, hs, { most: hs + 6, end: flip, k });
      }
    }
    const spread = (i) => { const k = B.pocket, own = B.kind !== 'case' ? L.mk : i >= k ? L.pk : L.sl, all = B.slots.length, n = own === L.pk ? all - k : Math.min(own === L.mk ? all : k, all), d = Math.min(own.most, own.w / Math.max(1, n)); return { x: (own.end ? own.x + own.w - d * n : own.x) + d * (i - (own === L.pk ? k : 0) + 0.5), y: own.y + own.h / 2 + B.dy, w: d, h: own.h, k: own.k }; };
    B.at = (i) => { if (L.across) return spread(i); const n = B.slots.length, k = B.pocket, d = Math.min(B.kind === 'case' ? 56 : 48, L.row.w / Math.max(1, n)); return { x: L.row.x + d * (i + 0.5) + (i >= k ? L.side : 0), y: L.y2 + L.C / 2 + B.dy, w: d, h: L.C, k: 1 }; };
    B.sync = (kind) => {
      if (kind) B.kind = kind; const fresh = (q) => Object.assign({ hop: 0, rot: 0, k: 1, dx: 0, awake: false, open: false, away: false, out: false, tag: null }, q);
      B.slots.forEach((q) => T.unbutton(q)); B.slots = (B.kind === 'marks' ? run.marks.map((id) => ({ ids: [id], of: 'mark' })) : R.spots(run).map((s) => ({ ids: (s && s.ids) || null, of: 'trinket', gum: s && s.gum, box: !!(s && s.box && !s.taped) })).concat(Array.from({ length: run.pocketMax || 2 }, (_, j) => ({ ids: run.pockets[j] ? [run.pockets[j]] : null, of: 'contraband', pocket: true })))).map((q, i) => fresh(Object.assign(q, { i }))); T.wake();
    };
    /* where the pockets begin: on somebody's first day not all of the slots are there */
    Object.defineProperty(B, 'pocket', { get: () => { const i = B.slots.findIndex((q) => q.pocket); return i < 0 ? 1e9 : i; } });
    B.wake = (fn) => { B.slots.forEach((q) => { q.awake = !!fn(q); }); T.wake(); };
    B.place = (i, id) => { const p = B.at(i), of = B.slots[i].of, k = p.k; return { x: p.x, y: p.y - (of === 'contraband' ? 7 * k : 0), size: (of === 'mark' ? Math.min(p.w / k - 5, 38) : of === 'contraband' ? 34 : Math.min(p.w / k, 44) * 0.96) * k }; };      // where it is going to lie, as pic() wants it
    /* the names of what lies there, for a thumb and for a screen reader */
    B.buttons = (tap, id = (q) => 'mine:' + q.ids[0]) => B.slots.forEach((q, i) => { if (!q.ids) { T.unbutton(q); return; } const p = B.at(i); q.x = p.x; q.y = p.y; q.z = 52; T.button(q, { id: id(q), label: q.ids.map((a) => thingOf(a, q.of).name).join(' and ') + (q.tag ? `, ${q.tag} candy` : ''), w: p.w, h: p.h, tap: () => tap(q, i) }); });
    const slot = (g, q, i) => { const p = B.at(i), k = p.k; if (k === 1) { slot1(g, q, i, p); return; } g.save(); g.translate(p.x, p.y); g.scale(k, k); slot1(g, q, i, { x: 0, y: 0, w: p.w / k, h: p.h / k }); g.restore(); };
    function slot1(g, q, i, p) {
      const x = p.x + q.dx, up = q.awake || q.out, y = p.y - q.hop; if (q.away) { if (!q.pocket && q.of !== 'mark') { g.save(); g.translate(p.x, p.y); thread().fill(g, q.open ? N.cream : N.asleep); g.restore(); } if (!q.pocket) return; }
      if (q.of === 'mark') { const plain = q.ids[0] === 'x', w = Math.min(p.w - 5, 38), h = Math.min(p.h - 6, 42); g.save(); g.translate(x, y); g.rotate(q.rot + (i % 2 ? 0.03 : -0.03)); g.scale(q.k, q.k); if (q.open) { g.save(); g.scale(w / 38, h / 38); thread().fill(g, N.cream); g.restore(); if (!q.ghost) g.globalAlpha = 0.35; } cardOf(g, q.ids[0], 0, 0, w, h, i, up ? N.cream : plain ? N.grey : '#d8cdb8', up ? '#b3a68f' : null, plain && !up ? N.ink : null); g.restore(); if (q.out) struck(g, x, y, w); return; }
      if (q.pocket) { const c = pocket(); g.save(); g.translate(x, p.y); const z = Math.min(1, (p.w + 1) / 46); g.scale(z, z); if (q.ids && !q.away) { g.save(); g.translate(0, -7 - q.hop); g.rotate(i % 2 ? 0.1 : -0.08); pic(g, q.ids[0], 'contraband', 0, 0, 34, { night: !up }); g.restore(); g.translate(0, 2); c.cloth.fill(g, up ? '#22307a' : '#1b2660'); c.hem.fill(g, up ? '#3a4cae' : '#2c3a86'); c.seam.fill(g, up ? N.cream : '#7f88b0'); } else { g.translate(0, 2); c.cloth.fill(g, q.open ? '#22307a' : '#151c47'); c.hem.fill(g, q.open ? '#3a4cae' : '#222c63'); c.seam.fill(g, q.open ? N.cream : '#5d6a9c'); if (q.open) { g.globalAlpha = 0.9; c.hem.fill(g, N.cream); } } g.restore(); if (q.out) struck(g, x, y, 36); if (q.tag) price(g, x, p.y + 18, q.tag); return; }
      g.save(); g.translate(x, y); if (!q.ids) { if (q.gum) { P.shape(g, '-15,3 -13,-7 -4,-12 7,-10 15,-3 14,7 5,9 7,17 1,19 0,9 -9,11', '#8c5a68', [0.4, 0.4]); } else thread().fill(g, q.open ? N.cream : N.asleep); g.restore(); return; }
      g.rotate(q.rot); g.scale(q.k, q.k); const z = Math.min(p.w, 44) * 0.96; if (q.box) BT.Icons.boxed(g, q.ids[0], 0, 0, z, { palette: up ? 'color' : SLEEP }); else pic(g, q.ids[0], 'trinket', 0, 0, z, { night: !up, pair: q.ids[1] }); g.restore();
      const gr = q.ids.length > 1 ? 0 : q.gr === undefined ? R.grade(run, q.ids[0]) : q.gr; if (q.out) struck(g, x, y, z); if (q.tag) price(g, x, p.y + 17, q.tag); else if (gr) halo(g, GRADES()[gr], x + z * 0.36, p.y + 15 - q.hop, 15, up ? N.cream : '#cfc4ae', N.ink);
    }
    const struck = (g, x, y, z) => brush(`${x - z * 0.55},${y + z * 0.45},3 ${x},${y - 2},8 ${x + z * 0.55},${y - z * 0.45},2`, { seed: 41300, rough: 0.8 }).fill(g, N.red), price = (g, x, y, n) => halo(g, '+' + n, x, y, 16, N.cream, N.ink);
    let kept = null, was = '', same = 0; const state = () => [T.W, T.H, B.y0, B.hearts, run.heartsMax, B.candy, B.hot.hearts, B.hot.candy, run.tv, B.kind].concat(B.slots.map((q) => [q.ids, q.gr, q.awake, q.open, q.out, q.away, q.tag, q.hop, q.rot, q.k, q.dx].join())).join('|');
    /* it is painted once, and kept for as long as nothing in it moves */
    B.draw = (g) => {
      if (L.across) ground(g); const s = state(), y = B.y0 - 34; if (s !== was) { was = s; same = 0; } if (++same < 3) { inked(g); return; } if (same === 3 || !kept) { const w = Math.round(T.W * T.D), h = Math.round((T.H - y) * T.D); if (!kept || kept.width !== w || kept.height !== h) { drop(kept); kept = canvas(w, h); } const c = kept.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(T.D, 0, 0, T.D, 0, -y * T.D); inked(c); }
      g.drawImage(kept, 0, y, T.W, T.H - y);
    };
    /* across: everything that is black below and beside the table. On a phone it is an L, or two pieces if there is a nook. It is only a shape, so it is not kept with the strip. airy (o.airy): the column begins above its topmost button, and whatever is behind it goes on to the edge of the glass */
    function ground(g) {
      const W = T.W, H = T.H + 4, y = L.y0, c = L.column, at = (P) => { g.fillStyle = N.ink; g.beginPath(); P.forEach(([x, z]) => g.lineTo(L.flip ? W - x : x, z)); g.fill(); };
      if (!L.short) { at([[-4, y - 3], [W * 0.34, y - 7], [W * 0.352, y - 2], [W * 0.75, y - 6], [W + 4, y - 2], [W + 4, H], [-4, H]]); return; }
      if (o.nook) { const w = windowOf().w; at([[-4, y - 5], [w * 0.5, y - 8], [w * 0.52, y - 4], [w, y - 7], [w, H], [-4, H]]); at([[c + 3, -4], [W + 4, -4], [W + 4, H], [c - 2, H]]); return; }
      const t = o.airy ? (B.X && !B.X.hide ? L.also : L.no).y - 9 : -4; at([[c + 4, o.airy ? t + 3 : -4], [W + 4, t], [W + 4, H], [-4, H], [-4, y - 4], [c * 0.4, y - 7], [c * 0.42, y - 3], [c - 1, y - 6]]);
    }
    function inked(g) {
      if (L.across) { own(g); sack(g); purse(g); B.slots.forEach((q, i) => slot(g, q, i)); return; } const top = once('band', () => blot('0,3! 128,0.4! 134,3.6! 296,0! 400,2.6! 400,14! 0,14!', { seed: 41003 })); g.save(); g.translate(0, B.y0 - 5); g.scale(T.W / 400, 1); top.fill(g, N.ink); g.restore(); g.fillStyle = N.ink; g.fillRect(0, B.y0 + 5, T.W, T.H); own(g); sack(g); purse(g); B.slots.forEach((q, i) => slot(g, q, i));
    }
    function own(g) {
      const h = L.heart, x = h.x + h.w / 2, y = h.y + h.h / 2, a = B.hot.hearts, n = String(B.hearts); heart(g, x, y, h.w * (1 + 0.2 * a), N.red); g.save(); g.translate(x, y); g.scale(h.w / 82, h.w / 82); halo2(g, n, n.length > 1 ? -4 : 0, -7, n.length > 2 ? 30 : 38); g.restore(); { const m = '/' + run.heartsMax, z = L.across ? Math.max(16, h.w * 0.27) : 16, w = wide(m, z), X = Math.min(h.x + h.w + 5, x + 4 + w) - w / 2, Y = y + h.w * 0.27; halo(g, m, X, Y, z, '#eadecb', N.ink); }
    }
    /* round everything that is not a pocket. It is as wide as what lies in it */
    function sack(g) { const n = Math.min(B.slots.length, B.pocket); if (!n) return; const a = B.at(0), b = B.at(n - 1), k = a.k, x0 = Math.min(a.x, b.x) - a.w / 2, x1 = Math.max(a.x, b.x) + a.w / 2, e = L.across ? 3 : Math.max(2, L.side), h = L.across ? a.h + 5 : L.C + (L.tall ? 7 : 4); satchel(g, x0 - e, a.y - h / 2 - (L.across ? 0 : 0.5), x1 - x0 + 2 * e, h, Math.min(1.25, k)); }
    function purse(g) {
      const c = L.sweet, n = L.count, k = B.hot.candy; sweet(g, c.x, c.y, c.z * (1 + 0.25 * k), 0.1 + 0.3 * k); text(g, String(B.candy), n.x, n.y, n.z * (1 + 0.15 * k), k > 0.02 ? N.cream : '#d9cfbb', n.align || 'center');
    }
    B.jobs = () => [own, sack, purse, ...B.slots.map((q, i) => (g) => slot(g, q, i))];      // what lies on it, one after the other: for whoever paints it before it is seen
    const halo2 = (g, s, x, y, z) => { for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [2, 4], [4, 3]]) text(g, s, x + a, y + b, z, N.ink, 'center'); text(g, s, x, y, z, N.cream, 'center'); };
    /* a word, and how much candy it is about */
    function label(g, q, w, z0, col) { const n = q.n ? (q.plus ? '+' : '') + q.n : '', z = Math.min(z0, z0 * (w - (n ? z0 * 0.95 : 0)) / Math.max(1, wide(q.text, z0) + (n ? wide(n, z0) + z0 * 0.25 : 0))), a = wide(q.text, z), b = n ? z * 0.25 + wide(n, z) : 0, all = a + b + (n ? z * 0.95 : 0); let x = -all / 2; text(g, q.text, x, 1, z, col); if (!n) return; x += a + z * 0.25; text(g, n, x, 1, z, col); sweet(g, x + wide(n, z) + z * 0.55, 1, z * 0.98, 0.15, col === N.asleep); }
    /* three beside each other: a third for everybody */
    const seatOf = (which) => { const { no, yes } = L; if (L.short) return L[which]; if (!B.X || B.X.hide) return which === 'also' ? no : L[which]; const a = Math.min(no.x, yes.x), w = (Math.max(no.x + no.w, yes.x + yes.w) - a - 14) / 3, i = { no: 0, also: 1, yes: 2 }[which]; return { x: a + (w + 7) * (no.x < yes.x ? i : 2 - i), y: no.y, w, h: no.h }; };
    function stack(g, q, w, h, col) { const cut = q.text.split(' '), a = q.n || cut.length < 2 ? q.text : cut[0], b = q.n ? (q.plus ? '+' : '') + q.n : cut.slice(1).join(' '), z1 = Math.min(23, 23 * w / wide(a, 23)), z2 = q.n ? 19 : Math.min(23, 23 * w / Math.max(1, wide(b, 23))); text(g, a, 0, b ? -h * 0.19 : 0, z1, col, 'center'); if (!b) return; text(g, b, q.n ? -12 : 0, h * 0.22, z2, col, 'center'); if (q.n) sweet(g, wide(b, z2) / 2 + 5, h * 0.22, 22, 0.1, col === N.asleep); }
    /* in the column on a phone: as large as they fit, on one line or on two of about the same length, and the price below */
    const lines = new Map(), cut2 = (s, w) => { const key = s + '|' + w; let l = lines.get(key); if (l) return l; const words = s.split(' '); let best = wide(s, 20); l = [s]; if (best * 1.3 > w) for (let j = 1; j < words.length; j++) { const c = [words.slice(0, j).join(' '), words.slice(j).join(' ')], m = Math.max(wide(c[0], 20), wide(c[1], 20)); if (m < best * 0.86) { best = m; l = c; } } lines.set(key, l); return l; };
    function pile(g, q, w, h, col, most) {
      const price = q.n ? (q.plus ? '+' : '') + q.n : '', l = price && h < 70 ? [q.text] : cut2(q.text, w), z = Math.min(most, 20 * w / Math.max(...l.map((s) => wide(s, 20))), h * 0.84 / (l.length + (price ? 0.9 : 0))), z2 = Math.min(z * 0.9, 23), all = l.length * z + (price ? z2 : 0); let y = (z - all) / 2;
      l.forEach((s) => { text(g, s, 0, y, z, col, 'center'); y += z; }); if (!price) return; y += (z2 - z) / 2 + 1; text(g, price, -z2 * 0.6, y, z2, col, 'center'); sweet(g, wide(price, z2) / 2 + z2 * 0.24, y, z2 * 1.2, 0.1, col === N.asleep);
    }
    const knob = (which) => T.add({ x: 0, y: 0, z: 50, hide: true, text: '', u: 1, push: 0, size: 1, draw(g, q) {
      const b = seatOf(which), three = !!B.X && !B.X.hide, r = L.r || 1, thirds = (q, w, col) => { g.save(); g.scale(r, r); stack(g, q, w / r, h / r, col); g.restore(); }, say = (g, q, w, z, col) => (L.short ? pile(g, q, b.w - 22, h, col, 32) : three ? thirds(q, b.w - 20, col) : label(g, q, w, z, col)), h = which === 'yes' ? b.h - 6 : b.h - 5; g.translate(b.x + b.w / 2, b.y + (which === 'yes' ? b.h - 4 - h / 2 : h / 2)); g.scale(q.size, q.size);
      if (which !== 'yes') { const two = q.sub || q.n; chit(g, which === 'also' ? 'also' : 'hold', b.w, h, [which === 'also' ? '#8f7f55' : '#8d8267', 4, 3 * q.push]); g.translate(0, 3 * q.push); if (L.short && !q.sub) { pile(g, q, b.w - 18, h, N.ink, 27); return; } if (three && !q.sub) { thirds(q, b.w - 14, N.ink); return; } const z = Math.min(26 * r, 26 * (b.w - 26) / wide(q.text, 26)); text(g, q.text, 0, two ? -h * 0.16 : 0, z, N.ink, 'center'); if (q.sub) text(g, q.sub, 0, h * 0.24, 17 * r, '#4c4438', 'center'); else if (q.n) { const s = '+' + q.n, w = wide(s, 19 * r); text(g, s, -12 * r, h * 0.24, 19 * r, '#4c4438', 'center'); sweet(g, w / 2 + 6 * r, h * 0.24, 23 * r, 0.1); } return; }
      g.rotate(-0.012); if (!q.on || q.u < 1) { chit(g, 'off', b.w, h); say(g, q, b.w - 34, h * 0.46, q.quiet ? N.quiet : N.asleep); } if (!q.on) return;
      g.save(); if (q.u < 1) { g.beginPath(); const X = lerp(-b.w / 2 - 20, b.w / 2 + 40, q.u); g.moveTo(-b.w, -h * 2); g.lineTo(X + 14, -h * 2); g.lineTo(X - 14, h * 2); g.lineTo(-b.w, h * 2); g.clip(); } chit(g, q.hot ? 'hot' : 'go', b.w, h, [q.hot ? '#7a120e' : N.side, 4.5, 4 * q.push]); g.translate(0, q.push * 4); say(g, q, b.w - 34, h * 0.46, q.hot ? N.cream : N.ink); g.restore();
    } });
    const Y = B.Y = knob('yes'), Z = B.Z = knob('no'), X3 = B.X = knob('also'), seat = (q, b, o) => { q.x = b.x + b.w / 2; q.y = b.y + b.h / 2; T.button(q, { id: o.id, label: o.label || [q.text, q.n ? (q.plus ? 'plus ' : '') + q.n + ' candy' : '', q.sub || ''].filter(Boolean).join(', ').toLowerCase(), w: b.w, h: b.h + 4, tap: () => { if (o.tap) o.tap(); }, press: () => { q.push = 1; T.wake(); }, release: () => { q.push = 0; T.wake(); } }); };
    B.yes = (s, o = {}) => { if (!s) { Y.hide = true; T.unbutton(Y); T.wake(); return; } const on = o.on !== false, was = Y.on && !Y.hide; Object.assign(Y, { text: s, n: o.n || 0, plus: !!o.plus, on, quiet: !!o.asleep, hot: !!o.hot, hide: false }); seat(Y, seatOf('yes'), Object.assign({ id: 'ok' }, o)); if (!on && !o.asleep) Y.btn.setAttribute('aria-disabled', 'true'); if (on && !was) { Y.u = 0; T.play(100, (p) => { Y.u = p; }); T.play(260, (p) => { Y.size = 1 + 0.07 * hump(p); }); } else { Y.u = 1; T.wake(); } };
    B.no = (s, o = {}) => { if (!s) { Z.hide = true; T.unbutton(Z); T.wake(); return; } Object.assign(Z, { text: s, n: o.n || 0, plus: true, sub: o.sub || null, hide: false }); seat(Z, seatOf('no'), Object.assign({ id: 'pass' }, o)); T.wake(); };
    B.also = (s, o = {}) => { if (!s) { if (X3.hide) return; X3.hide = true; T.unbutton(X3); T.wake(); return; } Object.assign(X3, { text: s, n: o.n || 0, plus: !!o.plus, hide: false }); seat(X3, seatOf('also'), Object.assign({ id: 'also' }, o)); T.wake(); };
    B.nudge = () => { sfx('tap'); T.play(300, (p) => { Y.size = 1 + 0.09 * Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p); }); };
    /* one of them jumps: something has fallen in, or it is the one that is meant */
    B.jump = (q, h = 12) => T.play(260, (p) => { q.hop = h * hump(p); q.k = 1 + 0.12 * Math.sin(p * Math.PI * 2) * (1 - p); }).then(() => { q.hop = q.lifted ? 8 : 0; q.k = 1; T.wake(); });
    const warm = (k) => T.play(200, (p) => { B.hot[k] = 1 - p; });
    B.sweets = (n, from) => { const many = Math.min(Math.abs(n), 12), to = { x: L.sweet.x, y: L.sweet.y }; return Promise.all(Array.from({ length: many }, (_, i) => { const worth = Math.floor(n * (i + 1) / many) - Math.floor(n * i / many), a = { x: from.x + (hash('s' + i, 9) - 4) * (many > 3 ? 11 : 4), y: from.y + (hash('y' + i, 7) - 3) * (many > 3 ? 9 : 3) }, q = T.add({ x: a.x, y: a.y, z: 80 + i * 0.01, rot: i, hide: true, draw(g, q) { sweet(g, q.x, q.y, 40, q.rot); } }); return T.wait(i * 32).then(() => { q.hide = false; return T.play(230, (p) => { q.x = lerp(a.x, to.x, p); q.y = lerp(a.y, to.y, p * p) - 34 * hump(p); q.rot = i + p * 5; }); }).then(() => { T.remove(q); B.candy += worth; warm('candy'); sfx('candy_one', { step: i }); }); })); };
    B.pay = (n, to) => { const many = Math.min(n, 9), at = { x: L.sweet.x, y: L.sweet.y }; return Promise.all(Array.from({ length: many }, (_, i) => { const worth = Math.floor(n * (i + 1) / many) - Math.floor(n * i / many), q = T.add({ x: at.x, y: at.y, z: 80, rot: i, hide: true, draw(g, q) { sweet(g, q.x, q.y, 34, q.rot); } }); return T.wait(i * 28).then(() => { q.hide = false; B.candy -= worth; warm('candy'); sfx('candy_one', { vol: 0.5, step: many - i, pitch: -5 }); return T.play(210, (p) => { q.x = lerp(at.x, to.x, p); q.y = lerp(at.y, to.y, p) - 30 * hump(p); q.rot = i + p * 5; }); }).then(() => T.remove(q)); })); };
    B.heal = (n, from) => { const steps = Math.min(n, 6), h = L.heart; sfx('heart_heal', { step: n }); return Promise.all(Array.from({ length: steps }, (_, i) => { const worth = Math.floor(n * (i + 1) / steps) - Math.floor(n * i / steps), q = T.add({ x: from.x, y: from.y, z: 80, hide: true, draw(g, q) { heart(g, q.x, q.y, 24); } }); return T.wait(i * 60).then(() => { q.hide = false; return T.play(260, (p) => { q.x = lerp(from.x + (i - 2) * 9, h.x + h.w / 2, p); q.y = lerp(from.y, h.y + h.h / 2, p * p) - 30 * hump(p); }); }).then(() => { T.remove(q); B.hearts += worth; warm('hearts'); }); })); };
    B.measure(); T.add({ x: 0, y: 0, z: 40, draw: B.draw, free: () => drop(kept) }); return B;
  }

  // ================================================================ a scrap of paper, and what stands on it
  /* everything the player reads about one thing. how: 'free' 'better' 'best' 'full', what R.room says about it */
  function about(run, id, of, grade) {
    const t = thingOf(id, of), how = of === 'tape' ? 'free' : R.room(run, id, of), kind = of === 'trophy' ? 'trinket' : of, g = kind === 'trinket' ? (grade === undefined ? R.grade(run, id) : grade) : 0, s = { id, of: kind, how, name: curly(t.name), from: null, to: null };
    if (kind === 'trinket' && how === 'better' && grade === undefined) raised(run, s, g); else { s.text = kind === 'trinket' ? textOf(run, id, kind, g) : textOf(run, id, kind); if (kind === 'trinket' && g) s.at = GRADES()[g]; } s.known = W().known ? W().known(s.text) : []; return s;
  }
  /* it gets a grade better than g: the sentence as it is now, corrected with a red pen. What goes is crossed out, and what is new stands beside it. s.plain: what it says when it is done */
  function raised(run, s, g) { s.from = GRADES()[g]; s.to = GRADES()[g + 1]; s.plain = textOf(run, s.id, 'trinket', g + 1); const d = W().diff ? W().diff(textOf(run, s.id, 'trinket', g), s.plain) : { text: s.plain }; Object.assign(s, { text: d.text, was: d.was, now: d.now, known: W().known ? W().known(d.text) : [] }); return s; }
  /* picture on the left, name and sentence on the right, and nothing else. o.flip: the other way round. o.loose: on a piece that is torn deep, so nothing that is written comes near its edges (near, margin), and the picture hangs out over its own.
     The words that matter are lettered in their own way (BT.Type.KEYS): what goes with what, everybody finds out for himself. In the corner only what grade it is going to be */
  function plan(s, w, o = {}) {
    if (o.tall) return standing(s, w, o); const ps = o.ps || 104, loose = !!o.loose, far = loose ? ps * (s.of === 'candy' ? 1.18 : 1.08) + 13 : 26 + ps, near = loose ? o.near || 19 : 15, x0 = o.flip ? near : far, tw = w - far - near, g0 = P.ruler(); let nz = o.nz || 24, names = [s.name]; const one = wide(s.name, nz); if (one > tw) { if (nz * tw / one >= (loose ? 22.5 : 19.5) || !/ /.test(s.name)) nz *= tw / one; else { const q = s.name.split(' '); let best = 1e9; for (let j = 1; j < q.length; j++) { const l = [q.slice(0, j).join(' '), q.slice(j).join(' ')], m = Math.max(wide(l[0], nz), wide(l[1], nz)); if (m < best) { best = m; names = l; } } nz = Math.min(nz, nz * tw / best) * 0.96; } }
    const f = P.flow(g0, s.text, 0, 0, tw, { size: o.size || 17, dry: true, known: s.known, was: s.was, now: s.now, lines: o.lines || (loose ? 6 : 5), min: loose ? 16 : 15 }); f.gap = f.size * 1.17; const sign = s.to || s.foot ? 21 : 0, air = rarity(s) ? 9 : 5, tall = names.length * nz * 1.02 + air + f.n * f.gap + sign; return { ps, x0, tw, nz, names, f, sign, air, tall, flip: !!o.flip, loose, edge: loose ? ps / 2 + 3 : 13 + ps / 2 - OVER, need: Math.max(tall + (loose ? o.margin || 36 : 20), ps * 0.86 + 14) };
  }
  /* The same on a paper that is higher than wide, for a glass that is wider than high (o.tall): the picture on top, name and sentence in the middle below it. Whatever is too long gets a second line, and the picture gives way (sizes in layOut) */
  function standing(s, w, o) {
    const ps = o.ps || 104, loose = !!o.loose, pad = loose ? (w < 300 ? 20 : 30) : w < 260 ? 13 : 20, tw = w - 2 * pad, g0 = P.ruler(); let nz = o.nz || 24, names = [s.name]; const one = wide(s.name, nz); if (one > tw) { if (nz * tw / one >= Math.max(19.5, nz * 0.8) || !/[ -]/.test(s.name)) nz *= tw / one; else { const q = (/ /.test(s.name) ? s.name : s.name.replace(/-/g, '- ')).split(' '), join = (a) => a.join(' ').replace(/- /g, '-'); let best = 1e9; for (let j = 1; j < q.length; j++) { const l = [join(q.slice(0, j)), join(q.slice(j))], m = Math.max(wide(l[0], nz), wide(l[1], nz)); if (m < best) { best = m; names = l; } } nz = Math.min(nz, nz * tw / best); } }
    const f = P.flow(g0, s.text, 0, 0, tw, { size: o.size || 17, dry: true, known: s.known, was: s.was, now: s.now, lines: o.lines || 9, min: 16 }); f.gap = f.size * 1.17; const sign = s.to || s.foot ? 22 : 0, air = rarity(s) ? 9 : 5, tall = names.length * nz * 1.02 + air + f.n * f.gap + sign; return { up: true, ps, x0: w / 2, tw, nz, names, f, sign, air, tall, loose, need: 9 + ps + 5 + tall + (loose ? 25 : 12) };
  }
  function sign(g, s, x, y) {      // written from the right edge
    if (s.foot) { text(g, s.foot, x, y - 5, 16, '#7d7568', 'right'); return; }
    if (s.to) { const c = N.blue; text(g, s.to, x, y - 6, 24, c, 'right'); x -= wide(s.to, 24) + 8; P.line(g, `${x - 16},${y - 5},2 ${x - 6},${y - 6},3.4 ${x},${y - 5.4},2`, N.ink); P.line(g, `${x - 6},${y - 11},1.6 ${x},${y - 5.4},3.6 ${x - 6},${y},1.6`, N.ink); x -= 22; text(g, s.from, x, y - 6, 19, '#7d7568', 'right'); return; }
  }
  /* a swipe of highlighter behind the name of a knickknack says how rare it is. Nothing else has one, and neither has a paper about a knickknack that is headed by something else */
  const rarity = (s) => { const t = s.of === 'trinket' || s.of === 'trophy' ? R.TRINKETS[s.id] : null; return t && s.name === curly(t.name) ? t.rarity : null; }, swipe = (g, str, x, y, z, rar) => { if (rar) BT.Skin.swipe(g, x, y - z * 0.3, wide(str, z), z * 1.12, rar, { seed: str }); }, marker = (g, s, x, y, z) => swipe(g, s.name, x, y, z, rarity(s));
  /* How a page comes apart when somebody in a hurry pulls a piece out of it: where its corners end up, as shares of its width and height, and which of its sides are torn. from: which piece of the page it was (P.KIND.corner), and so whether it has the red line, the punched hole or the holes of the spiral.
     No two beside each other are alike, and what is on them decides which of them it can be: nothing that is written may come near an edge (ripped) */
  const RIP = [
    { side: ['torn', 'torn', 'torn', 'torn', 'ring'], from: 5, q: [[0, 0.01], [0.9, 0], [1.008, 0.27], [0.965, 0.98], [0, 1]], fold: 1 },
    { side: ['torn', 'torn', 'torn', 'torn', 'cut'], from: 0, q: [[0.006, 0], [1.006, 0.05], [0.988, 0.66], [0.87, 1.01], [0.004, 0.95]], fold: 3 },
    { side: ['torn', 'torn', 'cut', 'torn', 'torn'], from: 4, q: [[-0.006, 0.2], [0.2, -0.02], [1.004, 0.04], [0.998, 1], [0, 0.965]], fold: 3 },
    { side: ['torn', 'torn', 'torn', 'torn'], from: 4, maths: true, q: [[0.012, -0.01], [0.985, 0.06], [1.008, 0.965], [-0.006, 1.01]], fold: 2 },
    { side: ['torn', 'torn', 'torn', 'torn', 'cut'], from: 3, q: [[0, 0.07], [0.62, -0.015], [1.004, 0.13], [0.972, 0.985], [0.004, 1]], fold: 4 },
    { side: ['torn', 'torn', 'torn', 'torn', 'ring'], from: 5, q: [[0.004, 0], [1, 0.045], [1.006, 0.7], [0.83, 1.015], [0, 0.955]], fold: 0 },
    { side: ['torn', 'cut', 'torn', 'torn', 'torn'], from: 2, q: [[-0.004, 0.09], [0.74, -0.015], [1, 0.2], [1.004, 0.99], [0.01, 1.01]], fold: 4 },
  ];
  /* boxes: what is written on it, [x, y, w, h]. The wildest piece that leaves all of that alone; if there is a lot on it, a calmer one of the same kind. A corner is folded over where nothing stands */
  const inside = (q, x, y) => { let on = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
  /* -> does this sheet (P.build) leave all of it alone: nothing beyond its edge, none of the white inside of a tear below it, no corner folded over it. more: px it keeps away above and below as well */
  const clear = (boxes, more = 0) => {
    const dots = boxes.flatMap(([x, y, a, b]) => { const l = []; for (let k = 0; k <= 12; k++) { const u = k / 12; l.push([x + a * u, y - 3 - more], [x + a * u, y + b + 3 + more], [x - 6 - more / 2, y + b * u], [x + a + 7 + more / 2, y + b * u]); } return l; });
    return (S) => { const flaps = S.flaps.map(({ p, A, B }) => [A, [A[0] + B[0] - p[0], A[1] + B[1] - p[1]], B]); return dots.every(([x, y]) => inside(S.q, x, y) && !flaps.some((f) => inside(f, x, y))) && S.bands.every((l) => l.inn.every(([x, y]) => !boxes.some((b) => x > b[0] - 5 && x < b[0] + b[2] + 5 && y > b[1] - more / 2 && y < b[1] + b[3] + 1 + more / 2))); };
  };
  function ripped(seed, w, h, i, boxes) {
    const n = hash('rip' + seed, RIP.length * 97), free1 = clear(boxes);
    for (const [k, tear] of [[1, 'torn'], [0.7, 'torn'], [0.4, 'torn'], [0.7, 'rip'], [0.3, 'rip'], [0.5, 'nick'], [0, 'nick']]) for (let t = 0; t < RIP.length; t++) for (const bent of (n + i) % 3 ? [false] : [true, false]) {
      const r = RIP[(n + i * 2 + t) % RIP.length], m = r.q.length, sq = (x, y) => [x < 0.5 ? 0 : 1, y < 0.5 ? 0 : 1], o = { seed, wild: 0, side: r.side.map((v) => (v === 'torn' ? tear : v)), from: r.from, corners: r.q.map(([x, y]) => { const [a, b] = sq(x, y); return m > 4 && x > 0.1 && x < 0.95 && (y < 0.1 || y > 0.9) ? [x * w, lerp(b, y, k) * h] : [lerp(a, x, k) * w, (y > 0.1 && y < 0.9 ? lerp(Math.round(y), y, k) : lerp(b, y, k)) * h]; }), curl: bent ? [r.fold, 15 + n % 8] : false };
      if (free1(P.build('corner', w, h, o))) return Object.assign(o, { maths: r.maths });
    }
    return { seed, wild: 1, side: ['nick', 'nick', 'nick', 'nick'], from: 4, curl: false };
  }
  /* THE THREE ON ONE DESK. Out of the same notebook, and no two of them alike from far away: one has been bitten deep in a big slanting wave, one has lost a corner, one is stepped and gets narrower. What is not torn is cut straight, or has the holes of the spiral.
     w, h: of the sheet. p: how deep it is bitten where the picture lies, and that is always deep: the picture hangs out over it. t: the same where the words stand, and that is as deep as they allow. Here the picture lies on the left or on top; for the other side everything is turned round. Along the sides it reaches from 0 to HALF, and that is moved to where it really ends (s) */
  const tear = (...l) => ({ of: 'torn', bend: l });
  /* the same for a side that slants from a px to b px: how far below the top of the sheet it is on its way */
  const down = (a, b, ...l) => tear([0, 0], ...l.map(([u, d]) => [u, d - lerp(a, b, u)]), [1, 0]);
  const WIDE_FORM = [
    (w, h, p, t) => ({ q: [[p * 0.2, p * 1.55], [w, t * 0.5], [w - t * 0.15, h - t * 0.1], [p * 0.15, h - p * 0.2]], side: [down(p * 1.55, t * 0.5, [0.07, 1.75 * p], [0.17, 0.45 * p], [0.3, 1.75 * p], [0.41, 0.3 * p], [0.55, 0.95 * t], [0.68, 0], [0.84, 1.1 * t]), 'cut', 'cut', tear([0, 0], [0.3, 0.6 * p], [0.55, -0.1 * p], [0.8, 0.5 * p], [1, 0])], fold: 2 }),
    (w, h, p, t) => ({ q: [[0, p * 0.5], [w - t * 0.1, 0], [w, h - t * 2.7], [w - t * 3, h], [0, h - p * 0.3]], side: [tear([0, 0], [0.14, 0.45 * p], [0.3, -0.35 * p], [0.5, 0.3 * t], [0.7, -0.15 * t], [0.86, 0.35 * t], [1, 0]), 'cut', tear([0, 0], [0.3, 0.34 * t], [0.58, -0.2 * t], [0.8, 0.2 * t], [1, 0]), 'cut', 'ring'], fold: undefined }),
    (w, h, p, t, s) => ({ q: [[0, p * 2.1], [w * s * 0.6, p * 1.75], [w * s * 0.69, p * 0.1], [w, t * 0.4], [w - t * 1.7, h - t * 0.1], [p * 0.1, h - p * 0.3]], side: [tear([0, 0], [0.45, -0.3 * p], [1, 0]), 'torn', 'cut', tear([0, 0], [0.26, 0.45 * t], [0.5, -0.3 * t], [0.76, 0.3 * t], [1, 0]), tear([0, 0], [0.16, 0.6 * t], [0.32, -0.1 * t], [0.46, 0.55 * t], [0.59, 0], [0.73, 0.95 * p], [0.85, 0.05 * p], [0.93, 0.4 * p], [1, 0]), 'cut'], fold: undefined }),
    /* the second one again for somebody with a lot of words: the corner is missing where the picture lies */
    (w, h, p, t, s) => ({ q: [[0, p * 2.5], [p * 3.1, 0], [w, t * 0.4], [w - t * 0.1, h], [w * s * 0.94, h - t * 0.1], [0, h - p * 0.6]], side: [tear([0, 0], [0.4, 0.3 * p], [0.7, -0.15 * p], [1, 0]), tear([0, 0], [0.18, 0.7 * p], [0.34, -0.2 * p], [0.55, 0.4 * t], [0.8, -0.1 * t], [1, 0]), 'cut', 'cut', tear([0, 0], [0.24, 0.8 * p], [0.5, 0.1 * p], [0.76, 0.5 * p], [1, 0]), 'ring'], fold: undefined }),
  ], TALL_FORM = [
    (w, h, p, t) => ({ q: [[0, p * 0.2], [w, p * 1.9], [w - t * 0.1, h], [t * 0.1, h - t * 0.5]], side: [tear([0, 0], [0.14, 0.95 * p], [0.3, -0.35 * p], [0.48, 0.55 * p], [0.66, -0.95 * p], [0.86, 0.35 * p], [1, 0]), 'cut', tear([0, 0], [0.25, 0.5 * t], [0.5, -0.1 * t], [0.75, 0.45 * t], [1, 0]), 'ring'], fold: 2 }),
    (w, h, p, t) => ({ q: [[0, p * 0.2], [w - p * 3.4, 0], [w, p * 3.1], [w - t * 0.2, h - t * 0.1], [t * 0.1, h - t * 0.7]], side: ['cut', tear([0, 0], [0.3, 0.34 * p], [0.6, -0.2 * p], [0.82, 0.2 * p], [1, 0]), tear([0, 0], [0.16, 0.6 * p], [0.4, -0.1 * t], [0.7, 0.4 * t], [1, 0]), tear([0, 0], [0.2, 0.6 * t], [0.45, -0.3 * t], [0.7, 0.55 * t], [1, 0]), 'cut'], fold: undefined }),
    (w, h, p, t, s) => ({ q: [[p * 1.7, 0], [w, p * 0.5], [w - t, h - t * 0.1], [0, h - t * 0.4], [p * 0.1, h * s * 0.94], [p * 1.5, h * s * 0.82]], side: [tear([0, 0], [0.2, 0.55 * p], [0.45, -0.3 * p], [0.7, 0.65 * p], [1, 0]), tear([0, 0], [0.24, 0.8 * p], [0.46, -0.1 * p], [0.75, 0.3 * t], [1, 0]), 'cut', 'cut', 'torn', tear([0, 0], [0.5, 0.4 * p], [1, 0])], fold: 3 }),
  ];
  const turned = (f, m) => { const n = f.q.length; return { q: f.q.map((_, j) => m(f.q[n - 1 - j])), side: f.side.map((_, j) => { const v = f.side[(2 * n - 2 - j) % n]; return v.bend ? { of: v.of, bend: v.bend.map(([u, d]) => [1 - u, d]).reverse() } : v; }), fold: f.fold === undefined ? undefined : n - 1 - f.fold }; };
  /* f: {k: which of them, v: 1 upside down, 2 from right to left, flip: the picture is on the right, line: there is room for the red line of the page on the left}. Beside the words a tear is as deep and as ragged as they allow: it starts deep and gives way until none of them is touched */
  const howTorn = new Map(), HALF = 0.43;
  function formed(seed, w, h, i, boxes, f, up) {
    const key = [seed, w, h, i, f.k, f.v, f.flip, f.line, up, boxes.flat().map(Math.round)].join(), known = howTorn.get(key); if (known) return known; if (howTorn.size > 60) howTorn.clear();
    const n = hash('form' + seed, 9973), p = up ? clamp(w * 0.058, 12, 22) : clamp(h * 0.096, 13, 22), free1 = clear(boxes, 3), all = up ? TALL_FORM : WIDE_FORM, a = up ? 1 : 0, from = Math.min(...boxes.map((b) => b[a])) - 16, to = Math.max(...boxes.map((b) => b[a] + b[a + 2])) + 16, s = up ? clamp(from / h, 0.2, 0.7) : clamp((f.flip ? w - to : from) / w, 0.2, 0.52);
    for (const k of [1.15, 0.9, 0.7, 0.5, 0.3, 0.12]) for (const v of up || f.sign || f.k !== 1 || k < 0.6 ? [f.v] : [f.v, f.v ^ 1]) {
      const t = p * k, soft = 0.1 + 0.75 * k; let r = all[!up && f.k === 1 && k < 0.6 ? 3 : f.k](w, h, p, t, s); r.side = r.side.map((z, j) => { const A = r.q[j][a], B = r.q[(j + 1) % r.q.length][a], L = B - A, to1 = (x) => (x < HALF ? x * s / HALF : s + (x - HALF) * (1 - s) / (1 - HALF)); return z.bend && Math.abs(L) > (up ? h : w) * 0.5 ? { of: z.of, bend: z.bend.map(([u, d]) => [L > 0 ? to1(u) : 1 - to1(1 - u), d]) } : z; }); if (up ? v & 2 : f.flip) r = turned(r, ([x, y]) => [w - x, y]); if (!up && v & 1) r = turned(r, ([x, y]) => [x, h - y]);
      const m = r.q.length, side = r.side.map((z, j) => { const A = r.q[j], B = r.q[(j + 1) % m]; return z.bend ? Object.assign({ fine: [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => { const at = lerp(A[a], B[a], u); return [u, (!up && f.flip ? at < to : at > from) ? Math.min(1, soft) : 1]; }) }, z) : z; }), left = r.side.find((z, j) => r.q[j][0] < w * 0.2 && r.q[(j + 1) % m][0] < w * 0.2 && Math.abs(r.q[j][1] - r.q[(j + 1) % m][1]) > h * 0.4);
      const o = { seed, wild: 0, side, corners: r.q, from: left === 'ring' ? 5 : left === 'cut' && (up || !f.flip || f.line) ? (!up && v & 1 ? 3 : 0) : 4, curl: false, deep: k }; if (!free1(P.build('corner', w, h, o))) continue;
      if (n % 3 && r.fold !== undefined) { o.curl = [r.fold, 16 + n % 8]; if (!free1(P.build('corner', w, h, o))) o.curl = false; } howTorn.set(key, o); return o;
    }
    return ripped(seed, w, h, i, boxes);
  }
  /* A blot of ink where the thing lies: somebody has put it down on wet ink, or the other way round. It is not quite black, so that what is drawn in black on it still has an edge. Splashes of it lie all round */
  const INKY = '#2f2823';
  function splash(g, x, y, r, seed, tall = 0.94, dir = Math.PI) { const q = rnd(seed), p = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, d = r * (i % 2 ? q.range(0.78, 0.94) : q.range(0.96, 1.16)); p.push(`${(x + Math.cos(a) * d * 1.05).toFixed(1)},${(y + Math.sin(a) * d * tall).toFixed(1)}`); } blot(p.join(' '), { seed, rough: 1.3, step: 3 }).fill(g, INKY); Ink.spatter(x, y, dir, 2.6, r * 1.34, 8, r * 0.07, seed).fill(g, INKY); }
  /* how large a picture is on its paper, and how far to the left: it hangs over the edge */
  const BIG = 1.1, OVER = 9;
  /* form: how it is torn (cast), and the words step back from the side where most of it is missing. s: about(...), m: plan(...), h: how high. -> how to make the sheet, and where the picture belongs, from the middle of it */
  function card(s, m, w, h, i = 0, form = null) {
    const spare = m.up ? Math.max(0, h - m.need) : 0, top = 9 + spare * 0.42, f0 = form && m.sign && !m.up ? Object.assign({}, form, { sign: true, k: form.k === 1 ? 3 : form.k, v: form.k === 2 ? 1 : 0 }) : form, dy = form && !m.up ? [1, 0.5, -1, 1][f0.k] * (f0.v & 1 ? -1 : 1) * clamp((h - m.tall) / 2 - 11, 0, m.sign ? 6 : 12) : 0, put1 = m.up ? { align: 'center' } : undefined, from = (q) => (m.up ? m.x0 - wide(q, m.nz) / 2 : m.x0), y0 = (m.up ? top + m.ps + 5 + spare * 0.16 : (h - m.tall) / 2 + dy) + m.nz * 0.78, ty = y0 + (m.names.length - 1) * m.nz * 1.02 + m.air + m.f.size * 1.02, fl = { size: m.f.size, gap: m.f.gap, lines: m.f.n, known: s.known, was: s.was, now: s.now, blue: N.blue, align: m.up ? 'center' : undefined }, said = P.flow(P.ruler(), s.text, m.x0, ty, m.tw + 1, Object.assign({ dry: true }, fl)), xr = m.flip ? m.x0 + m.tw : w - (m.loose ? (m.up ? 26 : 22) : 14), low = m.loose ? 17 - dy : 11, spots = said.known.map((q) => ({ word: q.id, x: q.x, y: q.y, w: q.w, h: q.h }));
    const left = (z) => (m.up ? m.x0 - z / 2 : m.x0), boxes = m.names.map((q, j) => [left(wide(q, m.nz)) - 2, y0 + j * m.nz * 1.02 - m.nz * 0.82, wide(q, m.nz) + 4, m.nz * 1.02]).concat([[left(said.w), ty - m.f.size * 0.8, said.w, m.f.n * m.f.gap]], m.sign ? [[xr - (s.foot ? wide(s.foot, 16) : 88), h - low - 20, s.foot ? wide(s.foot, 16) : 88, 22]] : []), end = Math.max(...boxes.map((q) => q[0] + q[2]));
    const cx = m.up ? w / 2 : m.flip ? w - m.edge : m.edge, cy = m.up ? top + m.ps / 2 - 5 : h / 2, rip = form ? formed(s.id + s.of, w, h, i, boxes, f0, m.up) : ripped(s.id + s.of, w, h, i, boxes), inky = s.of !== 'mark' && s.of !== 'coat' && s.id !== 'rest', sd = hash(s.id, 9999);
    return { key: [s.id, s.of, s.name, s.text, s.from, s.to, s.foot, i, form ? [f0.k, f0.v, f0.flip, f0.line].join() : ''].join('|'), kind: rip.maths ? 'squared' : 'corner', o: Object.assign({}, rip, { rim: form ? [4.6, 12, Math.PI / 2 + (sd % 2 ? 0.7 : -0.7)] : undefined, margin: 26, fill: '#f8efdc', back: '#f2e6cd', pale: '#d3daf0', square: 14, line: Math.round(ty + 4.5), gap: m.f.gap, paint: (g, S) => {
      if (inky && S) { g.save(); g.beginPath(); S.q.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.clip(); splash(g, cx, cy, Math.min(m.ps * (m.loose ? 0.57 : 0.53), h * 0.47, m.up ? (y0 - m.nz * 0.86 - cy) / 1.06 : m.flip ? (cx - end - 4) / 1.2 : (m.x0 - 4 - cx) / 1.2), 70 + sd % 97, m.up ? 0.9 : 0.94, m.up ? -Math.PI / 2 : m.flip ? 0 : Math.PI); g.restore(); }
      const rar = rarity(s); m.names.forEach((q, j) => swipe(g, q, from(q), y0 + j * m.nz * 1.02, m.nz, rar)); m.names.forEach((q, j) => P.print(g, q, m.x0, y0 + j * m.nz * 1.02, m.nz, N.ink, put1)); P.flow(g, s.text, m.x0, ty, m.tw + 1, Object.assign({}, fl, { color: N.ink, num: s.to && !s.was ? N.blue : undefined })); if (m.sign) sign(g, s, xr, h - low); } }),
      px: cx - w / 2, py: cy - h / 2, ps: m.ps, up: m.up, spots };
  }
  /* what sinks back into the shade of the desk: the whole paper in the one color of the boards, picture and all */
  const NIGHT = '#5a9698';
  /* it lies on the table. dark 0..1: night. rim 0..1: this is the one, with yellow paint all the way round its torn edge. q.show: seconds into what it does, or null */
  function scrap(D, s, c, sheet, x, y, o = {}) {
    const T = D.T, film = s.of === 'mark' ? UI.tiny(s.id) : null, secs = film ? film.secs : BT.Acts && BT.Acts.has(s.id) ? BT.Acts.secs(s.id) : 0;
    const q = T.add(Object.assign({ s, c, sheet, x, y, w: sheet && sheet.w, h: sheet && sheet.h, z: 10, rot: 0, k: 1, lift: 0, dark: 0, rim: 0, show: null, empty: false, draw(g, q) {
      const f = q.sheet && q.sheet.front; if (!f) return; if (q.fling) { P.act.flick(g, q.sheet, q.x, q.y, q.far || 0, { rot: q.rot, to: q.fling }); return; } if (q.ball !== undefined) { P.act.crumple(g, q.sheet, q.x, q.y, q.ball, { rot: q.rot }); return; } const how = { rot: q.rot, k: q.k, lift: q.lift }; if (q.dark <= 0 && q.lift < 0.01 && q.rim < 0.01 && q.flat && q.show === null) { P.drawLaid(g, q.flat, q.sheet, q.x, q.y, how); return; } if (q.lift >= 1 && q.rim >= 1 && q.dark <= 0 && !q.empty) { if (!q.up) q.up = P.lay(q.sheet, { lift: 1, rim: true }); P.drawLaid(g, q.up, q.sheet, q.x, q.y, how); top(g, q); return; } if (q.dark < 1) { if (q.rim > 0.01) { P.cast(g, q.sheet, q.x, q.y, Object.assign({ more: 9 * Math.min(1, q.rim) }, how)); P.drawRim(g, q.sheet, q.x, q.y, Object.assign({ out: q.rim }, how)); how.shadow = false; } q.sheet.draw(g, q.x, q.y, how); top(g, q); } if (q.dark <= 0) return; if (!q.night) q.night = nightOf(q);
      g.globalAlpha = q.dark; P.drawLaid(g, q.night, q.sheet, q.x, q.y, how); g.globalAlpha = 1;
    }, free() { bare(q); if (q.sheet) q.sheet.free(); } }, o)), bare = (q) => { drop(q.night, q.flat, q.up); q.night = q.flat = q.up = null; };
    /* the one you take up: its picture comes a little further off the paper than the paper off the desk. On a tall paper it goes up as it does that, because its name begins right below it */
    const higher = (q) => (c.up ? (c.ps * 0.033 + 6) * q.lift : 0);
    const top = (g, q) => { if (q.empty) return; const k = q.k * (1 + q.lift * 0.035); g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(k, k); g.translate(c.px, c.py - higher(q)); const z = 1 + 0.06 * q.lift; g.scale(z, z); if (q.lift > 0.02 && !film && s.of !== 'tape' && s.of !== 'hearts' && s.of !== 'hat' && !s.pair && q.show === null) { g.save(); g.translate(1 + 3 * q.lift, 1.5 + 5 * q.lift); pic(g, s.id, s.of, 0, 0, c.ps * BIG, { solid: N.ink }); g.restore(); } face(g, q); g.restore(); }, face = (g, q) => { if (film && q.show !== null) { g.rotate(-0.03); film.draw(g, c.ps * (c.up ? 0.93 : 1), q.show); } else pic(g, s.id, s.of, 0, 0, c.ps * (s.of === 'mark' ? 0.92 : BIG), { act: q.show !== null && secs ? q.show / secs : undefined, pair: s.pair }); };
    /* the two ways it lies there without moving, each of them one picture: in the light of the lamp, and out of it while another one has been taken up */
    const on = (q) => (q.empty ? null : (g) => { g.translate(c.px, c.py); const show = q.show; q.show = null; face(g, q); q.show = show; }), nightOf = (q) => P.lay(q.sheet, { over: on(q), tint: NIGHT }), flatOf = (q) => P.lay(q.sheet, { over: on(q) });
    q.bare = () => bare(q);
    /* beforehand, one of them at a time */
    q.dusk = () => { if (!q.sheet || !q.sheet.front || q.empty || q.ball !== undefined) return; if (!q.flat) q.flat = flatOf(q); else if (!q.night) q.night = nightOf(q); };
    /* from now on its picture belongs to the paper: whatever happens to one happens to the other */
    q.crush = () => { if (!q.empty) q.sheet.mark((g) => { g.translate(q.w / 2 + c.px, q.h / 2 + c.py); face(g, q); }); q.empty = true; bare(q); q.dark = 0; q.ball = 0; };
    /* it does what it does, once */
    q.play = () => { if (!secs) return Promise.resolve(); const me = q.tok = {}; sfx(film ? 'pencil_line' : 'card_hover', { secs: 0.2, vol: 0.6 });
      /* whoever wants nothing to move gets it as six still pictures, one after the other */
      if (calm() && film) return (async () => { for (let i = 0; i <= 6 && q.tok === me && !D.over; i++) { q.show = secs * [0.05, 0.3, 0.48, 0.62, 0.76, 0.9, 1][i]; T.wake(); await T.wait(i ? 330 : 250); } })();
      return T.play(secs * 1000, (p) => { if (q.tok === me) q.show = p * secs; }).then(() => { if (q.tok === me && !film) { q.show = null; T.wake(); } }); };
    q.still = () => { q.tok = null; q.show = null; drop(q.up); q.up = null; T.wake(); };
    q.spot = () => { const k = q.k * (1 + q.lift * 0.035); return { x: q.x + c.px * k, y: q.y + (c.py - higher(q)) * k, size: c.ps * BIG * k }; };
    /* what is written under the finger: a word that can be explained */
    q.under = (e) => { if (!e || !e.detail || !c.spots) return null; const [x, y] = T.spot(e), k = q.k * (1 + q.lift * 0.035), X = (x - q.x) / k + q.w / 2, Y = (y - q.y) / k + q.h / 2, far = (z) => Math.hypot(Math.max(z.x - X, 0, X - z.x - z.w), Math.max(z.y - Y, 0, Y - z.y - z.h) * 1.3), z = c.spots.reduce((a, b) => (!a || far(b) < far(a) ? b : a), null); return z && far(z) < 13 ? z : null; };
    return q;
  }
  /* something is in the air */
  function fly(D, s, a, b, ms = 260, o = {}) { const T = D.T, q = T.add({ x: a.x, y: a.y, z: 90, size: a.size, rot: 0, draw(g, q) { g.translate(q.x, q.y); g.rotate(q.rot); pic(g, s.id, s.of, 0, 0, q.size, { pair: s.pair }); } }), arc = o.arc === undefined ? 40 : o.arc; return T.play(ms, (p) => { const e = p * (0.35 + 0.65 * p); q.x = lerp(a.x, b.x, e); q.y = lerp(a.y, b.y, e) - arc * hump(p); q.size = lerp(a.size, b.size, smooth(0, 1, p)); q.rot = (o.spin || 0) * p; }).then(() => { T.remove(q); }); }

  // ================================================================ the desk
  /* The desk somebody has sat at before you: teal boards under a lamp, and what forty years of pupils have scratched into them with a compass. Another one every time, and the same one again when the phone is turned or the page is opened anew */
  const ready = new Map(), take1 = (k) => { const v = ready.get(k); ready.delete(k); return v; };
  const SCRATCHED = [['HELP'], ['HELP (OLDER)'], ['P. PAYNE 1974'], ['NORM WAS', 'HERE FIRST'], ['THIS DESK HAS WON', 'MORE THAN YOU'], ['X + O'], ['TURN AROUND'], ['I WAS GOOD', 'TODAY'], ['CLASS OF NEVER'], ['SIT UP'], ['ASK THE', 'SPIDER'], ['DO NOT CARVE'], ['O WAS HERE'], ['OUT OF ORDER'], ['IS IT JUNE YET']], SIGNS = ['\ue001', '\ue002', '\ue003', '\ue004', '\ue005', '\ue006', '\ue007', '\ue008', '*', '\u2665'];
  const deskOf = (run) => hash(['desk', run.seed, run.period, run.at].join(), 99991), woodKey = (run, w, h, d) => ['wood', w, h, d, deskOf(run)].join();
  /* Where there is room for it between what is going to lie there. room: [x, y, w, h] of bare wood each, and a fifth that is true where there is only room for a sign. A word or a sign goes wherever it finds a place, leaning as the hand that held the compass did, and nobody has scratched over anybody */
  function scratches(room, sd, big, block) {
    const q = rnd(sd * 7 + 3), words = SCRATCHED.slice(), signs = SIGNS.slice(), put = block ? [block] : [], out = [], take = (l) => l.splice(q() * l.length | 0, 1)[0];
    room.forEach(([x, y, w, h, small], n) => { let many = Math.max(1, Math.min(7, Math.round(w * h / (big * 210)))), word = n % 2 === 0; while (many-- > 0) { if (small) word = false;
      const l = word && words.length ? take(words) : [take(signs)], sign = l[0].length < 2, size = sign ? big * q.range(1.5, 2.5) * (l[0] === '\ue005' || l[0] === '\ue001' ? 1.25 : 1) : big * q.range(0.84, 1.06); word = !word; if (!signs.length) signs.push(...SIGNS);
      const k = Math.min(1, w * 0.92 / Math.max(...l.map((t) => P.carveWidth(t, size))), h * 0.92 / (size * 1.45 * l.length)), z = size * k, bw = Math.max(...l.map((t) => P.carveWidth(t, z))), bh = z * 1.45 * l.length; if (z < big * 0.62) continue;
      for (let t = 0; t < 14; t++) { const X = x + q() * Math.max(0, w - bw), Y = y + q() * Math.max(0, h - bh); if (put.some((b) => X < b[0] + b[2] + 12 && X + bw + 12 > b[0] && Y < b[1] + b[3] + 8 && Y + bh + 8 > b[1])) continue; put.push([X, Y, bw, bh]); const rot = q.range(-0.09, 0.09); l.forEach((t, i) => out.push([t, X + i * q.range(4, 12), Y + z * (1.1 + i * 1.45), z, rot, { seed: sd + out.length, w: sign ? 0.95 : 1.45 }])); break; }
    } }); return out;
  }
  /* across the heading has the top left corner. Nobody has scratched anything where the longest of them may come to stand */
  const LONGEST = 'Something for your pocket';
  /* Across: how much of the table is free (area), and how wide three papers beside each other get there, how high they are allowed to be, and which of them lies higher and which lower */
  const areaOf = (f, low, window) => { const pad = low ? 9 : 26, y = low ? f.y + 12 : window ? f.y + 22 : f.y + 94, end = f.y + f.h - (low ? 8 : 18); return { x: f.x + pad, y, w: f.w - 2 * pad, h: end - y }; }, STAIRS = [-0.5, 0.5, -0.2];
  const beside = (A, low, n) => { const rest = low ? 0.89 : 0.86, gap = low ? 6 : A.w > 1150 ? 30 : 20, W = Math.min(low ? 280 : clamp(A.h * 0.9, 360, 440), (A.w - gap * (n - 1)) / n / rest); return { rest, gap, W, most: Math.floor(A.h - (low ? 24 : 28)) }; };
  function backdrop(w, h, d, y0, run) {
    const cv = canvas(Math.round(w * d), Math.round(h * d)), g = cv.getContext('2d'), side = across(), v = lies(), sd = deskOf(run), low = side ? v.short : h < 740; g.setTransform(d, 0, 0, d, 0, 0); cv.jobs = []; let room, lamp, hole = null;
    /* bare wood is where no paper is going to lie: above and below three of them, or around them. A little of it reaches under their edges */
    if (side) { const f = free(v, false), m = f.x + f.w / 2, A = areaOf(f, low), L = beside(A, low, 3), pw = (L.W * 3) * L.rest + L.gap * 2, pw1 = L.W * L.rest + L.gap, ph = Math.min(L.most, L.W * 1.3) * L.rest, a = (f.w - pw) / 2; room = a > 70 ? [[f.x + 8, f.y + (low ? 10 : 96), a + 14, f.h - (low ? 20 : 120)], [f.x + f.w - a - 20, f.y + 14, a + 10, f.h - 40]] : []; STAIRS.forEach((u, i) => { const x = m - pw / 2 + i * pw1 + 6, y = A.y + A.h / 2 + u * Math.max(0, A.h - ph), up1 = y - ph / 2 - A.y, down1 = A.y + A.h - y - ph / 2; if (up1 > 26) room.push([x, A.y - 4, pw1 - 12, up1]); if (down1 > 26) room.push([x, y + ph / 2 + 4, pw1 - 12, down1]); }); if (!low) { const t = long(LONGEST, cutTo(LONGEST, f.w, 60, 38).z) + 34, r = f.w - t - 20; if (r > 130) room.push([v.flip ? f.x + 20 : f.x + t, f.y + 12, r, 66]); } lamp = [m + f.w * 0.03, f.y + f.h * 0.52, Math.max(f.w * 0.5, 330), f.h * 0.58]; }
    else { const st = safe()[0], top = st + (low ? 44 : 62), floor = y0 - (low ? 9 : 14), W = broadest(w), high = highest(W, 3, top, floor, st) * rested(3)[0], spare = Math.max(0, floor - top - 3 * high), end = floor - spare * 0.5, free1 = (w - W * 0.81) / 2 + 12; room = [[14, top - 4, w - 26, spare * 0.5 + 8], [12, end - 4, w - 24, spare * 0.5 + 10], [w - free1, top + high * 0.3, free1 - 5, high * 0.6, true], [5, top + high * 1.3, free1 - 5, high * 0.6, true], [w - free1, top + high * 2.3, free1 - 5, high * 0.6, true]]; lamp = [w * 0.54, st + (y0 - st) * 0.47, w * 0.66, y0 * 0.47]; if (!low && spare > 90) hole = [w - 32, st + 92, 15]; }
    P.planks(g, w, h, { seed: sd, lamp, carved: scratches(room, sd, side && !low ? 19 : 16.5, hole && [hole[0] - 24, hole[1] - 24, 60, 48]), hole, size: side && !low ? 1.15 : 1, jobs: cv.jobs }); return cv;      // in small steps: whoever has time does them
  }
  /* The same desk behind a page that is made of elements: painted once behind everything in el, and again when the phone is turned. seed: which desk. quiet: how much of its grain is missing, where small words lie straight on the wood
     night: the lamp is nearly out. That is the desk under everything one opens on top of the game: black boards that one only finds on a second look, so every word on it reads as if it were plain black (UI.dusk paints it, for whoever needs it inside a shape of its own) */
  const DUSK = { lit: '#1e1815', half: '#17120f', shine: '#2b2420', ink: '#0c0908', cut: '#3b312a', cutlit: '#5d4e43' };
  UI.dusk = (g, w, h, o = {}) => { const sd = hash('dusk' + (o.seed || ''), 99991), side = w > h; P.planks(g, w, h, { seed: sd, tones: DUSK, size: 1.2, quiet: o.quiet === undefined ? 0.42 : o.quiet, lamp: [w * (o.x || 0.5), h * (o.y || 0.3), Math.max(w * (side ? 0.42 : 0.6), 200), Math.max(h * (side ? 0.5 : 0.3), 90)], carved: scratches((o.room ? o.room(w, h) : []), sd, side && h > 600 ? 18 : 15) }); };
  UI.bench = (el, o = {}) => BT.Skin.attach(el, (g, w, h) => { if (o.night) { UI.dusk(g, w, h, o); return; } const sd = hash('bench' + (o.seed || ''), 99991), side = w > h; P.planks(g, w, h, { seed: sd, quiet: o.quiet === undefined ? 0.25 : o.quiet, rings: o.rings, lamp: o.lamp ? o.lamp(w, h) : [w * (o.x || 0.5), h * (o.y || 0.36), Math.max(w * (side ? 0.4 : 0.64), 250), h * (side ? 0.55 : 0.36)], carved: scratches((o.room ? o.room(w, h) : []), sd, side && h > 600 ? 18 : 15) }); }, { bleed: 0, seed: 'bench', turns: true });
  /* The same scratched letters as an element that reads as plain text, for the heading of such a page. size: how high they are. max: the widest they may get */
  UI.carved = (str, o = {}) => {
    const z = Math.min(o.size || 34, (o.size || 34) * (o.max || 340) / long(str, o.size || 34)), w = long(str, z), pad = 8, D = BT.Skin.dpr(), cv = canvas((w + pad * 2) * D, (z * 1.25 + pad * 2) * D), el = document.createElement(o.tag || 'span'), t = document.createElement('span');
    BT.Skin.stay(cv, (g) => { g.setTransform(D, 0, 0, D, pad * D, pad * D); etch(g, str, 0, z * 0.6, z, { align: 'left' }); }); Object.assign(cv.style, { width: w + pad * 2 + 'px', height: z * 1.25 + pad * 2 + 'px', margin: -pad + 'px' }); cv.setAttribute('aria-hidden', 'true'); t.className = 'vh'; t.textContent = str; el.className = 'word'; el.append(t, cv); return el;
  };
  /* where things lie. area: {x, y, w, h}, all of the table that is free, mid: its middle, low: there is little height. Upright it is as wide as the glass */
  function frame(D, T, B, st, o = {}) {
    if (!B.L.across) { D.low = T.H < 700; D.top = st + (D.low ? 44 : 62); D.floor = B.y0 - (D.low ? 9 : 14); D.area = { x: 0, y: D.top, w: T.W, h: D.floor - D.top }; D.mid = T.W / 2; return; }
    const f = B.free, A = D.area = areaOf(f, D.low = B.L.short, o.window); D.top = A.y; D.floor = A.y + A.h; D.mid = f.x + f.w / 2; if (o.window) D.win = Object.assign(windowOf(), { y: 0, h: B.y0 });
  }
  /* a heading in as many lines as it needs */
  function heading(s, w, h, most) { for (let z = most * 0.78; ; z -= 0.5) { const l = []; let cur = ''; for (const q of s.split(' ')) { const t = cur ? cur + ' ' + q : q; if (cur && long(t, z) > w) { l.push(cur); cur = q; } else cur = t; } l.push(cur); if (z <= 10 || (l.length * z * 1.42 <= h && Math.max(...l.map((q) => long(q, z))) <= w)) return { z, l }; } }
  /* The heading is scratched into the wood like everything else here, only this time somebody has gone over it with yellow paint: capitals out of straight cuts, and on a picture a black edge round them, broad enough that they can be read in front of a bald head. x, y: where its middle line begins, z: how high a capital is, upto 0..1: how much of it has been cut so far */
  const cutIn = (s) => String(s).replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-'), long = (s, z) => P.carveWidth(cutIn(s), z);
  function etch(g, s, x, y, z, { align, edge, upto } = {}) { const o = { align, w: 1.45, color: N.yellow, dark: null, seed: 7, upto }; s = cutIn(s); const ink = (dx, dy, w) => P.carve(g, s, x + z * dx, y + z / 2 + z * dy, z, Object.assign({}, o, { color: N.ink, w })); if (edge) { ink(0.02, 0.03, 5.4); ink(0.09, 0.14, 4.2); } else ink(0.05, 0.1, 2.3); P.carve(g, s, x, y + z / 2, z, o); }
  /* the same once it has been cut: a picture, because there are some ninety cuts in PACK ONE THING. It stays with the desk, and goes when the heading changes */
  function etched(D, g, s, x, y, z, align, edge) {
    const key = [s, z, edge].join(), d = D.T.D, w = long(s, z), h = z * 1.7; D.cuts = D.cuts || {}; let c = D.cuts[key]; if (!c) { c = D.cuts[key] = canvas((w + 20) * d, (h + 8) * d); const q = c.getContext('2d'); q.setTransform(d, 0, 0, d, 10 * d, (h / 2 + 4) * d); etch(q, s, 0, 0, z, { align: 'left', edge }); }
    const X = x - (align === 'right' ? w : align === 'center' ? w / 2 : 0) - 10; g.drawImage(c, Math.round(X * d) / d, Math.round((y - h / 2 - 4) * d) / d, c.width / d, c.height / d);
  }
  const uncut = (D) => { if (D.cuts) Object.values(D.cuts).forEach((c) => drop(c)); D.cuts = null; };
  /* as large as it fits, on one line or on two */
  function cutTo(s, w, h, most, two = true) { const one = Math.min(most, most * w / long(s, most), h); let best = { z: one, l: [s] }; const q = s.split(' '); if (two) for (let j = 1; j < q.length; j++) { const l = [q.slice(0, j).join(' '), q.slice(j).join(' ')], z = Math.min(most, most * w / Math.max(...l.map((t) => long(t, most))), h / 2.45); if (z > best.z * 1.12) best = { z, l }; } return best; }
  const headed = (D) => !!D.B.L.head;      // it stands in the column, so it has to be painted after that
  function titled(g, D, o) {
    const { T, B } = D, L = B.L, flip = L.flip, n = D.title.length, say = (q, x, y, z, al, from = 0) => (D.cut === undefined || D.cut >= 1 ? etched(D, g, q, x, y, z, al, !!o.alpha) : etch(g, q, x, y, z, { align: al, edge: !!o.alpha, upto: clamp((D.cut * n - from) / q.length) })), lines = (q, x, y, al) => { let k = 0; q.l.forEach((t, i) => { say(t, x, y + (i - (q.l.length - 1) / 2) * q.z * 1.42, q.z, al, k); k += t.length; }); };
    if (!L.across) { const h = D.low ? 38 : 56, q = cutTo(D.title, T.W - 34, h - 4, D.low ? 24 : 31); lines(q, 17, D.st + (D.low ? 22 : 36), 'left'); return; }
    if (L.head) { const b = L.head, q = heading(D.title, b.w - 8, b.h, 27); q.l.forEach((t, i) => say(t, b.x + b.w / 2, b.y + q.z * (0.7 + i * 1.42), q.z, 'center')); return; }
    if (D.win) { const e = lies().safe, x = flip ? T.W - e.right - 16 : e.left + 16, most = D.low ? 22 : 34, q = cutTo(D.title, D.win.w - 40, 99, most, false); lines(q, x, D.st + most * 1.1, flip ? 'right' : 'left'); return; }
    lines(cutTo(D.title, D.area.w, 60, 38), flip ? D.area.x + D.area.w : D.area.x, D.st + 48, flip ? 'right' : 'left');
  }
  function open(p, run, on, o = {}) {
    planned = null; const D = { run, on: on || (() => {}), over: false, title: '', scraps: [], note: null, own: 'mine:', night: 0, mem: o.mem || {}, turned: !!o.turned }, [st, sb] = safe(); let wd = null; D.st = st; D.sb = sb;
    const T = D.T = P.table(p, { alpha: !!o.alpha, back: (g) => { if (o.alpha) g.clearRect(0, 0, T.W, T.H); else if (wd) { g.drawImage(wd, 0, 0, T.W, T.H); if (D.night > 0) { g.globalAlpha = 0.5 * D.night; g.fillStyle = '#031a20'; g.fillRect(0, 0, T.W, D.B ? D.B.y0 + 4 : T.H); g.globalAlpha = 1; } } if (o.back) o.back(g, D); if (D.title && D.B && !headed(D)) titled(g, D, o); },
      size: (t) => { if (D.T && o.again) { o.again(); return; } D.T = t; if (!o.alpha) wd = take1(woodKey(run, t.W, t.H, t.D)) || backdrop(t.W, t.H, t.D, stripAt(t.H, sb), run); if (wd && wd.jobs.length) { const go = () => { if (!wd || t.dead) return; if (wd.jobs.length) { Ink.toil(wd.jobs, 14); t.wake(); t.wait(1).then(go); } }; go(); } }, free: () => { drop(wd); unready(); uncut(D); } });
    const B = D.B = bar(T, run, sb, { nook: !!o.window, airy: !!o.airy }); frame(D, T, B, st, o); if (B.L.across && headed(D)) T.add({ x: 0, y: 0, z: 41, draw(g) { if (D.title) titled(g, D, o); } });
    /* the phone was turned: everything lies there again at once, where it belongs now, and without a sound */
    D.rush = () => { if (!D.turned) return; back1 = D; T.rate = 1e4; (async () => { for (let i = 0; i < 8; i++) await T.wait(1); if (T.rate > 9e3) T.rate = 1; if (back1 === D) back1 = null; })(); }; D.rush();
    p.onpointerdown = (e) => { if (D.note && !(e.target.closest && e.target.closest('button'))) D.hush(); };      // a touch on the bare table
    D.say = (s) => { const t = curly(s); if (t !== D.title && t && !D.turned && !o.alpha) { D.cut = 0; T.play(Math.min(380, 26 * t.length), (p) => { D.cut = p; }); } if (t !== D.title) uncut(D); D.title = t; T.wake(); UI.live(D.title); };
    /* one slip for everything that explains itself: what a word means, what something of yours does. It comes out of the strip and goes with the next touch */
    D.tell = (q) => {      // names: what it is about, one or two that are taped together. Two long ones stand below each other
      const old = D.note, at = B.L.across ? (o.room && o.room()) || { x: D.area.x, y: 0, w: D.area.w, h: (D.win && D.low ? T.H - sb : B.y0) } : null, w = at ? Math.min(at.w, 520) : T.W - 14, mid = at ? at.x + at.w / 2 : T.W / 2, base = at ? at.y + at.h : B.y0, px = q.of ? 62 : 0, x0 = 18 + px + (px ? 8 : 0), N2 = q.names || [], low = N2.length > 1 && wide(q.name, 21) > w - x0 - 16 ? 24 : 0, known = W().known ? W().known(q.text) : [], f = P.flow(P.ruler(), curly(q.text), 0, 0, w - x0 - 16, { size: 17, gap: 19.5, dry: true, known, lines: 4 }), h = Math.round(Math.max(px ? 78 : 0, 36 + low + f.n * 19.5 + 13)); const same = old && old.of === (q.key || q.name); D.hush(!!old && !same); if (same) return;
      const sheet = P.make('corner', w, h, { seed: 'tell', from: 1, side: ['torn', 'torn', 'cut', 'torn'], holes: false, curl: false, line: 42 + low, gap: 19.5, now: true, paint: (g) => { let nx = x0, ny = 27; const put1 = (s, rar) => { swipe(g, s, nx, ny, 21, rar); P.print(g, s, nx, ny, 21, N.ink); nx += wide(s, 21); }; if (N2.length) N2.forEach((v, i) => { if (i) { put1(' and '); if (low) { nx = x0; ny += low; } } put1(v.name, rarity(v)); }); else put1(curly(q.name)); if (q.at) P.print(g, q.at, w - 18, 29, 23, N.blue, { align: 'right' }); P.flow(g, curly(q.text), x0, 50.5 + low, w - x0 - 16, { size: f.size, gap: 19.5, known, lines: 4 }); } });
      const n = D.note = T.add({ of: q.key || q.name, x: mid, y: old ? base - h / 2 + 9 : base + h, z: 39, rot: -0.006, draw(g, n) { sheet.draw(g, n.x, n.y, { rot: n.rot, shadow: true }); if (q.of) { g.translate(n.x, n.y); g.rotate(n.rot); pic(g, q.id, q.of, 18 + px / 2 - w / 2, 0, px, { pair: q.pair }); } }, free: () => sheet.free() }); T.move(n, { y: base - h / 2 - 1 }, 130, outBack); n.gone = base + 80; sfx('paper_slide', { pitch: 3 }); UI.live(`${q.name}. ${q.text}`); T.button(n, { id: 'words', label: q.text, w, h, tap: () => D.hush() });
    };
    /* What the one you have taken up is for, in a second sentence (R.WORDS.plain): it stands on a strip of yellow paper that somebody holds over the heading, as long as you have hold of it. y1: as far down as it may reach. Where there is no room for it there is none */
    let held = null; D.hold = (s, y1) => {
      const old = held; held = null; if (old) { T.move(old, { y: -old.h }, 110, inCubic).then(() => { T.remove(old); old.free(); }); } const L = B.L; if (!s || L.short) return; s = curly(s);
      /* across it lies beside the heading */ const head = L.across && D.title ? cutTo(D.title, D.area.w, 60, 38) : null, from = head ? Math.max(...head.l.map((t) => long(t, head.z))) + 34 : 0, w = L.across ? Math.min(740, D.area.w - from, wide(s, 22) * 1.06 + 60) : Math.min(430, T.W - 14); if (w < 260) return; const known = W().known ? W().known(s) : [], f = P.flow(P.ruler(), s, 0, 0, w - 40, { size: L.across ? 22 : D.low ? 18 : 19, dry: true, known, lines: 2, min: 16 }), gap = f.size * 1.17, air = L.across || !D.low ? 23 : 20, h = Math.round(f.n * gap + air), y = (L.across ? 12 : 5) + st + h / 2; if (y + h / 2 > y1) return;
      const sheet = P.make('sticky', w, h, { seed: s, side: ['cut', 'nick', 'torn', 'nick'], core: '#fff3b8', curl: false, now: true, paint: (g) => { P.flow(g, s, 20, air / 2 - 0.5 + f.size * 0.9, w - 39, { size: f.size, gap, known, lines: 2, min: 16 }); } });
      const flat = P.lay(sheet, { lift: 0.25 }); held = T.add({ x: L.across ? (L.flip ? Math.min(D.mid, D.area.x + D.area.w - from - w / 2) : Math.max(D.mid, D.area.x + from + w / 2)) : T.W / 2, y: -h, h, z: 28, rot: 0.007, draw(g, n) { P.drawLaid(g, flat, sheet, n.x, n.y, { rot: n.rot, lift: 0.25 }); }, free: () => { drop(flat); sheet.free(); } }); T.move(held, { y, rot: -0.007 }, D.turned ? 1 : 240, outBack);
    };
    D.hush = (now) => { const n = D.note; if (!n) return; D.note = null; T.unbutton(n); if (now === true) { T.remove(n); n.free(); return; } T.move(n, { y: n.gone }, 100, inCubic).then(() => { T.remove(n); n.free(); }); };
    D.explain = (z) => { const G = (W().glossary || {})[z.word]; if (!G) return; sfx('card_hover'); buzz(5); if (UI.meta) { const tips = UI.meta.get().tips || []; if (!tips.includes('words')) UI.meta.set({ tips: tips.concat('words') }); } D.tell({ name: G.name, text: G.say || G.text }); };
    /* Kept under the finger, a paper says what its words mean: all of them at once, each lettered as it stands there. It stays when the finger goes, until the next touch.
       Upright it lies where the paper it is about can still be read: on the strip, or it comes out from behind it, above. Across it hangs from the top: over the pictures, not over the sentences */
    D.words = (q) => {
      const G = W().glossary || {}, all = [...new Set((q.s.known || []).map((z) => z.id))].filter((id) => G[id]), loud = all.filter((id) => !G[id].quiet), ids = loud.length ? loud : all, of = 'words ' + q.s.id; if (!ids.length) return false; if (D.note && D.note.of === of) return true; D.hush(true);
      const fit = (w, room) => { let r; for (const z of [16.5, 15.5, 14.5, 13.5]) { r = null; for (let n = 1; n <= Math.min(3, ids.length) && (n < 2 || w / n > 190); n++) { const c = (w - 36 - (n - 1) * 24) / n, L = ids.map((id) => ({ id, n: P.flow(P.ruler(), curly(G[id].say), 0, 0, c, { size: z, gap: z * 1.15, min: z, dry: true, known: [], lines: 9 }).n })); let y = 11; L.forEach((l, i) => { l.x = 18 + (i % n) * (c + 24); l.y = y; if (i % n === n - 1 || i === L.length - 1) y += z * 1.62 + Math.max(...L.slice(i - i % n, i + 1).map((k) => k.n)) * z * 1.15 + 7; }); if (!r || y + 5 < r.h - 12) r = { w, h: Math.round(y + 5), c, z, L }; } if (r.h <= room) return r; } return r; };      // in as many columns as make it low
      const side = B.L.across, at = side ? (o.room && o.room()) || { x: D.area.x, y: 0, w: D.area.w } : null, k = (q.k || 1) * (1 + (q.lift || 0) * 0.035), top = q.y - q.h / 2 * k, low = q.y + q.h / 2 * k; let up = false, m, x = T.W / 2, y0, y1;
      if (side) { m = fit(Math.min(at.w, ids.length > 2 ? 760 : 560), T.H - sb - at.y - 8); x = at.x + at.w / 2; y1 = at.y + m.h / 2 - (at.y > 0 ? 0 : 4); y0 = -m.h / 2 - 20; }
      else { m = fit(T.W - 14, B.y0 - st - 8); if (m.h > B.y0 - low + 14) { const n = fit(q.w - 10, top - st + 6); if (n.h <= top - st + 6) { up = true; m = n; x = q.x; } } y1 = up ? top + 4 - m.h / 2 : B.y0 - m.h / 2 - 1; y0 = up ? top + 10 + m.h / 2 : B.y0 + m.h; }
      const { w, h, z } = m, paint = (g) => m.L.forEach((l) => {
        const e = G[l.id], s = curly(e.name), y = l.y + z * 1.12, key = e.key && BT.Type.KEYS[e.key], big = z * 1.24 * (key ? key.z : 1); if (key) { g.font = `${big}px ${key.font}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; BT.Type.under(g, e.key, l.x + 2, y, g.measureText(s).width, big); g.font = `${big}px ${key.font}`; g.fillStyle = key.c; g.fillText(s, l.x + 2, y); } else P.print(g, s, l.x + 2, y, big, N.ink);
        P.flow(g, curly(e.say), l.x, y + z * 1.3, m.c + 1, { size: z, gap: z * 1.15, min: z, known: [], lines: 9 });
      }), sheet = P.make('corner', w, h, { seed: 'words', from: 1, side: side ? ['cut', 'torn', 'torn', 'torn'] : ['torn', 'torn', 'cut', 'torn'], holes: false, curl: false, now: true, paint }), was = q.z; if (up) q.z = 39.5;
      const n = D.note = T.add({ of, x, y: y0, z: 39, rot: side ? 0.004 : -0.006, gone: y0, draw(g, n) { sheet.draw(g, n.x, n.y, { rot: n.rot, shadow: true }); }, free: () => { if (q.z === 39.5) q.z = was; sheet.free(); } }), tell = ids.map((id) => `${G[id].name}: ${G[id].say}`).join(' ');
      T.move(n, { y: y1 }, 130, outBack).then(() => { if (D.note === n) T.button(n, { id: 'words', label: tell, w, h, tap: () => D.hush() }); }); sfx('paper_slide', { pitch: 3 }); buzz(5); UI.live(tell); return true;
    };
    /* small jobs, for whenever nothing moves: a picture that has been inked before anybody asks for it is there at once */
    D.soon = (jobs) => { const go = () => { if (D.over || !jobs.length) return; if (!T.moving || !T.busy()) Ink.toil(jobs, 9); setTimeout(go, 24); }; setTimeout(go, 60); };      // (moving is what the last picture said, and after the last one nobody asks again)
    D.ink = (id, of, size) => [() => { const q = pid(id, of), E = extent(q); return BT.Icons.order(q, Math.min(size / E.w, size / E.h) * T.D, { palette: 'color' }); }];
    D.shake = (s) => D.B.slots.filter((z) => z.ids && z.of === s.of && z.awake).forEach((v, i) => T.wait(i * 25).then(() => B.jump(v, 8)));
    /* something of yours is touched, and nothing else is going on */
    D.mine = (q) => { const s = q.ids.map((id) => about(run, id, q.of, q.of === 'trinket' ? R.grade(run, id) : undefined)); B.jump(q, 7); const n = q.of === 'mark' ? run.marks.filter((k) => k === q.ids[0]).length : 1; D.tell({ key: q.of + q.i, id: s[0].id, of: q.of, pair: q.ids[1], at: s.length < 2 && s[0].at, names: s, name: s.map((a) => a.name).join(' and '), text: s.map((a) => a.text).join(' ') + (n > 1 && q.ids[0] !== 'x' ? ' ' + word('ntimes', { n }) : '') }); };
    /* a tap on nothing hurries whatever is still moving */
    p.addEventListener('pointerdown', (e) => { if (D.over || (e.target.closest('button') && !T.moving)) return; const me = D.haste = {}; T.rate = 3; T.wait(1500).then(() => { if (D.haste === me) T.rate = 1; }); });
    D.done = () => { D.over = true; T.free(); }; return D;
  }
  /* UI.ask hangs the panel in the page only after it has been filled, and a desk needs to know how big it is. A phone that is turned gives another one: `run` knows how far we were, and D.mem what had been touched.
     It is there in the same frame (D.turned: nothing rises or sounds a second time). A window that is pulled at gets a new one as soon as it holds still. Whoever was waiting for something that flew over the old one waits for ever: so what comes after an await that is not T's asks D.over first */
  const screen = (o, make) => ask(Object.assign({ full: true, cls: 'desk', turn: () => {} }, o), (p, done, layer) => {
    const mem = {}, way = () => { const v = lies(); return [v.side, v.short, v.flip].join(); }; let D = null, t = 0, over = false, lay = way(), wide1 = across(), asked = false;
    const back = (k) => { const b = !over && document.activeElement === document.body && p.querySelector(`[data-id="${k}"]`); if (b) b.focus({ preventScroll: true }); };      // the buttons are new ones, and whoever plays with the keys was on one of them
    const anew = () => { asked = false; clearTimeout(t); if (over || !p.isConnected) return; const k = p.contains(document.activeElement) && document.activeElement.dataset.id; if (D) D.done(); const w = wide1; lay = way(); wide1 = across(); go(w || wide1); if (k) { back(k); setTimeout(back, 300, k); } }, again = () => { if (over) return; if (way() !== lay) { if (!asked) { asked = true; Promise.resolve().then(anew); } return; } clearTimeout(t); t = setTimeout(anew, 160); };
    const off = BT.Stage.onTurn((v, was, lost) => { if (over || !p.isConnected) { if (over) off(); return; } if (lost || way() !== lay) again(); }), go = (turned) => { make(p, (v) => { over = true; off(); const d = D; layer.after = () => d.done(); done(v); }, (run, on, more) => (D = open(p, run, on, Object.assign({ again, mem, turned }, more)))); }; Promise.resolve().then(() => { lay = way(); wide1 = across(); go(false); });
  });

  /* moves a scrap, and forgets the way it was on before */
  const glide = (T, q, to, ms, ease = outCubic) => { const me = q.way = {}, a = {}; for (const k in to) a[k] = q[k]; return T.play(ms, (p) => { if (q.way !== me) return; const e = ease(p); for (const k in to) q[k] = k === 'dark' ? clamp(lerp(a[k], to[k], Math.min(1, p * 1.4))) : lerp(a[k], to[k], e); }); };
  /* THREE PAPERS. Each of them has its own width, its own height, its own place and its own slant, and the thing on it is on the other side than on the one before. They are painted as large as the one in your hand is going to be:
     there it is nearly as wide as the glass (full). Untouched they are a fifth smaller (rest), and while one of them is up the others step back (back). All three stay readable, whatever happens.
     cast: which of the three forms lies where, and what is mirrored. Never the same as at the stop before: it moves on by one with every pick */
  const ORDER = [[0, 1, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1], [1, 0, 2], [2, 1, 0]], BROAD = [1, 0.93, 0.965], HIGH = [1, 0.94, 0.97], HOLD = 79;
  function cast(run, n) {
    const picks = (run.desk || []).filter((q) => q.kind === 'pick').length, sd = hash(['cast', run.seed].join(), 99991), at = sd + (run.period || 1) * 5 + (run.trail || []).length * 2 + (picks > 1 ? 0 : 1), o = ORDER[at % 6], q = rnd(sd * 31 + at);
    return Array.from({ length: n }, (_, i) => ({ k: o[i % 3], v: q() * 4 | 0, flip: i % 2 === 1, line: false, w: BROAD[(o[(i + 1) % 3] + at) % 3], h: HIGH[(o[i % 3] + at) % 3], lean: (i % 2 ? 1 : -1) * (at % 2 ? 1 : -1) * q.range(0.015, 0.036), dx: (i % 2 ? 1 : -1) * q.range(0.55, 1) }));
  }
  /* upright: how high they may be for a desk from top to floor. st: the edge of the glass, or the notch */
  const rested = (n) => (n > 3 ? [0.9, 0.79] : [0.84, 0.76]), highest = (W, n, top, floor, st) => { const [rest, back] = rested(n); return Math.floor(Math.min((floor - top + 5 * (n - 1)) / (n * rest), (floor + 6 - Math.max(top - 4, st + HOLD) - 40 - 3 * (n - 2)) / (1.06 + (n - 1) * back), W * 0.6)); }, broadest = (w) => Math.min(w - 24, 452);
  const SIZES = [[176, 23, 33], [166, 22.5, 32], [156, 21.5, 31], [150, 20.5, 29], [140, 20, 28], [130, 19.5, 27], [122, 19, 26], [112, 18.6, 25.5], [102, 18.4, 24.5], [94, 18.2, 23.5], [86, 18.2, 22.5], [78, 18, 22], [70, 17.4, 21], [62, 16.7, 20.5], [54, 16, 20]];
  function layOut(D, run, lot, list) {
    const n = list.length, F = cast(run, n); if (across()) return sideBySide(D, list, F); const W = broadest(D.T.W), [rest0, back] = rested(n), w = F.map((f) => Math.round(W * f.w)), most = highest(W, n, D.top, D.floor, D.st), room = D.floor - D.top; let m, o, plans;
    for (const [ps, size, nz] of SIZES) { o = { ps: Math.min(ps, most * 0.86), size, nz, loose: true, margin: D.low ? 35 : 46 }; plans = (s, i) => plan(s, w[i], Object.assign({ flip: F[i].flip, near: F[i].flip && !D.low && W > 370 ? 36 : 19 }, o)); m = list.map(plans); if (Math.max(...m.map((q) => q.need)) <= most) break; }
    F.forEach((f, i) => { f.line = f.flip && m[i].x0 > 30; }); const h = m.map((q, i) => Math.min(most, Math.round(Math.max(q.need, most * F[i].h)))), sum = h.reduce((a, b) => a + b, 0), rest = clamp((room + 4 * (n - 1)) / sum, rest0, rest0 + 0.035), all = sum * rest, gap = clamp((room - all) / (n + 0.4), -5, 0); let y = D.top + (room - all - gap * (n - 1)) * 0.5;
    return { w, h, m, o, F, plan: plans, rest, back, full: (i) => Math.min(1.06, W / w[i]) / 1.035, xs: null, x: F.map((f, i) => D.T.W / 2 + f.dx * Math.min(24, (D.T.W - w[i] * rest) * 0.3)), ys: h.map((v) => { const at = y + v * rest / 2; y += v * rest + gap; return at; }), tap: gap / rest };
  }
  /* Across they lie beside each other and stand upright, the picture on top. There is only one: then it is as wide as a letter, and the picture is on its left */
  const TALL = { desk: [[262, 26, 38], [246, 25, 37], [228, 24.5, 35], [210, 24, 34], [190, 23.5, 33], [170, 23, 32], [150, 22, 31], [130, 21, 29], [110, 20, 28], [90, 19.5, 26], [72, 19, 25]], low: [[150, 20.5, 26.5], [140, 20, 26], [130, 19.5, 25.5], [120, 19, 25], [110, 19, 24.5], [100, 18.5, 24], [90, 18.5, 24], [80, 18, 23.5], [70, 18, 23], [60, 17.5, 22.5], [50, 17.5, 22], [42, 17, 22], [34, 17, 22]] }, WIDE = { desk: [[214, 25, 40], [180, 23, 36], [150, 21, 32], [120, 19, 28]], low: [[156, 20, 30], [136, 19, 28], [116, 18, 26], [96, 17, 24], [80, 16, 22]] };
  function sideBySide(D, list, F = cast(D.run || {}, list.length)) {
    const n = list.length, A = D.area, up = n > 1, L = beside(A, D.low, n), rest = up ? L.rest : D.low ? 0.955 : 0.94, gap = L.gap, W = up ? L.W : Math.min(D.low ? 470 : 640, A.w), w = F.map((f) => Math.round(W * (up ? f.w : 1))), most = up ? L.most : A.h; let m, o, plans;
    for (const [ps, size, nz] of (up ? TALL : WIDE)[D.low ? 'low' : 'desk']) { o = { ps: up ? Math.min(ps, W * 0.93 - 30) : ps, size, nz, tall: up, loose: true, margin: 44, lines: up ? 9 : 5 }; plans = (s, i) => plan(s, w[i], o); m = list.map(plans); if (Math.max(...m.map((q) => q.need)) <= most) break; }
    const h = m.map((q, i) => Math.round(Math.min(most, Math.max(q.need, up ? Math.min(most, W * 1.3) * F[i].h : D.low ? 176 : 262)))), all = w.reduce((a, b) => a + b, 0) * rest + gap * (n - 1); let x = D.mid - all / 2; const y = A.y + A.h * 0.5;
    return { w, h, m, o, F, plan: plans, rest, back: up ? 0.78 : rest, full: () => 1, xs: w.map((v) => { const at = x + v * rest / 2; x += v * rest + gap; return at; }), ys: h.map((v, i) => clamp(y + (up ? STAIRS[i % 3] * Math.max(0, A.h - v * rest) : -A.h * 0.05), A.y + v * rest / 2 - 4, A.y + A.h - v * rest / 2 + 4)), tap: 0 };
  }
  const sheetKey = (c, w, h) => ['sheet', c.key, w, h, P.dpr()].join(), paperOf = (c, w, h) => take1(sheetKey(c, w, h)) || P.make(c.kind, w, h, c.o), titles = (lot) => { const d = W().desk || {}, k = lot.why === 'timmy' ? 'timmy' : lot.why === 'kit' ? 'kit' : lot.ids.length < 2 ? 'one' : lot.of; return (d[k] || ['Pick one'])[0]; };

  /* The strip answers: the place something is going to opens, and what it goes with wakes up. If there is no room, everything in there has a price, and one of them goes: choose(i). out: the one that has been chosen.
     Only what came in the shoebox has none, and stays asleep: it is never for sale
     mine(q): somebody touches one of his own */
  function aim(D, s, out, choose, mine) {
    const { B, run } = D, S = B.slots, same = (z) => z.ids && z.of === s.of && (s.of !== 'trinket' || R.canSell(run, z.ids[0])), marks = s.of === 'mark'; S.forEach((z) => { Object.assign(z, { open: false, out: false, tag: null, awake: false, hop: 0, lifted: false }); });
    if (s.how === 'full') { S.forEach((z, i) => { if (!same(z)) return; z.awake = true; if (s.of === 'trinket') z.tag = R.priceOf(run, z.ids[0]) || null; if (out === i) { z.out = z.lifted = true; z.hop = 8; } }); B.buttons((v, i) => (same(v) && out !== i ? choose(i) : mine(v, i)), (v) => (same(v) ? 'out:' : D.own) + v.ids[0]); D.T.wake(); return out === null ? null : S[out]; }
    B.buttons(mine, (v) => D.own + v.ids[0]); S.forEach((z) => { if (z.ids && z.ids.some((id) => id === s.id && s.of === 'trinket')) z.awake = true; }); D.T.wake(); if (s.how === 'best' || s.of === 'tape') return null;
    const i = s.how === 'better' ? S.findIndex((z) => z.ids && z.ids.includes(s.id)) : marks ? S.findIndex((z) => z.ids[0] === 'x') : S.findIndex((z) => z.of === s.of && !z.ids && !z.gum); if (i >= 0) { S[i].open = s.how !== 'better'; if (marks || s.how === 'better') B.jump(S[i], 9); } return null;
  }
  /* something with weight comes up: fast at first, a little too far, and then it settles */
  const heave = (t) => { const c = 2.2, u = clamp(t) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  /* one of these. Touched, it is lit and shows what it does, the others go to night, and below one sees where it is going to be. The yellow button takes it */
  async function pick(D, lot) {
    const { T, B, run } = D, M = D.mem, was = M.lot === lot ? { cur: M.cur, out: M.out } : {}, of = lot.of, L = lot.ids.map((id) => about(run, id, of)), G = layOut(D, run, lot, L), marks = of === 'mark', xOf = (i) => (G.xs || G.x)[i]; Object.assign(M, { lot, cur: null, out: null }); const rest = G.rest, BACK = G.back, tilt = (i) => (G.xs ? 0.8 : 1) * G.F[i].lean; let cur = null, out = null, busy = false, born = -1e9, finish; const end = new Promise((ok) => { finish = ok; });
    B.sync(marks ? 'marks' : 'case'); D.say(titles(lot)); const plainTap = () => B.buttons((q) => { if (!busy) D.mine(q); });
    const scraps = D.scraps = L.map((s, i) => { const c = card(s, G.m[i], G.w[i], G.h[i], i, G.F[i]); return scrap(D, s, c, null, xOf(i), T.H + G.h[i], { w: G.w[i], h: G.h[i], k: rest, rot: tilt(i), home: { x: xOf(i), y: G.ys[i], rot: tilt(i) }, i }); });
    /* nothing chosen yet: whoever presses the dark button is shown what to touch */
    B.yes(word('yes'), { on: false, tap: () => { if (cur || busy) return; sfx('tap'); scraps.forEach((q, i) => T.wait(i * 40).then(() => { if (cur) return; T.play(220, (p) => { if (!cur) q.k = rest + 0.03 * hump(p); }); })); } }); B.no(word('no'), { n: lot.pass || 1, id: 'pass', tap: leave }); B.also(null); plainTap();
    const landed = scraps.map((q, i) => T.wait(1 + i * 45).then(() => { q.sheet = paperOf(q.c, q.w, q.h); return glide(T, q, { y: q.home.y }, 190, outBack); }).then(() => { sfx('paper_land', { pitch: 2 - i }); if (!busy) T.button(q, { id: q.s.id, label: `${q.s.name}. ${q.s.plain || q.s.text}`, first: i === 0, pressed: false, w: q.w * 1.04, h: q.h + G.tap, tap: (e) => lift(q, e), long: () => !busy && D.words(q), press: () => { if (cur !== q) { q.k = (cur ? BACK : rest) * 0.98; T.wake(); } }, release: () => { if (cur !== q) { q.k = cur ? BACK : rest; T.wake(); } } }); }));
    /* the phone was turned: the one that was chosen is chosen again, and so is the one that has to go for it */
    const chosen = was.cur !== undefined && was.cur !== null; if (chosen) Promise.all(landed).then(() => { if (cur || busy) return; lift(scraps[was.cur]); if (was.out !== null && L[was.cur].how === 'full') { out = M.out = was.out; offer(); } });
    if (marks) D.soon(L.map((s) => () => { UI.tiny(s.id); })); Promise.all(landed).then(() => D.soon([0, 1].flatMap(() => scraps.map((q) => () => { if (!busy) q.dusk(); })).concat(scraps.map((q) => () => { if (!busy && q.sheet && q.sheet.front) P.rim(q.sheet); }), () => { T.wake(); })));      // when they lie there, and not before: what there is to paint is the sheets they are on
    if (scraps.length < 2 && !chosen) T.wait(lot.why === 'timmy' ? 500 : 330).then(() => { if (cur || busy) return; born = performance.now(); lift(scraps[0]); });      // there is only the one: it is chosen already. But a thumb that is still tapping has to see it first

    /* Lifted it is as large as it was painted. Beside each other: its lower edge stays above the strip and its upper one on the glass, clear of the yellow strip if it can, and it may reach over the next one, which makes way */
    const held = (v) => { const low = D.floor + (D.low ? 8 : 18) - 12, high = D.top - (D.low ? 8 : 10), one = G.xs.length < 2, k = Math.min(one ? 1.04 : 1 / 1.035, (low - high) / (v.h + 26) / 1.035, one ? (v.w + 24) / (v.w + 18) / 1.035 : 9), wd = (v.w / 2 + 12) * k * 1.035 + 4, hg = (v.h / 2 + 10) * k * 1.035, f = B.free; return { k, x: clamp(v.home.x, f.x + wd, Math.max(f.x + wd, f.x + f.w - wd - 5)), y: clamp(v.home.y, Math.max(high + hg, Math.min(high + hg + (D.low ? 0 : 26), low - hg - 2)), Math.max(high + hg, low - hg - 2)) }; };
    /* where the others go: as far as the words on the next one have to (on the right there is the shadow as well), and then that one pushes the one behind it. At the edge of the desk they stop */
    function aside(i, x) {
      const X = G.xs.slice(), f = B.free, half = (j) => G.w[j] * BACK / 2, big = G.w[i] / 2 + 15; X[i] = x;
      for (const d of [-1, 1]) { let edge = x + d * big, over = 0; for (let j = i + d, first = true; j >= 0 && j < X.length; j += d, first = false) { const near = edge + d * (half(j) + (first ? (d > 0 ? -3 : -10) : 5)); X[j] = d > 0 ? Math.max(X[j] + 4, near) : Math.min(X[j] - 4, near); edge = X[j] + d * half(j); over = d > 0 ? edge - (f.x + f.w - 4) : f.x + 4 - edge; } if (over > 0) for (let j = i + d; j >= 0 && j < X.length; j += d) X[j] -= d * over; } return X;
    }
    /* Below each other: how high each of them lies as soon as one has been taken up. Nobody's name may end up under it, paint and shadow and all (air: how much of the next one it may cover, less where the desk is small), so the others move over as far as they have to, and where there is no more desk the one in front goes the rest of the way. Above them there is room for the yellow strip */
    function shifted(i, air = 34) {
      const H = (j) => G.h[j] * (j === i ? G.full(j) * 1.035 : BACK) / 2, lo = D.floor + 6, hi = Math.max(D.top - 4, D.st + HOLD), n = G.h.length, Y = G.ys.slice(); Y[i] = clamp(Y[i], hi + 4 + H(i), lo - 8 - H(i));
      for (let j = i - 1; j >= 0; j--) Y[j] = Math.min(Y[j] - 4, Y[j + 1] - H(j + 1) - H(j) - (j + 1 === i ? 7 : 1)); for (let j = i + 1; j < n; j++) Y[j] = Math.max(Y[j] + 4, Y[j - 1] + H(j - 1) + H(j) + (j - 1 === i ? air : 1));
      const over = Y[n - 1] + H(n - 1) + (i === n - 1 ? 8 : 0) - lo, under = hi - (Y[0] - H(0) - (i ? 0 : 4)); if (over + under > 0 && air > 18) return shifted(i, air - 2); const by = over > 0 ? -Math.min(over, Math.max(0, -under) + Math.max(0, (over + under) / 2)) : under > 0 ? Math.min(under, -over) : 0; return Y.map((v) => v + by);
    }
    const top1 = G.xs ? 0 : Math.min(...G.ys.map((_, i) => { const Y = shifted(i); return Y[0] - G.h[0] * (i ? BACK : G.full(0) * 1.035) / 2; })) + 3;
    function lift(q, e) {
      if (busy) return; const z = cur === q ? q.under(e) : null; if (z) { D.explain(z); return; } D.hush(); if (cur === q) { q.play(); if (B.Y.on) B.nudge(); return; }
      cur = q; out = null; M.cur = q.i; M.out = null; sfx('paper_lift'); if (!back1) buzz(5);
      const up1 = G.xs ? held(q) : { k: G.full(q.i), x: T.W / 2 - 1 }, Y = G.xs ? null : shifted(q.i), X = G.xs ? aside(q.i, up1.x) : null; if (Y) up1.y = Y[q.i];
      scraps.forEach((v) => { const on = v === q; v.z = on ? 25 : 10; if (v.btn) v.btn.setAttribute('aria-pressed', on); if (!on) v.still(); glide(T, v, on ? Object.assign({ lift: 1, rot: 0, dark: 0, rim: 1 }, up1) : { k: BACK, lift: 0, rot: v.home.rot * 1.25, dark: 1, rim: 0, x: X ? X[v.i] : v.home.x + Math.sign(v.home.x - T.W / 2) * 5, y: Y ? Y[v.i] : v.home.y }, on ? 220 : 180, on ? heave : outCubic); }); if (D.night !== 1) T.move(D, { night: 1 }, 200); offer(); q.play(); const more = W().plainOf ? W().plainOf(q.s.id, q.s.of) : ''; D.hold(more, G.xs ? D.top - 4 : top1); UI.live(`${q.s.name}. ${q.s.plain || q.s.text} ${more}`);
    }
    /* no room, and a roll of tape in the bag: it can be taped to one of yours at once, or two of yours share a slot */
    async function join() {
      if (busy) return; busy = true; D.hush(); const q = cur, id = q.s.id, tv = run.tv; let ev = null; await taping(D, { id, take: (to) => { ev = R.take(run, id, { tape: to }); return ev; } }); if (D.over) return;
      if (R.lot(run) !== lot) { B.slots.forEach((v) => { v.tag = null; }); await settle(q, ev, null, null, run.marks); return; }      // it is in there already, taped to one of yours
      busy = false; if (run.tv !== tv) out = M.out = null; scraps.forEach(anew); offer();
    }
    /* somebody has sold in there what this one was going to make better: then it is one more like any other, and its paper says so. It keeps its size, the others lie where they lie */
    function anew(q) {
      const s = about(run, q.s.id, of), other = s.text !== q.s.text || s.to !== q.s.to; Object.assign(q.s, { at: undefined }, s); if (!other) return;
      Object.assign(q.c, card(q.s, G.plan(q.s, q.i), q.w, q.h, q.i, G.F[q.i])); if (q.sheet) q.sheet.free(); q.sheet = paperOf(q.c, q.w, q.h); q.bare(); if (q.btn) q.btn.setAttribute('aria-label', `${q.s.name}. ${q.s.text}`);
    }
    function offer() {
      const s = cur.s; B.also(s.how === 'full' && s.of === 'trinket' && canTape(run, s.id) ? word('tapeTwo') : null, { id: 'tape', tap: join }); B.no(word('no'), { n: lot.pass || 1, id: 'pass', tap: leave }); const z = aim(D, s, out, (i) => { if (busy) return; out = M.out = i; sfx('card_hover'); buzz(5); offer(); D.mine(B.slots[i]); }, (v) => { if (!busy) D.mine(v); }); if (s.how === 'best') { B.yes(word('trade'), { n: Math.max(1, R.priceOf(run, s.id)), plus: true, tap: take }); return; }
      if (s.how === 'full' && !z) B.yes(word('which'), { on: false, asleep: true, id: 'which', tap: () => D.shake(s) }); else if (z) B.yes(word('swap'), { n: z.tag, plus: true, tap: take }); else B.yes(word(s.how === 'better' ? 'better' : 'yes', { grade: s.to }), { tap: take });
    }
    /* what nobody wants is crumpled up, picture and all, and flicked off the desk: one to this side, the next to the other */
    const away = (list) => list.map((v, j) => {
      T.unbutton(v); v.still(); const d = (v.i + (cur ? cur.i : 0)) % 2 ? 1 : -1, end = () => { T.remove(v); v.free(); }; if (!v.sheet || !v.sheet.front || calm()) return glide(T, v, { x: v.x + d * T.W * 1.1, rot: d * 0.25 }, 170 + j * 30, inCubic).then(end);
      return glide(T, v, { dark: 0, k: rest, lift: 0.4, rim: 0 }, 60 + j * 90).then(() => { v.crush(); sfx('crumple', { vol: 0.75, pitch: d * 2, pan: d * 0.3 }); buzz(8); return T.play(P.TIME.crumple * 1.15, (p) => { v.ball = p; }); })
        .then(() => T.wait(50)).then(() => { sfx('paper_flick', { pan: d * 0.5, pitch: d }); v.fling = [d * (T.W * 0.5 + 90 + 40 * v.i), -150 - 60 * v.i]; return T.play(P.TIME.flick * 1.3, (p) => { v.far = p; }); }).then(end);
    });
    async function take() {
      if (busy || !cur || performance.now() - born < 450) return; const q = cur, s = q.s, S = B.slots, full = s.how === 'full', z = full && out !== null ? S[out] : null, i0 = out; if (full && !z) return; const had = run.marks.slice(), from = z ? B.place(i0, z.ids[0]) : null;
      const ev = R.take(run, s.id, z ? { out: s.of === 'contraband' ? i0 - B.pocket : z.ids[0] } : undefined); if (R.lot(run) === lot) { sfx('deny'); return; } busy = true; D.on(ev); await settle(q, ev, z, from, had);
    }
    /* it is yours. The others are crumpled up, and it lies down where it belongs. z: what goes for it, and from where. had: the pencil case before that */
    async function settle(q, ev, z, from, had) {
      const s = q.s, S = B.slots, a = q.spot(); T.rate = 1; sfx('card_pick'); buzz([10, 40, 10]); D.hush(); B.also(null); B.yes(null); B.no(null); S.forEach((v) => T.unbutton(v));
      q.empty = true; q.still(); const going = away(scraps.filter((v) => v !== q)); T.unbutton(q); D.hold(null); q.z = 30; going.push(glide(T, q, { y: T.H + q.h, rot: 0.12 }, 230, inCubic).then(() => { T.remove(q); q.free(); }));
      if (s.how === 'best') { await B.sweets(Math.max(1, ev.filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0)), a); await Promise.all(going); finish(); return; }
      if (z) { z.away = true; z.tag = null; sfx('sell', { step: 2 }); fly(D, { id: z.ids[0], of: z.of, pair: z.ids[1] }, from, { x: T.W + 50, y: from.y - 190, size: from.size * 1.3 }, 330, { spin: 3, arc: 60 }); const n = ev.filter((e) => e.t === 'candy').reduce((k, e) => k + e.delta, 0); if (n > 0) T.wait(130).then(() => B.sweets(n, { x: T.W - 24, y: B.y0 - 90 })); }
      /* what comes lies down in the place of what goes. A mark: where the first plain one was */
      const i = marks ? Math.max(0, run.marks.findIndex((k, j) => k !== had[j])) : s.of === 'contraband' ? B.pocket + run.pockets.length - 1 : R.spots(run).findIndex((v) => v && v.ids && v.ids.includes(s.id)), plainX = marks && had[i] === 'x';
      await fly(D, s, a, B.place(Math.min(i, S.length - 1), s.id), 250, { arc: 46, spin: 0 }); if (plainX) { const p = B.at(i), f = T.add({ x: p.x, y: p.y, z: 60, r: 0, s: 1, draw(g, f) { g.translate(f.x, f.y); g.rotate(f.r); cardOf(g, 'x', 0, 0, 34 * f.s, 40 * f.s, i, N.grey, null, N.ink); } }); T.play(260, (u) => { f.x = p.x - 70 * u; f.y = p.y - 70 * u + 190 * u * u; f.r = -2.4 * u; }).then(() => T.remove(f)); }
      B.sync(); const v = B.slots[i] || B.slots[0]; v.awake = true; sfx(s.how === 'better' ? 'melt' : s.of === 'contraband' ? 'pocket_get' : 'case_in', { step: 1 }); buzz(12); B.jump(v, 13); await Promise.all(going.concat(T.wait(230))); v.awake = false; finish();
    }
    async function leave() { if (busy) return; busy = true; D.hush(); D.hold(null); const n = lot.pass || 1, a = { x: B.L.no.x + B.L.no.w / 2, y: B.L.no.y + 10 }, ev = R.pass(run); D.on(ev); B.also(null); B.yes(null); B.no(null); B.slots.forEach((z) => T.unbutton(z)); await Promise.all([B.sweets(n, a), ...away(scraps)]); finish(); }
    await end; D.scraps = []; D.title = ''; T.move(D, { night: 0 }, 160);
  }
  /* one thing that is no choice: a strip of tape, or candy where there is nothing else */
  async function only(D, s, buttons) {
    const { T } = D, f = Object.assign(cast(D.run, 1)[0], { k: hash(s.id, 3) }), G = across() ? sideBySide(D, [s], [f]) : null, w = G ? G.w[0] : Math.min(T.W - 30, 440), m = G ? G.m[0] : plan(s, w, D.low ? { ps: 122, size: 18, nz: 26, loose: true } : { ps: 156, size: 20, nz: 31, loose: true, margin: 44 }), h = G ? G.h[0] : Math.max(m.need, D.low ? 156 : 206), c = card(s, m, w, h, 1, f), q = scrap(D, s, c, paperOf(c, w, h), D.mid, T.H + h, { rot: -0.008 }); let ok; const end = new Promise((r) => { ok = r; }); T.button(q, { id: s.id, label: `${s.name}. ${s.plain || s.text}`, w, h, tap: () => { D.hush(); D.B.nudge(); }, long: () => D.words(q) });
    buttons(ok, q); await glide(T, q, { y: G ? G.ys[0] : lerp(D.top + h / 2, D.floor - h / 2, 0.36) }, 200, outBack); sfx('paper_land'); const v = await end; D.B.yes(null); D.B.no(null); T.unbutton(q); await glide(T, q, { y: T.H + h, rot: 0.1 }, 190, inCubic); T.remove(q); q.free(); return v;
  }
  /* the bag, with the roll in your hand. One can sell and eat in there as well, and the strip only knows what it is told: so it is told */
  /* fresh: something new that finds no room, and how it is taken (UI.bag). If it is taped in there the strip stays as it was: it flies down to it first */
  async function taping(D, fresh) { const { B, run, mem } = D, candy = run.candy, hearts = run.hearts, v = await (mem.bag = UI.case(run, { on: D.on, tape: true, fresh })); mem.bag = null; if (D.over) return; B.candy += run.candy - candy; B.hearts += run.hearts - hearts; if (!(v && v.fresh)) B.sync('case'); }
  /* two of yours, or id, for which there is no room, and one of yours */
  const canTape = (run, id) => { const l = R.spots(run).filter((q) => q && q.ids && q.ids.length === 1).map((q) => q.ids[0]); return run.tape > 0 && l.some((a) => (id && R.canTapeNew(run, id, a)) || l.some((b) => a !== b && R.canTape(run, a, b))); };

  /* what belongs to the basement. A piece of the key: which one it is depends on the floor it lay on, so nobody ever finds the same one twice */
  const PIECES = ['keyJaw', 'keyRibs', 'keyBit'], say = (k) => (W().desk || {})[k];
  async function shard(D, lot) {
    const { run, B } = D, id = PIECES[Math.max(0, R.TUNING.key.from.indexOf(run.shards[lot.n - 1])) % 3], [name, line] = (say('shards') || {})[id] || [id, '']; D.say(curly((say('shard') || [''])[lot.n - 1] || ''));
    await only(D, { id, of: 'shard', how: 'free', name: curly(name), text: curly(line), known: [], from: null, to: null }, (ok) => B.yes(word('yes'), { id: 'ok', tap: () => ok() })); D.title = ''; D.on(R.take(run));
  }
  /* the half that the principal had. It hangs round your neck already. Then everybody gets to try and put it together (UI.mend), with as much of it as they have: how else would they know what to look for next time. Only with all of it, and all the tape, is there a way down */
  async function key(D) {
    const { run, B } = D, can = R.keySheet(run) && UI.mend; if (run.trinkets.includes('brokenKey')) {
      const s = about(run, 'brokenKey', 'trinket', R.grade(run, 'brokenKey')), i = B.slots.findIndex((q) => q.ids && q.ids[0] === 'brokenKey'), z = B.slots[i]; s.foot = (say('keyFoot') || [''])[0]; if (z) z.away = true; D.T.wake(); D.say(curly((say('key') || [''])[0]));
      await only(D, s, (ok, q) => B.yes(word('yes'), { id: 'ok', tap: async () => { B.yes(null); q.empty = true; if (z) { await fly(D, s, q.spot(), B.place(i, 'brokenKey')); z.away = false; sfx('land'); B.jump(z, 13); } ok(); } })); D.title = ''; if (D.over) return;
    }
    const v = can ? await UI.mend(run) : null; if (!D.over) D.on(R.take(run, v === 'mend' ? 'mend' : undefined));
  }
  /* Eddie's hat. In the rules everything is better already, here it still has the old grade until you have put it on */
  async function hat(D, lot) {
    const { run, B, T } = D, L = lot.ids.map((id) => B.slots.find((q) => q.ids && q.ids.length === 1 && q.ids[0] === id)).filter(Boolean); L.forEach((q) => { q.gr = Math.max(0, R.grade(run, q.ids[0]) - 1); q.awake = true; }); T.wake(); D.say(curly((say('hat') || [''])[0]));
    await only(D, { id: 'eddiesHat', of: 'hat', how: 'free', name: curly(say('hatName') || ''), text: curly(say('hatText') || ''), known: [], from: null, to: null }, (ok) => B.yes(say('wear') || word('yes'), { id: 'ok', tap: async () => { B.yes(null); sfx('case_zip'); for (const q of L) { delete q.gr; sfx('grade_up'); await Promise.race([B.jump(q, 14), T.wait(120)]); } await T.wait(260); ok(); } })); D.title = ''; D.on(R.take(run));
  }

  UI.desk = (run, o = {}) => screen({ label: 'Your desk' }, async (p, done, lay) => {
    const D = lay(run, o.on), { T, B, mem: M } = D; if (M.bag) { B.sync('case'); await M.bag; if (D.over) return; D.rush(); }      // turned while the bag lay on top of all this: it waits below until that one is shut
    /* what has fallen in is booked at once. If it is the only thing there is it lies there until somebody takes it, also on a desk that was turned */
    const sum = (k) => run.desk.filter((q) => q.kind === k).reduce((n, q) => n + q.n, 0), nC = M.alone || sum('candy'), nH = sum('hearts'), top = { x: D.mid, y: D.st + 40 }; B.candy = Math.max(0, run.candy - nC); B.hearts = Math.max(0, run.hearts - nH); B.sync((run.desk.find((q) => q.kind === 'pick') || {}).of === 'mark' ? 'marks' : 'case');
    /* everything of this is booked already or is booked by R.take. Candy and hearts fall in by themselves while the paper lands. If there is nothing else, they are what there is */
    const loose = () => { while (!D.over && R.phase(run) === 'desk' && /candy|hearts/.test(R.lot(run).kind)) D.on(R.take(run)); }, more = run.desk.some((q) => !/candy|hearts/.test(q.kind)), rain = () => Promise.all([nC && more ? B.sweets(nC, top) : null, nH ? B.heal(nH, { x: D.mid, y: D.st + 60 }) : null]); loose(); let falling = T.wait(more ? 160 : 0).then(rain);
    if (!more && nC) { const w = (W().desk || {}).candy || ['{n} candy', ['']], s = { id: 'candy', of: 'candy', name: put(w[0], { n: nC }), text: curly(w[1][(run.seed + run.period + nC) % w[1].length]), known: [] }; M.alone = nC; await only(D, s, (ok, q) => B.yes(word('yes'), { tap: () => { M.alone = 0; falling = falling.then(() => B.sweets(nC, q.spot())); q.empty = true; ok(); } })); }
    while (!D.over && R.phase(run) === 'desk') {
      const lot = R.lot(run); if (lot.kind === 'pick') { await pick(D, lot); continue; } 
      /* the shoebox: this is what is in there now. It lies in its slot already */
      if (lot.kind === 'box' && run.trinkets.includes(lot.id)) { const w = (W().desk || {})[lot.was ? 'boxNew' : 'box'] || [''], s = about(run, lot.id, 'trinket', R.grade(run, lot.id)); s.foot = ((W().desk || {}).boxFoot || [''])[0]; D.say(put(w[0], { was: lot.was ? thingOf(lot.was, 'trinket').name : '' })); B.wake((q) => q.box); await only(D, s, (ok) => B.yes(word('got'), { id: 'ok', tap: () => ok() })); const q = B.slots.find((v) => v.box); if (q) B.jump(q, 13); D.title = ''; B.wake(() => false); D.on(R.take(run)); continue; }
      if (lot.kind === 'shard') { await shard(D, lot); continue; }
      if (lot.kind === 'key') { await key(D); continue; }
      if (lot.kind === 'hat') { await hat(D, lot); continue; }
      if (lot.kind !== 'tape') { D.on(R.take(run)); continue; }
      const can = canTape(run), s = about(run, 'tape', 'tape'), v = await only(D, s, (ok) => { if (can) B.no(word('later'), { id: 'ok', tap: () => ok('later') }); B.yes(word(can ? 'tapeTwo' : 'yes'), { id: can ? 'tape' : 'ok', tap: () => ok(can ? 'now' : 'later') }); }); D.on(R.take(run)); if (v === 'now') await taping(D);
    }
    await falling; await T.wait(60); done(true);
  });

  /* the strip along the lower edge, painted where nobody sees it: its letters and its sleeping pictures are stored then. on(fn): a job that paints something there; knob: one of its buttons */
  function dummy(run) {
    const v = BT.Stage.ui, D = P.dpr(), never = () => new Promise(() => {}), nil = canvas(1, 1).getContext('2d'), T = { W: Math.round(v.W), H: Math.round(v.H), D, add: (q) => q, remove() {}, button() {}, unbutton() {}, wake() {}, play: never, wait: never }, B = bar(T, run, safe()[1]), on = (f) => () => { nil.setTransform(D, 0, 0, D, 0, 0); nil.save(); f(nil); nil.restore(); };
    return { B, T, on, knob: (q, o) => on((g) => { B.X.hide = true; Object.assign(B[q], { sub: null, n: 0, plus: q === 'Z', on: true, quiet: false, u: 1, hide: false }, o); B[q].draw(g, B[q]); }), end: () => { drop(nil.canvas); } };
  }
  /* a list of small jobs that paint the next desk before anybody looks at it, for whoever has a second to spare. Calling it twice does no harm */
  UI.desk.ahead = (run) => {
    if (!BT.Stage || !BT.Stage.ui || R.phase(run) !== 'desk') return []; const at = glass(), me = (planned = { run, left: 0 }), jobs = painted(run); me.left = jobs.length;
    /* the phone was turned while they were waiting: none of this fits any more, so the first one that notices asks for all of it again */
    return jobs.map((job) => () => { if (planned !== me) return null; if (glass() !== at) return UI.desk.ahead(run); me.left--; return job(); });
  };
  /* and if it is turned when everything has been painted already, nobody is left who could notice */
  let planned = null; const glass = () => { const v = lies(); return [v.W, v.H, v.side, v.flip, P.dpr()].join(); }, unready = () => { ready.forEach((v) => { if (v.free) v.free(); else drop(v); }); ready.clear(); };
  if (BT.Stage && BT.Stage.onTurn) BT.Stage.onTurn((v, was, lost) => { if (lost) unready(); if (!planned) return; unready(); const { run, left } = planned; if (left > 0 || R.phase(run) !== 'desk') return; const jobs = UI.desk.ahead(run), me = planned, go = () => { if (planned !== me || !jobs.length) return; Ink.toil(jobs, 6); setTimeout(go, 40); }; setTimeout(go, 400); });
  function painted(run) {
    const v = BT.Stage.ui, w = Math.round(v.W), h = Math.round(v.H), [st, sb] = safe(), d = P.dpr(), key = woodKey(run, w, h, d), lot = run.desk.find((q) => q.kind === 'pick'), jobs = [() => { if (!ready.has(key)) ready.set(key, backdrop(w, h, d, stripAt(h, sb), run)); return ready.get(key).jobs.splice(0); }];
    if (!lot) return jobs;
    /* the papers themselves, lying as they are going to lie, and the strip below them */
    const { B, T, on, knob, end } = dummy(run), F = { T, st, run }; frame(F, T, B, st); const L = lot.ids.map((id) => about(run, id, lot.of)), G = layOut(F, run, lot, L), sum = run.desk.filter((q) => q.kind === 'candy').reduce((n, q) => n + q.n, 0); B.candy = Math.max(0, run.candy - sum); B.sync(lot.of === 'mark' ? 'marks' : 'case');
    /* the things on them, as large as they get in your hand: on its way there a picture makes do with one that is a little finer. And their black shape, which comes out from under them then */
    lot.ids.forEach((id, i) => { if (lot.of === 'mark') { jobs.push(() => { UI.tiny(id); }); return; } const q = pid(id, lot.of), z = () => { const E = extent(q); return G.m[i].ps * BIG * Math.min(1 / E.w, 1 / E.h) * G.full(i) * 1.035 * 1.06 * d; }; jobs.push(() => BT.Icons.order(q, z(), { palette: 'color' }), () => BT.Icons.order(q, z(), { solid: N.ink })); });
    L.forEach((s, i) => { const c = card(s, G.m[i], G.w[i], G.h[i], i, G.F[i]), k = sheetKey(c, G.w[i], G.h[i]); jobs.push(() => (ready.has(k) ? null : P.order(c.kind, G.w[i], G.h[i], c.o, (sheet) => { if (ready.has(k)) sheet.free(); else ready.set(k, sheet); }))); });
    const digits = [...new Set(Array.from({ length: Math.min(sum, 30) + 1 }, (_, i) => String(B.candy + i)).join(''))].join('');
    return jobs.concat(sum ? (v.side ? [1.05, 1.1, 1.15].map((k) => B.L.count.z * k) : [20, 21, 22]).map((k) => on((g) => text(g, digits, 0, 0, k, N.cream))).concat(on((g) => text(g, digits, 0, 0, v.side ? B.L.count.z : 19, '#d9cfbb'))) : [], B.jobs().map(on), [knob('Y', { text: word('yes'), on: false }), knob('Y', { text: word('yes') }), knob('Z', { text: word('no'), n: lot.pass || 1 }), end]);
  }
  /* the same for the strip under Eddie, which lies there as soon as his coat is open (src/cine/stall.js, ahead), and for what he hangs out, as large as it is on the scrap (large). v: R.stall.view */
  const nightAhead = (run, v, large) => {
    const { B, on, knob, end } = dummy(run), C = W().counter || {}, open = v.wares.filter((w) => w && !w.sold), size = large || (across() ? (lies().short ? 111 : 160) : BT.Stage.ui.H < 700 ? 111 : 145), big = (id, of) => () => { const q = pid(id, of), E = extent(q); return BT.Icons.order(q, Math.min(size / E.w, size / E.h) * P.dpr(), { palette: 'color' }); }; B.sync('case');
    return [...B.jobs().map(on), knob('Z', { text: String(C.out || 'FLUSH'), sub: String(C.outSub || 'and out') }), ...[...new Set(open.filter((w) => w.can).map((w) => w.price))].map((n) => knob('Y', { text: String(C.buy || 'BUY'), n })), ...open.filter((w) => w.kind !== 'mark' && w.kind !== 'tape').map((w) => big(w.id, w.kind)), end];
  };
  UI.night = { free, windowOf, ahead: nightAhead, N, NIGHT, sign, marker, SLEEP, FAINT, SAY, word, screen, open, bar, slab, about, plan, card, paperOf, scrap, fly, glide, pic, fit, sweet, heart, roll, halo, text, wide, cardOf, raised, aim, layOut, only, canTape, GRADES, textOf, thingOf, curly, put, once };
})(window.BT = window.BT || {});

/* TIC TAC GO: what lies between two fights. A desk at night, a lamp over it, and in its light the things you may take. Nothing else.

     UI.desk(run, {on})      after a fight: candy and hearts come by themselves, then the picks, one after the other, until nothing lies there any more. Does the taking itself;
                             on(events) after every change, with the list the rules gave
     UI.desk.ahead(run)      a list of small jobs that paint the next desk before anybody looks at it
     UI.tiny(kind)           what a special mark does, on a page of three by three, played by the real rules: {secs, draw(g, size, t)}. null for a plain one
     UI.night                what the other quiet screens borrow (src/ui/shop.js, src/ui/rooms.js):
       open(panel, run, on, o)   a table with the strip below it          screen(o, make)   the layer it lives in
       bar                       the strip: what it is in a fight it is here. Your hearts and your candy on the left, what you say no with where HOLD is, what you say yes with where GO is, what you carry below
       scrap card pic look fly   a piece of paper with something on it, and what it can do

   One canvas (BT.Paper.table) and real buttons over it, for thumbs, keys and screen readers. data-id: the id of the thing, or ok pass leave sell tape out:<id> mine:<id>.
   The ladder of docs/ART.md holds here too: what you may choose is lit, and as soon as you hold one of them the others are night. Yellow is the one button that does it.
   Nothing is remembered here: close the page in the middle of it and it opens again from `run` alone. */
(function (BT) {
  'use strict';
  const UI = BT.UI, P = BT.Paper, Ink = BT.Ink, R = BT.Rules, { ask } = UI, { calm } = UI.fx, Type = BT.Type;
  const { clamp, lerp, smooth, outBack, outCubic, inCubic, blot, brush, form, rnd, canvas, drop, TAU } = Ink, W = () => R.WORDS || {};
  const N = { ink: '#120e18', dark: '#241f2a', wood: '#2a2536', asleep: '#3b3444', grey: '#6f6577', quiet: '#a398ab', slip: '#e9dfe6', paper: '#f7f1e3', cream: '#fffaf0', yellow: '#ffc914', side: '#9a6f04', red: '#d3231b', blue: '#1729b4' };
  /* a picture that sleeps, and a small one that somebody has only sketched in the corner of a scrap */
  const SLEEP = { ink: '#0d0a0f', deep: '#352e3d', hot: '#6f6577', accent: '#8d8194', pale: '#a398ab' }, FAINT = { ink: '#7b7083', deep: '#b3a7b4', hot: '#a194a6', accent: '#cbbfc7', pale: '#efe6de' };
  const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); }, buzz = (n) => { if (navigator.vibrate && !calm()) navigator.vibrate(n); };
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
    const d = new Uint32Array(g.getImageData(0, 0, n, n).data.buffer); let l = n, r = 0, t = n, b = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x] >>> 24 > 60) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
    drop(c); e = r < l ? { l: -0.5, r: 0.5, t: -0.5, b: 0.5 } : { l: (l - n / 2) / k, r: (r + 1 - n / 2) / k, t: (t - n / 2) / k, b: (b + 1 - n / 2) / k }; e.w = e.r - e.l; e.h = e.b - e.t; extents.set(id, e); return e;
  }
  /* as big as it can be in a box, whatever its shape */
  function fit(g, id, x, y, w, h, o) { const E = extent(id), z = Math.min(w / E.w, h / E.h); icon(g, id, x - (E.l + E.r) / 2 * z, y - (E.t + E.b) / 2 * z, z, Object.assign({ palette: 'color' }, o)); return z; }
  const SWEET = { pale: '#f9ebd0', hot: '#df3d1c', ink: '#120e18' };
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
  const CARDS = ['-50,-48! 49,-51! 51,49! -48,51!', '-51,-50! 50,-48! 48,51! -50,49!', '-49,-51! 51,-50! 50,50! -51,48!'];
  function cardOf(g, id, x, y, w, h, i, col, side, ink) { const f = once('card' + i % 3, () => blot(CARDS[i % 3], { rough: 0.8, step: 4, seed: 41000 + i % 3 })); g.save(); g.translate(x, y); g.scale(w / 101, h / 101); if (side) { g.save(); g.translate(1.5, 6); f.fill(g, side); g.restore(); } f.fill(g, col); g.restore(); BT.Board.glyph(g, id, x, y, Math.min(w, h) * 1.02, ink ? { col: ink } : undefined); }
  /* a slot nobody has put anything in: a dashed thread. A pocket: only its hem and its seam */
  const thread = () => once('sewn', () => Ink.merge(...Array.from({ length: 20 }, (_, i) => { const n = (i + 0.5) / 20 * TAU, c = Math.cos(n), s = Math.sin(n), k = 18 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2), x = c * k, y = s * k, up = Math.abs(c) > Math.abs(s); return brush(`${x - (up ? 0 : 2.5)},${y - (up ? 2.5 : 0)},1.2 ${x},${y},2.1 ${x + (up ? 0 : 2.5)},${y + (up ? 2.5 : 0)},1`, { rough: 0.3, seed: 41100 + i }); })));
  const pocket = () => once('pocket', () => ({ cloth: blot('-19,-9! 0,-7.4 19,-9.6! 18.6,9 13,19 0,23.6 -13,19 -18.6,9', { rough: 0.6, step: 3, seed: 41150 }), hem: brush('-20,-7.4,4 0,-5.6,6.4 20,-8,4', { rough: 0.5, seed: 41151 }), seam: Ink.merge(...['-15.4,-2 -15.4,3', '-15,7 -13.2,11.4', '-10.6,14.6 -6.8,17', '-2.6,18.6 2.4,18.6', '6.6,17.2 10.4,14.8', '13,11.6 14.8,7.2', '15.2,3 15.4,-2'].map((s, i) => { const [p, q] = s.split(' '); return brush(`${p},1 ${q},1.7`, { rough: 0.2, seed: 41152 + i }); })) }));

  /* It lies on a table T. sb: what the phone keeps for itself at the lower edge
       B.sync(kind)     what lies in the row: 'case' (knickknacks and pockets, exactly where they are in a fight) or 'marks' (your pencil case)       B.at(i) -> {x, y, w, h}, x and y the middle
       B.yes(text, o)   the yellow one: {n: candy, plus, tap, on, id, label}. on: false, and it is a dark sign       B.no(text, o)   the other one, {n, plus, sub, tap, id, label}. Without a word they are gone
       B.also(text, o)  a third one between the two, on a strip of tape: TAPE TWO beside SWAP. Then all three are narrower and say it on two lines. Call it before the others       {hot: true} makes the yellow one red: that costs something
       B.wake(fn)       which places are awake: fn(slot)       B.sweets(n, from)  B.heal(n, from)   they come one after the other and are counted as they fall in */
  function bar(T, run, sb = 0) {
    const B = { kind: null, slots: [], hearts: run.hearts, candy: run.candy, hot: { hearts: 0, candy: 0 }, dy: 0 }; let L = null;
    B.measure = () => {
      const tall = T.H >= 740, w = Math.min(T.W, 480), x0 = (T.W - w) / 2, m = tall ? 10 : 6, A = tall ? 68 : 60, C = tall ? 48 : 46, y0 = T.H - sb - (tall ? 134 : 118), y1 = y0 + (tall ? 8 : 6), hw = tall ? 58 : 50, gap = tall ? 8 : 6, full = clamp(w * 0.45, 160, 214), a = m + hw + gap, flip = !!(BT.Hud && BT.Hud.lefty), pad = w < 372 ? 36 : 46, side = w < 372 ? 2 : 4;
      const box = (x, y, bw, h) => ({ x: x0 + (flip ? w - x - bw : x), y, w: bw, h }); L = B.L = { tall, w, x0, y0, y1, y2: y1 + A + (tall ? 5 : 2), A, C, side, heart: box(m, y1 + (A - hw) / 2, hw, hw), no: box(a, y1, w - m - full - gap - a, A), yes: box(w - m - full, y1, full, A), row: { x: x0 + m + pad + side, w: w - m - pad - 3 * side } }; L.candy = { x: x0 + m, y: L.y2, w: pad, h: C }; B.y0 = y0;
    };
    B.at = (i) => { const n = B.slots.length, k = B.pocket, d = Math.min(B.kind === 'case' ? 56 : 48, L.row.w / Math.max(1, n)); return { x: L.row.x + d * (i + 0.5) + (i >= k ? L.side : 0), y: L.y2 + L.C / 2 + B.dy, w: d, h: L.C }; };
    B.sync = (kind) => {
      if (kind) B.kind = kind; const fresh = (q) => Object.assign({ hop: 0, rot: 0, k: 1, dx: 0, awake: false, open: false, away: false, out: false, tag: null }, q);
      B.slots.forEach((q) => T.unbutton(q)); B.slots = (B.kind === 'marks' ? run.marks.map((id) => ({ ids: [id], of: 'mark' })) : R.spots(run).map((s) => ({ ids: (s && s.ids) || null, of: 'trinket', gum: s && s.gum, box: !!(s && s.box && !s.taped) })).concat(Array.from({ length: run.pocketMax || 2 }, (_, j) => ({ ids: run.pockets[j] ? [run.pockets[j]] : null, of: 'contraband', pocket: true })))).map((q, i) => fresh(Object.assign(q, { i }))); T.wake();
    };
    /* where the pockets begin: on somebody's first day not all of the slots are there */
    Object.defineProperty(B, 'pocket', { get: () => { const i = B.slots.findIndex((q) => q.pocket); return i < 0 ? 1e9 : i; } });
    B.wake = (fn) => { B.slots.forEach((q) => { q.awake = !!fn(q); }); T.wake(); };
    B.place = (i, id) => { const p = B.at(i), of = B.slots[i].of; return { x: p.x, y: p.y - (of === 'contraband' ? 7 : 0), size: of === 'mark' ? Math.min(p.w - 5, 38) : of === 'contraband' ? 34 : Math.min(p.w, 44) * 0.96 }; };      // where it is going to lie, as pic() wants it
    /* the names of what lies there, for a thumb and for a screen reader */
    B.buttons = (tap, id = (q) => 'mine:' + q.ids[0]) => B.slots.forEach((q, i) => { if (!q.ids) { T.unbutton(q); return; } const p = B.at(i); q.x = p.x; q.y = p.y; q.z = 52; T.button(q, { id: id(q), label: q.ids.map((a) => thingOf(a, q.of).name).join(' and ') + (q.tag ? `, ${q.tag} candy` : ''), w: p.w, h: L.C, tap: () => tap(q, i) }); });
    function slot(g, q, i) {
      const p = B.at(i), x = p.x + q.dx, up = q.awake || q.out, y = p.y - q.hop; if (q.away) { if (!q.pocket && q.of !== 'mark') { g.save(); g.translate(p.x, p.y); thread().fill(g, q.open ? N.cream : N.asleep); g.restore(); } if (!q.pocket) return; }
      if (q.of === 'mark') { const plain = q.ids[0] === 'x', w = Math.min(p.w - 5, 38), h = Math.min(L.C - 6, 42); g.save(); g.translate(x, y); g.rotate(q.rot + (i % 2 ? 0.03 : -0.03)); g.scale(q.k, q.k); if (q.open) { g.save(); g.scale(w / 38, h / 38); thread().fill(g, N.cream); g.restore(); if (!q.ghost) g.globalAlpha = 0.35; } cardOf(g, q.ids[0], 0, 0, w, h, i, up ? N.cream : plain ? N.grey : '#c9becb', up ? '#b3a68f' : null, plain && !up ? N.ink : null); g.restore(); if (q.out) struck(g, x, y, w); return; }
      if (q.pocket) { const c = pocket(); g.save(); g.translate(x, p.y); const z = Math.min(1, (p.w + 1) / 46); g.scale(z, z); if (q.ids && !q.away) { g.save(); g.translate(0, -7 - q.hop); g.rotate(i % 2 ? 0.1 : -0.08); pic(g, q.ids[0], 'contraband', 0, 0, 34, { night: !up }); g.restore(); g.translate(0, 2); c.cloth.fill(g, up ? '#22307a' : '#1b2660'); c.hem.fill(g, up ? '#3a4cae' : '#2c3a86'); c.seam.fill(g, up ? N.cream : '#8d8194'); } else { g.translate(0, 2); c.seam.fill(g, q.open ? N.cream : N.asleep); c.hem.fill(g, q.open ? N.cream : N.asleep); } g.restore(); if (q.out) struck(g, x, y, 36); if (q.tag) price(g, x, p.y + 18, q.tag); return; }
      g.save(); g.translate(x, y); if (!q.ids) { if (q.gum) { P.shape(g, '-15,3 -13,-7 -4,-12 7,-10 15,-3 14,7 5,9 7,17 1,19 0,9 -9,11', '#8c5a68', [0.4, 0.4]); } else thread().fill(g, q.open ? N.cream : N.asleep); g.restore(); return; }
      g.rotate(q.rot); g.scale(q.k, q.k); const z = Math.min(p.w, 44) * 0.96; if (q.box) BT.Icons.boxed(g, q.ids[0], 0, 0, z, { palette: up ? 'color' : SLEEP }); else pic(g, q.ids[0], 'trinket', 0, 0, z, { night: !up, pair: q.ids[1] }); g.restore();
      const gr = q.ids.length === 1 ? R.grade(run, q.ids[0]) : 0; if (q.out) struck(g, x, y, z); if (q.tag) price(g, x, p.y + 17, q.tag); else if (gr) halo(g, GRADES()[gr], x + z * 0.36, p.y + 15 - q.hop, 15, up ? N.cream : '#c4b9cc', N.ink);
    }
    const struck = (g, x, y, z) => brush(`${x - z * 0.55},${y + z * 0.45},3 ${x},${y - 2},8 ${x + z * 0.55},${y - z * 0.45},2`, { seed: 41300, rough: 0.8 }).fill(g, N.red), price = (g, x, y, n) => halo(g, '+' + n, x, y, 16, N.cream, N.ink);
    let kept = null, was = '', same = 0; const state = () => [T.W, T.H, B.y0, B.hearts, run.heartsMax, B.candy, B.hot.hearts, B.hot.candy, run.tv, B.kind].concat(B.slots.map((q) => [q.ids, q.awake, q.open, q.out, q.away, q.tag, q.hop, q.rot, q.k, q.dx].join())).join('|');
    /* it is painted once, and kept for as long as nothing in it moves */
    B.draw = (g) => {
      const s = state(), y = B.y0 - 34; if (s !== was) { was = s; same = 0; } if (++same < 3) { inked(g); return; } if (same === 3 || !kept) { const w = Math.round(T.W * T.D), h = Math.round((T.H - y) * T.D); if (!kept || kept.width !== w || kept.height !== h) { drop(kept); kept = canvas(w, h); } const c = kept.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(T.D, 0, 0, T.D, 0, -y * T.D); inked(c); }
      g.drawImage(kept, 0, y, T.W, T.H - y);
    };
    function inked(g) {
      const top = once('band', () => blot('0,3! 128,0.4! 134,3.6! 296,0! 400,2.6! 400,14! 0,14!', { seed: 41003 })); g.save(); g.translate(0, B.y0 - 5); g.scale(T.W / 400, 1); top.fill(g, N.ink); g.restore(); g.fillStyle = N.ink; g.fillRect(0, B.y0 + 5, T.W, T.H); own(g); purse(g); B.slots.forEach((q, i) => slot(g, q, i));
    }
    function own(g) {
      const h = L.heart, x = h.x + h.w / 2, y = h.y + h.h / 2, a = B.hot.hearts, n = String(B.hearts); heart(g, x, y, h.w * (1 + 0.2 * a), N.red); g.save(); g.translate(x, y); g.scale(h.w / 82, h.w / 82); halo2(g, n, n.length > 1 ? -4 : 0, -7, n.length > 2 ? 30 : 38); g.restore(); { const m = '/' + run.heartsMax, z = 16, w = wide(m, z), X = Math.min(h.x + h.w + 5, x + 4 + w) - w / 2, Y = y + h.w * 0.27; halo(g, m, X, Y, z, '#e6dbe3', N.ink); }
    }
    function purse(g) {
      const c = L.candy, k = B.hot.candy; sweet(g, c.x + c.w / 2, c.y + 13, 31 * (1 + 0.25 * k), 0.1 + 0.3 * k); text(g, String(B.candy), c.x + c.w / 2, c.y + 34, 19 * (1 + 0.15 * k), k > 0.02 ? N.cream : '#cfc5cd', 'center');
    }
    B.jobs = () => [own, purse, ...B.slots.map((q, i) => (g) => slot(g, q, i))];      // what lies on it, one after the other: for whoever paints it before it is seen
    const halo2 = (g, s, x, y, z) => { for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [2, 4], [4, 3]]) text(g, s, x + a, y + b, z, N.ink, 'center'); text(g, s, x, y, z, N.cream, 'center'); };
    /* a word, and how much candy it is about */
    function label(g, q, w, z0, col) { const n = q.n ? (q.plus ? '+' : '') + q.n : '', z = Math.min(z0, z0 * (w - (n ? z0 * 0.95 : 0)) / Math.max(1, wide(q.text, z0) + (n ? wide(n, z0) + z0 * 0.25 : 0))), a = wide(q.text, z), b = n ? z * 0.25 + wide(n, z) : 0, all = a + b + (n ? z * 0.95 : 0); let x = -all / 2; text(g, q.text, x, 1, z, col); if (!n) return; x += a + z * 0.25; text(g, n, x, 1, z, col); sweet(g, x + wide(n, z) + z * 0.55, 1, z * 0.98, 0.15, col === N.asleep); }
    /* three beside each other: a third for everybody */
    const seatOf = (which) => { const { no, yes } = L; if (!B.X || B.X.hide) return which === 'also' ? no : L[which]; const a = Math.min(no.x, yes.x), w = (Math.max(no.x + no.w, yes.x + yes.w) - a - 14) / 3, i = { no: 0, also: 1, yes: 2 }[which]; return { x: a + (w + 7) * (no.x < yes.x ? i : 2 - i), y: no.y, w, h: no.h }; };
    function stack(g, q, w, h, col) { const cut = q.text.split(' '), a = q.n || cut.length < 2 ? q.text : cut[0], b = q.n ? (q.plus ? '+' : '') + q.n : cut.slice(1).join(' '), z1 = Math.min(23, 23 * w / wide(a, 23)), z2 = q.n ? 19 : Math.min(23, 23 * w / Math.max(1, wide(b, 23))); text(g, a, 0, b ? -h * 0.19 : 0, z1, col, 'center'); if (!b) return; text(g, b, q.n ? -12 : 0, h * 0.22, z2, col, 'center'); if (q.n) sweet(g, wide(b, z2) / 2 + 5, h * 0.22, 22, 0.1, col === N.asleep); }
    const knob = (which) => T.add({ x: 0, y: 0, z: 50, hide: true, text: '', u: 1, push: 0, size: 1, draw(g, q) {
      const b = seatOf(which), three = !!B.X && !B.X.hide, say = (g, q, w, z, col) => (three ? stack(g, q, b.w - 20, h, col) : label(g, q, w, z, col)), h = which === 'yes' ? L.A - 6 : L.A - 5; g.translate(b.x + b.w / 2, L.y1 + (which === 'yes' ? L.A - 4 - h / 2 : h / 2)); g.scale(q.size, q.size);
      if (which !== 'yes') { const f = slab('hold', b.w, h), two = q.sub || q.n; g.save(); g.translate(1, 4 - 3 * q.push); f.fill(g, which === 'also' ? '#8f7f55' : '#7d7386'); g.restore(); g.translate(0, 3 * q.push); f.fill(g, which === 'also' ? '#e9d9a8' : N.slip); if (three && !q.sub) { stack(g, q, b.w - 14, h, N.ink); return; } const z = Math.min(26, 26 * (b.w - 16) / wide(q.text, 26)); text(g, q.text, 0, two ? -h * 0.16 : 0, z, N.ink, 'center'); if (q.sub) text(g, q.sub, 0, h * 0.24, 17, '#4a3f55', 'center'); else if (q.n) { const s = '+' + q.n, w = wide(s, 19); text(g, s, -12, h * 0.24, 19, '#4a3f55', 'center'); sweet(g, w / 2 + 6, h * 0.24, 23, 0.1); } return; }
      const f = slab('go', b.w, h); g.rotate(-0.012); if (!q.on || q.u < 1) { f.fill(g, N.dark); say(g, q, b.w - 34, h * 0.46, q.quiet ? N.quiet : N.asleep); } if (!q.on) return;
      g.save(); if (q.u < 1) { g.beginPath(); const X = lerp(-b.w / 2 - 20, b.w / 2 + 40, q.u); g.moveTo(-b.w, -h * 2); g.lineTo(X + 14, -h * 2); g.lineTo(X - 14, h * 2); g.lineTo(-b.w, h * 2); g.clip(); } g.save(); g.translate(0, 4.5); f.fill(g, q.hot ? '#7a120e' : N.side); g.restore(); g.translate(0, q.push * 4); f.fill(g, q.hot ? N.red : N.yellow); say(g, q, b.w - 34, h * 0.46, q.hot ? N.cream : N.ink); g.restore();
    } });
    const Y = B.Y = knob('yes'), Z = B.Z = knob('no'), X3 = B.X = knob('also'), seat = (q, b, o) => { q.x = b.x + b.w / 2; q.y = b.y + b.h / 2; T.button(q, { id: o.id, label: o.label || [q.text, q.n ? (q.plus ? 'plus ' : '') + q.n + ' candy' : '', q.sub || ''].filter(Boolean).join(', ').toLowerCase(), w: b.w, h: b.h + 4, tap: () => { if (o.tap) o.tap(); }, press: () => { q.push = 1; T.wake(); }, release: () => { q.push = 0; T.wake(); } }); };
    B.yes = (s, o = {}) => { if (!s) { Y.hide = true; T.unbutton(Y); T.wake(); return; } const on = o.on !== false, was = Y.on && !Y.hide; Object.assign(Y, { text: s, n: o.n || 0, plus: !!o.plus, on, quiet: !!o.asleep, hot: !!o.hot, hide: false }); seat(Y, seatOf('yes'), Object.assign({ id: 'ok' }, o)); if (!on && !o.asleep) Y.btn.setAttribute('aria-disabled', 'true'); if (on && !was) { Y.u = 0; T.play(100, (p) => { Y.u = p; }); T.play(260, (p) => { Y.size = 1 + 0.07 * hump(p); }); } else { Y.u = 1; T.wake(); } };
    B.no = (s, o = {}) => { if (!s) { Z.hide = true; T.unbutton(Z); T.wake(); return; } Object.assign(Z, { text: s, n: o.n || 0, plus: true, sub: o.sub || null, hide: false }); seat(Z, seatOf('no'), Object.assign({ id: 'pass' }, o)); T.wake(); };
    B.also = (s, o = {}) => { if (!s) { if (X3.hide) return; X3.hide = true; T.unbutton(X3); T.wake(); return; } Object.assign(X3, { text: s, n: o.n || 0, plus: !!o.plus, hide: false }); seat(X3, seatOf('also'), Object.assign({ id: 'also' }, o)); T.wake(); };
    B.nudge = () => { sfx('tap'); T.play(300, (p) => { Y.size = 1 + 0.09 * Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p); }); };
    /* one of them jumps: something has fallen in, or it is the one that is meant */
    B.jump = (q, h = 12) => T.play(260, (p) => { q.hop = h * hump(p); q.k = 1 + 0.12 * Math.sin(p * Math.PI * 2) * (1 - p); }).then(() => { q.hop = q.lifted ? 8 : 0; q.k = 1; T.wake(); });
    const warm = (k) => T.play(200, (p) => { B.hot[k] = 1 - p; });
    B.sweets = (n, from) => { const many = Math.min(Math.abs(n), 12), to = { x: L.candy.x + L.candy.w / 2, y: L.candy.y + 13 }; return Promise.all(Array.from({ length: many }, (_, i) => { const worth = Math.floor(n * (i + 1) / many) - Math.floor(n * i / many), a = { x: from.x + (hash('s' + i, 9) - 4) * (many > 3 ? 11 : 4), y: from.y + (hash('y' + i, 7) - 3) * (many > 3 ? 9 : 3) }, q = T.add({ x: a.x, y: a.y, z: 80 + i * 0.01, rot: i, hide: true, draw(g, q) { sweet(g, q.x, q.y, 40, q.rot); } }); return T.wait(i * 32).then(() => { q.hide = false; return T.play(230, (p) => { q.x = lerp(a.x, to.x, p); q.y = lerp(a.y, to.y, p * p) - 34 * hump(p); q.rot = i + p * 5; }); }).then(() => { T.remove(q); B.candy += worth; warm('candy'); sfx('candy_one', { step: i }); }); })); };
    B.pay = (n, to) => { const many = Math.min(n, 9), at = { x: L.candy.x + L.candy.w / 2, y: L.candy.y + 13 }; return Promise.all(Array.from({ length: many }, (_, i) => { const worth = Math.floor(n * (i + 1) / many) - Math.floor(n * i / many), q = T.add({ x: at.x, y: at.y, z: 80, rot: i, hide: true, draw(g, q) { sweet(g, q.x, q.y, 34, q.rot); } }); return T.wait(i * 28).then(() => { q.hide = false; B.candy -= worth; warm('candy'); sfx('candy_one', { vol: 0.5, step: many - i, pitch: -5 }); return T.play(210, (p) => { q.x = lerp(at.x, to.x, p); q.y = lerp(at.y, to.y, p) - 30 * hump(p); q.rot = i + p * 5; }); }).then(() => T.remove(q)); })); };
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
  /* picture on the left, name and sentence on the right, and nothing else. The words that matter are lettered in their own way (BT.Type.KEYS): what goes with what, everybody finds out for himself. In the corner only what grade it is going to be */
  function plan(s, w, o = {}) {
    const ps = o.ps || 104, x0 = 13 + ps + 13, tw = w - x0 - 15, g0 = P.ruler(); let nz = o.nz || 24, names = [s.name]; const one = wide(s.name, nz); if (one > tw) { if (nz * tw / one >= 19.5 || !/ /.test(s.name)) nz *= tw / one; else { const q = s.name.split(' '); let best = 1e9; for (let j = 1; j < q.length; j++) { const l = [q.slice(0, j).join(' '), q.slice(j).join(' ')], m = Math.max(wide(l[0], nz), wide(l[1], nz)); if (m < best) { best = m; names = l; } } nz = Math.min(nz, nz * tw / best) * 0.96; } }
    const f = P.flow(g0, s.text, 0, 0, tw, { size: o.size || 17, dry: true, known: s.known, was: s.was, now: s.now, lines: o.lines || 5, min: 15 }); f.gap = f.size * 1.17; const sign = s.to || s.foot ? 21 : 0, air = rarity(s) ? 9 : 5, tall = names.length * nz * 1.02 + air + f.n * f.gap + sign; return { ps, x0, tw, nz, names, f, sign, air, tall, need: Math.max(tall + 20, ps * 0.86 + 14) };
  }
  function sign(g, s, x, y) {      // written from the right edge
    if (s.foot) { text(g, s.foot, x, y - 5, 16, '#7b7083', 'right'); return; }
    if (s.to) { const c = N.blue; text(g, s.to, x, y - 6, 24, c, 'right'); x -= wide(s.to, 24) + 8; P.line(g, `${x - 16},${y - 5},2 ${x - 6},${y - 6},3.4 ${x},${y - 5.4},2`, N.ink); P.line(g, `${x - 6},${y - 11},1.6 ${x},${y - 5.4},3.6 ${x - 6},${y},1.6`, N.ink); x -= 22; text(g, s.from, x, y - 6, 19, '#7b7083', 'right'); return; }
  }
  /* a swipe of highlighter behind the name of a knickknack says how rare it is. Nothing else has one, and neither has a paper about a knickknack that is headed by something else */
  const rarity = (s) => { const t = s.of === 'trinket' || s.of === 'trophy' ? R.TRINKETS[s.id] : null; return t && s.name === curly(t.name) ? t.rarity : null; }, swipe = (g, str, x, y, z, rar) => { if (rar) BT.Skin.swipe(g, x, y - z * 0.3, wide(str, z), z * 1.12, rar, { seed: str }); }, marker = (g, s, x, y, z) => swipe(g, s.name, x, y, z, rarity(s));
  const SIDES = [['torn', 'torn', 'torn', 'torn'], ['torn', 'torn', 'torn', 'ring'], ['torn', 'torn', 'torn', 'torn']];
  /* s: about(...), m: plan(...), h: how high. -> how to make the sheet, and where the picture belongs, from the middle of it */
  function card(s, m, w, h, i = 0) {
    const y0 = (h - m.tall) / 2 + m.nz * 0.78, ty = y0 + (m.names.length - 1) * m.nz * 1.02 + m.air + m.f.size * 1.02, fl = { size: m.f.size, gap: m.f.gap, lines: m.f.n, known: s.known, was: s.was, now: s.now, blue: N.blue }, spots = P.flow(P.ruler(), s.text, m.x0, ty, m.tw + 1, Object.assign({ dry: true }, fl)).known.map((q) => ({ word: q.id, x: q.x, y: q.y, w: q.w, h: q.h }));
    return { key: [s.id, s.of, s.name, s.text, s.from, s.to, s.foot, i].join('|'), kind: 'corner', o: { seed: s.id + s.of, from: 1, side: SIDES[i % 3], holes: false, curl: false, margin: 24, wild: 3, line: Math.round(ty + 4.5), gap: m.f.gap, paint: (g) => { const rar = rarity(s); m.names.forEach((q, j) => swipe(g, q, m.x0, y0 + j * m.nz * 1.02, m.nz, rar)); m.names.forEach((q, j) => P.print(g, q, m.x0, y0 + j * m.nz * 1.02, m.nz, N.ink)); P.flow(g, s.text, m.x0, ty, m.tw + 1, Object.assign({}, fl, { color: N.ink, num: s.to && !s.was ? N.blue : undefined })); if (m.sign) sign(g, s, w - 14, h - 11); } },
      px: 13 + m.ps / 2 - w / 2, py: 0, ps: m.ps, spots };
  }
  /* it lies on the table. dark 0..1: night. q.show: seconds into what it does, or null */
  function scrap(D, s, c, sheet, x, y, o = {}) {
    const T = D.T, film = s.of === 'mark' ? UI.tiny(s.id) : null, secs = film ? film.secs : BT.Acts && BT.Acts.has(s.id) ? BT.Acts.secs(s.id) : 0;
    const q = T.add(Object.assign({ s, c, sheet, x, y, w: sheet && sheet.w, h: sheet && sheet.h, z: 10, rot: 0, k: 1, lift: 0, dark: 0, show: null, empty: false, draw(g, q) {
      const f = q.sheet && q.sheet.front; if (!f) return; if (q.fling) { P.act.flick(g, q.sheet, q.x, q.y, q.far || 0, { rot: q.rot, to: q.fling }); return; } if (q.ball !== undefined) { P.act.crumple(g, q.sheet, q.x, q.y, q.ball, { rot: q.rot }); return; } const how = { rot: q.rot, k: q.k, lift: q.lift }; if (q.dark < 1) { q.sheet.draw(g, q.x, q.y, how); top(g, q); } if (q.dark <= 0) return; if (!q.night) q.night = nightOf(q);
      g.globalAlpha = q.dark; q.sheet.front = q.night; q.sheet.draw(g, q.x, q.y, Object.assign(how, { shadow: q.dark >= 1 ? undefined : false })); q.sheet.front = f; g.globalAlpha = 1;
    }, free() { drop(q.night); if (q.sheet) q.sheet.free(); } }, o));
    const top = (g, q) => { if (q.empty) return; const k = q.k * (1 + q.lift * 0.035); g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(k, k); g.translate(c.px, c.py); face(g, q); g.restore(); }, face = (g, q) => { if (film && q.show !== null) { g.rotate(-0.03); film.draw(g, c.ps, q.show); } else pic(g, s.id, s.of, 0, 0, c.ps * (s.of === 'mark' ? 0.86 : 0.94), { act: q.show !== null && secs ? q.show / secs : undefined, pair: s.pair }); };
    const nightOf = (q) => { const f = q.sheet.front, m = q.sheet.m, d = q.sheet.D, cv = canvas(f.width, f.height), g = cv.getContext('2d'); g.drawImage(f, 0, 0); if (!q.empty) { g.setTransform(d, 0, 0, d, (m + q.w / 2 + c.px) * d, (m + q.h / 2 + c.py) * d); face(g, q); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#aba0c0'; g.fillRect(0, 0, f.width, f.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(f, 0, 0); return cv; };
    q.dusk = () => { q.night = nightOf(q); };
    /* from now on its picture belongs to the paper: whatever happens to one happens to the other */
    q.crush = () => { if (!q.empty) q.sheet.mark((g) => { g.translate(q.w / 2 + c.px, q.h / 2 + c.py); face(g, q); }); q.empty = true; q.dark = 0; q.ball = 0; };
    /* it does what it does, once */
    q.play = () => { if (!secs) return Promise.resolve(); const me = q.tok = {}; drop(q.night); q.night = null; sfx(film ? 'pencil_line' : 'card_hover', { secs: 0.2, vol: 0.6 });
      /* whoever wants nothing to move gets it as six still pictures, one after the other */
      if (calm() && film) return (async () => { for (let i = 0; i <= 6 && q.tok === me && !D.over; i++) { q.show = secs * [0.05, 0.3, 0.48, 0.62, 0.76, 0.9, 1][i]; T.wake(); await T.wait(i ? 330 : 250); } })();
      return T.play(secs * 1000, (p) => { if (q.tok === me) q.show = p * secs; }).then(() => { if (q.tok === me && !film) { q.show = null; T.wake(); } }); };
    q.still = () => { q.tok = null; q.show = null; drop(q.night); q.night = null; T.wake(); };
    q.spot = () => { const k = q.k * (1 + q.lift * 0.035); return { x: q.x + c.px * k, y: q.y + c.py * k, size: c.ps * 0.94 * k }; };
    /* what is written under the finger: a word that can be explained */
    q.under = (e) => { if (!e || !e.detail || !c.spots) return null; const [x, y] = T.spot(e), k = q.k * (1 + q.lift * 0.035), X = (x - q.x) / k + q.w / 2, Y = (y - q.y) / k + q.h / 2, far = (z) => Math.hypot(Math.max(z.x - X, 0, X - z.x - z.w), Math.max(z.y - Y, 0, Y - z.y - z.h) * 1.3), z = c.spots.reduce((a, b) => (!a || far(b) < far(a) ? b : a), null); return z && far(z) < 13 ? z : null; };
    return q;
  }
  /* something is in the air */
  function fly(D, s, a, b, ms = 260, o = {}) { const T = D.T, q = T.add({ x: a.x, y: a.y, z: 90, size: a.size, rot: 0, draw(g, q) { g.translate(q.x, q.y); g.rotate(q.rot); pic(g, s.id, s.of, 0, 0, q.size, { pair: s.pair }); } }), arc = o.arc === undefined ? 40 : o.arc; return T.play(ms, (p) => { const e = p * (0.35 + 0.65 * p); q.x = lerp(a.x, b.x, e); q.y = lerp(a.y, b.y, e) - arc * hump(p); q.size = lerp(a.size, b.size, smooth(0, 1, p)); q.rot = (o.spin || 0) * p; }).then(() => { T.remove(q); }); }

  // ================================================================ the desk
  /* black wood, one lamp: a slanted edge, hard as in the fight. Nothing is carved into it and nothing lies about */
  const ready = new Map(), take1 = (k) => { const v = ready.get(k); ready.delete(k); return v; };
  function backdrop(w, h, d, y0) {
    const cv = canvas(Math.round(w * d), Math.round(h * d)), g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); const jobs = cv.jobs = [], how = { seed: 4711, knots: [], pane: null, jobs }; g.fillStyle = N.ink; g.fillRect(0, 0, w, h); P.wood(g, w, h, Object.assign({ light: '#221d2c', ink: N.ink }, how));
    jobs.push(() => { g.save(); g.beginPath(); const p = Ink.sample(Ink.pts(`${w * 0.13},-20! ${w * 0.72},-20! ${w * 1.12},${y0 + 30}! ${-w * 0.16},${y0 + 30}!`), true, 6); p.forEach(([x, y], i) => { const X = x + Ink.noise1(y * 0.09, x > w / 2 ? 3 : 8) * 2.2; i ? g.lineTo(X, y) : g.moveTo(X, y); }); g.closePath(); g.clip(); g.fillStyle = N.wood; g.fill(); }); P.wood(g, w, h, Object.assign({ light: N.ink, ink: N.wood }, how)); jobs.push(() => { g.restore(); }); return cv;      // in small steps: whoever has time does them
  }
  function open(p, run, on, o = {}) {
    const D = { run, on: on || (() => {}), over: false, title: '', scraps: [], note: null, own: 'mine:' }, [st, sb] = safe(); let wd = null; D.st = st; D.sb = sb;
    const T = D.T = P.table(p, { alpha: !!o.alpha, back: (g) => { if (o.alpha) g.clearRect(0, 0, T.W, T.H); else if (wd) g.drawImage(wd, 0, 0, T.W, T.H); if (o.back) o.back(g, D); if (D.title) { const z = Math.min(D.low ? 25 : 30, 30 * (T.W - 40) / wide(D.title, 30)); const y = st + (D.low ? 23 : 33); if (o.alpha) for (let k = 0; k < 8; k++) text(g, D.title, 16 + 2.4 * Math.cos(k * Math.PI / 4), y + 2.4 * Math.sin(k * Math.PI / 4), z, N.ink); text(g, D.title, 16, y, z, N.cream); } },
      size: (t) => { if (D.T && o.again) { o.again(); return; } D.T = t; D.low = t.H < 700; if (!o.alpha) wd = take1(['wood', t.W, t.H, t.D].join()) || backdrop(t.W, t.H, t.D, t.H - sb - (t.H >= 740 ? 134 : 118)); if (wd && wd.jobs.length) { const go = () => { if (!wd || t.dead) return; const j = wd.jobs.shift(); if (j) { j(); t.wake(); t.wait(1).then(go); } }; go(); } }, free: () => { drop(wd); ready.forEach((v) => { if (v.free) v.free(); else drop(v); }); ready.clear(); } });
    D.low = T.H < 700; const B = D.B = bar(T, run, sb); D.top = st + (D.low ? 44 : 62); D.floor = B.y0 - (D.low ? 9 : 14); D.low = T.H < 700;
    D.say = (s) => { D.title = curly(s); T.wake(); UI.live(D.title); };
    /* one slip for everything that explains itself: what a word means, what something of yours does. It comes out of the strip and goes with the next touch */
    D.tell = (q) => {      // names: what it is about, one or two that are taped together. Two long ones stand below each other
      const old = D.note, w = T.W - 14, px = q.of ? 62 : 0, x0 = 18 + px + (px ? 8 : 0), N2 = q.names || [], low = N2.length > 1 && wide(q.name, 21) > w - x0 - 16 ? 24 : 0, known = W().known ? W().known(q.text) : [], f = P.flow(P.ruler(), curly(q.text), 0, 0, w - x0 - 16, { size: 17, gap: 19.5, dry: true, known, lines: 4 }), h = Math.round(Math.max(px ? 78 : 0, 36 + low + f.n * 19.5 + 13)); D.hush(); if (old && old.of === (q.key || q.name)) return;
      const sheet = P.make('corner', w, h, { seed: 'tell', from: 1, side: ['torn', 'torn', 'cut', 'torn'], holes: false, curl: false, line: 42 + low, gap: 19.5, now: true, paint: (g) => { let nx = x0, ny = 27; const put1 = (s, rar) => { swipe(g, s, nx, ny, 21, rar); P.print(g, s, nx, ny, 21, N.ink); nx += wide(s, 21); }; if (N2.length) N2.forEach((v, i) => { if (i) { put1(' and '); if (low) { nx = x0; ny += low; } } put1(v.name, rarity(v)); }); else put1(curly(q.name)); if (q.at) P.print(g, q.at, w - 18, 29, 23, N.blue, { align: 'right' }); P.flow(g, curly(q.text), x0, 50.5 + low, w - x0 - 16, { size: f.size, gap: 19.5, known, lines: 4 }); } });
      const n = D.note = T.add({ of: q.key || q.name, x: T.W / 2, y: B.y0 + h, z: 39, rot: -0.006, draw(g, n) { sheet.draw(g, n.x, n.y, { rot: n.rot, shadow: true }); if (q.of) { g.translate(n.x, n.y); g.rotate(n.rot); pic(g, q.id, q.of, 18 + px / 2 - w / 2, 0, px, { pair: q.pair }); } }, free: () => sheet.free() }); T.move(n, { y: B.y0 - h / 2 - 1 }, 130, outBack); sfx('paper_slide', { pitch: 3 }); UI.live(`${q.name}. ${q.text}`); T.button(n, { id: 'words', label: q.text, w, h, tap: () => D.hush() });
    };
    D.hush = () => { const n = D.note; if (!n) return; D.note = null; T.unbutton(n); T.move(n, { y: B.y0 + 80 }, 100, inCubic).then(() => { T.remove(n); n.free(); }); };
    D.explain = (z) => { const G = (W().glossary || {})[z.word]; if (!G) return; sfx('card_hover'); buzz(5); if (UI.meta) { const tips = UI.meta.get().tips || []; if (!tips.includes('words')) UI.meta.set({ tips: tips.concat('words') }); } D.tell({ name: G.name, text: G.say || G.text }); };
    /* small jobs, for whenever nothing moves: a picture that has been inked before anybody asks for it is there at once */
    D.soon = (jobs) => { const go = () => { if (D.over || !jobs.length) return; if (!T.moving) Ink.toil(jobs, 9); setTimeout(go, 24); }; setTimeout(go, 60); }; D.ink = (id, of, size) => [() => { const q = pid(id, of), E = extent(q); return BT.Icons.order(q, Math.min(size / E.w, size / E.h) * T.D, { palette: 'color' }); }];
    D.shake = (s) => D.B.slots.filter((z) => z.ids && z.of === s.of && z.awake).forEach((v, i) => T.wait(i * 25).then(() => B.jump(v, 8)));
    /* something of yours is touched, and nothing else is going on */
    D.mine = (q) => { const s = q.ids.map((id) => about(run, id, q.of, q.of === 'trinket' ? R.grade(run, id) : undefined)); B.jump(q, 7); const n = q.of === 'mark' ? run.marks.filter((k) => k === q.ids[0]).length : 1; D.tell({ key: q.of + q.i, id: s[0].id, of: q.of, pair: q.ids[1], at: s.length < 2 && s[0].at, names: s, name: s.map((a) => a.name).join(' and '), text: s.map((a) => a.text).join(' ') + (n > 1 && q.ids[0] !== 'x' ? ' ' + word('ntimes', { n }) : '') }); };
    /* a tap on nothing hurries whatever is still moving */
    p.addEventListener('pointerdown', (e) => { if (D.over || (e.target.closest('button') && !T.moving)) return; const me = D.haste = {}; T.rate = 3; T.wait(1500).then(() => { if (D.haste === me) T.rate = 1; }); });
    D.done = () => { D.over = true; T.free(); }; return D;
  }
  /* UI.ask hangs the panel in the page only after it has been filled, and a desk needs to know how big it is. A phone that is turned gives another one: `run` knows how far we were */
  const screen = (o, make) => ask(Object.assign({ full: true, cls: 'desk' }, o), (p, done) => {
    let D = null, t = 0, over = false; const again = () => { clearTimeout(t); t = setTimeout(() => { if (over || !p.isConnected) return; if (D) D.done(); go(); }, 160); }, go = () => { make(p, (v) => { over = true; const d = D; done(v); setTimeout(() => d.done(), 200); }, (run, on, more) => (D = open(p, run, on, Object.assign({ again }, more)))); }; Promise.resolve().then(go);
  });

  /* moves a scrap, and forgets the way it was on before */
  const glide = (T, q, to, ms, ease = outCubic) => { const me = q.way = {}, a = {}; for (const k in to) a[k] = q[k]; return T.play(ms, (p) => { if (q.way !== me) return; const e = ease(p); for (const k in to) q[k] = k === 'dark' ? clamp(lerp(a[k], to[k], Math.min(1, p * 1.4))) : lerp(a[k], to[k], e); }); };
  /* where three of them lie, all of the same height, for a desk of this size. As large as there is room */
  function layOut(D, run, lot, list) {
    const n = list.length, w = Math.min(D.T.W - 30, 440), gap = D.low ? 8 : 13, room = D.floor - D.top, most = Math.floor((room - gap * (n - 1)) / n); let m, h, o;
    for (o of D.low ? [{ ps: 100, size: 17, nz: 23 }, { ps: 88, size: 16.5, nz: 21 }, { ps: 78, size: 16, nz: 20 }] : [{ ps: 132, size: 19, nz: 27 }, { ps: 118, size: 18, nz: 25 }, { ps: 100, size: 17, nz: 23 }, { ps: 86, size: 16, nz: 21 }]) { m = list.map((s) => plan(s, w, o)); h = Math.max(...m.map((q) => q.need)); if (h <= most) break; }
    h = Math.round(clamp(h, 0, Math.max(most, 0))); h = Math.min(most, Math.max(h, D.low ? 0 : 158)); const top = D.top + (room - n * h - gap * (n - 1)) * 0.42; return { w, h, m, o, ys: list.map((_, i) => top + h / 2 + i * (h + gap)) };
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
  /* one of these. Touched, it is lit and shows what it does, the others go to night, and below one sees where it is going to be. The yellow button takes it */
  async function pick(D, lot) {
    const { T, B, run } = D, of = lot.of, L = lot.ids.map((id) => about(run, id, of)), G = layOut(D, run, lot, L), marks = of === 'mark'; let cur = null, out = null, busy = false, born = -1e9, finish; const end = new Promise((ok) => { finish = ok; });
    B.sync(marks ? 'marks' : 'case'); D.say(titles(lot)); const plainTap = () => B.buttons((q) => { if (!busy) D.mine(q); });
    const scraps = D.scraps = L.map((s, i) => { const c = card(s, G.m[i], G.w, G.h, i); return scrap(D, s, c, null, T.W / 2 + [-2, 3, -1][i % 3], T.H + G.h, { w: G.w, h: G.h, rot: [-0.007, 0.008, -0.005][i % 3], home: { y: G.ys[i], rot: [-0.007, 0.008, -0.005][i % 3] }, i }); });
    /* nothing chosen yet: whoever presses the dark button is shown what to touch */
    B.yes(word('yes'), { on: false, tap: () => { if (cur || busy) return; sfx('tap'); scraps.forEach((q, i) => T.wait(i * 40).then(() => { if (cur) return; T.play(220, (p) => { if (!cur) q.k = 1 + 0.025 * hump(p); }); })); } }); B.no(word('no'), { n: lot.pass || 1, id: 'pass', tap: leave }); B.also(null); plainTap();
    scraps.forEach((q, i) => T.wait(1 + i * 45).then(() => { q.sheet = paperOf(q.c, G.w, G.h); return glide(T, q, { y: q.home.y }, 190, outBack); }).then(() => { sfx('paper_land', { pitch: 2 - i }); if (!busy) T.button(q, { id: q.s.id, label: `${q.s.name}. ${q.s.plain || q.s.text}`, first: i === 0, pressed: false, w: q.w, h: q.h + 6, tap: (e) => lift(q, e), press: () => { if (cur !== q) { q.k = (cur ? 0.97 : 1) * 0.985; T.wake(); } }, release: () => { if (cur !== q) { q.k = cur ? 0.97 : 1; T.wake(); } } }); }));
    D.soon(L.flatMap((s) => (marks ? [() => { UI.tiny(s.id); }] : [])).concat(scraps.map((q) => () => { if (q.sheet && q.sheet.front && !q.night && q !== cur && !busy) q.dusk(); })));
    if (scraps.length < 2) T.wait(lot.why === 'timmy' ? 500 : 330).then(() => { if (cur || busy) return; born = performance.now(); lift(scraps[0]); });      // there is only the one: it is chosen already. But a thumb that is still tapping has to see it first

    function lift(q, e) {
      if (busy) return; const z = cur === q ? q.under(e) : null; if (z) { D.explain(z); return; } D.hush(); if (cur === q) { q.play(); if (B.Y.on) B.nudge(); return; }
      cur = q; out = null; sfx('paper_lift'); buzz(5);
      scraps.forEach((v) => { const on = v === q; v.z = on ? 25 : 10; if (v.btn) v.btn.setAttribute('aria-pressed', on); if (!on) v.still(); glide(T, v, { k: on ? 1.025 : 0.97, lift: on ? 1 : 0, rot: on ? 0 : v.home.rot, dark: on ? 0 : 1, y: v.home.y + (v.i < q.i ? -4 : v.i > q.i ? 5 : 0) }, on ? 150 : 140, on ? outBack : outCubic); }); offer(); q.play(); UI.live(`${q.s.name}. ${q.s.plain || q.s.text}`);
    }
    /* no room, and a roll of tape in the bag: two of yours can share a slot */
    async function join() { if (busy) return; busy = true; D.hush(); await taping(D); busy = false; if (D.over) return; out = null; scraps.forEach(anew); offer(); }
    /* somebody has sold in there what this one was going to make better: then it is one more like any other, and its paper says so. It keeps its size, the others lie where they lie */
    function anew(q) {
      const s = about(run, q.s.id, of), other = s.text !== q.s.text || s.to !== q.s.to; Object.assign(q.s, { at: undefined }, s); if (!other) return;
      Object.assign(q.c, card(q.s, plan(q.s, G.w, G.o), G.w, G.h, q.i)); if (q.sheet) q.sheet.free(); q.sheet = paperOf(q.c, G.w, G.h); drop(q.night); q.night = null; if (q.btn) q.btn.setAttribute('aria-label', `${q.s.name}. ${q.s.text}`);
    }
    function offer() {
      const s = cur.s; B.also(s.how === 'full' && s.of === 'trinket' && canTape(run) ? word('tapeTwo') : null, { id: 'tape', tap: join }); B.no(word('no'), { n: lot.pass || 1, id: 'pass', tap: leave }); const z = aim(D, s, out, (i) => { if (busy) return; out = i; sfx('card_hover'); buzz(5); offer(); D.mine(B.slots[i]); }, (v) => { if (!busy) D.mine(v); }); if (s.how === 'best') { B.yes(word('trade'), { n: Math.max(1, R.priceOf(run, s.id)), plus: true, tap: take }); return; }
      if (s.how === 'full' && !z) B.yes(word('which'), { on: false, asleep: true, id: 'which', tap: () => D.shake(s) }); else if (z) B.yes(word('swap'), { n: z.tag, plus: true, tap: take }); else B.yes(word(s.how === 'better' ? 'better' : 'yes', { grade: s.to }), { tap: take });
    }
    /* what nobody wants is crumpled up, picture and all, and flicked off the desk: one to this side, the next to the other */
    const away = (list) => list.map((v, j) => {
      T.unbutton(v); v.still(); const d = (v.i + (cur ? cur.i : 0)) % 2 ? 1 : -1, end = () => { T.remove(v); v.free(); }; if (!v.sheet || !v.sheet.front || calm()) return glide(T, v, { x: v.x + d * T.W * 1.1, rot: d * 0.25 }, 170 + j * 30, inCubic).then(end);
      return glide(T, v, { dark: 0, k: 1, lift: 0.4 }, 60 + j * 90).then(() => { v.crush(); sfx('crumple', { vol: 0.75, pitch: d * 2, pan: d * 0.3 }); buzz(8); return T.play(P.TIME.crumple * 1.15, (p) => { v.ball = p; }); })
        .then(() => T.wait(50)).then(() => { sfx('paper_flick', { pan: d * 0.5, pitch: d }); v.fling = [d * (T.W * 0.5 + 90 + 40 * v.i), -150 - 60 * v.i]; return T.play(P.TIME.flick * 1.3, (p) => { v.far = p; }); }).then(end);
    });
    async function take() {
      if (busy || !cur || performance.now() - born < 450) return; const q = cur, s = q.s, S = B.slots, full = s.how === 'full', z = full && out !== null ? S[out] : null, i0 = out; if (full && !z) return; const had = run.marks.slice(), a = q.spot(), from = z ? B.place(i0, z.ids[0]) : null;
      const ev = R.take(run, s.id, z ? { out: s.of === 'contraband' ? i0 - B.pocket : z.ids[0] } : undefined); if (R.lot(run) === lot) { sfx('deny'); return; } busy = true; T.rate = 1; D.on(ev); sfx('card_pick'); buzz([10, 40, 10]); D.hush(); B.also(null); B.yes(null); B.no(null); S.forEach((v) => T.unbutton(v));
      q.empty = true; q.still(); const going = away(scraps.filter((v) => v !== q)); T.unbutton(q); q.z = 30; going.push(glide(T, q, { y: T.H + q.h, rot: 0.12 }, 230, inCubic).then(() => { T.remove(q); q.free(); }));
      if (s.how === 'best') { await B.sweets(Math.max(1, ev.filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0)), a); await Promise.all(going); finish(); return; }
      if (z) { z.away = true; z.tag = null; sfx('sell', { step: 2 }); fly(D, { id: z.ids[0], of: z.of, pair: z.ids[1] }, from, { x: T.W + 50, y: from.y - 190, size: from.size * 1.3 }, 330, { spin: 3, arc: 60 }); const n = ev.filter((e) => e.t === 'candy').reduce((k, e) => k + e.delta, 0); if (n > 0) T.wait(130).then(() => B.sweets(n, { x: T.W - 24, y: B.y0 - 90 })); }
      /* what comes lies down in the place of what goes. A mark: where the first plain one was */
      const i = marks ? Math.max(0, run.marks.findIndex((k, j) => k !== had[j])) : s.of === 'contraband' ? B.pocket + run.pockets.length - 1 : R.spots(run).findIndex((v) => v && v.ids && v.ids.includes(s.id)), plainX = marks && had[i] === 'x';
      await fly(D, s, a, B.place(Math.min(i, S.length - 1), s.id), 250, { arc: 46, spin: 0 }); if (plainX) { const p = B.at(i), f = T.add({ x: p.x, y: p.y, z: 60, r: 0, s: 1, draw(g, f) { g.translate(f.x, f.y); g.rotate(f.r); cardOf(g, 'x', 0, 0, 34 * f.s, 40 * f.s, i, N.grey, null, N.ink); } }); T.play(260, (u) => { f.x = p.x - 70 * u; f.y = p.y - 70 * u + 190 * u * u; f.r = -2.4 * u; }).then(() => T.remove(f)); }
      B.sync(); const v = B.slots[i] || B.slots[0]; v.awake = true; sfx(s.how === 'better' ? 'melt' : s.of === 'contraband' ? 'pocket_get' : 'case_in', { step: 1 }); buzz(12); B.jump(v, 13); await Promise.all(going.concat(T.wait(230))); v.awake = false; finish();
    }
    async function leave() { if (busy) return; busy = true; D.hush(); const n = lot.pass || 1, a = { x: B.L.no.x + B.L.no.w / 2, y: B.L.no.y + 10 }, ev = R.pass(run); D.on(ev); B.also(null); B.yes(null); B.no(null); B.slots.forEach((z) => T.unbutton(z)); await Promise.all([B.sweets(n, a), ...away(scraps)]); finish(); }
    await end; D.scraps = []; D.title = '';
  }
  /* one thing that is no choice: a strip of tape, or candy where there is nothing else */
  async function only(D, s, buttons) {
    const { T } = D, w = Math.min(T.W - 22, 440), m = plan(s, w, D.low ? { ps: 118, size: 18, nz: 26 } : { ps: 144, size: 20, nz: 31 }), h = Math.max(m.need, D.low ? 140 : 176), c = card(s, m, w, h, 1), q = scrap(D, s, c, paperOf(c, w, h), T.W / 2, T.H + h, { rot: -0.008 }); let ok; const end = new Promise((r) => { ok = r; }); T.button(q, { id: s.id, label: `${s.name}. ${s.plain || s.text}`, w, h, tap: () => D.B.nudge() });
    buttons(ok, q); await glide(T, q, { y: lerp(D.top + h / 2, D.floor - h / 2, 0.36) }, 200, outBack); sfx('paper_land'); const v = await end; D.B.yes(null); D.B.no(null); T.unbutton(q); await glide(T, q, { y: T.H + h, rot: 0.1 }, 190, inCubic); T.remove(q); q.free(); return v;
  }
  /* the bag, with the roll in your hand. One can sell and eat in there as well, and the strip only knows what it is told: so it is told */
  async function taping(D) { const { B, run } = D, candy = run.candy, hearts = run.hearts; await UI.case(run, { on: D.on, tape: true }); B.candy += run.candy - candy; B.hearts += run.hearts - hearts; B.sync('case'); }
  const canTape = (run) => { const l = R.spots(run).filter((q) => q && q.ids && q.ids.length === 1).map((q) => q.ids[0]); return run.tape > 0 && l.some((a) => l.some((b) => a !== b && R.canTape(run, a, b))); };

  UI.desk = (run, o = {}) => screen({ label: 'Your desk' }, async (p, done, lay) => {
    const D = lay(run, o.on), { T, B } = D, sum = (k) => run.desk.filter((q) => q.kind === k).reduce((n, q) => n + q.n, 0), nC = sum('candy'), nH = sum('hearts'), top = { x: T.W / 2, y: D.st + 40 }; B.candy = Math.max(0, run.candy - nC); B.hearts = Math.max(0, run.hearts - nH); B.sync((run.desk.find((q) => q.kind === 'pick') || {}).of === 'mark' ? 'marks' : 'case');
    /* everything of this is booked already or is booked by R.take. Candy and hearts fall in by themselves while the paper lands. If there is nothing else, they are what there is */
    const loose = () => { while (!D.over && R.phase(run) === 'desk' && /candy|hearts/.test(R.lot(run).kind)) D.on(R.take(run)); }, more = run.desk.some((q) => !/candy|hearts/.test(q.kind)), rain = () => Promise.all([nC && more ? B.sweets(nC, top) : null, nH ? B.heal(nH, { x: T.W / 2, y: D.st + 60 }) : null]); loose(); let falling = T.wait(more ? 160 : 0).then(rain);
    if (!more && nC) { const w = (W().desk || {}).candy || ['{n} candy', ['']], s = { id: 'candy', of: 'candy', name: put(w[0], { n: nC }), text: curly(w[1][(run.seed + run.period + nC) % w[1].length]), known: [] }; await only(D, s, (ok, q) => B.yes(word('yes'), { tap: () => { falling = falling.then(() => B.sweets(nC, q.spot())); q.empty = true; ok(); } })); }
    while (!D.over && R.phase(run) === 'desk') {
      const lot = R.lot(run); if (lot.kind === 'pick') { await pick(D, lot); continue; } 
      /* the shoebox: this is what is in there now. It lies in its slot already */
      if (lot.kind === 'box' && run.trinkets.includes(lot.id)) { const w = (W().desk || {})[lot.was ? 'boxNew' : 'box'] || [''], s = about(run, lot.id, 'trinket', R.grade(run, lot.id)); s.foot = ((W().desk || {}).boxFoot || [''])[0]; D.say(put(w[0], { was: lot.was ? thingOf(lot.was, 'trinket').name : '' })); B.wake((q) => q.box); await only(D, s, (ok) => B.yes(word('got'), { id: 'ok', tap: () => ok() })); const q = B.slots.find((v) => v.box); if (q) B.jump(q, 13); D.title = ''; B.wake(() => false); D.on(R.take(run)); continue; }
      if (lot.kind !== 'tape') { D.on(R.take(run)); continue; }
      const can = canTape(run), s = about(run, 'tape', 'tape'), v = await only(D, s, (ok) => { if (can) B.no(word('later'), { id: 'ok', tap: () => ok('later') }); B.yes(word(can ? 'tapeTwo' : 'yes'), { id: can ? 'tape' : 'ok', tap: () => ok(can ? 'now' : 'later') }); }); D.on(R.take(run)); if (v === 'now') await taping(D);
    }
    await falling; await T.wait(60); done(true);
  });

  /* the strip along the lower edge, painted where nobody sees it: its letters and its sleeping pictures are stored then. on(fn): a job that paints something there; knob: one of its buttons */
  function dummy(run) {
    const v = BT.Stage.ui, D = P.dpr(), never = () => new Promise(() => {}), nil = canvas(1, 1).getContext('2d'), T = { W: v.W, H: v.H, D, add: (q) => q, remove() {}, button() {}, unbutton() {}, wake() {}, play: never, wait: never }, B = bar(T, run, safe()[1]), on = (f) => () => { nil.setTransform(D, 0, 0, D, 0, 0); nil.save(); f(nil); nil.restore(); };
    return { B, T, on, knob: (q, o) => on((g) => { B.X.hide = true; Object.assign(B[q], { sub: null, n: 0, plus: q === 'Z', on: true, quiet: false, u: 1, hide: false }, o); B[q].draw(g, B[q]); }), end: () => { drop(nil.canvas); } };
  }
  /* a list of small jobs that paint the next desk before anybody looks at it, for whoever has a second to spare. Calling it twice does no harm */
  UI.desk.ahead = (run) => {
    const v = BT.Stage && BT.Stage.ui; if (!v || R.phase(run) !== 'desk') return []; const [st, sb] = safe(), d = P.dpr(), key = ['wood', v.W, v.H, d].join(), lot = run.desk.find((q) => q.kind === 'pick'), jobs = [() => { if (!ready.has(key)) ready.set(key, backdrop(v.W, v.H, d, v.H - sb - (v.H >= 740 ? 134 : 118))); return ready.get(key).jobs.splice(0); }];
    if (!lot) return jobs; lot.ids.forEach((id) => jobs.push(lot.of === 'mark' ? () => { UI.tiny(id); } : () => { const q = pid(id, lot.of), E = extent(q), z = (v.H < 700 ? 94 : 124) * Math.min(1 / E.w, 1 / E.h); return BT.Icons.order(q, z * d, { palette: 'color' }); }));
    /* the papers themselves, lying as they are going to lie, and the strip below them */
    const { B, T, on, knob, end } = dummy(run), low = v.H < 700, L = lot.ids.map((id) => about(run, id, lot.of)), G = layOut({ T, low, top: st + (low ? 44 : 62), floor: B.y0 - (low ? 9 : 14) }, run, lot, L), sum = run.desk.filter((q) => q.kind === 'candy').reduce((n, q) => n + q.n, 0); B.candy = Math.max(0, run.candy - sum); B.sync(lot.of === 'mark' ? 'marks' : 'case');
    L.forEach((s, i) => { const c = card(s, G.m[i], G.w, G.h, i), k = sheetKey(c, G.w, G.h); jobs.push(() => (ready.has(k) ? null : P.order(c.kind, G.w, G.h, c.o, (sheet) => { if (ready.has(k)) sheet.free(); else ready.set(k, sheet); }))); });
    const head = curly(titles(lot)), z = Math.min(low ? 25 : 30, 30 * (T.W - 40) / wide(head, 30)), digits = [...new Set(Array.from({ length: Math.min(sum, 30) + 1 }, (_, i) => String(B.candy + i)).join(''))].join('');
    return jobs.concat(on((g) => text(g, head, 16, 0, z, N.cream)), sum ? [20, 21, 22].map((k) => on((g) => text(g, digits, 0, 0, k, N.cream))).concat(on((g) => text(g, digits, 0, 0, 19, '#cfc5cd'))) : [], B.jobs().map(on), [knob('Y', { text: word('yes'), on: false }), knob('Y', { text: word('yes') }), knob('Z', { text: word('no'), n: lot.pass || 1 }), end]);
  };
  /* the same for the strip under Eddie, which lies there as soon as his coat is open (src/cine/stall.js, ahead), and for what he hangs out, as large as it is on the scrap. v: R.stall.view */
  const nightAhead = (run, v) => {
    const { B, on, knob, end } = dummy(run), C = W().counter || {}, open = v.wares.filter((w) => w && !w.sold), size = BT.Stage.ui.H < 700 ? 111 : 145, big = (id, of) => () => { const q = pid(id, of), E = extent(q); return BT.Icons.order(q, Math.min(size / E.w, size / E.h) * P.dpr(), { palette: 'color' }); }; B.sync('case');
    return [...B.jobs().map(on), knob('Z', { text: String(C.out || 'FLUSH'), sub: String(C.outSub || 'and out') }), ...[...new Set(open.filter((w) => w.can).map((w) => w.price))].map((n) => knob('Y', { text: String(C.buy || 'BUY'), n })), ...open.filter((w) => w.kind !== 'mark' && w.kind !== 'tape').map((w) => big(w.id, w.kind)), end];
  };
  UI.night = { ahead: nightAhead, N, sign, marker, SLEEP, FAINT, SAY, word, screen, open, bar, slab, about, plan, card, paperOf, scrap, fly, glide, pic, fit, sweet, heart, roll, halo, text, wide, cardOf, raised, aim, layOut, only, canTape, GRADES, textOf, thingOf, curly, put, once };
})(window.BT = window.BT || {});

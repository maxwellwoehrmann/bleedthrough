/* TIC TAC GO — BT.UI.tutor: whoever explains something. One strip of paper, eight words at most, and one arrow.

   There are seven things to know (NOTES), and nobody is told what he is about to find out by himself: every one waits for its moment (when) and then a little longer (wait). Whoever does it in that time never hears of it,
   and what has been said or done once does not come back in this life (UI.meta: notes). Nothing is forced: any legal move is a right one, and a note is gone as soon as somebody touches anything.

     UI.tutor.draw(g, dt, run, on, pen)     once a frame, on top of everything. on: it is your turn, nothing moves, no finger is down. pen: what lies on the page in pencil, { r, c, run: the day as it would be, red, go, hold }, or null (src/game.js). The rest can be read in the run
     UI.tutor.active                   a note is there            UI.tutor.hand(g, x, y, t)     the arrow alone, somewhere else: tap here (src/cine/endings.js)
     UI.kinder(kept) -> run            Timmy's desk, a few years ago: a run of its own (run.toy), a new one or the one that was put down. R.startFight comes next. How he brings the six up is in src/rules/detention.js
     UI.kinder.over(won) -> gift       it is behind you: { line: what he says, lot: what he leaves on your desk }, or nothing for whoever has walked out

   The strip lies along the far edge of the page, where no square is, and points at a square, or at something in the panel. Across there is no such edge: it lies at the foot of the window through which one sees them, beside the page, and the
   arrow still goes to the thing itself. */
(function (BT) {
  'use strict';
  const UI = BT.UI, R = BT.Rules, { form, clamp, outBack } = BT.Ink, Stage = BT.Stage, C = BT.Light.C, calm = () => !!Stage.calm, sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); };

  // ================================================================ what there is to say, and when
  const open = (D) => D.cells.filter((c) => !c.m && !c.shut), red = (D) => D.plan.map((i) => D.cells[i]).find((c) => !c.m && !c.shut);
  /* what an X on this square would light: how many lines, and is the paper under them soaked? */
  function lights(run, c) { const D = run.duel, T = R.geo(D.size.rows, D.size.cols).thru[c.i].filter((t) => t.every((i) => i === c.i || D.cells[i].m === 'X')); return { n: T.length, wet: T.some((t) => t.some((i) => D.cells[i].soak > 0)) }; }
  /* the best square for the next X: what lights most, or else where most lines can still come from */
  function best(run, sure) {
    const D = run.duel, G = R.geo(D.size.rows, D.size.cols), v = (c) => G.thru[c.i].reduce((n, t) => (t.some((i) => D.cells[i].m === 'O') ? n : n + [1, 6, 60][t.filter((i) => D.cells[i].m === 'X').length]), 0), q = open(D).map((c) => ({ c, v: v(c) })).sort((a, b) => b.v - a.v)[0];
    return q && (!sure || q.v >= 60) ? q.c : null;
  }
  /* id, when(D, run, pen) -> what it is about: { r, c }, or a name Hud.spot knows. wait: seconds that somebody may take to find it out. The first one that is true has the word. The words themselves stand in src/rules/words.js (tips)
     As soon as an X lies there in pencil D and run are what would be if it were written, because that is what the panel shows as well. asks: then it is GO! or HOLD */
  const asks = (D, pen) => D.choosing || !!(pen && pen.hold), NOTES = [
    { id: 'red', wait: 0.7, when: (D, run, pen) => !D.choosing && !(pen ? pen.go : D.left < 1) && red(D) },
    { id: 'pen', wait: 0.5, text: (pen) => (pen.go ? 'both' : 'pen'), when: (D, run, pen) => pen && (!pen.go || knows('go')) && (pen.go ? 'go' : 'hold') },
    { id: 'press', wait: 0.5, when: (D, run, pen) => asks(D, pen) && (knows('go') || D.lit.length > 1) && 'press' },
    { id: 'go', wait: 0.6, when: (D) => D.lit.length > 0 && 'go' },
    { id: 'hold', wait: 0.5, when: (D, run, pen) => asks(D, pen) && D.lit.length < 2 && !red(D) && open(D).some((c) => lights(run, c).n) && 'hold' },
    { id: 'soak', wait: 0.9, when: (D, run, pen) => { const L = pen || D.choosing || !D.left ? [] : open(D).map((c) => ({ c, q: lights(run, c) })).filter((o) => o.q.n && o.q.wet).sort((a, b) => b.q.n - a.q.n); return L.length > 0 && L[0].c; } },
    { id: 'write', wait: 1.1, when: (D, run, pen) => !pen && !D.choosing && D.left > 0 && D.turn < 3 && best(run) },
  ];
  /* in Kindergarten everybody starts from nothing, however often he has been there */
  let toy = null, mine = null; const learnt = () => mine || (mine = new Set(UI.meta.get().notes || [])), knows = (id) => (toy ? toy.has(id) : learnt().has(id) || learnt().has('all'));
  function learn(...ids) { const S = toy || learnt(), fresh = ids.filter((id) => !S.has(id)); if (!fresh.length) return; fresh.forEach((id) => S.add(id)); if (!toy) UI.meta.set({ notes: [...S] }); }

  // ================================================================ whose turn is it to speak
  /* now: { id, text, at, t: since it came, out: since it went }. next: the idea that is waiting for its moment, and for how long already */
  let now = null, next = { id: null, t: 0, ask: 0, q: null }, taps = -1;      // taps: how many had been written when the one in pencil came
  function choose(run, pen) {
    let D = run.duel; if (taps >= 0 && run.taps > taps) learn('write', 'pen'); taps = pen ? run.taps : -1; if (D.goes) learn('go', 'write'); if (D.held) learn('hold'); if (run.stats.covered && !(now && now.id === 'red')) learn('red'); if (D.foe.boss && D.turn < 2) return null;      // a boss has only just come in: nobody else talks now
    if (pen) { run = pen.run; D = run.duel; } for (const n of NOTES) { if (knows(n.id)) continue; const at = n.when(D, run, pen); if (at) return { n, at: at.r === undefined ? at : { r: at.r, c: at.c }, text: n.text ? n.text(pen) : n.id }; } return null;
  }
  function away() { if (!now || now.out !== undefined) return; if (now.t > 0.5) learn(now.id); now.out = 0; }
  function step(dt, run, on, pen) {
    if (now) { now.t += dt; if (now.out !== undefined && (now.out += dt) > 0.12) now = null; } if (!on || !run || !run.duel) { next.id = next.q = null; next.ask = 0; away(); return; }
    if (now) return; if ((next.ask -= dt) <= 0) { next.ask = 0.4; next.q = choose(run, pen); }      // nothing on the page moves: twice a second is often enough
    const q = next.q; if (!q) { next.id = null; return; } if (next.id !== q.n.id) { next.id = q.n.id; next.t = 0; } if ((next.t += dt) < q.n.wait) return;
    const W = R.WORDS; now = { id: q.n.id, at: q.at, t: 0, text: W.curly(W.tips[q.text] || '') }; if (now.text) UI.live(now.text); sfx('card_hover', { vol: 0.7 });
  }

  // ================================================================ the strip and the arrow
  const sheets = new Map(), DART = [[0, 0], [25, 29], [10, 27], [11.5, 70], [-10.5, 71], [-9.5, 27], [-25, 30]], trace = (g, dx, dy) => { g.beginPath(); DART.forEach(([x, y]) => g.lineTo(x + dx, y + dy)); g.closePath(); };
  /* its tip is 0,0 and the rest hangs down from it. It is yours, so it is blue, and it is cut out of paper, so that it can be seen on everything */
  function arrow(g, x, y, a, z = 1) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.lineJoin = 'miter'; g.miterLimit = 3; const s = Math.cos(a), t = Math.sin(a), dx = (1.6 * s + 3 * t), dy = (3 * s - 1.6 * t);      // the shadow falls down on the glass, however it is turned
    g.strokeStyle = C.cream; g.lineWidth = 11; trace(g, dx * 0.6, dy * 0.6); g.stroke(); g.strokeStyle = g.fillStyle = C.ink; g.lineWidth = 3.4; trace(g, dx, dy); g.stroke(); g.fill(); trace(g, 0, 0); g.stroke(); g.fillStyle = C.blue; g.fill(); g.restore();
  }
  /* across: how wide the strip can be, where it lies, and its words in one line, or in two if they would become too small */
  function beside(g, v, z) {
    const a = (v.flip ? v.safe.right : v.safe.left) + 8 * z, most = v.hero[2] - a - 12 * z, z0 = (v.short ? 21 : 26) * z, wide = (q) => g.measureText(q).width; g.font = `${z0}px Thick`; let L = [now.text]; if (wide(now.text) > most - 26 * z) { const W = now.text.split(' '), all = W.map((_, i) => [W.slice(0, i).join(' '), W.slice(i).join(' ')]).slice(1); L = all.sort((p, q) => Math.max(...p.map(wide)) - Math.max(...q.map(wide)))[0]; }
    const m = Math.max(...L.map(wide)), k = Math.min(1, (most - 26 * z) / m), w = Math.min(most, m * k + 40 * z), h = (L.length > 1 ? 34 : 20) * z + z0 * k * 1.06 * L.length - (L.length > 1 ? 14 : 0) * z; return { L, k, z0: z0 * k, w, h, x: v.flip ? v.W - a - w - (most - w) / 2 : a + (most - w) / 2, y: v.foot - h - 8 * z };
  }
  function paint(g) {
    const v = Stage.view, z = v.z || 1, sq = now.at.r !== undefined, q = sq ? BT.Board.at(now.at.r, now.at.c) : BT.Hud.spot(now.at); if (!q) return;
    const u = calm() ? 1 : outBack(clamp(now.t / 0.15)) * (now.out === undefined ? 1 : 1 - clamp(now.out / 0.1)), B = v.side && now.text ? beside(g, v, z) : null, beat = calm() ? 4 : 11 * Math.max(0, Math.sin(now.t * 5.2 - 1)) + (1 - u) * 46, h = B ? B.h : 46 * z, w = B ? B.w : Math.min(v.W - 20 * z, 420 * z), x = B ? B.x : (v.W - w) / 2, y = B ? B.y : v.desk - h - 2 * z;
    /* it comes from above, and from below in the first row and at HOLD, where something is written above. Across there is no room below HOLD, and on a phone the buttons stand one above the other: there it comes from the page. Beside PRESS stands INK, so it squeezes in above */
    const up = sq ? now.at.r > 0 : v.side || now.at !== 'hold', in1 = v.flip ? -1 : 1, [tx, ty, dx, dy] = !sq && v.short && now.at !== 'press' ? [q.x - in1 * (q.w / 2 - 5 * z), q.y, -70 * in1, -16] : [q.x, sq ? q.y + (up ? -0.3 : 0.3) * q.size : q.y + (up ? 8 * z - q.h / 2 : q.h / 2 - 7 * z), clamp(v.cx - q.x, -40, 40) * 0.5, up ? -70 : 70], a = Math.atan2(dy, dx);
    if (u > 0.05) arrow(g, tx + Math.cos(a) * beat, ty + Math.sin(a) * beat, a - Math.PI / 2, v.short && now.at === 'press' ? z * 0.72 : z); if (!now.text) return;
    const key = Math.round(w) + 'x' + Math.round(h); let f = sheets.get(key); if (!f) sheets.set(key, (f = form(`1,1! ${w * 0.5},-1 ${w - 2},0! ${w},${h - 2}! ${w * 0.45},${h + 1} -1,${h}!`, { w: [1.6, 5], shade: 0.9, seed: 47311, step: 6 })));
    g.save(); g.beginPath(); g.rect(B ? v.hero[0] : 0, 0, B ? v.hero[2] : v.W, v.foot + 5 * z); g.clip(); g.translate(x, y + (1 - u) * (h + 12)); f.draw(g, C.cream, C.ink); let s = 23 * z; g.font = `${s}px Thick`; const m = g.measureText(now.text).width; if (m > w - 26 * z) g.font = `${(s *= (w - 26 * z) / m)}px Thick`;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = C.ink; if (B) { g.font = `${B.z0}px Thick`; B.L.forEach((q, i) => g.fillText(q, w / 2, h / 2 + B.z0 * (0.35 + 1.06 * (i - (B.L.length - 1) / 2)))); g.restore(); return; } g.fillText(now.text, w / 2, h / 2 + s * 0.35); g.restore();
  }

  UI.tutor = {
    draw(g, dt, run, on, pen) { step(dt, run, on, pen); Stage.screen(g); if (now) paint(g); },
    get active() { return !!now; }, get known() { return toy ? [...toy] : null; },
    /* tap here: the same arrow on any other sheet of paper. t: seconds since it came */
    hand(g, x, y, t) { if (t <= 0) return; const k = calm() ? 0 : 11 * Math.max(0, Math.sin(t * 5.2 - 1)) + 60 * Math.max(0, 1 - t / 0.15); arrow(g, x + 0.29 * k, y + 0.96 * k, -0.29); },
    /* what the arrow points at right now, for whoever plays without eyes: { id, at } or null */
    get shows() { return now && now.out === undefined ? { id: now.id, at: now.at } : null; },
  };

  // ================================================================ Kindergarten
  /* kept: { run, notes } as it was put down (src/game.js) */
  UI.kinder = (kept) => { toy = new Set((kept && kept.notes) || []); return kept ? kept.run : UI.kinder.day(); };
  /* the day by itself, for whoever sets up his room before anybody has knocked */
  UI.kinder.day = () => {
    const run = R.newRun({ seed: 5, kit: 'backpack', first: true }), n = run.map.rows[0][0]; Object.assign(run, { toy: true, desk: [], slots: 0, pocketMax: 0, candy: 0 }); Object.assign(n, { foe: 'timmy', kind: 'class', pay: null }); R.walk(run, n.id); return run;
  };
  /* what has been learnt there counts for life. He gives you the one he does not like */
  UI.kinder.over = (won) => { const S = toy; toy = null; now = null; next.id = null; if (S) UI.meta.set({ notes: [...(mine = new Set([...learnt(), ...S]))] }); return won ? { line: 'This one tastes bad. You can have it.', lot: { kind: 'pick', of: 'mark', ids: ['bold'], pass: R.TUNING.pay.pass, why: 'timmy' } } : null; };
})(window.BT = window.BT || {});

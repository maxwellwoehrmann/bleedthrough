/* TIC TAC GO, the old look: one period to judge it by, from the first bell to the boss. The poster, what you bring (a few good ones, all of them yours), the thing you pack, a map laid by hand, Napoleon at the top of it, what he leaves behind, and a last page.
   No second period, no Kindergarten, no report card for a day that has not been one. Rules, numbers, rewards and words are the ones of the game. Loaded last, by tools/testdrive.js OUT look only; the game itself knows nothing about it.
     In the address, one or more of them with & between:
     #boss          you stand in front of the boss, with a bag like the one that gets there          #row=3    in front of that row (2 to 5), with what one has by then
     #seed=7        the same day every time                                                          #kit=frog    nobody is asked what they bring
     #end=won, #end=lost     the last page, at once */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, R = BT.Rules, U = BT.util, Cine = BT.Cine, { h, ask } = UI, { button } = UI.el, { sfx } = UI.fx, W = R.WORDS;
  const SETS = ['backpack', 'grandpa', 'twin', 'toolbox', 'frog', 'shoebox'];
  /* the hallway has sixteen stories. These are the ones whose picture is at its best with the brush on, and none of them needs yesterday or tomorrow */
  const STORIES = ['nurse', 'photo', 'secondgrader', 'armwrestle', 'trenchcoat', 'swap'];
  /* one GO!, more than one hit. They are on the desk a little more often here, for that is what we want to look at */
  const LOUD = ['pomPoms', 'dominoes', 'extraCredit', 'stamp', 'boomerang', 'carbon', 'mirrorTape', 'sneakers'], LOUDER = 0.6, BANG = 'popRocks', BANGS = 0.35;
  const jump = (() => { const o = {}; location.hash.slice(1).split('&').forEach((s) => { const [k, v] = s.split('='); if (/^(boss|row|seed|kit|end)$/.test(k)) o[k] = v === undefined ? true : v; }); if (o.boss) o.row = 5; return o; })(), jumps = () => !!(jump.row || jump.end);
  if (jumps()) U.store.set('run', null);      // somebody says where he wants to go: the day that was put down here is not it
  const arrived = () => { jump.row = jump.end = null; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* framed */ } };      // once: whoever opens the page again goes on from where he is
  UI.meta.set({ coached: true, notes: true });

  /* ---- what is open, and that nothing else is */
  UI.meta.line = () => SETS.slice(); UI.meta.has = (id) => SETS.includes(id); UI.meta.unseen = () => []; UI.meta.news = () => []; UI.meta.kinder = () => false;
  const start = UI.meta.start; UI.meta.start = function (o) { return Object.assign(start.call(UI.meta, o), { capsule: null, lost: null, rough: false, shut: [], first: false, pieces: false, honors: 0 }); };      // rough: a day that ended in the first period makes the next one easier, and here every day ends in the first period
  R.canStay = () => false;

  /* ---- the map */
  const CLASSES = ['literature', 'geography', 'art'], JAIL = ['brick', 'gwen'], BOSS = 'history';
  /* Three, two, three, two, and the boss. Every way joins another one in every second row, so nobody is locked in, and everybody comes by one Detention, which is where the knickknacks are. The story stands on both sides of Thea, a different one each */
  function laid(run) {
    const luck = R.luck(run, 'look'), three = luck.shuffle(CLASSES.slice()), two = luck.shuffle(JAIL.slice()), top = luck.shuffle(['eddie', 'study']), pays = luck.shuffle(['mark', 'candy', 'contraband']), P = R.TUNING.map.pays;
    let x = luck() * (P.mark + P.candy + P.contraband), last = 'contraband'; for (const k of ['mark', 'candy', 'contraband']) { x -= P[k]; if (x < 0) { last = k; break; } }
    const at = (r, lane, kind, to, o) => Object.assign({ id: r + 1 + 'abc'[lane], row: r, lane, kind, to }, o);
    return { period: 1, boss: BOSS, rows: [
      [at(0, 0, 'class', ['2a'], { foe: three[0], pay: pays[0] }), at(0, 1, 'class', ['2a', '2c'], { foe: three[1], pay: pays[1] }), at(0, 2, 'class', ['2c'], { foe: three[2], pay: pays[2] })],
      [at(1, 0, 'detention', ['3a', '3b'], { foe: two[0], pay: 'trinket' }), at(1, 2, 'detention', ['3b', '3c'], { foe: two[1], pay: 'trinket' })],
      [at(2, 0, 'event', ['4a'], { deal: 0 }), at(2, 1, 'class', ['4a', '4c'], { foe: 'drama', pay: last }), at(2, 2, 'event', ['4c'], { deal: 1 })],
      [at(3, 0, top[0], ['5b']), at(3, 2, top[1], ['5b'])],
      [at(4, 1, 'boss', [], { foe: BOSS, pay: 'trophy' })]] };
  }
  const unfold = R.unfold; R.unfold = (run) => { if (run.period > 1 || run.deep) return unfold(run); run.map = laid(run); run.at = null; run.trail = []; run.dealt = [2]; run.shown = CLASSES.concat(JAIL, 'drama', BOSS); };
  const stories = Object.keys(R.EVENTS).filter((id) => !STORIES.includes(id));

  /* ---- what lies on the desk. Only things this page can use already, nothing twice, and of the same kind as the one that makes room for it. Whatever goes with what you carry stays where it is */
  const fits = (run, id) => { try { return R.fits(run, id).score; } catch (e) { return 0; } };
  function louder(run, where) {
    run.desk.forEach((lot, n) => {
      if (lot.kind !== 'pick' || lot.seen) return; lot.seen = 1; const luck = R.luck(run, 'louder', where, n);
      if (lot.of === 'contraband' && !lot.ids.includes(BANG) && luck() < BANGS) lot.ids[lot.ids.length - 1] = BANG;
      if (lot.of !== 'trinket' || lot.ids.some((id) => LOUD.includes(id)) || luck() >= LOUDER) return;
      const all = lot.ids.map((id, i) => ({ id, i, v: fits(run, id) })).sort((a, b) => a.v - b.v), out = all[0], kind = lot.why === 'kit' ? null : R.TRINKETS[out.id].rarity, size = R.ahead(run);
      const list = luck.shuffle(LOUD.slice()).filter((id) => !run.trinkets.includes(id) && !lot.ids.includes(id) && !(R.TRINKETS[id].first > size)), id = list.find((q) => !kind || R.TRINKETS[q].rarity === kind) || (kind === 'common' ? null : list[0]); if (id) lot.ids[out.i] = id;
    });
  }
  const finish = R.finishPage; R.finishPage = (run) => { const at = run.at, fresh = run.duel && !run.duel.finished, out = finish(run); if (fresh && out && out.won) louder(run, at); return out; };

  /* ---- a day */
  const BAG = { 2: [], 3: ['carbon'], 4: ['carbon'], 5: ['carbon', 'pomPoms', 'stamp'] };
  function ahead(run, row) {
    run.desk = []; if (!run.trinkets.length) run.trinkets.push('megaphone'); (BAG[row] || []).forEach((id) => { if (!run.trinkets.includes(id) && R.used(run) < run.slots) run.trinkets.push(id); }); run.trinkets.forEach((id) => { run.grades[id] = run.grades[id] || 0; }); run.tv++;
    run.marks[0] = 'bold'; if (row > 3) run.marks[1] = 'twin'; if (row > 4) run.pockets = [BANG]; run.hearts = Math.max(1, run.heartsMax - (row - 1)); run.candy = 8 + 2 * row;
    let here = run.map.rows[0][1]; run.trail = []; for (let r = 0; r < row - 1; r++) { run.trail.push(here.id); run.way.push({ period: 1, id: here.id, row: r, lane: here.lane, kind: here.kind, foe: here.foe || null, end: here.foe ? 'won' : 'left', lost: here.foe ? 1 : 0, hearts: run.hearts }); if (here.foe) { run.met.push(here.foe); run.stats.pages++; } run.at = here.id; here = R.node(run, here.to[0]); } run.stats.stops = row - 1;
  }
  const make = R.newRun;
  R.newRun = (o) => {
    const run = make(Object.assign({}, o, jump.seed ? { seed: +jump.seed >>> 0 } : {})); run.events = stories.slice(); if (o.daily) return run;
    if (!run.desk.some((q) => q.kind === 'pick')) run.desk.push({ kind: 'pick', of: 'trinket', ids: R.draw(run, R.luck(run, 'locker', 0), R.TUNING.picks.trinket, { of: 'kit' }), pass: R.TUNING.pay.pass, why: 'kit' });      // whatever you bring, one thing is packed: that table is half of what we want to look at
    louder(run, 'morning'); if (jump.end) { const won = jump.end !== 'lost'; arrived(); return ending(run, won); } if (jump.row) { ahead(run, U.clamp(+jump.row || 5, 2, 5)); arrived(); } return run;
  };
  /* His desk is cleared and there is a second map: that is where this one ends. It is a day that was won, and the day says so itself, so whoever closes it here comes back to the last page */
  const phase = R.phase; R.phase = (run) => { const p = phase(run); if (p === 'map' && run.period > 1 && !run.over) { run.over = 'victory'; return 'victory'; } return p; };

  /* ---- the poster: GO!, a new day, the settings */
  UI.title = ({ canContinue, run } = {}) => new Promise((done) => {
    const T = Cine.title, live = canContinue && !run.over, line = live ? UI.whereabouts(run) : 'the old look, one period', go = async (v) => { await T.go(); done(v); };
    const fresh = async () => { if (live && !(await UI.leave(run, 'Start a new day?', 'New day', 'The one'))) return; await T.go(); const v = await UI.bring(); if (v) done(Object.assign({ action: 'new' }, v)); else { T.enter(); again(); } };
    const again = () => T.ask({ line: (line || '').toLowerCase().replace(/\u2019/g, "'"), does: { go: live ? () => go({ action: 'continue' }) : fresh, 'new day': live ? fresh : null, homework: null, records: null, settings: async () => { await UI.settings({ door: true }); } }, names: { go: `GO! ${live ? 'Back to class' : 'Start a day'}, ${line}` } }); again(); UI.anew = () => {};
  });
  UI.css('#poster [data-word="homework"], #poster [data-word="records"] { display: none !important; }');
  const bring = UI.bring; UI.bring = Object.assign(async (o) => (jump.kit && R.KITS[jump.kit] ? { kit: jump.kit, honors: 0 } : jumps() ? { kit: 'backpack', honors: 0 } : bring(o)), bring);

  /* ---- the last page. A torn sheet on your table, like the report card of back then: how it went, who sat across from you (every one you have beaten is crossed out with your own brush, the one who has beaten you is ringed in red), and the page of your best GO with what it came to.
     Behind it the burst out of the fights, in the ink of whoever has won: yours is blue, theirs is red. Everything lies there once and is looked at; what moves is how it gets there */
  Cine.victory = Cine.expelled = () => Promise.resolve();
  const SAID = { won: 'That was the demo', wonSub: 'One whole period, and you are still here.', lost: 'Expelled', lostSub: '{who} got you with {n} left.', over: 'That was the demo, too. It has another ending.', left: 'You left early', leftSub: 'That was the demo so far.', none: 'Nobody has sat across from you yet.', best: 'Best GO!', on: 'on {who}', zero: 'Not one GO! all day.', again: 'Play it again', day: 'a new day', home: 'Back to the title' };
  const BLUE = '#1729b4', RED = '#d3231b', NIGHT = '#14100f', { brush, blot, rnd, clamp, canvas } = BT.Ink, whole = (n) => (n < 1e7 ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : U.fmt(n)), calm = () => UI.fx.calm(), sleep = UI.fx.sleep;
  UI.css(`
    .lastpage.full { background: ${NIGHT}; } .lastpage .panel { padding: calc(12px + var(--safe-top)) 12px calc(12px + var(--safe-bottom)); gap: 10px; isolation: isolate; } .lastpage .burst { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
    .lastpage .sheet9 { flex: 1; min-height: 0; position: relative; display: flex; flex-direction: column; align-items: stretch; padding: 24px 20px 18px 26px; animation: deal .26s var(--pull) backwards; } .lastpage .sheet9 > * { position: relative; } .lastpage .sheet9 > .skin { position: absolute; }
    .lastpage p { font: 21px/1.14 Pencil; color: ${NIGHT}; margin: 3px 0 0; text-wrap: balance; } .lastpage p.red { color: #b3160f; font: 21px/1.1 Hand; margin-top: 5px; }
    .lastpage h2 { margin: 0; display: grid; justify-items: start; } .side .lastpage p { margin-top: 10px; } .side.short .lastpage p { margin-top: 4px; }
    .lastpage .row9 { display: flex; align-items: center; justify-content: space-between; margin: 16px 2px 0 0; } .lastpage .row9 .dots { flex: 1; min-width: 6px; height: 5px; margin: 0 3px; background: radial-gradient(circle, ${NIGHT} 1.5px, transparent 1.9px) 0 50% / 9px 5px repeat-x; opacity: .6; } .lastpage .who9 { position: relative; flex: none; } .lastpage .who9 .print { display: block; } .lastpage .who9 .mine { position: absolute; pointer-events: none; }
    .lastpage .best9 { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; } .lastpage .best9 .pg { transform: rotate(-2.4deg); } .lastpage .best9 .num { z-index: 1; position: relative; } .lastpage .best9 p { margin: 0; color: #4b4340; font-size: 20px; text-align: center; }
    .lastpage .foot { margin: 0; } .lastpage .bang { animation: bang9 .2s cubic-bezier(.2, .9, .3, 1.3) backwards; } @keyframes bang9 { from { transform: scale(2.4); opacity: 0; } }
    .side .lastpage .panel { display: grid; grid-template: minmax(0, 1fr) auto auto / minmax(0, 1fr) clamp(200px, 25%, 330px); column-gap: 26px; row-gap: 12px; padding: calc(26px + var(--safe-top)) calc(30px + var(--safe-right)) calc(26px + var(--safe-bottom)) calc(30px + var(--safe-left)); } .side .lastpage .sheet9 { grid-area: 1 / 1 / 4 / 2; display: grid; grid-template: 1fr auto auto 1.2fr / minmax(0, 1fr) minmax(0, 1fr); column-gap: 22px; padding: 44px 36px 36px 46px; max-width: 1120px; width: 100%; justify-self: center; } .side .lastpage .foot.a { grid-area: 2 / 2; } .side .lastpage .foot.b { grid-area: 3 / 2; }
    .side .lastpage .said { grid-area: 2 / 1; } .side .lastpage .row9 { grid-area: 3 / 1; margin-top: 34px; } .side .lastpage .best9 { grid-area: 1 / 2 / 5 / 3; } .side .lastpage p { font-size: 25px; } .side .lastpage p.red { font-size: 25px; } .side .lastpage .foot .btn.huge { min-height: 96px; }
    .side.short .lastpage .panel { padding: calc(8px + var(--safe-top)) calc(12px + var(--safe-right)) calc(8px + var(--safe-bottom)) calc(12px + var(--safe-left)); column-gap: 14px; } .side.short .lastpage .sheet9 { padding: 24px 18px 16px 28px; } .side.short .lastpage p, .side.short .lastpage p.red { font-size: 19px; } .side.short .lastpage .row9 { margin-top: 16px; } .side.short .lastpage .foot .btn.huge { min-height: 76px; } .lefty .side .lastpage .panel, .side .lefty .lastpage .panel { direction: rtl; } .side .lefty .lastpage .panel > * { direction: ltr; }
  `);
  /* The burst: rays from behind the sheet, every second one in the ink, combed away into the dark before they reach the glass's edge. cx, cy: where it comes from */
  function burst(cv, ink) {
    const V = BT.Stage.ui, w = V.W, hh = V.H, D = K.dpr(); cv.width = Math.round(w * D); cv.height = Math.round(hh * D); K.stay(cv, (g) => {
      g.scale(D, D); g.fillStyle = NIGHT; g.fillRect(0, 0, w, hh); const q = rnd(9200), cx = V.side ? w * 0.4 : w * 0.5, cy = hh * (V.side ? 0.5 : 0.4), far = Math.hypot(w, hh), n = V.side ? 22 : 18; g.fillStyle = ink;
      for (let i = 0; i < n; i++) { const a = (i + q.range(-0.16, 0.16)) / n * Math.PI * 2, b = a + Math.PI / n * q.range(0.9, 1.25), p = (u, r) => `${(cx + Math.cos(u) * r).toFixed(1)},${(cy + Math.sin(u) * r).toFixed(1)}`; blot(`${p(a, 30)}! ${p(a, far)}! ${p(b, far)}! ${p(b, 30)}!`, { seed: 9210 + i, rough: 1.6, step: 9 }).fill(g, i % 3 ? ink : i % 2 ? '#0d6a72' : ink); }
      const see = [0, 0, w, hh], dark = Cine.kit.dark, o = (len, wd) => ({ see, len, w: wd }); dark(g, [-30, hh * 0.84, w * 0.3, hh * 0.865, w * 0.66, hh * 0.85, w + 30, hh * 0.87, w + 30, hh + 30, -30, hh + 30], o([12, 54], 13)); dark(g, [-30, -30, w * 0.55, -30, w * 0.2, 10, 6, hh * 0.16, -30, hh * 0.3], o([10, 40], 12)); dark(g, [w + 30, -30, w * 0.6, -30, w * 0.86, 9, w - 6, hh * 0.13, w + 30, hh * 0.24], o([10, 40], 12));
    }); }
  /* over a portrait w wide: my stroke right across it, or a ring of red pencil round it. u: how far it is drawn */
  function over9(w, lost, seed) {
    const D = K.dpr(), S = Math.round(w * 1.5), cv = canvas(S * D, S * D), q = rnd(seed), a = w * 0.5, paint = (u) => { const g = cv.getContext('2d'); g.setTransform(D, 0, 0, D, S / 2 * D, S / 2 * D); g.clearRect(-S, -S, 2 * S, 2 * S); if (u <= 0) return;
      if (lost) { const pts = (r, m) => Array.from({ length: 15 }, (_, i) => { const t = -2.3 + i / 14 * 6.9 * u, k = r * (1 + 0.035 * Math.sin(i * 1.7) + i * 0.004); return `${(Math.cos(t) * k).toFixed(1)},${(Math.sin(t) * k * 0.98).toFixed(1)},${(m * (i === 0 || i === 14 ? 0.35 : 1)).toFixed(2)}`; }).join(' '); brush(pts(a * 1.18, w * 0.085), { seed: 9300, rough: 0.9, step: 4, dry: 0.16, bristle: 2.4 }).fill(g, RED); return; }
      g.save(); g.beginPath(); g.rect(-S / 2, -S / 2, S * u, S); g.clip(); const y = q.range(-0.06, 0.06) * w, way = (k, e) => `${-a * 1.24 - e},${-a * 1.1 - e + y},${k * 0.2} ${-a * 0.95},${-a * 0.86 + y},${k * 0.75} ${-a * 0.3},${-a * 0.3},${k} ${a * 0.35},${a * 0.3 - y},${k * 1.08} ${a * 0.92},${a * 0.84},${k * 0.8} ${a * 1.24 + e},${a * 1.08 + e},${k * 0.2}`;
      brush(way(w * 0.175, 2), { seed: seed + 1, rough: 1, step: 4 }).fill(g, '#f3ecdc'); brush(way(w * 0.108, 0), { seed: seed + 2, rough: 1, step: 4, dry: 0.3, bristle: 2.2 }).fill(g, BLUE); g.restore(); };
    Object.assign(cv.style, { width: S + 'px', height: S + 'px', left: (w - S) / 2 + 'px', top: (w - S) / 2 + 'px' }); cv.className = 'mine'; cv.now = (u) => { cv.u = u; paint(u); }; cv.again = () => paint(cv.u); cv.now(0); return cv;
  }
  UI.report = (s, o = {}) => { let turned = null; return ask({ full: true, label: 'The end of the demo', cls: 'lastpage', turn: () => turned && turned() }, (p, done) => {
    const won = s.won, gone = !won && !s.death, day = o.day || UI.dayOf(BT.Game && BT.Game.run) || {}, foe = won || gone ? null : day.foe || (s.death.hp ? { name: R.SUBJECTS[s.death.foe].boss, hp: s.death.hp } : null), sat = s.way.filter((q) => q.foe && q.end), b = s.best, go = async () => { const v = await UI.bring(); if (v) { UI.next = v; done('again'); } }; UI.next = null; let stop = false, first = true;
    const title = won ? SAID.won : gone ? SAID.left : SAID.lost, sub = won ? SAID.wonSub : gone ? SAID.leftSub : foe ? W.put(SAID.lostSub, { who: foe.name, n: U.fmt(foe.hp) }) : SAID.over, cv = h('canvas.burst', { 'aria-hidden': 'true' }), sheet = h('div.sheet9'), feet = [h('div.foot.a', button(SAID.again, go, { first: true, cls: 'huge', id: 'newday', sub: SAID.day })), h('div.foot.b', button(SAID.home, () => done('home'), { kind: 'night', id: 'home' }))];
    function lay() {
      const V = BT.Stage.ui, low = V.side ? V.short : V.H < 720, room = V.side ? Math.min(1120, V.W - clamp(V.W * 0.25, 200, 330) - (V.short ? 38 : 86)) : V.W - 24, half = V.side ? (room - (V.short ? 46 : 82) - 22) * 0.5 : room - 48, n = Math.max(1, sat.length), z = Math.floor(clamp((half - (n - 1) * 20) / n, 44, V.side ? (V.short ? 62 : 118) : low ? 60 : 82)), jobs = [];
      const faces = sat.map((q, i) => { const boss = q.kind === 'boss', lost = q.end === 'lost', on = over9(z, lost, 9310 + i * 7), pic = UI.el.snap(q.foe, boss, z); UI.face.later(q.foe, boss, () => { if (pic.isConnected) pic.again(); }); jobs.push({ on, lost }); return h('span.who9', { role: 'img', 'aria-label': `${(R.SUBJECTS[q.foe] || {})[boss && !R.SUBJECTS[q.foe].solo ? 'boss' : 'student'] || q.foe}, ${lost ? 'not beaten' : 'beaten'}` }, pic, on); }), row = h('div.row9'); faces.forEach((f, i) => { if (i) row.append(h('i.dots')); row.append(f); }); if (sat.length < 3) row.style.justifyContent = 'flex-start';
      const head = h('div.said', h('h2', { 'aria-label': title }, (V.side && title.length > 9 ? [title.split(' ').slice(0, 2).join(' '), title.split(' ').slice(2).join(' ')] : [title]).filter(Boolean).map((t) => K.word(t, { size: V.side ? (V.short ? 42 : 80) : low ? 34 : 40, color: won || gone ? NIGHT : '#b3160f', max: half }))), h('p', sub), foe ? h('p.red', SAID.over) : null), best = h('div.best9'); sheet.replaceChildren(head, sat.length ? row : h('p.row9', SAID.none), best); UI.el.leaf(sheet, 'note', { seed: 'last' + (won ? 1 : 0), lined: true, folds: [1, 1], side: ['torn', 'torn', 'torn', 'ring'], deep: true }); burst(cv, won ? '#1b2a9c' : gone ? '#0d6a72' : '#a01520');
      let num = null; if (b) { const str = whole(b.sum || b.damage), bw = best.clientWidth || half, bh = best.clientHeight || 260, nz = Math.min(V.side ? (V.short ? 54 : 104) : low ? 54 : 74, (bw - 24) / BT.Go.wide(str, 1)), w = Math.min(bw * (V.side ? 0.92 : 0.86), (bh - nz * 0.8 - 26) * b.cols / b.rows / 1.04), D = K.dpr(); if (w > 60) { const pg = UI.el.page(b, w); pg.classList.add('pg'); best.append(pg); }
        num = canvas(bw * D, nz * 1.35 * D); K.stay(num, (g) => { g.scale(D, D); BT.Go.letters(g, str, bw / 2, nz * 0.68, nz, '#ffc914'); }); Object.assign(num.style, { width: bw + 'px', height: nz * 1.35 + 'px' }); num.className = 'num'; if (w > 60) num.style.marginTop = -nz * 0.5 + 'px'; num.setAttribute('role', 'img'); num.setAttribute('aria-label', `${SAID.best} ${str}`); const who = b.foe && R.SUBJECTS[b.foe] ? ', ' + W.put(SAID.on, { who: b.boss && !R.SUBJECTS[b.foe].solo ? R.SUBJECTS[b.foe].boss : R.SUBJECTS[b.foe].student }) : ''; best.append(num, h('p', SAID.best + who)); } else best.append(h('p', SAID.zero));
      if (!first || calm()) { jobs.forEach((j) => j.on.now(1)); return; } first = false; if (num) num.style.visibility = 'hidden';
      (async () => { await sleep(420); for (const j of jobs) { if (stop || !j.on.isConnected) break; sfx(j.lost ? 'draw_o' : 'draw_x'); const t0 = performance.now(), ms = j.lost ? 260 : 150; await new Promise((ok) => { const f = (t) => { const u = clamp((t - t0) / ms); j.on.now(u); if (u < 1 && j.on.isConnected) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); await sleep(70); } jobs.forEach((j) => { if (j.on.u < 1) j.on.now(1); }); if (num && num.isConnected) { num.style.visibility = ''; num.classList.add('bang'); sfx('stamp'); if (navigator.vibrate) navigator.vibrate(30); } })();
    }
    p.append(cv, sheet, ...feet); sfx('paper_land'); Promise.resolve().then(lay); turned = () => { stop = true; lay(); }; UI.live(title + '. ' + sub);
  }); };
  /* #end: the last page of a day like the ones that end here, for whoever wants to look at it alone */
  function ending(run, won) {
    run.desk = []; ahead(run, 5); const all = run.map.rows, b = all[4][0]; run.at = b.id; run.trail.push(b.id); run.way.push({ period: 1, id: b.id, row: 4, lane: 1, kind: 'boss', foe: BOSS, end: won ? 'won' : 'lost', lost: 2, hearts: run.hearts }); run.met.push(BOSS); run.stats.pages++; run.stats.bestHit = 1240; run.stats.goes = 9;
    run.best = { rows: 3, cols: 3, marks: ['x', 'O', 'bold', 'O', 'x', 'x', 'x', 'O', 'x'], soaks: [2, 0, 1, 0, 2, 0, 1, 0, 2], lines: [[0, 4, 8], [2, 4, 6]], sum: 1240, damage: 1240, ink: 310, press: 4, foe: BOSS, boss: true };
    if (!won) { run.hearts = 0; run.death = { period: 1, foe: BOSS, boss: true, hp: 240 }; } run.over = won ? 'victory' : 'over'; return run;
  }
})(window.BT = window.BT || {});

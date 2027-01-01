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
  const STORIES = ['vending', 'nurse', 'photo', 'secondgrader', 'armwrestle', 'trenchcoat'];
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
    louder(run, 'morning'); if (jump.row) { ahead(run, U.clamp(+jump.row || 5, 2, 5)); arrived(); } return run;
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

  /* ---- the last page */
  Cine.victory = Cine.expelled = () => Promise.resolve();
  UI.report = (s) => ask({ full: true, label: 'The end of the demo', cls: 'lastpage', turn: true }, (p, done) => {
    const won = s.won, go = async () => { const v = await UI.bring(); if (v) { UI.next = v; done('again'); } }; UI.next = null;
    p.append(h('div.said', K.word(won ? 'That was the demo' : 'Expelled', { size: 44, color: '#ffc914', max: 340, tag: 'h2' })), h('div.foot', button('Play it again', go, { first: true, cls: 'huge', id: 'newday', sub: 'a new day' })), h('div.foot', button('Back to the title', () => done('home'), { kind: 'night', id: 'home' })));
  });
})(window.BT = window.BT || {});

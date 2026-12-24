/* BLEEDTHROUGH — what happens in the hallway: fourteen rooms with a question mark on them. What they say is in words.js (R.WORDS.events),
   what they cost, give and how likely that is, is here.

   Every choice says exactly what it costs, what it gives and what the chances are. The dice belong to the room, not to the moment: going
   back and trying again gives the same answer. Only a fight expels you: what surely costs your last heart can not be chosen, and a gamble
   that goes wrong leaves you with 1.
     R.event.begin(run, node)          walked in: run.event = { id, at, deal, done, after }
     R.event.view(run)                 { id, title, text, choices: [{ i, key, label, costs, gives, can, why, needs }], done, after }
     R.event.choose(run, i, extra)     -> events. extra: the id (a sticker: its place in run.stickers) when the choice has `needs: {what, ids}`
     R.event.leave(run)                what has to be picked up lies on the desk
   costs and gives are lists of { kind, n, id, text, chance }, kind one of hearts heartsMax candy trinket contraband sticker sheet move tape slot nothing.
   after = { text, got, lost, won }, the same entries, luck included. won: true or false where luck had a say.

   The numbers are set against each other at three to four candy a heart (that is what the careful bot trades them at when fights cost what T.usual says) and
   what things cost at Eddie's: which side of a scrap is the better one should depend on how you are doing, and on nothing else.

   An event is { n: numbers, can(run), deal(run, luck), choices(run, deal) -> { key: { costs, gives, can, why, needs, go(E, extra) } } }. What is certain
   (no `chance`) is paid before go() runs; go does the rest and may return 'won' or 'lost' for the sentence it ends with.                 */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const W = R.WORDS || { put: (s) => s, events: {}, why: {} };
  const say = (key, n) => W.put((W.why || {})[key] || 'Not now.', { n });

  /* what a line on a scrap is about. text is filled in from words.js */
  const is = (kind, n, o) => Object.assign({ kind, n: n === undefined ? 1 : n }, o), odds = (chance, e) => Object.assign(e, { chance });
  const thing = (id) => is('trinket', 1, { id });

  /* knickknacks that are free to go: not half of a pair, not the shoebox */
  const loose = (run) => run.trinkets.filter((id) => R.canSell(run, id) && !R.pairOf(run, id));
  const bettable = (run) => loose(run).filter((id) => R.grade(run, id) > 0 && R.grade(run, id) < 3);
  const learnable = (run) => Object.keys(R.MOVES).filter((id) => R.levelOf(run, id) < R.TUNING.moveMax);
  /* something rare that you do not have yet, and you see what it is before you say yes */
  const rareDeal = (run, luck) => ({ id: luck.shuffle(R.pool('rare').filter((id) => !run.trinkets.includes(id)))[0] });

  R.EVENTS = {
    vending: {
      n: { candy: 3, win: 60, lose: 40, hearts: 5 },
      choices: () => ({
        pay: { costs: [is('candy', 3)], gives: [is('contraband', 1)], go(E) { E.contraband(1); } },
        shake: { costs: [odds(40, is('hearts', 5))], gives: [odds(60, is('contraband', 2))], go(E) { if (E.chance(60)) { E.contraband(2); return 'won'; } E.ache(5); return 'lost'; } },
      }),
    },
    lostfound: {
      n: {}, can: (run) => !!run.lost && !!R.TRINKETS[run.lost.id] && !R.gone(run.lost.id),
      choices: (run) => ({
        take: { costs: [], gives: [thing(run.lost.id)], thing: run.lost.id, go(E) { E.trinket(run.lost.id); } },
        dig: { costs: [], gives: [is('trinket')], go(E) { E.any('common'); } },
      }),
    },
    firedrill: {
      n: { heal: 4, candy: 20, hearts: 2 },
      choices: () => ({
        out: { costs: [], gives: [is('hearts', 4)], go(E) { E.heal(4); } },
        coats: { costs: [is('hearts', 2)], gives: [is('candy', 20)], go(E) { E.candy(20); } },
      }),
    },
    photo: {
      n: { hearts: 2, levels: 3 },
      choices: (run) => ({
        smile: { costs: [], gives: [is('sticker')], can: R.freeSquares(run) > 0, why: say('squares'), go(E) { E.stickers(3); } },
        face: { costs: [is('hearts', 2)], gives: [is('move', 3)], can: learnable(run).length > 0, why: say('all'), go(E) { E.level(E.luck.pick(learnable(run)), 3); } },
      }),
    },
    swap: {
      n: {}, can: (run) => loose(run).length > 0,
      choices: (run) => ({
        swap: { costs: [is('trinket')], gives: [is('trinket')], needs: { what: 'trinket', ids: loose(run) }, go(E, id) { const kind = R.TRINKETS[id].rarity; E.drop(id); E.pick(3, kind, id); } },
        leave: { costs: [], gives: [is('nothing', 0)], go() {} },
      }),
    },
    nurse: {
      n: { heal: 6, candy: 9 },
      choices: (run) => ({
        bandage: { costs: [], gives: [is('hearts', 6)], go(E) { E.heal(6); } },
        good: { costs: [is('candy', 9)], gives: [is('hearts', run.heartsMax - run.hearts)], can: run.hearts < run.heartsMax, why: say('fullHearts'), go(E) { E.heal(E.run.heartsMax, true); } },
      }),
    },
    gum: {
      n: { max: 3, candy: 14 },
      choices: () => ({
        chew: { costs: [is('candy', 0)], gives: [is('heartsMax', 3)], go(E) { E.grow(3); E.run.mem.broke = 1; } },
        peel: { costs: [], gives: [is('candy', 14)], go(E) { E.candy(14); } },
      }),
    },
    closet: {
      n: { hearts: 4, candy: 10 },
      choices: (run) => ({
        tape: { costs: [is('hearts', 4)], gives: [is('tape')], go(E) { E.tape(1); } },
        scrub: { costs: [is('sticker')], gives: [is('candy', 10)], needs: { what: 'sticker', ids: run.stickers.map((_, i) => i) }, why: say('sticker'), go(E, i) { E.peel(i); E.candy(10); } },
      }),
    },
    armwrestle: {
      n: { bet: 6, back: 16, win: 50, lose: 50 },
      choices: (run) => ({
        candy: { costs: [is('candy', 6)], gives: [odds(50, is('candy', 16))], go(E) { if (!E.chance(50)) return 'lost'; E.candy(16); return 'won'; } },
        thing: { costs: [odds(50, is('trinket'))], gives: [odds(50, is('trinket'))], needs: { what: 'trinket', ids: bettable(run) }, why: say('bet'), go(E, id) { const won = E.chance(50); E.raise(id, won ? 1 : -1); return won ? 'won' : 'lost'; } },
      }),
    },
    answers: {
      n: { levels: 2, lose: 50, hearts: 8, one: 1 }, can: (run) => learnable(run).length > 0,
      choices: (run) => ({
        copy: { costs: [odds(50, is('hearts', 8))], gives: [is('move', 2)], needs: { what: 'move', ids: learnable(run) }, go(E, id) { E.level(id, 2); if (!E.chance(50)) return 'won'; E.ache(8); return 'lost'; } },
        back: { costs: [], gives: [is('move', 1)], go(E) { E.level(E.luck.pick(learnable(run)), 1); } },
      }),
    },
    secondgrader: {
      n: { candy: 8, hearts: 1, found: 17 },
      choices: (run) => ({
        give: { costs: [is('candy', 8)], gives: [is('sticker')], can: R.freeSquares(run) > 0, why: say('squares'), go(E) { E.stickers(1); } },
        walk: { costs: [is('hearts', 1)], gives: [is('candy', 17)], go(E) { E.candy(17); } },
      }),
    },
    forge: {
      n: {}, can: (run) => !run.gum, deal: rareDeal,
      choices: (run, deal) => ({
        sign: { costs: [is('slot')], gives: [thing(deal.id)], thing: deal.id, can: R.spots(run).includes(null), why: say('full'), go(E) { E.gum(); E.trinket(deal.id); } },
        leave: { costs: [], gives: [is('nothing', 0)], go() {} },
      }),
    },
    capsule: {
      n: { hearts: 4 },
      choices: (run) => ({
        bury: { costs: [is('trinket')], gives: [is('trinket')], needs: { what: 'trinket', ids: run.buried ? [] : loose(run) }, why: say(run.buried ? 'twice' : 'thing'), go(E, id) { E.run.buried = { id, grade: R.grade(E.run, id) }; E.drop(id); } },
        dig: { costs: [is('hearts', 4)], gives: [is('trinket')], go(E) { E.any('uncommon'); } },
      }),
    },
    trenchcoat: {
      n: { hearts: 4, candy: 4 }, deal: rareDeal,
      choices: (run, deal) => ({
        deal: { costs: [is('hearts', 4)], gives: [thing(deal.id)], thing: deal.id, go(E) { E.trinket(deal.id); } },
        tell: { costs: [], gives: [is('candy', 4)], go(E) { E.candy(4); } },
      }),
    },
  };
  Object.keys(R.EVENTS).forEach((id) => { const e = R.EVENTS[id], w = (W.events || {})[id] || {}; e.id = id; e.title = w.title || id; e.text = w.text || ''; });

  /* ---------- what a choice can do ---------- */
  class Room {
    constructor(run, luck) { this.run = run; this.luck = luck; this.S = R.step(run); this.got = []; this.lost = []; this.n = {}; }
    chance(pc) { return this.luck() * 100 < pc; }
    note(list, kind, n, text, id) { list.push(Object.assign({ kind, n, text }, id ? { id } : null)); }
    candy(n) { this.S.candy(n, 'event'); this.note(n < 0 ? this.lost : this.got, 'candy', Math.abs(n), Math.abs(n) + ' candy'); }
    heal(n, whole) { const d = R.heal(this.S, n, 'event', whole); if (d) this.note(this.got, 'hearts', d, W.put('{n:heart}', { n: d })); }
    ache(n) { const d = R.ache(this.S, n, 'event'); if (d) this.note(this.lost, 'hearts', d, W.put('{n:heart}', { n: d })); }
    grow(n) { this.run.heartsMax += n; this.run.hearts += n; this.S.emit({ t: 'heart', delta: n, left: this.run.hearts, max: this.run.heartsMax, src: 'event' }); this.note(this.got, 'heartsMax', n, W.put('{n:heart}, for good', { n })); }
    tape(n) { R.gainTape(this.S, n, 'event'); this.note(this.got, 'tape', n, W.put('{n:strip} of tape', { n })); }
    level(id, n) { R.raiseMove(this.run, id, n, this.S.ev); this.n.move = R.MOVES[id].name; this.note(this.got, 'move', n, `${R.MOVES[id].name}, level ${R.levelOf(this.run, id)}`, id); }
    raise(id, n) { const g = R.grade(this.run, id) + n; R.setGrade(this.run, id, g); this.S.emit({ t: 'trinket', id, got: n > 0 ? 'better' : 'worse', grade: g }); this.n.thing = R.TRINKETS[id].name; this.note(n > 0 ? this.got : this.lost, 'trinket', 1, `${R.TRINKETS[id].name}, ${R.GRADES[g]}`, id); }
    drop(id) { R.remove(this.run, id); this.S.emit({ t: 'trinket', id, got: 'gone' }); this.n.thing = R.TRINKETS[id].name; this.note(this.lost, 'trinket', 1, R.TRINKETS[id].name, id); }
    peel(i) { const q = this.run.stickers[i]; this.run.stickers = this.run.stickers.filter((_, k) => k !== i); this.S.emit({ t: 'sticker', id: q.id, r: q.r, c: q.c, what: 'off' }); this.note(this.lost, 'sticker', 1, R.STICKERS[q.id].name, q.id); }
    gum() { this.run.gum = 1; this.S.emit({ t: 'gum', n: 1 }); this.note(this.lost, 'slot', 1, 'One slot, until the next boss'); }
    /* what has to be picked up waits on the desk until you are done here */
    lot(of, ids) { if (ids.length) this.run.desk.push({ kind: 'pick', of, ids, pass: R.TUNING.pay.pass, why: 'event' }); }
    trinket(id) { this.lot('trinket', [id]); this.n.thing = R.TRINKETS[id].name; this.note(this.got, 'trinket', 1, R.TRINKETS[id].name, id); }
    any(rarity) { const id = R.draw(this.run, this.luck, 1, { rarity })[0]; if (id) this.trinket(id); }
    pick(n, rarity, not) { const ids = R.draw(this.run, this.luck, n, { rarity, not }); this.lot('trinket', ids); this.note(this.got, 'trinket', 1, 'One of three'); }
    contraband(n) { R.drawContraband(this.run, this.luck, n).forEach((id) => { this.lot('contraband', [id]); this.note(this.got, 'contraband', 1, R.CONTRABAND[id].name, id); }); }
    stickers(n) { const ids = R.drawStickers(this.run, this.luck, n); this.lot('sticker', ids); this.note(this.got, 'sticker', 1, ids.length > 1 ? 'A sticker' : R.STICKERS[ids[0]].name, ids.length > 1 ? null : ids[0]); }
  }

  /* ---------- the room ---------- */
  const sure = (c, kind) => c.costs.reduce((n, e) => n + (e.kind === kind && !e.chance ? e.n : 0), 0);
  function options(run) {
    const q = run.event, e = R.EVENTS[q.id], all = e.choices(run, q.deal || {}), words = ((W.events || {})[q.id] || {}).choices || {};
    return Object.keys(all).map((key, i) => {
      const c = all[key], w = words[key] || {}, h = sure(c, 'hearts'), p = sure(c, 'candy');
      let can = c.can !== false, why = can ? null : c.why;
      if (can && p > run.candy) { can = false; why = say('candy', run.candy); }
      if (can && h >= run.hearts) { can = false; why = say('hearts', run.hearts); }
      if (can && c.needs && !c.needs.ids.length) { can = false; why = c.why || say('thing'); }
      const nums = Object.assign({}, ((W.events || {})[q.id] || {}).n, e.n, c.thing ? { thing: R.TRINKETS[c.thing].name } : null); if (nums.heal) nums.heal = R.cure(run, nums.heal);      // a scrap says what it does for you, also when you have a Cold
      const fill = (s) => W.put(s || '', nums), real = (x) => (x.kind === 'hearts' && nums.heal && x.n === e.n.heal ? { n: nums.heal } : null);
      /* the sentence belongs to the first entry; words.js writes one for each side of a scrap */
      const lines = (list, s, good) => list.map((x, k) => Object.assign({}, x, good ? real(x) : null, { text: k ? '' : fill(s) }));
      return Object.assign({}, c, { i, key, label: fill(w.label || key), costs: lines(c.costs, w.costs), gives: lines(c.gives, w.gives, true), can, why, words: w, fill });
    });
  }
  R.event = {
    /* which one it is was settled in the morning. What cannot happen to you, or already has, makes room for the next in line */
    begin(run, node) {
      const deck = R.luck(run, 'events').shuffle(Object.keys(R.EVENTS)), from = (node.deal || 0) % deck.length, had = run.events;
      const line = deck.slice(from).concat(deck.slice(0, from)), ok = (id) => !R.EVENTS[id].can || R.EVENTS[id].can(run);
      /* in a long summer they all come round again, the one you have not seen for longest first */
      const id = line.find((k) => !had.includes(k) && ok(k)) || line.filter(ok).sort((a, b) => had.lastIndexOf(a) - had.lastIndexOf(b))[0], luck = R.luck(run, 'event', run.period, node.id);
      run.events = had.concat(id);
      run.event = { id, at: node.id, deal: R.EVENTS[id].deal ? R.EVENTS[id].deal(run, luck) : null, done: null, after: null };
      return id;
    },
    view(run) {
      const q = run.event; if (!q) return null; const e = R.EVENTS[q.id];
      return { id: q.id, title: e.title, text: e.text, choices: q.done === null ? options(run).map((c) => ({ i: c.i, key: c.key, label: c.label, costs: c.costs, gives: c.gives, can: c.can, why: c.why, needs: c.needs ? { what: c.needs.what, ids: c.needs.ids.slice() } : null })) : [], done: q.done, after: q.after };
    },
    choose(run, i, extra) {
      const q = run.event; if (!q || q.done !== null || R.phase(run) !== 'event') return [];
      const c = options(run)[i]; if (!c || !c.can || (c.needs && !c.needs.ids.includes(extra))) return [];
      const E = new Room(run, R.luck(run, 'choice', run.period, q.at, i));
      E.S.emit({ t: 'choice', id: q.id, i, key: c.key });
      const h = sure(c, 'hearts'), p = sure(c, 'candy'); if (p) E.candy(-p); if (h) E.ache(h);
      const end = c.go(E, extra), w = c.words;
      q.done = i; q.after = Object.assign({ text: W.put(c.fill(w[end] || w.after || ''), E.n), got: E.got, lost: E.lost }, end ? { won: end === 'won' } : null);
      const ev = E.S.close(); ev.feats = R.checkFeats(run);
      return ev;
    },
    /* nobody has to choose: standing there and looking at your shoes is allowed, and worth nothing */
    leave(run) { if (R.phase(run) !== 'event') return []; const took = run.event.done; run.event = null; R.stopOver(run, took === null ? 'left' : 'done'); return []; },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

/* BLEEDTHROUGH — one page of tic-tac-toe, from the first pencil mark to the last.
   A Step is one player action being worked out: it owns the event list and every verb that changes the page.
   Preview and the bots run the very same code on a copy, so they can never disagree with the real thing. */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const U = BT.util;
  const T = () => R.TUNING;
  const pos = (c) => ({ r: c.r, c: c.c });
  const cellsOf = (list) => list.map(pos);
  /* is it you who did it? Your own things, your contraband, your pen. What the frog eats counts as well */
  const yours = (src) => src === 'strike' || src === 'kit_frog' || !!R.TRINKETS[src] || !!(R.CONTRABAND || {})[src];
  const lineOf = (ln) => Object.assign({ cells: cellsOf(ln.cells), len: ln.len, dir: ln.dir }, ln.gaps ? { gaps: ln.gaps } : null, ln.over ? { over: true } : null, ln.bounces ? { bounces: ln.bounces, full: !!ln.full } : null);      // over: it goes on at the opposite edge

  /* cannot be destroyed or repainted */
  const solid = (cell) => cell.star || cell.kind === 'candy' || (cell.sticker === 'skunk' && cell.m === 'X');
  R.solid = solid;

  /* would one more stain bring an X through here? */
  const thirsty = (S) => (c) => !!c && c.stain < T().stainMax && (c.stain + 1) % R.bleedEvery(S.run) === 0 && R.Board.empty(c);
  /* Stand-in dice for previews: any use of them marks everything after as "not certain". S.lucky: it was one of your trinkets that
     asked, and a better roll could have made the hit bigger. */
  function loadedDice(S) {
    const f = () => { S.unsure = true; if (S.mine) S.lucky = true; return 0.999; };
    f.int = () => { S.unsure = true; return 0; };
    f.range = (lo) => { S.unsure = true; return lo; };
    f.pick = (a) => { if (a.length > 1) S.unsure = true; return a[0]; };
    f.shuffle = (a) => { if (a.length > 1) S.unsure = true; if (S.mine && a.some(thirsty(S))) S.lucky = true; return a; };
    return f;
  }
  /* The luck that is really coming, except that yours fails: it is asked for while one of your trinkets is at work (Step.fire). Uses up
     exactly as many rolls as the real thing, so that everything of theirs still falls the way it will. */
  function unluckyDice(S, real) {
    const f = () => { real(); S.unsure = true; return 0.999; };
    f.int = (n) => { real.int(n); if (n > 1) S.unsure = true; return 0; };
    f.range = (lo, hi) => { real.range(lo, hi); S.unsure = true; return lo; };
    f.pick = (a) => { real.pick(a); if (a.length > 1) S.unsure = true; return a[a.length - 1]; };
    f.shuffle = (a) => { real.shuffle(a.slice()); if (a.length > 1) S.unsure = true; const dry = thirsty(S); return a.sort((x, y) => dry(x) - dry(y)); };
    return f;
  }
  const dice = U.rng(1), voice = U.rng(1);
  /* the four ways a line can lie, and which row, column or diagonal of the page a square is on */
  const STEP = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] };
  const trackOf = (dir, c, ln) => (ln && ln.track ? ln.track : dir === 'h' ? 'h' + c.r : dir === 'v' ? 'v' + c.c : dir === 'd' ? 'd' + (c.r - c.c) : dir === 'a' ? 'a' + (c.r + c.c) : dir + ln.cells.map((q) => q.r + '.' + q.c).join('_'));

  class Step {
    /* mode: undefined = for real, 'preview' = certain things only, or a dice function to imagine with */
    constructor(run, mode) {
      this.run = run; this.D = run.duel; this.ev = [];
      this.sim = !!mode; this.unsure = false; this.rattles = 0; this.steps = []; this.cleared = new Set(); this.bled = new Set();
      this.total = 0; this.landed = 0; this.wrote = {}; this.fumbled = null; this.unlucky = false;
      this.mine = 0; this.lucky = false; this.luckless = false;       // one of your trinkets is at work; it could have been more; see unluckyDice
      if (this.D && this.D.gone) this.D.gone.forEach((i) => this.cleared.add(this.D.cells[i]));      // a strike and an X are two actions of one turn
      if (!mode) { dice.state = run.rng; this.rng = dice; } else this.rng = mode === 'preview' ? loadedDice(this) : mode;
      this.rewards = null;
    }
    close() { if (!this.sim) this.run.rng = dice.state; return this.ev; }
    emit(e) { this.ev.push(e); }
    at(p) { return R.Board.at(this.D, p.r, p.c); }
    get shelf() { return this._shelf || R.loadout(this.run); }
    get subject() { return R.SUBJECTS[this.D.foe.subject]; }

    /* ---------- hooks ---------- */
    fire(hook, a, b) {
      const list = this.shelf.hooks[hook];
      let any = false;
      if (!list) return any;
      const real = this.rng;
      if (this.luckless && !this.mine) this.rng = unluckyDice(this, real);
      this.mine++;
      for (let i = 0; i < list.length; i++) if (list[i].def[hook](this, list[i], a, b) === true) any = true;
      this.mine--; this.rng = real;
      return any;
    }
    foe(hook, a, b) { const tw = this.subject.twist; return tw[hook] ? tw[hook](this, this.D.tw, a, b) : undefined; }
    /* back in the pencil case, use and all */
    disarm(id) { delete this.D.armed[id]; if (!endless(id)) this.D.charges[id]++; this.pop(id, 'put away', { armed: false, left: this.D.charges[id] }); }
    /* one of your trinkets goes in the drawer, or comes back out */
    confiscate(id) { if (this.D.armed[id]) this.disarm(id); this.D.disabled.push(id); this._shelf = null; this.emit({ t: 'confiscate', id }); }
    giveBack(id) { this.D.disabled = this.D.disabled.filter((x) => x !== id); this._shelf = null; this.emit({ t: 'returned', id }); }
    pop(id, text, extra) { this.emit(Object.assign({ t: 'trinket', id }, text === undefined ? null : { text }, extra)); }
    twist(stage, o) { this.emit(Object.assign({ t: 'twist', id: this.subject.id, stage }, o)); this.gloat(); }
    /* a line about their own twist: nearly always the first time on a page, rarely after */
    gloat() {
      if (this.sim) return;
      this.say('twist', this.D.mem.gloat ? 0.12 : 0.8);
      this.D.mem.gloat = 1;
    }
    /* o.as: the key it is weighed and shown as; o.n: how many, for lines that count */
    say(key, chance, o = {}) {
      if (this.sim) return;
      const run = this.run;
      voice.state = run.voice;
      if (chance === undefined || voice() < chance) { const s = lineFor(run, this.subject, key, this.D.foe.boss, o.n, o.not); if (s) this.emit({ t: 'say', key: o.as || key, line: s }); }
      run.voice = voice.state;
    }

    /* ---------- candy, hearts and their health ---------- */
    candy(delta, src) {
      if (!delta) return;
      const run = this.run;
      run.candy = Math.max(0, run.candy + delta);
      if (!this.sim) {
        run.stats.candyMax = Math.max(run.stats.candyMax, run.candy);
        if (delta > 0) run.stats.candyEarned += delta; else run.stats.candySpent -= delta;
      }
      this.emit({ t: 'candy', delta, left: run.candy, src });
    }
    /* candy you hand over yourself in a fight; what somebody takes from you is not spent */
    spend(n, id) { n = Math.min(this.run.candy, n); if (n > 0) { this.candy(-n, id); this.fire('paid', n, id); } }
    /* their pencil has changed: draw it again */
    redraw() { const p = this.D.plan; this.emit({ t: 'intent', places: p.places.map((q) => ({ r: q.r, c: q.c, kind: q.kind, pair: q.pair })), special: copySpecial(p.special), twist: p.twist, again: true }); }
    /* the eraser stays down for the rest of this turn */
    hush() { const D = this.D; D.mem.hush = D.turn; if (D.eraser) { D.eraser = null; this.emit({ t: 'eraser', cells: [], n: 0, of: 0, why: 'rattled' }); } }
    /* out of the room: they write nothing this turn and rub nothing. Squares you took from them count as taken */
    out() {
      const D = this.D, took = D.plan.places.filter((q) => !q.fake && this.took(this.at(q))).length;
      if (took) D.mem.stolen = (D.mem.stolen || 0) + took;
      if (D.plan.places.length) { D.plan.places = []; this.redraw(); }
      this.hush();
    }
    /* they write n O's less this turn: the last ones they thought of, as long as nobody has taken them. Two that belong together go together */
    fewer(n) {
      const D = this.D; let list = D.plan.places, was = list.length;
      for (; n > 0; n--) { const q = list.filter((p) => !this.took(this.at(p))).pop(); if (!q) break; list = list.filter((p) => p !== q && !(q.pair && p.pair === q.pair)); if (list.length === 1 && list[0].fake) list = []; }
      if (list.length < was) { D.plan.places = list; this.redraw(); }
      return was - list.length;
    }
    /* the whole page as one throw: every X on it is one line, instead of what is loaded, and whatever comes through after it goes off as always */
    heave() {
      const xs = this.D.cells.filter((c) => c.m === 'X' || R.Board.glows(c));
      this.resolveX([{ cells: xs, len: xs.length, dir: 'blob' }]);
    }
    pay(n, id) { if (n > 0) { if (this.rewards) this.rewards.push({ src: id, candy: n }); this.candy(n, id); } }
    hurt(n, src) {
      const run = this.run, D = this.D, hit = { n, src };
      if (D.over || n <= 0) return;
      this.fire('hurt', hit);
      if (hit.n <= 0) return;
      const took = Math.min(run.hearts, hit.n);
      run.hearts -= took;
      if (src === 'line') run.flawless = false;
      if (!this.sim) { run.stats.hits++; run.stats.heartsLost += took; }
      this.lost = (this.lost || 0) + took;
      this.emit({ t: 'hit', hearts: hit.n, left: run.hearts, src });
      if (run.hearts <= 0 && !this.fire('dying')) {
        D.over = 'loss'; D.lostTo = src;
        this.say('win');
        this.emit({ t: 'loss' });
        return;
      }
      if (src === 'line') { if (run.hearts === 1) this.say('last'); else this.say('hit', 0.6); }
      this.fire('wounded', hit);
    }
    /* Everything after the hit that knocked a boss down is wasted on him: the number counts for you, his health does not move. What is left of the blow that did it says `rest`, and counts up like
       any other part of it. A blow at somebody who is still on the floor says `wasted`: there is nobody to feel it. Returns true for both. One tap has one total (R.tapTotal), and that is what the records remember. */
    damage(n, src) {
      const D = this.D, before = D.foe.hp, floor = this.nextPhase(), wasted = !!D.standing;
      if (!wasted) {
        D.foe.hp = Math.max(floor, before - n);
        if (!floor) D.excess += Math.max(0, n - before); else D.spare = Math.max(0, n - before + floor);
        D.dealt += n; this.landed += n; D.topTap = Math.max(D.topTap || 0, this.landed);
      } else D.spare += n;
      if (this.sim || src === 'whoopee') return wasted;
      const st = this.run.stats, cap = T().damageCap;
      this.total = Math.min(cap, this.total + n);
      if (!wasted) st.damage = Math.min(cap, st.damage + n);
      if (!st.firstHit || this.first) { this.first = true; st.firstHit = this.total; }
      st.bestHit = Math.max(st.bestHit, this.total);
      return wasted;
    }
    /* No single hit carries a boss past a phase: it always gets to stand up and make its speech.
       A phase it has already had its speech for does not stop anything, even after it has healed. */
    boundaries() {
      const foe = this.D.foe;
      return foe.boss ? T().phases[foe.subject === 'principal' ? 'principal' : 'boss'].map((m) => Math.floor(foe.hpMax * m)) : [];
    }
    nextPhase() { const foe = this.D.foe; return this.boundaries().slice(foe.phase - 1).find((hp) => hp < foe.hp) || 0; }
    /* was it this very blow that knocked him down? */
    felled() { return this.steps.some((q) => !q.wasted); }
    /* The hit that ends a round knocks him down, and what is left of the blow does not hurt him any more. But nobody gets up in the middle of a blow: first it goes off to its end
       (this.going, see chain), and then he does. */
    stand() {
      const foe = this.D.foe, marks = this.boundaries(), down = () => foe.hp > 0 && foe.phase <= marks.length && foe.hp <= marks[foe.phase - 1];
      if (down()) this.D.reeling = this.D.standing = true;
      if (this.going || this.D.over) return;
      while (down()) {
        foe.phase++; foe.enraged = true;
        this.emit({ t: 'phase', n: foe.phase, enraged: true });
        this.say(foe.phase > 2 && this.subject.say.final ? 'final' : 'enrage', undefined, { as: 'enrage' });
        this.foe('phase', foe.phase);
      }
      const at = this.subject.solo ? this.subject.twist.worse || [0.5] : [];
      while (foe.hp > 0 && (foe.worse || 0) < at.length && foe.hp <= foe.hpMax * at[foe.worse || 0]) this.rage();
    }
    /* somebody in Detention has had enough. No speech that stops the blow, no turn lost: only more of the same from the next plan on */
    rage() {
      const foe = this.D.foe;
      foe.worse = (foe.worse || 0) + 1; foe.enraged = true;
      this.emit({ t: 'phase', n: foe.worse + 1, enraged: true });
      this.say(foe.worse < (this.subject.twist.worse || []).length ? 'twist' : 'enrage', undefined, { as: 'enrage' });
      this.foe('phase', foe.worse + 1);
    }
    /* How big it looks: its share of their health, held down while the numbers are small so that there is somewhere to go,
       and never small when it is the biggest thing you have done all day. */
    tier(n) {
      const x = n / this.D.foe.hpMax, t = x < 0.12 ? 0 : x < 0.3 ? 1 : x < 0.6 ? 2 : x < 1 ? 3 : x < 3 ? 4 : 5;
      return n < 40 ? Math.min(1, t) : n < 200 ? Math.min(2, t) : n < 2000 ? Math.min(3, t) : n > this.run.stats.bestHit ? Math.max(3, t) : t;
    }
    /* damage that is not a line: Whoopee Cushion, CTRL+V. A score event with no lines, so it replays the same way. */
    strike(n, src) {
      const D = this.D;
      n = Math.floor(Math.min(T().damageCap, n));
      if (n <= 0 || D.over) return;
      const tier = this.tier(n), wasted = this.damage(n, src);
      this.credit(src, n);
      this.emit(Object.assign({ t: 'score', step: 0, lines: [], tally: [{ id: src, ink: n }, { id: src, press: 1 }], ink: n, press: 1, damage: n, hp: D.foe.hp, hpMax: D.foe.hpMax, tier, src }, wasted ? { [this.felled() ? 'rest' : 'wasted']: true } : null));
      this.stand();
    }
    heal(share) {
      const foe = this.D.foe, n = Math.min(foe.hpMax - foe.hp, Math.ceil(foe.hpMax * share));
      if (n > 0 && foe.hp > 0) { foe.hp += n; this.emit({ t: 'heal', amount: n, hp: foe.hp, hpMax: foe.hpMax }); }
    }
    bell(delta) {
      const D = this.D;
      D.bell = Math.max(0, D.bell + delta);
      this.emit({ t: 'bell', left: D.bell, delta });
    }

    /* ---------- marks ---------- */
    addX(cell, src, p) {
      const D = this.D;
      if (!cell || cell.m || cell.hole || cell.blocked) return null;
      p = p || {};
      const kind = p.kind || (cell.margin ? null : this.foe('xKind', cell)) || null;
      R.Board.setMark(cell, 'X', { id: D.nextId++, kind, star: p.star, lam: p.lam, root: p.root, seq: ++D.seq });
      if (D.by && !this.sim && R.TRINKETS[src]) D.by[cell.id] = src;
      this.emit({ t: 'mark', r: cell.r, c: cell.c, who: 'X', kind, id: cell.id, src, star: cell.star, lam: cell.lam, root: cell.root });
      return cell;
    }
    addO(cell, kind, src) {
      const D = this.D;
      if (!this.oFree(cell)) return null;
      if (cell.blocked) { cell.blocked = 0; cell.blockKind = null; this.emit({ t: 'unblock', cells: [pos(cell)], kind: 'sealed' }); }
      R.Board.setMark(cell, 'O', { id: D.nextId++, kind: kind || null, seq: ++D.seq });
      this.emit({ t: 'mark', r: cell.r, c: cell.c, who: 'O', kind: kind || null, id: cell.id, src, star: false, lam: 0, root: false });
      return cell;
    }
    destroy(cells, src) {
      const safe = cells.filter((c) => c.m && solid(c)), gone = cells.filter((c) => c.m && !safe.includes(c));
      safe.forEach((c) => this.held(c));
      if (!gone.length) return gone;
      const xs = gone.filter((c) => c.m === 'X').length;
      this.emit({ t: 'destroy', cells: gone.map((c) => ({ r: c.r, c: c.c, id: c.id, who: c.m })), src });
      gone.forEach(R.Board.wipe);
      this.lostXs(xs, src);
      if (gone.length > xs && yours(src)) this.fire('tookO', gone.length - xs, src);
      return gone;
    }
    held(c) { if (c.star || c.kind === 'candy') this.pop(c.star ? (typeof c.star === 'string' ? c.star : 'stickerStar') : 'candycane', 'held', { r: c.r, c: c.c }); else this.sticker(c, 'held'); }
    /* nobody can rub these out, eat them or paint them over. src: who sees to that. It rides with the mark */
    safe(cells, src, lam) {                     // lam: and so many times they stay on the page when they go off
      const go = cells.filter((c) => c && c.m === 'X' && (!c.star || (lam && c.lam < lam)));
      if (!go.length) return;
      go.forEach((c) => { c.star = c.star || src; c.lam = Math.max(c.lam, lam || 0); });
      this.keep(go, src);
    }
    /* these stay on the page once more when they go off */
    stay(cells, src) { const go = cells.filter((c) => c.m === 'X' && !c.lam); if (go.length) { go.forEach((c) => { c.lam = 1; }); this.keep(go, src); } }
    keep(go, src) { this.emit({ t: 'safe', cells: go.map((c) => ({ r: c.r, c: c.c, id: c.id, star: c.star, lam: c.lam })), src }); }
    /* the squares that need the fewest layers to come up, in the order in which they are dealt with */
    thirstiest(cells, n) {
      const every = R.bleedEvery(this.run), need = (c) => every - (c.stain % every);
      return cells.filter((c) => c && !c.hole && !c.margin && c.stain < T().stainMax).sort((a, b) => need(a) - need(b) || a.r - b.r || a.c - b.c).slice(0, n);
    }
    /* free squares around these, each of them once */
    around(cells) { const own = new Set(cells), out = new Set(); cells.forEach((c) => { if (!c.margin) R.Board.near(this.D, c).forEach((q) => { if (!own.has(q) && R.Board.empty(q)) out.add(q); }); }); return [...out]; }
    /* the best of them for an X (or an O), as far as anybody can see. No dice */
    likely(cells, n, who) { return cells.map((c) => ({ c, w: this.worth(c, who || 'X') })).sort((a, b) => b.w - a.w || a.c.r - b.c.r || a.c.c - b.c.c).slice(0, n).map((o) => o.c); }
    lostXs(n, src) { if (n) { if (!this.sim) this.run.stats.xLost += n; if (!yours(src)) this.fire('lostX', n, src); } }
    flip(cells, to, src, kind) {
      const go = cells.filter((c) => c.m && c.m !== to && !(to === 'O' && solid(c)));
      cells.filter((c) => c.m && c.m !== to && !go.includes(c)).forEach((c) => this.held(c));
      if (!go.length) return go;
      go.forEach((c) => { c.m = to; c.kind = kind || null; c.used = false; c.clip = false; c.star = false; c.lam = 0; c.root = false; c.seq = ++this.D.seq; });
      this.emit({ t: 'flip', cells: go.map((c) => ({ r: c.r, c: c.c, id: c.id, to, kind: c.kind })), src });
      if (to === 'O') this.lostXs(go.length, src); else if (yours(src)) this.fire('tookO', go.length, src);
      return go;
    }
    move(list, src) {
      const moves = R.Board.shift(list.filter((m) => m.from !== m.to));
      if (moves.length) this.emit({ t: 'move', moves, src });
      return moves;
    }
    rotate(cells, dir, src) {
      const moves = R.Board.rotate(this.D, cells, dir);
      if (moves) this.emit({ t: 'move', moves, src });
    }
    slide(o, src) { this.rotate(o.row !== undefined ? R.Board.rowCells(this.D, o.row) : R.Board.colCells(this.D, o.col), o.dir, src); }
    /* everyone one square toward the centre, or into `mid`. who = 'X', 'O' or null for all */
    pull(src, who, mid) {
      const D = this.D, cr = mid ? mid.r : (D.size.rows - 1) / 2, cc = mid ? mid.c : (D.size.cols - 1) / 2;
      const step = (d) => (d >= 1 ? 1 : d <= -1 ? -1 : 0);
      const list = R.Board.inner(D).filter((c) => c.m && !c.root && (!who || c.m === who))
        .map((c) => ({ c, d: (c.r - cr) * (c.r - cr) + (c.c - cc) * (c.c - cc) })).sort((a, b) => a.d - b.d).map((o) => o.c);
      const taken = new Set(R.Board.inner(D).filter((c) => c.m)), out = [];
      list.forEach((from) => {
        const to = R.Board.at(D, from.r + step(cr - from.r), from.c + step(cc - from.c));
        if (to === from || to.hole || to.blocked || to.pet || taken.has(to)) return;
        taken.delete(from); taken.add(to); out.push({ from, to });
      });
      if (out.length) this.move(out, src);
    }
    fall() {
      if (!this.D.gravity) return;
      const moves = R.Board.settle(this.D);
      if (moves) this.emit({ t: 'move', moves, src: 'physics' });
    }

    /* ---------- squares ---------- */
    block(cells, kind, turns) {
      if (!cells.length) return;
      cells.forEach((c) => { c.blocked = turns; c.blockKind = kind; c.since = this.D.turn; });
      this.emit({ t: 'block', cells: cellsOf(cells), kind, turns });
    }
    hole(cells, src, turns) {
      cells.forEach((c) => { c.hole = true; c.holeFor = turns; c.since = this.D.turn; c.blocked = 0; c.blockKind = null; });
      this.emit({ t: 'hole', cells: cellsOf(cells), src });
    }
    stain(cells, delta, src) {
      const max = T().stainMax, out = [];
      cells.forEach((c) => {
        if (c.margin || c.hole) return;
        const to = Math.max(c.sticker === 'wetSpot' ? T().sticker.wet : 0, Math.min(max, c.stain + (typeof delta === 'function' ? delta(c) : delta)));
        if (to !== c.stain) { c.stain = to; out.push({ r: c.r, c: c.c, stain: to }); }
        if (!this.sim && to > this.run.stats.maxStain) this.run.stats.maxStain = to;
      });
      if (out.length) this.emit(src ? { t: 'stain', cells: out, src } : { t: 'stain', cells: out });
    }

    /* Stain that comes from scoring. Every 3rd level a square soaks up, it bleeds through: a fresh X, which may chain.
       A square stops at 9, so every chain reaction ends. */
    soak(cells, delta, src) {
      const every = R.bleedEvery(this.run), was = cells.map((c) => c.stain);
      this.stain(cells, delta, src);
      const wet = cells.filter((c, i) => Math.floor(c.stain / every) > Math.floor(was[i] / every) && R.Board.empty(c));
      wet.forEach((c) => this.addX(c, 'bleed'));
      if (wet.length && !this.sim) this.run.stats.bled = (this.run.stats.bled || 0) + wet.length;
      return wet;
    }

    /* Ink that did not land on anybody has to go somewhere: it runs out over the page, darkest squares first, and what was
       about to bleed through does. The hit is lost, the turn after it is not. */
    spill(x) {
      const every = R.bleedEvery(this.run), max = T().stainMax, seen = new Set(x.cells), out = [];
      x.cells.forEach((cell) => R.Board.near(this.D, cell).forEach((n) => { if (!seen.has(n) && !n.hole && n.stain < max) { seen.add(n); out.push(n); } }));
      const thirst = (c) => (every - 1 - (c.stain % every)) * 100 - c.stain;
      out.sort((a, b) => thirst(a) - thirst(b) || a.r - b.r || a.c - b.c);
      const list = out.slice(0, T().spill * x.waste);
      if (list.length) { this.emit({ t: 'spill', cells: cellsOf(list), n: x.damage }); this.soak(list, 1); }
    }

    /* ---------- questions ---------- */
    oFree(cell) {
      if (!R.Board.freeFor(cell, 'O') || cell.sticker === 'skunk') return false;
      const ban = this.shelf.hooks.oBanned;
      return !(ban && ban.some((t) => t.def.oBanned(this, t, cell)));
    }
    avoided(cell) { return !!this.foe('avoid', cell); }
    inPlan(cell) { const p = this.D.plan && this.D.plan.twist; return !!(p && p.cells && p.cells.some((q) => q.r === cell.r && q.c === cell.c)); }
    /* would an X here grow a run of two or more? */
    extends(cell) { return R.Board.runThrough(this.D, cell, 'X') >= 3; }
    /* how much `who` would like this square */
    worth(cell, who) {
      const { rows, cols } = this.D.size;
      let v = 1 - 0.15 * (Math.abs(cell.r - (rows - 1) / 2) + Math.abs(cell.c - (cols - 1) / 2));
      R.Board.windows(this.D, cell, who, (mine, theirs) => {
        if (!theirs) v += mine === 2 ? 100 : mine === 1 ? 8 : 1.5;
        else if (!mine) v += theirs === 2 ? 40 : 2.5;
      });
      return v;
    }

    /* ---------- page start helpers ---------- */
    seed(n, src, order) {
      const D = this.D, all = R.Board.inner(D);
      const room = Math.floor(all.length * T().startCells) - R.Board.marks(D, 'X').length;
      n = Math.min(n, room);
      for (let i = 0; i < n; i++) {
        const open = D.gravity
          ? Array.from({ length: D.size.cols }, (_, c) => R.Board.landing(D, c, 'X')).filter(Boolean)
          : all.filter(R.Board.empty);
        const cell = order(open)[0];
        if (cell) this.addX(cell, src);
      }
    }
    /* The first page of a notebook is never quite clean: the class before pressed too hard as well.
       A blot of a few neighbouring squares, three of them in a row, already soaked to one short of bleeding through. */
    blot(n, stain) {
      const D = this.D, { rows, cols } = D.size, across = this.rng() < 0.5;
      const r = this.rng.int(across ? rows : rows - 2), c = this.rng.int(across ? cols - 2 : cols);
      const spot = [0, 1, 2].map((k) => R.Board.at(D, across ? r : r + k, across ? c + k : c));
      while (spot.length < n) {
        const edge = [...new Set(spot.flatMap((c) => R.Board.near(D, c, false)))].filter((c) => !spot.includes(c));
        if (!edge.length) break;
        spot.push(this.rng.pick(edge));
      }
      spot.forEach((c) => { c.stain = stain; });
    }
    /* They started without you: a few O's, never two of a line that matters, and they know which squares you like.
       They sit on the darkest ink they can find, so a line that is ready to bleed through is never simply handed to you.
       Your stickers they leave alone for as long as there is anywhere else to sit. */
    lead(n) {
      for (let i = 0; i < n; i++) {
        let open = this.landings('O').filter((c) => R.Board.runThrough(this.D, c, 'O') < 3);
        if (open.some((c) => !c.sticker)) open = open.filter((c) => !c.sticker);
        const list = open.map((c) => ({ c, w: this.worth(c, 'O') + this.rng() * 1.5 + c.stain * 2 })).sort((a, b) => b.w - a.w);
        if (list.length) this.addO(list[0].c, null, 'foe');
      }
    }
    /* Honors: somebody was here first and took a corner home */
    tear() {
      const D = this.D, g = R.Board.G(D), open = g.corners.map((i) => D.cells[i]).filter((c) => !c.hole && !c.sticker);
      if (open.length) this.hole([this.rng.pick(open)], 'principal', 0);
    }
    ghost(id, grade) { const D = this.D; if (grade) D.served = Object.assign({}, D.served, { [id]: grade }); D.ghosts.push(id); }
    /* true the first time a square is offered in one action: keeps self-feeding trinkets from chaining forever */
    once(cell) { if (this.bled.has(cell)) return false; this.bled.add(cell); return true; }

    /* ============================================================ scoring */
    /* One hit: find lines, count them up, land it. Returns false when there is nothing to score. */
    score(n, thrown) {
      const D = this.D, rules = this.lineRules(n);
      const lines = thrown || R.Board.findLines(D, 'X', rules);
      if (!lines.length) return false;
      const cells = new Set();
      lines.forEach((ln) => ln.cells.forEach((c) => cells.add(c)));
      /* pen: the stroke that made this blow, see stretch(). waited: how many turns it was held back */
      const x = { step: n, lines, cells: [...cells], rules, waste: 0, pen: (n === 1 && D.mem.pen) || null, waited: n === 1 && D.since ? D.turn - D.since : 0 };
      if (thrown) x.thrown = true;
      x.stickers = x.cells.filter((c) => c.sticker === 'goldStar' || R.Board.glows(c) || (c.sticker === 'smiley' && !D.mem.smiley));
      x.tally = this.count(x);
      this.land(x);
      if (!this.sim) {
        const st = this.run.stats;
        st.lines += lines.length;
        st.maxCombo = Math.max(st.maxCombo, x.n); st.longestChain = Math.max(st.longestChain, n);
        lines.forEach((ln) => { st.longestLine = Math.max(st.longestLine, ln.len); });
      }
      D.mem.scores = (D.mem.scores || 0) + 1;
      D.scored = true;
      this.fire('scored', x);
      this.foe('scored', x);
      this.say(x.tier >= 3 ? 'bigScore' : 'score', x.tier >= 3 ? 0.7 : n === 1 ? 0.35 : 0);

      /* marks leave, squares soak */
      const stay = [], go = [];
      x.cells.forEach((c) => { if (!c.m) this.cleared.add(c); else if (c.m === 'X' && (c.root || c.lam > 0)) { if (!c.root) c.lam--; c.used = true; stay.push(c); } else go.push(c); });
      this.emit({ t: 'clear', cells: cellsOf(go), stay: stay.map((c) => ({ r: c.r, c: c.c, lam: c.lam })) });
      const os = go.filter((c) => c.m === 'O').length;
      go.forEach((c) => { R.Board.wipe(c); this.cleared.add(c); });
      x.go = go;
      if (os) this.fire('tookO', os, 'strike');            // O's that went off as X's
      if (D.gone) x.cells.forEach((c) => { const i = D.cells.indexOf(c); if (!D.gone.includes(i)) D.gone.push(i); });
      const smile = x.stickers.find((c) => c.sticker === 'smiley');
      if (smile) { D.mem.smiley = 1; this.sticker(smile, 'candy'); this.candy(T().sticker.smile, 'smiley'); }
      const deep = n > 1 ? T().flood : R.soak(this.run);      // once the ink is running, it floods
      const pressed = D.mem.pressed || [];
      x.bled = this.soak(x.cells, (c) => deep * lines.reduce((k, ln) => k + (ln.cells.includes(c) ? 1 : 0), 0) + this.sum('soak', c, pressed.includes(D.cells.indexOf(c))));
      if (x.waste) this.spill(x);
      this.fire('afterClear', x);
      this.fall();
      return true;
    }
    sticker(cell, what) { this.emit({ t: 'sticker', id: cell.sticker, r: cell.r, c: cell.c, what }); }
    /* Who did the work: what the hit would have been without each of them. Only the principal ever asks. */
    credit(id, n) { const did = this.D.did; if (did && !this.sim && n > 0 && R.TRINKETS[id]) did[id] = Math.min(T().damageCap, (did[id] || 0) + n); }
    credits(x, src) {
      const D = this.D;
      if (!D.did || this.sim) return;
      const by = D.by || (D.by = {});           // a page opened before anybody took notes
      if (src) { this.credit(src, x.damage); return; }
      new Set(x.tally.map((e) => e.id)).forEach((id) => { if (R.TRINKETS[id]) this.credit(id, x.damage - R.replay(x.tally.filter((e) => e.id !== id)).damage); });
      x.cells.forEach((c) => { if (c.m && by[c.id]) this.credit(by[c.id], x.damage / x.cells.length); });
    }
    sum(hook, a, b) {
      const list = this.shelf.hooks[hook];
      let n = 0;
      if (list) for (let i = 0; i < list.length; i++) n += list[i].def[hook](this, list[i], a, b);
      return n;
    }
    /* The tally, in the order it is shown: squares, ink trinkets, line press, flat press, the levels of your moves, then multipliers. */
    count(x) {
      const K = T(), D = this.D, H = this.shelf.hooks, tally = [];
      x.n = x.lines.length;                     // so many lines it counts as
      const by = []; (H.lines || []).forEach((t) => { const n = t.def.lines(this, t, x, x.n) || 0; x.n += n; if (n) by.push(t.id); });
      x.lines.forEach((ln, i) => ln.cells.forEach((c) => tally.push({ r: c.r, c: c.c, ink: K.ink + K.stainInk * c.stain, line: i })));
      const ink = (id, fn, label) => {
        let n = 0;
        x.lines.forEach((ln) => ln.cells.forEach((c) => { n += fn(c, ln); }));
        if (n) tally.push(label ? { id, ink: n, label } : { id, ink: n });
      };
      (H.ink || []).forEach((t) => ink(t.id, (c, ln) => t.def.ink(this, t, c, ln, x)));
      const tw = this.subject.twist;
      if (tw.ink) ink(this.subject.id, (c) => tw.ink(this, D.tw, c), tw.name);

      const flat = (o) => { if (o.press) tally.push(o); };
      const H0 = K.hold || {}, longest = x.lines.reduce((m, ln) => Math.max(m, ln.len), 0), lead = x.lines.findIndex((ln) => ln.len === longest);
      const as = (H.lineLen || []).reduce((m, t) => Math.max(m, t.def.lineLen(this, t, x) || 0), longest), press = (n) => K.linePress[Math.min(K.linePress.length - 1, n)];
      x.lines.forEach((ln, i) => { const n = i === lead ? as : ln.len; if (!H0.best || i === lead) flat({ press: press(n), line: i, label: n === ln.len && ln.dir === 'blob' ? ln.cells.length + ' in a heap' : n + ' in a row' }); });
      (H.linePress || []).forEach((t) => flat({ id: t.id, press: x.lines.reduce((n, ln) => n + t.def.linePress(this, t, ln), 0) }));
      if (x.step > 1) flat({ press: K.chainPress * (x.step - 1), link: x.step, label: 'Strike-Through, link ' + x.step });
      if (D.streak) flat({ press: K.streakPress * D.streak, label: 'Streak ' + (D.streak + 1) });
      (H.press || []).forEach((t) => flat({ id: t.id, press: t.def.press(this, t, x) }));
      R.movesIn(this.run, x, D.mem.stolen).forEach((e) => { if (e.ink || e.press) tally.push(e); });

      const mult = (o) => { if (o.xpress !== 1) tally.push(o); };
      mult(Object.assign({ xpress: H0.combo ? H0.combo[Math.min(H0.combo.length - 1, x.n)] : x.n, combo: x.n, label: ['', '', 'Double', 'Triple', 'Quad'][x.n] || x.n + ' lines at once' }, by.length ? { by } : null));
      (H.xpress || []).forEach((t) => mult({ id: t.id, xpress: t.def.xpress(this, t, x) }));
      if (x.cells.some((c) => c.sticker === 'goldStar' && !c.hole)) mult({ sticker: 'goldStar', xpress: K.sticker.gold, label: R.STICKERS.goldStar.name });
      if (tw.xpress) mult({ id: this.subject.id, xpress: tw.xpress(this, D.tw, x), label: tw.name });
      return tally;
    }
    land(x, src) {
      const D = this.D, sum = R.replay(x.tally);
      x.ink = sum.ink; x.press = sum.press; x.damage = sum.damage; x.tier = this.tier(sum.damage);
      const wasted = this.damage(x.damage);
      if (wasted) x.waste++;
      this.credits(x, src);
      D.topHit = Math.max(D.topHit || 0, x.damage);
      this.steps.push({ damage: x.damage, sure: !this.unsure, x, hp: D.foe.hp, wasted });
      const e = {
        t: 'score', step: x.step, lines: x.lines.map(lineOf),
        tally: x.tally, ink: x.ink, press: x.press, damage: x.damage, hp: D.foe.hp, hpMax: D.foe.hpMax, tier: x.tier,
      };
      if (x.rules.wild) e.wild = true;
      if (x.thrown) e.thrown = true;            // the page itself: one heap, and not the lines that were loaded
      if (x.n !== x.lines.length) e.n = x.n;    // it counts as more lines than can be seen
      if (wasted) e[this.felled() ? 'rest' : 'wasted'] = true;
      if (x.stickers && x.stickers.length) e.stickers = x.stickers.map((c) => ({ id: c.sticker, r: c.r, c: c.c }));
      if (src) { e.src = src; e.repeat = true; }
      this.emit(e);
      this.stand();
    }
    again(x, src) { this.land(x, src); }

    /* Chain reaction until the page is quiet. thrown: the first link, if it is not what is loaded. clean: there was no luck in it */
    resolveX(thrown) {
      const cap = T().chainCap;
      let n = 0;
      this.going = true;
      if (thrown && this.score(1, thrown)) n = 1;
      /* stuck: nothing lines up any more. Whoever returns true has made it easier, for one more link */
      if (n || !thrown) while (n < cap && !this.D.over && (this.score(n + 1) || (n && !thrown && this.fire('stuck', n) && this.score(n + 1)))) { n++; if (this.sim && this.unsure && this.sureOnly) break; }
      this.loose = this.going = false; this.clean = !this.unsure;
      this.stand();
      return n;
    }
    resolveO() {
      const D = this.D, rules = {}; this.foe('oRules', rules);
      const lines = R.Board.findLines(D, 'O', rules);
      if (!lines.length) return false;
      const cells = [...new Set(lines.flatMap((ln) => ln.cells))];
      if (this.fumbled && cells.some((c) => this.fumbled.has(c.id))) this.unlucky = true;
      const extra = this.foe('foeLine', lines) || 0, cake = cells.find((c) => c.sticker === 'cupcake');
      const due = cake ? lines.filter((ln) => !ln.cells.includes(cake)).length : lines.length;      // the ones the Cupcake did not pay for
      const longer = lines.reduce((n, ln) => n + Math.max(0, ln.len - 3), 0), dmg = due ? D.foe.bite + due - 1 + longer + extra : 0;
      this.emit({ t: 'foeLine', lines: lines.map(lineOf), damage: dmg });
      if (cake) this.sticker(cake, 'free');
      if (dmg > 0) this.fire('bitten', { n: dmg, lines: due });
      this.hurt(dmg, 'line');
      if (D.over) return true;                  // the line that did it stays on the page
      this.emit({ t: 'clear', cells: cellsOf(cells), stay: [], who: 'O' });
      cells.forEach(R.Board.wipe);
      this.stain(cells, -99);
      this.fall();
      return true;
    }
    /* after anything the foe does: their lines first, then yours, until neither is left */
    settleAll() {
      for (let i = 0; i < T().chainCap && !this.D.over; i++) {
        const o = this.resolveO();
        if (this.D.over) return;
        const x = T().hold ? 0 : this.resolveX();      // a line of yours that they push together is loaded, like any other
        this.checkFoe();
        if (!o && !x) return;
      }
    }
    /* dead, or angry? */
    checkFoe() {
      const D = this.D, foe = D.foe;
      if (D.over) return;
      if (foe.hp <= 0) {
        D.over = 'win';
        this.say(foe.boss ? 'defeat' : this.run.hearts === 1 ? 'crumbs' : D.turn === 1 ? 'oneshot' : D.excess >= foe.hpMax * 9 ? 'overkill' : 'concede', undefined, { as: foe.boss ? 'defeat' : 'concede' });
        this.emit({ t: 'win', overkill: Math.round((D.excess / foe.hpMax) * 100) / 100, turnsLeft: Math.max(0, D.bell), flawless: this.run.flawless });
        return;
      }
      this.stand();
    }

    /* ============================================================ the player's X */
    nextPerks() {
      for (const id in this.D.armed) { const t = this.shelf.byId[id]; if (t && ((t.def.ready && !t.def.ready(this, t)) || R.cost(this.run, id) > this.run.candy)) this.disarm(id); }
      const p = { count: this.run.taps + 1, star: false, lam: 0, kind: null, root: false, bolt: false, stamp: 0, mirror: false };
      this.fire('perks', p);
      return p;
    }
    tap(cell) {
      const D = this.D, p = this.nextPerks();
      if (D.gravity && !cell.margin) cell = R.Board.landing(D, cell.c, 'X');
      const theirs = D.plan.places.some((q) => !q.fake && q.r === cell.r && q.c === cell.c);
      this.addX(cell, 'tap', p);
      this.run.taps++;
      const at = this.foe('tapped', cell) || cell;
      if (D.over) return at;                    // that square cost what was left
      this.fire('placed', at, p);
      if (theirs) this.fire('stole', cell);
      const used = Object.keys(D.armed);
      for (const id of used) {
        const cost = R.cost(this.run, id);
        if (cost) this.spend(cost, id); else if (this.fire('gratis', id)) { D.charges[id]++; this.pop(id, undefined, { left: D.charges[id] }); }
        if (!this.sim) this.run.stats.gadgets++;
        if (R.TRINKETS[id].per === 'period') this.run.usedPeriod[id] = (this.run.usedPeriod[id] || 0) + 1;
      }
      D.armed = {};
      used.forEach((id) => this.fire('used', id));
      D.mem.pressed = (D.mem.pressed || []).concat(D.cells.indexOf(at));
      D.placed++; D.placesLeft--;
      if (at.sticker === 'unicorn' && !D.mem.unicorn) { D.mem.unicorn = 1; D.placesLeft++; this.sticker(at, 'more'); }
      const id = at.id; this.fall();
      return (id && D.cells.find((c) => c.id === id)) || at;       // if something under it went, it is not where you put it
    }
    /* ---------- hold, strike, through ----------
       A finished line does not go off by itself: it is loaded. Once a turn, before or after the X, everything that is loaded goes off as
       one blow, and what bleeds through and lines up after that goes off by itself. */
    loaded() { return R.Board.findLines(this.D, 'X', this.lineRules()); }
    /* what counts as a line of yours: they may have a word in it too. rules.step: 1 = loaded or struck, 2 and on = what comes through after it */
    lineRules(step) { const rules = { step: step || 1 }; this.fire('lineRules', rules); this.foe('lineRules', rules); return rules; }
    /* says so whenever what is loaded has changed, at the moment it changes. quiet: they are still busy, the eraser comes out later */
    tell(quiet) {
      const D = this.D;
      if (!T().hold || D.over) return;
      const lines = this.loaded(), key = lines.map((ln) => ln.cells.map((c) => c.id + '@' + c.r + '.' + c.c).join()).join(' ');      // a line that has been pushed somewhere else is news as well
      if (key === (D.loadKey || '')) { const v = this.said(lines); if (v && v.news) this.emit(Object.assign({ t: 'loaded', lines: lines.map(lineOf), n: lines.length, was: lines.length, same: true }, v.worth)); if (!quiet) this.reach(lines); return; }
      const was = D.loadN || 0;
      D.loadKey = key; D.loadN = lines.length;
      if (!lines.length) D.since = 0; else if (!was) D.since = D.turn;
      const v = this.said(lines), e = { t: 'loaded', lines: lines.map(lineOf), n: lines.length, was };
      this.emit(v ? Object.assign(e, v.worth) : e);
      if (lines.length) this.fire('loads', lines, !was);
      if (!quiet) this.reach(lines, true);
    }
    /* What striking would come to at this moment goes along with the news of what is loaded, for whoever writes it on the page. The same lines can be worth something else a turn later: that is
       news as well (`same`). Only for real: a copy has nobody to tell */
    said(lines) {
      if (this.sim) return null;
      const w = lines.length ? loaded(this.run) : null, k = w ? [w.total, w.sum, w.ink, w.press, w.ends].join() : '', news = k !== (this.D.said || '');
      this.D.said = k; return w ? { worth: w, news } : null;
    }
    /* ---------- the eraser ----------
       You are holding something over them, and they know it. As soon as a line is loaded their eraser hovers over three squares, and one of the three is
       real: with one line loaded one of them is on it, with more than one two are, never all three. Strike and they are too late. Hold, and when they have
       written they rub. Ink cannot be rubbed out, it soaks in: the X is gone, its square has one layer more, and if it was shiny the X comes straight back.
       Which of the three is the real one is not decided before they rub, so nothing in the run knows it.
       Take the square they have pencilled and they drop it: that turn you hold for nothing. */
    startled() { const p = this.D.plan; return !!p && p.places.some((q) => !q.fake && this.took(this.at(q))); }
    reach(lines, fresh) {
      const D = this.D, was = D.eraser, K = T().hold, n = D.mem.bare ? 0 : D.foe.eraser === undefined ? K.eraser : D.foe.eraser, drop = !lines.length ? 'gone' : this.startled() || D.mem.hush === D.turn ? 'rattled' : null;
      if (!n || drop) { if (was) { D.eraser = null; this.emit({ t: 'eraser', cells: [], n: 0, of: 0, why: drop || 'gone' }); } return; }
      if (was && !fresh) return;
      /* where: not a roll of the dice of the day, or looking would cost something */
      const q = U.rng(U.hash('eraser' + this.run.seed + ':' + D.foe.subject + ':' + D.turn + ':' + D.placed + ':' + (D.strikes || 0))), every = R.bleedEvery(this.run), on = [];
      q.shuffle(lines.slice()).forEach((ln) => {
        if (on.length >= Math.max(1, n - 1)) return;
        const all = ln.cells.filter((c) => !c.margin && c.m === 'X' && !on.includes(c)), dry = all.filter((c) => c.stain % every !== every - 1);
        const list = dry.length && q() < (D.foe.wit || 0) ? dry : all;           // the clever ones know that a shiny square is no use to them
        if (list.length) on.push(q.pick(list));
      });
      const busy = new Set(lines.flatMap((ln) => ln.cells)), rest = q.shuffle(R.Board.inner(D).filter((c) => !busy.has(c) && !c.hole)), xs = rest.filter((c) => c.m === 'X'), free = rest.filter((c) => !c.m), os = rest.filter((c) => c.m === 'O');
      const cells = on.map((c) => ({ r: c.r, c: c.c, on: true })).concat(xs.concat(free, os).slice(0, Math.max(0, n - on.length)).map((c) => ({ r: c.r, c: c.c, on: false })));
      D.eraser = { cells: q.shuffle(cells), n: on.length };
      this.emit({ t: 'eraser', cells: D.eraser.cells.map((c) => Object.assign({}, c)), n: on.length, of: cells.length, was: !!was });
    }
    /* busy: standing up, and then he has other things on his mind */
    rub(busy) {
      const D = this.D, E = D.eraser;
      D.eraser = null;
      if (!E) return;
      if (busy || D.reeling) { this.emit({ t: 'eraser', cells: [], n: 0, of: 0, why: 'gone' }); return; }
      if (!this.rattles) this.choice = E.cells.length;
      const roll = this.rng.int(E.cells.length), i = this.rubs === undefined ? roll : this.rubs, p = E.cells[i];
      if (this.rattles || !p) { if (p) this.emit({ t: 'eraser', cells: [], n: 0, of: 0, why: 'rattled' }); return; }
      const c = this.at(p), hit = c.m === 'X' ? 'X' : c.m === 'O' ? 'O' : null, every = R.bleedEvery(this.run);
      /* first he comes down on it, then whoever saved it says so: the other way round the ending is told before it happens */
      const from = this.ev.length; if (hit === 'X' && this.fire('rubbed', c)) { this.ev.splice(from, 0, { t: 'rub', r: c.r, c: c.c, id: c.id, hit, saved: true, on: p.on }); return; }
      this.emit({ t: 'rub', r: c.r, c: c.c, id: c.id, hit, on: p.on, shiny: hit === 'X' && c.stain % every === every - 1 });
      if (!hit) return;
      if (!this.destroy([c], 'rub').length) return;
      if (hit === 'O') return;                                                  // their own. It happens
      if (!this.sim) this.run.stats.rubbed = (this.run.stats.rubbed || 0) + 1;
      this.soak([c], () => T().hold.smear, 'rub');
      this.foe('rubbed', c);
      this.fall();
    }
    /* the X is down: is there something to decide, or is the turn over? */
    rest() {
      this.tell();
      if (T().hold && this.D.struck < T().hold.strikes && this.loaded().length) { this.emit({ t: 'choose' }); return; }
      this.endTurn();
    }
    /* ---------- the stroke ----------
       You slash along a loaded line, one way or the other. The pen runs on to the edge of the page, takes every O in its way with it, and leaves an X on the last
       square it reaches. If it now stands on another loaded line it need not be lifted: on along that one, no line twice. Nothing goes off while the pen is on
       the paper. Then all of it does, drawn or not, as one blow.
         pulls(at, drawn)   every way it can go: {id, track, dir, way, cells, to}. at: the square the pen stands on, null: it has not touched the paper yet
         stretch(p)         goes that way. The square the pen stands on afterwards, or null if it has nowhere to stand
       from: some pens may turn in the middle of what they have drawn. Then this is the square on which it leaves the line before
       A line that bounces or goes round the page (`ring`) is drawn along its ring, up to the square before its own beginning. Over the edge of the page the pen
       is gone: no way on from there, or everything is one stroke (Pangaea with Corner Tabs: ten lines, a thousand times what a boss has). */
    pulls(at, drawn) {
      const out = [], o = { turn: false, passes: 1, every: false }, D = this.D, pen = D.mem.pen || { run: [], last: [] };
      drawn = drawn || [];
      if (at) this.fire('penRules', o);
      const times = (t) => drawn.filter((q) => q === t).length, sq = (c) => D.cells.indexOf(c);
      this.loaded().forEach((ln) => {
        const first = ln.cells.find((c) => !c.margin) || ln.cells[0], track = trackOf(ln.dir, first, ln), n = times(track);
        if (out.some((p) => p.track === track)) return;                          // two threes in one row are one way to go
        /* the same line again, back the way it came: only for those who may */
        const back = !!at && n > 0 && n < o.passes && drawn[drawn.length - 1] === track && (o.every || !drawn.some((t) => t !== track && times(t) > 1)) && pen.last[pen.last.length - 1] === sq(at);
        if (n && !back) return;
        let from = null;
        if (at && !back && !ln.cells.includes(at)) {
          from = o.turn && (ln.cells.find((c) => pen.last.includes(sq(c))) || ln.cells.find((c) => pen.run.includes(sq(c))));
          if (!from) return;
        }
        if (ln.ring) {
          const ring = ln.ring, m = ring.length, a = ring.indexOf(ln.cells[0]), b = ring.indexOf(ln.cells[ln.cells.length - 1]);
          [1, -1].forEach((way) => {
            const to = !ln.closed ? ring[way > 0 ? m - 1 : 0] : ln.full ? (way > 0 ? ring[b] : ring[a]) : way > 0 ? ring[(a - 1 + m) % m] : ring[(b + 1) % m];
            if (to !== at) out.push({ id: track + (way > 0 ? '+' : '-'), track, dir: ln.dir, way, cells: ln.cells, to, ring, closed: ln.closed, full: ln.full, over: ln.over, from });
          });
          return;
        }
        if (!STEP[ln.dir]) { if (from) return; out.push({ id: track, track, dir: ln.dir, way: 0, cells: ln.cells, to: ln.cells[ln.cells.length - 1] }); return; }      // a heap is no line: gone over once, and nowhere to go from there
        [1, -1].forEach((way) => { const to = this.edge(first, ln.dir, way); if (to && to !== at) out.push({ id: track + (way > 0 ? '+' : '-'), track, dir: ln.dir, way, cells: ln.cells, to, from }); });
      });
      return out;
    }
    /* the last square of the page that way */
    edge(from, dir, way) {
      const [dr, dc] = STEP[dir];
      let last = null;
      for (let r = from.r, c = from.c; ; r += dr * way, c += dc * way) { const q = R.Board.at(this.D, r, c); if (!q || q.margin) return last; if (!q.hole) last = q; }
    }
    /* every square of the page the pen runs over on such a line, in the order in which it does */
    along(ln, way) {
      let out = [];
      if (ln.ring) { const i = ln.ring.indexOf(ln.cells[0]); out = ln.closed && i > 0 && !ln.full ? ln.ring.slice(i).concat(ln.ring.slice(0, i)) : ln.ring.slice(); if (way < 0 && ln.closed && !ln.full) { const j = ln.ring.indexOf(ln.cells[ln.cells.length - 1]) + 1; out = ln.ring.slice(j).concat(ln.ring.slice(0, j)); } } else if (!STEP[ln.dir]) return ln.cells.slice();
      else {
        const [dr, dc] = STEP[ln.dir], a = this.edge(ln.cells.find((c) => !c.margin) || ln.cells[0], ln.dir, -1);
        for (let q = a; q && !q.margin; q = R.Board.at(this.D, q.r + dr, q.c + dc)) if (!q.hole) out.push(q);
      }
      return way < 0 ? out.reverse() : out;
    }
    /* the way it is going at the end of a line that bounces */
    headed(p) { const run = this.along(p, p.way), b = run[run.length - 1], a = run[run.length - 2] || b, dr = Math.sign(b.r - a.r) || 1, dc = Math.sign(b.c - a.c) || 1; return { dir: dr === dc ? 'd' : 'a', way: dr }; }
    /* What the pen has done since it touched the paper is in D.mem.pen, plain data that is replaced and never changed: {pulls, corners: how often it has turned, run: the
       squares it ran over, last: those of the last pull, both as numbers in D.cells, to: where it stands, passes: {track: how often}}. null when it is up */
    stretch(p) {
      const D = this.D, solid = !STEP[p.dir] && !p.ring, run = this.along(p, p.way), was = D.mem.pen || { pulls: 0, run: [], passes: {} }, last = run.map((c) => D.cells.indexOf(c));
      if (run.length) this.fire('sweep', Object.assign({}, p, { run }));
      this.crossOut([p]);
      D.mem.pen = Object.assign({}, was, { pulls: was.pulls + 1, corners: was.pulls, last, run: was.run.concat(last.filter((i) => !was.run.includes(i))), to: pos(p.to), passes: Object.assign({}, was.passes, { [p.track]: (was.passes[p.track] || 0) + 1 }) });
      /* in Computers there may be a hole in the page: the pen goes in where it stops, and is out again somewhere else */
      const out = solid ? null : this.foe('warp', p.to);
      let spot = solid ? null : out || (D.gravity ? R.Board.landing(D, p.to.c, 'X') : p.to), made = false;
      if (T().hold.mark && spot && R.Board.empty(spot)) { this.addX(spot, 'stroke'); made = true; }
      this.emit({ t: 'pull', id: p.id, dir: p.dir, way: p.way, cells: p.cells.map(pos), to: pos(p.to), made: made ? pos(spot) : null, out: out ? pos(out) : undefined, from: p.from ? pos(p.from) : undefined, ring: p.ring ? run.map(pos) : undefined });
      if (made) this.foe('stroked', spot);
      if (!D.over) this.fire('pulled', Object.assign({}, p, { run, spot, made: made ? spot : null, turned: was.pulls ? p.from || (was.to && this.at(was.to)) : null }));
      return solid || p.over || (D.gravity && spot !== p.to) ? null : out || p.to;
    }
    /* from edge to edge: the O's on that row, column or diagonal are gone. Not the ones that count as X's just now, in this line or in another one that is loaded */
    crossOut(lines) {
      const keep = new Set(this.loaded().flatMap((ln) => ln.cells));
      const hit = this.D.cells.filter((c) => c.m === 'O' && !keep.has(c) && lines.some((ln) => (ln.ring ? ln.ring.includes(c) : STEP[ln.dir] && trackOf(ln.dir, c) === trackOf(ln.dir, ln.cells[0]))));
      if (hit.length) this.destroy(hit, 'strike');
    }
    /* the pen comes off the paper: what was loaded and not drawn is crossed out as well, and a line that may skip may have grown by that */
    lift(drawn) {
      this.fire('lifting', drawn);
      if (T().hold.slash) this.crossOut(this.loaded().filter((ln) => !drawn.includes(trackOf(ln.dir, ln.cells.find((c) => !c.margin) || ln.cells[0], ln))));
      return this.loaded();
    }
    /* what the button does: along the first line, to where the X is of some use. Never to where it costs the last heart, if there is another way */
    plain() {
      const all = this.pulls(null, null), safe = this.run.hearts > 5 ? all : all.filter((p) => { const J = imagine(this.run, 'preview', this.shelf), q = J.pulls(null, null).find((x) => x.id === p.id); if (q) J.stretch(q); return J.D.over !== 'loss'; }), list = safe.length ? safe : all;
      return list.find((p) => R.Board.empty(p.to) && p.cells.some((c) => Math.abs(c.r - p.to.r) < 2 && Math.abs(c.c - p.to.c) < 2)) || list.find((p) => R.Board.empty(p.to)) || list[0];
    }
    /* ids: the way the pen went, the ids of pulls(), each asked from where the one before it ended. Nothing given: the plain stroke */
    blow(by, ids) {
      const D = this.D, K = T().hold, before = this.loaded(), drawn = [];
      if (!before.length || D.struck >= K.strikes) return;
      D.standing = false;                       // he is on his feet again: whatever comes now hurts
      D.struck++; D.strikes = (D.strikes || 0) + 1; D.mem.pen = null;
      this.emit({ t: 'strike', lines: before.map(lineOf), n: before.length, by: by || 'you', waited: D.since ? D.turn - D.since : 0 });
      let at = null, last = null;
      for (let i = 0; i < K.pulls && (i < (ids && ids.length ? ids.length : 1)); i++) {
        const p = (ids && ids.length ? this.pulls(at, drawn).find((q) => q.id === ids[i]) : null) || (i ? null : this.plain());      // a way that is not there is the button's
        if (!p) break;
        drawn.push(p.track); at = this.stretch(p); if (p.way) last = STEP[p.dir] ? p : Object.assign({}, p, this.headed(p));
        if (!at || D.over) break;
      }
      /* where it leaves the page. If this was the last blow it comes in on the next one from the other side */
      if (last) D.exit = { dir: last.dir, way: last.way, r: last.to.r / Math.max(1, D.size.rows - 1), c: last.to.c / Math.max(1, D.size.cols - 1) };
      if (D.over) return;                       // the last square cost what was left
      const lines = this.lift(drawn);
      this.emit({ t: 'lift', lines: lines.map(lineOf), n: lines.length, pulls: drawn.length });
      if (!this.sim) { const st = this.run.stats; st.strikes = (st.strikes || 0) + 1; st.pulls = Math.max(st.pulls || 0, drawn.length); }
      const n = this.resolveX();
      D.mem.pen = null;
      this.checkFoe();
      if (D.over) return;
      if (n >= 5) this.say('chain', undefined, { n });
      this.tell();
      if (K.again) { D.placesLeft += K.again; this.emit({ t: 'again', places: D.placesLeft }); }
    }
    /* One line all day: the stroke that finished the last one comes in at the opposite edge, and where it does an X of yours is waiting */
    enter(x) {
      const D = this.D, [dr, dc] = STEP[x.dir], R1 = D.size.rows - 1, C1 = D.size.cols - 1, dy = dr * x.way, dx = dc * x.way;
      let r = dy > 0 ? 0 : dy < 0 ? R1 : Math.round(x.r * R1), c = dx > 0 ? 0 : dx < 0 ? C1 : Math.round(x.c * C1), q = null;
      for (; (q = R.Board.at(D, r, c)) && !q.margin; r += dy, c += dx) {
        const spot = D.gravity ? R.Board.landing(D, c, 'X') : q;
        if (!spot || !R.Board.empty(spot)) continue;
        this.emit({ t: 'enter', dir: x.dir, way: x.way, r: spot.r, c: spot.c, at: pos(q) });
        this.addX(spot, 'enter');
        return;
      }
    }
    endTurn() {
      const D = this.D;
      this.ended = true;
      if (!T().hold) this.resolveX();
      if (this.cleared.size) this.foe('resolved', [...this.cleared]);
      this.checkFoe();
      if (D.over) return;
      /* he got up in the middle of it: what he did not feel is extra credit, paid on the spot, by the same table as a finished page */
      const tip = D.spare > 0 && T().pay.overkill.find(([x]) => D.spare >= x * D.foe.hpMax);
      if (tip) this.candy(tip[1], 'overkill');
      const n = T().hold ? 0 : this.ev.reduce((m, e) => (e.t === 'score' ? Math.max(m, e.step) : m), 0);
      if (n >= 5) this.say('chain', undefined, { n });
      this.foeTurn();
      if (!D.over) this.tell(true);
      if (!D.over && !this.sim) this.startTurn();
    }

    /* ============================================================ the foe, exactly as pencilled */
    foeTurn() {
      const D = this.D;
      this.pencilled(0);
      const reeling = D.reeling; D.reeling = false;
      this.aftermath();
      if (D.over) return;
      this.rub(reeling);
      if (D.gravity) this.settleAll();          // where an X is gone, what lay on it comes down, and it may come down in a line
      if (D.over) return;
      /* the clock, last: a page won before it ticks is paid for the turns it still showed */
      if (D.bell > 0) { D.bell--; if (D.bell <= 3) this.emit({ t: 'bell', left: D.bell }); if (!D.bell) this.say('bell'); } else { D.late++; this.hurt(D.late, 'bell'); this.checkFoe(); }
      if (D.over) return;
      D.streak = D.scored ? D.streak + 1 : 0;
      D.scored = false;
    }
    /* what was pencilled gets inked, from the i-th on */
    pencilled(i) {
      const D = this.D, places = D.plan.places, both = !!this.subject.twist.image, lost = new Set();
      if (both) places.forEach((q) => { if (this.took(this.at(q))) lost.add(q.pair); });      // both or neither
      for (; i < places.length; i++) {
        const pl = places[i], cell = this.at(pl);
        if (pl.fake) { this.twist('bluff', { cells: [pos(pl)] }); continue; }
        /* busy standing up: whatever it had pencilled for this turn never gets written */
        if (D.reeling) { this.emit({ t: 'rattled', r: pl.r, c: pl.c, to: null, reeling: true }); continue; }
        if (both && lost.has(pl.pair)) { if (this.took(cell)) this.rattle(pl, i + 1); else this.emit({ t: 'rattled', r: pl.r, c: pl.c, to: null, pair: pl.pair }); continue; }
        if (this.took(cell)) { if (!this.trial) this.rattle(pl, i + 1); continue; }
        this.wrote[i] = D.nextId;
        this.addO(cell, pl.kind === 'mask' ? null : pl.kind, 'foe');
      }
    }
    /* everything that happens to the page after they have written: lines, the special, the twist, covers coming off */
    aftermath() {
      const D = this.D;
      this.fall();
      this.settleAll();
      if (D.over) return;

      const sp = D.plan.special;
      if (sp && sp.in > 1) sp.in--;
      else if (sp) {
        const outer = this.ev;
        this.ev = [];
        /* somebody took a square they had pencilled: their hand shakes, and what they wanted most gets away */
        const shy = this.rattles && R.SUBJECTS[sp.id].special.marks && sp.cells.length > 1 ? sp.cells[0] : null, aimed = shy ? Object.assign({}, sp, { cells: sp.cells.slice(1) }) : sp;
        const out = this.subject.special.fire(this, aimed), inner = this.ev;
        this.ev = outer;
        const e = { t: 'special', id: sp.id, stage: out === 'fizzle' ? 'fizzle' : 'fire', cells: aimed.cells };
        if (shy) e.spared = pos(shy);
        ['row', 'col', 'dirs', 'popups', 'level'].forEach((k) => { if (sp[k] !== undefined) e[k] = sp[k]; });
        this.emit(e);
        this.say(out === 'fizzle' ? 'dodged' : 'special');
        inner.forEach((x) => outer.push(x));
        if (out !== true) D.plan.special = null;
        this.fall();
        this.settleAll();
        if (D.over) return;
      }
      this.foe('tick');
      this.fall();
      this.settleAll();
      if (D.over) return;

      this.expire();
      this.settleAll();                         // with gravity, a square that opens up can drop a mark into a line
    }
    /* You got there first. An X that scored on its way through still counts as having been there. */
    took(cell) { return !this.oFree(cell) || this.cleared.has(cell); }
    /* The O still lands somewhere, by luck, but never in a line of theirs: not now, and not after whatever else moves this turn. */
    rattle(pl, next) {
      const D = this.D, st = this.run.stats, outer = this.ev;
      this.rattles++; D.rattles++;
      if (!this.sim) { st.rattles++; st.rattlesPage = Math.max(st.rattlesPage, D.rattles); }
      this.ev = [];
      const cell = this.at(pl), gone = this.fire('rattled', cell.m === 'X' || this.cleared.has(cell)), pops = this.ev, kind = pl.kind === 'mask' || pl.kind === 'cavalry' ? null : pl.kind;
      this.ev = outer;
      let to = null;
      if (!gone && !pl.pair) {
        const later = D.plan.places.slice(next).filter((q) => !q.fake), busy = (c) => later.some((q) => (q.r === c.r || D.gravity) && q.c === c.c);
        const open = this.landings('O').filter((c) => !busy(c) && !(c.r === pl.r && c.c === pl.c) && !this.avoided(c));
        /* flustered: never by luck onto the square where your next X would score, if there is any other, and with gravity never straight onto your head */
        const kinder = (c) => (R.Board.runThrough(D, c, 'X') < 3 ? 0 : 1) + (D.gravity && c.c === pl.c ? 2 : 0);
        const list = this.rng.shuffle(open), by = [0, 1, 2, 3].flatMap((k) => list.filter((c) => kinder(c) === k));
        to = by.find((c) => this.harmless(c, kind, next, later)) || null;
      }
      this.emit({ t: 'rattled', r: pl.r, c: pl.c, to: to ? pos(to) : null });
      pops.forEach((e) => outer.push(e));
      this.say('rattled', 0.4);
      if (to) { this.addO(to, kind, 'foe'); (this.fumbled = this.fumbled || new Set()).add(to.id); }
    }
    /* does anything move marks about between now and your next turn? */
    get restless() {
      const D = this.D, tw = D.plan.twist || {}, sp = D.plan.special;
      return D.gravity || (sp && sp.in <= 1) || (tw.moves && tw.moves.length) || D.foe.subject === 'geography' || (D.foe.subject === 'astronomy' && D.turn % 2 === 0);
    }
    /* Would an O fumbled onto this square end up in one of their lines this turn? On a page that lies still that is a look
       around it. On any other the rest of the turn is played out on a copy, with the same luck. */
    harmless(cell, kind, next, later) {
      const D = this.D, spots = later.map((q) => this.at(q)).filter((c) => !this.took(c));
      spots.forEach((c) => { c.m = 'O'; });
      const near = R.Board.runThrough(D, cell, 'O') >= 3;
      spots.forEach((c) => { c.m = null; });
      if (near || !this.restless) return !near;
      const I = imagine(this.run, twinDice(this.rng), this.shelf);
      I.trial = true; I.rattles = this.rattles; I.luckless = this.luckless;
      I.cleared = new Set([...this.cleared].map((c) => I.D.cells[D.cells.indexOf(c)]));
      const c = I.addO(I.at(cell), kind, 'foe');
      I.fumbled = new Set(this.fumbled || []).add(c.id);
      I.pencilled(next);
      I.D.reeling = false;
      I.aftermath();
      return !I.unlucky;
    }
    /* every square a mark could end up on by being played */
    landings(who) {
      const D = this.D;
      const list = D.gravity
        ? Array.from({ length: D.size.cols }, (_, c) => R.Board.landing(D, c, who)).filter(Boolean)
        : R.Board.inner(D);
      return list.filter((c) => (who === 'O' ? this.oFree(c) : R.Board.empty(c)));
    }
    expire() {
      const D = this.D, open = {}, back = [];
      D.cells.forEach((c) => {
        if (c.blocked && c.since < D.turn && --c.blocked === 0) { (open[c.blockKind] = open[c.blockKind] || []).push(pos(c)); c.blockKind = null; }
        if (c.hole && c.holeFor && c.since < D.turn && --c.holeFor === 0) { c.hole = false; back.push(pos(c)); }
      });
      Object.keys(open).forEach((kind) => this.emit({ t: 'unblock', cells: open[kind], kind }));
      if (back.length) this.emit({ t: 'unhole', cells: back });
      this.fall();
    }

    /* ============================================================ a new turn */
    startTurn() {
      const D = this.D;
      this.dawn();
      if (D.over) return;
      if (!D.mem.low && D.foe.hp < D.foe.hpMax * 0.12) { D.mem.low = 1; this.say('low'); }
      this.plan();
      if (T().hold) { this.tell(true); this.reach(this.loaded(), true); }
    }
    /* what happens to the page before they pick up the pencil again. A page with no room left costs you, so R.threats plays this too */
    dawn() {
      const D = this.D;
      D.mem.pressed = [];
      D.struck = 0; if (T().hold) D.gone = []; this.cleared = new Set();      // what went yesterday is no answer to what they want today
      D.turn++; D.placesLeft = 1;               // an armed gadget waits for your next X, however long that takes
      this.fire('turnStart');
      this.emit({ t: 'turn', n: D.turn, bell: D.bell, places: D.placesLeft });
      this.fire('grow');
      this.fall();
      if (!this.landings('X').length) { this.crumple(); this.checkFoe(); }
    }
    crumple() {
      const D = this.D, info = { cost: T().pay.crumple, pay: 0 };
      this.fire('crumpled', info);
      const lost = T().hold ? this.loaded().map(lineOf) : [];
      this.emit(Object.assign({ t: 'crumple', cells: D.cells.filter((c) => c.m).map((c) => ({ r: c.r, c: c.c, id: c.id })) }, lost.length ? { lost } : null));
      D.cells.forEach((c) => { if (c.m) R.Board.wipe(c); });
      this.tell();
      if (!this.sim) this.run.stats.crumples++;
      this.say('crumple');
      if (info.pay) this.candy(info.pay, info.by);
      if (info.cost) this.hurt(info.cost, 'crumple');
      if (D.over || this.landings('X').length) return;
      /* everything left is covered: peel it */
      const covered = D.cells.filter((c) => c.blocked), holes = D.cells.filter((c) => c.hole && c.holeFor);
      covered.forEach((c) => { c.blocked = 0; c.blockKind = null; });
      if (covered.length) this.emit({ t: 'unblock', cells: cellsOf(covered), kind: null });
      holes.forEach((c) => { c.hole = false; c.holeFor = 0; });
      if (holes.length) this.emit({ t: 'unhole', cells: cellsOf(holes) });
    }

    /* The foe decides, in the open. */
    plan() {
      const D = this.D, K = T(), foe = D.foe, subj = this.subject;
      const old = D.plan && D.plan.special;
      D.reeling = D.standing = false; D.spare = 0;
      D.plan = { places: [], special: old || null, twist: null };
      if (foe.boss || D.guest) {                // on Honors V every kid does his own boss's special, once a fight
        D.cool--;
        if (!old && D.cool <= 0) {
          const got = subj.special.aim(this);
          if (got) {
            D.plan.special = Object.assign({ id: subj.id, in: K.specialWindup }, got);
            D.guest = null;
            const sp = R.SUBJECTS[D.plan.special.id].special;
            D.cool = Math.max(3, sp.cadence + R.mods(this.run).cadence - (foe.enraged ? K.enragedFaster : 0));
            const e = { t: 'special', id: D.plan.special.id, stage: 'telegraph', cells: D.plan.special.cells };
            ['row', 'col', 'dirs', 'popups', 'level'].forEach((k) => { if (got[k] !== undefined) e[k] = got[k]; });
            this.emit(e);
            this.say(this.subject.say['record' + cap(e.id)] ? 'record' + cap(e.id) : 'telegraph', undefined, { as: 'telegraph', not: foe.enraged && e.id !== 'computers' ? /\b(one|two|three)\b/i : null });      // from half health on there are more of them
          }
        }
      }
      D.plan.twist = Object.assign({ id: subj.id }, subj.twist.aim(this, D.tw));
      const sp = D.plan.special, due = sp && sp.in <= 1;
      const n = R.pencils(foe.os + (this.foe('extraOs') || 0) + (due && subj.special.extraOs ? subj.special.extraOs(this, sp) : 0), D.turn);
      D.plan.places = this.choose(n);
      this.fire('planned', D.plan.places);      // the last chance to push their pencil before anybody sees it
      this.foe('planned');
      if (due && !sp.cells.length && R.SUBJECTS[sp.id].special.extraOs && !sp.level) sp.cells = D.plan.places.map(pos);
      this.emit({ t: 'intent', places: D.plan.places.map((p) => ({ r: p.r, c: p.c, kind: p.kind, pair: p.pair })), special: copySpecial(D.plan.special), twist: D.plan.twist });
      const tw = D.plan.twist;
      if (tw.downbeat || D.plan.places.some((p) => p.pair) || (D.turn === 2 && (tw.x2 || tw.trinket || D.gravity))) this.gloat();
    }
    /* Pencil does not hang in the air. It thinks about the page after your move, but what it draws is the square the O falls to if
       you leave its column alone, so an X on that column is an X on that square. */
    drop(places) {
      const D = this.D, held = [];
      for (let i = 0; i < places.length; i++) {
        const cell = R.Board.landing(D, places[i].c, 'O');
        if (!this.oFree(cell)) { places.splice(i--, 1); continue; }
        places[i].r = cell.r; cell.m = 'O'; held.push(cell);
      }
      held.forEach((c) => { c.m = null; });
    }
    /* Pick n squares. A sharp foe first imagines your best move and plans for the page after it. */
    choose(n) {
      const D = this.D, foe = D.foe, tw = this.subject.twist, undo = [], places = [];
      const set = (cell, m) => { undo.push([cell, cell.m]); cell.m = m; };
      const inked = new Set(D.cells.filter((c) => c.m));        // it may think ahead, but it only writes on squares that are free now
      const wants = (this.foe('wants') || []).filter((c) => c && this.oFree(c) && !this.avoided(c));
      if (this.rng() < foe.wit) {
        let best = null, most = -1;
        this.landings('X').forEach((c) => { const w = this.worth(c, 'X') + this.rng() * 0.5; if (w > most) { most = w; best = c; } });
        if (best) {
          set(best, 'X');
          if (!D.gravity && !T().hold) R.Board.findLines(D, 'X').forEach((ln) => { if (ln.cells.includes(best)) ln.cells.forEach((c) => { if (c.m && !c.root && !c.lam) set(c, null); }); });
          this.guess = best;
        }
      }
      const sp = D.plan.special;
      const marked = (c) => sp && sp.cells.some((p) => p.r === c.r && p.c === c.c);
      const noise = (1 - foe.wit) * 26;
      const value = (c) => this.worth(c, 'O') + c.stain * 0.6 + this.rng() * noise - (marked(c) ? 30 : 0);
      const options = () => {
        return this.landings('O').filter((c) => c !== this.guess && !inked.has(c) && !this.avoided(c));
      };
      const total = n + (tw.masks ? 1 : 0);
      for (let i = 0; i < total; i++) {
        if (wants[i]) { D.oCount++; places.push({ r: wants[i].r, c: wants[i].c, kind: null }); set(wants[i], 'O'); continue; }
        const open = options();
        if (!open.length) break;
        if (tw.image) {
          let two = null, top = -1e9;
          open.forEach((c) => { const o = this.foe('image', c); if (!open.includes(o)) return; const w = o === c ? value(c) : value(c) + value(o); if (w > top) { top = w; two = o === c ? [c] : [c, o]; } });
          if (!two) break;
          D.oCount++; two.forEach((c) => { places.push({ r: c.r, c: c.c, kind: null, pair: D.oCount }); set(c, 'O'); });
          continue;
        }
        const kind = tw.oKind ? tw.oKind(this, D.oCount + 1) : null;
        D.oCount++;
        let best = null, most = -1e9;
        if (kind === 'cavalry') {
          open.forEach((c) => {
            const under = R.Board.at(D, c.r + 1, c.c);
            if (!open.includes(under)) return;
            const w = value(c) + value(under);
            if (w > most) { most = w; best = [c, under]; }
          });
        }
        if (best) {
          best.forEach((c) => { places.push({ r: c.r, c: c.c, kind: 'cavalry', pair: D.oCount }); set(c, 'O'); });
          continue;
        }
        open.forEach((c) => { const w = value(c); if (w > most) { most = w; best = c; } });
        places.push({ r: best.r, c: best.c, kind: tw.masks ? 'mask' : kind === 'cavalry' ? null : kind });
        set(best, 'O');
      }
      while (undo.length) { const [cell, m] = undo.pop(); cell.m = m; }
      this.guess = null;
      if (D.gravity) this.drop(places);
      if (tw.masks && places.length > n) places[this.rng.int(places.length)].fake = true;
      return places;
    }
  }

  /* ink, press and damage from a tally, exactly as the presenter adds it up */
  function replay(tally) {
    let ink = 0, press = 0;
    for (let i = 0; i < tally.length; i++) {
      const e = tally[i];
      if (e.ink) ink += e.ink;
      if (e.press) press += e.press;
      if (e.xpress) press *= e.xpress;
    }
    return { ink, press, damage: Math.floor(Math.min(T().damageCap, ink * press) + 1e-6) };
  }

  /* The same sum for the eye: ink x press, and then one factor for everything that multiplies, in the order in which it counts. ink * press * all of them = the damage, always.
       of: [{ x, lines: it counts as so many | id: a thing of yours | sticker | foe: their own trick, by: the things that made it count as more lines }] */
  function sumOf(tally) {
    const out = { ink: 0, press: 0, of: [] };
    (tally || []).forEach((e) => {
      if (e.ink) out.ink += e.ink;
      if (e.press) out.press += e.press;
      if (e.xpress) out.of.push(e.combo ? { x: e.xpress, lines: e.combo, by: e.by || [] } : e.sticker ? { x: e.xpress, sticker: e.sticker } : R.TRINKETS[e.id] || (R.CONTRABAND || {})[e.id] || (R.KITS || {})[e.id] ? { x: e.xpress, id: e.id } : { x: e.xpress, foe: e.id });
    });
    return out;
  }

  /* ============================================================ copies for imagining */
  const copySpecial = (sp) => (sp ? Object.assign({}, sp) : null);
  function copyDuel(D) {
    const cells = new Array(D.cells.length);
    for (let i = 0; i < cells.length; i++) cells[i] = R.Board.copyCell(D.cells[i]);
    const o = Object.assign({}, D);
    o.cells = cells; o.foe = Object.assign({}, D.foe); o.mem = Object.assign({}, D.mem); o.tw = Object.assign({}, D.tw); o.armed = Object.assign({}, D.armed);
    o.charges = Object.assign({}, D.charges); o.disabled = D.disabled.slice(); o.ghosts = D.ghosts.slice(); if (D.gone) o.gone = D.gone.slice();
    o.plan = { places: D.plan.places, special: copySpecial(D.plan.special), twist: D.plan.twist };
    return o;
  }
  /* the same luck, on the side: what really will come up, without using it up */
  const fate = U.rng(1), twin = U.rng(1);
  const twinDice = (rng) => { twin.state = rng.state === undefined ? 1 : rng.state; return twin; };
  function imagine(run, mode, shelf) {
    const copy = Object.assign({}, run);
    copy.duel = copyDuel(run.duel); copy.mem = Object.assign({}, run.mem); copy.usedPeriod = Object.assign({}, run.usedPeriod);
    const S = new Step(copy, mode);
    S._shelf = shelf || R.loadout(run);
    return S;
  }

  /* ============================================================ public */
  const live = (run) => !!run.duel && !run.duel.over;

  function startPage(run) {
    const node = R.here(run);
    if (!node || R.phase(run) !== 'page') return [];
    const who = node.foe, p = R.pageSpec(run, node), subj = R.person(who);
    run.rng = U.hash(run.seed + '/fight/' + run.period + '/' + node.id);      // every fight has its own dice: the same day is the same day for everybody
    if (run.box) run.box = Object.assign({}, run.box, { shut: false });
    const rows = p.size + (subj.twist.gravity ? 1 : 0), cols = p.size;
    const D = (run.duel = {
      size: { rows, cols }, gravity: !!subj.twist.gravity, cells: R.Board.makeCells(rows, cols),
      turn: 0, bell: p.bell, late: 0, streak: 0, scored: false, placesLeft: 1, placed: 0, over: null, finished: false,
      foe: { subject: who, boss: p.boss, solo: p.solo, name: p.boss ? subj.boss : subj.student, hp: p.hp, hpMax: p.hp, bite: p.bite, atk: p.bite, wit: p.wit, os: p.os, phase: 1, enraged: false },
      plan: { places: [], special: null, twist: null }, cool: R.TUNING.specialFirst, oCount: 0,
      charges: {}, armed: {}, disabled: [], ghosts: [], highlight: null,
      tw: {}, mem: {}, seq: 0, nextId: 1, rattles: 0, dealt: 0, excess: 0, topHit: 0, topTap: 0, guest: null,
    });
    if (run.period >= R.TUNING.periods - 1) { D.did = {}; D.by = {}; }      // somebody down the hall is taking notes
    run.carry.forEach(([r, c, stain]) => { const cell = R.Board.at(D, r, c); if (cell && !cell.margin) cell.stain = Math.min(R.TUNING.stainMax, stain); });
    const S = new Step(run);
    if (!run.carry.length) S.blot(R.TUNING.blot.n, R.TUNING.blot.stain);
    R.stickersOn(run).forEach((q) => { const cell = R.Board.at(D, q.r, q.c); if (!cell || cell.margin) return; cell.sticker = q.id; if (q.id === 'wetSpot') cell.stain = Math.max(cell.stain, R.TUNING.sticker.wet); });
    const bled = R.Board.inner(D).filter((c) => c.stain);
    if (bled.length) S.emit({ t: 'stain', cells: bled.map((c) => ({ r: c.r, c: c.c, stain: c.stain })), src: 'bleed' });
    /* they remember you: run.past = {subject: {won, lost, last: 'won'|'lost'}}, from the player's point of view */
    const past = (run.past || {})[who], met = past && (past.last === 'won' ? 'grudge' : p.boss && past.lost >= 3 ? 'thrice' : 'again'), hello = p.boss ? 'bossIntro' : 'intro';
    voice.state = run.voice; const again = met && voice() < 0.6; run.voice = voice.state;
    const pool = (R.VOICES || {}).shared || {}, two = p.os >= 2 && !run.mem.pencils;
    if (two) run.mem.pencils = 1;               // the first page of the day on which they write two: they say so
    S.say(two && !p.boss && pool.twoPencils ? 'twoPencils' : again ? met : hello, undefined, { as: hello });
    if (p.torn) S.tear();
    S.foe('start');
    const dino = R.Board.inner(D).find((c) => c.sticker === 'dino');
    if (dino) { const c = D.gravity ? R.Board.landing(D, dino.c, 'X') : dino; if (S.addX(c, 'dino')) S.sticker(dino, 'page'); }
    S.lead(p.lead);
    if (R.TUNING.hold && run.exit) S.enter(run.exit);
    D.guest = p.guest;
    /* page-start trinkets; Mystery Meat can add more while we are going through them */
    const done = new Set();
    for (let next; (next = (S.shelf.hooks.pageStart || []).find((t) => !done.has(t.id)));) { done.add(next.id); next.def.pageStart(S, next); }
    S.fall();
    run.trinkets.concat(D.ghosts).forEach((id) => { if (R.TRINKETS[id].kind === 'gadget') D.charges[id] = maxCharges(run, id); });
    S.startTurn();
    return S.close();
  }
  /* What a gadget costs right now, in candy; 0: it costs a use. One with a price and no number of uses works as long as you can pay */
  const endless = (id) => !!R.TRINKETS[id].price && !R.TRINKETS[id].values.uses;
  function cost(run, id) {
    const def = R.TRINKETS[id]; if (!def || !def.price) return 0;
    const n = def.price(run, R.current(run, id)); return R.count(run, 'skeletonKey') && R.grade(run, 'skeletonKey') > 2 ? Math.ceil(n / 2) : n;
  }
  function maxCharges(run, id) {
    if (endless(id)) return 1;
    const def = R.TRINKETS[id], extra = R.count(run, 'skeletonKey') ? R.val(run, 'skeletonKey', 'uses') : 0;
    return Math.max(0, R.val(run, id, 'uses') + extra - (def.per === 'period' ? run.usedPeriod[id] || 0 : 0));
  }

  function canPlace(run, r, c) {
    if (!live(run) || run.duel.placesLeft <= 0) return false;
    const cell = R.Board.at(run.duel, r, c);
    return R.Board.empty(cell) && (!run.duel.gravity || !!R.Board.landing(run.duel, c, 'X'));
  }
  function moves(run) { return live(run) && run.duel.placesLeft > 0 ? new Step(run, 'preview').landings('X').map(pos) : []; }

  function place(run, r, c) {
    if (!canPlace(run, r, c)) return [];
    const S = new Step(run);
    act(S, { r, c });
    return S.close();
  }
  function act(S, at) {
    S.tap(S.at(at));
    if (S.D.over) return;
    if (S.D.placesLeft <= 0 || !S.landings('X').length) S.rest(); else S.tell();
  }
  /* ---------- hold, strike, through ---------- */
  const settled = (D) => D.placesLeft <= 0;       // the X of this turn is down
  function canStrike(run) { return live(run) && !!T().hold && (run.duel.struck || 0) < T().hold.strikes && new Step(run, 'preview').loaded().length > 0; }
  /* holding is a decision only once the X is down and there is something to strike with */
  function canHold(run) { return canStrike(run) && (settled(run.duel) || !moves(run).length); }
  /* ids: the way the pen went, as R.stroke gives them; nothing: the plain stroke */
  function strike(run, ids) {
    if (!canStrike(run)) return [];
    const S = new Step(run);
    slash(S, ids);
    return S.close();
  }
  function slash(S, ids) {
    S.blow('you', ids);
    if (!S.D.over && (settled(S.D) || !S.landings('X').length)) S.rest();
  }
  function hold(run) {
    if (!canHold(run)) return [];
    const S = new Step(run);
    keep(S);
    return S.close();
  }
  function keep(S) { S.D.holds = (S.D.holds || 0) + 1; S.emit({ t: 'hold', n: S.D.loadN || 0 }); S.endTurn(); }
  /* ---------- the promise of a stroke ----------
     What a stroke comes to, to its very end: the blow itself, struck on a copy whose dice all fail. Whatever anybody says about a stroke before it is made is asked here and nowhere else,
     so that it is what happens. ids: the way of the pen as in strike(), none: what the button does. Nothing in the run changes.
       off, sum, ink, press, tally, tier, bleeds   the first of it: the lines that go off (the X the pen leaves may have made more of them), and see sumOf      parts, links, total   what every link of the chain adds, how many there are, and all of it: the number people see
       ends   'it': that was the last of them · 'round': he goes down and gets up again · 'you': the X the pen leaves costs your last heart (then the rest is what the line would have been) · null
              lethal, stands: the first two as two words
       sure   there is no luck in it, it comes to exactly that. Otherwise to that much at least, and what depends on luck is left out */
  const NOTHING = () => ({ off: [], sum: 0, tally: [], ink: 0, press: 0, tier: 0, bleeds: [], parts: [], links: 0, total: 0, ends: null, lethal: false, stands: false, sure: true });
  function worth(run, ids) {
    const S = imagine(run, 'preview'); S.sureOnly = true;
    const out = comes(S, () => { S.D.struck = 0; S.blow('you', ids); });
    if (out.links || S.D.over !== 'loss') return out;
    const I = imagine(run, 'preview'); I.sureOnly = true;
    return Object.assign(comes(I, () => I.resolveX()), { ends: 'you', lethal: false, stands: false });
  }
  /* A boss has rounds, like a match, and no blow goes through two of them. Whoever writes his health down writes this one: hp of max, floor: his whole health when it is over, n: which one, of: how
     many, left: how many are still to come. Everybody else has one round */
  function roundOf(foe) {
    const P = foe.boss ? T().phases[foe.subject === 'principal' ? 'principal' : 'boss'] : [], n = Math.max(1, Math.min(P.length + 1, foe.phase || 1)), at = (i) => Math.floor(foe.hpMax * P[i]), floor = n <= P.length ? at(n - 1) : 0;
    return { n, of: P.length + 1, left: P.length + 1 - n, floor, hp: Math.max(0, foe.hp - floor), max: Math.max(1, (n > 1 ? at(n - 2) : foe.hpMax) - floor) };
  }
  /* the way the button goes, for whoever draws it */
  const button = (run) => { const p = canStrike(run) && new Step(run, 'preview').plain(); return p ? [p.id] : []; };
  /* go: whatever sets it off, on such a copy */
  function comes(S, go) {
    const out = NOTHING(), foe = Object.assign({}, S.D.foe), from = S.ev.length, mark = foe.boss ? S.boundaries()[foe.phase - 1] : undefined;
    go();
    const first = S.steps[0];
    if (!first) return out;
    let i = 0, hp = foe.hp, sure = true;
    S.ev.slice(from).forEach((e) => { if (e.t !== 'score') return; const q = e.step ? S.steps[i++] : null; if (q) sure = q === first || q.sure; if (!sure) return; out.parts.push(e.damage); out.total += e.damage; out.links = Math.max(out.links, e.step); hp = e.hp; });
    out.off = first.x.lines.map(lineOf); out.sum = first.x.damage; out.tally = first.x.tally; out.ink = first.x.ink; out.press = first.x.press; out.tier = first.x.tier; out.bleeds = cellsOf(first.x.bled || []);
    out.lethal = hp <= 0; out.stands = !out.lethal && mark !== undefined && hp <= mark; out.ends = out.lethal ? 'it' : out.stands ? 'round' : null; out.sure = !!S.clean;
    return out;
  }
  /* What is loaded, and what it would come to if you struck now, with the button */
  function loaded(run) {
    const out = Object.assign({ lines: [], n: 0, can: false, since: 0, waited: 0 }, NOTHING());
    if (!live(run) || !T().hold) return out;
    const D = run.duel, lines = imagine(run, 'preview').loaded();
    if (!lines.length) return out;
    return Object.assign(out, { lines: lines.map(lineOf), n: lines.length, can: D.struck < T().hold.strikes, since: D.since || D.turn, waited: D.since ? D.turn - D.since : 0 }, worth(run));
  }
  /* The pen is on the paper: ids is the way it went so far ([]: it has not touched it yet). Where does it stand, where can it go from there, and what would go
     off if it were lifted now? For whoever draws the stroke under the thumb. Nothing in the run changes.
       { at: {r, c} | null, ways: [{ id, dir, way, cells, to, out: where it comes up again if there is a hole in the page at `to`, sweeps: [{r, c}], makes: lines loaded more than now, cost: hearts for the X it leaves there }], lines, n, made: [{r, c}], marks: every X that came up on the way [{r, c}], swept: [{r, c, id}], did: [{id, r, c}] what things of yours did on the way, and where }
     and with it everything worth() says about it: sum, total, links, ends, ... */
  function stroke(run, ids) {
    const out = Object.assign({ at: null, ways: [], lines: [], n: 0, made: [], marks: [], swept: [], did: [] }, NOTHING());
    if (!canStrike(run)) return out;
    const S = imagine(run, 'preview'), drawn = [];
    let at = null, stuck = false;
    (ids || []).forEach((id) => {
      const p = !stuck && S.pulls(at, drawn).find((q) => q.id === id);
      if (!p) { stuck = true; return; }
      drawn.push(p.track); at = S.stretch(p); stuck = !at;
    });
    S.ev.forEach((e) => { if (e.t === 'pull' && e.made) out.made.push(e.made); if (e.t === 'mark' && e.who === 'X') out.marks.push(pos(e)); if (e.t === 'destroy') e.cells.forEach((c) => out.swept.push(c)); if (e.src !== 'strike' && yours(e.src) && (e.t === 'mark' || e.cells)) out.did.push(Object.assign({ id: e.src }, pos(e.cells ? e.cells[0] : e))); });
    out.at = at && pos(at);
    /* every way is tried on a copy, and there the pen is lifted as well */
    const lines = drawn.length ? imagine(S.run, 'preview', S.shelf).lift(drawn) : S.loaded();
    out.lines = lines.map(lineOf); out.n = lines.length;
    if (!stuck && drawn.length < T().hold.pulls) out.ways = S.pulls(at, drawn).map((p) => {
      const J = imagine(S.run, 'preview', S.shelf), q = J.pulls(at && J.at(at), drawn).find((x) => x.id === p.id); J.stretch(q); const swept = J.ev.filter((e) => e.t === 'destroy').flatMap((e) => e.cells.map(pos));
      const hole = J.ev.find((e) => e.t === 'pull' && e.out);
      return { id: p.id, dir: p.dir, way: p.way, cells: p.cells.map(pos), to: pos(p.to), from: p.from ? pos(p.from) : undefined, ring: p.ring ? J.along(q, q.way).map(pos) : undefined, out: hole ? hole.out : undefined, sweeps: swept, makes: J.lift(drawn.concat(p.track)).length - lines.length, cost: J.lost || 0 };
    });
    return Object.assign(out, worth(run, ids));
  }
  /* 'x' an X still has to go down (you may strike first) · 'choose' it is down and something is loaded: strike or hold · null not in a duel */
  const turnOf = (run) => (!live(run) ? null : canHold(run) ? 'choose' : 'x');

  /* What an X here would do, as far as it is certain. Nothing in the run changes. */
  function preview(run, r, c) {
    if (!canPlace(run, r, c)) return null;
    const S = imagine(run, 'preview'), D = run.duel;
    S.sureOnly = true;
    const perks = S.nextPerks();
    const before = new Set(D.cells.filter((x) => x.m === 'X').map((x) => x.id));
    /* rattled: a square it wants, free before, that you get to first */
    const wanted = D.plan.places.filter((p) => !S.took(S.at(p)));
    const at = S.tap(S.at({ r, c }));
    const added = S.D.cells.filter((x) => x.m === 'X' && !before.has(x.id)).map(pos);
    const pending = S.D.placesLeft > 0 && S.landings('X').length > 0;
    const held = () => wanted.some((p) => S.took(S.at(p)));
    let blocks = pending && held();
    const loads = T().hold && !S.D.over ? S.loaded().map((ln) => cellsOf(ln.cells)) : [];
    if (!S.D.over) S.tell(true);                // whatever happens to a line the moment it is loaded
    /* and then it goes off as the button would do it: that is the number R.loaded gives when the X is down, and the one it was before was another */
    const w = comes(S, () => { if (T().hold && !S.D.over) { S.D.struck = 0; S.blow('you'); } else S.resolveX(); });
    if (!pending) blocks = held();
    const first = S.steps[0], sure = S.steps.filter((s) => s.sure);
    const out = {
      at: pos(at), added, perks, blocks, pending,
      lines: first ? first.x.lines.map((ln) => cellsOf(ln.cells)) : [], off: w.off, ink: w.ink, press: w.press, damage: w.sum, tally: w.tally, tier: w.tier, bleeds: w.bleeds,
      chainMin: w.links, total: w.total, parts: w.parts, ends: w.ends, landed: sure.reduce((n, s) => n + (s.wasted ? 0 : s.damage), 0),
      stands: w.stands, lethal: false, sure: !S.unsure, length: first ? Math.max(...first.x.lines.map((ln) => ln.len)) : 0, more: false,
    };
    /* loads: everything that would be loaded with an X here. can: you could strike with it this very turn */
    if (T().hold) { out.loads = loads; out.can = D.struck < T().hold.strikes; }
    out.lethal = sure.length > 0 && sure[sure.length - 1].hp <= 0;
    /* nobody loses more than there is up to where he gets up */
    if (out.stands && sure.length) out.landed = Math.min(out.landed, D.foe.hp - sure[sure.length - 1].hp);
    /* could it be more? If one of your dice was needed for the rest, or the rest is there and only its size is not certain */
    if (first && S.unsure && !out.lethal) out.more = S.lucky || !!S.loaded().length;
    return out;
  }
  /* ============================================================ the promise of the game
     Where their O's will be after their turn, and every line they will make, if you do nothing or put an X at `at`. Not a guess
     about the rules but the rules themselves, played on a copy with the luck that is really coming. What is not in here does not score. */
  const mark1 = (c) => c.r + ',' + c.c, lineKey = (ln) => ln.map(mark1).join(' ');
  function future(run, at, bluff, luckless, struck, rub) {
    fate.state = run.rng;
    const D = run.duel, I = imagine(run, fate), was = new Map(), plan = D.plan.places;
    I.luckless = !!luckless;
    if (bluff >= 0) I.D.plan.places = plan.map((p, i) => Object.assign({}, p, { fake: i === bluff }));
    D.cells.forEach((c) => { if (c.m === 'O') was.set(c.id, pos(c)); });
    if (at) I.tap(I.at(at));
    if (struck) I.blow();
    I.tell();                                   // their eraser goes where it will go
    I.rubs = rub;
    I.endTurn();
    /* follow every mark by its id: from where it was to the last place it was seen */
    const now = new Map(was), turned = new Set(), lines = [], marks = [];
    I.ev.forEach((e) => {
      if (e.t === 'mark' && e.who === 'O') now.set(e.id, { r: e.r, c: e.c });
      if (e.t === 'move') e.moves.forEach((m) => { if (now.has(m.id) && m.to && !turned.has(m.id)) now.set(m.id, m.to); });
      if (e.t === 'flip') e.cells.forEach((c) => { if (c.to === 'X') turned.add(c.id); else turned.delete(c.id); });      // not one of theirs any more
      if (e.t === 'foeLine') e.lines.forEach((ln) => lines.push(ln.cells));
    });
    for (const i in I.wrote) { const to = now.get(I.wrote[i]), p = plan[i]; marks.push(Object.assign({ r: to.r, c: to.c, i: +i, kind: 'write' }, to.r === p.r && to.c === p.c ? null : { from: pos(p) })); }
    was.forEach((from, id) => { const to = now.get(id), i = ((D.plan.twist && D.plan.twist.moves) || []).findIndex((m) => m.id === id); if (to.r !== from.r || to.c !== from.c) marks.push({ r: to.r, c: to.c, i, kind: 'move', from, id }); });
    /* no room left on the page after that? Then it is crumpled, what is loaded goes with it, and it costs as well */
    if (!I.D.over) I.dawn();
    const bin = I.ev.find((e) => e.t === 'crumple'), full = !!bin, lost = bin && bin.lost ? bin.lost.length : 0;
    return { marks, lines, full, lost, choice: I.choice || 0, cost: I.ev.reduce((n, e) => n + (e.t === 'hit' ? e.hearts : 0), 0), lethal: I.D.over === 'loss', unsure: I.unsure };
  }
  /* cost: the hearts that turn takes, all of it, after everything you own has had its say; lethal: it is all you have, and nothing saves you.
     Asked about a square, your own dice are taken to fail: a finger held down must not find out what luck is coming. Only a line of theirs that
     the real luck would add is shown as well, because what is not drawn does not score. sure: this is exactly what it costs. It is not when a die of
     yours was needed (dice: true) or when it depends on which mask is lying, or on which of the three squares they rub at: a full page is not full any more
     when an X goes, and with gravity something may come down. Then it is the worst case. full: the page is crumpled after that turn,
     lost: and so many loaded lines go with it. o.strike: what if you strike as well, this turn, before they write */
  function threats(run, at, o) {
    const struck = !!(o && o.strike);
    if (!live(run) || (at && !canPlace(run, at.r, at.c))) return { marks: [], lines: [], cost: 0, lethal: false, sure: true, full: false, lost: 0 };
    /* a bluff is not given away: every O that could be the real one counts */
    const list = run.duel.plan.places, worlds = list.some((p) => p.fake) ? list.map((p, i) => i).sort((a, b) => !!list[a].fake - !!list[b].fake) : [-1];
    const out = { marks: [], lines: [], cost: 0, lethal: false, sure: true, full: false, lost: 0 }, seen = new Set(), told = new Set(), prices = new Set();
    /* where an O ends up can depend on which of the others is the bluff: then it is drawn in both places */
    const add = (f, real) => {
      if (!real) f.marks.forEach((m) => { const id = m.kind + (m.kind === 'move' ? m.id : m.i) + mark1(m); if (!seen.has(id)) { seen.add(id); out.marks.push(m); } });
      f.lines.forEach((ln) => { const id = lineKey(ln); if (!told.has(id)) { told.add(id); out.lines.push(ln); } });
      out.cost = Math.max(out.cost, f.cost); out.lethal = out.lethal || f.lethal; prices.add([f.cost, f.lethal, f.full, f.lost].join()); out.full = out.full || f.full; out.lost = Math.max(out.lost, f.lost);
    };
    worlds.forEach((k) => {
      /* which of the three it is nobody can know. Mostly it makes no difference, and then it is as if it were none of them */
      const ask = (luckless, real) => {
        const f = future(run, at, k, luckless, struck, -1);
        if (!f.choice || !(f.full || run.duel.gravity)) add(f, real); else for (let i = 0; i < f.choice; i++) add(future(run, at, k, luckless, struck, i), real);
        return f;
      };
      if (ask(!!at).unsure && at) { out.dice = true; ask(false, true); }
    });
    out.sure = !out.dice && prices.size < 2;
    out.marks.sort((a, b) => (a.kind === b.kind ? a.i - b.i : a.kind === 'write' ? -1 : 1));
    if (at && out.lines.length) {
      const before = new Map(threats(run, null, o).lines.map((ln) => [lineKey(ln), ln])), here = run.duel.gravity ? R.Board.landing(run.duel, at.c, 'X') : at;
      if (out.lines.some((ln) => { const old = before.get(lineKey(ln)); return !old || old.some((c) => c.r === here.r && c.c === here.c); })) out.trap = true;
    }
    return out;
  }

  /* ============================================================ the red pen
     Which X would have changed the end of this page? Found by playing the last turns again, every square of them, with the same
     luck: whatever it says is true. tape = up to 8 {run: JSON string, r, c}, oldest first, taken before each R.place. */
  const read = (q) => JSON.parse(q.run);
  /* q.act: 'strike' | 'hold' | undefined for an X. Asked about another square it plays the X and strikes with whatever that loads */
  function retry(q, m) {
    const run = read(q);
    let ev = m === q && q.act === 'strike' ? strike(run) : m === q && q.act === 'hold' ? hold(run) : place(run, m.r, m.c);
    if (m !== q && canStrike(run) && settled(run.duel)) ev = ev.concat(strike(run));
    return { run, D: run.duel, total: tapTotal(ev) };
  }
  function drawn(run) {
    const D = run.duel, { rows, cols } = D.size;
    return { rows, cols, cells: R.Board.inner(D).map((c) => ({ r: c.r, c: c.c, m: c.m, stain: c.stain, hole: c.hole })), plan: D.plan.places.map(pos) };
  }
  /* one turn of the search at a time: state = step(tape, state) until state.done, then state.pen */
  function hindsightStep(tape, state) {
    const list = tape || [], n = list.length;
    if (!state) {
      if (!n) return { done: true, pen: null };
      const last = list[n - 1], end = retry(last, last), foe = end.D.foe;
      if (end.D.over !== 'loss') return { done: true, pen: null };
      const say = { left: foe.hp, max: foe.hpMax, top: Math.max(end.D.topTap || 0, 0), foe: foe.name, subject: foe.subject, boss: foe.boss };
      return { k: n - 1, say, last: end.D.phase, alive: null, bell: end.D.lostTo === 'bell', open: foe.boss && T().phases[foe.subject === 'principal' ? 'principal' : 'boss'].length >= foe.phase, done: false, pen: null };
    }
    if (state.done) return state;
    const st = Object.assign({}, state), done = (o) => Object.assign(st, { done: true, pen: Object.assign({ kind: 'far', r: null, c: null, back: 0, damage: 0 }, st.say, o) });
    const q = list[st.k], run = read(q), D = run.duel, back = n - 1 - st.k, wants = (m) => D.plan.places.some((p) => p.r === m.r && p.c === m.c);
    let best = null;
    /* the same page as the end of the tape: a page before this one does not count */
    const same = !st.id || st.id === D.foe.hpMax + D.foe.subject; st.id = st.id || D.foe.hpMax + D.foe.subject;
    if (same) moves(run).forEach((m) => {
      if (m.r === q.r && m.c === q.c) return;
      const t = retry(q, m), took = wants(m), w = t.D.over === 'win';
      if (w && (!best || t.total > best.total || (t.total === best.total && took && !best.took))) best = { r: m.r, c: m.c, total: t.total, took };
      if (!back && t.D.over !== 'loss') { const v = (took ? 1e6 : 0) + t.run.hearts * 1e3 + (t.total ? 1 : 0), a = st.alive; if (!a || v > a.v) st.alive = { r: m.r, c: m.c, total: t.total, took, v, page: null }; }
    });
    const fmt = U.fmt, page = drawn(run);
    if (st.alive && !back) st.alive.page = page;
    if (best) return done({ kind: back ? 'earlier' : 'win', r: best.r, c: best.c, back, damage: best.total, need: D.foe.hp, took: best.took, page, note: back ? `${count(back)} earlier. Here. That was the whole page.` : `Here. ${fmt(best.total)}. They had ${fmt(D.foe.hp)}.` });
    st.k--;
    if (st.k >= 0 && same) return st;
    const a = st.alive, S = st.say;
    if (a) return done({ kind: 'alive', r: a.r, c: a.c, damage: a.total, took: a.took, page: a.page, note: a.took ? 'They told you where. Take it from them.' : 'Here, and you live another turn.' });
    const end = drawn(read(list[n - 1]));
    if (S.top >= S.left && !st.open) return done({ kind: 'close', page: end, note: `One more like your ${fmt(S.top)} and they were done.` });
    if (st.bell) return done({ kind: 'bell', page: end, note: 'The bell got you. Finish sooner, or bring a Stopwatch.' });
    return done({ page: end, note: `They had ${Math.max(1, Math.round(100 * S.left / S.max))}% left. Bigger hits, not more turns.` });
  }
  const count = (n) => (n === 1 ? 'One turn' : n < 9 ? cap(COUNT[n]) + ' turns' : n + ' turns');
  function hindsight(tape) { let st = null; do st = hindsightStep(tape, st); while (!st.done); return st.pen; }
  hindsight.step = hindsightStep;

  /* One tap has one total: every line, link, copy and paste of it, whether or not there was anybody left standing to feel it.
     A Whoopee Cushion is not a hit of yours. */
  const tapTotal = (events) => Math.min(T().damageCap, events.reduce((n, e) => n + (e.t === 'score' && e.src !== 'whoopee' ? e.damage : 0), 0));
  /* 0..4: how much this day has been through, by its biggest hit: 1,000, 10,000, 100,000, 1,000,000 */
  const wear = (run) => [1e3, 1e4, 1e5, 1e6].filter((x) => run.stats.bestHit >= x).length;

  /* only what an X here is certain to take off their health: preview for somebody in a hurry. Asks nothing about legality */
  function peek(run, m, shelf) {
    const S = imagine(run, 'preview', shelf);
    S.sureOnly = true; S.tap(S.at(m)); S.resolveX();
    let n = 0;
    for (let i = 0; i < S.steps.length; i++) if (S.steps[i].sure && !S.steps[i].wasted) n += S.steps[i].damage;
    return n;
  }
  /* Is this square one line away from giving an X back? For the board: these are the ones worth a second look. */
  function primed(run, r, c) {
    const cell = R.Board.at(run.duel, r, c), T = R.TUNING;
    return !!cell && !cell.margin && !cell.hole && cell.stain < T.stainMax && (cell.stain + 1) % R.bleedEvery(run) === 0;
  }
  /* lines already on the page, waiting for the last X of the turn */
  function pending(run) {
    if (!live(run)) return [];
    return new Step(run, 'preview').loaded().map(lineOf);
  }

  /* ---------- gadgets ---------- */
  function targets(run, id) {
    if (!live(run)) return [];
    const t = R.loadout(run).byId[id];
    if (!t || t.def.kind !== 'gadget') return [];
    if (t.def.arms && run.duel.armed[id]) return [{}];
    if (!run.duel.charges[id]) return [];
    const S = new Step(run, 'preview');
    if (cost(run, id) > run.candy || (t.def.ready && !t.def.ready(S, t))) return [];
    return t.def.arms ? [{}] : t.def.aim(S, t);
  }
  const same = (a, b) => ['r', 'c', 'row', 'col', 'dir'].every((k) => a[k] === b[k]) &&
    ['from', 'to'].every((k) => (!a[k] && !b[k]) || (a[k] && b[k] && a[k].r === b[k].r && a[k].c === b[k].c));
  function gadget(run, id, target) {
    const tg = targets(run, id).find((x) => same(x, target || {}));
    if (!tg) return [];
    const S = new Step(run);
    useGadget(S, id, tg);
    return S.close();
  }
  function useGadget(S, id, tg) {
    const D = S.D, t = S.shelf.byId[id];
    if (t.def.arms) {
      if (D.armed[id]) { S.disarm(id); return; }
      D.armed[id] = true; if (!endless(id)) D.charges[id]--;
      S.pop(id, 'ready', { armed: true, left: D.charges[id] });
      return;
    }
    if (!endless(id) && (t.def.price || !S.fire('gratis', id))) D.charges[id]--;
    const pays = cost(S.run, id), os = D.cells.filter((c) => c.m === 'O').length;
    if (!S.sim) S.run.stats.gadgets++;
    if (t.def.per === 'period') S.run.usedPeriod[id] = (S.run.usedPeriod[id] || 0) + 1;
    S.pop(id, undefined, { used: true, target: tg, left: D.charges[id] });
    if (pays) S.spend(pays, id);
    t.def.use(S, t, tg);
    if (!D.over && !t.def.snack) S.fire('used', id);
    if (D.cells.filter((c) => c.m === 'O').length < os) S.say('erased', 0.6);
    S.fall();
    S.checkFoe();
    if (!D.over && (settled(D) || !S.landings('X').length)) S.rest(); else S.tell();
  }

  /* a line of dialogue for the cinematics: R.line(run, 'transform') */
  function line(run, key, subject) {
    voice.state = run.voice;
    const out = lineFor(run, R.person(subject || (run.duel && run.duel.foe.subject) || (R.here(run) || {}).foe), key, !!run.duel && run.duel.foe.boss);
    run.voice = voice.state;
    return out;
  }
  const cap = (s) => s[0].toUpperCase() + s.slice(1), COUNT = 'none one two three four five six seven eight nine ten eleven twelve'.split(' ');
  /* on a boss page the boss' own words come first; a count is written out, {N} in capitals */
  function lineFor(run, subject, key, boss, n, not) {
    const say = subject.say || {}, from = boss && say['boss' + cap(key)] ? 'boss' + cap(key) : key, all = !say[from] && R.VOICES && R.VOICES.shared && R.VOICES.shared[key];
    const s = fresh(run.said, all ? 'shared' + key : subject.id + from, all || say[from], voice, not), word = COUNT[n] || String(n);
    return s && s.replace(/\{n\}/g, word).replace(/\{N\}/g, word.toUpperCase()).replace(/\{hit\}/g, U.fmt(run.stats.bestHit)).replace(/\{boss\}/g, (R.SUBJECTS[run.beaten[run.beaten.length - 1]] || subject).boss);
  }
  /* Nobody repeats himself: every line in a slot is used once before any comes back. `said` belongs to the player, not to the
     day, and whoever starts a run hands it over */
  function fresh(said, slot, lines, roll, not) {      // not: a word that would be wrong just now
    if (!lines || !lines.length) return '';
    let used = Array.isArray(said[slot]) ? said[slot].filter((i) => i < lines.length) : [];
    if (used.length >= lines.length) used = used.slice(-1);
    const fits = lines.map((_, i) => i).filter((i) => !not || !not.test(lines[i])), some = fits.filter((i) => !used.includes(i)), left = some.length ? some : not ? fits : some, i = left.length ? left[Math.floor(roll() * left.length)] : 0;
    said[slot] = used.concat(i);
    return lines[i];
  }

  Object.assign(R, {
    cost, maxCharges, strike, stroke, hold, loaded, worth, sumOf, button, roundOf, canStrike, canHold, turnOf, slash, keep,
    Step, step: (run) => new Step(run), imagine, act, useGadget, replay, startPage, canPlace, moves, place, preview, peek, threats, hindsight, tapTotal, wear, primed, pending, targets, gadget, line, fresh,
    cell: (run, r, c) => R.Board.at(run.duel, r, c),
  });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

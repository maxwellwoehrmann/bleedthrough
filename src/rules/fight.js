/* TIC TAC GO — one fight. docs/HEART.md is what it is about.

     your turn   you write one mark (D.hand, dealt from your pencil case run.marks; what comes next is D.bag[0]). Knickknacks may give you more of them in a turn (S.more)
     lit         three or more of yours in a row (D.lit). Nothing goes off by itself
     GO          strikes first: they are reeling and lose their turn (daze; not twice in a row). Every lit line goes off as one attack: INK x PRESS (count). The X's leave the page (clear). The stroke runs over the whole row, column or slanted line: every O in its way is gone, and every square soaks, one layer for every stroke.
                 What comes back may be lit again: then it goes off again, a link of a chain, and nobody writes in between. GO never costs your mark: you may also press it before you write
     HOLD        they write, everything stays lit. Nobody ever writes over your X's. But they pay attention now (T.focus): they block the squares you need, and if they have a line coming they hit you before you strike
     theirs      one O, some of them two. Where they can finish three in a row next they have pencilled it in red at the start of your turn (D.plan): if you leave one open they take it, unless you strike first:
                 a GO! knocks the pencil out of their hand for this turn. Nothing else ever finishes a line of theirs, so nothing hits anybody who could not have seen it. Three O's in a row bite, and leave the page
     full        no square is left: what is lit goes off, or the page is turned. That costs hearts, and the soaked squares have bled through, a layer lighter

   place, go, hold and use return events: what happened, in order, complete, so that nobody has to work anything out again. In a look into the future (S.sim) nothing is said, counted or remembered.

   page {n,soaks,marks}      turn {n,hand,next,plan,takes,omen}      mark {r,c,who,k,id,src,slot?}      lit {lines,fresh,worth}      choose {risk}      hold {n}
   reel {src?} they lose this turn      go   {k,held,how,lines,parts,ink,press,damage}   k: 0 for the attack, 1 and on for the links of a chain      clear {who,k,cells,wiped,soaks}      hit {damage,hp,hpMax,tier,k}      chain {n,sum}
   his  {lines,hearts}      hurt {hearts,left,src}      full {hearts}      soak {cells:[{r,c,n}],src}      rub, flip, move, kind, shut, unshut, pop, spark, candy, heart, signs, omen, special, twist, phase, foeheal, say, win, loss
   docs/CONTRACTS.md has all of them */
(function (BT) {
  'use strict';
  const U = BT.util, R = (BT.Rules = BT.Rules || {}), T = () => R.TUNING, has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o || {}, k);
  const dice = U.rng(1), voice = U.rng(1), pos = (c) => ({ r: c.r, c: c.c });
  /* dice for a look into the future: whoever rolls them makes the answer uncertain, and gets the worst */
  const sure = (S) => { const f = () => { S.unsure = true; return 0.999; }; f.int = (n) => { if (n > 1) S.unsure = true; return 0; }; f.range = (lo) => { S.unsure = true; return lo; }; f.pick = (a) => { if (a.length > 1) S.unsure = true; return a[0]; }; f.shuffle = (a) => { if (a.length > 1) S.unsure = true; return a; }; return f; };

  /* what they say matters more or less. From 5 on it is news, and that can not wait (say) */
  const WORD = { intro: 9, bossIntro: 9, win: 9, defeat: 9, enrage: 8, final: 8, last: 7, late: 6, wake: 5, over: 5, page: 4, again: 3, bigScore: 3, telegraph: 3, special: 2, hold: 2, hit: 2, pass: 2, toll: 2 };

  const square = (r, c, i) => ({ r, c, i, m: null, k: null, id: 0, soak: 0, up: 0, at: 0, hand: false, by: null, shut: 0, why: null });      // by: somebody else has written it for you, and it looks like that (your little brother)
  const wipe = (c) => { c.m = null; c.k = null; c.id = 0; c.up = 0; c.at = 0; c.hand = false; c.by = null; };      // what has soaked in stays: it is in the paper
  const copyDuel = (D) => Object.assign({}, D, { cells: D.cells.map((c) => Object.assign({}, c)), foe: Object.assign({}, D.foe), tw: JSON.parse(JSON.stringify(D.tw)), mem: JSON.parse(JSON.stringify(D.mem)), hand: D.hand.slice(), bag: D.bag.slice(), plan: D.plan.slice(), lit: D.lit.slice(), signs: D.signs.slice(), omen: D.omen ? Object.assign({}, D.omen) : null, charges: Object.assign({}, D.charges), disabled: D.disabled.slice(), ghosts: D.ghosts.slice() });
  /* 1.5 O's a turn: one, two, one, two */
  R.pencils = (os, turn) => Math.floor(os * turn + 1e-9) - Math.floor(os * (turn - 1) + 1e-9);

  class Step {
    /* roll: nothing for the real thing, 'sure' for what is certain, or dice of your own to imagine with */
    constructor(run, roll) { this.run = run; this.D = run.duel; this.ev = []; this.sim = !!roll; this.hits = []; this.unsure = false; if (!roll) { dice.state = run.rng; this.rng = dice; } else this.rng = roll === 'sure' ? sure(this) : roll; this.rewards = null; this.born = 0; }
    close() { if (this.sim) return this.ev; const q = this.word, D = this.D; if (q && q.w < 5 && D.choosing) { this.ev.splice(this.ev.indexOf(q.e), 1); D.spoke = q.was; } else if (q) D.told = (D.told || []).concat(q.e.line); this.run.rng = dice.state; return this.ev; }
    emit(e) { if (!this.sim) this.ev.push(e); }      // whoever has to work out a long one asks sim first
    /* what lies on the shelf hardly ever changes, and everybody asks for it all the time */
    get shelf() { const D = this.D, tv = this.run.tv; if (!D) return R.loadout(this.run); const q = this.known; if (q && q.off === D.disabled && q.more === D.ghosts && q.over === !D.over && q.tv === tv) return q.shelf; return (this.known = { off: D.disabled, more: D.ghosts, over: !D.over, tv, shelf: R.loadout(this.run) }).shelf; }
    get subject() { return R.SUBJECTS[this.D.foe.subject]; }
    get G() { return R.geo(this.D.size.rows, this.D.size.cols); }
    at(p) { return typeof p === 'number' ? this.D.cells[p] || null : p && p.r >= 0 && p.c >= 0 && p.r < this.D.size.rows && p.c < this.D.size.cols ? this.D.cells[p.r * this.D.size.cols + p.c] : null; }

    /* ---------- who has a say. Knickknacks, the kit and armed things (fire, sum), marks on the page (marks), the other one's trick (foe) ---------- */
    fire(hook, a, b) { const list = this.shelf.hooks[hook]; let any = false; if (list) for (const t of list) if (t.def[hook](this, t, a, b) === true) any = true; return any; }
    sum(hook, a, b, tell) { const list = this.shelf.hooks[hook]; let n = 0; if (list) for (const t of list) { const x = t.def[hook](this, t, a, b); if (x) { n += x; if (tell) tell(t.id, x); } } return n; }
    marks(hook, a, b) { for (const c of this.D.cells) if (c.m === 'X' && c.k) { const d = R.MARKS[c.k]; if (d && d[hook]) d[hook](this, c, a, b); } }
    /* once it is over their trick is over as well */
    foe(hook, a, b) { const tw = this.subject.twist; return tw && tw[hook] && (!this.D.over || hook === 'won') ? tw[hook](this, this.D.tw, a, b) : undefined; }
    pop(id, text, o) { this.emit(Object.assign({ t: 'pop', id }, text === undefined ? null : { text }, o)); }
    spark(c, text) { this.emit({ t: 'spark', r: c.r, c: c.c, k: c.k, text }); }
    /* what they have drawn on the page (docs/CONTRACTS.md, Signs) */
    signs(list) { this.D.signs = list || []; this.emit({ t: 'signs', signs: this.D.signs }); }
    twist(stage, o) { this.emit(Object.assign({ t: 'twist', id: this.subject.id, stage }, o)); }
    /* they say something. One line a step, the one that matters most (WORD), then three turns of silence for everything that is not news, nothing while you have to decide (close), and never the same twice in a fight. True: it has been said */
    say(key, chance, o = {}) {
      const run = this.run, D = this.D, old = this.word, w = WORD[key] || WORD[o.as] || 1; if (this.sim || this.subject.mute || (old ? old.w >= w : w < 5 && D.turn - D.spoke < 3)) return false;
      voice.state = run.voice; const s = chance === undefined || voice() < chance ? R.lineFor(run, this.subject, key, D.foe.boss, o, voice) : ''; run.voice = voice.state; if (!s || (D.told || []).includes(s)) return false;
      const e = { t: 'say', key: o.as || key, line: s }; if (old) this.ev.splice(this.ev.indexOf(old.e), 1); this.word = { e, w, was: old ? old.was : D.spoke }; D.spoke = D.turn; this.emit(e); return true;
    }

    /* ---------- candy, hearts, their health ---------- */
    candy(n, src) { const run = this.run; if (!n) return; run.candy = Math.max(0, run.candy + n); if (!this.sim) { const st = run.stats; st.candyMax = Math.max(st.candyMax, run.candy); if (n > 0) st.candyEarned += n; else st.candySpent -= n; } this.emit({ t: 'candy', delta: n, left: run.candy, src }); }
    pay(n, id) { if (n > 0) { if (this.rewards) this.rewards.push({ src: id, candy: n }); this.candy(n, id); } }
    hurt(n, src) {
      const run = this.run, D = this.D, q = { n, src }; if ((D && D.over) || n <= 0) return; this.fire('hurt', q); q.n = Math.round(q.n); if (q.n <= 0) return;
      const took = Math.min(run.hearts, q.n); run.hearts -= took; if (!this.sim) { run.stats.hits++; run.stats.heartsLost += took; } this.lost = (this.lost || 0) + took; this.emit({ t: 'hurt', hearts: q.n, left: run.hearts, src });
      if (run.hearts <= 0 && D && !this.fire('dying')) { D.over = 'loss'; D.lostTo = src; D.short = q.n - took + 1; this.say('win'); this.emit({ t: 'loss' }); return; }
      if (src === 'line') this.say(run.hearts <= 3 ? 'last' : D.lit.length ? 'page' : 'hit', run.hearts <= 3 || D.lit.length ? 1 : 0.6); this.fire('wounded', q);
    }
    /* No single GO! carries a boss past the end of a round, chain and all (rose): he goes down, and he gets up again. What is still lit then is there for the next one */
    rounds() { const f = this.D.foe; return f.boss ? (T().rounds[f.subject] || T().rounds.boss).map((x) => Math.floor(f.hpMax * x)) : []; }
    floor() { const f = this.D.foe; return this.rounds().slice(f.phase - 1).find((hp) => hp < f.hp) || 0; }
    tier(n) { const x = n / this.D.foe.hpMax; return x < 0.08 ? 0 : x < 0.2 ? 1 : x < 0.38 ? 2 : x < 0.65 ? 3 : x < 1.3 ? 4 : 5; }
    hit(n, k, src) {
      const D = this.D, f = D.foe, floor = this.floor(), was = f.hp; n = Math.min(T().cap, Math.floor(n)); if (D.over || n <= 0 || this.rose) return; f.hp = Math.max(floor, was - n); D.dealt += n; this.hits.push(n); if (!floor) D.excess += Math.max(0, n - was);
      this.emit({ t: 'hit', damage: n, hp: f.hp, hpMax: f.hpMax, tier: this.tier(n), k: k || 0, src, rest: n > was - f.hp });
      if (f.hp <= 0) { D.over = 'win'; this.say('defeat'); this.emit({ t: 'win' }); return; }
      const marks = this.rounds(); while (f.phase <= marks.length && f.hp <= marks[f.phase - 1]) { f.phase++; f.enraged = true; this.rose = !!this.blowing; this.emit({ t: 'phase', n: f.phase }); this.say(f.phase > 2 && (this.subject.say || {}).final ? 'final' : 'enrage', undefined, { as: 'enrage' }); this.foe('phase', f.phase); }
      const s = this.subject; if (s.solo) { const at = (s.twist || {}).worse || [0.5]; while ((f.worse || 0) < at.length && f.hp <= f.hpMax * at[f.worse || 0]) { f.worse = (f.worse || 0) + 1; f.enraged = true; this.emit({ t: 'phase', n: f.worse + 1, solo: true }); this.say('enrage'); this.foe('phase', f.worse + 1); } }
    }
    mend(n) { const f = this.D.foe, x = Math.min(f.hpMax - f.hp, Math.ceil(n)); if (x > 0 && f.hp > 0) { f.hp += x; this.emit({ t: 'foeheal', amount: x, hp: f.hp, hpMax: f.hpMax }); } }

    /* ---------- marks on the page ---------- */
    open(who) { return this.D.cells.filter((c) => !c.m && !c.shut && !(who === 'O' && this.shuns(c))); }
    /* he will not write here if he has any choice */
    shuns(c) { return this.fire('shuns', c); }
    /* what a mark really is when it is written now: a copycat is whatever you wrote last (D.last) */
    kind(k) { const d = k && R.MARKS[k]; return d && d.becomes ? d.becomes(this) || 'x' : k; }
    /* may this mark go here? Some may be written on top of an O */
    fits(c, k) { k = this.kind(k); return !!c && !c.shut && (!c.m || (c.m === 'O' && ((k && R.MARKS[k].over) || this.fire('over', c, k))) || (c.m === 'X' && this.fire('again', c, k))); }
    /* an X appears: by hand (slot) or by itself (src says why). What it does at once is up to its kind */
    put(c, k, src, o) { const q = this.lay(c, k, src, o); if (q) this.settle(q, src); return q; }
    /* the two halves of it, for whoever writes several at once (a page that is folded): first all of them are there, and only then has anybody a say in it */
    lay(c, k, src, o) {
      const D = this.D, was = k; if (D.over || !this.fits(c, k)) return null; k = this.kind(k); if (src === 'hand') D.last = k; const on = c.m === 'O', own = c.m === 'X' ? { k: c.k, up: c.up } : null; if (on) this.emit({ t: 'rub', cells: [{ r: c.r, c: c.c, id: c.id, who: 'O' }], src: k || src }); wipe(c);
      c.m = 'X'; c.k = k && k !== 'x' ? k : null; c.id = D.nextId++; c.at = ++D.seq; c.hand = src === 'hand'; c.by = (o && o.by) || null; this.emit(Object.assign({ t: 'mark', r: c.r, c: c.c, who: 'X', k: c.k, id: c.id, src }, was !== k ? { was } : null, o));
      if (on) this.fire('robbed', c); if (own) this.fire('coat', c, own); return c;
    }
    settle(c, src) { if (++this.born > 24) return; if (c.k && R.MARKS[c.k].wrote) R.MARKS[c.k].wrote(this, c); this.fire('wrote', c, src); this.foe('wrote', c, src); }      // marks that make marks that make marks: at some point it is enough
    scrawl(c, k, src, o) { const D = this.D; if (D.over || !c || c.m || c.shut) return null; wipe(c); c.m = 'O'; c.k = k || null; c.id = D.nextId++; c.at = ++D.seq; this.emit(Object.assign({ t: 'mark', r: c.r, c: c.c, who: 'O', k: c.k, id: c.id, src: src || 'foe' }, o)); return c; }
    rub(cells, src) { const L = cells.filter((c) => c && c.m); if (!L.length) return 0; this.emit({ t: 'rub', cells: L.map((c) => ({ r: c.r, c: c.c, id: c.id, who: c.m })), src }); L.forEach(wipe); return L.length; }
    flip(cells, to, src) { const L = cells.filter((c) => c && c.m && c.m !== to); if (!L.length) return 0; L.forEach((c) => { c.m = to; c.k = null; c.up = 0; c.hand = false; c.by = null; }); this.emit({ t: 'flip', cells: L.map((c) => ({ r: c.r, c: c.c, id: c.id, to })), src }); if (to === 'X') for (const c of L) if (++this.born < 25) this.fire('wrote', c, src); return L.length; }
    /* marks change places all at once: [{from, to}] with to = null for off the page */
    move(list, src) { const kept = list.map((q) => Object.assign({}, q.from)); this.emit({ t: 'move', moves: list.map((q) => ({ id: q.from.id, from: pos(q.from), to: q.to ? pos(q.to) : null })), src }); list.forEach((q) => wipe(q.from)); list.forEach((q, j) => { if (q.to) { const { m, k, id, up, at, hand, by } = kept[j]; Object.assign(q.to, { m, k, id, up, at, hand, by }); } }); }
    /* it turns into another kind where it stands. k 'x': a plain X */
    turns(c, k) { const was = c.k; c.k = k && k !== 'x' ? k : null; this.emit({ t: 'kind', r: c.r, c: c.c, id: c.id, k: c.k, was }); }
    /* a mark that is gone for good: there is a plain X in the case again */
    shatter(c) { const run = this.run, i = run.marks.indexOf(c.k); if (i >= 0) { run.marks = run.marks.slice(); run.marks[i] = 'x'; } this.emit({ t: 'shatter', r: c.r, c: c.c, id: c.id, k: c.k }); }
    shut(cells, why, turns) { const L = cells.filter((c) => c && !c.m && !c.shut); L.forEach((c) => { c.shut = turns || 99; c.why = why; }); if (L.length) this.emit({ t: 'shut', cells: L.map(pos), why, turns: turns || 99 }); return L.length; }
    /* the paper soaks: n layers more (or fewer) on these squares */
    soak(cells, n, src) { const top = T().soakMax + this.sum('deeper'), L = []; for (const c of cells) { if (!c) continue; const v = Math.max(0, Math.min(top, c.soak + n)); if (v !== c.soak) { c.soak = v; L.push({ r: c.r, c: c.c, n: v }); } } if (L.length) this.emit({ t: 'soak', cells: L, src }); return L.length; }
    /* is this square as wet as paper gets? */
    drenched(c) { return c.soak >= T().soakMax; }

    /* ---------- lines ---------- */
    /* what counts as a line of yours: what you carry may bend it (R.lines has the list), their trick as well */
    shapes(who) { const o = Object.assign({}, this.foe(who === 'O' ? 'theirShapes' : 'yourShapes')); if (who !== 'O') { this.fire('shapes', o); for (const c of this.D.cells) if (c.m === 'X' && c.k && R.MARKS[c.k].shapes) R.MARKS[c.k].shapes(this, c, o); } return o; }
    /* does this square count as an X of yours? As an O of theirs? */
    mine(c) { return c.m === 'X' ? !(c.k && R.MARKS[c.k].dud) : !!this.shelf.hooks.counts && this.fire('counts', c); }
    rows(who) {
      const D = this.D, free = (i) => !D.cells[i].m && !D.cells[i].shut; if (who === 'O') return R.lines(this.G, (i) => D.cells[i].m === 'O', free, this.shapes('O'));
      const L = R.lines(this.G, (i) => this.mine(D.cells[i]), free, this.shapes('X')); for (const c of D.cells) if (c.k && c.m === 'X' && R.MARKS[c.k].lights) for (const l of R.MARKS[c.k].lights(this, c, L) || []) if (!L.some((q) => q.key === l.key)) L.push(l); return L;
    }
    /* what is lit now? Told whenever it changes. And whatever they have announced is looked at again (moved): somebody may have rubbed out, turned or moved something. quiet: not now. Between two links of a chain they hear of it when it is over (went), and after their own turn the next one begins with it */
    refresh(quiet) {
      const D = this.D; if (D.over) return; if (!quiet) this.foe('moved'); if (D.plan.length) { const q = D.plan.filter((i) => !D.cells[i].m && !D.cells[i].shut && this.wins(D.cells[i])); if (q.length !== D.plan.length) { D.plan = q; this.emit({ t: 'plan', plan: q.map((i) => pos(D.cells[i])) }); } }
      const L = this.rows('X'); if (!L.length && !D.lit.length) return; const keys = L.map((l) => l.key), was = D.lit, fresh = L.filter((l) => !was.includes(l.key)), same = !fresh.length && keys.length === was.length; D.lit = keys; if (same) return;
      if (fresh.length) this.fire('lit', fresh, was); if (!this.sim) this.emit({ t: 'lit', lines: L.map((l) => this.told(l)), fresh: fresh.map((l) => l.key), worth: worth(this.run) });
    }
    told(l) { return { cells: l.i.map((i) => pos(this.D.cells[i])), dir: l.dir, len: l.len, key: l.key }; }

    /* ---------- INK x PRESS ---------- */
    /* x: { k: 0 for GO itself, 1 and on for the links of a chain, lines, held }. Every X counts once, in the first of its lines: INK, more of it on soaked paper. Every line is PRESS, and so is every square that is soaked right through. Then whatever adds, then whatever multiplies. parts is what the counting shows, in its order:
       {line,r,c,ink,soak?} an X   {line,press,len} a line   {line,press,soaked,cells} what is soaked right through in it   {id,ink|press|xpress,line?,r?,c?} a knickknack   {k,r,c,ink|press|xpress} a special mark   {link,press} a link of a chain   {foe:true,ink|press|xpress} their trick */
    count(x) {
      const D = this.D, K = T(), show = !this.sim, parts = show ? [] : null, seen = new Set(), add = (o) => { if (show) parts.push(o); }; let ink = 0, press = 0; x.n = x.lines.length;
      x.lines.forEach((l, j) => {
        let own = 0, p = R.presses(l.len); const wet = [];
        for (const i of l.i) {
          const c = D.cells[i], d = c.k ? R.MARKS[c.k] : null; if (seen.has(c)) continue; seen.add(c); if (c.soak >= K.soakMax) wet.push(c); let v = (c.m === 'X' ? (d && d.ink !== undefined ? d.ink : K.ink) : 0) + c.up + c.soak * K.soakInk; if (d && d.more) v += d.more(this, c, l, x); own += v; add({ line: j, r: c.r, c: c.c, ink: v, soak: c.soak });
          own += this.sum('ink', c, { line: l, x }, (id, n) => add({ id, line: j, r: c.r, c: c.c, ink: n }));
        }
        own += this.sum('lineInk', l, x, (id, n) => add({ id, line: j, ink: n })); add({ line: j, press: p, len: l.len }); if (wet.length && K.soakPress) { const n = wet.length * K.soakPress; p += n; add({ line: j, press: n, soaked: true, cells: wet.map(pos) }); } p += this.sum('linePress', l, x, (id, n) => add({ id, line: j, press: n })); ink += own; press += p; l.ink = own; l.press = p;
      });
      x.cells = [...seen]; if (x.k) { const n = K.chainPress * x.k + this.sum('link', x); press += n; add({ link: x.k, press: n }); }
      for (const c of x.cells) if (c.m === 'X' && c.k) { const d = R.MARKS[c.k], n = typeof d.press === 'function' ? d.press(this, c, x) : d.press; if (n) { press += n; add({ k: c.k, r: c.r, c: c.c, press: n }); } }
      const more = this.sum('moreInk', x, null, (id, n) => add({ id, ink: n })), tax = this.foe('ink', x) || 0; ink += more + tax; if (tax) add({ foe: true, ink: tax });
      press += this.sum('press', x, null, (id, n) => add({ id, press: n })); const p2 = this.foe('press', x) || 0; press += p2; if (p2) add({ foe: true, press: p2 });
      const by = (id, n) => { if (n && n !== 1) { press *= n; add(Object.assign({ xpress: n }, id)); } };
      for (const c of x.cells) if (c.m === 'X' && c.k && R.MARKS[c.k].xpress) { const d = R.MARKS[c.k]; by({ k: c.k, r: c.r, c: c.c }, typeof d.xpress === 'function' ? d.xpress(this, c, x) : d.xpress); }
      for (const t of this.shelf.hooks.xpress || []) by({ id: t.id }, t.def.xpress(this, t, x)); by({ foe: true }, this.foe('xpress', x));
      x.ink = Math.max(0, Math.round(ink)); x.press = Math.max(0, Math.round(press * 100) / 100); x.damage = Math.min(K.cap, Math.round(x.ink * x.press)); x.parts = parts; return x;
    }
    /* What the thing you brought has added to this one: the same count again without it. The bag says so (kits.js, now) */
    owed(x) { const id = 'kit_' + this.run.kit, m = this.run.mem; if (!x.parts.some((p) => p.id === id)) return; let ink = 0, press = 0; for (const p of x.parts) if (p.id !== id) { ink += p.ink || 0; press = (press + (p.press || 0)) * (p.xpress || 1); } m.gave = (m.gave || 0) + Math.max(0, x.damage - Math.round(Math.max(0, Math.round(ink)) * Math.max(0, Math.round(press * 100) / 100))); m.hits = (m.hits || 0) + 1; }
    /* The page as it goes off, for the report card: run.best is the attack that hit hardest today */
    photo(x) { const D = this.D; if (!x.k) D.mem.top = null; if (!D.mem.top || x.damage > D.mem.top.damage) D.mem.top = { rows: D.size.rows, cols: D.size.cols, marks: D.cells.map((c) => (c.m === 'X' ? c.k || 'x' : c.m)), soaks: D.cells.map((c) => c.soak), lines: x.lines.map((l) => l.i.slice()), ink: x.ink, press: x.press, damage: x.damage, held: x.held }; }
    /* GO. One link after the other, until nothing is lit any more */
    blow(how) { this.blowing = true; try { return this.links(how); } finally { this.blowing = this.rose = false; } }
    links(how) {
      const D = this.D, held = D.held, st = this.run.stats, gone = {}, face = (l) => l.key + '/' + l.i.map((i) => D.cells[i].id).join('.'); let k = 0, last = null; D.sum = 0;
      for (;;) {
        const x = { k, held, how, lines: this.rows('X').filter((l) => (gone[face(l)] || 0) < 2) }; if (!x.lines.length || D.over || k > T().links) break; if (!k) { D.goes++; this.fire('going', x); this.marks('going', x); x.lines = this.rows('X'); if (!x.lines.length) break; }
        x.lines.forEach((l) => { gone[face(l)] = (gone[face(l)] || 0) + 1; }); this.count(x); last = x; if (!this.sim) { this.emit({ t: 'go', how, k, held, lines: x.lines.map((l) => Object.assign(this.told(l), { ink: l.ink, press: l.press })), parts: x.parts, ink: x.ink, press: x.press, damage: x.damage }); this.photo(x); this.owed(x); st.linesMax = Math.max(st.linesMax || 0, x.lines.length); }
        for (const c of x.cells) if (c.m === 'X' && c.k && R.MARKS[c.k].off) R.MARKS[c.k].off(this, c, x);
        D.sum += x.damage; this.clear(x); this.hit(x.damage, k++); if (D.over) break; this.marks('went', x); this.fire('cleared', x); this.foe('cleared', x); if (D.over) break; D.lit = []; this.refresh(true); if (this.rose) break;
      }
      if (!last) return false; D.held = 0; D.links = k; last.links = k; last.sum = D.sum;
      if (!this.sim) { if (D.sum > st.bestHit && D.mem.top) this.run.best = Object.assign({}, D.mem.top, { sum: D.sum, links: k, foe: D.foe.subject, boss: !!D.foe.boss, period: this.run.period }); st.bestHit = Math.max(st.bestHit, D.sum); st.damage = Math.min(T().cap, st.damage + D.sum); st.heldMax = Math.max(st.heldMax || 0, held); st.goes = (st.goes || 0) + 1; st.chainMax = Math.max(st.chainMax || 0, k); if (k > 1) this.emit({ t: 'chain', n: k, sum: D.sum }); }
      if (D.over) return true; this.fire('went', last); this.foe('went', last); const big = this.tier(D.sum) > 1; this.say(k > 1 ? 'again' : big ? 'bigScore' : 'score', k > 1 || big ? 0.8 : 0.4, { n: k }); return true;
    }
    /* The X's of the lines leave the page: they are the attack. The stroke runs over the whole row, column or slanted line: every O in its way is washed off, and every square soaks, one layer for every stroke */
    clear(x) {
      const D = this.D, K = T(), G = this.G, own = x.cells.filter((c) => c.m), stay = own.filter((c) => (c.m === 'X' && c.k && R.MARKS[c.k].stays) || this.fire('stays', c, x)), go = own.filter((c) => !stay.includes(c)), over = {}, strokes = new Set();
      for (const l of x.lines) for (const q of G.rays) if (q.dir === l.dir && q.i.includes(l.i[0]) && q.i.includes(l.i[l.i.length - 1])) strokes.add(q); strokes.forEach((q) => q.i.forEach((i) => { over[i] = (over[i] || 0) + 1; }));
      if (!this.sim) { const st = this.run.stats; st.longest = Math.max(st.longest || 0, ...x.lines.map((l) => l.len)); } x.wiped = this.fire('sticks', x) ? [] : D.cells.filter((c) => over[c.i] && c.m === 'O' && !own.includes(c)); const top = K.soakMax + this.sum('deeper'), soaks = [], wet = this.subject.mute ? [] : D.cells.filter((c) => over[c.i] || x.cells.includes(c)); for (const c of wet) { const v = Math.min(top, c.soak + Math.max(over[c.i] || 0, x.lines.filter((l) => l.i.includes(c.i)).length) + (x.cells.includes(c) ? this.sum('soaks', c, x) : 0)); if (v !== c.soak) { if (!this.sim && v >= K.soakMax) this.run.stats.soaked = (this.run.stats.soaked || 0) + 1; c.soak = v; soaks.push({ r: c.r, c: c.c, n: v }); } }
      this.emit({ t: 'clear', who: 'X', k: x.k, cells: go.map((c) => ({ r: c.r, c: c.c, id: c.id })), stay: stay.map((c) => ({ r: c.r, c: c.c, id: c.id })), wiped: x.wiped.map((c) => ({ r: c.r, c: c.c, id: c.id })), soaks }); x.went = go.map((c) => ({ c, k: c.k, id: c.id })); go.forEach(wipe); x.wiped.forEach(wipe);
    }

    /* ---------- the order of things ---------- */
    /* a fresh page. n > 0: the one before is full, so many times now */
    page(n) {
      if (this.only) return; const D = this.D; D.page++; D.lit = []; D.held = 0; D.plan = []; D.choosing = false; D.signs = []; D.cells.forEach((c) => { wipe(c); c.shut = 0; c.why = null; if (n) c.soak = Math.max(0, c.soak - 1); });
      this.emit({ t: 'page', n: D.page, marks: [], soaks: D.cells.filter((c) => c.soak).map((c) => ({ r: c.r, c: c.c, n: c.soak })) }); if (n) { const h = T().full[Math.min(n, T().full.length) - 1]; this.emit({ t: 'full', hearts: h }); this.say('late'); this.hurt(h, 'full'); if (D.over) return; }
      this.foe('page'); this.fire('page'); this.lead(D.foe.lead); this.turn();
    }
    lead(n) { for (let j = 0; j < n; j++) { const f = this.open('O').filter((c) => !this.wins(c)); if (!f.length) return; this.scrawl(this.rng.pick(f), this.foe('oKind'), 'lead'); } }
    deal() { const D = this.D, fill = (n) => { while (D.bag.length < n) D.bag.push(...this.rng.shuffle(this.run.marks.slice())); }; fill(3); D.hand = D.bag.splice(0, 1); this.fire('dealt', D.hand); D.left = D.hand.length; }
    turn() {
      if (this.only) { this.fire('due'); return; } const D = this.D; D.turn++; D.choosing = false; D.cells.forEach((c) => { if (c.shut && c.shut < 99 && !--c.shut) { c.why = null; this.emit({ t: 'unshut', cells: [pos(c)] }); } }); this.deal();
      this.foe('turn'); this.marks('turn'); this.fire('turn'); if (D.over) return; D.takes = Math.max(0, R.pencils(D.foe.os, D.turn) + (this.foe('extraOs') || 0) + this.sum('fewer')); this.special('aim'); this.look(); this.refresh(); D.seen = D.seq;
      if (!this.sim) this.emit({ t: 'turn', n: D.turn, hand: D.hand.slice(), next: D.bag.slice(0, 2), plan: D.plan.map((i) => pos(D.cells[i])), takes: D.takes, omen: D.omen || null }); if (!this.open('X').length) this.rest();
    }
    /* would an O of theirs on this square make three in a row? */
    wins(c) { const C = this.D.cells; for (const t of this.G.thru[c.i]) if (t.every((j) => j === c.i || C[j].m === 'O')) return true; const o = this.foe('theirShapes'); return !!o && R.lines(this.G, (i) => i === c.i || C[i].m === 'O', (i) => !C[i].m, o).some((l) => l.i.includes(c.i)); }
    /* Can they finish one next? If they have noticed, it is pencilled in red, all of it, and it will happen. If they have not, it will not */
    look() { const D = this.D, L = D.takes ? this.open('O').filter((c) => this.wins(c)) : []; D.plan = L.length && this.rng() < (D.foe.sees === undefined ? Math.min(1, T().sees + (1 - T().sees) * D.foe.wit) : D.foe.sees) ? L.map((c) => c.i) : []; this.foe('looked'); }
    /* A boss announces what he is famous for, a turn before it comes (D.omen: { in, cells, ... }), and then does it. aim: what he would do now, or nothing; fire: true if it hit something */
    special(when) {
      const D = this.D, sp = this.subject.special, K = T().omen; if (!sp || !D.foe.boss || !sp.aim) return;
      if (when === 'aim') { if (D.omen || (D.mem.calm = (D.mem.calm === undefined ? K.first : D.mem.calm) - 1) > 0) return; const q = sp.aim(this); if (!q) return; D.omen = Object.assign({ id: this.subject.id, in: 1 }, q); this.emit(Object.assign({ t: 'omen' }, D.omen)); this.say(D.omen.id === this.subject.id ? 'telegraph' : 'record' + cap(D.omen.id), 0.4, { as: 'telegraph' }); return; }
      const o = D.omen && (D.omen = Object.assign({}, D.omen, { in: D.omen.in - 1 })); if (!o || o.in > 0) return; D.omen = null; D.mem.calm = D.foe.enraged ? K.every - 1 : K.every; this.emit(Object.assign({ t: 'special' }, o)); this.say('special', 0.5); sp.fire(this, o);
    }
    /* Where they write if nothing better comes up. They never finish a line here (that would have been pencilled in): if nothing else is left, they write nothing. Somebody clever stops you, goes for his own two, and likes the squares you have soaked; somebody else writes anywhere */
    wish(L) { if (this.only) return null; const pool = (L || this.open('O')).filter((c) => !this.wins(c)); if (!pool.length) return null; if (this.rng() >= Math.min(1, this.D.foe.wit + (this.D.held && this.D.lit.length ? T().focus : 0))) return this.rng.pick(pool); let best = null, top = -1e9; for (const c of pool) { const v = this.likes(c) + this.rng() * 0.9; if (v > top) { top = v; best = c; } } return best; }
    likes(c) {
      const C = this.D.cells, mind = this.D.foe.mind || 1, twos = new Set(); let own = 0, stop = 0;
      for (const t of this.G.thru[c.i]) { let x = 0, o = 0, gap = -1; for (const j of t) if (j !== c.i) { const q = C[j]; if (q.m === 'X') x++; else if (q.m === 'O') o++; else if (q.shut) x++; else gap = j; } if (x === 2) stop += 6; else if (x === 1 && !o) stop += 0.8; if (o === 1 && !x) { own += 2.4; twos.add(gap); } else if (!o && !x) own += 0.4; }
      if (twos.size > 1) own += 4; return own * mind + (stop + this.bent(c)) / mind + c.soak * 0.5 + (this.foe('likes', c) || 0);
    }
    /* a square, the corners, a skipped square: what your knickknacks have made a line of, they see as well */
    bent(c) {
      let q = this.odd; if (!q || q.at !== this.D.seq) { const o = this.shapes('X'), on = (i) => this.mine(this.D.cells[i]); q = this.odd = { at: this.D.seq, o: o.square || o.corners || o.hook || o.dots || o.wrap || o.skip ? o : null, on, open: (i) => !this.D.cells[i].m && !this.D.cells[i].shut }; if (q.o) q.now = R.lines(this.G, on, q.open, o).length; }
      if (!q.o) return 0; let n = 0; for (const l of R.lines(this.G, (i) => i === c.i || q.on(i), q.open, q.o)) if (l.i.includes(c.i) && (l.dir.length > 1 || l.gaps || q.o.wrap)) n++; return n ? 6 : 0;
    }
    /* more marks to write, this turn only. Nine a turn and no more: whatever feeds itself has to end */
    more(list, src) { const D = this.D, free = 9 - (D.gifts && D.gifts.turn === D.turn ? D.gifts.n : 0), want = list.length; list = list.slice(0, Math.max(0, free)); if (want && !list.length) return; if (want) D.gifts = { turn: D.turn, n: 9 - free + list.length }; D.hand = D.hand.filter((k) => k).concat(list); D.left = D.hand.length; D.choosing = false; this.emit({ t: 'more', hand: D.hand.slice(), src }); }
    /* you write */
    tap(c, slot) { const D = this.D, k = D.hand[slot]; if (!k || !this.fits(c, k)) return false; D.hand[slot] = null; D.left--; const stop = D.plan.includes(c.i); if (!this.sim) { this.run.taps++; if (stop) { const st = this.run.stats; st.covered = (st.covered || 0) + 1; } } this.put(c, k, 'hand', { slot }); if (stop) this.fire('stopped', c); this.refresh(); return true; }
    /* after your hand has moved: is it still your turn, is there something to decide, or do they write? */
    rest() { const D = this.D; if (D.over) return; const room = this.open('X').length > 0; if (D.left > 0 && room) return; if (D.lit.length) { D.choosing = true; if (!room && !this.open('O').length) { this.blow('full'); if (!D.over) { this.daze(); D.choosing = false; this.theirs(); } return; } this.emit({ t: 'choose', risk: this.sim ? null : risk(this.run) }); return; } if (!room && !this.open('O').length) return this.page((D.fulls = (D.fulls || 0) + 1)); this.theirs(); }
    /* something else than your hand has moved (a gadget, something out of your pocket): is there still a decision to make? */
    after() { const D = this.D; if (D.over) return; if (D.choosing && !D.lit.length) { D.choosing = false; this.theirs(); } else if (!D.choosing) this.rest(); }
    /* you have struck first: they lose this turn, but not if they have just lost the one before. Then at least what they had pencilled in red does not come */
    daze() { const D = this.D, K = T(); if (K.reel && D.away !== D.turn && (D.reeled === undefined || D.turn - D.reeled > K.reel)) { D.reeled = D.away = D.turn; this.emit({ t: 'reel' }); } this.drop(); }
    /* Dizzy without a blow (a Cootie Catcher). That "not twice in a row" is about blows, and this is none: it works right after a GO!, and the next GO! still makes them reel. So nobody is ever worse off for it. And whoever is too dizzy already
       can not get any dizzier: a GO! in the same turn keeps its own for the next one (daze). It can not go on for ever: it takes a red pencil every time, and somebody who does not write makes no new ones */
    spin(src) { const D = this.D; if (D.over || D.away === D.turn) return false; D.away = D.turn; this.emit({ t: 'reel', src }); this.drop(); return true; }
    drop() { const D = this.D; if (!D.plan.length) return; D.plan = []; this.emit({ t: 'plan', plan: [], src: 'hit' }); }
    /* GO, pressed by you: as long as there is something to write your turn goes on, afterwards it is theirs */
    send() { const D = this.D; if (!this.blow('go') || D.over) return; this.daze(); D.choosing = false; if (D.left > 0 && this.open('X').length) { this.refresh(); this.after(); return; } this.theirs(); }
    keep() { const D = this.D; D.held++; D.choosing = false; this.emit({ t: 'hold', n: D.held }); if (D.held > 1) this.say('hold', 0.5); this.marks('held', D.held); this.fire('held', D.held); if (!this.sim) this.run.stats.holds = (this.run.stats.holds || 0) + 1; if (D.over) return; this.refresh(); if (D.over) return; if (D.left > 0 && this.open('X').length) return; this.theirs(); }
    theirs() {
      const D = this.D; let nobody = null; D.choosing = false; if (this.foe('his') !== true) {
        if (D.away === D.turn) nobody = 'dizzy'; else if (D.takes > 0 && this.open('O').length && !D.plan.some((i) => !D.cells[i].m && !D.cells[i].shut) && this.open('O').every((c) => this.wins(c))) nobody = 'missed';
        for (let n = D.away === D.turn ? 0 : D.takes + (D.held && D.lit.length ? T().extra || 0 : 0); n > 0; n--) {
          const plan = D.plan.map((i) => D.cells[i]).filter((c) => !c.m && !c.shut && this.wins(c)), c = plan.length ? plan.reduce((a, b) => (this.G.thru[b.i].length > this.G.thru[a.i].length ? b : a)) : this.wish(); if (!c) break; D.plan = D.plan.filter((i) => i !== c.i);
          const got = this.foe('pen', c) || [this.scrawl(c, this.foe('oKind'), 'foe')]; got.forEach((q) => { if (q) { this.marks('his', q); this.fire('his', q); } }); this.refresh(); if (D.over) return;
        }
      }
      /* somebody who writes nothing says why. missed: every free square would finish a line, and they have not seen it coming */
      if (nobody && !this.sim) this.emit({ t: 'skip', why: nobody }); D.plan = []; this.bite(); if (D.over) return; this.foe('tick'); this.special('fire'); if (D.over) return; this.bite(); if (D.over) return; this.refresh(true);
      if (!this.open('X').length && !this.open('O').length && !D.lit.length) this.page((D.fulls = (D.fulls || 0) + 1)); else this.turn();
    }
    /* three O's in a row: it bites, and they are used up */
    bite() {
      const D = this.D, L = this.rows('O'); if (!L.length) return false; const x = { lines: L, hearts: D.foe.bite + L.reduce((n, l) => n + l.len - 3, 0) + L.length - 1 }; this.foe('bites', x); if (this.fire('saves', x)) return false; const cells = [...new Set(L.flatMap((l) => l.i))].map((i) => D.cells[i]).filter((c) => c.m === 'O');
      if (!this.sim) { this.emit({ t: 'his', lines: L.map((l) => this.told(l)), hearts: x.hearts }); this.run.stats.bites++; } D.mem.bitten = (D.mem.bitten || 0) + 1; this.hurt(x.hearts, 'line'); this.emit({ t: 'clear', who: 'O', cells: cells.map((c) => ({ r: c.r, c: c.c, id: c.id })), wiped: [], soaks: [] }); cells.forEach(wipe); if (D.over) return true; this.marks('bitten', x); this.fire('bitten', x); this.foe('took', x); return true;
    }
  }

  /* ============================================================ what the game and the bots may ask */
  const live = (run) => !!run.duel && !run.duel.over, next = (D) => D.hand.findIndex((x) => x);
  /* a copy to think with. roll: 'sure', or dice */
  function imagine(run, roll) { const q = Object.assign({}, run, { duel: copyDuel(run.duel), mem: Object.assign({}, run.mem), marks: run.marks.slice() }); return new Step(q, roll || 'sure'); }

  function startFight(run) {
    const node = R.here(run); if (!node || R.phase(run) !== 'page') return []; const p = R.pageSpec(run, node), subj = R.person(node.foe); run.rng = U.hash(run.seed + '/fight/' + run.period + '/' + node.id);
    const D = (run.duel = { size: { rows: p.rows, cols: p.cols }, cells: [], page: 0, turn: 0, spoke: -9, held: 0, fulls: 0, left: 0, lit: [], hand: [], bag: [], plan: [], takes: 0, choosing: false, omen: null, signs: [], goes: 0, links: 0, sum: 0,
      foe: { subject: node.foe, boss: p.boss, solo: p.solo, name: p.boss ? subj.boss : subj.student, hp: p.hp, hpMax: p.hp, bite: p.bite, os: p.os, lead: p.lead, wit: p.wit, sees: p.sees, mind: p.mind || 1, phase: 1, enraged: false },
      charges: {}, disabled: [], ghosts: [], tw: {}, mem: {}, nextId: 1, seq: 0, over: null, finished: false, dealt: 0, excess: 0 });
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) D.cells.push(square(r, c, D.cells.length));
    const S = new Step(run); S.say(p.boss ? 'bossIntro' : 'intro'); S.foe('start'); run.trinkets.forEach((id) => { if (R.TRINKETS[id].kind === 'gadget') D.charges[id] = R.val(run, id, 'uses') || 1; }); S.fire('fightStart'); S.page(0); return S.close();
  }
  const canPlace = (run, r, c, slot) => { if (!live(run) || run.duel.choosing) return false; const S = new Step(run, 'sure'), k = run.duel.hand[slot === undefined ? next(run.duel) : slot]; return !!k && S.fits(S.at({ r, c }), k); };
  function place(run, r, c, slot) { if (slot === undefined && run.duel) slot = next(run.duel); if (!canPlace(run, r, c, slot)) return []; const S = new Step(run); S.tap(S.at({ r, c }), slot); S.rest(); return S.close(); }
  const canGo = (run) => live(run) && run.duel.lit.length > 0, canHold = (run) => live(run) && run.duel.choosing;
  function go(run) { if (!canGo(run)) return []; const S = new Step(run); S.send(); return S.close(); }
  function hold(run) { if (!canHold(run)) return []; const S = new Step(run); S.keep(); return S.close(); }
  /* What GO would do right now. lines, ink, press, damage: the attack itself, that is what stands on the button. total: with every link of the chain that is certain to come. ends: 'it' | 'round' | null. sure: no luck in it */
  function worth(run) {
    const none = { lines: 0, ink: 0, press: 0, damage: 0, hits: [], total: 0, links: 0, ends: null, sure: true }; if (!live(run)) return none; const S = imagine(run), L = S.rows('X'); if (!L.length) return none; const phase = S.D.foe.phase; let first = null;
    const count = S.count; S.count = function (x) { count.call(this, x); if (!first) first = { lines: x.lines.length, ink: x.ink, press: x.press, damage: x.damage }; return x; }; S.blow('go'); if (!first) return none;
    return Object.assign(first, { hits: S.hits, total: S.hits.reduce((a, b) => a + b, 0), links: S.D.links, ends: S.D.over === 'win' ? 'it' : S.D.foe.phase > phase ? 'round' : null, sure: !S.unsure });
  }
  /* What HOLD would cost for sure: hearts and candy, because a red pencil is still open (GO! would strike first), or because of what they and you carry · squares those pencils · takes so many O's they write · holds, where a HOLD has a price in candy: how many you can still pay for, this one included.
     It is played on a copy, and only what is certain happens there (S.only) */
  function risk(run) {
    const none = { hearts: 0, squares: [], takes: 0 }; if (!live(run) || !run.duel.lit.length) return none; const D = run.duel, S = new Step(run, 'sure'), open = D.plan.map((i) => D.cells[i]).filter((c) => !c.m && !c.shut && S.wins(c));
    const hold = (roll) => { const q = imagine(run, roll); q.only = true; q.D.choosing = true; if (!D.choosing) q.D.left = 0; q.keep(); return q; };
    /* luck in it (a volcano throws its X's anywhere): then the worst of a few throws, because nobody may be hit harder than the button has said */
    let q = hold(); if (q.unsure) for (const k of [1, 2, 3]) { const p = hold(U.rng(k)); if ((p.lost || 0) > (q.lost || 0)) q = p; }
    const n = q.D.away === D.turn ? 0 : D.takes;      // too dizzy already, or because of this very HOLD (Metronome, The Quiet Game)
    return { hearts: q.lost || 0, squares: n ? open.map(pos) : [], takes: n, candy: Math.max(0, run.candy - q.run.candy), holds: S.foe('holds') };
  }
  /* and if you wrote this mark here first? lit: the lines there would be, worth, risk, also: what else would be different on the page then (a copy, a stamp: { r, c, who, k }) */
  function whatif(run, r, c, slot) { if (slot === undefined) slot = next(run.duel); if (!canPlace(run, r, c, slot)) return null; const S = imagine(run); S.tap(S.at({ r, c }), slot); const was = run.duel.cells, i0 = r * run.duel.size.cols + c, also = S.D.cells.filter((q) => (q.i === i0 ? q.m !== 'X' : q.m !== was[q.i].m || q.id !== was[q.i].id)).map((q) => ({ r: q.r, c: q.c, who: q.m, k: q.k })); return { lit: S.rows('X').map((l) => l.i.map((i) => pos(S.D.cells[i]))), also, worth: worth(S.run), risk: risk(S.run) }; }
  /* gadgets (yours for the whole fight) and contraband (once): legal targets, and using one */
  function targets(run, id) { if (!live(run)) return []; const def = R.TRINKETS[id]; if (!def || !def.aim || !(run.duel.charges[id] > 0) || !run.trinkets.includes(id) || run.duel.disabled.includes(id)) return []; return def.aim(new Step(run, 'sure'), R.loadout(run).byId[id]); }
  const same = (a, b) => ['r', 'c', 'row', 'col'].every((k) => a[k] === b[k]) && ['from', 'to'].every((k) => (!a[k] && !b[k]) || (a[k] && b[k] && a[k].r === b[k].r && a[k].c === b[k].c));
  function gadget(run, id, target) {
    const tg = targets(run, id).find((q) => same(q, target || {})); if (!tg) return []; const S = new Step(run); run.duel.charges[id]--; run.stats.gadgets++; S.pop(id, undefined, { used: true, left: run.duel.charges[id] });
    R.TRINKETS[id].use(S, S.shelf.byId[id], tg); S.fire('used', id); S.refresh(); S.after(); return S.close();
  }
  const turnOf = (run) => (!live(run) ? null : run.duel.choosing ? 'choose' : 'write');

  /* ============================================================ what they say */
  const cap = (s) => s[0].toUpperCase() + s.slice(1), COUNT = 'none one two three four five six seven eight nine ten eleven twelve'.split(' ');
  /* on a boss page the boss' own words come first, and in the basement those that are meant for there; a count (o.n) is written out, {N} in capitals. o.not: a word that would be wrong just now */
  function lineFor(run, subject, key, boss, o, roll) {
    const say = subject.say || {}, from = [boss ? 'boss' : '', run.deep ? 'deep' : ''].filter(Boolean).map((q) => q + cap(key)).find((q) => say[q]) || key, all = !say[from] && R.VOICES && R.VOICES.shared && R.VOICES.shared[key], n = o && o.n, s = fresh(run.said, all ? 'shared' + key : subject.id + from, all || say[from], roll || voice, o && o.not), word = COUNT[n] || String(n);
    return s && s.replace(/\{n\}/g, word).replace(/\{N\}/g, word.toUpperCase()).replace(/\{hit\}/g, U.fmt(run.stats.bestHit)).replace(/\{boss\}/g, (R.SUBJECTS[run.beaten[run.beaten.length - 1]] || subject).boss);
  }
  /* Nobody repeats himself: every line in a slot is used once before any comes back. `said` belongs to the player, not to the day, and whoever starts a run hands it over */
  function fresh(said, slot, lines, roll, not) {
    if (!lines || !lines.length) return ''; let used = Array.isArray(said[slot]) ? said[slot].filter((i) => i < lines.length) : []; if (used.length >= lines.length) used = used.slice(-1);
    const fits = lines.map((_, i) => i).filter((i) => !not || !not.test(lines[i])), some = fits.filter((i) => !used.includes(i)), left = some.length ? some : not ? fits : some, i = left.length ? left[Math.floor(roll() * left.length)] : 0; said[slot] = used.concat(i); return lines[i];
  }
  /* somebody says something outside of a fight */
  function line(run, key, subject) { voice.state = run.voice; const out = lineFor(run, R.person(subject || (run.duel && run.duel.foe.subject) || (R.here(run) || {}).foe), key, !!run.duel && run.duel.foe.boss); run.voice = voice.state; return out; }

  Object.assign(R, { lineFor, fresh, line, Step, step: (run) => new Step(run), imagine, startFight, startPage: startFight, canPlace, place, canGo, go, canHold, hold, worth, risk, whatif, turnOf, targets, gadget, copyDuel, moves: (run) => (live(run) && !run.duel.choosing ? new Step(run, 'sure').open('X').map(pos) : []) });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

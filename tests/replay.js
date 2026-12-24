/* BLEEDTHROUGH: the page as somebody sees it who gets nothing but the events. This is what the board and the HUD do,
   written down as strictly as possible: an event that does not fit the picture throws, and after every action the picture
   has to equal run.duel in everything that can be seen.

     const shadow = Shadow.of(run)        a picture of the page as it is right now
     const shadow = Shadow.blank(run)     an empty page of the right size: play startPage's events into it
     shadow.play(events)                  throws on the first event that makes no sense
     shadow.diff(run)                     [] or a list of things that are not the way the events told them           */
'use strict';
const R = require('./load.js').Rules;

const key = (p) => p.r + ',' + p.c;
const same = (p, q) => !!p && !!q && p.r === q.r && p.c === q.c;
const show = (x) => { const s = JSON.stringify(x); return s && s.length > 500 ? s.slice(0, 500) + '...' : s; };
/* what can be seen of a square */
const FIELDS = ['m', 'kind', 'id', 'star', 'lam', 'root', 'stain', 'hole', 'blocked', 'blockKind'];
const BLANK = { m: null, kind: null, id: 0, star: false, lam: 0, root: false, used: false };
const plain = (x) => JSON.parse(JSON.stringify(x));
const fits = (x) => { if (typeof x === 'number') return Number.isFinite(x); if (x && typeof x === 'object') return Object.values(x).every(fits); return true; };

/* what every event promises (docs/CONTRACTS.md) */
const SHAPE = {
  turn: ['n', 'bell', 'places'], intent: ['places', 'special', 'twist'], mark: ['r', 'c', 'who', 'kind', 'id', 'src', 'star', 'lam', 'root'],
  rattled: ['r', 'c', 'to'], move: ['moves', 'src'], destroy: ['cells', 'src'], flip: ['cells', 'src'], block: ['cells', 'kind', 'turns'], unblock: ['cells', 'kind'],
  hole: ['cells', 'src'], unhole: ['cells'], score: ['step', 'lines', 'tally', 'ink', 'press', 'damage', 'hp', 'hpMax', 'tier'], clear: ['cells', 'stay'], stain: ['cells'],
  foeLine: ['lines', 'damage'], hit: ['hearts', 'left', 'src'], heart: ['delta', 'left', 'src'], candy: ['delta', 'left', 'src'], trinket: ['id'], special: ['id', 'stage', 'cells'], twist: ['id', 'stage'],
  phase: ['n', 'enraged'], spill: ['cells', 'n'], confiscate: ['id'], returned: ['id'], crumple: ['cells'], bell: ['left'], say: ['key', 'line'], win: ['overkill', 'turnsLeft', 'flawless'], loss: [],
  heal: ['amount', 'hp', 'hpMax'], sticker: ['id', 'r', 'c', 'what'], pocket: ['id'], more: ['places', 'src'], frog: ['r', 'c', 'to'],
  safe: ['cells', 'src'], level: ['move', 'to'], loaded: ['lines', 'n', 'was'], eraser: ['cells', 'n', 'of'], choose: [], strike: ['lines', 'n', 'waited'], pull: ['id', 'dir', 'way', 'cells', 'to', 'made'], lift: ['lines', 'n', 'pulls'], hold: ['n'], rub: ['r', 'c', 'id', 'hit', 'on'], enter: ['dir', 'way', 'r', 'c', 'at'],
};
/* the row, column or diagonal a square is on, and one step along it */
const STEP = { h: [0, 1], v: [1, 0], d: [1, 1], a: [1, -1] }, track = (dir, p) => dir + { h: p.r, v: p.c, d: p.r - p.c, a: p.r + p.c }[dir], name = (ln) => ln.dir + ' ' + ln.cells.map(key).join(' ');
/* these may stand between his rubbing and what becomes of the square he rubbed at */
const RUBBED = ['destroy', 'stain', 'mark', 'trinket', 'candy', 'sticker', 'twist'];

class Shadow {
  static blank(run) {
    const D = run.duel, s = new Shadow();
    Object.assign(s, {
      rows: D.size.rows, cols: D.size.cols, cells: new Map(), ids: new Set(), turn: 0, bell: null, places: 0, streak: 0, scored: false, candy: run.candy, hearts: run.hearts, heartsMax: run.heartsMax, pockets: (run.pockets || []).slice(), moves: Object.assign({}, run.moves),
      hp: D.foe.hpMax, hpMax: D.foe.hpMax, boss: D.foe.boss, subject: D.foe.subject, phase: 1, gravity: !!D.gravity, standing: false, fumbled: new Set(), late: null, plan: null, frame: null, charges: null, armed: {}, disabled: [], ghosts: [], over: null, open: null,
      every: R.bleedEvery(run), odd: run.trinkets.concat(D.ghosts).some((id) => ['twoFaces', 'connectDots', 'stamp', 'fountainPen', 'mirrorTape', 'pangaea', 'dominoes', 'infinitySign', 'straightedge'].includes(id)), solo: !!D.foe.solo, worse: 0, foe: D.foe, pet: D.tw.at ? key(D.tw.at) : null, loads: [], eraser: null, asked: false, pen: null, due: null, rubs: null, coming: null, theirs: false, exit: null, sticky: R.copies(run, 'gluestick') > 0 || D.ghosts.includes('gluestick'), stone: R.copies(run, 'skippingStone') > 0 || D.ghosts.includes('skippingStone'),
    });
    for (let r = -1; r <= s.rows; r++) for (let c = -1; c <= s.cols; c++) {
      s.cells.set(r + ',' + c, Object.assign({ r, c, margin: r < 0 || c < 0 || r >= s.rows || c >= s.cols, stain: 0, hole: false, blocked: 0, blockKind: null, since: 0, sticker: null }, BLANK));
    }
    D.cells.forEach((c) => { s.cells.get(key(c)).sticker = c.sticker || null; });      // stuck on before the page was opened
    return s;
  }
  static of(run) {
    const D = run.duel, s = Shadow.blank(run);
    D.cells.forEach((c) => { const q = s.cells.get(key(c)); FIELDS.forEach((k) => { q[k] = c[k]; }); q.since = c.since; q.used = c.used; if (c.m) s.ids.add(c.id); });
    Object.assign(s, {
      turn: D.turn, bell: D.bell, places: D.placesLeft, streak: D.streak, scored: D.scored, hp: D.foe.hp, phase: D.foe.phase, over: D.over, standing: !!D.standing,
      loads: R.loaded(run).lines.map(name).sort(), worse: D.foe.worse || 0, eraser: D.eraser ? plain(D.eraser) : null, asked: R.turnOf(run) === 'choose', exit: D.exit ? plain(D.exit) : null, plan: { places: D.plan.places.map((p) => ({ r: p.r, c: p.c, kind: p.kind, pair: p.pair })), special: plain(D.plan.special), twist: plain(D.plan.twist) },
      frame: D.tw.frame ? plain(D.tw.frame) : null, charges: plain(D.charges), armed: plain(D.armed), disabled: D.disabled.slice(), ghosts: D.ghosts.slice(),
    });
    for (let i = 1; i < D.nextId; i++) s.ids.add(i);
    return s;
  }
  at(p) { const c = p && this.cells.get(key(p)); if (!c) this.no('no such square ' + show(p)); return c; }
  no(why) { throw new Error('the picture and the events disagree: ' + why + (this.now ? ' at event ' + this.i + ' ' + show(this.now) : '')); }
  must(v, why) { if (!v) this.no(why); }
  /* gaps in lines are allowed while a Skipping Stone is on the shelf and not in the drawer */
  get glue() { return this.sticky && !this.disabled.includes('gluestick'); }
  get skips() { return this.stone && !this.disabled.includes('skippingStone'); }
  glows(c) { return c.sticker === 'rainbow' && !c.m && !c.hole && !c.blocked; }
  /* Kyle has his own idea of a line, and it is on the board. swap: X and O are the same to him */
  get rule() { return (this.subject === 'kyle' && this.plan && this.plan.twist && this.plan.twist.rule) || 'any'; }
  get swap() { return this.rule === 'swap'; }
  /* every straight run of three or more, found the slow way: from each mark, look back, then walk on. fresh: at least one has not scored yet, and not a line that never leaves the margin */
  runs(who, step) {
    const swap = this.swap && !(step > 1), found = [], out = { push: (s, list) => found.push({ s, own: list.some((q, i) => i > 1 && [q, list[i - 1], list[i - 2]].every((x) => x.m === who)), n: list.filter((q) => q.m && q.m !== who).length, len: list.length, at: 'hvda'.indexOf(s[0]) * 1000 + (list[0].r + 1) * 20 + list[0].c }) }, next = (c, dr, dc) => { let r = c.r + dr, k = c.c + dc, q; while ((q = this.cells.get(r + ',' + k)) && q.hole) { r += dr; k += dc; } return q && is(q) ? q : null; }, is = (q) => q.m === who || (swap && q.m) || (who === 'X' && this.glows(q)), min = this.rule === 'four' ? 4 : 3;
    [...this.cells.values()].filter(is).forEach((c) => [['h', 0, 1], ['v', 1, 0], ['d', 1, 1], ['a', 1, -1]].slice(this.rule === 'slant' ? 2 : 0).forEach(([dir, dr, dc]) => {
      if (next(c, -dr, -dc)) return;
      const list = []; for (let q = c; q; q = next(q, dr, dc)) list.push(q);
      if (list.length >= min && list.some((q) => q.m === who && !q.used) && !list.every((q) => q.margin)) out.push(dir + ' ' + list.map(key).join(' '), list);
    }));
    /* O = X: three of both kinds at the most, the purest first. A line that is all yours always counts, also when theirs make it longer */
    if (swap && who === 'X' && found.length > 3) return found.sort((a, b) => a.n - b.n || b.len - a.len || a.at - b.at).filter((q, i) => i < 3 || !q.n || q.own).map((q) => q.s).sort();
    return found.map((q) => q.s).sort();
  }
  /* the lines somebody names are the ones on the page, all of them. wild: O's may count as X's just now, and nobody said so yet */
  complete(lines, wild, step) {
    lines.forEach((ln) => { this.must(ln.dir === 'blob' ? ln.len >= 3 && ln.cells.length >= 3 : ln.cells.length === ln.len && ln.len >= (wild ? 2 : 3), 'a line of ' + ln.cells.length); this.line(ln); ln.cells.forEach((p) => { const c = this.at(p); this.must(c.m === 'X' || this.glows(c) || ((wild || this.swap) && c.m), 'a line of yours without an X at ' + key(p)); }); });
    const all = this.runs('X', step), told = lines.filter((ln) => ln.dir !== 'blob').map(name).sort();
    if (!wild && !this.skips) this.must(show(told) === show(all), 'the page has these lines: ' + all.join(' | '));
    else if (!(this.swap && this.skips)) all.forEach((x) => { const list = x.split(' ').slice(1); this.must(lines.some((ln) => list.every((k) => ln.cells.some((p) => key(p) === k))), 'missed the line ' + x); });
  }
  get room() { return [...this.cells.values()].some((c) => this.free(c)); }
  free(c) { return !c.margin && !c.m && !c.hole && !c.blocked && key(c) !== this.pet; }
  /* what has become of the square they rubbed at */
  rubbed() {
    const e = this.rubs, c = this.at(e); this.rubs = null; if (!e.hit) return;
    if (e.saved || e.solid) { this.must(c.id === e.id, 'saved, and gone all the same'); return; }
    this.must(c.id !== e.id, 'rubbed at, and still there'); this.must(c.stain === (e.hit === 'X' && !c.margin ? Math.min(9, e.stain + R.TUNING.hold.smear) : e.stain), 'ink does not rub out, it soaks in');
    this.must((c.m === 'X') === (!!e.shiny && c.stain > e.stain), e.shiny ? 'a shiny square did not give the X back' : 'an X came back out of dry paper');
  }
  marks(who) { return [...this.cells.values()].filter((c) => c.m && (!who || c.m === who)); }
  boundaries() { return this.boss ? R.TUNING.phases[this.subject === 'principal' ? 'principal' : 'boss'].map((x) => Math.floor(this.hpMax * x)) : []; }

  play(events, each) {
    events.forEach((e, i) => { this.now = e; this.i = i; this.one(e); this.sane(); if (each) each(e, i, this); });
    this.now = null;
    return this;
  }
  sane() {
    this.must(this.candy >= 0 && Number.isInteger(this.candy), 'candy ' + this.candy); this.must(this.hearts >= 0 && this.hearts <= this.heartsMax && Number.isInteger(this.hearts), 'hearts ' + this.hearts);
    this.must(this.hp >= 0 && this.hp <= this.hpMax, 'health ' + this.hp);
    this.must(this.bell === null || this.bell >= 0, 'bell ' + this.bell);
    this.cells.forEach((c) => {
      if (c.stain < 0 || c.stain > 9 || (c.margin && (c.stain || c.m === 'O' || c.hole || c.blocked)) || (c.hole && (c.m || c.blocked)) || c.blocked < 0 || !!c.blocked !== !!c.blockKind) this.no('impossible square ' + show(c));
    });
  }
  one(e) {
    this.must(SHAPE[e.t], 'unknown event');
    SHAPE[e.t].forEach((k) => this.must(e[k] !== undefined, 'has no ' + k));
    this.must(fits(e), 'a number that is not a number');
    this.must(!this.over || e.t === 'say', 'something happened after the page was over');
    if (this.rubs && !RUBBED.includes(e.t)) this.rubbed();
    if (this.pen && !['destroy', 'mark', 'pull', 'lift', 'flip', 'safe', 'trinket', 'candy', 'sticker', 'twist', 'hit', 'heart', 'pocket', 'say', 'loss'].includes(e.t) && e.step !== 0) this.no('something happened while the pen was on the paper');
    if (this.due && !['score', 'say'].includes(e.t)) this.no('the pen was lifted and nothing went off');
    if (this.coming && e.t !== 'mark') this.no('the line came in and left no X');
    if (this.open && !['clear', 'say', 'trinket', 'candy', 'safe', 'intent', 'score', 'twist', 'phase', 'confiscate', 'returned', 'hit', 'heart', 'pocket', 'loss', 'sticker'].includes(e.t)) this.no('a scored line was never cleared');
    ON[e.t].call(this, e);
  }

  /* a straight run that skips holes, and nothing else unless it says so */
  line(ln) {
    if (ln.dir === 'blob') return;
    if (ln.over || ln.bounces) { this.must(this.odd && new Set(ln.cells.map(key)).size === ln.len && ln.cells.every((p) => !this.at(p).margin), 'a line round the page that is none'); return; }
    const a = ln.cells[0], b = ln.cells[ln.len - 1], dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c);
    this.must({ h: '0,1', v: '1,0', d: '1,1', a: '1,-1' }[ln.dir] === dr + ',' + dc, 'a crooked line');
    let gaps = 0, k = 0;
    for (let r = a.r, c = a.c, n = 0; n < 12; r += dr, c += dc, n++) {
      const sq = this.at({ r, c });
      if (same(ln.cells[k], sq)) k++; else if (!sq.hole) gaps++;
      if (sq.r === b.r && sq.c === b.c) break;
    }
    this.must(k === ln.len, 'a line with a bend in it'); this.must(gaps === (ln.gaps || 0), gaps + ' gaps nobody mentioned');
  }

  /* ---- is that how it really is? ---- */
  diff(run) {
    const D = run.duel, out = [], put = (what, a, b) => { const x = show(a), y = show(b); if (x !== y) out.push(what + ': the events say ' + x + ', the rules say ' + y); };
    if (this.rubs) this.rubbed(); if (this.now) this.now = null;
    D.cells.forEach((c) => { const q = this.cells.get(key(c)); FIELDS.forEach((k) => { const at = (v) => (k === 'blocked' && D.over ? v > 0 : v); if (at(q[k]) !== at(c[k])) put(key(c) + ' ' + k, q[k], c[k]); }); });      // nobody counts how long a cover would still lie on a page that is over
    put('candy', this.candy, run.candy); put('hearts', this.hearts, run.hearts); put('pockets', this.pockets, run.pockets || []); put('health', this.hp, D.foe.hp); put('phase', this.phase, D.foe.phase); put('enraged', this.phase > 1 || this.worse > 0, D.foe.enraged); put('worse', this.worse, D.foe.worse || 0); put('over', this.over, D.over); put('turn', this.turn, D.turn);
    put('disabled', this.disabled, D.disabled); put('ghosts', this.ghosts, D.ghosts);
    if (this.charges) { put('charges', this.charges, D.charges); put('armed', this.armed, D.armed); }
    put('where the line leaves the page', this.exit, D.exit || null);
    if (D.over) return out;
    put('bell', this.bell, D.bell); put('places left', this.places, D.placesLeft); put('streak', this.streak, D.streak); put('scored', this.scored, D.scored);
    put('pencilled', this.plan.places.map((p) => ({ r: p.r, c: p.c, kind: p.kind, pair: p.pair })), D.plan.places.map((p) => ({ r: p.r, c: p.c, kind: p.kind, pair: p.pair })));
    put('special', this.plan.special, D.plan.special); put('twist', this.plan.twist, D.plan.twist); if (this.subject === 'art') put('frame', this.frame, D.tw.frame);
    put('loaded', this.loads, R.loaded(run).lines.map(name).sort()); put('eraser', this.eraser, D.eraser ? { cells: D.eraser.cells, n: D.eraser.n } : null); if (this.asked && this.places > 0 && this.room) this.asked = false; put('whose move', this.asked ? 'choose' : 'x', R.turnOf(run)); if (this.pen) out.push('the pen was never lifted');
    if (this.stand) out.push('the boss never stood up for phase ' + this.stand);
    return out;
  }
}

/* ============================================================ what each event does to the picture */
const ON = {
  /* ---- marks ---- */
  mark(e) {
    const c = this.at(e);
    this.must(!c.m, 'mark on a mark'); this.must(!c.hole, 'mark in a hole'); this.must(!c.blocked, 'mark on a covered square');
    this.must(!this.ids.has(e.id), 'the id has been used before'); this.ids.add(e.id);
    this.must(e.who === 'X' || (!e.star && !e.lam && !e.root), 'an O with powers');
    Object.assign(c, { m: e.who, kind: e.kind, id: e.id, star: e.star, lam: e.lam, root: e.root });
    if (e.src === 'foe' && this.late && same(this.late, e)) { this.fumbled.add(e.id); this.late = null; }
    this.must(!(e.who === 'O' && c.sticker === 'skunk'), 'they wrote on the Skunk');
    if (e.src === 'foe') this.must(!this.asked || this.redraw, 'they did not wait for an answer');
    if (e.src === 'foe' && !this.redraw) this.theirs = this.turn > 0;
    /* some knickknacks write or wipe the moment the pen gets there: that is always after a pull */
    if (e.src === 'stroke' || !(this.pen && this.pen.drawn.length && R.TRINKETS[e.src])) this.must((e.src === 'stroke') === !!(this.pen && !this.pen.left && e.who === 'X'), 'who drew that?'); else this.pen.more = true; if (e.src === 'stroke') this.pen.left = { r: e.r, c: e.c };
    if (this.coming) { this.must(e.src === 'enter' && same(e, this.coming), 'the line came in somewhere else'); this.coming = null; } else this.must(e.src !== 'enter', 'nothing came in');
    if (e.src === 'tap') { this.must(this.places > 0, 'nothing left to place'); this.places--; this.armed = {}; }
  },
  move(e) {
    this.must(e.moves.length, 'an empty move');
    const held = e.moves.map((m) => {
      const c = this.at(m.from); this.must(c.m && c.id === m.id, 'moved something that is not there');
      this.must(m.to && !same(m.from, m.to), 'moved nowhere');
      const t = {}; Object.keys(BLANK).forEach((k) => { t[k] = c[k]; }); Object.assign(c, BLANK); return t;
    });
    e.moves.forEach((m, i) => { const c = this.at(m.to); this.must(!c.m, 'moved onto a mark'); this.must(!c.hole && !c.margin, 'moved off the page'); Object.assign(c, held[i], { used: false }); });
  },
  destroy(e) {
    this.must(e.cells.length, 'nothing destroyed');
    if (e.src === 'flask') this.must(this.pen, 'the Flask spills only while you write'); else if (this.pen && this.pen.drawn.length && R.TRINKETS[e.src]) this.pen.more = true; else this.must((e.src === 'strike') === !!this.pen, 'the pen runs over things while it is on the paper, and only then'); if (this.pen && (e.src === 'strike' || e.src === 'flask')) { this.must(e.cells.every((p) => p.who === 'O'), 'the pen took an X of yours'); if (e.src === 'strike') this.pen.ran.push(...e.cells); }
    if (e.src === 'rub') this.must(this.rubs && this.rubs.hit && e.cells.length === 1 && e.cells[0].id === this.rubs.id && !this.rubs.saved, 'rubbed out something else');
    e.cells.forEach((p) => { const c = this.at(p); this.must(c.m && c.id === p.id && c.m === p.who, 'destroyed something that is not there'); this.must(!c.star && c.kind !== 'candy' && !(c.sticker === 'skunk' && p.who === 'X'), 'destroyed something that cannot be destroyed'); Object.assign(c, BLANK); });
  },
  flip(e) {
    this.must(e.cells.length, 'nothing flipped');
    e.cells.forEach((p) => { const c = this.at(p); this.must(c.m && c.id === p.id && c.m !== p.to, 'flipped something that is not there'); this.must(p.to === 'X' || (!c.star && c.kind !== 'candy' && c.sticker !== 'skunk'), 'repainted something that cannot be repainted'); this.must(p.kind !== undefined, 'flip without a kind'); Object.assign(c, BLANK, { m: p.to, id: p.id, kind: p.kind }); });
  },
  crumple(e) {
    const all = this.marks(); if (!this.odd && R.TUNING.hold) this.must((e.lost || []).length === this.runs('X').length, 'did not say which loaded lines went into the bin'); if (e.lost) this.complete(e.lost, this.odd); this.must(all.length === e.cells.length, 'crumpled ' + e.cells.length + ' of ' + all.length + ' marks');
    e.cells.forEach((p) => { const c = this.at(p); this.must(c.m && c.id === p.id, 'crumpled something that is not there'); Object.assign(c, BLANK); });
  },
  rattled(e) {
    this.must(this.plan.places.some((p) => same(p, e)), 'rattled about a square it never wanted');
    if (e.to) { const c = this.at(e.to); this.must(!c.m && !c.hole && !c.margin, 'fumbled onto a taken square'); this.late = e.to; }
  },

  /* ---- squares ---- */
  block(e) {
    this.must(e.cells.length && e.kind && e.turns > 0, 'an empty block');
    e.cells.forEach((p) => { const c = this.at(p); this.must(!c.m && !c.hole && !c.margin, 'covered a square that cannot be covered'); c.blocked = e.turns; c.blockKind = e.kind; c.since = this.turn; });
  },
  unblock(e) { this.must(e.cells.length, 'nothing uncovered'); e.cells.forEach((p) => { const c = this.at(p); this.must(c.blocked && (e.kind === null || c.blockKind === e.kind), 'uncovered an open square'); c.blocked = 0; c.blockKind = null; }); },
  hole(e) { e.cells.forEach((p) => { const c = this.at(p); this.must(!c.m && !c.hole && !c.margin, 'a hole where there cannot be one'); c.hole = true; c.blocked = 0; c.blockKind = null; }); },
  unhole(e) { this.must(e.cells.length, 'nothing came back'); e.cells.forEach((p) => { const c = this.at(p); this.must(c.hole, 'came back without being gone'); c.hole = false; }); },
  stain(e) {
    this.must(e.cells.length, 'nothing stained'); if (e.src === 'rub') this.must(this.rubs && this.rubs.hit === 'X' && e.cells.length === 1 && same(e.cells[0], this.rubs), 'smeared somewhere else');
    e.cells.forEach((p) => { const c = this.at(p); this.must(!c.hole && !c.margin && Number.isInteger(p.stain), 'stained something that is not paper'); this.must(p.stain !== c.stain, 'stained the same'); c.stain = p.stain; });
  },

  /* ---- hits ---- */
  score(e) {
    /* the tally adds up, in the order it is shown */
    let ink = 0, press = 0;
    e.tally.forEach((x) => { this.must((x.r !== undefined || x.id !== undefined || x.label !== undefined) && [x.ink, x.press, x.xpress].filter((v) => v !== undefined).length === 1 || (x.move && (x.ink || x.press) && x.xpress === undefined), 'a tally entry that says nothing: ' + show(x)); if (x.ink) ink += x.ink; if (x.press) press += x.press; if (x.xpress !== undefined) press *= x.xpress; });
    this.must(ink === e.ink && press === e.press, 'the tally adds up to ' + ink + ' x ' + press);
    this.must(e.damage === Math.floor(Math.min(R.TUNING.damageCap, ink * press) + 1e-6) && e.damage >= 0 && Number.isInteger(e.damage), 'damage is not ink x press');
    /* the lines are lines */
    if (e.step === 0) this.must(!e.lines.length && e.src, 'a hit from nowhere');
    else if (e.repeat) this.must(this.open && this.open.step === e.step, 'repeated something else');
    else {
      this.must(e.lines.length, 'a hit without a line'); this.must(!this.open, 'two hits and one clear'); this.must(e.step === 1 || e.step === this.last + 1, 'chain step out of order');
      /* yours never go off by themselves: the first blow is what was loaded when the pen was lifted, no more and no less */
      if (e.step === 1 && R.TUNING.hold && !e.thrown) { this.must(this.due, 'went off without a stroke'); this.must(show(this.due) === show(e.lines.map(name)), 'something else went off than was loaded: ' + show(this.due)); this.due = null; }
      this.complete(e.lines, !!e.thrown || this.odd || (!!e.wild && !this.swap), e.step); const seen = new Set(e.lines.flatMap((ln) => ln.cells.map(key)));
      const squares = e.tally.filter((x) => x.r !== undefined);
      this.must(squares.length === e.lines.reduce((n, ln) => n + ln.cells.length, 0), 'one tally entry for every square of every line');
      squares.forEach((x) => { this.must(e.lines[x.line].cells.some((p) => same(p, x)), 'counted a square outside its line'); this.must(x.ink === R.TUNING.ink + R.TUNING.stainInk * this.at(x).stain, 'ink does not match the stain on the page'); });
      /* the part of the tally that is the same for everybody */
      const got = (label) => e.tally.filter((x) => x.label && x.label.startsWith(label) && x.id === undefined), K = R.TUNING;
      const long = Math.max(...e.lines.map((ln) => ln.len)), counted = e.tally.filter((x) => x.line !== undefined && x.press !== undefined), H = K.hold || {}, many = e.n || e.lines.length, times = H.combo ? H.combo[Math.min(H.combo.length - 1, many)] : many, per = (n) => K.linePress[Math.min(K.linePress.length - 1, n)];
      this.must(many >= e.lines.length && e.n !== e.lines.length, 'counts as ' + e.n + ' lines');
      if (counted.length) this.must(counted.length === (H.best ? 1 : e.lines.length) - (per(long) ? 0 : 1) &&  counted.every((x) => x.press === per(e.lines[x.line].len) || (this.glue && e.lines[x.line].len === long && x.press > per(long))) && counted.some((x) => e.lines[x.line].len === long), 'the press of the longest line, and of no other');
      const two = e.tally.filter((x) => x.combo); this.must(many > 1 ? two.length === 1 && two[0].xpress === times : !two.length, 'combo'); this.must(this.streak ? got('Streak').length === 1 && got('Streak')[0].press === K.streakPress * this.streak : !got('Streak').length, 'streak');
      /* the moves that are in it, with the levels they have */
      const moves = e.tally.filter((x) => x.move), three = (dirs) => e.lines.filter((ln) => ln.len <= 3 && dirs.includes(ln.dir)).length, inside = { straight: three(['h', 'v']), slant: three(['d', 'a', 'z']), long: e.lines.filter((ln) => (ln.dir === 'blob' ? e.thrown : ln.len > 3)).length, double: many - 1, strike: e.step > 1 ? 1 : 0 };
      moves.forEach((x) => { this.must(R.MOVES[x.move] && x.label && x.level === (this.moves[x.move] || 1), 'a move at another level: ' + show(x)); if (x.move !== 'steal') this.must(x.n === inside[x.move] && x.n > 0, 'a move that is not in it: ' + show(x)); const v = R.moveAt(x.move, x.level); this.must((x.ink || 0) === v.ink * x.n && (x.press || 0) === v.press * x.n, 'a move is worth ' + show(v) + ', not ' + show(x)); });
      if (R.movesIn) Object.keys(inside).forEach((id) => { const v = R.moveAt(id, this.moves[id] || 1); if (inside[id] && (v.ink || v.press)) this.must(moves.some((x) => x.move === id), 'forgot the ' + id); });
      const link = e.tally.filter((x) => x.link); this.must(e.step > 1 ? link.length === 1 && link[0].press === K.chainPress * (e.step - 1) : !link.length, 'chain');
      this.open = { step: e.step, cells: seen }; this.last = e.step; this.scored = true;
    }
    /* health: no more than the damage, no less unless something stops it */
    const next = this.boundaries().slice(this.phase - 1).find((b) => b < this.hp) || 0;
    this.must(!!(e.wasted || e.rest) === !!this.standing, e.wasted || e.rest ? 'wasted on somebody who was not standing up' : 'hit somebody who was still standing up');
    if (e.lines.length) { const on = (id) => [...new Set(e.lines.flatMap((ln) => ln.cells.map(key)))].filter((k) => this.cells.get(k).sticker === id).length, times = e.tally.filter((x) => x.sticker === 'goldStar'); this.must(times.length === (on('goldStar') ? 1 : 0), 'a Gold Star counted wrong'); (e.stickers || []).forEach((q) => this.must(this.at(q).sticker === q.id, 'a sticker that is not there')); }
    if (e.wasted || e.rest) { this.must(e.hp === this.hp, 'a wasted hit hurt'); return; }
    this.must(e.hp === Math.max(next, this.hp - e.damage), 'health went from ' + this.hp + ' to ' + e.hp + ', it stops at ' + next);
    this.must(e.hpMax === this.hpMax, 'health bar changed size'); this.hp = e.hp;
    if (this.hp > 0 && next === this.hp) { this.stand = this.phase + 1; this.standing = true; }      // he is down, and what is left of the blow hurts nobody. When it is over he gets up
  },
  clear(e) {
    if (e.who === 'O') {
      this.must(e.cells.length >= 3 && this.foeCells, 'cleared a line nobody saw'); this.must(e.cells.every((p) => this.foeCells.has(key(p))) && e.cells.length === this.foeCells.size, 'cleared the wrong squares');
      e.cells.forEach((p) => { this.must(this.at(p).m === 'O' || this.swap, 'cleared a square without an O'); Object.assign(this.at(p), BLANK); }); this.foeCells = null; return;
    }
    this.must(this.open, 'cleared without a score');
    this.open.cells.forEach((k) => { if (this.glows(this.cells.get(k))) this.open.cells.delete(k); });      // an empty Rainbow has nothing to clear
    const all = e.cells.concat(e.stay); this.must(all.length === this.open.cells.size && all.every((p) => this.open.cells.has(key(p))), 'cleared other squares than were scored');
    e.cells.forEach((p) => { const c = this.at(p); this.must(c.m, 'cleared an empty square'); this.must(c.m === 'O' || (!c.root && !c.lam), 'cleared a mark that stays'); Object.assign(c, BLANK); });
    e.stay.forEach((p) => { const c = this.at(p); this.must(c.m === 'X' && (c.root || c.lam), 'stayed for no reason'); this.must(p.lam === (c.root ? c.lam : c.lam - 1), 'stays without saying how laminated it is now'); c.lam = p.lam; c.used = true; });
    this.open = null;
  },
  foeLine(e) {
    const seen = new Set(), cake = e.lines.filter((ln) => ln.cells.some((p) => this.at(p).sticker === 'cupcake')).length; this.must(e.lines.length && (e.damage > 0) === (e.lines.length > cake), 'an empty line');
    e.lines.forEach((ln) => { this.must(ln.len >= 3 && ln.cells.length === ln.len, 'a short line'); this.line(ln); ln.cells.forEach((p) => { this.must(this.at(p).m === 'O' || (this.swap && this.at(p).m), 'their line has no O on it'); this.must(this.swap || !this.fumbled.has(this.at(p).id), 'a fumbled O finished a line'); seen.add(key(p)); }); });
    this.must(show(e.lines.map((ln) => ln.dir + ' ' + ln.cells.map(key).join(' ')).sort()) === show(this.runs('O')), 'their lines are ' + this.runs('O').join(' | '));
    this.foeCells = seen;
  },
  heal(e) { this.must(e.amount > 0 && e.hp === this.hp + e.amount && this.hp > 0, 'healed wrong'); this.hp = e.hp; },

  /* ---- hearts, candy, clock ---- */
  hit(e) { this.must(e.hearts > 0 && e.left === Math.max(0, this.hearts - e.hearts), 'hearts do not add up from ' + this.hearts); this.hearts = e.left; },
  heart(e) { if (e.max !== undefined) this.heartsMax = e.max; this.must(e.delta && e.left === this.hearts + e.delta, 'hearts do not add up from ' + this.hearts); this.hearts = e.left; },
  candy(e) { this.must(e.delta && e.left === this.candy + e.delta, 'candy does not add up from ' + this.candy); this.candy = e.left; },
  pocket(e) { const i = this.pockets.indexOf(e.id); this.must(e.got || i >= 0, 'it is not in a pocket'); if (e.got) this.pockets.push(e.id); else this.pockets.splice(i, 1); this.redraw = !!e.used; },          // contraband may change what they have pencilled, and then they pencil again
  more(e) { this.must(e.src === 'bicorneHat' ? e.places === this.places - 1 : e.places > this.places, 'more is not more');      // the two in the saddle come instead of yours
    this.places = e.places; this.asked = false; },
  frog(e) { const c = this.at(e), to = this.at(e.to); this.must(!c.margin && !to.margin, 'the frog is off the page'); },
  spill(e) { this.must(this.standing && e.n > 0 && e.cells.length, 'nothing was too much'); e.cells.forEach((c) => this.at(c)); },
  bell(e) { this.must(e.left === (e.delta === undefined ? this.bell - 1 : Math.max(0, this.bell + e.delta)), 'the bell jumped from ' + this.bell); this.bell = e.left; },
  turn(e) {
    this.must(e.n === this.turn + 1, 'turn ' + this.turn + ' was followed by ' + e.n); this.must(e.places > 0, 'a turn without an X');
    if (this.bell !== null) this.must(e.bell === this.bell || e.bell === this.bell - 1, 'the bell jumped from ' + this.bell);
    this.must(!this.foeCells, 'their line was never cleared'); this.must(!this.runs('O').length, 'a line of theirs was forgotten: ' + this.runs('O').join(' | '));
    if (!R.TUNING.hold && this.turn && !(this.last >= R.TUNING.chainCap)) this.must(!this.runs('X').length, 'a line of yours was forgotten: ' + this.runs('X').join(' | '));      // the old way, without T.hold: whatever is finished goes off
    this.must(!this.asked, 'the turn went on without an answer'); this.must(!this.eraser, 'the eraser of yesterday'); this.theirs = false;
    if (this.turn) { this.streak = this.scored ? this.streak + 1 : 0; this.cells.forEach((c) => { if (c.blocked && c.since < this.turn) { c.blocked--; this.must(c.blocked, 'should have been uncovered ' + show(c)); } }); }
    this.fumbled = new Set(); this.scored = false; this.turn = e.n; this.bell = e.bell; this.places = e.places; this.fresh = true;
  },
  intent(e) {
    if (e.again) { this.must(this.plan, 'changed what was never planned'); this.plan = plain(e); return; }      // moved, or fewer of them: what you have taken stays taken
    this.must(this.fresh || this.redraw, 'planned twice in a turn'); if (this.fresh) this.standing = false; this.fresh = this.redraw = false;
    this.plan = plain(e); if (this.subject === 'art') this.frame = e.twist.cells[0];
    const sp = this.plan.special; if (sp) this.must(sp.in >= 1, 'a special that is already over');
    e.places.forEach((p, i) => { const c = this.at(p); this.must(!c.m && !c.hole && !c.margin && p.fake === undefined, 'pencilled where it cannot go'); this.must(!e.places.slice(0, i).some((q) => same(p, q)), 'pencilled twice'); });
  },
  level() {},

  /* ---- hold and strike ---- */
  loaded(e) { this.complete(e.lines, this.odd); this.must(e.n === e.lines.length && e.was === this.loads.length, 'counted wrong, there were ' + this.loads.length); const now = e.lines.map(name).sort(); this.loads = now; if (!e.n) this.asked = false; },
  eraser(e) {
    if (!e.cells.length) { this.must(this.eraser, 'put down what he was not holding'); this.must(e.why === 'gone' || e.why === 'rattled', 'why?'); this.eraser = null; return; }
    const on = e.cells.filter((c) => c.on), line = (p) => this.loads.some((ln) => ln.split(' ').includes(key(p)));
    this.must(!this.theirs, 'reached for a line before he had finished writing'); this.must(this.loads.length, 'nothing is loaded'); const many = this.foe.eraser === undefined ? R.TUNING.hold.eraser : this.foe.eraser, most = Math.max(1, many - 1), odd = this.loads.some((ln) => ln.split(' ').slice(1).some((k) => { const c = this.cells.get(k); return c.margin || c.m !== 'X'; })), idle = [...this.cells.values()].filter((c) => !c.margin && !c.hole && !line(c)).length;
    this.must(e.of === e.cells.length && new Set(e.cells.map(key)).size === e.of && e.of === Math.min(many, on.length + idle), e.of + ' squares, and it hovers over ' + many);
    this.must(e.n === on.length && (e.n >= 1 || odd) && (e.n < e.of || many === 1 || !idle) && e.n <= Math.min(this.loads.length, most) && (e.n === Math.min(this.loads.length, most) || odd), on.length + ' of ' + e.of + ' on ' + this.loads.length + ' loaded lines');
    e.cells.forEach((p) => { const c = this.at(p); this.must(Object.keys(p).sort().join() === 'c,on,r', 'says more about a square than he should: ' + show(p)); this.must(!c.hole && !c.margin, 'not a square'); this.must(p.on === line(p) && (!p.on || c.m === 'X'), 'wrong about ' + key(p)); });
    this.eraser = { cells: plain(e.cells), n: e.n };
  },
  choose() { this.must(this.loads.length, 'nothing to choose'); this.must(this.places <= 0 || !this.room, 'there is an X to place first'); this.asked = true; },
  strike(e) { this.must(show(e.lines.map(name).sort()) === show(this.loads) && e.n === e.lines.length && e.n > 0, 'struck something else than was loaded'); this.must(e.waited >= 0 && e.waited < this.turn, 'waited ' + e.waited); this.asked = false; this.pen = { at: null, drawn: [], ran: [], left: null, was: e.lines.map(name) }; },
  /* one pull: along a loaded line, on to the edge, over every O on the way, and an X where it stops */
  pull(e) {
    const P = this.pen, cells = e.cells.map((p) => this.at(p)); this.must(P, 'pulled without a pen'); this.must(!P.stuck, 'the pen had nowhere left to go'); this.must(this.odd || this.skips || P.more || P.was.includes(name(e)), 'that line was not loaded');
    const id = e.ring ? e.id.slice(0, -1) : STEP[e.dir] ? track(e.dir, e.cells[0]) : name(e); this.must(!P.drawn.includes(id) || this.odd, 'the same line twice'); P.drawn.push(id); this.must(!P.at || this.odd || e.cells.some((p) => same(p, P.at)), 'the pen was lifted and put down again'); this.must(!e.way || !same(P.at, e.to), 'pulled nowhere');
    if (e.ring) { this.must(this.odd && Math.abs(e.way) === 1 && e.cells.every((p) => e.ring.some((q) => same(p, q))) && e.ring.some((q) => same(q, e.to)), 'a way round the page that is none'); this.must(!e.made || same(e.made, P.left), 'left another X'); const b = e.ring[e.ring.length - 1], a = e.ring[e.ring.length - 2] || b, dr = Math.sign(b.r - a.r) || 1, dc = Math.sign(b.c - a.c) || 1;
      this.exit = { dir: STEP[e.dir] ? e.dir : dr === dc ? 'd' : 'a', way: STEP[e.dir] ? e.way : dr, r: e.to.r / Math.max(1, this.rows - 1), c: e.to.c / Math.max(1, this.cols - 1) }; if (this.gravity && (e.made ? !same(e.made, e.to) : !this.at(e.to).m)) P.stuck = true; } else if (!STEP[e.dir]) { this.must(e.way === 0 && !P.left && !P.ran.length, 'a heap is only gone over'); P.stuck = true; } else {
      const [dr, dc] = STEP[e.dir]; let end = null; for (let q = cells.find((c) => !c.margin); q && !q.margin; q = this.cells.get((q.r + dr * e.way) + ',' + (q.c + dc * e.way))) if (!q.hole) end = q;
      this.must(Math.abs(e.way) === 1 && same(end, e.to), 'did not stop at the edge'); this.must(P.ran.every((p) => track(e.dir, p) === id && !cells.some((c) => same(c, p))), 'ran over an O that was not in its way'); this.must(![...this.cells.values()].some((c) => c.m === 'O' && track(e.dir, c) === id && !cells.includes(c) && !c.star && c.kind !== 'candy' && !this.odd && !P.was.some((ln) => ln.split(' ').includes(key(c)))), 'left an O in its way');
      this.must(show(e.made) === show(P.left), 'left an X at ' + show(P.left) + ' and says ' + show(e.made)); if (this.gravity) { this.must(!e.made || e.made.c === e.to.c, 'fell into another column'); if (!e.made ? !end.m : !same(e.made, e.to)) P.stuck = true; } else this.must(e.made ? same(e.made, e.out || e.to) : !this.free(end), 'left no X on a free square');
      this.exit = { dir: e.dir, way: e.way, r: e.to.r / Math.max(1, this.rows - 1), c: e.to.c / Math.max(1, this.cols - 1) };
    }
    if (e.out) this.must(this.subject === 'cs' || this.plan.twist.to, 'came out somewhere without a hole');
    Object.assign(P, { at: e.out || e.to, ran: [], left: null, was: this.runs('X') });
  },
  lift(e) {
    const P = this.pen; this.must(P && e.pulls === P.drawn.length && e.pulls > 0 && e.pulls <= R.TUNING.hold.pulls, 'lifted without a pull'); this.must(!P.left, 'an X nobody drew'); this.pen = null; this.complete(e.lines, this.odd); this.must(e.n === e.lines.length && e.n > 0, 'counted wrong');
    if (this.odd) { this.due = e.lines.map(name); return; }
    const on = e.lines.filter((ln) => STEP[ln.dir]).map((ln) => track(ln.dir, ln.cells[0])), at = (c) => ['h', 'v', 'd', 'a'].some((d) => on.includes(track(d, c))); this.must(P.ran.every(at), 'an O that was on none of the lines'); if (!this.odd) this.must(!this.marks('O').some((c) => at(c) && !e.lines.some((ln) => ln.cells.some((p) => same(p, c))) && !c.star && c.kind !== 'candy'), 'left an O on one of the lines');
    this.due = e.lines.map(name);
  },
  safe(e) { e.cells.forEach((p) => { const c = this.at(p); this.must(c.m === 'X' && c.id === p.id, 'made safe what is not there'); this.must(p.star || p.lam, 'and nothing has come of it'); c.star = p.star; c.lam = p.lam; }); },
  hold(e) { this.must(this.asked && e.n === this.loads.length, 'held what was not loaded'); this.asked = false; this.theirs = true; },
  rub(e) {
    const c = this.at(e), p = this.eraser && this.eraser.cells.find((q) => same(q, e)); this.must(p && !this.rubs, 'none of the three'); this.must(p.on === e.on, 'on the line, or not?'); this.eraser = null;
    this.must(e.hit === c.m && e.id === c.id, 'something else is there: ' + show(c.m)); if (!e.saved) this.must(e.shiny === (e.hit === 'X' && c.stain % this.every === this.every - 1), 'shiny, or not?');
    this.rubs = Object.assign({ stain: c.stain, solid: c.star || c.kind === 'candy' || (c.sticker === 'skunk' && c.m === 'X') }, plain(e));
  },
  /* the line that crossed out the last one comes in from the other side: the first free square on its way */
  enter(e) {
    const [dr, dc] = STEP[e.dir], at = this.at(e.at); this.must(this.turn === 0 && Math.abs(e.way) === 1, 'came in in the middle of the page'); this.must(this.gravity ? e.c === e.at.c : same(e, e.at), 'an X somewhere else'); this.must(!at.margin, 'off the page');
    for (let q = at; ;) { q = this.at({ r: q.r - dr * e.way, c: q.c - dc * e.way }); if (q.margin) break; if (!this.gravity) this.must(!this.free(q), 'could have stopped at ' + key(q)); }
    this.coming = plain(e);
  },

  /* ---- everything around the page ---- */
  trinket(e) {
    const kit = /^(kit|pocket)_(\w+)$/.exec(e.id); this.must(R.TRINKETS[e.id] || (kit && (R.KITS[kit[2]] || R.CONTRABAND[kit[2]])), 'no such knickknack');
    if (e.ghost) this.ghosts.push(e.ghost);
    if (!this.charges) return;
    if (e.armed === true) { this.must(!this.armed[e.id] && this.charges[e.id] > 0, 'armed without a use left'); this.armed[e.id] = true; this.charges[e.id]--; }
    if (e.armed === false) { this.must(this.armed[e.id], 'put away what was not out'); delete this.armed[e.id]; this.charges[e.id]++; }
    if (e.used) { this.must(this.charges[e.id] > 0, 'used without a use left'); this.charges[e.id]--; }
    if (e.left !== undefined) { this.must(e.left >= 0, 'uses owed'); this.charges[e.id] = e.left; }      // it says how many are left: refilled, copied, or paid for with candy
  },
  special(e) {
    this.must(['telegraph', 'fire', 'fizzle'].includes(e.stage), 'no such stage');
    if (e.stage === 'telegraph') return;
    const sp = this.plan.special; this.must(sp && sp.in === 1 && sp.id === e.id, 'fired out of the blue');
    this.must(show(sp.cells) === show((e.spared ? [e.spared] : []).concat(e.cells)) && sp.row === e.row && sp.col === e.col, 'fired somewhere else');
  },
  twist(e) { this.must(['fire', 'move', 'bluff'].includes(e.stage) && e.id === this.subject, 'no such twist'); if (this.subject === 'nibbles') this.pet = null; if (e.stage === 'move') this.frame = e.cells[0]; },
  phase(e) {
    /* in Detention nobody stands up. They get worse, and that is that. Moe also when it is too loud */
    if (this.solo) { const at = R.SUBJECTS[this.subject].twist.worse || [0.5]; this.must(e.n === this.worse + 2 && e.enraged && this.worse < at.length, 'worse than he can get'); this.must(this.hp <= this.hpMax * at[this.worse] || this.subject === 'moe', 'too healthy to be angry'); this.worse++; return; }
    this.must(this.boss, 'a student got angry'); this.must(e.n === this.phase + 1, 'went from phase ' + this.phase + ' to ' + e.n); this.must(this.hp > 0, 'stood up after dying');
    this.must(this.hp <= this.boundaries()[e.n - 2], 'too healthy to be angry'); this.phase = e.n; this.stand = 0; this.standing = true;
  },
  confiscate(e) { this.must(!this.disabled.includes(e.id), 'taken twice'); this.disabled.push(e.id); },
  returned(e) { this.must(this.disabled.includes(e.id), 'gave back what was not taken'); this.disabled = this.disabled.filter((id) => id !== e.id); },
  sticker(e) {
    const c = this.at(e); this.must(c.sticker === e.id && R.STICKERS[e.id] && ['page', 'candy', 'more', 'free', 'held'].includes(e.what), 'no such sticker');
    if (e.what === 'more') { this.must(c.m === 'X', 'a Unicorn without an X'); this.places++; }
  },
  say(e) { this.must(typeof e.line === 'string' && e.line.length > 1, 'said nothing'); },
  win(e) { this.must(this.hp === 0, 'won with health left'); this.must(e.turnsLeft === this.bell && e.overkill >= 0, 'turns left'); this.must(!this.boss || this.phase === this.boundaries().length + 1, 'died in phase ' + this.phase + ' without making its speech'); this.over = 'win'; },
  loss() { this.must(this.hearts === 0, 'expelled with hearts left'); this.over = 'loss'; },
};

module.exports = { Shadow, SHAPE, name, same, key, show, fits, plain };

/* BLEEDTHROUGH: the day as somebody knows it who gets nothing but the events. The desk, the shop and the strip at the bottom of a fight do exactly this, so it is written
   down as strictly as possible: an event that does not fit what was known before throws, and after every call the diary has to say the same as the run.

     const diary = Diary.of(run)     what there is right now
     diary.play(events)              throws at the first event that makes no sense
     diary.diff(run)                 [] or a list of what nobody told

   sound(run) are the laws a run has to keep at any moment, whatever has happened. */
'use strict';
const { R, show } = require('./kit.js');

const MOVES = ['straight', 'slant', 'long', 'double', 'strike', 'steal'];
const PHASES = ['map', 'page', 'duel', 'finish', 'desk', 'stick', 'stall', 'study', 'event', 'victory', 'over'];
const whole = (n) => Number.isInteger(n);

class Diary {
  static of(run) {
    const grades = {}; run.trinkets.forEach((id) => { grades[id] = (run.grades || {})[id] || 0; });
    return Object.assign(new Diary(), {
      candy: run.candy, hearts: run.hearts, max: run.heartsMax, tape: run.tape, own: run.trinkets.slice(), grades, pairs: (run.taped || []).map((p) => p.slice()), slots: run.slots,
      moves: Object.assign({}, run.moves), pockets: run.pockets.slice(), stickers: run.stickers.map((q) => ({ id: q.id, r: q.r, c: q.c })), gum: run.gum || 0, half: null, told: 0,
    });
  }
  no(why) { throw new Error('the events do not fit: ' + why + (this.now ? ', at event ' + this.i + ' ' + show(this.now) : '')); }
  must(v, why) { if (!v) this.no(why); }
  used() { return this.own.length - this.pairs.length + this.gum; }
  drop(id) { this.own = this.own.filter((x) => x !== id); delete this.grades[id]; this.pairs = this.pairs.filter((p) => !p.includes(id)); }

  play(events) {
    this.must(Array.isArray(events), 'no list of events but ' + show(events));
    events.forEach((e, i) => { this.now = e; this.i = i; this.must(e && typeof e.t === 'string', 'an event without a name'); this.other = this.gone; this.gone = null; if (ON[e.t]) { ON[e.t].call(this, e); this.told++; } });
    this.now = null; this.must(!this.half, 'half of a taped pair: ' + this.half); this.must(!this.box, 'an empty shoebox'); return this;
  }
  diff(run) {
    const out = [], put = (what, a, b) => { const x = show(a), y = show(b); if (x !== y) out.push(what + ': the events say ' + x + ', the run says ' + y); }, now = Diary.of(run), list = (a) => a.slice().sort();
    put('candy', this.candy, now.candy); put('hearts', this.hearts, now.hearts); put('heartsMax', this.max, now.max); put('tape', this.tape, now.tape); put('knickknacks', list(this.own), list(now.own));
    this.own.forEach((id) => { if (now.own.includes(id)) put('grade of ' + id, this.grades[id], now.grades[id]); });
    put('pairs', list(this.pairs.map((p) => list(p).join('+'))), list(now.pairs.map((p) => list(p).join('+')))); MOVES.forEach((m) => put('level of ' + m, this.moves[m], now.moves[m]));
    put('pockets', list(this.pockets), list(now.pockets)); put('stickers', list(this.stickers.map((q) => q.id + ' ' + q.r + ',' + q.c)), list(now.stickers.map((q) => q.id + ' ' + q.r + ',' + q.c))); put('blocked slots', this.gum, now.gum);
    return out;
  }
}
const ON = {
  candy(e) { this.must(whole(e.delta) && e.delta !== 0, 'candy that is no candy'); this.must(e.left === this.candy + e.delta, 'candy was ' + this.candy); this.must(e.left >= 0, 'candy below zero'); this.candy = e.left; },
  heart(e) {
    if (e.max !== undefined) { this.must(whole(e.max) && e.max > 0, 'a strange number of hearts at most'); this.max = e.max; }
    this.must(whole(e.delta) && (e.delta !== 0 || e.max !== undefined), 'hearts that are no hearts'); this.must(e.left === this.hearts + e.delta, 'hearts were ' + this.hearts); this.must(e.left >= 0 && e.left <= this.max, 'more hearts than fit, or fewer than none, at most ' + this.max); this.hearts = e.left;
  },
  hit(e) { this.must(whole(e.hearts) && e.hearts > 0, 'a hit without hearts'); this.must(e.left === Math.max(0, this.hearts - e.hearts), 'hearts were ' + this.hearts); this.hearts = e.left; },
  tape(e) { this.must(whole(e.delta) && e.delta !== 0 && e.left === this.tape + e.delta && e.left >= 0, 'tape was ' + this.tape); this.tape = e.left; },
  trinket(e) {
    if (!e.got) return; this.must(R.TRINKETS[e.id], 'no such knickknack');                      // without got it is one that did something in a fight
    const mine = this.own.includes(e.id), pair = this.pairs.find((p) => p.includes(e.id));
    /* the shoebox: whatever was in it has left, something else is in its place, and what is taped to it stays taped to it */
    if (e.box && e.got === 'gone') { this.must(mine, 'it was not in the box'); this.box = pair ? pair.find((x) => x !== e.id) : 'alone'; this.pairs = this.pairs.filter((p) => p !== pair); this.drop(e.id); return; }
    if (e.box && e.got === 'new') { this.must(!mine && this.box, 'out of the blue'); this.own.push(e.id); this.grades[e.id] = e.grade; if (this.box !== 'alone') this.pairs.push([e.id, this.box]); this.box = null; return; }
    if (e.got === 'new') { this.must(!mine, 'new, and already yours'); this.must(whole(e.grade) && e.grade >= 0 && e.grade <= 3, 'a new one without its grade'); this.own.push(e.id); this.grades[e.id] = e.grade; this.must(this.used() <= this.slots, 'there was no room for it: ' + this.own.join(' ')); return; }
    if ((e.got === 'sold' || e.got === 'gone') && this.other === e.id) return;                  // the other half of a pair, told as well
    this.must(mine, e.got + ', and it is not yours');
    if (e.got === 'better') { this.must(e.grade > this.grades[e.id] && e.grade <= 3, 'better than ' + this.grades[e.id] + '?'); this.grades[e.id] = e.grade; } else if (e.got === 'worse') { this.must(e.grade < this.grades[e.id] && e.grade >= 0, 'worse than ' + this.grades[e.id] + '?'); this.grades[e.id] = e.grade; } else if (e.got === 'sold' || e.got === 'gone') { this.gone = pair ? pair.find((x) => x !== e.id) : null; if (this.gone) this.drop(this.gone); this.drop(e.id); } else if (e.got === 'taped') {
      if (e.with && !this.half) { this.must(this.own.includes(e.with) && e.with !== e.id, 'taped to nothing'); if (!pair) this.pairs.push([e.id, e.with]); else this.must(pair.includes(e.with), 'a third one'); } else if (this.half) { this.must(!pair, 'a third one'); this.pairs.push([this.half, e.id]); this.half = null; } else { this.must(!pair, 'a third one'); this.half = e.id; }
    } else this.no('got is ' + e.got);
  },
  level(e) { this.must(MOVES.includes(e.move) && whole(e.to) && e.to > this.moves[e.move], 'level was ' + this.moves[e.move]); this.moves[e.move] = e.to; },
  pocket(e) {
    this.must((R.CONTRABAND || {})[e.id], 'no such contraband');
    if (e.got) this.pockets.push(e.id); else { const i = this.pockets.indexOf(e.id); this.must((e.used || e.gone) && i >= 0, 'it is not in a pocket'); this.pockets.splice(i, 1); }
  },
  sticker(e) {
    if (e.what === 'stick') { this.must(R.STICKERS[e.id] && !this.stickers.some((q) => q.r === e.r && q.c === e.c), 'a sticker on a sticker'); this.stickers.push({ id: e.id, r: e.r, c: e.c }); }
    if (e.what === 'off') { const i = this.stickers.findIndex((q) => q.r === e.r && q.c === e.c && q.id === e.id); this.must(i >= 0, 'peeled off what was not there'); this.stickers.splice(i, 1); }
  },
  gum(e) { this.must(whole(e.n) && e.n >= 0 && e.n !== this.gum, 'gum was ' + this.gum); this.gum = e.n; },
};

/* ---- what is always true ---- */
const node = (run, id) => [].concat(...run.map.rows).find((n) => n.id === id);
const plain = (x, at = 'run') => {                       // nothing in it that a save would lose
  if (x === null || typeof x === 'string' || typeof x === 'boolean') return null;
  if (typeof x === 'number') return Number.isFinite(x) && !Object.is(x, -0) ? null : at + ' is ' + (Object.is(x, -0) ? '-0' : x);
  if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) { const no = plain(x[i], at + '[' + i + ']'); if (no) return no; } const own = Object.keys(x).length; return own === x.length ? null : at + ' is a list with holes or names in it'; }
  if (typeof x === 'object') { const p = Object.getPrototypeOf(x); if (p !== Object.prototype && p !== null) return at + ' is a ' + (x.constructor && x.constructor.name); for (const k of Object.keys(x)) { const no = plain(x[k], at + '.' + k); if (no) return no; } return null; }
  return at + ' is ' + typeof x;
};
function sound(run) {
  const must = (v, why) => { if (!v) throw new Error(why); }, ph = R.phase(run), uniq = (a) => new Set(a).size === a.length, no = plain(run);
  must(!no, 'a save would lose something: ' + no);
  must(PHASES.includes(ph), 'no such phase: ' + ph); must(run.v === 3, 'version ' + run.v);
  ['hearts', 'heartsMax', 'candy', 'tape', 'period', 'slots', 'gum', 'pocketMax'].forEach((k) => must(whole(run[k]) && run[k] >= 0, k + ' is ' + run[k]));
  must(run.hearts <= run.heartsMax, 'more hearts than fit: ' + run.hearts + ' of ' + run.heartsMax);
  must(run.hearts > 0 || ph === 'over' || (run.duel && run.duel.over === 'loss'), 'no hearts left, and still in school: ' + ph);
  must(uniq(run.trinkets), 'the same thing twice: ' + run.trinkets); run.trinkets.forEach((id) => { must(R.TRINKETS[id], 'no such knickknack: ' + id); const g = run.grades[id] || 0; must(whole(g) && g >= 0 && g <= 3, 'grade of ' + id + ' is ' + g); }); Object.keys(run.grades).forEach((id) => must(run.trinkets.includes(id), 'a grade is left of ' + id + ', which is not there any more'));
  const tied = [].concat(...run.taped); must(run.taped.every((p) => p.length === 2) && uniq(tied) && tied.every((id) => run.trinkets.includes(id)), 'taped wrong: ' + show(run.taped) + ' of ' + run.trinkets);
  must(run.trinkets.length - run.taped.length + run.gum <= run.slots, run.trinkets.length + ' things, ' + run.taped.length + ' pairs and ' + run.gum + ' gum in ' + run.slots + ' slots');
  must(show(Object.keys(run.moves).sort()) === show(MOVES.slice().sort()), 'the moves are ' + Object.keys(run.moves)); MOVES.forEach((m) => must(whole(run.moves[m]) && run.moves[m] >= 1 && run.moves[m] <= 20, 'level of ' + m + ' is ' + run.moves[m]));
  must(run.pockets.length <= run.pocketMax && run.pockets.every((id) => R.CONTRABAND[id]), 'pockets: ' + run.pockets);
  must(run.stickers.every((q) => R.STICKERS[q.id] && whole(q.r) && whole(q.c) && q.r >= 0 && q.c >= 0) && uniq(run.stickers.map((q) => q.r + ',' + q.c)), 'stickers: ' + show(run.stickers));
  must(uniq(run.met), 'met somebody twice: ' + run.met); must(run.summer || uniq(run.beaten), 'beat somebody twice: ' + run.beaten); run.met.concat(run.beaten).forEach((id) => must(R.SUBJECTS[id], 'nobody is called ' + id));
  must(Array.isArray(run.desk) && Array.isArray(run.trail), 'desk or trail is no list');
  if (ph !== 'victory' && ph !== 'over') {
    must(run.map && Array.isArray(run.map.rows) && run.map.period === run.period, 'the map is of period ' + (run.map && run.map.period) + ' and this is ' + run.period);
    if (run.at === null) must(!run.trail.length, 'nowhere, and already walked ' + run.trail); else {
      must(node(run, run.at), 'standing on ' + run.at + ', which is not on the map'); must(run.trail[run.trail.length - 1] === run.at, 'the trail ends at ' + run.trail[run.trail.length - 1] + ' and not at ' + run.at);
      run.trail.forEach((id, i) => must(i ? node(run, run.trail[i - 1]).to.includes(id) : run.map.rows[0].some((n) => n.id === id), 'walked through a wall: ' + run.trail));
    }
  }
  return ph;
}

module.exports = { Diary, sound, plain, node, MOVES, PHASES };

/* Somebody who sees nothing but the events (docs/CONTRACTS.md) and keeps his own picture of the day with them. If it is another one than the real one, somebody has changed something and told nobody: then the screen would be wrong as well.
     const eye = new Eye(run)     as it stands now          eye.hear(events)     everything in its order, and he complains at once if something can not have happened (this.odd)          eye.wrong(run) -> []     what is different from the truth */
'use strict';
const json = JSON.stringify, name = (c) => `${c.r},${c.c}`;
class Eye {
  constructor(run) { this.odd = []; this.day(run); this.fight(run); }
  day(run) { Object.assign(this, { holes: run.trinkets.some((id) => id === 'pocketVoid' || id === 'mysteryMeat' || id === 'photocopier'), hearts: run.hearts, max: run.heartsMax, candy: run.candy, tape: run.tape, marks: run.marks.slice().sort(), pockets: run.pockets.slice().sort(), things: Object.assign({}, run.grades), taped: run.taped.length, gum: run.gum }); }
  fight(run) { const D = run.duel; this.D = D && !D.over ? { rows: D.size.rows, cols: D.size.cols, cells: D.cells.map((c) => ({ r: c.r, c: c.c, m: c.m, k: c.k, id: c.id, soak: c.soak, shut: !!c.shut })), hp: D.foe.hp, max: D.foe.hpMax, phase: D.foe.phase, lit: D.lit.slice().sort(), plan: D.plan.slice().sort(), hand: D.hand.slice(), turn: D.turn, page: D.page, held: D.held, choosing: D.choosing, over: null, signs: json(D.signs), omen: D.omen ? D.omen.id : null, dizzy: D.away === D.turn } : null; }
  no(why) { if (this.odd.length < 5) this.odd.push(why); }
  at(q) { return this.D.cells[q.r * this.D.cols + q.c]; }
  gone(q, who, why) { const c = this.at(q); if (!c.m) this.no(`${why}: nothing was on ${name(q)}`); else { if (q.id !== undefined && c.id !== q.id) this.no(`${why}: another mark was on ${name(q)}`); if (who && c.m !== who) this.no(`${why}: that was no ${who} on ${name(q)}`); } c.m = null; c.k = null; c.id = 0; }
  hear(events) { for (const e of events) { try { this.one(e); } catch (x) { this.no(e.t + ': ' + x.message); } } return this; }
  one(e) {
    const D = this.D, clear = () => { D.cells.forEach((c) => Object.assign(c, { m: null, k: null, id: 0, shut: false })); }; if (D && D.over && !/^(chain|say|clear|candy|heart|pop|spark|hurt|trinket|pocket|foeheal)$/.test(e.t)) this.no(e.t + ' after the end');
    switch (e.t) {
      case 'page': { if (e.n > 1 && D.cells.some((c) => c.shut && !c.m && !this.holes)) this.no('the page was full, and a square was only shut'); const soft = new Map(e.soaks.map((q) => [name(q), q.n])); clear(); D.cells.forEach((c) => { c.soak = soft.get(name(c)) || 0; }); Object.assign(D, { page: e.n, lit: [], plan: [], held: 0, choosing: false, signs: '[]' }); break; }
      case 'turn': this.warned = (this.warned || 0) + 1; Object.assign(D, { turn: e.n, hand: e.hand.slice(), plan: e.plan.map((q) => this.at(q) && q.r * D.cols + q.c).sort(), omen: e.omen ? e.omen.id : null, choosing: false, dizzy: false }); break;
      case 'plan': D.plan = e.plan.map((q) => q.r * D.cols + q.c).sort(); break;
      case 'reel': if (D.dizzy) this.no('too dizzy, and dizzier still'); if (!e.src) { if (D.reeled !== undefined && D.turn - D.reeled < 2) this.no('reeling twice in a row'); D.reeled = D.turn; } D.dizzy = true; break;      // with a src it was no blow, and does not count as one
      case 'more': D.hand = e.hand.slice(); D.choosing = false; break;
      case 'mark': { const c = this.at(e); if (c.m) this.no(`an ${e.who} on top of an ${c.m}: ${name(e)} (${e.src})`); if (c.shut && e.who === 'O') this.no(`an O on a shut square: ${name(e)} (${e.src})`); if (e.who === 'O' && D.dizzy && /^(foe|his)$/.test(e.src)) this.no('he writes, and he was reeling'); if (e.who === 'O' && D.choosing) this.no('he writes, and you have not decided'); Object.assign(c, { m: e.who, k: e.k, id: e.id }); if (e.src === 'hand') { if (!D.hand[e.slot]) this.no('there was no mark in that hand'); D.hand[e.slot] = null; } break; }
      case 'kind': { const c = this.at(e); if (c.id !== e.id) this.no('kind: another mark'); c.k = e.k; break; }
      case 'lit': D.lit = e.lines.map((l) => l.key).sort(); if (!D.lit.length) D.choosing = false; break;      // nothing is lit any more: nothing to decide
      case 'choose': D.choosing = true; break;
      case 'hold': D.held = e.n; D.choosing = false; break;
      case 'go': { let ink = 0, press = 0; for (const p of e.parts) { if (p.ink) ink += p.ink; if (p.press) press += p.press; if (p.xpress) press *= p.xpress; } if (Math.abs(Math.max(0, ink) - e.ink) > 0.51 || Math.abs(Math.max(0, press) - e.press) > 0.011) this.no(`the parts say ${ink} x ${press}, GO! says ${e.ink} x ${e.press}`); if (Math.abs(e.damage - e.ink * e.press) > 0.51 && e.damage < 1e59) this.no(`${e.ink} x ${e.press} is not ${e.damage}`); const once = e.parts.filter((p) => p.r !== undefined && p.line !== undefined && !p.id).map(name), soft = e.parts.flatMap((p) => p.cells || []).map(name), all = [...new Set(e.lines.flatMap((l) => l.cells).map(name))]; if (new Set(once).size !== once.length || once.length !== all.length) this.no(`${once.length} squares counted, and there are ${all.length}`); if (new Set(soft).size !== soft.length) this.no('a soaked square has been counted twice'); if (e.k && !e.parts.some((p) => p.link === e.k && p.press >= e.k)) this.no('a link of a chain without its PRESS');
        if (!e.k) D.held = 0; D.choosing = false; D.lit = []; break; }
      case 'clear': (e.cells || []).forEach((q) => this.gone(q, e.who === 'O' ? 'O' : null, 'clear')); (e.stay || []).forEach((q) => { if (this.at(q).id !== q.id) this.no('it says it stays, and it is not there'); }); (e.wiped || []).forEach((q) => this.gone(q, 'O', 'wiped')); (e.soaks || []).forEach((q) => { this.at(q).soak = q.n; }); break;
      case 'soak': e.cells.forEach((q) => { const c = this.at(q); if (c.soak === q.n) this.no('soaked, and it is as wet as before'); c.soak = q.n; }); break;
      case 'rub': e.cells.forEach((q) => this.gone(q, q.who, 'rub')); break;
      case 'flip': e.cells.forEach((q) => { const c = this.at(q); if (c.id !== q.id || !c.m || c.m === q.to) this.no(`flip: ${name(q)}`); c.m = q.to; c.k = null; }); break;
      case 'move': { const was = e.moves.map((q) => Object.assign({}, this.at(q.from))); e.moves.forEach((q, i) => { if (was[i].id !== q.id) this.no(`move: another mark on ${name(q.from)}`); this.gone(q.from, null, 'move'); }); e.moves.forEach((q, i) => { if (!q.to) return; const c = this.at(q.to); if (c.m) this.no(`moved onto another mark: ${name(q.to)}`); Object.assign(c, { m: was[i].m, k: was[i].k, id: was[i].id }); }); break; }
      case 'shut': e.cells.forEach((q) => { this.at(q).shut = true; }); break;
      case 'unshut': e.cells.forEach((q) => { this.at(q).shut = false; }); break;
      case 'hit': if (e.hp > D.hp || D.hp - e.hp > e.damage + 0.001) this.no(`a hit of ${e.damage}, and ${D.hp} became ${e.hp}`); D.hp = e.hp; break;
      case 'foeheal': if (D.hp + e.amount !== e.hp || e.hp > D.max) this.no('foeheal'); D.hp = e.hp; break;
      case 'phase': if (e.n !== D.phase + 1 && !e.solo) this.no('phase ' + e.n + ' after ' + D.phase); if (!e.solo) D.phase = e.n; break;
      case 'signs': D.signs = json(e.signs); break;
      case 'omen': if (!e.again) this.warned = 0; D.omen = e.id; break;
      case 'special': if (!D.omen || !this.warned) this.no('a special nobody has announced: ' + e.id); D.omen = null; break;
      case 'win': case 'loss': D.over = e.t; break;
      case 'hurt': if (Math.max(0, this.hearts - e.hearts) !== e.left) this.no(`${this.hearts} hearts, ${e.hearts} gone, ${e.left} left`); this.hearts = e.left; break;
      case 'heart': if (e.max) this.max = e.max; if (this.hearts + e.delta !== e.left) this.no(`${this.hearts} hearts, ${e.delta} more, ${e.left} now`); this.hearts = e.left; break;
      case 'candy': if (this.candy + e.delta !== e.left) this.no(`${this.candy} candy, ${e.delta} more, ${e.left} now (${e.src})`); this.candy = e.left; break;
      case 'tape': if (this.tape + e.delta !== e.left) this.no('tape'); this.tape = e.left; break;
      case 'shatter': if (this.marks.includes(e.k)) this.swap(e.k, 'x'); break;      // one that was only a copy leaves nothing behind
      case 'pen': if (e.gone) this.swap(e.id, 'x'); else this.swap(e.out || 'x', e.id); break;
      case 'pocket': if (e.got) this.pockets = this.pockets.concat(e.id).sort(); else { const i = this.pockets.indexOf(e.id); if (i < 0) this.no('that was in no pocket: ' + e.id); else this.pockets.splice(i, 1); } break;
      case 'trinket': if (e.got === 'gone' || e.got === 'sold') delete this.things[e.id]; else if (e.got === 'taped') this.taped++; else this.things[e.id] = e.grade; break;
      case 'gum': this.gum = e.n; break;
    }
  }
  swap(a, b) { const i = this.marks.indexOf(a); if (i < 0) return this.no('no ' + a + ' in the case'); this.marks[i] = b; this.marks.sort(); }
  wrong(run) {
    const out = this.odd.splice(0), D = run.duel, E = this.D, say = (what, mine, real) => { if (json(mine) !== json(real)) out.push(`${what}: he heard ${json(mine)}, and it is ${json(real)}`); };
    say('hearts', this.hearts, run.hearts); say('candy', this.candy, run.candy); say('tape', this.tape, run.tape); say('the case', this.marks, run.marks.slice().sort()); say('pockets', this.pockets, run.pockets.slice().sort()); say('gum', this.gum, run.gum);
    say('knickknacks', Object.keys(this.things).sort().map((k) => k + this.things[k]), run.trinkets.slice().sort().map((k) => k + run.grades[k]));
    if (E && D && D.cells) { E.cells.forEach((c, i) => { const q = D.cells[i], a = c.m && `${c.m}${c.k ? ' ' + c.k : ''} #${c.id}`, b = q.m && `${q.m}${q.k ? ' ' + q.k : ''} #${q.id}`; if (a !== b) say('on ' + name(q), a, b); if (c.soak !== q.soak) say('the paper of ' + name(q), c.soak, q.soak); if (c.shut !== !!q.shut) say('shut, ' + name(q), c.shut, !!q.shut); });
      say('health', E.hp, D.foe.hp); say('round', E.phase, D.foe.phase); say('over', E.over, D.over); if (!D.over) { say('lit', E.lit, D.lit.slice().sort()); say('red', E.plan, D.plan.slice().sort()); say('the hand', E.hand, D.hand); say('turn', E.turn, D.turn); say('page', E.page, D.page); say('held', E.held, D.held); say('asked', E.choosing, D.choosing); say('signs', E.signs, json(D.signs)); say('omen', E.omen, D.omen ? D.omen.id : null); } }
    return out;
  }
}
module.exports = { Eye };

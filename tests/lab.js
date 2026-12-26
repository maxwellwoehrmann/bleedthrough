/* What the tests of the rules share: a page that looks like its picture, and a few words to ask what has happened on it.
     page('XX. .O. ...', o)   somebody in the middle of a fight, at the start of his turn. X is yours, O is theirs, . is free, any other letter is looked up in o.as: { S: 'star' }
         soak: '22. ...'  how deep the paper is (. is dry)      have: { stamp: 0 }  what you carry, and its grade      hand: 'star'  what you write now      marks: ['bold']  what is in the pencil case      hearts  candy  kit  seed
         foe: 'biology'  boss: true  hp bite os lead wit sees mind      otherwise nobody sits there: he notices everything, writes one O a turn where it hurts, and hardly ever falls over
     write(run, r, c)         an X there, whatever is in your hand, and the events      go(run)  hold(run)   the same for the two buttons. All three complain if it is not allowed
     pic(run)  wet(run)       the page and the paper as pictures again      of(ev, 't') all events of a kind      one(ev, 't') the first of them      kinds(ev) their names      hearts(ev) what they have cost
     thing({ ...hooks })      a knickknack that only exists in this test: its id, for have
     test(name, f)  eq(a, b, why)  ok(x, why)  done()   done says how many are fine: one line, and the exit code      open(name, f)   a mistake somebody knows about and nobody has repaired yet
   bun tests/lab.js words     runs a file that only exports a function: it gets { test, eq, ok }. tests/all.sh does that */
'use strict';
const BT = require('./load.js'), R = BT.Rules, U = BT.util, path = require('path'); let good = 0, bad = 0;
const text = (q) => (typeof q === 'string' ? q : JSON.stringify(q)), ok = (x, why) => { if (!x) throw new Error(why || 'no'); return x; }, eq = (a, b, why) => { if (text(a) !== text(b)) throw new Error(`${why ? why + ': ' : ''}${text(a)} and not ${text(b)}`); };
const test = (name, f) => { try { f(); good++; } catch (e) { bad++; console.log('  NO    ' + name + '\n          ' + (e.stack || String(e)).split('\n').slice(0, e.message.length > 3 ? 4 : 5).join('\n          ').slice(0, 900)); } };
/* a mistake that is known and not repaired yet: it stands here until somebody has done it. Then this complains, and it becomes a test like any other */
let waits = 0; const open = (name, f) => { try { f(); } catch (e) { waits++; console.log('  OPEN  ' + name + ': ' + e.message.split('\n')[0].slice(0, 200)); return; } bad++; console.log('  NO    ' + name + ': this has been repaired. Write test and not open'); };
const done = () => { console.log(`${good} fine, ${bad} not${waits ? `, ${waits} open` : ''}`); if (bad) process.exitCode = 1; return { good, bad }; };

R.SUBJECTS.nobody = { id: 'nobody', title: 'Nobody', student: 'Nobody', boss: 'Nobody', say: {}, twist: null, special: null };
const QUIET = { hp: 1e6, bite: 3, os: 1, lead: 0, wit: 1, sees: 1, mind: 1, boss: false, solo: false };
/* somebody who stands in front of this door, and nowhere else: a day with one room */
function door(o = {}) {
  const run = R.newRun({ seed: o.seed === undefined ? 1 : o.seed, kit: o.kit || 'nothing', honors: o.honors }), node = { id: 'lab', kind: o.kind || (o.boss ? 'boss' : 'class'), row: 0, lane: 1, foe: o.foe || 'nobody', to: [], pay: null };
  Object.assign(run, { desk: [], hearts: o.hearts || 30, heartsMax: Math.max(30, o.hearts || 0), candy: o.candy || 0, map: { period: 1, boss: node.foe, rows: [[node]] }, at: 'lab', door: true, way: [{ period: 1, id: 'lab', kind: node.kind, foe: node.foe, end: null }] });
  for (const id in o.have || {}) { if (!run.trinkets.includes(id)) run.trinkets.push(id); run.grades[id] = o.have[id]; } (o.marks || []).forEach((k, i) => { run.marks[i] = k; }); run.pockets = (o.pockets || []).slice(); run.tv++; return run;
}
/* spec: what is different from QUIET */
function sit(run, spec) { const old = R.pageSpec; R.pageSpec = () => Object.assign({}, QUIET, spec); try { return R.startFight(run); } finally { R.pageSpec = old; } }
const cut = (s) => s.trim().split(/\s+/);
function page(picture, o = {}) {
  const rows = cut(picture), run = door(o), spec = { rows: rows.length, cols: rows[0].length }; for (const k in QUIET) if (o[k] !== undefined) spec[k] = o[k]; sit(run, spec);
  const D = run.duel, s = rows.join(''), w = o.soak ? cut(o.soak).join('') : ''; D.cells.forEach((c, i) => { const ch = s[i], m = ch === '.' ? null : ch === 'O' ? 'O' : 'X'; Object.assign(c, { m, k: m === 'X' && ch !== 'X' ? o.as[ch] : null, id: m ? D.nextId++ : 0, at: m ? ++D.seq : 0, up: 0, hand: m === 'X', soak: +w[i] || 0, shut: c.why ? c.shut : 0 }); });
  /* and now the turn begins, with what lies there */
  D.turn--; D.omen = null; D.lit = []; const S = R.step(run); S.turn(); run.began = S.close(); if (o.hand) { D.hand = [].concat(o.hand); D.left = D.hand.length; } return run;
}
const write = (run, r, c, slot) => { ok(R.canPlace(run, r, c, slot), `nothing can be written on ${r},${c}: ${pic(run)}`); return R.place(run, r, c, slot); }, go = (run) => { ok(R.canGo(run), 'no GO! here'); return R.go(run); }, hold = (run) => { ok(R.canHold(run), 'no HOLD here'); return R.hold(run); };
const show = (run, f) => { const { rows, cols } = run.duel.size; return Array.from({ length: rows }, (_, r) => run.duel.cells.slice(r * cols, r * cols + cols).map(f).join('')).join(' '); }, pic = (run) => show(run, (c) => (c.m === 'X' ? (c.k ? c.k[0] : 'X') : c.m || (c.shut ? '#' : '.'))), wet = (run) => show(run, (c) => c.soak || '.');
const of = (ev, t) => ev.filter((e) => e.t === t), one = (ev, t) => ev.find((e) => e.t === t), kinds = (ev) => ev.map((e) => e.t), hearts = (ev) => of(ev, 'hurt').reduce((n, e) => n + e.hearts, 0), at = (L) => L.map((q) => q.r + ',' + q.c).sort().join(' '), os = (ev) => of(ev, 'mark').filter((e) => e.who === 'O');
let made = 0; const thing = (o) => R.knack(o.rarity || 'common')(Object.assign({ id: 'test' + ++made, name: 'Test ' + made, text: () => 'A test.', flavor: 'It is only a test.' }, o)).id;
module.exports = { BT, R, U, test, open, eq, ok, done, door, sit, page, write, go, hold, pic, wet, of, one, kinds, hearts, at, os, thing, QUIET };
if (require.main === module) for (const f of process.argv.slice(2)) { try { const x = require(path.join(__dirname, f.replace(/\.js$/, '') + '.js')); if (typeof x === 'function') { x({ test, eq, ok }); done(); } } catch (e) { bad++; console.log('  NO    ' + f + ' does not even load: ' + e.stack); done(); } }

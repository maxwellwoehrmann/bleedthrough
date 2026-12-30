/* Every knickknack, mark and person, played by a pencil taped to a cat.   bun tests/items.js [name ...] [--n 6]
     nothing breaks, nothing runs for ever        looking never changes anything        GO does exactly what R.worth has promised (unless it says that luck is in it: then at least that much)
     the numbers in the parts add up to INK, PRESS and damage        what a card says is short, and every grade says something else */
const BT = require('./load.js'), R = BT.Rules, U = BT.util, argv = process.argv.slice(2), N = +(argv.includes('--n') ? argv[argv.indexOf('--n') + 1] : 6), only = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--n');
let bad = 0, good = 0; const say = (what, why) => { bad++; console.log('  NO    ' + what + ': ' + why); };
R.SUBJECTS.nobody = { id: 'nobody', title: 'Nobody', student: 'Nobody', boss: 'NOBODY', twist: { name: '', text: '' }, say: {} };
function fight(o) {      // o: {have, grade, marks, foe, kind, seed, kit, period}
  const run = R.newRun({ seed: 77 + o.seed * 13, kit: o.kit || 'nothing' }), dice = U.rng(o.seed * 31 + 5); run.desk = []; run.hearts = run.heartsMax = 60; run.candy = 14; run.period = o.period || 1 + (o.seed % 4); R.unfold(run); run.slots = 9;
  (o.have || []).forEach((id) => { run.trinkets.push(id); run.grades[id] = o.grade || 0; run.tv++; }); (o.marks || []).forEach((k, i) => { run.marks[i] = k; });
  const node = { id: 'lab', kind: o.kind || 'class', row: o.seed % 4, lane: 1, foe: o.foe || 'nobody', to: [], pay: null }; run.map = { period: run.period, boss: node.foe, rows: [[node]] }; run.at = 'lab'; run.door = true; run.way = [{ foe: node.foe }];
  let n = 0; R.startFight(run);
  while (run.duel && !run.duel.over) {
    if (run.duel.foe.subject === 'timmy' && R.lesson(run).tap) R.teach(run);      // he waits until somebody has read it
    if (++n > 1500) throw new Error('it never ends'); if (run.duel.over) break; const D = run.duel, before = JSON.stringify(run), w = R.worth(run), r = R.risk(run); if (D.lit.length && w.total > 0 !== true && !D.lit.every(() => w.damage >= 0)) throw new Error('worth'); const free = R.moves(run); if (free.length) R.whatif(run, free[0].r, free[0].c); run.trinkets.forEach((id) => R.targets(run, id)); run.pockets.forEach((id) => R.pocketTargets(run, id));
    if (JSON.stringify(run) !== before) throw new Error('looking has changed something'); if (!(r.hearts >= 0)) throw new Error('risk ' + r.hearts);
    const toys = run.trinkets.filter((id) => R.targets(run, id).length); let ev;
    if (toys.length && dice() < 0.3) { const id = dice.pick(toys); ev = R.gadget(run, id, dice.pick(R.targets(run, id))); }
    else if (D.lit.length && (D.choosing ? dice() < 0.45 : dice() < 0.05)) {
      ev = R.go(run); const g = ev.find((e) => e.t === 'go'), h = ev.filter((e) => e.t === 'hit'); if (!g) throw new Error('GO did nothing');
      let ink = 0, press = 0; g.parts.forEach((p) => { if (p.ink) ink += p.ink; if (p.press) press += p.press; if (p.xpress) press *= p.xpress; }); if (Math.abs(ink - g.ink) > 0.51 || Math.abs(press - g.press) > 0.02) throw new Error(`the parts say ${ink} x ${press}, GO says ${g.ink} x ${g.press}`);
      if (w.sure ? Math.abs((h.find((e) => !e.src) || { damage: g.damage }).damage - w.damage) > 1 : g.damage < w.damage - 1) throw new Error(`promised ${w.damage}, did ${g.damage}`);
    } else if (D.choosing) ev = R.hold(run); else { const can = D.cells.filter((c) => R.canPlace(run, c.r, c.c)); if (!can.length) throw new Error('nowhere to write, and nobody says so'); const c = dice.pick(can); ev = R.place(run, c.r, c.c); }
    if (!ev.length) throw new Error('nothing happened'); if (JSON.stringify(JSON.parse(JSON.stringify(run))) !== JSON.stringify(run)) throw new Error('it cannot be saved');
  }
  return run;
}
const want = (id) => !only.length || only.includes(id);
function check(what, id, list) { for (const o of list) try { fight(o); } catch (e) { say(what + ' ' + id, `${e.message.split('\n')[0]} (seed ${o.seed}${o.grade ? ', grade ' + o.grade : ''})`); return; } good++; }
const short = (what, id, name, text, max) => { if (!text) return say(what + ' ' + id, 'says nothing'); if (text.length > max) say(what + ' ' + id, `${text.length} letters: "${text}"`); if (/[–—]|\bundefined\b|NaN|\{/.test(text + name)) say(what + ' ' + id, `"${text}"`); };
for (const id in R.TRINKETS) if (want(id)) { const t = R.TRINKETS[id]; [0, 1, 2, 3].forEach((g) => short('knickknack', id, t.name, R.text(null, id, { grade: g }), 96)); const all = [0, 1, 2, 3].map((g) => R.text(null, id, { grade: g })); if (Object.keys(t.values).length && new Set(all).size < 4) say('knickknack ' + id, 'two grades say the same: ' + all.join(' / ')); if (!t.flavor) say('knickknack ' + id, 'no flavor'); check('knickknack', id, Array.from({ length: N }, (_, s) => ({ have: [id], grade: s % 4, seed: s, marks: s % 2 ? Object.keys(R.MARKS).slice(1 + s, 5 + s) : [] }))); }
for (const id in R.MARKS) if (want(id) && id !== 'x') { short('mark', id, R.MARKS[id].name, R.MARKS[id].text, 84); check('mark', id, Array.from({ length: N }, (_, s) => ({ marks: [id, id, id], seed: s, have: s % 2 ? Object.keys(R.TRINKETS).slice(s, s + 3) : [] }))); }
for (const id in R.SUBJECTS) if (want(id) && id !== 'nobody') { const q = R.SUBJECTS[id]; for (const kind of q.solo ? ['detention'] : id === 'principal' ? ['boss'] : ['class', 'boss']) check('person', id, Array.from({ length: N }, (_, s) => ({ foe: id, kind, seed: s, period: id === 'principal' ? 5 : undefined, have: s % 2 ? Object.keys(R.TRINKETS).slice(s * 3, s * 3 + 3) : [], marks: s % 3 ? Object.keys(R.MARKS).slice(1 + s, 5 + s) : [] }))); }
for (const id in R.KITS) if (want(id)) check('kit', id, Array.from({ length: N }, (_, s) => ({ kit: id, seed: s })));
if (!only.length) check('all of it', 'at once', Array.from({ length: N * 4 }, (_, s) => { const T = Object.keys(R.TRINKETS), M = Object.keys(R.MARKS), P = Object.keys(R.SUBJECTS).filter((p) => p !== 'nobody'); return { seed: s, have: [0, 1, 2, 3, 4].map((k) => T[(s * 7 + k * 11) % T.length]).filter((x, i, a) => a.indexOf(x) === i), grade: s % 4, marks: [1, 2, 3, 4, 5, 6].map((k) => M[(s * 5 + k * 3) % M.length]), foe: P[(s * 3) % P.length], kind: R.SUBJECTS[P[(s * 3) % P.length]].solo ? 'detention' : s % 2 ? 'boss' : 'class' }; }));
console.log(`${good} fine, ${bad} not`); if (bad) process.exitCode = 1; module.exports = { good, bad };

/* BLEEDTHROUGH: pages set up by hand, square by square. For fight.js and stroke.js.
     page(o, 'XX.', '.O.', '...') -> run     calm(run, foe, special, twist)     board(run) -> ['XX.', ...]     wet(run, [r, c, layers], ...) */
'use strict';
const { R } = require('./kit.js'), B = R.Board, { seat } = require('./steps.js');

/* ============================================================ setting up a page by hand */
/* rows like 'XX.', '.O.'; # is a hole, a digit is an empty stained square.
   o: subject, boss, solo, period, kit, trinkets, grades, pockets, moves, hearts, candy, bite, hp, foe (pencilled O's), special, twist, before(run) */
function page(o, ...rows) {
  const run = R.newRun({ seed: o.seed || 5, honors: o.honors, kit: o.kit });
  run.desk = []; run.trinkets = (o.trinkets || []).slice(); run.grades = Object.assign({}, o.grades); run.box = null; run.pockets = (o.pockets || []).slice(); Object.assign(run.moves, o.moves); run.tv++;
  const subject = o.subject || 'math', boss = o.boss || subject === 'principal';
  run.period = subject === 'principal' ? 5 : o.period || 1; run.beaten = o.beaten || [];
  seat(run, subject, { kind: boss ? 'boss' : o.solo ? 'detention' : 'class' });
  run.hearts = o.hearts || 10; run.candy = o.candy === undefined ? 10 : o.candy;
  if (o.before) o.before(run);
  R.startPage(run);
  const D = run.duel;
  if (rows.length) {
    D.size = { rows: rows.length, cols: rows[0].length }; D.cells = B.makeCells(rows.length, rows[0].length);
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const cell = B.at(D, r, c);
      if (ch === 'X' || ch === 'O') B.setMark(cell, ch, { id: D.nextId++, seq: ++D.seq });
      else if (ch === '#') cell.hole = true;
      else if (ch !== '.') cell.stain = +ch;
    }));
  }
  D.foe.hp = D.foe.hpMax = o.hp || 1e6; D.foe.bite = D.foe.atk = o.bite || 1;      // one heart a line, unless a test wants to know
  D.foe.wit = 0; D.highlight = o.highlight || D.highlight;
  calm(run, o.foe, o.special, o.twist);
  return run;
}
/* replace what the foe has pencilled */
function calm(run, foe, special, twist) {
  const D = run.duel;
  if (D.over) return run;
  if (D.foe.subject === 'art') D.tw.frame = (twist && twist.cells && twist.cells[0]) || null;
  D.plan = { places: foe || [], special: special ? Object.assign({ id: D.foe.subject, in: 1 }, special) : null, twist: Object.assign({ id: D.foe.subject }, twist) };
  return run;
}
const O = (r, c, kind) => ({ r, c, kind: kind || null });
const board = (run) => {
  const D = run.duel, out = [];
  for (let r = 0; r < D.size.rows; r++) { let s = ''; for (let c = 0; c < D.size.cols; c++) { const x = B.at(D, r, c); s += x.hole ? '#' : x.m || (x.blocked ? '~' : '.'); } out.push(s); }
  return out;
};
const at = (run, r, c) => B.at(run.duel, r, c);
const count = (run, who) => B.marks(run.duel, who).length;
const get = (ev, type, f) => ev.find((e) => e.t === type && (!f || f(e)));
const all = (ev, type, f) => ev.filter((e) => e.t === type && (!f || f(e)));
const has = (ev, type, f) => !!get(ev, type, f);
/* darker squares: [row, col, stain] */
const wet = (run, ...list) => { list.forEach(([r, c, v]) => { at(run, r, c).stain = v; }); return run; };
/* everything up to the moment the next turn starts */
const thisTurn = (ev) => { const i = ev.findIndex((e) => e.t === 'turn'); return i < 0 ? ev : ev.slice(0, i); };

module.exports = { page, calm, O, board, at, count, get, all, has, wet, thisTurn };

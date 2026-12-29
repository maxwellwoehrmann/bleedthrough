/* What tools/faces.mjs and tests/faces.js both have to know: who is on the map, which files his picture is painted by, and what is in the two files with the pictures. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..'), text = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const SIZES = [{ cut: 184, file: 'src/gfx/faces.js', quality: 0.8, what: 'For phones, and it is there before anybody can press GO!' }, { cut: 380, file: 'src/gfx/faces-big.js', quality: 0.78, what: 'For computers and tablets: a phone never asks for it (index.html)' }];
/* the brushes everybody is painted with, and how the map asks them to sit: from "the faces of the kids" to the end of sit() */
const shared = () => { const m = text('src/cine/map.js'), a = m.indexOf('// ---- the faces of the kids'), b = m.indexOf('/* the map is folded up', a); if (a < 0 || b < 0) throw new Error('src/cine/map.js: where is sit()?'); return m.slice(a, b) + ['ink', 'looks', 'look-1', 'figure', 'light'].map((f) => text(`src/gfx/${f}.js`)).join(''); };
let base = null; const mark = (id) => { base = base || shared(); return crypto.createHash('sha256').update(base).update(text(`src/subjects/${id}.js`)).digest('hex').slice(0, 10); };
const read = (s) => { if (!fs.existsSync(path.join(root, s.file))) return null; const w = { BT: {} }; new Function('window', text(s.file))(w); return w.BT.Faces[s.cut]; };
/* everybody who can sit in a room upstairs: whoever teaches, by day, and the ones from detention */
const everybody = () => { const { Rules: R } = require('../tests/load.js'), on = new Set(); for (let seed = 1; seed <= 60; seed++) { const run = R.newRun({ seed }); for (let p = 1; p <= 6; p++) { run.period = p; R.unfold(run); run.map.rows.flat().forEach((q) => { if (q.foe && q.kind !== 'boss') on.add(q.foe); }); } } return [...on].sort(); };
module.exports = { SIZES, mark, read, everybody };

/* The faces on the map are painted in advance (tools/faces.mjs), so that they are there the moment it opens. Everybody has one, in both sizes, and it is the one he has today.   bun tests/faces.js */
'use strict';
const fs = require('fs'), path = require('path'), { BT, test, eq, ok, done } = require('./lab.js'), { SIZES, mark, read, everybody } = require('../tools/faces-of.js'), R = BT.Rules, root = path.join(__dirname, '..'), page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
SIZES.forEach((s) => {
  const F = read(s);
  test(`${s.file}: everybody who can sit upstairs is in it`, () => { ok(F, 'the file is missing: node tools/faces.mjs'); eq(Object.keys(F).sort(), everybody()); });
  test(`${s.file}: and nobody has changed since`, () => { const old = Object.keys(F).filter((id) => F[id].of !== mark(id)); eq(old, [], 'somebody was painted differently since, or the brushes were: node tools/faces.mjs'); });
  test(`${s.file}: four pictures of everybody, in the size the map cuts them out of`, () => Object.keys(F).forEach((id) => {
    const p = F[id], m = /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(p.src); ok(m, id + ' is no picture'); const b = Buffer.from(m[1], 'base64'); eq([b.toString('latin1', 0, 4), b.toString('latin1', 8, 12), b.readUInt32LE(4) + 8], ['RIFF', 'WEBP', b.length], id); const kind = b.toString('latin1', 12, 16); eq(kind, 'VP8X', id + ' has no air round him');
    eq([b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1], [s.cut * 4, Math.round(s.cut * 1.44)], id); ok(b.length > s.cut * 40, `${id}: ${b.length} bytes is an empty picture`); ok(p.mouth === null || (p.mouth.length === 2 && p.mouth.every((v) => v > 0 && v < 1.3)), id + ' speaks from somewhere else: ' + p.mouth);
  }));
  test(`${s.file}: the page sends for it once, after the map that hangs it up`, () => { eq(page.split(`src="${s.file}"`).length, 2); ok(page.indexOf(`src="${s.file}"`) > page.indexOf('src="src/cine/map.js"')); });
});
test('a hundred days: nobody upstairs has to sit any more', () => { const F = read(SIZES[0]); for (let seed = 1000; seed < 1100; seed++) { const run = R.newRun({ seed }); for (let p = 1; p <= R.TUNING.periods + 1; p++) { run.period = p; R.unfold(run); run.map.rows.flat().forEach((q) => { if (q.foe && q.kind !== 'boss') ok(F[q.foe], `seed ${seed}, period ${p}: ${q.foe}`); }); } } });
done();

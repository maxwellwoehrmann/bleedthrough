/* Puts a day down in every phase and writes them to tests/saves/<name>.json:   bun tests/saves/make.js v5 [folder of the game that is out]
   Those files are days of people who have been playing. As long as an edition is not out they may be made again; once it is out, a new version of the game has to go on with them (tests/run.js tries it),
   so make a new file with a new name instead. R.mend is where an old day learns what is new, and a day of another edition is put away. */
'use strict';
const fs = require('fs'), path = require('path'), name = process.argv[2], root = path.resolve(process.argv[3] || path.join(__dirname, '../..')); if (!/^[\w-]+$/.test(name || '')) { console.log('bun tests/saves/make.js <name> [folder]'); process.exit(1); }
const R = require(path.join(root, 'tests/load.js')).Rules, at = {}, keep = (what, run) => { if (!at[what]) at[what] = JSON.parse(JSON.stringify(run)); }, KITS = Object.keys(R.KITS);
for (let seed = 1; seed < 40; seed++) {
  const run = R.newRun({ seed, kit: KITS[seed % KITS.length], daily: seed % 9 ? null : '2026-12-26', honors: seed % 5 }); keep('start', run); let n = 0, a;
  while ((a = R.bots.chaotic(run)) && n++ < 4000 && run.period < 8) {
    R.bots.apply(run, a); const D = run.duel, ph = R.phase(run); keep(ph, run); if (run.tape && run.trinkets.length > 1) { R.tapeUp(run, run.trinkets[0], run.trinkets[1]); if (run.taped.length) keep('taped', run); }
    if (ph === 'duel') { if (D.choosing) keep('choose', run); if (D.held > 1) keep('held', run); if (D.omen) keep('omen', run); if (D.foe.phase > 1) keep('second round', run); if (D.foe.solo) keep('detention', run); if (D.lit.length && !D.choosing) keep('lit', run); if (D.turn > 9) D.foe.hp = Math.min(D.foe.hp, 60); }
    if (run.event && run.event.done !== null) keep('chosen', run); if (run.box) keep('shoebox', run); if (run.gum) keep('gum', run); if (run.daily) keep('homework', run); if (run.pockets.length > 1) keep('pockets', run); if (run.hearts && run.hearts < 12 && seed % 4) run.hearts = run.heartsMax;
    if (ph === 'victory' && R.enterSummer(run)) keep('summer', run);
  } if (run.over) keep('over', run);
}
const out = path.join(__dirname, name + '.json'); fs.writeFileSync(out, '{\n' + Object.keys(at).map((k) => JSON.stringify(k) + ':' + JSON.stringify(at[k])).join(',\n') + '\n}\n'); console.log(`${Object.keys(at).length} days, ${Math.round(fs.statSync(out).size / 1024)} KB: ${Object.keys(at).join(', ')}`);

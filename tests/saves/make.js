/* Puts a day down in every phase and writes them to tests/saves/<name>.json:   bun tests/saves/make.js v3
   Those files are days of people who have been playing. As long as an edition is not out they may be made again; once it is out, a new version of the game has to go on with them,
   so make a new file with a new name instead. R.mend is where an old day learns what is new. */
'use strict';
const fs = require('fs'), path = require('path'), { everywhere } = require('../steps.js');
const name = process.argv[2]; if (!/^[\w-]+$/.test(name || '')) { console.log('bun tests/saves/make.js <name>'); process.exit(1); }
const at = everywhere(), out = path.join(__dirname, name + '.json'); fs.writeFileSync(out, '{\n' + Object.keys(at).map((k) => JSON.stringify(k) + ':' + JSON.stringify(at[k])).join(',\n') + '\n}\n'); console.log(Object.keys(at).length + ' days, ' + Math.round(fs.statSync(out).size / 1024) + ' KB: ' + out);

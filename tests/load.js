/* Loads the rules layer in node or bun and returns BT. This is the order index.html has to keep (a test compares them). A file that is not there is left out,
   a file of src/rules that is not in the list comes right after run.js. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), name = (f) => 'src/rules/' + f + '.js';
const order = 'words tuning page marks trinkets knacks-hold knacks-cross knacks-soak knacks-lit knacks-them trophies forbidden synergy voices subjects subjects-b basement detention styles kits map events run fight pilot bots'.split(' ');
const disk = fs.readdirSync(path.join(root, 'src/rules')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();
const files = order.filter((f) => disk.includes(f)), more = disk.filter((f) => !order.includes(f));
files.splice(files.indexOf('run') + 1, 0, ...more);
const all = ['src/core/util.js'].concat(files.map(name));
all.forEach((f) => require(path.join(root, f)));
globalThis.BT.loaded = all;
module.exports = globalThis.BT;

/* The same game with another first page, to try things out: tools/testdrive/pick.js. A copy of its own, with a save of its own.
     bun tools/testdrive.js OUT          OUT has to be empty or missing. Prints the list as JSON: [{ as, path }], ready for publish_files */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), out = path.resolve(process.argv[2] || ''); if (!process.argv[2]) { console.error('usage: bun tools/testdrive.js OUT'); process.exit(2); }
const list = JSON.parse(execFileSync('bun', [path.join(__dirname, 'artifact.js'), out], { stdio: ['ignore', 'pipe', 'inherit'] }).toString()), edit = (f, fn) => { const p = path.join(out, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error('nothing to change in ' + f); fs.writeFileSync(p, b); };
/* another drawer: what is kept here never meets what the real game keeps, and nothing goes to an account */
for (const { as } of list) if (/\.(js|html)$/.test(as)) { const p = path.join(out, as), a = fs.readFileSync(p, 'utf8'); if (a.includes("'bleedthrough.")) fs.writeFileSync(p, a.split("'bleedthrough.").join("'basementtest.")); }
edit('index.html', (s) => s.replace('<title>Tic Tac GO</title>', '<title>Tic Tac GO, basement test</title>').replace(/<meta name="claude:search"[^>]*>\n/, '').replace("fresh: !P.read('run') && !P.read('meta') && location.hash.length < 2", 'fresh: false').replace('<script type="text/late" src="src/rules/bots.js"></script>', '<script type="text/late" src="src/testdrive.js"></script>\n<script type="text/late" src="src/rules/bots.js"></script>'));
/* fresh: whoever taps at once would be sent to Kindergarten before pick.js is in */
fs.copyFileSync(path.join(__dirname, 'testdrive/pick.js'), path.join(out, 'src/testdrive.js')); list.push({ as: 'src/testdrive.js', path: path.join(out, 'src/testdrive.js') }); console.log(JSON.stringify(list));

/* The game as an artifact: exactly the files it needs, laid out as they are here, ready for publish_files.
     bun tools/artifact.js OUT          copies them to OUT, which has to be empty or missing, and prints the list as JSON: [{ as, path }]
   index.html and whatever it names, what the styles name, and the licences of the letters. Nothing from tools, tests or docs, and none of the letters that only tools/soft still needs */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), out = path.resolve(process.argv[2] || ''), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
if (!process.argv[2] || (fs.existsSync(out) && fs.readdirSync(out).length)) { console.error('usage: bun tools/artifact.js OUT      OUT has to be empty'); process.exit(2); }
const page = read('index.html'), list = new Set(['index.html']); for (const m of page.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":#]+)"/g)) list.add(m[1]);
for (const f of [...list].filter((q) => q.endsWith('.css'))) for (const m of read(f).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) if (!/^(data|#|https?):?/.test(m[1])) list.add(path.posix.join(path.posix.dirname(f), m[1]));
for (const f of ['schoolbell-LICENSE.txt', 'mansalva-LICENSE.txt', 'potta-one-LICENSE.txt', 'keys-LICENSES.txt']) list.add('assets/fonts/' + f);
const far = [...list].flatMap((f) => (/\.(js|css|html)$/.test(f) ? [...read(f).matchAll(/https?:\/\/[^\s'"`)<]+/g)].map((m) => m[0]) : [])).filter((u) => u !== 'http://www.w3.org/2000/svg'); if (far.length) console.error('an address in there: ' + [...new Set(far)].join(' '));
console.log(JSON.stringify([...list].map((f) => { const to = path.join(out, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(root, f), to); return { as: f, path: to }; }))); console.error(`${list.size} files, ${([...list].reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0) / 1e6).toFixed(2)} MB`);

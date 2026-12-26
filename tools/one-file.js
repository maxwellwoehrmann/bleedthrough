/* The whole game in one file that can be sent, saved and opened anywhere, without a network.   bun tools/one-file.js OUT.html
   Letters and sheets go into the head. Every script lies in the page as text, in its old order, and the loader of index.html wakes them one by one as if they had just come in. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), out = process.argv[2], read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'); if (!out) { console.log('bun tools/one-file.js OUT.html'); process.exit(1); }
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`${s.split(a).length - 1} times in index.html: ${a}`); return s.replace(a, () => b); };
const css = (f) => read(f).replace(/url\(['"]?([^'")]+)['"]?\)/g, (all, u) => (u.startsWith('data:') ? all : `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, path.dirname(f), u)).toString('base64')})`));
let page = read('index.html'), n = 0;
page = page.replace(/<link rel="preload" as="style"[^>]*>/g, '').replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, f) => `<style>${css(f)}</style>`);
page = page.replace(/<script type="text\/late" src="([^"]+)"><\/script>/g, (_, f) => { n++; return `<script type="text/late" src="${f}">${read(f).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>`; });
page = once(page, 'document.head.append(l); } }; send();', 'document.head.append(l); } };');      // nothing has to be sent for
page = once(page, 's.src = list[i]; s.async = false;', `s.textContent = document.querySelector('script[type="text/late"][src="' + list[i] + '"]').textContent;`);
page = once(page, 'document.head.append(s); if (!writes) more();', 'document.head.append(s); s.onload(); if (!writes) more();');
if (/(?:src|href)="(?:css|assets)\//.test(page)) throw new Error('something still lies outside'); fs.writeFileSync(out, page); console.log(`${n} scripts, ${(page.length / 1e6).toFixed(1)} MB: ${out}`);

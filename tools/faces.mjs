/* The faces on the map, painted once here instead of on every phone every period: src/gfx/faces.js (for phones) and src/gfx/faces-big.js (for computers and tablets).

     node tools/faces.mjs             paints everybody whose drawing has changed since last time, and writes both files
     node tools/faces.mjs --all       paints everybody
     node tools/faces.mjs --look OUT.png     and puts all of them on one picture to look at

   It opens the game in a browser and lets the map itself paint them (Cine.map.kit.sit), so a picture is exactly what the game would paint. With every one goes a number made from the files it was painted by (tools/faces-of.js);
   tests/faces.js says so when one of them has changed. Whoever has no picture, or one that a browser cannot read, is painted by the map as before. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { SIZES, mark, read, everybody } = require('./faces-of.js'); let pw; try { pw = require('playwright'); } catch (e) { pw = createRequire('/')('playwright'); }
const arg = process.argv.slice(2), all = arg.includes('--all'), look = arg.includes('--look') ? arg[arg.indexOf('--look') + 1] : null, KIND = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { a.writeHead(e ? 404 : 200, { 'content-type': KIND[path.extname(f)] || 'application/octet-stream' }); a.end(e ? '' : b); }); }); await new Promise((k) => srv.listen(0, k));
const ids = everybody(), due = new Map(SIZES.map((s) => { const old = read(s); return [s, ids.filter((id) => all || !old || !old[id] || old[id].of !== mark(id))]; })), browser = await pw.chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 414, height: 794 }, deviceScaleFactor: 1 })).newPage(), bad = []; page.on('pageerror', (e) => bad.push(e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.BT && BT.late && BT.late.here && BT.Cine.title.up, null, { timeout: 60000 }); await page.evaluate(() => Promise.all(['Thick', 'Pencil', 'Hand'].map((f) => document.fonts.load('20px ' + f))));
  for (const s of SIZES) {
    const was = read(s) || {}, out = {};
    for (const id of ids) {
      if (!due.get(s).includes(id)) { out[id] = was[id]; continue; }
      const q = await page.evaluate(async ([id, cut, q]) => { const { sit, album } = BT.Cine.map.kit; album.delete(id); const jobs = sit(id, cut); while (jobs.length) { const more = jobs.shift()(); if (Array.isArray(more)) jobs.unshift(...more.filter((f) => typeof f === 'function')); } const p = album.get(id); album.delete(id); if (!p || !p.cv) return null; return { cut: p.cut, mouth: p.mouth && p.mouth.map((v) => +v.toFixed(4)), src: p.cv.toDataURL('image/webp', q) }; }, [id, s.cut, s.quality]);
      if (!q || !q.src.startsWith('data:image/webp')) throw new Error(id + ' does not sit still'); out[id] = { of: mark(id), mouth: q.mouth, src: q.src }; console.log(s.file, id, (q.src.length / 1024).toFixed(0) + ' KB');
    }
    if (bad.length) throw new Error(bad.join('\n'));
    fs.writeFileSync(path.join(ROOT, s.file), `/* Made by tools/faces.mjs, not by hand: the faces on the map, four of everybody (day, dusk, smug, crossed), ${s.cut} points wide. ${s.what} */\n(window.BT.Faces = window.BT.Faces || {})[${s.cut}] = {\n${ids.map((id) => `  ${id}: ${JSON.stringify(out[id])}`).join(',\n')}\n};\nif (window.BT.Cine) window.BT.Cine.map.hang(${s.cut});\n`); console.log(s.file, (fs.statSync(path.join(ROOT, s.file)).size / 1024).toFixed(0) + ' KB');
  }
  if (look) { const s = SIZES[SIZES.length - 1], F = read(s); await page.setViewportSize({ width: 1560, height: Math.ceil(ids.length / 3) * 200 + 20 }); await page.setContent(`<body style="margin:0;background:#0d6a72;display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${ids.map((id) => `<img src="${F[id].src}" style="width:510px">`).join('')}</body>`); await page.waitForTimeout(400); await page.screenshot({ path: look }); }
} finally { await browser.close(); srv.close(); }

/* node shoot.js url out.png [w h dpr] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = __dirname, T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
(async () => {
  const jobs = JSON.parse(process.argv[2]); const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const port = srv.address().port, b = await chromium.launch(); for (const j of jobs) { const p = await b.newPage({ viewport: { width: j.w || 1000, height: j.h || 640 }, deviceScaleFactor: j.d || 2 }); p.on('console', (m) => console.log('·', m.text())); p.on('pageerror', (e) => console.log('ERROR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '))); await p.goto(`http://localhost:${port}/${j.url}`); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 20000 }).catch(() => console.log('no ok:', j.url)); if (j.wait) await p.waitForTimeout(j.wait); await p.screenshot({ path: path.join(root, j.out), fullPage: !!j.full }); await p.close(); }
  await b.close(); srv.close();
})();

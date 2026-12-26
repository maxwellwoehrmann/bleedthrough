/* node shoot.js page.html out.png [w h dpr] : one picture of a page that sets window.READY */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const jobs = process.argv.slice(2), b = await chromium.launch();
  for (const j of jobs) {
    const [url, out, w = 390, h = 844, d = 2] = j.split('|'), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +d });
    p.on('pageerror', (e) => console.log('ERR', e.message, (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' || /^LOG/.test(m.text())) console.log(m.type(), m.text()); });
    await p.goto('file://' + path.resolve(__dirname, url.split('?')[0]) + (url.includes('?') ? '?' + url.split('?')[1] : ''));
    await p.waitForFunction('window.READY', null, { timeout: 60000 }).catch((e) => console.log('not ready', url));
    await p.screenshot({ path: path.resolve(__dirname, out) }); await p.close(); console.log(out);
  }
  await b.close();
})();

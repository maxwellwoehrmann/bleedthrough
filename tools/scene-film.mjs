/* BLEEDTHROUGH: a film strip of anybody, to judge how they MOVE. Frames are drawn in order at 30 a second, the way the game does it, so
   blends, delays and springs are real; every third one is kept.

     node tools/scene-film.mjs <id> "idle:1.0,rattled:1.2,idle:0.6" [--form class|boss|attack|morph] [--enraged 1] [--view 390x844]
          [--every 3] [--cols 10] [--width 170] [--hurt 1.0] [--load 0..1] [--flood 0..1] [--talk 1] [--calm] [--whole] [--out file.jpg]

   The first word of each part is a mood, the number how many seconds it lasts. --hurt 1.0 lands a blow one second in. --whole shows the whole phone,
   otherwise only the picture above the page and its first row. --root <folder> films another copy of the game (before and after). */
import { createRequire } from 'node:module';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, flag = (k) => a.includes('--' + k);
const id = a[0], parts = (a[1] && !a[1].startsWith('--') ? a[1] : 'idle:3').split(',').map((q) => q.split(':')).map(([m, s]) => [m, +s || 1]), root = opt('root', join(dirname(fileURLToPath(import.meta.url)), '..'));
const [W, H] = opt('view', '390x844').split('x').map(Number), form = opt('form', 'class'), every = +opt('every', 3), cols = +opt('cols', 10), width = +opt('width', 170), blow = opt('hurt', null), out = opt('out', `/tmp/film-${id}.jpg`);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.error('page error: ' + e.message));
await p.goto(`${pathToFileURL(join(root, 'tools/scene-preview.html')).href}?id=${id}&form=${form}&t=1${flag('calm') ? '&calm=1' : ''}`); await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 30000 });
const desk = await p.evaluate(() => BT.Stage.view.desk), clip = flag('whole') ? { x: 0, y: 0, width: W, height: H } : { x: 0, y: 0, width: W, height: Math.min(H, Math.round(desk + 70)) }, pics = []; let t = 2, n = 0;
for (const [mood, s] of parts) for (let mt = 0; mt < s - 1e-6; mt += 1 / 30, t += 1 / 30, n++) {
  const at = t - 2, hurt = blow === null ? 0 : Math.max(0, at < +blow ? 0 : 1 - (at - blow) * 2.4), o = { form, mood, t: form === 'attack' || form === 'morph' ? at : t, mt, hurt, enraged: +opt('enraged', 0), load: +opt('load', 0), flood: +opt('flood', 0), talk: +opt('talk', 0) * Math.abs(Math.sin(t * 11)), look: '1,2', lift: 0, bare: 0 };
  await p.evaluate((q) => preview.show(q), o); if (n % every === 0) pics.push([(await p.screenshot({ clip, type: 'jpeg', quality: 72 })).toString('base64'), `${mood} ${mt.toFixed(2)}`]);
}
const s = await b.newPage({ viewport: { width: (width + 3) * cols + 3, height: 300 } });
await s.setContent(`<style>body{margin:3px;background:#8b867c;font:10px sans-serif;display:grid;grid-template-columns:repeat(${cols},${width}px);gap:3px}img{width:${width}px;display:block}</style>` + pics.map(([q, c]) => `<div><img src="data:image/jpeg;base64,${q}">${c}</div>`).join(''));
await s.waitForTimeout(150); await s.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 78 }); await b.close(); console.log(`${pics.length} frames -> ${out}`);

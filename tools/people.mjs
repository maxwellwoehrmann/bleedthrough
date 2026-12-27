/* TIC TAC GO: one person in every mood, big enough to count fingers.

     node tools/people.mjs OUT.jpg <id> [--form class|boss] [--enraged 0|1] [--moods idle,smug] [--at 0.4,1.5]   every mood, at each of these moments (seconds into it)
          [--hands]     writes on every hand from the kit (figure.js) which one it is, and which side we see. Red: a hand that cannot be. See docs/SCENES.md, "Hands"
          [--crop 0,60,200,200] [--zoom 2] [--cols 4] [--width 380] [--view 390x844] [--root folder]              --crop: only this part of the phone, in points. --zoom: how sharp it is drawn
   The moods: idle smug think rattled dread hurt windup attack roar dying crossed. */
import { createRequire } from 'node:module'; import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright'), a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const [out, id] = a, root = opt('root', join(dirname(fileURLToPath(import.meta.url)), '..')), [W, H] = opt('view', '390x844').split('x').map(Number), form = opt('form', 'class'), zoom = +opt('zoom', 2), cols = +opt('cols', 4), width = +opt('width', 380);
const MOODS = opt('moods', 'idle,smug,think,rattled,dread,hurt,windup,attack,roar,dying,crossed').split(','), WHEN = { hurt: '0.25', attack: '0.44', dying: '1.6', crossed: '0.5' }, at = opt('at');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: zoom }); p.on('pageerror', (e) => console.error('page error: ' + e.message));
await p.goto(`${pathToFileURL(join(root, 'tools/scene-preview.html')).href}?id=${id}&form=${form}&t=1`); await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 30000 });
if (a.includes('--hands')) await p.evaluate(() => {
  const F = BT.Figure, h0 = F.hand, LEFT = { shaft: 1, back: 1, sheet: 1, show: 1, pinch: 1, cup: 1, wrap: 0, write: 0 };
  const tag = (g, x, y, left, side, bad) => { const m = g.getTransform(), p = m.transformPoint(new DOMPoint(x, y)), t = ((m.a * m.d - m.b * m.c < 0) === !left ? 'L ' : 'R ') + side; g.save(); g.setTransform(1, 0, 0, 1, p.x, p.y); g.font = 'bold 18px sans-serif'; const n = g.measureText(t).width; g.fillStyle = bad ? '#f00' : '#0f4'; g.fillRect(-n / 2 - 4, -14, n + 8, 28); g.fillStyle = '#000'; g.fillText(t, -n / 2, 7); g.restore(); };
  F.hand = Object.assign((g, q, skin, o = {}) => { h0(g, q, skin, o); tag(g, 0, -34, !o.back, o.back ? 'back' : 'palm', o.back && (Math.max(...q.curl) > 0.6 || (!o.under && q.thumb > 0.1))); }, h0);
  for (const k of Object.keys(LEFT)) { const f = F.hold[k]; F.hold[k] = (g, skin, o, thing) => { f(g, skin, o, thing); if (!o || o.part !== 'behind') tag(g, 12, 6, LEFT[k], k); }; }
});
const desk = await p.evaluate(() => BT.Stage.view.desk), c = opt('crop') ? opt('crop').split(',').map(Number) : [0, 0, W, Math.min(H, Math.round(desk + 60))], pics = [];
for (const mood of MOODS) for (const m of (at || WHEN[mood] || '1.5').split(',').map(Number)) {
  /* the way there: a few frames of standing about, and then the mood from its beginning */
  for (let i = 0; i < 6; i++) await p.evaluate((q) => preview.show(q), { form, mood: 'idle', t: 2 + i / 30, mt: 3 + i / 30, hurt: 0, enraged: +opt('enraged', 0), look: '1,2', lift: 0, bare: 0 });
  for (let mt = 0; ; mt += 1 / 30) { const e = Math.min(mt, m); await p.evaluate((q) => preview.show(q), { form, mood, t: 2.2 + e, mt: e, hurt: mood === 'hurt' ? Math.max(0, 1 - e * 2.4) : 0, enraged: +opt('enraged', 0), look: '1,2', lift: 0, bare: 0 }); if (e >= m) break; }
  pics.push([(await p.screenshot({ clip: { x: c[0], y: c[1], width: c[2], height: c[3] }, type: 'jpeg', quality: 88 })).toString('base64'), `${mood} ${m}`]);
}
const n = Math.min(cols, pics.length), s = await b.newPage({ viewport: { width: (width + 4) * n + 4, height: 200 } });
await s.setContent(`<style>body{margin:4px;background:#8b867c;font:13px sans-serif;display:grid;grid-template-columns:repeat(${n},${width}px);gap:4px}img{width:${width}px;display:block}</style>` + pics.map(([q, t]) => `<div><img src="data:image/jpeg;base64,${q}">${t}</div>`).join(''));
await s.waitForTimeout(200); await s.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 86 }); await b.close(); console.log(`${pics.length} -> ${out}`);

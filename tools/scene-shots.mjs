/* BLEEDTHROUGH: photographs one subject in every state and measures it.

     node tools/scene-shots.mjs <id> [--out dir] [--quick]

   Writes to dir (default: <system temp>/bleedthrough-shots):
     <id>-moods.png    every form and mood at three phone sizes, with the numbers underneath
     <id>-phones.png   whole frames, as the player sees them
     <id>-action.png   telegraph, attack and metamorphosis as film strips
   Prints, and exits with 1 if a hard rule is broken:
     script time per frame       budget 4 ms for world plus boss, 8 ms for the metamorphosis (median)
     build time                  budget 250 ms
     bare canvas                 pixels no artwork covered, at five window sizes. must be 0
     solid ink                   share of the picture that is flat ink. at least a third
     pops                        how much of the picture jumps on the first frame of a mood, compared with an ordinary frame
   --quick: 390x844 only, no timing. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire('/')('playwright');
const args = process.argv.slice(2), id = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out');
if (!id) { console.error('usage: node tools/scene-shots.mjs <id> [--out dir] [--quick]'); process.exit(2); }
const out = resolve(args.includes('--out') ? args[args.indexOf('--out') + 1] : join(tmpdir(), 'bleedthrough-shots')), quick = args.includes('--quick');
mkdirSync(out, { recursive: true });

const here = dirname(fileURLToPath(import.meta.url)), url = pathToFileURL(join(here, 'scene-preview.html')).href;
const PHONES = quick ? [[390, 844]] : [[390, 844], [390, 664], [360, 640]];
const MOODS = 'idle smug think rattled dread hurt windup attack roar dying crossed'.split(' '), WHEN = { hurt: 0.25, attack: 0.44, dying: 1.6, crossed: 0.5 };        // seconds into the mood worth looking at
let ROWS = [['class', 0], ['boss', 0], ['boss', 1]], solo = false; const label = ([f, e]) => (e ? (solo ? 'worse' : 'phase two') : f);

const browser = await chromium.launch(), errors = [];
async function open(w, h, scale = 2) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`${url}?id=${id}&t=2.3`);
  await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 30000 }).catch(() => { throw new Error(`${id} did not start: ${errors.join('; ') || 'timeout'}`); });
  return p;
}
const frame = async (p, state, crop) => { await p.evaluate((s) => preview.show(s), { mood: 'idle', mt: null, enraged: 0, hurt: 0, talk: 0, lift: 0, bare: 0, look: '1,2', ...state }); return (await p.screenshot({ clip: crop })).toString('base64'); };
async function sheet(name, width, html) {
  const p = await browser.newPage({ viewport: { width, height: 400 } });
  await p.setContent(`<style>body{margin:14px;background:#8b867c;color:#14100f;font:13px/1.3 sans-serif}h2{margin:14px 0 4px;font-size:16px}.r{display:flex;gap:5px;margin-bottom:5px;align-items:flex-end}figure{margin:0}figcaption{font-size:11px}img{display:block}pre{font:12px/1.4 monospace;background:#14100f;color:#f3ecdc;padding:10px}</style>${html}`);
  await p.waitForTimeout(150); const file = join(out, `${id}-${name}.png`); await p.screenshot({ path: file, fullPage: true }); await p.close(); return file;
}
const pic = (b64, w, h, cap) => `<figure><img width="${Math.round(w)}" height="${Math.round(h)}" src="data:image/png;base64,${b64}"><figcaption>${cap}</figcaption></figure>`;

// ---- every mood
const report = [], fail = [];
let moods = '', phones = '', action = '';
for (const [w, h] of PHONES) {
  const p = await open(w, h); if (await p.evaluate(() => !!preview.scene.solo)) { solo = true; ROWS = [['class', 0], ['class', 1]]; } const desk = await p.evaluate(() => BT.Stage.view.desk), crop = { x: 0, y: 48, width: w, height: Math.round(desk + 62) - 48 }, k = 178 / w;
  if (w === 390 && h === 844) { const ms = await p.evaluate(() => preview.built); report.push(`build                ${ms.toFixed(0)} ms`); }
  moods += `<h2>${w} x ${h}</h2>`;
  for (const [form, enraged] of ROWS) { let row = ''; for (const mood of MOODS) row += pic(await frame(p, { form, enraged, mood, t: 2.3, mt: WHEN[mood] || 1.5 }, crop), w * k, crop.height * k, `${label([form, enraged])} · ${mood}`); moods += `<div class="r">${row}</div>`; }
  for (const [form, enraged] of ROWS) phones += pic(await frame(p, { form, enraged, t: 5 }), w * 0.62, h * 0.62, `${w} x ${h} · ${label([form, enraged])}`);
  if (w === 390 && h === 844) {
    const dur = await p.evaluate(() => (preview.scene.attack ? preview.scene.attack.dur : 0)), strip = async (form, times, s) => { let row = ''; for (const t of times) row += pic(await frame(p, { form, t }), w * s, h * s, `${t.toFixed(2)} s`); return `<h2>${form}${form === 'attack' ? ` · ${dur} s` : ''}</h2><div class="r">${row}</div>`; };
    action += await strip('telegraph', [2, 2.3, 2.6], 0.4);
    if (dur) action += await strip('attack', [0.04, 0.14, 0.24, 0.31, 0.38, 0.46, 0.58, 0.72, 0.86, 0.98].map((x) => x * dur), 0.4);
    if (!solo) action += await strip('morph', [0.2, 0.55, 0.85, 1.08, 1.25, 1.4, 1.52, 1.62, 1.74, 1.86], 0.4) + await strip('morph', [2, 2.2, 2.4, 2.5, 2.62, 2.8, 2.95, 3.3, 3.85, 4.1], 0.4);
  }
  await p.close();
}

// ---- the rules
for (const [w, h] of quick ? [[390, 844]] : [[390, 844], [390, 664], [360, 640], [430, 932], [1280, 800]]) {
  const p = await open(w, h, 1), r = await p.evaluate(() => preview.audit()); await p.close();
  for (const [form, a] of Object.entries(r)) {
    report.push(`${`${w}x${h} ${form}`.padEnd(21)}${a.bare} bare px   ${Math.round(a.ink * 100)}% solid ink`);
    if (a.bare) fail.push(`${form} leaves ${a.bare} pixels bare at ${w}x${h}`);
    if (a.ink < 0.33) report.push(`                     (a little light: aim for a third)`);
  }
}
{
  const p = await open(390, 844, 1), r = await p.evaluate((m) => preview.pops(m), MOODS); await p.close();
  for (const c of solo ? ['class'] : ['class', 'boss']) report.push(`pops, ${c}`.padEnd(21) + Object.entries(r).filter(([k]) => k[0] === c[0]).map(([k, v]) => `${k.slice(2)} ${v.toFixed(1)}`).join('   '));
}
if (!quick) {
  const p = await open(390, 844), jobs = solo ? [['class', 'idle'], ['class', 'windup'], ['class', 'idle', 1], ['telegraph', 'idle']] : [['class', 'idle'], ['class', 'windup'], ['boss', 'idle'], ['boss', 'windup'], ['boss', 'idle', 1], ['telegraph', 'idle'], ['attack', 'attack'], ['morph', 'idle']];
  report.push('script per frame at 390x844, dpr 2 (median / 90th percentile; other work on this machine inflates it)');
  for (const [form, mood, enraged = 0] of jobs) {
    const move = form === 'attack' || form === 'morph', o = { form, mood, enraged, mt: null, t: move ? 0 : 1, step: form === 'morph' ? 1 / 30 : 1 / 60 }, n = form === 'morph' ? 116 : 60;
    let r = await p.evaluate(([a, b]) => preview.time(a, b), [o, n]); const again = await p.evaluate(([a, b]) => preview.time(a, b), [o, n]); if (again.median < r.median) r = again;
    const max = form === 'morph' ? 8 : 4; report.push(`  ${`${form} ${move ? '' : mood}${enraged ? ' phase two' : ''}`.padEnd(24)}${r.median.toFixed(1)} / ${r.p90.toFixed(1)} ms${r.median > max ? `   OVER ${max}` : ''}`);
    if (r.median > max) fail.push(`${form} ${mood} takes ${r.median.toFixed(1)} ms of script, budget ${max}`);
  }
  await p.close();
}
errors.forEach((e) => fail.push('page error: ' + e));

const text = report.concat(fail.length ? ['', ...fail.map((f) => 'FAIL ' + f)] : ['', 'all hard rules hold']).join('\n'), wide = 28 + MOODS.length * 183;
const files = [await sheet('moods', wide, `<h1>${id}</h1>${moods}<pre>${text}</pre>`), await sheet('phones', 28 + 9 * 247, `<div class="r">${phones}</div>`), await sheet('action', 28 + 10 * 161, action)];
await browser.close();
console.log(text + '\n\n' + files.join('\n'));
process.exit(fail.length ? 1 : 0);

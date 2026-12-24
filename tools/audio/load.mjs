/* What a song costs the audio thread: CPU time of rendering it through the game's graph, as a share of the time it lasts.
 *   node tools/audio/load.mjs [song ...] [--bars 24] [--from 8] [--intensity 1] [--slow 4]      all songs without names
 * A phone's audio thread should stay under about half a core; above that the engine starts taking voices away (S.tier).
 * CPU time, not wall time, so other programs do not count. In a browser part of the reverb runs on a second thread; here it is all in the sum.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { remember } from './cache.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/audio'), argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : +argv.splice(i, 2)[1]; };
const bars = opt('bars', 24), from = opt('from', 8), I = opt('intensity', 1), slow = opt('slow', 4), ids = argv.length ? argv : fs.readdirSync(DIR + '/songs').filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log('  ' + e)); await page.setContent('<title>load</title>'); for (const f of ['engine.js', 'instruments.js', 'music.js', 'sfx.js', ...ids.map((s) => 'songs/' + s + '.js')]) await page.addScriptTag({ path: path.join(DIR, f) }); await remember(page, DIR);
const cdp = await browser.newBrowserCDPSession(), cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter((p) => p.type === 'renderer').reduce((a, p) => a + p.cpuTime, 0), run = (o) => page.evaluate(async (o) => { const b = await BT.Audio.renderOffline(o); return [b.duration, b.stolen]; }, o);
for (const id of ids) try { const o = { song: id, bars, from, intensity: I }; await run(Object.assign({}, o, { bars: 1 })); await page.waitForTimeout(200); const a = await cpu(), [secs, cut] = await run(o), ms = (await cpu()) - a; const v = 100 * ms / secs; console.log(`${id.padEnd(18)} ${v.toFixed(1).padStart(5)}% of a core here, about ${(v * slow).toFixed(0).padStart(3)}% on a phone ${slow}x slower${cut ? '   ' + cut + ' notes given up' : ''}`); } catch (e) { console.log(id, '' + e); }
await browser.close();

/* Renders songs and effects to WAV through the real graph in headless Chromium (OfflineAudioContext).
 *
 *   node tools/audio/render.mjs song title --out /tmp/a                       /tmp/a/title.wav, one full pass
 *   node tools/audio/render.mjs song boss_myth --intensity 1 --bars 16 --from 8
 *   node tools/audio/render.mjs song class --intensity 0:.1,16:.5,32:1        bar:value,...
 *   node tools/audio/render.mjs song title --solo bass,drums   (or --mute tpt)
 *   node tools/audio/render.mjs song title --stems                            loudness of every track alone
 *   node tools/audio/render.mjs song title --stings 4:score,9:win             seconds:id
 *   node tools/audio/render.mjs song map --guests 6:myth,30:off               the boss of this map through the wall (A.hum)
 *   node tools/audio/render.mjs song class --calls 10:tap,12-24:lethal        effects on top of it. 12-24 means once a second
 *   node tools/audio/render.mjs song map --calls 4:walk/5,8:cross_out/secs=1.1/boss --holds 12:hum/2.5      with a step and other options; loops of A.hold, for so many seconds
 *   node tools/audio/render.mjs song class --lit 6:1/.2/0,9:3/.6/0,13:4/.8/1,21:0     what is lit from then on (A.lit): lines, how much of them a GO would take, turns held
 *   node tools/audio/render.mjs song boss_gym --stings 20:phase --phases      the next round begins where it would in the game
 *   node tools/audio/render.mjs sfx hit_l atk_myth ...   (or "all")           one WAV each, with everything the game adds to them. For the bare takes: bench.mjs
 *   node tools/audio/render.mjs sfx tally --steps 16 --gap .12                a run of steps in one WAV
 * Then look at the result: python3 tools/audio/analyze.py /tmp/a/title.wav --png /tmp/a
 * Instruments are computed once and kept (cache.mjs). --src DIR takes another copy of src/audio
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { remember } from './cache.mjs';
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = require('playwright');

const args = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; else pos.push(args[i]);
const [mode, ...ids] = pos, out = opt.out || '/tmp/bleedthrough-audio', SRC = path.resolve(opt.src || path.join(here, '../../src/audio'));
if (!mode || !ids.length) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

export async function openPage() {
  const browser = await chromium.launch(), page = await browser.newPage(); let errors = 0;
  page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) { errors++; console.log('  [' + m.type() + '] ' + m.text()); } }); page.on('pageerror', (e) => { errors++; console.log('  [pageerror] ' + e); });
  await page.setContent('<title>render</title>'); const songs = fs.readdirSync(path.join(SRC, 'songs')).filter((f) => f.endsWith('.js')).map((f) => 'songs/' + f);
  for (const f of ['engine.js', 'instruments.js', 'music.js', 'sfx.js', 'voice.js', ...songs]) if (fs.existsSync(path.join(SRC, f))) await page.addScriptTag({ path: path.join(SRC, f) });
  return { browser, page, seen: await remember(page, SRC), errors: () => errors };
}
const { browser, page, seen } = await openPage();
async function render(file, o) {
  const t0 = Date.now(), info = await page.evaluate(async (o) => {
    const b = await BT.Audio.renderOffline(o), n = b.length, L = b.getChannelData(0), R = b.getChannelData(1), d = new Int16Array(n * 2); let cl = 0;
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const x = (c ? R : L)[i] * 32767; if (Math.abs(x) > 32767) cl++; d[i * 2 + c] = Math.max(-32768, Math.min(32767, Math.round(x))); } window.__pcm = new Uint8Array(d.buffer); return { n, sr: b.sampleRate, cl, cut: b.stolen || 0, refused: b.refused || 0, mb: +(BT.Audio._.S.offBank.bytes / 1e6).toFixed(1), zones: BT.Audio._.S.offBank.zones.size, ms: Math.round(BT.Audio._.S.offBank.ms) };
  }, o);
  const size = info.n * 4, fd = fs.openSync(file, 'w'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + size, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(info.sr, 24); h.writeUInt32LE(info.sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(size, 40); fs.writeSync(fd, h);
  for (let p = 0; p < size; p += 6e6) { const s = await page.evaluate(([a, b]) => { const u = window.__pcm.subarray(a, b); let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(r); }, [p, Math.min(size, p + 6e6)]); fs.writeSync(fd, Buffer.from(s, 'base64')); } fs.closeSync(fd);
  console.log(`${file}  ${(info.n / info.sr).toFixed(1)}s  rendered in ${((Date.now() - t0) / 1000).toFixed(1)}s  bank ${info.zones} zones ${info.mb} MB ${info.ms} ms cpu${info.cl ? '  OVER ' + info.cl : ''}${info.cut ? `  over 48 voices: ${info.cut - info.refused} tails cut short, ${info.refused} notes not played` : ''}`);
}
/* mean loudness of the seconds in which a track actually plays, K-weighting left out: good enough to balance by */
const stem = (o) => page.evaluate(async (o) => { const b = await BT.Audio.renderOffline(o), L = b.getChannelData(0), R = b.getChannelData(1), w = 4410, e = []; let pk = 0; for (let i = 0; i + w < L.length; i += w) { let s = 0; for (let j = i; j < i + w; j++) { s += L[j] * L[j] + R[j] * R[j]; pk = Math.max(pk, Math.abs(L[j]), Math.abs(R[j])); } e.push(s / w / 2); } const on = e.filter((x) => x > 1e-6), db = (x) => +(10 * Math.log10(x + 1e-12)).toFixed(1); on.sort((a, b) => b - a); return { rms: db(on.reduce((a, x) => a + x, 0) / (on.length || 1)), loud: db(on[Math.floor(on.length * 0.1)] || 0), peak: +(20 * Math.log10(pk + 1e-9)).toFixed(1), busy: Math.round(100 * on.length / e.length) }; }, o);
const num = (v) => (v == null ? undefined : +v), list = (v) => (v ? String(v).split(',') : undefined), pairs = (v) => String(v).split(',').map((x) => x.split(':')).map(([a, b]) => [+a, isNaN(+b) ? b : +b]);
const more = (l) => { const o = {}; for (const x of l) if (/^[-\d.]+$/.test(x)) o.step = +x; else { const [k, v] = x.split('='); o[k] = v == null ? true : isNaN(+v) ? v : +v; } return o; };
const calls = (v) => String(v).split(',').flatMap((x) => { const [t, y] = x.split(':'), [id, ...l] = y.split('/'), [a, b] = t.split('-').map(Number); return b == null ? [[a, id, more(l)]] : Array.from({ length: Math.round(b - a) + 1 }, (_, i) => [a + i, id, more(l)]); }).sort((a, b) => a[0] - b[0]);
const holds = (v) => String(v).split(',').map((x) => { const [t, y] = x.split(':'), [id, len, ...l] = y.split('/'); return [+t, id, +(len || 2), more(l)]; });
if (mode === 'song') for (const id of ids) {
  const I = opt.intensity == null ? 0.5 : String(opt.intensity).includes(':') ? pairs(opt.intensity) : +opt.intensity;
  if (opt.stems) { for (const t of await page.evaluate((id) => Object.keys(BT.Songs[id].tracks), id)) { const r = await stem({ song: id, intensity: I, bars: num(opt.bars), from: num(opt.from), solo: [t] }); console.log(`  ${t.padEnd(10)} rms ${String(r.rms).padStart(6)}  loud ${String(r.loud).padStart(6)}  peak ${String(r.peak).padStart(6)}  plays ${r.busy}%`); } continue; }
  await render(path.join(out, (opt.name || id) + '.wav'), { song: id, flavour: opt.flavour, intensity: I, bars: num(opt.bars), from: num(opt.from), solo: list(opt.solo), mute: list(opt.mute), stings: opt.stings ? pairs(opt.stings) : undefined, guests: opt.guests ? pairs(opt.guests).map(([t, g]) => [t, g === 'off' ? null : g]) : undefined, sfx: opt.calls ? calls(opt.calls) : undefined, holds: opt.holds ? holds(opt.holds) : undefined, phases: !!opt.phases, seconds: num(opt.seconds), lit: opt.lit ? String(opt.lit).split(',').map((x) => { const [t, y] = x.split(':'); return [+t, ...y.split('/').map(Number)]; }) : undefined });
} else {
  const all = ids[0] === 'all' ? await page.evaluate(() => BT.Audio.sfxList()) : ids;
  for (const id of all) { const n = +(opt.steps || opt.times || 1), gap = +(opt.gap || 0.35); await render(path.join(out, id.replace(/\W+/g, '-') + '.wav'), { sfx: Array.from({ length: n }, (_, i) => [0.05 + i * gap, id.split('/')[0], Object.assign(more(id.split('/').slice(1)), opt.steps ? { step: i } : {})]), seconds: num(opt.seconds) || 0.05 + n * gap + 3 }); }
}
await page.waitForTimeout(100); console.log(seen()); await browser.close();

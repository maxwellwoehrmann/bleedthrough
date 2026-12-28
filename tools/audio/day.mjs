/* Plays a whole school day of music on a pretend phone and watches what it costs. Real time, real graph, no game around it.
 *
 *   node tools/audio/day.mjs                        four periods on the map, the long hallway, an ending (route.mjs)
 *     --secs 2.5       seconds to stay in each place    --songs title,class3,boss_myth   only these
 *     --bosses gym,myth,art,computers                   who waits at the top of the four maps
 *     --slow 4         how much slower than this computer the phone is (main thread and workers alike)
 *     --tap 1500       ms between the page being ready and the first tap (0: the worst case)
 *     --sandbox        inside an <iframe sandbox="allow-scripts">, where storage throws and the origin is opaque
 *     --noworkers      as if the browser refused to start workers
 *     --game           the real game (index.html) instead of an empty page: only boot, first tap and the title
 *     --src DIR        another copy of src/audio, to compare
 *
 * Counts every AudioBuffer the page creates and has not let go of, plus what the bank keeps packed.
 * Prints: first sound and first music after the tap, peak memory, main-thread blocks, notes that had no sample yet,
 * bar lines missed, and how far the audio clock fell behind the wall clock.
 */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { route, label, read } from './route.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2), flag = (k) => argv.includes('--' + k), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const SRC = path.resolve(opt('src', path.join(ROOT, 'src/audio'))), SLOW = +opt('slow', 4), SECS = +opt('secs', 2.5), TAP = +opt('tap', 1500);
const have = fs.readdirSync(path.join(ROOT, 'src/audio/songs')).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3));
const PLAY = opt('songs') ? read(opt('songs')) : route(opt('bosses') ? opt('bosses').split(',') : undefined);
const parts = ['engine.js', 'instruments.js', 'music.js', 'sfx.js', 'voice.js', ...have.map((s) => 'songs/' + s + '.js')];
const PAGE = `<!doctype html><title>day</title><body style="margin:0;height:100vh">${parts.map((f) => `<script defer src="/src/audio/${f}"></script>`).join('')}<script defer>addEventListener('DOMContentLoaded',()=>{setTimeout(()=>BT.Audio.init(),900);const go=()=>window.__tap&&__tap();for(const k of ['pointerup','touchend'])addEventListener(k,go,{capture:true});})</script>`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/day') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end(PAGE); }
  if (u === '/frame') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end(`<!doctype html><body style="margin:0"><iframe sandbox="allow-scripts" src="/day" style="border:0;width:100vw;height:100vh"></iframe>`); }
  const s = u.replace(/^\/src\/audio\//, ''), f = s !== u && fs.existsSync(path.join(SRC, s)) ? path.join(SRC, s) : path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { a.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'text/plain', 'access-control-allow-origin': '*' }); a.end(e ? '' : b); });
}); await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const URL0 = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ['--js-flags=--expose-gc'] }), page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), bad = [];
page.on('pageerror', (e) => bad.push('' + (e.stack || e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/AudioContext|willRead|GPU stall|Failed to load/.test(m.text())) bad.push(m.text()); });
await page.addInitScript(([slow, noworkers]) => {
  const P = (window.__probe = { bytes: 0, made: 0 }), fin = new FinalizationRegistry((n) => { P.bytes -= n; }), track = (b) => { const n = b.length * b.numberOfChannels * 4; P.bytes += n; P.made += n; fin.register(b, n); return b; };
  const AB = window.AudioBuffer; window.AudioBuffer = new Proxy(AB, { construct: (T, a) => track(new T(...a)) }); const cb = BaseAudioContext.prototype.createBuffer; BaseAudioContext.prototype.createBuffer = function (...a) { return track(cb.apply(this, a)); };
  const B = window.Blob; if (slow > 1) window.Blob = class extends B { constructor(a, o) { super(a.map((x) => (typeof x === 'string' && x.includes('onmessage') ? `const __now=performance.now.bind(performance);let __t0=0;addEventListener('message',()=>{__t0=__now();},true);const __post=postMessage;postMessage=(...a)=>{if(__t0){const e=__now()+(__now()-__t0)*${slow - 1};__t0=0;while(__now()<e);}__post(...a);};` + x : x)), o); } };
  if (noworkers) window.Worker = class { constructor() { throw new Error('refused'); } };
}, [SLOW, flag('noworkers')]);
await browser.startTracing(page, { categories: ['toplevel', 'devtools.timeline', 'blink.user_timing'] }); const cdp = await page.context().newCDPSession(page); if (SLOW > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
const t0 = Date.now(); await page.goto(URL0 + (flag('game') ? '/' : flag('sandbox') ? '/frame' : '/day')); await page.waitForTimeout(100);
const frame = flag('sandbox') ? page.frames().find((f) => f.url().endsWith('/day')) : page.mainFrame(); await frame.waitForFunction(() => window.BT && BT.Audio && BT.Audio.init);
if (flag('game')) await frame.waitForFunction(() => window.BT && BT.poster && BT.poster.answer, null, { timeout: 60000 }); console.log('page ready after', Date.now() - t0, 'ms'); if (TAP) await page.waitForTimeout(TAP);
/* what the game does on the first tap: unlock, start the title, and a click under the thumb */
await frame.evaluate((game) => {
  const P = __probe, buf = new Float32Array(1024); P.first = {}; P.stats = [];
  const watch = () => { const S = BT.Audio._.S, g = S.graph, t = performance.now(); if (g && !P.an && g.ctx.state !== 'closed') { P.an = {}; for (const [k, n] of [['sound', g.out], ['music', g.musicVol], ['sfx', g.sfxVol]]) { P.an[k] = g.ctx.createAnalyser(); P.an[k].fftSize = 1024; n.connect(P.an[k]); } } if (P.an && P.tap) for (const k in P.an) if (!P.first[k]) { P.an[k].getFloatTimeDomainData(buf); if (buf.some((x) => Math.abs(x) > 5e-4)) P.first[k] = Math.round(t - P.tap); } setTimeout(watch, 8); }; watch();
  P.arm = () => { if (P.tap) return; P.tap = performance.now(); };
  if (game) for (const k of ['pointerup', 'touchend']) window.addEventListener(k, P.arm, true); else window.__tap = () => { if (P.tap) return; P.arm(); BT.Audio.unlock(); BT.Audio.music('title', { fade: 0.4 }); BT.Audio.sfx('tap'); };
  setInterval(() => { const s = BT.Audio.stats ? BT.Audio.stats() : {}, c = BT.Audio._.S.ctx; P.live = P.bytes / 1e6; P.now = { mb: s.mb || 0, kept: s.keptMB || 0, live: P.live, voices: s.voices || 0, t: c ? c.currentTime : 0, wall: performance.now() / 1000 }; P.max = Math.max(P.max || 0, P.now.live + P.now.kept); P.maxStat = Math.max(P.maxStat || 0, P.now.mb); P.voices = Math.max(P.voices || 0, P.now.voices); }, 100);
}, flag('game'));
const say = (n) => frame.evaluate((n) => performance.mark('day:' + n), n); await say('first tap');
await page.touchscreen.tap(195, 500); await page.waitForTimeout(flag('game') ? 5000 : 3000);
const first = await frame.evaluate(() => __probe.first); console.log(`after the first tap: first sound ${first.sound} ms, music ${first.music} ms, effect ${first.sfx} ms`);
const mark = () => frame.evaluate(() => { gc(); const P = __probe, m = P.max, x = { peak: m, own: P.maxStat, voices: P.voices, now: P.now, st: BT.Audio.stats() }; P.max = P.maxStat = P.voices = 0; return x; }).catch((e) => ({ err: '' + e }));
const row = (id, m, wait) => console.log(`${id.padEnd(18)} starts ${String(wait).padStart(5)} ms   buffers now ${m.now.live.toFixed(0).padStart(3)} + packed ${m.now.kept.toFixed(0).padStart(2)} MB, peak ${m.peak.toFixed(0).padStart(3)}   voices ${m.voices || '-'}   missed ${m.st.missed == null ? '-' : m.st.missed} late ${m.st.late}`);
let peak = 0; { const m = await mark(); row('title', m, first.music); peak = m.peak; console.log('   title peak', m.peak.toFixed(0), 'MB'); }
if (!flag('game')) { const c0 = await frame.evaluate(() => __probe.now);
  for (const [place, o] of PLAY.slice(PLAY[0][0] === 'title' ? 1 : 0)) { const id = label([place, o]);
    await say(id); const wait = await frame.evaluate(async ([place, o]) => { const A = BT.Audio, t = performance.now(), fight = /^(class|detention|kinder|boss)/.test(place); A.intensity(fight ? 0.3 : 0.2); await A.music(place, Object.assign({ fade: 0.9 }, o)); const w = performance.now() - t; (fight ? ['page_turn', 'draw_x1', 'line_loaded', 'strike', 'hit_l'] : ['paper_land', 'paper_lift', 'candy_one', 'crumple', 'paper_flick']).forEach((s, k) => setTimeout(() => A.sfx(s), 200 + k * 260)); if (fight) setTimeout(() => { A.intensity(0.9); A.stinger('win'); }, 900); return Math.round(w); }, [place, o]);
    await page.waitForTimeout(SECS * 1000); const m = await mark(); if (m.err) { console.log(id, m.err); break; } row(id, m, wait); peak = Math.max(peak, m.peak);
  }
  const c1 = await frame.evaluate(() => __probe.now); console.log(`whole day: peak ${peak.toFixed(0)} MB, audio clock ran ${(c1.t - c0.t).toFixed(1)} s in ${(c1.wall - c0.wall).toFixed(1)} s`);
}

/* CPU time of every main-thread task, so that whatever else this computer is doing does not count. Playwright's own work is left out */
{ const ev = JSON.parse(await browser.stopTracing()).traceEvents, marks = ev.filter((e) => /^day:/.test(e.name)), m0 = marks[0], T = ev.filter((e) => m0 && e.pid === m0.pid && e.tid === m0.tid), own = T.filter((e) => e.name === 'FunctionCall' && e.args.data && e.args.data.url === '' && e.args.data.functionName !== undefined && !/\.js/.test(JSON.stringify(e.args.data))), long = []; let at = 'loading', sum = 0;
  for (const e of [...T.filter((e) => /RunTask$/.test(e.name) && e.tdur), ...marks].sort((a, b) => a.ts - b.ts)) { if (/^day:/.test(e.name)) { at = e.name.slice(4); continue; } const ms = e.tdur / 1000; sum += ms; if (ms > 35 && !own.some((o) => o.ts >= e.ts && o.ts < e.ts + e.dur && o.dur > e.dur * 0.5)) long.push([ms, at]); }
  long.sort((a, b) => b[0] - a[0]); console.log(`main thread: ${long.filter((l) => l[0] > 50).length} blocks over 50 ms; CPU ${(sum / 1000).toFixed(1)} s in ${((T.reduce((m, e) => Math.max(m, e.ts), 0) - m0.ts) / 1e6).toFixed(0)} s; the longest: ${long.slice(0, 8).map(([ms, a]) => ms.toFixed(0) + ' (' + a + ')').join(', ') || 'none over 35'}`); }
if (bad.length) console.log('PROBLEMS\n  ' + [...new Set(bad)].slice(0, 12).join('\n  ')); await browser.close(); server.close();

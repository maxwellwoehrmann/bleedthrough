/* TIC TAC GO: plays whole days in a real browser at phone size, by touch. One shortcut: it asks a list to scroll to the thing it wants.

     node tools/play.mjs                              one day at 390x844, the careful bot
     node tools/play.mjs --days 3 --bot careful       careful | casual | hasty | chaotic make the decisions
     --view 390x664     phone size                    --seed 7        same day every time (day 2 gets seed 8, and so on)
     --subject history  whoever that is waits at the first stop (a class, or Detention for the ones who are always there)
     --plain            nobody has a trick, there are only plain X's and nothing in your pockets: to see the game and not what is in it          --nomarks   only the marks and the pockets
     --boss             the first stop is a boss. With --subject: that one. One boss in about a minute
     --kinds event,eddie,study   what the first stops are, in this order. class detention event eddie study boss
     --kit frog         what it brings                --hearts 6      starts with so many
     --give dodgeball,flask   has these knickknacks from the start, all of them at --grade 0 to 3
     --period 4         the day begins there          --marks star,bomb   what is in the pencil case
     --deep key|grout|door|eddie|corruption     the principal has been beaten, everything for the key is there: the day begins at his desk, or in front of one of the three down there, or (door) when Mr. Grout is beaten and the door is about to be opened. With --give, --grade, --marks, --hearts
     --lose             plays as badly as it can (holds always, writes wherever)      --win           every fight is over after a few taps: to see the day and not the fights
     --impatient        taps while things are still moving, the way people do
     --watch            never skips a cinematic       --speed 2       the speed setting
     --reload           closes and opens the game again after every stop, and in the middle of every screen, to prove that nothing is lost
     --slam             closes it at any moment, in the middle of films and of blows as well
     --home             goes home from the menu now and then and comes back
     --peek             looks at the map in the middle of fights and of stories, and wants everything to be the way it was afterwards
     --turn             turns the phone every few seconds, whatever is happening, and --notch: a phone with a notch (tools/notch.mjs)
     --summer           stays for Summer School       --minutes 8     stops after that long and reports what it saw
     --first            somebody who has never played before          --calm   reduced motion       --dpr 3
     --blind            nothing is painted and there is no sound, and the clock runs as fast as the machine can count: a whole day in a minute or two.
                        Twenty frames a second, like a phone that has seen better days; --fps 60 for a new one
     --fast             the same, but everything that is photographed is painted: all pictures, a tenth of the work. The way to look at things on a busy machine
     --state FILE       goes on where the last run with this file stopped, and writes down where this one does: a long day in short pieces
     --wipe             at every picture it takes, every canvas there is comes back empty, the way they do when a laptop has slept or its graphics chip was reset, and a second picture (-wiped) shows what the game makes of it
     --leaks            how many megabytes of canvas are still held at every stop (a phone closes the game when there are too many), and what else may pile up: heap, elements, listeners, sound nodes
     --mute             no sound (rendering the instruments is most of the work of a short run)
     --rate 4           the processor of a middling phone: everything takes four times as long
     --chip             a phone has a chip that fills in the big picture, this browser does it by hand and needs longer for that than for everything else together.
                        Here everything is drawn and nothing arrives on the glass, so that what is left is what the processor has to do
     --trace FILE       writes down what the browser did, for tools/speed.mjs, which says where a frame came late and whose fault it was. No pictures then
     --swap src/gfx/board.js=/some/other.js   another file in the place of one of ours, as often as you like
     --root DIR         plays a copy of the game that lies somewhere else: what tools/testdrive.js has built          --hash boss   what stands behind the # in the address (tools/testdrive/look.js)
     --out DIR          where the pictures go (default: a folder in the system's temporary directory)      --file   index.html from disk

   How it finds its way: every button that stands for a thing carries data-id, the map has spot(node id), and R.bots says what it wants.
   Takes a picture at every new kind of screen. Fails on console errors, on anything BT.Game noted as trouble (stuck events, pictures that disagree with
   the rules), when nothing changes for 25 seconds, and when a day that was closed does not come back as it was. Prints how long it took from the last
   tap on the map into a room, and frame timing per kind of screen. */
import http from 'node:http';
import fs from 'node:fs';
import { notch } from './notch.mjs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url); let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = createRequire('/')('playwright')); }
const argv = process.argv.slice(2);
const flag = (k) => argv.includes('--' + k), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; };
const ROOT = opt('root') ? path.resolve(opt('root')) : path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DRAWER = (/getItem\('(\w+\.)settings'\)/.exec(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')) || [0, 'bleedthrough.'])[1];      // a copy keeps its save in a drawer of its own
let [W, H] = opt('view', '390x844').split('x').map(Number), turned = 0, turns1 = 0; const DAYS = +opt('days', 1), BOT = opt('bot', 'careful'), OUT = opt('out', fs.mkdtempSync(path.join(os.tmpdir(), 'ttg-')));
fs.mkdirSync(OUT, { recursive: true });

const SWAP = Object.fromEntries(argv.map((a, i) => (a === '--swap' ? argv[i + 1].split('=') : null)).filter(Boolean));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((q, a) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = SWAP[u.slice(1)] || path.join(ROOT, u.replace(/\/$/, '/index.html'));
  fs.readFile(f, (e, b) => { a.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); a.end(e ? '' : notch(b, f, flag('notch'))); });
});
const STATE = opt('state'), PORT = STATE ? 21000 + [...STATE].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 38000, 7) : 0;      // what is stored belongs to an address, and the port is part of it
await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));
const URL0 = flag('file') ? 'file://' + path.join(ROOT, 'index.html') : `http://127.0.0.1:${server.address().port}/` + (opt('hash') ? '#' + opt('hash') : '');

const browser = await chromium.launch({ args: [...(flag('leaks') ? ['--js-flags=--expose-gc'] : []), ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean)] }), errors = [], shots = [], notes = [], going = STATE && fs.existsSync(STATE);
const context = await browser.newContext({ ...(going ? { storageState: STATE } : {}), viewport: { width: W, height: H }, deviceScaleFactor: +opt('dpr', 2), hasTouch: true, isMobile: true, reducedMotion: flag('calm') ? 'reduce' : 'no-preference' });
if (flag('leaks')) await context.addInitScript(() => { const make = document.createElement.bind(document), all = window.__canvases = []; document.createElement = (k, ...a) => { const e = make(k, ...a); if (String(k).toLowerCase() === 'canvas') { all.push(new WeakRef(e)); e.by = (new Error().stack.split('\n').slice(2).find((l) => !/gfx\/ink\.js/.test(l)) || '').replace(/^\s*at /, '').replace(/\(?https?:.*\/src\/(.*):\d+\)?$/, '$1'); } return e; };  /* and the most there ever was at one moment: a phone does not wait for a stop */
  const area = new WeakMap(), end = new FinalizationRegistry((q) => { sum -= q.a; }), top = window.__top = { mb: 0, at: '', who: '' }; let sum = 0; for (const k of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, k); Object.defineProperty(HTMLCanvasElement.prototype, k, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); let q = area.get(this); if (!q) { area.set(this, q = { a: 0 }); end.register(this, q); } sum += this.width * this.height * 4 - q.a; q.a = this.width * this.height * 4; if (k === 'height' && sum > top.mb * 1e6 + 2e6) { top.mb = +(sum / 1e6).toFixed(1); const G = window.BT && BT.Game && BT.Game.debug(), who = {}; all.forEach((r) => { const c = r.deref(), s = c ? c.width * c.height * 4 : 0; if (s > 4) { const w = who[c.by] = who[c.by] || [0, 0]; w[0] += s; w[1]++; } }); top.at = G ? `${G.mode} ${G.onMap ? 'map' : ''} ${G.playing || ''} ${G.scene || ''} ${G.cine ? 'film' : ''} ${G.ui ? 'sheet' : ''} ${G.run ? G.run.period + '/' + G.run.kind : ''}` : ''; top.who = Object.entries(who).sort((x, y) => y[1][0] - x[1][0]).slice(0, 14).map(([k, q]) => `${k} ${(q[0] / 1e6).toFixed(1)} in ${q[1]}`).join(', '); } } }); } });
let pulse = null; const piles = async () => { if (!pulse) { pulse = await context.newCDPSession(page); await pulse.send('Performance.enable'); } await pulse.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await pulse.send('Performance.getMetrics')).metrics.map((q) => [q.name, q.value])); return `heap ${(m.JSHeapUsedSize / 1e6).toFixed(1)} MB, elements ${m.Nodes}, listeners ${m.JSEventListeners}, sound nodes ${m.AudioHandlers}`; };
const leaks = [], weigh = async (where) => { if (flag('leaks')) leaks.push(where + ' ' + await piles() + ' · ' + await page.evaluate(() => { if (window.gc) gc(); let n = 0, b = 0; const all = window.__canvases, who = {}; for (let i = all.length - 1; i >= 0; i--) { const c = all[i].deref(); if (!c) { all.splice(i, 1); continue; } const s = c.width * c.height * 4; if (s > 4) { n++; b += s; const q = who[c.by] = who[c.by] || [0, 0]; q[0] += s; q[1]++; } } return (b / 1e6).toFixed(1) + ' MB in ' + n + (b > 9e7 ? ': ' + Object.entries(who).sort((x, y) => y[1][0] - x[1][0]).slice(0, 9).map(([k, q]) => `${k} ${(q[0] / 1e6).toFixed(1)} in ${q[1]}`).join(', ') : ''); })); };
if (flag('wipe')) await context.addInitScript(() => {
  const make = document.createElement.bind(document), all = []; document.createElement = (k, ...a) => { const e = make(k, ...a); if (String(k).toLowerCase() === 'canvas') all.push(new WeakRef(e)); return e; };
  window.__wipe = () => new Promise((ok) => { const l = [...new Set([...document.querySelectorAll('canvas'), ...all.map((q) => q.deref())])].filter((c) => c && c.width); const next = (i) => { const c = l[i], g = c && c.getContext('2d'); if (g) { c.dispatchEvent(new Event('contextlost')); g.reset(); c.dispatchEvent(new Event('contextrestored')); } if (i < l.length) queueMicrotask(() => next(i + 1)); else ok(); }; next(0); });
});
if (flag('mute') || flag('blind') || flag('fast')) await context.addInitScript(() => { delete window.AudioContext; delete window.webkitAudioContext; });
/* brushes that do not touch the paper, and a clock that goes one frame further as soon as the last one is through. Whatever waits for a timer waits an eighth as long.
   With --fast only the pictures that are made anew in every frame are left out, and not even those while somebody is looking (__see) */
const QUICK = flag('blind') || flag('fast');
if (QUICK) await context.addInitScript(([fps, blind]) => {
  const P = CanvasRenderingContext2D.prototype, live = new WeakMap(), alive = (c) => { let v = live.get(c); if (v === undefined || !v) { v = c.id === 'stage' || c.classList.contains('scene') || c.classList.contains('ptable'); live.set(c, v); } return v; };
  for (const k of ['fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText', 'putImageData']) { const real = P[k]; P[k] = blind ? function () {} : function (...a) { if (window.__see || !alive(this.canvas)) return real.apply(this, a); }; }
  let t = 1, id = 0, soon = false; const due = new Map(), bell = new MessageChannel(), later = window.setTimeout.bind(window), each = window.setInterval.bind(window);
  /* hold: the clock stands still, and every frame shows the same moment. Four frames later, that is: a game that paints only every other one (Stage, on a busy machine) would wait for ever, with nothing on its canvas */
  let held = 0; bell.port1.onmessage = () => { soon = false; held = window.__hold ? held + 1 : 0; if (held < 5) t += 1000 / fps; const list = [...due.values()]; due.clear(); list.forEach((f) => { try { f(t); } catch (e) { later(() => { throw e; }, 0); } }); };
  window.requestAnimationFrame = (f) => { due.set(++id, f); if (!soon) { soon = true; if (window.__hold) later(() => bell.port2.postMessage(0), 30); else bell.port2.postMessage(0); } return id; }; window.cancelAnimationFrame = (i) => due.delete(i); performance.now = () => t;
  window.setTimeout = (f, ms, ...a) => later(f, (ms || 0) / 8, ...a); window.setInterval = (f, ms, ...a) => each(f, (ms || 0) / 8, ...a);
}, [+opt('fps', 20), flag('blind')]);
if (flag('chip')) await context.addInitScript(() => {
  const P = HTMLCanvasElement.prototype, get = P.getContext, size = ['width', 'height'].map((k) => [k, Object.getOwnPropertyDescriptor(P, k)]), shut = (c) => { const g = get.call(c, '2d'); g.beginPath(); g.rect(0, 0, 1, 1); g.clip(); g.beginPath(); };
  P.getContext = function (k, o) { const g = get.call(this, k, o); if (this.id === 'stage' && !this.shut) { this.shut = true; shut(this); size.forEach(([k, d]) => Object.defineProperty(this, k, { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); shut(this); } })); } return g; };
});
/* what is on the glass, frame by frame, as marks in the trace: tools/speed.mjs sorts by them */
if (flag('trace')) await context.addInitScript(() => {
  let was = '', down = false; for (const [k, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) window.addEventListener(k, () => { down = v; }, { capture: true, passive: true });
  const where = () => {
    const G = window.BT && BT.Game; const T = G && BT.Cine.title.up, L = [...document.querySelectorAll('#ui .layer:not(.leaving)')].pop() || (T && BT.poster.answer && { className: 'title' }); if (!G || (T && !L)) return 'loading'; const c = BT.Cine.active, run = G.run, D = run && run.duel, foe = D && !D.finished ? (G.act.boss ? 'boss ' : 'class ') + D.foe.subject + (D.foe.phase > 1 ? ' half dead' : '') : '';
    return (L ? 'sheet ' + L.className.replace(/^layer /, '').split(' ').slice(0, 2).join(' ') : c ? (c.spot ? 'map' : 'cine ' + (foe || 'other')) : foe || 'nothing') + (down ? ', thumb down' : '');
  };
  const tick = () => { requestAnimationFrame(tick); const k = where(); if (k !== was) performance.mark('at:' + (was = k)); }; requestAnimationFrame(tick);
});
const page = await context.newPage(), sleep = (ms) => new Promise((ok) => setTimeout(ok, QUICK ? Math.min(ms, 12 + ms / 8) : ms));
page.on('pageerror', (e) => errors.push('page error: ' + (e.stack || e)));
page.on('console', (m) => {
  if (m.type() !== 'error' && m.type() !== 'warning') return; const s = m.text(), src = m.location().url || '';
  if (/Failed to load resource/.test(s) && /src\/[\w/-]+\.js/.test(src) && !fs.existsSync(path.join(ROOT, src.replace(/^.*?(src\/)/, '$1')))) return;      // not drawn or written yet, and allowed to be missing
  if (/AudioContext|willReadFrequently|GPU stall/.test(s)) return; (m.type() === 'error' ? errors : notes).push(m.type() + ': ' + s + ' ' + src);
});

/* Somebody looks. The desk (BT.Paper.table) paints only when something on it has moved, and with --fast that one time was left out: an opaque canvas nobody has painted on is black, and it stayed black. So every table is asked to paint once more */
const LOOK = () => { window.__see = window.__hold = true; (window.__tables || []).forEach((T) => { if (!T.dead) T.wake(); }); };
const keepTables = async () => { if (QUICK) await page.evaluate(() => { const P = window.BT && BT.Paper, make = P && P.table; if (make) P.table = (...a) => { const T = make(...a); (window.__tables = (window.__tables || []).filter((q) => !q.dead)).push(T); return T; }; }); };
let n = 0; const seen = new Set();
async function shot(name) {
  if (flag('blind') || flag('trace')) return null; const f = path.join(OUT, String(++n).padStart(3, '0') + '-' + name.replace(/[^a-z0-9-]+/gi, '_') + '.png');
  if (QUICK) { await page.evaluate(LOOK); await new Promise((ok) => setTimeout(ok, 420)); }      // three frames of the same moment, and time for whatever the style sheet moves
  await page.screenshot({ path: f }); shots.push(f);
  if (flag('wipe')) { if (QUICK) await page.evaluate(() => { window.__see = true; window.__hold = false; }); await page.evaluate(() => __wipe());      // everything is painted while it recovers (__see): what comes to rest in that time is painted once, and never again for the picture
    await sleep(1600); if (QUICK) { await page.evaluate(LOOK); await new Promise((ok) => setTimeout(ok, 420)); } const f2 = f.replace('.png', '-wiped.png'); await page.screenshot({ path: f2 }); shots.push(f2); }
  if (QUICK) await page.evaluate(() => { window.__see = window.__hold = false; }); return f;
}
const tap = (x, y) => page.touchscreen.tap(Math.max(1, Math.min(W - 1, x)), Math.max(1, Math.min(H - 1, y)));
/* the topmost sheet, and what can be pressed in it */
const look = () => page.evaluate(() => {
  const G = window.BT && BT.Game; if (!G) return { boot: true };
  const T = BT.Cine.title.up, L = [...document.querySelectorAll('#ui .layer:not(.leaving)')].pop() || (T && BT.poster.answer ? BT.poster.el : null), vis = (b) => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, id: b.dataset.id || '', cls: b.className, text: (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(), off: b.getAttribute('aria-disabled') === 'true' || b.disabled }; };
  return Object.assign(G.debug(), { loading: (T && !L) || !BT.late.here || !(BT.Rules && BT.Rules.bots), layer: L ? (L === BT.poster.el ? 'title' : L.className.replace(/^layer /, '')) : null, layers: document.querySelectorAll('#ui .layer:not(.leaving)').length, buttons: [...(L || document.querySelector('#ui .peek:not(.gone)') || document.createElement('i')).querySelectorAll('button')].map(vis).filter((b) => b.w > 4 && b.h > 4), coach: !!document.querySelector('.coach') });
});
/* a sheet that is still on its way up has its buttons below the glass */
const press = async (b) => { for (let i = 0; i < 15 && (b.y > H - 6 || b.y < 0); i++) { await sleep(120); const q = (await look()).buttons.find((x) => x.id === b.id && x.text === b.text && x.cls === b.cls); if (q) b = q; } await tap(b.x, b.y); await sleep(110); };
const button = (s, re) => s.buttons.find((b) => re.test(b.text) && !b.off);
const thing = (s, ...ids) => { for (const id of ids) { const b = s.buttons.find((q) => q.id === String(id) && !q.off); if (b) return b; } return null; };
/* a thing may have scrolled out of sight. Then the list is asked to show it, as a thumb would */
async function find(...ids) {
  const ok = await page.evaluate((ids) => { const L = [...document.querySelectorAll('#ui .layer:not(.leaving)')].pop(); if (!L) return false; for (const id of ids) { const b = [...L.querySelectorAll('button')].find((q) => q.dataset.id === String(id) && q.getAttribute('aria-disabled') !== 'true' && !q.disabled); if (b) { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true; } } return false; }, ids.map(String));
  if (!ok) return null; await sleep(90); return thing(await look(), ...ids);
}
/* choose a thing, and go through with it if somebody wants to hear it twice */
async function choose(ids, sure = ['ok']) {
  const b = await find(...ids); if (!b) return false; await press(b); await sleep(260); const s = await look(); if (!s.layer) return true;
  if (!seen.has('chosen ' + s.layer)) { seen.add('chosen ' + s.layer); await shot('chosen-' + s.layer.split(' ').slice(0, 2).join('-')); }
  const again = await find(...sure); if (again && again.id !== b.id) { await press(again); await sleep(260); } return true;
}

/* every day that begins from here on, whichever button starts it */
const rig = (d) => page.evaluate(([seed, subject, boss, kinds, kit, hearts, plain, give, grade, period, marks, deep]) => {
  if (plain && !BT.Rules.plain) { const Q = BT.Rules, mark = Q.addMark; Q.plain = true; if (plain > 1) for (const id in Q.SUBJECTS) { Q.SUBJECTS[id].twist = null; Q.SUBJECTS[id].special = null; } setInterval(() => { const run = BT.Game.run; if (run) { if (run.marks.some((k) => k !== 'x')) run.marks = run.marks.map(() => 'x'); if (run.pockets.length) run.pockets = []; } }, 50); }
  const R = BT.Rules, make = R.trueNewRun || (R.trueNewRun = R.newRun); if (subject && !R.SUBJECTS[subject]) throw new Error('nobody is called ' + subject + '. There are ' + Object.keys(R.SUBJECTS).join(' '));
  R.newRun = (q) => {
    const run = make(Object.assign({}, q, seed === null ? {} : { seed }, kit ? { kit } : {})), all = [].concat(...run.map.rows), used = () => all.map((n) => n.foe); if (period > 1) { run.period = period; run.desk = []; R.unfold(run); all.splice(0, all.length, ...[].concat(...run.map.rows)); } marks.forEach((id, i) => { run.marks[i] = id; }); if (hearts && period > 1) run.heartsMax = hearts; if (hearts) run.hearts = Math.min(run.heartsMax, hearts); if (give.length) { give.forEach((id) => { if (!R.TRINKETS[id]) throw new Error('no knickknack is called ' + id); run.trinkets.push(id); run.grades[id] = grade; }); run.slots = Math.max(run.slots, run.trinkets.length); run.tv++; }
    if (deep) {
      const K = R.TUNING; if (hearts) run.heartsMax = run.hearts = hearts; run.beaten = []; for (let p = 1; p <= K.periods; p++) { run.period = p; R.unfold(run); run.beaten.push(run.map.boss); } run.met = run.beaten.slice(); run.trail = run.map.rows.map((q) => q[0].id); run.at = run.trail[run.trail.length - 1]; run.door = false; run.event = run.study = null;
      if (!run.trinkets.includes('brokenKey')) run.trinkets.push('brokenKey'); run.grades.brokenKey = 0; run.tape = K.key.tape; run.shards = K.key.from.slice(); run.passed = true; run.candy = Math.max(run.candy, 14); run.desk = [{ kind: 'key' }]; run.tv++; const n = deep === 'door' ? 1 : K.deep.foes.indexOf(deep);
      if (n >= 0) { R.take(run, 'mend'); run.desk = []; const L = run.map.rows.map((q) => q[0].id); run.trail = L.slice(0, n); run.at = n ? L[n - 1] : null; run.opened = n > 0 && deep !== 'door'; run.tv++; } return run;
    }
    if (kinds.length) kinds.forEach((kind, r) => (run.map.rows[r] || []).forEach((n) => { const fight = /class|detention|boss/.test(kind); if (n.kind === 'boss') return; if (fight && !n.foe) n.foe = Object.keys(R.SUBJECTS).find((id) => !used().includes(id) && id !== 'principal' && id !== 'timmy'); n.kind = kind; if (!fight) { delete n.foe; delete n.pay; } else n.pay = kind === 'class' ? 'trinket' : kind === 'boss' ? 'trophy' : 'trinket'; }));
    if (subject || boss) { const n = run.map.rows[0][0], id = subject || run.map.boss; all.forEach((m) => { if (m !== n && m.foe === id) m.foe = Object.keys(R.SUBJECTS).find((q) => !used().includes(q) && q !== 'principal' && q !== 'timmy'); }); n.foe = id; n.kind = boss || id === 'principal' ? 'boss' : R.SUBJECTS[id].solo ? 'detention' : 'class'; n.pay = n.kind === 'boss' ? 'trophy' : 'trinket'; run.map.rows[0] = [n]; }
    return run;
  };
}, [opt('seed') === undefined ? null : +opt('seed') + d, opt('subject') || null, flag('boss'), (opt('kinds') || '').split(',').filter(Boolean), opt('kit') || null, +opt('hearts', 0), flag('plain') ? 2 : flag('nomarks') ? 1 : 0, (opt('give') || '').split(',').filter(Boolean), +opt('grade', 0), +opt('period', 1), (opt('marks') || '').split(',').filter(Boolean), opt('deep') || null]);

const timing = {}; const keyOf = (s) => (s.boot || s.loading ? 'loading' : s.layer ? 'sheet ' + s.layer.split(' ').slice(0, 2).join(' ') : s.onMap && s.cine ? 'map' : s.cine ? 'cine ' + s.phase + (s.boss ? ' boss' : '') : s.mode === 'page' ? (s.boss ? 'boss ' : 'class ') + s.scene : s.mode);

/* What the bot wants, with the places to touch. Plays the worst square on purpose with --lose. It taps the square, and then the mark lies there in pencil: WRITE, or if something would be lit it is asked again, as if the X were written */
const decide = (bot, lose) => page.evaluate(([bot, lose]) => {
  const R = BT.Rules, G = BT.Game, pen = G.debug().tent; let run = G.run; if (!R.turnOf(run) || (pen && !pen.known)) return null; if (pen && !pen.hold) return { type: 'write', at: G.button('write'), key: 'write' };
  if (pen) { run = R.imagine(run).run; R.place(run, pen.r, pen.c); if (R.turnOf(run) !== 'choose') return { type: 'go', at: G.button('go'), key: 'go' }; } const D = run.duel, turn = R.turnOf(run); let a = R.bots[bot](run);
  if (lose) a = turn === 'choose' ? { type: 'hold' } : Object.assign({ type: 'place' }, R.moves(run).map((m) => ({ m, v: (D.plan.includes(m.r * D.size.cols + m.c) ? 1e6 : 0) + ((R.whatif(run, m.r, m.c) || { worth: { total: 0 } }).worth.total) })).sort((x, y) => x.v - y.v).map((q) => q.m)[0]);
  if (!a) return null; const at = (q) => G.spot(q.r, q.c); if (a.type === 'go' || a.type === 'hold') return { type: a.type, at: G.button(a.type), key: a.type };
  if (a.type === 'place') return { type: 'place', at: at(a), key: 'place' };
  const pocket = a.type === 'pocket'; if (a.type !== 'gadget' && !pocket) return { type: a.type, key: a.type, raw: a };
  const t = a.target || {}, out = { type: 'gadget', pocket, id: a.id, icon: G.button(a.id), key: 'gadget ' + a.id };
  if (t.from) Object.assign(out, { drag: [at(t.from), at(t.to)] }); else if (t.row !== undefined || t.col !== undefined) { const v = t.row === undefined, d = t.dir || 1, c = v ? D.size.rows : D.size.cols, q = (i) => at(v ? { r: i, c: t.col } : { r: t.row, c: i }); out.drag = d > 0 ? [q(0), q(c - 1)] : [q(c - 1), q(0)]; } else if (t.r !== undefined) out.at = at(t);
  return out;
}, [bot, lose]);
const want = () => page.evaluate((b) => BT.Rules.bots[b](BT.Game.run), BOT);
/* one finger through these points without lifting: px a millisecond, and how long it rests in every corner */
async function swipe(pts, { v = 1.5, rest = 0, seen: look1 } = {}) {
  const s = await context.newCDPSession(page), send = (type, q) => s.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: Math.max(1, Math.min(W - 1, q.x)), y: Math.max(1, Math.min(H - 1, q.y)) }] : [] }); await send('touchStart', pts[0]);
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / v / 16)); for (let i = 1; i <= n; i++) { await send('touchMove', { x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); await sleep(16); } if (k < pts.length - 1 && rest) { await sleep(rest); if (look1) await look1(k); } }
  await send('touchEnd'); await s.detach();
}
const drag = (a, b) => swipe([a, b], { v: Math.max(0.6, Math.hypot(b.x - a.x, b.y - a.y) / 96) });

let R1 = {};                                                 // what things are called: two gadgets taped together have a button each
const END = Date.now() + 60000 * opt('minutes', 600), problems = [], days = []; let stamp = '', since = Date.now(), waitFrom = 0, turns = [], began = 0, stop = '', tries = {}, reloads = 0, frames0 = 0, lastTap = 0, weighed = '';
const wasStuck = (s) => { const k = JSON.stringify([s.mode, s.phase, s.ready, s.layer, s.layers, s.cine, s.playing, s.run && [s.run.period, s.run.at, s.run.turn, s.run.hearts, s.run.candy, s.run.trinkets, s.run.hp, s.run.desk], s.buttons && s.buttons.map((b) => b.id + b.text + b.off).join()]); if (k !== stamp) { stamp = k; since = Date.now(); frames0 = (s.frames || {}).n || 0; return false; } const ago = Date.now() - since, drawn = ((s.frames || {}).n || 0) - frames0; return ago > 25000 && (drawn > 700 || ago > 150000); };      // on a busy machine 25 seconds may be no more than a moment of the game
/* close the game and open it again. Whatever was true has to be true afterwards */
async function reopen(where) {
  const pick = () => page.evaluate((box) => { const r = BT.Game.run || JSON.parse(localStorage.getItem(box + 'run') || 'null'); if (!r) return null; const { said, past, doodles, show, kinder, hummed, wore, ...q } = r; return JSON.stringify(q); }, DRAWER);
  const was = await pick(); await page.reload(); reloads++; await page.waitForFunction(() => window.BT && BT.Game, null, { timeout: 60000 }); await page.waitForFunction(() => BT.Paper && BT.Paper.table, null, { timeout: 60000 }); await keepTables(); const now = await page.evaluate((box) => { const k = JSON.parse(localStorage.getItem(box + 'kinder') || 'null'), r = k ? k.run : JSON.parse(localStorage.getItem(box + 'run') || 'null'); if (!r) return null; const { said, past, doodles, show, kinder, hummed, wore, ...q } = r; return JSON.stringify(q); }, DRAWER);
  if (was !== now) { let i = 0; while (was && now && was[i] === now[i]) i++; problems.push(`closed at ${where}, and something was lost: ${String(was).slice(Math.max(0, i - 60), i + 60)} | ${String(now).slice(Math.max(0, i - 60), i + 60)}`); } await sleep(300);
}
const generic = async (s) => { const b = thing(s, 'ok', 'leave', 'pass') || button(s, /Fine|Back to it|Close|Good|Go on|So it goes/) || s.buttons.find((q) => /\bx\b/.test(q.cls)) || s.buttons.find((q) => !q.off); if (b) await press(b); else { await tap(W / 2, H * 0.4); await sleep(200); } };

/* what leaves to make room for it, if the sheet wants to know */
async function room(out) { const t = await look(); if (!t.layer || out === undefined || out === null) return; const o = await find('out:' + out, out); if (!o) return; await press(o); await sleep(240); const u = await find('ok'); if (u) await press(u); await sleep(200); }
/* or what it is taped to as it comes: the roll, one of his own next to it, and yes */
async function onto(id, to) { const w = await find(id); if (!w) return false; await press(w); await sleep(260); const b = await find('tape'); if (!b) return false; await press(b); await sleep(400); if (!seen.has('tape-new')) { seen.add('tape-new'); await shot('tape-new'); } if (!(await choose([to], ['ok']))) return false; await sleep(1900); return true; }
/* one sheet of the day, the way the bot wants it. True if something was pressed. Whoever does not find what he wants takes what there is */
async function sheet(s) {
  const a = await want(), k = s.phase + ' ' + JSON.stringify(a) + ' ' + (s.run && s.run.stop), n = tries[k] = (tries[k] || 0) + 1; if (!a || n > 6) return generic(s); const op = a.op || a.type, other = () => generic(s);
  if (a.type === 'walk') { const b = await find(a.id); if (!b) return other(); await press(b); return true; }
  if (a.type === 'take') { if (a.id === undefined) return other(); if (a.tape) return (await onto(a.id, a.tape)) || other(); if (!(await choose([a.id]))) return other(); await room(a.out); await sleep(300); return true; }
  if (op === 'pass') { const b = await find('pass'); if (!b) return other(); await press(b); await sleep(300); return true; }
  if (op === 'buy') { if (a.tape) return (await onto('ware' + a.slot, a.tape)) || other(); if (!(await choose(['ware' + a.slot]))) return other(); await room(a.out); await sleep(350); return true; }
  /* of two things that are taped together the first touch means the one in front, and the second touch the other */
  const lead = op === 'upgrade' && await page.evaluate((id) => { const q = BT.Rules.spots(BT.Game.run).find((z) => z && z.ids && z.ids.includes(id)); return q ? q.ids[0] : id; }, a.id);
  if (lead && lead !== a.id) { for (let i = 0; i < 2; i++) { const b = await find(lead); if (!b) return other(); await press(b); await sleep(260); } const u = await find('upgrade'); if (!u) return other(); await press(u); await sleep(500); return true; }
  if (op === 'upgrade') { const b = await find('upgrade'); if (b) { await press(b); await sleep(250); } if (!(await choose([a.id], ['ok', 'upgrade']))) return other(); await sleep(300); return true; }
  if (op === 'shake') { if (!(await choose(['shake'], ['ok', 'shake']))) return other(); await sleep(400); return true; }
  if (op === 'sell') { const c = await find('case'); if (c) { await press(c); await sleep(300); } if (!(await choose([a.id], ['sell']))) return other(); await sleep(600); const y = await find('ok'); if (y) await press(y); await sleep(400); const l = await find('leave'); if (l && c) await press(l); return true; }
  if (op === 'tape') {      // from the bag; on the desk and at Eddie's the roll comes out when something is looked at that does not fit any more
    const c = await find('case'); let b = null; if (c) { await press(c); await sleep(300); const p = await find(a.a); if (p) { await press(p); await sleep(260); } b = await find('tape'); }
    else for (const id of s.phase === 'stall' ? ['ware0', 'ware1', 'ware2'] : (s.buttons || []).filter((q) => q.id && !/^(ok|pass|leave|out:|mine:)/.test(q.id)).map((q) => q.id)) { const w = await find(id); if (!w) continue; await press(w); await sleep(260); b = await find('tape'); if (b) break; }
    if (!b) { const l = s.phase === 'stall' && await find('leave'); if (!l) return other(); await press(l); await sleep(300); return true; }
    await press(b); await sleep(300); if (!c) { const f = await find('place0'); if (f && !f.off) { await press(f); await sleep(200); } const p = await find(a.a); if (p) { await press(p); await sleep(200); } } await choose([a.b], ['ok']); await sleep(1600); const l = await find('leave'); if (l && (c || (await look()).layer !== s.layer)) await press(l); await sleep(200); return true;
  }
  if (op === 'rest' || op === 'clean') { if (!(await choose([op]))) return other(); await sleep(300); return true; }
  if (op === 'learn') { if (!(await find(a.trinket || a.mark))) { const b = await find('learn'); if (b) { await press(b); await sleep(200); } } if (!(await choose([a.trinket || a.mark]))) return other(); await sleep(300); return true; }
  if (a.type === 'event' && a.i !== undefined) { const b = await find('choice' + a.i); if (!b) return other(); await press(b); await sleep(260); if (!seen.has('event-pick')) { seen.add('event-pick'); await shot('event-pick'); } if (a.extra !== undefined && a.extra !== null) { const e = await find(a.extra, 'mark' + a.extra); if (e) { await press(e); await sleep(200); } } const g = await find('ok'); if (g) await press(g); await sleep(500); return true; }
  if (op === 'again') { const b = await find('again'); if (!b) return other(); await press(b); await sleep(600); if (!seen.has('event-again')) { seen.add('event-again'); await shot('event-again'); } return true; }
  if (op === 'leave') { const b = await find('leave', 'ok'); if (!b) return other(); await press(b); await sleep(300); return true; }
  return other();
}

/* the button for the map: it opens, a room is looked at, it goes away again, and nothing has happened */
let peeks = 0;
async function peek(where) {
  const say = () => page.evaluate(() => { const r = BT.Game.run, c = BT.Cine.active, g = BT.Game.debug().tent; return { map: !!(c && c.back), busy: !!(c && c.busy), day: JSON.stringify(r), tent: g && [g.r, g.c].join(), behind: document.querySelectorAll('.behind').length, open: BT.UI.open }; }), before = await say();
  const b = await page.evaluate(() => { const d = document.querySelector('.charted'), z = (BT.Hud.zones() || []).find((q) => q.kind === 'chart' || q.key === 'chart'), l = BT.Stage.view.left; if (d) { const r = d.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; } return z ? { x: z.x + z.w / 2 + l, y: z.y + z.h / 2 } : null; });
  if (!b) { problems.push('no button for the map in ' + where); return; } await tap(b.x, b.y); let q = null; for (let i = 0; i < 40 && !(q && q.map); i++) { await sleep(100); q = await say(); } if (!q.map) { problems.push('the map does not open in ' + where); return; }
  await sleep(500); if (peeks % 3 === 0) await shot('peek ' + where); await tap(W * (0.2 + 0.6 * Math.random()), H * (0.25 + 0.4 * Math.random())); await sleep(150); for (let i = 0; i < 30 && q.map; i++) { const p = await page.evaluate(() => { const c = BT.Cine.active, p = c && c.spot && c.spot('back'); return p && { x: p.x + BT.Stage.view.left, y: p.y }; }); await tap(p ? p.x : W / 2, p ? p.y : H - 28); await sleep(200); q = await say(); }
  await sleep(150); q = await say(); peeks++; if (q.map || q.behind || q.day !== before.day || q.tent !== before.tent || q.open !== before.open) problems.push('after a look at the map in ' + where + ': ' + JSON.stringify({ map: q.map, behind: q.behind, day: q.day === before.day, tent: [before.tent, q.tent], open: [before.open, q.open] }));
}

async function day(d) {
  const t0 = Date.now(); let result = null, daySeed = null, usedGadgets = 0, over = d > 0, homes = 0; if (d === 0 && going) over = false;      // over: the title should start a new day, not go back to the old one
  while (!result) {
    if (Date.now() > END) return 'still going at period ' + (await look()).run?.period + ', seed ' + await page.evaluate(() => BT.Game.run && BT.Game.run.seed);
    if (flag('turn') && Date.now() > turned) { turned = Date.now() + 500 + Math.random() * (QUICK ? 1500 : 5000); if (turns1++) { [W, H] = [H, W]; await page.setViewportSize({ width: W, height: H }); await sleep(Math.random() < 0.5 ? 0 : 300); } }
    const s = await look(), key = keyOf(s);
    if (wasStuck(s)) { problems.push('STUCK at ' + key + ' ' + JSON.stringify(Object.assign({}, s, { diary: undefined, frames: undefined, pace: undefined, turns: undefined })).slice(0, 1600)); await shot('stuck'); return 'stuck'; }
    if (s.frames && s.mode === 'page') timing[key] = s.frames;
    if (s.boot || s.loading) { await sleep(100); continue; }
    if (flag('slam') && s.run && s.mode !== 'title' && Math.random() < 0.03) { await reopen(key); over = false; continue; }
    if (!seen.has(key) && (!s.cine || s.phase !== 'finish')) { seen.add(key); await sleep(s.layer ? 650 : s.cine ? 900 : 350); await shot(key); if (s.cine && !s.onMap) { await sleep(900); await shot(key + '-later'); } continue; }

    if (s.layer) {
      const L = s.layer;
      if (flag('peek') && s.phase === 'event' && /\bevent\b/.test(L) && (tries['peek' + s.run.at] = (tries['peek' + s.run.at] || 0) + 1) < 2) { await peek(key); continue; }
      if (/\btitle\b/.test(L)) { await rig(d); const go = over && button(s, /New day/) || button(s, /Back to class|Go to class|New day/) || s.buttons[0]; await press(go); await sleep(350); }
      else if (/\bsmall\b/.test(L)) await press(button(s, /Start over|New day|Leave|Drop|Yes/) || s.buttons[0]);
      else if (/\bbag\b/.test(L) && (s.layers > 1 || /pairing/.test(L)) && thing(s, 'no', 'leave')) { await press(thing(s, 'no', 'leave')); await sleep(300); }      // the phone was turned between two taps, one of them missed, and the bag is still open: put it away and begin again
      else if (/unlocked/.test(L)) { await sleep(500); await tap(W / 2, H * 0.4); await sleep(200); }      // new to bring: it goes on by itself, and a tap hurries it
      else if (/bring/.test(L)) { await rig(d); const id = opt('kit', 'backpack'); if (!(await choose([id]))) await press(button(s, /Take|Bring|Go/) || s.buttons[s.buttons.length - 1]); await sleep(300); }
      else if (/report|\brep\b|lastpage/.test(L)) { await sleep(900); await shot('report-' + (s.run ? s.run.over : '')); result = (s.run && s.run.over) || 'left'; daySeed = await page.evaluate(() => BT.Game.run && BT.Game.run.seed); if (flag('summer') && button(s, /Summer/)) { await press(button(s, /Summer/)); result = null; await sleep(500); } else await press(button(s, /Go home/) || s.buttons[s.buttons.length - 1]); await sleep(500); }
      else if (s.phase === 'duel' || s.phase === 'finish') { await page.keyboard.press('Escape'); await sleep(250); const t = await look(); if (t.layer === s.layer) await generic(t); }      // something opened after we had stopped waiting for it
      else {
        if (!s.run) { const w = 'a sheet and no day: ' + s.layer + ' ' + s.buttons.map((b) => b.text).join(' / ').slice(0, 120); if (!notes.includes(w)) { notes.push(w); await shot('no-day'); } await generic(s); await sleep(300); continue; }
        const at = `${s.run.period}/${s.run.at}/${s.phase}/${s.run.desk}`; if (flag('reload') && at !== stop) { stop = at; await sleep(200); await reopen(key); over = false; continue; }
        if (flag('impatient') && Math.random() < 0.3) { await tap(W * (0.2 + 0.6 * Math.random()), H * (0.2 + 0.7 * Math.random())); await sleep(60); continue; }
        await sheet(s); await sleep(150);
      }
      continue;
    }
    if (flag('leaks') && s.run) { const w = `${s.run.period}/${s.run.at}/${s.phase}`; if (w !== weighed) { weighed = w; await weigh(w); } }
    if (s.onMap && s.cine) {
      const at = `${s.run.period}/${s.run.at}/map`; if (flag('reload') && at !== stop) { stop = at; await sleep(400); await reopen('the map'); over = false; continue; }
      if (flag('home') && homes < 3 && Math.random() < 0.2) { const m = await page.evaluate(() => { const c = BT.Cine.active; return c && c.spot ? c.spot('menu') : null; }); if (m) { homes++; await tap(m.x, m.y); await sleep(500); const t = await look(), b = button(t, /Go home/); if (b) { await press(b); over = false; await sleep(600); continue; } } }
      const a = await want(); if (a && a.type !== 'walk') { const c = await page.evaluate(() => { const c = BT.Cine.active; return c && c.spot ? c.spot('case') : null; }); if (c && (tries['case' + s.run.stop] = (tries['case' + s.run.stop] || 0) + 1) < 3) { await tap(c.x, c.y); await sleep(500); await sheet(await look()); continue; } }
      const q = await page.evaluate((id) => { const c = BT.Cine.active, p = c && c.spot && c.spot(c.chosen === id ? 'go' : id); return p && { x: p.x + BT.Stage.view.left, y: p.y, busy: !!c.busy }; }, a && a.type === 'walk' ? a.id : await page.evaluate(() => (BT.Rules.ways(BT.Game.run)[0] || {}).id)); if (!q || (q.busy && !flag('impatient'))) { await sleep(80); continue; }
      await tap(q.x, q.y); lastTap = Date.now(); await sleep(flag('impatient') ? 90 : 420); if (!seen.has('map-eye')) { seen.add('map-eye'); await shot('map-eye'); } continue;
    }
    if (s.cine) { if (!flag('watch') || waitFrom || await page.evaluate(() => { const c = BT.Cine.active; return !!(c && c.still === true); })) { await sleep(flag('impatient') ? 60 : 250); await tap(W / 2, H * 0.3); } await sleep(150); continue; }
    if (s.listening) { await sleep(flag('impatient') ? 60 : 400); await tap(W / 2, H * 0.35); await sleep(80); continue; }
    if (!s.ready) { if (flag('impatient') && s.busy && Math.random() < 0.3) { const p = await page.evaluate(() => { const D = BT.Game.run && BT.Game.run.duel, q = D && BT.Rules.moves(BT.Game.run); return q && q.length ? BT.Game.spot(q[0].r, q[0].c) : null; }); if (p) await tap(p.x, p.y); } else if (flag('impatient') && Math.random() < 0.2) await tap(W * Math.random(), H * Math.random()); await sleep(40); continue; }

    // ---- our turn
    const pg = `${s.run.period}.${s.run.at}`; if (began && pg === stop.split('/')[0]) turns.push(Date.now() - began); began = 0;
    if (stop !== pg + '/fight') { stop = pg + '/fight'; if (flag('reload')) { await reopen(key); over = false; continue; } }
    if (s.run.turn === 3 && !seen.has('t3' + key)) { seen.add('t3' + key); await shot(key + '-turn3'); }
    if (flag('win') && s.run.turn > 1 && !(await page.evaluate(() => !!BT.Game.run.toy))) { await page.evaluate(() => { const D = BT.Game.run.duel; if (D.foe.hp > 1) { D.foe.hp = 1; D.foe.phase = 9; BT.Hud.sync(BT.Game.run); } }); }
    if (flag('peek') && Math.random() < 0.12) { await peek(key); continue; }
    if (await page.evaluate(() => !!BT.UI.tutor.tap)) { const k = 'timmy ' + await page.evaluate(() => BT.UI.tutor.shows.id); if (!seen.has(k)) { seen.add(k); await sleep(500); await shot(k); } await tap(W / 2, H * 0.55); await sleep(120); continue; }      // Timmy waits until somebody has read it
    if (await page.evaluate(() => !!BT.Game.run.toy)) { const q = await page.evaluate(() => { const L = BT.UI.tutor.shows, a = L && L.at; return a ? (a.r !== undefined ? BT.Game.spot(a.r, a.c) : BT.Game.button(a)) : null; }); if (q) await tap(q.x, q.y); await sleep(160); continue; }      // in Kindergarten one does what he says
    const a = await decide(BOT, flag('lose')); if (!a) { await sleep(100); continue; }
    if (a.type === 'place' && flag('impatient') && Math.random() < 0.25) { const p = await page.evaluate((x) => { const l = BT.Rules.moves(BT.Game.run), q = l[Math.floor(x * l.length)]; return BT.Game.spot(q.r, q.c); }, Math.random()); await tap(p.x, p.y); await sleep(60); }      // changes his mind
    if (a.type === 'write') { if (!seen.has('write ' + key)) { seen.add('write ' + key); await sleep(200); await shot('write ' + key); } began = Date.now(); await tap(a.at.x, a.at.y); await sleep(30); continue; }
    if (a.type === 'place') { began = Date.now(); await tap(a.at.x, a.at.y); if (!seen.has('hit' + key) && s.run.turn > 2) { seen.add('hit' + key); await sleep(420); await shot(key + '-playing'); } await sleep(30); continue; }
    if (a.type === 'go' || a.type === 'hold') {
      const k = a.type + ' ' + key; if (!seen.has(k)) { seen.add(k); await sleep(260); await shot('choose ' + k); } began = Date.now(); await tap(a.at.x, a.at.y); if (a.type === 'go' && !seen.has('went ' + key)) { seen.add('went ' + key); for (const ms of [250, 350, 350, 350]) { await sleep(ms); await shot('went ' + key); } } await sleep(30); continue;
    }
    if (a.type !== 'gadget') { notes.push('the bot wants to ' + a.type + ' and nobody has taught its thumb how'); const m = await page.evaluate(() => { const q = BT.Rules.moves(BT.Game.run)[0]; return q ? BT.Game.spot(q.r, q.c) : null; }); if (m) await tap(m.x, m.y); await sleep(200); continue; }
    usedGadgets++; await tap(a.icon.x, a.icon.y);
    await sleep(420); if (!seen.has(a.key)) { seen.add(a.key); await shot(a.key); }
    const u = await look(), go = thing(u, 'ok') || u.buttons.find((q) => !q.off && q.text && q.text.toLowerCase() === (R1[a.id] || '-').toLowerCase()) || button(u, /use it|put it back/i); if (!go && flag('turn') && !seen.has('missed ' + key + a.id)) { seen.add('missed ' + key + a.id); await page.keyboard.press('Escape'); await sleep(200); continue; }      // the phone was turned between looking and tapping: once more
    if (!go) { notes.push('no way to use ' + a.id + ': ' + u.buttons.map((b) => b.text).join(' / ')); await page.keyboard.press('Escape'); await sleep(200); await page.evaluate((id) => { const r = BT.Game.run; if (r.duel && r.duel.charges[id] !== undefined) r.duel.charges[id] = 0; else r.pockets = r.pockets.filter((q) => q !== id); }, a.id); continue; }
    await press(go); await sleep(320); if (a.at || a.drag) { if (!seen.has('aim ' + a.id)) { seen.add('aim ' + a.id); await shot('aim-' + a.id); } if (a.drag) await drag(...a.drag); else await tap(a.at.x, a.at.y); await sleep(200); const v = await look(); if (v.aim) { notes.push('still aiming ' + a.id + ' after ' + JSON.stringify(a)); await tap(W / 2, H * 0.3); await page.evaluate((id) => { const r = BT.Game.run; if (r.duel && r.duel.charges[id] !== undefined) r.duel.charges[id] = 0; else r.pockets = r.pockets.filter((q) => q !== id); }, a.id); } }
  }
  days.push({ day: d + 1, seed: daySeed, result, seconds: Math.round((Date.now() - t0) / 1000), gadgets: usedGadgets }); return result;
}

if (opt('rate')) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: +opt('rate') });
if (flag('trace')) await browser.startTracing(page, { path: opt('trace'), categories: (process.env.CATS || 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-v8.cpu_profiler,blink.user_timing,v8').split(',') });
/* the same sum over and over, so that tools/speed.mjs can tell a slow game from a busy machine */
const pace = flag('trace') ? setInterval(() => page.evaluate(() => { let x = 1; for (let i = 0; i < 1.5e6; i++) x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; performance.mark('pace'); return x; }).catch(() => {}), 1500) : 0;
const t0 = Date.now(); await page.goto(URL0); let firstPaint = 0; for (let i = 0; i < 300; i++) { const s = await look(); if (!s.boot && !s.loading) { firstPaint = Date.now() - t0; break; } await sleep(30); }
R1 = await page.evaluate(() => Object.fromEntries(Object.entries(BT.Rules.TRINKETS).map(([k, t]) => [k, t.name])));
if (opt('speed')) await page.evaluate((v) => BT.UI.setPref('speed', v), +opt('speed'));
await keepTables();
if (flag('twos')) await page.evaluate(() => BT.UI.setPref('twos', true));
if (!flag('first')) await page.evaluate((k) => BT.UI.meta.set(Object.assign({ coached: true, notes: ['all'] }, k && k !== 'backpack' ? { kits: [k], shown: [k] } : {})), opt('kit', ''));      // what it is told to bring, it has
try { for (let d = 0; d < DAYS; d++) { const r = await day(d); console.log('day ' + (d + 1) + ': ' + r); if (r === 'stuck' || Date.now() > END) break; } } catch (e) { problems.push('the bot fell over: ' + (e.stack || e)); await shot('fell-over').catch(() => {}); }
const trouble = await page.evaluate(() => BT.Game.trouble).catch(() => []), end = await page.evaluate(() => BT.Game.debug()).catch(() => ({ turns: {}, doors: [] })), kinds = end.turns;
/* seconds by the clock of the game, from one entry in its diary to the next */
const ways = (D) => { const out = {}; for (let i = 1; i < D.length; i++) { const k = D[i - 1][0] + ' > ' + D[i][0]; (out[k] = out[k] || []).push(+(D[i][1] - D[i - 1][1]).toFixed(2)); } return Object.fromEntries(Object.entries(out).map(([k, a]) => [k, a.length > 1 ? { median: mid(a, 0.5), max: Math.max(...a), n: a.length } : a[0]])); };
const mid = (a, p) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)] : 0);
console.log(JSON.stringify({ view: `${W}x${H}`, bot: BOT, days, titleAfterMs: firstPaint, intoARoomMs: { median: mid(end.doors, 0.5), max: Math.max(0, ...end.doors), n: end.doors.length }, ways: ways(end.diary || []), reloads, ...(leaks.length ? { canvas: leaks, most: await page.evaluate(() => window.__top).catch(() => null) } : {}), tapToTapMs: { median: mid(turns, 0.5), p90: mid(turns, 0.9), n: turns.length }, turnSeconds: Object.fromEntries(Object.entries(kinds).map(([k, a]) => [k, { median: mid(a, 0.5), p90: mid(a, 0.9), max: Math.max(...a), n: a.length }])), frames: timing, notes: [...new Set(notes)].slice(0, 12) }, null, 1));
console.log(shots.length + ' pictures in ' + OUT);
if (flag('peek')) console.log(peeks + ' looks at the map'); const bad = [...errors, ...trouble.map((x) => 'trouble: ' + x), ...problems]; if (bad.length) console.log('\nPROBLEMS (' + bad.length + ')\n' + [...new Set(bad)].slice(0, 25).join('\n'));
if (STATE) { if (days.length >= DAYS) fs.rmSync(STATE, { force: true }); else await context.storageState({ path: STATE }); }
clearInterval(pace); if (flag('trace')) await browser.stopTracing();
await browser.close(); server.close(); process.exit(bad.length ? 1 : 0);

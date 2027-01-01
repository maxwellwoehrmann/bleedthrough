/* The real game in Chrome with a clock that only moves when told to; many fights in one browser. const R = await open({ root, view:[w,h], dpr, calm }); await R.fight({ subject, boss, period, size, give, grade, marks, hearts, seed, kit });
   R.go(secs)  R.snap(label)  R.sheet(out, { cols, wide })  R.ev(fn, arg)  R.close() */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const require = createRequire('/opt/node22/lib/node_modules/'); let chromium; for (const k of [process.env.NODE_PATH + '/', '/']) { try { ({ chromium } = createRequire(k)('playwright')); if (chromium) break; } catch (e) { /* next */ } }
export const ROOT = process.env.ROOT || '/tmp/claude-0/s/605032304377/scratchpad/full/w/films';
export async function open(o = {}) {
  const root = o.root || ROOT, [W, H] = o.view || [414, 794], TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
  const server = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { a.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); a.end(e ? '' : b); }); }); await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: o.dpr || 1, hasTouch: true, isMobile: true, reducedMotion: o.calm ? 'reduce' : 'no-preference' }), bad = []; let page;
  await ctx.addInitScript((real) => {
    delete window.AudioContext; delete window.webkitAudioContext; try { localStorage.clear(); } catch (e) {} if (real) return; let t = 1, id = 0, free = true; const due = new Map(), raf = window.requestAnimationFrame.bind(window), bell = new MessageChannel(), wait = []; window.__now = performance.now.bind(performance); bell.port1.onmessage = () => { const f = wait.shift(); if (f) f(); }; const soon = () => new Promise((ok) => { wait.push(ok); bell.port2.postMessage(0); });
    const run = (dt) => { t += dt; const l = [...due.values()]; due.clear(); l.forEach((f) => { try { f(t); } catch (e) { setTimeout(() => { throw e; }, 0); } }); };
    window.requestAnimationFrame = (f) => { due.set(++id, f); return id; }; window.cancelAnimationFrame = (i) => due.delete(i); performance.now = () => t; const turn = new MessageChannel(); turn.port1.onmessage = () => { if (free) { run(1000 / 60); turn.port2.postMessage(0); } else raf(() => turn.port2.postMessage(0)); }; raf(() => turn.port2.postMessage(0));
    /* the glass itself is only painted while somebody looks (__see): all pictures, a tenth of the work */
    const P = CanvasRenderingContext2D.prototype; for (const k of ['fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText']) { const real = P[k]; P[k] = function (...a) { if (window.__see || window.__all || this.canvas.id !== 'stage') return real.apply(this, a); }; }
    const later = window.setTimeout.bind(window); window.setTimeout = (f, ms, ...a) => later(f, free ? (ms || 0) / 8 : ms, ...a);
    window.__film = { free(v) { free = v; }, async go(secs, step = 1 / 60) { for (let n = Math.max(1, Math.round(secs / step)); n > 0; n--) { run(1000 * step); await soon(); } }, async until(f, most = 1200) { for (let i = 0; i < most; i++) { if (f()) return true; run(1000 / 60); await soon(); } return false; } };
  }, !!o.real);
  const shots = [], dir = fs.mkdtempSync('/tmp/rig-'); let clock = 0;
  const R = {
    get page() { return page; }, W, H, shots, bad, ev: (f, a) => page.evaluate(f, a),
    async fight(q = {}) {
      if (page) await page.close(); page = await ctx.newPage(); page.on('pageerror', (e) => bad.push(String(e.stack || e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(m.text().slice(0, 600)); });
      await page.goto(`http://127.0.0.1:${server.address().port}/${process.env.HASH || ""}`); await page.waitForFunction(() => window.BT && BT.late && BT.late.here && BT.Game && BT.poster.answer, null, { timeout: 40000 });
      await page.evaluate((q) => {
        const R = BT.Rules, make = R.newRun, spec = R.pageSpec; if (q.plain) for (const id in R.SUBJECTS) { R.SUBJECTS[id].twist = null; R.SUBJECTS[id].special = null; } if (q.size) R.pageSpec = (...a) => { const s = spec(...a); return s && Object.assign(s, { rows: q.size, cols: q.size }); }; BT.UI.meta.set({ coached: true, notes: ['all'] });
        const deep = { grout: 0, eddie: 1, corruption: 2 };
        R.newRun = (o) => { const run = make(Object.assign({}, o, { seed: q.seed || 5 }, q.kit ? { kit: q.kit } : {})); run.desk = []; if (q.period > 1) { run.period = q.period; R.unfold(run); } (q.give || []).forEach((id) => { run.trinkets.push(id); run.grades[id] = q.grade || 0; run.tv++; }); (q.pockets || []).forEach((id) => run.pockets.push(id)); (q.marks || []).forEach((id, i) => { run.marks[i] = id; }); if (q.hearts) { run.hearts = q.hearts; run.heartsMax = Math.max(run.heartsMax || 0, q.hearts); }
          const n = run.map.rows[0][0]; if (q.subject) n.foe = q.subject; else if (q.boss) n.foe = run.map.boss; n.kind = q.boss ? 'boss' : R.SUBJECTS[n.foe] && R.SUBJECTS[n.foe].solo ? 'detention' : 'class'; run.map.rows[0] = [n]; R.walk(run, n.id); return run; };
        BT.UI.bring = Object.assign(async () => ({ kit: 'backpack', seed: q.seed || 5 }), { ahead() {} });
      }, q);
      if (q.morph) await page.evaluate(() => { const real = BT.Cine.morphScene; BT.Cine.morphScene = (S, o) => { const m = real(S, o), draw = m.draw; window.__morphAt = () => window.__u === undefined ? -1 : window.__u; m.draw = (g, t, dt, u) => { if (window.__u === undefined) { __film.free(false); window.__morphing = true; } window.__u = u; return draw(g, t, dt, u); }; const end = m.end; m.end = (...a) => { window.__u = 99; return end.apply(m, a); }; return m; }; });
      await page.evaluate(() => BT.poster.go.click());
      await page.waitForFunction(() => { if (window.__morphing) return true; const c = BT.Cine.active; if (c && !window.__morphing && !(BT.Game.debug().onMap)) BT.Cine.skip(); if (BT.Game.debug().listening) document.querySelector('#stage').dispatchEvent(new PointerEvent('pointerdown', { isPrimary: true, clientX: 200, clientY: 300 })); return BT.Game.debug().ready; }, null, { timeout: 50000, polling: 60 });
      if (!o.real) await page.evaluate(() => __film.free(false)); clock = 0;
    },
    async go(secs, step) { await page.evaluate(([s, k]) => __film.go(s, k), [secs, step]); clock += secs; },
    async until(src, most) { return page.evaluate(([s, m]) => __film.until(new Function('return ' + s), m), [src, most]); },
    /* rows: 'XO./...'  soak: '120/..'  kinds: {'r,c': 'bomb'} okinds  lit: make the lines ready */
    async lay(rows, p = {}) {
      await page.evaluate(([rows, p]) => {
        const run = BT.Game.run, D = run.duel, R = BT.Rules, L = rows.split('/'), W = (p.soak || '').split('/'), m0 = L[0].length, n = p.fit ? Math.max(L.length, D.size.rows) : L.length, m = p.fit ? Math.max(m0, D.size.cols) : m0;      /* fit: the page that lies there keeps its size and the rest of it stays empty, for somebody may remember a square of it */
       
        if (n !== D.size.rows || m !== D.size.cols) { const proto = JSON.stringify(D.cells[0]); D.size = { rows: n, cols: m }; D.cells = []; for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) D.cells.push(Object.assign(JSON.parse(proto), { r, c, i: r * m + c, m: null, k: null, id: 0, soak: 0, up: 0, shut: 0, why: null })); }
        if (p.hp) { D.foe.hpMax = Math.max(D.foe.hpMax, p.hp); D.foe.hp = p.hp; }
        D.cells.forEach((c) => { const k = (L[c.r] || '')[c.c], t = k === 'X' || k === 'O' ? k : null; Object.assign(c, { m: t, k: (p.kinds || {})[c.r + ',' + c.c] || null, id: t ? D.nextId++ : 0, at: t ? ++D.seq : 0, soak: +(W[c.r] || '')[c.c] || 0, shut: 0, why: null, up: (p.ups || {})[c.r + ',' + c.c] || 0 }); const s = (p.shut || {})[c.r + ',' + c.c]; if (s) { c.shut = 3; c.why = s; } });
        D.plan = (p.plan || []).map((i) => Math.floor(i / m0) * m + i % m0); D.signs = p.signs || []; D.omen = p.omen || null; D.lit = p.lit === false ? [] : R.step(run).rows('X').map((l) => l.key); D.choosing = false; if (D.lit.length) { D.choosing = true; D.hand = [null]; D.left = 0; } else { D.hand = [p.hand === undefined ? null : p.hand]; D.left = 1; }
        BT.Board.open(run); BT.Hud.sync(run); BT.Hud.ask = !!D.choosing; BT.Light.set(D.choosing ? 'choose' : 'write');
      }, [rows, p]);
    },
    async tap(x, y) { const one = (t) => page.evaluate(([t, x, y]) => document.getElementById('stage').dispatchEvent(new PointerEvent(t, { bubbles: true, isPrimary: true, pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, button: 0 })), [t, x, y]); await one('pointerdown'); await this.go(0.07); await one('pointerup'); },
    async want(bot = 'careful') { return page.evaluate((bot) => { const R = BT.Rules, G = BT.Game, pen = G.debug().tent; let run = G.run; if (!R.turnOf(run)) return null; if (pen && pen.hold) { run = JSON.parse(JSON.stringify(run)); R.place(run, pen.r, pen.c); if (R.turnOf(run) !== 'choose') return { type: 'go', at: G.button('go') }; } const a = R.bots[bot](run); if (a.type === 'gadget' || a.type === 'pocket') { const m = R.moves(run)[0]; return R.turnOf(run) === 'choose' || !m ? { type: 'go', at: G.button('go') } : { type: 'place', at: G.spot(m.r, m.c) }; } return a.type === 'place' ? { type: 'place', at: G.spot(a.r, a.c) } : { type: a.type, at: G.button(a.type) }; }, bot); },
    async ready() { return page.evaluate(() => __film.until(() => BT.Game.debug().ready || !BT.Game.run || !BT.Game.run.duel || BT.Game.run.duel.over)); },
    /* one move of the bot, as a finger would make it */
    async move(a) { a = a || await this.want(); if (!a || !a.at) return false; await this.tap(a.at.x, a.at.y); if (a.type === 'place') { await this.go(0.05); const pen = await page.evaluate(() => BT.Game.debug().tent); if (pen && pen.known && !pen.hold) await this.press('write'); } return a.type; },
    async press(k) { const q = await page.evaluate((k) => BT.Game.button(k), k); if (q) await this.tap(q.x, q.y); return !!q; },
    async snap(label, clip) { if (!o.real) await page.evaluate(async () => { window.__see = true; await __film.go(1 / 60); }); const f = path.join(dir, String(shots.length).padStart(4, '0') + '.png'); await page.screenshot({ path: f, clip: clip || undefined }); if (!o.real) await page.evaluate(() => { window.__see = false; }); shots.push([f, label === undefined ? clock.toFixed(2) : label]); return f; },
    sheet(out, p = {}) { if (!shots.length) return; fs.mkdirSync(path.dirname(out), { recursive: true }); const l = path.join(dir, 'l.json'); fs.writeFileSync(l, JSON.stringify(shots)); execFileSync('python3', ['-c', SHEET, l, out, String(p.wide || 260), String(p.cols || 6), String(p.q || 88)]); shots.length = 0; console.log(out); },
    async close() { const t = page ? await page.evaluate(() => BT.Game.trouble).catch(() => []) : []; [...new Set(bad.concat(t))].slice(0, 12).forEach((s) => console.log('PROBLEM ' + s)); fs.rmSync(dir, { recursive: true, force: true }); await browser.close(); server.close(); },
  };
  return R;
}
const SHEET = `
import json,sys
from PIL import Image,ImageDraw
L=json.load(open(sys.argv[1])); w=int(sys.argv[3]); cols=int(sys.argv[4]); ims=[]
for f,s in L:
    im=Image.open(f).convert('RGB'); h=round(im.height*w/im.width); im=im if im.width==w else im.resize((w,h),Image.LANCZOS); q=Image.new('RGB',(w,h+13),(0,0,0)); q.paste(im,(0,13)); ImageDraw.Draw(q).text((3,1),str(s),fill=(255,220,60)); ims.append(q)
H=max(i.height for i in ims); n=(len(ims)+cols-1)//cols; S=Image.new('RGB',(min(cols,len(ims))*(w+4),n*(H+4)),(70,70,70))
for i,im in enumerate(ims): S.paste(im,((i%cols)*(w+4),(i//cols)*(H+4)))
S.save(sys.argv[2],quality=int(sys.argv[5]))`;

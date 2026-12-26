/* Ears: hangs a microphone on any run of tools/play.mjs and writes down what the game really sent to the speakers.
 *
 *   EARS=/tmp/ears/class node --import ./tools/audio/ears.mjs tools/play.mjs --subject history --minutes 2 --watch
 *     -> /tmp/ears/class.wav    4 channels: left, right (what a listener gets), the music alone, the effects alone
 *        /tmp/ears/class.json   every call to BT.Audio and every event of the rules, in seconds of that recording
 *   python3 tools/audio/hear.py /tmp/ears/class --png /tmp/ears      reads both and judges
 *
 *   EARS_SEE=1                 also paint. Without it the canvas stays white, so that a slow computer keeps the game's real tempo
 *
 * The recording runs on the audio thread, so a busy computer makes it slower, not patchy. `play.mjs` itself is not touched.
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), OUT = process.env.EARS || '/tmp/ears/take', launch = chromium.launch.bind(chromium);
fs.mkdirSync(path.dirname(OUT), { recursive: true });

/* runs in the page before anything else does */
export function ears(blind) {
  if (blind) for (const k of ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'drawImage', 'fillText', 'strokeText', 'clip']) CanvasRenderingContext2D.prototype[k] = () => {};
  const E = (window.__ears = { log: [], chunks: [], frames: 0, sr: 0, t0: 0, lost: 0 }), now = () => { const c = window.BT && BT.Audio && BT.Audio._ && BT.Audio._.S.ctx; return c ? c.currentTime : 0; };
  const note = (what, a) => { if (E.log.length < 60000) E.log.push([+now().toFixed(4), what, a]); };
  const WORK = `registerProcessor('ears',class extends AudioWorkletProcessor{constructor(){super();this.n=0;this.b=new Int16Array(4*4096);}process(I){const f=(k,c)=>I[k]&&I[k][c],N=128;if(!this.go){this.go=1;this.port.postMessage({t0:currentTime});}
    const oL=f(0,0),oR=f(0,1)||oL,mL=f(1,0),mR=f(1,1)||mL,sL=f(2,0),sR=f(2,1)||sL,q=(x)=>Math.max(-32768,Math.min(32767,Math.round(x*32767)));
    for(let i=0;i<N;i++){const j=this.n*4;this.b[j]=oL?q(oL[i]):0;this.b[j+1]=oR?q(oR[i]):0;this.b[j+2]=mL?q((mL[i]+mR[i])/2):0;this.b[j+3]=sL?q((sL[i]+sR[i])/2):0;if(++this.n===4096){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Int16Array(4*4096);this.n=0;}}return true;}});`;
  const hang = async (g) => {
    if (E.g === g) return; const again = !!E.g; E.g = g; const c = g.ctx; await c.audioWorklet.addModule(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })));
    const w = new AudioWorkletNode(c, 'ears', { numberOfInputs: 3, numberOfOutputs: 1 }); w.port.onmessage = (e) => { if (e.data.t0 != null) { if (!again) E.t0 = e.data.t0; return; } E.chunks.push(e.data); E.frames += 4096; };
    g.out.connect(w, 0, 0); g.musicVol.connect(w, 0, 1); g.sfxVol.connect(w, 0, 2); w.connect(c.destination); E.sr = c.sampleRate; if (again) note('NEW CONTEXT', 0);
  };
  const wrap = (o, k, f) => { const real = o[k]; if (typeof real !== 'function') return; o[k] = new Proxy(real, { apply(fn, me, a) { try { f(a); } catch (e) { note('ears tripped', '' + e); } return Reflect.apply(fn, me, a); } }); }; // what hangs on a function stays on it
  addEventListener('DOMContentLoaded', function begin() {
    if (!(window.BT && BT.Audio && BT.Audio._ && (!BT.late || BT.late.here))) { setTimeout(begin, 30); return; } const A = BT.Audio, S = A._.S; let song = null, was = {};
    wrap(A, 'sfx', ([id, o]) => { note('sfx', Object.assign({ id, takes: A._.Parts.ready(S, id) }, o)); });
    { let was = [-1, 0, 0]; wrap(A, 'lit', ([n = 0, load = 0, held = 0]) => { if (n !== was[0] || held !== was[2] || Math.abs(load - was[1]) > 0.1) { was = [n, load, held]; note('lit', [n, +(+load).toFixed(2), held]); } }); } wrap(A, 'stinger', ([id]) => note('sting', id)); wrap(A, 'music', ([id, o]) => note('music', [id, o && o.fade])); wrap(A, 'intensity', ([x]) => { if (x != null) note('intensity', +(+x).toFixed(3)); }); wrap(A, 'duck', (a) => note('duck', a)); wrap(A, 'hum', ([id, o]) => { if (!(o && o.ready)) note('hum', id || null); }); wrap(A, 'hold', ([id, o]) => note('hold', Object.assign({ id }, o))); wrap(A, 'dread', ([on]) => note('dread', !!on)); wrap(A, 'preload', ([id]) => note('preload', id));
    if (BT.Board) wrap(BT.Board, 'play', ([e]) => note('rule', { t: e.t, src: e.src, who: e.who, step: e.step, tier: e.tier, damage: e.damage, ink: e.ink, press: e.press, lines: e.lines && e.lines.length, tally: e.tally && e.tally.length, stage: e.stage, left: e.left }));
    if (BT.Cine) for (const k of ['turnPage', 'morphScene', 'hallway', 'bossDown', 'victory', 'expelled', 'pageWipe']) if (BT.Cine[k]) wrap(BT.Cine, k, () => note('scene', k));
    setInterval(() => { if (S.graph && S.ctx) hang(S.graph).catch((e) => note('ears failed', '' + e)); S.slow = 0; /* a busy computer is not a slow phone: keep all voices */ const id = A.now(); if (id !== song) { song = id; note('playing', id); }
      if (!S.graph) return; const s = A.stats(); for (const k of ['missed', 'late', 'stolen', 'tier', 'resets']) if (s[k] !== was[k]) { if (was[k] != null || s[k]) note(k, s[k]); was[k] = s[k]; } }, 25);
    setInterval(() => { if (S.graph) { const s = A.stats(); note('stats', { voices: s.voices, robbed: s.robbed, pending: s.pending, mb: s.mb, pace: s.pace, bar: A.beat().bar }); } }, 1000);
  });
}

async function save(page) {
  const info = await page.evaluate(() => ({ n: __ears.frames, sr: __ears.sr, t0: __ears.t0, log: __ears.log, chunks: __ears.chunks.length })).catch(() => null); if (!info || !info.n) { console.log('ears: heard nothing'); return; }
  const size = info.n * 8, fd = fs.openSync(OUT + '.wav', 'w'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + size, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(4, 22); h.writeUInt32LE(info.sr, 24); h.writeUInt32LE(info.sr * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(size, 40); fs.writeSync(fd, h);
  for (let p = 0; p < info.chunks; p += 150) { const s = await page.evaluate(([a, b]) => { let r = ''; for (const c of __ears.chunks.slice(a, b)) { const u = new Uint8Array(c.buffer); r += String.fromCharCode.apply(null, u); } return btoa(r); }, [p, p + 150]); fs.writeSync(fd, Buffer.from(s, 'base64')); }
  fs.closeSync(fd); fs.writeFileSync(OUT + '.json', JSON.stringify({ sr: info.sr, secs: info.n / info.sr, log: info.log.map(([t, k, a]) => [+(t - info.t0).toFixed(4), k, a]) })); console.log(`ears: ${(info.n / info.sr).toFixed(0)} s, ${info.log.length} events in ${OUT}.wav and .json`);
}
chromium.launch = async (...a) => {
  const browser = await launch(...a), ctx = browser.newContext.bind(browser), close = browser.close.bind(browser);
  browser.newContext = async (...b) => { const c = await ctx(...b); await c.addInitScript(ears, !process.env.EARS_SEE); return c; };
  browser.close = async () => { for (const c of browser.contexts()) for (const p of c.pages()) await save(p).catch((e) => console.log('ears: ' + e)); return close(); };
  return browser;
};

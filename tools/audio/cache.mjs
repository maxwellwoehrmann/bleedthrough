/* Computing instruments is nearly everything a render has to do, and they are the same every time. So what a Bank in a page has finished is kept on disk for the next
 * render, whoever asks for it: twenty seconds of music in four seconds instead of thirty. Used by render.mjs, replay.mjs and load.mjs.
 *
 *   import { remember } from './cache.mjs';  const seen = await remember(page, SRC);  ...  seen()  ->  'zones: 812 from disk, 3 made'
 *
 * The files lie in $ZONES, or in the temporary folder of this computer. Their names begin with a fingerprint of instruments.js (effects: of sfx.js as well), so a change in
 * there makes new ones by itself; old ones may be deleted at any time. ZONES=off does without.
 */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto';

export async function remember(page, SRC) {
  if (process.env.ZONES === 'off') return () => 'zones: nothing kept'; const DIR = process.env.ZONES || path.join(os.tmpdir(), 'bleedthrough-zones'), print = (...f) => crypto.createHash('md5').update(f.map((x) => path.join(SRC, x)).filter((x) => fs.existsSync(x)).map((x) => fs.readFileSync(x)).join('')).digest('hex').slice(0, 10); let hit = 0, made = 0;
  const ink = print('instruments.js'), all = print('instruments.js', 'sfx.js', '../gfx/strike-sound.js'); for (const k of [ink, all]) fs.mkdirSync(path.join(DIR, k), { recursive: true });
  const file = (k) => path.join(DIR, /^(sfx|tick|chainhit)\|/.test(k) ? all : ink, encodeURIComponent(k)), open = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  await page.route('http://zones.local/**', (r) => {
    const q = r.request(), f = file(new URL(q.url()).searchParams.get('k')); if (q.method() === 'POST') { made++; const t = f + '.' + process.pid; fs.writeFileSync(t, q.postDataBuffer()); fs.renameSync(t, f); return r.fulfill({ status: 200, headers: open, body: '' }); } // written aside first: others may be reading
    let b = null; if (q.method() === 'GET') try { b = fs.readFileSync(f); hit++; } catch (e) { /* nobody has made it yet */ } return r.fulfill({ status: 200, headers: open, body: b || '' });
  });
  await page.evaluate(() => {
    const B = BT.Audio._.Bank.prototype, { enqueue, done } = B, url = (z) => 'http://zones.local/z?k=' + encodeURIComponent(z.key), LONG = 1e9;
    /* [length of the head, head as JSON, samples]. raw: impulse responses, floats; everything else 16 bit */
    const wrap = (z, r, need) => { const head = new TextEncoder().encode(JSON.stringify({ c: r.ch.length, n: r.ch[0].length, raw: !!r.raw, k: r.k, sr: r.sr, loop: r.loop, sus: r.sus, cut: r.cut, need })), o = 4 + head.length + ((4 - (head.length % 4)) % 4), w = r.raw ? 4 : 2, u = new Uint8Array(o + r.ch.length * r.ch[0].length * w); new DataView(u.buffer).setUint32(0, head.length, true); u.set(head, 4); r.ch.forEach((c, i) => u.set(new Uint8Array(c.buffer, c.byteOffset, c.length * w), o + i * c.length * w)); return u; };
    const unwrap = (b) => { const l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), o = 4 + l + ((4 - (l % 4)) % 4), T = h.raw ? Float32Array : Int16Array, w = h.raw ? 4 : 2; h.ch = Array.from({ length: h.c }, (_, i) => new T(b.slice(o + i * h.n * w, o + (i + 1) * h.n * w))); h.ms = 0; return h; };
    B.enqueue = function (z) {
      const need = z.job.need || LONG; if (z.asked === need) return enqueue.call(this, z); if (!z.promise || z.settled) { z.settled = false; z.promise = new Promise((r) => { z.settle = () => { z.settled = true; r(z); }; }); } z.queued = true; z.job.z = z;
      fetch(url(z)).then((r) => r.arrayBuffer()).then((b) => { z.asked = z.job.need || LONG; const h = b.byteLength > 8 && unwrap(b); if (!h || (h.cut && h.need < z.asked - 0.02)) return enqueue.call(this, z); z.queued = false; z.kept = true; if (h.cut) z.job.need = h.need; done.call(this, z.job, h); }).catch(() => enqueue.call(this, z));
    };
    B.done = function (job, r) { const z = job.z; if (z && !z.kept && !r.err && r.ch) fetch(url(z), { method: 'POST', body: wrap(z, r, job.need || LONG) }).catch(() => {}); if (z) z.kept = false; return done.call(this, job, r); };
  });
  return () => `zones: ${hit} from disk, ${made} made`;
}

/* Would anybody hum this on the way home? Takes the notes a track is supposed to sing and looks for them in a finished render, as a small loudspeaker plays it.
 *   node tools/audio/render.mjs song class --intensity .28 --out /tmp/a
 *   node tools/audio/hum.mjs class hum /tmp/a/class.wav --from 26 --bars 8 --intensity .28 [--shift 4.44]
 * Two numbers. How much of everything between 350 and 3500 Hz belongs to the tune (under -7 dB it is one of many), and in how many of its notes the tune is the
 * loudest pitch there is (under 60% people hum something else). Notes shorter than 0.15 s are left out: nobody can hum those, so if few are left, that is the answer.
 * --from is the bar the render has at its beginning plus the one you want to look at; --shift moves the notes against the file, in seconds, to compare with an older take.
 */
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/audio'), argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : +argv.splice(i, 2)[1]; };
const from = opt('from', 0), bars = opt('bars', 8), I = opt('intensity', 0.5), shift = opt('shift', 0), [song, track, ...files] = argv;
for (const f of ['instruments.js', 'music.js', `songs/${song}.js`]) require(path.join(dir, f)); const BT = globalThis.BT, P = BT.AudioParts, D = { sr: 44100 }; P.toolkit(D); P.instruments(D);
const C = P.compile(BT.Songs[song], song, D.defs), notes = []; let t = 0.05; for (let i = 0; i < from + bars; i++) { const B = C.bars[i], L = B.beats * 60 / B.bpm, v = i >= from && (B.parts[track] || []).filter((q) => q.th <= I).pop(); if (v) for (const e of v.ev) if (e.d * L > 0.15) notes.push([t + e.t * L, t + (e.t + e.d) * L, D.mtof(Math.max(...e.n))]); t += L; }
if (!notes.length) { console.log('nothing here is long enough to be hummed'); process.exit(); }
const N = 32768, fft = (re, im) => { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } } for (let l = 2; l <= N; l <<= 1) { const a = -2 * Math.PI / l; for (let k = 0; k < l / 2; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < N; i += l) { const j = i + l / 2, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } } } };
for (const f of files) {
  const b = fs.readFileSync(f), sr = b.readUInt32LE(24), ch = b.readUInt16LE(22), share = []; let top = 0;
  for (const [s, e, hz] of notes) {
    const a = Math.floor((s + shift + 0.03) * sr), n = Math.min(N, Math.floor((Math.min(e, s + 0.5) + shift) * sr) - a), re = new Float64Array(N), im = new Float64Array(N); if (a < 0 || 44 + (a + n) * ch * 2 > b.length) continue; for (let i = 0; i < n; i++) re[i] = (b.readInt16LE(44 + (a + i) * ch * 2) + b.readInt16LE(44 + ((a + i) * ch + 1) * 2)) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); fft(re, im);
    let f0 = hz, all = 0, own = 0, best = 0, at = 0; while (f0 < 350) f0 *= 2; for (let k = Math.ceil(350 * N / sr); k < 3500 * N / sr; k++) { const q = k * sr / N, p = (re[k] * re[k] + im[k] * im[k]) / (1 + Math.pow(400 / q, 8)); all += p; if ([1, 2, 3, 4].some((h) => Math.abs(q - f0 * h) < Math.max(6, f0 * h * 0.02))) own += p; if (q < 1400 && p > best) { best = p; at = q; } }
    share.push(10 * Math.log10(own / all)); const c = 1200 * Math.log2(at / f0); if (Math.abs(c - 1200 * Math.round(c / 1200)) < 60) top++;
  }
  console.log(`${path.basename(path.dirname(f))}/${path.basename(f)}: ${share.length} notes, the tune is ${(share.reduce((x, y) => x + y, 0) / share.length).toFixed(1)} dB of what is there and the loudest pitch in ${Math.round(100 * top / share.length)}%`);
}

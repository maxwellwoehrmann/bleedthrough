/* Renders every instrument zone in node (no browser) and checks tuning, level, loop seams, clicks and cost.
 * Checked as rendered, at the instrument's own rate; the MB are what the bank keeps after packing, and in how many zones of which rate.
 *   node tools/audio/check_instruments.mjs                 whole band, one line each
 *   node tools/audio/check_instruments.mjs --wav out/ piano mute rock     also writes a WAV per instrument
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
require(path.join(here, '../../src/audio/instruments.js'));
const BT = globalThis.BT, P = BT.AudioParts, shops = {}, shop = (sr) => { if (!shops[sr]) { const D = (shops[sr] = { sr }); P.toolkit(D); P.instruments(D); } return shops[sr]; }, D = shop(44100);
const args = process.argv.slice(2); let wav = null; const wi = args.indexOf('--wav'); if (wi >= 0) { wav = args[wi + 1]; args.splice(wi, 2); fs.mkdirSync(wav, { recursive: true }); }
const ids = args.length ? args : Object.keys(D.defs);

export function writeWav(file, L, R, sr = 44100) {
  const n = L.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  const q = (x) => Math.max(-32768, Math.min(32767, Math.round(x * 32767))); for (let i = 0; i < n; i++) { b.writeInt16LE(q(L[i]), 44 + i * 4); b.writeInt16LE(q(R[i]), 46 + i * 4); } fs.writeFileSync(file, b);
}
/* strongest lag of the normalised autocorrelation near the expected period, refined */
function cents(x, f, sr) {
  const s = Math.round(0.12 * sr), n = Math.min(x.length - s - 2000, 12000); if (n < 3000) return NaN;
  const P = sr / f, m = Math.max(1, Math.min(24, Math.round(Math.min(n / 3, 3000) / P))); let best = -1, bl = 0; const v = [];
  const lo = Math.floor(P * m * 0.985), hi = Math.ceil(P * m * 1.015);
  for (let l = lo; l <= hi; l++) { let a = 0, b = 0, c = 0; for (let i = 0; i < n - hi; i++) { const p = x[s + i], q = x[s + i + l]; a += p * q; b += p * p; c += q * q; } const r = a / Math.sqrt(b * c || 1); v[l] = r; if (r > best) { best = r; bl = l; } }
  if (best < 0.3) return NaN; const a = v[bl - 1] ?? best, c = v[bl + 1] ?? best, d = 0.5 * (a - c) / (a - 2 * best + c || 1); return -1200 * Math.log2((bl + d) / (P * m));
}
let total = 0;
for (const id of ids) {
  const d = D.defs[id]; if (!d) { console.log('?? ' + id); continue; } const zones = []; const t0 = performance.now(); let bytes = 0; const flags = [], rates = {};
  const notes = d.kit ? Object.keys(d.kit) : Array.from({ length: Math.floor((d.hi - d.lo) / d.step) + 1 }, (_, i) => d.lo + i * d.step);
  let worst = 0, pmax = 0, longest = 0;
  for (const n of notes) { const V = d.kit ? (d.kit[n].vel || [1]).length : d.vel.length, Q = d.kit ? d.kit[n].rr || 1 : d.rr;
    for (let v = 0; v < V; v++) for (let q = 0; q < Q; q++) {
      const E = shop(D.native(id, n)), t1 = performance.now(), z = E.renderZone(id, n, v, q), k = E.pack(z); longest = Math.max(longest, performance.now() - t1);
      const c0 = z.ch[0]; bytes += k.ch.length * k.n * 2; rates[k.sr] = (rates[k.sr] || 0) + 1; if (k.ch.some((c) => c.some((x) => x !== x))) flags.push(`${n}/${v} pack`); const p = D.peak(z.ch); pmax = Math.max(pmax, p);
      if (!Number.isFinite(p) || p === 0) flags.push(`${n}/${v} SILENT-OR-NAN`);
      if (!z.loop) { const e = Math.abs(c0[c0.length - 1]); if (e > 0.004) flags.push(`${n}/${v} tail ${e.toFixed(3)}`); }
      else { const [a, b] = z.loop; for (const c of z.ch) { const j = Math.abs(c[a] - c[b - 1]); let m = 0; for (let i = a; i < Math.min(b - 1, a + 3000); i++) m = Math.max(m, Math.abs(c[i + 1] - c[i])); if (j > m * 1.3 + 0.002) flags.push(`${n}/${v} seam ${j.toFixed(3)} vs ${m.toFixed(3)}`); } }
      if (!d.kit && v === V - 1 && !q) { const ct = cents(c0, D.mtof(n), E.sr); if (Math.abs(ct) > Math.abs(worst)) worst = ct; if (Math.abs(ct) > 9) flags.push(`${n} ${ct.toFixed(0)}c`); }
      zones.push([n, v, q, z, E.sr]);
    } }
  const ms = performance.now() - t0; total += ms;
  console.log(`${id.padEnd(11)} zones ${String(zones.length).padStart(3)}  ${ms.toFixed(0).padStart(5)} ms (max ${longest.toFixed(0)})  ${(bytes / 1e6).toFixed(1).padStart(5)} MB  peak ${pmax.toFixed(2)}  tune ${worst.toFixed(1).padStart(5)}c  ${Object.entries(rates).map(([r, c]) => c + 'x' + Math.round(r / 1000) + 'k').join(' ')}  ${flags.slice(0, 6).join('; ')}${flags.length > 6 ? ' +' + (flags.length - 6) : ''}`);
  if (wav) { const gap = Math.round(0.12 * D.sr), even = (c, sr) => { if (sr === D.sr) return c; const y = new Float32Array(Math.floor(c.length * D.sr / sr)); for (let i = 0; i < y.length; i++) { const q = i * sr / D.sr, k = q | 0; y[i] = c[k] + ((c[k + 1] || 0) - c[k]) * (q - k); } return y; }, parts = zones.map((z) => z[3].ch.map((c) => even(c, z[4]))), n = parts.reduce((s, c) => s + Math.min(c[0].length, D.sr * 2) + gap, 0), L = new Float32Array(n), R = new Float32Array(n); let p = 0; for (const c of parts) { const m = Math.min(c[0].length, D.sr * 2), rc = c[1] || c[0]; for (let i = 0; i < m; i++) { L[p + i] = c[0][i] * 0.7; R[p + i] = rc[i] * 0.7; } p += m + gap; } writeWav(path.join(wav, id + '.wav'), L, R); }
}
console.log('total', (total / 1000).toFixed(1), 's of single-thread rendering');

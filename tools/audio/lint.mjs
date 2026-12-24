/* Proofreads a song without playing it: parse errors, ranges, bar counts and harmony.
 *   node tools/audio/lint.mjs title [--notes track] [--chords] [--crowd 1]
 * --crowd X: how many notes a second each part plays in each section at intensity X, the busiest first. Over 60 in all is a wall
 * Harmony check: a written note held for a beat or more (or landing on a beat and staying) that makes a
 * minor ninth with a chord tone is reported: a half step above one for melodies, a half step under one
 * for notes below D3. Rubs on purpose are fine; rubs by accident are not.
 */
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/audio');
for (const f of ['instruments.js', 'music.js']) require(path.join(dir, f)); const BT = globalThis.BT, P = BT.AudioParts, D = { sr: 44100 }; P.toolkit(D); P.instruments(D);
const a = process.argv.slice(2), ids = a.filter((x, i) => !x.startsWith('--') && a[i - 1] !== '--notes' && a[i - 1] !== '--crowd'), show = a.includes('--notes') ? a[a.indexOf('--notes') + 1] : null;
const all = ids.length ? ids : fs.readdirSync(path.join(dir, 'songs')).map((f) => f.replace('.js', ''));
for (const id of all) {
  require(path.join(dir, 'songs', id + '.js')); const s = BT.Songs[id], C = P.compile(s, id, D.defs), N = C.bars.length, secs = P.songSeconds(C, 0, N);
  console.log(`${id}: ${N} bars, ${secs.toFixed(0)}s, loops to bar ${C.loopTo} (${N - C.loopTo} bars before repeating), ${Object.keys(C.tracks).length} tracks`);
  for (const [k, d] of Object.entries(Object.assign({}, P.STING, s.sting))) for (const q of d.play) try { P.parsePat(q[1]); if (!D.defs[q[0]]) throw new Error('no instrument ' + q[0]); } catch (e) { console.log(`  ! sting ${k}: ${e.message}`); } if (s.count && !Object.values(C.tracks).some((t) => t.inst === s.count)) console.log('  ! count: nobody plays the ' + s.count);
  for (const p of C.problems) console.log('  ! ' + p); const seen = new Set();
  C.bars.forEach((B, b) => { for (const [tn, vs] of Object.entries(B.parts)) { const tr = C.tracks[tn]; if (tr.kit) continue; for (const v of vs) for (const e of v.ev) { const beats = e.d * B.beats; for (const n of e.n) {
    if (e.tok && /^(x|n)/.test(e.tok)) continue; const rel = (((n - e.ch.root) % 12) + 12) % 12, tones = Object.values(e.ch.d).map((x) => x % 12); if (tones.includes(rel)) continue; const rub = tones.includes((rel + (n < 50 ? 1 : 11)) % 12), strong = Math.abs((e.t * B.beats) % 1) < 0.01;
    if (rub && (beats >= 1 || (beats >= 0.75 && strong))) seen.add(`${B.sn} bar ${B.i + 1} beat ${(e.t * B.beats + 1).toFixed(2)} ${tn}: ${P.nameOf(n)} (${beats.toFixed(2)} beats) rubs against ${e.ch.sym}`); } } } });
  for (const x of seen) console.log('  ~ ' + x);
  if (a.includes('--chords')) { let l = ''; C.bars.forEach((B) => { if (!B.i) l += `\n  ${B.sn}: `; l += B.chords.map((c) => c.ch.sym).join(' ') + ' | '; }); console.log(l); }
  if (a.includes('--crowd')) {
    const x = +a[a.indexOf('--crowd') + 1], secs = []; let q; C.bars.forEach((B) => { if (!B.i) secs.push((q = { sn: B.sn, s: 0, t: {} })); q.s += B.beats * 60 / B.bpm; for (const [tn, vs] of Object.entries(B.parts)) { const tr = C.tracks[tn], v = vs.filter((k) => x >= k.th).pop(); if (v && x >= (tr.in || 0) && x <= (tr.out == null ? 1 : tr.out)) q.t[tn] = (q.t[tn] || 0) + v.ev.reduce((n, e) => n + (e.voice ? 1 : e.n.length), 0); } });
    for (const { sn, s, t } of secs) { const l = Object.entries(t).filter((e) => e[1]).sort((p, r) => r[1] - p[1]), sum = l.reduce((n, e) => n + e[1], 0) / s; console.log(`  ${sn.padEnd(8)} ${sum.toFixed(0).padStart(3)}/s${sum > 60 ? ' !' : '  '} ` + l.map(([k, n]) => k + ' ' + (n / s).toFixed(1)).join('  ')); }
  }
  if (show) C.bars.forEach((B, b) => { const vs = B.parts[show]; if (vs) console.log(`  ${String(b).padStart(3)} ${B.sn}.${B.i + 1} [${B.chords.map((c) => c.ch.sym).join(' ')}] ` + vs.map((v) => (vs.length > 1 ? `@${v.th}: ` : '') + v.ev.map((e) => `${(e.t * B.beats + 1).toFixed(2)}:${e.voice || e.n.map(P.nameOf).join('+')}`).join(' ')).join('  //  ')); });
}

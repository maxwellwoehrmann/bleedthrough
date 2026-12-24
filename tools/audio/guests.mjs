/* Whoever waits at the top of the map hums his tune through the wall (A.hum). Lays the phrase of every boss (song.theme) over a song, at every bar where it could begin,
 * without playing it.
 *   node tools/audio/guests.mjs [--over map,hall] [--from myth,art] [--show]
 * For each pair: how many notes in a hundred had to give way to the chords (moved), how many in a hundred still rub after that (rub: a half step above a
 * chord tone or under its root or major third, held for a beat or more; the flat nine of a dominant does not count), how much of the shape survives (shape: up, down and same between neighbours), and the same for the
 * bar the game would really choose. Then the span on a small loudspeaker. --show prints the notes over the first bars of the first song.
 */
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const require = createRequire(import.meta.url), dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/audio');
for (const f of ['instruments.js', 'music.js']) require(path.join(dir, f)); const BT = globalThis.BT, P = BT.AudioParts, D = { sr: 44100 }; P.toolkit(D); P.instruments(D);
const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i < 0 ? null : a[i + 1].split(','); }, files = fs.readdirSync(path.join(dir, 'songs')).map((f) => f.replace('.js', '')); for (const f of files) require(path.join(dir, 'songs', f + '.js'));
const over = opt('over') || ['map', 'hall'].filter((f) => files.includes(f)), from = opt('from') || files.filter((f) => /^boss_/.test(f)).map((f) => f.slice(5)); let bad = 0;
const chordsOf = (C, start) => (b) => { let i = start, x = b; for (;;) { const B = C.bars[i]; if (x < B.beats - 1e-6) { let c = B.chords[0].ch; for (const k of B.chords) if (k.at * B.beats <= x + 1e-6) c = k.ch; return c; } x -= B.beats; i = i + 1 < C.bars.length ? i + 1 : C.loopTo; } };
const rubs = (ns, at) => ns.filter((n) => { if (n.d < 1) return false; const ch = at(n.b + 0.01), rel = (((n.m - ch.root) % 12) + 12) % 12, t = Object.values(ch.d).map((x) => x % 12), dom = ch.d[3] === 4 && ch.d[7] === 10; if (t.includes(rel) || (n.m - ch.bass) % 12 === 0) return false; return (t.includes((rel + 11) % 12) && !(rel === 1 && dom)) || rel === 11 || (rel === 3 && t.includes(4)); }).length;
const sign = (x) => Math.sign(x), pc = (x) => String(Math.round(100 * x)).padStart(3);
for (const s of over) {
  const C = P.compile(BT.Songs[s], s, D.defs); console.log(`\n${s} (${BT.Songs[s].key}, ${BT.Songs[s].bpm}), ${C.bars.length} bars to begin in        all bars: moved  rub  shape   chosen of two: moved  rub  shape   lies`);
  for (const id of from) {
    const G = P.themeOf(id); if (!G) { console.log(`  ! ${id}: no phrase`); bad++; continue; } const d = D.defs[G.inst]; if (!d) { console.log(`  ! ${id}: no instrument ${G.inst}`); bad++; continue; }
    const row = []; let lo = 200, hi = 0; C.bars.forEach((B, i) => { const at = chordsOf(C, i), f = P.themeFit(G, C.key, at, d); let same = 0; f.notes.forEach((n, k) => { lo = Math.min(lo, n.m); hi = Math.max(hi, n.m); if (k && sign(n.m - f.notes[k - 1].m) === sign(G.notes[k].m - G.notes[k - 1].m)) same++; }); row.push({ moved: f.moved / G.notes.length, rub: rubs(f.notes, at) / G.notes.length, shape: same / (G.notes.length - 1), cost: f.cost }); });
    const mean = (l, k) => l.reduce((x, r) => x + r[k], 0) / l.length, pick = row.map((r, i) => { const n = row[i + 1 < row.length ? i + 1 : C.loopTo]; return n.cost + 0.06 < r.cost ? n : r; });
    const wide = lo < d.lo - 4 || hi > d.hi + 4; if (wide) bad++; console.log(`  ${id.padEnd(12)} ${String(G.notes.length).padStart(2)} notes in ${G.bars} bars                ${pc(mean(row, 'moved'))}  ${pc(mean(row, 'rub'))}   ${pc(mean(row, 'shape'))}                    ${pc(mean(pick, 'moved'))}  ${pc(mean(pick, 'rub'))}   ${pc(mean(pick, 'shape'))}   ${P.nameOf(lo)}-${P.nameOf(hi)}${wide ? ' ! out of range for ' + G.inst : ''}`);
    if (a.includes('--show') && s === over[0]) { const at = chordsOf(C, C.loopTo), f = P.themeFit(G, C.key, at, d); let l = '      '; f.notes.forEach((n, k) => { if (!k || Math.floor(n.b / 4) !== Math.floor(f.notes[k - 1].b / 4)) l += `| [${at(Math.floor(n.b / 4) * 4).sym}] `; l += P.nameOf(n.m) + ' '; }); console.log(l); }
  }
}
console.log(bad ? `\n${bad} to look at` : '\nall in range');

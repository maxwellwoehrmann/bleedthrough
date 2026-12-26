/* icons.js: pictures of the things one can own (src/gfx/icons*.js) WITHOUT a browser (Canvas2D on libcairo, see canvas.js). A second or two.
     bun tools/soft/icons.js out.png toffee gum fork          these (or toffee,gum,fork)
     bun tools/soft/icons.js out.png --file icons-f           every picture that file adds (--from is the same). Both together: the file first, then the others
        --looks color:96,color:44,night:34,ink:44     what stands next to each other, look:size. Looks: color, ink (on paper), night (asleep in the strip), dusk (can be tapped), spent, sil (black shape), blur (eyes half closed)
        --big 200      only large, for looking at a detail; with --ink the edition in black and white
        --blur 3       the whole sheet with your eyes half closed
        --cols 3   --dpr 2   --bare (no names)   --bg '#rrggbb'   --boil 0..2
   Sizes are what Icons.draw gets: the 64 unit box. The strip draws at 42, the case and the shop bigger. */
import { world, font, Canvas } from './canvas.js'; import fs from 'node:fs'; import path from 'node:path';
const FLAGS = ['bare', 'ink'], A = process.argv.slice(2), OUT = path.resolve(A[0]), opt = {}, ids = []; for (let i = 1; i < A.length; i++) { const k = A[i].replace(/^--/, ''); if (k === A[i]) ids.push(...k.split(',').filter(Boolean)); else opt[k] = FLAGS.includes(k) ? true : A[++i]; }
const SITE = path.resolve(import.meta.dir, '../..') + '/', D = +(opt.dpr || 2); world(390, 844, D); font('Pencil', SITE + 'assets/fonts/im-fell-double-pica-latin-400-normal.woff2'); if (!globalThis.location) globalThis.location = { search: '' };
const src = (f) => fs.readFileSync(SITE + 'src/' + f + '.js', 'utf8'), load = (f) => (0, eval)(src(f) + '\n//# sourceURL=' + f + '.js'); ['core/util', 'gfx/ink', 'gfx/icons'].forEach(load);
const pic = Object.getPrototypeOf(new Canvas(1, 1).getContext()); pic.createPattern = () => ({ setTransform() {}, stops: ['#cfc4ae'] });      // the engraving of the ink edition is a flat tone here
const of = {}; for (const f of fs.readdirSync(SITE + 'src/gfx').filter((q) => /^icons-\w+\.js$/.test(q)).sort()) { const had = new Set(Object.keys(BT.IconArt || {})); try { load('gfx/' + f.slice(0, -3)); } catch (e) { console.log('LOAD ' + f, e.message); } of[f.slice(0, -3)] = Object.keys(BT.IconArt || {}).filter((id) => !had.has(id)); }
const file = opt.file || opt.from, list = (file ? of[file.replace(/\.js$/, '')] || [] : []).concat(ids), looks = (opt.looks || (opt.big ? (opt.ink ? 'ink:' : 'color:') + opt.big : opt.ink ? 'ink:96,ink:44,ink:34' : 'color:96,color:44,night:34,ink:44')).split(',').map((q) => { const [name, z] = q.split(':'); return { name, z: +z || 64 }; });
const tones = {}; for (const [, name, body] of src('ui/hud').matchAll(/\b(NIGHT|DUSK) = (\{ ink:[^}]*\})/g)) tones[name.toLowerCase()] = (0, eval)('(' + body + ')');
const BLACK = opt.bg || '#120c14', PAPER = '#f3ecdc', top = opt.bare ? 0 : 16, big = Math.max(...looks.map((q) => q.z)), cw = looks.reduce((n, q) => n + q.z * 1.5, 0) + 10, ch = big * 1.5 + top + 6, cols = +(opt.cols || Math.max(1, Math.round(Math.sqrt(list.length * ch / cw * 1.3)))), rows = Math.ceil(list.length / cols);
let sh = new Canvas(Math.ceil(cols * cw * D), Math.ceil(rows * ch * D)), g = sh.getContext(); g.scale(D, D); g.fillStyle = BLACK; g.fillRect(0, 0, cols * cw, rows * ch); BT.Ink.boil = +(opt.boil || 0);
const half = (c, by) => { const s = new Canvas(Math.max(1, Math.round(c.width / by)), Math.max(1, Math.round(c.height / by))), o = new Canvas(c.width, c.height); s.getContext().drawImage(c, 0, 0, c.width, c.height, 0, 0, s.width, s.height); o.getContext().drawImage(s, 0, 0, s.width, s.height, 0, 0, o.width, o.height); return o; };
list.forEach((id, n) => {
  let x = n % cols * cw + 5; const y = Math.floor(n / cols) * ch;
  if (!opt.bare) { g.font = '14px Pencil'; g.fillStyle = BT.Icons.has(id) ? '#8d8194' : '#ff5540'; g.textAlign = 'left'; g.fillText(id, x + 2, y + 13); }
  for (const { name, z } of looks) {
    const w = z * 1.5, cx = x + w / 2, cy = y + top + (ch - top) / 2, o = { palette: name === 'ink' ? 'ink' : tones[name] || 'color' };
    if (name === 'ink' || name === 'sil') { g.fillStyle = PAPER; g.fillRect(x, cy - w / 2, w, w); } if (name === 'spent') o.spent = true; if (name === 'sil') o.solid = '#14100f';
    if (name === 'blur') { const c = new Canvas(Math.ceil(w * D), Math.ceil(w * D)), q = c.getContext(); q.scale(D, D); BT.Icons.draw(q, id, w / 2, w / 2, z, o); g.drawImage(half(c, 3 * D), x, cy - w / 2, w, w); }
    else BT.Icons.draw(g, id, cx, cy, z, o);
    x += w;
  }
});
if (opt.blur) sh = half(sh, opt.blur * D); sh.png(OUT); console.log(`${OUT}  ${sh.width}x${sh.height}  ${list.length} things` + (list.some((id) => !BT.Icons.has(id)) ? '  NOT DRAWN: ' + list.filter((id) => !BT.Icons.has(id)).join(' ') : ''));
process.exit(0);

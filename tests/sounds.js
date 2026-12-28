/* Everybody who asks for a sound gets one: reads what index.html loads, and holds it against what src/audio/sfx.js knows. And what belongs to GO is as long as it says, and does not clip. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
module.exports = ({ test, ok }) => {
  const BT = require('./load.js'), R = BT.Rules; for (const f of ['instruments', 'music', 'sfx', 'voice']) require(path.join(root, 'src/audio', f + '.js'));
  const P = BT.AudioParts, D = { sr: 32000 }; P.toolkit(D); P.instruments(D); P.effects(D); P.voice(D); const known = D.fxDefs, asked = new Map(), odd = [];
  const say = (id, f) => { if (id !== 'none') asked.set(id, (asked.get(id) || new Set()).add(f)); };
  /* names that are put together out of a word and something the rules know */
  const FAMILY = { kit_: () => Object.keys(R.KITS), door_: () => ['class', 'detention', 'event', 'eddie', 'study', 'boss'], atk_: () => Object.keys(R.SUBJECTS).filter((id) => id !== 'nobody'), pocket_: () => Object.keys(R.CONTRABAND), go_: () => ['ball', 'plane', 'slap', 'wad', 'pad'] };
  /* whoever keeps his names somewhere else than in the call: a button, the table of what happens, the sliders, Eddie's counter */
  const TABLES = { 'src/ui/': /\bsound: '(\w+)'/g, 'src/gfx/go.js': /\bsound: '(\w+)'/g, 'src/ui/rooms.js': /\['([a-z]\w+)', \d[\d.]*\]/g, 'src/ui/menus.js': /\bslider\([^)]*?, '(\w+)'\)/g, 'src/ui/shop.js': /\bland\([^;]*?, '(\w+_\w+)'\)/g };
  /* the first argument (of sound: the second) of everything that is called sfx, wish, sound or say */
  const args = (s, i) => { let d = 0, q = null, from = i; const l = []; for (; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; } else if ('\'"`'.includes(c)) q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d--) break; } else if (c === ',' && !d) { l.push(s.slice(from, i)); from = i + 1; } } return l.concat(s.slice(from, i)); };
  const files = [...read('index.html').matchAll(/src="(src\/[^"]+\.js)"/g)].map((m) => m[1]).filter((f, i, l) => l.indexOf(f) === i && !f.startsWith('src/audio/') && fs.existsSync(path.join(root, f)));
  for (const f of files) {
    const s = read(f); if (!/sfx/.test(s)) continue; const short = f.replace('src/', '');
    for (const m of s.matchAll(/(?<![\w$])(?:[\w$]+\.)*(sfx|wish|sound|say)\(/g)) {
      const a = args(s, m.index + m[0].length), e = (m[1] === 'sound' ? a[1] : a[0]) || ''; if (m[1] === 'say' && !/^\s*\[/.test(e)) continue; const x = e.replace(/[=!]==?\s*'[^']*'/g, ''); let n = 0;
      for (const q of x.matchAll(/'(\w+)'(\s*\+)?/g)) { n++; if (!q[2]) say(q[1], short); else if (FAMILY[q[1]]) FAMILY[q[1]]().forEach((id) => say(q[1] + id, short)); else odd.push(`${short}: ${e.trim()}`); }
    }
    for (const [where, t] of Object.entries(TABLES)) if (f.startsWith(where)) for (const m of s.matchAll(t)) say(m[1], short);
  }
  test('every sound anybody asks for exists', () => { ok(asked.size > 60, 'nobody asks for anything?'); const no = [...asked].filter(([id]) => !known[id] || known[id].hold).map(([id, w]) => `${id} (${[...w].join(', ')})`); ok(!no.length, 'nobody has written ' + no.join(', ')); });
  test('sounds are put together out of words the test knows', () => ok(!odd.length, odd.join(' · ')));
  test('what a place gets ready exists', () => { const no = Object.entries(P.sfxPlaces || {}).flatMap(([p, l]) => l.filter((id) => !known[id]).map((id) => p + ' ' + id)); ok(!no.length, no.join(', ')); });
  test('what belongs to GO is no longer than it says, no louder than a file can hold, and not silent', () => {
    const no = []; for (const [id, d] of Object.entries(known)) { if (!d.len) continue; for (const rr of [0, d.rr - 1]) { const { ch } = D.renderSfx(id, rr), most = typeof d.len === 'function' ? d.len(rr) : d.len, secs = ch[0].length / D.sr, top = D.peak(ch); if (secs > most + 0.02) no.push(`${id} is ${secs.toFixed(2)} s and not ${most}`); if (!(top > 0.01) || top > 1.7) no.push(`${id} peaks at ${top.toFixed(2)}`); } } ok(!no.length, no.join(', '));
  });
  /* not a mistake, only a waste: what is written, rendered on every phone, and never heard */
  const player = read('src/audio/sfx.js').split('playing them */')[1].replace(/const (DESK|PAGE) = .*|const PLACE = \{[\s\S]*?\n {2}\}; .*/g, ''), idle = Object.keys(known).filter((id) => !asked.has(id) && !player.includes(`'${id}'`));
  if (idle.length) console.log('  nobody asks for: ' + idle.join(' '));
};

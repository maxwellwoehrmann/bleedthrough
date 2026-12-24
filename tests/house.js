/* BLEEDTHROUGH: is the house in order? What can be seen without playing: every file loads, index.html knows all of them, nobody calls a rule that is gone, nothing depends on whose
   browser it is, and everything somebody can read is there, short enough, and speaks of knickknacks, hearts and candy as the book does.
     bun tests/house.js [word] */
'use strict';
const fs = require('fs'), path = require('path');
const { R, BT, section, t, later, done, eq, ok, show, every, Wrong } = require('./kit.js');
const { page } = require('./page.js');
const root = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const files = (dir, ext = '.js') => (fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(dir + '/' + d.name, ext) : d.name.endsWith(ext) ? [dir + '/' + d.name] : [])) : []);
const src = files('src'), text = {}; src.forEach((f) => { text[f] = read(f); });
/* the same file without its comments, line numbers kept */
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));
const line = (s, i) => s.slice(0, i).split('\n').length;
const hits = (list, re, but) => list.flatMap((f) => [...bare(text[f]).matchAll(re)].filter((m) => !but || !but(m, f)).map((m) => `${f}:${line(text[f], m.index)}  ${m[0].trim().slice(0, 70)}`));
const none = (list, why) => { if (list.length) throw new Wrong(`${why}: ${list.length}\n${list.slice(0, 12).join('\n')}${list.length > 12 ? '\n...' : ''}`); };

section('Files');
t('every file can be read by a browser', () => { every(src, (f) => { try { new Function(text[f]); } catch (e) { throw new Wrong(e.message); } }); return src.length + ' files'; });
t('index.html loads the rules in the order of tests/load.js, and every file there is', () => {
  if (!fs.existsSync(path.join(root, 'index.html'))) return 'no index.html here'; const page = [...read('index.html').matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]), there = page.filter((f) => fs.existsSync(path.join(root, f)));
  eq(there.filter((f) => /^src\/(core\/util|rules\/)/.test(f)), BT.loaded, 'the rules'); eq(new Set(page).size, page.length, 'a file twice'); none(src.filter((f) => !page.includes(f)), 'index.html does not know'); const gone = page.filter((f) => !there.includes(f)); return gone.length ? 'not there yet: ' + gone.join(', ') : there.length + ' scripts';
});
t('nothing in the rules depends on whose browser it is', () => none(hits(src.filter((f) => /^src\/rules\/(?!voices|words|bots)/.test(f)), /Math\.(pow|hypot|sin|cos|exp|log\w*|random)|\*\*|\bDate\b|\bperformance\b|\bwindow\.(?!BT)|\blocalStorage\b/g), 'asks the browser'));
/* R.something, asked for anywhere, has to be there. Asking whether it is there is allowed: R.x &&, R.x ?, if (R.x), typeof R.x, (R.x || */
later('nobody calls a rule that is not there', () => {
  const lost = src.filter((f) => !f.startsWith('src/rules/')).flatMap((f) => { const s = bare(text[f]), own = /\bR\s*=\s*BT\.Rules\b/.test(s), polite = new Set([...s.matchAll(/\b(?:R|BT\.Rules)\.(\w+(?:\.\w+)?)\s*(?:&&|\?|\|\||\)\s*[{r&?])/g)].map((m) => m[1].split('.')[0]));
    return [...s.matchAll(own ? /(?<![\w.$])(?:R|BT\.Rules)\.([A-Za-z_]\w*)/g : /(?<![\w.$])BT\.Rules\.([A-Za-z_]\w*)/g)].filter((m) => R[m[1]] === undefined && !polite.has(m[1]) && !['range', 'int', 'pick', 'shuffle', 'state'].includes(m[1]) && !/^\s*=[^=]/.test(s.slice(m.index + m[0].length, m.index + m[0].length + 4))).map((m) => `${f}:${line(s, m.index)}  R.${m[1]}`); });
  const by = {}; lost.forEach((x) => { const [at, name] = x.split('  '); (by[name] = by[name] || []).push(at); }); none(Object.keys(by).map((n) => n + ' in ' + by[n].slice(0, 4).join(', ') + (by[n].length > 4 ? ' and ' + (by[n].length - 4) + ' more' : '')), 'gone from the rules, and still asked for');
});
const OLD = /\brival\w*|\bhaunt\w*|\bfuseBack\b|\bD\.ghost\b|\bBT\.Ghost\b|\bpageSpec\([^)]*\)\.heard|\benterDoor\b|\bbonuses\b/gi;
t('nothing of the abandoned wave is left in the rules: no rival, no ghost of a boss, no fusing', () => none(hits(src.filter((f) => /^src\/rules\/(?!voices)/.test(f)), OLD), 'still there'));
later('and nothing in the rest of the house', () => none(hits(src.filter((f) => !/^src\/(audio|rules)\//.test(f)), OLD), 'still there'));
const TOOLS = /\b(claude|anthropic|openai|chatgpt|gpt-?\d|copilot|gemini|llm)\b/i;
t('no names of tools in the game', () => none(src.concat(files('css', '.css'), ['index.html']).filter((f) => fs.existsSync(path.join(root, f)) && TOOLS.test(read(f).replace(/<meta name="\w+:\w+"[^>]*>/g, ''))), 'found in'));      // a line in the head for the place where it is published is not the game
later('nor in what lies next to it', () => none(files('docs', '.md').concat(files('tools'), files('tools', '.mjs'), files('tools', '.html'), ['README.md']).filter((f) => fs.existsSync(path.join(root, f)) && TOOLS.test(read(f))).map((f) => f + ':' + line(read(f), read(f).search(TOOLS))), 'found in'));

/* ============================================================ */
section('Words');
const T = R.TRINKETS, W = R.WORDS || {}, PEOPLE = Object.keys(R.SUBJECTS), REAL = PEOPLE.filter((id) => !R.SUBJECTS[id].solo);
/* every string in a table, with the way to it */
const strings = (x, at, out = []) => { if (typeof x === 'string') out.push([at, x]); else if (x && typeof x === 'object') Object.keys(x).forEach((k) => strings(x[k], at + '.' + k, out)); return out; };
const readable = () => {
  const out = strings(R.WORDS, 'WORDS').concat(strings(R.VOICES, 'VOICES'), strings(R.EDDIE, 'EDDIE')); Object.keys(T).filter((id) => !R.gone(id)).forEach((id) => { out.push([id, T[id].name], [id, T[id].flavor]); [0, 1, 2, 3].forEach((g) => out.push([id + ' ' + R.GRADES[g], R.text(null, id, { grade: g })])); });
  ['KITS', 'CONTRABAND', 'STICKERS', 'MOVES', 'STYLES', 'EVENTS'].forEach((k) => Object.keys(R[k] || {}).forEach((id) => ['name', 'title', 'text', 'flavor'].forEach((f) => typeof R[k][id][f] === 'string' && out.push([k + '.' + id + '.' + f, R[k][id][f]])))); R.HONORS.forEach((h) => out.push([h.name, h.text])); Object.keys(R.FEATS).forEach((id) => out.push(['FEATS.' + id, R.FEATS[id].name], ['FEATS.' + id, R.FEATS[id].text]));
  PEOPLE.forEach((id) => { const s = R.SUBJECTS[id]; [s.twist, s.special].forEach((x) => x && out.push([id, x.name || ''], [id, x.text || ''])); strings(s.say, id + '.say', out); }); return out.filter(([, s]) => s);
};
const bad = (re, why, but) => none(readable().filter(([at, s]) => re.test(s) && !(but && but(at, s))).map(([at, s]) => at + ': ' + s.slice(0, 90)), why);
t('knickknack, never trinket', () => bad(/trinket/i, 'says trinket', (at) => T[at.split(' ')[0]]));
later('and not in the rules of the knickknacks themselves', () => none(Object.keys(T).filter((id) => !R.gone(id) && [0, 1, 2, 3].some((g) => /trinket/i.test(R.text(null, id, { grade: g })))).map((id) => id + ': ' + R.text(null, id, { grade: 0 }).slice(0, 90)), 'says trinket'));
later('and not in the screens either', () => none(src.filter((f) => /^src\/(ui|cine|game)/.test(f)).flatMap((f) => [...bare(text[f]).matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].filter((m) => { const s = m[1] || m[2] || m[3] || ''; return (/\btrinkets?\b/i.test(s.replace(/\$\{[^}]*\}/g, '')) && / /.test(s.trim())) || /^Trinkets?$/.test(s); }).map((m) => `${f}:${line(text[f], m.index)}  ${m[0].slice(0, 80)}`)), 'a player would read trinket'));
t('no dashes as punctuation, no rows of exclamation marks, no emoji, no holes', () => { bad(/[\u2013\u2014]| - /, 'a dash'); bad(/!!|\?!\?/, 'a row of marks'); bad(/\p{Extended_Pictographic}/u, 'an emoji', (at, s) => !/\p{Extended_Pictographic}/u.test(s.replace(/[\u00a9\u00ae\u2122]/g, ''))); bad(/undefined|NaN|\[object|  /, 'a hole'); return readable().length + ' texts'; });
t('nobody is out of class because he is out of candy', () => none(readable().filter(([at, s]) => !/VOICES|\.say|EDDIE|flavor/.test(at) && !/^brick$|people\.brick|shakedown/.test(at) && /out of candy|candy (keeps|is) (you|your (life|health))/i.test(s)).map(([at, s]) => at + ': ' + s.slice(0, 110)), 'candy as health'));      // Brick takes candy, and hearts from whoever has none: that is his trick
later('hearts are health and candy is money, in every rule', () => { const rules = readable().filter(([at]) => !/VOICES|\.say|EDDIE|flavor/.test(at)); none(rules.filter(([at, s]) => !/^brick$|people\.brick/.test(at) && /lose (\d+ )?candy to a hit|costs? you \d* ?(more )?candy|\bhits?\b[^.]*\bcosts?\b[^.]*candy/i.test(s)).map(([at, s]) => at + ': ' + s.slice(0, 110)), 'candy as health'); });
t('every knickknack, sticker, sheet, contraband and kit has a name, a rule and one or two styles', () => {
  every(Object.keys(T).filter((id) => !R.gone(id)), (id) => { const f = R.stylesOf(id, 'trinket'); ok(f.length >= 1 && f.length <= 2 && f.every((s) => R.STYLES[s]), 'styles ' + show(f)); }); [['STICKERS', 'sticker'], ['MOVES', 'move'], ['CONTRABAND', 'contraband']].forEach(([k, kind]) => every(Object.keys(R[k]), (id) => { const x = R[k][id], f = R.stylesOf(id, kind); ok(x.id === id && x.name && x.text, 'no name or text'); ok(f.length >= 1 && f.length <= 2, 'styles ' + show(f)); }));
  every(Object.keys(R.KITS), (id) => { const k = R.KITS[id]; ok(k.name && k.text && k.flavor && Array.isArray(k.styles) && k.styles.every((s) => R.STYLES[s]) && !/\{/.test(k.text), show(k.text)); }); eq(Object.keys(R.STYLES).sort(), 'strike double long angles thief show sweet sore'.split(' ').sort());
}, 'stylesOf STYLES KITS');
t('each of the eight styles has something to begin with, three things it shares, a sticker or contraband, and a kit', () => every(Object.keys(R.STYLES), (s) => {
  const mine = Object.keys(T).filter((id) => !R.gone(id) && R.stylesOf(id, 'trinket').includes(s)), small = Object.keys(R.STICKERS).filter((id) => R.stylesOf(id, 'sticker').includes(s)).length + Object.keys(R.CONTRABAND).filter((id) => R.stylesOf(id, 'contraband').includes(s)).length;
  ok(mine.some((id) => T[id].rarity === 'common'), 'no common'); ok(mine.filter((id) => R.stylesOf(id, 'trinket').length > 1).length >= 3, 'shares too little'); ok(small, 'no sticker and no contraband'); ok(Object.values(R.KITS).some((k) => k.styles.includes(s)), 'no kit');
}) + ' styles');
later('each of the eight styles has what it takes: two commons to begin with, an engine, a payoff, a trophy, three things it shares, a sticker or contraband, a kit', () => {
  const things = Object.keys(T).filter((id) => !R.gone(id)), of = (s, list) => list.filter((id) => R.stylesOf(id, 'trinket').includes(s)), say = [];
  Object.keys(R.STYLES).forEach((s) => { const mine = of(s, things), n = (r) => mine.filter((id) => T[id].rarity === r).length, small = Object.keys(R.STICKERS).filter((id) => R.stylesOf(id, 'sticker').includes(s)).length + Object.keys(R.CONTRABAND).filter((id) => R.stylesOf(id, 'contraband').includes(s)).length, lack = [[n('common') >= 2, n('common') + ' common'], [n('uncommon') >= 1, 'no uncommon'], [n('rare') >= 1, 'no rare'], [n('mythical') >= 1, 'no trophy'], [mine.filter((id) => R.stylesOf(id, 'trinket').length > 1).length >= 3, 'shares too little'], [small >= 1, 'no sticker and no contraband'], [Object.values(R.KITS).some((k) => k.styles.includes(s)), 'no kit'], [Object.values(R.MOVES).some((m) => m.styles.includes(s)) || ['show', 'sweet', 'sore'].includes(s), 'no move']].filter(([v]) => !v).map(([, w]) => w); if (lack.length) say.push(s + ': ' + lack.join(', ')); });
  if (say.length) throw new Wrong(say.join('\n')); return Object.keys(R.STYLES).map((s) => s + ' ' + of(s, things).length).join(', ');
}, 'stylesOf STYLES KITS gone');
later('what is retired is nowhere to be had, not even in the Mystery Meat', () => { const got = new Set(); for (let seed = 1; seed < 60; seed++) { const run = page({ seed, trinkets: ['mysteryMeat'], grades: { mysteryMeat: 3 } }); run.duel.ghosts.forEach((id) => got.add(id)); } none([...got].filter((id) => R.gone(id)), 'served'); });
t('names fit on a card, rules fit under it', () => every(Object.keys(T).filter((id) => !R.gone(id)), (id) => { ok(T[id].name.length <= 24, T[id].name); [0, 1, 2, 3].forEach((g) => { const s = R.text(null, id, { grade: g }); ok(s.length > 12 && s.length < 175, s); }); }) + ' knickknacks');
t('stickers stand three in a row on a phone', () => every(Object.keys(R.STICKERS), (id) => ok(R.STICKERS[id].name.length <= 12 && R.STICKERS[id].text.length <= 56, R.STICKERS[id].name + ': ' + R.STICKERS[id].text)));
t('events: forty words at most, and a sentence for every way they can end', () => every(Object.keys(R.EVENTS), (id) => { const w = (W.events || {})[id]; ok(w, 'no words'); const n = R.EVENTS[id].text.split(/\s+/).length; ok(n >= 5 && n <= 40, n + ' words'); Object.keys(w.choices).forEach((k) => { const c = w.choices[k]; ok(c.label && (c.after || (c.won && c.lost)), k + ' ends without a word'); }); }));
t('dialogue: everybody has enough to say, nobody repeats himself, nothing is too long for the bubble', () => {
  const many = ['intro', 'score', 'hit', 'rattled'], some = ['bigScore', 'twist', 'win', 'crumple'], boss = ['transform', 'bossIntro', 'telegraph', 'special', 'enrage', 'defeat']; let n = 0;
  eq(REAL.length, 16); every(PEOPLE, (id) => { const say = R.SUBJECTS[id].say || {}; if (id === 'timmy') return; many.forEach((k) => ok(say[k] && say[k].length >= 3, k + ': ' + (say[k] || []).length + ' lines')); some.concat(REAL.includes(id) ? boss : []).forEach((k) => ok(say[k] && say[k].length >= 2, k + ': ' + (say[k] || []).length + ' lines')); for (const k in say) { if (!Array.isArray(say[k])) continue; n += say[k].length; eq(new Set(say[k]).size, say[k].length, k + ' repeats'); say[k].forEach((s) => ok(typeof s === 'string' && s.length > 1 && s.length <= 180, k + ': ' + s)); } });
  return n + ' lines';
});
t('signatures belong to their subjects, one each', () => every(REAL, (id) => eq((T[R.SUBJECTS[id].signature] || {}).signature, id)));

done();

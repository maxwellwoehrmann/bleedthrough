/* Everything there is to read (src/rules/words.js, voices.js and the sentences next to the rules): is it all there, does it fit, is it written in the words of this game?   bun tests/lab.js words
   The house rules stand in the head of src/rules/words.js. What is checked by eye and not by this file: that a sentence is true, and that it is funny */
const fs = require('fs'), path = require('path'), BT = require('./load.js'), R = BT.Rules, W = R.WORDS, mine = (o) => Object.fromEntries(Object.entries(o).filter(([id]) => !/^test\d*$/.test(id)));      // tests/fight.js makes knickknacks of its own
/* the words of the games before this one, and what never belongs into a sentence */
const GONE = /\b(slash(es)?|stains?|strike-through|rattled?|stickers?|cheat sheets?|levels?|trinkets?|pads?|deeper|(comes?|came) (up lit|through)|right through|reeling|loaded|trigger(s|ed)?|adjacent|write over|out of paper|no more pages?|undefined|NaN)\b|\btimes \d|\d+x\b/i;
const ODD = /[\u2013\u2014{}()]|\s-\s|  |\.\.|!!/, LOUD = /!/, calm = (s) => s.replace(/GO!/g, 'GO').replace(/KO!/g, 'KO');
/* the old game in somebody's mouth: a pad that runs out, a page that is won, two marks a turn, a line somebody has taken away from you */
const OLD = /\b(pads?|out of (paper|pages)|no more (paper|pages?)|no pages? left|last (page|sheet) (is|was)|one page down|times zero|tore|torn)\b/i;
module.exports = ({ test, eq, ok }) => {
  const read = (where, s, max) => { ok(typeof s === 'string' && s.length > 0, where + ' says nothing'); const g = GONE.exec(s) || ODD.exec(s) || LOUD.exec(calm(s)); ok(!g, `${where}: "${g && g[0]}" in "${s}"`); ok(!max || s.length <= max, `${where}: ${s.length} letters, not ${max}: "${s}"`); };
  const same = (what, a, b) => eq(Object.keys(a).sort().join(), Object.keys(b).sort().join(), what), all = (o, f) => Object.keys(o).forEach((id) => f(id, o[id])), card = (id) => [0, 1, 2, 3].map((g) => R.text(null, id, { grade: g })), foes = Object.keys(R.SUBJECTS).filter((id) => id !== 'nobody');

  test('every table has what the rules have, and nothing else', () => {
    same('kits', W.kits, R.KITS); same('contraband', W.contraband, R.CONTRABAND); same('synergies', W.synergies, R.SYNERGIES); same('the words of the synergies', W.synergy.words, R.SYNERGIES); same('events', W.events, R.EVENTS); same('feats', W.feats, R.FEATS); eq(Object.keys(W.honors).join(), R.HONORS.map((h) => h.key).join(), 'honors');
    foes.forEach((id) => ok(W.people[id], 'who is ' + id + '?')); all(W.people, (id) => ok(R.SUBJECTS[id], 'nobody is called ' + id));
  });
  test('knickknacks: the rule in 96 letters, how to use it in 70, and one joke', () => all(mine(R.TRINKETS), (id, t) => {
    const L = card(id); L.forEach((s) => read('knickknack ' + id, s, 96)); eq(new Set(L).size, 4, id + ' has a word for every grade'); read(id, t.name, 24); read(id + ', the joke', t.flavor, 66); const hint = W.plainOf(id, 'trinket'); read(id + ', how to use it', hint, 70); ok(!L.includes(hint) && hint !== t.flavor, id + ' says the same thing twice');
    ok(!/\b(can|will|is|are)n't\b|\b(it|that)'s\b/i.test(t.flavor + hint + L.join()), id + ': the cards say "it is"');
  }));
  test('a digit is a number that changes with the grade', () => all(mine(R.TRINKETS), (id) => { const L = card(id).map((s) => s.match(/(?<![+\d.])\d[\d.]*/g) || []), n = L[0].filter((q, i) => L.every((l) => l.length === L[0].length && l[i] === q)); ok(!n.length, `${id}: ${n.join()} is always the same, so it is written out: "${card(id)[0]}"`); }));
  test('what one more grade changes can be read by itself', () => all(mine(R.TRINKETS), (id) => { const L = card(id); [1, 2, 3].forEach((g) => { const s = W.gain(L[g - 1], L[g]); ok(s.length > 2 && s.length <= 96 && !/^(and|or|of|to|the|in)$|^and |[:,.]$/.test(s), `${id}, ${g}: "${s}"`); ok(s === 'Every time' || s.split(', ').every((q) => L[g].includes(q)), `${id}, ${g}: "${s}" is not in "${L[g]}"`); }); eq(W.gain(L[0], L[0]), ''); }));
  test('marks', () => all(R.MARKS, (id, m) => { read('mark ' + id, m.text, 60); read(id, m.name, 16); if (id !== 'x') read(id + ', how to use it', W.plainOf(id, 'mark'), 70); }));
  test('the second sentence: only for things that exist', () => { all(W.plain.trinket, (id) => ok(R.TRINKETS[id], 'no knickknack ' + id)); all(W.plain.mark, (id) => ok(R.MARKS[id], 'no mark ' + id)); });
  test('fully soaked is always written like that, and damp is only what a stroke leaves', () => { const L = Object.keys(mine(R.TRINKETS)).flatMap(card).concat(Object.values(R.KITS).map((k) => k.text)); L.forEach((s) => ok(!/\b(very|completely|totally|really|twice) soaked\b/i.test(s), s)); eq(W.known('Every X on a fully soaked square')[0].id, 'fully'); eq(W.known('GO! fully soaks the whole page.')[1].id, 'fully'); });
  test('tricks fit under a name, and what a boss is up to beside NEXT TURN', () => foes.forEach((id) => {
    const s = R.SUBJECTS[id], t = s.twist, p = s.special; read('trick of ' + id, t.text, 70); read('trick of ' + id + ', in short', t.short || t.text, 44); if (t.more) read(id + ', later', t.more, 60); if (t.boss) read(id + ', as a boss', t.boss, 48);
    if (p) { read('special of ' + id, p.text, 70); read('special of ' + id + ', in short', p.short, 36); read(id + ', in the second round', p.worse, 60); read(id, p.name, 18); }
  }));
  test('what you bring, what is in your pocket, how you play', () => {
    all(R.KITS, (id, k) => { read('kit ' + id, k.text, 110); read(id, k.flavor, 90); if (id !== 'backpack') read(id + ', how', k.how, 90); ok(k.short.length <= 18, k.short); }); all(R.CONTRABAND, (id, k) => { read('contraband ' + id, k.text, 84); read(id, k.flavor, 90); read(id, k.shout, 30); });
    all(R.SYNERGIES, (id, s) => { const L = [0, 1, 2, 3].map((g) => R.synergyText(id, g)); L.forEach((t) => read('synergy ' + id, t, 84)); eq(new Set(L).size, 4, id + ' says something else at every grade'); read(id, s.flavor, 66); read(id, s.name, 18); ok(!W.known(s.name).length, s.name + ' is a word that means something else'); }); eq(W.help.rows.length, 5); W.help.rows.forEach((r) => { read('how you play', r[1], 36); read('how you play', r[2], 120); });
  });
  test('the hallway: a word for every choice and every way it can end', () => all(R.EVENTS, (id, e) => {
    const run = R.newRun({ seed: 3 }); run.marks[0] = 'wet'; run.lost = { id: 'ruler', grade: 0 }; const all1 = e.choices(run, { id: 'ruler' }), w = W.events[id]; same(id, w.choices, all1); read(id, e.title); read(id, e.text);
    for (const k in all1) { const c = w.choices[k], n = Object.assign({ thing: 'Ruler', mark: 'Wet X' }, e.n), has = (key) => read(`${id}, ${k}, ${key}`, W.put(c[key], n)); has('label'); has('gives'); if (all1[k].costs.length) has('costs'); if (c.won) { has('won'); has('lost'); } else has('after'); }
  }));
  test('the map says how big the pages are', () => {
    const T = R.TUNING, N = ['', '', '', 'Three by three', 'Four by four', 'Five by five', 'Six by six', 'Seven by seven'], size = (p) => (T.fights[p - 1] ? T.fights[p - 1][0] : T.bosses[p - 1]).rows; for (let p = 1; p <= T.periods; p++) ok(W.map.period[p].text.startsWith(N[size(p)] + '.'), `period ${p} is ${N[size(p)]}: "${W.map.period[p].text}"`);
    T.bosses.slice(1).forEach((b, i) => ok(b.rows >= T.bosses[i].rows, 'every boss brings a bigger page')); all(W.map.period, (p, q) => { read('period ' + p, q.name, 18); read('period ' + p, q.text, 42); }); eq(Object.keys(W.map.period).length, T.periods + 1);
  });
  test('the numbers in the glossary are the ones in tuning.js', () => {
    const T = R.TUNING, G = W.glossary, has = (id, t) => ok(G[id].say.includes(t), `${id} does not say "${t}": "${G[id].say}"`); has('plain', `${T.ink} INK`); has('damp', `${T.ink + T.soakInk} INK`); has('fully', `${T.ink + T.soakInk * T.soakMax} INK`); has('fully', `${T.soakPress} PRESS`); has('chain', `${T.chainPress} PRESS`); eq(T.soakMax, 2, 'once is damp, twice is fully soaked'); eq(T.reel, 1, 'dizzy, but never twice in a row');
    [[3, 'in a row is'], [4, 'four'], [5, 'five'], [6, 'six'], [7, 'seven']].forEach(([n, w]) => has('press', `${w} ${R.presses(n)}`)); eq(T.marks, 8, 'eight of them'); const row = W.help.rows[1][2]; ok(row.includes(`${T.ink} INK`) && [[3, 'three'], [4, 'four'], [5, 'five']].every(([n, w]) => row.includes(`${w} are ${R.presses(n)}`)), row); ok(W.hud.tell.how.includes(`three in a row are ${R.presses(3)}, four are ${R.presses(4)}, five are ${R.presses(5)}`), W.hud.tell.how);
  });
  test('the glossary knows its words', () => {
    all(W.glossary, (id, g) => { read(id, g.say, 130); g.words.forEach((q) => eq((W.known(q)[0] || {}).id, id, q)); }); const known = (s) => W.known(s).map((q) => q.id + (q.loud ? '!' : q.key ? '#' : '') + ':' + q.from + '-' + q.to).join(' ');
    eq(known('GO! without a HOLD: +1 PRESS.'), 'go#:0-0 hold#:3-3 press#:5-5'); eq(known('They go home and press flowers.'), ''); eq(known('An O next to a line: 10 more INK for your next GO!'), 'os#:1-1 beside:2-3 line#:5-5 ink#:8-8 go#:12-12'); eq(known('GO!: every fully soaked square has a 40% chance.'), 'go#:0-0 fully#:2-3');
  });
  test('nobody explains anything in more than eight words', () => all(W.tips, (id, s) => { read('tip ' + id, W.put(s, { who: 'them' })); ok(s.split(' ').length < 9, id + ': ' + s); }));
  test('what a finger on HOLD and GO! is told', () => all(W.hud.tell, (id, s) => read('tell ' + id, W.put(s, { n: 12, all: 90, ink: 30, press: 2, mark: 'Wet X' }))));
  test('the rest', () => {
    all(W.stops, (id, s) => read(id, s.go)); W.margins.forEach((s) => { ok(s.length <= 32, s); ok(!/[!\u2013\u2014]/.test(s), s); }); all(W.people, (id, q) => read(id, q.who, 60)); all(W.remarks, (id, l) => [].concat(l).forEach((s) => read('remark ' + id, W.put(s, { t: 420, l: 90, p: '9%', n: 12 }), 90))); R.HONORS.forEach((h) => read(h.name, h.text, 90)); all(R.FEATS, (id, f) => { read(id, f.name, 30); read(id, f.text); });
    ['trinket', 'detention', 'mark', 'one', 'trophy', 'kit', 'contraband', 'candy', 'timmy'].forEach((k) => read('desk ' + k, W.put(W.desk[k][0], { n: 5 }), 26)); W.desk.candy[1].concat(W.desk.mark[1], W.study.asleep, W.study.learned, W.paper.pass.lines).forEach((s) => read('paper', s, 90)); read('tape', W.tape.text, 96); read('tape', W.tape.flavor, 66);
  });
  /* people shout, whisper and use their own words. But nobody talks about the game before this one, and nothing is longer than two strips of paper */
  test('what they say fits, and is about this game', () => {
    foes.forEach((id) => all(R.SUBJECTS[id].say, (k, L) => { ok(L.length, id + ' has nothing to say: ' + k); L.forEach((s) => { const two = s.replace(/\u00a0/g, ' ').split('\n'); ok(/yearbook/.test(k) || two.join(' ').length <= (id === 'twins' ? 72 : 60), `${id}, ${k}: ${s.length} letters: "${s}"`); const g = OLD.exec(two.join(' ')) || /[\u2013\u2014{}](?!n|N)/.exec(two.join(' ').replace(/\{[nN]\}/g, '')); ok(!g, `${id}, ${k}: "${g && g[0]}" in "${s}"`); }); if (!R.SUBJECTS[id].solo && id !== 'principal') ['intro', 'score', 'bigScore', 'again', 'hold', 'hit', 'page', 'last', 'late', 'twist', 'concede', 'win', 'bossIntro', 'bossPage', 'bossLate', 'telegraph', 'special', 'enrage', 'bossDefeat'].forEach((k) => ok(R.SUBJECTS[id].say[k], `${id} has no words for ${k}`)); }));
  });
  test('Eddie has a line for everything he sells, and none for what he has not got', () => { const S = R.EDDIE.sold, his = Object.keys(mine(R.TRINKETS)).filter((id) => !R.TRINKETS[id].signature).concat(Object.keys(R.CONTRABAND)); eq(Object.keys(S).sort().join(), his.sort().join()); all(R.EDDIE, (k, L) => { if (k === 'name') return; (Array.isArray(L) ? L : Object.values(L)).forEach((s) => { ok(s.length <= 60, `Eddie, ${k}: ${s.length} letters: "${s}"`); ok(!OLD.test(s), `Eddie, ${k}: "${s}"`); const g = k !== 'two' && (s.match(/\b\w+ing\b/gi) || []).find((w) => !/^(th|k|r|s|br|spr|str|w|sw|morn|even|ceil|dur)ing$/i.test(w)); ok(!g, `Eddie, ${k}, has said a whole g: "${s}"`); }); }); });
  /* the sources: no table that nobody reads, and no old name on anything */
  test('the old game is gone from the sources as well', () => { const root = path.join(__dirname, '../src'), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((q) => (q.isDirectory() ? walk(path.join(d, q.name)) : q.name.endsWith('.js') ? [path.join(d, q.name)] : [])); walk(root).forEach((f) => { const s = fs.readFileSync(f, 'utf8'); ok(!/bleedthrough:/i.test(s) && !/BLEEDTHROUGH/.test(s), f + ' still has the old name on it'); }); });
};

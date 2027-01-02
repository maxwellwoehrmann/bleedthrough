/* Everybody can be painted (src/subjects): every mood, as a student and as a boss, well and half dead, talking and hit, and the hand on the page. And if somebody cannot, the rest of the frame is there all the same (Stage.part).   bun tests/scenes.js [kyle ..]
   Nothing is painted here: a canvas that takes everything. A word that no canvas knows, a list that is not there, a stand-in for a canvas that is too small: that is what this finds. What it looks like is seen in tools/people.mjs */
const { BT, test, eq, ok, done } = require('./lab.js'), path = require('path'), src = (f) => require(path.join(__dirname, '../src', f));
const NONE = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, soft = () => ({ addColorStop() {} });
const pen = (c) => { const own = { getTransform: () => Object.assign({}, NONE), measureText: () => ({ width: 50 }), getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), createLinearGradient: soft, createRadialGradient: soft, createPattern: () => ({ setTransform() {} }), canvas: c };
  'save restore beginPath closePath moveTo lineTo quadraticCurveTo bezierCurveTo arc arcTo ellipse rect roundRect fill stroke clip fillRect strokeRect clearRect drawImage fillText strokeText putImageData translate rotate scale transform setTransform resetTransform setLineDash isPointInPath'.split(' ').forEach((k) => { own[k] = () => {}; }); return own; };
const sheet = () => { const c = { width: 1, height: 1, style: {}, classList: { contains: () => false } }, g = pen(c); c.getContext = () => g; return c; };
const plain = () => Object.assign(sheet(), { addEventListener() {}, setAttribute() {}, append() {}, remove() {}, offsetTop: 0, offsetHeight: 0, getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }) }), css = Object.assign(plain(), {}); css.style.setProperty = () => {}; css.classList = { toggle() {}, contains: () => false };
Object.assign(globalThis, { window: globalThis, innerWidth: 390, innerHeight: 844, oncontextrestored: null, devicePixelRatio: 1, document: { createElement: plain, querySelector: () => null, addEventListener() {}, documentElement: css, body: plain(), fonts: { load: () => Promise.resolve() } }, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, getComputedStyle: () => ({ getPropertyValue: () => '0' }),
  ResizeObserver: class { observe() {} }, ImageData: class { constructor(w, h) { Object.assign(this, { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }); } }, Path2D: class { addPath() {} moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} rect() {} arc() {} ellipse() {} } });
const nothing = () => {}; globalThis.BT = BT; const fs = require('fs'), dir = path.join(__dirname, '../src/subjects'), all = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)), only = process.argv.slice(2).filter((a) => all.includes(a));
BT.Board = { state: null }; BT.Game = { run: null };
['gfx/ink.js', 'gfx/stage.js', 'gfx/type.js', 'gfx/light.js', 'gfx/figure.js', 'gfx/doodles.js', 'gfx/icons.js', ...fs.readdirSync(path.join(__dirname, '../src/gfx')).filter((f) => /^icons-/.test(f)).map((f) => 'gfx/' + f), 'cine/cine.js', 'cine/stall.js'].forEach(src); all.forEach((f) => src('subjects/' + f + '.js')); const { Stage } = BT, canvas = plain(), g = canvas.getContext('2d'); Stage.init(canvas);

/* ------------------------------------------------------------ a part that breaks */
/* a canvas that remembers its windows, like a real one: what is painted outside of them is not there */
const glass = () => { const seen = [], pile = [], o = { lineDashOffset: 0, globalAlpha: 1, open: [], save() { pile.push([o.lineDashOffset, o.globalAlpha, o.open.slice()]); }, restore() { if (pile.length) [o.lineDashOffset, o.globalAlpha, o.open] = pile.pop(); }, clip(w) { o.open.push(w); }, setTransform: nothing, paint(w) { if (!o.open.length) seen.push(w); }, seen, pile }; return o; };
test('a part that breaks takes its window down again, and the page after it is there', () => {
  const c = glass(); let heard = null; c.globalAlpha = 0.5; c.save();
  Stage.part(c, () => { c.clip('the room'); c.save(); c.globalAlpha = 0.1; c.save(); c.clip('a pocket'); throw new Error('elbow'); }, (e) => { heard = e.message; }); c.paint('the page');
  eq([c.seen, c.open, c.globalAlpha, c.lineDashOffset, c.pile.length, heard], [['the page'], [], 0.5, 0, 1, 'elbow']);
});
test('a part that does not break is as good as none', () => { const c = glass(); eq(Stage.part(c, () => { c.save(); c.clip('the room'); c.restore(); c.clip('the room'); return 7; }), 7); eq([c.open, c.pile.length, c.lineDashOffset], [[], 0, 0]); });
test('a part in a part: only the inner one is gone', () => { const c = glass(); Stage.part(c, () => { Stage.part(c, () => { c.save(); c.clip('a pocket'); throw new Error('elbow'); }); c.paint('the rest of them'); }); eq([c.seen, c.pile.length], [['the rest of them'], 0]); });
test('the next frame begins with nothing left over', () => { const c = glass(); c.save(); c.save(); c.clip('the room'); c.globalAlpha = 0.2; Stage.unwind(c); c.paint('the page'); eq([c.seen, c.pile.length, c.globalAlpha], [['the page'], 0, 1]); });

/* ------------------------------------------------------------ what does a picture need */
test('a picture that somebody describes while they are gone through keeps its own draw', () => {
  const heard = [], born = [{ n: 1, draw: () => 'one' }, { n: 2, draw: () => 'two' }]; eq(Stage.asked(born, (q) => heard.push(q.n), () => { born[1].draw(); born.push({ n: 3, draw: () => 'three' }); born[2].draw(); return 'done'; }), 'done'); eq([heard, born.map((q) => q.draw())], [[2], ['one', 'two', 'three']]);
  let out = ''; try { Stage.asked(born, () => {}, () => { born.push({ draw: () => 'four' }); throw new Error('elbow'); }); } catch (e) { out = e.message; } eq([out, born.map((q) => q.draw())], ['elbow', ['one', 'two', 'three', 'four']]);
});

/* ------------------------------------------------------------ everybody */
const MOODS = 'idle smug think rattled dread hurt windup attack roar dying crossed'.split(' '), TEXT = ['SQUARES COUNT', 'GAPS ARE FINE', 'THREES ARE FOURS', 'CORNERS ×2'];
function play(id, boss, late) {
  const S = BT.Scenes[id], room = boss ? 'world' : 'classroom', who = boss ? 'boss' : 'student', hand = boss ? 'bossHand' : 'studentHand', D = { foe: { subject: id, boss, hp: 50, hpMax: 100, phase: late ? 2 : 1 }, cells: [], over: null, size: { rows: 3, cols: 3 } }; let t = 1, n = 0;
  BT.Game.run = { duel: D }; BT.Board.state = { run: BT.Game.run, signs: [{ icon: 'board', text: TEXT[0] }] }; Stage.calm = false;
  for (const mood of MOODS.concat((S.moods || []).filter((m) => !MOODS.includes(m)))) {
    BT.Board.state.signs = [{ icon: 'board', text: TEXT[++n % TEXT.length] }];      // Kyle writes another one on his board, whatever mood he is in
    for (let mt = 0; mt < 2.4; mt += 1 / 12, t += 1 / 12) { BT.Ink.boil = Math.floor(t * 7) % 3; const s = { mood, moodT: mt, enraged: late ? 1 : 0, hp: late ? 0.3 : 1, hurt: mood === 'hurt' ? Math.max(0, 1 - mt * 2.4) : 0, talk: mt > 1 && mt < 1.6 ? 1 : 0, look: { x: 90 * Math.sin(t), y: 120 }, lift: mt < 0.5 ? 1 - mt * 2 : 0, beat: 0, flood: late ? 0.6 : 0, load: mood === 'idle' ? mt / 2.4 : 0, cross: 0, calm: false };
      for (const [what, k] of [[room, 'the room'], [who, 'somebody'], [hand, 'the hand']]) if (S[what]) { Stage.scene(g); try { S[what](g, t, s); } catch (e) { throw new Error(`${k}, ${mood} ${mt.toFixed(2)}: ${(e.stack || String(e)).split('\n').slice(0, 3).join(' ').replace(/\(?\/\S*\/src\//g, '(')}`); } } }
  }
}
(only.length ? only : all).forEach((id) => { const S = BT.Scenes[id]; if (!S) return; test('everybody can be painted: ' + id, () => { if (S.build) S.build(); [[false, false], [false, true], [true, false], [true, true]].forEach(([boss, late]) => { if (S[boss ? 'boss' : 'student']) play(id, boss, late); }); if (S.free) S.free(); }); });

/* A finger that stands up shows us its inside, and the letter is on its back. The poses in which he raises it, scratches his head with it or points with it, and two in which it is a fist and all four are there */
if (!only.length || only.includes('brick')) test('Brick has no letter on the inside of a finger', () => {
  const S = BT.Scenes.brick, read = (mood) => { const said = [], c = plain().getContext('2d'); c.fillText = (str) => said.push(str); for (let mt = 0; mt < 1.4; mt += 1 / 30) { said.length = 0; S.student(c, 5 + mt, { mood, moodT: mt, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 120 }, lift: 0, beat: 0, load: 0, cross: 0, flood: 0, calm: false }); } return said.filter((q) => /^[MINE]$/.test(q)).join(''); };
  S.build(); try { eq(['roar', 'think', 'crossed', 'windup', 'smug'].map(read), ['INE', 'INE', 'INE', 'MINE', 'MINE']); } finally { S.free(); }
});

/* ------------------------------------------------------------ a film of one's own: any second of it on its own, in both directions, calm as well, and once more after everything has been put away */
(only.length ? only : all).forEach((id) => { const S = BT.Scenes[id]; ['film', 'defeat'].filter((k) => S && S[k]).forEach((k) => test(`the ${k} of ${id}, every second of it`, () => {
  const F = S[k]; Stage.calm = false; eq((F.cues || []).concat(F.songs || []).filter(([at]) => !(at >= 0 && at <= F.dur)), []); S.build(); try { for (const calm of [false, true]) { Stage.calm = calm; for (let u = 0; u <= F.dur + 0.5; u += 0.04) F.draw(g, u); F.draw(g, 0.1); if (F.free) F.free(); F.draw(g, F.dur); } } finally { Stage.calm = false; S.free(); }
})); });

/* ------------------------------------------------------------ the boss has gone home */
/* Cine.bossDown draws the room and the kid once on a canvas of two pixels, long before anybody sees them. Every big picture their colours need has to be painted by that, or they come back in black and white */
(only.length ? only : all).filter((id) => BT.Scenes[id] && BT.Scenes[id].boss).forEach((id) => test('back in the classroom, and in colour at once: ' + id, () => {
  const S = BT.Scenes[id], I = BT.Ink, keep = I.queue, born = [], late = [], kid = { mood: 'rattled', moodT: 0.6, enraged: 1, hp: 0, hurt: 1, talk: 0, look: { x: 0, y: 60 }, lift: 0, beat: 0, load: 0, cross: 0, flood: 1, calm: false }, tiny = Object.assign(sheet(), { width: 2, height: 2 }).getContext('2d'), wide = Object.assign(sheet(), { width: 390, height: 844 }).getContext('2d');
  I.queue = Object.assign([], { born }); try { S.build(); } finally { I.queue = null; }
  try { for (const w of ['classroom', 'student']) S[w](tiny, 0, kid); born.filter((q) => q.paint).forEach((q, i) => { const real = q.paint; q.paint = (...a) => { late.push(i); return real.apply(q, a); }; }); for (const w of ['classroom', 'student']) S[w](wide, 9, kid); eq(late, []); } finally { I.queue = keep; if (S.free) S.free(); }
}));

/* ------------------------------------------------------------ looking ahead */
/* needs() in src/game.js goes through a scene with shapes that do not fill. A picture painted by that would be kept half empty: Rhodes' map in color was dots and an X without paper */
test('looking at what a picture needs paints nothing', () => {
  const I = BT.Ink, q = BT.Figure.sprite((c) => BT.Figure.dot(c, 4, 4, 3, 3, '#000'), [0, 0, 9, 9]); I.dry = true; try { q.draw(g); } finally { I.dry = false; } eq(q.painted, false); q.draw(g); eq(q.painted, true); q.free();
  eq(/Ink\.dry = true/.test(require('fs').readFileSync(require('path').join(__dirname, '../src/game.js'), 'utf8')), true);
});
done();

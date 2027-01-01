/* The films of a fight (src/gfx/go.js): whatever follows whatever, and however little an event says, everybody hears what has happened, once, and whoever has asked gets his answer.   bun tests/films.js
   Nothing is painted here: a canvas that takes everything. What it looks like is seen in tools/film.mjs */
const { BT, test, eq, ok, done } = require('./lab.js'), path = require('path');
const pen = (c) => new Proxy({}, { get: (o, k) => (k === 'canvas' ? c : k in o ? o[k] : k === 'measureText' ? () => ({ width: 50 }) : k === 'getTransform' ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => pen(c)), set: (o, k, v) => { o[k] = v; return true; } });
const sheet = () => { const c = { width: 1, height: 1, style: {} }; const g = pen(c); c.getContext = () => g; return c; };
Object.assign(globalThis, { window: globalThis, devicePixelRatio: 2, document: { createElement: sheet, fonts: { check: () => true } }, Path2D: class { constructor() { return pen(this); } } });
const canvas = sheet(), g = canvas.getContext('2d'), nothing = () => {}, X = (r, c) => ({ r, c, id: r * 3 + c + 1 });
BT.Stage = { canvas, calm: false, screen: nothing, view: { W: 390, H: 700, dpr: 2, z: 1, s: 0.62, cx: 195, top: 40, desk: 290, grid: 300, x0: 45, y0: 300, stripY: 610, strip: 90, safe: { top: 0, bottom: 0 } } };
require(path.join(__dirname, '../src/gfx/ink.js')); BT.Look = { X: nothing, O: nothing, v: () => 0, art: { X: nothing, O: nothing } }; let throws = false;
BT.Board = { at: (r, c) => ({ x: 95 + c * 100, y: 350 + r * 100, size: 100 }), draw: nothing, over: nothing, hide: nothing, count: nothing }; BT.Hud = { draw: nothing, count: nothing, spot: () => ({ x: 30, y: 640, w: 40 }) };
BT.Doodles = { draw: nothing, list: null }; const who = (g2, t, s) => { if (throws) throw new Error('nobody can paint this'); BT.Doodles.draw(g2, t, { eyes: [[-50, -150, 30], [50, -150, 30]], mouth: [0, -90, 50], chin: [0, -60], brow: [0, -200, 60], top: [0, -230, 90, 60] }); };
BT.Scenes = { math: { world: nothing, classroom: nothing, boss: who, student: who, bossHand: nothing, studentHand: nothing } };
require(path.join(__dirname, '../src/gfx/epic.js')); require(path.join(__dirname, '../src/gfx/go.js')); const Go = BT.Go, answers = [], error = console.error;

const line = (k = 0, more = {}) => Object.assign({ t: 'go', k, ink: 30, press: 2, damage: 60, lines: [{ dir: 'h', len: 3, cells: [X(1, 0), X(1, 1), X(1, 2)] }], parts: [{ line: 0, r: 1, c: 0, ink: 10 }, { line: 0, r: 1, c: 1, ink: 10 }, { line: 0, r: 1, c: 2, ink: 10 }, { line: 0, press: 2 }] }, more);
const blow = () => [line(), { t: 'clear', who: 'X', cells: [X(1, 0), X(1, 1), X(1, 2)], soaks: [] }, { t: 'hit', damage: 60, tier: 3, hp: 40 }], rounds = (n = 2) => [{ t: 'phase', n }, { t: 'say' }], theirs = () => [{ t: 'his', hearts: 3, lines: [{ cells: [X(0, 0), X(0, 1), X(0, 2)] }] }, { t: 'clear', who: 'O', cells: [X(0, 0), X(0, 1), X(0, 2)] }, { t: 'hurt', hearts: 3 }], won = () => [{ t: 'win' }];
/* one film after the other, each for `secs` seconds, or to its end if there is no number: then the next one comes. Every event is heard once, and none is left out */
let now = 0; const frame = (dt = 1 / 30) => { now += dt; Go.draw(g, now, dt); };
function show(list, o = {}) {
  Go.clear(); const D = o.nobody ? null : { foe: { subject: 'math', boss: true, hpMax: 100 }, size: { rows: 3, cols: 3 } }, heard = [], wants = [], waits = [];
  for (const [how, events, secs, then] of list) {
    const e = events && events.filter(Boolean); wants.push(...(e || [])); let there = false; const p = Go[how](events, o.bare ? undefined : { run: { duel: D }, play: (q) => { heard.push(q); if (o.deaf) throw new Error('nobody listens'); }, then, sfx: nothing, buzz: nothing, act: { must: nothing } }); ok(p && p.then, how + ' gives no answer'); const F = Go.film;
    waits.push(how); answers.push(p.then(() => { there = true; })); setTimeout(() => { if (!there) { console.log(`  NO    ${how} after ${waits.join(', ')}: whoever has asked waits forever`); process.exitCode = 1; } }, 400);
    if (secs === undefined) { let n = 0; while (Go.busy && n++ < 400) frame(); ok(!Go.busy, how + ' has no end'); } else for (let u = 0; u < secs; u += 1 / 30) frame();
  }
  Go.clear(); ok(!Go.busy, 'something is still going on'); if (o.bare) return; eq(heard.length, wants.length, 'how many have been heard'); wants.forEach((e) => eq(heard.filter((q) => q === e).length, 1, 'heard: ' + e.t));
}
const KIND = { play: blow, down: rounds, theirs, out: won };

test('every film by itself', () => Object.keys(KIND).forEach((how) => show([[how, KIND[how]()]])));
test('every film after every film, whether it was over, in the middle, or has not begun', () => Object.keys(KIND).forEach((a) => Object.keys(KIND).forEach((b) => [undefined, 0.7, 0.1, 0].forEach((secs) => ['win', 'phase', null].forEach((then) => show([[a, KIND[a](), secs, then], [b, KIND[b]()]]))))));
test('two rounds that end one right after the other', () => { show([['play', blow(), undefined, 'phase'], ['down', rounds(2)], ['down', rounds(3)], ['out', won()]]); show([['down', rounds(2), 0.8], ['down', rounds(3), 0.2], ['down', rounds(3)]]); });
test('a chain: the next one begins while the head is still flying', () => show([['play', blow().concat([line(1)], blow().slice(1), [line(2)], blow().slice(1)), undefined, 'phase'], ['down', rounds()]]));
test('nobody sits there, and nobody has said anything', () => Object.keys(KIND).forEach((a) => { show([[a, KIND[a]()], ['down', rounds()]], { nobody: true }); show([[a, KIND[a]()]], { bare: true }); show([[a, []]]); show([[a, undefined]]); show([[a, [null, undefined]]]); }));
test('events that hold only a part of what belongs to them', () => {
  const bare = [{ t: 'go' }, { t: 'go', lines: [{}, null, { dir: 'nowhere', cells: [X(0, 0)] }], parts: [null, {}] }, { t: 'clear' }, { t: 'hit' }, { t: 'his' }, { t: 'his', lines: [{}, null] }, { t: 'clear', who: 'O' }, { t: 'clear', who: 'O', cells: [null, {}] }, { t: 'hurt' }, { t: 'phase' }, { t: 'phase', solo: true }, { t: 'win' }, { t: 'say' }, { t: 'mark' }, {}];
  Object.keys(KIND).forEach((how) => { bare.forEach((e) => show([[how, [Object.assign({}, e)]], ['down', rounds()]])); show([[how, bare.map((e) => Object.assign({}, e))]]); });
});
test('many blows in one: the last of them comes after the light, and is heard all the same', () => show([['play', blow().concat(Array.from({ length: 12 }, () => ({ t: 'hit', damage: 1, hp: 1 }))), undefined, 'phase']]));
test('whoever cannot be painted does not stop the fight', () => { console.error = nothing; throws = true; try { Object.keys(KIND).forEach((a) => show([[a, KIND[a]()], ['down', rounds()]])); } finally { throws = false; console.error = error; } });
test('neither does a picture, a page or a phone that breaks', () => {
  const { Board, Hud, Look } = BT, broken = () => { throw new Error('broken'); }; console.error = nothing;
  try { for (const o of [{ Board: { at: broken, draw: broken, hide: broken, count: broken, over: broken } }, { Hud: { draw: broken, count: broken, spot: broken } }, { Look: { X: broken, O: broken, v: broken, art: { X: broken, O: broken } } }]) { Object.assign(BT, o); Object.keys(KIND).forEach((a) => show([[a, KIND[a]()], ['down', rounds()]])); Object.assign(BT, { Board, Hud, Look }); } show([['play', blow()], ['out', won()]], { deaf: true }); } finally { Object.assign(BT, { Board, Hud, Look }); console.error = error; }
});
test('less motion: the same, only still', () => { BT.Stage.calm = true; try { Object.keys(KIND).forEach((a) => show([[a, KIND[a]()], ['down', rounds()]])); } finally { BT.Stage.calm = false; } });
/* the two wide glasses, a table's and a phone's: every film, and every film turned on its side and back while it runs. A picture that fails is said to console.error and the film goes on without it, so that is counted too */
const UP = BT.Stage.view, DESK = { W: 1280, H: 800, dpr: 1, z: 1.4, s: 1, cx: 370, side: true, short: false, flip: false, top: 60, desk: 660, foot: 660, hero: [0, 60, 740, 608], lip: [0, 0, 740, 696], pl: 745, pr: 1270, pt: 66, pb: 650, pcx: 1007, grid: 560, x0: 727, y0: 80, stripY: 660, strip: 140, left: 0, safe: { top: 0, bottom: 0, left: 0, right: 0 } };
const SHORT = { W: 896, H: 350, dpr: 1, z: 1, s: 0.55, cx: 200, side: true, short: true, flip: false, top: 32, desk: 300, foot: 258, hero: [0, 32, 404, 226], lip: [0, 0, 404, 286], pl: 408, pr: 745, pt: 6, pb: 344, pcx: 576, grid: 330, x0: 411, y0: 10, stripY: 258, strip: 92, left: 0, safe: { top: 0, bottom: 0, left: 0, right: 0 } };
const across = (f) => { const bad = []; console.error = (...a) => bad.push(a.map(String).join(' ')); try { f(); } finally { BT.Stage.view = UP; console.error = error; } eq(bad.length, 0, 'pictures that failed, the first: ' + bad[0]); };
test('across, on a table and on a phone', () => across(() => [DESK, SHORT].forEach((v) => { BT.Stage.view = v; Object.keys(KIND).forEach((how) => show([[how, KIND[how]()]])); })));
test('turned while it runs', () => across(() => [DESK, SHORT].forEach((v) => Object.keys(KIND).forEach((how) => {
  Go.clear(); BT.Stage.view = UP; const list = KIND[how](), heard = []; Go[how](list, { run: { duel: { foe: { subject: 'math', boss: true, hpMax: 100 }, size: { rows: 3, cols: 3 } } }, play: (e) => { heard.push(e); }, sfx: nothing, buzz: nothing, act: { must: nothing } });
  let n = 0; while (Go.busy && n++ < 400) { if (n % 9 === 0) BT.Stage.view = BT.Stage.view === UP ? v : UP; frame(); } ok(!Go.busy, how + ' has no end'); eq(heard.length, list.length, how); Go.clear();
}))));
test('a thumb that is in a hurry', () => Object.keys(KIND).forEach((a) => { Go.clear(); const heard = [], list = KIND[a](); Go[a](list, { run: {}, play: (e) => { heard.push(e); } }); for (let i = 0; i < 90 && Go.busy; i++) { Go.rush(); frame(0.02); } eq(heard.length, list.length, a); Go.clear(); }));
Promise.all(answers).then(() => { done(); });

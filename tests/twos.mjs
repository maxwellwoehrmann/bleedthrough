/* The switch "Graphics: Half" (the settings, on 2s; src/game.js, onTwos): off unless somebody wants it, twelve drawings a second, a poke is seen at once, turned phones and the other thumb, and no sheet is kept when it is off.
   node tests/twos.mjs   (everybody, one by one, and their hands: tools/twos.mjs) */
import { open } from '../tools/rig.mjs'; let bad = 0; const ok = (is, what, q) => { if (!is) bad++; console.log(`${is ? 'fine' : 'NO  '}  ${what}: ${JSON.stringify(q)}`); };
await Promise.all([['gym', false, [414, 794], 2], ['drama', true, [1280, 800], 1]].map(async ([subject, boss, view, dpr]) => {
  const R = await open({ view, dpr }); await R.fight({ subject, boss, period: 2, hearts: 60, seed: 7 }); await R.go(1.6);
  await R.ev((b) => { window.__all = true; const I = BT.Ink, real = I.canvas, made = []; I.canvas = (...a) => { const c = real(...a); made.push(c); return c; }; window.__sheets = () => made.filter((c) => c.glass && c.width > 0).length; const sc = BT.Scenes[BT.Game.run.duel.foe.subject], k = b ? 'bossHand' : 'studentHand', hand = sc[k]; window.__n = 0; sc[k] = function (...a) { window.__n++; return hand.apply(this, a); }; }, boss);
  const look = async (s) => { await R.ev(() => { window.__n = 0; }); await R.go(s); return R.ev(() => [window.__n, window.__sheets()]); }, set = (k, v) => R.ev(([k, v]) => BT.UI.setPref(k, v), [k, v]), held = ([n, s]) => n >= 9 && n <= 13 && s === 3; let q;
  ok(!(await R.ev(() => BT.Stage.twos)), `${subject}, off unless somebody wants it`, false); q = await look(1); ok(q[0] >= 25 && !q[1], 'off: every picture is drawn, no sheets', q);
  await set('twos', true); await R.go(0.3); q = await look(1); ok(held(q), 'on: twelve a second, three sheets', q);
  const [x, y, w, h] = await R.ev(() => BT.Stage.view.hero); await R.ev(() => { window.__n = 0; }); await R.page.mouse.click(x + w / 2, y + h * 0.55); await R.go(1 / 30); q = await R.ev(() => window.__n); ok(q >= 1, 'a poke is seen at once', q);
  await set('lefty', true); await R.go(0.6); q = await look(1); ok(held(q), 'the other thumb', q); await set('lefty', false);
  await R.page.setViewportSize({ width: view[1], height: view[0] }); await R.go(0.6); q = await look(1); ok(held(q), 'turned', q);
  q = await R.ev(() => BT.util.store.get('settings', {}).twos); ok(q === true, 'it is kept', q); await set('twos', false); await R.go(0.1); q = await look(1); ok(q[0] >= 25 && !q[1], 'off again, and the sheets are gone', q); ok(!R.bad.length, 'no mistakes', R.bad.slice(0, 3));
  /* the choice of the thumb is gone: an old save that had the left one opens like everybody's */
  await R.page.addInitScript(() => localStorage.setItem('bleedthrough.settings', '{"music":0.5,"lefty":true}')); await R.page.reload(); await R.page.waitForFunction(() => window.BT && BT.UI && BT.UI.prefs && BT.Stage && BT.Hud, null, { timeout: 20000 }); q = await R.ev(() => { BT.UI.setPref('speed', 1); BT.UI.setPref('speed', 1); return [!!BT.Stage.lefty, !!BT.Hud.lefty, !!document.querySelector('.lefty'), BT.UI.prefs.music, 'lefty' in BT.util.store.get('settings', {})]; }); ok(JSON.stringify(q) === '[false,false,false,0.5,false]', 'an old save with the left thumb', q); await R.close();
}));
console.log(bad ? bad + ' not fine' : 'all of it is fine'); process.exit(bad ? 1 : 0);

/* TIC TAC GO: Eddie's counter. He stands over it with his coat open (src/cine/stall.js), and what you look at lies on it.

     UI.stall(run, {on}) -> resolves when everything is said and you want to go. The door and the flush belong to Cine.stall.enter and leave
         on({kind, id, events}) after every change: buy swap sell tape upgrade shake leave (tape: in the bag, and something of his may have been bought with it)

   One screen, and the strip below it is the one from the desk and the fight (UI.night in src/ui/desk.js):
     the coat      seven things on seven hooks, and two slips: one shakes the coat, the other one has his red pen on it and makes something of yours better: which one is on the counter then. What you can pay for is lit, the rest of the stall is night
     the counter   one scrap about whatever you touched last. When you come in it is the best thing you can pay for: one wish a visit, and he knows which
     the strip     the yellow button says what it costs. The way out is always on the left, and after a deal nothing lies under the yellow button until you touch something again. Below, what you carry: a tap on one of
                   yours, and he makes it better, or takes it off you
   When it lies across, his coat is on one side and the scrap hangs on the wall beside him, higher than wide. Cine.stall.at says where, in stage pixels, and in here everything is in the units of BT.Stage.ui: here() makes the one of the other.
   R.stall knows everything, this file only shows it. Closed in the middle of it, it opens again from the run alone. Turned in the middle of it, there is a new table: whatever was being looked at is kept outside of it. */
(function (BT) {
  'use strict';
  const UI = BT.UI, R = BT.Rules, { sfx, calm } = UI.fx, { clamp, outBack, outCubic, inCubic } = BT.Ink, W = () => R.WORDS || {}, put = (s, v) => (W().put ? W().put(s, v) : String(s)), curly = (s) => (W().curly ? W().curly(s) : s), buzz = (n) => { if (navigator.vibrate && !calm()) navigator.vibrate(n); };
  const SAY = { buy: 'BUY', swap: 'SWAP', better: 'UP TO {grade}', short: '{n} SHORT', best: 'IT IS PERFECT', out: 'FLUSH', outSub: 'and out', trade: 'SELL IT', keep: 'KEEP IT', shake: 'SHAKE IT', once: 'ONLY {n} A VISIT', top: 'IT IS AN A+', shakeName: 'Shake the coat', raiseName: 'Upgrade', which: 'WHICH ONE?', others: 'OTHERS', next: 'ANOTHER ONE', none: 'NOTHING LEFT' }, word = (k, v) => put((W().counter || {})[k] || SAY[k], v || {});
  UI.css(`.sheet.stall .panel { position: absolute; inset: 0; margin: 0; width: 100%; height: 100%; max-width: none; max-height: none; padding: 0; background: none; border: 0; transform: none; animation: none; overflow: hidden; touch-action: none; } .stall .panel > .skin { display: none; } .stall .panel > .ptable, .stall .panel > .pbtn { position: absolute !important; margin: 0; } .stall.leaving { animation: none; opacity: 0; }`);

  // ================================================================ his voice
  /* old keys stand in for new ones until those are written */
  const LIKE = { mark: 'buy', contraband: 'buy', tape: 'buy', swap: 'buy', melt: 'buy', raise: 'regrade', shake: 'reroll', shakeAgain: 'reroll', again: 'greet', last: 'greet', full: 'greet', poor: 'greet', short: 'broke' }, HIS = {};
  function voice(run) {
    const mem = run.said || HIS; let at = 0;
    return {
      get at() { return at; }, set at(v) { at = v; },
      line(k, v) { const E = R.EDDIE || {}, list = E[k] || E[LIKE[k]]; if (!list || (Array.isArray(list) && !list.length)) return ''; const s = Array.isArray(list) ? (R.fresh ? R.fresh(mem, 'eddie' + k, list, Math.random) : list[0]) : list; return put(s, v); },
      say(k, v) { const s = typeof k === 'string' ? this.line(k, v) : k && k[0]; if (s) { at = performance.now(); BT.Cine.stall.say(s); } return s; },
      /* once in a visit, once in a day */
      first: (key) => (mem['eddie:' + key] ? false : (mem['eddie:' + key] = 1)), knows: (key) => !!mem['eddie:' + key],
    };
  }

  // ================================================================ across
  const lies = () => !!BT.Stage.ui.side, here = (q) => { const z = 1 / (BT.Stage.ui.scale || 1); return { x: q.x * z, y: q.y * z, w: q.w * z, h: q.h * z }; };
  /* picture, words, name: the first of these that fits. The picture is what gives way */
  const HANG = { desk: [[232, 24, 36], [208, 23, 34], [184, 22, 32], [160, 21, 30], [136, 20, 28], [112, 19, 26]], low: [[116, 18, 23], [106, 17.5, 22], [96, 17, 21.5], [86, 17, 21], [76, 16.5, 20.5], [66, 16, 20], [56, 16, 20], [46, 16, 19.5]] };
  const wall = () => { const low = BT.Stage.ui.short, q = here(BT.Cine.stall.at.paper), p = low ? 5 : 18; return { x: q.x + q.w / 2, y: q.y + (low ? 0 : 4), w: Math.min(q.w - 2 * p, low ? 290 : Math.max(420, Math.min(500, q.w * 0.78))), h: q.h - (low ? 5 : 22), low, all: q.w - 2 * p }; };
  const hang = (s, A) => { let m; for (const [ps, size, nz] of HANG[A.low ? 'low' : 'desk']) { m = UI.night.plan(s, A.w, { ps: Math.min(ps, A.w - 26), size, nz, tall: true }); if (m.need <= A.h) break; } return m; };

  /* what the paper lies on: the tiles in front of his stall. Painted once for a glass of this size, and never again while it stays like that */
  let under = null; function grounds(w, h, low, d) {
    const key = [w, h, low, d].map(Math.round).join(); if (under && under.key === key) return under.cv; if (under) BT.Ink.drop(under.cv); const cv = BT.Ink.canvas(w * d, h * d); BT.Skin.stay(cv, (g) => { g.scale(d, d); BT.Cine.stall.ground(g, w, h, low); }); under = { key, cv }; return cv;
  }

  // ================================================================ the counter
  UI.stall = (run, o = {}) => {
    const Q = UI.night, V = voice(run), S = BT.Cine.stall, { N } = Q, on = (kind, id, events) => { if (o.on) o.on({ kind, id, events: events || [] }); }; let deals = 0, look = null, seen = {}, told = false, anew = null, out = null, sure = false, came = false, quiet = 0;      // out: which of yours goes. sure: he asks whether you mean it. came: he has held something out to you already. quiet: until then his coat is shut and shaken. anew: from the bag to the counter that stands there now. The phone may have been turned in the meantime
    /* what he would hold out to you: of everything you can pay for, what goes with what you have, and then what is rare */
    const best = (v) => { let top = null, most = -1; v.wares.forEach((w, i) => { if (!w || w.sold || !w.can || w.room === 'full') return; const n = (R.fits ? R.fits(run, w.id, w.kind).score * 6 : 0) + w.price + (w.kind === 'contraband' ? -4 : 0); if (n > most) { most = n; top = i; } }); return top; };
    return Q.screen({ full: false, hatch: false, label: "Eddie's stall", cls: 'stall' }, (p, done, lay) => {
      const D = lay(run, () => {}, { alpha: true, airy: true, room: () => { const A = wall(); return { x: A.x - A.w / 2, y: A.y, w: A.w, h: A.h }; }, back(g) { if (lies()) return; const t = S.sheetTop; g.fillStyle = N.ink; g.fillRect(0, t, D ? D.T.W : 9999, 9999); if (D && D.B) g.drawImage(grounds(D.T.W, D.T.H - t, D.B.y0 - t, D.T.D), 0, t, D.T.W, D.T.H - t); } }), { T, B } = D, layer = p.closest('.layer') || p; const born = performance.now(); let v = R.stall.view(run), card = null, busy = false, gone = false, asked = 0, idle = 0; D.on = null; D.own = '';
      const hooks = Array.from({ length: 9 }, () => T.add({ x: 0, y: 0, z: 20, draw() {} })), tiles = Array.from({ length: 12 }, () => T.add({ x: 0, y: 0, z: 30, draw() {} })), priceOf = (id) => (v.sells.find((q) => q.ids.includes(id)) || {}).price;
      let laid = false; const net = (ev) => ev.filter((e) => e.t === 'candy').reduce((n, e) => n + e.delta, 0);

      // ---- the coat: buttons over what hangs there. What you can pay for is lit
      function coat() { const q = S.spots().map(here); S.stock(v.wares.map((w) => (w ? Object.assign({}, w, { style: null }) : null)), v.shake, v.upgrade); hooks.forEach((b, i) => { const s = q[i], w = v.wares[i]; T.unbutton(b); if (i < 7 && (!w || w.sold)) return; b.x = s.x + s.w / 2; b.y = s.y + s.h / 2; const n = i < 7 ? Q.thingOf(w.id, w.kind).name + ', ' + w.price + ' candy' : i < 8 ? word('shakeName') + ', ' + v.shake.price + ' candy' : word('raiseName') + ', ' + v.upgrade.price + ' candy'; T.button(b, { id: i < 7 ? 'ware' + i : i < 8 ? 'shake' : 'raise', label: n, w: s.w, h: s.h, tap: () => (i < 7 ? tap(i) : i < 8 ? rattle() : red()) }); }); }
      function tap(i) {
        if (busy || gone) return; idle = 0; if (look && look.ware === i) { if (card) card.play(); return; } look = { ware: i }; out = null; const w = v.wares[i]; sfx('paper_land', { pitch: 5, vol: 0.7 }); buzz(5); draw(); const key = { mark: 'lookMark', contraband: 'lookContraband' }[w.kind];
        if (key && !seen[key]) { seen[key] = 1; V.say(key); } else if (w.kind === 'trinket' && !seen.fits && R.synergyOf && run.tape > 0 && run.trinkets.some((id) => id !== w.id && !R.pairOf(run, id) && R.synergyOf(id, w.id, run))) { seen.fits = 1; S.act('nod'); V.say('fits'); }
      }
      function rattle() { if (busy || gone) return; idle = 0; look = { shake: 1 }; out = null; S.act('tug'); sfx('flap'); draw(); if (!seen.shake) { seen.shake = 1; V.say('lookShake'); } }
      /* his red pen: which one is to get better? */
      function red() { if (busy || gone) return; idle = 0; look = { raise: 1 }; out = null; sure = false; S.act('nod'); sfx('paper_land', { pitch: 4, vol: 0.7 }); buzz(5); draw(); if (!seen.raise) { seen.raise = 1; V.say(v.upgrade.used ? 'once' : 'lookRaise'); } }
      const better1 = () => v.upgrade.list.filter((q) => !q.same), boxed = (id) => { if (run.box && run.box.id === id && !seen.box) { seen.box = 1; V.say('box'); return true; } return false; }, choose = (id) => { if (busy || gone) return; idle = 0; look = { mine: id, red: 1 }; boxed(id); out = null; sfx('paper_land', { pitch: 3, vol: 0.7 }); buzz(5); draw(); };
      function mine(q) { if (look && look.raise && !busy && !gone && q.ids && q.of === 'trinket') { const id = q.ids.find((k) => better1().some((z) => z.id === k)); if (id && !v.upgrade.used) { choose(id); return; } } if (busy || gone || !q.ids) return; idle = 0; sure = false; if (q.of === 'contraband' || q.of === 'mark') { D.mine(q); return; } const next = look && look.mine === q.ids[0] && q.ids[1] ? q.ids[1] : q.ids[0]; look = { mine: next }; out = null; sfx('paper_land', { pitch: 3, vol: 0.7 }); buzz(5); draw(); if (!boxed(next) && !seen.yours) { seen.yours = 1; V.say('lookYours'); } }

      // ---- the counter: one scrap
      /* another one in its place: the old one is gone in the same moment. It used to slide away below the new one, and wherever that was smaller it could be seen flickering under its edge. from: how far above its place a paper starts */
      let from = 46;
      function put1(s, key, next) {
        if (card && card.key === key) return; const old = card, off = () => { T.remove(old); old.free(); }; card = null; from = old ? 10 : 46; if (old) { T.unbutton(old); if (s || next) off(); else Q.glide(T, old, { y: T.H + old.h }, 130, inCubic).then(off); } if (!s) return;
        if (lies()) { const A = wall(), m = hang(s, A), h = Math.round(clamp(Math.max(m.need, A.low ? 150 : 380), 0, A.h)); lie(s, key, m, A.w, h, A.x, A.y + A.h / 2); return; }
        const top = S.sheetTop, w = Math.min(T.W - 26, 440), room = B.y0 - top - (D.low ? 12 : 26), sizes = room < 200 ? [{ ps: 118, size: 18, nz: 25 }, { ps: 104, size: 17, nz: 23 }, { ps: 90, size: 16, nz: 21, lines: 6 }] : [{ ps: 154, size: 20, nz: 30 }, { ps: 140, size: 19, nz: 27 }, { ps: 118, size: 17, nz: 24, lines: 7 }]; let m; for (const q of sizes) { m = Q.plan(s, w, q); if (m.need <= room) break; }
        const h = Math.round(clamp(Math.max(m.need, room < 200 ? 150 : 200), 0, room)); lie(s, key, m, w, h, T.W / 2, top + (B.y0 - top - h) / 2 + h / 2 + 1);
      }
      function lie(s, key, m, w, h, x, y) {
        const c = Q.card(s, m, w, h, 1), seen1 = D.turned && !laid, q = card = Q.scrap(D, s, c, Q.paperOf(c, w, h), x, y - from, { rot: 0.02, z: 24, key }); laid = true; Q.glide(T, q, { y, rot: -0.006 }, 150, outBack).then(() => { if (card === q && told && !seen1) q.play(); });
        T.button(q, { id: 'words', label: `${s.name}. ${s.plain || s.text}`, w, h, tap: (e) => { const z = q.under(e); if (z) D.explain(z); else { D.hush(); q.play(); } }, long: () => !busy && !gone && D.words(q) }); UI.live(`${s.name}. ${s.plain || s.text}`);
      }
      /* one scrap with everything of yours that could be better, and what it would be then */
      function put2(list, words, key) {
        if (card && card.key === key) return; put1(null, null, true); if (lies()) { stand2(list, words, key); return; } const top = S.sheetTop, w = Math.min(T.W - 26, 440), room = B.y0 - top - (D.low ? 12 : 26), low = room < 200, nz = low ? 23 : 29, tx = low ? 16 : 18, n = list.length, per = n > 10 ? 6 : n > 5 ? 5 : Math.max(4, n), rows = Math.max(1, Math.ceil(n / per)), y0 = nz + tx + (low ? 16 : 24), side = n ? Math.min((w - 28) / per, (room - y0 - 6) / rows - 20, 88) : 0, h = Math.round(clamp(y0 + rows * (side + 20) + 8, low ? 110 : 140, room)), at = (i) => { const j = Math.floor(i / per), m = Math.min(per, n - j * per), step = (w - 28) / Math.max(m, Math.min(per, 4)); return { x: w / 2 + (i % per - (m - 1) / 2) * step, y: y0 + j * (side + 20) + side / 2 }; };
        const paint = (g) => { BT.Paper.print(g, word('raiseName'), 18, nz + 4, nz, N.ink); BT.Paper.line(g, `18,${nz + 11},1.4 ${18 + Q.wide(word('raiseName'), nz) * 0.5},${nz + 12.5},4.4 ${22 + Q.wide(word('raiseName'), nz)},${nz + 10},1.4`, '#d3231b', { seed: 5, rough: 0.6 }); BT.Paper.flow(g, words, 18, nz + tx + 15, w - 36, { size: tx, gap: tx * 1.17, lines: n ? 1 : 3, min: 14, color: N.ink });
          list.forEach((q, i) => { const a = at(i), x = a.x, y = a.y + side / 2 + 11; Q.pic(g, q.id, 'trinket', a.x, a.y, side * 0.86); const l = Q.GRADES()[q.from], r = Q.GRADES()[q.to]; Q.text(g, l, x - 12, y, 16, '#7b7083', 'right'); BT.Paper.line(g, `${x - 8},${y - 5},1.6 ${x + 6},${y - 5.4},3`, N.ink); BT.Paper.line(g, `${x + 1},${y - 10},1.4 ${x + 7},${y - 5.2},3 ${x + 1},${y - 1},1.4`, N.ink); Q.text(g, r, x + 12, y, 20, N.blue, 'left'); }); };
        const s = { id: 'raise', of: 'coat', name: word('raiseName'), text: words }, c = { key, kind: 'corner', o: { seed: 'raise', from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, margin: 24, wild: 3, line: nz + tx + 19, gap: tx * 1.17, paint }, px: 0, py: 0, ps: 0, spots: [] }, y = top + (B.y0 - top - h) / 2 + h / 2 + 1, q = card = Q.scrap(D, s, c, Q.paperOf(c, w, h), T.W / 2, y - from, { rot: 0.02, z: 24, key, empty: true });
        Q.glide(T, q, { y, rot: -0.006 }, 150, outBack); T.button(q, { id: 'words', label: `${s.name}. ${words}`, w, h, tap: () => D.hush() }); UI.live(`${s.name}. ${words}`); choices(list, at, q.x - w / 2, y - h / 2 + 10, side);
      }
      /* the same on a paper that is higher than wide */
      function stand2(list, words, key) {
        const A = wall(), { low } = A, n = list.length, w = low && n > 8 ? Math.min(A.all, 350) : A.w, P = BT.Paper, nz = low ? 24 : 36, x0 = low ? 14 : 24, known = P.flow(P.ruler(), words, 0, 0, w - 2 * x0, { size: low ? 17 : 21, dry: true, lines: 6, min: 16 }), gap = known.size * 1.17, y1 = (low ? 8 : 18) + nz * 0.78, y2 = y1 + (low ? 9 : 14) + known.size, y0 = y2 + (known.n - 1) * gap + (low ? 9 : 22), most = low ? 74 : 140, g2 = low ? 21 : 30;
        let per = 1, side = 0; for (let j = 1; j <= Math.max(1, n); j++) { const z = Math.min((w - 2 * x0 + 8) / j - 8, (A.h - y0 - 8) / Math.ceil(n / j) - g2 - 4, most); if (z > side - 0.5) { per = j; side = z; } } const rows = Math.ceil(n / per), h = Math.round(clamp(n ? y0 + rows * (side + g2 + 4) + (low ? 6 : 14) : y0 + 10, low ? 120 : 200, A.h)), more = rows ? (h - y0 - rows * (side + g2 + 4)) / rows : 0, at = (i) => { const j = Math.floor(i / per), m = Math.min(per, n - j * per), step = Math.min((w - 2 * x0 + 8) / per, side * 1.5 + 8); return { x: w / 2 + (i % per - (m - 1) / 2) * step, y: y0 + j * (side + g2 + 4 + more * 0.5) + side / 2 }; };
        const paint = (g) => { const e = Q.wide(word('raiseName'), nz); P.print(g, word('raiseName'), x0, y1, nz, N.ink); P.line(g, `${x0},${y1 + 6},1.6 ${x0 + e * 0.5},${y1 + 7.6},4.6 ${x0 + e + 4},${y1 + 5},1.6`, '#d3231b', { seed: 5, rough: 0.6 }); P.flow(g, words, x0, y2 + (low ? 1 : 4), w - 2 * x0 + 1, { size: known.size, gap, lines: known.n, color: N.ink });
          const thin = (w - 2 * x0 + 8) / per < 56;      // two grades and an arrow would run into the ones beside them: then only the new one
          list.forEach((q, i) => { const a = at(i), z = low ? 1 : 1.35, x = a.x - (thin ? 11 : 0), y = a.y + side / 2 + 12 * z; Q.pic(g, q.id, 'trinket', a.x, a.y, side * 0.94); if (!thin) Q.text(g, Q.GRADES()[q.from], x - 12 * z, y, 16 * z, '#7b7083', 'right'); P.line(g, `${x - 8 * z},${y - 1},${1.6 * z} ${x + 6 * z},${y - 1.4},${3 * z}`, N.ink); P.line(g, `${x + z},${y - 6 * z},${1.4 * z} ${x + 7 * z},${y - 1.2},${3 * z} ${x + z},${y + 3.4 * z},${1.4 * z}`, N.ink); Q.text(g, Q.GRADES()[q.to], x + 12 * z, y, 20 * z, N.blue, 'left'); }); };
        const s = { id: 'raise', of: 'coat', name: word('raiseName'), text: words }, c = { key, kind: 'corner', o: { seed: 'raise', from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, margin: 24, wild: 3, line: Math.round(y2 + 5), gap, paint }, px: 0, py: 0, ps: 0, spots: [] }, y = A.y + A.h / 2, q = card = Q.scrap(D, s, c, Q.paperOf(c, w, h), A.x, y - from, { rot: 0.02, z: 24, key, empty: true });
        Q.glide(T, q, { y, rot: -0.006 }, 150, outBack); T.button(q, { id: 'words', label: `${s.name}. ${words}`, w, h, tap: () => D.hush() }); UI.live(`${s.name}. ${words}`); choices(list, at, A.x - w / 2, y - h / 2 + g2 / 2, side);
      }
      function choices(list, at, x, y, side) {
        list.forEach((t, i) => { const a = at(i), z = tiles[i]; if (!z) return; z.x = x + a.x; z.y = y + a.y; T.button(z, { id: 'better:' + t.id, label: `${curly(R.TRINKETS[t.id].name)}, ${Q.GRADES()[t.from]} to ${Q.GRADES()[t.to]}`, w: Math.max(44, side), h: side + 20, tap: () => choose(t.id) }); });
      }
      const about = (w) => { const s = Q.about(run, w.id, w.kind); return s; }, broke = (n) => { S.act('broke'); V.say('short', { n }); sfx('deny'); };

      anew = (keep) => { if (gone) return; B.candy = run.candy; B.hearts = run.hearts; B.sync(); busy = false; if (!keep) out = null; v = R.stall.view(run); coat(); draw(); };
      /* the roll of tape: what he holds out to you is taped to one of yours at once, and paid for, or two of yours are, and it still hangs there */
      async function tapeUp() {
        if (busy) return; busy = true; const i = look.ware, w = v.wares[i], tv = run.tv; let ev = null; await UI.case(run, { on: (e) => on('tape', null, e), tape: true, fresh: { id: w.id, price: w.price, take: (to) => { ev = R.stall.buy(run, i, { tape: to }); return ev; } } });
        if (run.stall.wares[i].sold && !D.over && card) { busy = false; deal(ev); } else anew(run.tv === tv);
      }
      function draw() {
        if (gone) return; v = R.stall.view(run); D.hush(); tiles.forEach((z) => T.unbutton(z)); const w = look && look.ware !== undefined ? v.wares[look.ware] : null; if (w && w.sold) look = null; S.pick(look ? (look.shake ? 7 : look.raise || look.red ? 8 : look.ware === undefined ? null : look.ware) : null); const kind = w && !w.sold && w.kind === 'mark' ? 'marks' : 'case'; if (B.kind !== kind) B.sync(kind);
        const leave = () => B.no(word('out'), { id: 'leave', sub: word('outSub'), tap: bye }), tapes = (s) => B.also(s && s.how === 'full' && s.of === 'trinket' && Q.canTape(run, s.id) ? Q.word('tapeTwo') : null, { id: 'tape', tap: tapeUp });
        if (!(look && look.ware !== undefined)) tapes(null);
        if (look && look.ware !== undefined) {
          const s = about(w), z = Q.aim(D, s, out, (i) => { if (busy) return; out = i; sfx('card_hover'); buzz(5); draw(); }, mine), back = z && w.kind === 'trinket' ? priceOf(z.ids[0]) || 0 : 0, pay = w.price - back, short = pay - run.candy; tapes(w.can || w.room === 'full' ? s : null); leave(); put1(s, 'w' + look.ware + w.id);
          if (w.room === 'best') B.yes(word('best'), { on: false, asleep: true, tap: () => { S.act('no'); V.say('best'); } }); else if (s.how === 'full' && !z && w.can) B.yes(Q.word('which'), { on: false, asleep: true, id: 'which', tap: () => D.shake(s) }); else if (short > 0) B.yes(word('short', { n: short }), { on: false, asleep: true, tap: () => broke(short) }); else B.yes(word(z ? 'swap' : s.how === 'better' ? 'better' : 'buy', { grade: s.to }), { n: Math.abs(pay), plus: pay < 0, tap: () => deal() }); return;
        }
        B.buttons(mine, (q) => q.ids[0]); B.slots.forEach((q) => { Object.assign(q, { open: false, out: false, tag: null, awake: !!look && !!look.mine && q.ids && q.ids.includes(look.mine), hop: 0, lifted: false }); });
        if (look && look.shake) { const q = v.shake, s = W().shop || {}; put1({ id: 'shake', of: 'coat', name: word('shakeName'), text: curly(s.shakeText || 'Other things fall out. These do not come back.'), from: null, to: null }, 'shake' + run.stall.rolls); leave(); B.yes(word(q.can ? 'shake' : 'short', { n: q.price - run.candy }), q.can ? { n: q.price, tap: shake } : { on: false, asleep: true, tap: () => broke(q.price - run.candy) }); return; }
        if (look && look.raise) {
          const u = v.upgrade, list = u.used ? [] : better1(), s = W().shop || {}, words = curly(u.used ? put(s.raiseUsed || 'That was all for today.', { n: R.TUNING.upgrades }) : list.length ? put(s.raiseText || 'Pick one of yours.', { n: R.TUNING.upgrades - run.stall.up }) : run.trinkets.length ? s.raiseBest || 'Everything you have is an A+.' : s.raiseNone || 'You have nothing to upgrade.');
          put2(list, words, 'raise' + u.price + u.used + list.map((q) => q.id + q.from)); B.slots.forEach((q) => { q.awake = !!q.ids && q.of === 'trinket' && list.some((z) => q.ids.includes(z.id)); }); T.wake(); leave(); const wave = () => { sfx('tap'); B.slots.filter((z) => z.awake).forEach((z, i) => T.wait(i * 25).then(() => B.jump(z, 8))); };
          if (!list.length) B.yes(word(u.used ? 'once' : 'none', { n: R.TUNING.upgrades }), { on: false, asleep: true, id: 'upgrade', tap: () => { S.act('no'); if (u.used) V.say('once'); } }); else B.yes(word('which'), { on: false, asleep: true, id: 'which', tap: wave }); return;
        }
        if (look && look.mine) {
          const id = look.mine, u = v.upgrade, up = u.list.find((q) => q.id === id), pay = priceOf(id), i = B.slots.findIndex((q) => q.ids && q.ids.includes(id)), g = R.grade(run, id), s = Q.about(run, id, 'trinket', g), more = up && !up.same && !look.done; if (more) Q.raised(run, s, g); else s.foot = run.box && run.box.id === id ? ((R.WORDS.desk || {}).boxFoot || [''])[0] : 'grade ' + Q.GRADES()[g]; if (i >= 0) { B.slots[i].lifted = true; B.jump(B.slots[i], 9); }
          put1(s, 'm' + id + g + (more ? '' : 'u'));
          if (look.done) { B.also(null); leave(); if (!u.used && better1().length) B.yes(word('next'), { id: 'next', tap: () => red() }); else B.yes(word(u.used ? 'once' : 'none', { n: R.TUNING.upgrades }), { on: false, asleep: true, tap: () => { S.act('no'); if (u.used) V.say('once'); } }); return; }      // it says what it does now
          if (pay && sure) { B.no(word('keep'), { id: 'keep', tap: () => { sure = false; sfx('tap'); draw(); } }); B.yes(word('trade'), { id: 'ok', n: pay, plus: true, hot: true, tap: () => { if (performance.now() - asked > 450) sell(id); } }); return; }      // keeping it is where leaving was, and a finger that taps twice sells nothing
          if (look.red) B.also(word('others'), { id: 'others', tap: () => red() }); else B.also(pay ? word('trade') : null, { id: 'sell', n: pay, plus: true, tap: () => { sure = true; asked = performance.now(); sfx('tap'); draw(); } }); leave();
          if (!up) B.yes(word('top'), { on: false, asleep: true, tap: () => S.act('no') }); else if (u.used) B.yes(word('once', { n: R.TUNING.upgrades }), { on: false, asleep: true, id: 'upgrade', tap: () => { S.act('no'); V.say('once'); } }); else if (run.candy < u.price) B.yes(word('short', { n: u.price - run.candy }), { on: false, asleep: true, id: 'upgrade', tap: () => broke(u.price - run.candy) }); else B.yes(word('better', { grade: Q.GRADES()[g + 1] }), { n: u.price, id: 'upgrade', tap: () => better(id) }); return;
        }
        put1(null); leave(); B.yes(word('buy'), { on: false, tap: () => { idle = 0; S.act('tug'); sfx('flap'); } });      // nothing has been touched: the coat shows itself
      }

      // ---- yes
      const his = () => here(S.at), after = (kind) => { v = R.stall.view(run); coat(); look = null; out = null; sure = false; void kind; draw(); };
      /* got: it has been bought already, and taped to one of yours */
      async function deal(got) {
        const i = look.ware, w = v.wares[i], full = w.room === 'full', z = full && out !== null ? B.slots[out] : null, i0 = out, had = run.marks.slice(), own = !got && w.kind === 'trinket' && R.copies(run, w.id) > 0; if (busy || !card || (full && !z && !got) || performance.now() - born < 450) return; const ev = got || R.stall.buy(run, i, z ? { out: w.kind === 'contraband' ? i0 - B.pocket : z.ids[0] } : undefined); if (!ev || !ev.length) { sfx('deny'); S.act('no'); return; }
        busy = true; deals++; look = out = null; sfx('paid'); sfx('receipt', { vol: 0.4 }); buzz([14, 40, 8]); D.hush(); if (!got) on(z && w.kind === 'trinket' ? 'swap' : 'buy', w.id, ev); const E = R.EDDIE || {}; if (w.kind === 'trinket') V.first('had ' + w.id); if (got) V.say('tapeup'); else if ((w.kind === 'trinket' || w.kind === 'contraband') && !z && !own && E.sold && E.sold[w.id] && V.first('=' + w.id)) V.say([E.sold[w.id]]); else V.say({ trinket: z ? 'swap' : own ? 'melt' : 'buy', mark: 'mark', contraband: 'contraband' }[w.kind]);
        const n = net(ev), q = card, a = q.spot(), s = q.s; card = null; T.unbutton(q); q.empty = true; q.still(); B.also(null); B.yes(null); B.no(null); B.slots.forEach((k) => T.unbutton(k)); hooks.forEach((k) => T.unbutton(k)); S.pick(null); Q.glide(T, q, { y: T.H + q.h, rot: 0.12 }, 220, inCubic).then(() => { T.remove(q); q.free(); });
        if (z) { const f = B.place(i0, z.ids[0]), h = w.kind === 'trinket' ? here(S.act('take', { kind: z.ids[1] ? 'pair' : 'trinket', id: z.ids.join('+'), ow: ow(z.ids[0]) })) : { x: T.W + 40, y: f.y - 120 }; z.away = true; z.tag = null; Q.fly(D, { id: z.ids[0], of: z.of, pair: z.ids[1] }, f, { x: h.x, y: h.y, size: f.size * 1.3 }, 280, { spin: -2 }); }
        if (n < 0) B.pay(-n, his()); else if (n > 0) B.sweets(n, his()); coat();
        const at = w.kind === 'mark' ? Math.max(0, run.marks.findIndex((k, j) => k !== had[j])) : w.kind === 'contraband' ? B.pocket + run.pockets.length - 1 : R.spots(run).findIndex((k) => k && k.ids && k.ids.includes(w.id));
        if (at >= 0) { await Q.fly(D, s, a, B.place(at, w.id), 260, { arc: 40 }); B.sync(); const k = B.slots[at]; k.awake = true; sfx(own ? 'melt' : w.kind === 'contraband' ? 'pocket_get' : 'case_in', { step: 1 }); buzz(12); await B.jump(k, 13); k.awake = false; } else { sfx('tape_pull'); await T.wait(260); }
        await T.wait(120); busy = false; after();
      }
      const ow = (id) => { const l = (R.EDDIE || {}).two || ['ow.'], i = (run.stats && run.stats.sold) || 0; return put(l[Math.min(i, l.length - 1) % l.length], { thing: R.TRINKETS[id] ? R.TRINKETS[id].name.toLowerCase() : 'thing' }); };
      async function sell(id) { if (busy) return; const i = B.slots.findIndex((q) => q.ids && q.ids.includes(id)), z = B.slots[i], f = B.place(i, id), ev = R.sell(run, id); if (!ev || !ev.length) { sfx('deny'); S.act('no'); V.say('box'); return; } busy = true; deals++; look = null; sure = false; on('sell', id, ev); V.say(V.knows('had ' + id) ? 'soldBack' : 'sell'); const h = here(S.act('take', { kind: z.ids[1] ? 'pair' : 'trinket', id: z.ids.join('+'), ow: ow(id) })); z.away = true; put1(null); B.also(null); B.yes(null); B.no(null); Q.fly(D, { id: z.ids[0], of: 'trinket', pair: z.ids[1] }, f, { x: h.x, y: h.y, size: f.size * 1.3 }, 280, { spin: -2 }); sfx('sell', { step: 2 }); await T.wait(160); await B.sweets(net(ev), his()); B.sync(); busy = false; after(); }
      async function better(id) { if (busy) return; const ev = R.stall.upgrade(run, id); if (!ev || !ev.length) { sfx('deny'); S.act('no'); return; } busy = true; deals++; look = { mine: id, done: 1 }; on('upgrade', id, ev); V.say('raise'); S.act('nod'); B.also(null); B.yes(null); B.no(null); B.pay(-net(ev), his()); sfx('grade_up', { step: R.grade(run, id) }); buzz(18); const i = B.slots.findIndex((q) => q.ids && q.ids.includes(id)); await B.jump(B.slots[i], 16); busy = false; v = R.stall.view(run); coat(); draw(); if (card) card.play(); }
      function shake() { if (busy) return; const ev = R.stall.shake(run); if (!ev || !ev.length) { sfx('deny'); S.act('no'); return; } deals += 0.01; v = R.stall.view(run); on('shake', null, ev); B.pay(-net(ev), his()); V.say(run.stall.rolls > 2 ? 'shakeAgain' : 'shake'); S.act('shake', { wares: v.wares.map((w) => (w ? Object.assign({}, w, { style: null }) : null)), shake: v.shake, raise: v.upgrade }); look = null; put1(null); B.also(null); B.yes(null); B.no(null); busy = true; quiet = performance.now() + (calm() ? 0 : 620); T.wait(calm() ? 0 : 620).then(() => { busy = false; after(); }); }

      // ---- goodbye
      const clock = setInterval(() => { if (!layer.isConnected || D.over) { clearInterval(clock); return; } if (!gone && ++idle === 14) V.say('browse'); }, 1000);
      function bye() { if (gone || busy) return; gone = true; S.night = false; clearInterval(clock); sfx('pull_chain'); on('leave', null, R.stall.leave(run)); done(deals >= 1 ? 'leave' : 'nothing'); }
      const onHim = (e) => { if (!lies()) return e.clientY < S.sheetTop; const q = S.at.window, x = e.clientX - BT.Stage.view.left, y = e.clientY; return x >= q.x && x < q.x + q.w && y < q.y + q.h; };
      p.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !D.over) p.style.cursor = !gone && onHim(e) ? 'pointer' : ''; });
      p.addEventListener('click', (e) => { if (D.over || e.target.closest('button') || busy || gone) return; D.hush(); if (onHim(e)) { S.act('tug'); sfx('flap', { vol: 0.5 }); if (performance.now() - V.at > 3800) V.say('browse'); } });
      S.night = true; B.sync('case'); const shut = quiet - performance.now();
      if (shut > 0) { busy = true; setTimeout(() => { if (D.over) return; busy = false; after(); }, shut); }      // turned while he shakes it: nothing hangs in there for a moment
      else { coat(); if (look === null && !came) { const i = best(v); if (i !== null) look = { ware: i }; } came = true; draw(); }
      const big = UI.stall.large() || (D.low ? 111 : 145); D.soon(v.wares.filter((w) => w && w.kind !== 'mark' && w.kind !== 'tape').flatMap((w) => D.ink(w.id, w.kind, big)).concat(run.trinkets.flatMap((id) => D.ink(id, 'trinket', big)), v.wares.filter((w) => w && w.kind === 'mark').map((w) => () => { UI.tiny(w.id); }))); if (!told) T.wait(420).then(() => { told = true; if (card) card.play(); });

      // what he says first
      if (deals || seen.hello) return; seen.hello = 1; const E = R.EDDIE || {}, spots = () => R.spots(run), cheap = Math.min(...v.wares.filter((q) => q && !q.sold).map((q) => q.price).concat(99)), kit = E.kit && E.kit[run.kit], met = (run.way || []).filter((q) => q.period === run.period && q.foe && E.about && E.about[q.foe] && !V.knows('about ' + q.foe)).map((q) => q.foe).pop();
      const bits = (run.shards || []).length, hi = kit && V.first('kit') ? [kit] : bits && E.shard && V.first('shard ' + bits) ? [E.shard[Math.min(bits, E.shard.length) - 1]] : run.period === R.TUNING.periods && E.last ? 'last' : met && Math.random() < 0.6 && V.first('about ' + met) ? [E.about[met]] : E.full && spots().every(Boolean) ? 'full' : run.candy >= 30 ? 'rich' : run.candy < cheap && E.poor ? 'poor' : (run.stats || {}).stallVisits > 1 && E.again && Math.random() < 0.5 ? 'again' : 'greet'; setTimeout(() => { if (layer.isConnected && !gone) V.say(hi); }, calm() ? 0 : 160);
    }).then(async (how) => { const s = V.say(how); if (!s) return; await new Promise((ok) => { const go = () => { clearTimeout(t); window.removeEventListener('pointerup', go, true); window.removeEventListener('keydown', go, true); ok(); }, t = setTimeout(go, Math.min(2200, 600 + s.length * 30)); window.addEventListener('pointerup', go, true); window.addEventListener('keydown', go, true); }); });      // a tap flushes at once
  };
  /* how large the picture on the scrap is, across: whoever paints it before the door opens has to know (src/cine/stall.js, ahead) */
  UI.stall.large = () => (lies() ? HANG[BT.Stage.ui.short ? 'low' : 'desk'][BT.Stage.ui.short ? 2 : 1][0] * 0.94 : 0);
})(window.BT = window.BT || {});

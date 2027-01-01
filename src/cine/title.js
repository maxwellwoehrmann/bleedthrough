/* TIC TAC GO: the title. It is a poster, and the one flat thing in the whole game: one bar, one circle, two inks, and black wherever both of them lie. The owner has chosen it to the pixel. So nobody adds anything here: no brush, no
   shadow (only when something hits, for a tenth of a second, there is the burst out of the fights: "it needs to be punchier, like the game is"), no edge that is not sharp, no other letters. Behind it everything is brush.
   In the demo with the old look the sheet it is printed on is torn off all round and lies on the desk, and the words at the foot are scratched into the wood (lie() in index.html). The print itself is the same.

   The drawing stands in index.html, and so does everything it can do before any other file has arrived (BT.poster): the writing, the discs, the thumb on them, and where things go on this phone. Here is what it needs the game for.
     Cine.title.enter({first})             it stands. first: it has done so since the page was opened. Otherwise the night draws back to the disc and leaves it standing
     Cine.title.ask({line, does, names})   what can be pressed and what it does, by name: go, 'new day' (null: it is not there), homework, records, settings. line: the one small line under GO!, or null. names: for whoever hears it
     Cine.title.say(line)                  only the line. .wish: what has been pressed and could not happen yet, .forget() that
     Cine.title.go() -> Promise            GO: the disc swallows the poster. Resolves when nothing is left but night, and then whatever comes next has all the time it needs to get ready
     Cine.title.leave()                    here is what comes next: the night is taken away. Harmless at any time. A sheet of paper that is slapped on top takes it away as well
     Cine.title(g, t, dt)                  the canvas under it, every frame: night
     Cine.title.ready                      the scripts are in: for somebody new the ones Kindergarten takes, for everybody else all of them
     Cine.title.still                      nobody is writing and nothing is on its way: there is time to paint
     Cine.title.print(g, x, y, z)          the name as a mark, for paper: the crossing, and the disc beside it. x, y its middle, z how high it is. -> how wide it is */
(function (BT) {
  'use strict';
  const Stage = BT.Stage, Cine = BT.Cine, P = BT.poster, S = P && P.S, NIGHT = '#14100f', INKS = ['#d3231b', '#1729b4', NIGHT, '#ffc914'], { PI, min, max, sqrt, abs, cos, sin } = Math, TAU = PI * 2;
  const sfx = (id, o) => { if (BT.Audio && BT.Audio.sfx) BT.Audio.sfx(id, o); }, calm = () => !!Stage.calm, el = P && P.el, late = () => BT.late || { here: true };
  /* up: it is there. way: 'out' the black is growing, 'night' it has grown, 'back' it is drawing back */
  let up = !!P, way = '', through = null, gone = false, waited = 0, busy = false, turn = 0, told = null;

  // ================================================================ the small letters
  /* The words at the foot are drawn in index.html. This is the same alphabet for the one line in the disc: a circle of radius 1, a bar of half that width, and nothing else.
     [how wide, room to the left, room to the right, strokes]. A stroke is a list of numbers, two at a time: a bar goes from point to point. In between there may be a piece of a circle: 'o', x, y, r, from, to, in half turns, y down, and backwards if to is less than from */
  const T = -1.25, F = 1.25, UP = -2.45, RING = ['o', 1, 0, 1, 0, 2], DOT = [-0.25, -1.95, 0.25, -1.95], tail = (x) => [x, T, x, 1.3, 'o', x - 1, 1.3, 1, 0, 0.72], bar = (x, a = T, b = F) => [x, a, x, b], arch = (x, r) => ['o', x + r, r - 1, r, 1, 2, x + 2 * r, F];
  const ABC = {
    a: [2, 0.32, 0.46, RING, bar(2)], b: [2, 0.46, 0.32, RING, bar(0, UP)], c: [1.68, 0.32, 0.16, ['o', 1, 0, 1, -0.27, -1.73]], d: [2, 0.32, 0.46, RING, bar(2, UP)], e: [2, 0.32, 0.26, [0, 0, 2, 0, 'o', 1, 0, 1, 0, -1.73]], f: [1.25, 0.16, 0.1, ['o', 1.2, -1.6, 0.65, 1.62, 1, 0.55, F], [0, -1, 1.15, -1]],
    g: [2, 0.32, 0.46, RING, tail(2)], h: [2, 0.46, 0.46, bar(0, UP), arch(0, 1)], i: [0, 0.46, 0.46, bar(0), DOT], j: [0, 0.3, 0.46, [0, T, 0, 1.6, 'o', -0.65, 1.6, 0.65, 0, 0.55], DOT], k: [1.6, 0.46, 0.1, bar(0, UP), [1.5, T, 0.1, 0.22], [0.62, -0.28, 1.66, F]], l: [0, 0.46, 0.46, bar(0, UP)],
    m: [3.4, 0.46, 0.46, bar(0), arch(0, 0.85), arch(1.7, 0.85)], n: [2, 0.46, 0.46, bar(0), arch(0, 1)], o: [2, 0.32, 0.32, RING], p: [2, 0.46, 0.32, RING, bar(0, T, 2.5)], q: [2, 0.32, 0.46, RING, bar(2, T, 2.5)], r: [1.1, 0.46, 0.1, bar(0), ['o', 1, 0, 1, 1, 1.56]], s: [1.12, 0.26, 0.26, ['o', 0.56, -0.5, 0.5, -0.14, -1.5], ['o', 0.56, 0.5, 0.5, -0.5, 0.86]],
    t: [1.1, 0.16, 0.16, bar(0.55, -2.05), [0, -1, 1.1, -1]], u: [2, 0.46, 0.46, [0, T, 'o', 1, 0, 1, 1, 0], bar(2)], v: [1.7, 0.14, 0.14, [0, T, 0.85, 1, 1.7, T]], w: [3.1, 0.14, 0.14, [0, T, 0.8, 1, 1.55, -1, 2.3, 1, 3.1, T]], x: [1.7, 0.14, 0.14, [0, T, 1.7, F], [1.7, T, 0, F]], y: [2, 0.46, 0.46, [0, T, 'o', 1, 0, 1, 1, 0], tail(2)], z: [1.6, 0.26, 0.26, [0, -1, 1.5, -1, 0.1, 1, 1.6, 1]],
    0: [2, 0.32, 0.32, ['o', 1, 0, 1, 0, 1, 'o', 1, -1.2, 1, 1, 2, 2, 0]], 1: [0.7, 0.2, 0.46, [0, -1.72, 0.7, -2.2], bar(0.7, UP)], 2: [1.9, 0.32, 0.3, ['o', 0.95, -1.25, 0.95, 1.02, 2.2, 0.12, 1, 1.9, 1]], 3: [1.75, 0.3, 0.32, ['o', 0.85, -1.44, 0.76, 1.14, 2.5], ['o', 0.88, 0.16, 0.84, -0.5, 0.86]], 4: [2, 0.24, 0.24, [1.42, UP, 0.06, 0.25, 2, 0.25], bar(1.42, -0.8)],
    5: [1.8, 0.32, 0.32, [1.62, -2.2, 0.32, -2.2, 0.2, -0.66, 'o', 0.86, 0.02, 0.98, -0.74, 0.8]], 6: [2, 0.32, 0.32, RING, [0.134, -0.5, 1.26, UP]], 7: [1.7, 0.2, 0.16, [0, -2.2, 1.64, -2.2, 0.4, F]], 8: [1.8, 0.32, 0.32, ['o', 0.9, -1.46, 0.74, 0, 2], ['o', 0.9, 0.14, 0.86, 0, 2]], 9: [2, 0.32, 0.32, ['o', 1, -1.2, 1, 0, 2], [1.866, -0.7, 0.74, F]],
    ' ': [0.7, 0, 0], ',': [0.1, 0.24, 0.36, [0.14, 0.75, -0.06, 1.8]], '.': [0, 0.4, 0.46, [-0.25, 1, 0.25, 1]], "'": [0, 0.3, 0.3, bar(0, UP, -1.55)], '-': [1.2, 0.3, 0.3, [0, 0, 1.2, 0]], '+': [1.6, 0.3, 0.3, [0, 0, 1.6, 0], bar(0.8, -0.8, 0.8)], ':': [0, 0.4, 0.46, [-0.25, -0.75, 0.25, -0.75], [-0.25, 1, 0.25, 1]],
  };
  /* a line of them as path data, its middle at x, y, z units to the radius. -> { d, width in radii } */
  function letter(text) {
    const put = []; let x = 0, last = null; for (const c of text) { const q = ABC[c]; if (!q) continue; const [w, l, r, ...strokes] = q; if (last !== null) x += last + l + 0.5; put.push([x, strokes]); x += w; last = r; }
    return { width: x, d(X, Y, z) {
      const at = (a, b, o) => `${+(X + (o + a - x / 2) * z).toFixed(2)} ${+(Y + b * z).toFixed(2)}`; let d = '';
      for (const [o, strokes] of put) for (const s of strokes) { let on = false; for (let i = 0; i < s.length;) { if (s[i] !== 'o') { d += (on ? 'L' : 'M') + at(s[i], s[i + 1], o); i += 2; on = true; continue; } const [cx, cy, r, a, b] = s.slice(i + 1, i + 6), n = abs(b - a) > 1.6 ? 2 : 1; for (let k = 0; k <= n; k++) { const v = (a + (b - a) * k / n) * PI, p = at(cx + cos(v) * r, cy + sin(v) * r, o); d += k ? `A${+(r * z).toFixed(2)} ${+(r * z).toFixed(2)} 0 ${abs(b - a) / n > 1.001 ? 1 : 0} ${b > a ? 1 : 0} ${p}` : (on ? 'L' : 'M') + p; } on = true; i += 6; } }
      return d; } };
  }
  /* Under GO!, as large as the words at the foot if the disc is wide enough there. It stands in the units of the disc, which is smaller on a short phone, and the line is not */
  function where() {
    if (!P) return; const n = el.querySelector('.where'); if (!told) { n.removeAttribute('d'); return; } const L = P.L, w = letter(told), foot = 641; let q = 3.49 / L.s, y = 0;
    for (let i = 0; i < 12; i++) { y = foot + 13 + 13 * max(0, min(1, (L.s - 0.66) / 0.34)) + 2.7 * q; const b = y + 2.5 * q, half = (c) => sqrt(max(0, 186 * 186 - (b - c) * (b - c))), room = min(186 + half(568), 204 + half(586)) - max(204 - half(586), 186 - half(568)) - 30; if (w.width * q <= room) break; q *= 0.96; }
    n.setAttribute('d', w.d(191, y, q)); n.setAttribute('stroke-width', (q / 2).toFixed(2));
  }

  // ================================================================ the beat, and the ways out and back
  /* Apart, and back with a snap, and GO! jumps a little with it. Nothing else does. On every second beat of the title song; without it on a clock of our own. s: seconds since the beat */
  const HAIR = 0.85, breath = (s) => (s < 0.05 ? s / 0.05 : s < 0.1 ? 1 : s < 0.15 ? 1 - (s - 0.1) / 0.05 * 1.3 : s < 0.21 ? -0.3 * (1 - (s - 0.15) / 0.06) : 0);
  function since(t) { const b = BT.Audio && BT.Audio.beat && BT.Audio.beat(); return b && b.bpm ? ((b.bar * 4 + b.beat) % 2 + b.phase) * 60 / b.bpm : t % 0.9; }
  /* He says it, too (src/audio/voice.js): TIC, TAC, GO!, once for every time the poster comes up, a word a beat, from the next beat of its song on, and with his GO! the disc jumps once more. No browser plays anything before the first tap, so on a first visit it writes itself in
     silence, and he comes in with the song that this tap starts, or after a second if there is no music. If the tap was GO! itself he says it on the way into the black; and whoever presses GO! while he is speaking has the GO! at once. Nothing is said into a sheet */
  let said = false, ears = 0, lands = 0; const LINE = ['voice_tic', 'voice_tac', 'voice_go'], clock = () => performance.now() / 1000, call = (a, gap) => { said = true; lands = clock() + a + 2 * gap; LINE.forEach((id, i) => sfx(id, { after: a + i * gap })); };
  function speaks(dt) {
    const A = BT.Audio; if (lands && clock() >= lands) { if (!calm() && clock() < lands + 0.2) P.kick(0, 0, -0.03); lands = 0; } if (said || !A || !A.heard || !A.heard(LINE)) return; ears += dt; const w = A.now() && A.now() === A.songFor('title') ? A.toBeat(0.12, 3, 1) : null; if (w !== null) call(w, 60 / A.beat().bpm); else if (ears > (A.volume().music ? 4 : 1)) call(0.05, 0.45);
  }
  let k0 = S ? S.k : 1, asleep = null, boom = false; const frame = () => new Promise((ok) => requestAnimationFrame(ok));
  function step(dt, t) {
    const open = !!(BT.UI && BT.UI.open); if (el.inert !== open) el.inert = open;
    /* a sheet that covers everything covers it, also beside the stage of a wide window */
    const full = open && !way && !!document.querySelector('#ui .layer.full:not(.leaving)'); if (full !== asleep && !way) { asleep = full; el.classList.toggle('night', full); P.sun(!full); }
    if (S.k > k0) { const a = k0 * P.SECS, b = S.k * P.SECS; if (S.k < 1) { P.strokes.forEach((q, i) => { if (q >= a && q < b) sfx(i % 2 ? 'clock_tac' : 'clock_tic', { step: 2 }); }); if (P.MEET >= a && P.MEET < b) sfx('block', { tier: 1, vol: 0.6 }); } k0 = S.k; }
    S.breath = !way && !open && !calm() && S.k >= 1 && !S.held && !P.wish && S.gap === 1 ? HAIR * breath(since(t)) : 0; if (S.breath > 0 && !boom) P.kick(0, 0, -0.03); boom = S.breath > 0;      // it beats like a loudspeaker
    if (!way && !open && !S.held && S.k >= 1) speaks(dt);
    if (way === 'out' && S.shot > 0.05 && (S.iris = min(1, max(S.iris, 0.0001) + dt / 0.23)) >= 1) nightfall();      // the hit first, then the black
    if (way === 'back' && (waited += 1) > 2 && (S.iris = max(0, S.iris - dt / 0.28)) <= 0) { way = ''; el.classList.remove('over'); S.gap = 0; S.v = 52; P.kick(0, 10, 0.05, 14); sfx('block', { tier: 1, vol: 0.8 }); }
    if (way === 'night') { waited += dt; if (gone || open || Cine.active || waited > 6) away(); }
  }
  function nightfall() { way = 'night'; waited = 0; el.classList.add('over', 'night'); P.sun(false); const f = through; through = null; if (f) setTimeout(f, 0); }      // the black is on the glass before anybody begins to build something
  /* out of the night comes what comes next. The game turns a page of its own when somebody goes into a room, in the same breath: one is enough */
  function away() { const dark = way === 'night'; up = false; way = ''; P.rest(); el.hidden = true; el.classList.remove('over', 'night', 'keys'); P.sun(false); P.answer = null; P.wish = null; P.deaf = true; if (dark && document.activeElement && el.contains(document.activeElement)) document.activeElement.blur(); }
  if (P) { P.step = step; P.laid = where; P.down = () => sfx('tap'); P.sun(true); if (Stage.onResize) { const again = () => { if (up && Stage.view) { P.lay(); P.paint(); } }; Stage.onResize(again); } }

  // ================================================================ for the game
  Cine.title = function (g) { Stage.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, Stage.view.W, Stage.view.H); };
  Object.assign(Cine.title, {
    enter({ first } = {}) {
      if (!P) return; gone = busy = false; told = null; asleep = null; P.calm = calm(); P.answer = null; P.deaf = false; if (first && up) return; said = false; ears = lands = 0;
      P.wish = null; up = true; S.shot = -1; S.k = k0 = 1; S.held = false; S.breath = 0; S.gap = 1; S.v = 0; el.hidden = false; el.inert = false; el.classList.remove('night'); P.sun(true); P.lay();
      /* for two pictures there is only night */
      if (calm()) { way = ''; S.iris = 0; el.classList.remove('over'); } else { way = 'back'; waited = 0; S.iris = 1; el.classList.add('over'); }
      P.paint(); P.run(); P.go.focus({ preventScroll: true });
    },
    /* only the line, before there is anything to press */
    say(line) { if (P) { told = line || null; where(); } }, get wish() { return P ? P.wish : null; }, forget() { if (P) P.wish = null; },
    ask({ line, does, names = {} }) {
      if (!P) return; told = line || null; P.first = does['new day'] ? 0 : 1; P.deaf = false; P.lay(); P.paint(); for (const b of el.querySelectorAll('[data-word]')) if (names[b.dataset.word]) b.setAttribute('aria-label', names[b.dataset.word]);
      P.answer = async (name) => {
        const f = does[name], mine = ++turn; if (!f) P.wish = null; if (!f || busy || way === 'out' || way === 'night') return; P.wish = name;
        /* somebody new may go in before everything is there, but only by the front door. Whoever changes his mind while he waits gets the other thing */
        while (way === 'back' || (name !== 'go' && name !== 'settings' && !late().here)) { await frame(); if (mine !== turn) return; } P.wish = null; busy = true;
        try { if (name !== 'go') sfx('tap'); await f(); } finally { busy = false; await frame(); if (up && !way && !BT.UI.open) { el.inert = false; el.querySelector(`[data-word="${name}"]`).focus({ preventScroll: true }); } }      // back from the sheet, and the keyboard is where it was
      };
      if (P.wish) P.answer(P.wish);
    },
    go() {
      if (!P || !up || way === 'night') return Promise.resolve(); sfx('go_press'); sfx('go_fly', { tier: 4 }); if (!said) { if (BT.Audio && BT.Audio.heard && BT.Audio.heard(LINE)) call(0.06, 0.3); } else if (lands > clock()) { lands = 0; sfx('voice_go', { after: 0.12 }); } if (navigator.vibrate && !calm()) try { navigator.vibrate(18); } catch (e) { /* some browsers refuse */ }
      P.deaf = true; P.wish = null; S.held = false; S.breath = 0; S.k = 1; S.shot = 0; P.kick(0, -12, -0.06, 18); el.classList.add('over'); const done = new Promise((ok) => { through = ok; }); if (calm()) nightfall(); else { way = 'out'; P.run(); } return done;
    },
    leave() { if (!up) return; gone = true; if (way !== 'out') { if (way === 'night') hush(); away(); } },
    print(g, x, y, z) {
      if (!P) return 0; const k = z / 390, w = 780 * k, d = (c) => new Path2D(shapes[c]); g.save(); g.translate(x - w / 2, y - z / 2); g.scale(k, k); g.fillStyle = INKS[3]; g.fillRect(0, 0, 780, 390); g.translate(0, -15); g.fillStyle = INKS[0]; g.fill(d('tac')); g.fillStyle = INKS[1]; g.fill(d('tic')); g.save(); g.clip(new Path2D(shapes.i)); g.fillStyle = NIGHT; g.fill(d('mix')); g.restore();
      g.translate(390, -367); [[204, 586, 0], [186, 568, 1]].forEach(([a, b, c]) => { g.beginPath(); g.arc(a, b, 186, 0, TAU); g.fillStyle = INKS[c]; g.fill(); }); g.save(); g.clip(); g.beginPath(); g.arc(204, 586, 186, 0, TAU); g.fillStyle = NIGHT; g.fill(); g.restore(); g.fillStyle = INKS[3]; shapes.go.forEach((q) => g.fill(new Path2D(q))); g.restore(); return w;
    },
  });
  const shapes = P ? { i: el.querySelector('clipPath path').getAttribute('d'), go: [...el.querySelectorAll('.shout path:not(.where)')].map((n) => n.getAttribute('d')) } : null; if (P) Object.assign(shapes, P.whole);
  function hush() { const real = Cine.wipe, mine = (o) => { if (o.end) o.end(); }; Cine.wipe = mine; setTimeout(() => { if (Cine.wipe === mine) Cine.wipe = real; }, 0); }
  Object.defineProperties(Cine.title, { ready: { get: () => !!(late().here || (late().first && late().fresh)) }, still: { get: () => !up || (S.k >= 1 && !way && !S.held) }, up: { get: () => up } });
})(window.BT = window.BT || {});

/* TIC TAC GO: BT.UI.mend, the moment after the principal, for whoever has all the pieces of the key and tape for every break. Nobody else ever sees this screen.
     UI.mend(run) -> Promise: 'mend' they go down, null they go home. It only asks. Nothing in `run` is touched (R.take(run, 'mend') does it, afterwards)
   One sheet on the desk. Somebody has drawn round the whole key on it, long ago: the pieces lie beside their places, the tape hangs at the edge.
   TAPE IT: one piece after the other slides home, every break gets its strip. Then something comes up from below, slowly. A tap or a key hurries it, a phone that is turned goes on where it was (mem.s), calm mode only shows the end of it */
(function (BT) {
  'use strict';
  const UI = BT.UI, I = BT.Ink, R = BT.Rules, { clamp, lerp, outCubic, outBack, canvas, drop } = I, smooth = (u) => I.smooth(0, 1, u), { sfx, calm } = UI.fx, PENCIL = '#8a8377', BLUE = '#1729b4', PAPER = '#fffdf6', PI = Math.PI;
  const SAY = Object.assign({ label: 'The key', before: 'It almost fits.', after: 'It fits something.', home: 'GO HOME', tape: 'TAPE IT', down: 'GO DOWN', smell: 'Smells like the basement.', from: ['his pocket', '2nd period', '3rd period', '4th period'] }, R.WORDS.mend || {});
  /* which way the key lies on the sheet and where every piece lies before: how far off, how much turned, in units of the key. at: the middle of the key on the sheet, before and after, in shares of the sheet. names: where it says whose they were, across in units of the key as well, upright in shares of the sheet */
  const WIDE = { a: -1.12, k: [262, 150], big: 1.16, off: { head: [-9, -17, -0.09], jaw: [35, -8, 0.42], ribs: [-23, 12, -0.17], bit: [13, 24, 0.3] }, at: [[-0.05, 0.03], [-0.03, -0.06]], names: [[-104, -45], [44, -55], [-39, 55], [84, 57]], smell: [50, 56] };
  const TALL = { a: -0.5, k: [150, 210], big: 1.1, off: { head: [-5, -12, -0.1], jaw: [23, 2, 0.4], ribs: [-14, 11, -0.2], bit: [6, 23, 0.3] }, at: [[-0.06, -0.03], [-0.03, -0.1]], names: [[-0.16, -0.41], [0.27, -0.27], [-0.32, 0.29], [0.27, 0.43]], smell: [0, 0.34] };
  /* the pieces in the order in which they go home. box: what each of them covers, mid: what it turns round, strap: which strip holds it (BT.Key.STRAPS) */
  const PARTS = [{ id: 'head', of: ['stub', 'head'], box: [-34, -66, 68, 82], mid: [0, -34] }, { id: 'jaw', of: ['jaw'], box: [-31, -31, 62, 42], mid: [0, -8], strap: 2 }, { id: 'ribs', of: ['ribs'], box: [-33, 4, 66, 54], mid: [0, 28], strap: 0 }, { id: 'bit', of: ['bit'], box: [-12, 38, 42, 44], mid: [6, 62], strap: 1 }];
  /* seconds: his half goes first, then every 0.72 a piece, and its strip after it */
  const HEAD = 0.26, EACH = 0.715, SLIDE = 0.24, TEAR = 0.2, LAND = 0.62, ALL = HEAD + 3 * EACH, RISE = 3.4, begins = (i) => (i ? HEAD + (i - 1) * EACH : 0);
  const hand = (g, s, x, y, z, a = -0.05) => { g.save(); g.translate(x, y); g.rotate(a); BT.Type.small(g, s, 0, 0, z, BLUE, 'center', 'Hand'); g.restore(); };
  /* the drawing round it: everything it covers in the color of the paper, in a line of dashes */
  function traced(g) { const all = Object.values(BT.Key.S).flat().map((s) => I.knife.blot(s).p[0]); g.lineJoin = 'round'; g.setLineDash([5.2, 3.6]); g.strokeStyle = PENCIL; g.lineWidth = 5; all.forEach((p) => g.stroke(p)); g.setLineDash([]); g.fillStyle = g.strokeStyle = PAPER; g.lineWidth = 2.4; all.forEach((p) => { g.stroke(p); g.fill(p); }); }
  /* a picture of something in units of the key, so that it can move without being inked again */
  const cut = ([x, y, w, h], z, draw) => { const c = canvas(w * z, h * z), g = c.getContext('2d'); g.setTransform(z, 0, 0, z, -x * z, -y * z); draw(g); return { c, put: (q) => q.drawImage(c, x, y, w, h) }; };

  /* What has run down there after every boss. It lies on canvases of its own over the table, cut off where the strip begins. It comes up by being pushed up, and creeps by being painted again a few times a second, one part after the other:
     so the desk below it is not painted at all. (Never T.wake() inside a draw: every picture orders two more, and after a second the page stands still) */
  function goo(D, tall) {
    const { T, B } = D, col = B.L.across && B.L.short, x0 = col ? B.free.x : 0, w = col ? B.free.w : T.W, foot = col ? B.free.y + B.free.h : B.y0, small = tall ? 0.72 : col ? 0.6 : 1, side = tall ? 70 : Math.round(150 * small), up = tall ? 170 : Math.round(306 * small), rim = tall ? 104 : Math.round(150 * small), d = Math.min(T.D, tall ? 2 : 1.5);
    const box = document.createElement('div'), sheet = (x, W, H) => { const c = canvas(W * d, H * d), g = c.getContext('2d'); c.style.cssText = `position:absolute;left:${x}px;bottom:0;width:${W}px;height:${H}px`; box.append(c); return { c, g, W, H, wipe() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(d, 0, 0, d, 0, 0); }, at: (y) => { c.style.transform = y > 0.2 ? `translateY(${y.toFixed(1)}px)` : ''; } }; };
    box.setAttribute('aria-hidden', 'true'); box.style.cssText = `position:absolute;left:${x0}px;top:${foot - up}px;width:${w}px;height:${up + 1}px;overflow:hidden;pointer-events:none;z-index:1`;
    const RUNS = tall ? [[10, 150, 1, 'art'], [34, 66, 0.8, 'gym']] : [[14, 250, 1.1, 'art'], [54, 170, 0.9, 'gym'], [92, 108, 0.7, 'astronomy']], RIGHT = tall ? [[6, 124, 1, 'astronomy'], [27, 62, 0.76, 'chemistry']] : [[12, 190, 1.1, 'computers'], [50, 286, 0.9, 'chemistry'], [92, 130, 0.76, 'myth']];
    const L = sheet(0, side, up), Q = sheet(w - side, side, up), K = sheet(0, w, rim), k = tall ? 1 : small, high = (x) => { const v = Math.abs(x / w - 0.5) * 2; return (tall ? 60 : 104 * small) * Math.pow(v, tall ? 7 : 6); };
    const fingers = (S, list, e) => (t) => { S.wipe(); list.forEach(([X, l, s, who], i) => { const x = e > 0 ? X * k : S.W - X * k, z = 24 * s * small, h = l * k * (1 + 0.025 * Math.sin(t * 0.9 + i * 2)), a = 2.4 * Math.sin(t * 0.7 + i * 1.7 + e); BT.Goo.run(S.g, [[x, S.H + 20, z * 1.7], [x + e * 6 * k, S.H - h * 0.4, z], [x - e * 3 * k + a * 0.6, S.H - h * 0.75, z * 0.76], [x + e * 5 * k + a, S.H - h, z * (1.25 + 0.07 * Math.sin(t * 1.3 + i))]], who, { edge: 4 * Math.max(0.7, small) }); }); };
    const shore = (t) => { K.wipe(); const n = narrow ? 0.62 : 1; BT.Goo.bands(K.g, ['astronomy', 'gym', 'art'], 0, w, (i, x) => K.H - 34 * small + i * 11 * small - high(x) * (1 - i * 0.24) - 5 * n * Math.sin(x * 0.02 / n + i * 2.2 + t * 0.6 * (i % 2 ? -1 : 1)), { low: K.H + 4, thick: [2.2, 8 * Math.max(0.8, small)], step: 8 }); }, narrow = tall || col;
    const parts = [fingers(L, RUNS, 1), shore, fingers(Q, RIGHT, -1)]; let n = 0; T.cv.after(box); parts.forEach((f) => f(0));
    return { free() { box.remove(); drop(L.c, Q.c, K.c); }, creep(t) { parts[n++ % 3](t); }, rise(u) { K.at(rim * (1 - outCubic(clamp(u * 1.5)))); L.at(up * (1 - smooth(clamp(u * 1.25 - 0.12)))); Q.at(up * (1 - smooth(clamp(u * 1.2 - 0.2)))); } };
  }

  UI.mend = (run) => {
    let since = 0; const Q = UI.night, keyed = () => { const u = document.getElementById('ui'); return !!u && u.classList.contains('keys'); };
    /* mem: at 0 it lies there, 1 it is being taped, 2 something fits. s: seconds of the taping, up: of what comes after it */
    return Q.screen({ label: SAY.label, cls: 'desk' }, (p, done, lay) => {
      const D = lay(run, null, {}), { T, B, mem: M } = D, A = D.area, tall = T.H > T.W, L = tall ? TALL : WIDE; if (M.at === undefined) Object.assign(M, { at: 0, s: 0, up: 0, last: -1 }); B.sync('case'); B.slots.forEach((q) => { if (q.ids && q.ids.includes('brokenKey')) q.away = true; }); D.title = M.at > 1 ? SAY.after : SAY.before;
      const w = tall ? A.w - 24 : Math.min(A.w, 830), h = A.h - (tall ? 15 : 4), x = tall ? D.mid : A.x + A.w / 2, y = A.y + h / 2 + (tall ? 5 : 0), k = Math.min(w / L.k[0], h / L.k[1]), z = k * L.big * T.D, STRAPS = BT.Key.STRAPS, cs = Math.cos(L.a), sn = Math.sin(L.a);
      const sheet = BT.Paper.make('squared', w, h, { seed: 'key', from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, gap: tall ? 19 : 26 }), ghost = cut([-36, -68, 72, 152], z, traced), pieces = PARTS.map((q) => cut(q.box, z, (g) => q.of.forEach((n) => BT.Key.P[n](g)))), names = tall ? 25 : Math.max(21, Math.min(30, h * 0.08)), spot = ([X, Y], far) => (tall ? [X * w, Y * h] : [clamp(X * k, far - w / 2, w / 2 - far), clamp(Y * k, 24 - h / 2, h / 2 - 20)]);
      let slime = null; const wet = () => slime || (slime = goo(D, tall));
      /* the strips, before: they hang at the edge of the sheet, as long as they are going to be, upright with their ends above the black strip below. After: over their break */
      const rest = (n) => { const l = STRAPS[n][2] * k; return tall ? [-w / 2 + 30 + n * 34, Math.min(h / 2 - 10 - l * 0.12, h / 2 + 5 - l / 2) + (n % 2) * 5, PI / 2 + [0.07, -0.05, 0.1][n]] : [w / 2 - l * 0.06, -h * 0.2 + n * Math.min(62, h * 0.17), [0.07, -0.05, 0.1][n]]; };
      T.add({ x, y, z: 10, w, h, rot: tall ? 0.008 : -0.006, sheet, draw(g, q) {
        const s = M.at === 0 ? 0 : M.at === 1 ? M.s : ALL, e = M.at < 2 ? 0 : outCubic(clamp(M.up / 0.42)), cx = w * lerp(L.at[0][0], L.at[1][0], e), cy = h * lerp(L.at[0][1], L.at[1][1], e), big = lerp(1, L.big, e);
        q.sheet.draw(g, q.x, q.y, { rot: q.rot }); g.translate(q.x, q.y); g.rotate(q.rot); g.save(); g.translate(cx, cy); g.scale(big, big); g.save(); g.rotate(L.a); g.scale(k, k); ghost.put(g);
        PARTS.forEach((v, i) => { const u = clamp((s - begins(i)) / SLIDE), r = 1 - outBack(u), [dx, dy, a] = L.off[v.id], [mx, my] = v.mid; g.save(); g.translate(dx * r + mx, dy * r + my); g.rotate(a * r); g.translate(-mx, -my); pieces[i].put(g); g.restore(); }); g.restore();
        PARTS.forEach((v, i) => { if (!i) return; const n = v.strap, [X, Y, l, a, seed] = STRAPS[n], t = s - begins(i) - TEAR, u = smooth(clamp(t / (LAND - TEAR))), [rx, ry, ra] = rest(n), tx = (X * cs - Y * sn) * k, ty = (X * sn + Y * cs) * k, up = Math.sin(PI * u), c = 1 + 0.16 * up - (t > LAND - TEAR && t < LAND - TEAR + 0.1 ? 0.05 : 0); g.save(); g.translate(lerp(rx - cx, tx, u), lerp(ry - cy, ty, u) - 34 * up); g.rotate(lerp(ra, a + L.a, u) + 0.22 * up); g.scale(c, c); BT.Paper.tape(g, 0, 0, l * k, 0, { w: 11.6 * k, seed }); g.restore(); }); g.restore();
        /* the names are rubbed out as soon as nothing lies there any more */
        SAY.from.forEach((n, i) => { const u = clamp((s - begins(i)) / 0.2); if (u >= 1) return; const [X, Y] = spot(L.names[i], 70); g.save(); if (u > 0) { g.beginPath(); g.rect(X - 90 + 180 * u, Y - 40, 200, 80); g.clip(); } hand(g, n, X, Y, names); g.restore(); });
        if (M.at > 1) { const u = clamp((M.up - 0.7) / 0.7), Z = tall ? 27 : Math.max(24, Math.min(38, h * 0.09)), W = Z * 13, [X, Y] = spot(L.smell, W / 2 + (tall ? 0 : Math.max(0, 520 - w) * 0.75 + 12)); g.save(); if (u < 1) { g.beginPath(); g.rect(X - W / 2, Y - 60, W * u, 120); g.clip(); } hand(g, SAY.smell, X, Y, Z); g.restore(); }
      }, free() { sheet.free(); drop(ghost.c, ...pieces.map((q) => q.c)); if (slime) slime.free(); } });

      const yes = (s, tap) => { since = performance.now(); B.yes(s, { id: 'ok', tap: () => { if (performance.now() - since > 420) tap(); } });      // the finger that has pressed one must not press the next one as well
         if (keyed()) B.Y.btn.focus({ preventScroll: true }); }, no = () => B.no(SAY.home, { id: 'pass', tap: () => { if (performance.now() - since > 420) leave(null); } });
      const leave = (v) => { if (M.gone) return; M.gone = true; sfx('tap'); done(v); };
      /* while it is taped there is nothing to press: every key hurries it, as a finger does (UI.night) */
      p.addEventListener('keydown', (e) => { if (D.over || M.at !== 1 || !/^(Enter| |Escape)$/.test(e.key)) return; e.preventDefault(); if (!e.repeat && T.rate < 3) T.rate = 3; });
      const still = async () => { while (!D.over && T.rate > 9e3) await T.wait(1); };      // turned: first everything lies there again
      async function tape() {
        if (M.at > 1) return; M.at = 1; B.yes(null); B.no(null); p.focus({ preventScroll: true }); await still(); if (D.over) return;
        if (!calm()) { const s0 = M.s; await T.play((ALL - s0) * 1000, (u) => { M.s = lerp(s0, ALL, u); PARTS.forEach((v, i) => { if (i && M.last < i && M.s >= begins(i) + TEAR) { M.last = i; sfx('tape_pull', { step: i, pitch: i - 2 }); } }); }); if (D.over) return; }
        M.at = 2; M.s = ALL; T.rate = 1; D.say(SAY.after); sfx('taped'); fits();
      }
      /* the sheet first, then what comes up. It creeps for as long as somebody stays here */
      async function fits() {
        const S = wet(), from = M.up; if (calm()) { M.up = 60; S.rise(1); T.wake(); ask(); return; } S.rise((M.up - 0.25) / RISE); await still(); if (D.over) return; let sound = M.up > 0.5 ? 3 : 0, asked = false, t = 0, last = T.t;
        if (from < 1.5) T.play((1.5 - from) * 1000, () => {});      // so that the sheet is painted while the key moves and the words are written
        while (!D.over) { const dt = T.t - last; last = T.t; M.up += dt; if ((t += dt) > 0.05) { t = 0; S.creep(M.up); } if (M.up < RISE + 0.4) S.rise((M.up - 0.25) / RISE); if (sound < 3 && M.up > 0.5 + sound * 0.8) sfx(sound++ ? 'bubble' : 'drip', { vol: 0.8, pitch: -4 }); if (!asked && M.up > 0.5) { asked = true; ask(); } await T.wait(M.up < RISE + 0.4 ? 1 : 50); }
      }
      function ask() { no(); yes(SAY.down, () => leave('mend')); }
      if (M.at === 0) { no(); yes(SAY.tape, () => { sfx('tap'); tape(); }); } else if (M.at === 1) tape(); else { ask(); fits(); } T.wake();
    });
  };
})(window.BT = window.BT || {});

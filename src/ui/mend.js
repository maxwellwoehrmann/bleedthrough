/* TIC TAC GO: BT.UI.mend, the moment after the principal, after every one of them, however much of the key somebody has (R.keySheet says how much, and whether there is a sheet at all).
     UI.mend(run) -> Promise: 'mend' they go down, null they go home. It only asks. Nothing in `run` is touched (R.take(run, 'mend') does it, afterwards)
   One sheet on the desk. Somebody has drawn round the whole key on it, long ago, and has written down what it is made of: the pieces lie beside their places, the tape lies in the list, and what is missing is red, in the drawing and in the list.
   TAPE IT: one piece after the other slides home, every break gets its strip. If that was all of it something comes up from below, slowly. If not the gaps show, a piece without tape slips off again, and the list stays: it is what they need next time.
   A tap or a key hurries it, a phone that is turned goes on where it was (mem.s), calm mode only shows the end of it */
(function (BT) {
  'use strict';
  const UI = BT.UI, I = BT.Ink, R = BT.Rules, { clamp, lerp, outCubic, outBack, canvas, drop } = I, smooth = (u) => I.smooth(0, 1, u), { sfx, calm } = UI.fx, PENCIL = '#8a8377', BLUE = '#1729b4', PAPER = '#fffdf6', RED = '#d3231b', BLUSH = '#fbdcd3', PI = Math.PI;
  const SAY = Object.assign({ label: 'The key', before: 'It almost fits.', after: 'It fits something.', home: 'GO HOME', tape: 'TAPE IT', down: 'GO DOWN', smell: 'Smells like the basement.', from: ['his pocket', '2nd period', '3rd period', '4th period'],
    part: 'Can it be fixed?', not: 'Not yet.', name: 'Skeleton Key', head: 'The Head', tapes: 'Tape {n}/{all}', hint: 'You need all of it in one run.', save: 'So save your tape.', lack: 'Missing: {what}.' }, R.WORDS.mend || {}), put = R.WORDS.put;
  /* which way the key lies on the sheet and where every piece lies before: how far off, how much turned, in units of the key. box: how much room it takes with its pieces beside it, mid: the middle of that, seen from the middle of the key. k, big and at: how large it is and where (in shares of the sheet) when it is whole and has the sheet to itself */
  const WIDE = { a: -1.12, k: [262, 150], big: 1.16, off: { head: [-9, -17, -0.09], jaw: [35, -8, 0.42], ribs: [-23, 12, -0.17], bit: [13, 24, 0.3] }, box: [196, 140], mid: [15, 0], at: [-0.03, -0.06], smell: [50, 56] };
  const TALL = { a: -0.5, k: [150, 210], big: 1.1, off: { head: [-5, -12, -0.1], jaw: [23, 2, 0.4], ribs: [-14, 11, -0.2], bit: [6, 23, 0.3] }, box: [138, 170], mid: [6, 9], at: [-0.03, -0.1], smell: [0, 0.34] };
  /* the pieces in the order in which they go home. box: what each of them covers, mid: what it turns round, strap: which strip holds it (BT.Key.STRAPS) */
  const PARTS = [{ id: 'head', of: ['stub', 'head'], box: [-34, -66, 68, 82], mid: [0, -34] }, { id: 'jaw', of: ['jaw'], box: [-31, -31, 62, 42], mid: [0, -8], strap: 2 }, { id: 'ribs', of: ['ribs'], box: [-33, 4, 66, 54], mid: [0, 28], strap: 0 }, { id: 'bit', of: ['bit'], box: [-12, 38, 42, 44], mid: [6, 62], strap: 1 }];
  /* where a piece ends up that nothing holds */
  const FALLEN = { jaw: [11, 15, 0.34], ribs: [-11, 9, -0.16], bit: [7, 15, 0.24] };
  /* seconds: his half goes first, then every 0.72 a piece, and its strip after it */
  const HEAD = 0.26, EACH = 0.715, SLIDE = 0.24, TEAR = 0.2, LAND = 0.62, ALL = HEAD + 3 * EACH, LAST = ALL + 0.5, RISE = 3.4, begins = (i) => (i ? HEAD + (i - 1) * EACH : 0);
  const hand = (g, s, x, y, z, a = -0.05) => { g.save(); g.translate(x, y); g.rotate(a); BT.Type.small(g, s, 0, 0, z, BLUE, 'center', 'Hand'); g.restore(); };
  /* the drawing round it, or round some of it: everything that covers in the color of the paper, in a line of dashes */
  function traced(g, names = Object.keys(BT.Key.S), col = PENCIL, fill = PAPER) { const all = names.flatMap((n) => BT.Key.S[n]).map((s) => I.knife.blot(s).p[0]); g.lineJoin = 'round'; g.setLineDash([5.2, 3.6]); g.strokeStyle = col; g.lineWidth = 5; all.forEach((p) => g.stroke(p)); g.setLineDash([]); g.fillStyle = g.strokeStyle = fill; g.lineWidth = 2.4; all.forEach((p) => { g.stroke(p); g.fill(p); }); }
  /* a line with a pen, as far as u: points in shares of z round x, y */
  const pen = (g, x, y, z, L, u, col, w) => { if (u <= 0) return; let all = 0; const d = L.map((p, i) => (i ? Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0)); d.forEach((v) => { all += v; }); let left = all * u; g.beginPath(); L.forEach((p, i) => { if (!i) { g.moveTo(x + p[0] * z, y + p[1] * z); return; } if (left <= 0) return; const q = Math.min(1, left / d[i]), a = L[i - 1]; g.lineTo(x + lerp(a[0], p[0], q) * z, y + lerp(a[1], p[1], q) * z); left -= d[i]; }); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  const BOX = [[-0.34, -0.33], [0.36, -0.36], [0.33, 0.34], [-0.36, 0.32], [-0.33, -0.38]], TICK = [[-0.3, -0.06], [-0.04, 0.3], [0.56, -0.56]], CROSS = [[[-0.42, -0.44], [0.44, 0.42]], [[0.42, -0.46], [-0.44, 0.44]]];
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
    /* what there is of it. It does not change while somebody looks at it. parts: whether each of PARTS is there, strip: whether it gets one of theirs, in the order in which they go home */
    const K = R.keySheet(run), parts = [true].concat(K.have), names = [SAY.head].concat(['keyJaw', 'keyRibs', 'keyBit'].map((id) => ((R.WORDS.desk || {}).shards || {})[id][0])), strip = parts.map((v, i) => !!(i && v && parts.slice(1, i + 1).filter(Boolean).length <= K.tape)), END = K.all ? ALL : LAST;
    /* the strips: those that are used, then those that are left over, and then none */
    const lie = PARTS.map((v, i) => i).slice(1).sort((a, b) => strip[b] - strip[a] || PARTS[a].strap - PARTS[b].strap), tapes = put(SAY.tapes, { n: K.tape, all: K.need }), lacks = names.filter((n, i) => !parts[i]).concat(K.tape < K.need ? [tapes] : []);
    return Q.screen({ label: [SAY.label].concat(lacks.length ? put(SAY.lack, { what: lacks.join(', ') }) : []).join('. '), cls: 'desk' }, (p, done, lay) => {
      const D = lay(run, null, {}), { T, B, mem: M } = D, A = D.area, tall = T.H > T.W, L = tall ? TALL : WIDE; if (M.at === undefined) Object.assign(M, { at: 0, s: 0, up: 0, last: -1 }); B.sync('case'); B.slots.forEach((q) => { if (q.ids && q.ids.includes('brokenKey')) q.away = true; }); D.title = M.at === 3 ? SAY.not : M.at > 1 ? SAY.after : K.all ? SAY.before : SAY.part;
      const w = tall ? A.w - 24 : Math.min(A.w, 830), h = A.h - (tall ? 15 : 4), x = tall ? D.mid : A.x + A.w / 2, y = A.y + h / 2 + (tall ? 5 : 0), whole = Math.min(w / L.k[0], h / L.k[1]), z = whole * L.big * T.D, STRAPS = BT.Key.STRAPS, cs = Math.cos(L.a), sn = Math.sin(L.a);
      /* The list: below the key, or to the right of it. Z: how large it is written, row: from line to line. What is left of the sheet belongs to the key */
      const Z = tall ? clamp(h * 0.041, 17, 26) : clamp(Math.min(h * 0.076, w * 0.041), 16, 27), row = Z * (tall ? 1.24 : 1.3), LW = tall ? Math.min(w - 44, Z * 15) : Z * 11.6, LH = row * (tall ? 7.6 : 8.6), room = tall ? [w - 20, h - LH - 16] : [w - LW - 26, h - 12], k = Math.min(room[0] / L.box[0], room[1] / L.box[1]), mid = tall ? [0, -h / 2 + 8 + room[1] / 2] : [-w / 2 + 8 + room[0] / 2, 0], from = [mid[0] - L.mid[0] * k, mid[1] - L.mid[1] * k], lx = tall ? -LW / 2 : w / 2 - LW - 16, ly = tall ? h / 2 - LH - 4 : -LH / 2 + row * 0.2;
      const sheet = BT.Paper.make('squared', w, h, { seed: 'key', from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, gap: tall ? 19 : 26 }), ghost = cut([-36, -68, 72, 152], z, (g) => traced(g)), pieces = PARTS.map((q, i) => cut(q.box, z, (g) => (parts[i] ? q.of.forEach((n) => BT.Key.P[n](g)) : traced(g, q.of, RED, BLUSH)))), spot = ([X, Y], far) => (tall ? [X * w, Y * h] : [clamp(X * whole, far - w / 2, w / 2 - far), clamp(Y * whole, 24 - h / 2, h / 2 - 20)]);
      let slime = null; const wet = () => slime || (slime = goo(D, tall));
      /* before: they lie in the list, in a row behind (upright) or below (across) what it says about the tape, a little smaller where there is no room. After: over their break */
      const tl = lie.map((i) => STRAPS[PARTS[i].strap][2] * k), tx = tall ? lx + Z * 6.2 : lx + Z * 1.4, ty = ly + row * (tall ? 5 : 6.05), tz = Math.min(tall ? 1 : 0.9, (lx + LW - tx) / (tl[0] + tl[1] + tl[2] + 16), row * 1.02 / (11.6 * k)), rest = (j) => [tx + tz * (tl.slice(0, j).reduce((a, b) => a + b, 0) + tl[j] / 2 + j * 8), ty + [0, 2, -1][j], [0.03, -0.05, 0.04][j]];
      /* what it is made of. s: seconds of the taping, a red one gets its cross when it would have been its turn */
      function list(g, s) {
        pen(g, lx, ly, Z, [[0.02, 0.62], [3, 0.55], [5.9, 0.64]], 1, BLUE, Z * 0.07); BT.Type.small(g, SAY.name, lx, ly, Z * 1.12, BLUE, 'left', 'Hand');
        names.concat(tapes).forEach((n, i) => { const ok = i < 4 ? parts[i] : K.tape >= K.need, c = ok ? BLUE : RED, Y = ly + row * (i + 1), t = s - (i < 4 ? begins(i) : ALL), q = M.at === 3 ? 1 : 0; pen(g, lx + Z * 0.42, Y, Z * 0.86, BOX, 1, c, Z * 0.075); if (ok) pen(g, lx + Z * 0.42, Y, Z * 0.86, TICK, 1, c, Z * 0.13); else CROSS.forEach((l, j) => pen(g, lx + Z * 0.42, Y, Z * 0.86, l, q || clamp((t - j * 0.1) / 0.1), c, Z * 0.13));
          BT.Type.small(g, n, lx + Z * 1.4, Y, Z, c, 'left', 'Hand'); if (i < 4) BT.Type.small(g, SAY.from[i], lx + Z * 6.4, Y + Z * 0.04, Z * 0.84, c, 'left', 'Hand'); });
        if (M.at !== 3) return; const l = [SAY.hint].concat(K.tape < K.need ? SAY.save : []), W = Z * 13, Y = ly + row * (tall ? 6.05 : 7.15); g.save(); if (M.up < 1) { g.beginPath(); g.rect(lx - 4, Y - row, W * M.up, row * 3); g.clip(); } l.forEach((q, i) => BT.Type.small(g, q, lx, Y + i * Z * 1.02, Z * 0.88, BLUE, 'left', 'Hand')); g.restore();
      }
      T.add({ x, y, z: 10, w, h, rot: tall ? 0.008 : -0.006, sheet, draw(g, q) {
        const s = M.at === 0 ? 0 : M.at === 1 ? M.s : END, e = M.at === 2 ? outCubic(clamp(M.up / 0.42)) : 0, cx = lerp(from[0], w * L.at[0], e), cy = lerp(from[1], h * L.at[1], e), big = lerp(1, whole * L.big / k, e);
        q.sheet.draw(g, q.x, q.y, { rot: q.rot }); g.translate(q.x, q.y); g.rotate(q.rot);
        /* as soon as it is whole nobody needs the list any more: it is rubbed out, and the key gets the sheet to itself */
        if (e < 1) { g.save(); if (e > 0) { g.beginPath(); g.rect(-w / 2 + w * e, -h / 2, w, h); g.clip(); } list(g, s); g.restore(); }
        g.save(); g.translate(cx, cy); g.scale(big, big); g.save(); g.rotate(L.a); g.scale(k, k); ghost.put(g);
        /* what is missing throbs when it would have been its turn */
        PARTS.forEach((v, i) => { if (parts[i]) return; const t = clamp((s - begins(i)) / 0.5), c = 1 + 0.12 * Math.sin(PI * t) * Math.abs(Math.cos(PI * 1.5 * t)), [mx, my] = v.mid; g.save(); g.translate(mx, my); g.scale(c, c); g.translate(-mx, -my); pieces[i].put(g); g.restore(); });
        PARTS.forEach((v, i) => { if (!parts[i]) return; const t = s - begins(i), r = 1 - outBack(clamp(t / SLIDE)), f = i && !strip[i] ? outBack(clamp((t - 0.46) / 0.26)) : 0, [dx, dy, a] = L.off[v.id], [fx, fy, fa] = FALLEN[v.id] || FALLEN.jaw, [mx, my] = v.mid; g.save(); g.translate(dx * r + fx * f + mx, dy * r + fy * f + my); g.rotate(a * r + fa * f); g.translate(-mx, -my); pieces[i].put(g); g.restore(); }); g.restore();
        lie.forEach((i, j) => { const [X, Y, l, a, seed] = STRAPS[PARTS[i].strap], t = s - begins(i) - TEAR, u = strip[i] ? smooth(clamp(t / (LAND - TEAR))) : 0, [rx, ry, ra] = rest(j), px = (X * cs - Y * sn) * k, py = (X * sn + Y * cs) * k, up = Math.sin(PI * u), c = lerp(tz, 1, u) + 0.16 * up - (u && t > LAND - TEAR && t < LAND - TEAR + 0.1 ? 0.05 : 0); g.save(); g.translate(lerp(rx - cx, px, u), lerp(ry - cy, py, u) - 34 * up); g.rotate(lerp(ra, a + L.a, u) + 0.22 * up); g.scale(c, c);
          if (j < K.tape) BT.Paper.tape(g, 0, 0, l * k, 0, { w: 11.6 * k, seed }); else { g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeStyle = RED; g.fillStyle = BLUSH; g.beginPath(); g.rect(-l * k / 2, -5.4 * k, l * k, 10.8 * k); g.fill(); g.stroke(); g.setLineDash([]); } g.restore(); }); g.restore();
        if (M.at === 2) { const u = clamp((M.up - 0.7) / 0.7), Z = tall ? 27 : Math.max(24, Math.min(38, h * 0.09)), W = Z * 13, [X, Y] = spot(L.smell, W / 2 + (tall ? 0 : Math.max(0, 520 - w) * 0.75 + 12)); g.save(); if (u < 1) { g.beginPath(); g.rect(X - W / 2, Y - 60, W * u, 120); g.clip(); } hand(g, SAY.smell, X, Y, Z); g.restore(); }
      }, free() { sheet.free(); drop(ghost.c, ...pieces.map((q) => q.c)); if (slime) slime.free(); } });

      const yes = (s, tap) => { since = performance.now(); B.yes(s, { id: 'ok', tap: () => { if (performance.now() - since > 420) tap(); } });      // the finger that has pressed one must not press the next one as well
         if (keyed()) B.Y.btn.focus({ preventScroll: true }); }, no = () => B.no(SAY.home, { id: 'pass', tap: () => { if (performance.now() - since > 420) leave(null); } });
      const leave = (v) => { if (M.gone) return; M.gone = true; sfx('tap'); done(v); };
      /* while it is taped there is nothing to press: every key hurries it, as a finger does (UI.night) */
      p.addEventListener('keydown', (e) => { if (D.over || M.at !== 1 || !/^(Enter| |Escape)$/.test(e.key)) return; e.preventDefault(); if (!e.repeat && T.rate < 3) T.rate = 3; });
      const still = async () => { while (!D.over && T.rate > 9e3) await T.wait(1); };      // turned: first everything lies there again
      async function tape() {
        if (M.at > 1) return; M.at = 1; B.yes(null); B.no(null); p.focus({ preventScroll: true }); await still(); if (D.over) return;
        if (!calm()) { const s0 = M.s; await T.play((END - s0) * 1000, (u) => { M.s = lerp(s0, END, u); PARTS.forEach((v, i) => { if (!i || M.last >= i || M.s < begins(i) + (strip[i] ? TEAR : 0.02)) return; M.last = i; if (strip[i]) sfx('tape_pull', { step: i, pitch: i - 2 }); else if (parts[i]) { sfx('paper_slide'); T.wait(440).then(() => { if (!D.over) sfx('paper_slide', { pitch: -4 }); }); } else sfx('deny', { pitch: -i * 2, vol: 0.7 }); }); }); if (D.over) return; }
        M.s = END; T.rate = 1; if (!K.all) { failed(); return; } M.at = 2; D.say(SAY.after); sfx('taped'); fits();
      }
      /* it was not all there. The list stays, with what one has to know about it */
      async function failed() { M.at = 3; D.say(SAY.not); sfx('paper_land'); last(); if (calm()) { M.up = 1; T.wake(); return; } await T.play(620, (u) => { M.up = u; }); }
      const last = () => yes(SAY.home, () => leave(null));
      /* the sheet first, then what comes up. It creeps for as long as somebody stays here */
      async function fits() {
        const S = wet(), from = M.up; if (calm()) { M.up = 60; S.rise(1); T.wake(); ask(); return; } S.rise((M.up - 0.25) / RISE); await still(); if (D.over) return; let sound = M.up > 0.5 ? 3 : 0, asked = false, t = 0, last = T.t;
        if (from < 1.5) T.play((1.5 - from) * 1000, () => {});      // so that the sheet is painted while the key moves and the words are written
        while (!D.over) { const dt = T.t - last; last = T.t; M.up += dt; if ((t += dt) > 0.05) { t = 0; S.creep(M.up); } if (M.up < RISE + 0.4) S.rise((M.up - 0.25) / RISE); if (sound < 3 && M.up > 0.5 + sound * 0.8) sfx(sound++ ? 'bubble' : 'drip', { vol: 0.8, pitch: -4 }); if (!asked && M.up > 0.5) { asked = true; ask(); } await T.wait(M.up < RISE + 0.4 ? 1 : 50); }
      }
      function ask() { no(); yes(SAY.down, () => leave('mend')); }
      if (M.at === 0) { no(); yes(SAY.tape, () => { sfx('tap'); tape(); }); } else if (M.at === 1) tape(); else if (M.at === 3) { M.up = 1; last(); } else { ask(); fits(); } T.wake();
    });
  };
})(window.BT = window.BT || {});

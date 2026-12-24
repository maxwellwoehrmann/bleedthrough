/* BLEEDTHROUGH: what happens to the paper itself.

     await Cine.turnPage({page, world, swap})     the sheet curls off its binding; the other side is where your ink came through
     await Cine.crumple({page, world, swap})      the full page is screwed up and thrown at the back of the room

   page(g, t, dt)    draws the notebook page (default BT.Board.draw)
   world(g, t, dt)   draws everything behind it, every frame. Leave it out and the last frame on screen is kept
   over(g, t, dt)    optional: things in front of the page, such as the opponent's hand
   swap()            called once the old sheet has been photographed: open the next page here
   Both take well under a second and a half and end with the new page exactly where the board draws it.

     Cine.turnPage.ahead(page)       a list of small jobs that photograph the sheet and soak it through before anybody turns it.
                                     Done or half done, the turn picks it up from there, as long as it is still the same sheet */
(function (BT) {
  'use strict';
  const I = BT.Ink, Stage = BT.Stage, Cine = BT.Cine, K = Cine.kit;
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, noise2, canvas, form, blot, brush, merge } = I;
  const { NIGHT, BLUE, dline, oval, quad, sfx } = K;
  const PAPER = '#f3ecdc', SHADE = '#d9ccb2', PAD = 14;

  /* a flat photograph of the page, straightened: k pixels per page unit, page centre in the middle */
  function photo(page, t, k) {
    const v = Stage.view, full = canvas(v.W * v.dpr, v.H * v.dpr), c = full.getContext('2d'); Stage.page(c); page(c, t, 0);
    const w = 400 + PAD * 2, h = v.pageH + PAD * 2, out = canvas(w * k, h * k), g = out.getContext('2d');
    g.setTransform(k, 0, 0, k, w * k / 2, h * k / 2); g.scale(1 / v.p, 1 / v.p); g.rotate(-Stage.TILT); g.translate(-v.cx, -v.pageY); g.drawImage(full, 0, 0, v.W, v.H);
    full.width = full.height = 0; return { cv: out, w, h, k };
  }
  /* the other side: every blue thing has soaked through, spread, and dried at the edges. done(canvas) gets it when the jobs are through */
  function reverse(P, done) {
    const w = Math.round(P.w), h = Math.round(P.h), A = new Float32Array(w * h), B = new Float32Array(w * h), T = new Float32Array(w * h); let c, g, im, d;
    const blur = (S, n) => { for (let y = 0; y < h; y++) { let s = 0; for (let x = -n; x < w; x++) { s += (x + n < w ? S[y * w + x + n] : 0) - (x - n - 1 >= 0 ? S[y * w + x - n - 1] : 0); if (x >= 0) T[y * w + x] = s / (n * 2 + 1); } } const s = new Float32Array(w); for (let y = -n; y < h; y++) { const a = (y + n) * w, b = (y - n - 1) * w, o = y * w; for (let x = 0; x < w; x++) { s[x] += (y + n < h ? T[a + x] : 0) - (y - n - 1 >= 0 ? T[b + x] : 0); if (y >= 0) S[o + x] = s[x] / (n * 2 + 1); } } };
    const rgb = (n, a) => [n >> 16, (n >> 8) & 255, n & 255, a], C = { p: rgb(0xe9dfca, 255), s: rgb(0xb9c0e2, 255), m: rgb(0x5a6bd6, 255), d: rgb(0x1729b4, 255), e: rgb(0x0b1470, 255), r: rgb(0xe2b3a2, 255) };
    const jobs = [
      () => { c = canvas(w, h); g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.drawImage(P.cv, 0, 0, w, h); im = g.getImageData(0, 0, w, h); d = im.data; for (let i = 0; i < w * h; i++) { const r = d[i * 4], q = d[i * 4 + 1], b = d[i * 4 + 2]; A[i] = clamp((b - r + 12) / 130); B[i] = clamp((r - Math.max(q, b) - 30) / 110); } },
      () => blur(A, 5), () => blur(A, 5), () => { blur(B, 3); blur(B, 3); }];
    const N = 6; for (let k = 0; k < N; k++) jobs.push(() => { for (let y = Math.floor(h * k / N), e = Math.floor(h * (k + 1) / N); y < e; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = A[i] * 1.5 + noise2(x * 0.06, y * 0.06, 5) * 0.12 + noise2(x * 0.22, y * 0.22, 6) * 0.05; const q = a > 0.74 ? C.d : a > 0.7 ? C.e : a > 0.4 ? C.m : a > 0.37 ? C.d : a > 0.17 ? C.s : B[i] > 0.24 ? C.r : C.p; d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = q[3]; } });
    jobs.push(() => { g.putImageData(im, 0, 0); done(c); }); return jobs;
  }
  const page0 = (g, t, dt) => { if (BT.Board && BT.Board.draw) BT.Board.draw(g, t, dt); };
  /* whatever is behind the paper while it moves */
  function backdrop(o) {
    if (o.world) return (g, t, dt) => { Stage.screen(g); o.world(g, t, dt); };
    const c = canvas(Stage.canvas.width, Stage.canvas.height); c.getContext('2d').drawImage(Stage.canvas, 0, 0); return (g) => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); };
  }

  // ============================================================ the turn
  const LEAN = -0.36;                                      // the sheet is pulled by its bottom corner, so the roll leans
  /* both sides of the sheet that lies there now, laid out so that the roll is upright */
  function sheet(page) {
    const v = Stage.view, k = v.dpr * v.p, D = { of: BT.Board && BT.Board.state, page, key: [Stage.canvas.width, Stage.canvas.height, v.p, v.desk].join(), k, front: null, rear: null, jobs: null }; let P;
    const lay = (src, edge) => { const cv = canvas(D.w * k, D.h * k), g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, D.w * k / 2, D.h * k / 2); g.rotate(-LEAN); if (edge) { g.beginPath(); g.rect(-D.hw, -D.hh, D.hw * 2, D.hh * 2); g.clip(); } g.drawImage(src, -P.w / 2, -P.h / 2, P.w, P.h); if (edge) { for (let i = 0; i < 9; i++) dline(g, [[-D.hw, -D.hh + 40 + i * 42, 1], [D.hw, -D.hh + 41 + i * 42, 1]], '#c9c4bd'); g.lineWidth = 5; g.strokeStyle = NIGHT; g.strokeRect(-D.hw, -D.hh, D.hw * 2, D.hh * 2); } return cv; };
    D.jobs = [
      () => { P = photo(page, 0, k); const c = Math.abs(Math.cos(LEAN)), s = Math.abs(Math.sin(LEAN)); Object.assign(D, { w: P.w * c + P.h * s, h: P.w * s + P.h * c, hw: P.w / 2 - PAD, hh: P.h / 2 - PAD }); },
      () => { D.front = lay(P.cv, false); },
      () => { D.jobs.unshift(...reverse(P, (bk) => { I.drop(P.cv); D.jobs.unshift(() => { D.rear = lay(bk, true); I.drop(bk); }); })); },
    ];
    return D;
  }
  let next = null;                                         // the sheet that was photographed ahead of time
  const forget = () => { if (next) { I.drop(next.front, next.rear); next.jobs = []; next = null; } };
  const same = (page) => { const v = Stage.view; return next && next.page === page && next.of === (BT.Board && BT.Board.state) && next.key === [Stage.canvas.width, Stage.canvas.height, v.p, v.desk].join(); };

  Cine.turnPage = function (o = {}) {
    const page = o.page || page0, dur = 0.95; let back, front, rear, D, drops = [], hit = 0, seen = 0;
    return Cine.play({
      dur,
      begin() {
        if (!same(page)) { forget(); next = sheet(page); } D = next; next = null; while (D.jobs.length) D.jobs.shift()();
        back = backdrop(o); front = D.front; rear = D.rear;
        const R = rnd(31); drops = Array.from({ length: 16 }, () => [R.range(0.25, 0.7), R.range(-0.45, 0.45), R.range(-150, 60), R.range(-230, -40), R.range(2, 6.5)]);
        sfx('page_turn');
      },
      draw(g, t, dt, u) {
        if (++seen === 2 && o.swap) { o.swap(); return; }     // under the photograph, which stays on the glass for this one frame: building a page is work enough
        back(g, t, dt); Stage.page(g); page(g, t, dt); if (o.over) { Stage.screen(g); o.over(g, t, dt); }
        const p = u / dur, e = p < 0.2 ? 0.1 * outCubic(p / 0.2) : 0.1 + 0.9 * Math.pow((p - 0.2) / 0.8, 1.5), half = D.w / 2, R = lerp(16, 58, smooth(0, 0.5, p)), f = lerp(half + 8, -half - R * 3.4 - 60, e), q = Math.PI * R, k = D.k, H = D.h / 2;
        Stage.page(g); g.rotate(LEAN);
        const strip = (img, u0, u1, x0, x1) => { const a = Math.max(-half, u0), b = Math.min(half, u1); if (b - a < 0.01) return; const X0 = lerp(x0, x1, (a - u0) / (u1 - u0)), X1 = lerp(x0, x1, (b - u0) / (u1 - u0)), l = Math.min(X0, X1), w = Math.abs(X1 - X0); if (w < 0.02) return; g.save(); if (X1 < X0) { g.translate(l * 2 + w, 0); g.scale(-1, 1); } g.drawImage(img, (a + half) * k, 0, Math.max(1, (b - a) * k), img.height, l - 0.35, -H, w + 0.7, D.h); g.restore(); };
        // the shadow it drags over the fresh page: solid, with a combed edge, and only on paper
        g.save(); g.rotate(-LEAN); g.beginPath(); g.rect(-D.hw, -D.hh, D.hw * 2, D.hh * 2); g.clip(); g.rotate(LEAN);
        const sx = f + R * 0.9, sw = 12 + R * 0.55; g.fillStyle = NIGHT; g.beginPath(); g.moveTo(f - 40, -H); for (let i = 0; i <= 40; i++) { const y = lerp(-H, H, i / 40); g.lineTo(sx + sw * (0.75 + 0.2 * noise1(i * 0.5, 3)), y); if (i < 40) g.lineTo(sx + sw + 6 + 20 * Math.abs(noise1(i * 2.3, 8)), y + D.h / 80); } g.lineTo(f - 40, H); g.closePath(); g.fill(); g.restore();
        // still flat; then up the near side of the roll; then over the top, showing its back; then lying face down
        strip(front, -half, f, -half, f);
        const n = 18, at = (a) => f + R * Math.sin(a); for (let i = 0; i < n / 2; i++) { const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI; strip(front, f + a0 * R, f + a1 * R, at(a0), at(a1)); }
        if (f + q < half) strip(rear, f + q, half, f, f - (half - f - q)); for (let i = n / 2; i < n; i++) { const a0 = i / n * Math.PI, a1 = (i + 1) / n * Math.PI; strip(rear, f + a0 * R, f + a1 * R, at(a0), at(a1)); }
        // the roll is drawn, not lit: a heavy edge and pen strokes wrapping round it. only where there is paper
        const c = Math.cos(LEAN), s = Math.sin(LEAN), inside = (uu, y) => Math.abs(uu * c - y * s) < D.hw && Math.abs(uu * s + y * c) < D.hh, um = f + q / 2; let run = []; const flush = () => { if (run.length > 1) dline(g, run, NIGHT); run = []; };
        for (let y = -H; y <= H; y += 9) { if (inside(um, y)) run.push([f + R + noise1(y * 0.05, 2) * 0.8, y, 6.5]); else flush(); } flush();
        for (let y = -H + 6; y < H; y += 11) { const l = R * (0.5 + 0.42 * Math.abs(noise1(y * 0.31, 5))), j = noise1(y, 9) * 4; if (inside(um, y) && inside(um + l * 0.8, y)) dline(g, [[f + R - 1, y + j, 4.4], [f + R - l * 0.5, y + j + 1.5, 2.6], [f + R - l, y + j + 1, 0.3]], NIGHT); }
        // loose ink gets thrown off the back
        for (const d of drops) { const v = p - d[0] * 0.7; if (v < 0 || v > 0.3) continue; const a = v / 0.3, x = f - 30 + d[2] * a, y = d[1] * D.h * 0.7 + d[3] * a + 260 * a * a, r = d[4] * (1 - a * 0.7); oval(g, x, y, r + 1.8, r + 1.8, NIGHT); oval(g, x, y, r, r, BLUE); }
        if (p > 0.62 && !hit) { hit = 1; sfx('stain', { vol: 0.5 }); }
        Stage.screen(g);
      },
      end() { if (seen < 2 && o.swap) { seen = 2; o.swap(); } if (!front) return; I.drop(front, rear); front = rear = null; },
    });
  };
  Cine.turnPage.ahead = (page = page0) => { if (!same(page)) { forget(); next = sheet(page); } const D = next, step = () => { if (D !== next || !D.jobs.length) return null; if (!same(D.page)) { forget(); return null; } D.jobs.shift()(); return [step]; }; return [step]; };
  Cine.turnPage.forget = forget;

  // ============================================================ the crumple
  Cine.crumple = function (o = {}) {
    const page = o.page || page0, N = 9, dur = 1.3; let back, old, fresh, V, tri, ball, creases, hit = 0; const at = (k, u, s, f) => { if (u > s && !(hit & k)) { hit |= k; f(); } };
    return Cine.play({
      dur,
      begin() {
        const k = Math.min(2, Stage.view.dpr) * Stage.view.p; back = backdrop(o); old = photo(page, 0, k); if (o.swap) o.swap(); fresh = photo(page, 0, k); sfx('crumple');
        const R = rnd(77); V = []; tri = [];
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * old.w, y = (j / N - 0.5) * old.h, a = R() * TAU, r = 80 * Math.sqrt(R()), e = i % N === 0 || j % N === 0 ? 1 : 0.72; V.push({ x, y, tx: Math.cos(a) * r * 1.02, ty: Math.sin(a) * r * 0.95, z: R.range(-1, 1), d: 0.25 * (1 - Math.hypot(x, y) / 290) * e }); }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if ((i + j) & 1) tri.push([a, b, c], [b, d, c]); else tri.push([a, b, d], [a, d, c]); }
        I.seed(77100); ball = form('-66,-16! -44,-34! -46,-60! -8,-56! 12,-74! 40,-52! 66,-40! 60,-8! 76,18! 48,36! 38,64! 6,54! -22,72! -42,46! -70,34! -56,8!', { w: [3, 9], shade: 0.8, rough: 1.4 });
        creases = { sh: blot('16,-80! 30,-40! 22,-4! 44,16! 14,40! 10,60! 30,90! 90,70! 90,-70!', { rough: 1.6 }), ln: merge(...['-46,-60,3! -18,-26,4.6! 12,-74,2!', '-18,-26,4! -66,-16,1.6!', '-18,-26,4! -8,10,4.4! 40,-52,1.4!', '-56,8,1.6! -8,10,4.4! -22,72,1.6!', '-42,46,1! -30,28,3! -8,10,2!', '-8,10,3.4! 38,64,1!', '60,-8,1! 26,-2,3! -8,10,1.6!'].map((s) => brush(s, { rough: 0.8 }))), bl: merge(blot('-34,-34! -20,-40 -16,-28 -30,-24!', { rough: 1.4 }), blot('-30,34! -18,30 -12,42 -26,46!', { rough: 1.4 }), blot('-6,-2! 6,-8 10,4 -2,8!', { rough: 1.4 })) };
      },
      draw(g, t, dt, u) {
        back(g, t, dt);
        // the clean sheet lands first, under the mess
        const s = clamp((u - 0.62) / 0.24), y = (1 - s * s) * (Stage.view.H * 0.8) / Stage.view.p, land = u > 0.86 ? Math.sin(clamp((u - 0.86) / 0.16) * Math.PI) * 0.012 : 0;
        at(1, u, 0.84, () => { sfx('land'); Stage.shake(0.22); });
        if (u > 0.62) { Stage.page(g); g.translate(0, y); g.rotate(0.12 * (1 - s)); g.scale(1 + land, 1 - land); g.drawImage(fresh.cv, -fresh.w / 2, -fresh.h / 2, fresh.w, fresh.h); }
        const c = clamp(u / 0.46);
        if (c < 1) {
          Stage.page(g); const j = Math.sin(u * 70) * 3 * (1 - c); g.translate(j, 0); g.rotate(-0.14 * c);
          const P = V.map((v, i) => { const e = smooth(v.d, v.d + 0.72, c), n = Math.sin(e * Math.PI); return [lerp(v.x, v.tx, e * e * (3 - 2 * e)) + noise1(i * 3 + u * 9, 4) * 22 * n, lerp(v.y, v.ty, e) + noise1(i * 5 + u * 9, 7) * 22 * n, v.z * e]; });
          const all = tri.map((q) => ({ q, z: P[q[0]][2] + P[q[1]][2] + P[q[2]][2] })).sort((a, b) => a.z - b.z), k = old.k; const rim = [...Array(N + 1).keys()].map((i) => i).concat([...Array(N).keys()].map((i) => (i + 2) * (N + 1) - 1), [...Array(N).keys()].map((i) => (N + 1) * (N + 1) - 2 - i), [...Array(N - 1).keys()].map((i) => (N - 1 - i) * (N + 1)));
          g.lineJoin = 'round'; g.beginPath(); rim.forEach((i) => g.lineTo(P[i][0], P[i][1])); g.closePath(); g.lineWidth = 9; g.strokeStyle = NIGHT; g.stroke(); g.fillStyle = NIGHT; g.fill();
          for (const { q } of all) {
            const [a, b, d] = q.map((i) => P[i]), [A, B, E] = q.map((i) => V[i]), den = (B.x - A.x) * (E.y - A.y) - (E.x - A.x) * (B.y - A.y); if (Math.abs(den) < 1e-3) continue;
            const m11 = ((b[0] - a[0]) * (E.y - A.y) - (d[0] - a[0]) * (B.y - A.y)) / den, m12 = ((b[1] - a[1]) * (E.y - A.y) - (d[1] - a[1]) * (B.y - A.y)) / den, m21 = ((d[0] - a[0]) * (B.x - A.x) - (b[0] - a[0]) * (E.x - A.x)) / den, m22 = ((d[1] - a[1]) * (B.x - A.x) - (b[1] - a[1]) * (E.x - A.x)) / den, dx = a[0] - m11 * A.x - m21 * A.y, dy = a[1] - m12 * A.x - m22 * A.y;
            const flip = m11 * m22 - m12 * m21 < 0, tilt = (b[2] - a[2]) * 0.8 + (d[2] - a[2]) * 0.6;
            g.save(); g.beginPath(); const cx = (a[0] + b[0] + d[0]) / 3, cy = (a[1] + b[1] + d[1]) / 3; for (const p of [a, b, d]) g.lineTo(p[0] + (p[0] - cx) * 0.03, p[1] + (p[1] - cy) * 0.03); g.closePath();
            if (tilt > 0.85 && c > 0.3) { g.fillStyle = NIGHT; g.fill(); } else if (flip) { g.fillStyle = SHADE; g.fill(); } else { g.clip(); g.transform(m11, m12, m21, m22, dx, dy); g.drawImage(old.cv, -old.w / 2, -old.h / 2, old.w, old.h); }
            g.restore(); if (c > 0.25 && tilt < -0.2) dline(g, [[a[0], a[1], 0.6], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 3.4 * c], [b[0], b[1], 0.6]], NIGHT);
          }
        } else {                                             // over the shoulder
          const q = clamp((u - 0.52) / 0.5), v = Stage.view, a = Stage.pageToScreen(0, 0), x = a.x + v.W * 0.62 * q, y2 = a.y - Math.sin(q * Math.PI * 0.62) * v.H * 0.62 + q * q * v.H * 0.1, z = v.p * lerp(1.15, 0.42, q), sq = u < 0.52 ? Math.sin((u - 0.46) / 0.06 * Math.PI) * 0.22 : 0;
          at(2, u, 0.52, () => sfx('whoosh')); if (q < 1) { Stage.screen(g); g.translate(x, y2); g.rotate(q * 8); g.scale(z * (1 + sq), z * (1 - sq)); ball.draw(g, PAPER, NIGHT); ball.within(g, (g) => { creases.bl.fill(g, BLUE); creases.sh.fill(g, NIGHT); }); creases.ln.fill(g, NIGHT); }
          if (q > 0.05 && q < 0.8) { Stage.screen(g); for (let i = 0; i < 3; i++) { const r = q - 0.06 - i * 0.045, X = (r2) => a.x + v.W * 0.62 * r2, Y = (r2) => a.y - Math.sin(r2 * Math.PI * 0.62) * v.H * 0.62 + r2 * r2 * v.H * 0.1; if (r > 0.02) dline(g, [[X(r - 0.08), Y(r - 0.08) + (i - 1) * 16, 0.6], [X(r), Y(r) + (i - 1) * 16, 4]], NIGHT); } }
        }
        if (o.over) { Stage.screen(g); o.over(g, t, dt); } Stage.screen(g);
      },
      end() { if (old) I.drop(old.cv, fresh.cv); old = null; },
    });
  };
})(window.BT = window.BT || {});

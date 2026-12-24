/* BLEEDTHROUGH: THE FALL. A chain has gone deeper than any other today, and the camera goes after the ink. (The floors are in depth-a.js and depth-b.js.)

     const f = BT.Depth.fall({to, from, record, calm})
       to      1..12, the floor where the ink stops. Its name is what gets written there
       from    {x, y} in css px of the screen: where on the page it goes in. Default: the middle of the page
       record  true: deeper than ever, not just today. Says so
       calm    default Stage.calm. No journey: a cut to the last floor, everything has happened, held, back
     f.draw(g, dt)   every frame, dt in seconds, over whatever is on the stage. The first call takes a picture of the stage: that is the page we fall away from.
                     false: it is over and nothing was drawn, the frame is yours again (a hard cut)
     f.done          Promise, when it is over   .skip() is over now
     f.lands         seconds until the ink hits something (the whistle ends, "thup")   .length all of it: 0.7 for floor 1, 1.6 for floor 12
     BT.Depth.warm(to)   paint ahead, a few ms after each frame. As soon as a chain gets long; again with a bigger number if it goes on. A Promise. Without it the
                         last floor is painted when the fall starts (a hitch) and the others stay black
     BT.Depth.free()     forget the pictures. The fall does it itself, and so does half a minute without one

   One light: it is dark down here, only the ink shines. The floor where it stops lights up when it is hit. That is also what keeps twelve loud
   floors in a second from flashing: light and dark change places twice in a whole fall, never more. SHADE is chosen so that neither the
   yellow nor the red gets through strongly enough to count as a flash (WCAG 2.3.1). Do not make it lighter.
   Everything is measured in floor units, 390 across: the page lies above the floors, from 0 to the height of the screen. */
(function (BT) {
  'use strict';
  const I = BT.Ink, D = BT.Depth, { clamp, lerp, smooth, outCubic, canvas, rnd } = I, { wet, hang, bead, blotch } = D.kit, { line } = BT.Figure;
  const NIGHT = '#120c14', SHADE = '#59619e', TEAL = '#0d6a72', SUN = '#ffc914', BONE = '#f9ebd0', W = 390, F = 460, MID = 195;
  const TUG = 0.07, LAST = 0.11, FAR = 0.3, HOLD = 0.5, CALM = 0.7, now = () => performance.now();

  // ============================================================ painting ahead
  let pics = [], jobs = [], told = [], pumping = false, live = null, bored = 0;
  /* i 1..12. fine: the one we stop at, twice as sharp */
  const grade = (fine) => { const V = BT.Stage.view, k = V.W / W; return k * (fine ? Math.min(2, V.dpr) : 1); };
  const has = (i, fine) => pics[i] && pics[i].q >= grade(fine) - 0.01;
  function paint(i, fine) {
    const q = grade(fine), c = canvas(Math.round(W * q), Math.round(F * q)), g = c.getContext('2d'); g.scale(c.width / W, c.height / F); D.floors[i - 1].paint(g);
    if (pics[i]) pics[i].c.width = 0; pics[i] = { c, q }; if (!fine) D.floors[i - 1].free();
  }
  /* our shapes are nobody else's business */
  function alone(fn, later = null) { const k = [I.queue, I.haste, I.later]; I.queue = I.haste = null; I.later = later; try { return fn(); } finally { [I.queue, I.haste, I.later] = k; } }
  /* one floor: first its shapes, one after the other, then the picture */
  const order = (i, fine) => [() => { if (has(i, fine)) return null; const L = []; alone(() => D.floors[i - 1].build(), L); return [...L, () => paint(i, fine)]; }];
  /* returns true while there is more */
  function work(ms) { const end = now() + ms; while (jobs.length) { const more = alone(jobs.shift()); if (Array.isArray(more)) jobs.unshift(...more); if (now() > end) break; } if (!jobs.length) { told.forEach((f) => f()); told = []; } return jobs.length > 0; }
  function pump() { if (pumping) return; pumping = true; requestAnimationFrame(() => setTimeout(() => { pumping = false; if (live) return; if (work(4)) pump(); }, 0)); }
  function warm(to) {
    to = clamp(Math.round(to), 1, D.floors.length); clearTimeout(bored); bored = setTimeout(() => { if (!live) free(); }, 30000);
    jobs = []; for (let i = to; i > 0; i--) if (!has(i, i === to)) jobs.push(...order(i, i === to));      // from below: the last one is the one that has to be there
    if (to === D.floors.length && !has(to, true)) paint(to, true);
    jobs.push(() => letters(to)); const p = new Promise((f) => told.push(f)); pump(); return p;
  }
  function free() { clearTimeout(bored); jobs = []; told.forEach((f) => f()); told = []; pics.forEach((p) => { p.c.width = 0; }); pics = []; D.floors.forEach((f) => f.free()); }

  // ============================================================ the name
  /* how high the ground under the last floor is: there it gets written, and nobody sees what comes below. In floor units */
  const under = (V) => { const k = V.W / W, soft = ((V.safe && V.safe.bottom) || 0) / k; return clamp(V.H / k - F - soft - 60, 104, 196) + soft; };
  /* one line or two, whatever comes out bigger */
  function layout(name, w, h) {
    const T = BT.Type, s = name.toUpperCase(), q = s.split(' '), fit = (L) => { const wide = Math.max(...L.map((l) => T.width(l, 100))) / 100; return { L, size: Math.floor(Math.min(w / wide, h / (L.length * 0.98 + 0.06), 92)) }; };
    let best = fit([s]); for (let i = 1; i < q.length; i++) { const two = fit([q.slice(0, i).join(' '), q.slice(i).join(' ')]); if (two.size > best.size * 1.12) best = two; } return best;
  }
  const sign = (n, V, rec) => layout(D.floors[n - 1].name, V.W - 36, under(V) * V.W / W - ((V.safe && V.safe.bottom) || 0) - (rec ? 26 : 8));
  /* a letter costs a millisecond the first time: draw them where nobody looks */
  function letters(n) { const S = BT.Stage, V = S.view, L = []; for (const rec of [false, true]) { const q = sign(n, V, rec); for (const ch of new Set(q.L.join(''))) L.push(() => { const g = S.g; g.save(); S.screen(g); BT.Type.text(g, ch, -4000, 0, q.size, BONE); g.restore(); }); } return L; }

  // ============================================================ the movement
  function fall(o = {}) {
    if (live) live.skip(); const S = BT.Stage, V = S.view, n = clamp(Math.round(o.to || 1), 1, D.floors.length), floor = D.floors[n - 1], calm = o.calm === undefined ? !!S.calm : !!o.calm, far = floor.id === 'far';
    const k = V.W / W, H = V.H / k, top = (i) => H + (i - 1) * F, from = o.from && typeof o.from === 'object' ? [o.from.x / k, o.from.y / k] : [V.cx / k, V.pageY / k];
    const T = calm ? 0 : 0.2 + 0.9 * (n - 1) / 11, hold = calm ? CALM : HOLD, end = top(n) + F + under(V) - H, goal = top(n) + floor.at[1], R = rnd(4100 + n), drops = []; for (let i = 0; i < 12; i++) drops.push([(i % 2 ? 1 : -1) * R.range(26, 128), R(), R.range(900, 1900), R.range(3.4, 8.5)]);
    let t = 0, page = null, over = false, tell; const done = new Promise((f) => { tell = f; });

    /* the camera's way: [until, where]. A floor flies in, stays for two frames or three, and the next one comes sooner */
    const way = [], mids = n - 1, rest = T - TUG - (far ? FAR : LAST); let sum = 0, at = TUG; for (let i = 1; i <= mids; i++) sum += 0.94 ** i;
    for (let i = 1; i <= mids; i++) { at += rest * 0.94 ** i / sum; way.push([at, Math.max(0, top(i) + F / 2 - H / 2)]); }
    const CREEP = 24, tugged = (t) => -15 * outCubic(clamp(t / TUG));
    function camera(t) {
      if (calm) return end; if (t < TUG) return tugged(t); let a = -15, s = TUG;
      for (const [e, y] of way) { if (t < e) { const u = (t - s) / (e - s), b = y - CREEP; return u < 0.5 ? lerp(a, b, 1 - (1 - u * 2) ** 2.4) : lerp(b, y + CREEP, (u - 0.5) * 2); } a = y + CREEP; s = e; }
      if (t < T) { const u = (t - s) / (T - s); return far ? a : lerp(a, end, u ** 1.5); }
      const q = t - T; return end + (far || calm ? 0 : 30 * Math.sin(Math.min(Math.PI * 2, q * 34)) * Math.exp(-q * 13));      // it has weight: the ground gives, and pushes back
    }
    /* where the tip of the ink is. It is ahead of us, and slows down for nobody */
    function tip(t, c) {
      if (far && t > T - FAR) return Math.min(top(n), camera(T - FAR) + H * 0.72 + (t - T + FAR) * 4000);
      const a = clamp((t - TUG * 0.4) / 0.09), b = clamp((t - (T - LAST)) / LAST), y = lerp(from[1], H * 0.7, a * a); return Math.min(goal, c + lerp(y, goal - end, b));
    }

    // ---- the ink: one line from the page down to its tip, in one go with every puddle on the way, so that it has one rim
    const mark = (y) => { const l = ((y - H) % F + F) % F; return y > H ? smooth(0, 1, Math.max((84 - l) / 50, (l - 378) / 50)) : 0; };      // 1 inside the ground
    const half = (y) => lerp(8 + 1.9 * Math.sin(y * 0.027) + 1.1 * Math.sin(y * 0.071), y > top(n - 1) + 300 ? 14.5 : 10, mark(y)), bend = (y) => (y >= H ? MID + (1 - mark(y)) * 2.6 * Math.sin(y * 0.019) : lerp(from[0], MID, clamp((y - from[1]) / Math.max(1, H - from[1])) ** 0.7));
    /* no two puddles alike: some lean left, some are narrow */
    const lean = (i) => (f) => (g) => { const x = [0.72, -0.95, 0.6, -0.78, 1, -0.62, 0.88][i % 7]; g.save(); g.translate(MID, 0); g.scale(x, 1); f(g); g.restore(); };
    function stream(g, t, a, b, y, z) {
      const L = [], y0 = Math.max(a, from[1]), y1 = Math.min(b, y), step = 13 / z, w = (v) => Math.max(half(v), 1.7 / z), thick = Math.max(2.6, 1.5 / z);
      if (z > 0.2) for (let i = 1; i < n; i++) { const Y = top(i); if (Y > b || Y + F < a) continue; const late = (v) => clamp((y - v) / 520);
        if (y > Y + 44) L.push(...hang(0, Y + 44, outCubic(late(Y + 44))).map(lean(i))); if (y > Y + 414) L.push(blotch(MID, Y + 415, 17 + 13 * outCubic(late(Y + 414)), 77 + i, 0.42, 7)); }
      if (from[1] > a - 60 && z > 0.2) L.push(blotch(from[0], from[1], 20 + 26 * outCubic(clamp(t / 0.12)), 61, 0.9));
      if (y1 > y0) L.push((g) => { for (let v = y0; v < y1; v += step) g.lineTo(bend(v) - w(v), v); g.lineTo(bend(y1) - w(y1), y1); g.lineTo(bend(y1) + w(y1), y1); for (let v = y1; v > y0; v -= step) g.lineTo(bend(v) + w(v), v); g.lineTo(bend(y0) + w(y0), y0); g.closePath(); });
      if (t < T && y < b + 40) L.push(bead(bend(y), y, Math.max(19, 4 / z), Math.PI / 2)); wet(g, L, thick);
      if (z > 0.6) for (let v = Math.floor(y0 / 115) * 115; v < y1 - 90; v += 115) if (v > y0) line(g, [[bend(v) - 4, v, 0.6], [bend(v + 24) - 5, v + 24, 2.6], [bend(v + 58) - 4, v + 58, 0.6]], BONE);
    }
    const put = (g, i) => { const p = pics[i]; if (p) g.drawImage(p.c, 0, top(i), W, F); };
    /* what lies between a and b, in the dark, and the ink on top. z: how small it all is */
    function column(g, t, c, a, b, y, z) {
      if (a < H) g.drawImage(page, 0, 0, W, H); if (b > H) {
        const y0 = Math.max(a, H); for (let i = 1; i <= n - (far ? 1 : 0); i++) if (top(i) < b && top(i) + F > a) put(g, i);
        for (const [how, col] of [['multiply', SHADE], ['lighten', NIGHT]]) { g.globalCompositeOperation = how; g.fillStyle = col; g.fillRect(-1, y0, W + 2, b - y0); } g.globalCompositeOperation = 'source-over';      // night falls, and black stays our black: no seam where the light begins
      }
      stream(g, t, a, b, y, z);
    }

    function draw(g, dt) {
      if (over) return false; const now = S.view; if (now.W !== V.W || now.H !== V.H) { skip(); return false; }      // somebody turned the phone
      if (!page) { page = canvas(V.W, V.H); page.getContext('2d').drawImage(g.canvas, 0, 0, V.W, V.H); if (!has(n, true)) alone(() => paint(n, true)); }
      t += clamp(dt, 0, 0.05); if (t >= T + hold) { skip(); return false; }
      const d = V.dpr, m = d * k, c = camera(t), q = t - T; g.save(); S.screen(g); g.fillStyle = NIGHT; g.fillRect(0, 0, V.W, V.H);
      const see = (z, x, y) => g.setTransform(m * z, 0, 0, m * z, Math.round(x * m), Math.round(y * m));
      if (far && !calm && t > T - FAR && q < 0) {
        /* TOO FAR. We stay where we are, and the whole way we have come gets smaller and smaller until it is a line, and the line goes through a planet */
        const L = top(n), z1 = 80 / L, y1 = top(n) + 163 - end, u = clamp((t - T + FAR) / FAR), z = Math.exp(Math.log(z1) * (1 - (1 - u) ** 1.4)), fix = (y1 + c) / (1 - z1), s = fix - fix * z - c, zoom = z / z1;
        if (zoom > 5) { see(1, 0, 0); g.fillStyle = TEAL; g.beginPath(); g.ellipse(MID, s + L * z / 2, 44 * zoom, 40 * zoom, 0, 0, 7); g.fill(); }
        else { see(zoom, MID * (1 - zoom), s + L * z / 2 - 203 * zoom); floor.paint(g); }
        see(z, MID * (1 - z), s); column(g, t, c, Math.max(0, -s / z), Math.min(L, (H - s) / z), tip(t, c), z);
      } else {
        const x = q > 0 && q < 0.2 && !calm ? 5 * Math.sin(q * 90) * (1 - q / 0.2) : 0; see(1, x, -c);
        if (q < 0) { column(g, t, c, c, c + H, tip(t, c), 1); if (t > TUG) { see(1, 0, 0); wet(g, drops.map(([dx, p, v, r]) => bead(MID + dx, H + 60 - ((p * (H + 120) + (t - TUG) * v) % (H + 120)), r, Math.PI / 2)), 2); } }
        else {
          if (!far) column(g, t, c, c, top(n), top(n), 1); put(g, n); g.save(); g.beginPath(); g.rect(-20, top(n), W + 40, F + 200); g.clip(); g.translate(0, top(n)); floor.hit(g, calm ? 1 : Math.min(1, q * 1.2)); g.restore();      // a little faster than life, so that it is over before we are gone
          S.screen(g); name(g, q, (top(n) + F - end) * k);
        }
      }
      g.restore(); return true;
    }
    const N = sign(n, V, o.record);
    function name(g, q, y) {
      const bottom = V.H - ((V.safe && V.safe.bottom) || 0), h = N.size * 0.98, all = N.L.length * h + (o.record ? 24 : 0), y0 = (y - 22 * k + bottom) / 2 - all / 2 + 2; let i = 0;
      N.L.forEach((l, j) => { const a = i; i += l.length; BT.Type.text(g, l, V.cx, y0 + h * (j + 0.5), N.size, BONE, { align: 'center', pop: calm ? null : (e) => { const u = (q - 0.01 - (a + e) * 0.0045) / 0.07; return u < 0 ? 0.01 : lerp(1.7, 1, outCubic(clamp(u))); } }); });
      if (o.record && (calm || q > 0.16)) { g.save(); g.translate(V.cx, y0 + N.L.length * h + 12); g.rotate(-0.03); BT.Type.small(g, 'deeper than ever', 0, 0, 22, SUN, 'center', 'Hand'); g.restore(); }
    }
    function skip() { if (over) return; over = true; if (page) page.width = 0; page = null; if (live === f) live = null; free(); tell(); }
    const f = { draw, skip, done, lands: T, length: T + hold, to: n, get over() { return over; } }; live = f; return f;
  }

  Object.assign(D, { warm, work, free, fall });
})(window.BT = window.BT || {});

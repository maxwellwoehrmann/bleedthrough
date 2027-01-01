/* TIC TAC GO — BT.Epic: what a blow does to the whole glass. Ink on paper first, and then one more flat colour over everything for every blow that follows, the one who is hit included.

   It knows nothing about the fight. src/gfx/go.js says when, and hands over what it wants to see: everything here is a picture that is held, or a function of how far something has come.

   THE PICTURES. A living picture (the room, them, the page, the bar with their name) is painted once per blow, on a sheet. Three fills take its colour out and pull what is left apart into black and white: that is the
   `tone`. Out of it comes what is hung up: bone and ink, the same with the page turned over, or one flat dye with its black left black. A held picture is one drawImage
     Epic.take()               -> g, as large as the glass, black: paint the living picture on it, in as many frames as you like
     Epic.drain({ pal, boss }) and now it is black and white. pal: the palette of whoever sits there (their skin is always paper, whatever colour it is)        boss: their id, if it is the grown-up        close: there is no page in it        head: false, there is no bar with their name either        turned: a place on that bar that is to be the other way round
     Epic.hang(id, tint, hand) makes the sheet 'a' or 'b' out of it. tint: 'bone', 'neg' (the page is black and its lines are bone; they are left alone: nobody gets a face turned inside out), or a colour.   hand(g): their hand, which lies on the page and does not belong to it
     Epic.show(g, id, hit)     hit 1..0: how hard it has just been struck        Epic.sway(hit)  the same push, for what lies on it
   HOW ONE BECOMES THE NEXT. Both eat a hole into the sheet on top, with a wet blue edge that runs ahead of it, and what is under it shows
     Epic.flood(id, x, y, u, seed)    it comes out of the place that was hit, as a puddle with long tongues           Epic.burst(id, cuts, u)   a stroke opens along its whole length
   THE INK. Your blue, with a rim of bare paper, so that it stands on every one of those colours
     Epic.brush(g, c, o)  Epic.splat(g, x, y, r, seed, o)  Epic.drops(g, ..)  Epic.number(g, str, x, y, size, o)  Epic.wide(str, size)  Epic.slip(g, str, x, y, size, seed, u): a number that has been struck out
     Epic.dyes(palette) -> three colours, dark, hot, bright: never one your ink would drown in

   There are three sheets as large as the glass. They are made before anybody needs them (ahead) and stay as long as the page is in sight (free). No canvas filter: Safari has none. Nothing on the glass itself is ever rubbed out, only on sheets.
   Flashing (src/gfx/go.js sees to it): a new colour at most four times a second, and light and dark change places at most once */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, Stage = BT.Stage, { TAU, clamp, lerp, outCubic, rnd, noise1, canvas } = Ink, PI = Math.PI, V = () => Stage.view;
  const INK = '#14100f', BONE = '#f3ecdc', BLUE = '#1729b4', DEEP = '#0b1470', GLEAM = '#4058ea', RIM = '#fffaf0', RED = '#d3231b', BLOOD = '#8d0f10', C = { red: RED, blood: BLOOD, ink: INK, bone: BONE, blue: BLUE, deep: DEEP, gleam: GLEAM, rim: RIM };
  const soft = (f, ...a) => { try { return f && f(...a); } catch (e) { console.error('BT.Epic', e); return undefined; } };

  // ================================================================ three sheets
  const bank = {}; let hand0 = null;
  function sheet(id) { const v = V(), W = Math.ceil(v.W * v.dpr), H = Math.ceil(v.H * v.dpr); let c = bank[id]; if (!c || c.width !== W || c.height !== H) { Ink.drop(c); c = bank[id] = canvas(W, H); } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; return g; }
  const css = (g) => { const d = V().dpr; g.setTransform(d, 0, 0, d, 0, 0); return g; };
  function wash(g, op, col) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }

  // ---------------------------------------------------------------- sums with colours
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const lum = (h) => { const [r, g, b] = rgb(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; }, grey = (v) => hex([v * 255, v * 255, v * 255]);
  const hue = (h) => { const [r, g, b] = rgb(h), m = Math.max(r, g, b), n = Math.min(r, g, b), d = m - n || 1; return (m === r ? ((g - b) / d + 6) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }, chroma = (h) => { const c = rgb(h), m = Math.max(...c); return m ? 1 - Math.min(...c) / m : 0; };
  /* the same colour, as bright as that and so much stronger */
  function mix(h, to, strong = 1, turn = hue(h)) { const a = turn / 60, at = (s) => [5, 3, 1].map((n) => { const k = (n + a) % 6; return 255 * (1 - s * clamp(Math.min(k, 4 - k))); }); let s = clamp(chroma(h) * strong), c = at(s); while (lum(hex(c)) < to && s > 0.02) c = at((s -= 0.03)); const k = Math.min(1, to / lum(hex(c))); return hex(c.map((v) => v * k)); }
  const swallows = (h) => { const a = hue(h); return a > 204 && a < 251 && chroma(h) > 0.4 && lum(h) < 0.6; };
  /* The three flat colours of a person: dark, then hot, then bright. A world as blue as your ink goes a step to the green, or to the violet */
  function dyes(p) {
    if (!p || !p.deep || !p.hot || !p.accent) return ['#0f8790', '#df3d1c', '#ffc914']; const hot = swallows(p.hot) ? p.accent : p.hot, l = lum(hot), bright = lum(p.accent) > 0.6 ? p.accent : mix(p.accent, 0.66);
    return [swallows(p.deep) ? mix(p.deep, 0.34, 1, hue(p.deep) < 232 ? 190 : 278) : lum(p.deep) < 0.34 ? mix(p.deep, 0.34, 0.92) : p.deep, l < 0.34 ? mix(hot, 0.36) : l > 0.6 ? mix(hot, 0.57, 1.5) : hot, bright];
  }
  /* Where black ends and paper begins: near the middle, and as far as possible from every colour that person has. But skin is always paper: those whose skin is dark (a red one, a blue screen) have a border of their own below it */
  const OWN = { myth: [0.335, 0.385], history: [0.12, 0.2], computers: [0.12, 0.2], lunch: [0.22, 0.32], drama: [0.1, 0.18], gym: [0.2, 0.3], music: [0.26, 0.36] };
  function border(p, boss) {
    if (boss && OWN[boss]) return OWN[boss]; if (!boss || !p) return [0.42, 0.56]; const l = [p.ink, p.deep, p.hot, p.accent, p.pale].filter(Boolean).map(lum); let best = 0.45, top = -1;
    for (let t = 0.26; t < 0.57; t += 0.01) { let d = 0.1; for (const v of l) d = Math.min(d, Math.abs(v - t)); const s = d - 0.15 * Math.abs(t - 0.45); if (s > top) { top = s; best = t; } } return [best - 0.06, best + 0.06];
  }

  // ---------------------------------------------------------------- the picture
  /* The page has few colours: paper, pale washes, red and ink. So it has a border of its own, right above the red, and so have the bar with their name and the panel. Its edge, a hair wider than it is: turned over that hair is the one line that still says where the page ends */
  const PAGE = [0.37, 0.45], ROOM = 26, leaf = (more = 0) => { const S = BT.Board && BT.Board.state, v = V(); return S && S.right > S.left ? [S.left - more, S.top - more, S.right - S.left + more * 2, (v.side ? Math.min(S.bottom + ROOM, v.H) : v.stripY - 3) - S.top + more * 2] : null; };      // (the paper goes on under the panel: ROOM, as in board.js)
  function take() { const g = sheet('tone'); wash(g, 'source-over', INK); return css(g); }
  function drain(o = {}) {
    const g = css(sheet('tone')), B = border(o.pal, o.boss), v = V(), L = [o.close ? null : leaf(), o.head === false ? null : v.short ? [v.hero[0], 0, v.hero[2] - 4, v.top - 3] : [0, 0, v.W + 1, v.top - 3], o.close || v.side ? null : [0, v.stripY, v.W + 1, v.H - v.stripY + 1]].filter(Boolean), lift = ([a, b]) => grey(1 - (b - a) / (1 - a)), both = (op, all, on) => { g.globalCompositeOperation = op; g.fillStyle = all; g.beginPath(); g.rect(0, 0, v.W + 1, v.H + 1); L.forEach((q) => g.rect(...q)); g.fill('evenodd'); g.fillStyle = on; L.forEach((q) => g.fillRect(...q)); };
    both('saturation', '#808080', '#808080'); both('color-burn', grey(1 - B[0]), grey(1 - PAGE[0])); both('color-dodge', lift(B), lift(PAGE)); if (o.turned && o.head !== false) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.beginPath(); o.turned.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); } g.globalCompositeOperation = 'source-over';
  }
  function hang(id, tint, hand) {
    const g = sheet(id), c = bank.tone; if (!c) return; g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; const L = tint === 'neg' && leaf(1.6);
    if (L) { css(g); g.globalCompositeOperation = 'difference'; g.fillStyle = '#ffffff'; g.fillRect(...L); g.globalCompositeOperation = 'source-over'; if (hand) onTop(g, hand); }
    wash(g, 'multiply', tint === 'neg' || tint === 'bone' ? BONE : tint); wash(g, 'lighten', INK); css(g);
  }
  /* their hand lies on the page: it is cut out of the black and white picture along its own outline, and laid on the page that has been turned over, with a hair of bone round it, or dark nails would be gone on dark paper */
  function onTop(g, hand) {
    const v = V(), d = v.dpr, y = Math.floor((v.desk - 20) * d), W = bank.tone.width, H = Math.ceil(150 * (v.z || 1) * d); if (!hand0 || hand0.width !== W || hand0.height !== H) { Ink.drop(hand0); hand0 = canvas(W, H); }
    const q = hand0.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.save(); q.setTransform(d, 0, 0, d, 0, -y); soft(hand, q); for (let i = 0; i < 6; i++) q.restore(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ffffff'; q.fillRect(0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0); const e = Math.round(1.4 * d); for (const [i, j] of [[-e, 0], [e, 0], [0, e], [-e, e], [e, e]]) g.drawImage(hand0, i, y + j); q.drawImage(bank.tone, 0, -y); g.drawImage(hand0, 0, y); css(g);
  }
  const sway = (e, n = 0) => { const v = V(), z = 1 + 0.085 * e, t = e * 9 + n; return { z, x: v.W / 2 * (1 - z) + noise1(t, 3) * e * 11, y: v.H / 2 * (1 - z) + noise1(t, 8) * e * 13 }; };
  function show(g, id, e = 0, n = 0) { const c = bank[id]; if (!c || !c.width) return; const d = V().dpr, W = c.width / d, H = c.height / d; if (e < 0.004) { g.drawImage(c, 0, 0, W, H); return; } const s = sway(e, n); g.drawImage(c, s.x, s.y, W * s.z, H * s.z); }

  // ================================================================ shapes
  /* a drop that has burst on a table: long fingers and short ones, all of them round */
  const CROWNS = [0, 1, 2, 3].map((id) => { const R = rnd(901 + id * 17), n = [19, 23, 17, 27][id], out = []; for (let i = 0; i < n * 2; i++) { const a = (i + R.range(-0.2, 0.2)) / n / 2 * TAU, r = i % 2 ? R.range(0.6, 0.72) : R() < 0.4 ? R.range(1, 1.3) : R.range(0.76, 0.95); out.push(Math.cos(a) * r, Math.sin(a) * r); } return out; });
  function crown(g, x, y, r, seed = 0, turn = 0) {
    const q = CROWNS[((seed % 4) + 4) % 4], n = q.length, c = Math.cos(turn) * r, s = Math.sin(turn) * r, X = (i) => x + q[i % n] * c - q[(i + 1) % n] * s, Y = (i) => y + q[i % n] * s + q[(i + 1) % n] * c;
    g.moveTo((X(0) + X(2)) / 2, (Y(0) + Y(2)) / 2); for (let i = 2; i <= n; i += 2) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 2)) / 2, (Y(i) + Y(i + 2)) / 2); g.closePath();
  }
  /* o.run 0..1: how far it has already run down */
  function splat(g, x, y, r, seed, o = {}) {
    if (r < 1) return; const R = rnd(seed * 7 + 3), dots = [], runs = []; if (o.run > 0) { const first = Math.floor(R() * 3); [-0.56, -0.02, 0.5].forEach((at, i) => { const long = [1.7, 0.5, 0.95][(i + first) % 3]; runs.push([x + r * (at + R.range(-0.12, 0.12)), r * long * R.range(0.85, 1.25) * o.run, r * (0.05 + 0.04 * long)]); }); } for (let i = 0; i < 7; i++) { const a = R() * TAU, d = r * R.range(1.2, 1.8); dots.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * R.range(0.04, 0.13)]); }
    for (const [c, z] of [[o.rim || RIM, Math.max(2, r * 0.085)], [o.deep || DEEP, 0], [o.col || BLUE, -r * 0.05]]) { g.fillStyle = c; g.beginPath(); crown(g, x - (z < 0 ? r * 0.03 : 0), y - (z < 0 ? r * 0.05 : 0), r + z, seed, seed); for (const [X, Y, q] of dots) { const k = Math.max(0.3, q + z * 0.7); g.moveTo(X + k, Y); g.arc(X, Y, k, 0, TAU); } for (const [X, l, w] of runs) { const k = Math.max(0.4, w + z * 0.7), e = y + r * 0.5 + l, b = k * 1.45; g.moveTo(X - k, y + r * 0.3); g.lineTo(X - k * 0.7, e - b); g.arc(X, e, b, PI + 0.5, -0.5, true); g.lineTo(X + k * 0.7, e - b); g.lineTo(X + k, y + r * 0.3); g.closePath(); } g.fill(); }
    g.fillStyle = o.gleam || GLEAM; g.beginPath(); g.ellipse(x - r * 0.24, y - r * 0.3, r * 0.2, r * 0.075, -0.6, 0, TAU); g.fill();
  }
  /* the front of a wave: a puddle that runs, with a few long tongues in it, and drops that were too fast for it */
  const FRONTS = [0, 1, 2].map((id) => {
    const R = rnd(977 + id * 13), n = 216, out = new Float32Array(n * 2), dots = [], T = Array.from({ length: 9 }, (_, i) => [(i + R.range(-0.3, 0.3)) / 9 * TAU, R.range(0.1, 0.27), R.range(0.035, 0.075)]), f = [R() * 6, R() * 6, R() * 6];
    for (let i = 0; i < n; i++) { const a = i / n * TAU; let r = 0.87 + 0.055 * Math.sin(3 * a + f[0]) + 0.04 * Math.sin(7 * a + f[1]) + 0.018 * Math.sin(17 * a + f[2]); for (const [b, l, w] of T) { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / w; r += l * Math.exp(-d * d) - l * 0.22 * Math.exp(-(Math.abs(d) - 2.2) * (Math.abs(d) - 2.2) * 1.6); } out[i * 2] = Math.cos(a) * r; out[i * 2 + 1] = Math.sin(a) * r; }
    for (const [b, l] of T) for (let k = 0; k < 2; k++) { const a = b + R.range(-0.09, 0.09), d = 0.98 + l + R.range(0.05, 0.3) * (k + 0.6); dots.push(Math.cos(a) * d, Math.sin(a) * d, R.range(0.007, 0.024) / (k + 1)); } return { out, dots };
  });
  function front(g, x, y, r, seed, more = 0) {
    const { out: q, dots } = FRONTS[((seed % 3) + 3) % 3], k = r + more; if (k <= 0) return; g.moveTo(x + q[0] * k, y + q[1] * k); for (let i = 2; i < q.length; i += 2) g.lineTo(x + q[i] * k, y + q[i + 1] * k); g.closePath();
    for (let i = 0; i < dots.length; i += 3) { const u = x + dots[i] * r, v = y + dots[i + 1] * r, z = dots[i + 2] * r + more * 0.4; if (z <= 0) continue; g.moveTo(u + z, v); g.arc(u, v, z, 0, TAU); }
  }
  /* a stroke that is opening: its two edges are torn, and not in the same way */
  function band(g, a, b, h, seed) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, m = clamp(Math.ceil((d + h) / 13), 3, 64), x0 = a[0] - ux * h * 0.5, y0 = a[1] - uy * h * 0.5, l = d + h, j = Math.min(26, h * 0.34), e = (k, s) => h * (0.62 + 0.38 * Math.sin(clamp(k / m * 1.1 - 0.05) * PI)) + (noise1(k * 0.37, seed + s) * 0.75 + noise1(k * 1.7, seed + s + 9) * 0.4) * j;
    for (let k = 0; k <= m; k++) { const w = e(k, 0); g[k ? 'lineTo' : 'moveTo'](x0 + ux * l * k / m + uy * w, y0 + uy * l * k / m - ux * w); } for (let k = m; k >= 0; k--) { const w = e(k, 40); g.lineTo(x0 + ux * l * k / m - uy * w, y0 + uy * l * k / m + ux * w); } g.closePath();
  }
  /* Whatever is drawn here falls out of a sheet. rims: [[how far ahead, colour]..], the widest first */
  function eat(id, rims, path) {
    const c = bank[id]; if (!c || !c.width) return; const q = css(c.getContext('2d')); q.globalCompositeOperation = 'source-atop'; for (const [w, col] of rims) { q.fillStyle = col; q.beginPath(); path(q, w); q.fill(); }
    q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; q.beginPath(); path(q, 0); q.fill(); q.globalCompositeOperation = 'source-over';
  }
  /* how wide the wet edge is, and what it is made of, from the outside to the inside */
  const edges = (...cols) => { const k = clamp(Math.min(V().W, V().H) / 390, 1, 1.9); return cols.map((c, i) => [[25, 22, 18][i] * k, c]); }, wet = () => edges(RIM, DEEP, BLUE);
  function flood(id, x, y, u, seed = 0, rims = wet()) { const v = V(), far = Math.hypot(Math.max(x, v.W - x), Math.max(y, v.H - y)) / 0.76, r = far * (0.05 + 0.95 * (1 - Math.pow(1 - clamp(u), 1.7))); eat(id, rims, (q, k) => front(q, x, y, r, seed, k)); }
  function burst(id, cuts, u, rims = wet()) { const v = V(), far = Math.hypot(v.W, v.H), h = lerp(20, far * 0.62, Math.pow(clamp(u), 2.1)); eat(id, rims, (q, k) => cuts.forEach((c, i) => band(q, [c.cx - c.x * c.back, c.cy - c.y * c.back], [c.cx + c.x * c.ahead, c.cy + c.y * c.ahead], h + k, 7 + i))); }

  // ================================================================ the brush
  /* One pull of a full brush along x, from 0 to L: it comes down fat and wet, and gets faster, and where it is fast it runs dry into its hairs. Worked out in points, and written down as the few shapes it is made of */
  const ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, HAIRS = 15;
  function points(L, W, seed, o) {
    const n = Math.max(6, Math.round(L / Math.max(5, W * 0.13))), q = [], bow = (seed % 2 ? 1 : -1) * Math.min(W * 0.22, L * 0.03), dry = o.dry === undefined ? 1 : o.dry; for (let i = 0; i <= n; i++) { const u = i / n; q.push({ x: u * L, y: Math.sin(u * PI) * bow + noise1(u * 3, seed) * W * 0.05, s: u * L, v: 0.5 + 2.7 * dry * Math.pow(u, 1.5) }); }
    let load = 1; const end = L, tail = W * 1.1, tip = W * (o.blunt ? 0.8 : 1.7); q.forEach((p, i) => {
      if (i) load = Math.max(0, load - (p.s - q[i - 1].s) / (L * 2.4)); const fast = ease(0.3, 3.6, p.v), a = clamp(p.s / tail), b = clamp((end - p.s) / tip);
      p.w = W * lerp(1.16, 0.8, fast) * (1 + 0.13 * noise1(p.s * 0.37 / W, seed * 5)) * (0.5 + 0.5 * Math.sqrt(1 - (1 - a) * (1 - a))) * (0.3 + 0.7 * Math.sqrt(1 - (1 - b) * (1 - b))); p.dry = clamp(fast * 0.95 + (1 - load) * 0.9 - 0.22); const l = q[Math.max(0, i - 1)], r = q[Math.min(n, i + 1)], d = Math.hypot(r.x - l.x, r.y - l.y) || 1; p.nx = (r.y - l.y) / d; p.ny = -(r.x - l.x) / d;
    }); return q;
  }
  const A = [], Z = [];
  function ribbon(g, q, a, b, half, off, blunt, lean, hop = 1) {
    if (b - a < 1) return; A.length = Z.length = 0;
    for (let i = a; ; i += hop) { if (i > b) { if (i - hop === b) break; i = b; } const p = q[i], h = half(p), o = off ? off(p) : 0, k = lean ? lean(p) : 0; A.push(p.x + p.nx * (o + h) - p.ny * k, p.y + p.ny * (o + h) + p.nx * k); Z.push(p.x + p.nx * (o - h) + p.ny * k, p.y + p.ny * (o - h) - p.nx * k); if (i === b) break; }
    const n = A.length; g.moveTo(A[0], A[1]); for (let i = 2; i < n; i += 2) g.lineTo(A[i], A[i + 1]);
    if (blunt) { const p = q[b], h = half(p) * 1.15, x = (A[n - 2] + Z[n - 2]) / 2 - p.ny * h, y = (A[n - 1] + Z[n - 1]) / 2 + p.nx * h; g.quadraticCurveTo(A[n - 2] - p.ny * h * 0.9, A[n - 1] + p.nx * h * 0.9, x, y); g.quadraticCurveTo(Z[n - 2] - p.ny * h * 0.9, Z[n - 1] + p.nx * h * 0.9, Z[n - 2], Z[n - 1]); }
    for (let i = n - 2; i >= 0; i -= 2) g.lineTo(Z[i], Z[i + 1]); g.closePath();
  }
  function pull(L, W, seed, from, to, o) {
    const q = points(L, W, seed, o), n = q.length, lo = from * L, hi = to * L; let a = 0, b = n - 1; while (a < n - 2 && q[a + 1].s <= lo) a++; while (b > a + 1 && q[b - 1].s >= hi) b--; if (b - a < 2) return null;
    const k = W / 34, seed2 = seed * 13, short = hi - lo, cutA = lo > 0.1, cutB = hi < L - 0.1, edge = clamp(3.4 * k, 2.4, 8), hop = 1, R = rnd(seed2 + 2), P = () => new Path2D();
    const rough = (p, side) => (noise1(p.s * 0.055 / k, seed2 + side) * 2.1 + noise1(p.s * 0.26 / k, seed2 + side + 5) * 0.9) * k, near = (p) => { if (!cutA && !cutB) return 1; const u = Math.min(cutA ? clamp((p.s - lo) / Math.min(26 * k, short / 3)) : 1, cutB ? clamp((hi - p.s) / Math.min(20 * k, short / 3)) : 1); return 0.3 + 0.7 * Math.sqrt(1 - (1 - u) * (1 - u)); };
    const damp = (p) => clamp(1.12 - 1.35 * p.dry), lean = (p) => W * 0.42 * (1 - ease(0, W * 1.3, p.s - lo)), hairs = [];
    for (let h = 0; h < HAIRS; h++) {
      const u = (h + 0.5) / HAIRS * 2 - 1, r1 = Math.abs(noise1(h * 3.1, seed2)), r2 = Math.abs(noise1(h * 2.3, seed2 + 3)), s0 = lo + (0.2 + r1) * 0.55 * W, s1 = hi - r2 * r2 * W * (cutB ? 0.5 : 0.35 + 3.4 * q[b].dry) * (0.5 + 0.5 * Math.abs(u)); let i0 = -1;
      for (let i = a; i <= b + 1; i++) { const p = i <= b ? q[i] : null, on = p && p.s >= s0 && p.s <= s1 && noise1(p.s * 0.0105 / k + h * 5.3, seed2 + 9) * 0.55 + 0.78 > p.dry * (0.82 + 0.3 * Math.abs(u)); if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { if (i - 1 - i0 > 1) hairs.push([u, h, i0, i - 1]); i0 = -1; } }
    }
    const trace = (x) => {
      const g = P(); let i0 = -1; for (let i = a; i <= b + 1; i++) { const on = i <= b && damp(q[i]) > 0.12; if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { const s = i0, e = i - 1; if (e - s > 1) { const sa = q[s].s, sb = q[e].s, open = s > a, shut = e < b; ribbon(g, q, s, e, (p) => { const z = Math.min(open ? clamp((p.s - sa) / (W * 1.2)) : 1, shut ? clamp((sb - p.s) / (W * 1.2)) : 1); return (p.w * 0.5 * damp(p) + rough(p, 0) * 0.5) * near(p) * z + x * (0.3 + 0.7 * z); }, null, !shut, s === a ? lean : null); } i0 = -1; } }
      for (const [u, h, s, e] of hairs) { const sa = q[s].s, sb = q[e].s, m = Math.max(1, sb - sa); ribbon(g, q, s, e, (p) => { const z = clamp(Math.min((p.s - sa) * 1.3, (sb - p.s) * 0.6) / Math.min(W, m / 2)); return p.w / HAIRS * lerp(0.95, 0.42, p.dry) * near(p) * (0.12 + 0.88 * z) * (1 + 0.45 * noise1(p.s * 0.07 / k, h + seed2)) + x * (0.2 + 0.8 * z); }, (p) => u * p.w * 0.5 * near(p), false, null, hop); } return g;
    };
    const rim = trace(edge), dark = trace(0.5 * k), body = trace(-1.5 * k), light = P(), gleam = P(), m = Math.round(short / (46 * k));
    /* paper that was never touched: long thin slivers where the hand was quick */
    for (let i = 0; i < m; i++) { const s0 = lo + R() * short, len = W * R.range(0.9, 3.4), u = R.range(-0.78, 0.78), t = R.range(0.35, 1); let s = a; while (s < b && q[s].s < s0) s++; let e = s; while (e < b && q[e].s < s0 + len) e++; if (e - s < 3 || s0 < lo + W || s0 + len > hi - W * 0.3 || q[(s + e) >> 1].dry < 0.16 * t + 0.05) continue; const sa = q[s].s, sb = q[e].s; ribbon(light, q, s, e, (p) => W * 0.045 * t * Math.sin(PI * clamp((p.s - sa) / (sb - sa))) * (0.5 + p.dry), (p) => u * p.w * 0.5 * near(p)); }
    { const len = short * 0.62, s0 = lo + W * 0.5; let s = a; while (s < b && q[s].s < s0) s++; let e = s; while (e < b && q[e].s < s0 + len) e++; if (e - s > 2) ribbon(gleam, q, s, e, (p) => p.w * 0.075 * Math.sin(PI * clamp(Math.sqrt(clamp((p.s - s0) / len)), 0.02, 0.98)), (p) => o.up * p.w * 0.24); }
    /* what flies off it: more of it the faster the hand */
    { let next = W * 0.6; for (let i = a; i <= b; i++) { const p = q[i]; if (p.s < next) continue; next = p.s + W * R.range(0.35, 1.3); const f = R(), d = R(), z = R(), z2 = R(); if (z > 0.3 + 0.5 * p.dry) continue; const side = f < 0.5 ? -1 : 1, off = p.w * 0.5 + W * (0.12 + 0.7 * d * d), r0 = k * (1.1 + 3.4 * z2 * z2 * z2) * (1 - 0.4 * d), st = 1.1 + p.dry * 1.5, X = p.x + p.nx * off * side, Y = p.y + p.ny * off * side, tx = -p.ny, ty = p.nx;
      for (const [g, r] of [[rim, r0 + edge * 0.6], [body, r0]]) { const bx = X - tx * r * st * 1.6, by = Y - ty * r * st * 1.6; g.moveTo(bx, by); g.quadraticCurveTo(X - ty * r * 0.9, Y + tx * r * 0.9, X - ty * r * 0.8 + tx * r * 0.6, Y + tx * r * 0.8 + ty * r * 0.6); g.quadraticCurveTo(X + tx * r * 1.7, Y + ty * r * 1.7, X + ty * r * 0.8 + tx * r * 0.6, Y - tx * r * 0.8 + ty * r * 0.6); g.quadraticCurveTo(X + ty * r * 0.9, Y - tx * r * 0.9, bx, by); } } }
    return { rim, dark, body, light, gleam, k, L, W };
  }
  const pulled = new Map();
  /* c: { cx, cy, a: turned, back, ahead, w, seed }. o: from, to 0..1: that much of it is there (on its way in, or already leaving), sx, sy: squeezed, dx, dy, dry: 0 a brush that never runs dry, blunt */
  function brush(g, c, o = {}) {
    const len = Math.max(8, c.back + c.ahead), sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy; if (sx <= 0.01 || sy <= 0.01) return; const q = (v, n) => Math.max(n, Math.round(v / n) * n), L = q(len, len > 260 ? 60 : 12), W = q(c.w, 4), N = 10, from = Math.round(clamp(o.from || 0) * N) / N, to = Math.round(clamp(o.to === undefined ? 1 : o.to) * N) / N; if (to - from < 0.08) return;
    const up = Math.sin(0.95 - c.a) < 0 ? -1 : 1, key = [L, W, c.seed, from, to, o.dry, o.blunt ? 1 : 0, up].join(); let b = pulled.get(key); if (!b) { if (pulled.size > 120) pulled.clear(); b = pull(L, W, c.seed || 1, from, to, { dry: o.dry, blunt: o.blunt, up: -up }); if (!b) return; pulled.set(key, b); }
    g.save(); g.translate(c.cx + (o.dx || 0), c.cy + (o.dy || 0)); g.rotate(c.a); g.scale(sx * len / L, sy * c.w / W); g.translate(-c.back * L / len, 0); g.fillStyle = o.rim || RIM; if (o.rim !== 0) g.fill(b.rim); g.fillStyle = o.deep || DEEP; g.fill(b.dark); g.fillStyle = o.col || BLUE; g.fill(b.body); g.fillStyle = o.rim || RIM; g.fill(b.light); g.fillStyle = o.gleam || GLEAM; g.fill(b.gleam); g.restore();
  }
  /* an X out of two pulls, for a square that lights up in a held picture. u: 0 nothing .. 1 both strokes are there */
  function cross(g, x, y, z, seed, u = 1) { for (const [i, a] of [[0, PI * 0.25 + 0.04], [1, PI * 0.75 - 0.05]]) { const k = clamp(u * 2 - i); if (k > 0) brush(g, { cx: x, cy: y, a, back: z * 0.52, ahead: z * 0.52, w: z * 0.21, seed: 1 + (seed + i * 2) % 5 }, { to: 0.25 + 0.75 * k, dry: 0.45, blunt: true }); } }

  /* Drops on their way, t seconds after the blow. a: the way it went (left out: to all sides) */
  function drops(g, x, y, t, n, seed, o = {}) {
    if (t < 0 || t > 0.8) return; const R = rnd(seed * 101 + 7), m = o.k || 1, list = []; for (let i = 0; i < n; i++) {
      const a = o.a === undefined ? R() * TAU : o.a + (R() - 0.5) * (o.wide || 1.2), sp = (o.v || 760) * m * (0.3 + R() * R() * 1.1), life = R.range(0.28, 0.72), e = t / life, size = (o.r || 9) * m * (0.35 + R() * R() * 1.2), d = (o.from || 26) * m; if (e >= 1) continue; const go = sp * (1 - Math.exp(-t * 3.4)) / 3.4, vx = Math.cos(a) * sp * Math.exp(-t * 3.4), vy = Math.sin(a) * sp * Math.exp(-t * 3.4) + 1500 * m * t, v = Math.hypot(vx, vy) || 1, r = size * (1 - e * e * e), l = r * (1.6 + Math.min(3, v / 260 / m));
      list.push(x + Math.cos(a) * (d + go), y + Math.sin(a) * (d + go) + 750 * m * t * t, r, l, vx / v, vy / v);
    }
    for (const [col, z] of [[RIM, 1.8 * m], [o.col || BLUE, 0]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < list.length; i += 6) { const X = list[i], Y = list[i + 1], r = list[i + 2] + z, l = list[i + 3] + z * 1.6, dx = list[i + 4], dy = list[i + 5]; g.moveTo(X - dx * l, Y - dy * l); g.quadraticCurveTo(X - dy * r * 1.3, Y + dx * r * 1.3, X + dx * r, Y + dy * r); g.quadraticCurveTo(X + dy * r * 1.3, Y - dx * r * 1.3, X - dx * l, Y - dy * l); } g.fill(); }
  }

  const HEART = 'M0 46L-18 30Q-34 18 -42 4Q-50 -14 -40 -30Q-28 -44 -14 -38Q-4 -33 0 -23Q6 -36 17 -40Q33 -42 43 -28Q51 -12 41 6Q33 18 20 29Z'; let hearts = null;
  /* a heart, as large as a figure of that size: ink, a rim of bare paper, red */
  function heart(g, x, y, size) { hearts = hearts || new Path2D(HEART); const k = size / 112; g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = 'round'; for (const [w, col] of [[34, INK], [17, RIM]]) { g.strokeStyle = col; g.lineWidth = w; g.stroke(hearts); } g.fillStyle = RED; g.fill(hearts); g.fillStyle = BLOOD; g.beginPath(); g.moveTo(-30, 18); g.quadraticCurveTo(2, 22, 40, -4); g.quadraticCurveTo(34, 18, 20, 29); g.lineTo(0, 46); g.lineTo(-18, 30); g.closePath(); g.fill(); g.fillStyle = '#ff9c8a'; g.beginPath(); g.ellipse(-24, -20, 10, 5, -0.7, 0, TAU); g.fill(); g.restore(); }

  // ================================================================ numbers in your ink
  /* A figure is two pictures: what lies under it (ink, and on that a rim of bare paper) and its face, where the brush has run dry here and there. First everything that lies under, then all the faces, so that they stand close together like letters somebody has written */
  const LET = Ink.shelf(5e6); let ruler = null; const wide = (s, size = 1) => { ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = '100px Thick'; return ruler.measureText(String(s)).width * size / 100; };
  function letter(ch, big, kind, red) {
    const z = big ? 220 : 120, k = ch + z + kind + (red && kind === 'f' ? 'red' : ''), d = Math.min(2, V().dpr) * (big ? 0.7 : 1), old = LET.get(k); if (old && old.d >= d) return old; const w = wide(ch, z), pad = z * 0.2, h = z * 1.3, c = canvas((w + pad * 2) * d, h * d), g = c.getContext('2d'), R = rnd(ch.charCodeAt(0) * 7 + 5), x = -w / 2, y = z * 0.355;
    g.scale(d, d); g.font = `${z}px Thick`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.translate(pad + w / 2, h / 2);
    if (kind === 'b') { g.strokeStyle = INK; g.lineWidth = z * 0.25; g.strokeText(ch, x, y); g.strokeText(ch, x + z * 0.025, y + z * 0.045); g.strokeStyle = g.fillStyle = RIM; g.lineWidth = z * 0.125; g.strokeText(ch, x, y); g.fillText(ch, x, y); }
    else { g.fillStyle = g.strokeStyle = red ? RED : BLUE; g.lineWidth = z * 0.016; g.strokeText(ch, x, y); g.fillText(ch, x, y); g.globalCompositeOperation = 'source-atop'; g.fillStyle = red ? BLOOD : DEEP; g.beginPath(); g.ellipse(w * 0.16, z * 0.3, w * 0.66, z * 0.17, -0.1, 0, TAU); g.fill(); g.fillStyle = red ? '#ff7a62' : GLEAM; for (let i = 0; i < 3; i++) { const X = R.range(-w * 0.4, w * 0.05), Y = R.range(-z * 0.36, -z * 0.1), l = R.range(z * 0.16, z * 0.34); g.save(); g.translate(X, Y); g.rotate(-0.5); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -z * 0.03, l, 0); g.quadraticCurveTo(l * 0.5, z * 0.012, 0, 0); g.fill(); g.restore(); } }
    return LET.put(k, { cv: c, d, w, pad, h, z });
  }
  /* x, y: its middle. o: rot, kx, ky, pop(i, n): how large that figure is just now, red: it is theirs */
  function number(g, str, x, y, size, o = {}) {
    str = String(str); if (size < 2) return; const big = size > 170, at = [], n = str.length, all = wide(str, size), kx = o.kx === undefined ? 1 : o.kx, ky = o.ky === undefined ? 1 : o.ky; if (kx <= 0.01 || ky <= 0.01) return; for (let i = 0; i < n; i++) if (str[i] !== ' ') at.push([str[i], wide(str.slice(0, i + 1), size) - wide(str[i], size) / 2 - all / 2, i]);
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (kx !== 1 || ky !== 1) g.scale(kx, ky); for (const kind of o.bare ? ['f'] : ['b', 'f']) for (const [ch, X, i] of at) { const p = o.pop ? o.pop(i, n) : 1; if (p <= 0.02) continue; const s = letter(ch, big, kind, o.red), k = size / s.z * p, hop = ((i * 37) % 5 - 2) * size * 0.008; g.drawImage(s.cv, X - (s.w / 2 + s.pad) * k, hop - s.h / 2 * k, (s.w + s.pad * 2) * k, s.h * k); } g.restore();
  }
  /* struck out: u 0..1 how far the stroke through it has come */
  function slip(g, str, x, y, size, seed, u = 1, k = 1) { const w = wide(str, size) * k; number(g, str, x, y, size * k); if (u > 0) brush(g, { cx: x, cy: y, a: -0.1 + 0.05 * (seed % 3), back: w / 2 + size * 0.24 * k, ahead: w / 2 + size * 0.3 * k, w: Math.max(4, size * 0.13 * k), seed: 1 + seed % 5 }, { to: u, dry: 0.7 }); }

  /* the figures of a number, one job for every picture that is not there yet: whoever knows what will be written has them made while there is time */
  const spell = (s, size = 100, red) => [...new Set(String(s).replace(/\s/g, ''))].flatMap((c) => ['b', 'f'].map((k) => () => { letter(c, size > 170, k, red); }));
  /* How much of their colour has come into the black and white room, when they have lost that share of their health. None, for a long time. When they are nearly finished one first colour comes in, quietly. All of it comes with the last blow, and that is not said here */
  const colour = (gone) => (gone >= 0.75 ? 0.16 : 0);      // (0.16: every one of them has one shape that turns below it, and the next one above)

  // ================================================================ before and after
  const bare = () => { for (const k in bank) { Ink.drop(bank[k]); delete bank[k]; } Ink.drop(hand0); hand0 = null; }; Ink.onWiped(() => { bare(); ruler = null; });
  BT.Epic = { C, take, drain, hang, show, sway, flood, burst, eat, front, band, crown, edges, brush, cross, splat, drops, heart, number, slip, spell, wide, dyes, colour, lum, swallows, free() { bare(); }, clear() { pulled.clear(); LET.sweep(); },
    has: (id) => !!(bank[id] && bank[id].width), sheet: (id) => css(sheet(id)),
    ahead: () => ['tone', 'a', 'b'].map((id) => () => { const g = sheet(id); g.fillStyle = INK; g.fillRect(0, 0, 1, 1); }).concat([...'0123456789,'].flatMap((c) => ['b', 'f'].map((k) => () => { letter(c, false, k); }))) };
})(window.BT = window.BT || {});

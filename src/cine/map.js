/* TIC TAC GO: the map of a period. A floor plan of the school in brush and ballpoint, on a note that has been folded too often,
   by somebody who has been caught there before. It reads from the bottom to the top. Whoever waits at the top looks over the wall.

     Cine.map({run, open}) -> Promise(nodeId)
        Tap a room to read it, tap it again (or the slip at the bottom) to walk there. Every room can be read, however far ahead: slide a thumb
        over the paper. open('case' | 'menu' | 'who', what) -> Promise opens a sheet and says when it is closed again: your bag, with the thing that was touched on top, or the card of whoever waits in a room.
        The scene has .eye, the id of the room somebody is reading (null: none), for whoever paints the room behind it.
     Cine.map({run, open, look: true}) -> Promise(null)       only looking, in the middle of a fight or of whatever happens in a hallway: every room can be read, nobody walks anywhere, and the
        strip at the bottom is the way back. open('who', room) is all it asks for
     Cine.map.ahead(run)      a list of small jobs. Run them while something else is on the screen and the map is there at once. Forgetting them does no harm
     Cine.map.forget()        throws away what was prepared
     Cine.map.scribbles(run, view)      what somebody has scribbled on this map, and what of it a glass of this size (Stage.layout) has room for (see jotted): {corner, notes: [{r, i, s, art, ..}]}. For tests
     Cine.pageWipe(palette)   the light turns out to be paper: a page whips away

   HOW IT IS MADE. plan() says where everything is. The print is the whole sheet with every dark room on it, painted once, in helpings. Live are only the
   things that want something from you: the rooms you can go to, whoever waits at the top, your line, you.
   Live does not mean painted anew: walls, doors, stairs, scraps, the pen and the rooms behind you are pictures that are stamped (see Shelf), many strokes of one color are one fill, and he at the top is a cutout that breathes (see Him).
   Faces are cut out of the real drawings (BT.Scenes[id].student), so they are always right. A scene may be somebody else's at the same moment: see borrow().
   In the last hallway the sheet is his suit and the way up is his tie. Only his head is borrowed there (see bust), and it lies on top of the sheet (see front).
   What one can read on it belongs to the map and not to the glass: turned, closed and opened again, or loaded tomorrow, it is the same school with the same jokes in it (see jotted, and for the note about whoever sits there: quip).
   Nobody in the dark is dimmed. Orange, red or pink under a teal lamp is brown, and a brown angry face is a picture nobody wants to see: see inks().

   What it needs from the rules: run.map, run.at, run.trail, R.pageSpec(run, node), R.spots(run). It survives when they are missing.
   Units: the sheet is 390 wide on every phone. */
(function (BT) {
  'use strict';
  const I = BT.Ink, Stage = BT.Stage, Cine = BT.Cine, K = Cine.kit, R = (BT.Rules = BT.Rules || {});
  const { TAU, clamp, lerp, smooth, outBack, outCubic, inCubic, rnd, noise1, form, blot, brush, feather, hatch, merge, sample, normals, canvas, drop } = I;
  const { NIGHT, TEAL, HOT, SUN, BONE, BLUE, BLUED, RED, dline, quad, oval, tube, wrap } = K;
  const W = 390, M = 13;
  /* how many pixels of the glass one unit of the sheet is */
  const unit = (v = Stage.view) => (v.side ? v.z : v.W / W);
  /* the same school with the light off: what is bone by day is DUSK, a room nobody will see is DEAD */
  const DUSK = '#79b3a5', DEAD = '#0a3a40', SHADE = '#f0ddb6', CELL = '#86180f', QUIET = '#c9bb9d';
  const NIGHTS = { ink: NIGHT, deep: '#0a4a50', hot: '#2f8a80', accent: '#a9cdb6', pale: DUSK }, DAYS = { ink: NIGHT, deep: TEAL, hot: HOT, accent: SUN, pale: BONE };
  /* whoever waits at the top, as long as his light is off: the moon on one side of him. What he wears, and the wall, times the light: TEAL on that side, nearly night on the other */
  const MOON = '#a9cdb6', GLOOM = '#1484a0';

  const words = () => R.WORDS || {}, icons = (id) => !!(BT.Icons && BT.Icons.has && BT.Icons.has(id));
  const info = (id) => (R.SUBJECTS && R.SUBJECTS[id]) || {}, people = (id) => (words().people || {})[id] || {};
  const lum = (c) => { const n = parseInt(c.slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; }, bright = (P) => (lum(P.accent) > 120 ? P.accent : P.pale);
  const fix = (n) => Math.round(n * 10) / 10, str = (q) => q.map((p) => p.map(fix).join(',')).join(' ');
  /* the first sound of these that exists. New ones are on their way, the old ones will do until then */
  const known = () => { try { return new Set(BT.Audio.sfxList()); } catch (e) { return null; } }; let ears = null;
  function say(ids, o) { if (!BT.Audio || !BT.Audio.sfx) return; ears = ears || known(); const id = ids.find((q) => !ears || ears.has(q)); if (id) BT.Audio.sfx(id, o); }

  // ============================================================ where everything is
  function plan(run, v = Stage.view) {
    if (v.side) return across(run, v); const U = v.W / W, h = v.H / U, st = v.safe.top / U, sb = v.safe.bottom / U, rows = run.map.rows, n = rows.length - 1, tall = clamp((h - 664) / 180);
    const L = { U, W, h, st, sb, n, tall, rows, seed: (BT.util.hash(String(run.seed)) + run.period * 7919) >>> 0, byId: {}, period: run.period, him: run.map.boss, sort: BT.UI && BT.UI.kindOf ? BT.UI.kindOf(run) : run.daily ? 'Homework' : '' };
    L.z = Math.max(17, 16.1 / U); L.strip = lerp(56, 64, tall) + sb; L.slip = lerp(118, 138, tall); L.foot = h - L.strip - L.slip + lerp(5, 0, tall); L.yard = lerp(26, 38, tall); L.base = L.foot - L.yard;
    L.wall = st + lerp(114, 162, tall); L.pitch = (L.base - 9 - L.wall) / n; if (L.pitch > 100) { L.wall += (L.pitch - 100) * n; L.pitch = 100; } L.rh = L.pitch * 0.63;
    const Q = rnd(L.seed), lanes = L.lanes = Math.max(3, ...rows.flat().map((q) => q.lane + 1)), lw = L.lw = (W - 2 * M) / lanes;
    rows.forEach((row, r) => row.forEach((q) => {
      const boss = q.kind === 'boss', w = boss ? 200 : lw - Q.range(17, 27), hh = boss ? 34 : L.rh + Q.range(-2, 2), x = boss ? W / 2 : M + lw * (q.lane + 0.5) + Q.range(-3, 3), y1 = boss ? L.wall + 22 : L.base - 9 - r * L.pitch + Q.range(-1, 1);
      L.byId[q.id] = { q, r, x, y: y1 - hh / 2, w, h: hh, top: y1 - hh, bottom: y1, boss, in: [], out: [], k: Q() };
    }));
    const all = L.all = Object.values(L.byId); L.boss = all.find((a) => a.boss) || all[all.length - 1];
    /* The last stretch has no lanes: one hallway, straight up, and that is his tie. The two stops on the way are his pockets */
    if ((L.long = n > 0 && rows.slice(0, n).every((r) => r.length === 1))) {
      L.wall = st + lerp(188, 262, tall); const room = L.base - L.wall, hh = clamp(room * 0.29, 66, 92); L.rh = hh;
      rows.slice(0, n).forEach((row, r) => { const a = L.byId[row[0].id], s = r % 2 ? 1 : -1, y = L.base - 14 - hh / 2 - r * (room - hh - 40) / Math.max(1, n - 1); Object.assign(a, { x: W / 2 + s * 124, y, w: 112, h: hh, top: y - hh / 2, bottom: y + hh / 2, side: s }); });
      Object.assign(L.boss, { x: W / 2, y: L.wall + 4, w: 130, h: 44, top: L.wall - 18, bottom: L.wall + 26 }); L.tie = (y) => lerp(22, 48, clamp((y - L.wall) / room));
    }
    /* ways: from the upper edge of a room to the lower edge of the next, side by side, so that no two of them ever touch */
    const ways = L.ways = []; all.forEach((a) => (a.q.to || []).forEach((id) => { const b = L.byId[id]; if (b) { const e = { a, b }; ways.push(e); a.out.push(e); b.in.push(e); } }));
    const seat = (a, list, other, key) => {
      list.sort((p, q) => p[other].x - q[other].x); const far = a.w * (a.boss ? 0.4 : 0.36), at = list.map((e) => clamp((e[other].x - a.x) * (a.boss ? 0.42 : 0.5), -far, far));
      for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] < 23) { const m = clamp((at[i] + at[i - 1]) / 2, -far + 11.5, far - 11.5); at[i - 1] = m - 11.5; at[i] = m + 11.5; } list.forEach((e, i) => { e[key] = a.x + at[i]; });
    };
    all.forEach((a) => { seat(a, a.out, 'b', 'x0'); seat(a, a.in, 'a', 'x1'); });
    ways.forEach((e, i) => { e.i = i; e.y0 = e.a.top; e.y1 = e.b.bottom; const s = Math.min(5, (e.y0 - e.y1) * 0.16); e.q = [[e.x0, e.y0 + 5], [e.x0, e.y0 - s], [e.x1, e.y1 + s], [e.x1, e.y1 - 5]]; e.w = lerp(12, 14.5, tall); });
    if (L.long) ways.forEach((e) => { e.x0 = e.x1 = W / 2; e.q = [[W / 2, e.a.y], [W / 2, e.b.y]]; });
    L.doors = (rows[0] || []).map((q) => { const a = L.byId[q.id]; return { a, x: L.long ? W / 2 : a.x + (a.k - 0.5) * a.w * 0.3, y: L.base }; });
    /* cells without a room: that is where people write */
    L.free = []; L.fresh = run.at === null || run.at === undefined; if (!L.long) for (let r = 0; r < n; r++) { const got = new Set(rows[r].map((q) => q.lane)); for (let i = 0; i < lanes; i++) if (!got.has(i)) { const y1 = L.base - 9 - r * L.pitch + 4, high = r === n - 1, x0 = i ? M + lw * i + (high ? 13 : 7) : 9, x1 = i < lanes - 1 ? M + lw * (i + 1) - (high ? 13 : 7) : W - 9, you = !r && i === lanes - 1 ? 38 : 0; L.free.push({ x0, x1, y0: y1 - L.rh - (high ? -3 : 8), y1: high ? y1 + 5 : y1, r, i, you, wide: [[x1 - x0 - 6 - you, L.z], [x1 - x0 - 6 - you, 16.1 / U], [x1 - x0 - 1 - you, 16.1 / U]] }); } }
    /* folds: two up and down, between the lanes, and two across, in the corridors nearest to a third */
    const mid = Array.from({ length: n - 1 }, (_, k) => L.base - 9 - L.pitch * (k + 1) + (L.pitch - L.rh) * 0.5), near = (y) => mid.reduce((b, q) => (Math.abs(q - y) < Math.abs(b - y) ? q : b), mid[0]), H = L.foot - st;
    L.cx = [M + lw, W - M - lw]; if (L.long) L.cy = [L.wall + 40, lerp(L.wall, L.base, 0.62)]; else L.cy = n > 1 ? [near(st + H * 0.36), near(st + H * 0.7)] : [L.wall + 30, L.base - 20]; if (L.cy[0] === L.cy[1]) L.cy[1] = L.cy[0] + 40;
    /* him: the middle between his eyes, how much height he has, how far apart they may be, and the window of the sheet he is painted for. The note (sw wide) and the strip (bw) are as wide as the sheet */
    Object.assign(L, { hx: W / 2, hy: L.st + (L.wall - L.st) * 0.5, zone: L.wall - L.st, eyes: 118, hb: [0, 0, W, L.wall + (L.long ? 84 : 14)], peep: L.wall + 14, sx: 0, sw: W, bx: 0, bw: W, bk: 1, corner: [337, L.st + 13], nx: W / 2, ny: L.wall + 5, nz: 22 }); return L;
  }
  /* It lies across (BT.Stage). The day runs towards him: out of the yard on one side, a room after the other, to his wall on the other side, in three lanes one above the other (the left one is the upper one).
     Above your thumb there is a column of its own. At the top of it he looks through a hole in the sheet, and on his wall hangs the note about whoever you are reading, with the yellow button in the corner. The strip lies under the rooms.
     Everything is worked out for the right thumb, and X() turns it round for the left one: dir is the way forward, 1 or -1
       x0, x1   where the building begins, and where his wall does      ly   the edges of the lanes      sx sy sw slip   the note      bx bw bk   the strip, and how much larger than upright it is
       tx, tw   where one can write above the building, and how far     hit  what of him can be touched */
  function across(run, v) {
    const U = v.z, WW = v.W / U, h = v.H / U, q = v.safe, st = q.top / U, sb = q.bottom / U, a0 = (v.flip ? q.right : q.left) / U, b0 = (v.flip ? q.left : q.right) / U, short = v.short, rows = run.map.rows, n = rows.length - 1, dir = v.flip ? -1 : 1, X = (x) => (v.flip ? WW - x : x);
    const L = { U, W: WW, h, st, sb, n, tall: short ? 0 : 1, rows, seed: (BT.util.hash(String(run.seed)) + run.period * 7919) >>> 0, byId: {}, period: run.period, him: run.map.boss, sort: BT.UI && BT.UI.kindOf ? BT.UI.kindOf(run) : run.daily ? 'Homework' : '', side: true, short, dir, X, z: short ? Math.max(17, 16.1 / U) : 19, free: [], fresh: run.at === null || run.at === undefined };
    const Q = rnd(L.seed), lanes = L.lanes = Math.max(3, ...rows.flat().map((q) => q.lane + 1)), long = L.long = n > 0 && rows.slice(0, n).every((r) => r.length === 1), head = short ? 46 : clamp((h - 520) * 0.3 + 56, 84, 120), low = short ? 9 : 34;
    L.strip = (short ? 50 : 68) + sb; L.foot = h - L.strip - 2; let col = short ? clamp(WW * 0.32, 214, 244) : clamp(WW * 0.31, 312, 420), yard = short ? 42 : 66;
    const lh = L.lw = Math.min((L.foot - low - st - head) / lanes, short ? 100 : 164), y0 = st + head + Math.max(0, L.foot - low - st - head - lh * lanes) * 0.5; let x1 = WW - b0 - col - 16, pitch = (x1 - 9 - a0 - yard) / n; const most = lh * 1.55;
    if (pitch > most) { const more = (pitch - most) * n * 0.45, up = Math.min(more, col * 0.3); col += up; x1 -= up; yard = x1 - 9 - most * n - a0; pitch = most; }
    const gap = clamp(pitch * 0.27, 22, 40), rw = pitch - gap, x0 = x1 - 9 - pitch * n; L.x0 = X(x0); L.x1 = X(x1); L.pitch = pitch; L.rh = lh - 16; L.ly = Array.from({ length: lanes + 1 }, (_, i) => y0 + lh * i); L.yard = yard; L.out = a0; L.edge = b0;
    /* the column. On a phone the note reaches a little into the safe area at the bottom, so that he keeps his height up there: the bar one swipes lies in the middle of the glass, not here */
    const room = (x, w) => (v.flip ? WW - x - w : x); L.sw = col - (short ? 3 : 12); L.sx = room(WW - b0 - col, L.sw); L.slip = short ? 198 : 258; L.sy = h - sb - L.slip - (short ? 2 - Math.min(10, sb * 0.5) : 10); L.wall = L.sy - (short ? 28 : 38); L.nz = short ? 22 : 30; L.nx = L.sx + L.sw / 2; L.ny = L.wall + L.nz * 0.56; L.col = [room(x1 + 16, WW - x1 - 16), WW - x1 - 16];
    L.bk = short ? 1 : 1.3; L.bx = room(a0 + (short ? 2 : 14), x1 + 8 - a0 - (short ? 2 : 14)); L.bw = (x1 + 8 - a0 - (short ? 2 : 14)) / L.bk; L.tx = room(a0 + 15, x1 - 24 - a0); L.tw = x1 - 24 - a0; L.k = 1;
    rows.forEach((row, r) => row.forEach((q) => {
      const boss = q.kind === 'boss', w = boss ? 34 : rw + Q.range(-2, 2), hh = boss ? Math.min(200, lh * lanes * 0.62) : lh - Q.range(13, 19), x = X(boss ? x1 + 17 : x0 + 9 + r * pitch + rw / 2 + Q.range(-1, 1)), y = boss ? y0 + lh * lanes / 2 : y0 + lh * (q.lane + 0.5) + Q.range(-2, 2);
      L.byId[q.id] = { q, r, x, y, w, h: hh, top: y - hh / 2, bottom: y + hh / 2, boss, in: [], out: [], k: Q() };
    }));
    const all = L.all = Object.values(L.byId); L.boss = all.find((a) => a.boss) || all[all.length - 1];
    /* The last hallway goes up here, too: he is as wide as the glass, and nobody would lie down for you */
    if (long) {
      const c = L.c = X((a0 + WW - b0 - col) / 2); L.wall = st + clamp(L.foot * 0.47, 132, 330); L.base = L.foot - (short ? 20 : 34); const space = L.base - L.wall, hh = L.rh = clamp(space * 0.46, 62, 118), w = clamp(hh * 1.35, 92, 150); L.k = clamp((L.wall - st) / 216, 0.6, 1.5);
      rows.slice(0, n).forEach((row, r) => { const a = L.byId[row[0].id], s = r % 2 ? 1 : -1, y = L.base - (short ? 7 : 14) - hh / 2 - r * Math.max(0, space - hh - (short ? 24 : 40)) / Math.max(1, n - 1); Object.assign(a, { x: c + s * (72 * L.k + 14 + w / 2), y, w, h: hh, top: y - hh / 2, bottom: y + hh / 2, side: s }); });
      Object.assign(L.boss, { x: c, y: L.wall + 4, w: 130, h: 44, top: L.wall - 18, bottom: L.wall + 26 }); L.tie = (y) => lerp(22, 48, clamp((y - L.wall) / space)) * L.k;
      Object.assign(L, { hx: c, zone: L.wall - st, eyes: 118 * L.k * 1.1, hb: [c - 200 * L.k, 0, 400 * L.k, L.wall + 84 * L.k], peep: L.wall + 14 }); L.boss.hit = [c - 100 * L.k, st, c + 100 * L.k, L.wall + 26]; L.boss.stand = [c, L.wall + 34 * L.k];
    } else {
      const hx = X(x1 + 16 + (WW - b0 - x1 - 16) * (short ? 0.44 : 0.47)); L.corner = [X(WW - Math.max(b0, 4) - (short ? 40 : 49)), st + (short ? 11 : 16)];
      Object.assign(L, { hx, zone: Math.min(L.wall - st, col * 1.05), eyes: col * 0.36, hb: [room(x1 + 8, WW - x1 - 8), 0, WW - x1 - 8, L.wall + 14], peep: L.wall + 14 }); L.boss.hit = [L.col[0], 0, L.col[0] + L.col[1], L.sy - 2]; L.boss.stand = [L.boss.x, L.boss.y + 14]; L.k = L.zone / 162;
    }
    L.hy = L.long ? st + L.zone * 0.5 : L.wall - L.zone * 0.5 + (L.wall - st - L.zone) * -0.35;
    /* ways: out of a room on the side of his wall, and into the next one on the other side */
    const ways = L.ways = []; all.forEach((a) => (a.q.to || []).forEach((id) => { const b = L.byId[id]; if (b) { const e = { a, b }; ways.push(e); a.out.push(e); b.in.push(e); } }));
    const seat = (a, list, other, key) => {
      list.sort((p, q) => p[other].y - q[other].y); const far = a.h * (a.boss ? 0.4 : 0.36), at = list.map((e) => clamp((e[other].y - a.y) * (a.boss ? 0.42 : 0.5), -far, far));
      for (let i = 1; i < at.length; i++) if (at[i] - at[i - 1] < 23) { const m = clamp((at[i] + at[i - 1]) / 2, -far + 11.5, far - 11.5); at[i - 1] = m - 11.5; at[i] = m + 11.5; } list.forEach((e, i) => { e[key] = a.y + at[i]; });
    };
    all.forEach((a) => { seat(a, a.out, 'b', 'y0'); seat(a, a.in, 'a', 'y1'); });
    ways.forEach((e, i) => { e.i = i; e.side = !long; e.x0 = e.a.x + dir * e.a.w / 2; e.x1 = e.b.x - dir * e.b.w / 2; const s = Math.min(5, Math.abs(e.x1 - e.x0) * 0.16) * dir; e.q = [[e.x0 - 5 * dir, e.y0], [e.x0 + s, e.y0], [e.x1 - s, e.y1], [e.x1 + 5 * dir, e.y1]]; e.w = lerp(12, 15.5, L.tall); });
    if (long) ways.forEach((e) => { Object.assign(e, { x0: L.c, x1: L.c, y0: e.a.y, y1: e.b.y, q: [[L.c, e.a.y], [L.c, e.b.y]] }); });
    L.doors = (rows[0] || []).map((q) => { const a = L.byId[q.id]; return long ? { a, x: L.c, y: L.base } : { a, x: L.x0, y: a.y + (a.k - 0.5) * a.h * 0.3 }; });
    if (!long) for (let r = 0; r < n; r++) { const got = new Set(rows[r].map((q) => q.lane)); for (let i = 0; i < lanes; i++) if (!got.has(i)) { const l = x0 + 9 + r * pitch - 5, w = rw + 10; L.free.push({ x0: room(l, w), x1: room(l, w) + w, y0: L.ly[i] + 5, y1: L.ly[i + 1] - 5, r, i, you: 0, wide: [[w - 6, L.z], [pitch - 8, L.z], [pitch - 1, Math.min(L.z, 16.1 / U)]] }); } }
    /* folds: two up and down, between the rooms, and two across, between the lanes, each as near to a third as there is one */
    const near = (list, x) => list.reduce((b, q) => (Math.abs(q - x) < Math.abs(b - x) ? q : b), list[0]), mid = Array.from({ length: n }, (_, k) => x0 + 9 + pitch * (k + 1) - gap / 2);
    L.cx = (long ? [WW * 0.3, WW * 0.68] : [near(mid, WW * 0.34), Math.max(near(mid, WW * 0.66), near(mid, WW * 0.34) + pitch)]).map(X).sort((a, b) => a - b); L.cy = long ? [L.wall + 30, lerp(L.wall, L.base, 0.62)] : [L.ly[1], L.ly[lanes - 1]];
    return L;
  }
  const here = (L, run) => (run.at === null || run.at === undefined ? null : L.byId[run.at] || null);
  /* read from the map itself: R.ways says 'none' while a page is still open, and that is exactly when the next map gets painted */
  const ways = (L, run) => { const a = here(L, run); return (a ? a.q.to || [] : L.rows[0].map((q) => q.id)).map((id) => L.byId[id]).filter(Boolean); };
  /* every room that can be reached from these, themselves included. back: every room they can be reached from */
  const reach = (from, back) => { const got = new Set(from), list = [...from]; while (list.length) for (const e of list.pop()[back ? 'in' : 'out']) { const b = back ? e.a : e.b; if (!got.has(b)) { got.add(b); list.push(b); } } return got; };

  /* Everybody against the light: the shape, standing on y 60, and [x, y, x, y, r] of the eyes. The yearbook and the Principal's drawers use them too */
  const SHAPES = {
    history: ['-36,60! -32,28 -14,18 -13,4! -46,6 -30,-22 0,-36 30,-22 46,6! 13,4 14,18 32,28 36,60!', [-6, 10, 6, 10, 3.6]],
    myth: ['-46,60! -40,22 -48,2! -38,-14 -46,-28! -28,-34 -22,-46! 0,-52 22,-46! 28,-34 46,-28! 38,-14 48,2! 40,22 46,60!', [-13, -8, 14, -9, 7.5]],
    biology: ['-30,60! -26,30 -18,20 -20,0! -30,-10 -46,-12! -34,-18 -46,-38! -28,-24 -25,-46! -18,-22 -8,-14! 8,-14! 18,-22 25,-46! 28,-24 46,-38! 34,-18 46,-12! 30,-10 20,0! 18,20 26,30 30,60!', [-8, 6, 9, 6, 5]],
    physics: ['-44,60! -36,36 -30,28! -38,14 -27,4! -36,-8 -23,-18! -22,-32 0,-38 22,-32 23,-18! 36,-8 27,4! 38,14 30,28! 36,36 44,60!', [-8, -2, 9, -2, 4.6]],
    chemistry: ['-38,60! -34,32 -18,24 -20,2! -36,-18! -22,-18 -28,-46! -12,-26 -4,-54! 4,-28 18,-48! 18,-20 36,-22! 20,2 18,24 34,32 38,60!', [-10, 6, 11, 6, 8.5]],
    math: ['-48,60! -40,0! -21,18 -16,22! -17,-4 -25,-28 -10,-30 0,-20! 10,-30 25,-28 17,-4 16,22! 21,18 40,0! 48,60!', [-7, 0, 7, 0, 3.8]],
    art: ['-46,60! -35,32 -27,2 -25,-26 0,-44 25,-26 27,2 35,32 46,60!', [-9, -8, 9, -8, 4.4]],
    music: ['-40,60! -32,28 -14,20 -16,6! -40,2! -26,-8 -42,-26! -20,-24 -14,-48! 0,-32 16,-50! 20,-24 44,-24! 26,-8 38,4! 16,6 14,20 32,28 40,60!', [-7, 4, 8, 4, 4.4]],
    gym: ['-54,60! -47,30 -22,20 -20,0! -22,-14 -18,-34 0,-41 18,-34 22,-16! 46,-14! 43,-6! 20,-4! 22,20 47,30 54,60!', [-8, 4, 8, 4, 4]],
    lunch: ['-46,60! -38,32 -22,24 -20,8! -36,-4 -33,-34 0,-48 33,-34 36,-4 20,8! 22,24 38,32 46,60!', [-8, 4, 9, 4, 4.4]],
    geography: ['-52,60! -46,40 -14,31 -12,25! -35,10 -38,-20 -17,-44 15,-44 38,-20 36,10 12,25! 14,31 46,40 52,60!', [-11, -10, 12, -10, 5.5]],
    astronomy: ['-27,0 -20,-20 0,-28 20,-20 27,0 20,20 0,28 -20,20', [0, 0, 0, 0, 9]],
    literature: ['-32,60! -36,22 -26,-10 -12,-32 8,-37 22,-25! 54,-13! 24,-7! 27,12 35,32 40,60!', [8, -18, 8, -18, 5]],
    drama: ['-52,60! -44,22 -18,20 -16,-2! -36,-2! -35,-9! -19,-11! -21,-48! 21,-48! 19,-11! 35,-9! 36,-2! 16,-2! 18,20 44,22 52,60!', [-7, 6, 7, 6, 4]],
    computers: ['-38,-38! 38,-38! 38,18! 10,20! 12,34! 42,60! -42,60! -12,34! -10,20! -38,18!', [-13, -16, 13, -16, 0]],
    principal: ['-56,60! -48,28 -16,18 -18,-2! -23,-40! 23,-42! 18,-2! 16,18 48,28 56,60!', [-9, -8, 9, -8, 7]],
  };

  // ============================================================ borrowed people
  const NIL = () => NIL.g || (NIL.g = canvas(4, 4).getContext('2d'));
  /* a brush that knows where it is, and that is all it does. Whoever goes through a drawing with it learns where everything would be, and no paint is mixed for that */
  const ghost = () => {
    if (ghost.g) return ghost.g; let m = [1, 0, 0, 1, 0, 0]; const keep = [], by = (a, b, c, d, e, f) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; }, none = () => {}, shade = () => ({ addColorStop: none }), g = ghost.g = {
      canvas: NIL().canvas, save() { keep.push(m); }, restore() { if (keep.length) m = keep.pop(); }, transform: by, translate(x, y) { by(1, 0, 0, 1, x, y); }, scale(x, y) { by(x, 0, 0, y, 0, 0); }, rotate(a) { const c = Math.cos(a), s = Math.sin(a); by(c, s, -s, c, 0, 0); },
      setTransform(a, b, c, d, e, f) { m = a && typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }, getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }), measureText(s) { NIL().font = g.font; return NIL().measureText(s); }, font: '10px Pencil', createLinearGradient: shade, createRadialGradient: shade, createPattern: () => null };
    for (const k of ['beginPath', 'closePath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'clip', 'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'setLineDash']) g[k] = none; return g;
  };
  const face = (mood, o) => Object.assign({ mood, moodT: 1, enraged: 0, hp: 1, hurt: 0, talk: 0, look: { x: 0, y: 200 }, lift: 1, beat: 0, load: 0, flood: 0, cross: 0, stay: true, calm: true }, o);
  /* nothing that happens in here ends up on anybody's list of things to paint */
  const quiet = (fn, lists) => { const D = BT.Doodles, keep = [I.queue, I.haste, I.later, I.boil, D && D.list]; I.queue = Object.assign([], { born: (lists && lists.born) || [] }); I.haste = []; I.later = (lists && lists.later) || null; if (D) D.list = []; try { return fn(); } finally { [I.queue, I.haste, I.later, I.boil] = keep; if (D) D.list = keep[4]; } };
  /* every character tells the doodles where its eyes, its mouth, its chin and its forehead are. We listen: {eyes: [[x, y, r], ..], mouth, chin, top} in pixels of the canvas */
  function measure(paint) {
    const D = BT.Doodles; if (!D) { paint(); return null; } const keep = [D.list, D.draw]; let F = null; D.list = [{ k: 'cross', seed: 1 }];
    D.draw = (q, t, f) => { if (F || !f || !f.eyes || !f.eyes.length || f.echo) return; const m = q.getTransform(), at = (p) => [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f, (p[2] || 0) * Math.hypot(m.a, m.b)]; F = { eyes: f.eyes.map(at), chin: at(f.chin || f.mouth), mouth: at(f.mouth || f.chin), top: at(f.top || f.brow) }; };
    try { paint(); } finally { [D.list, D.draw] = keep; } return F;
  }
  /* A scene that stands already is only looked at. One that we have to build ourselves gets a trap: if somebody else builds it over ours in the
     meantime, it is theirs from then on, and we let go of it without clearing up */
  function borrow(id, who) {
    const S = BT.Scenes && BT.Scenes[id]; if (!S || !S[who] || S.standIn) return null; const h = { S, mine: false, later: [], born: [], free() {} };
    try { quiet(() => S[who](NIL(), 5, face('idle'))); return h; } catch (e) { /* nobody home */ }
    const real = S.build; h.mine = true; quiet(() => real.call(S), h);
    const trap = (S.build = function () { h.mine = false; if (S.build === trap) S.build = real; return real.apply(S, arguments); });
    h.free = () => { if (S.build === trap) S.build = real; if (h.mine) { h.mine = false; try { quiet(() => S.free()); } catch (e) { /* gone already */ } } };
    return h;
  }
  /* Only the head. A scene paints a whole man, and in the last hallway he has a body already: the map is it. Whoever paints a head says at the end of it where the eyes are (see measure),
     and all of that head lies between one save and its restore. crown() goes through it without a drop of paint and tells which save that is, bust() lets only that much through */
  const STROKES = ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage'];
  const counted = (g, on, off) => { const names = { save: on, restore: off }, back = Object.keys(names).map((k) => { const own = Object.prototype.hasOwnProperty.call(g, k), was = g[k]; g[k] = function () { if (k === 'restore') names[k](); was.call(g); if (k === 'save') names[k](); }; return () => { if (own) g[k] = was; else delete g[k]; }; }); return () => back.forEach((f) => f()); };
  function crown(g, paint) {
    let n = 0, k = -1; const open = [], free = counted(g, () => open.push(n++), () => open.pop()), D = BT.Doodles, F = measure(() => { const mine = D && D.draw; if (mine) D.draw = (q, t, f) => { if (k < 0 && f && f.eyes && f.eyes.length && !f.echo) k = open[open.length - 1]; mine(q, t, f); }; try { paint(g); } finally { free(); if (mine) D.draw = mine; } }); return { k, F };
  }
  function bust(g, k, paint) {
    let n = 0, on = false; const open = [], free = counted(g, () => { open.push(n); if (n++ === k) on = true; }, () => { if (open.pop() === k) on = false; });
    const back = STROKES.map((f) => { const own = Object.prototype.hasOwnProperty.call(g, f), was = g[f]; g[f] = function () { if (on) was.apply(g, arguments); }; return () => { if (own) g[f] = was; else delete g[f]; }; });
    try { return paint(g); } finally { back.forEach((f) => f()); free(); }
  }
  /* what has to be done before somebody can be drawn without a hitch: points, and whatever is baked. A trial run with every picture switched off tells which ones they need */
  function warm(h, who, moods, times = [5]) {
    const { S } = h, need = new Set(), jobs = h.later.splice(0);
    const trial = (t, mood) => () => { const real = h.born.map((b) => b.draw), more = []; h.born.forEach((b) => { b.draw = () => { if (!need.has(b)) { need.add(b); more.push(b); } }; }); try { quiet(() => S[who](NIL(), t, face(mood))); } catch (e) { /* they will do it live */ } finally { real.forEach((draw, i) => { h.born[i].draw = draw; }); } return more.map((b) => () => { try { quiet(() => b.draw(NIL())); } catch (e) { /* the same */ } }); };
    return jobs.concat(times.flatMap((t) => moods.map((m) => trial(t, m))));
  }

  // ---- the light is off
  /* The dark has a palette of its own. Everybody in this school is drawn with five flat colors and nothing else, so while somebody is painted in the dark, every color the
     brush picks up is swapped for the one it has by night, and so is every picture that was made of him by day. P: his five colors, to: the same five by night.
       dip(g, fn, dry)   run fn while g picks up its colors from here. dry: {w, h, due}, nothing is painted, and what is missing for a canvas of that size goes on the list as jobs
       wash()            give the prints back */
  const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  function inks(P, to) {
    const known = [...Object.keys(to).map((k) => [rgb(P[k]), rgb(to[k])]), [rgb(I.INK), rgb(to.ink)], [rgb(I.PAPER), rgb(to.pale)]], memo = new Map(), prints = new Map();
    /* the edge of a shape lies somewhere between two of his colors. By night it lies at the same place between the other two */
    const tone = (c) => {
      let best = 1e9, out = null; for (let i = 0; i < known.length; i++) for (let j = i; j < known.length; j++) {
        const [a, A] = known[i], [b, B] = known[j], d = b.map((v, k) => v - a[k]), l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], u = l ? clamp(((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1] + (c[2] - a[2]) * d[2]) / l) : 0;
        const e = Math.hypot(c[0] - a[0] - d[0] * u, c[1] - a[1] - d[1] * u, c[2] - a[2] - d[2] * u); if (e < best - 0.01) { best = e; out = A.map((v, k) => Math.round(lerp(v, B[k], u))); }
      } return out;
    };
    const css = (c) => { if (typeof c !== 'string' || !/^#.{6}$/.test(c)) return c; let v = memo.get(c); if (!v) memo.set(c, (v = '#' + tone(rgb(c)).map((q) => q.toString(16).padStart(2, '0')).join(''))); return v; };
    /* A picture by night, as big as it is shown (k) and no bigger. All at once when somebody is waiting for it, or as a list of jobs */
    const seen = new Map(), print = (im, k, soon) => {
      const q = prints.get(im); if ((q && q.k > k * 0.8) || !im.width) return q; const w = Math.max(1, Math.ceil(im.width * k)), h = Math.max(1, Math.ceil(im.height * k)), cv = canvas(w, h), g = cv.getContext('2d', { willReadFrequently: true }), n = Math.max(16, Math.ceil(90000 / w)), jobs = [() => { g.drawImage(im, 0, 0, w, h); }];
      for (let y = 0; y < h; y += n) jobs.push(() => {
        const all = I.peek(g, 0, y, w, Math.min(n, h - y)); if (!all) { g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.6; g.fillStyle = NIGHT; g.fillRect(0, y, w, Math.min(n, h - y)); g.restore(); return; } const px = new Uint32Array(all.data.buffer); let was = 0, out = 0;
        for (let i = 0; i < px.length; i++) { const c = px[i]; if (c !== was) { was = c; const e = c & 0xffffff; let v = seen.get(e); if (v === undefined) { const [r, y, b] = tone([e & 255, (e >> 8) & 255, e >> 16]); seen.set(e, (v = r | (y << 8) | (b << 16))); } out = c >>> 24 ? (c & 0xff000000) | v : 0; } px[i] = out; } g.putImageData(all, 0, y);
      });
      jobs.push(() => { if (q) drop(q.cv); prints.set(im, { cv, k }); }); if (soon) return jobs; jobs.forEach((f) => f()); return prints.get(im);
    };
    return { css, wash() { prints.forEach((q) => drop(q.cv)); prints.clear(); },
      dip(g, fn, dry) {
        const G = Object.getPrototypeOf(g), back = ['fillStyle', 'strokeStyle'].map((k) => { const own = Object.getOwnPropertyDescriptor(g, k), d = Object.getOwnPropertyDescriptor(G, k); let v = g[k]; Object.defineProperty(g, k, { configurable: true, enumerable: true, get: () => (d ? d.get.call(g) : v), set(c) { if (d) d.set.call(g, css(c)); else v = css(c); } }); return () => { if (own) Object.defineProperty(g, k, own); else delete g[k]; }; });
        g.drawImage = (im, ...a) => {
          if (!im || !im.width) return; const [sx, sy, sw, sh, x, y, w, h] = a.length > 7 ? a : [0, 0, im.width, im.height, a[0], a[1], a.length > 3 ? a[2] : im.width, a.length > 3 ? a[3] : im.height], m = g.getTransform(), at = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([p, q]) => [m.a * p + m.c * q + m.e, m.b * p + m.d * q + m.f]), X = at.map((p) => p[0]), Y = at.map((p) => p[1]);
          if (Math.max(...X) < 0 || Math.max(...Y) < 0 || Math.min(...X) > (dry ? dry.w : g.canvas.width) || Math.min(...Y) > (dry ? dry.h : g.canvas.height)) return; const k = Math.min(1, Math.hypot(m.a, m.b) * Math.abs(w / sw)); if (dry) { if (!prints.has(im)) dry.due.push(() => print(im, k, true)); return; }
          const { cv } = print(im, k), p = cv.width / im.width, q = cv.height / im.height; G.drawImage.call(g, cv, sx * p, sy * q, sw * p, sh * q, x, y, w, h);
        };
        try { return fn(); } finally { delete g.drawImage; back.forEach((f) => f()); }
      } };
  }

  // ---- the faces of the kids. Four pictures each: by day, by night, pleased with themselves, crossed out. Kept as pictures, not as canvases
  const SHOTS = ['day', 'dusk', 'smug', 'crossed'], OVER = 0.44, DARK = { ink: NIGHT, deep: '#2f8a80', hot: DUSK, accent: DUSK, pale: DUSK }, album = new Map(), sitting = new Map();
  /* x, y: the middle of the lower edge of the frame, z: its size. A picture is a square of p.cut and what is OVER it (a share of that): the doors on a computer are higher than wide, and whoever hangs from the ceiling must not end below it */
  function shot(g, id, k, x, y, z) { const p = album.get(id), im = p && (p.cv || (p.ready && p.im)); if (!im) return false; const h = z * (1 + OVER), c = p.cut, was = g.imageSmoothingQuality; g.imageSmoothingQuality = 'high'; g.drawImage(im, SHOTS.indexOf(k) * c, 0, c, Math.round(c * (1 + OVER)), x - z / 2, y - h, z, h); g.imageSmoothingQuality = was; return true; }
  /* a portrait with nobody on it, whatever the reason: a silhouette is better than an empty room. Looked at once, very small */
  function bare(cv, w, h) { const c = canvas(8, 8), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0, w, h, 0, 0, 8, 8); const im = I.peek(g, 0, 0, 8, 8), d = im && im.data; drop(c); if (!d) return false; for (let i = 3; i < d.length; i += 4) if (d[i]) return false; return true; }
  /* want: how large the picture has to be, in pixels, for whoever gets more room than a room (src/cine/down.js). air: how much there is round the face, right, down: how far from its usual place it is, in widths of the picture */
  function sit(id, want, air = 1.42, right = 0, down = 0) {
    if (want) { const p = album.get(id), up = sitting.get(id); if (p && !p.want) { drop(p.cv); album.delete(id); } if (up && !up.want) up(); }      // the one from upstairs is too small there and has another corner of him on it
    if (album.has(id) || sitting.has(id) || !BT.Scenes || !BT.Scenes[id]) return []; let h = null, F = null, z = 1, ox = 0, oy = 0, tries = 0; const at = canvas(1, 1), g = at.getContext('2d'), v = Stage.view, CUT = want ? Math.round(clamp(want, 184, 560)) : v.side ? Math.round(clamp(v.H * v.dpr * 0.215, 184, 380)) : 184, TALL = Math.round(CUT * (1 + OVER));      // a door on a computer is twice as large as one on a phone
    const up = () => { if (sitting.get(id) !== up) return; if (h) h.free(); h = null; drop(at); sitting.delete(id); }; up.want = want; sitting.set(id, up);      // gets up again before the portrait is done: next time from the start
    const fail = () => { if (h) h.free(); h = null; drop(at); sitting.delete(id); album.set(id, { ready: false, never: true }); };
    const safe = (fn) => () => { if (!sitting.has(id)) return null; try { return fn(); } catch (e) { if (h) h.free(); h = null; if (tries++ < 2) return [safe(begin)]; console.warn('Cine.map: no picture of ' + id, e); fail(); return null; } };
    const pose = (k, t = 1, N = null) => () => { const S = h.S, i = SHOTS.indexOf(k), kid = () => S.student(g, 5, face(k === 'day' || k === 'dusk' ? 'idle' : k, { moodT: t })); quiet(() => { I.boil = 0; g.save(); g.beginPath(); g.rect(i * CUT, 0, CUT, TALL); g.clip(); g.setTransform(z, 0, 0, z, i * CUT + ox, oy + TALL - CUT); if (N) N.dip(g, kid); else kid(); g.restore(); }); if (N) N.wash(); };
    const begin = () => { h = borrow(id, 'student'); if (!h) { fail(); return null; } return warm(h, 'student', ['idle', 'smug', 'crossed']).map(safe).concat(
      safe(() => { F = quiet(() => measure(() => h.S.student(NIL(), 5, face('idle')))) || { eyes: [[-40, -200], [40, -200]], chin: [0, -110], top: [0, -280] }; NIL().setTransform(1, 0, 0, 1, 0, 0); const ex = F.eyes.reduce((n, e) => n + e[0], 0) / F.eyes.length; z = CUT / (Math.max(110, Math.hypot(F.chin[0] - F.top[0], F.chin[1] - F.top[1])) * air); ox = CUT * (0.5 + right) - ((F.chin[0] + F.top[0]) * 0.3 + ex * 0.4) * z; oy = CUT * (0.545 + down) - (F.chin[1] + F.top[1]) / 2 * z; at.width = CUT * 4; at.height = TALL; }),
      safe(pose('day')), safe(pose('dusk', 1, inks(K.palette(id), DARK))), safe(pose('smug', 0.9)), safe(pose('crossed', 0.5)),
      safe(() => { if (bare(at, CUT, TALL)) throw new Error('nothing on it'); h.free(); h = null; }),
      safe(() => { album.set(id, { cv: at, im: null, ready: false, cut: CUT, want, mouth: F.mouth ? [(F.mouth[0] * z + ox) / CUT, (F.mouth[1] * z + oy) / CUT] : null }); sitting.delete(id); }), () => { const p = album.get(id); if (!p || !p.cv) return; p.im = new Image(); p.im.onload = () => { p.ready = true; if (p.away) { drop(p.cv); p.cv = null; } }; p.im.src = p.cv.toDataURL('image/png'); }); };
    return [safe(begin)];
  }

  /* The usual ones are not painted here at all: tools/faces.mjs has done it, and src/gfx/faces.js has the pictures (faces-big.js for doors as large as on a computer). hang() makes pictures of them as soon as the file is there, which is long before anybody
     can press GO!, and framed() puts one of them into the album. Only whoever is missing there has to sit. They are pictures and not canvases, so nothing can wipe them either: after a graphics reset they hang there again at once */
  const framed = (id) => { const old = album.get(id), up = sitting.get(id); if (up && up.want) up(); if (old && old.want) { drop(old.cv); album.delete(id); } if (album.has(id) || sitting.has(id)) return true; const F = BT.Faces || {}, v = Stage.view, big = v.side && v.H * v.dpr * 0.215 > 200, p = [big ? 380 : 184, big ? 184 : 380].map((c) => F[c] && F[c][id]).find((q) => q && q.im && !q.bad); if (!p) return false; p.away = false; album.set(id, p); return true; };
  /* Such a picture is unpacked when it is painted for the first time, which takes a phone a few milliseconds. So each is painted once ahead of time, very small, a job for every face. Never with the decode() a picture brings along: as long as Safari unpacks a picture on the side,
     drawImage puts nothing at all on the canvas and says nothing about it, and that door stayed empty (Gwen, seen on a Mac on December 30; in WebKit 23 of 23) */
  const unpack = (id) => () => { const p = album.get(id); if (!p || p.cv || !p.ready) return null; const c = canvas(8, 8); c.getContext('2d').drawImage(p.im, 0, 0, 8, 8); drop(c); return null; };
  const hang = (cut) => { const all = (BT.Faces || {})[cut] || {}; Object.keys(all).forEach((id) => { const p = all[id], im = new Image(); Object.assign(p, { cv: null, im, cut, ready: false, bad: false }); im.onload = () => { p.ready = true; }; im.onerror = () => { p.bad = true; if (album.get(id) === p) album.delete(id); }; im.src = p.src; p.src = ''; }); };

  /* a browser may hand back every picture empty. An empty face is worse than none: they all have to sit again, and whoever is just sitting starts anew. The big one keeps his place, but what he was painted on is no good any more */
  if (Stage.onResize) Stage.onResize((v, lost) => { if (!lost) return; [...sitting.values()].forEach((up) => up()); album.forEach((p) => drop(p.cv)); album.clear(); if (Him.night) Him.night.wash(); Him.light = Him.todo = null; });

  /* the map is folded up: the canvases can go, the pictures are enough until next time */
  const putAway = () => album.forEach((p) => { p.away = true; if (p.ready && p.cv) { drop(p.cv); p.cv = null; } }), takeOut = () => album.forEach((p) => { p.away = false; });

  /* An eye that is only painted on a mask does not shine. And one of them has never shown his eyes to anybody. In the dark there is something under that hair */
  const MASK = { drama: 0 }, FRINGE = { music: 1 };
  // ---- whoever waits at the top. The real one, alive
  /* He never stands still, and he costs little. He is a cutout with nothing behind him: one by night, one by day, or both while his light is half on. Those are painted only as often as he moves (next), but show() puts them on the glass in every single
     frame, breathing, swaying and leaning towards whatever he looks at, in front of a wall that turns behind him. AIR: so much more of him is painted on every side than the window shows, or one would see where he ends */
  const AIR = 12, NIGHTFALL = (c, light) => '#' + rgb(c).map((v, i) => Math.max(rgb(NIGHT)[i], Math.round(v * rgb(light)[i] / 255)).toString(16).padStart(2, '0')).join(''), WALLS = [NIGHTFALL(GLOOM, TEAL), NIGHTFALL(GLOOM, MOON)];
  const STILL = { art: ['smug', 'think'] };      // whose idle is made of hard cuts, and what she does here instead. They only begin after 0.4 seconds, and on the map it never gets that late
  const MOODS = ['idle', 'smug', 'think', 'rattled', 'roar'];      // everything he does up there
  const Him = { id: null, h: null, F: null, light: null, due: [], t: 0, age: 0, fast: 0, lean: 0, trace: [],
    jobs(id, L, near) {
      if (Him.id === id) return []; Him.close(); Him.id = id; const me = {}; Him.me = me; const mine = (f) => () => { const l = Him.me === me ? f() : null; return Array.isArray(l) ? l.map(mine) : l; };
      /* once he can stand he goes through it in the dark, without paint, so that his pictures are printed before anybody looks: how he waits first, and everything else he does up there (due) when the sheet is printed */
      const night = near > 0.98 || L.long ? [] : MOODS.flatMap((mood) => [0.3, 0.9, 1.5].flatMap((moodT, i) => [0, 1, 2].map((b) => mine(() => { const due = []; quiet(() => { I.boil = b; Him.paint(L, 5 + 1.3 * i, { near, x: L.W / 2, y: L.foot, mood, moodT, due }); }); return due; }))));
      return [() => { if (Him.me !== me) return null; try { Him.h = borrow(id, 'boss'); } catch (e) { Him.h = null; console.warn('Cine.map: ' + id + ' does not show up', e); } return Him.h ? warm(Him.h, 'boss', MOODS, [5, 6.3, 7.9]).map(mine).concat(mine(() => { Him.up = true; Him.due = night; return night.splice(0, 3); })) : null; }];
    },
    /* Once a frame. How often is there a new picture of him? As often as he needs one: fifteen times a second while he only breathes, thirty as soon as he does something, looks round or talks, and every frame while he throws himself about (fast, in points of
       the glass a second). So that nobody has to wait for the beginning of something he goes through it without a brush in between (ghost), and if any of him would be SOON points away from where it is on the picture there is a new one at once.
       A phone that is out of breath gets fewer */
    next(L, dt, o) {
      Him.t += dt; Him.age += dt; Him.lean += (clamp((o.x - L.hx) / 260, -1, 1) - Him.lean) * (1 - Math.exp(-dt * 5)); const q = Him.light, SOON = 0.7, half = dt * 0.5;
      if (q) {
        if (Him.todo) { const f = Him.todo; Him.todo = null; f(); return; }
        if (Him.age < (Stage.calm ? 1 / 12 : Stage.level > 3 ? 1 / 15 : Him.fast > 120 && Stage.level < 1 ? 0 : 1 / 30) - half) return;
        if (!Stage.calm && Him.age < 1 / 15 - half && o.moodT > 0.7 && !o.talk && Math.abs(o.near - q.near) < 0.002 && Math.hypot(o.x - q.at[0], o.y - q.at[1]) < 1.5 && Him.fast * Him.age < SOON) { Him.paint(L, Him.t, Object.assign({ peek: true }, o)); if (Him.moved(L) < SOON) return; }
      }
      Him.todo = null; Him.paint(L, Him.t + 1e-5, Object.assign({ half: q && (Him.fast < 120 || Stage.level > 0) }, o));
    },
    /* near 0..1: how far you have come. x, y: what he looks at, in units of the sheet.
       He waits in the dark, with the moon on one side of him and his eyes on you. The light has a hard edge, from the top on the right to the bottom on the left, and with every
       stop it moves on across his face: behind it he has all his colors, in front of it he is night. There is nothing in between, and at the last stop he is all there */
    paint(L, t, o) {
      const D = Stage.view.dpr * L.U, X0 = L.hb[0] - AIR, Y0 = L.hb[1] - AIR, w = Math.ceil((L.hb[2] + 2 * AIR) * D), hh = Math.ceil((L.hb[3] + 2 * AIR) * D), zone = L.zone, mx = L.hx - X0, my = L.hy - Y0, wall = L.wall - Y0, near = o.near, lit = near > 0.98, sun = !lit && near > 0.02, k0 = L.side ? L.k : 1, P = K.palette(Him.id);
      const px = (g) => g.setTransform(1, 0, 0, 1, 0, 0), page = (k) => { let c = Him[k]; if (!c) c = Him[k] = canvas(w, hh); else if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; } const g = c.getContext('2d'); px(g); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; return g; }; let F = null, n = 0, seen = null;
      /* n: the eyes follow a clock of their own, and it must not stand still when he is drawn twice */
      const him = (g) => { F = null; if (Him.h && Him.up) try { quiet(() => {
        const S = Him.h.S; if (!Him.F) { const T = NIL(); T.setTransform(1, 0, 0, 1, 0, 0); Him.F = measure(() => S.boss(T, 5, face('idle'))) || { eyes: [[-40, -200, 20], [40, -200, 20]], chin: [0, -110], top: [0, -280] }; }
        const G = Him.F, high = Math.max(90, Math.abs(G.chin[1] - G.top[1])), wide = G.eyes[1] ? Math.abs(G.eyes[1][0] - G.eyes[0][0]) : 0, z = Math.min(zone * 0.8 / high, L.eyes / Math.max(1, wide)) * (L.long ? lerp(0.86, 0.98, near) : lerp(0.9, 1.12, near)) * (o.big || 1), ex = G.eyes.reduce((n, e) => n + e[0], 0) / G.eyes.length, ey = G.eyes[0][1], ox = mx - ex * z, oy = my - ey * z + (1 - near) * 5 + (o.drop || 0) * zone;
        g.setTransform(D * z, 0, 0, D * z, D * ox, D * oy); const st = face(o.mood || 'idle', { moodT: STILL[Him.id] && o.mood === 'idle' ? Math.min(o.moodT, 0.4) : o.moodT || 0, calm: Stage.calm, talk: o.talk || 0, look: { x: (o.x - X0 - ox) / z, y: (o.y - Y0 - oy) / z } }), boss = (q) => S.boss(q, t + 1e-6 * n++, st);
        if (!L.long) { F = measure(() => Him.watch(g, D, boss)); return; }
        /* In the last hallway his chin lies on the collar of the map. When he leans in he comes closer from there, a third of the way he would go in his own street, so that he hides his knot and nobody's door */
        const T = ghost(), a = seen || (T.setTransform(z, 0, 0, z, ox, oy), seen = crown(T, boss)); T.setTransform(1, 0, 0, 1, 0, 0); if (!a.F) return;
        const mid = (F, i) => F.eyes.reduce((n, e) => n + e[i], 0) / F.eyes.length, size = (F) => Math.hypot(mid(F, 0) - F.top[0], mid(F, 1) - F.top[1]), r = size(a.F) / size(G) / z, k = (1 + (r - 1) * 0.45) / r, X = mid(a.F, 0), Y = mid(a.F, 1), y0 = wall - 13 * k0 - (G.chin[1] - mid(G, 1)) * z, x1 = mx + (X - mx) * 0.7, y1 = y0 + clamp((Y - mid(G, 1) * z - oy) * 0.34, -8, 20);
        g.setTransform(D * z * k, 0, 0, D * z * k, D * (x1 + (ox - X) * k), D * (y1 + (oy - Y) * k)); F = measure(() => bust(g, a.k, (q) => Him.watch(q, D, boss)));
      }); } catch (e) { console.warn('Cine.map: ' + Him.id + ' lost his footing', e); Him.up = false; } };
      if (!lit) Him.night = Him.night || inks(P, { ink: '#000000', deep: GLOOM, hot: '#ffffff', accent: '#ffffff', pale: '#ffffff' });
      if (o.peek) { him(ghost()); return; }
      if (o.due) { if (lit) return; const q = NIL(); q.save(); Him.night.dip(q, () => him(q), { w, h: hh, due: o.due }); q.restore(); px(q); return; }       // others measure on that one: leave it straight
      /* edge: where the light ends at the height of his eyes, in units of the sheet. reach: how far it gets away from there. from, to: which columns of the two pictures anybody will see */
      const edge = L.hx + ((near - 0.5) * 130 + smooth(0.86, 1, near) * 160) * k0, reach = zone * 0.28 + 24 + AIR, from = sun ? clamp(Math.floor((edge - reach - X0) * D), 0, w) : 0, to = sun ? clamp(Math.ceil((edge + reach - X0) * D), 0, w) : w, units = (g) => g.setTransform(D, 0, 0, D, -X0 * D, -Y0 * D), age = Him.age; let moon = Him.light ? Him.light.moon : null; Him.age = 0;
      if (!lit) {
        /* he is painted in black, white and one color between, and then the light falls on it: the moon, the gloom, and his eyes, which make their own. That is done on black and the rest is cut off again, or his outline would shine */
        const m = page('mask'); m.clearRect(0, 0, w, hh); m.save(); m.beginPath(); m.rect(from, 0, w, hh); m.clip(); Him.night.dip(m, () => him(m)); m.restore();
        const g = page('dusk'); g.clearRect(0, 0, w, hh); g.save(); g.beginPath(); g.rect(from, 0, w, hh); g.clip(); g.fillStyle = '#000000'; g.fillRect(from, 0, w - from, hh); g.drawImage(Him.mask, 0, 0);
        const fall = (how, c, path) => { g.globalCompositeOperation = how; g.fillStyle = c; g.beginPath(); path(); px(g); g.fill('evenodd'); }, all = () => { px(g); g.rect(-9, -9, w + 18, hh + 18); };
        const eyes = () => { px(g); if (F) F.eyes.forEach((e, i) => { const r = Math.max(4 * D, e[2]); if (i === MASK[Him.id] || e[0] < -r || e[0] > w + r || r > (L.side ? zone * 0.8 * D : (w - 2 * AIR * D) * 0.3)) return; g.moveTo(e[0] + r, e[1]); g.ellipse(e[0], e[1], r, r * 0.86, 0, 0, TAU); }); };
        const x = (F ? clamp(Math.min(...F.eyes.map((e) => e[0])) / D - 4, mx - 34 * k0, mx - 14 * k0) : mx - 24 * k0) + X0; moon = moon === null ? x : lerp(moon, x, 1 - Math.exp(-age * 4));
        fall('color-burn', '#5a5a5a', eyes); fall('multiply', P.hot, eyes); g.save(); g.beginPath(); all(); eyes(); g.clip('evenodd'); fall('multiply', MOON, () => { units(g); slash(g, L, moon); }); fall('multiply', TEAL, () => { all(); units(g); slash(g, L, moon); }); g.restore(); fall('lighten', NIGHT, all); g.globalCompositeOperation = 'destination-in'; g.drawImage(Him.mask, 0, 0); g.restore(); g.globalCompositeOperation = 'source-over';
        if (F && FRINGE[Him.id]) F.eyes.forEach((e, i) => { px(g); g.fillStyle = P.hot; g.beginPath(); g.ellipse(e[0], e[1] + e[2] * 0.3, e[2] * 0.62, e[2] * 0.25 * (Stage.calm || t % 3.7 > 0.13 ? 1 : 0.2), i ? -0.22 : 0.22, 0, TAU); g.fill(); });
      }
      /* by day. Cut out once: a soft edge through twenty layers of paint would show all of them */
      const rest = () => {
        if (lit || sun) { const g = page('day'); g.clearRect(0, 0, w, hh); g.save(); g.beginPath(); g.rect(0, 0, to, hh); g.clip(); him(g); g.restore(); if (sun) { g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000000'; g.beginPath(); units(g); g.rect(X0 - 40, Y0 - 40, w / D + 80, hh / D + 80); slash(g, L, edge); g.fill('evenodd'); px(g); g.globalCompositeOperation = 'source-over'; } }
        if (lit) { drop(Him.dark, Him.dusk, Him.mask); Him.dark = Him.dusk = Him.mask = null; } else [Him.dark, Him.dusk] = [Him.dusk, Him.dark];
        Him.light = { near, lit, sun, edge, moon, from, to, X0, Y0, D, w, hh, at: [o.x, o.y], there: !!F, jaw: F && [X0 + F.chin[0] / D, Y0 + F.chin[1] / D, Math.hypot(F.chin[0] - F.eyes[0][0], F.chin[1] - F.eyes[0][1]) / D / 150] };
        const far = Him.moved(L); Him.fast = far < 999 ? far / Math.max(1 / 60, age) : Math.max(30, Him.fast); [Him.trace, Him.old] = [Him.old || [], Him.trace];
      };
      /* half: there is time. Him by day has to wait for the next frame, and until then one sees both of him as they were */
      if (o.half && sun) Him.todo = rest; else rest();
    },
    /* How far did he move? Every outline has a point where it begins, and a hand that moves takes a few of them along. trace: where they are now, old: where they were in the last picture. The first few do not count: a spark that is somewhere else every
       time is not him */
    watch(g, D, fn) {
      const l = Him.trace, back = ['moveTo', 'fill'].map((k) => { const own = Object.prototype.hasOwnProperty.call(g, k), was = g[k]; let i = 0; g[k] = function (x, y) { if (k === 'fill' ? x && typeof x === 'object' : !(i++ % 3)) { const m = this.getTransform(), a = k === 'fill' ? 60 : x, b = k === 'fill' ? 60 : y; l.push((m.a * a + m.c * b + m.e) / D, (m.b * a + m.d * b + m.f) / D); } was.apply(g, arguments); }; return () => { if (own) g[k] = was; else delete g[k]; }; });
      l.length = 0; try { return fn(g); } finally { back.forEach((f) => f()); }
    },
    moved(L) {
      const a = Him.trace, b = Him.old, top = [0, 0, 0, 0, 0], W = L.hb[2] + 2 * AIR, H = L.hb[3] + 2 * AIR, on = (x, y) => x > 0 && y > 0 && x < W && y < H; if (!b || a.length !== b.length) return 999;
      for (let i = 0; i < a.length; i += 2) if (on(a[i], a[i + 1]) && on(b[i], b[i + 1])) { const d = Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]); for (let j = 0; j < 5; j++) if (d > top[j]) { top.splice(j, 0, d); top.pop(); break; } } return top[4] * L.U;
    },
    /* the wall behind him, and him in front of it, as far as one sees through the hole in the sheet. In the last hallway he is not in there but on top of the sheet (front) */
    show(g, L) {
      const q = Him.light; if (!q) return; const [x, y, w, h] = pane(L, Stage.view.dpr * L.U), P = K.palette(Him.id), turn = Stage.calm ? 0 : Him.t * 0.03, wall = (c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, rays = (c) => fan(g, L.hx, L.hy, 13, 0.12 + turn - 0.13, 0.26, L.side ? L.hb[2] + L.hb[3] : 320, c), sky = L.long ? [P.hot, CELL] : [P.deep, P.ink];        // up there it is red behind him: anything gray would look like another jacket
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (q.lit) { wall(sky[0]); rays(sky[1]); } else { wall(WALLS[0]); g.fillStyle = WALLS[1]; g.beginPath(); slash(g, L, q.moon); g.fill(); rays(NIGHT); if (q.sun) { g.save(); g.beginPath(); slash(g, L, q.edge); g.clip(); wall(sky[0]); rays(sky[1]); g.restore(); } }
      if (!L.long) Him.stand(g, L); g.restore();
    },
    /* He breathes, he sways a little, and he leans over to whatever he looks at. Three slow waves that never come to rest together. All of it bends him from the wall upwards and leaves him where he touches it: some of them end right behind it */
    stand(g, L) {
      const q = Him.light, T = Him.t, k = Stage.calm ? 0 : L.long ? 0.6 : 1, z = L.zone, b = Math.sin(T * 1.75), s = Math.sin(T * 0.83 + 1), u = Math.sin(T * 0.53 + 2.2), x = L.hx, y = L.wall - 9, c = q.w - q.from; g.save();
      g.translate(x + k * z * (0.012 * u + 0.018 * Him.lean), y); g.transform(1 + 0.004 * k * b, 0, -k * (0.013 * s + 0.007 * u + 0.022 * Him.lean), 1 + k * (0.012 * b + 0.006 * s), 0, 0); g.translate(-x, -y);
      if (L.long && q.jaw) { const j = q.jaw; quad(g, [-85, -52, 85, -52, 78, -31, 52, -6, 22, 3, -20, 3, -51, -6, -78, -31].map((v, i) => (i % 2 ? j[1] + 8 : j[0] + 4) + v * j[2]), NIGHT); }
      if (!q.there) Him.shape(g, L); else { if (!q.lit && c > 0) g.drawImage(Him.dark, q.from, 0, c, q.hh, q.X0 + q.from / q.D, q.Y0, c / q.D, q.hh / q.D); if ((q.lit || q.sun) && q.to > 0) g.drawImage(Him.day, 0, 0, q.to, q.hh, q.X0, q.Y0, q.to / q.D, q.hh / q.D); } g.restore();
    },
    /* somebody without a picture of his own: a black shape and two eyes */
    shape(g, L) {
      const S = SHAPES[Him.id]; if (!S || L.long) return; const [who, E] = S, P = K.palette(Him.id), q = Him.black && Him.black.id === Him.id ? Him.black : (Him.black = (I.seed(95200), { id: Him.id, s: blot(who, { rough: 0.8 }) })), z = L.zone / 118; g.save(); g.translate(L.hx, L.wall - 34 * z); g.scale(z, z); q.s.fill(g, P.ink); const b = Him.t % 3.7 < 0.13 ? 0.1 : 1; if (E[4]) for (const i of E[0] === E[2] ? [0] : [0, 2]) { oval(g, E[i], E[i + 1], E[4], E[4] * b, P.hot); oval(g, E[i] + E[4] * 0.2, E[i + 1] + E[4] * 0.3, E[4] * 0.42, E[4] * 0.42 * b, P.pale); } g.restore();
    },
    /* the last hallway is his tie, so his chin has to be in front of it, and it throws a hard shadow on the knot */
    front(g, L) { if (Him.light && Him.light.there) Him.stand(g, L); },
    close() { Him.me = null; if (Him.h) Him.h.free(); if (Him.night) Him.night.wash(); drop(Him.dark, Him.dusk, Him.mask, Him.day); Him.h = Him.dark = Him.dusk = Him.todo = Him.mask = Him.day = Him.light = Him.F = Him.id = Him.night = Him.old = null; Him.due = []; Him.up = false; Him.fast = Him.lean = 0; } };
  /* everything up and left of the edge of a light on him, added to a path. x: where it crosses the height of his eyes */
  const slash = (g, L, x) => { const l = L.hb[0] - 60, b = L.hb[1] + L.hb[3] + 24; g.moveTo(l, -23); for (let y = -23; y < b; y += 7) g.lineTo(x + (L.hy - y) * 0.55 + noise1(y * 0.13, 95300) * 7, y); g.lineTo(l, b); g.closePath(); };

  // ============================================================ painted once, shown often
  /* Many strokes of one color are one fill. trail() writes down what dline would have written, sub path after sub path, ray() a straight one from (x, y, width) to (x, y, width) */
  function trail(g, q) {
    const s = sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2], c: !!a[3] })), false, 3), N = normals(s, false), n = s.length; g.moveTo(s[0][0] + N[0][0] * s[0][2] * 0.5, s[0][1] + N[0][1] * s[0][2] * 0.5);
    for (let i = 1; i < n; i++) g.lineTo(s[i][0] + N[i][0] * s[i][2] * 0.5, s[i][1] + N[i][1] * s[i][2] * 0.5); for (let i = n - 1; i >= 0; i--) g.lineTo(s[i][0] - N[i][0] * s[i][2] * 0.5, s[i][1] - N[i][1] * s[i][2] * 0.5); g.closePath();
  }
  function ray(g, x0, y0, w0, x1, y1, w1) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1e-3, nx = dy / l * 0.5, ny = -dx / l * 0.5; g.moveTo(x0 + nx * w0, y0 + ny * w0);
    g.lineTo((x0 + x1) / 2 + nx * (w0 + w1) / 2, (y0 + y1) / 2 + ny * (w0 + w1) / 2); g.lineTo(x1 + nx * w1, y1 + ny * w1); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.lineTo((x0 + x1) / 2 - nx * (w0 + w1) / 2, (y0 + y1) / 2 - ny * (w0 + w1) / 2); g.lineTo(x0 - nx * w0, y0 - ny * w0); g.closePath();
  }
  const dlines = (g, list, col) => { g.fillStyle = col; g.beginPath(); list.forEach((q) => trail(g, q)); g.fill(); };
  /* n wedges from one point: the light in a room */
  const fan = (g, x, y, n, a, w, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const b = i / n * TAU + a; g.moveTo(x, y); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); g.lineTo(x + Math.cos(b + w) * r, y + Math.sin(b + w) * r); g.closePath(); } g.fill(); };
  /* the polygons of a shape as they are in this moment. One of them, moved to where it belongs, added to a path */
  const of = (s, b) => s.v[b % s.v.length], ring = (p, q, x, y) => { for (let i = 0; i < q.length; i += 2) i ? p.lineTo(q[i] + x, q[i + 1] + y) : p.moveTo(q[i] + x, q[i + 1] + y); p.closePath(); };

  /* The shelf. What does not change is painted once, as large as it is shown, and stamped from then on: once, or three times if the edges of whatever comes out of the drawing kit tremble (edges). It belongs to one plan (L) and goes with it.
       stamp(g, L, a, key, box, paint, o)   paint(g) paints it, box [x0, y0, x1, y1] is all it may touch, both in units around the middle of the room a (or around 0,0 when there is none, then for something that moves).
            o.n 1: it has no such edge · o.z how much larger than the sheet it is shown when it lies still · o.fine painted so much finer than that.
     On anything but the glass, and while the camera is close (Shelf.close), it is painted as ever: a picture would be too coarse. While somebody is looking one picture is painted in a frame (Shelf.left), and until
     its turn comes a thing is painted as ever, too. Shelf.dry is a list: nothing is painted, and what is missing goes on it as jobs */
  const edges = () => edges.n || (edges.n = blot('0,0! 9,0! 0,9!', { seed: 7 }).v.length);
  const Shelf = { dry: null, left: 0, close: false,
    of(L) { const D = Stage.view.dpr * L.U; let s = L.shelf; if (!s || s.era !== Stage.epoch || Math.abs(s.D - D) > 0.001) { Shelf.free(L); s = L.shelf = { D, era: Stage.epoch, all: new Map() }; } return s; },
    free(L) { if (L.shelf) L.shelf.all.forEach((e) => drop(...e.cv)); L.shelf = null; },
    /* the entry, with .now the picture for this frame. null: paint it yourself */
    get(L, a, key, box, paint, o = {}) {
      const s = Shelf.of(L), n = o.n || edges(), z = o.z || 1; let e = s.all.get(key); const x = a ? a.x : 0, y = a ? a.y : 0, D = s.D;
      if (!e && o.fine) { const k = D * z * o.fine, W1 = Math.ceil((box[2] - box[0]) * k), H1 = Math.ceil((box[3] - box[1]) * k); e = { cv: [], x: box[0], y: box[1], w: W1 / k, h: H1 / k, W: W1, H: H1, k }; s.all.set(key, e); }
      if (!e) { const X = Math.floor((x + box[0] * z) * D), Y = Math.floor((y + box[1] * z) * D), W1 = Math.ceil((x + box[2] * z) * D) - X, H1 = Math.ceil((y + box[3] * z) * D) - Y; e = { cv: [], x: (X / D - x) / z, y: (Y / D - y) / z, w: W1 / D / z, h: H1 / D / z, W: W1, H: H1, k: D * z }; s.all.set(key, e); }
      const bake = (b) => { if (e.cv[b] || L.shelf !== s) return; const c = canvas(e.W, e.H), q = c.getContext('2d'), keep = I.boil; I.boil = b; q.setTransform(e.k, 0, 0, e.k, -e.x * e.k, -e.y * e.k); try { paint(q); } finally { I.boil = keep; } e.cv[b] = c; };
      if (Shelf.dry) { for (let b = 0; b < n; b++) if (!e.cv[b]) { const i = b; Shelf.dry.push(() => { bake(i); }); } return null; }
      const b = n > 1 ? I.boil % n : 0; if (!e.cv[b]) { if (Shelf.left < 1) return null; Shelf.left--; bake(b); } e.now = e.cv[b]; return e;
    } };
  function stamp(g, L, a, key, box, paint, o) {
    if (!Shelf.dry && (Shelf.close || g.canvas !== Stage.canvas)) { paint(g); return; } const e = Shelf.get(L, a, key, box, paint, o); if (e) g.drawImage(e.now, e.x, e.y, e.w, e.h); else if (!Shelf.dry) paint(g);
  }
  /* what these would need for being shown, as a list of jobs: a picture each */
  const missing = (fn) => { const due = [], keep = Shelf.dry; Shelf.dry = due; try { quiet(() => fn(NIL())); } finally { Shelf.dry = keep; } return due; };

  // ============================================================ small drawings
  /* what a stop pays, in a box 30 wide. Somebody is drawing better ones: BT.Icons pay_<kind> */
  const PAY = {
    mark(g, P) { quad(g, [-11, -12, 11, -13, 12, 12, -10, 13], P.ink); quad(g, [-8.6, -9.8, 8.8, -10.6, 9.6, 9.6, -7.8, 10.6], P.pale || BONE); dline(g, [[-5.6, -6.4, 1.6], [0, 0, 4.2], [6, 7, 1.6]], BLUE); dline(g, [[6, -7, 1.6], [0.4, 0, 4], [-5, 7, 1.8]], BLUE); },
    contraband(g, P) { quad(g, [-13, -8, 12, -10, 13, 10, -11, 11], P.ink); quad(g, [-11, -6.4, 10.4, -8, 11.4, 8.4, -9.4, 9.4], P.hot); dline(g, [[-2, -9, 2.4], [0, 10, 2.4]], P.pale); dline(g, [[-12, 1, 2.4], [12, -0.6, 2.4]], P.pale); dline(g, [[-1, -8, 1.4], [-7, -14, 2.4], [-2, -12, 1.4], [-1, -8, 1], [4, -14, 2.4], [6, -10, 1.4], [0, -8, 1]], P.ink); },
    candy(g, P) { if (BT.Hud && BT.Hud.paintCandy) { g.save(); g.scale(0.36, 0.36); for (const [e, c] of [[1.16, { pale: P.ink, hot: P.ink, ink: P.ink }], [1, { pale: P.pale, hot: P.hot, ink: P.ink }]]) { g.save(); g.scale(e, e); BT.Hud.paintCandy(g, c); g.restore(); } g.restore(); return; } for (const s of [-1, 1]) { quad(g, [s * 6, 0, s * 15, -7, s * 13, 0, s * 15, 7], P.ink); quad(g, [s * 7, 0, s * 13, -4, s * 11, 0, s * 13, 4], P.hot); } oval(g, 0, 0, 9, 9, P.ink); oval(g, 0, 0, 7.4, 7.4, P.pale); g.fillStyle = P.hot; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 7.4, a, a + 0.8); g.fill(); } },
    trinket(g, P) { oval(g, 0, 0, 13.4, 13.4, P.ink); oval(g, 0, 0, 11.6, 11.6, P.pale); g.save(); g.beginPath(); g.rect(-14, 0, 28, 14); g.clip(); oval(g, 0, 0, 11.6, 11.6, P.hot); g.restore(); dline(g, [[-12, 0, 2], [0, 1, 2.6], [12, 0, 2]], P.ink); star(g, 0.6, -1.4, 6.4, P.ink); star(g, 0.6, -1.4, 4.4, P.accent); dline(g, [[-8, -4, 0.8], [-6, -7.6, 1.8], [-3, -9.4, 0.6]], P.ink); },
    trophy(g, P) { for (const s of [-1, 1]) dline(g, [[s * 7, -8, 2.4], [s * 14, -7, 3], [s * 11, 0, 2.6], [s * 5, 2, 2]], P.ink); g.fillStyle = P.ink; g.beginPath(); g.moveTo(-10, -13); g.lineTo(10, -13); g.quadraticCurveTo(9, 4, 2.6, 5); g.lineTo(3, 9); g.lineTo(8, 10); g.lineTo(8, 14); g.lineTo(-8, 14); g.lineTo(-8, 10); g.lineTo(-3, 9); g.lineTo(-2.6, 5); g.quadraticCurveTo(-9, 4, -10, -13); g.fill(); g.fillStyle = P.accent; g.beginPath(); g.moveTo(-8, -11.4); g.lineTo(8, -11.4); g.quadraticCurveTo(7, 2.4, 0, 3.4); g.quadraticCurveTo(-7, 2.4, -8, -11.4); g.fill(); dline(g, [[-5, -9, 0.8], [-4.6, -4, 2], [-2, 0, 0.6]], P.pale); quad(g, [-6, 11, 6, 11, 6, 12.6, -6, 12.6], P.accent); },
  };
  PAY.door = (g, P) => { quad(g, [-11, -15, 10, -15, 10.6, 14, -11, 14], P.ink); quad(g, [-1, -11.4, 7, -11.4, 7.4, 11, -1, 11], P.accent); quad(g, [-9, -12.6, -2.4, -9, -2.4, 15.4, -9, 11.6], P.pale || P.accent); quad(g, [-5, 0.6, -3.4, 1.2, -3.4, 5.2, -5, 4.6], P.ink); };      // only in the basement: there nobody pays anything, one gets further down
  function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - TAU / 4, q = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  /* most: the camera flies into the room, and nobody inks a bigger one on the way */
  function pay(g, kind, x, y, z, P) { if (icons('pay_' + kind)) { BT.Icons.draw(g, 'pay_' + kind, x, y, z, { palette: P === DAYS ? 'color' : P, most: 40 * Stage.view.dpr * unit() }); return; } if (!PAY[kind]) return; g.save(); g.translate(x, y); g.scale(z / 30, z / 30); PAY[kind](g, P); g.restore(); }

  /* Eddie, as much of him as fits past a door. Box 44 high, 0,0 where his nose starts */
  function eddie(g, z, P) {
    g.save(); g.scale(z / 52, z / 52); const E = eddie.q = eddie.q || (() => { I.seed(91500); const f = (s, w) => form(s, { w: w || [1.1, 2.6], shade: 0.7, rough: 0.4, step: 2 });
      return { ears: [f('-13,3! -22,-4 -21,8 -13,12!'), f('13,3! 22,-4 21,8 13,12!')], face: f('-13,-2! 13,-2! 13,8 9,18 5,26 -3,28 -8,21 -13,10'), cap: f('-15,-3! -15,-15 -8,-24 2,-26 11,-21 15,-13 15,-3!'), band: f('-17,-7! 17,-8! 18,2! -17,3!'), nose: f('0,4! 5,3 10,13 6,19 -1,18 -3,12', [0.8, 2.2]), rib: merge(...[-11, -5, 1, 7, 13].map((x) => brush(`${x},-6,1.4 ${x + 0.4},1,1.9`, { step: 2 }))),
        lid: merge(brush('-12,4,1.4 -7,2.4,3.4 -2,4.6,1.4', { step: 2 }), brush('5,3.4,1.4 9,1.6,3.4 13,3.6,1.4', { step: 2 })), bag: merge(brush('-11,10.6,.5 -7,12.6,1.5 -3,10.6,.5', { step: 2 }), brush('9,10,.5 11.4,11,1.3 13,8.6,.5', { step: 2 })), grin: brush('-7,21,.8 0,23.6,2.4 7,20.5,1', { step: 2 }), shine: brush('-9,-15,.6 -5,-20,2.6 2,-22,.6', { step: 2 }) }; })();
    E.ears.forEach((q) => q.draw(g, P.pale, P.ink)); E.face.draw(g, P.pale, P.ink); for (const [x, y] of [[-6, 7.6], [10, 7]]) { oval(g, x, y, 2, 2.3, P.ink); } E.lid.fill(g, P.ink); E.bag.fill(g, P.ink); E.nose.draw(g, P.pale, P.ink); E.grin.fill(g, P.ink); for (const [x, y] of [[-9, 17], [-6, 26], [2, 26.4], [6, 23.6], [-10, 13]]) oval(g, x, y, 0.8, 0.8, P.ink); dline(g, [[3, 23, 1.4], [12, 27, 1.2]], P.accent);
    E.cap.draw(g, P.deep, P.ink); E.shine.fill(g, P.pale); E.band.draw(g, P.hot, P.ink); E.rib.fill(g, P.ink); g.restore();
  }

  // ============================================================ rooms
  function shell(a) {
    if (a.f) return a.f; I.seed(91000 + (a.r * 5 + a.q.lane) * 40); const w = a.w / 2, h = a.h / 2, kind = a.q.kind; let i = 0; const j = (m = 2.4) => fix(noise1(a.k * 90 + i++ * 3.7, 3) * m);
    /* nobody has been in there and come out talking: its walls are a guess */
    const s = kind === 'event' ? `${-w + 5 + j()},${-h + 3 + j()} ${-w * 0.4 + j()},${-h - 1 + j()} ${w * 0.3},${-h + 2 + j()} ${w - 6 + j()},${-h + j()} ${w + j()},${j()} ${w - 4 + j()},${h - 1 + j()} ${w * 0.2},${h + j()} ${-w * 0.5},${h - 2 + j()} ${-w + 3 + j()},${h + j()} ${-w + j()},${j()}`
      : `${-w + j()},${-h + j()}! ${j() * 6},${-h + j(1.2)} ${w + j()},${-h + j()}! ${w + j(1)},${j()} ${w + j()},${h + j()}! ${j() * 6},${h + j(1.2)} ${-w + j()},${h + j()}!`;
    a.f = form(s, { w: [2.9, 1.2], shade: 0.75, rough: 0.9 }); a.thick = form(s, { w: [4.6, 3], shade: 0.75, rough: 0.9 });
    /* marks round a room that wants you to come */
    a.rays = []; const N = 16; for (let k = 0; k < N; k++) { const q = (k + 0.5) / N * TAU, c = Math.cos(q), d = Math.sin(q), e = Math.min((w + 5) / Math.max(0.001, Math.abs(c)), (h + 5) / Math.max(0.001, Math.abs(d))); a.rays.push([c * e, d * e, Math.sign(c) * Math.min(1, Math.abs(c) * e / w), Math.sign(d) * Math.min(1, Math.abs(d) * e / h), 0.7 + 0.6 * Math.abs(noise1(k * 2.3, a.k * 50))]); }
    return a.f;
  }
  /* look: 'dark' somewhere ahead · 'lit' you can go there now · 'done' you were there · 'gone' too late. o: {day: picture of whoever sits there, beat, live} */
  function room(g, L, a, look, t, o = {}) {
    const { q } = a, f = shell(a), w = a.w / 2, h = a.h / 2, high = L.side ? Math.min(a.h, a.w * 0.8) : a.h, hh = high / 2, dn = h - hh, fx = L.side ? -11 * clamp((a.w - 56) / 44) : -11, kind = q.kind, det = kind === 'detention', lit = look === 'lit', done = look === 'done', C = q.foe ? K.palette(q.foe) : DAYS, P = lit || done ? DAYS : NIGHTS, big = !!o.big, Z = { z: big ? BIG : 1 }, id = q.id + look + (big ? '+' : '');
    const wall = done ? BONE : look === 'gone' ? DEAD : lit ? (det ? HOT : q.foe ? bright(C) : SUN) : det ? CELL : kind === 'event' ? '#0a4a50' : TEAL, put = (g, key, box, paint, n) => stamp(g, L, a, id + key, box, paint, n ? { n, z: Z.z } : Z);
    g.save(); g.translate(a.x, a.y); if (o.z) g.scale(o.z, o.z);
    put(g, 'wall', [-w - 11, -h - 11, w + 11, h + 11], (g) => { if (lit) a.thick.out.fill(g, NIGHT); f.draw(g, wall, look === 'gone' ? '#27595a' : lit || done ? BONE : '#d9d2b4'); if (!lit) f.within(g, (g) => night(g, w, h, a, done)); });
    f.within(g, (g) => {
      if (lit) fan(g, q.foe ? -11 : 0, 4, 9, 0.2 + (Stage.calm ? 0 : t * 0.12), 0.3, 130, det ? CELL : q.foe ? (bright(C) === C.accent ? C.hot : C.accent) : HOT);
      if (o.under) { g.save(); g.translate(-a.x, -a.y); o.under(g); g.restore(); }
      if (kind === 'eddie') {
        /* two stalls: the doors end above the floor, and under them one sees who is in. The lock says it too */
        put(g, 'doors', [-w - 2, -h - 2, w + 6, h + 6], (g) => {
          const y1 = h - 7 - Math.max(8, hh * 0.44), y2 = h - 4; quad(g, [-w - 2, -h + 4, w * 0.3, -h + 4, w * 0.3, y2, -w - 2, y2], NIGHT); quad(g, [-w - 2, h - 9.4, w * 0.3, h - 9.4, w * 0.3, y2 + 0.6, -w - 2, y2 + 0.6], P.deep);
          for (const i of [-1, 0]) { const x = i * a.w * 0.31 - 4, k = a.w * 0.135, u = Math.min(1.6, k / 9.4);
            quad(g, [x - k, -h + 6.4, x + k, -h + 6, x + k, y1, x - k, y1 - 0.4], P.deep); dline(g, [[x - k + 1.8, -h + 9, 0.4], [x - k + 1.6, (y1 - h) / 2, 1.1], [x - k + 1.9, y1 - 2.4, 0.4]], P.pale); quad(g, [x + k + 0.9, -h + 5, x + k + 2.1, -h + 5, x + k + 2.1, h - 6, x + k + 0.9, h - 6], P.pale);
            const ly = lerp(-h, y1, 0.66), lx = x + k * 0.5; oval(g, lx, ly, 3.7 * u, 3.7 * u, NIGHT); oval(g, lx, ly, 2.9 * u, 2.9 * u, P.pale); oval(g, lx, ly, 1.9 * u, 1.9 * u, i ? P.hot : NIGHT);
            if (i) for (const s of [-1, 1]) { quad(g, [x + s * 4 * u - 1.7, y1 + 0.4, x + s * 4 * u + 1.7, y1 + 0.4, x + s * 4 * u + 1.5, h - 9, x + s * 4 * u - 1.5, h - 9], P.pale); g.save(); g.translate(x + s * 4 * u, h - 5.6 - u); g.scale(s * u, u); g.fillStyle = P.hot; g.beginPath(); g.moveTo(-2.6, 1); g.lineTo(-2.4, -3.4); g.lineTo(1.6, -3.4); g.quadraticCurveTo(5.4, -1.6, 5.4, 1); g.fill(); g.restore(); }
            else { g.fillStyle = P.pale; g.beginPath(); g.moveTo(x - 4.6 * u, y1 + 0.4); g.lineTo(x + 4.6 * u, y1 + 0.4); g.quadraticCurveTo(x + 3 * u, h - 10, x + 5.4 * u, h - 6.4); g.lineTo(x - 5.4 * u, h - 6.4); g.quadraticCurveTo(x - 3 * u, h - 10, x - 4.6 * u, y1 + 0.4); g.fill(); } }
          quad(g, [w * 0.24, -h, w + 4, -h, w + 4, h + 4, w * 0.24, h + 4], NIGHT); }, 1);
        const z = high * 0.95 / 52; g.save(); g.translate(w * 0.58, dn + hh * 0.06 + (lit ? Math.sin(t * 2.1) * 1.4 : 0)); put(g, 'eddie', [-27 * z, -32 * z, 27 * z, 34 * z], (g) => { g.save(); g.rotate(-0.09); eddie(g, high * 0.95, P); g.restore(); }); g.restore();
      }
      if (kind === 'study') { if (dn) { g.save(); g.translate(0, dn); } sleeper(g, w, hh, lit, P, t, put, h + dn); if (dn) g.restore(); }
      if (kind === 'event') { const z = Math.round(high * 1.02 / 2) * 2; g.save(); g.rotate(lit ? Math.sin(t * 2.3) * 0.07 : 0); if (lit) BT.Type.text(g, '?', 1.5, 4, z, BONE, { align: 'center' }); BT.Type.text(g, '?', -1, 2, z, lit ? NIGHT : done ? NIGHT : DUSK, { align: 'center' }); g.restore(); }
      if (q.foe && !a.boss) { const z = L.side ? Math.min(a.h * 1.2, a.w * 1.3) : a.h * 1.2, k = done ? (o.fresh ? 'day' : 'crossed') : lit ? (o.smug ? 'smug' : 'day') : 'dusk', y = h + z * 0.045 + (lit ? Math.abs(Math.sin(t * 2.4 + a.k * 9)) * -1.6 : 0); if (!shot(g, q.foe, k, fx, y, z)) stranger(g, fx, h, z / 1.2, P, a.k, t, o.live); else a.seen = true; }
      /* bars. Whoever sits there has pushed two of them apart to see you better */
      if (det) put(g, 'bars', [-w - 4, -h - 4, w + 4, h + 4], (g) => dlines(g, [[fx - high * 0.42, -high * 0.11], [fx + high * 0.42, high * 0.11], [lerp(fx + high * 0.42, w, 0.46), 1.4], [lerp(fx + high * 0.42, w, 0.86), 0], ...(w + fx > high * 0.72 ? [[lerp(fx - high * 0.42, -w, 0.62), 0]] : [])].map(([x, bow]) => [[x, -h - 3, 4.2], [x + bow, h * 0.05, 3.2], [x, h + 3, 4.2]]), NIGHT), 1);
    });
    /* what it pays, on a scrap that hangs over the edge and swings a little. fine: it is painted finer than it is shown, because it is never quite straight */
    if (q.pay && !a.boss && look !== 'gone' && !done) {
      const z = L.side ? clamp(Math.min(a.h, a.w) * 0.42, 23, 36) : clamp(a.h * 0.5, 21, 29), s = lit ? Math.sin(t * 2 + a.k * 7) * 0.08 : 0; g.save(); if (L.side) g.translate(w - z * 0.4 - 1, -h + 1); else g.translate(w - z * 0.5 - 3, -h + 2); g.rotate(0.07 + s);
      stamp(g, L, a, id + 'pay', [-z * 0.62, -5, z * 0.66, z * 1.15 + 3], (g) => { g.save(); g.fillStyle = NIGHT; g.beginPath(); ray(g, 0, -3, 1.6, 0.4, 4, 1.4); g.translate(0, z * 0.5 + 3); g.scale(z / 24, z / 24); ring(g, [-12, -12, 13, -13, 14, 13, -11, 14], 0, 0); g.fill(); quad(g, [-12.6, -13.4, 11, -14, 11.6, 10.6, -12, 11.4], lit ? BONE : DUSK); pay(g, q.pay, -0.6, -1.4, 20, P); g.restore(); }, { n: 1, z: Z.z, fine: 1.4 }); g.restore();
    }
    /* somebody in there has found a piece of the key: it hangs on a thread at the other corner, and in the light it swings and flashes */
    if (q.shard && look !== 'gone' && !done) {
      const z = (L.side ? clamp(Math.min(a.h, a.w) * 0.5, 26, 42) : clamp(a.h * 0.56, 23, 32)) * 1.1, id = ['keyJaw', 'keyRibs', 'keyBit'][Math.max(0, R.TUNING.key.from.indexOf(L.period)) % 3], s = lit && !Stage.calm ? Math.sin(t * 1.7 + 2) * 0.12 : 0; g.save(); g.translate(-w + z * 0.34, -h + 1); g.rotate(-0.1 + s);
      stamp(g, L, a, id + look + 'shard', [-z * 0.66, -5, z * 0.66, z * 1.25], (g) => { quad(g, [-0.9, -3, 0.9, -3, 0.7, z * 0.34, -0.7, z * 0.34], NIGHT); BT.Icons.draw(g, id, 0, z * 0.66, z * 0.92, { palette: 'color' }); }, { n: 1, z: Z.z, fine: 1.4 });
      if (lit && !Stage.calm) { const p = (t * 0.55 + 0.3) % 1; if (p < 0.24) { const k = Math.sin(p / 0.24 * Math.PI); BT.Paper.spark(g, z * 0.2, z * 0.5, z * 0.3 * k); } } g.restore();
    }
    g.restore();
  }
  /* what the lamp leaves of a room nobody has lit: the far side lies in the dark, and the dark is combed into the wall. Where you have been it is only a few strokes of the pen */
  function night(g, w, h, a, done) {
    I.seed(91900 + a.r * 11 + (a.q.lane || 0) * 3); if (done) { hatch(`${w * 0.2},${h}! ${w},${-h}! ${w},${h}!`, { a: -0.9, s: 5.4, w: 1.3, bow: 1.2 }).fill(g, '#c9bfa6'); return; }
    const x = w * 0.5, L = h * 2; quad(g, [x + 3, -h - 3, w + 3, -h - 3, w + 3, h + 3, x - 3, h + 3], NIGHT); feather(`${x + 5},${-h - 2} ${x + 1},0 ${x - 1},${h + 2}`, { n: Math.round(L / 4.4), len: [w * 0.1, w * 0.5], w: 5.4, dir: Math.PI + 0.08, flat: 1 }).fill(g, NIGHT); feather(`${-w - 2},${-h + 1} ${w + 2},${-h + 1}`, { n: Math.round(w / 2.8), len: [2, h * 0.34], w: 5, dir: Math.PI / 2, flat: 1 }).fill(g, NIGHT);
  }
  /* a room whose light is off, or where you have been: nothing in there moves, so all of it is one picture. more: what lies on top of it, on the sheet */
  const BIG = 1.13;      // the room you are reading leans towards you
  function shut(g, L, a, key, look, o, more) {
    const w = a.w / 2, h = a.h / 2; g.save(); g.translate(a.x, a.y); if (o.z) g.scale(o.z, o.z);
    stamp(g, L, a, a.q.id + key, [-w - 13, -h - 13, w + 13, h + 13], (g) => { g.save(); g.translate(-a.x, -a.y); room(g, L, a, look, 0, { under: o.under }); if (more) more(g); g.restore(); }, { z: o.big ? BIG : 1 }); g.restore();
  }
  /* Study Hall: one lamp, and somebody face down in the light of it */
  function sleeper(g, w, h, lit, P, t, put, up = h) {
    const x = w * 0.68, k = h / 24, lamp = (g) => { quad(g, [x - 8, -h * 0.42, x + 6, -h * 0.42, w * 1.1, h * 0.7, w * -0.1, h * 0.7], lit ? BONE : DUSK); dline(g, [[w * 0.96, h * 0.62, 3.6], [w * 0.99, -h * 0.2, 3], [x + 7, -h * 0.78, 3]], NIGHT); if (up > h) dline(g, [[x - 4, -up - 3, 2.4], [x - 5, -h * 0.5, 2.4]], NIGHT); };
    const q = sleeper.q = sleeper.q || (() => { I.seed(91700); return { shade: form('-10,9! -5,-6 3,-9 10,-5 15,8!', { w: [1, 2.4], step: 2, rough: 0.4 }), head: form('-17,13! -18,2 -12,-7 -1,-9 10,-6 15,3 14,13!', { w: [1, 2.4], step: 2, rough: 0.4 }), hair: blot('-19,8! -21,-2 -16,-9 -18,-15! -10,-13 -8,-19! -2,-13 5,-18! 6,-12 14,-12! 13,-6 18,0! 14,0 8,-4! 2,-1 -5,-5! -9,0 -14,-1! -15,6', { step: 2, rough: 0.5 }), arm: form('-34,22! -32,11 -20,8 0,12 20,8 32,12 34,22!', { w: [1.2, 3], step: 3, rough: 0.5 }), eyes: merge(brush('-10,6,.8 -7,8.4,1.9 -3.6,6.4,.8', { step: 1 }), brush('4,6,.8 7,8.4,1.9 10.4,6,.8', { step: 1 })), drool: brush('0,11,1.6 1,15,1.8 .4,19,3 .4,20,1', { step: 1 }), cuff: merge(...[-26, -21, 20, 26].map((v) => brush(`${v},10,1 ${v - 0.6},16,2 ${v + 0.4},22,1`, { step: 2 }))) }; })();
    put(g, 'lamp', [-w - 5, -up - 4, w + 14, h + 7], (g) => { lamp(g); g.save(); g.translate(x - 6, -h * 0.5); g.scale(k * 0.74, k * 0.74); g.rotate(0.12); q.shade.draw(g, lit ? HOT : '#0a4a50', NIGHT); g.restore(); quad(g, [-w - 4, h * 0.62, w + 4, h * 0.58, w + 4, h + 6, -w - 4, h + 6], NIGHT); });
    const b = lit && !Stage.calm ? Math.sin(t * 1.7) : 0, X = -w * 0.4, Y = h * 0.86 - 21 * k, desk = (g, fn) => { g.save(); g.translate(X, Y); g.scale(k, k); fn(g); g.restore(); }, box = (x0, y0, x1, y1) => [X + x0 * k, Y + y0 * k, X + x1 * k, Y + y1 * k];
    g.save(); g.translate(0, b * 0.5 * k); put(g, 'head', box(-25, -24, 23, 18), (g) => desk(g, (g) => { q.head.draw(g, P.pale, NIGHT); q.hair.fill(g, NIGHT); q.eyes.fill(g, NIGHT); })); g.restore();
    put(g, 'arm', box(-39, 3, 39, 27), (g) => desk(g, (g) => { q.arm.draw(g, lit ? HOT : '#0a4a50', NIGHT); q.cuff.fill(g, NIGHT); q.drool.fill(g, lit ? BLUE : P.pale); }));
    for (const [dx, dy, z] of [[-0.02, -0.2, 15], [0.12, -0.62, 11]]) BT.Type.text(g, 'z', w * dx, h * dy + b * 1.2 * (dx > 0 ? -1 : 1), Math.max(9, Math.round(z * k)), lit ? NIGHT : BONE);
  }
  /* the color of the light in there */
  const glow = (a) => (a.boss ? SUN : a.q.kind === 'detention' ? HOT : a.q.foe ? bright(K.palette(a.q.foe)) : SUN);
  /* somebody whose picture is not there yet: a black head and two eyes */
  function stranger(g, x, y, z, P, k, t, live) {
    const q = stranger.q = stranger.q || (() => { I.seed(91600); return blot('-20,0! -18,-10 -8,-14 -7,-17! -14,-24 -15,-36 -6,-44! -2,-41 4,-46! 8,-41 15,-36 14,-24 7,-17! 8,-14 18,-10 20,0!', { step: 2 }); })();
    g.save(); g.translate(x, y); g.scale(z / 44, z / 44); q.fill(g, NIGHT); const b = live && (t + k * 5) % 3.4 < 0.12 ? 0.1 : 1; oval(g, -5, -28, 3, 3.6 * b, P.hot); oval(g, 6, -28, 3, 3.6 * b, P.hot); oval(g, -4.4, -27, 1.2, 1.4 * b, P.pale); oval(g, 6.6, -27, 1.2, 1.4 * b, P.pale); g.restore();
  }
  /* a room nobody will go to any more. p: how much of it is scribbled */
  function scribble(g, a, p = 1, col = NIGHT) {
    const w = a.w / 2 + 2, h = a.h / 2 + 1, n = 9, q = []; for (let i = 0; i <= n; i++) { const u = i / n; q.push([lerp(-w, w * 0.86, u) + (i % 2 ? w * 0.16 : 0) + noise1(i * 1.9, a.k * 60) * 4, (i % 2 ? -h : h) * (0.86 + 0.2 * noise1(i * 2.7, a.k * 40)), 6 + 2.4 * noise1(i * 3.3, 5), 1]); }
    const m = q.length * p, k = Math.floor(m), s = q.slice(0, Math.max(1, k)); if (k < q.length && k > 0) { const f = m - k, A = q[k - 1], B = q[k]; s.push([lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)]); } if (s.length < 2) return; g.save(); g.translate(a.x, a.y); dline(g, s, col); g.restore();
  }

  // ============================================================ you, your pen and your line
  /* the kid, drawn once in four poses with a rim to stand out from anything. 0,0 between the feet, about 40 high, and the rim goes from 54 above the ground, where a spike ends when a foot is up, to 6 below it. So the picture is a
     square of 56 units with air round it, counted in whole pixels: 6 more above, 2 below, 4 on either side. Without it the middle spike was cut off, and on some phones the soles.
     hat: whoever has beaten Corrupted Eddie wears what he left behind (R.hatted). The same drawing with the hat pulled over the hair, in pictures of its own: it stands higher and hangs down behind, so they are 72 units (WIDE).
     They are only made for whoever has it */
  const Kid = { set: null, k: 0, WIDE: 72, air: (k) => 2 * Math.ceil(4 * k), low: (k) => Math.ceil(1.6 * k),
    draw(g, x, y, o = {}) {
      const p = o.pose || 'stand', set = Kid.fresh(), key = o.hat ? p + '+' : p, c = set[key] || (set[key] = Kid.cut(p, Kid.k, o.hat)), W = o.hat ? Kid.WIDE : 56, n = Math.ceil(W * Kid.k), a = Kid.air(Kid.k), z = W * (n + a) / n; g.save(); g.translate(x, y); g.scale((o.left ? -1 : 1) * (o.z || 1), (o.z || 1) * (o.sq || 1)); g.drawImage(c[I.boil % c.length], -z / 2, 6 + W * Kid.low(Kid.k) / n - z, z, z); g.restore();
    },
    cut(pose, k, hat) { return [0, 1, 2].map((b) => Kid.one(pose, k, b, hat)); },
    one(pose, k, b, hat) {
      const W = hat ? Kid.WIDE : 56, a = Kid.air(k), n = Math.ceil(W * k) + a, c = canvas(n, n), g = c.getContext('2d'), keep = I.boil; I.boil = b; g.translate(a / 2, a - Kid.low(k)); g.scale(k, k); g.translate(W / 2, W - 6); Kid.ink(g, pose, hat, b); I.boil = keep;
      const S = I.pixels(c); if (!S) return c; const A = I.alphaOf(S), ring = (r) => I.spread(A, n, Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * TAU) * r * k, Math.sin(i / 16 * TAU) * r * k])), im = new ImageData(n, n); new Uint32Array(im.data.buffer).set(I.under(S, [[ring(2.1), BONE], [ring(3.2), NIGHT]])); g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0); return c;
    },
    /* the same ahead of time, a picture at a time */
    jobs(hat) { const set = Kid.fresh(), k = Kid.k, at = (p) => (hat ? p + '+' : p); return ['stand', 'a', 'b', 'up'].filter((p) => !set[at(p)]).flatMap((p) => { const l = []; return [0, 1, 2].map((b) => () => { if (Kid.set !== set) return; l[b] = Kid.one(p, k, b, hat); if (b === 2) { if (set[at(p)]) drop(...l); else set[at(p)] = l; } }); }); },
    /* the pictures as they have to be for this glass, as far as there are any. About a megabyte: they stay */
    fresh() { const k = Kid.size(); if (!Kid.set || Math.abs(Kid.k - k) > 0.01 || Kid.era !== Stage.epoch) { Kid.free(); Kid.set = {}; Kid.k = k; Kid.era = Stage.epoch; } return Kid.set; },
    size: () => Stage.view.dpr * unit() * 1.15,
    ink(g, pose, hat, b = 0) {
      I.seed(94000); const f = (s, c, w = [1.1, 2]) => form(s, { w, shade: 0.8, rough: 0.35, step: 2 }).draw(g, c, BLUED), run = pose === 'a' ? 1 : pose === 'b' ? -1 : 0, hop = run ? -1.5 : 0;
      const leg = (x, d) => { dline(g, [[x, -11, 4.6], [x + d * 2.4, -6, 4.4], [x + d * 5, -1.6, 4]], BLUED); f(`${x + d * 5 - 3},-3! ${x + d * 5 + 2},-3.4 ${x + d * 5 + 5.4},-1 ${x + d * 5 + 5},1! ${x + d * 5 - 3},1!`, BONE, [0.8, 1.4]); };
      leg(-3, -run); leg(3, run); g.save(); g.translate(0, hop);
      f('-3,-22! -13,-22 -15,-15 -13,-8 -4,-8!', BLUE); dline(g, [[-12, -18, 1.4], [-7, -12, 1.8]], BONE); dline(g, [[-7, -18, 1.4], [-12, -12, 1.6]], BONE);
      f('-5,-23! 6,-23! 7.4,-9! -5,-9!', BONE); for (const y of [-19, -14]) dline(g, [[-5, y, 1.4], [1, y + 0.6, 2.4], [6.6, y, 1.4]], BLUE);
      if (pose === 'up') dline(g, [[5, -20, 2.6], [11, -26, 2.8], [10, -34, 3]], BLUED); else dline(g, [[5, -20, 2.6], [8 + run * 2, -15, 2.6], [6 + run * 4, -11, 2.8]], BLUED);
      const up = pose === 'up' ? -1.5 : 0; g.translate(0.6, up); f('-8,-31 -5,-39 3,-41 10,-37 11,-29 7,-23 0,-21.6 -6,-25', BONE); oval(g, 3, -31 + up, 1.3, 2, BLUED); oval(g, 8, -31 + up, 1.2, 1.9, BLUED); dline(g, [[3, -26, 0.8], [5.4, -25.4, 1.5], [8, -26.4, 0.8]], BLUED);
      blot('-10,-26! -8,-33 -4,-34 0,-37! 4,-34 11,-35! 13,-39! 9,-41! 12,-46! 5,-43! 3,-49! -1,-43! -8,-47! -7,-41! -14,-41! -10,-37! -15,-33! -10,-31!', { rough: 0.4, step: 2 }).fill(g, BLUE); if (hat) { g.translate(0, up - 2.8); Kid.hat(g, run, b); } g.restore();
    },
    /* Eddie's: green wool, a red band, the tip hanging down behind in his black, and the star on it. A size too large, so it sits down to his eyes and the hair comes out under it.
       With every step the tip flies up, and falls: that is in the two pictures of a step and costs nothing */
    hat(g, run, b) {
      const up = run > 0 ? 3.4 : run < 0 ? -1 : [0, 0.5, -0.4][b], out = run > 0 ? 1.6 : 0, w = { w: [1.1, 2.1], shade: 0.8, rough: 0.3, step: 2 }, X = -21 - out, Y = -36.2 - up;
      const cap = form(`14.4,-37! 15.4,-43 11.8,-51.6 3.2,-56 -6,-55.4 -13.8,-52.2 ${-19.6 - out},${-47.6 - up * 0.7} ${-23.4 - out},${-40.4 - up} ${-21 - out},${-35.6 - up} ${-16.8 - out * 0.6},${-38.6 - up * 0.8} -13.8,-43.4! -12.4,-37!`, w);
      cap.draw(g, TEAL, NIGHT); cap.within(g, (g) => { blot('-1,-60! -8,-51 -11,-45 -11.4,-34! -40,-34! -40,-60!', { rough: 0.3, step: 2 }).fill(g, NIGHT); dline(g, [[9.2, -40, 0.4], [8.6, -47, 1.5], [5, -54, 0.4]], NIGHT); dline(g, [[1.2, -40, 0.4], [0.6, -47, 1.5], [-1.4, -55, 0.4]], NIGHT); dline(g, [[13.2, -42.4, 0.5], [12.4, -47.6, 2], [8.6, -52, 0.4]], BONE); dline(g, [[-12, -50, 0.4], [-16.4 - out * 0.6, -46.6 - up * 0.6, 1.3], [-18.6 - out, -42.4 - up, 0.4]], TEAL); });
      form('-13.2,-33.6! -13.6,-40 -6,-41.4 1.6,-41.6 9,-41.4 16.2,-40.2 15.8,-34.4! 1.6,-32.8', w).draw(g, HOT, NIGHT); for (const x of [-9, -4, 1.2, 6.4, 11.4]) dline(g, [[x, -40.4, 0.4], [x + 0.2, -37.2, 1.5], [x + 0.1, -34.2, 0.4]], NIGHT);
      const star = (r) => { g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2 + run * 0.2, d = i % 2 ? r * 0.62 : r; g.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); } g.closePath(); g.fill(); }; g.fillStyle = NIGHT; star(6.6); g.fillStyle = SUN; star(5);
    },
    free() { if (Kid.set) Object.values(Kid.set).forEach((s) => drop(...s)); Kid.set = null; } };

  /* a ballpoint that belongs to nobody. The point is at 0,0 */
  function pen(g, L, x, y, r, sq = 0) {
    const q = pen.q = pen.q || (() => { I.seed(94200); const f = (s, w) => form(s, { w: w || [1.6, 3.6], shade: 0.9, rough: 0.5, step: 3 }); return { tip: f('0,0! 5,-13! -5,-13!', [1.4, 2.4]), cone: f('5,-13! 9,-30! -9,-30! -5,-13!'), body: f('9,-30! 10,-150! -10,-150! -9,-30!'), refill: brush('0,-34,4 .4,-90,4.4 0,-146,4'), shine: brush('-5,-36,1 -5.4,-90,3 -5,-140,1'), cap: f('11,-148! 11,-176 7,-184 -7,-184 -11,-176 -11,-148!'), clip: f('11,-172! 17,-170! 16,-128! 11,-130!'), bite: merge(brush('-9,-168,1 -5,-165,2.6 0,-168,1'), brush('-9,-174,1 -4,-171,2.4 2,-175,1')) }; })();
    g.save(); g.translate(x, y); g.rotate(r); g.scale(0.95, 0.95 * (1 - sq)); stamp(g, L, null, 'pen', [-16, -190, 22, 6], (g) => { q.tip.draw(g, BLUED, NIGHT); q.cone.draw(g, BLUE, NIGHT); q.body.draw(g, BONE, NIGHT); q.body.within(g, (g) => { q.refill.fill(g, BLUE); }); q.shine.fill(g, NIGHT); q.cap.draw(g, BLUE, NIGHT); q.bite.fill(g, BLUED); q.clip.draw(g, BLUE, NIGHT); }); g.restore();
  }
  /* where you stand in a room, and the line from one to the next: out by the upper door, along the corridor, in by the lower one */
  const spot = (a) => a.stand || (a.boss ? [W / 2, a.bottom - 4] : [a.x + a.w * 0.27, a.bottom - 3]);
  function leg(L, a, b) {
    if (L.side && L.long) { const c = L.c, k = L.k, at = (a) => [[a.x - a.side * a.w * 0.44, a.y + 5], [c + a.side * 12 * k, a.y - 1]], from = a ? [spot(a), at(a)[0], at(a)[1], [c, a.y - 16]] : [[c, L.foot - 8], [c - 1, L.base - 6]]; return from.concat(b.boss ? [[c + 1, (L.wall + 40 * k + from[from.length - 1][1]) / 2], [c, L.wall + 34 * k]] : [[c, Math.min(b.y + 22, from[from.length - 1][1] - 3)], [c + b.side * 14 * k, b.y + 5], at(b)[0], [spot(b)[0] - b.side * 14, b.bottom - 9], spot(b)]); }
    /* across you come in at the side, and walk along the front of the room, past whoever sits there, to where you stop */
    if (L.side) {
      const d = L.dir, near = (q) => q.x - d * q.w / 2, far = (q) => q.x + d * q.w / 2, into = (y) => (b.boss ? [] : [[near(b) + d * 9, lerp(y, b.bottom - 7, 0.55)], [lerp(near(b), spot(b)[0], 0.55), b.bottom - 6], spot(b)]);
      if (!a) { const q = L.doors.find((q) => q.a === b) || { y: b.y }; return [[L.x0 - d * 5, q.y], [L.x0, q.y], [near(b) + d * 2, q.y], ...into(q.y)]; } const e = a.out.find((q) => q.b === b), s = spot(a); if (!e) return [s, spot(b)];
      return [s, ...(d < 0 ? [[lerp(s[0], far(a), 0.6), a.bottom - 6]] : []), [far(a) - d * 10, lerp(s[1], e.y0, 0.7)], [far(a) - d * 2, e.y0], [e.x0 + d * 4, e.y0], [e.x1 - d * 4, e.y1], [e.x1 + d * 5, e.y1], ...into(e.y1)];
    }
    if (L.long) { const c = W / 2, from = a ? [spot(a), [a.x - a.side * a.w * 0.44, a.y + 5], [c + a.side * 12, a.y - 1], [c, a.y - 16]] : [[c, L.foot - L.yard * 0.3], [c - 1, L.base - 6]]; return from.concat(b.boss ? [[c + 1, (L.wall + 60 + from[from.length - 1][1]) / 2], [c, L.wall + 34]] : [[c, b.y + 22], [c + b.side * 14, b.y + 5], [b.x - b.side * b.w * 0.44, b.y + 4], [spot(b)[0] - b.side * 14, b.bottom - 9], spot(b)]); }
    if (!a) { const d = L.doors.find((q) => q.a === b) || { x: b.x }; return [[d.x, L.base + 5], [d.x, L.base + 1], [d.x, b.bottom + 1], [d.x + 1, b.bottom - 7], spot(b)]; }
    const e = a.out.find((q) => q.b === b); if (!e) return [spot(a), spot(b)]; const s = spot(a); return [s, [lerp(s[0], e.x0, 0.7), a.top + a.h * 0.42], [e.x0, a.top + 3], [e.x0, e.y0 - 4], [e.x1, e.y1 + 4], [e.x1, e.y1 - 5], ...(b.boss ? [] : [spot(b)])];
  }
  const track = (pts) => { const s = sample(pts.map((p) => ({ x: p[0], y: p[1], w: 0, c: false })), false, 3); let n = 0; return s.map((p, i) => { if (i) n += Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]); return [p[0] + noise1(n * 0.06, 21) * 0.9, p[1] + noise1(n * 0.06, 33) * 0.9, 3.7 + noise1(n * 0.05, 8) * 0.9, n]; }); };
  function line(g, s, to = 1e9, from = 0, col = BLUE, k = 1) { g.fillStyle = col; if (to === 1e9 && !from && k === 1 && g.canvas === Stage.canvas) { if (!s.whole) lined(s.whole = new Path2D(), s, to, from, k); g.fill(s.whole); return; } g.beginPath(); lined(g, s, to, from, k); g.fill(); }
  /* added to a path: the piece of it between from and to, with round ends */
  function lined(g, s, to, from, k) {
    const q = s.filter((p) => p[3] >= from && p[3] <= to); if (q.length < 2) return; const N = normals(q, false), n = q.length; for (let i = 0; i < n; i++) { const x = q[i][0] + N[i][0] * q[i][2] * k * 0.5, y = q[i][1] + N[i][1] * q[i][2] * k * 0.5; i ? g.lineTo(x, y) : g.moveTo(x, y); } for (let i = n - 1; i >= 0; i--) g.lineTo(q[i][0] - N[i][0] * q[i][2] * k * 0.5, q[i][1] - N[i][1] * q[i][2] * k * 0.5); g.closePath();
    for (const p of [q[n - 1], q[0]]) { const r = p[2] * k * 0.5; g.moveTo(p[0] + r, p[1]); g.ellipse(p[0], p[1], r, r, 0, 0, TAU); g.closePath(); }
  }
  const place = (s, d) => { let i = 1; while (i < s.length - 1 && s[i][3] < d) i++; const a = s[i - 1], b = s[i], f = clamp((d - a[3]) / Math.max(0.001, b[3] - a[3])); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  /* you have beaten them: one stroke of your brush, right across the picture, with the ink running out of it at the end. Bone underneath, so that it holds on black hair as well as on paper. p: how far it is drawn. It starts and ends
     outside the frame: nobody who crosses somebody out stops at the edge */
  const Swipes = new Map();
  function crossed(g, a, p) {
    if (p <= 0) return; const k = (a.r * 3 + a.q.lane) % 5, q = Swipes.get(k) || Swipes.set(k, (() => { const j = rnd(5800 + k), u = j.range(-6, 6), v = j.range(-5, 5), way = (w, e) => `${-126 - e},${-102 + u - e},${w * 0.16} ${-108},${-86 + u},${w * 0.66} ${-56},${-43 + v},${w} ${18},${10 - u * 0.5},${w * 1.1} ${74},${51 + v * 0.5},${w * 0.96} ${112},${80 + u * 0.5},${w * 0.7} ${130 + e},${97 + u * 0.5 + e},${w * 0.18}`;
      return [brush(way(41, 3), { seed: 5810 + k, rough: 1.4, step: 5 }), brush(way(25, 0), { seed: 5820 + k, rough: 1.5, step: 5, dry: 0.3, bristle: 3.4 }), brush('-98,-90,2 -52,-54,6 8,-10,5 52,20,1.4', { seed: 5830 + k, rough: 0.9, step: 5 })]; })()).get(k);
    const w = Math.min(a.w / 2 + 5, a.h * 0.92) / 124, h = (a.h / 2 + 5) / 97; g.save(); g.translate(a.x + Math.min(0, a.h * 0.92 - a.w / 2) * 0.5, a.y); g.scale(w, h); if (p < 1) { const d = -190 + 400 * p; g.beginPath(); g.moveTo(-300, -300); g.lineTo(d + 200, -300); g.lineTo(d - 200, 300); g.lineTo(-300, 300); g.closePath(); g.clip(); }
    q[0].fill(g, BONE); q[1].fill(g, BLUE); q[2].fill(g, '#3d55e0'); g.restore();
  }

  // ============================================================ the print: the sheet and everything on it that keeps still
  /* everything painted before this mark gets the edge of wet ink on paper. Letters and faces come after it, or nobody could read them */
  const WET = () => {};
  /* the building: its black parts, how crooked their edges are, and the paint that has run out at the two outer walls. Everything that is thrown for it, in this order */
  function walls(L, Q) {
    const n = L.n, occ = L.rows.slice(0, n).map((row) => { const o = Array(L.lanes).fill(null); row.forEach((q) => { o[q.lane] = L.byId[q.id]; }); return o; }), lx = (i) => M + L.lw * i, blocks = [], hairs = [], W = L.W;
    if (L.side) { const box = (x0, x1, i) => blocks.push([Math.min(x0, x1), L.ly[i] - 1, Math.max(x0, x1), L.ly[i + 1] + 1]), wide = L.pitch - Math.abs(L.ways.length ? L.ways[0].x1 - L.ways[0].x0 : 26) + 18; occ.forEach((row, r) => row.forEach((a, i) => { const x = L.x0 + L.dir * L.pitch * r; if (!a) return; box(x, x + L.dir * wide, i); if (r + 1 >= n || occ[r + 1][i]) box(x + L.dir * (wide - 4), x + L.dir * (L.pitch + 2), i); })); }
    else occ.forEach((row, r) => row.forEach((a, i) => { const y1 = L.base - r * L.pitch, y0 = y1 - 18 - L.rh; if (a) blocks.push([lx(i) - 1, y0 + 1, lx(i + 1) + 1, y1]); const up = r + 1 < n ? occ[r + 1][i] : 1; if (a && up) blocks.push([lx(i) - 1, y1 - L.pitch - 2, lx(i + 1) + 1, y0 + 4]); }));
    const bow = blocks.map(() => [Q.range(-1, 1), Q.range(-1, 1)]);
    blocks.forEach(([a, b, c, d]) => {
      if (L.side) { for (const [y, s, out] of [[b, -1, b < L.ly[0] + 9], [d, 1, d > L.ly[L.lanes] - 9]]) if (out) for (let x = a + 5; x < c - 3; x += Q.range(9, 15)) hairs.push(`${x},${y - s * 16},8 ${x + Q.range(-1, 1)},${y + s},7 ${x + Q.range(-1, 1)},${y + s * Q.range(4, 9)},2`); return; }
      for (const [x, s, out] of [[a, -1, a < 20], [c, 1, c > W - 20]]) if (out) for (let y = b + 5; y < d - 3; y += Q.range(9, 15)) hairs.push(`${x - s * 16},${y},8 ${x + s},${y + Q.range(-1, 1)},7 ${x + s * Q.range(4, 9)},${y + Q.range(-1, 1)},2`);
    });
    return { blocks, bow, hairs };
  }
  const parts = (L, run) => {
    if (L.long) return tieParts(L, run);
    const n = L.n, { cx, cy } = L, { blocks, bow, hairs } = walls(L, rnd(L.seed + 5));
    I.seed(90000); const paper = L.side ? sheetOf(L) : form(`6,${L.st + 4}! 120,${L.st + 2} 262,${L.st + 5} 383,${L.st + 3}! 385,${L.h * 0.3} 382,${L.h * 0.5} 385,${L.foot}! 250,${L.foot - 3} 130,${L.foot + 1} 5,${L.foot - 2}! 8,${L.h * 0.5} 5,${L.h * 0.25}`, { w: [0.6, 2], rough: 0.8, step: 6 }), W = L.W, on = (fn) => (g) => paper.within(g, fn);
    const worn = (g, at, a, b, up) => { const m = 11, q = []; for (let i = 0; i <= m; i++) { const u = i / m, p = lerp(a, b, u), j = noise1(i * 1.3, at | 0) * 1.3, w = 0.6 + Math.abs(noise1(i * 2.1, 7 + (at | 0))) * 2.6; q.push(up ? [at + j, p, w] : [p, at + j, w]); } brush(str(q), { rough: 1.3, step: 3 }).fill(g, BONE); };
    return [
      (g) => { paper.draw(g, BONE, NIGHT); },
      /* folded in three, and then twice more. Every other field has turned away from the lamp */
      on((g) => { g.fillStyle = SHADE; const Y = [L.st - 9, cy[0], cy[1], L.foot + 9], X = [0, cx[0], cx[1], W]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if ((r + c) % 2 === 0) g.fillRect(X[c], Y[r], X[c + 1] - X[c], Y[r + 1] - Y[r]); }),
      /* the shadow of the building, in ballpoint */
      on((g) => { g.save(); g.beginPath(); blocks.forEach(([a, b, c, d]) => g.rect(a + 5, b + 7, c - a + 1, d - b)); g.clip(); const top = L.side ? L.st : L.wall; hatch(`0,${top}! ${W},${top}! ${W},${L.foot + 10}! 0,${L.foot + 10}!`, { a: -0.8, s: 4.2, w: 1.7, bow: 1.5, seed: 90400 }).fill(g, NIGHT); g.restore(); }),
      /* the building. Everything that is not a room is black */
      on((g) => { I.seed(90100); blocks.forEach(([a, b, c, d], i) => blot(`${a},${b}! ${(a + c) / 2},${b + bow[i][0]} ${c},${b}! ${c},${d}! ${(a + c) / 2},${d + bow[i][1]} ${a},${d}!`, { rough: 1.3, step: 6 }).fill(g, NIGHT)); L.ways.forEach((e) => brush(e.q.map((p) => `${p[0]},${p[1]},${e.w + 15}`).join(' '), { rough: 1.2 }).fill(g, NIGHT)); }),
      on((g) => { I.seed(90200); hairs.forEach((q) => brush(q, { dry: 0.35, rough: 0.8, bristle: 2 }).fill(g, NIGHT)); }),
      /* creases: the ink has come off where it was folded, and where two of them cross there is a hole */
      on((g) => { I.seed(90300); cx.forEach((x) => worn(g, x, L.side ? L.st - 4 : L.wall + 30, L.foot + 5, true)); cy.forEach((y) => worn(g, y, 0, W, false)); for (const x of cx) for (const y of cy) { blot(`${x},${y - 8} ${x + 5},${y} ${x + 1},${y + 7} ${x - 6},${y + 1}`, { rough: 1.4, step: 2 }).fill(g, BONE); blot(`${x},${y - 3.6} ${x + 2.6},${y} ${x},${y + 3.2} ${x - 2.8},${y}`, { rough: 0.8, step: 2 }).fill(g, NIGHT); } }),
      /* the hole he looks through, and the wall he leans on */
      L.side ? (g) => torn(g, L) : (g) => {
        const b = L.wall + 4; hollow(g, L, b + 4);
        I.seed(90550);
        blot(`13,${b - 9}! 60,${b - 13} 130,${b - 8} 195,${b - 12} 270,${b - 8} 340,${b - 13} 377,${b - 9}! 378,${b + 25}! 13,${b + 25}!`, { rough: 1.8 }).fill(g, NIGHT);
      },
      (g) => corridors(g, L, run),
      WET,
      (g) => { BT.Type.text(g, info(L.him).boss || 'Mr. Payne', L.nx, L.ny, L.nz, bright(K.palette(L.him)), { align: 'center' }); heading(g, L); const J = jotted(run); corner(g, L, J.corner); notes(g, L, J); },
      ...L.rows.slice(0, n).map((row) => (g) => row.forEach((q) => still(g, L, run, L.byId[q.id]))),
    ];
  };
  /* across: the sheet from one edge of the glass to the other, behind the notch as well */
  const sheetOf = (L) => form(`6,${L.st + 4}! ${L.W * 0.3},${L.st + 2} ${L.W * 0.7},${L.st + 5} ${L.W - 7},${L.st + 3}! ${L.W - 5},${L.foot * 0.4} ${L.W - 8},${L.foot * 0.7} ${L.W - 5},${L.foot}! ${L.W * 0.66},${L.foot - 3} ${L.W * 0.3},${L.foot + 1} 5,${L.foot - 2}! 8,${L.foot * 0.6} 5,${L.foot * 0.3}`, { w: [0.6, 2], rough: 0.8, step: 6 });
  /* across: the hole he looks through runs off the sheet at the top and at the side, but for one corner that somebody has written on. His wall goes up along the edge of the building, and under him it is as wide as the column: that is where the note hangs */
  function torn(g, L) {
    I.seed(90500); const Q = rnd(L.seed + 11), { X, W, dir, wall, st } = L, x0 = L.dir > 0 ? L.x1 : W - L.x1, l = x0 + 15, side = dir > 0 ? L.corner[0] : W - L.corner[0], c = side - (L.short ? 44 : 56), low = L.corner[1] + (L.short ? 50 : 60), q = [];
    const n = Math.max(3, Math.round((wall + 26) / 24)); for (let i = 0; i <= n; i++) q.push([l + (i % 2 ? 15 : 1) * Q.range(0.7, 1.2), lerp(wall + 6, -26, i / n)]); q.push([c - 6, -26], [c + 7, st + 14], [c - 5, st + 30], [c + 5, low - 6], [c + 20, low + 7], [c + 42, low - 5], [c + 62, low + 6], [W + 30, low - 2], [W + 30, wall + 6]);
    const hole = blot(q.map((p) => fix(X(p[0])) + ',' + fix(p[1]) + '!').join(' '), { rough: 1.6, step: 4 }); g.save(); g.translate(3, 4); hole.fill(g, NIGHT); g.restore(); g.globalCompositeOperation = 'destination-out'; hole.fill(g, '#000'); g.globalCompositeOperation = 'source-over';
    I.seed(90550); const top = L.ly[0] - 3, b = wall; blot([[x0, top], [x0 + 15, top - 2], [x0 + 17, (top + b) / 2], [x0 + 16, b - 7], [lerp(x0, W, 0.4), b - 11], [lerp(x0, W, 0.7), b - 6], [W + 9, b - 9], [W + 9, L.foot + 9], [x0 + 12, L.foot + 9], [x0 + 1, L.foot - 5], [x0 - 1, (top + L.foot) / 2]].map((p, i) => `${fix(X(p[0]))},${fix(p[1])}${/^([24569]|11)$/.test(i) ? '' : '!'}`).join(' '), { rough: 1.8 }).fill(g, NIGHT);
  }
  /* The long hallway. He is the building: pinstripes with lights in them, a shirt, and the tie you walk up */
  function tieParts(L, run) {
    const { wall: w, base: b, foot, cx, cy, W } = L, c = L.hx, u = L.side ? L.k : 1, P = K.palette(L.him), H = b - w, on = (y) => L.tie(y); I.seed(90000);
    const paper = L.side ? sheetOf(L) : form(`6,${L.st + 4}! 120,${L.st + 2} 262,${L.st + 5} 383,${L.st + 3}! 385,${L.h * 0.3} 382,${L.h * 0.5} 385,${foot}! 250,${foot - 3} 130,${foot + 1} 5,${foot - 2}! 8,${L.h * 0.5} 5,${L.h * 0.25}`, { w: [0.6, 2], rough: 0.8, step: 6 }), Q = rnd(L.seed + 9);
    const suit = L.side ? blot(`11,${b}! 10,${w + 66 * u} 13,${w + 46 * u}! ${(c - 135 * u) * 0.5},${w + 33 * u} ${c - 135 * u},${w + 22 * u} ${c - 83 * u},${w + 10 * u} ${c - 45 * u},${w - 12 * u}! ${c + 45 * u},${w - 12 * u}! ${c + 83 * u},${w + 10 * u} ${c + 135 * u},${w + 22 * u} ${(c + 135 * u + W) * 0.5},${w + 33 * u} ${W - 13},${w + 46 * u}! ${W - 10},${w + 66 * u} ${W - 11},${b}! ${W * 0.7},${b + 2} ${W * 0.3},${b - 1}`, { rough: 1.6, step: 5 }) : blot(`12,${b}! 11,${w + 70} 14,${w + 44}! 60,${w + 24} 112,${w + 10} 150,${w - 12}! 240,${w - 12}! 278,${w + 10} 330,${w + 24} 376,${w + 44}! 379,${w + 70} 378,${b}! 300,${b + 2} 90,${b - 1}`, { rough: 1.6, step: 5 });
    const tie = form(`${c - 21 * u},${w + 20 * u}! ${c + 21 * u},${w + 20 * u}! ${c + on(w + H * 0.5)},${w + H * 0.5} ${c + 48 * u},${b - 12}! ${c + 1},${foot - 5}! ${c - 48 * u},${b - 12}! ${c - on(w + H * 0.5)},${w + H * 0.5}`, { w: [2, 5], rough: 0.9 }), knot = form(`${c - 25 * u},${w - 6 * u}! ${c + 25 * u},${w - 6 * u}! ${c + 18 * u},${w + 25 * u}! ${c - 18 * u},${w + 25 * u}!`, { w: [2, 4.6], rough: 0.7 });
    return [
      (g) => { paper.draw(g, BONE, NIGHT); },
      (g) => paper.within(g, (g) => { g.fillStyle = SHADE; const Y = [L.st - 9, cy[0], cy[1], foot + 9], X = [0, cx[0], cx[1], W]; for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) if ((r + k) % 2 === 0) g.fillRect(X[k], Y[r], X[k + 1] - X[k], Y[r + 1] - Y[r]); }),
      (g) => paper.within(g, (g) => { g.save(); g.beginPath(); g.rect(16, b - 6, W - 26, 15); g.rect(W - 14, w + 50 * u, 10, H - 40); g.clip(); hatch(`0,${w}! ${W},${w}! ${W},${foot + 10}! 0,${foot + 10}!`, { a: -0.8, s: 4.2, w: 1.7, bow: 1.5, seed: 90400 }).fill(g, NIGHT); g.restore(); }),
      (g) => hollow(g, L, w + 16 * u, u),
      (g) => paper.within(g, (g) => { suit.fill(g, NIGHT); }),
      /* pinstripes run together where he is highest, and somebody is still at work behind some of them */
      (g) => { g.save(); suit.clip(g); I.seed(90600); const far = L.side ? Math.ceil((Math.max(c, W - c) / u - 48) / 21) : 7, floors = L.side ? clamp(Math.round(H / 27), 4, 9) : 9, clear = (x, y) => !L.side || ((x - L.sx) * (L.sx + L.sw - x) < 0 || y < L.sy - 10); for (const s of [-1, 1]) for (let i = 0; i < far; i++) { const x0 = c + s * (48 + i * 21) * u, x1 = c + s * (62 + i * 31) * u; brush(`${x0},${w - 10},.5 ${lerp(x0, x1, 0.4)},${w + H * 0.4},1.4 ${lerp(x0, x1, 0.8)},${w + H * 0.8},2.2 ${x1},${b + 4},2.8`, { rough: 0.7 }).fill(g, P.deep); }
        for (const s of [-1, 1]) for (let i = 0; i < far - 1; i++) for (let r = 0; r < floors; r++) { const v = Math.pow((r + 0.5) / floors, 1.25), y = w + (26 + (L.side && i > 4 ? 26 : 0)) * u + v * (H - 34 * u - (L.side && i > 4 ? 26 * u : 0)), x = (k) => c + s * lerp(48 + k * 21, 62 + k * 31, (y - w + 10) / (H + 14)) * u, k = (0.55 + v * 0.75) * (L.side ? Math.max(0.8, u) : 1); if (Q() < 0.76 || L.all.some((a) => !a.boss && Math.abs(a.y - y) < a.h / 2 + 12 && Math.abs(a.x - x(i + 0.5)) < a.w / 2 + 12) || (Math.abs(x(i + 0.5) - c) < 92 * u && y < w + H * 0.42) || !clear(x(i + 0.5), y)) continue; const m = x(i + 0.5), q = 5.4 * k, h = 8 * k; quad(g, [m - q, y - h, m + q, y - h + 0.6, m + q, y + h, m - q + 0.4, y + h], Q() < 0.8 ? SUN : HOT); dline(g, [[m, y - h, 1.2 * k], [m, y + h, 1.4 * k]], NIGHT); if (Q() < 0.3) oval(g, m + q * 0.3, y + h * 0.35, 2 * k, 3 * k, NIGHT); }
        g.restore(); },
      /* lapels, shirt, collar */
      (g) => { I.seed(90700); const f = (q, fill, o) => form(q, Object.assign({ w: [2, 5], shade: 0.7, rough: 1 }, o)).draw(g, fill, NIGHT); f(`${c - 34 * u},${w - 6 * u}! ${c + 34 * u},${w - 6 * u}! ${c + 40 * u},${w + H * 0.2} ${c},${w + H * 0.56}! ${c - 40 * u},${w + H * 0.2}`, BONE);
        for (const s of [-1, 1]) { const X = (x) => c + s * x * u; f(`${X(40)},${w - 14 * u}! ${X(78)},${w + 2 * u}! ${X(100)},${w + H * 0.2}! ${X(76)},${w + H * 0.24}! ${X(86)},${w + H * 0.31}! ${X(8)},${w + H * 0.62}! ${X(44)},${w + H * 0.24}`, P.deep); brush(`${X(48)},${w - 2},1 ${X(58)},${w + H * 0.16},3.4 ${X(40)},${w + H * 0.36},1`, { rough: 0.6 }).fill(g, NIGHT); } },
      (g) => { tie.draw(g, P.hot, NIGHT); tie.within(g, (g) => { I.seed(90800); blot(`${c + 13 * u},${w + 10 * u}! ${c + 60 * u},${w + 10 * u}! ${c + 60 * u},${foot}! ${c + 1},${foot}! ${c + 30 * u},${b - 10} ${c + 20 * u},${w + H * 0.5}`, { rough: 1.2 }).fill(g, CELL); feather(`${c + 14 * u},${w + 24 * u} ${c + 21 * u},${w + H * 0.5} ${c + 30 * u},${b - 14}`, { n: 26, len: [5, 14], w: 4.4, dir: Math.PI + 0.1, flat: 1 }).fill(g, CELL); road(g, L, BONE); }); knot.draw(g, P.hot, NIGHT); knot.within(g, (g) => { blot(`${c + 8 * u},${w - 12 * u}! ${c + 40 * u},${w - 12 * u}! ${c + 40 * u},${w + 30 * u}! ${c + 6 * u},${w + 30 * u}!`, { rough: 1 }).fill(g, CELL); });
        for (const s of [-1, 1]) form(`${c + s * 8 * u},${w - 12 * u}! ${c + s * 50 * u},${w - 22 * u}! ${c + s * 44 * u},${w + 12 * u}! ${c + s * 22 * u},${w + 4 * u}!`, { w: [1.8, 4.4], rough: 0.8 }).draw(g, BONE, NIGHT); },
      /* creases, and the ways into his pockets */
      (g) => paper.within(g, (g) => { I.seed(90300); for (const [at, up] of [[cx[0], 1], [cx[1], 1], [cy[1], 0]]) { const m = 11, q = []; for (let i = 0; i <= m; i++) { const u = i / m, p = up ? lerp(w + 60 * (L.side ? L.k : 1), foot + 5, u) : lerp(0, W, u), j = noise1(i * 1.3, at | 0) * 1.3, k = 0.5 + Math.abs(noise1(i * 2.1, 7 + (at | 0))) * 2.2; if (!up && Math.abs(p - c) < 58 * (L.side ? L.k : 1)) { if (q.length > 1) brush(str(q), { rough: 1.3, step: 3 }).fill(g, BONE); q.length = 0; continue; } q.push(up ? [at + j, p, k] : [p, at + j, k]); } if (q.length > 1) brush(str(q), { rough: 1.3, step: 3 }).fill(g, BONE); }
        L.all.forEach((a) => { if (!a.boss) brush(`${c + a.side * (on(a.y) - 4)},${a.y + 3},15 ${lerp(c + a.side * on(a.y), a.x - a.side * a.w / 2, 0.5)},${a.y + 4},14 ${a.x - a.side * (a.w / 2 - 6)},${a.y + 3},15`, { rough: 0.9 }).fill(g, BONE); }); }),
      WET,
      (g) => { heading(g, L); },
      (g) => L.all.forEach((a) => { if (!a.boss) { seam(g, a, P.deep); still(g, L, run, a); } }),
    ];
  }
  /* the white line down the middle: it gets longer the nearer it is. from, to: only this much of it, in y */
  function road(g, L, col, from = -1e9, to = 1e9) { const u = L.side ? L.k : 1, w = L.wall + 34 * u, H = L.base - 20 - w, n = u < 0.8 ? 7 : 9, W = L.hx * 2; for (let i = 0; i < n; i++) { const a = w + H * Math.pow(i / n, 1.45), b = w + H * Math.pow((i + 0.56) / n, 1.45), k = (1.6 + 4.2 * (i / n)) * (L.side ? Math.max(0.8, u) : 1); if (b < from || a > to) continue; dline(g, [[W / 2, a, k], [W / 2 + 0.4, (a + b) / 2, k * 1.15], [W / 2, b, k * 0.9]], col); } }
  /* a pocket is sewn on */
  function seam(g, a, col) { const w = a.w / 2 + 6, h = a.h / 2 + 6; for (const [x0, y0, x1, y1] of [[-w, -h, -w, h], [-w, h, w, h], [w, h, w, -h]]) { const l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 9); for (let i = 0; i < n; i++) { const p = (i + 0.2) / n, q = (i + 0.78) / n; dline(g, [[a.x + lerp(x0, x1, p), a.y + lerp(y0, y1, p), 1.4], [a.x + lerp(x0, x1, q), a.y + lerp(y0, y1, q), 2.2]], col); } } }
  /* the hole he looks through: torn into the sheet with a wet brush. b: its lower edge */
  function hollow(g, L, b, k = 1) {
    I.seed(90500); const Q = rnd(L.seed + 11), top = L.st - 26, jag = [], N = 17; for (let i = 0; i <= N; i++) { const a = Math.PI + i / N * Math.PI, r = (i % 2 ? 1.02 : 0.84) * Q.range(0.95, 1.05), q = [L.hx + Math.cos(a) * 166 * k * r, b + 2 + Math.sin(a) * (b - top) * (0.95 + 0.5 * Math.pow(Math.sin(i / N * Math.PI), 3)) * r]; const word = L.long ? 119 : 113; if (L.side) { if (q[1] < L.st + 80) q[0] = L.dir > 0 ? Math.max(q[0], L.tx + 112 + (i % 2 ? 0 : 7)) : Math.min(q[0], L.W - L.out - 133 - (i % 2 ? 0 : 7)); jag.push(q); continue; } if (q[1] < L.st + 85 && q[0] < word) { if (jag.length && jag[jag.length - 1][0] < word) jag.push([word + 7, L.st + 88]); q[0] = word + (i % 2 ? 0 : 9); } if (q[1] < L.st + 74 && q[0] > 298) q[0] = 298 - (i % 2 ? 0 : 9); jag.push(q); }
    const hole = blot(jag.map((p) => p.map(fix).join(',') + '!').join(' '), { rough: 1.6, step: 4 }); g.save(); g.translate(3, 4); hole.fill(g, NIGHT); g.restore(); g.globalCompositeOperation = 'destination-out'; hole.fill(g, '#000'); g.globalCompositeOperation = 'source-over';
  }
  /* you, before you have gone anywhere */
  function youAreHere(g, L, x, y) { const T = words().map || {}; g.save(); g.translate(x, y); BT.Type.small(g, T.you || 'you', -34, -9, L.z, BLUE, 'right', 'Hand'); dline(g, [[-32, -8, 1.2], [-25, -10, 2.4], [-17, -8, 1.8]], BLUE); dline(g, [[-23, -14, 1], [-16.4, -8, 2.4, 1], [-23, -3, 1]], BLUE); g.restore(); }
  /* the other corner: whatever somebody thought you should know before you go up there. The arrow points at him */
  function corner(g, L, k) {
    const z = L.z, d = L.side ? L.dir : 1, [x, y] = L.corner, line = (pts) => dline(g, pts.map(([x, ...q]) => [x * d, ...q]), NIGHT); g.save(); g.translate(x, y); g.rotate(0.05); if (L.side && !L.short) g.scale(1.2, 1.2); const say = (s, dy, c = NIGHT, x = 0, k = 1) => BT.Type.small(g, s, x, dy, z * k, c, 'center', 'Hand');
    if (k === 0) { skull(g, 0, 15, 27); say('do not', 40, RED); } else if (k === 1) { say('if lost', 6); say('555-0137', 23, NIGHT, L.side ? -2 * d : 5, L.side && !L.short ? 0.9 : 1); /* the longest line: between the tear and the edge */ say('(mom)', 40); } else if (k === 2) { say('smells', 6); line([[2, 17, 1.4], [-3, 28, 2.8], [-24, 40, 2]]); line([[-14, 30, 1], [-25, 40.6, 2.8, 1], [-11, 43, 1]]); } else { const [a, b] = [['no', 'running'], ['good', 'luck'], ['bring', 'snacks']][k - 3]; say(a, 6); say(b, 23, RED); line([[-4, 33, 1.2], [-16, 41, 2.6], [-31, 43, 1.8]]); line([[-23, 35, 1], [-32, 43, 2.6, 1], [-22, 49, 1]]); } g.restore();
  }
  function skull(g, x, y, z) { const q = skull.q = skull.q || (() => { I.seed(91800); return { head: form('-10,-2 -9,-11 0,-14 9,-11 10,-2 7,4! 6,10 -6,10 -7,4!', { w: [1.4, 3], step: 2, rough: 0.5 }), bone: merge(brush('-13,6,3 0,13,2.4 13,18,3', { step: 2 }), brush('13,5,3 0,12,2.4 -13,18,3', { step: 2 })) }; })(); g.save(); g.translate(x, y); g.scale(z / 30, z / 30); q.bone.fill(g, NIGHT); q.head.draw(g, BONE, NIGHT); oval(g, -4, -3, 3, 3.4, NIGHT); oval(g, 4, -3.4, 2.6, 3, NIGHT); dline(g, [[-0.4, 1.4, 1], [0.6, 3.4, 1.6]], NIGHT); for (const v of [-3, 0, 3]) dline(g, [[v, 6, 1], [v, 9.6, 1.2]], NIGHT); g.restore(); }
  /* How long the day is, for somebody who does not count: its doors. Behind you they are crossed out, the one you are at stands open, and in the last one somebody is waiting, taller than the rest */
  function doors(g, L) {
    const n = (R.TUNING && +R.TUNING.periods) || 5, f = 60; let x = 0.5; I.seed(90650);
    for (let i = 1; i <= n; i++) {
      const last = i === n, w = last ? 20 : 12, t = f - (last ? 30 : 21), past = i < L.period, here = i === L.period, m = x + w / 2, e = t + 10;
      form(`${x},${t + 0.8}! ${x + w},${t}! ${x + w + 0.4},${f}! ${x - 0.4},${f + 0.6}!`, { w: [1.2, 2.8], rough: 0.5, step: 3 }).draw(g, past ? BONE : here && !last ? SUN : NIGHT, NIGHT);
      if (here) form(`${x + w},${t}! ${x + w + 5.4},${t - 3}! ${x + w + 5.8},${f + 4}! ${x + w},${f}!`, { w: [1, 2.4], rough: 0.4, step: 3 }).draw(g, HOT, NIGHT);
      if (past) { oval(g, x + w - 3, f - 9, 1.2, 1.4, NIGHT); dline(g, [[x - 1.6, t + 2.4, 1.6], [m, (t + f) / 2, 3.6], [x + w + 1.8, f - 2, 1.8]], BLUE); dline(g, [[x + w + 1.4, t + 1, 1.4], [m, (t + f) / 2, 3.4], [x - 1.4, f - 1, 2]], BLUE); }
      else if (last) for (const [s, c] of [[-1, BONE], [1, HOT]]) quad(g, [m + s * 7.2, e - 2.4, m + s * 1.4, e + 1.4, m + s * 2, e + 3.6, m + s * 6, e + 2.6], c);
      else if (!here) oval(g, x + w - 3.4, f - 9, 1.5, 1.7, BONE);
      x += w + (here ? 10.4 : 6);
    }
  }
  /* across there is a band for it above the building: the name, the doors of the day, and what there is to know about today */
  function banner(g, L, T) {
    const s = L.short, up = L.sort ? (s ? 10 : 12) : 0, big = s ? L.z : 23, y = L.st + (s ? 26 : Math.max(40, (L.ly[0] - L.st) * 0.5)), high = (w, z) => wrap(g, T.text, 0, 0, w, z, NIGHT, { font: 'Hand', lead: 1, draw: false });
    /* the name gives way until what stands beside it needs no more than two lines */
    let z = s ? 23 : 36, k, w1, w; do { k = s ? z / 25 : z / 26; w1 = BT.Type.width(T.name, z) + z * 0.7; w = L.tw - w1 - 98 * k - z * 0.6; z--; } while (T.text && z > 17 && high(w, big) > big * 2.3); z++;
    g.save(); g.translate(L.tx, y); g.rotate(-0.012); BT.Type.text(g, T.name, 0, -up, z, NIGHT); if (L.sort) BT.Type.small(g, L.sort, 2, s ? 9 : z * 0.5 + 7, s ? 18 : 25, RED, 'left', 'Hand'); g.save(); g.translate(w1, -46 * k); g.scale(k, k); doors(g, L); g.restore();
    if (T.text) { g.translate(L.tw - w, -high(w, big) / 2 + 1); wrap(g, T.text, 0, 0, w, big, NIGHT, { font: 'Hand', lead: 1 }); } g.restore();
  }
  const today = (L) => ((words().map || {}).period || {})[Math.min(6, L.period)] || { name: 'Period ' + L.period };
  /* upright: what there is to know about today, on the paper below the first doors */
  const about = (g, L) => { const T = today(L); if (!T.text) return; g.save(); g.translate(14, L.foot - L.yard * 0.36); g.rotate(-0.008); BT.Type.small(g, T.text, 0, 0, L.z, NIGHT, 'left', 'Hand'); g.restore(); };
  function heading(g, L) { const T = today(L); if (L.side && !L.long) return banner(g, L, T); g.save(); g.translate(!L.side ? 13 : L.dir > 0 ? L.tx : L.W - L.out - 124, L.st + 20); g.rotate(-0.07); const q = T.name.split(' '); (q.length > 2 ? [q.slice(0, -1).join(' '), q[q.length - 1]] : q).forEach((w, i) => BT.Type.text(g, w, i * 2, i * 19, 19, NIGHT)); doors(g, L); if (L.sort) [[-2, 0, BONE], [2, 0, BONE], [0, -2, BONE], [0, 2, BONE], [0, 0, RED]].forEach(([x, y, c]) => BT.Type.small(g, L.sort, 1 + x, 76 + y, Math.max(19, L.z), c, 'left', 'Hand')); g.restore(); if (T.text && L.long && L.side) {
      /* across there is a lot of paper next to him, and somebody needed all of it */
      const x0 = L.dir > 0 ? L.c + 186 * L.k : L.edge + 26, w = (L.dir > 0 ? L.W - 26 - L.edge : L.c - 186 * L.k) - x0, h = Math.min(L.wall + 14 * L.k, L.sy) - L.st - (L.short ? 22 : 44), tall = (z) => wrap(g, T.text, 0, 0, w, z, NIGHT, { font: 'Hand', lead: 0.98, draw: false }); let z = 74; while (z > 24 && (tall(z) > h || T.text.split(' ').some((q) => g.measureText(q).width > w))) z -= 2;
      g.save(); g.translate(x0 + w / 2, L.st + (L.short ? 12 : 24) + (h - tall(z)) / 2); g.rotate(-0.035); wrap(g, T.text, 0, 0, w, z, NIGHT, { font: 'Hand', lead: 0.98, align: 'center' }); g.restore();
    } else if (T.text && L.long) { g.save(); g.translate(343, L.st + 8); g.rotate(0.05); wrap(g, T.text, 0, 0, 82, L.z, NIGHT, { font: 'Hand', lead: 1, align: 'center' }); g.restore(); } else about(g, L); }
  /* What whoever drew this wanted you to know. It is chosen for the map, and not for the glass one looks at it on: always for the same upright sheet (RULER), whatever is in your hand, so that the same words and the same drawings stand
     in the same places when the phone is turned, when the map is opened again and when the day is loaded tomorrow. A glass with less room leaves some of it out (see placed), and never puts anything else there.
     -> {corner: 0..5, which of the six, notes: [{r, i: the cell, s: the words, a: how crooked, art: which of the DOODLES, -1 for none, at: how far to the side of the middle, -0.5..0.5}]} */
  const RULER = { W: 414, H: 794, safe: { top: 0, bottom: 0 } };
  /* the lines these words make, each with its width, as wrap breaks them */
  const lines = (s, w, z) => { const g = NIL(), out = []; g.font = `${z}px Hand`; const wide = (q) => g.measureText(q).width; for (const q of s.split(' ')) { const l = out[out.length - 1]; if (l && wide(l + ' ' + q) <= w) out[out.length - 1] += ' ' + q; else out.push(q); } return out.map((q) => [q, wide(q)]); }, fits = (l, w, h, z) => l.length * z <= h && l.every((q) => q[1] <= w);
  function jotted(run) {
    const L = plan(run, RULER), Q = rnd(L.seed + 5), list = (words().margins || ['smells', 'do not']).slice(), pick = () => list.splice((Q() * list.length) | 0, 1)[0] || ''; if (L.long) return { corner: -1, notes: [] }; walls(L, Q);
    return { corner: Math.floor(Q() * 6), notes: L.free.map((c) => {
      const w = c.wide[0][0], h = c.y1 - c.y0, a = Q.range(-0.06, 0.03); let s = '', l; for (let i = 0; i < 14; i++) { s = pick(); l = lines(s, w, L.z); if (fits(l, w, h - 1, L.z)) break; }
      const i = (Q() * DOODLES.length) | 0, art = h - l.length * L.z > 32 && Q() < 0.8 ? i : -1; return { r: c.r, i: c.i, s, a, art, at: art < 0 ? 0 : Q() - 0.5 };
    }) };
  }
  /* how far something w wide and h high, with its middle at x, y, runs into the black round the ways: in a narrow building the stairs cut off the corners of an empty cell */
  const hidden = (L, x, y, w, h) => Math.max(0, ...L.ways.map((e) => { let d = 1e9; for (let i = 0; i <= 10; i++) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(lerp(e.q[1][0], e.q[2][0], i / 10) - x) - w / 2), Math.max(0, Math.abs(lerp(e.q[1][1], e.q[2][1], i / 10) - y) - h / 2))); return (e.w + 15) / 2 - d; }));
  /* What of it has room on this sheet, and where. The best place is the middle of the cell, with the drawing, as wide as is comfortable (wide: [how wide, how large the letters], the best first), and every other one costs something:
     a little up or down, wider, without the drawing, and most of all under a staircase. What cannot be read anywhere is left out */
  const placed = (L, J) => J.notes.map((n) => {
    const c = L.free.find((q) => q.r === n.r && q.i === n.i), h = c && c.y1 - c.y0, x = c && (c.x0 + c.x1 - (L.fresh ? c.you : 0)) / 2; let best = null; if (!c || !n.s) return null;
    c.wide.forEach(([w, z], k) => { const l = lines(n.s, w, z), tall = l.length * z; if (!fits(l, w, h, z)) return; for (const art of n.art >= 0 && h - tall > 32 ? [n.art, -1] : [-1]) for (const dy of [0, 3, -3, 6, -6, 9, -9]) {
      const y = (c.y0 + c.y1) / 2 + dy, up = art < 0 ? 0 : 14, deep = Math.max(...l.map((q, i) => hidden(L, x, y - tall / 2 - up + (i + 0.55) * z, q[1], z * 0.8)), art < 0 ? 0 : hidden(L, x + n.at * Math.max(0, w - 50), y + tall / 2 + 4, 26, 22) - 2);
      if (deep > 2 || (dy && Math.abs(dy) > (h - tall - up * 2) / 2 + 2)) continue; const cost = Math.max(0, deep - 1) * 20 + (art < n.art ? 5 : 0) + k + Math.abs(dy) / 5; if (!best || cost < best.cost) best = Object.assign({}, n, { x, y, w, z, tall, art, cost });
    } }); return best;
  }).filter(Boolean);
  function notes(g, L, J) { placed(L, J).forEach((n) => { const some = n.art >= 0; g.save(); g.translate(n.x, n.y); g.rotate(n.a); wrap(g, n.s, 0, -n.tall / 2 - (some ? 14 : 0), n.w, n.z, NIGHT, { font: 'Hand', lead: 1, align: 'center' }); if (some) { g.translate(n.at * Math.max(0, n.w - 50), n.tall / 2 + 4); DOODLES[n.art](g); } g.restore(); }); }
  /* what you draw when nobody is coming. 0,0 is the middle, about 26 high */
  const DOODLES = [
    (g) => { dline(g, [[0, -14, 1], [0.6, -3, 1.4]], NIGHT); oval(g, 0, 2, 6, 5.4, NIGHT); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) dline(g, [[s * 4, i * 2.4 - 2, 1.6], [s * 11, i * 4 - 8, 1.8], [s * 14, i * 5 - 3, 0.7]], NIGHT); oval(g, -2, 3.4, 1.4, 1.6, BONE); oval(g, 2.4, 3.2, 1.4, 1.6, BONE); },
    (g) => { dline(g, [[-15, 1, 1], [-6, -7, 3], [6, -7, 3], [15, 0, 1]], NIGHT); dline(g, [[-15, 1, 1], [-6, 8, 2], [6, 8, 2], [15, 0, 1]], NIGHT); oval(g, 0, 0.6, 5.6, 6, NIGHT); oval(g, 2, -1.6, 1.8, 1.8, BONE); for (const x of [-10, -3, 4, 11]) dline(g, [[x, -8 - (x > -8 && x < 8 ? 2 : 0), 1.6], [x * 1.12, -13 - (x > -8 && x < 8 ? 2 : 0), 0.7]], NIGHT); },
    (g) => { const f = form('-9,12! -10,-4 -5,-12 4,-12 10,-4 9,12! 5,8 2,12! -2,8 -5,12!', { seed: 91860, w: [1.2, 3], step: 2 }); f.draw(g, BONE, NIGHT); oval(g, -3.4, -3, 1.6, 2.6, NIGHT); oval(g, 3.4, -3.4, 1.6, 2.6, NIGHT); oval(g, 0.4, 3.4, 1.8, 2.4, NIGHT); },
    (g) => { dline(g, [[-15, 9, 1.4], [-8, 0, 3], [2, -2, 3], [12, -9, 2]], NIGHT); dline(g, [[3, -13, 1.4], [13, -10, 3.4, 1], [9, 0, 1.4]], NIGHT); },
    (g) => { form('-15,-2! 15,-11! 2,11! -1,2!', { seed: 91870, w: [1.2, 2.8], step: 2 }).draw(g, BONE, NIGHT); dline(g, [[-1, 2, 1.4], [15, -11, 1]], NIGHT); dline(g, [[-10, 9, 0.8], [-15, 12, 1.6], [-21, 11, 0.8]], NIGHT); },
    (g) => { for (const [x, y, r] of [[-8, 5, 0.3], [2, 0, 0.1], [12, -5, 0.3]]) { g.save(); g.translate(x, y); g.rotate(r); oval(g, 0, 0, 2.6, 4, NIGHT); oval(g, -0.6, 6, 2, 2, NIGHT); g.restore(); } },
  ];
  function corridors(g, L, run) { const live = reach([...ways(L, run), ...(here(L, run) ? [here(L, run)] : [])]), old = new Set((run.trail || []).map((id) => L.byId[id])); L.ways.forEach((e) => { const on = live.has(e.a) && live.has(e.b) ? 1 : old.has(e.a) && old.has(e.b) ? 1 : 0; hall(g, L, e, on ? BONE : DEAD); }); L.doors.forEach((d) => { const on = run.at === null || run.at === undefined || (run.trail || [])[0] === d.a.q.id; dline(g, L.side ? [[d.x - L.dir * 7, d.y, 13], [d.a.x - L.dir * (d.a.w / 2 - 6), d.y, 13]] : [[d.x, d.y + 7, 13], [d.x, d.a.bottom - 6, 13]], on ? BONE : DEAD); }); }
  function hall(g, L, e, col) {
    way1(L, e).fill(g, col); const st = stairs(e); if (st) { g.fillStyle = NIGHT; g.fill(st); }
  }
  const way1 = (L, e) => { if (!e.s) { I.seed(92000 + e.i * 3); e.s = brush(e.q.map((p) => `${fix(p[0])},${fix(p[1])},${fix(e.w)}!`).join(' '), { rough: 0.9 }); } return e.s; };
  /* the way from where you are into a room that is lit: its light falls on k of it, and the edge of that leans a little to one side. A picture, cut in strips that end a pixel lower each */
  function lead(g, L, at, a, k) {
    const e = at && at.out.find((q) => q.b === a); if (!e) return; if (L.side) return beam(g, L, e, glow(a), k); const c = glow(a), y = lerp(e.y1, e.y0, k), dx = e.x1 - e.x0 > 0 ? 7 : -7, x0 = Math.min(e.x0, e.x1) - e.w, x1 = Math.max(e.x0, e.x1) + e.w, top = e.y1 - 8, paint = (g) => hall(g, L, e, c);
    const p = Shelf.dry || (!Shelf.close && g.canvas === Stage.canvas) ? Shelf.get(L, null, 'way' + e.i, [x0, top, x1, e.y0 + 9], (g) => { g.beginPath(); g.rect(x0 - 1, top, x1 - x0 + 2, 999); g.clip(); paint(g); }) : null; if (Shelf.dry) return;
    if (!p) { g.save(); g.beginPath(); g.moveTo(0, top); g.lineTo(W, top); g.lineTo(W, y + dx); g.lineTo(0, y - dx); g.clip(); paint(g); g.restore(); return; }
    const n = Math.abs(e.x1 - e.x0) > 14 ? Math.max(1, Math.round((x1 - x0) / 12)) : 1; for (let i = 0; i < n; i++) { const X0 = Math.round(p.W * i / n), X1 = Math.round(p.W * (i + 1) / n), h = clamp(Math.round((y + dx * ((p.x + (X0 + X1) / 2 / p.k) / W * 2 - 1) - p.y) * p.k), 0, p.H); if (h > 0) g.drawImage(p.now, X0, 0, X1 - X0, h, p.x + X0 / p.k, p.y, (X1 - X0) / p.k, h / p.k); }
  }
  /* the same across: it falls out of the door of the room and along the way towards you */
  function beam(g, L, e, c, k) {
    const x = lerp(e.x1, e.x0, k), x0 = Math.min(e.x0, e.x1) - 9, x1 = Math.max(e.x0, e.x1) + 9, y0 = Math.min(e.y0, e.y1) - e.w, y1 = Math.max(e.y0, e.y1) + e.w, d = L.dir, n = Math.max(2, Math.round((y1 - y0) / 12)), lean = (y) => x + ((y - y0) / (y1 - y0) * 2 - 1) * 4, paint = (g) => hall(g, L, e, c);
    const p = Shelf.dry || (!Shelf.close && g.canvas === Stage.canvas) ? Shelf.get(L, null, 'way' + e.i, [x0, y0, x1, y1], paint) : null; if (Shelf.dry) return;
    if (!p) { g.save(); g.beginPath(); g.moveTo(lean(y0), y0); g.lineTo(d > 0 ? x1 : x0, y0); g.lineTo(d > 0 ? x1 : x0, y1); g.lineTo(lean(y1), y1); g.clip(); paint(g); g.restore(); return; }
    for (let i = 0; i < n; i++) { const Y0 = Math.round(p.H * i / n), Y1 = Math.round(p.H * (i + 1) / n), X = clamp(Math.round((lean(p.y + (Y0 + Y1) / 2 / p.k) - p.x) * p.k), 0, p.W), a = d > 0 ? X : 0, w = d > 0 ? p.W - X : X; if (w > 0) g.drawImage(p.now, a, Y0, w, Y1 - Y0, p.x + a / p.k, p.y + Y0 / p.k, w / p.k, (Y1 - Y0) / p.k); }
  }
  const steps = (p, e) => { if (stairs(e)) e.each.forEach((q) => trail(p, q)); };
  /* anything that is not straight is a staircase. All of its steps, in one path */
  function stairs(e) {
    if (e.st !== undefined) return e.st; const dx = e.x1 - e.x0, dy = e.y1 - e.y0, l = Math.hypot(dx, dy); e.st = null;
    if (Math.abs(e.side ? dy : dx) > 14) { const n = Math.floor(l / 5.4), nx = -dy / l, ny = dx / l, p = e.st = new Path2D(); e.each = []; for (let i = 1; i < n; i++) { const u = i / n, x = lerp(e.x0, e.x1, u), y = lerp(e.y0, e.y1, u), k = e.w * 0.34, q = [[x - nx * k, y - ny * k, 0.7], [x, y, 1.5], [x + nx * k, y + ny * k, 0.7]]; e.each.push(q); trail(p, q); } } return e.st;
  }
  const lookOf = (L, run, a, live) => ((run.trail || []).includes(a.q.id) ? 'done' : live.has(a) ? 'dark' : 'gone');
  function still(g, L, run, a) { const at = here(L, run), look = lookOf(L, run, a, reach([...ways(L, run), ...(at ? [at] : [])])); if (look === 'done') trailIn(g, L, run, a); a.seen = false; room(g, L, a, look, 0); a.late = !!a.q.foe && !a.boss && !a.seen; a.look = look; if (look === 'gone') scribble(g, a); }      // late: on the paper there is only a stranger, because nobody had a picture yet
  function trailIn() {}

  /* the window of the sheet he is seen through, in whole pixels: x, y, w, h */
  const pane = (L, D) => { const [x, y, w, h] = L.hb, a = (n) => Math.round(n * D) / D, x0 = a(x), y0 = a(y); return [x0, y0, a(x + w) - x0, a(Math.min(L.peep, y + h)) - y0]; };
  function print(run, L) {
    const D = Stage.view.dpr * L.U, p = { L, D, cv: null, done: false, key: '' };
    p.jobs = () => { const c = canvas(L.W * D, (L.foot + 12) * D), g = c.getContext('2d'); let ok = true; p.half = c; p.stop = () => { ok = false; p.half = null; drop(c); }; return parts(L, run).map((fn) => (fn === WET ? () => (ok ? I.edgeJobs(c, 0.9 * Stage.view.dpr).map((j) => () => { if (ok) j(); }) : null) : () => { if (!ok) return; g.setTransform(D, 0, 0, D, 0, 0); g.save(); fn(g); g.restore(); })).concat(() => {
      /* the edges are worn, and what one sees through them is night. That is in the picture already, everywhere but in the window he looks through: so nobody has to paint the whole glass black first while the sheet lies still */
      if (!ok) return; const [x, y, w, h] = pane(L, D).map((n) => Math.round(n * D)); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.fillStyle = NIGHT; g.beginPath(); g.rect(0, 0, c.width, c.height); g.rect(x, y, w, h); g.fill('evenodd'); g.globalCompositeOperation = 'source-over'; p.cv = c; p.done = true;
    }); };
    /* half: as far as it is printed. Only seen when every picture was lost while it lay open */
    p.draw = (g) => { const c = p.cv || p.half; if (c) g.drawImage(c, 0, 0, L.W, c.height / D); }; p.free = () => { if (p.stop) p.stop(); p.cv = null; Shelf.free(L); if (p.shots) { drop(p.shots.photo, p.shots.thin); p.shots = null; } }; return p;
  }

  // ============================================================ the slip, and what you have on you
  function slip(g, L, run, a, can, hint) {
    if (L.side) return tall(g, L, run, a, can, hint); const y = 4, h = L.slip - 10, q = a.q, V = words(), T0 = V.map || {}, stop = (V.stops || {})[q.kind] || {}, boss = q.kind === 'boss', det = q.kind === 'detention', col = boss ? BONE : NIGHT, fill = boss ? NIGHT : BONE; I.seed(93000);
    form(`9,${y + 2}! 130,${y - 1} 381,${y + 1}! 379,${y + h * 0.5} 382,${y + h}! 200,${y + h - 2} 8,${y + h + 1}!`, { w: [1.4, 4], rough: 0.8, step: 5 }).draw(g, fill, boss ? BONE : NIGHT);
    const who = people(q.foe), S = q.foe ? info(q.foe) : {}, name = q.name || (boss ? S.boss || 'Mr. Payne' : q.foe ? who.name || S.student || q.foe : stop.name || q.kind); let free = 372;
    if (q.foe) { let f = null; try { f = R.pageSpec(run, q); } catch (e) { /* no numbers yet */ } if (f) { const hp = BT.util.fmt(f.hp), b = f.bite, x = 370; BT.Type.text(g, String(b), x, y + 18, 20, col, { align: 'right' }); const bw = BT.Type.width(String(b), 20); heart(g, x - bw - 13, y + 18, 21, HOT, fill); BT.Type.text(g, hp, x - bw - 34, y + 18, 20, col, { align: 'right' }); const hw = BT.Type.width(hp, 20), x1 = x - bw - 40 - hw; quad(g, [x1 - 26, y + 12, x1, y + 11, x1, y + 24, x1 - 26, y + 25], col); quad(g, [x1 - 24, y + 14, x1 - 2, y + 13, x1 - 2, y + 22, x1 - 24, y + 23], HOT); pad(g, x1 - 50, y + 18.5, 23, f.rows, col, boss ? NIGHT : '#fffaf0'); free = x1 - 70; } }
    /* the health comes first, the name gets what that leaves: a little smaller, and if it must be on two lines */
    const room = free - 26, wide = (t) => BT.Type.width(t, z), words2 = name.split(' '), cuts = words2.slice(1).map((_, i) => [words2.slice(0, i + 1).join(' '), words2.slice(i + 1).join(' ')]).sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length)); let z = 23; while (z > 17 && wide(name) > Math.min(210, room)) z--;
    const two = wide(name) > room && cuts[0]; if (two) { z = 20; while (z > 14 && Math.max(...two.map(wide)) > room) z--; } const nw = wide(name), sub = q.foe && !two ? q.sub || S.title || 'Detention' : '', low = two ? z * 0.72 : 0, ink = boss ? bright(K.palette(q.foe)) : col; (two || [name]).forEach((t, i) => BT.Type.text(g, t, 20, y + 18 - (two ? z * 0.2 : 0) + i * z * 0.98, z, ink));
    g.font = `${L.z}px Pencil`; if (sub && 30 + nw + g.measureText(sub).width < free) BT.Type.small(g, sub, 30 + nw, y + 20, L.z, col, 'left', 'Pencil');
    const text = q.foe ? (who.trick && who.trick.short) || (S.twist && (S.twist.short || S.twist.gist)) || first(g, (S.twist && S.twist.text) || '', 350, L.z, 2) : q.text || stop.text || ''; const used = low + wrap(g, text, 20, y + 33 + low, 350, L.z, col, { lead: 1.06 }), boast = ((S.bossTitle || '').split(', ').slice(1).join(', ')), extra = can && run.excuses > 0 && /class|detention/.test(q.kind) ? (V.map || {}).note : boss ? (/\d/.test(boast) ? boast : boast ? (boast[0] + boast.slice(1).toLowerCase()).replace(/\bpta\b/i, 'PTA') : '') + (boast ? '.' : '') : q.shard && T0.shard ? T0.shard : run.rough && (run.way || []).length < 2 && q.kind === 'class' && q.row === 0 && T0.rough ? T0.rough : q.more || (q.foe ? who.who : ''); const left = Math.floor((h - 39 - 33 - used) / (L.z * 1.04) + 0.12); quip(g, L, extra, 20, y + 34 + used, 350, L.z, left, boss);
    const by = y + h - 23; if (q.pay) { pay(g, q.pay, 35, by, 30, boss ? DAYS : DAYS); const p = (V.pays || {})[q.pay]; wrap(g, q.wage || (p ? p.name : { mark: 'A new mark' }[q.pay] || q.pay), 56, by - L.z * 0.62, 150, L.z, col, {}); }
    if (!can && hint) { g.save(); g.translate(370, by + 2); g.rotate(-0.02); BT.Type.small(g, hint, 0, 0, 19, boss ? SUN : TEAL, 'right', 'Hand'); g.restore(); }
  }
  /* The same note across, where there is less room beside a line and more below it: the name, the numbers, what they do, what it pays, and the button in the corner. In the order of the other one, and with the same words */
  function tall(g, L, run, a, can, hint) {
    const w = L.sw, h = L.slip, s = L.short, q = a.q, V = words(), T0 = V.map || {}, stop = (V.stops || {})[q.kind] || {}, boss = q.kind === 'boss', col = boss ? BONE : NIGHT, fill = boss ? NIGHT : BONE, m = s ? 13 : 20, x1 = w - m, W0 = x1 - m, Z = s ? L.z : 20, lead = 1.06; I.seed(93000);
    form(`5,6! ${w * 0.33},3 ${w - 5},5! ${w - 6},${h * 0.5} ${w - 4},${h - 6}! ${w * 0.5},${h - 8} 4,${h - 5}!`, { w: [1.4, 4], rough: 0.8, step: 5 }).draw(g, fill, boss ? BONE : NIGHT);
    const who = people(q.foe), S = q.foe ? info(q.foe) : {}, name = q.name || (boss ? S.boss || 'Mr. Payne' : q.foe ? who.name || S.student || q.foe : stop.name || q.kind), ink = boss ? bright(K.palette(q.foe)) : col, wide = (t, z) => BT.Type.width(t, z), list = name.split(' '), cuts = list.slice(1).map((_, i) => [list.slice(0, i + 1).join(' '), list.slice(i + 1).join(' ')]).sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length));
    let z = s ? 23 : 30; const small = s ? 17 : 21; while (z > small && wide(name, z) > W0) z--; const two = wide(name, z) > W0 && cuts[0]; let y = 6 + (s ? 14 : 21); (two || [name]).forEach((t, i) => { if (i) y += z * 0.98; BT.Type.text(g, t, m, y, z, ink); });
    const sub = q.foe ? q.sub || S.title || 'Detention' : ''; g.font = `${Z}px Pencil`; const long = g.measureText(sub).width, x0 = m + wide(name, z) + 10; let said = !sub; if (sub && !two && x0 + long < x1) { BT.Type.small(g, sub, x0, y + 2, Z, col, 'left', 'Pencil'); said = true; }
    if (q.foe) { let f = null; try { f = R.pageSpec(run, q); } catch (e) { /* no numbers yet */ } if (f) {
      const k = s ? 20 : 25, hp = BT.util.fmt(f.hp), b = String(f.bite); y += s ? 25 : 35; let x = m; pad(g, x + k * 0.58, y + 0.5, k * 1.15, f.rows, col, boss ? NIGHT : '#fffaf0'); x += k * 1.15 + (s ? 11 : 16);
      quad(g, [x, y - k * 0.3, x + k * 1.3, y - k * 0.35, x + k * 1.3, y + k * 0.3, x, y + k * 0.35], col); quad(g, [x + 2, y - k * 0.2, x + k * 1.3 - 2, y - k * 0.25, x + k * 1.3 - 2, y + k * 0.2, x + 2, y + k * 0.25], HOT); x += k * 1.3 + 6; BT.Type.text(g, hp, x, y, k, col); x += wide(hp, k) + (s ? 10 : 16) + k * 0.5; heart(g, x, y, k * 1.05, HOT, fill); x += k * 0.5 + 5; BT.Type.text(g, b, x, y, k, col); x += wide(b, k); if (!said && x + 14 + long < x1) BT.Type.small(g, sub, x1, y + 2, Z, col, 'right', 'Pencil');
    } }
    y += s ? 14 : 21; const b = can ? goes(L, q) : hint ? null : goes(L, null), by = h - (s ? 26 : 36), gap = s ? [34, 28, 12] : [45, 38, 15], what = q.pay ? q.wage || ((V.pays || {})[q.pay] || { name: { mark: 'A new mark' }[q.pay] || q.pay }).name : ''; g.font = `${s ? 20 : 25}px Hand`; const right = b ? b.w + 10 : hint ? g.measureText(hint).width + 14 : 0; g.font = `${Z}px Pencil`; const pays = what ? (s ? 34 : 42) + g.measureText(what).width : 0, one = pays <= W0 - right, low = one ? by - (s ? 17 : 23) : by - gap[1] - gap[2];      // gap: from what it pays to the button, at most and at least, and from there up to the words
    const text = q.foe ? (who.trick && who.trick.short) || (S.twist && (S.twist.short || S.twist.gist)) || first(g, (S.twist && S.twist.text) || '', W0, Z, 3) : q.text || stop.text || '', used = wrap(g, text, m, y, W0, Z, col, { lead }), boast = ((S.bossTitle || '').split(', ').slice(1).join(', ')), extra = can && run.excuses > 0 && /class|detention/.test(q.kind) ? T0.note : boss ? (/\d/.test(boast) ? boast : boast ? (boast[0] + boast.slice(1).toLowerCase()).replace(/\bpta\b/i, 'PTA') : '') + (boast ? '.' : '') : q.shard && T0.shard ? T0.shard : run.rough && (run.way || []).length < 2 && q.kind === 'class' && q.row === 0 && T0.rough ? T0.rough : q.more || (q.foe ? who.who : '');
    const left = Math.floor((low - y - used - 1) / (Z * 1.04) + 0.12), end = y + used + quip(g, L, extra, m, y + used + 1, W0, Z, left, boss), py = one ? by : Math.max(by - gap[0], Math.min(by - gap[1] + (s ? 4 : 0), end + gap[2] + (s ? 4 : 0)));
    if (what) { const k = s ? 28 : 36, near = !one && py > by - gap[1] - 1 ? 7 : 0, m1 = one && b && L.dir < 0 ? m + b.w + 2 : m; pay(g, q.pay, m1 + k / 2 - 2, py + near / 4, k - near, DAYS); wrap(g, what, m1 + k + 5, py - Z * 0.62, W0 - k - 5, Z, col, {}); }
    if (!can && hint) { g.save(); g.translate(x1 - 1, by + 2); g.rotate(-0.02); BT.Type.small(g, hint, 0, 0, s ? 20 : 25, boss ? SUN : TEAL, 'right', 'Hand'); g.restore(); }
  }
  /* how big the page of this fight is: a small one with as many squares */
  function pad(g, x, y, z, n, col, paper) { const h = z / 2; quad(g, [x - h, y - h, x + h, y - h + 0.6, x + h - 0.4, y + h, x - h + 0.6, y + h], col); quad(g, [x - h + 2, y - h + 2, x + h - 2, y - h + 2, x + h - 2, y + h - 2, x - h + 2, y + h - 2], paper); g.fillStyle = col; const w = n > 5 ? 0.9 : 1.4; for (let i = 1; i < n; i++) { const q = -h + 2 + (z - 4) * i / n; g.fillRect(x + q - w / 2, y - h + 2, w, z - 4); g.fillRect(x - h + 2, y + q - w / 2, z - 4, w); } }
  /* the only thing on the map that starts anything: the yellow button in the corner of the note. It is painted by itself, so that it can hop. by: the middle of it, counted from the top of the note */
  const goes = (L, q) => {
    const str = q ? q.go || ((words().stops || {})[q.kind] || {}).go || 'Go' : (words().map || {}).back || 'Back to it'; let k = 18; if (L.side) { k = L.short ? 19 : 25; while (k > 15 && BT.Type.width(str, k) > L.sw - 66) k--; const w = Math.max(L.short ? 122 : 158, BT.Type.width(str, k) + (L.short ? 40 : 54)); return { str, k, w, x: L.dir > 0 ? L.sw - 9 - w : 9, by: L.slip - (L.short ? 26 : 36), high: L.short ? 56 : 78 }; }
    while (k > 15 && BT.Type.width(str, k) > 176) k--; const w = Math.max(110, BT.Type.width(str, k) + 40); return { str, k, w, x: 376 - w, by: L.slip - 29, high: 56 };
  };
  function yellow(g, L, q) { const { str, k, w, x } = goes(L, q), f = L.side ? (L.short ? 0.98 : 1.38) : lerp(0.84, 1, L.tall); I.seed(93100); brush(`${x},0,${29 * f} ${x + w * 0.26},-1,${37 * f} ${x + w * 0.72},1,${36 * f} ${x + w - 1},-1,${31 * f}`, { rough: 1.6, dry: 0.07, bristle: 3 }).fill(g, SUN); BT.Type.text(g, str, x + w * 0.48, -1, k, NIGHT, { align: 'center' }); }
  /* The joke about whoever sits there, in n lines at most, and how high it is. The same upright and across: before a sentence of it is left out it is written a little smaller, as long as one can read that */
  function quip(g, L, s, x, y, w, z, n, boss) {
    if (!s || n < 1) return 0; const o = { italic: true }, whole = (k) => first(g, s, w, k, n, o); let k = z, t = whole(k); while (t.length < s.length && k - 0.25 >= 16.1 / L.U) t = whole(k -= 0.25); if (t.length < s.length) t = whole(k = z); return t ? wrap(g, curly(t), x, y, w, k, boss ? '#c9bb9d' : '#5d4f45', { lead: 1.04, italic: true }) : 0;
  }
  /* as many whole sentences as fit into n lines */
  function first(g, s, w, z, n, o) { const list = String(s).match(/[^.!?]+[.!?]+["']?\s*/g) || [String(s)], high = (q) => wrap(g, q.trim(), 0, 0, w, z, NIGHT, Object.assign({ lead: 1, draw: false }, o)); let out = ''; for (const q of list) { if (high(out + q) > z * (n + 0.2)) break; out += q; } return (out || (o ? '' : list[0])).trim(); }
  function heart(g, x, y, z, col, bite) { const q = heart.q = heart.q || (() => { I.seed(93200); return blot('0,-6 -5,-13 -12,-10 -13,-1 -7,6 0,13! 7,6 13,-1 12,-10 5,-13', { rough: 0.6, step: 2 }); })(); g.save(); g.translate(x, y); g.scale(z / 26, z / 26); q.fill(g, col); if (bite) for (const [a, b, r] of [[13, -10, 4.6], [8, -14, 4], [15, -3.4, 4]]) oval(g, a, b, r, r, bite); g.restore(); }
  /* one strip: the menu, hearts, what you carry, what is in your pockets, candy. A tap anywhere opens your case */
  const POCKET = 303, LIFE = 50, more = (L) => L.bw - W, most = (run) => '/' + (run.heartsMax || run.hearts);
  /* what you have, and small behind it what fits: 24/30. The knickknacks begin where that ends. at: where the small one stands, k: its size, gap: how wide a place is */
  function tight(L, run, n) { const k = Math.max(16, 16.1 / L.U), at = 65 + BT.Type.width(String(run.hearts), 23), x0 = at + BT.Type.width(most(run), k) + 6; return { k, at, x0, gap: Math.min(L.side ? 54 : 1e9, (((run.pockets || []).length ? POCKET - 15 : 315) + more(L) - x0) / Math.max(1, n)) }; }
  function strip(g, L, run) {
    const m = (L.strip - L.sb) / 2 / L.bk, e = more(L), pockets = (run.pockets || []).slice(0, 2); for (const i of [-1, 0, 1]) dline(g, [[14, m + i * 7, 2.4], [24, m + i * 7 - 0.6, 3.6], [33, m + i * 7 - 1, 2]], BONE);
    let spots = []; if (R.synergies) R.synergies(run); try { spots = R.spots(run); } catch (e) { spots = (run.trinkets || []).map((id) => ({ ids: [id] })); while (spots.length < 5) spots.push(null); } const { k: small, at, x0, gap } = tight(L, run, spots.length), z = Math.min(31, gap * 0.88);
    heart(g, LIFE, m, 25, HOT); BT.Type.text(g, String(run.hearts), LIFE + 14, m, 23, BONE); BT.Type.text(g, most(run), at, m + 2.6, small, QUIET);
    spots.forEach((s, i) => { const x = x0 + gap * (i + 0.5);
      if (!s) dline(g, [[x - gap * 0.3, m + 13, 1], [x, m + 14, 2.6], [x + gap * 0.3, m + 13, 1]], TEAL);
      else if (s.gum) gum(g, x, m, z); else if (s.box && !s.taped) BT.Icons.boxed(g, s.ids[0], x, m, z, { palette: 'color' }); else { s.ids.forEach((id, j) => BT.Icons.draw(g, id, x + (s.taped ? (j ? 5.6 : -5.6) : 0), m + (s.taped ? (j ? 4.4 : -4.4) : 0), s.taped ? z * 0.8 : z, { palette: 'color' })); if (s.taped) { g.save(); g.translate(x, m); g.rotate(-0.7); quad(g, [-16, -4.4, 16, -4.8, 15, 4.4, -15.6, 4], NIGHT); const syn = BT.Type.KEYS[R.bondOf ? R.bondOf(s.ids[0], s.ids[1]) : '']; quad(g, [-15, -3.2, 15, -3.6, 14, 3.2, -14.6, 2.8], syn ? syn.tape : '#efd98f'); if (!syn) dline(g, [[-12, 0.6, 0.6], [0, -0.6, 1.2], [12, 0.4, 0.6]], '#c9a94e'); g.restore(); if (syn && BT.Paper.spark) BT.Paper.spark(g, x + 13, m - 12, 7); } } });
    pockets.forEach((id, i) => { const y = m + (pockets.length > 1 ? (i ? 11 : -11) : 0), k = pockets.length > 1 ? 21 : 27; if (icons('pocket_' + id)) BT.Icons.draw(g, 'pocket_' + id, POCKET + e, y, k, { palette: 'color' }); else pay(g, 'contraband', POCKET + e, y, k, DAYS); });
    pay(g, 'candy', 335 + e, m, 29, DAYS); let cz = 23; while (cz > 14 && 352 + BT.Type.width(String(run.candy), cz) > 385) cz--; BT.Type.text(g, String(run.candy), 352 + e, m, cz, BONE);      // whoever has saved up a hundred reads all three figures
  }
  /* only looking: one button, as wide as the strip. Across the button is in the corner of the note, and down here stands what would be there */
  function home(g, L, told) {
    if (L.side) { const m = (L.strip - L.sb) / 2 / L.bk; g.translate(L.bw / 2, m + 2); g.rotate(-0.012); BT.Type.small(g, told, 0, 0, 24, SUN, 'center', 'Hand'); return; }
    const m = (L.strip - L.sb) / 2, h = Math.min(46, L.strip - L.sb - 12), y = m - h / 2; I.seed(93150); form(`14,${y + 1}! 200,${y - 1} 377,${y}! 375,${y + h}! 190,${y + h + 1} 15,${y + h - 1}!`, { w: [1.4, 4], rough: 0.7, step: 5 }).draw(g, SUN, NIGHT); BT.Type.text(g, ((words().map || {}).back) || 'Back to it', W / 2, m, 24, NIGHT, { align: 'center' }); }
  /* somebody stuck something in there */
  function gum(g, x, y, z) { const q = gum.q = gum.q || (() => { I.seed(95300); return blot('-13,4 -11,-6 -3,-10 6,-9 13,-2 12,7 4,8 6,15 1,16 0,8 -8,10', { rough: 0.8, step: 2 }); })(); g.save(); g.translate(x, y); g.scale(z / 32, z / 32); q.fill(g, '#ff8fa3'); dline(g, [[-8, -2, 1], [-3, -6, 2.6], [3, -6, 1]], BONE); dline(g, [[4, 3, 1], [8, 1, 2], [9, -2, 0.8]], '#c8506a'); g.restore(); }
  /* something baked at the size it is shown, as wide as the sheet if nobody says anything */
  const card = (L, h, draw, wide = L.W, k = 1) => {
    const D = Stage.view.dpr * L.U * k, w = Math.ceil(wide * D), hh = Math.ceil(h * D), i = card.old.findIndex((c) => c.width === w && c.height === hh), c = i < 0 ? canvas(w, hh) : card.old.splice(i, 1)[0], g = c.getContext('2d'); let gone = false;
    g.setTransform(1, 0, 0, 1, 0, 0); if (i >= 0) g.clearRect(0, 0, w, hh); g.setTransform(D, 0, 0, D, 0, 0); g.save(); draw(g); g.restore(); return { h, draw: (q, x, y) => q.drawImage(c, x, y, wide, h), free: () => { if (!gone) { gone = true; card.old.push(c); } } };
  };
  card.old = [];      // one that is put away is painted over for the next: nobody makes a canvas while a thumb is on the glass

  /* what he has to say, on strips of paper that somebody tore off in a hurry. t: seconds since he began */
  const curly = (s) => (words().curly ? words().curly(s) : s);
  function speech(L, str, told) {
    const g = NIL(), z = L.z, lines = []; g.setTransform(1, 0, 0, 1, 0, 0); g.font = `${told ? 'italic ' : ''}${z}px Pencil`; let line = ''; const all = g.measureText(curly(str)).width, beside = L.side && !L.long, most = beside ? clamp(L.tw * 0.56, 200, 330) : 300, wide = all > most ? Math.max(150, all / Math.ceil(all / most) * 1.1) : most; for (const w of curly(str).split(' ')) { const n = line ? line + ' ' + w : w; if (line && g.measureText(n).width > wide) { lines.push(line); line = w; } else line = n; } lines.push(line);
    const Q = rnd(BT.util.hash(str) % 9999), h = z * 0.76, gap = z * 1.4, y0 = beside ? Math.max(L.st + h + 8, Math.min(L.hy + L.zone * 0.14 - (lines.length - 1) * gap * 0.5, L.wall - lines.length * gap)) : L.wall + (L.long ? 34 * (L.side ? L.k : 1) : 38), past = L.long || told ? L.hx : W / 2 + BT.Type.width(info(L.him).boss || '', 22) / 2 + 15, one = lines.map((q, i) => { const w = g.measureText(q).width + 24, x = beside ? (L.dir > 0 ? L.x1 + 6 - w + Q.range(-9, 9) + (i % 2 ? 6 : 0) : L.x1 - 6 + Q.range(-9, 9) - (i % 2 ? 6 : 0)) : clamp(Math.max(L.hx - w / 2 + Q.range(-22, 22) + (i ? 8 : -8), i ? 0 : past + 30 - w), 10, L.W - 12 - w), j = (a) => fix(Q.range(-a, a)); return { q, w, x, y: y0 + i * gap, a: Q.range(-0.012, 0.012), f: form(`${j(2)},${-h + j(2)}! ${w * 0.5},${-h + j(1.4)} ${w + j(3)},${-h + j(2)}! ${w + 2 + j(2)},${h + j(1.5)}! ${w * 0.45},${h + j(1.4)} ${j(3)},${h + j(2)}!`, { w: [1.2, 4.6], shade: 0.9, rough: 0.5, seed: 95000 + i }) }; });
    const a = one[0], tx = clamp(past - a.x, 26, a.w - 20), up = L.long ? 24 : 34, tail = form(`${tx - 9},${-h + 4}! ${tx + 1},${-h - up}! ${tx + 12},${-h + 5}!`, { w: [1, 4], shade: 0.9, seed: 95090 });
    /* across he is beside it, so it points at him from the side */
    const ex = L.dir > 0 ? a.w : 0, ey = 0; if (beside) { tail.draw = (g) => { form(`${ex - L.dir * 6},${ey - 9}! ${ex + L.dir * 34},${ey - 5}! ${ex - L.dir * 6},${ey + 9}!`, { w: [1, 4], shade: 0.9, seed: 95090 }).draw(g, BONE, NIGHT); }; }
    const still = 0.17 + one.length * 0.07, box = [L.side ? Math.min(...one.map((s) => s.x)) - 50 : 0, y0 - h - up - 6, L.side ? Math.max(...one.map((s) => s.x + s.w)) + 50 : W, y0 + (one.length - 1) * gap + h + 12];
    const S = { secs: 1.2 + str.length * 0.05, talk: told ? 0 : str.length * 0.042, t: 0, draw(g, t, leave) { if (t > still && !leave) stamp(g, L, null, 'says', box, (g) => S.live(g, still, 0)); else S.live(g, t, leave); }, live(g, t, leave) { for (let pass = 0; pass < 2; pass++) one.forEach((s, i) => { const u = Stage.calm ? 1 : clamp((t - i * 0.07) / 0.16); if (u <= 0) return; const e = outBack(u); g.save(); g.translate(s.x + (1 - e) * -90, s.y - leave * leave * 150); g.rotate(s.a + (1 - e) * -0.2 - leave * 0.1 * (i % 2 ? 1 : -1)); g.scale(1, lerp(1.6, 1, u)); if (!pass) { s.f.black(g, told ? BONE : NIGHT); if (!i && !told) tail.draw(g, BONE, NIGHT); } else { s.f.inn.fill(g, told ? NIGHT : BONE); if (!i && !told && beside) { quad(g, [ex - L.dir * 8, ey - 7.4, ex + L.dir * 3, ey - 6.6, ex + L.dir * 3, ey + 5.6, ex - L.dir * 8, ey + 7.4], BONE); } else if (!i && !told) { g.fillStyle = BONE; g.beginPath(); g.moveTo(tx - 8, -h + 5); g.lineTo(tx - 5.4, -h - 3); g.lineTo(tx + 8.6, -h - 2); g.lineTo(tx + 11, -h + 6); g.fill(); } g.font = `${told ? 'italic ' : ''}${z}px Pencil`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = told ? BONE : NIGHT; g.fillText(s.q, 12, 1); } g.restore(); }); } }; return S;
  }

  // ============================================================ the show
  let ready = null;                                         // {key, L, P: the print, jobs}
  /* era 0: the same glass, whatever has happened to the pictures on it */
  const keyOf = (run, era = Stage.epoch) => [Stage.view.W, Stage.view.H, Stage.view.side ? [Stage.view.flip, Stage.view.z, Stage.view.safe.left, Stage.view.safe.right, Stage.view.safe.bottom].join('/') : '', Stage.view.safe.top, era, run.seed, run.period, run.at, (run.trail || []).length, run.map.rows.flat().map((q) => q.id + q.kind[0]).join('')].join();
  /* the last map is one long hallway: he is half there from the beginning */
  const nearly = (L, k) => (L.long ? lerp(0.5, 1, k) : k);
  /* The rooms whose light goes on when the map is open are drawn once on nothing, so that what hangs on their doors is there, and the pictures they are stamped from are painted. The same for the pen, and for
     what the note says about them: its letters are pictures as well */
  const lamps = (run, L) => [...ways(L, run).filter((a) => !a.boss).flatMap((a) => [false, true].map((big) => () => { const D = Stage.view.dpr * L.U; return missing((g) => { g.save(); g.setTransform(D, 0, 0, D, 0, 0); try { const z = big ? BIG : 1; room(g, L, a, 'lit', 0, { live: true, big, z }); lead(g, L, here(L, run), a, 1); } finally { g.restore(); } }); })), () => missing((g) => pen(g, L, 0, 0, 0)),
    ...ways(L, run).map((a) => () => { const g = NIL(), D = Stage.view.dpr * L.U; quiet(() => { g.save(); g.setTransform(D, 0, 0, D, 0, 0); try { slip(g, L, run, a, true, ''); yellow(g, L, a.q); } finally { g.restore(); } }); })];
  /* and the rooms behind you, once their faces are there */
  const behind = (run, L) => () => { const list = (run.trail || []).map((id) => L.byId[id]).filter(Boolean), old = trails(L, list); return missing((g) => list.forEach((a) => been(g, L, a, old))); };
  const trails = (L, list) => list.map((a, i) => track(leg(L, i ? list[i - 1] : null, a)));
  /* a room you have been to, with your line in it and your cross on it */
  const been = (g, L, a, old) => shut(g, L, a, 'done' + (pictured(a) ? '' : '?'), 'done', { under: (g) => old.forEach((s) => line(g, s)) }, (g) => { if (a.q.foe) crossed(g, a, 1); else tickOff(g, a, 1); });
  const pictured = (a) => { const p = a.q.foe && !a.boss && album.get(a.q.foe); return !a.q.foe || a.boss || !!(p && (p.cv || p.ready)); };
  /* Before you have gone anywhere the note is unfolded, and that takes a photograph of the open sheet: photo, and thin, the same seen through the paper */
  const shots = (run, L, P) => (here(L, run) || Stage.calm ? [] : [() => { if (!P.cv) return; Him.paint(L, Him.t, { near: nearly(L, 0), x: L.W / 2, y: L.foot, mood: 'idle', moodT: 0 }); }, () => { if (!P.cv || !Him.light) return; const D = P.D, photo = canvas(L.W * D, (L.foot + 12) * D), c = photo.getContext('2d'); c.scale(D, D); c.fillStyle = NIGHT; Him.show(c, L); P.draw(c); if (L.long) Him.front(c, L); P.shots = { photo, thin: null }; },
    () => { if (!P.shots) return; const photo = P.shots.photo, thin = P.shots.thin = canvas(photo.width / 2, photo.height / 2), b = thin.getContext('2d'); b.drawImage(photo, 0, 0, thin.width, thin.height); b.globalCompositeOperation = 'lighten'; b.fillStyle = THIN; b.fillRect(0, 0, thin.width, thin.height); }]);
  /* nobody goes on with these jobs: whoever still sits for a portrait gets up, or nobody would ever paint them again */
  const leave = (q) => { if (q) q.kin.splice(0).forEach((up) => up()); };
  function prepare(run) {
    const key = keyOf(run); if (ready && ready.key === key) return ready; const rest = ready && Him.id === run.map.boss ? ready.him : []; if (ready) { if (!ready.open) leave(ready); ready.P.free(); } const L = plan(run), P = print(run, L), at = here(L, run), from = at ? at.r : 0, foes = L.all.filter((a) => a.q.foe && !a.boss).sort((a, b) => (a.r < from) - (b.r < from) || a.r - b.r).map((a) => a.q.foe);      // the next ones first, whoever is behind you last
    const before = new Set(sitting.values()), sitters = foes.flatMap((id) => (framed(id) ? [unpack(id)] : sit(id))), kin = [...sitting.values()].filter((up) => !before.has(up));
    return (ready = { key, L, P, kin, him: rest.length ? rest : Him.jobs(run.map.boss, L, nearly(L, clamp((at ? at.r + 1 : 0) / L.n))), faces: [...Kid.jobs(R.hatted(run)), ...lamps(run, L), ...sitters, behind(run, L)], sheet: P.jobs().concat(shots(run, L, P)) });
  }
  /* one job. Ahead of time the faces come before the sheet, so that they can be printed on it. When somebody is already looking, the sheet comes first and
     whoever is late steps into his room when he is ready */
  function work(q, open) { const list = [q.him, ...(open ? [q.sheet, Him.due, q.faces] : [Him.due, q.faces, q.sheet])].find((l) => l.length); if (!list) return false; const more = list.shift()(); if (Array.isArray(more)) list.unshift(...more.filter((q) => typeof q === 'function')); return true; }
  const step = (q, ms) => { const end = performance.now() + ms; while (performance.now() < end && work(q, true)); };
  /* a tube light making up its mind */
  const flicker = (u) => (Stage.calm ? u > 0 : (u > 0 && u < 0.05) || (u > 0.13 && u < 0.19) || u > 0.27);

  /* The note, unfolded in front of you: a strip of three, then the two sides. front: a photograph of the open sheet, back: the same seen through the paper,
     because the ink has come through. u in seconds. Before there is a photograph it is a folded note that lies there */
  const OPEN = 1.16, THIN = '#dcc191', TURNED = '#e3d2ac';
  const way = (u, a, b) => { const p = clamp((u - a) / (b - a)); return p * p * (3 - 2 * p); }, tilt = (p) => Math.cos(Math.PI * (1 - p));
  /* one flap. ax 'x' or 'y': the way it turns. at: where the hinge is, len: how far it reaches when it is flat, to which side (s -1 | 1), lo hi: its extent along the hinge.
     c 1 flat and open .. 0 standing up .. -1 flat on what it was folded over. pic(c): [picture, which stretch of it lies at the hinge, which way it runs] */
  function flap(g, ax, at, len, s, lo, hi, c, pic, D) {
    const n = 14, up = Math.sqrt(1 - c * c), mid = (lo + hi) / 2, half = (hi - lo) / 2, dir = c < 0 ? -s : s, L2 = Math.abs(c) * len, [im, from, run, a0, b0] = pic, k = (u) => 1 + up * 0.17 * u, shade = up > 0.55 ? TURNED : up > 0.2 ? THIN : null;
    const P = (d, w) => (ax === 'x' ? [at + dir * d, mid + w] : [mid + w, at + dir * d]), Q = (e, col) => { const a = P(-1, -half - e), b = P(L2 + e, -half * k(1) - e), z = P(L2 + e, half * k(1) + e * 1.5), y = P(-1, half + e * 1.5); quad(g, [...a, ...b, ...z, ...y], col); };
    Q(2, NIGHT); if (L2 < 1.5) return; const q = im.width / D;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, w = half * k((u0 + u1) / 2), d0 = L2 * u0, d1 = L2 * u1 + 0.6, src = run > 0 ? from + len * u0 : from - len * u1, sl = len / n; g.save();
      if (ax === 'x') { const x0 = Math.min(at + dir * d0, at + dir * d1), flip = dir !== run; g.translate(flip ? 2 * x0 + (d1 - d0) : 0, 0); g.scale(flip ? -1 : 1, 1); g.drawImage(im, src * D, a0 * D, sl * D, (b0 - a0) * D, x0, mid - w, d1 - d0, w * 2); }
      else { const y0 = Math.min(at + dir * d0, at + dir * d1), flip = dir !== run; g.translate(0, flip ? 2 * y0 + (d1 - d0) : 0); g.scale(1, flip ? -1 : 1); g.drawImage(im, a0 * D, src * D, (b0 - a0) * D, sl * D, mid - w, y0, w * 2, d1 - d0); } g.restore();
    }
    void q; if (shade) { g.globalCompositeOperation = 'multiply'; Q(0, shade); g.globalCompositeOperation = 'source-over'; } const a = P(L2, -half * k(1)), b = P(L2 + 0.8, 0), z = P(L2, half * k(1)); dline(g, [[...a, 1.6], [...b, 3.4], [...z, 1.6]], NIGHT);
  }
  function unfold(g, L, front, back, u, outside) {
    const W = L.W, X = [0, L.cx[0], L.cx[1], W], Y = [L.st, L.cy[0], L.cy[1], L.foot + 2], D = front ? front.width / W : 1, B = back ? back.width / W : 1, land = outBack(clamp(u / 0.2), 1.3), mx = (X[1] + X[2]) / 2, my = (Y[1] + Y[2]) / 2, up = way(u, 0.26, 0.47), dn = way(u, 0.36, 0.58), lf = way(u, 0.58, 0.84), rt = way(u, 0.7, 0.98);
    g.save(); g.translate(mx, my + (1 - land) * 70 + lerp((L.h - L.strip) / 2 - my, 0, way(u, 0.2, 0.6)) * 0.5); g.rotate((1 - way(u, 0.3, 0.95)) * -0.075); const z = lerp(1.6, 1, land) * lerp(1.16, 1, way(u, 0.25, 0.7)); g.scale(z, z); g.translate(-mx, -my);
    /* what you see of a shut note is the back of its right third, the wrong way round */
    const skin = (x0, y0, x1, y1) => { quad(g, [x0 - 1.8, y0 - 1.6, x1 + 2.6, y0 - 1.6, x1 + 3, y1 + 3.2, x0 - 1.4, y1 + 3.2], NIGHT); if (!back) { g.fillStyle = BONE; g.fillRect(x0, y0, x1 - x0, y1 - y0); return; } g.save(); g.translate(x0 + x1, 0); g.scale(-1, 1); g.drawImage(back, X[2] * B, y0 * B, (X[3] - X[2]) * B, (y1 - y0) * B, x0, y0, x1 - x0, y1 - y0); g.restore(); };
    if (lf <= 0) {
      if (u < 0.26) { skin(X[1], Y[1], X[2], Y[2]); outside(g, mx, my, Y[2] - Y[1]); g.restore(); return; }
      skin(X[1], Y[1], X[2], Y[2]); if (dn >= 1) skin(X[1], Y[2], X[2], Y[3]); if (up >= 1) skin(X[1], Y[0], X[2], Y[1]);
      if (dn < 1) { const c = tilt(dn); flap(g, 'y', Y[2], Y[3] - Y[2], 1, X[1], X[2], c, [back, Y[2], 1, c > 0 ? X[2] : X[1], c > 0 ? X[2] + X[2] - X[1] : X[2]], B); } if (up < 1) { const c = tilt(up); flap(g, 'y', Y[1], Y[1] - Y[0], -1, X[1], X[2], c, [back, Y[1], -1, c > 0 ? X[2] : X[1], c > 0 ? X[2] + X[2] - X[1] : X[2]], B); }
    } else {
      g.drawImage(front, X[1] * D, 0, (X[2] - X[1]) * D, front.height, X[1], 0, X[2] - X[1], front.height / D);
      const c1 = tilt(lf), c2 = tilt(rt), left = () => flap(g, 'x', X[1], X[1], -1, Y[0], Y[3], c1, [c1 > 0 ? front : back, X[1], -1, Y[0], Y[3]], c1 > 0 ? D : B), right = () => flap(g, 'x', X[2], W - X[2], 1, Y[0], Y[3], c2, [c2 > 0 ? front : back, X[2], 1, Y[0], Y[3]], c2 > 0 ? D : B); if (c1 > 0) { left(); right(); } else { right(); left(); }
    }
    g.restore();
  }

  Cine.map = function ({ run, open, look: only, dawn } = {}) {
    if (run.deep) return Cine.down({ run, open, look: only, dawn });      // under the school there is another one (src/cine/down.js)
    let q = prepare(run), L = q.L, mode = 'wait', m = 0, haste = 1, sel = null, was = null, note = null, gone = null, bar = null, look = { x: L.hx, y: 0 }, me = null, told = '', wave = 0, to = null, path = null, moodT = 0, mood = 'idle', busy = false, voice = null, poke = 0, idle = 0, heard = {};
    let at, now, live, passed, old, done, glass = keyOf(run, 0);
    /* who is where on this sheet. Again when the phone is turned, because then it is another sheet */
    const seat = () => {
      at = here(L, run); now = ways(L, run); live = reach([...now, ...(at ? [at] : [])]); passed = (run.trail || []).map((id) => L.byId[id]).filter(Boolean); old = trails(L, passed); done = only ? passed.filter((a) => a !== at) : passed; look.y = L.foot;
      me = at ? { x: spot(at)[0], y: spot(at)[1], left: L.side && L.dir < 0 } : !L.side ? { x: 352, y: L.foot - L.yard * 0.2, left: true } : L.long ? { x: L.hx + 96 * L.k, y: L.foot - 7, left: true } : { x: L.X(L.out + L.yard * 0.5), y: L.ly[L.lanes] - 6, left: L.dir < 0 };
    }; seat();
    const T = words().map || {}, ask = () => (only ? (now.length ? T.look || 'Tap a room.' : '') : now.length > 1 ? (L.side && T.pickAcross) || T.pick || 'Pick a way up.' : (L.side && T.mercyAcross) || T.mercy || 'No other way up.'), go = (k) => { mode = k; m = 0; heard = {}; }, once = (k, ids, o) => { if (heard[k]) return; heard[k] = 1; say(ids, o); }, can = (a) => !only && now.includes(a), feel = (k) => { if (mood !== k) { mood = k; moodT = 0; } };
    /* how he looks when nobody does anything to him: pleased if you are reading about him or about a room where people have to stay. A masterpiece stands still in a fight and is somewhere else after a blink. Up there that looks as if the phone had
       stopped, so on the map she does not jump (see STILL), and smiles to herself now and then, or takes your measure */
    const mien = () => (sel && (sel.boss || (sel.q.kind === 'detention' && can(sel))) ? 'smug' : STILL[L.him] && Him.t % 7 > 4.4 ? STILL[L.him][Math.floor(Him.t / 7) % 2] : 'idle');
    const lampAt = (i) => (mode === 'idle' || mode === 'walk' || mode === 'in' ? 9 : mode === 'unfold' ? m - OPEN - 0.05 - i * 0.12 : mode === 'back' ? m - BACK - i * 0.12 : -1), fight = at && at.q.foe && !at.boss, HOLD = fight ? 0.46 : 0.04, BACK = HOLD + 0.46;
    const lay = (a) => {
      if (gone) gone.free(); gone = note; if (gone) gone.u = 0; told = !a ? ask() : only && a === at ? T.here || 'you are here' : done.includes(a) ? T.done || 'been there' : live.has(a) ? T.next || 'Then you can go here.' : T.gone || 'Too late for that one.';
      /* only looking, and across: the button in the corner is the way back, and what stood there stands on the strip */
      const back = only && L.side; note = card(L, L.slip, (g) => slip(g, L, run, a || L.boss, !!a && can(a), back ? '' : told), L.sw); note.u = 0; if (back) { if (bar) bar.free(); bar = foot(); }
      if (back || (a && can(a))) { const n = note, b = goes(L, back ? null : a.q), go = card(L, b.high, (g) => { g.translate(0, b.high / 2); yellow(g, L, back ? null : a.q); }, L.sw), free = n.free, plain = n.draw; n.free = () => { free(); go.free(); }; n.draw = (g, x, y, hop = 0) => { plain(g, x, y); go.draw(g, x + 3 * hop, y + b.by - b.high / 2 - 15 * hop); }; }
    };
    /* everything that would not be there any more if you went to a: what you give up */
    const lost = (a) => { const keep = reach([a]), way = reach([a], true); return L.all.filter((b) => live.has(b) && !b.boss && b !== at && !keep.has(b) && !way.has(b)); };

    /* For the room somebody is reading: the ways through it, from the bottom up, what is lost, and your steps to it. Worked out once. whole(n): the first n of the ways as two paths, the light in them and their stairs */
    const ribbons = () => {
      if (ribbons.of && ribbons.of.sel === sel) return ribbons.of; const up = reach([sel]), down = reach([sel], true), list = L.ways.filter((e) => (up.has(e.a) && live.has(e.a)) || (down.has(e.b) && live.has(e.a) && down.has(e.a))).sort((a, b) => a.a.r - b.a.r), kept = {}, s = can(sel) && !sel.boss ? track(leg(L, at, sel)) : null;
      return (ribbons.of = { sel, list, lost: live.has(sel) ? lost(sel) : [], steps: s, whole(n) {
        if (!n) return null; const b = I.boil % edges(), k = n * 3 + b; if (kept[k]) return kept[k]; const A = new Path2D(), B = new Path2D(); for (let i = 0; i < n; i++) { const e = list[i]; of(way1(L, e), b).forEach((q) => ring(A, q, 0, 0)); steps(B, e); } return (kept[k] = [A, B]);
      } });
    };

    /* he has something to say when the note is unfolded, and half way up. When he is the only one left, somebody else says something about him */
    const lines = (((info(L.him).say || {}).map) || ((R.VOICES || {})[L.him] || {}).map || []).slice(), eve = now.length === 1 && now[0].boss && [].concat(((R.VOICES || {})[L.him] || {}).eve || [])[0], turn = done.length === 0 ? 0 : done.length === Math.ceil(L.n / 2) ? 1 : -1, quote = only ? '' : eve || (lines.length && turn >= 0 ? lines[(L.seed + turn) % lines.length] : '');
    /* the strip at the bottom: what you have on you, or, if you only look, the way back */
    const foot = () => card(L, L.strip / L.bk, (g) => (only ? home(g, L, told) : strip(g, L, run)), L.bw, L.bk);
    const hush = () => { if (voice && voice.t < voice.secs) voice.t = voice.secs; };

    /* what lies under this finger on the strip */
    const under = (x) => { let l = []; try { l = R.spots(run); } catch (e) { /* none */ } const p = run.pockets || [], { x0, gap } = tight(L, run, l.length), q = l[Math.floor((x - x0) / gap)]; return Math.abs(x - POCKET - more(L)) < 20 && p.length ? { pocket: p[0] } : q && q.ids ? { trinket: q.ids[0] } : null; };
    /* A face only makes a face. He pulls another one every time, and what would start something hops, down there on the note */
    let faces = 0, pulled = false; const FACES = ['rattled', 'smug', 'think', 'rattled'];
    function pull(a) { a.v = (a.v || 0) + 1.6; if (can(a)) poke = 1; if (a.boss) { mood = ''; feel(FACES[faces++ % FACES.length]); pulled = true; say(['bubble', 'tap'], { pitch: Math.min(9, faces * 2) }); } else say(['hover']); }

    /* whose place this is, in units of the sheet: the button, the strip (x, counted along it), the note. Upright they lie one below the other, across the note is a column of its own */
    const whose = (x, y) => {
      const b = L.h - L.strip; if (!L.side) return y > b ? { bar: 1, x } : y > b - L.slip ? { note: 1, go: x > (sel ? goes(L, sel.q).x : 0) - 16 && Math.abs(y - b + 29) < 30 } : {};
      if (x > L.sx - 5 && x < L.sx + L.sw + 5 && y > L.sy) { const { x: x0, w, by, high } = goes(L, only || !sel ? null : sel.q); return { note: 1, go: x > L.sx + x0 - 14 && x < L.sx + x0 + w + 14 && y > L.sy + by - high * 0.5 }; } return y > b ? (x > L.bx - 12 && x < L.bx + L.bw * L.bk + 4 ? { bar: 1, x: (x - L.bx) / L.bk } : { note: 1 }) : {};
    };
    const S = { get chosen() { return sel ? sel.q.id : null; }, get eye() { return mode === 'idle' && sel && !sel.boss && (!sel.q.foe || (!sitting.has(sel.q.foe) && album.has(sel.q.foe))) ? sel.q.id : null; }, get busy() { return mode !== 'idle' || busy; },
      /* where to touch, in stage pixels: a room, or 'go' 'case' 'menu' */
      spot(id) {
        const a = L.byId[id], y = L.h - L.strip; if (L.side) { const p = (x, y) => ({ x: x * L.U, y: y * L.U }), m = y + (L.strip - L.sb) / 2; if (a) return a.boss ? p(L.hx, L.hy) : p(a.x, a.y); const b = /^(go|back)$/.test(id) && goes(L, only || !sel ? null : sel.q); return b ? p(L.sx + b.x + b.w / 2, L.sy + b.by) : id === 'menu' ? p(L.bx + 22 * L.bk, m) : id === 'case' ? p(L.bx + 200 * L.bk, m) : null; }
        if (id === 'back') return { x: W / 2 * L.U, y: (y + (L.strip - L.sb) / 2) * L.U }; if (a) return { x: a.x * L.U, y: (a.boss ? L.st + (L.wall - L.st) * 0.5 : a.y) * L.U }; return id === 'go' ? { x: 300 * L.U, y: (y - 29) * L.U } : id === 'menu' ? { x: 22 * L.U, y: (y + (L.strip - L.sb) / 2) * L.U } : id === 'case' ? { x: 200 * L.U, y: (y + (L.strip - L.sb) / 2) * L.U } : null;
      },
      begin() { takeOut(); q.open = true; lay(null); note.u = 9; if (!bar) bar = foot(); },
      end() { leave(q); q.P.free(); if (ready === q) ready = null; Him.close(); putAway(); note.free(); if (gone) gone.free(); bar.free(); drop(...card.old.splice(0)); if (S.hand) Stage.canvas.style.cursor = ''; },
      pick(a) { if (sel === a) { if (a) poke = 1; return; } sel = a; wave = 0; idle = 0; lay(a); if (a) { say(['pencil_squeak', 'tap'], { vol: 0.7, pan: (a.x / L.W - 0.5) * 1.2 }); a.v = (a.v || 0) + 2.4; pulled = false; feel(mien()); } },
      room(x, y) { x /= L.U; y /= L.U; if (y > L.foot - 2 || (L.side && whose(x, y).note)) return null; let b = null, d = 1e9; L.all.forEach((a) => { if (a.hit) { const [x0, y0, x1, y1] = a.hit, e = Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1)); if (e < d) { d = e; b = a; } return; } const top = a.boss ? L.st : a.top, e = Math.hypot(Math.max(0, Math.abs(x - a.x) - a.w / 2), Math.max(0, top - y, y - a.bottom)); if (e < d) { d = e; b = a; } }); return d < 24 ? b : null; },
      /* whoever taps before the lamps are on means it all the same: S.wish is kept and carried out as soon as they are. While the picture still moves away from the last room, what was under the finger counts (S.lens) */
      down(x, y) { S.first = null; S.stale = false; S.early = !busy && /^(wait|unfold|back)$/.test(mode); if (mode !== 'idle' || busy) return; hush(); was = sel; const a = S.room(x, y); S.first = a; if (a) S.pick(a); },
      move(x, y, h) { if (mode !== 'idle' || busy || !S.first || h.far < 14) return; const a = S.room(x, y); if (a) S.pick(a); },
      cancel() { S.first = null; },
      up(x, y, h) {
        if (busy || S.stale) return; if (mode !== 'idle') { haste = 3.2; if (S.early && h.far < 26) { const k = S.lens, at2 = k && [((x / L.U - k[0]) / k[2] + k[3]) * L.U, ((y / L.U - k[1]) / k[2] + k[4]) * L.U], a = k && S.room(...at2); S.wish = a && can(a) ? at2 : [x, y]; } S.early = false; return; } const p = whose(x / L.U, y / L.U); if (h.far > 26 && !(S.first && S.room(x, y) === S.first)) return;
        if (only && (p.bar || (L.side && p.go))) return S.back(); if (p.bar) { const cure = Math.abs(p.x - POCKET - more(L)) < 24 && run.hearts < run.heartsMax && (run.pockets || []).find((id) => ((R.CONTRABAND || {})[id] || {}).when === 'any'); return p.x < 48 ? S.sheet('menu') : S.sheet('case', cure ? { pocket: cure } : under(p.x)); } if (p.note) { if (sel && can(sel)) { if (p.go) S.walk(sel); else if (sel.q.foe) S.sheet('who', sel.q); else pull(sel); } else if (!sel && now.length === 1) S.pick(now[0]); else if (sel && sel.q.foe) S.sheet('who', sel.q); else if (sel) S.pick(null); return; }
        const a = S.room(x, y); if (!a) { if (!S.first && sel) S.pick(null); return; } if (a === was && a === sel) pull(a);
      },
      /* a mouse over something that can be clicked */
      hover(x, y) { if (!L.side && !S.hand) return; const p = whose(x / L.U, y / L.U), on = L.side && mode === 'idle' && !busy && (p.bar || p.go || (p.note ? sel && sel.q.foe : S.room(x, y))) ? 'pointer' : ''; S.hand = true; if (Stage.canvas.style.cursor !== on) Stage.canvas.style.cursor = on; },
      /* The phone was turned: another sheet, printed anew, and everybody goes on where they were. Whoever was reading about a room still does, whoever had set out arrives.
         empty: nobody has turned it, but every picture on it is gone (Stage.lost). Then nothing begins anew and nobody waits: it goes on at the same moment, and the sheet is there as far as it is printed */
      turn(v, before, empty) {
        const id = (a) => (a ? a.q.id : null), s = id(sel), w = id(to), k = mode, said = voice && voice.t; if (k === 'shut') return S.done(null); if (keyOf(run) === q.key) return;
        const same = empty && glass === keyOf(run, 0), last = L, you = me, eyes = [look.x, look.y], nu = note.u, wish = S.wish; glass = keyOf(run, 0);
        leave(q); [note, gone, bar].forEach((c) => { if (c) c.free(); }); drop(...card.old.splice(0)); note = gone = bar = voice = null; Him.light = Him.todo = null; q = prepare(run); q.open = true; L = q.L; Object.assign(look, { x: L.hx, y: L.foot }); S.first = S.wish = was = null; S.stale = true; S.early = false; seat(); sel = L.byId[s] || null; to = L.byId[w] || null; lay(sel); note.u = 9; if (gone) gone.free(); gone = null; if (!bar) bar = foot(); if (S.hand) Stage.canvas.style.cursor = '';
        if (same) { me = you; look.x = eyes[0]; look.y = eyes[1]; note.u = nu; S.wish = wish; L.all.forEach((a) => { const b = last.byId[a.q.id]; a.z = b.z; a.v = b.v; }); if (said !== null) { voice = speech(L, quote, !!eve); voice.t = said; } if (to) S.lost = lost(to); step(q, 100); return; }
        if (to) { path = track(leg(L, at, to)); S.lost = lost(to); if (k === 'walk') say(['door_' + to.q.kind, 'door_open']); mode = 'in'; m = Math.max(k === 'in' ? m : 0, 0.4); return; }
        /* it had only just come out of the pocket: then it still does */
        if (k === 'wait' && !S.turned) { m = 0; return; } if (k !== 'wait') S.turned = { said, quoted: k === 'idle' && heard.quote };      // turned back before it was printed: he is still in the middle of the same sentence
        mode = 'wait'; m = 0; step(q, 50);
      },
      /* away with it, and on with whatever you were doing */
      back() { if (!only || mode !== 'idle' || busy) return; go('shut'); say(['paper_slide', 'tap']); },
      async sheet(k, id) { if (!open || busy || (only && k !== 'who')) return; busy = true; say(['tap']); try { await open(k, id); } catch (e) { /* closed the hard way */ } busy = false; if (S.over) return; bar.free(); bar = foot(); const a = sel; sel = null; S.pick(a); if (!a) lay(null); },
      key(e) {
        /* across the day goes to the side: forward is where he is, and up and down is the next one */
        const day = L.side && !L.long, side = day ? 'y' : 'x', key = !day ? e.key : { ArrowUp: 'ArrowLeft', ArrowDown: 'ArrowRight', ArrowRight: L.dir > 0 ? 'ArrowUp' : 'ArrowDown', ArrowLeft: L.dir > 0 ? 'ArrowDown' : 'ArrowUp' }[e.key] || e.key, list = now.slice().sort((a, b) => a[side] - b[side]), i = list.indexOf(sel); if (mode !== 'idle') { if (/^(Enter| |Escape)$/.test(e.key)) haste = 3.2; return; } if (busy) return false; hush();
        if (only && (/^(Escape|m)$/i.test(e.key) || ((e.key === 'Enter' || e.key === ' ') && !(sel && sel.q.foe)))) return S.back(); if (only && (e.key === 'Enter' || e.key === ' ')) return S.sheet('who', sel.q);
        if (key === 'ArrowLeft' || key === 'ArrowRight') { const d = key === 'ArrowLeft' ? -1 : 1, row = sel && i < 0 ? L.all.filter((a) => a.r === sel.r).sort((a, b) => a[side] - b[side]) : list; S.pick(row[(row.indexOf(sel) + d + row.length) % row.length] || row[0]); } else if (key === 'ArrowUp') S.pick(sel ? (sel.out[0] ? sel.out[0].b : sel) : list[0]); else if (key === 'ArrowDown') { if (sel && sel.in.length && i < 0) S.pick(sel.in[0].a); }
        else if (/^[1-3]$/.test(e.key)) { const a = list[+e.key - 1]; if (a) { if (a === sel) pull(a); else S.pick(a); } } else if (e.key === 'Enter' || e.key === ' ') { if (sel && can(sel)) S.walk(sel); else S.pick(list[0]); } else if (e.key === 'Escape') { if (sel) S.pick(null); else S.sheet('menu'); } else return false;
      },
      walk(a) { if (mode !== 'idle' || busy) return; if (S.hand) Stage.canvas.style.cursor = ''; hush(); to = a; path = track(leg(L, at, a)); if (!at) path = track([[me.x, me.y], ...leg(L, at, a).slice(1)]); S.lost = lost(a); go('walk'); haste = 1; const l = path[path.length - 1][3]; S.secs = clamp(l / 300, 0.36, 0.56); feel(a.boss ? 'roar' : 'think'); say(['pencil_line', 'draw_x'], { secs: S.secs }); say(['walk', 'footstep'], { step: 4, secs: S.secs, vol: 0.6 }); },

      draw(g, t, dt, u) {
        const d = dt * haste, calm = Stage.calm; m += d; moodT += d; wave += dt; idle += dt; poke = Math.max(0, poke - dt * 3.4); if (pulled && moodT > 1.3) pulled = false; if (mode === 'idle' && !pulled) feel(mien()); if (note) note.u += dt; if (gone && (gone.u += dt) > 0.3) { gone.free(); gone = null; }
        if (mode === 'unfold' && !q.P.done) m -= d; step(q, mode === 'wait' || !q.P.done ? 16 : mode === 'idle' ? 6 : 3); Stage.screen(g); g.fillStyle = NIGHT;
        /* while the sheet lies still it covers the glass itself (see print), but for what is between it and the strip */
        if (mode === 'idle' && q.P.cv && (m > 0.3 || calm)) { const y = q.P.cv.height / q.P.D - 1, e = L.h - L.strip + 1 - y; if (e > 0) g.fillRect(0, y * L.U, Stage.view.W, e * L.U); } else g.fillRect(0, 0, Stage.view.W, Stage.view.H);
        if (mode === 'wait' && S.turned) {
          if (!q.P.done || !(Him.up || !Him.h || u > 1.5)) return; const { said, quoted } = S.turned; go('idle'); if (quoted) heard.quote = heard.only = 1; if (said !== null && said !== undefined) { voice = speech(L, quote, !!eve); voice.t = said; } if (calm) m = 9; else say(['paper_slide', 'tap'], { vol: 0.6 });
        }
        if (mode === 'wait') { if (q.P.done && (Him.up || !Him.h || u > 1.5) && (at || only || calm || !q.sheet.length)) { go(only ? 'idle' : at ? 'back' : 'unfold'); if (only) say(['page_turn']); if (calm) m = 9; else if (!at) m = Math.min(0.22, S.lying || 0); } else { if (!at || only) { S.lying = (S.lying || 0) + dt; g.save(); g.scale(L.U, L.U); unfold(g, L, null, null, Math.min(0.24, S.lying), outside); g.restore(); once('land', ['paper_land', 'page_turn'], { pitch: -2 }); } return; } }
        // ---- the camera
        const wide = (e, a, z) => ({ e, a, z }); let cam = null; S.lens = null;
        if (mode === 'back') { const e = 1 - outCubic(clamp((m - HOLD) / 0.5)); cam = wide(e, at, lerp(1, 2.8, e)); if (fight) { once('cut', ['draw_x']); } if (m > BACK + now.length * 0.12 + 0.3) go('idle'); }
        if (mode === 'unfold') { if (!S.lying) once('land', ['paper_land', 'page_turn'], { pitch: -2 }); if (m > 0.24) once('open', ['map_unfold', 'page_turn']); if (m > OPEN + now.length * 0.12 + 0.35) go('idle'); }
        if (mode === 'idle' && S.wish && !busy) { const w = S.wish; S.wish = null; S.down(...w); S.up(...w, { far: 0 }); }
        if (mode === 'shut' && (calm || m > 0.2)) return S.done(null);
        if (mode === 'idle' && now.length === 1 && !sel && !heard.only && m > 0.02 && !quote) { heard.only = 1; S.pick(now[0]); }
        if (mode === 'idle' && quote && !heard.quote && m > 0.15) { heard.quote = 1; if (!sel) voice = speech(L, quote, !!eve); } if (voice) { voice.t += dt; if (voice.t > voice.secs + 0.25) { voice = null; if (now.length === 1 && !sel && mode === 'idle') S.pick(now[0]); } }
        if (mode === 'walk' && m > S.secs + 0.06) { go('in'); say(['door_' + to.q.kind, 'door_open']); }
        if (mode === 'in') { const e = calm ? 0 : inCubic(clamp(m / 0.46)); cam = wide(Math.min(1, e * 1.6), to, lerp(1, to.boss ? 5 : 8, e)); }
        const near = clamp(((at ? at.r + 1 : 0) + (mode === 'walk' || mode === 'in' ? 1 : 0)) / L.n);
        if (mode === 'idle' && !only && !sel && !voice && !calm && idle > 4.5 && now.length > 1) { const k = Math.floor((idle - 4.5) / 0.32); if (k % 9 < now.length && S.nudge !== k) { S.nudge = k; const a = now[k % 9]; a.v = (a.v || 0) + 1.7; } }
        // ---- whoever waits
        S.talk = (S.talk || 0) + ((voice && voice.t < voice.talk ? 1 : 0) - (S.talk || 0)) * (1 - Math.exp(-dt * 14)); if (S.talk < 0.01) S.talk = 0;
        /* As long as nobody reads anything they look at you, down there, and every few seconds at one of the doors you could take */
        const door = mode === 'idle' && !sel && !voice && !calm && idle > 2.4 && (idle - 2.4) % 4.7 < 1.3 ? now[Math.floor((idle - 2.4) / 4.7) % now.length] : null, whom = to || sel || door || at || { x: me.x, y: me.y }, aim = L.side && whom.boss ? { x: L.hx, y: L.hy + L.zone } : whom, ease = 1 - Math.pow(0.0015, dt); look.x += (aim.x - look.x) * ease; look.y += (aim.y - look.y) * ease; S.near = S.near === undefined ? near : S.near + (near - S.near) * (1 - Math.pow(0.02, dt)); 
        /* what the camera sees of the sheet: x0, y0, x1, y1. A close camera sees very little of it */
        const sight = (() => { if (!cam || cam.z === 1) return null; const { a, z, e } = cam, W = L.W, fy = a.boss ? (L.side ? L.hy : L.wall * 0.55) : a.y, fx = a.boss ? L.hx : a.x - (fight && mode === 'back' ? 6 : 0), cy = (L.side ? L.h : L.h - L.strip) * 0.5; cam.sx = lerp(fx, W / 2, e); cam.sy = lerp(fy, cy, e); cam.fx = fx; cam.fy = fy; return [fx - cam.sx / z, fy - cam.sy / z, fx + (W - cam.sx) / z, fy + (L.h - cam.sy) / z]; })();
        const seen = (x0, y0, x1, y1) => !sight || (x1 > sight[0] && x0 < sight[2] && y1 > sight[1] && y0 < sight[3]), sees = (a) => a.boss || seen(a.x - a.w * 0.6 - 16, a.y - a.h * 0.6 - 16, a.x + a.w * 0.6 + 16, a.y + a.h * 0.6 + 16), him = seen(L.hb[0], L.hb[1], L.hb[0] + L.hb[2], L.hb[1] + L.hb[3]);
        Shelf.left = mode === 'walk' || mode === 'in' ? 0 : 1; Shelf.close = !!cam && cam.z > 1.2; const folded = mode === 'unfold' && m < OPEN && !calm && q.P.shots;
        if (!Him.light || (him && !folded)) Him.next(L, dt, { near: nearly(L, S.near), x: look.x, y: look.y, mood, moodT, talk: S.talk });
        const slide = (!only && !S.turned) || calm ? 0 : mode === 'shut' ? inCubic(clamp(m / 0.2)) * L.h : (1 - outCubic(clamp(m / 0.26))) * L.h;      // only looking: it comes up from below and goes back there
        const world = (g) => {
          if (him) Him.show(g, L); q.P.draw(g); if (L.long && him) Him.front(g, L);
          old.forEach((s) => line(g, s));
          done.forEach((a) => { if (!sees(a)) return; if (a !== at || mode !== 'back') { been(g, L, a, old); return; } room(g, L, a, 'done', t, { fresh: fight && m < 0.14, under: (g) => old.forEach((s) => line(g, s)) }); if (a.q.foe) crossed(g, a, clamp((m - 0.05) / 0.24)); else tickOff(g, a, clamp((m - 0.05) / 0.25)); });
          if (only && at && !at.boss) room(g, L, at, 'lit', t, { live: true, z: at.z });
          // the ways through the room you are reading, all the way up, one floor after the other
          if (sel) {
            if (!L.long) { const base = at ? at.r : -1, by = ribbons(); let n = 0; for (const e of by.list) { const p = clamp((wave - (e.a.r - base) * 0.055) / 0.15); if (p <= 0) break; if (p < 1) { g.save(); g.beginPath(); if (L.side) { const x0 = e.x0 - 9 * L.dir, x1 = lerp(x0, e.x1 + 9 * L.dir, p); g.rect(Math.min(x0, x1), 0, Math.abs(x1 - x0), 9999); } else g.rect(0, lerp(e.y0 + 6, e.y1 - 6, p), W, 999); g.clip(); hall(g, L, e, SUN); g.restore(); } else n++; } const p = by.whole(n); if (p) { g.fillStyle = SUN; g.fill(p[0]); g.fillStyle = NIGHT; g.fill(p[1]); } }
            else { const y0 = at ? at.y : L.foot, y1 = sel.boss ? L.wall : sel.y; if (y1 < y0) road(g, L, SUN, lerp(y0, y1, clamp(wave / 0.3)), y0); } if (live.has(sel)) veils(g, L, ribbons().lost.filter((b) => wave > 0.12 + (b.r - sel.r) * 0.05));
          }
          L.all.forEach((a) => { const p = a.late && a.look !== 'done' && q.P.cv && album.get(a.q.foe); if (!p || !(p.cv || p.ready)) return; a.late = false; const c = q.P.cv.getContext('2d'); c.setTransform(q.P.D, 0, 0, q.P.D, 0, 0); c.save(); room(c, L, a, a.look, 0); c.restore(); if (a.look === 'gone') scribble(c, a); });      // whoever was late for the printing is printed now, once: whether somebody looks at him or not
          if (mode === 'walk' || mode === 'in') S.lost.forEach((b, i) => { const p = mode === 'in' ? 1 : clamp((m - 0.02 - i * 0.035) / 0.2); if (p > 0) { once('scratch' + (i > 1 ? 1 : i), ['scribble', 'erase'], { vol: 0.5 }); scribble(g, b, p); } });
          const beat = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 4.2), lit = now.filter((a) => flicker(lampAt(now.indexOf(a)))); if (!L.long) lit.forEach((a) => { if (sel && (at || a !== sel)) return; const e = at && at.out.find((q) => q.b === a), c = glow(a), k = sel ? 1 : 0.62 + 0.14 * beat; if (e) { if (L.side ? seen(Math.min(e.x0, e.x1) - 9, 0, Math.max(e.x0, e.x1) + 9, L.h) : seen(0, e.y1 - 9, W, e.y0 + 9)) lead(g, L, at, a, k); } else if (!at) { const q = L.doors.find((z) => z.a === a), d = L.dir; if (q && L.side) { const n = a.x - d * (a.w / 2 - 6); quad(g, [n, q.y - 6.4, n, q.y + 6.4, q.x - d * (6 + 4 * k), q.y + 7 + 7 * k, q.x - d * (9 + 5 * k), q.y - 5 - 7 * k], c); } else if (q) { const x0 = q.x - 5 - 7 * k, x1 = q.x + 7 + 7 * k, y0 = L.base + 9 + 5 * k, y1 = L.base + 6 + 4 * k; quad(g, [q.x - 6.4, a.bottom - 6, q.x + 6.4, a.bottom - 6, x1, y1, x0, y0], c); /* it falls on the writing, and the writing stays */ g.save(); g.beginPath(); g.moveTo(q.x - 6.4, a.bottom - 6); g.lineTo(q.x + 6.4, a.bottom - 6); g.lineTo(x1, y1); g.lineTo(x0, y0); g.clip(); about(g, L); g.restore(); } } }); lit.forEach((a, i) => { once('lamp' + a.q.id, ['hover'], { pitch: i * 2, vol: 0.5 }); if (a.boss) { if (!L.long) { g.fillStyle = bright(K.palette(L.him)); g.beginPath(); for (let i = 0; i < 18; i++) { const b = i / 18 * TAU + 0.17, x = L.nx + Math.cos(b) * (L.side ? Math.min(L.sw * 0.5 - 8, 104 * L.nz / 22) : 104), y = L.ny + Math.sin(b) * (L.side ? L.nz * 0.7 : 17), l = 5 + 7 * beat * (0.6 + 0.5 * Math.abs(noise1(i * 2.1, 5))); ray(g, x, y, 3, x + Math.cos(b) * l, y + Math.sin(b) * l * 0.8, 0.6); } g.fill(); } return; } if (!sees(a)) return; const k = a === sel ? 1.5 : 1, z = a.z || 1; shell(a); g.fillStyle = glow(a); g.beginPath(); a.rays.forEach((r) => { const x = a.x + r[0] * z, y = a.y + r[1] * z; ray(g, x, y, 2.8 * k, x + r[2] * (3 + 5 * beat * r[4]) * k, y + r[3] * (2.6 + 4.6 * beat * r[4]) * k, 0.6); }); g.fill(); });
          L.all.forEach((a) => { const T = a === sel ? 1.13 : 1; a.z = a.z || 1; a.v = (a.v || 0) + ((T - a.z) * 340 - (a.v || 0) * 20) * Math.min(dt, 0.033); a.z += a.v * Math.min(dt, 0.033); });
          if (sel && can(sel) && mode === 'idle' && !sel.boss) { const s = ribbons().steps, len = s[s.length - 1][3], f = calm ? 0 : (t * 26) % 13; g.fillStyle = BLUE; g.beginPath(); for (let x = f; x < len - 16; x += 13) lined(g, s, x + 7, x, 0.8); g.fill(); }
          [...lit.filter((a) => a !== sel), ...(sel && (can(sel) || live.has(sel)) ? [sel] : [])].forEach((a) => { if (a.boss || !sees(a)) return; const big = a === sel; if (lit.includes(a) || !pictured(a)) room(g, L, a, lit.includes(a) ? 'lit' : 'dark', t, { live: true, smug: big && can(a), z: a.z, big }); else shut(g, L, a, 'dark' + (big ? '+' : ''), 'dark', { z: a.z, big }); });
          if (to) { const l = path[path.length - 1][3], p = mode === 'in' ? 1 : smooth(0, 1, clamp(m / S.secs)); line(g, path, l * p); }
        };
        if (mode === 'unfold' && m < OPEN && !calm && (q.P.done || m < 0.5)) {
          if (!q.P.shots) shots(run, L, q.P).forEach((f) => f()); const { photo, thin } = q.P.shots || {};      // none: it has to be printed once more, and is a folded note until then
          g.save(); g.scale(L.U, L.U); unfold(g, L, photo, thin, photo ? m : Math.min(0.24, m), outside); g.restore();
        } else {
          if (q.P.shots) { drop(q.P.shots.photo, q.P.shots.thin); q.P.shots = null; }
          g.save(); g.scale(L.U, L.U); if (sight) { const { z, fx, fy } = cam; S.lens = [cam.sx, cam.sy, z, fx, fy]; g.translate(cam.sx, cam.sy); g.scale(z, z); g.translate(-fx, -fy); } if (slide) g.translate(0, slide);
          world(g); Shelf.close = false; walker(g, t, dt); if (voice) voice.draw(g, voice.t, clamp((voice.t - voice.secs) / 0.2)); g.restore();
        }
        // ---- paper and pockets
        g.save(); g.scale(L.U, L.U); const rise = mode === 'unfold' ? outCubic(clamp((m - 0.75) / 0.35)) : mode === 'back' ? outCubic(clamp((m - HOLD) / 0.4)) : mode === 'walk' ? 1 - inCubic(clamp(m / 0.3)) : mode === 'in' ? 0 : slide ? 1 - slide / L.h : 1, far = (d) => (slide && /idle|shut/.test(mode) ? slide : (1 - rise) * d), y0 = L.side ? L.sy + far(L.h - L.sy + 20) : L.h - L.strip - L.slip + 2 + far(L.slip + L.strip + 20), mid = L.sx + L.sw / 2;
        /* far: how much lower it still is. Whoever only looks has one sheet coming up, and the note and the bar lie on it: they come and go with it, and cover nothing on the way.
           Across the floor under all of it is black, and the note hangs in front of that */
        const low = L.h - L.strip + far(200), floor = () => { g.fillStyle = NIGHT; g.fillRect(0, low, L.W, L.strip); }; if (L.side) floor();
        if (gone && !calm) { const p = gone.u / 0.3; g.save(); g.translate(mid, y0 + L.slip / 2 + p * p * 190); g.rotate(p * 0.16); gone.draw(g, -L.sw / 2, -L.slip / 2); g.restore(); }
        const nu = note.u, inn = calm ? 1 : outBack(clamp(nu / 0.2), 1.4); if (rise > 0) { g.save(); g.translate(mid, y0 + L.slip / 2 + (1 - inn) * 120); g.rotate((1 - inn) * -0.05 + 0.004); note.draw(g, -L.sw / 2, -L.slip / 2, Math.sin(Math.min(1, poke) * Math.PI)); g.restore(); } if (!L.side) floor(); if (L.side) { g.translate(L.bx, L.h - L.strip + far(L.strip + 10)); g.scale(L.bk, L.bk); g.translate(0, L.strip - L.h); } bar.draw(g, 0, L.side ? L.h - L.strip : L.h - L.strip + far(L.strip + 10)); if (rise > 0.99 && !only && run.hearts <= run.heartsMax * 0.34 && !calm) { const b = Math.pow(1 - (t * 1.25) % 1, 3); const y = L.h - L.strip + (L.strip - L.sb) / 2 / L.bk; oval(g, LIFE, y, 14, 13, NIGHT); heart(g, LIFE, y, 24 + 6 * b, HOT); } g.restore();
        // ---- and in
        if (mode === 'in') { const C = to.q.foe ? K.palette(to.q.foe) : DAYS, p = clamp((m - 0.24) / 0.24), v = Stage.view; if (p > 0 && calm) { g.fillStyle = C.pale; g.fillRect(0, v.H * (1 - p), v.W, v.H * p + 1); } else if (p > 0) burst(g, v, C, p, cam && cam.sx ? cam.sx * L.U : v.W / 2, cam && cam.sy ? cam.sy * L.U : v.H / 2); if (m > 0.5) { S.done(to.q.id); } }
      },
    };
    /* what somebody wrote on the outside, so that nobody would open it */
    const outside = (g, x, y, room = 120) => { const k = Math.min(1, room / 116); g.save(); g.translate(x, y - 1); g.rotate(-0.06); g.scale(k, k); skull(g, 0, -34, 34); BT.Type.text(g, 'MATH', 0, 4, 30, NIGHT, { align: 'center' }); wrap(g, 'homework. boring', 0, 18, room < 96 ? 999 : 100, L.z / k, RED, { font: 'Hand', align: 'center', lead: 1 }); g.restore(); };
    /* you: on the way with the pen, or waiting for a decision */
    function walker(g, t, dt) {
      if (mode === 'walk' || mode === 'in') { const l = path[path.length - 1][3], p = mode === 'in' ? 1 : smooth(0, 1, clamp(m / S.secs)), a = place(path, l * p), b = place(path, Math.max(0, l * p - 13)); me.left = Math.cos(a[2]) < -0.2 ? true : Math.cos(a[2]) > 0.2 ? false : me.left; if (mode === 'walk') { Kid.draw(g, b[0], b[1] + 2, { pose: Math.floor(m * 16) % 2 ? 'a' : 'b', left: me.left, hat: R.hatted(run) }); const inn = clamp(m / 0.08), out = clamp((m - S.secs) / 0.06); pen(g, L, a[0] + (1 - inn) * 90 + out * 90, a[1] + (1 - inn) * 80 + out * 90, 2.42 + Math.sin(m * 38) * 0.045 + (a[0] / L.W - 0.5) * -0.3, 0); } else if (to.boss) Kid.draw(g, a[0], a[1], { pose: 'up', z: 1, hat: R.hatted(run) }); return; }
      let run2 = false; if (!at && L.side && !L.long) { const d = sel && can(sel) ? L.doors.find((q) => q.a === sel) : null, y = d ? d.y + 9 : me.y, dy = y - me.y; if (Math.abs(dy) > 1.5) { me.left = L.dir < 0; me.y += clamp(dy, -190 * dt, 190 * dt); run2 = true; } } else if (!at) { const d = sel && can(sel) ? L.doors.find((q) => q.a === sel) : null, x = d ? d.x : me.x, dx = x - me.x; if (Math.abs(dx) > 1.5) { me.left = dx < 0; me.x += clamp(dx, -190 * dt, 190 * dt); run2 = true; } } else if (sel) me.left = sel.x < me.x - 12;
      if (mode === 'back' && m < HOLD) return; Kid.draw(g, me.x, me.y, { pose: run2 ? (Math.floor(t * 13) % 2 ? 'a' : 'b') : sel ? 'up' : 'stand', left: me.left, sq: 1 + Math.sin(t * 2.6) * 0.012, hat: R.hatted(run) });
    }
    return Cine.play(S);
  };
  /* what you would not get to see any more, in thin pencil: all of these rooms at once */
  function veils(g, L, list) {
    if (!list.length) return; const b = I.boil % edges(), all = L.veils = L.veils || {}, key = list.map((a) => a.q.id).join() + '/' + b; let p = all[key];
    if (!p) { p = all[key] = [new Path2D(), new Path2D()]; list.forEach((a) => { const w = a.w / 2, h = a.h / 2; of(shell(a).mid, b).forEach((q) => ring(p[0], q, a.x, a.y)); for (let x = -w - h; x < w + h; x += 8) within(p[1], a.x - w - 5, a.x + w + 5, (q) => trail(q, [[a.x + x, a.y + h + 2, 2], [a.x + x + h, a.y, 3.6], [a.x + x + h * 2, a.y - h - 2, 2]])); }); }
    g.save(); g.clip(p[0]); g.fillStyle = NIGHT; g.fill(p[1]); g.restore();
  }
  /* what fn writes down as one polygon, without whatever is left of x0 and right of x1: or the pencil would run on into the room next door */
  function within(p, x0, x1, fn) {
    let q = []; const pen = { moveTo(x, y) { q.push([x, y]); }, lineTo(x, y) { q.push([x, y]); }, closePath() {} }; fn(pen);
    for (const [edge, s] of [[x0, 1], [x1, -1]]) { const out = []; q.forEach((b, i) => { const a = q[(i + q.length - 1) % q.length], u = (a[0] - edge) * s, v = (b[0] - edge) * s; if (u * v < 0) { const k = u / (u - v); out.push([edge, a[1] + (b[1] - a[1]) * k]); } if (v >= 0) out.push(b); }); q = out; } q.forEach((a, i) => { if (i) p.lineTo(a[0], a[1]); else p.moveTo(a[0], a[1]); }); if (q.length) p.closePath();
  }
  /* been there: a tick in your own ink, up in the corner */
  function tickOff(g, a, p) { if (p <= 0) return; const w = clamp(a.h * 0.26, 11, 16), q = [[-w * 0.9, 0, 4], [-w * 0.25, w * 0.62, 6, 1], [w * 1.1, -w * 0.95, 2.6]], k = p < 0.35 ? [q[0], [lerp(q[0][0], q[1][0], p / 0.35), lerp(q[0][1], q[1][1], p / 0.35), 5.4]] : [q[0], q[1], [lerp(q[1][0], q[2][0], (p - 0.35) / 0.65), lerp(q[1][1], q[2][1], (p - 0.35) / 0.65), 3.4]]; g.save(); g.translate(a.x - a.w * 0.33, a.y - a.h * 0.16); dline(g, k.map((c) => [c[0], c[1], c[2] + 3.4, c[3]]), BONE); dline(g, k, BLUE); g.restore(); }
  /* the light in there, all of it */
  function burst(g, v, C, p, cx, cy) { Stage.screen(g); const r = inCubic(p) * (v.side ? Math.hypot(v.W, v.H) * 1.2 : v.H * 1.3), n = 11, w = 0.16 + p * 0.2; fan(g, cx, cy, n, 0.2 - w, w * 2, r + 60 * p, bright(C)); g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, e = r * 0.86 * (1 + 0.12 * noise1(i * 1.7, I.boil)); g.lineTo(cx + Math.cos(a) * e, cy + Math.sin(a) * e); } g.closePath(); g.fillStyle = C.pale; g.fill(); if (p >= 1) { g.fillRect(0, 0, v.W, v.H); } }

  /* what is left of the hallway with the two doors, for whoever still asks for it */
  if (!Cine.ROOMS) { Cine.ROOMS = {}; for (const id in SHAPES) Cine.ROOMS[id] = { who: SHAPES[id][0], eyes: SHAPES[id][1] }; }
  if (!K.star) K.star = star; if (!K.emblem) K.emblem = (g, id, x, y, z) => pay(g, PAY[id] ? id : 'trinket', x, y, z * 0.75, DAYS);
  /* the light turns out to be paper: a page whips away and class has begun */
  if (!Cine.pageWipe) Cine.pageWipe = function (P) {
    I.seed(69980); const edge = Array.from({ length: 15 }, (_, i) => noise1(i * 1.3, 77) * 12);
    Cine.wipe({ dur: 0.42, draw(g, t, p) {
      const v = Stage.view, y = v.H * (1 - inCubic(p) * 1.25), n = 14, Y = (i) => y + edge[i] + (i / n - 0.5) * 90 * (1 - p) - 60 * Math.sin(p * Math.PI) * Math.sin(i / n * Math.PI);
      const page = (e) => { g.beginPath(); g.moveTo(-4, -4); g.lineTo(v.W + 4, -4); for (let i = n; i >= 0; i--) g.lineTo(i / n * v.W + (i === n ? 4 : i === 0 ? -4 : 0), Y(i) + e); g.closePath(); };
      g.save(); page(16); g.fillStyle = P.ink; g.fill(); page(6); g.fillStyle = P.accent; g.fill(); page(0); g.clip(); K.paper(g, v); if (p < 0.4) { g.globalAlpha = 1 - p / 0.4; g.fillStyle = P.pale; g.fillRect(0, 0, v.W, v.H); } g.restore();
    } });
  };
  /* sitting: portraits are still being painted, so the rooms behind the doors have to wait */
  /* what the map of the basement borrows (src/cine/down.js): its Eddie is this Eddie, its note this note */
  const kit = { room, shut, glow, shell, ray, stranger, crossed, tickOff, slip, goes, yellow, strip, home, card, tight, more, POCKET, pen, track, line, lined, place, lamp: flicker, burst, say, heart, shot, sit, sitting, album, pictured, putAway, takeOut, leave, missing, quiet, Shelf, unit, keyOf, NIL };
  Object.assign(Cine.map, { kit, hang, kid: Kid, plan, scribbles(run, v) { const J = jotted(run); return { corner: J.corner, notes: placed(plan(run, v), J) }; }, him: Him, sitting: () => sitting.size > 0, ahead(run) { if (run.deep) return Cine.down.ahead(run); const q = prepare(run), go = () => { if (ready !== q || q.open) return null; const end = performance.now() + 1; do { if (!work(q)) return null; } while (performance.now() < end); return [go]; }; return [go]; }, forget() { if (Cine.down) Cine.down.forget(); leave(ready); if (ready) ready.P.free(); ready = null; Him.close(); } });
})(window.BT = window.BT || {});

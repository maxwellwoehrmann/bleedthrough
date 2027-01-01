/* TIC TAC GO: Biology. Bea, her magnifying glass and the mouse in her pocket, and Mother Nature, PTA president, who has more of them. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, feather, hatch, bristles } = BT.Ink.knife;
  const F = BT.Figure, { at, dot, line, tube, combed, track, lay, corner, hash } = F, Stage = BT.Stage;

  const C = { ink: '#0d1410', deep: '#1f7a3a', hot: '#ff4f8b', accent: '#c7e02b', pale: '#f3f0d0' };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  const mirror = (s) => s.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ',');
  const both = (s) => [s, mirror(s)];

  /* where a hand rests: the corner of the page. Across that is the lower edge of the window, right beside your heart: out is how far its little finger reaches from the middle of the hand, so that all four of them lie in the open,
     and down how much lower than upright it lies. In a very narrow window it goes up a little, because your candy is right below it */
  const rest = (dx, dy, out, down = 0) => { const v = Stage.view, q = corner(dx, dy); if (v.side) { q.x = (v.rest - v.cx) / v.s + out; q.y += down - (v.hero[2] < 280 * v.z ? 9 : 0); } return q; };
  /* across only fingers go over that edge: sill(h, fn) ends there whatever fn paints. g is the canvas before anything moves, h asks where the hand is just now */
  const sills = (g) => { if (!Stage.view.side) return (h, fn) => fn(h); const A = g.getTransform().inverse(); return (h, fn) => { const K = A.multiply(h.getTransform()); F.sill(h, fn, { x: K.e, y: K.f, rot: Math.atan2(K.b, K.a), s: Math.hypot(K.a, K.b) }); }; };
  const long = (...q) => (Stage.view.side ? [q] : []);          // and an arm goes on until it is out of the window

  let Z = null, W = null, M = null, L = null, klass = false;           // Bea, garden world, Mother, layers; which of the two is on

  /* ================================================================ COLOUR
     s.flood 0 is ink on paper, and that is how it stays for most of a fight. In the last quarter of her health (up to about 0.3) one thing changes, and it is not she: what is in the jars on the shelf behind her begins to glow, from
     the bottom up (classroom). All the rest waits for the last blow (flood 1) and comes at once then, one wet front on the heels of the other, out from her face, where you hit her. Black stays black */
  const WASH = [0.5, 0.53, 0.56, 0.59, 0.62, 0.65], REACH = [[120, 620], [60, 340], [90, 380], [60, 340], [60, 360], [10, 420]], GLASS = 0, HAIR = 1, TEE = 2, BUGS = 3, GEAR = 4, SKIN = 5;
  const wet = { k: [0, 0, 0, 0, 0, 0], t: -1, at: null, on: -1 };
  /* what moves but does not bend is painted once and stamped, one picture for every color it can have. cel(list, colors, draw(g, color), box, zoom) -> { color: picture }. They go on a list, and are let go with the scene */
  const cel = (list, colors, draw, box, zoom = 1.2) => { const o = { live: draw }; for (const c of colors) list.push(o[c] = F.sprite((g) => draw(g, c), box, { still: true, zoom })); return o; };
  function seep(g, t, s) {
    const f = s.flood || 0; if (t !== wet.t) {
      const dt = t - wet.t, jump = dt < 0 || dt > 0.3 || s.calm; wet.t = t; wet.on = -1;
      for (let i = 0, open = true; i < WASH.length; i++) { const k = wet.k[i]; if (f < WASH[i]) wet.k[i] = 0; else if (jump) wet.k[i] = 1; else if (open && !L.loud.dirty) wet.k[i] = Math.min(1, k + dt / 0.24); if (wet.k[i] > 0 && wet.k[i] < 1) wet.on = i; if (wet.k[i] < 0.2 && f >= WASH[i]) open = false; }
    }
    if (wet.on >= 0) wet.at = g.getTransform();
  }
  function front(g, i, pad) {
    const [a, b] = REACH[i], k = wet.k[i], r = lerp(a, b, k * (1.3 - 0.3 * k)) + pad, n = 30; g.beginPath();
    for (let j = 0; j < n * 2; j++) { const q = j / (n * 2) * TAU, z = j % 2 ? 0.9 + 0.05 * hash(j * 7 + i) : 1 + 0.13 * hash(j * 13 + i * 5); g.lineTo(Math.cos(q) * r * z, -190 + Math.sin(q) * r * z * 0.9); } g.closePath();
  }
  /* paint(colour) in the old colour, in the new one, or half way from one to the other */
  function wash(g, i, old, now, paint) {
    const k = wet.k[i]; if (k <= 0 || k >= 1 || !wet.at) return paint(k >= 1 ? now : old);
    const m = g.getTransform(); paint(old); for (const [pad, c] of [[7, INK], [0, now]]) { g.save(); g.setTransform(wet.at); front(g, i, pad); g.clip(); g.setTransform(m); paint(c); g.restore(); }
  }
  const press = (g, set, c) => (set[c] ? set[c].draw(g) : set.live(g, c));            // the dark rim of a wash is there for a moment only: no picture of that
  const tint = (i, old, now) => (wet.k[i] >= 0.5 ? now : old);         // for things too small to watch

  /* Two inks thinned with water: DIM is what stands in the dark, FAR is what still gets a little light. Both are black to whoever prints this in one colour. And the same two in the palette */
  const DIM = '#352e29', FAR = '#6a6055', MOSS = '#0f2b19', FERN = '#175a2c';
  const letters = (g, str, x, y, size, turn, color, font = 'Thick') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  const quiet = (sd, fn) => { const b = BT.Ink.boil; BT.Ink.boil = 0; seed(sd); fn(); BT.Ink.boil = b; };

  /* ================================================================ GREENHOUSE
     Behind the biology room, at night, with one lamp on. What grows outside would like to come in and is flat against the glass. What grows inside has been behind Bea since September. On the shelf: lunch, and two that are not.
     Somebody is missing. Somebody else has been asked about it so often that he wears a sign */
  /* where things are, by how much of the wall there is beside her. lamp [x, y], jars [x, y of the bottom, size, which], boards [x0, x1, y], bill [x, y, size], bones [x, y, size] */
  function stand(v) {
    const e = Math.min(v.r, -v.l), top = Math.max(v.t, -392), wide = e > 330, mid = !wide && e > 245, m = -(224 + e) / 2;
    return { e, top, wide, mid, lamp: wide ? [-170, top + 40] : [mid ? -150 : -126, top + (mid ? 46 : 40)],
      jars: wide ? [[-344, -206, 1, 'dont'], [-270, -206, 0.84, 'frog'], [-350, -88, 1, 'lunch']] : mid ? [[m + 6, top + 138, 0.74, 'dont'], [m, -92, 0.84, 'lunch']] : [[-e + 30, top + 92, 0.68, 'dont']],
      boards: wide ? [[-420, -226, -203], [-420, -262, -85]] : mid ? [[-e - 30, -212, top + 140], [-e - 30, -226, -90]] : [[-e - 30, -e + 64, top + 94]],
      bill: wide ? [292, top + 116, 0.96] : mid ? [e - 46, top + (v.side ? 62 : 90), 0.8] : [e - 42, top + 54, 0.72], bones: wide ? [348, Math.max(-72, top + 272), 0.84] : mid ? [e - 30, v.side ? -146 : -122, 0.84] : null };       // (upright the candy lies over the upper right corner)
  }
  /* a jar, standing at 0,0, about 62 wide and 100 high, and somebody in it. The one eye of DON'T and what LUNCH looks out with are alive and come later (classroom). c: what the water is made of tonight */
  const LID = '-27,-84! 27,-85! 28,-101! -27,-100!', BELLY = '-24,-80! -33,-68 -34,-30 -32,-4! 0,1 32,-4! 34,-30 33,-68 24,-80!';
  function jar(g, kind, c, loud) {
    const line1 = loud ? C.pale : PAPER; blot('-28,-104! 29,-105! 30,-82! 40,-68 41,-30 37,6! -37,6! -40,-30 -39,-68 -29,-82!', { rough: 1 }).fill(g, INK);
    const f = form(BELLY, { w: [2, 3.6], rough: 0.7 }); f.draw(g, c, INK); f.within(g, () => {
      if (kind === 'dont') { for (const q of ['-10,-34,13 -22,-20,9 -16,-8,7 -24,2,3', '2,-30,13 2,-14,9 10,-4,6 4,6,3', '12,-36,12 24,-26,8 20,-12,6 28,-4,2', '-14,-52,10 -26,-58,7 -24,-70,2']) brush(q, { rough: 0.8 }).fill(g, INK); blot('-20,-44 -16,-64 2,-71 20,-62 23,-44 14,-28 -10,-27', { rough: 1 }).fill(g, INK); }
      if (kind === 'frog') { blot('-11,-60 0,-66 11,-60 13,-44 6,-30 -6,-30 -13,-44', { rough: 0.6 }).fill(g, INK); for (const d of [-1, 1]) { dot(g, d * 7, -66, 5.6, 5.6, INK); brush(`${d * 9},-54,6 ${d * 21},-58,4.6 ${d * 23},-70,3.4`, { rough: 0.3 }).fill(g, INK); brush(`${d * 5},-34,8 ${d * 19},-30,6.4 ${d * 9},-17,5 ${d * 17},-8,3.6`, { rough: 0.3 }).fill(g, INK); dot(g, d * 7, -67, 2.7, 2.7, c); } brush('-5,-54,.8 0,-51,2.4 6,-54,.8', { rough: 0.2 }).fill(g, c); }
      if (kind === 'lunch') { blot('-27,-28! 22,-70! 27,-24!', { rough: 1 }).fill(g, INK); blot('-27,-19! 27,-16! 26,-8! -26,-9!', { rough: 1 }).fill(g, INK); brush('-28,-22,4 -14,-17,7 0,-22,5 14,-16,7 28,-21,4', { rough: 0.8 }).fill(g, INK); }
      brush('30,-72,3 33,-40,9 29,-2,4', { rough: 0.6 }).fill(g, INK); feather('27,-70 29,-40 26,-4', { n: 11, len: [5, 15], w: 5, dir: Math.PI + 0.2, flat: 1 }).fill(g, INK);
      brush('-24,-66,1 -27,-46,4.4 -25,-24,1', { rough: 0.4 }).fill(g, loud ? C.pale : PAPER);
    });
    const l = form(LID, { w: [1.6, 3], rough: 0.6 }); l.draw(g, loud ? C.hot : PAPER, INK); l.within(g, () => { for (let x = -20; x < 28; x += 7) brush(`${x},-102,2 ${x + 1},-83,2.4`, { rough: 0.3 }).fill(g, INK); blot('10,-106! 40,-106! 40,-80! 14,-80!', { rough: 0.6 }).fill(g, INK); });
    const word = { dont: "DON'T", frog: 'FROG', lunch: 'LUNCH' }[kind]; at(g, 0, kind === 'lunch' ? -1 : 2, kind === 'dont' ? -0.05 : 0.03, 1, () => { form('-29,-15! 28,-16! 29,7! -28,8!', { w: [1.4, 3.4], rough: 0.6 }).draw(g, line1, INK); letters(g, word, 0, -3, word.length > 4 ? 18 : 20, 0, loud ? C.hot : INK); });
  }
  const jarred = (g, H, c, loud) => H.jars.forEach(([x, y, k, kind], i) => at(g, x, y, 0, k, () => { seed(21900 + i * 40); jar(g, kind, c, loud); }));
  /* c: null for ink on paper, or the palette */
  function paintRoom(g, v, c) {
    const H = stand(v), white = c ? C.pale : PAPER, dim = c ? MOSS : DIM, far = c ? FERN : FAR, glow = c ? C.accent : PAPER, hot = c ? C.hot : PAPER, e = H.e + 30, [lx, ly] = H.lamp;
    quiet(21000, () => {
      g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.fillStyle = INK; g.fillRect(-560, -620, 1120, 640);
      // ---- outside: it is black, and it is leaning on the glass
      for (const q of [[-330, -36, -0.35, 1.25], [-250, -150, -0.9, 1.1], [330, -60, 0.42, 1.3], [240, -190, 0.75, 1.15], [-360, -270, 0.5, 1.1], [150, -300, 0.2, 1], [-90, -330, -0.3, 0.9], [400, -250, -0.5, 1.15]]) frond(g, ...q, dim, INK);
      hatch('-420,-420! 420,-420! 420,-40! -420,-40!', { a: -1.1, s: 13, w: 3, dash: 60, fray: 30, dens: (x, y) => 1.1 - Math.abs(y + 380) / 330 }).fill(g, INK);
      for (const q of [[236, -22, 0.16, 0.82], [392, -214, -0.72, 0.8], [188, -232, 0.96, 0.66], [-238, -250, 0.5, 0.6]]) { frond(g, q[0] + 5, q[1] + 6, q[2], q[3], INK); frond(g, ...q, far, INK); }        // flat against it: where it touches, the lamp reaches it
      // ---- the frame, bent like ribs
      for (const k of [-1, 1]) for (const [q, w] of [[[[70, -470], [206, -392], [262, -290], [284, -180], [290, 20]], 11], [[[150, -470], [330, -392], [384, -270], [398, -140], [402, 20]], 10]]) { brush(q.map(([x, y]) => `${k * x},${y},${w + 7}`).join(' '), { rough: 1.4 }).fill(g, INK); brush(q.map(([x, y]) => `${k * x},${y},${w * 0.62}`).join(' '), { rough: 1.6, step: 6 }).fill(g, far); }
      for (const y of [-318, -196, -84]) for (const k of [-1, 1]) brush(`${k * 130},${y - 16},4 ${k * 280},${y},6 ${k * 430},${y + 26},5`, { rough: 1.4, dry: 0.2, bristle: 2.4 }).fill(g, far);
      // ---- the light: one lamp, and dust in it
      const A = [lx - 20, ly + 14], B = [lx + 22, ly + 14], foot = -36, out = H.wide ? 196 : 120, wide = H.wide ? 250 : 210, L1 = [lx - out, foot], R1 = [lx + wide, foot];
      blot(`${A.join()}! ${B.join()}! ${R1.join()}! ${L1.join()}!`, { rough: 2 }).fill(g, far); feather(`${A.join()} ${(A[0] + L1[0]) / 2},${(A[1] + foot) / 2} ${L1.join()}`, { n: 30, len: [10, 44], w: 9, dir: 0.5, flat: 1 }).fill(g, INK); feather(`${B.join()} ${(B[0] + R1[0]) / 2},${(B[1] + foot) / 2} ${R1.join()}`, { n: 34, len: [14, 56], w: 9, dir: Math.PI - 0.5, flat: 1 }).fill(g, INK);
      for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, x0 = lerp(A[0], B[0], u), x1 = lerp(L1[0], R1[0], u), k = 0.34 + 0.5 * Math.abs(hash(i * 7)); brush(`${x0},${ly + 14},1.6 ${lerp(x0, x1, k * 0.5)},${lerp(ly + 14, foot, k * 0.5)},${7 + 9 * k} ${lerp(x0, x1, k)},${lerp(ly + 14, foot, k)},2`, { rough: 1.4, dry: 0.34, bristle: 3 }).fill(g, glow); }
      // ---- the plant: black, and every leaf has the lamp on one side
      g.save(); g.translate(0, -150); const P = [[-1.52, 232, 0], [1.5, 236, 0], [-1.02, 262, 1], [1.04, 268, 1], [-0.24, 262, 0], [0.34, 268, 0], [-0.62, 282, 1], [0.7, 284, 1], [0.04, 280, 1]];
      dot(g, 0, -10, 150, 146, INK); for (const [a, l, near] of P) at(g, 0, 0, a, 1, () => {
        const w = near ? 60 : 50, s1 = Math.cos(a) * -0.6 - Math.sin(a) * 0.5 < 0.2 ? -1 : 1; blot(`-26,-50! ${-w - 5},-176 ${-w * 0.42},${-l * 0.9} 0,${-l - 9}! ${w * 0.42},${-l * 0.9} ${w + 5},-176 26,-50!`, { rough: 1.2 }).fill(g, INK); if (c) blot(`-20,-60! ${-w + 3},-176 0,${-l}! 0,-60!`, { rough: 1 }).fill(g, near ? C.deep : FERN);
        brush(`${s1 * w * 0.72},-128,1 ${s1 * (w - 2)},-184,4.4 ${s1 * w * 0.5},${-l * 0.86},3 0,${-l},.8`, { rough: 0.8 }).fill(g, near ? glow : far); brush(`0,-120,.8 0,-190,${near ? 4.6 : 3.4} 0,${-l * 0.94},.8`, { rough: 0.5 }).fill(g, near ? white : far);
        const ribs = `${s1 * 2},-130 ${s1 * 2},${-l * 0.9}`; feather(ribs, { n: near ? 15 : 10, len: [12, w * 0.74], w: near ? 4.4 : 3.6, dir: s1 < 0 ? Math.PI + 0.7 : -0.7, flat: 0 }).fill(g, near ? (c ? C.accent : FAR) : dim);
      }); g.restore();
      // ---- the shelf
      for (const [x0, x1, y] of H.boards) { blot(`${x0},${y - 3}! ${x1 + 4},${y - 4}! ${x1 + 5},${y + 15}! ${x0},${y + 16}!`, { rough: 1 }).fill(g, INK); brush(`${x0},${y + 2},5 ${(x0 + x1) / 2},${y + 1},6 ${x1},${y + 1},5`, { rough: 0.8 }).fill(g, hot); brush(`${x0},${y + 10},2.4 ${x1 - 8},${y + 9},2`, { rough: 0.8, dry: 0.3 }).fill(g, far); brush(`${x1 - 14},${y + 6},5 ${x1 - 16},${y + 24},4 ${x1 - 40},${y + 36},1`, { rough: 0.6 }).fill(g, far); }
      jarred(g, H, c ? C.accent : PAPER, !!c);
      // ---- who is missing
      { const [x, y, k] = H.bill; seed(21400); at(g, x, y, 0.06, k, () => { blot('-42,-62! 52,-64! 50,76! -40,76!', { rough: 1 }).fill(g, INK); form('-46,-68! 45,-71! 43,68! -44,70!', { w: [1.6, 5], rough: 0.9 }).draw(g, white, INK); letters(g, 'MISSING', 0, -53, 21, -0.01, hot === PAPER ? INK : hot); letters(g, 'KEVIN', 0, -31, 23, -0.02, INK); g.translate(0, 23); const f = form('-28,-40! 27,-41! 28,20! -27,21!', { w: [1.8, 3.4], rough: 0.6 }); f.draw(g, c ? C.deep : PAPER, INK); f.within(g, () => { blot('-30,24! -22,8 -8,4 8,4 22,9 30,24!').fill(g, INK); form('-13,-24 -15,-8 -8,6 0,9 9,6 15,-8 13,-24', { w: [1.6, 2.6], rough: 0.4 }).draw(g, white, INK); blot('-18,-8! -19,-26 -8,-36 6,-36 19,-27 18,-8! 13,-18! 4,-14! 0,-21! -7,-15! -13,-19!', { rough: 0.8 }).fill(g, INK); dot(g, -5, -7, 2.2, 2.6, INK); dot(g, 6, -7, 2.2, 2.6, INK); brush('-5,3,.8 0,0,2.4 6,3,.8', { rough: 0.2 }).fill(g, INK); });
        g.translate(0, -23); letters(g, '(again)', 1, 56, 18, -0.02, INK, 'Hand'); dot(g, 0, -66, 3.6, 3.6, INK); feather('46,-60 46,0 44,60', { n: 10, len: [5, 16], w: 6, dir: Math.PI, flat: 1 }).fill(g, INK); }); }
      if (H.bones) { const [x, y, k] = H.bones; seed(21600); at(g, x, y, 0, k, () => bones(g, white, far, dim, c)); }
      // ---- the lamp
      seed(21700); brush(`${lx},-470,3 ${lx + 1},${ly - 20},3`, { rough: 0.6 }).fill(g, far); at(g, lx, ly, 0, 1, () => { blot('-9,-26! 9,-26! 14,-14! 44,12! 46,21! -46,21! -44,12! -14,-14!', { rough: 1 }).fill(g, INK); form('-6,-23! 6,-23! 11,-11! 40,13! -40,13! -11,-11!', { w: [1.4, 3], rough: 0.7 }).draw(g, c ? C.hot : PAPER, INK); blot('4,-22! 40,13! 44,15! 2,15! -2,-6!', { rough: 1 }).fill(g, INK); feather('2,-12 2,0 2,13', { n: 7, len: [8, 22], w: 5, dir: Math.PI, flat: 1 }).fill(g, INK); brush('-41,15,2 0,18,5 41,15,2', { rough: 0.5 }).fill(g, glow); dot(g, 0, 18, 11, 8, INK); dot(g, 0, 18, 8.6, 6.4, glow); });
      seed(21800); g.fillStyle = INK; g.fillRect(-560, -36, 1120, 60); brush(`${-e - 30},-37,4 -200,-39,5 200,-37,4 ${e + 30},-38,5`, { rough: 1.2 }).fill(g, far); if (v.side) { g.fillStyle = hot; g.fillRect(-500, 0, 1000, 4.6); } else brush('-480,3,4 -240,2,5 -60,3,3 180,2,5 480,3,4', { rough: 1.2 }).fill(g, hot);
      g.restore();
    });
  }
  /* the one the school has always had. 0,0 is the middle of its ribs */
  function bones(g, white, far, dim, c) {
    blot('-44,-104! 44,-106! 46,130! -46,130!', { rough: 2 }).fill(g, INK); brush('0,-116,3 1,-96,3', { rough: 0.3 }).fill(g, far);
    brush('0,-38,8 2,0,8 0,60,8', { rough: 1.6 }).fill(g, far); for (let i = 0; i < 5; i++) { const y = -24 + i * 13, w = 27 - Math.abs(i - 1.6) * 3; for (const d of [-1, 1]) brush(`${d * 3},${y},4 ${d * w},${y + 1},5 ${d * (w - 3)},${y + 11},1.6`, { rough: 0.7 }).fill(g, d < 0 ? white : far); } brush('-34,-34,6 0,-38,5 34,-33,6', { rough: 0.6 }).fill(g, far); for (const d of [-1, 1]) brush(`${d * 35},-34,6 ${d * 40},8,5 ${d * 34},46,4`, { rough: 0.8 }).fill(g, d < 0 ? white : far);
    const s = form('-24,-76 -18,-96 0,-103 18,-96 24,-76 18,-62! 12,-58! 11,-46! -11,-46! -12,-58! -18,-62!', { w: [1.8, 3.4], rough: 0.6 }); s.draw(g, white, INK); s.within(g, () => { blot('6,-110! 14,-76 4,-40! 40,-40! 40,-110!', { rough: 1 }).fill(g, INK); feather('8,-104 14,-76 6,-46', { n: 9, len: [5, 15], w: 5, dir: Math.PI, flat: 1 }).fill(g, INK); dot(g, -11, -76, 6.6, 7.6, INK); dot(g, 9, -76, 6.6, 7.6, INK); blot('-3,-61! 0,-67! 3,-61!', { step: 1 }).fill(g, INK); for (let x = -7; x < 10; x += 5) brush(`${x},-55,1.6 ${x},-46,1.6`, { rough: 0.1 }).fill(g, INK); }); brush('16,-98,1 23,-78,2.6 17,-62,1', { rough: 0.4 }).fill(g, far);
    brush('-20,-34,1.6 -26,4,1.6', { rough: 0.2 }).fill(g, far); brush('20,-34,1.6 26,2,1.6', { rough: 0.2 }).fill(g, far); at(g, 0, 22, -0.05, 1, () => { blot('-32,-20! 36,-22! 37,22! -30,23!', { rough: 0.8 }).fill(g, INK); form('-34,-21! 33,-23! 34,18! -33,20!', { w: [1.4, 3.4], rough: 0.7 }).draw(g, white, INK); letters(g, 'NOT', 0, -11, 17, 0, INK); letters(g, 'KEVIN', 0, 7, 20, 0, c ? C.hot : INK); });
  }
  const SHY = { hurt: 1, rattled: 1, windup: 1, attack: 1, roar: 1, crossed: 1, dread: 1 };
  function classroom(g, t, s) {
    klass = true; seep(g, t, s); const f = s.flood || 0, peep = g.canvas.width < 16, v = Stage.view, H = stand(v), up = wet.k[GLASS], on = up > 0.5;
    if (L.lime.dirty && (f > 0.01 || (s.mood === 'idle' && s.moodT > 1.2))) L.lime.paint(); else if (L.loud.dirty && (f > 0.3 || (s.mood === 'idle' && s.moodT > 1.2))) L.loud.paint(); if (f > 0.1 && !Z.asked) { Z.asked = true; Z.late.forEach((q) => q.bake()); }       // the other room, and she in colour, while she is only sitting there
    if (up < 1) lay(g, L.room);
    const k = clamp((f - 0.02) / 0.27); if (up < 1 && k > 0 && (!L.lime.dirty || peep)) { g.save(); g.beginPath(); H.jars.forEach(([x, y, z], i) => { const h = 112 * z * clamp(k * 1.25 - i * 0.12) + 2; g.rect(x - 46 * z, y + 8 - h, 92 * z, h); }); g.clip(); lay(g, L.lime); g.restore(); }
    if (up > 0) { g.save(); if (up < 1 && wet.at) { front(g, GLASS, 0); g.clip(); } lay(g, L.loud); g.restore(); }
    g.fillStyle = INK; g.fillRect(-560, 9, 1120, Math.max(0, v.b) + 60);
    // who is in there. They look at you, and now and then at each other
    const aside = Math.sin(t * 0.43) > 0.86 ? 1 : 0, lx = aside ? 0.9 : clamp(s.look.x / 260, -1, 1), ly = aside ? 0 : 0.5, white = on ? C.pale : PAPER; H.jars.forEach(([x, y, z, kind], i) => {
      if (kind === 'frog') return; const lid = Math.abs((t + i * 1.7) % 5.3 - 2) < 0.09 ? 0.08 : SHY[s.mood] ? 1.14 : 1, iris = on ? C.hot : INK;
      if (kind === 'dont') { const X = x + 2 * z, Y = y + (-49 + 1.6 * Math.sin(t * 1.1)) * z; dot(g, X, Y, 13.5 * z, 13 * z * lid, white); dot(g, X + lx * 4.4 * z, Y + ly * 3 * z, 7 * z * (2.1 - lid), 7 * z * (2.1 - lid) * Math.min(1, lid), iris); if (lid > 0.5) { dot(g, X + lx * 4.4 * z, Y + ly * 3 * z, 3.6 * z, 4 * z, INK); dot(g, X + lx * 4.4 * z - 3 * z, Y + ly * 3 * z - 3 * z, 1.8 * z, 1.8 * z, white); } }
      else for (const [dx, dy, r] of [[2, -38, 7], [16, -43, 6]]) { const X = x + dx * z, Y = y + dy * z; dot(g, X, Y, r * z, r * z * lid, white); dot(g, X + lx * 2.2 * z, Y + ly * 2 * z, r * 0.46 * z, r * 0.5 * z * Math.min(1, lid), INK); }
    });
  }

  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  /* ================================================================ MOVING
     A pose says where everything belongs, WAY says how it gets there: [seconds it waits, how hard it is pulled, how soon it is quiet again (1: no
     overshoot), how far it goes the wrong way first]. When the mood changes, the distance between what is on screen and what the new pose wants is let
     go like a spring, every part by itself: eyes, head, elbow, hand, and what hangs on something last. So nothing pops, and nothing starts and stops
     together. 'cut' is for what is there or not there */
  const WAY = {
    eyes: [0, 44, 0.9, 0], face: [0.03, 30, 0.6, 0], head: [0.035, 20, 0.5, 0.4], body: [0.055, 15, 0.52, 0.3], elbow: [0.015, 20, 0.64, 0.3], hand: [0.05, 19, 0.54, 0.5], wrist: [0.085, 19, 0.34, 0.6],
    loose: [0.08, 13, 0.36, 0.3], soft: [0, 17, 1, 0], slow: [0, 8, 1, 0], sheet: [0.02, 13, 0.62, 0], cut: [0.03],
  }, ARC = [0.86, 1.16, 1, 0.94];
  const flat = (a, out = []) => { if (typeof a === 'number') out.push(a); else for (const k in a) flat(a[k], out); return out; };
  const pack = (a, v, q = { i: 0 }) => { if (typeof a === 'number') return v[q.i++]; if (Array.isArray(a)) return a.map((b) => pack(b, v, q)); const o = {}; for (const k in a) o[k] = pack(a[k], v, q); return o; };
  /* one step of a spring that wants to be at 0, worked out exactly, so it does not matter how long the step is: [x from x, x from v, v from x, v from v] */
  function spring(w, z, dt) { const a = z * w, d = w * Math.sqrt(1 - Math.min(0.9999, z * z)), e = Math.exp(-a * dt), c = Math.cos(d * dt), s = Math.sin(d * dt) / d; return [e * (c + a * s), e * s, -e * w * w * s, e * (c - a * s)]; }
  /* base: a complete pose. poses: {mood: what differs, or (seconds in it, t, s) => what differs}. part: which WAY each key goes. tempo: {mood: [faster, wind back, quiet, {key: [faster, quiet]}]}.
     returns pose(s, t, mood?, seconds?). Asked at some other time than the last one (somebody takes a picture for the yearbook), it answers without losing its place */
  function mover(base, poses, part, tempo = {}) {
    const keys = Object.keys(base), off = {}, vel = {}, free = {}; let now = null, hold = null, mood = null, since = 0, was = 0, last = 0, stray = -1;
    const want = (m, mt, t, s) => { const p = poses[m]; return F.mix(base, typeof p === 'function' ? p(mt, t, s) : p, 1); };
    function pose(s, t, m = s.mood, mt = s.moodT) {
      if (!poses[m]) m = 'idle'; if (now && t === last && m === mood && mt === was) return now;
      const goal = want(m, mt, t, s);
      if (now && t < last - 1e-4) { const again = stray >= 0 && t > stray && t - stray < 0.4; stray = t; if (!again) return goal; now = null; } stray = -1;
      const fresh = m !== mood || mt < was - 1e-4, dt = now ? Math.min(4, !fresh ? Math.max(t - last, mt - was) : t > last && t - last < 0.1 ? Math.min(mt, t - last) : mt) : 0; if (!now) { now = goal; mood = m; was = mt; last = t; since = 9; for (const k of keys) { off[k] = flat(goal[k]).fill(0); vel[k] = off[k].slice(); free[k] = 1; } return now; }      // (a small act that ends in the middle of a mood hands over to it: then one frame has gone by, not the whole age of the mood)
      if (fresh) { pose.from = mood; hold = now; since = 0; for (const k of keys) free[k] = 0; } mood = m; was = mt; last = t; since += dt; const [fast0, wind, quiet0, own] = tempo[m] || [1, 1, 1], out = {}; pose.mood = m; pose.since = since;
      for (const k of keys) {
        const [wait0, pull, z0, back] = WAY[part[k] || 'soft'], mine = own && own[k], fast = fast0 * (mine ? mine[0] : 1), quiet = quiet0 * (mine ? mine[1] : 1), wait = wait0 / fast; if (!pull) { out[k] = since >= wait || !hold ? goal[k] : hold[k]; continue; }
        if (since < wait) { out[k] = hold[k]; continue; }
        const g = flat(goal[k]), x = off[k], v = vel[k], two = g.length === 2 || k === 'lens', w0 = pull * fast; let step = dt; if (!free[k]) { const h = flat(hold[k]); for (let i = 0; i < g.length; i++) { x[i] = h[i] - g[i]; v[i] = x[i] * back * wind * w0; } free[k] = 1; step = since - wait; }
        let q = null; for (let i = 0; i < g.length; i++) { if (x[i] === 0 && v[i] === 0) continue; if (!q || two) q = spring(two ? w0 * ARC[i] : w0, Math.min(1, z0 * quiet), step); const a = x[i], b = v[i]; x[i] = a * q[0] + b * q[1]; v[i] = a * q[2] + b * q[3]; if (Math.abs(x[i]) < 1e-4 && Math.abs(v[i]) < 1e-3) x[i] = v[i] = 0; g[i] += x[i]; }      // sideways and up arrive at different times: a hand moves in an arc
        out[k] = pack(goal[k], g);
      }
      return (now = out);
    }
    pose.since = 9; pose.mood = 'idle'; pose.from = 'idle'; return pose;
  }
  /* something that hangs on something else and is always late: (t, where the other one is) -> where this one is */
  function late(pull, quiet) { let x = null, v = 0, last = 0; const f = (t, to) => { const dt = t - last; last = t; if (x === null || dt < 0 || dt > 0.3) { x = to; v = 0; } else if (dt > 0) { const [a, b, c, d] = spring(pull, quiet, dt), o = x - to; x = to + o * a + v * b; v = o * c + v * d; } return x; }; f.kick = (n) => { v += n; }; return f; }
  /* what somebody does while it is your turn: now and then one of the acts {name: seconds}, a different one first every time. and s.load works on their nerves */
  function player(pose, worry, acts, wait) {
    const nerve = late(7, 1), names = Object.keys(acts), round = names.reduce((n, k) => n + wait + acts[k], 0); let was = null, turns = 0;
    return (s, t) => {
      const idle = s.mood === 'idle' && !s.morph; if (s.mood !== was) { was = s.mood; if (idle) turns++; }
      let m = s.mood, mt = s.moodT; const n = nerve(t, idle || m === 'smug' || m === 'think' ? s.load || 0 : 0);
      if (idle && n < 0.25) { let u = mt % round, i = turns; for (;;) { const k = names[i++ % names.length]; if (u < wait) break; u -= wait; if (u < acts[k]) { if (!(s.calm && k === 'stare')) { m = k; mt = u; } break; } u -= acts[k]; } }
      return worry(pose(s, t, m, mt), n, t);
    };
  }
  const near = (n, p) => { const a = smooth(0.08, 0.3, n), b = smooth(0.34, 0.62, n), c = smooth(0.64, 1, n); return [b, c, Math.max(a * p, c * 0.92)]; };       // the smile, the nerves, the glance at the page
  const glance = (t, b) => { const u = (t * 0.55) % 1; return smooth(0.28, 0.36, u) * (1 - smooth(0.56 + 0.2 * b, 0.68 + 0.2 * b, u)); };
  const wince = (p) => (p.since > 0.02 && p.since < 0.12 && /think|windup|idle|dread|snail|consult|water|bee/.test(p.mood) ? 1 : 0);          // a blink on the big turns
  /* a drop of sweat on its way down a temple */
  const bead = (g, t, x, y, k, fill, ink) => { if (k < 0.05) return; const u = (t * 0.4) % 1, r = 7 * k * (0.7 + 0.3 * smooth(0, 0.3, u)) * (1 - smooth(0.86, 1, u)); if (r > 0.8) F.drop(g, x - 4 * u, y + 58 * u * u, r, Math.PI / 2, fill, ink); };

  /* ================================================================ BEA
     Head space: 0,0 is the middle of her face; the head hangs at scene -4,-190.
       head   x y turn size      open  round eyes [l, r], joy, wince      brow [up, slant]      smile as Mother Nature's (it is the same mouth)
       lens   centre x, y (scene), radius, angle of the handle, zoom, crack     free 1: nobody is holding it      wild  plaits stand up      gloom
       note   the mouse: [alarm, nibbling, applause], pop: how far it is out of the pocket      tongue out      grip, drum, sink */
  const KID = {
    idle: {
      x: 0, y: 0, turn: -0.05, size: 1, open: [0.74, 0.8], joy: 0, wince: [0, 0], iris: 1, lead: [0, 0, 0], brow: [[4, 0.1], [2, 0]], gloom: 0,
      smile: { w: 39, up: 11, open: 9, skew: 0.35 }, lens: [46, -200, 64, 1.12], zoom: 2, crack: 0, beam: 0, over: 0, elbow: [250, 6], wild: 0, note: [0, 1, 0], pop: 8, tongue: 0, grip: 0, drum: 1, sink: 0, shoulders: 0, stare: 0, aim: 0, cross: 0, bead: 0,
    },
    /* idle, two ways, and each time the glass comes down and there she is: come here. and what do you think */
    stare: { stare: 1, drum: 0, open: [1.12, 1.12], lens: [152, -124, 54, 1.3], elbow: [254, 14] },
    consult: (mt, t) => ({ x: -12, y: 8, turn: -0.12, open: [0.6, 0.7], lead: [0.1, 1, 1], brow: [[-2, 0.3], [9, -0.3]], smile: { w: 24, up: 5, open: 3, skew: 0.8 }, lens: [-2, -60, 57, 0.2], zoom: 1.55, elbow: [252, -20], note: [0, 1, 0], pop: 22 + 4 * Math.sin(mt * 9) }),
    /* so you can see it better */
    smug: (mt, t) => ({ y: -26 - Math.abs(Math.sin(t * 6)) * 4, turn: 0.1, open: [0, 0], joy: 1, brow: [[8, -0.2], [8, -0.2]], smile: { w: 41, up: 15, open: 12 + Math.abs(Math.sin(t * 6)) * 5, skew: 0.2 }, lens: [-6 + Math.sin(t * 1.4) * 5, -138, 68, 0.68], aim: 1, zoom: 2, note: [0, 0, 0.9], pop: 6, shoulders: -8 }),
    /* a second opinion */
    think: (mt, t) => ({ x: -14, turn: -0.14, y: 0, open: [0.5, 0.62], lead: [0.12, 1, 1], brow: [[-3, 0.5], [12, -0.3]], smile: { w: 20, up: 2, open: 1, skew: 1 }, lens: [-3 + Math.sin(t * 1.1) * 3, -60, 57, 0.2], zoom: 1.55, elbow: [252, -20], note: [0, 1, 0], pop: 24, stare: 0 }),
    rattled: (mt, t) => ({ y: -12, turn: 0.05 + Math.sin(t * 33) * 0.008, open: [1.2, 1.2], iris: 0.42, brow: [[17, -0.6], [17, -0.6]], smile: { w: 28, up: -6, open: 14 + Math.sin(t * 28) * 2, skew: 0 }, lens: [44 + Math.sin(t * 35) * 2, -210, 68, 1.12], zoom: 1.8, wild: 1, note: [1, 0, 0], pop: 14, grip: 1, drum: 0, shoulders: -10, stare: 0 }),
    /* a grimace, at twice life size, for science */
    hurt: (mt, t, s) => {
      const b = force(s), k = smooth(0.6, 1.2, mt), w = mt > 0.32 && !Stage.calm ? Math.sin(t * 35) : 0;
      return { x: 2 + w * 2, y: -24 - 6 * b, turn: -0.07 + w * 0.01, size: 1, open: [0, 1.25], iris: 0.34, wince: [1, 0], lead: [0.1, 1, 1], brow: [[-6, 0.6], [24, -0.8]], smile: { w: 34 + 5 * b, up: -9 - 4 * b, open: 20 + 13 * b + w, skew: -0.3 }, lens: [2 + w * 2, -114 + 8 * k, 60 + 17 * b, 0.86], zoom: 1.75 + 0.4 * b, aim: 1, crack: b > 0.45 ? 1 : 0, elbow: [252, 20], wild: 0.7 + 0.3 * b, note: [1, 0, 0], pop: 10, grip: 1, drum: 0, stare: 0 };
    },
    /* behind the glass, where one can see twice as well how frightened she is */
    dread: (mt, t) => ({ x: Math.sin(t * 37) * 1.4, y: -20, turn: Math.sin(t * 33) * 0.008, open: [1.22, 1.22], iris: 0.4, brow: [[20, -0.7], [20, -0.7]], smile: { w: 18, up: -4, open: 3, skew: 0 }, lens: [2 + Math.sin(t * 37) * 1.4, -206, 96, 0.98], zoom: 1.32, wild: 0.8, note: [1, 0, 0], pop: 4, grip: 1, drum: 0, shoulders: -10, stare: 0 }),
    /* a specimen may not touch the scientist */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.6], [0.3, 0.5]]), w = Math.exp(-Math.max(0, mt - 0.06) * 9); return { x: 26 * j, y: 20 * j - 6, turn: 0.2 * j - 0.03, open: [1.24, 1.14], iris: 0.72, cross: smooth(0.05, 0.17, mt), brow: [[20, -0.5], [2, 0.6]], smile: { w: 15, up: -7, open: 1.5, skew: 0.3 }, lens: [1 + 14 * w, -58 - 20 * w, 58, 0.2 + 0.3 * w], zoom: 1.55, elbow: [252, -20], wild: 0.95 * w + 0.12, note: [1, 0, 0], pop: 26, grip: 1, drum: 0, shoulders: -10 }; },
    /* ants know this one */
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt), j = Stage.calm ? 0 : k;
      return { x: -26, y: 14, turn: -0.08, size: 1.06, open: [0.92, 0.92], iris: 0.5, brow: [[-9, 0.9], [-9, 0.9]], gloom: 1, smile: { w: 46, up: 15, open: 14, skew: 0 }, lens: [132 + Math.sin(t * 41) * 1.6 * j, -204 + Math.sin(t * 37) * 1.6 * j, 60, 1.05], beam: k, wild: 0.4, note: [0.7, 1, 0], pop: 4, grip: 1, drum: 0, shoulders: -8, stare: 0 };
    },
    /* a closer look: the glass hits, rings, and what is behind it goes over you from one side to the other */
    attack: (mt) => { const q = Math.max(0, mt - 0.33), ring = q && !Stage.calm ? Math.exp(-q * 9) * Math.sin(q * 58) : 0, L = track(mt, [[0, [132, -204, 60, 1.05]], [0.24, [182, -268, 58, 1.2]], [0.33, [20, -146, 112, 0.92], 1], [0.75, [22, -142, 112, 0.92]], [1, [46, -200, 64, 1.12]]]); return {
      x: track(mt, [[0, -26], [0.24, -10], [0.33, 0, 1], [1, 0]]), y: track(mt, [[0, 14], [0.24, -18], [0.33, 26, 1], [0.75, 22], [1, 0]]), size: track(mt, [[0, 1.06], [0.24, 0.95], [0.33, 1.2, 1], [0.75, 1.18], [1, 1]]), open: [1.2, 1.2], iris: 0.62, brow: [[4, 0.7], [4, 0.7]], gloom: track(mt, [[0.2, 1], [0.32, 0]]),
      smile: { w: 44, up: 13, open: track(mt, [[0, 14], [0.24, 26], [0.33, 44, 1], [0.8, 38], [1, 12]]), skew: 0 }, lens: [L[0] + 10 * ring, L[1] + 6 * ring, L[2] + 3 * ring, L[3]], lead: [track(mt, [[0.44, 0.1], [0.5, -0.8, 1], [0.6, -0.8], [0.66, 0.8, 1]]), 0.3, mt > 0.4 && mt < 0.86 ? 1 : 0], zoom: 1.75, over: mt > 0.28 && mt < 0.86 ? 1 : 0, wild: 0.8, note: [1, 0, 0], grip: 1, drum: 0, stare: 0,
    }; },
    roar: (mt, t) => ({ y: -14 + Math.sin(t * 26) * 3, turn: 0.14 + Math.sin(t * 4) * 0.04, size: 1.05, open: [0, 0], joy: 1, brow: [[9, -0.3], [9, -0.3]], smile: { w: 46, up: 17, open: 54 + Math.sin(t * 26) * 5, skew: 0 }, lens: [172, -128 + Math.sin(t * 13) * 5, 54, 1.3], wild: 0.7, note: [0.8, 0, 0], pop: 8, grip: 1, drum: 0, shoulders: -10, stare: 0 }),
    /* a possum could learn from this */
    dying: (mt, t) => {
      const k = smooth(2.1, 4, mt), peek = mt > 0.86 && mt < 1.42 ? 1 : 0;
      return { x: track(mt, [[0, 0], [0.16, 24], [0.36, -34, true], [3, -40]]), y: track(mt, [[0, -14], [0.16, -10], [0.36, 16, true], [3, 20]]), turn: track(mt, [[0, 0], [0.16, 0.24], [0.36, -0.56, true], [3, -0.58]]), open: [mt < 0.16 ? 1.2 : 0, mt < 0.16 ? 0.5 : 0.62 * peek], iris: 0.7, wince: [0, 0], lead: [0.35, 0.7, peek], brow: [[12, -0.7], [12 + 9 * peek, -0.7]], smile: { w: 25, up: -4, open: 8, skew: 0.3 }, tongue: 1, lens: [170, 150, 52, 2.2], crack: 1, wild: 0, note: [0, 0, 1], pop: 26, drum: 0, sink: 250 * k * k, stare: 0 };
    },
  };
  const KID_PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', open: 'eyes', joy: 'eyes', wince: 'cut', iris: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', smile: 'face', lens: 'hand', elbow: 'elbow', crack: 'cut', over: 'cut', wild: 'loose', pop: 'loose', tongue: 'cut', shoulders: 'body', stare: 'slow',
  };
  const TEMPO = { hurt: [3.4, 0, 1.5], crossed: [3.6, 0, 1.4], dread: [1.7, 0.3, 1.2], rattled: [1.6, 0.4, 1.1], attack: [2.6, 0, 1.4], dying: [2.6, 0, 1.3], roar: [1.3, 0.9, 1.1], windup: [0.95, 1.1, 1.15, { up: [0.6, 1] }], think: [0.8, 0.7, 1.2], smug: [0.9, 0.8, 1.15], idle: [0.85, 0.6, 1.2], consult: [0.7, 0.7, 1.25], stare: [0.8, 0.5, 1.2], water: [0.7, 0.8, 1.25] };
  /* s.load, Bea: she looks at it, the grin sets hard, then the lens comes down to her chest and she holds on to it, and to the mouse behind it */
  function kidWorry(p, n, t) {
    if (n < 0.02) return p; const [b, c, peek] = near(n, glance(t, smooth(0.34, 0.62, n))), m = p.smile, j = Stage.calm ? 0 : c * Math.sin(t * 37) * 1.3;
    return { ...p, x: lerp(p.x, -26, c) + j * 0.5, y: lerp(p.y, -16, c) + 5 * peek * (1 - c), turn: lerp(p.turn, -0.15, c), size: p.size * (1 - 0.05 * c), joy: p.joy * (1 - Math.max(b, peek)), open: p.open.map((o) => lerp(lerp(o, 0.8, peek), 1.2, Math.max(b * 0.6, c))), iris: p.iris * (1 - 0.5 * Math.max(b * 0.5, c)), lead: F.mix(p.lead, [0.22, 1, 1], peek), brow: p.brow.map((q) => [lerp(q[0], 18, b), lerp(q[1], -0.5, b)]),
      smile: { w: lerp(m.w, 37, b), up: lerp(m.up, 5 - 8 * c, b), open: lerp(m.open, 13 + 3 * c, b), skew: m.skew * (1 - b) }, lens: F.mix(p.lens, [1 + j, -44, 58, 0.2], c), elbow: F.mix(p.elbow, [250, -16], c), pop: lerp(p.pop, 24, c), note: F.mix(p.note, [1, 0, 0], c), wild: Math.max(p.wild, 0.55 * c), grip: Math.max(p.grip, 0.3 * b + 0.7 * c), drum: p.drum * (1 - b), shoulders: p.shoulders - 12 * c, stare: p.stare * (1 - b), bead: b };
  }
  const PALM = { fill: PAPER, ink: INK, nail: INK, hi: PAPER, nails: true }, POLISH = { ...PALM, nail: C.hot }, palm = () => tint(SKIN, PALM, POLISH);

  function buildBea() {
    seed(20100); Z = { look: F.gaze(240), root: late(15, 0.9), dragX: late(12, 0.3), dragY: late(13, 0.3) }; Z.move = mover(KID.idle, KID, KID_PART, TEMPO); Z.pose = player(Z.move, kidWorry, { stare: 2.7, consult: 1.9 }, 3);
    Z.face = form('0,-94 -50,-86 -84,-48 -93,2 -84,46 -52,80 -4,93 46,83 80,48 91,4 82,-46 48,-86', { w: [1.6, 4.4], shade: 0.6 });
    Z.moon = blot('70,-110! 78,-78 74,-66! 54,-54! 74,-40 79,-8 73,22! 55,36! 65,50! 37,59! 41,72! 6,84! -26,104! 200,110! 200,-110!');       // the leaves behind her throw it, and it has the edge of one
    const cap = '3,-112! -46,-120 -96,-94 -118,-44 -114,14 -98,46! -88,10 -78,-28 -48,-58 -18,-74 3,-80!';
    Z.comb = merge(feather('73,-108 79,-80 74,-66', { n: 7, len: [6, 16], w: 6, dir: Math.PI - 0.2, flat: 1 }), feather('75,-52 80,-20 78,6', { n: 9, len: [5, 11], w: 5, dir: Math.PI, flat: 1 }), feather('74,24 57,37 64,51 38,60 41,73 8,85', { n: 19, len: [6, 21], w: 6, dir: Math.PI + 0.35, flat: 1 }));       // and it is combed into the light
    Z.cap = both(cap).map((q) => form(q, { w: [2.6, 6.5], shade: 0.8, rough: 0.8 }));
    Z.hairs = [merge(...['-10,-98,3 -56,-90,15 -94,-52,16 -104,12,5|5', '-6,-84,2 -44,-74,10 -76,-44,10 -94,-6,4|4'].map((q) => { const [a, n] = q.split('|'); return bristles(a, { n: +n, w: 1.7 }); })), bristles('10,-98,3 50,-92,14 86,-60,14 104,-10,4', { n: 5, w: 1.7 })]; Z.capFe = feather('64,-122 84,-94 86,-50 74,-14', { n: 13, len: [7, 24], w: 6, dir: Math.PI - 0.4, flat: 1 });
    const strands = ['-4,-101,.8 -52,-101,5 -94,-62,5 -106,-8,4 -103,30,.8', '-5,-90,.8 -42,-86,4.4 -78,-54,4.6 -93,-10,3.6 -97,18,.8'];      // combed, once, in September
    Z.strands = [all(strands, brush), all(strands.map(mirror), brush)];
    Z.gloom = blot('-130,-120! 130,-120! 120,30! 96,40 78,16! 60,34 40,10! 24,30 4,10! -14,30 -34,8! -52,32 -70,12! -88,38 -120,20!', { rough: 1 });
    Z.capSh = blot('60,-140! 84,-94 86,-50 72,-12! 72,70! 200,70! 200,-140!');
    Z.nose = brush('-9,14,.8 -12,22,3.4 -5,27,4 1,24.5,2.8 7,27,4 12,21,3.2 8,13,.8');
    Z.plaster = form('-21,-6! 20,-8! 23,5! -19,8!', { w: [1.4, 3], rough: 0.5 }); Z.plasterLn = merge(brush('-9.5,-9,2.6 -8,10,2.6'), brush('9.5,-10,2.6 11,8,2.6'));
    Z.freckles = merge(...[[-72, 27, 2.7], [-62, 33, 2.4], [-70, 40, 2.7], [-59, 45, 2.4]].map(([x, y, r]) => blot(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, { step: 1 })));
    // hair in ropes
    Z.lobeHairs = merge(bristles('2,-24,3 -6,-4,14 5,25,4', { n: 4, w: 1.6 }), brush('12,-20,.8 13,-4,3 9,10,.8', { rough: 0.3 }));
    Z.lobe = form('4,27! -11,14 -17,-6 -7,-27! 10,-24 18,-4 15,15!', { w: [2.6, 5.6], shade: 0.8, rough: 0.5 }); Z.lobeLn = blot('4,33! -13,16 -20,-4 -18,-14! -8,0 3,10 21,13! 19,24!');
    Z.tuft = form('-9,4! -18,-20 -12,-40 -3,-58! 1,-38! 13,-50! 17,-22 9,4!', { w: [1.8, 4] }); Z.bow = form('0,0! -22,-13 -25,11! 0,3! 23,13 26,-11!', { w: [1.8, 3.6], rough: 0.5 });
    Z.leaf = form('0,0! 9,-11 26,-13 42,-2! 26,9 10,8', { w: [1.4, 3.4], rough: 0.5 });
    // body, scene space
    Z.tee = form('-152,60! -150,-16 -126,-58 -84,-80 -42,-90 0,-78 44,-90 86,-80 128,-56 152,-14 156,60!', { w: [2, 5.5], rough: 0.8 });
    Z.teeLn = all(['-44,-88,.8 -14,-66,4.4 24,-66,4.6 46,-88,.8', '-112,-40,.4 -100,-10,3.4 -104,30,.5', '-128,-30,.4 -120,0,2.6 -124,30,.5'], brush, { rough: 0.4 });
    Z.teeSh = merge(blot('92,-94! 72,60! 200,60! 170,-94!'), feather('93,-90 82,-20 74,50', { n: 17, len: [4, 11], w: 5, dir: Math.PI + 0.2, flat: 1 })); Z.teeFe = merge(feather('-66,-88 -72,-50 -64,0 -76,50', { n: 15, len: [6, 22], w: 5, dir: Math.PI - 0.3, flat: 1 }), bristles('-140,-30,4 -116,-4,16 -112,40,6', { n: 5, w: 2 }));       // what her straps throw on it
    Z.denim = hatch('-58,-46! 54,-48! 64,58! -70,58!', { a: 0.9, s: 6, w: 1.7, dash: 15, fray: 9 }); Z.seam = merge(...['-58,-49', '-34,-50', '-10,-51', '14,-51', '38,-52'].map((q) => { const [x, y] = q.split(',').map(Number); return brush(`${x + 4},${y + 1},2 ${x + 15},${y},2`, { rough: 0.2 }); }));
    Z.neck = blot('-66,-124! -72,-88! -52,-46! 50,-46! 72,-88! 84,-124!');      // down to the bib, and from strap to strap: no splinters of shirt
    Z.bib = form('-66,-58! 60,-60! 72,60! -80,60!', { w: [2.4, 4], rough: 0.8 }); Z.straps = merge(brush('-54,-52,21 -72,-76,20 -94,-92,17', { rough: 0.7 }), brush('50,-54,21 70,-78,20 92,-92,17', { rough: 0.7 }));
    Z.pocket = form('-42,-19! 36,-21! 41,60! -46,60!', { w: [2, 3], rough: 0.7 }); Z.pocketLn = brush('-47,60,3.4 -43,-10,3.4! 37,-12,3.4! 42,60,3.4');
    Z.ham = buildMouse(20900, { ink: INK, pale: PAPER, hot: INK });
    Z.sprites = []; const two = [PAPER, C.hot];
    Z.lobes = cel(Z.sprites, two, (g, c) => { Z.lobe.draw(g, c, INK); Z.lobe.within(g, () => Z.lobeHairs.fill(g, INK)); Z.lobeLn.fill(g, INK); }, [-28, -36, 30, 42], 1.6);
    Z.faces = cel(Z.sprites, two, (g, c) => { Z.face.draw(g, PAPER, INK); Z.face.within(g, () => { if (c !== PAPER) for (const d of [-1, 1]) dot(g, d * 58, 32, 20, 17, c); Z.moon.fill(g, INK); Z.comb.fill(g, INK); Z.freckles.fill(g, INK); }); }, [-108, -108, 106, 108], 1.3);
    Z.caps = cel(Z.sprites, two, (g, c) => Z.cap.forEach((f, i) => { f.draw(g, c, INK); f.within(g, () => { Z.hairs[i].fill(g, INK); if (i) { Z.capSh.fill(g, INK); Z.capFe.fill(g, INK); } }); Z.strands[i].fill(g, INK); }), [-130, -160, 130, 90], 1.3);
    Z.tees = cel(Z.sprites, [PAPER, C.deep], (g, c) => { tube(g, [[-120, -30, 62], [-186, 0, 58], [-240, 52, 50]], PAPER, { w: [2, 6] }); tube(g, [[-112, -36, 76], [-164, -14, 78]], c, { w: [2, 6], blunt: 0.2 }); Z.tee.draw(g, c, INK); Z.tee.within(g, () => { Z.teeSh.fill(g, INK); Z.teeFe.fill(g, INK); }); Z.teeLn.fill(g, INK); }, [-280, -110, 172, 90], 1.1);
    Z.bibs = cel(Z.sprites, [PAPER, C.accent], (g, brass) => { Z.straps.fill(g, INK); Z.bib.draw(g, INK, brass); Z.denim.fill(g, brass === PAPER ? DIM : MOSS); Z.seam.fill(g, brass); for (const d of [-1, 1]) { dot(g, d * 53 - 3, -47, 8.4, 8.4, brass); dot(g, d * 53 - 3, -47, 4.4, 4.4, INK); } }, [-116, -110, 116, 74]);
    Z.late = [Z.lobes[C.hot], Z.faces[C.hot], Z.caps[C.hot], Z.tees[C.deep], Z.bibs[C.accent]];
  }

  /* a round eye that has not blinked since the tadpoles. flip -1 for the viewer's right */
  function bugEye(g, x, y, flip, o) {
    const r = 23, open = clamp(o.open, 0, 1.25);
    g.save(); g.translate(x, y); g.scale(flip, 1);
    if (o.wince > 0.5) { line(g, [[-26, -13, 1.6], [-4, -3, 8], [20, 3, 9, 1], [0, 8, 7], [-22, 15, 1.4]], INK); g.restore(); return; }
    if (o.joy > 0.5) { line(g, [[-27, 11, 1.4], [-17, -6, 7], [1, -13, 9.5], [18, -5, 7.4], [26, 11, 1.4]], INK); for (const d of [0, 1]) line(g, [[-23 + d * 7, 0 - d * 6, 5], [-36 + d * 6, -8 - d * 8, 0.8]], INK); g.restore(); return; }
    if (open < 0.06) { line(g, [[-26, -1, 1.4], [-14, 8, 7], [4, 11, 8], [20, 6, 6], [26, 0, 1.2]], INK); for (const px of [-19, -10]) line(g, [[px, 7, 5], [px - 8, 19, 0.8]], INK); g.restore(); return; }
    const R = r * (open > 1 ? 1 + (open - 1) * 0.5 : 1), lid = lerp(R * 0.75, -R * 1.02, Math.min(1, open)), a = o.ang || 0;
    dot(g, 1.4, 1.6, R + 4.6, R + 4.4, INK); dot(g, 0, 0, R, R, o.glow || PAPER);
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    const q = 13.5 * o.iris, x0 = o.cross || 0, ix = lerp(o.look.x * 10 * flip, 12.5, x0), iy = lerp(o.look.y * 10, 7, x0); dot(g, ix, iy, q, q, INK); if (q > 6) { dot(g, ix, iy, q * 0.72, q * 0.72, o.glow || o.hue || PAPER); dot(g, ix, iy, q * 0.54, q * 0.54, INK); dot(g, ix - 4 * flip, iy - 5, q * 0.24, q * 0.26, PAPER); }
    if (open < 1) { g.beginPath(); g.moveTo(-R - 4, -R - 6); g.lineTo(R + 4, -R - 6); g.lineTo(R + 4, lid + a * 11 + 3); g.quadraticCurveTo(0, lid - 6 + a * 2, -R - 4, lid - a * 5 + 3); g.closePath(); g.fillStyle = o.skin || PAPER; g.fill(); }
    g.restore();
    if (open < 1) line(g, [[-R - 7, lid - a * 5 + 1, 0.8], [-R * 0.7, lid - a * 3 - 0.5, 6], [R * 0.2, lid - 3 + a * 3, 7], [R + 3, lid + a * 11 + 2, 2]], INK);
    for (const [k, l] of [[-2.92, 13], [-2.5, 15]]) { const px = Math.cos(k) * R, h = Math.sin(k) * R; line(g, [[px, h, 5.4], [px + Math.cos(k) * l, h + Math.sin(k) * l, 0.8]], INK); }
    if (o.bag !== false) line(g, [[-17, R + 7, 0.8], [2, R + 12.5, 3.8], [19, R + 5, 0.8]], INK);
    g.restore();
  }

  /* everything on the front of her head, so the lens can draw it again, bigger */
  function beaFace(g, t, s, p, lookAt, shut, lit, lean) {
    const m = { ...p.smile }; m.open += s.talk * 14 * Math.abs(Math.sin(t * 12)) + lit * 14; if (lean) { m.w += 14 * lean; m.up += 9 * lean; m.open += 4 * lean; m.skew *= 1 - lean; }
    const drop = Math.max(0, m.open - 15) * 0.9, jaw = (x, y, o) => { const k = smooth(20, 92, y); o[0] = x * (1 - drop * 0.0012 * k); o[1] = y + drop * k; }, dark = p.gloom > 0.5 || lit > 0.5, glow = lit > 0.3 ? s.glow || PAPER : null;
    if (!drop && Math.max(p.gloom, lit) <= 0) wash(g, SKIN, PAPER, C.hot, (c) => press(g, Z.faces, c)); else { Z.face.draw(g, PAPER, INK, jaw);
    Z.face.within(g, () => { const k = Math.max(p.gloom, lit); wash(g, SKIN, 0, C.hot, (c) => { if (c) for (const d of [-1, 1]) dot(g, d * 58, 32 + drop * 0.2, 20, 17, c); }); at(g, 24 * k, 0, 0, 1, () => { Z.moon.fill(g, INK, jaw); Z.comb.fill(g, INK, jaw); }); Z.freckles.fill(g, INK); if (k > 0.02) { g.save(); g.translate(0, (k - 1) * 130 - 30); Z.gloom.fill(g, INK); g.restore(); } }, jaw); }          // the shade stays over her eyes: when it comes down, the dark side of her face backs off from the grin
    for (const [i, d] of [[0, 1], [1, -1]]) {
      const x = -41 * d, y = -9; if (dark) dot(g, x, y, 30, 30, INK);
      bugEye(g, x, y, d, { open: lerp(lerp(p.open[i], 1.08, lean) * (1 - shut), 1.2, lit), joy: p.joy * (1 - lit), wince: p.wince[i] * (1 - lit), iris: p.iris * (1 - lean * 0.45 - lit * 0.5), ang: p.brow[i][1], look: lookAt, cross: p.cross, glow, hue: tint(SKIN, PAPER, C.accent), bag: !dark, skin: dark ? INK : PAPER });
    }
    F.brow(g, -42, -17, { up: p.brow[0][0], ang: p.brow[0][1], arch: 0.7, w: 0.9, s: 0.9 }, dark ? PAPER : INK);
    F.brow(g, 42, -17, { up: p.brow[1][0], ang: p.brow[1][1], arch: 0.7, w: 0.9, s: 0.9, flip: -1 }, dark ? PAPER : INK);
    Z.nose.fill(g, dark ? PAPER : INK); at(g, 1, 6, -0.12, 1, () => { Z.plaster.draw(g, tint(GEAR, PAPER, C.accent), INK); Z.plasterLn.fill(g, INK); for (const [x, y] of [[-3.6, -3], [4, -3.6], [-3, 3.6], [4.6, 3]]) dot(g, x, y, 1.6, 1.6, INK); });
    g.save(); g.translate(0, 47);
    if (p.tongue > 0.3) { tube(g, [[10, 2, 19], [14, 17, 21], [11, 33 + Math.sin(t * 2) * 2, 18]], tint(SKIN, PAPER, C.hot), { w: [1.8, 4] }); line(g, [[13, 9, 0.6], [14, 19, 2.4], [12, 28, 0.6]], INK); }
    smile(g, m, { ink: INK, teeth: PAPER, lip: INK, lp: 0.3, tongue: tint(SKIN, PAPER, C.hot), n: 7 }); g.restore(); bead(g, t, -67, -8, p.bead, PAPER, INK);
  }
  /* it was there when she woke up and it does the job */
  /* one plait. d -1 left, 1 right. up 0 calm .. 1 on end */
  function plait(g, t, d, up, look, dx = 0, dy = 0) {
    const w = Math.sin(t * 0.9 + d) * 5 * (1 - up), j = up * noise1(t * 30, d + 4) * 5, q = [[d * 92, 34, 36], [d * 138, 56 - up * 40, 44], [d * lerp(182, 176, up), 40 - up * 100 + w, 42], [d * lerp(209, 190, up) + j, 0 - up * 146 + w * 1.6, 36], [d * lerp(210, 186, up) + j, -36 - up * 164 + w * 2, 27]]; [0.12, 0.4, 0.8, 1.2].forEach((k, i) => { q[i + 1][0] += dx * k; q[i + 1][1] += dy * k; });
    wash(g, HAIR, PAPER, C.hot, (c) => braid(g, q, { gap: 0.44, pics: Z.lobes, fill: c, ink: INK }));        // on the dark side too all the way to her cheek: starting further out it hung in the air as soon as she turned her head
    const e = q[4], a = Math.atan2(e[1] - q[3][1], e[0] - q[3][0]) + Math.PI / 2;
    at(g, e[0], e[1] - 6, a, 0.92, () => { wash(g, HAIR, PAPER, C.hot, (c) => Z.tuft.draw(g, c, INK)); at(g, 0, 2, 0.1 * Math.sin(t * 2), 0.92, () => { Z.bow.draw(g, tint(GEAR, PAPER, C.accent), INK); dot(g, 0, 0, 5, 5, INK); }); });
  }

  function student(g, t, s) {
    klass = true;
    const p = Z.pose(s, t), calm = s.calm ? 0 : 1, lean = clamp(p.stare), lit = clamp((s.morph || 0) * 6), blow = s.hurt * s.hurt, still = 1 - lean, breath = Math.sin(t * 1.5) * still, sway = (Math.sin(t * 0.6) * 0.5 + Math.sin(t * 0.37 + 1) * 0.5) * still;
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * calm, p.sink - 8 * blow);
    // ---- body
    g.save(); g.translate(0, breath * -1.6 + p.shoulders);
    wash(g, TEE, PAPER, C.deep, (c) => press(g, Z.tees, c));
    g.translate(0, -(breath * -1.6 + p.shoulders)); Z.neck.fill(g, INK); g.translate(0, breath * -1.6 + p.shoulders);
    Z.bibs[tint(GEAR, PAPER, C.accent)].draw(g);
    pocket(g, t, s, p); g.restore();
    // ---- head
    const see = Z.look(s, t, -4, -190), hx = -4 + p.x + sway * 3 + see.x * 4 * still, hy = -190 + p.y - breath * 1.6 + lean * 8 - s.beat * 3, turn = (p.turn + sway * 0.025) * still * (1 - lit) + lean * -0.13, size = p.size * (1 - blow * 0.05) * (1 + lean * 0.09), lookAt = { x: lerp(see.x, p.lead[0], p.lead[2]) * (1 - lit), y: lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.32, lean) * (1 - lit) }, shut = lit > 0 || lean > 0.1 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 4.6), wince(Z.move), blow > 0.5 && s.mood !== 'dying' ? 1 : 0), up = Math.max(p.wild, lit * 0.9);
    const head = () => { g.translate(hx, hy); g.rotate(turn); g.scale(size, size); };
    const hair = (glass) => { wash(g, HAIR, PAPER, C.hot, (c) => press(g, Z.caps, c)); if (BT.Doodles) { const o = p.smile.open + (lean ? 4 * lean : 0); BT.Doodles.draw(g, t, { echo: glass, eyes: [[-41, -9, 25], [41, -9, 25]], mouth: [0, 45, Math.max(26, p.smile.w * 0.84)], chin: [0, 96 + Math.max(0, o - 15) * 0.9], brow: [0, -56, 50], top: [0, -92, 80, 62] }); } };
    g.save(); head(); const dx = clamp(Z.dragX(t, hx) - hx, -34, 34) * calm, dy = clamp(Z.dragY(t, hy) - hy, -30, 30) * calm; plait(g, t, -1, up, see, dx, dy); beaFace(g, t, s, p, lookAt, shut, lit, lean); plait(g, t, 1, up, see, dx, dy); hair(); g.restore();
    const lens = lensAt(p, t, still, breath, lean, hx, hy);
    const inside = () => { g.save(); head(); beaFace(g, t, s, p, lookAt, shut, lit, lean); hair(true); g.restore(); if (lens.y > -110) { g.save(); g.translate(0, p.shoulders); pocket(g, t, s, p); g.restore(); } };
    Z.held = [lens, inside, lit]; if (!onPage(p, lit)) loupe(g, t, s, p, lens, inside, lit);
    g.restore();
  }
  const onPage = (p, lit) => p.over >= 0.5 || (p.beam > 0.35 && lit <= 0);           // the glass, or what comes out of it, is over the page
  function pocket(g, t, s, p) {
    Z.ham.hot = tint(BUGS, INK, C.hot); g.save(); mouse(g, t, Z.ham, -3, 20 - p.pop, 1.3, p.note, { x: s.look.x / 200, cross: p.cross, in: p.pop < 18 }); g.restore();
    Z.pocket.draw(g, INK, INK); Z.pocketLn.fill(g, tint(GEAR, PAPER, C.accent));
  }
  function lensAt(p, t, still, breath, lean, hx, hy) {
    const L = p.lens, x = L[0] + Math.sin(t * 1.1) * 2.4 * still, y = L[1] + Math.sin(t * 0.8) * 2.4 * still - breath * 1.5 + lean * 6;
    return { x, y, r: L[2] * (1 + lean * 0.16), a: L[3], fx: lerp(x, hx + 3, p.aim), fy: lerp(y, hy + 56 + p.smile.open * 0.4, p.aim) };        // a frightened lens looks at the mouth, wherever that has got to
  }
  /* F.combed asks at every point which side is away from the light. An arm that lies exactly across the light changes its mind half way, and this one often does. Here the whole arm decides. With a hand at its end (till: how many steps long) the dark runs out at the wrist */
  function dusk(g, s, N, off, till = 0) {
    const n = s.length - till, d = N.reduce((a, v) => a + v[0] * 0.57 + v[1] * 0.82, 0) > 0 ? 1 : -1, to = (i, k) => g.lineTo(s[i][0] + N[i][0] * k * s[i][2] * d, s[i][1] + N[i][1] * k * s[i][2] * d);
    const [a, b] = s, back = (k) => g.lineTo(a[0] * 9 - b[0] * 8 + N[0][0] * k * a[2] * d, a[1] * 9 - b[1] * 8 + N[0][1] * k * a[2] * d);        // and round the elbow
    g.beginPath(); back(off); for (let i = 0; i < n; i++) to(i, till ? lerp(off, 0.52, smooth(n - 16, n - 1, i)) : off); for (let i = n - 1; i >= 0; i--) to(i, 0.75); back(0.75); g.closePath(); g.fillStyle = INK; g.fill();
  }
  /* a fist round the handle it holds. The handle stands upright at x 0, r half its width. Behind it goes the thumb: only its back and its tip look out. In front of it four fingers come round from the right */
  const hook = (g, S, r) => F.hold.digit(g, [[r + 16, -8, 21], [r + 8, -26, 19.6], [-r * 0.2, -34, 17.4], [-r - 8, -29, 13.6]], S, { bare: 1, root: 0, round: 1 });
  function clench(g, S, r) {
    const Y = [-20, -4.6, 10.4, 23.6], T = [17, 17.6, 16.6, 14.4], E = [2, -2, -1, 3], digit = F.hold.digit;
    tube(g, [[r + 25, 4, 45], [r + 6, 4, 45]], S.fill, { w: [0, 0] });          // no gap between a finger and the hand it grows from
    for (let i = 3; i >= 0; i--) digit(g, [[r + 22, Y[i] + (i === 3 ? -5 : i ? 1.4 : 3), T[i] * 0.94], [r + 8, Y[i] - 0.4, T[i] * 1.06], [-r - 3 + E[i], Y[i] + 0.8, T[i] * 0.95]], S, { bare: 1, root: i ? 12 : 6 });
  }
  /* the magnifying glass really magnifies: inside() is drawn again through it */
  function loupe(g, t, s, p, l, inside, lit) {
    const { x, y, r, a } = l, c = Math.cos(a), d = Math.sin(a), gx = x + c * (r + 56), gy = y + d * (r + 56), hx = gx + 8 * c, hy = gy + 8 * d, ex = p.elbow[0] - hx, ey = p.elbow[1] - hy;
    // she has it in her fist, and the wrist goes from there to the elbow, as far as a wrist can bend: q is that way, seen from the handle
    const q = clamp(Math.atan2(ex * d - ey * c, ex * c + ey * d), 0.5, 1.45), u = 72 * Math.sin(q), v = 72 * Math.cos(q), H = (u, v, w) => [hx + u * d + v * c, hy - u * c + v * d, w], [wx, wy] = H(u, v);
    // forearm and hand first, in one piece, then the glass, then the fingers round its handle
    // (over the page there is nothing to hide the end of her arm, so there it begins at the edge of the picture at once: on its way there it was a stump)
    const over = onPage(p, lit), far = Math.max(Z.root(t, over ? 1 : 0), over ? clamp((Stage.view.r - p.elbow[0]) / Math.max(1, 460 - p.elbow[0])) : 0); tube(g, [[lerp(p.elbow[0], 460, far), lerp(p.elbow[1] + 30, -80, far), lerp(62, 74, far)], [lerp(p.elbow[0], wx, 0.45) + 12, lerp(p.elbow[1] + 20, wy, 0.4), 54], [wx, wy, 37], H(lerp(u, 31, 0.5), v * 0.4, 43), H(34, -1, 53), H(17, -1, 53)], PAPER, { w: [2, 6], round: 1, blunt: 0.4, inside: (q, u, N) => dusk(q, u, N, 0.24, 7) });
    { const k = clamp(1 - 34 / Math.max(1, Math.hypot(wx - p.elbow[0], wy - p.elbow[1])), 0.5, 0.82), bx = lerp(lerp(p.elbow[0], wx, 0.45) + 12, wx, k), by = lerp(lerp(p.elbow[1] + 20, wy, 0.4), wy, k), an = Math.atan2(wy - p.elbow[1], wx - p.elbow[0]); at(g, bx, by, an + Math.PI / 2, 1, () => { g.fillStyle = INK; g.fillRect(-23, 0, 46, 19); g.fillStyle = tint(GEAR, PAPER, C.hot); for (const j of [-15.5, -3.5, 8.5]) g.fillRect(j, 6, 7, 7); }); }
    g.save(); g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.clip(); g.fillStyle = INK; g.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4); line(g, [[x - r * 0.86, y - r * 0.1, 0.8], [x - r * 0.7, y - r * 0.54, r * 0.13], [x - r * 0.32, y - r * 0.82, 0.8]], PAPER);        // a gleam, behind whatever there is to see
    if (lit > 0.3) { dot(g, x, y, r, r, s.glow || PAPER); dot(g, x, y, r * 0.2, r * 0.3, INK); }
    else if (p.beam > 0.35) { dot(g, x, y, r, r, tint(GEAR, PAPER, C.accent)); }
    else { g.save(); g.translate(x, y); g.scale(p.zoom, p.zoom); g.translate(-l.fx, -l.fy); inside(); g.restore(); }
    if (p.crack > 0.5) for (const [b, l2] of [[0.4, 1.3], [1.7, 0.9], [2.9, 1.2], [4.2, 1], [5.3, 1.1]]) line(g, [[x - r * 0.1, y - r * 0.1, 4], [x + Math.cos(b) * r * 0.45 * l2, y + Math.sin(b + 0.2) * r * 0.45 * l2, 2.6, 1], [x + Math.cos(b + 0.15) * r * l2, y + Math.sin(b + 0.15) * r * l2, 1]], INK);
    g.restore();
    for (const [w, col, o] of [[19, INK, 6], [6.4, tint(GEAR, PAPER, C.accent), 5.4]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(x, y, r + o, 0, TAU); g.stroke(); }
    if (p.beam > 0.35 && lit <= 0) sunbeam(g, t, p, l, s);
    const rod = () => at(g, gx, gy, a, 1, () => { tube(g, [[-45, 0, 11], [-20, 0, 12]], PAPER, { w: [2, 4], round: 1 }); tube(g, [[-24, 0, 17], [30, 0, 19], [52, 0, 17]], INK, { w: [2, 2], ink: PAPER, round: 1 }); line(g, [[-14, -4, 1], [10, -5, 2.6], [40, -4, 1]], PAPER); });
    at(g, hx, hy, a - Math.PI / 2, 0.98, () => hook(g, palm(), 9)); rod(); at(g, hx, hy, a - Math.PI / 2, 0.98, () => clench(g, palm(), 9));
  }
  /* sunlight in, trouble out */
  function sunbeam(g, t, p, l) {
    const { x, y, r } = l, fx = 92 + Math.sin(t * 2.1) * 8, fy = 46, k = clamp((p.beam - 0.35) / 0.5), a = Math.atan2(fy - y, fx - x), nx = -Math.sin(a) * r * 0.9, ny = Math.cos(a) * r * 0.9, ex = lerp(x, fx, k), ey = lerp(y, fy, k), z = 1 - k * 0.94, b = Math.floor(t * 14);
    if (k > 0.9) for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1, w = Math.sin(u * Math.PI) * 9, sx = fx + 14 + i * 6; line(g, [[sx, fy - u * 40, 0.6], [sx + 7, fy - 12 - u * 50, w], [sx - 5, fy - 26 - u * 62, w * 0.7], [sx + 5, fy - 40 - u * 70, 0.5]], INK); }
    const wedge = (u0, u1, col, pad) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + nx * u0 + pad, y + ny * u0); g.lineTo(ex + nx * u0 * z + pad, ey + ny * u0 * z); g.lineTo(ex + nx * u1 * z - pad, ey + ny * u1 * z); g.lineTo(x + nx * u1 - pad, y + ny * u1); g.fill(); };
    const sun = tint(GEAR, PAPER, C.accent); wedge(1, -1, INK, 5); wedge(1, -1, sun, 0); wedge(0.62 + 0.05 * hash(b), 0.42, INK, 0); wedge(-0.2 + 0.05 * hash(b + 3), -0.52, INK, 0);
    dot(g, x, y, r - 1, r - 1, sun); line(g, [[x - r * 0.72, y - r * 0.1, 0.8], [x - r * 0.6, y - r * 0.5, 7], [x - r * 0.26, y - r * 0.74, 1]], INK);
    if (k > 0.9) { for (let i = 0; i < 11; i++) { const q = i / 11 * TAU + hash(b + i) * 0.4, m = 24 + 12 * hash(b * 3 + i); line(g, [[fx, fy, 8], [fx + Math.cos(q) * m, fy + Math.sin(q) * m * 0.8, 0.6]], INK); } dot(g, fx, fy, 9, 8, PAPER); }
  }
  function studentHand(g, t, s) {
    const p = Z.pose(s, t), q = rest(112, -10, 76, -3), sill = sills(g), tap = (i) => { const k = (t % 2.7) * 3.2 - (3 - i) * 0.55; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * clamp(p.drum) : 0; };
    g.save(); if (p.sink) g.translate(-p.sink * 0.6, p.sink * 0.2);
    F.grip(g, q.x, q.y, palm(), {
      s: 0.62, slim: 0.94, claws: 0.7, drum: tap, lift: s.lift, press: p.grip + s.hurt,
      arm: () => sill(g, () => tube(g, [...long(-640, 100, 112), [-380, 34, 96], [-236, 4, 74], [-140, -19, 62]], PAPER, { w: [2.6, 8], shade: 1.2, inside: (c, u, N) => combed(c, u, N, 0.12, INK, 9) })),
      over: () => sill(g, () => {                                                      // two bands round the wrist
        g.fillStyle = PAPER; g.beginPath(); g.moveTo(-190, -34); g.lineTo(-150, -45); g.lineTo(-138, -20); g.lineTo(-146, 7); g.lineTo(-190, 3); g.fill();
        g.save(); g.translate(-172, -11); g.rotate(-0.2); g.fillStyle = INK; g.fillRect(-9, -35, 9, 71); g.fillRect(5, -36, 5, 72); g.restore();
      }),
    });
    if (Z.held && onPage(p, Z.held[2])) { const [l, inside, lit] = Z.held; sill(g, () => loupe(g, t, s, p, l, inside, lit)); }
    g.restore();
  }

  /* ================================================================ JUNGLE
     Her garden at night. Light comes down through a hole in the leaves and has a long way to go; three depths of green stand in it, and the nearest of them is black with an edge of light. Something lives in there, in pairs.
     In the second round nobody is pretending any more: the light is red, everything has thorns, and what was a flower bed has jaws. Everything that stands still is two pictures (L.day, L.night), only the eyes, the pollen and the jaws move */
  const DUSK = { dim: MOSS, far: FERN, lit: C.deep, hi: C.accent }, BLOOD = { dim: '#2b0a1b', far: '#5c1033', lit: C.hot, hi: C.accent };
  /* who is looking, by how much room there is beside her: [x, y, size, 0 round / 1 slit / 2 three of them, when] */
  const watchers = (v) => { const e = Math.min(v.r, -v.l), t = Math.max(v.t, -392); return e > 330 ? [[-352, t + 70, 8.5, 0, 0], [-268, t + 88, 6, 1, 2.6], [318, t + 92, 9, 1, 1.2], [366, t + 152, 6.5, 0, 4.1], [-366, -204, 7, 1, 5.2], [250, t + 62, 5.6, 2, 3.4]] : e > 245 ? [[-e + 30, t + 78, 7.5, 0, 0], [e - 26, t + 104, 7.5, 1, 2], [e - 20, t + 176, 6, 0, 4.4], [-e + 24, t + 150, 6, 1, 3.1]] : [[-e + 30, t + 42, 7.5, 0, 0], [e - 28, t + 62, 7, 1, 2.4], [-e + 24, t + 104, 5.6, 1, 4.2]]; };
  function buildGarden() {
    seed(23000); W = { sprites: [], own: watchers(Stage.view) }; const spr = (draw, box) => { const q = F.sprite((g) => quiet(23700, () => draw(g)), box, { still: true }); W.sprites.push(q); return q; };
    L.day = Stage.layer((g, v) => paintJungle(g, v, 0), 0.5); L.night = Stage.layer((g, v) => paintJungle(g, v, 1), 0.5); W.tear = blot(F.star(16, 74, 112, 23), { rough: 1 });
    /* half a mouth with nobody attached. Its hinge is at 0,0, it opens to the right, this is the upper lip */
    W.lip = spr((g) => {
      for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, a = lerp(-2.5, -0.1, u), x = 62 + Math.cos(a) * 62, y = 2 + Math.sin(a) * 34; form(`${x - 9},${y - 3}! ${x + 5},${y + 34 + 9 * Math.sin(u * Math.PI)}! ${x + 9},${y - 2}!`, { w: [1.6, 3.2], rough: 0.4 }).draw(g, C.accent, C.ink); }
      const f = form('-10,4! -2,-28 26,-50 66,-54 104,-42 130,-10! 96,-16 62,-20 28,-14!', { w: [2.6, 6], shade: 0.8, rough: 1 }); f.draw(g, C.deep, C.ink); f.within(g, () => { blot('-14,8! 24,-10 62,-17 98,-13 134,-4! 130,-22! 96,-27 62,-30 26,-24 -2,-4!', { rough: 1 }).fill(g, C.hot); feather('4,-16 30,-25 62,-31 98,-28 124,-18', { n: 24, len: [6, 20], w: 5, dir: -1.3, flat: 1 }).fill(g, C.ink); }); brush('4,-26,1 30,-44,5 70,-47,4 104,-34,1', { rough: 0.6, dry: 0.2 }).fill(g, C.accent);
    }, [-20, -64, 142, 34]);
  }
  /* a big jungle leaf from its stalk at 0,0, pointing up, with slits like a monstera */
  const LEAF = '0,0! -20,-22 -60,-30! -40,-44 -74,-66! -50,-76 -74,-104! -44,-108 -54,-142! -24,-138 0,-186! 24,-138 54,-142! 44,-108 74,-104! 50,-76 74,-66! 40,-44 60,-30! 20,-22';
  function frond(g, x, y, rot, s, fill, vein) {
    at(g, x, y, rot, s, () => {
      blot(LEAF, { rough: 1.4 }).fill(g, fill);
      if (vein) all(['0,0,5 0,-90,3 0,-170,.6', '0,-24,.6 -26,-40,3 -46,-46,.5', '0,-56,.6 -30,-78,3 -54,-84,.5', '0,-88,.6 -24,-114,3 -40,-126,.5', '0,-24,.6 26,-40,3 46,-46,.5', '0,-56,.6 30,-78,3 54,-84,.5', '0,-88,.6 24,-114,3 40,-126,.5'], brush, { rough: 0.8 }).fill(g, vein);
    });
  }
  /* the same one right in front of us: black, and the light gets hold of its upper edge and combs down along the rib */
  function bough(g, x, y, rot, s, p) {
    const q = p === BLOOD ? { lit: p.far, far: p.dim } : p;        // in the second round only the edge of it burns: what bites has to be the brightest thing out there
    at(g, x, y, rot, s, () => {
      const c = Math.cos(rot), d = Math.sin(rot), up = (k) => [-k * d, -k * c], [ux, uy] = up(5.5 / s); g.save(); g.translate(ux, uy); blot(LEAF, { rough: 1.2, seed: 771 }).fill(g, p.lit); g.restore(); blot(LEAF, { rough: 1.2, seed: 771 }).fill(g, C.ink);
      brush('0,-6,5 0,-90,4 0,-172,.8', { rough: 0.8 }).fill(g, q.lit); const side = d < 0 ? 1 : -1; for (const [y, x, h] of [[-24, 46, 18], [-58, 56, 24], [-92, 42, 30], [-122, 26, 26]]) for (const k of [1, -1]) brush(`0,${y},.8 ${k * side * x * 0.55},${y - h * 0.66},${k > 0 ? 5 : 3} ${k * side * x},${y - h},.6`, { rough: 1, dry: 0.2, bristle: 2 }).fill(g, k > 0 ? q.lit : q.far); hatch(`${side * 4},-30! ${side * 60},-64! ${side * 52},-110! ${side * 4},-160!`, { a: side * -0.62, s: 9, w: 2.4, dash: 22, fray: 20 }).fill(g, q.far);
    });
  }
  /* something that climbs. w how thick, barbs: how many thorns it has on each side */
  function creeper(g, pts, w, q, barbs) {
    const P = pts.split(' ').map((a) => a.split(',').map(Number)), s = BT.Ink.sample(P.map(([x, y]) => ({ x, y, w })), false, 4), N = BT.Ink.normals(s, false), n = s.length;
    if (barbs) for (let i = 1; i <= barbs * 2; i++) { const j = Math.min(n - 2, Math.round(i / (barbs * 2 + 1) * n)), k = i % 2 ? 1 : -1, [x, y] = s[j], [a, b] = N[j], tx = s[j + 1][0] - x, ty = s[j + 1][1] - y, l = Math.hypot(tx, ty) || 1, X = (o, u) => `${(x + a * k * o + tx / l * u).toFixed(1)},${(y + b * k * o + ty / l * u).toFixed(1)}`, h = w * (0.95 + 0.5 * hash(i * 7)); form(`${X(w * 0.3, -w * 0.42)}! ${X(w * 0.5 + h, w * 0.5)}! ${X(w * 0.3, w * 0.5)}!`, { w: [1.6, 3], rough: 0.4 }).draw(g, k > 0 ? q.hi : q.lit, C.ink); }
    const str = (o, z) => P.map(([x, y], i) => `${x},${y - o},${z * (i === P.length - 1 ? 0.4 : 1)}`).join(' '); brush(str(0, w + 7), { rough: 1.4 }).fill(g, C.ink); brush(str(w * 0.3, w * 0.34), { rough: 1.2, dry: 0.2, bristle: 2.6 }).fill(g, q.lit); brush(str(-w * 0.1, w * 0.2), { rough: 1.2, dry: 0.4, bristle: 2.2 }).fill(g, q.far);
  }
  function paintJungle(g, v, night) {
    const q = night ? BLOOD : DUSK, e = Math.min(v.r, -v.l), wide = e > 330, top = Math.max(v.t, -392);
    quiet(23100 + night * 50, () => {
      g.save(); g.beginPath(); g.rect(-560, -620, 1120, 632); g.clip(); g.fillStyle = C.ink; g.fillRect(-560, -620, 1120, 640);
      // ---- the light, from a hole up there
      for (const [x0, w0, x1, w1, c] of [[-50, 60, -420, 190, q.dim], [60, 70, 400, 210, q.dim], [-20, 40, -250, 90, q.far], [30, 44, 236, 96, q.far]]) { const A = (u, k) => [lerp(x0, x1, u) + k * lerp(w0, w1, u) / 2, lerp(-520, 0, u)]; blot(`${A(0, -1)}! ${A(0, 1)}! ${A(1, 1)}! ${A(1, -1)}!`, { rough: 2 }).fill(g, c); for (const k of [-1, 1]) feather([0.1, 0.5, 1].map((u) => A(u, k).join()).join(' '), { n: 26, len: [14, 60], w: 9, dir: k < 0 ? 0.9 : Math.PI - 0.9, flat: 1 }).fill(g, C.ink); }
      // ---- far trees, and what hangs in them
      for (const [pts, w] of [['-470,20 -410,-150 -430,-300 -390,-470', 74], ['452,20 420,-130 436,-300 396,-470', 84], ['-250,20 -268,-160 -236,-320 -262,-480', 30], ['282,20 262,-150 290,-330 262,-480', 34]]) { const P = pts.split(' '); brush(P.map((p) => `${p},${w}`).join(' '), { rough: 3, step: 9 }).fill(g, C.ink); const k = pts[0] === '-' ? 1 : -1, edge = P.map((p) => { const [x, y] = p.split(',').map(Number); return `${x + k * w * 0.5},${y}`; }).join(' '); feather(edge, { n: 46, len: [w * 0.16, w * 0.6], w: 6, dir: k > 0 ? Math.PI - 0.3 : 0.3, flat: 1 }).fill(g, q.far); }
      for (const a of [[-330, -470, 2.9, 1], [330, -480, -2.8, 1.1], [-210, -500, 2.6, 0.9], [200, -500, -2.5, 0.9], [-390, -60, 0.5, 1], [400, -40, -0.5, 1.05], [300, -300, 1.2, 0.7], [-310, -290, -1.1, 0.7]]) frond(g, ...a, q.dim, C.ink);
      for (const a of [[-280, -40, -0.3, 0.9], [292, -60, 0.32, 0.9], [-410, -190, 0.9, 0.9], [416, -210, -0.85, 0.9]]) frond(g, ...a, q.far, C.ink);
      // one beam gets through all of that, on either side of her, and dust stands in it
      for (const k of [-1, 1]) { const A = (u, d) => [k * lerp(70, 300, u) + d * lerp(16, 62, u) / 2, lerp(-470, -40, u)]; blot(`${A(0, -1)}! ${A(0, 1)}! ${A(1, 1)}! ${A(1, -1)}!`, { rough: 1.6 }).fill(g, night ? q.far : q.lit); for (const d of [-1, 1]) feather([0.1, 0.5, 1].map((u) => A(u, d).join()).join(' '), { n: 30, len: [7, 34], w: 7, dir: d < 0 ? 0.5 - 0.3 * k : Math.PI - 0.5 - 0.3 * k, flat: 1 }).fill(g, C.ink); brush([0.3, 0.6, 0.95].map((u, i) => `${A(u, -0.3).join()},${[1, 8, 2][i]}`).join(' '), { rough: 1.2, dry: 0.34, bristle: 2.6 }).fill(g, night ? q.lit : q.hi); }
      if (!night) for (const pts of ['-300,-480 -322,-330 -296,-250 -312,-190', '238,-480 262,-380 244,-320']) creeper(g, pts, 8, q);
      // ---- and right in front
      if (night) { creeper(g, '-470,-60 -380,-140 -352,-260 -270,-352 -150,-420', wide ? 24 : 18, q, 9); creeper(g, '470,-120 384,-214 330,-320 210,-400', wide ? 22 : 17, q, 8); creeper(g, `${-e - 30},-30 ${-e + 50},-96 ${-e + 20},-190 ${-e - 30},-250`, 15, q, 5); creeper(g, `${e + 40},-250 ${e - 26},-190 ${e - 8},-90 ${e + 40},-40`, 15, q, 5); }
      const E = Math.min(e, 400); for (const d of [-1, 1]) { bough(g, d * (E + 36), top + 20, d * -2.05, 1.02, q); bough(g, d * (E - 44), top - 74, d * (Math.PI + 0.28), 0.92, q); bough(g, d * (E + 52), -26, d * -0.72, 0.92, q); if (wide) bough(g, d * 176, top - 96, d * 2.72, 0.84, q); }
      // ---- who did not read the sign
      if (wide) at(g, 353, -2, -0.05, 0.84, () => pitcher(g, night, q));
      feather('-560,-1 -280,-3 0,-1 280,-3 560,-1', { n: 150, len: [7, 30], w: 11, dir: -Math.PI / 2, flat: 1 }).fill(g, C.ink);        // grass, so the jungle does not end on a ruler
      g.fillStyle = C.ink; g.fillRect(-560, -3, 1120, 20); g.restore();
    });
  }
  /* a plant that catches its own lunch. Two socks, two shoes, a label: she labels everything. By the second round it has shut, and only a shoelace is left over */
  function pitcher(g, night, q) {
    brush('-4,6,16 2,-14,14 0,-30,18', { rough: 1 }).fill(g, C.ink); brush('-4,6,8 2,-14,7 0,-30,9', { rough: 0.8 }).fill(g, q.lit);
    if (!night) for (const [x, r, k] of [[-10, -0.24, 1], [12, 0.16, -1]]) at(g, x, -112, r, 1, () => { brush('0,20,19 0,-16,18 0,-44,17', { rough: 0.6 }).fill(g, C.ink); brush('0,20,12.5 0,-16,12 0,-42,11', { rough: 0.5 }).fill(g, C.pale); for (const y of [-34, -21, -8]) brush(`-8,${y},4 0,${y + 2},5 8,${y},4`, { rough: 0.4 }).fill(g, C.ink);
      at(g, 0, -46, 0, 0.9, () => { const f = form('-13,9! -17,-10 -9,-20 12,-21 33,-17 41,-8 38,1! 20,3 9,11!', { w: [2.2, 5.4], rough: 0.5 }); f.draw(g, C.hot, C.ink); f.within(g, () => { g.fillStyle = C.pale; g.fillRect(-30, -30, 90, 16); g.fillStyle = C.ink; g.fillRect(-30, -14, 90, 3); }); for (const a of [4, 12, 20]) brush(`${a},-9,2.4 ${a + 5},0,2.4`, { rough: 0.2 }).fill(g, C.pale); }, 0.9 * k); }, 1);
    const f = form('-10,0! -34,-26 -40,-62 -28,-104! 0,-96 30,-106! 42,-62 34,-24 12,0!', { w: [3, 7], shade: 0.8, rough: 1 }); f.draw(g, C.deep, C.ink); f.within(g, () => { blot('8,-110! 14,-60 2,6! 60,6! 60,-110!', { rough: 1 }).fill(g, C.ink); feather('9,-100 14,-60 4,-4', { n: 15, len: [8, 24], w: 6, dir: Math.PI, flat: 1 }).fill(g, C.ink); for (const a of ['-26,-92,1 -30,-56,4.4 -14,-10,1', '-12,-92,1 -14,-56,3.4 -4,-14,1']) brush(a, { rough: 0.8 }).fill(g, C.hot); });
    if (night) { const m = form('-34,-100! -20,-126 2,-132 26,-124 36,-102! 0,-92!', { w: [2.6, 6], rough: 1 }); m.draw(g, C.hot, C.ink); m.within(g, () => blot('4,-140! 10,-118 4,-90! 50,-90! 50,-140!').fill(g, C.ink)); for (let i = 0; i < 7; i++) { const x = -29 + i * 9.6; form(`${x - 5},-103! ${x + (i % 2 ? 1 : -1)},${i % 2 ? -84 : -118}! ${x + 5},-102!`, { w: [1.2, 2.2], rough: 0.3 }).draw(g, C.accent, C.ink); } brush('22,-98,3 34,-84,3 28,-66,3 38,-52,1.6', { rough: 0.3 }).fill(g, C.pale); }
    else { brush('-34,-103,7 0,-94,9 36,-105,7', { rough: 0.8 }).fill(g, C.ink); brush('-32,-104,3.4 0,-96,5 33,-106,3.4', { rough: 0.6 }).fill(g, C.accent); }
    at(g, -2, -36, night ? 0.3 : -0.07, 1, () => { blot('-30,-15! 32,-17! 33,16! -29,17!', { rough: 0.8 }).fill(g, C.ink); form('-31,-16! 30,-18! 31,12! -30,14!', { w: [1.4, 3.2], rough: 0.6 }).draw(g, C.pale, C.ink); letters(g, 'KEVIN', 0, -2, 20, 0, C.ink); if (night) brush('-27,4,3 0,-3,4.4 27,-8,3', { rough: 0.6 }).fill(g, C.hot); });
  }
  const STARE = { windup: 1, attack: 1, roar: 1, think: 1, smug: 1 };
  function eyes(g, t, s, night) {
    const shy = s.hurt > 0.1 || s.mood === 'dying' || s.mood === 'dread', lx = clamp(s.look.x / 260, -1, 1), all = STARE[s.mood] && s.moodT > 0.15; g.fillStyle = C.ink;
    W.own.forEach(([x, y, r, kind, t0], i) => {
      const u = (t * (night ? 1.3 : 1) + t0 * 1.37 + 1.2) % 7.4, o = shy ? 0 : all ? 1 : Math.min(1, u * 4, Math.max(0, (4.9 - u) * 5)) * (Math.abs(u - 2.9) < 0.09 ? 0.06 : 1); if (o < 0.05) return;
      const col = night ? (i % 2 ? C.hot : C.accent) : i % 2 ? C.pale : C.accent, list = kind === 2 ? [[-1.5, 0, 1], [1.5, 0, 1], [0, -2.2, 0.8]] : [[-1.45, 0, 1], [1.45, 0, 1]], slit = kind === 1 || night;
      for (const [dx, dy, k] of list) { const X = x + dx * r, Y = y + dy * r, a = r * k, h = a * o * (slit ? 0.72 : 1), cut = slit ? a * 0.5 * (dx < 0 ? 1 : -1) : 0; g.fillStyle = C.ink; g.beginPath(); g.ellipse(X, Y, a + 2.6, h + 2.6, 0, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); if (slit) { g.moveTo(X - a * 1.1, Y - cut * o); g.quadraticCurveTo(X, Y - h * 1.5, X + a * 1.1, Y + cut * o); g.quadraticCurveTo(X, Y + h * 1.3, X - a * 1.1, Y - cut * o); } else g.ellipse(X, Y, a, h, 0, 0, TAU); g.fill(); g.fillStyle = C.ink; g.beginPath(); g.ellipse(X + lx * a * 0.34, Y + h * 0.16, a * (slit ? 0.17 : 0.42), h * (slit ? 0.72 : 0.44), 0, 0, TAU); g.fill(); }
    });
  }
  /* what has always been under the flower bed: it opens, it waits, it is not for you, yet */
  function jaws(g, t, s) {
    const v = Stage.view, e = Math.min(v.r, -v.l), top = Math.max(v.t, -392), wide = e > 330, k = wide ? 1 : 0.74;
    for (const [d, x, y, t0] of wide ? [[1, -e - 6, top + 128, 0], [-1, e + 8, top + 104, 2.3]] : [[1, -e - 14, top + 84, 0], [-1, e + 14, top + 62, 2.3]]) { const u = (t + t0) % 4.6, open = s.mood === 'attack' || s.mood === 'hurt' ? 0.06 : s.calm ? 0.5 : u < 0.1 ? 0.55 * (1 - u / 0.1) : u < 0.6 ? 0.05 : 0.05 + 0.5 * smooth(0.6, 3, u); for (const m of [1, -1]) at(g, x, y, d * (0.12 - m * open), d * k, () => W.lip.draw(g), m * k); }
  }
  function world(g, t, s) {
    klass = false; const e = s.enraged, k = smooth(0.4, 0.64, e), v = Stage.view, foot = () => { g.fillStyle = C.ink; g.fillRect(-560, -3, 1120, Math.max(0, v.b) + 70); };
    if (e > 0 || s.hp < 0.7) { if (L.night.dirty) L.night.paint(); else if (M.late.length) M.late.shift().bake(); }         // phase two is painted a piece at a time, in a quiet moment before it is needed
    const room = (night) => { lay(g, night ? L.night : L.day); eyes(g, t, s, night); if (night) jaws(g, t, s); foot(); };
    if (k < 1) room(0); if (k >= 1) room(1); else if (k > 0) { g.save(); g.translate(0, -190); W.tear.clip(g, (x, y, o) => { o[0] = x * k * 6.4; o[1] = y * k * 6.4; }); g.translate(0, 190); room(1); g.restore(); }
    // pollen comes down with the light. In the second round it goes up, and glows
    const w = Math.min(400, v.r + 20); g.fillStyle = e > 0.5 ? C.hot : C.accent; g.beginPath(); for (let i = 0; i < 16; i++) { const x = ((hash(i * 7) * w + Math.sin(t * 0.5 + i) * 22 + t * 7 + w) % (w * 2) + w * 2) % (w * 2) - w, z = (t * (9 + 6 * (hash(i) + 1)) + i * 61) % 400, y = e > 0.5 ? -z : z - 400, r = 1.7 + 1.2 * hash(i * 3); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fill();
  }

  /* ================================================================ MOTHER NATURE
     Head space: 0,0 is the middle of her face; the head hangs at scene 0,-188.
     A pose is plain numbers, so any two moods blend.
       head    x y turn size          open  lids [l, r], joy turns them into laughing arcs, wince squeezes them shut, ang + is angry, iris share, lead looks elsewhere
       brow    [up, slant] of each caterpillar      smile  w half width, up corners, open, skew      shade 0..1 how far the shade of the leaves has come down over her eyes. it is green, and it ends above her cheeks: nothing dark comes near her mouth
       fold    petals: 0 spread, .5 straight at you, 1 shut over the face      flare blown back      droop hanging      shed how many have come off
       arm     elbow, hand, tip: lean of the watering can, wet: how much comes out of it
       slap    how high the paw is over the page, 1 before it comes down
       note    how the mouse on her paw takes it: [alarm, nibbling, applause]      sink */
  const HEAD = [0, -188];
  const MOM = {
    idle: {
      x: 0, y: 0, turn: 0, size: 1, open: [0.58, 0.58], joy: 0, wince: 0, ang: 0, iris: 1, lead: [0, 0, 0], brow: [[0, 0], [0, 0]], shade: 0,
      smile: { w: 46, up: 15, open: 9, skew: 0 }, fold: 0, flare: 0, droop: 0, shed: 0,
      arm: [236, -160], hand: [152, -114], tip: 0, wet: 0, slap: 0, over: 0, note: [0, 1, 0], grip: 0, sink: 0, stare: 0, closed: 0, cross: 0, bead: 0,
    },
    /* idle: a long look. a drink for whoever is thirsty */
    stare: { stare: 1 },
    water: (mt, t) => ({ x: -4, y: 4, turn: 0.1, open: [0.5, 0.56], lead: [0.5, 1, 1], brow: [[5, -0.2], [9, -0.3]], smile: { w: 42, up: 17, open: 5, skew: 0.3 }, arm: [246, -186], hand: [186 + Math.sin(mt * 5) * 4, -132], tip: track(mt, [[0.1, 0.16], [0.45, -0.56], [1.7, -0.5], [2, 0]]), wet: track(mt, [[0.35, 0], [0.5, 1], [1.55, 1], [1.8, 0]]) }),
    /* waters you. pityingly */
    smug: (mt, t) => ({
      turn: 0.13, x: -8, y: 2 + Math.abs(Math.sin(t * 5)) * -3, open: [0, 0], joy: 1, brow: [[6, -0.1], [10, -0.2]], smile: { w: 48, up: 19, open: 17 + Math.abs(Math.sin(t * 5)) * 4, skew: 0.2 },
      arm: [246, -190], hand: [168, -164 + Math.sin(t * 2) * 4], tip: -0.62 + Math.sin(t * 2) * 0.05, wet: 1, stare: 0, note: [0, 0, 0.8],
    }),
    /* waters herself. it helps */
    think: (mt, t) => ({
      turn: -0.1, y: 6, open: [0.86, 0.6], lead: [0.35, -0.95, 0.9], brow: [[13, -0.3], [-2, 0.35]], smile: { w: 22, up: 1, open: 3, skew: 0.9 }, arm: [252, -214], hand: [138 + Math.sin(t * 1.6) * 5, -300], tip: -0.5 + Math.sin(t * 1.6) * 0.06, wet: 0.8, stare: 0,
    }),
    rattled: (mt, t) => ({
      y: -10, turn: Math.sin(t * 30) * 0.008, open: [1.2, 1.2], iris: 0.55, brow: [[17, -0.5], [17, -0.5]], smile: { w: 30, up: -5, open: 11 + Math.sin(t * 26) * 2, skew: 0 }, flare: 1,
      arm: [246, -180], hand: [186 + Math.sin(t * 34) * 3, -146], tip: 0.35 + Math.sin(t * 28) * 0.12, stare: 0, note: [1, 0, 0], grip: 1,
    }),
    /* ow. and then she is fine. everything is fine. mommy just needs a minute */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.3, mt) * 0.4, w = mt > 0.3 && !Stage.calm ? 1 : 0, tic = w * (Math.sin(t * 27) > 0.2 ? 1 : 0), ow = mt < 0.26 + 0.1 * b || s.hurt > 0.62;
      return {
        x: -8 - 10 * b * k, y: -6, turn: -0.1 - 0.14 * b * k, size: 1.02 + 0.06 * b, wince: ow ? 1 : 0, open: [1.3, 0.34 - 0.22 * tic], ang: 0.3, iris: 0.42, lead: [0.15, 0.1, 1], brow: ow ? [[-7, 0.9], [-7, 0.9]] : [[22 + 6 * b, 0.6], [-6 + 5 * tic, 0.5]], smile: ow ? { w: 47 + 5 * b, up: -13 - 6 * b, open: 25 + 11 * b, skew: -0.6 * b } : { w: 58 + 8 * b, up: 19 + 5 * b, open: 21 + 3 * b, skew: -0.7 * b + 0.12 * tic }, flare: 0.4 + 0.7 * b, shed: (1 + 4 * b) * Math.min(1, mt * 4),
        arm: [250, -150], hand: [176, -126], tip: 0.5 + 0.1 * Math.sin(t * 29) * w, stare: 0, note: [1, 0, 0], grip: 1,
      };
    },
    /* we do not hit in this house */
    crossed: (mt, t) => { const j = track(mt, [[0, 0], [0.06, 1, 1], [0.16, 0.5], [0.3, 0.42]]), w = Math.exp(-Math.max(0, mt - 0.06) * 8); return { x: 28 * j, y: 14 * j - 4, turn: 0.22 * j - 0.02, size: 1.04, open: [1.24, 1.06], iris: 0.86, cross: smooth(0.05, 0.17, mt), brow: [[18, -0.5], [4, 0.5]], smile: { w: 21, up: -5, open: 2, skew: 0.4 }, flare: 0.2 + 0.8 * w, fold: 0.06, shed: 2 * smooth(0.05, 0.75, mt), arm: [250, -132], hand: [190, -104 - 26 * w], tip: track(mt, [[0.05, 0.1], [0.3, 0.72], [0.46, 0.58]]) * w, note: [1, 0, 0], grip: 1 }; },
    /* perennial, not stupid */
    dread: (mt, t) => ({
      y: 4, size: 1.04, turn: Math.sin(t * 34) * 0.01, open: [1.25, 1.25], iris: 0.5, brow: [[17, -0.6], [17, -0.6]], smile: { w: 24, up: -4, open: 3, skew: 0 }, fold: track(mt, [[0, 0.2], [0.13, 0.84, true]]), closed: 1,
      arm: [250, -140], hand: [176, -112], tip: 0.1, stare: 0, note: [1, 0, 0], grip: 1,
    }),
    /* nothing about her smile changes. everything else does */
    windup: (mt, t) => {
      const k = smooth(0, 0.7, mt);
      return {
        y: 14, size: 1.08, turn: Math.sin(t * 40) * 0.004 * k, open: [1.08, 1.08], iris: 0.5, ang: 0.5, brow: [[-6, 0.5], [-6, 0.5]], shade: 1, smile: { w: 50, up: 17, open: 9, skew: 0 }, fold: 0.26,
        arm: [246, -170], hand: [188 + Math.sin(t * 38) * 1.6 * k, -112], tip: 0.42 * k, slap: 0.8 * k + Math.sin(t * 43) * 0.02 * k, stare: 0, note: [0.6, 1, 0], grip: 1,
      };
    },
    /* up goes the paw, and down on the page. JUMP in the attack table is when they come out */
    attack: (mt) => ({
      y: track(mt, [[0, 12], [0.26, -26], [0.36, 34, 1], [1.2, 2]]), size: track(mt, [[0, 1.08], [0.26, 0.96], [0.36, 1.2, 1], [1.2, 1]]), open: [1.2, 1.2], iris: 0.42, ang: 0.6, brow: [[8, 0.4], [8, 0.4]], shade: track(mt, [[0.5, 1], [1.1, 0]]), fold: track(mt, [[0, 0.26], [0.26, -0.02], [0.36, 0.2, 1], [1.2, 0]]), flare: track(mt, [[0, 0], [0.26, 1], [1.2, 0]]),
      smile: { w: track(mt, [[0, 50], [0.26, 54], [0.36, 62, 1], [1.2, 48]]), up: 15, open: track(mt, [[0, 9], [0.26, 30], [0.36, 66, 1], [0.8, 52], [1.2, 14]]), skew: 0 },
      arm: [240, -186], hand: [170, track(mt, [[0, -112], [0.26, -150], [0.36, -118, 1], [1.2, -112]])], tip: track(mt, [[0, 0.42], [0.36, 0.5], [0.5, 0.2], [1.2, 0]]),
      slap: track(mt, [[0, 0.8], [0.26, 1.25], [0.36, 0, 1]]), stare: 0, note: [0.8, 0, 0], grip: 1,
    }),
    roar: (mt, t) => ({
      y: -16 + Math.sin(t * 40) * 2, size: 1.06, turn: Math.sin(t * 2.6) * 0.05, open: [1.25, 1.25], iris: 0.34, ang: 0.6, brow: [[11, 0.35], [11, 0.35]], smile: { w: 62, up: 24, open: 74 + Math.sin(t * 24) * 4, skew: 0 }, flare: 0.8, 
      arm: [246, -230], hand: [196, -226], tip: 0.3 + Math.sin(t * 9) * 0.1, stare: 0, note: [1, 0, 0], grip: 1,
    }),
    /* he loves me. he loves me not. he loves me. oh */
    dying: (mt, t) => {
      const k = smooth(0.5, 1.15, mt), shock = 1 - smooth(0.08, 0.2, mt), low = smooth(1.5, 3.4, mt);
      return {
        x: 34 * k, turn: track(mt, [[0, 0], [0.45, -0.1], [1.05, 0.86], [1.2, 0.74], [1.4, 0.8]]), y: -10 * shock + 44 * k, open: [lerp(0.95, 0.42, k), lerp(1.1, 0.62, k)], ang: -0.8, iris: 0.85, lead: [track(mt, [[0.2, 0.2], [0.35, -0.8], [0.55, 0.8], [0.75, -0.6], [0.95, 0.2]]), -0.4, 0.9 * (1 - shock)], brow: [[14, -0.7], [14, -0.7]], smile: { w: 26, up: -6 + 2 * Math.sin(t * 5), open: 4, skew: 0.2 }, droop: k, shed: Math.max(0, (mt - 0.14) * 11.5),
        arm: [250, -120 + 60 * k], hand: [186, -90 + 50 * k], tip: 0.9 * k, wet: mt < 1.6 ? 0.3 : 0, note: [0, 0, 1], sink: 205 * low * low, stare: 0,
      };
    },
  };
  const MOM_PART = {
    x: 'head', y: 'head', turn: 'head', size: 'head', open: 'eyes', joy: 'eyes', wince: 'cut', ang: 'eyes', iris: 'eyes', lead: 'eyes', cross: 'eyes', brow: 'face', smile: 'face', fold: 'loose', shed: 'cut', arm: 'elbow', hand: 'hand', tip: 'wrist', slap: 'cut', over: 'cut', closed: 'cut', stare: 'slow',
  };
  /* s.load, Mother Nature: a look, a smile with nothing behind it, and in the end she hugs her watering can */
  function momWorry(p, n, t) {
    if (n < 0.02) return p; const [b, c, peek] = near(n, glance(t, smooth(0.34, 0.62, n))), m = p.smile, j = Stage.calm ? 0 : c * Math.sin(t * 35) * 1.3;
    return { ...p, x: lerp(p.x, -20, c), y: lerp(p.y, -14, c) + 4 * peek * (1 - c), turn: lerp(p.turn, -0.13, c), size: p.size * (1 - 0.04 * c), joy: p.joy * (1 - Math.max(b, peek)), open: p.open.map((o) => lerp(lerp(o, 0.8, peek), 1.16, Math.max(b * 0.6, c))), iris: p.iris * (1 - 0.45 * Math.max(b * 0.5, c)), lead: F.mix(p.lead, [0.1, 1, 1], peek), brow: p.brow.map((q) => [lerp(q[0], 15, b), lerp(q[1], -0.5, b)]),
      smile: { w: lerp(m.w, 42, b), up: lerp(m.up, 8 - 8 * c, b), open: lerp(m.open, 11 + 2 * c, b), skew: m.skew * (1 - b) }, arm: F.mix(p.arm, [222, -60], c), hand: F.mix(p.hand, [104 + j, -84], c), tip: lerp(p.tip, 0.1, c), wet: p.wet * (1 - b), fold: Math.max(p.fold, 0.24 * c), note: F.mix(p.note, [1, 0, 0], c), grip: Math.max(p.grip, 0.3 * b + 0.7 * c), stare: p.stare * (1 - b), bead: b };
  }
  const SHED = [4, 9, 1, 7, 11, 3, 6, 0, 8, 2, 10, 5];                 // the order the petals let go in: he loves me, he loves me not

  function buildMom() {
    seed(25000); M = { look: F.gaze(300), sprites: [], lag: late(11, 0.3), lagX: late(11, 0.32), spin: 0, last: 0, bare: [] }; M.move = mover(MOM.idle, MOM, MOM_PART, TEMPO); M.pose = player(M.move, momWorry, { stare: 2.8, water: 2.2, bee: 2 }, 2.5);
    const spr = (draw, box, o) => { const s = F.sprite(draw, box, o); M.sprites.push(s); return s; };
    // ---- petals, base at 0,0, pointing up. three of them, because the light comes from the upper left
    const petal = '-15,6! -30,-24 -47,-66 -41,-104 -12,-122! 2,-110! 16,-123 42,-102 48,-64 32,-22 16,6!';
    M.petal = [0, 1, 2].map((k) => spr((g) => {
      seed(25100 + k * 40); const f = form(petal, { w: [2.6, 7], shade: 0.8, rough: 1 }); f.draw(g, C.hot, C.ink);
      f.within(g, () => {
        blot('-34,10! -30,-14! -8,-30! 6,-16! 22,-28! 34,10!').fill(g, C.ink);
        if (k) blot(k === 1 ? '60,-126! 22,-112 32,-66 16,10! 60,10!' : '60,-130! 0,-116 10,-70 -6,10! 60,10!').fill(g, C.ink);
        if (k) feather(k === 1 ? '24,-110 32,-66 18,4' : '2,-116 10,-70 -5,6', { n: 15, len: [7, 26], w: 6, dir: Math.PI + 0.2, flat: 1 }).fill(g, C.ink);        // and combed into the light
        if (k < 2) brush('-6,-30,5 -8,-66,4 -5,-98,.8').fill(g, C.ink); bristles(k < 2 ? '-10,-24,5 -18,-70,40 -14,-112,24' : '-12,-24,5 -24,-70,24 -20,-108,14', { n: k < 2 ? 7 : 5, w: 1.9 }).fill(g, C.ink);
        if (!k) brush('-34,-88,1 -30,-104,6 -12,-113,1', { rough: 0.8, dry: 0.3, bristle: 2 }).fill(g, C.pale);
      });
    }, [-58, -134, 58, 16]));
    M.sepal = spr((g) => {
      seed(25260); const f = form('-20,0! -34,-50 -22,-106 0,-160! 22,-106 34,-50 20,0!', { w: [3, 7], shade: 0.8, rough: 1 }); f.draw(g, C.deep, C.ink);
      f.within(g, () => { blot('2,-170! 4,-80 0,10! 50,10! 50,-170!').fill(g, C.ink); feather('-4,-30 -4,-144', { n: 11, len: [8, 24], w: 4, dir: Math.PI + 0.6 }).fill(g, C.ink); brush('-4,-20,5 -5,-80,4 -2,-146,.8').fill(g, C.accent); });
    }, [-44, -172, 44, 14]);
    // ---- the collar of little white petals. look again: they are molars
    M.teeth = spr((g) => {
      seed(25300);
      for (let i = 0; i < 22; i++) at(g, 0, 0, (i + 0.5) / 22 * TAU, 1, () => { const f = form('-10,-88! -15,-108 -11,-122 0,-119 11,-122 15,-108 10,-88!', { w: [2, 4.4], shade: 0.8 }); f.draw(g, C.pale, C.ink); f.within(g, () => { if (Math.cos((i + 0.5) / 22 * TAU + 0.9) < 0.1) blot('2,-130! 4,-106 0,-84! 30,-84! 30,-130!').fill(g, C.ink); }); });
    }, [-134, -134, 134, 134]);
    // ---- phase two: the same petals, once they stop pretending. fly trap, lashes and all
    M.jaw = [0, 1].map((k) => spr((g) => {
      seed(25340 + k * 60);
      for (let i = 0; i < 5; i++) { const u = i / 4, x = (34 + 9 * Math.sin(u * 3)) * (1 - u * u * 0.75), y = -36 - u * 104; form(`${-x + 10},${y + 12}! ${-x - 32 + u * 10},${y - 20 - u * 12}! ${-x + 6},${y - 12}!`, { w: [1.8, 3.6] }).draw(g, C.accent, C.ink); }        // on the side where there is light
      const f = form('-22,8! -42,-30 -44,-76 -28,-122 0,-176! 28,-122 44,-76 42,-30 22,8!', { w: [3.4, 8], shade: 0.8, rough: 1 }); f.draw(g, C.hot, C.ink);
      f.within(g, () => { blot(k ? '-60,20! -20,-6! -6,-90 0,-190! 60,-190! 60,20!' : '-60,20! -22,-6! 10,-80 0,-190! 60,-190! 60,20!').fill(g, C.ink); feather(k ? '-19,-10 -6,-90 -1,-160' : '-20,-10 9,-80 1,-160', { n: 16, len: [8, 28], w: 6, dir: Math.PI + 0.3, flat: 1 }).fill(g, C.ink); brush('-32,-40,1 -37,-76,5 -25,-116,1', { rough: 0.8, dry: 0.3, bristle: 2 }).fill(g, C.pale); });
    }, [-78, -190, 78, 22]));
    M.fangs = [[14, 168, 118, 30], [14, 174, 86, 40]].map(([n, r, tip, wd], j) => spr((g) => {
      seed(25460 + j * 50); const Q = rnd(31 + j);
      if (!j) { dot(g, 0, 0, r + 17, r + 17, C.ink); dot(g, 0, 0, r + 11, r + 11, C.hot); const gum = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, q = r - 5 + (i % 2 ? 8 : -5); gum.push(`${Math.cos(a) * q},${Math.sin(a) * q}`); } blot(gum.join(' '), { rough: 1.2 }).fill(g, C.ink); }
      for (let i = 0; i < n; i++) at(g, 0, 0, (i + 0.5) / n * TAU, 1, () => { const l = tip + Q.range(-10, 12), b = wd * Q.range(0.4, 0.56), h = b * Q.range(-0.5, 0.5), f = form(`${-b},${-r}! ${-b * 0.45 + h * 0.4},${-lerp(r, l, 0.55)} ${h},${-l}! ${b * 0.5 + h * 0.4},${-lerp(r, l, 0.5)} ${b},${-r}!`, { w: [1.8, 4.6], shade: 0.8, rough: 0.6 }); f.draw(g, C.pale, C.ink); f.within(g, () => blot(`${b * 0.15},${-r - 9}! ${h * 0.6},${-l}! ${b + 9},${-l}! ${b + 9},${-r - 9}!`).fill(g, C.ink)); });
    }, [-190, -190, 190, 190]));
    // ---- face
    M.face = form('0,-99 -52,-88 -91,-46 -101,4 -88,54 -50,90 0,101 50,90 88,54 101,4 91,-46 52,-88', { w: [3, 6], shade: 0.8, rough: 0.7 });
    M.moon = blot('62,-110! 82,-56 88,2 74,42 42,74 -10,92 -50,110! 260,120! 260,-110!');
    M.comb = merge(feather('66,-98 82,-56 86,-34', { n: 9, len: [6, 18], w: 6, dir: Math.PI - 0.2, flat: 1 }), feather('87,-28 89,2 84,20', { n: 7, len: [4, 10], w: 5, dir: Math.PI, flat: 1 }), feather('82,28 74,42 42,74 -4,90 -46,108', { n: 24, len: [6, 21], w: 6, dir: Math.PI + 0.5, flat: 1 }));       // and it is combed into the light
    M.shade = blot('-120,-130! 120,-130! 120,-2! 96,9! 82,-8! 63,13! 45,4! 27,15! 14,-10! 1,9! -12,-10! -27,14! -45,4! -64,12! -82,-9! -97,8! -120,-3!', { rough: 1 });
    // a sensible bob, parted in the middle, in leaf
    const bob = '2,-104! -40,-112 -86,-92 -114,-46 -118,8 -100,62! -98,16 -84,-28 -56,-62 -22,-80 2,-84!';
    M.bob = both(bob).map((q) => form(q, { w: [2.6, 6], shade: 0.8, rough: 0.9 }));
    M.bobLn = ['-6,-94,2 -56,-88,5 -94,-44,5 -106,24,.8', mirror('-6,-94,2 -56,-88,5 -94,-44,5 -106,24,.8')].map((s) => brush(s));        // two leaves, two ribs
    M.bobSh = blot('6,-120! 40,-92 78,-66 92,-20 96,70! 150,70! 140,-120!', { rough: 1 });
    M.bobHairs = [bristles('-8,-92,4 -60,-76,20 -94,-40,16 -104,34,6', { n: 6, w: 1.9 }), bristles('8,-92,4 50,-80,14 84,-50,10', { n: 4, w: 1.8 })]; M.bark = all(both('-26,-88,2 -50,-106,12 -96,-122,11 -150,-142,8 -184,-164,2'), bristles, { n: 4, w: 1.5 });
    M.nose = brush('-10,15,.8 -13,24,3.4 -6,29,4 0,26.5,2.8 7,29,4 13,23,3.2 9,15,.8');
    M.antler = both('-16,-78! -30,-104 -58,-121 -86,-128! -90,-150 -114,-172! -106,-150 -108,-133! -128,-139 -160,-156 -186,-190! -190,-166 -176,-146! -206,-150 -232,-172! -218,-144 -186,-128 -140,-118 -96,-112 -62,-98 -40,-74!').map((q) => form(q, { w: [2.4, 6.5], shade: 0.8, rough: 0.8 }));
    M.antlerSh = all(both('-30,-88! -60,-108 -110,-118 -160,-130 -200,-146! -186,-118 -90,-100 -40,-66!'), blot, { rough: 1 });
    // ---- the can. origin in the grip of its handle
    M.can = spr((g) => {
      seed(25700); g.save(); g.translate(0, 52);
      brush('-40,20,24 -74,-4,19 -99,-41,15', { rough: 0.6 }).fill(g, C.ink); brush('-40,20,15 -74,-4,11 -98,-40,7.5', { rough: 0.5 }).fill(g, C.pale);
      at(g, -102, -45, -0.72, 1.16, () => { form('-6,8! -18,-12! 18,-12! 6,8!', { w: [2.4, 4.5] }).draw(g, C.pale, C.ink); dot(g, 0, -12, 18, 6, C.ink); for (const x of [-10, 0, 10]) dot(g, x, -12, 2, 1.5, C.pale); });
      brush('-45,-26,13 -47,-46,13 -30,-63,12 0,-68,12 30,-63,12 47,-46,13 45,-26,13', { rough: 0.5 }).fill(g, C.ink); brush('-45,-26,6 -47,-46,6 -30,-63,5 0,-68,5 30,-63,5 47,-46,6 45,-26,6', { rough: 0.4 }).fill(g, C.pale);
      const b = form('-50,-30! 50,-30! 57,34! 38,45 0,50 -38,45 -57,34!', { w: [3, 7], rough: 0.7 }); b.draw(g, C.pale, C.ink); b.within(g, () => { blot('42,-40! 41,0 47,60! 80,60! 80,-40!').fill(g, C.ink); });
      dot(g, 0, -30, 54, 12, C.ink); dot(g, 0, -30.5, 49, 8, C.pale); dot(g, 1, -29.5, 42, 4.8, C.ink); g.textAlign = 'center'; g.fillStyle = C.hot; g.font = '31px Thick'; g.fillText('MOM', -5, 28); g.restore();
    }, [-134, -28, 72, 110], { still: true });
    // ---- a gardening glove, half price. fingers are drawn live, this is the rest of it
    const DAISY = (g, x, y, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + x; dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.72, C.accent); } dot(g, x, y, r * 0.62, r * 0.62, C.hot); };
    M.daisy = DAISY;
    M.glove = form('-150,-46! -112,-74 -58,-84 -4,-76 42,-54 66,-22 58,10 36,18! 18,10 -2,19 -24,10! -44,20 -66,20 -86,8! -106,17 -130,9 -150,-3!', { w: [3, 8], shade: 1, rough: 0.8 });
    M.gloveSh = blot('80,-46! 52,-40! 40,-14! 24,-32! 8,-4! -10,-28! -28,0! -48,-24! -66,4! -86,-20! -104,6! -124,-16! -140,6! -160,-10! -160,40! 80,40!');
    M.lobe = form('0,15! -13,6 -15,-10 -4,-22 12,-16 16,2 10,12!', { w: [1.8, 4.4], shade: 0.8 }); M.rib = brush('-3,-15,.8 -8,-5,2.8 -3,7,.8', { rough: 0.3 }); M.lobeSh = merge(blot('10,-24! 7,-6 8,14! 24,18! 24,-20!', { rough: 0.6 }), feather('9,-16 7,-4 8,10', { n: 6, len: [3, 8], w: 3.4, dir: Math.PI, flat: 1 })); M.lobes = cel(M.sprites, [C.deep], (g, c) => { M.lobe.draw(g, c, C.ink); M.lobe.within(g, () => M.lobeSh.fill(g, C.ink)); M.rib.fill(g, C.accent); }, [-24, -32, 26, 26], 1.7);
    M.ham = buildMouse(25900, { ink: C.ink, pale: C.pale, hot: C.hot });
  }

  /* the look of someone who is not angry, just disappointed. local: outer corner on the left; flip -1 for the viewer's right eye */
  function lidEye(g, x, y, flip, o) {
    const f = flip, open = clamp(o.open, 0, 1.3), O = [-33, 2], I = [26, 8], a = o.ang || 0;
    g.save(); g.translate(x, y); g.scale(f * (o.s || 1), o.s || 1);
    if (o.wince > 0.5) { line(g, [[-37, -17, 1.4], [-8, -5, 9], [25, 2, 10.5, 1], [-3, 9, 8.5], [-34, 19, 1.4]], C.ink); for (const [px, py, an] of [[-33, -16, -2.9], [-22, -11, -2.5]]) line(g, [[px, py, 4], [px + Math.cos(an) * 13, py + Math.sin(an) * 13, 0.5]], C.ink); g.restore(); return; }
    if (o.joy > 0.5) { const z = o.joy; line(g, [[-36, 13, 1.2], [-26, -3 * z, 6.5], [-3, -13 * z, 9.5], [18, -2 * z, 7], [28, 12, 1.2]], C.ink); for (const [px, py, an] of [[-31, 4, -2.7], [-24, -5, -2.3], [-13, -11, -1.95]]) line(g, [[px, py, 4.4], [px + Math.cos(an) * 14, py + Math.sin(an) * 14, 0.5]], C.ink); g.restore(); return; }
    const upper = (k) => g.bezierCurveTo(-22, lerp(8, -32, k) - a * 3, 14, lerp(12, -30, k) + a * 15, I[0], I[1]), lower = () => g.bezierCurveTo(16, 20, -18, 21, O[0], O[1]);
    g.beginPath(); g.moveTo(O[0], O[1]); upper(1.08); lower(); g.closePath(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = o.lid || C.deep; g.fill();
    if (open > 0.04) {
      g.beginPath(); g.moveTo(O[0], O[1]); upper(open); lower(); g.closePath(); g.save(); g.clip(); g.fillStyle = o.white || C.pale; g.fillRect(-40, -44, 80, 74);
      const x0 = o.cross || 0, r = 14.5 * (o.iris === undefined ? 1 : o.iris), ix = lerp(-3 + o.look.x * 12 * f, 19, x0), iy = lerp(o.look.y * 8 - Math.max(0, open - 1) * 8, 3, x0);
      dot(g, ix, iy, r + 2.4, r + 2.4, C.ink); dot(g, ix, iy, r, r, o.color || C.accent); dot(g, ix, iy, r * 0.36, r * 0.62, C.ink); if (r > 6) dot(g, ix - 5 * f, iy - 5, r * 0.2, r * 0.24, C.pale);
      g.restore();
    }
    line(g, [[O[0] - 12, O[1] - 9, 0.6], [O[0], O[1] + 1, 5], [-14, lerp(6, -18.6, open) - a * 1.6, 7.6], [6, lerp(10, -18, open) + a * 6, 7.2], [I[0] + 3, I[1] + 2, 1.6]], C.ink);
    for (const [px, py, l, an] of [[-31, 0, 18, -2.95], [-29, -5, 20, -2.45]]) line(g, [[px, py, 6.4], [px + Math.cos(an) * l, py + Math.sin(an) * l, 0.8]], C.ink);        // two lashes, where they do not lie on the paint
    g.restore();
  }
  /* two caterpillars that have been her eyebrows for so long that they get a card at Christmas. b: [up, slant] */
  function crawler(g, x, y, b, flip, t) {
    for (let i = 5; i >= 0; i--) {
      const u = i / 5, px = lerp(-34, 26, u), arch = -11 * Math.sin(u * Math.PI) - 2, hump = Math.sin(t * 2.2 - i * 0.9) * 1.3 * (1 + Math.max(0, b[0]) * 0.1), qx = x + px * flip, qy = y + arch + hump - b[0] + (u - 0.5) * b[1] * 26, r = 7.6 - Math.abs(i - 3) * 0.5;
      dot(g, qx, qy, r + 2.6, r + 2.6, C.ink); dot(g, qx, qy, r - 0.4, r - 0.4, i % 2 ? C.accent : C.deep);
      if (i === 0) { line(g, [[qx - 3 * flip, qy - 6, 4], [qx - 10 * flip, qy - 17, 0.8]], C.ink); dot(g, qx - 2 * flip, qy - 1, 3.6, 3.6, C.pale); dot(g, qx - 3 * flip, qy - 1, 1.8, 1.8, C.ink); }
    }
  }
  /* m: w half width, up how high the corners go, open, skew. lips, then far too many teeth, all the same size */
  function smile(g, m, c = {}) {
    const ink = c.ink || C.ink, lp = c.lp || 1, w = m.w, u = m.up, o = Math.max(0, m.open), sk = m.skew * 8, lip = c.lip || C.hot, yl = -u - sk, yr = -u + sk, mid = u * 0.9;
    g.beginPath(); g.moveTo(-w - 5, yl - 3); g.bezierCurveTo(-w * 0.55, mid * 0.62 - 6 * lp, -w * 0.22, mid - 12 * lp, -5, mid - 9 * lp); g.quadraticCurveTo(0, mid - 6 * lp, 5, mid - 9 * lp); g.bezierCurveTo(w * 0.22, mid - 12 * lp, w * 0.55, mid * 0.62 - 6 * lp, w + 5, yr - 3);
    g.bezierCurveTo(w * 0.78, mid + o * 1.32 + 13 * lp, -w * 0.78, mid + o * 1.32 + 13 * lp, -w - 5, yl - 3); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); g.fillStyle = lip; g.fill();
    const low = (k) => g.bezierCurveTo(w * 0.68, mid + o * 1.32 * k, -w * 0.68, mid + o * 1.32 * k, -w + 1, yl), inner = () => { g.beginPath(); g.moveTo(-w + 1, yl); g.bezierCurveTo(-w * 0.5, mid * 0.9, w * 0.5, mid * 0.9, w - 1, yr); low(1); g.closePath(); };
    inner(); g.fillStyle = ink; g.fill(); g.lineWidth = 2.6; g.stroke();
    if (o > 3) {
      g.save(); inner(); g.clip();
      const white = c.teeth || C.pale, gap = c.n ? w * 2 / c.n : 10.2, wide = o > 24;          // c.n: so many teeth, and they grow with the mouth. Without it they stay as they are, and a wider mouth shows more of them
      if (wide) { dot(g, 0, mid + o * 0.98, w * 0.5, o * 0.4, c.tongue || C.hot); line(g, [[0, mid + o * 0.72, 0.5], [1, mid + o * 0.9, 2.6], [0, mid + o, 0.6]], ink); }
      const h = Math.min(o * 0.5, 17);
      if (!wide) { g.fillStyle = white; g.fillRect(-w - 4, -u - 20, w * 2 + 8, 200); g.fillStyle = ink; for (let i = -0.5 - Math.floor(w / gap); i * gap < w; i++) { const x = i * gap, z = i === 0.5 ? 2.8 : 1.4; g.fillRect(x - z, -u - 20, z * 2, 200); } if (o > 13) { g.beginPath(); g.moveTo(-w, yl); g.bezierCurveTo(-w * 0.5, mid * 0.9 + o * 0.5, w * 0.5, mid * 0.9 + o * 0.5, w, yr); g.lineWidth = 3; g.stroke(); } }
      else for (let i = 1 - Math.ceil(w / gap); i * gap < w; i++) {
        const x = i * gap, k = (x / w + 1) / 2, v = 1 - k, b = 3 * v * k, yu = v * v * v * yl + b * mid * 0.9 + k * k * k * yr, yd = v * v * v * yl + b * (mid + o * 1.32) + k * k * k * yr, tw = gap * 0.43, room = Math.min(h, (yd - yu) * 0.4);
        g.fillStyle = white; if (i) { g.beginPath(); g.moveTo(x - tw, yu - 4); g.lineTo(x + tw, yu - 4); g.lineTo(x + tw * 0.8, yu + room); g.lineTo(x - tw * 0.8, yu + room); g.fill(); } g.beginPath(); g.moveTo(x - tw, yd + 5); g.lineTo(x + tw, yd + 5); g.lineTo(x + tw * 0.7, yd - room * 0.7); g.lineTo(x - tw * 0.7, yd - room * 0.7); g.fill();
      }
      g.restore();
    }
    for (const [x, y, d] of [[-w - 5, yl - 3, -1], [w + 5, yr - 3, 1]]) line(g, [[x + d * 1, y - 9, 0.6], [x + d * 6, y - 1, 3.4], [x + d * 2, y + 8, 0.6]], ink);
  }

  /* a rope of vine (or, on Bea, of hair): fat lobes laid left over right. q: [x, y, width] points */
  function braid(g, q, o) {
    const s = BT.Ink.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, 5), N = BT.Ink.normals(s, false);
    // each lobe lies at a length of its own, counted from the tip, and so it stays in its place there. A longer vine has more of them: they come out where it begins, behind her cheek or under the desk
    const R = F.ruler(s, N), P = []; for (let d = R.all, k = 0, a; d > 0; d -= a[2] * (o.gap || 0.36) + 2.5) P.unshift([a = R.at(d), a.slice(3), k++, 0.5 + 0.5 * smooth(0, 6, d)]);
    if (o.back !== false) tube(g, q.map((a) => [a[0], a[1], a[2] * 0.7]), o.ink, { w: [0, 0] });
    for (const [a, n, i, k] of P) { const d = i % 2 ? 1 : -1, z = a[2] / 34 * k; at(g, a[0] + n[0] * d * a[2] * 0.2, a[1] + n[1] * d * a[2] * 0.2, Math.atan2(n[1], n[0]) + (d > 0 ? 0.62 : -0.62) + (o.up ? Math.PI : 0), z * d, () => { if (o.pics[o.fill]) o.pics[o.fill].draw(g); else o.pics.live(g, o.fill); }, z); }
    return s;
  }
  const VINE = () => ({ pics: M.lobes, fill: C.deep, ink: C.ink });

  /* petal i of 12 at angle a. fold turns it up and over, like the real thing */
  function petals(g, t, p, fold, dark, front) {
    const N = 12;
    for (let n = 0; n < N; n++) {
      const j = [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6][n], u = clamp(fold + 0.03 * Math.sin(t * 1.1 - j * 0.5) + (fold > 0.02 && fold < 0.98 ? 0.07 * Math.sin(j * 2.3) : 0), -0.05, 1), c = Math.cos(u * Math.PI); if ((u > 0.5) !== front) continue;
      let a = (j + 0.5) / N * TAU; const gone = clamp(p.shed - SHED.indexOf(j), 0, 1), low = Math.atan2(Math.sin(Math.PI - a), Math.cos(Math.PI - a));
      a += low * p.droop * 0.62; const r = lerp(62, dark ? 128 : 112, Math.max(clamp(u * 1.6), dark ? 1 : 0)) + p.flare * 16 - gone * -20, lit = Math.cos(a + 0.9), k = p.droop > 0.6 ? 2 : lit > 0.25 ? 0 : lit > -0.6 ? 1 : 2;
      const b0 = M.bare[j] || [0, 0]; if (gone < b0[0] - 0.3) b0[1] = t; b0[0] = gone; M.bare[j] = b0; if (gone >= 1) continue; const age = t - b0[1], bud = age >= 0 && age < 0.45 ? Math.max(0.05, outBack(clamp(age / 0.45 - 0.02 * n))) : 1;          // what has come off grows back, it does not fly back
      const wob = Math.sin(t * 0.7 + j * 1.3) * 0.03 + Math.sin(t * 31 + j) * 0.03 * p.flare;          // shut, each leaf lies over the lit side of the one above it, on the left: turned over there, or half the bud is a black hole
      at(g, Math.sin(a) * r + Math.sin(gone * 9 + j) * 30 * gone, -Math.cos(a) * r + gone * gone * 330, a + wob + gone * 2.4 * (j % 2 ? 1 : -1), bud * (1 + 0.1 * Math.sin(u * Math.PI)) * (1 - p.flare * 0.12) * (dark && front && j > 5 ? -1 : 1), () => (dark ? M.jaw[lit > 0 ? 0 : 1] : M.petal[k]).draw(g), bud * (Math.abs(c) < 0.12 ? 0.12 * (c < 0 ? -1 : 1) : c) * (1 + p.flare * 0.08));
    }
  }

  function boss(g, t, s) {
    const p = M.pose(s, t), e = s.enraged, calm = s.calm ? 0 : 1, blow = s.hurt * s.hurt, lean = clamp(p.stare);
    const still = 1 - lean, breath = Math.sin(t * 1.1) * still, sway = Math.sin(t * 0.55) * still, see = M.look(s, t, HEAD[0], HEAD[1]), you = { x: 0, y: 0.5 };
    // phase two: the flower shuts, and what opens is not a flower
    const shut = e <= 0 || e >= 1 ? 0 : e < 0.5 ? smooth(0, 0.45, e) : 1 - smooth(0.55, 0.95, e), dark = e >= 0.5;
    const fold = Math.max(p.fold, shut, lean * 0.24);
    g.save(); if (p.sink) g.translate(0, p.sink * 0.2); if (blow) g.translate(noise1(t * 40, 6) * 13 * blow * calm, -7 * blow);

    g.save(); g.translate(HEAD[0] + p.x + sway * 4 + see.x * 5 * still, HEAD[1] + p.y - breath * 2 + p.sink * 0.8); g.rotate(p.turn + sway * 0.03 + s.beat * 0.012 * Math.sin(t * 6)); const size = p.size * (1 + lean * 0.07 - blow * 0.05); g.scale(size, size);
    // ---- the flower
    if (!dark) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, low = Math.atan2(Math.sin(Math.PI - a), Math.cos(Math.PI - a)); at(g, Math.sin(a) * 52, -Math.cos(a) * 52, a + low * p.droop * 0.5 + Math.sin(t * 0.8 + i) * 0.03, 0.96 + 0.02 * Math.sin(t * 1.1 + i), () => M.sepal.draw(g)); }
    const lag = clamp(M.lag(t, p.turn) - p.turn, -0.3, 0.3) * calm, lagX = clamp(M.lagX(t, p.x) - p.x, -24, 24) * calm, late2 = (front) => { g.save(); g.translate(lagX * 0.5, 0); g.rotate(lag * 0.7); petals(g, t, p, fold, dark, front); g.restore(); };       // the flower comes after the face
    late2(false);
    if (dark) { at(g, 0, 0, 0.22 + Math.sin(t * 0.4) * 0.06, 1, () => M.fangs[0].draw(g)); at(g, 0, 0, Math.sin(t * 0.3) * -0.08, 1 + (0.035 * Math.sin(t * 1.7) + p.flare * 0.05) * still, () => M.fangs[1].draw(g)); }
    else at(g, 0, 0, Math.sin(t * 0.3) * 0.05, 1, () => M.teeth.draw(g));
    if (dark) at(g, Math.sin(t * 0.8) * 7 * still, Math.cos(t * 1.1) * 4 * still + 4, Math.sin(t * 0.6) * 0.07 * still, 0.76, () => face(g, t, s, p, see, you, lean, blow, dark)); else face(g, t, s, p, see, you, lean, blow, dark);          // it was only ever the bait
    if (fold > 0.5) late2(true);
    if (p.closed > 0.5 && s.moodT > 0.05) shutUp(g, t, see, dark, clamp((s.moodT - 0.05) / 0.07));

    g.restore();

    if (p.over < 0.5) canArm(g, t, p, breath);
    g.restore();
  }
  /* shut. and through the crack, two eyes that would like to know how much it was */
  function shutUp(g, t, see, dark, k) {
    g.fillStyle = C.deep; g.strokeStyle = C.ink; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-86, -20); g.quadraticCurveTo(0, -20 - 58 * k, 88, -20); g.quadraticCurveTo(0, -20 + 52 * k, -86, -20); g.closePath(); g.stroke(); g.fill();
    if (k > 0.6) for (const d of [-1, 1]) lidEye(g, d * 38, -20, -d, { open: 1.1, ang: -0.5, iris: 0.42, look: see, s: 0.86, ...(dark ? LAMP : 0) });
  }
  const LAMP = { white: C.accent, color: C.hot, lid: C.ink };
  function face(g, t, s, p, see, you, lean, blow, dark) {
    const m = { ...p.smile }; m.open += s.talk * 16 * Math.abs(Math.sin(t * 11)); m.w += lean * 30; m.up += lean * 13; m.open += lean * 5;
    const jawDrop = Math.max(0, m.open - 18) * 0.86, jaw = (x, y, o) => { const k = smooth(20, 100, y); o[0] = x * (1 - jawDrop * 0.0012 * k); o[1] = y + jawDrop * k; };
    M.face.draw(g, C.pale, C.ink, jaw);
    M.face.within(g, () => { if (p.shade > 0.02) at(g, 0, (p.shade - 1) * 130, 0, 1, () => M.shade.fill(g, C.deep)); at(g, Math.max(0, m.w - 46) * 1.3 + p.shade * 14, 0, 0, 1, () => { M.moon.fill(g, C.ink, jaw); M.comb.fill(g, C.ink, jaw); }); }, jaw);          // the wider she smiles, the further the dark edge backs off
    for (const d of [-1, 1]) dot(g, d * (58 + lean * 8), 32 - lean * 6, 19, 17, C.hot);
    M.bob.forEach((f, i) => { f.draw(g, C.deep, C.ink); f.within(g, () => { M.bobHairs[i].fill(g, C.ink); if (i) M.bobSh.fill(g, C.ink); }); M.bobLn[i].fill(g, C.accent); });
    const eye = lean > 0.3 ? you : { x: lerp(see.x, p.lead[0], p.lead[2]), y: lerp(see.y, p.lead[1], p.lead[2]) }, shut = lean > 0.05 || s.mood === 'dread' || s.mood === 'hurt' || s.mood === 'crossed' ? 0 : Math.max(F.blink(t, 4.7), wince(M.move), blow > 0.5 && s.mood !== 'dying' ? 1 : 0);
    for (const [i, d] of [[0, 1], [1, -1]]) lidEye(g, -40 * d, -10, d, { open: lerp(p.open[i], 1.06, lean) * (1 - shut), joy: p.joy, wince: p.wince, ang: p.ang, look: eye, cross: p.cross, iris: p.iris * (1 - lean * 0.45), ...(dark ? LAMP : 0) });
    crawler(g, -40, -47, p.brow[0], 1, t); crawler(g, 40, -47, p.brow[1], -1, t + 1);
    M.nose.fill(g, C.ink);
    g.save(); g.translate(0, 52); smile(g, m); g.restore(); bead(g, t, -76, -2, p.bead, C.pale, C.ink);
    M.antler.forEach((f, i) => { f.draw(g, C.pale, C.ink); f.within(g, () => { M.antlerSh.fill(g, C.ink); M.bark.fill(g, C.ink); }); });
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-40, -10, 26], [40, -10, 26]], mouth: [0, 50, Math.max(28, m.w * 0.72)], chin: [0, 104 + jawDrop], brow: [0, -74, 54], top: [0, -100, 100], k: 1.15, own: TREE });
  }
  /* two antlers. what would you have done */
  const ball = (x, y, r) => [`${x},${y - 0.34},.7 ${x},${y - r},.7`, '=' + BT.Doodles.ring(r, -1.6).split(' ').map((q) => { const [a, b, w] = q.split(',').map(Number); return `${(a + x).toFixed(3)},${(b + y).toFixed(3)},${w}`; }).join(' '), `${x - r * 0.86},${y - r * 0.2},.8 ${x},${y + r * 0.16},1.1 ${x + r * 0.86},${y - r * 0.2},.8`], TREE = BT.Doodles && { horns: [{ on: 'top', s: [...ball(-1.02, 0.12, 0.2), ...ball(1.04, 0.16, 0.21), ...ball(-1.62, 0.02, 0.18), ...ball(1.66, -0.02, 0.19), '=0,-.62,1! .1,-.34,1! .38,-.32,1! .16,-.14,1! .25,.14,1! 0,-.02,1! -.25,.14,1! -.16,-.14,1! -.38,-.32,1! -.1,-.34,1! 0,-.64,1!'], drip: [[1, 0.4, 16], [4, 0.5, 26], [12, 0.45, 14]] }] };
  /* her left hand (on the right for us) has the can by its handle, the way one carries a suitcase: four fingers go down over the bar, the thumb is on the far side of it */
  function canArm(g, t, p, breath) {
    const x = p.hand[0] + Math.sin(t * 0.9) * 3, y = p.hand[1] - breath * 3, ex = p.arm[0], ey = p.arm[1], r = p.tip + Math.sin(t * 1.3) * 0.035;
    braid(g, [[ex + 96, 400, 48], [ex + 62, 210, 46], [ex + 34, 60, 44], [ex + 18, lerp(60, ey, 0.55), 42], [ex, ey, 38], [lerp(ex, x, 0.55) + 6, lerp(ey, y - 50, 0.5) - 8, 32], [x + 4, y - 44, 27]], VINE());
    if (p.wet > 0.05) water(g, t, x, y, r, p.wet);
    at(g, x, y, r, CAN, () => { M.can.draw(g); }); const a = r * 0.7 - Math.PI / 2, gx = x + 13 * Math.sin(r), gy = y - 13 * Math.cos(r), c = Math.cos(a), d = Math.sin(a), wx = gx + 53 * c - 17 * d, wy = gy + 53 * d + 17 * c;
    at(g, gx, gy, a, 1.14, () => F.hold.back(g, PAW, { r: 4, thumb: 'none', wrist: [49, 15] })); const V = { ...VINE(), back: false }, k = 40 * 0.2;
    braid(g, [[lerp(ex, wx, 0.6), lerp(ey, wy - 8, 0.75), 31], [lerp(ex, wx, 0.85), wy - 8, 33]], V); braid(g, [[wx - d * k, wy + c * k, 40], [wx - d * k - c * 4, wy + c * k - d * 4, 40]], V);          // her sleeve is a vine, and its last lobe always sits on the wrist
  }
  const PAW = { fill: C.accent, ink: C.ink, nail: C.hot, hi: C.pale }, CAN = 0.88;
  function water(g, t, x, y, r, k) {
    const c = Math.cos(r), d = Math.sin(r), rx = x - 112 * c - 0 * d, ry = y - 112 * d + 0 * c;
    for (let i = 0; i < 6; i++) { const u = (t * 1.7 + i / 6) % 1, sp = (i % 3 - 1) * 12, q = [rx - 14 * u + sp * (0.5 + u), ry + 150 * u * u + 26 * u]; if (i > 6 * k) continue; F.drop(g, ...q, 7.6, Math.PI / 2, C.ink, C.ink); F.drop(g, ...q, 6, Math.PI / 2, C.pale, C.ink); }
  }
  function bossHand(g, t, s) {
    const p = M.pose(s, t), v = Stage.view, q = rest(94, -14, 87, -4), sill = sills(g), lift = s.lift, up = smooth(0, 1, lift), high = p.slap;
    g.save(); if (p.sink) g.translate(-p.sink * 0.3, p.sink * 0.3);
    if (lift < 0.985) at(g, q.x - up * (v.side ? Math.max(190, q.x - v.l + 120) : 190) - high * 8, q.y - up * 250 - Math.sin(up * Math.PI) * 26 - high * 66, -0.5 * up - 0.2 * high, v.side ? 0.78 : 0.95, () => glove(g, t, s, p, Math.max(lift, high > 0.04 ? 0.31 + high * 0.08 : 0), sill));          // across it leaves through the edge of the window, which is further away
    if (p.over >= 0.5) sill(g, () => canArm(g, t, p, 0));
    g.restore();
  }
  /* a toe of moss that points down: yellow at the end, and one claw. x where, y how long, u 0..1 how far it is lifted */
  function toe(g, x, y, u) {
    tube(g, [[x + 3, -14, 40], [x, 22 - u * 14, 44], [x + 1, y - 21, 37]], C.deep, { w: [2.8, 7.5], shade: 0.9, blunt: 0.62, ink: C.ink, inside: (c) => {
      c.fillStyle = C.ink; c.beginPath(); c.moveTo(x + 10, -20); c.quadraticCurveTo(x + 17, 14, x + 9, 34 - u * 14); c.lineTo(x + 12, y + 20); c.lineTo(x + 40, y + 20); c.lineTo(x + 40, -20); c.fill();
      c.fillStyle = C.accent; c.beginPath(); c.moveTo(x - 30, y - 34); c.quadraticCurveTo(x - 8, y - 24, x + 14, y - 38); c.lineTo(x + 14, y + 20); c.lineTo(x - 30, y + 20); c.fill(); c.fillStyle = C.ink; c.beginPath(); c.moveTo(x + 11, y - 42); c.lineTo(x + 15, y - 10); c.lineTo(x + 9, y + 20); c.lineTo(x + 40, y + 20); c.lineTo(x + 40, y - 42); c.fill();
    } });
    line(g, [[x - 14, 24 - u * 14, 0.6], [x - 2, 19 - u * 14, 3.6], [x + 12, 23 - u * 14, 0.6]], C.ink);
    const a = x - 1, b = y - 18; g.beginPath(); g.moveTo(a - 9.5, b); g.bezierCurveTo(a - 12, b + 13, a - 5, b + 25, a + 4, b + 33); g.bezierCurveTo(a + 10, b + 23, a + 12, b + 11, a + 9.5, b); g.quadraticCurveTo(a, b - 7, a - 9.5, b); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = C.pale; g.fill();
  }
  /* the left one lies on the page: moss, four toes over the edge, the thumb flat along it (across the thumb stays under the paw). When it slaps, they jump */
  function glove(g, t, s, p, lift, sill) {
    const dig = p.grip * 6 + s.hurt * 5, wave = (i) => { const k = (t % 4.3) * 2.6 - (3 - i) * 0.55; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * clamp(1 - p.grip * 1.4) : 0; }, X = [-88, -44, 2, 44], LEN = [52, 66, 66, 52];
    if (lift < 0.3) sill(g, () => { for (let i = 0; i < 4; i++) dot(g, X[i] + 12, LEN[i] - 10, 23, 22 * (1 - lift * 3), C.ink, 0.1); if (!Stage.view.side) dot(g, 84, 13, 34, 13 * (1 - lift * 3), C.ink); g.fillStyle = C.ink; g.fillRect(-92, 20, 162, 34 * (1 - lift * 3)); });
    sill(g, () => braid(g, [...long(-560, 84, 70), [-330, 6, 66], [-230, -26, 62], [-140, -26, 54]], VINE()));
    if (!Stage.view.side) at(g, 46, -14, -1.36, -1, () => toe(g, 0, 58, 0), 1);
    for (let i = 0; i < 4; i++) { const u = Math.max(wave(i), clamp(lift * 2.4 - (3 - i) * 0.16)); toe(g, X[i], LEN[i] + dig - u * 24, u); }
    M.glove.draw(g, C.deep, C.ink); M.glove.within(g, () => { M.gloveSh.fill(g, C.ink); });
    M.daisy(g, 22, -44, 9);
    mouse(g, t, M.ham, -66, -70, 1.22, p.note, { x: 1 });
  }

  /* during the change: spring arrives, all of it, in about a third of a second */
  function morphBeat(g, t, p) {
    const k = (p - 0.25) / 0.125; if (k <= 0 || k >= 1) return;
    const up = smooth(0, 0.42, k), out = smooth(0.72, 1, k);
    for (let i = 0; i < 7; i++) {
      const d = i % 2 ? 1 : -1, x = d * (30 + i * 30), h = (300 + 60 * hash(i * 7)) * up, q = []; for (let j = 0; j <= 6; j++) { const u = j / 6; q.push([x + Math.sin(u * 5 + i + t * 2) * 34 * u - d * u * 60, 50 - h * u + out * 420, (28 - i) * (1 - u * 0.8)]); }
      tube(g, q, C.deep, { w: [3, 8], ink: C.ink }); for (const j of [2, 3, 4, 5]) at(g, q[j][0], q[j][1], (j % 2 ? 0.4 : 2.7) + hash(i + j) * 0.4, up * 1.5, () => { Z.leaf.draw(g, j % 2 ? C.accent : C.hot, C.ink); });
    }
  }

  /* ================================================================ STAMPEDE  (page space)
     telegraph: a hole in every square that will bring forth a mouse, and somebody looks out of it. Sit on it and it is gone.
     attack: she slaps the page and out they jump. Seconds from the start of the attack mood, so the paw and the mice agree */
  const JUMP = { dur: 1.1, slap: 0.36, air: 0.3, step: 0.05 };
  function buildMice() {
    const spr = (draw, box, o) => { const q = F.sprite(draw, box, o); M.sprites.push(q); return q; };
    // in the air, all fours
    M.leap = spr((g) => {
      seed(26100); for (const [w, c] of [[9.5, C.ink], [5.4, C.hot]]) line(g, [[26, 34, w], [52, 42, w * 0.9], [66, 24, w * 0.7], [58, 6, w * 0.3]], c);
      for (const d of [-1, 1]) { dot(g, d * 32, 32, 18, 13, C.ink, d * 0.5); dot(g, d * 32, 32, 14, 9, C.pale, d * 0.5); }
      for (const d of [-1, 1]) { line(g, [[d * 18, 6, 21], [d * 48, -6, 17]], C.ink); line(g, [[d * 18, 6, 14], [d * 48, -6, 10.5]], C.pale); for (const q of [-0.6, 0, 0.6]) line(g, [[d * 48, -6, 8], [d * (48 + 14 * Math.cos(q)), -8 + 14 * Math.sin(q), 6]], C.ink); dot(g, d * 50, -7, 6, 5.6, C.hot); }
      for (const d of [-1, 1]) { dot(g, d * 33, -38, 27, 26, C.ink); dot(g, d * 33, -38, 21.5, 20.5, C.pale); dot(g, d * 33, -36, 14, 13, C.hot); }
      const f = form('0,-40 -30,-32 -42,-4 -36,24 -18,44 0,50 18,44 36,24 42,-4 30,-32', { w: [3, 7], rough: 1 }); f.draw(g, C.pale, C.ink); f.within(g, () => blot('30,-44! 34,-10 25,20 8,52! 60,60! 60,-44!', { rough: 1 }).fill(g, C.ink));
      for (const d of [-1, 1]) { dot(g, d * 15, -12, 13.5, 14.5, C.ink); dot(g, d * 15, -12, 11, 12, C.pale); dot(g, d * 14, -10, 5, 6, C.ink); for (const y of [7, 14]) for (const [w, c] of [[4.6, C.ink], [1.8, C.pale]]) line(g, [[d * 16, y, w], [d * 40, y - 4 + (y - 7), w * 0.9], [d * 60, y - 8 + (y - 7) * 2, w * 0.4]], c); }
      blot('-18,12! 0,17 18,12! 15,32 0,40 -15,32', { rough: 0.8 }).fill(g, C.ink); g.fillStyle = C.pale; g.fillRect(-9, 14, 8, 15); g.fillRect(1, 14, 8, 15); dot(g, 0, 6, 8, 6, C.ink); dot(g, 0, 5.6, 6, 4.2, C.hot);
    }, [-76, -70, 76, 60]);
    seed(26200); M.rim = form('-47,0 -41,-14! -30,-12 -19,-22! -6,-16 10,-24! 20,-15 36,-18! 40,-6 49,1! 37,8 31,17! 14,13 2,21! -12,14 -28,18! -35,8', { w: [2, 4], rough: 0.6 });
  }
  const mouth = (c, k = 1) => ({ x: c.x, y: c.y + c.size * 0.2, rx: c.size * 0.36 * k, ry: c.size * 0.135 * k });
  function hole(g, c, k) { if (k < 0.03) return; const q = mouth(c, k); at(g, q.x, q.y, 0, c.size / 100 * k, () => M.rim.draw(g, C.pale, C.ink)); dot(g, q.x, q.y, q.rx, q.ry, C.ink); }
  /* out 0 nobody .. 1 down to its paws */
  function lookOut(g, t, c, i, out, alarm) {
    const q = mouth(c), z = c.size / 100; g.save(); g.beginPath(); g.rect(q.x - q.rx * 1.6, q.y - 200, q.rx * 3.2, 200); g.ellipse(q.x, q.y, q.rx, q.ry, 0, 0, Math.PI); g.clip(); mouse(g, t + i, M.ham, q.x, q.y + z * lerp(92, 24, out), z * 1.02, [alarm, 0, 0], { x: Math.sin(t * 0.9 + i * 2.1) * 1.4 }); g.restore();
  }
  function telegraph(g, t, a) { a.cells.forEach((c, i) => { const u = (t * 0.34 + i * 0.37) % 1; hole(g, c, 1); lookOut(g, t, c, i, smooth(0, 0.1, u) * (1 - 0.55 * smooth(0.82, 0.92, u)), 0); }); }
  const attack = {
    dur: JUMP.dur, hit: (JUMP.slap + JUMP.air) / JUMP.dur,
    draw(g, p, a) {
      const t = p * JUMP.dur, gone = smooth(JUMP.dur - 0.12, JUMP.dur, t), L = a.cells.slice().sort((x, y) => x.y - y.y);
      L.forEach((c, i) => { const u = t - JUMP.slap - i * JUMP.step; hole(g, c, 1 - smooth(JUMP.air, JUMP.air + 0.12, u)); if (u < 0) lookOut(g, t, c, i, 1 - 0.5 * smooth(-0.14, 0, u), 1); });
      L.forEach((c, i) => {
        const u = t - JUMP.slap - i * JUMP.step, z = c.size / 100; if (u < 0) return; const k = clamp(u / JUMP.air), up = Math.sin(k * Math.PI), sit = u - JUMP.air, sq = sit > 0 ? 1 - 0.3 * Math.exp(-sit * 16) * Math.cos(sit * 26) : 1 + 0.14 * up;
        for (let j = 0; j < 6; j++) { const b = -Math.PI * (0.12 + 0.76 * j / 5), v = 150 + 60 * hash(j * 5 + i), r = z * (6 + 2 * hash(j)) * (1 - u / 0.42); if (r > 0.6) dot(g, c.x + Math.cos(b) * (z * 30 + v * u), c.y + z * 20 + Math.sin(b) * v * u + 480 * u * u, r, r * 0.8, j % 2 ? C.ink : C.deep); }       // a few crumbs of earth
        at(g, c.x, c.y + z * lerp(16, 0, k) - z * 74 * up + (1 - sq) * 30 * z, (i % 2 ? 1 : -1) * 0.22 * up, z * (0.66 + 0.42 * up + 0.04 * k) * (2 - sq) * (1 - gone), () => M.leap.draw(g), z * (0.66 + 0.42 * up + 0.04 * k) * sq * (1 - gone));
      });
    },
  };

  // ---- parts Bea and her mother share
  /* a mouse, sitting up, from in front. feet at 0,0, sixty high without the ears. note: [alarm, nibbling, applause], look {x, cross}, in: its hands are in the pocket */
  function buildMouse(sd, k) {
    seed(sd); return { ...k, body: form('-15,1! -25,-8 -25,-23 -18,-32 -21,-43 -15,-55 0,-60 15,-55 21,-43 18,-32 25,-23 25,-8 15,1!', { w: [2, 4.8], shade: 0.8, rough: 0.5 }), shade: blot('9,-70! 13,-52 9,-36 14,-20 8,4! 40,4! 40,-70!', { rough: 0.8 }) };
  }
  function mouse(g, t, h, x, y, size, note, look) {
    const [alarm, , clap] = note, hop = Math.abs(Math.sin(t * 11)) * 4 * alarm, sniff = Math.sin(t * 19) * (Math.sin(t * 1.3) > 0 ? 0.9 : 0), lx = clamp(look.x || 0, -1, 1) * 2, X = look.cross || 0, claps = clap * Math.abs(Math.sin(t * 6)), r = lerp(6.2, 7.6, alarm), pr = lerp(3.8, 2.4, alarm);
    at(g, x, y - hop, Math.sin(t * 1.4) * 0.04, size, () => {
      for (const [w, c] of [[8.4, h.ink], [4.6, h.pale]]) line(g, [[18, -5, w], [38, -1, w * 0.9], [50, -13, w * 0.75], [45, -27, w * 0.55], [51, -38 + Math.sin(t * 2.4) * 3, w * 0.3]], c);
      for (const d of [-1, 1]) at(g, d * 19, -53, d * lerp(0.3, 0.02, alarm) + Math.sin(t * 2.1 + d) * 0.04, 1, () => { dot(g, 0, -8, 16.5, 17, h.ink); dot(g, -0.6, -8.6, 13.4, 13.8, h.pale); dot(g, 0, -7, 8.4, 9.4, h.hot); });
      h.body.draw(g, h.pale, h.ink); h.body.within(g, () => h.shade.fill(g, h.ink));
      for (const d of [-1, 1]) for (const [y0, y1] of [[-34, -39], [-29, -28]]) for (const [w, c] of [[5.4, h.ink], [2.4, h.pale]]) line(g, [[d * 9, y0, w], [d * 21, (y0 + y1) / 2 + sniff, w * 0.95], [d * 34, y1 + sniff * 2, w * 0.6]], c, w);
      for (const d of [-1, 1]) { const shut = alarm < 0.5 && t % 4.1 < 0.14 ? 0.12 : 1; dot(g, d * 9.4, -44, r + 1.8, r + 1.8, h.ink); dot(g, d * 9.4, -44, r, r * shut, h.pale); dot(g, d * 9.4 + lerp(lx, d * -3, X), -43.4 + X * 1.6, pr, pr * shut, h.ink); }
      g.fillStyle = h.ink; g.fillRect(-5, -31, 10, 9); g.fillStyle = h.pale; g.fillRect(-3.6, -30, 3.1, 6.6); g.fillRect(0.5, -30, 3.1, 6.6); dot(g, 0, -34 + sniff * 0.6, 5.4, 4.4, h.ink); dot(g, 0, -34.4 + sniff * 0.6, 3.5, 2.6, h.hot === h.ink ? h.pale : h.hot);
      if (!look.in) for (const d of [-1, 1]) { const q = lerp(7, 2, claps); tube(g, [[d * 19, -19, 9.5], [d * 13, -14, 9], [d * q, -16, 8.6]], h.pale, { w: [1.8, 3.2], ink: h.ink, root: 9 }); }
    });
  }

  function build() {
    L = {}; L.room = Stage.layer((g, v) => paintRoom(g, v, null), 0.5); L.lime = Stage.layer((g, v) => quiet(21000, () => jarred(g, stand(v), C.accent, false)), 0.5); L.loud = Stage.layer((g, v) => paintRoom(g, v, C), 0.5); buildBea(); buildGarden(); buildMom(); buildMice();
    for (const k in L) if (k !== 'night' && k !== 'loud' && k !== 'lime') L[k].paint();
    M.late = [...M.fangs, ...M.jaw]; [...W.sprites, ...M.sprites, ...Z.sprites].forEach((q) => { if (!M.late.includes(q) && !Z.late.includes(q)) q.bake(); });
  }
  function free() { if (!L) return; for (const k in L) L[k].free(); [...W.sprites, ...M.sprites, ...Z.sprites].forEach((s) => s.free()); Z = W = M = L = null; }
  BT.Scenes = BT.Scenes || {};
  BT.Scenes.biology = { moods: ['crossed'], palette: C, build, free, classroom, student, studentHand, world, boss, bossHand, telegraph, attack, morphBeat };
})(window.BT = window.BT || {});

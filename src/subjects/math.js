/* TIC TAC GO: Math. Cal across the desk, and Count Calculus, lord of the remainder.

     TOOLS    a clock that ticks, ruler-straight limbs, seven-segment digits, bats
     HOW THEY MOVE   parts that leave and arrive at different moments, springs for whatever hangs, little scenes for the time nothing happens, nerves
     HANDS AND SLEEVES   flesh without seams, cloth with an elbow in it
     ROOM     venetian blinds and somebody who sleeps in them. then the colour comes up through it
     CAL      poses, then parts, then draw
     TRANSYLVANIA  a moon marked off like a protractor. round two: a crescent
     COUNT    poses, then parts, then draw
     ZERO     telegraph and attack, in page space
   He counts. That is all he does: on his fingers, on the abacus, on his watch, and whatever you write is the next number.
   The echo: widow's peak, bat ears, popped collar, braces, and a hand in the air that shows how many it is by now. There are never more than two hands: when one of them has the cape, the page has none.
   Round two: he is divided. Infinity stays above the line, his mouth goes below it.
   He moves like a second hand: hold, hold, snap. Only cloth, bats and numbers are allowed to be smooth. */
(function (BT) {
  'use strict';
  const { TAU, INK, PAPER, clamp, lerp, smooth, outBack, rnd, noise1, seed, merge, form, blot, brush, bristles, feather, hatch } = BT.Ink.knife;
  const F = BT.Figure, { KEEP, at, dot, line, tube, track, lay, corner, mix } = F, Stage = BT.Stage;

  const C = { ink: '#150a10', deep: '#7d0f22', hot: '#b79ae8', accent: '#f7d774', pale: '#f3ead8' };
  const VAMP = { fill: C.hot, ink: C.ink, tip: C.pale }, KIDSKIN = { fill: PAPER, ink: INK };
  const all = (list, make, o) => merge(...list.map((s) => make(s, o)));
  /* over a small page the picture comes closer: this much of each side is gone then, 0 .. -34. Whatever has to be seen whole moves in by as much, and so does the arm that acts */
  const tight = () => Math.max(-34, Math.min(0, Stage.view.r - 237));
  const narrow = (p, hand, elbow, f = 1) => { const n = tight() * f; if (!n) return p; const k = n * smooth(90, 170, p[hand][0]), q = (a) => [a[0] + k, ...a.slice(1)]; return { ...p, [hand]: q(p[hand]), [elbow]: q(p[elbow]) }; };
  let R = null, K = null, W = null, D = null, L = null, colour = false;       // room, kid, world, Dracula, layers; colour: whose page it is

  /* ================================================================ TOOLS */
  /* A hand on the page rests most of the time. key: the numbers it depends on (null: it is not at rest). As long as they stay what they were it is one stamp, on the very pixels it was painted on, and while they move it is drawn. box: [left, top, right, bottom] of it.
     One small canvas, there from the first rehearsal on. Whoever has bent the brush (the map by night, a head cut off its body) gets the drawing itself */
  function hold(list) {
    let cv = null, was = null, on = null, x = 0, y = 0, e = 0, f = 0; const own = Object.prototype.hasOwnProperty, near = (p, q) => !!p && p.length === q.length && p.every((v, i) => Math.abs(v - q[i]) < 0.004);
    const h = { bake() {}, free() { if (cv) BT.Ink.drop(cv); cv = was = on = null; }, draw(g, key, box, paint) {
      if (!key || own.call(g, 'drawImage') || own.call(g, 'save')) { was = null; paint(g); return; } const v = Stage.view, m = g.getTransform(), k = [m.a * 99, m.b * 99, m.c * 99, m.d * 99, v.W, v.H, v.dpr, v.cx, Stage.epoch || 0].concat(key);
      if (!near(on, k)) {
        const X = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.a * p + m.c * q + m.e)), Y = [box[0], box[2]].flatMap((p) => [box[1], box[3]].map((q) => m.b * p + m.d * q + m.f)), l = Math.floor(Math.max(-30, Math.min(...X))), t = Math.floor(Math.max(-30, Math.min(...Y))), w = Math.ceil(Math.min(v.W * v.dpr + 30, Math.max(...X))) - l, d = Math.ceil(Math.min(v.H * v.dpr + 30, Math.max(...Y))) - t;
        if (w > 0 && d > 0 && (!cv || cv.width < w || cv.height < d) && !(cv && near(was, k))) { if (cv) BT.Ink.drop(cv); cv = BT.Ink.canvas(w + 2, d + 2); on = null; }
        if (!near(was, k) || g.canvas.width < 16 || !cv || cv.width < w || cv.height < d) { was = k; paint(g); return; }
        const q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); q.setTransform(m.a, m.b, m.c, m.d, m.e - l, m.f - t); q.save(); paint(q); q.restore(); on = k; x = l; y = t; e = m.e; f = m.f;
      }
      was = k; g.save(); g.setTransform(1, 0, 0, 1, x + Math.round(m.e - e), y + Math.round(m.f - f)); g.drawImage(cv, 0, 0); g.restore();
    } };
    list.push(h); return h;
  }
  /* what does not bend is painted once, and then it is a picture */
  const print = (list, draw, box, zoom = 1) => { const q = F.sprite(draw, box, { still: true, zoom }); list.push(q); return q; };
  /* n: the beat we are on. k: 0..1 how far into it. e: the same, but all the movement is over in the first `snap` seconds */
  function tick(t, every, snap = 0.16) { const u = t / every, n = Math.floor(u), k = u - n; return { n, k, e: 1 - Math.pow(1 - clamp(k * every / snap), 3) }; }
  const bounce = (n, m) => { n = ((n % (2 * m)) + 2 * m) % (2 * m); return n > m ? 2 * m - n : n; };      // 0 1 .. m .. 1 0 1
  const shape = (g, pts, color) => { g.fillStyle = color; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };

  /* a limb with corners: straight segments through P, widths w, one hard shadow plane. everything is in the caller's space, so the light holds still */
  function rod(g, P, w, fill, ink, o = {}) {
    const e = o.e === undefined ? 3 : o.e, n = P.length - 1, waist = o.waist === undefined ? 0.84 : o.waist, S = [];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; S.push({ a, b, x: (b[0] - a[0]) / l, y: (b[1] - a[1]) / l, wa: w[i] / 2, wb: w[i + 1] / 2 }); }
    const quad = (s, z) => {
      const { a, b, x, y } = s, m = (s.wa + s.wb) / 2 * waist + z, wa = s.wa + z, wb = s.wb + z, ax = a[0] - x * z, ay = a[1] - y * z, bx = b[0] + x * z, by = b[1] + y * z, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      g.moveTo(ax - y * wa, ay + x * wa); g.lineTo(mx - y * m, my + x * m); g.lineTo(bx - y * wb, by + x * wb); g.lineTo(bx + y * wb, by - x * wb); g.lineTo(mx + y * m, my - x * m); g.lineTo(ax + y * wa, ay - x * wa); g.closePath();
    };
    g.save(); g.translate(e * 0.26, e * 0.38); g.fillStyle = ink; g.beginPath(); for (const s of S) quad(s, e * 0.88); g.fill(); g.restore();       // heavier below and to the right
    g.fillStyle = fill; g.beginPath(); for (const s of S) quad(s, 0); g.fill();
    g.fillStyle = ink;
    if (o.shade !== 0) {
      g.beginPath();
      for (const s of S) {
        const d = -s.y * 0.6 + s.x * 0.8 > 0 ? 1 : -1, nx = -s.y * d, ny = s.x * d, M = (s.wa + s.wb) / 2 * waist, mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2, q = o.shade || 0.35;
        const wa = s.wa + 1, wb = s.wb + 1; g.moveTo(s.a[0] + nx * wa - s.x, s.a[1] + ny * wa - s.y); g.lineTo(s.a[0] + nx * s.wa * (0.9 - q * 2), s.a[1] + ny * s.wa * (0.9 - q * 2)); g.lineTo(mx + nx * M * (1.25 - q * 2), my + ny * M * (1.25 - q * 2)); g.lineTo(s.b[0] + nx * s.wb * (1 - q * 2), s.b[1] + ny * s.wb * (1 - q * 2)); g.lineTo(s.b[0] + nx * wb + s.x, s.b[1] + ny * wb + s.y); g.lineTo(mx + nx * (M + 1), my + ny * (M + 1)); g.closePath();
      }
      g.fill();
    }
    if (o.joint !== 0) for (let i = 1; i < n; i++) { const s = S[i], p = P[i], k = s.x * 0.6 + s.y * 0.8 > 0 ? -1 : 1, W = s.wa * 0.92 * k, z = o.joint || 3.4; shape(g, [[p[0] - s.y * W - s.x * z / 2, p[1] + s.x * W - s.y * z / 2], [p[0] - s.y * W + s.x * z / 2, p[1] + s.x * W + s.y * z / 2], [p[0] + s.y * W, p[1] - s.x * W]], ink); }
  }
  /* the end of one of his fingers. he sharpens them */
  function point(g, x, y, dx, dy, w, len, skin) {
    const h = w / 2, e = 3.4, q = (u, v) => [x + dx * u - dy * v, y + dy * u + dx * v];
    shape(g, [q(0, h + e), q(len + 6, 0), q(0, -h - e)], skin.ink);
    shape(g, [q(0, h), q(len * 0.6, h * 0.4), q(len * 0.5, 0), q(len * 0.6, -h * 0.4), q(0, -h), q(len * 0.17, 0)], skin.tip);
  }
  const SEG = { n: 'ceg', o: 'cdeg', r: 'eg', u: 'cde', d: 'bcdeg', b: 'cdefg', Y: 'bcdfg', 2: 'abdeg', 5: 'acdfg', 6: 'acdefg', 9: 'abcdfg', h: 'cefg', E: 'adefg', L: 'def', O: 'abcdef', S: 'acdfg', B: 'abcdefg', G: 'acdefg', 0: 'abcdef', 7: 'abc', 3: 'abcdg', 4: 'bcfg', 1: 'bc', 8: 'abcdefg', P: 'abefg', ' ': '' };
  /* a calculator's digits. a dot after a letter sits at its foot, one before it at its head: turn 0.7734 round and see */
  function led(g, str, x, y, h, color) {
    const w = h * 0.54, q = h * 0.15, gap = w * 1.48, cs = [...str].filter((c) => c !== '.' && c !== "'"); let X = x - (cs.length * gap - (gap - w)) / 2;
    g.fillStyle = color;
    for (const c of str) {
      if (c === '.') { g.fillRect(X - gap + w + q * 0.35, y + h / 2 - q / 2, q, q); continue; } if (c === "'") { g.fillRect(X - gap + w + q * 0.35, y - h / 2 - q / 2, q, q); continue; }
      for (const k of SEG[c] || '') { if (k === 'a') g.fillRect(X + q * 0.6, y - h / 2 - q / 2, w - q * 1.2, q); else if (k === 'g') g.fillRect(X + q * 0.6, y - q / 2, w - q * 1.2, q); else if (k === 'd') g.fillRect(X + q * 0.6, y + h / 2 - q / 2, w - q * 1.2, q); else g.fillRect((k === 'f' || k === 'e' ? X : X + w) - q / 2, (k === 'f' || k === 'b' ? y - h / 2 : y) + q * 0.3, q, h / 2 - q * 0.6); }
      X += gap;
    }
  }
  const hand = (g, str, x, y, size, turn, color, font = 'Hand', align = 'center') => at(g, x, y, turn, 1, () => { g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(str, 0, 0); });
  /* three wingbeats, baked. eye: color of the eyes, face: this one is Cal */
  function batSprites(ink, eye, rim) {
    const up = '0,14! -6,4! -16,-2! -30,-26! -62,-40! -52,-22! -54,-6! -42,-10! -36,6! -26,0! -18,14! -8,10! 0,26!', mid = '0,14! -6,2! -18,-4! -40,-12! -70,-6! -56,2! -54,16! -42,8! -32,20! -24,8! -14,16! -8,10! 0,26!', low = '0,12! -6,0! -18,-4! -34,2! -56,26! -42,22! -36,38! -28,22! -18,28! -14,12! -8,12! 0,26!';
    return [up, mid, low].map((w) => F.sprite((g) => {
      const flip = w.replace(/(^|\s)(-?[\d.]+),/g, (m, a, x) => a + -parseFloat(x) + ','), body = '-9,2! -13,-20! -4,-9! 4,-9! 13,-20! 9,2! 8,18! 0,28! -8,18!';
      for (const q of [w, flip, body]) { const f = form(q, { w: rim ? [1.6, 2.4] : [0, 0], rough: 0.4, step: 3 }); if (rim) f.black(g, rim); }
      for (const q of [w, flip, body]) blot(q, { rough: 0.4, step: 3 }).fill(g, ink);
      if (eye) { dot(g, -4.4, 0, 2.7, 2.7, eye); dot(g, 4.4, 0, 2.7, 2.7, eye); }
    }, [-76, -46, 76, 44], { still: true }));
  }
  const flap = [0, 1, 2, 1];
  /* ================================================================ HOW THEY MOVE
     A pose never arrives in one piece. Every number in it belongs to a part of him, and every part has its own moment: the eyes go first, then the head, the
     mouth, the hand finger by finger, the body, and last whatever hangs on it. What is fastened at one end only (ears, tie, collar, beads) is on a spring. */
  /* it wants to be where it is told, gets there a little late and goes a little too far. Asked twice in one frame it says the same thing twice */
  const hang = (stiff = 190, damp = 13) => { let x = null, v = 0, last = 0, was = 0; return (to, t) => {
    const dt = t - last, jump = dt === 0 && to !== was; last = t; was = to; if (x === null || dt < 0 || dt > 0.3 || jump) { x = to; v = 0; return x; }       // another pose at the same instant: somebody is taking photographs
    const n = Math.ceil(dt / 0.01), h = dt / n; for (let i = 0; i < n; i++) { v += ((to - x) * stiff - v * damp) * h; x += v * h; } return x; }; };
  /* [seconds late, how many times the mood's own time it takes, how far it draws back first, how far it goes over] */
  const PART = { eyes: [0, 0.55, 0, 0.5], brow: [0.02, 0.7, 0, 1.7], head: [0.05, 1, 0.11, 1.5], mouth: [0.07, 0.75, 0, 1.6], hand: [0.05, 1, 0.12, 1.2], body: [0.09, 1.1, 0.07, 1.1], cloth: [0.12, 1.3, 0, 1.9], cape: [0.02, 1.05, 0.09, 1.1], flat: [0, 0.8, 0, 0], now: [0, 1e-6, 0, 0] };
  const go = (u, back, over) => { if (u <= 0) return 0; if (u >= 1) return 1; const a = back ? 0.25 : 0; if (u < a) return -back * Math.sin(u / a * Math.PI); const v = (u - a) / (1 - a) - 1; return 1 + (over + 1) * v * v * v + over * v * v; };
  /* hands swing, they do not slide: from a to b with a belly, upward if they go across, outward if they go up */
  const swing = (a, b, k, bow) => { const dx = b[0] - a[0], dy = b[1] - a[1], z = Math.sin(Math.PI * clamp(k)) * bow * (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : -Math.sign(dy)); return [a[0] + dx * k + dy * z, a[1] + dy * k - dx * z]; };
  /* one pose on its way into another, u seconds after it set out, in about d seconds. q 1: everybody at his own pace, 0: all at once, because something hit them */
  function arrive(from, to, u, d, whose, q = 1) {
    const o = {}; for (const key in to) {
      const [late, long, back, over] = PART[whose[key] || 'head'], k = go((u - late * q) / (d * long), back * q, over);
      o[key] = key === 'curl' ? to.curl.map((v, i) => mix(from.curl[i], v, go((u - (late + 0.02 * i) * q) / (d * long), 0, 0.9))) : key === 'wrist' || key === 'elbow' ? swing(from[key], to[key], k, key === 'wrist' ? 0.2 : 0.1) : mix(from[key], to[key], k);
    } return o;
  }
  /* For what he does of his own accord nobody has written down how it begins and how it ends. Every number runs after the place it ought to be, eyes quickly, cloth slowly, and overshoots a little */
  const RUN = { eyes: [900, 50], brow: [400, 27], head: [240, 21], mouth: [400, 29], hand: [250, 21], body: [150, 17], cloth: [120, 11], cape: [160, 15], flat: [600, 49], now: null };
  function chase(whose) {
    let X = null, V = null, P = null, last = 0; const leaves = (o, way = [], out = []) => { for (const k in o) typeof o[k] === 'number' ? out.push([...way, k]) : leaves(o[k], [...way, k], out); return out; }, home = (o, w) => (w.length < 2 ? o : w.length < 3 ? o[w[0]] : o[w[0]][w[1]]);
    return (to, t) => {
      const o = mix(to, to, 0), dt = t - last; last = t; if (!P) { P = leaves(to).filter((w) => RUN[whose[w[0]] || 'head']); X = new Float64Array(P.length); V = new Float64Array(P.length); }
      const fresh = dt < 0 || dt > 0.3, n = Math.ceil(Math.max(0, dt) / 0.01) || 1, h = dt / n;
      P.forEach((w, i) => { const q = home(o, w), k = w[w.length - 1], T = q[k]; if (fresh) { X[i] = T; V[i] = 0; return; } const [a, b] = RUN[whose[w[0]] || 'head']; if (dt > 0) for (let j = 0; j < n; j++) { V[i] += ((T - X[i]) * a - V[i] * b) * h; X[i] += V[i] * h; } q[k] = X[i]; });
      return o;
    };
  }
  /* poses as in Figure.poser: rest complete, the others only what differs from it, as numbers or as (moodT, t, s) => numbers; idle is what he does of his own accord. sudden[mood] 0..1 is q above.
     Every frame gets a copy, so it may be changed. wink: a big turn of the head takes a blink with it */
  function rig(poses, speed, whose, sudden) {
    const follow = chase(whose), now1 = Object.keys(whose).filter((k) => whose[k] === 'now'); let now = null, from = null, mood = null, was = 0, wink = false;
    return (s, t) => {
      const m = poses[s.mood] ? s.mood : 'idle', idle = follow(poses.idle(s.moodT, t, s), t), p = poses[m], base = m === 'idle' ? null : now1.reduce((o, k) => { o[k] = idle[k]; return o; }, { ...poses.rest }), to = base ? mix(base, typeof p === 'function' ? p(s.moodT, t, s) : p, 1) : idle, d = speed[m] || 0.3, q = sudden[m] === undefined ? 1 : sudden[m];
      if (m !== mood || s.moodT < was) { from = m === mood && m === 'hurt' ? null : now; mood = m; wink = !!from && q > 0.5 && Math.abs(to.turn - from.turn) > 0.08; } was = s.moodT;       // hit again before the last one is over: they stay in the grimace
      now = from && s.moodT < d * 1.4 + 0.2 ? arrive(from, to, s.moodT, d, whose, q) : { ...to };
      now.wink = wink && s.moodT < 0.15 ? Math.sin(s.moodT / 0.15 * Math.PI) : 0; return { ...now };
    };
  }
  /* what somebody does while he waits: little scenes [seconds, (u, round) => what differs], one after another. chase() sees to it that they run into each other */
  function score(list) {
    const all = list.reduce((n, a) => n + a[0], 0); return (t, base) => { const n = Math.floor(t / all); let u = t - n * all, i = 0; while (i < list.length - 1 && u >= list[i][0]) u -= list[i++][0]; return mix(base, list[i][1](u, n), 1); };
  }
  /* What lies on the page, loaded, and is not meant kindly. k 0.3: a look at it. 0.6: the smile is still there but nobody is in it. 1: away from here, and hold on to something */
  const nerves = (t, k = 0) => ({ k, look: smooth(0.06, 0.2, k) * Math.max(F.beat(t, 2.3, lerp(0.5, 2, k), 0.12, 0.12), smooth(0.8, 1, k)), stiff: smooth(0.34, 0.62, k), sweat: smooth(0.44, 0.62, k), away: smooth(0.64, 1, k) });
  /* What the fingers on the page do meanwhile, 0 is the little one, 4 the first. Waiting: one of them taps, never the one you expect. Thinking: the first one knocks. Winning: they roll */
  const drum = (s, t, beat, odd) => (i) => {
    if (s.mood === 'idle') { const T = tick(t, beat, 0.1); return ((T.n * 7) % odd + odd) % odd === i ? Math.sin(clamp(T.k * beat / 0.2) * Math.PI) : 0; }
    if (s.mood === 'think') return i === 4 ? Math.max(0, Math.sin(((t % 0.52) / 0.2) * Math.PI)) * (t % 0.52 < 0.2 ? 0.8 : 0) : 0;
    if (s.mood === 'smug') { const u = (t + i * 0.075) % 1.5; return u < 0.19 ? Math.sin(u / 0.19 * Math.PI) * 0.9 : 0; } return 0;
  };
  /* your stroke is on its way across his face: he can not help following it */
  const follow = (p, s) => { const c = s.cross || 0; if (c > 0 && c < 1 && s.mood !== 'crossed') p.lead = mix(p.lead, [lerp(-1, 1, c), lerp(-1, 1, c), 1], smooth(0, 0.12, c)); return p; };
  /* nobody sits perfectly still: the weight goes from one side to the other, slowly, unless they hold their breath */
  const shift = (p, t, far, lean) => { const k = Math.sin(t * 0.43) * 0.7 + Math.sin(t * 0.171 + 1) * 0.5; if (p.still < 0.5) { if (p.body) p.body = [p.body[0] + k * far, p.body[1], p.body[2] + k * lean]; else { p.x += k * far; p.lean += k * lean; } } return p; };
  /* how hard this blow was, 0.35 .. 1. s.hurt fades within half a second, the face they pull lasts longer */
  let struck = 0; const force = (s) => (struck = s.moodT < 0.05 ? s.hurt : Math.max(struck, s.hurt));

  /* ================================================================ HANDS AND SLEEVES */
  /* the outline of a finger or an arm through [x, y, width]: points with their normals, the far end round (blunt: how long the tip is), both ends if `both` */
  function limb(q, blunt = 1.15, both = false, step = 5) {
    const s = BT.Ink.sample(q.map((a) => ({ x: a[0], y: a[1], w: a[2] })), false, step), N = BT.Ink.normals(s, false), n = s.length, P = [], e = s[n - 1], [nx, ny] = N[n - 1], r = e[2] / 2, a0 = Math.atan2(ny, nx);
    for (let i = 0; i < n; i++) P.push([s[i][0] + N[i][0] * s[i][2] / 2, s[i][1] + N[i][1] * s[i][2] / 2, N[i][0], N[i][1]]);
    for (let k = 1; k < 9; k++) { const a = a0 + Math.PI * k / 9, x = Math.cos(a), y = Math.sin(a), f = Math.sin(Math.PI * k / 9) * r * (blunt - 1); P.push([e[0] + x * r - ny * f, e[1] + y * r + nx * f, x, y]); }
    for (let i = n - 1; i >= 0; i--) P.push([s[i][0] - N[i][0] * s[i][2] / 2, s[i][1] - N[i][1] * s[i][2] / 2, -N[i][0], -N[i][1]]);
    if (both) { const b = s[0], [mx, my] = N[0], c0 = Math.atan2(-my, -mx); for (let k = 1; k < 8; k++) { const a = c0 + Math.PI * k / 8, x = Math.cos(a), y = Math.sin(a); P.push([b[0] + x * b[2] / 2, b[1] + y * b[2] / 2, x, y]); } }
    return P;
  }
  /* an outline from a string, once and for all */
  const outline = (str, step = 5) => { const s = BT.Ink.sample(BT.Ink.pts(str), true, step); if (BT.Ink.area(s) < 0) s.reverse(); const N = BT.Ink.normals(s, true); return s.map((p, i) => [p[0], p[1], N[i][0], N[i][1]]); };
  /* pieces of one hand as one hand: first everybody's contour, then everybody's skin, so there is no seam where they meet. rot: how far the paper is turned, the light does not turn with it */
  function flesh(g, parts, skin, w = [1.2, 4.4], rot = 0) {
    const sx = Math.cos(0.75 - rot), sy = Math.sin(0.75 - rot);
    g.fillStyle = skin.ink; for (const P of parts) { g.beginPath(); for (const p of P) { const d = clamp((p[2] * sx + p[3] * sy) * 0.5 + 0.5), e = w[0] + (w[1] - w[0]) * d * Math.sqrt(d); g.lineTo(p[0] + p[2] * e, p[1] + p[3] * e); } g.closePath(); g.fill(); }
    g.fillStyle = skin.fill; for (const P of parts) { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); }
  }
  /* an arm in cloth through shoulder, elbow, wrist: straight bones, a corner where it bends with creases in the crook, and light only along the side that looks up and to the left.
     o: rim the color of that light, line its width, folds, soft how far the cloth bags, both: light on the other side as well (black in front of black) */
  function sleeve(g, P, w, fill, o = {}) {
    const n = P.length - 1, D = [], S = [[], []], add = (j, x, y) => S[j].push([x, y]), soft = o.soft || 0, crook = [], tip = [];
    for (let i = 0; i < n; i++) { const x = P[i + 1][0] - P[i][0], y = P[i + 1][1] - P[i][1], l = Math.hypot(x, y) || 1; D.push([x / l, y / l, l]); }
    [1, -1].forEach((k, j) => { for (let i = 0; i <= n; i++) {
      const a = D[Math.max(0, i - 1)], b = D[Math.min(n - 1, i)], h = w[i] / 2 * k, turn = (a[0] * b[1] - a[1] * b[0]) * k, c = 1 + a[0] * b[0] + a[1] * b[1], mx = a[1] + b[1], my = -a[0] - b[0];
      if (i === 0 || i === n) { add(j, P[i][0] + b[1] * h, P[i][1] - b[0] * h); } else if (turn > 0 || c < 0.12) {       // outside: the corner is cut, like cardboard over a bone
        const z = Math.min(1.16, 1 / Math.max(0.3, c)) , q = Math.hypot(mx, my) || 1; add(j, P[i][0] + a[1] * h, P[i][1] - a[0] * h); tip[i] = [P[i][0] + (q > 0.2 ? mx / q : a[0] * k) * h * z * 1.04, P[i][1] + (q > 0.2 ? my / q : a[1] * k) * h * z * 1.04]; add(j, ...tip[i]); add(j, P[i][0] + b[1] * h, P[i][1] - b[0] * h);
      } else { const z = Math.min(1 / c, Math.min(a[2], b[2]) * 0.8 / Math.max(1, Math.abs(h) * Math.hypot(mx, my))); crook[i] = [P[i][0] + mx * h * z, P[i][1] + my * h * z]; add(j, ...crook[i]); }
    } });
    const bag = (L) => { for (let i = 0; i < L.length; i++) { const p = L[i], q = L[i - 1]; if (!q || !soft) { g.lineTo(p[0], p[1]); continue; } const x = p[0] - q[0], y = p[1] - q[1], l = Math.hypot(x, y) || 1, d = L === S[0] ? 1 : -1; g.quadraticCurveTo((p[0] + q[0]) / 2 + y / l * soft * d, (p[1] + q[1]) / 2 - x / l * soft * d, p[0], p[1]); } };
    g.beginPath(); bag(S[0]); const back = S[1].slice().reverse(); S[0].d = 1; for (let i = 0; i < back.length; i++) { const p = back[i], q = back[i - 1]; if (!q || !soft) g.lineTo(p[0], p[1]); else { const x = p[0] - q[0], y = p[1] - q[1], l = Math.hypot(x, y) || 1; g.quadraticCurveTo((p[0] + q[0]) / 2 + y / l * soft, (p[1] + q[1]) / 2 - x / l * soft, p[0], p[1]); } } g.closePath();
    if (o.ink) { g.lineJoin = 'miter'; g.miterLimit = 3; g.lineWidth = o.edge || 7; g.strokeStyle = o.ink; g.stroke(); } g.fillStyle = fill; g.fill(); if (!o.rim) return;
    const wide = o.line || 3.4;
    for (let i = o.from || 0; i < n; i++) for (const k of o.both ? [1, -1] : [1]) {
      const [x, y, l] = D[i], lit = (y * -0.55 + -x * -0.83 >= 0 ? 1 : -1) * k, a = (u) => { const h = lerp(w[i], w[i + 1], u) / 2 * lit - lit * (wide * 0.5 + 1.4); return [P[i][0] + x * l * u + y * h, P[i][1] + y * l * u - x * h]; }, z = k > 0 ? 1 : 0.5, inn = (j) => { const e = D[j - 1], f = D[j]; return crook[j] && (e[0] * f[1] - e[1] * f[0]) * lit < 0 && e[0] * f[0] + e[1] * f[1] < 0.88; }, u0 = i > 0 && inn(i) ? 0.3 : 0.07, u1 = i < n - 1 && inn(i + 1) ? 0.66 : 0.93;       // not through the crook: the folds are there
      line(g, [[...a(u0), 0.4], [...a(lerp(u0, u1, 0.32)), wide * z], [...a(lerp(u0, u1, 0.72)), wide * 0.8 * z], [...a(u1), 0.4]], o.rim);
    }
    /* the cloth is squeezed in the crook: two folds start there, side by side, one up the arm and one down it, and lose themselves on the way round */
    if (o.folds !== 0) for (let i = 1; i < n; i++) {
      const a = D[i - 1], b = D[i], c = crook[i], e = tip[i], W = w[i]; if (!c || !e || a[0] * b[0] + a[1] * b[1] > 0.88) continue;
      for (const [d, z, far] of [[[-a[0], -a[1]], 1, 0.62], [b, 0.8, 0.5]]) { const x0 = c[0] + d[0] * W * 0.13, y0 = c[1] + d[1] * W * 0.13, x1 = e[0] + d[0] * W * 0.62, y1 = e[1] + d[1] * W * 0.62, at = (u, s) => [lerp(x0, x1, u) - d[0] * W * s, lerp(y0, y1, u) - d[1] * W * s]; line(g, [[...at(0.02, 0), 0.6], [...at(far * 0.45, 0.07), wide * z], [...at(far, 0.02), 0.3]], o.rim); }
    }
  }
  /* a white cuff round a wrist that comes from e: len along the arm, w its width */
  function cuff(g, e, x, y, w, len, fill, ink, o = {}) {
    at(g, x, y, Math.atan2(y - e[1], x - e[0]), 1, () => {
      const h = w / 2, P = [[-len, -h * 0.94], [1, -h], [3, 0], [1, h], [-len, h * 0.94]]; for (const [z, zz, c] of [[1.6, 4.4, ink], [0, 0, fill]]) { g.fillStyle = c; g.beginPath(); P.forEach(([a, b], i) => g.lineTo(a + (i > 0 && i < 4 ? z : -z), b + (b < 0 ? -z : b > 0 ? zz : 0))); g.closePath(); g.fill(); }
      line(g, [[-len * 0.25, -h * 0.9, 0.6], [-len * 0.18, 0, 2.2], [-len * 0.25, h * 0.9, 0.6]], ink); if (o.stud) dot(g, -len * 0.58, h * (o.at === undefined ? 0.5 : o.at), 3.6, 3.6, o.stud);
    });
  }
  /* Where the hand lies. Upright: dx, dy from the corner of the page. Across it lies on the lower edge of their window, to the right of your heart: out is how far it is from its middle to the left of the finger next to the little one, which has to be seen.
     most: no further in than that, or it lies on the mouth. On a small glass one sees more of them below the mouth, and it may go further. With the left thumb there is no heart on that side, and half of it is what has to stay in the window. low: so much further over the edge */
  const beside = (dx, dy, o) => {
    const v = Stage.view, q = corner(dx, dy); if (!v.side) return q; const room = Math.max(0, q.y - dy + 30) * (o.room || 2.8); q.y += o.low || 0;
    q.x = v.flip ? Math.max(dx - 300, Math.min(q.x, (v.pr - v.cx) / v.s + o.half)) : Math.min(o.most + room, (v.rest - (v.short ? 10 : 18) * v.z - v.cx) / v.s + o.out); return q;
  };
  /* across only the fingers go over the edge of their window: what is left of x, a sleeve or an arm, ends there. gone 0..1: the whole hand goes down behind it. The edge is taken in whole pixels, or a sleeve leaves a grey hair on it */
  const edge = () => { const v = Stage.view; return (v.hero[3] - v.desk) / v.s; };
  const sleeveless = (g, x, gone) => { if (!Stage.view.side) return; const y = edge(), w = y + (1 - gone) * 90; g.beginPath(); [[-3e3, -3e3], [3e3, -3e3], [3e3, w], [x, w], [x, y], [-3e3, y]].forEach((q) => g.lineTo(q[0], q[1])); g.closePath(); g.clip(); };
  const HAND = { half: 74, out: 62, most: -140, room: 2.2 };
  /* the page's upper edge under scene x. Across the page lies beside him, and his hand is on the lower edge of his window */
  const edgeY = (x) => { const v = Stage.view; if (v.side) return beside(0, 0, HAND).y; const q = Stage.sceneToScreen(x, 0), p = Stage.screenToPage(q.x, v.desk); return Stage.pageToScene(p.x, -v.pageH / 2).y; };
  /* where his hand has the page. Across it lies to the right of your heart */
  const holdX = (dx) => beside(dx, 0, HAND).x;
  /* he has let go, and his hand goes down behind the page. Across that is behind the desk */
  const behind = (g) => { if (Stage.view.side) { sleeveless(g, 3e3, 1); return; } const y0 = edgeY(-300), y1 = edgeY(300); g.beginPath(); g.moveTo(-700, -900); g.lineTo(700, -900); g.lineTo(700, y1 - 1); g.lineTo(300, y1 - 1); g.lineTo(-300, y0 - 1); g.lineTo(-700, y0 - 1); g.closePath(); g.clip(); };
  /* across the desk begins higher up, and a finger that comes down on it comes down by that much earlier: or it would lie on your candy */
  const desk = () => (Stage.view.side ? 46 : 0);
  /* what he throws, he throws at the page: down upright, across to the side where it lies, right or left */
  const aim = (down, right, left) => { const v = Stage.view; return !v.side ? down : v.flip ? left : right; };
  /* ================================================================ ROOM
     The maths room, by night. Nobody asked for the arch in the window, or for so much stone. The moon stands behind the blinds and is all the light there is. Three depths: the moon with somebody asleep before it; the wall, where
     a sum has got out of hand; and close by, left the clock with thirteen hours, right the board on which he keeps an inventory, and candles, counted in fives.
       L.room in ink      L.dusk the same, and the moon is gold      L.hue the room in all of its colours */
  const POT = {
    bare: { moon: PAPER, wall: '#241e1b', mid: '#3d3530', far: '#6a6055', rim: PAPER, chalk: '#b9ae9b', sheet: PAPER, wax: PAPER, bad: INK },
    dusk: { moon: C.accent },
    full: { moon: C.accent, wall: '#2c0a16', mid: '#520f22', far: '#8d2338', rim: C.hot, chalk: C.pale, sheet: C.hot, wax: C.pale, bad: C.deep },
  };
  POT.dusk = Object.assign({}, POT.bare, POT.dusk); const P = Object.assign({}, POT.bare); let pot = 'bare';
  const dyed = (which, fn) => { const was = pot; if (was === which) return fn(); const q = Q; pot = which; Object.assign(P, POT[which]); Q = TINT[which === 'full' ? 1 : 0]; try { return fn(); } finally { pot = was; Q = q; Object.assign(P, POT[was]); } };
  const soaked = (s) => clamp(((s.flood || 0) - 0.36) / 0.6);
  /* With the last blow he gets his colours, all at once, and they break out of his face. Only while they run is anything drawn twice */
  function twice(g, s, fn) { const k = soaked(s); if (k < 1) dyed('bare', fn); if (k <= 0) return; if (k >= 1) return dyed('full', fn); g.save(); sweep(g, -14, -190, 760, k * k * 0.9 + k * 0.1, 47); g.clip(); dyed('full', fn); g.restore(); }
  const DUTCH = 0.055;
  const tilted = (g, fn) => { g.save(); g.translate(0, -180); g.rotate(DUTCH); g.translate(0, 180); fn(); g.restore(); };
  const ARCH = '-256,-90! -256,-262 -236,-330 -184,-392 -86,-452! 12,-392 64,-330 84,-262 84,-90!', SLAT = 25;
  const clockX = (v) => -Math.min(338, v.r - 2), clockY = (v) => Math.max(0, v.t + 340), clocked = (v) => v.r > 250, boardX = 250, lightsX = (v) => Math.min(300, v.r - 34);
  function paintRoom(g, v) {
    seed(51000); g.fillStyle = INK; g.fillRect(-520, -700, 1040, 780); const wide = v.r > 300;
    tilted(g, () => {
      // stone. it takes the light only round the window
      const joints = (x0, x1, c, w, miss) => { const q = []; for (let j = 0; j < 11; j++) { const y = -404 + j * 37 + 3 * F.hash(j); for (let i = 0; i < 9; i++) { const x = x0 + i * 62 + (j % 2) * 31; if (x > x1) break; if (F.hash(i * 13 + j * 7 + x0) > miss) q.push(`${x},${y},.6 ${x + 24},${y - 1.5},${w} ${x + 56},${y + 1},.6`); if (F.hash(i * 5 + j * 11 + x0) > miss) q.push(`${x + 1},${y + 2},.8 ${x - 1},${y + 17},${w} ${x + 1},${y + 33},.6`); } } if (q.length) all(q, brush, { rough: 1, dry: 0.2 }).fill(g, c); };
      joints(-470, -270, P.mid, 3, -0.3); joints(92, 470, P.mid, 3, -0.3); joints(92, 180, P.far, 2.6, 0.35); joints(-330, -270, P.far, 3, 0.1);
      // the window, and the night in it
      const hole = blot(ARCH, { rough: 1, step: 8 }); hole.fill(g, INK); g.save(); hole.clip(g);
      dot(g, -132, -262, 122, 122, P.moon); blot('-170,-330 -148,-342 -136,-326 -150,-314 -168,-318', { rough: 1 }).fill(g, INK); blot('-74,-214 -58,-226 -44,-212 -56,-200', { rough: 1 }).fill(g, INK); blot('-212,-214 -198,-222 -190,-208 -204,-202', { rough: 1 }).fill(g, INK); feather('-44,-360 -4,-290 2,-240 -30,-180', { n: 26, len: [8, 44], w: 9, dir: Math.PI, flat: 1 }).fill(g, INK);      // it is not quite full. He minds
      for (const [x, top, w, r] of [[24, -196, 34, 34], [58, -164, 26, 0], [-228, -142, 30, 26], [-6, -148, 22, 0]]) { const l = x - w / 2; blot(`${l},0! ${l},${top}! ${l - 4},${top}! ${l - 4},${top - 9}! ${l + w * 0.3},${top - 9}! ${l + w * 0.3},${top - 3}! ${l + w * 0.7},${top - 3}! ${l + w * 0.7},${top - 9}! ${l + w + 4},${top - 9}! ${l + w + 4},${top}! ${l + w},${top}! ${l + w},0!`, { rough: 0.6 }).fill(g, x < 0 ? INK : P.wall); if (r) blot(`${l - 7},${top - 8}! ${x},${top - 8 - r}! ${l + w + 7},${top - 8}!`, { rough: 0.6 }).fill(g, x < 0 ? INK : P.wall); if (x < -200) continue; g.fillStyle = P.moon; g.fillRect(x - 3, top + 16, 5, 9); if (w > 30) g.fillRect(x + 5, top + 40, 5, 9); }          // nobody is at home in the one behind his sleeve: it was a lost speck
      for (const [x, y] of [[40, -300], [62, -244], [20, -250], [52, -352]]) brush(`${x - 5},${y},.4 ${x},${y},2.6 ${x + 5},${y},.4`, { rough: 0.3 }).fill(g, P.moon);
      // blinds. one of them has given up, and the lowest hangs by one string
      for (let i = 0; i < 12; i++) { const y = -440 + i * SLAT, k = i === 8 ? 1 : 0, sag = i > 10 ? (i - 10) * 7 : F.hash(i * 7) * 1.4; brush(k ? `-262,${y},6 -120,${y + 2},6 -104,${y + 17},6 -84,${y + 1},6 90,${y},6` : `-262,${y - sag},${5.6 + F.hash(i)} -80,${y},${6.4 + F.hash(i * 3)} 90,${y + sag},${6 + F.hash(i * 5)}`, { rough: 0.9 }).fill(g, INK); if (i > 1) brush(`0,${y + 5.4},.6 38,${y + 5.6 + sag * 0.5},${i % 3 ? 1.6 : 2.6} 84,${y + 6 + sag},.6`, { rough: 0.6, dry: 0.2 }).fill(g, P.far); }
      for (const x of [-222, 44]) brush(`${x},-460,3 ${x + 1},-300,3.4 ${x - 1},-120,3`, { rough: 0.5 }).fill(g, INK); g.restore();
      // the arch round it, in wedges, with the moon on their edges
      g.lineWidth = 26; g.strokeStyle = INK; hole.trace(g); g.stroke(); brush('-264,-96,2.6 -265,-262,4.6 -246,-334,4 -190,-402,3.4 -88,-466,2', { rough: 1, dry: 0.15 }).fill(g, P.rim); brush('94,-96,1 95,-262,2.6 74,-334,2.4 18,-402,2', { rough: 1, dry: 0.3 }).fill(g, P.far);
      for (const [a, b, c, d] of [[-264, -150, -286, -146], [-264, -206, -290, -204], [-264, -262, -292, -266], [-256, -312, -284, -326], [-236, -350, -258, -374], [-200, -392, -216, -420]]) brush(`${a},${b},3.4 ${c},${d},2`, { rough: 0.8 }).fill(g, P.rim);
      brush('-300,-90,3 -80,-92,8 120,-90,5', { rough: 1.2 }).fill(g, INK); brush('-284,-97,1 -120,-98,3.4 30,-97,1', { rough: 1, dry: 0.3 }).fill(g, P.rim);
      // his chair. One sees it when he is not in it
      blot('-92,20! -84,-196! -96,-226! -72,-218! -52,-246 -14,-262! 24,-246 44,-218! 68,-226! 56,-196! 64,20!', { rough: 1 }).fill(g, INK); brush('-86,10,3 -79,-190,4.6 -88,-218,2', { rough: 1, dry: 0.2 }).fill(g, P.rim); brush('-72,-214,1 -50,-240,4 -14,-256,3 22,-240,4 42,-214,1', { rough: 1, dry: 0.2 }).fill(g, P.rim); brush('58,10,2 51,-190,3 60,-218,1', { rough: 1, dry: 0.3 }).fill(g, P.far);
      for (const x of [-52, -33, -14, 5, 24]) brush(`${x},-20,1.6 ${x},-150,3 ${x},-206,.8`, { rough: 1, dry: 0.3 }).fill(g, P.mid); at(g, -14, -224, 0, 0.5, () => R.bats[1].draw(g)); joints(-250, 240, P.mid, 2.6, 0.55);
      // the projector. It has been up here so long that somebody has moved in
      form('-258,-424! -128,-430! -122,-366! -144,-356! -238,-354! -262,-366!', { w: [2, 4], rough: 0.8 }).draw(g, INK, P.rim); dot(g, -150, -392, 15, 14, P.mid); dot(g, -150, -392, 8, 8, INK); dot(g, -154, -396, 3, 3, P.rim); for (let i = 0; i < 4; i++) { g.fillStyle = P.far; g.fillRect(-246 + i * 12, -398, 6, 20); }
      // the sum on the wall. It was a small one
      [['12 x 12', 118, -326, 19, 0.02], ['= 144', 126, -302, 21, -0.02], ['x 144', 120, -277, 20, 0.03], ['= 20736', 112, -251, 21, 0], ['x 20736', 104, -225, 20, 0.02], ['= 429981696', 98, -200, 20, 0.04], ['x 429981696', 104, -176, 19, 0.02], ['= 184884258895036416', 98, -153, 18, 0.06], ['x 184884258895036416', 96, -132, 15, 0.08]].forEach(([q, x, y, z, a]) => hand(g, q, x, y, z, a, P.far, 'Hand', 'left'));
      brush('112,-290,.8 160,-292,2.6 184,-289,.8', { rough: 1 }).fill(g, P.far);
      // the inventory. He keeps it up to date
      if (wide) at(g, boardX, 0, 0.02, 1, () => {
        blot('0,-352! 190,-362! 192,-112! 2,-106!', { rough: 1.2 }).fill(g, INK); for (const [q, c] of [['0,-352,6 96,-357,7 190,-362,6', P.mid], ['0,-354,6 -1,-230,8 2,-106,6', P.rim], ['0,-106,7 96,-108,9 192,-112,8', P.mid]]) brush(q, { rough: 1, dry: 0.12 }).fill(g, c); hatch('10,-340! 184,-350! 184,-122! 10,-116!', { a: 0.5, s: 17, w: 2, fray: 60, dash: 80 }).fill(g, P.wall);
        hand(g, 'THINGS', 64, -305, 27, -0.02, P.rim, 'Display'); hand(g, 'IN HERE', 64, -281, 25, -0.02, P.rim, 'Display');
        [['tiles', '144'], ['gum', '61'], ['bats', '1'], ['flies', '7'], ['flies', '6'], ['friends', '0'], ['you', '\u00bd']].forEach(([a, b], i) => { const y = -257 + i * 19; hand(g, a, 12, y, 19, 0.02, P.chalk, 'Hand', 'left'); hand(g, b, 118, y + 1, 20, 0.02, i > 5 ? P.rim : P.chalk, 'Hand', 'right'); }); brush('8,-200,.8 50,-201,3 122,-199,.8', { rough: 1 }).fill(g, P.rim);
      });
      else { brush(`${boardX + 4},-350,5 ${boardX + 2},-230,7 ${boardX + 5},-106,5`, { rough: 1, dry: 0.12 }).fill(g, P.rim); hatch(`${boardX + 10},-340! 340,-350! 340,-122! ${boardX + 10},-116!`, { a: 0.5, s: 17, w: 2, fray: 60, dash: 80 }).fill(g, P.wall); }
      // the clock. tall, narrow and always a little before its time
      if (clocked(v)) at(g, clockX(v), clockY(v), 0.015, 1, () => {
        blot('-62,40! -62,-356! -40,-380! 0,-404! 42,-380! 62,-356! 62,40!', { rough: 1 }).fill(g, INK);
        for (const [q, c, d] of [['60,38,4 59,-120,6 60,-348,4', P.rim, 0.1], ['60,-350,3 40,-376,4 0,-400,3', P.rim, 0.2], ['-58,-350,4 0,-352,3 58,-352,5', P.rim, 0.25], ['-50,-210,3 0,-212,4 52,-212,5', P.rim, 0.25], ['-50,-70,3 0,-72,4 54,-72,6', P.rim, 0.25], ['-54,38,4 -55,-120,5 -56,-340,4', P.mid, 0.1], ['34,-198,2 35,-140,3 34,-88,2', P.far, 0.2], ['-34,-198,2 -35,-140,3 -34,-88,2', P.far, 0.2]]) brush(q, { rough: 1, dry: d }).fill(g, c);
        hatch('-54,-208! -38,-208! -38,-76! -54,-76!', { a: 1.2, s: 8, w: 2, fray: 8 }).fill(g, P.mid); hatch('-50,-66! 54,-66! 54,36! -50,36!', { a: 0.9, s: 11, w: 2.2, fray: 30, dash: 50 }).fill(g, P.mid);
        dot(g, 2, -272, 47, 48, P.rim); dot(g, 1, -273, 42, 43, INK); dot(g, 2, -272, 38, 39, P.sheet); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, n = [13, 0, 0, 3, 0, 0, 6, 0, 0, 0, 10][i]; n ? hand(g, String(n), 2 + Math.sin(a) * 27, -271 - Math.cos(a) * 28, 17, 0, INK, 'Display') : line(g, [[2 + Math.sin(a) * 35, -272 - Math.cos(a) * 36, 2.4], [2 + Math.sin(a) * 28, -272 - Math.cos(a) * 29, 2.4]], INK); }          // a dozen and one
      });
      // what the blinds leave of the moon, on the wood and on the stone
      if (clocked(v)) for (let i = 0; i < 6; i++) { const y = -196 + i * 24; brush(`${clockX(v) + 12},${y - 12},.6 ${clockX(v) + 36},${y - 6},${5 - i * 0.5} ${clockX(v) + 60},${y},${6 - i * 0.6}`, { rough: 1, dry: 0.25 }).fill(g, P.rim); }
    });
    // four, and one across: that makes five
    const X = lightsX(v); for (const [x, h] of [[-27, 62], [-9, 78], [9, 54], [27, 70]]) { blot(`${X + x - 9},4! ${X + x - 8},${-h}! ${X + x + 8},${-h - 1}! ${X + x + 9},4!`, { rough: 0.7 }).fill(g, INK); blot(`${X + x - 6},4! ${X + x - 5.4},${-h + 3}! ${X + x + 1},${-h + 2}! ${X + x + 2},-30! ${X + x - 1},4!`, { rough: 0.8 }).fill(g, P.wax); brush(`${X + x - 5},${-h + 3},4 ${X + x - 7},${-h + 16},5 ${X + x - 6},${-h + 27},1`, { rough: 0.6 }).fill(g, P.wax); }
    blot(`${X - 44},-7! ${X + 40},-45! ${X + 46},-31! ${X - 38},8!`, { rough: 0.7 }).fill(g, INK); blot(`${X - 38},-7! ${X + 38},-41! ${X + 41},-35! ${X - 35},0!`, { rough: 0.8 }).fill(g, P.wax);
    g.fillStyle = INK; g.fillRect(-520, 2, 1040, 78); brush('-480,3,4 -260,1.5,5.5 -60,3,3.5 180,1.6,5 480,3,4', { rough: 1.2 }).fill(g, P.rim);
  }
  function buildRoom() {
    seed(51900); R = { sprites: [] }; R.bats = batSprites(INK, PAPER);
    /* it was here first. head down, wrapped in itself */
    R.sleeper = F.sprite((g) => {
      const j = { w: [2.4, 3.2], rough: 0.3, step: 3 }; for (const d of [-1, 1]) { line(g, [[d * 4, -4, 3.4], [d * 5, 8, 4.4]], PAPER); line(g, [[d * 4, -4, 1.8], [d * 5, 8, 2.6]], INK); form(`${d * 15},78! ${d * 21},103! ${d * 3},90!`, j).draw(g, INK, PAPER); }
      form('-15,76 -10,90 0,93 10,90 15,76 10,64 -10,64', j).draw(g, INK, PAPER); form('0,0! -10,3 -20,16 -24,38 -21,58 -15,72! -7,64! 0,69! 7,64! 15,72! 21,58 24,38 20,16 10,3!', j).draw(g, INK, PAPER);
      line(g, [[3, 6, 0.6], [-5, 34, 3], [1, 62, 0.6]], PAPER); for (const d of [-1, 1]) line(g, [[d * 10, 10, 0.4], [d * 16, 36, 2.2], [d * 13, 64, 0.4]], PAPER);
    }, [-36, -10, 36, 108], { still: true, zoom: 1.9 });
    R.sprites.push(...R.bats, R.sleeper); L.room = Stage.layer((g, v) => dyed('bare', () => paintRoom(g, v))); L.dusk = Stage.layer((g, v) => dyed('dusk', () => paintRoom(g, v))); L.hue = Stage.layer((g, v) => dyed('full', () => paintRoom(g, v)));
  }

  /* the edge of a sweep that began at x, y: fingers of it run ahead */
  function sweep(g, x, y, r, k, sd) {
    const P = [], n = 26, R0 = r * (0.04 + k * (1.9 - 0.9 * k)); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = R0 * (i % 2 ? 0.82 + 0.1 * F.hash(i * 3 + sd) : 1.02 + 0.2 * F.hash(i * 7 + sd)); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9]); }
    g.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % n]; i ? g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) : g.moveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); { const p = P[0], q = P[1]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.closePath();
  }
  function classroom(g, t, s) {
    colour = false; const hp = s.hp === undefined ? 1 : s.hp, f = smooth(0.02, 0.15, s.flood || 0);
    for (const k of soaked(s) < 1 ? ['dusk', 'hue'] : ['hue']) if (L[k].dirty && (f > 0 || hp < 0.34) && g.canvas.width > 16) { L[k].paint(); break; }       // painted while nobody is looking, before anybody needs them, one at a time
    twice(g, s, () => {
      if (pot === 'full') lay(g, L.hue); else if (f >= 1) lay(g, L.dusk); else { lay(g, L.room); if (f > 0) { g.save(); sweep(g, -128, -262, 190, f * 0.55, 21); g.clip(); lay(g, L.dusk); g.restore(); } }          // the moon is gold, from its middle outwards
      awake(g, t, s, f >= 1 ? C.accent : P.moon);
    });
  }
  /* what moves in here: the clock, the candles, and somebody who would rather not */
  function awake(g, t, s, glow) {
    const v = Stage.view, k = tick(t, 1, 0.1), X = clockX(v), L5 = lightsX(v); if (clocked(v)) tilted(g, () => at(g, X, clockY(v), 0.015, 1, () => {
      const a = (k.n + k.e) % 65 / 65 * TAU, b = Math.sin(t * Math.PI) * 0.2; line(g, [[2, -272, 5], [2 + Math.sin(0.62) * 17, -272 - Math.cos(0.62) * 17, 4]], INK, KEEP); line(g, [[2, -272, 4], [2 - 18, -272 - 18, 3]], INK, KEEP); line(g, [[2, -272, 2], [2 + Math.sin(a) * 31, -272 - Math.cos(a) * 31, 2]], P.bad, KEEP); dot(g, 2, -272, 4, 4, INK);
      line(g, [[0, -208, 2.6], [Math.sin(b) * 88, -208 + Math.cos(b) * 88, 2.6]], P.far, KEEP); dot(g, Math.sin(b) * 94, -208 + Math.cos(b) * 94, 13, 13, INK); dot(g, Math.sin(b) * 94, -208 + Math.cos(b) * 94, 11, 11, P.rim); dot(g, Math.sin(b) * 94 + 3, -205 + Math.cos(b) * 94, 7.4, 7.4, INK);
    }));
    for (const [i, x, h] of [[0, -27, 62], [1, -9, 78], [2, 9, 54], [3, 27, 70]]) { const w = s.calm ? 0 : Math.sin(t * 7 + i * 2) * 1.6 + Math.sin(t * 11.3 + i) * 1.2, y = -h - 3, H = 21 + (s.calm ? 0 : 2.4 * Math.sin(t * 9 + i * 1.7)); g.fillStyle = INK; g.beginPath(); g.moveTo(L5 + x - 9, y + 2); g.quadraticCurveTo(L5 + x - 11, y - 12, L5 + x + w, y - H - 9); g.quadraticCurveTo(L5 + x + 12, y - 12, L5 + x + 9, y + 2); g.fill(); g.fillStyle = glow; g.beginPath(); g.moveTo(L5 + x, y); g.bezierCurveTo(L5 + x - 9, y - 5, L5 + x - 5, y - 13, L5 + x + w, y - H); g.bezierCurveTo(L5 + x + 6, y - 13, L5 + x + 9, y - 5, L5 + x, y); g.fill(); line(g, [[L5 + x, y + 3, 2], [L5 + x + w * 0.2, y - 5, 1.6]], INK, KEEP); }
    tilted(g, () => {
      // somebody is asleep in here. one eye now and then
      const up = s.mood === 'rattled' || s.mood === 'hurt' || s.mood === 'crossed' ? 1 : F.beat(t, 11.3, 1.3, 0.06, 0.06, 4), to = clamp(((s.look ? s.look.x : 0) + 190) / 300, -1, 1); at(g, -190 - tight() * 0.75, -352, Math.sin(t * 0.9) * 0.03 + s.hurt * s.hurt * Math.sin(t * 30) * 0.12, 1.5 + tight() * 0.007, () => {
        R.sleeper.draw(g); for (const d of [-1, 1]) if (up > 0.5 && (d > 0 || s.mood !== 'idle')) { dot(g, d * 6, 80, 4.6, 4.6, PAPER); dot(g, d * 6 + to * 1.6, 79, 1.9, 1.9, INK); } else line(g, [[d * 6.6 - 4.8, 79.5, 0.8], [d * 6.6, 83, 2.8], [d * 6.6 + 4.8, 79.5, 0.8]], PAPER, KEEP);
      });
    });
  }
  /* ================================================================ CAL
     Head space: 0,0 is between his eyes; the head hangs at scene -14,-190 and turns on his neck.
       x y turn size      open [l, r] his lids are ruled straight across, slant (+ angry), iris, cross 0..1 both eyes run to his nose, lead [x, y, weight] a mood may look elsewhere
       brow [up, slant]   mouth w l r top open fang (see kidMouth), tongue
       body [x, y, turn]  wrist elbow rot curl[index .. little] thumb: his left arm. The right one holds the page
       sum 0..5 what the abacus says, busy how wildly it thinks
       over 1 the arm is drawn over the page, front 1 in front of the abacus     hold 1 the abacus is in his hand, lift [x, y, turn] where he takes it, cage 1 he looks at you over the top of it
       collar 0..1 how far it has risen     hair 0..1 three of them have come loose     gloom, sweat, still 1 he does not even breathe
       undone 0..1 what is nought divided by nought     poof seconds since he became a bat     big 0..1 he leans in and forgets to blink */
  /* his colours: ink on paper until the last blow, and then everything he has. By then you know who he takes after */
  const TINT = [{ skin: KIDSKIN, face: PAPER, white: PAPER, tongue: PAPER, lining: PAPER, stripe: PAPER, lapel: PAPER, shirt: PAPER, cuff: PAPER, rim: PAPER, wood: PAPER, field: PAPER, beadA: INK, beadB: PAPER, shine: PAPER },
    { wet: 1, skin: { fill: C.hot, ink: INK }, face: C.hot, white: C.accent, tongue: C.deep, lining: C.deep, stripe: C.accent, lapel: C.hot, shirt: PAPER, cuff: PAPER, rim: C.hot, wood: C.accent, field: C.pale, beadA: C.deep, beadB: C.hot, shine: C.hot }];
  let Q = TINT[0];
  const WHOSE = { open: 'eyes', slant: 'eyes', iris: 'eyes', lead: 'eyes', cross: 'eyes', undone: 'flat', brow: 'brow', mouth: 'mouth', wrist: 'hand', elbow: 'hand', rot: 'hand', curl: 'hand', thumb: 'hand', body: 'body', collar: 'cloth', hair: 'cloth', lift: 'hand', gloom: 'flat', sweat: 'flat', sum: 'flat', busy: 'flat', over: 'flat', front: 'flat', hold: 'flat', cage: 'flat', still: 'flat', poof: 'flat', big: 'head', slap: 'flat' };
  const REST = {
    x: 0, y: 0, turn: 0.08, size: 1, open: [0.5, 0.62], slant: [0.1, 0.05], iris: 1, cross: 0, lead: [0, 0, 0], brow: [[0, 0.1], [13, -0.12]], mouth: { w: 34, l: -1, r: -11, top: 3, open: 1, fang: 1, tongue: 0 },
    body: [0, 0, 0], wrist: [183, -140], elbow: [226, -2], rot: 0.04, curl: [1, 1, 1, 1], thumb: 0.7, sum: 0, busy: 0, over: 0, front: 0, hold: 0, lift: [0, 0, 0], cage: 0, collar: 0, hair: 0, gloom: 0, sweat: 0, still: 0, undone: 0, poof: 0, big: 0, grip: 0, slap: 0,
  };
  const up = (n) => [0, 1, 2, 3].map((i) => (i < n - 1 ? 0 : 1));                      // the hand that shows n: the thumb comes first, then the others
  /* While nothing happens he counts, out loud and on his fingers, and a bead comes over for every one of them */
  const calWaits = score([
    [4.4, (u) => { const n = Math.min(5, Math.floor(u / 0.55)), tell = n > 4 && u < 4; return { curl: up(n), thumb: n ? -0.85 : 0.7, sum: n, lead: tell ? [0.4, 1, 0.95] : n ? [0, 0, 0] : [0.6, 0.9, 0.7], turn: tell ? 0.13 : 0.08, brow: tell ? [[8, 0], [20, -0.2]] : [[0, 0.1], [13, -0.12]], wrist: [183, -140 - (u % 0.55 < 0.08 && n < 5 ? 4 : 0)], mouth: { w: 32, l: -1, r: -10, top: 3, open: n && u < 3.2 && u % 0.55 < 0.19 ? 8 : 1 } }; }],
    /* he has you down as a half */
    [2.8, (u) => { const half = u > 1.15; return { wrist: [172, -146], rot: -0.08, curl: [half ? 0.44 : 0, 1, 1, 1], thumb: 0.65, sum: half ? 0.5 : 1, x: 3, turn: half ? -0.02 : 0.08, lead: [0, 0.35, half ? 0.9 : 0.4], brow: half ? [[10, -0.06], [-3, 0.1]] : [[0, 0.1], [13, -0.12]], mouth: half ? { w: 38, l: -9, r: -13, top: 3 } : { w: 34, l: -1, r: -11, top: 3 } }; }],
    /* and then he does nothing at all */
    [3.2, (u) => ({ big: Stage.calm ? 0 : smooth(0.1, 0.32, u) * (1 - smooth(2.7, 2.95, u)), curl: up(5), thumb: -0.85, sum: 5 })],
  ]);
  const CAL = {
    rest: REST, idle: (mt, t) => calWaits(t, REST),
    /* three. in a row, too */
    smug: (mt) => ({
      x: -7, y: -7, turn: -0.1, open: [0.12, 0.34], slant: [-0.1, -0.1], brow: [[9, -0.1], [19, -0.18]], mouth: { w: 40, l: -10, r: -16, top: 2, open: 12, fang: 1 }, body: [-3, 0, -0.012], lead: [0.5, 0.2, 0.5],
      wrist: [184, -146 + (mt < 0.16 ? 9 : 0)], elbow: [228, 0], rot: -0.04, curl: up(3), thumb: -0.85, collar: 0.1, sum: 3,
    }),
    /* carry the one. a finger at the temple, and his lips move */
    think: (mt, t) => { const k = tick(t, 0.26, 0.06), n = k.n % 2; return {
      x: -8, y: 2, turn: 0.13, open: [0.8, 0.66], slant: [0, 0.12], lead: [-0.55, -0.95, 0.95], brow: [[15, -0.12], [1, 0.2]], mouth: { w: 17, l: 0, r: -2, top: 3, open: n ? 6 : 1, fang: 0.8 },
      wrist: [128, -142], elbow: [224, -18], rot: -0.66 + (n ? 0.05 : 0), curl: [0, 0.9, 1, 1], thumb: 0.62, busy: 1, sum: Math.floor(mt * 6) % 6, body: [-2, 2, 0.01],
    }; },
    rattled: (mt, t) => ({
      x: -9, y: -11, turn: -0.05 + Math.sin(t * 34) * 0.008, open: [1.25, 1.25], slant: [-0.2, -0.2], iris: 0.42, brow: [[22, -0.3], [24, -0.34]], mouth: { w: 30, l: 9, r: 9, top: 0, open: 13, fang: 0.6 },
      wrist: [190 + Math.sin(t * 37) * 2.4, -166], elbow: [228, -26], rot: 0.16, curl: [0, 0, 0, 0], thumb: -1.2, hair: 1, collar: -0.25, sweat: 1, grip: 1, busy: 3, body: [-5, -5, -0.02],
    }),
    /* this is not defined. there are little numbers going round his head, and he is checking them */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.25, mt) * 0.6, w = mt > 0.3 && !Stage.calm ? Math.sin(t * 34) : 0;
      return {
        x: 4 + 14 * b * k + w * 2, y: -4 + 8 * b, turn: 0.12 + 0.18 * b * k + w * 0.012, size: 1.02 + 0.04 * b, undone: Math.max(0.35, b), open: [0, 0], brow: [[12 + 8 * b, -0.35], [16 + 8 * b, 0.3]], mouth: { w: 30 + 6 * b, l: 14, r: -6, top: -2, open: 21 + 12 * b, fang: 1.3, tongue: 1 },
        wrist: [206, -112 - 26 * b + w], elbow: [238, 22], rot: 0.62, curl: [0.4, 0, 0.3, 0.1], thumb: -1.1, hair: 0.8 + 0.7 * b, grip: 1, busy: 3, collar: -0.2, body: [8 * b * k, 4 * b, 0.03 * b * k],
      };
    },
    /* there is always the abacus to hide behind */
    dread: (mt, t) => ({
      x: 14 + Math.sin(t * 38) * 1.4, y: 2, turn: 0.02, open: [1.25, 1.25], slant: [-0.3, -0.3], iris: 0.46, brow: [[20, -0.34], [22, -0.38]], mouth: { w: 15, l: 6, r: 6, top: 2, open: 3, fang: 0.6 },
      cage: 1, front: 1, sum: 5, wrist: [147 + Math.sin(t * 38) * 1.4, -20], elbow: [236, 44], rot: -0.34, curl: [0.82, 0.9, 0.94, 0.96], thumb: 0.5, hair: 0.7, sweat: 1, grip: 1, collar: 0.35, body: [2, 8, 0],
    }),
    /* the collar comes up. he counts you down */
    windup: (mt, t) => { const n = clamp(Math.floor(mt / 0.42), 0, 3), k = smooth(0, 0.8, mt); return {
      x: -8, y: 24, turn: 0.05, size: 1.06, open: [0.86, 0.9], slant: [0.36, 0.36], iris: 0.62, brow: [[-5, 0.24], [-5, 0.24]], mouth: { w: 40, l: -8, r: -12, top: 2, open: 14, fang: 1.2 }, gloom: 1, collar: 1, body: [0, 3, 0],
      wrist: [192 + Math.sin(t * 43) * 1.6 * k, -122], elbow: [230, 6], rot: 0.02, curl: [0, n > 1 ? 1 : 0, n > 0 ? 1 : 0, 1], thumb: 0.65, grip: 1, sum: 3 - n,
    }; },
    attack: (mt) => ({
      x: track(mt, [[0, -8], [0.22, 8], [0.31, -16, 1], [1, 0]]), y: track(mt, [[0, 10], [0.22, -16], [0.31, 24, 1], [1, 4]]), size: track(mt, [[0, 1.05], [0.22, 1], [0.31, 1.15, 1], [1, 1.02]]), turn: track(mt, [[0, 0.05], [0.22, 0.14], [0.31, -0.06, 1], [1, 0.05]]),
      open: [1.05, 1.05], slant: [0.24, 0.24], iris: 0.6, brow: [[4, 0.2], [4, 0.2]], mouth: { w: 34, l: 0, r: -2, top: -4, open: track(mt, [[0, 14], [0.31, 40, 1], [1, 18]]), fang: 1.1 }, collar: 0.5, hair: 0.4, body: track(mt, [[0, [0, 3, 0]], [0.22, [4, -6, 0.02]], [0.31, [-6, 12, -0.04], 1], [1, [0, 0, 0]]]),
      wrist: track(mt, [[0, [184, -134]], [0.22, [212, -176]], [0.31, [120, -46 - desk()], 1], [0.72, [122, -44 - desk()]], [1.05, [183, -140]]]), elbow: track(mt, [[0, [228, 0]], [0.22, [240, -60]], [0.31, [216, -112 - desk()], 1], [0.72, [216, -108 - desk()]], [1.05, [226, -2]]]), rot: track(mt, [[0, 0.04], [0.22, 0.3], [0.31, 3.5, 1], [0.72, 3.45], [1.05, 0.1]]), curl: [0, 1, 1, 1], thumb: 0.6, over: mt > 0.28 && mt < 0.86 ? 1 : 0, grip: 1,
    }),
    /* ha. ha. ha. evenly spaced. he has to hold on to himself, and to hit something */
    roar: (mt, t) => { const k = tick(t, 0.24, 0.05), n = k.n % 2; return {
      x: 0, y: -20 - n * 8, turn: -0.16 - n * 0.02, size: 1.05, open: [0, 0], slant: [0, 0], brow: [[14 + n * 4, -0.16], [14 + n * 4, -0.16]], mouth: { w: 42, l: -14, r: -18, top: -6, open: 34 + n * 20, fang: 1.1, tongue: 0.4 },
      wrist: [162, -24 - n * 5], elbow: [236 + n * 3, -58 - n * 7], rot: -1.42, curl: [0.04, 0, 0.02, 0.06], thumb: -1.15, collar: 0.4, slap: n, front: 1, busy: 2, lift: [0, 0, n ? 0.02 : -0.01], body: [-2, -4 - n * 4, -0.02],
    }; },
    /* five, four, three, two, one. and nought is a bat. The pages come down soon: by then he has to have been one for a while */
    dying: (mt) => { const n = clamp(Math.floor((mt - 0.02) / 0.045), 0, 5), out = Math.max(0, mt - 0.26); return {
      x: 0, y: -8, turn: 0.04, open: [1.1, 1.1], slant: [-0.3, -0.3], iris: 0.6, brow: [[18, -0.36], [18, -0.36]], lead: [0.9, 0.1, 0.9], mouth: { w: 20, l: 8, r: 8, top: 2, open: 3 + (n % 2) * 6, fang: 0.7 },
      wrist: [182, -140 - (n % 2) * 4], elbow: [226, -2], rot: 0.05, curl: [0, 1, 2, 3].map((i) => (i >= 4 - n ? 1 : 0)), thumb: n > 4 ? 0.7 : -0.8, hair: 0.6, collar: -0.1, sweat: 0.7, poof: out, sum: 5 - n,
    }; },
    /* he has been marked wrong. him. he has his hand up to say something about it, and there is nothing in the book for this */
    crossed: (mt) => { const j = track(mt, [[0, 0], [0.06, 1], [0.15, 0.55], [0.3, 0.3, 1]]); return {
      x: -4 + 22 * j, y: -6 + 18 * j, turn: 0.02 + 0.16 * j, size: 1 + 0.03 * j, open: [1.12, 1.12], slant: [-0.14, -0.14], iris: 0.66, cross: 1, brow: [[26, -0.3], [2, 0.26]], mouth: { w: 24, l: 13, r: 16, top: -3, open: 1, fang: 1, tongue: 0 },
      wrist: [180 + 14 * j, -172 + 24 * j], elbow: [228, -22], rot: 0.04 + 0.2 * j, curl: [0, 1, 1, 1], thumb: 0.66, hair: 0.5, collar: -0.55, sum: 0, grip: 1, still: 1, body: [7 * j, 6 * j, 0.02 * j],
    }; },
  };
  const CAL_SPEED = { hurt: 0.05, dread: 0.13, attack: 0.08, rattled: 0.16, windup: 0.32, smug: 0.26, think: 0.26, roar: 0.18, dying: 0.06, crossed: 0.05, idle: 0.32 }, CAL_SUDDEN = { hurt: 0, attack: 0, crossed: 0, dying: 0.2, dread: 0.35, rattled: 0.3 };

  function buildCal() {
    seed(50300); K = { pose: rig(CAL, CAL_SPEED, WHOSE, CAL_SUDDEN), look: F.gaze(240), swing: { earL: hang(260, 14), earR: hang(230, 13), wing: hang(120, 9), tie: hang(90, 7), hair: hang(150, 8), jaw: hang(420, 24), sum: hang(420, 26), bx: hang(150, 15), load: hang(300, 34), slap: hang(900, 42) } }; const E = { rough: 0.5, step: 5 };
    K.face = form('-64,-50 -70,-10 -68,30 -58,64 -36,100! -14,126 6,130 22,120! 48,88 66,44 72,4 68,-46 0,-90', { w: [1.4, 3.4], shade: 0.4 });
    // half of him is venetian blind
    K.dark = blot('14,-96! 18,-30! 4,4! 20,52! 10,74! 26,100! 12,140! 96,140! 96,-96!', E);
    K.darkFe = feather('15,-90 17,-34 6,2 20,50 11,74 25,98', { n: 17, len: [4, 15], w: 5, dir: Math.PI - 0.5, flat: 1 });
    K.bars = all(['16,-34! 78,-46! 78,-39! 16,-25!', '30,26! 78,14! 78,23! 36,36!', '20,64! 74,50! 72,60! 26,75!', '24,96! 60,84! 54,95! 25,106!'], blot, { rough: 0.5, step: 4 });
    K.ear = form('4,-22! -22,-52! -58,-74! -56,-40 -44,-8 -20,26 4,30!', { w: [1.6, 4], rough: 0.5 }); K.earSh = blot('2,-14! -46,-59! -47,-36 -38,-8 -16,16! -2,20! -14,2 -19,-12! -8,-6 4,-2!', E);
    K.hair = blot('-72,24! -78,-26 -76,-72 -54,-104 -18,-122 24,-120 58,-102 78,-68 80,-24 74,24! 68,-6! 62,-44 44,-68 22,-72! 2,-24! -18,-70! -42,-66 -60,-42 -66,-6!', { rough: 0.5, step: 4 });
    K.shine = all(['-61,-44,0.6 -58,-82,8.5 -30,-108,1', '-50,-60,.6 -46,-84,3.4 -24,-102,.6', '40,-104,0.6 58,-82,5 61,-54,0.6', '30,-106,.6 46,-86,2.6 50,-66,.5'], brush, { rough: 0.6, dry: 0.2 });       // one gleam on the pomade, and its answer on the other side
    K.loose = ['0,0,3 -6,-34,3.4 -24,-54,2.6 -40,-50,.6', '0,0,3 2,-42,3.4 10,-70,2.6 28,-76,.6', '0,0,2.6 12,-26,3 34,-36,2.4 46,-24,.6'].map((s) => brush(s, { rough: 0.2, step: 3 }));
    K.nose = blot('0,-6! 14,26! 22,50! 12,60! -9,55! -8,51! 9,53! 11,47! 4,26!', { rough: 0.3, step: 3 });
    // body, scene space
    K.torso = blot('-168,70! -166,-14 -150,-54 -92,-76! -40,-104! 40,-104! 96,-78! 146,-58 168,-16 172,70!', { rough: 1, step: 6 });
    K.shirt = form('-34,-100! 36,-100! 22,-10! 26,60! -20,60! -14,-10!', { w: [1.4, 2.4], rough: 0.4 }); K.tie = form('-11,-84! 11,-84! 8,-66! 17,20! 0,60! -17,20! -8,-66!', { w: [1.6, 3], rough: 0.4 }); K.tieLn = all(['-20,-58! 20,-68! 20,-58! -20,-48!', '-20,-32! 20,-42! 20,-32! -20,-22!', '-20,-6! 20,-16! 20,-6! -20,4!'], blot, { rough: 0.3 });
    K.wingL = form('10,34! -58,6! -104,-62! -92,-128! -44,-62! 0,2!', { w: [2, 5], rough: 0.5, step: 4 }); K.wingR = form('-10,34! 58,6! 106,-62! 96,-128! 46,-62! 0,2!', { w: [2, 5], rough: 0.5, step: 4 });
    K.wingLn = [[-84, -104, -80, -52, -24, 10], [84, -104, 80, -52, 24, 10]]; K.wingSh = [blot('-58,-100! -30,-70! 14,-4! 26,48! 4,40! -20,18! -54,-28! -70,-86!', E), blot('62,-104! 30,-70! -14,-4! -26,48! -4,40! 40,16! 74,-20! 90,-92!', E)];       // over the edge, not up to it
    K.lapel = all(['-36,-98,2 -74,-58,3.4 -50,-34,2.6 -62,-20,2.2 -16,40,3', '38,-98,2 78,-58,3.4 54,-34,2.6 66,-20,2.2 24,40,3'], (s) => brush(s.replace(/(\S+)/g, '$1!'), { rough: 0.4 }));
    // hands. long and clean
    K.palm = outline('-19,14 -28,-8 -38,-30 -40,-50 -26,-63 -2,-67 22,-64 38,-52 39,-32 31,-10 21,14 0,18'); K.palmSh = blot('44,-66! 27,-52 30,-34 17,-20! 23,-14! 10,-2! 16,4! 8,22! 60,26!', E);
    K.back = outline('-88,-26 -78,-46 -54,-54 -26,-54 2,-54 26,-50 44,-36 50,-18 48,-4! 36,1! 28,-9 18,-4! 6,-13 -7,-5! -18,-13 -31,-3! -42,-9 -54,3! -64,-2 -86,-6', 4);
    K.wingDk = form('-10,34! 58,6! 106,-62! 96,-128! 46,-62! 0,2!', { w: [1.5, 2.4], rough: 0.5, step: 4, seed: 50390 });       // the right point of the collar, in the dark
    K.tiny = tinyFace(PAPER, INK); K.tiny2 = tinyFace(C.hot, INK); R.sprites.push(K.tiny); R.later = [K.tiny2];
  }

  /* what is left of either of them in the end */
  const tinyFace = (skin, ink) => F.sprite((g) => { shape(g, [[-10, -26], [-20, -44], [-22, -8]], ink); shape(g, [[10, -26], [20, -44], [22, -8]], ink); form('-14,-22 -14,2 0,18 14,2 14,-22 0,-34', { w: [2.4, 3] }).draw(g, skin, ink); blot('-15,-16! -14,-34 0,-40 14,-34 15,-16! 6,-26! 0,-15! -6,-26!').fill(g, ink); dot(g, 0, 6, 2.6, 3.4, ink); }, [-28, -50, 28, 24], { still: true, zoom: 2.2 });
  /* paper eye with a ruled lid. e: open, slant, iris, look */
  function lidded(g, x, y, d, e) {
    e = { ...e, open: e.open < 0.22 ? 0 : Math.max(0.46, e.open) };       // bored is half open, a blink is shut, and nothing in between: a slit is not an eye
    const rx = 24, ry = 17 * Math.min(1.12, 0.8 + e.open * 0.3), h = y + ry - Math.min(2.05, e.open * 1.7) * ry, tilt = e.slant * 16, L = (xx) => h + d * (xx - x) / rx * -tilt;
    if (e.open > 0.06) {
      g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); shape(g, [[x - 40, L(x - 40)], [x + 40, L(x + 40)], [x + 40, y + 40], [x - 40, y + 40]], e.glow || Q.white);
      const r = 10.5 * e.iris, px = x + e.look.x * 11, py = Math.max(y + e.look.y * 7, L(px) + 1); dot(g, px, py, r, r, INK); if (r > 4) dot(g, px - r * 0.3, py - r * 0.3, r * 0.28, r * 0.28, e.glow || Q.white);
      shape(g, [[x - 40, y - 60], [x + 40, y - 60], [x + 40, L(x + 40)], [x - 40, L(x - 40)]], e.skin); g.restore();
      if (e.skin !== e.ink) line(g, [[x - rx * 0.96, y + ry * 0.36, 0.8], [x - 2, y + ry + 0.8, 3], [x + rx * 0.96, y + ry * 0.36, 0.8]], e.ink);
    }
    const yy = e.open > 0.06 ? L : (xx) => y + 5 - Math.abs(xx - x) * 0.05, o = x + d * 32, i = x - d * 25; line(g, [[o, yy(o) + 3, 1.2], [x + d * 22, yy(x + d * 22), 6.6, 1], [i, yy(i), 4, 1]], e.ink);
    if (e.skin === e.ink) return; line(g, [[x + d * 21, yy(x + d * 21) - 9.5, 0.8], [x, yy(x) - 10, 2.6], [x - d * 18, yy(x - d * 18) - 7, 0.8]], e.ink, 2.8);
    line(g, [[x - d * 18, y + ry + 8, 0.8], [x, y + ry + 12, 3.8], [x + d * 17, y + ry + 7, 0.8]], e.ink); line(g, [[x - d * 14, y + ry + 16, 0.8], [x - d * 2, y + ry + 19.5, 3], [x + d * 9, y + ry + 16, 0.8]], e.ink);       // the bags: he has not slept since the invention of zero
  }
  function kidMouth(g, m) {
    const w = m.w, low = m.top + Math.max(1.5, m.open), P = [[-w + 5, lerp(m.l, m.top, 0.14)], [-w * 0.4, m.top], [w * 0.45, m.top - 1], [w - 5, lerp(m.r, m.top, 0.14)], [w * 0.5, low], [-w * 0.45, low]], path = () => { g.beginPath(); P.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); };
    path(); g.lineJoin = 'round'; g.lineWidth = 5.4; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.fill(); const tip = (y) => clamp((y - m.top) * 0.42, -5.5, 6); line(g, [[-w + 6, lerp(m.l, m.top, 0.15), 5.4], [-w - 2, m.l + tip(m.l) * 0.2, 4], [-w - 10, m.l + tip(m.l), 0.4]], INK); line(g, [[w - 6, lerp(m.r, m.top, 0.15), 5.4], [w + 1, m.r + tip(m.r) * 0.2, 4], [w + 8, m.r + tip(m.r), 0.4]], INK);       // up in a smile, down in the opposite
    const up = (x) => (x < -w * 0.4 ? lerp(m.l, m.top, (x + w) / (w * 0.6)) : x > w * 0.45 ? lerp(m.top - 1, m.r, (x - w * 0.45) / (w * 0.55)) : m.top);
    if (m.open > 5) {
      g.save(); path(); g.clip(); const n = 7, b = w * 2 / n, h = Math.min(11, m.open * 0.7) + 2; g.fillStyle = PAPER; g.beginPath(); for (let i = 0; i < n; i++) { const x = -w + b * i; g.moveTo(x + 1, up(x) - 3); g.lineTo(x + b - 1, up(x + b) - 3); g.lineTo(x + b - 1, up(x + b) + h); g.lineTo(x + 1, up(x) + h); } g.fill();
      g.lineWidth = 1.7; g.strokeStyle = INK; g.beginPath(); for (let i = 0; i <= 8; i++) { const x = -w + w * 2 * i / 8; g.lineTo(x, up(x) + h * 0.45); } g.stroke(); g.fillStyle = INK; for (let i = 0; i < n; i++) { const x = -w + b * (i + 0.5); g.fillRect(x - 2, up(x) + h * 0.45 - 2.2, 4, 4.4); } g.restore();
      if (m.open > 24) { g.save(); path(); g.clip(); dot(g, 2, low + 1, w * 0.42, m.open * 0.26, Q.tongue); g.restore(); }
    }
    if (m.fang > 0.2) { const x = -w * 0.52, y = up(x), l = 13 * m.fang; shape(g, [[x - 7, y], [x + 7, y], [x - 1, y + l + 5]], INK); shape(g, [[x - 4.2, y + 0.5], [x + 4.2, y + 0.5], [x - 0.6, y + l]], PAPER); }
    if (m.r < m.top - 10) line(g, [[w + 5, m.r - 11, 0.5], [w + 10, m.r, 3], [w + 4, m.r + 10, 0.5]], INK);
  }
  /* four fingers and a thumb. The wrist is 0,0 and they point up. Palm to you the thumb is on the left; back 1: you see the back of it, then everything is the other way round, and what is folded shows
     only its knuckle. rot: how far it is turned on the paper */
  const KROOT = [[-28, -54], [-9, -62], [11, -61], [29, -50]], KLONG = [62, 70, 65, 50], KWIDE = [18.8, 19.4, 18.6, 16.4];
  function kidHand(g, h, skin) {
    const back = !!h.back, F4 = KROOT.map((B, i) => {
      const u = h.curl[i], a = (i - 1.5) * 0.17, t1 = u * 1.34, t2 = t1 + u * 1.7, l1 = KLONG[i] * 0.54 * Math.cos(t1), l2 = KLONG[i] * 0.5 * Math.cos(t2), sx = Math.sin(a), sy = -Math.cos(a), b = (i - 1.5) * -0.07 * (1 - u), m = [B[0] + sx * l1, B[1] + sy * l1], e = [m[0] + Math.sin(a + b) * l2, m[1] - Math.cos(a + b) * l2], w = KWIDE[i];
      return { u, w, m, e, a: a + b, q: u < 0.5 ? [[B[0] - sx * 12, B[1] - sy * 12, w * 1.04], [B[0] + sx * l1 * 0.5, B[1] + sy * l1 * 0.5, w * 0.95], [m[0], m[1], w * 1.02], [e[0], e[1], w * 0.76]] : [[B[0] - sx * 12, B[1] - sy * 12, w], [B[0] + sx * 15, B[1] + sy * 15, w * 1.12]] };
    });
    const a = h.thumb, j = [-21 + Math.sin(a) * 27, -20 - Math.cos(a) * 27], thumb = limb([[-14, -6, 25], [j[0], j[1], 19.5], [j[0] + Math.sin(a + 0.16) * 25, j[1] - Math.cos(a + 0.16) * 25, 13.4]], 1.3), out = a < 0.1, W = [1.2, 4.6], rot = back ? -h.rot : h.rot; if (back) g.scale(-1, 1);
    flesh(g, [K.palm, ...F4.filter((f) => back || f.u < 0.5).map((f) => limb(f.q, f.u < 0.5 ? 1.25 : 1)), ...(out ? [thumb] : [])], skin, W, rot);
    if (!back && Math.cos(rot) > 0) { g.save(); g.beginPath(); for (const p of K.palm) g.lineTo(p[0], p[1]); g.closePath(); g.clip(); K.palmSh.fill(g, skin.ink); g.restore(); }
    for (const f of F4) if (f.u < 0.5) line(g, [[f.m[0] - f.w * 0.34, f.m[1] + 0.5, 0.4], [f.m[0], f.m[1] + (back ? -2.4 : 2.4), 2.2], [f.m[0] + f.w * 0.34, f.m[1] + 0.5, 0.4]], skin.ink);
    for (let i = 0; i < 3; i++) if (back || (F4[i].u < 0.5 && F4[i + 1].u < 0.5)) { const x = (KROOT[i][0] + KROOT[i + 1][0]) / 2, y = (KROOT[i][1] + KROOT[i + 1][1]) / 2; line(g, [[x + (i - 1) * 1.4, y - 12, 4], [x, y + 1, 2.4], [x - (i - 1) * 2.6, y + (back ? 20 : 9), 0.3]], skin.ink); }
    if (back) { for (const f of F4) if (f.u < 0.5) nail(g, f.e[0] - Math.sin(f.a) * 3, f.e[1] + Math.cos(f.a) * 3, f.w * 0.62, f.a, skin); if (out) nail(g, j[0] + Math.sin(a + 0.16) * 24, j[1] - Math.cos(a + 0.16) * 24, 9, a + 0.16, skin); return; }
    if (out) line(g, [[-29, -47, 0.4], [-13, -40, 2.6], [-4, -22, 3], [-7, 4, 0.4]], skin.ink); line(g, [[-22, -45, 0.4], [2, -40, 2.2], [24, -46, 0.4]], skin.ink);
    for (let i = 3; i >= 0; i--) { const f = F4[i]; if (f.u < 0.5) continue; const y = Math.max(f.e[1], f.m[1] + 5); flesh(g, [limb([[f.m[0], f.m[1], f.w * 1.12], [(f.m[0] + f.e[0]) / 2, (f.m[1] + y) / 2, f.w * 1.1], [f.e[0], y, f.w * 0.9]], 1.05, true)], skin, W, rot); line(g, [[f.m[0] - f.w * 0.34, f.m[1] + 5, 0.4], [f.m[0], f.m[1] + 2.6, 2.1], [f.m[0] + f.w * 0.34, f.m[1] + 5, 0.4]], skin.ink); if (f.u > 0.62) nail(g, f.e[0], y - 1, f.w * 0.54, Math.PI, skin); }
    if (!out) { flesh(g, [thumb], skin, W, rot); g.fillStyle = skin.fill; g.beginPath(); g.ellipse(-15, -4, 11.5, 12, 0, 0, TAU); g.fill(); const x = j[0] + Math.sin(a + 0.16) * 22, y = j[1] - Math.cos(a + 0.16) * 22; nail(g, x, y, 9, a + 0.16, skin); }
  }
  /* long, black, and polished before every test. rot 0: it points up */
  function nail(g, x, y, w, rot, skin) { at(g, x, y, rot, 1, () => { g.fillStyle = skin.ink; g.beginPath(); g.moveTo(-w / 2, 5); g.quadraticCurveTo(0, 8, w / 2, 5); g.quadraticCurveTo(w * 0.62, -4, 0, -w * 1.5 - 1); g.quadraticCurveTo(-w * 0.62, -4, -w / 2, 5); g.fill(); line(g, [[-w * 0.22, 3, 0.4], [-w * 0.2, -1, 1.7], [-w * 0.06, -6, 0.3]], skin.fill); }); }
  /* his right hand has the page: knuckles above the edge, four fingers bent over it, the little one on the outside, the first one a bit away from the others; the thumb is behind the paper. 0,0 is on the edge.
     o: tap(i) 0..1 lifts a finger, dig how hard it holds on, off 0..1 the fingers let go */
  const HOOK = [[-42, -17, -50, -1, -48, 13, 15], [-18, -30, -24, -5, -22, 25, 17.4], [6, -34, 4, -6, 5, 32, 18.2], [30, -29, 34, -5, 35, 24, 17.6]];
  function kidHook(g, skin, o) {
    const off = o.off || 0, Q = HOOK.map((h, i) => { const k = o.tap(i) + off, dig = (o.dig || 0) * 3; return [[h[0], h[1], h[6]], [h[2], h[3] - k * 8 - off * 12, h[6] * 1.1], [h[4], h[5] + dig - k * 15 - off * 26, h[6] * 0.84]]; });
    if (off < 0.6) { g.fillStyle = skin.ink; g.save(); g.beginPath(); g.rect(-90, 0, 180, 60); g.clip(); for (const q of HOOK) { g.beginPath(); for (const p of limb([[q[2] + 6, -8, q[6]], [q[4] + 9 + off * 8, q[5] - 1, q[6] * 0.9]], 1.1)) g.lineTo(p[0], p[1]); g.fill(); } g.fillRect(-58, 0, 104, 7); g.restore(); }
    flesh(g, [K.back, ...Q.map((q) => limb(q, 1.2))], skin, [1.3, 4.8]);
    Q.forEach((q, i) => { line(g, [[q[1][0] - 7, q[1][1] + 1, 0.4], [q[1][0], q[1][1] - 2.6, 2.6], [q[1][0] + 7, q[1][1] + 1, 0.4]], skin.ink); nail(g, q[2][0], q[2][1] - 0.5, q[2][2] * 0.64, Math.PI, skin); if (i) { const h = HOOK[i], o0 = HOOK[i - 1], x = (h[2] + o0[2]) / 2, y = -9; line(g, [[x, y + 6, 6.4], [x - 0.4, y - 3, 5], [x - 3, y - 15, 2.8], [x - 10, y - 28, 0.3]], skin.ink); } });
  }
  /* the abacus: three wires, five beads on each. n: how many of the lowest wire have come over. wild 0..1 it rattles, busy: how fast the rest of it thinks */
  function abacus(g, t, n, wild, busy) {
    const W = 150, H = 118, ring = (o, i, c) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of [[-W / 2 - o, -H - o], [W / 2 + o, -H - o], [W / 2 + o, o], [-W / 2 - o, o]]) g.lineTo(x, y); g.closePath(); g.moveTo(-W / 2 + i, -H + i); for (const [x, y] of [[-W / 2 + i, -i], [W / 2 - i, -i], [W / 2 - i, -H + i]]) g.lineTo(x, y); g.closePath(); g.fill(); };
    shape(g, [[-W / 2, -H], [W / 2, -H], [W / 2, 0], [-W / 2, 0]], Q.field); ring(9.5, 10, Q.wood); ring(5.5, 5.5, INK);
    for (let r = 0; r < 3; r++) {
      const yy = -H + 30 + r * 29.5; line(g, [[-W / 2 + 5, yy, 3.2], [W / 2 - 5, yy, 3.2]], INK);
      const on = r === 2 ? clamp(n, 0, 5) : (Math.floor(t * (1 + busy * 3) / 4.7 * (r ? 1 : 3)) * (r + 2) + r * 2 + 3) % 6;
      for (let i = 0; i < 5; i++) { const home = -W / 2 + 19 + i * 16.6, away = W / 2 - 19 - (4 - i) * 16.6, k = clamp(on - i), x = lerp(away, home, k) + (wild ? Math.sin(t * 30 + i * 2 + r) * 4 * wild : 0); dot(g, x, yy, 7.7, 13, INK); if (Q.wet) dot(g, x, yy, 5.4, 10.4, Q.beadA); line(g, [[x - 2.6, yy - 8, 0.6], [x - 3.6, yy - 1, 2.6], [x - 2.4, yy + 5, 0.6]], Q.beadB); }
    }
  }
  /* what the page is doing to him, on top of whatever he was doing */
  const NERVY = { idle: 1, smug: 1, think: 1 };
  /* a hand that is held up with its little finger open keeps that finger in the picture: wide, how far it stands out, and how much more when the hand leans over */
  const wrists = (p, wide, more, size) => { const c = Math.cos(p.rot); return c > 0 ? F.shown(p, 'wrist', 'elbow', (wide * clamp(1 - p.curl[3]) + more * Math.sin(p.rot)) * size * smooth(0, 0.5, c)) : p; };
  const calNow = (s, t) => wrists(narrow(calFeels(s, t), 'wrist', 'elbow'), 60, 86, 1), DESK = () => 150 + tight();
  function calFeels(s, t) {
    const p = shift(follow(K.pose(s, t), s), t, 3.2, 0.007), n = nerves(t, K.swing.load(NERVY[s.mood] ? s.load || 0 : 0, t)); p.nerve = n; if (n.k < 0.02) return p;
    const over = (o, k) => { if (k > 0.001) for (const key in o) p[key] = mix(p[key], o[key], k); }, shake = s.calm ? 0 : Math.sin(t * 36) * n.away;
    over({ lead: [0.12, 1, 1] }, n.look); over({ mouth: { w: 40, l: -11, r: -13, top: 2, open: 10, fang: 1, tongue: 0 }, brow: [[10, -0.16], [12, -0.18]], iris: 0.72, open: [0.8, 0.84], slant: [-0.06, -0.06], big: 0 }, n.stiff);
    over({ x: 30, y: -8, turn: 0.2 + shake * 0.006, open: [1.16, 1.16], iris: 0.5, brow: [[19, -0.28], [21, -0.32]], body: [15, -3, 0.03], collar: 0.55, wrist: [206 + shake * 0.8, -62], elbow: [240, 12], rot: -0.16, curl: [0.76, 0.82, 0.88, 0.92], thumb: 0.5, hold: 1, lift: [-12, -14, 0.05 + shake * 0.008] }, n.away);
    return p;
  }
  /* His right arm. The hand is on the corner of the page, or lets go, lifts, and is drawn back behind it */
  function calGrip(s, t, p) {
    const q = { x: holdX(118) }, off = clamp(Math.max(s.lift || 0, p.poof > 0 ? smooth(0, 0.12, p.poof) : 0)), a = smooth(0, 0.36, off), b = smooth(0.24, 1, off), x = q.x - 22 * b + p.body[0] * 0.2, up = K.swing.slap(p.slap, t), y = edgeY(q.x) - 30 * a + (Stage.view.side ? 160 : 128) * b - 24 * up, rot = -0.1 * a - 0.34 * b - 0.1 * up, c = Math.cos(rot), d = Math.sin(rot), wx = -72, wy = -31;
    const w = [x + wx * c - wy * d, y + wx * d + wy * c]; return { x, y, rot, off: Math.max(a, up * 0.42), away: off, behind: b > 0.02, wrist: w, elbow: [w[0] - 34 - 12 * p.body[2] * 20, w[1] - 84 + b * 40 + p.body[1] * 0.6 + Math.sin(t * 1.4) * 1.4], shoulder: [-112 + p.body[0], -66 + p.body[1]] };
  }
  const CLOTH = () => ({ rim: Q.rim, soft: 3.5, line: 3.4 });
  function kid(g, t, s) {
    const p = calNow(s, t), jig = s.calm ? 0 : 1, lit = clamp((s.morph || 0) * 6), live = 1 - p.still, blow = s.hurt * s.hurt, big = s.morph ? 0 : p.big, q = tick(t, 0.52, 0.12), sway = lerp(F.hash(q.n), F.hash(q.n + 1), q.e) * 0.03 * (1 - big) * live, breath = Math.sin(t * 1.4) * live, S = K.swing;
    const bx = p.body[0], by = p.body[1], turn = p.turn * (1 - lit) + sway + big * -0.24, late = S.bx(bx + p.x * 0.5, t), sum = S.sum(p.sum, t);
    g.save(); g.translate(noise1(t * 40, 6) * 10 * blow * jig, -7 * blow);
    // ---- body
    g.save(); g.translate(bx, by + breath * -1.5 + 190 * smooth(0.05, 0.4, p.poof)); g.rotate(p.body[2]); if (p.poof > 0) g.scale(1 + 0.1 * smooth(0, 0.3, p.poof), 1);
    K.torso.fill(g, INK); K.shirt.draw(g, Q.shirt, INK); at(g, 0, -80, (late - bx) * -0.006 + S.tie(turn, t) * 0.3 - turn * 0.3, 1, () => { g.translate(0, 80); K.tie.draw(g, INK, INK); K.tieLn.fill(g, Q.stripe); }); K.lapel.fill(g, Q.lapel);
    if (p.poof <= 0) { g.save(); g.rotate(-p.body[2]); g.translate(-bx, -by); sleeve(g, [[116 + bx, -62 + by], [p.elbow[0], p.elbow[1]], p.wrist], [74, 66, 44], INK, CLOTH()); g.restore(); }
    // the collar: his mother keeps folding it down. it hangs behind his head and comes along when it is ready
    const rise = Math.min(1.3, S.wing(p.collar + lit * 0.4, t)), cx = -4 + p.x * 0.4, cy = -66 - rise * (rise > 0 ? 58 : 34), drag = clamp((late - bx - p.x * 0.5) * 0.012, -0.12, 0.12);
    for (const [i, d, f] of [[0, -1, K.wingL], [1, 1, K.wingR]]) at(g, cx, cy, d * (0.3 - rise * 0.3 + Math.sin(t * 1.5 + i) * 0.012 * live) + drag, 1.34 + rise * 0.24, () => { if (d > 0) { K.wingDk.draw(g, INK, Q.lining); return; } f.draw(g, Q.lining, INK); f.within(g, () => K.wingSh[i].fill(g, INK)); const l = K.wingLn[i]; line(g, [[l[0], l[1], 0.6], [l[2], l[3], 2.2], [l[4], l[5], 0.6]], INK); });
    g.restore();
    if (p.poof > 0) { gone(g, t, p.poof); g.restore(); return; }
    // ---- head
    const hx = -14 + p.x + Math.sin(turn - 0.08) * 26, hy = -190 + p.y - breath * 1.2 + big * 5 - s.beat * 3 + s.talk * Math.sin(t * 13) * 2.2, size = 1.12 * p.size * (1 + big * 0.07 - blow * 0.04);
    g.save(); g.translate(hx, hy); g.rotate(turn); g.scale(size, size);
    const earL = S.earL(turn, t) - turn, earR = S.earR(turn, t) - turn, perk = p.hair * 0.12 - (F.beat(t, 6.1, 0.26) * 0.14) * live - s.beat * 0.03;
    for (const [d, w, z] of [[1, earR, 1], [-1, earL, 0.92]]) { g.save(); g.scale(d < 0 ? 1 : -1, 1); at(g, -66, 4, (p.hair * -0.12 + (d > 0 ? F.beat(t, 6.1, 0.26) : F.beat(t, 7.7, 0.22, 0.35, 0.25, 2)) * 0.14 * live + s.beat * 0.03) - w * d * 0.9, z, () => { K.ear.draw(g, Q.face, INK); K.earSh.fill(g, INK); }); g.restore(); }
    const drop = S.jaw(Math.max(0, p.mouth.open + s.talk * 7 - 8) * 0.8, t), jaw = (x, y, o) => { const k = smooth(56, 104, y); o[0] = x; o[1] = y + drop * k; };
    K.face.draw(g, Q.face, INK, jaw); K.face.within(g, () => { K.dark.fill(g, INK, jaw); K.darkFe.fill(g, INK, jaw); K.bars.fill(g, Q.face, jaw); const d = Math.max(p.gloom, lit); if (d > 0.02) { const y = lerp(-90, 2, d); shape(g, [[-90, -110], [90, -110], [90, y - 34], [2, y], [-90, y - 34]], INK); }       // the shadow comes down like his hair does, in a point, and stops at the brows
      }, jaw);
    K.hair.fill(g, INK); K.shine.fill(g, Q.shine);
    const loose = S.hair(turn * 3 + p.y * 0.02, t) - turn * 3 - p.y * 0.02; if (p.hair > 0.05) K.loose.forEach((h, i) => at(g, -8 + i * 8, -114, (i - 1) * 0.1 + loose * (0.8 + i * 0.2) + Math.sin(t * 11 + i * 2) * 0.09 * live, p.hair, () => h.fill(g, INK)));
    const see = K.look(s, t, hx, hy), k0 = Math.max(p.lead[2], big), look = { x: lerp(see.x, big > 0.5 ? 0 : p.lead[0], k0) * (1 - lit), y: lerp(see.y, big > 0.5 ? 0.3 : p.lead[1], k0) * (1 - lit) };
    const wide = s.mood === 'dread' || s.mood === 'crossed', shut = big || lit ? 1 : 1 - (wide ? 0 : Math.max(F.blink(t, 4.6) * live, p.wink, blow > 0.5 && s.mood !== 'dying' ? 1 : 0)), dark = p.gloom > 0.5 || lit > 0.4;
    if (p.undone > 0.1 && !lit) {                                      // on the left, the sign. on the right, what it was asked to divide by
      const z = 0.86 + 0.34 * p.undone, a = Math.sin(t * 9) * 0.05; at(g, -34, 6, -0.08 + a, z, () => { g.fillStyle = INK; g.fillRect(-23, -4, 46, 8.6); dot(g, 0, -16, 6.6, 6.6, INK); dot(g, 0, 17, 6.6, 6.6, INK); });
      dot(g, 38, 6, 36, 34, INK); at(g, 37, 6, 0.1 - a, z, () => { g.lineWidth = 9; g.strokeStyle = Q.white; g.beginPath(); g.ellipse(0, 0, 14, 20, 0, 0, TAU); g.stroke(); });
    } else for (const [i, x, d] of [[0, -34, -1], [1, 35, 1]]) { if (d > 0 && !dark) dot(g, x + 2, 5, 33, 25, INK); const cr = p.cross; lidded(g, x, 5, d, { open: lerp(Math.max(p.open[i], big * 0.95) * shut, 1.2, lit), slant: p.slant[i], iris: p.iris * (1 - big * 0.35) * (1 - lit * 0.6), look: { x: lerp(look.x, -d * 0.98, cr), y: lerp(look.y, 0.62, cr) }, ink: INK, skin: d > 0 ? INK : Q.face, glow: lit > 0.3 ? s.glow || PAPER : null }); }
    for (const [i, d] of [[0, -1], [1, 1]]) at(g, d * 12, -20 - p.brow[i][0] + (dark ? 4 : 0) - s.talk * (Math.floor(t * 4.3 + i * 0.4) % 2) * 4, p.brow[i][1] * d, 1, () => shape(g, [[0, 5], [d * 3, -7], [d * 50, -16], [d * 42, -5]], d > 0 || dark ? Q.face : INK));
    K.nose.fill(g, INK);
    const m = { ...p.mouth }; m.open += s.talk * 13 * (Math.floor(t * 12) % 2) + lit * 6; if (big) { m.w += 15 * big; m.l -= 15 * big; m.r -= 9 * big; m.open += 7 * big; }
    g.save(); g.translate(0, 86); kidMouth(g, m); if (m.tongue > 0.6) { const k = m.tongue, f = Math.sin(t * 8) * 4, y = m.top + m.open * 0.62; tube(g, [[-2, y, 19], [-7, y + 20 * k, 23], [-13 + f, y + 40 * k, 18]], Q.tongue, { w: [2, 4.6], blunt: 1.3 }); line(g, [[-3, y + 4, 0.6], [-8, y + 22 * k, 2.8], [-12 + f * 0.8, y + 34 * k, 0.6]], INK); } g.restore();
    if (p.undone > 0.1) dizzy(g, t, p.undone);
    if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-34, 5, 25], [35, 5, 25]], mouth: [0, 84 + m.top, Math.max(24, m.w)], chin: [0, 130 + drop], brow: [0, -42, 46], top: [0, -96, 72, 60] });
    if (p.sweat > 0.1) for (let i = 0; i < 4; i++) { const u = (t * 1.4 + i * 0.25) % 1; F.drop(g, (i % 2 ? 1 : -1) * (76 + u * 44), -40 - i * 9 + u * u * 80, 6.4 * p.sweat * (1 - u * 0.5), i % 2 ? 1.1 : 2.04, PAPER, INK); }
    bead(g, t, p.nerve ? p.nerve.sweat : 0, -52, -28, 128, PAPER, INK);
    g.restore();
    // ---- the abacus stands on the desk, whole, and his arm comes up behind it, unless he has hold of it
    const wild = s.mood === 'hurt' || s.mood === 'rattled' ? 0.8 : Math.max(blow, p.lift[2] > 0.03 ? 0.25 : 0), stand = () => at(g, DESK() + p.lift[0], 2 + p.lift[1], 0.03 + p.lift[2], 0.9, () => abacus(g, t, sum, wild, p.busy)), held = () => (p.cage > 0.03 ? cage(g, t, p) : stand());
    if (p.over > 0.5) held(); else if (p.hold > 0.5 && p.cage < 0.04) clutch(g, p, stand); else if (p.cage > 0.5) held(); else if (p.front > 0.5) { held(); kidArm(g, t, p); } else { kidArm(g, t, p); held(); }
    g.restore();
  }
  /* one drop. it starts at the temple and takes its time */
  function bead(g, t, k, x, y, far, fill, ink) { if (k < 0.05) return; const u = (t * 0.62) % 1, v = u < 0.3 ? 0 : Math.pow((u - 0.3) / 0.7, 2.2); F.drop(g, x - v * 5 + Math.sin(v * 7) * 2, y + v * far, (u < 0.3 ? smooth(0, 0.3, u) : Math.min(1, (1 - u) * 8)) * 8.4 * k, 1.6, fill, ink); }
  /* he has pulled it in front of him and holds on to its edge: four fingers round the frame. k: from the desk to his face */
  function cage(g, t, p) {
    const k = p.cage, shake = Math.sin(t * 33) * 1.6 * k, X = p.wrist[0] - 31, Y = p.wrist[1] - 72;
    if (k > 0.5) sleeve(g, [[p.elbow[0] + 40, p.elbow[1] + 30], p.elbow, p.wrist], [60, 60, 44], INK, CLOTH());
    at(g, lerp(DESK(), X - 99, k) + shake, 2, 0.03 * (1 - k), lerp(0.9, 1.18, k), () => abacus(g, t, 5, 0.4 * k, 0));
    if (k > 0.5) { at(g, X + shake, Y, Math.PI / 2, -1, () => kidHook(g, Q.skin, { tap: () => 0, dig: 1, off: 0 }), 1); cuff(g, p.elbow, p.wrist[0] + 1, p.wrist[1] + 2, 46, 19, Q.cuff, INK, { stud: INK }); }
  }
  /* something is on its way to him, so nobody gets the abacus: he has it by the frame, the way he will hold it in front of him later */
  function clutch(g, p, stand) {
    const a = 0.03 + p.lift[2], c = Math.cos(a), d = Math.sin(a), x = DESK() + p.lift[0] + c * 76 + d * 60, y = 2 + p.lift[1] + d * 76 - c * 60, e = [x + 46, y + 140], w = [x + 29, y + 66];
    sleeve(g, [[e[0] + 20, e[1] + 40], e, w], [60, 60, 44], INK, CLOTH()); stand();
    at(g, x, y, Math.PI / 2 + a, -0.94, () => kidHook(g, Q.skin, { tap: () => 0, dig: 1, off: 0 }), 0.94); cuff(g, e, w[0] + 1, w[1] + 2, 46, 19, Q.cuff, INK, { stud: INK });
  }
  /* he does not see stars */
  function dizzy(g, t, k) {
    const N = ['1', '2', '3', '5', '8', '13']; N.forEach((n, i) => { const a = t * 3.4 + i / N.length * TAU, z = Math.sin(a), s = 0.8 + 0.3 * z; g.font = `${(30 * s * (0.6 + 0.4 * k)).toFixed(1)}px Thick`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const x = Math.cos(a) * 112, y = -74 + z * 22 + Math.cos(t * 3 + i) * 3; g.lineWidth = 7; g.strokeStyle = PAPER; g.strokeText(n, x, y); g.fillStyle = INK; g.fillText(n, x, y); });
  }
  /* a very small vampire with a very large problem */
  function batCal(g, t, x, y, z, ink, rim, face = K.tiny) {
    const f = Math.sin(t * 21), u = f * 26; at(g, x, y + f * -5, Math.sin(t * 2.3) * 0.12, z, () => {
      for (const [e, c] of [[4.5, rim], [0, ink]]) for (const d of [-1, 1]) { g.fillStyle = c; g.strokeStyle = c; g.lineWidth = e * 2; g.lineJoin = 'round'; g.beginPath(); for (const q of [[6, 2], [18, -10 - u * 0.4], [40, -22 - u], [72, -14 - u * 1.5], [62, 0 - u * 1.1], [64, 14 - u], [48, 6 - u * 0.6], [40, 20 - u * 0.4], [28, 10 - u * 0.2], [16, 20], [6, 16]]) g.lineTo(d * q[0], q[1]); g.closePath(); g.fill(); if (e) g.stroke(); }
      for (const d of [-1, 1]) line(g, [[d * 6, 14, 5], [d * 8, 28, 3], [d * 5, 34, 1]], ink); face.draw(g); const blink = t % 2.7 < 0.12; for (const d of [-1, 1]) { shape(g, [[d * 5 - 2, 6], [d * 5 + 2, 6], [d * 5, 12]], ink); dot(g, d * 5.6, -6, 5.6, blink ? 1.4 : 6, ink); if (!blink) { dot(g, d * 5.6, -6, 4.1, 4.5, rim); dot(g, d * 5.6 + Math.sin(t * 1.3) * 1.2, -4.6, 1.5, 1.7, ink); } line(g, [[d * 1.6, -15.5, 1], [d * 5, -14.4, 2.2], [d * 10.6, -10.6, 0.8]], ink); } if (BT.Doodles) { g.scale(0.16, 0.16); BT.Doodles.draw(g, t, { eyes: [[-34, -38, 37], [34, -38, 37]], mouth: [0, 31, 50], chin: [0, 100], brow: [0, -106, 56], top: [0, -162, 88], k: 1.5 }); }      // told in the measures of the head he had before: what is stuck to it shrinks with him
    });
  }
  /* one lump of the cloud he leaves in: a nought of smoke, of course */
  function smoke(g, x, y, w, turn, i) {
    if (w < 2) return; const L = [[0, 0, 1]]; for (let j = 0; j < 4; j++) { const a = turn + j * 1.57 + F.hash(i * 5 + j) * 0.4; L.push([Math.cos(a) * w * 0.72, Math.sin(a) * w * 0.62, 0.52 + 0.14 * F.hash(i * 7 + j)]); }
    for (const [a, b, r] of L) dot(g, x + a + 2, y + b + 3, w * r + 3.4, w * r + 3.4, INK); for (const [a, b, r] of L) dot(g, x + a, y + b, w * r, w * r, PAPER);
    if (w > 12) for (const [a, z] of [[0.5, 0.62], [2.9, 0.42]]) line(g, [0, 1, 2, 3].map((k) => [x + Math.cos(turn + a + k * 0.55) * w * z, y + Math.sin(turn + a + k * 0.55) * w * z, [0.4, 2.6, 2.6, 0.4][k]]), INK);
  }
  /* the uniform stays. what was in it goes up */
  function gone(g, t, u) {
    const k = clamp(u / 0.2), up = u < 1.5 ? 0 : (u - 1.5) * (u - 1.5) * 300; batCal(g, t, -14 + Math.sin(t * 1.7) * 14 * smooth(0.2, 0.8, u), -178 - up + 6 * Math.sin(t * 3), 2.5 * outBack(clamp(u / 0.14)), INK, PAPER, Q.wet ? K.tiny2 : K.tiny);
    if (k < 1) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3, r = 60 + 150 * outBack(k) * (0.8 + 0.3 * F.hash(i)), w = 30 * (1 - k * k) * (0.8 + 0.4 * F.hash(i * 3)); smoke(g, -14 + Math.cos(a) * r, -170 + Math.sin(a) * r * 0.9, w, i * 1.7 + u * 3, i); }
  }
  /* his left arm from the elbow on, in front of the abacus */
  function kidArm(g, t, p) {
    const breath = p.still ? 0 : Math.sin(t * 1.4) * 1.5, x = p.wrist[0], y = p.wrist[1] - breath, e = p.elbow, c = Math.cos(p.rot), d = Math.sin(p.rot), Z = 0.98, over = p.over > 0.5, back = p.rot < -1 || c < -0.3;
    sleeve(g, over ? [[e[0] + 60, e[1] + 26], e, [x, y]] : [[e[0] - 34, e[1] + lerp(-4, 60, smooth(-56, -24, e[1]))], e, [x, y]], [58, 64, 44], INK, { ...CLOTH(), both: over });
    at(g, x, y, p.rot, Z, () => kidHand(g, { curl: p.curl, thumb: p.thumb, rot: p.rot, back }, Q.skin));
    cuff(g, e, x - d * 2, y + c * 2, 50, 21, Q.cuff, INK, { stud: INK, at: back ? -0.45 : 0.45 });        // a cuff is buttoned on the side of the little finger
  }
  function kidRight(g, t, s) {
    const p = calNow(s, t); if (p.poof > 0.12) return; const G = calGrip(s, t, p), roll = drum(s, t, 0.26, 13); g.save();
    const tap = (i) => (p.nerve.stiff < 0.5 ? roll(i) : 0);
    if (G.behind) behind(g); else if (G.away <= 0) sleeveless(g, G.x - 66, 0);
    if (G.away < 0.985) {
      sleeve(g, [G.shoulder, G.elbow, G.wrist], [76, 66, 44], INK, CLOTH());
      at(g, G.x, G.y, G.rot, 1, () => kidHook(g, Q.skin, { tap, dig: p.grip + s.hurt + p.nerve.away, off: G.off }));
      cuff(g, G.elbow, G.wrist[0] + 3, G.wrist[1] + 1, 46, 19, Q.cuff, INK, { stud: INK });
    }
    g.restore();
    if (p.over > 0.5) kidArm(g, t, p);
  }
  const student = (g, t, s) => twice(g, s, () => kid(g, t, s)), studentHand = (g, t, s) => twice(g, s, () => kidRight(g, t, s));
  /* the lights go out in alphabetical order. then one bat, then two, then four */
  function morphBeat(g, t, p) {
    const k = (p - 0.27) / 0.13; if (k <= 0 || k >= 1) return;
    for (let i = 0; i < 31; i++) { const row = Math.floor(Math.log2(i + 1)), born = row * 0.12, u = (k - born) / (1 - born); if (u <= 0) continue; const a = -Math.PI / 2 + ((i + 1 - (1 << row) + 0.5) / (1 << row) - 0.5) * 3.6, r = 40 + u * 520; at(g, -10 + Math.cos(a) * r, -170 + Math.sin(a) * r * 0.9, Math.cos(a) * 0.5, 0.7 + u * 0.9, () => W.bats[flap[Math.floor(t * 16 + i) % 4]].draw(g)); }
  }

  /* ================================================================ TRANSYLVANIA
     a hall of black stone. Behind him a window as tall as a house with the moon in it, marked off in degrees; beside him the stairs, and on every step the next Count, half as large as the one before.
     When he is divided the floor is gone: one looks down the well of the same stairs, and there is no end to it, and it is not empty */
  const LIT_RED = '#b51f38', DIM = { stone: '#2a111c', step: '#4a1020', far: '#33101c', sky: '#430c19', dusk: '#6c5a90' };
  /* where the stairs are: as far to the left as the page lets one see. i 0 is the lowest step, and every one is so much smaller than the last */
  const stairsX = (v) => -Math.max(226, Math.min(306, v.r - 72)), STEPS = 17, SHRINK = 0.86, FOOT = -118, TOP = -352;
  const stair = (i) => { const k = Math.pow(SHRINK, i), all = 1 - Math.pow(SHRINK, STEPS); return { k, y: FOOT + (TOP - FOOT) * (1 - k) / all, w: 148 * k, h: (FOOT - TOP) * (1 - SHRINK) * k / all }; };
  const MOON = { x: 80, y: -236, r: 250 };
  function protractor(g, x, y, r, face, ink) {
    dot(g, x, y, r + 8, r + 8, ink); dot(g, x, y, r, r, face); g.strokeStyle = ink; g.lineCap = 'butt';
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, big = i % 3 === 0, l = big ? 40 : 20; g.lineWidth = big ? 7 : 4; g.beginPath(); g.moveTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); g.lineTo(x + Math.cos(a) * (r - 6 - l), y + Math.sin(a) * (r - 6 - l)); g.stroke(); }
  }
  function tower(g, x, top, w, windows, sky, o = {}) {
    const l = x - w / 2, r = x + w / 2;
    blot(`${l},80! ${l},${top}! ${l - 5},${top}! ${l - 5},${top - 11}! ${l + 5},${top - 11}! ${l + 5},${top - 4}! ${l + w * 0.36},${top - 4}! ${l + w * 0.36},${top - 11}! ${r - w * 0.36},${top - 11}! ${r - w * 0.36},${top - 4}! ${r - 5},${top - 4}! ${r - 5},${top - 11}! ${r + 5},${top - 11}! ${r + 5},${top}! ${r},${top}! ${r},80!`, { rough: 0.7 }).fill(g, C.ink);
    if (o.roof) blot(`${l - 8},${top - 9}! ${x},${top - 9 - o.roof}! ${r + 8},${top - 9}!`, { rough: 0.6 }).fill(g, C.ink);
    g.fillStyle = sky; for (const [u, y] of windows) { const xx = l + w * u; g.fillRect(xx - 3, top + y, 6, 13); }
  }
  const PANE = '-190,40! -190,-300! -150,-420 80,-620! 310,-420 350,-300! 350,40!', CANDLES = [[-26, 44], [-8, 58], [12, 50], [30, 38]], sillX = (v) => Math.min(346, v.r - 30);
  /* stone by stone, but only where some light gets to it */
  function stones(g, x0, x1, y0, c, miss, w = 2.6) {
    const q = []; for (let j = 0, y = y0; y < 4; j++, y += 34) for (let x = x0 - (j % 2) * 34, i = 0; x < x1; i++, x += 68) { if (F.hash(i * 13 + j * 7 + x0) > miss) q.push(`${x + 3},${y},.6 ${x + 30},${y - 1.5},${w} ${x + 64},${y + 1},.6`); if (F.hash(i * 5 + j * 11 + x0) > miss) q.push(`${x},${y + 3},.8 ${x - 1.5},${y + 16},${w} ${x + 1},${y + 31},.6`); }
    if (q.length) all(q, brush, { rough: 1, dry: 0.3 }).fill(g, c);
  }
  function paintHall(g, v) {
    seed(53000); g.fillStyle = C.ink; g.fillRect(-2400, -1200, 4800, 2600); const X = stairsX(v), edge = v.r + 30;
    // the wall goes on to both sides, one arch like the next
    for (let i = 0; i < 8; i++) for (const d of [-1, 1]) {
      const x = d < 0 ? X - 330 - i * 250 : 560 + i * 250; if (Math.abs(x) - 130 > v.r) continue;
      blot(`${x - 78},0! ${x - 78},-210! ${x - 60},-290 ${x},-350! ${x + 60},-290 ${x + 78},-210! ${x + 78},0!`, { rough: 1, step: 10 }).fill(g, DIM.far); blot(`${x - 78},0! ${x - 78},-210! ${x - 60},-290 ${x},-350! ${x + 30},-322 ${x - 12},-286 ${x - 26},-200! ${x - 26},0!`, { rough: 1, step: 10 }).fill(g, C.ink); brush(`${x - 92},0,2 ${x - 92},-212,4! ${x - 72},-300,5 ${x},-368,2! ${x + 72},-300,5 ${x + 92},-212,4! ${x + 92},0,2`, { rough: 1, dry: 0.3 }).fill(g, DIM.step);
    }
    stones(g, X - 210, X - 90, -470, DIM.stone, 0.1); stones(g, X + 96, -150, -470, DIM.stone, 0.1); stones(g, 388, 470, -470, DIM.stone, -0.1);
    // the arch the stairs come out of, and the light that stands on them. it comes from his window, so it lies on their right
    const A = (k) => `${X - 104 * k},0! ${X - 104 * k},-250! ${X - 84 * k},-356 ${X},${-356 - 74 * k}! ${X + 84 * k},-356 ${X + 104 * k},-250! ${X + 104 * k},0!`;
    blot(A(1.14), { rough: 1, step: 8 }).fill(g, DIM.step); blot(A(1.1), { rough: 1, step: 8 }).fill(g, DIM.stone); blot(A(0.98), { rough: 1, step: 8 }).fill(g, C.ink);
    for (let i = 0; i < 9; i++) { const d = i % 2 ? 1 : -1, y = -250 + Math.floor(i / 2) * 44; brush(`${X + d * 100},${y},3 ${X + d * 120},${y - 1},3`, { rough: 0.6 }).fill(g, C.ink); }
    for (let i = STEPS - 1; i >= 0; i--) {
      const a = stair(i), b = a.w / 2, m = Math.max(0.8, 4.4 * a.k), x = X + (i % 2 ? 1 : -1) * 2 * a.k, lit = i < 5 ? C.deep : i < 10 ? DIM.step : DIM.far;
      blot(`${x - b},${a.y}! ${x + b},${a.y - 0.5}! ${x + b + 3 * a.k},${a.y + a.h + 2}! ${x - b - 3 * a.k},${a.y + a.h + 2}!`, { rough: 0.6 }).fill(g, i < 8 ? DIM.far : DIM.stone);
      blot(`${x - b * 0.1},${a.y + m * 1.6}! ${x + b},${a.y + m * 1.4}! ${x + b + 2 * a.k},${a.y + a.h}! ${x + b * 0.2},${a.y + a.h}!`, { rough: 0.8 }).fill(g, lit); feather(`${x - b * 0.06},${a.y + m} ${x + b * 0.18},${a.y + a.h}`, { n: 5, len: [14 * a.k, 46 * a.k], w: 5 * a.k + 1, dir: Math.PI, flat: 1 }).fill(g, lit);
      brush(`${x - b - 2},${a.y + m * 0.4},${m * 0.4} ${x},${a.y},${m * 0.8} ${x + b + 2},${a.y},${m * 1.1}`, { rough: 0.5, dry: 0.15 }).fill(g, i < 3 ? C.hot : i < 7 ? DIM.dusk : C.deep); brush(`${x - b},${a.y + a.h},${m * 0.9} ${x + b},${a.y + a.h},${m * 0.9}`, { rough: 0.5 }).fill(g, C.ink);
    }
    // banisters. one can count on them: beads on every rod, and nobody has ever moved one
    for (const d of [-1, 1]) {
      const P = []; for (let i = 0; i < STEPS; i++) { const a = stair(i); P.push([X + d * (a.w / 2 + 5 * a.k), a.y, a.k]); }
      brush(P.filter((p, i) => i % 3 === 0).map((p) => `${p[0]},${p[1] - 44 * p[2]},${Math.max(1, 7 * p[2])}`).join(' '), { rough: 0.5 }).fill(g, d > 0 ? C.deep : DIM.step);
      P.forEach((p, i) => { if (i > 9) return; const c = d > 0 && i < 4 ? C.deep : DIM.step, k = p[2]; brush(`${p[0]},${p[1]},${2.4 * k} ${p[0]},${p[1] - 44 * k},${2.4 * k}`, { rough: 0.3 }).fill(g, c); for (let j = 0; j < 3; j++) dot(g, p[0], p[1] - (8 + 7.6 * j + (F.hash(i * 3 + 1) > 0 && j > 1 ? 9 : 0)) * k, 5 * k, 3.5 * k, d > 0 && i < 4 && j === 2 ? C.accent : c); });
    }
    // the window
    const hole = blot(PANE, { rough: 1, step: 10 }); blot('-214,50! -214,-306! -170,-440 80,-656! 330,-440 374,-306! 374,50!', { rough: 1, step: 10 }).fill(g, DIM.stone); brush('366,4,3 366,-306,5! 326,-430,5 200,-548,3', { rough: 1, dry: 0.25 }).fill(g, C.deep); for (let y = -292; y < 0; y += 42) brush(`352,${y},3 374,${y - 1},2`, { rough: 0.6 }).fill(g, C.ink);
    hole.fill(g, DIM.sky); g.save(); hole.clip(g); protractor(g, MOON.x, MOON.y, MOON.r, C.accent, C.ink);
    for (const [x, y, l, h] of [[250, -300, 190, 8], [286, -286, 120, 4], [226, -112, 170, 7], [252, -98, 120, 4]]) brush(`${x},${y},${h * 0.3} ${x + l * 0.5},${y},${h} ${x + l},${y},${h * 0.3}`, { rough: 1, dry: 0.2 }).fill(g, C.ink);       // clouds, in parallel
    tower(g, 322, -150, 40, [[0.3, 24], [0.7, 24], [0.5, 60]], C.accent, { roof: 44 }); tower(g, 284, -84, 34, [[0.5, 20]], C.accent); tower(g, 226, -58, 40, [[0.3, 18], [0.7, 18]], C.accent, { roof: 30 });
    g.restore();
    for (const x of [-10, 170, 262]) brush(`${x},10,5 ${x + 1},-300,6 ${x},-620,5`, { rough: 0.6 }).fill(g, C.ink); for (const y of [-214, -412]) brush(`-190,${y},4 80,${y - 1},5 350,${y},4`, { rough: 0.6 }).fill(g, C.ink); brush('350,6,7 350,-300,8! 310,-420,8 180,-536,6', { rough: 0.8 }).fill(g, C.ink);
    // what he does in the evenings: fives
    const q = sillX(v), bar = `${q - 30},-20! ${q + 42},-54! ${q + 46},-46! ${q - 27},-12!`; blot(`${q - 46},6! ${q - 46},-12! ${q + 60},-14! ${q + 60},6!`, { rough: 0.8 }).fill(g, C.ink); brush(`${q - 48},-12,2 ${q + 64},-14,3`, { rough: 0.8 }).fill(g, C.deep);
    for (const [dx, h] of CANDLES) { const x = q + dx; blot(`${x - 7},-10! ${x - 7},${-14 - h}! ${x + 7},${-14 - h}! ${x + 7},-10!`, { rough: 0.8 }).fill(g, C.ink); blot(`${x - 5},-12! ${x - 5},${-12 - h}! ${x - 1},${-15 - h}! ${x + 5},${-11 - h}! ${x + 5},-12!`, { rough: 0.8 }).fill(g, C.pale); brush(`${x - 3},-14,3 ${x - 3},${-8 - h},3`, { rough: 0.8 }).fill(g, DIM.dusk); }
    form(bar, { w: [2, 3], rough: 0.8 }).draw(g, C.pale, C.ink);
    // and the floor: twelve by twelve
    g.fillStyle = C.ink; g.fillRect(-2400, 0, 4800, 1400); const f = []; for (let i = -14; i <= 14; i++) { const end = Math.min(v.b + 30, Math.abs(i) < 1 ? 1300 : (edge / Math.abs(i) - 44) / 0.27); if (end > 20) f.push(`${i * 44},4,1 ${i * (44 + 0.27 * end)},${end},${1 + end * 0.005}`); } for (let i = 0, y = 12; y < v.b + 20; i++, y += 20 + i * 15) f.push(`${-edge},${y},3 0,${y + 2},3 ${edge},${y},3`); all(f, brush, { rough: 1, dry: 0.3, step: 9 }).fill(g, DIM.stone);
  }
  /* the well. q: how many quarters of the way round and down, 0 is at the top. Every quarter is a flight, and every flight is a little shorter than the one before */
  const WELL = { x: 66, y: -218, r: 690, shrink: 0.9, flat: 0.8, per: 12, deep: 30 };
  const round = (q) => { const i = Math.floor(q), u = q - i, n = ((i % 4) + 4) % 4, c = [[-1, 1], [-1, -1], [1, -1], [1, 1], [-1, 1]], a = c[n], b = c[n + 1], r1 = WELL.r * Math.pow(WELL.shrink, i), r2 = r1 * WELL.shrink; return [WELL.x + lerp(a[0] * r1, b[0] * r2, u), WELL.y + lerp(a[1] * r1, b[1] * r2, u) * WELL.flat, lerp(r1, r2, u)]; };
  function paintWell(g, v) {
    seed(53300); g.fillStyle = C.ink; g.fillRect(-2400, -1200, 4800, 2600); const N = WELL.deep * WELL.per, inn = (p) => [WELL.x + (p[0] - WELL.x) * 0.7, WELL.y + (p[1] - WELL.y) * 0.7], m = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    for (let i = N - 1; i >= -11 * WELL.per; i--) {                    // it began long before the edge of the picture
      const a = round(i / WELL.per), b = round((i + 1) / WELL.per), A = inn(a), B = inn(b), k = a[2] / 420, side = ((Math.floor(i / WELL.per) % 4) + 4) % 4, w = Math.max(0.8, Math.min(12, 6 * k)), lit = side < 2, old = k < 0.3, out = (f) => f(a) && f(b) && f(A) && f(B); if (out((p) => p[0] < v.l - 20) || out((p) => p[0] > v.r + 20) || out((p) => p[1] < v.t - 20) || out((p) => p[1] > v.b + 20)) continue;
      shape(g, [a, b, B, A], lit ? (i % 2 ? '#3b0e1b' : '#2c0c17') : i % 2 ? '#270c16' : '#1d0a12'); if (k < 0.1) continue;
      // every step throws its shadow on the next one down, and the flights that look at the moon have some light on the edge of theirs
      const e = m(b, B, 0.03), f = m(b, B, 0.6 + 0.34 * F.hash(i * 7)), h = m(e, f, 0.5), dx = (a[0] - b[0]) * 0.1, dy = (a[1] - b[1]) * 0.1; shape(g, [b, B, [B[0] + dx * 2.6, B[1] + dy * 2.6], [b[0] + dx * 3.4, b[1] + dy * 3.4]], C.ink);
      brush(`${e[0] - dx},${e[1] - dy},${w * 0.5} ${h[0] - dx},${h[1] - dy},${w * 0.8} ${f[0] - dx},${f[1] - dy},.4`, { rough: 0.6, dry: 0.2 }).fill(g, lit ? (old ? DIM.step : C.deep) : DIM.step);
      brush(`${a[0]},${a[1]},${Math.max(1, 6 * k)} ${b[0]},${b[1]},${Math.max(1, 6 * k)}`, { rough: 0.4 }).fill(g, old ? DIM.far : DIM.step); brush(`${A[0]},${A[1]},${Math.max(1, 5 * k)} ${B[0]},${B[1]},${Math.max(1, 5 * k)}`, { rough: 0.4 }).fill(g, C.ink);
    }
    dot(g, WELL.x, WELL.y, 40, 32, C.ink);
    // all that is left of the moon
    const M = MOON, rim = (a, r) => `${M.x + Math.cos(a) * r},${M.y + Math.sin(a) * r}`, hx = M.x - 56, hy = M.y - 22, hr = M.r - 32; g.save(); g.beginPath(); g.rect(-900, -1200, 1800, 2400); g.arc(hx, hy, hr, 0, TAU, true); g.clip();
    dot(g, M.x, M.y, M.r + 9, M.r + 9, C.ink); dot(g, M.x, M.y, M.r, M.r, C.accent); const c = []; for (let i = -3; i <= 9; i++) c.push(`${rim(i * 0.13, M.r + 2)},7! ${rim(i * 0.13, M.r - (i % 3 ? 14 : 26))},5!`); all(c, brush, { rough: 0.4 }).fill(g, C.ink);
    const t = []; for (let i = 0; i < 9; i++) { const a = -0.7 + i * 0.225; t.push(`${hx + Math.cos(a) * (hr - 2)},${hy + Math.sin(a) * (hr - 2)}`); } feather(t.join(' '), { n: 34, len: [6, 30], w: 6, dir: 0.3, flat: 1 }).fill(g, C.ink); g.restore();
  }
  /* The smaller ones, baked: the cape open, half way, shut up to the eyes. far: the light does not get that far. None of them has any hands. There would be no end to it */
  function miniCounts(far) {
    const j = { rough: 0.5, step: 4 }, skin = far ? DIM.dusk : C.hot, red = far ? DIM.step : C.deep;
    return [0, 1, 2].map((k) => F.sprite((g) => {
      form('-34,76! -44,22! -62,-52! -24,-26! 0,2! 24,-26! 64,-50! 46,22! 36,76!', { w: [2.6, 4], ...j }).draw(g, C.ink, red);
      blot('-54,-42! -24,-20! -6,10! -34,18!', j).fill(g, red); blot('56,-40! 24,-20! 6,10! 36,18!', j).fill(g, red); if (!k) blot('0,20! -9,34! 0,70! 9,34!', j).fill(g, C.pale); brush('45,24,1 41,50,3 36,74,1', j).fill(g, skin); for (const x of [-22, -6, 14]) brush(`${x},36,.6 ${x - 2},56,2.4 ${x - 1},74,1`, j).fill(g, red);
      at(g, 0, -10, [0.1, 0.05, 0][k], 1.42, () => {
        blot('-13,-22! -38,-46! -18,-4!', j).fill(g, skin); blot('13,-22! 38,-46! 18,-4!', j).fill(g, skin); form('-10,-54! 10,-54! 20,-26! 18,0! 6,24! -6,24! -18,0! -20,-26!', { w: [1.6, 3], ...j }).draw(g, skin, C.ink); blot('-22,-24! -16,-42! 0,-27! 16,-42! 22,-24! 24,-58! -24,-58!', j).fill(g, C.ink); blot('-20,-28! -3,-28! -3,8! -6,26! -18,0!', j).fill(g, C.ink);
        for (const d of [-1, 1]) { dot(g, d * 8.6, -11, 7.4, 6.4, C.ink); dot(g, d * 8.6, -11, 5.6, k > 1 ? 4.8 : 4, C.accent); dot(g, d * 8.2, -10.6, 1.7, 1.9, C.ink); }
        if (!k) { shape(g, [[-9, 7], [9, 7], [6.5, 11], [-6.5, 11]], C.ink); shape(g, [[-8, 7], [-3, 7], [-5.6, 16]], C.pale); shape(g, [[8, 7], [3, 7], [5.6, 16]], C.pale); }
      });
      if (k) { const y = k > 1 ? -20 : 6; blot(`-50,${y + 12}! -22,${y + 2}! 0,${y + 9}! 26,${y - 3}! 52,${y + 12}! 40,78! -38,78!`, j).fill(g, C.ink); blot(`-50,${y + 12}! -22,${y + 2}! 0,${y + 9}! 26,${y - 3}! 52,${y + 12}! 50,${y + 20}! 26,${y + 6}! 1,${y + 18}! -21,${y + 11}! -48,${y + 20}!`, j).fill(g, red); brush(`45,${y + 22},1.4 41,50,3 37,76,2`, j).fill(g, skin); }
    }, [-70, -98, 72, 82], { still: true, zoom: far ? 0.4 : 0.7 }));
  }
  /* what he did a moment ago, for everybody who copies him */
  const memory = () => { const T = [], V = []; return { put(v, t) { const n = T.length - 1; if (n >= 0 && t === T[n]) return; if (n >= 0 && (t < T[n] || t > T[n] + 1)) T.length = V.length = 0; T.push(t); V.push(v); if (T.length > 150) { T.splice(0, 60); V.splice(0, 60); } }, ago(t) { let i = T.length - 1; while (i > 0 && T[i] > t) i--; return i < 0 ? 0 : V[i]; } }; };
  /* which of the three the Count on step i shows at time t: he does what the big one did, a beat late, and gets bored in between */
  const gesture = (t, i) => { const late = 0.13 + i * 0.12, u = (((t - late) % 6.4) + 6.4) % 6.4, own = u < 0.12 || (u > 1.5 && u < 1.62) ? 0.5 : u < 1.5 ? 1 : 0, v = Math.max(W.past.ago(t - late), own); return v > 0.7 ? 2 : v > 0.25 ? 1 : 0; };
  /* who stands on which step, and how far to the side. The last ones are only a figure of speech */
  const QUEUE = [[1, -0.2], [4, 0.22], [7, -0.18], [10, 0.2], [13, -0.1], [16, 0]];
  function court(g, t, s, v) {
    const X = stairsX(v); for (let i = QUEUE.length - 1; i >= 0; i--) { const [n, d] = QUEUE[i], a = stair(n), z = 0.62 * a.k, hop = s.calm ? 0 : Math.abs(Math.sin(t * 2.2 - i * 0.7)) * 3 * a.k; at(g, X + d * a.w, a.y + a.h * 0.4 - 76 * z - hop, Math.sin(t * 1.1 - i * 0.7) * 0.03, z, () => (i > 1 ? W.dims : W.minis)[gesture(t, i)].draw(g)); }
    // he is showing his work: one of them flies past the moon, then two, then four, then eight
    const n = Math.floor(t / 4.6), u = (t - n * 4.6) / 3.2, many = 1 << (n % 4), dir = n % 2 ? -1 : 1; if (u >= 1) return;
    g.save(); g.beginPath(); g.rect(-180, -460, 528, 400); g.clip();
    for (let i = 0; i < many; i++) { const row = Math.floor(Math.log2(i + 1)), q = i + 1 - (1 << row), k = u * 1.24 - row * 0.07; if (k < 0 || k > 1) continue; at(g, lerp(-60, 376, dir > 0 ? k : 1 - k), -222 + (q - ((1 << row) - 1) / 2) * 26 + Math.sin(k * 9 + i) * 6 - k * 24, dir * 0.12, 0.4, () => W.bats[flap[Math.floor(t * 12 + i * 1.7) % 4]].draw(g)); }
    g.restore();
  }
  function flames(g, t, v) { const q = sillX(v); CANDLES.forEach(([dx, h], i) => { const k = 1 + 0.16 * Math.sin(t * 9 + i * 2) * Math.sin(t * 3.1 + i), x = q + dx, y = -16 - h, w = Math.sin(t * 5 + i * 1.7) * 2; for (const [e, c] of [[2.4, C.ink], [0, C.accent]]) shape(g, [[x - 5.4 - e, y - 3], [x + w, y - 21 * k - e * 2], [x + 5.4 + e, y - 3], [x + 2 + e, y + 2], [x - 2 - e, y + 2]], c); shape(g, [[x - 2, y - 2], [x + w * 0.5, y - 10 * k], [x + 2, y - 2]], C.pale); }); }
  /* Who sits on the steps of the well when it is dark: where on the way down, how far from the wall, how many eyes. They blink in turn, outside in, and when he is hit they all shut them */
  const EYES = [[-0.3, 0.5, 2], [-0.52, 0.3, 2], [-0.66, 0.7, 2], [-4.45, 0.5, 2], [-4.6, 0.2, 3], [3.6, 0.5, 2], [4.43, 0.3, 2], [4.5, 0.75, 2], [4.57, 0.2, 2], [4.67, 0.6, 2], [4.35, 0.5, 2], [4.26, 0.7, 2], [8.2, 0.5, 2], [8.45, 0.3, 2], [8.62, 0.7, 3], [8.8, 0.4, 2], [9.3, 0.6, 2], [9.55, 0.5, 2], [9.8, 0.4, 2], [10.2, 0.5, 2], [10.5, 0.3, 2], [10.8, 0.6, 1], [12.2, 0.5, 2], [12.5, 0.4, 2], [12.8, 0.6, 2], [13.3, 0.5, 2], [13.6, 0.5, 2], [14.3, 0.5, 2], [14.7, 0.5, 2], [6.3, 0.4, 2], [6.42, 0.7, 2], [6.55, 0.3, 2], [5.2, 0.5, 2], [5.6, 0.5, 2], [16.4, 0.5, 2], [17.5, 0.5, 2], [18.4, 0.5, 2]].map(([q, k, n], i) => { const p = round(q); return { x: lerp(p[0], WELL.x, k * 0.3), y: lerp(p[1], WELL.y, k * 0.3) - p[2] * 0.03, r: Math.min(13, p[2] * 0.026 + 1.6) * (0.85 + 0.25 * F.hash(i * 3)), n }; }).filter((e) => Math.hypot(e.x - MOON.x, e.y - MOON.y) > MOON.r + 26 || Math.hypot(e.x - MOON.x + 56, e.y - MOON.y + 22) < MOON.r - 58);       // nobody sits in the moon
  function crowd(g, t, s, v) {
    const hit = s.mood === 'hurt' ? clamp(s.hurt * 2) : 0, wide = s.mood === 'windup' || s.mood === 'attack' || s.mood === 'roar' ? 1.25 : 1, lx = clamp((s.look && s.look.x) || 0, -1, 1), ink = [];
    g.fillStyle = C.accent; g.beginPath();
    EYES.forEach((e, i) => {
      const { x, y, n } = e, r = e.r * wide; if (x < v.l - 30 || x > v.r + 30 || y < v.t - 20 || y > v.b + 20) return; const b = ((t * 0.5 - i * 0.055) % 2 + 2) % 2, open = Math.max(0.08, (b < 0.07 ? 0.1 : 1) * (1 - hit) * (i % 3 ? 1 : 0.7));
      for (let j = 0; j < n; j++) { const c = j - (n - 1) / 2, ex = x + c * r * 2.9, ey = y - (n === 3 && j === 1 ? r * 1.3 : 0), a = -Math.sign(c) * 0.34; g.moveTo(ex + Math.cos(a) * r * 1.15, ey + Math.sin(a) * r * 1.15); g.ellipse(ex, ey, r * 1.15, r * open, a, 0, TAU); if (open > 0.3) ink.push([ex + lx * r * 0.3, ey + r * 0.16, r * 0.34, r * 0.62 * open]); }
    });
    g.fill(); g.fillStyle = C.ink; g.beginPath(); for (const [x, y, a, b] of ink) { g.moveTo(x + a, y); g.ellipse(x, y, a, b, 0, 0, TAU); } g.fill();
  }
  function buildWorld() {
    seed(53700); W = { sprites: [], past: memory() };
    W.bats = batSprites(C.ink, C.accent); W.moths = batSprites(C.ink, C.accent, C.hot); W.minis = miniCounts(false); W.dims = miniCounts(true); W.sprites.push(...W.bats, ...W.moths, ...W.minis, ...W.dims);
    L.sky = Stage.layer((g, v) => paintHall(g, v)); L.night = Stage.layer((g, v) => paintWell(g, v));
  }
  function world(g, t, s) {
    colour = true; const e = s.enraged, v = Stage.view;
    if (L.night.dirty && (e > 0 || s.hp < 0.7)) L.night.paint();
    if (e < 1) { lay(g, L.sky); court(g, t, s, v); flames(g, t, v); }
    if (e > 0) {                                                       // phase two arrives as a pie chart
      g.save(); if (e < 1) { g.beginPath(); g.moveTo(0, -206); g.arc(0, -206, 2200, -Math.PI / 2, -Math.PI / 2 + e * TAU); g.closePath(); g.clip(); } lay(g, L.night); crowd(g, t, s, v); g.restore();
      if (e < 1) { g.lineWidth = 9; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(0, -1100); g.lineTo(0, -206); const a = -Math.PI / 2 + e * TAU; g.lineTo(Math.cos(a) * 2200, -206 + Math.sin(a) * 2200); g.stroke(); }
    }
  }

  /* ================================================================ THE COUNT
     Two spaces. BODY hangs at scene 0,-206 and leans in from the left by `lean`; the collar lives there. The HEAD turns inside it by `turn`.
     A pose is plain numbers:
       x y lean turn size     top bot his lids (0 open .. 1 shut), slant (+ angry), pupil share of the eye, wince 1 both eyes become > <, .4 only one, cross 0..1 both look at his nose
       brow [up, slant] each  ears -1 flat .. 1 up, tug 0..1 he hangs on to the right one     wrinkle 0 '=' .. 1 '≠' on his forehead
       mouth w, l r corners (- up), top, open (his jaw drops like a drawer), fang length
       wing [left, right] how far each half of the collar swings out
       cloak 0..1 the hand that had the page has the cape instead and draws it across his face, hold [x, y] where to
       wrist elbow rot curl[index .. little] spread thumb size2: the other hand. over 1: it is drawn over the page
       zero radius of the nought spinning on his finger      sink, bats 0..1 (he leaves as two hundred and eleven of them)
       say what his calculator thinks, an index into WORDS, big2 how big
       empty 0..1 how much of him has left
       round two only, when he has become a fraction: gap between what is above the line and what is below, slip and tip: how the upper half sits on it */
  const WORDS = ['1', 'LOL', 'buSY', 'SOS', 'Err', 'LOSE', '0', 'BOSS', 'oh no', 'hELL', 'hELP', 'rudE'];
  const LORDS = { top: 'eyes', bot: 'eyes', slant: 'eyes', pupil: 'eyes', cross: 'eyes', lead: 'eyes', wince: 'flat', brow: 'brow', wrinkle: 'flat', mouth: 'mouth', lean: 'body', wing: 'cloth', ears: 'cloth', tug: 'hand', cloak: 'cape', hold: 'cape', slap: 'flat', wrist: 'hand', elbow: 'hand', rot: 'hand', curl: 'hand', spread: 'hand', thumb: 'hand', over: 'flat', zero: 'flat', sink: 'flat', bats: 'flat', grip: 'flat', still: 'flat', say: 'now', big2: 'hand', empty: 'flat', gap: 'body', slip: 'body', tip: 'body', look90: 'now' };
  const SEAT = {
    x: 10, y: -4, lean: 0.34, turn: 0.02, size: 1, top: [0.36, 0.28], bot: [0, 0], slant: 0.16, pupil: 0.3, cross: 0, wince: 0, lead: [0, 0, 0], brow: [[0, 0.1], [7, 0]], ears: 0, tug: 0, wrinkle: 0, mouth: { w: 58, l: -12, r: -20, top: 2, open: 18, fang: 1 }, wing: [0, 0], cloak: 0, slap: 0, hold: [120, -146],
    wrist: [196, -118], elbow: [248, 4], rot: 0.04, curl: [0, 0.94, 1, 1], spread: 0.6, thumb: 0.5, size2: 1, over: 0, zero: 0, sink: 0, bats: 0, grip: 0, still: 0, say: 0, big2: 0.86, empty: 0, gap: 34, slip: 0, tip: 0, look90: 0,
  };
  const lordWaits = score([
    /* one, two, three, four, five. on his fingers, and his watch agrees */
    [5.4, (u) => { const n = clamp(Math.floor(u / 0.62), 0, 5), k = u % 0.62, told = n > 4 && u > 3.6 && u < 5; return { curl: [0, 1, 2, 3].map((i) => (i < n - 1 ? 0 : 1)), thumb: n ? -0.8 : 0.6, spread: 0.9, say: 100 + n, wrist: [196, -118 - (k < 0.09 && n < 5 ? 5 : 0)], mouth: { w: 54, l: -10, r: -18, top: 2, open: n && n < 5 && k < 0.24 ? 26 : 14 }, lead: told ? [0.1, 0.8, 0.9] : [0, 0, 0], brow: told ? [[0, 0.1], [20, -0.1]] : [[0, 0.1], [7, 0]] }; }],
    /* what time is it. it is a number, that is what time it is */
    [3, (u) => { const up = u < 2.5; return { wrist: up ? [190, -112] : [196, -118], rot: up ? -0.4 : 0.04, curl: up ? [0.7, 0.8, 0.88, 0.94] : [0, 0.94, 1, 1], thumb: up ? 0.3 : 0.5, big2: up ? 1.1 : 0.86, say: up ? 101 + Math.floor(u * 2) : 0, lead: up ? [0.95, 0.35, 0.95] : [0, 0, 0], top: [0.42, 0.34], turn: 0.1, brow: [[6, 0], [4, 0.1]] }; }],
    [3.6, (u) => ({ look90: Stage.calm ? 0 : u })],                    // see turning()
  ]);
  const COUNT = {
    rest: SEAT, idle: (mt, t) => lordWaits(t, SEAT),
    /* to four decimal places. the thumb is the point */
    smug: (mt, t) => { const k = tick(t, 0.5); return {
      x: -4, y: -10, lean: 0.24, turn: -0.12 + (k.n % 2 ? 1 - k.e : k.e) * 0.05, top: [0.66, 0.58], bot: [0.1, 0.14], slant: -0.1, brow: [[8, -0.12], [20, -0.22]], ears: 0.4,
      mouth: { w: 46, l: -14, r: -28, top: 4, open: 11, fang: 0.8 }, wrist: [188, -88], elbow: [240, 0], rot: -0.18, curl: [0.02, 0, 0, 0.03], spread: 0.95, thumb: -0.72, wing: [0.05, 0.05], say: 1, big2: 0.86, gap: 30, tip: -0.03,
    }; },
    think: (mt, t) => { const k = tick(t, 0.3), n = k.n % 2; return {
      x: -10, lean: 0.4, turn: 0.1, top: [0.06, 0.34], bot: [0, 0.2], slant: 0.05, pupil: 0.24, lead: [-0.5, -0.95, 0.92], brow: [[19, -0.12], [-5, 0.18]], ears: -0.3,
      mouth: { w: 30, l: 2, r: -6, top: 4, open: n ? 8 : 4, fang: 0.5 }, wrist: [161, -93], elbow: [240, 0], rot: -0.75 + (n ? 0.06 : 0) * k.e, curl: [0, 0.94, 1, 1], spread: 0.3, thumb: 0.5, say: 2, big2: 0.8, gap: 40, tip: 0.06, slip: -6,
    }; },
    rattled: (mt, t) => ({
      x: -6 + Math.sin(t * 41) * 1.5, y: -16, lean: 0.08, turn: -0.06, size: 0.98, top: [-0.1, -0.1], slant: -0.2, pupil: 0.13, brow: [[26, -0.24], [30, -0.28]], ears: 1, wrinkle: 1,
      mouth: { w: 46, l: 10, r: 12, top: 0, open: 16, fang: 0.8 }, wing: [-0.16, -0.16], wrist: [198 + Math.sin(t * 37) * 3, -124], elbow: [244, -8], rot: 0.1, curl: [0, 0, 0, 0], spread: 1.2, thumb: -1.1, grip: 1, say: 3, big2: 0.86, gap: 60, tip: -0.05,
    }),
    /* eleven years of orthodontics, in one go. the fang is still on the end of it */
    hurt: (mt, t, s) => {
      const b = force(s), k = 1 - smooth(0.6, 1.25, mt) * 0.6, w = mt > 0.32 && !Stage.calm ? Math.sin(t * 36) : 0;
      return {
        x: 10 + 14 * b * k + w * 2, y: -10 + 6 * b, lean: 0.3 - 0.14 * b * k, turn: 0.1 + 0.2 * b * k + w * 0.014, size: 1 + 0.05 * b, wince: s.enraged > 0.42 ? 1 : 0.4, top: [1, -0.1], bot: [0, 0], pupil: 0.11, slant: 0, lead: [0.35, 0.7, 1], brow: [[-4, 0.36], [30 + 8 * b, -0.36]], ears: -1, wrinkle: 1,
        mouth: { w: 50 + 8 * b, l: 14, r: 4, top: -6, open: 34 + 26 * b + w * 2, fang: 1.1 }, wing: [0.04, -0.1], wrist: [206, -54 - 26 * b], elbow: [250, 14], rot: 0.55, curl: [0.4, 0.1, 0.36, 0.2], spread: 1.3, thumb: -1, grip: 1, say: 4, big2: 0.9,
        gap: 34 - 26 * b * (1 - smooth(0.1, 0.35, mt)) + w * 2, slip: 40 * b * k, tip: 0.12 * b * k,
      };
    },
    /* the watch has done the sum already */
    dread: (mt, t) => ({
      x: -4 + Math.sin(t * 39) * 1.4, y: 6, lean: 0.1, turn: 0.02, size: 0.98, top: [-0.12, -0.12], slant: -0.24, pupil: 0.13, brow: [[26, -0.3], [30, -0.34]], ears: -1, wrinkle: 1, mouth: { w: 26, l: 8, r: 8, top: 0, open: 4, fang: 0.4 },
      cloak: 1, hold: [44 + Math.sin(t * 39) * 1.4, -128], wing: [0.04, 0.04], wrist: [194 + Math.sin(t * 43) * 2, -92], elbow: [246, 10], rot: 0.1, curl: [0.8, 0.94, 1, 1], spread: 0.4, thumb: 0.6, grip: 1, say: 10, big2: 1.12, gap: 22,
    }),
    /* the cape goes up. every vampire practises this in a mirror that shows nothing */
    windup: (mt, t, s) => { const k = smooth(0, 0.7, mt), deep = F.beat(t, 5.2, 1.7, 0.16, 0.16), duck = Stage.view.side ? 0 : F.below(-212, s.enraged > 0.5 ? 226 : 204); return {      // duck: upright the window ends in the middle of his forehead. His mouth is behind the cape now, so there is room to go down until all of the skull is in it
      x: -8 + Math.sin(t * 39) * 1.2 * k, y: -6 + deep * 9 + duck, lean: 0.2, turn: 0.04, size: 1.05, top: [0.28 + deep * 0.12, 0.24 + deep * 0.12], slant: 0.3, pupil: 0.16, brow: [[-6 - deep * 4, 0.14], [-6 - deep * 4, 0.14]], ears: 0.8,
      mouth: { w: 60, l: -8, r: -10, top: 0, open: 22, fang: 1.2 }, cloak: 1, hold: [38, -116 - deep * 13 + duck * 0.86], wing: [0.1, 0.12], wrist: [166, -80], elbow: [246, 20], rot: -0.24, curl: [0, 0.96, 1, 1], spread: 0.2, thumb: 0.5, zero: mt < 0.32 ? 0 : 44 * outBack((mt - 0.32) / 0.2) + Math.sin(t * 9) * 3, grip: 1, say: 5, big2: 0.86, gap: 40 + deep * 10,
    }; },
    /* he throws the cape open, counts, and lets it roll. ZERO.leaves is when it goes */
    attack: (mt) => ({
      x: track(mt, [[0, -8], [0.2, -16, 1], [0.48, -22], [0.58, 30, 1], [0.76, 28], [1.2, 10]]), y: track(mt, [[0, -6], [0.07, 14], [0.2, -34, 1], [0.48, -42], [0.58, 26, 1], [0.76, 24], [1.2, -2]]), lean: track(mt, [[0, 0.2], [0.07, 0.24], [0.2, 0.02, 1], [0.48, -0.03], [0.58, 0.5, 1], [0.76, 0.49], [1.2, 0.36]]), turn: track(mt, [[0, 0.04], [0.2, -0.1, 1], [0.48, -0.14], [0.6, 0.1, 1], [1.2, 0.02]]), size: track(mt, [[0, 1.05], [0.48, 1], [0.6, 1.1, 1], [1.2, 1.01]]),
      top: [0, 0], slant: 0.26, pupil: 0.14, brow: [[2, 0.14], [2, 0.14]], ears: 1, cloak: track(mt, [[0.05, 1], [0.17, 0, 1]]), wing: track(mt, [[0.05, [0.1, 0.12]], [0.18, [0.34, 0.34], 1], [0.5, [0.28, 0.28]], [1.2, [0.1, 0.1]]]),
      mouth: { w: 60, l: 2, r: -2, top: -4, open: track(mt, [[0.06, 22], [0.2, 46, 1], [0.48, 52], [0.6, 66, 1], [1.2, 26]]), fang: 1.2 },
      wrist: track(mt, [[0, [166, -80]], [0.2, [150, -84], 1], [0.48, [140, -72]], [0.56, aim([126, -92], [98, -60], [84, -34]), 1], [0.74, aim([130, -96], [102, -64], [88, -38])], [1.0, [186, -128]], [1.2, [196, -118]]]), elbow: track(mt, [[0, [242, 6]], [0.2, [240, 4], 1], [0.48, [244, 4]], [0.56, aim([236, -128], [30, -8], [220, -4]), 1], [0.74, aim([236, -120], [34, -10], [222, -6])], [1.0, [242, -20]], [1.2, [248, 4]]]), rot: track(mt, [[0, -0.24], [0.2, -0.2, 1], [0.48, -0.12], [0.56, aim(3.5, 1.5, -1.6), 1], [0.74, aim(3.42, 1.44, -1.54)], [0.98, 0.3], [1.2, 0.04]]),
      curl: mt < 0.52 ? [0, 0.96, 1, 1] : mt < 0.8 ? [0, 0, 0, 0] : [0.5, 0.6, 0.7, 0.8], spread: 0.9, thumb: mt < 0.52 ? 0.5 : -0.7, over: mt > 0.52 && mt < 0.86 ? 1 : 0, zero: mt < 0.54 ? 44 + 34 * smooth(0.1, 0.44, mt) : 0, grip: 1, say: mt < 0.14 ? 103 : mt < 0.25 ? 102 : mt < 0.36 ? 101 : mt < 0.47 ? 100 : 6, big2: 0.86, gap: track(mt, [[0, 40], [0.2, 66, 1], [0.48, 74], [0.6, 20, 1], [1.2, 34]]), tip: track(mt, [[0, 0], [0.48, -0.1], [0.6, 0.12, 1], [1.2, 0]]),
    }),
    roar: (mt, t) => { const k = tick(t, 0.14, 0.05), n = k.n % 2; return {
      x: 0, y: -34 + (n ? 5 : 0), lean: 0.04, turn: -0.03 + (n ? 0.04 : -0.02), size: 1.02, top: [-0.06, -0.06], slant: 0.24, pupil: 0.11, brow: [[6, 0.16], [6, 0.16]], ears: 1,
      mouth: { w: 62, l: 0, r: 0, top: -12, open: 84 + (n ? 9 : 0), fang: 1.4 }, wing: [0.28, 0.28], wrist: [206, -112], elbow: [246, -6], rot: 0.22, curl: [0.3, 0.2, 0.22, 0.28], spread: 1.35, thumb: -0.95, grip: 1, slap: mt < 0.12 ? 1 : 0, say: 7, big2: 0.86, gap: 76 + (n ? 8 : 0), tip: n ? 0.03 : -0.03,
    }; },
    /* two hundred and eleven of him leave. one stays to see whether you were counting */
    dying: (mt) => { const out = smooth(0.42, 1.0, mt), n = clamp(Math.floor((mt - 0.1) / 0.1), 0, 5); return {
      x: 2, y: -12 + 14 * out, lean: 0.3 - 0.24 * out, turn: track(mt, [[0, 0], [0.3, -0.16], [0.9, -0.5]]), size: 1 - 0.3 * out, top: [-0.1, -0.1], slant: -0.3, pupil: 0.15, lead: [0.8, -0.2, smooth(0.1, 0.3, mt)], brow: [[22, -0.4], [26, -0.42]], ears: -1,
      mouth: { w: 34, l: 14, r: 10, top: 0, open: 14 + 8 * (n % 2), fang: 0.8 }, wing: [-0.1 * out, -0.1 * out], wrist: [198 + 20 * out, -112 + 230 * out], elbow: [244, 180 * out], rot: -0.06 + 0.4 * out, curl: [0, 1, 2, 3].map((i) => (i >= 4 - n ? 1 : 0)), spread: 0.8, thumb: n > 4 ? 0.8 : -0.7, sink: 420 * Math.pow(smooth(2.3, 4, mt), 1.4), bats: smooth(0.1, 1.7, mt), empty: out, grip: 1, still: 1, say: 8, big2: 0.86, gap: 34 * (1 - out),
    }; },
    /* nobody has struck him out since 1431. he looks at it. it goes through his nose. he has a hand on his heart, or where that would be */
    crossed: (mt) => { const j = track(mt, [[0, 0], [0.06, 1], [0.15, 0.6], [0.32, 0.25, 1]]); return {
      x: -12 + 34 * j, y: -26 + 26 * j, lean: 0.06 + 0.1 * j, turn: 0.02 + 0.14 * j, size: 1 + 0.02 * j, top: [-0.08, -0.08], bot: [0, 0], slant: -0.1, pupil: 0.24, cross: 1, brow: [[34, -0.34], [-4, 0.24]], ears: -1, wrinkle: 1,
      mouth: { w: 26, l: 7, r: 9, top: 6, open: 7, fang: 0.8 }, wing: [-0.12, -0.12], wrist: [170 + 10 * j, -32 + 8 * j], elbow: [250, -34], rot: -1.56, curl: [0.02, 0, 0, 0], spread: 1.05, thumb: -0.75, grip: 1, still: 1, say: 11, big2: 0.94, gap: 30, slip: 34, tip: 0.05,
    }; },
  };
  const COUNT_SPEED = { hurt: 0.05, dread: 0.17, attack: 0.05, rattled: 0.14, windup: 0.34, roar: 0.15, smug: 0.27, think: 0.27, dying: 0.07, crossed: 0.05, idle: 0.34 }, COUNT_SUDDEN = { hurt: 0, attack: 0, crossed: 0, dying: 0.2, dread: 0.25, rattled: 0.3, roar: 0.4 };

  function buildCount() {
    seed(50000); D = { pose: rig(COUNT, COUNT_SPEED, LORDS, COUNT_SUDDEN), look: F.gaze(300), sprites: [], swing: { load: hang(300, 34), wingL: hang(95, 8), wingR: hang(80, 7.4), earL: hang(210, 12), earR: hang(190, 11), tie: hang(130, 8), jaw: hang(520, 27), spin: hang(1100, 50), slap: hang(900, 42), watch: hang(170, 10), cape: [[520, 36], [460, 31], [360, 25], [270, 20], [210, 17], [170, 15]].map(([a, b]) => hang(a, b)) } };
    const E = { rough: 0.5, step: 6 };
    // the collar. it is taller than he is
    D.wingL = form('-10,236! -150,176! -240,-30! -206,-300! -118,-120! -84,30! -52,150!', { w: [5, 9], rough: 0.8, step: 8 });
    D.wingR = form('10,236! 160,170! 262,-40! 236,-268! 128,-118! 92,30! 56,150!', { w: [5, 9], rough: 0.8, step: 8 });
    D.wingLSh = all(['-206,-318! -104,-126! -70,30! -10,206! -96,170! -128,30! -160,-90!', '-150,176! -240,-30! -206,-300! -214,-60! -168,60! -96,190!'], blot, E);
    D.wingRSh = all(['236,-286! 114,-124! 78,30! 10,206! 100,176! 142,30! 182,-90!', '176,120! 200,-20! 244,-180! 262,-40! 160,170! 60,210!'], blot, E);
    D.wingFe = [feather('-196,-292 -166,-96 -134,24 -98,166', { n: 17, len: [8, 34], w: 7, dir: Math.PI, flat: 1 }), feather('232,-276 184,-92 145,26 102,172', { n: 17, len: [8, 34], w: 7, dir: -0.1, flat: 1 })]; D.wingHi = [all(['-212,-286,1 -208,-120,7 -172,40,1', '-198,-180,.6 -188,-70,3 -160,40,.6'], brush, { rough: 1, dry: 0.3, step: 16 }), all(['240,-252,1 226,-96,8 176,70,1', '222,-170,.6 206,-70,3 168,44,.6'], brush, { rough: 1, dry: 0.3, step: 16 })];
    D.folds = all(['-196,128,1 -300,178,5 -470,214,1', '-170,150,1 -250,236,6 -330,330,2', '-130,170,1 -180,270,6 -210,360,2', '190,170,1 232,250,5 262,350,2'], brush, { rough: 1, dry: 0.35, step: 18 });
    D.wingLn = all(['-196,-240,1 -176,-60,4 -120,110,1', '224,-220,1 212,-80,4 150,90,1'], brush, E);
    // the head is a problem in solid geometry
    D.head = form('-34,-196! 38,-196! 74,-164! 90,-92! 84,-22! 100,26! 80,76! 46,140! 22,176! -20,176! -48,138! -84,74! -102,24! -86,-22! -90,-92! -72,-162!', { w: [2.6, 6.5], rough: 0.5, step: 6 });
    D.headSh = blot('26,-200! 60,-100! 30,-58! 74,-24! 62,34! 74,44! 46,86! 40,118! 14,146! 20,190! 130,190! 130,-200!', E);
    D.headDk = all(['-84,74! -98,30! -60,58! -44,104! -48,138!', '78,-86! 82,-24! 98,26! 78,74! 72,66! 88,24! 72,-22!', '44,138! 22,174! 4,174! 30,142!'], blot, E);
    D.headHi = all(['-84,-26! -76,-90! -66,-92! -72,-24! -86,20! -96,22!', '-60,57! -50,60! -34,106! -40,140! -49,140! -43,104!'], blot, E);
    D.comb = merge(feather('62,-104 32,-58 50,-42', { n: 9, len: [8, 24], w: 6, dir: Math.PI, flat: 1 }), feather('74,-22 61,34 73,45 46,86 40,118 16,146', { n: 20, len: [5, 24], w: 5, dir: Math.PI - 0.25, flat: 1 }), feather('-100,30 -62,58 -46,104', { n: 10, len: [6, 18], w: 4, dir: 0.1, flat: 1 }));
    D.cap = blot('-94,-22! -78,-96! -58,-130! -18,-140! 2,-84! 24,-142! 60,-128! 80,-96! 90,-22! 112,-60! 100,-180! 60,-214! -60,-214! -100,-180! -110,-60!', E);
    D.shine = all(['-60,-138,0.6 -66,-168,9 -46,-190,1', '-48,-146,.6 -50,-170,4 -36,-191,.6', '32,-192,0.6 42,-172,6 36,-148,0.6', '50,-182,.6 56,-166,3 50,-146,.6', '-16,-150,.6 -12,-172,4 -18,-192,.6'], brush, { rough: 0.7, dry: 0.25 });
    // phase two burns the whole dark side of the solid black
    D.burn = all(['10,-204! 26,-110! 16,-66! 30,-30! 6,-16! 24,40! 20,60! 130,60! 130,-204!', '26,36! 2,60! 16,96! -6,122! 4,150! -12,190! 130,190! 130,36!'], blot, E);
    D.burnFe = feather('27,-112 17,-66 31,-30 7,-16 25,40 3,60 17,96 -5,122 5,150', { n: 28, len: [5, 26], w: 6, dir: Math.PI, flat: 1 });
    D.rim = all(['-88,-90,1 -84,-24,4 -100,24,5 -82,74,4 -46,138,3 -22,172,1', '78,-86,1 82,-24,3 98,26,4 78,74,3 44,138,1'], (s) => brush(s.replace(/(\S+)/g, '$1!'), { rough: 0.4 }));
    D.earL = form('4,-26! -84,-104! -58,-12! -6,42!', { w: [2.6, 6], rough: 0.5 }); D.earLSh = blot('-8,-10! -64,-78! -44,-14! -10,26!', E);
    D.earR = form('-4,-26! 80,-114! 58,-14! 6,42!', { w: [2.6, 6], rough: 0.5 }); D.earRSh = blot('-2,-8! 76,-108! 54,-14! 8,42!', E);
    D.socket = all(['-14,-26! -84,-44! -88,4! -62,34! -26,24!', '12,-26! 84,-48! 90,2! 62,36! 24,24!'], blot, E);
    D.nose = form('-8,-18! 9,-18! 32,70! 13,85! -21,77!', { w: [2, 5], shade: 0.5, rough: 0.4 }); D.noseSh = blot('4,-20! 13,72! 8,88! 40,84! 14,-20!', E); D.noseHole = blot('0,34! 9,64! -10,62!', { rough: 0.3 });       // a set square, hole and all
    D.shirt = form('-60,150! 60,150! 110,330! -110,330!', { w: [3, 6], rough: 0.6 }); D.tie = form('0,198! -58,172! -46,204! -56,240! 0,218! 52,244! 46,206! 60,174!', { w: [2.4, 5], rough: 0.4 }); D.knot = form('-9,196! 9,196! 9,222! -9,222!', { w: [2, 3.4], rough: 0.4 });
    D.watch = F.sprite((g) => {
      form('-46,-36! 46,-36! 46,36! -46,36!', { w: [2.4, 6], rough: 0.4 }).draw(g, C.accent, C.ink); g.fillStyle = C.ink; g.fillRect(-39, -29, 78, 34);
      for (let i = 0; i < 10; i++) { g.fillStyle = i === 9 ? C.deep : C.ink; g.fillRect(-38 + (i % 5) * 16, 11 + ((i / 5) | 0) * 12, 12, 8); }
    }, [-54, -44, 56, 46], { still: true, zoom: 1.2 });
    D.tiny = tinyFace(C.hot, C.ink); D.sprites.push(D.watch, D.tiny); D.claw = hold(D.sprites);
    // his skull is a solid. as long as his jaw is shut it is one picture, and what is over the line always is
    const flat = (x, y, o) => { o[0] = x; o[1] = y; }; D.solid = [0, 1].map((two) => print(D.sprites, (g) => { solid(g, flat, two, two); D.socket.fill(g, C.ink); }, [-112, -208, 112, 186], 1.06));
    D.ears = [[D.earL, D.earLSh, C.deep, [-94, -114, 12, 52]], [D.earR, D.earRSh, C.ink, [-12, -124, 90, 52]]].map(([f, sh, c, box]) => print(D.sprites, (g) => { f.draw(g, C.hot, C.ink); sh.fill(g, c); }, box, 1.06));
    D.beak = [0, 1].map((hole) => print(D.sprites, (g) => { D.nose.draw(g, C.hot, C.ink); D.nose.within(g, () => D.noseSh.fill(g, C.ink)); if (hole) D.noseHole.fill(g, C.ink); }, [-30, -28, 42, 94], 1.06));
    D.front = print(D.sprites, (g) => D.shirt.draw(g, C.pale, C.ink), [-124, 140, 124, 344]); D.ties = [C.accent, C.hot].map((c) => print(D.sprites, (g) => { D.tie.draw(g, c, C.ink); D.knot.draw(g, c, C.ink); }, [-70, 164, 72, 254]));
  }
  function orb(g, x, y, r, look, pupil, top, bot, ang) {               // the lid is a straight edge, so only what is under it gets painted
    dot(g, x, y, r + 3, r + 3, C.ink); if (top > 0.97) { line(g, [[x - r, y + 4, 1], [x, y + 7, 3.4], [x + r, y + 4, 1]], C.hot); return; }
    const h = y - r + 2 * r * top, d = ang * r, lid = (k) => [x + k * r * 1.3, h + d * k], e = (q) => Math.max(q, 0);
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.beginPath(); for (const q of [lid(-1), lid(1), [x + r * 1.3, y + r - 2 * r * e(bot)], [x - r * 1.3, y + r - 2 * r * e(bot)]]) g.lineTo(q[0], q[1]); g.closePath(); g.clip();
    g.fillStyle = C.accent; g.fillRect(x - r, y - r, r * 2, r * 2); shape(g, [[x - r, y - r], [x + r * 0.1, y - r], [x - r * 0.7, y + r * 0.6], [x - r, y + r * 0.6]], C.pale);
    const m = r * 0.62, px = x + look.x * m, py = y + look.y * m, q = Math.max(2.4, r * pupil); dot(g, px, py, q, q, C.ink); if (q > 5) dot(g, px - q * 0.32, py - q * 0.36, q * 0.28, q * 0.28, C.pale);
    g.restore();
  }
  /* division by zero */
  function infinity(g, t, x, y, w, open, look, cross) {
    const path = () => { g.beginPath(); for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU, d = 1 + Math.sin(a) * Math.sin(a); g.lineTo(x + w * Math.cos(a) / d, y + w * 1.12 * open * Math.sin(a) * Math.cos(a) / d); } g.closePath(); };
    g.lineJoin = 'round'; path(); g.lineWidth = 34; g.strokeStyle = C.ink; g.stroke(); path(); g.lineWidth = 19; g.strokeStyle = C.accent; g.stroke(); path(); g.lineWidth = 4; g.strokeStyle = C.pale; g.stroke();
    if (cross < 0.5) for (const o of [0, Math.PI]) { const a = t * 2.6 + o, d = 1 + Math.sin(a) * Math.sin(a); dot(g, x + w * Math.cos(a) / d, y + w * 1.12 * open * Math.sin(a) * Math.cos(a) / d, 8.4, 8.4, C.ink); }
    for (const s of [-1, 1]) dot(g, x + s * w * lerp(0.62, 0.36, cross) + look.x * 9 * (1 - cross), y + lerp(look.y * 6, 7, cross) * open, 5.4, 5.4 * open, C.accent);
  }
  /* straight lips, teeth marked off like a ruler, and an orthodontist who believed in him */
  function grin(g, m, back) {
    const w = m.w, low = m.top + m.open, P = [[-w, m.l], [-w * 0.5, m.top], [w * 0.5, m.top], [w, m.r], [w * 0.62, low], [-w * 0.62, low]], path = () => { g.beginPath(); P.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); };
    path(); g.lineJoin = 'miter'; g.miterLimit = 5; if (back !== C.ink) { g.lineWidth = 15; g.strokeStyle = C.hot; g.stroke(); } g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); g.fillStyle = back; g.fill();
    const up = (x) => { const a = x < -w * 0.5 ? [P[0], P[1]] : x > w * 0.5 ? [P[2], P[3]] : [P[1], P[2]]; return lerp(a[0][1], a[1][1], clamp((x - a[0][0]) / (a[1][0] - a[0][0]))); };
    if (m.open > 5) {
      g.save(); path(); g.clip(); const n = 8, b = w * 2 / n, h = Math.min(15, m.open * 0.66) + 2; g.fillStyle = C.pale; g.beginPath();
      for (let i = 0; i < n; i++) { const x = -w + b * i; g.moveTo(x + 1.3, up(x) - 3); g.lineTo(x + b - 1.3, up(x + b) - 3); g.lineTo(x + b - 1.3, up(x + b) + h); g.lineTo(x + 1.3, up(x) + h); }
      if (m.open > 24) for (let i = 1; i < n - 1; i++) { const x = -w + b * i; g.rect(x + 1.4, low - 11, b - 2.8, 14); }
      g.fill();
      if (m.open > 60) shape(g, [[-w * 0.4, low - 14], [-w * 0.2, low - 28], [w * 0.24, low - 28], [w * 0.42, low - 14]], C.deep);
      g.lineWidth = 2; g.strokeStyle = C.ink; g.beginPath(); for (let i = 0; i <= 12; i++) { const x = -w + w * 2 * i / 12; g.lineTo(x, up(x) + h * 0.42); } g.stroke(); g.fillStyle = C.ink; for (let i = 0; i < n; i++) { const x = -w + b * (i + 0.5); g.fillRect(x - 2.6, up(x) + h * 0.42 - 2.8, 5.2, 5.6); }
      g.restore();
    }
    if (m.fang > 0) for (const s of [-1, 1]) { const x = s * w * 0.6, y = up(x) - 1, l = 28 * m.fang; shape(g, [[x - 11.5, y - 3], [x + 11.5, y - 3], [x + s * 2, y + l + 8]], C.ink); shape(g, [[x - 7.4, y], [x + 7.4, y], [x + s * 2, y + l]], C.pale); }
  }

  /* a flat piece of him: heavier below and to the right */
  function facet(g, P, fill, ink, e = 4.6) { const path = () => { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); }; g.save(); g.translate(e * 0.26, e * 0.38); g.lineJoin = 'miter'; g.miterLimit = 3; g.lineWidth = e * 1.8; g.strokeStyle = g.fillStyle = ink; path(); g.stroke(); g.fill(); g.restore(); path(); g.fillStyle = fill; g.fill(); }
  /* his left hand: four fingers and a thumb. rot 0 points up. He wears the calculator the way one wears a watch, so what we see is always the back of the hand: the thumb is on the right and comes from behind,
     and what is folded shows only its knuckle. worked out in the caller's space so the light never turns with it */
  const ROOT = [[-31, -58], [-10, -67], [12, -66], [32, -54]], LONG = [60, 68, 63, 48], WIDE = [21, 22, 21, 18.5];
  function spider(g, h, skin) {
    const c = Math.cos(h.rot), d = Math.sin(h.rot), s = h.s, T = (x, y) => [h.x + (-x * c - y * d) * s, h.y + (-x * d + y * c) * s], ink = skin.ink;
    if (h.thumb < 0.1) {
      const a = h.thumb, j = [-24 + Math.sin(a) * 34, -26 - Math.cos(a) * 34], J = T(...j), E = T(j[0] + Math.sin(a + 0.4) * 26, j[1] - Math.cos(a + 0.4) * 26), dx = E[0] - J[0], dy = E[1] - J[1], l = Math.hypot(dx, dy) || 1;
      point(g, E[0], E[1], dx / l, dy / l, 16 * s, 21 * s, skin); rod(g, [T(-20, -18), J, E], [23 * s, 21 * s, 17 * s], skin.fill, ink);
    }
    for (let i = 3; i >= 0; i--) {
      const u = clamp(h.curl[i]), a = h.spread * (i - 1.5) * 0.2, B = ROOT[i], sx = Math.sin(a), sy = -Math.cos(a), w = WIDE[i] * s, p0 = T(B[0], B[1] + 8);
      if (u >= 0.5) { rod(g, [p0, T(B[0] + sx * 16, B[1] + sy * 16)], [w * 1.08, w * 1.02], skin.fill, ink); continue; }
      const t1 = u * 1.3, t2 = t1 + u * 1.75, l1 = LONG[i] * Math.cos(t1), l2 = (LONG[i] - 6) * Math.cos(t2), p1 = T(B[0] + sx * l1, B[1] + sy * l1), p2 = T(B[0] + sx * (l1 + l2), B[1] + sy * (l1 + l2)), dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1;
      point(g, p2[0], p2[1], dx / l, dy / l, w * 0.86, 27 * s, skin); rod(g, [p0, p1, p2], [w, w * 1.04, w * 0.86], skin.fill, ink);
    }
    const palm = [[-15, 6], [-27, -22], [-44, -56], [-26, -73], [0, -78], [26, -72], [43, -54], [32, -18], [15, 6]].map((p) => T(p[0], p[1])); facet(g, palm, skin.fill, ink, 4.4 * s);
    const m = T(0, -36), q = [m[0] + 22, m[1] + 18]; g.save(); g.beginPath(); palm.forEach((p) => g.lineTo(m[0] + (p[0] - m[0]) * 1.04, m[1] + (p[1] - m[1]) * 1.04)); g.clip(); shape(g, [[q[0] - 90, q[1] + 66], [q[0] - 6, q[1] + 2], [q[0] + 4, q[1] - 20], [q[0] + 90, q[1] - 74], [q[0] + 120, q[1] + 120]], ink); g.restore();
    for (const x of [-20, 1, 22]) { const a = T(x, -64), b = T(x * 0.76, -44), e = T(x * 0.54, -20); line(g, [[a[0], a[1], 4.6 * s], [b[0], b[1], 2.8 * s], [e[0], e[1], 0.3]], ink); }
  }
  /* the hand that has hold of an edge, of the page or of his cape, the way a hand comes out from under the lid of a coffin: four long fingers over it, everything else behind them.
     0,0 is on the edge. part 1 the back of it, 2 the fingers. o: tap(i) lifts a finger, dig, off 0..1 lets go, shadow 0..1 on the paper */
  const CLAW = [[-46, -30, -54, -7, -52, 10], [-20, -46, -25, -11, -23, 23], [7, -50, 7, -13, 8, 28], [33, -42, 38, -10, 39, 20]], CLAWBACK = [[-112, -56], [-98, -84], [-72, -86], [-34, -70], [-2, -68], [28, -60], [48, -42], [52, -18], [-52, -14], [-74, -32], [-104, -40]];
  function claw(g, skin, o, part = 3) {
    const off = o.off || 0, Q = CLAW.map((c, i) => { const k = (o.tap ? o.tap(i) : 0) + off, dig = (o.dig || 0) * 4; return [[c[0], c[1] - k * 3], [c[2], c[3] - k * 12 - off * 10], [c[4], c[5] + dig - k * 17 - off * 26]]; });
    if (part & 1) {
      facet(g, CLAWBACK, skin.fill, skin.ink, 5); shape(g, [[-109, -56], [-97, -78], [-72, -80], [-36, -66], [-42, -61], [-72, -73], [-92, -70], [-103, -53]], C.pale);
      for (let i = 0; i < 3; i++) { const a = CLAW[i], b = CLAW[i + 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; shape(g, [[x - 7, y + 26], [x - 5, y + 2], [x - 20 + i * 1.5, y - 17 + i], [x + 1, y - 3], [x + 8, y + 26]], skin.ink); }
    }
    if (part & 2) {
      shape(g, [[-58, -24], [50, -28], [54, 2], [-56, 2]], skin.ink); if (o.shadow > 0.02) { g.save(); g.beginPath(); g.rect(-100, 0, 220, 70); g.clip(); g.fillStyle = skin.ink; for (const q of CLAW) { const x = q[4] + 9, y = (q[5] + 15) * o.shadow; g.beginPath(); g.moveTo(q[2] - 9, -9); g.lineTo(q[2] + 23, -9); g.lineTo(x + 11, y - 8); g.lineTo(x + 2, y + 5); g.lineTo(x - 12, y - 6); g.closePath(); g.fill(); } g.fillRect(-58, 0, 108, 6 * o.shadow); g.restore(); }
      Q.forEach((q) => { const dx = q[2][0] - q[1][0], dy = q[2][1] - q[1][1], l = Math.hypot(dx, dy) || 1, flat = dy < 4; point(g, q[2][0], q[2][1], flat ? 0.1 : dx / l, flat ? 0.99 : dy / l, 18, 21, skin); rod(g, q, [21, 23, 18.5], skin.fill, skin.ink, { e: 3.6, waist: 0.9 }); });
    }
  }
  /* a nought the way it stands on a shirt: tall, corners cut, open in the middle. rx, ry half of it, w how fat, e its outline */
  const cutout = (g, x, y, a, b, c, flip) => { const P = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]]; if (flip) P.reverse(); P.forEach((p, i) => (i ? g.lineTo(x + p[0], y + p[1]) : g.moveTo(x + p[0], y + p[1]))); g.closePath(); };
  function nought(g, x, y, rx, ry, w, e, fill = C.hot) {
    if (rx < 2) return; const c = rx * 0.5, i = c * 0.62; g.fillStyle = C.ink; g.beginPath(); cutout(g, x + e * 0.25, y + e * 0.4, rx + e, ry + e, c + e * 0.4); cutout(g, x + e * 0.25, y + e * 0.4, rx - w - e * 0.6, ry - w - e * 0.6, i, true); g.fill();
    g.fillStyle = fill; g.beginPath(); cutout(g, x, y, rx, ry, c); cutout(g, x, y, rx - w, ry - w, i, true); g.fill();
    if (w > 5) { const k = w * 0.22; shape(g, [[x - rx + k, y + ry * 0.3], [x - rx + k, y - ry + c], [x - rx + c, y - ry + k], [x + rx * 0.2, y - ry + k], [x + rx * 0.2, y - ry + k * 2], [x - rx + c + k * 0.4, y - ry + k * 2], [x - rx + k * 2, y - ry + c + k * 0.4], [x - rx + k * 2, y + ry * 0.3]], C.pale); }
  }
  /* the lower end of it once more, for what goes in behind it */
  function nether(g, x, y, rx, ry, w, e, fill) {
    const c = rx * 0.5, half = (o, m, z, dx, dy) => { const a = rx + o, b = ry + o, k = c + o * 0.4, p = rx - w - m, q = ry - w - m, i = c * 0.62; return [[-a, z], [-a, b - k], [-a + k, b], [a - k, b], [a, b - k], [a, z], [p, z], [p, q - i], [p - i, q], [-p + i, q], [-p, q - i], [-p, z]].map((n) => [x + n[0] + dx, y + n[1] + dy]); };
    shape(g, half(e, e * 0.6, ry * 0.4 + 3, e * 0.25, e * 0.4), C.ink); shape(g, half(0, 0, ry * 0.4, 0, 0), fill);
  }

  /* the unsettling idle: his head turns to ninety, fifteen degrees at a time, and his eyes stay where they were. In round two only what is above the line turns, and infinity becomes an eight */
  function turning(u, s, t) {
    let a = 0; if (u > 0 && u < 3.2 && s.mood === 'idle' && !s.calm) { const S = 0.17, n = Math.min(6, Math.floor(u / S)); a = (n < 6 ? n + 1 - Math.pow(1 - clamp((u - n * S) / 0.07), 3) : 6) / 6; }
    a = D.swing.spin(a, t); return { a: a * Math.PI / 2, k: clamp(a * 1.5), n: Math.round(a * 6) };       // somebody interrupts him: it comes back round like a door
  }
  /* what the page is doing to him, on top of whatever he was doing. His watch has been counting along */
  /* we see the back of his hand, so the finger that has to stay in the picture is the first one, and the thumb: how far out they reach, as spider draws them */
  const outmost = (p) => { const k = 138 * clamp((1 - p.curl[0]) * 1.2), a = p.spread * 0.3; return Math.max(8 + (31 + Math.sin(a) * k) * Math.cos(p.rot) + (58 + Math.cos(a) * k) * Math.sin(p.rot), 70 * smooth(0.3, -0.5, p.thumb)) * p.size2; };
  const lordNow = (s, t) => { const p = narrow(lordFeels(s, t), 'wrist', 'elbow'), c = Math.cos(p.rot); return c > 0 ? F.shown(p, 'wrist', 'elbow', outmost(p) * smooth(0, 0.5, c)) : p; };
  function lordFeels(s, t) {
    const p = shift(follow(D.pose(s, t), s), t, 3.6, 0.009), n = nerves(t, D.swing.load(NERVY[s.mood] ? s.load || 0 : 0, t)); p.nerve = n; if (n.k < 0.02) return p;
    const over = (o, k) => { if (k > 0.001) for (const key in o) p[key] = mix(p[key], o[key], k); }, shake = s.calm ? 0 : Math.sin(t * 37) * n.away;
    over({ lead: [0.1, 1, 1] }, n.look); over({ mouth: { w: 58, l: -17, r: -19, top: 2, open: 17, fang: 1 }, brow: [[14, -0.2], [18, -0.24]], pupil: 0.19, ears: -0.4, top: [0.1, 0.1], bot: [0, 0], slant: -0.04, tip: 0, slip: 0 }, n.stiff);
    if (n.stiff > 0.4) p.look90 = 0;
    over({ x: -26, y: -14, lean: 0.06, turn: -0.12 + shake * 0.006, top: [-0.06, -0.06], pupil: 0.13, brow: [[26, -0.3], [28, -0.32]], ears: -0.7, tug: 1, wrist: [206 + shake, -116], elbow: [246, -6], rot: -0.24, curl: [0.84, 0.9, 0.95, 1], thumb: 0.62, zero: 0, big2: 1.02, gap: 50, slip: -16, tip: -0.09 }, n.away);
    return p;
  }
  const onBody = (p, lean, x, y) => { const c = Math.cos(lean), d = Math.sin(lean); return [p.x + x * c - y * d, -206 + p.y + x * d + y * c]; };
  /* where the hand is that belongs to the page. c 0: on the corner, or let go and drawn back behind it. c 1: up at the cape's edge */
  function lordGrip(s, t, p, lean) {
    const c = p.cloak, q = { x: holdX(120) }, off = clamp(Math.max(s.lift || 0, smooth(40, 330, p.sink))) * (1 - clamp(c * 3)), a = smooth(0, 0.36, off), b = smooth(0.24, 1, off), up = D.swing.slap(p.slap, t), home = [q.x - 24 * b, edgeY(q.x) + (Stage.view.side ? 8 : 0) - 32 * a + (Stage.view.side ? 176 : 140) * b - 26 * up], H = c ? swing(home, p.hold, c, 0.22) : home, k = clamp(c), rot = -0.1 * a - 0.34 * b - 0.08 * k, wx = lerp(Stage.view.side ? -100 : -85, -60, k), wy = lerp(-52, 58, k), x = Math.cos(rot), y = Math.sin(rot);
    const w = [H[0] + wx * x - wy * y, H[1] + wx * y + wy * x]; return { x: H[0], y: H[1], rot, z: 0.94, off: Math.max(a, up * 0.5, Math.sin(Math.PI * clamp(c * 1.25)) * 0.8), away: off, behind: b > 0.02, c, wrist: w, elbow: mix(Stage.view.side ? [w[0] - 78, w[1] - 74 + b * 40] : [w[0] - 32, w[1] - 78 + b * 40], [w[0] - 130, w[1] + 60], k), shoulder: onBody(p, lean, -128, 150) };
  }
  const SLEEVE = () => ({ ink: C.ink, edge: 5 });       // black in front of black: a cuff and a hand are enough
  const LIT = () => (Stage.view.side ? { ink: C.ink, edge: 5, rim: C.deep, line: 6 } : SLEEVE());      // across one sees the whole arm, and without light on it the hand would come out of nowhere
  /* the line he is divided by. head space */
  const CUT = 44, SKULL = [[-88, -92], [-70, -160], [-33, -193], [37, -193], [72, -162], [87, -92], [81, -22], [97, 26], [77, 75], [44, 138], [21, 173], [-20, 173]];       // all round his dark side, over the top and down to the chin
  /* his skull, all of it that is not a hole. burn: half of him is dark */
  function solid(g, jaw, two, burn) {
    D.head.draw(g, C.hot, C.ink, jaw);
    D.head.within(g, () => { D.headDk.fill(g, C.deep, jaw); D.headHi.fill(g, C.pale, jaw); D.headSh.fill(g, C.ink, jaw); D.headDk.fill(g, C.deep, jaw); if (burn) { D.burn.fill(g, C.ink, jaw); D.burnFe.fill(g, C.ink, jaw); } else D.comb.fill(g, C.ink, jaw); D.cap.fill(g, C.ink); }, jaw);
    if (two) { D.rim.fill(g, C.hot, jaw); line(g, SKULL.map(([x, y]) => { const o = []; jaw(x, y, o); return [o[0], o[1], 3.4, 1]; }), C.hot); } else D.shine.fill(g, C.hot);
  }
  function boss(g, t, s) {
    const p = lordNow(s, t), e = s.enraged, two = e > 0.5, cut = smooth(0.52, 0.7, e), jig = s.calm ? 0 : 1, blow = s.hurt * s.hurt, still = p.still > 0.5 || p.bats > 0, W4 = D.swing;
    const q = tick(t, 0.6), sway = still ? 0 : lerp(F.hash(q.n), F.hash(q.n + 1), q.e) * 0.035, nod = still ? 0 : lerp(F.hash(q.n * 3), F.hash(q.n * 3 + 3), q.e) * 4, big = turning(p.look90, s, t), quiet = 1 - big.k, breath = still ? 0 : Math.sin(t * 1.2);
    const lean = p.lean + sway * 0.5 * quiet, turn = p.turn + sway * quiet + big.a * (1 - cut) + noise1(t * 34, 2) * blow * 0.12 * jig, G = lordGrip(s, t, p, lean);
    g.save(); g.translate(0, p.sink); if (blow) g.translate(noise1(t * 40, 6) * 13 * blow * jig, -8 * blow);
    g.save(); g.translate(p.x, -206 + p.y); g.rotate(lean);

    if (W) W.past.put(p.cloak, t);
    // ---- cape, collar, and whoever is inside it. The collar comes after him, a little late
    shape(g, [...(s.wide ? [[-1700, -161]] : []), [-620, s.wide ? 40 : 190], [-190, 120], [0, 176], [176, 148], [360, 330], [300, 720], [s.wide ? -1840 : -760, 720]], C.ink);
    const drag = lean + p.x * 0.004, lag = [W4.wingL(drag, t) - drag, W4.wingR(drag, t) - drag], open = [p.wing[0] + e * 0.16 + breath * 0.008 + s.beat * 0.02, p.wing[1] + e * 0.1 - breath * 0.008 + s.beat * 0.02];
    for (const [f, sh, a, side] of [[D.wingL, D.wingLSh, lag[0] * 0.8 - open[0], -1], [D.wingR, D.wingRSh, lag[1] * 0.8 + open[1], 1]]) {
      g.save(); g.translate(0, 190); g.rotate(a); g.translate(0, -190);
      const hem = (x, y, o) => { const k = clamp((120 - y) / 400); o[0] = x + Math.sin(t * 1.7 + y * 0.02) * 5 * k * side; o[1] = y + Math.cos(t * 1.3 + side) * 5 * k; };
      f.draw(g, C.deep, C.ink, hem); f.within(g, () => { const i = side < 0 ? 0 : 1; D.wingHi[i].fill(g, LIT_RED, hem); sh.fill(g, C.ink, hem); D.wingFe[i].fill(g, C.ink, hem); }, hem);
      g.restore();
    }
    D.wingLn.fill(g, C.ink); D.folds.fill(g, DIM.step);
    if (big.k > 0.02 && !two) arcMark(g, big);
    D.front.draw(g); shape(g, [[-150, 222], [-96, 236], [-6, 318], [10, 318], [104, 234], [160, 222], [300, 420], [-300, 420]], C.ink); at(g, 0, 206, (W4.tie(turn, t) - turn) * 0.9, 1, () => { g.translate(0, -206); D.ties[two ? 1 : 0].draw(g); });

    // ---- head
    const drop = W4.jaw(Math.max(0, p.mouth.open - 18) * 0.86, t) + (s.talk > 0.05 ? s.talk * 16 * (Math.floor(t * 11) % 2) : 0), m = { ...p.mouth, open: p.mouth.open + (drop - Math.max(0, p.mouth.open - 18) * 0.86) }; if (big.k) { m.w = lerp(m.w, 70, big.k); m.l = lerp(m.l, -34, big.k); m.r = lerp(m.r, -34, big.k); }
    const z = p.size * (1 + big.k * 0.05), gap = p.gap * cut * (1 + s.beat * 0.12) + breath * 1.6 * cut, low = [p.slip * -0.36 * cut, gap * 0.4], high = [p.slip * 0.64 * cut + sway * 90 * cut * quiet - big.k * 20 * cut, gap * -0.6 + big.k * 56 * cut, p.tip * cut + (big.a + sway * 0.9 * quiet) * cut];
    if (p.empty < 0.96) {
      g.save(); g.rotate(turn); g.scale(z * (1 - p.empty * 0.6), z * (1 - p.empty)); g.translate(0, nod * quiet);
      const jaw = (x, y, o) => { o[0] = x * (1 - 0.0006 * drop * clamp((y - 90) / 40)); o[1] = y + drop * clamp((y - 92) / 40); };
      const see = D.look(s, t, p.x, -206), a = -(lean + turn), lx = lerp(lerp(see.x, p.lead[0], p.lead[2]), 0, big.k), ly = lerp(lerp(see.y, p.lead[1], p.lead[2]), 0.34, big.k), look = { x: lx * Math.cos(a) - ly * Math.sin(a), y: lx * Math.sin(a) + ly * Math.cos(a) };
      const shut = big.k > 0.05 || p.cross > 0.1 || s.mood === 'dread' || s.mood === 'hurt' ? 0 : Math.max(F.blink(t, 4.7) * (still ? 0 : 1), p.wink, blow > 0.4 && s.mood !== 'dying' ? 0.8 : 0), twitch = (F.beat(t, 5.3, 0.3) + F.beat(t, 7.9, 0.24)) * 0.16 * (still ? 0 : 1);
      /* part 0: all of him. 1: what is under the line. 2: what is over it. When that half lies on its side the lower ear folds away behind the head, or it hangs over his teeth */
      const skull = (part) => {
        if (part !== 1) for (const [d, ear, w] of [[-1, D.ears[0], W4.earL(turn + high[2], t) - turn - high[2]], [1, D.ears[1], W4.earR(turn + high[2], t) - turn - high[2]]]) {
          let r = d * (p.ears * -0.3 + (d > 0 ? twitch : 0)) + w * 0.9 - (two && d > 0 ? 1.05 * big.k : 0), k = 1; if (d > 0 && p.tug > 0.02) { const c = Math.cos(p.rot), n = Math.sin(p.rot), fx = p.wrist[0] + n * 76 * p.size2 - (p.x + 86 * Math.cos(lean + turn)), fy = p.wrist[1] - c * 76 * p.size2 - (-206 + p.y - high[1] * -1 + 86 * Math.sin(lean + turn)); r = lerp(r, Math.atan2(fy, fx) - (lean + turn) + 0.959, p.tug); k = lerp(1, clamp(Math.hypot(fx, fy) / 139, 0.7, 1.35), p.tug); }
          at(g, d * 86, 2, r, k, () => ear.draw(g));
        }
        const whole = (part === 2 || Math.abs(drop) < 0.05) && e > 0.42 === two; if (whole) D.solid[two ? 1 : 0].draw(g); else solid(g, jaw, two, e > 0.42);
        if (part !== 1) {
          // his forehead agrees with him, usually. first it says equal, then about equal, then not at all
          const wy = -62 - Math.max(0, p.brow[0][0]) * 0.3, about = p.nerve.stiff > 0.4 && p.wrinkle < 0.5; g.fillStyle = C.ink;
          if (about) for (const y of [-6, 4]) line(g, [[-19, wy + y + 2, 2], [-9, wy + y - 3, 4.6], [6, wy + y + 3, 4.6], [19, wy + y - 2, 2]], C.ink); else if (!two || p.wrinkle > 0.5) { g.fillRect(-19, wy - 6, 38, 4.4); g.fillRect(-17, wy + 3, 34, 4.4); } if (p.wrinkle > 0.5) { g.save(); g.translate(0, wy); g.rotate(-0.95); g.fillRect(-18, -2.4, 36, 4.8); g.restore(); }
          if (!whole) D.socket.fill(g, C.ink);
          if (p.wince > 0.1) for (const d of p.wince > 0.5 ? [-1, 1] : [-1]) { g.lineJoin = 'miter'; for (const [w, c] of [[17, C.ink], [8, two ? C.accent : C.pale]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(d * 74, -24); g.lineTo(d * 28, -2); g.lineTo(d * 74, 20); g.stroke(); } }       // greater than, less than
          const to = (d) => ({ x: lerp(look.x, -d * 0.98, p.cross), y: lerp(look.y, 0.5, p.cross) });
          if (p.wince > 0.5) ; else if (p.wince > 0.1) orb(g, 50, -6, 33, look, p.pupil, p.top[1], 0, 0);
          else if (e > 0.42) infinity(g, t, 1, -4, 84, Math.max(0.12, 1 - shut) * (1 - clamp(p.top[0]) * 0.55), look, p.cross);
          else { const top = (i) => Math.max(lerp(p.top[i], 0.06, big.k), shut), pu = p.pupil * (1 - big.k * 0.45); orb(g, -48, -2, 27, to(-1), pu, top(0), p.bot[0], p.slant * (1 - big.k)); orb(g, 50, -4, 27, to(1), pu, top(1), p.bot[1], -p.slant * (1 - big.k)); }
          for (const [i, d] of [[0, -1], [1, 1]]) at(g, d * 14, -36 - p.brow[i][0] - s.talk * 3 * (Math.floor(t * 5) % 2), p.brow[i][1] * d, 1, () => { if (two) shape(g, [[-10 * d, 11], [-4 * d, -16], [102 * d, -46], [78 * d, -16]], C.hot); shape(g, [[-6 * d, 8], [0, -12], [94 * d, -40], [72 * d, -18]], C.ink); });
        }
        D.beak[part !== 1 ? 1 : 0].draw(g);
        if (part !== 2) {
          g.save(); g.translate(0, 120); grin(g, m, two ? C.deep : C.ink); g.restore();
          if (m.open > 30) line(g, [[-m.w * 0.66, 112 + m.open, 1], [-m.w * 0.52, 130 + m.open, 4], [-m.w * 0.34, 148 + m.open, 1]], C.ink);
        }
      };
      const face = (dx, dy, o) => { if (BT.Doodles) BT.Doodles.draw(g, t, { eyes: [[-48 + dx, -2 + dy, 29], [50 + dx, -4 + dy, 29]], mouth: [0, 116 + m.top, Math.max(34, m.w * 0.8)], chin: [0, 172 + drop], brow: [dx, -66 + dy, 58], top: [dx, -96 + dy, 80, 56], k: 1.25, ...o }); };
      if (gap < 0.5) { skull(0); face(0, 0); }
      else {                                                           // infinity, over a mouth
        const half = (y0, y1, part) => { g.save(); g.beginPath(); g.rect(-420, y0, 840, y1 - y0); g.clip(); skull(part); g.restore(); };
        g.save(); g.translate(low[0], low[1]); half(CUT, 700, 1); hollow(g, t, s, gap); face(0, 0, { eyes: [[-48, -2 - gap, 29]], only: ['moustache', 'tooth'], echo: true }); g.restore();
        const y = CUT - gap * 0.08, h = Math.min(13, gap * 0.34) * (1 - smooth(0.04, 0.4, big.k)), x0 = -132, x1 = 134; if (h > 2) at(g, high[0] * 0.3, y, p.tip * cut * 0.4, 1, () => { facet(g, [[x0, -h / 2], [x1, -h / 2 - 1], [x1 + 5, h / 2], [x0 - 4, h / 2 + 1]], C.accent, C.ink, 5); g.fillStyle = C.ink; for (let i = 1; i < 22; i++) g.fillRect(lerp(x0, x1, i / 22) - 1.2, -h / 2, 2.4, h * (i % 5 ? 0.34 : 0.58)); });
        g.save(); g.translate(high[0], high[1]); g.translate(0, -50); g.rotate(high[2]); g.translate(0, 50); half(-700, CUT, 2); shape(g, [[-98, CUT - 3], [96, CUT - 4], [94, CUT + 4], [-96, CUT + 4]], C.ink); line(g, [[-90, CUT - 5, 0.6], [-40, CUT - 6, 3.2], [40, CUT - 6, 3.2], [86, CUT - 5, 0.6]], C.hot);
        face(0, 0, { mouth: [0, 116 + m.top + gap, Math.max(34, m.w * 0.8)], chin: [0, 172 + drop + gap], only: ['glasses', 'horns', 'pox', 'cross'] }); g.restore();
      }
      sweat(g, t, s.mood === 'rattled' || s.mood === 'dread' ? 1 : s.mood === 'dying' ? 0.8 : 0); bead(g, t, p.nerve.sweat, -84, -40, 150, C.pale, C.ink);
      g.restore();
    }
    g.restore();

    // ---- the arm that belongs to the page, and the cape once that hand has it
    if (p.empty < 0.5 && G.c > 0.04) pageArm(g, G, two); if (p.cloak > 0.02) cloak(g, t, s, p, G);
    if (p.over < 0.5) arm(g, t, s, p, lean);
    if (p.bats > 0) leaving(g, t, p.bats);
    if (p.empty > 0.5) { const u = clamp((p.empty - 0.5) * 2), q = Math.max(0, s.moodT - 2.4); batCal(g, t, 6 + Math.sin(t * 1.9) * 12 * u, -196 + 70 * (1 - outBack(u)) + 6 * Math.sin(t * 3) - q * q * 260, 2.9 * u, C.ink, C.pale, D.tiny); }
    g.restore();
  }
  /* the arm the hand on the page belongs to. It is drawn with the hand, except when it is under the cape */
  function pageArm(g, G, two) {
    sleeve(g, [G.shoulder, G.elbow, G.wrist], [92, 82, 58], C.ink, LIT()); if (G.c < 0.6) cuff(g, G.elbow, G.wrist[0], G.wrist[1], 62, 24, C.pale, C.ink, { stud: C.deep });
    if (G.c > 0.2 && G.c < 0.75) at(g, G.x, G.y, G.rot, G.z, () => claw(g, VAMP, { off: 0 }, 1));
  }
  /* he is hollow */
  function hollow(g, t, s, gap) {
    const P = [[-95, CUT], [-60, CUT - 14], [57, CUT - 15], [94, CUT - 1], [61, CUT + 12], [-60, CUT + 13]], k = (f) => P.map(([x, y]) => [x * f, CUT + (y - CUT) * f * 0.9]); facet(g, P, C.hot, C.ink, 4); shape(g, k(0.88), C.deep);
    g.save(); g.beginPath(); k(0.88).forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.clip(); for (let i = -9; i <= 9; i++) shape(g, [[i * 14 - 20, CUT + 18], [i * 14 - 13, CUT + 18], [i * 14 + 20, CUT - 18], [i * 14 + 13, CUT - 18]], C.ink); g.restore();      // solid all the way through, and hatched the way a cut is in a textbook. a hole up here would be a second mouth
  }
  function sweat(g, t, k) { if (k) for (let i = 0; i < 4; i++) { const u = (t * 1.3 + i * 0.25) % 1; F.drop(g, (i % 2 ? 1 : -1) * (78 + u * 40), -96 + i * 12 + u * u * 90, 8 * (1 - u * 0.6) * k, 1.2, C.pale, C.ink); } }
  /* the angle his head has reached, for the record */
  function arcMark(g, big) {
    const r = 208, a0 = -Math.PI / 2, a1 = a0 + big.a; g.lineCap = 'butt';
    for (const [w, c] of [[17, C.ink], [8, C.accent]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, a0 - (w > 10 ? 0.02 : 0), a1 + (w > 10 ? 0.02 : 0)); g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = C.ink; g.beginPath(); for (let i = 0; i <= big.n; i++) { const a = a0 + i / 6 * 1.42; g.moveTo(Math.cos(a) * (r - 14), Math.sin(a) * (r - 14)); g.lineTo(Math.cos(a) * (r + 16), Math.sin(a) * (r + 16)); } g.stroke();
  }
  /* His cape, drawn across by the hand that had the page: G says where that hand is. It hangs from the hand and follows it, the far end last */
  const HANG = [[24, 8], [-8, -3], [-66, 21], [-140, -4], [-236, 12], [-460, -36]], FALL = [[52, 66], [44, 132], [88, 214]];
  function cloak(g, t, s, p, G) {
    const k = HANG.map((h, i) => D.swing.cape[i](p.cloak, t)), hx = p.hold[0], hy = p.hold[1], near = clamp((p.cloak - 0.15) / 0.5), top = HANG.map((h, i) => { const w = Math.sin(t * 2.1 - i * 0.9) * (i > 1 ? 3.4 : 0), far = [hx + h[0], lerp(150, hy + h[1] + w, k[i])]; return i < 2 ? mix(far, [G.x + h[0], G.y + h[1]], near) : far; }); if (s.wide) top.push([top[5][0] - 1100, top[5][1] - 60]);
    const side = FALL.map((f, i) => [hx + f[0] + Math.sin(t * 1.7 - i) * 3 * (i + 1) * 0.6, lerp(190, hy + f[1], k[Math.min(5, i + 1)])]), low = [[240, 460], [s.wide ? -1620 : -520, 460]], ink = C.ink;
    shape(g, [...top.slice().reverse().map((q) => [q[0], q[1] - 9]), [top[0][0] + 8, top[0][1] - 6], ...side.map((q) => [q[0] + 9, q[1]]), ...low], ink);
    // the lining looks over the edge
    shape(g, [...top.slice().reverse(), ...side, [side[2][0] - 26, side[2][1]], [side[1][0] - 9, side[1][1] - 4], [side[0][0] - 22, side[0][1]], [top[0][0] - 8, top[0][1] + 22], ...top.slice(1).map((q, i) => [q[0] + 7, q[1] + (i % 2 ? 16 : 27)])], C.deep);
    for (const [a, b, w] of [[-0.02, 0.5, 6], [-0.3, 0.86, 7], [-0.66, 1.1, 6], [-1.2, 1.2, 5]]) { const x = top[1][0], y = top[1][1] + 34, L = 150; line(g, [[x + a * 60, y + 6, 0.6], [x + a * 120 - 4, y + L * 0.45, w], [x + a * 190, y + L * b, 0.5]], C.deep); }
  }
  /* his other arm: shoulder, elbow on the desk, and at the wrist a calculator that has opinions */
  function arm(g, t, s, p, lean) {
    const two = s.enraged > 0.5, sway = p.still > 0.5 ? 0 : Math.sin(t * 1.3) * 2.4, x = p.wrist[0], y = p.wrist[1] + sway, E = [p.elbow[0], p.elbow[1]];
    sleeve(g, [onBody(p, lean, 118, 150), E, [x, y]], [88, 84, 58], C.ink, SLEEVE(two));
    const c = Math.cos(p.rot), d = Math.sin(p.rot), b = p.zero * 1.28, h = p.size2 * (100 - Math.max(0, p.zero - 44) * 0.47 + b - p.zero * 0.2), ring = (part) => at(g, x + d * h + c * 42 + Math.sin(t * 9) * 5, y - c * h + d * 42, -0.12 + Math.sin(t * 9) * 0.1, 0.86 + 0.14 * Math.cos(t * 9), () => part(g, 0, 0, p.zero * 0.92, b, p.zero * 0.4, 5, C.accent), 1);
    if (p.zero > 3) ring(nought);       // it twirls round his finger: the finger goes in behind the lower end of it and comes out in front of the upper one
    const L = Math.hypot(x - E[0], y - E[1]) || 1, U = Math.max(0.3, 1 - 30 * p.big2 / L); cuff(g, E, lerp(E[0], x, U), lerp(E[1], y, U), 70, 22, C.pale, C.ink, { stud: C.deep, at: -0.5 });
    spider(g, { x, y, rot: p.rot, s: p.size2, curl: p.curl, spread: p.spread, thumb: p.thumb }, VAMP); if (p.zero > 3) ring(nether);
    let a = Math.atan2(y - E[1], x - E[0]) + Math.PI / 2; a = Math.atan2(Math.sin(a), Math.cos(a)); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; const n = Math.round(p.say), k = p.nerve.k, word = k > 0.1 && NERVY[s.mood] ? (k > 0.95 ? WORDS[10] : String(Math.round(k * 99))) : n >= 100 ? String(n - 100) : WORDS[n] || '';
    at(g, lerp(E[0], x, 0.985), lerp(E[1], y, 0.985), clamp(a * 0.6, -0.34, 0.34) + (D.swing.watch(p.rot + x * 0.01, t) - p.rot - x * 0.01) * 0.3, p.big2, () => { D.watch.draw(g); led(g, word, 0, -12, 20, C.accent); });
  }
  /* two hundred and eleven, if you would like to check. the last ones are his hands */
  function leaving(g, t, k) {
    const n = 62; for (let i = 0; i < n; i++) {
      const own = i % 9 === 4, born = own ? 0.24 + F.hash(i) * 0.05 : 0.04 + i / n * 0.6, u = (k - born) / 0.36; if (u <= 0 || u >= 1) continue; const a = -Math.PI / 2 + F.hash(i * 7) * 1.5, r = u * u * 420 + u * 120, x = (own ? -140 : 0) + F.hash(i * 13) * (own ? 50 : 130) + Math.cos(a) * r, y = lerp(-40, -250, own ? 0 : Math.abs(F.hash(i * 5))) * (1 - u * 0.4) + Math.sin(a) * r * 0.9;
      at(g, x, y, Math.cos(a) * 0.4, (0.95 + 0.45 * F.hash(i * 11)) * Math.min(1, u * 6), () => W.moths[flap[Math.floor(t * 14 + i) % 4]].draw(g));
    }
  }
  function bossHand(g, t, s) {
    const p = lordNow(s, t), sway = p.still > 0.5 || p.bats > 0 ? 0 : 1, q = tick(t, 0.6), lean = p.lean + lerp(F.hash(q.n), F.hash(q.n + 1), q.e) * 0.0175 * sway, G = lordGrip(s, t, p, lean), blow = s.hurt * s.hurt, roll = drum(s, t, 0.31, 17);
    if (p.empty < 0.5 && G.away < 0.985) {
      g.save(); g.translate(0, p.sink * 0.4); if (G.behind) behind(g); else if (G.c <= 0 && G.away <= 0) sleeveless(g, G.x - 74, 0);
      if (G.c <= 0.04) pageArm(g, G, s.enraged > 0.5);
      const tap = (i) => (p.nerve.stiff > 0.5 ? 0 : roll(i));
      const o = { tap, dig: p.grip * 0.6 + blow + p.nerve.away, off: G.off * (1 - clamp(G.c * 1.4 - 0.4)), shadow: clamp(1 - G.c * 8) * (1 - G.away * 3) };
      D.claw.draw(g, G.c > 0.04 || G.away > 0 ? null : [G.x, G.y, G.rot, o.dig, o.off, tap(0), tap(1), tap(2), tap(3)], [G.x - 128, G.y - 104, G.x + 84, G.y + 84], (c) => at(c, G.x, G.y, G.rot, G.z, () => claw(c, VAMP, o, G.c > 0.2 ? 2 : 3))); g.restore();
    }
    if (p.over > 0.5) { g.save(); sleeveless(g, 3e3, 1); arm(g, t, s, p, lean); g.restore(); }
  }
  /* ================================================================ ZERO  (page space)
     Carry the zero: the fullest row is worth nothing. Telegraph: every square of it gets a nought, tall and open, and what is written there stands inside. When it is the next turn they beat.
     Attack: his watch counts down, the nought leaves his finger, lands on the first square, stands there for a moment and tumbles over the rest. What it has been over is nothing, and then not even that. */
  const ZERO = { dur: 1.3, leaves: 0.55, lands: 0.65, hold: 0.085, step: 0.08, gone: 1.12 };
  function telegraph(g, t, a) {
    const near = a.turnsLeft <= 1, calm = Stage.calm;
    a.cells.forEach((c, i) => { const z = c.size, b = tick(t - i * 0.07, near ? 0.7 : 1.4, 0.1), k = 1 + (calm ? 0 : (near ? 0.045 : 0.025) * Math.exp(-b.k * 6)); nought(g, c.x, c.y, z * 0.35 * k, z * 0.46 * k, z * 0.1, Math.max(1.6, z * 0.022)); });
  }
  /* where the finger that throws it is */
  const flick = () => { const q = Stage.sceneToScreen(74, 40); return Stage.screenToPage(q.x, q.y); };
  const attack = {
    dur: ZERO.dur, hit: (ZERO.lands + 0.03) / ZERO.dur,
    draw(g, p, a) {
      const n = a.cells.length; if (!n) return;
      const t = p * ZERO.dur, cells = a.cells.slice().sort((q, r) => (Math.abs(q.y - r.y) > 4 ? q.y - r.y : r.x - q.x)), step = Math.min(ZERO.step, 0.3 / n), z0 = cells[0].size, r = z0 * 0.4, from = flick(), calm = Stage.calm, when = (i) => ZERO.lands + (i ? ZERO.hold + step * i : 0), end = when(n - 1);
      cells.forEach((c, i) => {
        const u = t - when(i), z = c.size;
        if (u < 0) { const k = clamp(t / ZERO.lands), j = calm ? 0 : k * k * z * 0.024, q = Math.floor(t * 40) + i * 5; nought(g, c.x + F.hash(q) * j, c.y + F.hash(q * 3) * j, z * lerp(0.35, 0.32, k * k), z * lerp(0.46, 0.43, k * k), z * 0.1, Math.max(1.6, z * 0.022)); return; }
        const off = t - ZERO.gone - i * 0.012, pop = u < 0.04 ? lerp(0.6, 1.24, u / 0.04) : lerp(1.24, 1, clamp((u - 0.04) / 0.12)), k = off > 0 ? (off < 0.03 ? 1 + off * 4 : 1.12 * (1 - Math.pow(clamp((off - 0.03) / 0.08), 2))) : pop; if (k < 0.02) return;       // it breathes in, and is not there
        at(g, c.x, c.y, 0, k, () => { g.fillStyle = C.ink; g.beginPath(); for (let j = 0; j < 18; j++) { const b = j / 18 * TAU, q = z * (j % 2 ? 0.44 : 0.56 + 0.08 * F.hash(j * 7 + i * 13 + a.seed)); g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } g.closePath(); g.fill(); if (u > 0.045) nought(g, 0, 0, z * 0.23, z * 0.34, z * 0.11, 0); else dot(g, 0, 0, z * 0.4, z * 0.42, C.pale); });
      });
      if (t < ZERO.leaves) return;
      // the nought itself, end over end
      let x, y, k = 1, turn = -t * 13, sx = 1, sy = 1, wind = 0;
      if (t < ZERO.lands) { const u = (t - ZERO.leaves) / (ZERO.lands - ZERO.leaves); x = lerp(from.x, cells[0].x, u); y = lerp(from.y - 40, cells[0].y, u * u); k = lerp(1.5, 1.2, u); wind = 1; sy = 1.12; sx = 0.92; turn = -0.3 * (1 - u); }
      else if (t < ZERO.lands + ZERO.hold) { const u = (t - ZERO.lands) / ZERO.hold; x = cells[0].x + (calm ? 0 : Math.sin(t * 210) * 2.4 * (1 - u)); y = cells[0].y + 3; k = 1.2; sx = lerp(1.3, 1.02, u); sy = lerp(0.72, 1, u); turn = 0; }       // it has come down. everybody looks at it
      else {
        const u = Math.max(0, (t - ZERO.lands - ZERO.hold) / step), i = Math.min(n - 1, Math.floor(u)), f = u - i, c = cells[i], d = cells[i + 1];
        if (d) { x = lerp(c.x, d.x, f); y = lerp(c.y, d.y, f) - Math.sin(f * Math.PI) * z0 * 0.16; k = 1.14; wind = 2; }
        else { const v = t - end - (n > 1 ? 0 : ZERO.hold), dir = n > 1 && Math.abs(cells[n - 2].y - c.y) < 4 ? Math.sign(c.x - cells[n - 2].x) || -1 : -1; x = c.x + dir * (v < 0.03 ? 0 : (v - 0.03) * 980); y = c.y - Math.abs(Math.sin(v * 11)) * 46; k = 1.12; turn = dir * t * 13; if (v > 0.6) return; }
      }
      if (wind) for (let i = -1; i < 2; i++) { const s = wind < 2 ? [x - (cells[0].x - from.x) * 0.3 + i * 30, y - 170 + Math.abs(i) * 26] : [x + 108 - Math.abs(i) * 20, y + i * 26]; line(g, [[s[0], s[1], 0.5], [lerp(s[0], x, 0.5), lerp(s[1], y, 0.5), 9], [x + i * 10, y, 0.5]], C.ink); }
      at(g, x, y, turn, sx * k, () => nought(g, 0, 0, r, r * 1.36, r * 0.46, 5.5, C.accent), sy * k);
    },
  };

  function build() {
    L = {}; buildRoom(); buildCal(); buildWorld(); buildCount();
    for (const k in L) if (k !== 'night' && k !== 'hue' && k !== 'dusk') L[k].paint();
    [...R.sprites, ...W.sprites, ...D.sprites].forEach((s) => s.bake());
  }
  function free() {
    if (!L) return;
    for (const k in L) L[k].free();
    [...R.sprites, ...R.later, ...W.sprites, ...D.sprites].forEach((s) => s.free());
    R = K = W = D = L = null;
  }

  BT.Scenes = BT.Scenes || {};
  BT.Scenes.math = { moods: ['crossed'], home: 0.72, sleeve: true,
    palette: C, build, free,
    classroom, student, studentHand,
    world, boss, bossHand,
    telegraph, attack, morphBeat,
  };
})(window.BT = window.BT || {});

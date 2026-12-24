/* BLEEDTHROUGH: everything the school keeps on file. Report card, dares, daily homework, yearbook, records, and the pictures of everybody.

   UI.report(R.summary(run), run.filing)  -> 'again' | 'home' | 'summer'. The second argument is what UI.meta.finish gave back.
       'again' means: begin a day with UI.next, what UI.meta.start takes ({ kit, honors } and sometimes { seed, daily, practice, dare }).
       The day is told once more while you watch: the way you took, everybody you crossed out, and a ring round whoever got you.
   UI.photo(id, boss, mood)     takes the picture of somebody. Best while they are on the screen: then it costs one drawing. Whoever has just beaten you is pleased about it
   UI.face(id, {boss})          -> a canvas of 176 x 168, the eyes in the middle, or null if nobody has taken that picture yet
   UI.face.jobs(ids)            -> a list of jobs that take the ones that are missing. An id with a ! is what they turn into
   UI.slash(g, x, y, z, o)      your stroke across a face, from the upper left to the lower right. o.u 0..1 how far it has come
   UI.signs(way)                -> the day as a line of signs, for the file:  xx?zX / x#$xO
   UI.finisher(tape)            -> the same shape as R.hindsight(tape), for a day that was won: the page and the X that ended it
   UI.shareText(summary, day)   -> four lines somebody would really send, with the day itself in the link
   UI.dayPic(summary, day)      -> a promise of the day as one picture, 1080 x 1350: the one line through all its pages. It goes with a dare from a phone
   UI.dare.read(hash)           -> what a link carries, checked to the last digit, or null       UI.dare.write(summary, day) -> the link, or ''
   UI.dare.ask(dare)            -> true when taken      UI.dare.begin(dare) -> what UI.meta.start needs to begin exactly that day
   UI.daily({date})             -> {daily:'2026-12-24', seed:'daily-2026-12-24', practice} | null         UI.kitOf(date) what everybody brings that day
   UI.yearbook({tab, who}) UI.records()   -> null
   UI.nearest(run, notThis)     -> the next thing worth having: { key, kind: 'patch' | 'star', kit, title, text, got, u }
   UI.patch(level, size)        -> the badge sewn on a kit for the honors it has been through, or null
   UI.deathLine(run)            -> what they shout after you: for the last slip of the expulsion                                              */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, U = BT.util, { h, ask } = UI, { button, head, portrait, slot, slots, leaf, star, tally, kit } = UI.el, { sfx, calm, sleep } = UI.fx, { plain, kindWord, esc } = UI.words, fmt = U.fmt;
  const R = BT.Rules, W = R.WORDS || {}, { form, blot, brush, merge, canvas, rnd, noise1, TAU } = BT.Ink, RED = '#c8201a', PAPER = '#fffaf0';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], COUNT = 'no one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const nice = (d, short) => { const [, m, q] = d.split('-').map(Number); return `${short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]} ${q}`; };
  const shift = (d, n) => { const [y, m, q] = d.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, q + n)); return t.toISOString().slice(0, 10); };
  const word = (n) => COUNT[n] || String(n), cap = (s) => s[0].toUpperCase() + s.slice(1), an = (g) => (/^[AFS]/.test(g) ? 'an ' : 'a ') + g, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
  /* a share of health as people say it: never 0% of somebody who is still standing */
  const share = (x) => (x > 0 && x < 0.01 ? 'less than 1%' : Math.round(Math.min(1, x || 0) * 100) + '%');
  const palette = (id) => (BT.Cine ? BT.Cine.kit.palette(id) : { ink: C.ink, deep: C.deep, hot: C.hot, accent: C.accent, pale: C.paper });
  const short = () => BT.Stage.view.H < 720, tall = () => BT.Stage.view.H >= 800, art = (id) => !!(BT.IconArt && BT.IconArt[id]), icon = (id, size, o) => BT.Icons.img(id, size, Object.assign({ palette: 'color' }, o));
  const who = (id, boss) => { const S = R.SUBJECTS[id]; return !S ? 'Somebody' : id === 'principal' || (boss && !S.solo) ? S.boss : S.student; }, kid = (id) => (id === 'principal' ? 'Payne' : who(id));
  const kits = () => R.KITS || {}, kitName = (id) => { const q = kits()[id] || {}; return q.short || q.name || id; }, thing = (id) => (R.TRINKETS[id] || {}).name || id, NAME = () => BT.NAME || 'Bleedthrough', periods = () => (R.TUNING && +R.TUNING.periods) || 5;
  /* with your backpack, with a live frog, with nothing at all */
  const withKit = (id) => 'with ' + ((kits()[id] || {}).with || 'nothing');

  // ================================================================ the way through a day
  /* what the rules keep: one entry for every stop, { period, row, lane, kind, foe, end, hearts, lost, event }. Everything here survives an entry that is only half there */
  const FIGHT = /^(class|detention|boss)$/, wayOf = (q) => (q && Array.isArray(q.way) ? q.way : []).filter((s) => s && s.kind);
  const SIGN = { class: 'x', detention: '#', boss: 'X', event: '?', eddie: '$', study: 'z' };
  const signOf = (s) => (s.end === 'lost' ? 'O' : s.end === 'out' ? '-' : s.end === 'studied' ? '+' : FIGHT.test(s.kind) && s.end !== 'won' ? '.' : SIGN[s.kind] || '.');
  const byPeriod = (way) => { const out = []; way.forEach((s) => { const p = s.period || 1, last = out[out.length - 1]; if (last && last[0].period === p) last.push(s); else out.push([Object.assign({}, s, { period: p })]); }); return out; };
  UI.signs = (way) => byPeriod(wayOf({ way })).map((row) => row.map(signOf).join('')).join(' / ');
  const wonIn = (way) => way.filter((s) => s.foe && s.end === 'won');

  // ================================================================ everybody's picture
  /* Taken once, small, and kept. The frame finds the face by itself: every character tells BT.Doodles where its own is. A picture that is asked for while its scene is
     on the screen costs one drawing; any other builds the scene, draws it once and lets it go. In the store: face.gym, and face.gym! for what they turn into, { v, src } */
  const PW = 176, PH = 168, VER = 3, JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, seen = new Map(), shots = {};      // shots: the album as far as anybody has looked into it. A phone in private mode has no other
  const book = (key) => { if (!own(shots, key)) { const q = U.store.get('face.' + key, null); shots[key] = q && q.v === VER && (q.src === '' || JPEG.test(q.src)) ? q : null; } return shots[key]; }, keyOf = (id, boss) => id + (boss && R.SUBJECTS[id] && !R.SUBJECTS[id].solo ? '!' : '');
  function shoot(id, boss, mood) {
    const S = BT.Scenes && BT.Scenes[id], I = BT.Ink, D = BT.Doodles, part = boss && S && S.boss ? 'boss' : 'student', keep = [I.queue, I.haste, I.later, I.boil, D && D.list, D && D.draw]; let mine = false, F = null; if (!S || !S[part] || S.standIn) return null;
    const st = (t) => ({ mood, moodT: t, enraged: 0, hp: 1, hurt: 0, talk: 0, load: 0, flood: mood === 'crossed' ? 1 : 0, look: { x: 0, y: 200 }, lift: 0, beat: 0, calm: true }), nil = canvas(8, 8).getContext('2d'), cv = canvas(PW, PH), g = cv.getContext('2d'), P = palette(id);
    I.queue = Object.assign([], { born: [] }); I.haste = []; I.later = null; I.boil = 0;
    try {
      try { S[part](nil, 5, st(0)); } catch (e) { mine = true; S.build(); S[part](nil, 5, st(0)); }
      if (D) { D.list = [{ k: 'glasses', seed: 1 }]; D.draw = (q, t, f) => { if (F || !f || !f.eyes || !f.eyes.length || f.echo) return; const m = q.getTransform(), at = (p) => [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; F = { eyes: f.eyes.map(at), chin: at(f.chin || f.mouth || f.eyes[0]), top: at(f.top || f.brow || f.eyes[0]) }; }; nil.setTransform(1, 0, 0, 1, 0, 0); try { S[part](nil, 5, st(0.7)); } finally { D.draw = keep[5]; D.list = []; } }
      if (!F) F = { eyes: [[-40, -200], [40, -200]], chin: [0, -110], top: [0, -280] };
      /* from the chin to the top of the head and a bit of air. A hat is not a face, two heads (four eyes) both want to be in it, and nobody is photographed from under the desk */
      const kid = part === 'student', xs = F.eyes.map((e) => e[0]), wide = (Math.max(...xs) - Math.min(...xs)) * 1.5, ex = xs.reduce((n, x) => n + x, 0) / xs.length, up = [F.top[0] - F.chin[0], F.top[1] - F.chin[1]], far = Math.max(110, Math.hypot(...up)), k = kid ? Math.min(1, 275 / far) : 1, z = Math.min(PH / (far * k * 1.5), PW / (wide || 1));
      const mx = wide * z > PW - 1 ? ex : (F.chin[0] + up[0] * k / 2) * 0.6 + ex * 0.4, my = Math.min(F.chin[1] + up[1] * k / 2, kid ? 5 - PH * 0.48 / z : 1e9);
      g.fillStyle = P.accent; g.fillRect(0, 0, PW, PH); g.setTransform(z, 0, 0, z, PW / 2 - mx * z, PH * 0.52 - my * z); S[part](g, 5, st(0.7)); return cv;
    } finally { if (mine) try { S.free(); } catch (e) { /* it was gone already */ } [I.queue, I.haste, I.later, I.boil] = keep; if (D) { D.list = keep[4]; D.draw = keep[5]; } }
  }
  /* the face they make: whoever had the last word is pleased with themselves, everybody else has been crossed out */
  const faceOf = (id, boss) => { const D = BT.Game && BT.Game.run && BT.Game.run.duel, p = (UI.meta.get().past || {})[id], b = (p && p.boss) || { won: 0, lost: 0 }; return D && D.over && D.foe && D.foe.subject === id && !!D.foe.boss === !!boss ? (D.over === 'win' ? 'crossed' : 'smug') : p && p.last === 'lost' && (boss ? b.lost : p.lost - b.lost) > 0 ? 'smug' : 'crossed'; };
  function photo(id, boss, mood = faceOf(id, boss)) {
    const key = keyOf(id, boss); let cv = null; try { cv = shoot(id, key !== id, mood); } catch (e) { cv = null; }       // camera shy
    const q = (shots[key] = { v: VER, src: '' }); if (cv) seen.set(key, { q, im: cv, ready: true }); else seen.delete(key);
    setTimeout(() => { if (shots[key] !== q) return; if (cv) q.src = cv.toDataURL('image/jpeg', 0.84); U.store.set('face.' + key, q); }, 400); return cv;      // developing and filing it can wait until nobody is looking
  }
  UI.photo = (id, boss, mood) => { if (R.SUBJECTS[id]) photo(id, boss, mood); };
  /* the picture that is there now: { im, ready, src }. A stored one needs a moment to be unpacked */
  function shot(id, boss) {
    const key = keyOf(id, boss), q = book(key), old = seen.get(key); if (old && old.q === q) return old; if (!q || !q.src) return null;
    const im = new Image(), e = { q, im, ready: false }; e.wait = new Promise((ok) => { im.onload = () => { e.ready = true; ok(); }; im.onerror = () => ok(); }); im.src = q.src; seen.set(key, e); return e;
  }
  const lacks = (id, boss) => !book(keyOf(id, boss));
  UI.face = (id, o = {}) => { const e = shot(id, o.boss); return e && e.ready ? e.im : null; };
  UI.face.jobs = (ids) => ids.map((k) => [k.replace('!', ''), /!$/.test(k)]).filter(([id, boss]) => R.SUBJECTS[id] && lacks(id, boss)).map(([id, boss]) => () => { if (lacks(id, boss)) photo(id, boss); });
  /* nobody has taken this one yet: a shape against the light, the way they look through the glass in a door */
  function shape(g, id, x, y, w, hh, met = true) {
    const P = palette(id), A = BT.Cine && BT.Cine.ROOMS && BT.Cine.ROOMS[id], z = Math.min(w / 112, hh / 112), s = 5500 + id.length * 13; g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); g.fillStyle = met ? P.accent : C.soot; g.fillRect(x, y, w, hh); g.translate(x + w / 2, y + hh - 60 * z); g.scale(z, z);
    blot(A ? A.who : '-40,60! -34,28 -14,18 -16,2 -24,-12 -20,-34 0,-44 20,-34 24,-12 16,2 14,18 34,28 40,60!', { seed: s + 1, rough: 0.8 }).fill(g, met ? P.ink : C.ink);
    if (A && met) { const e = A.eyes, dot = (a, b, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }; if (e[4]) for (const i of [0, 2]) { dot(e[i], e[i + 1], e[4], P.hot); dot(e[i] + 0.8, e[i + 1] + 0.8, e[4] * 0.42, P.pale); } } if (!met) BT.Type.text(g, '?', 0, 6, 54, C.dim, { align: 'center' }); g.restore();
  }
  /* Your stroke. Pale underneath, so that it holds on black hair as well as on paper. z: half the width of the face */
  const strokes = new Map();
  UI.slash = (g, x, y, z, o = {}) => {
    const k = (o.seed || 1) % 5, q = strokes.get(k) || strokes.set(k, (() => { const j = rnd(5800 + k), a = j.range(-10, 10), b = j.range(-9, 9), line = (w, e, dry) => brush(`${-134 - e},${-104 + a - e},${w * 0.12} ${-112},${-86 + a},${w * 0.62} ${-58},${-46 + b},${w} ${18},${8 - a * 0.7},${w * 1.1} ${78},${54 + b * 0.5},${w * 0.94} ${116},${86 + a * 0.6},${w * 0.7} ${148 + e},${112 + a * 0.6 + e},${w * 0.16}`, { seed: 5810 + k, rough: 1.5, step: 5, dry, bristle: 3.2 }); return [line(38, 3, 0), line(22, 0, 0.16)]; })()).get(k);
    const u = o.u === undefined ? 1 : o.u; if (u <= 0) return; g.save(); g.translate(x, y); g.scale(z / 100, z / 100); if (u < 1) { const d = -190 + 400 * u; g.beginPath(); g.moveTo(-300, -300); g.lineTo(d + 200, -300); g.lineTo(d - 200, 300); g.lineTo(-300, 300); g.closePath(); g.clip(); } q[0].fill(g, o.pale || PAPER); q[1].fill(g, o.color || C.blue); g.restore();
  };
  /* their mark, round your head this time. u as above */
  function ringed(g, x, y, z, w, col, seed, u = 1) { const n = Math.max(3, Math.round(24 * u)), p = []; for (let i = 0; i < n; i++) { const v = i / 23, a = -2.2 + v * TAU * 1.13, r = z * (0.97 + 0.07 * v + 0.025 * noise1(i * 0.8, seed)); p.push(`${(x + Math.cos(a) * r * 1.03).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)},${(w * (0.55 + 0.6 * Math.sin(Math.min(1, v * 1.04) * Math.PI))).toFixed(1)}`); } brush(p.join(' '), { seed, rough: 0.6, step: 2 }).fill(g, col); }
  /* a print with a white edge, inked round like everything else. Painted at x, y (its middle), as big as w */
  function print(g, id, boss, x, y, w, o = {}) {
    const hh = w * 0.955, q = rnd(U.hash(id + (boss ? '!' : '')) % 9999), e = shot(id, boss), b = Math.max(1.6, w * 0.05); g.save(); g.translate(x, y); g.rotate(o.rot === undefined ? q.range(-0.06, 0.06) : o.rot); form(K.cut(w, hh, 5850 + (U.hash(id) % 97), w > 60 ? 2 : 1).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, c) => `${(a - w / 2).toFixed(1)},${(c - hh / 2).toFixed(1)}`), { w: [Math.max(0.6, w * 0.014), Math.max(1.8, w * 0.055)], rough: 0.3, step: 4, seed: 5860 }).draw(g, PAPER, C.ink);
    if (e && o.met !== false) { if (e.ready) g.drawImage(e.im, -w / 2 + b, -hh / 2 + b, w - 2 * b, hh - 2 * b); else { g.fillStyle = palette(id).accent; g.fillRect(-w / 2 + b, -hh / 2 + b, w - 2 * b, hh - 2 * b); } } else shape(g, id, -w / 2 + b, -hh / 2 + b, w - 2 * b, hh - 2 * b, o.met !== false); g.restore(); return !!(e && e.ready);
  }
  /* the same as an element. o: crossed, ring, met. slash(ms) crosses it out while you watch */
  function snap(id, boss, w, o = {}) {
    const D = K.dpr(), pad = Math.round(w * 0.16), S = w + pad * 2, cv = canvas(S * D, S * D), g = cv.getContext('2d'); cv.className = 'print'; Object.assign(cv.style, { width: S + 'px', height: S + 'px', margin: -pad + 'px' }); cv.setAttribute('aria-hidden', 'true');
    const paint = (u = 1) => { if (!cv.width) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S); print(g, id, boss, S / 2, S / 2, w, o); if (o.crossed) UI.slash(g, S / 2, S / 2, w * 0.5, { seed: id.length + (boss ? 2 : 0), u }); if (o.ring) ringed(g, S / 2, S / 2, w * 0.56, w * 0.075, RED, 5870 + id.length); };
    paint(); const e = shot(id, boss); if (e && !e.ready) e.wait.then(() => paint()); cv.again = () => { paint(); const f = shot(id, boss); if (f && !f.ready) f.wait.then(() => paint()); };
    cv.slash = (ms) => new Promise((ok) => { o.crossed = 1; if (calm()) { paint(); ok(); return; } sfx('cross_out', { secs: ms / 1000 }); const t0 = performance.now(), go = () => { const u = Math.min(1, (performance.now() - t0) / ms); paint(u); if (u < 1 && cv.isConnected) requestAnimationFrame(go); else ok(); }; go(); }); return cv;
  }
  /* pictures that are missing, one at a time, while nobody is touching anything. each(id, boss) when one is there */
  function develop(list, alive, each) {
    const todo = list.filter(([id, boss]) => R.SUBJECTS[id] && lacks(id, boss)), hand = { down: false, at: 0 }, on = (k, d) => document.addEventListener(k, () => { hand.down = d; hand.at = performance.now(); }, { capture: true, passive: true }); if (!todo.length) return; on('pointerdown', true); on('pointerup', false); on('pointercancel', false); on('scroll', false);
    const next = () => { if (!alive() || !todo.length) return; if (hand.down || performance.now() - hand.at < 380) { setTimeout(next, 220); return; } const [id, boss] = todo.shift(); photo(id, boss); each(id, boss); setTimeout(next, 170); }; setTimeout(next, 500);
  }

  // ================================================================ the day, drawn
  /* One line all day (HEART.md, 5): the pages lie side by side, a row for every period, there and back again, and the stroke that finished somebody runs on into the next page.
     It crosses every page the way you really pulled it (s.exit) and it is as thick as your hearts were, so it gets thin before it stops. Where it stops somebody has a ring round
     their head. After a day that was won it leaves by the edge of the paper.   o: W width, row height of a row, boss who was waiting on the last map, most rows, dpr */
  const FULL = (p) => (p === 1 ? 5 : p === 5 ? 3 : 6), PULLS = 'hdahvda';
  function wayPic(way, o) {
    const all = byPeriod(way), rows = all.slice(-(o.most || 5)), D = o.dpr || K.dpr(), GUT = 34, WW = o.W, RH = o.row, HH = Math.round(rows.length * RH + (rows.length && rows[rows.length - 1][0].period === 5 ? 10 + RH * 0.2 : 10)), top = (all.length > rows.length ? 1 : 0), lost = way.length && way[way.length - 1].end === 'lost', H0 = Math.max(1, o.max || 1), left = (s) => (s.hearts === undefined || s.hearts === null ? 0.5 : U.clamp(s.hearts / H0, 0, 1.15));
    const spots = []; rows.forEach((row, k) => { const n = Math.max(row.length, FULL(row[0].period)), cw = (WW - GUT - 3) / n, dir = (k + top) % 2 ? -1 : 1; for (let i = 0; i < n; i++) { const s = row[i] || null, x = GUT + (dir > 0 ? i + 0.5 : n - i - 0.5) * cw, y = 5 + RH * (k + 0.5) + (s && s.lane !== undefined && i < n - 1 ? (s.lane - 1) * RH * 0.06 : 0); if (!s && k < rows.length - 1) continue; spots.push({ s, x, y, k, i, n, cw, dir, last: i === n - 1, p: row[0].period }); } });
    const size = (q) => (q.s && q.s.foe === 'principal' ? Math.min(q.cw - 5, RH * 1.2, 84) : Math.min(q.cw - 2, RH - (q.last ? 0 : 5), q.last ? 66 : 62)), done = spots.filter((q) => q.s), rest = spots.filter((q) => !q.s), thick = (s) => 2.3 + Math.min(62, RH) * 0.088 * left(s), round = Math.min(13.5, RH * 0.33);
    const layer = () => { const c = canvas(WW * D, HH * D); c.style.width = WW + 'px'; c.style.height = HH + 'px'; const g = c.getContext('2d'); g.scale(D, D); return [c, g]; }, [cf, gf] = layer(), [cl, gl] = layer(), [ct, gt] = layer(), [cs, gs] = layer();      // the pages, the line over them, the stops it slips under, and the ring
    /* the way of the pen: in at one edge, across the face, out at the other */
    const pts = [], mid = [], first = done[0], put = (x, y, w) => pts.push([x, y, w]); if (first) put(first.dir > 0 ? 25 : WW + 6, first.y - RH * 0.1, thick(top ? first.s : { hearts: H0 }));
    done.forEach((q, i) => {
      const s = q.s, z = size(q), d = q.dir, w = thick(s), H = z * 0.55, r = done[i + 1], e = s.exit && 'hvda'.includes(s.exit.dir) ? s.exit : { dir: PULLS[(U.hash(String(s.foe) + q.k + q.i) >>> 0) % 7], way: 1, r: 0.5 };
      if (!s.foe) { put(q.x - d * round, q.y, w); mid.push(pts.length); put(q.x, q.y, w); put(q.x + d * round, q.y, w); }
      else if (s.end === 'lost') { mid.push(pts.length); put(q.x - d * H, q.y + z * 0.06, w); put(q.x - d * z * 0.36, q.y + z * 0.16, w * 0.62); put(q.x - d * z * 0.17, q.y + z * 0.3, 0.7); }
      else {
        const k = (e.dir === 'd' ? 1 : -1) * d, up = e.way < 0 ? -1 : 1, off = (U.clamp(+e.r || 0) - 0.5) * z * 0.34, t = z * 0.09 * (q.i % 2 ? 1 : -1), A = e.dir === 'h' ? [d * H, t, off] : e.dir === 'v' ? [d * z * 0.27, up * H * 0.8, 0] : [d * H * 0.97, k * H * 0.56, 0];
        put(q.x - A[0], q.y + A[2] - A[1], w * 0.9); mid.push(pts.length); put(q.x, q.y + A[2], w * 1.12); put(q.x + A[0], q.y + A[2] + A[1], w * 0.9);
      }
      if (r && r.k !== q.k) { const x = d > 0 ? Math.min(WW - 6, q.x + q.cw * 0.5 + 3) : Math.max(10, q.x - q.cw * 0.5 - 4); put(x, (q.y + r.y) / 2, (w + thick(r.s)) / 2); }
    });
    const end = done[done.length - 1]; if (end && !lost) { const w = thick(end.s); if (o.out) { put(end.x + end.dir * end.cw * 0.6, end.y - RH * 0.08, w * 1.1); put(end.dir > 0 ? WW + 12 : -12, end.y - RH * 0.16, w); } else { const p = pts[pts.length - 1]; put(p[0] + end.dir * 7, p[1] + 1, 0.7); } }
    /* one smooth run through all of it, and how far along it every stop is */
    const run = [], far = [], at0 = []; pts.forEach((b, i) => { const c = pts[i + 1], a = pts[i - 1] || b; if (mid.includes(i)) at0.push(run.length); if (!c) { run.push(b); return; } const e = pts[i + 2] || c, l = Math.hypot(c[0] - b[0], c[1] - b[1]), la = Math.hypot(b[0] - a[0], b[1] - a[1]) || l, le = Math.hypot(e[0] - c[0], e[1] - c[1]) || l, n = Math.max(1, Math.ceil(l / 4)), T = (j, u, v, m, o2) => (v[j] - u[j]) * l / (m + o2 || 1);
      for (let q = 0; q < n; q++) { const t = q / n, t2 = t * t, t3 = t2 * t, f = (j) => (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * T(j, a, c, la, l) + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * T(j, b, e, l, le); run.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } });
    run.forEach((p, i) => far.push(i ? far[i - 1] + Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0)); const long = far[far.length - 1] || 0, whole = canvas(WW * D, HH * D), gw = whole.getContext('2d'); gw.scale(D, D);
    if (run.length > 1) { const s = (k) => run.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)},${(p[2] + k).toFixed(1)}`).join(' '); brush(s(3.4), { seed: 5900, rough: 0.8, step: 4 }).fill(gw, PAPER); brush(s(0), { seed: 5901, rough: 0.7, step: 4 }).fill(gw, C.blue); }
    const base = () => {
      for (const g of [gf, gt]) g.clearRect(0, 0, WW, HH);
      /* what never happened: a dotted line in pencil, and whoever is still waiting at the end of it */
      if (end && rest.length) { const last = rest[rest.length - 1], x0 = end.x + end.dir * size(end) * 0.62, x1 = last.x - last.dir * size(last) * 0.6; gf.fillStyle = '#8c8176'; for (let x = x0; (x1 - x) * end.dir > 0; x += end.dir * 7.5) { gf.beginPath(); gf.arc(x, end.y + (last.y - end.y) * (x - x0) / (x1 - x0 || 1) + noise1(x * 0.1, 3), 1.25, 0, TAU); gf.fill(); } rest.slice(0, -1).forEach((q) => { gf.fillStyle = C.paper; gf.beginPath(); gf.arc(q.x, q.y, 5.4, 0, TAU); gf.fill(); ringed(gf, q.x, q.y, 4.6, 2.2, '#8c8176', 5910 + q.i); }); }
      spots.forEach((q) => {
        const s = q.s, z = size(q); if (!s) { if (q.last && o.boss) print(gf, o.boss, true, q.x, q.y, Math.min(z, 58) * 0.9, { rot: 0.04 }); return; }
        if (s.foe && R.SUBJECTS[s.foe]) { print(gf, s.foe, s.kind === 'boss', q.x, q.y, z); if (s.end === 'out') { gt.save(); gt.translate(q.x + z * 0.18, q.y + z * 0.2); gt.rotate(-0.12); form('-13,-8! 12,-9! 13,8! -12,9!', { w: [0.7, 1.8], seed: 5911, step: 3 }).draw(gt, PAPER, C.ink); BT.Type.small(gt, 'Mom', 0, 0.5, 13, C.blue, 'center', 'Hand'); gt.restore(); } return; }
        token(gt, s, q.x, q.y, round);
      });
      rows.forEach((row, k) => { const p = row[0].period, y = 5 + RH * (k + 0.5) + (k ? 0 : 4); if (p === 5 && BT.Paper) BT.Paper.doodle(gt, 'crown', 17, y - 1, 17, C.ink, -0.12); else BT.Type.small(gt, String(p > periods() ? p - periods() : p), 16, y, 22, p > periods() ? C.hot : C.ink, 'center', 'Hand'); });      // written in the margin: which period
    };
    const shots1 = () => done.filter((q) => q.s.foe).map((q) => shot(q.s.foe, q.s.kind === 'boss')).concat(o.boss ? [shot(o.boss, true)] : []).filter((e) => e && !e.ready).map((e) => e.wait); base(); const missing = shots1(), ready = missing.length ? Promise.all(missing).then(() => { if (cf.width) base(); }) : Promise.resolve();
    /* the pen comes this far. A wide pencil opens the way, what is under it is the finished line. Only the corner of the paper where something is new is touched */
    let been = 0; const draw = (l) => {
      if (l >= long) { gl.clearRect(0, 0, WW, HH); gl.drawImage(whole, 0, 0, WW, HH); return; } const from = been; while (been < run.length - 1 && far[been + 1] <= l) been++; if (been === from) return;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = from; i <= been; i++) { x0 = Math.min(x0, run[i][0]); x1 = Math.max(x1, run[i][0]); y0 = Math.min(y0, run[i][1]); y1 = Math.max(y1, run[i][1]); } x0 = Math.max(0, Math.floor(x0 - 11)); y0 = Math.max(0, Math.floor(y0 - 11)); const w = Math.min(WW, Math.ceil(x1 + 11)) - x0, z = Math.min(HH, Math.ceil(y1 + 11)) - y0; if (w <= 0 || z <= 0) return;
      gl.save(); gl.beginPath(); gl.rect(x0, y0, w, z); gl.clip(); gl.clearRect(x0, y0, w, z); gl.lineWidth = 19; gl.lineJoin = 'round'; gl.beginPath(); for (let i = 0; i <= been; i++) gl[i ? 'lineTo' : 'moveTo'](run[i][0], run[i][1]); gl.stroke(); gl.globalCompositeOperation = 'source-in'; gl.drawImage(whole, 0, 0, WW, HH); gl.restore();
    };
    const ring = (u) => { gs.clearRect(0, 0, WW, HH); if (lost && end && end.s.foe) ringed(gs, end.x, end.y, size(end) * 0.56, Math.max(3.4, size(end) * 0.085), RED, 5920, u); };
    let over = null, drawn1 = false; const rush = () => { if (!drawn1) { drawn1 = true; draw(long); whole.width = 0; } ring(1); if (over) { const f = over; over = null; f(); } };
    const el = h('div.way', { role: 'img', 'aria-label': 'Your way, one line all day. ' + all.map((row) => `${where(row[0].period)}: ${row.map((s) => tell(s)).join(' ')}`).join(' '), style: `width:${WW}px;height:${HH}px` }, cf, cl, ct, cs);
    el.finish = rush; el.again = base; el.stops = done; el.ready = ready; el.layers = [cf, cl, ct, cs];
    el.play = (each) => new Promise((ok) => {
      over = ok; if (calm() || drawn1 || !long) { rush(); return; } const T = U.clamp(done.length * 130, 620, 2100), after = lost ? 300 : 60, t0 = performance.now(); let at = 0;
      const go = () => { if (!over || !cl.width) return; const t = performance.now() - t0, u = Math.min(1, t / T), l = long * (u < 0.7 ? u * 1.12 : 0.784 + 0.216 * Math.sin((u - 0.7) / 0.3 * Math.PI / 2)); draw(l); while (at < done.length && far[at0[at]] <= l + 1) { if (each) each(done[at].s, at, done.length); at++; } if (t > T) ring(Math.min(1, (t - T) / after)); if (t >= T + after) rush(); else requestAnimationFrame(go); }; go();
    });
    el.addEventListener('click', (e) => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) * WW / b.width, y = (e.clientY - b.top) * HH / b.height; let best = null, d = 34; done.forEach((q) => { const l = Math.hypot(q.x - x, q.y - y); if (l < d) { d = l; best = q; } }); if (best && o.pick) o.pick(best.s); });
    return el;
  }
  /* the stops where nobody hit you: a round of paper with a sign on it. The signs are the ones on the map, once somebody has drawn them */
  function token(g, s, x, y, r) {
    const id = { event: 'node_event', eddie: 'node_eddie', study: 'node_study' }[s.kind]; g.save(); g.translate(x, y); if (art(id)) { BT.Icons.draw(g, id, 0, 0, r * 2.5, { palette: 'color' }); if (s.kind !== 'study') { g.restore(); return; } }
    else { const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, q = r * (1 + 0.09 * noise1(i * 1.7, 9)); p.push(`${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`); } form(p.join(' '), { w: [0.9, 2.6], seed: 5930, step: 2, rough: 0.3 }).draw(g, s.kind === 'eddie' ? C.accent : s.kind === 'study' ? '#8fbab2' : PAPER, C.ink); if (s.kind === 'event') BT.Type.text(g, '?', 0.5, 0.5, r * 1.6, C.hot, { align: 'center', dry: false }); else if (s.kind === 'eddie') { g.scale(r / 44, r / 44); BT.Hud.paintCandy(g, { pale: PAPER, hot: C.hot, ink: C.ink }); } }
    if (s.kind === 'study') { g.rotate(-0.12); if (s.end === 'studied') BT.Type.text(g, 'A+', 0, 0, r * 1.05, C.blue, { align: 'center', dry: false }); else { BT.Type.small(g, 'z', -r * 0.34, r * 0.26, r * 1.25, C.ink, 'center', 'Hand'); BT.Type.small(g, 'z', r * 0.34, -r * 0.3, r * 0.95, C.ink, 'center', 'Hand'); } } g.restore();
  }
  const where = (p) => (p > periods() ? `Summer School, period ${p - periods()}` : W.map && W.map.period[p] ? W.map.period[p].name : `Period ${p}`);
  /* one stop in one breath */
  function tell(s) {
    const n = s.foe && who(s.foe, s.kind === 'boss'), cost = s.lost > 0 ? `Cost you ${many(s.lost, 'heart')}.` : s.end === 'won' ? 'Did not cost you a thing.' : '';
    if (s.foe) return s.end === 'lost' ? `${n}. That is where it ended.` : s.end === 'out' ? `${n}. Mom wrote a note.` : `${s.kind === 'detention' ? 'Detention, ' : ''}${n}. ${cost}`.trim();
    if (s.kind === 'event') { const e = (W.events || {})[s.event]; return `${e ? e.title : 'Something in the hallway'}.${s.lost > 0 ? ' ' + cost : ''}`; } if (s.kind === 'eddie') return `Eddie. ${s.bought ? `You bought ${s.bought === 1 ? 'one thing' : word(s.bought) + ' things'}.` : 'You only looked.'}`;
    return s.kind === 'study' ? `Study Hall. ${s.end !== 'studied' ? 'You slept.' : s.learned && (W.moves || {})[s.learned] ? `You practiced the ${W.moves[s.learned].name}.` : s.learned && R.TRINKETS[s.learned] ? `Your ${thing(s.learned)} got a better grade.` : 'You learned something.'}` : '';
  }

  // ================================================================ the red pen
  /* What the teacher writes next to your last page. Every one of these is a fact with a face on: R.hindsight has played it out.
     {d} what that square would have done, {l} what they had left when it mattered, {t} your best hit on that page, {n} turns ago, {p} how much of them was left */
  const NOTES = {
    win: ['Here. {d}. You needed {l}.', 'This one: {d}. You needed {l}.', 'You needed {l}. This was {d}. See me.'],
    here: ['Here. {d}. That was all of it.', 'This one: {d}. See me.'],
    earlier: ['Here, {n} earlier. That was the whole page.', '{N} earlier. Here. Done. You kept going.', '{N} too late. It was here.'],
    took: ['Their next O was here, in pencil. Take the square.', 'They wrote down where. You had a pen.', 'Here. It was in pencil the whole time.'],
    had: ['You were holding {t}. They had {l}. Slash.', '{t} on the page and {l} to go. All you had to do was slash.'],
    held: ['You were still holding {t}. It is no use to me.', '{t}, ready to go. What were you waiting for.'],
    alive: ['Here, and you live another turn.', 'Not brave, but alive. Here.', 'This one keeps you in school.'],
    close: ['One more like your {t} and it was over.', '{l} left. You hit for {t} once. Twice was plenty.', 'You hit for {t}. Then you stopped. Why did you stop.'],
    bell: ['The bell did this. Finish sooner.', 'School was over. You were still drawing.', 'The bell bites. Do not be there when it rings.'],
    far: ['{p} left. Bigger hits, not more turns.', '{p} left. Two lines at once. It is allowed.', '{p} left. Raise one thing three times, not three things once.', '{p} left. Press harder. That is the whole secret.'],
    done: ['Here. {d}. Class dismissed.', '{d}, right here. I am keeping this page.', 'This square. {d}. I have nothing to add.'],
    odd: ['Not with an X, but I will allow it.', 'I did not see how. I am not going to ask.'],
  };
  const pick = (list, s) => list[((s.seed || 0) + (s.turns || 0)) % list.length];
  function noteFor(pen, s, foe) {
    const kind = pen.kind === 'alive' && pen.took ? 'took' : pen.kind === 'win' && !pen.need ? 'here' : pen.kind, ago = `${word(pen.back || 1)} ${pen.back === 1 ? 'turn' : 'turns'}`, left = foe ? foe.hp : pen.left, max = foe ? foe.max : pen.max;
    return (NOTES[kind] ? pick(NOTES[kind], s) : pen.note || '').replace('{d}', fmt(pen.damage || 0)).replace('{l}', fmt(pen.kind === 'win' ? pen.need : left)).replace('{t}', fmt(pen.top || (foe && foe.top) || 0)).replace('{n}', ago).replace('{N}', cap(ago)).replace('{p}', cap(share(left / max)));
  }
  /* the page as it lies there, without the margin */
  const pageOf = (D) => ({ rows: D.size.rows, cols: D.size.cols, cells: D.cells.filter((c) => !c.margin).map((c) => ({ r: c.r, c: c.c, m: c.m, stain: c.stain, hole: c.hole })), plan: D.over ? [] : D.plan.places.map((q) => ({ r: q.r, c: q.c })) });
  /* a line that was loaded when it ended: what it would have done. Nothing hurts like that, so it comes before anything else the red pen knows */
  const heldOf = (run) => {
    try { const D = run && run.duel; if (!D || D.over !== 'loss' || !R.loaded) return null; const q = JSON.parse(JSON.stringify(run)); q.over = q.duel.over = null; q.hearts = Math.max(1, q.hearts); const L = R.loaded(q); return L.total > 0 ? { kind: L.ends === 'it' ? 'had' : 'held', top: L.total, left: D.foe.hp, max: D.foe.hpMax, lines: L.lines.map((l) => l.cells.map((c) => [c.r, c.c])), page: pageOf(D) } : null; } catch (e) { return null; }
  };
  /* no pen, or one that found nothing to say (the tape is not saved, so a day that died and was closed has none): the page as it ended and the facts everybody has */
  UI.plainPen = (run, s) => {
    const D = run && run.duel; if (!D || !D.foe || !D.size || !s.death || D.over === 'win') return null; const F = D.foe, top = D.topTap || D.topHit || 0, ph = R.TUNING && R.TUNING.phases, up = F.boss && ph && (ph[F.subject === 'principal' ? 'principal' : 'boss'] || []).length >= (F.phase || 1);
    return { kind: s.death.src === 'bell' ? 'bell' : top && F.hp <= top && !up ? 'close' : 'far', left: F.hp, max: F.hpMax, top, page: pageOf(D) };
  };
  /* a page won by the last thing you did: played again to be sure. If something else finished them there is a page but no ring */
  UI.finisher = (tape) => {
    const t = tape && tape[tape.length - 1]; if (!t || !t.run) return null;
    try {
      const run = JSON.parse(t.run), D = run.duel, page = pageOf(D), left = D.foe.hp, max = D.foe.hpMax, ev = R.place(run, t.r, t.c);
      const damage = R.tapTotal ? R.tapTotal(ev) : ev.reduce((n, e) => n + (e.t === 'score' ? e.damage : 0), 0), mine = run.duel.over === 'win' && damage > 0;
      return mine ? { kind: 'done', r: t.r, c: t.c, back: 0, damage, left, max, top: damage, foe: D.foe.name, page } : { kind: 'odd', left, max, top: 0, foe: D.foe.name, page };
    } catch (e) { return null; }
  };

  /* the page as it lay there, small. Then the ring, which is drawn while you watch */
  function pagePic(pen, W) {
    const P = pen.page, D = K.dpr(), q = Math.min((W - 16) / P.cols, (W - 16) / P.rows), w = q * P.cols, hh = q * P.rows, cv = canvas(W * D, (hh + 16) * D), top = canvas(W * D, (hh + 16) * D), x0 = (W - w) / 2, y0 = 8, at = (r, c) => [x0 + (c + 0.5) * q, y0 + (r + 0.5) * q];
    const g = cv.getContext('2d'); g.scale(D, D); const sheet = (d) => blot(`${x0 - 6 + d},${y0 - 6 + d}! ${x0 + w * 0.5 + d},${y0 - 5 + d} ${x0 + w + 6 + d},${y0 - 7 + d}! ${x0 + w + 5 + d},${y0 + hh * 0.6 + d} ${x0 + w + 6 + d},${y0 + hh + 5 + d}! ${x0 + w * 0.4 + d},${y0 + hh + 6 + d} ${x0 - 5 + d},${y0 + hh + 6 + d}!`, { seed: 5200, rough: 0.8 });
    const paper = sheet(0); paper.fill(g, '#fffaf0');
    /* what had soaked in lies there the way it lay on the real page */
    const St = BT.Board.Stain, wet = P.cells.filter((c) => c.stain && !c.hole), way = (c) => (c.r * 7 + c.c * 13 + 3) * 53, deep = (c) => c.stain && !c.hole && St.look(c.stain).edge;
    g.save(); paper.clip(g); g.globalCompositeOperation = 'multiply'; wet.forEach((c) => St.soaked(g, ...at(c.r, c.c), q, c.stain, way(c))); g.globalCompositeOperation = 'source-over'; wet.forEach((c) => { if (St.look(c.stain).q && !c.m) St.glint(g, ...at(c.r, c.c), q, way(c)); }); g.restore();
    for (let i = 1; i < P.cols; i++) brush(`${x0 + i * q + 1},${y0 - 1},1.6 ${x0 + i * q - 0.6},${y0 + hh / 2},2.8 ${x0 + i * q + 0.4},${y0 + hh + 1},1.4`, { seed: 5220 + i, rough: 0.4 }).fill(g, C.ink);
    for (let i = 1; i < P.rows; i++) brush(`${x0 - 1},${y0 + i * q},1.5 ${x0 + w / 2},${y0 + i * q + 0.8},2.8 ${x0 + w + 1},${y0 + i * q - 0.6},1.4`, { seed: 5240 + i, rough: 0.4 }).fill(g, C.ink);
    const cross = (g, x, y, z, s, col, k = 1) => merge(brush(`${x - z},${y - z * 0.94},${q * 0.09 * k} ${x},${y + z * 0.06},${q * 0.17 * k} ${x + z},${y + z},${q * 0.08 * k}`, { seed: s, rough: 0.6, step: 2 }), brush(`${x + z * 0.94},${y - z},${q * 0.08 * k} ${x + z * 0.05},${y},${q * 0.16 * k} ${x - z},${y + z * 0.92},${q * 0.09 * k}`, { seed: s + 1, rough: 0.6, step: 2 })).fill(g, col);
    const round = (g, x, y, z, s, col, k) => { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 11.4 * TAU - 1.2, r = z * (1 + 0.05 * noise1(i * 1.3, s)); p.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)},${(q * k * (0.75 + 0.5 * Math.abs(Math.sin(a)))).toFixed(1)}`); } brush(p.join(' '), { seed: s, rough: 0.5, step: 2 }).fill(g, col); };
    P.cells.forEach((c) => {
      const [x, y] = at(c.r, c.c), s = 5260 + c.r * 9 + c.c;
      if (c.hole) { const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = q * (i % 2 ? 0.44 : 0.33); p.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}!`); } blot(p.join(' '), { seed: s, step: 3 }).fill(g, C.ink); return; }
      if (c.m && deep(c)) { if (c.m === 'X') cross(g, x, y, q * 0.29, s, '#fffaf0', 1.7); else round(g, x, y, q * 0.29, s, '#fffaf0', 0.24); }
      if (c.m === 'X') cross(g, x, y, q * 0.27, s, C.blue); else if (c.m === 'O') round(g, x, y, q * 0.29, s, RED, 0.13);
    });
    (P.plan || []).forEach((c) => { const [x, y] = at(c.r, c.c); if (P.cells.some((k) => k.r === c.r && k.c === c.c && k.stain)) round(g, x, y, q * 0.265, 5300 + c.c, '#fffaf0', 0.13); round(g, x, y, q * 0.27, 5300 + c.c, '#6d635a', 0.055); round(g, x + 0.6, y - 0.5, q * 0.25, 5310 + c.c, '#8c8176', 0.04); });
    /* the pen: once round the square and a bit over, with the X that should have been there */
    const o = top.getContext('2d'), ringed = pen.r !== undefined && pen.r !== null && !/close|far|bell|odd|had|held/.test(pen.kind), under = (pen.lines || []).filter((l) => l.length > 1);
    const ring = (u) => {
      o.setTransform(D, 0, 0, D, 0, 0); o.clearRect(0, 0, W, hh + 16);
      if (under.length) { under.slice(0, 3).forEach((l, i) => { const [x, y] = at(...l[0]), [x1, y1] = at(...l[l.length - 1]), n = Math.hypot(x1 - x, y1 - y) || 1, e = q * 0.42, a = [x - (x1 - x) / n * e, y - (y1 - y) / n * e], b = [x1 + (x1 - x) / n * e, y1 + (y1 - y) / n * e], v = U.clamp(u * under.length - i); if (v) brush(`${a[0]},${a[1]},2 ${a[0] + (b[0] - a[0]) * v * 0.5},${a[1] + (b[1] - a[1]) * v * 0.5 + 1.5},4.4 ${a[0] + (b[0] - a[0]) * v},${a[1] + (b[1] - a[1]) * v},2`, { seed: 5330 + i, rough: 0.6, step: 3 }).fill(o, RED); }); return; }
      if (!ringed) return; const [x, y] = at(pen.r, pen.c), n = Math.max(3, Math.round(26 * u)), p = [];
      const X = Math.min(W - q * 0.62 - 3, Math.max(q * 0.62 + 3, x)), Y = Math.min(hh + 13 - q * 0.6, Math.max(q * 0.6 + 3, y)), z = q * 0.66;
      o.globalAlpha = pen.kind === 'done' ? 1 : 0.62 * Math.min(1, u * 1.6); cross(o, x, y, q * 0.27, 5290, C.blue, 0.9); o.globalAlpha = 1;
      for (let i = 0; i < n; i++) { const v = i / 25, a = -2.3 + v * TAU * 1.16, r = z * (0.94 + 0.1 * v); p.push(`${(X + Math.cos(a) * r * 1.04).toFixed(1)},${(Y + Math.sin(a) * r * 0.97).toFixed(1)},${(1.8 + 2.4 * Math.sin(Math.min(1, v * 1.05) * Math.PI)).toFixed(1)}`); }
      brush(p.join(' '), { seed: 5280, rough: 0.5, step: 2 }).fill(o, RED);
    };
    for (const c of [cv, top]) { c.style.width = W + 'px'; c.style.height = hh + 16 + 'px'; }
    const where = ringed ? `Row ${pen.r + 1}, column ${pen.c + 1} is ringed.` : ''; const el = h('div.oldpage', { role: 'img', 'aria-label': `The page, ${P.rows} by ${P.cols}. ${where}`, style: `width:${W}px;height:${hh + 16}px` }, cv, top);
    el.pen = () => { if (!ringed && !under.length) return; if (calm()) { ring(1); return; } sfx('draw_o', { vol: 0.8 }); const t0 = performance.now(), go = () => { const u = Math.min(1, (performance.now() - t0) / 250); if (!top.width) return; ring(u); if (u < 1) requestAnimationFrame(go); }; go(); };
    return el;
  }

  /* their health and yours to give: what was left of them in red, how far your best hit reaches in blue. The longer line is the joke */
  function barFor(foe) {
    const part = U.clamp(foe.hp / foe.max), reach = foe.top ? Math.min(1, foe.top / foe.max) : 0, over = foe.top > foe.max, el = h('div.hpbar', h('span.st')), tag = el.firstChild;
    if (foe.top) { tag.append('best hit here ', h('b', fmt(foe.top))); if (reach > 0.5) tag.style.right = Math.max(0, (1 - reach) * 100) + '%'; else tag.style.left = `calc(${reach * 100}% + 9px)`; } else if (part === 1) tag.append('not a scratch');
    K.attach(el, (g, w, hh, s) => {
      brush(`0,7,10 ${w * 0.4},6,13 ${w},7,10`, { seed: s, rough: 1, dry: 0.04 }).fill(g, C.soot);
      const x = Math.max(5, part * w); if (part > 0) { g.save(); g.beginPath(); g.rect(-4, -4, x + 4, 24); g.clip(); brush(`-3,7,11 ${w * 0.4},6,14 ${w + 4},7,11`, { seed: s, rough: 1 }).fill(g, C.red); g.restore(); }
      if (reach) { const r = Math.max(6, reach * w); merge(brush(`0,18.5,2 ${r * 0.5},18,3.6 ${r},18.5,3`, { seed: s + 2, rough: 0.6 }), over ? brush(`${r - 9},12,2 ${r + 2},18.5,4! ${r - 9},25,2`, { seed: s + 3 }) : brush(`${r},-3,3 ${r + 0.6},10,4 ${r},24,3`, { seed: s + 3, rough: 0.6 })).fill(g, C.blue); }
    }, { bleed: 6, seed: 'hp' + foe.name });
    return el;
  }

  // ================================================================ what to want next
  /* how far today got with it: [share, how to say so] */
  function progress(id, run) {
    const st = run.stats, f = R.FEATS[id]; if (id === 'graduate') { const n = wonIn(wayOf(run)).filter((s) => s.kind === 'boss').length; return [n / 5, n ? `You got past ${word(n)} ${n === 1 ? 'boss' : 'bosses'}.` : '']; } if (/^hit/.test(id) && f.need) return [Math.log10(Math.max(1, st.bestHit)) / Math.log10(f.need), st.bestHit ? `Best today: ${fmt(st.bestHit)}.` : ''];
    if (!f.at) return [0, '']; let q; try { q = f.at(run); } catch (e) { return [0, '']; } if (!q || !q[0]) return [0, '']; return [q[0] / q[1], id === 'aplus' ? `You got to ${R.GRADES[q[0]]}.` : `You got to ${q[0]}.`];
  }
  UI.nearest = (run, not) => {
    const m = UI.meta.get(), has = (id) => m.feats.includes(id) || (run.feats || []).includes(id), all = [], st = wayOf(run).length;
    /* something you own and have not been through a day with. What you had with you today comes first */
    UI.meta.line(m).filter((id) => UI.meta.has(id, m)).forEach((id) => { const at = m.patches[id], mine = id === run.kit; if ((at === undefined && mine) || (mine && at < 8 && m.honors > at)) all.push({ key: 'patch:' + id, kind: 'patch', kit: id, level: at, title: kitName(id), text: at === undefined ? 'Survive one day with it.' : `${at ? R.HONORS[at - 1].name : 'Number one'} is sewn on. Next: ${R.HONORS[at].name}.`, got: st ? `You made it to ${where(run.period).toLowerCase()}.` : '', u: U.clamp(st / 26, 0, 0.97), w: 0.55 }); });
    Object.values(R.FEATS).forEach((f) => { if (has(f.id) || f.life) return; const [u, got] = progress(f.id, run); all.push({ key: 'star:' + f.id, kind: 'star', title: f.name, text: f.text, got, u: U.clamp(u, 0, 0.97), w: U.clamp(u, 0, 0.97) }); });
    all.sort((a, b) => b.w - a.w); return all.find((o) => o.key !== not) || all[0] || null;
  };
  /* sewn on by somebody's grandmother, who has questions */
  UI.patch = (level, size = 56) => {
    if (level === undefined || level === null) return null; const D = K.dpr(), cv = canvas(size * D, size * D), g = cv.getContext('2d'), z = size / 64 * D, col = [C.accent, C.hot, C.blue, '#1f7a3a', C.deep, '#6a2bb0', '#e0288a', C.ink, C.red][level] || C.accent, on = level ? C.paper : C.ink; g.scale(z, z); g.translate(32, 32); g.rotate(-0.12);
    const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push(`${(Math.cos(a) * 25).toFixed(1)},${(Math.sin(a) * 24).toFixed(1)}`); } form(p.join(' '), { w: [1.6, 3.6], seed: 5400 + level, step: 3 }).draw(g, col, C.ink);
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + 0.1; brush(`${Math.cos(a) * 20},${Math.sin(a) * 19},1 ${Math.cos(a) * 24.5},${Math.sin(a) * 23.5},2.6 ${Math.cos(a) * 29},${Math.sin(a) * 28},1`, { seed: 5410 + i, step: 2 }).fill(g, on); }
    if (level) { const t = R.HONORS[level - 1].name.replace('Honors ', ''); BT.Type.text(g, t, 0, 1, Math.min(24, 30 / K.measure(t)), on, { align: 'center' }); } else blot('0,-14! 4.3,-4.3! 14,-4.1! 6.3,2.4! 9.3,12.5! .4,6.9! -8.8,12.9! -6,2.2! -14,-3.7! -4.1,-4.5!', { seed: 5430, step: 2 }).fill(g, on);
    cv.style.width = cv.style.height = size + 'px'; cv.className = 'patch'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', level ? 'Patch: ' + R.HONORS[level - 1].name : 'Patch'); return cv;
  };

  // ================================================================ dares
  /* A day is a seed, something under your arm and a level, so it fits in a link and needs nobody in between:
       #d2-<seed, base 36>-<kit>-<honors><grade>-<period><stop>-<who got them>-<percent left>  and, if they had dug something up that morning, -<thing>-<grade>
                                 f or r before the honors: it was the first day of their life, or one on which everybody had heard about them (UI.meta.start)
       #h2-<yyyymmdd>-<grade>-<period><stop>-<percent left>      homework: no kit, no name, and so nothing is given away
     The 2 is the year the school was built the way it is now. Another number, or a link from before there were numbers, is a day that is gone.
     A link comes from strangers: every part is looked up in the game's own lists or is a small number, and nothing in it is ever shown or run as it stands */
  const YEAR = 2, MARKS = ['F', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+', 'S', 'S+'], HOW = /^#d(2)-([0-9a-z]{1,7})-([A-Za-z]{1,20})-([fr]?[0-8])([0-9a-e])-([1-5][1-9]|0)-([A-Za-z]{1,20})-([0-9]{1,3})(?:-([A-Za-z]{1,24})-([0-3]))?$/, HOMEWORK = /^#h(2)-([0-9]{8})-([0-9a-e])-([1-5][1-9]|0)-([0-9]{1,3})$/, LINK = /^#(?:dare|homework|[dh]([0-9]{1,3}))-/;
  const address = () => { if (BT.HOME) return String(BT.HOME).split('#')[0]; try { return location.protocol === 'https:' && window.top === window ? location.origin + location.pathname : ''; } catch (e) { return ''; } };
  /* how far a day got, as one number that can be compared: 25 is the fifth stop of period 2, 0 is the front door */
  const farOf = (way, won) => { if (won) return 0; const rows = byPeriod(way), q = rows[rows.length - 1]; return q ? Math.min(5, q[0].period) * 10 + Math.min(9, q.length) : 11; }, further = (a, b) => (a === b ? 0 : a === 0 ? 1 : b === 0 ? -1 : a - b);
  const markOf = (g) => Math.max(0, MARKS.indexOf(g)).toString(36), percent = (foe) => (foe && foe.max ? Math.min(100, Math.max(foe.hp > 0 ? 1 : 0, Math.round(foe.hp / foe.max * 100))) : 0);
  /* what everybody brings to the homework of a day: something else every day, whether it is on your own bed yet or not. The rules know */
  UI.kitOf = (d) => { try { return R.newRun({ seed: 'daily-' + d, daily: d }).kit || 'backpack'; } catch (e) { return 'backpack'; } };
  UI.dare = {
    read(hash) {
      hash = String(hash === undefined ? location.hash : hash).slice(0, 140); let q = LINK.exec(hash); if (!q) return null; if (+q[1] !== YEAR) return { kind: 'old' }; q = HOW.exec(hash);
      if (q) { const seed = parseInt(q[2], 36), left = +q[8]; if (!(seed <= 4294967295) || !own(kits(), q[3]) || !(q[7] === 'nobody' || own(R.SUBJECTS, q[7])) || left > 100 || (q[9] && !own(R.TRINKETS, q[9]))) return null; return { kind: 'day', seed, kit: q[3], honors: +q[4].slice(-1), first: q[4][0] === 'f', rough: q[4][0] === 'r', grade: MARKS[parseInt(q[5], 36)], far: +q[6], foe: q[7] === 'nobody' ? null : q[7], left: left / 100, capsule: q[9] ? { id: q[9], grade: +q[10] } : null }; }
      q = HOMEWORK.exec(hash); if (!q) return null; const d = `${q[2].slice(0, 4)}-${q[2].slice(4, 6)}-${q[2].slice(6)}`, t = new Date(d + 'T00:00:00Z');
      return isNaN(t) || t.toISOString().slice(0, 10) !== d || d < '2025-01-01' || d > '2099-12-31' || +q[5] > 100 ? null : { kind: 'homework', date: d, grade: MARKS[parseInt(q[3], 36)], far: +q[4], foe: null, left: +q[5] / 100 };
    },
    hash(s, day) {
      const foe = day && day.foe, out = s.won || s.summer, far = day && day.far !== undefined ? day.far : farOf(wayOf(s), out), left = out ? 0 : percent(foe), c = day && day.capsule && own(R.TRINKETS, day.capsule.id) ? `-${day.capsule.id}-${U.clamp(day.capsule.grade | 0, 0, 3)}` : '';
      return s.daily ? `#h${YEAR}-${s.daily.replace(/-/g, '')}-${markOf(s.grade)}-${far}-${left}` : `#d${YEAR}-${(s.seed >>> 0).toString(36)}-${own(kits(), s.kit) ? s.kit : 'backpack'}-${day && day.first ? 'f' : day && day.rough ? 'r' : ''}${s.honors || 0}${markOf(s.grade)}-${far}-${(foe && !out && own(R.SUBJECTS, foe.id) && foe.id) || 'nobody'}-${left}${c}`;
    },
    write(s, day) { const a = address(); return a ? a + UI.dare.hash(s, day && day.duel ? dayOf(day) : day) : ''; },
    begin: (d) => (d.kind === 'homework' ? { seed: 'daily-' + d.date, daily: d.date, kit: UI.kitOf(d.date), honors: 0, practice: d.date !== UI.today() || !!(UI.meta.get().daily[d.date] && !UI.meta.get().daily[d.date].old), dare: { far: d.far, foe: null, left: d.left, grade: d.grade } } : { seed: d.seed, kit: d.kit, honors: d.honors, first: d.first, rough: d.rough, capsule: d.capsule, dare: { far: d.far, foe: d.foe, left: d.left, grade: d.grade } }),
    ask(d) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* framed: then it is asked again next time */ }
      if (d.kind === 'old') return ask({ label: 'An old dare', back: false, cls: 'dare' }, (p, ok) => {
        const slip = h('div.slip.leaf', h('div', h('p.big', 'This dare is from last year.'), h('p.tx', 'They have rebuilt the school since. Nobody sits where they used to sit, and nobody remembers who won.'), h('p.hand', 'Ask them for a new one.'))); leaf(slip, 'note', { seed: 'oldnote', folds: [1, 1], fill: '#ecd8a6', print: (g, S) => { BT.Paper.ring(g, S.w - 34, S.h - 40, { r: 38 }); BT.Paper.doodle(g, 'skull', S.w - 32, 34, 26, C.blue, 0.2); } }); p.append(head('A dare', { size: 38, close: () => ok(false) }), slip, h('div.foot', button('Fair enough', () => ok(false), { first: true, cls: 'most' })));
      });
      const m = UI.meta.get(), hw = d.kind === 'homework', done = hw && m.daily[d.date] && !m.daily[d.date].old, late = hw && d.date !== UI.today(), was = U.store.get('run', null), live = was && !was.over && was.v === 3 && (was.taps > 0 || wayOf(was).length > 1), out = d.far === 0, p5 = Math.floor(d.far / 10), kitId = hw ? UI.kitOf(d.date) : d.kit, boss = d.far % 10 === FULL(p5);
      return ask({ label: 'A dare', back: false, cls: 'dare' }, (p, ok) => {
        const foe = d.foe ? who(d.foe, boss) : null, say = out ? `Somebody survived this exact day.${!hw && R.HONORS[d.honors - 1] ? ` On ${R.HONORS[d.honors - 1].name}.` : ''} They have not stopped talking about it.` : `Somebody got ${an(d.grade)} on ${hw ? 'this homework' : 'this exact day'}. ${foe ? `${foe} got them` : 'It ended'} in ${p5 === 5 ? 'the long hallway' : 'period ' + p5}${d.left ? `, with ${share(d.left)} left` : ''}. Do better.`;
        const same = `${hw ? (late ? `It was due on ${nice(d.date)}. It will not count, but they will know.` : done ? 'You have handed this one in already. This would be a second try.' : 'Everybody gets the same day, and one try counts.') : 'Same map, same people, same luck.'} You bring ${(kits()[kitId] || {}).with || 'nothing'}${hw || UI.meta.has(kitId, m) ? '' : ', on loan'}.`;
        const st = K.stamp(d.grade, { size: 36, color: C.red, label: 'Grade ' + d.grade }), slip = h('div.slip.leaf', h('div.pc', d.foe ? snap(d.foe, boss, 104, out ? { crossed: 1 } : { ring: true }) : h('span.kitpic', kit(kitId, 104)), st), h('p.big', say)); leaf(slip, 'note', { seed: 'dare' + (d.seed || d.date), folds: [1, 1], lined: true }); if (d.foe) develop([[d.foe, boss]], () => slip.isConnected, () => { const c = slip.querySelector('.print'); if (c) c.again(); });
        p.append(...[head(hw ? 'Homework' : 'A dare', { size: 38 }), slip, h('p.tx', same), live ? h('p.tx.warn', 'It puts the day you are in the middle of in the bin.') : null, h('div.foot', button('Nope', () => ok(false), { kind: 'plain' }), button('Take the dare', () => ok(true), { first: true, cls: 'most' }))].filter(Boolean));
      });
    },
  };
  /* who sat there, what was left of them, and whether this day counts. UI.meta.finish writes the same thing into run.filing.day */
  function dayOf(run) { const D = run && run.duel, d = (run && run.death) || {}, there = D && D.foe && D.over !== 'win' && (!d.kind || FIGHT.test(d.kind)); return { foe: there || (D && D.foe && run.over === 'victory') ? { id: D.foe.subject, name: D.foe.name, boss: !!D.foe.boss, hp: D.over === 'win' ? 0 : D.foe.hp, max: D.foe.hpMax, round: R.roundOf(D.foe), top: D.topTap || D.topHit || 0 } : null, where: d.kind || null, practice: !!(run && run.practice), dare: (run && run.dare) || null, capsule: (run && run.capsule) || null, first: !!(run && run.first), rough: !!(run && run.rough) }; }

  // ================================================================ something to send
  const LAMENT = ['I am fine.', 'I would like my hearts back.', 'I have never liked circles.', 'I blame the pencil.', 'It was tic-tac-toe.', 'My mother has been informed.', 'I am not crying, it is ink.', 'Do not look at me.', 'I had it. I had it.', 'I was told this was a children\'s game.', 'I am in the parking lot now.', 'Ask me about my day.'];
  const BRAG = ['I beat a principal whose face is a clock. Nobody clapped.', 'I survived a whole day of school. It was tic-tac-toe.', 'I beat a school at tic-tac-toe and it is going on my résumé.', 'The principal has asked me to stop talking about it.'];
  /* whom you have crossed out, by name: three of them (the bosses first, they are what people have heard of) and how many more. On a day everybody gets nobody is given away: homework only counts them */
  function crossed(s, way) {
    if (s.daily) { const q = s.signs || UI.signs(way), n = q.replace(/[^x#]/g, '').length, b = q.replace(/[^X]/g, '').length; return [n && many(n, 'kid'), b && many(b, 'boss', 'bosses')].filter(Boolean).join(' and ') || 'nobody'; }
    const L = wonIn(way), all = [...new Set(L.map((q) => who(q.foe, q.kind === 'boss')))], big = new Set(L.filter((q) => q.kind === 'boss').map((q) => who(q.foe, true))), kids = all.filter((q) => !big.has(q)), top = [...big].slice(-3), few = all.length < 5 ? all : all.filter((q) => top.includes(q) || kids.slice(top.length - 3 || kids.length).includes(q)), more = all.length - few.length;
    return !few.length ? 'nobody' : more > 0 ? `${few.join(', ')} and ${more} more` : few.length > 1 ? `${few.slice(0, -1).join(', ')} and ${few[few.length - 1]}` : few[0];
  }
  /* four lines: what it was and the grade, who is crossed out, one sentence, the day itself */
  UI.shareText = (s, day) => {
    day = day && day.duel ? dayOf(day) : day || {}; const foe = day.foe, way = wayOf(s), late = wonIn(way).filter((q) => q.period > periods()).length, link = UI.dare.write(s, day), hit = s.bestHit ? ` My best hit was ${fmt(s.bestHit)}.` : '', p = (s.death && s.death.period) || s.period || 1;
    const them = !foe ? '' : s.daily ? (p === 5 ? 'The principal' : `The period ${Math.min(5, p)} ${foe.boss ? 'boss' : 'kid'}`) : foe.name, tale = s.won ? pick(BRAG, s) + (s.summer ? ` Then I stayed for summer school, for ${late ? 'another ' + many(late, 'fight') : 'no reason at all'}.` : hit) : s.death && them ? `${them} got me with ${s.daily ? share(foe.hp / foe.max) : fmt(foe.round ? foe.round.hp : foe.hp)} left${!s.daily && foe.round && foe.round.left ? ` and ${foe.round.left > 1 ? 'two rounds' : 'a round'} to go` : ''}.${hit} ${pick(LAMENT, s)}` : s.death ? `${s.death.kind && !FIGHT.test(s.death.kind) ? 'The hallway' : 'Somebody'} got me.${hit} ${pick(LAMENT, s)}` : `I left early. I had a thing.${hit}`;
    return [`${NAME().toUpperCase()}${s.daily ? ' homework, ' + nice(s.daily, true) + (day.practice ? ', second try' : '') : s.honors && R.HONORS[s.honors - 1] ? ', ' + R.HONORS[s.honors - 1].name : ''}: ${s.grade}`, `Crossed out: ${crossed(s, way)}.`, tale, link ? `${s.daily ? 'Everybody gets the same one.' : 'Same map, same people.'} Your turn: ${link}` : ''].filter(Boolean).join('\n');
  };
  /* straight from the tap. A page inside somebody else's page may not be allowed to: then it lies there, selected, and a long press does the rest */
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* refused, or an old phone */ }
    return ask({ label: 'Copy it yourself', back: false, cls: 'copyit' }, (p, done) => {
      const t = h('textarea', { readonly: true, rows: 7, 'aria-label': 'Your result' }); t.value = text; t.addEventListener('contextmenu', (e) => e.stopPropagation()); const box = h('div.slip.leaf', t); leaf(box, 'index', { seed: 'copyit', line: 999 });
      const all = () => { t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, 9999); }; t.addEventListener('click', all);
      const sub = h('p.sub', 'Hold your finger on it, then copy.'), top = head('Copy it', { size: 34, close: () => done(false) }); top.querySelector('.ttl').append(sub); p.append(top, box, h('div.foot', button('Done', () => done(false), { first: true, kind: 'plain' })));
      requestAnimationFrame(() => { all(); try { if (document.execCommand('copy')) sub.textContent = 'Copied, probably. If not, hold your finger on it.'; } catch (e) { /* the finger it is */ } });
    });
  }
  const copyButton = (label, text, o = {}) => { const b = button(label, async () => { const ok = await copy(text()); sfx(ok ? 'stamp' : 'tap'); if (!ok) return; b.querySelector('.t').textContent = 'Copied'; const s = b.querySelector('.s'); if (s) s.textContent = o.then || 'now ruin their day'; UI.live('Copied'); }, Object.assign({ kind: 'plain', seed: 'copyres' }, o)); return b; };

  // ================================================================ report card
  UI.css(`
    .rep .panel { overflow: hidden; gap: 9px; } .rep .page { flex: 1; min-height: 0; margin: 3px 2px -14px 0; position: relative; } .rep .page.hit { animation: hit .3s var(--slap); }
    .rep .inner { position: absolute !important; inset: 5px 5px 18px 0; padding: 13px 13px 14px 38px; display: flex; flex-direction: column; gap: 8px; color: var(--ink); } .rep .inner > * { flex: none; }
    .rep .what { font: 17px/1.1 FellSC; } .rep h2 { display: grid; justify-items: start; gap: 5px; margin: 5px 0 5px; } .rep .words { justify-items: start; } .rep .mark { position: absolute !important; right: 2px; top: 3px; width: 130px; height: 130px; pointer-events: none; }
    .rep .mark .slam { left: 50%; top: 50%; } .rep .mark.dry .slam { animation: none; }
    .rep .hpbar { height: 44px; margin: 0 4px 0 2px; } .rep .way { position: relative; margin-left: -36px; touch-action: pan-y; } .rep .way canvas { position: absolute; left: 0; top: 0; }
    .rep .why { font-size: 18px; line-height: 1.2; min-height: 22px; } .rep .why.told { font: 19px/1.12 Hand; color: var(--blue); } .rep .inner > [hidden] { display: none; }
    .rep .look { display: flex; gap: 13px; align-items: center; margin-left: -4px; } .rep .said { flex: 1; min-width: 0; display: grid; gap: 9px; align-content: center; } .rep .red { font: 23px/1.08 Hand; color: #c8201a; transform: rotate(-1.6deg); clip-path: inset(0 0 100% 0); text-wrap: balance; overflow-wrap: break-word; } .rep .red.on { clip-path: inset(-6px -8px -10px -6px); transition: clip-path .3s linear; }
    .rep .portrait { padding: 12px 16px 12px 14px; }
    .rep .strp { display: flex; gap: 11px; align-items: center; padding: 8px 0 2px; border-top: 2.5px solid var(--ink); font-size: 17px; line-height: 1.16; } .rep .strp .pc { flex: none; display: grid; place-items: center; min-width: 44px; } .rep .strp .nm { font-size: 20px; } .rep .strp .stk1 { display: inline-flex; } .rep .strp .stk1 canvas + canvas { margin-left: -17px; }
    .rep .rows { display: grid; gap: 1px; } .rep .rw { display: flex; align-items: baseline; gap: 8px; min-height: 26px; font-size: 18px; } .rep .rw b { font-family: Display; font-size: 20px; margin-left: auto; } .rep .rw .tag { color: var(--blue); margin: 0; } .rep .rw.best b { color: var(--blue); }
    .rep .had { border-top: 2.5px solid var(--ink); padding-top: 9px; display: grid; gap: 10px; } .rep .hd1 { font: 17px/1.1 FellSC; } .rep .five { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px 4px; justify-items: center; } .rep .five > span { display: grid; justify-items: center; gap: 4px; font: 16px/1 Display; color: #c8201a; min-width: 0; } .rep .five i { width: 40px; height: 40px; border: 2.5px dashed #b9ae9d; border-radius: 46% 54% 48% 52% / 53% 47% 55% 45%; margin: 3px; }
    .rep .stl { display: flex; align-items: center; gap: 11px; } .rep .stl .nm { font-size: 22px; } .rep .stl .tx { font-size: 16.5px; line-height: 1.14; }
    .rep .mvs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; } .rep .mvs > span { display: flex; align-items: center; gap: 7px; font: 17px/1 Fell; min-height: 26px; white-space: nowrap; } .rep .mvs .sign { margin-left: auto; }
    .rep .bit { display: flex; gap: 9px; align-items: center; font-size: 17px; line-height: 1.15; min-height: 44px; width: 100%; text-align: left; border-top: 2.5px solid var(--ink); padding-top: 4px; } .rep .bit > span { flex: 1; min-width: 0; } .rep .colophon { font: 16px/1.1 FellSC; color: #6d635a; text-align: center; padding-top: 6px; }
    .rep .more1 { position: absolute !important; left: 9px; bottom: 25px; width: 44px; height: 44px; display: grid; place-items: center; z-index: 1; } .rep .more1 .sign { transform: rotate(90deg); animation: nudge 2.6s 1s infinite; } .rep .more1[hidden] { display: none; } @keyframes nudge { 0%, 70%, 100% { translate: 0 0; } 78% { translate: 0 6px; } 86% { translate: 0 0; } 92% { translate: 0 3px; } }
    /* the one slip on the buttons */
    .hook2 { position: relative; z-index: 2; flex: none; min-height: 104px; margin: 0 -4px; padding: 16px 22px 20px calc(var(--pane) + 14px); color: var(--pale); display: flex; align-items: center; transform: rotate(-.8deg); } .hook2.wait { visibility: hidden; } .hook2.in { animation: hookin .34s var(--slap); }
    .hook2 .body { flex: 1; min-width: 0; display: grid; gap: 2px; } .hook2 .nm { font-size: 21px; line-height: 1.05; text-wrap: balance; } .hook2 .nm.big1 { font-size: 24px; } .hook2 .tx { font-size: 17px; line-height: 1.13; color: var(--pale); } .hook2 .tx b { color: var(--lit); } .hook2 .kd { color: var(--lit); } .hook2 > .pc { position: absolute !important; left: 0; top: 0; bottom: 0; width: var(--pane); display: grid; place-items: center; } .hook2 > .pc > * { grid-area: 1 / 1; } .hook2 .meter { height: 10px; margin: 6px 2px 0 0; }
    .rep .foot > .btn.huge { flex: 1; min-height: 64px; font-size: 32px; padding: 4px 20px 8px; } .rep .foot > .btn .t, .rep .foot > .btn .s { white-space: nowrap; } .rep .foot > .btn.huge .s { font-size: 17px; margin-top: 0; } .rep .foot.low { margin-top: -5px; gap: 8px; } .rep .foot.low > .btn { flex: 1 1 auto; font-size: 18.5px; min-height: 46px; padding-inline: 2px; }
    @media (max-height: 720px) { .rep .panel { gap: 7px; } .rep .inner { gap: 6px; padding-top: 11px; } .rep h2 { gap: 3px; margin: 3px 0 3px; } .rep .mark { width: 114px; height: 114px; } .rep .red { font-size: 21px; } .rep .hpbar { height: 42px; } .rep .foot > .btn.huge { min-height: 56px; font-size: 28px; } .rep .foot.low > .btn { min-height: 44px; } .rep .why { font-size: 17px; } .hook2 { min-height: 98px; padding-block: 14px 19px; } .hook2 .nm { font-size: 20px; } .hook2 .tx { font-size: 16px; line-height: 1.08; } }
    @media (min-height: 760px) { .hook2 { min-height: 122px; } .hook2 .nm { font-size: 23px; } .hook2 .nm.big1 { font-size: 26px; } .hook2 .tx { font-size: 18px; } }
    @media (max-width: 374px) { .rep .foot.low > .btn { font-size: 17px; padding-inline: 0; } .hook2 { padding-right: 16px; } }
    /* a dare, homework, and the result when the phone will not copy it for you */
    .slip.leaf { padding: 20px 18px 20px 18px; margin: 4px 0 2px; display: flex; gap: 16px; align-items: center; } .slip.leaf .pc { flex: none; display: grid; justify-items: center; } .slip.leaf .pc .stamp { margin: -38px -40px -10px 0; background: var(--paper); border-radius: 50%; transform: rotate(9deg); position: relative; } .slip.leaf .big { flex: 1; min-width: 0; font-size: 20px; line-height: 1.2; } .slip.leaf .hand { font-size: 21px; margin-top: 8px; } .slip.leaf .tx { font-size: 18px; margin-top: 6px; }
    .copyit textarea { width: 100%; border: 0; background: none; color: var(--ink); font: 17px/1.3 Fell; resize: none; outline: none; padding: 0; user-select: text; -webkit-user-select: text; -webkit-touch-callout: default; touch-action: auto; } .copyit textarea::selection { background: var(--accent); color: var(--ink); }
  `);
  function epitaph(s) {
    if (s.won) return s.summer ? 'Summer School got you in the end.' : ['You survived the whole day.', 'You beat a school at tic-tac-toe. Put it on your college application.', 'The school would like its pencil back.'][s.turns % 3];
    const d = s.death, n = (s.turns || 0) + (s.seed || 0); if (!d) return 'You left early. It has been noted.'; const f = d.subject && R.SUBJECTS[d.subject], w = f ? who(d.subject, d.boss) : 'Somebody', D = W.death || {};
    if (d.kind && !FIGHT.test(d.kind)) return ['The hallway did it. Nobody saw anything.', 'You did not even make it to class.', 'There will be an assembly about this.'][n % 3];
    if (d.kind === 'detention' && n % 2) return ['You were kept in. For good.', 'You went to Detention on purpose. Remember that.'][(n >> 1) % 2];
    const list = (D[d.src] || []).filter((q) => (f && f.special && d.boss) || !/\{special\}/.test(q)); return list.length ? W.put(list[n % list.length], { who: w, special: f && f.special ? f.special.name : '' }) : `${w} got you.`;
  }
  UI.deathLine = (run) => (run.daily && !run.practice ? 'Same time tomorrow?' : (R.line && R.line(run, 'rematch')) || 'Again?');
  /* the desk behind the card is painted in the colors of whoever put you there */
  const loud = (id, won) => (won ? { deep: C.accent, hot: C.hot, accent: C.paper, ink: C.ink } : id ? palette(id) : { deep: C.deep, hot: C.hot, accent: C.accent, ink: C.ink });
  const rays = (g, w, hh, s, P) => { g.fillStyle = P.deep; g.fillRect(-9, -9, w + 18, hh + 18); const q = rnd(s), x = w * 0.78, y = hh * 0.13; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2, d = 0.13 + q() * 0.05, L = hh * 1.3; blot(`${x},${y}! ${x + Math.cos(a - d) * L},${y + Math.sin(a - d) * L}! ${x + Math.cos(a + d) * L},${y + Math.sin(a + d) * L}!`, { seed: s + i, rough: 1.6, step: 14 }).fill(g, P.hot); } };
  function backdrop(el, id, won) {
    const P = loud(id, won);
    K.attach(el, (g, w, hh, s) => {
      rays(g, w, hh, s, P); const q = rnd(s + 7);
      const e = []; for (let i = 0; i <= 9; i++) e.push(`${(w / 9 * i * 1.05 - 8).toFixed(1)},${(hh - (short() ? 98 : 112) + q.range(-6, 6)).toFixed(1)}`); blot(`${e.join(' ')} ${w + 12},${hh + 12}! -12,${hh + 12}!`, { seed: s + 40, rough: 1.6, step: 5 }).fill(g, C.ink);
    }, { bleed: 8, seed: 'desk' + (id || '') });
  }
  const light = (c) => { const n = parseInt(c.slice(1), 16), f = (v) => { v /= 255; return v < 0.04 ? v / 12.9 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.21 * f(n >> 16) + 0.72 * f(n >> 8 & 255) + 0.07 * f(n & 255); }, apart = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* the slip over the buttons: a poster, torn off a wall. o: id (whose colors), pic or draw(g, w, h) in the loud half, title, text, extra */
  function slipOf(o) {
    const P = o.id ? palette(o.id) : { ink: C.ink, deep: C.deep, hot: C.hot, accent: C.accent, pale: C.paper }, pane = short() ? 100 : tall() ? 124 : 110, el = h('div.hook2', { style: `--pane:${pane}px;--lit:${apart(P.accent, P.ink) > 3 ? P.accent : P.pale};--pale:${P.pale}` }, o.pic ? h('span.pc', o.pic) : null, h('div.body', o.title, o.text ? h('p.tx', { html: o.text }) : null, o.extra));
    K.attach(el, (g, w, hh, s) => {
      if (BT.Paper) BT.Paper.paint(g, 'poster', w, hh, { seed: s, shadow: 3, colors: P, at: [pane * 0.5, hh * 0.52], quiet: [pane + 1, 8, w - pane - 13, hh - 17] }); else { const f = form(`0,3! ${w * 0.4},0 ${w},4! ${w - 2},${hh * 0.5} ${w + 1},${hh - 3}! ${w * 0.5},${hh} 2,${hh + 1}! 1,${hh * 0.5}`, { w: [2, 6], shade: 0.9, rough: 0.8, step: 6, seed: s }); f.draw(g, P.ink, C.ink); f.within(g, () => blot(`-9,-9! ${pane},-9! ${pane - 8},${hh + 9}! -9,${hh + 9}!`, { seed: s + 1, step: 6 }).fill(g, P.accent)); }
      if (o.draw) { g.save(); o.draw(g, pane, hh); g.restore(); }
    }, { bleed: 14, seed: 'hook' + (o.label || o.id || '') }); return el;
  }
  const headline = (s, foe) => { const gone = !s.won && !s.death, won = s.won && !s.summer; return [gone ? 'You left' : won ? 'You got out' : s.death && !foe ? 'The hallway' : foe ? foe.name : 'Somebody', gone ? 'early' : won ? `${many(s.hearts || 1, 'heart')} left` : s.death && !foe ? 'got you' : foe ? fmt(foe.hp) + ' left' : 'got you']; };
  /* the day as one picture, 1080 x 1350: who, how close, the one line, the grade. Drawn when somebody asks for it. On a day everybody gets nobody's face is given away, so homework has none */
  UI.dayPic = async (s, day) => {
    day = day && day.duel ? dayOf(day) : day || {}; const W0 = 360, H0 = 450, Z = 3, cv = canvas(W0 * Z, H0 * Z), g = cv.getContext('2d'), foe = day.foe, way = wayOf(s), won = s.won && !s.summer, gone = !s.won && !s.death, P = loud(foe && !gone ? foe.id : null, won), [name, left] = headline(s, foe), rows = Math.min(5, Math.max(1, byPeriod(way).length)), T = BT.Type; g.scale(Z, Z); rays(g, W0, H0, 77, P);
    blot(`-9,${H0 - 62} 90,${H0 - 58} 200,${H0 - 64} ${W0 + 9},${H0 - 57} ${W0 + 9},${H0 + 9}! -9,${H0 + 9}!`, { seed: 78, rough: 1.8, step: 5 }).fill(g, C.ink); const px = 13, pw = W0 - 26, ph = H0 - 66;
    g.save(); g.translate(px, 13); if (BT.Paper) BT.Paper.paint(g, 'corner', pw, ph, { seed: 79, shadow: 4, from: 5, line: 60, gap: 26, big: true }); else { g.fillStyle = PAPER; g.fillRect(0, 0, pw, ph); } g.restore();
    const room = 170, fit = (t, z) => Math.min(z, room / K.measure(t)); T.small(g, s.daily ? `Homework, ${nice(s.daily, true)}` : 'Report card', 53, 38, 17, C.ink, 'left', 'FellSC'); T.text(g, name, 53, 65, fit(name, 31), C.ink); T.text(g, left, 53, 98, fit(left, 41), won ? C.blue : C.red);
    const st = K.stamp(s.grade, { size: s.grade.length > 1 ? 50 : 56, color: C.red }), sw = parseFloat(st.style.width), sh = parseFloat(st.style.height); g.save(); g.translate(286, 78); g.rotate(-0.1); g.drawImage(st, -sw / 2, -sh / 2, sw, sh); g.restore();
    const tale = s.won ? 'One line, all day, and out.' : !way.length ? 'It was a short day.' : foe && s.death ? `One line, all day. Then ${foe.name}.` : 'One line, all day.', five = byPeriod(way).slice(-1).some((r) => r[0].period === 5), RH = Math.min(78, five ? 206 / (rows + 0.2) : 214 / rows), pic = wayPic(way, { W: pw - 20, row: RH, out: won, max: s.heartsMax || Math.max(1, ...way.map((q) => q.hearts || 0)), dpr: Z }); await pic.ready; pic.finish(); const ww = parseFloat(pic.style.width), wh = parseFloat(pic.style.height), y = rows < 3 ? 132 + (2 - rows) * 22 : 126 + Math.max(0, 222 - wh) / 2, few = rows < 3; for (const c of pic.layers) g.drawImage(c, px + 1, y, ww, wh);
    /* a short day leaves room to say it louder */
    const say = (t, x, yy, z, most) => { g.font = `${z}px Hand`; const m = g.measureText(t).width; T.small(g, t, x, yy, m > most ? z * most / m : z, RED, 'left', 'Hand'); }; if (few) tale.match(/[^.]+\./g).forEach((t, i) => say(t.trim(), 53, y + wh + 34 + i * 38, 36, 282)); else say(tale, 53, 367, 24, 282); T.text(g, NAME(), 20, H0 - 27, Math.min(29, 190 / K.measure(NAME())), C.accent); T.small(g, 'Your turn.', W0 - 20, H0 - 27, 24, C.paper, 'right', 'Hand'); return cv;
  };
  /* On a phone the picture goes with the text, by whatever they send things with. Everywhere else the text is copied */
  const canSend = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; } };
  function sendButton(label, s, day) {
    const text = () => UI.shareText(s, day), b = button(label, async () => {
      let how = null; if (!s.daily && canSend()) try { const cv = await UI.dayPic(s, day), blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.9)); await navigator.share({ files: [new File([blob], 'report-card.jpg', { type: 'image/jpeg' })], text: text() }); how = 'Sent'; } catch (e) { if (e && e.name === 'AbortError') return; }
      if (!how) how = (await copy(text())) ? 'Copied' : null; if (!how) return; sfx('stamp'); b.querySelector('.t').textContent = how; UI.live(how);
    }, { kind: 'quiet', aria: 'Dare a friend: this exact day' }); return b;
  }
  UI.report = (s, o = {}) => ask({ full: true, label: 'Report card', cls: 'rep' }, (p, done) => {
    const live = BT.Game && BT.Game.run, m = UI.meta.get(), WW = BT.Stage.view.W, HH = BT.Stage.view.H, day = o.day || dayOf(live), foe = day.foe, dare = day.dare, won = s.won && !s.summer, gone = !s.won && !s.death, low = short(), hw = !!s.daily, way = wayOf(s); let pen = o.pen || (gone ? null : UI.plainPen(live, s)); const hall = !!s.death && !foe;
    const held = foe && !won && !gone && !hall ? day.held || heldOf(live) : null; if (held && (held.kind === 'had' || !pen || /close|far|bell|odd/.test(pen.kind))) pen = held;
    const fresh = (o.kits || []).find((id) => kits()[id]), bring = fresh || (UI.meta.has(m.last.kit, m) ? m.last.kit : 'backpack'), rec = (k) => (o.records || []).includes(k); if (foe && pen && !pen.lines && pen.top > (foe.top || 0)) foe.top = pen.top;
    /* ---- who, and how close */
    const room = WW - (low ? 190 : 208), [name, left] = headline(s, foe);
    const what = hw ? (day.practice ? 'Homework, second try' : `Homework, ${nice(s.daily, true)}`) : 'Report card' + (dare ? ', on a dare' : ''), mark = h('div.mark');
    const top = h('div', h('p.what', what), h('h2', { 'aria-label': gone ? 'You left early' : `${name}: ${left}` }, (K.measure(name) * 18.5 <= room ? K.word : K.words)(name, { size: low ? 27 : 31, max: room, color: C.ink }), K.word(left, { size: low ? 38 : 44, max: room, color: won ? C.blue : C.red })));
    const bar = foe && !gone && !won ? barFor(foe) : null;
    /* ---- the last page and the red pen. After a good day there is somebody to look at instead */
    const looks = (z) => (won ? h('div.portrait', snap('principal', true, z - (low ? 14 : 40), { crossed: 1 })) : pen && pen.page ? pagePic(pen, z) : null), full = low ? 118 : tall() ? 164 : 146; let picture = looks(full); const says = pen ? noteFor(pen, s, won ? null : foe) : '';
    const kept = !won && !gone ? (s.pockets || (live && live.pockets) || []).filter((id) => id !== 'doctorsNote').map((id) => ((R.CONTRABAND || {})[id] || {}).name).filter(Boolean) : [], also = kept.length ? `You still had ${/^[AEIOU]/.test(kept[0]) ? 'an' : 'a'} ${kept[0]}.` : '';
    const red = says || also ? h('p.red', [says, also].filter(Boolean).join(' ')) : null, look = picture || red ? h('div.look', picture, h('div.said', red)) : null, why = h('p.why', epitaph(s));
    /* ---- the slip on the buttons. A dare first, then what is new, then what is nearly yours */
    const nm = (html, big) => h('span.nm' + (big ? '.big1' : ''), { html }), soon = o.more > 0 ? (o.more === 1 ? 'One more is on its way.' : `${cap(word(o.more))} more are on their way.`) : '', said = (t) => t.match(/[^.]+\.+(?=\s|$)/g) || [t]; let hook = null, used = '';
    const kitText = (id) => kits()[id].text;
    if (dare) {
      const mine = farOf(way, s.won), theirs = dare.far === undefined ? 11 : dare.far, l = foe && foe.max ? foe.hp / foe.max : 1, d = further(mine, theirs) || (s.won ? 0 : Math.sign(dare.left - l)), near1 = Math.floor(mine / 10) === Math.floor(theirs / 10), stop = (n) => (n === 0 ? 'got out' : n > 50 ? 'the hall' : near1 ? `stop ${n % 10}` : `period ${Math.floor(n / 10)}`); used = 'dare';
      const [say, text] = theirs === 0 && s.won ? ['You both got out.', 'Nobody else needs to know.'] : theirs === 0 ? ['They got out.', 'You did not. They will hear about this.'] : s.won ? ['You got out.', 'They did not. Tell them.'] : mine === theirs ? ['Same stop.', `They had ${share(dare.left)} to go, you had ${share(l)}. ${d > 0 ? 'Tell them.' : 'Do not tell them.'}`] : d > 0 ? ['You got further.', 'They will not ask. Tell them.'] : ['They got further.', 'They will hear about this.'];
      const line = (g, w, y, label, n, col) => { BT.Type.text(g, label, w / 2 - 1, y - 16, 17, C.ink, { align: 'center', dry: false }); const z = Math.min(26, (w - 38) / K.measure(n)); BT.Type.text(g, n, w / 2 - 1, y + 7, z, col, { align: 'center' }); }; hook = slipOf({ label: 'dare', id: foe && !gone ? foe.id : null, title: nm(say, true), text: esc(text), draw: (g, w, hh) => { const y = hh / 2, z = low ? 23 : 28; blot(`${w * 0.12},${hh * 0.1} ${w * 0.5},${hh * 0.05} ${w * 0.9},${hh * 0.12} ${w * 0.93},${hh * 0.5} ${w * 0.88},${hh * 0.9} ${w * 0.5},${hh * 0.95} ${w * 0.1},${hh * 0.88} ${w * 0.07},${hh * 0.5}`, { seed: 5950, rough: 1.6 }).fill(g, PAPER); line(g, w, y - z + 6, 'them', stop(theirs), d > 0 ? C.ink : C.red); line(g, w, y + z + 5, 'you', stop(mine), d > 0 ? C.blue : C.ink); } });
      if (!d && !s.won) hook.classList.add('even');
    } else if (fresh) { used = 'kit'; hook = slipOf({ label: 'kit' + fresh, pic: kit(fresh, low ? 90 : 106), title: [h('span.kd', 'on your bed tomorrow'), nm(esc(kitName(fresh)))], text: plain(kitText(fresh)) + (soon && !low ? ` ${esc(soon)}` : '') }); }
    if (!hook && o.honors) { used = 'honors'; hook = slipOf({ label: 'honors', pic: UI.patch(o.honors, low ? 74 : 88), title: nm(`${R.HONORS[o.honors - 1].name} is open`), text: plain(R.HONORS[o.honors - 1].text) }); }
    if (!hook && gone && !day.practice) { const id = UI.meta.line(m).find((q) => !UI.meta.has(q, m)); if (id) { used = 'owed'; hook = slipOf({ label: 'owed', pic: kit(id, low ? 88 : 102, true), title: nm('Something is lying on your bed'), text: 'It is for people who stay until they are thrown out.' }); } }
    if (!hook && o.near) { used = 'near'; hook = near(o.near, low); }
    /* ---- the paper under it: what today was good for, and what they found on you */
    const strip = (pic, title, text) => h('div.strp', h('span.pc', pic), h('div.body', title, text ? h('p.tx', { html: text }) : null)), stars = (o.fresh || []).filter((id) => R.FEATS[id]), pens = (o.wrote || []).filter((id, i, a) => R.SUBJECTS[id] && a.indexOf(id) === i), names = pens.map(kid); if (names.length > 3) names.splice(2, 99, `${word(pens.length - 2)} more`);
    const things = [
      stars.length ? strip(h('span.stk1', stars.slice(0, 3).map(() => star(stars.length > 1 ? 40 : 48))), h('span.nm', stars.map((id) => R.FEATS[id].name).slice(0, 4).join(', ') + (stars.length > 4 ? ` and ${word(stars.length - 4)} more` : '')), stars.length === 1 ? plain(R.FEATS[stars[0]].text) : `${cap(word(stars.length))} gold stars.`) : null,
      o.honors && used !== 'honors' ? strip(UI.patch(o.honors, 46), h('span.nm', R.HONORS[o.honors - 1].name + ' is open'), plain(R.HONORS[o.honors - 1].text)) : o.patch && !o.honors ? strip(UI.patch(o.patch.level, 46), h('span.nm', 'A patch'), o.patch.kit === 'nothing' ? 'Sewn on your pajamas. It covers the hole.' : `Sewn on ${esc((kits()[o.patch.kit] || {}).with || 'your coat')}. It covers the hole.`) : null];
    const rw = (label, v, k) => h('div.rw' + (rec(k) ? '.best' : ''), h('span', label), rec(k) ? h('i.tag', 'best yet') : null, h('b', v)), numbers = h('div.rows', rw('Biggest hit', fmt(s.bestHit || 0), 'hit'), s.longestChain > 1 ? rw('Longest strike-through', '\u00d7' + s.longestChain, 'chain') : null, rw('People crossed out', String(wonIn(way).length || (s.bosses || []).length), 'fights'), won ? rw('Turns', String(s.turns), 'fastest') : null);
    const small = pens.length ? h('button.bit', { onclick: () => { sfx('page_turn'); UI.yearbook({ who: pens[pens.length - 1] }); } }, K.sign('book', 24, C.ink), h('span', names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0], ' wrote in your yearbook'), K.sign('next', 18, C.ink)) : null;
    const inner = h('div.inner.scroll', { tabindex: 0 }, top, bar, why, look, things, numbers, mark), rest = () => { if (rest.done || !inner.isConnected) return; rest.done = true; mark.before(...[belongings(s), small, h('p.colophon', `${NAME()}, ${withKit(s.kit || 'backpack')}${s.honors && R.HONORS[s.honors - 1] ? ', ' + R.HONORS[s.honors - 1].name : ''}`)].filter(Boolean)); }, more = h('button.more1', { hidden: true, 'aria-label': 'More on this card', onclick: () => { sfx('paper_slide'); inner.scrollBy({ top: inner.clientHeight * 0.8, behavior: calm() ? 'auto' : 'smooth' }); } }, K.sign('next', 26, C.blue)), page = h('div.page', inner, more); inner.addEventListener('scroll', () => { rest(); if (inner.scrollTop > 24) more.hidden = true; }, { passive: true }); leaf(page, 'corner', { seed: 'report' + s.grade + (s.seed || 0), from: 5, line: 60, gap: 26, big: true }); backdrop(p, foe && !gone ? foe.id : null, won);
    /* ---- what now. UI.next is the day that Again starts */
    const plainDay = () => ({ kit: bring, honors: Math.min(m.honors || 0, m.last.honors || 0) }), go = (next) => { UI.next = next; if (fresh && next.kit === fresh) UI.meta.set({ shown: [...new Set((UI.meta.get().shown || []).concat(fresh))] }); done('again'); }, choose = async () => { const v = UI.bring ? await UI.bring({ meta: UI.meta.get() }) : plainDay(); if (v) go(v); };
    const same = () => go({ seed: hw ? 'daily-' + s.daily : s.seed, daily: s.daily || null, kit: s.kit, honors: s.honors || 0, practice: hw, capsule: day.capsule || null, first: !!day.first, rough: !!day.rough, dare }), beaten = dare && (s.won || further(farOf(way, s.won), dare.far) > 0), rematch = dare && !beaten;
    const cp = sendButton('Dare a friend', s, day); UI.next = plainDay();
    p.append(...[page, hook, h('div.foot', won ? button('Summer School', () => done('summer'), { first: true, cls: 'huge', sub: 'keep going' }) : rematch ? button('Again', same, { first: true, cls: 'huge', sub: 'same day, same dare' }) : button(hw ? 'New day' : 'Again', () => go(plainDay()), { first: true, cls: 'huge', sub: withKit(bring) })),
      h('div.foot.low', cp, won || rematch ? button('New day', () => (won && UI.choices() ? choose() : go(plainDay())), { kind: 'quiet' }) : hw ? button('Second try', same, { kind: 'quiet' }) : UI.choices() ? button('Not that', choose, { kind: 'quiet', aria: 'Bring something else' }) : null, button('Go home', () => done('home'), { kind: 'quiet' }))].filter(Boolean)); if (hook) hook.classList.add('wait');
    /* ---- the way gets whatever height is left, so that it and the red pen can be seen without a finger. Measured before anything is shown */
    let path = null, hurry = false; const slack = () => { const last = look || (!why.hidden ? why : bar && !bar.hidden ? bar : top); return inner.clientHeight - 4 - last.offsetTop - last.offsetHeight; };
    Promise.resolve().then(() => {
      if (hook) { const b = hook.querySelector('.body'), n = b.querySelector('.nm'), t = b.querySelector('.tx'), h0 = low ? 72 : tall() ? 128 : 88; if (n && used === 'kit') { n.style.whiteSpace = 'nowrap'; for (let z = low ? 20 : tall() ? 23 : 21; z >= 16 && n.scrollWidth > b.clientWidth; z--) n.style.fontSize = z + 'px'; if (n.scrollWidth > b.clientWidth) n.style.whiteSpace = ''; } else for (const z of [19, 17]) if (n && b.offsetHeight > h0) n.style.fontSize = z + 'px'; if (t) { const q = said(t.textContent); while (q.length > 1 && b.offsetHeight > h0 + 6) { q.pop(); t.innerHTML = plain(q.join('').trim()); } } }      // first the slip: the taller it is, the less is left of the card
      for (const b of p.querySelectorAll('.foot > .btn')) { const t = b.querySelector('.s'); if (t && t.offsetWidth > b.clientWidth - 25 && t.textContent === withKit(bring)) t.textContent = 'with ' + kitName(bring).replace(/^(A|An|Your) /, (q) => q.toLowerCase()); }      // a long name on a narrow phone
      if (way.length) {
        /* what gives way when there is not enough paper: a bit of the last page, the joke, then the bar (the number stands above it anyway). The first arrangement that leaves enough for the way */
        const rows = Math.min(5, byPeriod(way).length), most = (low ? [62, 54, 48] : [74, 66, 58])[rows - 1] || (low ? 46 : 54), want = low ? 34 : 40, over = 18 + (won ? 12 : 0), each = () => (slack() - over) / rows; const made = { [full]: picture };
        const lay = (joke, line, z) => { why.hidden = !joke; if (red && says && also) red.textContent = z < full - 14 ? says : says + ' ' + also; if (bar) bar.hidden = !line; const q = picture && (made[z] || (made[z] = looks(z))); if (q && q !== picture) { picture.replaceWith(q); picture = q; } return each() >= want; };
        [[1, 1, 0], [1, 1, 14], [0, 1, 0], [0, 1, 14], [0, 0, 0], [0, 0, 14], [0, 0, 26], [0, 0, 40], [0, 0, 56]].some(([j, l, z]) => lay(j, l, Math.max(92, full - z))); const row = U.clamp(each(), 28, most); path = wayPic(way, { W: inner.clientWidth - 51 + 36, row, out: won, max: s.heartsMax || (live && live.heartsMax) || Math.max(1, ...way.map((q) => q.hearts || 0)), boss: s.won || s.summer ? null : o.boss || (live && live.map && live.map.boss) || null, pick: (q) => { sfx('card_hover'); why.textContent = tell(q); why.classList.add('told'); why.hidden = false; } }); (bar || top).after(path); }
      if (inner.scrollHeight <= inner.clientHeight + 2) rest();      // room for all of it. Otherwise it is painted when the show is over, because nobody can see it before
      const z = inner.clientHeight, cut = (list) => { for (const q of list) { const y = q.offsetTop; if (q === mark || q === look || y >= z || y + q.offsetHeight <= z) continue; if (q.classList.contains('had') && z - y > 108) cut(q.children); else if (y > z * 0.5) q.style.marginTop = z - y + 8 + 'px'; return; } }; cut(inner.children);      // half a line at the edge looks like a mistake
    });
    const wait = (ms) => (hurry ? Promise.resolve() : sleep(ms)); p.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { hurry = true; if (path) path.finish(); } }, true);
    (async () => {                                     // the teacher takes a moment, then does not
      await sleep(330); if (path) { await path.play((q, i) => { if (q && q.foe && q.end !== 'out') sfx(q.end === 'lost' ? 'draw_o' : 'tally', { step: i, vol: q.kind === 'boss' ? 1 : 0.8 }); }); await wait(140); }
      const st = K.stamp(s.grade, { size: (s.grade.length > 1 ? 57 : 64) * (low ? 0.84 : 1), color: C.red, label: 'Grade ' + s.grade }); st.classList.add('slam'); mark.append(st); await sleep(110); sfx('stamp'); page.classList.add('hit'); if (navigator.vibrate && !calm()) navigator.vibrate(30);
      UI.live(`Your grade: ${s.grade}. ${name}: ${left}. ${says} ${hook ? hook.querySelector('.body').textContent : ''}`); await wait(200); mark.classList.add('dry'); if (picture && picture.pen) picture.pen(); if (red) red.classList.add('on');
      if (hook) { await wait(260); hook.classList.remove('wait'); hook.classList.add('in'); await wait(120); sfx(used === 'kit' ? 'unlock' : 'land'); }
      await wait(300); rest(); if (inner.scrollHeight > inner.clientHeight + 24 && inner.scrollTop < 24) more.hidden = false;      // there is more, and an arrow in the margin says so
      develop(way.filter((q) => q.foe).map((q) => [q.foe, q.kind === 'boss']).concat(won ? [['principal', true]] : [], o.boss ? [[o.boss, true]] : []), () => page.isConnected && !p.parentNode.classList.contains('leaving'), () => { if (path) { path.again(); } page.querySelectorAll('.portrait .print').forEach((c) => c.again()); });
    })();
  });
  /* what they found on you at the door: the case slot by slot, how you play, and the six moves counted out in strokes */
  function belongings(s) {
    const all = slots(s), n = Math.max(all.length, 5), grade = (id) => { const t = (s.trinkets || []).find((q) => q.id === id), g = t && t.grade; return typeof g === 'number' ? R.GRADES[g] : g || 'C'; }, ST = Object.assign({}, W.styles, R.STYLES), st = s.style && ST[s.style], mv = s.moves || {}, ids = Object.keys(W.moves || R.MOVES || {}).filter((id) => mv[id]);
    if (!all.length && !st && !ids.length) return null;
    return h('div.had', h('p.hd1', 'Found on you'), h('div.five', { style: n > 5 ? 'grid-template-columns: repeat(6, 1fr)' : null }, Array.from({ length: n }, (_, i) => (all[i] ? h('span', { title: all[i].ids.map(thing).join(' and ') }, slot(all[i].ids, 46, { splash: false }), all[i].ids.map(grade).join(' ')) : h('span', h('i'))))),
      st ? h('div.stl', art('style_' + s.style) ? icon('style_' + s.style, 46) : null, h('div', h('span.nm', st.name), h('p.tx', st.flavor || ''))) : null, ids.length ? h('div.mvs', ids.map((id) => h('span', art('move_' + id) ? icon('move_' + id, 24) : null, (W.moves[id] || R.MOVES[id]).name, tally(mv[id], 18)))) : null);
  }
  /* the thing you are closest to, and how close */
  function near(q, low) {
    const z = low ? 76 : 92, bar = h('div.meter', { role: 'img', 'aria-label': `${Math.round(q.u * 100)}% there` });
    K.attach(bar, (g, w, hh, s) => { brush(`0,${hh / 2},6 ${w / 2},${hh / 2 - 0.5},9 ${w},${hh / 2},6`, { seed: s, rough: 0.8 }).fill(g, C.soot); if (q.u > 0.02) { g.save(); g.beginPath(); g.rect(-4, -4, w * q.u + 4, hh + 8); g.clip(); brush(`-2,${hh / 2},7 ${w / 2},${hh / 2 - 0.5},10 ${w + 2},${hh / 2},7`, { seed: s, rough: 0.8 }).fill(g, C.accent); g.restore(); } }, { bleed: 5, seed: q.key });
    return slipOf({ label: q.key, pic: q.kind === 'star' ? star(z, false) : kit(q.kit, z), title: [h('span.kd', { patch: q.level === undefined ? 'not a patch on it yet' : 'the next patch', star: 'a star you do not have' }[q.kind]), h('span.nm', q.title)], text: plain(low ? q.text : `${q.text} ${q.got}`.trim()), extra: q.u > 0 ? bar : null });
  }

  // ================================================================ daily homework
  UI.css(`
    .hw .leaf.today { padding: 25px 18px 18px 20px; display: grid; gap: 13px; transform: rotate(-.6deg); margin: 2px 0; } .hw .two1 { display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 14px; align-items: center; min-height: 82px; } .hw .two1 .pc { display: grid; place-items: center; } .hw .two1 .nm { font-size: 22px; } .hw .two1 .tx { font-size: 17px; margin-top: 2px; }
    .hw .week1 { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; flex: none; } .hw .day1 { color: var(--ink); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; height: 60px; position: relative; } .hw .day1 b { font: 20px/1 Display; min-height: 20px; color: #c8201a; } .hw .day1 > span:last-child { font: 16px/1 FellSC; } .hw .day1.not { color: var(--dim); } .hw .signs { font: 24px/1.1 Hand; letter-spacing: 1px; color: var(--blue); overflow-wrap: anywhere; } .hw .foot > .btn:first-child:not(:only-child) { flex: .8; }
  `);
  /* what is waiting on that day. Asked of the rules, exactly as they would roll it */
  const homework = (d) => { try { const run = R.newRun({ seed: 'daily-' + d, daily: d }), map = run.map; return { kit: run.kit, boss: map && R.SUBJECTS[map.boss] ? map.boss : null, first: map ? map.rows[0].map((q) => q.foe).filter((q) => R.SUBJECTS[q]) : [] }; } catch (e) { return { kit: 'backpack', boss: null, first: [] }; } };
  UI.daily = ({ meta, date } = {}) => ask({ label: 'Daily homework', back: null, cls: 'hw' }, (p, done) => {
    const m = meta || UI.meta.get(), d = date || UI.today(), got = (q) => m.daily[q] && !m.daily[q].old ? m.daily[q] : null, mine = got(d), week = [6, 5, 4, 3, 2, 1, 0].map((n) => shift(d, -n)), day = homework(mine ? shift(d, 1) : d), low = short();
    let run = 0; for (let k = mine ? 0 : -1; got(shift(d, k)); k--) run++;
    /* enough of the day is kept to say it again */
    const told = () => UI.shareText({ daily: d, grade: mine.grade, signs: mine.signs, won: mine.won, summer: false, death: mine.won ? null : { period: mine.period }, period: mine.period, bestHit: mine.hit, longestChain: mine.chain || 0, seed: mine.seed || 0, turns: 0, honors: 0 }, { far: mine.won ? 0 : U.clamp(mine.period || 1, 1, 5) * 10 + U.clamp(String(mine.signs || 'O').split(' / ').pop().length, 1, 9), foe: mine.foe ? { id: mine.foe, hp: mine.hp, max: 1, boss: mine.boss } : null });
    const row = (pc, tag, title, text) => h('div.two1', h('span.pc', pc), h('div', h('span.kd', tag), h('div.nm', title), text ? h('p.tx', { html: text }) : null)), rule = (kits()[day.kit] || {}).text || '';
    const sheet = h('div.leaf.today', mine ? h('div', h('span.kd', `${an(mine.grade)}${mine.won ? '' : ', period ' + (mine.period || 1)}`), h('div.signs', mine.signs || '')) : null, row(kit(day.kit, 82), mine ? 'tomorrow everybody brings' : 'today everybody brings', kitName(day.kit), low || mine ? null : plain(rule)),
      day.boss && !mine ? row(snap(day.boss, true, 68), 'at the top of the first map', who(day.boss, true), day.first.length ? `On the way: ${esc(day.first.map(kid).join(day.first.length > 2 ? ', ' : ' or '))}.` : null) : null); leaf(sheet, 'squared', { seed: 'hw' + d }); if (day.boss) develop([[day.boss, true]], () => sheet.isConnected, () => { const c = sheet.querySelector('.print'); if (c) c.again(); });
    p.append(head(nice(d), { size: 40, max: 280, sub: mine ? 'Handed in. Only the first try counts.' : 'Everybody in the world gets this exact day.', close: () => done(null) }),
      h('div.week1', week.map((q, i) => { const r = m.daily[q], now = q === d, el = h('div.day1' + (now || r ? '' : '.not'), { 'aria-label': `${nice(q)}: ${r ? r.grade : 'not done'}` }, h('b', r && !(now && r.old) ? r.grade : now ? '?' : ''), h('span', String(+q.slice(8)))); if (now || r) leaf(el, now ? 'sticky' : 'index', { seed: 'day' + q, curl: [], line: 999, wild: 1 }); else K.paper(el, { seed: q, fill: C.soot, jitter: 2, w: [0.6, 2] }); return el; })),
      sheet, h('p.tx', run > 1 ? `${cap(word(run))} days in a row. ${mine ? '' : 'One try counts.'}` : mine ? '' : 'One try counts. No honors, no excuses.'),
      h('div.foot', mine ? copyButton('Copy', told, { sub: 'your first try' }) : '', button(mine ? 'Second try' : 'Do it', () => done({ daily: d, seed: 'daily-' + d, practice: !!mine }), { first: true, cls: mine ? 'most' : 'huge', kind: mine ? 'plain' : 'go', sub: mine ? 'does not count' : null })));
  });

  // ================================================================ yearbook
  UI.css(`
    .yb .panel { gap: 0; } .yb .head { padding-bottom: 6px; } .yb .ears { display: flex; gap: 3px; margin: 0 6px 0 14px; position: relative; z-index: 2; flex: none; } .yb .ear { flex: 1 1 auto; min-height: 46px; padding: 9px 8px 14px; margin-bottom: -9px; text-align: center; font: 18px/1 Display; color: var(--ink); white-space: nowrap; } .yb .ear[aria-selected=false] { transform: translateY(5px); }
    .yb .leaf.bk { flex: 1; min-height: 0; display: flex; flex-direction: column; margin: 0 1px 0 0; z-index: 1; } .yb .in { flex: 1; min-height: 0; margin: 7px 6px 0 6px; padding: 12px 12px 14px 14px; } .yb .in h3 { font: 25px/1.1 Display; margin: 14px 0 2px; display: flex; align-items: center; gap: 9px; } .yb .in h3:first-child { margin-top: 0; } .yb .in h3 small { font: 17px/1 Hand; color: var(--blue); margin-left: auto; flex: none; white-space: nowrap; } .yb .in .sayer { font-size: 17px; line-height: 1.16; margin-bottom: 4px; }
    .yb .faces1 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px 8px; padding: 12px 0 8px; } .yb .fc { position: relative; display: grid; justify-items: center; gap: 7px; color: var(--ink); min-width: 0; transition: transform .16s var(--slap); } .yb .fc[aria-selected=true] { transform: scale(1.07); z-index: 1; } .yb .fc .nm { font: 20px/1 Hand; text-align: center; } .yb .fc[aria-selected=true] .nm { color: var(--blue); } .yb .fc .print { display: block; } .yb .fc .new { position: absolute; right: -2px; top: -7px; background: var(--hot); color: #fff6e6; font: 16px/1 Display; padding: 4px 6px 5px; transform: rotate(7deg); } .yb .fc .n { position: absolute; right: 4px; top: calc(100% - 46px); background: #fffaf0; color: var(--blue); font: 17px/1 Display; padding: 2px 5px 3px; transform: rotate(-4deg); }
    .yb .note1 { margin: 0 -7px -4px -5px; padding: 17px 16px 14px 18px; min-height: 176px; flex: none; z-index: 3; } .yb .note1 .top1 { display: flex; gap: 12px; align-items: center; } .yb .note1 .top1 .nm { font-size: 22px; } .yb .note1 .prints { display: flex; margin-left: auto; flex: none; } .yb .note1 .prints canvas + canvas { margin-left: -26px !important; } .yb .note1 .ink { line-height: 1.14; padding: 8px 4px 5px 2px; transform-origin: 40% 50%; text-wrap: pretty; } .yb .ink .by { display: block; text-align: right; font-size: 1.12em; line-height: 1; padding-right: 8px; } .yb .ink.flipped { transform: rotate(180.8deg) !important; transform-origin: 50% 50%; } .yb .their { font-size: 16px; line-height: 1.16; margin-top: 3px; }
    .yb .tiles { padding: 8px 0 10px; gap: 10px 4px; grid-template-columns: repeat(auto-fill, minmax(54px, 1fr)); } .yb .note1.th { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 14px; align-items: center; } .yb .note1.th .tx { font-size: 18px; margin-top: 4px; } .yb .note1.th .marks8 { margin-top: 5px; }
    .yb .st { display: grid; grid-template-columns: 50px minmax(0, 1fr); gap: 12px; align-items: center; padding: 7px 0; } .yb .st + .st { border-top: 2px solid #cfc4ae; } .yb .st .nm { font-size: 20px; } .yb .st:not(.got) .nm, .yb .st:not(.got) .tx { color: #6d635a; }
    .yb .marks8 { display: flex; flex-wrap: wrap; gap: 2px 14px; } @media (max-width: 374px) { .yb .in h3 { font-size: 22px; gap: 7px; } }
    @media (max-height: 720px) { .yb .note1 { min-height: 132px; padding-block: 13px 9px; } .yb .ink ~ .their, .yb .their + .their { display: none; } .yb .note1 .ink { padding: 5px 4px 4px 2px; } .yb .head .sub { margin-top: 2px; } }
    @media (max-width: 374px) { .yb .ears { margin: 0 3px 0 5px; gap: 2px; } .yb .ear { font-size: 16.5px; padding-inline: 4px; } }
  `);
  /* Everybody signs the way they talk: [font, size, lean, turn, how far apart, color from their own palette] */
  const HAND = {
    history: ['FellSC', 19, -4, -0.8, 0.2, 'deep'], myth: ['Hand', 24, -6, -2.4, 0, 'hot'], biology: ['Hand', 23, 5, 1.6, 0.4, 'deep'], physics: ['Hand', 22, 0, 0.8, 0, 'deep'], chemistry: ['Hand', 25, 8, -2, 0, 'deep'], math: ['Fell', 18, 0, 0, 1.2, 'deep'], art: ['Hand', 27, -12, -3, -0.6, 'hot'],
    music: ['Fell', 22, -14, 0, 0, 'deep'], gym: ['Display', 19, -13, -2.6, 0, 'deep'], lunch: ['Hand', 22, 4, 2.4, 0.3, 'deep'], geography: ['Hand', 22, 0, -1.4, 0.8, 'deep'], astronomy: ['Hand', 19, 6, 1, 1, 'deep'], literature: ['Fell', 21, -12, 0, 0, 'hot'], drama: ['Hand', 28, -9, -3, -0.4, 'deep'], computers: ['Hand', 19, 0, 0, 2, 'deep'], principal: ['FellSC', 20, 0, 0, 0.4, 'hot'],
    brick: ['Display', 19, 0, -1.8, 1, 'deep'], twins: ['Hand', 22, -5, -1, 0, 'deep'], gwen: ['FellSC', 20, 0, 0, 0.6, 'deep'], grout: ['Hand', 22, 7, 1.4, 0.4, 'deep'], kyle: ['Hand', 26, -12, -2.6, -0.4, 'deep'], nibbles: ['Hand', 23, 3, 2.6, 1.2, 'hot'], percy: ['Fell', 22, -15, 0, 0, 'hot'], moe: ['Hand', 22, 5, 3.4, 1.4, 'deep'], timmy: ['Hand', 29, 0, -3.4, 2, 'deep'],
  };
  const signed = (n) => (n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
  function between(id, q) {
    const w = kid(id); if (!q || !(q.won + q.lost)) return `You have not beaten ${w} yet.`; const he = id === 'principal' ? 'he' : w;
    return `You ${q.won}, ${w} ${q.lost}. ` + (q.last === 'lost' ? `Last time ${he} had ${share(q.left)} left.` : q.won === 1 && !q.lost ? 'Undefeated. For now.' : 'You won the last one.');
  }
  UI.yearbook = ({ meta, tab = 'foes', who: whom } = {}) => ask({ full: true, label: 'Yearbook', back: null, cls: 'yb' }, (p, done) => {
    const m = meta || UI.meta.get(), body = h('div.leaf.bk'), sub = h('p.sub'), news = (m.unread || []).slice(), S = R.SUBJECTS, T = R.TRINKETS, low = short();
    const fill = (list, detail) => { const old = body.querySelector(':scope > .skin'); body.replaceChildren(...(old ? [old] : []), list, detail || ''); };
    const things = () => {
      const met = (id) => (id[0] === '*' ? m.seenPockets.includes(id.slice(1)) : m.seenTrinkets.includes(id)), ST = Object.assign({}, W.styles, R.STYLES), rank = ['common', 'uncommon', 'rare', 'mythical'], of = (id) => (R.stylesOf ? R.stylesOf(id) : []), ids = Object.keys(T).filter((id) => !R.gone || !R.gone(id)).sort((a, b) => rank.indexOf(T[a].rarity) - rank.indexOf(T[b].rarity) || (T[a].signature ? 1 : 0) - (T[b].signature ? 1 : 0)), detail = h('div.note1.leaf.th'), bags = Object.keys(R.CONTRABAND || {}), byStyle = ids.some((id) => of(id).length);
      sub.textContent = `${ids.filter(met).length} of ${ids.length} knickknacks met`; const boxes = [];
      const show = (id) => {
        const bag = id[0] === '*', t = bag ? R.CONTRABAND[id.slice(1)] : T[id], ok = met(id); boxes.forEach((b) => [...b.children].forEach((q) => q.setAttribute('aria-selected', q.dataset.id === id)));
        const text = !ok ? (bag ? 'Somebody has some. Nobody is saying who.' : t.signature ? 'Somebody keeps this very close.' : 'It is out there in somebody\'s desk.') : bag ? t.text : R.text(null, id);
        detail.replaceChildren(...[...detail.querySelectorAll(':scope > .skin')], bag ? (art('pocket_' + id.slice(1)) ? icon('pocket_' + id.slice(1), 72, { spent: !ok }) : kit(id, 72, !ok)) : portrait(id, 72, { spent: !ok }), h('div', h('div.nm', ok ? t.name : 'Not yet'), h('div.kd', bag ? 'contraband, works once' : kindWord(t) + (t.signature && S[t.signature] ? `, from ${S[t.signature].boss}` : '')), h('p.tx', { html: plain(text) }), ok && !low ? h('p.fl', t.flavor) : '', ok && !bag ? UI.el.styleMarks(of(id)) : '')); leaf(detail, bag ? 'slip' : 'corner', { seed: 'y' + id, title: bag ? 'DETENTION' : undefined, from: 4 }); detail.style.paddingTop = bag ? '46px' : '';
      };
      const wall = (list) => { const box = h('div.tiles', { role: 'listbox', 'aria-label': 'Knickknacks' }, list.map((id) => h('button.tile', { role: 'option', 'data-id': id, 'aria-label': met(id) ? (id[0] === '*' ? R.CONTRABAND[id.slice(1)].name : T[id].name) : 'Not met yet', onclick: () => { sfx('card_hover'); show(id); } }, id[0] === '*' ? (art('pocket_' + id.slice(1)) ? icon('pocket_' + id.slice(1), 44, { spent: !met(id) }) : kit(id, 44, !met(id))) : portrait(id, 48, { spent: !met(id), splash: met(id) })))); boxes.push(box); return box; };
      const part = (title, sign, text, list) => (list.length ? [h('h3', sign, title, h('small', `${list.filter(met).length} of ${list.length}`)), text ? h('p.sayer', text) : null, wall(list)] : []);
      const blocks = byStyle ? Object.keys(ST).flatMap((k) => part(ST[k].name, art('style_' + k) ? icon('style_' + k, 34) : null, ST[k].text, ids.filter((id) => of(id)[0] === k))).concat(part('For anybody', null, null, ids.filter((id) => !of(id).length))) : rank.flatMap((k) => part(cap(k), null, null, ids.filter((id) => T[id].rarity === k)));
      fill(h('div.in.scroll', { tabindex: 0 }, blocks, part('Contraband', null, 'Once, and then it is gone.', bags.map((id) => '*' + id))), detail); show(ids.find(met) || ids[0]);
    };
    const foes = () => {
      const all = Object.keys(S), met = (id) => m.seenFoes.includes(id) || id === whom, beat = (id) => m.beatenFoes.includes(id), past = (id) => (m.past || {})[id] || null, wins = (id) => (past(id) || {}).won || 0, bossed = (id) => ((past(id) || {}).boss || {}).won || 0, turned = (id) => !S[id].solo && (bossed(id) || ((past(id) || {}).boss || {}).lost || id === 'principal'), detail = h('div.note1.leaf'), cells = {}, late = meta ? [] : all.filter((id) => beat(id) && !(m.crossed || []).includes(id)), slow = late.length < 4 ? late : [];      // whoever you have beaten since you last looked is crossed out in front of you
      sub.textContent = `${all.filter(beat).length} of ${all.length} crossed out`; if (late.length) UI.meta.set({ crossed: all.filter(beat) });
      const show = (id, quiet) => {
        const s = S[id], P = palette(id), H = HAND[id] || HAND.lunch, lines = met(id) && s.say && s.say.yearbook, text = lines ? String(lines[Math.min(signed(wins(id)), lines.length - 1)] || '') : '', w = (W.people || {})[id]; for (const k in cells) cells[k].setAttribute('aria-selected', k === id);
        const mine = id === 'principal' ? 'P. Payne' : s.student, by = text.toLowerCase().endsWith(' ' + mine.toLowerCase()) ? text.length - mine.length : 0, css = (skew) => `font-family:${H[0]};font-size:${H[1]}px;letter-spacing:${H[4]}px;color:${P[H[5]]};transform:rotate(${H[3]}deg) skewX(${skew}deg)`, two = text.split('\n'), ink = two.length > 1 ? h('div', two.map((q, i) => h('p.ink', { style: css(i ? 9 : H[2]) }, q))) : h('p.ink', { style: css(H[2]) }, by ? [text.slice(0, by), h('span.by', text.slice(by))] : text); if (id === 'physics' && !wins(id)) ink.classList.add('flipped');
        const special = bossed(id) && s.special ? [h('i.tag', s.special.name), s.special.text] : null, title = !met(id) ? 'Nobody you know' : s.solo ? s.student : id === 'principal' ? s.boss : turned(id) ? `${s.student}, ${s.boss}` : s.student;
        detail.replaceChildren(...[...detail.querySelectorAll(':scope > .skin')], h('div.top1', h('div', h('div.nm', title), h('div.kd', met(id) ? between(id, past(id)) : s.solo ? 'Detention' : s.title)), met(id) && turned(id) && id !== 'principal' ? h('span.prints', snap(id, true, 58, { crossed: bossed(id) })) : null), text ? ink : h('p.tx', met(id) ? (w && w.who) || 'Has not picked up a pen yet.' : 'You have not sat across from this one yet.'), ...(met(id) && s.twist ? [h('p.tx.their', h('i.tag', s.twist.name), s.twist.text)] : []), special ? h('p.tx.their', special) : ''); leaf(detail, 'note', { seed: 'f' + id, folds: [1, 1], lined: false });
        const flag = cells[id] && cells[id].querySelector('.new'); if (flag && !quiet) { flag.remove(); if (!meta) UI.meta.set({ unread: UI.meta.get().unread.filter((q) => q !== id) }); }
      };
      const cw = Math.floor((BT.Stage.view.W - 32 - 40 - 16) / 3), wide = Math.min(104, cw - 6), face = (id, i) => { const s = S[id], ok = met(id), n = wins(id); return (cells[id] = h('button.fc', { role: 'option', 'data-id': id, 'aria-label': ok ? `${s.student}${beat(id) ? `, crossed out${n > 1 ? ` ${n} times` : ''}` : ''}${news.includes(id) ? ', wrote something new' : ''}` : 'Not met yet', onclick: () => { sfx('card_hover'); show(id); } }, snap(id, id === 'principal', wide, { crossed: beat(id) && !slow.includes(id) ? 1 : 0, met: ok, rot: [-0.04, 0.03, 0.016, -0.024][i % 4] }), h('span.nm', ok ? (id === 'principal' ? 'P. Payne' : s.student) : '?'), n > 1 ? h('span.n', '\u00d7' + n) : null, news.includes(id) ? h('span.new', 'new') : null)); };
      const part = (title, text, list) => (list.length ? [h('h3', title, h('small', `${list.filter(beat).length} of ${list.length}`)), text ? h('p.sayer', text) : null, h('div.faces1', { role: 'listbox', 'aria-label': title }, list.map(face))] : []), solo = all.filter((id) => S[id].solo && id !== 'timmy');
      const page = h('div.in.scroll', { tabindex: 0 }, part('Classmates', null, all.filter((id) => !S[id].solo && id !== 'principal')), part('Detention', 'They live there.', solo), part('And these two', null, all.filter((id) => id === 'principal' || id === 'timmy')));
      const start = whom || slow[0] || news[0] || all.find(met) || all[0]; fill(page, detail); show(start); requestAnimationFrame(() => { const b = cells[start]; if (b && start !== all[0]) b.scrollIntoView({ block: 'center' }); });
      (async () => { await sleep(520); for (const id of slow) { if (!page.isConnected) return; const c = cells[id].querySelector('.print'); if (id !== slow[0]) cells[id].scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); await c.slash(280); await sleep(180); } })();
      /* picture day. Nobody waits for it */
      develop(all.filter(met).flatMap((id) => [[id, id === 'principal']].concat(turned(id) && id !== 'principal' ? [[id, true]] : [])), () => page.isConnected && !p.parentNode.classList.contains('leaving'), (id, boss) => { if (cells[id] && (!boss || id === 'principal')) cells[id].querySelector('.print').again(); else detail.querySelectorAll('.print').forEach((c) => c.again()); });
    };
    const stars = () => {
      const F = R.FEATS, ids = Object.keys(F), got = (id) => m.feats.includes(id); sub.textContent = `${ids.filter(got).length} of ${ids.length} gold stars`;
      fill(h('ul.in.scroll', { tabindex: 0 }, ids.slice().sort((a, b) => got(b) - got(a)).map((id) => h('li.st' + (got(id) ? '.got' : ''), star(48, got(id)), h('div', h('div.nm', F[id].name), h('p.tx', { html: plain(F[id].text) }))))));
    };
    const go = { things, foes, stars }, top = head('Yearbook', { back: () => done(null) }), ears = h('div.ears', { role: 'tablist' }), tint = { foes: C.paper, things: '#8fbab2', stars: C.accent }; top.querySelector('.ttl').append(sub); if (whom) tab = 'foes';
    const turn = (id) => { [...ears.children].forEach((b) => { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); leaf(b, 'index', { seed: 'ear' + b.dataset.id, fill: on ? '#f9ebd0' : tint[b.dataset.id], line: 999, shadow: on ? 0 : 2, wild: 1 }); }); go[id](); };
    [['foes', 'Classmates'], ['things', 'Knickknacks'], ['stars', 'Stars']].forEach(([id, label]) => ears.append(h('button.ear', { role: 'tab', 'data-id': id, onclick: () => { sfx('page_turn'); turn(id); } }, h('span', label)))); leaf(body, 'index', { seed: 'yearbook', big: true, line: 999, side: ['cut', 'cut', 'cut', 'cut'] });
    p.append(top, ears, body); turn(tab);
  });

  // ================================================================ records
  UI.css(`
    .prec .folder { flex: 1; min-height: 0; margin: 2px 2px 0 0; display: flex; } .prec .in { flex: 1; min-height: 0; margin: 8px 6px 8px 6px; padding: 14px 13px 14px 15px; display: flex; flex-direction: column; gap: 15px; } .prec .in > * { flex: none; } .prec .lb { font: 18px/1.1 FellSC; display: block; margin-bottom: 7px; } .prec .hd2 { display: flex; gap: 14px; align-items: flex-start; } .prec .hd2 > div { flex: 1; min-width: 0; } .prec .hd2 .print { flex: none; margin: -4px -2px -8px -8px !important; } .prec .two { display: grid; grid-template-columns: 1fr 1fr; gap: 15px 12px; } .prec h3 { font: 24px/1.1 Display; border-top: 2.5px solid var(--ink); padding-top: 10px; }
    .prec .old1 { font: 19px/1.1 Hand; color: #c8201a; margin-top: 5px; } .prec .sty { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 12px; } .prec .sty > span { display: flex; align-items: center; gap: 8px; min-height: 34px; font: 17px/1.05 Fell; } .prec .sty .sign { margin-left: auto; flex: none; } .prec .sty .no { color: #6d635a; }
    .prec li { display: grid; grid-template-columns: 50px minmax(0, 1fr) auto; align-items: center; min-height: 48px; border-top: 2px solid #cfc4ae; font-size: 17px; line-height: 1.14; padding: 5px 0; } .prec li:first-child { border-top: 0; } .prec li .g { font: 24px/1 Display; color: #c8201a; } .prec li .r { font-family: Display; font-size: 19px; } .prec li .hand { font-size: 20px; letter-spacing: .6px; display: block; }
    .prec .blank { padding: 20px 20px 22px 22px; color: var(--ink); margin: 2px 2px 0 0; display: flex; flex-direction: column; gap: 17px; } .prec .blank .hd2 .hand { font-size: 34px; line-height: 1; color: #1729b4; } .prec .fld { display: flex; align-items: baseline; gap: 12px; min-height: 31px; } .prec .fld .lb { margin: 0; flex: none; } .prec .fld .hand { flex: 1; text-align: right; font-size: 23px; line-height: 1.1; color: #1729b4; } .prec .blank .stamp { position: absolute !important; left: 50%; top: 50%; transform: translate(-46%, -62%) rotate(-11deg); } .prec .blank .old1 { margin-top: 2px; }
  `);
  /* The one picture they have of you. You did not know that they were taking it */
  function you(w, n) {
    const D = K.dpr(), pad = 8, S = w + pad * 2, cv = canvas(S * D, S * D), g = cv.getContext('2d'), z = w / 104, eye = (x, y, r, px, py) => { form(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, { w: [1, 2.4], seed: 6000 + x, step: 2 }).draw(g, PAPER, C.ink); blot(`${x + px - r * 0.42},${y + py} ${x + px},${y + py - r * 0.46} ${x + px + r * 0.42},${y + py} ${x + px},${y + py + r * 0.46}`, { seed: 6010 + x, step: 2 }).fill(g, C.ink); };
    g.scale(D, D); g.translate(S / 2, S / 2); g.scale(z, z); g.rotate(0.045); const f = form('-51,-50! 0,-51.5 52,-49! 51,0 52,51! 0,50 -50,52! -51.5,0', { w: [1.4, 5], seed: 6020, rough: 0.5 }); f.draw(g, PAPER, C.ink); blot('-46,-45! 47,-45! 47,46! -46,47!', { seed: 6021, rough: 0.5 }).fill(g, '#8fbab2'); g.save(); blot('-46,-45! 47,-45! 47,46! -46,47!', { seed: 6021, rough: 0.5 }).clip(g);
    for (let i = 0; i < 5; i++) { const y = -36 + i * 17; brush(`-48,${y},1.6 0,${y - 0.6},2.4 48,${y + 0.4},1.6`, { seed: 6030 + i }).fill(g, '#5e8d85'); BT.Type.small(g, String(5 - i), 41, y - 7, 11, C.ink, 'center'); } blot('20,-30 60,-36 60,60 -10,60 6,30', { seed: 6040 }).fill(g, C.ink);      // the light comes from one side, as it does in these places
    const arms = ['-29,-33,W -8,-8,W2 28,30,W', '27,-34,W 7,-9,W2 -28,30,W']; for (const [k, c] of [[8, C.ink], [0, C.blue]]) for (const [i, a] of arms.entries()) brush(a.replace(/W2/g, String(23 + k)).replace(/W/g, String(17 + k)), { seed: 6050 + i, rough: 1, step: 3 }).fill(g, c); brush('-31,-29,1 -20,-17,4 -13,-9,1.4', { seed: 6060 }).fill(g, '#5b70f0');
    eye(-10.5, -14, 8.6, 1.4, -2.6); eye(11, -15, 8.6, -0.6, -2.8); brush('-5,3.4,1.2 1,1.6,2.6 7,4,1.2', { seed: 6061 }).fill(g, PAPER); brush('-19,-26,1 -11,-28,3 -4,-25,1', { seed: 6062 }).fill(g, C.ink); brush('5,-26,1 12,-29,3 20,-25,1', { seed: 6063 }).fill(g, C.ink);
    form('-35,20! 34,17! 36,40! -34,43!', { w: [1, 2.6], seed: 6070, step: 3 }).draw(g, C.ink, C.ink); BT.Type.text(g, `No. ${n}`, 0, 30, n > 999 ? 16 : 19, PAPER, { align: 'center', dry: false }); for (const m of [-1, 1]) { brush(`${m * 43},33,9 ${m * 36},28,11 ${m * 31},29,9`, { seed: 6080 + m, step: 2 }).fill(g, C.ink); brush(`${m * 43},33,6 ${m * 36},28,7.6 ${m * 31.6},29,6`, { seed: 6080 + m, step: 2 }).fill(g, C.blue); } g.restore();
    cv.className = 'print'; Object.assign(cv.style, { width: S + 'px', height: S + 'px', margin: -pad + 'px' }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Your picture. You did not smile.'); return cv;
  }
  UI.records = ({ meta } = {}) => ask({ full: true, label: 'Records', back: null, cls: 'prec' }, (p, done) => {
    const m = meta || UI.meta.get(), b = m.best, half = (BT.Stage.view.W - 84) / 2, big = (label, v, col, max = 290, more) => h('div', h('span.lb', label), K.word(v, { size: max > 200 ? 52 : 40, max, color: col || C.ink }), more ? h('p.old1', more) : null), ST = Object.assign({}, W.styles, R.STYLES);
    p.append(head('Permanent record', { back: () => done(null), size: 36, max: BT.Stage.view.W - 92, sub: m.runs ? `${many(m.runs, 'day')} attended, ${m.wins} survived` : 'No days attended yet' }));
    if (!m.runs) {                                             // the form is there already. Nobody has had a reason to fill it in
      const field = (label, said) => { const el = h('p.fld', h('span.lb', label), h('span.hand', said || '')), line = h('i', { style: 'display:block;height:6px;margin-top:-15px' }); K.rule(line, C.ink, { w: 3.4, seed: label }); return [el, line]; };
      const blank = h('div.blank.leaf', h('div.hd2', h('div', h('span.lb', 'name'), h('p.hand', 'You')), you(104, 0)), field('days attended', '0'), field('biggest hit'), field('caught by'), field('signed by a parent', 'My Mom'), h('p.old1', 'Your permanent record is empty. It is the last time you will be able to say that.')), st = K.stamp('Empty', { box: true, size: 46, color: C.red }); blank.append(st);
      leaf(blank, 'index', { seed: 'blank record', line: 999, side: ['cut', 'cut', 'cut', 'cut'] }); p.append(blank); return;
    }
    const how = (r) => (r.old ? `last year, ${many(r.fights || 0, 'page')}` : (r.daily ? `homework${r.practice ? ', second try' : ''}. ` : '') + (r.left ? 'Left early.' : r.won ? 'Got out.' : r.foe && R.SUBJECTS[r.foe] ? `${who(r.foe, r.boss)}, ${share(r.hp)} left` : 'The hallway.'));
    const styles = h('div.sty', Object.keys(ST).map((k) => { const q = (m.styles || {})[k]; return h('span' + (q ? '' : '.no'), art('style_' + k) ? icon('style_' + k, 32, { spent: !q }) : null, h('span', ST[k].name), q && q.won ? tally(q.won, 18) : null); }));
    const inner = h('div.in.scroll', { tabindex: 0 }, h('div.hd2', big('biggest hit', fmt(b.hit), C.hot, half * 2 - 118, m.lastYear && m.lastYear.hit > b.hit ? `Last year ${fmt(m.lastYear.hit)}. Numbers were bigger then.` : null), you(104, m.runs)), h('div.two', big('strike-through', '\u00d7' + b.chain, C.ink, half - 12), big('lines at once', String(b.combo), C.ink, half - 12), big('people in a day', String(b.fights), C.ink, half - 12), big('candy', String(b.candy), C.ink, half - 12), big('quickest way out', b.fastest ? b.fastest + ' turns' : 'none yet', C.ink, half - 12), big('hearts to spare', b.hearts ? String(b.hearts) : 'none yet', C.ink, half - 12)), b.summer ? big('longest summer', many(b.summer, 'fight'), C.hot) : null,
      Object.keys(ST).length ? [h('h3', 'Ways to win'), styles] : null, m.history.length ? [h('h3', 'Lately'), h('ol', m.history.map((r) => h('li', h('span.g', r.grade), h('span', r.signs ? h('span.hand', r.signs) : null, how(r)), h('span.r', fmt(r.hit || 0)))))] : null);
    const folder = h('div.folder.leaf', inner); leaf(folder, 'index', { seed: 'folder', big: true, fill: '#eec073', line: 999 }); p.append(folder);
  });
})(window.BT = window.BT || {});

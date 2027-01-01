/* TIC TAC GO: everything the school keeps on file. Dares, daily homework, the yearbook, and the pictures of everybody. The report card and the records are in report.js.

   UI.photo(id, boss, mood)     takes the picture of somebody. Best while they are on the screen: then it costs one drawing. Whoever has just beaten you is pleased about it
   UI.face(id, {boss})          -> a canvas of 176 x 168, the eyes in the middle, or null if nobody has taken that picture yet
   UI.face.jobs(ids)            -> a list of jobs that take the ones that are missing. An id with a ! is what they turn into       UI.face.later(id, boss, then)   takes it when nobody is touching anything
   UI.crossed(g, x, y, z, o)    your cross in the corner of their picture: you have beaten them. z: half as wide as the picture, o.u 0..1 how far it is written
   UI.el.snap(id, boss, w, o)   a photograph as an element
   UI.signs(way)                -> the day as a line of signs, for the file:  xx?zX / x#$xO
   UI.remark(run, summary)      -> what the red pen says about the page a day ended on: a fact, and one thing you can do better the next minute
   UI.dare.read(hash)           -> what a link carries, checked to the last digit, or null       UI.dare.write(summary, day) -> the link, or ''
   UI.dare.ask(dare)            -> true when taken      UI.dare.begin(dare) -> what UI.meta.start needs to begin exactly that day      UI.dared(summary, day) how it went against whoever dared you, UI.behind() are you?
   UI.daily({date, going})      -> {daily:'2026-12-24', seed:'daily-2026-12-24', practice} | 'on' | null         UI.kitOf(date) what everybody brings that day
                                   going: the day that is running. If it is this very homework there is only one thing to do, go on with it ('on'); if it is another one, whoever begins is asked first
   UI.yearbook({tab, who})      -> null
   UI.patch(level, size)        -> the badge sewn on a kit for the honors it has been through, or null
   UI.deathLine(run)            -> what they shout after you: for the last slip of the expulsion
   UI.dayOf(run)                -> who sat there, what was left of them, and what kind of day it was                                              */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, U = BT.util, { h, ask } = UI, { button, head, leaf, star, kit } = UI.el, { sfx, calm, sleep } = UI.fx, { plain, esc } = UI.words, fmt = U.fmt;
  const R = BT.Rules, W = R.WORDS || {}, { form, blot, brush, canvas, rnd, noise1, TAU } = BT.Ink, PAPER = '#fffaf0';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], COUNT = 'no one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const nice = UI.nice = (d, short) => { const [, m, q] = d.split('-').map(Number); return `${short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1]} ${q}`; };
  const shift = (d, n) => { const [y, m, q] = d.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, q + n)); return t.toISOString().slice(0, 10); };
  const word = (n) => COUNT[n] || String(n), cap = (s) => s[0].toUpperCase() + s.slice(1), an = (g) => (/^[AFS]/.test(g) ? 'an ' : 'a ') + g, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
  /* a share of health as people say it: never 0% of somebody who is still standing */
  const share = (x) => (x > 0 && x < 0.01 ? 'less than 1%' : Math.round(Math.min(1, x || 0) * 100) + '%');
  const palette = (id) => (BT.Cine ? BT.Cine.kit.palette(id) : { ink: C.ink, deep: C.deep, hot: C.hot, accent: C.accent, pale: C.paper });
  const short = () => BT.Stage.ui.H < 720, tall = () => BT.Stage.ui.H >= 800, art = (id) => !!(BT.IconArt && BT.IconArt[id]), icon = (id, size, o) => BT.Icons.img(id, size, Object.assign({ palette: 'color' }, o));
  const who = (id, boss) => { const S = R.SUBJECTS[id]; return !S ? 'Somebody' : id === 'principal' || (boss && !S.solo) ? S.boss : S.student; }, kid = (id) => (id === 'principal' ? 'Payne' : who(id));
  const kits = () => R.KITS || {}, kitName = (id) => { const q = kits()[id] || {}; return q.short || q.name || id; }, thing = (id) => (R.TRINKETS[id] || {}).name || id, NAME = () => BT.NAME || 'Tic Tac GO', periods = () => (R.TUNING && +R.TUNING.periods) || 5;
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
  const PW = 176, PH = 168, VER = 4, JPEG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, seen = new Map(), shots = {};      // shots: the album as far as anybody has looked into it. A phone in private mode has no other
  const book = (key) => { if (!own(shots, key)) { const q = U.store.get('face.' + key, null); shots[key] = q && q.v === VER && (q.src === '' || JPEG.test(q.src)) ? q : null; } return shots[key]; }, keyOf = (id, boss) => id + (boss && R.SUBJECTS[id] && !R.SUBJECTS[id].solo ? '!' : '');
  /* the cloth behind them has the second color of their palette, unless that is what they are made of themselves */
  const CLOTH = { grout: 'hot', 'physics!': 'hot' }, cloth = (id, boss) => palette(id)[CLOTH[keyOf(id, boss)] || 'accent'];
  function shoot(id, boss, mood) {
    const S = BT.Scenes && BT.Scenes[id], I = BT.Ink, D = BT.Doodles, part = boss && S && S.boss ? 'boss' : 'student', keep = [I.queue, I.haste, I.later, I.boil, D && D.list, D && D.draw]; let mine = false, F = null; if (!S || !S[part] || S.standIn) return null;
    const st = (t) => ({ mood, moodT: t, enraged: 0, hp: 1, hurt: 0, talk: 0, load: 0, flood: mood === 'crossed' ? 1 : 0, look: { x: 0, y: 200 }, lift: 0, beat: 0, calm: true }), nil = canvas(8, 8).getContext('2d'), cv = canvas(PW, PH), g = cv.getContext('2d');
    I.queue = Object.assign([], { born: [] }); I.haste = []; I.later = null; I.boil = 0;
    try {
      try { S[part](nil, 5, st(0)); } catch (e) { mine = true; S.build(); S[part](nil, 5, st(0)); }
      if (D) { D.list = [{ k: 'glasses', seed: 1 }]; D.draw = (q, t, f) => { if (F || !f || !f.eyes || !f.eyes.length || f.echo) return; const m = q.getTransform(), at = (p) => [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; F = { eyes: f.eyes.map(at), chin: at(f.chin || f.mouth || f.eyes[0]), top: at(f.top || f.brow || f.eyes[0]) }; }; nil.setTransform(1, 0, 0, 1, 0, 0); try { S[part](nil, 5, st(0.7)); } finally { D.draw = keep[5]; D.list = []; } }
      if (!F) F = { eyes: [[-40, -200], [40, -200]], chin: [0, -110], top: [0, -280] };
      /* from the chin to the top of the head and a bit of air. A hat is not a face, two heads (four eyes) both want to be in it, and nobody is photographed from under the desk */
      const kid = part === 'student', xs = F.eyes.map((e) => e[0]), wide = (Math.max(...xs) - Math.min(...xs)) * 1.5, ex = xs.reduce((n, x) => n + x, 0) / xs.length, up = [F.top[0] - F.chin[0], F.top[1] - F.chin[1]], far = Math.max(110, Math.hypot(...up)), k = kid ? Math.min(1, 275 / far) : 1, z = Math.min(PH / (far * k * 1.5), PW / (wide || 1));
      const mx = wide * z > PW - 1 ? ex : (F.chin[0] + up[0] * k / 2) * 0.6 + ex * 0.4, my = Math.min(F.chin[1] + up[1] * k / 2, kid ? 5 - PH * 0.48 / z : 1e9);
      g.fillStyle = cloth(id, boss); g.fillRect(0, 0, PW, PH); g.setTransform(z, 0, 0, z, PW / 2 - mx * z, PH * 0.52 - my * z); S[part](g, 5, st(0.7)); return cv;
    } finally { if (mine) try { S.free(); } catch (e) { /* it was gone already */ } [I.queue, I.haste, I.later, I.boil] = keep; if (D) { D.list = keep[4]; D.draw = keep[5]; } }
  }
  /* the face they make: whoever had the last word is pleased with themselves, everybody else has been crossed out */
  const faceOf = (id, boss) => { const D = BT.Game && BT.Game.run && BT.Game.run.duel, p = (UI.meta.get().past || {})[id], b = (p && p.boss) || { won: 0, lost: 0 }; return D && D.over && D.foe && D.foe.subject === id && !!D.foe.boss === !!boss ? (D.over === 'win' ? 'crossed' : 'smug') : p && p.last === 'lost' && (boss ? b.lost : p.lost - b.lost) > 0 ? 'smug' : 'crossed'; };
  /* A canvas can come back empty (Stage.lost). Is the picture filed, then it is unpacked once more; if not, it is taken again as soon as everything else stands again (bad: from which epoch on). An empty one must never be filed: WebKit says nothing about it, so everybody hears of it from Ink.onWiped, and one pixel is looked at before it goes into the drawer (there is cloth in every corner) */
  BT.Ink.onWiped(() => seen.forEach((e, key) => { if (!e.im || !e.im.getContext) return; if (e.q.src) seen.delete(key); else e.bad = BT.Stage.epoch; }));
  const blank = (cv) => { try { return !cv.getContext('2d').getImageData(0, 0, 1, 1).data[3]; } catch (e) { return false; } };
  function photo(id, boss, mood = faceOf(id, boss)) {
    const key = keyOf(id, boss); let cv = null; try { cv = shoot(id, key !== id, mood); } catch (e) { cv = null; }       // camera shy
    const q = (shots[key] = { v: VER, src: '' }), e = { q, im: cv, ready: true, bad: 0, anew: () => photo(id, boss, mood) }; if (cv) { seen.set(key, e); cv.addEventListener('contextlost', () => { if (seen.get(key) !== e) return; if (q.src) seen.delete(key); else e.bad = BT.Stage.epoch + 1; }); } else seen.delete(key);
    const file = (n) => { if (shots[key] !== q) return; if (e.bad) { if (BT.Stage.epoch < e.bad) setTimeout(() => file(n), 400); else e.anew(); return; } const k = BT.Cine && BT.Cine.active; if (n && k && !k.spot) { setTimeout(() => file(n - 1), 400); return; } if (cv && blank(cv)) { e.bad = BT.Stage.epoch + 1; setTimeout(() => file(n), 400); return; } if (cv) q.src = cv.toDataURL('image/jpeg', 0.84); U.store.set('face.' + key, q); }; setTimeout(() => file(50), 400); return cv;      // developing and filing it can wait until nobody is looking, and a film is not running either
  }
  UI.photo = (id, boss, mood) => { if (R.SUBJECTS[id]) photo(id, boss, mood); };
  /* the picture that is there now: { im, ready, src }. A stored one needs a moment to be unpacked */
  function shot(id, boss) {
    const key = keyOf(id, boss), q = book(key), old = seen.get(key); if (old && old.q === q) { if (!old.bad || BT.Stage.epoch < old.bad) return old; old.anew(); return seen.get(key) || null; } if (!q || !q.src) return null;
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
  /* You have beaten them: your cross, on a scrap in the corner of their picture. Their eyes stay as they are. x, y: the middle of the picture, z: half as wide as it, u: how far it is written */
  UI.crossed = (g, x, y, z, o = {}) => {
    const u = o.u === undefined ? 1 : o.u; if (u <= 0) return; const a = z * 0.3; g.save(); g.translate(x + z * 0.72, y + z * 0.66); g.rotate(0.08); blot(`${-a - 2},${-a - 1.6}! ${a + 2},${-a - 2}! ${a + 2.6},${a + 3}! ${-a - 1.6},${a + 2.6}!`, { seed: 5800, rough: 0.7, step: 4 }).fill(g, C.ink); blot(`${-a},${-a}! ${a},${-a}! ${a},${a}! ${-a},${a}!`, { seed: 5801, rough: 0.6, step: 4 }).fill(g, PAPER); if (BT.Look) BT.Look.X(g, a * 2, { v: 1, k: U.clamp((u - 0.2) / 0.8) }); g.restore();
  };
  /* a print with a white edge, inked round like everything else. Painted at x, y (its middle), as big as w */
  function print(g, id, boss, x, y, w, o = {}) {
    const hh = w * 0.955, q = rnd(U.hash(id + (boss ? '!' : '')) % 9999), e = shot(id, boss), b = Math.max(1.6, w * 0.05); g.save(); g.translate(x, y); g.rotate(o.rot === undefined ? q.range(-0.06, 0.06) : o.rot); form(K.cut(w, hh, 5850 + (U.hash(id) % 97), w > 60 ? 2 : 1).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, c) => `${(a - w / 2).toFixed(1)},${(c - hh / 2).toFixed(1)}`), { w: [Math.max(0.6, w * 0.014), Math.max(1.8, w * 0.055)], rough: 0.3, step: 4, seed: 5860 }).draw(g, PAPER, C.ink);
    if (e && o.met !== false) { if (e.ready) g.drawImage(e.im, -w / 2 + b, -hh / 2 + b, w - 2 * b, hh - 2 * b); else { g.fillStyle = cloth(id, boss); g.fillRect(-w / 2 + b, -hh / 2 + b, w - 2 * b, hh - 2 * b); } } else shape(g, id, -w / 2 + b, -hh / 2 + b, w - 2 * b, hh - 2 * b, o.met !== false); g.restore(); return !!(e && e.ready);
  }
  /* the same as an element. o: crossed, met. cross(ms) does it while you watch */
  function snap(id, boss, w, o = {}) {
    const D = K.dpr(), pad = Math.round(w * 0.16), S = w + pad * 2, cv = canvas(S * D, S * D), g = cv.getContext('2d'); cv.className = 'print'; Object.assign(cv.style, { width: S + 'px', height: S + 'px', margin: -pad + 'px' }); cv.setAttribute('aria-hidden', 'true');
    const paint = (u = 1) => { if (!cv.width) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S); print(g, id, boss, S / 2, S / 2, w, o); if (o.crossed) UI.crossed(g, S / 2, S / 2, w * 0.5, { u }); };
    paint(); const e = shot(id, boss); if (e && !e.ready) e.wait.then(() => paint()); cv.again = () => { paint(); const f = shot(id, boss); if (f && !f.ready) f.wait.then(() => paint()); };
    cv.cross = (ms) => new Promise((ok) => { o.crossed = 1; if (calm()) { paint(); ok(); return; } sfx('draw_x'); const clock = K.pace(); let t = 0; const go = (now) => { t += clock(now); const u = Math.min(1, t / ms); paint(u); if (u < 1 && cv.isConnected) requestAnimationFrame(go); else ok(); }; go(performance.now()); }); return cv;
  }
  UI.el.snap = snap;
  /* pictures that are missing, one at a time, while nobody is touching anything. each(id, boss) when one is there */
  function develop(list, alive, each) {
    const todo = list.filter(([id, boss]) => R.SUBJECTS[id] && lacks(id, boss)), hand = { down: false, at: 0 }, on = (k, d) => document.addEventListener(k, () => { hand.down = d; hand.at = performance.now(); }, { capture: true, passive: true }); if (!todo.length) return; on('pointerdown', true); on('pointerup', false); on('pointercancel', false); on('scroll', false);
    const next = () => { if (!alive() || !todo.length) return; if (hand.down || performance.now() - hand.at < 380) { setTimeout(next, 220); return; } const [id, boss] = todo.shift(); photo(id, boss); each(id, boss); setTimeout(next, 170); }; setTimeout(next, 500);
  }
  UI.face.later = (id, boss, then) => { if (R.SUBJECTS[id] && lacks(id, boss)) develop([[id, boss]], () => true, then); };

  // ================================================================ the red pen
  /* what the teacher writes next to your last page: W.remarks */
  /* Far away from it: what would have helped the most, and of that only what was really missing today */
  function advice(s) {
    const n = (s.trinkets || []).length, special = (s.marks || []).filter((k) => k !== 'x').length;
    const A = W.remarks; return [(s.linesMax || 0) < 2 && A.cross, (s.longest || 0) < 4 && s.period > 1 && A.long, (s.bites || 0) > 5 && A.red, (s.candy || 0) > 7 && W.put(A.candy, { n: s.candy }), n < 3 && A.case, !special && A.marks, A.hold].filter(Boolean);
  }
  const pick = (list, s) => list[((s.seed || 0) + (s.turns || 0)) % list.length];
  const noteFor = (pen, s) => (Array.isArray(W.remarks[pen.kind]) ? pick(W.remarks[pen.kind], s) : W.remarks.far + ' ' + pick(advice(s), s)).replace('{l}', fmt(pen.left || 0)).replace('{t}', fmt(pen.top || 0)).replace('{p}', cap(share((pen.left || 0) / (pen.max || 1))));
  /* what was lit when it ended: nothing hurts like that, so it comes before anything else */
  const litThen = (run) => { try { const q = JSON.parse(JSON.stringify(run)); q.over = q.duel.over = null; q.hearts = Math.max(1, q.hearts); const w = R.worth(q); return { sum: w.total, won: w.ends === 'it' }; } catch (e) { return { sum: 0 }; } };      // won: a boss gets up again (floor in fight.js), however hard it hits
  function lastPage(run, s) {
    const D = run && run.duel; if (!D || !D.foe || !D.size || !s.death || D.over !== 'loss') return null; const F = D.foe, then = litThen(run), lit = then.sum, top = lit || D.sum || 0, o = { left: F.hp, max: F.hpMax, top };
    return Object.assign(o, { kind: then.won ? 'had' : lit > 0 ? 'held' : s.death.src === 'full' ? 'full' : top && F.hp <= top ? 'close' : 'far' });
  }
  UI.remark = (run, s) => { const q = lastPage(run, s); return q ? noteFor(q, s) : ''; };
  UI.deathLine = (run) => (run.daily && !run.practice ? 'Same time tomorrow?' : (R.line && R.line(run, 'rematch')) || 'Again?');

  /* sewn on by somebody's grandmother, who has questions */
  UI.patch = (level, size = 56) => {
    if (level === undefined || level === null) return null; const D = K.dpr(), cv = canvas(size * D, size * D), z = size / 64 * D, col = [C.accent, C.hot, C.blue, '#1f7a3a', C.deep, '#6a2bb0', '#e0288a', C.ink, C.red][level] || C.accent, on = level ? C.paper : C.ink; K.stay(cv, (g) => { g.scale(z, z); g.translate(32, 32); g.rotate(-0.12);
    const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.push(`${(Math.cos(a) * 25).toFixed(1)},${(Math.sin(a) * 24).toFixed(1)}`); } form(p.join(' '), { w: [1.6, 3.6], seed: 5400 + level, step: 3 }).draw(g, col, C.ink);
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + 0.1; brush(`${Math.cos(a) * 20},${Math.sin(a) * 19},1 ${Math.cos(a) * 24.5},${Math.sin(a) * 23.5},2.6 ${Math.cos(a) * 29},${Math.sin(a) * 28},1`, { seed: 5410 + i, step: 2 }).fill(g, on); }
    if (level) { const t = R.HONORS[level - 1].name.replace('Honors ', ''); BT.Type.text(g, t, 0, 1, Math.min(24, 30 / K.measure(t)), on, { align: 'center' }); } else blot('0,-14! 4.3,-4.3! 14,-4.1! 6.3,2.4! 9.3,12.5! .4,6.9! -8.8,12.9! -6,2.2! -14,-3.7! -4.1,-4.5!', { seed: 5430, step: 2 }).fill(g, on); });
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
  const FULL = (p) => (p === 1 ? 5 : p === 5 ? 3 : 6);       // so many stops has a period, with whoever sits at the top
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
    /* the homework of that day is being done right now: whatever begins after it is a second try */
    open(date) { const q = U.store.get('run', null); return !!q && q.v === R.EDITION && q.daily === date && !q.practice && !q.over; },
    begin: (d) => (d.kind === 'homework' ? { seed: 'daily-' + d.date, daily: d.date, kit: UI.kitOf(d.date), honors: 0, practice: d.date !== UI.today() || !!(UI.meta.get().daily[d.date] && !UI.meta.get().daily[d.date].old) || UI.dare.open(d.date), dare: { far: d.far, foe: null, left: d.left, grade: d.grade } } : { seed: d.seed, kit: d.kit, honors: d.honors, first: d.first, rough: d.rough, capsule: d.capsule, dare: { far: d.far, foe: d.foe, left: d.left, grade: d.grade } }),
    ask(d) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* framed: then it is asked again next time */ }
      if (d.kind === 'old') return ask({ label: 'An old dare', back: false, cls: 'dare' }, (p, ok) => {
        const slip = h('div.slip.leaf', h('div', h('p.big', 'This dare is from last year.'), h('p.tx', 'They have rebuilt the school since. Nobody sits where they used to sit, and nobody remembers who won.'), h('p.hand', 'Ask them for a new one.'))); leaf(slip, 'note', { seed: 'oldnote', folds: [1, 1], fill: '#ecd8a6', print: (g, S) => { BT.Paper.ring(g, S.w - 34, S.h - 40, { r: 38 }); BT.Paper.doodle(g, 'skull', S.w - 32, 34, 26, C.blue, 0.2); } }); p.append(head('A dare', { size: 38, close: () => ok(false) }), slip, h('div.foot', button('Fair enough', () => ok(false), { first: true, cls: 'most' })));
      });
      const m = UI.meta.get(), hw = d.kind === 'homework', done = hw && m.daily[d.date] && !m.daily[d.date].old, late = hw && d.date !== UI.today(), was = U.store.get('run', null), going = hw && UI.dare.open(d.date), fate = was && was.v === R.EDITION && (was.over || was.daily || was.taps > 0 || wayOf(was).length > 1) ? UI.fate(was) : '', out = d.far === 0, p5 = Math.floor(d.far / 10), kitId = hw ? UI.kitOf(d.date) : d.kit, boss = d.far % 10 === FULL(p5);
      return ask({ label: 'A dare', back: false, cls: 'dare' }, (p, ok) => {
        const foe = d.foe ? who(d.foe, boss) : null, say = out ? `Somebody survived this exact day.${!hw && R.HONORS[d.honors - 1] ? ` On ${R.HONORS[d.honors - 1].name}.` : ''} They have not stopped talking about it.` : `Somebody got ${an(d.grade)} on ${hw ? 'this homework' : 'this exact day'}. ${foe ? `${foe} got them` : 'It ended'} in ${p5 === 5 ? 'the long hallway' : 'period ' + p5}${d.left ? `, with ${share(d.left)} left` : ''}. Do better.`;
        const same = `${hw ? (late ? `It was due on ${nice(d.date)}. It will not count, but they will know.` : going ? 'You are in the middle of this one. This would be a second try.' : done ? 'You have handed this one in already. This would be a second try.' : 'Everybody gets the same day, and one try counts.') : 'Same map, same people, same luck.'} You bring ${(kits()[kitId] || {}).with || 'nothing'}${hw || UI.meta.has(kitId, m) ? '' : ', on loan'}.`;
        const st = K.stamp(d.grade, { size: 36, color: C.red, label: 'Grade ' + d.grade }), slip = h('div.slip.leaf', h('div.pc', d.foe ? snap(d.foe, boss, 104, out ? { crossed: 1 } : {}) : h('span.kitpic', kit(kitId, 104)), st), h('p.big', say)); leaf(slip, 'note', { seed: 'dare' + (d.seed || d.date), folds: [1, 1], lined: true }); if (d.foe) develop([[d.foe, boss]], () => slip.isConnected, () => { const c = slip.querySelector('.print'); if (c) c.again(); });
        p.append(...[head(hw ? 'Homework' : 'A dare', { size: 38 }), slip, h('p.tx', same), fate ? h('p.tx.warn', fate) : null, h('div.foot', button('Nope', () => ok(false), { kind: 'plain' }), button('Take the dare', () => ok(true), { first: true, cls: 'most' }))].filter(Boolean));
      });
    },
  };
  /* who sat there, what was left of them, and whether this day counts. UI.meta.finish writes the same thing into run.filing.day */
  const dayOf = UI.dayOf = (run) => { const D = run && run.duel, d = (run && run.death) || {}, there = D && D.foe && D.over !== 'win' && (!d.kind || FIGHT.test(d.kind)); return { foe: there || (D && D.foe && run.over === 'victory') ? { id: D.foe.subject, name: D.foe.name, boss: !!D.foe.boss, hp: D.over === 'win' ? 0 : D.foe.hp, max: D.foe.hpMax, top: D.sum || 0, rounds: D.foe.boss ? D.foe.phase - 1 : 0, short: D.short || 0 } : null, where: d.kind || null, practice: !!(run && run.practice), dare: (run && run.dare) || null, capsule: (run && run.capsule) || null, first: !!(run && run.first), rough: !!(run && run.rough) }; };
  /* against whoever has dared you: one breath */
  UI.behind = (s, day) => !(s.won || further(farOf(wayOf(s), s.won), day.dare.far === undefined ? 11 : day.dare.far) > 0);
  UI.dared = (s, day) => {
    const D = day.dare, foe = day.foe, mine = farOf(wayOf(s), s.won), theirs = D.far === undefined ? 11 : D.far, l = foe && foe.max ? foe.hp / foe.max : 1, d = further(mine, theirs) || (s.won ? 0 : Math.sign(D.left - l));
    return theirs === 0 && s.won ? 'You both got out. Nobody else needs to know.' : theirs === 0 ? 'They got out. You did not. They will hear about this.' : s.won ? 'You got out. They did not. Tell them.' : mine === theirs ? `Same stop. They had ${share(D.left)} to go, you had ${share(l)}.` : d > 0 ? 'You got further than they did. Tell them.' : 'They got further. Once more?';
  };

  // ================================================================ something to send
  /* straight from the tap. A page inside somebody else's page may not be allowed to: then it lies there, selected, and a long press does the rest */
  const copy = UI.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* refused, or an old phone */ }
    return ask({ label: 'Copy it yourself', back: false, cls: 'copyit' }, (p, done) => {
      const t = h('textarea', { readonly: true, rows: 7, 'aria-label': 'Your result' }); t.value = text; t.addEventListener('contextmenu', (e) => e.stopPropagation()); const box = h('div.slip.leaf', t); leaf(box, 'index', { seed: 'copyit', line: 999 });
      const all = () => { t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, text.length); }; t.addEventListener('click', all);
      const sub = h('p.sub', 'Hold your finger on it, then copy.'), top = head('Copy it', { size: 34, close: () => done(false) }); top.querySelector('.ttl').append(sub); p.append(top, box, h('div.foot', button('Done', () => done(false), { first: true, kind: 'plain' })));
      requestAnimationFrame(() => { all(); try { if (document.execCommand('copy')) sub.textContent = 'Copied, probably. If not, hold your finger on it.'; } catch (e) { /* the finger it is */ } });
    });
  };
  const copyButton = (label, text, o = {}) => { const b = button(label, async () => { const ok = await copy(text()); sfx(ok ? 'stamp' : 'tap'); if (!ok) return; b.querySelector('.t').textContent = 'Copied'; const s = b.querySelector('.s'); if (s) s.textContent = o.then || 'now ruin their day'; UI.live('Copied'); }, Object.assign({ kind: 'plain', seed: 'copyres' }, o)); return b; };

  // ================================================================ daily homework
  UI.css(`
    .hw .leaf.today { padding: 25px 18px 18px 20px; display: grid; gap: 13px; transform: rotate(-.6deg); margin: 2px 0; } .hw .two1 { display: grid; grid-template-columns: 86px minmax(0, 1fr); gap: 14px; align-items: center; min-height: 82px; } .hw .two1 .pc { display: grid; place-items: center; } .hw .two1 .nm { font-size: 22px; } .hw .two1 .tx { font-size: 17px; margin-top: 2px; }
    .hw .week1 { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; flex: none; } .hw .day1 { color: var(--ink); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; height: 60px; position: relative; } .hw .day1 b { font: 20px/1 Thick; min-height: 20px; color: #c8201a; } .hw .day1 > span:last-child { font: 16px/1 Pencil; } .hw .day1.not { color: var(--dim); } .hw .day1 b.begun { font: 17px/20px Hand; color: var(--blue); } .hw .foot > .btn:first-child:not(:only-child) { flex: .8; }
  `);
  /* across: homework, a dare, and what the phone would not copy (the drawer you bring a save in is a .copyit too, and has no second column). The paper lies on one side, and what is said about it and the buttons are on the other, under the thumb */
  UI.css([['.hw', '.today'], ['.dare', '.slip'], ['.copyit:not(.drawer)', '.slip']].map(([a, paper]) => `
    .side ${a} .panel { --w: min(860px, calc(100% - var(--safe-left) - var(--safe-right) - 16px)); display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); grid-auto-rows: auto; gap: 14px 26px; padding: 18px 20px calc(16px + var(--safe-bottom)); } .side ${a} .panel > * { grid-column: 2; } .side ${a} .panel > ${paper} { grid-column: 1; grid-row: 1 / span 5; align-self: center; margin: 0; } .side .lefty ${a} .panel, .side #ui.lefty ${a} .panel { grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); } .side .lefty ${a} .panel > * { grid-column: 1; } .side .lefty ${a} .panel > ${paper} { grid-column: 2; }
    .side ${a} .panel > .skin { grid-area: auto; } .side.short ${a} .panel { gap: 9px 20px; padding: 14px 16px calc(10px + var(--safe-bottom)); max-height: calc(100% - 14px); } .side ${a} .foot { align-self: end; }`).join('') + `
    .side.short .hw .leaf.today { padding: 18px 16px 14px 18px; gap: 9px; } .side.short .hw .today .tx { font-size: 16px; line-height: 1.12; } .side.short .hw .day1 { height: 52px; } .side.short .dare .slip .big { font-size: 19px; }
  `);
  /* what is waiting on that day. Asked of the rules, exactly as they would roll it */
  const homework = (d) => { try { const run = R.newRun({ seed: 'daily-' + d, daily: d }), map = run.map; return { kit: run.kit, boss: map && R.SUBJECTS[map.boss] ? map.boss : null, first: map ? map.rows[0].map((q) => q.foe).filter((q) => R.SUBJECTS[q]) : [] }; } catch (e) { return { kit: 'backpack', boss: null, first: [] }; } };
  UI.daily = ({ meta, date, going } = {}) => ask({ label: 'Daily homework', back: null, cls: 'hw', turn: true }, (p, done) => {
    const m = meta || UI.meta.get(), d = date || UI.today(), got = (q) => m.daily[q] && !m.daily[q].old ? m.daily[q] : null, mine = got(d), now1 = going && !going.over && going.daily === d ? going : null, open = (q) => !!going && !going.over && !going.practice && going.daily === q, week = [6, 5, 4, 3, 2, 1, 0].map((n) => shift(d, -n)), day = homework(mine ? shift(d, 1) : d), low = !BT.Stage.ui.side && short();      // across the paper has a side to itself
    let run = 0; for (let k = mine ? 0 : -1; got(shift(d, k)); k--) run++;
    /* enough of the day is kept to say it again */
    const told = () => UI.shareText({ daily: d, grade: mine.grade, signs: mine.signs, won: mine.won, summer: false, death: mine.won ? null : { period: mine.period }, period: mine.period, bestHit: mine.hit, chainMax: mine.chain || 0, seed: mine.seed || 0, turns: 0, honors: 0 }, { far: mine.won ? 0 : U.clamp(mine.period || 1, 1, 5) * 10 + U.clamp(String(mine.signs || 'O').split(' / ').pop().length, 1, 9), foe: mine.foe ? { id: mine.foe, hp: mine.hp, max: 1, boss: mine.boss } : null });
    const row = (pc, tag, title, text) => h('div.two1', h('span.pc', pc), h('div', h('span.kd', tag), h('div.nm', title), text ? h('p.tx', { html: text }) : null)), rule = (kits()[day.kit] || {}).text || '';
    const sheet = h('div.leaf.today', mine ? h('div', h('span.kd', `${an(mine.grade)}${mine.won ? '' : ', period ' + (mine.period || 1)}`)) : null, row(kit(day.kit, 82), mine ? 'tomorrow everybody brings' : 'today everybody brings', kitName(day.kit), low || mine ? null : plain(rule)),
      day.boss && !mine ? row(snap(day.boss, true, 68), 'at the top of the first map', who(day.boss, true), day.first.length ? `On the way: ${esc(day.first.map(kid).join(day.first.length > 2 ? ', ' : ' or '))}.` : null) : null); leaf(sheet, 'index', { seed: 'hw' + d, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); if (day.boss) develop([[day.boss, true]], () => sheet.isConnected, () => { const c = sheet.querySelector('.print'); if (c) c.again(); });
    p.append(head(nice(d), { size: 40, max: 280, sub: mine ? 'Handed in. Only the first try counts.' : 'Everybody in the world gets this exact day.', close: () => done(null) }),
      h('div.week1', week.map((q, i) => { const r = m.daily[q], now = q === d, el = h('div.day1' + (now || r || open(q) ? '' : '.not'), { 'aria-label': `${nice(q)}: ${open(q) ? 'begun' : r ? r.grade : 'not done'}` }, open(q) ? h('b.begun', 'begun') : h('b', r && !(now && r.old) ? r.grade : now ? '?' : ''), h('span', String(+q.slice(8)))); if (now || r || open(q)) leaf(el, 'index', { seed: 'day' + q, curl: [], line: 999, wild: 1, fill: now ? '#fffaf0' : '#d6ccb9' }); else K.paper(el, { seed: q, fill: '#2c2622', jitter: 2, w: [0.6, 2] }); return el; })),
      sheet, h('p.tx', run > 1 ? `${cap(word(run))} days in a row. ${mine ? '' : 'One try counts.'}` : mine ? '' : 'One try counts. No honors, no excuses.'),
      h('div.foot', mine ? copyButton('Copy', told, { sub: 'your first try' }) : '', now1 ? button('Go on', () => done('on'), { first: true, cls: mine ? 'most' : 'huge', sub: `${now1.practice ? 'second try, ' : ''}${UI.whereabouts(now1)}` }) : button(mine ? 'Second try' : 'Do it', async () => { if (await UI.leave(going, mine ? 'Try it again?' : 'Do your homework?', mine ? 'Second try' : 'Do it')) done({ daily: d, seed: 'daily-' + d, practice: !!mine }); }, { first: true, cls: mine ? 'most' : 'huge', kind: mine ? 'plain' : 'go', sub: mine ? 'does not count' : null })));
  });

  // ================================================================ yearbook
  UI.css(`
    .yb.full { background: #14100f; } .yb .panel { gap: 0; } .yb .ears { display: flex; gap: 7px; margin: 2px 0 6px; flex: none; } .yb .ear { flex: 1 1 auto; min-height: 46px; padding: 4px 6px 6px; text-align: center; font: 19px/1 Thick; color: #fffaf0; white-space: nowrap; } .yb .ear > span:last-child { position: relative; z-index: 1; } .yb .ear[aria-selected=true] { color: var(--ink); }
    .yb .in { flex: 1; min-height: 0; margin: 0 -16px; padding: 8px 16px 18px; } .yb .in h3 { font: 23px/1.1 Thick; color: #fffaf0; margin: 20px 0 4px; display: flex; align-items: center; gap: 9px; } .yb .in h3:first-child { margin-top: 0; } .yb .in h3 small { font: 17px/1 Pencil; color: #b9ae9d; margin-left: auto; flex: none; white-space: nowrap; }
    .yb .faces1 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 8px; padding: 10px 0 4px; } .yb .fc { position: relative; display: grid; justify-items: center; gap: 6px; min-width: 0; transition: transform .16s var(--slap); } .yb .fc[aria-selected=true] { transform: scale(1.06); z-index: 1; } .yb .fc .nm { font: 18px/1 Thick; text-align: center; color: #b9ae9d; } .yb .fc[aria-selected=true] .nm { color: #fffaf0; } .yb .fc .print { display: block; } .yb .fc .new { position: absolute; right: 0; top: -6px; background: var(--hot); color: #fff6e6; font: 16px/1 Thick; padding: 4px 6px 5px; transform: rotate(7deg); }
    .yb .note1 { margin: 0 -4px -2px; padding: 14px 17px 13px; min-height: 148px; flex: none; z-index: 3; color: var(--ink); } .yb .note1 .top1 .nm { font-size: 22px; } .yb .note1 .kd { color: #6d5f55; margin-top: 2px; } .yb .note1 .ink { line-height: 1.14; padding: 8px 4px 3px 2px; transform-origin: 40% 50%; text-wrap: pretty; } .yb .ink .by { display: block; text-align: right; font-size: 1.12em; line-height: 1; padding-right: 8px; } .yb .ink.flipped { transform: rotate(180.8deg) !important; transform-origin: 50% 50%; }
    .yb .tiles { padding: 6px 0 4px; gap: 8px 4px; grid-template-columns: repeat(auto-fill, minmax(52px, 1fr)); } .yb .tile[aria-selected=true]::after { background: #fffaf0; } .yb .note1.th { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 14px; align-items: center; } .yb .note1.th .nm { font-size: 22px; } .yb .note1.th .tx { font-size: 18px; margin-top: 3px; } .yb .note1.th .fl1 { font: 17px/1.15 Hand; color: #6d5f55; margin-top: 4px; }
    .yb .st { display: grid; grid-template-columns: 46px minmax(0, 1fr); gap: 12px; align-items: center; padding: 7px 0; color: #fffaf0; } .yb .st + .st { border-top: 2px solid #2c2622; } .yb .st .nm { font-size: 20px; } .yb .st .tx { color: #d6ccb9; } .yb .st:not(.got) .nm, .yb .st:not(.got) .tx { color: #b9ae9d; }
    @media (max-height: 720px) { .yb .note1 { min-height: 112px; padding-block: 11px 9px; } .yb .note1 .ink { padding: 5px 4px 2px 2px; } } @media (max-width: 374px) { .yb .ear { font-size: 17px; } }
    /* across it lies open: the faces on one side, and on the other the page of whoever you point at. On a phone the faces are where the thumb is */
    .side .yb:where(:not(.gbook)).full .panel { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) var(--note); column-gap: 26px; padding: calc(18px + var(--safe-top)) calc(30px + var(--safe-right)) calc(20px + var(--safe-bottom)) calc(30px + var(--safe-left)); } .side.short .yb:where(:not(.gbook)).full .panel { grid-template-columns: var(--note) minmax(0, 1fr); column-gap: 16px; padding: calc(8px + var(--safe-top)) calc(12px + var(--safe-right)) max(8px, var(--safe-bottom)) calc(12px + var(--safe-left)); } .side.short .lefty .yb:where(:not(.gbook)).full .panel { grid-template-columns: minmax(0, 1fr) var(--note); }
    .side .yb:where(:not(.gbook)) .head { grid-area: 1 / 1; } .side .yb:where(:not(.gbook)) .ears { grid-area: 1 / 2; align-self: center; margin: 0; } .side .yb:where(:not(.gbook)) .in { grid-area: 2 / 1; margin: 0 -8px; padding: 26px 8px 24px; } .side .yb:where(:not(.gbook)) .note1 { grid-area: 2 / 2; margin: 8px 0 0; padding: 26px 26px 22px; min-height: 0; display: flex; flex-direction: column; } .side.short .yb:where(:not(.gbook)) .in { grid-area: 2 / 2; padding-top: 14px; } .side.short .yb:where(:not(.gbook)) .note1 { grid-area: 2 / 1; margin: 8px 0 0; padding: 14px 16px 12px; } .side.short .lefty .yb:where(:not(.gbook)) .in { grid-area: 2 / 1; } .side.short .lefty .yb:where(:not(.gbook)) .note1 { grid-area: 2 / 2; } .side .yb:where(:not(.gbook)) ul.in, .side.short .yb:where(:not(.gbook)) ul.in, .side.short .lefty .yb:where(:not(.gbook)) ul.in { grid-area: 2 / 1 / 3 / 3; }
    .side .yb:where(:not(.gbook)) .faces1 { grid-template-columns: repeat(var(--n), 1fr); gap: 16px 8px; } .side .yb:where(:not(.gbook)) .fc { cursor: pointer; } @media (hover: hover) and (pointer: fine) { .side .yb:where(:not(.gbook)) .fc:hover .nm { color: #fffaf0; } } .side .yb:where(:not(.gbook)) .top1 .print { margin-inline: auto !important; display: block; } .side .yb:where(:not(.gbook)) .top1 .pc1 { display: grid; place-items: center; margin-bottom: 20px; } .side .yb:where(:not(.gbook)) .note1 .top1 .nm { font-size: 31px; } .side .yb:where(:not(.gbook)) .note1 .kd { font-size: 19px; margin-top: 5px; } .side .yb:where(:not(.gbook)) .note1 .ink { padding-top: 16px; } .side.short .yb:where(:not(.gbook)) .top1 { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 14px; align-items: center; } .side.short .yb:where(:not(.gbook)) .top1 .pc1 { margin: 0; grid-row: 1 / 3; } .side.short .yb:where(:not(.gbook)) .note1 .top1 .nm { font-size: 21px; align-self: end; } .side.short .yb:where(:not(.gbook)) .note1 .kd { font-size: 16px; align-self: start; margin: 0; } .side.short .yb:where(:not(.gbook)) .note1 .ink { padding-top: 9px; }
    .side .yb:where(:not(.gbook)) ul.in { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); column-gap: 34px; align-content: start; } .side .yb:where(:not(.gbook)) .st, .side .yb:where(:not(.gbook)) .st + .st { border-top: 2px solid #2c2622; } .side.short .yb:where(:not(.gbook)) ul.in { column-gap: 22px; }
  `);
  /* Everybody signs the way they talk: [font, size, lean, turn, how far apart, color from their own palette] */
  const HAND = {
    history: ['Pencil', 19, -4, -0.8, 0.2, 'deep'], myth: ['Hand', 24, -6, -2.4, 0, 'hot'], biology: ['Hand', 23, 5, 1.6, 0.4, 'deep'], physics: ['Hand', 22, 0, 0.8, 0, 'deep'], chemistry: ['Hand', 25, 8, -2, 0, 'deep'], math: ['Pencil', 18, 0, 0, 1.2, 'deep'], art: ['Hand', 27, -12, -3, -0.6, 'hot'],
    music: ['Pencil', 22, -14, 0, 0, 'deep'], gym: ['Thick', 19, -13, -2.6, 0, 'deep'], lunch: ['Hand', 22, 4, 2.4, 0.3, 'deep'], geography: ['Hand', 22, 0, -1.4, 0.8, 'deep'], astronomy: ['Hand', 19, 6, 1, 1, 'deep'], literature: ['Pencil', 21, -12, 0, 0, 'hot'], drama: ['Hand', 28, -9, -3, -0.4, 'deep'], computers: ['Hand', 19, 0, 0, 2, 'deep'], principal: ['Pencil', 20, 0, 0, 0.4, 'hot'],
    brick: ['Thick', 19, 0, -1.8, 1, 'deep'], twins: ['Hand', 22, -5, -1, 0, 'deep'], gwen: ['Pencil', 20, 0, 0, 0.6, 'deep'], grout: ['Hand', 22, 7, 1.4, 0.4, 'deep'], kyle: ['Hand', 26, -12, -2.6, -0.4, 'deep'], nibbles: ['Hand', 23, 3, 2.6, 1.2, 'hot'], percy: ['Pencil', 22, -15, 0, 0, 'hot'], moe: ['Hand', 22, 5, 3.4, 1.4, 'deep'], timmy: ['Hand', 29, 0, -3.4, 2, 'deep'],
    eddie: ['Hand', 25, 9, 2.4, 0, 'deep'], corruption: ['Thick', 20, -9, 1.6, 3, 'deep'],
  };
  const signed = (n) => (n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
  function between(id, q) {
    const w = kid(id); if (!q || !(q.won + q.lost)) return `You have not beaten ${w} yet.`; const he = id === 'principal' ? 'he' : w;
    return `You ${q.won}, ${w} ${q.lost}. ` + (q.last === 'lost' ? `Last time ${he} had ${share(q.left)} left.` : q.won === 1 && !q.lost ? 'Undefeated. For now.' : 'You won the last one.');
  }
  UI.yearbook = ({ meta, tab = 'foes', who: whom } = {}) => { let open = null; return ask({ full: true, night: true, label: 'Yearbook', back: null, cls: 'yb', turn: true }, (p, done) => {      // open: whose page it is, for when the book is turned
    const m = meta || UI.meta.get(), body = h('div', { style: 'display:contents' }), news = (m.unread || []).slice(), S = R.SUBJECTS;
    const foes = () => {
      const all = Object.keys(S).filter((id) => !S[id].deep || m.seenFoes.includes(id) || id === whom), as = (id) => id === 'principal' || !!S[id].deep, seen1 = (id) => m.seenFoes.includes(id) || id === whom, beat = (id) => m.beatenFoes.includes(id), past = (id) => (m.past || {})[id] || null, wins = (id) => (past(id) || {}).won || 0, detail = h('div.note1.leaf'), cells = {}, late = meta ? [] : all.filter((id) => beat(id) && !(m.crossed || []).includes(id)), slow = late.length < 4 ? late : [];      // whoever you have beaten since you last looked gets the cross while you watch
      if (late.length) UI.meta.set({ crossed: (m.crossed = all.filter(beat)) });      // and once is enough, however often the page is turned
      /* across the page is as high as the glass and no higher: whoever has a lot to say gets a smaller picture, and then writes smaller, until it is all on the paper */
      const fit = () => {
        const V = BT.Stage.ui, c = detail.querySelector('.pc1 .print'), inks = [...detail.querySelectorAll('.ink')]; if (!c || !detail.isConnected) return; const z0 = parseFloat(c.style.width), m0 = parseFloat(c.style.margin), f0 = inks.map((e) => parseFloat(e.style.fontSize)), big = V.short ? 1.04 : 1.4, nm = detail.querySelector('.nm');
        for (let k = 1; k > 0.44; k -= 0.07) { c.style.width = c.style.height = z0 * k + 'px'; c.style.margin = m0 * k + 'px'; inks.forEach((e, i) => { e.style.fontSize = f0[i] / big * (1 + (big - 1) * Math.max(0, k - 0.5) * 2) + 'px'; }); const last = detail.lastElementChild; if (last.offsetTop + last.offsetHeight <= detail.clientHeight - (V.short ? 5 : 14) && nm.scrollWidth <= nm.clientWidth) break; }
      };
      const show = (id, quiet) => {
        open = id; const V = BT.Stage.ui, big = V.side ? (V.short ? 1.04 : 1.4) : 1, s = S[id], P = palette(id), H = HAND[id] || HAND.lunch, lines = seen1(id) && s.say && s.say.yearbook, text = lines ? String(lines[Math.min(signed(wins(id)), lines.length - 1)] || '') : '', w = (W.people || {})[id]; for (const k in cells) cells[k].setAttribute('aria-selected', k === id);
        const mine = id === 'principal' ? 'P. Payne' : s.student, by = text.toLowerCase().endsWith(' ' + mine.toLowerCase()) ? text.length - mine.length : 0, css = (skew) => `font-family:${H[0]};font-size:${H[1] * big}px;letter-spacing:${H[4]}px;color:${P[H[5]]};transform:rotate(${H[3]}deg) skewX(${skew}deg)`, two = text.split('\n'), ink = two.length > 1 ? h('div', two.map((q, i) => h('p.ink', { style: css(i ? 9 : H[2]) }, q))) : h('p.ink', { style: css(H[2]) }, by ? [text.slice(0, by), h('span.by', text.slice(by))] : text); if (id === 'physics' && !wins(id)) ink.classList.add('flipped');
        const boss = !s.solo && !s.deep && id !== 'principal' && (((past(id) || {}).boss || {}).won || ((past(id) || {}).boss || {}).lost), title = !seen1(id) ? 'Nobody you know' : s.solo ? s.student : as(id) ? s.boss : boss ? `${s.student}, ${s.boss}` : s.student;
        detail.replaceChildren(...[detail.querySelector(':scope > .skin'), h('div.top1', V.side ? h('span.pc1', (large = snap(id, as(id), V.short ? 104 : Math.min(250, V.H * 0.36, note - 90), { crossed: beat(id) && !slow.includes(id) ? 1 : 0, met: seen1(id), rot: -0.025 }))) : null, h('div.nm', title), h('p.kd', seen1(id) ? between(id, past(id)) : 'You have not sat across from this one yet.')), text ? ink : seen1(id) ? h('p.tx', { style: 'margin-top:6px' }, (w && w.who) || '') : null].filter(Boolean)); leaf(detail, 'index', { seed: 'f' + id, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); if (V.side) fit();
        const flag = cells[id] && cells[id].querySelector('.new'); if (flag && !quiet) { flag.remove(); news.splice(news.indexOf(id), 1); if (!meta) UI.meta.set({ unread: UI.meta.get().unread.filter((q) => q !== id) }); }
      };
      let large = null; const V = BT.Stage.ui, note = V.short ? U.clamp(V.W * 0.36, 262, 330) : U.clamp(V.W * 0.33, 310, 430), room = V.W - (V.safe.left || 0) - (V.safe.right || 0) - note - (V.short ? 40 : 86), n = Math.max(4, Math.round(room / (V.short ? 104 : 138))); if (V.side) { p.style.setProperty('--note', note + 'px'); p.style.setProperty('--n', n); }
      const cw = V.side ? Math.floor((room - (n - 1) * 8) / n) : Math.floor((V.W - 32 - 16) / 3), wide = Math.min(V.side && !V.short ? 124 : 110, cw - 8), face = (id, i) => { const s = S[id], ok = seen1(id), n = wins(id); return (cells[id] = h('button.fc', { role: 'option', 'data-id': id, 'aria-label': ok ? `${s.student}${beat(id) ? `, beaten${n > 1 ? ` ${n} times` : ''}` : ''}${news.includes(id) ? ', wrote something new' : ''}` : 'Not met yet', onclick: () => { sfx('card_hover'); show(id); } }, snap(id, as(id), wide, { crossed: beat(id) && !slow.includes(id) ? 1 : 0, met: ok, rot: [-0.03, 0.024, 0.012, -0.02][i % 4] }), h('span.nm', ok ? (id === 'principal' ? 'P. Payne' : s.student) : '?'), news.includes(id) ? h('span.new', 'new') : null)); };
      const part = (title, list) => (list.length ? [h('h3', title, h('small', `${list.filter(beat).length} of ${list.length} beaten`)), h('div.faces1', { role: 'listbox', 'aria-label': title }, list.map(face))] : []), solo = all.filter((id) => S[id].solo && id !== 'timmy');
      const page = h('div.in.scroll', { tabindex: 0 }, part('Classmates', all.filter((id) => !S[id].solo && !as(id))), part('Detention', solo), part('And these two', all.filter((id) => id === 'principal' || id === 'timmy')), part('Under the school', all.filter((id) => S[id].deep)));
      const start = open || whom || slow[0] || news[0] || all.find(seen1) || all[0]; body.replaceChildren(UI.el.further(page), detail); show(start); requestAnimationFrame(() => { if (BT.Stage.ui.side && page.isConnected) show(open, true); const b = cells[start]; if (b && start !== all[0]) b.scrollIntoView({ block: 'center' }); });
      (async () => { await sleep(520); for (const id of slow) { if (!page.isConnected) return; const c = cells[id].querySelector('.print'); if (id !== slow[0]) cells[id].scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); await c.cross(260); if (large && open === id) { const q = large; q.cross(1); } await sleep(180); } })();
      /* picture day. Nobody waits for it */
      develop(all.filter(seen1).map((id) => [id, as(id)]), () => page.isConnected && !p.parentNode.classList.contains('leaving'), (id) => { if (cells[id]) cells[id].querySelector('.print').again(); if (large && open === id) large.again(); });
    };
    const stars = () => { const F = R.FEATS, ids = Object.keys(F), got = (id) => m.feats.includes(id); body.replaceChildren(UI.el.further(h('ul.in.scroll', { tabindex: 0 }, ids.slice().sort((a, b) => got(b) - got(a)).map((id) => h('li.st' + (got(id) ? '.got' : ''), star(42, got(id)), h('div', h('div.nm', F[id].name), h('p.tx', { html: plain(F[id].text) }))))))); };
    const go = { foes, stars }, ears = h('div.ears', { role: 'tablist' }), turn = (id) => { tab = id; [...ears.children].forEach((b) => K.ear(b, b.dataset.id === id)); go[id](); }; if (whom && !open) tab = 'foes';
    [['foes', 'Faces'], ['stars', 'Stars']].forEach(([id, label]) => ears.append(h('button.ear', { role: 'tab', 'data-id': id, onclick: () => { sfx('page_turn'); turn(id); } }, h('span', label)))); p.append(head('Yearbook', { back: () => done(null) }), ears, body); turn(tab);
  }); };
})(window.BT = window.BT || {});

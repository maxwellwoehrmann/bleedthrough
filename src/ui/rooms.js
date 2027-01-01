/* TIC TAC GO: the quiet rooms. Nobody is fighting in here. One look, one thumb, ten seconds.

   UI.bring({meta})        -> {kit, honors} | null     what do you bring to school? Every day begins with this page. Whatever is new gets a moment of its own first
   UI.opened()             -> resolves when whatever a boss has just given back to the school (UI.meta.news) has had its moment. Nothing new: at once.   UI.opened.ahead(foe)   a list of small jobs: its pictures, before the boss is quite down
   UI.study(run, {on})     -> resolves when the hour is over. Put your head down, or open a book. It asks R.study and tells on(events)
   UI.event(run, {on})     -> resolves when you walk on. A picture, a few words, two or three ways out. It asks R.event and tells on(events)

   All three open again from the run alone, so nothing is lost if the page is closed in the middle. Pictures come from BT.Vignettes and
   BT.Icons, paper from BT.Paper, words from R.WORDS. Where one of them is missing there is a letter, a plain scrap, an empty hallway. */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, R = BT.Rules, { h, ask } = UI, { button } = UI.el, { sfx, calm, sleep } = UI.fx, { plain, esc } = UI.words;
  const { form, blot, brush, canvas, drop, rnd, noise1, clamp, lerp, outBack, TAU } = BT.Ink;
  const NIGHT = '#14100f', TEAL = '#0d6a72', HOT = '#df3d1c', SUN = '#ffc914', BONE = '#f9ebd0', WHITE = '#fffaf0';
  const has = (id) => !!(BT.IconArt && BT.IconArt[id]), view = () => BT.Stage.ui, dpr = K.dpr, G = R.GRADES || ['C', 'B', 'A', 'A+'], W = R.WORDS || {}, buzz = (ms) => { if (navigator.vibrate && !calm()) navigator.vibrate(ms); };
  const say = (o, key, v) => (!o || !o[key] ? '' : W.fill ? W.curly(W.fill(o, key, v)) : o[key]), curl = (s) => (W.curly ? W.curly(s || '') : s || ''), one = (run, slot, all, or = '') => (!all || !all.length ? or : R.fresh && run.said ? R.fresh(run.said, slot, all, Math.random) : all[Math.floor(Math.random() * all.length)]);

  // ================================================================ a picture that lives
  /* draw(g, t, w, h): CSS pixels, seconds since it opened. Thirty times a second is enough for a quiet room; sixty while busy() says that something is on its way */
  function pane(draw, busy) {
    const cv = h('canvas.scene', { 'aria-hidden': 'true' }), clock = K.pace(); let w = 0, hh = 0, last = 0, seen = false, t = 0;
    const tick = (now) => {
      if (seen && !cv.isConnected) { drop(cv); if (cv.free) cv.free(); return; } requestAnimationFrame(tick); seen = seen || cv.isConnected; if (!cv.isConnected || document.hidden) return; t += clock(now) / 1000;
      const D = dpr(), cw = cv.clientWidth, ch = cv.clientHeight, other = cw !== w || ch !== hh || cv.width !== Math.round(cw * D); if (!cw || !ch || (!other && now - last < (busy && busy() ? 6 : 30))) return;       // a new size does not wait for its turn
      if (other) { w = cw; hh = ch; cv.width = Math.round(w * D); cv.height = Math.round(hh * D); } last = now; const g = cv.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); draw(g, t, w, hh);
    };
    requestAnimationFrame(tick); return cv;
  }
  /* the picture for a room somebody may walk into next, painted in small helpings while they are still looking at the map: what is on the other side of a question
     mark was settled in the morning. Ask as often as you like; only the last one is kept */
  let warm = null;
  function ahead(id) { const V = id && (BT.Vignettes || {})[id]; if (warm === id) return; const old = warm && (BT.Vignettes || {})[warm]; if (old && old.free) old.free(); warm = V && V.build ? id : null; if (warm) V.build(lens()[0], lens()[1]); }
  /* how large it is going to be: across it fills the window in which they sit in a fight. Turned in the meantime: then what has been painted is of no use, and whoever asks next gets it anew */
  const lens = () => { const v = view(), q = v.side && UI.night ? UI.night.windowOf() : null; return q ? [q.w, q.h] : [v.W, 300]; };
  if (BT.Stage && BT.Stage.onTurn) { let lay = ''; BT.Stage.onTurn((_, was, lost) => { const v = view(), now = [v.side, v.short].join(); if (lost || (lay && lay !== now)) { if (warm) ahead(null); titled = 0; } lay = now; }); }
  /* where the picture ends and the words begin there is a cut, not a frame: black, made with the knife */
  function slit(g, w, hh) { const v = view(); if (!v.side) return; g.save(); if (v.flip) { g.translate(w, 0); g.scale(-1, 1); } const d = v.short ? 0.6 : 1; g.fillStyle = NIGHT; g.beginPath(); [[-6 * d, -4], [-17 * d, hh * 0.21], [-11 * d, hh * 0.225], [-20 * d, hh * 0.6], [-13 * d, hh * 0.612], [-9 * d, hh + 4], [6, hh + 4], [6, -4]].forEach(([x, y]) => g.lineTo(w + x, y)); g.fill(); g.restore(); }
  /* one of the pictures of BT.Vignettes. watch(el): they follow your thumb on it. show(pick, won, more): something has been chosen, and the picture says what came of it. Resolves when it has */
  function vignette(id, over, item, both) {
    const V = (BT.Vignettes || {})[id], q = { p: 0, pick: 0, won: true, item, both }; let from = 0, secs = 0, bad = 0, seen = 0, sec = 0, ended = null; if (warm !== id) ahead(null); warm = null;
    const cv = pane((g, t, w, hh) => {
      sec = t; if (secs) q.p = clamp((t - from) / secs); if (q.look && performance.now() - seen > 1800) q.look = null; if (q.since) { q.off = clamp((t - q.since) / 0.26); if (q.off >= 1) cv.rest(true); } g.save();
      if (V && bad < 9) { try { if (V.draw) V.draw(g, t, Object.assign({ w, h: hh }, q)); else V(g, t, w, hh, q.p, q.pick); } catch (e) { if (!bad++) console.error('BT.Vignettes: ' + id, e); } } else empty(g, t, w, hh);
      g.restore(); if (over) over(g, t, w, hh, q); if (ended && secs && q.p >= 1) ended();
    }, () => (q.p > 0 && q.p < 1) || !!q.since);
    /* back to the beginning, for whoever tries it again. What lies there because of the last time goes first (q.off, 0 to 1) */
    cv.rest = (now) => { if (!now && !calm() && q.p > 0) { q.since = sec || 1e-6; return; } secs = 0; Object.assign(q, { p: 0, pick: 0, won: true, item, both, give: undefined, items: undefined, since: 0, off: 0 }); };
    cv.watch = (el) => { const see = (e) => { if (e.type === 'pointermove' && !e.buttons && e.pointerType !== 'mouse') return; const r = K.rect(cv), f = K.spot(e); q.look = { x: f.x - r.left, y: f.y - r.top }; seen = performance.now(); }; el.addEventListener('pointerdown', see); el.addEventListener('pointermove', see); return cv; };
    cv.free = () => { if (V && V.free) V.free(); };
    cv.show = (pick, won, more) => { const i = typeof pick === 'string' && V && V.picks ? V.picks.indexOf(pick) : pick, d = V && V.dur && V.dur[i < 0 ? 0 : i]; Object.assign(q, more, { pick, won: won !== false, since: 0, off: 0 }); secs = V && !calm() ? d || 1 : 0.001; from = sec; return calm() ? sleep(0) : new Promise((ok) => { ended = () => { ended = null; ok(); }; setTimeout(ok, secs * 1000 + 1500); }); };      // it is over when it has been shown to its end, whatever the clock on the wall says
    return cv;
  }
  /* no picture yet: an empty hallway, and a lamp that is not sure */
  function empty(g, t, w, hh) {
    g.fillStyle = NIGHT; g.fillRect(0, 0, w, hh); const x = w * 0.5, y = hh * 0.36; if (calm() || noise1(t * 3, 7) > -0.62) { g.fillStyle = SUN; g.beginPath(); g.moveTo(x - 20, y - 20); g.lineTo(x + 20, y - 20); g.lineTo(x + 130, hh); g.lineTo(x - 130, hh); g.fill(); }
    g.fillStyle = TEAL; g.beginPath(); g.moveTo(x - 60, y - 22); g.lineTo(x + 60, y - 22); g.lineTo(w + 60, -20); g.lineTo(-60, -20); g.fill(); g.fillStyle = NIGHT; g.fillRect(x - 24, y - 26, 48, 9);
  }

  /* what the papers lie on, upright: the floor in front of the picture, and on it a little of the light that comes out of there, in its own colour. Painted once, kept, and dark enough for white writing */
  const SPILL = { vending: '#b8f01c', lostfound: '#f0208c', firedrill: '#ff8a14', swap: '#2b7cff', nurse: '#36c653', gum: '#ff7ec2', closet: '#ff9c80', armwrestle: '#ff5f8a', answers: '#1fe8c4', capsule: '#88f0c8', trenchcoat: HOT, secondgrader: '#41d6f0', study: '#ffc46a' };
  const mixed = (c, k) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(NIGHT.slice(i, i + 2), 16), parseInt(c.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
  const keep1 = {}; function kept(name, key, w, hh, d, paint) { const q = keep1[name]; if (q && q.key === key) return q.cv; if (q) drop(q.cv); const cv = canvas(w * d, hh * d); K.stay(cv, (g) => { g.scale(d, d); paint(g); }); keep1[name] = { key, cv }; return cv; }
  /* floor: from y down, and dark again from low on. In the hallway it hangs under the picture (an element), and goes down with it when the picture gets the room of the papers. sill: where your own things begin, the dark comes up in teeth */
  function floor(id, T, y, low) {
    const w = T.W, hh = Math.max(40, T.H - y), c = SPILL[id] || TEAL, cv = kept('floor', [id, w, hh, low, T.D].map((v) => (typeof v === 'number' ? Math.round(v) : v)).join(), w, hh, T.D, (g) => BT.Cine.stall.ground(g, w, hh, low, { base: mixed(c, 0.055), pool: mixed(c, 0.15), up: 0.3 })); cv.className = 'lino'; Object.assign(cv.style, { width: w + 'px', height: hh + 'px' }); return cv;
  }
  const sill = (T) => kept('sill', [T.W, T.D].join(), T.W, 24, T.D, (g) => BT.Cine.kit.dark(g, [-20, 13, T.W * 0.3, 15, T.W * 0.7, 12, T.W + 20, 14, T.W + 20, 40, -20, 40], { see: [0, 0, T.W, 24], len: [3, 11], w: 7 }));
  UI.css('.room.event .panel { isolation: isolate; } .event .stagebox > .lino { position: absolute; left: 0; top: calc(100% - 9px); z-index: -1; pointer-events: none; }');

  // ================================================================ small drawings
  const still = (w, hh, cls, fn) => { const D = dpr(), cv = canvas(w * D, hh * D), keep = BT.Ink.boil; BT.Ink.boil = 0; K.stay(cv, (g) => { g.scale(D, D); fn(g, w, hh); }); BT.Ink.boil = keep; cv.className = cls; cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv; };
  /* a heart that somebody has drawn too often. 44 units */
  const HEART = '0,-9! -7,-18 -18,-16 -20,-4 -12,9 0,20! 12,9 20,-4 18,-16 7,-18';
  function paintHeart(g, o = {}) {
    const f = form(HEART, { w: [1.4, 4.6], seed: 81001, step: 2, rough: 0.5 }); f.draw(g, o.fill || C.red, C.ink); f.within(g, () => blot('19,-14 22,-2 10,12 0,22! 24,22! 26,-14!', { seed: 81002, step: 2 }).fill(g, C.ink)); brush('-14,-6,1 -13,-12,4 -8,-14.5,1.4', { seed: 81003, step: 1.5 }).fill(g, WHITE);
  }
  /* an icon, straight from the sprite: nothing has to be packed into a file and unpacked again. It lies in a box of its size, tips and shadow hang over */
  const icon = (id, size) => { if (!has(id)) return null; const S = Math.ceil(size * 1.5), el = still(S, S, 'sketch', (g) => BT.Icons.draw(g, id, S / 2, S / 2, size, { palette: 'color' })); el.style.margin = (size - S) / 2 + 'px'; return el; };
  const heart = (size) => icon('heart', size) || still(size, size, 'sketch', (g) => { g.translate(size / 2, size / 2); g.scale(size / 46, size / 46); paintHeart(g); });
  const thingPic = (id, size) => icon(id, size) || K.pic(id, size);
  /* the picture for one thing you give or get. Where nobody has drawn it: a scrap with a question on it */
  function glyph(e, size) {
    const id = e.id, k = e.kind; if (k === 'catch') return still(size * 0.7, size, 'sketch', (g) => { g.translate(size * 0.35, size / 2); g.rotate(0.08); BT.Type.text(g, '!', 0, 1, size * 1.05, C.red, { align: 'center', dry: false }); }); if (k === 'hearts' || k === 'heartsMax') return heart(size); if (k === 'candy') return K.candy(size * 0.9); if (k === 'nothing') return null;
    const p = k === 'trinket' ? (id && R.TRINKETS[id] ? thingPic(id, size) : icon('pay_trinket', size)) : k === 'contraband' ? icon('pocket_' + id, size) || icon('pay_contraband', size) : k === 'mark' ? K.mark(id && R.MARKS[id] ? id : 'x', size) : icon(k === 'slot' ? 'gum' : k, size);
    return p || still(size, size, 'sketch', (g) => { g.translate(size / 2, size / 2); g.scale(size / 32, size / 32); form('-12,-13! 11,-14! 13,12! -11,13!', { w: [1, 3], seed: 81010, step: 2 }).draw(g, SUN, C.ink); BT.Type.text(g, '?', 0, 1, 20, C.ink, { align: 'center', dry: false }); });
  }

  // ================================================================ paper
  /* a scrap behind an element. It remembers what it is made of, because it may be crumpled up later */
  function paper(el, kind, o = {}) { const P = BT.Paper; if (!P || !P.skin) return K.paper(el, { seed: o.seed, fill: o.fill && !/^#(f9|14|12)/.test(o.fill) ? o.fill : undefined }); el.paper = [kind, o]; return P.skin(el, kind, o); }
  /* What happens to scraps that are elements as soon as one of them is taken up, the way it is on the desk (src/ui/desk.js): yellow paint comes out all round the torn edge of that one, and the others sink into the teal shade. Both are cut out along the very edge the paper has (the same
     seed tears the same paper), and made when somebody takes up one of them for the first time. .aura: nothing that is printed on it, so it does not get crumpled up with it */
  const AURA = 56; function auras(el) {
    const P = BT.Paper; if (!P || !P.rim || !el.paper || el.querySelector(':scope > .aura')) return; const [kind, o] = el.paper, edge = (w, h) => { const S = P.build(kind, w, h, Object.assign({ words: true }, o)), W = o.w || S.K.w; return { S, ink: P.contour(S.q, W[0], W[1], S.seed).map(([x, y]) => [x - w / 2, y - h / 2]) }; };
    const rim = h('span.aura.rim9', { 'aria-hidden': 'true' }), dark = h('span.aura.dark9', { 'aria-hidden': 'true' }); el.prepend(rim); el.append(dark);
    K.attach(rim, (g, w, h1) => { const { S, ink } = edge(w, h1), path = new Path2D(), s = { D: dpr(), w, h: h1, S, ink, path, front: true, o: { deep: true } }; ink.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); P.cast(g, s, w / 2, h1 / 2, { lift: 0.12, more: 9 }); P.drawRim(g, s, w / 2, h1 / 2, {}); drop(s.rim, s.air); }, { bleed: AURA, seed: 1 });
    K.attach(dark, (g, w, h1) => { g.translate(w / 2, h1 / 2); g.fillStyle = UI.night.NIGHT; g.beginPath(); edge(w, h1).ink.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }, { bleed: 14, seed: 1 });
  }
  UI.css(`.room .scrap > .aura { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .14s, transform .18s var(--slap); } .room .scrap > .rim9 { transform: scale(.95, .86); } .room .scrap > .dark9 { mix-blend-mode: multiply; }
    .room .some .scrap[aria-pressed=true] > .rim9 { opacity: 1; transform: none; } .room .some .scrap[aria-pressed=false] > .dark9 { opacity: 1; }`);
  /* everything that is printed on it, ready to be painted on a canvas: text word by word, pictures where they stand */
  function photograph(el) {
    el.getAnimations().forEach((a) => a.finish()); const s = el.style, keep = [s.transform, s.transition], bits = []; s.transition = s.transform = 'none'; const Z = K.seen(), o = el.getBoundingClientRect(), r = document.createRange(), at = (b) => [(b.left - o.left) / Z, (b.top - o.top) / Z, b.width / Z, b.height / Z];
    (function walk(n) {
      if (n.nodeType === 3) { const css = getComputedStyle(n.parentElement); for (const m of n.data.matchAll(/\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = at(r.getBoundingClientRect()); if (q[2]) bits.push([m[0], q, `${css.fontStyle} ${css.fontSize} ${css.fontFamily}`, css.color]); } return; }
      if (/^(CANVAS|IMG)$/.test(n.tagName)) { const q = at(n.getBoundingClientRect()); if (q[2]) bits.push([n, q, 1]); return; } if (!n.classList || n.classList.contains('vh') || n.classList.contains('aura')) return;
      if (n.classList.contains('skin')) { if (n.parentElement !== el) bits.push([n.firstChild, at(n.getBoundingClientRect()), n.classList.contains('boil') ? 3 : 1]); return; }
      if (n.classList.contains('swiped')) bits.push([null, at(n.getBoundingClientRect()), n.className.replace('swiped', '').trim()]); n.childNodes.forEach(walk);
    })(el);
    [s.transform, s.transition] = keep;
    return { w: el.offsetWidth, h: el.offsetHeight, paint(g) { bits.forEach(([a, [x, y, w, hh], b, c]) => { if (a === null) { K.swipe(g, x + 4, y + hh / 2, w - 8, hh * 0.92, b); return; } if (typeof a !== 'string') { try { g.drawImage(a, 0, 0, a.naturalWidth || a.width, (a.naturalHeight || a.height) / b, x, y, w, hh); } catch (e) { /* not loaded */ } return; } g.font = b; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(a, x, y + g.measureText(a).fontBoundingBoxAscent); }); } };
  }
  /* what is in the air: one canvas over everything, there only as long as something flies. fly({ms, wait, begin(), draw(g, p), end()}) */
  function aloft(host) {
    let cv = null, at = 0, clock = null; const all = [];
    const tick = (stamp) => {
      if (!cv) return; if (!all.length || !cv.isConnected) { drop(cv); cv.remove(); cv = null; return; } requestAnimationFrame(tick); at += clock(stamp);
      const D = dpr(), w = host.clientWidth, hh = host.clientHeight, g = cv.getContext('2d'); if (cv.width !== Math.round(w * D) || cv.height !== Math.round(hh * D)) { cv.width = Math.round(w * D); cv.height = Math.round(hh * D); } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, hh);
      for (const q of all.slice()) { const p = (at - q.from) / q.ms; if (p < 0) continue; if (!q.up) { q.up = true; if (q.begin) q.begin(); } q.draw(g, clamp(p)); if (p >= 1) { all.splice(all.indexOf(q), 1); if (q.end) q.end(); q.ok(); } }
    };
    return (q) => new Promise((ok) => { all.push(Object.assign(q, { ok, from: at + (q.wait || 0) })); if (!cv) { cv = h('canvas.aloft', { 'aria-hidden': 'true' }); clock = K.pace(); host.append(cv); requestAnimationFrame(tick); } });
  }
  /* an element as a loose sheet of paper, with everything that is written on it, and where it lies in the panel */
  function sheet(el) {
    const P = BT.Paper; if (calm() || !P || !el.paper) { el.style.visibility = 'hidden'; return null; }
    const o = K.rect(el.closest('.panel')), r = K.rect(el), pic = photograph(el);
    return { s: P.make(el.paper[0], pic.w, pic.h, Object.assign({}, el.paper[1], { paint: pic.paint })), x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, deep: o.height, rot: parseFloat(getComputedStyle(el).getPropertyValue('--r')) * Math.PI / 180 || 0 };
  }
  /* what you do not take is crumpled up, words and all, and flicked off the desk */
  async function toss(fly, el, dir, wait = 0) {
    const P = BT.Paper, q = sheet(el); if (!q) return; const { s, x, y, rot } = q;
    await fly({ wait, ms: P.TIME.crumple, begin() { el.style.visibility = 'hidden'; sfx('crumple', { vol: 0.7, pitch: dir * 2, pan: dir * 0.3 }); }, draw: (g, p) => P.act.crumple(g, s, x, y, p, { rot }) });
    sfx('paper_flick', { pan: dir * 0.4 }); await fly({ ms: P.TIME.flick, draw: (g, p) => P.act.flick(g, s, x, y, p, { rot, to: [dir * (q.w * 0.62 + 120), -150] }) }); s.free();
  }
  /* what you do take is lifted, and goes into your pocket: down, towards you */
  async function pocket(fly, el, wait = 0) {
    const P = BT.Paper, q = sheet(el); if (!q) return; const { s, x, y } = q, far = q.deep - y + 120;
    await fly({ wait, ms: 520, begin() { el.style.visibility = 'hidden'; sfx('paper_lift'); }, draw(g, p) { if (p < 0.46) { P.act.lift(g, s, x, y, p / 0.46, { rise: 16, k: 1.03 }); return; } const t = (p - 0.46) / 0.54, e = t * t; s.draw(g, x, y - 16 * (1 - t) + far * e, { rot: 0.1 * e, k: 1.08 - 0.2 * e, lift: 1, bend: -5 - 26 * t }); } }); s.free();
  }

  /* papers go and the picture gets their room, papers come and it gives it back: never a jump. way -1 shuts an element, 1 opens it */
  function room(el, way) { if (calm() || !el.offsetHeight) return; const s = getComputedStyle(el), full = { height: el.offsetHeight + 'px', marginTop: s.marginTop, minHeight: 0 }, none = { height: '0px', marginTop: '0px', minHeight: 0 }; el.animate(way < 0 ? [full, none] : [none, full], { duration: way < 0 ? 300 : 230, easing: 'cubic-bezier(.3, 0, .1, 1)', fill: way < 0 ? 'forwards' : 'none' }); }

  // ================================================================ a thing given or taken, in print
  const entry = (e) => (typeof e === 'string' ? { kind: /heart/i.test(e) ? 'hearts' : /candy/i.test(e) ? 'candy' : /\bmark/i.test(e) ? 'mark' : /contraband/i.test(e) ? 'contraband' : /tape/i.test(e) ? 'tape' : /knickknack|grade/i.test(e) ? 'trinket' : 'nothing', text: e } : e);
  const list = (q) => (q === undefined || q === null || q === '' ? [] : Array.isArray(q) ? q : [q]).filter(Boolean).map(entry), signed = (text, sign) => (/^\d/.test(text) ? sign + text : text);
  const known = (e) => (e.id === undefined || e.id === null ? null : ({ trinket: R.TRINKETS, contraband: R.CONTRABAND, mark: R.MARKS }[e.kind] || {})[e.id] || null), named = (e) => { const d = known(e), t = e.text || ''; return d && !e.bare && !t.includes(d.name) ? (t ? t + ': ' : '') + d.name : t; };
  /* what it does, with the numbers it has now */
  const rule = (run, e) => { const d = known(e); return !d ? '' : e.kind === 'trinket' ? R.text(run, e.id) : say(d, 'text') || d.text || ''; };
  const deal = (e, cost, size = 22) => h(`span.deal.${e.kind === 'nothing' ? 'none2' : cost ? 'cost' : 'gain'}`, e.chance ? h('b.pc', e.chance + '%') : null, h('span.dl', glyph(e, size), h('span', { html: plain(signed(named(e), cost ? '\u2212' : '+')) })));
  /* what is certain in one line, what luck decides one below the other. What it costs is red, what you get is your own blue */
  function terms(q) {
    const costs = list(q.costs), gives = list(q.gives), sure = (e) => !e.chance, box = h('span.terms'), a = costs.filter(sure), b = gives.filter(sure), long = a.concat(b).reduce((n, e) => n + (e.text || '').length + 4, 0) > 34;
    if (a.length && b.length && !long) box.append(h('span.ln', a.map((e) => deal(e, true)), K.sign('next', 16, C.ink), b.map((e) => deal(e, false)))); else b.concat(a).forEach((e) => box.append(h('span.ln', deal(e, a.includes(e)))));
    gives.concat(costs).filter((e) => e.chance).forEach((e) => box.append(h('span.ln', deal(e, costs.includes(e))))); return box;
  }
  /* one of a row: the chosen one lies on a splash of yellow */
  /* what it is called stands right under the one you touch, and the row makes room for it */
  function nameTag(b, name) { document.querySelectorAll('.room .nametag').forEach((x) => x.remove()); const row = b && b.closest('.row2'); if (!row || !name) return; const el = h('span.nametag', name); K.rare(el, (R.TRINKETS[b.dataset.id] || {}).name === name ? R.TRINKETS[b.dataset.id].rarity : null); row.append(el); const w = el.offsetWidth; el.style.left = clamp(b.offsetLeft + b.offsetWidth / 2 - w / 2, -4, Math.max(-4, row.clientWidth - w + 4)) + 'px'; el.style.top = b.offsetTop + b.offsetHeight + 'px'; }
  function choose(row, b, name) { requestAnimationFrame(() => nameTag(b, name)); row.querySelectorAll('.tile').forEach((x) => { const on = x === b, was = x.getAttribute('aria-selected') === 'true'; if (on === was) return; x.setAttribute('aria-selected', on); const pc = x.querySelector('.pic'); if (on) K.splash(pc, WHITE, { seed: x.dataset.id, bleed: 9 }); else pc.querySelectorAll('.skin').forEach((s) => s.remove()); }); }
  const lit = (text) => h('span.hl', h('span', text));
  /* a scrap with nothing on it but the name of a knickknack: its own marker, and not the yellow one */
  const barred = (q) => { const e = list(q.gives).find((v) => v.bare), d = e && known(e); return d && q.label === d.name ? K.rare(h('span', curl(d.name)), d.rarity) : null; };
  /* what can not be done is crossed out with a red pencil */
  const crossed = (el) => K.attach(el, (g, w, hh, s) => { const y = hh * 0.56; for (const [q, k] of [[`-5,${y + 3},2 ${w * 0.35},${y - 4},4.6 ${w + 6},${y + 1},2`, 0], [`4,${y - 3},1.6 ${w * 0.6},${y + 4},4 ${w - 4},${y - 5},1.4`, 1]]) brush(q, { rough: 1.2, dry: 0.12, seed: s + k }).fill(g, C.red); }, { seed: 'crossed' + el.textContent, bleed: 8 });
  /* the name of the place, on one or two swipes of black: it has to be read on top of any picture */
  function banner(str, size, wide) { const max = wide || view().W - 50, one = max / K.measure(str), el = h('div.sign2', one > size * 0.76 ? K.word(str, { size: Math.min(size, one), max, color: WHITE, tag: 'h2' }) : K.words(str, { size, max, color: WHITE, tag: 'h2' })); el.querySelectorAll('.word').forEach((w, i) => K.slab(w, C.ink, { frames: 1, seed: str + i, bleed: 7, dry: 0.05 })); return el; }
  /* hearts, candy, tape: only a number, and they share one slip */
  function counted(costs, gives, i) { return paper(h('li.slip.only', { style: `--i:${i};--r:-.7deg` }, costs.map((e) => deal(e, true, 30)), gives.map((e) => deal(e, false, 30))), 'corner', { seed: 'counted' + i, from: 1, curl: false, line: 46, gap: 40 }); }
  /* the rest comes each on a piece of what it belongs on: the picture, the name, the one rule */
  const COMES = { trinket: ['corner', { from: 1 }], contraband: ['corner', { from: 4 }], mark: ['squared', {}], hearts: ['corner', { from: 2 }], candy: ['corner', { from: 1 }] };
  /* the name of a knickknack in it has its swipe of highlighter, the words around it have not */
  const headed = (e) => { const s = named(e), d = e.kind === 'trinket' ? known(e) : null, i = d ? s.lastIndexOf(d.name) : -1; return h('span.nm', i < 0 ? s : [s.slice(0, i), K.rare(h('span', d.name), d.rarity), s.slice(i + d.name.length)]); };
  function thing(run, e, cost, i) {
    const k = COMES[e.kind] || COMES.candy, gone = cost && e.kind === 'trinket' ? !run.trinkets.includes(e.id) : cost && e.kind === 'mark';
    const li = h('li.slip' + (cost ? '.cost' : '') + (k[0] === 'squared' ? '.sq' : ''), { style: `--i:${i};--r:${[-0.9, 0.8, -0.4][i % 3]}deg` }, h('span.pc', glyph(e, 44)), h('span.bd', headed(e), h('span.tx', { html: gone ? (run.event && run.event.id === 'capsule' && keeps(run) ? 'It is back tomorrow, one grade better.' : 'It is gone.') : plain(rule(run, e)) + (e.kind === 'mark' && !cost && run.marks.includes('x') ? ' ' + W.desk.mark[1][0] : '') }))); K.gloss(li.querySelector('.tx'));
    return paper(li, k[0], Object.assign({ seed: 'came' + e.kind + i, curl: false }, k[1]));
  }

  // ================================================================ something happens in the hallway
  /* what it sounds like, and when: seconds after the choice, as the picture plays it. '+' and '-' where luck decides */
  const NOISE = {
    vending: { pay: [['candy_one', 0.1], ['machine_drop', 0.64]], 'shake+': [['machine_shake', 0], ['machine_drop', 0.58], ['machine_drop', 0.74]], 'shake-': [['machine_fall', 0]] }, lostfound: { take: [['rummage', 0.1], ['unpin', 0.6]], dig: [['rummage', 0.18]] }, firedrill: { out: [['alarm_bell', 0]], coats: [['rummage', 0], ['whoosh', 0.6]] }, photo: { smile: [['flash', 0.24]], face: [['flash', 0.24], ['land', 0.66]] },
    swap: { swap: [['swap', 0], ['bite', 0.42], ['paper_lift', 0.94], ['paper_lift', 1.04], ['paper_lift', 1.14]], leave: [['paper_land', 0.46]] }, nurse: { bandage: [['plaster', 0.42]], good: [['drip', 0.5]], clean: [['stamp', 0.3]] }, gum: { chew: [['gum_chew', 0.4], ['gum_pop', 0.66]], peel: [['gum_peel', 0.3]] }, closet: { climb: [['bleach', 0.4]], scrub: [['bleach', 0]] }, armwrestle: { 'candy+': [['arm_strain', 0], ['gum_pop', 0.2], ['arm_slam', 0.8]], 'candy-': [['arm_strain', 0], ['arm_slam', 0.4], ['candy_one', 1.04]], 'thing+': [['arm_strain', 0], ['gum_pop', 0.2], ['arm_slam', 0.8]], 'thing-': [['arm_strain', 0], ['arm_slam', 0.4]] },      // gum_pop blows for 0.6 s and then pops: just when her hand goes down
    drawer: { one: [['rummage', 0.05], ['unpin', 0.5]], two: [['rummage', 0.05], ['unpin', 0.5]], shut: [['paper_slide', 0.1], ['paper_land', 0.5]] }, answers: { 'copy+': [['paper_slide', 0.2]], 'copy-': [['paper_slide', 0.1], ['alarm_bell', 0.6]], back: [['paper_slide', 0.2]] }, secondgrader: { give: [['candy_one', 0.1]], walk: [['sob', 0.1]] }, forge: { sign: [['signature', 0.1]] }, capsule: { bury: [['dig', 0]], dig: [['dig', 0]] }, trenchcoat: { deal: [['swap', 0.1]] },
  };
  /* A second try and a day that is somebody else's do not count. What is buried there stays there (UI.meta.see), so nobody promises that it comes back */
  const keeps = (run) => !run.practice && !!(run.daily || !run.dare), honest = (run, v) => (!v || v.id !== 'capsule' || keeps(run) ? v : Object.assign({}, v, { choices: v.choices.map((q) => (q.key !== 'bury' ? q : Object.assign({}, q, { gives: list(q.gives).map((e) => Object.assign({}, e, { text: 'It stays there. Today does not count' })) }))), after: v.after && Object.assign({}, v.after, { text: String(v.after.text || '').replace(/It is you\.$/, 'It is not you.') }) }));
  UI.css(`.event.full { background: #14100f; } .event .panel { padding: 0; animation: none; overflow: hidden; } .event .panel > .ptable { position: absolute !important; margin: 0 !important; z-index: 6; } .event .panel > .pbtn { position: absolute !important; margin: 0 !important; }
    .event .stagebox { min-height: 96px; } .event .story { margin-top: 20px; } .event .scrap { animation: deal .2s var(--pull) calc(var(--i) * 45ms) backwards; transition: transform .18s var(--slap); } .event .some .scrap[aria-pressed=false] { opacity: 1; transform: rotate(calc(var(--r) * 1.4)) scale(.915); } .event .scrap[aria-pressed=true] { transform: rotate(0) scale(1.02); } .event .some .scrap { transition: transform .18s var(--slap), translate .18s var(--slap); } .event .some .scrap[aria-pressed=false] { translate: 0 -4px; } .event .some .scrap[aria-pressed=true] ~ .scrap { translate: 0 5px; } .event .some .scrap[aria-pressed=true]:last-child { translate: 0 -5px; } .side .event .some .scrap[aria-pressed=true] { transform: rotate(0) scale(.975); } .side.short .event .some .scrap[aria-pressed=true] { translate: 0 -5px; } .side.short .event .some .scrap[aria-pressed=true] ~ .scrap { translate: 0 6px; }
    .event .came { margin-bottom: 4px; } .event .row2 .tile { min-height: 60px; } .event .scrap { justify-items: start; justify-content: stretch; grid-template-columns: 100%; }
    .event .story :is(.tx, .tx :not(.key, .key *)), .event .nametag { color: #fffaf0 !important; } .event .row2 .badge { color: #b9ae9d !important; }
    .event .row2 .tile[data-mark] { align-self: start; } .event .row2 .tile[data-mark] .pic::before { content: ''; position: absolute; inset: -1px; background: #d3c7b0; clip-path: polygon(3% 6%, 96% 0, 100% 95%, 0 100%); } .event .row2 .tile[data-mark][aria-selected=true] .pic::before { background: #fffaf0; }
    .event .story .tx .but, .event .story .tx .but :not(.key, .key *) { color: #ff9087 !important; }
    /* long papers on a small telephone: first the picture gives way, then everything moves together. The button is never under a paper */
    .event .panel.snug .stagebox { min-height: 48px; } .event .snug .story { margin-top: 8px; } .event .panel.snugger .stagebox { min-height: 40px; } .event .snugger .story .tx { font-size: 16px; line-height: 1.12; } .event .snugger .scraps { gap: 6px; margin-top: 6px; } .event .snugger .scrap { padding-block: 6px 8px; gap: 2px; }
    .event .scrap.laid, .event .slip.laid, .event .sign2.laid .word { animation: none; } .event .scrap.laid.no { animation: no .3s; }
    /* across: the picture on one side, the words on the other, and the scraps at the bottom of them, where the thumb is and where they do not move when the words above become others */
    .side .event .stagebox { position: absolute; top: 0; min-height: 0; } .side .event .charted { height: 48px; right: 0; } .side .lefty .event .charted { right: auto; left: 0; } .side .event .charted::before { display: none; }
    .side .event .sign2 { left: calc(var(--n) + 14px); right: 34px; bottom: 0; } .side .event .sign2 .word:last-child { padding-bottom: 22px; } .side .lefty .event .sign2 { left: 34px; right: calc(var(--n) + 14px); }
    .side .event .leaf { position: absolute; margin: 0 !important; padding: 6px 10px 4px; display: flex; flex-direction: column; } .side .event .leaf.long { overflow: hidden auto; overscroll-behavior: contain; touch-action: pan-y; scrollbar-width: none; } .side .event .leaf::-webkit-scrollbar { display: none; }
    .side .event .leaf .story { flex: 1 0 auto; margin: 0; } .side .event .leaf .story .tx { font-size: 22px; line-height: 1.2; } .side .event .leaf .story .then { font-size: 26px; line-height: 1.2; } .side .event .leaf .story .about { font-size: 19px !important; } .side .event .leaf :is(.scraps, .came) { gap: 14px; margin: 16px 0 0 !important; }
    .side .event .leaf .scrap { padding: 13px 18px 15px 20px; gap: 6px; } .side .event .leaf .lb { font-size: 24px; } .side .event .leaf .ln { font-size: 19px; min-height: 25px; } .side .event .leaf .slip { padding: 13px 18px 15px; }
    .side.short .event .leaf .story .tx { font-size: 17.5px; line-height: 1.18; } .side.short .event .leaf .story .then { font-size: 21px; } .side.short .event .leaf .story .about { font-size: 17px !important; } .side.short .event .leaf :is(.scraps, .came) { gap: 9px; margin: 9px 0 0 !important; }
    /* some of the coloured words have letters of their own that are set a little smaller. Not smaller than anything else here */
    .side .event .leaf .k-press { font-size: max(16px, .84em); } .side .event .leaf .k-soak { font-size: max(16px, .9em); } .side .event .leaf :is(.k-line, .k-hold) { font-size: max(16px, .94em); }
    .side.short .event .leaf .scrap { padding: 8px 14px 10px 16px; gap: 3px; min-height: 54px; } .side.short .event .leaf .lb { font-size: 21px; } .side.short .event .leaf .ln { font-size: 17px; min-height: 21px; } .side.short .event .leaf .slip { padding: 8px 14px 9px; min-height: 58px; }
    .side .event .snug .leaf .story .tx { font-size: 18px; line-height: 1.16; } .side .event .snug .leaf .scrap { padding-block: 9px 11px; gap: 3px; } .side .event .snug .leaf :is(.scraps, .came) { gap: 9px; margin-top: 10px !important; }
    .side.short .event .snug .leaf .story .tx { font-size: 16.5px; line-height: 1.14; } .side.short .event .snug .leaf .scrap { padding-block: 5px 7px; gap: 1px; } .side.short .event .snug .leaf :is(.scraps, .came) { gap: 6px; margin-top: 6px !important; }
    /* what came of it can be three slips under four lines: they move together as well before anything has to scroll */
    .side .event .snug .leaf .story .then { font-size: 22px; line-height: 1.16; } .side .event .snug .leaf .slip { padding-block: 9px 10px; } .side.short .event .snug .leaf .story .then { font-size: 18px; } .side.short .event .snug .leaf .slip { padding-block: 5px 7px; min-height: 48px; } .side.short .event .snugger .leaf .story .then { font-size: 16.5px; line-height: 1.1; } .side.short .event .snugger .leaf .slip { padding: 3px 10px 5px 12px; min-height: 40px; gap: 0 8px; line-height: 1.05; } .side.short .event .snugger .leaf .came { gap: 4px; margin-top: 4px !important; }
    .side .event .leaf.broad { padding-right: calc(10px + var(--spare)); } .side .event .leaf.broad .row2 { margin-right: calc(-1 * var(--spare)); } .side .lefty .event .leaf.broad { padding-right: 10px; padding-left: calc(10px + var(--spare)); } .side .lefty .event .leaf.broad .row2 { margin-right: 0; margin-left: calc(-1 * var(--spare)); }
    .side.short .event .leaf .slip.sq { padding-top: 13px; } .side.short .event .snug .leaf .slip.sq { padding-top: 11px; } .side.short .event .snugger .leaf .slip.sq { padding-top: 9px; } .side.short .event .snugger .leaf .slip .nm { font-size: 19px; line-height: 1; } .side.short .event .snugger .leaf .slip .tx { font-size: 16.5px; line-height: 1.06; margin-top: 1px; }
    .side.short .event .snugger .leaf .story .tx { font-size: 16px; line-height: 1.1; } .side.short .event .snugger .leaf .lb { font-size: 19px; } .side.short .event .snugger .leaf .ln { font-size: 16px; line-height: 1.05; min-height: 19px; } .side.short .event .snugger .leaf .scrap { padding-block: 4px 6px; min-height: 46px; }`);
  /* the map in the upper corner of the picture: what comes after this is worth knowing before you decide (UI.chart in src/game.js) */
  function charted(run, still = () => false) {
    if (!UI.chart || !run.map || run.toy) return null; const D = window.devicePixelRatio > 2 ? 3 : 2, cv = BT.Ink.canvas(62 * D, 48 * D); K.stay(cv, (g) => { g.scale(D, D); g.fillStyle = '#14100f'; g.beginPath(); [[5, 0], [62, 0], [62, 47], [12, 44.6]].forEach(([x, y]) => g.lineTo(view().side && view().flip ? 62 - x : x, y)); g.fill(); BT.Hud.paintMap(g, 37, 22, 1.16); });
    return h('button.charted', { 'data-id': 'chart', 'aria-label': (R.WORDS.map || {}).open || 'The map', onclick: (e) => { e.stopPropagation(); if (!still()) UI.chart(); } }, cv);
  }
  UI.event = (run, { on } = {}) => (!R.event.view(run) ? Promise.resolve(false) : UI.night.screen({ label: 'Something happens', cls: 'room event' }, (p, done, lay) => {
    [...p.children].forEach((c) => c.remove()); p.classList.remove('snug', 'snugger'); const D = lay(run, null, { alpha: true, window: true, back(g) { if (view().side || !D || !D.B) return; const y = D.B.y0 - 12; g.drawImage(sill(D.T), 0, y, D.T.W, 24); g.fillStyle = NIGHT; g.fillRect(0, y + 20, D.T.W, D.T.H); } }), { T, B, mem: M } = D, side = !!D.win, was = { at: M.at, extra: M.extra }, low = view().H - B.y0; B.sync('case'); p.style.paddingBottom = side ? 0 : low + 9 + 'px';
    /* M is what outlives a turn of the phone: the picture, which goes on where it was, and what had been touched. laid: this lies there already and does not come in again */
    if (M.left) { gone(); return; } const laid = (e) => { if (D.turned && e) e.classList.add('laid'); return e; };      /* (the picture stays as it is while they choose: nobody turns the light down on it) */
    let scraps = h('div.scraps'), v = honest(run, R.event.view(run)), at = null, extra = null, busy = false; const tell = (ev) => { if (on && ev && ev.length) on(ev); return ev || []; }, name = (q) => q.key || q.id || null, fly = aloft(p);
    const pic = M.pic || (M.pic = vignette(v.id, (g, t, w, hh) => slit(g, w, hh), (held({ got: v.choices.flatMap((q) => list(q.gives)) }) || {}).id, v.choices.flatMap((q) => list(q.gives)).filter((e) => e.bare).map((e) => e.id)).watch(p)), told = curl(v.text), story = h('div.story.dusk', h('p.tx', told)), tall = side ? !D.low : view().H > 760, yes = (s, fn, id) => B.yes(s, fn ? { tap: fn, id: id || 'ok' } : { on: false, asleep: s !== 'DO IT', tap: () => { sfx('tap'); if (at === null && !calm()) cards.forEach((c, i) => c.animate([{ scale: 1 }, { scale: 1.03 }, { scale: 1 }], { duration: 200, delay: i * 40 })); } });
    /* across the picture has one side of the glass and the words the other: a leaf of its own, which scrolls if there is more on it than it can hold */
    const A0 = D.area, lw = Math.min(A0.w, 600), leaf = side ? h('div.leaf', { style: `left:${D.mid - lw / 2 - 10}px;top:${A0.y - 6}px;width:${lw + 20}px;height:${A0.h + 6}px` }) : p; if (side && D.low) D.say(v.title);
    /* on a phone on its side more than five of your things stand in one row all the same: it goes on below the name of the place, which steps aside for that long, and so does the black of the column, which would lie on top of them */
    const gx = D.mid - lw / 2 - 10, spare = side && D.low ? view().flip ? gx - B.L.yes.x : B.L.yes.x + B.L.yes.w - gx - lw - 20 : 0, col = side && B.L.column, broad = (on) => { if (!spare || leaf.classList.contains('broad') === on) return; leaf.classList.toggle('broad', on); leaf.style.setProperty('--spare', spare + 'px'); leaf.style.width = lw + 20 + (on ? spare : 0) + 'px'; if (view().flip) leaf.style.left = gx - (on ? spare : 0) + 'px'; B.L.column = on ? view().W + 8 : col; D.title = on ? '' : curl(v.title); T.wake(); };
    let cards = []; const deal = () => v.choices.map((q, i) => {
      const off = q.can === false, b = h('button.scrap', { 'data-id': 'choice' + i, 'aria-pressed': false, 'aria-disabled': off ? 'true' : null, style: `--r:${[-0.8, 0.7, -0.5][i % 3]}deg;--i:${i}`, onclick: () => pick(i) }, off ? crossed(h('span.lb.off', curl(q.label))) : h('span.lb', barred(q) || lit(curl(q.label))), off && q.why ? h('span.terms', h('span.ln.why', q.why)) : terms(q));
      laid(b); return paper(b, 'corner', { seed: v.id + i, from: [1, 2, 4][i % 3], curl: false, line: tall ? 40 : 32, gap: tall ? 26 : 23 });
    }); cards = deal();
    const snug = () => { const over = () => { const e = side ? leaf.lastElementChild : scraps; return !!e && e.isConnected && e.offsetTop + e.offsetHeight > (side ? leaf.clientHeight - 3 : B.y0 - 4); }; if (side) leaf.classList.remove('long'); for (const c of ['snug', 'snugger']) if (over()) p.classList.add(c); if (side && over()) leaf.classList.add('long'); };
    /* first the thing, then which one of them. The words make room for that: they have been read by now */
    function pick(i, again) {
      if (busy) return; const q = v.choices[i], b = cards[i]; if (q.can === false) { sfx('deny'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } if (at === i) { if (!q.needs || extra !== null) act(); return; }
      /* the words may get fewer, the picture stays as it is */
      if (at === null) story.style.minHeight = story.offsetHeight + 'px'; at = M.at = i; extra = M.extra = null; if (!again) sfx('paper_lift', { pitch: 3 }); cards.forEach((c, j) => { auras(c); c.setAttribute('aria-pressed', j === i); }); scraps.classList.add('some');
      if (q.needs && q.needs.ids && q.needs.ids.length) { which(q.needs); yes('WHICH ONE?'); } else { broad(false); const g = list(q.gives).find((e) => known(e) && !e.bare); if (g) { story.replaceChildren(h('p.tx.about', { html: `<b>${esc(known(g).name)}.</b> ${plain(rule(run, g))}` })); K.gloss(story.firstChild); story.dataset.ask = 1; } else if (story.dataset.ask) { story.replaceChildren(h('p.tx', told)); delete story.dataset.ask; } yes('DO IT', act); }
      snug();
    }
    const mine = {}; function which(n) {
      const T = { trinket: (id) => [thingPic(id, 48), G[R.grade(run, id)] || '', R.TRINKETS[id].name, R.text(run, id)], mark: (id) => [K.mark(id, 46), '', R.MARKS[id].name, R.MARKS[id].text] }[n.what];
      const many = !!spare && n.ids.length > 5, words = h('p.tx.about', W.tape ? W.tape.first : 'Which one?'), row = h('div.row2', { role: 'listbox', 'aria-label': 'Which one?', style: `--n:${n.ids.length > 6 && !many ? Math.ceil(n.ids.length / 2) : n.ids.length}` }, n.ids.map((id) => { const [pc, badge, nm, tx, html] = T(id), b = h('button.tile', { role: 'option', 'data-id': id, 'data-mark': n.what === 'mark' ? 1 : null, 'aria-selected': false, 'aria-label': nm, onclick: () => { if (busy) return; sfx('tap'); mine[id](); } }, h('span.pic', pc), badge ? h('span.badge', badge) : null); mine[id] = () => { extra = M.extra = id; choose(row, b, nm); words.innerHTML = html || plain(tx); K.gloss(words); yes('THIS ONE', act); snug(); }; return b; }));
      broad(many); story.replaceChildren(row, words); story.dataset.ask = 1;
    }
    async function act() {
      if (busy || at === null) return; busy = true; story.style.minHeight = ''; const q = v.choices[at], id = name(q); yes(null); B.no(null);
      const ev = tell(R.event.choose(run, at, extra === null ? undefined : extra)); v = honest(run, R.event.view(run)) || v; const A = v.after || {}, won = how(q, A), N = (NOISE[v.id] || {})[id] || (NOISE[v.id] || {})[id + (won === false ? '-' : '+')] || []; void ev;
      N.forEach(([s, t]) => setTimeout(() => sfx(s), t * 1000)); const first = held(A), lot = (run.desk || []).find((d) => d.kind === 'pick' && /trinket|trophy/.test(d.of)), mineWas = extra !== null && q.needs && q.needs.what === 'trinket' ? extra : undefined, seen = pic.show(at, won, { item: (first && first.id) || mineWas, give: mineWas, items: lot && lot.ids });
      cards.forEach((c, j) => { if (j !== at) toss(fly, c, j % 2 ? 1 : -1, 70 * j); }); const flown = pocket(fly, cards[at], 60); setTimeout(() => room(scraps, -1), calm() ? 0 : 90); await flown; await seen; if (!D.over) result();
    }
    /* what somebody is holding out to you is what you get */
    function held(A) { const l = list(A.got).filter((e) => e.id); return l.find((e) => e.kind === 'trinket'); }
    /* did it go well? undefined where luck had no say */
    function how(q, A) { if (A.won !== undefined) return A.won; const bad = list(q.costs).filter((e) => e.chance), good = list(q.gives).filter((e) => e.chance); return !bad.length && !good.length ? undefined : bad.length ? !list(A.lost).some((e) => e.kind === bad[0].kind) : list(A.got).some((e) => e.kind === good[0].kind); }
    /* what came out of here as yours is yours. It goes into the case at once, nobody asks again, and one sees which plain X it replaces. Only when there is no room for it something has to be decided: that is what the desk is for */
    async function walk() {
      if (walk.on) return; walk.on = M.left = true; const slips = [...p.querySelectorAll('.came .slip:not(.cost):not(.only)')], o = K.rect(p); tell(R.event.leave(run));
      for (let l; !D.over && R.phase(run) === 'desk' && (l = R.lot(run)) && l.why === 'event' && l.kind === 'pick' && l.ids.length < 2 && /free|better/.test(R.room(run, l.ids[0], l.of));) {
        const id = l.ids[0], mark = l.of === 'mark', had = run.marks.slice(), li = slips.shift(), pc = li && li.querySelector('.pc'), r = pc ? K.rect(pc) : { left: o.left + D.mid, top: o.top + B.y0 - 90, width: 0, height: 0 }; B.yes(null); B.no(null); B.sync(mark ? 'marks' : 'case'); const S = B.slots, old = mark ? had.indexOf('x') : -1; if (S[old]) { S[old].open = S[old].ghost = true; }
        tell(R.take(run, id)); if (li) li.style.visibility = 'hidden'; const i = mark ? Math.max(0, run.marks.findIndex((k, j) => k !== had[j])) : l.of === 'contraband' ? B.pocket + run.pockets.length - 1 : R.spots(run).findIndex((q) => q && q.ids && q.ids.includes(id)); sfx('card_pick');
        await UI.night.fly(D, { id, of: l.of }, { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, size: 44 }, B.place(Math.min(i, S.length - 1), id), 300, { arc: 40 });
        if (mark) { const at = B.at(i), x = T.add({ x: at.x, y: at.y, z: 60, r: 0, draw(g, q) { g.translate(q.x, q.y); g.rotate(q.r); UI.night.cardOf(g, 'x', 0, 0, 34, 40, i, UI.night.N.grey, null, UI.night.N.ink); } }); T.play(300, (u) => { x.x = at.x - 60 * u; x.y = at.y - 90 * u + 220 * u * u; x.r = -2.4 * u; }).then(() => T.remove(x)); }
        B.sync(); const k = B.slots[i]; if (k) { k.awake = true; sfx(l.of === 'contraband' ? 'pocket_get' : 'case_in', { step: 1 }); B.jump(k, 13); await T.wait(330); k.awake = false; }
      }
      if (!D.over) done(true);
    }
    /* turned while what is yours was on its way into the case: then it is in there, and you are out of the door */
    function gone() { for (let l; R.phase(run) === 'desk' && (l = R.lot(run)) && l.why === 'event' && l.kind === 'pick' && l.ids.length < 2 && /free|better/.test(R.room(run, l.ids[0], l.of));) { const ev = R.take(run, l.ids[0]); if (on && ev && ev.length) on(ev); if (R.lot(run) === l) break; } B.sync('case'); done(true); }
    async function result(again) {
      const A = v.after || {}, got = list(A.got).filter((e) => e.kind !== 'nothing'), lost = list(A.lost); busy = true; broad(false); scraps.remove(); story.replaceChildren(h('p.tx.then', curl(A.text))); const own = (e) => !!e.id, a = lost.filter((e) => !own(e)), b = got.filter((e) => !own(e)), box = h('ul.came', lost.filter(own).map((e, i) => thing(run, e, true, i)), got.filter(own).map((e, i) => thing(run, e, false, i + 1)), a.length || b.length ? counted(a, b, 2) : null); story.after(box); if (side) { p.classList.remove('snug', 'snugger'); snug(); }      // measured before it begins to grow out of nothing
      if (again) [...box.children].forEach(laid); else { room(box, 1); [...box.children].forEach((e, i) => setTimeout(() => sfx('paper_land', { pitch: 3 + i }), 90 * i + 160)); }
      UI.live(A.text || ''); count(); if (v.again) { B.no('WALK ON', { id: 'leave', tap: walk }); yes('AGAIN', once, 'again'); } else yes('WALK ON', walk, 'leave');
    }
    /* whoever has lost may sit down again: the same words and the same scraps, with what is still there to bet */
    function once() {
      if (walk.on || !v.again) return; tell(R.event.again(run)); v = honest(run, R.event.view(run)); at = M.at = null; extra = M.extra = null; busy = false; pic.rest(); sfx('paper_lift', { pitch: 3 });
      [...leaf.querySelectorAll('.came')].forEach((e) => e.remove()); story.replaceChildren(h('p.tx', told)); delete story.dataset.ask; scraps = h('div.scraps'); scraps.append(...(cards = deal())); story.after(scraps); p.classList.remove('snug', 'snugger'); snug(); requestAnimationFrame(snug); ready();
    }
    /* the scraps are there, and nobody has touched one */
    function ready() {
      if (!D.turned || v.tries) cards.forEach((c, i) => setTimeout(() => sfx('paper_land', { pitch: i, vol: 0.7 }), 45 * i + 120)); yes('DO IT'); const can = v.choices.filter((q) => q.can !== false).length;
      if (!can) yes('WALK ON', walk, 'leave'); else if (can < 2 || v.tries) B.no('WALK ON', { id: 'leave', tap: walk });      // nothing in here is for you today, or only one thing, or you have been at it before: then nobody has to
    }
    /* what it did to you, down where your hearts and your candy are */
    function count() { const from = { x: D.mid, y: B.y0 - 90 }, dH = run.hearts - B.hearts, dC = run.candy - B.candy; if (dH > 0) B.heal(dH, from); else if (dH < 0) { sfx('heart_bite', { step: -dH }); B.hearts = run.hearts; T.play(260, (q) => { B.hot.hearts = Math.sin(q * 9) * (1 - q); }); } if (dC > 0) B.sweets(dC, from); else if (dC < 0) B.pay(-dC, from); B.sync('case'); T.wake(); }
    const sf = view().safe, W1 = D.win, notch = side ? (view().flip ? sf.right : sf.left) : 0; if (side) p.append(leaf);
    p.append(h('div.stagebox', side ? { style: `left:${W1.x}px;width:${W1.w}px;height:${W1.h}px;--n:${notch}px` } : {}, side ? '' : floor(v.id, T, 0, T.H), pic, side && D.low ? h('h2.vh', v.title) : laid(banner(v.title, side ? 40 : tall ? 34 : 28, side ? W1.w - notch - 70 : 0)), charted(run, () => busy))); leaf.append(story, scraps); scraps.append(...cards); snug(); requestAnimationFrame(snug);
    if (v.after) { if (!D.turned) pic.show(v.done || 0, v.after.won, { item: (held(v.after) || {}).id }); result(D.turned); } else { ready();
      if (was.at !== undefined && was.at !== null) { pick(was.at, true); if (was.extra !== null && was.extra !== undefined && mine[was.extra]) mine[was.extra](); } }
  }));

  // ================================================================ Study Hall
  /* An hour, and one desk. Sleep, or learn: whatever you point at, both sides stay on the table with their exact numbers, until one of them is crumpled up.
     The picture is what you see from your seat, through your own eyelids. They sink as long as you can not make up your mind */
  const EYES = { none: 0.62, rest: 0.13, learn: 1, gone: 1.2 };
  function eyelids() {
    let at = 0.8, v = 0, T = 0, lash = null; const E = { mode: 'none' };
    E.draw = (g, t, w, hh) => {
      const dt = clamp(t - T, 0, 0.05); T = t; let goal = EYES[E.mode];
      if (!calm()) { if (E.mode === 'none') { const k = (t + 1.2) % 5.4; goal = k < 3.6 ? lerp(0.8, 0.2, Math.pow(k / 3.6, 1.6)) : k < 3.95 ? 0.95 : 0.8; } else if (E.mode === 'rest') goal += 0.035 * Math.sin(t * 1.5); else if (E.mode === 'learn') goal -= (t % 3.7) < 0.11 ? 0.75 : 0; }
      const stiff = E.mode === 'none' && goal < at ? 60 : 300; v += ((goal - at) * stiff - v * 2 * Math.sqrt(stiff) * 0.8) * dt; at = calm() ? goal : at + v * dt; const o = clamp(at, 0, 1.06); E.open = o; if (o > 1.05) return;
      // where the two meet, and how far each has gone. The corners never open
      const k = Math.max(clamp(hh / 340, w / 468, w / 330), hh / 374), spare = 340 - hh / k, line = Math.min(hh * 0.72, (152 - clamp(118 - hh / k / 2, Math.min(0, spare), Math.max(0, spare))) * k), up = (x) => lerp(line + 10 - Math.pow((x - w / 2) / w * 2, 2) * 16, -26 + Math.pow(Math.abs(x - w / 2) / w * 2, 3) * hh * 0.42, o), low = (x) => lerp(line + 7 - Math.pow((x - w / 2) / w * 2, 2) * 16, hh + 20 - Math.pow(Math.abs(x - w / 2) / w * 2, 3) * hh * 0.34, o);
      /* the red of them gives out before the corners: where it was next to nothing it had been a hair */
      const thick = (x) => 9 * (1 - o * 0.72) * (1 - Math.pow((x - w / 2) / w * 2, 2)) - 1.4, lid = (f, y0, wob) => { g.beginPath(); g.moveTo(-10, y0); for (let i = 0; i <= 52; i++) { const x = -10 + (w + 20) * i / 52; g.lineTo(x, f(x) + noise1(i * 0.33, wob + BT.Ink.boil) * 2 + noise1(i * 1.3, wob + 20 + BT.Ink.boil) * 0.6); } g.lineTo(w + 10, y0); g.closePath(); };
      if (o < 0.96) { g.fillStyle = HOT; lid((x) => up(x) + thick(x), -40, 3); g.fill(); lid((x) => low(x) - thick(x) * 0.8, hh + 40, 9); g.fill(); } g.fillStyle = C.ink; lid(up, -40, 3); g.fill(); lid(low, hh + 40, 9); g.fill();
      // the crease of the upper one, and lashes that hang into the picture
      if (!lash) lash = [0.07, 0.11, 0.16, 0.2, 0.26, 0.31, 0.38, 0.44, 0.5, 0.57, 0.63, 0.68, 0.74, 0.79, 0.84, 0.89, 0.93].map((u, i) => [u, [20, 11, 16][i % 3] * (1 - Math.abs(u - 0.5) * 0.4), (u - 0.5) * 30]);
      g.fillStyle = C.ink; for (const [u, l, dx] of lash) { const x = u * w, y = up(x) - 2, k = l * lerp(0.65, 1, 1 - o); g.beginPath(); g.moveTo(x - 5, y); g.quadraticCurveTo(x + dx * 0.3 - 1, y + k * 0.6, x + dx, y + k); g.quadraticCurveTo(x + dx * 0.35 + 3, y + k * 0.45, x + 5, y); g.fill(); }
      if (o < 0.9) { g.fillStyle = TEAL; g.beginPath(); const n = 22, cy = (x) => up(x) - 24 - 16 * (1 - o) + Math.pow((x - w / 2) / w * 2, 2) * 6; for (let i = 0; i <= n; i++) { const x = w * (0.13 + 0.74 * i / n); g.lineTo(x, cy(x) - 2.4 * Math.sin(i / n * Math.PI)); } for (let i = n; i >= 0; i--) { const x = w * (0.13 + 0.74 * i / n); g.lineTo(x, cy(x) + 1.6 * Math.sin(i / n * Math.PI)); } g.fill(); }
    };
    return E;
  }
  /* Sleep, learn, or have it in writing that you are fine. Three scraps in the light, your own desk, and in front of you the man who should be watching. One knickknack a grade better, or a second copy of one of your marks: touch it, and it says what it will be */
  UI.css('.study.desk.full { background: #14100f; } .study .seen { position: absolute; left: 0; right: 0; top: 0; overflow: hidden; } .study .seen .scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }');
  UI.study = (run, { on } = {}) => {
    if (!R.study.view(run)) return Promise.resolve(false); const Q = UI.night, { N } = Q, S = W.study || {}, V = R.study.view(run), names = { rest: S.rest || {}, learn: S.learn || {}, clean: S.clean || {} }; let end = null, now = null;
    const why = V.rest.can === false ? names.rest[V.rest.why] || 'You are not tired.' : null, gain = V.rest.hearts || 0, had = run.hearts, A = (x) => { if (BT.Audio && BT.Audio.intensity) BT.Audio.intensity(x); }, tell = (ev) => { if (on && ev && ev.length) on(ev); };
    const things = (V.learn || []).map((q) => ({ of: 'trinket', id: q.id, from: G[q.from], to: G[q.to], name: curl(R.TRINKETS[q.id].name) })).map((t, i) => Q.raised(run, t, V.learn[i].from)).concat((V.marks || []).map((q) => ({ of: 'mark', id: q.id, from: String(q.n), to: String(q.n + 1), name: curl(R.MARKS[q.id].name), text: curl(R.MARKS[q.id].text) })));
    /* the clean bill of health: a slip with a heart on it, and a tick that has been pressed onto it. bad: nobody will sign that one */
    const C = V.clean || { can: false, hearts: 0 }, missed = C.can ? null : say(W.why, C.why, { n: C.lost }) || 'Not today.';
    const bill = (g, x, y, z, bad) => {
      g.save(); g.translate(x, y); g.rotate(-0.07); g.scale(z / 90, z / 90); BILL.sheet = BILL.sheet || form('-31,-40! 20,-42! 33,-28! 32,40! 0,42 -32,40!', { w: [2.4, 5.4], seed: 71204, rough: 0.5 }); BILL.sheet.draw(g, bad ? '#d8cfbe' : '#ffffff', N.ink); BT.Paper.line(g, '19,-41,1.6 20,-28,2.6 32,-28,1.6', N.ink); BT.Paper.line(g, '-22,24,1.4 2,23,2.6 21,24,1.2', bad ? '#8f8573' : '#6b78c9'); BT.Paper.line(g, '-22,32,1.2 -4,31,2.4 8,32,1.2', bad ? '#8f8573' : '#6b78c9');
      Q.pic(g, 'hearts', 'hearts', -4, -6, 40); if (bad) BT.Paper.line(g, '-26,16,2 0,-8,6 24,-28,2', N.ink); else { BILL.tick = BILL.tick || brush('2,14,3 13,27,8.6 36,-12,3', { seed: 71205, rough: 0.8 }); g.save(); g.lineJoin = 'round'; BILL.tick.fill(g, N.blue); g.restore(); } g.restore();
    };
    /* a scrap with that picture on it, painted into the paper like the words */
    const billed = (c, m, wide1, high1, bad) => { const paint = c.o.paint; c.o.paint = (g, S) => { paint(g, S); bill(g, wide1 / 2 + c.px, high1 / 2 + c.py, m.ps, bad); }; return c; };
    /* a phone on its side: the papers have everything beside the picture, down to the corner under the thumb. There the yellow button lies on the last of them, and the name of the place hangs in the picture */
    const corner = (D) => { const { flip, W: W1, safe: s } = view(), L = D.B.L, a = flip ? s.left + 9 : D.win.w + 9, e = flip ? D.win.x - 9 : W1 - s.right - 9, { y, h: hh } = D.area; L.head = null; L.column = W1 + 8; L.pale = true; L.yes = { x: flip ? a + 8 : e - 146, y: y + hh - 72, w: 138, h: 64 }; return { x: a, y, w: e - a, h: hh }; };
    /* the two that need few words side by side, both as high as the longer one and each as wide as that takes, and as a name takes that should not get small. Where it is too narrow for a picture beside the words, there is a smaller one beside the name. -> [{w, h, m, c}, {..}] */
    const abreast = (two, w, size, air) => {
      const rule = BT.Paper.ruler(), small = (s, w1) => { const nz = Math.min(size.nz, size.nz * (w1 - 65) / Q.wide(s.name, size.nz)), z = size.size, gap = z * 1.17, f = BT.Paper.flow(rule, s.text, 0, 0, w1 - 29, { size: z, dry: true, lines: 4, min: 16 }); return { ps: 30, nz, f, gap: f.size * 1.17, need: 63 + (f.n - 1) * gap }; };
      let best = null; for (let r = 0.5, i = 0; i < 13; i++) { r = 0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.02; const ws = [Math.round(w * r), w - Math.round(w * r)], ms = two.map((s, j) => { const a = Q.plan(s, ws[j], size), b = small(s, ws[j]); return a.need <= b.need ? [a, a] : [b, a]; }), hh = Math.max(74, ...ms.map((m) => m[0].need)) + air, cost = hh + 6 * Math.max(0, 19 - Math.min(...ms.map((m) => m[0].nz))); if (!best || cost < best.cost - 1) best = { h: hh, cost, ws, ms }; }
      return two.map((s, j) => {
        const w1 = best.ws[j], hh = Math.round(best.h), m = best.ms[j][1].need <= hh ? best.ms[j][1] : best.ms[j][0]; if (m.need && m.tall) return { w: w1, h: hh, m, c: Q.card(s, m, w1, hh, j * 2) };
        const top = (hh - m.need) / 2, y = top + 50, o = { size: m.f.size, gap: m.gap, lines: m.f.n, min: 16, color: N.ink }; return { w: w1, h: hh, m, c: { key: [s.id, s.text, 'small', j].join('|'), kind: 'corner', o: { seed: s.id + s.of, from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, margin: 24, wild: 3, line: Math.round(y + 4.5), gap: m.gap, paint: (g) => { BT.Paper.print(g, s.name, 52, top + 28.5, m.nz, N.ink); BT.Paper.flow(g, s.text, 14, y, w1 - 28, o); } }, px: 29 - w1 / 2, py: top + 21 - hh / 2, ps: m.ps, spots: [] } };
      });
    };
    return Q.screen({ label: S.title || 'Study Hall', cls: 'desk study' }, (p, done, lay) => {
      const D = lay(run, null, { alpha: true, window: true, back(g) { if (view().side) return; const y = high - 6; g.save(); g.translate(0, y); g.scale(D ? D.T.W / 400 : 1, 1); edge().fill(g, N.ink); g.restore(); g.fillStyle = N.ink; g.fillRect(0, y + 10, 9999, 9999); if (D && D.B) g.drawImage(floor('study', D.T, y + 10, D.B.y0 - y - 10), 0, y + 10, D.T.W, D.T.H - y - 10); } }), { T, B, mem: M } = D, lids = M.lids = M.lids || eyelids(), side = !!D.win, wide = side && D.low, A0 = wide ? corner(D) : D.area, was = now,
      /* the picture gives way: with a full bag there is more to read below it. Across it has its own side of the glass, and the three scraps the other. Turned: it is still the same picture, and goes on */
      w = side ? Math.min(A0.w, 560) : Math.min(T.W - 26, 440), x = wide ? A0.x + w / 2 : D.mid, most1 = wide ? Math.min(10, Math.floor((w - 24) / Math.max(44, 40 / view().scale))) : Math.floor((w - 16) / 44), per = side ? things.length <= most1 ? Math.max(5, things.length) : clamp(Math.ceil(things.length / 2), Math.min(8, most1), most1) : Math.max(5, Math.min(6, things.length)), gap = D.low ? side ? 6 : 7 : 11, wish = Math.min(D.low ? 48 : 60, (w - 32) / per); let rows = Math.ceil(things.length / per); const high = Math.round(clamp(B.y0 - (D.low ? 290 + rows * 52 : 364 + rows * 64), T.H * (D.low ? 0.19 : 0.22), T.H * (D.low ? 0.27 : 0.34))), pic = M.pic || (M.pic = vignette('study', (g, t, w, hh) => { lids.draw(g, t, w, hh); slit(g, w, hh); }).watch(p)); p.querySelectorAll('.seen').forEach((q) => q.remove()); p.prepend(h('div.seen', { style: side ? `left:${D.win.x}px;right:auto;width:${D.win.w}px;height:${D.win.h}px` : `height:${high}px` }, pic)); B.sync('case'); D.title = S.title || 'Study Hall'; let busy = false;
      const walk = () => { A(0.2); tell(R.study.leave(run)); done(true); };
      if (end) { if (!side) D.title = ''; result(true); return; } now = null; lids.mode = 'none';      // turned: whatever you pointed at is pointed at again as soon as it lies there (seat)

      // ---- your head on your arms
      const sleepy = { id: 'rest', of: 'hearts', name: 'Sleep', text: why || `Recover ${gain} ${gain === 1 ? 'heart' : 'hearts'}.`, from: null, to: null }, size = side ? D.low ? { ps: 46, size: 16.5, nz: 21 } : rows > 1 ? { ps: 78, size: 20, nz: 27 } : { ps: 92, size: 21, nz: 29 } : D.low ? { ps: 56, size: 17, nz: 22 } : { ps: 78, size: 20, nz: 27 }, flat = side ? D.low ? 56 : rows > 1 ? 92 : 108 : D.low ? 64 : 92, fine = { id: 'clean', of: 'hearts', name: names.clean.label || 'A clean bill of health', text: missed || say(names.clean, 'text', { n: C.hearts }), from: null, to: null }, two = wide ? abreast([sleepy, fine], w - gap, size, rows > 1 ? 4 : 8) : [sleepy, fine].map((s, i) => { const m = Q.plan(s, w, size), h = Math.max(m.need, flat); return { w, h, m, c: Q.card(s, m, w, h, i * 2) }; });
      const { w: w1, h: h1, c: c1 } = two[0], y1 = (side ? A0.y : high + 8) + h1 / 2, rest = Q.scrap(D, sleepy, c1, Q.paperOf(c1, w1, h1), wide ? A0.x + w1 / 2 : x, T.H + h1, { rot: -0.006 });
      // ---- not a scratch on you, and somebody signs that. Whoever has been bitten on this floor reads how badly
      const { w: w3, h: h3, m: m3 } = two[1], c3 = billed(two[1].c, m3, w3, h3, !!missed), y3 = wide ? y1 : y1 + h1 / 2 + gap + h3 / 2, clean = Q.scrap(D, fine, c3, Q.paperOf(c3, w3, h3), wide ? A0.x + w - w3 / 2 : x, T.H + h3, { rot: 0.005, empty: true });
      // ---- a book, and everything of yours that could be better
      const y2 = y3 + h3 / 2 + gap, none = !things.length, most = side ? A0.y + A0.h - y2 : B.y0 - y2 - (D.low ? 7 : 12), rule = BT.Paper.ruler(), known = (s) => (W.known ? W.known(s) : []), key = B.L.yes, tw = wide ? w - 32 - key.w - 10 : w - 32, tl = wide && view().flip ? w - 16 - tw : 16;      // tw, tl: how wide the words may get, and where they begin. On a phone on its side the button lies beside them
      /* the sheet is as high as the longest sentence on it needs. If there is no room for that, the pictures get smaller first, then the letters */
      const fits = (tx, side) => { const f = (t) => BT.Paper.flow(rule, t.text, 0, 0, tw, { size: tx, gap: tx * 1.17, dry: true, known: known(t.text), lines: 9, min: tx, was: t.was, now: t.now }).n, n = things.reduce((k, t) => Math.max(k, f(t)), 1); return { tx, side, n, need: (D.low ? 42 : 52) + rows * (side + 4) + (wide ? Math.max(tx * 1.17 * n + 15, key.h + 12) : tx * 1.17 * n + 20) }; };
      let lay2 = null; const sizes = wide ? [[20, 58], [19, 58], [18, 58], [18, 54], [18, 50], [17.5, 47], [17, 45], [16.5, 45], [16, 45]] : side ? [[D.low ? 18 : 21, 1], [18, 0.94], [17, 0.9], [16, 0.8]] : [[D.low ? 18 : 20, 1], [18, 0.92], [17, 0.86], [16, 0.8], [15, 0.72]], try1 = () => { for (const [t, k] of sizes) { lay2 = fits(t, wide ? k : side ? Math.max(44, wish * k) : wish * k); if (lay2.need <= most) break; } }; try1();
      /* more than there is room for, which takes a full bag and a full pencil case on a very small phone: then the last place turns the page */
      if (side) while (rows > 1 && lay2.need > most) { rows--; try1(); } const cap = rows * per, leaves = things.length > cap ? Math.ceil(things.length / (cap - 1)) : 1, on1 = (i) => leaves < 2 || Math.floor(i / (cap - 1)) === M.leaf; if (!(M.leaf < leaves)) M.leaf = 0; if (was && was.id && leaves > 1) M.leaf = Math.floor(things.indexOf(was) / (cap - 1));
      const { tx, side: big, n: lines2 } = lay2, bw = wide ? Math.min((w - 24) / per, big * 1.16) : big, bp = Math.min(big, bw * 1.08), h2 = wide ? most : Math.min(most, Math.max(lay2.need, (D.low ? 42 : 52) + rows * (big + 4) + tx * 1.17 * 2 + 20)), sheet = BT.Paper.make('corner', w, h2, { seed: 'learn', from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, margin: 24, line: Math.round((D.low ? 42 : 52) + rows * (big + 4) + tx + 4), gap: tx * 1.17 });
      const learn = T.add({ x, y: T.H + h2, z: 10, w, h: h2, rot: 0.004, k: 1, lift: 0, dark: 0, rim: 0, sheet, draw(g, q) {
        const n = now && now.id ? now : null, how = { rot: q.rot, k: q.k, lift: q.lift }; if (q.rim > 0.01) { BT.Paper.cast(g, q.sheet, q.x, q.y, Object.assign({ more: 9 * Math.min(1, q.rim) }, how)); BT.Paper.drawRim(g, q.sheet, q.x, q.y, Object.assign({ out: q.rim }, how)); how.shadow = false; } q.sheet.draw(g, q.x, q.y, how); g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.k, q.k); g.translate(-w / 2, -h2 / 2); const top = D.low ? 27 : 33; const nz = Math.min(D.low ? 23 : 28, (D.low ? 23 : 28) * (w - 120) / Math.max(1, Q.wide(n ? n.name : 'Learn', D.low ? 23 : 28))); if (n) Q.marker(g, n, 16, top, nz); BT.Paper.print(g, n ? n.name : 'Learn', 16, top, nz, N.ink); if (n) Q.sign(g, { from: n.from, to: n.to }, w - 16, top + 1);
        things.forEach((t, i) => { if (!on1(i)) return; const a = spot(i), me = t === n; g.save(); if (n && !me) g.globalAlpha = 0.38; Q.pic(g, t.id, t.of, a.x, a.y - (me ? 3 : 0), bp * (me ? 0.98 : t.of === 'mark' ? 0.72 : 0.8)); g.restore(); if (me) BT.Paper.line(g, `${a.x - bp * 0.36},${a.y + big * 0.5},2 ${a.x},${a.y + big * 0.52},5 ${a.x + bp * 0.36},${a.y + big * 0.49},1.6`, N.ink); }); if (leaves > 1) { const a = spot(cap - 1, true); BT.Paper.line(g, `${a.x - 8},${a.y - 12},2.6 ${a.x + 8},${a.y + 1},5`, N.ink); BT.Paper.line(g, `${a.x + 8},${a.y - 1},5 ${a.x - 8},${a.y + 12},2.2`, N.ink); }
        BT.Paper.flow(g, n ? n.text : none ? names.learn.none || 'You already know everything in here.' : 'One of these gets better.', tl, (D.low ? 42 : 52) + rows * (big + 4) + tx, tw, { size: tx, gap: tx * 1.17, lines: Math.max(2, lines2), min: side ? 16 : 14, known: n ? known(n.text) : [], was: n ? n.was : undefined, now: n ? n.now : undefined, blue: N.blue, color: N.ink, num: n && !n.was ? N.blue : undefined }); g.restore(); if (q.dark > 0) { g.globalAlpha = q.dark; g.globalCompositeOperation = 'multiply'; g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.k, q.k); g.fillStyle = Q.NIGHT; g.beginPath(); q.sheet.q.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill(); }
      }, free() { sheet.free(); } }), spot = (j, end1) => { const i = leaves > 1 && !end1 ? j % (cap - 1) : j; return { x: wide ? 12 + bw * (i % per + 0.5) : 12 + big * (i % per + 0.5) + 4, y: (D.low ? 40 : 50) + (big + 4) * (Math.floor(i / per) + 0.5) }; }, dy = side && !wide ? Math.max(0, (A0.y + A0.h - y2 - h2) * (D.low ? 0.5 : 0.62)) : 0;
      const tiles = things.map((t, i) => T.add({ x: 0, y: 0, z: 30, t, draw() {} }));

      function pick(q, again) {
        if (busy) return; if ((q === 'rest' && why) || (q === 'clean' && missed)) { sfx('deny'); return; } if (now === q) { B.nudge(); return; } now = q; if (!side) D.title = ''; const down = q === 'rest', well = q === 'clean', book = !down && !well; lids.mode = down ? 'rest' : 'learn'; A(down ? 0.05 : 0.6); if (!again) { sfx(down ? 'snore' : 'paper_turn', { vol: 0.7 }); buzz(5); }
        /* they lie close together here: the one you point at comes up only a little, and the others make way, so that its shadow falls on no name */
        const all = [[rest, 1.02, y1 + dy], [clean, 1.02, y3 + dy], [learn, 1.01, y2 + dy + h2 / 2]], at = down ? 0 : well ? 1 : 2; all.forEach(([z, k, y0], i) => { const me = i === at, level = wide && i < 2; if (!z.home1) z.home1 = z.x; z.z = me ? 12 : 10; Q.glide(T, z, { x: z.home1 + (wide && i < 2 && at < 2 && !me ? Math.sign(i - at) * 7 : 0), y: y0 + (me || (level && at < 2) ? 0 : Math.sign(i - at) * (wide ? 4 : 7)), k: me ? k : 0.97, lift: me ? 0.3 : 0, dark: me ? 0 : 1, rim: me ? 0.8 : 0 }, 140); });
        /* below one sees where it goes: the heart, the slot, or the first plain X */
        B.sync(book && q.of === 'mark' ? 'marks' : 'case'); B.slots.forEach((z) => { z.awake = book && z.ids && z.ids.includes(q.id); }); if (book) { const z = q.of === 'mark' ? B.slots.find((v) => v.ids[0] === 'x') : B.slots.find((v) => v.ids && v.ids.includes(q.id)); if (z) { z.open = q.of === 'mark'; B.jump(z, 9); } }
        B.yes(down ? `SLEEP +${gain}` : well ? 'STAMP IT' : 'LEARN IT', { tap: act }); UI.live(down ? sleepy.text : well ? fine.text : `${q.name}. ${q.from} to ${q.to}. ${q.plain || q.text}`);
      }
      async function act() {
        if (busy || !now) return; busy = true; const q = now, down = q === 'rest', well = q === 'clean', was = run.marks.slice(), i0 = things.indexOf(q), at = down ? rest.spot() : well ? clean.spot() : { x: learn.x - w / 2 + spot(i0).x, y: learn.y - h2 / 2 + spot(i0).y, size: big }; [rest, clean, learn].concat(tiles, more1 || []).forEach((z) => T.unbutton(z)); B.yes(null); lids.mode = 'gone';
        tell(down ? R.study.rest(run) : well ? R.study.clean(run) : R.study.learn(run, q.of === 'mark' ? { mark: q.id } : { trinket: q.id })); if (!well) pic.show(down ? 'sleep' : 'learn', true, { item: down ? undefined : q.id }); end = well ? { id: 'clean', of: 'hearts', name: `${run.heartsMax} hearts at most`, text: curl(one(run, 'healthy', names.clean.after, 'Not a scratch on you.')) } : down ? { id: 'rest', of: 'hearts', name: `${run.hearts} hearts`, text: curl(one(run, 'asleep', S.asleep, 'You were a horse in the dream.')) } : { id: q.id, of: q.of, name: q.of === 'mark' ? `${q.to} of them` : `Grade ${q.to}`, text: curl(one(run, 'learned', S.learned, 'Something went in.')) };
        if (well) { sfx('stamp'); buzz(16); await T.play(150, (u) => { clean.k = 1.02 - 0.05 * Math.sin(u * Math.PI); }); }
        [rest, clean, learn].forEach((z, i) => Q.glide(T, z, { x: z.x + (i % 2 ? 1 : -1) * T.W * 1.1, rot: i % 2 ? 0.2 : -0.2 }, 190, (t) => t * t).then(() => { T.remove(z); if (z.free) z.free(); }));
        if (down || well) { B.hearts = had; B.heal(run.hearts - had, at).then(() => buzz(12)); } else { const i = q.of === 'mark' ? Math.max(0, run.marks.findIndex((k, j) => k !== was[j])) : B.slots.findIndex((v) => v.ids && v.ids.includes(q.id)); sfx('grade_up', { step: q.of === 'mark' ? 1 : G.indexOf(q.to) }); Q.fly(D, { id: q.id, of: q.of }, at, B.place(i, q.id), 270).then(() => { B.sync(); B.slots[i].awake = true; B.jump(B.slots[i], 14); buzz(18); }); }
        await T.wait(230); result();
      }
      async function result(still) {
        const s = Object.assign({ from: null, to: null }, end), m = Q.plan(s, w, D.low ? { ps: 100, size: 19, nz: 25 } : { ps: 132, size: 23, nz: 32 }), hh = Math.max(m.need, D.low ? 130 : 170), c = end.id === 'clean' ? billed(Q.card(s, m, w, hh, 1), m, w, hh) : Q.card(s, m, w, hh, 1), q = Q.scrap(D, s, c, Q.paperOf(c, w, hh), x, T.H + hh, { rot: -0.007, empty: end.id === 'clean' }), y = wide ? (A0.y + B.L.yes.y - 8) / 2 : side ? A0.y + A0.h * 0.46 : lerp(high + 10 + hh / 2, B.y0 - 10 - hh / 2, 0.36); if (still) lids.mode = 'gone'; B.yes('WALK ON', { id: 'leave', tap: walk }); UI.live(s.name + '. ' + s.text); await Q.glide(T, q, { y }, 180, outBack); if (!still || !D.turned) sfx('paper_land', { pitch: 3 });
      }
      /* an open book in the corner of the other scrap would only say what the word says: so there is none */
      const seat = () => { T.button(rest, { id: 'rest', label: `${names.rest.label || 'Sleep'}. ${sleepy.text}`, first: true, w: w1, h: h1, tap: () => pick('rest') }); if (why) rest.btn.setAttribute('aria-disabled', 'true'); T.button(clean, { id: 'clean', label: `${fine.name}. ${fine.text}`, w: w3, h: h3, tap: () => pick('clean') }); if (missed) clean.btn.setAttribute('aria-disabled', 'true'); T.button(learn, { id: 'learn', label: `${names.learn.label || 'Learn'}`, w, h: h2, tap: () => { if (!none && !(now && now.id)) pick(things[0]); } }); shelf(); if (was) pick(was, true); };
      const place = (z, i, end1) => { const a = spot(i, end1); z.x = learn.x - w / 2 + a.x; z.y = learn.y - h2 / 2 + a.y; }, more1 = leaves > 1 ? T.add({ x: 0, y: 0, z: 30, draw() {} }) : null;
      const shelf = () => { tiles.forEach((z, i) => { T.unbutton(z); if (!on1(i)) return; place(z, i); T.button(z, { id: z.t.id, label: `${z.t.name}, ${z.t.from} to ${z.t.to}`, w: bw, h: big + 4, tap: () => pick(z.t) }); }); if (more1) { T.unbutton(more1); place(more1, cap - 1, true); T.button(more1, { id: 'next', label: 'More', w: bw, h: big + 4, tap: () => { if (busy) return; M.leaf = (M.leaf + 1) % leaves; sfx('paper_turn', { vol: 0.5 }); shelf(); T.wake(); } }); } };
      if (why) rest.dark = 1; if (missed) clean.dark = 1; const heard = (o) => { if (!D.turned) sfx('paper_land', o); }; Q.glide(T, rest, { y: y1 + dy }, 190, outBack).then(() => heard({ pitch: -1 })); T.wait(30).then(() => Q.glide(T, clean, { y: y3 + dy }, 190, outBack)); T.wait(70).then(() => Q.glide(T, learn, { y: y2 + dy + h2 / 2 }, 190, outBack)).then(() => { heard(); seat(); });
      B.yes('LEARN IT', { on: false, tap: () => { if (now || busy) return; sfx('tap'); [rest, clean, learn].forEach((q, i) => T.wait(i * 40).then(() => T.play(220, (t) => { if (!now) q.k = 1 + 0.02 * Math.sin(t * Math.PI); }))); } }); if (why && missed && none) B.yes((S.leave || 'Tiptoe out').toUpperCase(), { id: 'leave', tap: walk });
    });
  };
  const BILL = {}; let ripped = null; const edge = () => ripped || (ripped = blot('0,4! 12,1 40,3 80,0 130,2.6 190,.4 240,2.8 300,.2 350,2.4 400,1! 400,14! 0,14!', { rough: 1, seed: 41003 }));

  // ================================================================ what do you bring?
  /* One question, and a page that asks nothing else. What you have stands there big and in its colors, in the order it came. The one you are looking at lies on yellow paper and is the only thing that
     moves. What you do not have yet is a small black shape with a lock on it: touch it, and the card says how to get it. Under that one card, the honors for whoever has any, and one button */
  /* how each of them passes the time. u: seconds, -> [dx, dy, turn, wide, tall] in units of its size */
  const hop = (u, every, high) => { const k = (u % every) / every; if (k < 0.62) return [0, 0, 0, 1 + 0.02 * Math.sin(u * 5), 1 - 0.02 * Math.sin(u * 5)]; if (k < 0.7) { const q = (k - 0.62) / 0.08; return [0, 0.02 * q, 0, 1 + 0.16 * q, 1 - 0.2 * q]; } if (k < 0.92) { const q = (k - 0.7) / 0.22, a = Math.sin(q * Math.PI); return [0, -high * a, 0.12 * a, 1 - 0.1 * a, 1 + 0.14 * a]; } const q = 1 - (k - 0.92) / 0.08; return [0, 0, 0, 1 + 0.18 * q, 1 - 0.18 * q]; };
  const burst = (u, every, len) => { const k = u % every; return k < len ? Math.sin(k / len * Math.PI) : 0; };
  const LIFE = {
    backpack: (u) => { const b = Math.sin(u * 2.1); return [0, 0, 0.015 * b, 1 + 0.018 * b, 1 - 0.022 * b]; },
    grandpa: (u) => [0.012 * Math.sin(u * 1.7), 0, 0.075 * Math.sin(u * 1.7), 1, 1],
    frog: (u) => hop(u, 2.3, 0.34),
    cast: (u) => { const b = burst(u, 3.4, 0.5); return [0.02 * b * Math.sin(u * 46), 0, 0.05 * b * Math.sin(u * 46), 1, 1]; },
    brother: (u) => { const k = Math.abs(Math.sin(u * 4.4)); return [0.05 * Math.sin(u * 2.2), -0.16 * k, 0.12 * Math.sin(u * 4.4), 1 + 0.05 * (1 - k), 0.95 + 0.07 * k]; },
    toolbox: (u) => { const b = burst(u, 2.8, 0.34); return [0, -0.05 * b, 0.05 * b * Math.sin(u * 60), 1, 1]; },
    halloween: (u) => [0, 0, 0.06 * Math.sin(u * 2.6), 1 + 0.015 * Math.sin(u * 5.2), 1],
    cold: (u) => { const k = u % 3.6; if (k < 2.5) return [0.01 * Math.sin(u * 38), 0, 0, 1, 1]; if (k < 3.05) { const q = (k - 2.5) / 0.55; return [0, -0.05 * q, -0.16 * q, 1 - 0.05 * q, 1 + 0.1 * q]; } const q = Math.max(0, 1 - (k - 3.05) / 0.4); return [0.1 * q, 0.05 * q, 0.24 * q, 1 + 0.12 * q, 1 - 0.14 * q]; },
    twin: (u) => { const b = Math.sin(u * 3); return [0, 0, 0.05 * b, 1, 1 + 0.015 * Math.abs(b)]; },
    shoebox: (u) => { const b = burst(u, 2.5, 0.7); return [0.025 * b * Math.sin(u * 52), -0.03 * b * Math.abs(Math.sin(u * 21)), 0.07 * b * Math.sin(u * 33), 1, 1]; },
    /* a little taller, and a little taller, and nobody has seen it */
    spurt: (u) => { const k = u % 4.2, s = k > 3.7 ? 1 - (k - 3.7) / 0.5 : [0.5, 1.5, 2.5].reduce((a, t) => a + clamp((k - t) / 0.12), 0) / 3; return [0, -0.045 * s, 0, 1 - 0.03 * s, 0.95 + 0.11 * s]; },
    nothing: () => [0, 0, 0, 1, 1],
    note: (u) => { const b = burst(u, 3, 1.1); return [0, -0.05 * b, 0.07 * b * Math.sin(u * 13), 1, 1 - 0.05 * b * Math.abs(Math.sin(u * 13))]; },
  };
  /* who jumps or sneezes out of its little canvas gets that much more of it all round, and stands where it stood */
  const AIR = { frog: 0.32, cold: 0.12 };
  const STILL = [0, 0, 0, 1, 1], ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  /* one of them, its middle at x, y. m: how it is moving just now. It stands on its feet, so whatever stretches stretches upwards */
  function standing(g, id, x, y, z, m = STILL, o, art = 'kit_' + id) {
    g.save(); g.translate(x + m[0] * z, y + m[1] * z + z * 0.42); g.rotate(m[2]); g.scale(m[3], m[4]); g.translate(0, -z * 0.42);
    if (has(art)) BT.Icons.draw(g, art, 0, 0, z, o || { palette: 'color', grown: m[3] }); else { g.fillStyle = o ? o.solid : SUN; g.beginPath(); g.ellipse(0, 0, z * 0.36, z * 0.36, 0, 0, TAU); g.fill(); } g.restore();
  }
  const alive = (id, t) => (calm() ? STILL : (LIFE[id] || LIFE.backpack)(t));
  /* 'A Shoebox. Something Is in It': the first half is its name, the second half somebody has added */
  const name = (k) => { const [a, b] = k.name.split('. '); return h('span.nm', a, b ? h('i.added', b.replace(/ [A-Z](?=[a-z])/g, (c) => c.toLowerCase())) : null); };

  /* Where everything stands on w x hh. n: what you have, in rows that are as full as they can be. shut: what you do not have: always apart from yours, in small rows of their own under a line of writing.
     -> { at: [{ x, y, w, h, z }], line: its height or null }. The names are 16px, and 18 on a computer (f) */
  let ruler = null; const wide = (s) => { ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = '16px Pencil'; return ruler.measureText(s).width; };
  const folds = (s, w) => { let n = 1, line = ''; s.split(' ').forEach((q) => { const l = line ? line + ' ' + q : q; if (line && wide(l) > w) { n++; line = q; } else line = l; }); return n; };      // how many lines a name takes on that much paper: 'Goo on Your Shoe' is three of them on a small phone held sideways, and the third hung out of the yellow paper
  /* across the shelf is wide: as many in a row as makes them biggest. room1: how much of the glass it gets there, the same sum as in the CSS below, for whoever paints ahead */
  function shelf1(names, shut, w, hh) { const v = view(), n = names.length; if (!v.side) return shelves(names, shut, w, hh); let best = null, top = 0; for (let c = Math.min(n, 2); c <= Math.min(n, 8) && (c < 3 || w / c >= 65); c++) { const a = shelves(names, shut, w, hh, c, v.short ? 1.1 : 1.36); const z = a.at[0].z * (n > c && n % c === 1 ? 0.8 : 1); if (z > top + 1) { best = a; top = z; } } return best; }      // one left alone in the last row looks forgotten
  function room1(v, hard) { const s = v.safe, W1 = v.W - s.left - s.right - (v.short ? 24 : 56), H1 = v.H - s.top - s.bottom; return v.short ? [W1 - 16 - (hard ? clamp(W1 * 0.38, 290, 370) : clamp(W1 * 0.34, 270, 320)), H1 - 18 - 50] : [W1 - 30 - clamp(W1 * 0.36, 380, 460), H1 - 44 - 70]; }
  function shelves(names, shut, w, hh, four, k = 1) {
    /* the same upright, from five on. From eleven on they stand in three rows, and where the names would leave the pictures too small, or need three lines, they go: the card says the name of whatever you touch */
    if (names.length > 4 && !four) { const most = (q) => { let best = null, top = 0; for (const c of [4, 3, 5]) { const a = shelves(q, shut, w, hh, c), z = a.at[0].z * (q.length % c === 1 ? 0.8 : 1); if (z > top + 1) { best = a; top = z; } } return best; }, a = most(names); return a.at[0].z < (names.length > 10 ? 56 : 45) || a.at[0].w < 68 ? most(names.map(() => '')) : a; }
    if (names.length === 4 && !four) { const a = shelves(names, shut, w, hh, 4), b = shelves(names, shut, w, hh, 2); return a.at[0].z > b.at[0].z ? a : b; }      // four in a row, or two and two: whichever makes them bigger
    const n = names.length, cols = four || n, rows = Math.ceil(n / cols), rest = shut, SMALL = n < 5 && hh > 340 ? 54 : 47, lines = Math.ceil(rest / Math.floor(w / 44)), per = lines ? Math.ceil(rest / lines) : 0, foot = rest ? 26 + lines * SMALL : 0;
    const cw = Math.min(w / cols, (n < 2 ? 210 : n < 4 ? 176 : 124) * k), f = k > 1.2 ? 1.125 : 1, two = names.some((s) => wide(s) * f > cw - 8), three = k > 1 && names.some((s) => folds(s, (cw - 6) / f) > 2), low = names[0] ? Math.ceil((three ? 46 : two ? 31 : 18) * f) : 0, room = hh - foot, rh = Math.min(room / rows, cw + low + (n < 4 ? 36 : 22)), z = Math.min(cw * (n < 4 ? 0.89 : 0.84), (rh - low - 18 * f) / (n < 4 ? 1.24 : 1.12), 164 * k), top = Math.max(0, (room - rh * rows) / 2), at = [];
    for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols, m = Math.min(cols, n - r * cols); at.push({ x: w / 2 + (c + 0.5 - m / 2) * cw, y: top + (r + 0.5) * rh, w: cw - 4, h: rh - 4, z, low }); }
    for (let i = 0; i < rest; i++) { const r = Math.floor(i / per), c = i % per, m = Math.min(per, rest - r * per), sw = Math.min(w / per, 66); at.push({ x: w / 2 + (c + 0.5 - m / 2) * sw, y: hh - (lines - r - 0.5) * SMALL, w: Math.min(sw, 52), h: SMALL - 1, z: SMALL * 0.79, low: 0 }); }
    return { at, line: rest ? hh - foot + 1 : null };
  }

  /* meta: a save to look at, for the tools. Then nothing is written down, and nothing new is unpacked first */
  UI.bring = async (o = {}) => { if (!o.meta) await unpack(); return whichOne(o.meta); };
  const whichOne = (meta) => {
    const m = meta || UI.meta.get(), KITS = R.KITS, B = W.bring || {}, all = UI.meta.line(m), open = all.filter((id) => UI.meta.has(id, m)), ids = open.concat(all.filter((id) => !open.includes(id))), n = open.length, news = (m.fresh || []).filter((id) => open.includes(id)), last = m.last || {}, most = Math.min(8, m.honors || 0);
    let turned = null;      // the page stays as it is when the phone is turned: the CSS puts its pieces elsewhere, and the shelf measures itself in every frame anyway
    return ask({ full: true, label: B.title, cls: 'bring', back: null, turn: () => turned && turned() }, (p, done) => { if (UI.bench) UI.bench(p, { seed: 'bring' + n, quiet: 0.5, lamp: (w, h) => (w > h ? [w * (view().flip ? 0.68 : 0.32), h * 0.36, w * 0.27, h * 0.36] : [w / 2, h * 0.27, w * 0.52, h * 0.2]), rings: [[1.6, '#115761'], [2.15, '#0e444d'], [2.8, '#0b3238']] });      // the desk of src/ui/desk.js
      let at = Math.max(0, open.indexOf(news.length ? news[news.length - 1] : last.kit)), honors = Math.min(most, last.honors || 0), busy = false, L = null, chosen = 0, born = performance.now(); const jobs = [];
      const spot = h('span.spot'), cells = ids.map((id, i) => h('button.thing1' + (i < n ? '' : '.shut'), { role: 'option', 'data-id': id, 'aria-label': i < n ? `${KITS[id].name}. ${say(KITS[id], 'text')}` : `${B.shut}. ${how(id)}`, onclick: () => pick(i) }, h('canvas', { 'aria-hidden': 'true' }), i < n ? h('span.kn', { 'aria-hidden': 'true' }, KITS[id].short) : K.sign('lock', 19, WHITE), news.includes(id) ? K.stamp(B.fresh, { box: true, size: 16 }) : null));
      const rest = h('p.rest', B.rest), box = h('div.things', { role: 'listbox', 'aria-label': B.title }, spot, rest, cells), card = h('div.about1.tell'), go = button(B.go, () => take(), { cls: 'huge', seed: 'bring', first: true, sound: 'none', id: 'ok', sub: B.then });

      /* ---- the things. Every one is painted once, as many a frame as fit, the chosen one first. Then only that one again and again. again: its picture came back empty, so it stands in that line once more */
      const paint = (i, u) => { const c = L.at[i], cv = cells[i].firstElementChild.tagName === 'CANVAS' ? cells[i].firstElementChild : cells[i].querySelector('canvas'), D = dpr(), air = i < n ? Math.ceil(c.z * (AIR[ids[i]] || 0)) : 0, S = Math.ceil(c.z * 1.7) + 2 * air, g = cv.getContext('2d'); if (cv.width !== Math.round(S * D) || cv.height !== cv.width) { cv.width = cv.height = Math.round(S * D); cv.style.width = cv.style.height = S + 'px'; if (air) cv.style.margin = -40 - air + 'px'; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S); standing(g, ids[i], S / 2, S / 2, c.z * 0.94, u === undefined ? STILL : alive(ids[i], u), i < n ? null : { solid: C.ink, edge: false }); cells[i].classList.add('drawn1'); }; cells.forEach((b, i) => { b.querySelector('canvas').again = () => { if (L) jobs.push(() => paint(i)); }; });
      function lay() {
        const w = box.clientWidth, hh = box.clientHeight; if (!w || !hh || (L && L.w === w && L.hh === hh)) return; L = Object.assign(shelf1(open.map((id) => KITS[id].short), ids.length - n, w, hh), { w, hh }); rest.hidden = L.line === null; if (!rest.hidden) rest.style.top = L.line + 'px';
        L.at.forEach((c, i) => { Object.assign(cells[i].style, { left: c.x - c.w / 2 + 'px', top: c.y - c.h / 2 + 'px', width: c.w + 'px', height: c.h + 'px' }); cells[i].style.setProperty('--low', c.low + 'px'); cells[i].classList.toggle('mum', !c.low); }); jobs.length = 0; [at, ...ids.keys()].filter((i, k, l) => l.indexOf(i) === k).forEach((i) => jobs.push(() => paint(i))); jobs.shift()(); shine();
      }
      /* the yellow paper goes where you look. Under something that is not yours it is only cream */
      function shine() { const c = L.at[at], mine = at < n; Object.assign(spot.style, { left: c.x - c.w / 2 + 'px', top: c.y - c.h / 2 + 'px', width: c.w + 'px', height: c.h + 'px' }); if (spot.mine !== mine) { spot.mine = mine; K.tear(spot, { fill: mine ? SUN : BONE, seed: 'spot' + n, edge: [C.ink, 5, 3], bleed: 12 }); } }
      let before = 0; const tick = (now) => { if (!box.isConnected) { if (L) { cells.forEach((b) => drop(b.querySelector('canvas'))); return; } requestAnimationFrame(tick); return; } requestAnimationFrame(tick); lay(); if (!L) return; if (jobs.length) { const until = performance.now() + 9; do jobs.shift()(); while (jobs.length && performance.now() < until); return; } if (at < n && !busy && !calm() && now - before > 30) { before = now; paint(at, (now - chosen) / 1000); } }; requestAnimationFrame(tick);

      /* ---- the card */
      /* what a day begins with, asked of the rules and not of the table: that way it is always true */
      const begun = {}, start = (id, q) => begun[id + q] || (begun[id + q] = (() => { const r = R.newRun({ seed: 1, kit: id, honors: q, first: !m.coached }); return { hearts: r.hearts, candy: r.candy, slots: r.slots }; })()), usual = start(all[0], 0);
      const num = (pic, v, was, unit) => h('span.num' + (v > was ? '.up' : v < was ? '.down' : ''), pic, h('b', String(v)), h('span', unit));
      function how(id) { return `${B.how} ${say(KITS[id], 'how')}`; }
      /* the star it hangs on, and how far you have come where that can be said */
      function hangs(id) { const f = R.FEATS[KITS[id].star]; return f ? W.put(B.star, { n: f.name }) + (f.so && f.so(m) ? ' ' + W.put(B.best, { n: f.so(m) }) : '') : null; }
      function tellIt() {
        const id = ids[at], k = KITS[id], ok = at < n; cells.forEach((b, i) => b.setAttribute('aria-selected', i === at)); go.querySelector('.t').textContent = ok ? (B.take || {})[id] || B.go : B.shut; go.querySelector('.s').hidden = !ok; if ((go.getAttribute('aria-disabled') === 'true') === ok) go.setOff(!ok);
        if (ok) { const v = start(id, honors), why = news.includes(id) && reason(id, m), sewn = m.patches && m.patches[id] >= 0 ? m.patches[id] : null;
          card.replaceChildren(name(k), h('p.tx', { html: plain(say(k, 'text')) }), why ? h('p.why1', curl(why)) : h('p.fl', sewn === null ? say(k, 'flavor') : curl(sewn ? W.put(B.sewnon, { n: R.HONORS[sewn - 1].name }) : B.sewn)), h('div.nums1', num(heart(22), v.hearts, usual.hearts, v.hearts === 1 ? 'heart' : 'hearts'), num(K.candy(19), v.candy, usual.candy, 'candy'), v.slots !== usual.slots ? num(null, v.slots, usual.slots, 'slots') : null)); }
        else card.replaceChildren(h('span.nm', K.sign('lock', 22, C.ink), (B.hint || {})[id] || B.shut), h('p.tx', { html: plain(how(id)) }), h('p.fl', hangs(id)));
        /* across there is often room on the paper for a picture of it */
        const v1 = view(); if (v1.side) { const hold = h('span.big1'); card.prepend(hold); const z = Math.round(Math.min((hold.clientHeight - 6) / 1.2, card.clientWidth - 120, 230)); if (z > 62) hold.append(still(Math.round(z * 1.5), Math.round(z * 1.5), 'sketch', (g, w1) => standing(g, id, w1 / 2, w1 / 2 - z * 0.05, z * 0.94, STILL, ok ? undefined : { solid: C.ink, edge: false }))); else hold.remove(); }
        K.gloss(card.querySelector('.tx')); paper(card, 'corner', { seed: 'bring', from: 1, curl: false, line: 9999, gap: 99999 }); const extra = card.querySelector('.fl, .why1'), end = card.lastElementChild; if (end.offsetTop + end.offsetHeight > card.clientHeight - 9) extra.hidden = true; UI.live(card.textContent);
      }
      function pick(i) { if (busy || i < 0 || i >= ids.length || i === at) return; const was = at; at = i; chosen = performance.now(); if (L) { if (was < n) paint(was); shine(); } sfx(i < n ? 'kit_' + ids[i] : 'rustle', { vol: 0.8 }); cells[i].classList.remove('hop1'); void cells[i].offsetWidth; cells[i].classList.add('hop1'); tellIt(); }
      /* a thumb that goes sideways goes to the next thing */
      let x0 = null, x1 = 0, y0 = 0, slid = false; p.addEventListener('pointerdown', (e) => { if (e.target.closest('.foot,.honors1,.x')) return; x0 = x1 = e.clientX; y0 = e.clientY; slid = false; });
      p.addEventListener('pointermove', (e) => { if (x0 === null) return; const d = e.clientX - x1; if (Math.abs(d) > 46 && Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0) * 0.8) { x1 = e.clientX; slid = true; pick(at + (d < 0 ? 1 : -1)); } });
      const up = () => { x0 = null; if (slid) setTimeout(() => { slid = false; }, 60); }; p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up); p.addEventListener('click', (e) => { if (slid) { e.stopPropagation(); e.preventDefault(); } }, true);

      /* ---- honors: how many, less and more, and what the last one does. All of them together are behind a touch on the words */
      function ladder() {
        const line = (i) => W.put((B.harder || {})[R.HONORS[i].key] || R.HONORS[i].text, Object.assign({}, R.HONORS[i].n)), num = h('span.n1', { 'aria-hidden': 'true' }), tx = h('button.hw', { 'data-id': 'honors', onclick: (e) => K.tell({ head: honors ? R.HONORS[honors - 1].name : B.honors, text: honors ? R.HONORS.slice(0, honors).map((q, i) => line(i)).join(' ') : B.what }, e.currentTarget) }, h('b'), h('span'));
        const less = h('button.st1', { 'aria-label': B.less, 'data-id': 'less', onclick: () => set(honors - 1) }, K.sign('less', 28, C.ink)), more = h('button.st1', { 'aria-label': B.more, 'data-id': 'more', onclick: () => set(honors + 1) }, K.sign('more', 28, C.ink)), el = h('div.honors1', tx, less, num, more); [less, more].forEach((b, i) => K.tear(b, { fill: WHITE, seed: 'st' + i, side: ['nick', 'nick', 'nick', 'nick'], edge: [C.ink, 3, 2] }));
        const set = (v, quiet) => {
          if (v < 0 || v > most) { sfx('deny'); if (v > most && most < 8) K.tell({ head: R.HONORS[most].name, text: W.put(B.closed, { n: R.HONORS[most - 1].name }) }, more); return; } honors = v; num.replaceChildren(K.word(ROMAN[v], { size: 27, max: 38, color: v ? SUN : WHITE })); less.classList.toggle('off1', !v); more.classList.toggle('off1', v >= most);
          tx.firstChild.textContent = B.many; tx.lastChild.textContent = v ? (v > 1 ? '+ ' : '') + line(v - 1) : B.none; tx.setAttribute('aria-label', `${B.honors}: ${v}. ${tx.lastChild.textContent}`); if (quiet) return; sfx('stamp'); buzz(10); UI.live(tx.getAttribute('aria-label')); num.classList.remove('hit3'); void num.offsetWidth; num.classList.add('hit3'); tellIt();
        }; set(honors, true); return el;
      }

      async function take() { const id = ids[at]; if (busy || at >= n) return; busy = true; sfx('kit_' + id); sfx('card_pick', { vol: 0.6 }); buzz(14); if (!meta) UI.meta.set({ last: Object.assign({}, UI.meta.get().last, { kit: id, honors }), fresh: [] }); p.classList.add('taken1'); if (L) paint(at); await sleep(calm() ? 0 : 340); done({ kit: id, honors }); }
      const way = () => [view().side, view().short].join(), title = () => { const v = view(); return UI.carved(B.title, { size: !v.side ? 29 : v.short ? 25 : 40, max: v.side ? room1(v, most)[0] - 60 : v.W - 76, tag: 'h2' }); }, ttl = h('div.ttl', title()); let way0 = way();
      turned = () => { if (way() === way0 && !view().side) return; way0 = way(); ttl.replaceChildren(title()); if (!busy) { lay(); tellIt(); } };
      if (most) p.classList.add('hard1'); p.append(h('header.head', h('button.x', { 'aria-label': 'Back', 'data-id': 'leave', onclick: () => { sfx('tap'); done(null); } }, K.sign('back', 28)), ttl), box, card, most ? ladder() : '', h('div.foot', go)); Promise.resolve().then(() => { lay(); tellIt(); });      // as soon as the page hangs there, and before anybody sees it
    });
  };
  /* why it is yours: what you did for it */
  const reason = (id, m) => (m.feats.includes(R.KITS[id].star) ? (W.bring.why || {})[id] : null);

  /* Something new, before the page comes up: a black shape with a lock on it, and then it bursts out of there. Two and a half seconds, the next one is quicker, and more than three come all at once. A finger shows all of it, and one more goes on.
     It is written down when it has been seen to its end, so whoever closes the game in the middle of it sees it again, and nobody sees it twice */
  async function unpack() {
    UI.meta.late(); await UI.opened();      // whoever left in the middle of that one, and never came back to the day it belongs to
    const list = UI.meta.unseen(), seen = (ids) => { const m = UI.meta.get(), add = (a) => [...new Set((a || []).concat(ids))]; UI.meta.set({ shown: add(m.shown), fresh: add(m.fresh) }); };
    if (list.length > 3) { await outOfTheDark(list, 0); seen(list); } else for (let i = 0; i < list.length; i++) { await outOfTheDark([list[i]], i); seen([list[i]]); }
  }
  /* how the light of one lamp dies away over the boards, and what is scratched where no word and no picture is going to be */
  const AWAKE = [[1.42, '#104e57'], [1.82, '#0c363d'], [2.3, '#0d2226'], [2.95, '#110f0e']], corners = (w, h) => (w > h ? [[18, 12, w * 0.07, h * 0.16, true], [14, h * 0.84, w * 0.08, h * 0.13, true], [w * 0.8, 14, w * 0.18, h * 0.14, true], [w * 0.66, h * 0.86, w * 0.3, h * 0.11]] : [[14, h * 0.1, w * 0.42, h * 0.09], [w * 0.6, h * 0.1, w * 0.36, h * 0.09, true], ...(h < 760 ? [] : [[10, h * 0.64, w * 0.2, h * 0.08, true], [w * 0.76, h * 0.64, w * 0.2, h * 0.08, true]])]);
  const DARK = 0.62, SPIKES = 15, ACT = 0.75;      // ACT: so long after it has burst out it shows for the first time what it does (BT.Acts)
  /* What only a boss had, and nobody could find before. The same lock and the same dark, only that it is not yours: it is in the school now. What it does it shows itself (BT.Acts), and the desk that comes after this one says it in words, so here stands only
     what stands nowhere else: who had it, and where it can turn up from now on. It stays until a finger has said yes. More than two (they have waited for somebody who went away twice) come all at once */
  UI.opened = async () => {
    const list = UI.meta.news(), F = school(list), ids = list.map((q) => q.id); if (!ids.length) return;
    if (ids.length > 2) { await outOfTheDark(ids, 0, F); UI.meta.heard(ids); } else for (let i = 0; i < ids.length; i++) { await outOfTheDark([ids[i]], i, F); UI.meta.heard([ids[i]]); }
  };
  UI.opened.ahead = (foe) => {
    const D = dpr(), v = view(), z = big1(v.side, v.side ? v.W * 0.55 : v.W, v.H); if (!BT.Icons.order) return [];
    return R.shutFor(UI.meta.get()).filter((id) => R.LOCKS[id] === foe).flatMap((id) => [...BT.Icons.order(id, z * 0.94 * D, { solid: C.ink, edge: false }), ...BT.Icons.order(id, z * 0.95 * D, { palette: 'color' }), () => { if (BT.Acts && BT.Acts.has(id)) BT.Acts.warm(id); }]);
  };
  /* The two things that come out of the dark here: what you can bring, and what is in the school from now on. one lots: the heading. art: its picture. sound: what it says for itself. live(id, u): how it passes the time, as in standing().
     stays: it waits for a finger, and has a button that says so */
  const mine = { one: () => W.bring.unlocked, lots: () => W.bring.lots, name: (id) => R.KITS[id].name, text: (id) => say(R.KITS[id], 'text'), why: (id) => reason(id, UI.meta.get()), art: (id) => 'kit_' + id, sound: (id) => 'kit_' + id, live: alive };
  const school = (list) => { const N = W.opened || {}, had = (id) => { const s = W.put(N.had, { who: W.bossOf(list.find((q) => q.id === id).foe) }); return s[0].toUpperCase() + s.slice(1); }; return { stays: true, cls: 'stays', one: () => N.title, lots: () => N.lots, name: (id) => R.TRINKETS[id].name, why: had, more: N.from, all: N.all, yes: N.yes, art: (id) => id, sound: () => 'sparkle', live: () => STILL }; };
  /* how large it stands there: upright and across, on a glass (or half of one) of w x hh */
  const big1 = (across, w, hh) => (across ? 85 * Math.min(w / 206, hh / 202) : Math.min(view().W * 0.48, view().H * 0.29, 210));
  const outOfTheDark = (ids, nth, F = mine) => { let turned = null; const lock = K.sign('lock', 60, WHITE); return ask({ full: true, label: F.one(), cls: 'unlocked' + (F.cls ? ' ' + F.cls : ''), turn: () => turned && turned(), lost: () => lock.again() }, (p, done) => { UI.bench(p, { seed: 'bring1', quiet: 0.35, lamp: (w, h) => (w > h && ids.length === 1 ? [w * (view().flip ? 0.725 : 0.275), h * 0.5, w * 0.21, h * 0.36] : [w / 2, h * 0.43, Math.max(w * 0.42, h * 0.16), h * 0.21]), rings: AWAKE, room: corners });      // the desk of the page that comes after it, late at night: one lamp, and it stands on what is new. It is there when the lock is off
    const one1 = ids.length === 1, id0 = ids[0], dark = calm() ? 0 : nth ? DARK * 0.55 : DARK, all = F.stays ? Infinity : dark + (one1 ? nth ? 1.7 : 2.3 : 2.8), wide1 = () => view().side && one1, why = one1 && F.why(id0); let t = 0, before = 0, out = false, over = false, z0 = 0;
    const ray = blot(Array.from({ length: SPIKES * 2 }, (_, i) => { const a = i / SPIKES / 2 * TAU, q = rnd(910 + i), r = i % 2 ? q.range(52, 60) : q.range(84, 100); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}!`; }).join(' '), { seed: 911, step: 4 }), bits = Array.from({ length: 16 }, (_, i) => { const q = rnd(940 + i * 7); return { a: i / 16 * TAU + q.range(-0.15, 0.15), v: q.range(0.75, 1.35), r: q.range(4, 11), c: [SUN, HOT, WHITE, C.ink][i % 4] }; });
    /* the button was in the dark until now, and what is hidden cannot have the focus: whoever plays with keys would stand there with nothing in their hand */
    const pop = () => { if (out) return; out = true; t = Math.max(t, dark); p.classList.add('out1'); if (F.stays) p.querySelector('.btn').focus({ preventScroll: true }); sfx('unlock'); if (one1) setTimeout(() => sfx(F.sound(id0), { vol: 0.8 }), 160); buzz(26); UI.live(`${F.one()}: ${ids.map((id) => F.name(id)).join(', ')}. ${why || ''}${F.stays ? ' ' + (one1 ? F.more : F.all) : ''}`); }, end = () => { if (over) return; over = true; done(); };
    const pic = pane((g, _, w, hh) => {
      z0 = big1(wide1(), w, hh); const now = performance.now(); t += Math.min(0.1, (now - (before || now)) / 1000); before = now; if (t >= dark) pop(); if (t >= all) { end(); }
      const u = Math.max(0, t - dark), x = w / 2, y = hh / 2, s = calm() ? 1 : outBack(clamp(u / 0.3)), fly = calm() ? 1 : clamp(u / 0.55); if (out) g.clearRect(0, 0, w, hh); else { g.fillStyle = NIGHT; g.fillRect(0, 0, w, hh); }
      if (!out) { const f = clamp(t / dark), j = calm() ? 0 : f * f * 0.13; g.save(); g.translate(x, y); g.fillStyle = TEAL; g.beginPath(); g.ellipse(0, 0, z0 * (0.7 + 0.08 * f), z0 * (0.7 + 0.08 * f), 0, 0, TAU); g.fill(); ids.slice(0, 1).forEach((id) => standing(g, id, 0, 0, z0 * (0.86 + 0.08 * f), [0, 0, Math.sin(t * 58) * j, 1, 1], { solid: C.ink, edge: false }, F.art(id))); g.drawImage(lock, -30, -30, 60, 60); g.restore(); return; }
      if (fly < 1) bits.forEach((q) => { const d = z0 * (0.4 + 1.5 * q.v * (1 - Math.pow(1 - fly, 2.4))), r = q.r * (1 - fly), bx = x + Math.cos(q.a) * d, by = y + Math.sin(q.a) * d + 60 * fly * fly, far = r * 1.5; if (bx < far || by < far || bx > w - far || by > hh - far) return; g.fillStyle = q.c; g.beginPath(); g.ellipse(bx, by, far, r, q.a, 0, TAU); g.fill(); });      // at the edge of the picture it is gone, not cut in half
      g.save(); g.translate(x, y); g.rotate(calm() ? 0 : t * 0.12); const big = one1 || !F.stays ? Math.min(w / (one1 ? 206 : 124), hh / 202) * s : view().side ? 0 : Math.min(w / 206, hh / 202) * s; if (big) { g.scale(big, big); g.rotate(TAU / SPIKES / 2); g.scale(1.06, 1.06); ray.fill(g, C.ink); g.scale(0.955, 0.955); ray.fill(g, HOT); g.rotate(-TAU / SPIKES / 2); g.scale(0.99, 0.99); ray.fill(g, C.ink); g.scale(0.95, 0.95); ray.fill(g, SUN); } g.restore();      // a whole row of them has no room for a burst behind it: it would only peep out between two
      if (one1) { const A = BT.Acts, q = F.stays && !calm() && u > ACT && A && A.has(id0) ? (u - ACT) % 3.4 / A.secs(id0) : 1; if (q < 1) A.draw(g, id0, x, y, z0 * 0.95, q, { palette: 'color', big: 0.7, seed: 1 }); else standing(g, id0, x, y, z0 * (0.55 + 0.4 * s), F.live(id0, u), undefined, F.art(id0)); } else { const cols = view().side ? clamp(Math.round(Math.sqrt(ids.length * w / hh)), 2, ids.length) : ids.length > 6 ? 3 : 2, rows = Math.ceil(ids.length / cols), q = Math.min(w / cols * 0.94, hh / rows * 0.94, 150); ids.forEach((id, i) => { const r = Math.floor(i / cols), n = Math.min(cols, ids.length - r * cols), e = calm() ? 1 : outBack(clamp((u - i * 0.07) / 0.24)); if (e > 0) standing(g, id, x + (i % cols + 0.5 - n / 2) * q, y + (r + 0.5 - rows / 2) * q, q * 0.88 * e, STILL, undefined, F.art(id)); }); }
    }, () => !over && (!F.stays || t < dark + 0.8));      // as long as it only waits, the pace of a quiet room is enough
    /* what stays gets a moment longer before a finger counts: somebody was tapping their way through the end of a boss just now */
    p.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; if (!out) pop(); else if (t > dark + (F.stays ? 0.5 : 0.25)) end(); }); p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!out) pop(); else end(); } });
    /* across: the burst on one side, as large as the glass is high, and what it is called on the other. The film does not notice that the phone is turned, only the two headings are cut anew */
    const max = () => (wide1() ? view().W * 0.45 - 48 - Math.max(view().safe.left, view().safe.right) : view().W - 40), hey = () => K.word(one1 ? F.one() : W.put(F.lots(), { n: ids.length }), { size: 36, color: WHITE, max: max(), tag: 'span' }), called = () => K.word(F.name(id0).split('. ')[0], { size: 40, color: C.accent, max: max(), tag: 'h2' });
    if (one1) p.classList.add('single'); p.append(h('p.hey', hey()), h('div.stage1', pic), one1 || F.stays ? h('div.said', one1 ? called() : null, one1 && F.stays ? null : h('p.tx', { html: plain(one1 ? F.text(id0) : curl(F.all)) }), why ? h('p.why1', curl(why)) : null, one1 && F.more ? h('p.from1', curl(F.more)) : null, F.stays ? button(F.yes, () => { if (out) end(); else pop(); }, { first: true, id: 'ok', seed: 'opened' }) : null) : ''); turned = () => { p.firstChild.replaceChildren(hey()); if (one1) p.lastChild.firstChild.replaceWith(called()); };
  }); };
  UI.css(`.side .bring .panel { display: grid; grid-template: "head card" auto "things card" minmax(0, 1fr) "things honors" auto "things foot" auto / minmax(0, 1fr) clamp(380px, 36%, 460px); gap: 12px 30px; padding: calc(20px + var(--safe-top)) calc(28px + var(--safe-right)) calc(24px + var(--safe-bottom)) calc(28px + var(--safe-left)); }
    .side .lefty .bring .panel { grid-template: "card head" auto "card things" minmax(0, 1fr) "honors things" auto "foot things" auto / clamp(380px, 36%, 460px) minmax(0, 1fr); }
    .side .bring .head { grid-area: head; min-height: 58px; } .side .bring .things { grid-area: things; margin: 0; } .side .bring .honors1 { grid-area: honors; } .side .bring .foot { grid-area: foot; } .side .bring .btn.huge { min-height: 84px; font-size: 32px; } .side .bring .btn.huge .s { font-size: 18px; }
    .side .bring .panel .about1 { grid-area: card; height: auto; margin: 0; padding: 22px 26px 24px 34px; gap: 6px; } .side .bring .about1 .nm { font-size: 33px; flex-wrap: wrap; } .side .bring .about1 .added { font-size: 21px; } .side .bring .about1 .tx { font-size: 23px; line-height: 28px; } .side .bring .about1 .fl { font-size: 19px; line-height: 1.2; } .side .bring .why1 { font-size: 23px; }
    .bring .big1 { flex: 1 1 0; min-height: 0; display: grid; place-items: center; place-content: center; overflow: visible; } .bring .big1 > canvas { margin: -60px; } .side .bring .nums1 { margin-top: 8px; gap: 4px 24px; } .side .bring .nums1 .num { font-size: 21px; } .side .bring .nums1 b { font-size: 28px; }
    .side .bring .thing1 .kn { font-size: 18px; line-height: 17px; } .side .bring .honors1 { height: 62px; } .side .bring .honors1 .hw b { font-size: 21px; } .side .bring .honors1 .hw span { font-size: 17px; }
    .side.short .bring .panel { grid-template: "head card" auto "things card" minmax(0, 1fr) "things honors" auto "things foot" auto / minmax(0, 1fr) clamp(270px, 34%, 320px); gap: 6px 16px; padding: calc(8px + var(--safe-top)) calc(12px + var(--safe-right)) calc(10px + var(--safe-bottom)) calc(12px + var(--safe-left)); }
    .side.short .lefty .bring .panel { grid-template: "card head" auto "card things" minmax(0, 1fr) "honors things" auto "foot things" auto / clamp(270px, 34%, 320px) minmax(0, 1fr); }
    .side.short .bring .panel.hard1 { grid-template-columns: minmax(0, 1fr) clamp(290px, 38%, 370px); } .side.short .lefty .bring .panel.hard1 { grid-template-columns: clamp(290px, 38%, 370px) minmax(0, 1fr); }
    .side.short .bring .head { min-height: 44px; } .side.short .bring .btn.huge { min-height: 64px; font-size: 27px; } .side.short .bring .btn.huge .s { font-size: 16px; } .side.short .bring .panel .about1 { padding: 12px 16px 12px 24px; gap: 3px; } .side.short .bring .about1 .nm { font-size: 24px; } .side.short .bring .about1 .added { font-size: 17px; }
    .side.short .bring .about1 .tx { font-size: 19.1px; line-height: 21px; } .side.short .bring .about1 .fl { font-size: 16.5px; } .side.short .bring .why1 { font-size: 19px; } .side.short .bring .nums1 { margin-top: auto; gap: 0 16px; flex-wrap: wrap; } .side.short .bring .nums1 .num { font-size: 18px; } .side.short .bring .nums1 b { font-size: 21px; }
    .side.short .bring .thing1 .kn { font-size: 16px; line-height: 15px; left: 0; right: 0; } .side.short .bring .honors1 { height: 52px; margin-top: 8px; gap: 3px; } .side.short .bring .honors1 .hw { padding: 2px 0; } .side.short .bring .honors1 .n1 { width: 38px; } .side.short .bring .honors1 .hw b { font-size: 17px; line-height: 19px; white-space: nowrap; } .side.short .bring .honors1 .hw span { font-size: 16px; line-height: 16px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
    .side .unlocked .panel { padding-left: 0; padding-right: 0; } .side .unlocked .single.panel { display: grid; grid-template: "pic ." 1fr "pic hey" auto "pic said" auto "pic ." 1fr / 55% minmax(0, 1fr); padding: 0; gap: 0; } .side .unlocked .single .stage1 { grid-area: pic; } .side .unlocked .single .hey { grid-area: hey; } .side .unlocked .single .said { grid-area: said; min-height: 0; padding: 10px calc(24px + var(--safe-right)) 0 12px; }
    .unlocked .from1 { font: 20px/1.18 Pencil; color: #cfe3e2; text-wrap: balance; } .stays .said .btn { justify-self: stretch; margin-top: 9px; min-height: 58px; } .stays .stage1 { min-height: 120px; } .side .stays .said .btn { justify-self: center; min-width: 210px; min-height: 66px; margin-top: 18px; } .side.short .stays .said .btn { min-width: 170px; min-height: 52px; margin-top: 12px; } .side .unlocked .from1 { font-size: 21px; max-width: 24em; } .side.short .unlocked .from1 { font-size: 19px; }
    .side .lefty .stays .single.panel { grid-template: ". pic" 1fr "hey pic" auto "said pic" auto ". pic" 1fr / minmax(0, 1fr) 55%; } .side .stays .single .hey { padding: 0 calc(24px + var(--safe-right)) 0 12px; } .side .lefty .stays .single .hey { padding: 0 12px 0 calc(24px + var(--safe-left)); } .side .lefty .stays .single .said { padding: 10px 12px 0 calc(24px + var(--safe-left)); }
    .side .unlocked .said .tx { font-size: 24px; } .side.short .unlocked .said .tx { font-size: 20px; } .side.short .unlocked .panel:not(.single) { padding-top: 8px; padding-bottom: 8px; }`);

  /* while somebody looks at the title: ink what will stand there, one thing at a time and never under a thumb. Each takes a moment, and twelve of them are a yawn */
  UI.bring.shelf = shelf1; UI.bring.room = room1;      // for tests/bring.js
  UI.bring.ahead = () => {
    const m = UI.meta.get(), D = dpr(), all = UI.meta.line(m).filter((id) => has('kit_' + id)), open = all.filter((id) => UI.meta.has(id, m)), H = view().H, [w1, h1] = view().side ? room1(view(), m.honors) : [view().W - 20, Math.max(200, H - (H < 690 ? 306 : H < 760 ? 320 : 381) - (m.honors ? 50 : 0))], at = shelf1(open.map((id) => R.KITS[id].short), all.length - open.length, w1, h1).at;      // what is left between the title and the card (css/game.css)
    const jobs = all.map((id, i) => () => BT.Icons.warm(['kit_' + id], at[Math.min(i, at.length - 1)].z * D, UI.meta.has(id, m) ? { palette: 'color' } : { solid: C.ink, edge: false }));
    const next = () => { if (!BT.Cine.title.up || document.querySelector('#ui .bring')) return; if (performance.now() - touched > 700) jobs.shift()(); if (jobs.length) setTimeout(next, 320); }; next();
  };
  let touched = 0, titled = 0; window.addEventListener('pointerdown', () => { touched = performance.now(); }, true);
  setInterval(() => { titled = BT.Cine.title.up ? titled + 1 : 0; if (titled === 2) try { UI.bring.ahead(); } catch (e) { console.error('what to bring, ahead', e); } }, 700);

  /* while somebody looks at the map: ask for the room behind the door they are looking at */
  UI.event.ahead = (run, node) => { let id = null; try { const c = JSON.parse(JSON.stringify(run)); R.walk(c, node); id = c.event && c.event.id; } catch (e) { /* not a door one can go through */ } ahead(id); };
  UI.study.ahead = () => ahead('study');
  BT.Rooms = { pane, paper, toss, pocket, aloft, photograph, heart, glyph, eyelids };        // for the preview
})(window.BT = window.BT || {});

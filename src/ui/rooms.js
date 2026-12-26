/* TIC TAC GO: the quiet rooms. Nobody is fighting in here. One look, one thumb, ten seconds.

   UI.bring({meta})        -> {kit, honors} | null     what do you bring to school. Your bed in the morning: the sun lies on the thing you are looking at
   UI.study(run, {on})     -> resolves when the hour is over. Put your head down, or open a book. It asks R.study and tells on(events)
   UI.event(run, {on})     -> resolves when you walk on. A picture, a few words, two or three ways out. It asks R.event and tells on(events)

   All three open again from the run alone, so nothing is lost if the page is closed in the middle. Pictures come from BT.Vignettes and
   BT.Icons, paper from BT.Paper, words from R.WORDS. Where one of them is missing there is a letter, a plain scrap, an empty hallway. */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, C = K.C, R = BT.Rules, { h, ask } = UI, { button } = UI.el, { sfx, calm, sleep } = UI.fx, { diff, plain, esc } = UI.words;
  const { form, blot, brush, canvas, drop, rnd, noise1, clamp, lerp, outBack, TAU } = BT.Ink;
  const NIGHT = '#120e18', TEAL = '#0d6a72', HOT = '#df3d1c', SUN = '#ffc914', BONE = '#f9ebd0', WHITE = '#fffaf0', BLUE = C.blue;
  const has = (id) => !!(BT.IconArt && BT.IconArt[id]), view = () => BT.Stage.view, dpr = K.dpr, G = R.GRADES || ['C', 'B', 'A', 'A+'], W = R.WORDS || {}, buzz = (ms) => { if (navigator.vibrate && !calm()) navigator.vibrate(ms); };
  const say = (o, key, v) => (!o || !o[key] ? '' : W.fill ? W.curly(W.fill(o, key, v)) : o[key]), curl = (s) => (W.curly ? W.curly(s || '') : s || ''), one = (run, slot, all, or = '') => (!all || !all.length ? or : R.fresh && run.said ? R.fresh(run.said, slot, all, Math.random) : all[Math.floor(Math.random() * all.length)]);

  // ================================================================ a picture that lives
  /* draw(g, t, w, h): CSS pixels, seconds since it opened. Thirty times a second is enough for a quiet room; sixty while busy() says that something is on its way */
  function pane(draw, busy) {
    const cv = h('canvas.scene', { 'aria-hidden': 'true' }), born = performance.now(); let w = 0, hh = 0, last = 0, seen = false;
    const tick = (now) => {
      if (seen && !cv.isConnected) { drop(cv); if (cv.free) cv.free(); return; } requestAnimationFrame(tick); seen = seen || cv.isConnected; if (!cv.isConnected || document.hidden) return;
      const D = dpr(), cw = cv.clientWidth, ch = cv.clientHeight, other = cw !== w || ch !== hh || cv.width !== Math.round(cw * D); if (!cw || !ch || (!other && now - last < (busy && busy() ? 6 : 30))) return;       // a new size does not wait for its turn
      if (other) { w = cw; hh = ch; cv.width = Math.round(w * D); cv.height = Math.round(hh * D); } last = now; const g = cv.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); draw(g, (now - born) / 1000, w, hh);
    };
    requestAnimationFrame(tick); return cv;
  }
  /* the picture for a room somebody may walk into next, painted in small helpings while they are still looking at the map: what is on the other side of a question
     mark was settled in the morning. Ask as often as you like; only the last one is kept */
  let warm = null;
  function ahead(id) { const V = id && (BT.Vignettes || {})[id]; if (warm === id) return; const old = warm && (BT.Vignettes || {})[warm]; if (old && old.free) old.free(); warm = V && V.build ? id : null; if (warm) V.build(view().W, 300); }
  /* one of the pictures of BT.Vignettes. watch(el): they follow your thumb on it. show(pick, won, more): something has been chosen, and the picture says what came of it. Resolves when it has */
  function vignette(id, over, item) {
    const V = (BT.Vignettes || {})[id], q = { p: 0, pick: 0, won: true, item }; let from = 0, secs = 0, bad = 0, seen = 0; if (warm !== id) ahead(null); warm = null;
    const cv = pane((g, t, w, hh) => {
      if (secs) q.p = clamp((performance.now() - from) / 1000 / secs); if (q.look && performance.now() - seen > 1800) q.look = null; g.save();
      if (V && bad < 9) { try { if (V.draw) V.draw(g, t, Object.assign({ w, h: hh }, q)); else V(g, t, w, hh, q.p, q.pick); } catch (e) { if (!bad++) console.error('BT.Vignettes: ' + id, e); } } else empty(g, t, w, hh);
      g.restore(); if (over) over(g, t, w, hh, q);
    }, () => q.p > 0 && q.p < 1);
    cv.watch = (el) => { const see = (e) => { if (e.type === 'pointermove' && !e.buttons && e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(); q.look = { x: e.clientX - r.left, y: e.clientY - r.top }; seen = performance.now(); }; el.addEventListener('pointerdown', see); el.addEventListener('pointermove', see); return cv; };
    cv.free = () => { if (V && V.free) V.free(); };
    cv.show = (pick, won, more) => { const i = typeof pick === 'string' && V && V.picks ? V.picks.indexOf(pick) : pick, d = V && V.dur && V.dur[i < 0 ? 0 : i]; Object.assign(q, more, { pick, won: won !== false }); secs = V && !calm() ? d || 1 : 0.001; from = performance.now(); return sleep(calm() ? 0 : secs * 1000); };
    return cv;
  }
  /* no picture yet: an empty hallway, and a lamp that is not sure */
  function empty(g, t, w, hh) {
    g.fillStyle = NIGHT; g.fillRect(0, 0, w, hh); const x = w * 0.5, y = hh * 0.36; if (calm() || noise1(t * 3, 7) > -0.62) { g.fillStyle = SUN; g.beginPath(); g.moveTo(x - 20, y - 20); g.lineTo(x + 20, y - 20); g.lineTo(x + 130, hh); g.lineTo(x - 130, hh); g.fill(); }
    g.fillStyle = TEAL; g.beginPath(); g.moveTo(x - 60, y - 22); g.lineTo(x + 60, y - 22); g.lineTo(w + 60, -20); g.lineTo(-60, -20); g.fill(); g.fillStyle = NIGHT; g.fillRect(x - 24, y - 26, 48, 9);
  }

  // ================================================================ small drawings
  const still = (w, hh, cls, fn) => { const D = dpr(), cv = canvas(w * D, hh * D), g = cv.getContext('2d'), keep = BT.Ink.boil; BT.Ink.boil = 0; g.scale(D, D); fn(g, w, hh); BT.Ink.boil = keep; cv.className = cls; cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.setAttribute('aria-hidden', 'true'); return cv; };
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
    const id = e.id, k = e.kind; if (k === 'hearts' || k === 'heartsMax') return heart(size); if (k === 'candy') return K.candy(size * 0.9); if (k === 'nothing') return null;
    const p = k === 'trinket' ? (id && R.TRINKETS[id] ? thingPic(id, size) : icon('pay_trinket', size)) : k === 'contraband' ? icon('pocket_' + id, size) || icon('pay_contraband', size) : k === 'mark' ? K.mark(id && R.MARKS[id] ? id : 'x', size) : icon(k === 'slot' ? 'gum' : k, size);
    return p || still(size, size, 'sketch', (g) => { g.translate(size / 2, size / 2); g.scale(size / 32, size / 32); form('-12,-13! 11,-14! 13,12! -11,13!', { w: [1, 3], seed: 81010, step: 2 }).draw(g, SUN, C.ink); BT.Type.text(g, '?', 0, 1, 20, C.ink, { align: 'center', dry: false }); });
  }

  // ================================================================ paper
  /* a scrap behind an element. It remembers what it is made of, because it may be crumpled up later */
  function paper(el, kind, o = {}) { const P = BT.Paper; if (!P || !P.skin) return K.paper(el, { seed: o.seed, fill: o.fill && !/^#(f9|14|12)/.test(o.fill) ? o.fill : undefined }); el.paper = [kind, o]; return P.skin(el, kind, o); }
  /* everything that is printed on it, ready to be painted on a canvas: text word by word, pictures where they stand */
  function photograph(el) {
    el.getAnimations().forEach((a) => a.finish()); const s = el.style, keep = [s.transform, s.transition], bits = []; s.transition = s.transform = 'none'; const o = el.getBoundingClientRect(), r = document.createRange(), at = (b) => [b.left - o.left, b.top - o.top, b.width, b.height];
    (function walk(n) {
      if (n.nodeType === 3) { const css = getComputedStyle(n.parentElement); for (const m of n.data.matchAll(/\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const q = at(r.getBoundingClientRect()); if (q[2]) bits.push([m[0], q, `${css.fontStyle} ${css.fontSize} ${css.fontFamily}`, css.color]); } return; }
      if (/^(CANVAS|IMG)$/.test(n.tagName)) { const q = at(n.getBoundingClientRect()); if (q[2]) bits.push([n, q, 1]); return; } if (!n.classList || n.classList.contains('vh')) return;
      if (n.classList.contains('skin')) { if (n.parentElement !== el) bits.push([n.firstChild, at(n.getBoundingClientRect()), n.classList.contains('boil') ? 3 : 1]); return; } n.childNodes.forEach(walk);
    })(el);
    [s.transform, s.transition] = keep;
    return { w: el.offsetWidth, h: el.offsetHeight, paint(g) { bits.forEach(([a, [x, y, w, hh], b, c]) => { if (typeof a !== 'string') { try { g.drawImage(a, 0, 0, a.naturalWidth || a.width, (a.naturalHeight || a.height) / b, x, y, w, hh); } catch (e) { /* not loaded */ } return; } g.font = b; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(a, x, y + g.measureText(a).fontBoundingBoxAscent); }); } };
  }
  /* what is in the air: one canvas over everything, there only as long as something flies. fly({ms, wait, begin(), draw(g, p), end()}) */
  function aloft(host) {
    let cv = null; const all = [];
    const tick = () => {
      if (!cv) return; if (!all.length || !cv.isConnected) { drop(cv); cv.remove(); cv = null; return; } requestAnimationFrame(tick);
      const D = dpr(), w = host.clientWidth, hh = host.clientHeight, now = performance.now(), g = cv.getContext('2d'); if (cv.width !== Math.round(w * D)) { cv.width = Math.round(w * D); cv.height = Math.round(hh * D); } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, hh);
      for (const q of all.slice()) { const p = (now - q.from) / q.ms; if (p < 0) continue; if (!q.up) { q.up = true; if (q.begin) q.begin(); } q.draw(g, clamp(p)); if (p >= 1) { all.splice(all.indexOf(q), 1); if (q.end) q.end(); q.ok(); } }
    };
    return (q) => new Promise((ok) => { all.push(Object.assign(q, { ok, from: performance.now() + (q.wait || 0) })); if (!cv) { cv = h('canvas.aloft', { 'aria-hidden': 'true' }); host.append(cv); requestAnimationFrame(tick); } });
  }
  /* an element as a loose sheet of paper, with everything that is written on it, and where it lies in the panel */
  function sheet(el) {
    const P = BT.Paper; if (calm() || !P || !el.paper) { el.style.visibility = 'hidden'; return null; }
    const o = el.closest('.panel').getBoundingClientRect(), r = el.getBoundingClientRect(), pic = photograph(el);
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
  const known = (e) => (e.id === undefined || e.id === null ? null : ({ trinket: R.TRINKETS, contraband: R.CONTRABAND, mark: R.MARKS }[e.kind] || {})[e.id] || null), named = (e) => { const d = known(e), t = e.text || ''; return d && !t.includes(d.name) ? (t ? t + ': ' : '') + d.name : t; };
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
  function nameTag(b, name) { document.querySelectorAll('.room .nametag').forEach((x) => x.remove()); const row = b && b.closest('.row2'); if (!row || !name) return; const el = h('span.nametag', name); row.append(el); const w = el.offsetWidth; el.style.left = clamp(b.offsetLeft + b.offsetWidth / 2 - w / 2, -4, Math.max(-4, row.clientWidth - w + 4)) + 'px'; el.style.top = b.offsetTop + b.offsetHeight + 'px'; }
  function choose(row, b, name) { requestAnimationFrame(() => nameTag(b, name)); row.querySelectorAll('.tile').forEach((x) => { const on = x === b, was = x.getAttribute('aria-selected') === 'true'; if (on === was) return; x.setAttribute('aria-selected', on); const pc = x.querySelector('.pic'); if (on) K.splash(pc, WHITE, { seed: x.dataset.id, bleed: 9 }); else pc.querySelectorAll('.skin').forEach((s) => s.remove()); }); }
  const lit = (text) => h('span.hl', h('span', text));
  /* what can not be done is crossed out with a red pencil */
  const crossed = (el) => K.attach(el, (g, w, hh, s) => { const y = hh * 0.56; for (const [q, k] of [[`-5,${y + 3},2 ${w * 0.35},${y - 4},4.6 ${w + 6},${y + 1},2`, 0], [`4,${y - 3},1.6 ${w * 0.6},${y + 4},4 ${w - 4},${y - 5},1.4`, 1]]) brush(q, { rough: 1.2, dry: 0.12, seed: s + k }).fill(g, C.red); }, { seed: 'crossed' + el.textContent, bleed: 8 });
  /* the name of the place, on one or two swipes of black: it has to be read on top of any picture */
  function banner(str, size) { const max = view().W - 50, one = max / K.measure(str), el = h('div.sign2', one > size * 0.76 ? K.word(str, { size: Math.min(size, one), max, color: WHITE, tag: 'h2' }) : K.words(str, { size, max, color: WHITE, tag: 'h2' })); el.querySelectorAll('.word').forEach((w, i) => K.slab(w, C.ink, { frames: 1, seed: str + i, bleed: 7, dry: 0.05 })); return el; }
  /* hearts, candy, tape: only a number, and they share one slip */
  function counted(costs, gives, i) { return paper(h('li.slip.only', { style: `--i:${i};--r:-.7deg` }, costs.map((e) => deal(e, true, 30)), gives.map((e) => deal(e, false, 30))), 'corner', { seed: 'counted' + i, from: 1, curl: false, line: 46, gap: 40 }); }
  /* the rest comes each on a piece of what it belongs on: the picture, the name, the one rule */
  const COMES = { trinket: ['corner', { from: 1 }], contraband: ['corner', { from: 4 }], mark: ['squared', {}], hearts: ['corner', { from: 2 }], candy: ['corner', { from: 1 }] };
  function thing(run, e, cost, i) {
    const k = COMES[e.kind] || COMES.candy, gone = cost && e.kind === 'trinket' ? !run.trinkets.includes(e.id) : cost && e.kind === 'mark';
    const li = h('li.slip' + (cost ? '.cost' : '') + (k[0] === 'squared' ? '.sq' : ''), { style: `--i:${i};--r:${[-0.9, 0.8, -0.4][i % 3]}deg` }, h('span.pc', glyph(e, 44)), h('span.bd', h('span.nm', named(e)), h('span.tx', { html: gone ? (run.event && run.event.id === 'capsule' && keeps(run) ? 'It is back tomorrow, one grade better.' : 'It is gone.') : plain(rule(run, e)) + (e.kind === 'mark' && !cost && run.marks.includes('x') ? ' ' + W.desk.mark[1][0] : '') }))); K.gloss(li.querySelector('.tx'));
    return paper(li, k[0], Object.assign({ seed: 'came' + e.kind + i, curl: false }, k[1]));
  }

  // ================================================================ something happens in the hallway
  /* what it sounds like, and when: seconds after the choice, as the picture plays it. '+' and '-' where luck decides */
  const NOISE = {
    vending: { pay: [['candy_one', 0.1], ['machine_drop', 0.64]], 'shake+': [['machine_shake', 0], ['machine_drop', 0.58], ['machine_drop', 0.74]], 'shake-': [['machine_fall', 0]] }, lostfound: { take: [['rummage', 0.1], ['unpin', 0.6]], dig: [['rummage', 0.18]] }, firedrill: { out: [['alarm_bell', 0]], coats: [['rummage', 0], ['whoosh', 0.6]] }, photo: { smile: [['flash', 0.24]], face: [['flash', 0.24], ['land', 0.66]] },
    swap: { swap: [['swap', 0], ['bite', 0.42], ['paper_lift', 0.94], ['paper_lift', 1.04], ['paper_lift', 1.14]], leave: [['paper_land', 0.46]] }, nurse: { bandage: [['plaster', 0.42]], good: [['drip', 0.5]] }, gum: { chew: [['gum_chew', 0.4], ['gum_pop', 0.66]], peel: [['gum_peel', 0.3]] }, closet: { tape: [['bleach', 0.4]], scrub: [['bleach', 0]] }, armwrestle: { candy: [['arm_strain', 0], ['arm_slam', 0.9]], thing: [['arm_strain', 0], ['arm_slam', 0.9]] },
    answers: { 'copy+': [['paper_slide', 0.2]], 'copy-': [['paper_slide', 0.1], ['alarm_bell', 0.6]], back: [['paper_slide', 0.2]] }, secondgrader: { give: [['candy_one', 0.1]], walk: [['sob', 0.1]] }, forge: { sign: [['signature', 0.1]] }, capsule: { bury: [['dig', 0]], dig: [['dig', 0]] }, trenchcoat: { deal: [['swap', 0.1]] },
  };
  /* A second try and a day that is somebody else's do not count. What is buried there stays there (UI.meta.see), so nobody promises that it comes back */
  const keeps = (run) => !run.practice && !!(run.daily || !run.dare), honest = (run, v) => (!v || v.id !== 'capsule' || keeps(run) ? v : Object.assign({}, v, { choices: v.choices.map((q) => (q.key !== 'bury' ? q : Object.assign({}, q, { gives: list(q.gives).map((e) => Object.assign({}, e, { text: 'It stays there. Today does not count' })) }))), after: v.after && Object.assign({}, v.after, { text: String(v.after.text || '').replace(/It is you\.$/, 'It is not you.') }) }));
  UI.css(`.event.full { background: #120e18; } .event .panel { padding: 0; animation: none; overflow: hidden; } .event .panel > .ptable { position: absolute !important; margin: 0 !important; z-index: 6; } .event .panel > .pbtn { position: absolute !important; margin: 0 !important; }
    .event .stagebox { min-height: 96px; } .event .story { margin-top: 20px; } .event .scrap { animation: deal .2s var(--pull) calc(var(--i) * 45ms) backwards; transition: transform .14s var(--slap), filter .14s; } .event .some .scrap[aria-pressed=false] { opacity: 1; filter: brightness(.41) sepia(1) hue-rotate(250deg) saturate(.45); } .event .scrap[aria-pressed=true] { transform: rotate(0) scale(1.02); }
    .event .came { margin-bottom: 4px; } .event .row2 .tile { min-height: 60px; } .event .scrap { justify-items: start; justify-content: stretch; grid-template-columns: 100%; }
    .event .story :is(.tx, .tx *), .event .nametag { color: #fffaf0 !important; } .event .row2 .badge { color: #a398ab !important; }`);
  UI.event = (run, { on } = {}) => (!R.event.view(run) ? Promise.resolve(false) : UI.night.screen({ label: 'Something happens', cls: 'room event' }, (p, done, lay) => {
    [...p.children].forEach((c) => c.remove()); const D = lay(run, null, { alpha: true }), { T, B } = D, low = view().H - B.y0; B.sync('case'); p.style.paddingBottom = low + 9 + 'px'; let dusk = 0, lamp = 0; const swing = (to, wait = 0) => T.wait(wait).then(() => { if (lamp === to) return; lamp = to; const a = dusk; return T.play(to ? 140 : 200, (q) => { dusk = lerp(a, to, q); }); });
    let v = honest(run, R.event.view(run)), at = null, extra = null, busy = false; const tell = (ev) => { if (on && ev && ev.length) on(ev); return ev || []; }, name = (q) => q.key || q.id || null, fly = aloft(p);
    const pic = vignette(v.id, (g, t, w, hh) => { if (dusk < 0.01) return; g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${lerp(255, 112, dusk) | 0},${lerp(255, 102, dusk) | 0},${lerp(255, 134, dusk) | 0})`; g.fillRect(0, 0, w, hh); g.restore(); }, (v.choices.flatMap((q) => list(q.gives)).find((e) => e.kind === 'trinket' && e.id) || {}).id).watch(p), told = curl(v.text), story = h('div.story', h('p.tx', told)), scraps = h('div.scraps'), tall = view().H > 760, yes = (s, fn, id) => B.yes(s, fn ? { tap: fn, id: id || 'ok' } : { on: false, asleep: s !== 'DO IT', tap: () => { sfx('tap'); if (at === null && !calm()) cards.forEach((c, i) => c.animate([{ scale: 1 }, { scale: 1.03 }, { scale: 1 }], { duration: 200, delay: i * 40 })); } });
    const cards = v.choices.map((q, i) => {
      const off = q.can === false, b = h('button.scrap', { 'data-id': 'choice' + i, 'aria-pressed': false, 'aria-disabled': off ? 'true' : null, style: `--r:${[-0.8, 0.7, -0.5][i % 3]}deg;--i:${i}`, onclick: () => pick(i) }, off ? crossed(h('span.lb.off', curl(q.label))) : h('span.lb', lit(curl(q.label))), off && q.why ? h('span.terms', h('span.ln.why', q.why)) : terms(q));
      return paper(b, 'corner', { seed: v.id + i, from: [1, 2, 4][i % 3], curl: false, line: tall ? 40 : 32, gap: tall ? 26 : 23 });
    });
    /* first the thing, then which one of them. The words make room for that: they have been read by now */
    function pick(i) {
      if (busy) return; const q = v.choices[i], b = cards[i]; if (q.can === false) { sfx('deny'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } if (at === i) { if (!q.needs || extra !== null) act(); return; }
      /* the words may get fewer, the picture stays as it is */
      if (at === null) story.style.minHeight = story.offsetHeight + 'px'; at = i; extra = null; sfx('paper_lift', { pitch: 3 }); cards.forEach((c, j) => c.setAttribute('aria-pressed', j === i)); scraps.classList.add('some'); swing(1);
      if (q.needs && q.needs.ids && q.needs.ids.length) { which(q.needs); yes('WHICH ONE?'); } else { const g = list(q.gives).find(known); if (g) { story.replaceChildren(h('p.tx.about', { html: `<b>${esc(known(g).name)}.</b> ${plain(rule(run, g))}` })); K.gloss(story.firstChild); story.dataset.ask = 1; } else if (story.dataset.ask) { story.replaceChildren(h('p.tx', told)); delete story.dataset.ask; } yes('DO IT', act); }
    }
    function which(n) {
      const T = { trinket: (id) => [thingPic(id, 48), G[R.grade(run, id)] || '', R.TRINKETS[id].name, R.text(run, id)], mark: (id) => [K.mark(id, 46), '', R.MARKS[id].name, R.MARKS[id].text] }[n.what];
      const words = h('p.tx.about', W.tape ? W.tape.first : 'Which one?'), row = h('div.row2', { role: 'listbox', 'aria-label': 'Which one?', style: `--n:${n.ids.length > 6 ? Math.ceil(n.ids.length / 2) : n.ids.length}` }, n.ids.map((id) => { const [pc, badge, nm, tx, html] = T(id), b = h('button.tile', { role: 'option', 'data-id': id, 'aria-selected': false, 'aria-label': nm, onclick: () => { if (busy) return; extra = id; sfx('tap'); choose(row, b, nm); words.innerHTML = html || plain(tx); K.gloss(words); yes('THIS ONE', act); } }, h('span.pic', pc), badge ? h('span.badge', badge) : null); return b; }));
      story.replaceChildren(row, words); story.dataset.ask = 1;
    }
    async function act() {
      if (busy || at === null) return; busy = true; story.style.minHeight = ''; const q = v.choices[at], id = name(q); yes(null); B.no(null); swing(0);
      const ev = tell(R.event.choose(run, at, extra === null ? undefined : extra)); v = honest(run, R.event.view(run)) || v; const A = v.after || {}, won = how(q, A), N = (NOISE[v.id] || {})[id] || (NOISE[v.id] || {})[id + (won === false ? '-' : '+')] || []; void ev;
      N.forEach(([s, t]) => setTimeout(() => sfx(s), t * 1000)); const first = held(A), lot = (run.desk || []).find((d) => d.kind === 'pick' && /trinket|trophy/.test(d.of)), mineWas = extra !== null && q.needs && q.needs.what === 'trinket' ? extra : undefined, seen = pic.show(at, won, { item: (first && first.id) || mineWas, give: mineWas, items: lot && lot.ids });
      cards.forEach((c, j) => { if (j !== at) toss(fly, c, j % 2 ? 1 : -1, 70 * j); }); const flown = pocket(fly, cards[at], 60); setTimeout(() => room(scraps, -1), calm() ? 0 : 90); await flown; await seen; result();
    }
    /* what somebody is holding out to you is what you get */
    function held(A) { const l = list(A.got).filter((e) => e.id); return l.find((e) => e.kind === 'trinket'); }
    /* did it go well? undefined where luck had no say */
    function how(q, A) { if (A.won !== undefined) return A.won; const bad = list(q.costs).filter((e) => e.chance), good = list(q.gives).filter((e) => e.chance); return !bad.length && !good.length ? undefined : bad.length ? !list(A.lost).some((e) => e.kind === bad[0].kind) : list(A.got).some((e) => e.kind === good[0].kind); }
    /* what came out of here as yours is yours. It goes into the case at once, nobody asks again, and one sees which plain X it replaces. Only when there is no room for it something has to be decided: that is what the desk is for */
    async function walk() {
      if (walk.on) return; walk.on = true; const slips = [...p.querySelectorAll('.came .slip:not(.cost):not(.only)')], o = p.getBoundingClientRect(); tell(R.event.leave(run));
      for (let l; !D.over && R.phase(run) === 'desk' && (l = R.lot(run)) && l.why === 'event' && l.kind === 'pick' && l.ids.length < 2 && /free|better/.test(R.room(run, l.ids[0], l.of));) {
        const id = l.ids[0], mark = l.of === 'mark', had = run.marks.slice(), li = slips.shift(), pc = li && li.querySelector('.pc'), r = pc ? pc.getBoundingClientRect() : { left: o.left + T.W / 2, top: o.top + B.y0 - 90, width: 0, height: 0 }; B.yes(null); B.no(null); B.sync(mark ? 'marks' : 'case'); const S = B.slots, old = mark ? had.indexOf('x') : -1; if (S[old]) { S[old].open = S[old].ghost = true; }
        tell(R.take(run, id)); if (li) li.style.visibility = 'hidden'; const i = mark ? Math.max(0, run.marks.findIndex((k, j) => k !== had[j])) : l.of === 'contraband' ? B.pocket + run.pockets.length - 1 : R.spots(run).findIndex((q) => q && q.ids && q.ids.includes(id)); sfx('card_pick');
        await UI.night.fly(D, { id, of: l.of }, { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, size: 44 }, B.place(Math.min(i, S.length - 1), id), 300, { arc: 40 });
        if (mark) { const at = B.at(i), x = T.add({ x: at.x, y: at.y, z: 60, r: 0, draw(g, q) { g.translate(q.x, q.y); g.rotate(q.r); UI.night.cardOf(g, 'x', 0, 0, 34, 40, i, UI.night.N.grey, null, UI.night.N.ink); } }); T.play(300, (u) => { x.x = at.x - 60 * u; x.y = at.y - 90 * u + 220 * u * u; x.r = -2.4 * u; }).then(() => T.remove(x)); }
        B.sync(); const k = B.slots[i]; if (k) { k.awake = true; sfx(l.of === 'contraband' ? 'pocket_get' : 'case_in', { step: 1 }); B.jump(k, 13); await T.wait(330); k.awake = false; }
      }
      done(true);
    }
    async function result() {
      const A = v.after || {}, got = list(A.got).filter((e) => e.kind !== 'nothing'), lost = list(A.lost); busy = true; scraps.remove(); story.replaceChildren(h('p.tx.then', curl(A.text))); const own = (e) => !!e.id, a = lost.filter((e) => !own(e)), b = got.filter((e) => !own(e)), box = h('ul.came', lost.filter(own).map((e, i) => thing(run, e, true, i)), got.filter(own).map((e, i) => thing(run, e, false, i + 1)), a.length || b.length ? counted(a, b, 2) : null); story.after(box); room(box, 1); [...box.children].forEach((e, i) => setTimeout(() => sfx('paper_land', { pitch: 3 + i }), 90 * i + 160));
      UI.live(A.text || ''); count(); yes('WALK ON', walk, 'leave');
    }
    /* what it did to you, down where your hearts and your candy are */
    function count() { const from = { x: T.W / 2, y: B.y0 - 90 }, dH = run.hearts - B.hearts, dC = run.candy - B.candy; if (dH > 0) B.heal(dH, from); else if (dH < 0) { sfx('heart_bite', { step: -dH }); B.hearts = run.hearts; T.play(260, (q) => { B.hot.hearts = Math.sin(q * 9) * (1 - q); }); } if (dC > 0) B.sweets(dC, from); else if (dC < 0) B.pay(-dC, from); B.sync('case'); T.wake(); }
    p.append(h('div.stagebox', pic, banner(v.title, tall ? 34 : 28)), story, scraps); scraps.append(...cards);
    if (v.after) { pic.show(v.done || 0, v.after.won, { item: (held(v.after) || {}).id }); result(); } else { cards.forEach((c, i) => setTimeout(() => sfx('paper_land', { pitch: i, vol: 0.7 }), 45 * i + 120)); yes('DO IT'); swing(1, 1300); const can = v.choices.filter((q) => q.can !== false).length; if (!can) yes('WALK ON', walk, 'leave'); else if (can < 2) B.no('WALK ON', { id: 'leave', tap: walk }); }      // nothing in here is for you today, or only one thing: then nobody has to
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
      const thick = (x) => 5.5 * (1 - o * 0.8) * (1 - Math.pow((x - w / 2) / w * 2, 2)), lid = (f, y0, wob) => { g.beginPath(); g.moveTo(-10, y0); for (let i = 0; i <= 26; i++) { const x = -10 + (w + 20) * i / 26; g.lineTo(x, f(x) + noise1(i * 0.8, wob + BT.Ink.boil) * 1.5); } g.lineTo(w + 10, y0); g.closePath(); };
      if (o < 0.96) { g.fillStyle = HOT; lid((x) => up(x) + thick(x), -40, 3); g.fill(); lid((x) => low(x) - thick(x) * 0.8, hh + 40, 9); g.fill(); } g.fillStyle = C.ink; lid(up, -40, 3); g.fill(); lid(low, hh + 40, 9); g.fill();
      // the crease of the upper one, and lashes that hang into the picture
      if (!lash) lash = [0.1, 0.19, 0.29, 0.4, 0.51, 0.62, 0.72, 0.82, 0.91].map((u, i) => [u, (i % 2 ? 13 : 19) * (1 - Math.abs(u - 0.5) * 0.5), (u - 0.5) * 26]);
      g.fillStyle = C.ink; for (const [u, l, dx] of lash) { const x = u * w, y = up(x) - 2, k = l * lerp(0.65, 1, 1 - o); g.beginPath(); g.moveTo(x - 5, y); g.quadraticCurveTo(x + dx * 0.3 - 1, y + k * 0.6, x + dx, y + k); g.quadraticCurveTo(x + dx * 0.35 + 3, y + k * 0.45, x + 5, y); g.fill(); }
      if (o < 0.9) { g.fillStyle = TEAL; g.beginPath(); const n = 22, cy = (x) => up(x) - 24 - 16 * (1 - o) + Math.pow((x - w / 2) / w * 2, 2) * 6; for (let i = 0; i <= n; i++) { const x = w * (0.13 + 0.74 * i / n); g.lineTo(x, cy(x) - 2.4 * Math.sin(i / n * Math.PI)); } for (let i = n; i >= 0; i--) { const x = w * (0.13 + 0.74 * i / n); g.lineTo(x, cy(x) + 1.6 * Math.sin(i / n * Math.PI)); } g.fill(); }
    };
    return E;
  }
  /* Sleep, or learn. Two scraps in the light, your own desk, and in front of you the man who should be watching. One knickknack a grade better, or a second copy of one of your marks: touch it, and it says what it will be */
  UI.css('.study.desk.full { background: #120e18; } .study .seen { position: absolute; left: 0; right: 0; top: 0; overflow: hidden; } .study .seen .scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }');
  UI.study = (run, { on } = {}) => {
    if (!R.study.view(run)) return Promise.resolve(false); const Q = UI.night, { N } = Q, S = W.study || {}, V = R.study.view(run), names = { rest: S.rest || {}, learn: S.learn || {} }; let end = null, now = null;
    const why = V.rest.can === false ? names.rest[V.rest.why] || 'You are not tired.' : null, gain = V.rest.hearts || 0, had = run.hearts, A = (x) => { if (BT.Audio && BT.Audio.intensity) BT.Audio.intensity(x); }, tell = (ev) => { if (on && ev && ev.length) on(ev); };
    const things = (V.learn || []).map((q) => ({ of: 'trinket', id: q.id, from: G[q.from], to: G[q.to], name: curl(R.TRINKETS[q.id].name), text: curl(R.text(run, q.id, { grade: q.to })) })).concat((V.marks || []).map((q) => ({ of: 'mark', id: q.id, from: String(q.n), to: String(q.n + 1), name: curl(R.MARKS[q.id].name), text: curl(R.MARKS[q.id].text) })));
    return Q.screen({ label: S.title || 'Study Hall', cls: 'desk study' }, (p, done, lay) => {
      const D = lay(run, null, { alpha: true, back(g) { const y = high - 6; g.save(); g.translate(0, y); g.scale(D ? D.T.W / 400 : 1, 1); edge().fill(g, N.ink); g.restore(); g.fillStyle = N.ink; g.fillRect(0, y + 10, 9999, 9999); } }), { T, B } = D, high = Math.round(T.H * (D.low ? 0.27 : 0.36)), lids = eyelids(), pic = vignette('study', (g, t, w, hh) => lids.draw(g, t, w, hh)).watch(p); p.querySelectorAll('.seen').forEach((q) => q.remove()); p.prepend(h('div.seen', { style: `height:${high}px` }, pic)); B.sync('case'); D.title = S.title || 'Study Hall'; let busy = false;
      const w = Math.min(T.W - 26, 440), x = T.W / 2, walk = () => { A(0.2); tell(R.study.leave(run)); done(true); };
      if (end) { D.title = ''; result(true); return; } now = null;      // the phone was turned: whatever you pointed at lies there untouched again

      // ---- your head on your arms
      const sleepy = { id: 'rest', of: 'hearts', name: 'Sleep', text: why || `Recover ${gain} ${gain === 1 ? 'heart' : 'hearts'}.`, from: null, to: null }, size = D.low ? { ps: 62, size: 17, nz: 23 } : { ps: 84, size: 20, nz: 28 }, m1 = Q.plan(sleepy, w, size), h1 = Math.max(m1.need, D.low ? 80 : 106), c1 = Q.card(sleepy, m1, w, h1, 0), y1 = high + 8 + h1 / 2, rest = Q.scrap(D, sleepy, c1, Q.paperOf(c1, w, h1), x, T.H + h1, { rot: -0.006 });
      // ---- a book, and everything of yours that could be better
      const per = Math.max(5, Math.min(6, things.length)), rows = Math.ceil(things.length / per), y2 = y1 + h1 / 2 + (D.low ? 9 : 14), none = !things.length, most = B.y0 - y2 - (D.low ? 7 : 12), rule = BT.Paper.ruler(), known = (s) => (W.known ? W.known(s) : []);
      /* the sheet is as high as the longest sentence on it needs. If there is no room for that, the pictures get smaller first, then the letters */
      const fits = (tx, side) => { const f = (t) => BT.Paper.flow(rule, t, 0, 0, w - 32, { size: tx, gap: tx * 1.17, dry: true, known: known(t), lines: 9, min: tx }).n, n = things.reduce((k, t) => Math.max(k, f(t.text)), 1); return { tx, side, n, need: (D.low ? 42 : 52) + rows * (side + 4) + tx * 1.17 * n + 20 }; }, wish = Math.min(D.low ? 48 : 60, (w - 24) / per);
      let lay2 = null; for (const [t, k] of [[D.low ? 18 : 20, 1], [18, 0.92], [17, 0.86], [16, 0.8], [15, 0.72]]) { lay2 = fits(t, wish * k); if (lay2.need <= most) break; } const { tx, side, n: lines2 } = lay2, h2 = Math.min(most, Math.max(lay2.need, (D.low ? 42 : 52) + rows * (side + 4) + tx * 1.17 * 2 + 20)), sheet = BT.Paper.make('corner', w, h2, { seed: 'learn', from: 1, side: ['torn', 'torn', 'torn', 'torn'], holes: false, curl: false, margin: 24, line: Math.round((D.low ? 42 : 52) + rows * (side + 4) + tx + 4), gap: tx * 1.17 });
      const learn = T.add({ x, y: T.H + h2, z: 10, w, h: h2, rot: 0.004, k: 1, lift: 0, dark: 0, sheet, draw(g, q) {
        const on2 = now && now !== 'rest', n = on2 ? now : null; q.sheet.draw(g, q.x, q.y, { rot: q.rot, k: q.k, lift: q.lift }); g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.k, q.k); g.translate(-w / 2, -h2 / 2); const top = D.low ? 27 : 33; BT.Paper.print(g, n ? n.name : 'Learn', 16, top, Math.min(D.low ? 23 : 28, (D.low ? 23 : 28) * (w - 120) / Math.max(1, Q.wide(n ? n.name : 'Learn', D.low ? 23 : 28))), N.ink); if (n) Q.sign(g, { from: n.from, to: n.to }, w - 16, top + 1);
        things.forEach((t, i) => { const a = spot(i), me = t === n; g.save(); if (n && !me) g.globalAlpha = 0.38; Q.pic(g, t.id, t.of, a.x, a.y - (me ? 3 : 0), side * (me ? 0.98 : t.of === 'mark' ? 0.72 : 0.8)); g.restore(); if (me) BT.Paper.line(g, `${a.x - side * 0.36},${a.y + side * 0.5},2 ${a.x},${a.y + side * 0.52},5 ${a.x + side * 0.36},${a.y + side * 0.49},1.6`, N.ink); });
        BT.Paper.flow(g, n ? n.text : none ? names.learn.none || 'You already know everything in here.' : 'One of these gets better.', 16, (D.low ? 42 : 52) + rows * (side + 4) + tx, w - 32, { size: tx, gap: tx * 1.17, lines: Math.max(2, lines2), min: 14, known: n ? known(n.text) : [], color: N.ink, num: n ? N.blue : undefined }); g.restore(); if (q.dark > 0) { g.globalAlpha = q.dark; g.globalCompositeOperation = 'multiply'; g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.k, q.k); g.fillStyle = '#aba0c0'; g.beginPath(); q.sheet.q.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill(); }
      }, free() { sheet.free(); } }), spot = (i) => ({ x: 12 + side * (i % per + 0.5) + 4, y: (D.low ? 40 : 50) + (side + 4) * (Math.floor(i / per) + 0.5) });
      const tiles = things.map((t, i) => T.add({ x: 0, y: 0, z: 30, t, draw() {} }));

      function pick(q) {
        if (busy) return; if (q === 'rest' && why) { sfx('deny'); return; } if (now === q) { B.nudge(); return; } now = q; D.title = ''; const down = q === 'rest'; lids.mode = down ? 'rest' : 'learn'; A(down ? 0.05 : 0.6); sfx(down ? 'snore' : 'paper_turn', { vol: 0.7 }); buzz(5);
        Q.glide(T, rest, { k: down ? 1.02 : 0.98, lift: down ? 1 : 0, dark: down ? 0 : 1 }, 140); Q.glide(T, learn, { k: down ? 0.98 : 1.01, lift: down ? 0 : 1, dark: down ? 1 : 0 }, 140);
        /* below one sees where it goes: the heart, the slot, or the first plain X */
        B.sync(!down && q.of === 'mark' ? 'marks' : 'case'); B.slots.forEach((z) => { z.awake = !down && z.ids && z.ids.includes(q.id); }); if (!down) { const z = q.of === 'mark' ? B.slots.find((v) => v.ids[0] === 'x') : B.slots.find((v) => v.ids && v.ids.includes(q.id)); if (z) { z.open = q.of === 'mark'; B.jump(z, 9); } }
        B.yes(down ? `SLEEP +${gain}` : 'LEARN IT', { tap: act }); UI.live(down ? sleepy.text : `${q.name}. ${q.from} to ${q.to}. ${q.text}`);
      }
      async function act() {
        if (busy || !now) return; busy = true; const q = now, down = q === 'rest', was = run.marks.slice(), i0 = down ? -1 : things.indexOf(q), at = down ? rest.spot() : { x: learn.x - w / 2 + spot(i0).x, y: learn.y - h2 / 2 + spot(i0).y, size: side }; [rest, learn].concat(tiles).forEach((z) => T.unbutton(z)); B.yes(null); lids.mode = 'gone';
        tell(down ? R.study.rest(run) : R.study.learn(run, q.of === 'mark' ? { mark: q.id } : { trinket: q.id })); pic.show(down ? 'sleep' : 'learn', true, { item: down ? undefined : q.id }); end = down ? { id: 'rest', of: 'hearts', name: `${run.hearts} hearts`, text: curl(one(run, 'asleep', S.asleep, 'You were a horse in the dream.')) } : { id: q.id, of: q.of, name: q.of === 'mark' ? `${q.to} of them` : `Grade ${q.to}`, text: curl(one(run, 'learned', S.learned, 'Something went in.')) };
        [rest, learn].forEach((z, i) => Q.glide(T, z, { x: x + (i ? 1 : -1) * T.W * 1.1, rot: i ? 0.2 : -0.2 }, 190, (t) => t * t).then(() => { T.remove(z); if (z.free) z.free(); }));
        if (down) { B.hearts = had; B.heal(gain, at).then(() => buzz(12)); } else { const i = q.of === 'mark' ? Math.max(0, run.marks.findIndex((k, j) => k !== was[j])) : B.slots.findIndex((v) => v.ids && v.ids.includes(q.id)); sfx('grade_up', { step: q.of === 'mark' ? 1 : G.indexOf(q.to) }); Q.fly(D, { id: q.id, of: q.of }, at, B.place(i, q.id), 270).then(() => { B.sync(); B.slots[i].awake = true; B.jump(B.slots[i], 14); buzz(18); }); }
        await T.wait(230); result();
      }
      async function result(still) {
        const s = Object.assign({ from: null, to: null }, end), m = Q.plan(s, w, D.low ? { ps: 100, size: 19, nz: 25 } : { ps: 132, size: 23, nz: 32 }), hh = Math.max(m.need, D.low ? 130 : 170), c = Q.card(s, m, w, hh, 1), q = Q.scrap(D, s, c, Q.paperOf(c, w, hh), x, T.H + hh, { rot: -0.007 }), y = lerp(high + 10 + hh / 2, B.y0 - 10 - hh / 2, 0.36); if (still) lids.mode = 'gone'; B.yes('WALK ON', { id: 'leave', tap: walk }); UI.live(s.name + '. ' + s.text); await Q.glide(T, q, { y }, 180, outBack); sfx('paper_land', { pitch: 3 });
      }
      /* an open book in the corner of the other scrap would only say what the word says: so there is none */
      const seat = () => { T.button(rest, { id: 'rest', label: `${names.rest.label || 'Sleep'}. ${sleepy.text}`, first: true, w, h: h1, tap: () => pick('rest') }); if (why) rest.btn.setAttribute('aria-disabled', 'true'); T.button(learn, { id: 'learn', label: `${names.learn.label || 'Learn'}`, w, h: h2, tap: () => { if (!none && (!now || now === 'rest')) pick(things[0]); } }); tiles.forEach((z, i) => { const a = spot(i); z.x = learn.x - w / 2 + a.x; z.y = learn.y - h2 / 2 + a.y; T.button(z, { id: z.t.id, label: `${z.t.name}, ${z.t.from} to ${z.t.to}`, w: side, h: side + 4, tap: () => pick(z.t) }); }); };
      if (why) rest.dark = 1; Q.glide(T, rest, { y: y1 }, 190, outBack).then(() => sfx('paper_land', { pitch: -1 })); T.wait(50).then(() => Q.glide(T, learn, { y: y2 + h2 / 2 }, 190, outBack)).then(() => { sfx('paper_land'); seat(); });
      B.yes('LEARN IT', { on: false, tap: () => { if (now || busy) return; sfx('tap'); [rest, learn].forEach((q, i) => T.wait(i * 40).then(() => T.play(220, (t) => { if (!now) q.k = 1 + 0.02 * Math.sin(t * Math.PI); }))); } }); if (why && none) B.yes((S.leave || 'Tiptoe out').toUpperCase(), { id: 'leave', tap: walk });
    });
  };
  let ripped = null; const edge = () => ripped || (ripped = blot('0,4! 12,1 40,3 80,0 130,2.6 190,.4 240,2.8 300,.2 350,2.4 400,1! 400,14! 0,14!', { rough: 1, seed: 41003 }));

  // ================================================================ what do you bring? Your bed in the morning, seen from the ceiling
  /* What you own lies on the sheet, in the order it came. The rest is still under the quilt, and some of it is alive. A window you can not see throws a
     patch of sun on the bed, and the patch goes wherever you look: in it everything has its colours and the thing itself gets up */
  const COLS = 4, bez = (n) => n.toFixed(1);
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
    nothing: () => [0, 0, 0, 1, 1],
    note: (u) => { const b = burst(u, 3, 1.1); return [0, -0.05 * b, 0.07 * b * Math.sin(u * 13), 1, 1 - 0.05 * b * Math.abs(Math.sin(u * 13))]; },
  };
  const NONE = [0, 0, 0, 1, 1];

  function makeBed(o) {
    const { ids, open, fresh } = o, n = ids.length, rows = Math.ceil(n / COLS), B = { at: o.at, u: 0 }, pic = {}, lumps = [], since = {}, jobs = [], edges = [];
    let w = 0, hh = 0, D = 1, L = null, glow = null, floor = null, base = null, baseOf = '';
    const show = { open: fresh ? open - fresh : open }, sun = { x: 0, y: 0, z: 1, k: o.at < open ? 1 : 0 }, size = ids.map(() => ({ z: 1, v: 0, up: 0 })), motes = Array.from({ length: 13 }, (_, i) => ({ a: i * 2.4, r: 0.15 + 0.75 * ((i * 0.37) % 1), s: 1 + (i % 3) * 0.55, v: 0.3 + (i % 4) * 0.13 }));

    const place = () => { const low = o.low(), tall = hh - low > 430, top = o.head + (tall ? 112 : 82), foot = hh - low - (tall ? 8 : 18), rh = (foot - top) / rows, cw = (w - 28) / COLS, q = rnd(77); L = { top, foot, rh, cw, tall, s: Math.min(cw * 0.94, rh * 0.96, 104) };
      L.cell = ids.map((id, i) => ({ x: 14 + (i % COLS + 0.5) * cw + q.range(-3, 3), y: top + (Math.floor(i / COLS) + 0.5) * rh + q.range(-3, 3), r: q.range(-0.12, 0.12) })); };
    /* All of this is painted while somebody is already looking, one thing a frame, and everything comes in when it is ready: the bed, then the quilt from below, then what lies
       on it, then the sun, then whatever is under there begins to stir. The rough edges of the ink are for the very last */
    const paint = (key, fn, edge) => () => { const c = canvas(w * D, hh * D), g = c.getContext('2d'), keep = BT.Ink.boil; BT.Ink.boil = 0; g.scale(D, D); fn(g); BT.Ink.boil = keep; pic[key] = c; since[key] = B.u; edges.push(...BT.Ink.edgeJobs(c, edge * D)); };
    function build() {
      B.free(); place(); if (o.onPlace) o.onPlace(B.cells()); const c = L.cell[B.at]; sun.x = c.x; sun.y = c.y;
      jobs.push(paint('dim', (g) => paintBed(g, w, hh, L, o.head, false), 0.7), paint('quilt', (g) => patches(g, w, hh, false), 0.5), ...ids.slice(0, open).map((id, i) => () => { const g = canvas(4, 4).getContext('2d'); g.scale(D, D); art(g, id, L.s, true); art(g, id, L.s, null); since[i] = B.u; size[i].z = calm() ? 1 : 1.55; }), paint('sunny', (g) => paintBed(g, w, hh, L, o.head, true), 0.7), ...ids.slice(open).map((id, i) => () => { const q = {}, l = mould(open + i, q); return [...l, () => { lumps[open + i] = Object.assign(q, { lit: null }); q.dim = lump(open + i, pic.quilt); since[open + i] = B.u; }]; }), paint('quiltLit', (g) => patches(g, w, hh, true), 0.5));
    }
    const work = () => { const from = performance.now(); do { const job = jobs.shift() || edges.shift(); if (!job) return; const more = job(); if (Array.isArray(more)) jobs.unshift(...more); } while (performance.now() - from < 4); };
    /* the quilt lies over it, so it is the thing itself, only fatter: its own outline, and the pattern stretched over it. First its shape, in two jobs: how much of every pixel is
       shadow and edge (rim), cloth (body), and the side away from the light (dark) */
    function mould(i, q) {
      const z = L.s * 0.84, S = Math.ceil(z + 92), id = 'kit_' + ids[i], I = BT.Ink, n = S * D, ring = (r, dx = 0, dy = 0) => Array.from({ length: 25 }, (_, k) => { const a = k / 24 * TAU, e = k < 24 ? r : 0; return [(Math.cos(a) * e + dx) * D, (Math.sin(a) * e + dy) * D]; }), less = (A, B) => A.map((a, p) => a * (255 - B[p]) / 255 + 0.5); let puffed = null; q.S = S; q.n = n;
      return [() => {
        const base = canvas(n, n), b = base.getContext('2d'), nil = ids[i] === 'nothing'; b.scale(D, D);
        if (has(id) && !nil) BT.Icons.draw(b, id, S / 2, S / 2, z * 0.94, { solid: C.ink, edge: false }); else { b.fillStyle = C.ink; b.beginPath(); b.ellipse(S / 2, S / 2, z * (nil ? 0.16 : 0.3), z * (nil ? 0.13 : 0.24), 0.3, 0, TAU); b.fill(); }
        /* much too fat, then thinner again: nothing thin is left that could grow hair */
        const two = I.spread(I.spread(I.alphaOf(I.pixels(base)), n, ring(9)), n, ring(8)); drop(base); puffed = less(two, I.spread(two.map((a) => 255 - a), n, ring(10)));
      }, () => { const rim = I.spread(puffed, n, ring(5.4)); q.body = I.spread(puffed, n, ring(3)); q.dark = less(rim, I.spread(puffed, n, ring(3.5, -7.5, -9), true)); q.rim = I.spread(rim, n, [[3 * D, 5 * D], [1.4 * D, 2.4 * D], [0, 0]]); }];
    }
    /* then a picture of it in one light. src: the quilt, or nothing if the sun is inside */
    function lump(i, src) {
      const c = L.cell[i], { S, n, rim, body, dark } = lumps[i], I = BT.Ink, out = canvas(n, n), g = out.getContext('2d'), k = 1.24, ink = I.code(C.ink), R = ink & 255, G = ink >>> 8 & 255, U = ink >>> 16; if (!src) { g.fillStyle = SUN; g.fillRect(0, 0, n, n); } else g.drawImage(src, (c.x - S / 2 / k) * D, (c.y - S / 2 / k) * D, S / k * D, S / k * D, 0, 0, n, n);
      const P = I.pixels(out);
      for (let p = 0; p < P.length; p++) {
        const v = P[p], d = dark[p] / 255, a = (1 - d) * body[p] * (v >>> 24) / 65025, e = (1 - d - a) * rim[p] / 255, t = d + a + e; if (t < 0.002) { P[p] = 0; continue; }
        const w = a / t, u = 1 - w; P[p] = ((t * 255 + 0.5 | 0) << 24 | ((v >>> 16 & 255) * w + U * u + 0.5 | 0) << 16 | ((v >>> 8 & 255) * w + G * u + 0.5 | 0) << 8 | ((v & 255) * w + R * u + 0.5 | 0)) >>> 0;
      }
      g.putImageData(I.push(P, n, n, 0.8 * D), 0, 0); return out;
    }

    /* down there the quilt hangs over the end of the bed, into the dark */
    const end = (g) => { if (!floor || floor.w !== w) { const q = rnd(31), P = []; for (let i = 0; i <= 13; i++) P.push(`${bez(w / 13 * i * 1.03 - w * 0.015)},${bez(q.range(-4, 5) + (i % 4 ? 0 : -6))}`); floor = blot(P.join(' ') + ` ${w + 12},60! -12,60!`, { seed: 82900, rough: 1.6, step: 5 }); floor.w = w; } g.save(); g.translate(0, hh - 13); floor.fill(g, C.ink); g.restore(); };
    /* where the quilt begins, for a number of open things that need not be whole while it is being pulled away */
    const edgeAt = (x, k) => { const f = (c) => { const full = clamp(k - c, 0, 99), r = Math.floor(full / COLS), part = clamp(full - r * COLS); return L.top - L.rh * 0.06 + (r + part) * L.rh; }, u = clamp((x - 14) / L.cw - 0.5, 0, COLS - 1), a = Math.floor(u), q = clamp((u - a - 0.5) / 0.62 + 0.5), s = q * q * (3 - 2 * q); return lerp(f(a), f(Math.min(COLS - 1, a + 1)), s) + noise1(x * 0.024, 91) * 6 + 3; };
    const under = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(w + 20, hh + 20); g.lineTo(-20, hh + 20); g.closePath(); };
    /* the hem: the lining turned over, with the shadow it throws on the sheet */
    function hem(g, P, lit) {
      const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), band = (a, b, col) => { g.fillStyle = col; g.beginPath(); P.forEach((p, i) => { const k = a(i); g.lineTo(p[0] + N[i][0] * k, p[1] + N[i][1] * k); }); for (let i = n - 1; i >= 0; i--) { const k = b(i); g.lineTo(P[i][0] + N[i][0] * k, P[i][1] + N[i][1] * k); } g.closePath(); g.fill(); };
      const wob = (i, s) => noise1(i * 0.55, s + BT.Ink.boil) * 1.1; band((i) => -5.5 - wob(i, 3), (i) => 17 + wob(i, 8), C.ink); band((i) => -1.6 + wob(i, 5) * 0.6, (i) => 12.6 + wob(i, 9) * 0.8, lit ? WHITE : BONE);
      for (let i = 3; i < n - 1; i += 3) { const p = P[i], m = N[i]; g.fillStyle = C.ink; g.beginPath(); g.moveTo(p[0] + m[0] * 5, p[1] + m[1] * 5); g.lineTo(p[0] + m[0] * 13 + 2, p[1] + m[1] * 13); g.lineTo(p[0] + m[0] * 13 - 1.4, p[1] + m[1] * 13); g.fill(); }
    }
    /* four panes of a window, fallen over */
    function panes(g, x, y, z) { const a = z * 0.5, gap = z * 0.055, k = -0.3, q = (x0, y0, x1, y1) => { g.moveTo(x + x0 + y0 * k, y + y0); g.lineTo(x + x1 + y0 * k, y + y0 + (x1 - x0) * 0.06); g.lineTo(x + x1 + y1 * k, y + y1 + (x1 - x0) * 0.06); g.lineTo(x + x0 + y1 * k, y + y1); g.closePath(); }; g.beginPath(); q(-a, -a, -gap, -gap); q(gap, -a, a, -gap); q(-a, gap, -gap, a); q(gap, gap, a, a); }

    /* one thing. lit: null for its shadow. up: 0 lies there .. 1 held up into the light */
    function thing(g, i, u, lit, up) {
      const id = ids[i], c = L.cell[i], m = calm() ? NONE : (LIFE[id] || LIFE.backpack)(u + i * 1.31), k = 0.3 + 0.7 * up, z = L.s * (1 + 0.2 * up + (size[i].z - 1)), y = c.y - up * L.s * 0.1;
      g.save(); g.translate(c.x + m[0] * k * z, y + m[1] * k * z + z * 0.42); g.rotate(c.r * (1 - up) + m[2] * k); g.scale(1 + (m[3] - 1) * k, 1 + (m[4] - 1) * k); g.translate(0, -z * 0.42); art(g, id, z, lit); g.restore();
    }
    function art(g, id, z, lit) { const k = 'kit_' + id; if (lit === null) { if (has(k)) BT.Icons.draw(g, k, 0, 0, z * 0.86, { solid: C.ink }); return; } if (has(k)) BT.Icons.draw(g, k, 0, 0, z * 0.86, { palette: 'color' }); else BT.Type.text(g, ((R.KITS[id] || {}).name || id).replace(/^(Your|A|Grandpa's|Dad's) /, '')[0].toUpperCase(), 0, 0, Math.round(z * 0.6), BONE, { align: 'center' }); }
    /* the shadow it throws: its own shape in solid ink, to the lower right, further away the higher it is held */
    function shade(g, i, up, u = B.u) { const k = 0.045 + 0.1 * up, z = L.s; g.save(); g.translate(z * k, z * k * 1.25); thing(g, i, u, null, up); g.restore(); }
    /* something under there has turned over */
    function stir(g, i, t, lit) {
      const q = lumps[i], c = L.cell[i]; if (!q) return; if (lit && !q.lit && !q.due && pic.quiltLit) { q.due = true; jobs.unshift(() => { if (lumps[i] === q) q.lit = lump(i, pic.quiltLit); }); } const im = (lit && q.lit) || q.dim, b = calm() ? 0 : burst(t + i * 2.17, 6.4 + i % 3, 0.8) + (q.poke ? clamp(1 - (t - q.poke) / 0.6) : 0), m = LIFE[ids[i]] ? LIFE[ids[i]](t * 1.2 + i) : NONE, k = calm() ? 1 : outBack((t - since[i]) / 0.28);
      g.save(); g.translate(c.x, c.y + L.s * 0.4); g.rotate(c.r + m[2] * b * 0.8 + Math.sin(t * 24) * 0.03 * b); g.scale((1 + 0.05 * b * Math.sin(t * 15)) * k, (1 - 0.05 * b * Math.sin(t * 15)) * k); g.drawImage(im, -q.S / 2, -q.S / 2 - L.s * 0.4, q.S, q.S); g.restore();
    }

    /* the one you are looking at has a flashlight in there. You see how big it is, and what it is doing, and that it is not yours */
    function tent(g, i, t) {
      const q = lumps[i], c = L.cell[i], id = ids[i]; if (!q) return; if (!q.glow) q.glow = lump(i, null); const m = calm() ? NONE : (LIFE[id] || LIFE.backpack)(t * 1.1 + i), k = calm() ? 1 : outBack((t - q.on) / 0.2), dim = !calm() && noise1(t * 5, i) < -0.55, z = L.s * 0.72;
      g.save(); g.translate(c.x, c.y + L.s * 0.4); g.scale(lerp(0.9, 1.16, k), lerp(0.9, 1.16, k)); g.drawImage(q.glow, -q.S / 2, -q.S / 2 - L.s * 0.4, q.S, q.S);
      if (!dim && id !== 'nothing' && has('kit_' + id)) { g.translate(m[0] * z * 0.5, m[1] * z * 0.5 - L.s * 0.4 + z * 0.42); g.rotate(c.r + m[2]); g.scale(m[3], m[4]); g.translate(0, -z * 0.42); art(g, id, z, null); } g.restore();
    }

    /* and now and then one of them has a look at you */
    function peek(g, t) {
      const every = 10.5, k = t % every - 5; if (calm() || show.open < open || k < 0 || k > 2.7) return; const turn = Math.floor(t / every), first = Array.from({ length: COLS }, (_, i) => open + i).filter((i) => i < n && since[i] !== undefined); if (!first.length) return;
      const c = L.cell[first[turn * 7 % first.length]], x = c.x + 9 * Math.sin(turn * 3.1), y = Math.min(L.foot - 8, edgeAt(x, show.open)) - 3, up = Math.min(1, k / 0.2, (2.7 - k) / 0.14), dx = clamp((L.cell[B.at].x - x) / 90, -1, 1) * (k > 1.1 ? 1 : 0), shut = Math.abs(k - 1.05) < 0.07 || Math.abs(k - 2.1) < 0.06, dot = (a, b, r, q, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(a, b, r, q, 0, 0, TAU); g.fill(); };
      g.save(); g.beginPath(); g.rect(x - 40, y - 60, 80, 62); g.clip(); g.translate(x, y + 24 * (1 - up)); dot(0, 0, 21, 23, C.ink); for (const s of [-1, 1]) { dot(s * 7.4, -10, 6, shut ? 0.9 : 6.4, BONE); if (!shut) dot(s * 7.4 + dx * 2.6, -9.4 + (k > 1.1 ? -1.6 : 0.8), 2.7, 3, C.ink); } g.restore();
    }

    B.draw = (g, t, W, H) => {
      const dt = clamp(t - B.u, 0, 0.05); B.u = t; if (W !== w || H !== hh || D !== dpr()) { w = W; hh = H; D = dpr(); build(); } work(); if (!pic.dim) { g.fillStyle = C.ink; g.fillRect(0, 0, w, hh); return; }
      const c = L.cell[B.at], K1 = calm() ? 1 : 1 - Math.exp(-dt * 13), age = (key, secs) => (since[key] === undefined ? 0 : calm() ? 1 : clamp((t - since[key]) / secs)), lies = (i) => since[i] !== undefined;
      sun.x += (c.x - sun.x) * K1; sun.y += (c.y - sun.y) * K1; sun.k += ((B.at < open ? 1 : 0) - sun.k) * K1; sun.z = L.s * 1.86 * outBack(age('sunny', 0.3)) * sun.k; const far = Math.hypot(c.x - sun.x, c.y - sun.y) / L.s, on = clamp(1 - far * 1.6);
      size.forEach((q, i) => { const goal = i === B.at && i < open ? on : 0; q.up = calm() ? goal : q.up + (goal - q.up) * (1 - Math.exp(-dt * 16)); q.v += ((1 - q.z) * 420 - q.v * 22) * dt; q.z += q.v * dt; });
      // the quilt is pulled off what is new, as soon as it lies there
      if (show.open < open && pic.quilt) { if (!B.from) B.from = t + 0.45; const s = clamp((t - B.from) / 0.5); show.open = s >= 1 ? open : open - fresh + fresh * (1 - Math.pow(1 - s, 3)); if (s > 0 && !B.pulled) { B.pulled = true; if (o.onPull) o.onPull(); } if (s >= 1) { for (let i = open - fresh; i < open; i++) { size[i].z = 0.6; size[i].v = 9; } if (o.onNew) o.onNew(); } }
      const up2 = calm() ? 0 : (1 - outBack(age('quilt', 0.36))) * (L.foot - L.top), P = []; for (let x = -8; x <= w + 8; x += 7) P.push([x, Math.min(L.foot - 8, edgeAt(x, show.open)) + up2]); const ready = Math.ceil(show.open - 0.35);
      const near = (i) => Math.abs(L.cell[i].x - sun.x) < sun.z * 0.75 + L.s * 0.6 && Math.abs(L.cell[i].y - sun.y) < sun.z * 0.6 + L.s * 0.6, awake = (i) => { const q = lumps[i]; return q && ((t + i * 2.17) % (6.4 + i % 3) < 0.9 || t - q.poke < 0.7 || t - since[i] < 0.5); };
      /* bed, quilt and whatever is asleep under it only change when the line boils, seven times a second: in between they are one picture */
      const ground = (g, lit, all) => { g.drawImage(lit ? pic.sunny : pic.dim, 0, 0, w, hh); if (show.open >= n || !pic.quilt) return; g.save(); under(g, P); g.clip(); g.drawImage((lit && pic.quiltLit) || pic.quilt, 0, up2, w, hh); for (let i = Math.max(open, ready); i < n; i++) if ((all || !awake(i)) && (!lit || near(i))) stir(g, i, t, lit); g.restore(); hem(g, P, lit); };
      const moving = show.open < open || up2 !== 0 || edges.length || jobs.length, stamp = [BT.Ink.boil, show.open, lumps.map((q, i) => (q && !awake(i) ? 1 : 0)).join('')].join(); if (!base || base.width !== Math.ceil(w * D) || base.height !== Math.ceil(hh * D)) { drop(base); base = canvas(w * D, hh * D); baseOf = ''; }
      if (moving || baseOf !== stamp) { baseOf = stamp; const q = base.getContext('2d'); q.setTransform(D, 0, 0, D, 0, 0); ground(q, false); } g.drawImage(base, 0, 0, w, hh);
      const lying = (lit) => { for (let i = 0; i < Math.min(open, ready); i++) if (i !== B.at && lies(i) && (!lit || near(i))) { shade(g, i, 0); thing(g, i, t, lit, 0); } };
      const restless = lumps.map((q, i) => (q && i >= ready && awake(i) ? i : -1)).filter((i) => i >= 0); peek(g, t); lying(false); if (restless.length) { g.save(); under(g, P); g.clip(); restless.forEach((i) => stir(g, i, t, false)); g.restore(); }
      /* the lit picture is put together on a sheet of its own and laid through the window in one piece: painted in layers through a clip, every edge would show a hairline of what lies under it */
      if (pic.sunny && sun.z > 4) {
        const z = Math.ceil(L.s * 3), X = Math.round(sun.x - z / 2), Y = Math.round(sun.y - z / 2), real = g; if (!glow || glow.width !== Math.ceil(z * D)) { drop(glow); glow = canvas(z * D, z * D); } g = glow.getContext('2d'); g.setTransform(D, 0, 0, D, -X * D, -Y * D); ground(g, true, true); lying(true); g = real;
        g.save(); panes(g, sun.x, sun.y, sun.z); g.clip(); g.drawImage(glow, X, Y, z, z); if (!calm()) { g.fillStyle = SUN; motes.forEach((m) => { const a = m.a + t * m.v * 0.5, x = sun.x + Math.cos(a) * m.r * sun.z * 0.6 + Math.sin(t * m.v + m.a) * 5, y = sun.y + Math.sin(a * 0.7 + t * 0.12) * m.r * sun.z * 0.55; g.beginPath(); g.arc(x, y, m.s * 0.8, 0, TAU); g.fill(); }); } g.restore();
      }
      if (B.at >= open) { if (B.lit !== B.at && lumps[B.at]) lumps[B.at].on = t; tent(g, B.at, t); } B.lit = B.at;
      if (B.gone) { const k = clamp((t - B.gone) / 0.4), e = 1 - Math.pow(1 - k, 3), z = 1 + e * 1.5; g.save(); g.translate(lerp(0, w / 2 - c.x, e), lerp(0, hh * 0.4 - c.y, e) + Math.max(0, k - 0.6) * hh * 1.6); g.translate(c.x, c.y); g.scale(z, z); g.translate(-c.x, -c.y); shade(g, B.at, 1); thing(g, B.at, t, true, 1); g.restore(); }
      else if (B.at < open && B.at < ready && lies(B.at)) { shade(g, B.at, size[B.at].up); thing(g, B.at, t, true, size[B.at].up); }
      end(g); clock(g, w - 43, o.head + 20, 24, t);
    };
    B.cells = () => L && L.cell.map((c) => ({ x: c.x, y: c.y, w: L.cw, h: L.rh })); B.poke = (i) => { if (lumps[i]) lumps[i].poke = B.u; else if (size[i]) size[i].v = -5; };
    B.free = () => { jobs.length = edges.length = 0; for (const k in pic) { drop(pic[k]); delete pic[k]; } lumps.forEach((q) => q && drop(q.dim, q.lit, q.glow)); lumps.length = 0; for (const k in since) delete since[k]; drop(glow, base); glow = base = null; };
    B.busy = () => !!(jobs.length || edges.length || B.gone || show.open < open || (L && Math.abs(L.cell[B.at].x - sun.x) + Math.abs(L.cell[B.at].y - sun.y) > 2) || (lumps[B.at] && B.u - lumps[B.at].on < 0.25));
    /* it jumps up at you, and then it is in your pocket */
    B.take = () => { B.gone = B.u; return sleep(calm() ? 0 : 430); };
    B.where = (i) => ({ x: L.cell[i].x, y: L.cell[i].y, s: L.s }); return B;
  }

  /* headboard, pillow, sheet. lit: as it looks where the sun is on it. head: how far down the wall goes */
  function paintBed(g, w, hh, L, head, lit) {
    BT.Ink.seed(82000); const cloth = lit ? BONE : TEAL, W = w, F = BT.Ink.feather, at = (pts) => pts.map(([x, y, c]) => `${bez(x)},${bez(y)}${c ? '!' : ''}`).join(' '), st = (pts, o) => brush(pts.map(([x, y, k]) => `${bez(x)},${bez(y)},${k}`).join(' '), Object.assign({ rough: 0.9, step: 5 }, o)).fill(g, (o && o.c) || C.ink);
    g.fillStyle = C.ink; g.fillRect(0, 0, w, hh); const y0 = head + 40, H = hh - y0;
    // the sheet, tucked in on one side only
    const s = form(at([[9, y0 - 8, 1], [W * 0.5, y0 - 10], [W - 9, y0 - 8, 1], [W - 6, y0 + H * 0.4], [W - 10, y0 + H * 0.75], [W - 7, hh + 40, 1], [7, hh + 40, 1], [11, y0 + H * 0.7], [6, y0 + H * 0.35]]), { w: [2, 6], step: 7, rough: 1 }); s.draw(g, cloth, C.ink);
    const X = (u) => 8 + u * (W - 16), Y = (v) => y0 + v * H;
    s.within(g, () => {
      // the far side has no sun at all, and the ink runs in along the folds
      blot(at([[W - 22, y0 - 20, 1], [W + 20, y0 - 20, 1], [W + 20, hh + 40, 1], [W - 40, hh + 40, 1], [W - 24, Y(0.9)], [W - 34, Y(0.72)], [W - 17, Y(0.5)], [W - 30, Y(0.3)], [W - 18, Y(0.14)]]), { rough: 2, step: 6 }).fill(g, C.ink);
      F(at([[W - 20, y0], [W - 28, Y(0.3)], [W - 16, Y(0.5)], [W - 32, Y(0.72)], [W - 23, Y(0.9)], [W - 34, hh + 20]]), { n: Math.round(H / 8), len: [8, 30], w: 9, dir: Math.PI + 0.16, flat: 1, curve: 0.05 }).fill(g, C.ink);
      // three great folds, where somebody has been fighting with it. Wedges: a sharp back, and a belly that is combed out
      const wedge = (p, back, n = 14) => { blot(at(p.concat(back)), { rough: 1.3, step: 5 }).fill(g, C.ink); F(at(back.slice().reverse()), { n, len: [6, 22], w: 7, flat: 1, dir: Math.PI * 0.42 }).fill(g, C.ink); };
      wedge([[X(-0.02), Y(0.30), 1], [X(0.14), Y(0.315)], [X(0.30), Y(0.285)], [X(0.47), Y(0.31), 1]], [[X(0.28), Y(0.315)], [X(0.13), Y(0.36)], [X(-0.02), Y(0.365), 1]]);
      wedge([[X(1.02), Y(0.60), 1], [X(0.82), Y(0.575)], [X(0.66), Y(0.6)], [X(0.52), Y(0.575), 1]], [[X(0.68), Y(0.625)], [X(0.84), Y(0.625)], [X(1.02), Y(0.665), 1]]);
      wedge([[X(-0.02), Y(0.80), 1], [X(0.12), Y(0.825)], [X(0.26), Y(0.80)], [X(0.38), Y(0.83), 1]], [[X(0.24), Y(0.835)], [X(0.11), Y(0.875)], [X(-0.02), Y(0.87), 1]]);
      for (const f of [[[0.55, 0.05, 0.7], [0.68, 0.1, 6], [0.83, 0.085, 0.8]], [[0.04, 0.12, 0.8], [0.1, 0.16, 6], [0.2, 0.17, 0.7]], [[0.5, 0.44, 0.7], [0.6, 0.41, 5], [0.72, 0.43, 0.7]], [[0.03, 0.55, 0.8], [0.12, 0.525, 6], [0.27, 0.55, 0.7]], [[0.36, 0.67, 0.7], [0.46, 0.7, 5], [0.57, 0.68, 0.7]], [[0.56, 0.93, 0.7], [0.66, 0.9, 7], [0.8, 0.94, 0.8]], [[0.3, 0.53, 0.6], [0.36, 0.5, 3], [0.41, 0.52, 0.6]], [[0.74, 0.2, 0.6], [0.8, 0.23, 4], [0.88, 0.21, 0.7]]]) st(f.map(([u, v, k]) => [X(u), Y(v), k]));
      // the light finds the backs of the folds
      for (const f of [[[0.02, 0.275, 0.5], [0.15, 0.29, 2.6], [0.29, 0.262, 0.5]], [[0.56, 0.555, 0.5], [0.68, 0.573, 2.6], [0.82, 0.55, 0.5]], [[0.02, 0.775, 0.5], [0.13, 0.8, 2.6], [0.25, 0.778, 0.5]]]) st(f.map(([u, v, k]) => [X(u), Y(v), k]), { c: lit ? SUN : BONE });
    });
    // the headboard: a plank between two posts, and room to write on it
    const plank = form(at([[13, head + 15, 1], [W * 0.26, head + 4], [W * 0.5, head], [W * 0.74, head + 4], [W - 13, head + 15, 1], [W - 14, head + 46, 1], [W * 0.5, head + 37], [14, head + 46, 1]]), { w: [2, 7], step: 6, rough: 0.8 }); plank.draw(g, lit ? SUN : HOT, C.ink);
    plank.within(g, () => { blot(at([[W * 0.8, head - 10, 1], [W + 10, head - 10, 1], [W + 10, head + 60, 1], [W * 0.74, head + 60, 1], [W * 0.79, head + 30], [W * 0.765, head + 16]]), { rough: 1.4 }).fill(g, C.ink); F(at([[W * 0.79, head], [W * 0.768, head + 16], [W * 0.79, head + 30], [W * 0.75, head + 44]]), { n: 8, len: [8, 26], w: 7, dir: Math.PI, flat: 1 }).fill(g, C.ink); st([[20, head + 38, 0.6], [W * 0.24, head + 32, 2.6], [W * 0.5, head + 31, 0.6]]); });
    for (const x of [9, W - 9]) { form(at([[x - 7, head + 12, 1], [x + 7, head + 12, 1], [x + 8, head + 66, 1], [x - 8, head + 66, 1]]), { w: [1.6, 5], step: 4 }).draw(g, x < 20 ? (lit ? SUN : HOT) : C.ink, C.ink); form(at([[x, head - 9], [x + 10, head - 1], [x + 8, head + 10], [x, head + 14], [x - 8, head + 10], [x - 10, head - 1]]), { w: [1.6, 5], step: 3 }).draw(g, lit ? BONE : SUN, C.ink); }
    // the pillow: a head was here until a minute ago
    const k = L.tall ? 1 : 0.78, px = W * 0.39, py = head + (L.tall ? 74 : 60), a = W * 0.3, f = form(at([[px - a, py - 30 * k, 1], [px - a * 0.8, py - 27 * k], [px - a * 0.45, py - 35 * k], [px, py - 37 * k], [px + a * 0.45, py - 36 * k], [px + a * 0.82, py - 28 * k], [px + a * 1.02, py - 32 * k, 1], [px + a * 0.95, py - 12 * k], [px + a * 0.95, py + 13 * k], [px + a * 1.03, py + 33 * k, 1], [px + a * 0.8, py + 29 * k], [px + a * 0.4, py + 37 * k], [px, py + 36 * k], [px - a * 0.45, py + 38 * k], [px - a * 0.8, py + 29 * k], [px - a * 1.02, py + 34 * k, 1], [px - a * 0.94, py + 12 * k], [px - a * 0.95, py - 12 * k]]), { w: [2, 8], step: 4, rough: 0.6 });
    blot(at([[px - a * 0.9, py + 24 * k], [px, py + 38 * k], [px + a, py + 26 * k], [px + a * 1.17, py + 6 * k], [px + a * 1.14, py + 42 * k], [px, py + 48 * k], [px - a * 0.8, py + 44 * k]]), { rough: 1.2 }).fill(g, C.ink); f.draw(g, lit ? WHITE : BONE, C.ink);
    f.within(g, () => {
      const hollow = [[px - 52, py + 4], [px - 40, py - 14], [px - 6, py - 21], [px + 30, py - 17], [px + 49, py - 3]]; blot(at(hollow.concat([[px + 32, py - 6], [px, py - 10], [px - 30, py - 4]])), { rough: 1.2, step: 4 }).fill(g, C.ink); F(at([[px - 46, py - 1], [px - 26, py - 6], [px, py - 11], [px + 26, py - 8], [px + 44, py - 3]]), { n: 17, len: [5, 17], w: 6, dir: Math.PI * 0.42, flat: 1 }).fill(g, C.ink);
      st([[px - 30, py + 20, 0.6], [px + 2, py + 24, 3], [px + 36, py + 17, 0.6]]); for (const [x, y, x1, y1, thick] of [[-a, -30 * k, -a * 0.6, -11 * k, 6], [-a, 32 * k, -a * 0.58, 13 * k, 7], [a, -31 * k, a * 0.64, -13 * k, 6], [a, 32 * k, a * 0.6, 14 * k, 9], [-a * 0.96, 2, -a * 0.7, 3, 3], [a * 0.3, 38 * k, a * 0.38, 23 * k, 4], [-a * 0.3, -38 * k, -a * 0.36, -27 * k, 4]]) st([[px + x, py + y, thick], [px + x1, py + y1, 0.5]], { step: 3 });
      blot(at([[px + 22, py + 6], [px + 32, py + 2], [px + 44, py + 6], [px + 47, py + 14], [px + 36, py + 18], [px + 24, py + 14]]), { step: 3 }).fill(g, TEAL); st([[px + 27, py + 8, 0.6], [px + 31, py + 5.6, 2.2], [px + 36, py + 6, 0.6]], { c: WHITE, step: 2 }); for (const h of [[[px - 20, py + 12, 0.6], [px - 10, py + 5, 1.5], [px + 2, py + 12, 0.6]], [[px - 6, py + 2, 0.6], [px + 4, py + 9, 1.4], [px + 12, py + 6, 0.5]]]) st(h, { step: 2, rough: 0.3 });
      blot(at([[px + a * 1.2, py - 40, 1], [px + a * 1.2, py + 40, 1], [px + a * 0.72, py + 40, 1], [px + a * 0.86, py + 12], [px + a * 0.8, py - 10], [px + a * 0.93, py - 40, 1]]), { rough: 1.2 }).fill(g, C.ink);
    }); void L;
  }

  /* somebody's grandmother has seen you play: noughts and crosses, all the way down */
  function patches(g, w, hh, lit) {
    BT.Ink.seed(83000); const S = 39, cols = Math.ceil(w / S) + 2, rows = Math.ceil(hh / S) + 2, X = (c, r) => -14 + c * S + noise1(c * 3.1 + r * 1.7, 4) * 2.6, Y = (c, r) => -8 + r * S + noise1(c * 2.3 + r * 2.9, 5) * 2.6;
    g.fillStyle = C.ink; g.fillRect(0, 0, w, hh);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = (c + r) % 2, odd = (c * 3 + r * 5) % 11 === 0, tone = k ? HOT : odd ? SUN : lit ? BONE : TEAL, i = 1.1, mark = k ? (h1(c, r) > 0.1 ? 'o' : h1(c, r) > -0.6 ? 'x' : '') : odd ? 'x' : '';
      form(`${bez(X(c, r) + i)},${bez(Y(c, r) + i)}! ${bez(X(c + 1, r) - i)},${bez(Y(c + 1, r) + i)}! ${bez(X(c + 1, r + 1) - i)},${bez(Y(c + 1, r + 1) - i)}! ${bez(X(c, r + 1) + i)},${bez(Y(c, r + 1) - i)}!`, { w: [0.7, 2.2], step: 8, rough: 0.6 }).draw(g, tone, C.ink);
      const cx = (X(c, r) + X(c + 1, r + 1)) / 2, cy = (Y(c, r) + Y(c + 1, r + 1)) / 2, ink = k ? BONE : C.ink;
      if (mark === 'x') { brush(`${cx - 9},${cy - 9},4.4 ${cx},${cy},6.4 ${cx + 9},${cy + 10},4.4`, { step: 4 }).fill(g, ink); brush(`${cx + 9},${cy - 9},4.4 ${cx},${cy},6.4 ${cx - 9},${cy + 9},4.4`, { step: 4 }).fill(g, ink); }
      if (mark === 'o') { const p = []; for (let a = 0; a <= 9; a++) p.push(`${bez(cx + Math.cos(a / 9 * TAU + 0.4) * 9.4)},${bez(cy + Math.sin(a / 9 * TAU + 0.4) * 9)},${4.4 + (a % 3)}`); brush(p.join(' '), { step: 4 }).fill(g, ink); }
      if (!k && !odd) { g.fillStyle = C.ink; for (let a = 0; a < 4; a++) { const u = a / 4 * S + 6; g.fillRect(X(c, r) + u, Y(c, r) + 6, 4.6, 1.5); g.fillRect(X(c, r) + u, Y(c, r + 1) - 7.4, 4.6, 1.5); } }
    }
  }
  const h1 = (a, b) => noise1(a * 5.37 + b * 11.9, 17) * 1.4;

  /* 7:41. It has been trying */
  function clock(g, x, y, r, t) {
    const ring = calm() ? 0 : burst(t + 5, 8.5, 0.9), tick = t % 1 < 0.08 ? 1 : 0;
    g.save(); g.translate(x + ring * Math.sin(t * 90) * 1.8, y + tick * 0.7); g.rotate(-0.1 + ring * Math.sin(t * 80) * 0.09);
    const dot = (x, y, a, b, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fill(); }, ln = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    ln(-r * 0.62, r * 0.7, -r * 0.88, r * 1.16, 6, C.ink); ln(r * 0.62, r * 0.7, r * 0.88, r * 1.16, 6, C.ink); for (const s of [-1, 1]) { dot(s * r * 0.62, -r * 0.94, r * 0.47, r * 0.36, C.ink, s * 0.5); dot(s * r * 0.62 - 0.8, -r * 0.95 - 0.8, r * 0.34, r * 0.24, SUN, s * 0.5); } ln(0, -r, ring * Math.sin(t * 70) * 5, -r * 1.42, 3.4, C.ink);
    dot(1.4, 2, r + 4.4, r + 4.2, C.ink); dot(0, 0, r + 1, r + 1, HOT); dot(0.8, 0.8, r * 0.82, r * 0.82, C.ink); dot(0, 0, r * 0.74, r * 0.74, lerpLit(t)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, k = i % 3 ? 0.62 : 0.55; ln(Math.cos(a) * r * k, Math.sin(a) * r * k, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, 1.4, C.ink); }
    const hand = (a, l, w, c) => ln(0, 0, Math.cos(a) * l, Math.sin(a) * l, w, c); hand((7 + 41 / 60) / 12 * TAU - TAU / 4, r * 0.38, 3.4, C.ink); hand(41 / 60 * TAU - TAU / 4, r * 0.56, 2.6, C.ink); hand((Math.floor(t) + (tick ? 0.5 : 0)) / 60 * TAU - TAU / 4, r * 0.6, 1.2, C.red); dot(0, 0, 2.4, 2.4, C.ink);
    if (ring > 0.2) for (const s of [-1, 1]) for (const k of [0, 1]) ln(s * r * (1.25 + k * 0.1), -r * (1.1 - k * 0.5), s * r * (1.5 + k * 0.12), -r * (1.32 - k * 0.6), 2.6, BONE);
    g.restore();
  }
  const lerpLit = () => WHITE;
  /* what you say when you take it */
  const TAKE = { backpack: 'Take it', grandpa: 'Borrow it', frog: 'Pocket it', cast: 'Put it on', brother: 'Take him along', toolbox: 'Carry it', halloween: 'Take all of it', cold: 'Go anyway', twin: 'Go together', shoebox: 'Do not look', nothing: 'Just go', note: 'Pocket it' }, ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  /* what you can tell about it from the outside */
  const HINT = { grandpa: ['Something drips', 'It is blue. The pillow is next.'], frog: ['Something hops', 'The sheet is wet. It was not you.'], cast: ['Something itches', 'It is as hard as a rock. It knows your name.'], brother: ['Something giggles', 'It has drawn an X on your leg.'], toolbox: ['Something clanks', 'It weighs more than the bed.'], halloween: ['Something crackles', 'It smells like October.'],
    cold: ['Something sneezes', 'The quilt has moved away a little.'], twin: ['Something whispers', 'Something else answers.'], shoebox: ['Something scratches', 'It has found the air holes.'], nothing: ['Nothing is there', 'You have looked twice. Still there.'], note: ['Something rustles', 'It is folded eight times.'] };
  UI.bring = ({ meta } = {}) => {
    const m = meta || UI.meta.get(), KITS = R.KITS, B0 = W.bring || {}, all = UI.meta.line ? UI.meta.line(m) : Object.keys(KITS), isOpen = (id) => !!UI.meta.has(id, m), mine = all.filter(isOpen), seen = m.shown || [];
    /* in the order they came, and behind them what is still under the quilt. A new one is the last of the open ones */
    const news = mine.filter((id) => id !== all[0] && !seen.includes(id)), ids = mine.filter((id) => !news.includes(id)).concat(news, all.filter((id) => !isOpen(id))), open = mine.length, last = m.last || {}, title = B0.title || 'What do you bring?';
    if (!meta && news.length) UI.meta.set({ shown: seen.concat(news) });
    return ask({ full: true, label: title, cls: 'room bring', back: null }, (p, done) => {
      let at = news.length ? open - 1 : Math.max(0, isOpen(last.kit) ? ids.indexOf(last.kit) : 0), honors = Math.min(m.honors || 0, last.honors || 0), busy = false, back = false; const most = Math.min(8, m.honors || 0), tall = view().H > 760, head = tall ? 64 : 54;
      const card = h('div.tell'), keys = h('div.onbed', { role: 'listbox', 'aria-label': title });
      const B = makeBed({ ids, open, fresh: calm() ? 0 : news.length, at, head, low: () => card.offsetHeight - 8, onPlace: (c) => [...keys.children].forEach((q, i) => Object.assign(q.style, { left: c[i].x - c[i].w / 2 + 'px', top: c[i].y - c[i].h / 2 + 'px', width: c[i].w + 'px', height: c[i].h + 'px' })), onPull: () => sfx('quilt'), onNew: () => { sfx('unlock'); stampNew(); setTimeout(() => { p.classList.remove('waiting'); card.classList.add('lands'); sfx('paper_land', { pitch: 1 }); }, 260); } });
      const pic = pane((g, t, w, hh) => B.draw(g, t, w, hh), () => B.busy()), box = h('div.stagebox.bedbox', pic, keys, card), go = button('Take it', () => take(), { cls: 'huge', seed: 'bring', first: true, sound: 'none' }); go.dataset.id = 'ok'; pic.free = () => B.free();
      const top = h('div.bringhead', h('button.x', { 'aria-label': 'Back', 'data-id': 'leave', onclick: () => { sfx('tap'); done(null); } }, K.sign('back', 28)), h('div.ttl', K.word(title, { size: tall ? 38 : 34, color: C.accent, max: view().W - 74, tag: 'h2' })), h('p.carved', { style: `top:${head + 6}px` }, B0.sub || 'It is 7:41. The bus left at 7:40.'));
      ids.forEach((id, i) => keys.append(h('button.on', { role: 'option', 'data-id': id, 'aria-label': i < open ? `${KITS[id].name}. ${say(KITS[id], 'text')}` : 'Something under the quilt', onclick: () => pick(i) })));
      const begun = {}, usual = start(all[0], 0), wait2 = h('p.hint', 'not yet');
      /* what a day begins with, asked of the rules and not of the table: that way it is always true */
      function start(id, n) { const key = id + n, k = KITS[id]; return begun[key] || (begun[key] = first(k, id, n)); }
      function first(k, id, n) { try { const r = R.newRun({ seed: 1, kit: id, honors: n }); if (r && r.kit === id && r.heartsMax) return { hearts: r.hearts, candy: r.candy, slots: r.slots }; } catch (e) { /* not written yet */ } return { hearts: k.hearts || 30, candy: k.candy === undefined ? 10 : k.candy, slots: k.slots || 5 }; }
      const num = (pic, v, was, unit) => h('span.num' + (v > was ? '.up' : v < was ? '.down' : ''), pic, h('b', String(v)), unit ? h('span', unit) : null);
      function tellIt() {
        const id = ids[at], k = KITS[id], ok = at < open; go.hidden = !ok; wait2.hidden = ok; go.querySelector('.t').textContent = TAKE[id] || B0.go || 'Take it'; [...keys.children].forEach((b, i) => b.setAttribute('aria-selected', i === at));
        const sewn = ok && UI.patch && m.patches ? UI.patch(m.patches[id], 34) : null; if (sewn) sewn.classList.add('sewn');
        if (ok && back) card.replaceChildren(name(k), h('p.tx.back', say(k, 'flavor') || k.flavor || ''));
        else if (ok) { const v = start(id, honors); card.replaceChildren(name(k), h('p.tx', { html: plain(say(k, 'text')) }), tall && k.flavor ? h('p.fl', say(k, 'flavor')) : '', h('div.nums', num(heart(22), v.hearts, usual.hearts), num(K.candy(19), v.candy, usual.candy), v.slots !== usual.slots ? num(still(19, 19, 'sketch', slotPic), v.slots, usual.slots, 'slots') : null, sewn)); }
        else { const owed = (m.owed || []).includes(id); const q = HINT[id] || ['Under the quilt', '']; card.replaceChildren(h('span.nm', q[0]), h('p.fl', q[1]), owed ? h('p.tx', `Earned. One comes out after every day. ${(m.owed.indexOf(id) ? ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][m.owed.indexOf(id)] + ' before it.' : 'This one is next.')}`) : h('p.tx.how', h('i', 'To get it out: '), h('span', { html: plain(say(k, 'how') || ((R.FEATS || {})[k.unlock] || {}).text || B0.locked || 'Finish a day, however it ends.') }))); }
        K.gloss(card.querySelector('.tx')); paper(card, 'corner', { seed: 'bring' + (at % 4), from: [1, 2, 4, 1][at % 4], curl: false, line: tall ? 38 : 36, gap: tall ? 24 : 20 }); UI.live(card.textContent);
      }
      /* the same thing once more: there is something written on the back */
      function pick(i) { if (busy || i < 0 || i >= ids.length) return; const same = i === at; back = same && i < open && !back; at = B.at = i; B.poke(i); sfx(i >= open ? 'rustle' : same ? 'paper_turn' : 'kit_' + ids[i], { vol: 0.8 }); if (same && i >= open) return; tellIt(); if (!calm()) { card.classList.remove('turn'); void card.offsetWidth; card.classList.add('turn'); } }
      /* a thumb that goes sideways goes to the next thing */
      let x0 = null, x1 = 0, y0 = 0, slid = false; p.addEventListener('pointerdown', (e) => { if (e.target.closest('.foot,.slip3,.x')) return; x0 = x1 = e.clientX; y0 = e.clientY; slid = false; });
      p.addEventListener('pointermove', (e) => { if (x0 === null) return; const d = e.clientX - x1; if (Math.abs(d) > 46 && Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0) * 0.8) { x1 = e.clientX; slid = true; pick(at + (d < 0 ? 1 : -1)); } });
      const up = () => { x0 = null; if (slid) setTimeout(() => { slid = false; }, 60); }; p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up); p.addEventListener('click', (e) => { if (slid) { e.stopPropagation(); e.preventDefault(); } }, true);
      function stampNew() { const c = B.where(open - 1), s = K.stamp('New', { box: true, size: 18 }); s.classList.add('newkit'); Object.assign(s.style, { left: Math.min(c.x + c.s * 0.16, view().W - 66) + 'px', top: c.y - c.s * 0.86 + 'px' }); box.append(s); sfx('stamp'); buzz(18); }
      /* honors: a slip with a stamp on it. Every tap stamps it once more, and after the last one it is blank again */
      function stampSlip() {
        const st = h('span.st'), tx = h('span.tx'), sg = h('span.sg'), el = h('button.slip3', { 'data-id': 'more', onclick: () => set(honors >= most ? 0 : honors + 1) }, st, tx, sg);
        const set = (v, quiet) => {
          honors = v; const N = ROMAN[v], H = R.HONORS[v - 1]; st.replaceChildren(v ? K.stamp(N, { size: N.length > 3 ? 17 : N.length > 1 ? 21 : 24, label: 'Honors ' + N }) : h('i.st0')); tx.innerHTML = v ? (v > 1 ? '<b>Also:</b> ' : '') + plain(say(H, 'text') || H.text) : `<b>${esc(B0.honors || 'Honors')}.</b> ${esc(B0.none || 'A normal day. Allegedly.')}`; sg.replaceChildren(K.sign(v >= most ? 'roll' : 'more', 22, C.ink));
          el.setAttribute('aria-label', `${v ? 'Honors ' + N : 'No honors'}. ${tx.textContent}`); if (quiet) return; sfx('stamp'); buzz(10); st.classList.remove('hit2'); void st.offsetWidth; st.classList.add('hit2'); tellIt();
        };
        set(honors, true); return paper(el, 'index', { seed: 'honors', curl: false, line: 999 });
      }
      async function take() { const id = ids[at]; if (busy || at >= open) return; busy = true; sfx('kit_' + id); sfx('card_pick', { vol: 0.6 }); buzz(14); if (!meta) UI.meta.set({ last: { kit: id, honors } }); go.classList.add('went'); await B.take(); done({ kit: id, honors }); }
      if (news.length && !calm()) p.classList.add('waiting'); p.append(box, top, most ? stampSlip() : '', h('div.foot', go, wait2)); tellIt();
    });
  };
  /* 'A Shoebox. Something Is in It': the first half is its name, the second half somebody has added */
  const name = (k) => { const [a, b] = k.name.split('. '); return h('span.nm', a, b ? h('i.added', b.replace(/ [A-Z](?=[a-z])/g, (c) => c.toLowerCase())) : null); };
  const slotPic = (g) => { g.translate(9.5, 9.5); form('-7,-7! 7,-7.6! 7.6,7! -7.4,7.4!', { w: [1, 2.4], seed: 81300, step: 2 }).draw(g, C.paper, C.ink); };

  /* while somebody looks at the title: ink what lies on the bed, one thing at a time and never under a thumb. Each takes a moment, and twelve of them are a yawn */
  UI.bring.ahead = () => {
    const m = UI.meta.get(), D = dpr(), z = Math.min((view().W - 28) / COLS * 0.94, 104) * 0.86 * D, all = Object.keys(R.KITS).filter((id) => has('kit_' + id)), ink = (o) => (id) => () => BT.Icons.warm(['kit_' + id], z, o), jobs = all.filter((id) => UI.meta.has(id, m)).map(ink({ palette: 'color' })).concat(all.map(ink({ solid: C.ink })));
    const next = () => { if (!BT.Cine.title.up || document.querySelector('#ui .bring')) return; if (performance.now() - touched > 700) jobs.shift()(); if (jobs.length) setTimeout(next, 320); }; next();
  };
  let touched = 0, titled = 0; window.addEventListener('pointerdown', () => { touched = performance.now(); }, true);
  setInterval(() => { titled = BT.Cine.title.up ? titled + 1 : 0; if (titled === 2 && UI.choices && UI.choices()) try { UI.bring.ahead(); } catch (e) { console.error('the bed, ahead', e); } }, 700);

  /* while somebody looks at the map: ask for the room behind the door they are looking at */
  UI.event.ahead = (run, node) => { let id = null; try { const c = JSON.parse(JSON.stringify(run)); R.walk(c, node); id = c.event && c.event.id; } catch (e) { /* not a door one can go through */ } ahead(id); };
  UI.study.ahead = () => ahead('study');
  BT.Rooms = { pane, paper, toss, pocket, aloft, photograph, heart, glyph, makeBed, eyelids };        // for the preview
})(window.BT = window.BT || {});

/* TIC TAC GO: BT.Stage, one canvas and the four coordinate spaces drawn on it.
   The game is a phone held upright, or it lies across: on a computer, and on a phone as soon as somebody turns it (across). Then they sit on one side and the page lies beside them.

   screen  CSS pixels, 0,0 top left of the stage
   scene   the opponent and their world. 0,0 is the middle of the desk's far edge, y up is negative.
           The hero lives in x -210..210, y -372..0. Art must cover x -400..400, y -440..80.
   page    the paper on the desk. 0,0 is its middle, it is 400 wide and view.pageH tall. The squares on it are laid out on the glass (view.grid, x0, y0), because every phone has another size of them.

   How fine the picture is depends on the phone. Stage.fine(level) changes the number of pixels and nothing else: every stored
   picture is stretched until somebody has had time to paint it again. Stage.governor decides when, src/game.js carries it out. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { clamp, noise1, canvas, drop } = Ink;
  const FAST = 16;                                    // ms: a glass that shows 120 pictures a second gets every second one. Nobody sees it here, and the battery lasts
  const MAX_DPR = 2, MAX_AREA = 2.6e6, TILT = 0;      // a tablet at full density would need 17 MB for every layer, and there are twenty

  /* What is given up, in this order. Pixels first: at arm's length the first step is hard to see, the last one is not. Then the spray
     of loose drops is thinned, and the room and whoever sits in it are drawn on twos, the way cartoons are, while the page, the
     letters and the numbers stay on ones. Last of all everything runs at an even half rate, which looks better than an uneven
     whole one. The boiling line, the acting and the score are never switched off */
  const LEVELS = [{ fine: 1 }, { fine: 0.8 }, { fine: 0.65 }, { fine: 0.5 }, { fine: 0.5, spray: 0.5, twos: true }, { fine: 0.5, spray: 0.4, twos: false, half: true }], FILM = 2;

  let cv, g, view, raf = 0, last = 0, shakeAmt = 0, onSize = [], onTurn = [], level = 0, epoch = 0, lefty = false, wiped = false;
  let sore = 0, healed = -1e9, row = 0, dark = 0, watch = null, check = null;      // every canvas has come back empty (hurt, lost). dark: since when there has been no glass to paint on

  /* pixels per CSS pixel. A display with single density has little to give away */
  function density(W, H) {
    const full = Math.min(MAX_DPR, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(MAX_AREA / (W * H))));
    return level ? Math.max(Math.min(full, 0.8), full * LEVELS[level].fine) : full;
  }

  function insets() {
    const s = getComputedStyle(document.documentElement);
    const px = (k) => parseFloat(s.getPropertyValue(k)) || 0;
    return { top: px('--safe-top'), bottom: px('--safe-bottom'), left: px('--safe-left'), right: px('--safe-right') };
  }

  /* Pure, so previews and tests can ask for any phone. The page is square and as wide as the glass, whatever lies on it (3x3 to 7x7), and whoever sits there gets a third of what is left:
       top      the bar with their name ends here (the room runs on behind it)      desk     the far edge of the desk: the paper begins      grid, x0, y0   the squares: how wide all of them are, and their upper left corner
       stripY   the panel begins, strip: how high it is, safe area included         tall     a phone with room to spare: the panel is 172 high, otherwise 138
       z        on a tablet everything is drawn so much larger (1 on every phone): the head and the panel work in units of W / z
       pl pr pt pb   the paper: its left and right edge, where it begins and where the panel takes over         pcx, pageY   its middle         hero   [x, y, w, h], the window through which one sees them and their room, cx is its middle
       foot     where one's view of them ends: at the desk, and on a phone that lies across a little above it
       side     it lies across (below), short: and it is a phone. Upright both are false */
  let talk = false;      // somebody explains something, and what he says has a place of its own: between him and the squares (note: how high)
  function layout(winW, winH, safe = { top: 0, bottom: 0 }, flip = false) {
    if (sideways(winW, winH)) return across(winW, winH, Object.assign({ left: 0, right: 0 }, safe), flip);
    const H = Math.max(440, winH), wide = winW > H * 0.62 && winW > 480;      // a phone is as wide as it is, however much of its height an address bar or somebody else's page has taken
    const W = Math.round(wide ? Math.min(winW, H * 0.5625) : winW), z = clamp(Math.min(W / 430, H / 860), 1, 1.6), tall = H / z >= 740;
    const note = talk ? Math.round((tall ? 109 : 95) * z) : 0, top = Math.round((tall ? 48 : 42) * z + safe.top), strip = Math.round((tall ? 172 : 138) * z + safe.bottom), above = Math.round((tall ? 24 : 18) * z) + note, below = Math.round(9 * z), stripY = H - strip;
    const room = stripY - top - above - below, grid = Math.round(Math.min(W - 26 * z, note ? Math.max(room - clamp(room * 0.36, 128 * z, 232 * z), Math.min(216 * z, room - 102 * z)) : Math.max(room - clamp(room * 0.34, 146 * z, 232 * z), Math.min(244 * z, room - 102 * z)))), desk = stripY - below - grid - above;      // on a very short phone they give way, down to the eyes, before the squares get too small for a thumb
    const s = Math.max((desk - top + 16) / 372, W / 780), p = (W - 12) / 400;
    return {
      W, H, left: Math.round((winW - W) / 2), wide, tall, z, note, top, strip, stripY, desk, foot: desk, grid, x0: Math.round((W - grid) / 2), y0: desk + above, s, p, pageH: (stripY - desk) / p,
      cx: W / 2, pageY: (stripY + desk) / 2, safe, side: false, short: false, flip: false, pl: 0, pr: W, pt: desk, pb: stripY, pcx: W / 2, hero: [0, 0, W, desk + 40], scale: 1,
      l: -W / 2 / s, r: W / 2 / s, t: (top - desk) / s, b: (H - desk) / s,   // visible scene rect
      dpr: density(W, H),
    };
  }

  /* A keyboard that slides up under somebody who is typing does not turn a phone: no phone is this wide while it is held upright */
  const sideways = (w, h) => w >= 540 && w > h * 1.25;
  /* Across. Everything is worked out in units of z, so that a computer of any size and any phone get the same picture, only larger or smaller:
       with room (a computer, a tablet)   the bar with their name along the top, them on the left, the page on the right, the panel along the bottom: hearts and knickknacks under them, INK, PRESS, HOLD and GO! under the page
       short (a phone held sideways)      the page is as high as the glass, because the squares have to be large enough for a thumb. They sit on the left with their bar and what you carry, the buttons stand in a column on the right, GO! in the corner under the thumb
     flip: the thumb is on the other side, and so is everything else. src/ui/hud.js (place) lays out the panel in the same units */
  function across(winW, winH, safe, flip) {
    const short = winH < 600, H = winH, W = Math.round(Math.min(winW, H * (short ? 3 : 2.2))), out = Math.round((winW - W) / 2), sl = Math.max(0, safe.left - out), sr = Math.max(0, safe.right - out), st = safe.top, sb = safe.bottom;      // out: wider than anybody's desk. The rest stays black
    const z = short ? clamp(Math.min(H / 372, W / 640), 0.9, 1.6) : clamp(Math.min(W / 1024, H / 640), 0.9, 3), a = flip ? sr : sl, b = flip ? sl : sr;      // a: the safe area on the side where they sit
    let top, desk, stripY, pw, ph, px, py, grid, y0, col = 0;
    if (short) {
      col = 140 * z; top = 40 * z + st; stripY = H - sb - 104 * z; desk = stripY - 2 * z; const most = W - b - col - 14 * z - a - 208 * z;      // they never get less than 208 to sit in
      grid = Math.min(H - sb - st - 26 * z, most - 24 * z); pw = grid + 24 * z; px = W - b - col - 14 * z - pw; ph = Math.min(H - sb - st - 8 * z, grid + 60 * z); py = st + (H - sb - st - ph) / 2; y0 = py + (ph - grid) / 2;
    } else {
      const more = Math.max(0, H / z - 640); top = 48 * z + st; stripY = H - sb - (108 + more * 0.35) * z; desk = stripY - 2 * z; ph = Math.min(stripY - top - 24 * z, W * 0.45); pw = Math.min(ph * 0.965, W * 0.43); grid = Math.min(pw - 36 * z, ph - 40 * z); px = W - b - 14 * z - pw; ph = Math.min(ph, pw * 1.06); py = top + 8 * z + (stripY - top - 24 * z - ph) / 2; y0 = py + (ph - grid) / 2;
    }
    const foot = desk, wide = px + 10 * z, s = clamp((desk - top) / 372, wide / 780, Math.max(wide / 400, (desk - top) / 436)), p = (pw - 12 * z) / 400, R = Math.round, x = (v, w = 0) => (flip ? W - v - w : v);      // as large as they fit, but never so large that somebody's hands are cut off, nor so small that their room comes to an end
    if (short) { const y = top + 38 * z; desk = clamp(y + (foot - y) * 0.26 + 250 * s, foot, foot + 160 * s); }      // where there is hardly any height one sees them from the chest up: the eyes (250 above the desk) are never behind their name
    const cx = x((wide + a * 0.7) / 2), hero = [R(x(0, wide)), 0, R(wide), R(stripY + 6 * z)], reach = (flip ? 8 : 14) * z, rest = x(a + (short ? 72 : 104) * z), pl = R(x(px, pw)), pt = R(py), pb = R(py + ph);
    return {
      W, H, left: out, wide: true, tall: !short, z, top: R(top), strip: R(H - stripY), stripY: R(stripY), desk: R(desk), foot: R(foot), grid: R(grid), x0: R(pl + (pw - grid) / 2), y0: R(y0), s, p, pageH: (pb - pt) / p,
      cx, pageY: (pt + pb) / 2, safe: { top: st, bottom: sb, left: sl, right: sr }, side: true, short, flip, col: R(col), pl, pr: pl + R(pw), pt, pb, pcx: pl + pw / 2, hero, reach: R(reach), lip: [hero[0], 0, hero[2], R(stripY + 6 * z + reach * 2)], rest: flip ? R(hero[0] + 22 * z) : R(rest),
      l: (hero[0] - cx) / s, r: (hero[0] + hero[2] - cx) / s, t: (top - desk) / s, b: (hero[3] - R(desk)) / s,
      dpr: density(W, H),
    };
  }

  /* Safari on every machine, and every browser on an iPhone: letters in a box that is larger by transform are soft there (css/game.css, .zoomed) */
  const soft = typeof navigator !== 'undefined' && /^Apple/.test(navigator.vendor || '') && !!window.CSS && !!CSS.supports && CSS.supports('zoom', '1.5');
  const size = () => { const w = Math.round(view.W * view.dpr), h = Math.round(view.H * view.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; wiped = true; } };      // setting it wipes it, even to the same size: the very next frame has to be painted, however quiet it is
  function resize() {
    const was = view; view = layout(window.innerWidth, window.innerHeight, insets(), lefty); size();
    Object.assign(cv.style, { width: view.W + 'px', height: view.H + 'px', left: view.left + 'px', top: '0px' });
    const r = document.documentElement.style;
    r.setProperty('--stage-w', view.W + 'px'); r.setProperty('--stage-h', view.H + 'px'); r.setProperty('--stage-left', view.left + 'px'); r.setProperty('--strip-top', view.stripY + 'px'); r.setProperty('--z', view.side ? view.z : 1); r.setProperty('--ui-w', paper().W + 'px'); r.setProperty('--ui-h', paper().H + 'px');
    const k = document.documentElement.classList; k.toggle('side', view.side); k.toggle('short', view.short); k.toggle('zoomed', soft && view.side && view.z !== 1);
    onSize.forEach((f) => f(view));
    if (was && (view.side !== was.side || (view.side && ['W', 'H', 'flip', 'z'].some((q) => view[q] !== was[q])))) onTurn.slice().forEach((f) => f(view, was));
  }
  /* The same stage for everything that is HTML (#ui): upright it is the view itself. Across the whole of #ui is z times as large (css/game.css), so a button stays 56 high in there and is as large on the glass as it should be:
     whoever builds something in #ui asks here how much room there is, and never the view. In CSS that is --ui-w and --ui-h */
  let laid = null, sheet = null;
  function paper() {
    if (!view || !view.side) return view; if (laid === view) return sheet; laid = view; const z = view.z, q = view.safe;
    return (sheet = Object.assign({}, view, { z: 1, W: view.W / z, H: view.H / z, col: view.col / z, top: view.top / z, strip: view.strip / z, stripY: view.stripY / z, desk: view.desk / z, foot: view.foot / z, dpr: view.dpr * z, scale: z, safe: { top: q.top / z, bottom: q.bottom / z, left: q.left / z, right: q.right / z } }));
  }
  /* how many pixels a picture in there needs for one of its units, never more than most */
  const grain = (most = 2) => (view && view.side ? Math.min(3, (window.devicePixelRatio || 1) * view.z) : Math.min(most, window.devicePixelRatio || 1));
  /* 0 is as good as the glass. Call between frames: the canvas is blank until the next one is drawn. Nobody is told but the
     pictures, which are measured in stage units and do not mind being stretched for a moment */
  function fine(n) { level = clamp(n, 0, LEVELS.length - 1); if (!view) return; const d = density(view.W, view.H); if (d === view.dpr) return; view = Object.assign({}, view, { dpr: d }); size(); }

  function init(el) {
    cv = el; g = cv.getContext('2d', { alpha: false }); wired();
    resize();
    /* an iPhone announces a turn before it knows its new size, and slides its address bar without announcing anything */
    const glass = () => { const s = insets(); return [window.innerWidth, window.innerHeight, window.devicePixelRatio, s.top, s.bottom, s.left, s.right].join(); }; let q = 0, was = glass();
    /* and after a turn, or when its keyboard has gone, it may leave the page pushed up a little, although there is nothing to scroll: then a finger would touch beside what it sees */
    const check = () => { const k = glass(), a = document.activeElement; if (k !== was) { was = k; resize(); } if ((window.scrollX || window.scrollY) && !(a && a.tagName === 'TEXTAREA')) window.scrollTo(0, 0); };
    const soon = () => { clearTimeout(q); q = setTimeout(() => { check(); q = setTimeout(check, 500); }, 120); };
    window.addEventListener('resize', () => { if (view.side !== sideways(window.innerWidth, window.innerHeight)) check(); soon(); }); window.addEventListener('orientationchange', soon); window.addEventListener('pageshow', soon); if (window.visualViewport) window.visualViewport.addEventListener('resize', soon);
    /* the safe areas can come later than the page and nobody says so. Somebody as tall as they are stands in a corner and is watched */
    if (window.ResizeObserver) { const b = document.createElement('i'); b.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;pointer-events:none;height:calc(var(--safe-top) * 3 + var(--safe-bottom) + var(--safe-left) * 5 + var(--safe-right) * 7)'; document.body.append(b); new ResizeObserver(soon).observe(b); }
    /* a phone that was away for a while, or a laptop that has slept, may come back with every canvas wiped. All pictures count as old then */
    cv.addEventListener('contextlost', () => { dark = performance.now(); }); cv.addEventListener('contextrestored', hurt); if (!('oncontextrestored' in window)) spy();
    return Stage;
  }

  /* The canvases come back one after the other, and whatever is painted on one that is not back yet is gone. So it waits for the last of them (each of them calls here: Ink.canvas). Who comes later than that has everything painted once more.
     If it goes on and on it may be the painting itself that the chip breaks down under: from the third time in ten seconds on it gets more and more time to recover, up to four seconds */
  function hurt() { clearTimeout(sore); sore = setTimeout(lost, performance.now() - healed < 10000 ? Math.min(4000, 60 * Math.pow(4, row)) : 60); }
  /* Every picture counts as old. First everybody lets go of what he has kept (Ink.wiped), and nobody paints before all of them have. Then the glass begins anew, and whatever is open is laid out again, as if the phone had been turned.
     Whoever stumbles there does not keep the others from it */
  function lost() {
    clearTimeout(sore); const now = performance.now(), each = (list, ...a) => list.slice().forEach((f) => { try { f(...a); } catch (e) { console.error('BT.Stage: after every picture was lost', e); } });
    row = now - healed < 10000 ? row + 1 : 0; healed = now; dark = 0; epoch++; if (Ink.wiped) Ink.wiped(); if (watch) watch(); if (!view) return; cv.width = 0; size(); each(onSize, view, true); each(onTurn, view, view, true);
  }
  /* WebKit does it without a word: while the page is away its pictures live with somebody else, and that one may be thrown out. So there is a picture here that nobody looks at. If it comes back empty all of them are, and everything
     is painted again. It is looked at when somebody comes back to this page, and after a frame that took very long: one pixel, and never while the game runs as it should.
     If a new picture does not hold its ink either, only coming in again helps: once a minute at most, and only if the day is in the drawer and this address still leads here */
  function spy() {
    let q = null; const store = BT.util && BT.util.store, there = () => { try { return !q || q.getImageData(150, 150, 1, 1).data[3] > 0; } catch (e) { return true; } }, ink = watch = () => { if (q) drop(q.canvas); q = canvas(300, 300).getContext('2d'); if (q) { q.fillStyle = '#000'; q.fillRect(0, 0, 300, 300); } };
    ink(); if (!there()) { watch = null; return; }      // a browser that shows nobody a pixel. Then there is no way to ask
    const back = async () => {
      if (document.hidden || there()) return; lost(); if (there()) return; check = null; if (!store || window.claude) return; const t = Date.now();      // (and no slow frame asks again: it would be painted for nothing, for ever)
      try { if (t - store.get('wiped', 0) > 60000 && store.set('wiped', t) && /id="stage"/.test(await (await fetch(location.href, { cache: 'no-store' })).text())) location.reload(); } catch (e) { /* no way in from here */ }
    };
    check = () => setTimeout(back, 30); document.addEventListener('visibilitychange', check); window.addEventListener('pageshow', check);
  }

  // ---- spaces: each sets the full transform on the given context
  /* One part of the picture. If it breaks in the middle, what it has set up is taken down again: a window (clip) that is left open cuts off everything that is drawn after it, in this frame and in every one that follows.
     Whatever comes next is drawn all the same: nobody loses their page because of somebody's elbow. MARK is a line dash that nobody uses: only the state below fn's own has it */
  const MARK = 7777;
  function part(c, fn, broken) {
    c.save(); c.lineDashOffset = MARK; c.save(); c.lineDashOffset = 0;
    try { return fn(); } catch (e) { for (let i = 0; i < 99 && c.lineDashOffset !== MARK; i++) c.restore(); c.save(); if (broken) broken(e); } finally { c.restore(); c.restore(); }
  }
  /* go through a drawing and only hear which of these pictures it asks for. Somebody may describe one more on the way (the goo boss does): it stands behind the others on the list and keeps its own draw */
  function asked(born, hear, run) { const real = born.map((q) => q.draw); born.forEach((q) => { q.draw = () => { hear(q); }; }); try { return run(); } finally { real.forEach((draw, i) => { born[i].draw = draw; }); } }
  /* before a frame: whatever a picture that broke has left behind. There is nothing to take down on any other day, and that costs nothing */
  function unwind(c) { for (let i = 0; i < 24; i++) c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  function screen(c = g) { c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); return c; }
  function scene(c = g) { screen(c); c.translate(view.cx + jx(1), view.desk + jx(2)); c.scale(view.s, view.s); return c; }
  function page(c = g) { screen(c); c.translate(view.pcx + jx(3) * 1.4, view.pageY + jx(4) * 1.4); c.rotate(TILT); c.scale(view.p, view.p); return c; }
  function jx(k) { return shakeAmt > 0.01 ? noise1(last * 0.045, k) * shakeAmt * 9 : 0; }

  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function pageToScreen(x, y) { const [a, b] = rot(x * view.p, y * view.p, TILT); return { x: view.pcx + a, y: view.pageY + b }; }
  function screenToPage(x, y) { const [a, b] = rot(x - view.pcx, y - view.pageY, -TILT); return { x: a / view.p, y: b / view.p }; }
  function pageToScene(x, y) { const q = pageToScreen(x, y); return { x: (q.x - view.cx) / view.s, y: (q.y - view.desk) / view.s }; }
  function sceneToScreen(x, y) { return { x: view.cx + x * view.s, y: view.desk + y * view.s }; }

  /* a static full-stage picture, painted once in scene space and painted again after a resize.
     draw(g, view). edge: ink-on-paper roughness in px, 0 for none. flat: it is drawn in screen space and does not care where the desk is
     paint() asks for it: at once, or as a job on Ink.queue when there is one. draw() cannot wait if there is no picture at all: then
     it shows the clean one and has its edges roughened over the next frames. A picture of another size will do, stretched, until
     the new one is ready. Empty margins are cut off */
  function layer(draw, edge = 0.9, flat = false) {
    const key = () => [view.W, view.H, view.dpr, epoch, flat || view.desk, flat || view.s, flat || view.cx].join();
    const l = { cv: null, x: 0, y: 0, w: 0, h: 0, key: '', asked: false, life: 0, seen: 0,
      get dirty() { return !l.cv; },
      /* one uncut painting, and the picture it becomes */
      raw() { const era = epoch, c = canvas(Math.round(view.W * view.dpr), Math.round(view.H * view.dpr)), q = c.getContext('2d'), k = shakeAmt; shakeAmt = 0; scene(q); try { draw(q, view); } finally { shakeAmt = k; } return { c, era, key: key(), amp: edge * view.dpr }; },
      hang(p) { const old = l.cv, w = p.c.width, h = p.c.height, q = Ink.crop(p.c); Object.assign(l, q, { w, h, key: p.key, era: p.era, asked: false }); drop(old); },
      now() { const p = l.raw(); if (edge) Ink.inkEdge(p.c, p.amp); l.hang(p); },
      soon() { const p = l.raw(), me = l.life; Object.assign(l, { cv: p.c, x: 0, y: 0, w: p.c.width, h: p.c.height, key: p.key, era: p.era, asked: true }); Ink.haste.push(() => (me === l.life ? Ink.edgeJobs(p.c, p.amp) : null), () => { if (me !== l.life || l.cv !== p.c) { drop(p.c); return; } l.cv = null; l.hang(p); }); },      // it gets rough and loses its margins while it hangs there
      jobs() { if (!l.asked || l.key === key()) { l.asked = false; return null; } const p = l.raw(), me = l.life; return (edge ? Ink.edgeJobs(p.c, p.amp) : []).concat(() => { if (me === l.life && p.era === epoch) return l.hang(p); drop(p.c); if (me === l.life) l.asked = false; }); },      // freed meanwhile? Or lost, half painted?
      paint() { if (l.key === key()) return; if (!Ink.queue) return l.now(); if (!l.asked) { l.asked = true; Ink.queue.push(l.jobs); } },
      draw(c = g, dx = 0, dy = 0) {
        l.seen = last; if (l.cv && l.era !== epoch) l.free();      // it has come back empty: that is no picture to go on with
        if (!l.cv) { if (edge && Ink.haste) l.soon(); else l.now(); } else if (l.key !== key()) l.paint();
        c.setTransform(1, 0, 0, 1, dx * view.dpr, dy * view.dpr); const kx = Math.round(view.W * view.dpr) / l.w, ky = Math.round(view.H * view.dpr) / l.h;
        if (kx === 1 && ky === 1) c.drawImage(l.cv, l.x, l.y); else c.drawImage(l.cv, l.x * kx, l.y * ky, l.cv.width * kx, l.cv.height * ky);
      },
      free() { l.life++; l.asked = false; drop(l.cv); l.cv = null; l.key = ''; } };
    if (Ink.queue && Ink.queue.born) Ink.queue.born.push(l);
    return l;
  }

  // ---- the loop
  let gov = null, rest = 0, did = 'own', before = 'own', prev = 0, stamp = 0, blanks = 0, awake = 0, extra = 0, usual = 17;
  /* A film lasts as long as it was meant to, on a slow phone too: that one shows fewer pictures of it, and not the same ones in slow motion. So the clock goes as far as the frames of this phone usually lie apart (usual).
     One single late frame is something else: whoever waited for it may not miss anything, and it counts for 50 ms at most */
  const far = (gap, slow) => { const most = clamp(usual * 1.5, slow ? 75 : 50, 140); usual += (clamp(gap, 0, 200) - usual) * 0.3; return clamp(gap, 0, most) / 1000; };
  /* Leaving out pictures saves half of the work, and nobody may see it. What gives it away is not the number of pictures but how far something jumps from one to the next: a chest that rises can do with every second one, a hat that is thrown can not.
     So before anything is left out somebody measures. While it is on, the brush of the glass writes down where everything lies that it paints (two corners of every shape and every picture), and after the frame that is held against the frame before.
     drift: how far the fastest thing has gone, in CSS pixels for a sixtieth of a second, or -1 if nobody knows (something has come or gone). What is small counts only if it goes on for two frames: a line that boils has not moved.
     It costs a twentieth of a frame, and nothing at all while somebody is playing */
  const MOST = 1600, gauge = { on: false, drift: -1, n: 0, was: -1, A: new Float32Array(MOST * 4), B: new Float32Array(MOST * 4), D: new Float32Array(MOST), l: 0, t: 0, r: 0, b: 0 };
  function noted(x0, y0, x1, y1) { const q = gauge, i = q.n * 4; if (q.n++ >= MOST) return; const m = g.getTransform(), A = q.A; A[i] = m.a * x0 + m.c * y0 + m.e; A[i + 1] = m.b * x0 + m.d * y0 + m.f; A[i + 2] = m.a * x1 + m.c * y1 + m.e; A[i + 3] = m.b * x1 + m.d * y1 + m.f; }
  function wired() {      // once and for good: a brush that is taken apart again and again gets slow
    const P = Object.getPrototypeOf(g), q = gauge, at = (x, y) => { if (x < q.l) q.l = x; if (x > q.r) q.r = x; if (y < q.t) q.t = y; if (y > q.b) q.b = y; }, path = (a) => { if (a.length && typeof a[0] === 'object') noted(-60, -60, 60, 60); else if (q.r >= q.l) noted(q.l, q.t, q.r, q.b); }; if (!P.beginPath) return;      // a path that was made before: only what carries it moves
    g.beginPath = () => { q.l = q.t = 1e9; q.r = q.b = -1e9; P.beginPath.call(g); }; g.moveTo = (x, y) => { if (q.on) at(x, y); P.moveTo.call(g, x, y); }; g.lineTo = (x, y) => { if (q.on) at(x, y); P.lineTo.call(g, x, y); };
    g.quadraticCurveTo = (a, b, x, y) => { if (q.on) at(x, y); P.quadraticCurveTo.call(g, a, b, x, y); }; g.bezierCurveTo = (a, b, c, d, x, y) => { if (q.on) at(x, y); P.bezierCurveTo.call(g, a, b, c, d, x, y); }; g.rect = (x, y, w, h) => { if (q.on) { at(x, y); at(x + w, y + h); } P.rect.call(g, x, y, w, h); };
    g.arc = (x, y, r, ...a) => { if (q.on) { at(x - r, y - r); at(x + r, y + r); } P.arc.call(g, x, y, r, ...a); }; g.ellipse = (x, y, r, k, ...a) => { if (q.on) { at(x - r, y - k); at(x + r, y + k); } P.ellipse.call(g, x, y, r, k, ...a); };
    g.fill = (...a) => { if (q.on) path(a); P.fill.apply(g, a); }; g.stroke = (...a) => { if (q.on) path(a); P.stroke.apply(g, a); };
    g.drawImage = (...a) => { if (q.on) { const k = a.length === 9 ? 5 : 1, c = a[0], w = a.length === 3 ? c.width : a[k + 2], h = a.length === 3 ? c.height : a[k + 3]; noted(a[k], a[k + 1], a[k] + w, a[k + 1] + h); } P.drawImage.apply(g, a); };
  }
  /* after a frame. secs: since the one before */
  function weighed(secs) {
    const q = gauge, { A, B, D } = q, n = Math.min(q.n, MOST), same = q.n === q.was, k = 1 / view.dpr, m = Math.max(0.5, secs * 60); let far = 0;
    for (let i = 0, o = 0; i < n; i++, o += 4) { const j = same ? Math.max(Math.hypot(A[o] - B[o], A[o + 1] - B[o + 1]), Math.hypot(A[o + 2] - B[o + 2], A[o + 3] - B[o + 3])) * k : 0, d = j / m, e = j > 8 && j < 60 ? d : Math.min(d, D[i]); if (e > far) far = e; D[i] = d; }      // (more than eight pixels at once is no boil: somebody has begun to do something, and a second look would come too late)
    q.drift = same ? far : -1; q.was = q.n; q.n = 0; q.A = B; q.B = A;
  }
  /* frame(g, t seconds, dt seconds) returns what kind of frame it was, in the governor's words: 'work' 'film' 'blank' 'own'.
     Stage.spent(ms) from inside a frame: so much of it went into painting something for later, do not hold that against the phone */
  function run(frame) {
    cancelAnimationFrame(raf);
    prev = stamp = performance.now(); const t0 = prev; awake = prev;
    (function tick(now) {
      raf = requestAnimationFrame(tick);
      const gap = now - stamp; stamp = now;
      if (gov && gap > 0) {
        if (gap > 400) { awake = now; gov.pause(); if (check) check(); } else if (did === 'blank') gov.feed(now, gap, did);
        else if (now - t0 > 3000 && now - awake > 1000) { const p = gov.period || 16.7; gov.feed(now, extra > 0.5 ? Math.max(p, gap - Math.ceil(extra / p) * p) : gap, (did === 'work' || did === 'film') && before === 'blank' && rest && !LEVELS[level].half ? 'own' : did); }
      }
      extra = 0;
      if (dark) { if (now - dark < 3000) { prev = now; did = 'own'; return; } dark = 0; }      // the chip is gone, and in half a second it is back: until then the game holds its breath, and nobody misses what was going on. It does not wait for ever
      before = did;
      /* nothing to see: skip a frame, or two. Half a refresh of slack, because stamps wobble */
      const slow = Math.max(rest, LEVELS[level].half ? 2 * Math.max(15, gov ? gov.period : 16) : 0), every = Math.max(slow, gov && gov.period > 12 ? 0 : FAST);      // (a glass that shows 60 gets every one of them. The one after a late one comes early, and whoever took it for one too many left out a second picture right after the first)
      if (!wiped && ((blanks > 0 && blanks-- % 2) || now - prev < every - 5)) { did = 'blank'; return; }
      const dt = far(now - prev, slow); prev = now; last = Math.max(0, now - t0);   // the first frame's stamp can predate t0
      shakeAmt *= Math.pow(0.0008, dt);
      const t = last / 1000; Ink.boil = Math.floor(t * 7) % 3; did = 'own';
      wiped = false; gauge.n = 0; did = frame(g, t, dt) || 'own'; if (gauge.on) weighed(dt);
    })(prev);
  }
  function stop() { cancelAnimationFrame(raf); }

  /* Watches the gaps between frames and says when the phone is out of breath. Pure: stamps go in, a wish comes out, so it can be
     tried on made-up phones. A gap is named after what the frame before it did:
       'work'   painted the game, right after another that did       'blank'  painted nothing: this is how fast the glass itself runs
       'film'   the same, but a film: what is seen there counts as well, only that nobody goes down to half the frames for it (FILM)
       'own'    did something that is allowed to take long. No evidence of anything
     .level what runs now   .want what it would like   .ask it needs a few blank frames to be sure   .moved(t) tell it the wish came true
     o: {level, top, fails} as .memory gave them. Knowing the glass matters: a phone saving power shows 30 frames a second, however easy they are */
  function governor(o = {}) {
    const top = o.top === undefined ? LEVELS.length - 1 : o.top, fails = Object.assign({}, o.fails); let good = 0, idle = [], known = -1e9, asked = 0, since = 0, told = false;
    /* the page and the films are watched apart: a page that lies still proves nothing about a film, and a good minute on the page does not make up for a film that stuttered. most: how far down one of them may go */
    const lane = (most) => ({ most: Math.min(top, most), list: [], sum: 0, bad: 0, sick: 0 }), page = lane(top), film = lane(FILM), lanes = [page, film];
    for (const k in fails) fails[k] = Math.min(fails[k], 2);
    const G = { level: clamp(o.level || 0, 0, top), want: 0, ask: false, period: 0, late: 0,
      get memory() { return { level: G.level, fails }; },
      /* what we aim for: 60 a second, or as near as this glass can show evenly */
      get budget() { const p = G.period || 16.7; return p * Math.max(1, Math.round(16.7 / p)); },
      pause() { idle = []; lanes.forEach((l) => { l.list = []; l.sum = 0; }); if (G.want === G.level) page.bad = 0; },
      moved(t) { G.level = G.want; since = t; good = 0; told = false; G.pause(); lanes.forEach((l) => { l.bad = 0; }); G.ask = false; asked = 0; },
      feed(t, gap, kind) {
        if (kind === 'blank') { idle.push([gap, t]); while (t - idle[0][1] > 1500) idle.shift(); if (idle.length > 11) { const s = idle.map((q) => q[0]).sort((a, b) => a - b); G.period = clamp(s[s.length >> 2], 4, 60); known = t; idle = []; if (G.ask) { G.ask = false; asked = 0; } } return; }      // one here and one there will do, they need not lie in a row: what the glass does after a frame without a brush stroke is its own doing
        const L = kind === 'work' ? page : kind === 'film' ? film : null; if (!L || t - since < 800) return;
        L.list.push(gap); L.sum += gap; if (L.sum < 1500 || L.list.length < 12) return;
        const s = L.list.sort((a, b) => a - b); if (s[s.length >> 2] < G.period * 0.7) G.period = 0;      // the glass was slower when it was measured. WebKit shows a page inside a page 30 frames a second until it is touched
        const lim = G.budget * 1.4, late = G.late = s.filter((x) => x > lim).length / s.length, core = s.slice(0, Math.ceil(s.length * 0.9)), mean = core.reduce((a, b) => a + b, 0) / core.length, span = L.sum; L.list = []; L.sum = 0;
        /* a hitch or two never make a third of a window */
        if (late > 0.3) { if (!L.bad++) L.sick = t - span; good = 0; } else { L.bad = 0; good = late < 0.05 ? good + span : good / 2; if (G.want > G.level && !lanes.some((l) => l.bad > 1)) G.want = G.level; if (L === page) { G.ask = false; asked = 0; } }
        if (L.bad && G.level < L.most && (L.bad > 1 || mean > 2 * G.budget || (since && t - since < 20000))) {
          if (known < L.sick && (L === film || !asked || t - asked < 8000)) { G.ask = true; asked = asked || t; return; }      // is it us, or has the glass just been slowed down to save power? Without an answer in eight seconds it is us. In the middle of a film nobody can answer, so there we wait for one
          const n = G.level; G.want = Math.max(G.want, Math.min(L.most, n + (mean > 2 * G.budget ? 2 : 1))); G.ask = false; for (let k = n; !told && k < G.want; k++) fails[k] = (fails[k] || 0) + 1; told = true;      // a level that had to be left is trusted less
        } else if (G.level > 0 && G.want === G.level && !film.bad && (fails[G.level - 1] || 0) < 3 && good > 40000 * Math.pow(3, fails[G.level - 1] || 0)) G.want = G.level - 1;
      } };
    G.want = G.level; return G;
  }

  const Stage = { asked,
    TILT, layout, init, resize, run, stop, layer, crisp: (draw, edge, flat) => layer(draw, 0, flat),      // crisp: no wet edge, for whatever is cut with the scalpel (Ink.knife)
    screen, scene, page, part, unwind, fine, governor, LEVELS,
    /* free every picture on a list that nobody has looked at for so many milliseconds. It comes back when it is drawn or asked for */
    prune(list, age) { list.forEach((q) => { if (q.seen && last - q.seen > age) q.free(); }); }, get now() { return last; },
    get level() { return level; }, get epoch() { return epoch; }, get extras() { return LEVELS[level]; },
    /* hand the loop a governor and it is fed. blank(n): leave out n frames, every second one (a dozen in a row is a picture that stands still). rest(ms): at least this long between two frames, 0 for as fast as the glass */
    watch(G) { gov = G; }, blank(n) { blanks = n * 2; }, spent(ms) { extra += ms; }, rest(ms) { rest = ms; },
    /* measure(true): from the next frame on. drift: see there */
    measure(on) { if (on !== gauge.on) { gauge.on = on; gauge.was = gauge.drift = -1; } }, get drift() { return gauge.drift; },
    /* every picture counts as old */
    lost, hurt,
    /* what comes next is not the phone's fault */
    excuse() { awake = stamp; }, get stamp() { return stamp; },
    pageToScreen, screenToPage, pageToScene, sceneToScreen,
    /* which thumb. It matters only when the phone lies across */
    get talk() { return talk; }, set talk(v) { if (!!v === talk) return; talk = !!v; if (cv && !view.side) resize(); },
    get lefty() { return lefty; }, set lefty(v) { if (!!v === lefty) return; lefty = !!v; if (cv && view.side) resize(); },
    /* the stage as #ui sees it, and how fine a picture in there has to be */
    get ui() { return paper(); }, grain,
    get view() { return view; }, get g() { return g; }, get canvas() { return cv; },
    /* 0..1; bigger wins, decays by itself. Honours reduced motion */
    shake(k) { if (!Stage.calm) shakeAmt = Math.max(shakeAmt, k); },
    calm: false,
    /* them and their room twelve times a second and held in between, as in a cartoon (the settings; src/game.js, onTwos) */
    twos: false,
    /* f(view, lost): lost when every canvas came back empty */
    /* f(view, was, lost): it lies across now and did not a moment ago, or the other way round, or it lies across in a window of another size. An address bar that slides away on a phone held upright is not worth a word.
       Or every picture has come back empty (lost): nothing has moved, but everything that is open has to be painted again.
       Comes after everybody in onResize has heard of it. Gives back what takes it off the list again */
    onTurn(f) { onTurn.push(f); return () => { onTurn = onTurn.filter((x) => x !== f); }; },
    onResize(f) { onSize.push(f); if (view) f(view); return () => { onSize = onSize.filter((x) => x !== f); }; },
  };
  BT.Stage = Stage;
})(window.BT = window.BT || {});

/* BLEEDTHROUGH: BT.Stage, one vertical canvas and the four coordinate spaces drawn on it.
   The game is a phone held upright. On a wide window the same upright stage sits in the middle.

   screen  CSS pixels, 0,0 top left of the stage
   scene   the opponent and their world. 0,0 is the middle of the desk's far edge, y up is negative.
           The hero lives in x -210..210, y -372..0. Art must cover x -400..400, y -440..80.
   page    the notebook. 0,0 is the middle of the page, which is 400 wide and view.pageH tall.

   How fine the picture is depends on the phone. Stage.fine(level) changes the number of pixels and nothing else: every stored
   picture is stretched until somebody has had time to paint it again. Stage.governor decides when, src/game.js carries it out. */
(function (BT) {
  'use strict';
  const Ink = BT.Ink, { clamp, noise1, canvas, drop } = Ink;
  const MAX_DPR = 2, MAX_AREA = 2.6e6, TOP = 54, STRIP = 122, TILT = -0.02;      // a tablet at full density would need 17 MB for every layer, and there are twenty

  /* What is given up, in this order. Pixels first: at arm's length the first step is hard to see, the last one is not. Then the spray
     of loose drops is thinned, and the room and whoever sits in it are drawn on twos, the way cartoons are, while the page, the
     letters and the numbers stay on ones. Last of all everything runs at an even half rate, which looks better than an uneven
     whole one. The boiling line, the acting and the score are never switched off */
  const LEVELS = [{ fine: 1 }, { fine: 0.8 }, { fine: 0.65 }, { fine: 0.5 }, { fine: 0.5, spray: 0.5, twos: true }, { fine: 0.5, spray: 0.4, twos: false, half: true }];

  let cv, g, view, raf = 0, last = 0, shakeAmt = 0, onSize = [], level = 0, epoch = 0;

  /* pixels per CSS pixel. A display with single density has little to give away */
  function density(W, H) {
    const full = Math.min(MAX_DPR, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(MAX_AREA / (W * H))));
    return level ? Math.max(Math.min(full, 0.8), full * LEVELS[level].fine) : full;
  }

  function insets() {
    const s = getComputedStyle(document.documentElement);
    const px = (k) => parseFloat(s.getPropertyValue(k)) || 0;
    return { top: px('--safe-top'), bottom: px('--safe-bottom') };
  }

  /* pure, so previews and tests can ask for any phone. pageH: page height in page units */
  function layout(winW, winH, pageH = 400, safe = { top: 0, bottom: 0 }) {
    const H = Math.max(480, winH), wide = winW > H * 0.62;
    const W = Math.round(wide ? Math.min(winW, H * 0.5625) : winW);
    const top = TOP + safe.top, strip = STRIP + safe.bottom;
    const room = H - top - strip;
    const pw = Math.min(W - 18, (room * 0.62) * 400 / pageH, 470), p = pw / 400;
    const ph = pageH * p, desk = top + room - ph - 4;
    const s = Math.max((desk - top + 14) / 372, W / 780);
    return {
      W, H, left: Math.round((winW - W) / 2), wide, top, strip, desk, s, p, pageH,
      cx: W / 2, pageY: desk + ph / 2, stripY: H - strip, safe,
      l: -W / 2 / s, r: W / 2 / s, t: (top - desk) / s, b: (H - desk) / s,   // visible scene rect
      dpr: density(W, H),
    };
  }

  const size = () => { const w = Math.round(view.W * view.dpr), h = Math.round(view.H * view.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };      // setting it wipes it, even to the same size
  function resize() {
    view = layout(window.innerWidth, window.innerHeight, view ? view.pageH : 400, insets()); size();
    Object.assign(cv.style, { width: view.W + 'px', height: view.H + 'px', left: view.left + 'px', top: '0px' });
    const r = document.documentElement.style;
    r.setProperty('--stage-w', view.W + 'px'); r.setProperty('--stage-h', view.H + 'px'); r.setProperty('--stage-left', view.left + 'px'); r.setProperty('--strip-top', view.stripY + 'px');
    onSize.forEach((f) => f(view));
  }
  /* 0 is as good as the glass. Call between frames: the canvas is blank until the next one is drawn. Nobody is told but the
     pictures, which are measured in stage units and do not mind being stretched for a moment */
  function fine(n) { level = clamp(n, 0, LEVELS.length - 1); if (!view) return; const d = density(view.W, view.H); if (d === view.dpr) return; view = Object.assign({}, view, { dpr: d }); size(); }

  function init(el) {
    cv = el; g = cv.getContext('2d', { alpha: false });
    resize();
    /* an iPhone announces a turn before it knows its new size, and slides its address bar without announcing anything */
    let q = 0, W = window.innerWidth, H = window.innerHeight, D = window.devicePixelRatio;
    const check = () => { if (window.innerWidth === W && window.innerHeight === H && window.devicePixelRatio === D) return; W = window.innerWidth; H = window.innerHeight; D = window.devicePixelRatio; resize(); };
    const soon = () => { clearTimeout(q); q = setTimeout(() => { check(); q = setTimeout(check, 500); }, 120); };
    window.addEventListener('resize', soon); window.addEventListener('orientationchange', soon); window.addEventListener('pageshow', soon); if (window.visualViewport) window.visualViewport.addEventListener('resize', soon);
    /* a phone that was away for a while may come back with every canvas wiped. All pictures count as old then */
    cv.addEventListener('contextrestored', () => { epoch++; onSize.forEach((f) => f(view, true)); });
    return Stage;
  }

  // ---- spaces: each sets the full transform on the given context
  function screen(c = g) { c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); return c; }
  function scene(c = g) { screen(c); c.translate(view.cx + jx(1), view.desk + jx(2)); c.scale(view.s, view.s); return c; }
  function page(c = g) { screen(c); c.translate(view.cx + jx(3) * 1.4, view.pageY + jx(4) * 1.4); c.rotate(TILT); c.scale(view.p, view.p); return c; }
  function jx(k) { return shakeAmt > 0.01 ? noise1(last * 0.045, k) * shakeAmt * 9 : 0; }

  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function pageToScreen(x, y) { const [a, b] = rot(x * view.p, y * view.p, TILT); return { x: view.cx + a, y: view.pageY + b }; }
  function screenToPage(x, y) { const [a, b] = rot(x - view.cx, y - view.pageY, -TILT); return { x: a / view.p, y: b / view.p }; }
  function pageToScene(x, y) { const q = pageToScreen(x, y); return { x: (q.x - view.cx) / view.s, y: (q.y - view.desk) / view.s }; }
  function sceneToScreen(x, y) { return { x: view.cx + x * view.s, y: view.desk + y * view.s }; }

  /* a static full-stage picture, painted once in scene space and painted again after a resize.
     draw(g, view). edge: ink-on-paper roughness in px, 0 for none. flat: it is drawn in screen space and does not care where the desk is
     paint() asks for it: at once, or as a job on Ink.queue when there is one. draw() cannot wait if there is no picture at all: then
     it shows the clean one and has its edges roughened over the next frames. A picture of another size will do, stretched, until
     the new one is ready. Empty margins are cut off */
  function layer(draw, edge = 0.9, flat = false) {
    const key = () => [view.W, view.H, view.dpr, epoch, flat || view.desk, flat || view.s].join();
    const l = { cv: null, x: 0, y: 0, w: 0, h: 0, key: '', asked: false, life: 0, seen: 0,
      get dirty() { return !l.cv; },
      /* one uncut painting, and the picture it becomes */
      raw() { const c = canvas(Math.round(view.W * view.dpr), Math.round(view.H * view.dpr)), q = c.getContext('2d'), k = shakeAmt; shakeAmt = 0; scene(q); try { draw(q, view); } finally { shakeAmt = k; } return { c, key: key(), amp: edge * view.dpr }; },
      hang(p) { const old = l.cv, w = p.c.width, h = p.c.height, q = Ink.crop(p.c); Object.assign(l, q, { w, h, key: p.key, asked: false }); drop(old); },
      now() { const p = l.raw(); if (edge) Ink.inkEdge(p.c, p.amp); l.hang(p); },
      soon() { const p = l.raw(), me = l.life, c = canvas(p.c.width, p.c.height); c.getContext('2d').drawImage(p.c, 0, 0); l.hang({ c, key: p.key }); l.asked = true; Ink.haste.push(...Ink.edgeJobs(p.c, p.amp), () => { if (me === l.life && l.key === p.key) l.hang(p); else drop(p.c); }); },
      jobs() { if (!l.asked || l.key === key()) { l.asked = false; return null; } const p = l.raw(), me = l.life; return (edge ? Ink.edgeJobs(p.c, p.amp) : []).concat(() => { if (me === l.life) l.hang(p); else drop(p.c); }); },      // freed meanwhile?
      paint() { if (l.key === key()) return; if (!Ink.queue) return l.now(); if (!l.asked) { l.asked = true; Ink.queue.push(l.jobs); } },
      draw(c = g, dx = 0, dy = 0) {
        l.seen = last;
        if (!l.cv) { if (edge && Ink.haste) l.soon(); else l.now(); } else if (l.key !== key()) l.paint();
        c.setTransform(1, 0, 0, 1, dx * view.dpr, dy * view.dpr); const kx = Math.round(view.W * view.dpr) / l.w, ky = Math.round(view.H * view.dpr) / l.h;
        if (kx === 1 && ky === 1) c.drawImage(l.cv, l.x, l.y); else c.drawImage(l.cv, l.x * kx, l.y * ky, l.cv.width * kx, l.cv.height * ky);
      },
      free() { l.life++; l.asked = false; drop(l.cv); l.cv = null; l.key = ''; } };
    if (Ink.queue && Ink.queue.born) Ink.queue.born.push(l);
    return l;
  }

  // ---- the loop
  let gov = null, rest = 0, did = 'own', before = 'own', prev = 0, stamp = 0, blanks = 0, awake = 0, extra = 0;
  /* frame(g, t seconds, dt seconds) returns what kind of frame it was, in the governor's words: 'work' 'blank' 'own'.
     Stage.spent(ms) from inside a frame: so much of it went into painting something for later, do not hold that against the phone */
  function run(frame) {
    cancelAnimationFrame(raf);
    prev = stamp = performance.now(); const t0 = prev; awake = prev;
    (function tick(now) {
      raf = requestAnimationFrame(tick);
      const gap = now - stamp; stamp = now;
      if (gov && gap > 0) {
        if (gap > 400) { awake = now; gov.pause(); } else if (did === 'blank') gov.feed(now, gap, did);
        else if (now - t0 > 3000 && now - awake > 1000) { const p = gov.period || 16.7; gov.feed(now, extra > 0.5 ? Math.max(p, gap - Math.ceil(extra / p) * p) : gap, did === 'work' && before !== 'work' && !LEVELS[level].half ? 'own' : did); }
      }
      extra = 0;
      before = did;
      /* nothing to see: skip a frame, or two. Half a refresh of slack, because stamps wobble */
      const every = Math.max(rest, LEVELS[level].half ? 2 * Math.max(15, gov ? gov.period : 16) : 0);
      if (blanks > 0 || (every && now - prev < every - 5)) { did = 'blank'; if (blanks > 0) blanks--; return; }
      const dt = clamp((now - prev) / 1000, 0, every ? 0.075 : 0.05); prev = now; last = Math.max(0, now - t0);   // the first frame's stamp can predate t0
      shakeAmt *= Math.pow(0.0008, dt);
      const t = last / 1000; Ink.boil = Math.floor(t * 7) % 3; did = 'own';
      did = frame(g, t, dt) || 'own';
    })(prev);
  }
  function stop() { cancelAnimationFrame(raf); }

  /* Watches the gaps between frames and says when the phone is out of breath. Pure: stamps go in, a wish comes out, so it can be
     tried on made-up phones. A gap is named after what the frame before it did:
       'work'   painted the game, right after another that did       'blank'  painted nothing: this is how fast the glass itself runs
       'own'    did something that is allowed to take long. No evidence of anything
     .level what runs now   .want what it would like   .ask it needs a few blank frames to be sure   .moved(t) tell it the wish came true
     o: {level, top, fails} as .memory gave them. Knowing the glass matters: a phone saving power shows 30 frames a second, however easy they are */
  function governor(o = {}) {
    const top = o.top === undefined ? LEVELS.length - 1 : o.top, fails = Object.assign({}, o.fails); let list = [], sum = 0, bad = 0, good = 0, idle = [], known = -1e9, asked = 0, since = 0, sick = 0, told = false;
    for (const k in fails) fails[k] = Math.min(fails[k], 2);
    const G = { level: clamp(o.level || 0, 0, top), want: 0, ask: false, period: 0, late: 0,
      get memory() { return { level: G.level, fails }; },
      /* what we aim for: 60 a second, or as near as this glass can show evenly */
      get budget() { const p = G.period || 16.7; return p * Math.max(1, Math.round(16.7 / p)); },
      pause() { list = []; idle = []; sum = 0; if (G.want === G.level) bad = 0; },
      moved(t) { G.level = G.want; since = t; bad = good = 0; told = false; G.pause(); G.ask = false; asked = 0; },
      feed(t, gap, kind) {
        if (kind === 'blank') { idle.push(gap); if (idle.length > 9) { const s = idle.slice(2).sort((a, b) => a - b); G.period = clamp(s[s.length >> 2], 4, 60); known = t; idle = []; if (G.ask) { G.ask = false; asked = 0; } } return; }
        idle = []; if (kind !== 'work' || t - since < 800) return;
        list.push(gap); sum += gap; if (sum < 1500 || list.length < 12) return;
        const s = list.sort((a, b) => a - b), lim = G.budget * 1.4, late = G.late = s.filter((x) => x > lim).length / s.length, core = s.slice(0, Math.ceil(s.length * 0.9)), mean = core.reduce((a, b) => a + b, 0) / core.length; list = [];
        const span = sum; sum = 0;                          // a hitch or two never make a third of a window
        if (late > 0.3) { if (!bad++) sick = t - span; good = 0; } else { bad = 0; good = late < 0.05 ? good + span : good / 2; if (G.want > G.level) G.want = G.level; G.ask = false; asked = 0; }
        if (bad && G.level < top && (bad > 1 || mean > 2 * G.budget || (since && t - since < 20000))) {
          if (known < sick && (!asked || t - asked < 8000)) { G.ask = true; asked = asked || t; return; }      // is it us, or has the glass just been slowed down to save power? Without an answer in eight seconds it is us
          const n = G.level; G.want = Math.min(top, n + (mean > 2 * G.budget ? 2 : 1)); G.ask = false; for (let k = n; !told && k < G.want; k++) fails[k] = (fails[k] || 0) + 1; told = true;      // a level that had to be left is trusted less
        } else if (G.level > 0 && G.want === G.level && (fails[G.level - 1] || 0) < 3 && good > 40000 * Math.pow(3, fails[G.level - 1] || 0)) G.want = G.level - 1;
      } };
    G.want = G.level; return G;
  }

  const Stage = {
    TILT, layout, init, resize, run, stop, layer, screen, scene, page, fine, governor, LEVELS,
    /* free every picture on a list that nobody has looked at for so many milliseconds. It comes back when it is drawn or asked for */
    prune(list, age) { list.forEach((q) => { if (q.seen && last - q.seen > age) q.free(); }); }, get now() { return last; },
    get level() { return level; }, get epoch() { return epoch; }, get extras() { return LEVELS[level]; },
    /* hand the loop a governor and it is fed. blank(n): paint nothing for n frames. rest(ms): at least this long between two frames, 0 for as fast as the glass */
    watch(G) { gov = G; }, blank(n) { blanks = n; }, spent(ms) { extra += ms; }, rest(ms) { rest = ms; },
    /* what comes next is not the phone's fault */
    excuse() { awake = stamp; }, get stamp() { return stamp; },
    pageToScreen, screenToPage, pageToScene, sceneToScreen,
    get view() { return view; }, get g() { return g; }, get canvas() { return cv; },
    /* physics pages are taller; call before a page starts */
    setPageHeight(h) { if (view && view.pageH !== h) { view.pageH = h; resize(); } },
    /* 0..1; bigger wins, decays by itself. Honours reduced motion */
    shake(k) { if (!Stage.calm) shakeAmt = Math.max(shakeAmt, k); },
    calm: false,
    /* f(view, lost): lost when every canvas came back empty */
    onResize(f) { onSize.push(f); if (view) f(view); return () => { onSize = onSize.filter((x) => x !== f); }; },
  };
  BT.Stage = Stage;
})(window.BT = window.BT || {});

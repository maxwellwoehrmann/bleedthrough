/* TIC TAC GO — small shared helpers: seeded random, easing, noise, formatting, safe storage. */
(function (BT) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const invlerp = (a, b, x) => (b === a ? 0 : (x - a) / (b - a));
  const remap = (x, a, b, c, d) => lerp(c, d, clamp(invlerp(a, b, x)));
  const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

  /* mulberry32 with a readable state, so a run can be saved mid-stream */
  function rng(seed) {
    let a = seed >>> 0;
    const f = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (n) => Math.floor(f() * n);
    f.range = (lo, hi) => lo + (hi - lo) * f();
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
    Object.defineProperty(f, 'state', { get: () => a >>> 0, set: (v) => { a = v >>> 0; } });
    return f;
  }

  function hash(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  const ease = {
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outQuint: (t) => 1 - Math.pow(1 - t, 5),
    inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
    outElastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
    outBounce: (t) => {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    },
  };

  function lattice(x, y, seed) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1;
  }
  function noise2(x, y, seed = 0) {
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
    return lerp(
      lerp(lattice(xi, yi, seed), lattice(xi + 1, yi, seed), u),
      lerp(lattice(xi, yi + 1, seed), lattice(xi + 1, yi + 1, seed), u), v);
  }
  const noise1 = (x, seed = 0) => noise2(x, 0.5, seed);

  /* 1,234 · 12.3K · 44K · 4.56M · 1.20e15. No '.0': one way to write a number on the paper, in the strip and on every sheet */
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    const s = n < 0 ? '-' : '';
    n = Math.abs(Math.floor(n));
    if (n < 10000) return s + String(n).replace(/\B(?=(\d{3})+$)/g, ',');
    const units = ['K', 'M', 'B', 'T'];
    let u = -1;
    while (n >= 1000 && u < units.length - 1) { n /= 1000; u++; }
    if (n >= 1000) return s + (n * 1e12).toExponential(2).replace('+', '');
    return s + (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$/, '') + units[u];
  }

  /* 33,988, all of it: for the one moment in which there is nothing else to look at */
  const whole = (n) => (Math.abs(n) < 1e9 ? (n < 0 ? '-' : '') + String(Math.abs(Math.floor(n))).replace(/\B(?=(\d{3})+$)/g, ',') : fmt(n));
  /* what something is multiplied with. 5.5 is 5.5: whoever checks the sum has to get the same */
  const factor = (n) => (n >= 1e4 ? fmt(n) : n >= 1e3 ? whole(Math.round(n)) : String(Math.round(n * 100) / 100));

  /* A page inside somebody else's page may not be allowed to keep anything, and a full drawer takes nothing more. Then it is kept in the hand until the page is closed. -> false: it will not outlive that */
  const hand = new Map();
  /* the drawer still carries the name the game had once, so that nobody loses his stars */
  const store = {
    get(key, fallback) {
      try { const v = hand.has(key) ? hand.get(key) : localStorage.getItem('bleedthrough.' + key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, val) {
      let s; try { s = JSON.stringify(val); localStorage.setItem('bleedthrough.' + key, s); hand.delete(key); return true; }
      catch (e) { if (s !== undefined && !(e instanceof ReferenceError)) hand.set(key, s); return false; }
      finally { if (store.onset) store.onset(key); }
    },
    /* may this window keep anything at all? The preview of a file often may not. An account that keeps it is as good (BT.keep) */
    get keeps() { if (BT.keep && BT.keep.safe) return true; try { localStorage.setItem('bleedthrough.try', '1'); localStorage.removeItem('bleedthrough.try'); return true; } catch (e) { return false; } },
    /* what belongs to somebody's game, and nothing else that lies in there. onset(key): somebody wants to know when something is put in (BT.keep) */
    all() { const all = {}; for (const k of DRAWER) { const v = store.get(k, null); if (v !== null) all[k] = v; } return all; }, get DRAWER() { return DRAWER; }, onset: null,
    /* Everything somebody has got here, as one word to copy: TTG1 . a sum of it . the drawer, pressed flat . (the last dot says that nothing is missing). TTG0 is the same, not pressed, for a browser that can not.
       The photos stay behind, they are taken again. It goes into another window, another phone or the next version of the game, whatever that one may keep */
    async code(all = store.all()) {
      const raw = new TextEncoder().encode(JSON.stringify(all)); let out = raw, v = 0;
      try { out = await through(raw, new CompressionStream('deflate-raw')); v = 1; } catch (e) { out = raw; v = 0; }
      let s = ''; for (let i = 0; i < out.length; i += 4096) s += String.fromCharCode(...out.subarray(i, i + 4096)); s = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `TTG${v}.${hash(s).toString(36)}.${s}.`;
    },
    /* what lies in such a word: { meta, run ... }, or null if it is not one or not all of it. Spaces, line ends and whatever stands around it do no harm */
    async read(text) {
      const m = String(text || '').replace(/\s+/g, '').match(/TTG([01])\.([0-9a-z]+)\.([\w-]+)\./); if (!m || hash(m[3]).toString(36) !== m[2]) return null;
      try {
        const b = atob(m[3].replace(/-/g, '+').replace(/_/g, '/')); let raw = Uint8Array.from(b, (c) => c.charCodeAt(0)); if (m[1] === '1') raw = await through(raw, new DecompressionStream('deflate-raw')); const q = JSON.parse(new TextDecoder().decode(raw)), out = {};
        if (!q || typeof q !== 'object') return null; for (const k of DRAWER) if (q[k] && typeof q[k] === 'object') out[k] = q[k]; return out;
      } catch (e) { return null; }
    },
    /* and it takes the place of what is here */
    put(all) { DRAWER.forEach((k) => store.set(k, all[k] || (k === 'run' || k === 'kinder' ? null : {}))); },
  };
  const DRAWER = ['meta', 'run', 'kinder', 'said', 'settings'], through = async (bytes, pipe) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(pipe)).arrayBuffer());

  /* What Safari does differently on a canvas (15 to 27.3, read in WebKit's source; docs/STAGE.md, "Safari"), and only there: whoever puts 'middle' on whole numbers does the other thing as well.
     A text with textBaseline 'middle' moves by whole units of its font, and by other measures of it than everywhere else: a word that is written small and then enlarged, as on every shirt and every sign, sits up to a quarter of
       its height too high or too low. MID is what Chrome does, out of the font files: (ascent - descent) / 2 of a letter of size 1
     A drawImage whose source reaches beyond the picture, be it by a rounding, paints nothing (15) or stretches the picture (18.4 and later). It should be cut, and where it goes to cut with it */
  const MID = { Pencil: 0.2544, Thick: 0.2767, Hand: 0.2047, KeyCandy: 0.38, KeyExtra: 0.4107, KeyGo: 0.2609, KeyHearts: 0.2223, KeyHold: 0.2309, KeyInk: 0.289, KeyLine: 0.2612, KeyLit: 0.2845, KeyPress: 0.2864, KeySoak: 0.3042, KeyTheirs: 0.2045 };
  function level() {
    const P = window.CanvasRenderingContext2D.prototype, g = document.createElement('canvas').getContext('2d'), up = (b) => { g.textBaseline = b; return g.measureText('H').actualBoundingBoxAscent; }; g.font = '1px sans-serif'; const d = up('alphabetic') - up('middle'); if (!(Math.abs(d - Math.round(d)) < 0.01)) return;
    const down = new Map(), by = (f) => { let v = down.get(f); if (v === undefined) { const m = /([\d.]+)px\s+["']?(\w+)/.exec(f), k = m && MID[m[2]]; if (down.size > 900) down.clear(); down.set(f, v = k ? k * m[1] : null); } return v; };
    ['fillText', 'strokeText'].forEach((k) => { const real = P[k]; P[k] = function (s, x, y, ...w) { const v = this.textBaseline === 'middle' ? by(this.font) : null; if (v === null) return real.call(this, s, x, y, ...w); this.textBaseline = 'alphabetic'; real.call(this, s, x, y + v, ...w); this.textBaseline = 'middle'; }; });
    const paint = P.drawImage, f = Math.fround; P.drawImage = function (im, x, y, w, h, X, Y, W, H) {
      if (H === undefined) return paint.apply(this, arguments); if (!w || !h) return; const a = im.naturalWidth || im.width, b = im.naturalHeight || im.height; if ((x >= 0 && y >= 0 && f(f(x) + f(w)) <= a && f(f(y) + f(h)) <= b) || w < 0 || h < 0) return paint.call(this, im, x, y, w, h, X, Y, W, H);
      const x0 = f(Math.max(0, x)), y0 = f(Math.max(0, y)), x1 = Math.min(a, x + w), y1 = Math.min(b, y + h), p = W / w, q = H / h; if (x1 > x0 && y1 > y0) paint.call(this, im, x0, y0, x1 - x0, y1 - y0, X + (x0 - x) * p, Y + (y0 - y) * q, (x1 - x0) * p, (y1 - y0) * q);
    };
  }
  /* Safari on a Mac without a graphics chip that works (seen in 27.2 on a lent one): whatever is painted on an ordinary canvas is never seen, and asking for its pixels is an InvalidStateError. The page was dark. A canvas
     that is said to be read often lies in the memory of the processor, and there all is well. So a tiny one is asked before anybody makes another, and if it says no, all of them are made that way */
  function plain() {
    const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillRect(0, 0, 2, 2); try { g.getImageData(0, 0, 1, 1); return; } catch (e) { /* so it is one of those */ }
    const P = HTMLCanvasElement.prototype, get = P.getContext; P.getContext = function (kind, o) { return get.call(this, kind, kind === '2d' ? Object.assign({}, o, { willReadFrequently: true }) : o); };
  }
  /* Safari on a Mac makes every letter a little bolder, and the holes the chalk has in ours close up (seen in 27.2: HISTORY on the band of a boss was as good as smooth). css/fonts.css forbids it for the page and what is
     in it. A canvas that is not on the page does not hear of that; it asks at the moment it is given its font. So for that moment it is on the page, in a room of its own that nobody sees, and game.js does not hear of it (shred) */
  function slim() {
    if (!/Apple/.test(navigator.vendor) || !/^Mac/.test(navigator.platform) || navigator.maxTouchPoints > 1) return;
    const P = window.CanvasRenderingContext2D.prototype, d = Object.getOwnPropertyDescriptor(P, 'font'), i = document.createElement('span'), last = new WeakMap(); if (!d || !d.set || !i.attachShadow) return;
    i.style.cssText = 'display:none;-webkit-font-smoothing:antialiased'; const room = i.attachShadow({ mode: 'closed' }); document.documentElement.append(i);
    Object.defineProperty(P, 'font', { configurable: true, enumerable: true, get: d.get, set(f) {
      const c = this.canvas; if (!c || c.parentNode || !c.style) return d.set.call(this, f); const q = last.get(this); if (q && q[0] === f && q[1] === d.get.call(this)) return;
      room.append(c); try { d.set.call(this, f); } finally { c.remove(); } last.set(this, [f, d.get.call(this)]);
    } });
  }
  if (typeof document !== 'undefined' && typeof window !== 'undefined' && window.CanvasRenderingContext2D) try { plain(); level(); slim(); } catch (e) { /* no canvas here: a test */ }

  BT.util = { TAU, clamp, lerp, invlerp, remap, smooth, rng, hash, ease, noise1, noise2, fmt, whole, factor, store };
  /* What the game is called. Everything that says it, says this: the title, the report card, a dare, the tab. Only index.html has to know it by heart,
     because whoever is sent the address sees that before any of this runs */
  BT.NAME = 'Tic Tac GO';
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

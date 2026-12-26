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

  BT.util = { TAU, clamp, lerp, invlerp, remap, smooth, rng, hash, ease, noise1, noise2, fmt, whole, factor, store };
  /* What the game is called. Everything that says it, says this: the title, the report card, a dare, the tab. Only index.html has to know it by heart,
     because whoever is sent the address sees that before any of this runs */
  BT.NAME = 'Tic Tac GO';
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

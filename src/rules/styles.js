/* TIC TAC GO — the ten ways to play. Names and sentences are in words.js. Everything you can carry says which it belongs to (`styles`, the one it is for first).
     R.stylesOf(id, kind)   R.builds(run) -> how many things of each you carry
     R.fits(run, id, kind)  -> { styles, with: [what you carry that goes with it], score: 0..3 }: how well it goes with what you have */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const W = R.WORDS || { put: (s) => s };
  /* a table with its words: { id, name, text, flavor, ... } */
  R.worded = (table, key) => { Object.keys(table).forEach((id) => { const w = (W[key] || {})[id] || {}; Object.assign(table[id], { id, name: w.name || table[id].name || id, text: W.put(w.text || table[id].text || '', Object.assign({}, w.n, table[id].n)), flavor: w.flavor || '' }); }); return table; };
  /* hold: waiting pays · long: fours, fives, sixes · cross: many lines at once · soak: the same squares again, X's that come back · stamp: X's that write themselves · lit: what is lit pays, and there is more of it · thief: their O's · quick: GO! the moment it lights · sweet: candy · sore: what hurts makes you stronger */
  R.STYLES = R.worded({ hold: {}, long: {}, cross: {}, soak: {}, stamp: {}, lit: {}, thief: {}, quick: {}, sweet: {}, sore: {} }, 'styles');
  const things = (kind) => ({ trinket: R.TRINKETS, trophy: R.TRINKETS, contraband: R.CONTRABAND, mark: R.MARKS, kit: R.KITS }[kind]);
  const own = (table, id) => (table && typeof id === 'string' && Object.prototype.hasOwnProperty.call(table, id) ? table[id] : null);
  /* kind only matters for a name that two kinds of things share */
  function thing(id, kind) { if (kind) return own(things(kind), id); for (const k of ['trinket', 'contraband', 'mark', 'kit']) { const t = own(things(k), id); if (t) return t; } return null; }
  const stylesOf = (id, kind) => { const t = thing(id, kind); return (t && t.styles) || []; };
  function builds(run) { const out = {}; for (const k in R.STYLES) out[k] = run.trinkets.filter((id) => stylesOf(id, 'trinket').includes(k)).length + (run.marks || []).filter((id) => stylesOf(id, 'mark')[0] === k).length * 0.5; return out; }
  function fits(run, id, kind) {
    const styles = stylesOf(id, kind), share = (list) => list.some((s) => styles.includes(s)), mates = R.owned(run).filter((q) => q !== id && share(stylesOf(q, 'trinket'))), pens = [...new Set(run.marks || [])].filter((q) => q !== id && share(stylesOf(q, 'mark')));
    const extra = share((R.KITS[run.kit] || { styles: [] }).styles || []) ? 1 : 0;
    return { styles: styles.slice(), with: mates.concat(pens), score: R.TRINKETS[id] && R.copies(run, id) ? 3 : Math.min(3, mates.length + extra + (pens.length ? 1 : 0)) };
  }
  Object.assign(R, { stylesOf, fits, thing, builds });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

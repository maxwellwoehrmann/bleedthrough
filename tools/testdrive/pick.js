/* TIC TAC GO, for trying things out: the page "what do you bring" is another one here. You choose five knickknacks and two pieces of contraband, luck does the rest (B or A, three special marks), and the day begins
   where the principal has just been beaten, or further down. Loaded last, by tools/testdrive.js only; the game itself knows nothing about it.
     #seed=7 in the address: the same luck every time */
(function (BT) {
  'use strict';
  const UI = BT.UI, K = BT.Skin, R = BT.Rules, T = R.TUNING, U = BT.util, { h, ask } = UI, { button, head, leaf, further } = UI.el, { sfx } = UI.fx, { plain } = UI.words, W = R.WORDS, curly = (s) => W.curly(s || '');
  const KNACKS = 5, BAGS = 2, PENS = 3, HEARTS = 34, CANDY = 14, FROM = [['key', 'The broken key'], ['eddie', 'Straight to Eddie'], ['end', 'Straight to the end']], RANK = ['common', 'uncommon', 'rare', 'mythical', 'forbidden'], keep = U.store;
  let ready = null; const one = (L) => L[Math.floor(Math.random() * L.length)], mixed = (L) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  UI.meta.set({ coached: true, notes: ['all'] });

  /* ---- the day this makes */
  function dress(run, pick) {
    const wear = (id, g) => { run.trinkets.push(id); run.grades[id] = g; }; run.beaten = []; for (let p = 1; p < T.periods; p++) { run.period = p; R.unfold(run); run.beaten.push(run.map.boss); } run.period = T.periods; R.unfold(run); run.beaten.push('principal'); run.met = run.beaten.slice();
    const last = run.map.rows[run.map.rows.length - 1][0]; run.trail = run.map.rows.map((q) => q[0].id); run.at = last.id; run.door = false;
    run.trinkets = []; run.grades = {}; run.taped = []; pick.knacks.forEach((id) => wear(id, Math.random() < 0.5 ? 1 : 2)); wear('brokenKey', 0); run.pockets = pick.bags.slice(); { const pens = mixed(Object.keys(R.MARKS).filter((id) => id !== 'x')).slice(0, PENS); run.marks = run.marks.map((k, i) => pens[i] || 'x'); }
    run.hearts = run.heartsMax = HEARTS; run.candy = CANDY; run.tape = T.key.tape; run.shards = T.key.from.slice(); run.passed = true; run.event = run.study = null; run.desk = [{ kind: 'key' }]; run.tv++;
    if (pick.from === 'key') return run;
    R.take(run, 'mend'); run.desk = []; const deep = run.map.rows.map((q) => q[0].id), n = pick.from === 'eddie' ? 1 : 2; run.trail = deep.slice(0, n); run.at = deep[n - 1]; run.opened = true; if (n === 2) run.trinkets.forEach((id) => { run.grades[id] = Math.min(3, R.grade(run, id) + 1); }); run.tv++; return run;      // whoever is past Eddie has had his hat
  }
  const start = UI.meta.start, make = R.newRun; UI.meta.start = function (o) { const v = start.call(UI.meta, o); return ready ? Object.assign(v, { capsule: null, lost: null }) : v; };
  R.newRun = (o) => { const run = make(o); if (!ready) return run; const q = ready; ready = null; return dress(run, q); };

  /* ---- the page */
  UI.css(`
    .pickt .now1 { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: baseline; font: 20px/1.1 Thick; color: #fffaf0; padding: 2px 4px 10px; } .pickt .now1 b { color: #ffc914; } .pickt .now1 small { font: 17px/1.15 Pencil; color: #cfc4d6; flex: 1 0 100%; }
    .pickt .tile { border: 0; background: none; } .pickt .tile.on1::before { content: ''; position: absolute; inset: -3px 2px; background: #ffc914; transform: rotate(-1.6deg); } .pickt .tile > * { position: relative; } .pickt .tile.on1 { color: #14100f; }
    .pickt .from1 { display: flex; flex-wrap: wrap; gap: 8px; margin: 2px 0 8px; } .pickt .from1 button { position: relative; font: 18px/1 Pencil; padding: 9px 13px 10px; color: #fffaf0; background: #2b2533; } .pickt .from1 button[aria-checked=true] { background: #ffc914; color: #14100f; font-family: Thick; font-size: 17px; }
    .pickt .foot { padding-top: 10px; } .side .pickt .foot { grid-column: 1 / -1; } .side .pickt.full .panel { grid-template-rows: auto minmax(0, 1fr) auto; } .side .pickt .now1 { justify-self: end; align-self: center; padding: 0; justify-content: flex-end; }
    .side.short .pickt .now1 { flex-wrap: nowrap; white-space: nowrap; font-size: 18px; } .side.short .pickt .now1 small { display: none; }
  `);
  UI.bring = () => ask({ full: true, label: 'Test the basement', back: null, cls: 'yb gbook pickt', turn: (p) => p.again() }, (p, done) => {
    const old = keep.get('testdrive', {}), ids = Object.keys(R.TRINKETS).filter((id) => !(R.gone && R.gone(id)) && !['brokenKey', 'skeletonKey'].includes(id)), bagIds = Object.keys(R.CONTRABAND), fine = (L, all, n) => (L || []).filter((id) => all.includes(id)).slice(0, n);
    const got = { knacks: fine(old.knacks, ids, KNACKS), bags: fine(old.bags, bagIds, BAGS), from: old.from || 'key' }, bare = (id) => id.slice(1), isBag = (id) => id[0] === '*', def = (id) => (isBag(id) ? R.CONTRABAND[bare(id)] : R.TRINKETS[id]), has = (id) => (isBag(id) ? got.bags.includes(bare(id)) : got.knacks.includes(id));
    const pic = (id, z) => (isBag(id) && !(BT.IconArt && BT.IconArt['pocket_' + bare(id)]) ? UI.el.kit(bare(id), z) : K.pic(isBag(id) ? 'pocket_' + bare(id) : id, z, {})), large = () => BT.Stage.view.side && !BT.Stage.view.short, body = h('div', { style: 'display:contents' }), count = h('div.now1'); let last = got.knacks[0] || ids[0], go = null;
    const full = () => got.knacks.length === KNACKS && got.bags.length === BAGS, tell = () => { count.replaceChildren(h('span', h('b', String(got.knacks.length)), ` of ${KNACKS} knickknacks`), h('span', h('b', String(got.bags.length)), ` of ${BAGS} contraband`), h('small', 'Grades (B or A) and three special marks are luck.')); if (go) go.setOff(!full()); keep.set('testdrive', got); };
    let boxes = [], detail = null; const lit = () => { boxes.forEach((b) => [...b.children].forEach((q) => { const on = has(q.dataset.id); q.classList.toggle('on1', on); q.setAttribute('aria-pressed', String(on)); q.setAttribute('aria-selected', String(q.dataset.id === last)); })); tell(); };
    const show = (id) => {
      last = id; const V = BT.Stage.view, d = def(id), text = isBag(id) ? d.text : R.text(null, id); detail.replaceChildren(...[detail.querySelector(':scope > .skin'), h('span', { style: 'display:grid;place-items:center' }, pic(id, V.side ? (V.short ? 80 : 170) : 60)), h('div', K.rare(h('div.nm', d.name), isBag(id) ? null : d.rarity), h('p.tx', { html: plain(curly(text)) }))].filter(Boolean));
      leaf(detail, 'index', { seed: 'y' + id, line: 999, side: ['torn', 'torn', 'torn', 'torn'], fill: '#f7f1e3' }); K.gloss(detail.querySelector('.tx')); lit();
    };
    const tap = (id) => { const L = isBag(id) ? got.bags : got.knacks, n = isBag(id) ? BAGS : KNACKS, k = isBag(id) ? bare(id) : id, i = L.indexOf(k); if (i >= 0) { L.splice(i, 1); sfx('paper_slide'); } else if (L.length < n) { L.push(k); sfx('land'); } else sfx('card_hover'); show(id); };
    const wall = (list) => { const box = h('div.tiles', { role: 'group' }, list.map((id) => h('button.tile', { 'data-id': id, 'aria-label': def(id).name, onclick: () => tap(id) }, pic(id, large() ? 60 : 44)))); boxes.push(box); return box; }, part = (title, list) => (list.length ? [h('h3', title), wall(list)] : []), name = (r) => ((W.glossaryBook || {}).sort || {})[r] || r;
    const from = () => h('div.from1', { role: 'radiogroup', 'aria-label': 'Where it begins' }, FROM.map(([id, label]) => h('button', { role: 'radio', 'data-id': 'from-' + id, 'aria-checked': String(got.from === id), onclick: (e) => { got.from = id; sfx('card_hover'); [...e.currentTarget.parentNode.children].forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === 'from-' + id))); tell(); } }, label)));
    const lay = () => { boxes = []; detail = h('div.note1.leaf.th'); body.replaceChildren(further(h('div.in.scroll', { tabindex: 0 }, h('h3', 'Where it begins'), from(), part((W.glossaryBook || {}).bags || 'Contraband', bagIds.map((id) => '*' + id)), RANK.flatMap((r) => part(name(r), ids.filter((id) => R.TRINKETS[id].rarity === r))))), detail); show(last); };
    go = button('Go down', () => { if (!full()) return; ready = { knacks: got.knacks.slice(), bags: got.bags.slice(), from: got.from }; done({ kit: 'backpack', honors: 0, seed: (Math.random() * 4294967296) >>> 0 }); }, { cls: 'huge', id: 'ok' });
    const luck = button('Surprise me', () => { got.knacks = mixed(ids).slice(0, KNACKS); got.bags = mixed(bagIds).slice(0, BAGS); sfx('rustle'); show(one(got.knacks)); }, { kind: 'night', id: 'luck' });
    p.append(head('Test the basement', { back: () => done(null) }), count, body, h('div.foot', luck, go)); lay(); p.again = lay;
  });
  UI.bring.ahead = () => {};      // the poster would like to paint the shelf in advance
})(window.BT = window.BT || {});

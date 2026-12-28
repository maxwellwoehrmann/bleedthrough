/* TIC TAC GO — the floor plan of a period: which rooms there are, what is in them, who sits there, and how you get from one to the next.

   A map is read from the bottom to the top. Two or three rooms a row, on three lanes; every room leads to one or two above it, ways never
   cross, and whoever starts on the left will not see everything on the right. What every map keeps (tests/day.js looks at a few hundred):
     the first row is all Classes · Eddie never before the third stop · Eddie and Study Hall at most once on any way, and never on all of them
     somebody can always walk round Detention, whoever wants to can get into one from every start, and (from period 2 on) somebody can walk into it twice, but not twice in a row
     a Class never pays a knickknack, Detention always does
     no two rooms of the last row are the same: Study Hall, Eddie, or a risk
     the two rooms you choose between are never the same thing: another kind, or at least another reward
     nobody is on it twice, nobody you have met today, and none of the kids that today's bosses were this morning

   One seed is one day: rooms, rewards, shelves and events are the same for everybody who plays it, whatever they do. So are the people:
   fifteen students, four of them bosses, are eleven for the Classes, and periods 1 and 2 show all of them once. After that whoever you have
   met is replaced by somebody you have only walked past. Eight in Detention are enough for a day without that.

   R.makeMap(run, period) -> map      R.node(run, id)      R.here(run)      R.ways(run)      R.walk(run, id) -> events
   R.routes(map) -> every way through it, as lists of nodes      R.STUDENTS, R.DETENTION -> scene ids                                */
(function (BT) {
  'use strict';
  const R = (BT.Rules = BT.Rules || {});
  const T = () => R.TUNING;

  R.STUDENTS = ['history', 'myth', 'biology', 'physics', 'chemistry', 'math', 'art', 'music', 'gym', 'lunch', 'geography', 'astronomy', 'literature', 'drama', 'computers'];
  R.DETENTION = ['brick', 'twins', 'gwen', 'grout', 'kyle', 'nibbles', 'percy', 'moe'];
  /* whoever nobody has written yet sits there all the same, and plays without a trick. src/rules/detention.js fills these in */
  R.person = (id) => {
    if (!R.SUBJECTS[id] && (R.DETENTION.includes(id) || id === 'timmy')) {
      const w = ((R.WORDS || {}).people || {})[id] || {}, t = w.trick || {};
      R.SUBJECTS[id] = { id, title: w.title || 'Detention', solo: true, student: w.name || id, boss: null, signature: null, standIn: true, twist: { name: t.name || '', text: R.WORDS ? R.WORDS.put(t.text || '', t.n) : '', aim: () => ({}) }, special: null, say: (R.VOICES && R.VOICES[id]) || {} };
    }
    return R.SUBJECTS[id];
  };
  R.DETENTION.concat('timmy').forEach(R.person);

  /* ---------- the shape ----------
     Rows are looked up, not worked out: LANES has the four ways to lay two or three rooms on three lanes, joins(a, b) every way to join
     two of them so that nothing crosses, nobody walks further than one lane, every room below has one or two doors up and nobody up there is
     left out. A join is { links, reach: [bits of the rooms each one leads to], doors, two: rooms with two doors } */
  const LANES = [[0, 1, 2], [0, 1], [1, 2], [0, 2]], BITS = [0, 1, 1, 2, 1, 2, 2, 3];
  const JOINS = LANES.map((a) => LANES.map((b) => {
    const out = [], go = (i, end, list) => {
      if (i === a.length) { if (end === b.length - 1) out.push(list); return; }
      for (let from = i ? Math.max(0, end) : 0; from <= (i ? end + 1 : 0) && from < b.length; from++) for (let to = from; to <= from + 1 && to < b.length; to++) {
        const link = to > from ? [from, to] : [from]; if (link.every((k) => Math.abs(a[i] - b[k]) < 2)) go(i + 1, to, list.concat([link]));
      }
    };
    go(0, -1, []);
    /* the ones with more doors come up more often: a choice is what the map is for */
    return out.map((links) => ({ links, reach: links.map((l) => l.reduce((n, k) => n | (1 << k), 0)), doors: links.length, two: links.filter((l) => l.length > 1).length })).flatMap((j) => Array(1 + 2 * j.two).fill(j));
  }));
  function shape(luck, rows, period) {
    const M = T().map, three = at(M.three, period), lanes = [], links = [];
    for (let guard = 0, good = false; !good && guard < 2000; guard++) {
      let doors = 0, two = 0, upstairs = 0; lanes.length = links.length = 0;
      for (let r = 0; r < rows; r++) { lanes.push(luck() < three ? 0 : 1 + luck.int(3)); if (r) upstairs += LANES[lanes[r]].length; }
      for (let r = 0; r + 1 < rows; r++) { const j = luck.pick(JOINS[lanes[r]][lanes[r + 1]]); links.push(j); doors += j.doors; two += j.two; }
      good = two >= doors * M.choice;
      /* from no start can you still get everywhere */
      for (let k = 0; k < LANES[lanes[0]].length && good; k++) {
        let here = 1 << k, n = 0; for (const j of links) { let next = 0; for (let i = 0; i < 3; i++) if (here & (1 << i)) next |= j.reach[i]; n += BITS[next]; here = next; }
        good = upstairs - n >= M.miss;
      }
    }
    const up = links.map((j) => j.links), size = lanes.map((l) => LANES[l].length);
    /* from[r][i]: the rooms below that lead here. mates[r][i]: the rooms you could have taken instead */
    const from = size.map((n, r) => Array.from({ length: n }, (_, i) => (r ? up[r - 1].map((l, k) => (l.includes(i) ? k : -1)).filter((k) => k >= 0) : [])));
    const mates = size.map((n, r) => Array.from({ length: n }, (_, i) => (r ? [0, 1, 2].filter((k) => k !== i && up[r - 1].some((l) => l.includes(i) && l.includes(k))) : [])));
    return { lanes: lanes.map((l) => LANES[l]), links: up, size, from, mates };
  }
  /* all ways through, as places in the rows */
  const waysOf = (sh) => sh.links.reduce((ways, row) => ways.flatMap((w) => row[w[w.length - 1]].map((k) => w.concat(k))), sh.lanes[0].map((_, i) => [i]));

  /* ---------- what is in the rooms ---------- */
  function weighted(luck, table) { let sum = 0; for (const k in table) sum += table[k]; let x = luck() * sum; for (const k in table) { x -= table[k]; if (x < 0) return k; } return Object.keys(table)[0]; }
  const at = (list, period) => list[Math.min(period, list.length) - 1];
  /* the stops of a way in one number: three bits for each kind */
  const BIT = { class: 0, detention: 3, event: 6, eddie: 9, study: 12 }, MOST = { detention: 2, event: 2, eddie: 1, study: 1 };
  const many = (way, kind) => (way >> BIT[kind]) & 7;
  /* young: the first morning of somebody's life, no Detention before the third stop. First Detention, then room by room from the bottom to the top, and every room only gets what is still possible for everybody who can come
     by. Null if nothing is: then we start again, that is cheaper. Returns the rooms and how good the plan is */
  function furnish(luck, period, sh, young) {
    const M = T().map, { size, from, mates, links } = sh, last = size.length - 1, [low, high] = at(M.fights, period), most = at(M.most, period), solo = at(M.jail, period);
    const rooms = size.map((n, r) => Array(n).fill(r ? null : 'class')), done = size.map((n) => Array(n).fill(null)), sums = size.map((n) => Array(n).fill(null));
    /* nobody next door has the same: not below, not above, not where you could have gone instead */
    const free = (kind, r, i) => {
      if (r === last) for (let k = 0; k < size[r]; k++) if (rooms[r][k] === kind) return false;
      for (const k of from[r][i]) if (rooms[r - 1][k] === kind) return false;
      for (const k of mates[r][i]) if (rooms[r][k] === kind) return false;
      if (r < last) for (const k of links[r][i]) if (rooms[r + 1][k] === kind) return false;
      return true;
    };
    /* can everybody who comes by still have a day that keeps the rules? */
    const possible = (kind, r, i) => {
      const more = Math.max(0, last - 1 - r) + (kind === 'class' || kind === 'detention' ? 1 : 0), max = kind === 'class' ? high : MOST[kind];
      for (const k of from[r][i]) for (const w of done[r - 1][k]) if (many(w, kind) >= max || many(w, 'class') + many(w, 'detention') + more < low) return false;
      if (kind === 'class' && period > 1 && r > 1) for (const k of from[r][i]) if (rooms[r - 1][k] === 'class' && from[r - 1][k].some((q) => rooms[r - 2][q] === 'class')) return false;      // never three in a row
      return true;
    };
    let kids = size[0], n = solo.min + (solo.max > solo.min ? luck.int(solo.max - solo.min + 1) : 0);
    if (period > 1 && n > 1) {                  // somebody can walk into it twice, but not twice in a row
      const [one, two] = luck.pick(M.pair); let i = luck.int(size[0]);
      for (let r = 1; r <= two; r++) { i = luck.pick(links[r - 1][i]); if (r === one || r === two) rooms[r][i] = 'detention'; }
      n -= 2;
    }
    for (let guard = 0; n > 0; guard++) {
      const r = (young ? 2 : 1) + luck.int(last - (young ? 1 : 0)), i = luck.int(size[r]); if (guard > 9) return null;
      if (!rooms[r][i] && free('detention', r, i)) { rooms[r][i] = 'detention'; n--; }
    }
    /* Nobody should have to go from one quiet room into the next: out of every one of them at least one door leads to somebody one can hit. Periods 1 and 2 keep that, later there are too few people left
       for it and it is only a wish (dull, below). lonely: a quiet room downstairs counts on this one, because no other door of it is a fight or can still become one */
    const quiet = (k) => !!k && k !== 'class' && k !== 'detention', lonely = (r, i) => r > 0 && from[r][i].some((k) => quiet(rooms[r - 1][k]) && links[r - 1][k].every((j) => j === i || quiet(rooms[r][j])));
    const loud = (kind, r, i) => period > 2 || !quiet(kind) || (!lonely(r, i) && (r !== last - 1 || links[r][i].some((k) => rooms[last][k] === 'detention')));
    for (let r = 0; r <= last; r++) for (let i = 0; i < size[r]; i++) {
      if (!rooms[r][i]) {
        const all = r === last ? M.last : M.rooms[period > 1 ? r : 'first' + r], table = {}; let any = false;
        for (const k in all) if ((k === 'class' ? kids < most : free(k, r, i)) && loud(k, r, i) && possible(k, r, i)) { table[k] = all[k]; any = true; }
        if (!any) return null; if ((rooms[r][i] = weighted(luck, table)) === 'class') kids++;
      } else if (r && !possible(rooms[r][i], r, i)) return null;
      /* every kind of way that ends here, and how many ways are of that kind */
      const kinds = (done[r][i] = []), sum = (sums[r][i] = []), one = 1 << BIT[rooms[r][i]];
      if (!r) { kinds.push(one); sum.push(1); }
      for (const k of from[r][i]) done[r - 1][k].forEach((w, q) => { const at2 = kinds.indexOf(w + one); if (at2 < 0) { kinds.push(w + one); sum.push(sums[r - 1][k][q]); } else sum[at2] += sums[r - 1][k][q]; });
    }
    /* knickknacks are nowhere else, so nobody may be shut out from all of them by the first door he takes */
    const some = (i) => { let here = [i]; for (let r = 0; r < last; r++) { here = [...new Set(here.flatMap((k) => links[r][k]))]; if (here.some((k) => rooms[r + 1][k] === 'detention')) return true; } return false; };
    if (solo.min && !rooms[0].every((_, i) => some(i))) return null;
    /* the whole house: is it a map we would hand to anybody? */
    let all = 0, calm = 0, twice = 0, shops = 0, naps = 0, both = 0, dry = 0; const sorts = new Set();
    for (let i = 0; i < size[last]; i++) for (let q = 0; q < done[last][i].length; q++) {
      const w = done[last][i][q], k = sums[last][i][q], d = many(w, 'detention'), e = many(w, 'eddie'), z = many(w, 'study'); all += k; sorts.add(w);
      if (!d) calm += k; if (d > 1) twice += k; if (e) shops += k; if (z) naps += k; if (e && z) both += k;
      if (!e && !z) { dry += k; if (!d && many(w, 'event') < 2 && many(w, 'class') < 3) return null; }      // a way without either has to be worth something else
    }
    if (!calm || (period > 1 && !twice) || !shops || !naps || shops === all || naps === all || both * 2 > all || dry * 2 > all || sorts.size < M.different) return null;
    let dull = 0; for (let r = 1; r < last; r++) for (let i = 0; i < size[r]; i++) if (quiet(rooms[r][i]) && links[r][i].every((k) => quiet(rooms[r + 1][k]))) dull++;
    return { rooms, good: sorts.size * 10 - Math.abs(shops - naps) * 20 / all - (both * 10) / all - 60 * dull };
  }
  /* What the Classes pay: never the same twice among rooms you choose between, and no kind of reward again before the others have had their turn */
  function pays(luck, sh, rooms) {
    const M = T().map, out = rooms.map((row) => row.map(() => null)), used = {};
    rooms.forEach((row, r) => row.forEach((kind, i) => {
      if (kind !== 'class') return;
      const near = r ? sh.links[r - 1].flatMap((l) => (l.includes(i) ? l.map((k) => out[r][k]) : [])) : out[r], table = {};
      for (const k in M.pays) if (!near.includes(k)) table[k] = M.pays[k] / (1 + 3 * (used[k] || 0));
      out[r][i] = weighted(luck, table); used[out[r][i]] = (used[out[r][i]] || 0) + 1;
    }));
    return out;
  }

  /* ---------- who sits there ---------- */
  /* rooms: [{r, i}] in need of somebody, together(a, b): both on one way. First the ones nobody has seen yet today, then the ones you have walked
     past, and in a pinch somebody sits in two rooms that no way joins. Returns the rooms nobody is left for */
  function seat(list, people, together) {
    const taken = [], lost = [];
    list.forEach((q) => {
      const who = people.find((p) => !taken.some((t) => t.who === p)) || people.find((p) => !taken.some((t) => t.who === p && (t.q.r === q.r || together(t.q, q)))) || people.find((p) => !taken.some((t) => t.who === p && together(t.q, q)));
      if (who) taken.push({ q, who }); else lost.push(q);
    });
    return { taken, lost };
  }

  /* ---------- the bosses of the day ---------- */
  function bossOrder(run) {
    const M = T().map, list = R.luck(run, 'bosses').shuffle(R.STUDENTS.slice()), tame = run.first ? M.firstBoss : M.tame, i = list.findIndex((id) => tame.includes(id));
    list.unshift(...list.splice(i, 1));         // nobody starts the day with the hardest one
    return list;
  }

  const LETTER = 'abc';
  /* the last n of these people you have sat across from. In Summer School everybody comes back sooner or later */
  const late = (met, who, n) => met.filter((id) => who.includes(id)).slice(-n);
  /* do two rooms lie on one way? */
  const joined = (ways) => (a, b) => a.r !== b.r && ways.some((w) => w[a.r] === a.i && w[b.r] === b.i);
  /* a floor plan that always works, should the dice ever refuse */
  const SPARE = (rows) => ({ lanes: Array(rows).fill([0, 1, 2]), links: [[[0], [1], [2]], [[0], [0, 1], [1, 2]], [[0, 1], [1], [2]], [[0], [1], [2]]].slice(5 - rows) });
  SPARE.rooms = [['class', 'class', 'class'], ['event', 'class', 'detention'], ['class', 'event', 'class'], ['class', 'class', 'detention'], ['study', 'eddie', 'event']];
  function hallway(run) {
    const row = (r, kind, to, extra) => [Object.assign({ id: r + 1 + 'b', row: r, lane: 1, kind, to }, extra)];
    return { period: run.period, boss: 'principal', rows: [row(0, 'eddie', ['2b']), row(1, 'study', ['3b']), row(2, 'boss', [], { foe: 'principal', pay: null })] };
  }
  /* The basement: one way, and it goes down. Who waits there is in tuning.js (deep). The rooms have names of their own (d), for it is still the fifth period, and that has had a hallway already. The first is a fight like any other, all others change in the middle of it like a boss */
  function cellar(run) {
    const L = T().deep.foes; return { period: run.period, deep: true, boss: L[L.length - 1], rows: L.map((foe, r) => [{ id: r + 1 + 'd', row: r, lane: 1, kind: r ? 'boss' : 'class', foe, pay: null, to: r < L.length - 1 ? [r + 2 + 'd'] : [] }]) };
  }
  /* Somebody on this floor has found a piece of the key and is not giving it away for nothing. Nobody finds any before he has beaten the principal once, on an earlier day (run.pieces, UI.meta.start): whoever is new has enough to look at. Not in the first room, and rather where everybody can still get to, whichever door he takes first */
  function hide(run, map) {
    const key = T().key, all = map.rows.flat().filter((n) => n.row && (n.kind === 'class' || n.kind === 'detention')); if (!run.pieces || run.summer || !key.from.includes(map.period) || !all.length) return map;
    const L = routes(map), from = (n) => map.rows[0].filter((a) => L.some((w) => w[0] === a && w.includes(n))).length, best = Math.max(...all.map(from)); R.luck(run, 'shard', map.period).pick(all.filter((n) => from(n) === best)).shard = true; return map;
  }
  function makeMap(run, period) {
    const M = T().map, end = T().periods; if (run.deep) return cellar(run); if (period === end) return hallway(run);
    const summer = period > end, luck = R.luck(run, 'map', period), rows = at(M.rows, period);
    const order = bossOrder(run), bosses = order.slice(0, end - 1);
    const boss = summer ? R.luck(run, 'summer', period).shuffle(R.STUDENTS.filter((id) => !run.beaten.slice(-6).includes(id)))[0] : bosses[period - 1];
    /* a few good ones are drawn and the best of them is kept */
    let sh = null, rooms = null, best = -1e9;
    for (let guard = 0, found = 0; guard < 4000 && found < M.drafts; guard++) {
      const a = shape(luck, rows, period);
      for (let k = 0; k < 6; k++) { const b = furnish(luck, period, a, run.first && period === 1); if (b) { found++; if (b.good > best) { best = b.good; sh = a; rooms = b.rooms; } break; } }
    }
    if (!rooms) { sh = SPARE(rows); rooms = SPARE.rooms.slice(5 - rows).map((row) => row.slice()); rooms[0] = ['class', 'class', 'class']; }      // has never happened
    const ways = waysOf(sh);
    const wages = pays(luck, sh, rooms), together = joined(ways);
    const spots = (kind) => rooms.flatMap((row, r) => row.map((k, i) => ({ r, i, k }))).filter((q) => q.k === kind);
    const seen = run.shown || [], gone = summer ? late(run.met, R.STUDENTS, 6).concat(late(run.met, R.DETENTION, 4), run.beaten.slice(-3)) : run.met;
    const hall = (all, off, key) => { const l = R.luck(run, key).shuffle(all.slice()).filter((id) => !off.includes(id) && !gone.includes(id)), easy = (id) => (run.first && period === 1 && M.easy.includes(id) ? 0 : 1) + (seen.includes(id) ? 2 : 0); return [0, 1, 2, 3].flatMap((k) => l.filter((id) => easy(id) === k)); };
    const kids = seat(spots('class'), hall(R.STUDENTS, summer ? [boss] : bosses, 'people'), together), jail = seat(spots('detention'), hall(R.DETENTION, [], 'detention'), together);
    /* nobody left for a room: then it is something that happens in the hallway */
    kids.lost.concat(jail.lost).forEach((q) => { rooms[q.r][q.i] = 'event'; });
    const who = {}; kids.taken.concat(jail.taken).forEach(({ q, who: id }) => { who[q.r * 3 + q.i] = id; });
    let deal = (run.dealt || []).slice(0, period - 1).reduce((a, b) => a + b, 0);      // which of the day's events is behind which question mark
    const id = (r, i) => r + 1 + LETTER[sh.lanes[r][i]], out = rooms.map((row, r) => row.map((kind, i) => {
      const node = { id: id(r, i), row: r, lane: sh.lanes[r][i], kind, to: r < rows - 1 ? sh.links[r][i].map((k) => id(r + 1, k)) : [rows + 1 + 'b'] };
      if (kind === 'class') { node.foe = who[r * 3 + i]; node.pay = wages[r][i]; }
      if (kind === 'detention') { node.foe = who[r * 3 + i]; node.pay = 'trinket'; }
      if (kind === 'event') node.deal = deal++;
      return node;
    }));
    out.push([{ id: rows + 1 + 'b', row: rows, lane: 1, kind: 'boss', foe: boss, pay: 'trophy', to: [] }]);
    return hide(run, { period, boss, rows: out });
  }
  /* the next floor plan is on the table */
  function unfold(run) {
    run.map = makeMap(run, run.period); run.at = null; run.trail = [];
    run.dealt = (run.dealt || []).slice(0, run.period - 1).concat(nodes(run.map).filter((n) => n.kind === 'event').length);
    run.shown = [...new Set((run.shown || []).concat(run.map.rows.flat().map((n) => n.foe).filter(Boolean)))];
  }

  /* ---------- walking ---------- */
  const nodes = (map) => map.rows.flat();
  const node = (run, id) => (run.map ? nodes(run.map).find((n) => n.id === id) || null : null);
  const here = (run) => (run.at ? node(run, run.at) : null);
  function ways(run) {
    if (R.phase(run) !== 'map') return [];
    const n = here(run);
    return n ? n.to.map((id) => node(run, id)) : run.map.rows[0].slice();
  }
  function walk(run, id) {
    const n = ways(run).find((q) => q.id === id);
    if (!n) return [];
    run.at = n.id; run.trail = run.trail.concat(n.id); run.stats.stops++;
    /* the diary of the day: the map of the first period is gone by the third. end: won lost out slept studied healthy left, null while it is not over */
    const stop = { period: run.period, id: n.id, row: n.row, lane: n.lane, kind: n.kind, foe: n.foe || null, end: null, lost: 0, hearts: run.hearts };
    run.way = run.way.concat(stop); run.mark = run.stats.heartsLost;
    if (n.foe) { R.person(n.foe); run.door = true; run.met = run.met.filter((id) => id !== n.foe).concat(n.foe); }
    if (n.kind === 'eddie') R.stall.open(run);
    if (n.kind === 'study') run.study = { at: n.id };
    if (n.kind === 'event') { stop.event = R.event.begin(run, n); run.stats.events++; }
    return [{ t: 'walk', id: n.id, kind: n.kind, foe: n.foe || null }];
  }
  /* every way through a map, as lists of nodes, the boss last */
  function routes(map) {
    const by = {}; nodes(map).forEach((n) => { by[n.id] = n; });
    let out = map.rows[0].map((n) => [n]);
    for (let r = 1; r < map.rows.length; r++) out = out.flatMap((w) => w[w.length - 1].to.map((id) => w.concat(by[id])));
    return out;
  }

  Object.assign(R, { makeMap, unfold, node, here, ways, walk, routes, bossOrder });
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

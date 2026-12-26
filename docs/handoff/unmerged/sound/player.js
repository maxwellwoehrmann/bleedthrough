  /* ------------------------------------------------------------------ GO
     S.graph.go is the one that is going on: {t, K: the chord it began on, k: which link of a chain, n: how many X's were counted, line, first, at, top: how far up the stairs that got, until}. The band stops when the
     thumb comes down, and is back on a beat of its own when the knife has landed, later the harder it was. Nothing in here waits for anything: whoever walks out in the middle has his music back by himself */
  const over1 = (pc, base) => base + ((((pc - base) % 12) + 12) % 12), tape = (S) => (S.deck && !S.deck.dead && !S.deck.fell ? S.deck : null), sized = (o) => Math.max(0, Math.min(5, o.tier | 0));
  /* the stairs everybody goes up: one, three, five of the chord, and on. 3 is the octave */
  const stair = (K, i) => { const has = (l) => l.find((d) => K.pcs.includes((K.root + d) % 12)) || 7, m = over1(K.root, 62) + [0, has([4, 3, 5, 2]), has([7, 6, 8])][i % 3] + 12 * Math.floor(i / 3); return m > 99 ? m - 12 * Math.ceil((m - 99) / 12) : m; };
  /* the one that is going on, or the next link of its chain: a chain stays on one chord, or nobody would hear that it climbs. It begins one step higher every time, and nobody has pressed anything, so it tells the band itself */
  const goes = (S, t, k = 0) => { const g = S.graph, q = g.go, r = g.row; k |= 0; if (q && q.k === k && t <= q.until && t > q.t - 0.5) return q; if (k) { Parts.waiting(S, 0, 0, 0, t); away(S, t, 1.4); } return (g.go = { t, K: k && r && t - r.t < 3 ? r.K : Parts.tonal(S, t), k, n: 0, line: 0, first: 0, at: 0, top: 0, last: t, stamped: -9, until: t + 3.4 }); };
  /* the thumb is down: nobody finishes what he was saying, not the class, not the heart, not even somebody who is roaring */
  const press = (S, t, secs) => {
    const g = S.graph; g.go = g.over = null; for (const v of g.voices) if (v.kind === 'sfx' && v.end > t && v.end < 1e9) { const p = v.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(0, t, 0.004); try { v.s.stop(t + 0.03); } catch (e) { /* over already */ } v.end = t; }
    g.rings = {}; Parts.waiting(S, 0, 0, 0, t); quiet(S, t, secs); away(S, t, 2.8); return goes(S, t);
  };
  /* pens, and what still rings of them, are not heard for so long */
  const quiet = (S, t, secs) => S.graph.dip(S.graph.gate.gain, 0, t, 0.003, t + secs, 0.004);
  /* and nobody plays for so long, and then all of them, on a beat (by: a whole one, or a half). push: a little too loud for the first one */
  const away = (S, t, secs, by = 1, push = 1) => { const g = S.graph, D = tape(S), back = D ? D.grid(t + secs, by) : t + secs; Parts.hold(S, t); g.hole(0, t, back - 0.01, 0.007, push, 0.003); g.off = { drums: back, tune: back }; g.sit(t); return back; };
  /* it has landed. more: the next link is certain, so the band waits. ends: that was the last blow of the fight, or of a round: nobody says anything until somebody has said the word for it (go_go, go_up). Otherwise the band has the next word (Parts.sting), after a big one on a whole beat */
  const landed = (S, o, t) => {
    const g = S.graph, q = goes(S, t, o.k), { K, k } = q, T = sized(o); q.until = t + 0.15; g.row = { t, K };
    if (o.ends) { quiet(S, t + 0.13, 0.9); away(S, t, 3.2); g.over = { t, until: t + 4 }; return q; }
    const back = away(S, t, o.more ? 0.9 : [0.3, 0.34, 0.45, 0.62, 0.8, 1][T], k || T > 3 ? 1 : 0.5, k ? 1 + 0.05 * Math.min(6, k) : [1, 1, 1.05, 1.15, 1.3, 1.4][T]); g.blow = { t, back, size: k ? Math.min(5, Math.max(T, k)) : T, step: k };
    /* there are thirty people in this room. Something that takes half of somebody makes the first row look up, and with every link of a chain there are more of them. They wait until it is over. In front of a boss they are under their desks */
    const room = /^(class|detention|kinder|boss)/.exec(S.place || ''), look = room && !o.more ? Math.max(k, T - 3) - (room[1] === 'boss' ? 1 : 0) : 0; if (look > 0) Parts.playSfx(S, 'crowd', { step: look, vol: 0.8 }, t + 0.22); return q;
  };

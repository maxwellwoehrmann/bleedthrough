  const STAGE = {
    clock_tic: hands, clock_tac: hands,
    /* tac falls on the beat of the song if there is one right here. tic does not wait for anybody: it is there when your thumb is. In front of a boss the band is thicker, so both of them lean on the pen */
    draw_x(S) { return { vol: lean(S) }; }, draw_o(S, o, t) { return { at: snap(S, t), vol: lean(S) }; }, blocked(S) { return { vol: lean(S) }; },
    /* X's that come by themselves: each a rung over the one before, seven of them, and then they go round up there. In a chain all of it begins higher */
    draw_back(S, o, t) { const g = S.graph, q = g.back && t - g.back.t < 0.3 && t >= g.back.t ? g.back : (g.back = { n: -1 }), k = g.blow && t - g.blow.t < 1.2 ? g.blow.step + 1 : 0, K = k && g.row ? g.row.K : Parts.tonal(S, t); q.t = t; q.n++; return { K, o: { n: stair(K, 2 + Math.min(4, k) + (q.n < 7 ? q.n : 4 + (q.n - 4) % 3)) }, vol: (k ? 0.5 : 0.8) + 0.03 * Math.min(7, q.n) }; },
    block(S, o) { return { of: [o.tier ? 3 : 0, 3], vol: o.tier ? 1 : 0.6 }; },
    red(S, o, t) { for (let i = 1; i < Math.min(3, o.step | 0); i++) Parts.playSfx(S, 'red', { pan: -(o.pan || 0), vol: 0.7 * (o.vol == null ? 1 : o.vol), gap: true }, t + 0.13 * i); return { vol: lean(S), at: t - (S.graph.drank || -9) < 0.2 ? t + 0.14 : t }; },
    /* a whole row drinks: n squares, one after the other as the picture does it, a little higher every time; and if there is one among them that is soaked right through (deep: how many), that one is the last word */
    soak(S, o, t) {
      if (o.one) return { of: [o.deep ? 3 : 0, 3], semi: 1.4 * (o.step | 0) }; const n = Math.max(1, Math.min(8, o.n | 0)), deep = Math.min(n, o.deep | 0), pan = o.pan || 0, v = o.vol == null ? 1 : o.vol, gap = o.gap || 0.034; S.graph.drank = t;
      for (let i = 0; i < n; i++) { const last = deep && i === n - 1; Parts.playSfx(S, 'soak', { one: true, step: last ? 0 : i, deep: last, pan: Math.max(-0.8, Math.min(0.8, pan + (o.to == null ? 0 : (o.to - pan) * i / Math.max(1, n - 1)))), vol: v * (last ? 1.25 : 0.72) }, t + gap * i + (last && n > 1 ? 0.03 : 0)); } return { none: true };
    },
    /* in the middle of a chain nobody has time for a tune: one bright note, and it is off */
    lit(S, o, t) { const g = S.graph, b = g.blow; if (!b || t - b.t > 1.2 || !g.row || t - g.row.t > 1.2) return { vol: lean(S) }; if (t - (g.flash || -9) < 0.3) return { none: true }; g.flash = t; const i = 3 + b.step + 1; return { K: g.row.K, o: { n: 1, up: i }, vol: 0.55 }; },
    go_press(S, o, t) { return { K: press(S, t, 0.05).K }; },
    /* a line begins one step above the last one: 1 3 5, 3 5 8, 5 8 10. Where they come faster than thirty a second only some of them are heard, and it is still a run */
    go_ink(S, o, t) {
      const q = goes(S, t, o.k), line = o.line | 0; if (q.n && line !== q.line) { q.first++; q.at = 0; } q.line = line; const i = q.k + q.first + q.at, gap = q.n ? t - q.last : 0.12; q.at++; q.n++; q.top = Math.max(q.top, i); if (q.n > 1 && gap < 0.027) return { none: true }; q.last = t;
      return { K: q.K, o: { n: stair(q.K, i), d: Math.max(0.03, Math.min(0.05, gap * 1.1)) }, of: [3 * Math.min(2, o.wet | 0), 3], vol: q.k ? 0.5 : Math.min(1.35, 0.95 + 0.04 * q.n) };
    },
    /* always on the same note: what goes up are the X's. In the links of a chain there is only a roll and the crash: there is one thing to be heard then, and that is the next cut */
    go_stamp(S, o, t) { const q = goes(S, t, o.k), l = o.len | 0, hand = o.wet ? 3 : l > 4 ? 2 : l > 3 ? 1 : 0; if (q.k || t - q.stamped < 0.05) return { none: true }; q.stamped = q.last = t; return { K: q.K, o: { n: stair(q.K, q.k), hand }, of: [2 * hand, 2], vol: o.wet ? 0.74 : [0.86, 0.95, 1.04][hand] }; },
    /* lag: how long the tag is in the air until it lands in the box */
    go_knack(S, o, t) { const q = goes(S, t, o.k); if (q.k) return { none: true }; const at = t + Math.max(0, Math.min(0.3, o.lag || 0)), w = Math.min(2, o.what | 0); if (w !== 1) q.top++; if (at - (q.tossed || -9) < 0.045) return { none: true }; q.tossed = at; return { K: q.K, at, o: { n: w === 1 ? stair(q.K, q.k) : stair(q.K, w > 1 ? 3 * Math.ceil(q.top / 3) : q.top), what: w }, of: [2 * w, 2], vol: [0.86, 0.95, 1.08][w] }; },
    go_crash(S, o, t) {
      const q = goes(S, t, o.k), T = sized(o), s = q.k ? Math.min(1, q.k >> 1) : [0, 0, 1, 1, 2, 2][T]; away(S, t, 1.3); q.last = t;
      return { K: q.K, o: { n: stair(q.K, q.k ? Math.min(9, q.top + 1) : 3 * Math.ceil((q.top + 1) / 3)), tier: T, k: q.k }, of: [2 * s, 2], semi: Math.min(5, 0.7 * q.k), vol: q.k ? 0.5 : [0.6, 0.66, 0.72, 0.8, 0.86, 0.92][T] };
    },
    /* one stroke of i, of. Only the last one has a body; what is before it is the blade alone, faster and faster and higher */
    go_cut(S, o, t) {
      for (const k of ['count', 'blow', 'breath']) cut(S, k, t, 0.004); const i = o.i | 0, T = sized(o); if (o.flick) { S.graph.duck(0.4, 0.3, t); const K = Parts.tonal(S, t); return { K, of: [3, 3], o: { n: stair(K, 3), hand: 1 }, vol: 0.8 }; }
      if (i < (o.of | 0) - 1) { const q = goes(S, t, o.k); q.until = Math.max(q.until, t + 1); return { K: q.K, of: [0, 3], o: { n: stair(q.K, Math.min(8, 2 + q.k + i)), hand: 0 }, semi: Math.min(6, 0.8 * i + 0.6 * q.k), vol: 0.72 + 0.04 * i }; }
      const q = landed(S, o, t), hand = Math.min(4, Math.max([1, 1, 2, 3, 4, 4][T], q.k > 3 ? 3 : q.k > 1 ? 2 : 1)); return { K: q.K, of: [[0, 3], [3, 3], [6, 3], [9, 2], [11, 2]][hand], o: { n: stair(q.K, 3 + q.k), hand }, semi: Math.min(5, 0.6 * q.k), vol: [0, T ? 1.04 : 0.92, 1.08, 1.15, T > 4 ? 1.35 : 1.2][hand] * (1 + 0.03 * Math.min(6, q.k)) };
    },
    go_number(S, o, t) { if (o.more) return { none: true }; const r = S.graph.row, K = r && t - r.t < 1 ? r.K : Parts.tonal(S, t), k = Math.min(7, o.k | 0); cut(S, 'worth', t, 0.01); return { K, o: { n: stair(K, 6 + k) }, vol: 0.7 + 0.08 * sized(o) }; },
    /* ---- three of theirs. The band looks away. Each lower than the one before: the root, down a step, and down to the note nobody likes */
    go_o(S, o, t) { const i = Math.min(7, o.step | 0), g = S.graph; if (!i || !g.their || t - g.their.t > 2) { g.go = g.row = null; g.their = { t, K: Parts.tonal(S, t) }; Parts.waiting(S, 0, 0, 0, t); away(S, t, 2); } return { bend: over1(g.their.K.root, 40) - [0, 2, 6, 7, 9, 11, 12, 13][i] - 43, vol: 0.85 + 0.07 * Math.min(4, i) }; },
    go_fly(S, o) { return { vol: 0.8 + 0.08 * sized(o), semi: -2 * Math.max(0, sized(o) - 2) }; },
    /* it is on the glass. The band thinks that is funny, and says so on the beat: something else every time */
    go_glass(S, o, t) { const g = S.graph, D = tape(S), back = away(S, t, 0.42, 1); cut(S, 'count', t, 0.004); quiet(S, t, 0.12); if (D) g.cue = { id: ['ouch', 'ouch3', 'ouch2', 'ouch4'][(g.jeers = (g.jeers == null ? -1 : g.jeers) + 1) % 4], at: back, deck: D, asked: t, size: 1 }; return null; },
    /* ---- a round is over, or all of it. For as long as nobody knows which, nobody plays */
    go_fall(S, o, t) { away(S, t, 1.6); }, go_up(S, o, t) { S.graph.over = null; away(S, t, 0.8); },
    go_tic(S, o, t) { for (const k of ['count', 'blow', 'worth', 'crowd', 'breath']) cut(S, k, t, 0.004); quiet(S, t, 1.6); away(S, t, 3.2); }, go_tac(S, o, t) { cut(S, 'blow', t, 0.004); quiet(S, t, 1.6); away(S, t, 3); },
    /* the band has its fanfare ready (Parts.sting), and it waits until this has been heard */
    go_go(S, o, t) { const g = S.graph; g.over = null; quiet(S, t, 0.3); g.blow = { t, back: away(S, t, 0.95, 1, 1.25), size: 5, step: 0 }; },
    /* a breath is drawn, and it is over before the thing it was drawn for: the last twentieth of a second is empty */
    hush(S, o, t) { const secs = Math.max(0.05, Math.min(0.62, o.secs || 0.1)); if (!(S.graph.off && S.graph.off.tune > t + secs)) S.graph.still(t, secs); for (const k of ['count', 'blow', 'worth']) cut(S, k, t, 0.008); return { ends: t + secs - Math.min(0.05, secs * 0.4), vol: 0.4 + 0.12 * (o.tier || 0) }; },

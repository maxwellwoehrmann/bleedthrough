R='/tmp/claude-0/s/781754106773/scratchpad/wave12/go/src/audio/sfx.js'; s=open(R).read()
def sub(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'{s.count(a)} times: {a[:120]}')
    s=s.replace(a,b)
sub(" *         tones [{step, ..}] what tone has to be asked for"," *         first [takes] one of every size: these are made first, the others when there is time · pri 4 the first minute of somebody's life, 3 before he gets anywhere, 2 on his way there, 1 when nothing else is to be done\n *         tones [{step, ..}] what tone has to be asked for")
sub("const K = o.K || bank.K; for (let i = o.from || 0; i < Math.min(takes(d), o.takes || takes(d)); i++) add(job(id, take(d, K, i)), prio);","const K = o.K || bank.K, first = d.first || [0], all = first.concat(Array.from({ length: takes(d) }, (_, i) => i).filter((i) => !first.includes(i))); for (const i of all.slice(o.from ? first.length : 0, o.takes === 1 ? first.length : o.takes || all.length)) add(job(id, take(d, K, i)), prio);")
a=s.index("    for (const id of ids) { // pens first, then counting."); b=s.index("    } return Promise.all(first.map((z) => z.promise));")
s=s[:a]+"""    /* A song asks for what it needs in its t-th second with 5.9 - t / 134 (loadSong). So its first note is there first, and then, before it goes on, one take of everything that can happen in the first minute of somebody who
       has never been here, and the wood that counts, in every key. On a slow phone that is the difference between a first GO! and a silent one */
    for (const id of ids) { const d = D.fxDefs[id], now = d.pri > 3, k = d.bus === 'blow' ? null : K; ask(bank, id, now ? 5.86 : 5.45, { takes: 1, K: k, steps: 3, stay: true }); ask(bank, id, now ? 2.2 : 2, { from: 1, K: k, steps: 8, stay: true }); } tuned(bank, 5.85, 0, 1); tuned(bank, 5.5, 1, 2);
    return Promise.all(first.map((z) => z.promise));"""+s[b+len("    } return Promise.all(first.map((z) => z.promise));"):]
sub("const tuned = (bank, prio) => BAND.flatMap(","const tuned = (bank, prio, a = 0, b = 9) => BAND.slice(a, b).flatMap(")
sub("    for (const id of listOf(place)) { ask(bank, id, prio, { takes: 1 }); ask(bank, id, prio * 0.5, { from: 1 }); }","    const fight = prio > 1 && /^(class|detention|kinder|boss)/.test(place); for (const id of listOf(place)) { ask(bank, id, fight && TURN.includes(id) ? 5.7 : prio, { takes: 1 }); ask(bank, id, prio * 0.5, { from: 1 }); }")
sub("  const DESK = ['paper_land',","  const TURN = ['blocked', 'red', 'draw_back', 'soak', 'hold', 'go_knack', 'go_reel', 'go_o', 'go_fly', 'go_glass', 'heart_bite', 'heart', 'block', 'bar_break', 'go_tic', 'go_tac', 'go_go', 'knack']; // what every fight will ask for, sooner or later\n  const DESK = ['paper_land',")
for a,b in (("fx('stain', { rr: 6, db: -10, pri: 3,","fx('stain', { rr: 3, db: -10, pri: 1,"),("fx('tally', { rr: 8, db: -15, pri: 3,","fx('tally', { rr: 6, db: -15, pri: 1,"),("fx('heart', { rr: 4, db: -3, pri: 3,","fx('heart', { rr: 3, db: -3, pri: 2,"),("fx('paper_lift', { rr: 7, db: -13, pri: 3,","fx('paper_lift', { rr: 5, db: -13, pri: 2,"),("fx('hush', { rr: 2, db: -13, pri: 3,","fx('hush', { rr: 2, db: -13, pri: 4,")): sub(a,b)
open(R,'w').write(s)

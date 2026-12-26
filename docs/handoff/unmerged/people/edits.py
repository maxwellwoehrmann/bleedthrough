#!/usr/bin/env python3
"""my changes, each one small and exact. python3 edits.py <root> [name name ..]   root: lab, or ../../go. Whatever is already in is left alone; whatever does not fit is said"""
import sys,os
root=sys.argv[1]; only=set(sys.argv[2:])
D='src/rules/detention.js'; A='src/rules/subjects.js'; B='src/rules/subjects-b.js'; TD='tests/detention.js'; TA='tests/subjects.js'; TB='tests/subjects-b.js'
E=[
 # ---------- Detention
 ('brick',D,"price: (S, tw) => 1 + tw.n + mad(S, 0, 2),","price: (S, tw) => 1 + tw.n * 2 + mad(S, 0, 2),"),
 ('twins',D,"start(S, tw) { tw.pairs = []; tw.tired = 0; },\n","start(S, tw) { tw.pairs = []; tw.tired = tw.alone = 0; tw.snap = -9; },\n"),
 ('twins',D,"else if (L.length) tw.pairs = [[S.wish(L).i]];\n        }\n      }\n","else if (L.length) tw.pairs = [[S.wish(L).i]];\n        }\n      }\n      /* and not twice in a row: this time there is no thread between them, and each has to be stopped by itself */\n      tw.alone = tw.snap === D.turn - 1 ? 1 : 0; if (tw.alone) tw.pairs = [...new Set(D.plan.concat(tw.pairs.flat()))].slice(0, 2).map((i) => [i]);\n"),
 ('twins',D,"D.takes = Math.max(0, ...tw.pairs.map((p) => p.length)); show(S, cells.length ? [{ kind: 'cells', cells, tone: 'bad', text: 'o' }, { kind: 'cells', cells, tone: 'bad', icon: 'twins', pairs: true }] : []); },","D.takes = tw.alone ? tw.pairs.length : Math.max(0, ...tw.pairs.map((p) => p.length)); show(S, cells.length ? [{ kind: 'cells', cells, tone: 'bad', text: 'o' }].concat(tw.alone ? [] : { kind: 'cells', cells, tone: 'bad', icon: 'twins', pairs: true }) : []); },"),
 ('twins',D,"      S.twist('snap', { cells: p.map((i) => pos(D.cells[i])), r: c.r, c: c.c }); this.tell(S, tw); talk(S, tw, 'rattled');","      if (!tw.alone) { if (p.length > 1) tw.snap = D.turn; S.twist('snap', { cells: p.map((i) => pos(D.cells[i])), r: c.r, c: c.c }); } this.tell(S, tw); if (!tw.alone) talk(S, tw, 'rattled');"),
 ('twins',D,"L = (p || []).map((i) => S.D.cells[i]).filter(free); tw.pairs = []; if (!L.length","L = (p || []).map((i) => S.D.cells[i]).filter(free); tw.pairs = tw.alone ? tw.pairs.filter((q) => q !== p) : []; if (!L.length"),
 ('gwen',D,"if (--tw.left < 1 || !tw.lane || !room(tw.lane)) {\n","if (--tw.left < 1 && rows < 4 && tw.lane) { tw.lane = null; tw.left = 3; } else if (tw.left < 1 || (tw.lane && !room(tw.lane))) {\n"),
 ('gwen',D,"(q) => lane(S, q).reduce((n, c) => n + (c.m === 'X' ? 0.8 : c.m ? -1 : 0.4) + c.soak * 0.4, 0), 2); tw.left = 3; if (tw.lane) talk(S, tw);","(q) => (rows < 4 ? 0 : lane(S, q).reduce((n, c) => n + (c.m === 'X' ? 0.8 : c.m ? -1 : 0.4) + c.soak * 0.4, 0)), 2); tw.left = rows < 4 ? 2 : 3; if (tw.lane) talk(S, tw);"),
 ('grout',D,"add('grout', 'Mr. Grout', { hp: 0.8 }, {","add('grout', 'Mr. Grout', { hp: 0.8, bite: 1 }, {"),
 ('kyle',D,"double: ['EVERYTHING ×2', null, null, (bite) => bite * 2],","double: ['PRESS ×2 BUT IT HURTS', null, null, (bite) => bite + 2],"),
 ('percy',D,"if (S.rng() >= S.D.foe.wit) { S.twist('ooh'","if (S.D.size.cols > 3 && S.rng() >= S.D.foe.wit) { S.twist('ooh'"),
 ('moe',D,"start(S, tw) { tw.up = false; tw.dream = []; tw.k = 0; }, phase(S) { S.D.foe.os += 0.34; },","start(S, tw) { tw.up = false; tw.dream = []; tw.k = tw.slept = tw.naps = 0; }, phase(S) { S.D.foe.os += 0.34; },"),
 ('moe',D,"tw.k = 0; if (!tw.up && S.rows('X').length) this.wake(S, tw);","tw.k = 0; if (!tw.up && (S.rows('X').length || ++tw.slept > this.bell(S, tw))) this.wake(S, tw);"),
 ('moe',D,"wake(S, tw) { tw.up = true;","wake(S, tw) { tw.up = true; tw.slept = 0; tw.naps++;"),
 ('moe',D,"add('moe', 'Moe', { sees: 0.2 }, {","add('moe', 'Moe', { sees: 0.3 }, {"),
 ('moe',D,"    late: (S, tw) => (tw.dream","    /* after so many turns the bell rings: three, then two, then one. On the smallest page one less */\n    bell: (S, tw) => Math.max(1, (S.D.size.cols > 3 ? 3 : 2) - tw.naps),\n    late: (S, tw) => (tw.dream"),
 # ---------- the classmates
 ('gym',B,"page: { hp: 0.7, bite: 1, os: 0.1, wit: -0.15 },","page: { hp: 0.75, bite: 1, os: 0.1, wit: -0.15 },"),
 ('lunch',B,"page: { hp: 1.15, wit: -0.2, sees: -0.2 },","page: { hp: 1.15, wit: -0.1 },"),
 ('astronomy',B,"page: { hp: 1.1, sees: 0.1, mind: 0.8 },","page: { hp: 1.2, sees: 0.2, mind: 0.8 },"),
 ('drama',B,"L.push({ row, v: (x && o ? 0.7 : 0) + (x - o) * 0.12 });","L.push({ row, v: (x && o ? 0.7 : 0) + (x - o) * (5 - n) * 0.06 });"),
 ('brick',D,"add('brick', 'Brick', { hp: 1.1 }, {","add('brick', 'Brick', { hp: 1.1, sees: 0.15 }, {"),
 ('physics',A,"page: { hp: 0.75, sees: 0.3 },","page: { hp: 0.7, sees: 0.3 },"),
 ('physics',A,"name: 'Falling Apple', from: 3, rest: 3,","name: 'Falling Apple', from: 3, rest: 4,"),
 ('math',A,"name: 'Carry the Zero', from: 3, rest: 3,","name: 'Carry the Zero', from: 3, rest: 4,"),
 ('art',A,"if (L.length) { x.hearts *= 2; tw.sold.push(...L); }","if (L.length) { x.hearts += 2; tw.sold.push(...L); }"),
 ('physics',A,"      /* he is on the ceiling now, and everything else is on its way */\n      phase(S, tw) { if (!S.D.foe.boss || tw.up) return; tw.up = 1; S.twist('fire', { up: true }); this.ground(S, tw); fall(S); },","      /* he is on the ceiling now, and everything else is on its way. What has soaked in comes along: it is as wet up there now as it was down here */\n      phase(S, tw) { if (!S.D.foe.boss || tw.up) return; tw.up = 1; S.twist('fire', { up: true }); this.ground(S, tw); const C = S.D.cells, turn = C.map((c) => S.at({ r: S.D.size.rows - 1 - c.r, c: c.c }).soak - c.soak); new Set(turn).forEach((n) => S.soak(n ? C.filter((c) => turn[c.i] === n) : [], n, 'physics')); fall(S); },"),
 ('physics',A,"fire(S, o) { this.follow(S, o).forEach((c) => { S.rub([c], 'special'); drop(S, [c], 'apple'); }); },","fire(S, o) { this.follow(S, o).forEach((c) => { const ink = c.m === 'X'; S.rub([c], 'special'); if (ink) S.soak([c], 1, 'special'); drop(S, [c], 'apple'); }); },"),
 ('math',A,"fire(S) { S.rub(this.full(S).filter((c) => c.m), 'special'); },","fire(S) { const L = this.full(S), ink = L.filter((c) => c.m === 'X'); S.rub(L, 'special'); S.soak(ink, 1, 'special'); },"),
 ('math',A,"signature: 'infinitySign', page: { hp: 0.77 },","signature: 'infinitySign', page: { hp: 0.72, sees: -0.1 },"),
 ('literature',B,"page: { os: 0.1, wit: 0.15, sees: 0.1 },","page: { wit: 0.15, sees: 0.1 },"),
 ('literature',B,"S.shut(L, 'crow', S.D.size.rows > 3 ? 3 : 2);","S.shut(L, 'crow', 2);"),
 ('gwen',D,"start(S, tw) { tw.lane = null; tw.left = 0; },","start(S, tw) { tw.lane = null; tw.left = S.D.size.cols < 4 ? 3 : 0; if (tw.left) S.D.foe.sees -= 0.2; },"),
 ('drama',B,"tw.rows = []; if (!beat(tw, 2)) return; const n = S.D.size.rows,","tw.rows = []; if (!beat(tw, 3)) return; const n = S.D.size.rows,"),
 ('drama',B,"page: { hp: 0.9, mind: 1.3 },","page: { hp: 0.9, mind: 1.3, sees: 0.05 },"),
 # ---------- what the cards say
 ('drama',B,"text: 'Every other turn a curtain falls, and a whole row changes sides.'","text: 'Every third turn a curtain falls, and a whole row changes sides.'"),
 ('drama',B,"/* every other turn. Rather on a row in which somebody can trade with somebody */","/* every third turn. Rather on a row in which somebody can trade with somebody. On a small stage she plays against you, on a large one she loses count */"),
 ('art',A,"PRESS ×2. Hers hurts double.', short","PRESS ×2. Hers: 2 hearts more.', short"),
 ('physics',A,"short: 'An apple squashes the one on top.', worse: 'Down is up.',","short: 'An apple squashes the one on top.', worse: 'Down is up. What is soaked comes along.',"),
 ('twins',D,"text: \"They write two O's at once. Write on one square, and neither comes.\"","text: \"They write two O's at once. Stop one, stop both. Not twice in a row.\""),
 ('moe',D,"text: 'He sleeps until a line lights up. Then he catches up, two a turn.', short: 'He sleeps until a line of yours lights up.',","text: 'A line or the bell wakes him. Then he catches up, two a turn.', short: 'He sleeps. A line or the bell wakes him.',"),
 ('moe',D,"tw.up ? { text: 'o' } : { icon: 'sleep' })] : []); },","tw.up ? { text: 'o' } : { icon: 'sleep' })].concat(tw.up ? [] : { kind: 'edge', side: 'top', text: 'BELL IN ' + Math.max(1, this.bell(S, tw) - tw.slept + 1), tone: 'bad', icon: 'board' }) : []); },"),
 # ---------- and their tests
 ('art',TA,"eq(of(run, 'his')[0].hearts, 6, 'hearts'); ok(squares(sign(run, 'frame'))","eq(of(run, 'his')[0].hearts, 5, 'hearts'); ok(squares(sign(run, 'frame'))"),
 ('art',TA,"test('Dot: hers hurts double', () =>","test('Dot: hers costs two hearts more', () =>"),
 ('literature',TB,"put(run, 3, 0); eq(page(run), '..#. ...O O... X...'); const ev = put(run, 3, 2); eq(page(run), '.... .... O... X.X.'); ok(find(ev, 'twist', { stage: 'fly' })); });","const ev = put(run, 3, 0); eq(page(run), '.... .... O... X...'); ok(find(ev, 'twist', { stage: 'fly' })); });"),
 ('brick',TD,"eq(run.duel.signs[0].n, 2); put(run, 15); ev = R.hold(run); eq([run.candy, os(ev), run.duel.tw.heap], [7, 0, 3]);","eq(run.duel.signs[0].n, 3); put(run, 15); ev = R.hold(run); eq([run.candy, os(ev), run.duel.tw.heap], [6, 0, 4]);"),
 ('brick',TD,"put(run, 12); ev = R.go(run); eq(run.candy, 7, 'GO! costs nothing');","put(run, 12); ev = R.go(run); eq(run.candy, 6, 'GO! costs nothing');"),
 ('twins',TD,"/* ---------------------------------------------------------------- Gwen */\n","test('the twins: not twice in a row. The next time there is no thread, and each has to be stopped by itself', () => { for (let s = 1; s < 9; s++) { const run = page('twins', '..... ..... ..... ..... .....', { seed: s, spec: { sees: 0 } }), D = run.duel; put(run, D.tw.pairs[0][0]); if (!D.tw.snap || D.tw.snap < 0) continue; ok(!D.signs.some((q) => q.pairs), 'there is still a thread'); eq(D.tw.pairs.map((q) => q.length), [1, 1]); eq(D.takes, 2); const [[a], [b]] = D.tw.pairs, ev = put(run, a); eq(os(ev), 1); eq(sq(run, b).m, 'O'); ok(D.signs.some((q) => q.pairs) || !D.takes || D.tw.pairs[0].length < 2, 'and then there is one again'); } });\n\n/* ---------------------------------------------------------------- Gwen */\n"),
 ('gwen',TD,"/* ---------------------------------------------------------------- Mr. Grout */\n","test('Gwen: on the smallest page the tape comes down again, and stays away for as long', () => { const run = page('gwen', '... ... ...', { spec: { os: 0, lead: 0 } }), seen = []; for (let k = 0; k < 40 && seen.length < 14; k++) { if (run.duel.choosing) { R.go(run); continue; } seen.push(run.duel.tw.lane ? 1 : 0); const c = run.duel.cells.find((q) => !q.m); if (!c || run.duel.over) break; put(run, c.i); } ok(seen.includes(0) && seen.includes(1), seen.join('')); });\n\n/* ---------------------------------------------------------------- Mr. Grout */\n"),
 ('kyle',TD,"test('Kyle: double is double, for both, and the HOLD button knows it', () => { const run = page('kyle', 'O... O... XX.. ....'); rule(run, 'double'); eq(run.duel.foe.bite, 6);","test('Kyle: PRESS doubles, his line costs two hearts more, and the HOLD button knows it', () => { const run = page('kyle', 'O... O... XX.. ....'); rule(run, 'double'); eq(run.duel.foe.bite, 5);"),
 ('kyle',TD,"rule(no, 'double'); put(no, 10); eq(R.risk(no).hearts, 6); eq(hearts(R.hold(no)), 6);","rule(no, 'double'); put(no, 10); eq(R.risk(no).hearts, 5); eq(hearts(R.hold(no)), 5);"),
 ('percy',TD,"const mid = page('percy', '... ... ...', { spec: { wit: 0, os: 1.25 } }), ev = put(mid, 4); eq(os(ev), 0); ok(stage(ev, 'ooh')); });","const mid = page('percy', '..... ..... ..... ..... .....', { spec: { wit: 0, os: 1 } }); mid.duel.foe.os = 1; mid.duel.takes = 1; const ev = put(mid, 12); eq(os(ev), 0); ok(stage(ev, 'ooh')); const small = page('percy', '... ... ...', { spec: { wit: 0, os: 1.25 } }); eq(os(put(small, 4)), 1, 'on the smallest page the middle is good enough as it is'); });"),
 ('moe',TD,"/* ---------------------------------------------------------------- everybody, on every page","test('Moe: or the bell wakes him, and the next time it rings sooner', () => { const run = page('moe', '..... ..... ..... ..... .....', { spec: { wit: 0, lead: 0 }, tw: { slept: 0, dream: [] } }), D = run.duel, bell = () => (D.signs.find((q) => /^BELL/.test(q.text || '')) || {}).text, far = [0, 4, 20, 24]; const told = []; for (const i of far) { told.push(bell()); if (D.tw.up) break; put(run, D.cells[i].m ? D.cells.find((c) => !c.m && !D.tw.dream.includes(c.i)).i : i); } eq(told, ['BELL IN 3', 'BELL IN 2', 'BELL IN 1', undefined]); ok(D.tw.up, 'he is up'); eq(D.takes, 2); D.tw.up = false; D.tw.dream = []; eq(R.SUBJECTS.moe.twist.bell(R.step(run), D.tw), 2, 'the second time'); });\n\n/* ---------------------------------------------------------------- everybody, on every page"),
]
bad=0
for f in {e[1] for e in E}:
    p=os.path.join(root,f); s=open(p,encoding='utf8').read(); was=s
    for name,ff,a,b in E:
        if ff!=f or (only and name not in only): continue
        n=s.count(a)
        if n==1 and not (b.startswith(a) and s.count(b)): s=s.replace(a,b)
        elif s.count(b)>=1: pass
        else: bad+=1; print('NO  ',name,n,a[:90])
    if s!=was: open(p,'w',encoding='utf8').write(s); print('changed',p)
sys.exit(1 if bad else 0)

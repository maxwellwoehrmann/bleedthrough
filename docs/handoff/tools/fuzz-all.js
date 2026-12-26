/* everybody against everybody with everything, blind: no crash, looking changes nothing, GO! does what the button says when it is sure, HOLD costs what the button says at least, no bite without a red pencil */
const BT = require('../../go/tests/load.js'), R = BT.Rules, U = BT.util, N = +process.argv[2] || 300, seed0 = +process.argv[3] || 1; let spec = null, who = 'myth'; const here = R.here, phase = R.phase, ps = R.pageSpec;
R.here = () => ({ foe: who, id: 1, kind: 'class', row: 1 }); R.phase = () => 'page'; R.pageSpec = () => spec; const all = Object.keys(R.TRINKETS), people = Object.keys(R.SUBJECTS), marks = Object.keys(R.MARKS), out = { fights: 0, err: {}, worth: 0, looked: 0, risk: 0, blind: 0, bites: 0, long: 0, maxgo: 0 }, note = (k, x) => { out.err[k] = out.err[k] || x; };
for (let n = 0; n < N; n++) {
  const rnd = U.rng(U.hash('f' + (seed0 + n))), size = [3, 4, 5, 6, 7][rnd.int(5)]; who = rnd.pick(people); const s = R.SUBJECTS[who] || R.person(who), boss = !s.solo && rnd() < 0.5, hp = [0, 0, 0, 300, 2000, 6000, 30000, 90000][size] * (0.5 + rnd());
  spec = { rows: size, cols: size, hp: Math.round(hp), bite: 3, os: rnd.pick([1, 1, 1.34]), lead: rnd.int(3), wit: rnd(), sees: rnd(), boss, solo: !!s.solo }; const run = R.newRun({ seed: seed0 + n }); run.hearts = run.heartsMax = 400; run.trinkets = rnd.shuffle(all.slice()).slice(0, 5); run.trinkets.forEach((id) => { run.grades[id] = rnd.int(4); }); run.marks = run.marks.map(() => (rnd() < 0.5 ? rnd.pick(marks) : 'x')); run.candy = 30; run.tv++;
  const id = `${seed0 + n} ${who}${boss ? ' boss' : ''} ${size} ${run.trinkets.map((t) => t + run.grades[t]).join(' ')}`; let steps = 0, plan = null;
  try {
    let ev = R.startFight(run); out.fights++; const see = (ev, hold) => { let g = 0, turns = new Set(); for (const e of ev) { if (e.t === 'go' && !e.k) g++; if (e.t === 'his') { out.bites++; const D = run.duel; if (hold && !hold.squares && !hold.hearts) { out.blind++; note('blind ' + who, id + ' step ' + steps); } } } out.maxgo = Math.max(out.maxgo, g); };
    while (run.duel && !run.duel.over && steps++ < 900) {
      const D = run.duel, was = JSON.stringify(run); let act; const gad = run.trinkets.concat().filter((t) => R.TRINKETS[t].use && R.targets(run, t).length);
      if (rnd() < 0.3) { R.worth(run); R.risk(run); const f = D.cells.filter((c) => R.canPlace(run, c.r, c.c)); if (f.length) { const c = rnd.pick(f); R.whatif(run, c.r, c.c); } out.looked++; if (JSON.stringify(run) !== was) { note('look changes', id); break; } }
      if (gad.length && rnd() < 0.25) { const t = rnd.pick(gad); ev = R.gadget(run, t, rnd.pick(R.targets(run, t))); see(ev); continue; }
      if (R.canGo(run) && (D.choosing ? rnd() < 0.45 : rnd() < 0.15)) { const w = R.worth(run), hp0 = D.foe.hp; ev = R.go(run); see(ev); const h = ev.filter((e) => e.t === 'go'); if (w.sure) { out.worth++; if (h.length && h[0].damage !== w.damage) note('worth ' + h[0].damage + ' ' + w.damage, id); } }
      else if (D.choosing) { const r = R.risk(run), h0 = run.hearts, red = D.plan.length; ev = R.hold(run); const lost = ev.filter((e) => e.t === 'hurt' ).reduce((a, e) => a + e.hearts, 0); let upto = 0; for (const e of ev) { if (e.t === 'turn') break; if (e.t === 'hurt' && e.src === 'line') upto += e.hearts; } out.risk++; if (upto < r.hearts && lost < r.hearts) note('risk says ' + r.hearts + ' was ' + lost, id + ' step ' + steps); see(ev, { hearts: r.hearts, squares: red }); }
      else { const f = D.cells.filter((c) => R.canPlace(run, c.r, c.c)); if (!f.length) { if (R.canGo(run)) { see(R.go(run)); continue; } note('stuck', id); break; } const red = D.plan.length, c = rnd.pick(f), lit = D.lit.length; ev = R.place(run, c.r, c.c); if (!ev.length) { note('nothing', id); break; } see(ev, ev.some((e) => e.t === 'choose') ? null : { hearts: 0, squares: red }); }
      if (steps % 50 === 0) JSON.stringify(run);
    }
    if (steps > 899) { out.long++; }
  } catch (e) { note(String(e.stack).split('\n').slice(0, 3).join(' | ').slice(0, 300), id + ' step ' + steps); }
}
console.log(JSON.stringify(out, null, 1));

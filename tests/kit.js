/* BLEEDTHROUGH: a very small harness for the tests. Every part of the suite (house, day, walks, fight, pages) is a file of its own that can be run alone:

     bun tests/day.js            the whole part
     bun tests/day.js tape       only tests whose name or heading contains the word
     --slow   ten times as many random days     --time   which tests are slow     --quiet   only what is wrong

   t(name, fn, needs)    needs is a list of things in BT.Rules, 'study.view walk'. While one of them does not exist the test waits, and says for what
   later(name, fn, needs)   something the edition still has to get rid of, or has not got yet: it is told, and breaks nothing. Turn it into a t() when it is done */
'use strict';
const BT = require('./load.js'), R = BT.Rules;

const args = process.argv.slice(2), word = (args.find((a) => !a.startsWith('--')) || '').toLowerCase(), has = (f) => args.includes('--' + f), SLOW = has('slow') ? 10 : 1;
const began = performance.now(), sum = { pass: 0, fail: 0, wait: 0, later: 0, missing: new Set() };
let heading = '', told = true;
const section = (name) => { heading = name; told = false; };
const know = (name) => name.split('.').reduce((o, k) => (o ? o[k] : undefined), R) !== undefined;
const say = (s) => { if (!told) { console.log('\n' + heading); told = true; } console.log(s); };

const later = (name, fn, needs) => t(name, fn, needs, true);
function t(name, fn, needs, soft) {
  if (word && !(heading + ' ' + name).toLowerCase().includes(word)) return;
  const gone = (needs || '').split(' ').filter((n) => n && !know(n));
  if (gone.length && soft) { sum.later++; if (!has('quiet')) say('  later ' + name + '  (no R.' + gone.join(', R.') + ')'); return; }
  if (gone.length) { sum.wait++; gone.forEach((n) => sum.missing.add(n)); say('  wait  ' + name + '  (no R.' + gone.join(', R.') + ')'); return; }
  const cpu = process.cpuUsage().user;
  try {
    const note = fn(), ms = (process.cpuUsage().user - cpu) / 1000; sum.pass++;
    if (!has('quiet')) say('  ok    ' + name + (typeof note === 'string' ? '  (' + note + ')' : '') + (has('time') && ms > 150 ? '  ' + ms.toFixed(0) + ' ms' : ''));
  } catch (e) {
    if (soft) sum.later++; else sum.fail++;
    if (soft && has('quiet')) return;
    say((soft ? '  later ' : '  FAIL  ') + name + '\n        ' + (e instanceof Wrong ? e.message.split('\n') : String(e.stack || e).split('\n').slice(0, 5)).join('\n        '));
  }
}
/* the last line of a part; run.js adds them up */
function done() {
  console.log(`\n${sum.pass} passed, ${sum.fail} failed${sum.later ? `, ${sum.later} later` : ''}${sum.wait ? `, ${sum.wait} waiting for R.${[...sum.missing].join(', R.')}` : ''}  (${((performance.now() - began) / 1000).toFixed(1)}s, ${(process.cpuUsage().user / 1e6).toFixed(1)}s of work)`);
  process.exitCode = sum.fail || sum.wait ? 1 : 0;
}

class Wrong extends Error {}
/* a mistake deep inside something random: where to look for it comes first */
const titled = (e, title) => { const at = String(e.stack || '').split('\n').filter((l) => /^\s+at /.test(l)); e.message = title + '\n' + e.message; e.stack = e.message + '\n' + at.join('\n'); return e; };
const show = (x, n = 400) => { const s = JSON.stringify(x); return s && s.length > n ? s.slice(0, n) + '...' : s; };
/* where two big things begin to differ: ' at map.rows[0][1].foe' */
function where(a, b, at = '') {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return { at, a, b };
  for (const k of new Set(Object.keys(b).concat(Object.keys(a)))) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return where(a[k], b[k], at + (Array.isArray(b) ? '[' + k + ']' : (at ? '.' : '') + k));
  return { at: at + ' (only the order)', a, b };
}
function eq(a, b, msg) {
  const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) return; const d = (y || '').length > 300 ? where(a, b) : { at: '', a, b };
  throw new Wrong((msg ? msg + ': ' : '') + 'expected ' + show(d.b) + ', got ' + show(d.a) + (d.at ? ' at ' + d.at : ''));
}
function ok(v, msg) { if (!v) throw new Wrong(msg || 'expected something true'); }
/* tries fn on every item and says how many are wrong, and shows the first few. For tables, where one mistake should not hide the next */
function every(list, fn, most = 6) {
  const bad = []; list.forEach((x, i) => { try { fn(x, i); } catch (e) { bad.push((typeof x === 'string' || typeof x === 'number' ? x + ': ' : '') + (e instanceof Wrong ? e.message : String(e.stack).split('\n').slice(0, 2).join(' '))); } });
  if (bad.length) throw new Wrong(bad.length + ' of ' + list.length + ' are wrong\n' + bad.slice(0, most).join('\n') + (bad.length > most ? '\n...' : ''));
  return list.length;
}
const clone = (x) => JSON.parse(JSON.stringify(x));

module.exports = { BT, R, args, has, SLOW, section, t, later, done, titled, eq, ok, show, every, clone, know, where, Wrong };

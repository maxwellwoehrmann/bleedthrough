/* BLEEDTHROUGH: the tests.

     bun tests/run.js                 everything, the parts side by side (node works too, only slower)
     bun tests/run.js day fight       only these parts
     bun tests/run.js tape            every test, in any part, whose name or heading contains the word
     --slow   ten times as many random days and pages     --time   which tests are slow     --quiet   only what is wrong

   The parts, each a file that can be run alone:
     house    every file loads, nobody calls a rule that is gone, every text is there and speaks of the right things
     day      the map, hearts and candy, the desk, the case, tape, Eddie, Study Hall, the hallway, kits, honors, homework, saves: one promise a test
     nights   what is left of a day when it is over: the bed, records, homework, what is buried and what was lost
     walks    every way through every map, and random days with every call there is, allowed or not
     fight    one page, square by square: every knickknack, every trick, what is promised and what happens
     stroke   the heart: what is loaded, where the pen goes, what goes off, and their eraser
     pages    random pages, red lines that never lie, chains that end, bots that keep to the rules
   Helpers: load.js the rules · kit.js the harness · steps.js the calls of a day · judge.js what each has to do · diary.js what the events tell about what you own ·
   replay.js what they tell about the page · fuzz.js random pages, and both kinds of random by hand · saves/ days that were put down and have to go on.
   A line that says "later" is something the edition still has to get rid of: it is told, and breaks nothing. */
'use strict';
const path = require('path'), { spawn } = require('child_process');
const PARTS = ['house', 'day', 'nights', 'walks', 'fight', 'stroke', 'pages'], args = process.argv.slice(2), named = args.filter((a) => PARTS.includes(a)), rest = args.filter((a) => !PARTS.includes(a)), list = named.length ? named : PARTS;
const began = performance.now(), sum = { passed: 0, failed: 0, waiting: 0, later: 0 }; let work = 0, left = list.length, wrong = false;

list.forEach((part) => {
  const kid = spawn(process.execPath, [path.join(__dirname, part + '.js'), ...rest], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
  [kid.stdout, kid.stderr].forEach((s) => s.on('data', (d) => { out += d; }));
  kid.on('close', (code) => {
    const lines = out.trimEnd().split('\n'), last = lines[lines.length - 1] || '', n = (w) => +((last.match(new RegExp('(\\d+) ' + w)) || [])[1] || 0), told = /\d+ passed/.test(last);
    Object.keys(sum).forEach((k) => { sum[k] += n(k); }); work += +((last.match(/([\d.]+)s of work/) || [])[1] || 0); if (code || !told) wrong = true;
    if (told && !n('passed') && !n('failed') && !n('waiting') && !n('later')) { if (!--left) end(); return; }      // no test with that word in here
    console.log('\n' + '='.repeat(20) + ' ' + part + '\n' + lines.join('\n') + (told ? '' : '\n        this part fell over (code ' + code + ')')); if (!--left) end();
  });
});
function end() {
  console.log(`\n${sum.passed} passed, ${sum.failed} failed${sum.waiting ? ', ' + sum.waiting + ' waiting' : ''}${sum.later ? ', ' + sum.later + ' for later' : ''}  (${((performance.now() - began) / 1000).toFixed(1)}s, ${work.toFixed(0)}s of work, ${process.versions.bun ? 'bun' : 'node'})`);
  process.exitCode = wrong ? 1 : 0;
}

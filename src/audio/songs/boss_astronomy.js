/* THE EVENT HORIZON — "No Tardies, No Exits". F sharp minor, 132. Very big, very polite, and it gives parties. Nobody has ever left one.
 *
 * Somebody whistles across the dark to find out if there is anybody there. There is. The bass says it back, four floors down, bent, and the whistle slides into it:
 *   IS a-ny-bo-dy HOME?   C# F# E F# C# | A (and down)   BWOM bwom bwo-bwom BWOM
 *   and once more, higher C# F# E F# A | G (and down)    then the whole sky tips over:   D. C# A F# | F. D A F | G#. F# E# G# | F#
 * That is the round: one bar out, one bar back. The even bars belong to the bass, everybody else is out of its way. In between it is a space disco.
 * "orbit" goes round: F#m D Dm Bb Bbm Gb F#m, one voice moves one half step a bar until it is home again, and two bells circle the ears in threes and in fives.
 * The bridge is a waltz, because that is what one plays in a space station. A major, the same words, and after every line two small plinks. It is an excellent host.
 * The last two plinks it does itself.
 * Round two, the ring opens. C minor, as far from home as there is, at half speed, because time runs slower down there: now the hole sings the tune, every note
 * twice as long, with a choir in it, and the whistle answers from outside, still at the old speed. Then the stars go out: the call loses a note every time it is made.
 * Then the slingshot: A minor, 144, everybody at once.
 *   0.0  disco drums, bass, whistle, horn     0.2 choir     0.35 sixteenths     0.42 strings     0.55 brass, claps     0.65 taikos     0.8 double time
 * Form: call 2 | A 8 | A2 8 | orbit 8 | waltz 16 (three beats), back to A (40) || maw 2 | deep 16 | stars 8 | sling 8 | sling2 8, back to deep (40)
 */
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.boss_astronomy = {
    name: 'No Tardies, No Exits', bpm: 132, beats: 4, key: 'F# minor', space: 'hall', gain: -1,
    delay: { time: 0.75, fb: 0.34, lp: 2800, hp: 500 }, tone: [6000, 19500], lift: 'kit:c',
    pump: { by: 'kit:k', depth: 0.4, rel: 0.16 },
    chords: {
      call: 'F#m | %',
      A: 'F#m | D | F#m | G | D | Dm | C#7 | F#m',
      A2: 'F#m | D | F#m | G | D | Dm | C#7 | F#m . C#7 .',
      orbit: 'F#m | D | Dm | Bb | Bbm | Gb | F#m | C#7',
      waltz: 'A | % | % | E7 | Bm | % | % | E7 | A | A7 | D | Dm | A/E | E7 | A | C#7',
      maw: 'G7 | %',
      deep: 'Cm | % | Ab | % | Cm | % | Db | % | Ab | % | Abm | % | G7 | % | Cm | %',
      stars: 'Cm9 | % | Abmaj7 | % | Ab9 . G7b9 . | Cm9 | F#m7b5 | E7',
      sling: 'Am | F | Am | Bb | F | Fm | E7 | Am . E7 .',
      sling2: 'Am | F | Fm | Db | C#m | A | Am | G7',
    },
    pat: {
      /* ---- is anybody home */
      call: 'C#5 - F#5 - E5 F#5 C#5 - | A4/> - - - - . . .',
      tune: 'C#5 - F#5 - E5 F#5 C#5 - | A4/> - - - - . . . | C#5 - F#5 - E5 F#5 A5 - | G5/> - - - - . . . | D6! - - C#6 A5 - F#5 - | F5! - - D5 A5 - F5 - | G#5! - - F#5 F5 - G#5 - | F#5/> - - - - . . .',
      tune2: 'C#5 - F#5 - E5 F#5 C#5 - | A4/> - - - - . . . | C#5 - F#5 - E5 F#5 A5 - | G5/> - - - - . . . | D6! - - C#6 A5 - F#5 - | F5! - - A5 D6 - F6 - | F6! - - E6 C#6 - G#5 - | F#5/> - - - - . . .',
      /* ---- yes */
      swal: '. | A1! - D2/ - C#2/ D2/ A1/ - | . | D2! - G2/ - F#2/ G2/ D2/ - | . | . | . | C#2! - F#2/ - E2/ F#2/ F#1/ -',
      swal2: '. | A1! - D2/ - C#2/ D2/ A1/ - | . | D2! - G2/ - F#2/ G2/ D2/ - | . | . | . | C#2! - F#2/ - F2/ C#2/ C#1/ -',
      bone: '. | A2! - D3/ - C#3 D3/ A2/ - | . | D3! - G3/ - F#3 G3/ D3/ - | . | . | . | C#3! - F#3/ - E3 F#3/ C#3/ -',
      first: '. | C#2! - F#2/ - E2/ F#2/ F#1/ -', firstB: '. | C#3! - F#3/ - E3 F#3/ F#2/ -',
      disco: 'R! R^ R R^ R R^ R nb', discoR: 'R! . . . . . . .', discoB: 'R! R^ R R^ 5 5^ nb nb^',
      /* ---- one voice, one half step, once a bar */
      wheel: 'C#5 - - A4 - - F#4 - | D5 - - A4 - - F#4 - | D5 - - A4 - - F4 - | D5 - - Bb4 - - F4 - | Db5 - - Bb4 - - F4 - | Db5 - - Bb4 - - Gb4 - | C#5 - - A4 - - F#4 A4 | C#5! - - F5! - - G#5! -',
      wheelA: 'E5 - - C5 - - A4 - | F5 - - C5 - - A4 - | F5 - - C5 - - Ab4 - | F5 - - Db5 - - Ab4 - | E5 - - C#5 - - G#4 - | E5 - - C#5 - - A4 - | E5 - - C5 - - A4 C5 | D5! - - F5! - - B5! -',
      lean: 'R^! R/ - - R - R^/ -',
      three: 'x3 . . x5 . . x4 . | . x3 . . x5 . . x4 | . . x3 . . x5 . . | x4 . . x3 . . x5 . | . x4 . . x3 . . x5 | . . x4 . . x3 . . | x5 . . x4 . . x3 . | . x5 . . x4 . . x3', threeT: 'x3 . . x5 . . x4 . | . x3 . . x5 . . x4', fiveT: 'x6 . . . . x5 . . | . . x6 . . . . x5', five: 'x6 . . . . x5 . . | . . x6 . . . . x5 | . . . . x6 . . . | . x5 . . . . x6 . | . . . x5 . . . . | x6 . . . . x5 . . | . . x6 . . . . x5 | . . . . x6 . . .',
      /* ---- please, have a seat */
      waltz: 'E5 - A5 | G#5 A5 E5 | C#5 - - | . . . | F#5 - B5 | A#5 B5 F#5 | D5 - - | . . . | E5 - A5 | G5 A5 C#6 | F#6 - - | F6 - D6 | C#6 - A5 | B5 - G#5 | A5 - - | . . .',
      plink: ". | . | . x4+x5' x4+x5' | . x4+x5' x4+x5' | . | . | . x4+x5' x4+x5' | . x4+x5' x4+x5' | . | . | . x4+x5' x4+x5' | . x4+x5' x4+x5' | . | . | . x4+x5' x4+x5' | .", bwom: ". | . | . | . | . | . | . | . | . | . | . | . | . | . | . | . C#2! C#1/!",
      bwomB: ". | . | . | . | . | . | . | . | . | . | . | . | . | . | . | . C#3! C#2/!",
      um: 'R . .', um2: 'R . . | 5v . .', pah: ". x' x'", under3: 'x@3', wz: { k: 'x.....|......', h: '..x.x.', b: '......' }, sock: { f: 'x.....|......|......|......|......|......|......|......' },
      /* ---- what it says when it stops being polite. The same tune, but down there a second takes two */
      deep: 'G4! - - - C5! - - - | Bb4 - C5 - G4 - - - | Eb4/> - - - - - - - | . . . . . . . . | G4! - - - C5! - - - | Bb4 - C5 - Eb5 - - - | Db5/> - - - - - - - | . . . . . . . . | Ab5! - - - - - G5 - | Eb5 - - - C5 - - - | B4! - - - - - Ab4 - | Eb5 - - - B4 - - - | D5! - - - - - F5 - | B4 - - - D5 - - - | C5/! - - - - - - - | - - . . . . . .',
      small: '. | . | . . . . . . . . | G5 - C6 - Bb5 C6 G5 - | . | . | . | Ab5 - Db6 - C6 Db6 Ab5 - | . | . | . | . | . | . | . | G5 - C6 - Bb5 C6 G5 -',
      
      crawl: 'R^! R/ - - - - - - | - - R - - - nb -', crawl2: "R^! R/ - - R . R R | . . R - R^/ - nb/ -",
      /* ---- the stars go out */
      out: 'G5 - C6 - Bb5 C6 G5 - | G5 - C6 - Bb5 C6 . . | G5 - C6 - Bb5 . . . | G5 - C6 - . . . . | . | G5 - - - . . . . | . | .',
      fallen: '. | . | . | . | C6 - Bb5 Ab5 Gb5 Eb5 D5 B4 | C5 - - - . . . . | . | .',
      star: "x1 x3 x2 x5 x4 x6 x3 x5 | x1 x3 . x5 x4 x6 x3 x5 | x1 x3 . x5 x4 . . x5 | x1 . . x5 x4 . . . | . | . | x1' x2' x1' x2' x1' x2' x1' x2' | x1' x2' x3' x4' x1' x2' x3' x4'",
      /* ---- out of there */
      sling: 'E5 - A5 - G5 A5 E5 - | C5/> - - - - . . . | E5 - A5 - G5 A5 C6 - | Bb5/> - - - - . . . | F6! - - E6 C6 - A5 - | Ab5! - - C6 F6 - Ab6 - | G#6! - - F#6 E6 - B5 - | A5/> - - - - . . .',
      slingL: 'E4 - A4 - G4 A4 E4 - | C4/> - - - - . . . | E4 - A4 - G4 A4 C5 - | Bb4/> - - - - . . . | F5! - - E5 C5 - A4 - | Ab4! - - C5 F5 - C5 - | B4! - - A4 G#4 - B4 - | A4/> - - - - . . .',
      swalA: '. | C2! - F2/ - E2/ F2/ C2/ - | . | F2! - Bb2/ - A2/ Bb2/ F2/ - | . | . | . | E2! - A2/ - G#2/ E2/ E1/ -', boneA: '. | C3! - F3/ - E3 F3/ C3/ - | . | F3! - Bb3/ - A3 Bb3/ F3/ - | . | . | . | E3! - A3/ - G#3 E3/ E3 -',
      /* ---- the rest of the sky */
      run: 'x1 x2 x3 x4 x3 x2 x1 x2 x3 x4 x5 x4 x3 x4 x3 x2', runT: 'x1 x2 x3 x4 x3 x2 x1 x2 . . . . . . . .', hum: 'x', bed: 'R', aah: '. | x:7 | . | x:7 | x:5 | x:6 | x:7 | x:8', chop: ". x' . x' . x' . x'", hit: "x'! . . x' . . x' .", hits: "x'! . . . . . . . | . | x! - - - - - - - | .", hitE: "x'! . x'! . x'! x'! x'! x'!",
      /* ---- drums. trap: k 808 s l h o c t1 t2 r */
      disco4: { k: 'X...x...x...x...', s: '....X.......X...', o: '..x...x...x...x.', h: 'x...x...x...x...' }, disco4b: { k: 'X...x...x...x...', s: '....X.......X..o', l: '....x.......x...', o: '..x...x...x...x.', h: 'x..xx..xx..xx..x' }, disco5: { k: 'X..xX..xX..xX.xx', s: '....X..o....X..o', l: '....x.......x...', o: '..x...x...x...x.', h: 'xoxoxoxoxoxoxoxo' }, back: { k: 'X...x...x...x...', h: '....o.......o...' }, fill: { k: 'X...x...x...x...', s: '....X...o.xxXXXX', t1: '........x..x....' },
      half: { k: 'X.........x.....|x.....x...x....x', s: '........X.......', h: 'x.o.x.o.x.o.xoxo|x.o.x.o.x.o.xooo' }, halfB: { k: 'X.....x...x.....|x.....x...x.x..x', s: '........X.......|........X.....oo', h: 'xoxoxoxoxoxorrxo|xoxoxoxoxoxoxoro' }, crash: { c: 'X...............|................|................|................' }, one: { k: 'X...............', c: 'X...............' },
      roll: { s: 'o...o...o...o...|o.o.o.o.xxxxXXXX', k: 'x...x...x...x...|x...x...x.x.x.x.' }, off: { k: 'x.......x.......' },
      /* orch: D d i drums, B boom, y reverse cymbal, v riser, G gong */
      war: { D: 'X...............|......x...x.x.xx', d: '....o..o....o..o|..o.....o..o.o..' }, warL: { D: 'X.........x.....|x.....x...x...xx', d: '....o..o......oo|..o..o......o.o.' }, warE: { D: 'x.....x...x...xx', d: '..o..o......o.oo' }, boom: 'B! . . .', gong: 'G! . . .', suck: '. . . y', riser: 'v | -',
      /* the desk, far below */
      desk: { p: '..o...o.o.o...oo|..o...o.oo..o.o.' }, tick: { t: 'x.......o.......', p: '....o.......o...' }, knocks: { k: 'x..x..x.x.......|................|................|................' }, drop: { e: '........x.......' },
    },
    tracks: {
      kit: { inst: 'trap', vol: -1, rev: 0.05, vel: 0.85, mix: { h: -5, o: -5 } },
      bass: { inst: 'synbass', vol: -2.5, reg: 'F#1', mono: true, vel: 0.8, pump: true, eq: [['pk', 260, 0.9, -3]] },
      hole: { inst: 'growl', vol: 0, reg: 'F#1', mono: true, legato: true, glide: 130, vel: 0.88, eq: [['pk', 280, 0.9, -2]] },
      bone: { inst: 'trombone', vol: -1, pan: -0.14, rev: 0.2, mono: true, legato: true, glide: 130, vel: 0.85, eq: [['pk', 330, 0.9, -2]] },
      whis: { inst: 'whistle', vol: 0.5, pan: 0.04, rev: 0.26, dly: 0.12, mono: true, legato: true, glide: 170, vel: 0.8 },
      horn: { inst: 'horn', vol: -1, pan: -0.16, rev: 0.22, oct: -1, vel: 0.85, legato: true, glide: 120, eq: [['pk', 380, 0.9, -2]] },
      str: { inst: 'strings', vol: -1.5, ivol: [-1, 1], pan: 0.14, rev: 0.22, vel: 0.8, legato: true, glide: 130, in: 0.42, eq: [['pk', 380, 0.9, -2]] },
      mass: { inst: 'choir', vol: 0, rev: 0.28, vel: 0.95, legato: true, glide: 160, eq: [['pk', 350, 0.9, -3]] },
      choir: { inst: 'choiroo', vol: -4, rev: 0.26, reg: ['F#3', 'E4'], voices: 3, vel: 0.75, legato: true, in: 0.18, pump: true, eq: [['pk', 330, 0.9, -4]] },
      brass: { inst: 'brass', vol: -1.5, pan: 0.1, rev: 0.18, reg: ['C#3', 'C#4'], voices: 3, vel: 0.85, in: 0.55, eq: [['pk', 300, 0.9, -3]] },
      arp: { inst: 'pluck', vol: -1.5, pan: -0.36, rev: 0.16, dly: 0.12, reg: ['F#4', 'F#5'], voices: 3, vel: 0.65, in: 0.33, pump: true },
      bell3: { inst: 'fmbell', vol: -2, pan: -0.4, rev: 0.28, dly: 0.12, reg: ['F#4', 'F#5'], voices: 3, vel: 0.62 },
      bell5: { inst: 'fmbell', vol: -2.5, pan: 0.4, rev: 0.28, dly: 0.12, reg: ['F#4', 'F#5'], voices: 3, vel: 0.62 },
      bed: { inst: 'void', vol: -9, rev: 0.1, reg: 'F#2', vel: 0.8, pump: true, eq: [['pk', 260, 0.8, -4]] },
      war: { inst: 'orch', vol: -4, rev: 0.14, vel: 0.85 },
      fx: { inst: 'orch', vol: -4, rev: 0.24, vel: 0.85 },
      desk: { inst: 'school', vol: -1, pan: 0.42, rev: 0.22, vel: 0.72 },
    },
    sections: {
      call: { bars: 2, chords: 'call', play: { whis: 'call', horn: 'call', bed: 'bed', hole: 'first', bone: 'firstB', bell3: 'threeT', bell5: 'fiveT', kit: '~ one', fx: ['boom', 'suck boom&gong'], desk: '~ drop' }, vol: { whis: 1 } },
      A: { bars: 8, chords: 'A', auto: { all: { vol: [-1.2, -0.6] } }, play: { whis: 'tune', horn: 'tune', str: { 0.55: 'tune' }, bass: 'disco discoR disco discoR disco*3 discoR', hole: 'swal', bone: 'bone', kit: { 0: 'disco4&crash', 0.55: 'disco4b&crash', 0.82: 'disco5&crash' }, choir: 'aah', arp: 'run runT run runT run*3 runT', bed: 'bed', brass: '~*4 hit*3 ~', war: { 0.72: 'war' }, bell3: 'three', desk: 'desk' } },
      A2: { bars: 8, chords: 'A2', play: { whis: 'tune2', horn: 'tune2', str: 'tune2', bass: 'discoB discoR discoB discoR discoB*3 discoR', hole: 'swal2', bone: 'bone', kit: { 0: 'disco4*7 fill', 0.45: ['disco4b*7 fill', 'crash'], 0.82: ['disco5*7 fill', 'crash'] }, choir: 'aah', arp: 'run runT run runT run*3 runT', bed: 'bed', brass: 'hit ~ hit ~ hit*3 ~', war: { 0.65: 'war' }, bell3: 'three', bell5: 'five', desk: 'desk' } },
      orbit: { bars: 8, chords: 'orbit', auto: { bell3: { pan: [-0.6, 0.6] }, bell5: { pan: [0.6, -0.6] } }, play: { str: { 0: 'wheel' }, horn: 'wheel', whis: 'wheel', hole: 'lean', kit: { 0: 'disco4&crash', 0.5: 'disco4b*7 fill', 0.82: 'disco5*7 fill' }, choir: 'hum', bell3: 'three', bell5: 'five', arp: 'run', brass: 'hit', war: { 0.65: 'warL' }, desk: 'desk&knocks', fx: '~*7 suck' }, vol: { hole: -2, bell3: 3, bell5: 3 } },
      waltz: { bars: 16, beats: 3, bpm: 174, key: 'A major', chords: 'waltz', auto: { all: { vol: [2, 2] } }, play: { str: { 0: 'waltz' }, whis: 'waltz', bass: 'um2', bell3: 'plink', arp: { 0: 'plink' }, brass: { 0: '~' }, horn: '~', choir: { 0: 'under3' }, kit: { 0: 'wz', 0.75: 'wz' }, desk: 'sock', hole: 'bwom', bone: 'bwomB' }, vol: { bell3: 5, choir: 2, desk: 3, whis: -1.5, str: -1, kit: -3 } },
      /* ---- round two */
      maw: { bars: 2, key: 'C minor', chords: 'maw', play: { hole: 'G2! - - - G1/ - - - | - - - - D2 - G1 -', bone: 'G3! - - - G2/ - - - | - - - - D3 - G2 -', mass: 'x:9 | x:9', fx: ['boom&gong ~', '~ suck'], kit: 'one', war: '~ warE', bell3: 'x6 x5 x4 x3 x2 x1 . . | .', bed: 'bed' } },
      deep: { bars: 16, key: 'C minor', chords: 'deep', play: { mass: 'deep', horn: 'deep', str: { 0.5: 'deep' }, whis: 'small', hole: { 0: 'crawl', 0.6: 'crawl2' }, kit: { 0: 'half&crash', 0.6: 'halfB&crash' }, brass: 'hits', bed: 'bed', war: { 0: 'war', 0.75: 'warL' }, bell3: 'three', bell5: 'five', desk: 'tick', fx: 'boom ~*7 boom ~*6 suck' }, vol: { horn: 2, whis: 1, bell3: -2, bell5: -2 } },
      stars: { bars: 8, key: 'C minor', chords: 'stars', auto: { all: { vol: [3, 0] } }, play: { whis: 'out', bell3: 'star', bell5: 'fallen', bed: 'bed*6 ~*2', choir: { 0: 'hum*4 ~ hum ~*2' }, kit: 'off ~*5 roll', desk: 'tick*6 ~*2', fx: 'boom ~*5 riser', hole: '~*6 bed*2', war: '~*7 warE', arp: '~*6 run*2', brass: '~*7 hitE' }, vol: { bell3: 3, bell5: 2, hole: -4 } },
      sling: { bars: 8, key: 'A minor', bpm: 144, chords: 'sling', play: { whis: 'sling', horn: 'sling', str: { 0: 'sling' }, mass: 'slingL', bass: 'discoB discoR discoB discoR discoB*3 discoR', hole: 'swalA', bone: 'boneA', brass: 'hit ~ hit ~ hit*3 ~', kit: { 0: 'disco4b*7 fill', 0.4: ['disco4b*7 fill', 'crash'], 0.78: ['disco5*7 fill', 'crash'] }, arp: 'run runT run runT run*3 runT', bell3: 'three', war: { 0.6: 'warL' }, desk: 'desk', fx: 'boom ~*7' }, vol: { mass: -3 } },
      sling2: { bars: 8, key: 'A minor', bpm: 144, chords: 'sling2', auto: { bell3: { pan: [-0.6, 0.6] }, bell5: { pan: [0.6, -0.6] } }, play: { whis: 'wheelA', horn: 'wheelA', str: { 0: 'wheelA' }, mass: 'wheelA', hole: 'lean', brass: 'hit*7 hitE', kit: { 0: 'disco4b*7 fill', 0.4: ['disco4b*7 fill', 'crash'], 0.78: ['disco5*7 fill', 'crash'] }, arp: 'run', bell3: 'three', bell5: 'five', war: { 0.6: 'warL' }, desk: 'desk&knocks', fx: '~*7 suck' }, vol: { mass: -3, hole: -2 } },
    },
    theme: { inst: 'whistle', tune: "C#5@2 F#5@2 E5 F#5 C#5@2 | A4@4 . . . . | C#5@2 F#5@2 E5 F#5 A5@2 | F#5@4 . . . ." },
    form: 'call A A2 orbit waltz maw deep stars sling sling2', loop: 'A', rounds: 'call:A maw:deep', count: 'fmbell', voice: 'whis horn str mass',
    sting: {
      score: { q: 4, len: 1, play: [['fmbell', 'x3:6 x4:6 x5:7 x6:9', -4, { reg: ['F#4', 'F#5'] }]] },
      combo: { q: 2, len: 2, play: [['trumpet', '5:9 b5:8 4:8 3:8 R:9 - - .', -5, { reg: 'F#4', mono: 1 }], ['fmbell', 'x1 x2 x3 x4 x5 x6 x7 x8!', -6, { reg: ['F#4', 'F#5'] }], ['orch', '. . . . D!+c . . .', -4]] },
    },
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));

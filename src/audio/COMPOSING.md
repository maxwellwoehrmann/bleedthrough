# Composing for TIC TAC GO

One file per song: `src/audio/songs/<id>.js`, which sets `BT.Songs.<id>`. No samples, no imports, plain script. The engine renders only the notes and velocities your song uses, so range and instrument count are what cost load time.

The game never asks for a song but for a place, `A.music('class', {period: 3, flavour: 'math'})`, and the first song of this list that has been written plays there (`PLACES` in engine.js):

| place | song, then who stands in for it | heard |
|---|---|---|
| `title` | `title` | first thing in the morning, seconds only |
| `bring` | `bring`, title | the bed with the twelve things. The title simply goes on |
| `kinder` | `kinder`, reward, title | once in a lifetime |
| `map` | `map`, hall, title | five times a period, ten seconds each |
| `class` period 1 to 4 | `class`, `class2`, `class3`, `class4`, and each other. Summer School goes round again | nine or ten fights a day, a minute each |
| `detention` | `detention`, class4, class | up to four times a day |
| `study` period 1 to 4 | `study`, `study2`, `study3`, `study4`, reward | half a minute |
| `event` | `event`, hall, map | half a minute |
| `stall` (or `eddie`, `shop`) | `stall`, title | a minute |
| `reward` (or `desk`) | `reward`, study | after every fight, ten seconds |
| `boss_<id>` (or `boss`) | that song, boss_myth | once each, two minutes |
| `hall`, and `map` in period 5 | `hall`, map | the long hallway before the principal |
| `death`, `victory` | the same | once a day, one of them |

A new file also needs a line in `index.html`.

Who sings where, so that no two neighbours have the same voice. The map is everybody's neighbour, `reward` is that of everybody who fights:

| `title` trumpet | `kinder` toy piano, kazoo | `map` nylon guitar | `reward` kalimba, celesta, harp |
|---|---|---|---|
| `class` mute, choir under its breath | `class2` organ, trombone | `class3` bassoon and twang guitar | `class4` twang guitar, whistle |
| `detention` whoever sits there, harmonica | `stall` trombone | `event` clarinet, mute, xylophone, music box, bassoon | `study` the class it dozes off from |
| `hall` whistle | `boss_principal` brass | `death` kazoo | `victory` brass, children |

Keys and tempi do not have to match. The old song is 15 dB down when the new one passes it, so B minor next to C minor is a change of room, not a wrong note.

Start by reading `songs/title.js` (melody-led, swung), `songs/class.js` (long-play loop that builds with intensity) and `songs/boss_myth.js` (big). Copying one and replacing everything is the fastest way in.

## What a finished song is

- A tune somebody can hum after one round. Two bars, a shape, an answer. Write it before anything else.
- At least 48 bars before it repeats, with real sections. `lint.mjs` prints the count.
- Three or more intensity stages. 0 must sound finished on its own, 1 must feel like trouble.
- One idea that belongs to that subject only: an instrument, a scale, a rhythm, a joke.
- Boss songs: 120 to 170 bpm, a melody by bar 8 that is there from intensity .4 on, and a section that drops nearly everything out before the last push.

## A complete small song

```js
(function (BT) {
  'use strict';
  BT.Songs = BT.Songs || {};
  BT.Songs.example = {
    name: 'Pop Quiz', bpm: 120, beats: 4, key: 'A minor', swing: 0.58, space: 'class', gain: 4,
    lift: 'drums:c',
    chords: { A: 'Am9 | % | Fmaj7 | E7b9', B: 'Dm9 | G13 | Cmaj7 | E7#9 . . Bb7' },
    pat: {
      tune: "E5 - [D5 C5] A4 - . C5 D5 | E5> - . . . . . . | F5 - [E5 D5] C5 - . A4 C5 | B4 - G#4 - E4 - . .",
      answer: '. | . . . . E4 G4 A4 C5 | . | . . . . . D5 C5 B4',
      line: "R . R' 5v | R . 5 nb | R . R' 5 | R 3 5 nb",
      comp: ". x' . x' | . x' . [. x']",
      beat: { k: 'x...x...', s: '....x...', h: 'x.xox.xo' },
      busy: { k: 'x..xx...', s: '....x..o', h: 'xoxoxoxo', o: '.......x' },
    },
    tracks: {
      bass: { inst: 'upright', vol: -3, reg: 'A1', mono: true },
      lead: { inst: 'clarinet', vol: 0, rev: 0.2, mono: true, legato: true },
      reply: { inst: 'pizz', vol: -3, pan: 0.3, rev: 0.2, in: 0.2 },
      keys: { inst: 'epiano', vol: -8, pan: -0.3, reg: ['E3', 'E4'], voices: 4, in: 0.35, enter: 2 },
      drums: { inst: 'jazz', vol: -2, rev: 0.1 },
    },
    sections: {
      A: { bars: 8, chords: 'A', play: { bass: 'line', lead: 'tune', reply: 'answer', keys: 'comp', drums: { 0: 'beat', 0.6: 'busy' } } },
      B: { bars: 8, chords: 'B', play: { bass: 'line', reply: 'answer', keys: 'comp', drums: 'busy' } },
    },
    form: 'A B A', loop: 'A',
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
```

Sixteen of those bars are new, so it is a sketch and not a song yet.

## The format

### Song fields

| field | meaning |
|---|---|
| `name, bpm, beats, key` | `key: 'D minor'`. Everything the thumb does is tuned to it: tic, tac, the count of a GO, fanfares and stingers |
| `swing, swingUnit` | .5 straight, .58 lazy, .667 triplet. Unit 8 (default) or 16. Written triplets are left alone |
| `space` | reverb for `rev` sends: `tile` bathroom, `class` wood, `hall` huge, `plate` smooth |
| `delay` | `{ time: beats, fb, lp, hp }`, a tempo-synced ping-pong for `dly` sends |
| `gain` | dB trim for loudness. Set it last |
| `tone` | `[hz, hz]`, a lowpass over the whole song at intensity 0 and 1 |
| `pump` | `{ by: 'drums:k', depth: .3, rel: .16 }`. Tracks with `pump: true` dip on those hits |
| `lift` | `'drums:c'`, a hit on the bar line when intensity jumps up |
| `chords, pat, tracks, sections` | named parts, below |
| `form, loop` | `'intro A A2 B'` and the section to return to. Put the intro before it |
| `starts` | `'intro hide A2'`: where to begin the first, second, third time the song is put on in a day. For songs that come back all day. `A.music('map', {row: 3})` asks for the fourth one, however often it was played |
| `count` | `'harpsi'`: the instrument that counts along when a GO is added up in this world. Take a plucked or struck one the song already plays |
| `voice` | `'ask tell clar'`: the tracks that sing. They step back while a guest does. Without it: every `mono` track that is no bass |
| `rounds` | `'intro:A up:X'`: somebody who gets up again. Round one begins at `intro` and repeats from `A`, round two begins at `up` and repeats from `X`; each round owns the sections of the form up to where the next one begins. `A.stinger('phase')` goes on to the next, on a beat: write the first bar of that round for the roar. `A.music(id, {round: 2})` picks a fight up again |
| `flavour` | `{ track: 'hum', math: 'harpsi', history: { inst: 'trumpet', vol: -1.5 } }`: one track that changes its instrument with `A.music('class', { flavour: 'math' })`. An entry may also be a function that gets the song and gives back another one |
| `theme` | boss songs only: `{ inst, vol, oct, tune }`, the two to four bars everybody knows him by (`ghost` is the old name of it). See "Upstairs" |
| `sting` | replace any default stinger: `{ score: { q: slots per beat, len: beats, roman: 'V7 I', play: [[inst, pattern, vol, opts]] } }` |

### Chords

Bars split with `|`. A bar divides evenly between its entries, `.` holds, `%` repeats the bar: `'Bb7 . A7b9 .'` is two beats each. A progression shorter than its section repeats.

Understood: `D Dm D5 D6 Dm6 Dm6/9 D7 Dmaj7 Dm7 Dm(maj7) D9 Dm11 D13 D7b9 D7#9 D7#11 D13sus Dsus2 Dsus4 Dadd9 Dm7b5 Ddim Ddim7 Daug D7alt Dm/C`.

### Patterns

A string is mini-notation. Each bar divides evenly by the number of items in it.

| write | get |
|---|---|
| `D4 Bb3 F#5` | notes |
| `.` and `-` | rest, hold the previous note |
| `[a b c]` | fit these inside one slot, so triplets are free |
| `a@3`, `a*4` | three slots wide, four repeats inside one slot |
| `C4+E4` | together |
| `\|`, `%` | bar line, repeat the previous bar |
| `R 3 5 7 9 b9 #11` | chord degrees above the track's `reg`. They follow the chords |
| `s0` to `s24` | semitones above the chord root |
| `n nb n# n5` | the next chord's root, a half step under it, over it, and its fifth. This is how a bass walks |
| `x` | the whole chord, voice-led from the previous one inside `reg` with `voices` notes |
| `x1 x2 x3 ..` | single notes of that voicing, bottom up, continuing into the next octave. Arpeggios |
| `k s h` | on a kit track, voice names |

Suffixes stack: `^` `v` octave up or down, `!` accent, `?` soft, `:7` loudness 1 to 9, `'` short, `_` overlap, `/` glide in, `<` scoop up in, `>` fall off, `~` shake, `=5` plays half the time.

An object is a drum grid, one character per step, any number of steps per bar: `{ k: 'x...x...|x..x....', h: 'o.x.o.xX' }`. `x` hit, `X` accent, `o` soft, `,` ghost, `r` roll of 4, `3` roll of 3. An array layers several patterns.

### Playing patterns

`play: { bass: 'riff*3 fill', lead: '~*4 tune', kit: 'beat&shaker' }`: names in a row, `*n` repeats, `~` is a silent bar, `&` layers. It repeats to fill the section. An object chooses by intensity at each bar line: `{ 0: 'beat', 0.6: 'busy' }`. An inline pattern also works.

### Track fields

| field | meaning |
|---|---|
| `inst, vol, pan` | dB. Instruments are matched in loudness, so 0 is loud, -6 sits back, -12 is a colour |
| `rev, dly` | sends, 0 to 1. .1 close, .25 present, .5 far |
| `vel` | base loudness .75. It changes the timbre, not only the level |
| `reg` | `'E1'` for degrees, `['C3', 'C5']` for voicings |
| `voices, open` | chord size, spread voicing |
| `in, out, enter` | intensity where the track comes in and leaves, always on a bar line. `enter: 4` waits for a multiple of 4 bars |
| `ivol, ilp` | `[dB, dB]`, `[hz, hz]` that follow intensity smoothly |
| `mono, legato, glide` | one voice, joined notes, slide time in ms |
| `strum, push, hum, swing` | ms between chord notes, ms late (minus is early), `{ t: ms, v }` looseness, own swing |
| `gate, att, rel, expr` | length factor, attack and release in s, swell on long notes |
| `lp, hp, eq, drive` | `eq: [['pk', 330, 0.8, -3], ['hs', 3000, 0.7, 2]]` |
| `trem, chorus, pump` | `{ rate, depth }`, 0 to 1, true |
| `oct, harm` | transpose in octaves, double in scale thirds (1) or thirds and fifths (2) |
| `mix, dyn` | `{ k: -2 }` per kit voice, dB between silent and loud |

Section fields: `bars, chords, play`, `key` when the section lives somewhere else than the song, `vol: { track: dB }`, `bpm`, and `auto: { track or all: { vol: [dB, dB], lp: [hz, hz], rev: [a, b], pan: [a, b] } }`, which moves across the section.

## Instruments

Ranges are MIDI numbers (60 is C4). The best third of each range is in the notes.

| inst | range | good for |
|---|---|---|
| `upright` | 26-62 | jazz, sneaking, walking. Best E1 to D3 |
| `synbass` `sub` `acid` `growl` | 26-60 24-50 28-72 24-55 | round synth bass, pure floor, squelch, snarling boss riffs |
| `tuba` `bassoon` | 24-58 34-74 | comic weight, sulking bass lines, answers |
| `chug` `power` | 26-50 26-57 | palm-muted and ringing power chords. One written note is the whole chord, so give them roots |
| `dist` `lead` | 28-72 45-88 | single-note riffs, singing guitar solos |
| `gtr` `surf` `nylon` `banjo` | 38-84 38-81 40-84 48-86 | clean strums, tremolo twang, quiet warmth, hoedown |
| `harp` `harpsi` `pizz` `pluck` | 31-93 36-88 33-88 45-96 | gliss, baroque malice, tiptoeing, synth plucks |
| `piano` `honky` `epiano` | 28-96 31-96 33-91 | felt upright, bar-room, electric tines |
| `musicbox` `celesta` `glock` `kalimba` `toy` | 55-103 55-103 67-105 48-91 60-98 | lullabies gone wrong, sparkle, doubling a melody, thumb piano, a toy piano nobody tuned |
| `vibes` `marimba` `xylo` | 48-91 36-89 60-103 | cool chords, woody pulse, bones |
| `fmbell` `tubular` `timp` | 48-98 48-84 36-60 | glassy bells, cathedral, drama on two notes |
| `strings` `trem` `spicc` | 33-96 36-93 33-93 | sustained section, nervous shimmer, fast driving bows |
| `brass` `stab` `trombone` `horn` `trumpet` `mute` | 34-82 34-82 34-72 36-77 52-86 53-86 | section, short punches, slides with `/` and `>`, noble lines, fanfare, noir lead |
| `clarinet` `oboe` `flute` `whistle` `kazoo` | 50-91 58-90 59-98 67-100 50-80 | sly answers, lament, air, a lonely tune, disrespect |
| `harmonica` `recorder` `cello` | 57-93 60-98 36-77 | the back stairs, second grade, one man with a mop |
| `choir` `choiroo` `chant` | 40-84 40-84 38-76 | open "ah", closed "oo", short shouted syllables |
| `theremin` `saw` | 48-96 55-91 | ghosts. `saw` is a musical saw. Always `mono` with `glide` |
| `organ` `accordion` `harmonium` | 28-90 41-91 36-86 | gothic, carnival, church basement |
| `pad` `glass` `void` | 36-88 48-96 24-72 | warm bed, cold shimmer, deep space |
| `sawlead` `square` `pulse` `tri` `nes` | 40-96, others 36-100 | synth lead, chip voices |

Kits, with voice names:

| kit | voices |
|---|---|
| `jazz` | `k` kick `s` snare `g` ghost `b` brush sweep `x` stick `h` hat `p` pedal hat `o` open `r` ride `e` ride bell `c` crash `t1 t2 t3` toms `n` finger snaps `n1` one snap |
| `rock` | `k s g x h p o r e c t1 t2 t3`, `z` china, `m` tambourine, `l` claps, `w` cowbell |
| `trap` | `k` 808-style kick `s` snare `l` clap `h` hat `o` open `r` rim `c` crash `t1 t2` toms `q` zap |
| `orch` | `D d i` taikos big to small, `f` sticks, `b` bass drum, `s` snare, `a` anvil, `G` gong, `c` cymbals, `w` whip, `e` triangle, `r` ratchet, `B` boom, `k` big kick, `l` clap, `t1 t2 t3` concert toms, `m j h` shakers from long to short, `y` reverse cymbal and `v` riser (both end exactly where their slot ends) |
| `school` | `p q` pencil, `k` knock, `t` desk tap, `r` ruler, `L` locker, `c` chalk, `y` typewriter, `z` its bell, `s` stapler, `b` basketball, `w` whistle, `B` school bell, `n` finger snap, `f` paper swish, `m` candy shake, `e` a dropped pencil |
| `perc` | `s` shaker, `m j` tambourine tap and shake, `w v` wood blocks, `x` claves, `b` cowbell, `q1 q2 q3` bongo, conga, slap, `g` guiro, `l` claps, `e` triangle, `B` boom, `G` gong, `y v2` reverse cymbal and riser |

The `school` kit is the sound of this game. Almost every song should have some of it.

## Arranging for intensity

The game sets intensity from 0 to 1. Recorded over whole days, this is what really happens:

| where | intensity |
|---|---|
| title | .35 |
| map, hall, stall, study, event, reward, victory, death | .2, always |
| class | .2 in the first period, .36 in the last, plus .05 for every line that is lit, up to .16 when your hearts are low or the pad is used up, up to .5 for a few seconds after a big page. **Minus .06 for every turn that is held** |
| boss | .44 in the first period, .56 in the last, .2 more in round two, and up fast with every GO: in a good fight it is near the top half of the time |

So a boss is never heard at 0 or .1. Whatever makes it move has to be in by .4, and the way from .44 to 1 is where the stages belong. For the places at .2 everything that matters has to be in by .2.

Tracks enter on bar lines. For a class: bass, desk noises and the tune at 0, second voice at .2, chords at .35, busy drums at .5. For a boss: beat, bass and tune by .3, chords .4, doublings .55 to .65, brass and choir on top at .7, double time at .85. Below 200 Hz let only one track play at a time: when the growl comes in, send the tuba out (`out`) or give one of them `hp: 170`.

**Loud is not thick.** `lint.mjs --crowd 1` counts notes a second. Over 60 is a wall: nothing can be heard in it, not even the player. It is nearly always one culprit, a four-voice string pattern in sixteenths (4 x 8 = 32 notes a second). One part at a time may run in sixteenths, with one or two voices. When a faster one enters, give the old one an `out`. And let the engine room (guitars, growl, low strings) stop for two beats every second bar; the tune, its answer and the player's blows live there.

## Upstairs

Whoever waits at the top of the map is known from its first step, and he can be heard. When the map of a period is unfolded for the first time, his boss hums a few bars of his own tune in the next room, over whatever the map is playing (`A.music('map', {period, boss: 'gym'})` does it by itself, `A.hum('gym')` on demand). Half an hour later the same bars come at you with drums. It is written in `theme` of his song: his key, four beats to the bar, whatever his own metre is (waltzes go in triplets, `[F4 A4 F4]@2`, a bar of seven in eighths). The engine carries it over: his steps on our scale, our tempo, our swing, moved by octaves to where a phone can say it, a note that would rub goes to its neighbour, and he waits for the bar line that suits him best. While he hums, the `voice` tracks step back by 9 dB.

- Take the bars somebody would recognise with their head under a pillow: rhythm first, then shape. Pitches may move.
- A sequence that leaves the key (every fall a major third deeper) does not survive the journey. Write it out inside the key.
- `node tools/audio/guests.mjs --over map --show` lays every phrase over every bar of a song and counts what had to give way. Under 20% in the bar he chooses is good, over 30% find other bars. Rubs should be 0 or 1. `render.mjs song map --guests 6:gym` plays it.

## When the next turn is the last one

`A.sfx('lethal')`, asked for once a second, makes the music hold its breath: the drums stop, everything under 185 Hz makes room for a heart that beats on one and three, and the rest is heard through a door. A song needs to do nothing for that. But a song in which the drums carry the tune will be empty here, so do not write one.

## The song is not alone

The player makes two or three sounds every second on top of you, and they have the right of way. The engine sees to it, and it is worth knowing how:

- While a pen is on the paper, the band is dipped by 6 dB in one wide band around 2.6 kHz (`aside`). Do not fight for that band.
- **Lit.** As soon as three X's light up, whoever has the tune steps back by 8 dB, and something hums: the fifth of your key for the first line, the octave for the second, and on.
- **Held.** With the first turn somebody holds, the tune and the drums stop. Their chair is taken by a clock on the beat of your song, tic, tac, a little faster and nearer with every turn, and under it a note rises that never arrives. With the second turn a door is pushed to (1500 Hz), with the third the floor goes. Intensity falls as well, so what is left are your bass and your lowest stage: they have to be able to stand alone for half a minute.
- **GO.** Everybody stops, in three thousandths of a second. The count runs up the chord that was sounding, and the band is away until the page has arrived: a second and a half, up to three. It comes back **on a beat of yours**, all of it at once, with your `lift` hit and your `sting.score`. GO, GO, GO: it stays away until the last one, and there is one answer, `sting.combo`.
- **Their page.** The band looks away, and when the paper is on the glass it says something about it (`ouch` to `ouch4` in music.js, a different one every time).
- **The end.** A second of silence and falling paper. The fanfare (`sting.win`) begins with the last word on the page. When a boss falls the song is simply cut.

What follows for you:

- Bars must be regular. The band comes back on the grid, so a song that hides its beat makes the best moment of the game stumble.
- **Do not stop the whole band yourself**, except once in a long while and with a wink. The players hear dozens of real stops, and one that nothing on the page explains sounds like a fault. An early `boss_math` stopped dead every eight bars, and it was taken for a hiccup every time.
- `sting.combo` is the band's answer to the best thing that can happen. Two beats, loudest note on the beat, higher at the end than at the start.
- **The tune of the title is the tune of the thumb.** F d F d F . . A: the falling third is tic, tac (`draw_x1`, `draw_x2`, `clock_tic`, `clock_tac`, always on the chord that is sounding), and A, the fifth, is the button, `go_press`. In the default `sting.combo` a trumpet has the way down (5 b5 4 3 1) under everything that goes up. If you write your own, keep those five notes somewhere in it.
- Counting reads the chord that is sounding, so any harmony works, as long as `chords` tells the truth.

## What we got wrong first

- A clever process is not a tune. In `boss_art` the bars of the tune were cut up and glued in the wrong order, chords and all. That reads well, but nobody can tell a tune in the wrong order from a wrong tune. Now the tune keeps its order and every bar is played by somebody else. Break one thing at a time and leave the rest whole.
- Two parts sliding against each other are exciting in rhythm and ugly in pitch. Two guitars in an early `boss_geography` did it. What drifts apart in today's version are two drums.
- A tune in long notes at a slow pulse is a bass line. Give it the rhythm of something people say or march to (long short long short), and put the rests where the crew can shout.
- A tune below middle C is not there on a phone. Everything that sings needs a copy between C5 and C6, from the lowest intensity on (`oct: 1`, a second soft instrument, `l1&l1v`).
- Even notes all the way are monotonous whatever their pitches are. Let a tune limp in the odd lines and run in the even ones.
- Drums that never rest stop being heard. Give them eight bars off in every two minutes.
- The highest voice is the tune, whether you meant it or not. In `boss_myth` the choir held one long note over the theme, and that note was what stayed in the ear. Now it sings under the theme and only answers it the first time round.
- Nobody hums a pizzicato. In `class` not one note of the main tune was longer than a seventh of a second: clear enough, and gone the moment it stops. Now somebody hums the same words with vowels in them.
- The map comes before and after nearly everything, and it belongs to a nylon guitar. `class3` had the same guitar on its tune, so walking into the classroom was no change at all. Look at your neighbours (below) before you pick who sings.
- A quiet song is not one that is turned down. `map` and `study` were four decibels under the rest, so people turned the phone up, and then somebody hit them. Leave the room in the notes, not in the `gain`.
- Eight bars of getting ready are for concert halls. The tune of `title` came after seventeen seconds, on a screen people leave after ten.

## Mix targets

| measure | target |
|---|---|
| integrated loudness | -16 LUFS at intensity .5, within 1.5. Bosses may reach -14.5 at 1. The two that are nearly empty, `map` and `study`, -17 to -18.5 |
| true peak | under -1 dBTP. The limiter holds about -3 |
| width | .25 to .5. Bass and kick in the centre |

Energy by band, relative to the whole, as `analyze.py` prints it:

| sub 20-60 | bass 60-200 | lowmid 200-400 | mid 400-2k | pres 2k-5k | air 5k+ |
|---|---|---|---|---|---|
| -17 to -6 | -8 to -2 | -13 to -6 | -12 to -4.5 | -24 to -12 | -32 to -17 |

- `lowmid HIGH` is mud: cut `['pk', 320, 0.8, -4]` on chords and mallets before touching the bass.
- `pres HIGH` is harsh: muted trumpet, distorted guitar and brass. Lower `vel` first, then `eq`.
- Quiet but peaking: raising `gain` will not help. Turn the sharpest transient down and the sustained parts up.
- `clicks` counts sharp transients. Pencils and rimshots trip it. Mute the drums and look again before worrying.
- Sections should not all be equally loud. `auto: { all: { vol: [-4, -2] } }` on the first ones costs nothing and gives the last one somewhere to go.

## Checking your work

Instruments are kept on disk between renders (`cache.mjs`), so only the first render of a song takes half a minute.

```sh
node tools/audio/lint.mjs boss_gym                        # parse, ranges, bar counts, half-step clashes
node tools/audio/lint.mjs boss_gym --chords --notes lead  # what it understood
node tools/audio/lint.mjs boss_gym --crowd 1              # notes a second, by section and part
node tools/audio/render.mjs song boss_gym --intensity .5 --out /tmp/a
node tools/audio/render.mjs song boss_gym --intensity 0:.1,16:.5,32:1 --name rise --out /tmp/a
node tools/audio/render.mjs song boss_gym --stems --bars 32   # loudness of every track alone
node tools/audio/render.mjs song boss_gym --solo bass,drums --from 8 --bars 8 --out /tmp/a
node tools/audio/render.mjs song boss_gym --stings 4:score,9:win --out /tmp/a
node tools/audio/render.mjs song map --guests 6:gym --calls 14:walk/5,16:candy_count/6 --holds 18:hum/2 --out /tmp/a    # guests, effects, loops
node tools/audio/render.mjs song boss_gym --stings 20:phase --phases --out /tmp/a    # into the next round, as in the game
node tools/audio/hum.mjs boss_gym tpt /tmp/a/boss_gym.wav --from 4 --bars 8   # is the tune what stays in the ear?
python3 tools/audio/analyze.py /tmp/a/boss_gym.wav --png /tmp/a
```

And then in the game, because nobody hears a song alone:

```sh
EARS=/tmp/e/gym node --import ./tools/audio/ears.mjs tools/play.mjs --subject gym --boss --boost --watch --minutes 2 --dpr 1
python3 tools/audio/hear.py /tmp/e/gym --blows --png /tmp/e     # is every sound of the player clear above the music?
node tools/audio/replay.mjs /tmp/e/gym.json --out /tmp/e/gym2   # the same two minutes of play through today's code
node tools/audio/replay.mjs /tmp/e/gym.json --music boss_art --intensity .9 --out /tmp/e/art      # or under another song
```

Look at the spectrogram: the sections should be visible, the tune should be a clear line between 400 and 2000 Hz, and nothing should be a solid slab from end to end. Then open `tools/audio/desk.html` (double-click works): every place, every song with an intensity slider, every sound.

Lint reports a half step above a chord tone as a rub. On a passing note that is music. On a held note or a strong beat it is a mistake.

Before you call it done: lint clean, .1 and .5 and 1 all rendered, loudness and bands in range, at least 48 bars, bar 1 follows the last bar without a stumble (`--from` a few bars before the end renders across the loop), and the tune still hums.

## For whoever calls the sounds

`A.sfx(id, {pan, vol, pitch, step})` as ever: `pan` -1 to 1, `vol` 1 is as intended, `pitch` in half steps, `step` whatever counts. A name that does not exist is silent, and nobody hears silence: `bun tests/run.js sounds` lists the ones the game asks for and nobody has written, and the ones nobody asks for. Notes are always in the key and on the chord of the song. Everything that is heard more than thirty times a day has five to eight takes; vary `pitch` for size, not for variety.

**Where the building makes its own noise** nobody has to call anything: `A.music(place)` also switches on a hum, very quiet, in the key of the song, and now and then something far away (title, bed, events, the long hallway: a refrigerator, a neon tube, steps; Eddie: tiles and taps; Study Hall: somebody coughs). It is what is left when the music is switched off. `A.air('night' | 'tiles' | 'books' | null)` sets it by hand.

| paper | |
|---|---|
| `paper_land` `paper_slide` `paper_lift` `paper_turn` | one sheet, card or scrap. `pitch` -5 a poster, 0 a card, +6 a corner |
| `crumple` `paper_flick` | thrown away: three takes of the fist, and the fingernail. `pan` for the direction |
| `paper_rip` `page_tear` | a corner, and a whole page out of the spiral (0.55 s) |
| `tape_pull` `tape_press` `taped` | off the roll, two pulls and the teeth (0.6 s) · a thumb, twice · two things are one from now on |
| `stamp` `paid` `receipt` | the rubber lands 45 ms after the call |
| `pencil_line` | `{secs}`: it draws for exactly as long as the line takes. `pencil_squeak` for a corner |
| `red_pen` | three fast strokes and a dot |

| candy, hearts, things | takes | |
|---|---|---|
| `candy_one` | `step` 0, 1, 2 .. | one piece. Climbs. If you count yourself, call it for every piece |
| `candy_count` | `step` how many, `secs` | n pieces by themselves, one after the other. Do not call `candy_one` as well |
| `candy_spill` | | the whole bag, 1.3 s |
| `heart_bite` | `step` how many | one bite, from 4 two, from 9 three |
| `heart_heal` | `step` how many | two beats and a note for each, up to seven |
| `melt` | `step` the new grade, 1 to 3 | two notes lean towards each other for 0.62 s and are one |
| `grade_up` | `step` 1 B, 2 A, 3 A+ | the letter and the ring round it take 0.45 s, then it rings |
| `sell` | `step` candy | over the counter, and the money comes by itself |
| `case_in` `case_zip` `pocket_get` | | into the pencil case · its zip (`pitch: 3` open, 0 shut) · into a pocket |

| Eddie | the hallway | |
|---|---|---|
| `coat_open` `unpin` `bite` `paid` `receipt` `pull_chain` | `walk` | `step` how many steps, on the beat of the song; `secs` if the way takes exactly so long |
| `reroll` `eddie_psst` `toilet_flush` `drip` as ever | `door_` + the kind of node | `class` (they stop talking and somebody drops a pencil) `detention event eddie study boss`. About a second each |
| | `passer_by` | `dir` 1 from right to left, -1 the other way. Somebody walks past outside, stands still from 1.44 to 2.3 s and goes on. 4 s, call it once |
| the basement door, in the order of its film | `key_in` `key_no` `key_turn` `lock_clunk` `steel_open` `deep_breath` | in with two jerks (the second one at 0.26 s) · it sticks · 0.6 s of effort, and the tape creaks at 0.1 and 0.32 · two bolts, 0.1 s apart · 1.6 s, slowly, by itself · what was behind it. src/cine/door.js asks for them itself, before it begins |

| contraband | |
|---|---|
| `pocket_juiceBox` .. | every one of the ten is a little scene of 1 to 1.7 s. What counts happens at: juiceBox 0.13, stinkBomb 0.13 (it breaks), whiteOut 0.56 and 0.79 (two strokes), energyDrink 0.52 0.65 0.78 (three X's), waterBalloon 0.42 (it lands), paperPlane 0.27 to 1.2 (it flies, left to right), highlighter 0.1 and 0.34, popRocks 0.93 and 1.12 (the two links), loadedDie 0.98, doctorsNote 0.72 (the stamp). Anything else gets `pocket_any` |

| it happens | |
|---|---|
| `machine_shake` | shoves at 0, 0.29, 0.56 |
| `machine_drop` | the motor, and at 0.56 it is in the tray |
| `machine_fall` | it leans for 0.86 s, then it does not lean any more |
| `flash` `alarm_bell` `gum_chew` `gum_pop` (pops at 0.62) `gum_peel` `snore` `bleach` `arm_strain` `arm_slam` (ends the strain) `sob` `signature` `dig` (the box at 1.5) `rummage` `plaster` `swap` | once a day each |
| `quilt` `rustle` `kit_` + id | the bed, something under the blanket you have not earned, and what each of the twelve has to say |

**As long as somebody does it.** `const h = A.hold(id, {vol, pan, pitch})` starts a loop, `h.set({vol, pan, pitch})` as often as you like moves it (it glides), `h.stop()` ends it. It always returns something you can call, and lets go by itself when nobody has said a word to it for two seconds (`keep: 0` never).

**What waits.** `A.lit(lines, load, held)` in every frame: how many lines are lit, how much of them a GO would take (0 to 1), how many turns they have been held. It has a heartbeat: a bass drum (`pulse`) on every quarter of the song, from the second line on with a short low note on the root of the chord (`pulse_note`), and a second, softer beat while you hold. The band thins out. `A.lit(0)` when nothing is lit or something else is going on. For a clock or a heart: `A.toBeat(least, most)` says how many seconds it is to a beat, or `null`; with a third number only every so many beats will do. `A.heard(ids)`: would an effect be heard just now, and are these made? For whoever has something to say only once.

## Tic, tac, GO

Loud: 1 just there, 2 what a pen does, 3 a bit over it, 4 a good deal, 5 the loudest there is. Before every 5 there is a tenth of a second of nothing, which is worth more than the sound. Nothing is longer than it says here (`len`), none of the `go_` have a room round them, and they go past the compressor. src/gfx/go.js asks for them in the very frame they belong to.

| the page | gets | what it is | s | loud |
|---|---|---|---|---|
| `draw_x1` `draw_x2` | | two strokes of a pen and a clock under them: tic, the third of the chord, and tac, its root | .3 | 2 |
| `draw_o` | | round, low, one step beside the chord | .4 | 2 |
| `lit` | `step` lines | X, X, X light up one after the other, up the chord, and begin to hum | .34 | 2 |
| `hold` | | the same button as GO, dull; air is drawn in and stays in | .3 | 2 |
| `clock_tic` `clock_tac` | `step` turns held | the works of a cheap clock, on the beat of the song. Far away, across the desk, in your ear | .08 | 1 to 2 |
| `heartbeat` | `vol` | a red square is open. lub on a beat, dub on the eighth after it | .5 | 1 to 2 |
| `blocked` | | you wrote on the red square: a door, shut, and a latch that is pleased with itself | .15 | 3 |
| `missed` | | they wrote somewhere else: everybody lets go of a breath | .3 | 2 |
| `through` | `step` how many | ink comes up through paper, blup, one for each, up to five | .34 | 2 |
| `pad_low` | | the last page: a thumb over the edge of the pad, and cardboard, tock, tock | .42 | 2 |
| `bar_break` | | their health was a ruler, and it was only wood | .3 | 3 |

| a GO | gets | what it is | s | loud |
|---|---|---|---|---|
| `go_press` | | a big button goes down. Everything stops, and for a tenth of a second there is nothing | .07 | 2 |
| `go_tic` | `step line of k` | one X gives its ink: 1 3 5, the next line 3 5 8, 5 8 10. Up to 30 a second, and still a run | .06 | 2 to 3 |
| `go_knack` | `step k` | a knickknack adds something: the same stairs, wood or tin, with a bounce | .1 | 3 |
| `go_word` | `n` | DOUBLE, TRIPLE: a children's stamp, higher every time | .08 | 2 |
| `go_sum` | `tier k` | a flat hand on a pad of paper, where the stairs end: on the octave | .15 | 3 to 5 |
| `go_rip` | `secs tier k` | the page comes off: four fibres you could count, then all of them, from your right ear to your left, and the last corner snaps. Exactly `secs` long | `secs` | 4 |
| `go_crush` `go_fold` `go_fly` | `tier` | a ball, a plane, and what goes through the air (0 a scrap, 2 a page, 4 the pad) | .12 .12 .2 | 2 |
| `go_ball` `go_plane` | `tier more` | ponk · tock, and a ruler on the edge of a desk | .1 .4 | 3 |
| `go_slap` | `last more` | the open page, flat. With `last` the whole arm is in it, and then nobody says anything for a second | .12 | 4, 5 |
| `go_wad` `go_pad` | `tier more` | ten pages and then they come apart · the desk jumps, and the room is full of paper | .5 1.2 | 4 5 |
| `go_slide` | `tier` | what stuck comes off: 1 the plane, 2 the page, with a squeak | .4 | 1 |
| `go_again` | `k` | the thumb is down again: one step up the chord every time, and tighter | .1 | 3 |
| `go_card` | `k tier more` | a page like a playing card out of a machine, higher, harder, drier | .08 | 3 to 5 |

`more: true` with whatever lands: the next page is lit already, so the band waits a little longer for the thumb. `k` is which GO in the row, 0 the first.

| their page, the end | gets | what it is | s | loud |
|---|---|---|---|---|
| `go_out` | | what was lit goes out: a match in water | .25 | 2 |
| `go_o` | `step` | the biggest drum there is: the root, a step down, and down to the note nobody likes | .12 | 3 |
| `go_grab` | | fingers take the page | .06 | 2 |
| `go_glass` | | flat on the glass, right in front of your nose. The band has a remark | .2 | 5 |
| `go_squeak` | | down the glass, sticks, goes on, gone | .45 | 2 |
| `go_burst` | | the page on their face bursts, scraps rain | .35 | 3 |
| `go_heap` | `step` 0 1 2 | every page of this fight comes down again, in three waves | .3 | 3 |
| `go_flag` | | a white flag: a cork, flap, flap | .5 | 2 |
| `go_last` | | the last word is slapped onto the empty page, and the fanfare begins with it | .12 | 4 |
| `go_burn` `go_up` | | or not: a fuse, nearer and nearer, and he is back | .5 .4 | 2 to 4, 5 |

| the announcer (voice.js) | gets | what it is | s | loud |
|---|---|---|---|---|
| `voice_tic` `voice_tac` `voice_go` | `after beat` | a man's voice out of an old console, more a blow than a word, all three equally long. `after` seconds from now, with `beat` just ahead of the beat of the song that is nearest to that. One word ends the one before. The last blow asks for them with `go_tic`, `go_tac` and `go_go`, .1 s behind the stroke and at least 5 dB under it, and the title once every time it comes up. Nobody else: he is worth something as long as he is rare | .2 | 1 to 2 |

| other things that happen | takes | what it does with it |
|---|---|---|
| `crowd` | `step` | the class looks up: three in the first row, half the room, all of them, and from the fourth GO in a row on they are on the tables. Comes by itself with whatever lands, in a class, in Detention and in Kindergarten, and the next GO shuts them up |
| `hush` | `secs, tier` | stops pens and band and draws a breath that ends exactly `secs` later |
| `hit_l` `hit_xl` | | somebody comes out of a door · and lands |
| `tally` | `step` | a pencil that counts, on the report card |
| `cross_out` | `secs` | a stroke across a face, as long as the hand needs (0.35 to 1.8 s) |
| `lethal` | `vol` | ask once a second while their coming turn would end the day, and call `A.dread(false)` when it would not any more. The first call drops the floor (at most every 12 s), the heart finds the beat by itself and gets used to it: half as loud after eight beats |
| `atk_<id>` | | what each of the sixteen does when their special lands, and the nine without a boss: `brick` shakes you by the ankles, `twins` one in each ear, `gwen` two peeps and the paddle (0.68), `grout` mop and bucket (1.02), `kyle` sponge, chalk, coffee, `nibbles`, `percy` and the bell (0.62), `moe` the snore stops (he is up at 1.5), `timmy` a crayon. And two from the basement: `eddie` pulls the chain (.23), the flush goes round and down until 1.5, and the last gurgle is at 1.7; `corruption` heaves up for a second, falls at 1.0 and runs off until 2.4 |

`A.dread(true)` is the held breath without the heart, for three seconds at a time. `A.music('map', {period, boss, next: ['class', 'eddie']})`: period and boss are remembered, so `A.music('class')` finds the right song and the boss's own is ready before he is; `next`, the kinds of the nodes one can go to, says what to get ready first.

## How a sound is made here

Everything is computed in `Parts.effects` in sfx.js. Three things that were learned the hard way:

- **Paper is not noise.** A cloud of noise with a nice curve looks and sounds like wind. A sheet is hundreds of single snaps, few of them loud, in avalanches (`paper()`): tearing has many alike, crumpling a few very loud ones. In the spectrogram you must be able to count.
- **A phone has no floor.** Under 270 Hz it plays nothing, so a thump of 60 Hz is not a softer thump there but no thump. `renderSfx` measures what a small loudspeaker would lose and puts the low end in once more as overtones (`upstairs`). Give a sound some wood between 200 and 700 Hz yourself and it does not have to.
- **Whatever is loudest decides how loud the rest is.** Every sound is brought to the same loudness, so a bang at the end makes everything before it inaudible. Balance inside the sound first.

Three more, for whatever belongs to a GO: `len` is the longest a sound may be, `renderSfx` and the notes keep to it. A sound with several sizes keeps them in one row of takes, and `STAGE` picks (`of: [first, how many]`). And listen to it where it belongs, with the silence before it: `tools/audio/desk.html` has the whole film, or write the calls down and let `replay.mjs` play them.

```sh
node tools/audio/bench.mjs "^paper" --out /tmp/fx         # every take, no browser: length, loudness, what a phone loses, how alike the takes are
python3 tools/audio/sheet.py /tmp/fx --takes 3            # all of them on one picture
node tools/audio/render.mjs sfx candy_count/9 cross_out/secs=1 --out /tmp/fx2    # with everything the game adds: counting, notes, silence
```

And for whoever changes the engine: `smoke.mjs` asks for everything once and says what no longer answers · `phone.mjs` pretends to be an iPhone (touches, calls, the silent switch, a clock that stands still) · `clockwork.mjs` plays a day on a phone four times slower than this computer, without a browser: how long until the first note, how many megabytes, the longest moments of the main thread · `day.mjs` the same in a real browser · `load.mjs` what a song costs the audio thread · `check_instruments.mjs` tuning, seams and size of every instrument.

# Contracts

Written for the first edition and still the best way in. Where it differs from the comment at the head of a file, the file is right.

Plain browser JavaScript. **No build step, no bundler, no npm dependencies, no ES modules.**
Every file is a classic script wrapped in an IIFE that attaches to one global: `BT`.
Opening `index.html` from disk must work. Files are readable source, not minified.

```js
(function (BT) {
  'use strict';
  BT.Thing = { ... };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
```

Modern syntax is fine (const, arrows, classes, `?.`). Rules files must also run in bun/node by simple
`require` in order, so they never touch `window`/`document` at load.
No remote requests at runtime. Fonts, if any, live in `assets/fonts`.

```
index.html, css/game.css
src/core/util.js        BT.util   rng, ease, math, noise, store (safe localStorage)
src/rules/*.js          BT.Rules  pure logic, zero DOM
src/audio/*.js          BT.Audio  WebAudio synthesis, zero assets
src/gfx/*.js            BT.Ink, BT.Stage, BT.Board, BT.Fx, BT.Icons, BT.Type  (docs/ART.md is the look)
src/subjects/<id>.js    BT.Scenes[<id>]  classroom + world + student + boss + attack (one file each)
src/cine/*.js           BT.Cine   title, hallway, stall, metamorphosis, endings
src/ui/*.js             BT.UI     DOM overlay: HUD, cards, shop, menus
src/game.js             BT.Game   flow
tools/                  dev only: simulator, screenshot harness, preview pages
tests/                  bun tests/run.js
```

You own only the files your task names. Need something from another module? Use its contract below;
if the contract is missing something, work around it locally and say so in your report.

---

## BT.util  (src/core/util.js)

`rng(seed)` → function returning [0,1) with `.int(n)`, `.pick(arr)`, `.shuffle(arr)`, `.range(a,b)`,
`.state` (get/set uint32, for saving). `hash(str)` → uint32. `clamp, lerp, invlerp, remap, smooth`,
`ease.{outBack,outElastic,outCubic,inCubic,inOutCubic,outExpo,inExpo,outQuint,outBounce}`,
`noise1(x,seed)`, `noise2(x,y,seed)` (value noise, -1..1), `fmt(n)` (1,234 → 12.3K → 4.5M → 1.2e12),
`store.get(key, fallback)`, `store.set(key, val)`, `TAU`.

---

## BT.Rules

Pure, deterministic from the seed, JSON-serialisable run state (`JSON.parse(JSON.stringify(run))`
must resume exactly). No timers, no DOM, no Math.random, no Date.

```js
R.TRINKETS   // {id: {id,name,rarity,flavor,kind:'passive'|'gadget', per:'page'|'period', values:{key:{v:[C,B,A,A+],dir:'up'|'down',min,max}}, text(vals)->string, signature?:subjectId, target?:'cell'|'x'|'o'|'x>cell'|'line'|'none'}}
R.SUBJECTS   // {id: {id,title,student,boss,bossTitle,twist:{name,text}, special:{name,text,cadence}, signature, say:{intro,pageStart,score,bigScore,hit,rattled,twist,transform,bossIntro,telegraph,special,enrage,defeat,win,crumple:[lines]}}}
R.BACKPACKS, R.HONORS, R.FEATS   // data tables with id,name,text,(unlock)
R.newRun({seed, backpack, honors, daily}) -> run
R.doors(run) -> [{subject, bonus}]            // choices for the next period
R.enterDoor(run, i)
R.startPage(run) -> events                    // creates run.duel
R.place(run, r, c) -> events                  // the whole consequence incl. foe turn when the turn ends
R.gadget(run, id, target) -> events           // target: {r,c} | {from:{r,c},to:{r,c}} | {row:n} | {col:n, dir} | null
R.targets(run, id) -> [{...target}]           // every legal target for a gadget right now
R.canPlace(run, r, c) -> bool
R.preview(run, r, c) -> {lines:[cells], ink, press, damage, chainMin, lethal, blocks, total, landed, stands, pending, bleeds, sure} // for hover; no rng leak, no state change
                                              // total: everything this tap would make, the number R.tapTotal gives; landed: what comes off their health; stands: a boss gets up
R.worth(run, ids?) -> {total, parts, links, sum, ink, press, tally, off, ends, sure}   // what a stroke comes to, to its very end. R.loaded, R.stroke, R.preview and the event `loaded` all say this and nothing else
                                              // total: the number on the line, everything that is certain; sum: the first of it = ink x press x R.sumOf(tally).of; ends: 'it' | 'round' | 'you' | null
R.threats(run, at?) -> {marks, lines, trap?}  // what their turn will do, if you do nothing or put an X at `at`. See below. The only source of red lines
R.hindsight(tape) -> pen|null                 // which X would have changed the end of the page. See below
R.tapTotal(events) -> number                  // one tap, one total: all its lines, links, copies and pastes. stats.bestHit is the best of these
R.wear(run) -> 0..4                           // how much the day has been through: best hit of 1,000 / 10,000 / 100,000 / 1,000,000
R.phase(run) -> 'doors'|'page'|'duel'|'finish'|'pick'|'sticker'|'victory'|'over'   // what the run is waiting for
R.offer(run, kind) -> [trinketId]             // 'page' | 'boss' | 'locker' | 'rare'
R.STICKERS[id] = {id, name, text, flavor}; run.peel = the three on offer; run.stickers = [{id, r, c}]
R.stickerPage(run) -> {rows, cols}; R.canStick(run, r, c); R.stick(run, id, r, c) -> events     // phase 'sticker', after each of the first three bosses
R.take(run, id, mode:'copy'|'fuse') -> events
R.stall.{canVisit, offered, last, enter, view, buy, reroll, regrade, price, leave}(run, ...)
                                              // offered: ask "bathroom?" now. last: this is the visit before the principal, and it is always possible
R.wanted(run) -> trinketId|null               // what the principal has his eye on, for that last visit. R.nextTrick(run) -> whose special he reaches for next
R.ROOKIE = {seed}                             // the first day of a new player. tools/rookie.js finds it, a test guards it
R.finishPage(run) -> {rewards, next:'pick'|'boss'|'doors'|'victory'|'over'}
R.val(run, id, key) -> number;  R.text(run, id) -> string  (current numbers filled in)
R.summary(run) -> report-card data: grade letter S+..F, stats, best hit, longest chain, feats earned
R.bots.{greedy, thoughtful, chaotic}(run) -> action    // used by tools/sim.js and "hint"
```

`run.duel`:
```js
{ size:{rows,cols}, cells:[...], turn, bell, streak, placesLeft, over:null|'win'|'loss',
  foe:{subject, boss:bool, name, hp, hpMax, atk, wit, phase, enraged},
  plan:{ places:[{r,c,kind,fake?}], special:null|{id,in:turns,cells:[{r,c}],row?,col?}, twist:null|{id,cells?,row?,col?,dir?} },
  charges:{gadgetId:n}, disabled:[trinketId], armed:{...}, highlight:{row,col} }
cell: { r,c, m:null|'X'|'O', kind:null|'candy'|'cavalry'|'sandal'|'mouse'|'apple'|'paint'|'crow'..., stain:0..9,
        hole:bool, star:bool, lam:int, root:bool, blocked:int, blockKind:null|'slop'|'acid'|'popup'|'sealed', margin:bool, id:uint, sticker:null|stickerId }
```
In a browser `R.phase` only answers 'sticker' once `BT.Game.peels` is true, so that a game without that sheet still plays.
Every mark has a unique `id` that survives moves, so the board renderer can animate it.

### Events — the contract between rules and everything you see and hear
`place` returns an ordered array. The presenter plays them one at a time. Each event is a complete
description; nobody re-derives rules. `cells` are `{r,c}`.

| t | payload |
|---|---|
| `turn` | `{n, bell, places}` start of the player's turn |
| `intent` | `{places, special, twist}` new pencilled plan |
| `mark` | `{r,c,who:'X'|'O',kind,id, src:'tap'|'foe'|trinketId|subjectId, star,lam,root}` a mark appears |
| `rattled` | `{r,c, to:{r,c}|null}` |
| `move` | `{moves:[{id,from:{r,c},to:{r,c}|null}], src}` simultaneous |
| `destroy` | `{cells:[{r,c,id,who}], src}` |
| `flip` | `{cells:[{r,c,id,to:'X'|'O'}], src}` |
| `block` / `unblock` | `{cells, kind, turns}` |
| `hole` / `unhole` | `{cells, src}` |
| `score` | `{step, lines:[{cells,len,dir}], tally:[{r,c}|{id}|{sticker} with ink?:n, press?:n, xpress?:n, label?], ink, press, damage, hp, hpMax, tier:0..5, wasted?, stickers?:[{id,r,c}]}` tally is in play order; running totals must equal ink/press. `wasted`: a boss is standing up, the number is real and `hp` has not moved. A square of a line can be an empty one with a Rainbow on it |
| `clear` | `{cells, stay:[cells]}` scored marks leave the page (an empty Rainbow is not in it) |
| `stain` | `{cells:[{r,c,stain}]}` new absolute values |
| `foeLine` | `{lines:[{cells}], damage}` damage 0: a Cupcake paid |
| `hit` | `{candy, left, src:'line'|'bell'|'crumple'|'special'}` |
| `candy` | `{delta, left, src}` gains and spends. `src: 'overkill'` in the middle of a page: a boss stood up with a lot to spare, 'smiley': the sticker |
| `trinket` | `{id, text?}` a trinket visibly did something (shelf chip pops) |
| `special` | `{id, stage:'telegraph'|'fire'|'fizzle', cells, row?, col?}` `id` is whose special it is: the principal's own is 'principal', the rest he borrows, and on Honors VII a beaten boss does one on a student's page |
| `twist` | `{id, stage, cells?, row?, col?, dir?}` |
| `phase` | `{n, enraged}` boss transformation at half HP |
| `confiscate` / `returned` | `{id}` |
| `sticker` | `{id, r, c, what:'stick'|'page'|'candy'|'more'|'free'|'held'}` stuck on, Dinosaur opens the page, Smiley pays, Unicorn gives another X, Cupcake pays for their line, Skunk keeps an X alive |
| `crumple` | `{}` page full |
| `bell` | `{left}` at 3, 2, 1, 0 |
| `say` | `{key, line}` |
| `win` | `{overkill, turnsLeft, flawless}` |
| `loss` | `{}` |

### R.threats: you see it coming
`marks: [{r, c, i, kind:'write'|'move', from?:{r,c}, id?}]`, `lines: [[{r,c}, ...]]`, `trap?: true`. It is not a second opinion about the rules but the rules
themselves, played on a copy with the luck that is really coming: **a line of theirs that is not in `lines` does not land**, whatever the twist does.
- `write`: a pencilled O, `i` its index in `plan.places`. `r,c` is where it comes to rest. If that is not where it is written (an orbit, a drift, a fall, a black
  hole), `from` is the square it is written on, and that is the square to take.
- `move`: an O that is on the page now. `from`, `id` = the mark, `i` = its index in `plan.twist.moves`, or -1 when the whole row, ring or page moves.
- With `at`: the same after an X there. `trap` = that X does not stop the line it is standing in, or makes one. An O that is rattled is missing from `marks`:
  it lands somewhere by luck, and luck never finishes a line.
- Every mask is shown, the bluff included. A special that is about to go off has its own telegraph, but its lines are here.
- With more than one X left to place, the answer is for a turn that ends after this one.

### R.hindsight: the red pen
`tape` = up to 8 `{run: JSON string, r, c}`, oldest first, taken before each `R.place`; emptied when a page opens. The result:
`{kind, r, c, back, damage, need, took, left, max, top, foe, subject, boss, note, page}`, `need` = the health they had left before that X (only for a win). `kind`: 'win' (a square on the last turn won the page), 'earlier' (the same, `back` turns before),
'alive' (a square kept you in class), 'close' (`top`, your best tap on this page, was enough), 'bell', 'far'. `r, c` are null for the last three. `foe` is a name, `note` is
ready to print, `page` = `{rows, cols, cells:[{r,c,m,stain,hole}], plan:[{r,c}]}` as it stood before that X. `state = R.hindsight.step(tape, state)` until `state.done`, then
`state.pen`, does one turn of the search at a time.

---

## BT.Audio

All sound is synthesised at runtime. Instruments are rendered once into AudioBuffers at load
(additive, FM, Karplus-Strong, modal, layered noise), then sequenced. No audio files.

```js
A.init()                      // idempotent; creates the graph, starts rendering instruments
A.unlock()                    // call from the first user gesture
A.ready -> Promise
A.setVolume({master, music, sfx}); A.mute(bool)
A.music(songId, {fade:1.2})   // crossfade; 'title','hall','stall','class','reward','death','victory','boss_<subjectId>' ('boss_principal')
A.intensity(x)                // 0..1, adaptive layers, smooth
A.duck(amount, seconds)
A.sfx(id, {pan:-1..1, vol, pitch (semitones), step})   // unknown ids are silent and logged once
A.stinger(id)                 // musical one-shots in the key and beat of the current song: 'score','combo','win','loss','phase','transform'
A.beat() -> {bpm, phase:0..1, bar, beat, energy}        // for visuals that pulse with the music
```

Song file: `src/audio/songs/<id>.js` → `BT.Songs[<id>] = {bpm, key, ...}` in the format documented at
the top of `src/audio/music.js`.

SFX ids are listed in `src/audio/sfx.js`; the required set:
`draw_x1 draw_x2 draw_o erase pencil_in tap hover deny page_turn page_tear crumple stamp`
`line_slash tally (step = pitch) press_up combo2 combo3 combo4 hit_s hit_m hit_l hit_xl chain (step) stain`
`rattled foe_line candy_lose candy_gain shield bell_tick bell_ring special_warn special_fire`
`card_hover card_pick fuse grade_up buy reroll door_open door_close locker toilet_flush eddie_psst drip`
`transform_rumble transform_burst phase_roar win_page win_boss death unlock`
`atk_<subjectId>` for all 16 · `gad_<gadgetId>` for every gadget.

---

# Visual contracts (upright phone, one 2D canvas, DOM only for sheets and menus)

Draw order each frame, run by `BT.Game`:
`world` → opponent → page and marks (`BT.Board`) → opponent's hand over the page → attack effects →
`BT.Fx` → `BT.Hud` → DOM sheets above the canvas.

## BT.Stage and BT.Ink
Written; read `src/gfx/stage.js` and `src/gfx/ink.js`. Spaces: `screen`, `scene`, `page`. Never call
`getContext` on the main canvas or set its transform by hand outside these.

## BT.Scenes[id]  (src/subjects/<id>.js, one file per subject)
```js
BT.Scenes.myth = {
  palette: {ink, deep, hot, accent, pale},
  build(),                       // create shapes and Stage.layers once; may take up to 250 ms
  free(),                        // drop layers when the notebook is over
  classroom(g, t, s),            // whole background in scene space, black ink on paper
  student(g, t, s),              // the student across the desk
  studentHand(g, t, s),          // drawn over the page's top edge
  world(g, t, s),                // full-color world
  boss(g, t, s),
  bossHand(g, t, s),             // grips the page's top edge, over the page; lifts when s.lift → 1
  telegraph(g, t, a),            // page space: marks on threatened squares while a special winds up
  attack: {dur, draw(g, p, a)},  // page space with freedom to start from the boss: p 0..1
  twist?(g, t, a),               // page space: subject's own page dressing (gravity arrows, metronome, frame...)
  morphBeat?(g, t, p, s),        // extra drawing during the metamorphosis, p 0..1
};
```
`s` = `{mood, moodT, enraged:0..1, hp:0..1, hurt:0..1, talk:0..1, look:{x,y} in scene units, lift:0..1, beat:0..1, calm}`.
`mood` ∈ `idle smug think rattled hurt windup attack roar dying`; `moodT` = seconds since it began. Moods must blend, never pop.
`a` = `{cells:[{x,y,size,r,c,mark}], row?, col?, dir?, turnsLeft, from:{x,y}, size, rows, cols, seed}` with `x,y,size` in page units.

## BT.Board  (src/gfx/board.js)
`Board.open({rows, cols, subject, boss, cells})`, `Board.cell(r,c) -> {x,y,size}` page units (margin squares too),
`Board.hit(xPage, yPage) -> {r,c}|null`, `Board.draw(g, t, dt)`, `Board.play(event) -> Promise` for every board event in the
events table (resolves when the next event may start, animation may continue), `Board.sync(duel)` snap to truth,
`Board.preview({lines}|null)`, `Board.targets([{r,c}...]|null)`, `Board.speed`.

## BT.Fx  (src/gfx/fx.js)
`Fx.draw(g,t,dt)`, `Fx.gadget(id, {from, cells}) -> Promise`, `Fx.splash(x,y,{space,color,n,dir})`, `Fx.number(x,y,text,{size,color,space})`,
`Fx.callout(text, tier)`, `Fx.slam(tier)`, `Fx.candy(from,to,n)`.

## BT.Type and BT.Icons
`Type.text(g, str, x, y, size, color, {align, pop, dry})`, `Type.width(str,size)`. `Icons.draw(g, trinketId, x, y, size, {palette:'ink'|'color', t, spent})`,
`Icons.url(trinketId, size, opts) -> dataURL` for DOM. Also UI glyphs: `candy bell door fork-hole star lock gear sound mute back close arrow grade_C grade_B grade_A grade_Aplus`.

## BT.Hud  (src/ui/hud.js, canvas)
`Hud.set({name, sub, hp, hpMax, candy, bell, streak, page, pages, trinkets, charges, disabled, armed})`, `Hud.tally(event) -> Promise`
(plays a `score` event's tally), `Hud.draw(g,t,dt)`, `Hud.hit(x,y) -> {kind:'trinket',id}|{kind:'menu'}|{kind:'foe'}|null`, `Hud.say(line)`.

## BT.UI  (src/ui/*.js, DOM sheets)
Every call returns a Promise with the player's choice: `UI.title(state)`, `UI.locker(run)`, `UI.pick({title, ids, run, reason})`,
`UI.fuse(run,id)`, `UI.stall(run)`, `UI.trinket(run,id,{canUse})`, `UI.pause()`, `UI.settings()`, `UI.yearbook()`, `UI.report(summary)`,
`UI.confirm(text, yes, no)`, `UI.coach(step)`.

## BT.Cine  (src/cine/*.js, canvas)
`Cine.title(g,t,dt)`, `Cine.hallway({doors, run}) -> Promise<index>` (tap a door), `Cine.stall.{enter, draw, say, leave}`,
`Cine.morph(scene, opts) -> Promise` (ink bleeds from the page, student becomes boss), `Cine.turnPage(opts) -> Promise`,
`Cine.bossDown(scene) -> Promise`, `Cine.victory(run)`, `Cine.expelled(run)`.

## Phones
Pointer events only; act on `pointerup` inside the square, preview on press and drag. `touch-action: none` on the canvas.
Audio starts on the first `pointerup` and resumes after iOS interruptions (`visibilitychange`, `statechange`).
Two bosses' worth of baked layers in memory at most. Everything playable with one thumb, and by keyboard on a computer.

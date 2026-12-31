# Contracts

Plain browser JavaScript. **No build step, no bundler, no npm dependencies, no ES modules.** Every file is a classic script wrapped in an IIFE that attaches to one global: `BT`. Opening `index.html` from disk must work.
Rules files also run in bun by `require` in order (`tests/load.js`), so they never touch `window` or `document` at load. No remote requests. Fonts lie in `assets/fonts`.

```
src/core/util.js     BT.util    rng, ease, math, noise, fmt, store
src/rules/*.js       BT.Rules   pure logic, no DOM. docs/HEART.md is what it is about
  tuning  page (squares, lines)  marks (special marks)  trinkets + knacks-* + trophies (knickknacks)  subjects + detention (people)  styles  kits (what you bring, contraband)  map  events  run (the day)  fight (one fight)  pilot (bots in a fight)  bots (bots for a day)  words  voices
src/gfx/*.js         BT.Ink, BT.Stage, BT.Board, BT.Fx, BT.Icons ...     docs/ART.md is the look
src/subjects/<id>.js BT.Scenes[<id>]     room, person, boss, attack      docs/SCENES.md
src/cine/*.js        BT.Cine    title, map, stall, metamorphosis, endings
src/ui/*.js          BT.UI      DOM overlay and the strip at the bottom. card.js: the one card for everything there is, and your bag. report.js: the day as one picture, and the records
src/game.js          BT.Game    order and timing
tools/ tests/        dev only
```

## A fight, for whoever draws it

`R.startFight(run)` `R.place(run, r, c)` `R.go(run)` `R.hold(run)` `R.gadget(run, id, target)` `R.usePocket(run, id, target)` do something and return **events**: what happened, in order, each one complete. Nobody re-derives rules.
Looking changes nothing: `R.turnOf(run)` 'write' | 'choose' | null · `R.canPlace(run, r, c)` · `R.canGo(run)` (any time something is lit, also before you write) · `R.canHold(run)` (you have written and something is lit) · `R.targets(run, id)` · `R.pocketTargets(run, id)`
- `R.worth(run)` what GO! would do right now: `{ lines, ink, press, damage, links, total, hits: [...], ends: 'it' | 'round' | null, sure }`. `ink x press = damage` is the attack itself and stands on the button; `total` has every link of the chain in it that is certain to come
- `R.risk(run)` if you HOLD now: `{ hearts: what it costs for sure, because a red pencil is still open and they hit you before you strike (0: nothing), squares: [{r,c}] those pencils, takes: so many O's they write }`
- `R.whatif(run, r, c)` a page with your mark on it: `{ lit: [[{r,c}]], also: [{r,c,who,k}], worth, risk }`

`run.duel`:
```
{ size:{rows,cols}, cells:[...], page (1, and one more every time it was full), turn, held (HOLDs in a row), lit:[line keys], choosing: a decision is waiting,
  hand:[mark|null] (what you write now), left: how many you still write this turn, bag:[...] (bag[0] comes next), plan:[square numbers] red pencils, takes: so many O's they write next,
  foe:{subject,boss,solo,name,hp,hpMax,bite,os,lead,wit,sees,phase,enraged}, omen: null|{id,in,cells,...}, signs:[...], charges:{gadget:n}, disabled:[], over:null|'win'|'loss', tw:{}, mem:{} }
cell: { r,c,i, m:null|'X'|'O', k: kind of mark or null, id (stays with the mark when it moves), soak: 0..2 layers in the paper (R.TUNING.soakMax; a knickknack may let it get deeper), up: extra INK it has grown, hand, shut: turns nobody can write here, why, by: null|'brother' whose hand it was, if it was not yours. Only a look: it counts like any other X. A save from before does not have it }
```

| event | payload |
|---|---|
| `page` | `{n, marks:[], soaks:[{r,c,n}]}` a fresh page lies there. n > 1: the one before was full (`full` follows); what had soaked in has bled through, a layer lighter |
| `turn` | `{n, hand, next, plan:[{r,c}], takes, omen}` your turn. plan: the red pencils, squares where they finish three in a row next if you leave one open |
| `plan` | `{plan, src?}` some red pencils mean nothing any more. src 'hit': your GO! has knocked them out of their hand |
| `reel` | `{src?}` they are too dizzy to write in this turn. src: it was no blow but that knickknack (Cootie Catcher), so "never twice in a row" does not count it, and its `feat` came right before |
| `skip` | `{ why }` they have written nothing in their turn. `dizzy`: a GO! has hit them, or something else of yours has. `missed`: every free square would finish a line, and they have not seen it coming |
| `more` | `{hand, src}` one more mark to write in this turn |
| `mark` | `{r,c,who,k,id,src,slot?,was?,by?}` a mark appears. src: 'hand' 'foe' 'lead' or the name of what wrote it. was: it has turned into k on the way down (a copycat). by 'brother': somebody else has held the pen, and it looks like it for as long as it lies there |
| `fold` | `{way:'side'\|'down'\|'flat', cells:[{r,c,from:{r,c}}], src}` the page is folded, left half over the right one, or top over bottom. cells: what leaves a print there, and which X it comes from (none: it is folded all the same). The `rub`, `mark` and `soak` of the same src that follow happen inside the shut page and are seen when it opens. 'flat': no more folds, and only now has anybody else a say in the new X's |
| `kind` | `{r,c,id,k,was}` a mark on the page is another kind from now on. k null: a plain X |
| `lit` | `{lines:[{cells,dir,len,key}], fresh:[keys], worth}` everything that is lit now. dir 'h' 'v' 'd' 'a' (falling, rising), or 'square' 'corners' 'hook' |
| `choose` | `{risk}` GO! or HOLD |
| `hold` | `{n}` |
| `go` | `{k, held, how:'go'\|'full', lines:[{cells,dir,len,key,ink,press}], parts, ink, press, damage}` one attack. k 0: GO! itself, 1 and on: the links of a chain. `parts` in the order of counting: `{line,r,c,ink,soak}` an X · `{line,press,len}` a finished line · `{line,press,soaked:true}` its soaked squares · `{id,ink\|press\|xpress,line?,r?,c?}` a knickknack · `{k,r,c,ink\|press\|xpress}` a special mark · `{link,press}` a link of a chain · `{foe:true,...}` their trick |
| `clear` | `{who:'X', k, cells:[{r,c,id}], stay:[...], wiped:[{r,c,id}], soaks:[{r,c,n}]}` right after `go`: these X's leave the page (they are the attack), these stay, these O's went with the stroke, these squares are soaked so deep now. `who:'O'`: their three are used up |
| `hit` | `{damage, hp, hpMax, tier:0..5, k, src?, rest?}` it lands. tier: how much of their health that is |
| `chain` | `{n, sum}` it went off n times, sum all together |
| `his` | `{lines, hearts}` three O's in a row: they hit you (`hurt`, `clear` follow) |
| `full` | `{hearts}` the page was full (`hurt` follows) |
| `soak` | `{cells:[{r,c,n}], src}` these squares are so many layers deep now, not because of an attack |
| `rub` `flip` `move` | `{cells:[{r,c,id,who}],src}` marks are gone · `{cells:[{r,c,id,to}],src}` they change sides · `{moves:[{id,from,to\|null}],src}` they go somewhere else, all at once. to null: off the page |
| `shut` `unshut` | `{cells,why,turns}` nobody writes there. why: 'star' 'slop' 'crow' 'curtain' ... (Marks.COVER has a picture for each) · `{cells}` |
| `shatter` | `{r,c,id,k}` a glass mark is gone for good |
| `pop` | `{id, text?, r?, c?, used?, left?}` a knickknack does something · `spark` `{r,c,k,text}` a mark does |
| `hurt` `heart` `candy` `foeheal` | `{hearts,left,src}` src 'line' 'full' or a name · `{delta,left,src}` · `{delta,left,src}` · `{amount,hp,hpMax}` |
| `signs` | `{signs}` what they have drawn on the page, see below |
| `twist` | `{id,stage,...}` somebody's trick has done something. stage: 'fire' as a rule, or 'back' 'stop' 'fly' 'run' 'boom' 'count' 'hang' 'snap' 'pass' 'wake' 'sleep' 'snore' 'ooh' 'bite' 'stuck' |
| `omen` `special` | `{id,in,cells,row?,col?,arrows?,again?}` what a boss is famous for is coming · `{id,...}` it is here |
| `phase` | `{n, solo?}` a boss gets up again. solo: somebody in Detention gets worse · `say` `{key,line}` · `win` · `loss` |

Between the fights `R.finishPage`, `R.take`, `R.event.choose`, `R.stall`, `R.study` and the rest return the same kind of list: `trinket` `{id, got, grade?, with?, melt?, box?}` (got: 'new' 'better' 'worse' 'gone' 'sold' 'taped') · `pen` `{id, got|gone, out?}` a mark came into the case, or left it · `pocket` `{id, got|used|gone}` · `tape` `{delta,left,src}` · `heart` `{delta,left,max?,src}` · `candy` · `choice` `{id,i,key}` · `walk` `{id,kind,foe}` · `excused` `{id,foe,left}` · `over`. `R.take(run, id, { tape })` and `R.stall.buy(run, slot, { tape })` take something there is no room for and tape it to that knickknack in one step (`R.canTapeNew` says to which): `trinket` new, `trinket` taped, `tape`.

`run.best` is the page of the GO! that hit hardest today, as it was when it went off: `{rows, cols, marks: [null | 'O' | kind], soaks: [n], lines: [[squares]], ink, press, damage, held, sum (with all links of its chain), links, foe, boss, period}`. The report card draws it (`R.summary(run).best`), the records keep it (`UI.meta.get().best.page`).

### Signs: the few things somebody's trick can put on a page
A trick changes the page only through marks, shut squares and these, so that everything looks as if one hand had drawn it: `S.signs([...])`, kept in `D.signs`, wiped with every page.
`{ kind:'band', row|col, text:'x2', tone:'good'|'bad' }` a row or column with a label · `{ kind:'cells', cells, text?, tone, icon? }` marked squares · `{ kind:'arrow', from, to }` this mark will move there · `{ kind:'edge', side:'left'|'right'|'top'|'bottom', text }` something about the whole page · `{ kind:'veil', cells }` squares they look at without showing it
`icon` is a name in `Marks.SIGN`. `by` is set when the sign is one of yours (a coin): theirs and yours lie on the page together.

## How the rules ask
Whoever has a say in a fight is an object with hooks, and `Step` in src/rules/fight.js asks them in this order: what you carry and what you brought (`fire`, `sum`), the marks on the page (`marks`), whoever sits there (`foe`). A look into the future runs through the same hooks with `S.sim` set and says nothing.
- **Knickknacks, kits, armed contraband**: the head of src/rules/trinkets.js has every hook. A new hook has to be written there as well.
- **Marks**: the head of src/rules/marks.js. A kind has one property, and none knows about any other.
- **People**: the head of src/rules/subjects.js. `twist` is the trick, the same every turn; `special` belongs to bosses. Whatever moves or adds O's after they have written also has `then`, so that `R.risk` tells the truth.
- **Shapes**: `R.SHAPES` in src/rules/page.js, what counts as a line. A name is all it takes.

## What there is to read
`R.WORDS` (src/rules/words.js) has every table the picture reads: `hud` for the strip, `calls` for the big moments, `synergies kits contraband events desk ...`. What a knickknack, a mark or a trick does is one sentence next to its code: `R.text(run, id, {grade})`, `R.MARKS[k].text`, `R.SUBJECTS[id].twist.text` (`short`, at most 48 letters, is what stands under their name) and `special.text` (`short`, at most 36, is what stands beside NEXT TURN). `R.WORDS.known(text)` says which words can be touched, `R.WORDS.plainOf(id, kind)` the second sentence on a card (how you use it), `R.WORDS.gain(a, b)` what one more grade changes. tests/words.js reads all of it (`bun tests/lab.js words`).

## BT.util
`rng(seed)` with `.int(n) .pick .shuffle .range .state`, `hash(str)`, `clamp lerp invlerp remap smooth`, `ease.*`, `noise1 noise2`, `fmt(n)` (1,234 · 12.3K · 4.56M), `store.get(key, fallback)`, `store.set(key, val)`, `TAU`.

### Fair
Nothing costs hearts that was not to be seen at the start of your turn. Whoever adds or moves O's (a trick, a special) asks `S.wins(cell)` first and never finishes a line that was not pencilled in red or announced as an omen.

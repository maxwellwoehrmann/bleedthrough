# The cartoonist: what I decided, and why
- **The model** is the fattest ink in the cast: Coach Carnage's thumb, Dr. Meltdown's gloves, the Lunch Lady's nose and red nails. Same contour (thin on the lit side, thick below right), one black shadow, one cream gleam, a black shadow on the paper. Proof beside people nobody asked for: `others.png`.
- **X**: two fat strokes. The second one sits on the first and squeezes it, and the pen leaves with a kick. **O**: one fat stroke that bites its own tail. The kick and the tail are the attitude; there are no faces.
- **Red pencil**: the rough under the inking, three circles that do not agree yet, on a pink square. The pink is there because the pencil alone lost the squint test.
- **Over**: the O sits on the X, and four flat blue legs look out from underneath.
- **Soak**: 1 a blot, 2 a darker one that reaches the lines, 3 the whole square with a gleam. The blots put their arms where an X leaves room.
- **Lit**: one yellow strip per line, crossing lines are one piece, soaked blots show on it, the X's hop one after another.
- **PRESS is orange** (`#fa7414`): the far end from INK's blue. Green says "go" next to a GO! button, magenta is near danger, violet is near INK.
- **INK, PRESS and GO! are signs** like the principal's NO. Yellow on their health is what GO! would take.
- **Not in the brief, please judge:** while something is lit, all other marks, blots and grid lines go pale (`calm`). Without it the six in `4.png` disappeared in the crowd.
- **Also mine:** an orange bead on a lit square that is soaked right through, for the new rule "+1 PRESS". `ready()` draws it; delete the `bead` call if you do not want it.
- The numbers in the pictures follow SPEC.md (checked by script: lines, INK, PRESS, and every red pencil is a real threat).

# For whoever builds it
- `marks.js` needs only `BT.Ink` and `BT.Figure`. Use `still(g, 'X' | 'O' | 'over', {v, wet, calm})` for marks that stand still: a full 7x7 page drawn from scratch takes 40 to 90 ms, so paint before the fight begins. As pictures, page and panel took 0.1 to 1 ms a frame (median of all four situations), with single frames up to 14 ms. Headless Chromium on a busy machine, no phone.
- My copy of `eng/stage.js` has other sizes: head 48, panel 180 (42 and 134 on short phones), page 400 x 416, tilt -0.016. `index.html?s=2&id=gym&form=boss&name=COACH%20CARNAGE` puts anybody behind any situation.

# What I am not happy with
- INK's blue is so dark that the black shadow on it hardly shows. The X lives from its outline and its gleam; the O is the better drawing.
- In a row on 7x7 the X's nearly touch, and the kick is only a crumb at that size.
- The bead looks a little like a head between two raised arms.
- The seven things in slots and pockets are sketches. On 360x640 a 7x7 square is only about 40 px.
- The panel costs the character some height: 220 px at 390x844, it was 280.

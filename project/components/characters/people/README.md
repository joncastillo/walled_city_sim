# People

The cast includes seven whole bodies and a seated customer's head and neck. The base cast is fictional. Follow the recorded likeness rule for scene variants and export them separately. Await loadPeople() for the base cast or loadPeople(true) to include Mum, then call person(name, { top, bottom }) with cloth colors. Feet are at the origin, facing -Z. Turn bones to pose, or use reach(side, point) and close(side, amount) for hands; see [Hands](#hands) for separate fingers. Call update(time, dt) every frame. say(cues, clock) moves the mouth with a recording and hush() closes it.

skeleton.ts straightens the rig so limbs hang down at zero rotation. ../routine.ts drifts between short actions of uneven length.

The people are adapted from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox),
used under the MIT license in LICENSE-rocketbox.md.
people.py makes the base bodies, head shapes and hair. The game fits
[Mei's selected portrait](../../../docs/textures/faces.md#mei) to that rig.

To rebuild, put each avatar's facial FBX and textures in one folder per avatar, then run:

    blender -b -P people.py -- <folder> [preview.png]

Spare people (porter, clerk, elder) live in crowd.glb. Await loadCrowd() after loadPeople(). Build it with --crowd. Keep the High master intact and let Vite make the smaller tiers.

Build Mum separately with --mum after the avatar folder.

The 7/F patient, nurse, doctor and child live in clinic.glb. Await loadClinicCast() after loadCrowd(). Build it with --clinic; it also needs Rocketbox's Male_Child_01, Medical_Female_01, Medical_Male_01 and Female_Adult_01.

Clothes.jacket puts a loose buttoned jacket (jacket.ts) over any figure. It is measured on the posed body and skinned to it.

For figures seen close (finish.ts): Clothes.ownSkin paints rolled forearms, singlet skin and sandalled feet in the figure's own hand colour and presses away leftover collar and sleeve rolls; Clothes.shoes gives leather shoes. Both are opt-in, so other wearers look as before.

See [Build a face](#build-a-face) before changing a character.

For fictional Krea cast paintings, start from the front. Add
`--guide <folder>` to write flat guide views, paint over them, then
save each result as `<name>-face.webp` and rebuild. `align.py` bends a
painting that drifted using `<name>-marks.json`.

Where present, a `<name>-skin.webp` painted over the whole unwrapped
head at low strength is mixed half and half into the cast skin.

Low and Mid keep Mei's desktop face, eyes and hair. Low still uses smaller
clothing textures and simplified models for the rest of the cast.
After a main cast --phone export and python phone.py, run this from the people
folder with the finished desktop cast. Repeat when her base head changes.
Keep the vertex order. The fitted points, eyelids and lashes use it.

    python ../../../tools/faces/own_head.py people.glb people-phone.glb mei --phone people-phone.glb

The [build](../../../docs/textures/quality.md) limits texture sizes for each tier.
See the [face guide](../../../docs/textures/faces.md) before editing.

For dialogue, pass the line's expression to say(cues, clock, expression).
The audio clock drives the mouth and brow accents. A warm line lifts
the cheeks. A concerned line draws the brows together. Leave inner
thoughts silent. Run node tools/visual-review/face-capture.mjs A --acting
from a fresh checkout to compare the three keeper lines on High and Low.

Add --guide-only with --guide <folder> to export front views without
rebuilding the game models. The four new paintings used the
fictional model guides. Seeds and strengths were Mum 465 / 0.32,
Porter 466 / 0.40, Clerk 467 / 0.37 and Elder 468 / 0.35. The
1600 px pass used the same seeds at 0.28 on those first paintings.

Each face has its own settings for lines at rest, expression and pores.
Mei has no lines at rest. The eye shader uses a neutral tint and a narrow
reflection. Skin roughness varies around the nose, forehead and lower lids.
These details are procedural. The paintings supplied colour. Keung's
dialogue camera frames his head more closely. Click him to check the
result in the shop. Use ?start=keeper&textures=high and compare with
Low. Add &wrinkles=off to disable the skin shader including its fill light.

## Build a face

For a selected portrait, fit the face, hair, eyes and mouth to that
reference. For an original selection like Mei's, start from text with
P-H3-Image. See the [face guide](../../../docs/textures/faces.md) for the
commands and the checks for all tiers and motion.

For an invented person without a portrait, use Krea on a cast head.

The example below exports a guide for the original Mum asset and paints
a skin pass on it from the project root.

    blender -b --python-exit-code 1 -P components/characters/people/people.py -- .local/rocketbox --mum --guide .local/guides --guide-only
    python tools/faces/krea.py .local/guides/mum.png .local/guides/mum-face.png "a Hong Kong woman with side-swept black hair, natural skin detail"

Follow the [painting review](../../../docs/textures/common.md#check-a-painting).
Check the mouth, chin and eyelid alignment before projecting the front onto the head.
Keep UVs consistent with the existing rig. Run `node tools/capture-cast.mjs` and
compare blinks and speech in the game after rebuilding.

To rebuild the three upper-body speech gestures, run
`python tools/gestures.py .local/soma.onnx` with the MotionBricks SOMA model,
NumPy, SciPy and ONNX Runtime.

## Hands

Every person has separate fingers. Index, middle, ring and little finger are 1 to 4 and each has three joints:
`grip1L` (knuckle), `tips1L` (middle joint), `ends1L` (last joint). The thumb has `thumb0L` at the wrist, then
`thumb1L` and `thumb2L`. The older joints `gripL`, `tipsL`, `endsL` and `thumbL` are still there but carry no skin:
every finger turns with them (skeleton.ts, FingerBone), so `close()`, `grip()` and poses that turn those joints
look as they did. A finger joint's own quaternion is laid on top of that.

What to call on a person (hand.ts):

- `close(side, amount)`: all four fingers together, 0 open to 1 fist. Unchanged. Use it where the hand is far away.
- `shape(side, name, amount = 1, from = 'flat')`: the whole hand in a named shape: `flat`, `rest`, `pinch`,
  `wrapThin` (knife, comb, broom), `wrapThick` (glass, bottle), `flatCarry` (tray, parcel, folded cloth), `point`,
  `bowl`. `amount` blends from `from`, for opening and closing over time. A shape is the whole pose: it undoes
  `close()`. Pass your own `HandShape` in place of a name; `HAND_SHAPES` and `mixShapes(a, b, t)` are exported.
- `finger(side, 'index' | 'middle' | 'ring' | 'little', bend, spread)`: one finger. `bend` is 0 to 1 or the three
  joint angles. `thumb(side, [oppose, out, middle, last])` poses the thumb.
- `wrap(side, solid, { from, most, free })`: closes each finger until it touches the thing and returns the shape.
  `solid` is the thing in the hand joint's space: `rod(a, b, radius)`, `block(middle, half, turn)`, `either(...)`,
  and `within(object, solid)` for a solid given in the space of an object parented to the hand. It is a search:
  work it out once for each thing and keep the shape, or each frame only for a thing that moves in the hand.
- `fingerTo(side, finger, point, shape, 'tip' | 'middle')`: bends one finger to a point, such as a thumb into a
  scissor ring. `jointsIn(side, finger, shape)` and `tip(side, finger, out)` say where a finger is.

Place the thing clear of the palm by its own radius before wrapping: a finger part that already touches stays
where it is. world/kowloon/shops/barber/salon-day.ts (fit, shapeOn, fingers) is the worked example: scissors hung
on the thumb and middle finger, a glass, a roller, a comb pinched by its end, a broom handle.

holds.ts puts a hand on a thing: `clasp` moves the arm and wrist so a bar lies in the fist, `lay` rests the palm
on a surface, `pinch` and `between` hold a small thing, and `idle` is a relaxed hand.

The joints were added to the present .glb files in place by fingers.py, which takes each hand vertex's weights
from its Rocketbox avatar and changes nothing else (pictures, face shapes, points and old joints are byte for
byte the same). Run it again after any fresh people.py export only if that export predates rocketbox.py's finger
joints; a new export already has them. It needs each body avatar's `<Avatar>/<Avatar>_facial.fbx`:

    blender -b --python-exit-code 1 -P components/characters/people/fingers.py -- .local/rocketbox [--check]

tools/motion/hands-stage.html shows the whole cast under plain light for close looks at hands and faces.
The noodle shop's own models (helper-woman.glb, maker.glb, child.glb) have one-piece hands in their files. They
are split as they load (world/kowloon/studies/shops/noodle-fingers.ts) from noodle-fingers.json, which
tools/motion/noodle-fingers.py makes from the same Rocketbox avatars. Run it again after rebuilding one of
those models: blender -b -P tools/motion/noodle-fingers.py -- .local/rocketbox

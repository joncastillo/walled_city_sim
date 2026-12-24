# People

The cast includes seven whole bodies and a seated customer's head and neck. The base cast is fictional. Follow the recorded likeness rule for scene variants and export them separately. Await loadPeople() for the base cast or loadPeople(true) to include Mum, then call person(name, { top, bottom }) with cloth colors. Feet are at the origin, facing -Z. Turn bones to pose, or use reach(side, point) and close(side, amount) for hands. Call update(time, dt) every frame. say(cues, clock) moves the mouth with a recording and hush() closes it.

skeleton.ts straightens the rig so limbs hang down at zero rotation. ../routine.ts drifts between short actions of uneven length.

The people are adapted from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), used under the MIT license in LICENSE-rocketbox.md. people.py mixes heads, bodies and hair, ages Uncle Keung and gives Mei a child's proportions.

To rebuild, put each avatar's facial FBX and textures in one folder per avatar, then run:

    blender -b -P people.py -- <folder> [preview.png]

Spare people (porter, clerk, elder) live in crowd.glb. Await loadCrowd() after loadPeople(). Build it with --crowd. Keep the High master intact and let Vite make the smaller tiers.

Build Mum separately with --mum after the avatar folder.

The 7/F patient, nurse, doctor and child live in clinic.glb. Await loadClinicCast() after loadCrowd(). Build it with --clinic; it also needs Rocketbox's Male_Child_01, Medical_Female_01, Medical_Male_01 and Female_Adult_01.

Clothes.jacket puts a loose buttoned jacket (jacket.ts) over any figure. It is measured on the posed body and skinned to it.

For figures seen close (finish.ts): Clothes.ownSkin paints rolled forearms, singlet skin and sandalled feet in the figure's own hand colour and presses away leftover collar and sleeve rolls; Clothes.shoes gives leather shoes. Both are opt-in, so other wearers look as before.

Faces are repainted from the front. Add --guide <folder> to write flat guide views, paint over them, then save each result as <name>-face.webp and rebuild. align.py bends a painting that drifted, using <name>-marks.json. The current paintings come from a local image model and show nobody real.

A <name>-skin.webp, painted over the whole unwrapped head at low strength, is mixed half and half into the skin; every character has one, painted by .local scripts at 0.14 to 0.5 strength.

Low uses the simplified people-phone.glb mesh. After a main cast --phone export, run python phone.py. The [build](../../../docs-project/textures/quality.md) limits texture sizes for each tier. See the [face guide](../../../docs-project/textures/faces.md) before editing.

For dialogue, pass the line's expression to say(cues, clock, expression).
The audio clock drives the mouth and brow accents. A warm line lifts
the cheeks. A concerned line draws the brows together. Leave inner
thoughts silent. Run node tools-project/visual-review/face-capture.mjs A --acting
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

For a final face, [sculpt a custom head](../../../docs-project/textures/faces.md)
and export a separate GLB. Reuse compatible skeletons and expressions.
Use stock faces only for placeholders.

The example below exports a guide for the original Mum asset and paints
an optional skin pass from the project root.

    blender -b --python-exit-code 1 -P components/characters/people/people.py -- .local/rocketbox --mum --guide .local/guides --guide-only
    python tools-project/textures/h3.py .local/guides/mum.png --prompt "Edit <Picture 1>. Add natural skin detail to this woman with side-swept black hair. Keep the face, pose, outline and framing."

Follow the [painting review](../../../docs-project/textures/common.md#check-a-painting).
Check the mouth, chin and eyelid alignment before projecting the front onto the head.
Keep UVs consistent with the existing rig. Run `node tools-project/capture-cast.mjs` and
compare blinks and speech in the game after rebuilding.

To rebuild the three upper-body speech gestures, run
`python tools-project/gestures.py .local/soma.onnx` with the MotionBricks SOMA model,
NumPy, SciPy and ONNX Runtime.

To put hands on things over a clip, use hand-track.ts: a timed list of grips for each hand (where, which way the
fingers and palm face, how far closed), laid on after the clip has posed the arms. packers.ts is the example.
Its five plans are written by `python tools-project/motion/packing-plans.py`; bake each with
tools-project/motion/gestures.py, and film them with `node tools-project/motion/film.mjs OUT.mp4 0 10 --stage packing`.

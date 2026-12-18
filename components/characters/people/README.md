# People

Four whole bodies (keeper, barber, Mei, Mum) and one head and neck (customer), all fictional. Await loadPeople() for the base cast or loadPeople(true) to include Mum, then call person(name, { top, bottom }) with cloth colors. Feet are at the origin, facing -Z. Turn bones to pose, or use reach(side, point) and close(side, amount) for hands. Call update(time, dt) every frame. say(cues, clock) moves the mouth with a recording and hush() closes it.

skeleton.ts straightens the rig so limbs hang down at zero rotation. ../routine.ts drifts between short actions of uneven length.

The people are adapted from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), used under the MIT license in LICENSE-rocketbox.md. people.py mixes heads, bodies and hair, ages Uncle Keung and gives Mei a child's proportions.

To rebuild, put each avatar's facial FBX and textures in one folder per avatar, then run:

    blender -b -P people.py -- <folder> [preview.png]

Spare people (porter, clerk, elder) live in crowd.glb. Await loadCrowd() after loadPeople(). Build it with --crowd, then run phone.py crowd.

Build Mum separately with --mum --phone after the avatar folder. Both device sizes use mum.glb.

Faces are repainted from the front. Add --guide <folder> to write flat guide views, paint over them, then save each result as <name>-face.webp and rebuild. align.py bends a painting that drifted, using <name>-marks.json. The current paintings come from a local Krea 2 model and show nobody real.

A <name>-skin.webp, painted by Krea over the whole unwrapped head at low strength, is mixed half and half into the skin; every character has one, painted by .local scripts at 0.14 to 0.5 strength.

Low uses the simplified people-phone.glb mesh. After a main cast --phone export, run python phone.py. The [build](../../../docs/texture-quality.md) limits texture sizes for each tier. See the [face guide](../../../docs/textures/faces.md) before editing.

For dialogue, pass the line's expression to say(cues, clock, expression).
The audio clock drives the mouth and brow accents. A warm line lifts
the cheeks. A concerned line draws the brows together. Leave inner
thoughts silent. Run node ai_automation/face-capture.mjs A --acting
from a fresh checkout to compare the three keeper lines on High and Low.

Keung's face uses three crease masks and a separate pore texture. The
dialogue camera frames his head more closely. Click him to check the
result in the shop. Use ?start=keeper&textures=high and compare with
Low. Add &wrinkles=off to disable the skin shader including its fill light.

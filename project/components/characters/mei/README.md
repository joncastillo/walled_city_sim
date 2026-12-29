# Mei

Mei faces local -Z. The game scales the cast body to about 1.19 m. Call
`mei()` after `loadPeople()`. Move and turn the model before calling
`animate(time, dt, speed, air)`. Time is in seconds, speed in metres per
second and the optional wind vector is in world space. The explorer passes
the current weather. Use `npm run dev` and open `/?preview=mei` to orbit
the walking model.

Mei is fictional. Her clothes and satchel are interpretations. Their
period accuracy is unverified.

The lead wears [portrait 3](../../../docs/textures/faces.md#mei). Her
head, side part, loose hair and ponytail are the same on every tier.
Ultra uses High. The game resolves fewer individual strands at a
distance or with fewer pixels. `hair.ts` replaces the old fringe and tied hair. `crown.ts` lays out the
part. `tail.ts` keeps the tie on her head while two joint chains swing
around the shoulders and optional satchel. `clothes.ts` moves the shirt
hem and cuffs. These are local deformations of skinned clothing.

`travel.ts` handles starting, turning and stopping. The walking speed is
1.35 m/s, running is 3.367 m/s and climbing is 1.04 m/s. `gait.ts` uses
distance travelled to time the steps. It uses the supplied speed for an
in-place preview. A jump of more than 0.6 m resets the feet. Each planted
shoe rolls about a contact point. Stairs are treated as a slope using the
model's height change, without sampling individual treads.

`stride.ts` blends the tracks in `strides.json`. From `project/`, use
`python tools/motion/mei-strides.py soma.onnx KIMODO_FOLDER` to rebuild
with the salon's MotionBricks SOMA v6 model and Kimodo skeleton. The
browser only reads the baked tracks. Run `node tools/motion/mei-check.mjs`
to check the gait, garment motion and ponytail with and without the bag.
The same check measures hair highlights from ten angles under the Ultra
lens. Check the hair above the ear and the ends of the ponytail in the
noodle shop as well. A single bright strand can spread into a white spot.

`hands.ts` opens the fingers on the back swing and curls them into loose
fists for the run. It also holds the poses for touching taps, knobs, cans
and towels in `apps/surroundings.ts`. `tools/motion/mei-stage.html`
shows her hands close up.

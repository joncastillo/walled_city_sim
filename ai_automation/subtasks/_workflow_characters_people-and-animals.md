# People and animals

Use the [asset contract](_workflow_shared_reusable-components.md). Keep identity, shape, surface,
motion and scene direction separately replaceable. Review the real rig
from all sides before spending time painting it.
For edits, use only the relevant steps below. A clothing change can reuse
face and gait evidence if the rig, silhouette and movement are unchanged.

## People

For each playable person, identify the required actions. Reuse working
motion and [create missing actions](_workflow_motion_generation.md).
Use the [movement review](_workflow_motion_review.md) for acting,
gait and hand contact. Use a species-specific rig for animals.

1. Follow the character design and age in the scene brief. When refining
   a rig, preserve topology, joint names and existing expression channels.
   Check proportions against anatomical references.
2. Capture the neutral grey head at front, profile and three-quarter.
   Check skull volume, ear placement, socket depth, eyelid thickness,
   lip seal, teeth clearance and the neck junction. Correct anatomy on
   the mesh. Repeat at the extremes of jaw, eye and brow movement.
3. Check the UVs around the lips, lids, ears, hairline and neck. If the
   unwrap changes, update the rig and reproject dependent maps together.
4. Keep freckles and blemishes in the colour map. Remove painted shadows
   and glints. Check frontal alignment separately from the full wrap.
5. Preserve the avatar normals. Bake new tangent-space normals from a
   detailed mesh when the underlying shape changes. Avoid deriving relief
   from pigment. Check existing pore, wrinkle and roughness inputs before
   increasing strength. In moving side light, wrinkles should look recessed.
6. Move the light and check that the eye reflection follows it and disappears
   behind the closed lid. Compare cheeks, lips, wet lid margins, corneas and hair under the same
   lamp. Look for moving eye reflections and natural shadow at the roots.
   Check the final render at each supported quality level, including a dim interior.
7. Test gaze tracking, a complete blink, emotional anticipation, dialogue
   and relaxation. Check silent listening. Match poses, audio
   and language across takes. Protect identity on the simplified mesh.
8. For bodies and clothes, test contact at heel strike, full weight,
   toe-off, stairs, turns, reaching and sitting. Fit cloth to the rig.
   Check weave scale, seams, folds at joints, hair roots and collisions.
   Compare a second body or garment using the same attachment interface.

## Face and likeness

Each head is the project's rigged base head. The base head keeps its eyes, lids, teeth,
skeleton and expression shapes, so every face talks and blinks at once.
The host project's face guide names the base head and the tools.

Which painter to use depends on where the face comes from:

- A new face, with no picture to copy: paint it with Krea over flat guide
  views of the base head, as the host project's face guide shows. Steps 2 to 5
  below do not apply.
- A face copied from a reference: follow all the steps below, painting with
  P-H3-Image.

Work in the order the owner gives. Finish one person before the next.
Aim for a first scored head within 30 minutes. Record the time taken.

1. Identify the character from the brief. Record the source photos, their
   angles and what is unclear. For fictional people, follow the approved
   design. Vary the cast: age, build, height and looks.
2. Make one sharp front portrait with P-H3-Image from the reference: whole
   head, even light, plain white background. Keep age, marks and build.
   Ask for soft, shadowless light: shadows and deep folds in the portrait
   get painted onto the skin and make the face look older and thinner.
3. Make one to three head shapes from the portrait. Keep the best.
4. Reshape the base head to that shape using matching face points. The
   eyeballs, lids, lashes, teeth and tongue are separate pieces: move
   each with the skin around it. Then check the lips close, the whites
   and irises show, the closed lids have the colour of the skin beside
   them, the teeth show when the mouth opens and the neck joins the body.
5. Paint the skin. The front portrait paints the face. Repainted side and
   back views paint the rest. Even out baked light and match tones at joins.
6. Fit a ready-made hair style. Make hair from the pictures only when no
   style fits.
7. Set the body to the reference: height, build and skin tone.
8. Render a smile, talk, blink, surprise, anger and laugh. Check teeth,
   tongue, lids and eyes stay in place.
9. Let the build make the desktop, laptop and phone versions.
10. Look at the head in the game before scoring: front, the photo's
    angle, a blink and an open mouth, at talking distance. Capture the
    present head from the same cameras. Replace the present head only
    when the new one looks better from the front as well as the side.
    Until then keep it on a branch.
    At every look, check by eye: ears keep a natural shape, sideburns are
    sharp, the hair has no break or join, closed eyelids match the skin, and
    the skin has detail for the age without shine.
11. Score the head with the parts below. Use measured face points and a
    separate scorer. Ask the scorer three times and average. Show a
    progress page with pictures, model tags and times.

| Part | Weight |
| --- | --- |
| Likeness from the front | 20 |
| Likeness at the photo's angle | 20 |
| Profile and head shape | 15 |
| Skin | 15 |
| Eyes, lids and mouth | 10 |
| Expressions | 10 |
| Hair | 10 |

A measured likeness score does not see black eye sockets, grey lids or a
missing mouth. Trust the game pictures over the number.

Fix the worst fault first and render only the views it changes. Stop a
person after two tries in a row bring no gain, and keep the best. A fault
that every head shares (eyes, lids, teeth, neck join) is fixed once on
the base head, not on each person.

## Animals

1. Choose the actual species and age. Measure body length, shoulder height,
   joint limits, toe placement and eye orientation from independent views.
   Use motion references for gait. Mark inferred behavior separately.
2. Build the spine and limb chain before fur, feathers or scales. Use
   real contact points for pads, claws, hooves or perches. Check leg order,
   center of mass, tail balance, wing clearance and breathing as applicable.
3. Keep anatomy and the shared rig separate from coat pattern, individual
   markings and behavior. Orient fur or feathers along growth. Use cards
   only where they improve silhouette. Simplify without losing species cues.
4. Let the scene supply terrain samples, obstacles, threats and destinations.
   Use local states such as idle, move, startle and recover. Keep movement
   speed consistent with stride. Seed variation in timing and awareness.
5. Capture rest, acceleration, a turn, stopping and interaction with a
   slope or obstacle. Run two individuals together. Check feet for sliding,
   clipping and floating, and check that removing one leaves the other
   active. Save both stills and motion.

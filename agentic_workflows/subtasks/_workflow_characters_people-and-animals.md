# People and animals

## Before you start

Use the [asset contract](_workflow_shared_reusable-components.md). Keep identity, shape, surface,
motion and scene direction separately replaceable. Review the real rig
from all sides before spending time painting it.
For edits, use only the relevant steps below. A clothing change can reuse
face and gait evidence if the rig, silhouette and movement are unchanged.

## Steps

### People

For each playable person, identify the required actions. Reuse working
motion and [create missing actions](_workflow_motion_generation.md).
Use the [movement review](_workflow_motion_review.md) for acting,
gait and hand contact. Use a species-specific rig for animals.

1. Follow the character design and age in the scene brief. When refining
   a rig, preserve topology, joint names and existing expression channels.
   Check proportions against anatomical references. Vary age, build,
   height and appearance across the cast.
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

### Face and likeness

Choose the source before shaping the head. Follow the host project's face
guide for allowed images, tools, rig and budget. Record the source, rights,
age, distinguishing features and what was inferred. Keep a fictional
identity marked fictional even when it has a portrait.

- For a supplied or chosen likeness, use that reference. Keep the person's
  hairstyle, skin tone and markings unless the brief changes them.
- For an original portrait selection, generate distinct neutral candidates
  from the brief alone. Use comparable light and framing. Number them and
  record the model, seed and settings. Keep the selection separate from
  alternates. A rejected head should not condition the next set.
- For an invented face with no portrait, use the host's cast method, such
  as painting flat guides of a rigged head with Krea.

For an assigned fit, use the [portrait handoff](_workflow_characters_portrait-handoff.md).
Work in the owner's order, one person per maker. Aim for a first scored
head within 30 minutes. Record the time taken.

1. Use a sharp, neutral front view in soft even light. Keep the original
   angle. Get matching three-quarter and profile views. For tied or long
   hair, check the part, hairline, tie and back. Mark generated views as
   inferred. Reject views that change the face. Use pulled-back hair only
   as a fitting aid.
2. Fit the neutral shape in small steps. Preserve a compatible talking,
   blinking rig or add these controls to a custom head. Move the eyes,
   teeth and mouth with the skull. Check the grey mesh from the front,
   45 degrees and both sides. Measure landmark spacing and depth. For a
   child, check age-specific proportions, cheek volume below the eyes,
   jaw, chin, neck and body together. Check the slope of the nose.
3. Wrap the colour to the sides, ears and neck. Match exposed hands under
   the same light. Keep skin detail appropriate to the age. Preserve
   natural asymmetry. Leave smiles and frowns to the rig.
4. Fit the hair and clothing to the moving body. Check the silhouette
   from behind, roots and individual strands close up. Anchor ties and
   seams. Test motion, wind where supported, and settling after a stop.
   Check the shoulders, collar, straps and bag for intersections.
5. Watch gaze, speech, smile, frown, surprise, anger and laughter, then
   return to rest. Step through the blink. The fold should follow the
   person's lid and relax on closure. Check for stretched skin, doubled
   lashes and visible iris or glint through either lid from both sides.
6. Compare the current and candidate rigs from matched cameras in the game.
   Check the original angle, front and both profiles at talking distance,
   then normal play. Repeat under room lighting on each supported tier.
   Verify the loaded identity, hair and expression rig after streaming.
   Check distant simplification and near detail at actual output resolution.
   Keep the candidate on a branch until it improves both front and profile.
7. Score the head with the parts below. Use measured face points and a
   separate scorer. Save all three ratings from that scorer in the scene
   database and report their average. Show a
   progress page with pictures, model tags and times. Use the run guide's
   separate whole-character grades for `judge`.

| Part | Weight (%) |
| --- | --- |
| Likeness from the front | 20 |
| Likeness at the photo's angle | 20 |
| Profile and head shape | 15 |
| Skin | 15 |
| Eyes, lids and mouth | 10 |
| Expressions | 10 |
| Hair | 10 |

Inspect the game images for missing mouth geometry, dark eye sockets
or grey eyelids. A high landmark score can miss those faults.

Fix the most visible fault first. Render only the affected views.
Keep the best version after the [configured number of ties or losses](../06_WORKFLOW_CHARACTERS.md).
Fix defects shared by the cast once on the base head.

### Animals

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

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Shape and identity | Compare matched front, side and angled views with the approved design or species references. |
| Movement | Show a full action and return to rest. Check foot contact, joint limits and clothing or coat movement. |
| Review | For people, record head scores separately from whole-character grades. For animals, save stills and a motion clip. |

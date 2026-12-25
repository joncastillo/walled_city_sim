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

Every head is made from pictures of that person and fitted to one shared
face mesh. The shared mesh carries the skeleton, expression shapes, eyes,
teeth and picture layout, so every head animates the same way. Stock heads
are not used. The host project lists its tools in its own face guide.

1. Identify the character from the brief. Record the source photos, their
   angles and what is unclear. For fictional people, follow the approved
   design. Vary the cast: age, build, height and looks.
2. Make identity pictures with P-H3-Image from the reference: front, shaved
   front, three-quarter, both profiles and back. Use plain backgrounds and
   soft even light. Keep age, marks and build. Enlarge the shaved front to
   show pores.
3. Cut the shaved front cleanly onto white. Make one to three head shapes
   from it and keep the best. Check that the back of the head is round.
4. Fit the shared face mesh to the head shape using the face points of the
   portrait. Check lips close, eyes sit behind the lids, teeth sit behind
   the lips and the neck joins the body.
5. Paint the skin from the pictures. The front portrait paints the face.
   Three-quarter pictures paint the cheeks, temples and jaw. Side and back
   pictures paint from the ear back. Place face pictures by face points.
   Even out baked light. Match tones where pictures meet and into the body.
6. Make a second head shape from the front picture with hair. Keep what
   stands clear of the shaved head as the hair part. Paint its strands
   from repainted views. Give long hair chains of points that can move.
7. Set the body to the reference: height, build and skin tone.
8. Render the expressions: smile, talk, blink, surprise, anger, laugh.
   Check teeth, tongue, lids and eyes stay in place.
9. Let the build make the desktop, laptop and phone versions from the one
   master.
10. Score each try with the measured face points and a separate scorer.
    Use the parts and weights below. Show a progress page with the pictures
    and model tags. Fix the worst fault first. Stop after three tries in a
    row bring no gain, and keep the best.

| Part | Weight |
| --- | --- |
| Likeness from the front | 20 |
| Likeness at the photo's angle | 20 |
| Profile and head shape | 15 |
| Skin | 15 |
| Eyes, lids and mouth | 10 |
| Expressions | 10 |
| Hair | 10 |

Parts that are not built yet score 0. Show the score on built parts beside
the total. Score a shaved head against shaved pictures.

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

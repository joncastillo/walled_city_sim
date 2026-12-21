# People and animals

Use the [asset contract](_workflow_reusable-components.md). Keep identity, shape, surface,
motion and scene direction separately replaceable. Review the real rig
from all sides before spending time painting it.
For edits, use only the relevant steps below. A clothing change can reuse
face and gait evidence if the rig, silhouette and movement are unchanged.

## People

For each playable person, identify the required actions. Reuse working
motion and [create missing actions](_workflow_character-motion-generation.md).
Use the [movement review](_workflow_character-motion-review.md) for acting,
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

1. Identify the character and intended likeness from the brief. Gather
   age-appropriate front, profile and three-quarter photos where available.
   Record source IDs, viewing angle and uncertain features. For fictional
   characters, keep the existing face as the identity reference.
2. Start with the closest compatible rig. In Blender, fit a high-resolution
   master to matched views. Check eye spacing, nose projection, cheek
   volume, jawline and silhouette on the grey mesh before painting.
   Transfer detail to the game mesh while preserving its expression shapes.
3. Try the Blender result first. If skin colour or fine surface detail
   still falls short, use Krea on a guide from that same head at low
   strength. Reject changes to identity, age or landmark positions.
   Fix shape in Blender. Keep lighting and eye highlights out of the paint.
4. Save the master, game asset, source links and any generation settings.
   Give the independent checker matched views and a short blink and speech
   sample. Reuse an existing sample if the face and rig are unchanged.
   Check the closest in-game view and the lowest tier before acceptance.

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

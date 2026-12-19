# People and animals

Use the [asset contract](contract.md). Keep identity, shape, surface,
motion and scene direction separately replaceable. Review the real rig
from all sides before spending time painting it.

## People

For a change to acting, gait or hand contact, use the [movement review](../movement.md).

1. Read the [face guide](../../docs/textures/faces.md) and
   [cast notes](../../components/characters/people/README.md). Preserve
   fictional identity, age, topology, joint names and existing expression
   channels. Use consented or licensed anatomical references. Do not
   transplant the identity of a real person.
2. Capture the neutral grey head at front, profile and three-quarter.
   Check skull volume, ear placement, socket depth, eyelid thickness,
   lip seal, teeth clearance and the neck junction. Correct anatomy on
   the mesh. Repeat at the extremes of jaw, eye and brow movement.
3. Export a guide in an isolated checkout. Save a UV checker, landmarks
   and masks for lips, eyelids, brows, ears, mouth and eye islands.
   Check the seam behind the ears and the hairline. Keep UV changes
   versioned with the rig and reproject dependent maps together.
4. Author flat skin colour without shadows or glints. When Krea is
   enabled use the actual unwrapped guide at low strength. For Kowloon
   keep <name>-face.webp for frontal alignment and <name>-skin.webp for
   the full wrap. The current exporter blends the wrap at half strength.
   Check alignment on the moving mesh before accepting a painting.
5. Preserve the avatar normal map. For shape changes bake tangent-space
   normals from a detailed head onto the final UVs. Mask fine pore relief
   by region and age. Avoid turning freckles, brows and painted creases
   into relief. The current pored function estimates detail from brightness.
   Test a dedicated pore map separately before replacing it.
6. Follow the [skin and gloss map guide](../../docs/textures/faces.md#how-to-test-skin).
   Separate skin, lips, wet lid margin, cornea and hair response. Check
   for live eye catchlights and avoid highlights in the colour map.
   Verify the exported maps reach the runtime shader on each tier.
   Kowloon's current physical material copies scalar roughness. Adding
   a roughness image also requires export and runtime wiring.
7. Test gaze tracking, a complete blink, emotional anticipation, dialogue
   and relaxation. Check silent listening. Use the face guide's exact
   poses, audio and languages. Protect identity on the simplified mesh.
8. For bodies and clothes, test contact at heel strike, full weight,
   toe-off, stairs, turns, reaching and sitting. Fit cloth to the rig.
   Check weave scale, seams, folds at joints, hair roots and collisions.
   Compare a second body or garment using the same attachment interface.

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
   active. Preserve the objects frames and supply motion as well.

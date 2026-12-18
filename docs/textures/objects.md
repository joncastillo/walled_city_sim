# Run one object or surface pass

Read [common instructions](common.md) first. Invoke with "Run docs/textures/objects.md for <queue id or asset name>". With no target take the first eligible object. Work on one item through review. Use faces.md for heads and eyes. Clothing belongs here, including its movement on the body.

## Diagnose before painting

1. Trace the visible mesh to its actual material and UVs. Record the real dimensions, UV repeat in metres, camera distance and what touches or shelters it. Find the largest discrepancy at walking distance. Check a second angle with flat colour and moving light. A wrong outline needs geometry. Sliding detail needs UV work. A missing contact shadow needs placement or lighting. Resolve the cause within scope or log a blocker.
2. Choose a real construction reference and a separate evaluation photograph. For a tiled surface, compare equal physical areas. Establish what is clean, recently repaired or frequently handled. Identify where water enters, travels and dries. Photograph age, grime and discolouration are separate things.
3. Capture the baseline below. Change one cause per attempt. Preserve a clean source master. Use a licensed scan for material structure or author the surface. Use the shared Krea instructions for local painting. Unattended paintings are candidates only.

For a painted steel gate, try "Front-on material study at 50 cm scale. Thin dull green enamel over steel. Bare polished latch path, intact paint high up, small rust blooms at welds, gravity streaks below screw heads. Diffuse even light. Preserve panel spacing. No baked shadow, text, repeated rust stamps or dramatic grading."

4. Use colour for pigment, normals for actual relief, roughness for highlight spread and geometry for silhouettes. Inspect paint.py's brightness-derived normals under raking light. Remove false relief from stains and shadows. Anchor leaks and repairs in world space or a unique mask. Inspect a 3 by 3 repeat for tiles. Run optional diagnostics only on a comparable material crop.
5. Rebuild and repeat each capture. Use the same object at natural scale. For moving props also perform the action twice and inspect hand contact, pivots and final state. For a static wall move along it past two joins.

Frames: walk close grazing night low

For barecement, verify the upper bays on the east skyline in south/frontage/block.ts. The standard flyover faces the west exit. In a temporary comparison camera, look from (skyline.x - 13, 29, skyline.z + 1) at (skyline.x, 30, skyline.z). Check for repeating repairs beside windows and runoff stripes unrelated to sills. Also compare from a reachable viewpoint.

Save High at player height in daylight, closest reachable detail, a second oblique angle and night under the local lamp. Save Low from the walk position. Keep real shelter, weather and adjacent geometry. Use the shared review command with kind objects.

## Mandatory object criteria

- [ ] construction - Thickness, fasteners, joints, bevels, weight and supports make sense at actual scale. No floating, clipping or painted-on silhouette details.
- [ ] material - The material is identifiable in diffuse and grazing light. Highlights follow the view. Glass, enamel, wood and exposed metal have distinct responses where present.
- [ ] mapping - Grain, mortar and weave fit nearby physical landmarks. No UV stretch, mirrored lettering, obvious tile landmarks, seams, sparkle or relief from printed detail.
- [ ] history - Wear follows touch, friction, repairs, shelter and gravity. Smooth protected areas remain. No uniform dirt filter, generic grunge or inappropriate modern finish.
- [ ] integration - Contact, cast shadows, wetness and reflections agree with adjacent objects and the light source. No baked highlights, bright outlines or crushed detail.
- [ ] use - The object reads at walking distance, fits the period and survives the closest allowed view. Moving parts stay aligned or static joins stay continuous through a camera move.
- [ ] tiers - Low preserves silhouette, readable signs and material identity. No new blur, broken normals or distracting aliasing. Record the Mid check in the run notes.

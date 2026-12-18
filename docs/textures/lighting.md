# Run one lighting refinement

Read [common instructions](common.md) first. Invoke with "Run docs/textures/lighting.md for <room or street>". Select an eligible lighting row. Work per room or connected lighting zone. Read engine/lighting/README.md and the room's placement and material code.

## Timing and ownership

1. During layout, block in the sun, windows and practical lamps. Test a cheap bake after the shell and openings exist. Check scale, bounce and readable paths before detailed dressing. Mark this provisional.
2. For the final bake freeze wall thickness, ceilings, doors and openings, counters, large furniture, fixed clutter, emissive fixtures, major reflectance and sky inputs. Verify the rendered room matches the baker. Record paths, transform, revision, source strengths, sky, samples and atlas size. Wait for geometry and material edits in this zone to land. Other rooms may still be in production.
3. Keep people, carried items, moving shutters, fan blades, moving water and switchable light contributions out of static shadows and bounce. Set userData.excludeFromBake on moving subtrees to exclude both receivers and casters. The liveLight flag alone excludes receivers only. Inspect the exported bake scene for hidden casters. Use live light, contact shadows and reflections where needed. Test removal of a bottle, the moving door and a lamp switch wherever present. Uncle Keung's power outage must stay candlelit.
4. Reopen the lighting row when an occluder moves, a wall or opening changes, a fixture changes or a large surface changes reflected colour. Rebuild affected neighbours when light crosses boundaries. A minor label edit needs a check only. Record why a previous bake remains valid. Never paint fixed room shadows into reusable colour maps.

## Build and inspect

Use Blender for derived lighting after the High materials are ready. Krea is for artwork. Surface light, reflection probes and live lights have distinct jobs. For the existing hairdresser run from the repo root with Blender on PATH or substitute its full path.

    npm run build

The prebuild discovers world/**/bake-scene.ts. Each scene has its own dependency fingerprint in .local/lightmaps. When inputs change, it exports that scene and compares its light transport inputs with surface-light.json. Blender runs only for new or changed bake data or invalid output. Reuse is safe for a dialogue edit or a code comment. A cold checkout compares scene data first. Review and commit the generated image and JSON alongside the layout before release.

For a targeted check use node tools/bake-surfaces.mjs world/kowloon/studies/hairdresser. The separate HDR reflection probe is outside the surface bake. When reflection geometry changes run node tools/bake-salon.mjs blender and inspect the reflected fixtures.

For another room create its own bake-scene.ts beside the layout. Export bakeScene() with room, size, lamp, lampColor, sky and samples. The build will discover the folder automatically. The salon probe command is salon-specific. Follow the salon's indirect.ts for loading, use distinct tier keys for additional rooms, and register any new asset paths in the tier builder and publish allowlist. Apply after finishes and before batching. Keep surface-light.webp and surface-light.json together. Treat a stale layout warning or a silent fallback to live lighting as a failure.

Compare /?start=salon and /?start=salon&bake=off in the same light. The baseline is the previous playable lighting. Bake-off is an additional diagnostic. Walk through the doorway in both directions. Check a moving person against the fixed surroundings. Evaluate wet and dry conditions and any power change.

For the street, run the dev server at 127.0.0.1:5173. Put an array such as [{"name":"baseline","look":{},"pool":1}] in .local/candidates.json. Specify all changed settings on each candidate to avoid carrying values across tests.

    node tools/lighting/run.mjs .local/candidates.json
    python tools/lighting/grade.py

Use these readings to locate clipped or crushed regions only. Inspect the actual scene and all four street views. Neither the street grade nor a texture score can approve a room.

Frames: approach threshold interior contact night low

Capture High daylight on approach, at the entrance, inside facing the opening and close to a fixed contact. Repeat the interior at night and at Low daylight. For streets use the shopfront as the threshold. Supply matched motion.mp4 clips of the transition with exposure settling visibly. Use kind lighting for review.

## Mandatory lighting criteria

- [ ] sources - Direction, penumbra, colour and falloff follow windows, weather and powered fixtures. The unpowered shop stays dark away from its candles.
- [ ] bounce - Reflected colour weakens with distance. Recesses retain detail. No universal grey fill, double lighting, black corners or glowing wall seams.
- [ ] contact - Furniture rests on the floor, undersides darken naturally and wall joints stay grounded without heavy outlines, leaks or atlas bleeding.
- [ ] adaptation - Doorway transitions settle smoothly without an exposure jump or a distracting brightness pulse. Skin and signs remain legible.
- [ ] movement - Moving people and objects share the surrounding light. No ghost shadows, frozen reflections or light left behind by an extinguished source.
- [ ] materials - Wet and dry surfaces respond differently. Highlights follow the observer. Normal maps preserve relief without sparkling or painted reflections.
- [ ] tiers - Low and Mid preserve light direction, visibility and atmosphere. No stale bake warnings, lightmap seams, missing probes or new stalls.

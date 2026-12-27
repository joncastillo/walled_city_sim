# Review one room or street

Read [common instructions](common.md) first. Pick the requested area or next ready lighting row. Match the reference photo's time, weather, camera and light sources.

## When to bake

1. Test daylight and lamps once the shell and openings exist. Check the walking route before adding detail.
2. Finish fixed walls, furniture, fittings, major finishes and lights. Keep people, moving doors and carried items out of the bake with userData.excludeFromBake. The liveLight flag alone still allows shadows.
3. Run `npm run bake:room -- ROOM_FOLDER` for each room you own. `npm run build` checks every room with bake-scene.ts in every building and rebuilds each stale map, so keep it for a release. Commit surface-light.webp and surface-light.json together. Inspect any warning or unexpected fallback.
4. Recheck after moving fixed objects or changing sky, lamps or major colours. Include neighbouring rooms when light crosses an opening. Check that switched lights and picked-up items leave no ghost shadows.

## Check the north block

The default block [reuses the salon](../../world/kowloon/north-block/build.ts).
Compare `/?preview=block&view=barberIn` with the same URL plus `&bake=off`.
This [switch](../../world/kowloon/studies/hairdresser/indirect.ts) disables
both the salon surface map and the HDR probe. Isolate them in a local test
before attributing a change to bounce alone.

The alley uses [live lights](../../world/kowloon/north-block/preview.ts).
The salon bake does not cover it. Check the [renderer](../../apps-project/main.ts)
before tuning shadows. The block skips the older lane's cinematic pass
and renderer shadow maps.

The [surface baker](../../../engine/lighting/surface-bake.ts) assigns patches
to eligible unmerged BoxGeometry meshes. Imported GLB meshes can cast
shadows without receiving those patches. Test a supported lighting method
on one section before expanding it. Verify the map loads and is applied
before batching. A successful build alone cannot prove coverage.

## Check the result

See [bake setup](../../engine-project/lighting/README.md). For the salon compare /?start=salon with /?start=salon&bake=off. Keep the previous playable lighting as the baseline. If reflected geometry changed, refresh the separate HDR probe with node tools-project/bake-salon.mjs blender.

For the older street study run the dev server on 127.0.0.1:5173. Save [{"name":"baseline","look":{},"pool":1}] in .local/candidates.json. Give each new candidate all changed settings.

    node tools-project/lighting/run.mjs .local/candidates.json
    python tools-project/lighting/grade.py

Use the readings to find clipped highlights and lost shadows. Judge the actual game in motion.

Frames: approach threshold interior contact night low

Capture High daylight on approach, at the entrance, inside facing the opening and close to a fixed contact. Repeat the interior at night and at Low daylight. For streets use the shopfront as the threshold. Supply matched motion.mp4 clips of the transition with exposure settling visibly. Use kind lighting for review.

## Mandatory lighting criteria

- [ ] likeness - Compare the direction, contrast and shadow softness to the photo. Identify any unexplained difference.
- [ ] sources - Every light has a visible fitting. Direction, penumbra, colour and falloff follow windows, weather and powered fixtures. The unpowered shop stays dark away from its candles.
- [ ] bounce - Reflected colour weakens with distance. Recesses retain detail. No universal grey fill, double lighting, black corners or glowing wall seams.
- [ ] contact - Furniture rests on the floor, undersides darken naturally and wall joints stay grounded without heavy outlines, leaks or atlas bleeding.
- [ ] adaptation - Doorway transitions settle smoothly without an exposure jump or a distracting brightness pulse. Skin and signs remain legible.
- [ ] movement - Moving people and objects share the surrounding light. No ghost shadows, frozen reflections or light left behind by an extinguished source.
- [ ] materials - Wet and dry surfaces respond differently. Highlights follow the observer. Normal maps preserve relief without sparkling or painted reflections.
- [ ] tiers - Low and Mid preserve light direction, visibility and atmosphere. No stale bake warnings, lightmap seams, missing probes or new stalls.

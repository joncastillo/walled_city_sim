# How to create a room or scene

Start at the door. In the barber shop, Mei needs to enter, pass the chair and speak to the barber. Prove that route before painting the tiles.

```mermaid
flowchart TD
  A[Sketch the room in metres] --> B[Build the walls and openings]
  B --> C{Can Mei walk through?}
  C -->|No| B
  C -->|Yes| D[Place furniture and lamps]
  D --> J[Check scale, reach and rough lighting]
  J --> L[Match the playable camera in Blender]
  L --> K[Refine shape and materials for each distinct object]
  K --> E[Check copies and clearances in place]
  E --> F{Does it move or switch?}
  F -->|Yes| G[Keep it live]
  F -->|No| H[Bake fixed light if needed]
  G --> I[Compare Cycles and browser views]
  H --> I
  I --> M[Walk the route and check performance]
```

## Block out the room

1. Check the [plan](plan.md) and [room notes](room-audit.md). Use dated references for the layout. Record estimates. Krea can paint a finish but cannot establish where a doorway stood.
2. Use shared measurements for walls, openings and collision. Check the active area's plan and walking code. The [north block](../world/kowloon/north-block/plan.ts) has its own [walk](../world/kowloon/north-block/walk.ts). The older lane uses [navigation.ts](../world/kowloon/navigation.ts).
3. Place simple boxes first. Check the steps, sightlines and clearances from Mei's height. Run `npm run check:seams` with Chrome. Inspect any gaps, curves and rotated items yourself.

## Match the north block in Blender

Start with the barber threshold. Follow the [Blender reference pass](../ai_automation/subtasks/_workflow_blender-reference.md).
Keep the photos, Blender files and comparisons under `.local/`. Put reusable scripts in `tools/`.

1. Run `npm run dev`. In another terminal, use the printed port and a fresh label.

       node tools/map-trace/block-shot.mjs 5173 barber-before barber,barberIn,alley

2. Inspect the High frames under `.local/realism/barber-before/`. Check the console for errors.
   Match the [view coordinates](../world/kowloon/north-block/preview.ts) and
   [camera](../apps/main.ts) in Blender. The helper uses 1280 x 720 and the camera starts at 68 degrees vertical.
   Use `barberIn` for the interior. If the exterior view hides the threshold,
   choose a clear walking position before scoring. Save the position and aim.
   Append `&cam=x,y,z,tx,ty,tz` with those six numbers to
   `/?preview=block&view=barber&textures=high` to repeat the shot.
3. Include the shop opening, road frontage and light sources in Cycles.
   Use the alley as a separate check.
   Check the depth of the frame, contact under the chair and how light falls off
   outside. Pick the biggest mismatch with the photos. Bring one fix into the
   game and repeat the command with a new label.
4. Compare the matched views, then walk through the doorway in both directions
   at `/?preview=block`. Check High, Mid and Low with `&textures=high`, `mid` or `low`.
   Record unsupported light states. The fixed frames cannot measure live speed.

## Make it feel occupied

Follow the [object pass](../ai_automation/subtasks/_workflow_object-and-material-pass.md) for each design, including items that already have textures. Keep the first lighting simple until the fixed contents settle.

Bring in [reusable objects](create-objects.md). Leave a gap where a customer pulled out a chair. Place wear under feet and around handles. Keep a clear route for the occupants. Add [characters](create-faces.md) and [sound](create-audio.md) once the spaces work.

## Decide what needs a bake

A bake stores light on fixed surfaces. Moving a can may need a new bake if it was included in the room's shadow calculation. A carried can should stay out of the bake. Set `userData.excludeFromBake` on moving items. Keep the flame and flickering light live.

For a room that uses a bake, add `bake-scene.ts` alongside it. [The lighting guide](../engine/lighting/README.md) explains the inputs. Run `npm run build`. It runs [bake-surfaces.mjs](../tools/bake-surfaces.mjs) to check the inputs and rebuild stale maps. Chrome checks the scene. Changed bakes need Blender, Python, NumPy and Pillow. Commit `surface-light.webp` with `surface-light.json`.

Check [which surfaces receive the bake](textures/lighting.md#check-the-north-block). For moving water, look at [the tap](../world/kowloon/kwong-ming/workshop/running-water.ts) and [its surface reflections](../materials/impact-film.ts). Check it running and stopped.

## Check it in play

Look back from the chair and check the mirror. Repeat by day and night where supported. Check exploration with the story off. Run `npm run capture` for regression checks. Its barber and salon shots use the older lane. Use the north block helper above for the default scene. To add a camera, follow [progress views](progress/README.md#add-a-progress-view).

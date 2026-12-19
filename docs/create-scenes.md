# How to create a room or scene

Start at the door. In the barber shop, Mei needs to enter, pass the chair and speak to the barber. Prove that route before painting the tiles.

```mermaid
flowchart TD
  A[Sketch the room in metres] --> B[Build the walls and openings]
  B --> C{Can Mei walk through?}
  C -->|No| B
  C -->|Yes| D[Place furniture and lamps]
  D --> J[Check scale, reach and rough lighting]
  J --> K[Refine shape and materials for each distinct object]
  K --> E[Check copies and clearances in place]
  E --> F{Does it move or switch?}
  F -->|Yes| G[Keep it live]
  F -->|No| H[Bake fixed light if needed]
  G --> I[Walk the room by day and night]
  H --> I
```

## Block out the room

1. Check the [plan](plan.md) and [room notes](room-audit.md). Use dated references for the layout. Record estimates. Krea can paint a finish but cannot establish where a doorway stood.
2. Keep dimensions, doors and fixtures together in the place's `plan.ts` under `world/kowloon/`. Use the same measurements for walls and collision. Connect the entrance in [navigation.ts](../world/kowloon/navigation.ts).
3. Place simple boxes first. Check the steps, sightlines and clearances from Mei's height. Run `npm run check:seams` with Chrome. Inspect any gaps, curves and rotated items yourself.

## Make it feel occupied

Run the [scene workflow](../ai_automation/WORKFLOW.md) once for the room. Check the shape and the finish of each object, including items that already have textures. Keep the first lighting simple until the fixed contents settle.

Bring in [reusable objects](create-objects.md). Leave a gap where a customer pulled out a chair. Place wear under feet and around handles. Keep a clear route for the occupants. Add [characters](create-faces.md) and [sound](create-audio.md) once the spaces work.

## Decide what needs a bake

A bake stores light on fixed surfaces. Moving a can may need a new bake if it was included in the room's shadow calculation. A carried can should stay out of the bake. Set `userData.excludeFromBake` on moving items. Keep the flame and flickering light live.

For a room that uses a bake, add `bake-scene.ts` alongside it. [The lighting guide](../engine/lighting/README.md) explains the inputs. Run `npm run build`. It runs [bake-surfaces.mjs](../tools/bake-surfaces.mjs) to check the inputs and rebuild stale maps. Chrome checks the scene. Changed bakes need Blender, Python, NumPy and Pillow. Commit `surface-light.webp` with `surface-light.json`.

In the salon compare `/?start=salon` and `/?start=salon&bake=off`. If reflected geometry changed, follow the [salon probe instructions](textures/lighting.md). For moving water, look at [the tap](../world/kowloon/kwong-ming/workshop/running-water.ts) and [its surface reflections](../materials/impact-film.ts). Check it running and stopped.

## Check it in play

Run `npm run dev`. Walk the doorway, look back from the chair and check the mirror. Repeat by day, at night and on Low. Check exploration with the story off. Run `npm run capture` for matched screenshots. To add a camera, follow [progress views](progress/README.md#add-a-progress-view).

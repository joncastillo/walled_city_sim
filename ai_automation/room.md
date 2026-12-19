# Create, refine or change a room

Give Codex or Claude Code a room name and a goal. One instruction covers
layout, objects, textures, lighting and in-game checks. For example:

> Follow ai_automation/room.md for the barber shop. Refine the whole room.

> Follow ai_automation/room.md for the barber shop. Move the towel rail
> below the shelf. Keep the rest of the layout.

Read [AGENTS.md](../AGENTS.md), the [plan](../docs/plan.md) and
[place guide](assets/places.md). Check the actual scene, plan, entry
points and existing components. Use the request to choose the scope.
Do the work in this session. This guide does not start a background job.

```mermaid
flowchart TD
  A[Find the room in the game and source] --> B{Room exists?}
  B -->|No| C[Build the requested room]
  B -->|Yes| D{Specific change?}
  D -->|Yes| E[Edit only the affected parts]
  D -->|No| F[Inspect the whole room]
  C --> G[Place objects and test rough lighting]
  F --> G
  E --> H[Check affected objects and neighbours]
  G --> H
  H --> I[Fix shapes and moving parts]
  I --> J[Reuse or generate textures]
  J --> K{Does the assembly fit and work?}
  K -->|No| H
  K -->|Yes| L[Finish live lighting and check baked light]
  L --> M[Walk through by day and night]
```

## Choose one starting point

- **Create.** Confirm the requested room is missing. Follow the
  [room walkthrough](../docs/create-scenes.md). Block out walls,
  openings, levels, services and collision from shared measurements.
  Place rough furniture and lamps. Test the doorway, camera and walking
  route before spending time on detail. If someone asked to edit a
  room you cannot find, check alternate names and ask before building it.
- **Refine.** Capture the current room first. List visible surfaces,
  fixtures, objects, copies, lights and interactions. Compare them with
  references. Keep good work and correct scale, placement and clearances.
- **Modify.** Capture the affected view. Change the requested part and
  follow its dependencies, including supports, collision, reach, sound,
  shadows and reflections. Preserve unrelated work. For example, a moved
  chair can reuse its maps. A new chair goes through the full object pass.

## Build and texture the objects

Run the [asset workflow](assets.md) for each distinct object in scope.
Use the [object guide](../docs/textures/objects.md) for both shape and
materials. Add new objects to the [queue](../docs/textures/pending.md)
in their creation commit. Test each placement, including repeated copies.

1. Fit the parts, pivots and supports. Test movement and contact. Fix
   geometry that changes the outline, depth or view through an opening.
2. Keep useful artwork and scans. Refit UVs where the shape changed.
   Use the [map tools](../tools/materials/README.md) for colour, normal
   and roughness. Follow the [painting check](../docs/textures/common.md#check-a-krea-painting)
   for new Krea artwork when enabled. Keep private inputs local.
3. Check the assembled object close up, in side light and at walking
   distance. Retry within the [run limits](workflow.md#when-to-stop). Continue to the next item
   when one is blocked. Record what remains open.
4. Add or check the requested [people](../docs/create-faces.md),
   [sound and dialogue](../docs/create-audio.md). Keep the route playable
   with the story off. Leave retired automation paused.

## Finish the lighting

Own this step in the same run. Follow the [lighting guide](../docs/textures/lighting.md).

1. Check daylight through openings and place actual light sources at
   fixtures. Set their reach and colour. Test lamps on and off. Check
   dark areas from the player's viewpoint.
2. Keep people, carried props and moving doors out of fixed bakes with
   `userData.excludeFromBake`. Keep flicker, switching and moving
   reflections live. Check that no shadow stays behind when a prop moves.
3. For fixed bounce and shadows, add or update the room's `bake-scene.ts`
   and wire the result into the room. Run `npm run build`. It calls
   [bake-surfaces.mjs](../tools/bake-surfaces.mjs) and runs Blender for
   stale inputs. Check the log for reuse, rebuilds or a fallback. Commit
   changed `surface-light.webp` and `surface-light.json` together.
   Check adjoining rooms and refresh separate reflection probes as needed.
4. Run `npm run check:seams` and `npm run capture`. Verify the room is
   actually visible in the captures. Walk in and out by day and night.
   Check High, Mid and Low, including close walls and moving shadows.
   Compare with the bake disabled where supported.

[Update progress](../docs/progress/README.md#update-the-progress-page).
Report the room, changes, reused assets, lighting checks, evidence and
open issues. Keep unreviewed work provisional. Publish only when asked,
using the [release guide](../docs/releases.md).

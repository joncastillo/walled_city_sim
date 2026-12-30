# Lay out a scene and check the result

## Before you start

Choose whether to create, refine or modify the area. Use the room as an example.
For an exterior use terrain, boundaries and paths. For a still or sequence,
block the composition and camera first. Check only visible or contributing
elements, including off-camera shadows, reflections and sounds.
For a new scene or a general refinement, use the
[scene inventory](_workflow_shared_scene-inventory.md) to identify what is missing.

## Steps

### Check the evidence before changing a route

For a photographed location, [match the view](_workflow_shared_photo-matching.md)
before placing objects. Keep the measured plan as the scale reference.

Start with the [modular layout](_workflow_shared_layout.md) and locate
openings from the plan and photos. Use the
[annotated overview](_workflow_cutouts_visual-extraction.md) when available. Send missing endpoints back to research.

For a reconstruction, record the source, date if known, exact location
and what it shows. Separate evidence for appearance from evidence for
placement. A stair photo can show how to build steps without showing
which alley they belong in.

For a mapped building or street, [check the footprints](_workflow_layout_plan-tracing.md)
before fitting rooms or placing doors.

Trace both ends of each proposed connection on the plan. Check levels
against a section or a view tied to that location. Mark estimates and
conflicts. Keep unsupported routes out of the reconstruction. If one
already exists, flag it for review before building anything on top of it.

### Check passage and boundaries

Mark each opening, level and outer edge as open, blocked or conditional
in the scene plan. Record what opens a conditional route. Use the same
measurements for visible edges, floor support, collision and navigation.

On a new layout, cover the playable area. After an edit, check only the
affected joins and approaches in play, including changes caused by props.
[Reposition obstructing props](_workflow_shared_layout.md#5-resolve-conflicts-and-verify-the-assembled-route)
and test the door swing and route again.

1. **Open routes.** Use the actual character and camera. Enter, turn and
   leave in every intended direction. Check the narrowest point, steps,
   landings and headroom. Look for snagging, sinking and invisible walls.
2. **Blocked areas.** Approach the weakest edge head-on and diagonally
   at the fastest allowed speed. Try corners, gaps behind props, railings
   and map edges. The character must stay on the intended side and be
   able to back away. Check both states of changed gates and doors.
3. **Joins.** Follow floor edges across thresholds, stairs and adjoining
   sections. Turn the camera along the seam. Look for holes, slivers of
   sky, missing faces, light leaks, flicker and views through solid walls.
   Keep intentional openings visible and block passage where required.

Fix the shared edge, collider or floor height at its source. Keep collision
active when distant detail disappears. Avoid overlapping faces or invisible
barriers across apparently open paths. If a defect remains, record the
location, approach and expected behaviour. Leave the area unfinished.

### Choose the scope

- **Create.** Confirm the requested room is missing. Block out walls,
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

```mermaid
flowchart LR
  A[Create] --> B[Block out room]
  C[Refine] --> D[Inspect whole room]
  E[Modify] --> F[Trace affected parts]
  B --> G[Check layout and objects]
  D --> G
  F --> G
  G --> K[Match a reference view for realistic 3D]
  K --> H[Test interactions] --> I[Check lighting] --> J[Check passage and boundaries]
```

### Work in dependency order

1. Check the [structure and services](_workflow_lighting_environments.md#assemble-a-place).
   Use the same measurements for geometry and collision. Test daylight,
   fixture positions and walking clearance with rough furniture first.
   For realistic 3D, start the [Blender comparison](_workflow_shared_blender-reference.md)
   here. Share the camera and the biggest visible gaps with object owners.
2. Give each affected design one owner for the [object pass](_workflow_refine_object-and-material-pass.md#object-realism-pass).
   Start independent designs together when parallel work is requested.
   After placement, [check affected boundaries](#check-passage-and-boundaries)
   and supports before changing any shared component.
3. Anchor [character actions](_workflow_motion_generation.md) to
   the final furniture. Check sound and dialogue at the
   trigger, on interruption and replay, with subtitles and with sound off.
4. [Finish the lighting](_workflow_lighting_environments.md#lighting) after fixed
   contents settle. Walk in and out by day and night. Check reflections,
   moving shadows and the view from adjacent rooms.
5. For realistic 3D, compare the integrated room with the reference
   from the same camera. For a small edit, reuse the current layout and
   lighting evidence unless the edit affects them.
   Return to the [integration checks](_workflow_shared_run.md#handoff)
   once for the room.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Evidence | Link each changed connection to its endpoints and level evidence. Flag uncertain routes. |
| Access | Test both directions with the player and camera. Check blocked edges and both states of conditional routes. |
| Integration | Inspect seams and supports with furniture in place. Record any failed interaction and its location. |

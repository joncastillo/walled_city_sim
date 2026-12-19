# Lay out a scene and check the result

Choose one path for the requested area. The room below is an example.
For an exterior use terrain, boundaries and paths. For a still or sequence,
block the composition and camera first. Check only visible or contributing
elements, including off-camera shadows, reflections and sounds.

## Check the evidence before changing a route

For a reconstruction, record the source, date if known, exact location
and what it shows. Separate evidence for appearance from evidence for
placement. A stair photo can show how to build steps without showing
which alley they belong in.

Trace both ends of each proposed connection on the plan. Check levels
against a section or a view tied to that location. Mark estimates and
conflicts. Keep unsupported routes out of the reconstruction. If one
already exists, flag it for review before building anything on top of it.

Test the ground route and each supported upper route in both directions.
Check turns, landings, headroom, overhead boards and the camera. Compare
what is drawn with where the player can stand. Record blocked points with
a view and location. A clear plan line alone cannot prove passage in 3D.

## Choose the scope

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
  K --> H[Test interactions] --> I[Check lighting] --> J[Walk the route]
```

## Work in dependency order

1. Check the [structure and services](_workflow_environments-and-lighting.md#assemble-a-place).
   Use the same measurements for geometry and collision. Test daylight,
   fixture positions and walking clearance with rough furniture first.
   For realistic 3D, start the [Blender comparison](_workflow_blender-reference.md)
   here. Share the camera and the biggest visible gaps with object owners.
2. Give each affected design one owner for the [object pass](_workflow_object-and-material-pass.md#object-realism-pass).
   Start independent designs together when parallel work is requested.
   Recheck copies, supports and neighbours after merging. For placement alone,
   check fit and contact before changing any shared component.
3. Anchor [character actions](_workflow_character-motion-generation.md) to
   the final furniture. Check sound and dialogue at the
   trigger, on interruption and replay, with subtitles and with sound off.
4. [Finish the lighting](_workflow_environments-and-lighting.md#lighting) after fixed
   contents settle. Walk in and out by day and night. Check reflections,
   moving shadows and the view from adjacent rooms.
5. For realistic 3D, compare the integrated room with the reference
   from the same camera. For a small edit, reuse the current layout and
   lighting evidence unless the edit affects them.
   Return to the [integration checks](../WORKFLOW.md#finish-and-update-progress)
   once for the room.

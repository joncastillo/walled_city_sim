# Build from the map inward

## Before you start

Use the same plan coordinates for drawing, collision, floor support and
navigation. Give each surface one owner. Keep a stable ID, local origin,
orientation and connection points for every module.

## Steps

### 1. Select the area from evidence

Find dated maps, contours or spot heights, sections, elevation drawings
and photographs. Compare dates, legends and landmarks. Then select the
playable area within the brief. Preserve an agreed boundary. Include the
approaches needed to test entrances and record what stays closed.

Set one world unit to one metre. Record north, origin, height datum and
scale from a scale bar or measured span. Check another known distance.
[Trace the plan](_workflow_layout_plan-tracing.md) and overlay the result.
Record which edges and heights are measured, inferred or unknown.
Keep estimates provisional. Investigate conflicting measurements before building.

### 2. Build the ground separately

Give ground its own file or folder. Model slopes, changes of level,
paths and steps from the elevation evidence. Reserve the exact 1:1
footprint polygon of every in-scope structure, including irregular edges.
Export each footprint, base level and entrance threshold by ID. Keep
the building geometry separate. Check the overlay for overlaps, gaps
and encroachment on lanes before fitting buildings.

### 3. Fit one empty shell per building

Each building has its own file or folder. Attach it at the reserved
origin and orientation without rescaling. Build only the shell and fixed
core first. Include floors, exterior and structural walls, openings,
stairs, landings, toilets and fixed services supported by the evidence.
Keep movable furnishings out of this module.
[Build it by floor](_workflow_shared_build-by-floor.md), with a light shell for the distance.

Trace corridors from the entrances to stairs, toilets, exits and room
doors before dividing the remaining space. Reserve door swings, headroom
and walking clearance. Check the empty routes first. Give each room a
local boundary, floor height and door anchor in the building plan.

### 4. Attach one module per room

Estimate room dimensions from plans, sections, known spans, door widths
and matched room photos. Check that rooms, wall thicknesses and corridors
fit within the measured footprint. Record the source and uncertainty of
each inferred dimension. Never silently stretch a room to fit a photo.

Give every room its own file or folder. Attach it at the agreed anchors.
Use the module hierarchy to assign one parent per instance. Keep stable
IDs across views, moves and revisions. Follow the parent chain to scope work.

    Scene > Building > Floor > Room > Interior wall > Mounted lamp
    Scene > Building > Floor > Room > Workbench > Tray

Each interior wall is a separate room object. The building owns structural
and shared walls, openings and collision once. Each room owns the finish
on its side as a distinct object. Reuse the surface without stacking faces.
Keep room partitions, floor and ceiling finishes, fittings, local lights
and furniture under the room. Shared assets are dependencies.

Use diagrams, photos and existing cutouts for full-size drafts. Defer new
cutouts to CUTOUTS.

### 5. Resolve conflicts and verify the assembled route

Keep supported structural dimensions and access routes fixed. If a shelf
blocks a toilet door, move or rotate the shelf to the nearest plausible
clear position. Check it against other photos and wall features. Test the
door through its full swing and walk in, turn and walk out. Repeat this
check after replacing a proxy with a detailed object.

Record the original and revised placement, evidence IDs and reason in
the task result. If no placement works, recheck the camera, dimensions
and room identity. Leave the prop unplaced with a blocker. Never close
a required route, disable collision or shrink the player to force a fit.

[Walk the joins](_workflow_shared_room-layout.md#check-passage-and-boundaries)
from ground through each shell into its rooms and back. Test both sides
of thresholds, stairs, corridor turns, toilets and closed boundaries.
For opaque rectangular rooms, derive visibility bounds and openings from
the same layout. Follow the [porting guide](../../docs/PORTING_guide_for_creating_similar_projects.txt).
Leave incomplete shells uncapped. Check views through every opening.
Compare measured spans, levels and clear widths to the source plan.
Record discrepancies in metres, source uncertainty and any corrections.
Save the plan overlay and route results. Register dependencies from plan
to ground, building, room and affected outputs. Recheck changed modules
and their connections on resume.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Plan | Compare footprints, levels and clear widths to the overlay. Record discrepancies in metres. |
| Ownership | Trace each affected room to its building and floor. Check shared walls and openings for duplicate geometry. |
| Route | Walk in and back through each changed connection. Save blocked routes and uncertain placements. |

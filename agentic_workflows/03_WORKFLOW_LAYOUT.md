# Architecture and layout

[Run guide](../docs/03_LAYOUT_how_to_run.txt)

/goal Build and verify the full assigned architecture scope from its source plans.

Run [03B, landmarks, public spaces and street infrastructure](subtasks/03B-places.md)
after tracing and before handing any area to cutouts. Include it in the
layout checker for both named areas and city runs.
Run the host's repeatable checks on the current revision. Pass the
changed IDs, their source links and any open issues to the next stage.

## Select the run

For Kowloon, run Architecture or Layout without a named area to build the
[full-city blockout](../project/docs/scene-workflow.md#full-city-architecture).
A named area, building or room uses the layout procedure below inside that
boundary. Keep the selected scope with the run when resuming.

A full-city run builds the ground and public walking network. Keep existing
detailed buildings. Use simple placeholder blocks for every remaining
mapped building, extruded from its traced footprint. It hands detailed
rooms and surfaces to later passes. Complete the run with the checker at
the bottom of this file.

Then [build working placeholders](subtasks/_workflow_layout_working-placeholders.md):
floors, openings, drainage, water, power and roofs that work, with estimates marked.

For Kowloon, check [historical placement evidence](../project/docs/scene-workflow.md#historical-placement-evidence)
before choosing a site or floor. Apply the [shop placement](../project/docs/scene-workflow.md#shop-placement-and-dimensions),
[entrance and passage](../project/docs/scene-workflow.md#entrance-and-passage-symbols)
and [height and roof](../project/docs/scene-workflow.md#building-heights-and-roofs)
rules to every building in scope.

## Named area layout

Test the busiest route with a person carrying a prop. Check reach, turning space and a second person passing through.

Start with the brief, maps, elevation evidence, floor plans, room photos
and any existing cutouts. Request missing evidence from [research](02_WORKFLOW_RESEARCH.md).
Use the [layout procedure](subtasks/_workflow_shared_layout.md) in order.
For an existing scene, verify and reuse sound modules. Fix only the gaps.
For a changed shell, shop or fitting, [save the before and after models](subtasks/_workflow_shared_object-review.md)
and record the comparison alongside the route and plan checks.

Give each interior wall a stable object ID under its room. Check that
each placement has one parent and shared walls have one structure.
Save source IDs, measurements, estimates, module paths, dependencies and
route results in the scene database. Finish when the ground reserves each footprint,
every required building and room fits its parent, and all intended routes
work with draft objects in place. Pass the [scene check](subtasks/_workflow_shared_checks.md#physical-fit) before handoff to
[cutout extraction](04_WORKFLOW_CUTOUTS.md). Leave unsupported areas explicitly unresolved.

Start or resume the layout run with the [run procedure](subtasks/_workflow_shared_run.md).
Check time, spending and stop requests at each module. Resume at the first
unfinished or invalidated dependency. Log blockers and continue independent
modules. Record the stop reason and next action.

## Checker

| Check | Evidence to record |
| --- | --- |
| Scope and coverage | Compare the run boundary with the footprint and route inventory. Verify that each mapped building has an existing shell or a footprint-matched placeholder block. List missing or provisional entries by ID. |
| Footprints and thresholds | Overlay the built footprints and openings on the source plan. Check shared walls, route clearances and levels. |
| Entrances and stair access | Overlay entrances against source arrows and measure offsets. Check the floor and doorway at each end of stair approaches and building links. Walk Mei through verified connections both ways. List unresolved links. |
| Shop moves and resizing | Verify the address, floor, entrance, shell dimensions and fitting scale against the cited evidence. Record reuse and refitting, and test the route before replacing the working placement. |
| Heights and roofs | Compare roof outlines in plan and silhouettes in matched oblique views. Cross-check storeys, roof levels and access against dated references and sections. Record how each height was established, any estimated range and the result for each documented roof connection. |
| Walkability | Use the assembled build and normal player collision. Cross changed connections both ways and verify the endpoints. For the full city, check every documented public route and report unresolved links. |
| Handoff | Save the overlay, route results, checked build, blockers and verdict in the scene database. Record the level of detail checked. |

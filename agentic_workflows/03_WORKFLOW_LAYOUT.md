# Build the ground, buildings and rooms

[Run guide](../docs/03_LAYOUT_how_to_run.txt)

/goal Build and verify a modular 1:1 ground plan, building shells and furnished room drafts before extracting new cutouts.

Test the busiest route with a person carrying a prop. Check reach, turning space and a second person passing through.

Start with the brief, maps, elevation evidence, floor plans, room photos
and any existing cutouts. Request missing evidence from [research](02_WORKFLOW_RESEARCH.md).
Use the [layout procedure](subtasks/_workflow_shared_layout.md) in order.
For an existing scene, verify and reuse sound modules. Fix only the gaps.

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

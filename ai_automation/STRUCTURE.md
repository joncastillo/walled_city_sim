# Build the ground, buildings and rooms

[Run guide](../docs/STRUCTURE_how_to_run.txt)

/goal Build and verify a modular 1:1 ground plan, building shells and furnished room drafts before extracting new cutouts.

Start with the brief, maps, elevation evidence, floor plans, room photos
and any existing cutouts. Request missing evidence from [research](RESEARCH.md).
Use the [structure procedure](subtasks/_workflow_structure.md) in order.
For an existing scene, verify and reuse sound modules. Fix only the gaps.

Save source IDs, measurements, estimates, module paths, dependencies and
route results in SQLite. Finish when the ground reserves each footprint,
every required building and room fits its parent, and all intended routes
work with draft objects in place. Resolve obstructions before handoff to
[cutout layout](LAYOUT.md). Leave unsupported areas explicitly unresolved.

Start or resume the structure run with the [run procedure](subtasks/_workflow_run.md).
Check time, spending and stop requests at each module. Resume at the first
unfinished or invalidated dependency. Log blockers and continue independent
modules. Record the stop reason and next action.

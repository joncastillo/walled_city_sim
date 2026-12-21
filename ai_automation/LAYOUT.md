# Build the walkable draft

[Run guide](../docs/LAYOUT_how_to_run.txt)

/goal Saturate every initial scene photo and verify a walkable draft.

Start with research photos, scale and the playable boundary. Run the
[detail passes](subtasks/_workflow_visual-extraction.md) and track
[region coverage](subtasks/_workflow_reference-coverage.md).
Save descriptions, normalized boxes, crops and embeddings. Link sightings
through object_references. Search for [components](subtasks/_workflow_reusable-components.md).
Place draft objects and characters with scale, geometry and dependencies.

Check [routes](subtasks/_workflow_room-layout.md), entrances, sightlines
and collision. Leave final appearance to refinement. Repeat extraction
until every applicable pass is inspected and a fresh pass finds nothing
useful. Save that finding and saturation per photo. Complete only with
all research photos saturated and a tested route.

Start or resume the layout run with the [run procedure](subtasks/_workflow_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

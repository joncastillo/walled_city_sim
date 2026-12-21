# Extract cutouts and verify placements

[Run guide](../docs/04_CUTOUTS_how_to_run.txt)

/goal Saturate every initial scene photo and verify a walkable draft.

Start with research photos and a verified [layout](LAYOUT.md).
If the ground, shells, rooms or routes lack evidence, complete the affected
layout tasks first. Reuse a verified existing scene. Run the
[detail passes](subtasks/_workflow_visual-extraction.md) and track
[region coverage](subtasks/_workflow_reference-coverage.md).
Save descriptions, normalized boxes, crops and embeddings. Link sightings
through object_references. Search for [components](subtasks/_workflow_reusable-components.md).
Replace proxies with supported draft objects and place characters.
[Resolve obstructions](subtasks/_workflow_layout.md#5-resolve-conflicts-and-verify-the-assembled-route)
before accepting a placement. Keep the same measurements for collision.

Check [routes](subtasks/_workflow_room-layout.md), entrances, sightlines
and collision. Leave final appearance to refinement. Repeat extraction
until every applicable pass is inspected and a fresh pass finds nothing
useful. Save that finding and saturation per photo. Complete only with
all research photos saturated and a tested route.

For new or changed evidence, [caption and index](subtasks/_workflow_indexing.md) each batch.

Start or resume the cutouts run with the [run procedure](subtasks/_workflow_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

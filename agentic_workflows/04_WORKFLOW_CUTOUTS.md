# Extract cutouts and verify placements

[Run guide](../docs/04_CUTOUTS_how_to_run.txt)

/goal Saturate every initial scene photo and verify a walkable draft.

Use the [03B inventory](subtasks/03B-places.md) to select views. Check
above eye level, beneath counters and stairs, behind people, inside niches
and along cropped edges. Look for partly hidden signs and religious objects,
public uses in ordinary rooms and services disappearing into walls.
Link each assembly to its parts, for example a shrine, shelf, burner and
offerings. Mark hidden connections unknown. Keep the wide view and site ID
on each crop. Extract comparison views without assigning them a street.
The checker reconciles missing parts and unassigned views against 03B.
Read the latest handoff state before using an earlier report. Follow changed
source IDs back to the affected crops and their parent photographs. Keep
unaffected assignments and flag stale ones for review.

Keep a context crop with each close-up. Include the support, a scale cue and any hand or tool that shows how the object works.

Start with research photos and a verified [layout](03_WORKFLOW_LAYOUT.md).
For Kowloon, reuse the site's [historical placement evidence](../project/docs/scene-workflow.md#historical-placement-evidence)
and check each object's position against its context photo before placing it.
If the ground, shells, rooms or routes lack evidence, complete the affected
layout tasks first. Reuse a verified existing scene. Run the
[detail passes](subtasks/_workflow_cutouts_visual-extraction.md) and track
[region coverage](subtasks/_workflow_cutouts_reference-coverage.md).
List a dense photo [tile by tile](subtasks/_workflow_cutouts_visual-extraction.md#list-a-dense-photo-tile-by-tile).
Save descriptions, normalized boxes, crops and embeddings. Link sightings
through object_references. Assign each object and wide room view an
agent with inventory. Link wall crops to the wall ID under its room.
Keep mounted items as separate child objects. Separate people from props and record likeness
before modelling. See the run guide for commands. Search for [components](subtasks/_workflow_shared_reusable-components.md).
[Compare the current object and the generated draft](subtasks/_workflow_shared_object-review.md).
Record the first fitted draft for a new object. Link new sightings of
the same item to its existing ID. Keep the playable version in place
until the replacement passes the checks below.
Replace proxies with supported draft objects and place characters.
[Resolve obstructions](subtasks/_workflow_shared_layout.md#5-resolve-conflicts-and-verify-the-assembled-route)
before accepting a placement. Keep the same measurements for collision.

Check [routes](subtasks/_workflow_shared_room-layout.md), entrances, sightlines
and collision. Leave final appearance to refinement. Repeat extraction
until every applicable pass is inspected and a fresh pass finds nothing
useful. Save that finding and saturation per photo. Complete only with
all research photos saturated and a tested route.

For new or changed evidence, [caption and index](subtasks/_workflow_shared_indexing.md) each batch.

Start or resume the cutouts run with the [run procedure](subtasks/_workflow_shared_run.md).
Claim scene tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

## Checker

| Check | Evidence to record |
| --- | --- |
| Reference coverage | Compare extracted items against each source image and flag missed or duplicate cutouts. |
| Draft | Check the saved model and light comparisons, physical ID, source links and any other instances that share the design. |
| Placement and access | Verify scale, contact, openings and clearance in the assembled scene. Record blocked and unsupported placements. |

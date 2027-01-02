# Check a Kowloon handoff

Use this before passing a layout to cutouts or after changing an input.
It runs the map, walking, service, source and access checks in order.
It reads the scene database. It leaves the tasks, sources and fleet alone.

From the repository root, install the project packages with `npm ci`.
Use Python 3.11 or later with Pillow, NumPy and Shapely. Configure
[private access](../../../docs/scene-database.md) and the
[research sources](../../../docs/research/places.md) first.

    python project/tools/city/review-places/run.py --draft
    python project/tools/city/review-places/run.py

Use the draft while preparing a change. The second command also verifies
the stored services, photo groups and extraction assignments. Use it
after the reviewed records have been saved. A difference calls for review.
A matching database alone cannot confirm a historical claim.

1. Open `.local/places/index.html` for the evidence and comparison sheets.
2. Check `review-status.json` first. An incomplete run names the failed
   check. Inspect its output in `review.log`. Older reports may still exist.
3. Use `changes.json` to find added, removed and changed IDs. Read their
   source records and the dependent assignments. The first full run saves
   a baseline. Draft and failed runs leave `last-verified.json` intact.
4. Keep unresolved endpoints, sites and conflicting readings open.
   Send only supported work to the next stage. Publication and claiming
   work are separate decisions.

For a single place, use
`python project/tools/city/place_audit.py --find "Fuk Tak"`.
Use the component commands in the research notes for a focused recheck.

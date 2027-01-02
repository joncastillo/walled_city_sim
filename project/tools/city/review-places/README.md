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

## Check an existing photo inventory

Start with the shared image catalog. Use the persistent map's private
inventory to see how much has actually been checked. A candidate is one
description on one tile. Two tiles can show the same object.

    python project/tools/city/review-places/photo_index.py list
    python project/tools/city/review-places/photo_index.py source NAME.jpg
    python project/tools/city/review-places/photo_index.py packet NAME.jpg 1
    python project/tools/city/review-places/photo_index.py review .local/check.json

Read the credits and check the original page. Distinguish a link inferred
from a file name from a matching picture. A missing link stays open. The
worker gets catalog IDs. Keep private credits and source URLs on the host.

Compare the packet with the original at full size. Save the packet's
`photo`, `records`, `original` and `batch` in the report. Include `author`,
an independent `reviewer`, the exact `view` checked and an `items` array.
Each decision needs the item's `key`, current `revision`, `status` and `why`.

- Use `retain` for a verified observation. For a flagged box give the
  corrected `crop` as left, top, width and height in fractions of the photo.
- Use `duplicate` with `sameAs` pointing to a retained key in `compare`.
  Keep distinct items that overlap. Use `exclude` for a false detection.
- Use `hold` for unclear items. Both held and unchecked items stay open.
  A partial report is fine. Add `--apply` after checking the preview.

The history belongs to that image and inventory revision. A reviewed crop
can support appearance. To establish a room's position or activity, check
the place and date separately. Keep provisional room labels out of the plan.

For a new import, run `photo_index.py build --backup PATH` on the archive
of tile results, inspect the private manifest, then run `photo_index.py
publish`. Matching grids need a single consistent result per tile. The
publisher checks the original files by hash and reads every saved copy
back. It leaves the old scene and its work queue alone.

## Read a small source report

    python project/tools/city/review-places/packet.py
    python project/tools/city/review-places/packet.py city-04/01-fuk-tak
    python project/tools/city/review-places/packet.py city-04/01-fuk-tak --role map

The first command lists tasks and counts. An exact task ID returns four
groups of photographs at a time. Use `--offset N` with the returned
`nextOffset`. Choose one source with `--source ID`. For supporting
records select `--role context`, `--role map` or `--role note`.
Follow the parent and review links. The same photograph can serve a
different purpose elsewhere. Keep comparisons separate from studies.
The command reads the verified local snapshot and checks its fingerprints.
Use the live database to confirm current task state and ownership.

## Find a photograph

    python project/tools/city/review-places/find.py "well" --task city-04/02-tai-chang
    python project/tools/city/review-places/find.py "TV antennas" --role compare --related
    python project/tools/city/review-places/check_search.py

The first command matches IDs and title words. It lists possible
alternatives separately. The second adds a short list from the local
[Qwen embedding model](../../../../tools/reference-search/README.md).
It caches vectors by content and model version under `.local/places/`.
Use one role at a time. The default is study. Open the photograph and
its parent for any decision. The last command checks both lists on 26
example queries. It requires the local model.

<!-- tool directory -->

## Find a command

Compare surveys, routes and services with the stored extraction tasks. Find a photo by ID or subject.

Example from the checkout root

    python project/tools/city/review-places/run.py

- [find.py](find.py) Find an exact source or search reviewed photo titles for one role at a time.
- [packet.py](packet.py) Read one verified task and group repeated views without losing source IDs.
- [photo_index.py](photo_index.py) Find the source of a photograph, inspect up to 50 candidates and record crop decisions.
- [run.py](run.py) Run the historical review and compare changes with the last verified handoff.

[Browse the group and check its usage](../../../../tools/index.html#folder=project/tools/city/review-places).

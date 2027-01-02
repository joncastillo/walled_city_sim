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
- [run.py](run.py) Run the historical review and compare changes with the last verified handoff.
- [route_sample.py](route_sample.py) Prepare private titles and withheld assignment labels for a routing trial.

[Browse the group and check its usage](../../../../tools/index.html#folder=project/tools/city/review-places).

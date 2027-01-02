# Persistent map work

Use this queue for new construction, including the instruction "expand the map
from where we are working". Use the project's authenticated scene login on the
coordinator. Keep the original lane queue separate.

    python project/tools/city/areas/run.py status
    python project/tools/city/areas/run.py board
    python project/tools/city/areas/run.py show yi-hok
    python project/tools/city/areas/run.py expand
    python project/tools/city/areas/run.py expand --apply

The preview reads the [verified source handoff](../review-places/README.md).
On a fresh checkout run that check first. Use `expand --offline` to rehearse a
first wave in memory. Live work needs the named database. The initial wave
starts at Mei's building above the Yamen and adds three adjoining lots.
Repetition resumes outstanding work. Use `--from-area ID` for another active
starting building. Check any change to source or boundary IDs before saving.

Open `.local/places/field-review.html` for the private checklist, latest
events, source IDs and any available local captures. Run `board` after a
change to refresh the snapshot. Its date records when the board was saved.

- `planned` means the boundary is indexed. Only active areas have work tickets.
- `show` lists stage versions and their checks. A source change invalidates
  the affected step and later work. The previous decision remains in history.
- A roof, wall face or alley segment has its own ID. A registered meter slot
  gives an estimate. Confirm the room before assigning a household or trade.
- Use `list field --kind surrounding` to find a site outside the walk.
  Preview `expand --surrounding ID`, then repeat with `--apply`. Check the
  visible outline, height range, silhouette, signs and occlusion from the
  playable edge. Keep adjoining rows grouped where no divisions are visible.
- `retirement` lists links back to the old catalog. Preserve linked source
  records when retiring old jobs or placements. The report reads direct
  database links. Check retained game modules and stored files as well.

The one-time split was verified before the duplicate jobs were closed in
the original database. `split.py` is a migration tool. Restore the current
map from its [backup](../../../docs/scene-database.md) for disaster recovery.

## Give a worker one job

Use PowerShell from the repository root. These examples use the private
coordinator. Keep the login, any unlicensed photo and the repository here.
The [worker instructions](../../../../tools/workflow/areas/README.md) cover
the other PC. See [the decision for each stage](../../../docs/workflow-review.md).

    $queue = 'project/tools/city/areas/run.py'
    python $queue capacity
    python $queue prepare yi-hok
    python $queue capacity --images-only --model p-h3-image_w4a8.safetensors --free-gib 12

Check `status` first. Use `prepare` on an open task and add `--apply` once
the brief is correct. A ready task already has a packet. Preserve it on
resume. A CPU worker can take a research or placement assignment. For an
image task, supply the installed model filename and measured free memory.
The capacity calculation includes all locks. These commands incur no rental.

    python $queue claim desk-1 --out .local/job.json --minutes 60
    python $queue receive .local/result.json
    python $queue proposal TASK_ID
    python $queue review TASK_ID reviewer-2 .local/review.json --accept

Each claim binds one PC, task version and ticket. Copy just that file to
the worker. For a study also copy the adjacent `.guide.png`. Receive a
returned image package with `receive .local/return/result.json --files
.local/return`. A return keeps its reservations until review. Use `--task`
on claim to select a specific ready task. Keep each job path private and
unique. A lease lasts 30 minutes by default. Use up to 240 for a longer run.

For a review, record `result` from `proposal`, `checks`, cited `sources`
from the assignment and where the result was checked in `integration`.
Have a second person or agent verify it. Use `--reject` and record the
reason to prepare a replacement. To retire stale work, use
`withdraw TASK_ID REVIEWER REASON` after a lease expires or a worker
returns it. Check previous decisions in `area_history`.

## Check a layout before furnishing it

1. Check the building through 03B. Run `expand` to see eligible roofs,
   wall faces and adjoining alley sections. Save the checked expansion.
2. Read the unit estimates with `units yi-hok 2`. Choose the floor shown in
   the approved drawing. A unit number is local to its floor. Several rooms
   in the same home can share a meter.
3. Use `room .local/room.json` and inspect the preview before adding
   `--apply`. Include a surveyed `lot`, `floor`, `area` under
   `room-LOT-`, footprint as a GeoJSON `outline`, routes with points
   and widths in metres, door swings, `access` and `fixturesChecked`.
   Include the brief, view, use, basis, source IDs, evidence, author,
   reviewer and review. Explain the gap behind any fictional plan.
4. Include `meter`, `unit` and `serviceReview` in the plan. If the link
   is unresolved, record a `serviceGap`. Research can proceed. Use
   `connect .local/link.json` with the three reviewed fields, area,
   author and reviewer to resolve it before signing off the room layout.
5. For a local check, use `record .local/check.json` and add `--apply`
   after review. Supply area, task, the current step version as `revision`,
   author, reviewer and `proof`. Include checks, source IDs and a result
   in proof. Record a `blocker` for an unresolved question. For a completed
   review include `integration`. The first unresolved step stays current.

## Prepare the cutouts and placements

Use `prepare AREA --brief .local/brief.json` after research. Every brief
specifies the area, stage and instructions. Choose one output.

- Give a text worker source IDs and focused context. For a checked
  inventory at 04 use `"inventory":{"photo":"NAME.jpg","batch":1}`.
  [Review the original crops](../review-places/README.md#check-an-existing-photo-inventory)
  before accepting any item. One inventory packet covers up to 50 candidates.
- For a gap, include `studies`, model and memoryGiB. Attach the registered
  empty view with `--guide .local/empty.png` on the first saved offer.
  The [worker](../../../../tools/workflow/areas/README.md) returns three
  fictional studies and preserves their inputs.
- For 04P put the area, bounds, activity, evidence and assigned objects in
  `placement`. Check the [example](test_coordinator.py) and the
  [limits for each kind of area](reservations.py). Run `variants FILE`
  for [missing designs](../../../docs/period-variants.md) and `fit FILE`
  for a local clearance check. Save the returned placement digest in the
  04 proof under `placement`. Use the same file to prepare 04P. Review
  support, route and neighbours in the game. If the space is deliberately
  empty, explain `empty` in both the 04 and 04P checks.

For a changed input use `request AREA STAGE FILE` with the reason and
evidence, then inspect the preview. For 05M use the material defect itself.
Request feedback at 12 for a separate report. Use `show AREA` to check
what reopened. A returned or leased job stays protected during a refresh.

<!-- tool directory -->

## Find a command

Resume from Mei, inspect the next stage and preview work on adjacent buildings or exterior sites.

Example from the checkout root

    python project/tools/city/areas/run.py status

- [run.py](run.py) Resume near Mei, review room connections, choose designs and coordinate workers on the persistent map.
- [split.py](split.py) One-time migration of a verified map into separate storage. Ordinary work uses run.py.
- [study_worker.py](study_worker.py) Generate three fictional studies of a fixed view on a worker with local ComfyUI.
- [board.html](board.html) Private checklist template. Run run.py board to fill it with current work and local map views.

[Browse the group and check its usage](../../../../tools/index.html#folder=project/tools/city/areas).

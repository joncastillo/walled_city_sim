# Coordinate the scene

[Run guide](../docs/00_WORKFLOW_how_to_run.txt)

/goal Continue until all initial scene reference photographs are saturated with cutouts and all required cutouts have been processed, or until the configured budget is reached.

Read the SQLite brief (scene.py brief SCENE), project plan and docs-project/scene-workflow.md. Resume
from SQLite using the [run procedure](subtasks/_workflow_run.md).
For a new scene, agree on the route in [SETUP](SETUP.md). Run any stage
alone when its inputs exist. Use one session unless parallel work is requested.

1. [Research](RESEARCH.md) finds maps and elevation references first,
   then gathers floor plans, room photos and other scene evidence.
2. [Layout](LAYOUT.md) selects the area and verifies the ground,
   empty building shells, corridors and furnished room drafts at 1:1.
3. [Cutouts](CUTOUTS.md) extracts cutouts after layout verification,
   replaces draft objects and rechecks access.
4. [Refine](REFINE.md) covers objects. Check every cutout,
   including each view of a shared component. Extra references stay
   outside the scene scope.
5. [Characters](CHARACTERS.md) builds bodies, faces, clothes and rigs.
   Start alongside refinement once placement and scale are stable.
6. With stable placement, schedule requested [motion](MOTION.md),
   [audio](AUDIO.md) and [lighting](LIGHTING.md) independently.
7. [Optimize](OPTIMIZE.md) measures the route and fixes slow frames.
   Repeat after performance regressions.
8. [Playtest](PLAYTEST.md) verifies the combined result. Return failures
   to their owners. Keep behaviour in motion and integration tests until
   a separate behaviour controller needs its own work queue.

## When to stop

Recheck every research photo and required cutout before closing the goal.
Repopulate an empty queue while gaps remain. Stalls stay outstanding.
Record the stop reason, counts, remaining work and next action in runs.
Track integration and independent review separately from the scene goal.
Use the [run limits](subtasks/_workflow_run.md) at every checkpoint.

## Parallel work

Assign disjoint files and stable object IDs. Use the database worker
launcher and resource queues. Share dimensions and attachment points.
Integrate one branch at a time and retest affected dependencies.

## When to check

Use [scene checks](subtasks/_workflow_checks.md) and keep test evidence
with the run. Reuse checks only while their inputs match.

## Finish and update progress

Follow the [daily report guide](../docs/PROGRESS_how_to_report.txt).
Use the existing template. Save results in SQLite. Commit each finished code or asset change with
its metadata. Keep private evidence local. Follow project release and
usage instructions. Publish only with authorization.

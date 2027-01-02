# Bounded work assignments

Use the [host queue](../../../project/tools/city/areas/README.md) to prepare and
review work. The coordinator holds the database login. Workers receive one
time-limited assignment and return a JSON proposal. Only the coordinator
records a review or integrates changes.

## Offline worker

Create the application on the coordinator.

    python tools/workflow/areas/worker.py pack .local/worker.pyz

On the worker use Python 3.11 or later and Shapely 2. Copy the application and
one private job file. Keep the ticket in that file out of logs and prompts.

    python worker.pyz view job.json
    python worker.pyz draft job.json
    python worker.pyz reply job.json answer.json result.json

For placement, select or improve a legal arrangement and fill in its reason.
The answer contains `poses` and `reason`. Each pose gives the assigned ID, foot
position in local metres as `at` in x, y, z order, and `yaw` in degrees. Use
`designs` to suggest text for an assigned fictional object. The accepted
geometry stays within its assigned size. Extra objects need a new brief.

For research, return `finding`, a list of the cited `sources` and
`uncertainty`. State which details remain unresolved. The host checks the
source roles, time, location and view before advancing. Image assignments
also require the named model and its output files. The app validates records.
The model runs separately.

## What each check means

- A reservation protects the assigned area, objects and shared joints.
  It stays in effect through review. An expired ticket cannot submit a result.
- A returned layout passes the same footprint and height checks as the draft.
  Verify support, access, neighbours and the result in the game before approval.
- An accepted record keeps the object, asset, placement basis and source chain.
  Later work treats the placement as fixed outside its original scope.
- A changed boundary or fixture requires a fresh proposal. Keep the rejected
  result and reason in history. A different reviewer signs off on each result.

<!-- tool directory -->

## Find a command

Prepare isolated tasks, validate placement and keep fixture reservations until review.

Example from the checkout root

    python tools/workflow/areas/worker.py --help

- [worker.py](worker.py) Package an offline worker, inspect a job, propose placements and validate the result.

[Browse the group and check its usage](../../index.html#folder=tools/workflow/areas).

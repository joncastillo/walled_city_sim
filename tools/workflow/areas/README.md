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

## Image jobs

For a Kowloon study, prepare a private app with the host's existing
P-H3-Image workflow. The image PC also needs Pillow and its local ComfyUI
installation. Copy the study job, clean view and app to that PC. The
coordinator keeps the database login. Check the job before running a model.

    python project/tools/city/areas/study_worker.py pack .local/studies.pyz
    python studies.pyz check job.json job.guide.png
    python studies.pyz run job.json job.guide.png output

Use a PNG with both dimensions divisible by 32. The runner checks its hash
and the assigned model filename. It sends just the view, prompt and seed
to the local model. Use `--port` if the service runs on another local
port. Repeating the run in the same directory resumes verified attempts.
Return `output/return` privately. This includes the ticket in `result.json`.

For a different model, use `worker.pyz view job.json` to see the requirements.
Place the original PNGs and a `run.json` with model and workflow in one folder.

- For a study, name them `study-1.png` through `study-3.png`. Supply
  `attempts` in order, each with the exact prompt, guide ID, camera,
  seed and file SHA-256 as `hash`. Include the graph if available.
- For materials use the requested channel names, such as `normal.png`
  or `roughness.png`. Supply the prompt, seed, guide ID and mask ID.
  Use sRGB for albedo and linear data for the other maps. Keep colour
  and normals in RGB, and height, roughness and metalness single-channel.

    python worker.pyz images job.json images return

The host checks bytes, dimensions, channel types and hashes again.
Compare a material in both locked views. Reject a loss in either view.
When the previous material wins, record the comparison and
`keepBaseline: true` in the rejection proof to finish the test.
Otherwise a rejection leaves the same step open for a new proposal.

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

- [worker.py](worker.py) Package a worker, draft legal placements and return checked findings or image files.

[Browse the group and check its usage](../../index.html#folder=tools/workflow/areas).

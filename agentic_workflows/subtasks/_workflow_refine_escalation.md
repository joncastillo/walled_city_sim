# Diagnose a below-target cutout

## Before you start

Start after claiming a `diagnose` task. Keep the best commit and matched camera.
Read the checker finding and lowest criterion score. Check the remaining budget.
Try another approach only when evidence supports a specific change.

## Steps

| Strategy | Check before editing |
| --- | --- |
| reference | Search the index and permitted web sources. Link the new view to the same object under `refine`. |
| geometry | Overlay the silhouette. Measure scale, depth, edges and contact points. |
| materials | Compare texture scale, wear, roughness and reflections at player distance. |
| blender | Compare a higher-resolution Blender master with the game export. Check lost detail and cost. |
| rendering | Isolate normals, filtering, lighting or baking differences. Respect project exclusions. |
| viewpoint | Inspect a nearby angle and the route between views for depth and occlusion errors. |

Use the suggested order as a starting point. Choose an unused strategy.
Register the new evidence and a fresh render with `scene.py asset`.
Use the original camera for scoring. Keep extra angles for diagnosis.
Submit the evidence ID and render ID together.

    python tools/workflow/scene.py escalate CUTOUT geometry EVIDENCE RENDER "Commit, camera, measured fault and proposed fix"

An independent checker scores the trial. Only a higher score resets
the streak. Restore the retained version after a tie or decline.
A successful trial resumes ordinary refinement. Never repeat a strategy
or relabel evidence. If nothing is testable, finish the claim as blocked
with the missing evidence and continue elsewhere.

After an improvement, check connected objects, other sightings, nearby
angles, walkability and performance. Rebuild affected bakes. Send
regressions to their owning workflow and retest during PLAYTEST.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Trial | Identify the unused strategy, measured fault, new evidence and matched render. |
| Result | Record the independent score and retained commit. Only a new best resets the count. |
| Follow-up | Report affected views and routes or the missing evidence that blocks another trial. |

# Diagnose a below-target cutout

Use this after a diagnose claim. Keep the best commit and matched camera.
Read the checker finding and weakest grade. Check the remaining budget.
Try another approach only when evidence supports a specific change.

| Strategy | Check before editing |
| --- | --- |
| reference | Search the index and permitted web sources. Link a new view as refine to the same object. |
| geometry | Overlay the silhouette. Measure scale, depth, edges and contact points. |
| materials | Compare texture scale, wear, roughness and reflections at player distance. |
| blender | Compare a higher-resolution Blender master with the game export. Check lost detail and cost. |
| rendering | Isolate normals, filtering, lighting or baking differences. Respect project exclusions. |
| viewpoint | Inspect a nearby angle and the route between views for depth and occlusion errors. |

Use the suggested order as a starting point. Choose an unused strategy.
Register new evidence and a distinct matched render with asset. Keep
extra angles for diagnosis. Grade the original camera. Send one pair.

    python tools/workflow/scene.py escalate CUTOUT geometry EVIDENCE RENDER "Commit, camera, measured fault and proposed fix"

An independent checker scores the trial. Only a higher score resets
the streak. Restore the retained version after a tie or decline.
A successful trial resumes ordinary refinement. Never repeat a strategy
or relabel evidence. If nothing is testable, finish the claim as blocked
with the missing evidence and continue elsewhere.

After improvement check connected objects, other sightings, nearby
angles, walkability and performance. Rebuild affected bakes. Send
regressions to their owning workflow and retest during PLAYTEST.

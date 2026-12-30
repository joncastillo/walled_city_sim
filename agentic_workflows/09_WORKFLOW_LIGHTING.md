# Light the scene

[Run guide](../docs/09_LIGHTING_how_to_run.txt)

/goal Complete and verify scene lighting with current bake inputs.

Replay the same action in direct and bounced light. Check contact shadows, occlusion and moving reflections separately from materials.

Confirm each target passed the [scene check](subtasks/_workflow_shared_checks.md#physical-fit) after its last layout change.
Review the project's lamps, probes, materials, bake recipes and stable
geometry. Use the [lighting guide](subtasks/_workflow_lighting_environments.md).
Set scene exposure and atmosphere. Retain moving lights and dynamic
shadows where needed. Register input dependencies before baking static
surfaces. Refresh hashes and rebuild only affected outputs.

For a queued bake, check the device and compare the planned targets with
the requested areas. After an interruption, identify the failed target,
fix the cause and resume the queue with its valid outputs in place.
Run the plan again after the last target. Verify the expected total and
zero pending, then build the game and check the maps in the running scene.
Record any stale-map warnings alongside the affected views.

Save before and after views, lighting assets and reviews. Check shadows,
exposure, atmosphere, transitions and performance on target tiers.
Finish when all required views pass and no required bake is stale.

Start or resume the lighting run with the [run procedure](subtasks/_workflow_shared_run.md).
Claim scene tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

## Checker

| Check | Evidence to record |
| --- | --- |
| Matched views | Check contact shadows, light direction, reflections and readable details at close and walking distance. |
| Bake and scope | Verify current inputs and affected outputs. Record lighting separately where the project excludes it from shape or material scores. |

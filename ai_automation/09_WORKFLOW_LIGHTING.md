# Light the scene

[Run guide](../docs/09_LIGHTING_how_to_run.txt)

/goal Complete and verify scene lighting with current bake inputs.

Review the project's lamps, probes, materials, bake recipes and stable
geometry. Use the [lighting guide](subtasks/_workflow_lighting_environments.md).
Set scene exposure and atmosphere. Retain moving lights and dynamic
shadows where needed. Register input dependencies before baking static
surfaces. Refresh hashes and rebuild only affected outputs.

Save before and after views, lighting assets and reviews. Check shadows,
exposure, atmosphere, transitions and performance on target tiers.
Finish when all required views pass and no required bake is stale.

Start or resume the lighting run with the [run procedure](subtasks/_workflow_shared_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

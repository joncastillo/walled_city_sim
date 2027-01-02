# Coordinate the scene

[Run guide](../docs/00_WORKFLOW_how_to_run.txt) | [Start or resume](subtasks/_workflow_shared_run.md) | [Workflow rating criteria](subtasks/_workflow_shared_ratings.md)

/goal Continue until all initial scene reference photographs are saturated with cutouts and all required cutouts have been processed, or until the configured budget is reached.

For a named room, [limit every stage to its contents](subtasks/_workflow_shared_run.md#named-scope).
Start new scenes with Setup. Otherwise choose any stage with ready inputs.
In Kowloon, start with the [persistent map queue](../project/tools/city/areas/README.md).
Use the [full-city survey](../project/docs/scene-workflow.md#full-city-architecture)
for context. Work within the assigned area. For a request to expand, resume
the active group or add adjacent buildings after its checks pass.
Use the host's [stage decisions](../project/docs/workflow-review.md) for
the persistent map. A prepared job already has its instructions. Inspect
that job and its source IDs before opening a whole folder or a long log.

- [Setup](01_WORKFLOW_SETUP.md) / [Research](02_WORKFLOW_RESEARCH.md) / [Layout](03_WORKFLOW_LAYOUT.md) / [Cutouts](04_WORKFLOW_CUTOUTS.md)
- [Refine](05_WORKFLOW_REFINE.md) / [Characters](06_WORKFLOW_CHARACTERS.md)
- [Motion](07_WORKFLOW_MOTION.md) / [Audio](08_WORKFLOW_AUDIO.md) / [Lighting](09_WORKFLOW_LIGHTING.md)
- [Optimize](10_WORKFLOW_OPTIMIZE.md) / [Playtest](11_WORKFLOW_PLAYTEST.md) / [Feedback](12_WORKFLOW_FEEDBACK.md)

For reusable object families, research [period variations](subtasks/period-variants.md) before making a new design.

On every start or resume, share the [private progress page](../docs/PROGRESS_how_to_report.txt).
Update it after each batch and include the link at handoff.
Use the [scene database](../project/docs/scene-database.md) for tasks, assets and search.
Continue until the goal or a stopping condition is reached.
For architecture, fixtures and lighting, follow the host project's
[electrical continuity checks](../project/docs/scene-workflow.md#electrical-continuity).

## Save tokens

Prioritize Python scripts whenever they reduce token use. Find an existing
tool with `python tools/catalog/build.py --find "task words"` or the
[tool directory](../tools/README.md). Batch repeated lookups, compare records by stable ID
and filter logs before reading them. Keep full reports under `.local/`.
Print counts, changes, failures and the path to the report. On resume,
reuse valid results and rerun checks affected by changed inputs. Inspect
the original evidence for decisions that still need visual judgment.

Use [short queue reports](../tools/workflow/brief/README.md) to choose
the next task. Carry exact source IDs, previous decisions and changes
forward. Keep full records on disk. Retrieve the matching evidence
when checking a decision instead of sending every file to each worker.

Use Python for parsing, grouping, counting and deterministic checks.
Local embeddings can suggest additional search terms or related views.
Keep the checked evidence and exact matches available if the model fails.
Before delegating a decision to a smaller model, [replay reviewed
examples](../tools/reference-search/route-check/README.md). Retain the
current process for misses, uncertainty, source disputes and scoring.

## Checker

| Check | Evidence to record |
| --- | --- |
| Stage handoff | Confirm that every completed stage has the verdict and evidence listed in its Checker section. |
| Scope and blockers | Check that the completed work matches the requested boundary. Confirm incomplete and blocked items remain visible in the scene database. |

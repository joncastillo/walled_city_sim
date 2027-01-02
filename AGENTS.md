# Working instructions

Write in plain English. Use ASCII. Keep steps short and check claims against the code.
Avoid "Never X" phrasing. Tell the reader what to do instead.

- Follow the [project goals](project/docs/plan.md#project-goals) in order
  for every scene, object and review.
- Read the [conventions](docs/conventions.md), [architecture](docs/architecture.md) and [project plan](project/docs/plan.md) when available.
- Before building a feature, check the [shared code guide](docs/shared-code.md) for an existing tool or module.
- For scene work, follow [the shared workflow](agentic_workflows/WORKFLOW.md) and
  the host project's settings in `project/docs/scene-workflow.md` when present.
- Start Kowloon work on the [persistent map](project/tools/city/areas/README.md).
  Run `python project/tools/city/areas/run.py status` to find the next stage.
  For "expand the map", preview `expand`, then use `expand --apply`.
  Keep the original lane and north block as reference material.
- Scene records, files and vectors live in the [scene database](project/docs/scene-database.md).
  Set its login in the environment. Keep the address and password out of Git.
- Keep shared instructions in `agentic_workflows/`. Put reusable tools and engine
  code in `tools/` and `engine/`, project-specific code in `project/tools/`
  and `project/engine/`, and private work under `.local/`.
- `project/world/kowloon/ground/tung-tau-tsuen/fable-zone/` is a [Fable-only zone](project/docs/fable-zone.md). Only
  Claude Fable edits, scores or reviews it.
- Prioritize Python scripts whenever they save tokens, especially for repeated
  work, large comparisons and log reviews. Reuse existing tools first.
  Print short summaries of changes, failures and results.
- Check the working tree, use a separate branch and preserve unrelated edits.
  Use parallel agents only when requested.
- Test the affected behaviour, review the diff and commit each finished step.
  Report checks and limitations. Follow the project's progress, usage and
  release instructions.

# Working instructions

Write in plain English. Use ASCII. Keep steps short and check claims against the code.

- Follow the [project goals](project/docs-project/plan.md#project-goals) in order
  for every scene, object and review.
- Read the [conventions](docs/conventions.md), [architecture](docs/architecture.md) and [project plan](project/docs-project/plan.md) when available.
- Before building a feature, check the [shared code guide](docs/shared-code.md) for an existing tool or module.
- For scene work, follow [the shared workflow](agentic_workflows/WORKFLOW.md) and
  the host project's settings in `project/docs-project/scene-workflow.md` when present.
- Scene records, files and vectors live in the [scene database](project/docs-project/scene-database.md).
  Set its login in the environment. Never commit the address or password.
- Keep shared instructions in `agentic_workflows/`. Put reusable tools and engine
  code in `tools/` and `engine/`, project-specific code in `project/tools-project/`
  and `project/engine-project/`, and private work under `.local/`.
- `project/world/kowloon/ground/tung-tau-tsuen/fable-zone/` is a [Fable-only zone](project/docs-project/fable-zone.md). Only
  Claude Fable edits, scores or reviews it.
- Check the working tree, use a separate branch and preserve unrelated edits.
  Use parallel agents only when requested.
- Test the affected behaviour, review the diff and commit each finished step.
  Report checks and limitations. Follow the project's progress, usage and
  release instructions.

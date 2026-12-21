# Working instructions

Write in plain English. Use ASCII. Keep steps short and check claims against the code.

- Read the [conventions](docs/conventions.md), [architecture](docs/architecture.md) and [project plan](docs-project/plan.md) when available.
- For scene work, follow [the shared workflow](ai_automation/WORKFLOW.md) and
  the host project's settings in `docs-project/scene-workflow.md` when present.
- Keep project details outside `ai_automation/`. Store shared instructions
  there, tools in `tools/` and private work under `.local/`.
- Check the working tree, use a separate branch and preserve unrelated edits.
  Use parallel agents only when requested.
- Test the affected behaviour, review the diff and commit each finished step.
  Report checks and limitations. Follow the project's progress, usage and
  release instructions.

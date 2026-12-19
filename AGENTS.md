# Working on Kowloon

Mei is a fictional girl growing up in Kowloon Walled City. Keep exploration playable without the mystery.

Write in plain, natural English. Use ASCII. Lead with what the reader needs to do. Keep steps short, check claims against the code and remove filler.

## Before editing

- Read the [conventions](docs/conventions.md) and [architecture](docs/architecture.md).
- Check the [plan](docs/plan.md) for scope. Keep unrelated changes intact.
- For scene workflows, use the [Kowloon settings](docs/scene-workflow.md). Keep project details outside the shared workflow folder.
- Record every object or scene you create or refine in the [ledger](docs/textures/pending.md) in the same commit, with its files, evidence, limits and status.
- For objects, faces or lighting, read the [common instructions](docs/textures/common.md) before the specialist guide.
- Keep only Markdown instructions in `ai_automation/`. Put scripts and viewers in `tools/`. Save drafts, temp files, captures and run reports under `.local/`.
- Keep the retired texture queue and unattended worker disabled. Leave `.local/PAUSE` in place.
- Follow the [release guide](docs/releases.md) when publishing.

## Development

- Check the working tree and use a separate branch. Use parallel agents only when requested.
- Test each change in play or check the affected logic. Run `npm run capture` for visual milestones.
- Review the diff and commit each finished step separately. Report checks and limitations.
- Include a [public progress note](docs/progress/README.md#update-the-progress-page) with each meaningful result. Keep private evidence local.
- Follow the [usage limits](docs/usage.md).

# Kowloon scene settings

Use the [shared workflow](../ai_automation/WORKFLOW.md) and [conventions](../docs/conventions.md).
Start with the [current plan](plan.md) and [original lane brief](original-lane-run.md).
Use the [north-block brief](../docs/overhaul.md) only for an explicit north-block assignment.

## References and tools

- Search in English and Traditional Chinese for views near 1989. Start with the
  [map notes](../docs/map-block.md), [street sources](../docs/research/street-life.md)
  and [cutout index](../tools/reference-search/README.md). For U-series photos, use the [photo guide](../docs/research/photo-guide.md).
- Keep the checklist in `.local/reviews/<scene>/plan.md` and source records in
  `references/<photo-id>/` beside it.
- Follow the [Kowloon architecture](architecture.md) for file ownership. For Blender and local
  Krea, use the [material guide](../docs/textures/common.md). The active Codex or Claude Code
  session reviews each painting. Give one session at a time access to shared ComfyUI files.
- Use the [room layout guide](../ai_automation/subtasks/_workflow_room-layout.md), [cast notes](../components/characters/people/README.md),
  [face checks](../docs/textures/faces.md), [narration guide](../game/documentary/README.md)
  or [bake notes](../engine/lighting/README.md) for the asset you are changing.

## Parallel handoff

Use the [object and scene ledger](../docs/textures/pending.md). The coordinator
assigns IDs and marks claimed items Working. Follow the shared [commit and handoff rules](../ai_automation/WORKFLOW.md#finish-and-update-progress).

## Asset review

Apply the lane brief's lighting exclusions. Record scores with
`node tools/score-study.mjs <studies-file.json> <study-id> <score>`.
Only the coordinator closes an [independently verified review](../docs/textures/review.md).

For human feedback, open `node tools/visual-review/blind-page.mjs <folder>`.
Read feedback with `node tools/visual-review/feedback.mjs <folder>` and acknowledge
the revision with `--ack <revision>`. Follow the [feedback schedule](../ai_automation/WORKFLOW.md#use-human-feedback).

## Push and deploy

For playable milestones, run `npm run check:seams` and `npm run build`.
For visual changes, inspect the output of `npm run capture`. Run `npm run report`
for the [progress page](../docs/progress/README.md#update-the-progress-page).
Check the [usage meter](../docs/usage.md) and follow the [release guide](../docs/releases.md).

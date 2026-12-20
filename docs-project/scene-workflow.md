# Work on a Kowloon scene

Follow the [shared workflow](../ai_automation/WORKFLOW.md) for setup, building,
review and stopping rules. Use the [current plan](plan.md) to choose the work.
The [original lane brief](original-lane-run.md) covers the 26 m of Kwong Ming
Street between the junctions, including narration and scoring. Use the
[north-block brief](../docs/overhaul.md) for an explicit north-block assignment.

## Find the reference

Start with the [map notes](../docs/map-block.md) and [street sources](../docs/research/street-life.md).
Prefer dated photos near 1989. Search in English and Traditional Chinese.
For an existing object, [search the cutout index](../tools/reference-search/README.md)
and check linked components for reuse. Open the full photo to confirm placement.
Keep the independent review photo for judging.

Record the chosen study ID, crop, camera and next action in
`.local/reviews/<scene>/plan.md`. Store source notes and crops under
`references/<photo-id>/` beside the plan. Use the [photo guide](../docs/research/photo-guide.md)
for archived U-series images.

## Build and test

Read the [Kowloon architecture](architecture.md) for file ownership and the
[common material guide](../docs/textures/common.md) before changing objects,
faces or lighting. Blender and local Krea are available. Use the guide to
choose a tool and inspect each painting in the active Codex or Claude Code session.

- **Rooms and routes:** follow the [room guide](../docs/create-scenes.md). Walk Mei
  through changed openings and check that walls still block her on Low.
- **People and speech:** use the [cast notes](../components/characters/people/README.md),
  [face checks](../docs/textures/faces.md) and [narration guide](../game/documentary/README.md).
- **Baked lighting:** follow the [bake notes](../engine/lighting/README.md).
  Commit changed lightmaps and their metadata together. Apply the current
  brief's lighting exclusions when scoring.

## Parallel handoff

When parallel work is requested, the coordinator assigns each object a
[ledger ID](../docs/textures/pending.md) and marks it Working. Keep that ID
across handoffs. For every new or refined object or scene, commit its ledger
row with the change. Include files, evidence, limits and status.
Give one Krea session at a time access to the shared ComfyUI inputs and outputs.

## Asset review

Compare the placed asset with the chosen photo and the previous render.
Record the score with `node tools/score-study.mjs <studies-file.json> <study-id> <score>`
so the score card tracks attempts without a gain. Follow the
[review guide](../docs/textures/review.md) for independent scoring.

For human feedback, run `node tools/visual-review/blind-page.mjs <folder>`.
Check `node tools/visual-review/feedback.mjs <folder>` on resume, between passes
and before publishing. Acknowledge the revision you read with `--ack <revision>`.
Only the coordinator closes an independently verified ledger row.

## Push and deploy

For instructions alone, check the text and links. For a playable milestone,
walk the affected route, run `npm run check:seams` and `npm run build`, and
inspect `npm run capture` for visual changes. Record the tiers and devices tested.

Update the [progress page](../docs/progress/README.md#update-the-progress-page),
run `npm run report` and check the [usage meter](../docs/usage.md). Push tested
work to its branch. For an authorized release, follow the [release guide](../docs/releases.md)
and verify the deployed commit.

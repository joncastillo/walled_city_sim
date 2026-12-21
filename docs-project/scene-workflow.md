# Kowloon scene settings

Use the [shared workflow](../ai_automation/WORKFLOW.md) and [conventions](../docs/conventions.md).
Start with the [current plan](plan.md) and [original lane brief](original-lane-run.md).
Use the [north-block brief](north-block.md) only for an explicit north-block assignment.

## References and tools

- Search in English and Traditional Chinese for views near 1989. Start with the
  [map notes](map-block.md) and [street sources](research/street-life.md).
  For U-series photos, use the [photo guide](research/photo-guide.md).
- Keep the checklist in `.local/reviews/<scene>/plan.md` and source records in
  `references/<photo-id>/` beside it.
- Follow the [Kowloon architecture](architecture.md) for file ownership. For Blender and local
  Krea, use the [material guide](textures/common.md). The active Codex or Claude Code
  session reviews each painting. Give one session at a time access to shared ComfyUI files.
- Use the [room layout guide](../ai_automation/subtasks/_workflow_room-layout.md), [cast notes](../components/characters/people/README.md),
  [face checks](textures/faces.md), [narration guide](../game/documentary/README.md)
  or [bake notes](../engine-project/lighting/README.md) for the asset you are changing.

## Find an object before building it

After a batch of new or changed study cutouts, run
`python tools/reference-search/search.py build`. This writes the local
SQLite index. DINOv2 encodes the crop images. For searches by meaning,
run `python tools/reference-search/search.py captions`. Codex or Claude
Code views the crops. Import its captions so Ollama can encode their text.

Search by name, caption or a render of the object. Open the matching
photo, check the shape and scale, then reuse the linked model if it fits.
For a new model, save its path in the study's `component` field and rebuild
the index. See the [index setup and commands](../tools/reference-search/README.md).

## Mei's narration

Tie each line about a tradition to a visible object that illustrates it.
For example, Mei can explain an incense offering when the player approaches
or taps incense sticks on an altar. Tag the sticks with the line's ID.
If the scene has no matching object, leave the line unused.

Test both paths in play. Walking into the room alone should keep Mei quiet.
Approaching the tagged object in view or tapping it should play its line.

## Character motion

Use NVIDIA MotionBricks with the SOMA skeleton for missing body transitions.
Supply four recent poses and up to four target poses at 30 Hz. Start the
next segment from the last four played poses. Retarget the result to the
game rig and [check contacts in play](../ai_automation/subtasks/_workflow_character-motion-review.md).

## Parallel handoff

Use the [object and scene ledger](textures/pending.md). The coordinator
assigns IDs and marks claimed items Working. Follow the shared [commit and handoff rules](../ai_automation/WORKFLOW.md#finish-and-update-progress).

## Asset review

Apply the lane brief's lighting exclusions. Record scores with
`node tools/score-study.mjs <studies-file.json> <study-id> <score>`.
Only the coordinator closes an [independently verified review](textures/review.md).

For human feedback, open `node tools/visual-review/blind-page.mjs <folder>`.
Read feedback with `node tools/visual-review/feedback.mjs <folder>` and acknowledge
the revision with `--ack <revision>`. Follow the [feedback schedule](../ai_automation/WORKFLOW.md#use-human-feedback).

## Push and deploy

For playable milestones, run `npm run check:seams` and `npm run build`.
For visual changes, inspect the output of `npm run capture`. Run `npm run report`
for the [progress page](progress/README.md#update-the-progress-page).
Check the [usage meter](usage.md) and follow the [release guide](releases.md).

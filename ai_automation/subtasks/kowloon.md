# Kowloon project instructions

Use this guide only in the Kowloon repository. Follow [AGENTS.md](../../AGENTS.md),
the [plan](../../docs/plan.md) and [usage limits](../../docs/usage.md).
Leave `.local/PAUSE` in place and the retired worker off. Store the checklist
in `.local/reviews/<scene>/plan.md`. Use dated references for local details.

Read the [common rules](../../docs/textures/common.md) before work on objects,
faces or lighting. Use the [room walkthrough](../../docs/create-scenes.md),
[triggers](../../game/stories/README.md) and [audio guide](../../docs/create-audio.md)
as needed. Keep exploration playable with the story disabled.

## Default run

When no scene is named, use the [Kwong Ming brief](../../docs/overhaul.md).
Stay inside its small playable area. Resume the current slice or work
down the [slice list](../../docs/overhaul.md#slices) in order. Check recent
commits, the [object queue](../../docs/textures/pending.md) and the game
before trusting an old status. If S1 is still open, check alley width
and cables before redoing any floor work.

Use the queue to check ownership and dependencies within each slice.
Older requests for review-only locations do not expand the scope.
Keep Krea off. Record progress after each meaningful result. The default
run does not authorize publication or start the retired worker.

## Assets

Add new objects to the [queue](../../docs/textures/pending.md) in their creation
commit. Follow the [object checks](../../docs/textures/objects.md) and
[map tools](../../tools/materials/README.md). When Krea is authorized, the
active Codex or Claude Code session [judges each painting](../../docs/textures/common.md#check-a-krea-painting).
Check High, Mid and Low.

## Asset review

Save each attempt under `.local/reviews/<id>/<attempt>/`. Record base commit,
commands, seeds, inputs, checks and verdict in `run.json`. Preserve earlier
attempts. Follow the [run limits](../WORKFLOW.md#when-to-stop).

For motion alone use the [video check](character-motion-review.md).
For `objects`, `faces` or `lighting`, use the specialist frame list and
[review rules](../../docs/textures/review.md). Replace the placeholders
below and include every changed master.

    python tools/textures/review.py prepare <folder> <kind> <author> <source-file> ...

Give the independent reviewer only `blind/` and the review instructions.
Once the verdict is recorded, check it with the following command.

    python tools/textures/review.py check <folder>

Only the coordinator may [finish a verified row](../../docs/textures/common.md#run-the-judge)
after integration. Return the commit, evidence, open issues and
[progress note](../WORKFLOW.md#finish-and-update-progress).

## Cast

Read the [face guide](../../docs/textures/faces.md) and
[cast notes](../../components/characters/people/README.md). Use the prescribed
poses, audio and languages for the [skin and gloss test](../../docs/textures/faces.md#how-to-test-skin).

When authorized, [portrait.py](../../tools/textures/portrait.py)
   takes a square fictional guide for a frontal painting. Check the
   `<name>-face.webp` alignment separately from the `<name>-skin.webp`
   wrap in [the exporter](../../components/characters/people/people.py).
[The skin shader](../../components/characters/people/wrinkles.ts)
   already adds pores, folds and a roughness map. Check those inputs before
   increasing strength. In moving side light, wrinkles should look recessed.

## Lighting

Read the [lighting guide](../../docs/textures/lighting.md) and the
[bake notes](../../engine/lighting/README.md). Set `userData.excludeFromBake` on moving subtrees.

- For fixed geometry, finishes, lamps or openings, check the affected
  `bake-scene.ts` inputs. Run `npm run build` once after the edits.
  [The bake script](../../tools/bake-surfaces.mjs) checks for stale inputs.
  Check the log for reuse, rebuilds or fallback. Commit changed
  `surface-light.webp` and `surface-light.json` together. Moving an excluded
  prop alone needs no static rebake. Check separate reflection probes when
  the reflected scene changes. Recheck affected
  neighbors, reflections and Low fallbacks. Never ship a diagnostic toggle
  as the only way to see a gain.

## Component locations

- engine/ owns generic rendering, animation, collision queries, resource
  lifetimes and quality selection. Never import a place, character or story.
- public/surfaces/<scan-id>/ owns licensed runtime scan images only.
  [Scan metadata](../../materials/scan-catalog.ts) describes files and scale.
  Never put a scan in an individual prop folder or edit its pixels in place.
- materials/ owns surface response and reusable effects. Supply maps,
  scale and local wear parameters. Keep generated or painted variations
  separate from scans. Store private originals and UV guides outside public/.
- components/<category>/<slug>/ owns mesh, local materials, rig, bounds,
  colliders, attachments and behavior. Export through index.ts. Document
  units, pivot, forward axis, options, defaults, dependencies, events,
  required maps, quality variants and a working preview in README.md.
- world/<project>/ owns placement, period, local brands, reference evidence,
  weather exposure, routing and shared building measurements. For Kowloon
  use the relevant plan.ts for both rendering and collision.
- game/stories/ owns consequences and dialogue. apps/ connects controls,
  camera and lifecycle. A reusable asset must work without either layer.

## Character motion

Use the [movement review](character-motion-review.md) with matched clips
from the actual scene. For example, check that Mei grips the bottle
before Keung releases it. Watch the feet, wrist, sleeve and bottle together.
Record the timestamp and verdict. If a hand is hidden, get another angle.

## Final checks

Walk the changed route with the story on and off. Check adjacent rooms,
save and reload, affected quality tiers and sound where applicable.

Every contributor follows the [progress instructions](../../docs/progress/README.md#update-the-progress-page).
Write one public note per meaningful result. Include what changed, how it
was checked and anything still open. A reviewer updates the verdict through
the note's owner. Keep raw reports, costs and private evidence local.

The integrating agent checks that all notes survived the merge. Run these
checks once for the combined change. Reuse results if the inputs still match.

1. Run `npm run check:seams` and `npm run build` from the repo root.
2. For visual changes, run `npm run capture`. Inspect the actual frames.
3. Run `npm run report` and open `/progress/` to verify the notes and views.
4. Check remaining allowance with `npm run usage`.

Report the commit, evidence, verdict and untested devices. Only publish
when requested, following the [release guide](../../docs/releases.md).

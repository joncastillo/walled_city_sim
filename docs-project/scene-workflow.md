# Kowloon project instructions

Mei is a fictional girl growing up in Kowloon Walled City.

Start with the [shared workflow](../ai_automation/WORKFLOW.md). Apply these
settings only in Kowloon. Follow [AGENTS.md](../AGENTS.md),
the [plan](plan.md) and [usage limits](../docs/usage.md).
Read the [conventions](../docs/conventions.md), [shared architecture](../docs/architecture.md) and [Kowloon architecture](architecture-kowloon.md) before editing.
Store the checklist in `.local/reviews/<scene>/plan.md`. Use dated references for local details.

Read the [common rules](../docs/textures/common.md) before work on objects,
faces or lighting. Use the [room walkthrough](../docs/create-scenes.md),
[narration guide](../game/documentary/README.md) and [audio guide](../docs/create-audio.md)
as needed. Keep exploration playable with the story disabled.

## Default run

For the December 20 original-lane run and its handoffs, follow the
[original lane brief](original-lane-run.md). It sets the area, narration
and review requirements for that edition.

When no scene is named, use the [Kwong Ming brief](../docs/overhaul.md).
Stay inside its small playable area. Use the [slice list](../docs/overhaul.md#slices)
in order for standard runs. For [autonomous realism](../ai_automation/WORKFLOW.md#autonomous-realism-mode),
choose the most visible gap in the current playable scene. Check recent
commits, the [object queue](../docs/textures/pending.md) and the game
before trusting an old status. A slice marked built or unreviewed still
needs the [visual checks](../ai_automation/WORKFLOW.md#check-visual-quality).

- Include the outside street in the [scene inventory](../ai_automation/subtasks/_workflow_scene-inventory.md).
  Compare the north block's `road`, `roadup` and `mouth` views with the
  [edge descriptions](../docs/overhaul.md) and period photos. Check the ground,
  shop approaches, drainage, street fixtures and opposite view. G61 covers
  the barber opening only. Add supported gaps to the [Checklist](../docs/textures/pending.md)
  before refining them. Keep the playable boundary fixed.
- Inspect lane walls, extensions, balconies and roof sheds against the
  named photos. Check close views and the walking route. Use the
  [surface guide](../docs/textures/common.md#choose-the-tool) for repeating finishes.
- For Mei, compare the same face poses and light. Check proportions,
  mouth shadows and skin response using existing assets. Prepare blind
  comparisons even when a new painting or final review is blocked.
- Walk the route, compare scale with the plan and inspect Low as well
  as High and Mid. Hand off missing physical phone checks explicitly.

Use the queue to check ownership and dependencies within each slice.
Older requests for review-only locations do not expand the scope.
Record every new or refined object or scene in the [ledger](../docs/textures/pending.md)
in the same commit as the change. List its files, evidence, limits and status.
Follow the
[push and deployment steps](#push-and-deploy) unless the user limits publication.

## Reference research

For an existing object, [search the cutout index](../tools/reference-search/README.md)
by name, caption or current render. Check linked components for reuse.
Inspect the full photo and record the chosen study
ID and crop in the checklist. Keep the same target through refinements.
Reserve the independent review photo for judging.

Start with the [map notes](../docs/map-block.md), [street sources](../docs/research/street-life.md)
and existing photos. Use the [research guide](../ai_automation/subtasks/_workflow_reference-research.md)
for gaps. Search in English and Traditional Chinese. Prefer dated views
near 1989. Check the street edge before placing a feature.

For the archived U series, open the [detail viewer](../tools/visual-review/cutouts.html)
locally. Follow the [photo guide](../docs/research/photo-guide.md) to compare a
detail and add the next generation. Keep other private inputs local.

Keep the question list in the scene checklist. Save source records,
annotated views and crops under `.local/reviews/<scene>/references/<photo-id>/`.
Give each owner the finding ID and a private path they can open from their
worktree. Keep the [independent photo](../docs/textures/common.md#start-with-real-photos)
out of generation. Never count a crop as another source.

Use the active session for research. Report [reference coverage](../docs/progress/README.md#reference-coverage)
at handoff.

## Match the street photograph

Revisit G75 using [photo matching](../ai_automation/subtasks/_workflow_photo-matching.md).
Confirm which frontage and date `city4.jpg` shows before tracing it.
If it shows another block, use it for construction and find the correct
view for placement. Match the camera to the road edge and window bays.

For each visible sign, record the facade, position, size, direction,
lettering and support. Replace random placement on documented bays in
[signboards.ts](../world/kowloon/north-block/signboards.ts) with measured
placements. Preserve blank wall space. Keep the separate
[comparison credits](../world/kowloon/north-block/keung-shop.ts) out of
historical evidence. Report any visible credits as a deliberate difference.

## Parallel handoff

Use the [shared parallel workflow](../ai_automation/WORKFLOW.md#parallel-work)
when requested. Give each object one owner for the full
[realism pass](../ai_automation/subtasks/_workflow_object-and-material-pass.md#object-realism-pass),
including Blender, Krea, in-game checks and refinements. For example,
the gate and the barber mirror can proceed together if they own separate
files. The scene owner handles shared placement, lighting and integration.

The coordinator checks existing claims, allocates ledger IDs and records
the owner, files, dependencies and next action in the scene checklist.
Before a worker starts, mark its ID Working. On handoff, update the status
and assign the next ready object without waiting for other workers. Keep
the same ID when resuming a partially refined object. Each writer includes only
their assigned rows in the same commit as the object or scene change.
The coordinator preserves all rows when merging and combines related
progress notes. One person updates shared scores and runs releases.

Keep each worktree's drafts and captures separate. Give the active Krea
session exclusive use of shared ComfyUI inputs and outputs until judging
finishes. Schedule Blender bakes and performance measurements separately
from competing GPU jobs. Keep layout, code and reference work moving.

## Blender and Krea

Blender and local Krea are enabled for all Kowloon workflows. Use either
or both without asking for permission per asset, including when improving
existing artwork. Respect explicit exclusions and fixed benchmark rules.

For scene realism, the scene owner starts with the
[barber threshold and alley](../docs/create-scenes.md#match-the-north-block-in-blender)
unless the assignment names another area. On resume, check for a usable
Cycles comparison even if the checklist predates this step. Keep one
comparison per significant scene and share it with object owners. Verify
the improvement in the default browser scene before extending it.

1. In Blender, check scale, silhouette, joints, contact and UVs. Model
   visible depth and bake fine relief from detailed geometry where useful.
   Keep reusable procedural parts in code. Bake fixed lighting after layout
   and materials settle.
2. Build repeating walls, ground and tiles with shared procedural
   materials. Use Krea for distinctive artwork, such as a face painting
   or an illustrated label. Follow the [surface guide](../docs/textures/common.md#choose-the-tool).
3. The active Codex or Claude Code session must [inspect every painting](../docs/textures/common.md#check-a-krea-painting).
   Keep failed or unrated candidates out of the game. Check normals and
   roughness separately. A dark printed mark is not a dent.
4. Compare the best candidate with the previous version in the game under
   matched lighting. Turn the light or camera to check relief and shine.
   Keep only a visible improvement that passes the applicable checks.

## Assets

Before changing stairs, bridges, overhead structures or alley clearance,
follow the [route evidence check](../ai_automation/subtasks/_workflow_room-layout.md#check-the-evidence-before-changing-a-route).
For the north block, record the decision in the [map notes](../docs/map-block.md#route-evidence).
Check existing structures too, even if a previous slice says done.

For changed routes, props or seams, [check passage and boundaries](../ai_automation/subtasks/_workflow_room-layout.md#check-passage-and-boundaries).
In the north block, compare [movement and floor height](../world/kowloon/north-block/walk.ts)
with the visible layout. Walk Mei through intended openings and try to
slip around blocked corners. Turn the camera at the join. If a shop
disappears at a distance on Low, its floor and boundaries must still hold.
The [seam check](../docs/conventions.md#check-geometry-changes) samples box faces.
It cannot prove a route is open or a boundary is closed.

Add new objects to the [ledger](../docs/textures/pending.md) in their creation
commit. Follow the [object checks](../docs/textures/objects.md) and
[map tools](../tools/materials/README.md).
Check High, Mid and Low.

## Asset review

In autonomous realism mode, inspect the relevant specialist views yourself.
Compare with the named photo and the previous best render. Record the
change, evidence, limitations and status in the [ledger](../docs/textures/pending.md)
in the same commit. Use the specialist criteria and the
[common scoring scale](../docs/textures/common.md#run-the-judge). Keep before and
best scores with the evidence. Send the coordinator the criterion scores,
scorer and limits for the [progress page](../docs/progress/README.md#scores).
Apply the [quality target](../ai_automation/WORKFLOW.md#quality-target)
to autonomous visual work. Record the weakest criterion and next fix.
Image statistics, map scores and research coverage cannot certify a
photo match. Keep below-target work Provisional on the work branch.
Only a passing self-review can ship after the [final checks](#final-checks).
Leave independent review open. Never run
`review.py finish` or claim a blind score for self-reviewed work.

For optional human feedback, prepare anonymised pairs in a private folder
as `blind/<pair>/X.png` and `blind/<pair>/Y.png` with references in `refs/`.
Run `node tools/visual-review/blind-page.mjs <folder> [port]` and share
the printed loopback URL. Keep the server running during review. Use one
reviewer per folder and a fresh folder for each build pair. Record the
folder, reviewed commits and private key location in the local checklist.
Quick clicks queue automatically. The reviewer can add text or delete a
pin. Export is optional. A static file cannot send clicks.

### Pick up quick feedback

At startup, between passes and before publishing, check each active folder
from the same checkout. Follow the [feedback steps](../ai_automation/WORKFLOW.md#use-human-feedback).

    node tools/visual-review/feedback.mjs <folder>

`null` means nothing new. Otherwise inspect the latest snapshot.
A and B correspond to X and Y in quick packets. Formal packets keep
their A and B labels. Pin coordinates run from 0 to 1 from the
top left of the image. Record the affected view, issue and next check in
the private checklist. Then acknowledge the revision you actually read.

    node tools/visual-review/feedback.mjs <folder> --ack <revision>

If the revision changed, read again. The page shows "Read by agent" after
acknowledgement. This does not resolve the issue or approve a build.
Continue without waiting for clicks. Keep feedback files out of Git.

### Formal independent review

Use this path for standard runs, fixed benchmarks requiring it or an
explicit review request. Do not substitute the optional viewer's verdict.

Save each attempt under `.local/reviews/<id>/<attempt>/`. Record base commit,
commands, seeds, inputs, checks and verdict in `run.json`. Preserve earlier
attempts. Follow the [run limits](../ai_automation/WORKFLOW.md#when-to-stop).

For motion alone use the [video check](../ai_automation/subtasks/_workflow_character-motion-review.md).
For `objects`, `faces` or `lighting`, use the specialist frame list and
[review rules](../docs/textures/review.md). Replace the placeholders
below and include every changed master.

    python tools/textures/review.py prepare <folder> <kind> <author> <source-file> ...

Use the [human review page](../ai_automation/WORKFLOW.md#human-review-page) with only
`blind/` and the review instructions. Keep viewer code in `tools/` and
private packets under `.local/`. Never serve the parent folder or publish
the evidence on the progress page.

Label `target.png` as the likeness target and `reference.png` as the
realism reference. Offer quick comments or a full review. For the full
review, load the original questions from `blind/review.json`. Collect the
reviewer ID, winner, reason, scores and frame-specific evidence. Export
the completed `review-answers.json` without changing the questions or images.

The coordinator saves the returned answers as `blind/review.json` and runs the check.
Turn quick comments into specific follow-up checks on the scene checklist.

    python tools/textures/review.py check <folder>

Only the coordinator may [finish a verified row](../docs/textures/common.md#run-the-judge)
after integration. Return the commit, evidence, open issues and
[progress note](../ai_automation/WORKFLOW.md#finish-and-update-progress).

Record each study score with the score script, which keeps the
[stall count](../ai_automation/WORKFLOW.md#count-the-tries):

```sh
node tools/score-study.mjs <studies-file.json> <study-id> <score> ["comment"]
```

The score card shows "Run without gain". Check it before accepting a report.

## Cast

Read the [face guide](../docs/textures/faces.md) and
[cast notes](../components/characters/people/README.md). Use the prescribed
poses, audio and languages for the [skin and gloss test](../docs/textures/faces.md#how-to-test-skin).

[portrait.py](../tools/textures/portrait.py)
   takes a square fictional guide for a frontal painting. Check the
   `<name>-face.webp` alignment separately from the `<name>-skin.webp`
   wrap in [the exporter](../components/characters/people/people.py).
[The skin shader](../components/characters/people/wrinkles.ts)
   already adds pores, folds and a roughness map. Check those inputs before
   increasing strength. In moving side light, wrinkles should look recessed.

## Lighting

Read the [lighting guide](../docs/textures/lighting.md) and the
[bake notes](../engine/lighting/README.md). Set `userData.excludeFromBake` on moving subtrees.

- For fixed geometry, finishes, lamps or openings, check the affected
  `bake-scene.ts` inputs. Run `npm run build` once after the edits.
  [The bake script](../tools/bake-surfaces.mjs) checks for stale inputs.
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
  [Scan metadata](../materials/scan-catalog.ts) describes files and scale.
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
- game/documentary/ owns documentary narration. apps/ connects controls,
  camera and lifecycle. A reusable asset must work without either layer.

## Character motion

Use the [motion generation guide](../ai_automation/subtasks/_workflow_character-motion-generation.md)
for new actions. The shared [character rig](../components/characters/people/index.ts)
already plays three offline NVIDIA MotionBricks gestures during dialogue.
Reuse them for speech. See [how to rebuild them](../docs/create-audio.md#give-someone-a-conversation).

The [generator](../tools/gestures.py) writes only upper-body angles to
`gestures.json`. It cannot export a walk or a handoff. Keep working game
controllers. For full-body clips, add a separate export and playback path
with bone mapping and contact events before claiming support.

Use the [movement review](../ai_automation/subtasks/_workflow_character-motion-review.md) with matched clips
from the actual scene. For example, check that Mei grips the bottle
before Keung releases it. Watch the feet, wrist, sleeve and bottle together.
Record the timestamp and verdict. If a hand is hidden, get another angle.

## Final checks

Skip optional tests. For instructions alone, review the edited text and
links. Skip gameplay, captures, benchmarks and release builds. For a
playable milestone, the coordinator handles the required checks below
once after integration. Workers reuse matching evidence.

Walk the changed route with the story on and off. Check adjacent rooms,
save and reload, affected quality tiers and sound where applicable.
For changes to tier selection or loading, verify [automatic Low](../docs/textures/quality.md#automatic-selection)
in a fresh phone session before forcing tiers. Check the network requests
and the simplified cast. Then select the affected tier in the menu and walk
the same route. For phone High, confirm the full cast meshes and smaller
face maps load, and that High stays selected.

Every contributor follows the [progress instructions](../docs/progress/README.md#update-the-progress-page).
Keep [Scoring and generations](../docs/progress/README.md#scoring-and-generations)
current at handoff. Link each public image to its component ID.
Record every object and scene in the ledger, including queued artifacts
and work in progress. Group related results into one visual milestone.
Use at most 40 words. Show the criterion, scorer and score or mark it
unscored. Keep routine updates and private evidence off the timeline.

The integrating agent checks that all notes survived the merge. Run these
checks once for the combined change. Reuse results if the inputs still match.

1. Run `npm run check:seams` and `npm run build` from the repo root.
2. For visual changes, run `npm run capture`. Inspect the actual frames.
3. Run `npm run report` and open `/progress/` to verify the notes and views.
4. Check remaining allowance with `npm run usage`.

## Push and deploy

1. After each tested step, push the work branch to the project remote.
   Verify the remote commit. Keep provisional work off main. Never include
   private references, captures or unrelated edits.
2. After each accepted playable slice or passing, self-reviewed milestone
   in autonomous realism mode, the coordinator follows the
   [release guide](../docs/releases.md) on clean main. Check the release
   hook first. If still unpublished and the release tools are available,
   run `npm run release`. It deploys before pushing main.
3. Verify `origin/main`, `.local/last-release`, the live game and progress
   page. Report the branch, pushed and deployed commits, verdict, untested
   devices and any blocker. If deployment succeeded but the push failed,
   reconcile main before another release. Continue independent work.

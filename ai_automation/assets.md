# Run an autonomous asset pass

Start with a named asset, a scene or a queue range. For example:

> Run ai_automation/assets.md on the provisions shop. Improve existing
> assets only. Keep Krea off. Stop after the shop has been reviewed.

If asked only to edit these instructions, do not launch a run. This is
an agent procedure. It does not install a scheduler or resume a worker.

For a room, start with [room.md](room.md). It selects creation, full
refinement or a specific change and calls this workflow for each object.

Use the [run limits](workflow.md#when-to-stop) and
[update progress](../docs/progress/README.md#update-the-progress-page)
even when working on one asset.

## Complete each object

Follow [shape and materials](../docs/textures/objects.md) for each distinct
object in scope. Check every placement. Record shape, materials and the
in-game result separately, including what passed unchanged. A surface
experiment may finish with geometry open. A full object needs both.
If an item is blocked, record why and continue to the next independent
item. A batch boundary is a reporting point. Continue through the scope.

## Decide what to do

1. Read [AGENTS.md](../AGENTS.md), the project plan, architecture
   and [common visual rules](../docs/textures/common.md). Check the branch,
   active workers, existing claims, pause state and allowance. Keep the
   weekly reserve. Never clear a pause marker or resume an unrelated job.
2. Choose the requested scope. With no target, choose the first unclaimed,
   ready row in [pending](../docs/textures/pending.md). For a scene, make
   a list of visible assets within its boundaries. Respect the current
   expansion freeze. Do not add new rooms to demonstrate a technique.
3. Choose the mode. A named pilot or benchmark stays isolated, with no
   ledger edits or publication unless requested. Stop if asked to run the disabled
   production queue.
4. Find the actual geometry, material, instances, lighting, interaction
   and preview. Look for a reusable component before introducing a new one.
   Map shared files and other users. Give one writer ownership of a shared
   dependency. Run GPU jobs, captures, bakes and merges sequentially.
5. Plan in dependency order. Fix scale, support and movement first. Then
   fix UVs, materials, usage marks and interaction. Check daylight early.
   Bake final lighting after fixed contents settle. Recheck neighboring
   assets and the walking route whenever a dependency changes.

## Route the work

Read [the reusable asset contract](assets/contract.md) in every pass.
Use all applicable recipes for a compound asset. Treat a seated driver,
the vehicle and the street as separate components.

| Subject | Recipe | Existing review kind |
| --- | --- | --- |
| Character action or handoff | [Movement](movement.md) | matched video clips |
| Face, eyes, hair, person, clothing | [People](assets/living.md#people) | faces for heads, objects for garments |
| Animals and animated creatures | [Animals](assets/living.md#animals) | objects plus motion |
| Vehicles, machines, hinges and appliances | [Mechanisms](assets/made.md#mechanisms) | objects plus motion for moving parts |
| Packaging, food, furniture, signs and textiles | [Everyday items](assets/made.md#everyday-items) | objects |
| Architecture, paving, vegetation, water and effects | [Places](assets/places.md) | objects for individual assets |
| Rooms, streets, exposure and light transport | [Places](assets/places.md#lighting) | lighting for the final light pass |

For an unfamiliar subject, classify its rigid parts, deforming parts,
surfaces, markings and environment separately. Use the closest recipe
for each. Keep one clearly named review target per attempt. If no rubric
fits, record a proposed test and hold acceptance for review.

## Execute without routine handoffs

Use .local/reviews/<id>/<attempt>/ in the assigned worktree. Record a
run.json file there. Keep the review tool's own filenames unchanged.

    {
      "id": "example", "attempt": "01", "mode": "pilot",
      "base": "", "branch": "", "owner": "", "model": "", "effort": "",
      "stage": "research", "files": [], "dependsOn": [],
      "references": [], "parameters": {}, "checks": [],
      "cost": null, "commit": null, "blocker": null, "next": ""
    }

- Start from a clean baseline. Record the exact revision, scope, commands,
  device, seeds, versions and initial screenshots. Record evidence rights,
  acquisition date, scale and what is observed, estimated or fictional.
  Use two independent real references. Never republish a private reference.
- Diagnose the first visible defect. For a surface test, hold the camera,
  mesh and light still. Compare the original with colour alone, then
  add normals and roughness one at a time. See the [map tools](../tools/materials/README.md). Prefer a matching scan, measured material or
  authored graphic. For private photo experiments, use the [direct photo
  workflow](../docs/textures/common.md) unless the brief excludes Krea.
  Otherwise keep Krea off unless requested. When enabled, protect
  seams, identity, lettering and geometry. Keep the original and log settings.
- Record each stage before moving on. Use research, baseline, implementation,
  preview, validation, blind review, integration and complete. On restart,
  verify inputs and commits. Resume the first unfinished stage. Never replace
  existing evidence. If the baseline changed, open a new attempt.
- Resolve routine issues using installed dependencies, existing components
  and licensed alternatives. If credentials, independent evidence, budget,
  an authorized tool or a reviewer are unavailable, finish independent work,
  record the blocker and move to the next ready assignment in scope.
- A failed review must identify a visible defect and a specific correction.
  Retry in a new folder only when the cause changes. For a benchmark,
  honor its fixed attempt count. Never repeat a failed job indefinitely.
  Stop when the scope is complete, paused, blocked or at the spending limit.

## Verify and hand off

For a movement-only pass, use the [movement review](movement.md) and save its video verdict.
For an object, face or lighting change, use the matching guide in docs/textures for exact PNG names and criteria.
Review.py supports objects, faces and lighting. Keep extra diagnostics
outside blind/. Supply matched motion.mp4 files for anything that moves.
For those three review kinds, run the following from the current worktree with the
actual paths, kind and author. Include all changed masters as inputs.

    python tools/textures/review.py prepare <folder> <kind> <author> <source-file> ...
    python tools/textures/review.py check <folder>

Between commands, give an independent reviewer only blind/ and the
[review rules](../docs/textures/review.md) with the common guide. Check
the correct frames, independent photos and actual target visibility.
Record additional recipe checks separately. Do not change the rubric to
make a candidate pass. Mark missing review as provisional.

Run npm run build and npm run check:seams before production integration.
Run npm run capture for visual milestones. Recheck High, Mid and Low,
motion, the second placement and story-off exploration. Report measured
performance, untested devices and regressions. Run npm run usage.
Only the coordinator may finish a verified queue row. A passing review
does not grant permission to publish. Return branch, commit, reusable
API, files, evidence, verdict, cost, blockers and next action.

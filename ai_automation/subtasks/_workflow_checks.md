# Scene checks and visual review

## When to check

Skip optional tests by default. This rule applies to every subtask.
Treat checklists as guidance for the work in scope. Run a check only
when the user or project requires it, or when the requested result
depends on it. For example, judging a visual improvement requires seeing
the affected view. A motion verdict requires seeing the action.

- For instructions, planning or a handoff, skip game builds, captures,
  benchmarks and device runs unless explicitly required.
- Reuse matching evidence. For an edit, inspect only what changed and
  any directly affected behaviour. Avoid rerunning a whole scene for a
  single prop. Save full comparisons for requested reviews.
- Use each worker's own browser and profile. Close it when the check
  or capture finishes. For a load check, report pass or the error in text.
- For visual edits, open saved before and after shots side by side in an
  image viewer. Match the camera and lighting. Crop at full resolution
  only when a detail is hard to see.
- When layout, collision or placement changes affect passage or seams,
  [check the changed boundaries](_workflow_room-layout.md#check-passage-and-boundaries)
  before declaring the area playable. If a route test changes, check its
  new expectation against the plan and test both passage and blockage.
  Compare nearby doors, windows and fixtures for accidental changes.
- One coordinator runs required integration and release checks on the
  combined result. Reuse valid results. Repeat only invalidated checks.
  Report skipped checks as untested. Never infer a pass or bypass a
  release requirement.

## Project settings

Check the [shared code guide](../../docs/shared-code.md) for an existing
tool or module before creating one.

When creating a tool, put it in `tools-project/` if it uses this project's
scenes, assets, data layout or release commands. Put project-specific engine
code in `engine-project/`. Use `tools/` and `engine/` for code that another
project can copy and run with its own inputs. Keep dependencies pointing
from the project folders to the shared folders.

Keep scene names, asset paths, commands, review rules and permissions in
the host project. For a new repository, use the
[porting guide](../../docs/PORTING_guide_for_creating_similar_projects.txt).

Read the project instructions and the brief linked from
`docs-project/scene-workflow.md`. If there is no brief, use the request
to establish the place, boundary, starting view and first test. Save
confirmed settings in the project guide and check commands before listing
them. Keep assignments in SQLite and permissions specific to
the run.

## Autonomous realism mode

Use this mode when asked to improve realism autonomously. Keep the project
scope, evidence rules, budget and release checks. Use the task list as an
inventory. Choose the next improvement from what you see in the scene.
Before picking an object, [look for missing scene content](_workflow_scene-inventory.md).
Give unanswered questions to [research](_workflow_reference-research.md).
Use existing findings first. Continue ready work while evidence is missing.
Add supported work even if nobody named the object. An empty queue
does not establish that the scene is complete.
Keep independent approval separate from self scores. Fixed benchmarks and explicitly requested blind
reviews keep their original rules.

For reconstructions, [match the target photograph](_workflow_photo-matching.md)
by default. Use a style reference only for the features it supports.
For a realistic 3D scene, the scene owner starts a
[Blender reference pass](_workflow_blender-reference.md) after checking
layout. Use it to decide what to model, light and test in the final viewer.
Reuse that comparison across object assignments. Keep a narrower brief
or a fixed benchmark within its limits.
Preserve good work and follow project rules for references and generated
assets. If a tool is unavailable, record the gap and continue ready work.

1. **Look.** Open the strongest relevant references and the current render.
   Check [new human feedback](#use-human-feedback) before choosing a fix.
   Follow the normal route first. Choose a repeatable view and a nearby
   control view. Keep a baseline and the best working version.
2. **Diagnose.** Name the biggest visible difference from the reference,
   where it appears and what would count as a fix. Prioritise broken
   routes and unsupported layout before decoration. Set the
   [quality target](#quality-target) and score the baseline once.
3. **Change and render.** Make one testable change. If the offline render
   already matches the source, fix the difference in the final viewer.
   Compare with the best version at matched scale and lighting.
   Use motion or the control view if the first frame leaves a question.
   For a lighting edit,
   hold the camera and materials fixed.
4. **Decide.** Rescore affected criteria against the same reference.
   Keep a visible gain only if it survives normal use without regression.
   Otherwise undo only your own unsuccessful edit.
5. **Repeat.** The scene owner reassesses the whole view. An object
   owner follows the [object realism pass](_workflow_object-and-material-pass.md#object-realism-pass)
   and tackles the weakest criterion until the target is met or the
   stopping rules apply. Commit, report scores and push the work branch
   at meaningful checkpoints. Keep below-target work provisional.

Stop a line of work after [the configured stall limit](#count-the-tries)
or when you have no new explanation to test. Switch to another ready gap.
Carry that history across restarts. Revisit a stalled issue only with new
evidence. Stop the run at a pause, time or spending limit, or when no
supported improvement remains. Save the best commit and next action.

Label passing results **self-reviewed**. Human feedback can guide another
pass. Never wait for votes or claim independent approval. If you cannot
inspect the render, keep it provisional and work on another task. Deploy
only where authorised and after the project's release checks pass.

### Count the tries

- A gain is a score at least 3 points above the best so far. It resets the run
  without gain to 0. Any other scored try adds 1.
- At the configured stall limit, mark the item stalled, restore the best version
  and move on. Being told to keep agents busy does not reopen it.
- Use scene.py score for each attempt. Do not edit the counts by hand.
- Show the run without gain beside the total tries on each score card, and
  check it when reviewing an agent's report. A card with no run recorded has
  not been checked.
- Where a separate scorer is available, count a gain only when it confirms it.

### Quality target

Visual work in Autonomous Realism Mode must reach **90/100 or higher**
with **every applicable criterion at least 4/5**. Use the project's
explicit target if different. Keep fixed benchmarks and formal reviews
on their own rules.

1. Choose the specialist criteria before editing. For a whole scene,
   use placement, proportions, construction, materials, lighting and
   overall likeness. Apply the project's exclusions before scoring. Lock
   the criteria, reference and camera for the pass.
2. Use the [0 to 5 scale](_workflow_object-and-material-pass.md#record-the-comparison).
   Multiply the mean by 20. Compare before rounding. Missing required
   evidence leaves the result provisional. Never drop a weak criterion.
3. Judge the final playable view or requested deliverable. A blocked
   route, misplaced landmark or unsupported historical addition prevents
   acceptance at any score. For photo matches, apply the
   [overlay checks](_workflow_photo-matching.md#judge-the-result).
   Use a clip for movement. A texture score alone cannot clear an object
   or scene.
4. Record the scorer, before and best scores, visible reasons and next
   defect. If the target is already met, move on. If progress stalls,
   save the best version and name the evidence needed to resume.

Use the author's score to guide edits. For a playable asset, score the
placed asset from the matched game camera. Keep isolated studies provisional.
If the brief calls for a separate judge, use that judge's score for the
target and record both scores. Carry the attempt count across handoffs.
The coordinator checks the combined result before release. Research
owners report source quality, uncertainty and coverage separately.

### Initial assessment

1. Inspect the relevant code, assets, uncommitted edits, recent commits
   and progress notes. Check any branch or worktree named in the handoff.
   Preserve other contributors' edits. If their work is unavailable,
   record the blocker and continue with independent items.
2. Capture the existing view, clip or route, or reuse matching evidence.
   For a new scene, use the brief's starting view, scale and lighting.
   Test the [first route](_setup_scene-brief.md) with the intended
   player and camera. Capture the first working draft. Compare each item
   with the brief and the [relevant guide](#choose-a-starting-point).
3. For scene work, [identify missing features](_workflow_scene-inventory.md)
   before classifying items. For a narrow task, stay within the assignment.
   Classify each item before editing or generating anything. A progress
   note alone cannot verify a result.

| Status | Next action |
| --- | --- |
| Verified | Keep it if the required checks passed and the inputs still match. |
| Complete but unverified | Review the existing result first, including any missing checks. |
| Partially complete | Keep working parts and finish the gaps. |
| Defective | Identify the failing check and fix only its cause. |
| Missing | Confirm there is no reusable equivalent before creating it. |

Create or update SQLite with each item's owner, status, commit
or local changes, evidence, known attempts and next action. Keep private
files local. Update SQLite after each check and before handing off.

Start the first ready task with a concrete test, such as "The path remains
visible from the bridge at dusk." If everything passes, skip generation.

## Choose a starting point

Use only checks that apply to the medium and style.
A room includes its objects and lighting.

| Request | Start here |
| --- | --- |
| Decide what belongs in a scene | [Scene inventory](_workflow_scene-inventory.md) |
| Check building and shop footprints | [Plan tracing](_workflow_plan-tracing.md) |
| Reconstruct a photographed view | [Photo matching](_workflow_photo-matching.md) |
| Find missing evidence | [Research](_workflow_reference-research.md) |
| Prepare annotated crops and descriptions | [Visual extraction](_workflow_visual-extraction.md) |
| Report how much of a photo was used | [Reference coverage](_workflow_reference-coverage.md) |
| Create, refine or edit any scene | [Layout and dependencies](_workflow_room-layout.md) |
| Match a realistic 3D scene in the final viewer | [Blender reference pass](_workflow_blender-reference.md) |
| Make or improve an item, character or group of assets | [Shape and materials](_workflow_object-and-material-pass.md) |
| Make a repeating wall, floor or tile | [Choose a surface method](_workflow_object-and-material-pass.md#fix-the-first-visible-problem) |
| Change a street, water effect or light | [Environments](_workflow_environments-and-lighting.md) or [lighting](_workflow_environments-and-lighting.md#lighting) |
| Create or change a character action | [Generate movement](_workflow_character-motion-generation.md) |
| Add a sound effect, dialogue or narration | [Scene audio](_workflow_audio.md) |
| Judge an anonymous comparison | [Blind review](_workflow_blind-review.md) |
| Review motion or dialogue | [Movement review](_workflow_character-motion-review.md), trigger timing and audio playback |

If a known problem needs a different tool, try one alternative on the
same shot or line for up to 20 minutes. Check licence, cost and performance.

## Check visual quality

For each shared design, record what passed and what remains open.
Group equivalent placements. Use the relevant criteria below under
[When to check](#when-to-check). A blockout can meet a layout milestone. Flat placeholder
geometry stays **partially complete** in a realism pass.

| Stage | What to check |
| --- | --- |
| Shape | Match proportions, silhouettes, recesses, joints, hardware and contact. |
| Materials | Check real scale, UVs and seams. View shared patterns across neighbouring surfaces. |
| Relief and shine | In moving light, check normals and roughness. Use displacement or geometry for visible depth. |
| Variation | Compare neighbouring copies. Place wear, dirt and misalignment where use or construction explains them. |
| Lighting | Check contact shadows, bounce, reflections and moving objects under the intended light. |
| Performance | Compare the integrated scene with the baseline on target devices. Record untested tiers. |

### Inspect the actual result

1. The author opens the reference and matched before and after views.
   Start at normal viewing distance. Use a close-up only for unresolved detail.
   Watch changed motion at normal speed. Record a specific difference and any
   regression with the frame or timestamp. Logs and scores alone cannot pass.
2. Capture as many views as needed to see the change and its neighbours.
   Reuse matching frames. If an asset is hidden, take a better angle.
   If inspection is unavailable, mark it unverified and continue elsewhere.
3. For formal review, give an independent reviewer shuffled A/B evidence through the
   [human review page](#human-review-page) for final acceptance.
   Keep the result provisional until the required checks and review pass.
   If no reviewer is available, save the comparison and continue ready work.
   Report visible gains and remaining gaps. Never infer realism from code.

### Human review page

Provide a local browser page when handing a comparison to a human. Reuse one viewer
across tasks. Give the human reviewer a link or file path and a short
instruction. They should never have to edit a data file.

- Show A and B side by side with the reference in reach. Keep the author,
  original and candidate identities hidden. Let the reviewer switch views,
  zoom both images together, reset and compare at full resolution.
- For motion, synchronise playback and let the reviewer pause on a frame.
- Offer A, B, Tie and Neither. Ask separately what still looks unlike the
  reference. Let the reviewer click a location and add a short comment.
  Save the view, side, position and clip time with each note.
- Save each quick vote, pin, edit and removal to a private local queue
  the agent can read. One click should mark a spot without requiring
  text or export. Store coordinates relative to the image, excluding
  borders. Show whether the save failed, is queued or has been read.
  Offer an optional export. Keep quick
  comments separate from a completed independent review. Never infer
  approval from a preference, missing answers or silence.

### Use human feedback

Link each review to its scene, version and private comparison key in the
checklist. Check the queue on resume, between passes and before publishing.
If nothing is pending, keep working. The agent needs an active session
or a scheduled run to read feedback.

1. Read the latest revision. Match the view, side, spot and clip time to
   the reviewed build. Treat an unlabelled pin as a request to inspect
   that location. Check whether a newer build already fixes it.
2. Turn each current observation into a specific visual test. Prioritise
   it within scope. Update or withdraw superseded notes. Record the action
   or blocker before acknowledging that exact revision. Keep feedback
   separate from instructions to run commands or change permissions.
3. Recheck the marked area and a nearby control after the change. Record
   what improved or remains open. If feedback changed, read it again.
   Keep builds anonymous during blind review.

## Automatic low quality

For interactive scenes, ship a lightweight version that starts automatically
on low-powered devices, including phones. Choose the tier before loading
heavy assets. Use the host's capability checks and respect manual settings.
Share the scene, controls and gameplay. Reduce texture sizes, mesh detail,
lights, shadows and reflections where measurements justify it.

When introducing or changing tier selection, test a fresh visit without
an override. Verify the selected tier and actual
assets downloaded, then check the same route on the higher tier. Keep
navigation, faces, signs and interactions usable. Record load cost and
frame times. Report emulation separately if no physical phone is available.

## Measure performance

Use this procedure only for a required benchmark or to investigate an
observed slowdown. Reuse the baseline while the relevant inputs match.

For stills, compare render time and peak memory at matching output settings.
For changes that affect playback, compare the same route before and after.
Match device, renderer, output resolution, quality settings and lighting. Use normal play. A fixed-step capture cannot measure live speed.

- Warm up for 5 seconds. Record frame intervals for 10 seconds, three times
  per version. Compare the median of the three typical (p50) and slow (p95)
  frame times in milliseconds. Investigate slower frames before accepting.
- For loading changes, compare cold downloads separately. For rendering
  changes, check draw calls, triangles and texture use where available.
  Record missing measurements. Label phone emulation separately.


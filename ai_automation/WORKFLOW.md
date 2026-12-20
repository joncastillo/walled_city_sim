# Run a scene from research to play

Use this file to build or resume a scene. Starting from scratch with
an incomplete brief? Run [SETUP.md](SETUP.md) first, then return here.
For an existing scene, read its brief and resume without another interview.
Choose one visible problem, fix it and check it in play. Use the
[task table](#choose-a-starting-point) to find the guide you need.

For repeating walls, ground and tiles, write or reuse a texture generator.
Compare one surface with the reference at the same scale and lighting.
Fix the biggest visible difference and compare again. Keep refining until
it matches up close and at walking distance. If progress stalls, keep the
best version and record what still differs. Use the project's painting
tool for distinctive details the generator cannot reproduce. A painted
poster, for example, can have procedurally torn edges.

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
- Share one test browser at a time across agents. Close it when the check
  or capture finishes. For a load check, report pass or the error in text.
- For visual edits, open saved before and after shots side by side in an
  image viewer. Match the camera and lighting. Crop at full resolution
  only when a detail is hard to see.
- When layout, collision or placement changes affect passage or seams,
  [check the changed boundaries](subtasks/_workflow_room-layout.md#check-passage-and-boundaries)
  before declaring the area playable. If a route test changes, check its
  new expectation against the plan and test both passage and blockage.
  Compare nearby doors, windows and fixtures for accidental changes.
- One coordinator runs required integration and release checks on the
  combined result. Reuse valid results. Repeat only invalidated checks.
  Report skipped checks as untested. Never infer a pass or bypass a
  release requirement.

## Project settings

When bringing this workflow to another project, copy `AGENTS.md` and `ai_automation/` to its root.
Merge existing host instructions when present. Keep shared
methods here. Keep names, maps, asset paths, commands, review formats
and permissions in the host project. Never require the source repository.

1. Read the host project's instructions and `docs-project/scene-workflow.md` if
   present. Follow any project guides they link to for the current task.
2. Follow the link to the relevant scene brief. If there is no guide,
   inspect the project and use the request. For a new scene, check the
   place, scope, viewpoint and first test before choosing a layout.
3. During an editing run, create `docs-project/scene-workflow.md` when you have
   confirmed settings worth reusing. Keep it short. Link to existing
   instructions for scope, references, tools, checks and releases. Test
   commands before recording them as working.
4. On later runs, preserve hand-written guidance. Update only confirmed
   changes. Keep temporary tasks and results in the checklist. Never turn
   a one-off request into a default or carry permissions between projects.

> Follow ai_automation/WORKFLOW.md to create a forest clearing. Make the
> path from the bridge to the campfire easy to follow at dusk.

## Autonomous realism mode

Use this mode when asked to improve realism autonomously. Keep the project
scope, evidence rules, budget and release checks. Use the task list as an
inventory. Choose the next improvement from what you see in the scene.
Before picking an object, [look for missing scene content](subtasks/_workflow_scene-inventory.md).
Give unanswered questions to [research](subtasks/_workflow_reference-research.md).
Use existing findings first. Continue ready work while evidence is missing.
Add supported work even if nobody named the object. An empty queue
does not establish that the scene is complete.
This mode replaces the fixed task order, revision counts and independent
approval step below. Fixed benchmarks and explicitly requested blind
reviews keep their original rules.

For reconstructions, [match the target photograph](subtasks/_workflow_photo-matching.md)
by default. Use a style reference only for the features it supports.
For a realistic 3D scene, the scene owner starts a
[Blender reference pass](subtasks/_workflow_blender-reference.md) after checking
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
   owner follows the [object realism pass](subtasks/_workflow_object-and-material-pass.md#object-realism-pass)
   and tackles the weakest criterion until the target is met or the
   stopping rules apply. Commit, report scores and push the work branch
   at meaningful checkpoints. Keep below-target work provisional.

Stop a line of work after [five tries in a row without a gain](#count-the-tries)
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
- At 5 in a row without gain, mark the item stalled, restore the best version
  and move on. Being told to keep agents busy does not reopen it.
- Record every score with the project's score script, if it has one, so the
  count is kept in the record and not remembered. Do not edit the counts by hand.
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
   overall likeness. Lock the criteria, reference and camera for the pass.
2. Use the [0 to 5 scale](subtasks/_workflow_object-and-material-pass.md#record-the-comparison).
   Multiply the mean by 20. Compare before rounding. Missing required
   evidence leaves the result provisional. Never drop a weak criterion.
3. Judge the final playable view or requested deliverable. A blocked
   route, misplaced landmark or unsupported historical addition prevents
   acceptance at any score. For photo matches, apply the
   [overlay checks](subtasks/_workflow_photo-matching.md#judge-the-result).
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

## Choose and prepare the work

### Choose the work

1. Stay within the user's brief. Resume assigned work first, then look for
   unclaimed work. Check the ledger for placeholders and pending reviews.
2. Follow the brief's order in a standard run. In autonomous realism,
   choose the largest visible gap and reassess after each improvement.
   Finish existing scenes before expanding unless the brief says otherwise.
3. Skip paused or blocked items. Use [parallel work](#parallel-work) when
   requested. If nothing is ready, report the blocker. Ask for a brief
   only when the project and handoff give you no target.

### Check the setup

- Identify the scene, viewer or player, intended style and one test for
  success. For a still use a camera view, for a sequence use a time range,
  and for an interactive scene use a route or action.
- Check the project's engine, units, asset locations, target devices and
  available preview, test and build commands. Record these once in the
  checklist. Use the project's private review folder or an ignored local
  folder. Keep private inputs outside version control.
- For an empty project, choose the requested tools or an available
  compatible setup. Check for prior work before creating files.
  For a new game, include the [base features and progress page](subtasks/_setup_base-project.md).

### Parallel work

Use one session unless the user requests parallel work. With that request,
use up to four active workstreams in total unless the user sets another
limit. Count builders, writers, researchers, reviewers and any task the
coordinator takes on. Queue new work when all slots are in use.
Use fewer if tasks overlap, memory is tight or the shared budget is low.
If delegation is unavailable, continue in one session.

When parallel work is requested and evidence is missing, assign one of
the available slots to research. The researcher checks the queue at each
handoff and sends findings directly to the affected owners. In a solo run,
do the same work between tasks. Reuse the search log on restart.

Assign **one owner per object** by default. That owner handles references,
modelling, UVs, materials, behaviour, rendering and refinement through
the in-scene check. The coordinator owns layout and integration. Use a
specialist for shared work such as a shader, lighting, audio or a blind
review when it helps several objects or requires separate ownership.

For a campsite, a tent, stove and lantern can progress together while the
coordinator checks the terrain. Once the tent dimensions are agreed,
another owner can model the groundsheet. Check the fit together.
Wait for stable UVs before final wraps and settled fixtures before baking.

1. After assessment, list the objects in scope. The coordinator alone
   assigns claims. Record ID, owner, base commit, files, dependencies and
   pass test before starting a worker. A task is ready when unclaimed,
   its required inputs exist and its files are free. Share dimensions,
   pivots and sockets early. Block only steps that need missing inputs.
2. Give each writer a separate branch and worktree or equivalent isolated
   workspace. Assign one writer per shared file. Use separate output
   folders. Check that each worker can read its inputs and write its
   report. If workers cannot share a report folder, have each return its
   local path. The coordinator collects completed files.
3. Start ready tasks together. Queue heavy renders, generation and bakes
   one at a time per shared GPU. Keep CPU work moving. As each task
   finishes, assign the next ready object automatically. Resume unblocked
   work first, then choose the biggest visible gap within scope. Never
   widen a one-object brief. If an input changes, notify dependent owners
   and repeat only affected checks.
4. Each author inspects the result and returns the commit, evidence,
   progress entry and open issues. If the user asked to approve a merge,
   show the comparison and wait for their decision. Integrate one change
   at a time. When someone is using the preview, merge in a separate
   worktree. Build and open the affected scene there. Check the changed
   view or action and its boundaries before updating the preview.
   Run final checks on the combined scene.
   Only the coordinator publishes. For a blind review,
   choose someone who did not work on the change or see the answer key.
5. Share one time and usage budget. Pass stop requests to every worker.
   Before resuming, check outstanding assignments and commits so a new
   session never duplicates work already running.

## Start or resume

1. Check the worktree, active jobs, pause files and remaining budget.
2. Open the scene checklist and any new review feedback. Reuse earlier
   checks when the inputs still match. Keep the attempt counts.
3. Assess new or changed work below. If the list only covers props,
   check what is missing from the scene. Keep benchmarks separate.

### Initial assessment

1. Inspect the relevant code, assets, uncommitted edits, recent commits
   and progress notes. Check any branch or worktree named in the handoff.
   Preserve other contributors' edits. If their work is unavailable,
   record the blocker and continue with independent items.
2. Capture the existing view, clip or route, or reuse matching evidence.
   For a new scene, use the brief's starting view, scale and lighting.
   Test the [first route](subtasks/_setup_scene-brief.md) with the intended
   player and camera. Capture the first working draft. Compare each item
   with the brief and the [relevant guide](#choose-a-starting-point).
3. For scene work, [identify missing features](subtasks/_workflow_scene-inventory.md)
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

Create or update the checklist with each item's owner, status, commit
or local changes, evidence, known attempts and next action. Keep private
files local. Update the checklist after each check and before handing off.

Start the first ready task with a concrete test, such as "The path remains
visible from the bridge at dusk." If everything passes, skip generation.

## Choose a starting point

Use only checks that apply to the medium and style.
A room includes its objects and lighting.

| Request | Start here |
| --- | --- |
| Decide what belongs in a scene | [Scene inventory](subtasks/_workflow_scene-inventory.md) |
| Check building and shop footprints | [Plan tracing](subtasks/_workflow_plan-tracing.md) |
| Reconstruct a photographed view | [Photo matching](subtasks/_workflow_photo-matching.md) |
| Find missing evidence | [Research](subtasks/_workflow_reference-research.md) |
| Prepare annotated crops and descriptions | [Visual extraction](subtasks/_workflow_visual-extraction.md) |
| Report how much of a photo was used | [Reference coverage](subtasks/_workflow_reference-coverage.md) |
| Create, refine or edit any scene | [Layout and dependencies](subtasks/_workflow_room-layout.md) |
| Match a realistic 3D scene in the final viewer | [Blender reference pass](subtasks/_workflow_blender-reference.md) |
| Make or improve an item, character or group of assets | [Shape and materials](subtasks/_workflow_object-and-material-pass.md) |
| Make a repeating wall, floor or tile | [Choose a surface method](subtasks/_workflow_object-and-material-pass.md#fix-the-first-visible-problem) |
| Change a street, water effect or light | [Environments](subtasks/_workflow_environments-and-lighting.md) or [lighting](subtasks/_workflow_environments-and-lighting.md#lighting) |
| Create or change a character action | [Generate movement](subtasks/_workflow_character-motion-generation.md) |
| Add a sound effect, dialogue or narration | [Scene audio](subtasks/_workflow_audio.md) |
| Judge an anonymous comparison | [Blind review](subtasks/_workflow_blind-review.md) |
| Review motion or dialogue | [Movement review](subtasks/_workflow_character-motion-review.md), trigger timing and audio playback |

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

## When to stop

For [autonomous realism](#autonomous-realism-mode), use its stopping rules
above. For a standard run, use the following limits.

- Start with the existing result. If it passes, keep it. Otherwise change
  one cause and compare the same view or line. Keep the best verified take.
- Keep fixed benchmark limits. Otherwise list distinct, visible defects
  during assessment, each with a stage and a pass test. Allow three
  revisions per listed defect, four for a movement action. A material
  fix does not spend the allowance for a separate lighting defect.
- Keep counts across restarts and handoffs. Renaming a defect, switching
  stages or changing seeds cannot reset it. Count one planned batch as
  one revision. Inspecting frames is not a revision. Record newly found
  unrelated work for the next run. Fix or revert regressions before merging.
- Stop that fix after [five tries in a row without a gain](#count-the-tries) or
  when no new approach is supported by evidence. Keep the best verified
  result, log the remaining fault and continue the list. Stop the run
  on a pause, budget limit or when nothing is ready.

## Finish and update progress

Use [When to check](#when-to-check) for the combined change. Reuse the
last matching view or clip. Include adjacent areas, saves or replay only
when affected. Keep a stable ID for each object or scene in the project checklist.
When creating or refining one, commit its entry with the change. Record
files, evidence, limits and status.
List queued artifacts, active work, blockers and completed results.
Update [Scoring](subtasks/_setup_base-project.md#progress-page) with the
latest result and public generation images. Publish only authorised major
milestones. Lead with a picture, comparison or diagram
and a short caption. Show the criterion, scorer and measured score with
its scale, or mark it unscored. Keep private evidence local.

Commit each finished step. Where authorized, push the working branch after
each meaningful step and before handoff. Verify the remote commit. The
coordinator deploys accepted changes when permitted by the project release
guide. Record the last pushed and live commits separately. If blocked,
preserve the work, explain why and continue independent tasks. Retry only
when the cause changes. Never force-push or bypass failed checks.

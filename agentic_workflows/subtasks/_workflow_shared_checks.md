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
  [check the changed boundaries](_workflow_shared_room-layout.md#check-passage-and-boundaries)
  before declaring the area playable. If a route test changes, check its
  new expectation against the plan and test both passage and blockage.
  Compare nearby doors, windows and fixtures for accidental changes.
- One coordinator runs required integration and release checks on the
  combined result. Reuse valid results. Repeat only invalidated checks.
  Report skipped checks as untested. Never infer a pass or bypass a
  release requirement.

### How to use the grading tables

Read the final table in the relevant subtask. Apply only the rows that
affect the requested change. Record the evidence and verdict in the
scene database. Mark a required check with missing evidence as pending.
Use the stage's Checker table for the independent review.

The tables describe what to inspect. Use the [workflow ratings](_workflow_shared_ratings.md)
or the criteria in the claim for numerical grades. Save every score
from 0 to 100 with its attempt, including ties and rejected results.
Keep counts, distances and timings in their original units.

## Project settings

Check the [shared code guide](../../docs/shared-code.md) for an existing
tool or module before creating one.

Put reusable tools in `tools/` and reusable engine code in `engine/`.
Use `project/tools/` and `project/engine/` for code that depends on this
project's scenes, assets, data layout or release commands. Project code
can import shared code. Keep shared code independent of the project.

Keep scene names, asset paths, commands, review rules and permissions in
the host project. For a new repository, use the
[porting guide](../../docs/PORTING_guide_for_creating_similar_projects.txt).

Read the project instructions and the brief linked from
[the project settings](../../project/docs/scene-workflow.md). If there is no brief, use the request
to establish the place, boundary, starting view and first test. Save
confirmed settings in the project guide and check commands before listing
them. Keep assignments in the scene database and permissions specific to
the run.

## Visual refinement

Stay within the requested scope. Check the [scene inventory](_workflow_shared_scene-inventory.md)
and send evidence gaps to [research](_workflow_research_references.md).
Match the [target photograph](_workflow_shared_photo-matching.md). Reuse the
[Blender comparison](_workflow_shared_blender-reference.md) after layout.
Use style references only for features they support.

1. **Look.** Open the strongest relevant references and the current render.
   Check [new human feedback](#use-human-feedback) before choosing a fix.
   Follow the normal route first. Choose a repeatable view and a nearby
   control view. Keep a baseline and the best working version.
2. **Diagnose.** Use the checker findings to identify the main defect,
   where it appears and what would count as a fix. Prioritise broken
   routes and unsupported layout before decoration. Set the
   [quality target](#quality-target) and reuse the baseline checker grade when current.
3. **Change and render.** Make one testable change. If the offline render
   already matches the source, fix the difference in the final viewer.
   Submit the matched render and commit. Keep scale and lighting fixed.
   For a lighting edit, hold the camera and materials fixed.
4. **Checker review.** The checker compares the render with the reference
   once and records the grade and most important remaining defect.
   Keep a visible gain only if it survives normal use without regression.
   Otherwise undo only your own unsuccessful edit.
5. **Repeat.** Use the checker feedback for the next change. An object
   owner follows the [object realism pass](_workflow_refine_object-and-material-pass.md#object-realism-pass)
   and tackles the weakest criterion. Record unresolved defects.
   Follow the [checker limits](#count-the-tries) and [run rules](_workflow_shared_run.md).
   Skip self-grading. Keep acceptance separate from scores.

### Count the tries

The first independent score sets the baseline. Start the counter at zero.

- A new best score resets the counter to zero.
- A tie or a lower score adds one. Keep the best version.
- When the count reaches `stall_limit`, mark the cutout as processed.
  Restore the best render and its commit. Keep the count across restarts.

The default is three consecutive attempts without improvement. Kowloon
contributors can choose up to ten before starting a run.

Only when a target is explicitly enabled, use the [diagnose task](_workflow_refine_escalation.md)
to test a different evidence-backed approach. Keep the original streak.

Never count a maker estimate, a pending review or a generation error.
A separate retry cap, blocker or budget stop leaves unfinished work open.
Reaching the quality target alone does not finish a cutout. Finishing
a cutout does not certify object quality or independent acceptance.

### Quality target

Aim for photographic realism at play distance and close up. Record each score
from 0 to 100. Use the streak above to finish refinement. Keep fixed benchmarks and formal reviews
on their own rules.

See the [rating tables by workflow](_workflow_shared_ratings.md). Report the
overall rating as a whole number out of 100.

1. Choose the specialist criteria before editing. For a whole scene,
   use placement, proportions, construction, materials, color, scene
   consistency, lighting and overall likeness. Apply the project's exclusions before scoring. Lock
   the criteria, reference and camera for the pass.
2. Use the [0 to 100 scale](_workflow_refine_object-and-material-pass.md#record-the-comparison).
   Take the arithmetic mean. Compare before rounding. Missing required
   evidence leaves the result provisional. Never drop a weak criterion.
3. Judge the final playable view or requested deliverable. A blocked
   route, misplaced landmark or unsupported historical addition prevents
   acceptance at any score. For photo matches, apply the
   [overlay checks](_workflow_shared_photo-matching.md#judge-the-result).
   Use a clip for movement. A texture score alone cannot clear an object
   or scene.
4. Record the scorer, before and best scores, visible reasons and next
   defect. Follow the cutout stopping rule even above target. If blocked,
   save the best version and name the evidence needed to resume.

The maker submits the placed render and commit
from the matched camera. A separate checker scores it without seeing
prior scores. Keep isolated studies provisional. If no checker is
available, leave it pending. Carry attempt counts across handoffs.
The coordinator checks the combined result before release. Research
owners report source quality, uncertainty and coverage separately.

### Initial assessment

1. Inspect the relevant code, assets, uncommitted edits, recent commits
   and progress notes. Check any branch or worktree named in the handoff.
   Preserve other contributors' edits. If their work is unavailable,
   record the blocker and continue with independent items.
2. Capture the existing view, clip or route, or reuse matching evidence.
   For a new scene, use the brief's starting view, scale and lighting.
   Test the [first route](_workflow_setup_scene-brief.md) with the intended
   player and camera. Capture the first working draft. Compare each item
   with the brief and the [relevant guide](#choose-a-starting-point).
3. For scene work, [identify missing features](_workflow_shared_scene-inventory.md)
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

Create or update the scene database with each item's owner, status, commit
or local changes, evidence, known attempts and next action. Keep private
files local. Update the scene database after each check and before handing off.

Start the first ready task with a concrete test, such as "The path remains
visible from the bridge at dusk." If everything passes, skip generation.

## Choose a starting point

Use only checks that apply to the medium and style.
A room includes its objects and lighting.

| Request | Start here |
| --- | --- |
| Decide what belongs in a scene | [Scene inventory](_workflow_shared_scene-inventory.md) |
| Check building and shop footprints | [Plan tracing](_workflow_layout_plan-tracing.md) |
| Reconstruct a photographed view | [Photo matching](_workflow_shared_photo-matching.md) |
| Find missing evidence | [Research](_workflow_research_references.md) |
| Prepare annotated crops and descriptions | [Visual extraction](_workflow_cutouts_visual-extraction.md) |
| Report how much of a photo was used | [Reference coverage](_workflow_cutouts_reference-coverage.md) |
| Create, refine or edit any scene | [Layout and dependencies](_workflow_shared_room-layout.md) |
| Match a realistic 3D scene in the final viewer | [Blender reference pass](_workflow_shared_blender-reference.md) |
| Make or improve an item, character or group of assets | [Shape and materials](_workflow_refine_object-and-material-pass.md) |
| Make a repeating wall, floor or tile | [Choose a surface method](_workflow_refine_object-and-material-pass.md#fix-the-first-visible-problem) |
| Change a street, water effect or light | [Environments](_workflow_lighting_environments.md) or [lighting](_workflow_lighting_environments.md#lighting) |
| Create or change a character action | [Generate movement](_workflow_motion_generation.md) |
| Add a sound effect, dialogue or narration | [Scene audio](_workflow_audio_scene-audio.md) |
| Judge an anonymous comparison | [Blind review](_workflow_shared_blind-review.md) |
| Review motion or dialogue | [Movement review](_workflow_motion_review.md), trigger timing and audio playback |

If a known problem needs a different tool, try one alternative on the
same shot or line for up to 20 minutes. Check licence, cost and performance.

## Check visual quality

For each shared design, record what passed and what remains open.
Group equivalent placements. Use the relevant criteria below under
[When to check](#when-to-check). A blockout can meet a layout milestone. Flat placeholder
geometry stays **partially complete** in a realism pass.

Check shape first, then texture and relief, then resolution.
Judge all three close up. More pixels cannot fix a flat or faceted object.

| Stage | What to check |
| --- | --- |
| Shape | Match proportions, silhouettes, recesses, joints, hardware and contact. Soften edges, round rims, close tube ends and join legs to what they hold. Cloth hangs and folds like cloth. |
| Materials | Check real scale, UVs and seams. View shared patterns across neighbouring surfaces. |
| Relief and shine | In moving light, check normals and roughness. Use displacement or geometry for visible depth. |
| Variation | Compare neighbouring copies. Place wear, dirt and misalignment where use or construction explains them. |
| Lighting | Check contact shadows, bounce, reflections and moving objects under the intended light. |
| Performance | Compare the integrated scene with the baseline on target devices. Record untested tiers. |

### Inspect the actual result

1. The author opens the reference and matched before and after views.
   Check at normal viewing distance and close up. A mid-range view alone
   hides flat surfaces, sharp edges and small textures.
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

Link each review to its scene, version and private comparison key in
the scene database. Check the queue on resume, between passes and before publishing.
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

## Physical fit

Before detailed object renders, walk every scene in scope in hierarchy order.
Compare the street, interior and roof against one plan. Check that windows,
stairs and doors line up, and remove stale collision shapes with deleted parts.
Inspect wide and side views. Fix collisions, floating props, awkward character
poses or placement, misaligned walls and unintended holes. Inspect both sides
of openings. Preserve documented passages, damage and uneven construction.
Retake the same views after fixes. Record each scene as checked or blocked.
Hold affected renders and bakes until it passes. Recheck changed scenes.

Check each room for these faults from several angles:

- A wall item overlaps a window, a door, a door swing or another item.
- An item is hidden behind furniture, or appears twice by mistake.
- A door leaf has no frame or hinges, or stands where no door could.
- A light has no visible fitting.
- Something rests on a support that changed. Recheck its contact. Build
  a draped cloth and its support from the same path.

Inspect each object alongside its neighbours.

Check the merged scene in metres. Record upright floor-to-crown heights
against the agreed scale and a measured doorway or counter. Compare the
cast together. Adjust stance and reach before changing body scale.

Inspect a side view through the full action. Keep feet grounded, hands
on targets and torso, clothes and knees clear of furniture. Walk the route.
Compare each fixture and light source in world space after placement on
desktop and phone. Document intentional fill lights. Check the baked result.
Save measurements and view IDs. Reopen mismatches before approval.

# Run a scene from research to play

> Follow ai_automation/workflow.md for the provisions shop. Check Mei's
> route from the entrance to the shelf and back. Improve the bottle handoff.

Name the place, action and finish line. Follow [AGENTS.md](../AGENTS.md),
the [plan](../docs/plan.md) and [usage limits](../docs/usage.md).
Use one session unless the user asks for parallel work. With a team,
give each agent one task, its inputs, the files it owns and a check.
One person owns each shared file. Take turns on the GPU.

## Start or resume

1. Check the branch, working tree, pause markers and remaining budget.
   Keep the retired queue off. Stop a paused run without clearing its marker.
2. Save a short checklist in `.local/reviews/<scene>/plan.md`. List the
   requested tasks, owner, status, best commit, evidence and next action.
   Update it before a handoff and after each check. Keep private files local.
3. On restart, read the checklist and existing attempt folders first.
   Check the branch, commits and files. Resume the first ready task.
   If evidence exists without a verdict, review it before making another
   take. Recheck only work affected by changed inputs.
4. Capture the starting route. Choose a visible or audible problem and a
   test, such as "Mei grips the bottle before Keung lets go." Record the
   target device and frame time. Use [benchmarks](../docs/textures/common.md)
   for specific comparisons and dated Kowloon references for local details.

## Do only the steps the request needs

| Step | What to check |
| --- | --- |
| Tools | If a known problem needs a new tool, compare one alternative on the same shot or line. Spend up to 20 minutes. Check cost, licence and performance. Keep the current method unless the alternative wins in play. |
| Room and objects | Follow [room.md](room.md) once for layout, objects, textures and lighting. For one asset, go straight to [assets.md](assets.md). Check scale, clearance and contact before painting. |
| People | Check [faces and clothing](assets/living.md#people), posture and reach with the actual furniture. |
| Action and audio | Test [triggers](../game/stories/README.md), [movement](movement.md) and [sound](../docs/create-audio.md) together. Check lip timing, interruption, replay, subtitles and silent play. |
| Integration | Walk the route with the story on and off. Check adjacent rooms, save and reload, final lighting and frame time against the baseline. |

## When to stop

- Start with the existing result. If it passes, keep it. Otherwise change
  one cause and compare the same view or line. Keep the best verified take.
- Allow three candidate revisions per task, four for a movement action,
  and two whole-scene reviews including the first. Count previous attempts
  after a restart. A new seed, folder, agent or defect does not reset the
  task limit. Count a batch of generated alternatives as one revision.
- Stop sooner after two attempts without improvement, a repeated approach
  with no new evidence, a pause or the spending limit. For a missing tool,
  reference or independent reviewer, record the blocker once. Continue
  independent tasks. End the run when nothing is ready.
- Ask an independent reviewer to compare shuffled A and B evidence. Watch
  motion at normal speed and listen to the mix. Record the fault, timestamp,
  owner and verdict. Keep unreviewed results provisional. Never accept a
  regression to meet a deadline. Report remaining faults at the limit.

## Finish and update progress

Every contributor follows the [progress instructions](../docs/progress/README.md#update-the-progress-page).
Write one public note per meaningful result. Include what changed, how it
was checked and anything still open. A reviewer updates the verdict through
the note's owner. Keep raw reports, costs and private evidence local.

The integrating agent checks that all notes survived the merge. Run
`npm run check:seams`, `npm run capture` for visual changes, `npm run report`
and `npm run build`. Open `/progress/` and verify the notes and views.
Report the commit, evidence, verdict and untested devices. Only publish
when requested, following the [release guide](../docs/releases.md).

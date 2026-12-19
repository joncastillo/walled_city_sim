# Run a scene from research to play

Start here. This is the only entry point. The guides in `subtasks/` cover
individual steps. When asked to run this workflow, do the work in this
session. Read only the guides you need.

> Follow ai_automation/WORKFLOW.md to create a forest clearing. Make the
> path from the bridge to the campfire easy to follow at dusk.

## Set up the project

For a new project, copy this folder once. No other repository is required.
Follow the host project's instructions. In Kowloon, also follow the
instructions in `subtasks/kowloon.md`. Other projects can omit that file.

### Choose the work

1. If the user named a scene or task, stay within that scope.
2. Otherwise resume ready work assigned to this session in the current
   project brief. If there is none, take the first unclaimed, ready item
   in the brief's priority order. Check the project guide for defaults.
3. Record the open items in scope at the start. Assess each before editing.
   Finish one at a time and continue through that list within the run
   limits. Skip claimed, paused or blocked work. Do not start another pass.
4. If the list is exhausted, report results and blockers. Ask for a brief
   only if no project instructions or handoff establish a target.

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

Use one session unless the user asks for parallel work. With a team,
give each agent one task, its inputs, the files it owns and a check.
One person owns each shared file. Take turns on the GPU.

### Run agents to save tokens

When the user asks for fresh sessions or agents, this overrides the
"parallel agents only when requested" line in AGENTS.md. Start one agent
per remaining slice, one at a time, so they never edit the same files.

- Give each agent a self-contained prompt: the slice, the files to read,
  the rules that matter, the capture cap and whether it may deploy. It does
  not see the parent conversation.
- Cap captures at one or two per slice. Read an image only when a decision
  depends on it. A screenshot costs far more than a log line.
- Tell the agent to read only the guides it needs, to skip `WORKFLOW.md`
  sections that do not apply, and to resume from the checklist rather than
  re-reading old reports.
- Ask for a short final report: commit, evidence paths, verdict, open
  issues. The parent does not need the agent's working notes.
- The parent starts the next agent only after the previous commit lands, and
  does the deploy itself. Agents do not deploy unless told to.
- Use a cheaper model for mechanical work such as docs, queue rows and
  progress notes. Keep the stronger model for judging images.
- A long-running loop re-sends its whole context each tick. Prefer a new
  agent per slice over one loop that grows for hours.

## Start or resume

1. Check existing files, version control if available, active jobs, pauses
   and budget. Keep benchmarks separate from production.
2. Look for the scene checklist (`plan.md`) and earlier attempts first.
   On a matching restart, skip the initial assessment and resume the first
   ready task. Review pending evidence before making another take. Recheck
   only items affected by changed inputs.
3. For a first run, a handoff or work missing from the checklist, assess
   the affected items below. Keep other entries and prior attempt counts.

### Initial assessment

1. Inspect the relevant code, assets, uncommitted edits, recent commits
   and progress notes. Check any branch or worktree named in the handoff.
   Preserve other contributors' edits. If their work is unavailable,
   record the blocker and continue with independent items.
2. Capture the existing view, clip or route, or reuse matching evidence.
   If creation is requested and the scene is missing, set up a camera,
   scale reference and basic lighting. Capture the first working draft. Compare each item
   with the brief and the [relevant guide](#choose-a-starting-point).
3. Classify each item before editing or generating anything. A progress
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
Work through the requested scope once. A room includes its objects and lighting.

| Request | Start here |
| --- | --- |
| Create, refine or edit any scene | [Layout and dependencies](subtasks/room-layout.md) |
| Make or improve an item, character or group of assets | [Shape and materials](subtasks/object-and-material-pass.md) |
| Change a street, water effect or light | [Environments](subtasks/environments-and-lighting.md) or [lighting](subtasks/environments-and-lighting.md#lighting) |
| Change an action or line | [Movement](subtasks/character-motion-review.md), trigger timing and audio playback |

If a known problem needs a different tool, try one alternative on the
same shot or line for up to 20 minutes. Check licence, cost and performance.

## Measure performance

For stills, compare render time and peak memory at matching output settings.
For changes that affect playback, compare the same route before and after.
Match device, browser, canvas pixel dimensions, active quality tier and
lighting. Use normal play. A fixed-step capture cannot measure live speed.

- Warm up for 5 seconds. Record frame intervals for 10 seconds, three times
  per version. Compare the median of the three typical (p50) and slow (p95)
  frame times in milliseconds. Investigate slower frames before accepting.
- For loading changes, compare cold downloads separately. For rendering
  changes, check draw calls, triangles and texture use where available.
  Record missing measurements. Label phone emulation separately.

## When to stop

- Start with the existing result. If it passes, keep it. Otherwise change
  one cause and compare the same view or line. Keep the best verified take.
- For a fixed benchmark follow its specified count. Otherwise allow
  three candidate revisions per task, four for a movement action,
  and two whole-scene reviews including the first. Count previous attempts
  after a restart. A new seed, folder, agent or defect does not reset the
  task limit. Count one planned batch as one revision. A later batch counts again.
- Stop sooner after two attempts without improvement, a repeated approach
  with no new evidence, a pause or the spending limit. For a missing tool,
  reference or independent reviewer, record the blocker once. Continue
  independent tasks. End the run when nothing is ready.
- Ask an independent reviewer to compare shuffled A and B evidence. Watch
  motion at normal speed and listen to the mix. Record the fault, timestamp,
  owner and verdict. Keep unreviewed results provisional. Never accept a
  regression to meet a deadline. Report remaining faults at the limit.

## Finish and update progress

Check the final result in its intended viewer. Compare the same view,
clip or route with the baseline. For interactive scenes, test entry, exit,
adjacent areas and any affected save, replay or optional story paths.

Run the project's applicable checks once for the combined changes. If
there is no test suite, record what you inspected manually and what remains
untested. Each contributor updates the project progress log or the scene
checklist with the change, evidence and open issues. Keep private material
out of public notes. Publish only when requested.

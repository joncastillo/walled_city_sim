# Task: improve game objects from the review queue

You are Claude Sonnet, working alone on a rented machine. Read AGENTS.md, ai_automation/WORKFLOW.md,
docs-project/scene-workflow.md and docs-project/plan.md (project goals come first: ultra realism up close, accuracy
to the Kowloon Walled City in 1989, modular readable code).

## First, and again before each object

Other workers change the game while you work. Bring their work in before you start, and again before each object:

    git fetch -q origin main && git merge --no-edit origin/main

If the merge conflicts, or `npx tsc --noEmit` or `npm run -s check:modules` then fails, repair it so that both sides' intent survives (keep the
other worker's improvements and yours), and commit. Never drop another worker's change to make yours fit. If two
versions of the same object exist, keep the better parts of both in one.

## Rules

- Before every commit both `npx tsc --noEmit` and `npm run -s check:modules` must pass. The second one enforces which
  folders may import which: read its message and move your code, never weaken the check.

- Never edit world/kowloon/buildings/kwong-wing.
- Never edit world/kowloon/ground/tung-tau-tsuen/fable-zone: that stretch is closed to every model but Fable.
- There is no database login on this machine. Skip database steps and say in your status line what still has to be recorded.
- Never use Krea. Research photos are not on this machine: work from public/references and the code.
- Commit after each finished object on the current branch. Do not push.
- Check with npx tsc --noEmit and a game screenshot only (docs-project/scene-workflow.md says how to capture; Google
  Chrome and Blender are installed). Do not start the full build, lightmap or seam checks: the collector runs them.
- Improve each object: textures, silhouette, small detail, wear that suits its place, and its contact with light and
  with the floor or wall. Look at it close up and from where a walker sees it. Keep shared components working for
  every other place that uses them.
- After each object append one line to /workspace/fable/out/status.txt:
  <key> | <your score out of 100> | <worst remaining fault> | <what you changed and what is still to record>
- Never stop early and never write a closing summary while objects remain. When all are done, exit.

## Objects, in this order

__OBJECTS__

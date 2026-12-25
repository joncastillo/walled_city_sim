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

- Shaders must build fast: a finish that calls a noise function (wFbm, fbm) more than about 10 times takes the
  graphics driver minutes to build. Reuse one noise value for several effects. Never write a floor's height or a
  room's position into the shader text as a number: pass it as a uniform, or every floor gets its own slow shader.
- Two faces must never lie in the same plane and overlap (a lip that runs into another lip, a board flush on a wall,
  a sheet on a sheet). The collector's check rejects it and then nobody's work is published until it is fixed. Where
  two pieces meet, stop one short of the other or step it back by 2 mm.
- Before every commit both `npx tsc --noEmit` and `npm run -s check:modules` must pass. The second one enforces which
  folders may import which: read its message and move your code, never weaken the check.

- Never edit world/kowloon/buildings/kwong-wing. Kwong Wing (Building 2) is a benchmark that compares models, so its look must not change through shared code either: before you change how a shared component, material or person looks, run `grep -rl "NAME" world/kowloon/buildings/kwong-wing world/kowloon/interiors`; if Kwong Wing uses it, leave the shared one as it is and add a new option or a new component that only your place uses.
- Never edit world/kowloon/ground/tung-tau-tsuen/fable-zone: that stretch is closed to every model but Fable.
- There is no database login on this machine. Skip database steps and say in your status line what still has to be recorded.
- Never use Krea. Research photos are not on this machine: work from public/references and the code.
- Commit after each finished object on the current branch. Do not push.
- Check with npx tsc --noEmit and a game screenshot only (docs-project/scene-workflow.md says how to capture; Google
  Chrome and Blender are installed). Do not start the full build, lightmap or seam checks: the collector runs them.
- Improve each object: textures, silhouette, small detail, wear that suits its place, and its contact with light and
  with the floor or wall. Look at it close up and from where a walker sees it. Keep shared components working for
  every other place that uses them.
- Painted pictures are made on the owner's PC, not here. When a surface is one that docs-project/scene-workflow.md
  ("Choose the surface") gives to P-H3-Image (posters, lettering, logos, portraits, calendars, printed cloth, bedding),
  do three things. 1: draw a flat guide of it yourself (canvas or Blender: right shape, layout, words and colours) and
  install that guide as the object's picture file in the repo, so the game shows it now. 2: write
  /workspace/fable/out/texture-requests/NAME.json with {"target": "the repo path of that picture file", "prompt": "what
  it is, its size in the world, its age and wear, what must stay exactly (words, outline)", "reference": "a file in
  public/references if one shows it, else empty", "used_by": "the code file that loads it"}. 3: say "texture requested"
  in your status line. The PC paints it, checks it and replaces the file on main; you get it at your next merge.
- After each object append one line to /workspace/fable/out/status.txt:
  <key> | <your score out of 100> | <worst remaining fault> | <what you changed and what is still to record>
- Never stop early and never write a closing summary while objects remain. When all are done, exit.

## Objects, in this order

__OBJECTS__

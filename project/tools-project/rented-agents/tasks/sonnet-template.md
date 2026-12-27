# Task: improve game objects from the review queue

You are Claude Sonnet, working alone on a rented machine. Read AGENTS.md, agentic_workflows/WORKFLOW.md,
project/docs-project/scene-workflow.md and project/docs-project/plan.md (project goals come first: ultra realism up close, accuracy
to the Kowloon Walled City in 1989, modular readable code).

## First, and again before each object

Other workers change the game while you work. Bring their work in before you start, and again before each object:

    git fetch -q origin main && git merge --no-edit origin/main

If the merge conflicts, or `npx tsc --noEmit` or `npm run -s check:modules` then fails, repair it so that both sides' intent survives (keep the
other worker's improvements and yours), and commit. Never drop another worker's change to make yours fit. If two
versions of the same object exist, keep the better parts of both in one.

## Rules

- A task about a person's face, head or body follows agentic_workflows/06_WORKFLOW_CHARACTERS.md and project/docs-project/textures/faces.md. Read both before you start it.

- Surfaces may mix see-through and solid parts where the real thing does: fabrics above all (silk and satin with their sheen, lace, netting, gauze, open knits, a thin shirt against the light), also dirty glass, wire mesh, torn paper and plastic sheet. Use a cut-out for holes and blend only where the real material is truly translucent. Never write `await` at the top level of a file (outside a function): the release build refuses it. Start loading a model when the file is read, keep the promise, and let the maker fill its group when the model is in (see project/components/vehicles/minibus/index.ts). Shaders must build fast: a finish that calls a noise function (wFbm, fbm) more than about 10 times takes the
  graphics driver minutes to build. Reuse one noise value for several effects. Never write a floor's height or a
  room's position into the shader text as a number: pass it as a uniform, or every floor gets its own slow shader.
- Two faces must never lie in the same plane and overlap (a lip that runs into another lip, a board flush on a wall,
  a sheet on a sheet). The collector's check rejects it and then nobody's work is published until it is fixed. Where
  two pieces meet, stop one short of the other or step it back by 2 mm.
- Before every commit both `npx tsc --noEmit` and `npm run -s check:modules` must pass. The second one enforces which
  folders may import which: read its message and move your code, never weaken the check.

- Never edit project/world/kowloon/buildings/kwong-wing.- Never edit project/world/kowloon/ground/tung-tau-tsuen/fable-zone: that stretch is closed to every model but Fable.
- There is no database login on this machine. Skip database steps and say in your status line what still has to be recorded.
- Never use Krea here (it paints only new faces, on the owner's PC). Research photos are not on this machine: work from project/public/references and the code.
- Commit after each finished object on the current branch. Do not push.
- Check with npx tsc --noEmit and a game screenshot only (project/docs-project/scene-workflow.md says how to capture; Google
  Chrome and Blender are installed). Do not start the full build, lightmap or seam checks: the collector runs them.
- Improve each object: textures, silhouette, small detail, wear that suits its place, and its contact with light and
  with the floor or wall. Look at it close up and from where a walker sees it. Keep shared components working for
  every other place that uses them.
- Painted pictures are made on the owner's PC, not here. When a surface is one that project/docs-project/scene-workflow.md
  ("Choose the surface") gives to P-H3-Image (posters, lettering, logos, portraits, calendars, printed cloth, bedding),
  do three things. 1: draw a flat guide of it yourself (canvas or Blender: right shape, layout, words and colours) and
  install that guide as the object's picture file in the repo, so the game shows it now. 2: write
  /workspace/fable/out/texture-requests/NAME.json with {"target": "the repo path of that picture file", "prompt": "what
  it is, its size in the world, its age and wear, what must stay exactly (words, outline)", "reference": "a file in
  project/public/references if one shows it, else empty", "used_by": "the code file that loads it"}. 3: say "texture requested"
  in your status line. The PC paints it, checks it and replaces the file on main; you get it at your next merge.
- After each object append one line to /workspace/fable/out/status.txt:
  <key> | <your score out of 100> | <worst remaining fault> | <what you changed and what is still to record>
  In a refine job end the line with ` | checked NN`: the score you gave, before you changed anything, to what the
  last try left. There is no pass mark: an object is refined until several tries in a row bring no gain, so never leave this out
  and never raise a score to look like gain.
- Never stop early and never write a closing summary while objects remain. When all are done, exit.

## Objects, in this order

__OBJECTS__

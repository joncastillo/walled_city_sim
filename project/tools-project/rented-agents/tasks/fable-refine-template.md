# Task: build objects for the Fable-only zone

You are Claude Fable, working alone on a rented machine. Read AGENTS.md, project/docs-project/fable-zone.md,
project/docs-project/plan.md (project goals) and project/world/kowloon/ground/tung-tau-tsuen/fable-zone/plan.ts first.
The place is Tung Tau Tsuen Road on the north edge of the Kowloon Walled City, Hong Kong, in 1989.

## Your objects, in this order

This is a refinement round. Every object below is already built and merged; its file is in fable-zone/objects/. Look at each one close up in the preview, find its worst faults (the last maker's own note is given), and fix them. Do not rebuild what is good.

__OBJECTS__

## First, and again before each object

Other workers change the game while you work. Bring their work in before you start, and again before each object:

    git fetch -q origin main && git merge --no-edit origin/main

If the merge conflicts, or `npx tsc --noEmit` or `npm run -s check:modules` then fails, repair it so that both sides' intent survives (keep the
other worker's improvements and yours), and commit. Never drop another worker's change to make yours fit. If two
versions of the same object exist, keep the better parts of both in one.

## Rules

- Surfaces may mix see-through and solid parts where the real thing does: fabrics above all (silk and satin with their sheen, lace, netting, gauze, open knits, a thin shirt against the light), also dirty glass, wire mesh, torn paper and plastic sheet. Use a cut-out for holes and blend only where the real material is truly translucent. Never write `await` at the top level of a file (outside a function): the release build refuses it. Start loading a model when the file is read, keep the promise, and let the maker fill its group when the model is in (see project/components/vehicles/minibus/index.ts). Shaders must build fast: a finish that calls a noise function (wFbm, fbm) more than about 10 times takes the
  graphics driver minutes to build. Reuse one noise value for several effects. Never write a floor's height or a
  room's position into the shader text as a number: pass it as a uniform, or every floor gets its own slow shader.
- Two faces must never lie in the same plane and overlap (a lip that runs into another lip, a board flush on a wall,
  a sheet on a sheet). The collector's check rejects it and then nobody's work is published until it is fixed. Where
  two pieces meet, stop one short of the other or step it back by 2 mm.
- Before every commit both `npx tsc --noEmit` and `npm run -s check:modules` must pass. The second one enforces which
  folders may import which: read its message and move your code, never weaken the check.

- Edit only your own object files and assets. Do not edit plan.ts, index.ts, banner.ts, preview.ts or anything outside
  fable-zone/. If a brief or position is wrong, say so in your status line instead.
- Goals, in order: ultra realism up close; accuracy to place and period; modular, readable code. Plain English comments.
- A lot has its west front corner at the origin, its front wall on z 0, the building going back 8 m to +z, 3.1 m wide.
  Ground floor about 3.2 m high, then 2.72 m a storey. Model the whole street front: shop, signs, every upper floor,
  the roof edge. Things may stand out to z -1.2; keep goods within z -1.0 at ground level so people can pass.
- Real depth: reveals, sills, cages, pipes, awnings and signs are geometry, not flat pictures. Every surface textured
  (painted in code on a canvas, or baked in Blender). Outside the Walled City things are newer, but this is the city's
  own north face: weathered render, rust, rain streaks, grime at the foot.
- Chinese lettering: traditional characters, brush style, font stack '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'.
  Invented names are fine; say in a comment that they are invented.
- Look at how the finished road was built for methods and quality: project/world/kowloon/ground/tung-tau-tsuen/shops/frontage.ts,
  project/world/kowloon/north-block/road-kerbside.ts, road-vehicles.ts, road-photo-fittings.ts, and the reference photographs in
  project/public/references (study-5.jpg is this road's facade in 1987; city4.jpg and study-0.jpg show the city's fabric).
- Keep it light enough for a game: under about 60,000 triangles and 12 materials a lot, share materials, use
  InstancedMesh for repeats, canvas textures no larger than 1024.
- Blender is installed (blender). Use it where it helps: modelling an awkward shape, baking a texture, or rendering a
  check view. Export small GLB or WebP into your assets folder if you load them.
- No faces of two parts on the same plane (z-fighting): offset or inset by a few millimetres.
- Never use Krea here (it paints only new faces, on the owner's PC). Never edit project/world/kowloon/buildings/kwong-wing. There is no scene database login here: skip that.

## Checking your work

1. npx tsc --noEmit must pass.
2. Start the dev server once in the background: npx vite --host 127.0.0.1 --port 5190 --strictPort
3. (cd project && node tools-project/fable-shot.mjs <name> /workspace/fable/out/shots)   (four views of your object alone)
4. Read the PNG files and judge them honestly against the brief and the goals. Fix the worst fault and shoot again.
   Do at least three rounds an object; stop an object after three rounds bring no gain.
Do not run the full build, the seam check or lightmap tools: the collector runs them when merging.

## Reporting

- Commit after each finished object on the current branch (fable-zone). Do not push.
- Painted pictures are made on the owner's PC, not here. When a surface is one that project/docs-project/scene-workflow.md
  ("Choose the surface") gives to P-H3-Image (posters, lettering, logos, portraits, calendars, printed cloth, bedding),
  do three things. 1: draw a flat guide of it yourself (canvas or Blender: right shape, layout, words and colours) and
  install that guide as the object's picture file in the repo, so the game shows it now. 2: write
  /workspace/fable/out/texture-requests/NAME.json with {"target": "the repo path of that picture file", "prompt": "what
  it is, its size in the world, its age and wear, what must stay exactly (words, outline)", "reference": "a file in
  project/public/references if one shows it, else empty", "used_by": "the code file that loads it"}. 3: say "texture requested"
  in your status line. The PC paints it, checks it and replaces the file on main; you get it at your next merge.
- After each object append one line to /workspace/fable/out/status.txt:
  <name> | <your score out of 100> | <worst remaining fault> | <what is invented>
  In a refine job end the line with ` | checked NN`: the score you gave, before you changed anything, to what the
  last try left. There is no pass mark: an object is refined until several tries in a row bring no gain, so never leave this out
  and never raise a score to look like gain.
- Never stop early and never write a closing summary while objects remain. When all are done, do another refinement
  round on your lowest score, then exit.

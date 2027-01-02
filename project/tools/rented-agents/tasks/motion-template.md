# Task: make one group of characters move like real people

You are Claude, working alone on a rented machine. Read AGENTS.md, agentic_workflows/07_WORKFLOW_MOTION.md with its
subtasks (agentic_workflows/subtasks/_workflow_motion_generation.md and _workflow_motion_review.md),
project/components/characters/people/README.md and project/docs/plan.md (project goals come first: ultra realism up close).

The owner's words, 2026-12-25: "movements are not refined", "holding objects looks unnatural", "do very detailed
motion and make them fluid".

Use the approved character profile and the interaction checks in
agentic_workflows/subtasks/character-profile.md. Match each action to the actual prop.
Test a full pickup, use, interruption, release and return. Record what changed in the room.

## First

    git fetch -q origin main && git merge --no-edit origin/main

If the merge conflicts, or `npx tsc --noEmit` or `npm run -s check:modules` then fails, repair it so that both sides'
intent survives, and commit.

## The motion tool

- NVIDIA MotionBricks (SOMA model) makes the body movement. It runs on the processor with ONNX Runtime:
  model /workspace/fable/motion/soma.onnx, skeleton /workspace/fable/motion/skel.json. If the model file is missing,
  write "motion model missing" in your status line and stop. Install what is missing with
  `pip install onnxruntime scipy numpy`.
- The project's scripts are in project/tools/motion/ and project/tools/keung-motion/ (generate.py, bake.py, sweep.py),
  project/tools/keung-motion/gestures.py and project/tools/motion/mum-motion.py. Each says at its top how to run it. Start from the script
  and the plan file that made the character's present movement and change those; write a new script only when none fits.
- Refine each generated motion until the configured number of consecutive valid tries bring no improvement.
  Keep the best, reset the count on any gain and ignore failed tries. Follow the project's motion review rules.
- MotionBricks gives 30 body joints with two hand joints a side. It does NOT move fingers. Fingers, grips and the
  thing in the hand are posed in the game: project/components/characters/people/index.ts (grip, close, reach),
  skeleton.ts (grip, tips, ends, thumb joints) and pose.ts (handTurn, palmRound).

## What good looks like

- Body: weight shifts before a step, the hips lead a turn, the head and eyes arrive before the body, nothing starts or
  stops in one frame, no pose is held frozen for more than a second without breathing or a small shift. Give keys
  where the body changes (often every half second), not at even steps.
- Feet: planted feet stay planted. No sliding, no crossing, no foot through the floor or furniture.
- Hands and things: the thing sits in the palm with the fingers wrapped round it and the thumb opposed. Nothing passes
  through a hand, floats beside it or jumps between hands. Place the grip for each thing (a thin handle, a bowl, a
  cloth, a parcel are held differently) and turn the wrist as a person would.
- Fingers: today the four fingers of a hand bend as one piece. One worker (the task "hands") is giving every hand
  separate fingers now. Unless your task below is "hands", do not edit project/components/characters/people/skeleton.ts,
  people.py, rocketbox.py or the .glb model files. Use grip(), close() and reach() as they are, and name in your status
  line each held thing that needs a finger pose once the new fingers arrive.
- Neck and head: within what a neck can do. They return to rest when an action ends.
- Loops: the last frame meets the first without a jump.
- Keep the story of the action, its timing against speech, and every other place that uses a shared component.
- Do not change faces, skin or clothes.

## Check

Look at it in the game, not only in numbers: take a screenshot at three or more moments of the action, with one close
on the hands (project/docs/scene-workflow.md says how to capture; Google Chrome is installed). Fix what you see and
look again. Before every commit `npx tsc --noEmit` and `npm run -s check:modules` must pass. Do not start the full
build, lightmap or seam checks: the collector runs them.

## Rules

- Never write `await` at the top level of a file (outside a function): the release build refuses it. Start loading a model when the file is read, keep the promise, and let the maker fill its group when the model is in (see project/components/vehicles/minibus/index.ts). Shaders must build fast: a finish that calls a noise function (wFbm, fbm) more than about 10 times takes the
  graphics driver minutes to build. Reuse one noise value for several effects. Never write a floor's height or a
  room's position into the shader text as a number: pass it as a uniform, or every floor gets its own slow shader.
- Two faces must never lie in the same plane and overlap (a lip that runs into another lip, a board flush on a wall,
  a sheet on a sheet). The collector's check rejects it and then nobody's work is published until it is fixed. Where
  two pieces meet, stop one short of the other or step it back by 2 mm.
- Never edit project/world/kowloon/buildings/kwong-wing or project/world/kowloon/ground/tung-tau-tsuen/fable-zone.- There is no database login on this machine. Say in your status line what still has to be recorded.
- Commit after each finished character on the current branch. Do not push.
- After each character append one line to /workspace/fable/out/status.txt:
  <key> | <your score out of 100> | <worst remaining fault> | <what you changed and what is still to record>
- Never stop early and never write a closing summary while work remains. When all is done, exit.

## Characters, in this order

__OBJECTS__

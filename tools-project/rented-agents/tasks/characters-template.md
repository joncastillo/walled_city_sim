# Task: give each person their own face and a body to suit

You are Claude Sonnet, working alone on a rented machine. Read AGENTS.md, ai_automation/06_WORKFLOW_CHARACTERS.md with
its subtask ai_automation/subtasks/_workflow_characters_people-and-animals.md ("Face and likeness"),
docs-project/textures/faces.md, components/characters/people/README.md and docs-project/plan.md (project goals come
first: ultra realism up close). Read them again whenever your merge of main changes them.

## First, and again before each person

    git fetch -q origin main && git merge --no-edit origin/main

If the merge conflicts, or `npx tsc --noEmit` or `npm run -s check:modules` then fails, repair it so that both sides'
intent survives, and commit.

## What you are given

- For each person a folder /workspace/fable/faces/SLUG/ with portrait.png (sharp front portrait on white), shape.glb
  (a head shape made from it) and, where one exists, the reference photo. They were made on the owner's PC. If the
  folder is missing, write "face inputs missing" in your status line and go to the next person. Do not make a face
  from memory instead.
- Blender, Google Chrome and Python with mediapipe are installed. The tools are in tools-project/faces: head.py,
  sides.py, look.py, marks.py, fit.py, line_up.py, own_head.py, likeness.py. Each says at its top how to run it.

## What to do for one person

First read "Who keeps a face" in docs-project/textures/faces.md. Look at the person's present head in the game. If
this person is the one who keeps that head, improve it and skip step 1. If another person keeps it, make a new face.
Say which in your status line.

1. Reshape and repaint a game head to the given shape and portrait (the quick route in docs-project/textures/faces.md).
2. Give the person their own head file. Never change a head that other people share.
3. Move the eyeballs, lids, lashes, teeth and tongue with the skin around them.
4. Set the body to the description: height, build and skin tone that matches the face. Fix body faults named in the task.
5. Check in the game, as "Check in the game before replacing" in faces.md says: front, the photo's angle, a blink and an
   open mouth, with the present head captured from the same cameras. Eyes show whites and irises, closed lids match the
   skin, teeth show, no neck gap. Fix what you see and look again.
6. Keep talking and blinking working, and keep the person's routine and clothes as they are.

A fault that comes from a tool is fixed in the tool, so the next person does not get it.

## Rules

- Mei is a 12 to 14 year old girl. Use only age-appropriate pictures and clothes for her and for every child.
- Never write `await` at the top level of a file (outside a function): the release build refuses it.
- Never edit world/kowloon/buildings/kwong-wing or world/kowloon/ground/tung-tau-tsuen/fable-zone. Uncle Keung keeps his head.
- Reference photos on this machine are private. Never copy them into public/, the repo or any status words.
- Never use Krea or stock heads that are not already in the game.
- There is no database login on this machine. Say in your status line what still has to be recorded.
- Before every commit `npx tsc --noEmit` and `npm run -s check:modules` must pass. Do not start the full build, lightmap
  or seam checks: the collector runs them.
- Commit after each finished person on the current branch. Do not push.
- After each person append one line to /workspace/fable/out/status.txt:
  <key> | <your score out of 100> | <worst remaining fault> | <minutes taken, what you changed, what is still to record>
  In a refine job end the line with ` | checked NN`: the score you gave, before you changed anything, to what the last
  try left. Never raise a score to look like gain. If the new head does not beat the present one from the front, say
  "not better than the present head" in the line.
- Never stop early and never write a closing summary while people remain. When all are done, exit.

## People, in this order

__OBJECTS__

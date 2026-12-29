# Fit one approved fictional character

Read AGENTS.md, project/docs/textures/faces.md and
agentic_workflows/subtasks/_workflow_characters_portrait-handoff.md.
Read the approved role and movement in task.json. Preserve the character identity and check the working pose.
The local maker holds the claim and runs the final checks.

## Portrait task ID

__OBJECTS__

## Open the task

1. Expect one 64-character lowercase hex ID above. If it is missing,
   do no fitting. Report the missing task to the owner.
2. From /workspace/fable/game run
   `python3 project/tools/rented-agents/character_task.py open ID`
   with that ID. If validation or checkout fails, stop and report why.
   Leave the fleet checkout and any earlier attempt unchanged.
3. Work only in the detached worktree printed by the command. Read
   ../task.json and view ../portrait.png. Check the chosen face, hair,
   age, time limit and file list. Keep the existing face ID for this
   person alone. No generation, other likenesses or new source images.
   Do not edit shared code, rigs, locations or other cast members.

## Fit and test

Capture the old rig first. Fix the named defect. Use the host face guide
for the neutral head, skin, eyes, expression controls and hair. Keep
vertex order, UVs, neck joins, eyelid closure and teeth alignment.
Check both profiles, a full blink and dialogue. Check hands, props,
seated or standing posture and clothing in play. Use the same cameras
and light before and after. Record any tests you could not run.
Report shared rig or wardrobe changes separately for the local owner.

## Return privately

Commit only the assigned files in the detached worktree. Do not push,
merge, change the fleet branch or post pictures. Put your matched game
views in a private folder outside both checkouts. Use one JPEG sheet
per view named guide, front, profile, three_quarter, scene, clearance
and motion. The guide shows the fitted grey head. The local maker
adds the original portrait. Include checks.txt with the change, limits,
timing, failed checks and next defect. Never include the source image.

From the detached worktree run
`python3 project/tools/rented-agents/character_return.py ID VIEWS_FOLDER`.
It returns only the scoped patch and review files for collection.
If work cannot finish, leave the task open. Put the reason in
/workspace/fable/out/portrait-ID.txt. Do not submit a partial result
as a finished fit. Keep this job out of the public object status list.

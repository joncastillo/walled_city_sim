# Check actions in the scene

[Run guide](../docs/07_MOTION_how_to_run.txt)

/goal Complete and verify every required character action and transition.

Use the [character profile](subtasks/character-profile.md) to choose an available object and a purposeful action. Test interruptions.

Use the action list, placed props and [verified rigs](06_WORKFLOW_CHARACTERS.md). Reuse compatible
clips. For gaps use NVIDIA MotionBricks and [retarget](subtasks/_workflow_motion_generation.md).
Check skeleton mapping, scale, root motion, foot placement, hand contacts
and interruptions against real props. [Review playback](subtasks/_workflow_motion_review.md)
in the game including behaviour triggers. Save character, motion, preview
and review records. Complete after every required transition passes.

Start or resume the motion run with the [run procedure](subtasks/_workflow_shared_run.md).
Claim scene tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

## Checker

| Check | Evidence to record |
| --- | --- |
| Playback in context | Check the required action and transitions for weight, balance, timing and planted contact. |
| Interaction and behaviour | Verify alignment, grip, release, collisions and object response in the playable scene. |

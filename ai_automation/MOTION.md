# Check actions in the scene

[Run guide](../docs/07_MOTION_how_to_run.txt)

/goal Complete and verify every required character action and transition.

Use the action list, placed props and [verified rigs](CHARACTERS.md). Reuse compatible
clips. For gaps use NVIDIA MotionBricks and [retarget](subtasks/_workflow_character-motion-generation.md).
Check skeleton mapping, scale, root motion, foot placement, hand contacts
and interruptions against real props. [Review playback](subtasks/_workflow_character-motion-review.md)
in the game including behaviour triggers. Save character, motion, preview
and review records. Complete after every required transition passes.

Start or resume the motion run with the [run procedure](subtasks/_workflow_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

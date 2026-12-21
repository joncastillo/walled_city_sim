# Refine objects

[Run guide](../docs/05_REFINE_how_to_run.txt)

/goal Process every required cutout and meet the quality target for each supported object.

Start with placed drafts, cutouts and fixed cameras. Search the index
by image and description. Check reusable components and seek additional
web evidence when needed. Register it as refine with a target object.
It cannot establish new placement or require scene saturation.

Start without a prepared checklist. Claim a render, check or diagnose task.
Use the returned cutout ID. For check, inspect the candidate and score
it independently. For render, follow the steps below. Both submit and
score hand the task back automatically. Claim again for the next item.

1. For [objects](subtasks/_workflow_object-and-material-pass.md),
   [match the camera](subtasks/_workflow_photo-matching.md) and
   [batch the affected views](../docs/CAPTURE_how_to_run.txt).
2. Save each revision with its commit. Give the independent checker
   matched crops. Hand character work to [CHARACTERS](CHARACTERS.md).
   Reuse current grades. Skip self-grading and duplicate submissions.

Run the [scene color pass](subtasks/_workflow_scene-color.md) across
all materials during refinement and before closing the run. Recheck
previously refined objects in context, including legacy work.

For diagnose tasks follow the [escalation procedure](subtasks/_workflow_refinement-escalation.md).
The checker grades every requested criterion. Leave missing evidence
unscored. Use the same camera and rubric throughout the comparison.

Follow the [checker rules](../docs/SCORING_how_to_review.txt).
Any new best resets the counter. Three consecutive ties or declines
finish that cutout, even if the target was reached earlier. Keep the
best version. Track quality and acceptance separately. A blocker or
retry cap leaves work unfinished. Continue with other items.

After each refinement, check [performance](subtasks/_workflow_checks.md#measure-performance)
on affected routes. Log regressions for [Optimize](OPTIMIZE.md).
Stay within the requested area. Discovery lists the entire scene.
Use scan RUN and claim TASK_ID for confirmed matches only. Check shared
components for effects outside the area. Pause with the completed subset
and next action when the requested area is done.

For new or changed evidence, [caption and index](subtasks/_workflow_indexing.md) each batch.

Start or resume the refine run with the [run procedure](subtasks/_workflow_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

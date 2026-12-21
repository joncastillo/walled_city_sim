# Refine objects and faces

[Run guide](../docs/REFINE_how_to_run.txt)

/goal Process every required cutout and meet the quality target for each supported object and character face.

Start with placed drafts, cutouts and fixed cameras. Search the index
by image and description. Check reusable components and seek additional
web evidence when needed. Register it as refine with a target object.
It cannot establish new placement or require scene saturation.

1. For [objects](subtasks/_workflow_object-and-material-pass.md),
   [match the camera](subtasks/_workflow_photo-matching.md) and
   [batch the affected views](../docs/CAPTURE_how_to_run.txt).
2. For [faces](subtasks/_workflow_people-and-animals.md#face-and-likeness),
   match photos in Blender. Use Krea only for missing skin detail.
   Preserve the rig for [motion](MOTION.md).
3. Save each revision with its commit. Give the independent checker
   matched crops for objects or matched angles and a short clip for faces.
   Reuse current grades. Skip self-grading and duplicate submissions.

Follow the [checker rules](../docs/SCORING_how_to_review.txt).
Any new best resets the counter. Three consecutive ties or declines
finish that cutout, even if the target was reached earlier. Keep the
best version. Track quality and acceptance separately. A blocker or
retry cap leaves work unfinished. Continue with other items.

Start or resume the refine run with the [run procedure](subtasks/_workflow_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

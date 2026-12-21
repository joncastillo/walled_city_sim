# Refine objects against evidence

/goal Process every required cutout and meet the configured quality target for each supported object.

Start with placed drafts, cutouts and fixed cameras. Search the index
by image and description. Check reusable components and seek additional
web evidence when needed. Register it as refine with a target object.
It cannot establish new placement or require scene saturation.

Improve [geometry, materials and detail](subtasks/_workflow_object-and-material-pass.md).
Capture [matched views](subtasks/_workflow_photo-matching.md). Save each
render separately with its commit. Submit it to a different checker.
Use the [scoring commands](../docs/DATABASE_how_to_manage.txt). Skip maker self-review.
The checker records the score and defects once. Each checker score above the
best resets the counter to zero. Three consecutive scores at or below
the best finish the cutout. Keep the best result. Apply this to every
view even when the quality target is met early. Handle a separate retry
cap or blocker as unfinished and continue with other work. Check object
quality and independent acceptance separately.

Start or resume the refine run with the [run procedure](subtasks/_workflow_run.md).
Claim SQLite tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

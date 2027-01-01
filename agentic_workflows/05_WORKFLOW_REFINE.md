# Refine objects

[Run guide](../docs/05_REFINE_how_to_run.txt) | [Start or resume](subtasks/_workflow_shared_run.md)

/goal Process every required cutout and keep the best independently checked version.

Carry the [place record](subtasks/03B-places.md), assembly and wide view
through every revision. Score placement separately from appearance.
Check support, scale, orientation, use, clearance and period in context.
A wrong site or obstruction fails placement even for a perfect close-up.
Keep unresolved locations provisional and recheck after moving any part.

Compare the same surface while moving. Check thickness, wear, pattern scale, contact and whether highlights follow the relief.

Before a new baseline, check for gaps in the source photos. Prepare
[secondary visual references](subtasks/visual-references.md) where useful.
Reuse the references returned with later claims. When evidence is missing,
[search the library and file a research request](subtasks/photo-research.md).
Keep unresolved details provisional and continue independent work.

Start with classified drafts and locked views. Save cameras before the
baseline. Read the latest checker finding and grades before each edit.
Use scan RUN. Follow the project's object loop. Keep the target crop,
original object, camera, component version and source IDs together across
attempts. Verify geometry before applying a generated surface. Check the
export from a second angle and on another instance when shared.
Follow the [named scope](subtasks/_workflow_shared_run.md#named-scope) for room work.
Review each supported wall and its fittings individually, then together
in the room. Check shared components for unintended changes elsewhere.

- **First.** Pass the [scene check](subtasks/_workflow_shared_checks.md#physical-fit) before rendering objects.
- **Render.** Search by image and description. Reuse components.
  Use existing photos first. Match each distinct design once and check every placement.
  For prominent repeats, start with three shapes if supported by photos.
  Vary condition separately. Keep intentional matches.
  [Index](subtasks/_workflow_shared_indexing.md) extra web evidence as refine
  for the target object. It does not expand scope or saturation.
  [Improve the object](subtasks/_workflow_refine_object-and-material-pass.md),
  [save the viewer pair](subtasks/_workflow_shared_object-review.md),
  [match the camera](subtasks/_workflow_shared_photo-matching.md) and
  [capture affected views](../docs/CAPTURE_how_to_run.txt). Submit with the commit.
- **Check.** An independent checker [scores](../docs/SCORING_how_to_review.txt)
  each matched view. Reuse valid grades. Leave missing evidence unscored.
  A new best resets the streak. The configured number of consecutive ties or losses finishes
  the cutout. Restore the best. Track quality and acceptance separately.
- **Diagnose.** Only for an explicitly enabled target follow the [retry rules](subtasks/_workflow_refine_escalation.md).
  A blocker or retry cap leaves unfinished work open.

- **Split across rented agents.** The owner may ask to split the objects across rented machines,
  each running its own agent. Follow the host project's settings for rented agents: one file per
  object, each worker edits only its own, collect the work often, merge it behind the usual checks,
  and report every worker to the public progress feed so visitors see who is building what.
  Photo listing can be split the same way, one group of tiles per worker. An image model that
  only the owner's machine has stays there: the worker installs a flat guide, asks for the
  painted picture and goes on.

Submit and score every round. Both release claims automatically. Keep claiming ready work.
Check [scene color](subtasks/_workflow_refine_scene-color.md) in context, including
older work, and repeat before closing. Check [frame times](subtasks/_workflow_shared_checks.md#measure-performance)
after changes. Send regressions to [Optimize](10_WORKFLOW_OPTIMIZE.md)
and character work to [Characters](06_WORKFLOW_CHARACTERS.md).
Merge retained changes. Follow the run guide to benchmark and independently
regrade the combined build, including wide views. Check [physical fit](subtasks/_workflow_shared_checks.md#physical-fit)
and reopen regressions. Pause after a scoped assignment if the wider scene remains unfinished.

## Checker

| Check | Evidence to record |
| --- | --- |
| Object detail | Inspect both models in the same light. Compare the saved diagnostic photos with the actual play views. |
| Matched comparison | Check the same camera and target against the reference and the retained best version. Apply the project rating criteria. |
| Score and stop rule | Save every attempt and its 0-100 score. Check the retained best, reset on improvement and consecutive tie or loss count. |

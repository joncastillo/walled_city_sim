# A character from an approved portrait

## Before you start

Use this handoff when the owner asks another maker to fit a character.
Keep the [run rules](_workflow_shared_run.md#parallel-work) and the
[likeness checks](_workflow_characters_people-and-animals.md#face-and-likeness).
One person owns the shared rig. Give each maker one character and its
own files. Keep work on the same person in sequence.

## Steps

### Choose the design locally

1. Confirm who keeps the old face, the character's age and the source
   rights. For a fresh design, generate numbered neutral portraits on
   the owner's machine from text alone. Keep the prompts, seeds and
   rejected pictures there. An approved existing design can be reused.
2. Have the owner choose a face and hairstyle. Record the choice in a
   `Design ` note with a source ID, age and traits to preserve. Label
   inferred views. Leave scores, private paths and images out of the note.
3. Claim the character. Check the host's rules for the maker and location.
   Prepare a private task with the chosen image, base revision, exact file
   list, first defect, time limit and return instructions. Send it only
   to an authorized maker. Keep personal photos, shared rig changes,
   credentials and the review gallery local. If the reference is missing,
   ambiguous or revoked, hold that task until the owner resolves it.

### Return one candidate

1. In a separate worktree, verify the reference and revision. Capture
   the current rig first. Match the portrait, front and both profiles.
   Use the same cameras and light for the candidate.
2. Fit the neutral face, hair and dressed body within the assigned files.
   Preserve age, expression channels, joint names and vertex order. Test
   speech, a full blink, a turn, hands on props and a return to rest.
   Report any shared changes needed to the rig owner.
3. Return the candidate, matched renders and checks privately. Record
   failed checks and missing devices. Keep the worker's normal merge
   branch untouched. A missing view or a timed-out job remains open.

### Decide locally

Check the revision and changed paths before trying the patch in isolation.
Recreate the views in play, including the actual room and supported tiers.
Compare with the approved design and current rig. Check the rest of the
cast for regressions. The local maker submits the model, rig and
[seven views](../../docs/06_CHARACTERS_how_to_run.txt) with `present`.
A different checker uses `judge`. Keep the best front and profile together.
Only merge a verified improvement. Record the decision and next defect
before another pass. Release the claim through the run procedure.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Assignment | Match the approved design ID, base revision and changed paths to the private task. |
| Candidate | Compare the same front and profile views in play. Check blink, speech, grip and the rest of the cast. |
| Decision | Record the independent verdict, missing views or devices and the next defect. |

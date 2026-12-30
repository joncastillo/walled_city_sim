# Verify the integrated scene

[Run guide](../docs/11_PLAYTEST_how_to_run.txt)

/goal Verify the combined scene as a playable experience.

Watch an uninterrupted work cycle without narration. Record when the role becomes clear and the first moment that looks artificial.

Start with the integrated build, route, interactions, device targets
and regression history. Test navigation, accessibility, collision,
character decisions, prop contacts, motion, voice cues, subtitles and
lighting together. Recheck [physical fit](subtasks/_workflow_shared_checks.md#physical-fit). Check visual consistency, [frame times](subtasks/_workflow_shared_checks.md#measure-performance)
and controls on desktop and mobile.
Send frame regressions to [Optimize](10_WORKFLOW_OPTIMIZE.md) with the route and device.

Record build, device, steps, expected and observed results in reviews.
Use the [whole-scene criteria](subtasks/_workflow_shared_checks.md#quality-target).
Have an independent checker compare the playable scene at a matched
camera and a nearby control view. Walk between them. Record visible
defects, criterion grades and exclusions. Mark regressions in reviews,
scan the run for follow-ups and retest fixes. Finish only
when required integration checks pass. Leave unavailable tiers untested.

Start or resume the playtest run with the [run procedure](subtasks/_workflow_shared_run.md).
Claim scene tasks, record evidence and check the shared time and spending
limits. Apply the stop rules there and save the next action.

## Checker

| Check | Evidence to record |
| --- | --- |
| Integrated walk | Play the agreed route and check entrances, collisions, actions, audio and transitions. |
| Acceptance evidence | Capture matched views and record the build, device, findings and remaining defects. |

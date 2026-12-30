# Optimize the playable scene

[Run guide](../docs/10_OPTIMIZE_how_to_run.txt)

/goal Meet the configured desktop and mobile frame budgets on the same route while preserving visual quality and controls.

Compare the same interaction on each tier. Keep the grip, silhouette and prop state intact when reducing distant detail.

Start with a playable build, agreed route, representative devices and
fixed quality settings. Run independently or before PLAYTEST.

1. Start or resume with the [run procedure](subtasks/_workflow_shared_run.md).
   Claim a regression or verification task. Read existing benchmarks.
2. [Measure and improve](subtasks/_workflow_optimize_frame-times.md) the route.
   Record baseline and candidate results in the scene database. Retain the best
   verified change. Finish claims with build, evidence and next action.
3. Verify the final build on both devices. Complete only after the
   performance gates, matched visuals and controls pass. Keep missing
   hardware or unresolved regressions blocked. Recheck in PLAYTEST.

Respect the shared time, spend and stop limits before each trial.
Resume from the latest passing build and remaining tasks. Reuse earlier
samples only for unchanged builds, devices, routes and settings.

## Checker

| Check | Evidence to record |
| --- | --- |
| Before and after | Compare frame times and loading on the same route, device, settings and camera. |
| Regressions | Verify controls, visual quality, required content and device budgets in the measured build. |

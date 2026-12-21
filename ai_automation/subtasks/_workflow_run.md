# Run one workflow

1. Read `brief SCENE`, project instructions and [database commands](../../docs/DATABASE_how_to_manage.txt).
   Check .local/STOP, platform limits and [settings](../../docs/SETTINGS_how_to_configure.txt).
   Inspect the scene report, unfinished tasks, stale assets, evidence and last
   next action. Resume a live run by ID. After a recorded stop, start a new
   run on the same scene. Preserve prior scores, attempts and task IDs.
2. Run `scan RUN` before adding tasks. Start and claim discover registered
   work. A claim returns the target ID and phase for generated work.
   Check requested elements against the results. Add only missing work. Respect its historical or fictional basis.
   Use short task titles. Link references with task_photos as described
   in [daily progress](../../docs/PROGRESS_how_to_report.txt).
   Add missing tasks with clear pass tests. Claim one at a time. Record
   changes, evidence paths, versions and test results. Update the source
   record before finishing a discovered task. REFINE submit and score
   release cutout claims automatically. Use [checks](_workflow_checks.md) for comparisons.
   Keep each browser, server and worktree private to its worker.
3. Check time, spend, STOP and usage before each batch or generation.
   Reserve cost before spending. Request GPU or Blender capacity only
   while needed. Never infer spending permission from an unset limit.
4. On a stall restore the best version, finish the claim as stalled,
   explain what would unblock it and continue elsewhere. Reconcile
   tasks against all required inputs and outputs even after an empty claim.
   Check pending_checks and stale outputs. Assign reviews to a different
   worker. Resolve disagreements against the same camera and revision.
   Record both observations and request another review if unresolved.
5. Stop only for goal met, configured budget, explicit pause or .local/STOP,
   project or platform limit, or every remaining item genuinely blocked.
   Record reviews, completion counts, outstanding IDs and next action
   with the stop command. Run verify before claiming goal completion. Blocked and stalled remain incomplete.
   Commit finished changes. Keep credentials and private evidence local.

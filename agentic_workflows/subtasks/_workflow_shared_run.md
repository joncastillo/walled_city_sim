# Run one workflow

1. Read the project instructions, scene brief and [settings](../../docs/SETTINGS_how_to_configure.txt).
   Resume an active run by ID. After a stop, start a new run for the
   same scene. Keep task IDs, attempts, scores and the recorded next action.
   Open the project progress page and give the user its private link.
   Follow the [progress guide](../../docs/PROGRESS_how_to_report.txt) on each batch.
2. Before work starts, list every object, door, lamp and surface in scope
   as its own pending task. A grouped task hides items.
   [Scan and claim](../../docs/DATABASE_how_to_manage.txt) one task in scope.
   Add missing work with a clear pass test. Link photos and record
   changes, evidence and results in the scene database before finishing the task.
   Use [scan RUN --brief](../../tools/workflow/brief/README.md) for state
   counts and a short page of IDs. For named work pass the resolved
   `--target ID` values or `--task ID` for a manual task. Read all the
   evidence for the selected task. Use `--after ID` to continue a scan.
3. Check time, spend, usage and .local/STOP before each batch. Reserve
   costs before spending. An unset limit gives no spending permission.
4. Restore the best version on a stall. Record what would unblock it.
   Continue other work. Rescan an empty queue for missing evidence,
   stale outputs, pending reviews and unfinished requirements.

Stop only for completion, a configured budget, a user pause or
.local/STOP, a usage limit or all remaining work blocked. Run verify
before claiming completion. Stalled and blocked work stays unfinished.

## Named scope

"Run workflow on pasta room" selects one room and all its descendants.
Run applicable stages there. A named stage narrows the work further.

1. Resolve the name using project aliases and the [ownership hierarchy](_workflow_shared_layout.md#4-attach-one-module-per-room).
   Ask if the match is ambiguous. List the root ID, owned IDs and module
   paths in the handoff. Recheck them on resume and after adding objects.
2. Apply this boundary to every worker, checker and rescan. Filter scan
   results by target before using claim TASK_ID. Never fall back to an
   unrestricted claim. Split mixed tasks or report the blocked portion.
3. Inspect shared dependencies and adjacent rooms for context. Change
   only owned instances. Keep shared assets, routes and neighboring rooms
   unchanged. Flag any required cross-boundary edit for separate work.
4. Review the assembled room and check its entrances from both sides.
   Report scoped counts and remaining work. Pause the wider run if it
   remains unfinished. Never certify a whole scene from a room review.

## Parallel work

Use one session unless parallel work is requested. Each agent works on
one object at a time. Give each worker a separate worktree, server and
browser. Close the browser after each capture and stop the server between
rounds. Claim disjoint tasks and share dimensions. Give each maker its own
module files so branches do not edit the same file. Merge one branch at a time.

Use the GPU and Blender queues. If a claim returns `false`, wait for
a successful claim before starting the job. Follow the project's limit on makers.

## Handoff

Use the [subtask grading tables](_workflow_shared_checks.md#how-to-use-the-grading-tables)
where applicable. Have an independent checker review the changed work
against the Checker table at the end of each active stage.
Record the checker, scope, build or evidence IDs, verdict and unresolved
items in the scene database. Save each numerical score on the 0-100 scale
with its attempt, including rejected results. Keep stages awaiting an
independent check open. This review can run after the maker's pass.
Save the stop reason, counts and next action. Use the
[daily report](../../docs/PROGRESS_how_to_report.txt).
Refresh and test the private progress link. Include it in the handoff.
Commit changes with metadata. Keep private evidence and credentials local.
Merge only the best-scoring version of each object. Mark work done only
after it is merged to the main branch.
Follow project usage and release rules. Publish only with authorization.

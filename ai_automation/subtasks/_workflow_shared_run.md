# Run one workflow

1. Read the project instructions, SQLite brief and [settings](../../docs/SETTINGS_how_to_configure.txt).
   Resume an active run by ID. After a stop, start a new run for the
   same scene. Keep task IDs, attempts, scores and the recorded next action.
2. [Scan and claim](../../docs/DATABASE_how_to_manage.txt) one task in scope.
   Add missing work with a clear pass test. Link photos and record
   changes, evidence and results in SQLite before finishing the task.
3. Check time, spend, usage and .local/STOP before each batch. Reserve
   costs before spending. An unset limit gives no spending permission.
4. Restore the best version on a stall. Record what would unblock it.
   Continue other work. Rescan an empty queue for missing evidence,
   stale outputs, pending reviews and unfinished requirements.

Stop only for completion, a configured budget, a user pause or
.local/STOP, a usage limit or all remaining work blocked. Run verify
before claiming completion. Stalled and blocked work stays unfinished.

## Parallel work

Use one session unless parallel work is requested. Give each worker
a separate worktree, server and browser. Claim disjoint tasks, share
dimensions and use the GPU and Blender queues. Merge one branch at a time.

## Handoff

[Check changed work](_workflow_shared_checks.md). Assign independent reviews
to another worker. Save the stop reason, counts, outstanding IDs and next
action in SQLite. Use the [daily report](../../docs/PROGRESS_how_to_report.txt).
Commit changes with metadata. Keep private evidence and credentials local.
Follow project usage and release rules. Publish only with authorization.

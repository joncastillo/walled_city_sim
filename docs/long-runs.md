# Run the workflow for many hours

Use this to keep the realism workflow going without a person at the keyboard. It does not change ai_automation/WORKFLOW.md.

## Start

1. Stop any self-paced loop: `/loop stop`.
2. Start a fixed loop: `/loop 30m run ai_automation/WORKFLOW.md. Pull origin/main first. Never edit the workflow documents. Continue the next eligible realism task. Update the checklist with the best commit and next action before the tick ends.`
3. Allow the commands the run needs, so a refusal does not park it. Add them with `/update-config`: `Bash(node .local/publish-here.mjs:*)`, `Bash(node .local/reviews/*)`, `Bash(npm run capture:*)`, `Bash(npm run build:*)`, `Bash(git push origin realism-s1:*)`. Keep force-pushes and deletes off the list.
4. Keep the session open on a machine that will not sleep. The loop stops when the session closes and expires after 30 days. For a run that survives that, use `/schedule`, which starts from a fresh checkout without the local servers or `.local/` packets.

## Why it stops

- A loop without an interval only continues if the agent schedules the next wake-up at the end of each turn. It stopped once for that reason. A fixed interval does not depend on it.
- A refused command waits for the owner. The allowed list above prevents this for routine steps.

## Keep state in files

The checklist (`.local/reviews/north-block/plan.md`), the ledger (`docs/textures/pending.md`) and `progress/updates/` hold what is done and what is next. A restarted or summarised session resumes from them.

## Spend

Long runs may use millions of tokens. Send heavy captures and one-off checks to fresh subagents, check `npm run usage` every few ticks, and pause when a limit in [usage](usage.md) is near.

# Run the texture queue

When asked to run this file, coordinate the work from the repository root. Start the agents and process the queue. If asked only to review or edit this guide, leave the queue alone.

## Start or resume

1. Read [AGENTS.md](../AGENTS.md) and the [common instructions](../docs/textures/common.md). Check Git status, the weekly allowance and active workers. Preserve other people's edits.
2. Use a separate integration branch. Read [pending.md](../docs/textures/pending.md) and [done.md](../docs/textures/done.md). Check existing claims before reassigning work. Resume unfinished attempts where possible.
3. Start five parallel agents. Give each a separate worktree and one open item in queue order. If the host allows fewer agents, run in waves. Keep shared materials, character files and room bakes with one writer at a time.

## Assign each item

Only the coordinator edits the ledgers. Record the worker, attempt and files in the last column of the pending row. Give each worker the following brief, replacing the placeholders.

> Work on <ID and name> in <worktree>. Read AGENTS.md, docs/textures/common.md and the guide named in your row. Edit only <assigned files>. Match the target photo as closely as possible. Keep a second photo for independent review. Make at least three variants for repeated materials. Check neighbouring copies in the game, especially rubbish piles. Save evidence under .local/reviews/<id>/<attempt>/. Return the commit, worktree path, review folder and blockers. Leave the ledgers, progress page and release to the coordinator.

Use [objects](../docs/textures/objects.md), [faces](../docs/textures/faces.md) or [lighting](../docs/textures/lighting.md). Schedule final lighting after the room's fixed contents are in place. Give each agent a separate preview port. Take turns on the GPU.

## Review and integrate

1. Follow the common guide to prepare the blind comparison. Give a different agent only the blind folder, common instructions and [review guide](../docs/textures/review.md). Keep the author's identity, answer key and previous scores hidden.
2. Run the judge's check command. If the candidate loses or any criterion scores below 4, keep the row open. Record the defect and try a specific fix in a new attempt folder.
3. Integrate one accepted change at a time. Run npm run build and npm run check:seams. Inspect the merged scene on High, Mid and Low. If the result changed, review it again.
4. Run the finish command from the common guide. Keep the original evidence paths available through this step. Verify the score and comment in done.md and the removal from pending.md. Update the [progress page](../progress/objects.js) with approved captures. Commit the changes together.

## Continue until finished

Refill each free slot with the next independent item. If a row is blocked, record why and move on. Stop when the queue is empty, all remaining work is blocked or the usage limit is reached.

Report completed IDs, scores, commits, checks and remaining blockers. Push or deploy only when requested.

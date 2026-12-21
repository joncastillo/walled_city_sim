# Check usage

Run `npm run usage` to refresh the local report for Codex and Claude Code.

- The weekly percentage shows how much of the Codex allowance you have used. For Claude, run `/usage` in Claude Code.
- Dollar amounts estimate API costs. They exclude tool fees and any usage without a known rate. Your subscription bill may differ.
- Active time skips gaps over five minutes, so long renders may be undercounted.

Reports stay in `.local/usage/`. Use `history.csv` for a date range. Each row in `snapshots.csv` is a running total. Subtract two readings to find usage between them.

## Weekly allowance

Run `npm run usage` at milestones and before finishing. Report the weekly meter in the progress note. There is no reserve to hold back. Token counts cannot tell you how much allowance remains.

## Order the per-model lines

`python tools/usage.py --sort name` (default), `--sort cost` or `--sort tokens`. Name sorts A to Z. Cost and tokens sort highest first. Add `--desc` to reverse name order or `--asc` to put cost and tokens lowest first. For `npm run report`, set `USAGE_SORT=cost` (or `cost-asc`, `name-desc`).

When changing the collector, check that repeated runs preserve earlier totals
and separate cache counts. Check the model breakdown on desktop and phone.
Report missing records and usage without a known price. Preserve local usage
and release history; keep credentials and session logs private.

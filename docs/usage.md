# Check usage

Run `npm run usage` to refresh the local report for Codex and Claude Code.

- The weekly percentage shows how much of the Codex allowance you have used. For Claude, run `/usage` in Claude Code.
- Dollar amounts estimate API costs. They exclude tool fees and any usage without a known rate. Your subscription bill may differ.
- Active time skips gaps over five minutes, so long renders may be undercounted.

Reports stay in `.local/usage/`. Use `history.csv` for a date range. Each row in `snapshots.csv` is a running total. Subtract two readings to find usage between them.

## Weekly allowance

Run `npm run usage` at milestones and before finishing. Check the weekly meter before more work. Reserve 40 percent when available. Token counts cannot tell you how much allowance remains.

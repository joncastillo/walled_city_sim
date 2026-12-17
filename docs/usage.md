# Local usage records

Run npm run usage with Python 3.11 or newer. Reports stay in .local/usage, outside Git.

- history.csv rebuilds ten-minute UTC intervals by model and role from available local Codex logs for this project since 2026-12-17 Sydney time.
- snapshots.csv appends cumulative readings at each check. Compare successive rows. Do not add them together.
- active-seconds.json estimates active time per UTC day. Count gaps up to five minutes between positive token updates in each session. Merge overlaps so parallel agents count once. Long renders or missing logs can undercount time.
- Account weekly use is the last observed percentage for the whole account. Blank means unavailable. It is not a project cost.

Estimates use [OpenAI API standard rates](https://developers.openai.com/api/docs/pricing) as of 2026-12-17. Cached input is a subset of input. Reasoning is included in output. Estimates assume one request per positive counter change and exclude tools, special cache writes, service tiers and models without a rate. Missing logs or model changes can affect totals.

This does not measure subscription charges or enforce a spending cap. No prompts or replies are exported.

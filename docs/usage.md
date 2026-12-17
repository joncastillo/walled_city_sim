# Local usage records

Run npm run usage with Python 3.11 or newer. Reports stay in .local/usage, outside Git.

- tools/usage.py reads Codex sessions and writes the reports. tools/claude_usage.py reads Claude Code transcripts, including subagents, through CLAUDE_CONFIG_DIR. The path is remembered locally for the commit hook.
- history.csv holds ten-minute UTC rows by provider, model and role. Runs rebuild rows from logs and keep earlier rows when a log is missing or shorter.
- snapshots.csv appends cumulative readings. Compare successive rows. Do not add them together.
- active-seconds.json merges all sessions and providers per UTC day. Gaps over five minutes are skipped, so long renders can undercount.
- The weekly percentage is the Codex account only. Claude has no local meter. Check /usage in Claude Code.

Claude requests are counted once by message ID. Input, 5-minute writes, 1-hour writes, cache reads and output do not overlap. Codex cached input is a subset of input and is subtracted. Codex logs do not report cache writes.

Costs are API equivalents, not subscription charges. Rates are from 2026-12-17: [OpenAI](https://developers.openai.com/api/docs/pricing), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing). Fast, batch, US-only and long-prompt Claude rates apply when logged. Unknown rates are counted as unpriced and marked partial. Tool fees and requests absent from transcripts are excluded.

No prompts or replies are exported. Nothing here enforces a spending cap.

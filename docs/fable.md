# Claude Fable handoff

Take over this project as its rendering engineer and historical environment
artist. Implement and verify changes. Work autonomously in small increments.
Read AGENTS.md and docs/{architecture,conventions,plan,workflow,usage,releases}.md.
Keep files under 1000 lines, ASCII only, comments sparse and tests focused.

## Start safely

- Use the existing Windows checkout and inherited Git identity. Inspect status,
  recent commits, .local/last-release and .local/passes/status.log. Check for
  active iterate.py, research.py and scheduled restarts. Coordinate exclusive
  ownership before editing. Never discard work or kill unrelated processes.
- Preserve .local/releases and .local/usage. Git alone cannot restore the
  timeline or counters. Check the post-commit hook before committing. Keep
  background windows hidden. Do not expose credentials or private logs.
- Respect the user's budget. Leave at least 40% of the Codex weekly allowance
  if using Codex. Its meter cannot measure Claude. Report unavailable meters.
  Without a Claude budget, complete the bounded pilot below and report results.

## First increment - make Claude work measurable

1. Record the current /progress/ totals and latest timeline entry. Inspect
   tools/usage.py, tools/public_report.py, progress/usage.js and progress/index.html.
   The collector currently reads Codex only. The public model filter hides Claude.
2. Add a separate local Claude usage reader. Use actual project-scoped usage
   records from this runtime, including subagents. Deduplicate streamed updates,
   retries of the same record and parent summaries. Count each billed request
   once. If records are unavailable, disclose the gap. Never estimate tokens
   from text. Preserve existing Codex data even when a provider is offline.
3. Normalize by UTC ten-minute bucket, provider, model and role. Keep ordinary
   input, 5-minute and 1-hour cache writes, cache reads and output separate.
   For Anthropic, sum these disjoint counts once. Do not also add the cache
   creation total when using its breakdown. Keep Codex cached-input logic.
4. Estimate USD per request as sum(tokens * applicable USD per million) / 1e6.
   Verify model, date, mode and cache rates at
   https://platform.claude.com/docs/en/about-claude/pricing and record the source.
   Label API equivalent separately from subscription spending. Mark unpriced
   usage unavailable and partial totals explicitly, including daily totals.
5. Merge active intervals across all agents and providers. Count gaps up to
   300 seconds between positive usage events per session. Split at UTC midnight.
   Keep wall time separate. Never sum cumulative snapshots.
6. Integrate with npm run report. Preserve .local/usage/history.csv,
   snapshots.csv and active-seconds.json semantics. Allow safe Claude model IDs,
   update table headings and pricing notes. Publish only aggregates through
   public/progress/summary.json. Verify two runs on identical input give equal
   totals, old history survives and Claude appears by model on phone and desktop.

## Visual pilot - one barber and five metres of Kwong Ming Street

- Freeze expansion. Run npm run dev if needed. Start at http://127.0.0.1:5173/
  using ?start=salon, ?start=alley and ?start=sinkCorner. Capture the baseline
  with npm run capture -- salon. Match camera, weather and time for comparisons.
- Compare real period photos in /progress/#photos and public/references with
  the scene. Use the postman alley and shop interiors. No AI reference photos.
  Record sources, dates and uncertainty. The compact map is interpretive.
- Identify the three largest visible discrepancies. Choose one close-up asset
  first, preferably the barber chair base, fittings and footrest. Inspect the
  existing Blender cushions. Keep the seated customer aligned. Retain Three.js,
  TypeScript and Vite. Use Blender Python, editable source, optimized GLB,
  proper UVs, bevels and material-specific roughness, normals and wear.
- Put reusable assets under components/<category>/<name>/ with dimensions,
  configuration and an isolated preview. Keep placement in world/. Preserve
  interactions, collisions, camera, weather, stories and mobile fallbacks.
- Evaluate contact shadows, shop-sourced bounce and mirror reflections in play.
  Inspect existing offline probes before changing lighting. Rebuild affected
  bakes if needed. Keep the dark alley open to the sky. Avoid blanket grime.
- Compare before and after at walking distance and close up. Measure frame time,
  triangles, draw calls and asset bytes under identical conditions. Disclose
  emulation. Keep only visible gains. Avoid a citywide rewrite or blanket 4K.

## Progress and release

- Use one descriptive commit per finished increment. State the visible change
  in the subject. tools/timeline.py uses first-parent subjects for progress.
  Stage only your files. Check the relevant preview and git diff --check.
- Map changed files to affected cameras in tools/capture-plan.mjs. For new
  views update world/kowloon/starts.ts, tools/capture.mjs, tools/timeline.py,
  progress/report.js and the tools/publish.mjs allowlist. Capture changed
  places only. Release shots go in .local/releases/<full-commit-hash>/.
- Run npm run report for local validation. Check the generated summary and
  /progress/ timeline, references, model totals, daily USD and active time.
  Never hand-edit generated totals or commit private telemetry.
- On this checkout the main hook attempts release every two first-parent
  commits. Check whether it succeeded before retrying. npm run release forces
  a release from clean main. It checks seams, captures, reports, builds,
  deploys via Wrangler and pushes the deployed revision to origin/main.
  Do not force-push. Never publish an empty history from a fresh clone.
- Verify .local/last-release, remote main and https://kowloon.joncastillo.dev/progress/.
  Report hashes, visible improvements, comparison shots, checks, performance,
  active time, tokens and estimated USD by model, missing data and next priority.

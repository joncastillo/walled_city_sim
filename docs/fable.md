# Claude handoff

Read [AGENTS.md](../AGENTS.md) first. Check the working tree, active workers and local release history. Preserve .local/usage and .local/releases. Keep credentials and session logs private.

## Usage

The [usage collector](usage.md) reads both Codex and Claude logs. Check that repeated runs preserve totals, older records and separate cache counts. Verify the model breakdown on desktop and phone. Report missing records and unpriced usage. The Codex account meter cannot measure Claude.

## Salon pilot

Review five metres of Kwong Ming Street. Compare ?start=salon, ?start=alley and ?start=sinkCorner with the [hairdresser references](../world/kowloon/studies/hairdresser/README.md). Follow the [shared review process](textures/common.md).

Start with the barber chair base, fittings and footrest. Check the seated customer, hand clearance, contact shadows and mirror. Compare frame time, triangles, draw calls and asset sizes under matched conditions. State whether the device was emulated.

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
- Follow the [release guide](releases.md). Report the revision, evidence, checks, usage and remaining issues.

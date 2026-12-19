# Compare cabinet wood at medium effort

Use one fresh session per checkout under .local/material-medium.
Use claude-sonnet-5-5, claude-fable-5-2 and gpt-6.3-astra with medium
reasoning effort. Give each the same prompt below. Run one at a time
to avoid GPU contention. The control and trials share game code ffd2002.
Keep the existing texture queue paused.

## Prompt for each model

Read AGENTS.md and ai_automation/material-pilot.md. Run one solo trial
in your assigned checkout. Improve only the wood on the three cabinets
created by the loop at z = .171 in the provisions shop. Find cabinet()
in world/kowloon/kwong-ming/workshop/provisions.ts. Keep the fourth
cabinet, counter, stock, labels and all other objects unchanged.

Use the existing weathered_brown_planks scan for all versions. No Krea,
new image generation, new scan downloads, geometry edits, lighting edits,
camera edits, global material changes or additional agents. Work on
cabinet-local materials and UVs only. Preserve the shared material cache.
Select two independent real reference photographs under the pilot rules.
Record sources. Reference selection is part of this trial.

Use new URLSearchParams(location.search).get('woodTrial') to select:

- Default or A keeps the exact original appearance.
- B improves board scale, grain alignment, repetition and material response.
  Use at least three stable variants from the same scan.
- C uses B plus localized wear. Show where stock slides or hands touch.
  Keep wear out of protected areas. Change nothing else between B and C.

Run the shared capture script from your trial checkout. It copies the common
A frames from the control. Do not enter another trial or change the control.

    node ../../../tools/visual-review/material-capture.mjs B
    node ../../../tools/visual-review/material-capture.mjs C

Use .local/reviews/provisions-wood/B and C as separate attempt folders.
Copy the same target.png and reference.png into each. Follow the pilot
guide to prepare both blind packets using the objects rubric and the
installed source maps. Do not judge your own work. Check all seven frames,
including supplemental Mid. Record any missing checks and any warnings.
Run npm run build and npm run check:seams. Commit only your implementation
on your assigned branch. Return commit, evidence paths, elapsed time,
performance observations and limitations. Stop. No push or deployment.

## Coordinator

Use the shared control in control/.local/reviews/provisions-wood/A.
Compare frame hashes for each before folder. Record exact model, effort,
time, cost where available and interventions. Reject framing or scope drift.
The seven 2560 x 1440 views use fixed poses, story off and 46 fixed steps.
Check night, Mid and Low separately from the High daylight views.

Shuffle the six packets. Follow docs/textures/review.md and run review.py
check on each attempt. Report wins and rubric failures separately. Scores
belong to the preferred set, which may be the control. Compare B and C
blind directly if both win. Compare surviving candidates side by side
against the same control. Report differences in reference choice. Leave
the result unranked if the evidence is insufficient. No automatic merge.

## Reproduce this run

Use four sibling worktrees based on d051209. Name them control, sonnet,
fable and astra on branches bench/material-<name>. Reuse the recorded
branches only if clean and available. Keep original evidence and use
fresh working directories for a repeat. Use the lockfile dependencies,
Chrome and the same GPU. In control run the following once.

    node ../../../tools/visual-review/material-capture.mjs A

Verify the cabinet row is visible in all seven captures. Choose the
same pair of licensed photos for all three authors before the next run.
Record when each author received them. Use a fresh session in each
checkout and pass the prompt section above as one argument. Example
PowerShell commands, one per checkout:

    claude -p $brief --model claude-sonnet-5-5 --effort medium --output-format json
    claude -p $brief --model claude-fable-5-2 --effort medium --output-format json
    codex exec --model gpt-6.3-astra -c 'model_reasoning_effort="medium"' --sandbox workspace-write --json $brief

Set $brief to the same instructions for all three. Use limited edit and
capture permissions. Keep CLI output and private references outside the
public directory. Verify the actual model IDs. Record blocked steps,
coordinator assistance, retries, time and cost separately from review.
A timeout is a failed capture. Preserve the output. Diagnose before
retrying, and recapture affected frames if the implementation changed.

For each author, also review B against C using fresh blind packets.
Keep a separate record of the randomized letters for every pair.
Use the same independent review model in fresh sessions. Run the
standard check, report all failed criteria, and distinguish a preference
from acceptance. Publish only approved screenshots, public evidence and
limitations when requested. Do not include raw transcripts or key files.

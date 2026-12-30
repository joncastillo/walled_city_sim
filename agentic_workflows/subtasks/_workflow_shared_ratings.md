# Workflow rating criteria

Report every overall rating as a whole number from **0 to 100**. For a
configured rubric, the checker submits the required criterion grades on the
0 to 100 scale. Report the arithmetic mean, rounded to the nearest integer.
Save every attempt in the scene database. Keep grades and unrounded scores so
comparisons and acceptance checks use the original evidence. Leave missing
ratings **Unscored**. Use 0 only when the evidence supports a zero rating.

| Workflow | Evidence and criteria | Result |
| --- | --- | --- |
| [Setup](../01_WORKFLOW_SETUP.md) | Agreed scene, period, scope, first test, and open decisions. | Brief agreed or blocked. |
| [Research](../02_WORKFLOW_RESEARCH.md) | Provenance, period and place, source confidence, indexing, and coverage of required views. | Evidence reviewed and gaps resolved or recorded. |
| [Layout](../03_WORKFLOW_LAYOUT.md) | Footprints, dimensions, openings, stairs, routes, clearances, and collision with draft objects in place. | Physical fit and walkable route pass. |
| [Cutouts](../04_WORKFLOW_CUTOUTS.md) | Applicable photo passes, usable crops, linked sightings, region coverage, and tested placement. | Saturation finding per photo and a verified draft route. |
| [Refine](../05_WORKFLOW_REFINE.md) | Matched renders at play distance and close up. Use the object rubric below or the rubric in the claim. | Independent rating out of 100. Track acceptance separately. |
| [Characters](../06_WORKFLOW_CHARACTERS.md) | Photo guide, front, profile, three-quarter, placed scene, clearance, and motion. Use the character rubric below. | Independent rating out of 100 and cast checks before Motion. |
| [Motion](../07_WORKFLOW_MOTION.md) | Skeleton mapping, scale, root motion, foot and hand contacts, interruptions, transitions, and triggers in play. | Required actions and transitions pass. |
| [Audio](../08_WORKFLOW_AUDIO.md) | Approved voice and language, subtitles, cue timing, triggers, interruption, repetition, and mix. | Required cues pass in every supported language. |
| [Lighting](../09_WORKFLOW_LIGHTING.md) | Matched views, shadows, exposure, atmosphere, transitions, target-tier performance, and current bakes. | Required views pass and bakes are current. |
| [Optimize](../10_WORKFLOW_OPTIMIZE.md) | Same route, devices and quality tier. Compare FPS, p50 and p95 frame times, worst frame, and visual and control regressions. | Configured budgets and regression checks pass. |
| [Playtest](../11_WORKFLOW_PLAYTEST.md) | Matched playable views, the whole-scene rubric below, routes, collision, accessibility, interactions and target devices. | Whole-scene rating out of 100 and integration checks. |
| [Feedback](../12_WORKFLOW_FEEDBACK.md) | Reproduce the claim in the relevant place. Check references and records, then retest a fix. | Verified verdict, fix, linked task, or question for the owner. |

Use the configured streak of ties or losses (default three). No score alone ends refinement.
Record the object, lighting and assembled view separately. Use matched evidence for each.
Keep fixed benchmarks and formal reviews on their own rules. A passing
rating still requires the relevant physical, performance and acceptance
checks. [Shared quality checks](_workflow_shared_checks.md#quality-target)

## Refine objects and materials

| Criterion | Check |
| --- | --- |
| Scale | Dimensions, proportions and placement against the reference and nearby objects. |
| Construction | Silhouette, thickness, openings, joints, supports and contact points. |
| Materials | Material response, grain and pattern scale, seams, and visible surface depth. |
| Wear | Damage, dirt and variation where use or exposure explains them. |
| Reflections | Shine and roughness under matched lighting, including when the view moves. |
| Likeness | Match to the actual object. Identify a stand-in and leave likeness unscored if its own reference is unavailable. |
| Color | Likely base finish across references under comparable lighting. |
| Consistency | Fit with nearby objects in a shared wide view while preserving real variation. |

## Characters

| Criterion | Check |
| --- | --- |
| Scale | Measured height and fit in the room. |
| Likeness | Recognizable features in matched views or fit to the approved fictional design. |
| Anatomy | Body and facial proportions and plausible forms. |
| Hair | Hairline, silhouette and fit around the face and clothing. |
| Clothing | Period and role, fit, folds and clearance during movement. |
| Contacts | Feet, hands and body meet the floor or props without visible penetration. |
| Rig | The rig supports blink, speech and action without visible deformation faults. |

## Whole scene

| Criterion | Check |
| --- | --- |
| Placement | Landmarks, objects and openings sit in the right places. |
| Proportions | Buildings, rooms and people share a credible scale. |
| Construction | Geometry, joins and structure hold up in the playable view. |
| Materials | Surfaces read correctly at play distance and close up. |
| Color | Base finishes agree with the evidence and their surroundings. |
| Scene consistency | Neighbouring objects, rooms and views agree under common conditions. |
| Lighting | Exposure, shadows and transitions support the intended scene. |
| Overall likeness | The combined playable view matches the brief and reference evidence. |

## How agents receive the instructions

| Entry point | What reaches the agent |
| --- | --- |
| Repository session | [AGENTS.md](../../AGENTS.md) points to the [workflow index](../WORKFLOW.md) and [Kowloon settings](../../project/docs/scene-workflow.md). The selected stage links to its subtasks. |
| Scene database claim | The [run procedure](_workflow_shared_run.md) says to claim a scoped task. Refine claims supply `quality_criteria`. Character review claims supply `criteria` and required `views`. |
| Contributor helper | The [starter prompt](../../project/public/contribute.py) includes the task title and brief and tells the agent to follow `AGENTS.md`. This claim supplies the contribution task brief. |
| Rented worker | The [worker task templates](../../project/tools/rented-agents/tasks/) direct agents to the shared workflow or the relevant stage and project rules. |

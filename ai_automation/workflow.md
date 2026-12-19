# Run a Kowloon scene from research to play

> Run ai_automation/workflow.md for the provisions shop. Launch the stage agents, refine the scene and review it in play.

Give the coordinator a place or scene and the experience Mei should have there. Follow [AGENTS.md](../AGENTS.md), the [current scope](../docs/plan.md) and the [usage limits](../docs/usage.md). Capture the starting scene from Mei's usual route. Keep exploration playable with the mystery off.

Aim to surpass Koenji Station in Tokyo and Sutro Baths in the finished experience. Use the [benchmark examples](../docs/textures/common.md) for scale, light and detail in motion. Use period Kowloon evidence for what belongs in the scene. Name the specific feature that looks or sounds more convincing and show the comparison. Record anything the samples cannot demonstrate.

## Launch the agents

The coordinator launches one specialist for each stage and a separate reviewer. Give each agent a goal, the accepted inputs, the files it owns and a check it must pass. Use the existing agent runner and workspace. Python scripts can run repeatable captures and benchmarks. Use MCP when several agents need the same external tool or service.

Start stages 0 and 1 together. Technology trials can continue in the background while production uses the accepted tools. Start dependent work when its inputs are ready. Give shared files one writer and queue jobs that need the same GPU. Save experiments, drafts, evidence and the run log in the ignored `.local/` folder. Record the owner, revision, result and next step so another agent can resume.

## Work through the scene

| Stage and owner | Work and acceptance check |
| --- | --- |
| 0. Technology | Research current tools for a specific weakness. Test a promising option against the existing method on the same shot or line. Record versions, quality, frame time or generation time, memory, cost and license as relevant. Adopt it only if the improvement holds in the game and fits the budget. |
| 1. References | Gather dated plans, photos, footage and sound references. Record the source, rights and what each supports. Mark estimates and fictional details. Give the layout agent dimensions and the other agents references for daily work. |
| 2. Layout and light | Build the [room](room.md) at real scale. Walk the route as Mei. Check doors, collisions, sightlines, reach and space to work. Establish daylight and practical lights early. Recheck shadows and bounced light after furnishing. |
| 3. Objects | Build and refine the [objects](assets.md) people use. Check shape, material and wear at arm's length and walking distance. Operate moving parts and test each prop in its actual place. |
| 4. Characters | Refine [people](assets/living.md#people), clothing and faces on the game rig. Check silhouette, joint bends, gaze and breathing at conversation distance. Test the working pose with the actual counter, chair or tool. |
| 5. Story and movement | Give each person a reason to act and a clear response to Mei. Implement the [story triggers](../game/stories/README.md) and [review the movement](movement.md). Watch the whole action at normal speed. Check contact, weight, pauses, interruption and replay. |
| 6. Voice and sound | Direct and compare [voice takes and effects](../docs/create-audio.md). Time lips and actions to the selected take. Place ambience and sounds at their sources. Listen while approaching, leaving and interrupting. Check subtitles, speech clarity and silent play. |

## Review, refine and finish

The reviewer compares the baseline and candidate in shuffled order on the same route. Use video for movement and listen to the final mix for sound. Record a timestamp, the visible or audible fault and the stage that owns it. That agent fixes one cause and reruns the check. Keep the last accepted version if the change loses ground.

The coordinator integrates accepted changes and plays the scene from entry to exit, with the story on and off. Check neighboring spaces, save and reload, and frame time on the target hardware. Run the build, capture the finished route and record any untested device or blocked check. Deliver the revision, evidence and verdict. Follow the [release guide](../docs/releases.md) when publication is requested.

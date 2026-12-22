# Architecture

Keep rendering, reusable assets and scene placement separate. Give each
component a small public API. Use the same dimensions for rendering and
collision. Measure changes on the target device.

See the [project architecture](../docs-project/architecture.md) for module
locations, runtime details and performance checks.

## Modular layout

[Build from the map inward](../ai_automation/subtasks/_workflow_shared_layout.md).
Ground owns the terrain and reserved footprints. Each building owns its
shell and common routes. Follow the [ownership hierarchy](../ai_automation/subtasks/_workflow_shared_layout.md#4-attach-one-module-per-room).
Each room owns its interior walls, finishes, fittings and placements.
Use one file or folder per module and shared anchors for connections.

## Scene automation

[WORKFLOW.md](../ai_automation/WORKFLOW.md) coordinates independent runs.
[SETUP](01_SETUP_how_to_run.txt) saves user answers and decisions by scene.
[CHARACTERS](06_CHARACTERS_how_to_run.txt) supplies verified rigs to MOTION.
The [SQLite tools](DATABASE_how_to_manage.txt) store settings, tasks,
evidence and scores. Assets stay in ordinary folders. Each worker has
a separate checkout and local server. Remote workers can reach the same
database through Cloudflare Tunnel and the authenticated worker API.

The [capture guide](CAPTURE_how_to_run.txt) explains fixed views and
cached crops. [Scoring](SCORING_how_to_review.txt) separates inspection,
saturation, processing, refinement, checker grades and acceptance.
The private view reads SQLite. The public build can use a counts snapshot.

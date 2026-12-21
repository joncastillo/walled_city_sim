# Architecture

Keep rendering, reusable assets and scene placement separate. Give each
component a small public API. Use the same dimensions for rendering and
collision. Measure changes on the target device.

See the [project architecture](../docs-project/architecture.md) for module
locations, runtime details and performance checks.

## Modular layout

[Build from the map inward](../ai_automation/subtasks/_workflow_structure.md).
Ground owns the terrain and reserved footprints. Each building owns its
shell and common routes. Each room owns its fittings and placements.
Use one file or folder per module and shared anchors for connections.

## Scene automation

[WORKFLOW.md](../ai_automation/WORKFLOW.md) coordinates independent runs.
The [SQLite tools](DATABASE_how_to_manage.txt) store settings, tasks,
evidence and scores. Assets stay in ordinary folders. Each worker has
a separate checkout and local server. Remote workers use the API.

The [capture guide](CAPTURE_how_to_run.txt) explains fixed views and
cached crops. [Scoring](SCORING_how_to_review.txt) separates inspection,
saturation, processing, refinement, checker grades and acceptance.
The private view reads SQLite. The public build can use a counts snapshot.

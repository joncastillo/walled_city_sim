# Architecture

Keep rendering, reusable assets and scene placement separate. Give each
component a small public API. Use the same dimensions for rendering and
collision. Measure changes on the target device.

See the [project architecture](../project/docs-project/architecture.md) for module
locations, runtime details and performance checks.

## Modular layout

[Build from the map inward](../agentic_workflows/subtasks/_workflow_shared_layout.md).
Ground owns the terrain and reserved footprints. Each building owns its
shell and common routes. Follow the [ownership hierarchy](../agentic_workflows/subtasks/_workflow_shared_layout.md#4-attach-one-module-per-room).
Each room owns its interior walls, finishes, fittings and placements.
Use one file or folder per module and shared anchors for connections.

## Scene automation

[WORKFLOW.md](../agentic_workflows/WORKFLOW.md) coordinates independent runs.
[SETUP](01_SETUP_how_to_run.txt) saves user answers and decisions by scene.
[CHARACTERS](06_CHARACTERS_how_to_run.txt) supplies verified rigs to MOTION.
The [scene tools](DATABASE_how_to_manage.txt) use a private SQLite service for tasks,
settings, evidence and scores. The same service holds registered assets. Qdrant finds
similar images and descriptions. Workers share these services across
checkouts and run their own local game servers.

The [capture guide](CAPTURE_how_to_run.txt) explains fixed views and
cached crops. [Scoring](SCORING_how_to_review.txt) separates inspection,
saturation, processing, refinement, checker grades and acceptance.
The private view reads the scene database. The public build can use a counts snapshot.

# Build the shared game features once

When building a new interactive project, keep the following features
outside individual scenes. Reuse the host's existing systems. During a
setup interview, record what exists and what is missing. Build only when
the user asks for implementation.

| Feature | Shared behaviour | Scene inputs |
| --- | --- | --- |
| Controls and camera | Movement, looking, touch and camera clearance | Spawn, scale and camera limits |
| Navigation | Collision, floor support and access rules | Routes, barriers, doors and stairs |
| Weather | Time, intensity and precipitation across exposed areas | Roofs, awnings, openings and drainage |
| Quality | Automatic Low on less powerful devices | Asset variants and light budgets |
| Progress | A separate page linked from the game menu | Public milestones, component IDs and images |

## Progress page

Start with three views. Keep them usable when the project has no data.

- **Progress** shows visual milestones with a short caption and date.
- **Checklist** shows the latest stage of each task, including work in
  progress, queued items and blockers.
- **Scoring** joins each component's current score, scale, criteria,
  scorer, acceptance status and generation thumbnails by stable ID.
  Let readers search, filter and open each image at full resolution.

Keep review decisions separate from scores. Show missing scores as
unscored and label historical measurements. Use the project's milestone images and progress fields. Load the archive separately from gameplay.
Document the page route, data sources, update steps and release process
in the host project. Start new projects with empty records.

# Improve frame times

Use the [measurement procedure](_workflow_shared_checks.md#measure-performance).
Follow the host project's route and device notes. Compare the same
camera turns, interactions, lighting, resolution and actual quality tier.
Test cold loading separately. Collect counters without recording video.

- If draw calls dominate, instance repeated geometry or batch static
  meshes by visible area. Preserve picking, collision and moving parts.
- If triangles dominate, simplify distant meshes and add levels of
  detail. Cull hidden rooms only after checking doors and sightlines.
  Compare the same approach, full turn and upward view with and without
  room visibility. Check both sides of doors, windows and roof openings.
- If resolution changes help, profile overdraw, shadows and screen
  effects. Bake static lighting where suitable. Keep moving shadows.
- For memory pressure, reuse textures, right-size maps and release
  unused resources. [Build by floor](_workflow_shared_build-by-floor.md) so far
  floors take no memory. For spikes, inspect shader compilation, allocations
  and repeated scene traversal. Profile scripts separately from GPU work.

Change one measured cause at a time. Repeat the route on both devices.
Compare matched crops and nearby views for lost detail, popping and
color changes. Check movement, interaction and audio timing. Revert
regressions. Record failed trials and remaining causes in the scene database.

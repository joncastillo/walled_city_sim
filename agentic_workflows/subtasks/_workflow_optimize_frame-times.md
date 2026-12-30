# Improve frame times

## Before you start

Use the [measurement procedure](_workflow_shared_checks.md#measure-performance).
Follow the host project's route and device notes. Compare the same
camera turns, interactions, lighting, resolution and actual quality tier.
Test cold loading separately. Collect counters without recording video.

## Steps

- If draw calls dominate, instance repeated geometry or batch static
  meshes by visible area. Preserve picking, collision and moving parts.
- If triangles dominate, simplify distant meshes and add levels of
  detail. Cull hidden rooms only after checking doors and sightlines.
  Compare the same approach, full turn and upward view with and without
  room visibility. Check both sides of doors, windows and roof openings.
- If resolution changes help, profile overdraw, shadows and screen
  effects. Bake static lighting where suitable. Keep moving shadows.
- For memory pressure, reuse textures, right-size maps and release
  unused resources. [Load floors on demand](_workflow_shared_build-by-floor.md)
  to reduce memory use. For spikes, inspect shader compilation, allocations
  and repeated scene traversal. Profile scripts separately from GPU work.

Change one measured cause at a time. Repeat the route on both devices.
Compare matched crops and nearby views for lost detail, popping and
color changes. Check movement, interaction and audio timing. Revert
regressions. Record failed trials and remaining causes in the scene database.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Baseline | Compare the same route, device and quality settings. Report cold loads separately. |
| Timing | Record before and after frame times, including p50, p95 and the worst frame, against the project budget. |
| Regressions | Compare matched views, controls, audio and interactions. Record failed trials and untested devices. |

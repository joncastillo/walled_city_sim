# Build a reusable component

## Before you start

Keep project details outside shared code. Reuse an existing factory when it fits.
[Record the current design](_workflow_shared_object-review.md) before
generating a replacement. Compare it to the exported candidate at the same scale.

## Steps

### Ownership and dependencies

Split a complex object only where parts can be built and tested independently.
For a bus, the assembly owner sets the wheelbase, axle centres, door openings
and seat mounts. Other owners can refine a wheel, a door or a seat in
separate files. Build one reusable wheel and instance it. The assembly
owner checks wheel travel, door clearance, passenger access and lighting
on the complete vehicle before accepting the parts.

Keep reusable geometry, materials and behaviour separate from scene
placement, dialogue and controls. Use the project's units and conventions.
Store source scans separately from derived maps. Record the source and scale.

### Implement the smallest useful interface

1. Reuse the repository's existing factory convention. A static prop can
   return a group of meshes. An animated assembly can return its root plus
   methods for the behaviors it supports. Do not require an update loop
   for static objects. Reuse temporary vectors inside animation loops.
2. Accept dimensions in documented units, a stable seed and relevant options.
   Pass in dependencies such as a material provider, power level, target,
   anchor transform or clock. Do not read a specific URL, global player
   or world coordinates inside the reusable implementation.
3. Build around a documented local pivot. Put child pivots on real joints.
   Expose named sockets such as seat, handle, grip or outlet. Compute mesh,
   collider, interaction reach and swept bounds from the same dimensions.
4. Share immutable maps and geometry. Clone only the state that changes.
   Keep wear tied to local coordinates. Feed rainfall, gravity and light
   from the caller. Cache by stable inputs including tier. Keep per-instance
   random sequences independent of traversal order and camera movement.
5. Keep one owner per texture, geometry, event listener and animation mixer.
   Release instance resources on removal. Never dispose a shared map while
   another instance uses it. Unload and reload to check for stale state.
6. If a reusable behavior needs saving, serialize a stable ID and minimal
   state. Handle absent old fields with defaults. Never serialize GPU
   objects or depend on a global index. Keep narrative flags outside.

### Prove reuse

For placement alone, leave the shared design unchanged. If a change
could leak state between instances, use two existing placements with
different rotations or finishes. Change or remove one and check the other.
Avoid building a separate demo when the scene already shows the issue.

Keep imports independent of the scene. [Measure cost](_workflow_shared_checks.md#measure-performance) when required.
Report any untested reuse or device.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Interface | Check documented units, pivot and options. Verify the component can load without scene-specific imports. |
| Independence | Where state can leak, change or remove one instance and check the other still works. |
| Resources | Verify that removal releases private resources and preserves shared ones. Record untested cases. |

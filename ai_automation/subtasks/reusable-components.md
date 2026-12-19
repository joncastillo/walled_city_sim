# Build a reusable component

Keep project details outside shared code. Reuse an existing factory when it fits.

## Ownership and dependencies

Split a complex object only where parts can be built and tested independently.
For a bus, the assembly owner sets the wheelbase, axle centres, door openings
and seat mounts. Other owners can refine a wheel, a door or a seat in
separate files. Build one reusable wheel and instance it. The assembly
owner checks wheel travel, door clearance, passenger access and lighting
on the complete vehicle before accepting the parts.

Keep reusable geometry, materials and behaviour separate from scene
placement, dialogue and controls. Use the project's units and conventions.
Store licensed source scans separately from derived maps. Record scale
and rights. Keep private originals out of distributable assets.

## Implement the smallest useful interface

1. Reuse the repository's existing factory convention. A static prop can
   return a group of meshes. An animated assembly can return its root plus
   methods for the behaviors it supports. Do not require an update loop
   for static objects. Reuse temporary vectors inside animation loops.
2. Accept dimensions in documented units, a stable seed and relevant options.
   Pass in dependencies such as a material provider, power level, target,
   anchor transform or clock. Do not read a specific URL, global player
   or world coordinates inside the reusable implementation.
3. Build about a documented local pivot. Put child pivots on real joints.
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

## Prove reuse

For a new or changed shared component, test two placements with different
rotations, seeds and finishes. Move or remove one and reload the other.
Check bounds, anchors, shadows, map orientation and saved state in play.
Use a local preview if needed. For a placement-only edit, check the
affected scene directly.

Check imports for reverse dependencies and [measure the cost](../WORKFLOW.md#measure-performance).
Report any untested reuse or device.

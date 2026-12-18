# Build an asset once and place it twice

Read [the run guide](../assets.md) first. Keep the current project usable
at every step. Treat a feature as reusable only after testing another use.

## Ownership and dependencies

- engine/ owns generic rendering, animation, collision queries, resource
  lifetimes and quality selection. Never import a place, character or story.
- public/surfaces/<scan-id>/ owns licensed runtime scan images only.
  [Scan metadata](../../materials/scan-catalog.ts) describes files and scale.
  Never put a scan in an individual prop folder or edit its pixels in place.
- materials/ owns surface response and reusable effects. Supply maps,
  scale and local wear parameters. Keep generated or painted variations
  separate from scans. Store private originals and UV guides outside public/.
- components/<category>/<slug>/ owns mesh, local materials, rig, bounds,
  colliders, attachments and behavior. Export through index.ts. Document
  units, pivot, forward axis, options, defaults, dependencies, events,
  required maps, quality variants and a working preview in README.md.
- world/<project>/ owns placement, period, local brands, reference evidence,
  weather exposure, routing and shared building measurements. For Kowloon
  use the relevant plan.ts for both rendering and collision.
- game/stories/ owns consequences and dialogue. apps/ connects controls,
  camera and lifecycle. A reusable asset must work without either layer.

## Implement the smallest useful interface

1. Reuse the repository's existing factory convention. A static prop can
   return a Three.js group. An animated assembly can return its root plus
   methods for the behaviors it supports. Do not require an update loop
   for static objects. Avoid a new base class for every asset.
2. Accept dimensions in metres, a stable seed and relevant options.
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

Build a neutral preview using the existing renderer and two placements.
Keep previews local. Use one supplied asset twice with different rotations,
seeds and finishes. Move or animate one without changing its neighbor.
Remove one and reload the other. Check bounds, anchors, shadows, material
orientation, save state and memory. Repeat in the production scene.

Inspect imports for reverse dependencies. Compare downloads, draw calls,
triangles, frame times and texture allocation with the same baseline.
Record device, browser, resolution, tier, warm-up, sample interval and
median and slow-frame times. Check cold loading separately. Do not call
a desktop resize a phone test. Report a single-use prototype honestly if
the second placement or device could not be checked.

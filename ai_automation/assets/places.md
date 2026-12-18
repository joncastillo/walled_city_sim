# Buildings, environments and light

For a room, follow [room.md](../room.md) to choose the scope and run the object and lighting steps.

Use the [contract](contract.md). Start with one connected route. Keep a
reference camera at walking height and a second at the closest usable view.

## Assemble a place

1. Establish metre scale, levels, boundaries, drainage, openings, sightlines
   and navigation from the project plan. Document historical evidence and
   uncertainty separately. Keep speculative studies relocatable.
2. Define the floor, structure, trim, utilities, fixtures and removable
   contents in order. Assign one owner to every join. Fit openings and
   connected services from shared anchors. Keep space for doors, people,
   moving parts and camera clearance.
3. Test entry, stopping, turning, steps and exit in both directions before
   dressing. Check adjacent floors, rooms above and below, collision and
   line of sight. Reuse a wall bay, doorway or shelf in a second layout.
   Keep the layout independent of narrative and optional interactions.
4. Align repeating maps in metres across connected surfaces. Separate
   physical construction joints from UV seams. Trace leaks to real sources.
   Feed weather exposure into local roughness and dampness. Keep sheltered
   interiors dry except at identified leaks or tracked water.
5. For vegetation, sample plausible growth sites. Vary age, branching,
   density and orientation by stable seed. Anchor wind movement at roots.
   For water, align surface, flow and reflection with slope and boundaries.
   For particles, check emission, occlusion, lifespan, pause and removal.
6. Inspect long views for repetition and discontinuities on tier changes.
   Check adjacent materials in motion. Batch static copies by compatible
   material and visibility where measured draw cost warrants it. Keep
   interactive instances addressable. Verify unloading frees local resources.

## Lighting

Read the [lighting guide](../../docs/textures/lighting.md) and the
[bake notes](../../engine/lighting/README.md). Separate sky, powered
fixtures, practical emitters and reflected light. Check openings and
power states before compensating with exposure.

- Inspect grey geometry, normals and wall thickness. Trace leaks and
  implausible shadows to an actual emitter or opening. Check direct light,
  then indirect response, then reflections and camera adaptation.
- Keep people, animals, doors, carried objects and moving mechanisms out
  of static bakes. Set userData.excludeFromBake on the correct subtree.
  Test dynamic shade at rest and after moving. Test pickup and switch-off.
- Build after changes to fixed geometry, finishes, lamps or openings.
  Verify the affected lightmaps and metadata together. Recheck affected
  neighbors, reflections and Low fallbacks. Never ship a diagnostic toggle
  as the only way to see a gain.
- Match approach, doorway crossing, interior, contact, night and Low.
  Include wet and dry and bounce on and off where supported. Record the
  same walk with exposure settling. Inspect moving people under both light
  sources and check the playable scene on a phone.

## Critique and repeat

For an authorized iterative run, give an independent reviewer anonymous
short clips of the same path and a real comparison reference. Ask which
visible cues break realism first. Require the frame, location, physical
reason and confidence. Do not reveal the author or desired answer.

Turn each supported observation into one test. For example, if a chair
floats, check leg contact before increasing shadow strength. If paving
repeats across a corner, inspect the mapping scale before repainting.
Re-render the failed view and a neighboring control. Keep a change only
if it survives normal play and the fixed review gates. Stop at the run
limit or when there is no testable improvement. A reviewer believing a
render is real does not establish historical accuracy or physical scale.

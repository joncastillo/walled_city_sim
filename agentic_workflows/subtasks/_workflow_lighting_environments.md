# Buildings, environments and light

## Before you start

Use the [contract](_workflow_shared_reusable-components.md). Start with one connected route. Keep a
reference camera at walking height and a second at the closest usable view.

## Steps

### Assemble a place

1. Establish the project's units, levels, boundaries, drainage, openings, sightlines
   and navigation from the project plan. Document historical evidence and
   uncertainty separately. Keep speculative studies relocatable.
2. Define the floor, structure, trim, utilities, fixtures and removable
   contents in order. Assign one owner to every join. Fit openings and
   connected services from shared anchors. Keep space for doors, people,
   moving parts and camera clearance.
3. [Check passage and boundaries](_workflow_shared_room-layout.md#check-passage-and-boundaries)
   before dressing. Include adjoining floors and outside edges.
   Share dimensions across repeated openings.
   Keep the layout independent of narrative and optional interactions.
4. Align repeating maps in metres across connected surfaces. Separate
   physical construction joints from UV seams. Trace leaks to real sources.
   Feed weather exposure into local roughness and dampness. Keep sheltered
   interiors dry except at identified leaks or tracked water.
   Give connected outdoor areas one weather state. Cover the full
   exposed route with rain, including junctions and the far ends of roads.
   Use shelter to interrupt rain. Avoid visible gaps between particle areas.
5. For vegetation, sample plausible growth sites. Vary age, branching,
   density and orientation by stable seed. Anchor wind movement at roots.
   For water, align surface, flow and reflection with slope and boundaries.
   For particles, check emission, occlusion, lifespan, pause and removal.
6. Inspect long views for repetition and discontinuities on tier changes.
   Check adjacent materials in motion. Batch static copies by compatible
   material and visibility where measured draw cost warrants it. Keep
   interactive instances addressable. Verify unloading frees local resources.

### Lighting

Separate sky, powered fixtures, practical emitters and reflected light.
Check openings and power states before compensating with exposure.

- Match each fixture light to a visible fitting. Take the bake's lights and
  the scene's fittings from one list. Give each fitting its own light,
  within the phone light budget.
- Bake contact shadows under fixed furniture.
- Inspect grey geometry, normals and wall thickness. Trace leaks and
  implausible shadows to an actual emitter or opening. Check direct light,
  then indirect response, then reflections and camera adaptation.
- Keep people, animals, doors, carried objects and moving mechanisms out
  of static bakes.
  Test dynamic shade at rest and after moving. Test pickup and switch-off.
- Trace one surface from the bake input to the material in the viewer.
  Check which meshes receive light and which cast shadows. Compare the
  same view with and without the bake. Watch for double lighting.
- If using baked light, rebuild only affected data after fixed surfaces
  or lights change. Refresh reflection probes if their surroundings change.
- Pick the view that shows the fault. For adaptation, watch one doorway
  crossing. For wetness, compare the same surface wet and dry. For light
  on a moving person, follow them between the two sources. Use the full
  set only for a required lighting review.

If a chair floats, check leg contact before increasing shadow strength.
If paving repeats across a corner, inspect mapping scale before repainting.
Compare the failed view and a neighbouring control within the
[review limits](_workflow_shared_run.md).

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Structure | Check openings, drainage, weather exposure and adjoining surfaces along the route. |
| Lighting | Compare the affected view and a nearby view. Trace leaks or duplicate lighting to a source. |
| Playback | Test moving shadows, switches and affected bakes. Record the device and quality tier. |

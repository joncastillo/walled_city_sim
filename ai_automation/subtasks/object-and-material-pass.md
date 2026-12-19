# Check shape and materials in play

Work on the named asset, room inventory or assigned queue range. Refine
the shared design, then inspect every placement. A batch boundary is a
reporting point. Continue through the scope, skipping blocked items.
Keep pilots out of the production queue.

## Object realism pass

In [autonomous realism mode](../WORKFLOW.md#autonomous-realism-mode),
stay with one object from the first reference to the final in-game view.
For a focused test, change only what the brief permits.

1. **Set the target.** Name the object, reference views, normal viewing
   distance and performance budget if known. Save the initial render.
   Use a neutral close-up to isolate details and a fixed view in the scene
   to judge whether they matter. Reuse the scene owner's
   [Blender comparison](blender-reference.md) when available. Model
   complex parts in Blender and check the exported result in place.
2. **Compare.** Inspect both views beside the reference. Check scale and
   proportions, construction, material response, wear, reflections and
   overall likeness. Record where the most distracting difference appears.
3. **Refine.** Choose one cause and use the steps below. Render again at
   the same angle and lighting. Check a second angle and any moving parts.
   Compare with the best version and the photo. Keep the change only if
   it helps in play without a regression.
4. **Repeat on this object.** After two consecutive misses on one defect,
   park that defect and try another supported improvement on the same
   object. Carry counts across handoffs. Stop when the target is met,
   further gains lack evidence, work is blocked or the run limit is reached.
5. **Hand back the result.** Inspect the assembled scene, repeated copies,
   contact, lighting and performance. Return the best commit, measurements,
   remaining faults and next action. Record a plateau as unfinished if the
   target is still unmet. Release the claim before taking another object.

### Record the comparison

Use the project's scoring rubric first. Otherwise rate each visual criterion
above from 0 to 5. Use 0 for missing evidence, 1 for broken, 2 for artificial,
3 for visible flaws, 4 for convincing and 5 for a close photographic match.
Record the scorer, view, before and best scores and a visible reason for
each change. Label self-review. Keep frame time and loading measurements
separate. A higher score alone cannot establish a photographic match.

## Choose the relevant guide

Find the factory, materials, callers and interactions first. Check the
[component boundaries](reusable-components.md) before changing shared code.
For a driver in a bus, check the person and vehicle separately, then test
the seated pose in the cab.

| Subject | Recipe | Evidence |
| --- | --- | --- |
| Character action or handoff | [Movement](character-motion-review.md) | matched video clips |
| Face, eyes, hair, person, clothing | [People](people-and-animals.md#people) | faces for heads, objects for garments |
| Animals and animated creatures | [Animals](people-and-animals.md#animals) | objects plus motion |
| Vehicles, machines, hinges and appliances | [Mechanisms](vehicles-machines-and-props.md#mechanisms) | objects plus motion for moving parts |
| Packaging, food, furniture, signs and textiles | [Everyday items](vehicles-machines-and-props.md#everyday-items) | objects |
| Architecture, paving, vegetation, water and effects | [Places](environments-and-lighting.md) | objects for individual assets |
| Rooms, streets, exposure and light transport | [Places](environments-and-lighting.md#lighting) | lighting for the final light pass |

## Fix the first visible problem

1. Capture the starting view. Use two independent real references. Record
   their source, rights, scale and any estimates. Keep private inputs local.
2. Check the grey model for silhouette,
   depth, support, moving parts and contact. Fix pivots and UV stretch
   before painting. Reuse existing maps where they still fit.
3. Choose a matching scan, authored graphic or existing material. Use the
   project material tools for fine relief and finish.
   Hold camera, mesh and light still. Check colour alone, then add normals
   and roughness separately. A printed stain should stay flat.
4. Generate artwork only when authorized. Review each candidate against
   the guide image, seams, lettering and repeat pattern before installing.
   Check the selected painting under the scene lighting.
5. Check close up, in side light and at the intended viewing distance.
   Test interaction, repeated placements and supported quality settings.
   Record shape, material and integration separately. A surface test
   alone cannot clear a whole object.

Save each attempt separately. Record inputs, settings, checks and verdict.
Use the project's review process and the [run limits](../WORKFLOW.md#when-to-stop).

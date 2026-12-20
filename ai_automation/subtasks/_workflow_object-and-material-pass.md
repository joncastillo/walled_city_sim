# Check shape and materials in play

Work on the named asset, scene inventory or assigned tasks. Refine
the shared design once. Group identical placements and inspect exceptions
such as different scale, support or lighting. A batch boundary is a
reporting point. Continue through the scope, skipping blocked items.
Keep experiments separate from production assets.

## Object realism pass

In [autonomous realism mode](../WORKFLOW.md#autonomous-realism-mode),
stay with one object from the first reference to the final in-game view.
Use the [quality target](../WORKFLOW.md#quality-target) for the in-game
result. For a focused test, change only what the brief permits.

1. **Set the target.** Name the object, reference views, normal viewing
   distance and performance budget if known. Save the initial render.
   Use a neutral close-up if needed to isolate details and a fixed view in the scene
   to judge whether they matter. Reuse the scene owner's
   [Blender comparison](_workflow_blender-reference.md) when available. Model
   complex parts in Blender and check the exported result in place.
2. **Compare.** Inspect the matched view beside the reference. Check scale and
   proportions, construction, material response, wear, reflections and
   overall likeness. Record where the most distracting difference appears.
3. **Refine.** Choose one cause and use the steps below. Render again at
   the same angle and lighting. Change the angle if depth or motion is unclear.
   Compare with the best version and the reference. Keep the change only if
   it helps in play without a regression.
4. **Repeat on this object.** After five tries in a row without a gain on one
   defect ([count the tries](../WORKFLOW.md#count-the-tries)),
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
3 for visible flaws, 4 for convincing and 5 for a close match to the brief.
Record the scorer, view, before and best scores and a visible reason for
each change. Label self-review. Keep frame time and loading measurements
separate. Inspect the actual result even when the score improves.

## Choose the relevant guide

Find the factory, materials, callers and interactions first. Check the
[component boundaries](_workflow_reusable-components.md) before changing shared code.
For a driver in a bus, check the person and vehicle separately, then test
the seated pose in the cab.

| Subject | Recipe | Evidence |
| --- | --- | --- |
| Character action or handoff | [Generate movement](_workflow_character-motion-generation.md) | timing, contact and release |
| Face, eyes, hair, person, clothing | [People](_workflow_people-and-animals.md#people) | expressions and garment fit |
| Animals and animated creatures | [Animals](_workflow_people-and-animals.md#animals) | rest and movement |
| Vehicles, machines, hinges and appliances | [Mechanisms](_workflow_vehicles-machines-and-props.md#mechanisms) | clearances through a full cycle |
| Packaging, food, furniture, signs and textiles | [Everyday items](_workflow_vehicles-machines-and-props.md#everyday-items) | close and placed views |
| Architecture, paving, vegetation, water and effects | [Places](_workflow_environments-and-lighting.md) | boundaries and moving views |
| Rooms, streets, exposure and light transport | [Places](_workflow_environments-and-lighting.md#lighting) | transitions and shadows |

## Fix the first visible problem

1. Reuse the starting view and [crop notes](_workflow_visual-extraction.md)
   when available. Follow the project's reference rules. Record source,
   rights, scale and estimates. Keep private inputs local.
2. Check the grey model for silhouette,
   depth, support, moving parts and contact. Fix pivots and UV stretch
   before painting. Reuse existing maps where they still fit.
3. For repeating surfaces, build the pattern in code at real scale and
   share it across placements. Bake expensive detail once. Keep an existing
   material or licensed scan when it already works.
4. For distinctive artwork the pattern cannot supply, use a cleared image
   or the project's approved painting tool. Check lettering and seams.
   With the camera and light fixed, add colour, normals and roughness in
   turn. A printed stain should stay flat.
5. Check close up, in side light and at the intended viewing distance.
   Test interaction, repeated placements and supported quality settings.
   Record shape, material and integration separately. A surface test
   alone cannot clear a whole object.

Save each attempt separately. Record inputs, settings, checks and verdict.
Use the project's review process and the [run limits](../WORKFLOW.md#when-to-stop).

## Choose the surface maps

Keep ink, lettering and freckles in base colour. Use geometry when the
outline changes. Use height or a normal map for small dents. Turn the
light across the surface to check that a dent slopes inward.

Use roughness for the width of a highlight and metalness for exposed
metal. Paper stays nonmetallic. For a linear glossiness map, roughness
is one minus glossiness. Specular strength measures something different.
Keep colour in sRGB and normals and roughness in linear data.

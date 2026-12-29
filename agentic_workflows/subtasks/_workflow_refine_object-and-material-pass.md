# Check shape and materials in play

Work on the named asset, scene inventory or assigned tasks. Refine
the shared design once. Group identical placements and inspect exceptions
such as different scale, support or lighting. A batch boundary is a
reporting point. Continue through the scope, skipping blocked items.
Keep experiments separate from production assets.

## Object realism pass

During [visual refinement](_workflow_shared_checks.md#visual-refinement),
stay with one object from the first reference to the final in-game view.
Use the [quality target](_workflow_shared_checks.md#quality-target) for the in-game
result. For a focused test, change only what the brief permits.

1. **Set the target.** Name the object, reference views, normal viewing
   distance and performance budget if known. Save the initial render.
   Use a neutral close-up if needed to isolate details and a fixed view in the scene
   to judge whether they matter. Reuse the scene owner's
   [Blender comparison](_workflow_shared_blender-reference.md) when available. Model
   complex parts in Blender and check the exported result in place.
2. **Checker comparison.** Use the current checker findings. If missing,
   have the checker inspect the matched view and reference for scale and
   proportions, construction, material response, wear, reflections,
   color, scene consistency and overall likeness. Record the main defect.
3. **Refine.** Choose one cause and use the steps below. Render again at
   the same angle and lighting. Change the angle if depth or motion is unclear.
   Submit the render directly to the checker. Use the returned findings
   for the next edit. Keep required in-game regression tests.
4. **Repeat on this object.** [Count checker scores](_workflow_shared_checks.md#count-the-tries).
   Finish the cutout after three consecutive ties or declines against
   the best. Restore the best version and carry counts across handoffs.
5. **Hand back the result.** Inspect the assembled scene, repeated copies,
   contact, lighting and performance. Return the best commit, measurements,
   remaining faults and next action. Keep below-target objects provisional. Release the claim before taking another object.

### Record the comparison

Only the checker grades the render. Use the project's rubric first.
Otherwise rate each visual criterion
above from 0 to 100. Leave missing evidence unscored. Use 0 for a required
feature visibly absent, 20 for broken, 40 for artificial,
60 for visible flaws, 80 for convincing and 100 for a close match to the brief.
Record the scorer, view, before and best scores and a visible reason for
each change. Keep frame time and loading measurements separate.

## Choose the relevant guide

Find the factory, materials, callers and interactions first. Check the
[component boundaries](_workflow_shared_reusable-components.md) before changing shared code.
For a driver in a bus, check the person and vehicle separately, then test
the seated pose in the cab.

| Subject | Recipe | Evidence |
| --- | --- | --- |
| Character action or handoff | [Generate movement](_workflow_motion_generation.md) | timing, contact and release |
| Face, eyes, hair, person, clothing | [People](_workflow_characters_people-and-animals.md#people) | expressions and garment fit |
| Animals and animated creatures | [Animals](_workflow_characters_people-and-animals.md#animals) | rest and movement |
| Vehicles, machines, hinges and appliances | [Mechanisms](_workflow_shared_vehicles-machines-and-props.md#mechanisms) | clearances through a full cycle |
| Packaging, food, furniture, signs and textiles | [Everyday items](_workflow_shared_vehicles-machines-and-props.md#everyday-items) | close and placed views |
| Architecture, paving, vegetation, water and effects | [Places](_workflow_lighting_environments.md) | boundaries and moving views |
| Rooms, streets, exposure and light transport | [Places](_workflow_lighting_environments.md#lighting) | transitions and shadows |

## Fix the first visible problem

1. Reuse the starting view and [crop notes](_workflow_cutouts_visual-extraction.md)
   when available. Record the source, scale and estimated dimensions.
2. Check the grey model for silhouette,
   depth, support, moving parts and contact. Fix pivots and UV stretch
   before painting. Reuse existing maps where they still fit.
   Step sideways in the game. Check that a projecting edge hides or reveals
   the surface behind it. Look for gaps where the object meets its support.
3. Search the project's existing materials first. Make a new map only
   when none fits. Reference shared maps from the model. Do not pack
   copies into each file.
   For repeating surfaces, build the pattern in code at real scale and
   share it across placements. Bake expensive detail once. Keep an existing
   material or scan when it already works.
   Where the photo shows a repeating pattern, count repeats between two
   landmarks, such as tiles across a doorway. Compare the same span in game.
4. For distinctive artwork the pattern cannot supply, use a reference image
   or the project's approved painting tool. Check lettering and seams.
   With the camera and light fixed, add colour, normals and roughness in
   turn. A printed stain should stay flat.
5. Check close up, in side light and at the intended viewing distance.
   Defects such as pits and peeling must show relief, not only colour.
   Test interaction, repeated placements and supported quality settings.
   Record shape, material and integration separately. A surface test
   alone cannot clear a whole object.

Save each attempt separately. Record inputs, settings, checks and verdict.
Use the project's review process and the [run limits](_workflow_shared_run.md).

## Choose the surface maps

Keep ink, lettering and freckles in base colour. Use geometry when the
outline changes. Use height or a normal map for small dents. Turn the
light across the surface to check that a dent slopes inward.

Use roughness for the width of a highlight and metalness for exposed
metal. Paper stays nonmetallic. For a linear glossiness map, roughness
is one minus glossiness. Specular strength measures something different.
Keep colour in sRGB and normals and roughness in linear data.

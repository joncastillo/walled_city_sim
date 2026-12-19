# Check shape and materials in play

Work on the named asset, room inventory or assigned queue range. Check
each distinct design once, then inspect every placement. A batch boundary
is a reporting point. Continue through the scope, skipping blocked items.
Keep pilots out of the production queue.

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

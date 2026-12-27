# Build and review an object

Read [common instructions](common.md) first. Work on the assigned object.
When working alone, resume the requested object or choose a ready,
unclaimed item in scope from the scene database. Repeat the [object realism pass](../../../agentic_workflows/subtasks/_workflow_refine_object-and-material-pass.md#object-realism-pass)
until the checker stopping rule applies. Track the target separately.

## Check shape and materials together

For a full scene, use the [room layout guide](../../../agentic_workflows/subtasks/_workflow_shared_room-layout.md) once per room. For each object, record what changed or passed in each step.

1. Find the actual mesh, material and placement. Match the target photo's camera. Compare dimensions against a door, hand or other known feature.
2. Inspect the shape from the front, side and a low angle. Model visible depth, cutouts, thickness, supports, fasteners and edge bevels. Check pivots and clearances. Test moving parts before painting them. See the [bus example](#vehicles-and-machines).
3. Reuse good scans and artwork. Fit the UVs to the finished parts. Keep lettering flat. Use normals for shallow relief and roughness for shine. Replace fake shadows and marks tied to old edges. [Map tools](../../tools-project/materials/README.md) generate surface maps only.
4. Place damage where it happened. Water starts at a leak. Hands polish a latch. Sheltered paint stays intact. Keep the same physical scale across variants.
5. Inspect a tiled surface in a 3 by 3 grid. For props, inspect the whole group from both ends of the path. Change any repeated feature you can spot twice at a glance. Keep lettering upright and grain and drips correctly oriented.
6. Verify the assembled object in its actual placement. Check the nearest view, contact with the floor, collision and neighbouring copies. Leave the row open if construction or material checks fail.

## Make repeated stock look handled

Group matching products, then vary the gaps, depth and stack heights.
Leave a few spaces where someone took an item. Let nearby packs sit
flat or turn sideways. Keep some rows tidy. Use a stable seed so a
return visit shows the same arrangement. Check support, clearance and
the view from the aisle before adding more clutter.

## Example: rubbish in the arrival passage

Check components/props/rubbish and passageTips in world/kowloon/ground/south/walk/plan.ts. The four existing mixes cover household, market, paper and building waste. Inspect the bags and scraps within each mix.

- Vary bag fullness, knots, folds, torn edges, stains and wetness. Make separate surface variants for plastic, paper and sacks wherever they repeat.
- Change the pile outline, spacing and contents. Mix loose leaves near a market stall or broken masonry near repairs. Avoid scattering the same distinctive object twice.
- A rotated or recoloured copy still reads as a duplicate if the dents or scraps match. Keep the walking path clear.

## Capture and judge

Frames: walk close grazing group night low

Capture daylight at walking height, close up and at an angle. Show neighbouring copies in group.png. For a unique prop include its surroundings. Repeat the walk at night and on Low. Test moving parts twice.

For bare cement, face the east skyline. The normal flyover faces west. Aim from (skyline.x - 13, 29, skyline.z + 1) at (skyline.x, 30, skyline.z) to check the top storeys.

- [ ] likeness - Compare the outline, scale, colour, construction and wear to target.png. Name the closest match and biggest difference.
- [ ] variation - For repeated assets, compare three placements in group.png. They can share a base texture. No obvious repeated stains, folds, cutouts, debris arrangements or mirrored text. Factory parts can share a design.
- [ ] construction - Thickness, fasteners, joints, bevels, weight and supports make sense at actual scale. No floating, clipping or painted-on recesses. Check depth from the side.
- [ ] material - The material is identifiable in diffuse and grazing light. Highlights follow the view. Glass, enamel, wood and exposed metal have distinct responses where present.
- [ ] mapping - Grain, mortar and weave fit nearby physical landmarks. No UV stretch, mirrored lettering, obvious tile landmarks, seams, sparkle or relief from printed detail.
- [ ] history - Wear follows touch, friction, repairs, shelter and gravity. Smooth protected areas remain. No uniform dirt filter, generic grunge or inappropriate modern finish.
- [ ] integration - Contact, cast shadows, wetness and reflections agree with adjacent objects and the light source. No baked highlights, bright outlines or crushed detail.
- [ ] use - The object reads at walking distance, fits the period and survives the closest allowed view. Moving parts stay aligned or static joins stay continuous through a camera move.
- [ ] tiers - Low preserves silhouette, readable signs and material identity. No new blur, broken normals or distracting aliasing. Record the Mid check in the run notes.

## Vehicles and machines

Use the double-decker as a test. Match one wheel, a doorway and a window to photos of the same bus type. Check their size against the body before repeating them.

1. Model the silhouette and the gaps that reveal depth. Recess the door steps and window glass. Add rounded frames, rubber seals, sliding channels, hinges, handles and the metal lip at each opening.
2. Round the tyre shoulders. Give the rim depth, cut the vents and add the hub, bolts and valve. Model the large tread grooves. Use a repeating normal for fine cuts and raised sidewall lettering. Check wheel rotation and road contact.
3. Paint the livery and destination signs at readable scale. Keep the glass, seals, paint, exposed metal and tyres on separate materials. Keep reflections live. Check the five projections in `engine-project/drape.ts` for seams and unwanted paint on fittings.
4. Use local normal and roughness maps for stamped panels, scratches, rain tracks and polished edges. Keep dirt near drains, seams and wheel spray. Vary wear between repeated windows.
5. Walk around the near side and watch the bus pass in daylight and wet night light. Save a close view of the door, wheel and window in grazing light. Check High, Mid and Low. Simplify distant geometry after the close views pass.

For scanned finishes, record the licence and repeat width in the
[scan catalogue](../../materials/scan-catalog.ts) and [credits](../../materials/CREDITS.md).
Keep the original under `.local/scans/<id>/` and use the same crop for every channel.

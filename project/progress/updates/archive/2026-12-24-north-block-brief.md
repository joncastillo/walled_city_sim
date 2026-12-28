# North-block brief (December 2026)

**Paused (owner, 2026-12-24).** Experimental work on the north block has stopped and the block view will be removed.
Main work happens on the original scene: see the [current plan](../../../docs-project/plan.md#current-scope). Take no new north-block
assignments. Road objects built here are shared with the original road through `world/kowloon/north-block/road-*.ts`,
`farside.ts` and `estate-market.ts`; move those files with the road before the block is deleted.

This brief records the earlier north-block scope and photo evidence. Use the [current plan](../../../docs-project/plan.md) for new work on the original lane.

Brief from the owner, 2026-12-19: rebuild the Kwong Ming area to museum accuracy against the reference photos in public/references. Faces and clothing are in scope again by the owner's direct request. Shops may be added. New objects may be made to match photos. Deploy after each slice so progress can be checked on a phone.

## Requirements

1. Street access to the area.
2. A dark, narrow alley with pipes and cables as in city3, study-0, study-4, moma96 and blue5.
3. Window and door placements that match the photos.
4. Room sizes that match the photos.
5. Layout follows the 1985 map (map-1985.png, study-3.png). Sections outside the area are closed off.
6. Building heights match the skyline photos (blue0, blue1, study-12).
7. Patchwork upper floors: residents' own extensions in plain rough concrete and hollow blocks (blue2, study-13).
8. Stairs that join buildings: rough and dirty, as in mplus.jpg.
9. Pitted, uneven ground.
10. Sliding metal frames mounted sideways, with a cutout decoration along the top (study-4).
11. Fluorescent tubes hung above some shop doorways (city2, study-1).
12. People dressed as in the photos.
13. Mei's face redone.

14. Doors with real detail: frames, hinges, latches, locks, peeling paint, kick plates (owner note, 2026-12-19).
15. Dialogue is narration of the area and what people do there, not game talk (owner note). Handled with the audio and character work.
16. Small shop goods people actually buy: eggs, sweets, snacks, calendars (done in part: G13).
17. Iterate for about five hours, matching the photos, with the Sutro Baths reconstruction as the bar.

## Slices

Treat the table as a work log. Built geometry can still need materials,
lighting or review. Apply the [visual checks](../../../../agentic_workflows/subtasks/_workflow_shared_checks.md#check-visual-quality)
before closing a slice. Keep the object queue and progress notes current.

| Slice | Scope | State |
|---|---|---|
| S0 | Audit current views against the references | Done: alley, steps, passage already dark with pipes; shops and people are the biggest gap |
| S1 | Alley: narrower, darker, denser cables and pipes, wet pitted floor | Floor pitting, 1.5 m width, extension walls and denser cables done (G25); unreviewed |
| S2 | Shop doors: sideways sliding metal frames with cutout tops, hung tubes over doorways | Gate and tubes on the cycle shop and tubes on the barber (G26); alley doors still open |
| S3 | Joined stairs and the patchwork concrete and hollow block extensions | Extensions and roof sheds built (G27). The alley B stair and gallery (G24, G32) are switched off because no reference places them ([route evidence](../../../docs-project/research/map-block.md#route-evidence)). |
| S4 | Building heights and the outside skyline | Height range widened and balconies added (G28), not compared with the skyline photos |
| S5 | Layout against the map, closing off other sections; back-to-back units, windows only on perimeter walls, all barred (rule below) | North block checked by code reading 2026-12-19: windows are drawn only on road and lane faces and all are barred; walking is limited to the road, alley B and the cross lane; judge 97.1. Not walked by hand |
| S6 | Clothing from the photos | Check fit and folds in Blender. Use P-H3-Image for missing fabric artwork. Verify in motion. |
| S7 | Mei's face | Check the current face and rig first. Use the [face workflow](../../../components/characters/people/README.md#build-a-face) for missing colour or surface detail. |

## Scope: small area (user decision)

- The back of the lane is walled off. The south passage ends in a hollow block wall at x 7.4 (`seal` in kwong-ming/workshop/map.ts), just past Hop Kee Cycles, so the bike shop is inside the play area. The south street, the roast pork workshop and the sundries shop cannot be reached on foot. They stay in the code for the review starts only.
- Fictional areas are removed from play as we go. Only the small area is built to the map and the photos: Kwong Ming lane, the salon, the stair and the home above.
- The neon and street market ideas for the south street are dropped with it.

## Layout rule for shop units (from the user)

- Shops are laid end to end and back to back: one shop's back wall is the next shop's back wall. So windows and doors on opposite sides of a block run parallel, and a back wall has no window onto a neighbour.
- Corner units and perimeter units are the exceptions. A perimeter unit has its back on the alley and its front on the street, so its back can carry a door to the alley, while the front is an opening to the store.
- Every window carries a screen, an iron grating or both. This is for security. No bare glass.
- Residents also break through walls on their own to gain space. Example: Mei's bedroom has a hole dug through to an attic, reached by a ladder. Show these with rough edges, exposed hollow block or rebar, no frame, and a makeshift ladder. Place them where the cross sections show spare room above or beside a unit. Not built yet.
- Rooms have sub-rooms (a front room, a partitioned bed space, a toilet corner). Do not build one open box.
- Some windows are only an open grating with no glass. Not every window is glazed.
- Factories are also where the workers sleep, as in the photographs: bunks or bedding rolled in the workshop, not separate bedrooms.
- Drop anything unsourced or implied. Removed so far: the 2/F bar and booths (now workshops, side room left empty), the 4/F furnished renter room, and the rear queen bed.
- Toilets sit in the same place on every floor, because one soil stack runs from roof to ground. The shared toilet is at the end of the corridor on 2/F to 5/F (1/F has the stair landing there, so the stack runs behind it), and the private pans stack in bay 0 on 3/F to 5/F. The attic toilet is above the one below it, on the same pipe.
- Check before placing: which unit is on the other side of this wall? If it is a shop, no window.

## What faces each edge (grs8.jpg 1965 survey, study-3.png, map-1985.png)

- North edge: Tung Tau Tsuen Road, a wide road with a lamp post line and a few street trees. Across it are Mei Tung Estate and the Tung Tau resettlement blocks: long low public housing rows, schools, a playground and a chapel to the north-west.
- East edge: the new road (Tung Tsing Road), with the Tung Tsing Road Sitting-Out Area at the north-east corner. This is a small paved park with planting. Beyond it are cleared ground and the resettlement estate blocks.
- South edge: Lung Chun Road and Tau Tsun Centre Street, facing the dense old village of Sai Tau Tsuen. These are 3 to 4 storey shophouses, weaving and dyeing factories, a drying ground and temporary structures.
- West edge: open ground. A film studio, cultivated plots, a nunnery and a school, so fields, trees and low buildings.
- This is the 1965 survey. By the 1980s the surroundings were taller, so verify each edge against the photos before building (city4 and study-5 show tall blocks across the main road).
- Plants: street trees on the north road, planting in the sitting-out area, and fields to the west. None inside the lanes.
- Rule: before building any street view, name the edge it is on, then build what that edge faces. Do not use one tall tenement skyline for every side.

## Cross-section reading (panorama.jpg, arranz.jpg)

- Buildings are 10 to 14 storeys, never more than 14 (flight path limit). The lane walls now rise 11 to 14 storeys (O4).
- Ground floor: shops and light industry open to the lanes: butchers and meat cutting, fish balls, roast meat, bean curd, noodles, leather tanning, brush making, precision parts, dentists with showcases of false teeth, a bird shop, a tai chi studio, an elderly centre.
- Floors 1 to 5: small metal fabrication and workshops; most of the 700 or so industrial premises sat between the ground and fifth floors.
- Above: homes of 40 sq ft per person, doubled front doors, bunk beds, laundry, TVs. A few schools, kindergartens and a Salvation Army floor. Brothels and gambling rooms appear as pink rooms.
- Stair cores are shared and run through the middle of each block; floors differ in height from one building to the next, so slabs do not line up.
- Roofs: antennas, water tanks, laundry, pigeon lofts and rough sheds, with pigeon racing and play areas. Rooftop rubbish: TVs, mattresses.
- Plan: floor programme per building should follow this when rooms are built (S5).

## Process

- Follow the [room workflow](../../../../agentic_workflows/subtasks/_workflow_shared_room-layout.md) and [asset guide](../../../../agentic_workflows/subtasks/_workflow_refine_object-and-material-pass.md). Choose the [material method](../../../docs-project/textures/common.md#choose-the-tool) after checking the shape. Check each [object](../../../docs-project/textures/objects.md) in place.
- Have the checker compare the result with the named photo. Use `tools-project/realism/score.py` for statistics only. Standard batches need [independent review](../../../docs-project/textures/review.md). During [visual refinement](../../../../agentic_workflows/subtasks/_workflow_shared_checks.md#visual-refinement), submit the render to the checker and continue other ready work.
- [Push each tested step and deploy accepted slices](../../../docs-project/scene-workflow.md#push-and-deploy) when possible.

## Notes

- Museum accuracy means each choice names a photo. Record the photo beside the change.
- Do not copy photos into textures. Use them only as guides.
- The scorer in tools/realism covers statistics only. A slice is done when a side by side with its photo agrees.

## Match the north block in Blender

Start with the barber threshold. Follow the [Blender reference pass](../../../../agentic_workflows/subtasks/_workflow_shared_blender-reference.md).
Keep the photos, Blender files and comparisons under `.local/`. Put reusable scripts in `tools/`.

1. Run `npm run dev`. In another terminal, use the printed port and a fresh label.

       node tools-project/map-trace/block-shot.mjs 5173 barber-before barber,barberIn,alley

2. Inspect the High frames under `.local/realism/barber-before/`. Check the console for errors.
   Match the [view coordinates](../../../world/kowloon/north-block/preview.ts) and
   [camera](../../../apps-project/main.ts) in Blender. The helper uses 1280 x 720 and the camera starts at 68 degrees vertical.
   Use `barberIn` for the interior. If the exterior view hides the threshold,
   choose a clear walking position before scoring. Save the position and aim.
   Append `&cam=x,y,z,tx,ty,tz` with those six numbers to
   `/?preview=block&view=barber&textures=high` to repeat the shot.
3. Include the shop opening, road frontage and light sources in Cycles.
   Use the alley as a separate check.
   Check the depth of the frame, contact under the chair and how light falls off
   outside. Pick the biggest mismatch with the photos. Bring one fix into the
   game and repeat the command with a new label.
4. Compare the matched views, then walk through the doorway in both directions
   at `/?preview=block`. Check High, Mid and Low with `&textures=high`, `mid` or `low`.
   Record unsupported light states. The fixed frames cannot measure live speed.

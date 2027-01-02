# Kowloon scene settings

Use the [shared workflow](../../agentic_workflows/WORKFLOW.md) and [conventions](../../docs/conventions.md).
Start with the [current plan](plan.md) and the [persistent map queue](../tools/city/areas/README.md).
Use `python project/tools/city/areas/run.py status` for the current assignment.
Read [the stage decisions and verification results](workflow-review.md)
when choosing the next step. Retain each source and design decision in
the active map. Use the old map only to find comparisons and reusable assets.
The original lane and north block are for comparison. Their work lists stay closed to new map jobs.
The legacy renter, feeder and keeper start disabled. They read a different queue.
Keep `KOWLOON_LEGACY_QUEUE` unset. Use the area coordinator for new work.
Status, collection and stop controls remain available for old machines.

## Progress on every run

Share the [private review page](../../docs/PROGRESS_how_to_report.txt) when
starting, resuming and handing off. For Building 2, link to
`/review/detail.html` on the [TX2 review page](scene-database.md#open-the-review-page). [Append each attempt](../tools/visual-review/progress.md).
Keep placement checks separate from detail reviews and photographic acceptance.
For repeat passes, check [remaining views](../../docs/DATABASE_how_to_manage.txt)
before each round. Stop only the view with the configured streak of independent
ties or losses (3 by default, up to 10). Keep its best image. A round limit leaves the rest open.

The TX2 refreshes the page by itself. Confirm the sync time advances. Review a cutout from
left to right, original first. Preserve every attempt, its recorded time,
raw score and scale, including rejected versions. Display the overall rating
as a whole number from 0 to 100. Show missing ratings as Unscored. See the
[workflow rating criteria](../../agentic_workflows/subtasks/_workflow_shared_ratings.md).

## Historical placement evidence

Run [03B](../../agentic_workflows/subtasks/03B-places.md) before cutouts.
From the checkout root run the [place checker](../tools/city/review-places/README.md)
once per source revision. This also checks services and the stored assignments.

    python project/tools/city/review-places/run.py

For work in progress add `--draft`. Open `.local/places/index.html`.
Check the latest state and the changed IDs before reading long reports.
A draft leaves the previous verified handoff intact.

Use the [site register and extraction queue](research/places.md) to split
the work. Keep unresolved assignments in the register when handing over
the supported crops. Repeat after a survey, route or mesh change.
For a `city-04/` task, read its entries in
[`kowloon_extraction_sources`](scene-database.md#extraction-sources).
Use `python project/tools/city/review-places/packet.py TASK_ID` to
read the verified snapshot in small groups. Include the related maps,
notes and context before deciding what a photo shows.
Check the full photograph and review before extracting each detail.
Use a shared view once when counting independent evidence.

Before placing or moving a venue, room or object, check the following sources.
Save one set of notes per site and reuse it for the objects inside.

1. Locate the footprint on the May 1987 Lands Department survey 11-NE-11A,
   edition 11 (private ID `astra-city-20261230/photo/11-NE-11A-11`).
   Match nearby streets, numbers and landmarks to the resident plan and
   the west and east end maps in *City of Darkness*
   (`library/city-1993/214-P0` and `215-P0`). Record the map marker.
2. Check the matching book pages, dated photographs and available plans.
   Verify the floor, entrance and route separately. For a published plan
   such as [Lau, Lai and Ho (2018), Fig. 1](https://hub.hku.hk/bitstream/10722/259448/1/Content.pdf#page=4),
   check the panel and address
   before using its stairs or partitions. Keep uninspected citations as leads.
3. For each object, cite the view and visible anchors such as a door, wall
   or counter. Record support, orientation and estimated distances. If the
   view is missing, label any illustrative placement as inferred.
   For utility, facade and trade cutouts, check the [1986 plates and publisher
   samples](../tools/city-book/README.md#additional-cutout-sources).
   Inspect the parent plate before using a detail crop. Count each view
   once, even when the same image appears in several collections. Check
   [repeated views](research/places.md#repeated-images) before treating a
   second result as independent evidence. Read the reviewed
   subject and exclusions in handoff.json under views. The older labels
   grouped some pictures by the text on the opposite page. Keep a comparison
   as a design example. Check a held address independently. Skip excluded
   objects and carry their reason forward.
4. In the scene notes record source IDs, dates, page or frame, what each
   shows, conflicts and what remains unknown. Recheck affected placements
   when evidence changes. Keep private scans out of public assets.

For Fuk Tak, the survey's "Shr" and east map marker 12 agree on a small
detached footprint east of Lung Shing Road just south of the garden.
Check pp. 26-27 for the altar and incense burner. Pair the roadside shrine
in Ho 114-2 with the Fuk Tak frontage on printed p. 99 of the
[publisher sample](../tools/city-book/README.md#chung-hwa-comparisons).
Keep Ho 114-1 with Tin Hau. Do not assign the adjacent
tower or a lot called `east-shrine` by name alone. For The Well, pp. 170-171
show the gathering. Verify the address separately and cite St Stephen's
Society archives only if a specific record has been inspected.

## Shop placement

Consult the [research map](research/shop-map.html) and [address register](research/shop-addresses.md).
See [films shot in the City](research/films.md) for moving pictures.
Use 1987-1990 evidence for occupancy around 1989. Keep later material studies
separate. Fit confirmed nearby tenants into the correct frontage and floor.
For distant examples keep a compact illustrative placement and label it.
Reuse walls, passage widths and door openings. Verify a business address
in historical records. Use generated studies for appearance only.

## Private object viewer

1. From the repository root run `npm run review:objects` with the scene
   login in the environment. Open [Object review](http://127.0.0.1:5217/tools/object-review/)
   or use Scoring in the private progress page. The [reference library](http://127.0.0.1:5217/tools/references/)
   can open a study with a linked photo. Keep the port on loopback.
2. Follow the [comparison steps](../../agentic_workflows/subtasks/_workflow_shared_object-review.md).
   Choose a project study or load a self-contained GLB. Use **After**
   for the first draft. Check the registered object ID before saving.
   A named study has no score. A sample finish is an example.
3. In **Save record**, enter the build, stage, source ID and observations.
   Select the matched cutout where available. **Show evidence** displays
   the source and any saved game captures with matching camera and crop.
   Save to the private scene database. The download button instead writes
   a local ZIP. Keep it under `.local/` and reopen it if needed.
4. For the next pass load the same object and choose **History** then
   **Use as before**. This uses the saved After file and camera. Keep
   both models at actual scale. Inspect with **Pair** and **Wipe**.
   Save the comparison. Each side gets three 1920 x 1080 files for the
   current view, studio light and a closer grazing light view.
5. Link the review ID to the attempt. Check the original game material
   and the route with the replacement. A GLB can lose shader effects,
   moving parts or the surrounding shadows. Only the normal independent
   play check can change a score. Keep the first version and its grades.

## One object at a time

Each agent works on one object at a time. Several agents may work at once
when asked. Before work starts, post every object, door, lamp and corridor
surface in scope as its own Pending entry. Name entries with the words the
owner searches for, such as bottles or jars.

Finish an object's texture before starting the next one. No object is Done
while it shows a flat colour.

Before starting the next floor, open every room on this one in the game and
look. Fix placeholder shapes and flat surfaces first.

1. Claim the cutout under its room. Check physical fit first. Search
   by image and text. Save the original, source ID, page, crop and camera.
   For the book use the [private reference index](../tools/city-book/README.md).
2. [Overlay the locked view](../../agentic_workflows/subtasks/_workflow_shared_photo-matching.md).
   Check the outline, openings, thickness, fasteners and contact points.
   Measure the worst visible offset. Fix shape in the shared component or
   Blender. For a new model, follow [Hunyuan, then Blender](#hunyuan-then-blender).
   Check another angle before painting. Keep unknown sides provisional.
3. Fit the UVs. Pick the surface from [the table](#choose-the-surface).
   For P-H3-Image in ComfyUI, preserve edges and scale. Save the input ID, mask, workflow, model, prompt and seed. Keep generated textures separate
   from historical photos. Test roughness, normals and seams in the game.
4. Change one defect. [Save the comparison](#private-object-viewer),
   recapture the same view and submit it for independent
   grading. Check the wider scene and another angle. Save each result
   and its images to the scene database. Use the streak above. Record unresolved
   defects even when progress stops. Check lighting separately from the
   lane's shape and material grade.
5. Score from play distance and a close-up, at 1920 x 1080 or larger,
   cropped and not shrunk. Keep one checker for all rounds of the object.
   Merge the best-scoring version, not the latest.
6. Keep variation, wear and damage as component inputs. Put documented
   offsets, sign text and evidence in the location module. Retest other
   instances, collisions and the walking route before baking.

For a business known only from text, build a labelled study linked to the
passage. Use period analogues for construction and materials. Leave the
photo-match score and exact placement open until direct evidence appears.

## Electrical continuity

Before placing an object, [check its source record](research/source-coverage.md)
and the original frame. A comparison or a construction rule supplies
no verified address. Keep unresolved details in the review queue.

Run the [room and utility checks](research/services-and-surroundings.md)
after changing occupancy, fixtures, roof tanks or mains. Each room needs
a circuit even while empty. Each apartment needs a stop valve. Trace wet
fixtures, keeping dry rooms dry. Use the [variation selector](period-variants.md#choose-a-reference)
before generating a missing design. Check every new roof extension against
dated views before assigning its footprint, structure or material.

Treat wiring as a connected system in the reconstruction. When work adds or
moves a fixture, switch, meter or cable, record its full route from the supply
and exterior meter through the distribution board and circuit to the fixture.
Use historical photos for visible conduit, junctions and wall penetrations.
For concealed runs, document where they enter and exit and mark inferred
sections as provisional.

A switch controls its fixture or documented group on the supply side of that
branch. The model keeps a continuous return to the same circuit. Prevent
shorts between supply and return and keep separate circuits isolated. Check
that the intended fixtures turn off and back on, that other circuits stay
unchanged, and that moving a fixture leaves no orphaned wire or hidden cable
that cuts through a doorway. An object-level rework must preserve its circuit
connections even when the rest of the circuit is outside the task.

For informal building extensions, follow the evidence for loose, exposed or
irregular cable runs. Keep the circuit connected and working even where the
visible installation is untidy or improvised.

Every lamp has at least one switch. A stair or passage lamp has one at each end,
and either one changes it. Every appliance hangs from a meter. Every tap and
toilet has a stop valve before it. Record new fittings in the
[services tables](scene-database.md#services-power-water-and-drains) and mark a
switch or valve that is not drawn yet as estimated.

Link each new object to the picture, plan or rule it comes from in the
[source tables](scene-database.md#where-each-object-comes-from). Say if it was read off that source, copied
from an example, or estimated.

## Choose the surface

| Surface | Make it with |
| --- | --- |
| Posters, lettering, logos, framed portraits, calendars, printed cloth, bedding | P-H3-Image. Check lettering against the photo. |
| A person's face | [Faces](textures/faces.md). Fit a portrait when supplied or selected. Use Krea for an unreferenced cast face. |
| Walls, floors, ceilings, plain paint, metal, regular repeats | An existing material in `public/surfaces`, or code |
| Doors | Both: code for the leaf, P-H3-Image for printed or painted marks |
| Not sure | Make both. A fresh checker picks blind. Do not ask the owner. |

For each P-H3-Image surface, paint three seeds, try each on the object in the
game and keep the one that looks best close up.

Start from an existing project material with colour, relief and shine.
Draw a new map only when none fits. See the [material guide](textures/common.md#choose-the-tool).

## Room and object rules

The owner found these faults in the game. Check each one before submitting.

Shape and surface

- Check shape first, then texture and relief, then resolution. Judge close up.
- Soften edges. Round rims, close tube ends and join legs to seats.
- Pits and peeling paint show relief. Model lifted flakes on the worst patches.
- Sacks show a rough crisscross hessian weave.
- Cloth hangs like cloth. Use the curtains as the target.
- Hanging clothes read as garments, with shoulders, sleeves, waists and legs.
- Water in bowls and pails is clear. A squat toilet shows no pool.

Placement

- Nothing overlaps a window, a door or a door swing. Nothing hides behind
  furniture. No duplicate clocks.
- Every door has a frame and hinges. Finished rooms stand open so the
  owner can walk in.
- When a support changes, recheck everything resting on it.
- There are two barbers: one in the main game and one in `?preview=block`.
  Confirm which one the owner means before editing.

Light

- Every light has a visible fitting. Doors, bulbs and tubes are on the queue.
- A room's light comes on when Mei walks in and goes off when she leaves.
  Fluorescent tubes flicker before they light. Bare bulbs do not.
- Stairwells use low-wattage fluorescents, dimmer than rooms.
- Bake contact shadows under furniture.
- Rebuild a floor's lighting once, when the floor is finished. A part that
  replaces a baked box must hide the box, not remove it, or the floor loses
  its baked light. `npm run check:seams` fails when that happens.

## Hunyuan, then Blender

Pick the row that matches the object.

| Object | Start with |
| --- | --- |
| Already has a Blender version | That Blender version |
| Box, cabinet, television, cistern, rail, wire, glass | Blender, from the photos |
| Sack, pillow, lumpy or irregular solid | Hunyuan |

Hunyuan steps:

1. Make one draft.
2. Badly broken? Make another with a cleaner mask or a different photo.
   Three drafts is the limit.
3. Select the best draft. Use it as a size and shape guide in Blender.

Blender steps:

1. Fix the shape.
2. Make the surface from [the table](#choose-the-surface). Paint with [h3.py](textures/common.md#local-comfyui-setup) only where it says so.
3. Check the object in its room.
4. Score it against the photo.

Post every draft and revision with its GLB on the
[review page](../tools/visual-review/progress.md).

| Work | Stage name | Phase |
| --- | --- | --- |
| Hunyuan draft | `Hunyuan 256 / Draft 1` | `hunyuan` |
| Blender revision | `Revision 1 / Blender` | `blender` |

All agents share one ComfyUI queue. Cancel only your own jobs.
Few objects suit Hunyuan. On Building 1's first floor only sacks did.

## Before cutouts

Run [Architecture / Layout](../../agentic_workflows/03_WORKFLOW_LAYOUT.md)
without a named area for the full city. If the request names an area,
building or room, run Layout within that scope.
For the original lane, keep the north passage open to Tung Tau Tsuen Road.
Check the resident plan against period views. The [map notes](research/map-block.md)
describe a different block. Keep their calibration separate from the lane.
For Building 2, use the [map and cutaways](../progress/reconstruction/kwong-wing/).
Caption each image with its creator, source link and the detail it supports.
Credit scans separately. Mark unknown creators and inferred details.

Follow the [place layout](architecture.md#adding-a-place). Preserve URL
and hierarchy IDs. Run `npm run check:modules` after a move. Walk the route
from the street to the room and check the stairs and toilets before baking.

For Kwong Wing 1/F, include the full corridor (`?start=wingHall1`) before
baking. Walk from the landing past 1C, 1B and 1A to the end wall and back.
Check each doorway, pipes, lights and wall-mounted items from both directions.
Use [U19](research/photos/U19-corridor-fire.jpg) for floor and pipe details only.

### Shop placement and dimensions

- Use the [address register](research/shop-addresses.md) to place shops at
  supported buildings, frontages and floors. Mark inferred occupancies and
  keep illustrative placements recorded separately.
- Fit the footprint, frontage, entrance and interior against plans and
  matched photographs. Resize the shell where the evidence supports it.
  Keep reusable fittings at their real scale and check their clearance.
- Inventory what can be reused, refitted or rebuilt before a move. Retain
  the working placement until the replacement passes its entrance,
  collision and route checks. Queue detailed shop finishes for the
  photo-led refinement pass.

### Entrance and passage symbols

- Trace each red arrow or triangle on the resident plan as an entrance
  candidate. Save its plan coordinates, wall side, adjoining street or
  passage and the linked building ID. Align supported entrances to these
  points. Use photos, sections or address evidence to check opening width,
  threshold level, access type and whether the opening continued inside.
- Trace brown lines ending in black dots as walkways to stairs. Store the
  walkway path and stair endpoint separately from utility traces.
  [See Culture's account of Chan Cheung-chuen's map](https://www.seeculture.hk/en/articles/tracing-the-transformation-of-kowloon-walled-city-1-mapping-the-maze)
  identifies black dots as vertical stairways and dotted lines as overhead
  passages. The brown walkway interpretation comes from the project owner.
  A solid brown trace alone leaves its floor and connection type open.
- Where the brown walkway crosses a building footprint, keep access through
  the building. Open the mapped entrance, leave the interior passage clear
  in the shell and its collision, and connect the walkway to the stairs
  where the connection and level are supported. Walk Mei from the entrance
  to the stairs and back with normal collision.
- For building-to-building links, record the floor and doorway at each end
  and whether the connection crosses open space or runs through adjoining
  interiors. [Chan describes both kinds of access](https://www.mplus.org.hk/tc/audio-guide/8038-mandarin/).
  Use sections, photos or documented walks to resolve the connection before
  opening it in-game.
- Confirm the level and both ends of a connection with sections, photos
  or documented walks before making it traversable. Keep unresolved
  marks visible in the overlay. Use separate evidence for pipe routes and
  for public access.

### Window fittings

- [Compare the photographs](research/hong-kong-period.md#drying-clothes-outside-windows)
  before fitting a wall. Classify a cross pole, braced rack, balcony rail
  or clear bay. Treat each household as inferred until located.
- Register the visible marks in `window-guide.json` and `drying-guide.json`.
  Clear the printed boxes and laundry on fitted walls. Keep the original
  artwork for background blocks. Use the same glass mask on both faces.
- Check the [balcony](research/hong-kong-period.md#balcony-doors-and-projecting-poles)
  from inside and outside. Fit the room door on the same slab and keep the
  outer guard continuous unless a source shows an opening. Protect the
  approach and check aerial leads above the cover.
- Fit the case and indoor lead before the laundry. Check both sides, the fuse
  access, the full wire route and any opposing window. Reserve the arms,
  rods and moving hems before workers place objects. Leave the bay clear
  when the short version cannot fit. Keep rooftop washing separate.
- Run the [window checks](services.md#add-something) and compare street,
  oblique and indoor views at both detail settings. Preserve the photo ID,
  placement rule and any change from the artwork in the review.

### Building heights and roofs

- Keep the source footprint fixed as the base. Use elevations and sections
  to set the ground level, storey count, floor heights and roof height.
  Compare them with dated facade and aerial photographs. Record a source or
  labelled estimate for each height.
- Use roof plans, dated aerials and rooftop photos to fit the roof outline,
  setbacks, parapets and rooftop structures. Align sections and roof
  evidence to the same footprint and check that floor and roof levels agree.
  Record conflicting dates or unclear dimensions for review.
- Trace the visible roof outlines and model each documented change of level.
  Match parapets, stair heads, terraces and additions to the dated evidence.
  For concealed parts, keep the blockout simple and mark the outline and
  heights provisional.
- Where a section or elevation is missing, fit dated oblique photos to
  known plan corners and height references. Match the same roof edges
  across views to estimate their elevation. Check visible storeys and
  ground levels before converting an elevation to building height. Use
  a top-down view to trace plan shape and use oblique views to constrain
  height. Record the views, scale references and a height range when the
  evidence supports only an estimate.
- Build a simple roof shell in the blockout. Connect roof terraces and
  bridges where the sources support the route. Walk each documented
  connection with Mei and record the result. Keep uncertain access
  provisional.

### Full-city architecture

Build the [full-city blockout](plan.md#full-city-blockout-and-rebuild-order)
in the persistent scene. Preserve detailed rooms, existing IDs, links and
usable modules. Respect the existing Fable-only zone ownership.

1. Register the whole resident plan and adjoining ground in one metric
   coordinate frame. Reuse verified survey data and check a second
   measured span before extending it.
2. Inventory every mapped building and public passage. Trace each
   footprint from the base plan, including irregular edges. Record the
   source, boundary certainty, base level, openings and height evidence.
   Label estimates where measurements are missing.
3. Fill every remaining mapped building footprint with a simple placeholder
   block. Extrude the traced polygon, including irregular edges, to its
   supported or provisional height. Keep existing detailed shells and
   rooms. Use the same coordinates for rendering, floor support and
   collision. Connect streets, alleys, courtyards and documented changes
   of level. Distinguish stairs and overhead links from ground paths.
4. Include the Tai Chang corridor by No. 8 through the southern exit onto
   Lung Chun Road. Keep it separate from the A-D South Street area in the
   source overlay. Include Tung Tau Tsuen Road and period Mei Tung Estate
   across it. Reuse the Mei Tung House slab and podium and place Mei Po
   House from period evidence.
5. Walk Mei through every documented public route and exterior exit.
   Check alignment, collisions, unintended shortcuts and missing joins.
   Save a full-plan overlay, footprint coverage, route results and
   unresolved IDs in the scene database. Resume unfinished modules before
   claiming that the whole map is walkable.
6. [Build working placeholders](../../agentic_workflows/subtasks/_workflow_layout_working-placeholders.md).
   In Kowloon, `python project/tools/city/build.py` makes them for every building.
   Run `node project/tools/city/city-objects.mjs` and `node project/tools/city/check-objects.mjs`
   from the repository root. Check the full-detail triangle owners before
   linking sources. From `project/` run `node --experimental-strip-types tools/city/check-city-lines.mjs`.
   The list of maps is in `project/world/kowloon/survey/city/revisions.json`.
7. Queue detailed rebuilds in order of historical photo coverage. Start
   where a photograph can be matched to the actual location. Keep other
   areas at blockout detail until their evidence and rebuild pass are ready.

## References and tools

- Search in English and Traditional Chinese for views near 1989. Start with the
  [map notes](research/map-block.md) and [street sources](research/street-life.md).
  For U-series photos, use the [photo guide](research/photo-guide.md).
- Use the scene database for assignments, reviews and evidence. Read historical ledgers
  and manifests only for migration. Use `kowloon-persistent` for new work.
  Older `city-04/` records in `lane-20261220` supply source links for comparison.
- Follow the [Kowloon architecture](architecture.md) for file ownership. For Blender and
  textures, use the [material guide](textures/common.md). The active Codex or Claude Code
  session reviews each painting. Give one session at a time access to shared ComfyUI files.
- Use the [room layout guide](../../agentic_workflows/subtasks/_workflow_shared_room-layout.md), [cast notes](../components/characters/people/README.md),
  [face checks](textures/faces.md), [narration guide](../game/documentary/README.md)
  or [bake notes](../engine/lighting/README.md) for the asset you are changing.

## Find an object before building it

Use the [period studies checklist](period-variants.md) to find and queue missing Hong Kong designs.

Use the [scene index](../../tools/reference-search/README.md) after each
batch. Check `index SCENE status` before relying on image or text matches.
For each object, verify the match in the full photo. Record the source,
component and camera. Mark details without photo support as inferred.

Pass the [scene check](../../agentic_workflows/subtasks/_workflow_shared_checks.md#physical-fit) before object renders.
In Kwong Wing, use `npm run audit:props` to find repeats. Compare each
[design](architecture.md#repeated-objects) with existing photos. Run
`npm run catalogue:props` to review conditions in `.local/catalogue/variants.html`.
Check changed rooms from the same camera before baking.

## Mei's narration

Tie each line about a tradition to a visible object that illustrates it.
For example, Mei can explain an incense offering when the player approaches
or taps incense sticks on an altar. Tag the sticks with the line's ID.
If the scene has no matching object, leave the line unused.

Test both paths in play. Walking into the room alone should keep Mei quiet.
Approaching the tagged object in view or tapping it should play its line.

Link a thumbnail to the object's tag in `game/location-photos/subjects.ts`
or give the object a photo ID with `describe`. A shop on South Street also
needs a box in `game/location-photos/places.ts`, so its photos show whichever
way Mei faces. Keep room references for research. Check that walking away hides the photo and stops automatic speech.
Run `node tools/scene-checks/check-proximity.mjs` to check both.

## Visitor reports

Visitors send reports from the game's Feedback button and from the
contribute page. They are kept by the [contributor service](contributors.md#visitor-reports).
The [feedback stage](../../agentic_workflows/12_WORKFLOW_FEEDBACK.md) works on them in the scene database.

    python tools/contribute/feedback.py pull
    python tools/contribute/feedback.py show ID
    python tools/contribute/feedback.py close ID fixed "What changed"
    python tools/contribute/feedback.py close ID wrong "Why it is not right"

1. Run pull at the start of a feedback run. Each new report becomes a
   task named `feedback-` and part of its ID, in the scene set by
   FEEDBACK_SCENE. The lane scene is the default.
   The task records its sender. When a report leads to other tasks or
   changes, pass the same name in requested_by so they can be reversed.
2. Read a report with show. It prints the place, where Mei stood, the
   thing the visitor pointed at and their words.
3. Close it with a verdict and a note. The visitor reads the note on
   their contributions page. Closing also ends any task that asked a
   contributor's agent to check or fix the same report.

The commands need the owner key and the scene database login.

## Character likeness

In [CHARACTERS](../../agentic_workflows/06_WORKFLOW_CHARACTERS.md), [build and check faces](textures/faces.md)
from the cast identity and references. For an original portrait selection
like [Mei's](textures/faces.md#mei), use P-H3-Image from text alone on
the owner's PC. Record the choice with the task. Fit the neutral head
and hairstyle to the selection. Keep the existing expression channels.
Check the moving character on all tiers.

For an assigned fit, follow the [private worker handoff](textures/faces.md#rented-workers).
Generate and choose portraits here. Give a maker one approved fictional
portrait, one character and one separate worktree. Keep the shared rig,
scene database and final review here. A returned fit stays outside the
normal worker merge and public capture paths.

A contributor photo marked [anonymize](contributors.md#review) is never a likeness reference: do not model a character on a person in it.

## Character motion

Save the [character profile](../../agentic_workflows/subtasks/character-profile.md) before generation.
Use it for motion and prop interactions. Keep the action replayable for checks.
For the salon, test comb pickup and return, a customer turning and an unavailable tool.

Use NVIDIA MotionBricks with the SOMA skeleton for missing body transitions.
Supply four recent poses and up to four target poses at 30 Hz. Start the
next segment from the last four played poses. Retarget the result to the
game rig and [check contacts in play](../../agentic_workflows/subtasks/_workflow_motion_review.md).

Apply the same no-gain rule to each MotionBricks take as to the object queue.
Use the owner's refinement setting (3 to 10, default 3) for the number of
consecutive attempts without a new best. For Uncle Keung's walks run
`python sweep.py soma.onnx skel.json route.json NAME --tries N` in a private
output directory, using paths to the inputs. Lower motion fault scores are
better. Keep the unrounded score for comparisons. A generated take still
needs an in-scene contact and playback review before adoption.

## Parallel handoff

Claim scene tasks in separate worktrees. Follow the shared
[handoff rules](../../agentic_workflows/subtasks/_workflow_shared_run.md#handoff).
Give each maker its own module files. Put pieces two buildings share in
`components/`. Done means merged to origin main.

This PC has a failing CPU core and one 24 GB graphics card.

1. Run 3 or 4 makers at most, counting other sessions.
2. Each maker keeps one browser, closes it after each capture and stops
   its dev server between rounds.
3. Run `acquire gpu` in the worker shell before a capture, a paint job or
   a render, and `free gpu` after. False means wait.
4. Do not render in Blender on the GPU while ComfyUI is working.
5. If memory runs out: close headless browsers whose script has exited,
   restart ComfyUI only when it is stuck and holds none but our jobs, then
   resume the same agents.

## Asset review

Before the first cutout score, look for [Hong Kong period comparisons](research/hong-kong-period.md)
when a detail is missing. Use the [secondary reference weights](../../agentic_workflows/subtasks/visual-references.md)
only for supported criteria. Keep established baselines unchanged. An empty room with no photographs follows
[blank scenes and variations](../../agentic_workflows/subtasks/visual-references.md#blank-scenes-and-variations).

For static cutouts, [batch the saved cameras](../../docs/CAPTURE_how_to_run.txt).
Share a wide lane or room capture across each group.
Use one compact pair per [checker review](../../docs/SCORING_how_to_review.txt).
Reuse cached captures when the inputs match.

Apply the lane brief's lighting exclusions. Have a separate checker grade submitted renders with
`python tools/workflow/scene.py score ID GRADES_JSON RENDER_ID NOTE`.
Only the coordinator closes an [independently verified review](textures/review.md).

For human feedback, open `node tools/visual-review/blind-page.mjs <folder>`.
Read feedback with `node tools/visual-review/feedback.mjs <folder>` and acknowledge
the revision with `--ack <revision>`. Follow the [feedback schedule](../../agentic_workflows/subtasks/_workflow_shared_checks.md#use-human-feedback).

## Rented machines

1. Agree a price cap with the owner before renting. On 2026-12-23 it was
   USD 0.32 an hour for two RTX 3090 cards. Cheap hosts in China are fine.
   Check the download, upload and storage prices too.
2. Set the machine to destroy itself after 20 minutes idle.
3. Run one Blender bake on each card. Two bakes on one card take about as
   long as running them one after the other.
4. From China, download models through `hf-mirror.com`.
5. Queue the next batch before the current one ends. Workers pull jobs from
   the queue. Check them regularly.
6. Upload no keys, logins or private files. Confirm the machine is destroyed
   when the work ends.
7. **Delete every key before a machine is destroyed** (owner, 2026-12-25). A
   rented disk belongs to a stranger's host. Run
   `tools/rented-agents/wipe.sh` on the machine first: it deletes the
   Claude sign-in folder, the upload key file, any helper key, Git logins,
   shell history and the work folders, then deletes any file that still holds
   a token string. `retire.py` and the machine's own idle rule do this
   themselves. Wipe while the machine runs: a stopped machine cannot be
   reached and may not start again, so never stop a machine that is to be
   destroyed. If a machine cannot be reached at all, destroy it and tell the
   owner, who then revokes the keys it held.
8. **Keep the bill low.** On 2026-12-25 the bill was about 75% machine time,
   18% disk and 7% data transfer. A stopped machine still pays for its disk,
   so use it or destroy it. Rent a small disk (`rent.py` asks for 24 GB; the
   work uses 6 to 8). Prefer a few long-lived machines: each new one spends
   15 to 20 paid minutes on setup. At most 15 machines (owner, 2026-12-26; it was 6 the day before).

## Splitting work across rented agents

The owner may ask to split refine or cutout work across rented Vast machines, each running its own
Claude Code agent. First used on 2026-12-24 for the [Fable-only zone](fable-zone.md): seven machines
built 21 objects in about an hour. Tools: `tools/rented-agents/`. Keys come from the
environment (`APIKEY_VAST_AI`, `CLAUDE_OAUTH_TOKEN`) and are never written to a file.

1. **Ask first.** Agree the number of machines, the price cap for each and the model. On 2026-12-25:
   at most 15, at or under USD 0.070 an hour each. `claude-fable-5-2` for the Fable zone, Sonnet for the rest.
   `rent-loop.sh` in `.local/fable-fleet` rents up to the agreed number every 20 minutes.
   The split (owner, 2026-12-25): rented machines do model, Blender, cutout and photo listing work.
   This PC paints the P-H3-Image pictures and runs every check, build and push.
2. **One file per object.** Give every object its own file and a short brief with size, origin and
   position (see `fable-zone/plan.ts`). Push placeholders to main first. A worker edits only its own
   files, so merges never conflict.
3. **Rent and set up.** `rent.py N`, then `fleet.py setup`. The checkout leaves out the research
   photos, so workers use only the photos in `public/references`. Machines destroy themselves after
   20 idle minutes. A machine is ready only when Claude Code and the node modules are in place. If
   `fleet.py status` shows a machine that never gets ready, read `/workspace/setup.log` on it, remove
   `/workspace/fable/setup.started` and run the setup again.
4. **Start.** Write one task file per machine in `.local/fable-fleet/task-ID.md` and list its objects
   in `assign.json`. `fleet.py start ID TASKFILE` sends the task and the Claude token over SSH.
   The token is not stored on this PC's disk. Start one machine, check it runs, then the rest.
5. **Collect often.** `fleet.py collect` copies commits, unfinished work, status lines and
   screenshots to `D:/dev/vast-backup/fable`. Run it every 10 minutes: a rented machine can vanish.
6. **Merge.** `merge.py` applies each worker's commits and refuses a commit that touches a file
   outside that worker's objects. Then look at the result in the game, run the usual checks and push.
7. **Speech bubbles.** Visitors see who is building what in the game's speech bubbles and on the
   contributions page. Run `report.py` for as long as the machines work. Every 3.5 minutes it tells
   the [contributor service](contributors.md) what each machine is doing:
   - One source name per machine, such as "Vast Fable France". The game gives each name its own
     cartoon face and colour, so each machine reads as one contributor. Names starting with `vast`
     are kept for the project's workers.
   - The words say the object in plain English and the last score, at most 140 characters:
     "the street lamp in the Fable-only zone, after scoring four pedestrians 74 of 100".
   - A new bubble shows only when the words change, so change them when the worker moves to its
     next object. When a worker stops, the script says it finished. The words are public.
     Keep keys, file paths, machine addresses and research material private.
   - A count lapses five minutes after its last report. If no bubbles show, check that the script
     still runs (`.local/fable-fleet/report.log`) and read `/api/contribute/working`.
8. **Keep every machine busy.** Run `python tools/rented-agents/feeder.py`. It hands the next batch from
   `.local/fable-fleet/queue.json` to a machine within a minute of its agent ending. Each batch is
   `{ model, keys, lines, titles, events }`. A machine whose commits are all on main is moved to the newest main and
   may take a Fable batch. Any other machine takes a Sonnet batch from the ordinary queue, and speaks as
   "Vast Sonnet PLACE". When nothing fits, the machine only merges main (`tasks/reconcile-task.md`). Entries are
   marked Processing on the review page as they are handed out. The review queue has no model tag: the person who
   fills `queue.json` chooses the model. Assign all objects in one file to the same machine.
   Keys that start with `queue/` are open tasks of the [contributor service](contributors.md). They cannot be
   held there, so the feeder leaves out any that are no longer open when it hands the batch out. Tell the session
   that runs the helpers which title groups you took. Mark them done in the service after the merge.
   **One pass is never enough** (owner, 2026-12-25). `python tools/rented-agents/refine_queue.py` puts every
   object the workers built back into the queue. There is no pass mark: an object is finished only when several
   tries in a row bring no gain in its check score (3 by default, up to 10 on Your contributions);
   then the best try is kept. The worker of a try first scores what the try before it left, changing nothing, and
   writes `checked NN` at the end of its status line, so nobody passes its own work. Refining what exists comes
   before new builds in the queue. Only the Fable zone (Claude Fable), Building 1 (Claude Sonnet) and
   Building 2 (Astra) are reserved. Any enabled helper can refine other objects. The direct Claude feeder
   uses Sonnet for shared batches. Helpers on the contributor service can use Codex too. The feeder
   hands out the highest priority first.
   **Finished tasks go to the TX2 by themselves.** Each machine runs `send-patches.sh`: within a minute of every
   commit it sends a Git bundle of its unmerged commits to the scene service (`PUT /worker-patches/ID/NAME`, with
   a key that can add patch files and nothing else), and every five minutes its uncommitted edits. `pull.py`
   merges from those patches when a machine cannot be reached or is gone, so no work depends on the PC being on.
   `fleet.py tx2` installs the sender; `fleet.py start` does it for new machines. The address and key are in
   `.local/fable-fleet/tx2-worker.json`, never in Git.
   **The pages on this PC.** `python project/tools/rented-agents/merge_page.py` serves the patch review at
   http://127.0.0.1:8791 (see "Review single patches" below and [merge the helpers' patches](merge-patches.md)) and
   the rented machines at http://127.0.0.1:8791/machines: each machine with its task and a Cancel task and stop
   button. The agent ends, the machine takes no new task, and its unfinished objects go back to the front of the
   queue. The older page that fetched and merged each machine's whole branch was removed on 2026-12-26.
   The workers do not post to the review page themselves. `python tools/rented-agents/post_progress.py`
   does it from the copies `fleet.py collect` keeps on the PC: one entry per job with the worker's own score out of
   100, its weakest point, what changed and its newest capture. Done means the machine's commits are on origin main.
   It also sends the newest results, words and scores only, to the contributor service (`PUT news`), where the
   public progress page shows them under "Work happening now". `report.py` tells the service every few minutes
   which objects the machines hold (`PUT work/held`), so helpers are not offered the same ones.
   Run it after each collect (the collect loop in `.local/fable-fleet/` does).
   **Review single patches.** The same program serves `http://127.0.0.1:8791`: one card per waiting patch,
   grouped by object, with the object's picture on record, the helper's words and scores, and what the patch
   changes. A patch has no picture of its result, because a helper changes code and renders nothing. **Accept**
   keeps the verdict in `.local/fable-fleet/review.json`; **Merge accepted** asks the push loop for rounds of only
   those patches (`merge_patches.py --reviewed`), each checked before it is pushed. **Send back** needs a reason: the
   service closes the patch, offers its object to a helper again, and that helper's task starts with the reason.
   The loop can be started from the page; started there it merges only what the page asks for
   (`tools/rented-agents/review.py`).
   Merge the workers with `python tools/rented-agents/pull.py`: it fetches each machine's branch, merges it
   and compiles. A branch that does not compile with main is refused; the worker repairs it itself, because every
   task starts with "merge main and make it compile" (`tasks/*.md`). Before each push run tsc, check:seams and
   `npm run build`, and make sure the release would accept every built file (`allow_check.py`). Wait for each
   check's exit code: a check that is still running has not passed. Put re-baked light maps back with
   `git checkout`; only the [releaser](releases.md#one-releaser) commits them. `push_loop.py 15` does all of this every
   15 minutes and writes `.local/fable-fleet/push.log`. It refuses to push while any file is changed but not
   committed, so commit your own edits at once. After a push, ask the releaser to publish.
   **Helpers' patches.** A rented machine that runs as a helper sends each finished task to the contributor service
   as a patch, and the service accepts it at once. Every round starts with
   `python project/tools/contribute/merge_patches.py --most N`: it reads the patches that are not on main yet
   (`GET unmerged`), merges up to N of them, and after the push tells the service the commit of each
   (`POST merged`). N is in `.local/fable-fleet/merge-batch.json`. It doubles, up to 16, after a round that reached
   main, and halves after a round the seam check stopped: that round's patches are taken back and tried again in
   smaller groups, and a patch that fails alone is dropped. A patch that does not fit in three rounds is dropped
   too. The service does not offer an object again until the patch of its last try is merged or dropped, so every
   try builds on the one before. While patches wait the loop starts the next round at once. After each push
   `record_tries.py` writes every try and each object's standing into the
   [scene database](scene-database.md#tries-and-finished-objects).
9. **Check the rented machines.** Open the [local fleet page](merge-patches.md#rented-fleet-page).
   To refresh the local dashboard and the public fleet API once a minute, run
   `python tools/rented-agents/dashboard.py`. It sends no addresses or keys.
10. **List photos tile by tile.** To saturate a photo, queue inventory batches (keys `inventory/NAME/part-N`,
    made as in `.local/fable-fleet`): the task cuts the photo into enlarged overlapping tiles, lists everything in
    each tile with a box, draws the boxes and adds what has none. The worker builds nothing in that task. A dense
    tile of a cut-open drawing gives 100 to 350 entries. On this PC `python tools/rented-agents/cutouts.py`
    joins the tile lists into `.local/reviews/cutouts/NAME.json` and prints tiles listed of tiles in the grid;
    `cutouts.py sheet NAME` draws the joined boxes over the photo. Then record the list in the
    [scene database](scene-database.md), have a second agent look for what has no box, and queue build batches
    from the entries, worst match first. Shared rule:
    [list a dense photo tile by tile](../../agentic_workflows/subtasks/_workflow_cutouts_visual-extraction.md#list-a-dense-photo-tile-by-tile).
11. **Paint on this PC.** For a surface that [the table](#choose-the-surface) gives to P-H3-Image, the worker
    installs a flat guide as the object's picture and writes `out/texture-requests/NAME.json` (target, prompt,
    reference, used_by). After the collector has run, `python tools/rented-agents/paint_requests.py`
    paints three seeds per request through the local ComfyUI and writes `.local/h3/requests/NAME/sheet.jpg`.
    Look at the sheet close up: wording must be unchanged and nothing may be added around the surface.
    Install the best with `paint_requests.py use NAME SEED`, or keep the guide when no seed is better.
12. **No builds on rented machines.** A trial on 2026-12-25 failed: headless Chrome there has no usable WebGL2
    for the seam check, and Vast bills for the data. `build.py` and `build-server.sh` are not in use.
13. **Names.** Each rental has a robot portrait and a name such as "(vast-astra-kr) Elephangaroo".
    The prefix gives the provider, model and country code. `fleet.py` mixes names from the animal,
    microbe and monster table in `creatures.json` and keeps them in `.local/fable-fleet/names.json`.
    The service keeps the rental ID for tracking work. Existing helpers get their new display names
    when they next request a task. They keep their keys.
14. **Destroy machines that have nothing to do** (owner, 2026-12-25). When the queue is empty the feeder runs
    `python tools/rented-agents/retire.py` every four minutes. It destroys a machine only when the machine
    is ready, runs no agent, has no unsaved file, its commits are merged on this PC and its files are backed up.
    It deletes the machine's keys first (`wipe.sh`) and leaves a machine it could not wipe.
    `retire.py --dry` only reports. `retire.py ID ...` backs up, wipes and destroys the named machines whatever
    the queue holds. The rent loop rents nothing while the queue is empty.
15. **Motion batches.** A batch in `queue.json` may name its own brief (`"template": "motion-template.md"`) and
    files the machine needs first (`"files": [[local, remote]]`). Motion batches send the MotionBricks model
    (760 MB, once a machine) and use `tasks/motion-template.md`: one group of characters a batch. MotionBricks moves
    the body only (30 joints, two hand joints a side); fingers and grips are posed in the game. One batch at a
    time may change the shared hand rig (`components/characters/people/skeleton.ts`, `rocketbox.py`, the model files).
16. **Overlapping faces.** Workers cannot run the seam check, so their briefs carry the rule: two faces never lie in
    the same plane and overlap. When the push loop reports "Overlapping faces", fix the named pieces on this PC
    (stop one short or step it back by 2 mm), commit, and the next round pushes.
17. **Slow shaders.** A finish with many noise calls, or with a floor height written into its shader text, takes
    the graphics driver minutes to build and slows the start and the seam check (17 minutes on 2026-12-25). The
    briefs carry the rule: about 10 noise calls at most, positions as uniforms.
    A finish laid over a whole room gives each mesh only the parts it can show (`whatShows` in
    `components/interiors/home-wear.ts`).
18. **Refused merges.** `pull.py` notes a machine whose work does not compile here in `refused.json`. Once the
    head it clashed with is on main, the feeder has that machine merge main and repair its own work, and the next
    pull merges it. A merge can still break the game without a compile error (a dropped lookup line): only a game
    load shows that, so read the seam check's error text, not only its count.
19. **Photo build batches.** `build_batches.py NAME` turns a photo's joined list into batches of about fifty
    entries by place. Queue one batch of a photo first: if the worker answers that the game has no such place,
    hold the rest (`held-photo.json`). Second tries for batches under 80 are made from the status lines.
13. **Finish.** Destroy the machines when their work is merged, confirm none is left and report the cost.

## Push and deploy

During refine work run `npx tsc --noEmit`, `npx vite build` and
`npm run check:seams`. Bake only rooms you own with
`npm run bake:room -- ROOM_FOLDER`. `npm run build` also rebakes every
stale room in every building, so keep it for a release.
Deploy after every 5 finished objects, and at once for a fix the owner asked for.
For visual milestones, inspect the output of `npm run capture`. Run `npm run report`
for the [progress page](progress/README.md#update-the-progress-page).
Check the [usage meter](usage.md) and follow the [release guide](releases.md).

## Route performance

For each workflow that changes playback, compare the affected route
with its baseline. Use the configured performance limits. Defaults are
60 FPS desktop and 30 FPS mobile, with p95 at most 20 and 40 ms
respectively. Flag any frame above 100 ms. Keep untested devices open.

Use [OPTIMIZE](../../docs/10_OPTIMIZE_how_to_run.txt). Add ?stats to a
playable URL. For the noodle shop use ?start=noodles&stats. Keep the
tab visible. Warm up for five seconds, then repeat a ten-second walk
and turn three times. Use the same path and interactions each time.
Reload for another test. Check the actual tier and drawing buffer size.
Report the size of each new model file. One floor's furniture file reached
7.4 MB and loads at startup.

Read the overlay or copy JSON.stringify(window.kowloonStats.samples)
after route 3/3. Record three samples per real device. Use the build
revision and a stable route name. Keep emulation separate.

## Noodle workshop regressions

"Pasta room" and "noodle shop" refer to the Kwong Ming noodle workshop.
Start at noodleWorks() in world/kowloon/studies/shops/noodle.ts.
Trace room, bench, cast and shop-only placements in noodle-shop.ts.
Include the left wall finish and rear partition in noodle-room.ts.
Exclude the repair stall, lane and shared component definitions.

Compare the study and placed shop. Check the maker against the wrapping
table throughout the lean and the helper upright beside the maker.
Verify lamp order and world positions after rotation, including the
single phone fill. Check navigation.ts solids, mixer, cutter, flour bags
and steamer against new furniture. Confirm tray and drying tags used by
factory.ts still resolve. List new textures in art/README.md.

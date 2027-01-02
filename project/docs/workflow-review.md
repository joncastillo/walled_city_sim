# What to run on the persistent map

Use the [coordinator](../tools/city/areas/README.md) for new work. Keep the
[original scene](scene-database.md) as a source of reusable models and research.
The game build still includes parts of that scene. Preserve those dependencies.

## Resume or expand

1. Run `python project/tools/city/areas/run.py status`. Read the first
   ready area and its stage. Use `show AREA` for the brief and any hold.
2. After a source or geometry change, run the
   [16 handoff checks](../tools/city/review-places/README.md). Compare
   changed IDs. An incomplete report blocks a new assignment.
3. For "expand the map from here", preview `expand`. Check the proposed
   boundary, changed inputs and open jobs. Repeat with `--apply` to save.
   An unfinished group resumes. Once the walk is checked through 11,
   the next group takes up to three nearby buildings by default.
4. Run `capacity` before allocating PCs. Claim only the listed work.
   A user must authorize paid computing. The fleet is paused during
   performance work. Renting an image machine for a research task wastes time.

## What each stage decides

| Step | Work and evidence required |
| --- | --- |
| 01 Setup | Record one boundary, period, view and first walking test. The queue stores these on registration. |
| 02 Research | Check the observation date, place, use and uncertainty. Save conflicting sources and the scale at which each applies. |
| 03 Layout | Fit the footprint, steps, partitions and openings. Check access, the meter and water feed before furnishing. |
| 03B Places | Read map keys, accounts and photo backgrounds for street sites, shrines, wells, steps, signs and roof additions. |
| 04 Cutouts | Resolve overlaps and gaps. Check scale and support. Pin the inventory and boundary or explain an empty space. |
| 04P Placement | One worker proposes poses. Check the whole route, fixtures, support and nearby rooms before accepting. |
| 05 Refinement | Inspect the existing object at arm's length and in context. Fix the shape, texture coordinates and lighting first. |
| 05M Materials | For a remaining defect compare the same two or more locked views. Check relief, colour, highlights and device budgets. |
| 06 Characters | When requested, check the cast and clothing against the documented activity. |
| 07 Motion | Check contacts, transitions and clearance during each requested action. |
| 08 Audio | Check requested ambience, contact sound, speech and timing in play. |
| 09 Lighting | Verify the combined scene, changed bake inputs and continuity across adjoining surfaces. |
| 10 Performance | Record the tested route, hardware, frame time and memory on desktop and mobile. Mark emulation explicitly. |
| 11 Playtest | Walk both ways. Test doors, stairs, roof approaches, joints, neighbouring areas and the return path. |
| 12 Feedback | For a report, reproduce the original view, preserve the comment and verify the correction there. |

The checks for 05M, 06, 07, 08 and 12 run when requested. Integration,
lighting, performance, playtesting and final feedback stay on the host.
A worker can propose a change. A second reviewer checks it in the project
and records the result. A review in the database alone cannot change a model.

A building owns its shell. A room, wall face, roof and alley segment each
have a separate boundary. A common meter, opening, pipe or three-dimensional
placement cell can block two tasks from running together. For impassable
surroundings, check only what is visible, skyline, occlusion and collision
at the walkable edge. A map label alone provides no interior.

## How much can a source tell us?

- A passage naming an altar on a street creates a street-level lead.
  Preserve its exact words and locator. Check a survey symbol, marker or
  photo against a corner, doorway or identifiable wall. Hold the location
  if it still has several plausible sites.
- A numbered address can establish a building. Identify a specific room
  from a dated plan, an identifiable section or a corroborated account.
  A street trade alone cannot identify a shop, let alone its upper flats.
  Record use, position and appearance separately.
- For an uncovered object, [check earlier components and period
  designs](period-variants.md). Search the local collection first. For a
  new search, try the product, district, a Chinese name and 1989. Check
  the dated record, the original image and the visible feature. Record
  credit, source URL, date, region, uncertainty and permitted use.
- A real comparison can support construction, wear and proportions.
  Invented details keep the `fictional` label. Preserve the original text
  and a link to any [generated study](../../tools/workflow/areas/README.md).
  Reopen the affected check when direct evidence arrives.
- A room without adequate photographs can be drawn from the measured shell
  with a marked inference or fictional brief. Keep windows, the inner side
  of the air conditioner, toilet, pipes, doors and walking space reserved.
  Retain a blank room where the evidence or purpose calls for one.

## What to automate

Use Python for coverage, hashes, duplicate candidates, fitting, queue
selection and comparisons with the previous run. Show one short packet
and the actual source images needed for that decision. Keep the full
manifest private. Read a full log only to diagnose a specific failure.

The [search trial](research/places.md#finding-a-picture-without-moving-it)
found a useful role for local embeddings. They increased the number of
queries with a relevant photo among the suggestions from 15 to 21 out
of 26. The 4B and 8B text models matched 126 and 137 of 314 checked
assignments. Keep those models on search assistance. A title prediction
cannot approve an address or a score.

Use the optional image pass only after checking the existing material.
Use a height map for shallow relief and check the normal direction under
moving light. Roughness and exposed metal affect reflections in the
renderer. Baking a reflection into the colour map would freeze it in place.
Reject a loss in either view or a failure on either device budget.

## Checks on 2 January 2027

The first group covers Yi Hok and three neighbours. There are four
independent research packets and zero image assignments. The database
indexes 283 buildings, 193 surrounding areas, 47 wall faces, 16 alley
segments and four roofs. These counts describe indexed work. Check
`status` for progress. The other wall and roof scopes open with later groups.

The [photo inventories](../tools/city/review-places/README.md#check-an-existing-photo-inventory)
preserve 85,615 candidates across 475 tiles of 38 pictures. There are
41,771 possible overlap pairs, 23 boxes to recheck and 2,201 small batches.
A sample of 113 packets had a median of 3,725 tokens with o200k_base.
Count a verified object only after the original and its overlaps are checked.
An indexed photograph can still have missing objects.

The service graph includes 8,338 estimated units and 104 unassigned
meter slots. Its feeds support placement and continuity checks. They
cannot identify individual households. The original lane's 85 room records
remain separate. The new room register is empty at this checkpoint.

The first study runner test used known PNG files and an interrupted
model response. It verified recovery and provenance. The first real
study still needs independent visual review and a device cost check.

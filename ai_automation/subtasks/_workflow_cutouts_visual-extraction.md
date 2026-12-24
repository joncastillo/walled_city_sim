# Turn a photo into building instructions

Keep the original unchanged. Give each photo a stable ID. On a working
copy, mark overlapping regions that cover the view. Use a single region
for a simple photo. Start with the region blocking the next task.

| Pass | Look for |
| --- | --- |
| 1. Layout | Levels, distances, openings, routes and sightlines |
| 2. Objects | Fixtures, furniture, vehicles and their supports |
| 3. Parts | Frames, panels, recesses and moving joints |
| 4. Hardware | Hinges, locks, seals, pipes and wiring |
| 5. Fine detail | Screws, nails, scratches, corrosion and repairs |

Read the whole image first. Inspect small details at native resolution.
Mark unreadable or hidden features as unknown. Enlarging an image cannot
recover missing evidence. Use a repeated detail once and note its spacing.

## List a dense photo tile by tile

A crowded photo or a drawing of a building cut open holds hundreds of things. One look at the whole
image keeps a few dozen and loses the rest. List such a photo in tiles.

1. Cut the photo into overlapping tiles and enlarge each one, so the smallest object is easy to see.
   Keep the grid with the photo, so a box on a tile can be turned into a box on the photo.
2. List one tile at a time, corner to corner. Give every thing its own entry: kind, box, what it is,
   colour, material, wording, size guess, wear, and the room or place it is in. Count repeats in
   one entry ("ten cups"). In a cut-open drawing every room is an entry, and so is everything in it.
3. Draw the boxes on the tile and look at what has no box. Add it and draw again. The tile is
   done when a whole look adds nothing.
4. Join the tile lists. An entry that two overlapping tiles both hold counts once.
5. Listing and building are separate tasks. Plan the build from the joined list, worst match first.

A photo is saturated when every tile is listed and a fresh agent, shown the boxes, adds nothing.

## Hand off each useful finding

Save a numbered overview and a close crop. Keep the surrounding context
for scale. Record the source and the crop in original pixels (left, top,
width, height).
Give each finding an ID and a short description. Link it to its task.

| Recipient | What to send |
| --- | --- |
| Layout | Position, neighbours, clearance and a scale anchor. Label estimates. |
| Blender | Profile, depth, joints, fasteners and which parts move. |
| Materials | Finish, wear and what appears to be shadow or reflection. |
| Lighting | Visible sources, shadow direction and uncertain reflections. |

For example, "P04, crop 3. Two screw heads are visible on the upper hinge.
The lower hinge is hidden. Model the hinge and use normals for the screws
unless they change the outline."

Send each finding as soon as it is useful. Keep private files local and
update [coverage](_workflow_cutouts_reference-coverage.md) without waiting for
the whole photo to be finished.

## Compare each cutout

Work through one photo at a time. Give each useful detail a stable ID
and a source rectangle. Keep the original unchanged. Record the scene
task, camera and corresponding area of the game image for each pass.
Reuse a frame for several details when it shows them clearly.

Compare the named feature at the same scale. Record the build, scorer,
score, visible difference and next fix. Keep earlier passes. Mark a
missing view pending. Give zero only if a valid view shows the feature
is absent. Flag a different location or angle as a detail study.
Never count it as proof of placement or approval of a whole scene.

Check the next unresolved detail before repainting an entire object.
Use the project's review viewer and read any saved feedback first.
If a detail cannot be seen or does not belong here, explain why and move on.

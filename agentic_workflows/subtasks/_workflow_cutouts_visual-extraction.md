# Turn a photo into building instructions

## Before you start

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

## Steps

### List a dense photo tile by tile

For a crowded photo or cutaway drawing, inspect small sections in turn.

1. Divide a working copy into overlapping tiles. Save the grid so you
   can map each box back to the original image.
2. Scan each tile from corner to corner. For each item, record its type,
   bounding box, appearance, colour, material, text, estimated size,
   wear and location. Group repeats with a count, such as "ten cups".
   In a cutaway, list each room and its contents.
3. Draw the boxes on the tile. Inspect uncovered areas and add missing
   items. Repeat until a full scan finds nothing new.
4. Merge the lists and remove duplicates where tiles overlap.
5. Plan the build from the merged list. Start with the largest mismatch.

Mark a dense photo as saturated only when every tile has a list and a
second reviewer finds no additional items after checking the boxes.

### Hand off each useful finding

Save a numbered overview and a close crop. Keep the surrounding context
for scale. Record the source and the crop in original pixels (left, top,
width, height). For the [photo import manifest](photo-research.md),
convert width and height to the right and bottom edges by adding
them to the left and top coordinates, respectively.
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

### Compare each cutout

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

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Coverage | Match each region to its applicable passes. For dense images, verify tile coverage and remove duplicates. |
| Location | Map each crop back to the original and check its task ID and description. |
| Comparison | Show the corresponding game view at the same scale. Leave missing views pending. |

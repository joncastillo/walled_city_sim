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

## Hand off each useful finding

Save a numbered overview and a close crop or cutout where permitted.
Keep the surrounding context for scale. Otherwise record the source link
and crop coordinates in original pixels (left, top, width, height).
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
update [coverage](_workflow_reference-coverage.md) without waiting for
the whole photo to be finished.

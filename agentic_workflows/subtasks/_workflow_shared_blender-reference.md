# Match a Blender render in play

## Before you start

Use one matched view for each new or substantially reworked realistic
3D scene. Start with a small area the player can reach. The scene owner
keeps the comparison. Reuse it for smaller edits while its inputs match.
For stills delivered from Blender, skip the steps for moving the result into the game.

## Steps

### 1. Match the view

For a reconstruction, [match the original camera](_workflow_shared_photo-matching.md#match-the-camera-first)
and use it in both Blender and the player. Keep the normal gameplay
camera available to check the result in motion.

Save the source photos and the best playable frame separately. Pick a
second angle that reveals depth. Record the scene revision, camera position
and aim, vertical field of view, resolution, time, light state and exposure.
Match the playable camera in Blender. Check that nearby and distant edges
line up before judging detail. Record any differences in colour management.

Before rendering again, check what changed. Reuse the Cycles image for
runtime-only fixes. For a local material change, preview the affected
region first. Save a new full frame only when the reference needs updating.

Use a connected Blender MCP session or run Blender with a local Python
script. Verify you can open the rendered image. Keep the source scene or
rebuild script, settings and outputs in the project's approved locations.
If Blender is unavailable, use the project's equivalent offline renderer
or record the missing comparison and continue independent work.

### 2. Build and inspect in Blender

Read the [crop notes](_workflow_cutouts_visual-extraction.md) beside the full
view. Link the feature ID to the component. Ask for another angle when
depth or construction is unclear. Continue with supported parts.

1. Bring in the existing geometry or rebuild the visible section from
   shared measurements. Include nearby surfaces that cast shadows or
   appear in reflections. Check a grey render for scale, gaps and contact.
2. Model depth the player can see from an angle. Try a recessed door,
   rounded frame edges and separate hinges before adding dirt. Check UVs
   with a grid. Use the [object pass](_workflow_refine_object-and-material-pass.md) for
   scans, approved artwork, normals and roughness.
3. Light the scene from its openings and fixtures. Use quick Cycles
   previews to inspect contact shadows, bounce and reflections. Check the
   second angle. Save a clean render once noise no longer hides the detail.
   Compare it with the photos. A render cannot establish historical facts.

### 3. Bring one improvement into play

| What you see | What to try next |
| --- | --- |
| Both views miss the photo in the same way | Correct the shared shape, finish or light source first. |
| Depth disappears in play | Check scale, axes, normals and detail level. Keep silhouette and moving parts as geometry. |
| Relief or shine disappears | Check UVs, tangent direction, colour space and texture tier under moving light. |
| The doorway loses depth or glows | Compare direct light, indirect light and exposure separately. Check what the bake covers. |

Keep one editable source per part. Export a supported mesh such as GLB
or reproduce a reusable shape in code. Preserve pivots, collision and
interaction points. Bake fine relief to a normal map where useful. Check
the [lighting path](_workflow_lighting_environments.md#lighting) before baking
static light. Keep view-dependent highlights out of base colour.

Use the photo, Cycles render and playable baseline to judge the candidate.
Check a second angle when depth is unclear. Record the visible gain and
remaining difference. [Measure performance](_workflow_shared_checks.md#measure-performance)
only when needed.
Use the playable pair for review and scoring. Keep offline studies separate.
If only the offline version improves, leave the task open.

Refresh only affected views when inputs change. Save the best version and
next test in the scene database. Switching tools does not reset the
[attempt limits](_workflow_shared_run.md).

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Camera | Compare near and far edges in Blender and the game from the same camera. |
| Improvement | Show the defect before and after the change in play. Check a nearby angle for lost depth. |
| Cost | Record the retained version, remaining difference and any required performance measurements. |

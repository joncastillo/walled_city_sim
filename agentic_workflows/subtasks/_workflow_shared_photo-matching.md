# Match a photograph

## Before you start

For a reconstruction, reproduce the visible scene as closely as the
evidence allows. Start with one view. Reuse its camera and measurements.

## Steps

### Choose the evidence

Confirm the location, date and direction of view. Pick one target photo.
Use other views to resolve depth or hidden parts. Keep different dates
separate. A similar street can guide materials and construction without
establishing where a particular door belongs.

### Match the camera first

Use vanishing lines, the horizon and a known dimension to estimate
camera position, orientation and field of view. Use Blender or a camera
matching tool such as fSpy. Match the original crop and aspect ratio.
Save the camera and reproduce it in the final viewer.

Overlay the render on the photo at half opacity. Align near and far
landmarks across the frame. Check a separate landmark you did not use
for alignment. If many edges drift together, revisit the camera or plan
before moving individual objects. Never stretch the render to fit.

### Rebuild what is visible

Use the [annotated photo](_workflow_cutouts_visual-extraction.md). Work from
building outlines to openings, objects, hardware and surface wear.
Match empty spaces, overlaps and shadows as carefully as the objects.

- Give each distinct feature an ID. Record its outline in the photo,
  supporting surface, orientation, dimensions and evidence for depth.
- Anchor known placements to the scene. Reuse parts without randomising
  their visible position, size, wording or finish.
- For a sign, straighten a crop to read the artwork. Preserve
  line breaks, letter spacing, borders and damage. Match its brackets,
  thickness and projection. Mark unreadable text and seek another view.
- Keep inferred parts separate. Preserve passable routes and real depth.

### Judge the result

Compare the final render with the chosen photo. Toggle the overlay
to find missing, extra or shifted features. Log the worst discrepancy
and its location. For clear edges, measure the offset in source pixels.
Set a tolerance from the image resolution and edge clarity before editing.
Label uncertain edges instead of guessing their position.

Fix the largest mismatch and repeat under the [quality target](_workflow_shared_checks.md#quality-target).
Keep the result provisional while a clearly visible feature is missing,
invented or outside its agreed tolerance. Confirm depth from a second
angle where available. Limit any match claim to the checked view.
Leave hidden areas and unsupported claims open.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Alignment | Check a landmark excluded from camera fitting. Record edge offsets in source pixels against the chosen tolerance. |
| Visible detail | Toggle the overlay and locate missing, extra or shifted features. Check depth from another view when available. |
| Limits | Identify the verified view and list unresolved edges or hidden areas. |

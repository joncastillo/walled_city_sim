# Plan

## Project goals

1. **Ultra realism.** Judge the object up close, in motion and in the
   assembled scene. Check real depth, surface response and physical contact.
2. **Accurate representation.** Match the place and period. Cite the source
   for each visible detail. Keep unknown dimensions and layouts provisional.
3. **Highly modular architecture.** Build each design once. Keep its geometry,
   materials and behaviour reusable. A location owns placement and evidence.

Apply all three goals to every pass. A beautiful image cannot verify a
location. A good camera match cannot verify hidden surfaces. Use the
[object loop](scene-workflow.md#one-object-at-a-time) before moving on.

## Current scope

Start on the [persistent map](../tools/city/areas/README.md). Mei begins above
the Yamen at `?city=experimental&area=lane&start=yiHokRoof`. Read the next
assignment before changing a building. A request to expand starts at the
current work area and adds up to three nearby buildings by default.
Keep the original lane and the retired north block available for comparison.

One stretch of the road is a [Fable-only zone](fable-zone.md): no other model works there.

### Original lane brief for comparison

The following instructions describe the earlier work. Use them to understand
an existing module or reproduce an old view when requested.

Refine the original 26 m of Kwong Ming Street between the two junctions.
Start in the playable lane with `?area=lane`. Keep the north passage open to Tung Tau Tsuen Road.
Use the [original lane brief](../world/kowloon/ground/kwong-ming/original-lane-run.md) for the boundary,
photo targets and review rules.

1. Walk the existing lane and enter the affected shop or room. Compare
   the route with the resident plan and the view with a period photo.
   Check entrances, stairs and sightlines before adding detail.
2. Choose one visible mismatch. [Find the reference crop and check for
   a reusable component](../../tools/reference-search/README.md). Compare the
   revised object from the same camera. For this edition, exclude lighting
   and exposure differences from all review scores and pass decisions.
3. Test the scene in use. Can Mei reach the object? Does the close-up show
   what she describes? Check requested character actions against the placed
   props, and listen to the [documentary narration](../game/documentary/README.md)
   in context. Keep phone materials lightweight and record the tier tested.

Use the [scene workflow](scene-workflow.md) for the next pass and the
scene report for object status.

Before remodelling furniture or fittings in Wing On, check the [reuse inventory](../world/kowloon/buildings/mei-building/reuse-inventory.md).

## Full-city blockout and rebuild order

1. Trace the building bases from the resident plan. Use simple volumes with
   matching collision. Keep estimated heights, footprints and level changes
   marked in the map data until better evidence is available.
2. Connect the ground-level streets, alleys, courtyards and exits so Mei can
   walk across the city. Place Mei Tung Estate across Tung Tau Tsuen Road
   using the period plan and the [estate references](research/tung-tau-tsuen-road.md).
   Test junctions and exits from both directions at walking height.
3. Rebuild the areas with photographs of the actual location first. Start with
   a view that can be matched to the plan and camera. Use the photo to place
   doors, shop signs, services and materials. Draw the unknown areas as simple
   blocks until their turn. Use period comparisons for details where needed
   and mark those choices as inferred.
4. Review each rebuilt area as a continuous walk. Check that the shop fronts,
   street activity and everyday fittings match the place and period.

## Backlog

Flag conflicting visitor reports before passing either to a worker. Keep both requests, their evidence, and the decision in
the scene database. A future review page could compare both choices and collect votes. Voting rules and timing are still open.

## Visual references

Use Kowloon plans and photographs for historical details. Use the
[Sutro Baths reconstruction](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/main/skills/gpt-6-3-astra-cases/recipes/sutro-baths-blender-6-3.md)
and [Tokyo Platform](https://norio.github.io/tokyo-platform/) as examples
of how a reconstructed place reads at walking height.

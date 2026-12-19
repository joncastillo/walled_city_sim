# How to create an object

Start with a shelf and a printed can. The shelf needs grain you can see in side light. The can needs a readable label that stays flat as it turns.

```mermaid
flowchart TD
  A[Measure the object] --> B{Does it change depth, outline or movement?}
  B -->|Yes| C[Model the parts and test the fit]
  B -->|No| D[Choose the surface]
  C --> D
  D --> E{Repeating surface?}
  E -->|Yes| F[Reuse a material or build a shared pattern]
  E -->|No| G[Reuse artwork or paint the distinctive detail]
  F --> H[Set the scale and shine]
  G --> H
  H --> I[Check the assembled object from several angles in the room]
  I -->|Shape fails| C
  I -->|Finish fails| D
```

## Build the shape

Put the model, local behaviour and a short README under `components/<category>/<slug>/`. Use metres. Document the pivot so another room can place the object correctly. Add it to the [queue](textures/pending.md) in the same commit.

Check both [construction and materials](textures/objects.md) before closing a queue row. Reuse existing maps when they still fit. Remap new faces and move wear to the new contact points.

Model a bent shelf edge, rolled can rim or deep dent. A normal map changes how a surface catches light. It cannot change the silhouette.

## Choose the images

Build repeating walls, paving and tile in code. Share one base and place
wear where it happens. Follow the [surface guide](textures/common.md#choose-the-tool)
for the in-game comparison. For other finishes:

- **Existing artwork.** Keep good Krea labels and their variations. Only repaint the parts that need it.
- **Scanned material.** Start with [the catalogue](../materials/scan-catalog.ts) and [credits](../materials/CREDITS.md). For a new scan, check its licence, record the source and repeat width, and keep raw files under `.local/scans/<id>/`. Use the same crop and scale for every map.
- **Krea.** Use it for missing colour artwork or a particular pattern of wear. Keep shadows and highlights out of the painting. [The local paint tool](../tools/textures/paint.py) uses a scan and a colour sample. It [checks the painting](textures/common.md#check-a-krea-painting) before you try it in the game. Its generated normal estimates relief from brightness. Inspect it carefully before use. Never give printed letters or a painted shadow physical depth.

## Get depth and shine right

| Image | Where to get it | Check |
| --- | --- | --- |
| Base colour | Procedural pattern, scan diffuse image, existing art or Krea | Use sRGB. Keep printing here. |
| Height | A matching scan's height or displacement channel, or a hand-made mask of the dents | Check the supplier's black and white convention. Without measured scale, depth is an estimate. |
| Normal | Prefer the scan's OpenGL normal. Otherwise use a height-to-normal filter on the height mask. | Keep it in linear data space. Move a light across the dent and check that it sinks inward. |
| Roughness | Use the matching roughness scan or paint masks for paper, exposed metal, worn varnish and dirt. | Dark gives tight reflections. Light gives broad ones. Use linear data. |

For the "shimmer map", start with roughness. If a source supplies linear glossiness, use `roughness = 1 - glossiness`. Specular strength describes how much light reflects and cannot be inverted into roughness. A metal lid also needs an appropriate metal material. The paper label does not.

[scans.ts](../materials/scans.ts) loads `Diffuse`, `nor_gl` and `Rough` from `public/surfaces/`. A separate height image is optional. Use the [shared guide](textures/common.md) for prop filenames and review commands. Vite runs [texture_tiers.py](../tools/texture_tiers.py) automatically. Restart it after replacing artwork.

## Vehicles and machines

Use the double-decker as a test. Match one wheel, a doorway and a window to photos of the same bus type. Check their size against the body before repeating them.

1. Model the silhouette and the gaps that reveal depth. Recess the door steps and window glass. Add rounded frames, rubber seals, sliding channels, hinges, handles and the metal lip at each opening.
2. Round the tyre shoulders. Give the rim depth, cut the vents and add the hub, bolts and valve. Model the large tread grooves. Use a repeating normal for fine cuts and raised sidewall lettering. Check wheel rotation and road contact.
3. Paint the livery and destination signs at readable scale. Keep the glass, seals, paint, exposed metal and tyres on separate materials. Keep reflections live. Check the five projections in `engine/drape.ts` for seams and unwanted paint on fittings.
4. Use local normal and roughness maps for stamped panels, scratches, rain tracks and polished edges. Keep dirt near drains, seams and wheel spray. Vary wear between repeated windows.
5. Walk around the near side and watch the bus pass in daylight and wet night light. Save a close view of the door, wheel and window in grazing light. Check High, Mid and Low. Simplify distant geometry after the close views pass.

## Place it

Vary board alignment, wear, gaps and stock levels with a stable seed. Keep objects supported. Check the whole shelf from both ends of the aisle, then inspect one label close up. Compare [High, Mid and Low](textures/quality.md).

For a blind comparison, [review.py](../tools/textures/review.py) prepares and checks the evidence. It cannot decide whether a surface looks real. Leave the retired automated queue paused. See the [object checklist](textures/objects.md).

# How to create an object

Start with a shelf and a printed can. The shelf needs grain you can see in side light. The can needs a readable label that stays flat as it turns.

```mermaid
flowchart TD
  A[Measure the object] --> B{Does it change the outline?}
  B -->|Yes| C[Model the shape]
  B -->|No| D[Choose the surface]
  C --> D
  D --> E{Matching material scan?}
  E -->|Yes| F[Use the matching maps]
  E -->|No| G[Keep or paint the colour and author relief]
  F --> H[Set the scale and shine]
  G -->|Existing artwork| H
  G -->|New Krea painting| J{Codex or Claude Code approves?}
  J -->|Yes| H
  J -->|No| K[Retry up to twice, then inspect the scores]
  H --> I[Turn the light and check in the room]
```

## Build the shape

Put the model, local behaviour and a short README under `components/<category>/<slug>/`. Use metres. Document the pivot so another room can place the object correctly. Add it to the [queue](textures/pending.md) in the same commit.

Model a bent shelf edge, rolled can rim or deep dent. A normal map changes how a surface catches light. It cannot change the silhouette.

## Choose the images

- **Existing artwork.** Keep good Krea labels and their variations. Only repaint the parts that need it.
- **Scanned material.** Start with [the catalogue](../materials/scan-catalog.ts) and [credits](../materials/CREDITS.md). For a new scan, check its licence, record the source and repeat width, and keep raw files under `.local/scans/<id>/`. Use the same crop and scale for every map.
- **Krea.** Use it for missing colour artwork or a particular pattern of wear. Keep shadows and highlights out of the painting. [The local paint tool](../tools/textures/paint.py) uses a scan and a colour sample. It [checks the painting](textures/common.md#check-a-krea-painting) before you try it in the game. Its generated normal estimates relief from brightness. Inspect it carefully before use. Never give printed letters or a painted shadow physical depth.

## Get depth and shine right

| Image | Where to get it | Check |
| --- | --- | --- |
| Base colour | Scan diffuse image, existing art or Krea | Use sRGB. Keep printing here. |
| Height | A matching scan's height or displacement channel, or a hand-made mask of the dents | Check the supplier's black and white convention. Without measured scale, depth is an estimate. |
| Normal | Prefer the scan's OpenGL normal. Otherwise use a height-to-normal filter on the height mask. | Keep it in linear data space. Move a light across the dent and check that it sinks inward. |
| Roughness | Use the matching roughness scan or paint masks for paper, exposed metal, worn varnish and dirt. | Dark gives tight reflections. Light gives broad ones. Use linear data. |

For the "shimmer map", start with roughness. If a source supplies linear glossiness, use `roughness = 1 - glossiness`. Specular strength describes how much light reflects and cannot be inverted into roughness. A metal lid also needs an appropriate metal material. The paper label does not.

[scans.ts](../materials/scans.ts) loads `Diffuse`, `nor_gl` and `Rough` from `public/surfaces/`. A separate height image is optional. Use the [shared guide](textures/common.md) for prop filenames and review commands. Vite runs [texture_tiers.py](../tools/texture_tiers.py) automatically. Restart it after replacing artwork.

## Place it

Vary board alignment, wear, gaps and stock levels with a stable seed. Keep objects supported. Check the whole shelf from both ends of the aisle, then inspect one label close up. Compare [High, Mid and Low](textures/quality.md).

For a blind comparison, [review.py](../tools/textures/review.py) prepares and checks the evidence. It cannot decide whether a surface looks real. Leave the retired automated queue paused. See the [object checklist](textures/objects.md).

[Reconstruction](README.md) / [Run archive](runs.md)

# When a good score hides a bad surface

![Asphalt and pavement tiles](../../public/progress/textures/road-tiles.webp)

*Walled City Sim, 18 December 2026. Claude Sonnet 5.5 directed Krea 2 at
0.90 strength over grey noise. The team picked the left tile in each
row and made both repeat seamlessly.*

## The road looked like concrete

| Reference scan | Trials | Installed road |
| --- | --- | --- |
| ![Asphalt aggregate](../../public/progress/textures/asphalt-reference.webp) | ![Road texture passes](../../public/progress/textures/asphalt-passes.webp) | ![Road and pavement in the game](../../public/progress/textures/road-game.webp) |

*Left, [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01)
by Rob Tuytel, Poly Haven, CC0. Centre and right, Walled City Sim trials
and game capture.*

The first reference was a 218 by 74 pixel patch from
[rwp-roger on Flickr](https://www.flickr.com/photos/rwp-roger/2350913856/).
A pale, blurry result scored well because the crop itself was blurry.

| Stage | Legacy similarity / 100 | Decision |
| --- | --- | --- |
| Original | 25.8 | Too dark, with gravel-sized lumps. |
| Six paintings | 65 | The best looked like concrete. Compare at equal exposure. |
| Four lighter paintings | 55 | Replace the tiny reference. |
| Six scan-based variants | About 65 | The repaint lost the sharp aggregate. |
| Scan with procedural wear | 90.5 | Keep a 10 m repeat, soft patches and polished tyre tracks. |

The last score measures similarity to the same scan. It cannot tell us
how convincing the street looks at walking height. The [surface log](surfaces.md)
shows the same problem on the stair plaster and wet lane.

## Three treatments for one shelf

| Original | Sonnet boards | Sonnet boards with wear |
| --- | --- | --- |
| ![Original shelves](../../public/progress/wood/control/A/group.webp) | ![Broader boards](../../public/progress/wood/sonnet/B/group.webp) | ![Edge wear](../../public/progress/wood/sonnet/C/group.webp) |

*Walled City Sim, revision ffd2002. The two variants are by Claude Sonnet
5.5. All three use [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks)
by Dimitrios Savva and Rico Cilliers, Poly Haven, CC0.*

The [reference photographs by Mk2010](https://commons.wikimedia.org/wiki/File:Grocery_stores_in_Hong_Kong,_1960s_(HKMH).jpg)
and [Gzdavidwong](https://commons.wikimedia.org/wiki/File:Grocery_stores_in_Hong_Kong_1960s.JPG)
show a muted finish. Sonnet finished before the shared photos arrived.
Fable received them partway through, and Astra had them at the start.

| Maker | Boards vs original | Worn vs original | Wear vs boards |
| --- | --- | --- | --- |
| Sonnet 5.5 | Boards 64.4 | Worn 62.2 | Tie |
| Fable 5.2 | Original 66.7 | Worn 62.2 | Boards 64.4 |
| GPT-6.3 Astra | Boards 62.2 | Original 64.4 | Tie |

These scores belong to the preferred set in each pairing. The final
decision kept the original. Sonnet subdivided the wood from 360 to
128,868 triangles. Fable and Astra kept 360 and calculated wear in the
shader. Comparable frame times were unavailable.
[Review evidence](../../progress/material-results.json) /
[Inspect all seven views](https://kowloon.joncastillo.dev/progress/material-study.html)

## Crossing the salon threshold

| Original | Sonnet | Fable | Astra |
| --- | --- | --- | --- |
| ![Baseline](../../public/salon-lighting/baseline/threshold.webp) | ![Sonnet daylight](../../public/salon-lighting/sonnet/threshold.webp) | ![Fable daylight](../../public/salon-lighting/fable/threshold.webp) | ![Astra daylight](../../public/salon-lighting/astra/threshold.webp) |
| ![Baseline night](../../public/salon-lighting/baseline/night.webp) | ![Sonnet night](../../public/salon-lighting/sonnet/night.webp) | ![Fable night](../../public/salon-lighting/fable/night.webp) | ![Astra night](../../public/salon-lighting/astra/night.webp) |

*Walled City Sim captures, 18 December. Sonnet and Fable baked daylight
and fluorescent light separately. Astra adjusted daylight and exposure
at runtime. Each column follows the same camera path.*

Look at the chair from outside and then watch the mirror as the camera
enters. The [matched walks](https://kowloon.joncastillo.dev/salon-lighting/)
were replayed at 1440p. The record names no winner.

[Next, the ten-object comparison](comparisons.md)

[Reconstruction](README.md) / [Run archive](runs.md)

# From the alley to the shop counter

| First playable lane | Shopfronts | Light and weathering |
| --- | --- | --- |
| ![First alley](../../docs-project/progress/2026-12-17/01-first-alley.png) | ![Barber and basin](../../docs-project/progress/2026-12-17/02-frontages.png) | ![Surface pass](../../docs-project/progress/2026-12-17/03-lighting.png) |

*Walled City Sim, 17 December 2026. Chrome at 960 by 600 with normal rain.
These early views preserve earlier layouts.*

## Two doorways

| Reference | Early model | Revised model |
| --- | --- | --- |
| ![Hairdresser](../../public/references/study-9.jpg) | ![Blocked salon entrance](../../docs-project/progress/2026-12-17/15f9584/barber.jpg) | ![Gate and mirror](../../docs-project/progress/2026-12-17/86976ec/barber.jpg) |
| ![Noodle factory](../../public/references/study-8.jpg) | ![Workshop first pass](../../docs-project/progress/2026-12-17/15f9584/workshop.jpg) | ![Roller and sacks](../../docs-project/progress/2026-12-17/86976ec/workshop.jpg) |

*Left column, Greg Girard's [Hairdresser, 1989](https://timigi.com/Stuff/Archive/kowloon/kowloon.html)
and [family noodle factory](https://www.theguardian.com/artanddesign/gallery/2024/nov/19/inside-kowloon-walled-city-in-pictures).
Centre and right, Walled City Sim captures at 15f9584 and 86976ec.*

The salon photograph shows a mirror, a dryer and the space behind the
chairs. The noodle factory photograph shows how much floor the roller
and sacks occupy. We used these details to arrange the rooms. The
photographs alone cannot locate either doorway on the map.

| Kam Kee | Cycle repair | Salon |
| --- | --- | --- |
| ![Roast pork shop](../../public/progress/textures/kam-kee.webp) | ![Two bicycles and tools](../../public/progress/textures/cycle-shop.webp) | ![Chairs and steamer](../../public/progress/textures/salon.webp) |

*Walled City Sim shop studies, 18 December. Look for the range at the
back of Kam Kee, the folding gates at the cycle shop and the second
chair in the salon. The progress log credits Greg Girard's photographs
for the cycle shop. Its exact location is inferred.*

## Where painting worked

| Cars | Bus |
| --- | --- |
| ![Three vehicles before and after painting](../../public/progress/textures/taxi.webp) | ![Double-decker bus views](../../public/progress/textures/bus.webp) |

*Claude Sonnet 5.5 directed Krea 2 on Walled City Sim vehicle guides.
The cars looked cartoonish at 0.42. These pairs show 0.55. The bus kept
a separately drawn advert because the generated lettering was unreliable.*

| Distant buildings | Specifying the fittings |
| --- | --- |
| ![Painted tenement blocks](../../public/progress/textures/facades.webp) | ![Comparison of two facade prompts](../../public/progress/textures/facade-prompts.webp) |

*Sonnet and Krea 2, Tung Tau Tsuen Road study. The first set used 0.66
over flat blocks. A larger pass described individual materials and
fittings. Compare the [road photograph by Greg Girard](../../public/references/study-5.jpg)
from [M+](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-citytung-tau-tsuen-road-facade-20184/).*

## What had to move

![The street tap and washbasin](../../public/progress/textures/tap-impact.webp)

*Walled City Sim, 19 December. A surface shader replaced three bright
rings. Small waves disturb the reflection and droplets follow short arcs.
The surface settles when the tap stops.*

For the shop handoff, a 14-second Kimodo motion test ended 1.87 m from
the chair. That miss is why a hand target and a seat position matter
even when the motion looks natural. See the [recorded test settings](../../docs-project/progress/README.md#earlier-tests).

[Next, surfaces and lighting](materials.md)

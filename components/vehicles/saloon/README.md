# Private cars of 1980s Hong Kong

`saloon(color, hatch, number)` returns a car in metres, origin on the road under its middle, nose toward +X.
Call `await loadSaloon()` first to have the body at once; without it the body appears when the file arrives.
See it at `/?preview=saloon` (`&kind=hatch`, `&color=7a2a22`, `&angle=90`, `&far=5`).

| | Saloon | Hatchback |
| --- | --- | --- |
| Model | Nissan Bluebird 910 four-door, about 1981 | Honda Civic third generation three-door, about 1985 |
| Real size (m) | about 4.35 x 1.65 x 1.39, wheelbase 2.525 | 3.81 x 1.63 x 1.34, wheelbase 2.38 |
| In the game (m) | 4.3 x 1.65, wheelbase 2.525 | 3.8 x 1.65, wheelbase 2.38 |

The length and width of the old component are kept, so places and walk blocks stay valid. Maker's badges and
model names are left off. That these two models stood on this road is inferred: they were ordinary Japanese cars of
the time, but no photograph of the road that was checked identifies them. Colours, plate numbers and wear are invented.

## Sources

Looked at for shape only. No photograph is copied into a texture.

- Wikipedia, [Nissan Bluebird (910)](https://en.wikipedia.org/wiki/Nissan_Bluebird_(910)) (wheelbase; published lengths differ by market) and
  [Honda Civic (third generation)](https://en.wikipedia.org/wiki/Honda_Civic_(third_generation)) (dimensions).
- Wikimedia Commons: "1985-1986 Nissan Bluebird (P910 Series III) GL sedan 01" and "02", "Nissan Bluebird 910 GL
  (22853959262)", "910bluebird taxi rear view".
- Wikimedia Commons: "1983-87 Honda Civic third generation (10597666145)", "1984-1985 Honda Civic hatchback",
  "Honda Civic DX hatchback rear".

## Files

`build.py` builds `saloon.glb` (about 36,000 triangles a car) and `saloon-low.glb` (about 16,000, loaded on lighter
graphics): `blender --background --factory-startup --python components/vehicles/saloon/build.py`. `surfaces.ts`
paints the weathered paint and the other materials; there are no picture files.

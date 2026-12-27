# Small motorbikes

`motorbike(color, step, number)` returns one of two motorbikes common in the late 1980s, parked on its side
stand with the handlebars turned to the left. The origin is on the road under the middle, the nose points +X, the
bike leans to -Z. About 1.85 m long. Mei's walk blocks stay with the places that use it.

| `step` | Model |
| --- | --- |
| true (default) | Honda Super Cub 90 (the C70 is the same pressing): leg shields, enclosed chain, an open-face helmet on the carrier |
| false | Honda CG125: flat-topped tank, upright pushrod single, bench seat, chromed mudguards |

| File | What it does |
| --- | --- |
| `build/` | Builds the shapes in Blender: `blender -b -P components/vehicles/motorbike/build/model.py` |
| `cg125.glb`, `cub.glb` | About 34,000 triangles each |
| `cg125-phone.glb`, `cub-phone.glb` | About 15,000 each, used on lighter graphics |
| `finishes.ts`, `wear.ts` | Paint age, plates and materials. No custom shader. |
| `art/` | Tank and side cover markings, light on black. `guides.py` draws the flat guides. |
| `index.ts` | Loads and places a bike. The parts appear when the files have arrived. |

## Sources

Photographs on Wikimedia Commons, read for shape and the places of markings. None is in the repository or used in
a texture. All were taken long after 1989.

- CG125: [HondaCG125-1976](https://commons.wikimedia.org/wiki/File:HondaCG125-1976.jpg),
  [Honda CG 125 de 1976](https://commons.wikimedia.org/wiki/File:Honda_CG_125_de_1976.jpg),
  [Japanese CG125 with rectangular lamp](https://commons.wikimedia.org/wiki/File:CG125_1.jpg),
  [a second one](https://commons.wikimedia.org/wiki/File:%E3%83%9B%E3%83%B3%E3%83%80_CG125.jpg),
  [a worn one in daily use](https://commons.wikimedia.org/wiki/File:Honda_CG125.jpg).
- Super Cub: [Honda C90](https://commons.wikimedia.org/wiki/File:Honda_C90.jpg) (square lamp of the 1980s),
  [1972 Honda C70](https://commons.wikimedia.org/wiki/File:1972_Honda_C70.JPG) (side view of the pressings),
  [a delivery Cub](https://commons.wikimedia.org/wiki/File:Honda_Super_Cub_with_boxes_of_papers.jpg).
- Sizes: [C90 figures](https://moto-data.net/honda/c90-super-cub-passport-1966-1980) (length about 1.83 m,
  wheelbase 1.185 m, 2.50-17 tyres), [Honda CG125](https://en.wikipedia.org/wiki/Honda_CG125) (wheelbase about
  1.2 m, 18 inch wheels). Published CG125 figures differ by year and market, so they are good to a few centimetres.

`public/references` shows no motorbike close enough to measure.

## Inferred or invented

- No photograph used shows either model in Hong Kong in 1985 to 1989; that they were sold there then is taken
  from their being the common small Hondas of the period.
- Paint colours, plate numbers, the rear-only plate, the helmet and all wear.
- Hidden parts (underside, inner faces) and the exact places of cables.

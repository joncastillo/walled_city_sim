# Red box lorry

`redLorry(number)` returns the lorry in metres: origin at road level under its middle, nose toward +x, 5.9 long,
box 2.07 wide (mirrors stand further out), 2.86 high. `world/kowloon/north-block/road-vehicles.ts` places it.

## The truck copied

A Mitsubishi Canter of the fourth generation (1978 to 1985), wide cab, long body: twin round headlamps, the
maker's name across the grille, amber lamps with vent slats under the windscreen. Such lorries were still at work
in 1989. That this one stood in Hong Kong is not proven: the evidence for its colour, box and headboard is the
road photograph P06 (scene database), which is too small to show a model. The firm, plate and characters are invented.

| Source | Used for |
| --- | --- |
| [BE FORWARD listing of a 1980 K-FE211E wide long](https://www.beforward.jp/mitsubishi/canter/bf61280/id/55052/) | Size 5.95 x 1.99 x 2.10 m. A dealer's figure, not the maker's |
| [Wikimedia: Canter 20 MMC](https://commons.wikimedia.org/wiki/File:Mitsubishi_Fuso_Canter_20_mmc.jpg) | Front, mirrors, wipers, lamps |
| [Wikimedia: Canter FE114](https://commons.wikimedia.org/wiki/File:CanterFE114ColtDiesel.JPG) | Door, arch, wheels, mirror arms |
| [Wikimedia: 1984 Canter FE 211](https://commons.wikimedia.org/wiki/File:1984_Mitsubishi_Canter_FE_211_(8855226192).jpg) | Cab roof, grille, bumper |
| [Wikipedia: Mitsubishi Fuso Canter](https://en.wikipedia.org/wiki/Mitsubishi_Fuso_Canter) | Generation dates |

No photograph is stored here or used in a texture. Wheelbase, track and all depths are estimates from the photos.

## Files

| File | What it is |
| --- | --- |
| `red-lorry.py` | Builds both models: `blender -b --python components/vehicles/red-lorry/red-lorry.py`. It prints `OVERLAP` for faces that share a plane |
| `red-lorry.glb`, `red-lorry-low.glb` | About 33,500 and 18,000 triangles. Phones and the Low tier load the second |
| `materials.ts` | One finish for each material name in the model, painted on canvases |
| `art/*.webp` | Box side, headboard and door lettering. Flat guides until painted |
| `guide.mjs` | Draws those guides. Do not run it once painted pictures are in |

The two slivers `red-lorry.py` still reports are thin tubes crossing (a mirror arm, a quarter light bar).

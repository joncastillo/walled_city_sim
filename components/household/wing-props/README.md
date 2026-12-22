# Kwong Wing first-floor props

Use metres, Y up and +Z facing the viewer. Anchor the supporting surface at
the origin. A kettle sits on its burner centre, a television on its bottom
centre and a cistern at the bottom centre of the reservoir. Fittings can
extend below the reservoir.

Store approved, self-contained game exports here. Keep raw generations,
photo cutouts and review renders in private storage. Load the models once
with `loadWingProps()` and create a separate placement with `wingProp(name)`.
The game, lighting export and prop audit use the same loader.

| Name | Size in mm, width x height x depth | Source |
| --- | --- | --- |
| crt | 505 x 350 x 390 | tools-project/blender/kwong-wing/wing-crt.py |
| kettle | 250 x 222 x 217 | tools-project/blender/wing-kettle.py |
| cistern | 416 x 290 x 208, reservoir | tools-project/blender/wing-cistern.py |

Run `npm run dev`. Open `/?area=lane&start=wingHall1&story=off` and walk
to the flat under review. Check the support and adjacent clearances in two
views. Run `npm run check:seams` and rebake the first floor after placement.

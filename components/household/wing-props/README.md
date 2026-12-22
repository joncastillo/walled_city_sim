# Kwong Wing first-floor props

Use metres, Y up and +Z facing the viewer. Anchor the supporting surface at
the origin. The 1B kettle sits on the centre of the right burner.

Store approved, self-contained game exports here. Keep raw generations,
photo cutouts and review renders in private storage. Load the models once
with `loadWingProps()` and create a separate placement with `wingProp(name)`.
The game, lighting export and prop audit use the same loader.

| Name | Size in mm, width x height x depth | Source |
| --- | --- | --- |
| kettle | 259 x 222 x 217 | tools-project/blender/wing-kettle.py |

## Rebuild the 1B kettle

The current GLB contains the colour, roughness, metalness and normal maps.
Reuse them for profile changes that leave the guide and UV layout intact.

```sh
blender -b --factory-startup -t 4 --python-exit-code 1 --python tools-project/blender/wing-kettle.py -- .local/kettle --reuse-maps components/household/wing-props/wing-kettle.glb --paint
```

Inspect the three views before replacing the game GLB. In the end view the
opening should be centred on the neck. Run `npm run dev`, open
`/?area=lane&start=wingHall1&story=off` and walk to 1B to check the seat
on the burner and the gap to the wok. Run `npm run check:seams`.

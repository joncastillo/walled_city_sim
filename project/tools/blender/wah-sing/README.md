# Wah Sing sundry store (G65)

Run `sh make.sh` to rebuild `world/kowloon/shops/shared/original/sundry.glb`. It needs Blender 5.3 (set BLENDER for another path), Python with Pillow, and a local ComfyUI with Krea 2 on port 8188 the first time.

- `art.json` - prompts and seeds for the painted label art. The paintings stay in `.local/wah-sing/art`.
- `labels.py` - lays real type over the art and writes the label atlas and sign.
- `wear.py` - composes the unique stained walls, tiled dado and floor, and levels the wood, counter and steel.
- `build.py`, `shopkit.py` - model the shop in metres. Street at y = 0, shop towards +y.
- `export.py` - joins meshes by material and writes the GLB.
- `capture.mjs <outdir>` - game captures from a dev server on port 5181. Cameras follow the room if the shop moves.

All brands are invented.

<!-- tool directory -->

## Find a command

Reconstruct the shop and capture comparable views for inspection.

- [capture.mjs](capture.mjs) Capture the Wah Sing store from the reference views.
- [export.py](export.py) Export the assembled shop from Blender for the game.
- [krea.py](krea.py) Prepare the image generation request for the shop study.
- [make.sh](make.sh) Paint the labels, build the store (Cycles on the GPU), export the model into the game.

[Browse the group and check its usage](../../../../tools/index.html#folder=project/tools/blender/wah-sing).

# Material maps

These tools make textures. Follow the [object guide](../../docs/textures/objects.md) to check the mesh first and the assembled object afterwards.

Reusable tool for colour, normal and roughness maps. Colour is sRGB, normals are OpenGL (green up), roughness is linear grey.

- pbr.py: shared helpers (height to normal, normal blend, dents, scratches, noise, webp save).
- plank_shelf.py, food_can.py: one recipe per object. Settings sit at the top of each file.
- make.py: python tools/materials/make.py plank-shelf food-can
- check_convention.py: confirms height_to_normal matches a scan's OpenGL normals.
- review/: browser comparison (original, colour, colour + normals, complete). Run npx vite --port 5174, open /tools/materials/review/index.html?object=plank-shelf&textures=high. Pointer moves the light. Needs a copy of the base commit in .local/baseline: git archive <commit> | tar -x -C .local/baseline.
- materials/pbr/maps.ts: runtime loader (tiers, anisotropy, shared textures). Provenance is in materials/pbr/manifest.json.

Add an object: write a recipe, register it in make.py, load it with pbrFinish(), add an entry to review/objects.ts and a row in docs/textures/pending.md. Keep raw scans in .local/scans.

<!-- tool directory -->

## Find a command

Build material sets and check surface naming and texture conventions.

- [make.py](make.py) Build runtime maps for one asset or all.
- [check_convention.py](check_convention.py) Check that height_to_normal agrees with a scan's OpenGL normal map (both correlations should be positive).

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/materials).

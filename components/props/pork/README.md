# Pork

Await loadPork(), then carcass(name, finish) gives a split carcass or a hanging one, raw or roast. A split one brings
the wet film it lies in, a hanging one the steel hooks through its hocks and
their spreader bar (skin.ts). The hung skin takes its close detail from scalded.ts.

Rebuild with Blender: blender -b -P pork.py. It models the pigs and paints their pictures into textures/ from the same
anatomy (pork_anatomy.py, pork_paint.py), so ribs, spine and muscles sit where the mesh has them. The shapes follow a
City of Darkness photograph of a Walled City char siu workshop. The inspection chop on the hung pig is inferred.

roast.ts hangs char siu, siu yuk and roast ducks from their hooks. cuts.ts gives raw cuts and a cleaver. Gas cylinders,
the water drum and drum ovens are in ../drum.

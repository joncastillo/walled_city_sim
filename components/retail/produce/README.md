# Produce

Photo-scanned apples, pears, lychees, ginger, sweet potatoes, onions and limes from Poly Haven (CC0). Await loadProduce() once, then call heap(parent, kind, position, [width, depth], layers, random) to fill a tray.

Rebuild from the 1k glTF downloads with blender -b -P produce.py -- <folder>. Each model sits in its own folder as model.gltf. The script welds texture seams before thinning and paints over the black between UV islands; without both, the skins show black slits.

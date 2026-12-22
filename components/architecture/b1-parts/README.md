# Building 1 parts

Meshes of Mei's building modelled in Blender, placed in the building's own coordinates.
Each GLB comes from a script of the same name in tools-project/blender/b1/:

    blender -b -t 4 --factory-startup --python tools-project/blender/b1/rail.py

acu-openings.py and acu-stock.py model the doors, windows and medicine stock of the acupuncturist's home. Run
acu-maps.py and acu-stock-maps.py first for their maps. acu-stock.py takes a Hunyuan3D sack draft after --.

The maps in tools-project/blender/b1/maps/ were painted with tools-project/textures/h3.py and
evened or tiled with prepare_maps.py. The photo compared with is P38, another building's stair.

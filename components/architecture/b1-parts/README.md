# Building 1 parts

Meshes of Mei's building modelled in Blender, placed in the building's own coordinates.
Each GLB comes from a script of the same name in tools-project/blender/b1/:

    blender -b -t 4 --factory-startup --python tools-project/blender/b1/rail.py

The wc-*.glb first floor toilet parts all come from tools-project/blender/b1/wc.py, run with the part names after
'--', and follow photo U15.
The maps in tools-project/blender/b1/maps/ were painted with tools-project/textures/h3.py and
evened or tiled with prepare_maps.py. The photo compared with is P38, another building's stair.

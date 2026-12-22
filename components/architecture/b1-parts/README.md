# Building 1 parts

Meshes of Mei's building modelled in Blender, placed in the building's own coordinates.
Each GLB comes from a script in tools-project/blender/b1/:

    blender -b -t 8 --factory-startup --python tools-project/blender/b1/rail.py

Maps in tools-project/blender/b1/maps/ are either painted with tools-project/textures/h3.py and
prepared with prepare_maps.py, or (named _flat) made by procedural_maps.py. Each part was scored
both ways in the same view and the better kept (a gap under 3 points keeps the procedural one):
rail and infill are procedural, the jacket and towel are H3. Set B1_FLAT=1 and B1_OUT to build
the procedural version of any part. The photo compared with is P38, another building's stair.

lamp-tube.glb and lamp-bulb.glb (lamps.py) are the bare fittings at Building 1's lamps, placed, stretched and
hung by mei-building/fittings.ts; each node has its pivot at the middle of the glass, so other floors can use them.
The tube follows photo U09 and the bulb holder public/references/city2.jpg (very small there, so its form is
inferred). The batten's enamel is H3-Image (68 against 48 unwrapped), the bakelite procedural.

The wc-*.glb first floor toilet parts all come from wc.py, run with the part names after '--', and
follow photo U15. Their procedural maps (wcf-*) come from wc_flat_maps.py. Only the floor scored
better painted with H3-Image.

br2f.glb holds the 2/F brothel parts from brothel2f.py, after brothel-maps.py (code maps) and brothel-paint.py
(H3 maps). Unlike the other parts its nodes are in prop coordinates: components/household/brothel places them and
adds the rose lamp light. brothel2f.py lists the maps kept unwrapped after blind checks. The photo compared with is
the drawing public/references/arranz.jpg.

acu-openings.py and acu-stock.py model the doors, windows and medicine stock of the acupuncturist's home. Run
acu-maps.py and acu-stock-maps.py first for their maps. acu-stock.py takes a Hunyuan3D sack draft after --.

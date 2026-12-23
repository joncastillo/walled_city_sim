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

shell2f.glb (shell2f.py) is the 2/F room shell: the brothel's and the corner room's walls, floors, ceilings,
casement windows and corner door. It stores no pictures. world/kowloon/buildings/mei-building/brothel-finish.ts
draws it with the public/surfaces scans, tinted, with the dado, wear, chips and grout made in the shader, and keeps
it out of the light bake.

acu-openings.py and acu-stock.py model the doors, windows and medicine stock of the acupuncturist's home. Run
acu-maps.py and acu-stock-maps.py first for their maps. acu-stock.py takes a Hunyuan3D sack draft after --.

## Shared surface library (materials.ts)

A script asks for it with common.export(name, soft, textured=True). Plain-coloured materials are then marked
'library' and get UVs in metres with u along each piece; dress() in materials.ts picks the surface from the
material's name and shares one set of maps between all parts. Wood is named wood, oil or frame:
textured timber keeps its own picture and plain timber takes the scan. Steel and tin keep the runtime grain, which
was preferred when compared blind. Name the rest for what they are:
rust, brass, leather, linen, cotton, towel, paper. Anything else is brushed gloss paint. Painted timber
is named joinery (or room-paint); its grain runs along each piece. No map is shown raw: each
modulates the model's own colour, and grime, damp and chips are placed by world position, so copies differ.
soft bevels edges and needs no change to the scripts beyond the argument. Cloth and other surfaces without a
named finish still get the runtime grain of materials/grain.ts.

Maps: joinery grain (https://polyhaven.com/a/wood_table_001), leather relief (https://polyhaven.com/a/brown_leather)
and rust (https://polyhaven.com/a/rusty_metal_02) are CC0 from Poly Haven. Brass, cloth, paper and
paint are made in code.

## Wall and joinery relief

For other rooms: world/kowloon/buildings/mei-building/clinic-walls.ts.

- wallFinish builds the colour and normal map from one height field. Chips get a raised paint lip, pits and
  flake edges a shaded step, and the tiled dado has cut joints. A tiling fine grain holds it up close.
- peels adds curls of paint where large patches have come away. They are not boxes, so the bake ignores them.
- joineryBox and joineryFinish do chipped gloss on box casings: grain under the paint, a paint lip, the old
  cream coat and bare timber, mostly along edges. The box is unchanged, so the light bake still finds it.
- reliefLight tilts soft and baked light by the normal map. Without it relief vanishes away from a lamp.
  The finishes edit shaders: copy a material with cloneFinish (engine/lighting/surface-bake.ts), not clone.

brothel-small.glb (brothel-small.py, after brothel-small-maps.py) is the 2/F wall shrine, pedestal fan and clock.
The shrine's figure is a Hunyuan shape draft textured from its own picture (draft_colour.py); put the draft
folders under .local/drafts, or point B1_DRAFTS at them, before running it.

sewing.glb (tools-project/blender/b1/sewing.py, fabrics from sewing-maps.py) holds the 3/F sewing workshop's hung
clothes. components/household/sewing/index.ts stands each part in for the drawn prop of the same name.
sewing-furniture.glb (tools-project/blender/b1/sewing-furniture.py) holds the same room's machines, tables, chests,
goods and fittings. Its sacks start from a Hunyuan shape draft in .local/drafts/b1-3f-sewing-sacks (set B1_DRAFTS
to read drafts from elsewhere).

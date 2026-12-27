"""Prepare scanned produce for shops. Run: blender -b -P produce.py -- <folder of Poly Haven glTF models>"""
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

home = Path(sys.argv[sys.argv.index('--') + 1])
bpy.ops.wm.read_factory_settings(use_empty=True)
# Name, scan, longest side in metres and triangles for each piece.
KINDS = [('apple', 'food_apple_01', .078, 900), ('pear', 'food_pears_asian_01', .125, 700), ('lychee', 'food_lychee_01', .036, 130),
         ('ginger', 'food_ginger_01', .13, 700), ('potato', 'sweet_potato', .17, 420), ('onion', 'yellow_onion', .08, 420),
         ('lime', 'food_lime_01', .058, 300)]
for name, scan, size, budget in KINDS:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(home / scan / 'model.gltf'))
    made = [o for o in bpy.data.objects if o not in before]
    pieces = [o for o in made if o.type == 'MESH']
    pieces.sort(key=lambda o: -max(o.dimensions))
    for i, obj in enumerate(pieces[:3]):
        place = obj.matrix_world.copy()
        obj.parent = None
        obj.data.transform(place)
        obj.matrix_world = Matrix()
        # The importer splits vertices along texture seams. Weld them first, or thinning tears the skin open
        # into black slits. UVs are kept per corner, so welding does not move the picture.
        mesh = bmesh.new()
        mesh.from_mesh(obj.data)
        bmesh.ops.remove_doubles(mesh, verts=mesh.verts, dist=max(obj.dimensions) * 1e-4)
        mesh.to_mesh(obj.data)
        mesh.free()
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        if obj.data.has_custom_normals:
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
        obj.data.shade_smooth()
        # Roots are scanned standing on end. In a tray or a sieve they lie on their sides.
        if name in ('potato', 'ginger'):
            obj.data.transform(Matrix.Rotation(1.5708, 4, 'X'))
        corners = [v.co for v in obj.data.vertices]
        low = Vector([min(c[k] for c in corners) for k in range(3)])
        high = Vector([max(c[k] for c in corners) for k in range(3)])
        # Pieces of one scan share a scale so that small ones stay small.
        if i == 0:
            scale = size / max(high - low)
        middle = (low + high) / 2
        obj.data.transform(Matrix.Scale(scale, 4) @ Matrix.Translation((-middle.x, -middle.y, -low.z)))
        count = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        if count > budget:
            thin = obj.modifiers.new('Thin', 'DECIMATE')
            thin.ratio = budget / count
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier='Thin')
        obj.name = f'{name}-{i}'
        print('PRODUCE', obj.name, count, '->', sum(len(p.vertices) - 2 for p in obj.data.polygons), [round(v, 3) for v in (high - low) * scale])
    for o in made:
        if o not in pieces[:3]:
            bpy.data.objects.remove(o)
for image in bpy.data.images:
    # The scans leave black between their UV islands. A thinned mesh's corners stray a little into it and show
    # as dark flecks, so each island's colour is spread outward first.
    if '_diff' in image.name and image.size[0]:
        w, h = image.size
        pixels = np.empty(w * h * 4, dtype=np.float32)
        image.pixels.foreach_get(pixels)
        pixels = pixels.reshape(h, w, 4)
        filled = pixels[..., :3].max(axis=2) > .08
        # The rim of an island is half black, so it is painted over too.
        for _ in range(4):
            filled &= np.roll(filled, 1, 0) & np.roll(filled, -1, 0) & np.roll(filled, 1, 1) & np.roll(filled, -1, 1)
        for _ in range(200):
            for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
                take = ~filled & np.roll(filled, step, axis)
                pixels[take] = np.roll(pixels, step, axis)[take]
                filled |= take
        image.pixels.foreach_set(pixels.ravel())
        image.update()
        image.pack()
    if image.size[0] > 512:
        image.scale(512, 512)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')), export_format='GLB', export_yup=True,
                          export_image_format='WEBP', export_image_quality=82, export_animations=False)

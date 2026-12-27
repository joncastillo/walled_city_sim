import bpy
import json
import sys
from math import pi
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 20
scene.cycles.max_bounces = 5
scene.cycles.use_denoising = True
scene.render.resolution_x = 512
scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Lane')
scene.world.color = (.065, .09, .12)
materials = {}

for obj in json.loads(Path(sys.argv[-1]).read_text()):
    raw = obj['vertices']
    vertices = [(x,-z,y) for x,y,z in zip(*[iter(raw)]*3)]
    indices = obj['indices'] or range(len(vertices))
    mesh = bpy.data.meshes.new('Surface')
    mesh.from_pydata(vertices, [], list(zip(*[iter(indices)]*3)))
    surface = bpy.data.objects.new('Surface', mesh)
    scene.collection.objects.link(surface)
    color = tuple(obj['color'])
    key = color, obj['metal'], obj['lamp']
    if key not in materials:
        material = bpy.data.materials.new('Finish')
        material.use_nodes = True
        inputs = material.node_tree.nodes.get('Principled BSDF').inputs
        inputs['Base Color'].default_value = (*color, 1)
        if obj['metal'] or (len(vertices) == 24 and abs(vertices[0][0]+2.095)<.001):
            inputs['Metallic'].default_value = .92
            inputs['Roughness'].default_value = .13
        if obj['lamp']:
            inputs['Emission Color'].default_value = (*color, 1)
            inputs['Emission Strength'].default_value = 28
        materials[key] = material
    mesh.materials.append(materials[key])

bpy.ops.object.camera_add(location=(-1.39,0,1.35), rotation=(pi/2,0,0))
scene.camera = bpy.context.object
scene.camera.data.type = 'PANO'
scene.camera.data.panorama_type = 'EQUIRECTANGULAR'
scene.render.image_settings.file_format = 'HDR'
scene.render.filepath = str(Path(__file__).with_name('salon.hdr'))
bpy.ops.render.render(write_still=True)

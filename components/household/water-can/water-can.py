import bpy
import math
from pathlib import Path

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)


def block(name, at, size, radius):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new('Mould radius', 'BEVEL')
    bevel.width = radius
    bevel.segments = 4
    obj.modifiers.new('Weighted corners', 'WEIGHTED_NORMAL')
    return obj


block('Tank', (0, 0, .172), (.261, .173, .34), .029)
for height in [.022, .291]:
    block('Rim', (0, 0, height), (.264, .176, .034), .016)
for side in [-1, 1]:
    for angle in [-.68, .68]:
        bar = block('Reinforcement', (0, side*.085, .161), (.239, .012, .018), .006)
        bar.rotation_euler.y = angle
    block('Grip root', (-.032 + side*.069, 0, .351), (.032, .045, .071), .015)
block('Grip', (-.032, 0, .382), (.169, .044, .03), .014)
for name, z, radius, depth in [('Spout',.342,.03,.044),('Cap',.368,.034,.026)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=radius, depth=depth, location=(.081,0,z))
    obj=bpy.context.object
    obj.name=name
    bevel=obj.modifiers.new('Lip','BEVEL')
    bevel.width=.002
    bevel.segments=2
for i in range(18):
    a=i*math.pi/9
    bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=.0017,depth=.019,
        location=(.081+.034*math.cos(a),.034*math.sin(a),.368))
    bpy.context.object.name='Cap rib'

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')),
    export_format='GLB',export_apply=True,export_materials='NONE')

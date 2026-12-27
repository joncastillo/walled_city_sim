# Builds the box lorry's two models: blender --background --python build.py
# lorry.glb for desktops, lorry-phone.glb with half the steps for lighter graphics.
import os
import sys
import bpy

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
import kit
import cab
import face
import inside
import chassis
import body
import wheels

UV = {'cab', 'boxr', 'boxl', 'boxm', 'screen', 'film', 'plate_f', 'plate_r'}
for low, name in ((False, 'lorry.glb'), (True, 'lorry-phone.glb')):
    kit.low = low
    kit.parts.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for part in (cab, face, chassis, body, wheels):
        part.build()
    inside.build()
    total = kit.write(UV)
    path = os.path.join(here, '..', name)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_materials='EXPORT', export_yup=True,
                              export_normals=True, export_texcoords=True)
    print('TRIANGLES', name, total, os.path.getsize(path))

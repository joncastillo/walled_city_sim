"""Prepare the winning P183 rotary telephone for the noodle workshop.

blender -b --factory-startup --python-exit-code 1 --python tools-project/blender/noodle-phone.py -- SOURCE.glb OUTPUT.glb
SOURCE is the painted hybrid study, scene asset f5f58328725028c5bc129d76.
"""
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

source, target = [Path(arg).resolve() for arg in sys.argv[sys.argv.index("--") + 1:]]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source), merge_vertices=True)
phone, = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.context.view_layer.objects.active = phone
phone.name = "Flour-covered rotary telephone"
mesh = phone.data

# Undo the camera pose from clay study 8 in Blender's Z-up system.
level = Matrix.Rotation(math.radians(-32), 4, "Z") @ Matrix.Rotation(math.radians(-25), 4, "X")
mesh.transform(level @ phone.matrix_world)
phone.matrix_world = Matrix.Identity(4)
positions = np.empty((len(mesh.vertices), 3), dtype=np.float32)
mesh.vertices.foreach_get("co", positions.ravel())
low = positions.min(axis=0)
# Centre on the case, excluding the hanging lead on its left.
base = positions[(positions[:, 2] < low[2] + .020) & (positions[:, 0] > low[0] + .050)]
centre = (base.min(axis=0) + base.max(axis=0)) / 2
centre[2] = low[2]
scale = .252 / np.ptp(positions[:, 0])
mesh.transform(Matrix.Scale(scale, 4) @ Matrix.Translation(-Vector(centre)))
# Flatten only the uneven contact patch so the case sits on the ledger.
for v in mesh.vertices:
    v.co.z = max(0, v.co.z - .003)
mesh.update()
modifier = phone.modifiers.new("Workshop detail", "DECIMATE")
modifier.ratio = .065
modifier.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier=modifier.name)
# Edge collapse can push a few points below the support plane.
for v in mesh.vertices:
    v.co.z = max(0, v.co.z)
mesh.update()
assert mesh.uv_layers.active and len(mesh.polygons) < 30000
print("Telephone", list(phone.dimensions), len(mesh.polygons), "triangles")
bpy.ops.export_scene.gltf(filepath=str(target), export_format="GLB", use_selection=True,
                          export_yup=True, export_texcoords=True, export_normals=True)

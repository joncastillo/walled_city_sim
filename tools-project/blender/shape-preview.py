"""Render the unchanged Hunyuan output in front, three-quarter and side views."""
import json
from math import cos, radians, sin
from pathlib import Path
import sys

import bpy
from mathutils import Vector


def preview(folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 5
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.world = bpy.data.worlds.new("Clay")
    scene.world.color = (.26, .28, .30)
    bpy.ops.import_scene.gltf(filepath=str(folder / "draft.glb"))
    bpy.context.view_layer.update()
    meshes = [o for o in scene.objects if o.type == "MESH"]
    corners = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    low, high = [Vector(map(func, zip(*corners))) for func in (min, max)]
    centre = (low + high) * .5
    extent = high - low
    scale = max(extent.z, (extent.x ** 2 + extent.y ** 2) ** .5) * 1.17
    for mesh in meshes:
        mesh.data.materials.clear()
    for loc, energy, width in [((-2, -3, 4), 340, 2.6), ((3, -1, 2), 125, 3), ((1, 2, 2), 185, 1.6)]:
        bpy.ops.object.light_add(type="AREA", location=centre + Vector(loc) * scale)
        obj = bpy.context.object
        obj.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        obj.data.energy = energy * scale ** 2
        obj.data.size = width * scale
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    camera.data.clip_start = .005
    for angle in (0, 55, 90):
        theta = radians(angle)
        offset = Vector((sin(theta), -cos(theta), .12)) * scale * 3
        camera.location = centre + offset
        camera.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"draft-{angle}.png")
        bpy.ops.render.render(write_still=True)
    stats = dict(width_height_depth=[extent.x, extent.z, extent.y],
                 triangles=sum(len(o.data.loop_triangles) for o in meshes))
    (folder / "preview.json").write_text(json.dumps(stats), encoding="utf8")


if __name__ == "__main__":
    preview(Path(sys.argv[-1]).resolve())


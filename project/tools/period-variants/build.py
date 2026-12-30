"""Run with Blender in background mode. All profile coordinates are inferred proportions."""
import json
import math
import re
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

# Radius and height as percentages. Travel from the underside to the lip and back inside.
profiles = {
    "tall": [[(0,3),(84,3),(87,0),(92,0),(93,1),(92,2),(87,3),(27,48),(27,49),
              (29,49),(29,51),(27,51),(27,52),(91,95),(98,96),(100,97),(100,99),(98,100),(0,100)]],
    "low": [[(0,5),(86,5),(90,0),(96,0),(97,2),(96,4),(82,10),(64,20),(48,32),(38,44),(37,49),
             (39,49),(39,51),(37,51),(40,58),(48,68),(64,80),(83,90),(98,94),(100,96),(99,99),(96,100),(0,100)]],
    "plate": [[(0,12),(53,12),(54,0),(58,0),(59,12),(65,15),(75,26),(90,63),(98,82),(100,90),
               (99,98),(97,100),(94,95),(86,72),(72,40),(63,31),(54,29),(0,29)]],
    "saucer": [[(0,13),(39,13),(40,0),(44,0),(45,13),(55,19),(71,42),(93,78),(99,81),(100,93),
                (98,100),(92,99),(70,65),(53,43),(43,42),(39,33),(0,33)]],
    "bowl": [[(0,8),(36,8),(37,0),(43,0),(44,8),(54,11),(66,19),(79,37),(90,62),(99,91),
              (100,97),(98,100),(96,99),(87,65),(77,42),(65,26),(54,19),(42,16),(0,16)]],
    "crystal": [[(0,5),(84,5),(87,0),(94,0),(95,3),(97,72),(96,78),(92,78),(91,10),(0,10)],
                [(0,81),(96,81),(97,78),(100,78),(100,83),(96,85),(48,88),(14,89),(10,91),(15,96),(12,100),(0,100)]],
    "ginger": [[(0,4),(54,4),(56,0),(64,0),(63,3),(58,6),(61,12),(80,26),(94,40),(100,53),(99,61),(93,67),
                (78,72),(57,75),(57,79),(50,79),(50,73),(75,70),(88,66),(94,60),(95,53),(88,40),(58,15),(52,7),(0,7)],
               [(0,80),(58,80),(60,77),(69,77),(74,79),(71,81),(54,82),(31,85),(11,89),(10,91),(17,94),(14,97),(0,100)]],
}


def lathe(name, profile, radius, height, fluted):
    verts, faces, previous = [], [], []
    for r, z in profile:
        ring = []
        for i in range(96 if r else 1):
            angle = math.tau * i / 96
            scale = 1 - .04 * (i % 2) if fluted and r >= 94 and z < 76 else 1
            x = radius * r * scale / 100
            ring.append(len(verts))
            verts.append((x * math.cos(angle), x * math.sin(angle), z * height / 100))
        if previous:
            for i in range(96):
                quad = [previous[(i-1) % len(previous)], previous[i % len(previous)], ring[i % len(ring)], ring[(i-1) % len(ring)]]
                faces.append(list(dict.fromkeys(quad)))
        previous = ring
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    if not all(e.is_manifold for e in bm.edges) or bm.calc_volume(signed=True) <= 0:
        raise ValueError(name)
    for face in bm.faces:
        face.smooth = True
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle() < .6
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def build(row, base):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    shape = row['shape']
    d, h = row['diameter_mm']/1000, row['height_mm']/1000
    color = {'stool': (.65,.026,.014), 'jar': (.87,.69,.28) if shape == 'crystal' else (.87,.79,.59)}
    mat = bpy.data.materials.new(shape)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color.get(row['family'], (.025,.37,.32)), 1)
    shader.inputs['Roughness'].default_value = .25
    if shape == 'crystal':
        shader.inputs['Transmission Weight'].default_value = .48
    pieces = []
    for i, section in enumerate(profiles[shape]):
        part = lathe('Lid' if i else row['id'], section, d/2, h, shape == 'crystal')
        part.data.materials.append(mat)
        part['source'] = row['source']
        part['status'] = 'Unplaced period draft'
        pieces.append(part)
    points = [v.co for part in pieces for v in part.data.vertices]
    for axis, expected in enumerate((d,d,h)):
        values = [v[axis] for v in points]
        if abs(max(values)-min(values)-expected) > .00001 or min(v.z for v in points) != 0:
            raise ValueError(row['id'])
    base.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(base.with_suffix('.glb')), export_extras=True)
    size = max(d,h)
    target = Vector((0,0,h*.48))
    bpy.ops.object.camera_add(location=(size*2,-size*3,h*.48+size*(2.6 if d > h else 1.25)))
    cam = scene.camera = bpy.context.object
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = size*1.48
    cam.data.clip_start = .001
    for pos, power in [((-2,-2,3),160), ((2,1,2),95), ((1,-2,1),30)]:
        bpy.ops.object.light_add(type='AREA', location=Vector(pos)*size)
        light = bpy.context.object
        light.data.energy = power*size*size
        light.data.size = size*2
        light.rotation_euler = (target-light.location).to_track_quat('-Z','Y').to_euler()
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.085,.09,.102)
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 8
    scene.render.resolution_x = scene.render.resolution_y = 480
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(base.with_suffix('.png'))
    bpy.ops.wm.save_as_mainfile(filepath=str(base.with_suffix('.blend')))
    bpy.ops.render.render(write_still=True)
    base.with_suffix('.json').write_text(json.dumps(row, indent=2))


manifest, folder = sys.argv[sys.argv.index('--')+1:]
for entry in json.loads(Path(manifest).read_text()):
    if not all(re.fullmatch('[a-z0-9-]+', entry[k]) for k in ('family', 'id')):
        raise ValueError('Invalid family or study ID')
    base = Path(folder).resolve()/entry['family']/entry['id']
    if any(base.parent.glob(base.name + '.*')):
        raise FileExistsError('Choose a new revision folder for ' + str(base))
    build(entry, base)

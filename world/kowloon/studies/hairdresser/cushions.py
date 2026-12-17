from pathlib import Path
from math import sin, cos, pi, exp
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)


def cushion(name, sections, shape):
    # Rings run up the pad. The section lists height, half-depth and half-width.
    vertices, faces = [], []
    sides = 32
    for j, (y, depth, width) in enumerate(sections):
        for i in range(sides):
            angle = i * 2 * pi / sides
            x, z = cos(angle), sin(angle)
            x = x / max(abs(x), .001)**.53
            z = z / max(abs(z), .001)**.53
            a, b, c = shape(x, y, z, depth, width)
            vertices.append((a, -c, b))
            if j:
                u = j * sides + i
                v = j * sides + (i + 1) % sides
                faces.append((u - sides, u, v, v - sides))
    faces.extend([tuple(range(sides)), tuple(range(len(vertices)-sides, len(vertices)))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for face in mesh.polygons:
        face.use_smooth = True
    obj.modifiers.new('Soft seams', 'SUBSURF').levels = 1


def back(x, y, z, depth, width):
    waist = exp(-((y-.16)/.095)**2)
    pinch = exp(-((y-.39)/.014)**2)
    bend = .171 + .22*y - .055*z*z - .017*waist
    return bend + x*(depth-.005*pinch), .547+y-.021*z*z*y, z*width


cushion('Back', [
    (0,.028,.186), (.018,.059,.239), (.086,.068,.247), (.18,.069,.233),
    (.29,.056,.25), (.38,.06,.272), (.39,.06,.274), (.404,.062,.276),
    (.49,.068,.267), (.536,.058,.246), (.552,.034,.213), (.556,.006,.128)
], back)


def seat(x, y, z, depth, width):
    sag = max(0,y-.076)*.42*(1-x*x)*(1-z*z)
    return x*depth, .456+y-sag-.009*x, z*width*(1-.06*x)


cushion('Seat', [(0,.211,.22),(.01,.248,.265),(.047,.267,.28),
    (.051,.271,.283),(.056,.267,.28),(.1,.253,.274),(.127,.21,.228),
    (.103,.095,.1)], seat)
cushion('Neck', [(0,.025,.088),(.016,.051,.129),(.064,.063,.153),
    (.107,.06,.135),(.133,.036,.106),(.137,.01,.055)],
    lambda x,y,z,d,w: (.292+x*d-.027*z*z+.15*y, 1.107+y+.013*z*z, z*w))
for sign in [-1,1]:
    cushion('Arm', [(0,.163,.029),(.006,.194,.038),(.033,.208,.046),
        (.055,.183,.042),(.067,.143,.025)],
        lambda x,y,z,d,w: (x*d-.035, .72+y+.017*x+.008*x*x, sign*.286+z*w*(1-.18*x)))

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')),
    export_format='GLB', export_apply=True, export_materials='NONE')

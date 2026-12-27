from pathlib import Path
from math import sin, cos, pi, exp
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)


def cushion(name, sections, shape, exponent=.53):
    # Rings run up the pad. The section lists height, half-depth and half-width.
    vertices, faces = [], []
    sides = 24
    for j, (y, depth, width) in enumerate(sections):
        for i in range(sides):
            angle = i * 2 * pi / sides
            x, z = cos(angle), sin(angle)
            x = x / max(abs(x), .001)**exponent
            z = z / max(abs(z), .001)**exponent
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
    channel = exp(-((abs(z)-.73)/.046)**2)
    gather = sin(y*138 + 3*z)*exp(-((abs(z)-.92)/.09)**2)
    bend = .171 + .22*y - .055*z*z - .017*waist
    depth += .002*gather - .006*channel
    return bend + x*(depth-.005*pinch), .547+y-.021*z*z*y, z*width


cushion('Back', [
    (0,.028,.186), (.018,.059,.239), (.086,.068,.247), (.18,.069,.233),
    (.29,.056,.25), (.375,.061,.27), (.385,.058,.271), (.39,.069,.277),
    (.395,.064,.276), (.404,.062,.276),
    (.49,.068,.267), (.536,.058,.246), (.552,.034,.213), (.556,.006,.128)
], back)


def seat(x, y, z, depth, width):
    sag = max(0,y-.076)*.42*(1-x*x)*(1-z*z)
    return x*depth, .456+y-sag-.009*x, z*width*(1-.06*x)


cushion('Seat', [(0,.211,.22),(.01,.248,.265),(.047,.267,.28),
    (.051,.271,.283),(.056,.267,.28),(.1,.253,.274),(.127,.21,.228),
    (.103,.095,.1)], seat)
def headrest(x, y, z, depth, width):
    # Small lobes at the ends cradle the neck. A raised welt runs around the cover.
    pinch = exp(-((abs(z)-.74)/.046)**2)
    return (.28+x*(depth-.003*pinch)-.021*z*z+.14*y,
            1.128+y+.013*z*z-.002*pinch, z*width)


cushion('Neck', [
    (0,.025,.106),(.004,.041,.129),(.012,.05,.139),(.023,.052,.142),
    (.026,.057,.146),(.031,.057,.146),(.034,.052,.142),(.077,.052,.14),
    (.09,.049,.138),(.102,.039,.127),(.105,.021,.109)
], headrest, .65)


def arm(x, y, z, depth, width):
    curl = .032 * max(-x, 0)**3
    crease = .003 * cos(25*x + 4*z) * max(-x, 0)**4
    return (x*depth-.043, .721+y-.008*x-curl+crease, sign*.286+z*width*(1-.22*x))


for sign in [-1,1]:
    cushion('Arm', [(0,.164,.029),(.004,.188,.04),(.013,.201,.043),
        (.016,.205,.046),(.02,.205,.046),(.022,.202,.044),
        (.049,.192,.041),(.055,.165,.03)],arm,.62)

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_suffix('.glb')),
    export_format='GLB', export_apply=True, export_materials='NONE')

# Reshape a game head that already talks and blinks to a head made from a photo, and repaint it.
#   blender -b -P fit.py -- game.glb photo-head.blend points.json out.glb [prefix]
# photo-head.blend comes from head.py; maker-points.json are the marks used for the noodle maker.
# points.json: {"base": {...}, "new": {...}, "base_side": {...}, "new_side": {...}, "side": [...], "pairs": [[base x, base y, new x, new y], ...], "keep": [...]} with pixel
# points on the two front renders (look.json gives their scale). "keep" points stay where they are (neck join).
import bpy, json, os, struct, sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
game, photo, points, out, *who = sys.argv[sys.argv.index('--') + 1:]
who = who[0] if who else 'maker'
P = json.load(open(points))
data = open(game, 'rb').read()
n = struct.unpack('<I', data[12:16])[0]
doc = json.loads(data[20:20 + n])
blob = bytearray(data[28 + n:])

def place(accessor):
    a = doc['accessors'][accessor]
    v = doc['bufferViews'][a['bufferView']]
    kind = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    stride = v.get('byteStride', 0) or width * kind().itemsize
    start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    return a, kind, width, stride, start

def read(accessor):
    a, kind, width, stride, start = place(accessor)
    got = np.stack([np.frombuffer(bytes(blob[start + k * stride:start + k * stride + width * kind().itemsize]), kind) for k in range(a['count'])])
    return got.astype(float) / (np.iinfo(kind).max if a.get('normalized') else 1)

def put(accessor, values):
    a, kind, width, stride, start = place(accessor)
    assert kind == np.float32
    for k, row in enumerate(values.astype(np.float32)):
        blob[start + k * stride:start + k * stride + width * 4] = row.tobytes()
    if 'min' in a:
        a['min'], a['max'] = values.min(0).tolist(), values.max(0).tolist()

def part(name):
    node = next(x for x in doc['nodes'] if x.get('name') == name)
    return doc['meshes'][node['mesh']]['primitives'][0]

# glTF is Y up and the figure faces -Z; Blender is Z up, so it faces +Y.
to_b = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
to_g = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
have = {x.get('name') for x in doc['nodes'] if 'mesh' in x}
names = [who + k for k in ('Head', 'Mouth', 'Eyes', 'Strands', 'Hair', 'Fringe', 'Locks', 'Cap', 'Band', 'Cig') if who + k in have]
pos = {k: to_b(read(part(k)['attributes']['POSITION'])) for k in names}

bpy.ops.wm.open_mainfile(filepath=photo)
new = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
co = np.array([v.co[:] for v in new.data.vertices])
tris = [list(p.vertices) for p in new.data.polygons]
new_tree = BVHTree.FromPolygons(co.tolist(), tris)
head_tris = read(part(who + 'Head')['indices']).astype(int).reshape(-1, 3)
head_tree = BVHTree.FromPolygons(pos[who + 'Head'].tolist(), head_tris.tolist())

def locate(tree, verts, view, px, py, facing):
    # The point on the surface seen at a pixel of the front render; facing is +1 for a figure facing +Y.
    s = view['size'] / 1000
    x = view['mid'][0] - facing * (px - 500) * s
    z = view['mid'][2] - (py - 500) * s
    hit = tree.ray_cast(Vector((x, 4 * facing, z)), Vector((0, -facing, 0)))[0]
    if hit:
        return np.array(hit)
    near = np.argsort((verts[:, 0] - x) ** 2 + (verts[:, 2] - z) ** 2)[:20]
    return np.array([x, np.median(verts[near, 1]), z])

# Rays at parted lips pass through the head into the back of the neck, so the face marks are found on head and mouth.
mouth_tris = read(part(who + 'Mouth')['indices']).astype(int).reshape(-1, 3) + len(pos[who + 'Head'])
face_tree = BVHTree.FromPolygons(np.vstack([pos[who + 'Head'], pos[who + 'Mouth']]).tolist(), np.vstack([head_tris, mouth_tris]).tolist())
B = np.array([locate(face_tree, pos[who + 'Head'], P['base'], p[0], p[1], 1) for p in P['pairs']])
T = np.array([locate(new_tree, co, P['new'], p[2], p[3], -1) for p in P['pairs']])

def beside(tree, verts, view, px, py, facing, side):
    # The point seen at a pixel of the side render, on the side of the head where x has the sign of side.
    s = view['size'] / 1000
    y = view['mid'][1] + facing * (px - 500) * s
    z = view['mid'][2] - (py - 500) * s
    hit = tree.ray_cast(Vector((4 * side, y, z)), Vector((-side, 0, 0)))[0]
    if hit:
        return np.array(hit)
    near = np.argsort((verts[:, 1] - y) ** 2 + (verts[:, 2] - z) ** 2)[:20]
    return np.array([side * np.abs(verts[near, 0]).max(), y, z])

# Ears are marked from the side, which says how far back they sit. Each mark is used on both sides; the photo
# head faces the other way, so its matching side is the opposite one.
for side in (1, -1):
    B = np.vstack([B] + [beside(head_tree, pos[who + 'Head'], P['base_side'], p[0], p[1], 1, side) for p in P['side']])
    T = np.vstack([T] + [beside(new_tree, co, P['new_side'], p[2], p[3], -1, -side) for p in P['side']])
# Turn the photo head to face the same way, then size and place it on the game head.
turn = lambda p: p * np.array([-1, -1, 1])
T = turn(T)
size = np.sqrt(((B - B.mean(0)) ** 2).sum() / ((T - T.mean(0)) ** 2).sum())
shift = B.mean(0) - size * T.mean(0)
T = size * T + shift
moved = turn(co) * size + shift
target = BVHTree.FromPolygons(moved.tolist(), tris)
ears = T[len(P['pairs']):]
# Rays from the middle of the head to its back, sides and crown, so the skull follows the photo head as well as
# the face does. These need no marking.
def outer(tree, centre, az, up):
    a, e = np.radians(az), np.radians(up)
    d = np.array([np.sin(a) * np.cos(e), np.cos(a) * np.cos(e), np.sin(e)])
    hit = tree.ray_cast(Vector((centre + d).tolist()), Vector((-d).tolist()))[0]
    return None if hit is None else np.array(hit)

lo, hi = pos[who + 'Head'].min(0), pos[who + 'Head'].max(0)
centre = np.array([0, (lo[1] + hi[1]) / 2, B[:, 2].mean() + .02])
for az, up in [(a, e) for a in (80, 110, 145, 180, 215, 250, 280) for e in (-5, 22, 48)] + [(0, 90), (0, 62), (90, 70), (270, 70), (180, 75)]:
    a, b = outer(head_tree, centre, az, up), outer(target, centre, az, up)
    if a is not None and b is not None and np.linalg.norm(a - b) < .06:
        B, T = np.vstack([B, a]), np.vstack([T, b])
print('anchors', len(B))
keep = np.array([locate(head_tree, pos[who + 'Head'], P['base'], p[0], p[1], 1) for p in P['keep']])
src, dst = np.vstack([B, keep]), np.vstack([T, keep])
# A smooth warp that carries every marked point to its place.
K = np.linalg.norm(src[:, None] - src[None], axis=2)
A = np.hstack([np.ones((len(src), 1)), src])
M = np.block([[K + np.eye(len(src)) * 1e-4, A], [A.T, np.zeros((4, 4))]])
W = np.linalg.solve(M, np.vstack([dst - src, np.zeros((4, 3))]))
def warp(p):
    return p + np.linalg.norm(p[:, None] - src[None], axis=2) @ W[:len(src)] + np.hstack([np.ones((len(p), 1)), p]) @ W[len(src):]

fitted = {k: warp(v) for k, v in pos.items() if k != who + 'Eyes'}
# A cast head's ears keep their own shape and move as one piece: warped like the skin round them they come out pointed.
# The ears sit at the same place in every cast picture.
ear = np.zeros(len(pos[who + 'Head']))
if who != 'maker':
    uv = read(part(who + 'Head')['attributes']['TEXCOORD_0'])
    for middle in ((243, 392), (852, 392)):
        r = np.hypot(*((uv * 1100 - middle) / (80, 94)).T)
        w = np.clip((1.3 - r) / .3, 0, 1)
        round_it = (r > 1.3) & (r < 1.7)
        if round_it.any():
            delta = fitted[who + 'Head'] - pos[who + 'Head']
            fitted[who + 'Head'] += (np.median(delta[round_it], 0) - delta) * w[:, None]
            ear = np.maximum(ear, w)
# The eyeballs stay round: each moves and grows as a whole.
eyes = pos[who + 'Eyes'].copy()
for side in (eyes[:, 0] < 0, eyes[:, 0] >= 0):
    c = eyes[side].mean(0)
    # Follow the lids, keeping the same seat behind them.
    lids = np.linalg.norm(pos[who + 'Head'] - c, axis=1) < .02
    eyes[side] += (warp(pos[who + 'Head'][lids]) - pos[who + 'Head'][lids]).mean(0) + [0, -.0012, 0]
fitted[who + 'Eyes'] = eyes
# A thinner chin than the cast head's can let the gums through under the lower lip as the jaw opens: seat the
# teeth and tongue 3 mm further back. The noodle maker's mouth is its own painted one and stays.
if who != 'maker':
    fitted[who + 'Mouth'] = fitted[who + 'Mouth'] - [0, .003, 0]

# Draw the skin onto the photo head's surface, except round the eyes and lips, whose edges must stay whole.
head = fitted[who + 'Head']
def clear(points, radius):
    d = np.min(np.linalg.norm(head[:, None] - points[None], axis=2), axis=1)
    return np.clip((d - radius) / radius, 0, 1)
pull = clear(eyes[::6], .012) * clear(fitted[who + 'Mouth'][::2], .008) * np.clip((head[:, 2] - keep[:, 2].max() - .01) / .03, 0, 1)
# Ears keep their own folds.
if len(ears):
    pull *= np.clip((np.min(np.linalg.norm(head[:, None] - ears[None], axis=2), axis=1) - .012) / .012, 0, 1)
pull *= 1 - ear
# Nor the throat: a sharp Adam's apple in the photo head comes out as a wedge. The neck keeps the cast head's shape.
chin = keep[:, 2].max()
pull *= 1 - np.clip(1 - np.abs(head[:, 0]) / .035, 0, 1) * np.clip((chin + .055 - head[:, 2]) / .02, 0, 1)
for i in np.nonzero(pull > 0)[0]:
    hit = target.find_nearest(Vector(head[i].tolist()), .015)[0]
    if hit:
        head[i] += (np.array(hit) - head[i]) * pull[i]

def normals(p, tri):
    face = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]])
    # Vertices split for the unwrap still share one normal.
    _, same = np.unique(p.round(6), axis=0, return_inverse=True)
    total = np.zeros((same.max() + 1, 3))
    for k in range(3):
        np.add.at(total, same[tri[:, k]], face)
    got = total[same]
    return got / np.maximum(np.linalg.norm(got, axis=1)[:, None], 1e-12)

for k in names:
    attrs = part(k)['attributes']
    put(attrs['POSITION'], to_g(fitted[k]))
    if 'NORMAL' in attrs:
        put(attrs['NORMAL'], to_g(normals(fitted[k], read(part(k)['indices']).astype(int).reshape(-1, 3))))

# Bake the photo head's colour into the game head's own textures.
new.data.transform(__import__('mathutils').Matrix.Diagonal((-size, -size, size, 1)))
new.data.transform(__import__('mathutils').Matrix.Translation(shift.tolist()))
mat = new.data.materials[0]
tree = mat.node_tree
bsdf = next(x for x in tree.nodes if x.type == 'BSDF_PRINCIPLED')
emit = tree.nodes.new('ShaderNodeEmission')
tree.links.new(bsdf.inputs['Base Color'].links[0].from_socket, emit.inputs['Color'])
tree.links.new(emit.outputs[0], next(x for x in tree.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Surface'])
scene = bpy.context.scene
scene.render.engine, scene.cycles.samples = 'CYCLES', 4
scene.view_settings.view_transform = 'Standard'

def image_of(prim):
    tex = doc['textures'][doc['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]
    return tex.get('source', tex.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))

# A cast head's mouth mesh is its teeth and tongue, so only the noodle maker's painted mouth is baked again.
for name, side in ((who + 'Head', 2048), (who + 'Mouth', 512))[:2 if who == 'maker' else 1]:
    prim = part(name)
    p, uv = fitted[name], read(prim['attributes']['TEXCOORD_0'])
    tri = read(prim['indices']).astype(int).reshape(-1, 3)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(p.tolist(), [], tri.tolist())
    layer = mesh.uv_layers.new()
    for loop in mesh.loops:
        u, v = uv[loop.vertex_index]
        layer.data[loop.index].uv = (u, 1 - v)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    mesh.shade_smooth()
    # A cast file keeps its picture sizes, which phones depend on.
    index = image_of(prim)
    view = doc['bufferViews'][doc['images'][index]['bufferView']]
    old_bytes = bytes(blob[view.get('byteOffset', 0):view.get('byteOffset', 0) + view['byteLength']])
    old_path = out + '.' + name + '.old'
    open(old_path, 'wb').write(old_bytes)
    old = bpy.data.images.load(old_path)
    if who != 'maker':
        side = old.size[0]
    picture = bpy.data.images.new(name, side, side, alpha=True)
    picture.generated_color = (0, 0, 0, 0)
    bake = bpy.data.materials.new(name)
    bake.use_nodes = True
    node = bake.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = picture
    bake.node_tree.nodes.active = node
    mesh.materials.append(bake)
    bpy.ops.object.select_all(action='DESELECT')
    new.select_set(True)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type='EMIT', use_selected_to_active=True, cage_extrusion=.025, max_ray_distance=.06, margin=8)
    px = np.array(picture.pixels[:], np.float32).reshape(side, side, 4)
    # Where no ray reached the photo head, keep what was there.
    old.scale(side, side)
    before = np.array(old.pixels[:], np.float32).reshape(side, side, 4)
    share = px[:, :, 3:]
    px[:, :, :3] = px[:, :, :3] * share + before[:, :, :3] * (1 - share)
    px[:, :, 3] = 1
    picture.pixels = px.ravel()
    # Kept in the game file's own picture format.
    kind = doc['images'][index]['mimeType'].split('/')[1]
    path = out + '.' + name + '.' + kind
    scene.render.image_settings.quality = 92
    picture.filepath_raw, picture.file_format = path, kind.upper()
    picture.save(quality=92)
    bytes_ = open(path, 'rb').read()
    while len(blob) % 4:
        blob.append(0)
    view['byteOffset'], view['byteLength'] = len(blob), len(bytes_)
    blob.extend(bytes_)
    os.remove(path)
    os.remove(old_path)
    bpy.data.objects.remove(obj)
    print(name, 'covered', round(float(share.mean()), 3))

# Replaced pictures leave their old bytes behind; keep only what a view points at.
tight = bytearray()
for view in doc['bufferViews']:
    start = view.get('byteOffset', 0)
    while len(tight) % 4:
        tight.append(0)
    view['byteOffset'] = len(tight)
    tight.extend(blob[start:start + view['byteLength']])
blob = tight
while len(blob) % 4:
    blob.append(0)
doc['buffers'][0]['byteLength'] = len(blob)
text = json.dumps(doc, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(blob)) + struct.pack('<II', len(text), 0x4E4F534A) + text + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))
print('size', round(size, 4), 'largest move', round(float(max(np.linalg.norm(fitted[k] - pos[k], axis=1).max() for k in names)), 4))

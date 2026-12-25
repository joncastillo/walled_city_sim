"""Finish a reshaped head from own_head.py: seat the eyes, drop the old owner's tied tail, and grow this person's
own single strands from the hair painted on the scalp, as components/characters/people/hair.py does for the cast.
python finish_head.py own.glb person [strands] [length in metres]"""
import json, struct, sys
import cv2
import numpy as np

path, who = sys.argv[1], sys.argv[2]
count = int(sys.argv[3]) if len(sys.argv) > 3 else 4200
length = float(sys.argv[4]) if len(sys.argv) > 4 else 0.012
data = open(path, 'rb').read()
n = struct.unpack('<I', data[12:16])[0]
doc, blob = json.loads(data[20:20 + n]), bytearray(data[28 + n:])
KIND = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def read(index):
    a = doc['accessors'][index]
    view = doc['bufferViews'][a['bufferView']]
    width, kind = WIDTH[a['type']], KIND[a['componentType']]
    assert view.get('byteStride', width * np.dtype(kind).itemsize) == width * np.dtype(kind).itemsize
    at = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(bytes(blob), kind, a['count'] * width, at).reshape(-1, width).copy()


def add(array, code, shape):
    array = np.asarray(array, KIND[code]).reshape(-1, WIDTH[shape])
    blob.extend(b'\0' * (-len(blob) % 4))
    doc['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': array.nbytes})
    blob.extend(array.tobytes())
    entry = {'bufferView': len(doc['bufferViews']) - 1, 'componentType': code, 'count': len(array), 'type': shape}
    if shape == 'VEC3':
        entry['min'], entry['max'] = array.min(0).tolist(), array.max(0).tolist()
    doc['accessors'].append(entry)
    return len(doc['accessors']) - 1


def part(name):
    node = next(x for x in doc['nodes'] if x.get('name') == who + name)
    return doc['meshes'][node['mesh']]['primitives'][0]


def picture(prim):
    texture = doc['textures'][doc['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]
    source = texture.get('source', texture.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
    view = doc['bufferViews'][doc['images'][source]['bufferView']]
    start = view.get('byteOffset', 0)
    raw = np.frombuffer(bytes(blob[start:start + view['byteLength']]), np.uint8)
    return cv2.cvtColor(cv2.imdecode(raw, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB) / 255.0


# The eyes sit a little back, so that the closed lids cover them and they do not glare.
eyes = part('Eyes')
moved = read(eyes['attributes']['POSITION'])
moved[:, 2] += 0.0025                                    # the face looks along -z
eyes['attributes']['POSITION'] = add(moved, 5126, 'VEC3')

head = part('Head')
points = read(head['attributes']['POSITION']).astype(float)
uv = read(head['attributes']['TEXCOORD_0']).astype(float)
triangles = read(head['indices']).astype(int).reshape(-1, 3)
# The tied tail is its own pieces of the mesh, painted low on the right of the picture.
root = np.arange(len(points))


def top(i):
    while root[i] != i:
        root[i] = root[root[i]]
        i = root[i]
    return i


for t in triangles:
    for i in t[1:]:
        root[top(i)] = top(t[0])
piece = np.array([top(t[0]) for t in triangles])
tail = np.zeros(len(triangles), bool)
for p in np.unique(piece):
    x, y = uv[triangles[piece == p]].reshape(-1, 2).mean(0)
    if x > 0.5 and y > 0.65:
        tail |= piece == p
triangles = triangles[~tail]
head['indices'] = add(triangles.reshape(-1, 1), 5125, 'SCALAR')

eye_at = (moved.min(0) + moved.max(0)) / 2
skull = np.array([0.0, eye_at[1] + 0.02, eye_at[2] + 0.075])
random = np.random.default_rng(sum(map(ord, path)))
a, b, c = (points[triangles[:, i]] for i in range(3))
cross = np.cross(b - a, c - a)
area = np.linalg.norm(cross, axis=1) / 2
normal = cross / np.maximum(area * 2, 1e-12)[:, None]
normal *= np.sign((((a + b + c) / 3 - skull) * normal).sum(1))[:, None]
pick = random.choice(len(triangles), count * 6, p=area / area.sum())
r1, r2 = np.sqrt(random.random(len(pick))), random.random(len(pick))
mix = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)
at = (points[triangles[pick]] * mix[:, :, None]).sum(1)
where = (uv[triangles[pick]] * mix[:, :, None]).sum(1)
colour = picture(head)
h, w = colour.shape[:2]
tone = colour[np.clip((where[:, 1] * h).astype(int), 0, h - 1), np.clip((where[:, 0] * w).astype(int), 0, w - 1)]
# Hair is the drab paint round the face in the upper half of the picture: skin is much warmer, grey or black alike.
around = np.hypot((where[:, 0] - 0.5) / 0.2, (where[:, 1] - 0.3) / 0.2) > 0.95
keep = np.flatnonzero((where[:, 1] < 0.48) & around & (tone[:, 0] - tone[:, 2] < 0.12))[:count]

strands = part('Strands')
joints = read(strands['attributes']['JOINTS_0'])[0]
weights = read(strands['attributes']['WEIGHTS_0'])[0]
SEGMENTS = 4
new_points, new_normals, root_uv, sway, fan = [], [], [], [], []
for i in keep:
    out = normal[pick[i]]
    # Comb down and back, lying along the scalp.
    comb = np.array([np.sign(at[i, 0]) * 0.25, -0.7, 0.7]) + random.normal(0, 0.22, 3)
    along = comb - out * (comb @ out)
    along /= max(np.linalg.norm(along), 1e-6)
    side = np.cross(out, along)
    loose = random.random() < 0.045                      # a few longer strands break up the outline
    reach = length * random.uniform(0.6, 1.35) * (1.4 if loose else 1)
    lift = reach * (random.uniform(0.45, 0.72) if loose else random.uniform(0.12, 0.42))
    base, phase = len(new_points), random.random()
    for k in range(SEGMENTS + 1):
        t = k / SEGMENTS
        centre = at[i] + along * reach * t + out * (lift * np.sin(t * 1.9) + 0.0006)
        half = side * 0.00024 * (1 - 0.85 * t)
        new_points += [centre - half, centre + half]
        new_normals += [out, out]
        root_uv += [where[i], where[i]]
        sway += [(t, phase)] * 2
    for k in range(SEGMENTS):
        j = base + k * 2
        fan += [(j, j + 1, j + 3), (j, j + 3, j + 2)]
total = len(new_points)
strands['attributes'] = {'POSITION': add(new_points, 5126, 'VEC3'), 'NORMAL': add(new_normals, 5126, 'VEC3'),
                         'TEXCOORD_0': add(root_uv, 5126, 'VEC2'), 'TEXCOORD_1': add(sway, 5126, 'VEC2'),
                         'JOINTS_0': add(np.tile(joints, (total, 1)), doc['accessors'][strands['attributes']['JOINTS_0']]['componentType'], 'VEC4'),
                         'WEIGHTS_0': add(np.tile(weights, (total, 1)), 5126, 'VEC4')}
strands['indices'] = add(np.array(fan).reshape(-1, 1), 5125, 'SCALAR')

# Drop what nothing points at any more.
prims = [p for m in doc['meshes'] for p in m['primitives']]
used = {i for p in prims for i in [p['indices'], *p['attributes'].values(), *[v for t in p.get('targets', []) for v in t.values()]]}
used |= {s['inverseBindMatrices'] for s in doc.get('skins', [])}
order = sorted(used)
renumber = {old: new for new, old in enumerate(order)}
for p in prims:
    p['indices'] = renumber[p['indices']]
    p['attributes'] = {k: renumber[v] for k, v in p['attributes'].items()}
    if 'targets' in p:
        p['targets'] = [{k: renumber[v] for k, v in t.items()} for t in p['targets']]
for s in doc.get('skins', []):
    s['inverseBindMatrices'] = renumber[s['inverseBindMatrices']]
doc['accessors'] = [doc['accessors'][i] for i in order]
views = {i['bufferView'] for i in doc['images']}
for a in doc['accessors']:
    for holder in (a, a.get('sparse', {}).get('indices', {}), a.get('sparse', {}).get('values', {})):
        if 'bufferView' in holder:
            views.add(holder['bufferView'])
packed, numbers = bytearray(), {}
for new, old in enumerate(sorted(views)):
    view = dict(doc['bufferViews'][old])
    start = view.get('byteOffset', 0)
    packed.extend(b'\0' * (-len(packed) % 4))
    view['byteOffset'] = len(packed)
    packed.extend(blob[start:start + view['byteLength']])
    numbers[old] = (new, view)
for a in doc['accessors']:
    for holder in (a, a.get('sparse', {}).get('indices', {}), a.get('sparse', {}).get('values', {})):
        if 'bufferView' in holder:
            holder['bufferView'] = numbers[holder['bufferView']][0]
for i in doc['images']:
    i['bufferView'] = numbers[i['bufferView']][0]
doc['bufferViews'] = [numbers[old][1] for old in sorted(views)]
packed.extend(b'\0' * (-len(packed) % 4))
doc['buffers'] = [{'byteLength': len(packed)}]
text = json.dumps(doc, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(packed)) + struct.pack('<II', len(text), 0x4E4F534A)
            + text + struct.pack('<II', len(packed), 0x004E4942) + bytes(packed))
print('strands', len(keep), 'tail triangles dropped', int(tail.sum()), 'bytes', 28 + len(text) + len(packed))

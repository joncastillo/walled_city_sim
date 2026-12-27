# Paint a sculpted GLB head from the front: draw a guide, paint it (h3.py keeps features in place), bake it back
# into the head's own UVs. The figure faces -Z and the head node is named makerHead.
#   python uvface.py guide maker.glb guide.png
#   python uvface.py bake maker.glb painted-aligned.png out.glb
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

SIZE = 1024
data = open(sys.argv[2], 'rb').read()
n = struct.unpack('<I', data[12:16])[0]
doc = json.loads(data[20:20 + n])
blob = data[28 + n:]

def view_bytes(i):
    v = doc['bufferViews'][i]
    return blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]

def read(i):
    a = doc['accessors'][i]
    v = doc['bufferViews'][a['bufferView']]
    kind = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    stride = v.get('byteStride', 0) or width * kind().itemsize
    start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    out = np.stack([np.frombuffer(blob, kind, width, start + k * stride) for k in range(a['count'])])
    return out.astype(float) / (np.iinfo(kind).max if a.get('normalized') else 1)

node = next(x for x in doc['nodes'] if x.get('name') == 'makerHead')
prim = doc['meshes'][node['mesh']]['primitives'][0]
pos, uv = read(prim['attributes']['POSITION']), read(prim['attributes']['TEXCOORD_0'])
tri = read(prim['indices']).astype(int).reshape(-1, 3)
material = doc['materials'][prim['material']]
tex = doc['textures'][material['pbrMetallicRoughness']['baseColorTexture']['index']]
image_index = tex.get('source', tex.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))
skin = np.asarray(Image.open(io.BytesIO(view_bytes(doc['images'][image_index]['bufferView']))).convert('RGB'), float)
height = pos[:, 1].max() - pos[:, 1].min()
centre = np.array([(pos[:, 0].max() + pos[:, 0].min()) / 2, (pos[:, 1].max() + pos[:, 1].min()) / 2])
scale = SIZE * .9 / height
# The figure faces -Z, so the viewer's left is +X.
screen = np.stack([SIZE / 2 - (pos[:, 0] - centre[0]) * scale, SIZE / 2 - (pos[:, 1] - centre[1]) * scale], axis=1)
depth = pos[:, 2] * scale

def raster(points, size):
    """Yield the texels of one triangle with their barycentric weights."""
    lo = np.maximum(np.floor(points.min(axis=0)).astype(int), 0)
    hi = np.minimum(np.ceil(points.max(axis=0)).astype(int), size - 1)
    if (hi < lo).any():
        return None
    y, x = np.mgrid[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]
    a, b, c = points
    d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(d) < 1e-9:
        return None
    u = ((b[1] - c[1]) * (x + .5 - c[0]) + (c[0] - b[0]) * (y + .5 - c[1])) / d
    v = ((c[1] - a[1]) * (x + .5 - c[0]) + (a[0] - c[0]) * (y + .5 - c[1])) / d
    w = np.stack([u, v, 1 - u - v], axis=-1)
    inside = (w >= -.002).all(axis=-1)
    return y[inside], x[inside], w[inside]

def look(image, at):
    at = np.clip(at, 0, [image.shape[1] - 1.001, image.shape[0] - 1.001])
    i, j = at[:, 0].astype(int), at[:, 1].astype(int)
    fx, fy = (at[:, 0] - i)[:, None], (at[:, 1] - j)[:, None]
    return (image[j, i] * (1 - fx) + image[j, i + 1] * fx) * (1 - fy) + (image[j + 1, i] * (1 - fx) + image[j + 1, i + 1] * fx) * fy

tex_size = np.array([skin.shape[1], skin.shape[0]])
near = np.full((SIZE, SIZE), np.inf)
picture = np.full((SIZE, SIZE, 3), 140.0)
for f in tri:
    hit = raster(screen[f], SIZE)
    if hit is None:
        continue
    rows, cols, w = hit
    z = w @ depth[f]
    front = z < near[rows, cols]
    near[rows[front], cols[front]] = z[front]
    picture[rows[front], cols[front]] = look(skin, (w @ uv[f])[front] * tex_size)

if sys.argv[1] == 'guide':
    Image.fromarray(np.uint8(picture)).save(sys.argv[3])
    sys.exit(0)

paint = np.asarray(Image.open(sys.argv[3]).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS), float)
paint_backdrop = np.abs(paint - paint[5, 5]).sum(axis=2) < 30
solid = np.asarray(Image.fromarray(np.uint8(~paint_backdrop * 255)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(5)), float) / 255
out = skin.copy()
for f in tri:
    hit = raster(uv[f] * tex_size, max(tex_size))
    if hit is None:
        continue
    rows, cols, w = hit
    keep = (rows < skin.shape[0]) & (cols < skin.shape[1])
    rows, cols, w = rows[keep], cols[keep], w[keep]
    at = w @ screen[f]
    z = w @ depth[f]
    cell = np.clip(at.astype(int), 0, SIZE - 1)
    visible = z < near[cell[:, 1], cell[:, 0]] + 6
    a, b, c = pos[f]
    normal = np.cross(b - a, c - a)
    facing = abs(normal[2]) / (np.linalg.norm(normal) + 1e-12)
    share = np.clip((facing - .2) / .5, 0, 1) * visible * solid[cell[:, 1], cell[:, 0]]
    out[rows, cols] += (look(paint, at) - out[rows, cols]) * share[:, None]

stream = io.BytesIO()
webp = 'webp' in doc['images'][image_index]['mimeType']
if not webp:
    doc['images'][image_index]['mimeType'] = 'image/jpeg'
Image.fromarray(np.uint8(np.clip(out, 0, 255))).save(stream, 'WEBP' if webp else 'JPEG', quality=92)
new = stream.getvalue()
target = doc['images'][image_index]['bufferView']
pieces, offset = [], 0
for i, v in enumerate(doc['bufferViews']):
    piece = new if i == target else view_bytes(i)
    pieces.append(piece + b'\0' * (-len(piece) % 4))
    v['byteOffset'], v['byteLength'] = offset, len(piece)
    offset += len(pieces[-1])
doc['buffers'][0]['byteLength'] = offset
head = json.dumps(doc, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
body = b''.join(pieces)
open(sys.argv[4], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(body)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(body), b'BIN\0') + body)

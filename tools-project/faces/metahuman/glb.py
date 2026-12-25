"""Just enough of the GLB format for game_head.py: read the cast file and write a new file on its bones."""
import io
import json
import struct
import numpy as np
from PIL import Image

KIND = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read(path):
    data = open(path, 'rb').read()
    n = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + n]), data[28 + n:]


def values(doc, blob, index):
    a = doc['accessors'][index]
    view = doc['bufferViews'][a['bufferView']]
    wide, kind = WIDE[a['type']], np.dtype(KIND[a['componentType']])
    assert view.get('byteStride', wide * kind.itemsize) == wide * kind.itemsize, 'interleaved data is not read'
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(blob, kind, a['count'] * wide, start).reshape(a['count'], wide)


class Writer:
    def __init__(self):
        self.doc = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [], 'meshes': [],
                    'materials': [], 'textures': [], 'images': [], 'accessors': [], 'bufferViews': [], 'skins': [],
                    'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp']}
        self.data = bytearray()

    def view(self, raw):
        self.data.extend(bytes(-len(self.data) % 4))
        self.doc['bufferViews'].append({'buffer': 0, 'byteOffset': len(self.data), 'byteLength': len(raw)})
        self.data.extend(raw)
        return len(self.doc['bufferViews']) - 1

    def add(self, array, kind, shape, bounds=False):
        array = np.ascontiguousarray(array, KIND[kind])
        entry = {'bufferView': self.view(array.tobytes()), 'componentType': kind, 'count': len(array), 'type': shape}
        if bounds:
            entry['min'], entry['max'] = array.min(0).tolist(), array.max(0).tolist()
        self.doc['accessors'].append(entry)
        return len(self.doc['accessors']) - 1

    def picture(self, name, pixels, quality):
        """pixels is rows x columns x 3 or 4, red first."""
        out = io.BytesIO()
        Image.fromarray(pixels).save(out, 'WEBP', quality=quality, method=6)
        self.doc['images'].append({'name': name, 'mimeType': 'image/webp', 'bufferView': self.view(out.getvalue())})
        self.doc['textures'].append({'extensions': {'EXT_texture_webp': {'source': len(self.doc['images']) - 1}}})
        return len(self.doc['textures']) - 1

    def save(self, path):
        self.data.extend(bytes(-len(self.data) % 4))
        self.doc['buffers'] = [{'byteLength': len(self.data)}]
        text = json.dumps(self.doc, separators=(',', ':')).encode()
        text += b' ' * (-len(text) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(self.data)))
            f.write(struct.pack('<II', len(text), 0x4E4F534A) + text)
            f.write(struct.pack('<II', len(self.data), 0x004E4942) + bytes(self.data))

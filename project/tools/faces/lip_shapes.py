"""Match the small clinic cast's mouth joints to the speaking rigs. Run from the repo root.

Use the common open vowel to check the correspondence before transferring the
remaining visemes. The neutral head, UVs, teeth, blink and jaw stay as fitted.
"""

import json
import struct
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

PEOPLE = Path('project/components/characters/people')
KEYS = 'pp ff dd kk ch ss nn e i o u'.split()
TYPES = {5121: np.uint8, 5123: '<u2', 5125: '<u4', 5126: '<f4'}


def parts(cast, person):
    data = (PEOPLE / (cast + '.glb')).read_bytes()
    size = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + size])

    def block(field, kind, count, width):
        view = doc['bufferViews'][field['bufferView']]
        offset = 28 + size + view.get('byteOffset', 0) + field.get('byteOffset', 0)
        assert view.get('byteStride', 0) in (0, np.dtype(TYPES[kind]).itemsize * width)
        return np.frombuffer(data, TYPES[kind], count * width, offset).reshape(count, width)

    def read(index):
        attr = doc['accessors'][index]
        count = attr['count']
        width = {'VEC2': 2, 'VEC3': 3}[attr['type']]
        kind = attr['componentType']
        out = block(attr, kind, count, width).copy() if 'bufferView' in attr else np.zeros((count, width))
        if 'sparse' in attr:
            sparse = attr['sparse']
            ids = sparse['indices']
            where = block(ids, ids['componentType'], sparse['count'], 1)
            out[where.ravel()] = block(sparse['values'], kind, sparse['count'], width)
        return out

    result = {}
    for key in ('Head', 'Mouth'):
        node = next(item for item in doc['nodes'] if item.get('name') == person + key)
        mesh = doc['meshes'][node['mesh']]
        prim = mesh['primitives'][0]
        changes = zip(mesh['extras']['targetNames'], prim['targets'], strict=True)
        result[key] = (read(prim['attributes']['POSITION']), read(prim['attributes']['TEXCOORD_0']),
                       {name: read(target['POSITION']) for name, target in changes})
    return result


def measure(model):
    points, tex, shapes = model['Head']
    u, v = tex.T
    region = (abs(u - .5) < .04) & (abs(v - .41) < .04)
    centre = np.median(points[region], axis=0)
    centre[0] = 0
    return centre, float(-shapes['aa'][:, 1].min())


def space(model, key):
    points, tex, shapes = model[key]
    centre, opening = measure(model)
    # UVs keep upper and lower lips apart even when sealed.
    # Give jaw motion more weight than neutral position inside the mouth.
    return np.c_[tex * (220 if key == 'Head' else 43), (points - centre) * (2.7 / opening), shapes['aa'] * (19 / opening)]


def spans(a, b):
    # Matching runs share one copy instruction, including the teeth.
    count = 0
    for i, j in zip(a.tolist(), b.tolist(), strict=True):
        if count and i == start + count and j == source + count:
            count += 1
        else:
            if count:
                yield [start, source, count]
            start, source, count = i, j, 1
    if count:
        yield [start, source, count]


def fit(name, source):
    actor = parts('clinic', name)
    guide = parts('mum' if source == 'mum' else 'people', source)
    scale = measure(actor)[1] / measure(guide)[1]
    table = {'source': source, 'gain': round(scale, 6)}
    for key in ('Head', 'Mouth'):
        distance, match = cKDTree(space(guide, key)).query(space(actor, key))
        ref = guide[key][2]
        error = np.linalg.norm(actor[key][2]['aa'] - ref['aa'][match] * scale, axis=1)
        # Some meshes include stationary tangents well below the jaw.
        # Exclude them when there is no corresponding point on the guide.
        matched = (distance < 4) | np.any(actor[key][2]['aa'] != 0, axis=1)
        error = error[matched]
        assert error.max() < .0031, f'Unexpected jaw movement for {name} {key}'
        distance = np.stack([np.linalg.norm(ref[v][match], axis=1) for v in KEYS])
        active = np.flatnonzero(matched & (distance.max(axis=0) * scale > .000026))
        table[key] = list(spans(active, match[active]))
        print(name, source, key, len(active), 'points, maximum jaw difference', round(float(error.max()) * 1000, 3), 'mm')
    return table


if __name__ == '__main__':
    names = dict(boy='barber', patient='customer', nurse='mum', surgeon='keeper')
    output = {name: fit(name, template) for name, template in names.items()}
    # The standalone clinic opens without the family cast.
    output['standalone'] = fit('nurse', 'customer')
    (PEOPLE / 'lip-shapes.json').write_text(json.dumps(output, separators=(',', ':')) + '\n', encoding='ascii', newline='\n')

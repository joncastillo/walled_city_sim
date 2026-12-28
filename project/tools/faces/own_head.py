"""Copy one person's head out of a cast file, so that one scene can wear it without changing the cast.
python own_head.py cast.glb out.glb person
To replace a whole phone character: python own_head.py desktop.glb out.glb person --phone phone.glb
"""
import json, struct, sys

from pathlib import Path

source, out, who, *options = sys.argv[1:]
if options and (len(options) != 2 or options[0] != '--phone'):
    raise SystemExit(__doc__)


def read(data):
    n = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + n]), data[28 + n:]


data = Path(source).read_bytes()
if options:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    import texture_tiers
    data = texture_tiers.model(data, 512)
doc, blob = read(data)
new = {'asset': doc['asset'], 'scene': 0, 'buffers': [{}]}
for key in ('extensionsUsed', 'extensionsRequired'):
    if key in doc:
        new[key] = doc[key]
done, packed = {}, bytearray()


def take(kind, index):
    # Copy one entry, with everything it points at, and give its new index.
    if (kind, index) in done:
        return done[kind, index]
    item = json.loads(json.dumps(doc[kind][index]))
    new.setdefault(kind, [])
    if kind == 'bufferViews':
        start = item.get('byteOffset', 0)
        while len(packed) % 4:
            packed.append(0)
        item['byteOffset'] = len(packed)
        packed.extend(blob[start:start + item['byteLength']])
    elif kind in ('accessors', 'images'):
        # A sparse accessor, such as a face shape, keeps its moved points in two views of its own.
        sparse = item.get('sparse', {})
        for holder in (item, sparse.get('indices', {}), sparse.get('values', {})):
            if 'bufferView' in holder:
                holder['bufferView'] = take('bufferViews', holder['bufferView'])
    elif kind == 'textures':
        for holder in [item, *item.get('extensions', {}).values()]:
            if 'source' in holder:
                holder['source'] = take('images', holder['source'])
        if 'sampler' in item:
            item['sampler'] = take('samplers', item['sampler'])
    elif kind == 'materials':
        look = item.get('pbrMetallicRoughness', {})
        for slot in (look.get('baseColorTexture'), look.get('metallicRoughnessTexture'), item.get('normalTexture')):
            if slot:
                slot['index'] = take('textures', slot['index'])
    elif kind == 'meshes':
        for prim in item['primitives']:
            prim['attributes'] = {k: take('accessors', v) for k, v in prim['attributes'].items()}
            prim['indices'] = take('accessors', prim['indices'])
            prim['targets'] = [{k: take('accessors', v) for k, v in t.items()} for t in prim.get('targets', [])]
            if not prim['targets']:
                del prim['targets']
            prim['material'] = take('materials', prim['material'])
    done[kind, index] = len(new[kind])
    new[kind].append(item)
    return done[kind, index]


new['nodes'] = []
scene_roots = []


def add_person(root, head_only=False):
    heads = [who + part for part in ('Head', 'Mouth', 'Eyes', 'Strands')]
    order = [root]
    for index in order:
        for child in doc['nodes'][index].get('children', []):
            part = doc['nodes'][child]
            if not head_only or 'mesh' not in part or part['name'] in heads:
                order.append(child)
    offset = len(new['nodes'])
    scene_roots.append(offset)
    moved = {old: offset + i for i, old in enumerate(order)}
    skins = {}
    for old in order:
        node = json.loads(json.dumps(doc['nodes'][old]))
        if 'children' in node:
            node['children'] = [moved[c] for c in node['children'] if c in moved]
        if 'mesh' in node:
            node['mesh'] = take('meshes', node['mesh'])
        if 'skin' in node:
            if node['skin'] not in skins:
                skin = json.loads(json.dumps(doc['skins'][node['skin']]))
                skin['joints'] = [moved[j] for j in skin['joints']]
                skin['inverseBindMatrices'] = take('accessors', skin['inverseBindMatrices'])
                if not head_only and 'skeleton' in skin:
                    skin['skeleton'] = moved[skin['skeleton']]
                else:
                    skin.pop('skeleton', None)
                skins[node['skin']] = len(new.setdefault('skins', []))
                new['skins'].append(skin)
            node['skin'] = skins[node['skin']]
        new['nodes'].append(node)


if options:
    desktop = doc, blob
    doc, blob = read(Path(options[1]).read_bytes())
    roots = doc['scenes'][doc['scene']]['nodes']
    if not any(doc['nodes'][i]['name'] == who for i in roots):
        raise ValueError('Missing phone character ' + who)
    for index in roots:
        if doc['nodes'][index]['name'] != who:
            add_person(index)
    # Indices are local to each source file.
    done.clear()
    doc, blob = desktop

root = next(i for i, node in enumerate(doc['nodes']) if node.get('name') == who)
add_person(root, head_only=not options)
new['scenes'] = [{'nodes': scene_roots}]
while len(packed) % 4:
    packed.append(0)
new['buffers'][0]['byteLength'] = len(packed)
text = json.dumps(new, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(packed)) + struct.pack('<II', len(text), 0x4E4F534A) + text
            + struct.pack('<II', len(packed), 0x004E4942) + bytes(packed))
print(who, 'cast written,' if options else 'head written,', len(packed) + len(text), 'bytes')

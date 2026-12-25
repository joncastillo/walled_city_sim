"""Copy one person's head out of a cast file, so that one scene can wear it without changing the cast.
python own_head.py cast.glb out.glb person"""
import json, struct, sys

source, out, who = sys.argv[1:]
data = open(source, 'rb').read()
n = struct.unpack('<I', data[12:16])[0]
doc, blob = json.loads(data[20:20 + n]), data[28 + n:]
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


# The person's bones and head meshes; the body meshes stay in the cast file.
heads = [who + part for part in ('Head', 'Mouth', 'Eyes', 'Strands')]
root = next(i for i, x in enumerate(doc['nodes']) if x.get('name') == who)
order, at = [root], 0
while at < len(order):
    order += [c for c in doc['nodes'][order[at]].get('children', [])
              if 'mesh' not in doc['nodes'][c] or doc['nodes'][c]['name'] in heads]
    at += 1
moved = {old: i for i, old in enumerate(order)}
new['nodes'], skins = [], {}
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
            skin.pop('skeleton', None)
            skins[node['skin']] = len(new.setdefault('skins', []))
            new['skins'].append(skin)
        node['skin'] = skins[node['skin']]
    new['nodes'].append(node)
new['scenes'] = [{'nodes': [0]}]
while len(packed) % 4:
    packed.append(0)
new['buffers'][0]['byteLength'] = len(packed)
text = json.dumps(new, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
with open(out, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(text) + len(packed)) + struct.pack('<II', len(text), 0x4E4F534A) + text
            + struct.pack('<II', len(packed), 0x004E4942) + bytes(packed))
print(who, 'head written,', len(packed) + len(text), 'bytes')

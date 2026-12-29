"""Create content-addressed game texture variants. Sources are never overwritten."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
import struct
from PIL import Image, __version__

root = Path(__file__).resolve().parents[1]
cache = root / '.local' / 'texture-tiers'
cache.mkdir(parents=True, exist_ok=True)
recipe = Path(__file__).read_bytes() + __version__.encode()
patterns = [
    'materials/painted/*.webp', 'materials/street/*.webp', 'materials/facades/*.webp',
    'components/*/*/textures/prop-*.webp', 'world/kowloon/studies/shops/art/*.webp',
    'components/retail/goods/art/*.webp', 'public/signs/*.webp',
    'components/vehicles/*/paint/*.webp', 'public/surfaces/**/*.jpg',
    'world/kowloon/studies/hairdresser/surface-light.webp',
    'components/household/wing-props/wing-*.glb',
    'components/characters/people/people.glb', 'components/characters/people/mum.glb',
    'components/characters/people/mum-head.glb', 'components/characters/people/crowd.glb',
    'components/characters/people/clinic.glb',
    'components/retail/goods/goods.glb', 'components/retail/produce/produce.glb',
    'world/kowloon/shops/shared/original/dentist.glb', 'world/kowloon/shops/shared/original/sundry.glb',
    'world/kowloon/shops/barber/hairdresser.glb',
    'components/characters/mei/mei-head.glb', 'components/characters/worker/customer-head.glb',
    'world/kowloon/studies/shops/noodle2/*.glb', 'world/kowloon/studies/shops/noodle2-child/child.glb',
]


def resize(raw, limit):
    with Image.open(BytesIO(raw)) as image:
        if max(image.size) <= limit:
            return raw
        fmt = image.format
        image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
        out = BytesIO()
        image.save(out, format=fmt, quality=88, method=3, subsampling=0)
        return out.getvalue()


PORTRAITS = {name + 'head' for name in 'keeper barber customer mei mum porter clerk elder patient nurse boy surgeon'.split()}

def model(raw, limit):
    magic, version, size, length, kind = struct.unpack_from('<4sIIII', raw)
    assert magic == b'glTF' and version == 2 and size == len(raw) and kind == 0x4e4f534a
    doc = json.loads(raw[20:20+length])
    data = memoryview(raw)[28+length:]
    assert len(doc['buffers']) == 1 and 'uri' not in doc['buffers'][0]
    # Unpainted models use material factors alone. There is nothing to resize.
    if not doc.get('images'):
        return raw
    # Keep enough of each face atlas for the dialogue portrait. The face
    # occupies roughly a third of the width. Keep Mei's desktop skin and
    # hair intact in both the phone cast export and the final game tiers.
    images = {im['bufferView']: limit * 2 if im.get('name', '') in PORTRAITS else limit
              for im in doc['images'] if im.get('name') not in {'meihead', 'meiheadbumps', 'meifringe'}}
    # Keep all geometry, skins and animations byte-identical. Only offsets change.
    # The parts may lie in any order in the file. Each is copied whole to its new place.
    result = bytearray()
    for i, view in enumerate(doc['bufferViews']):
        assert view['buffer'] == 0
        offset = view.get('byteOffset', 0)
        chunk = data[offset:offset + view['byteLength']]
        if i in images:
            chunk = resize(bytes(chunk), images[i])
        result.extend(bytes(-len(result) % 4))
        view.update(byteOffset=len(result), byteLength=len(chunk))
        result.extend(chunk)
    doc['buffers'][0]['byteLength'] = len(result)
    result.extend(bytes(-len(result) % 4))
    header = json.dumps(doc, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    return (struct.pack('<4sIIII', magic, version, 28+len(header)+len(result), len(header), kind)
            + header + struct.pack('<I4s', len(result), b'BIN\0') + result)


def generate():
    files = {}
    for pattern in patterns:
        for path in sorted(root.glob(pattern)):
            if path.stem.endswith(('-phone', '-mid')) or '4k' in path.parts:
                continue
            key = (path.relative_to(root/'public').as_posix() if path.suffix == '.jpg' else path.name)
            if key in files:
                raise ValueError('Duplicate texture key ' + key)
            original = path.read_bytes()
            variants = {}
            for tier, limit in [('mid', 1024), ('low', 384)]:
                # Start low with the existing simplified character geometry.
                raw = original
                # Match the game's existing phone texture cap before decoding shop models.
                if tier == 'low' and path.suffix == '.glb' and (path.parent.name != 'people' or key == 'mum-head.glb'):
                    limit = 512
                if key == 'people.glb' and tier == 'low':
                    raw = path.with_name('people-phone.glb').read_bytes()
                if path.parent.name == 'painted':
                    limit = limit * 3 // 4
                # Keep printed lettering sharper than repeating surface detail.
                if path.parent.name not in ('art', 'signs') and path.suffix != '.glb':
                    limit = min(limit, 768 if tier == 'mid' else 256)
                    if path.stem.endswith(('-rough', '-normal')):
                        limit //= 2
                digest = sha256(recipe + str(limit).encode() + raw).hexdigest()[:20]
                if path.suffix != '.glb':
                    with Image.open(BytesIO(raw)) as image:
                        if max(image.size) <= limit:
                            continue
                target = cache / f'{tier}-{digest}{path.suffix}'
                if not target.exists():
                    result = model(raw, limit) if path.suffix == '.glb' else resize(raw, limit)
                    with NamedTemporaryFile(dir=cache, delete=False) as tmp:
                        tmp.write(result)
                    Path(tmp.name).replace(target)
                if path.suffix == '.glb' and target.stat().st_size == len(original) and target.read_bytes() == original:
                    continue
                variants[tier] = target.name
            # A phone shows this one near the player (engine/sharp-pictures.ts). The original is small enough as it is.
            if 'low' in variants and 'mid' not in variants and path.suffix != '.glb':
                target = cache / f'sharp-{sha256(original).hexdigest()[:20]}{path.suffix}'
                if not target.exists():
                    target.write_bytes(original)
                variants['sharp'] = target.name
            files[key] = variants
    return files


if __name__ == '__main__':
    print(json.dumps(generate(), sort_keys=True))

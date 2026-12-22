"""Add floor atlases and phone copies of the Building 1 parts to the shared game texture manifest."""
from hashlib import sha256
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from texture_tiers import cache, generate, model, recipe, resize, root


def floors():
    for building in ('buildings/mei-building', 'buildings/kwong-wing'):
        district = root / 'world/kowloon' / building / 'lighting'
        for path in sorted(district.glob('*/surface-light.webp')):
            data = path.read_bytes()
            digest = sha256(recipe + b'512' + data).hexdigest()[:20]
            target = cache / f'low-{digest}.webp'
            if not target.exists():
                with NamedTemporaryFile(dir=cache, delete=False) as tmp:
                    tmp.write(resize(data, 512))
                Path(tmp.name).replace(target)
            yield path.relative_to(root).as_posix(), {'low': target.name}


def parts():
    # A Building 1 part carries its pictures inside the model file. A phone decodes them all at start,
    # so its copy holds them at 256 pixels. The geometry is unchanged.
    for path in sorted((root / 'components/architecture/b1-parts').glob('*.glb')):
        raw = path.read_bytes()
        digest = sha256(recipe + b'part256' + raw).hexdigest()[:20]
        target = cache / f'low-{digest}.glb'
        if not target.exists():
            try:
                small = model(raw, 256)
            except AssertionError:
                small = raw
            with NamedTemporaryFile(dir=cache, delete=False) as tmp:
                tmp.write(small)
            Path(tmp.name).replace(target)
        if target.stat().st_size < len(raw):
            yield 'b1-parts/' + path.name, {'low': target.name}


if __name__ == '__main__':
    print(json.dumps({**generate(), **dict(floors()), **dict(parts())}, sort_keys=True))

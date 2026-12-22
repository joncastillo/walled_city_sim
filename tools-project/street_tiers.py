"""Add floor atlases to the shared game texture manifest."""
from hashlib import sha256
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from texture_tiers import cache, generate, recipe, resize, root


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


if __name__ == '__main__':
    print(json.dumps({**generate(), **dict(floors())}, sort_keys=True))

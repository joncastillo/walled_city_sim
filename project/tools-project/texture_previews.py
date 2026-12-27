"""Print a 4 by 4 pixel copy of every surface picture, for engine/view-pictures.ts to show until the picture arrives."""
from base64 import b64encode
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
from PIL import Image
from texture_tiers import cache, patterns, root


def preview(path):
    with Image.open(path) as image:
        # Read a JPEG at a reduced size. It is much faster, and only the mean colours are kept.
        image.draft('RGB', (64, 64))
        return b64encode(image.convert('RGB').resize((4, 4), Image.Resampling.BOX).tobytes()).decode()


def previews():
    store = cache / 'previews.json'
    known = json.loads(store.read_text()) if store.exists() else {}
    wanted = {}
    for pattern in patterns:
        for path in sorted(root.glob(pattern)):
            # A normal map starts flat, which needs no copy.
            if path.suffix == '.glb' or path.stem.endswith(('-phone', '-normal')) or 'nor_gl' in path.stem:
                continue
            key = path.relative_to(root / 'public').as_posix() if path.suffix == '.jpg' else path.name
            wanted[key] = (path, sha256(path.read_bytes()).hexdigest()[:20])
    fresh = [item for item in wanted.values() if item[1] not in known]
    with ThreadPoolExecutor(4) as pool:
        for (_, digest), made in zip(fresh, pool.map(lambda item: preview(item[0]), fresh)):
            known[digest] = made
    if fresh:
        store.write_text(json.dumps(known, sort_keys=True))
    return {key: known[digest] for key, (_, digest) in wanted.items()}


if __name__ == '__main__':
    print(json.dumps(previews(), sort_keys=True))

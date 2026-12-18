"""Read a chapter script or one observation script per prop."""
import json


def load_scenes(story):
    objects = story / 'objects'
    if objects.is_dir():
        return [json.loads(path.read_text(encoding='utf-8')) for path in sorted(objects.glob('*.json'))]
    return json.loads((story / 'lines.json').read_text(encoding='utf-8'))

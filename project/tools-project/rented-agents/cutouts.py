"""Join the photo inventories that rented machines wrote into one list per photo.

    python tools-project/rented-agents/cutouts.py            join every photo and print how far each one is
    python tools-project/rented-agents/cutouts.py sheet NAME draw the joined boxes over the photo, to look at

A machine lists what one enlarged tile of a photo shows (tasks made by the feeder, "inventory/NAME/part-N"). The
collector copies those lists to D:/dev/vast-backup/fable/ID/latest/out/cutouts/NAME/. This command turns the tile
boxes into boxes on the whole photo, drops the entries that two overlapping tiles both list, and writes
.local/reviews/cutouts/NAME.json. A photo counts as listed only when every tile of its grid has a list.
"""
import json, pathlib, sys

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
OUT = ROOT / '.local' / 'reviews' / 'cutouts'


def overlap(a, b):
    """Shared area of two boxes over the smaller one's area."""
    w = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0])
    h = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
    return max(0, w) * max(0, h) / max(1e-9, min(a[2] * a[3], b[2] * b[3]))


def same(a, b):
    """Two tiles listed one thing: the same kind in nearly the same place, with a word in common."""
    words = lambda e: set(str(e.get('what', '')).lower().replace('-', ' ').split()) | set(str(e.get('id', '')).lower().split('-'))
    return a.get('kind') == b.get('kind') and overlap(a['box'], b['box']) > .6 and words(a) & words(b)


def joined(name):
    folders = [f for f in BACKUP.glob('*/latest/out/cutouts/' + name) if (f / 'grid.json').exists()]
    if not folders:
        return None
    grid = json.loads((folders[0] / 'grid.json').read_text())
    width, height = grid['size']
    entries, listed = [], set()
    for folder in folders:
        for tile, (x, y, w, h) in grid['tiles'].items():
            path = folder / (tile + '.json')
            if tile in listed or not path.exists():
                continue
            try:
                rows = json.loads(path.read_text(encoding='utf-8'))
            except ValueError:
                print('unreadable', path)
                continue
            listed.add(tile)
            for row in rows:
                bx, by, bw, bh = row['box']
                whole = {**row, 'tile': tile, 'machine': folder.parts[-5],
                         'box': [round((x + bx * w) / width, 4), round((y + by * h) / height, 4), round(bw * w / width, 4), round(bh * h / height, 4)]}
                twin = next((e for e in entries if e['tile'] != tile and same(e, whole)), None)
                if twin is None:
                    entries.append(whole)
                elif len(str(whole.get('detail', ''))) > len(str(twin.get('detail', ''))):
                    entries[entries.index(twin)] = whole          # keep the fuller description
    return {'photo': grid['photo'], 'tiles': len(grid['tiles']), 'listed': sorted(listed), 'entries': entries}


if __name__ == '__main__':
    names = sorted({f.name for f in BACKUP.glob('*/latest/out/cutouts/*') if f.is_dir()})
    OUT.mkdir(parents=True, exist_ok=True)
    if sys.argv[1:2] == ['sheet']:
        found = joined(sys.argv[2])
        picture = Image.open(ROOT / 'public' / 'references' / found['photo']).convert('RGB')
        draw = ImageDraw.Draw(picture)
        for e in found['entries']:
            x, y, w, h = e['box']
            draw.rectangle([x * picture.width, y * picture.height, (x + w) * picture.width, (y + h) * picture.height],
                           outline=(40, 120, 255) if e.get('kind') == 'room' else (255, 40, 40), width=2)
        picture.save(OUT / (sys.argv[2] + '-boxes.jpg'), quality=88)
        print(OUT / (sys.argv[2] + '-boxes.jpg'))
    else:
        for name in names:
            found = joined(name)
            if not found:
                continue
            (OUT / (name + '.json')).write_text(json.dumps(found, indent=1, ensure_ascii=False), encoding='utf-8')
            rooms = sum(e.get('kind') == 'room' for e in found['entries'])
            print('%-22s tiles %d of %d, %d entries, %d rooms%s' % (name, len(found['listed']), found['tiles'], len(found['entries']), rooms,
                                                             '' if len(found['listed']) < found['tiles'] else ', every tile listed'))

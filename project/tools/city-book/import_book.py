"""Private City of Darkness index. Run from the repository root. No writes without --publish."""
import argparse
import json
import sys
from hashlib import sha256
from pathlib import Path
import numpy as np
from plates import BOOK, SOURCE, CROPS, extract

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parents[2] / 'tools' / d) for d in ('workflow', 'reference-search')]
import captions
import encoder
import service
import storage

PREFIX = 'library/city-1993/'
FOLDER = storage.HOME / 'references/city-1993'
CREDIT = 'Greg Girard and Ian Lambot'
HISTORY = 'Hong Kong Museum of History'
PUBLIC = 'Public Records Office, Hong Kong Government'
HACKER = 'Arthur Hacker / The Stock House Limited'


def credit(page, name):
    if page in (214, 215):
        return 'Anna Dalgliesh'
    if page == 62:
        return 'Ordnance Survey Office of Great Britain'
    if page == 70:
        return 'Surveying and Mapping Office, Buildings and Lands Department, Hong Kong'
    if page in (61, 63, 68, 69):
        return HISTORY
    if page in (64, 65, 67) or name == '066-P1':
        return HACKER
    if page in (66, 71):
        return PUBLIC
    return CREDIT


def records(paths):
    common = dict(book='City of Darkness: Life in Kowloon Walled City', authors=CREDIT,
                  year=1993, source=SOURCE, source_sha256=BOOK, credits_page=216)
    topics = {}
    for line in (HERE / 'places.txt').read_text().splitlines():
        if line.startswith('#'):
            continue
        start, end, markers, note = line.split('|')
        span = [int(start), int(end)]
        key = PREFIX + 'topic-' + start
        meta = dict(common, pages=span, markers=[int(i) for i in markers.split(',') if i])
        for page in range(span[0], span[1]+1):
            if page in topics:
                raise ValueError('Overlapping topic range')
            topics[page] = key, note, meta
        yield (key, note + f' (City of Darkness, pp. {start}-{end})', None, None, meta)
    remaining = set(paths)
    for line in (HERE / 'views.txt').read_text().splitlines():
        n, labels = line.split(' ', 1)
        page = int(n)
        topic, note, meta = topics[page]
        photos = sorted(p for p in remaining if p.name.startswith(f'{page:03}-'))
        for path, caption in zip(photos, labels.split('|'), strict=True):
            remaining.remove(path)
            name = path.stem
            plate = '-'.join(name.split('-')[:2])
            crop = CROPS[plate][int(name.split('-')[2])-1] if name != plate else CROPS.get(plate, [[0,0,1,1]])[0]
            kind = 'map' if page in (62,70,214,215) else 'historical' if page < 72 and page >= 60 else 'photograph'
            info = dict(meta, page=page, topic=topic, plate=plate, crop=crop, credit=credit(page, name),
                        kind=kind, sha256=storage.digest(path), title=caption)
            yield (PREFIX + name, f'{note} (City of Darkness, p. {page})', path, caption, info)
    if remaining:
        raise ValueError(f'Unlabelled pictures: {remaining}')


def publish(rows, image_encoder, prefix=PREFIX):
    # Match vectors.catalog exactly. Batch uploads before the guarded database transaction.
    specs = {'image': (encoder.MODEL, encoder.ENCODER), 'text': (captions.TEXT, captions.version())}
    with storage.connect() as db:
        active = {k: (m,v) for k,m,v in db.execute('select * from index_versions')}
        if active != dict(specs, vision=('agent','agent-caption-v1')):
            raise ValueError('Different live indexing models')
        known = set(map(tuple, db.execute('select kind,digest,model,version from embeddings where length(vector)>0')))
        existing = {i:(d,a,m) for i,d,a,m in db.execute('select * from library where id like ?', (prefix+'%',))}
        vectors = {'image': {}, 'text': {}}
        for key, note, path, caption, meta in rows:
            if not key.startswith(prefix):
                raise ValueError('Unexpected library prefix for ' + key)
            digest = meta.get('sha256')
            aid = None
            if path:
                if storage.digest(path) != digest:
                    raise ValueError('Changed image')
                if key in existing:
                    aid = existing[key][1]
                    if not db.execute("select 1 from assets where id=? and hash=? and status='ready'", (aid,digest)).fetchone():
                        raise ValueError('Changed asset')
                else:
                    aid = storage.asset(db, path)
                db.execute("""insert or ignore into image_descriptions(digest,model,version,caption,author)
                           values(?,'agent','agent-caption-v1',?,'codex')""", (digest,caption))
                caption, = db.execute("select caption from image_descriptions where digest=? and model='agent' and version='agent-caption-v1'", (digest,)).fetchone()
                vectors['image'][digest] = path
            data = (note, aid, json.dumps(meta, separators=(',',':')))
            if key in existing and existing[key] != data:
                raise ValueError('Review changed record ' + key)
            if key not in existing:
                db.execute('insert into library values(?,?,?,?)', (key,*data))
            text = '\n'.join(filter(None, (note,caption)))
            vectors['text'][sha256(text.encode()).hexdigest()] = text
        for kind, items in vectors.items():
            model, version = specs[kind]
            pending = [(d,v) for d,v in items.items() if (kind,d,model,version) not in known]
            for pos in range(0,len(pending),8):
                keys, inputs = zip(*pending[pos:pos+8])
                values = (captions.embed if kind == 'text' else image_encoder)(list(inputs))
                if values.shape != (len(keys), 1024 if kind == 'text' else 768) or not np.isfinite(values).all():
                    raise ValueError('Invalid vectors')
                service.upsert(kind, list(zip(keys, values.tolist())))
                db.executemany('insert into embeddings values(?,?,?,?,?)', [(kind,k,model,version,k) for k in keys])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pdf', type=Path)
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args()
    rows = list(records(extract(args.pdf, FOLDER)))
    print(len(rows), 'records checked')
    if args.publish:
        model = encoder.Encoder()
        for i in range(0,len(rows),40):
            publish(rows[i:i+40], model.encode)
            print(min(i+40,len(rows)), 'registered', flush=True)


if __name__ == '__main__':
    main()

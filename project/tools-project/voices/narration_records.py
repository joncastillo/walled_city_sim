"""Record narration lines in the scene database, one audio row per line and language.
Run from the repository root: python tools-project/voices/narration_records.py [--scene ID] [--languages code ...] [--all | id ...].
--languages saves only those languages, such as --languages hi.
A row is 'recorded' when its clip exists in public/narration and 'draft' when it does not. Clips are registered
as assets only from the main checkout, where their paths are the released ones. Listen before setting 'verified'."""
import hashlib
import json
import sys
from contextlib import closing
from pathlib import Path

sys.path.insert(0, '../tools/workflow')
import d1  # noqa: E402
import scene  # noqa: E402
import storage  # noqa: E402

VOICES = {'mei': '83c19893c4974594839bd2d101b1fd66'}
LANGUAGES = ('en', 'yue', 'tl', 'hi', 'de', 'fr', 'es')
args = [a for a in sys.argv[1:]]
codes = []
if '--languages' in args:
    at = args.index('--languages')
    while at + 1 < len(args) and args[at + 1] in LANGUAGES:
        codes.append(args.pop(at + 1))
    if not codes:
        sys.exit('--languages needs one or more of: ' + ' '.join(LANGUAGES))
codes = tuple(codes) or LANGUAGES
place = args[args.index('--scene') + 1] if '--scene' in args else 'lane-20261220'
only = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or args[i - 1] != '--scene')]
if not only and '--all' not in args:
    sys.exit(__doc__)
released = storage.ROOT.resolve() == storage.MAIN.resolve()

rows = []
for path in sorted(Path('game/documentary/lines').glob('*.json')):
    for entry in json.loads(path.read_text(encoding='utf-8')):
        if only and entry['id'] not in only:
            continue
        spoken = [(str(i), line) for i, line in enumerate(entry.get('lines', []))]
        spoken += [(f'near{i}', line) for i, line in enumerate(entry.get('near', []))]
        if entry.get('read'):
            spoken.insert(0, ('read', entry['read']))
        for index, line in spoken:
            for code in codes:
                if not line.get(code):
                    continue
                name = f"{entry['id']}-{index}-{code}"
                clip = Path('public/narration') / (name + '.mp3')
                who = line.get('by', 'mei')
                detail = {'thing': entry['id'], 'title': entry['title'], 'line': index, 'speaker': who,
                          'expression': line.get('expression') or 'warm and curious', 'source': line.get('source'),
                          'file': path.name, 'clip': clip.as_posix(), 'provider': 'Fish Audio free model'}
                if who in VOICES:
                    detail['voice'] = VOICES[who]
                if clip.exists():
                    detail['sha256'] = hashlib.sha256(clip.read_bytes()).hexdigest()
                rows.append((clip, {'id': 'narration/' + name, 'scene': place, 'description': line[code], 'language': code,
                                    'parameters': detail, 'status': 'recorded' if clip.exists() else 'draft'}))

done = 0
for start in range(0, len(rows), 150):
    for attempt in range(4):
        try:
            with closing(storage.connect()) as db, db:
                for clip, row in rows[start:start + 150]:
                    if released and clip.exists():
                        row['asset'] = storage.asset(db, str(clip))
                    scene.record(db, 'audio', row)
            break
        except d1.Conflict:
            if attempt == 3:
                raise
    done += len(rows[start:start + 150])
    print(done, 'of', len(rows), flush=True)
print(sum(row['status'] == 'recorded' for _, row in rows), 'recorded,', sum(row['status'] == 'draft' for _, row in rows), 'draft')

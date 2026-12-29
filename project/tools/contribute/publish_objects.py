"""Publish object descriptions and narration from the scene DB for the game inspector."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys

import owner

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT.parent / 'tools' / 'workflow'))
import service  # noqa: E402


def documentary():
    # The shipped words are also available for lines that have no audio recording yet.
    for path in sorted((ROOT / 'game' / 'documentary' / 'lines').glob('*.json')):
        yield from json.loads(path.read_text(encoding='utf8'))


def add_words(entries, subject):
    key = subject['id']
    entry = entries.setdefault(key, {'languages': {}})
    entry['title'] = subject['title']
    # Match writtenNarrations in game/documentary. Never copy authoring fields or evidence.
    lines = [(line, None) for line in subject.get('lines', [])]
    lines.extend((line, 'On approach') for line in subject.get('near', []))
    if subject.get('read'):
        lines.append((subject['read'], 'On reading'))
    for language in ('en', 'yue', 'tl', 'hi', 'de', 'fr', 'es'):
        if not any(line.get(language) for line, _ in lines):
            continue
        words = []
        for line, trigger in lines:
            text = line.get(language) or line.get('en')
            if text:
                words.append({'text': text, **({'trigger': trigger} if trigger else {})})
        entry['languages'][language] = words


def catalogue(objects, audio, subjects=(), notes=None):
    entries = {}
    tails = Counter(key.rsplit('/', 1)[-1] for key, _ in objects)
    for key, description in objects:
        entry = {'object': key, 'description': description, 'languages': {}}
        entries[key] = entry
        leaf = key.rsplit('/', 1)[-1]
        if leaf != key and tails[leaf] == 1:
            entries[leaf] = entry

    seen = set()
    for language, text, raw in audio:
        detail = json.loads(raw or '{}')
        key, line = detail.get('thing'), str(detail.get('line', ''))
        if not key or not language or not text or (key, line, language) in seen:
            continue
        seen.add((key, line, language))
        entry = entries.setdefault(key, {'languages': {}})
        entry['title'] = detail.get('title')
        record = {'text': text}
        trigger = 'On approach' if line.startswith('near') else 'On reading' if line == 'read' else None
        if trigger:
            record['trigger'] = trigger
        rank = int(line) if line.isdigit() else int(line[4:]) if line.startswith('near') and line[4:].isdigit() else -1
        entry['languages'].setdefault(language, []).append((rank, record))

    for entry in {id(item): item for item in entries.values()}.values():
        for language, lines in entry['languages'].items():
            entry['languages'][language] = [line for _, line in sorted(lines, key=lambda item: item[0])]
    for subject in subjects:
        add_words(entries, subject)
    # These tags have no voice lines. A real description or new narration takes precedence.
    for key, (title, description) in (notes or {}).items():
        entry = entries.setdefault(key, {'languages': {}})
        if not entry.get('title'):
            entry['title'] = title
        if not entry.get('description') and not entry['languages'].get('en'):
            entry['description'] = description
    return entries


def read_catalogue(project):
    if not re.fullmatch(r'[A-Za-z0-9_-]+', project):
        raise ValueError('Invalid scene project name')
    objects = service.query(
        "SELECT o.id,o.description FROM objects o JOIN scenes s ON s.id=o.scene WHERE s.project='" + project + "'"
    )[0]['rows']
    audio = service.query(
        "SELECT a.language,a.description,a.parameters FROM audio a JOIN scenes s ON s.id=a.scene "
        "WHERE a.id LIKE 'narration/%' AND s.project='" + project + "' ORDER BY a.rowid DESC"
    )[0]['rows']
    if project != 'walled_city_sim':
        return catalogue(objects, audio)
    notes = json.loads(Path(__file__).with_name('inspector_notes.json').read_text(encoding='utf8'))
    return catalogue(objects, audio, documentary(), notes)


def encode(entries):
    # Use the same compact UTF-8 on disk and on the wire. The Worker accepts up to 8 MiB.
    data = json.dumps(entries, ensure_ascii=False, separators=(',', ':')).encode('utf8')
    if len(data) > 8 * 2 ** 20:
        raise ValueError('The object catalogue exceeds the 8 MiB upload limit')
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', default='walled_city_sim')
    output = parser.add_mutually_exclusive_group()
    output.add_argument('--dry', action='store_true', help='Read and count records without publishing')
    output.add_argument('--out', type=Path, help='Write the public catalogue to a local file')
    args = parser.parse_args()
    entries = read_catalogue(args.project)
    if not entries:
        sys.exit('No public object metadata found for that project')
    data = encode(entries)
    if args.out:
        args.out.write_bytes(data)
    print({'objects': len(entries), 'bytes': len(data)} if args.dry or args.out
          else owner.call('PUT', 'object-catalogue', data))

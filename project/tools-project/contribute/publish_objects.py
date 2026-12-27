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


def catalogue(objects, audio):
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
    return catalogue(objects, audio)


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
    if args.out:
        args.out.write_text(json.dumps(entries, ensure_ascii=True), encoding='ascii')
    print({'objects': len(entries)} if args.dry or args.out else owner.call('PUT', 'object-catalogue', entries))

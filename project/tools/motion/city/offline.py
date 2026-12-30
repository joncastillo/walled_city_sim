"""Generate missing city motion takes on this computer, with no queue or network."""
import argparse
import hashlib
import json
from pathlib import Path
from time import perf_counter

from checked import bake, load, pairs, require, sweep, verified
from audit import review


def key(name, spec, kind):
    payload = json.dumps([kind, 'on-this-pc', name, spec], sort_keys=True)
    return hashlib.sha256(payload.encode('utf8')).hexdigest()


def save(path, data):
    temp = path.with_suffix('.tmp')
    temp.write_text(json.dumps(data, allow_nan=False, separators=(',', ':')) + '\n', encoding='utf8')
    temp.replace(path)


def generate(folder, name, spec, model, body):
    start = perf_counter()
    take = {}

    def keep(row, clip):
        take.update(row, name=name, clip=clip, local=True)

    result = sweep.refine(3, lambda i: sweep.evaluate(model, body, spec, name, i), keep)
    source = key(name, spec, 'take')
    check = dict(name=name, source=source, local=True, trials=result['trials'],
                 total=take['total'], table=bake.bake(take['clip'], take['spec']))
    table = verified(spec, name, take, check)
    check['elapsedSeconds'] = round(perf_counter() - start, 3)
    # Only a complete pair can be reused after interruption. Publish the check last.
    save(folder / (source + '.json'), take)
    save(folder / (key(name, spec, 'check') + '.json'), check)
    print(name, check['trials'], 'trials,', check['elapsedSeconds'], 'seconds', flush=True)
    return table


def finish(requests, folder, existing, start, cues=None):
    folder.mkdir(parents=True, exist_ok=True)
    if existing is not None:
        require(existing.is_dir() and folder.resolve() != existing.resolve(), existing, 'use a separate download folder')
    downloaded = pairs(existing, requests) if existing is not None else {}
    missing = requests.keys() - downloaded.keys()
    local = pairs(folder, requests, missing)
    if missing - local.keys():
        model, body = start()
        for name, spec in requests.items():
            if name in missing and name not in local:
                local[name] = generate(folder, name, spec, model, body)
    if cues is not None:
        from footwork import guides
        fitted = guides(requests, downloaded | local, cues)
        save(folder / 'guides.json', fitted)
        walks = [row['check'] for row in fitted.values() if 'walk' in row]
        print(len(walks), 'walks,', sum(bool(row['review']) for row in walks), 'flagged,', len(fitted) - len(walks), 'upper body')
    print(len(downloaded), 'downloaded,', len(local), 'local. Scene review required.')
    return {name: dict(review(requests[name], table), source='pc' if name in local else 'fleet')
            for name, table in (downloaded | local).items()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('requests', 'model', 'skeleton', 'folder'):
        parser.add_argument(arg, type=Path)
    parser.add_argument('--existing', type=Path, help='Owner downloads to verify and skip')
    parser.add_argument('--threads', type=int, default=4)
    parser.add_argument('--cues', type=Path, help='Local cues from prepare.mjs for 30 fps motion guides')
    args = parser.parse_args()

    def start():
        from generate import open_model, skeleton
        return open_model(args.model, args.threads), skeleton(args.skeleton)

    cues = load(args.cues) if args.cues else None
    checked = finish(load(args.requests), args.folder, args.existing, start, cues)
    save(args.folder / 'review.json', dict(checked=checked, pending=[]))


if __name__ == '__main__':
    main()

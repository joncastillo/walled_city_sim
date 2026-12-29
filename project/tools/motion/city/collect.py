"""Fetch finished pairs from a saved list of requests. Read-only access to the queue."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

from checked import HERE, load, require, verified

sys.path.insert(0, str(HERE.parents[1] / 'contribute'))
from owner import call


def receipts(path):
    script = HERE / 'receipts.mjs'
    raw = subprocess.check_output(['node', str(script), str(path)], encoding='utf8')
    return json.loads(raw)


def read(folder, key):
    require(re.fullmatch('[a-f0-9]{64}', key), 'job', 'invalid result ID')
    path = folder / (key + '.json')
    require(not path.is_symlink(), path.name, 'invalid result file')
    if path.is_file():
        return load(path)
    try:
        return call('GET', 'compute/jobs?result=' + key)
    except SystemExit as error:
        if str(error).startswith('404:') and 'No saved take' in str(error):
            return None
        raise


def collect(folder, requests, jobs):
    count = 0
    for job in jobs:
        name = job['name']
        # The bake is published last. A motion on its own may be superseded.
        check = read(folder, job['bake'])
        if check is None:
            continue
        require(check.get('source') == job['motion'], name, 'different source')
        take = read(folder, job['motion'])
        require(take is not None, name, 'missing paired take')
        verified(requests[name], name, take, check)
        for key, data in [('motion', take), ('bake', check)]:
            target = folder / (job[key] + '.json')
            if not target.exists():
                tmp = target.with_suffix('.part')
                with tmp.open('x', encoding='utf8') as out:
                    json.dump(data, out, separators=(',', ':'), allow_nan=False)
                    out.write('\n')
                tmp.replace(target)
        count += 1
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('requests', type=Path)
    parser.add_argument('folder', type=Path)
    args = parser.parse_args()
    args.folder.mkdir(parents=True, exist_ok=True)
    jobs = receipts(args.requests)
    count = collect(args.folder, load(args.requests), jobs)
    print(count, 'paired takes,', len(jobs) - count, 'waiting or missing')


if __name__ == '__main__':
    main()

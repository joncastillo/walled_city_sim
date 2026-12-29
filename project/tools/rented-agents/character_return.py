"""Export a candidate and its private comparisons, outside the fleet's Git merge path."""
import argparse
import io
import json
import subprocess
from pathlib import Path
from zipfile import ZipFile

from character_task import REMOTE, allowed, git, read_packet

VIEWS = ('guide', 'front', 'profile', 'three_quarter', 'scene', 'clearance', 'motion')
# The fleet collector uses find -size -5M, rounded up to a whole MiB.
MAX_BYTES = 4 * 1024 * 1024


def export(work, remote, token, views, destination):
    task, portrait = read_packet(remote / (token + '.zip'), token)
    if work.resolve() != (remote / token / 'work').resolve():
        raise ValueError('Use the detached checkout for this task')
    if git(work, 'branch', '--show-current') or git(work, 'status', '--porcelain'):
        raise ValueError('Commit the fit in the detached checkout first')
    base = task['base']
    if task['files'] != allowed(work, base, task['person']):
        raise ValueError('Wrong file list')
    subprocess.run(['git', 'merge-base', '--is-ancestor', base, 'HEAD'], cwd=work, check=True)
    diff = ['git', 'diff', '--no-renames', '--no-ext-diff', '--no-textconv']
    changes = subprocess.check_output([*diff, '--name-status', base, 'HEAD'], cwd=work, text=True).splitlines()
    if not changes or not set(changes) <= {'M\t' + path for path in task['files']}:
        raise ValueError('Only modify files belonging to this character')
    for change in changes:
        path = work / change[2:]
        if path.is_symlink() or not path.is_file():
            raise ValueError('Expected a regular character file')
    patch = subprocess.check_output([*diff, '--binary', base, 'HEAD'], cwd=work)
    sheets = {name + '.jpg': (views / (name + '.jpg')).read_bytes() for name in VIEWS}
    if len(set(sheets.values())) != len(VIEWS) or any(
        not data.startswith(b'\xff\xd8\xff') or data == portrait for data in sheets.values()
    ):
        raise ValueError('Supply seven distinct JPEG comparisons')
    checks = (views / 'checks.txt').read_text(encoding='utf-8').strip()
    if not checks:
        raise ValueError('Supply the test results and remaining defects')
    report = dict(person=task['person'], base=base, choice=task['approved_fictional'], packet=token)
    result = io.BytesIO()
    with ZipFile(result, 'w') as archive:
        archive.writestr('revision.json', json.dumps(report, indent=2))
        archive.writestr('candidate.patch', patch)
        archive.writestr('checks.txt', checks)
        for name, data in sheets.items():
            archive.writestr(name, data)
    if result.tell() > MAX_BYTES:
        raise ValueError('Reduce the comparison sheets to fit the 4 MiB collection limit')
    destination.mkdir(parents=True, exist_ok=True)
    # Keep the images inside the archive. Public progress picks up loose screenshots.
    target = destination / (token + '.zip')
    with target.open('xb') as output:
        output.write(result.getvalue())
    return target


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('token')
    parser.add_argument('views', type=Path)
    args = parser.parse_args()
    out = Path('/workspace/fable/out/shots/portraits')
    print('For local review', export(Path.cwd(), Path(REMOTE), args.token, args.views, out))

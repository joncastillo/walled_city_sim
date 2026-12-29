"""Prepare one private portrait task, or open it in a detached checkout on a worker.

Preparation never starts a worker, updates a queue or contacts a service.
Only the owner needs Pillow. See project/docs/textures/faces.md.
"""
import argparse
import hashlib
import io
import json
import re
import subprocess
from pathlib import Path
from zipfile import BadZipFile, ZipFile

REPO = Path(__file__).resolve().parents[3]
FACES = 'project/components/characters/faces'
PACKETS = Path('.local/character-tasks')
REMOTE = '/workspace/fable/portraits'
TEMPLATE = 'characters-template.md'
PREFIX = 'note/portrait-'
LOCAL = {'mei', 'tobacco-child', 'keung', 'noodle-maker', 'noodle-child', 'noodle-toddler'}


def git(root, *args):
    return subprocess.check_output(['git', *args], cwd=root, text=True, encoding='utf-8').strip()


def allowed(repo, base, person):
    if not re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*', person) or person in LOCAL:
        raise ValueError('Choose one eligible fictional cast ID')
    if person.startswith(('fable-', 'kwong-wing-', 'noodle-')):
        raise ValueError('This character stays with its owner')
    paths = [f'{FACES}/face-{person}.{ext}' for ext in ('bin', 'webp')]
    extra = [f'{FACES}/shade-{person}.bin', f'{FACES}/face-{person}-n.webp']
    found = set(git(repo, 'ls-tree', '--name-only', base, '--', *paths, *extra).splitlines())
    if not set(paths) <= found:
        raise ValueError('Assign a dedicated head and colour map locally first')
    return sorted(found)


def packet_id(data):
    return hashlib.sha256(data).hexdigest()


def batch(person, token):
    key = PREFIX + person
    folder = PACKETS / token
    return dict(model='sonnet', template=TEMPLATE, keys=[key], titles={key: 'a character fitting'},
                lines=[token], files=[[(folder / 'portrait.zip').as_posix(), f'{REMOTE}/{token}.zip']])


def prepare(repo, args):
    from PIL import Image, ImageOps
    import sys
    sys.path.insert(0, str(REPO / "tools/workflow"))
    from character_profile import profile
    traits = profile(json.loads(args.profile.read_text(encoding="utf-8")))

    base = git(repo, 'rev-parse', 'HEAD')
    paths = allowed(repo, base, args.person)
    if not re.fullmatch(r'(?:h3|krea)-[A-Za-z0-9-]+', args.choice):
        raise ValueError('Name the selected local picture, for example h3-A-3')
    if args.age < 1 or args.minutes < 1 or not all(t.strip() for t in (args.keep, args.fix)):
        raise ValueError('Supply the age, time limit, traits and first defect')
    task = dict(person=args.person, profile=traits, base=base, files=paths, approved_fictional=args.choice,
                age=args.age, keep=args.keep, fix=args.fix, minutes=args.minutes)
    # Decode pixels only. Generated PNGs can contain prompts, graph inputs and paths.
    with Image.open(args.approved_fictional) as image:
        if getattr(image, 'n_frames', 1) != 1:
            raise ValueError('Select one still portrait')
        rgb = ImageOps.exif_transpose(image).convert('RGB')
        photo = io.BytesIO()
        Image.frombytes('RGB', rgb.size, rgb.tobytes()).save(photo, 'PNG')
    stream = io.BytesIO()
    with ZipFile(stream, 'w') as archive:
        archive.writestr('portrait.png', photo.getvalue())
        archive.writestr('task.json', json.dumps(task, indent=2))
    data = stream.getvalue()
    token = packet_id(data)
    folder = repo / 'project' / PACKETS / token
    folder.mkdir(parents=True, exist_ok=True)
    (folder / 'portrait.zip').write_bytes(data)
    draft = folder / 'batch.json'
    draft.write_text(json.dumps(batch(args.person, token), indent=2) + '\n', encoding='ascii')
    return draft


def read_packet(path, token):
    if not re.fullmatch('[0-9a-f]{64}', token):
        raise ValueError('Missing portrait task ID')
    data = path.read_bytes()
    if packet_id(data) != token:
        raise ValueError('Portrait task changed in transit')
    with ZipFile(io.BytesIO(data)) as archive:
        if sorted(archive.namelist()) != ['portrait.png', 'task.json']:
            raise ValueError('Expected one portrait and one task')
        task = json.loads(archive.read('task.json'))
        if not task.get('approved_fictional') or not re.fullmatch('[0-9a-f]{40}', task['base']):
            raise ValueError('Missing design choice or base revision')
        return task, archive.read('portrait.png')


def check_batch(repo, job):
    """A stopped or legacy task must not send a portrait to another worker."""
    if job.get('template') != TEMPLATE and not any(key.startswith(PREFIX) for key in job['keys']):
        return
    token, = job['lines']
    if not re.fullmatch('[0-9a-f]{64}', token):
        raise ValueError('Prepare this character again on the owner PC')
    file = repo / 'project' / PACKETS / token / 'portrait.zip'
    task, _ = read_packet(file, token)
    if batch(task['person'], token) != job or task['files'] != allowed(repo, task['base'], task['person']):
        raise ValueError('Character task changed after preparation')


def open_task(repo, remote, token):
    task, portrait = read_packet(remote / (token + '.zip'), token)
    base = task['base']
    if task['files'] != allowed(repo, base, task['person']):
        raise ValueError('Check the assigned paths with the owner')
    folder = remote / token
    if folder.exists():
        raise ValueError('This attempt is already open. Return it or request a new task')
    folder.mkdir()
    (folder / 'portrait.png').write_bytes(portrait)
    (folder / 'task.json').write_text(json.dumps(task, indent=2), encoding='ascii')
    work = folder / 'work'
    git(repo, 'worktree', 'add', '--detach', str(work), base)
    if (repo / 'node_modules').is_dir():
        (folder / 'node_modules').symlink_to(repo / 'node_modules', target_is_directory=True)
    return work


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    local = commands.add_parser('prepare', help='Make a local draft from one approved fictional H3 or Krea portrait')
    local.add_argument('person')
    local.add_argument('--approved-fictional', type=Path, required=True, metavar='PORTRAIT')
    local.add_argument('--choice', required=True, help='Source ID such as h3-A-3')
    local.add_argument('--profile', type=Path, required=True, help='Approved fictional character profile JSON')
    local.add_argument('--age', type=int, required=True)
    local.add_argument('--keep', required=True, help='Distinctive features and hairstyle')
    local.add_argument('--fix', required=True, help='First defect to fix')
    local.add_argument('--minutes', type=int, required=True)
    commands.add_parser('open', help='Worker only. Check the packet and isolate the fit').add_argument('token')
    args = parser.parse_args()
    try:
        if args.action == 'prepare':
            print('Local draft only', prepare(REPO, args))
        else:
            print('Work only in', open_task(REPO, Path(REMOTE), args.token))
    except (ValueError, OSError, BadZipFile, subprocess.CalledProcessError) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()

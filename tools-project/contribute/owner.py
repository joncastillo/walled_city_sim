"""Owner commands for the contributor service. See docs-project/contributors.md.

    python tools-project/contribute/owner.py task "Title" --brief "What to do" [--needs claude|codex] [--previous URL]
    python tools-project/contribute/owner.py pending
    python tools-project/contribute/owner.py get FILE            save a photo or a patch under .local/contribute/
    python tools-project/contribute/owner.py accept ID [--completed URL]
    python tools-project/contribute/owner.py reject ID
    python tools-project/contribute/owner.py gift "Name" DOLLARS [--note TEXT]
    python tools-project/contribute/owner.py hide MESSAGE_ID
    python tools-project/contribute/owner.py block "Name"        or: unblock "Name"

The key comes from CONTRIBUTE_ADMIN_KEY, or from .local/contribute-admin-key.txt in the main checkout.
"""
import argparse, json, os, subprocess, sys, urllib.error, urllib.request
from pathlib import Path

SITE = os.environ.get('CONTRIBUTE_URL', 'https://kowloon.joncastillo.dev').rstrip('/')


def key():
    found = os.environ.get('CONTRIBUTE_ADMIN_KEY')
    if found:
        return found
    shared = subprocess.run(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'], capture_output=True, text=True).stdout.strip()
    for folder in (Path.cwd(), Path(shared).parent):
        saved = folder / '.local' / 'contribute-admin-key.txt'
        if saved.exists():
            return saved.read_text().strip()
    sys.exit('Set CONTRIBUTE_ADMIN_KEY or save the key in .local/contribute-admin-key.txt')


def call(method, path, body=None, raw=False):
    headers = {'authorization': 'Bearer ' + key(), 'user-agent': 'kowloon-owner/1'}
    data = None
    if body is not None:
        data, headers['content-type'] = json.dumps(body).encode(), 'application/json'
    try:
        with urllib.request.urlopen(urllib.request.Request(SITE + '/api/contribute/' + path, data, headers, method=method), timeout=120) as found:
            return found.read() if raw else json.load(found)
    except urllib.error.HTTPError as error:
        sys.exit('%s: %s' % (error.code, error.read().decode(errors='replace')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', choices=['task', 'pending', 'get', 'accept', 'reject', 'gift', 'hide', 'block', 'unblock'])
    parser.add_argument('words', nargs='*')
    for flag in ('brief', 'brief-file', 'needs', 'previous', 'completed', 'note'):
        parser.add_argument('--' + flag)
    args = parser.parse_args()
    first = args.words[0] if args.words else ''
    if args.command != 'pending' and not first:
        parser.error('This command needs a value. See the examples above.')
    if args.command == 'task':
        brief = Path(args.brief_file).read_text(encoding='utf-8') if args.brief_file else args.brief
        print(call('POST', 'tasks', {'title': first, 'brief': brief, 'needs': args.needs, 'previous': args.previous}))
    elif args.command == 'pending':
        for row in call('GET', 'pending'):
            shown = {name: value for name, value in row.items() if (value not in (None, '', 0) or name in 'xyz' and value == 0) and name != 'contributor'}
            print(json.dumps(shown, indent=1, ensure_ascii=True), '\n')
    elif args.command == 'get':
        folder = Path('.local/contribute')
        folder.mkdir(parents=True, exist_ok=True)
        (folder / Path(first).name).write_bytes(call('GET', 'file/' + first, raw=True))
        print('Saved', folder / Path(first).name)
    elif args.command in ('accept', 'reject'):
        print(call('POST', 'review', {'id': first, 'accept': args.command == 'accept', 'completed': args.completed}))
    elif args.command == 'gift':
        print(call('POST', 'gifts', {'name': first, 'cents': round(float(args.words[1]) * 100), 'note': args.note}))
    elif args.command == 'hide':
        print(call('POST', 'moderate', {'message': first}))
    else:
        print(call('POST', 'moderate', {'name': first, 'unblock': args.command == 'unblock'}))

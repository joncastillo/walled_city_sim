"""Owner commands for the contributor service. See docs/contributors.md.

    python tools/contribute/owner.py task "Title" --brief "What to do" [--needs claude|codex] [--model MODEL] [--previous URL]
                                                  [--kind rendering|characters|motion|validation|narration|reports|reviews|map|list|other]
                                                  [--cores N] [--ram GiB] [--vram GiB] [--disk GiB] [--programs blender,node]
    python tools/contribute/owner.py tasks               how many tasks are in each state, and the open ones
    python tools/contribute/owner.py motion [ROUTE.json]   queue walking routes and checks, once per input
    python tools/contribute/owner.py cpu                 show spare capacity and CPU jobs
    python tools/contribute/owner.py cpu-result JOB_ID   save one private result for review
    python tools/contribute/owner.py pending
    python tools/contribute/owner.py feedback            visitor reports that wait for you, and what agents decided on the others
    python tools/contribute/owner.py memories            what former residents told; saves the recordings under .local/memories/
    python tools/contribute/owner.py memory-remove ID    remove one memory and its recording for good
    python tools/contribute/owner.py pictures            contributors' own pictures that wait for you; look at one with get FILE
    python tools/contribute/owner.py picture USERNAME yes     or no: show that picture to everyone, or refuse it
    python tools/contribute/owner.py apply ID            commit a pending patch on its own branch, under your name
    python tools/contribute/owner.py daily [YYYY-MM-DD]  tokens each contributor sent on one UTC day
    python tools/contribute/owner.py get FILE            save a photo or a patch under .local/contribute/
    python tools/contribute/owner.py accept ID [--completed URL]
    python tools/contribute/owner.py evidence ID IMAGE  attach a result screenshot to one attempt
    python tools/contribute/owner.py reject ID
                                                  review.py does both by itself for work that is words only, with its reasons
    python tools/contribute/owner.py gift "Name" DOLLARS [--note TEXT]
    python tools/contribute/owner.py hide MESSAGE_ID
    python tools/contribute/owner.py block "Name"        or: unblock "Name"
    python tools/contribute/owner.py working N --source NAME [--doing "TEXT"] [--done]
                                                  say that NAME runs N agents now; repeat every 3 to 4 minutes, 0 clears it.
                                                  --doing says what it is working on, --done that this is finished

The key comes from CONTRIBUTE_ADMIN_KEY, or from .local/contribute-admin-key.txt in the main checkout.
"""
import argparse, json, os, subprocess, sys, urllib.error, urllib.request, uuid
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


def call(method, path, body=None, raw=False, content_type='application/json'):
    headers = {'authorization': 'Bearer ' + key(), 'user-agent': 'kowloon-owner/1'}
    data = None
    if body is not None:
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        headers['content-type'] = content_type
    try:
        with urllib.request.urlopen(urllib.request.Request(SITE + '/api/contribute/' + path, data, headers, method=method), timeout=120) as found:
            return found.read() if raw else json.load(found)
    except urllib.error.HTTPError as error:
        sys.exit('%s: %s' % (error.code, error.read().decode(errors='replace')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', choices=['task', 'tasks', 'motion', 'cpu', 'cpu-result', 'feedback', 'memories', 'memory-remove', 'pictures', 'picture', 'pending', 'apply', 'daily', 'get', 'evidence', 'accept', 'reject', 'gift', 'hide', 'block', 'unblock', 'working'])
    parser.add_argument('words', nargs='*')
    for flag in ('brief', 'brief-file', 'needs', 'kind', 'model', 'priority', 'previous', 'completed', 'note', 'cores', 'ram', 'vram', 'disk', 'programs', 'source', 'doing', 'object'):
        parser.add_argument('--' + flag)
    parser.add_argument('--done', action='store_true')
    args = parser.parse_args()
    first = args.words[0] if args.words else ''
    if args.command not in ('pending', 'daily', 'tasks', 'pictures', 'feedback', 'memories', 'motion', 'cpu') and not first:
        parser.error('This command needs a value. See the examples above.')
    if args.command == 'motion':
        # Only route data is submitted. The SOMA model never goes to the public site.
        from motion_routes import walks
        for name, spec in walks(first).items():
            saved = call('POST', 'compute/jobs', {'name': name, 'spec': spec})
            print(name, 'CPU only', 'queued' if saved['added'] else 'already registered', saved['motion'])
    elif args.command == 'memories':
        folder = Path(__file__).resolve().parents[3] / '.local' / 'memories'
        folder.mkdir(parents=True, exist_ok=True)
        found = call('GET', 'memories')['memories']
        # Other languages than English need UTF-8, whatever the terminal uses.
        sys.stdout.reconfigure(encoding='utf-8')
        for row in found:
            print('\n%s  %s  %s' % (row['id'], row['at'][:16], 'may be quoted' if row['quote'] else 'do not quote'))
            for name in ('place', 'period', 'name', 'contact', 'text'):
                if row[name]:
                    print('  %-8s %s' % (name, row[name]))
            if row['sound']:
                target = folder / row['sound'].split('/')[-1]
                if not target.exists():
                    target.write_bytes(call('GET', 'memories/sound?id=' + row['id'], raw=True))
                print('  sound    %s' % target)
        # A memory that its sender removed also goes from this computer. The list holds the latest 200 at most.
        kept = {row['sound'].split('/')[-1] for row in found if row['sound']}
        for old in folder.glob('*-*-*-*-*.*') if len(found) < 200 else ():
            if old.name not in kept:
                old.unlink()
                print('  removed by its sender: %s' % old.name)
        print('\n%s memories' % len(found))
    elif args.command == 'memory-remove':
        print(call('DELETE', 'memories?id=' + first))
    elif args.command == 'cpu':
        report = call('GET', 'compute/jobs')
        for row in report['machines']:
            hardware = row['hardware']
            print('%s  %s  %s  %s of %s cores busy, %s offered, %s GiB spare RAM, %s GiB free VRAM' % (
                row['helper'], row['seen'], row['status'], hardware['used'], hardware['quota'],
                hardware['cores'], hardware['free'], hardware.get('vramFree', '?')))
        for task in report['tasks']:
            need = task['requires']
            progress = ('best %s, %s/%s without a gain' % (task['best'], task['misses'], task['patience'])
                        if task['recipe'] == 'soma-walk' else 'from ' + task['parent'][:10])
            print('%s  %s  %s  %s  %s  CPU only, %s cores / %s GiB RAM / %s GiB VRAM / %s GiB disk  %s tries, %s' % (
                task['id'], task['kind'], task['recipe'], task['name'], task['state'], need['cores'], need['ram'],
                need['vram'], need['disk'], task['attempts'], progress))
    elif args.command == 'cpu-result':
        if len(first) != 64 or any(c not in '0123456789abcdef' for c in first):
            parser.error('Use cpu-result with the full job ID.')
        data = call('GET', 'compute/jobs?result=' + first)
        folder = Path(__file__).resolve().parents[3] / '.local' / 'motion-results'
        folder.mkdir(parents=True, exist_ok=True)
        target = folder / (first + '.json')
        target.write_text(json.dumps(data, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8')
        print('For review:', target)
    elif args.command == 'evidence':
        if len(args.words) != 2 or not all(c in '0123456789abcdef-' for c in first):
            parser.error('Use evidence ID IMAGE with the full contribution ID.')
        image = Path(args.words[1])
        if not image.is_file() or image.stat().st_size > 8 * 2 ** 20:
            parser.error('Choose an existing image up to 8 MB.')
        marker = uuid.uuid4().hex
        prefix = ('--%s\r\nContent-Disposition: form-data; name="id"\r\n\r\n%s\r\n'
                  '--%s\r\nContent-Disposition: form-data; name="image"; filename="result"\r\n'
                  'Content-Type: application/octet-stream\r\n\r\n') % (marker, first, marker)
        body = prefix.encode() + image.read_bytes() + ('\r\n--%s--\r\n' % marker).encode()
        print(call('POST', 'evidence', body, content_type='multipart/form-data; boundary=' + marker))
    elif args.command == 'task':
        brief = Path(args.brief_file).read_text(encoding='utf-8') if args.brief_file else args.brief
        # The least a contributor's computer must have, so the queue never hands the task to one that cannot do it.
        requires = {'cores': args.cores, 'ram': args.ram, 'vram': args.vram, 'disk': args.disk,
                    'programs': [p.strip() for p in (args.programs or '').split(',') if p.strip()]}
        print(call('POST', 'tasks', {'title': first, 'brief': brief, 'needs': args.needs, 'kind': args.kind, 'model': args.model, 'priority': args.priority, 'previous': args.previous, 'object': args.object, 'requires': requires}))
    elif args.command == 'tasks':
        found = call('GET', 'tasks')
        print('Tasks by state:', ', '.join('%s %s' % (count, state) for state, count in sorted(found['states'].items())) or 'none')
        for row in found['open']:
            needs = row['requires']
            if isinstance(needs, str):
                needs = json.loads(needs)
            print('  %s  %-8s %-17s %-10s p%s %s CPU / %s GiB RAM / %s GiB VRAM / %s GiB disk  %s' % (
                row['id'][:8], row['needs'], row.get('model') or 'any model', row.get('kind') or 'other',
                row.get('priority') or 0, needs.get('cores', '?'), needs.get('ram', '?'),
                needs.get('vram', '?'), needs.get('disk', '?'), row['title']))
    elif args.command == 'feedback':
        found = call('GET', 'feedback')
        line = lambda row: '  %s  %-8s %-6s %s%s: %s' % (row['id'][:8], row['triage'] or 'no check', row['category'] or '-', row['place'], ' (%s)' % row['target'] if row['target'] else '', row['text'][:160])
        print('Reports that wait for you (accept ID or reject ID):')
        for row in found['waiting']:
            print(line(row))
            if row['triage_note']:
                print('            agent: ' + row['triage_note'][:300].replace('\n', ' '))
        if not found['waiting']:
            print('  None.')
        print('Agents are still checking %s. Decided by agents lately:' % found['checking'])
        for row in found['decided']:
            print(line(row))
    elif args.command == 'pictures':
        rows = call('GET', 'avatars')
        for row in rows:
            print('  %-22s %-26s %s' % (row['name'], row['nick'] or '', row['avatar_new']))
        if not rows:
            print('  No picture waits.')
    elif args.command == 'picture':
        if len(args.words) < 2 or args.words[1] not in ('yes', 'no'):
            parser.error('Say yes or no after the username.')
        print(call('POST', 'avatars', {'name': first, 'accept': args.words[1] == 'yes'}))
    elif args.command == 'pending':
        for row in call('GET', 'pending'):
            shown = {name: value for name, value in row.items() if (value not in (None, '', 0) or name in 'xyz' and value == 0) and name != 'contributor'}
            print(json.dumps(shown, indent=1, ensure_ascii=True), '\n')
    elif args.command == 'daily':
        found = call('GET', 'daily' + ('?day=' + first if first else ''))
        print('Tokens sent on %s (UTC)' % found['day'])
        for row in found['rows']:
            print('  %-30s %14s sent %14s accepted   US$%.2f   %s tasks' % (row['name'], format(row['tokens'], ','), format(row['accepted'], ','), row['usd'], row['tasks']))
        if not found['rows']:
            print('  Nothing.')
    elif args.command == 'apply':
        rows = [row for row in call('GET', 'pending') if row['id'].startswith(first) and row.get('patch')]
        if len(rows) != 1:
            sys.exit('No single pending patch has that ID.')
        row, git = rows[0], lambda *words, **more: subprocess.run(['git', *words], capture_output=True, **more)
        if git('status', '--porcelain').stdout.strip():
            sys.exit('Commit or set aside your own changes first.')
        # The patch was made on this commit. Without it here, the newest main is the next best place.
        start = row.get('base') or ''
        if not start or git('cat-file', '-e', start + '^{commit}').returncode:
            git('fetch', '--quiet', 'origin', 'main')
            start = start if start and not git('cat-file', '-e', start + '^{commit}').returncode else 'origin/main'
        name = '-'.join(''.join(letter if letter.isalnum() else ' ' for letter in row['name'].lower()).split())
        branch = 'contrib/%s-%s' % (name, (row.get('task') or row['id'])[:8])
        made = git('switch', '-c', branch, start)
        if made.returncode:
            sys.exit(made.stderr.decode(errors='replace'))
        done = git('apply', '--index', '--3way', '--whitespace=nowarn', '-', input=call('GET', 'file/' + row['patch'], raw=True))
        if done.returncode:
            sys.exit('The patch did not apply cleanly on %s:\n%s' % (start, done.stderr.decode(errors='replace')))
        message = '%s\n\nFrom contributor %s with %s, %s tokens. Contribution %s.' % (row.get('title') or 'Contributed work', row['name'], row.get('model'), format(row['tokens'], ','), row['id'])
        print(git('commit', '-m', message).stdout.decode(errors='replace'))
        print('The work is on branch %s. Check it, merge it, then run: owner.py accept %s' % (branch, row['id']))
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
    elif args.command == 'working':
        # The game shows the total as "N AI agents are hard at work", and what each source says it is doing, with the time.
        # The count lapses after five minutes. The words stay listed for a day.
        print(call('POST', 'working', {'source': args.source or 'owner', 'agents': int(first), 'doing': args.doing, 'done': args.done}))
    else:
        print(call('POST', 'moderate', {'name': first, 'unblock': args.command == 'unblock'}))

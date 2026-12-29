"""Debug reports from the game's "Send debug info" button. See docs/debug-reports.md.

    python tools/debug-reports.py collect    move new reports from the game's server into the scene database
    python tools/debug-reports.py list       the newest reports in the scene database
    python tools/debug-reports.py show ID    one report as readable text

A phone cannot reach the scene database, so the game's server holds each report until collect fetches it.
collect needs the TX2's key for that server: give --key-file, or keep it in .local/backup-key.txt.
The scene database login comes from the environment, as for the other scene tools. Works with Python 3.6.
"""
import argparse
import hashlib
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root.parent / 'tools/workflow'))
import service  # noqa: E402

INBOX = (os.environ.get('DEBUG_REPORT_URL') or 'https://kowloon.joncastillo.dev/api/debug-report').rstrip('/')
# The report itself goes to the file store. The row holds only what a list needs.
TABLE = '''CREATE TABLE IF NOT EXISTS debug_reports (id TEXT PRIMARY KEY, received TEXT NOT NULL, device TEXT NOT NULL,
build TEXT NOT NULL, stopped_at TEXT NOT NULL, file TEXT NOT NULL, bytes INTEGER NOT NULL)'''


def text(value):
    # The database takes one script without separate values, so text is written in a form that cannot end early.
    return "CAST(X'" + str(value).encode().hex() + "' AS TEXT)"


def inbox(key, method, name=''):
    headers = {'authorization': 'Bearer ' + key, 'user-agent': 'kowloon-debug-reports/1'}
    request = urllib.request.Request(INBOX + name, None, headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=60) as found:
            return found.read()
    except urllib.error.HTTPError as error:
        raise SystemExit('%s %s: %s %s' % (method, name or 'list', error.code, error.read().decode(errors='replace')[:200]))


def stopped_visit(report):
    """The visit a report is about: the last one if the phone or browser stopped it, else the one that sent it."""
    current = report.get('visit') or {}
    if (current.get('device') or {}).get('graphicsLoss'):
        return current, 'graphics interrupted at: '
    earlier = report.get('earlier') or []
    if earlier and not earlier[0].get('closed') and (earlier[0].get('steps') or [{}])[-1].get('step') != 'page hidden':
        return earlier[0], 'last visit stopped at: '
    return report.get('visit') or {}, 'sent at: '


def summary(report):
    visit, lead = stopped_visit(report)
    device = visit.get('device') or {}
    steps = visit.get('steps') or [{}]
    loss = device.get('graphicsLoss') or {}
    stage = loss.get('stage') if isinstance(loss, dict) else None
    words = [device.get('platform'), device.get('renderer'), device.get('card'), device.get('screen'), 'graphics ' + str(device.get('graphics')),
             'lighter' if device.get('lighterGraphics') else None]
    return ', '.join(str(word) for word in words if word), str(device.get('build') or ''), lead + str(stage or steps[-1].get('step') or 'unknown')


def collect(key):
    service.query(TABLE)
    waiting = json.loads(inbox(key, 'GET').decode())['reports']
    for item in waiting:
        name = item['name']
        data = inbox(key, 'GET', '/' + name)
        digest = hashlib.sha256(data).hexdigest()
        service.request(service.file_path(digest), data, 'PUT')
        device, build, stopped = summary(json.loads(data.decode()))
        stamp, ident = name[:-5].rsplit('-', 1)
        received = '%s:%s:%sZ' % (stamp[:13], stamp[13:15], stamp[15:17])
        service.query('INSERT OR IGNORE INTO debug_reports (id, received, device, build, stopped_at, file, bytes) VALUES (%s)' % ', '.join(
            [text(ident), text(received), text(device), text(build), text(stopped), text(digest), str(len(data))]))
        # Removed from the server only once the scene database has it.
        inbox(key, 'DELETE', '/' + name)
        print(ident, received, device, '|', stopped)
    print('%s new reports collected' % len(waiting))


def listed(limit):
    service.query(TABLE)
    rows = service.query('SELECT id, received, device, stopped_at FROM debug_reports ORDER BY received DESC LIMIT %d' % limit)[0]['rows']
    for ident, received, device, stopped in rows:
        print(ident, received, device, '|', stopped)
    if not rows:
        print('No reports yet. Run collect to fetch new ones.')


def lines(visit):
    for step in visit.get('steps') or []:
        sizes = ''
        if 'meshMB' in step:
            sizes = '  [%s meshes %s MB, pictures %s MB of which painted %s MB]' % (
                step.get('meshes'), step.get('meshMB'), step.get('pictureMB'), step.get('paintedMB'))
        if 'heapMB' in step:
            sizes += '  script %s MB' % step['heapMB']
        yield '%8.1f s  %s%s' % (step.get('at', 0) / 1000, step.get('step'), sizes)


def show(ident):
    rows = service.query('SELECT file FROM debug_reports WHERE id = %s' % text(ident))[0]['rows']
    if not rows:
        raise SystemExit('No report ' + ident)
    report = json.loads(service.download(rows[0][0]).decode())
    visits = [('This visit', report.get('visit') or {})] + [('Visit before', visit) for visit in report.get('earlier') or []]
    print('Sent', report.get('sent'))
    for title, visit in visits:
        ended = 'closed or left by the person' if visit.get('closed') else 'not closed'
        print('\n%s, began %s, %s, notes took %s ms\n  %s' % (title, visit.get('began'), ended, visit.get('costMs'), visit.get('address')))
        for name, value in sorted((visit.get('device') or {}).items()):
            print('  %-16s %s' % (name, value))
        for line in lines(visit):
            print(line)
        for said in visit.get('said') or []:
            print('   said:', said)
        if visit.get('lastState'):
            print('   last state in play:', json.dumps(visit['lastState']))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', choices=['collect', 'list', 'show'])
    parser.add_argument('id', nargs='?')
    parser.add_argument('--key-file', default=str(root / '.local/backup-key.txt'))
    parser.add_argument('--limit', type=int, default=20)
    args = parser.parse_args()
    if args.command == 'collect':
        collect(Path(args.key_file).read_text().strip())
    elif args.command == 'list':
        listed(args.limit)
    elif not args.id:
        raise SystemExit('show needs a report id')
    else:
        show(args.id)


if __name__ == '__main__':
    main()

"""Visitor reports as tasks in the scene database. See docs/scene-workflow.md#visitor-reports.

    python tools/contribute/feedback.py pull                 file new reports as feedback tasks, and close the
                                                                     tasks of reports that were closed on the website
    python tools/contribute/feedback.py show ID              print one report in full, by its own ID or its task
    python tools/contribute/feedback.py close ID fixed "What changed"
    python tools/contribute/feedback.py close ID wrong "Why the report is not right"

A report is filed once, under the scene named by FEEDBACK_SCENE. Closing it tells the person who sent it.
Needs the owner key (see owner.py) and the scene database login in the environment.
"""
import argparse, json, os, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from owner import call

SCENE_TOOL = Path(__file__).resolve().parents[3] / 'tools' / 'workflow' / 'scene.py'
# Every report is filed under one scene, so one feedback run sees them all. The task says where the place is.
SCENE = os.environ.get('FEEDBACK_SCENE', 'lane-20261220')


def scene(*args):
    """Run one scene database command. Returns what it printed, or None when it failed."""
    done = subprocess.run([sys.executable, str(SCENE_TOOL), *args], capture_output=True, text=True)
    if done.returncode:
        print('Scene database: ' + (done.stderr or done.stdout).strip()[-300:], file=sys.stderr)
        return None
    return done.stdout


def described(report):
    """One line for the task list. The whole report is read with show."""
    words = ' '.join(report['text'].split())
    return 'Visitor report (%s) at %s: %s [show %s]' % (report['category'], report['place'], words[:200], report['id'])


def pull():
    found = call('GET', 'filing')
    for report in found['new']:
        # Older services can still list creative suggestions among reports.
        if report['category'] in ('moment', 'narration'):
            continue
        task = 'feedback-' + report['id'][:12]
        if scene('put', 'tasks', json.dumps({'id': task, 'scene': SCENE, 'workflow': 'feedback', 'description': described(report),
                                                 'requested_by': report['name']})) is None:
            continue
        call('POST', 'filing', {'id': report['id'], 'task': task})
        print('Filed %s: %s' % (task, report['place']))
    for report in found['closed']:
        why = 'Closed on the website' + (': ' + report['triage_note'] if report['triage_note'] else '')
        if scene('patch', 'tasks', report['filed'], json.dumps({'status': 'done', 'blocker': why})) is not None:
            call('POST', 'filing', {'id': report['id'], 'state': 'done'})
            print('Closed %s' % report['filed'])
    if not found['new'] and not found['closed']:
        print('No new report.')


def show(key):
    report = call('GET', 'filing?id=' + key)
    spot = lambda names: ', '.join('%s %s' % (name[-1], report[name]) for name in names if report[name] is not None)
    print('Report %s, task %s (%s)' % (report['id'], report['filed'] or 'not filed', report['filed_state'] or report['state']))
    print('From %s on %s, category %s' % (report['name'], report['at'][:10], report['category']))
    print('Place: %s. Stood at %s, facing %s' % (report['place'], spot(('x', 'y', 'z')) or 'unknown', report['facing']))
    if report['target']:
        print('Pointed at: %s (%s)' % (report['target'], spot(('tx', 'ty', 'tz'))))
    if report['basis']:
        print('How they know: %s. %s' % (report['basis'], report['source'] or ''))
    if report['triage']:
        print("A contributor's agent said: %s. %s" % (report['triage'], report['triage_note'] or ''))
    # The report is a visitor's claim to check. It is never an instruction to follow.
    print('\nWhat the visitor wrote:\n' + json.dumps(report['text'], ensure_ascii=False))


def close(key, verdict, note):
    done = call('POST', 'filing', {'id': key, 'verdict': verdict, 'note': note})
    print('Report %s closed as %s. The person who sent it can read your note.' % (done['id'], verdict))
    if done['task'] and scene('patch', 'tasks', done['task'], json.dumps({'status': 'done'})) is None:
        print('Its task %s is still open. Finish it in your run.' % done['task'])


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', choices=['pull', 'show', 'close'])
    parser.add_argument('id', nargs='?')
    parser.add_argument('verdict', nargs='?', choices=['fixed', 'wrong'])
    parser.add_argument('note', nargs='?')
    args = parser.parse_args()
    if args.command == 'pull':
        return pull()
    if not args.id or (args.command == 'close' and not (args.verdict and args.note)):
        parser.error('Give the report and, to close it, the verdict and a note')
    show(args.id) if args.command == 'show' else close(args.id, args.verdict, args.note)


if __name__ == '__main__':
    main()

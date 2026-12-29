"""Describe a local merge round without showing source lines as errors."""
import re

STEPS = {
    'tsc': 'Checking types',
    'modules': 'Checking modules',
    'seams': 'Checking scene geometry',
    'build': 'Building the game',
}
SAVED = 'Your approvals and the local merge checkout are kept for the next run.'


def startup_timed_out(output):
    return re.search(r'(?im)^(?:Error: )?(?:ERROR: )?.*(?:game did not start|startup).*'
                     r'(?:timeout .*exceeded|timed out)', output) is not None


def failure_line(output):
    for line in output.splitlines():
        if re.match(r'^\s*throw\b', line):
            continue
        error = re.search(r'\berror TS\d+:|^AssertionError\b|^Error: ERROR:|^ERROR:', line)
        if error:
            return line.strip()[:270]
    return 'See the check output for details.'


def progress(last, logs, queued, loop, busy, failure):
    row = re.sub(r'^\d{2}:\d{2}:\d{2} ', '', last)
    step = re.fullmatch(r'step: (\w+)', row)
    title = STEPS.get(step[1]) if step else None
    preparing = row.startswith(('Checking ', 'contributors (', 'main ready:', 'retrying main:', 'preparing merge:'))
    if busy:
        return {'state': 'paused', 'title': 'Merge waiting for the checkout', 'detail': busy}
    if loop and (title or preparing):
        if not title:
            title = 'Rechecking on the latest main' if row.startswith('retrying main:') else 'Preparing approved patches'
        detail = 'The test game can take several minutes to start.' if step and step[1] == 'seams' else ''
        return {'state': 'active', 'title': title, 'detail': (detail + ' Publishing starts after all checks pass.').lstrip()}
    if queued:
        return {'state': 'queued', 'title': 'Merge queued', 'detail': 'The worker will check the approved patches.'}
    if title or preparing:
        return {'state': 'failed', 'title': 'Merge worker stopped', 'detail': SAVED,
                'next': 'Use Retry checks to resume.'}
    if re.match(r'^NOT PUSHED, seams fails:', row) and startup_timed_out(failure):
        return {'state': 'failed', 'title': 'The scene check ran out of startup time', 'detail': SAVED,
                'next': 'Use Retry checks to give the game another chance to load.', 'details': True}
    if row.startswith(('NOT PUSHED: main moved', 'NOT PUSHED: main advanced')):
        return {'state': 'failed', 'title': 'Main changed during validation', 'detail': SAVED,
                'next': 'Use Retry checks to pull the latest main and validate again.'}
    check = re.match(r'^NOT PUSHED, (\w+) fails:', row)
    if check:
        name = STEPS.get(check[1], 'Validation')
        return {'state': 'failed', 'title': 'Check failed: ' + name.lower(), 'detail': SAVED,
                'next': 'Open the check output to see what must be fixed before retrying.', 'details': bool(failure)}
    if row.startswith(('NOT PUSHED', 'main conflicts', 'push failed')):
        return {'state': 'failed', 'title': 'Merge stopped before publishing', 'detail': SAVED,
                'next': 'Open the recent merge log for the reason.'}
    pushed = re.search(r'\bPUSHED ([0-9a-f]{7,40})\b', row)
    if pushed:
        return {'state': 'done', 'title': 'Published to main', 'detail': 'Commit ' + pushed[1] + '.'}
    if row.startswith('records:'):
        for earlier in reversed(logs[:-1]):
            pushed = re.search(r'\bPUSHED ([0-9a-f]{7,40})\b', earlier)
            if pushed and 'NOT PUSHED' not in earlier:
                return {'state': 'done', 'title': 'Published to main', 'detail': 'Commit ' + pushed[1] + '.'}
    if row == 'nothing new to push':
        return {'state': 'idle', 'title': 'No new changes to publish', 'detail': 'Review the remaining patches below.'}
    return {'state': 'idle', 'title': 'Ready to merge', 'detail': 'Approved patches will be checked before publishing.'}

"""Merge the helpers' patches, check, and push to main, again and again. How to use it: docs/merge-patches.md

    python project/tools/rented-agents/push_loop.py [minutes between rounds, default 20]

The merge page (merge_page.py) asks for rounds through .local/fable-fleet/merge-requests.json. A request starts a
round at once. .local/fable-fleet/merge-mode.json {"auto": false} stops the rounds this loop starts by itself, so only
what the page asks for is merged.

Each round: pull main in the dedicated worktree, apply the helpers' patches, tsc, check:modules, check:seams,
npm run build, the release's allowed-file check, then push. A round that fails any check pushes nothing and says
why in .local/fable-fleet/push.log.
Re-baked light maps are put back, not committed: only the releaser commits those.
The working copy for merge checks lives beside the fleet state in .local/contributor-merge.

Until 2026-12-26 a round also merged each rented machine's whole branch (pull.py). Every machine is a contributor
helper now and sends patches, so that step is gone. pull.py is still there for saving work from a machine by hand.
"""
import json, os, pathlib, re, subprocess, sys, time

from allow_check import refused
from merge_status import failure_line, startup_timed_out

HOST = pathlib.Path(__file__).resolve().parents[3]
STATE = pathlib.Path(os.environ.get('KOWLOON_MERGE_STATE') or HOST / '.local' / 'fable-fleet').resolve()
WORKTREE = STATE.with_name('contributor-merge')
ROOT = WORKTREE / 'project'
CONTRIBUTE = ROOT / 'tools' / 'contribute'
PATCH_TOOL = str(CONTRIBUTE / 'merge_patches.py')
# No Git hooks for anything this loop starts. In a checkout on branch main the post-commit hook publishes the site,
# so every merged patch would start a release of its own (it did, on 2026-12-26).
LOG = STATE / 'push.log'
MODE, ASKED = LOG.with_name('merge-mode.json'), LOG.with_name('merge-requests.json')
# How many contributor patches go into one round. It doubles after a round that reached main and halves after one the
# seam check stopped, so a faulty patch ends up alone in a round and is dropped (see merge_patches.py).
BATCH, MOST_BATCH = LOG.with_name('merge-batch.json'), 16
FAILED = LOG.with_name('push-fail.txt')      # the whole output of the check that last failed
MAIN_ADVANCED = object()
MAX_MAIN_RETRIES = 2


def run(command, limit=3600, cwd=None):
    ran = subprocess.run(command, shell=isinstance(command, str), cwd=cwd or WORKTREE, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=limit)
    return ran.returncode, (ran.stdout + ran.stderr).strip()


def say(*words):
    line = time.strftime('%H:%M:%S ') + ' '.join(str(w) for w in words)
    print(line, flush=True)
    with LOG.open('a', encoding='utf-8') as out:
        out.write(line + '\n')


def fetch_main():
    code, issue = run(['git', 'fetch', '-q', 'origin', 'refs/heads/main:refs/remotes/origin/main'], cwd=HOST)
    if code:
        say('NOT PUSHED: could not fetch main:', issue[:300])
    return code == 0


def main_is_current(tested):
    """True when the tested commit includes main, false when main needs merging, None on a fetch failure."""
    if not fetch_main():
        return None
    return run(['git', 'merge-base', '--is-ancestor', 'origin/main', tested])[0] == 0


def detached():
    code, _ = run(['git', 'symbolic-ref', '--quiet', 'HEAD'])
    return code == 1


def prepare():
    if not fetch_main():
        return False
    if not WORKTREE.exists():
        code, issue = run(['git', 'worktree', 'add', '--quiet', '--detach', str(WORKTREE), 'origin/main'], cwd=HOST)
        if code:
            say('NOT PUSHED: could not create the merge worktree:', issue[:300])
            return False
    info = ['git', 'rev-parse', '--path-format=absolute', '--git-common-dir']
    host_code, host_git = run(info, cwd=HOST)
    code, worktree_git = run(info)
    top_code, top = run(['git', 'rev-parse', '--show-toplevel'])
    if (host_code or code or top_code or pathlib.Path(worktree_git).resolve() != pathlib.Path(host_git).resolve()
            or pathlib.Path(top).resolve() != WORKTREE.resolve() or not detached()):
        say('NOT PUSHED: the merge worktree is missing or no longer detached:', WORKTREE)
        return False
    code, changed = run(['git', 'status', '--porcelain'])
    if code or changed:
        say('NOT PUSHED: the merge worktree has uncommitted changes:', changed[:300])
        return False
    if not merge_main():
        return False
    say('main ready:', run(['git', 'rev-parse', '--short', 'origin/main'])[1])
    return True


def merge_main():
    """Merge origin/main. Light maps in conflict take main's side. False when anything else conflicts."""
    code, _ = run('git merge origin/main --no-edit')
    if not code:
        return True
    stuck = run('git diff --name-only --diff-filter=U')[1].split()
    if stuck and all('surface-light' in name for name in stuck):
        for name in stuck:
            run('git checkout --theirs -- "%s" && git add "%s"' % (name, name))
        return not run('git commit -q --no-edit')[0]
    run('git merge --abort')
    say('main conflicts with the merged work:', ', '.join(stuck)[:300])
    return False


def round_(people=False, reviewed=False, retry_limit=None):
    """Keep the current merge request if another push advances main during its checks."""
    for attempt in range(MAX_MAIN_RETRIES + 1):
        if check_and_push(people, reviewed, retry_limit) is not MAIN_ADVANCED:
            return
        if attempt < MAX_MAIN_RETRIES:
            say('retrying main:', 'main advanced during validation. Pulling the latest main and rechecking',
                '(retry %d/%d).' % (attempt + 1, MAX_MAIN_RETRIES))
    say('NOT PUSHED: main advanced repeatedly. Accepted patches are still staged. Use Merge accepted to retry.')


def check_and_push(people=False, reviewed=False, retry_limit=None):
    """Apply or resume the requested patches and check the result before attempting one push."""
    say('preparing merge:', 'fetching main')
    if not prepare():
        return
    size = retry_limit if reviewed else max(1, min(MOST_BATCH, int(read(BATCH, {}).get('size', 4))))
    resize = lambda new: BATCH.write_text(json.dumps({'size': max(1, min(MOST_BATCH, new))}), encoding='utf-8')
    limit = ['--bulk'] if size is None else ['--most', str(size)]
    batch = 'all' if size is None else 'up to %d' % size
    which = ['--all', '--reviewed'] if reviewed else ['--all'] if people else []
    more = {'ids': 'reviewed' if reviewed else 'contributors' if people else 'own'}      # what to ask for when this round leaves patches behind
    staged, issue = run(['git', 'diff', '--quiet', 'origin/main', 'HEAD'])
    if staged not in (0, 1):
        return say('NOT PUSHED: could not compare the merge checkout with main.', issue[:300])
    if staged:
        say('Checking staged changes before trying more patches.')
    else:
        code, merged = run([sys.executable, PATCH_TOOL, *limit, *which])
        say('contributors (%s%s):' % (batch, ', accepted by the owner' if reviewed else ''), ' | '.join(merged.splitlines())[:700])
        if code:
            return say('NOT PUSHED: the contributor merge command failed.')
    changed, issue = run(['git', 'diff', '--quiet', 'origin/main', 'HEAD'])
    if changed not in (0, 1):
        return say('NOT PUSHED: could not verify the staged changes.', issue[:300])
    if not changed:
        return say('nothing new to push')
    tested = run(['git', 'rev-parse', 'HEAD'])[1]
    for name, command in [('tsc', 'npx tsc --noEmit'), ('modules', 'npm run -s check:modules'), ('seams', 'npm run -s check:seams'), ('build', 'npm run -s build')]:
        if name in ('seams', 'build'):
            # Pull before spending time loading the city, then again before baking its lightmaps.
            current = main_is_current(tested)
            if current is None:
                return
            if not current:
                return MAIN_ADVANCED
        say('step:', name)
        code, out = run(command)
        if code:
            FAILED.write_text(out, encoding='utf-8')
            if not reviewed and name == 'seams' and not startup_timed_out(out) and re.search(r'(?m)^(?:Error: )?Overlapping ', out):
                # A contributor's patch that is not on main yet is the likely cause: no check looked at its faces before.
                # Take those patches back and go round again at once, so the workers' own work still reaches main.
                # The check names both parts of each overlap. When they point to one patch, only that one comes out.
                names = sorted({name for pair in re.findall(r'Overlapping [^(\n]*\(([\w-]+) [\d.]+ x [\d.]+ x [\d.]+ and ([\w-]+) ', out) for name in pair})
                named = ['--named', ','.join(names)] if names else []
                taken = run([sys.executable, PATCH_TOOL, '--take-back', 'the seam check found overlapping faces with it in', *named], 600)[1]
                say(taken[-120:])
                removed = re.search(r': (\d+) taken back', taken)
                if removed and int(removed[1]):
                    retry = dict(more, at='after taking patches back')
                    if 'the check named' not in taken:
                        resize(size // 2)
                    ASKED.write_text(json.dumps(read(ASKED, []) + [retry]), encoding='utf-8')
            reason = 'Game startup timed out.' if name == 'seams' and startup_timed_out(out) else failure_line(out)
            return say('NOT PUSHED,', name, 'fails:', reason)
    # run() trims its output, so the first line may have lost its leading space: take the name after the status letters.
    dirty = [line.split(None, 1)[1] for line in run('git status --porcelain')[1].splitlines()]
    lights = [name for name in dirty if re.search(r'surface-light\.(json|webp)$', name)]
    if lights:
        run('git checkout -- ' + ' '.join('"%s"' % name for name in lights))
    if len(dirty) > len(lights):
        return say('NOT PUSHED, files changed by hand:', ', '.join(n for n in dirty if n not in lights)[:200])
    if not detached() or run(['git', 'rev-parse', 'HEAD'])[1] != tested:
        return say('NOT PUSHED: the merge worktree changed during validation.')
    bad = refused(ROOT)
    if bad:
        return say('NOT PUSHED, the release would refuse:', bad[:300])
    current = main_is_current(tested)
    if current is None:
        return
    if not current:
        return MAIN_ADVANCED
    code, out = run(['git', 'push', 'origin', tested + ':refs/heads/main'])
    if code:
        # Another push can land between the final fetch and our own push.
        if fetch_main() and run(['git', 'merge-base', '--is-ancestor', 'origin/main', tested])[0] == 1:
            return MAIN_ADVANCED
        return say('NOT PUSHED: git push failed:', out[-300:])
    say('PUSHED', tested[:9])
    if not reviewed:
        resize(size * 2)
    # The service learns which contributor patches are on main now, and the scene records every try and score.
    run([sys.executable, PATCH_TOOL, '--accept'], 600)
    say('records:', run([sys.executable, str(CONTRIBUTE / 'record_tries.py')], 600)[1][-160:])
    # After a full reviewed batch, every accepted patch has already had a try.
    if staged or not reviewed or retry_limit is not None:
        list_options = ['--reviewed'] if reviewed else []
        listed = run([sys.executable, PATCH_TOOL, '--list', *list_options], 600)
        if listed[0] or not listed[1]:
            return
        again = dict(more, at='more patches wait')
        if retry_limit is not None:
            again['limit'] = retry_limit
        ASKED.write_text(json.dumps(read(ASKED, []) + [again]), encoding='utf-8')


def read(path, default):
    try: return json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError): return default


def main(wait):
    os.environ.setdefault('SEAM_START_TIMEOUT_MS', '900000')
    os.environ.update(GIT_CONFIG_COUNT='1', GIT_CONFIG_KEY_0='core.hooksPath', GIT_CONFIG_VALUE_0=os.devnull,
                      KOWLOON_MERGE_STATE=str(STATE))
    if not LOG.parent.is_dir():
        sys.exit('The merge data is missing: %s\nRun this in the folder that holds it. See docs/merge-patches.md.' % LOG.parent)
    LOG.with_name('push-loop.pid').write_text(str(os.getpid()), encoding='utf-8')      # the review page reads it to see that this loop is alive
    say('started.', 'An automatic round every %d minutes.' % (wait // 60) if read(MODE, {}).get('auto', True)
        else 'Automatic rounds are off: waiting for Merge accepted on the review page.', '%d request(s) wait already.' % len(read(ASKED, [])))
    last = 0
    while True:
        try:
            asked = read(ASKED, [])
            if asked:
                # What the merge page asked for comes first and at once.
                ASKED.write_text('[]', encoding='utf-8')
                # 'contributors': every waiting patch. 'own': those of the rented machines. Any other: only what the owner accepted.
                kinds = {one['ids'] if isinstance(one['ids'], str) else '' for one in asked}
                if 'contributors' in kinds:
                    round_(people=True)
                elif 'own' in kinds:
                    round_()
                else:
                    limits = [one['limit'] for one in asked if isinstance(one.get('limit'), int) and one['limit'] > 0]
                    round_(reviewed=True, retry_limit=min(limits, default=None))
                last = time.time()
            elif read(MODE, {}).get('auto', True) and time.time() - last >= wait:
                round_()
                last = time.time()
        except Exception as problem:
            say('NOT PUSHED: merge worker stopped this round:', type(problem).__name__, str(problem)[:200])
        time.sleep(20)


if __name__ == '__main__':
    main(int(sys.argv[1]) * 60 if len(sys.argv) > 1 else 1200)

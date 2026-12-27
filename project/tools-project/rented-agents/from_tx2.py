"""The patches rented workers send to the TX2 by themselves (send-patches.sh): list them and bring them into Git.

    python tools-project/rented-agents/from_tx2.py            what the TX2 holds, and each machine's newest bundle
                                                              fetched as refs/workers/ID (no merge)

pull.py uses fetch() for a machine it cannot reach over SSH, and for machines that no longer exist, so their
finished tasks are merged and checked like any other work. A bundle is untrusted data: it is only fetched, and the
merge rules in pull.py decide what happens to it. Zipped diffs of uncommitted edits are saved beside the bundles in
.local/fable-fleet/tx2-patches/ID/ for a person to look at; nothing applies them.
Needs the scene login (SCENE_DB_URL, SCENE_DB_USER, SCENE_DB_PASSWORD): only the home address serves patches.
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
KEPT = ROOT.parent / '.local' / 'fable-fleet' / 'tx2-patches'
sys.path.insert(0, str(ROOT.parent / 'tools' / 'workflow'))
import service


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')


def held():
    """Machine id -> [[file name, bytes], ...], oldest first. Empty when the TX2 cannot be reached."""
    try:
        return json.loads(service.request('/worker-patches'))['result']
    except Exception as error:
        print('TX2 patches not readable:', str(error)[:120])
        return {}


def download(mid, name):
    path = KEPT / mid / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(service.request('/worker-patches/%s/%s' % (mid, name)))
    return path


def fetch(mid, ref, files=None):
    """Point ref at the head of the machine's newest bundle. False when there is none or it does not fit this copy."""
    files = held().get(mid, []) if files is None else files
    bundles = [name for name, _ in files if name.endswith('.bundle')]
    for name, _ in files[-2:]:
        if name.endswith('.diff.gz'): download(mid, name)      # the newest unsaved edits, kept for a person
    if not bundles:
        return False
    path = download(mid, bundles[-1])
    if git('bundle', 'verify', '-q', str(path)).returncode:
        return False      # it leans on commits of main this copy has not fetched yet, or it is damaged
    head = git('bundle', 'list-heads', str(path)).stdout.split()[0]
    # Never step back: a direct fetch from the machine may already have brought newer commits.
    if git('merge-base', '--is-ancestor', head, ref).returncode == 0:
        return True
    return git('fetch', '-q', str(path), '+HEAD:' + ref).returncode == 0


if __name__ == '__main__':
    git('fetch', '-q', 'origin')
    for mid, files in held().items():
        got = fetch(mid, 'refs/workers/' + mid, files)
        bundles = [name for name, _ in files if name.endswith('.bundle')]
        on_main = got and git('merge-base', '--is-ancestor', 'refs/workers/' + mid, 'origin/main').returncode == 0
        print(mid, len(bundles), 'bundles, newest', bundles[-1] if bundles else '-', '| fetched' if got else '| NOT fetched', '| on main' if on_main else '')

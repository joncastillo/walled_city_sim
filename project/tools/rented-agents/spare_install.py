"""Attach the spare CPU worker to an existing, signed-in Vast helper.

    python spare_install.py ID [ID ...]
    python spare_install.py --stage ID         install the CPU runtime only

The verified model stays private. Nothing in this command rents, registers,
restarts or stops a machine or changes its AI helper's session.
"""
import argparse
import concurrent.futures
import hashlib
import io
import tarfile
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
REMOTE = '/workspace/fable/motion'
MODEL = '856419dc72aeb14e591eebf4dd0ea05734a2506ddb00bcd39dd6dac2ad60f4fb'
SKEL = '2e65ad7ed2a2a9173fe1e34684704bcf96681134f751ba31c5c8b71631f2c417'
PACKAGES = ('numpy==2.3.5', 'scipy==1.17.1', 'onnxruntime==1.27.0')


def inputs():
    common = subprocess.run(['git', 'rev-parse', '--path-format=absolute', '--git-common-dir'], cwd=ROOT,
                            capture_output=True, text=True).stdout.strip()
    roots = [ROOT / '.local']
    if common:
        roots.append(Path(common).parent / '.local')

    def locate(variable, name):
        if os.environ.get(variable):
            return Path(os.environ[variable])
        return next((root / name for root in roots if (root / name).is_file()), roots[0] / name)

    return [(locate('SOMA_MODEL', 'motionbricks/motionbricks/assets/onnx/soma/mmm_v6_soma_fp32.onnx'), 'soma.onnx', MODEL),
            (locate('SOMA_SKEL', 'fable-fleet/motion/skel.json'), 'skel.json', SKEL)]


def verify(files):
    for path, name, expected in files:
        digest = hashlib.sha256()
        with path.open('rb') as source:
            while chunk := source.read(1 << 22):
                digest.update(chunk)
        if digest.hexdigest() != expected:
            raise ValueError('Unexpected ' + name + ' checksum')


def stage(machine, fleet, files):
    def run(cmd, seconds=45):
        return fleet['ssh'](machine, cmd, timeout=seconds)

    active = "tmux -L helper has-session 2>/dev/null && pgrep -f '[c]ontribute.py work' >/dev/null"
    if machine.get('actual_status') != 'running' or run(active).returncode:
        return 'no active helper'
    if run("test $(df -Pk /workspace | awk 'END { print $4 }') -ge 4194304 && mkdir -p " + REMOTE).returncode:
        return 'workspace unavailable or less than 4 GiB free'
    for path, name, expected in files:
        target = REMOTE + '/' + name
        if fleet['send'](machine, path, target) == 'FAILED':
            return name + ' transfer failed'
        if run("echo '" + expected + "  " + target + "' | sha256sum --check --status", 120).returncode:
            return name + ' verification failed'
    # Keep the AI environment intact. Limit installation to wheels and CPU inference.
    prepare = (
        'cd ' + REMOTE + ' && umask 077 && '
        '(test -x venv/bin/python || python3 -m venv venv) && '
        'nice -n 15 venv/bin/python -m pip --disable-pip-version-check install --no-cache-dir '
        '--only-binary=:all: --retries 3 --timeout 45 ' + ' '.join(PACKAGES) + ' >install.log 2>&1 && '
        'venv/bin/python -c "import numpy, scipy, onnxruntime"'
    )
    if run(prepare, 900).returncode:
        return 'CPU runtime installation failed'
    return 'ready'


def package():
    """Copy only reviewed worker scripts. The helper and its checkout are not edited."""
    files = [HERE / name for name in ('capacity.py', 'cpu_recipe.py', 'spare_worker.py')]
    files += [HERE.parent / 'keung-motion' / name for name in ('generate.py', 'sweep.py', 'bake.py')]
    files.append(HERE.parents[1] / 'public' / 'contribute.py')
    archive = io.BytesIO()
    with tarfile.open(fileobj=archive, mode='w') as bundle:
        for source in files:
            data = source.read_bytes().replace(b'\r\n', b'\n')
            entry = tarfile.TarInfo(source.name)
            entry.size, entry.mode = len(data), 0o600
            bundle.addfile(entry, io.BytesIO(data))
    data = archive.getvalue()
    return REMOTE + '/code-' + hashlib.sha256(data).hexdigest()[:16], data


def attach(machine, fleet):
    folder, archive = package()
    put = 'umask 077; mkdir -p ' + folder + ' && tar -xf - -C ' + folder
    if fleet['ssh'](machine, put, archive, timeout=90).returncode:
        return 'worker upload failed'
    # This tmux server already belongs to the signed-in helper. Its environment
    # supplies the key locally. A background job creates no new window or session.
    command = r'''
cd /workspace/fable/motion || exit 1
present() { test -s worker.pid && kill -0 "$(cat worker.pid)" 2>/dev/null; }
if present; then echo existing; exit; fi
parent=$(tmux -L helper list-panes -F '#{pane_pid}' 2>/dev/null | head -1)
test -n "$parent" && kill -0 "$parent" && pgrep -f '[c]ontribute.py work' >/dev/null || exit 2
tmux -L helper run-shell -b "cd /workspace/fable/motion && exec venv/bin/python __FOLDER__/spare_worker.py $parent >/dev/null 2>&1"
for i in 1 2 3 4 5; do
  sleep 1
  present && { echo attached; exit; }
done
exit 3
'''.replace('__FOLDER__', folder)
    result = fleet['ssh'](machine, command, timeout=45)
    if result.returncode:
        return 'no live CPU worker'
    return 'already attached' if b'existing' in result.stdout else 'attached'


def main():
    import manage
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('ids', nargs='+', type=int)
    parser.add_argument('--stage', action='store_true')
    args = parser.parse_args()
    files = inputs()
    verify(files)
    ids = set(map(str, args.ids))
    machines = list(manage.chosen(ids))

    def prepare(machine):
        try:
            result = stage(machine, manage.fleet, files)
            if result == 'ready' and not args.stage:
                result = attach(machine, manage.fleet)
        except (OSError, subprocess.SubprocessError) as exc:
            result = type(exc).__name__
        print(machine['id'], result, flush=True)
        return result in ('ready', 'attached', 'already attached')

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        ok = list(pool.map(prepare, machines))
    return 0 if len(ok) == len(ids) and all(ok) else 1


if __name__ == '__main__':
    sys.exit(main())

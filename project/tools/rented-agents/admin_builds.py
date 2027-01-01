"""Run the checkout's named build recipes and track jobs started by Admin."""

from datetime import datetime
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import threading

from admin_progress import Progress


DEPLOYMENTS = {
    'deploy-prepared': ('Deploy existing game build', 'release:prepared'),
    'deploy': ('Build and deploy full game', 'release'),
    'deploy-client': ('Browser client only', 'release:client'),
    'deploy-site': ('Website only', 'release:site'),
}

RECIPES = {
    'browser-full': ('Browser game and scenery packs', ('build', 'ready:all')),
    'browser': ('Browser game without packs', ('build',)),
    'client-check': ('Browser client only', ('release:client:check',)),
    'website': ('Website only', ('release:site:check',)),
}
if sys.platform == 'win32':
    RECIPES.update({
        'windows': ('Unreal Windows x64', ('build:windows-x64',)),
        'linux': ('Unreal Linux x64', ('build:linux-x64',)),
        'both': ('Unreal Windows and Linux', ('build:windows',)),
        'all': ('Browser, website, Windows and Linux', ('build', 'ready:all', 'release:site:check', 'build:windows')),
    })
elif sys.platform == 'darwin':
    RECIPES['mac'] = ('Unreal Mac ARM', ('build:mac-arm',))
    RECIPES['all'] = ('Browser, website and Mac', ('build', 'ready:all', 'release:site:check', 'build:mac-arm'))


def release_head(root):
    def git(*args):
        result = subprocess.run(['git', *args], cwd=root, capture_output=True, text=True, timeout=15)
        if result.returncode:
            raise ValueError('Could not check the release checkout.')
        return result.stdout.strip()

    if git('branch', '--show-current') != 'main':
        raise ValueError('Start Admin from the main worktree to deploy.')
    changes = git('status', '--porcelain')
    if changes:
        raise ValueError('Deployment requires a clean main checkout. Review these changes first:\n' +
                         '\n'.join(changes.splitlines()[:6]))
    return git('rev-parse', 'HEAD')


def review_release(root, target):
    if target not in DEPLOYMENTS:
        raise ValueError('Choose a deployment target.')
    commit = release_head(root)
    if target == 'deploy-prepared':
        check = subprocess.run(['node', 'tools/prepared-build.mjs', commit], cwd=root / 'project',
                               capture_output=True, text=True, timeout=90)
        if check.returncode:
            raise ValueError(
                'Deploy requires a completed build for this commit. '
                'Select "Browser game and scenery packs" and click Build first, or use Build & Deploy.\n'
                + check.stderr.strip()
            )
    return commit


def run_build(root, target, commit=None):
    npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
    if not npm:
        print('npm was not found on PATH.', file=sys.stderr, flush=True)
        return 1
    folder = root / '.local' / 'admin-builds'
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / 'build.lock').open('a+b') as guard:
        try:
            if os.name == 'nt':
                import msvcrt
                guard.seek(0)
                msvcrt.locking(guard.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(guard.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            print('An Admin build is already running in this checkout.', file=sys.stderr, flush=True)
            return 1
        if target in DEPLOYMENTS:
            if release_head(root) != commit:
                raise ValueError('The release commit changed. Review it and confirm again.')
            scripts = (DEPLOYMENTS[target][1],)
        else:
            scripts = RECIPES[target][1]
        mode = os.environ.get('KOWLOON_BUILD_MODE', 'resume')
        if mode not in ('resume', 'clean'):
            raise ValueError('Choose Resume or Clean.')
        env = dict(os.environ, KOWLOON_BUILD_MODE=mode)
        if mode == 'clean':
            env['READY_CACHE'] = 'off'
        for script in scripts:
            print('\n> npm run ' + script, flush=True)
            if script in ('build', 'ready:all'):
                stage = 'browser' if script == 'build' else 'scenery'
                result = subprocess.run(['node', 'tools/build-stage.mjs', stage], cwd=root / 'project',
                                        env=env, stdin=subprocess.DEVNULL)
            else:
                result = subprocess.run([npm, 'run', script], cwd=root, env=env, stdin=subprocess.DEVNULL)
            if result.returncode:
                return result.returncode
        if target in ('deploy-prepared', 'deploy', 'deploy-client'):
            marker = root / 'project' / '.local' / 'last-release'
            if marker.read_text().strip() != commit:
                raise ValueError('The game release did not record the confirmed commit.')
    return 0


class Builds:
    def __init__(self, root):
        self.root = root
        self.folder = root / '.local' / 'admin-builds'
        self.lock = threading.Lock()
        self.job = None
        self.cancelled = False

    def start(self, target, mode='resume'):
        if not isinstance(target, str) or target not in RECIPES:
            raise ValueError('Choose a build target available on this computer.')
        self._start(target, mode=mode)

    def deploy(self, commit, target, mode='resume'):
        if not isinstance(target, str) or target not in DEPLOYMENTS:
            raise ValueError('Choose a deployment target.')
        if not commit or commit != release_head(self.root):
            raise ValueError('Review the current main commit and confirm deployment again.')
        self._start(target, commit, mode=mode)

    def _start(self, target, commit=None, mode='resume'):
        if mode not in ('resume', 'clean'):
            raise ValueError('Choose Resume or Clean.')
        with self.lock:
            if self.job and self.job[2].poll() is None:
                raise ValueError('A build or deployment is already running.')
            self.folder.mkdir(parents=True, exist_ok=True)
            scripts = (DEPLOYMENTS[target][1],) if commit else RECIPES[target][1]
            progress = Progress(scripts)
            stamp = datetime.now().strftime('%Y%m%d-%H%M%S-%f')
            log = self.folder / f'{stamp}-{target}.log'
            with log.open('xb') as output:
                command = [sys.executable, '-B', '-u', str(Path(__file__).resolve()), target]
                if commit:
                    command.append(commit)
                process = subprocess.Popen(command, cwd=self.root, env=dict(os.environ, KOWLOON_BUILD_MODE=mode),
                                           stdin=subprocess.DEVNULL, stdout=output,
                                           stderr=subprocess.STDOUT, start_new_session=os.name != 'nt',
                                           creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            self.cancelled = False
            self.mode = mode if target in ('browser', 'browser-full', 'all', 'deploy') else None
            self.progress = progress
            self.job = (target, log, process)

    def cancel(self, job_id):
        with self.lock:
            if not self.job or self.job[1].name != job_id:
                raise ValueError('The selected job is no longer active.')
            _, _, process = self.job
            if process.poll() is not None:
                raise ValueError('This job already finished.')
            # Only stop the worker we launched and its children, including npm and exporters.
            if os.name == 'nt':
                result = subprocess.run(['taskkill.exe', '/PID', str(process.pid), '/T', '/F'],
                                        capture_output=True, timeout=30, creationflags=subprocess.CREATE_NO_WINDOW)
                if result.returncode:
                    raise ValueError('Could not stop the whole job. Check the log before retrying.')
            else:
                os.killpg(process.pid, signal.SIGKILL)
            self.cancelled = process.wait(timeout=10) != 0

    def status(self):
        with self.lock:
            if not self.job:
                return {'state': 'idle'}
            target, log, process = self.job
            code = process.poll()
            progress = self.progress.read(log, code)
            mode = self.mode
            state = 'running' if code is None else 'succeeded' if code == 0 else 'failed'
            if self.cancelled:
                state = 'cancelled'
        with log.open('rb') as output:
            end = output.seek(0, os.SEEK_END)
            offset = max(0, end - 24000)
            output.seek(offset)
            if offset:
                output.readline()
            tail = output.read(24000).decode('utf-8', errors='replace')
        return {
            'state': state, 'jobId': log.name, 'mode': mode,
            'target': target, 'label': (DEPLOYMENTS if target in DEPLOYMENTS else RECIPES)[target][0], 'exitCode': code,
            'log': str(log.relative_to(self.root)), 'tail': tail, 'progress': progress,
        }


if __name__ == '__main__':
    try:
        sys.exit(run_build(Path(__file__).resolve().parents[3], *sys.argv[1:]))
    except (OSError, ValueError, subprocess.TimeoutExpired) as problem:
        sys.exit(str(problem))

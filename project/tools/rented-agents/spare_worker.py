"""One low-priority CPU lease alongside an existing Vast contributor helper."""
import contextlib
import http.client
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import tempfile
import time

from capacity import Headroom

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
SAMPLE = 2
POLL = 45
PULSE = 20
RECIPES = {'soma-walk': (2, 2), 'bake-walk': (1, 1)}
PROGRAMS = ['python', 'numpy', 'scipy', 'onnxruntime']


class Disconnected(Exception):
    """The lease may have expired or the last request may have been accepted."""


class Rejected(Exception):
    """The server could not use this output."""


def send(key, action, body):
    data = json.dumps(body, separators=(',', ':'), allow_nan=False).encode()
    # The rental key belongs only on this host. Never follow a redirect.
    server = http.client.HTTPSConnection('kowloon.joncastillo.dev', timeout=12)
    try:
        server.request('POST', '/api/contribute/compute/' + action, data, {
            'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json',
            'User-Agent': 'kowloon-cpu/1'
        })
        response = server.getresponse()
        if response.status in (400, 413):
            raise Rejected(response.status)
        if response.status != 200:
            raise Disconnected(response.status)
        return json.load(response)
    except (OSError, ValueError, http.client.HTTPException):
        raise Disconnected('network') from None
    finally:
        server.close()


def status(state, meter=None, task=None, **more):
    # No helper key, lease, full input, commands or subprocess output in logs.
    info = dict(state=state, at=int(time.time()), **more)
    if meter:
        info.update(cores=meter.offered, used=round(meter.used, 2), quota=round(meter.quota, 2),
                    free=meter.free, disk=meter.disk)
    if task:
        info.update(recipe=task['recipe'], name=task['name'], attempt=task['index'] + 1,
                    misses=task['misses'], tries=task['tries'])
    part = BASE / 'status.part'
    part.write_text(json.dumps(info, separators=(',', ':')))
    part.replace(BASE / 'status.json')


def running(pid):
    try:
        state = Path('/proc/%s/stat' % pid).read_text().rsplit(')', 1)[1].split()[0]
        return state not in ('Z', 'X', 'T', 't')
    except (OSError, IndexError):
        return False


def active():
    # A helper intentionally paused with SIGSTOP must pause CPU work too.
    if subprocess.run(['pgrep', '-f', '[l]asttask.sh'], stdout=subprocess.DEVNULL).returncode == 0:
        return False
    primary = subprocess.run(['pgrep', '-f', '[c]ontribute.py work'], capture_output=True, text=True)
    return any(running(pid) for pid in primary.stdout.split() if pid.isdigit())


def valid(task, meter):
    # Use the installed catalog even if the server supplies a bad task.
    entry = RECIPES.get(task['recipe'])
    need = task['requires']
    return (entry is not None and entry == (need['cores'], need['ram']) and
            set(need['programs']) <= set(PROGRAMS) and meter.can_start(task))


@contextlib.contextmanager
def child(job, cpus):
    # Give the model no API key, inherited SSH credentials or GPU runtime.
    env = dict(PATH=os.environ.get('PATH', '/usr/bin:/bin'), CUDA_VISIBLE_DEVICES='', PYTHONNOUSERSITE='1',
               OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1', MKL_NUM_THREADS='1', NUMEXPR_NUM_THREADS='1')
    with tempfile.TemporaryDirectory(dir=BASE) as directory:
        folder = Path(directory)
        (folder / 'input.json').write_text(json.dumps({k: job[k] for k in ('recipe', 'name', 'input')}))
        command = [sys.executable, str(HERE / 'cpu_recipe.py'), directory, str(BASE), ','.join(map(str, cpus))]
        work = subprocess.Popen(command, env=env, cwd=directory, stdin=subprocess.PIPE, text=True,
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            yield work, folder / 'output.json'
        finally:
            with contextlib.suppress(BrokenPipeError):
                work.stdin.close()
            if work.poll() is None:
                work.terminate()
                try:
                    work.wait(timeout=4)
                except subprocess.TimeoutExpired:
                    work.kill()
                    work.wait()


def complete(job, meter, update, alive):
    """A pressure event returns the unscored take and preserves the best."""
    if not valid(job, meter) or not alive():
        return 'release'
    with child(job, meter.allowed[:job['requires']['cores']]) as (work, output):
        checkpoint = time.monotonic()
        sample = checkpoint + SAMPLE
        while True:
            status('running', meter, job)
            work.stdin.write(json.dumps(dict(index=job['index'], best=job['best'])) + '\n')
            work.stdin.flush()
            while not output.exists():
                if work.poll() is not None:
                    return 'error'
                if time.monotonic() >= sample:
                    if not alive() or meter.sample().pressure():
                        return 'release'
                    sample = time.monotonic() + SAMPLE
                if time.monotonic() - checkpoint >= PULSE:
                    if update('pulse')['state'] != 'claimed':
                        return None
                    checkpoint = time.monotonic()
                time.sleep(.15)
            if not alive():
                return 'release'
            if output.stat().st_size > 2 ** 21:
                return 'error'
            result = json.loads(output.read_text())
            output.unlink()
            reply = update('submit', **result)
            if reply['state'] != 'claimed':
                return None
            job.update(reply)
            checkpoint = time.monotonic()
            if checkpoint >= sample:
                if meter.sample().pressure():
                    return 'release'
                sample = time.monotonic() + SAMPLE


def work_once(key, meter, alive):
    response = send(key, 'claim', meter.request(list(RECIPES), PROGRAMS))
    job = response.get('task')
    if not job:
        status(response.get('wait', 'empty'), meter)
        return POLL

    def update(action, **fields):
        return send(key, 'update', dict(fields, action=action, id=job['id'], lease=job['lease']))

    action = 'release'
    try:
        action = complete(job, meter, update, alive)
    except (Rejected, ValueError, KeyError, OSError):
        action = 'error'
    finally:
        if action:
            update(action)
    status(action or 'finished', meter, job)
    return POLL if action else SAMPLE


def supervise(parent, key):
    def alive():
        return running(parent) and active()

    meter = None
    next_offer = 0
    while running(parent):
        try:
            if not active():
                status('paused')
                meter = None
            elif meter is None:
                meter = Headroom(BASE)
                if not next_offer:
                    status('measuring')
            else:
                meter.sample()
                if len(meter.history) == meter.history.maxlen and time.monotonic() >= next_offer:
                    delay = work_once(key, meter, alive)
                    next_offer = time.monotonic() + delay
                    meter = None
        except (Disconnected, Rejected, OSError, ValueError, KeyError) as exc:
            status('retry', reason=type(exc).__name__)
            next_offer = time.monotonic() + POLL
            meter = None
        time.sleep(SAMPLE)
    status('stopped')


def main():
    import fcntl

    key = os.environ.pop('HELPER_KEY', '')
    if not key or len(sys.argv) != 2 or not sys.argv[1].isdecimal():
        return 2
    os.umask(0o077)
    os.nice(15)
    if shutil.which('ionice'):
        subprocess.run(['ionice', '-c', '3', '-p', str(os.getpid())], check=False)
    with (BASE / 'worker.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return 0

        def stop(*_):
            raise SystemExit(0)

        for event in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT):
            signal.signal(event, stop)
        pid = BASE / 'worker.pid'
        pid.write_text(str(os.getpid()))
        try:
            supervise(int(sys.argv[1]), key)
        finally:
            pid.unlink(missing_ok=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())

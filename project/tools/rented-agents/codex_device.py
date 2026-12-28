"""One owner-initiated Codex session per rental. Only the one-time prompt reaches Fleet."""
import queue
import re
import subprocess
import threading
import time

import manage

_BUSY = set()
_LOCK = threading.Lock()
_ANSI = re.compile(rb'\x1b\[[0-9;]*m')
_CODE = re.compile(rb'[A-Z0-9]{3,6}-[A-Z0-9]{3,6}')
_DEVICE = b'https://auth.openai.com/codex/device'


def watch(process, report):
    """Discard SSH and npm output. Recognise the prompt from the Codex CLI only."""
    link = prompt = sent = False
    problem = 'failed'
    while line := process.stdout.readline(2048):
        line = _ANSI.sub(b'', line).strip()
        if line == _DEVICE:
            link = True
        elif link and b'enter this one-time code' in line.lower():
            prompt = True
        elif prompt and line:
            if not sent and _CODE.fullmatch(line):
                report('waiting', line.decode('ascii'))
                sent = True
            prompt = False
        elif b'ETIMEDOUT' in line or b'EAI_AGAIN' in line:
            problem = 'network'
        elif b'sign-in is already open' in line:
            problem = 'busy'
        elif b'enable device code' in line.lower() or b'login is not enabled' in line.lower():
            problem = 'disabled'
    status = process.wait()
    if status == 0:
        # The remote script runs "codex login status" before returning success.
        report('approved')
    else:
        report('expired' if status == 124 and sent else problem)


def connect(mid, report, cancelled):
    try:
        machine = next(iter(manage.chosen({mid})), None)
        if not machine or machine.get('actual_status') != 'running' or not machine.get('ssh_host'):
            return report('unavailable')
        if cancelled.is_set():
            return
        _, host, port, path = manage.fleet['prepare_codex'](machine)
        if cancelled.is_set() or manage.settings()['model'] != 'astra':
            return report('unavailable')
        report('connecting')
        # A dedicated PTY ends the login on disconnect. Never pass a password or forward the SSH agent.
        args = ['ssh', *manage.fleet['LOGIN_SSH'].split(), '-tt', '-p', port, 'root@' + host, 'bash', path, 'device']
        with subprocess.Popen(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)) as process:
            def stop():
                cancelled.wait()
                if process.poll() is None:
                    process.kill()

            threading.Thread(target=stop, daemon=True).start()
            try:
                watch(process, report)
            finally:
                cancelled.set()
    except Exception:
        report('failed')


def run(mid, send, timeout=840):
    """Stream prompt updates over the initiating POST only. Closing it cancels SSH."""
    with _LOCK:
        busy = mid in _BUSY
        if not busy:
            _BUSY.add(mid)
    if busy:
        return send({'state': 'busy'})
    cancelled = threading.Event()
    updates = queue.SimpleQueue()

    def report(state, code=None):
        updates.put({'state': state, **({'code': code} if code else {})})

    try:
        send({'state': 'preparing'})
        worker = threading.Thread(target=connect, args=(mid, report, cancelled), daemon=True)
        worker.start()
        end = time.monotonic() + timeout
        while time.monotonic() < end:
            try:
                update = updates.get(timeout=3)
            except queue.Empty:
                send({'state': 'heartbeat'})
                continue
            send(update)
            if update['state'] not in ('connecting', 'waiting'):
                return
        send({'state': 'expired'})
    finally:
        cancelled.set()
        with _LOCK:
            _BUSY.discard(mid)

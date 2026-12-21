import os
import sys
import socket
import subprocess
import time
import signal
from urllib.request import urlopen
from storage import ROOT, MAIN
from jobs import BudgetReached, register, work, snapshot


def reserve(db, lease, port):
    with db, socket.socket() as sock:
        db.execute("begin immediate")
        if db.execute("select 1 from agents where port=?", (port,)).fetchone():
            return False
        try:
            sock.bind(("127.0.0.1", port))
        except OSError:
            return False
        return (
            db.execute("update agents set port=? where lease=?", (port, lease)).rowcount
            == 1
        )


def start_server(db, lease, cfg):
    reserved = set(cfg["reserved_ports"])
    if os.path.exists("/run/codex"):
        reserved.update(
            [22, 8000, 8001, 8080, 8081, 8082, 8083, 8085, 9222, 31460, 50002]
        )
    if not (ROOT / "node_modules/vite/bin/vite.js").exists():
        raise ValueError("Run npm ci in the worker checkout")
    for port in range(cfg["dev_server_base_port"], cfg["dev_server_max_port"] + 1):
        if port in reserved or not reserve(db, lease, port):
            continue
        url = f"http://127.0.0.1:{port}"
        proc = subprocess.Popen(
            [
                "node",
                "node_modules/vite/bin/vite.js",
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
                "--strictPort",
            ],
            cwd=ROOT,
        )
        try:
            for i in range(1200):
                time.sleep(0.25)
                if proc.poll() is not None:
                    break
                if i % 20 == 0:
                    with db:
                        db.execute("begin immediate")
                        work(db, lease, "heartbeat")
                try:
                    with urlopen(url + "/@vite/client", timeout=1) as response:
                        if response.status != 200:
                            continue
                except OSError:
                    continue
                time.sleep(0.2)
                if proc.poll() is None:
                    with db:
                        db.execute(
                            "update agents set url=? where lease=?", (url, lease)
                        )
                    return proc, url
        except BaseException:
            terminate(proc)
            raise
        terminate(proc)
    raise ValueError("No available server")


def terminate(proc):
    if proc and proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def launch(db, run, agent, *command):
    if ROOT == MAIN:
        raise ValueError("Launch in a separate git worktree")
    if not command:
        raise ValueError("Supply worker command")

    def interrupt(*args):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, interrupt)
    with db:
        db.execute("begin immediate")
        lease = register(db, run, agent, str(ROOT))
    cfg = snapshot(db, run, agent)
    server = child = indexer = None
    try:
        env = dict(os.environ, SCENE_LEASE=lease)
        for key, folder in [
            ("TMPDIR", "tmp"),
            ("SCENE_BROWSER", "browser"),
            ("SCENE_SCREENSHOTS", "screenshots"),
        ]:
            path = ROOT / ".local" / folder
            path.mkdir(parents=True, exist_ok=True)
            env[key] = str(path)
        server, url = start_server(db, lease, cfg)
        print(url, flush=True)
        scene, workflow = db.execute(
            "select scene,workflow from runs where id=?", (run,)
        ).fetchone()
        if workflow in ("research", "cutouts", "refine"):
            indexer = subprocess.Popen(
                [
                    sys.executable,
                    str(ROOT / "tools/workflow/scene.py"),
                    "index",
                    scene,
                    "watch",
                ],
                env=env,
            )
        child = subprocess.Popen(command, env=dict(env, SCENE_URL=url))
        while child.poll() is None:
            if server.poll() != None:
                raise ValueError("Server stopped")
            try:
                with db:
                    db.execute("begin immediate")
                    interval = work(db, lease, "heartbeat")
            except BudgetReached as exc:
                print(f"{exc}. Save results and exit within 30 seconds.", flush=True)
                try:
                    return child.wait(timeout=30)
                except subprocess.TimeoutExpired:
                    raise exc
            try:
                child.wait(timeout=interval)
            except subprocess.TimeoutExpired:
                pass
        return child.returncode
    finally:
        terminate(indexer)
        terminate(child)
        terminate(server)
        with db:
            db.execute("begin immediate")
            if db.execute("select 1 from agents where lease=?", (lease,)).fetchone():
                work(db, lease, "leave")

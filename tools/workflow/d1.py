"""Preview each command in a disposable D1 binding. Publish writes in one guarded batch."""
import atexit
import json
import math
import os
from pathlib import Path
import re
import subprocess
import threading
import service

HERE = Path(__file__).resolve().parent
SCHEMA = (HERE / "schema.sql").read_text()
# Large tables that no scene command needs. Read them with service.query.
SKIPPED = {"placement_checks"}
TABLES = [t for t in re.findall(r'^CREATE TABLE "?([a-z_]+)', SCHEMA, re.M) if t not in SKIPPED]
LOCK = threading.RLock()
process = None
current = None


class Conflict(ValueError):
    pass


class Constraint(ValueError):
    pass


def stop():
    global process, current
    with LOCK:
        if process:
            process.communicate()
            process = None
        # The cached revision or sandbox belongs to the discarded binding.
        current = None


atexit.register(stop)


def preview(**request):
    global process
    if not process:
        process = subprocess.Popen(
            ["node", str(HERE / "preview.mjs")], stdin=subprocess.PIPE,
            stdout=subprocess.PIPE, text=True, encoding="utf8",
            env={k: v for k, v in os.environ.items() if k.upper() in
                 ("SYSTEMROOT", "PATH", "TEMP", "TMP", "HOME", "USERPROFILE")},
        )
    print(json.dumps(request, separators=(",", ":")), file=process.stdin, flush=True)
    reply = json.loads(process.stdout.readline())
    if "error" in reply:
        raise Constraint(reply["error"])
    return reply


class Row(tuple):
    def __new__(cls, names, values):
        obj = super().__new__(cls, values)
        obj.names = names
        return obj

    def keys(self):
        return self.names

    def __getitem__(self, key):
        return super().__getitem__(self.names.index(key) if isinstance(key, str) else key)


class Result:
    def __init__(self, reply):
        self.rows = iter(Row(reply["columns"], r) for r in reply.get("rows", []))
        self.lastrowid = reply.get("last_row_id")
        self.rowcount = reply.get("changes", 0)

    def __iter__(self):
        return self.rows

    def fetchone(self):
        return next(self.rows, None)

    def fetchall(self):
        return list(self.rows)


def literal(value):
    # The REST batch endpoint accepts one script without parameter bindings.
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return str(int(value))
    if isinstance(value, (int, float)) and math.isfinite(value):
        return str(value)
    if isinstance(value, str):
        return "CAST(X'" + value.encode().hex() + "' AS TEXT)"
    raise ValueError("Invalid D1 parameter")


def statement(sql, params):
    pieces = sql.strip().rstrip(";").split("?")
    return pieces[0] + "".join(literal(v) + s for s, v in zip(pieces[1:], params, strict=True))


class Sandbox:
    """A test owns its binding and never sends requests to Cloudflare."""
    def __init__(self):
        self.log = []
        self.vectors = {}


class Connection:
    def __init__(self, sandbox=None):
        self.sandbox = sandbox
        self.active = False
        self.pending = []

    def start(self):
        global current
        if self.active:
            return
        LOCK.acquire()
        try:
            if self.sandbox:
                if current != self.sandbox:
                    preview(tables={})
                    for sql, params in self.sandbox.log:
                        preview(sql=sql, params=params)
                current = self.sandbox
            else:
                if isinstance(current, int):
                    rev = service.query("SELECT revision FROM scene_revision WHERE id=1")[0]["rows"][0][0]
                    if rev != current:
                        current = None
                if current is None or isinstance(current, Sandbox):
                    current = None
                    data = service.query(";".join(f"SELECT * FROM {t} ORDER BY rowid" for t in TABLES))
                    tables = {t: r["rows"] for t, r in zip(TABLES, data, strict=True)}
                    preview(tables=tables)
                    current = tables["scene_revision"][0][1]
                self.revision = current
            self.active = True
        except BaseException:
            LOCK.release()
            raise

    def execute(self, sql, params=()):
        if any(t in sql for t in SKIPPED):
            raise ValueError("Use service.query for " + ", ".join(sorted(SKIPPED)))
        self.start()
        op = sql.split()[0].lower()
        if op == "begin":
            return Result({})
        values = tuple(int(v) if isinstance(v, bool) else v for v in params)
        result = Result(preview(sql=sql, params=values))
        if op not in ("select", "pragma", "with") and result.rowcount:
            self.pending.append((sql, values))
        return result

    def executemany(self, sql, rows):
        for row in rows:
            self.execute(sql, row)

    def publish(self):
        # A stale revision violates the CHECK and the service rolls back the entire batch.
        guard = ("UPDATE scene_revision SET revision=CASE WHEN revision="
                 f"{self.revision} THEN revision+1 ELSE -1 END WHERE id=1")
        try:
            service.query(";\n".join([guard, *(statement(*q) for q in self.pending)]))
        except ValueError as exc:
            if "revision>=0" in str(exc):
                raise Conflict("The scene database changed. Retry the command.") from exc
            raise

    def finish(self, commit):
        global current
        if not self.active:
            return
        try:
            if self.pending:
                if not self.sandbox or not commit:
                    current = None
                if commit:
                    if self.sandbox:
                        self.sandbox.log.extend(self.pending)
                    else:
                        self.publish()
        finally:
            self.pending.clear()
            self.active = False
            LOCK.release()

    def commit(self):
        self.finish(True)

    def close(self):
        self.finish(False)

    def __enter__(self):
        return self

    def __exit__(self, kind, *_):
        self.finish(kind is None)

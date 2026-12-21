import hashlib
import json
import os
import sqlite3
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MAIN = Path(
    subprocess.check_output(
        ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
        cwd=ROOT,
        text=True,
    ).strip()
).parent
HOME = Path(os.getenv("SCENE_HOME", MAIN / "database")).resolve()
DB = HOME / "project.sqlite"
DEFAULTS = dict(
    max_agents=4,
    dev_server_base_port=8800,
    dev_server_max_port=8999,
    agent_heartbeat_seconds=30,
    stale_agent_timeout_seconds=300,
    max_concurrent_gpu_jobs=1,
    max_concurrent_blender_jobs=2,
    reserved_ports=[],
    desktop_fps=60,
    mobile_fps=30,
    desktop_p95_ms=20,
    mobile_p95_ms=40,
    worst_frame_ms=100,
    quality_target=90,
    strict_reviews=True,
    quality_criteria=[
        "scale",
        "construction",
        "materials",
        "wear",
        "reflections",
        "likeness",
        "color",
        "consistency",
    ],
    escalation_limit=2,
    stall_limit=3,
    retry_limit=0,
    time_seconds=0,
    spending_limit=0,
    workflows="setup research layout cutouts refine characters motion audio lighting optimize playtest".split(),
    image_model="facebook/dinov2-base",
    text_model="qwen3-embedding:0.6b",
    vision_model="agent",
    motion_model="MotionBricks",
    speech_model="Fish Audio",
    voice={},
    generation_model="",
)


def connect():
    HOME.mkdir(exist_ok=True, parents=True, mode=0o700)
    db = sqlite3.connect(DB, timeout=30)
    db.row_factory = sqlite3.Row
    db.execute("pragma foreign_keys=on")
    db.execute("pragma journal_mode=wal")
    return db


def init(db):
    for name in "references cutouts models textures renders characters motions audio lighting reviews".split():
        (HOME / name).mkdir(exist_ok=True)
    for file in sorted(HERE.glob("[0-9]*.sql")):
        version = int(file.stem)
        db.execute("begin immediate")
        if db.execute("pragma user_version").fetchone()[0] < version:
            statement = ""
            for line in file.read_text().splitlines(True):
                statement += line
                if sqlite3.complete_statement(statement):
                    db.execute(statement)
                    statement = ""
            if statement.strip():
                raise ValueError(file)
            db.execute(f"pragma user_version={version}")
        db.commit()
    with db:
        db.executemany(
            "insert or ignore into settings values('global','*',?,?)",
            [(k, json.dumps(v)) for k, v in DEFAULTS.items()],
        )


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def asset(db, path):
    if not path:
        return None
    path = Path(path).resolve()
    key = (
        "@/" + str(path.relative_to(HOME))
        if path.is_relative_to(HOME)
        else str(path.relative_to(MAIN))
    )
    sha = digest(path) if path.is_file() else None
    aid = hashlib.sha256(key.encode()).hexdigest()[:24]
    db.execute(
        """insert into assets(id,path,hash,status) values(?,?,?,?)
 on conflict(path) do update set hash=excluded.hash,version=version+1,status=excluded.status,
 updated=CURRENT_TIMESTAMP where hash is not excluded.hash or status!='ready'""",
        (aid, key, sha, "ready" if sha else "missing"),
    )
    return aid


def locate(key):
    return HOME / key[2:] if key.startswith("@/") else MAIN / key


def export(db):
    db.execute("begin")
    result = {}
    for (table,) in db.execute(
        "select name from sqlite_master where type='table' order by name"
    ):
        if table in ("embeddings", "queue", "index_jobs"):
            continue
        rows = [
            dict(row) for row in db.execute(f'select * from "{table}" order by rowid')
        ]
        if table == "agents":
            for row in rows:
                row.pop("lease")
        result[table] = rows
    return result


def audit(db):
    return dict(
        integrity=[r[0] for r in db.execute("pragma integrity_check")],
        foreign_keys=[
            dict(table=t, rowid=r, parent=p, constraint=k)
            for t, r, p, k in db.execute("pragma foreign_key_check")
        ],
    )


def copy(source, dest, unverified=False):
    if dest.exists():
        raise ValueError("Use a new destination")
    from contextlib import closing

    with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True)) as src:
        fd = os.open(dest, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        os.close(fd)
        try:
            with closing(sqlite3.connect(dest)) as out:
                src.backup(out)
                check = audit(out)
                if unverified:
                    return check
                if check["integrity"] != ["ok"] or check["foreign_keys"]:
                    raise ValueError(
                        "Invalid backup. Run audit. " + json.dumps(check)[:800]
                    )
        except BaseException:
            dest.unlink(missing_ok=True)
            raise

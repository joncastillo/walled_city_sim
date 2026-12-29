import hashlib
import json
import os
import service
import d1
import tempfile
import subprocess
from pathlib import Path, PureWindowsPath

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MAIN = Path(
    subprocess.check_output(
        ["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
        cwd=ROOT,
        text=True,
    ).strip()
).parent
PROJECT = MAIN / "project" if (MAIN / "project/docs").is_dir() else MAIN
HOME = Path(os.getenv("SCENE_HOME", MAIN / "database")).resolve()
SANDBOX = None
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
    require_target=False,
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
    workflows="setup research layout cutouts refine characters motion audio lighting optimize playtest feedback".split(),
    image_model="facebook/dinov2-base",
    text_model="qwen3-embedding:0.6b",
    vision_model="agent",
    motion_model="MotionBricks",
    speech_model="Fish Audio",
    voice={},
    generation_model="",
)


def connect():
    return d1.Connection(SANDBOX)


def init(db):
    for name in "references cutouts models textures renders characters motions audio lighting reviews".split():
        (HOME / name).mkdir(exist_ok=True, parents=True)
    if not db.sandbox:
        exists = service.query("SELECT name FROM pragma_table_list WHERE name='scene_revision'")
        if not exists[0]["rows"]:
            service.query(d1.SCHEMA + "INSERT INTO scene_revision VALUES(1,0)")
    if not db.execute("select 1 from index_versions where kind='vision' and model='agent'").fetchone():
        db.execute("insert into index_versions values('vision','agent','agent-caption-v1')")
    if not db.execute("select count(*) from settings").fetchone()[0]:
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
    private = path.is_relative_to(HOME.resolve())
    relative = path.relative_to(HOME.resolve() if private else MAIN)
    # Preserve the path spelling used for existing stable asset IDs on every OS.
    key = ("@/" if private else "") + str(PureWindowsPath(relative))
    sha = digest(path) if path.is_file() else None
    if sha and not db.sandbox and not db.execute(
        "select 1 from assets where hash=? and status='ready'", (sha,)
    ).fetchone():
        service.upload(path, sha)
    aid = hashlib.sha256(key.encode()).hexdigest()[:24]
    db.execute(
        """insert into assets(id,path,hash,status) values(?,?,?,?)
 on conflict(path) do update set hash=excluded.hash,version=version+1,status=excluded.status,
 updated=CURRENT_TIMESTAMP where hash is not excluded.hash or status!='ready'""",
        (aid, key, sha, "ready" if sha else "missing"),
    )
    return aid


def locate(key, sha=None, fetch=True):
    base = HOME if key.startswith("@/") else MAIN
    relative = (key[2:] if key.startswith("@/") else key).replace("\\", "/")
    path = (base / relative).resolve()
    if not path.is_relative_to(base.resolve()):
        raise ValueError("Invalid asset path")
    if base == MAIN and not path.is_file() and PROJECT != MAIN:
        moved = (PROJECT / relative).resolve()
        if moved.is_relative_to(PROJECT.resolve()) and moved.is_file():
            path = moved
    if SANDBOX or path.is_file():
        return path
    if not sha:
        with connect() as db:
            row = db.execute("select hash from assets where path=?", (key,)).fetchone()
            if not row or not row[0]:
                return path
            sha = row[0]
    if len(sha) != 64 or any(c not in "0123456789abcdef" for c in sha):
        raise ValueError("Invalid asset digest")
    cache = HOME / "cache" / (sha + path.suffix)
    if not fetch or cache.is_file():
        return cache
    data = service.download(sha)
    cache.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.NamedTemporaryFile(dir=cache.parent, delete=False) as tmp:
        tmp.write(data)
    Path(tmp.name).replace(cache)
    return cache


def export(db):
    db.execute("begin")
    result = {}
    for table in sorted(d1.TABLES):
        if table in ("embeddings", "queue", "index_jobs", "scene_revision"):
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
    if db.sandbox:
        return {"foreign_keys": [list(r) for r in db.execute("pragma foreign_key_check")]}
    check = service.query("pragma foreign_key_check")[0]
    return {"foreign_keys": [dict(zip(check["columns"], row)) for row in check["rows"]]}

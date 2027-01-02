"""Serve the scene records, files and vectors over HTTP with a username and password.

POST /raw                      {"sql": "..."}, one SQLite transaction, D1 raw response shape
POST /maps/NAME/raw            same request for a separately installed map
PUT or GET /files/SHA256       file bytes, checked against their name
POST /vectors/KIND/upsert      {"entries": [[digest, vector], ...]}
POST /vectors/KIND/nearest     {"vector": [...], "count": 10}
POST /vectors/KIND/get         {"digest": "..."}
GET /review/                   private review page built by the review container
PUT /worker-patches/ID/NAME    a rented worker's unmerged work, sent with the worker key alone
GET /worker-patches            the patch files held, by machine (home address only)
GET /worker-patches/ID/NAME    one patch file (home address only)

Qdrant holds the vectors on a private Docker network without a public port.
"""
import base64
import gzip
import hashlib
import json
import mimetypes
import os
import re
import secrets
import shutil
import sqlite3
import sys
import tempfile
import threading
import time
import uuid
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen

LIMIT = 32 * 1024 * 1024
FILE_LIMIT = 1024 * 1024 * 1024
SPARE = 2 * 1024 * 1024 * 1024
# A rented worker's commits as a Git bundle, or its unsaved edits as a zipped diff, named by the time it was made.
PATCH = "/worker-patches/([0-9]{5,12})/([0-9]{8}-[0-9]{6}\\.(?:bundle|diff\\.gz))"
PATCH_LIMIT = 96 * 1024 * 1024      # the tunnel passes no more than about 100 MB
PATCHES_KEPT = 30      # a worker sends one after every finished task
SIZES = {"image": 768, "text": 1024}
WRITING = threading.Lock()
MAP_ID = r"[a-z0-9][a-z0-9-]{0,63}"


def map_files(database):
    """Expose only installed SQLite files in the private map folder."""
    folder = Path(database).parent / "maps"
    if folder.is_symlink():
        raise ValueError("Check the map folder")
    for path in sorted(folder.glob("*.sqlite")):
        if not re.fullmatch(MAP_ID,path.stem) or path.is_symlink() or not path.is_file():
            raise ValueError("Check the map file")
        yield path.stem,path


def include_maps(database,copy):
    """Keep older backup readers working. Only the backup copy contains embedded snapshots."""
    installed = dict(map_files(database))
    required = Path(database).with_name("required-maps.txt")
    expected = set(required.read_text(encoding="ascii").split()) if required.exists() else set()
    # A copy restored by an older client can still have the archive table.
    if copy.execute("select 1 from sqlite_master where type='table' and name='map_snapshots'").fetchone():
        expected.update(row[0] for row in copy.execute("select name from map_snapshots"))
    missing = expected - installed.keys()
    if missing:
        raise ValueError("Missing required map: " + ", ".join(sorted(missing)))
    for name,path in installed.items():
        with closing(sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True,timeout=60)) as live, \
                closing(sqlite3.connect(":memory:")) as snap:
            live.backup(snap)
            if (not snap.execute("select 1 from sqlite_master where type='table'").fetchone() or
                    snap.execute("pragma quick_check").fetchone()!=("ok",) or snap.execute("pragma foreign_key_check").fetchone()):
                raise ValueError("Map integrity check failed for "+name)
            data = snap.serialize()
        with copy:
            copy.execute("""create table if not exists map_snapshots(
                         name text primary key,digest text not null,records blob not null)""")
            copy.execute("insert or replace into map_snapshots values(?,?,?)",(name,hashlib.sha256(data).hexdigest(),data))


def snapshot(database, destination):
    """Use the same checked records for the daily, PC and off-site copies."""
    uri = Path(database).resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True, timeout=60)) as live, closing(sqlite3.connect(destination)) as copy:
        live.backup(copy)
        if (not copy.execute("select 1 from scenes").fetchone() or
                copy.execute("pragma quick_check").fetchone() != ("ok",) or copy.execute("pragma foreign_key_check").fetchone()):
            raise ValueError("Scene records failed the backup check")
        include_maps(database, copy)


def guard(action, *_):
    # A request must not reach other files.
    return sqlite3.SQLITE_DENY if action in (sqlite3.SQLITE_ATTACH, sqlite3.SQLITE_DETACH) else sqlite3.SQLITE_OK


def connect(path):
    db = sqlite3.connect(path, timeout=30, isolation_level=None)
    db.execute("PRAGMA foreign_keys=ON")
    db.set_authorizer(guard)
    return db


def statements(script):
    pending = ""
    for piece in script.split(";"):
        pending += piece + ";"
        if sqlite3.complete_statement(pending):
            if pending.strip(" \r\n\t;"):
                yield pending
            pending = ""
    if pending.strip(" \r\n\t;"):
        raise ValueError("Incomplete SQL statement")


def execute(path, script):
    results = []
    with WRITING, closing(connect(path)) as db:
        db.execute("BEGIN IMMEDIATE")
        try:
            for sql in statements(script):
                cursor = db.execute(sql)
                columns = [c[0] for c in cursor.description or ()]
                results.append({"results": {"columns": columns, "rows": cursor.fetchall()}})
            db.execute("COMMIT")
        except BaseException:
            if db.in_transaction:
                db.execute("ROLLBACK")
            raise
    return results


def load(path, dump):
    """Create the database from a D1 export. Refuse to replace an existing one."""
    if Path(path).exists():
        raise ValueError(f"{path} already exists")
    partial = Path(str(path) + ".partial")
    partial.unlink(missing_ok=True)
    with closing(sqlite3.connect(partial, isolation_level=None)) as db:
        db.executescript("BEGIN;" + Path(dump).read_text(encoding="utf8") + ";COMMIT;")
        broken = db.execute("PRAGMA foreign_key_check").fetchall()
        if broken or db.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
            raise ValueError(f"Import failed its checks: {broken[:5]}")
    partial.rename(path)


def backup(path, folder, keep=14):
    folder = Path(folder)
    target = folder / time.strftime("scenes-%Y%m%d.sqlite.gz", time.gmtime())
    if target.exists():
        return
    # Keep temporary SQLite pages on the larger data disk. Check the compressed
    # file before rotating a single day on the smaller internal disk.
    with tempfile.TemporaryDirectory(dir=Path(path).parent) as work, tempfile.TemporaryDirectory(dir=folder) as staging:
        raw, packed = Path(work) / "records.sqlite", Path(staging) / target.name
        snapshot(path, raw)
        with raw.open("rb") as source, gzip.open(packed, "wb", compresslevel=6) as dest:
            shutil.copyfileobj(source, dest)
        with raw.open("rb") as source, gzip.open(packed, "rb") as check:
            if hashlib.file_digest(source, "sha256").digest() != hashlib.file_digest(check, "sha256").digest():
                raise ValueError("Daily backup failed its checksum")
        packed.replace(target)
    copies = sorted(p for p in folder.glob("scenes-*.sqlite.gz") if re.fullmatch(r"scenes-[0-9]{8}\.sqlite\.gz", p.name))
    for old in copies[:-keep]:
        old.unlink()


def mirror(files, folder):
    """Copy new files to the other disk while it has room. Names are hashes, so files never change."""
    target = Path(folder) / "files"
    target.mkdir(exist_ok=True)
    for source in Path(files).glob("[0-9a-f]*"):
        copy = target / source.name
        if copy.exists():
            continue
        if shutil.disk_usage(target).free < SPARE + source.stat().st_size:
            raise OSError("The backup disk is nearly full. New files are not copied.")
        partial = target / ".partial"
        shutil.copyfile(source, partial)
        partial.rename(copy)


def backups(path, files, folder):
    while True:
        try:
            backup(path, folder)
            mirror(files, folder)
        except (OSError, EOFError, sqlite3.Error, ValueError) as error:
            print("Backup failed:", error, file=sys.stderr, flush=True)
        time.sleep(3600)


def qdrant(method, path, body=None):
    base = os.environ.get("SCENE_VECTOR_URL", "http://kowloon-qdrant:6333")
    data = None if body is None else json.dumps(body).encode()
    request = Request(base + path, data, {"Content-Type": "application/json"}, method=method)
    with urlopen(request, timeout=60) as response:
        return json.load(response)["result"]


def collection(kind):
    path = "/collections/scene-" + kind
    try:
        qdrant("GET", path)
    except HTTPError as error:
        if error.code != 404:
            raise
        try:
            qdrant("PUT", path, {"vectors": {"size": SIZES[kind], "distance": "Cosine"}})
        except HTTPError as conflict:
            if conflict.code != 409:  # Another request created it first.
                raise
    return path + "/points"


def vectors(kind, action, body):
    points = collection(kind)
    if action == "upsert":
        # Qdrant IDs are UUIDs. The payload keeps the full digest.
        entries = [{"id": str(uuid.UUID(digest[:32])), "vector": vector, "payload": {"digest": digest}}
                   for digest, vector in body["entries"]]
        qdrant("PUT", points + "?wait=true", {"points": entries})
        return len(entries)
    if action == "get":
        found = qdrant("POST", points, {"ids": [str(uuid.UUID(body["digest"][:32]))], "with_vector": True})
        return found[0]["vector"] if found else None
    found = qdrant("POST", points + "/search",
                   {"vector": body["vector"], "limit": min(body["count"], 1000), "with_payload": True})
    return {match["payload"]["digest"]: match["score"] for match in found}


class Handler(BaseHTTPRequestHandler):
    timeout = 60
    patches_readable = True

    def reply(self, status, body):
        data = json.dumps(body, separators=(",", ":")).encode()
        self.send_response(status)
        if "gzip" in self.headers.get("Accept-Encoding", ""):
            data = gzip.compress(data, 1)
            self.send_header("Content-Encoding", "gzip")
        if status == 401:
            self.send_header("WWW-Authenticate", 'Basic realm="scenes"')
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "private, no-store")
        self.end_headers()
        self.wfile.write(data)

    def fail(self, status, message):
        self.reply(status, {"success": False, "errors": [{"message": message}]})

    def allowed(self):
        # Browsers remember the login, so refuse writes sent by any web page.
        if self.command != "GET" and "Origin" in self.headers:
            return self.fail(403, "Browser writes are not allowed")
        given = self.headers.get("Authorization", "").encode()
        if any([secrets.compare_digest(given, known) for known in self.server.credentials]):
            return True
        self.fail(401, "Check SCENE_DB_USER and SCENE_DB_PASSWORD")

    def size(self, limit):
        size = int(self.headers.get("Content-Length", 0))
        if 0 <= size <= limit:
            return size
        self.fail(413, "Request is too large")

    def worker(self):
        """True for the key the rented workers hold. It adds patch files and opens nothing else."""
        key = self.server.worker_key
        if key and secrets.compare_digest(self.headers.get("Authorization", "").encode(), key):
            return True
        self.fail(401, "Check the worker key")

    def keep_patch(self):
        """Store one patch file from a rented worker and drop that machine's oldest ones."""
        match = re.fullmatch(PATCH, self.path)
        if not match:
            return self.fail(404, "Not found")
        if not self.worker() or (left := self.size(PATCH_LIMIT)) is None:
            return
        folder = self.server.patches / match[1]
        folder.mkdir(parents=True, exist_ok=True)
        if shutil.disk_usage(folder).free < SPARE + left:
            return self.fail(507, "The disk is nearly full")
        with tempfile.NamedTemporaryFile(dir=folder, prefix=".upload-", delete=False) as partial:
            while left and (chunk := self.rfile.read(min(left, 1 << 20))):
                partial.write(chunk)
                left -= len(chunk)
        if left:
            os.unlink(partial.name)
            return self.fail(400, "The upload stopped early")
        os.replace(partial.name, folder / match[2])
        # Each bundle holds everything the machine has not merged, so the newest of each kind are enough.
        for kind in (".bundle", ".diff.gz"):
            for old in sorted(p for p in folder.iterdir() if p.name.endswith(kind) and not p.name.startswith("."))[:-PATCHES_KEPT]:
                old.unlink()
        self.reply(200, {"success": True, "errors": []})

    def patches(self, page):
        """List the patch files, or send one. Only the home address reaches this."""
        if page == "/worker-patches":
            held = {folder.name: sorted([p.name, p.stat().st_size] for p in folder.iterdir() if not p.name.startswith("."))
                    for folder in sorted(self.server.patches.glob("*")) if folder.is_dir()}
            return self.reply(200, {"success": True, "errors": [], "result": held})
        match = re.fullmatch(PATCH, page)
        if not match:
            return self.fail(404, "Not found")
        self.send(self.server.patches / match[1] / match[2])

    def file(self):
        match = re.fullmatch("/files/([0-9a-f]{64})", self.path)
        if match:
            return self.server.files / match[1]
        self.fail(404, "Not found")

    def do_GET(self):
        if not self.allowed():
            return
        page = unquote(urlsplit(self.path).path)
        if page in ("/", "/review", "/review/"):
            self.send_response(302)
            self.send_header("Location", "/review/detail.html")
            self.send_header("Content-Length", "0")
            return self.end_headers()
        if page.startswith("/review/"):
            root = self.server.review.resolve()
            path = (root / page[len("/review/"):]).resolve()
            if not path.is_relative_to(root):
                return self.fail(404, "Not found")
            # These folders hold images named by their digest.
            fixed = path.parent.name in ("cloud", "small", "evidence")
            return self.send(path, mimetypes.guess_type(path.name)[0], fixed)
        if page.startswith("/worker-patches") and self.patches_readable:
            return self.patches(page)
        if path := self.file():
            self.send(path)

    def send(self, path, kind=None, fixed=False):
        try:
            source = path.open("rb")
        except OSError:
            return self.fail(404, "No such file")
        with source:
            self.send_response(200)
            self.send_header("Content-Type", kind or "application/octet-stream")
            self.send_header("Content-Length", str(os.fstat(source.fileno()).st_size))
            self.send_header("Cache-Control", "private, max-age=604800" if fixed else "private, no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            shutil.copyfileobj(source, self.wfile)

    def do_PUT(self):
        if self.path.startswith("/worker-patches/"):
            return self.keep_patch()
        if not self.allowed() or not (path := self.file()) or (left := self.size(FILE_LIMIT)) is None:
            return
        digest = hashlib.sha256()
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".upload-") as partial:
            while left and (chunk := self.rfile.read(min(left, 1 << 20))):
                partial.write(chunk)
                digest.update(chunk)
                left -= len(chunk)
            if left or digest.hexdigest() != path.name:
                return self.fail(400, "File does not match its digest")
            partial.flush()
            os.fsync(partial.fileno())
            if not path.exists():
                try:
                    os.link(partial.name, path)
                except FileExistsError:
                    pass
        self.reply(200, {"success": True, "errors": []})

    def do_POST(self):
        if not self.allowed():
            return
        match = re.fullmatch("/vectors/(image|text)/(upsert|nearest|get)", self.path)
        selected = re.fullmatch("/maps/("+MAP_ID+")/raw", self.path)
        if self.path != "/raw" and not match and not selected:
            return self.fail(404, "Not found")
        try:
            database = self.server.path
            if selected:
                database = dict(map_files(database)).get(selected[1])
                if not database:
                    return self.fail(404,"Map database is not installed")
            size = self.size(LIMIT)
            if size is None:
                return
            body = json.loads(self.rfile.read(size))
            result = vectors(*match.groups(), body) if match else execute(database, body["sql"])
        except HTTPError as error:
            return self.fail(400, error.read(500).decode(errors="replace"))
        except (URLError, TimeoutError):
            return self.fail(503, "The vector database is not available")
        except (sqlite3.Error, sqlite3.Warning, ValueError, KeyError, TypeError, AttributeError) as error:
            return self.fail(400, str(error))
        self.reply(200, {"success": True, "errors": [], "result": result})


class PublicHandler(Handler):
    """The review page alone, for the public address. It never serves or changes records.
    Rented workers can add patch files here with their own key; nobody can read them back."""
    failures = {}
    patches_readable = False

    def allowed(self):
        return self.limited(super().allowed)

    def worker(self):
        return self.limited(super().worker)

    def limited(self, check):
        # The tunnel sets this header. Slow down password guessing from one address.
        source = self.headers.get("CF-Connecting-IP", self.client_address[0])
        now = time.monotonic()
        recent = [t for t in self.failures.get(source, []) if now - t < 900]
        if len(recent) >= 10:
            return self.fail(429, "Too many attempts. Try again in 15 minutes.")
        if check():
            self.failures.pop(source, None)
            return True
        if "Authorization" in self.headers:
            if len(self.failures) > 10000:
                self.failures.clear()
            self.failures[source] = recent + [now]

    def file(self):
        self.fail(404, "Not found")

    def do_GET(self):
        # Leave plain HTTP before the browser asks for a password.
        if self.headers.get("X-Forwarded-Proto") == "http":
            self.send_response(301)
            self.send_header("Location", "https://" + self.headers.get("Host", "") + "/")
            self.send_header("Content-Length", "0")
            return self.end_headers()
        super().do_GET()

    def do_POST(self):
        self.fail(405, "This address is view only")

    def do_PUT(self):
        if self.path.startswith("/worker-patches/"):
            return self.keep_patch()
        self.fail(405, "This address is view only")


def serve(path, host="0.0.0.0", port=8787, handler=Handler):
    user, password = os.environ.get("SCENE_DB_USER"), os.environ.get("SCENE_DB_PASSWORD")
    if not user or not password:
        raise SystemExit("Set SCENE_DB_USER and SCENE_DB_PASSWORD")
    server = ThreadingHTTPServer((host, port), handler)
    server.daemon_threads = True
    server.path = path
    server.files = Path(path).parent / "files"
    server.files.mkdir(exist_ok=True)
    server.review = Path(os.environ.get("SCENE_REVIEW", Path(path).parent / "review"))
    server.patches = Path(path).parent / "worker-patches"
    server.patches.mkdir(exist_ok=True)
    # Without a key no worker can send anything.
    key = os.environ.get("SCENE_WORKER_KEY")
    server.worker_key = b"Bearer " + key.encode() if key else None
    # The optional second login is for people. Agents keep the first.
    logins = [(user, password)]
    second = os.environ.get("SCENE_DB_SECOND_USER"), os.environ.get("SCENE_DB_SECOND_PASSWORD")
    if all(second):
        logins.append(second)
    server.credentials = [b"Basic " + base64.b64encode(":".join(pair).encode()) for pair in logins]
    return server


if __name__ == "__main__":
    database = os.environ.get("SCENE_DB_FILE", "/data/scenes.sqlite")
    if sys.argv[1:2] == ["load"]:
        load(database, sys.argv[2])
    else:
        server = serve(database)
        if folder := os.environ.get("SCENE_DB_BACKUPS"):
            threading.Thread(target=backups, args=(database, server.files, folder), daemon=True).start()
        if port := os.environ.get("SCENE_PUBLIC_PORT"):
            public = serve(database, port=int(port), handler=PublicHandler)
            threading.Thread(target=public.serve_forever, daemon=True).start()
        server.serve_forever()

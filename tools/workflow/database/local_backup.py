"""Back up the scene database to a folder on this computer.

    python tools/workflow/database/local_backup.py --host USER@TX2_ADDRESS   first run, remembers the address
    python tools/workflow/database/local_backup.py                           later runs, saves only what changed
    python tools/workflow/database/local_backup.py --full                    start again with a full backup
    python tools/workflow/database/local_backup.py check                     read every backup and check it
    python tools/workflow/database/local_backup.py restore FOLDER [--at ZIP] rebuild the data in a new folder
    python tools/workflow/database/local_backup.py restore FOLDER --records FILE   daily or off-site records

The first zip is full. Each later one is a patch: the files that are new and the parts of the records that
changed since the zip before it. A patch needs every zip back to its full backup.
See docs/scene-database.md#copy-to-this-computer.
"""
import argparse
import gzip
import hashlib
import json
import re
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
import zipfile
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

ROOT = "/mnt/sda/kowloon-db"
FOLDER = "D:/backup"
NAME = "walled_city_db_"
SETTINGS = NAME + "settings.json"
KINDS = ("image", "text")
BLOCK = 16 * 1024
BATCH = 400
TRIES = 8

# SQLite makes the copy, so it is whole even while the database is in use.
# It runs in the container because the TX2's own SQLite is too old to read the records.
COPY = '''import os, sys
sys.path.insert(0, '/app')
from server import snapshot
made = "/data/local-backup-%d.sqlite" % os.getpid()
try:
    snapshot('/data/scenes.sqlite', made)
    with open(made, "rb") as source:
        while part := source.read(1 << 20):
            sys.stdout.buffer.write(part)
finally:
    if os.path.exists(made):
        os.unlink(made)
'''

# Qdrant has no published port, so the kowloon-db container asks it for a snapshot and passes it on.
VECTORS = '''import json, os, shutil, sys
from urllib.request import Request, urlopen
base = os.environ.get("SCENE_VECTOR_URL", "http://kowloon-qdrant:6333") + "/collections/scene-KIND/snapshots"
name = json.load(urlopen(Request(base, b"", method="POST"), timeout=300))["result"]["name"]
try:
    with urlopen(base + "/" + name, timeout=300) as source:
        shutil.copyfileobj(source, sys.stdout.buffer)
finally:
    urlopen(Request(base + "/" + name, method="DELETE"), timeout=60).read()
'''


class Remote:
    """The TX2 over SSH. It sometimes drops a new connection, so every step tries again."""

    def __init__(self, host):
        self.host = host

    def start(self, command):
        return subprocess.Popen(
            ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=20", "-o", "ServerAliveInterval=15", self.host, command],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def read(self, command, data=b""):
        for attempt in range(1, TRIES + 1):
            process = self.start(command)
            out, error = process.communicate(data)
            if process.returncode == 0:
                return out
            pause(attempt, error.decode(errors="replace"))

    def records(self):
        return self.read("docker exec -i kowloon-db python3 -", COPY.encode())

    def vectors(self, kind):
        return self.read("docker exec -i kowloon-db python3 -", VECTORS.replace("KIND", kind).encode())

    def extras(self):
        return self.read(f"tar -C {ROOT} -cf - extras")

    def names(self):
        found = self.read(f"ls -f {ROOT}/data/files").decode().split()
        return {name for name in found if re.fullmatch("[0-9a-f]{64}", name)}

    def files(self, names):
        """Yield each file as (name, bytes). A broken connection carries on with the files still missing."""
        left, failed = set(names), 0
        while left:
            before = len(left)
            process = self.start(f"tar -C {ROOT}/data/files -cf - -T -")
            wanted = "".join(name + "\n" for name in sorted(left)[:BATCH]).encode()
            # Another thread sends the list, so a full pipe cannot block both sides.
            threading.Thread(target=send, args=(process.stdin, wanted), daemon=True).start()
            try:
                with tarfile.open(fileobj=process.stdout, mode="r|") as archive:
                    for member in archive:
                        data = archive.extractfile(member).read()
                        left.discard(member.name)
                        yield member.name, data
            except (tarfile.TarError, OSError):
                pass  # The files that did arrive are kept. The rest stay in "left".
            finally:
                process.kill()
                error = process.communicate()[1]
            failed = 0 if len(left) < before else failed + 1
            if failed:
                pause(failed, error.decode(errors="replace"))


def send(pipe, data):
    try:
        with pipe:
            pipe.write(data)
    except OSError:
        pass  # The connection broke. The reader sees it too.


def pause(attempt, error):
    if attempt == TRIES:
        raise SystemExit("The TX2 did not answer properly: " + error.strip()[-500:])
    time.sleep(min(2 * attempt, 10))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blocks(data):
    return [sha(data[start:start + BLOCK])[:32] for start in range(0, len(data), BLOCK)]


def manifest(path):
    """What a backup holds, and an ID the next patch uses to name it."""
    with zipfile.ZipFile(path) as archive:
        raw = archive.read("manifest.json")
    return json.loads(raw), sha(raw)


def newest(folder):
    found = []
    for path in folder.glob(NAME + "*.zip"):
        try:
            found.append((manifest(path)[0]["made"], path))
        except (KeyError, ValueError, zipfile.BadZipFile):
            print("Skipped, not a readable backup:", path.name, file=sys.stderr)
    return max(found)[1] if found else None


def chain(path):
    """The full backup and every patch after it, up to this one."""
    found, wanted = [], None
    while True:
        if not path.exists():
            raise SystemExit(f"{path.name} is missing. {found[0].name if found else 'It'} needs it. Use --full to start again.")
        info, identity = manifest(path)
        if wanted and identity != wanted:
            raise SystemExit(f"{path.name} is not the backup that {found[0].name} was made from.")
        found.insert(0, path)
        if not info["base"]:
            return found
        path, wanted = path.with_name(info["base"]), info["base_id"]


def rebuild(paths):
    """The records as they were at the last of these backups."""
    data = bytearray()
    for path in paths:
        info = manifest(path)[0]["records"]
        with zipfile.ZipFile(path) as archive:
            if info["changed"] is None:
                data = bytearray(archive.read("scenes.sqlite"))
            else:
                patch = archive.read("scenes.patch")
                data = data[:info["size"]].ljust(info["size"], b"\0")
                at = 0
                for number in info["changed"]:
                    part = patch[at:at + BLOCK]
                    data[number * BLOCK:number * BLOCK + len(part)] = part
                    at += len(part)
        if sha(data) != info["sha256"]:
            raise SystemExit(f"The records in {path.name} are damaged.")
    return bytes(data)


def map_snapshots(db):
    if not db.execute("select 1 from sqlite_master where type='table' and name='map_snapshots'").fetchone():
        return
    for name,digest,data in db.execute("select name,digest,records from map_snapshots"):
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}",name) or sha(data)!=digest:
            raise ValueError("Invalid stored map or digest")
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder,"map.sqlite")
            path.write_bytes(data)
            with closing(sqlite3.connect(path)) as child:
                if (not child.execute("select 1 from sqlite_master where type='table'").fetchone() or
                        child.execute("pragma quick_check").fetchone()!=("ok",) or child.execute("pragma foreign_key_check").fetchone()):
                    raise ValueError("Invalid map snapshot "+name)
        yield name,data


def restore_maps(source, folder):
    """Restore alongside a new database. Refuse to overwrite a live map."""
    return checked_maps(source, folder)


def checked_maps(path, folder=None):
    with closing(sqlite3.connect(path.resolve().as_uri()+"?mode=ro", uri=True)) as db:
        if (not db.execute("select 1 from sqlite_master where type='table'").fetchone() or
                db.execute("pragma quick_check").fetchone() != ("ok",) or db.execute("pragma foreign_key_check").fetchone()):
            raise ValueError("Scene records failed the backup check")
        names = []
        for name, data in map_snapshots(db):
            if folder is not None:
                folder.mkdir(parents=True, exist_ok=True)
                with (folder / (name + ".sqlite")).open("xb") as dest:
                    dest.write(data)
            names.append(name)
        return sorted(names)


def check_records(data):
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder, "scenes.sqlite")
        path.write_bytes(data)
        return checked_maps(path)


def backup(remote, folder, full=False):
    """Write one zip. Returns its path, or None when nothing changed."""
    folder.mkdir(parents=True, exist_ok=True)
    base = None if full else newest(folder)
    old, identity = manifest(base) if base else (None, None)
    if base:
        chain(base)  # A patch on a broken chain could not be restored.
    # The records come first, so every file they name is already in the list that follows.
    records = remote.records()
    maps = check_records(records)
    if old and set(old.get("maps", ())) - set(maps):
        raise SystemExit("A map from the previous backup is missing. Check the database host.")
    names = remote.names()
    have = set(old["files"]) if old else set()
    if old and old["records"]["sha256"] == sha(records) and names == have and old.get("maps", []) == maps:
        print("Nothing changed since", base.name)
        return None
    parts = blocks(records)
    before = old["records"]["blocks"] if old else []
    changed = [n for n, part in enumerate(parts) if n >= len(before) or part != before[n]] if old else None
    while True:
        now = datetime.now(timezone.utc)
        path = folder / f"{NAME}{now.astimezone():%Y%m%d-%H%M%S}{'.patch' if old else ''}.zip"
        if not path.exists():
            break
        time.sleep(0.2)  # Names go by the second. Never replace an earlier backup.
    partial = path.with_name(path.name + ".partial")
    todo, damaged = names - have, []
    print(f"{'Patch' if old else 'Full backup'}: {len(todo)} files to copy", flush=True)
    try:
        with zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED, compresslevel=1) as archive:
            if old:
                archive.writestr("scenes.patch", b"".join(records[n * BLOCK:(n + 1) * BLOCK] for n in changed))
            else:
                archive.writestr("scenes.sqlite", records)
                archive.writestr("extras.tar", remote.extras())
                for kind in KINDS:
                    archive.writestr(f"vectors/scene-{kind}.snapshot", remote.vectors(kind))
            done, told = 0, time.monotonic()
            for name, data in remote.files(todo):
                if sha(data) == name:
                    archive.writestr("files/" + name, data)
                else:
                    damaged.append(name)
                done += 1
                if time.monotonic() - told > 10:
                    told = time.monotonic()
                    print(f"  {done} of {len(todo)} files", flush=True)
            archive.writestr("manifest.json", json.dumps({
                "format": 1, "made": now.isoformat(), "base": base.name if base else None, "base_id": identity,
                "records": {"size": len(records), "sha256": sha(records), "blocks": parts, "changed": changed},
                "files": sorted(names - set(damaged)), "damaged": damaged, "maps": maps}))
        partial.replace(path)
    finally:
        partial.unlink(missing_ok=True)
    print(f"Saved {path}, {path.stat().st_size / 2 ** 20:.1f} MB")
    for name in damaged:
        print("Not saved, damaged on the TX2:", name, file=sys.stderr)
    return path


def check(folder):
    """Read every zip and prove that each backup can be restored."""
    paths = sorted(path for path in folder.glob(NAME + "*.zip"))
    held = {}
    for path in paths:
        with zipfile.ZipFile(path) as archive:
            held[path] = {name[6:] for name in archive.namelist() if name.startswith("files/")}
            for name in archive.namelist():
                data = archive.read(name)  # This also checks the zip's own checksum.
                if name.startswith("files/") and sha(data) != name[6:]:
                    raise SystemExit(f"{name} in {path.name} is damaged.")
    for path in paths:
        needed = chain(path)
        info = manifest(path)[0]
        missing = set(info["files"]) - set().union(*(held[item] for item in needed))
        maps = check_records(rebuild(needed))
        if info.get("maps", maps) != maps:
            raise SystemExit(f"{path.name} has a different set of maps from its manifest.")
        if missing:
            raise SystemExit(f"{path.name} cannot be restored. {len(missing)} files are missing.")
        print("Good:", path.name, "scenes.sqlite", *maps)
    if not paths:
        raise SystemExit(f"No backups in {folder}")


def unpack(records, target, expected=None):
    """Extract a backup into a fresh data directory. Leave archive tables out of the running database."""
    if target.exists() and any(target.iterdir()):
        raise SystemExit(f"{target} is not empty")
    target.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target) as stage:
        data = Path(stage) / "data"
        data.mkdir()
        shared = data / "scenes.sqlite"
        shared.write_bytes(records)
        names = restore_maps(shared, data / "maps")
        if expected is not None and names != expected:
            raise ValueError("Backup map list does not match its manifest")
        if names:
            (data / "required-maps.txt").write_text("".join(name + "\n" for name in names), encoding="ascii")
            with closing(sqlite3.connect(shared)) as db:
                db.execute("drop table map_snapshots")
        data.rename(target / "data")
    print("Restored scenes.sqlite and", ", ".join(names) or "no separate maps")


def restore(path, target):
    """Restore the database, files, vectors and extras from a PC backup chain."""
    paths = chain(path)
    info = manifest(path)[0]
    unpack(rebuild(paths), target, info.get("maps"))
    files = target / "data" / "files"
    files.mkdir()
    wanted = set(info["files"])
    for item in paths:
        with zipfile.ZipFile(item) as archive:
            for name in archive.namelist():
                if name.startswith("files/") and name[6:] in wanted:
                    data = archive.read(name)
                    if sha(data) != name[6:]:
                        raise SystemExit(f"{name} in {item.name} is damaged.")
                    (files / name[6:]).write_bytes(data)
                    wanted.discard(name[6:])
                elif name == "extras.tar" or name.startswith("vectors/"):
                    archive.extract(name, target)
    if wanted:
        raise SystemExit(f"{len(wanted)} files are missing from the backups.")
    print(f"Restored {path.name} to {target}")


def main():
    parser = argparse.ArgumentParser(description="Back up the scene database to this computer.")
    parser.add_argument("action", nargs="?", choices=("backup", "check", "restore"), default="backup")
    parser.add_argument("target", nargs="?", type=Path, help="new folder for restore")
    parser.add_argument("--to", type=Path, default=Path(FOLDER), help=f"backup folder, {FOLDER} by default")
    parser.add_argument("--host", help="SSH address, USER@TX2_ADDRESS. Remembered in the backup folder")
    parser.add_argument("--full", action="store_true", help="make a full backup instead of a patch")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--at", help="restore this zip instead of the newest")
    source.add_argument("--records", type=Path, help="restore a daily or off-site .sqlite or .sqlite.gz file without media")
    options = parser.parse_args()
    if options.records:
        if options.action != "restore" or not options.target:
            parser.error("--records needs restore and a new folder")
        reader = gzip.open if options.records.suffix == ".gz" else open
        with reader(options.records, "rb") as records:
            return unpack(records.read(), options.target)
    if options.action == "check":
        return check(options.to)
    if options.action == "restore":
        path = options.to / options.at if options.at else newest(options.to)
        if not options.target or not path:
            parser.error("restore needs a new folder and at least one backup")
        return restore(path, options.target)
    settings = options.to / SETTINGS
    host = options.host or (json.loads(settings.read_text())["host"] if settings.exists() else None)
    if not host:
        parser.error("the first run needs --host USER@TX2_ADDRESS")
    backup(Remote(host), options.to, options.full)
    settings.write_text(json.dumps({"host": host}))


if __name__ == "__main__":
    main()

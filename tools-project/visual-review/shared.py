"""Share review attempts through the scene service, so every checkout and the hosted page agree."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools/workflow"))
import d1
import service

TABLE = """CREATE TABLE IF NOT EXISTS review_events(
 seq INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, event TEXT NOT NULL CHECK(json_valid(event)),
 created TEXT DEFAULT CURRENT_TIMESTAMP)"""


def images(event):
    return event.get("refs", []) + ([event["shot"]] if "shot" in event else [])


def publish(folder, events):
    """Upload the images first, then add the events. Known IDs keep their first version."""
    for event in events:
        if not event.get("id"):
            raise ValueError("Give each shared event a unique ID")
        for image in images(event):
            path = folder / image["src"]
            service.upload(path, path.stem)
    add = "INSERT OR IGNORE INTO review_events(id,event) VALUES(?,?)"
    service.query(";\n".join([TABLE] + [d1.statement(add, (e["id"], json.dumps(e))) for e in events]))


def fetch(folder):
    """Return the shared events with their images in the folder."""
    rows = service.query(TABLE + ";SELECT event FROM review_events ORDER BY seq")[1]["rows"]
    events = [json.loads(row[0]) for row in rows]
    (folder / "evidence").mkdir(parents=True, exist_ok=True)
    for event in events:
        for image in images(event):
            name = Path(image["src"]).name
            path = folder / "evidence" / name
            if not path.exists():
                data = service.download(path.stem)
                tmp = path.with_suffix(".tmp")
                tmp.write_bytes(data)
                tmp.replace(path)
    return events

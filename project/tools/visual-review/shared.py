"""Share review attempts through the scene service, so every checkout and the hosted page agree."""
import json
import re
import sys
from pathlib import Path

HOST = Path(__file__).resolve().parents[2]
WORKFLOW = HOST / "tools/workflow"
sys.path.insert(0, str(WORKFLOW if WORKFLOW.is_dir() else HOST.parent / "tools/workflow"))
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
            for file in filter(None, (image["src"], image.get("glb"))):
                path = folder / file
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
            # Older checkouts record the model path without uploading the file.
            if not re.fullmatch(r"evidence/[0-9a-f]{64}\.glb", image.get("glb", "")):
                image.pop("glb", None)
            for file in filter(None, (image["src"], image.get("glb"))):
                path = folder / "evidence" / Path(file).name
                if not path.exists():
                    data = service.download(path.stem)
                    tmp = path.with_suffix(".tmp")
                    tmp.write_bytes(data)
                    tmp.replace(path)
    return events

"""Generate searchable descriptions of distinct crops with local Ollama models."""
import base64
from io import BytesIO
import json
import sqlite3
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageOps

VISION = "qwen3-vl:8b-instruct"
TEXT = "qwen3-embedding:0.6b"
PROMPT = ("Describe the visible object in this crop in one short English sentence. "
          "Mention its shape, material, and arrangement. Do not guess its history.")


def api(endpoint, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    request = Request("http://127.0.0.1:11434/api/" + endpoint, data,
                      headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=300) as response:
        return json.load(response)


def version():
    models = {m["name"]: m["digest"] for m in api("tags")["models"]}
    for name in (VISION, TEXT):
        if name not in models:
            raise ValueError(f"Install the local Ollama model {name}")
    return json.dumps([models[VISION], models[TEXT], PROMPT])


def embed(text):
    values = api("embed", {"model": TEXT, "input": text})["embeddings"]
    array = np.asarray(values, dtype=np.float32)
    return array / np.linalg.norm(array, axis=1, keepdims=True)


def describe(path):
    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
        image.thumbnail((640, 640))
        buffer = BytesIO()
        image.save(buffer, format="JPEG", quality=90)
    answer = api("generate", {"model": VISION, "prompt": PROMPT,
                 "images": [base64.b64encode(buffer.getvalue()).decode()],
                 "stream": False, "options": {"temperature": 0, "num_ctx": 2048, "num_batch": 64, "num_predict": 64}})
    caption = answer["response"].strip()
    if not caption:
        raise ValueError(f"Empty caption for {path}")
    return caption


def generate(db):
    key = version()
    db.execute("CREATE TABLE IF NOT EXISTS captions (digest TEXT, version TEXT, caption TEXT, vector BLOB, PRIMARY KEY(digest,version))")
    rows = db.execute("SELECT record FROM studies ORDER BY id").fetchall()
    studies = (json.loads(record) for (record,) in rows)
    crops = {study["digest"]: study["crop"] for study in studies}
    cached = {r[0] for r in db.execute("SELECT digest FROM captions WHERE version=?", (key,))}
    missing = [(digest, path) for digest, path in crops.items() if digest not in cached]
    for start in range(0, len(missing), 4):
        batch = missing[start:start + 4]
        captions = [describe(path) for _, path in batch]
        with db:
            db.executemany("INSERT OR IGNORE INTO captions VALUES (?,?,?,?)", [
                (digest, key, caption, vector.tobytes())
                for (digest, _), caption, vector in zip(batch, captions, embed(captions))
            ])
        print(f"Captioned {start + len(batch)}/{len(missing)}", flush=True)
    print(f"{len(crops)} distinct crops, {len(missing)} new captions.")


def load(db, rows):
    key = version()
    try:
        records = {digest: (caption, np.frombuffer(vector, dtype=np.float32))
                   for digest, caption, vector in db.execute(
                       "SELECT digest,caption,vector FROM captions WHERE version=?", (key,))}
        captions, vectors = zip(*(records[r["digest"]] for r in rows))
    except (KeyError, sqlite3.OperationalError) as error:
        raise ValueError("Run captions to finish indexing these crops first") from error
    return captions, np.stack(vectors)

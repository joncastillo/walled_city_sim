"""Queue crops for the active Codex or Claude Code session and embed its captions."""
import json
import sqlite3
from urllib.request import Request, urlopen

import numpy as np
from pathlib import Path

TEXT = "qwen3-embedding:0.6b"
def api(endpoint, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    request = Request("http://127.0.0.1:11434/api/" + endpoint, data,
                      headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=300) as response:
        return json.load(response)


def version():
    models = {m["name"]: m["digest"] for m in api("tags")["models"]}
    if TEXT not in models:
        raise ValueError(f"Install the local Ollama model {TEXT}")
    return "agent-caption-v1:" + models[TEXT]


def embed(text):
    values = api("embed", {"model": TEXT, "input": text})["embeddings"]
    array = np.asarray(values, dtype=np.float32)
    return array / np.linalg.norm(array, axis=1, keepdims=True)


def review(db, answers=None):
    key = version()
    db.execute("CREATE TABLE IF NOT EXISTS agent_captions (digest TEXT, version TEXT, author TEXT, caption TEXT, vector BLOB, PRIMARY KEY(digest,version))")
    crops = {}
    for (record,) in db.execute("SELECT record FROM studies ORDER BY id"):
        study = json.loads(record)
        crops[study["digest"]] = study["crop"]
    if answers is None:
        cached = {row[0] for row in db.execute("SELECT digest FROM agent_captions WHERE version=?", (key,))}
        print(json.dumps([{"digest": digest, "crop": path} for digest, path in crops.items()
                          if digest not in cached], indent=2))
        return
    rows = json.loads(Path(answers).read_text(encoding="utf-8-sig"))
    if not isinstance(rows, list):
        raise ValueError("Expected a JSON array of caption records")
    pending = {}
    for row in rows:
        digest = row.get("digest")
        caption = row.get("caption", "")
        if digest not in crops or row.get("author") not in ("codex", "claude-code"):
            raise ValueError("Expected an indexed digest and author codex or claude-code")
        if not isinstance(caption, str) or not caption.strip():
            raise ValueError("Expected a nonempty caption")
        if digest in pending:
            raise ValueError(f"Duplicate caption for {digest}")
        pending[digest] = (row["author"], caption.strip())
    for digest, author, caption in db.execute("SELECT digest,author,caption FROM agent_captions WHERE version=?", (key,)):
        if pending.get(digest) == (author, caption):
            del pending[digest]
    if pending:
        vectors = embed([caption for _, caption in pending.values()])
        with db:
            db.executemany("INSERT OR REPLACE INTO agent_captions VALUES (?,?,?,?,?)", [
                (digest, key, author, caption, vector.tobytes())
                for (digest, (author, caption)), vector in zip(pending.items(), vectors, strict=True)
            ])
    print(f"Saved {len(pending)} captions.")


def load(db, rows):
    key = version()
    try:
        records = {digest: (caption, np.frombuffer(vector, dtype=np.float32))
                   for digest, caption, vector in db.execute(
                       "SELECT digest,caption,vector FROM agent_captions WHERE version=?", (key,))}
    except sqlite3.OperationalError:
        records = {}
    if not any(row["digest"] in records for row in rows):
        raise ValueError("Import at least one agent caption before using --semantic")
    empty = (None, np.zeros_like(next(iter(records.values()))[1]))
    descriptions, vectors = zip(*(records.get(row["digest"], empty) for row in rows))
    return descriptions, np.stack(vectors)

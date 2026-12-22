"""Mirror published DINOv2 cutout vectors in a private Cloudflare index."""
import argparse
import hashlib
import json
import os
import sqlite3
import struct
import subprocess
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools/workflow"))
from storage import DB, ROOT

INDEX = "kowloon-cutouts-dinov2-v1"
VERSION = "facebook/dinov2-base@f9e44c814b77203eaa57a6bdbbd535f21ede1415:rgb-v1"


def api(path, body=None, ndjson=False):
    token = os.environ.get("CLOUDFLARE_API_TOKEN")
    if not token:
        raise SystemExit("Set CLOUDFLARE_API_TOKEN for hosted search.")
    headers = {"Authorization": "Bearer " + token}
    data = None
    if body is not None:
        headers["Content-Type"] = "application/x-ndjson" if ndjson else "application/json"
        data = body if ndjson else json.dumps(body).encode()
    req = Request("https://api.cloudflare.com/client/v4/accounts" + path, data, headers)
    try:
        with urlopen(req, timeout=35) as response:
            result = json.load(response)
    except HTTPError as error:
        if error.code == 404 and path.endswith("/" + INDEX):
            return None
        raise SystemExit(f"Vectorize HTTP {error.code}: {error.read(300).decode(errors='replace')}") from None
    if not result["success"]:
        raise SystemExit(result["errors"])
    return result["result"]


def published():
    tracked = set(subprocess.check_output(
        ["git", "ls-files", "progress/data/studies/img/"], text=True, cwd=ROOT
    ).splitlines())
    with sqlite3.connect(DB.as_uri() + "?mode=ro", uri=True) as db:
        rows = db.execute("""
            SELECT c.id, a.path, a.hash, e.vector FROM cutouts c
            JOIN assets a ON a.id = c.asset
            JOIN embeddings e ON e.digest = a.hash AND e.kind = 'image'
            WHERE e.version = ? ORDER BY c.id
        """, (VERSION,))
        for name, path, digest, raw in rows:
            if path in tracked and hashlib.sha256((ROOT / path).read_bytes()).hexdigest() == digest:
                yield name, digest, struct.unpack("<768f", raw)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cutout", help="Example: north-block/pipes-1")
    parser.add_argument("--sync", action="store_true", help="Create if missing and upsert public vectors")
    args = parser.parse_args()
    names, vectors, ids = {}, {}, {}
    for name, key, vector in published():
        names.setdefault(key, []).append(name)
        vectors[key] = vector
        ids[name] = key
    if args.cutout not in ids:
        raise SystemExit("Missing published vector. Run the local image index first.")
    account = os.environ.get("CLOUDFLARE_ACCOUNT_ID")
    if not account:
        accounts = api("")
        if len(accounts) != 1:
            raise SystemExit("Set CLOUDFLARE_ACCOUNT_ID.")
        account = accounts[0]["id"]
    base = f"/{account}/vectorize/v2/indexes"
    path = base + "/" + INDEX
    if args.sync:
        config = {"dimensions": 768, "metric": "cosine"}
        index = api(path)
        if index is None:
            api(base, {"name": INDEX, "config": config})
        elif any(index["config"].get(k) != v for k, v in config.items()):
            raise SystemExit("Unexpected Vectorize configuration.")
        lines = [json.dumps({"id": key, "values": vec}) for key, vec in vectors.items()]
        api(path + "/upsert", ("\n".join(lines) + "\n").encode(), ndjson=True)
        print(f"Submitted {len(lines)} vectors. Allow time for indexing before querying again.")
        return
    key = ids[args.cutout]
    result = api(path + "/query", {"vector": vectors[key], "topK": 10, "returnValues": False})
    if not result["matches"]:
        raise SystemExit("No matches yet. Check the index after ingestion finishes.")
    for match in result["matches"]:
        print(f"{match['score']:.4f}", ", ".join(names.get(match["id"], [match["id"]])))


if __name__ == "__main__":
    main()

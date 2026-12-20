"""Index reference crops and return ranked source records as JSON."""
import argparse
from contextlib import closing
import json
import math
from pathlib import Path
import re
import sqlite3
import sys

import numpy as np

from catalog import records
from encoder import ENCODER, Encoder

ROOT = Path(__file__).resolve().parents[2]


def build(index, source):
    rows = list(records(source))
    if not rows:
        raise ValueError(f"No study cutouts found under {source}")
    index.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(index)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS vectors (encoder TEXT, digest TEXT, data BLOB, PRIMARY KEY(encoder,digest))")
        db.execute("CREATE TABLE IF NOT EXISTS studies (id TEXT PRIMARY KEY, digest TEXT, record TEXT)")
        db.execute("DELETE FROM studies")
        cached = {r[0] for r in db.execute("SELECT digest FROM vectors WHERE encoder=?", (ENCODER,))}
        missing = {r["digest"]: r["crop"] for r in rows if r["digest"] not in cached}
        items = list(missing.items())
        if items:
            encoder = Encoder()
        for start in range(0, len(items), 8):
            batch = items[start:start + 8]
            vectors = encoder.encode([path for _, path in batch])
            db.executemany("INSERT INTO vectors VALUES (?,?,?)", [
                (ENCODER, digest, vector.tobytes()) for (digest, _), vector in zip(batch, vectors)
            ])
        db.executemany("INSERT INTO studies VALUES (?,?,?)", [
            (r["id"], r["digest"], json.dumps(r)) for r in rows
        ])
        db.execute("DELETE FROM vectors WHERE encoder != ? OR digest NOT IN (SELECT digest FROM studies)", (ENCODER,))
    print(json.dumps({"indexed": len(rows), "encoded": len(items)}))


def words(text):
    return set(re.findall(r"\w+", text.casefold()))


def rank(entries, text, query, limit):
    rows = [json.loads(record) for record, _ in entries]
    terms = words(text or "")
    if not terms and query is None:
        raise ValueError("Supply --text, --image, or both")
    labels = [words(r["object"] + " " + r["photo_name"]) for r in rows]
    weights = {t: math.log(1 + len(rows) / (1 + sum(t in label for label in labels))) for t in terms}
    total = sum(weights.values())
    lexical = [sum(weights[t] for t in terms & label) / total if total else 0 for label in labels]
    visual = None
    if query is not None:
        visual = [float(np.dot(np.frombuffer(blob, dtype=np.float32), query)) for _, blob in entries]
    ranked = []
    for i, row in enumerate(rows):
        if visual is None and not lexical[i]:
            continue
        score = lexical[i] if visual is None else visual[i]
        if terms and visual is not None:
            score = (lexical[i] + visual[i]) / 2
        ranked.append((score, row))
    ranked.sort(key=lambda pair: -pair[0])
    return [dict(row, retrieval_score=round(score, 4)) for score, row in ranked[:limit]]


def search(args):
    if not args.index.is_file():
        raise ValueError("Build the reference index first")
    with closing(sqlite3.connect(args.index)) as db:
        entries = db.execute("SELECT record,data FROM studies JOIN vectors USING(digest) WHERE encoder=? ORDER BY id", (ENCODER,)).fetchall()
    if not entries:
        raise ValueError("No matching encoder in index. Run build again.")
    query = Encoder().encode([args.image])[0] if args.image else None
    print(json.dumps(rank(entries, args.text, query, args.limit), indent=2))


def context(args):
    if not args.index.is_file():
        raise ValueError("Build the reference index first")
    with closing(sqlite3.connect(args.index)) as db:
        result = db.execute("SELECT record FROM studies WHERE id=?", (args.study,)).fetchone()
    if not result:
        raise ValueError(f"Unknown study ID: {args.study}")
    row = json.loads(result[0])
    print(json.dumps({
        "reference": row,
        "instructions": [
            "Open the crop for object detail and the full photo for scale and placement.",
            "Record the study ID, crop digest and target camera in the checklist.",
            "Compare the current game render with this crop and fix one visible difference.",
            "Use the run brief's criteria and stop rules. Keep the target fixed across attempts.",
        ],
    }, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index", type=Path, default=ROOT / ".local/reference-search/index.sqlite")
    commands = parser.add_subparsers(dest="command", required=True)
    make = commands.add_parser("build")
    make.add_argument("--source", type=Path)
    find = commands.add_parser("search")
    find.add_argument("--text")
    find.add_argument("--image", type=Path)
    find.add_argument("--limit", type=int, default=5)
    packet = commands.add_parser("context", help="Give the generation agent one selected reference")
    packet.add_argument("study", help="Edition/study ID returned by search")
    args = parser.parse_args()
    if args.command == "build":
        source = args.source or ROOT
        setting = ROOT / ".local/private-board-source.txt"
        if not args.source and setting.is_file():
            source = (ROOT / setting.read_text(encoding="utf-8-sig").strip()).resolve().parent
        build(args.index, source)
    elif args.command == "context":
        context(args)
    else:
        if args.limit < 1:
            parser.error("--limit must be positive")
        search(args)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, sqlite3.Error) as error:
        sys.exit(str(error))

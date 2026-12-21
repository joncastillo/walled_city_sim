"""Index reference crops and return ranked source records as JSON."""
import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys

import captions
from retrieval import SearchIndex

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


def search(args):
    index = SearchIndex(args.index, args.semantic)
    if args.timings:
        print(json.dumps({"index_load": index.load_seconds}), file=sys.stderr)

    def run(query):
        hits, times = index.search(**query)
        if args.timings:
            print(json.dumps(times), file=sys.stderr)
        return hits

    if args.command == "search":
        print(json.dumps(run(dict(text=args.text, image=args.image, limit=args.limit)), indent=2))
        return
    for line in sys.stdin:
        if line.strip():
            try:
                print(json.dumps(run(json.loads(line))), flush=True)
            except (TypeError, ValueError, OSError) as error:
                print(json.dumps({"error": str(error)}), flush=True)


def context(args):
    with closing(sqlite3.connect(args.index)) as db:
        result = db.execute("SELECT record FROM studies WHERE id=?", (args.study,)).fetchone()
    if not result:
        raise ValueError(f"Unknown study ID: {args.study}")
    row = json.loads(result[0])
    print(json.dumps({
        "reference": row,
        "instructions": [
            "Open the crop for object detail and the full photo for scale and placement.",
            "Check the linked component for reuse before building another object.",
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
    batch = commands.add_parser("batch", help="Read one JSON query per line from stdin")
    for cmd in (find, batch):
        cmd.add_argument("--timings", action="store_true", help="Print timings in seconds to stderr")
        cmd.add_argument("--semantic", action="store_true", help="Search generated captions by meaning")
    review = commands.add_parser("captions", help="List crops needing agent review or import completed captions")
    review.add_argument("--import", dest="answers", type=Path, help="JSON captions from Codex or Claude Code")
    packet = commands.add_parser("context", help="Give the generation agent one selected reference")
    packet.add_argument("study", help="Edition/study ID returned by search")
    args = parser.parse_args()
    if args.command == "build":
        source = args.source or ROOT
        setting = ROOT / ".local/private-board-source.txt"
        if not args.source and setting.is_file():
            source = (ROOT / setting.read_text(encoding="utf-8-sig").strip()).resolve().parent
        build(args.index, source)
    elif not args.index.is_file():
        parser.error("Build the reference index first")
    elif args.command == "captions":
        with closing(sqlite3.connect(args.index)) as db:
            captions.review(db, args.answers)
    elif args.command == "context":
        context(args)
    else:
        search(args)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, sqlite3.Error) as error:
        sys.exit(str(error))

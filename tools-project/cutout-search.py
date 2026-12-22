"""Find related cutouts using a registered image vector. Read-only."""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools/workflow"))
import cloud


def matches(cutout):
    rows = cloud.query("""
        SELECT c.id, a.hash FROM cutouts c JOIN assets a ON a.id=c.asset
        WHERE a.status='ready' AND EXISTS (
          SELECT 1 FROM embeddings e WHERE e.digest=a.hash AND e.kind='image'
        ) ORDER BY c.id
    """)[0]["rows"]
    digest = dict(rows).get(cutout)
    if not digest:
        raise ValueError("Unknown cutout or missing image vector")
    vectors = cloud.request(cloud.vector_url("image") + "/get_by_ids", {"ids": [digest]})
    if not vectors or not vectors[0].get("values"):
        raise ValueError("Image vector unavailable in Vectorize")
    scores = cloud.nearest("image", vectors[0]["values"], 100)
    return sorted(((scores[key], name) for name, key in rows if key != digest and key in scores),
                  reverse=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cutout", help="Example: north-block/pipes-1")
    args = parser.parse_args()
    try:
        for score, name in matches(args.cutout)[:10]:
            print(f"{score:.4f}  {name}")
    except ValueError as error:
        raise SystemExit(str(error)) from None

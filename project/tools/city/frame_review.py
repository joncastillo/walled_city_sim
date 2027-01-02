"""Publish verified image families without editing the photographs, crops or their labels."""
import argparse
from collections import defaultdict
from html import escape
import json
from pathlib import Path
import sys

from photo_repeats import originals
from review_index import OUT, library, select
from source_links import literal

sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"tools/workflow"))
import reference_frames  # noqa: E402

# Store file versions so a replaced image cannot inherit a visual decision.
SCHEMA = """create table if not exists kowloon_reference_frames (
 id text not null, digest text not null, view_key text not null,
 primary key(id,digest));
 create index if not exists kowloon_reference_view on kowloon_reference_frames(view_key);"""
CURRENT = """select f.id, f.digest, f.view_key from kowloon_reference_frames f
 join catalog c on c.id=f.id join assets a on c.asset=a.id and a.hash=f.digest
 where a.status='ready' and c.id not like '%fable%'"""


def build(assets,rows,groups):
    for group in groups:
        for key,digest in group:
            if assets.get(key,{}).get("hash")!=digest:
                raise ValueError("Check changed comparison source "+key)
    if {k for k,r in assets.items() if r["cropOf"] and r["cropOf"] not in assets}:
        raise ValueError("Review missing parent image")
    actual = {k:h for k,h,_,_ in rows}
    if any(actual.get(k)!=r["hash"] for k,r in assets.items()):
        raise ValueError("Image catalog changed before the view check")
    frames = reference_frames.frames(rows,groups)
    return {(k,r["hash"],frames[k]) for k,r in assets.items()}


def update(rows,prior):
    values = sorted(rows-prior)
    for start in range(0,len(values),180):
        args = ",".join("("+",".join(map(literal,row))+")" for row in values[start:start+180])
        yield (f"insert into kowloon_reference_frames(id,digest,view_key) values {args} "
               "on conflict(id,digest) do update set view_key=excluded.view_key;")


def report(assets,rows,groups):
    families = defaultdict(list)
    for key,_,view in sorted(rows):
        families[view].append(key)
    stats = dict(records=len(rows),files=len({h for k,h,v in rows}),views=len(families),
                 reviewedGroups=len(groups),reviewedFiles=sum(map(len,groups)),
                 shared=sum(len(v)>1 for v in families.values()))
    body = ['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
            '<title>Repeated images</title><style>body{font:16px/1.5 system-ui;margin:auto;padding:1rem;max-width:68rem}',
            'details{padding:.5rem;border-top:1px solid #aaa}li{overflow-wrap:anywhere}summary{cursor:pointer}</style>',
            '<a href="index.html">All private checks</a><h1>Repeated images</h1>',
            f'<p>{len(rows):,} records, {len(families):,} groups. Each group counts once. '
            'Separate groups may show the same subject, date or angle. Verify independence before placement.</p>',
            '<p>Match the view key in search results. The labels on individual sources still apply. '
            'A cropped detail cannot establish anything beyond its edges.</p>']
    reviewed = {g[0][1] for g in groups}
    for view,keys in sorted(families.items(),key=lambda p:(p[0] not in reviewed,p[1][0])):
        if len(keys)<2:
            continue
        reason = "Visually checked editions" if view in reviewed else "Same file or recorded parent"
        body.append(f'<details id="{view[:16]}"><summary>{view[:16]} / {reason} / {escape(keys[0])}</summary><ul>')
        for key in keys:
            body.append(f'<li>{escape(key)} ({escape(assets[key]["set"])})</li>')
        body.append("</ul></details>")
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/"frames.html").write_text("\n".join(body)+"</html>",encoding="utf8")
    (OUT/"frames.json").write_text(json.dumps(dict(stats=stats,views=families),indent=2))
    print(stats)


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish",action="store_true")
    parser.add_argument("--verify",action="store_true")
    args = parser.parse_args()
    assets = originals()
    groups = reference_frames.reviewed()
    rows = build(assets,select(reference_frames.QUERY),groups)
    if args.publish:
        run = library().service.query
        run(SCHEMA)
        prior = set(map(tuple,select(CURRENT)))
        changes = list(update(rows,prior))
        if changes:
            run("\n".join(changes))
        print("New or changed",len(rows-prior))
    if args.publish or args.verify:
        if not rows<=set(map(tuple,select(CURRENT))):
            raise ValueError("Photo records changed. Check image groups.")
        print("Verified",len(rows),"image records")
    report(assets,rows,groups)

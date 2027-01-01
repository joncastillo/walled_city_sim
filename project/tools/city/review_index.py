"""Source checks and private outputs shared by the 1989 evidence passes."""
import json
import sys
from html import escape
from pathlib import Path

from places import BOOK

OUT = Path(__file__).resolve().parents[3]/".local/places"
CH = "library/kowloon-chung-hwa/v1/"
PRIOR = "library/kowloon-places/v1/"


def library():
    sys.path.insert(0,str(BOOK))
    import import_book
    return import_book


def select(sql):
    return library().service.query(sql)[0]["rows"]


def validate(rows):
    ids = set()
    for r in rows:
        if (not r["name"] or not r["check"] or not r["sources"] or r["id"] in ids
                or r["target"]!=1989 or r["placement"] not in {"hold","comparison","excluded"}):
            raise ValueError(r["id"])
        ids.add(r["id"])


def check_sources(keys):
    remaining = set(keys)
    for table in ("photos","library"):
        for start in range(0,len(keys),60):
            batch = keys[start:start+60]
            values = ",".join("'"+s.replace("'","''")+"'" for s in batch)
            sql = (f"select l.id from {table} l left join assets a on a.id=l.asset where l.id in ({values}) "
                   "and (l.asset is null or (a.status='ready' and a.hash is not null))")
            remaining.difference_update(k for k, in select(sql))
    if remaining:
        raise ValueError("Missing sources "+str(sorted(remaining)))


def index(collection,rows):
    """Store the evidence only. Derived distances and game probes stay in the local report."""
    validate(rows)
    check_sources(sorted({s for row in rows for s in row["sources"]}))
    prefix = f"library/kowloon-{collection}/v1/"
    batch = []
    for r in rows:
        note = " | ".join([r.get("subject",r["name"]), r["type"], r["placement"], r["check"], *r["sources"]])
        batch.append((prefix+r["id"],note,None,None,r))
    lib = library()
    import d1
    for start in range(0,len(batch),12):
        for attempt in range(6):
            try:
                lib.publish(batch[start:start+12],None,prefix)
                break
            except d1.Conflict:
                if attempt==5:
                    raise
    stored = {key for key, in select(f"select id from library where id like '{prefix}%'")}
    if stored!={b[0] for b in batch}:
        raise ValueError("Unexpected rows under "+prefix)
    print("Indexed",len(rows),collection)


def report(key,title,rows,details,intro,pictures=()):
    validate(rows)
    OUT.mkdir(exist_ok=True,parents=True)
    body = ['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
            '<title>'+escape(title)+'</title><style>body{max-width:72rem;margin:auto;padding:1rem;font:16px/1.5 system-ui}',
            'img{width:100%}section{border-top:1px solid #b2b8b7}summary{cursor:pointer}li,p{overflow-wrap:anywhere}</style>',
            '<p><a href="index.html">All private checks</a> / <a href="'+key+'.json">Source data</a></p>',
            '<h1>'+escape(title)+'</h1><p>'+escape(intro)+'</p>']
    for src,alt in pictures:
        if (OUT/src).is_file():
            body.append(f'<details><summary>{escape(alt)}</summary><a href="{src}">'
                        f'<img loading="lazy" src="{src}" alt="{escape(alt)}"></a></details>')
    for r in rows:
        body.append(f'<section id="{escape(r["id"])}"><h3>{escape(r["name"])}</h3>'
                    f'<p>{escape(r["type"])} / {escape(r["placement"])}</p><p>{escape(r["check"])}</p>'
                    f'<details><summary>Evidence</summary><p>{escape(", ".join(r["sources"]))}</p></details></section>')
    (OUT/(key+".html")).write_text("\n".join(body)+"</html>",encoding="utf8")
    (OUT/(key+".json")).write_text(json.dumps(dict(records=rows,**details),indent=2),encoding="ascii")

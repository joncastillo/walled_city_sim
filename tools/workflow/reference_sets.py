"""Keep pictures of the place itself apart from comparison pictures and our own renders.

primary     shows the place being rebuilt. It can prove what stood there.
comparison  shows another place, a museum piece or another year. It can only suggest a design.
generated   made by an AI model. It can fill a gap or suggest a variation, at a low weight.
ours        a render, game view or drawing of our own. It proves nothing.
unsorted    nobody has decided yet. Searches leave it out.

    python tools/workflow/reference_sets.py            count each set and list unsorted records
    python tools/workflow/reference_sets.py --publish  copy the sets to the scene database
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

SETS = ("primary","comparison","generated","ours","unsorted")
RULES = Path(__file__).resolve().parents[2]/"project/docs/research/reference-sets.json"
TABLE = """CREATE TABLE IF NOT EXISTS reference_sets(
 id TEXT PRIMARY KEY, name TEXT NOT NULL CHECK(name IN ('primary','comparison','generated','ours','unsorted')))"""


def rules():
    rows = json.loads(RULES.read_text(encoding="utf8"))["rules"] if RULES.exists() else []
    return [(name,field,re.compile(pattern)) for name,field,pattern in rows]


def sort(key, description, metadata=None, known=None):
    # The import tool asks whether a photo shows the site or the period. That answer wins.
    kind = metadata.get("kind") if isinstance(metadata,dict) else None
    if kind in ("period","historical-comparison"):
        return "comparison"
    if kind == "generated":
        return "generated"
    if kind == "site":
        return "primary"
    for name,field,pattern in rules() if known is None else known:
        if pattern.search(key if field == "id" else description or ""):
            return name
    return "unsorted"


def read(text):
    try:
        return json.loads(text or "{}")
    except ValueError:
        return {}


QUERY = """select c.id,c.description,l.metadata,o.id from catalog c
 left join library l on l.id=c.id left join objects o on o.id=c.id"""


def catalogue(db_rows):
    known = rules()
    # The picture of an object record is always our own render.
    return {key:"ours" if own else sort(key,text,read(meta),known) for key,text,meta,own in db_rows}


def main():
    import d1
    import service

    parser = argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    sets = catalogue(service.query(QUERY)[0]["rows"])
    print(dict(Counter(sets.values())))
    for key in [k for k,name in sets.items() if name == "unsorted"][:40]:
        print("unsorted",key)
    if args.publish:
        # The table is a copy of the rules, so a new list of sets can replace it whole.
        service.query("drop table if exists reference_sets")
        service.query(TABLE)
        rows = sorted(sets.items())
        for at in range(0,len(rows),400):
            service.query("insert or replace into reference_sets values "+",".join(
                f"({d1.literal(k)},{d1.literal(v)})" for k,v in rows[at:at+400]))
        print(len(rows),"records published")


if __name__ == "__main__":
    main()

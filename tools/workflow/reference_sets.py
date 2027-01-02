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


QUERY = """select c.id,c.description,l.metadata,o.id,a.hash from catalog c
 left join library l on l.id=c.id left join objects o on o.id=c.id
 left join assets a on a.id=c.asset and a.status='ready'"""


def catalogue(db_rows):
    known = rules()
    # The picture of an object record is always our own render.
    return {key:"ours" if own else sort(key,text,read(meta),known) for key,text,meta,own,*_ in db_rows}


def reviews(db_rows):
    """Read only the project's selected edition. One reviewed label per source."""
    config = json.loads(RULES.read_text(encoding="utf8")) if RULES.exists() else {}
    result, files = {}, {}
    for key,_,raw,own,*version in db_rows:
        if not own and version and version[0]:
            files[key] = version[0]
        for prefix,rule in config.get("reviews",{}).items():
            if own or not key.startswith(prefix):
                continue
            source = rule["sources"]+key[len(prefix):]
            note = read(raw)
            if (source in result or not isinstance(note,dict) or note.get("reviewOf")!=source
                    or not note.get("subject") or not note.get("check") or not note.get("placement")):
                raise ValueError("Check the source review for "+key)
            result[source] = dict(id=key,subject=note["subject"],placement=note["placement"],
                                  check=note["check"],omit=note.get("type") in rule.get("omit",[]))
    if config.get("copyReviews"):
        import reference_frames
        # Only transfer a subject where both exact editions were visually
        # compared and selected. Crops from a common photo can show other things.
        editions = [dict(g) for g in reference_frames.reviewed()]
        for copy,original in config["copyReviews"].items():
            if copy in result:
                raise ValueError("Duplicate source review for "+copy)
            if original in result and any(
                    copy in g and original in g and g[copy]==files.get(copy) and g[original]==files.get(original)
                    for g in editions):
                result[copy] = dict(result[original])
    return result


def main():
    import d1
    import service

    parser = argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    records = service.query(QUERY)[0]["rows"]
    sets = catalogue(records)
    for key,note in reviews(records).items():
        if key not in sets or sets[key]!=sets[note["id"]]:
            raise ValueError("Check the source category for "+key)
    print(dict(Counter(sets.values())))
    for key in [k for k,name in sets.items() if name == "unsorted"][:40]:
        print("unsorted",key)
    if args.publish:
        # Leave the live comparison pool readable while refreshing classifications.
        service.query(TABLE)
        previous = dict(service.query("select id,name from reference_sets")[0]["rows"])
        rows = [(k,v) for k,v in sorted(sets.items()) if previous.get(k)!=v]
        for at in range(0,len(rows),400):
            service.query("insert or replace into reference_sets values "+",".join(
                f"({d1.literal(k)},{d1.literal(v)})" for k,v in rows[at:at+400]))
        if previous.keys()-sets.keys():
            service.query("delete from reference_sets where not exists (select 1 from catalog c where c.id=reference_sets.id)")
        print(len(rows),"classifications updated")


if __name__ == "__main__":
    main()

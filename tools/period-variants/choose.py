"""Plan a repeatable reference choice for each new variation, before generation."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"tools/workflow"))


def choose(obj, family, attempt, primary, candidates, percent=65):
    if not obj or not family or not attempt or not 0 <= percent <= 100:
        raise ValueError("Expected object, family, generation and percentage")
    seed = json.dumps([obj,family,attempt],separators=(",",":")).encode()
    digest = sha256(seed).digest()
    roll = int.from_bytes(digest[:8],"big") / 2**64
    pool = sorted(set(candidates))
    if primary:
        mode,source = "site",sorted(primary)[0]
    elif pool and roll < percent / 100:
        mode,source = "comparison",pool[int.from_bytes(digest[8:16],"big") % len(pool)]
    else:
        mode,source = "new-study",None
    return dict(object=obj,family=family,generation=attempt,mode=mode,source=source,percent=percent)


def plan(rows, rules, query):
    available = {}
    for key,meta in query("""select l.id,l.metadata from library l join reference_sets r on l.id=r.id
            join assets a on l.asset=a.id where r.name='comparison' and a.status='ready'"""):
        available[key] = json.loads(meta or "{}")
    primary = {}
    for obj,key in query("select object,source from object_sources where tells='look' and basis='read'"):
        primary.setdefault(obj,set()).add(key)
    for row in rows:
        obj = row["object"]
        pool = [k for k in rules["families"].get(row["family"],[]) if k in available]
        direct = primary.get(obj,set()).union(row.get("site",[]))
        choice = choose(obj,row["family"],row["generation"],direct,pool,rules["percent"])
        if choice["mode"] == "comparison":
            meta = available[choice["source"]]
            choice["context"] = {k:meta[k] for k in ("year","location","original","box","source","license","period") if k in meta}
        yield choice


def main():
    import service
    import d1
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batch",type=Path)
    parser.add_argument("rules",type=Path)
    parser.add_argument("--record",action="store_true")
    args = parser.parse_args()
    query = lambda sql:service.query(sql)[0]["rows"]
    choices = list(plan(json.loads(args.batch.read_text("utf8")),json.loads(args.rules.read_text("utf8")),query))
    if args.record:
        query("""create table if not exists variation_choices(
              object text, family text, generation text, mode text, source text, percent integer,
              primary key(object,family,generation))""")
        for choice in choices:
            values = [d1.literal(choice[k]) for k in ("object","family","generation","mode","source","percent")]
            query("insert or ignore into variation_choices values ("+",".join(values)+")")
            key = " and ".join(k+"="+v for k,v in zip(("object","family","generation"),values))
            saved = query("select mode,source,percent from variation_choices where "+key)
            if saved != [[choice[k] for k in ("mode","source","percent")]]:
                raise ValueError("Evidence changed. Review and use a new generation ID.")
    for choice in choices:
        print(json.dumps(choice))


if __name__ == "__main__":
    main()

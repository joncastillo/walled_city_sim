"""Keep alternate scans and crops available without ranking them as new views."""
import json
from pathlib import Path
import re

EDITIONS = Path(__file__).resolve().parents[2]/"project/docs/research/repeated-photos.json"
# Ho's 'parent' is a multi-photo page. A period import's 'parent' is the
# asset of one photo. Never fold an entire page into its first photograph.
QUERY = """with pictures as (
 select c.id,a.hash,o.photo,case when json_valid(l.metadata) then l.metadata end as info
 from catalog c join assets a on c.asset=a.id and a.status='ready'
 left join cutouts o on c.id=o.id left join library l on c.id=l.id
 where c.id not like '%fable%' and a.path not like '%fable%')
 select p.id,p.hash,coalesce(p.photo,json_extract(p.info,'$.frame')),original.hash
 from pictures p left join assets original
 on json_extract(p.info,'$.kind') in ('site','period')
 and original.id=json_extract(p.info,'$.parent') and original.status='ready'"""


def reviewed(path=EDITIONS):
    """Each group is a visual decision bound to exact file versions."""
    groups = json.loads(path.read_text("ascii")) if path.exists() else []
    seen,keys = set(),set()
    for group in groups:
        if len(group)<2:
            raise ValueError("A repeated view needs two files")
        for key,digest in group:
            if not key or key in keys or digest in seen or not re.fullmatch("[a-f0-9]{64}",digest):
                raise ValueError("Check reviewed view "+key)
            seen.add(digest)
            keys.add(key)
    return groups


def frames(rows,groups=None):
    aliases = {digest:group[0][1] for group in (reviewed() if groups is None else groups)
               for _,digest in group}
    files = {key:(digest,parent,original) for key,digest,parent,original in rows if digest}
    result = {}
    for key,(digest,parent,original) in files.items():
        trail = {key}
        while parent and parent in files:
            if parent in trail:
                raise ValueError("Circular image parent for "+key)
            trail.add(parent)
            digest,parent,original = files[parent]
        digest = original or digest
        result[key] = aliases.get(digest,digest)
    return result


def distinct(hits,views,limit):
    """Keep the best match in each view and a short list of its other matching IDs."""
    ranked = {}
    for hit in hits:
        key = hit["id"]
        view = views.get(key)
        group = ("image",view) if view else ("record",key)
        if group not in ranked:
            if len(ranked)>=limit:
                continue
            ranked[group] = dict(hit)
            if view:
                ranked[group]["view"] = view[:16]
            continue
        first = ranked[group]
        if key!=first["id"]:
            others = first.setdefault("sameView",[])
            if len(others)<4 and key not in others:
                others.append(key)
    return list(ranked.values())


def results(db,hits,limit):
    if not hits:
        return []
    return distinct(hits,frames(db.execute(QUERY)),limit)

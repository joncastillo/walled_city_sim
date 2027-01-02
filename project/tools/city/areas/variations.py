"""Choose an appearance reference for a missing design without borrowing its position."""
import json
from pathlib import Path

from areas import evidence
from d1 import statement
import service

RULES = Path(__file__).parents[2]/"period-variants/comparisons.json"


def options(ids):
    if not ids:
        return {}
    fields = ",".join("?" for _ in ids)
    sql = f"""select l.id,a.hash,l.description,l.metadata from library l
             join assets a on a.id=l.asset join reference_sets r on l.id=r.id
             where r.name='comparison' and a.status='ready' and l.id in ({fields})"""
    result = {}
    for key,stamp,title,info in service.query(statement(sql,sorted(ids)))[0]["rows"]:
        meta = json.loads(info or "{}")
        result[key] = dict(id=key,role="comparison",hash=stamp,locator=key,
          type="study" if meta.get("assets") else "image",claim=title or "Compare visible construction",
          context={k:meta[k] for k in ("period","year","location","original","box","evidence","family")
                   if k in meta})
    return result


def select(request,nearby,confirm=False):
    """Direct appearance wins. Use only reviewed families and rotate locally."""
    specs = [s for s in request["objects"] if s.get("variation") or "comparisons" in s]
    if not specs:
        return []
    rules = json.loads(RULES.read_text("ascii"))
    families = rules["families"]
    items = evidence.sources(request.get("evidence",[]))
    pools = {}
    for s in specs:
        if not s["id"].startswith(request["area"]+"/"):
            raise ValueError("Keep this design inside the assigned area")
        allowed = set(families.get(s["family"],()))
        chosen = set(s.get("comparisons",allowed))
        if not chosen<=allowed:
            raise ValueError("Add reviewed family matches to the approved comparison pool first")
        pools[s["id"]] = chosen
    available = options(set().union(*pools.values()))
    used = list(nearby)
    result = []
    for spec in sorted(specs,key=lambda s:s["id"]):
        key = spec["id"]
        direct = [k for k,row in items.items() if evidence.supports(row,request["area"],"look/"+key,1989)]
        pool = pools[key]&available.keys()
        choice = evidence.choose_variant(key,spec["family"],request.get("attempt",1),direct,pool,used,rules["percent"])
        chosen = choice["source"]
        if confirm:
            if choice["mode"]=="new-study" and spec["basis"]!="fictional":
                raise ValueError("This variation needs a new fictional study")
            if chosen and chosen not in spec["sources"]:
                raise ValueError("Cite the selected design "+chosen)
            if choice["mode"]=="comparison":
                selected = items.get(chosen,{})
                if selected.get("hash")!=available[chosen]["hash"] or selected.get("role")!="comparison":
                    raise ValueError("Use the verified comparison and its current hash")
        elif choice["mode"]=="comparison":
            choice["evidence"] = available[chosen]
        if chosen:
            used.append(chosen)
        result.append(choice)
    return result


def preview(db,scope,request):
    from placement import history
    from reservations import area_limit
    if request["area"]!=scope["area"]:
        raise ValueError("Choose the registered area")
    limit = area_limit(scope,request["bounds"])
    used = history(db,scope["area"],limit,{s["id"] for s in request["objects"]})[2]
    return select(request,used)

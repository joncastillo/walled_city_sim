"""Prepare a fit from current geometry, reviewed evidence and nearby approved placements."""
import json
import math

from shapely.geometry import box

from areas import boundary as fit, evidence, layout
from areas.stages import digest, encode
from fit import RESTRICTED
from inventory import SCENE
from reservations import area_limit, reserved


def cells(limit):
    """Shared wall, alley and interior work must not both occupy the same three-dimensional cell."""
    p,lo,hi = fit.solid(limit)
    x,z,u,v = p.bounds
    for i in range(math.floor(x/3),math.ceil(u/3)):
        for j in range(math.floor(z/3),math.ceil(v/3)):
            if p.intersects(box(i*3,j*3,i*3+3,j*3+3)):
                for y in range(math.floor(lo/2),math.ceil(hi/2)):
                    yield f"{i}/{j}/{y}"


def history(db,name,limit,ids):
    """Use accepted arrangements for local variety. Reserve previous placements across scopes."""
    current = fit.solid(limit)
    fixed,nearby,seen,used = [],[],set(),[]
    for r in db.rows("""select area,object,spec,pose,task from area_placements
                       where scene=? order by area,object""",SCENE):
        if r["object"] in ids:
            if r["area"]!=name:
                raise ValueError("Only "+r["area"]+" may change "+r["object"])
            continue
        item = json.loads(r["spec"])
        placed = fit.placed(item,json.loads(r["pose"]))
        if fit.clash(current,placed):
            fixed.append(fit.volume(r["object"],*placed))
        if placed[0].distance(current[0])>24 or max(placed[1],current[1])-min(placed[2],current[2])>9:
            continue
        used.extend(item["sources"])
        if r["task"] in seen or r["area"]==name:
            continue
        seen.add(r["task"])
        packet = db.rows("select packet,result from area_packets where task=? and scene=?",r["task"],SCENE)[0]
        prior = json.loads(packet["packet"])["work"]["placement"]
        nearby.append(layout.signature(prior,json.loads(packet["result"])["poses"]))
    return fixed,nearby,used


def contract(db,scope,request):
    name = scope["area"]
    if scope["scene"]!=SCENE or request.get("area")!=name:
        raise ValueError("Use the current map and an exact area")
    if scope["kind"]=="room" and scope.get("use") and scope["use"]!=request["use"]:
        raise ValueError("Keep the reviewed room use")
    limit = area_limit(scope,request["bounds"])
    allowed = fit.solid(limit)
    if allowed[0].intersects(RESTRICTED):
        raise ValueError("The limit reaches a reserved site")
    targets = {r["id"] for r in request["objects"]}
    if any(not k.startswith(name+"/") for k in targets):
        raise ValueError("Give each proposal a local ID under "+name)
    fixed,nearby,used = history(db,name,limit,targets)
    access = list(scope.get("layout",{}).get("fixed",[]))
    fixed += reserved(limit)
    # These are additional obstructions witnessed during the walkthrough.
    for row in request.get("reserve",[]):
        fit.solid(row)
        access.append(row)
    items = evidence.sources(request["evidence"])
    designs = []
    for spec in request["objects"]:
        if "comparisons" not in spec:
            continue
        comparisons = spec["comparisons"]
        if any(k not in items or items[k]["role"]!="comparison" for k in comparisons):
            raise ValueError("Choose registered comparisons for this family")
        direct = [k for k in spec["sources"] if k in items and
                  evidence.supports(items[k],name,"place/"+spec["id"],1989)]
        choice = evidence.choose_variant(spec["id"],spec["family"],request.get("attempt",1),direct,comparisons,used)
        if choice["mode"]=="new-study" and spec["basis"]!="fictional":
            raise ValueError("This variation needs a new fictional study")
        if choice["source"] and choice["source"] not in spec["sources"]:
            raise ValueError("Include the selected source "+choice["source"])
        designs.append(choice)
        if choice["source"]:
            used.append(choice["source"])
    work = dict(area=name,kind=scope["kind"],limit=limit,year=1989,objects=request["objects"],
                bounds=request["bounds"],attempt=request.get("attempt",1),reserve=request.get("reserve",[]),
                evidence=list(items.values()),use=request["use"],useBasis=request["useBasis"],
                search=request.get("search"),nearby=nearby,variants=designs,fixed=fixed+access,
                fixturesChecked=request["fixturesChecked"],walkChecked=request["walkChecked"],
                fixtureVersion=digest([limit,fixed]),accessVersion=digest([access,request["walkChecked"]]),
                territories=list(cells(limit)),joints=sorted(row["id"] for row in fixed if
                    row["id"].startswith(("water/","power/")) or "/pipes/" in row["id"]))
    if scope["kind"]=="wall":
        work["wall"] = name
    if scope["kind"]=="room":
        from room_services import verified
        link = verified(db,scope)
        work["connection"] = link
        work["joints"] = sorted(set(work["joints"])|{link[k] for k in ("meter","fuse_box","circuit","stop_valve")})
    fit.prepare(work)
    evidence.check_objects(work)
    return json.loads(encode(work))


def preview(contract):
    return dict(area=contract["area"],reserved=len(contract["fixed"]),objects=len(contract["objects"]),
                nearby=len(contract["nearby"]),versions=[contract["fixtureVersion"],contract["accessVersion"]],
                drafts=layout.propose(contract))

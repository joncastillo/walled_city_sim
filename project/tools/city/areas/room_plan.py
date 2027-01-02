"""Register bounded rooms only after a reviewed shell. Keep use separate from the plan."""
from copy import deepcopy

from areas import boundary as fit, evidence, stages, store
from inventory import SCENE
from reservations import slab
import room_services


def measured(plan):
    area = stages.key(plan["area"])
    if not area.startswith("room-"+plan["lot"]+"-"):
        raise ValueError("Give the room an ID under its own building")
    deck,lo,hi = slab(plan["lot"],plan["floor"])
    shape = fit.polygon(plan["outline"])
    if not deck.buffer(fit.EPS).covers(shape):
        raise ValueError("Room leaves the measured floor or covers a shaft")
    if shape.geom_type!="Polygon":
        raise ValueError("Give disconnected spaces separate room IDs")
    limit = fit.volume(area,shape,lo,hi)
    paths = []
    for i,path in enumerate(plan["routes"]):
        paths.append(fit.corridor(area+"/walk/"+str(i),path["points"],path["width"],lo,min(lo+2.11,hi)))
    if not paths or not plan.get("access") or not plan.get("fixturesChecked"):
        raise ValueError("Locate a door and reserve the walking route and fixed services")
    for i,row in enumerate(plan["doors"]):
        paths.append(fit.swing(area+"/swing/"+str(i),row["hinge"],row["width"],row["start"],
                               row["angle"],lo,row["height"]))
    routes = [fit.solid(f)[0] for f in paths]
    if any(not p.intersects(shape) for p in routes):
        raise ValueError("Each access route and swing must reach the room")
    if not any(p.intersects(shape.boundary) for p in routes[:len(plan["routes"])]):
        raise ValueError("Connect an access route to the entrance")
    return dict(limit=limit,fixed=paths,access=plan["access"],fixturesChecked=plan["fixturesChecked"])


def room_scope(parent,plan):
    """Street descriptions do not specify rooms. Hold the use open when the source stops at a street."""
    sources = evidence.sources(plan["evidence"])
    refs = set(plan["sources"])
    if not refs or not refs<=sources.keys():
        raise ValueError("Resolve the plan and text sources")
    area = plan["area"]
    basis = plan["basis"]
    if basis=="observed":
        if not any(evidence.supports(sources[k],area,"layout",1989) for k in refs):
            raise ValueError("An observed layout needs the exact flat, date and plan")
    elif basis=="fictional":
        if not plan.get("gap") or not any(sources[k]["type"]=="text" for k in refs):
            raise ValueError("Record a fictional brief and the missing evidence")
    elif basis!="inferred" or not any(sources[k]["role"] in ("primary","comparison") for k in refs):
        raise ValueError("Give the plan a supported basis")
    if basis!="fictional" and any(sources[k]["role"]=="generated" for k in refs):
        raise ValueError("Treat a generated plan as fictional")
    use = evidence.usage(sources.values(),area,1989)
    if use and use!=plan.get("use"):
        raise ValueError("Keep the documented room use")
    layout = measured(plan)
    binding = {"connection","meter","unit","serviceReview","serviceAuthor","serviceReviewer","serviceGap"}
    research = {k:v for k,v in plan.items() if k not in binding}
    feeds = {k:v for k,v in plan.items() if k in binding}
    return dict(scene=SCENE,area=area,kind="room",lot=plan["lot"],floor=plan["floor"],parent=parent["area"],
                period=parent["period"],brief=plan["brief"],view=plan["view"],test=parent["test"],
                map=parent["map"],references=parent["references"],basis=basis,layout=layout,plan=plan,
                use=use or plan.get("use"),useBasis="observed" if use else "fictional",
                inputs={"02":dict(parent=parent["inputs"]["02"],plan=stages.digest(research)),
                        "03":stages.digest([parent["inputs"]["03"],layout,feeds])})


def register(db,plan,save=False):
    h,rows = db.snapshot(SCENE)
    lot = plan["lot"]
    if lot not in rows or not rows[lot]["wave"]:
        raise ValueError("Use a building in the active wave")
    parent = rows[lot]["record"]
    if parent["scope"]["kind"]!="building" or not any(s["stage"]=="03B" and s["state"]=="done" for s in parent["steps"]):
        raise ValueError("Review the building shell and its access before adding rooms")
    step = stages.current(parent)
    if not step or step["stage"]>="09":
        raise ValueError("Reopen the building layout before changing a tested interior")
    if not plan.get("review") or stages.key(plan["author"])==stages.key(plan["reviewer"]):
        raise ValueError("Review the plan independently")
    link = room_services.resolve(db,plan)
    scope = room_scope(parent["scope"],dict(plan,connection=link))
    volume = fit.solid(scope["layout"]["limit"])
    for name,row in rows.items():
        other = row["record"]["scope"]
        if name==plan["area"]:
            raise ValueError("This room is already registered")
        if other["kind"]=="room" and other["parent"]==lot and fit.clash(volume,fit.solid(other["layout"]["limit"])):
            raise ValueError("Room overlaps "+name)
    if save:
        after = deepcopy(rows)
        after[scope["area"]] = dict(wave=rows[lot]["wave"],priority=30000+rows[lot]["priority"],record=stages.refresh(scope))
        store.change(db,h,rows,after,"register-room",accepted=room_services.assertion(link))
    return dict(area=scope["area"],floor=scope["floor"],basis=scope["basis"],use=scope["use"],
                useBasis=scope["useBasis"],connection=link,saved=save)

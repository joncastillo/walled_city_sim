"""Build short area-specific packets. Reject stale map, research or placement inputs."""
from functools import lru_cache
from collections import Counter
import json

from areas import dispatch, packets, stages
from inventory import SCENE, SOURCES
from packet import read
import placement
import queue_map


@lru_cache(None)
def handoff():
    return read(SOURCES)


def research(scope):
    """Give workers two survey anchors and a few nearby leads. A street lead is not a lot match."""
    tasks,rows,views = handoff()
    topics = scope["references"]
    links = {row["source"]:row for row in rows if row["task"] in topics}
    name = scope["area"]
    lot = scope.get("lot","")
    keywords = [lot.replace("-"," ")] if lot else []
    if lot.startswith("back-") or "back-" in name:
        keywords.append("lung chun back road")
    if lot.startswith("yi-hok"):
        keywords.extend(["yi hok","lung chun free school","yamen"])
    ranked = []
    for sid,row in links.items():
        view = views.get(sid,{})
        note = " ".join(str(view.get(k,"")) for k in ("name","check","type","subject")).lower()
        if view and any(key and key in note for key in keywords):
            ranked.append((0 if keywords[0] in note else 1,sid))
    selected = sorted(sid for sid in links if links[sid]["purpose"]=="map")
    selected.extend(k for _,k in sorted(ranked)[:4] if k not in selected)
    examples = []
    for k in selected:
        view = views.get(k)
        example = dict(id=k,purpose=links[k]["purpose"],digest=links[k]["digest"])
        if view:
            example.update(page=view.get("page"),label=view["name"],caution=view["check"],
                           placement=view["placement"])
        examples.append(example)
    context = dict(year=1989,plan=scope["view"],entry=scope.get("entrances",{}),
                   levels=scope.get("height"),leads=examples,
                   groups={t:tasks[t]["description"].split("Extraction only")[0].strip() for t in topics})
    context.update({k:scope[k] for k in ("lot","floor","name","route","use","useBasis") if scope.get(k) is not None})
    return dict(area=name,scene=SCENE,stage="02",sources=[scope["view"],*selected],context=context,
                instructions="Check the stated address, period and use. Separate observations, comparisons and gaps. "
                "A street name, household count or nearby pin cannot identify a flat. Flag conflicting dates and names. "
                "Cite the supplied IDs. Ask for another source when the notes do not settle a question.")


def approved(record,stage):
    return next((s["proof"] for s in record["steps"] if s["stage"]==stage and s["state"]=="done"),None)


def placement_hash(request):
    return stages.digest(request)


def request(db,row,brief=None):
    rec = row["record"]
    scope = rec["scope"]
    current = stages.current(rec)
    if not current:
        raise ValueError("This area has no outstanding review")
    step = current["stage"]
    if scope["kind"]=="room" and step=="03":
        from room_services import verified
        verified(db,scope)
    if brief is None:
        if step!="02":
            raise ValueError("Supply the focused brief for "+step)
        return research(scope)
    if brief["area"]!=scope["area"] or brief["stage"]!=step or brief.get("scene",SCENE)!=SCENE:
        raise ValueError("Use the exact area, scene and next step")
    work = dict(area=scope["area"],scene=SCENE,stage=step,instructions=brief["instructions"])
    if step=="04P":
        signoff = approved(rec,"04")
        if not signoff or signoff.get("placement")!=placement_hash(brief["placement"]):
            raise ValueError("Use the objects, evidence and boundary reviewed during 04")
        plan = placement.contract(db,scope,brief["placement"])
        work.update(placement=plan,sources=[s["id"] for s in plan["evidence"]])
    elif step=="05M":
        problem = brief["material"]
        if scope["inputs"].get("05M")!=stages.digest(problem):
            raise ValueError("Check the material defect registered after 05")
        work.update(material=problem,sources=problem["sources"])
    elif step=="04" and brief.get("inventory"):
        from photo_index import fetch
        ref = brief["inventory"]
        packet = fetch(db,ref["photo"],ref["batch"])
        work.update(context=dict(inventory=packet),sources=[s["id"] for s in packet["parents"]])
    elif step=="04" and brief.get("studies"):
        study = brief["studies"]
        if study["year"]!=1989 or scope.get("use") and scope["use"]!=study["use"]:
            raise ValueError("Use the mapped year and documented activity")
        work.update(studies=study,sources=[s["id"] for s in study["evidence"]],
                    model=brief["model"],memoryGiB=brief["memoryGiB"])
    else:
        work.update(sources=brief["sources"],context=brief["context"])
    return work


def current_map(h,rows):
    # A preview of the current wave. Do not add a wave while checking a job.
    current,_,_,_ = queue_map.arrange(h,rows)
    for name,old in rows.items():
        if old["wave"] and stages.digest(old["record"])!=stages.digest(current[name]["record"]):
            raise ValueError("Refresh changed area "+name+" before issuing or accepting work")
    return current


def checks(db,files=None,*,checked_rows=None):
    """Called inside the coordinator, with a revision guard around each state transition."""
    def verify(p,rows,output=None):
        if p["scene"]!=SCENE:
            raise ValueError("This assignment is outside the persistent map")
        if rows is not checked_rows:
            h = db.rows("select * from area_queue where scene=?",SCENE)[0]
            current_map(h,rows)
        row = rows[p["area"]]
        work = p["work"]
        if p["kind"]=="room" and p["stage"]=="03":
            from room_services import verified
            verified(db,row["record"]["scope"])
        if p["stage"]=="02" and "leads" in work.get("context",{}):
            if stages.digest(work)!=stages.digest(research(row["record"]["scope"])):
                raise ValueError("Refresh the selected research leads")
        source = work.get("context",{}).get("inventory")
        if p["stage"]=="04" and source:
            from photo_index import fetch
            if fetch(db,source["photo"],source["batch"])!=source:
                raise ValueError("Refresh the checked source inventory")
        if "studies" in work:
            from artifacts import saved_guide
            saved_guide(db,p)
        if p["stage"]=="04P":
            contract = work["placement"]
            fields = ("area","bounds","objects","evidence","use","useBasis","search",
                      "walkChecked","fixturesChecked","attempt","reserve")
            from_work = {k:contract[k] for k in fields}
            refreshed = placement.contract(db,row["record"]["scope"],from_work)
            if stages.digest(refreshed)!=stages.digest(contract):
                raise ValueError("The access route, fixtures or neighbouring placements changed")
        if output is not None and p["requires"]["capability"]=="image":
            from artifacts import confirm
            return confirm(db,p,output,files)
    return verify


def prepare(db,area,brief=None,save=False,guide=None):
    h,rows = db.snapshot(SCENE)
    if area not in rows:
        raise ValueError("Choose a registered area")
    current_map(h,rows)
    work = request(db,rows[area],brief)
    from artifacts import register_guide
    p = dispatch.offer(db,work,save,expected_revision=h["revision"],
                       register=lambda packet:register_guide(db,packet,guide))
    return dict(area=area,task=p["task"],stage=p["stage"],profile=p["requires"],sources=len(work["sources"]),
                stamp=p["stamp"],saved=save,**({"preview":work} if not save else {}))


def capacity(db,profile):
    h,rows = db.snapshot(SCENE)
    current_map(h,rows)
    verify = checks(db,checked_rows=rows)
    ready = db.rows("""select p.task,p.packet from area_packets p join area_progress a on a.task=p.task
                 join tasks t on t.id=p.task and t.scene=p.scene
                 where p.scene=? and a.state='open' and ((p.state='ready' and t.status='open') or
                 (p.state='leased' and t.status='working' and p.expires<=unixepoch()))
                 order by a.priority,a.area""",SCENE)
    taken = {r["target"] for r in db.rows("""select r.target from area_reservations r
             join area_packets p using(task) where r.scene=? and
             (p.state='returned' or (p.state='leased' and p.expires>unixepoch()))""",SCENE)}
    available,skipped = [],Counter()
    for item in ready:
        p = json.loads(item["packet"])
        if not packets.capable(p,profile):
            skipped["profile"]+=1
        elif set(p["locks"]) & taken:
            skipped["reserved"]+=1
        elif p["version"]!=rows[p["area"]]["stamp"]:
            skipped["changed"]+=1
        else:
            try:
                if p!=packets.make(rows[p["area"]],p["work"]):
                    raise ValueError("Changed packet")
                verify(p,rows)
            except (KeyError,ValueError):
                skipped["recheck"]+=1
                continue
            taken.update(p["locks"])
            available.append(item["task"])
    return dict(map=SCENE,profile=profile,independent=len(available),tasks=available,skipped=dict(skipped))

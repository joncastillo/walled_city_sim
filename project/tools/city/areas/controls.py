"""Review stage records and request extra steps without resetting unrelated work."""
from copy import deepcopy

from areas import materials, stages, store
import assignments
from inventory import SCENE


def live(db,area):
    h,rows = db.snapshot(SCENE)
    if area not in rows or not rows[area]["wave"]:
        raise ValueError("Choose an active area")
    assignments.current_map(h,rows)
    if rows[area].get("dispatch") in {"leased","returned","ready"}:
        raise ValueError("Review or withdraw the outstanding assignment first")
    return h,rows


def record(db,decision,save):
    """Record a local stage check in the same review history as an offline proposal."""
    area = decision["area"]
    h,before = live(db,area)
    after = deepcopy(before)
    row = after[area]
    rec = row["record"]
    step = stages.current(rec)
    if not step or row["task"]!=decision["task"] or step["version"]!=decision["revision"]:
        raise ValueError("Check the current task ID and revision")
    step.pop("blocker",None)
    waiting = store.reason(rec,before)
    if waiting:
        raise ValueError(waiting)
    proof = decision["proof"]
    blocker = decision.get("blocker")
    code = step["stage"]
    if not blocker:
        if code=="03" and rec["scope"]["kind"]=="room":
            from room_services import verified
            verified(db,rec["scope"])
        if not proof.get("integration"):
            raise ValueError("Record where this result was integrated or checked")
        if code=="04P" and not (assignments.approved(rec,"04").get("empty") and proof.get("empty")):
            raise ValueError("Use the placement return and review checks")
        if code=="05M":
            raise ValueError("Use a scored material comparison")
        if code=="04" and not (proof.get("empty") or proof.get("placement")):
            raise ValueError("Pin the reviewed inventory and bounds or explain why it is empty")
        if code in ("09","10","11","12") and not proof.get("route"):
            raise ValueError("Record the tested route and views")
        if code=="10" and not all(proof.get(t) for t in ("desktop","mobile")):
            raise ValueError("Check both performance profiles")
    nxt = stages.decide(rec,code,decision["revision"],decision["reviewer"],decision["author"],proof,blocker)
    if save:
        store.change(db,h,before,after,"hold" if blocker else "local-review")
    return dict(area=area,saved=save,next=nxt)


def request(db,area,code,problem,save):
    """Keep additional checks with their original scope and reopen only the affected suffix."""
    h,before = live(db,area)
    after = deepcopy(before)
    rec = after[area]["record"]
    scope = rec["scope"]
    if code not in stages.CHECKS or code=="01" or not problem:
        raise ValueError("Choose a review stage and describe what changed")
    if code=="05M":
        if not assignments.approved(rec,"05"):
            raise ValueError("Check the baseline during 05 before requesting a material change")
        decision = materials.route(problem)
        if not decision["worker"]:
            return decision
    if code in stages.OPTIONAL:
        scope["needs"] = sorted(set(scope.get("needs",[]))|{stages.OPTIONAL[code]})
    if code in {"02","03"}:
        # Preserve the survey inputs and the earlier decision even for a repeated issue.
        scope.setdefault("extra",{})[code] = stages.digest([problem,h["revision"]])
    else:
        scope["inputs"][code] = stages.digest(problem)
    after[area]["record"] = stages.refresh(scope,rec)
    if save:
        from d1 import statement
        detail = statement("""insert into area_history(scene,area,revision,task,action,data)
                        values(?,?,?,?,?,?)""",(SCENE,area,h["revision"]+1,before[area]["task"],
                        "reason-"+code,stages.encode(problem)))
        store.change(db,h,before,after,"request-"+code,accepted=[detail])
    return dict(area=area,saved=save,stage=code,next=stages.current(after[area]["record"]))

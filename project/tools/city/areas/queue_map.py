"""Grow a compact wave around the last reviewed building. A repeated request resumes it."""
from collections import Counter
from copy import deepcopy

from areas.stages import adjacent, current, refresh
from areas.store import change, describe
from inventory import (PROJECT_ID, SCENE, alley_scopes, anchor, building_scope, child_scopes,
                       exterior_scope, index, outskirts, reports)


def queued(rows):
    return {name:r for name,r in rows.items() if r["wave"]}


def kind(row):
    return row["record"]["scope"]["kind"]


def done_through(row,code):
    step = current(row["record"])
    return not step or step["stage"]>code


def register(after,scope,wave=None,priority=None):
    name = scope["area"]
    old = after.get(name,{})
    if old:
        previous = old["record"]["scope"]
        for field in ("needs","extra"):
            if field in previous:
                scope[field] = previous[field]
        for code,value in previous["inputs"].items():
            if code not in {"01","02","03"}:
                scope["inputs"].setdefault(code,value)
    after[name] = dict(wave=old.get("wave") or wave,priority=old.get("priority") or priority,
                       record=refresh(scope,old.get("record")))
    if old.get("dispatch") and old["record"]==after[name]["record"]:
        after[name]["dispatch"] = old["dispatch"]


def arrange(header,before,amount=3,origin=None,exterior=None):
    checked = reports()
    sites = index()
    out = dict(outskirts())
    after = deepcopy(before)
    wave = header["wave"]
    active = {k:r for k,r in queued(before).items() if kind(r)=="building"}
    fresh = False
    focus = origin or header["anchor"] or anchor()
    if focus not in sites or (active and focus not in active) or (not active and focus!=anchor()):
        raise ValueError("Choose an active persistent building, starting with "+anchor())
    if set(active)-sites.keys():
        raise ValueError("An active building has left the eligible plan. Review its scope first")
    if not 1<=amount<=8:
        raise ValueError("Choose one to eight adjacent buildings")
    if exterior and exterior not in out:
        raise ValueError("Choose one listed exterior")
    # Register scope even where no one has started. The board only lists active tasks.
    for k in sites:
        register(after,building_scope(k,checked))
    for k,r in out.items():
        register(after,exterior_scope(k,r,checked))
    old_sites = {k for k in before if kind(before[k]) in ("building","surrounding")}
    if old_sites-(sites.keys() | out.keys()):
        raise ValueError("Review removed or renamed site IDs before replacing records")
    pending = [k for k in queued(after) if kind(after[k])!="surrounding" and not done_through(after[k],"11")]
    added = []
    if exterior:
        if not after[exterior]["wave"]:
            after[exterior].update(wave=max(1,wave),priority=80000+len(active))
            added.append(exterior)
    elif not pending:
        nearby = adjacent(sites,set(active),focus,amount)
        if nearby or not active:
            wave += 1
            fresh = True
            added = ([] if active else [focus])+nearby
            for i,k in enumerate(added):
                after[k].update(wave=wave,priority=100*wave+i)
    # A roof or wall references its parent's actual fit. It can be listed before it can be edited.
    active = {k:r for k,r in queued(after).items() if kind(r)=="building"}
    seen = set()
    for k,row in active.items():
        for i,sub in enumerate(child_scopes(k,checked)):
            seen.add(sub["area"])
            ready = done_through(row,"03B")
            register(after,sub,row["wave"] if ready else None,
                     10000+row["priority"]*100+i if ready else None)
    for i,sub in enumerate(alley_scopes(active,checked)):
        seen.add(sub["area"])
        ready = all(done_through(active[k],"03B") for k in sub["lots"])
        register(after,sub,wave if ready else None,50000+i if ready else None)
    for row in before.values():
        if kind(row)=="room":
            from room_plan import room_scope
            scope = row["record"]["scope"]
            parent = after[scope["parent"]]["record"]["scope"]
            register(after,room_scope(parent,scope["plan"]))
    removed = {k for k in before if kind(before[k]) in ("alley","roof","wall")}-seen
    if removed:
        raise ValueError("Review a changed boundary before retiring "+sorted(removed)[0])
    return after,added,wave,(focus if fresh else header["anchor"])


def brief(rows,limit=8):
    active = queued(rows)
    tasks = []
    for name,row in sorted(active.items(),key=lambda kv:(kv[1]["priority"],kv[0])):
        stage,state,task,hold = describe(row,rows)
        if state=="done":
            continue
        if state=="open" and row.get("dispatch") in ("ready","leased","returned"):
            state = row["dispatch"]
        tasks.append(dict(area=name,stage=stage,state=state,task=task,**({"reason":hold} if hold else {})))
    return dict(indexed=dict(Counter(map(kind,rows.values()))),active=len(active),pending=len(tasks),
                states=dict(Counter(t["state"] for t in tasks)),next=tasks[:limit])


def expand(db,apply=False,amount=3,origin=None,exterior=None):
    if apply:
        db.install(SCENE,PROJECT_ID)
    header,before = db.snapshot(SCENE)
    header = header or dict(scene=SCENE,revision=0,wave=0,anchor=None)
    after,added,wave,focus = arrange(header,before,amount,origin,exterior)
    changes = change(db,header,before,after,"expand",focus,wave) if apply else None
    if apply:
        _,after = db.snapshot(SCENE)
    return dict(scene=SCENE,mode="saved" if apply else "preview",wave=wave,focus=focus,added=added,
                changed=changes,**brief(after))

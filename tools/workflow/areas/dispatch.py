"""A coordinator claims and checks one immutable assignment. Workers handle JSON only."""
from copy import deepcopy
import json
import secrets
from d1 import statement as sql

from . import materials, packets
from .stages import current, decide, digest, encode, key
from .store import change, guard, publish

ONE = "insert into area_guard values(changes()=1)"


def event(header,packet,action,payload):
    return sql("insert into area_history(scene,area,revision,task,action,data) values(?,?,?,?,?,?)",
               (header["scene"],packet["area"],header["revision"]+1,packet["task"],action,encode(payload)))


def offer(db,work,save=False,expected_revision=None,*,register=None):
    h,rows = db.snapshot(work["scene"])
    if not h or work["area"] not in rows:
        raise ValueError("Unknown map job")
    if expected_revision is not None and h["revision"]!=expected_revision:
        raise ValueError("The map queue changed during preparation")
    row = rows[work["area"]]
    packet = packets.make(row,work)
    if not save:
        return packet
    lines = guard(h)+list(register(packet) if register else ())
    lines += [sql("""insert into area_packets(task,scene,area,stamp,packet,state) values(?,?,?,?,?,'ready')
               on conflict(task) do update set stamp=excluded.stamp,packet=excluded.packet,state='ready',
               owner=null,ticket=null,result=null,result_hash=null,expires=null,updated=current_timestamp
               where area_packets.state in ('rejected','ready','retired')""",
              (row["task"],h["scene"],work["area"],packet["stamp"],encode(packet))),ONE,
              event(h,packet,"prepared",packet)]
    publish(db,lines)
    return packet


def available(db,scene,profile,task=None,verify=None):
    h,rows = db.snapshot(scene)
    if not h:
        raise ValueError("No map queue")
    ready = db.rows("""select p.packet from area_packets p join area_progress a on a.scene=p.scene and a.task=p.task
        join tasks t on t.scene=p.scene and p.task=t.id where p.scene=? and a.state='open'
        and ((p.state='ready' and t.status='open') or
             (p.state='leased' and t.status='working' and p.expires<=unixepoch()))
        and (? is null or p.task=?) order by a.priority,a.area""",scene,task,task)
    held = {r["target"]:r["task"] for r in db.rows("""select r.target,r.task from area_reservations r
            join area_packets p on p.task=r.task where r.scene=? and
            (p.state='returned' or (p.state='leased' and p.expires>unixepoch()))""",scene)}
    for item in ready:
        p = json.loads(item["packet"])
        if rows[p["area"]]["stamp"]!=p["version"] or not packets.capable(p,profile):
            continue
        if any(held.get(k,p["task"])!=p["task"] for k in p["locks"]):
            continue
        if p!=packets.make(rows[p["area"]],p["work"]):
            raise ValueError("Rebuild the modified assignment")
        if verify:
            verify(p,rows)
        return h,p
    return h,None


def claim(db,scene,profile,task=None,minutes=30,verify=None):
    worker = key(profile["worker"])
    if type(minutes) is not int or not 1<=minutes<=240:
        raise ValueError("Set a lease between 1 and 240 minutes")
    h,p = available(db,scene,profile,task,verify)
    if not p:
        return None
    ticket = secrets.token_urlsafe(32)
    lines = guard(h)
    lines += [sql("""update area_packets set state='leased',owner=?,ticket=?,expires=unixepoch()+?,updated=current_timestamp
              where task=? and stamp=? and (state='ready' or (state='leased' and expires<=unixepoch()))""",
              (worker,digest(ticket),minutes*60,p["task"],p["stamp"])),ONE,
              sql("update tasks set status='working',updated=current_timestamp where id=? and scene=?",(p["task"],scene)),ONE,
              sql("""delete from area_reservations where scene=? and
                  (task=? or task in (select task from area_packets where state='leased' and expires<=unixepoch()))""",
                  (scene,p["task"]))]
    for target in p["locks"]:
        lines.append(sql("insert into area_reservations values(?,?,?)",(scene,target,p["task"])))
    lines.append(event(h,p,"leased",dict(worker=worker,minutes=minutes)))
    publish(db,lines)
    return dict(p,worker=worker,ticket=ticket,leaseMinutes=minutes)


def locate(db,scene,task,state):
    h,rows = db.snapshot(scene)
    q = db.rows("select * from area_packets where scene=? and task=? and state=?",scene,task,state)
    if not q:
        raise ValueError("No matching assignment")
    item = q[0]
    p = json.loads(item["packet"])
    row = rows[p["area"]]
    if row["task"]!=p["task"] or row["stamp"]!=p["version"] or p!=packets.make(row,p["work"]):
        raise ValueError("The assignment has changed")
    return h,rows,item,p


def receive(db,scene,result,verify=None):
    h,rows,item,p = locate(db,scene,result["task"],"leased")
    if result["worker"]!=item["owner"] or not secrets.compare_digest(digest(result["ticket"]),item["ticket"]):
        raise ValueError("Wrong task owner or lease")
    if not db.rows("select task from area_packets where task=? and expires>unixepoch()",p["task"]):
        raise ValueError("The assignment expired")
    checks = packets.validate(p,result)
    extra = verify(p,rows,result["output"]) if verify else ()
    data = result["output"]
    lines = guard(h)+list(extra or ())
    lines += [sql("""update area_packets set state='returned',result=?,result_hash=?,ticket=null,updated=current_timestamp
              where task=? and state='leased' and expires>unixepoch()""",(encode(data),digest(data),p["task"])),ONE,
              sql("update tasks set status='review',updated=current_timestamp where id=? and status='working'",(p["task"],)),ONE,
              event(h,p,"returned",dict(worker=item["owner"],proposal=data,checks=checks))]
    publish(db,lines)
    return dict(review=p["task"],result=digest(data),checks=checks)


def record_poses(p,result):
    by_id = {o["id"]:o for o in p["work"]["placement"]["objects"]}
    for pose in result["poses"]:
        obj = by_id[pose["id"]]
        yield sql("""insert into area_placements(scene,area,object,task,basis,family,asset,spec,pose,design,sources)
              values(?,?,?,?,?,?,?,?,?,?,?) on conflict(scene,object) do update set task=excluded.task,
              basis=excluded.basis,family=excluded.family,asset=excluded.asset,spec=excluded.spec,
              pose=excluded.pose,design=excluded.design,sources=excluded.sources
              where area_placements.area=excluded.area""",
              (p["scene"],p["area"],obj["id"],p["task"],obj["basis"],obj["family"],obj["asset"],
              encode(obj),encode(pose),result.get("designs",{}).get(obj["id"]),encode(obj["sources"])))
        yield ONE


def review(db,scene,task,reviewer,proof,accept,verify=None):
    h,rows,item,p = locate(db,scene,task,"returned")
    if key(reviewer)==item["owner"] or proof.get("result")!=item["result_hash"] or not proof.get("checks"):
        raise ValueError("Independently check the exact result")
    if not proof.get("sources") or not set(proof["sources"])<=set(p["work"]["sources"]):
        raise ValueError("Reference the assignment's evidence")
    keep = proof.get("keepBaseline",False)
    if keep and (accept or p["stage"]!="05M" or keep is not True):
        raise ValueError("A baseline decision requires a rejected material comparison")
    if accept or keep:
        if verify:
            verify(p,rows,json.loads(item["result"]))
        if not proof.get("integration"):
            raise ValueError("Check the integrated result before advancing")
        if p["stage"]=="05M":
            improved = materials.promote(p["work"]["material"],proof["comparison"])
            if accept and not improved:
                raise ValueError("Keep the previous material")
            if keep and improved and not proof.get("reason"):
                raise ValueError("Explain why the comparison does not justify the change")
        if p["stage"]=="04P":
            packets.layout.validate(p["work"]["placement"],json.loads(item["result"])["poses"])
            if not all(proof.get(k) for k in ("route","support","neighbours")):
                raise ValueError("Verify support, route and adjacent areas in the game")
    verdict = "accepted" if accept else "rejected"
    lines = [sql("update area_packets set state=?,updated=current_timestamp where task=? and state='returned'",(verdict,task)),ONE,
             sql("update tasks set status='open',updated=current_timestamp where id=? and status='review'",(task,)),ONE,
             sql("delete from area_reservations where task=? and scene=?",(task,scene)),
             event(h,p,verdict,dict(reviewer=reviewer,proof=proof))]
    after = deepcopy(rows)
    if accept or keep:
        if p["stage"]=="04P":
            lines.extend(record_poses(p,json.loads(item["result"])))
        decide(after[p["area"]]["record"],p["stage"],p["revision"],reviewer,item["owner"],proof)
    change(db,h,rows,after,verdict,accepted=lines)
    return dict(verdict=verdict,next=current(after[p["area"]]["record"]))


def withdraw(db,scene,task,reviewer,reason):
    """Return a stale packet to preparation without losing the proposal or its history."""
    if not reviewer or not reason.strip():
        raise ValueError("Record why this assignment needs replacement")
    h,rows = db.snapshot(scene)
    item = db.rows("select packet,owner,state from area_packets where scene=? and task=?",scene,task)
    if not item or item[0]["state"] not in ("ready","returned","leased"):
        raise ValueError("Choose a pending proposal or assignment")
    p = json.loads(item[0]["packet"])
    if item[0]["owner"]==key(reviewer) or rows[p["area"]]["task"]!=task:
        raise ValueError("Use an independent coordinator for the current assignment")
    lines = guard(h)
    lines += [sql("""update area_packets set state='retired',ticket=null,updated=current_timestamp
              where task=? and scene=? and (state in ('ready','returned') or
              (state='leased' and expires<=unixepoch()))""",(task,scene)),ONE,
              sql("update tasks set status='open',updated=current_timestamp where id=? and scene=?",(task,scene)),ONE,
              sql("delete from area_reservations where scene=? and task=?",(scene,task)),
              event(h,p,"withdrawn",dict(reviewer=reviewer,reason=reason))]
    publish(db,lines)
    return dict(withdrawn=task)

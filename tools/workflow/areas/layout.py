"""Try bounded draft arrangements. Use the same geometric checks for a human or model proposal."""
import math
import random

from . import boundary as fit
from .evidence import check_objects
from .stages import digest


def signature(contract,poses):
    """Compare prominent families and relative positions even if object IDs or colours change."""
    x,z,u,v = fit.polygon(contract["limit"]["outline"]).bounds
    objects = {r["id"]:r for r in contract["objects"]}
    rows = []
    for item in poses:
        obj = objects[item["id"]]
        if obj.get("repeatable") and obj["basis"]=="observed":
            continue
        a,_,b = item["at"]
        rows.append([obj["family"],round(4*(a-x)/(u-x)),round(4*(b-z)/(v-z)),round(item["yaw"]/90)%4])
    return sorted(rows)


def repeated(layouts,signature):
    if not signature:
        return False
    for s in layouts:
        pool = list(s)
        for item in signature:
            if item in pool:
                pool.remove(item)
        if (len(s)-len(pool))/max(len(s),len(signature))>=.8:
            return True
    return False


def validate(contract,poses):
    check_objects(contract)
    fit.check(contract,poses)
    by_id = {p["id"]:p for p in poses}
    for r in contract["objects"]:
        if not r.get("family"):
            raise ValueError("Supply the design family")
        p = by_id[r["id"]]
        if r.get("locked") and p!=r["locked"]:
            raise ValueError("Keep the known placement")
        if r["basis"]=="observed" and not r.get("locked"):
            raise ValueError("Lock each observed pose to its measured location")
    mark = signature(contract,poses)
    if any(obj["basis"]=="fictional" for obj in contract["objects"]) and repeated(contract.get("nearby",[]),mark):
        raise ValueError("This repeats a nearby arrangement")
    return mark


def candidates(obj,limit,trial):
    if obj.get("locked"):
        yield obj["locked"]
        return
    rng = random.Random(digest([obj["id"],trial]))
    p,lo,hi = fit.solid(limit)
    x,z,u,v = p.bounds
    w,h,d = obj["size"]
    for i in range(256):
        y = hi-h if obj["mount"]=="ceiling" else lo
        if obj["mount"] in ("suspended","wall"):
            y = rng.uniform(lo,hi-h)
        if obj["mount"]=="wall":
            a,b,c,e = limit["mount"]
            nx,nz = limit["normal"]
            length = math.hypot(c-a,e-b)
            t = rng.uniform(w/2,length-w/2)/length
            px,pz = a+t*(c-a)+nx*d/2,b+t*(e-b)+nz*d/2
            yaw = math.degrees(math.atan2(nx,nz))
        else:
            yaw = rng.choice([0,90,180,270])
            dx,dz = (d/2,w/2) if yaw%180 else (w/2,d/2)
            px,pz = rng.uniform(x+dx,u-dx),rng.uniform(z+dz,v-dz)
            if i%3==0:
                px = rng.choice([x+dx,u-dx])
            elif i%3==1:
                pz = rng.choice([z+dz,v-dz])
        yield dict(id=obj["id"],at=[round(px,7),round(y,7),round(pz,7)],yaw=round(yaw,7))


def propose(contract,attempt=1,count=3):
    """A draft is a fit suggestion. Leave interpretation and approval to a person or a worker."""
    allowed,fixed,targets = fit.prepare(contract)
    check_objects(contract)
    def order(r):
        w,h,d = r["size"]
        return (not r.get("locked"),-w*d,-h,r["id"])
    ideas,seen = [],[]
    outline = allowed[0].buffer(fit.EPS)
    if not 1<=count<=5:
        raise ValueError("Use one to five drafts")
    for trial in range(count*4):
        taken = list(fixed.values())
        poses = []
        for obj in sorted(targets.values(),key=order):
            for pose in candidates(obj,contract["limit"],[contract["area"],attempt,trial]):
                volume = fit.placed(obj,pose)
                if not outline.covers(volume[0]) or any(fit.clash(volume,other) for other in taken):
                    continue
                poses.append(pose)
                taken.append(volume)
                break
            else:
                break
        if len(poses)!=len(targets):
            continue
        try:
            mark = validate(contract,poses)
        except ValueError:
            continue
        if not repeated(seen,mark):
            seen.append(mark)
            ideas.append(dict(poses=poses,signature=mark))
        if len(ideas)>=count:
            break
    return ideas

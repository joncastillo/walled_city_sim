"""Validate the same metre-based volumes before work, on return and during integration."""
import math
from itertools import combinations

from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box, mapping, shape

EPS = 1e-6


def number(v):
    if type(v) not in (int,float) or not math.isfinite(v) or abs(v)>100000:
        raise ValueError("Expected a finite local coordinate")
    return float(v)


def polygon(value):
    p = shape(value)
    if p.geom_type not in ("Polygon","MultiPolygon") or not p.is_valid or p.is_empty or p.has_z or p.area<EPS:
        raise ValueError("Check the horizontal working polygon and holes")
    for v in p.bounds:
        number(v)
    return p


def volume(name,outline,lo,hi):
    if not name or number(hi)-number(lo)<EPS:
        raise ValueError("Check name and height range")
    return dict(id=name,outline=mapping(outline),bottom=lo,top=hi)


def solid(row):
    lo,hi = number(row["bottom"]),number(row["top"])
    if hi-lo<EPS:
        raise ValueError("Check volume height")
    return polygon(row["outline"]),lo,hi


def clash(a,b):
    left,lo,hi = a
    right,low,high = b
    return min(hi,high)-max(lo,low)>EPS and left.intersection(right).area>EPS


def swing(name,hinge,width,start,angle,bottom,height):
    # Circumscribe the arc so a chord cannot open a gap at the handle.
    radius = number(width)
    if not 0<abs(number(angle))<=360 or radius<=0:
        raise ValueError("Door sweep must have width and travel")
    steps = max(2,math.ceil(abs(angle)/5))
    r = radius/math.cos(math.radians(angle/steps/2))
    points = [hinge]
    for i in range(steps+1):
        a = math.radians(start+angle*i/steps)
        points.append((hinge[0]+math.sin(a)*r,hinge[1]+math.cos(a)*r))
    p = Polygon(points) if abs(angle)<360 else Point(hinge).buffer(r,quad_segs=18)
    return volume(name,p,bottom,bottom+height)


def corridor(name,points,width,lo,hi):
    if number(width)<=0:
        raise ValueError("Measure the route width")
    return volume(name,LineString(points).buffer(width/2,cap_style="round"),lo,hi)


def wall_face(a,b,bottom,top,depth,side=1):
    dx,dz = b[0]-a[0],b[1]-a[1]
    length = math.hypot(dx,dz)
    if length<EPS or number(depth)<=0 or side not in (-1,1):
        raise ValueError("Check the wall endpoints, side and depth")
    nx,nz = dz*side/length,-dx*side/length
    face = Polygon([a,b,(b[0]+nx*depth,b[1]+nz*depth),(a[0]+nx*depth,a[1]+nz*depth)])
    return dict(**volume("wall",face,bottom,top),mount=list(a)+list(b),normal=[nx,nz])


def prepare(contract):
    allowed = solid(contract["limit"])
    fixed = {r["id"]:solid(r) for r in contract["fixed"]}
    if len(fixed)!=len(contract["fixed"]) or not all(fixed):
        raise ValueError("Give each reserved volume an ID")
    targets = {r["id"]:r for r in contract["objects"]}
    if not targets or len(targets)!=len(contract["objects"]) or not all(targets) or targets.keys() & fixed.keys():
        raise ValueError("List unique editable objects separate from fixed fixtures")
    if not contract.get("walkChecked") or not contract.get("fixturesChecked"):
        raise ValueError("Inspect access and fixtures before handing out a placement")
    for r in targets.values():
        w,h,d = map(number,r["size"])
        if min(w,h,d)<=0 or h>allowed[2]-allowed[1]+EPS or w*d>allowed[0].area+EPS:
            raise ValueError("Object cannot fit the assigned area")
        mount = r["mount"]
        if mount not in ("floor","wall","ceiling","suspended"):
            raise ValueError("Choose a supported mount")
        if mount=="wall" and not contract["limit"].get("mount"):
            raise ValueError("Assign the exact wall face")
        if contract["limit"].get("mount") and mount!="wall":
            raise ValueError("A wall assignment needs wall-mounted objects")
        if not r.get("sources") or r.get("basis") not in ("observed","inferred","fictional"):
            raise ValueError("Give every object its sources and placement basis")
        if not r.get("asset"):
            raise ValueError("Pin the object asset and version")
    return allowed,fixed,targets


def placed(assignment,pose):
    if set(pose)!={"id","at","yaw"}:
        raise ValueError("Only an object ID, foot position and yaw are editable")
    x,y,z = map(number,pose["at"])
    yaw = number(pose["yaw"])
    if abs(yaw)>360:
        raise ValueError("Use degrees for yaw")
    w,h,d = assignment["size"]
    # Three's positive yaw rotates local +Z toward +X.
    pad = box(x-w/2,z-d/2,x+w/2,z+d/2)
    return affinity.rotate(pad,-yaw,origin=(x,z)),y,y+h


def check(contract,poses):
    allowed,fixed,targets = prepare(contract)
    if not isinstance(poses,list) or len(poses)!=len(targets) or {p["id"] for p in poses}!=targets.keys():
        raise ValueError("Return every assigned ID exactly once")
    positions = {}
    for pose in poses:
        name = pose["id"]
        spec = targets[name]
        p,lo,hi = placed(spec,pose)
        if lo<allowed[1]-EPS or hi>allowed[2]+EPS or not allowed[0].buffer(EPS).covers(p):
            raise ValueError(name+" leaves its assigned area")
        if spec["mount"]=="floor" and abs(lo-allowed[1])>EPS:
            raise ValueError(name+" floats above the floor")
        if spec["mount"]=="ceiling" and abs(hi-allowed[2])>EPS:
            raise ValueError(name+" misses the ceiling")
        if spec["mount"]=="wall":
            a,b,c,d = contract["limit"]["mount"]
            nx,nz = contract["limit"]["normal"]
            angle = math.radians(pose["yaw"])
            if math.cos(angle)*nz+math.sin(angle)*nx<1-1e-7 or p.distance(LineString([(a,b),(c,d)]))>.002:
                raise ValueError(name+" misses the assigned face")
        for other,block in fixed.items():
            if clash((p,lo,hi),block):
                raise ValueError(name+" overlaps "+other)
        positions[name] = (p,lo,hi)
    for a,b in combinations(positions,2):
        if clash(positions[a],positions[b]):
            raise ValueError(a+" overlaps "+b)
    return positions

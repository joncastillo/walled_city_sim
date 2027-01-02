"""Place balcony cages, stair rails, aerials and roof crossings.

Photographs from 1989 to 1993 show barred balconies on the outer fronts and a
forest of aerials. Written accounts mention planks and metal ladders between
roofs. Corrugated sheets as crossings are our assumption. Every position here
is an estimate, drawn from a fixed random seed for each lot.
"""
import math
import random

import shapely as sh
from shapely.geometry import LineString, Point

from fit import RESTRICTED
from services import front, levels, rows_of, section, solids
from shells import MODEL_ROOFS, pieces

BAY = 2.9             # usual width of one balcony
FOREST = 14           # square metres of roof for each aerial pole
MOST = 20             # aerials on one roof
CLOSED = RESTRICTED.buffer(1)


def edges(shape):
    for part in pieces(shape):
        c = list(sh.orient_polygons(part).exterior.coords)
        for (ax,az),(bx,bz) in zip(c,c[1:]):
            run = math.hypot(bx-ax,bz-az)
            if run > .3:
                yield ax,az,(bx-ax)/run,(bz-az)/run,run


def lots(m):
    for key,b in sorted(m.buildings.items()):
        roof = m.roofs.get(key)
        if b.kind != "estate" and b.h >= 5 and roof is not None and not roof.is_empty:
            yield key,b,roof,random.Random(key)


def balconies(m):
    solid = solids(m)
    for key,b,roof,dice in lots(m):
        rows,n = rows_of(key,b),0
        for ax,az,ux,uz,run in edges(roof):
            if run < 1.6:
                continue
            bays = max(1,round(run/BAY))
            wide = run/bays
            for i in range(bays):
                x,z = ax+ux*wide*(i+.5),az+uz*wide*(i+.5)
                nx,nz = uz,-ux
                reach = LineString([(x+nx*.05,z+nz*.05),(x+nx*1.2,z+nz*1.2)]).buffer(wide/2-.1,cap_style="flat")
                if not front(solid,x,z,nx,nz) or solid.intersects(reach) or reach.intersects(CLOSED) or dice.random() > .68:
                    continue
                # The first slab is over the doors and mains, so balconies start above it.
                levels = [r for r in range(1,rows) if dice.random() < .8]
                if not levels:
                    continue
                n += 1
                half = wide/2-.12
                stack = dict(id=f"building/{key}/balcony/{n}",lot=key,h=b.h,rows=rows,levels=levels,
                             at=[x-ux*half,z-uz*half,x+ux*half,z+uz*half],
                             tint=dice.randrange(6),open=[r for r in levels if dice.random() < .3])
                if key=="yi-hok" and n==1:
                    fit_yi_hok(m,stack,ax,az,ux,uz,run)
                yield stack


def fit_yi_hok(m,stack,ax,az,ux,uz,run):
    """The seeded stack blocks meter bank 3. Bay 7 looks over the low centre opposite."""
    from facade_clearance import columns
    pitch = run/columns(run)
    x,z = ax+ux*6.5*pitch,az+uz*6.5*pitch
    low = levels(stack["h"],stack["rows"])[min(stack["levels"])]
    across = section(m,low-.1)
    if not front(across,x,z,uz,-ux):
        raise ValueError("Check the outlook from the Yi Hok balconies")
    half = pitch/2-.12
    reach = LineString([(x+uz*.05,z-ux*.05),(x+uz*1.2,z-ux*1.2)]).buffer(half+.02,cap_style="flat")
    if across.intersects(reach) or reach.intersects(CLOSED):
        raise ValueError("Check the Yi Hok balcony projection")
    # Keep the original guide so a move cannot introduce new appliances or change their circuits.
    stack["guideAt"] = stack["at"]
    stack["at"] = [x-ux*half,z-uz*half,x+ux*half,z+uz*half]


def hatch_shapes(key):
    return sh.union_all([sh.Polygon(i["xz"]).buffer(.5) for i in MODEL_ROOFS["lots"].get(key,[])])


def aerials(m, taken={}):
    for key,b,roof,dice in lots(m):
        room = roof.buffer(-.45).difference(sh.union_all([hatch_shapes(key),CLOSED,taken.get(key,sh.Point())]))
        if room.is_empty:
            continue
        x0,z0,x1,z1 = room.bounds
        found = []
        for _ in range(400):
            if len(found) >= min(MOST,max(1,round(roof.area/FOREST))):
                break
            x,z = dice.uniform(x0,x1),dice.uniform(z0,z1)
            if room.covers(Point(x,z)) and all(math.dist((x,z),p) > 1.1 for p in found):
                found.append((x,z))
                # Most aerials point the same way, toward the transmitter.
                yield dict(id=f"building/{key}/roof/aerial-{len(found)}",lot=key,at=[x,z],y=b.h,
                           h=dice.uniform(2.6,6.6),lean=[dice.gauss(0,.22),dice.gauss(0,.22)],bend=dice.gauss(0,.12),turn=-.6+dice.gauss(0,.25),heads=dice.choice([1,2,2,3,3]))


def leads(m, faces, poles, cages):
    """One loose aerial cable from each pole, over the roof edge and down outside to a flat.

    A 1993 book photograph (City of Darkness, p. 35) shows them hanging over the balconies, not bundled.
    """
    solid = solids(m)
    for r in poles:
        key = r["lot"]
        rows = rows_of(key,m.buildings[key])
        dice = random.Random(r["id"])
        walls = [w for w in faces.get(key,[]) if math.dist(w[:2],w[2:]) > 1.2]
        if not walls or not rows:
            continue
        pole = Point(r["at"])
        ax,az,bx,bz = min(walls,key=lambda w:LineString([w[:2],w[2:]]).distance(pole))
        run = math.dist((ax,az),(bx,bz))
        ux,uz = (bx-ax)/run,(bz-az)/run
        nx,nz = uz,-ux
        t = (r["at"][0]-ax)*ux+(r["at"][1]-az)*uz+dice.gauss(0,.7)
        t = min(max(t,.3),run-.3)
        # Most serve the upper flats.
        floor = max(0,rows-1-int(dice.expovariate(.45)))
        level = levels(r["y"],rows)[floor]
        x,z = ax+ux*t,az+uz*t
        caged = any(LineString([c["at"][:2],c["at"][2:]]).distance(Point(x,z)) < .1 for c in cages if c["lot"] == key)
        off = .84 if caged else .05
        h,points = r["y"],[(*r["at"],r["y"]+.04)]
        # Over the ledge, then down.
        points += [(x-nx*.1,z-nz*.1,h+m.ledge.get(key,0)+.03),(x+nx*off,z+nz*off,h-(.25 if caged else .05))]
        # Slack: the cable wanders a little on its way down.
        y = h-1.4
        while y > level+2:
            slide = dice.gauss(0,.07)
            points.append((x+ux*slide+nx*(off+.03),z+uz*slide+nz*(off+.03),y))
            y -= 2.2
        points += [(x+nx*off,z+nz*off,level+1.75),(x-nx*.15,z-nz*.15,level+1.95)]
        # An inside corner can leave no room for a hanging cable.
        if solid.intersects(sh.MultiPoint([p[:2] for p in points[2:-1]])):
            continue
        yield dict(id=f"building/{key}/aerial-lead/{r['id'].rsplit('-',1)[1]}",lot=key,pale=dice.random() < .7,
                   at=[v for a,c,b in points for v in (a,b,c)])


def crossings(m):
    """A plank or sheet over each narrow gap, a sheet at each low step or joint, and a ladder at each climbable step."""
    rows = [(key,b,roof) for key,b,roof,_ in lots(m)]
    tree = sh.STRtree([r for *_,r in rows])
    for i,j in sorted(zip(*map(list,tree.query([r for *_,r in rows],predicate="dwithin",distance=2.2)))):
        if i >= j:
            continue
        (a,one,here),(c,two,there) = rows[i],rows[j]
        step,gap = abs(one.h-two.h),here.distance(there)
        dice = random.Random(a+c)
        if gap > .15 and max(m.ledge.get(a,0),m.ledge.get(c,0)) > .8:
            continue    # Nobody lays a plank over a waist-high wall.
        # A plank rests on the raised edges, so its slope counts them too.
        slope = abs(one.h+m.ledge.get(a,0)-two.h-m.ledge.get(c,0))
        if gap > .15 and max(step,slope) > 1 or gap <= .15 and step > 4.5:
            continue
        # The middle of the stretch where the two roofs are closest.
        best = None
        for ax,az,ux,uz,run in edges(here):
            near = [t for t in [.45+.2*k for k in range(max(0,int((run-.9)/.2)+1))]
                    if there.distance(Point(ax+ux*t,az+uz*t)) < gap+.12]
            if near and (best is None or len(near) > best[0]):
                t = near[len(near)//2]
                best = (len(near),ax+ux*t,az+uz*t,uz,-ux)
        if not best:
            continue
        _,x,z,nx,nz = best
        if Point(x,z).distance(CLOSED) < 1:
            continue
        if gap > .15:
            over = .45
            line = LineString([(x-nx*over,z-nz*over),(x+nx*(gap+over),z+nz*(gap+over))])
            if any(r.intersects(line) and b.h > max(one.h,two.h)+.1 for _,b,r in (rows[k] for k in tree.query(line))):
                continue
            yield dict(id=f"building/{a}/roof/crossing-{c}",kind=dice.choice(["sheet","plank"]),
                       at=[v for p in line.coords for v in p],y=[one.h+m.ledge.get(a,0),two.h+m.ledge.get(c,0)])
            continue
        low,high = min(one.h,two.h),max(one.h,two.h)
        side = 1 if one.h < two.h else -1
        if step < .15:
            # A sheet laid flat over the joint.
            line = LineString([(x-nx*.5,z-nz*.5),(x+nx*(gap+.5),z+nz*(gap+.5))])
            if sh.union_all([here,there]).buffer(.1).covers(line):
                yield dict(id=f"building/{a}/roof/crossing-{c}",kind="sheet",at=[v for p in line.coords for v in p],y=[high,high])
        elif step < 1:
            # A sheet that leans on the edge of the higher roof.
            reach = .5+step*1.4
            foot = (x-nx*side*reach,z-nz*side*reach)
            if (here if side == 1 else there).covers(Point(foot)):
                yield dict(id=f"building/{a}/roof/crossing-{c}",kind="sheet",at=[*foot,x,z],y=[low,high])
        else:
            # Stand on the lower roof, a little off the wall.
            foot = Point(x-nx*side*.3,z-nz*side*.3)
            lower = here if side == 1 else there
            if lower.covers(foot):
                yield dict(id=f"building/{a}/roof/ladder-{c}",kind="ladder",
                           at=[foot.x,foot.y,x-nx*side*.06,z-nz*side*.06],y=[low,high])

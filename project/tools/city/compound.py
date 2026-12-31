"""Pitched roofs and windows for the old yamen buildings round the central courtyard.

Photographs (City of Darkness, pp. 124-125 and 134) show gabled houses with tiled roofs, cream plaster over brick and
small windows with green frames, two storeys high beside the courtyard. The plan gives the outlines. The ridge runs
along the longer side. Its pitch, the eaves and the window spacing are estimates.
"""
import math

import shapely as sh
from shapely.geometry import LineString, Point, Polygon

from shells import clean, pieces

LOTS = ("old-peoples-centre","yamen-east","yamen-hall","yamen-north-wing","yamen-rear","yamen-west")
PITCH = math.tan(math.radians(24))
OVER = .3             # overhang at the eaves
RIB = .32             # distance between the rows of round tiles
STEP = 3.2            # distance between windows


def roofs(m):
    solid = {k:sh.union_all([p for *_,p in b.plates]) for k,b in m.buildings.items() if b.plates}
    for key in LOTS:
        b = m.buildings[key]
        plan = max(pieces(m.roofs[key]),key=lambda p:p.area)
        c = list(plan.minimum_rotated_rectangle.exterior.coords)
        a,z = max(zip(c,c[1:]),key=lambda e:math.dist(*e))
        size = math.dist(a,z)
        ux,uz = (z[0]-a[0])/size,(z[1]-a[1])/size
        o = plan.minimum_rotated_rectangle.centroid
        across = lambda x,y: (x-o.x)*-uz+(y-o.y)*ux
        half = max(abs(across(*p)) for p in plan.exterior.coords)
        rise = lambda x,y: b.h+(half-abs(across(x,y)))*PITCH
        cover = plan.buffer(OVER,join_style="mitre")
        far = 200
        slopes,ribs = [],[]
        for side in (1,-1):
            zone = Polygon([(o.x+ux*s*far-uz*side*d,o.y+uz*s*far+ux*side*d) for s,d in ((-1,0),(1,0),(1,far),(-1,far))])
            for p in pieces(clean(cover.intersection(zone))):
                ring = list(sh.orient_polygons(p).exterior.coords)[:-1]
                slopes.append([v for x,y in ring for v in (x,rise(x,y),y)])
                along = [(x-o.x)*ux+(y-o.y)*uz for x,y in ring]
                for n in range(math.ceil(min(along)/RIB),math.floor(max(along)/RIB)+1):
                    cut = LineString([(o.x+ux*n*RIB-uz*side*d,o.y+uz*n*RIB+ux*side*d) for d in (.02,far)]).intersection(p)
                    for g in sh.get_parts(cut):
                        if g.geom_type == "LineString" and g.length > .3:
                            ribs.append([v for x,y in (g.coords[0],g.coords[-1]) for v in (x,rise(x,y),y)])
        ridge = LineString([(o.x-ux*far,o.y-uz*far),(o.x+ux*far,o.y+uz*far)])
        ends,windows = [],[]
        others = sh.union_all([p for k,p in solid.items() if k != key])
        ring = list(sh.orient_polygons(plan).exterior.coords)
        for p,q in zip(ring,ring[1:]):
            run = math.dist(p,q)
            if run < .05:
                continue
            # The wall goes on up to the roof, with a corner where it passes the ridge.
            cut = LineString([p,q]).intersection(ridge)
            stops = [p,*([cut.coords[0]] if cut.geom_type == "Point" else []),q]
            ends += [[*s,rise(*s),*t,rise(*t)] for s,t in zip(stops,stops[1:]) if math.dist(s,t) > .01]
            dx,dz = (q[0]-p[0])/run,(q[1]-p[1])/run
            nx,nz = dz,-dx
            for n in range(int((run-1.2)/STEP)+1 if run > 2.4 else 0):
                t = run/2+(n-int((run-1.2)/STEP)/2)*STEP
                x,y = p[0]+dx*t,p[1]+dz*t
                if others.distance(Point(x+nx*.6,y+nz*.6)) > .5:
                    windows += [[x,h,y,nx,nz] for h in ([1.1,3.1] if b.h > 4.5 else [1.2])]
        yield dict(id=f"building/{key}/roof/tiles",lot=key,eave=b.h,slopes=slopes,ribs=ribs,ends=ends,windows=windows)

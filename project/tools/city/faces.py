"""Remove shared faces at build time. Keep the surveyed plates for collision."""
import math

import shapely as sh
from shapely.geometry import LineString

from shells import GRID, pieces

EPS = GRID*2


def edges(shape):
    # Both outer rings and holes put the solid to the left.
    p = sh.orient_polygons(shape)
    for ring in [p.exterior, *p.interiors]:
        for a,b in zip(ring.coords,ring.coords[1:]):
            if math.dist(a,b) > GRID:
                yield a,b


def minus(panel, cut):
    """Subtract a horizontal interval at the overlapping storeys only."""
    a,b,y,h = panel
    l,r,lo,hi = cut
    l,r,lo,hi = max(a,l),min(b,r),max(lo,y),min(hi,h)
    if r-l <= GRID or hi <= lo:
        yield panel
        return
    if l-a > EPS:
        yield (a,l,y,h)
    if b-r > EPS:
        yield (r,b,y,h)
    if lo > y:
        yield (l,r,y,lo)
    if hi < h:
        yield (l,r,hi,h)


def exposed(index, edge, candidates, all_edges):
    (x,z),(a,b),y,h = edge
    length = math.hypot(a-x,b-z)
    u,v = (a-x)/length,(b-z)/length
    panels = [(0,length,y,h)]
    for j in candidates:
        if j == index:
            continue
        (p,q),(r,s),lo,hi = all_edges[j]
        if lo >= h or hi <= y:
            continue
        # Cut an opposing edge even if it has different intermediate corners.
        if max(abs(u*(q-z)-v*(p-x)),abs(u*(s-z)-v*(r-x))) > EPS:
            continue
        left,right = (r-x)*u+(s-z)*v,(p-x)*u+(q-z)*v
        if right <= left:
            continue
        panels = [piece for panel in panels for piece in minus(panel,(left,right,lo,hi))]
        if not panels:
            break
    for start,end,lo,hi in panels:
        yield [x+u*start,z+v*start,x+u*end,z+v*end,lo,hi]


def exterior(plates, retained=()):
    """A plate holds (key, material, bottom, top, polygon). Output follows input."""
    # Only the new plates are emitted. Retained faces supply contact tests.
    original = len(plates)
    plates = [*plates,*retained]
    shapes = [p for *_,p in plates]
    tree = sh.STRtree(shapes)
    all_edges = []
    intervals = []
    for _,_,y,h,p in plates:
        start = len(all_edges)
        all_edges.extend((a,b,y,h) for a,b in edges(p))
        intervals.append(range(start,len(all_edges)))
    lines = [LineString([a,b]) for a,b,_,_ in all_edges]
    adjacent = sh.STRtree(lines).query(lines, predicate="dwithin", distance=EPS)
    neighbours = [[] for edge in all_edges]
    for i,j in zip(*adjacent):
        neighbours[i].append(j)
    for k,(_,_,y,h,p) in enumerate(plates[:original]):
        near = sorted(tree.query(p))
        above = [shapes[j] for j in near if plates[j][2] == h]
        below = [shapes[j] for j in near if plates[j][3] == y]
        top = list(pieces(p.difference(sh.union_all(above)))) if above else [p]
        base = [] if y==0 else list(pieces(p.difference(sh.union_all(below)))) if below else [p]
        sides = [s for i in intervals[k]
                 for s in exposed(i,all_edges[i],sorted(neighbours[i]),all_edges)]
        yield sides,top,base

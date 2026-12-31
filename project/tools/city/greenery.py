"""Place the trees, hedge and plant pots that photographs show. survey/city/trees.json holds the readings."""
import math

from shapely.geometry import LineString, Point

from elevation import FIT
from plan import local, read

TREES = read("trees")
KEEP = .75            # clear of every walking line


def along(x):
    """The point on the south front line for a column of the panorama."""
    a,b = FIT["baseline"]
    t = (x-a[2])/(b[2]-a[2])
    return local(*(p+t*(q-p) for p,q in zip(a[:2],b[:2])))


def greenery(m, walk):
    routes = [LineString(p) for p in m.paths.values()]
    south = TREES["south"]
    (ax,az),(bx,bz) = along(0),along(1000)
    size = math.dist((ax,az),(bx,bz))
    # Away from the city, towards the sports ground.
    nx,nz = -(bz-az)/size,(bx-ax)/size
    def place(x):
        """Out from the fronts, and further when a walking line or a wall is in the way."""
        px,pz = along(x)
        for more in range(40):
            d = south["away"]+more*.25
            p = Point(px+nx*d,pz+nz*d)
            if min(r.distance(p) for r in routes) > KEEP and m.ground.distance(p) > KEEP:
                return p
    for n,t in enumerate(south["trees"],1):
        p = place(t["x"])
        yield dict(id=f"tree/lung-chun-{n}",kind="tree",at=[p.x,p.y],height=t["height"],spread=t["spread"])
    hedge = south["hedge"]
    first,last = place(hedge["from"]),place(hedge["to"])
    count = round(first.distance(last)/1.3)
    for n in range(count+1):
        p = LineString([first,last]).interpolate(n/count,normalized=True)
        p = Point(p.x+nx*1.6,p.y+nz*1.6)
        yield dict(id=f"shrub/lung-chun-{n+1}",kind="shrub",at=[p.x,p.y],height=hedge["height"],spread=1.5)
    yard = TREES["yamen"]
    for kind,rows,height,spread in (("bare",yard["bare"],5.6,4.2),("palm",yard["palms"],7,2.6),("pot",yard["pots"],1.1,.7)):
        for n,uv in enumerate(rows,1):
            x,z = local(*uv)
            yield dict(id=f"{'shrub' if kind == 'pot' else 'tree'}/yamen-{kind}-{n}",kind=kind,at=[x,z],
                       height=height*(1+.12*((n*7)%5-2)/2),spread=spread)

"""Place the boundary wall, sheds and two survey wells. The well photo is for shape only."""
import math

from shapely.geometry import LineString, Point

from datum import level
from geodesy import resident
from oblique import A
from plan import local, read

YARDS = read("yards")
CLEAR = .55           # half the width of the walking line beside a shed
RIM = .5              # provisional outside radius in metres


def wells():
    for well in YARDS["wells"]:
        yield dict(id="well/"+well["id"],kind="well",at=list(local(*resident(well["sheet"]))),radius=RIM)


def seen(xy, rise):
    """Ground position under a mark in the aerial that stands `rise` metres above the lane."""
    height = 12
    for _ in range(8):
        uv = A.plane(xy,height+rise)
        height = level(*uv)
    return local(*uv)


def yards(m):
    wall = YARDS["wall"]
    line = LineString([seen(p,wall["height"]) for p in wall["top"]])
    yield dict(id="yard/west-wall",kind="wall",at=[v for p in line.coords for v in p],height=wall["height"])
    routes = [LineString(p) for p in m.paths.values()]
    colors = iter(YARDS["sheds"]["colors"])
    for kind in ("awning","shed"):
        for n,mark in enumerate(YARDS["sheds"][kind],1):
            spot = Point(seen(mark,2.4))
            along = line.project(spot)
            a,b = line.interpolate(along-.5),line.interpolate(along+.5)
            ux,uz = b.x-a.x,b.y-a.y
            foot = line.interpolate(along)
            # Towards the fronts.
            nx,nz = (uz,-ux) if Point(foot.x+uz,foot.y-ux).distance(m.ground) < foot.distance(m.ground) else (-uz,ux)
            room = foot.distance(m.ground)
            # An awning covers the whole lane. A shed leans on the wall and leaves the lane open.
            free = min(r.distance(foot) for r in routes)-CLEAR
            deep = room-.15 if kind == "awning" else min(1.7,free-.12)
            yield dict(id=f"yard/west-{kind}-{n}",kind=kind,at=[foot.x+nx*.12,foot.y+nz*.12],along=[ux,uz],out=[nx,nz],
                       deep=deep,wide=2.0 if kind == "awning" else 3.0,color=next(colors))
    yield from wells()

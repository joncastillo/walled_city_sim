"""Resident pixels, unrotated Lands Department sheets and HK1980 coordinates.

All three conversions are invertible. A small numeric round trip error does
not imply the ink, paper or ground location is known to that precision.
"""
import json
import math
from pathlib import Path

GRID = json.loads((Path(__file__).resolve().parents[2] /
                   "world/kowloon/survey/city/grid.json").read_text(encoding="ascii"))
PRIMARY = GRID["primary"]
COLUMNS = GRID["fit"]


def sheet(uv):
    """Resident drawing -> May 1987 survey on the original GeoTIFF."""
    u, v = uv
    return tuple(a*u + b*v + c for a, b, c in COLUMNS)


def resident(xy):
    (a,b,c),(d,e,f) = COLUMNS
    x,y = xy[0]-c,xy[1]-f
    det = a*e-b*d
    return ((x*e-y*b)/det, (a*y-d*x)/det)


def grid(xy, source=PRIMARY):
    _, dx, dy, east, north = GRID["sheets"][source]
    return (east+dx*xy[0], north+dy*xy[1])


def on_sheet(en, source=PRIMARY):
    _, dx, dy, east, north = GRID["sheets"][source]
    return ((en[0]-east)/dx, (en[1]-north)/dy)


def hk(uv):
    """Return estimated easting, northing in HK1980 metres."""
    return grid(sheet(uv))


def drawing(en):
    return resident(on_sheet(en))


ORIGIN = hk((746,454))
NORTH = hk((725,361))
SPAN = math.dist(ORIGIN,NORTH)
SIN, COS = ((n-o)/SPAN for n,o in zip(NORTH,ORIGIN))


def oriented(en):
    """HK1980 -> a metric x,z aligned with the two Kwong Ming junctions."""
    de, dn = (a-b for a,b in zip(en,ORIGIN))
    return (de*COS-dn*SIN, 8-de*SIN-dn*COS)


def unrotate(xz):
    x, z = xz
    return (ORIGIN[0]+x*COS-(z-8)*SIN, ORIGIN[1]-x*SIN-(z-8)*COS)


def metric(u,v):
    return oriented(hk((u,v)))


def distances():
    for name, a, b in [
        ("kwong-ming",(746,454),(725,361)),
        ("north",(10,218),(654,20)),
        ("west",(10,218),(137,664)),
        ("south",(151,654),(844,498.5))
    ]:
        yield dict(name=name,ends=[a,b],grid=round(math.dist(hk(a),hk(b)),3),
                   game=round(math.dist(a,b)*26/math.hypot(93,21),3))

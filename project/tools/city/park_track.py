"""Visible sections of the 1989 Carpenter Road Park cycle track.

Coordinates are in the private rectified review crop, 660 by 509 px.
The October survey locates the park and courts. The later sheet is
a comparison, never a source for the part out of frame.
"""
from cobb import PREVIEW
from geodesy import drawing
from survey_marks import EAST

EASTING, NORTHING = 837596.7912410642, 821390.3549283183
DX, DY = .20484599548387097, .2048293912903226
LEVEL = 8.0
WIDTH, HEIGHT = 660,509
# C = Cobb 1989. A = second high oblique around 1989.
# Each line stops where it can no longer be followed. The two rims and the
# visible crossing are separate so this does not create a new walk route.
LINES = [
    ("practice","pad","C", [360,119,357,99,361,79,369,64,382,54,399,50,418,55,434,66,446,84,
                             454,103,458,123,453,143,442,159,425,171,404,174,388,169,374,157,366,141]),
    ("bank","rim","C", [364,159,356,142,350,116,350,96,357,78,367,65,381,55,397,51,412,54,426,61,440,77,449,94,454,113,452,131]),
    ("east","ride","C", [409,51,430,57,458,76,493,102,523,120,540,136,549,154,551,172,548,188,
                           539,204,524,219,508,228,479,237,457,239,430,233,398,225,378,226,357,234,
                           336,249,316,266,304,279,300,293,301,306,307,319,318,328,334,333,356,334,
                           374,340,389,351,399,366,403,383,402,402,394,420,381,435,364,444,345,448,
                           327,444,306,432,286,414,265,395,237,371,216,350,190,324,
                           164,298,144,281,127,270,106,263,82,262,60,268,37,281,20,299,1,321]),
    ("bend","ride","C", [34,353,46,322,58,305,73,293,92,286,108,284,127,289,143,299,160,318]),
    ("lower","ride","A",[160,318,177,334,191,347,202,359,207,379,212,398,221,409,241,421,263,427,281,425,296,422]),
    ("bridge","flyover","C", [86,382,109,352,135,326,163,300,198,266,240,219,298,155,336,108,
                               354,84,367,66,392,52,410,51,430,56]),
]


def position(x,y):
    return drawing((EASTING+DX*x,NORTHING-DY*y))


def trace(kind,x,y):
    ground = position(x,y)
    if kind!="flyover":
        return ground
    # The elevated strip crosses the bends in the same frame. Allow an
    # estimated three metre rise there, tapering to the circular area.
    # A ray through the preview and its full-size copy is the same ray.
    rise = 3*max(0,min(1,(y-84)/168))
    return PREVIEW.plane(PREVIEW.project(ground,LEVEL),LEVEL+rise)


def track():
    for key,kind,view,xy in LINES:
        points = [trace(kind,x,y) for x,y in zip(xy[::2],xy[1::2],strict=True)]
        name = "Cycling track" if key=="east" else ""
        at = position(370,243) if name else points[len(points)//2]
        yield dict(id="carpenter-"+key,kind=kind,sheet=EAST,name=name,
                   at=[round(v,1) for v in at],path=[round(v,1) for p in points for v in p],
                   view=view)

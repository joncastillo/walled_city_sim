"""Place both estate sheets on HK1980 before the separate game fit."""
import math
from statistics import mean

from geodesy import grid
from plan import read

CONTROL = read("estate-control")
PO = CONTROL["meiPo"]
TIE = CONTROL["comparison"]
OUTLINES = read("estate")


def pairs(indices):
    source=OUTLINES["mei-tung"]["at"]
    return [(source[i],grid(TIE["marks"][str(i)],TIE["sheet"])) for i in indices]


def fit():
    points=pairs(TIE["controls"])
    x,z=(mean(p[i] for p,q in points) for i in range(2))
    e,n=(mean(q[i] for p,q in points) for i in range(2))
    rows=[(u-x,v-z,a-e,b-n) for (u,v),(a,b) in points]
    total=sum(u*u+v*v for u,v,a,b in rows)
    c=sum(u*a-v*b for u,v,a,b in rows)/total
    s=sum(v*a+u*b for u,v,a,b in rows)/total
    return e-c*x-s*z,n-s*x+c*z,c,s


E,N,C,S=fit()


def to_grid(p):
    x,z=p
    return E+C*x+S*z,N+S*x-C*z


def to_comparison(q):
    a,b=q[0]-E,q[1]-N
    scale=C*C+S*S
    return (C*a+S*b)/scale,(S*a-C*b)/scale


def po_grid(sheet):
    return [grid(p,sheet) for p in PO["outline"][sheet]]


def outline(key):
    if key=="mei-po-house":
        return po_grid(PO["sheet"])
    if key=="mei-tung-house":
        return [to_grid(p) for p in OUTLINES["mei-tung"]["at"]]
    raise KeyError(key)


def check():
    distances=[math.dist(to_grid(p),q) for p,q in pairs(TIE["check"])]
    west=po_grid(PO["sheet"])
    other=po_grid(PO["check"])
    separation=[math.dist(p,q) for p,q in zip(west,other,strict=True)]
    return dict(shift=[E,N],rotationScale=[C,S],scale=math.hypot(C,S),
                heldOut=[round(v,3) for v in distances],
                separationM=[round(v,3) for v in separation],
                spansM=[[round(math.dist(row[0],row[1]),3),
                         round(math.dist(row[6],row[7]),3)] for row in [west,other]])

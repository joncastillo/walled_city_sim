"""Estimate the local ground for height comparisons. Never use as a threshold survey."""
from functools import lru_cache
import math

from geodesy import GRID, PRIMARY, grid, metric, oriented


def controls():
    for source,rows in [(PRIMARY,GRID["spots"]), (GRID["later"]["sheet"],GRID["later"]["spots"])]:
        for key,x,y,height in rows:
            # Isolated later grades at the pavilion and the sunken path.
            if key not in ("pavilion","southwest-path"):
                yield key,source,oriented(grid((x,y),source)),height


FIXES = list(controls())


def slope(x,z):
    # Least squares plane on FIXES. Use it to remove the large overall fall
    # before interpolating the much smaller differences near individual spots.
    return 9.14815702 - .03340433*x - .07232387*z


def ground(x,z,omit=None):
    total, weight = 0.,0.
    for key,source,at,h in FIXES:
        if omit==key:
            continue
        distance = math.dist(at,(x,z))
        if distance<.001:
            return h
        w = (1. if source==PRIMARY else .35) / distance**2
        total += w*(h-slope(*at))
        weight += w
    return slope(x,z)+total/weight


@lru_cache(maxsize=32768)
def level(u,v):
    return ground(*metric(u,v))


def estimate(uv):
    x,z = metric(*uv)
    near = sorted((math.dist(p,(x,z)),k) for k,_,p,_ in FIXES)
    return dict(mPD=round(ground(x,z),2),type="estimated slope",
                nearby=[k for _,k in near[:3]],nearestM=round(near[0][0],1),
                uncertainty="Allow at least 2 m. Later park levels. Street steps unresolved.")


if __name__=="__main__":
    for key,source,p,h in FIXES:
        print(key,source,h,round(ground(*p,omit=key)-h,2))

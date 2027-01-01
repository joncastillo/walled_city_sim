"""Where the resident drawing meets the existing, locally fitted buildings.

These are ownership cuts in metres. Never move an occupied building to absorb
a registration residual. Keep new floors and blockers out of the original rooms.
"""
import math

import shapely as sh
from shapely.geometry import LineString, Polygon, box

from plan import GATE, local, lots, read, ring, routes

GX, GZ = GATE
RESTRICTED = box(GX+17.20, GZ-24, GX+45.30, GZ+14).buffer(.003,join_style="mitre")
ORIGINAL = {row["id"]: row for row in read("../trace")["lots"]}
DETAILED = {"km-3-1", "km-3A-4A"}
UPPERS = {"12", "8-6 to 2", "5B", "7-5", "6-14", "3B-east", "4-east",
          "14-16", "3", "east-north", "2D-side"}
JUNCTION = local(798, 454)
DX, DZ = (a-b for a,b in zip(local(842,489), JUNCTION))
LENGTH = math.hypot(DX, DZ)
C, S = DX / LENGTH, DZ / LENGTH
SLOPE = (local(789,451)[1] - 8) / (local(789,451)[0] - 1.5)


def street(x, z):
    return (JUNCTION[0] + C*(x-9) - S*(z-6.7), JUNCTION[1] + S*(x-9) + C*(z-6.7))


def shop_strip(w, n, e, s):
    return Polygon([street(x,z) for x,z in [(w,n),(e,n),(e,s),(w,s)]])


def fitted(pixel):
    # Match the rigid rotation used for the existing upper walls (not every city lot).
    x, z = local(*pixel)
    ne, se = (local(*p) for p in ORIGINAL["3-1"]["at"][1:3])
    dx, dz = se[0]-ne[0], se[1]-ne[1]
    length = math.hypot(dx, dz)
    return (-1.55 + ((x-se[0])*dz - (z-se[1])*dx)/length,
            -6.1 + ((x-se[0])*dx + (z-se[1])*dz)/length)


def strip(path, half):
    left = [(x-half,z) for x,z in path]
    right = [(x+half,z) for x,z in reversed(path)]
    return Polygon(left+right)


# Retain the detailed roof outlines and all working floors in the original lane.
wing = Polygon([fitted(p) for p in ORIGINAL["3-1"]["at"]])
mei = box(-8.55,-4.38,-1.4,3.19)
upper = sh.union_all([Polygon([fitted(p) for p in ORIGINAL[k]["at"]]) for k in sorted(UPPERS)])
BENDS = [(0,-19.13), *(local(*p) for p in [
    (703.5,302),(692.2,282),(681.4,260),(666,226),(646.8,179.4),
    (632,138),(622.4,117),(612.5,81)]), (GX+2.55,GZ+6.4), GATE]
APPROACH = box(-300, BENDS[-2][1], 100, BENDS[1][1])
NORTH = strip(BENDS[:2], 1.32)
shops = box(GX-17.2,GZ,GX+17.2,GZ+6.4)
court = box(GX-28.6,GZ,GX-17.2,GZ+6)
ROAD = box(GX-17.2,GZ-22.5,GX+17.2,GZ)
GATE_END = strip(BENDS[-2:],1.32)
south = sh.union_all([
    strip([(0,-19.13),(0,3.2)],1.54),
    box(-5.5,-19.13,1.62,-16.88), box(-6,6.87,1.5,9.13),
    box(-1.70,3.2,1.55,7), box(-4.28,6.67,-1.5,6.88),
    box(1.5,-16.88,6.96,4.4),
    Polygon([(1.5,6.87),(9,6.87+7.5*SLOPE),(11.7,8.5),street(9,5.1),
             street(9,8.3),(9,9.13+7.5*SLOPE),(1.5,9.13)]),
    shop_strip(9,5.1,24.5,8.3), box(3.8,3.87,7.2,8.3)])
studies = sh.union_all([shop_strip(9,1.8,24.32,5.1),shop_strip(9,8.3,23.77,12.2),
                       shop_strip(24.3,5.34,25.8,8.04)])
oldShells = sh.union_all([wing,mei,NORTH,GATE_END,shops,court,RESTRICTED])
# P09, seven existing treads in their own bay. The whole group follows
# the shear of the first run. Leave its back and two reveals clear.
def stair_point(u,z):
    return u+BENDS[1][0]*(z-BENDS[0][1])/(BENDS[1][1]-BENDS[0][1]),z


P09 = Polygon([stair_point(u,z) for u,z in [
    (1.1,-25.99),(3.12,-25.99),(3.12,-24.97),(1.1,-24.97)]])
groundOnly = sh.union_all([south,studies,P09])

# The two west barriers move against the walls. Keep the surveyed centrelines
# in the drawing. These waypoints provide the joins to the fitted live frame.
# These four cross-sections stay with their original modules except for the open joins.
def walking_line(name, pts):
    # Keep the survey ink and endpoints. The playable line goes around
    # each well rim with room for a 45 cm carrying radius.
    if name == "tai-chang-well-recess":
        return [pts[0],(-127.39,10.25),(-126.70,11.57),pts[-1]]
    if name == "tai-chang-2a-spur":
        return [pts[0],(-109.86,13.32),(-110.17,12.60),(-110.86,12.30),(-113.6,12.12),pts[-1]]
    return pts


def fit_path(name, pts):
    if name == "back-road-east":
        return pts[:-5] + [(-5.32,4.02),(-5.22,5.78),(-5.22,8),(-3.4,8),(0,8)]
    if name == "km-west":
        return pts[:-4] + [(-9.66,-18.96),(-9.12,-18.88),(-5.4,-18.82),(-3.3,-18.82),
                           (-1.65,-18.82),(-.86,-18.8),(0,-18)]
    if name == "km-five-recess":
        return [(-9.66,-18.96), *pts[1:]]
    if name == "east-16":
        return [(-1.03,-26.86),(.18,-26.86),(.67,-26.83),*pts[1:]]
    if name == "south-spine":
        return [(0,8),(1.5,8),(7.9,8+6.4*SLOPE),(9,8+7.5*SLOPE),
                local(789,451),JUNCTION,street(13.8,7.05),street(17.6,7.05),
                street(18.4,6.7),street(24.025,6.7),
                street(24.025,8.59),street(26.4,8.59),street(26.4,6.7)]
    if name == "south-four-west":
        return [(7.95,8+6.45*SLOPE),(7.95,7.75),*pts[1:]]
    if name == "south-four-east":
        return [local(789,451),(11.72,8.52),*pts[1:]]
    if name == "east-corner":
        return pts[:-2] + [street(23,.65),street(26.4,1.3),street(26.4,6.7)]
    if name == "lung-chun-road":
        return pts[:-1] + [street(26.4,6.7)]
    return pts


def traces():
    return {key: fit_path(key,[local(*p) for p in row["at"]]) for key,row in routes.items()}

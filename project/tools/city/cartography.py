"""Small vector layers for the walking map. Keep the original drawing orientation."""
import math

from fit import BENDS
from geodesy import ORIGIN, drawing as resident_point
from plan import SCALE, approaches, covers, entrances, lots, pixel, read, routes, stairs, uncertain


def flat(pts):
    return [v for p in pts for v in p]


def drawing(pts):
    return [round(v,3) for p in pts for v in pixel(*p)]


def street_labels():
    result = {}
    for road in read("streets")["streets"]:
        for segment in road["segments"]:
            if segment in result:
                raise ValueError("Conflicting street names for "+segment)
            result[segment] = road["name"]
    return result


def chart(model):
    labels=read("streets")
    geometry={k:flat(r["at"]) for k,r in lots.items()}
    for k in ("mei-po-house","mei-tung-house"):
        geometry[k]=drawing(model.buildings[k].plan.exterior.coords[:-1])
    # Project actual grid north back through the full affine fit. The two
    # survey axes have slightly different scales, so a rotation alone drifts.
    x,y=resident_point((ORIGIN[0],ORIGIN[1]+100))
    return dict(
        north=round(math.atan2(x-746,454-y),7),scale=SCALE,
        lots=geometry,
        partial=[k for k,r in lots.items() if r["boundary"]!="traced"],
        entries=[r["arrow"]+r["tip"] for r in entrances.values()],
        stairs=[r["at"] for r in stairs.values()],
        approaches=[flat(r["at"]) for r in approaches.values()],
        uncertain=[flat(r["at"]) for r in uncertain.values()],
        covers=[flat(r["at"]) for r in covers.values()],
        exits=[a+b for _,a,b,_,_ in labels["blue"]],
        edges={k:flat(v) for k,v in labels["edges"].items()},
        fitted=drawing([(0,8),(0,-18),*BENDS]),
        inferred=[k for k,r in routes.items() if r["evidence"] in ("inferred","edge-fit")],
        names={r["id"]:r["name"] for r in labels["streets"]},
        tap=read("../tai-chang")["tap"]["at"])

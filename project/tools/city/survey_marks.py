"""Survey ink, in source pixels. A label is not an entrance, tenant or utility feed."""
from geodesy import PRIMARY, GRID, drawing, grid
from places import CITY, PLAN, MARKS, WELLS

EAST = "11-NE-11A-12"
WEST = "11-NW-15B-10"
EARLY = "11-NE-11A-10"

# Source of public labels and private checks. A blank label stays off the walking map.
# key, mark, label, pixel, earlier feature, remaining question
INNER = [
    ("tin-hau", "Temple", "Tin Hau Temple", (3296,1930), "tin-hau",
     "Temple on both surveys opposite Tin Hau Temple Street. Check mesh above the tiled roof and entry off Lo Yan."),
    ("west-shrine", "Shr", "Shrine", (2255,2728), None,
     "South of No. 22, beside No. 6. Check the interior of the lot. No public altar or deity identified."),
    ("well-2a", "W", "Well", WELLS["well-2a"], "water-pair",
     "Circle in recess beside 2A, opposite 24. Compare marker 34 and the well photograph. Do not relocate the tap."),
    ("back-latrine", "Lat", "Public latrine", (4096,3213), "back-latrine",
     "Both plans show this block beside No. 13. No door or internal arrangement established."),
    ("km-latrine", "Lat", "Public latrine", (4437,3049), "km-latrine",
     "Separate small structure at the junction. Keep clear of the passage. Do not invent an entrance."),
    ("yamen-28", "28", "", (3392,3319), "back-28-kiosk",
     "Small square next to the gate. Its use as a kiosk is unverified. The number labels the site."),
    ("yamen-steps", "steps", "", (3195,3270), "yamen",
     "Flared stair on the courtyard side of the hall. Compare with pp. 124-125 before estimating risers."),
    ("yamen-fb", "FB", "", (3030,2581), "youth-centre",
     "Short crossing between the northern range and hall. Keep height and access open."),
    ("south-fb", "FB", "", (3348,3726), None,
     "Short link south of No. 6 by the lane behind Lung Chun Road. Check elevation and access."),
    ("tai-ruin", "R", "", (1393,2999), None,
     "1987 ruin between 5 and 10 at the west end of Tai Chang. Check 1989 state before removing a wall."),
    ("east-temporary-north", "TS", "", (4292,1854), None,
     "Temporary structures behind 33-47 south of the garden. No material specified."),
    ("east-temporary-middle", "TS", "", (4528,2138), None,
     "Temporary structures east of 27-31. Check individual shed faces before dividing them."),
    ("east-temporary-south", "TS", "", (4875,2674), None,
     "Temporary structures behind the southern frontage. Sheet marks ground context, not rooftop huts."),
    ("et-1987", "ET", "", (3753,3824), None,
     "Earlier outline opposite the Lung Chun frontage. Keep the later transformer reading separate."),
]
# 1987, unrotated original pixels. These give the printed envelopes, not wall geometry.
OUTLINES = {
    "tin-hau": [(3237,1908),(3288,1869),(3356,1950),(3303,1992)],
    "back-latrine": [(4044,3202),(4126,3175),(4147,3223),(4065,3252)],
    "km-latrine": [(4397,3041),(4460,3019),(4476,3057),(4414,3080)],
}
BRACKET = {"tin-hau","west-shrine","well-2a","yamen-28","yamen-fb","south-fb","back-latrine","km-latrine"}
BOOK_LINKS = {
    "tin-hau":["138-P0","139-P0","139-P1","214-P0","topic-138"],
    "well-2a":["214-P0","215-P0","037-P0"],
    "yamen-steps":["topic-124"], "et-1987":["topic-46"],
}


def reading(key, ink, label, centre, previous, check):
    sources = [GRID["sourcePrefix"]+PRIMARY, PLAN]
    if key in BRACKET:
        sources.append(GRID["sourcePrefix"]+EARLY)
    sources.extend(CITY+k for k in BOOK_LINKS.get(key,[]))
    return dict(id=key, sheet=PRIMARY, date=GRID["sheets"][PRIMARY][0], ink=ink, name=label or key,
                point=centre, outline=OUTLINES.get(key,[]), previous=previous, sources=sources, check=check,
                target=1989, placement="hold", status="survey reading", show=bool(label))


def readings():
    return [reading(*s) for s in INNER]


def marks():
    for key,name in [("fuk-tak","Fuk Tak Temple"),("tai-shrine","Shrine"),("tai-well","Well")]:
        points = MARKS[key]
        yield key, PRIMARY, name, points if len(points)>1 else [], points[0]
    for row in readings():
        if row["show"]:
            yield row["id"], row["sheet"], row["name"], row["outline"], row["point"]


def project(sheet, point):
    return [round(n,1) for n in drawing(grid(point,sheet))]

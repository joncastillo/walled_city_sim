"""Assign a checked picture to one extraction task. Preserve its plate and review."""
from collections import Counter

from places import CITY, HO, PLAN, SHEET
from review_index import CH, PRIOR
from geodesy import GRID

BATCHES = {
    "01-fuk-tak": ("Fuk Tak. Compare Ho 114-2 and the p. 99 shrine. Extract the burner, altar and "
                   "offerings. Exclude the towers. Hold the bearing, approach and mounting heights."),
    "02-tai-chang": ("Tai Chang. Separate public collection, well rim and private delivery. Compare the "
                     "1991 view. Keep the barber at No. 10 separate from the shop at No. 12."),
    "03-yamen": ("Yamen. Check the gate, walks, centre, older school and cannon remains. Compare the "
                 "1990 view. Keep proposals, later mounts and unverified occupants separate."),
    "04-temples": ("Tin Hau. Compare Ho 114-1 with the tiled roof, grille and columns. Keep the "
                   "two roadside shrines and U09 workshop altar separate. Check their supports."),
    "05-services": ("Services. Read boards, individual feeds, pipes, drains and refuse fittings. Stop "
                    "at each last visible end. No assumed transformer, meter customer or outfall."),
    "06-roofs": ("Roofs. Separate panels, frames, openings, ladders, storage and aerials. Check clear "
                 "landings. The proposed huts are not evidence of a particular roof or material."),
    "07-addresses": ("Address leads. Check thresholds, signs and supports against both maps. Keep "
                     "17, 24 and 40 disputed. Measure visible details only, with no lot assignment."),
    "08-outskirts": ("City edges. Separate the two markets, courts, field, estate slabs, track, slope "
                     "and clearance dates. Compare outlines. No inferred heights, doors or cemetery limits."),
    "09-streets": ("Street assemblies. Extract mailboxes, shopfronts, stairs, signs, balconies and "
                   "other fittings with their mounts. Keep lane width and carrying space visible."),
    "10-trades": ("Trades. Compare tools, food preparation, stock, work surfaces and circulation. "
                  "Keep different workshops and unlocated comparisons separate."),
    "11-rooms": ("Domestic and community rooms. Record partitions, entrances, wet areas, supports and "
                 "clearances. Separate observed items from a typical floor plan."),
}

# Multiple markers in one image (e.g. a visitor at the centre) stay together.
PINS = {
    1:{12}, 2:{13,23,30,34}, 3:{16,26,27,37}, 4:{31}, 6:{1},
    7:{10,14,15,17,18,24,33,40},
    10:{2,3,4,5,6,7,8,11,19,20,21,32,35,36,38,39}, 11:{9,22,25,28,29},
}
SUBJECTS = {
    5:{"pipes","power","refuse","water supplier"},
    6:{"aerials","roof hatch","roof hut","roof level","roof use","roofscape"},
    8:{"1989 aerial","east edge","north edge","open ground","south edge","southwest","towers","west edge"},
    9:{"Lo Yan","Lung Chun Back Road","South Garden","alley","balconies","courtyard","daily life","delivery",
       "entrance","frontage","landing","patrol","post","postal round","signs","stairs","upper passage"},
    10:{"fish balls","food preparation","hardware","hot pot","lunch boxes","noodle workshop",
        "repair workshop","workshop"},
    11:{"Law family","domestic threshold"},
}
SURVEY = {
    1:"fuk-tak-front", 2:"well-2a wells tai-ruin", 3:"yamen-yard yamen-28 yamen-steps yamen-fb yamen-relics cannons",
    4:"tin-hau tin-hau-front west-shrine", 5:"et-1987 label-back-water-tower back-latrine km-latrine",
    8:"area-north area-south-east area-west south-fb east-temporary-north east-temporary-middle east-temporary-south",
    9:"label-yi-hok label-youth-centre", 10:"food-lane",
}
EXTRA = {
    1:{"study":[HO+"114-2",CH+"fuk-tak"]},
    2:{"context":[HO+k for k in ("054","055","055-1","055-2","055-3")],
       "compare":["library/tai-chang/south-park-1991-roger-price"]},
    3:{"study":[HO+"112",HO+"113",CH+"cannons"], "compare":[CH+"yamen"]},
    4:{"study":[HO+"114-1",CH+"tin-hau",CH+"tin-hau-front"],
       "compare":["library/a6fef7ba61c813fd5b2c6450"]},  # U09
    5:{"study":[HO+k for k in ("058-1","058-2","058-3","059-1","059-2")]+
               ["library/020b62b132328e004a603ed4"],  # U28
       "context":[HO+"058",HO+"059",CITY+"037-P0",CITY+"039-P0-1"],"note":[CITY+"topic-36"]},
    6:{"context":[HO+"051"],"note":[CITY+"topic-36"]},
    9:{"compare":[CH+"signs"]},
    10:{"compare":[CH+"food-lane",CH+"tables",CH+"dim-sum"]},
    11:{"note":["library/kowloon-studies/lau-lai-ho"]},
}
BOOK_MAPS = {CITY+"214-P0",CITY+"215-P0"}
REVIEW = "library/kowloon-views/v1/"
MARK = "library/kowloon-markers/v1/"
TASK = "city-04/"


def batch(n):
    key, = [k for k in BATCHES if k.startswith(f"{n:02}-")]
    return TASK+key


def owner(view):
    pins = set(view["markers"])
    if pins:
        numbers = [i for i,group in PINS.items() if pins<=group]
    else:
        numbers = [i for i,group in SUBJECTS.items() if view["type"] in group]
    if len(numbers)!=1:
        raise ValueError("Review extraction assignment for "+view["id"])
    return numbers[0]


def context(source):
    if (source.startswith(("library/kowloon-places/","library/kowloon-markers/",CITY+"topic-"))
            or source==CH+"plan"):
        return "note"
    if source in BOOK_MAPS or source==PLAN or source.removeprefix(GRID["sourcePrefix"]) in GRID["sheets"]:
        return "map"
    return "context"


def collect(views,markers,survey,district,roofs):
    """Record maps, reviews and comparisons separately. Leave placement for the next check."""
    links = {}
    if Counter(n for group in PINS.values() for n in group)!=Counter(range(1,41)):
        raise ValueError("Check marker coverage")
    reviews = {r["id"]:r for r in survey}
    for i in range(1,len(BATCHES)+1):
        task = batch(i)
        def add(source,role=None,parent=None,review=None):
            key = (task,source)
            if role is None and key in links:
                return
            if not source.startswith(("library/","lane-20261220/photo/",GRID["sourcePrefix"])) or "fable" in source:
                raise ValueError("Check source "+source)
            value = (role or context(source),parent,review)
            if key in links and links[key][0] in ("study","compare") and links[key]!=value:
                raise ValueError("Conflicting source role "+source)
            links[key] = value
        def note(prefix,r):
            add(prefix+r["id"],"note")
            for source in r["sources"]:
                add(source)
        for source in [PLAN,SHEET,*sorted(BOOK_MAPS)]:
            add(source)
        for pin in markers:
            if pin["marker"] in PINS.get(i,()):
                note(MARK,pin)
        for key in SURVEY.get(i,"").split():
            note("library/kowloon-survey/v1/",reviews[key])
        if i==6:
            for row in roofs:
                note("library/kowloon-roofs/v1/",row)
        if i==8:
            for row in district:
                note("library/kowloon-surroundings/v1/",row)
                for key in row.get("comparisonOnly",[]):
                    if context(key)!="map":
                        add(key,"compare")
        if i==9:
            for key,r in reviews.items():
                if key.startswith(("gap-","trace-")):
                    note("library/kowloon-survey/v1/",r)
        for role,sources in EXTRA.get(i,{}).items():
            for source in sources:
                add(source,role)

    # Preserve a full frame for each detail. An image used for context in
    # another task must still be extracted only by the assigned task.
    active = {r["reviewOf"]:r for r in views if r["placement"]!="excluded"}
    for key,r in active.items():
        task = batch(owner(r))
        if r["parent"] not in active or key!=CITY+r["id"] or key in BOOK_MAPS:
            raise ValueError("Check full plate for "+key)
        for source in r["sources"]:
            links.setdefault((task,source),(context(source),None,None))
        role = {"comparison":"compare","hold":"study"}[r["placement"]]
        links[task,key] = (role,r["parent"],REVIEW+r["id"])
    if any((task,parent) not in links for (task,_),(_,parent,_) in links.items() if parent):
        raise ValueError("An extraction task is missing the original")
    return links

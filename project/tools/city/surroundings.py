"""Trace context from period survey sheets. These marks are independent of the walk network."""
import json
from geodesy import GRID, drawing, grid
from hillside import hillside
from outer_sites import traces
from park_track import track
from plan import PROJECT
from survey_marks import EAST, WEST, marks, project

# Original TIFF crop (origin, original width / review width), before any rotation.
CROPS = {EAST:(500,700,6600/900), WEST:(8250,750,5610/840)}
# Readings from October and November. The park label is not a surveyed boundary.
SHAPES = [
    (EAST,"park","",[31,290,42,290,52,329,49,354,88,451,134,504,182,550,212,566,285,536,
                      377,498,445,447,478,438,522,538,584,645,493,671,306,673,31,663]),
    (WEST,"park","",[256,300,313,300,488,316,577,329,639,318,639,712,350,712,
                      354,500,242,498,242,349]),
    (EAST,"road","",[31,683,300,692,543,698,617,696,649,685,700,639,811,532,824,509,819,486,
                      647,348,602,251,549,123,502,58,456,23]),
    (WEST,"road","",[32,731,296,743,640,747]),
    (WEST,"road","",[207,742,211,490,235,289,258,270,405,279,565,304,639,298]),
    (EAST,"road","",[380,108,430,62,460,44,493,48]),
    (EAST,"court","Basketball courts",[478,437,625,374,651,438,508,499]),
    (EAST,"field","Football field",[531,515,625,474,682,603,587,644]),
    (EAST,"building","Latrine and refuse point",[659,438,693,424,720,450,671,470]),
    (EAST,"building","Block 22",[704,338,808,342,809,310,836,311,836,344,938,347,937,374,703,365]),
    (EAST,"building","School",[826,384,862,385,860,442,846,442,846,449,830,448,830,442,824,442]),
    (EAST,"building","On Tung House",[835,72,857,73,855,133,861,133,861,124,882,125,880,205,
                                     857,205,859,163,833,162]),
    (EAST,"building","Cooked food centre and market",[786,20,880,23,878,73,798,71]),
    (EAST,"building","Shing Tung House",[612,55,697,57,697,84,748,85,748,106,658,104,658,79,611,77]),
    (EAST,"building","Mou Tung House",[655,199,744,202,743,229,791,230,790,252,707,250,708,224,654,221]),
    (EAST,"court","Basketball court",[660,137,740,140,738,189,658,185]),
    (EAST,"court","Badminton court",[692,269,734,270,732,298,691,296]),
    (EAST,"building","Lee Kee Memorial Dispensary",[42,706,124,709,121,762,97,762,97,774,65,773,65,756,41,754]),
    (WEST,"field","Football field",[80,265,171,266,167,393,78,390]),
    (WEST,"building","Electric substation",[105,615,138,615,138,682,105,681]),
    (WEST,"building","Holy Family Canossian School",[238,582,332,585,331,657,235,655]),
]
POINTS = [(EAST,"Carpenter Road Park",359,590),(WEST,"Carpenter Road Park",435,391),
          (EAST,"Carpenter Road",370,697),
          (WEST,"Hau Wong Temple New Village",118,101),(WEST,"Tung Tau Cottage Area",350,110)]


def convert(sheet,x,y):
    left,top,ratio = CROPS[sheet]
    return [round(v,1) for v in drawing(grid((left+x*ratio,top+y*ratio),sheet))]


def region():
    rows = []
    for sheet,kind,name,points in SHAPES:
        pairs = [convert(sheet,x,y) for x,y in zip(points[::2],points[1::2],strict=True)]
        rows.append(dict(sheet=sheet,kind=kind,name=name,at=[round(sum(v)/len(v),1) for v in zip(*pairs)],
                         path=[v for pair in pairs for v in pair]))
    for sheet,name,x,y in POINTS:
        rows.append(dict(sheet=sheet,kind="label",name=name,at=convert(sheet,x,y),path=[]))
    rows.extend(hillside())
    for sheet,kind,name,xy in traces():
        pairs = [project(sheet,pt) for pt in xy]
        rows.append(dict(sheet=sheet,kind=kind,name=name,at=[round(sum(v)/len(v),1) for v in zip(*pairs)],
                         path=[v for pair in pairs for v in pair] if len(pairs)>1 else []))
    for key,sheet,name,outline,point in marks():
        pairs = [project(sheet,pt) for pt in outline]
        at = [round(sum(v)/len(v),1) for v in zip(*pairs)] if pairs else project(sheet,point)
        rows.append(dict(id=key,sheet=sheet,kind="mark",name=name,at=at,path=[v for pair in pairs for v in pair]))
    rows.extend(track())
    for r in rows:
        years = sorted({GRID["sheets"][sheet][0][:4] for sheet in r["sheet"].split("+")})
        r["years"] = " and ".join(years)
    return rows


if __name__ == "__main__":
    target = PROJECT/"apps/walking-map/surroundings.json"
    target.write_text(json.dumps(region(),indent=2)+"\n",encoding="ascii",newline="\n")

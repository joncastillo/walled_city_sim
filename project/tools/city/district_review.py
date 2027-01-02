"""Compare the period walking map with dated views. Keep all images private."""
import argparse
from collections import Counter
from math import dist

from geodesy import GRID, PRIMARY, hk
from hillside import COMPARISONS, EAST_HILL, WEST_HILL
from review_index import OUT, index, report
from roof_review import VIEWS
from survey_marks import EARLY, EAST, WEST
from surroundings import region

FLIGHT = "T11-NE-11A-82"
LATER = "11-NE-11A-15"
HILL = [WEST_HILL,EAST_HILL,COMPARISONS[WEST_HILL],COMPARISONS[EAST_HILL]]
NOTES = [
    ("clearance","Ground south of Lung Chun Road",[FLIGHT,EARLY,PRIMARY,EAST],"AC",
     "Roofs cover much of the later sports ground in October 1982. The November 1984 sheet "
     "retains streets and factories farther west. In May 1987 the west part is under construction "
     "and the eastern courts and field are labelled. Use the October 1989 park layout."),
    ("cycling","Carpenter Road Park cycle track",[EAST,LATER],"ACB",
     "Both high views show the rounded pad, a raised crossing and lower bends. In March the park "
     "surface looks unfinished. Leave unseen ends open. The 1997 sheet only checks alignment. "
     "Use the crossing as a separate line. The three metre rise is a working estimate."),
    ("bend","Detached building by the south bend",[PRIMARY,EAST,LATER],"A",
     "October outline at sheet pixels 4031,5353 to 4126,5536. A small light-edged flat roof is "
     "visible beside the bend. Keep its use, entrance and height open. No equivalent on the May sheet."),
    ("courts","Courts and football field",[PRIMARY,EAST],"AC",
     "Painted rectangles and basket markings are visible beside the south frontage. Both views have "
     "loose material on parts of the courts. The field is partly out of frame. Do not add permanent "
     "obstructions or infer the number of goals from the label."),
    ("transformer","Transformer beside the courts",[PRIMARY,EAST],"AC",
     "A low rectangular building with a flat roof sits between the courts and the rounded pad. "
     "The October ET outline differs from May. The connection to any one fuse is unknown."),
    ("park-pair","Two roofs and two pavilions",[EAST,WEST],"ACB",
     "A pair of white hipped roofs stands beside the west frontage. Only one outline says Lat. "
     "Two smaller open pavilions with similar caps stand farther south on opposite sides of the sheet "
     "join. Keep all four separate. No kiosk or occupant inferred."),
    ("estate","Shing Tung and Mou Tung houses",[EAST],"ACB",
     "Two staggered apartment slabs, each with a recessed centre and projecting cores, agree with "
     "the survey east of the Walled City. Use the visible returns for comparison. The base and the "
     "last bay are partly hidden. No storey count or dwelling layout from these views."),
    ("north-front","Pui Man Tsuen and Tung Tau Tsuen Road",[EAST,EAST_HILL,COMPARISONS[EAST_HILL]],"ACB",
     "The low roof strip behind the long estate slab is partly hidden by the slab and the slope. "
     "Keep the factory outlines, low rows and public latrine separate. No one-to-one match to a door. "
     "The PH symbol on the slope does not identify a supply to a Walled City building."),
    ("cemetery","New Kowloon Cemetery No. 1",HILL,"ACB",
     "The ridge edge is visible in the low view but the cemetery label projects outside all three "
     "frames. The western 1989 stairs differ from July 1987. Use the 1987 east checked against 1991. "
     "Draw the approximate extent and visible runs only. No legal boundary or individual graves."),
    ("west","Junction Road and western grounds",[WEST],"AB",
     "Use the November sheet for the western football field, pool, temple, cottages and school. "
     "These views do not isolate their facades. Keep these as map landmarks until there is another angle."),
    ("market","Former market site by the school",["11-NW-15B-9",WEST],"",
     "June 1988 labels a market and draws several structures. The November 1989 sheet shows "
     "the dashed outline without those structures or the label. Leave the use open. The Kowloon "
     "City Market building across Carpenter Road is a different site on the October east sheet."),
    ("court-count","Four courts in Carpenter Road Park",[PRIMARY,EAST],"AC",
     "Four parallel sets of markings fit the southeast court area. The undated Lands Department "
     "view helps separate them. Draw approximate lines for orientation only. No additional court, "
     "net, team, equipment or permanent obstruction inferred."),
    ("south-blocks","Carpenter Road to Nga Tsin Wai Road",[WEST,EAST],"",
     "The first block includes the dispensary, maternity home, the market, schools, a telephone "
     "exchange and post office and a transformer by a garden. Continuous runs are outside contours. "
     "Leave construction gaps open. Roads outside the core are map context only."),
]


def points(row):
    return list(zip(row["path"][::2],row["path"][1::2],strict=True))


def review():
    features = region()
    rows = []
    for key,name,sheets,views,note in NOTES:
        sources = [GRID["sourcePrefix"]+s for s in sheets]+[VIEWS[v][0].source for v in views]
        row = dict(id=key,name=name,type="district comparison",target=1989,placement="hold",
                   check=note,sources=sources,sheets=sheets,views=list(views))
        if key=="cycling":
            row["pieces"] = [f["id"] for f in features if f.get("view")]
            row["comparisonOnly"] = [GRID["sourcePrefix"]+LATER]
        if key in {"market","court-count"}:
            row["study"] = "https://www.mdpi.com/2073-445X/15/12/2442"
        if key=="court-count":
            row["sources"].append(GRID["sourcePrefix"]+"etnet-landsd")
            row["comparisonOnly"] = [row["sources"][-1]]
            row["unverifiedFlights"] = ["48242","A05121","A08605"]
        rows.append(row)
    spans = {}
    for r in features:
        if r["name"]=="Basketball courts" or r["kind"]=="field":
            a,b,c,d = map(hk,points(r))
            spans[r["name"]+" / "+r["sheet"]] = [round((dist(a,b)+dist(c,d))/2,1),
                                                   round((dist(a,d)+dist(c,b))/2,1)]
    return rows,dict(counts=dict(Counter(r["kind"] for r in features)),surveySpansMetres=spans,
                     views={key:cam.source for key,(cam,_) in VIEWS.items()})


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos",action="store_true")
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    rows,details = review()
    from district_sheets import PICTURES, render
    if args.photos:
        render()
    intro = ("Compare the survey years before using a facade. A is the high Lambot aerial, "
             "C is Jodi Cobb / National Geographic, B is the March 1989 low view. All three see "
             "the city from a similar direction. Dark areas are masked or out of frame. "
             "The map is plan context. Building heights, entrances and routes require separate checks.")
    report("surroundings","Beyond the Walled City",rows,details,intro,PICTURES)
    if args.publish:
        index("surroundings",rows)
    print(len(rows),details["surveySpansMetres"])

"""Additional features visible just outside the city on the 1989 Lands Department sheets."""
from survey_marks import EAST, WEST

# x, y of the source crop, then pixels on the review copy per source pixel.
VIEWS = {
    "park": (EAST, 800,3500,.29),
    "north": (EAST,790,1050,.54),
    "east": (EAST,4250,760,.36),
    "block": (EAST,5000,2300,.39),
    "south": (EAST,740,5700,.29),
    "schools": (EAST,1960,5800,.34),
    "west": (WEST,9640,2480,.27),
    "village": (WEST,8075,780,.36),
    "cottage": (WEST,9950,790,.37),
    "temple": (WEST,9960,1740,1.03),
}

# Preserve the survey distinctions between sports areas, detached buildings,
# the broader settlement and equipment. Leave unlabelled adjacent blocks unnamed.
TRACES = [
    ("park","building","Public latrine",[120,143,156,126,172,161,137,177]),
    ("park","building","",[151,181,185,165,201,199,168,215]),
    ("park","building","Pavilion",[85,305,109,292,123,316,98,329]),
    ("north","building","Pump house",[346,305,387,292,402,342,359,354]),
    ("north","label","Playground",[111,340]),
    ("north","label","Playground",[744,71]),
    ("east","court","Badminton court",[244,282,296,284,292,386,239,384]),
    ("east","label","Playground",[702,433]),
    ("block","building","Water tank or tower",[666,328,667,305,681,305,683,286,698,287,698,292,783,295,782,325,682,321,680,328]),
    ("block","site","Bazaar",[796,247,900,250,897,343,793,339]),
    ("block","building","Transformer",[900,290,912,291,911,308,899,307]),
    ("block","building","Transformer",[375,730,386,739,375,753,364,744]),
    ("block","label","Car park",[460,278]),
    ("south","building","Maternity home",[33,203,168,208,166,255,30,250]),
    ("south","building","Cheong Shing Building",[275,207,357,210,356,282,273,280]),
    ("schools","building","Lok Sin Tong Free School",[375,59,427,60,419,286,368,285,370,212,324,211,328,118,373,120]),
    ("schools","building","Clinic",[320,282,368,285,419,286,416,364,386,363,386,354,319,352]),
    ("schools","building","Christ's College",[522,176,618,180,611,369,515,366]),
    ("schools","building","Electric substation",[515,366,606,369,605,401,514,398]),
    ("west","building","Transformer",[741,153,769,145,777,170,749,181]),
    ("west","building","Pavilion",[242,286,265,284,267,307,244,309]),
    ("west","building","Pavilion",[740,529,762,517,773,538,750,550]),
    ("west","building","Electric substation",[741,822,773,824,772,847,740,845]),
    ("west","building","",[604,147,620,139,628,154,612,163]),
    ("village","building","Transformer",[503,541,519,523,556,557,538,573]),
    ("village","court","Swimming pool",[239,443,268,411,334,470,306,502]),
    ("village","building","",[516,225,644,237,639,292,511,276]),
    ("village","building","",[580,162,654,170,648,222,572,214]),
    ("village","building","",[533,156,557,158,553,195,545,195,545,201,554,202,553,210,527,208]),
    ("village","building","",[488,152,516,155,510,205,482,202]),
    ("village","building","",[439,136,487,142,479,204,431,198]),
    ("temple","building","Hau Wong Temple",[145,257,305,158,400,310,485,262,522,325,376,410,341,350,309,367,252,270,178,315]),
    ("temple","building","Pavilion",[216,417,281,383,316,442,252,481]),
    ("cottage","building","Pavilion",[192,563,209,530,242,545,225,581]),
    ("cottage","building","Public latrine",[268,523,324,527,322,579,265,575]),
    ("cottage","building","",[266,456,333,459,329,510,264,506]),
    ("cottage","building","",[347,438,401,443,399,497,353,494,354,469,347,468]),
    ("cottage","building","",[269,382,413,387,409,432,258,421,258,407,267,406]),
    ("cottage","building","",[305,322,414,328,412,378,296,374,296,344,305,343]),
    ("cottage","building","",[576,184,754,190,753,240,573,233]),
    ("cottage","building","",[618,109,670,112,668,167,614,166]),
    ("cottage","building","",[670,112,774,116,773,145,739,143,739,123,715,123,713,169,668,167]),
    ("cottage","building","",[714,143,759,144,758,172,713,170]),
    ("cottage","building","",[265,213,296,227,284,254,304,265,245,389,205,375]),
    ("cottage","building","",[185,197,242,215,232,242,223,238,204,296,195,291,178,330,196,337,174,370,133,353]),
    ("cottage","building","",[101,171,146,175,141,202,128,201,122,226,137,230,136,248,120,248,111,331,103,332,103,344,75,339]),
    ("cottage","building","",[116,400,137,364,252,400,242,447,199,430,199,420,160,411,156,431,139,426,145,407]),
    ("cottage","building","",[61,421,79,346,111,350,100,408,79,425]),
    ("cottage","label","Car park",[772,426]),
]


def traces():
    # ET on the October sheet is offset from the smaller 1987 outline.
    yield EAST,"building","Transformer",[(3740,3994),(3948,3910),(3989,4010),(3784,4095)]
    for crop,kind,name,points in TRACES:
        source,left,top,scale = VIEWS[crop]
        xy = [(round(left+x/scale),round(top+y/scale)) for x,y in zip(points[::2],points[1::2],strict=True)]
        yield source,kind,name,xy
    # Detached rectangle by the south bend. No use marked on the October sheet.
    yield EAST,"building","",[(4031,5353),(4181,5433),(4126,5536),(3977,5456)]

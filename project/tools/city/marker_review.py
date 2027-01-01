"""Check the two end maps against the printed profiles. Circle positions never place geometry."""
import argparse
from collections import Counter
from html import escape

from fit import RESTRICTED
from places import CITY, PLAN, SHEET, EAST, WEST, catalog, topics
from plan import entrances, lots, ring
from review_index import CH, OUT, PRIOR, index, library, report, select

FRAMES = {"214-P0": (955,896), "215-P0": (658,1170)}
CENTRES = {
    1:(811,266),2:(469,496),3:(729,722),4:(844,266),6:(240,138),8:(553,262),11:(759,176),
    13:(462,593),15:(862,158),16:(735,411),17:(322,488),19:(476,381),20:(252,335),23:(472,562),
    24:(266,500),25:(783,458),26:(740,394),27:(704,512),28:(648,549),29:(945,637),30:(454,653),
    31:(919,280),32:(859,621),33:(928,149),34:(507,664),35:(326,364),37:(766,552),39:(818,574),40:(535,550),
    5:(12,843),7:(282,977),9:(100,721),10:(87,993),12:(347,445),14:(153,868),18:(251,931),
    21:(155,922),22:(211,916),36:(293,696),38:(295,877),
}
# Meaning of the pin, printed page to inspect, support, source distinction.
NOTES = {
    1:("Pigeon breeder",200,"vicinity",
       "Roof near Almshouse Back Street on the drawing. The account names no building. Leave the loft unassigned."),
    2:("Golf ball factory",145,"street",
       "Tai Chang Street from 1972. Match the machine, sacks and adjoining walls before choosing a shop."),
    3:("Herbal doctor",80,"street",
       "Lung Chun Road. The south-facing row agrees. Separate the shop counter and treatment space."),
    4:("Noodle maker",184,"street",
       "Lo Yan Street. Check both Sui and Shui spellings. The flour-covered office on pp. 182-183 is a comparison."),
    5:("Grocery shop",23,"street",
       "Lung Chun Back Road. The circle straddles the page join. Retain both panels and check the Pak name against p. 23."),
    6:("Family bakery",153,"street",
       "Northwest corner of West City Road. The first shop on Tung Tau Tsuen Road was an earlier location."),
    7:("Dental clinic",193,"street",
       "Lung Chun Road at the southeast end. An apprenticeship flat above an earlier clinic is a separate lead."),
    8:("Wooden ruler workshop",105,"street",
       "Tai Chang Street, 1968-1990. Check the opening on the upper run. Keep the earlier rented factory separate."),
    9:("Chiu Chow Music Club",28,"vicinity",
       "West of the southern run of Kwong Ming Street on the drawing. No confirmed entrance or floor."),
    10:("Chung family flat",112,"address",
        "82 Lung Chun Road, fourth floor facing the park. Keep the earlier flats and individual family visits separate."),
    11:("Chung Fat Cafe",84,"street",
        "Tung Tau Tsuen Road, closed in 1991. The p. 189 bakery is behind the cafe. Verify how the spaces connect."),
    12:("Fuk Tak Temple",27,"site",
        "The detached Shr by the garden agrees with the east map. Ho 114-2 and the p. 99 publisher sample match. "
        "The two adjacent tower views are unrelated."),
    13:("Barber",181,"address",
        "10 Tai Chang Street, taken over in 1985. The pole and tile return in 180-P1 also appear in 038-P1. "
        "No entrance arrow at this outline. Check the passage before cutting."),
    14:("Noodle workshop",21,"address",
        "Behind 2 Kwong Ming Street from 1965. The profile uses Hui, the map Hoi. Do not assign the whole 8-6-2 block."),
    15:("Kai Fong Association",176,"address",
        "16 Tung Tau Tsuen Road, third floor. Offices and a function room. Use the p. 176 caption for the address."),
    16:("Old People's Centre visitor",136,"visitor",
        "Kwok Lau Hing visited the centre. Her flat on Sai Tau New Street was outside the city. Do not add a dwelling here."),
    17:("Fish dumpling workshop",102,"conflict",
        "The printed profile says 58 Lung Chun Road, ground floor. The pin and a No. 58 lie on the back road. "
        "Leave the lot unresolved. Keep separate from Kwong Ming fish balls."),
    18:("Dental practice",24,"address",
        "4A Lung Shing Road, 1949-1991 despite rebuilding. The survey separates 4, 4A and 2. Verify the 1989 entrance."),
    19:("General store",148,"earlier",
        "25 Tai Chang Street identifies the first family shop in 1947. Establish the late shop after redevelopment separately."),
    20:("Weaving factory",50,"street",
        "Sai Shing Road, also called West City Road. The father's Lung Chun premises belong to an earlier account."),
    21:("Baker",101,"vicinity",
        "Near the south end of Kwong Ming on the east plate. Keep distinct from the two other bakery accounts."),
    22:("Third-floor flat",30,"street",
        "Off Lung Chun First Alley, third floor. Another family member lived below. Check the shared approach."),
    23:("Corner store",54,"address",
        "12 Tai Chang Street, 1979-1991. The shop also faced Lung Chun Back Road. Confirm each shutter independently."),
    24:("Candy workshop",141,"conflict",
        "12 Sai Shing Road by the early 1970s. Check the relation to 12A-12D and the nearby 12 on the survey. "
        "The trays spilled into the lane. No exact bay assigned."),
    25:("Reverend Isaac Liu",130,"person",
        "Ministry at the Yamen. Lui in the key, Liu in the profile. The earlier Lung Shing gospel centre is a different site."),
    26:("Old People's Centre",129,"site",
        "Ground floor in the Yamen main building. Check pp. 132-135 for reception, furniture and gateway. "
        "The indoor group is not proof of a residential unit."),
    27:("Former school",129,"site",
        "First floor above the centre. The classrooms were disused by the late 1980s. Keep furniture, no active class."),
    28:("St Stephen's Society",170,"vicinity",
        "The Well was a meeting venue, not water infrastructure. The circle near the Yamen does not fix a room."),
    29:("Salvation Army Kindergarten",126,"street",
        "Lung Chun Back Road near the page join. Do not put this active kindergarten in the old Yamen classrooms."),
    30:("Standpipe",36,"site",
        "The key identifies public collection. The tap was by 8 Tai Chang. Hoses in this view do not establish a pump."),
    31:("Tin Hau Temple",139,"site",
        "The book places it off Lo Yan. The two surveys identify the temple across from Tin Hau Temple Street. "
        "Check Ho 114-1 for the doorway and grille."),
    32:("Rubber products",98,"street",
        "Lung Chun Back Road. A former residence above the factory does not establish continuing occupation."),
    33:("Medical clinic and home",194,"address",
        "10 Tung Tau Tsuen Road, second floor, 1973-1992. Survey range 13-9. Resolve the bay before using either doorway."),
    34:("Well",37,"site",
        "A separate key entry east of the tap. Compare W by 2A and W by 8. Do not match the well rim by distance alone."),
    35:("Herbal doctor",33,"vicinity",
        "West part of the plan. Wing Lok Street was earlier and outside the city. Do not merge with the Lung Chun practice."),
    36:("Dental practice",160,"street",
        "Lung Shing Road. Compare credentials, denture displays and studio doorway before selecting a unit."),
    37:("Yamen",124,"site",
        "Marker at the southern range. Match the entrance and covered walk with Ho 112 and the 1990 view from above."),
    38:("Retired storekeeper",16,"vicinity",
        "Eastern frontage on the plan. The retired resident's room and former shop must be located independently."),
    39:("Roast meat factory",92,"street",
        "Lo Yan Street from 1981. The delivery scene outside is separate from the processing and roasting spaces."),
    40:("Muslin maker",150,"conflict",
        "The text names Lung Chun Road. The circle is by the back road. Check a frontage before choosing a lot."),
}

# These are manual lookups by address, never the output of a nearest-point search.
# Preserve alternative readings. A printed address and a usable door are different claims.
CANDIDATES = {
    10:["lung-chun-82"],13:["tai-chang-10"],14:["km-8-6-2","km-2d"],15:["nb-01"],
    17:["back-58"],18:["tt-4"],19:["tai-chang-26-25"],23:["tai-chang-12"],
    24:["west-13-12","sai-12a","west-120a"],26:["yamen-hall","old-peoples-centre"],
    27:["yamen-hall","old-peoples-centre"],30:["tai-chang-8"],31:["nb-04","nb-05","north-9-rear"],
    33:["north-14-13","north-9"],34:["tai-chang-8","tai-chang-2a"],
}
# Original May 1987 survey pixels of the printed numbers, not doors.
PRINT = {10:("82",4606,3282),14:("2 beside 2B",4497,2971),15:("16",3018,1808),
         17:("58",1900,3635),18:("4A",4868,2950),24:("12",1807,3481),33:("13-9",3200,1630)}
EXTRA = {
    5:[CITY+"214-P0"],11:[CITY+"189-P1",CITY+"189-P2"],
    12:[CH+"fuk-tak","library/ho-1986/114-2"],13:[CITY+"038-P1",CITY+"180-P1"],
    26:[CITY+"topic-128"],27:[CITY+"topic-132"],30:[PRIOR+"standpipe"],
    31:[CH+"tin-hau-front","library/ho-1986/114-1"],34:[PRIOR+"tai-well"],
    37:[CH+"yamen","library/ho-1986/112"],
}


def markers():
    prior = {n:k for k,row in catalog().items() for n in row["markers"]}
    starts = {n:i for i,j,marks,text in topics() for n in marks}
    keys = set(range(1,41))
    if not (keys==prior.keys()==starts.keys()==CENTRES.keys()==NOTES.keys()==EAST|WEST):
        raise ValueError("Check both end maps and the printed key")
    rows = []
    for n,(label,page,level,reading) in sorted(NOTES.items()):
        plate = "215-P0" if n in EAST else "214-P0"
        w,h = FRAMES[plate]
        x,y = CENTRES[n]
        if not (0<=x<w and 0<=y<h):
            raise ValueError("Pin off the page")
        refs = [PRIOR+prior[n],CITY+plate,CITY+"215-P0",CITY+"topic-"+str(starts[n]),*EXTRA.get(n,[])]
        if n in CANDIDATES or n in (12,37):
            refs.extend([SHEET,PLAN])
        row = dict(id=f"marker-{n:02}",name=f"{n}. {label}",target=1989,type="book marker / "+level,placement="hold",
                   sources=list(dict.fromkeys(refs)),check=f"Printed p. {page}. "+reading,marker=n,page=page,
                   evidence=level,plate=plate,frame=FRAMES[plate],xy=(x,y),prior=prior[n])
        if n in PRINT:
            text,u,v = PRINT[n]
            row["survey"] = dict(label=text,pixel=(u,v),role="number only")
        rows.append(row)
    return rows


def lots_to_check():
    result = {}
    for n,items in CANDIDATES.items():
        for k in items:
            b = lots[k]
            if ring(b["at"]).intersects(RESTRICTED):
                raise ValueError("Outside scope")
            doors = [entrances[t] for t in b["entrances"]]
            result.setdefault(str(n),[]).append(dict(lot=k,entrances=doors,status="comparison only"))
    return result


def maps(rows):
    """Make a local numbered index. The panels keep their own scales at the gutter."""
    from PIL import Image
    by_id = select("""select l.id,a.path,a.hash from library l join assets a on l.asset=a.id
                      where l.id in ('library/city-1993/214-P0','library/city-1993/215-P0')""")
    if len(by_id)!=2:
        raise ValueError("Need both plates")
    for key,path,h in by_id:
        plate = key[len(CITY):]
        w,height = FRAMES[plate]
        f = library().storage.locate(path,h)
        if library().storage.digest(f)!=h:
            raise ValueError("Recheck plate "+key)
        with Image.open(f) as im:
            if abs(im.width/im.height-w/height)>.003:
                raise ValueError("Recheck plate dimensions")
            im.convert("RGB").resize((w,height),Image.Resampling.LANCZOS).save(OUT/("book-"+plate+".jpg"),quality=92)
    body = ['<div style="display:flex;align-items:start;gap:6px;overflow:auto">']
    # Both source panels have similar scale in the original files. Preserve it here.
    for plate,scale in (("214-P0",1),("215-P0",.76)):
        w,h = FRAMES[plate]
        body.append(f'<svg style="flex:none" viewBox="0 0 {w} {h}" width="{w*scale}" height="{h*scale}">'
                    f'<image href="book-{plate}.jpg" width="{w}" height="{h}"/>')
        for row in rows:
            if row["plate"]!=plate:
                continue
            x,y = row["xy"]
            body.append(f'<a href="#{row["id"]}"><title>{escape(row["name"])}</title>'
                        f'<circle cx="{x}" cy="{y}" r="{12/scale}" stroke="#0e6973" stroke-width="2" fill="transparent"/></a>')
        body.append('</svg>')
    body.append('</div>')
    path = OUT/"markers.html"
    page = path.read_text("utf8")
    page = page.replace('<section id="marker-01">',"".join(body)+'<section id="marker-01">',1)
    path.write_text(page,encoding="utf8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos",action="store_true")
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    rows = markers()
    details = dict(lots=lots_to_check())
    report("markers","Forty map circles",rows,details,
           "Each panel uses its own source pixels. Use the circled numbers to check printed pages. "
           "The page join splits No. 5. The JSON lists lots to compare, including conflicts. No automatic placements.")
    if args.photos:
        maps(rows)
    if args.publish:
        index("markers",rows)
    print(len(rows),"circles",Counter(r["evidence"] for r in rows))


if __name__=="__main__":
    main()

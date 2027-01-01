"""Review private photo-to-place links. Preserve page context, ambiguous subjects and contradictory labels."""
import argparse
from collections import Counter
import json

from marker_review import markers
from places import CITY, HO, topics
from review_index import CH, OUT, PRIOR, index, library, report, select

# Subjects here override a whole-spread guess. A caption may be on a facing page.
# Each tuple specifies pages, use, and the evidence limit.
GROUPS = [
    (1,1,"signs","Night signs on a cover. Compare the treatment only."),
    (10,11,"1989 aerial","Keep both panels. Page 10 dates the aerial and the park south of the city. "
     "Use the photographic plan, not a door address."),
    (12,12,"alley","Wet passage, bicycle, overhead line and wall. Street unverified."),
    (13,13,"balconies","Compare cages and openings. No individual flat identified."),
    (14,15,"south edge","Page 13 dates this park-facing south elevation to 1990. Join the panels before counting bays."),
    (18,18,"Lo Yan","Page 18 looks down Lo Yan from Tung Tau Tsuen Road. Compare the turn toward the Yamen. "
     "Do not assign to the storekeeper on p. 16."),
    (19,19,"Lung Chun Back Road","Page 18 identifies the opposing fronts. Check fishball workshop at left "
     "against Salvation Army premises across the lane. No house number."),
    (26,27,"towers","Tower at the edge of the spread. Exclude from Fuk Tak. Use adjacent panels for its fittings."),
    (34,34,"east edge","East elevation. Compare the massing, balcony cages and television lines with the facing page."),
    (35,35,"south edge","South elevation, p. 34 caption. Keep exterior cabling distinct from power feeders."),
    (36,36,"public water","Public collection at Tai Chang. The visible spout does not identify a pump."),
    (37,37,"well","Check the rim and the separate pipes on the wall. Neither surveyed well has been matched to this view."),
    (38,39,"public water","Page 38 describes the government tap and temporary food factory hoses. "
     "No direct home feed, permanent coupling or private well is established by the view."),
    (40,40,"water supplier","The photograph depicts a water supplier. Keep separate from the property developer interview. "
     "No business address or supply route established."),
    (41,41,"pipes","Separate overhead tubes and cables from the wall branches. Trace each to its last visible fitting."),
    (42,45,"refuse","Communal bins, collection and dark alleys. Do not combine the passages into a continuous route."),
    (46,47,"power","Use p. 46 and p. 47 separately for stairs, meter rows and local protection. "
     "A board can carry multiple meters. Trace only visible terminations."),
    (48,49,"stairs","Compare landings, handrails and grilles. Page 48 documents links between levels. "
     "It cannot verify a particular stair connection."),
    (52,52,"entrance","Painted building number and a notice. The contact address in the notice is not the photographed lot."),
    (53,53,"entrance","Use p. 52 for white survey markings after 1987. Separate inspection marks from shop lettering."),
    (58,58,"post","Bank of mailboxes by a stair. Do not assign to the separate No. 94 arrangement."),
    (59,59,"post","Individual boxes at 94 Lung Chun Road, notices and improvised fixings. Confirm which wall and entrance."),
    (61,71,"historical","Older maps and fort views. Check archival date and credit. Exclude from 1989 object placement."),
    (73,73,"frontage","Dusk street facade. No door or tenant inferred."),
    (74,75,"south edge","Page 74 groups south frontages. Keep complete panels for matching the roof and balconies."),
    (76,77,"frontage","Pair the wide sections. Check against the dated 1990 elevation before assigning a facade."),
    (78,79,"west edge","West elevation details, p. 79 caption. Check settlement, patched walls and infill by bay."),
    (82,82,"hardware","Low structures off Tung Tsing Road. Compare stacked pails and brooms. "
     "Keep the business separate from the nearby shrine and temporary buildings."),
    (83,83,"South Garden","Page 82 identifies a restaurant facing Tung Tau Tsuen Road. "
     "Use its cooking equipment separately from Chung Fat."),
    (86,91,"daily life","Passage detail. Compare only the visible threshold, activity and fittings."),
    (95,95,"delivery","Street delivery. Do not place the outside view inside the roasting workshop."),
    (96,97,"alley","Check gradients, patched paving, doorways and lights. No named junction in this view."),
    (106,106,"landing","Apartment lantern beside a gate. Temporary family occasion, not permanent street equipment."),
    (107,107,"upper passage","Page 106 describes a third-floor link between at least four buildings. "
     "The herbalist sign is a directional clue. Do not connect specific stairs without endpoints."),
    (108,109,"postal round","Use the delivery sequence for stair rails, mail slots and headroom. Route order is unverified."),
    (110,111,"domestic threshold","Page 111 discusses small family shrines and seasonal posters. "
     "A decorated home does not identify a public shrine or a particular household."),
    (118,119,"frontage","Join window, grille and sign panels. Check signs against the surviving facade views before naming a bay."),
    (121,121,"southwest","Caption identifies the southwest corner. Check skyline silhouettes independently of the aircraft."),
    (122,122,"courtyard","Page 122 describes roofs of lower buildings used as courtyards. Do not assume street level."),
    (123,123,"clearance","West City Road late in clearance. Retain the frame and grille only as later comparison."),
    (136,137,"centre visitors","People at the Old People's Centre. Never infer an on-site home for a visitor."),
    (138,139,"Tin Hau","Match the tiled roof, grille above it and surrounding windows. Keep the debris layer above the temple."),
    (146,147,"workshop","Machinery and workshop interiors. Keep repair, metal and plastics processes distinct."),
    (154,155,"Law family","Household interior, laundry and kitchen. Do not infer a building number or assign to Mei."),
    (156,157,"south edge","Page 159 locates a weathered dental sign on the south elevation. Verify the exact bay."),
    (158,159,"balconies","Cages, plants and hanging laundry. Use p. 159 for household uses. Identify a matching balcony first."),
    (164,167,"patrol","Use walls, gates, mesh, lamps and thresholds as comparisons only. "
     "Separate the photographed patrol from the anonymous interview. Do not identify individuals."),
    (168,169,"personal account","Sensitive scenes. Exclude people from extraction and do not associate a real address."),
    (172,172,"north edge","Dusk on Tung Tau Tsuen Road, p. 172. Use the street curve and eaves to check direction."),
    (173,173,"aerials","Roof at dusk on the facing page. Check array spacing and support. No cable destination established."),
    (178,179,"north edge","Tung Tau Tsuen Road signs and awnings. Use p. 179 and both panels before matching a sign."),
    (182,183,"noodle workshop","Compare flour deposits on machinery and office equipment. Do not merge with the next profile."),
    (188,188,"food preparation","Page 188 shows several trades. Keep lunch boxes, fish balls and steamed food separate."),
    (189,189,"hot pot","Mr Yung's restaurant at left. The bakery on the same page is a different business."),
    (196,199,"roofscape","Check upper additions and tanks against p. 199. Do not infer wall material from corrugation."),
    (202,203,"roof level","Page 203 describes metal ladders and makeshift steps. Locate both landings before adding a link."),
    (204,207,"roof use","Compare laundry, hatches, aerials and open space. No household or individual roof identified."),
    (208,211,"clearance","Record locks, keys and dated operations as later context only. Exclude from the normal 1989 layer."),
    (212,212,"open ground","Lit open area in the clearance chapter. Verify the year and place before matching to any park."),
    (214,215,"index","The map key locates profiles and topics. Use both sheets. Never turn a circle into a doorway."),
]


# More specific exceptions use a parent plate ID. Details inherit the parent's reading.
EXCEPTIONS = {
    "038-P1":("barber threshold","The pole, tile return and red door lettering match 180-P1. "
              "Use as a second frontage view. The bucket does not prove a hose connection."),
    "038-P2":("public water","Standpipe in a passage. The older pipe crop name is not evidence of a pump."),
    "039-P0-1":("public water","Wall grille and hose bundle at the public standpipe. No well cage demonstrated."),
    "047-P1":("power","Open meter board, exposed wires and devices. Do not infer a supplier or apartment from a branch."),
    "087-P1":("panel edge","Narrow dark strip. Use the spread for context only."),
    "090-P1":("panel edge","Narrow continuation. Compare 090-P0 before naming a passage."),
    "095-P0":("roast meat","Preparation in the family workshop on Lo Yan. Keep delivery away from the work area."),
    "105-P0":("panel edge","Retain as edge of workshop spread. No independent opening or placement."),
    "139-P1":("Tin Hau","Debris on the protective mesh seen from above. Keep the support separate from street paving."),
    "145-P1":("panel edge","Retain the strip with the workshop. No independent position."),
    "146-P2-1":("repair workshop","Page 146 describes Yu Kwok Fai keeping a bird in the workshop. Compare the two lower panels."),
    "146-P2-2":("repair workshop","Hanging birdcage in the repair workshop. Do not extract this as a press."),
    "188-P0":("fish balls","Factory off Kwong Ming Street. Round baskets, cooking pots and ladle. No building number."),
    "188-P1":("lunch boxes","Wok and stove at a prepared-meal business. Do not assign the same address as the fish balls."),
    "189-P1":("bakery","Behind Chung Fat Cafe, pp. 84-85 and 189. Separate the ovens from the cafe and hot-pot counter."),
    "189-P2":("bakery","Behind Chung Fat Cafe. Check the cake trays against the oven view. No confirmed shared door."),
    "199-P0":("roofscape","Dense vegetation at the top of a narrow facade. The page mentions tanks across the district. "
              "Check the roof before identifying any container."),
    "203-P0":("roof hut","Corrugated cladding and a metal grille. Check the frame and gate in context. No generic plywood."),
    "205-P0":("roof hut","Low enclosure with weathered panels, aerial masts and debris. No individually confirmed address."),
    "205-P4":("roof hatch","Raised surround and opening below roof level. Check clearance before placing laundry or tanks."),
}
EXCLUDE = {"historical","personal account","clearance","panel edge","index"}
UNNUMBERED = {"signs","1989 aerial","south edge","east edge","west edge","post","Lo Yan","Lung Chun Back Road",
              "hardware","South Garden","southwest","north edge","fish balls","upper passage"}
RENAME = {
    "036-P0":"Public water collection at the standpipe",
    "038-P2/pump-pipe":"Pipe detail at the standpipe",
    "039-P0-1":"Public standpipe, hoses and grille",
    "039-P0-2":"Standpipe wall and hose bundle",
    "059-P0":"Individual mailboxes and lettering at 94 Lung Chun Road",
    "139-P1":"Refuse on the grille above Tin Hau",
    "146-P2-1":"Repair workshop with birdcage",
    "146-P2-2":"Hanging birdcage and repairer",
    "199-P0":"Vegetation above a narrow facade",
}
DETAILS = {
    "well":"Well rim", "wall-pipes":"Wall pipes", "meter-bank":"Meter bank", "meter-rows":"Meter rows",
    "standpipe":"Standpipe detail", "hose-bundle":"Hose bundle", "overhead-pipes":"Overhead pipes",
    "fuse-board":"Board detail", "meters-close":"Meter case detail",
}


def classify(queue):
    groups = {page:(key,info) for a,b,key,info in GROUPS for page in range(a,b+1)}
    topic = {page:first for first,last,_,_ in topics() for page in range(first,last+1)}
    pins = {m["marker"]:m for m in markers()}
    rows = []
    for k,r in sorted(queue.items()):
        key = k.removeprefix(CITY)
        parent = r["parent"].removeprefix(CITY)
        page = int(parent[:3])
        if r["parent"] not in queue or (key!=parent and not key.startswith(parent+"/")):
            raise ValueError("Missing parent "+parent)
        title = RENAME.get(key) or r["title"] or DETAILS[key.split("/")[-1]]
        refs = [k,r["parent"],CITY+"topic-"+str(topic[page])]
        note = EXCEPTIONS.get(parent) or groups.get(page)
        links = []
        if page in (26,27) and parent not in ("026-P0","027-P0"):
            note = None
        if not note:
            if len(r["markers"])!=1 or not r["candidates"]:
                raise ValueError("Check subject "+key)
            n = r["markers"][0]
            links = [n]
            label = pins[n]["name"].partition(". ")[2]
            check = "Compare the original spread for "+label+". The pin identifies the topic. Verify the room independently."
        else:
            label,check = note
            if label in ("public water","well"):
                links = [30 if label=="public water" else 34]
            elif label=="barber threshold":
                links = [13]
                refs.append(CITY+"180-P1")
            elif label=="bakery":
                links = [11]
                refs.extend([CITY+"topic-84",CITY+"084-P0"])
            elif label=="Tin Hau":
                links = [31]
                refs.extend([HO+"114-1",CH+"tin-hau"])
            elif label=="Lung Chun Back Road":
                refs.extend([CITY+"topic-126",CITY+"018-P0"])
            elif label=="South Garden":
                refs.append(CITY+"topic-82")
            elif label=="centre visitors":
                links = [16,26]
            elif label=="roast meat":
                links = [39]
            elif label=="power":
                refs.extend([HO+"059",PRIOR+"utilities"])
            elif label in ("roof hut","roofscape"):
                refs.append(HO+"051")
            elif label=="south edge" and page in (156,157):
                refs.append(CITY+"topic-158")
        for n in links:
            refs.append("library/kowloon-markers/v1/"+pins[n]["id"])
        role = "excluded" if label in EXCLUDE else "hold" if links or label in UNNUMBERED else "comparison"
        subject = f"{title}. {label}. City of Darkness, p. {page}."
        if links:
            subject += " Map " + ", ".join(str(n) for n in links) + "."
        if links and not note:
            # Keep the profile searchable only for pictures of its subject.
            subject += " "+pins[links[0]]["check"]
        row = dict(id=key,name=key+" / "+title,type=label,check=check,target=1989,placement=role,
                   sources=list(dict.fromkeys(refs)),parent=r["parent"],page=page,markers=links,
                   originalLabels=r["candidates"],corrected=key in RENAME,reviewOf=k,subject=subject)
        rows.append(row)
    if not (RENAME.keys()|EXCEPTIONS.keys())<={r["id"] for r in rows}:
        raise ValueError("Recheck changes to the plate catalogue")
    return rows


def sheets(queue,out):
    """Include all layers, even panels originally linked to the wrong subject."""
    from PIL import Image,ImageDraw,ImageOps
    library_ = library()
    folder = out/"views"
    folder.mkdir(exist_ok=True)
    entries = select("""select l.id,a.path,a.hash from library l join assets a on l.asset=a.id
                        where l.id like 'library/city-1993/%' order by l.id""")
    images = {k:(p,d) for k,p,d in entries}
    if set(images)!=queue.keys():
        raise ValueError("Rerun place_audit.py --photos")
    result = []
    for status in (False,True):
        items = sorted(k for k,r in queue.items() if bool(r["candidates"])==status)
        for start in range(0,len(items),30):
            keys = items[start:start+30]
            dest = folder/(("candidate" if status else "open")+str(start//30+1)+".jpg")
            image = Image.new("RGB",(840,((len(keys)+4)//5)*134),"white")
            canvas = ImageDraw.Draw(image)
            for i,key in enumerate(keys):
                path,digest = images[key]
                f=library_.storage.locate(path,digest)
                if library_.storage.digest(f)!=digest:
                    raise ValueError("Source changed "+key)
                with Image.open(f) as raw:
                    small=ImageOps.contain(raw.convert("RGB"),(164,111))
                x,y=i%5*168,i//5*134
                image.paste(small,(x,y))
                canvas.text((x,y+112),key.removeprefix(CITY),fill="black")
            image.save(dest,quality=88)
            result.append(("views/"+dest.name,keys[0][len(CITY):]+" to "+keys[-1][len(CITY):]))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos",action="store_true")
    parser.add_argument("--publish",action="store_true")
    args = parser.parse_args()
    handoff = json.loads((OUT/"handoff.json").read_text())
    queue = handoff.get("photoIntake",handoff["views"])
    rows = classify(queue)
    pictures = sheets(queue,OUT) if args.photos else []
    summary = dict(Counter(r["placement"] for r in rows))
    report("views","Photographic evidence by source",rows,dict(counts=summary),
           "Checked the parent images and published captions. A topic is a search lead only. "
           "Compare a street or room independently and keep unverified views as comparisons.",pictures)
    if args.publish:
        index("views",rows)
    print(len(rows),"reviewed",summary,sum(r["corrected"] for r in rows),"label corrections")


if __name__=="__main__":
    main()

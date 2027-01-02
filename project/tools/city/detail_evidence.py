"""Recover named comparison studies after the scene folders moved.

An object can reuse a visible detail without inheriting its street address.
Keep these links separate from the original object_references records.
"""
import re

LANE = "lane-20261220/"
PHOTO = LANE+"photo/"
BOOK = "library/city-1993/"
P26 = PHOTO+"758d8b5ad93fb884b98ed2d4"
P50 = PHOTO+"290cf446b38e7f6f8afb031f"
MPLUS = "https://www.mplus.org.hk/en/collection/objects/kowloon-walled-citytung-tau-tsuen-road-facade-20184/"
OTHER = {
    MPLUS: ("Greg Girard, Tung Tau Tsuen Road facade, 1987. M+ 2018.4. Compare the facade, not an individual sign.",MPLUS,"picture"),
}
GROUND = "project/world/kowloon/ground/"
SHOPS = "project/world/kowloon/shops/"
NORTH = "north-block/north-block/"
NORTH_VIEW = LANE+"north-block-views/"
RULES = {
    "street-shops":("Invented bays and sign wording in the Tung Tau Tsuen Road study",GROUND+"tung-tau-tsuen/shops/README.md"),
    "south-study":("South frontage study. Floor heights, tenants and individual changes are illustrative",GROUND+"south/frontage/README.md"),
    "provisions":("Fictional stock, labels and prices. Regional and modern form comparisons",GROUND+"kwong-ming/shelf-sources.md"),
    "keeper":("The store behind the keeper. Shelf layout and inventory are estimates",GROUND+"kwong-ming/shop-sources.md"),
    "roof-study":("Placement study for the patched roof, deck chair and cover",GROUND+"kwong-ming/roof-clutter.ts"),
    "alley":("Fitted lane and workshop. Dimensions and surrounding businesses inferred",GROUND+"kwong-ming/README.md"),
    "salon":("Fictional salon. Ho Chi Kam's room supplies comparison details only",SHOPS+"barber/README.md"),
    "north-shops":("North block study. The shop tenants and interiors are inferred","project/docs/research/map-block.md"),
    "south-shops":("Illustrative shops, including the fictional Hop Kee Cycles",GROUND+"south/walk/README.md"),
    "bench":("Repair bench, tools, radios and tickets composed for the scene",SHOPS+"repair/repair-stall.ts"),
    "traffic":("Passing vehicles and timing in the road study",GROUND+"tung-tau-tsuen/shops/traffic.ts"),
}
# The end of a narration ID describes the fitted piece. Match a whole
# subject in its own module, never 'bag' or 'pot' across the entire shop.
NOODLE = {
    "flour-sacks":"sacks", "noodle-roller":"roller", "noodle-heap":"heaps",
    "noodle-packets":"packets", "noodle-cartons":"cartons", "noodle-bench":"table",
    "black-telephones":"phones", "account-books":"books", "abacus":"abacus",
    "noodle-maker":"maker", "noodle-child":"child", "noodle-helper":"helper",
    "tube-light":"tube",
}
PAVING = {
    "lane-pavement":"ground-1", "lane-arrival-floor":"ground-1", "lane-side-floor":"ground-1",
    "lane-broken-slab":"ground-3", "lane-drain-cover":"ground-2", "lane-litter":"ground-4",
}

SALON = {
    "180-P0":{"hairdresser","salon-walls","salon-mirror","tube-light","salon-counter","drying-towels"},
    "180-P1":{"salon-front","aircon"},
    "181-P0":{"hood-dryer","style-cards","curler-tray","curlers","barber-cape","spray-bottle","salon-mirror"},
}
CLINIC = {
    "clinic-1":{"dentist-chair","dentist-lamp","dentist-equipment","dentist-fittings"},
    "clinic-2":{"dentist-front","dentist-doorstep","dentist-door","standpipe","washer-woman"},
    "clinic-3":{"dentist-casts","dentures","false-teeth-card","dentist-window"},
    "clinic-4":{"dentist-name-board","dentist-upper-room"},
}


def legacy_shell(name,module):
    """The old wingOn group was attached to the street. Its current storey tags differ."""
    root = LANE+"kwong-ming-street/build"
    return (module=="world/kowloon/kwong-ming/wing-on/build.ts" and
            (name==root or (name.startswith(root+"/") and
             bool(re.fullmatch(r"wing-(?:walls(?:-\d+)?|roof|street-door)",name[len(root)+1:])))))


def comparisons(name,module):
    if not module or not name.startswith((LANE,NORTH)) or "fable" in (module+name).lower():
        return set()
    path = module.removeprefix("project/").removeprefix("world/kowloon/").removeprefix("ground/")
    unit = path.split("/")[-1].removesuffix(".ts")
    part = re.sub(r"-\d+$","",name.split("/")[-1]).removeprefix("shop-")
    evidence = set()

    def see(*ids):
        evidence.update((name,key,"look","example") for key in ids)

    def rule(key,what="place"):
        evidence.add((name,"rule/"+key,what,"rule"))

    north = name.startswith((NORTH,NORTH_VIEW))
    if north and path.startswith("studies/hairdresser/"):
        for key,parts in SALON.items():
            if part in parts:
                see(BOOK+key)
        if part not in {"unnamed","shrine","power-cables"}:
            rule("salon")
    elif (north and path=="north-block/original-shops.ts") or path=="south/walk/lane-clinic.ts":
        for key,parts in CLINIC.items():
            if part in parts:
                see(LANE+key)
        if evidence or part.startswith("dentist-"):
            rule("north-shops" if north else "south-shops")
    elif path.startswith(("studies/shops/noodle-","shops/noodle/")) or path in {
            "studies/shops/noodle.ts","kwong-ming/workshop/factory.ts",
            "kwong-ming/workshop/factory-stock.ts","kwong-ming/workshop/accounts.ts",
            "kwong-ming/workshop/noodle-shop.ts","kwong-ming/workshop/noodle-front.ts"}:
        if part in NOODLE:
            see(LANE+"noodle-"+NOODLE[part])
        elif part=="teapot" and unit in {"noodle-bench","accounts"}:
            see(LANE+"noodle-kettle")
        elif part=="flour-bags":
            see(LANE+"noodle-sacks")
        elif part in {"noodle-room","noodle-workroom","noodle-stock","noodle-shop","noodle","factory"}:
            see(LANE+"shops-5")
        if evidence or part in {"noodle-front","noodle-gate","noodle-mixer","noodle-cutter","noodle-steamer"}:
            rule("north-shops" if north else "alley")
    elif path in {"south/walk/bike-shop.ts","south/walk/bike-clutter.ts","south/walk/delivery.ts",
                  "south/walk/shop.ts","south/walk/counter.ts"}:
        if part not in {"unnamed","elder"}:
            rule("north-shops" if north else "south-shops")
    elif path=="south/frontage/block.ts":
        rule("south-study")
        if part=="south-block" or part=="far-tower":
            see(BOOK+"035-P0",BOOK+"158-P0-1")
    elif path=="south/walk/index.ts":
        if part in {"south-balconies","south-facade","south-walls","south-window"}:
            rule("south-study")
            see(BOOK+"156-P0",BOOK+"158-P0-1")
    elif path.startswith("south/walk/char-siu") and part in {
            "char-siu","char-siu-back","basins","pig-carcass","roast-pork","butcher-chopper","butcher-trimmer"}:
        see(LANE+"girard-DTbaR0cEq4z-04")
    elif path.startswith("tung-tau-tsuen/shops/"):
        if unit=="traffic" and part.startswith(("traffic","road-")):
            rule("traffic")
        elif unit=="dentist" and part.startswith(("road-dentist","road-dentures")):
            rule("street-shops")
            if part in {"road-dentures","road-dentist-window"}:
                see(BOOK+"192-P0",BOOK+"192-P1")
        elif unit in {"signs","open-shop","frontage"}:
            rule("street-shops")
            if part in {"frontage","road-awning","signs","road-walled-city-block"}:
                see(MPLUS)
            elif part in {"road-grocer-counter","road-grocer-tins","road-grocer-counter-jars"}:
                see(LANE+"shops-1")
    elif path.startswith(("kwong-ming/","shops/provisions/","shops/repair/")):
        if part in {"power-cables","shrine","unnamed"}:
            return evidence
        if unit in {"provisions","provisions-wear","stock","shop-treats","provisions-snacks",
                    "fresh-stock","broom-rack","counter-stock","sundries","provisions-kit"}:
            rule("provisions","look")
            rule("provisions")
            if part in {"provisions","provisions-window","shelves","provisions-walls"}:
                see(LANE+"shops-18")
        elif unit=="keeper-wall":
            rule("keeper")
            if part in {"keeper-wall","back-shelves","box-fan","cigarettes","ice-chest","dried-jars"}:
                see(LANE+"shops-1")
        elif unit=="repair-stall":
            if part in {"repair-stall","tv","televisions"}:
                see(LANE+"girard-DTbaR0cEq4z-09")
            if part in {"radios","repair-bench","open-set","screwdrivers","repair-stool","radio-parts",
                        "repair-telephone","wire-coils","repair","repair-stall"}:
                rule("bench","look")
                rule("north-shops" if north else "alley")
        elif unit=="roof-clutter":
            if part=="roof-clutter":
                see(P50,LANE+"ground-13",LANE+"ground-14",LANE+"ground-15")
                rule("roof-study")
            elif part=="lane-litter":
                see(LANE+"ground-16")
                rule("roof-study")
            elif part=="road-roof-shed":
                # Several materials share a single ID. Do not identify one
                # as a tank or chair just from the order it was emitted.
                rule("roof-study")
        elif unit=="standpipe":
            if part in {"standpipe","tap","lane-sign-well-water","lane-standpipe-post","lane-standpipe-wall",
                        "lane-standpipe-gate","wires"}:
                see(P26)
            if part in {"lane-hose-sleeve","lane-hoses","tap"}:
                see(BOOK+"039-P0-1/standpipe")
            if part=="can":
                see(BOOK+"038-P0-2")
            if evidence:
                rule("standpipe")
        elif unit in {"ground-pieces","street"}:
            if part in PAVING:
                see(LANE+PAVING[part])
            elif part=="lane-water-main":
                see(BOOK+"041-P0/overhead-pipes")
            elif part=="lane-waste-stack":
                see("library/ho-1986/058-2")
            if evidence:
                rule("alley")
    return evidence

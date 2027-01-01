"""Source marks for layout. Coordinates are readings, never automatic spawn points."""
from pathlib import Path
import re
import unicodedata

from geodesy import resident
from plan import local, lots, read, routes

BOOK = Path(__file__).resolve().parents[1] / "city-book"
CITY = "library/city-1993/"
HO = "library/ho-1986/"
SHEET = "astra-city-20261230/photo/11-NE-11A-11"
PLAN = read("streets")["sources"]["r"]
# End-map circles checked on the original layers. Number 5 straddles the gutter.
EAST = {5, 7, 9, 10, 12, 14, 18, 21, 22, 36, 38}
WEST = {1, 2, 3, 4, 6, 8, 11, 13, 15, 16, 17, 19, 20, 23, 24, 25, 26, 27,
        28, 29, 30, 31, 32, 33, 34, 35, 37, 39, 40}
# Survey circles locate wells. The printed W is offset from the opening.
WELLS = {r["mark"]:tuple(r["sheet"]) for r in read("yards")["wells"]}
# Unrotated survey pixels. Only the detached footprint has four measured corners.
MARKS = {
    "fuk-tak": [(4401,1694), (4444,1726), (4423,1756), (4377,1725)],
    "tai-well": [WELLS["tai-well"]], "tai-shrine": [(2596,3940)],
    "school": [(3300,2840)], "clinic": [(3470,3020)],
    "garden": [(4250,1580)],
}


def normalize(name):
    name = unicodedata.normalize("NFKC", name).casefold()
    return re.sub(r"[\W_]+", "", name)


def topics():
    for line in (BOOK / "places.txt").read_text(encoding="ascii").splitlines():
        if line.startswith("#") or not line:
            continue
        first, last, numbers, text = line.split("|")
        yield int(first), int(last), list(map(int, filter(None, numbers.split(",")))), text


def catalog():
    result = {}
    markers = {}

    def add(key, name, kind, context, refs, check, parts="", aliases=(), numbers=(),
            location="unknown", appearance="unknown", period="unknown"):
        if key in result or not refs or not check:
            raise ValueError(key)
        parent, _, ident = context.partition("/")
        if parent in ("lot", "route") and ident not in (lots if parent == "lot" else routes):
            raise ValueError(context)
        refs = list(refs)
        for n in numbers:
            if n in markers:
                raise ValueError(f"Duplicate marker {n}")
            markers[n] = key
            refs.append(CITY + ("215-P0" if n in EAST else "214-P0"))
        record = dict(id=key, name=name, type=kind, context=context, target=1989,
                      aliases=list(aliases), markers=list(numbers), sources=list(dict.fromkeys(refs)),
                      parts=parts.split(", ") if parts else [], check=check,
                      confidence=dict(existence="documented", location=location, period=period,
                                      dimensions="unknown", appearance=appearance),
                      status="hold placement")
        if key in MARKS:
            if SHEET not in refs:
                raise ValueError(key)
            uv = [[round(c, 5) for c in resident(p)] for p in MARKS[key]]
            record.update(sheet=MARKS[key], uv=uv, xz=[[round(c, 5) for c in local(*p)] for p in uv])
            record["status"] = "reserve outline" if len(uv) > 1 else "survey point only"
            if len(uv) > 1:
                record["confidence"]["dimensions"] = "plan estimate only"
        result[key] = record

    def topic(n):
        return CITY + "topic-" + str(n)

    add("fuk-tak", "Fuk Tak Temple", "temple", "standalone/east of Lung Shing Road",
        [SHEET, topic(26), CITY+"026-P1", CITY+"026-P2", CITY+"027-P1"],
        "Check entrance, height and approach. Exclude adjacent tower and east-shrine lots.",
        "altar, incense burner, offerings", ["Fuk Tak", "Shr south of garden", "\u798f\u5fb7\u5edf"],
        [12], "survey", "partial", "bracketed")
    add("garden", "Garden north of Fuk Tak", "public space", "route/east-park",
        [SHEET, CITY+"215-P0"], "Check edges and pedestrian access.", location="survey")
    add("tai-well", "Well beside 8 Tai Chang Street", "well", "route/tai-chang-well-recess",
        [SHEET, PLAN, "shop-addresses.md#address-leads", topic(36)],
        "Check rim and carrying space. The well photos may show another site.", location="survey")
    add("tai-shrine", "Shrine beside 8 Tai Chang Street", "shrine", "route/tai-chang-well-recess",
        [SHEET], "Check support and orientation independently of the nearby well.", location="survey")
    add("standpipe", "Public tap beside 8 Tai Chang Street", "standpipe", "route/tai-chang-shop-spur",
        [PLAN, "shop-addresses.md#address-leads", topic(36), HO+"054", HO+"055"],
        "Match the 1991 view before fixing the mounting or hose endpoints.",
        "tap, containers, hoses", ["Tai Chang standpipe"], location="provisional", appearance="partial")
    add("water-pair", "Standpipe and well map pair", "water supply", "street/Tai Chang",
        [topic(36)], "Check marks 30 and 34 separately. Do not infer private supply from public collection.",
        "pump, containers, well cage, pipes", numbers=[30,34], location="street", appearance="partial")
    add("yamen", "Yamen courtyard", "court", "route/yamen-yard",
        [PLAN, topic(124), CITY+"124-P0-1", CITY+"125-P0", HO+"112", HO+"113"],
        "Check gateway sight lines and cannon positions.",
        "gateway, trees, open walkway, eaves", ["Yamen", "\u8859\u9580"], [37], "plan", "partial", "bracketed")
    add("cannons", "Yamen cannon remains", "monument", "court/yamen", [HO+"113"],
        "Check surviving pieces and offsets from the gateway. Exclude proposed works.", appearance="partial")
    for key, lot, label in [("school","yamen-hall","School"), ("clinic","yamen-east","Clinic")]:
        add(key, "Yamen " + label, "public use", "lot/"+lot, [SHEET, PLAN],
            "Survey label in 1987. Verify operator and 1989 use before assigning tenants.", location="survey")
    add("tin-hau", "Tin Hau Temple", "temple", "standalone/unresolved", [topic(138), HO+"114"],
        "Match the entrance and roofs. Keep the other shrine separate.", "roof tiles, entrance grille",
        ["Tin Hau", "\u5929\u540e\u5edf"], [31], "map vicinity", "partial")
    add("ho-shrine", "Roadside shrine in Ho plate 9.5", "shrine", "street/unknown", [HO+"114", HO+"114-2"],
        "Identify pavement and surroundings before merging with any shrine.", "altar, pavement", appearance="partial")
    add("workshop", "Workshop shrine", "shrine", "room/unlocated workshop", ["photo-guide.md U09 1989-10-04"],
        "Check wall support. Neither address nor trade is confirmed.", "shrine, notices", appearance="partial", period="dated")
    add("utilities", "Lane services", "infrastructure", "street/unknown",
        [HO+"058", HO+"059", topic(41), topic(46), CITY+"047-P1", "photo-guide.md U28"],
        "Trace each visible run to its last visible point. No inferred household endpoints.",
        "open drain, soil pipe, low water pipe, overhead cable, meter bank, junction box", appearance="partial")
    add("street-life", "Street fittings and refuse", "street furniture", "street/unknown",
        [topic(42), topic(86), topic(172), topic(178)], "Separate interior alleys from outer roads.",
        "lamps, fluorescent tubes, shutters, bins, signs, awnings", appearance="partial")
    add("lo-yan", "Earlier tap beside pharmacy and dentist", "water supply", "street/Lung Chun near Lo Yan",
        ["shop-addresses.md#street-and-relative-evidence"], "Check date and sides of stairs.", period="earlier")
    add("flats", "24 Tung Tau Tsuen Road", "housing", "lot/ttt-24",
        ["Lau, Lai and Ho 2018 Fig. 1, HKU 10722/259448 p. 4"], "Check panel and archive plan before copying rooms.",
        "kitchen, toilet", location="address")
    for lot in ("back-latrine", "km-latrine", "back-water-tower", "back-28-kiosk", "youth-centre", "yi-hok"):
        add(lot, lot.replace("-", " "), "plan lead", "lot/"+lot, [PLAN],
            "Verify map label, access and use independently of the lot name.", location="plan")
        result[lot]["confidence"]["existence"] = "plan lead"

    special = {
        13: ("barber", "lot/tai-chang-10", "Confirm printed number and passage.", ["Ho Chi Kam"]),
        23: ("store", "lot/tai-chang-12", "Match both frontages before placing shelves.", ["Lee Pui Yuen"]),
        14: ("workshop", "street/Kwong Ming", "Verify the rear entrance and number.", ["Hoi Tung Choy","Hui Tung Choy"]),
        17: ("factory", "street/Lung Chun", "Check 58 Lung Chun Road G/F against Back Road.", ["Lam Leung Po"]),
        28: ("meeting", "street/unknown", "Verify venue address. No link to a water well.", ["The Well","St Stephen's Society"]),
        33: ("clinic", "street/Tung Tau Tsuen", "Resolve No. 10 and second floor independently.", ["Tsin Mu Lam"]),
    }
    for first, last, numbers, text in topics():
        for n in numbers:
            if n in {12,30,31,34,37}:
                continue
            kind, context, check, aliases = special.get(n, ("book topic", "map/unresolved",
                "Verify site, date and floor against the survey and printed profile.", []))
            refs = [topic(first)]
            if n in {13,14,17,23,33}:
                refs.append("shop-addresses.md")
            add(f"map-{n:02}", text, kind, context, refs, check, aliases=aliases, numbers=[n],
                location="provisional" if context.startswith("lot/") else "map vicinity")
    if WEST & EAST or set(markers) != WEST | EAST or set(markers) != set(range(1,41)):
        raise ValueError("Check both end maps against the topic register")
    return result

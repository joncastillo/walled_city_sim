"""Compile a private layout handoff. Run from the repository root."""
import argparse
from collections import Counter, defaultdict
from html import escape
import json
from pathlib import Path
import subprocess
import sys

import shapely as sh
from shapely.geometry import Point, Polygon, LineString

from fit import RESTRICTED
from plan import WORLD, PROJECT, lots, covers, read, ring, uncertain
from places import BOOK, CITY, HO, SHEET, PLAN, catalog, normalize, topics
from shells import Model

ROOT = PROJECT.parent
OUT = ROOT / ".local/places"
PREFIX = "library/kowloon-places/v1/"
# Work packages are for extraction only. Preserve full context on mixed spreads.
PACKS = {
    "tai-chang": ([36,37,38,39,54,55,56,57,180,181], [54,55]),
    "yamen": ([124,125,128,129,132,133,134,135], [112,113]),
    "lung-shing": ([26,27], []),
    "temple-comparisons": ([138,139], [114]),
    "lane-services": ([41,42,43,46,47], [58,59]),
}


def data(name):
    return json.loads((WORLD / f"ground/city/data/{name}.json").read_text("ascii"))


def coords(flat):
    return list(zip(flat[::2], flat[1::2], strict=True))


def route_results(checks, paths):
    expected = {(key, sign) for key in paths for sign in (1,-1)}
    if {(r["id"], r["sign"]) for r in checks} != expected or len(checks) != len(expected):
        raise ValueError("Rerun preflight for all route directions")
    failed = [r["id"] for r in checks if r["status"] != "clear" or not r["steps"]]
    if failed:
        raise ValueError("Blocked routes " + str(failed))
    return sum(r["steps"] for r in checks)


def audit(records, checks):
    model = Model()
    floors = {row["lot"] for row in data("floors")}
    if floors - lots.keys() != {"over-"+k for k in covers}:
        raise ValueError("Review overhead spans")
    shapes = {k:ring(b["at"]) for k,b in lots.items()}
    paths = {r["id"]:LineString(coords(r["at"])) for r in data("paths")}
    steps = route_results(checks, paths)
    areas = defaultdict(dict)
    for key, shape in shapes.items():
        reason = "floor record"
        if shape.intersects(RESTRICTED):
            reason = "excluded boundary"
        elif key not in floors:
            reason = model.existing.get(key) or "shell without floor record"
            if not (model.buildings[key].plates or key in model.existing):
                raise ValueError("Missing shell " + key)
        areas[lots[key]["area"]][key] = reason
    filled = sh.union_all(list(shapes.values()))
    # Enclosed gaps only. Retain courts and light wells for inspection.
    gaps = []
    for component in sh.get_parts(filled):
        for hole in component.interiors:
            gap = Polygon(hole).difference(filled)
            if gap.area >= 1 and not gap.intersects(RESTRICTED):
                gaps.append(dict(area=round(gap.area,2), xz=list(gap.representative_point().coords[0]),
                                 neighbours=sorted(k for k,shape in shapes.items() if shape.distance(gap)<.1),
                                 routes=[k for k,p in paths.items() if gap.intersects(p)]))
    for row in records.values():
        if "xz" not in row:
            continue
        shape = Polygon(row["xz"]) if len(row["xz"]) > 1 else Point(row["xz"][0])
        if not shape.is_valid or shape.intersects(RESTRICTED):
            raise ValueError(row["id"])
        distance, path = min((shape.distance(p), k) for k,p in paths.items())
        row["approach"] = dict(nearest=path, metres=round(distance,2), visibility="unchecked")
        if row["status"] == "reserve outline":
            if distance < .24 or shape.intersects(filled):
                raise ValueError("Reserve clashes with route or lot " + row["id"])
            row["areaM2"] = round(shape.area,2)
        if row["context"].startswith("lot/") and not shapes[row["context"][4:]].covers(shape):
            raise ValueError("Survey label off lot " + row["id"])
    streets = {}
    exceptions = {"kwong-ming":"retained game route", "tung-tsing":"outside playable area"}
    for street in read("streets")["streets"]:
        names = street["segments"]
        streets[street["id"]] = dict(routes=names, missing=sorted(set(names)-paths.keys()-exceptions.keys()),
                                     separate={n:exceptions[n] for n in names if n in exceptions},
                                     visual="pending", services="historical endpoints unknown")
    return dict(areas=areas, spans=sorted(covers), gaps=sorted(gaps,key=lambda g:-g["area"]),
                uncertain=sorted(uncertain), streets=streets, directions=len(checks), steps=steps,
                services=dict(Counter(r["kind"] for r in data("runs"))),
                meterBanks=len(data("meters")), drainSections=len(data("drains")),
                unmarkedTopics=[CITY+"topic-"+str(a) for a,b,marks,t in topics() if not marks])


def library(records, out):
    sys.path.insert(0, str(BOOK))
    import import_book as book
    from PIL import Image, ImageOps, ImageDraw
    query = lambda sql: book.service.query(sql)[0]["rows"]
    rows = query("""select l.id,l.metadata,a.path,a.hash from library l left join assets a on l.asset=a.id
                    where l.id like 'library/city-1993/%' or l.id like 'library/ho-1986/%' order by l.id""")
    found = {key:(json.loads(meta),path,digest) for key,meta,path,digest in rows}
    known = set(found) | {key for key, in query(f"select id from photos where id in ('{SHEET}','{PLAN}')")}
    missing = {s for r in records.values() for s in r["sources"] if s.startswith(("library/", "lane-", "astra-"))} - known
    if missing:
        raise ValueError(sorted(missing))
    queue = {}
    for key,(meta,path,digest) in found.items():
        if not path or not key.startswith(CITY):
            continue
        parent = key.rsplit("/",1)[0] if "/" in key[len(CITY):] else key
        info = found[parent][0]
        matches = [r["id"] for r in records.values() if info.get("topic") in r["sources"]]
        if parent in (CITY+"026-P0", CITY+"027-P0"):
            matches = []  # Towers on the spread do not identify a temple.
        queue[key] = dict(parent=parent,candidates=matches, title=meta.get("title"), markers=info.get("markers",[]),
                          status="inspect context" if matches else "unassigned")
    for name,(pages,plates) in PACKS.items():
        keys = [k for k in queue if found[k][0].get("page") in pages] + [HO+f"{p:03}" for p in plates]
        for page in pages:
            if not any(found[k][0].get("page")==page for k in keys if k.startswith(CITY)):
                raise ValueError(f"Missing page {page}")
        sheet = Image.new("RGB", (960, 208*((len(keys)+3)//4)), "white")
        draw = ImageDraw.Draw(sheet)
        for i,k in enumerate(keys):
            meta,path,digest = found[k]
            with Image.open(book.storage.locate(path,digest)) as im:
                thumb = ImageOps.contain(im.convert("RGB"), (232,178))
            x,y = i%4*240, i//4*208
            sheet.paste(thumb,(x,y))
            label = k.removeprefix("library/")
            if k in (CITY+"026-P0", CITY+"027-P0"):
                label += "  exclude tower"
            draw.text((x,y+181),label,fill="black")
        sheet.save(out/(name+".jpg"),quality=87)
    return queue


def publish(records):
    from import_book import publish as index
    rows = []
    for key,record in sorted(records.items()):
        text = " | ".join([record["name"], *record["aliases"], record["type"], record["context"],
                           record["status"], *record["parts"], record["check"], *record["sources"]])
        # Exclude derived traversal measurements from the immutable source index.
        meta = {k:v for k,v in record.items() if k not in ("approach","areaM2")}
        rows.append((PREFIX+key,text,None,None,meta))
    index(rows, None, PREFIX)


def report(out, records, summary, draft=False):
    body = ['<!doctype html><meta name="viewport" content="width=device-width"><meta charset="utf-8">',
            '<style>body{font:16px/1.5 system-ui;max-width:64rem;margin:auto;padding:1rem;overflow-wrap:anywhere}img{width:100%}</style>',
            '<h1>1989 place review</h1><h2>Current progress</h2>',
            '<p>Extract context and parts. Check location before placing. All views unscored.</p>']
    if (out/"review-status.json").is_file():
        body.append('<p><a href="review-status.json">Latest run</a> / '
                    '<a href="changes.json">Changes since the previous verified run</a></p>')
    if draft:
        body.append('<p>Draft. The stored assignments have not been checked.</p>')
    for key,title in [("extraction","Extraction checklist and sources"),
                      ("survey","Survey symbols and access checks"), ("surroundings","Outside streets and park"),
                      ("markers","Book map locations"),
                      ("views","Photo review"), ("frames","Repeated images"),
                      ("roofs","Rooftop evidence"), ("sources","Object source coverage")]:
        if (out/(key+".html")).is_file() and not (draft and key=="extraction"):
            body.append(f'<p><a href="{key}.html">{title}</a></p>')
    for name in PACKS:
        if (out/(name+".jpg")).exists():
            body.append(f'<h3>{name}</h3><a href="{name}.jpg"><img src="{name}.jpg" alt="{name} references"></a>')
    body.append(f'<h2>Pending</h2><p>Keep the {len(summary["gaps"])} enclosed spaces clear. '
                'Check approach and departure views in the game before placement.</p>')
    pins = summary["markers"]
    for key,r in records.items():
        links = [f'<a href="markers.html#{m["id"]}">{escape(m["name"])}</a>' for m in pins
                 if m["prior"]==key and (out/"markers.html").is_file()]
        body.append(f'<details><summary>{key} - {escape(r["name"])}</summary>{escape(r["check"])}<p>'
                    + escape(", ".join(r["sources"])) + '</p>' + " / ".join(links) + '</details>')
    body.append(f'<h2>Done</h2>40 markers indexed. {summary["directions"]} static route checks passed. '
                f'{summary["mesh"]["count"]["doors"]} doorways checked. '
                '<a href="handoff.json">Full inventory and open checks</a>')
    (out/"index.html").write_text("\n".join(body),encoding="utf8")
    (out/"handoff.json").write_text(json.dumps(dict(features=records,**summary),indent=2),encoding="ascii")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos",action="store_true")
    parser.add_argument("--publish",action="store_true")
    parser.add_argument("--find")
    args = parser.parse_args()
    records = catalog()
    from marker_review import markers
    pins = markers()
    if args.find:
        for key,r in records.items():
            links = [p for p in pins if p["prior"]==key]
            names = [key,r["name"],*r["aliases"],*(p["name"] for p in links),*(p["check"] for p in links)]
            if any(normalize(args.find) in normalize(s) for s in names):
                print(json.dumps(dict(r,readings=links)))
        return
    OUT.mkdir(exist_ok=True,parents=True)
    for script, output in [("preflight","routes"), ("mesh-check","mesh")]:
        subprocess.run(["node", str(Path(__file__).with_name(script+".mjs")), str(OUT/(output+".json"))],check=True)
    checks = json.loads((OUT/"routes.json").read_text())
    summary = audit(records,checks)
    summary["markers"] = pins
    summary["mesh"] = json.loads((OUT/"mesh.json").read_text())
    if args.photos or args.publish:
        queue = library(records, OUT)
        from view_review import classify
        summary["photoIntake"] = queue
        summary["views"] = {r["reviewOf"]:r for r in classify(queue)}
        print(len(queue),"book layers",Counter(v["placement"] for v in summary["views"].values()))
    report(OUT,records,summary)
    print(len(records),"features",len(summary["gaps"]),"gaps",summary["steps"],"steps")
    print(Counter(v for a in summary["areas"].values() for v in a.values()))
    if args.publish:
        publish(records)
        print("Indexed",len(records))


if __name__ == "__main__":
    main()

"""Read a saved city without the photos, checkout or scene service. Python 3.10+."""
import argparse
from hashlib import sha256
from html import escape
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ORIGINAL = ("covers","doors","ground","joints","paths","paving","settings","walls")
PLAN = ORIGINAL+("chart",)
FILES = PLAN+("fixtures",)
LAYERS = {
    "building": "Building footprints", "roof": "Observed roof edges", "street": "Named streets",
    "line": "Road edges and axes", "route": "Public paths", "overhead": "Covered passages",
    "walkway": "Stair approaches", "uncertain": "Unresolved trails", "stair": "Stair dots",
    "entrance": "Entrance arrows", "exit": "Exterior marks", "place": "Survey marks and provisional tap",
}


def encode(value):
    return (json.dumps(value,sort_keys=True,allow_nan=False,separators=(",",":"))+"\n").encode("ascii")


def drawing(data):
    """Static drawing. Only the resident frame is in view. Each stroke carries its ID."""
    width,height=data["sheet/resident"]["size"]
    rows = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
            f'width="{width*4}" height="{height*4}" role="img" aria-label="Resident plan, digitized geometry">',
            '<rect width="100%" height="100%" fill="#f5f0e1"/>',
            '<defs><marker id="arrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="4" '
            'markerHeight="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#b12525"/></marker></defs>']
    layers=dict(LAYERS)
    if any(r["layer"]=="fixture" for r in data.values()):
        layers["fixture"]="Individual fittings, estimated depths"
    for kind,title in layers.items():
        rows.append(f'<g id="{kind}" stroke-linejoin="round" stroke-linecap="round" fill="none">')
        rows.append("<title>"+title+"</title>")
        for key,r in sorted(data.items()):
            if r["layer"]!=kind:
                continue
            uv=r.get("uv")
            if kind=="roof" and not r["readings"] and not r.get("unresolved"):
                continue
            label = " / ".join(str(v) for v in [key,r.get("name"),r.get("status"),r.get("outline")] if v)
            rows.append(f'<g id="{escape(key)}"><title>{escape(label)}</title>')

            def line(pts,ink,weight,extra=""):
                seq=" ".join(f"{u},{v}" for u,v in pts)
                rows.append(f'<polyline points="{seq}" stroke="{ink}" stroke-width="{weight}" {extra}/>')

            def dot(p,ink,radius):
                rows.append(f'<circle cx="{p[0]}" cy="{p[1]}" r="{radius}" fill="{ink}"/>')

            if kind=="building":
                unclear = r["outline"] in ("obscured","cropped")
                line(uv+[uv[0]],"#754d28" if unclear else "#33403e",.65,
                     'fill="#e6cfa7" stroke-dasharray="2 1"' if unclear else 'fill="#d2d8cb"')
            elif kind=="roof":
                if r["readings"]:
                    line(r["readings"]["edgeUV"],"#057886",1.12,
                         "" if r["observed"] else 'stroke-dasharray="2 1.5"')
                # Earlier bundles predate the unresolved field and drew edges
                # only. Preserve their exact SVG when checking and restoring.
                features = r.get("additions") if "unresolved" in r else None
                for feature in features or []:
                    trace=feature["uv"]
                    line(trace+[trace[0]],"#116276",.55,'fill="#9ad6d1" fill-opacity=".36"')
                if r["readings"] and r["readings"].get("sections"):
                    for section in r["readings"]["sections"]:
                        ring=section["uv"]
                        line(ring+[ring[0]],"#057886",.65,
                             'stroke-dasharray="1 2"' if section["joint"] else "")
                if r.get("unresolved"):
                    trace=data["building/"+r["key"]]["uv"]
                    rows.append('<g><title>'+escape(" / ".join(a["note"] for a in r["unresolved"]))+"</title>")
                    line(trace+[trace[0]],"#ac4866",.78,'stroke-dasharray="1 2"')
                    for item in r["unresolved"]:
                        points=item.get("uv")
                        if points and item.get("type") in ("earlier step","possible raised cover"):
                            outline=points+[points[0]] if len(points)>2 else points
                            line(outline,"#ac4866",1.08,'stroke-dasharray="2 1"')
                    rows.append("</g>")
            elif kind=="line":
                line(uv,"#776d5c",.52)
            elif kind=="street":
                for segment in uv:
                    line(segment,"#e6cc72",2.6,'stroke-opacity=".7"')
            elif kind=="overhead":
                line(uv+[uv[0]],"#bc8625",.6,'fill="#fecc57" fill-opacity=".4"')
            elif kind=="route":
                line(uv,"#287455",.69)
            elif kind=="walkway":
                line(uv,"#78492b",.96,'stroke-dasharray="2 1"')
            elif kind=="uncertain":
                line(uv,"#a04398",1.15,'stroke-dasharray="1 1.6"')
            elif kind=="stair":
                dot(uv,"#151619",1.54)
            elif kind=="entrance":
                if r["wall"]:
                    line([uv,r["wall"]],"#6a68bc",.45)
                    dot(r["wall"],"#265a88",.84)
                line([uv,r["tip"]],"#b12525",.82,'marker-end="url(#arrow)"')
                if not r["wall"]:
                    dot(uv,"#b12525",1)
            elif kind=="exit":
                line(uv,"#3360b8",1.16)
                dot(uv[-1],"#3360b8",1.6)
            elif kind=="fixture":
                line(uv,"#5e3c73",.53)
                dot(uv[0],"#5e3c73",.45)
            elif kind=="place":
                outline = r.get("outlineUV")
                if outline:
                    line(outline+[outline[0]],"#993344",.8,'fill="#efc7be"')
                else:
                    dot(uv,"#f8f4e9",2.4)
                    dot(uv,"#1975a7" if key=="place/standpipe" else "#993344",1.8)
            rows.append("</g>")
        rows.append("</g>")
    return "\n".join(rows+["</svg>",""]).encode("ascii","xmlcharrefreplace")


def save_bundle(path,scene,data,live):
    content = {"register.json":encode(data),"resident.svg":drawing(data),
               "replay.py":Path(__file__).read_text(encoding="ascii").encode("ascii")}
    for name in FILES:
        # Match the live compiler's LF output, including the last newline.
        key=name+".json"
        content["city/data/"+key]=(live/key).read_text(encoding="ascii").encode("ascii")
    content["manifest.json"]=encode(dict(scene=scene,version=5,count=len(data),
        files={k:sha256(v).hexdigest() for k,v in content.items()}))
    with ZipFile(path,"x") as target:
        for k,v in sorted(content.items()):
            target.writestr(ZipInfo(k),v,compress_type=ZIP_DEFLATED)


def unpack(path):
    """Never execute bundle contents or use their paths as output filenames."""
    with ZipFile(path) as source:
        manifest=json.loads(source.read("manifest.json"))
        if manifest["version"] not in (2,3,4,5):
            raise ValueError("Unsupported map version")
        def read(key):
            value=source.read(key)
            if sha256(value).hexdigest()!=manifest["files"][key]:
                raise ValueError("File changed: "+key)
            return value
        data=json.loads(read("register.json"))
        if len(data)!=manifest["count"] or any(k!=v["id"] for k,v in data.items()):
            raise ValueError("Map records are incomplete")
        names=ORIGINAL if manifest["version"]==2 else PLAN if manifest["version"]<5 else FILES
        live={name+".json":read("city/data/"+name+".json") for name in names}
        if drawing(data)!=read("resident.svg"):
            raise ValueError("The saved drawing does not match the records")
        return data,live


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle",type=Path)
    parser.add_argument("--lookup",help="Example: building/tai-chang-8")
    parser.add_argument("--restore",type=Path,help="New folder for the redrawn SVG and the game data")
    args=parser.parse_args()
    data,live=unpack(args.bundle)
    if args.restore:
        args.restore.mkdir(parents=True,exist_ok=False)
        (args.restore/"resident.svg").write_bytes(drawing(data))
        (args.restore/"register.json").write_bytes(encode(data))
        folder=args.restore/"city"/"data"
        folder.mkdir(parents=True)
        for name,value in live.items():
            (folder/name).write_bytes(value)
    if args.lookup:
        print(json.dumps(data[args.lookup],indent=2))
    else:
        print(len(data),"records and",len(live),"game files verified")

"""Check the returned bytes, then save content-addressed assets with a proposal."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re

from PIL import Image

from d1 import statement
import service
from inventory import SCENE


def inspect(path,row,channel):
    if path.is_symlink() or not path.is_file() or sha256(path.read_bytes()).hexdigest()!=row["hash"]:
        raise ValueError("Provide a local image matching the submitted hash")
    check_pixels(path,row,channel)


def check_pixels(source,row,channel):
    with Image.open(source) as im:
        if im.format!="PNG" or getattr(im,"is_animated",False):
            raise ValueError("Return a single PNG for each image")
        if list(im.size)!=row["size"]:
            raise ValueError("Image dimensions do not match the proposal")
        if channel in ("normal","albedo","study") and im.mode not in ("RGB","RGBA"):
            raise ValueError("Provide the full RGB channels")
        if channel not in ("normal","albedo","study") and im.mode not in ("L","I;16","I"):
            raise ValueError("Use a single-channel linear map")
        if row.get("space")=="linear" and ("srgb" in im.info or im.info.get("gamma",1)!=1):
            raise ValueError("Remove the colour transfer function from linear data")
        im.load()
        if channel=="normal" and im.getextrema()[2][1]<128:
            raise ValueError("Review the tangent-space normal direction")


def confirm(db,p,output,files):
    """The content store is shared. Asset names and acceptance belong to this map only."""
    parts = [("study",r) for r in output["images"]] if "images" in output else list(output["channels"].items())
    records,seen,lines = [],set(),[]
    if not parts:
        raise ValueError("No image records")
    source = p["work"].get("studies",{}).get("evidence",[])
    original = {r["hash"] for r in source}
    problem = p["work"].get("material",{})
    for name,row in parts:
        digest = row["hash"]
        if not re.fullmatch("[0-9a-f]{64}",digest) or digest in seen|original:
            raise ValueError("Use distinct new outputs for each assignment")
        if row["asset"] in (problem.get("baseline"),problem.get("guide"),problem.get("mask")):
            raise ValueError("Keep the baseline and guide assets intact")
        if row["asset"]!=SCENE+"/image/"+digest:
            raise ValueError("Use the map-specific asset ID and content hash")
        seen.add(digest)
        if files is None:
            saved = db.rows("select hash from assets where id=? and status='ready'",row["asset"])
            if saved!=[dict(hash=digest)]:
                raise ValueError("Submit the original image files for registration")
            if db.local is None:
                check_pixels(BytesIO(service.download(digest)),row,name)
            continue
        path = Path(files)/str(digest+".png")
        inspect(path,row,name)
        records.append((row,path))
    for row,path in records:
        if db.local is None:
            service.upload(path,row["hash"])
            service.download(row["hash"])
        lines.append(statement("""insert into assets(id,path,hash,status) values(?,?,?,'ready')
                                  on conflict(id) do update set status='ready'
                                  where assets.hash=excluded.hash and assets.path=excluded.path""",
                               (row["asset"],row["asset"]+".png",row["hash"])))
        lines.append("insert into area_guard values(changes())")
    return lines

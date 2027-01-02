"""Retain tile evidence with stable IDs and offer small review batches from a verified source."""
import argparse
from collections import defaultdict
import gzip
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path[:0] = [str(ROOT/"tools/workflow"),str(HERE.parent),str(HERE.parent/"areas")]

from areas import stages,store,tiles,tile_reviews
from d1 import statement
from inventory import SCENE, PROJECT_ID
import service

OUT = ROOT/".local/places/photo-index"
PHOTOS = ROOT/"project/public/references"
BACKUP = Path("D:/dev/vast-backup/fable")
SCHEMA = """
create table if not exists area_photo_index(
 scene text not null references scenes, photo text not null, original text not null, records text not null,
 parents text not null, tiles integer not null, candidates integer not null, batches integer not null,
 possible_twins integer not null, check_boxes integer not null,
 primary key(scene,photo,records));
create table if not exists area_photo_editions(
 scene text not null, photo text not null, records text not null, primary key(scene,photo),
 foreign key(scene,photo,records) references area_photo_index);
create view if not exists area_photo_current as
 select i.* from area_photo_index i join area_photo_editions using(scene,photo,records);
"""


def originals(path):
    groups = defaultdict(list)
    for f in sorted(path.glob("*/latest/out/cutouts/*/grid.json")):
        if "fable-zone" in f.as_posix():
            continue
        text = f.read_text("utf8")
        if "fable-zone" in text:
            continue
        name = json.loads(text)["photo"]
        photo = (PHOTOS/name).resolve()
        if photo.parent!=PHOTOS.resolve() or photo.stem!=f.parent.name:
            raise ValueError("Check the source image for "+f.parent.name)
        groups[name].append(f.parent)
    if not groups:
        raise ValueError("Select the directory with saved tile inventories")
    return groups


def summary(item,path):
    return dict(photo=item["grid"]["photo"],original=item["original"],records=tiles.fingerprint(path),
        tiles=len(item["tiles"]),candidates=len(item["rows"]),batches=len(item["batches"]),
        possible_twins=sum(map(len,item["overlaps"].values()))//2,
        check_boxes=sum(r["checkBox"] for r in item["rows"].values()))


def make(path,out):
    out.mkdir(exist_ok=True,parents=True)
    records = {}
    for name,folders in sorted(originals(path).items()):
        item = tiles.build(folders,PHOTOS/name)
        zipped = gzip.compress(stages.encode(item).encode("ascii"),compresslevel=5,mtime=0)
        filename = out/(name+".json.gz")
        filename.write_bytes(zipped)
        records[Path(name).stem] = summary(item,filename)
    (out/"manifest.json").write_text(stages.encode(records)+"\n",encoding="ascii")
    return records


def catalog(hashes):
    """Match by image bytes. A photo and a catalog entry can share the same asset."""
    keys = ",".join("?" for _ in hashes)
    sql = f"""with originals as (select id,hash from assets where hash in ({keys})
                 and lower(path) not like '%fable%'),
                 evidence as (
                 select a.hash,l.id,'library' kind,l.metadata info from originals a join library l on l.asset=a.id
                 union all
                 select a.hash,p.id,'photo',p.source from originals a join photos p on p.asset=a.id)
               select distinct e.hash,e.id,e.kind,s.name,e.info from evidence e
               left join reference_sets s on s.id=e.id order by 1,2,3"""
    return service.query(statement(sql,hashes))[0]["rows"]


def parents(records):
    hashes = [r["original"] for r in records.values()]
    result = defaultdict(list)
    for h,key,kind,role,_ in catalog(hashes):
        result[h].append(dict(id=key,kind=kind,role=role or "unclassified"))
    if set(hashes)!=set(result):
        raise ValueError("Register the missing original images before importing inventories")
    return result


def source(db,photo):
    """Resolve private credits and provenance for a reviewer. Workers receive only IDs."""
    rows = db.rows("select original from area_photo_current where scene=? and photo=?",SCENE,photo)
    if len(rows)!=1:
        raise ValueError("Choose a registered photo")
    result = []
    for h,key,kind,role,info in catalog([rows[0]["original"]]):
        item = dict(id=key,kind=kind,role=role or "unclassified",hash=h)
        if kind=="photo":
            item["source"] = info or None
        else:
            metadata = json.loads(info or "{}")
            item.update({k:metadata.get(k) for k in ("url","urlBasis","credit")})
        result.append(item)
    return result


def publish(db,out,records):
    if db.map_name!=SCENE or db.rows("select id,project from scenes")!=[dict(id=SCENE,project=PROJECT_ID)]:
        raise ValueError("Check the persistent map")
    sources = parents(records)
    lines = [SCHEMA,tile_reviews.SCHEMA,"create temp table photo_guard(valid integer not null check(valid=1))"]
    for name,r in records.items():
        path = local(out,r)
        item = json.loads(gzip.decompress(path.read_bytes()))
        if summary(item,path)!=r or name!=Path(r["photo"]).stem or tiles.fingerprint(PHOTOS/r["photo"])!=r["original"]:
            raise ValueError("Rebuild the inventory against the current originals")
        service.upload(path,r["records"])
        service.download(r["records"])
        asset = SCENE+"/inventory/"+r["records"]
        lines.append(statement("""insert into assets(id,path,hash,status) values(?,?,?,'ready')
                         on conflict(id) do update set status='ready'
                         where assets.hash=excluded.hash and assets.path=excluded.path""",
                         (asset,asset+".json.gz",r["records"])))
        lines.append("insert into photo_guard values(changes())")
        fields = (SCENE,r["photo"],r["original"],r["records"],stages.encode(sources[r["original"]]),
                  r["tiles"],r["candidates"],r["batches"],r["possible_twins"],r["check_boxes"])
        lines += [statement("""insert into area_photo_index values(?,?,?,?,?,?,?,?,?,?)
                           on conflict(scene,photo,records) do update set parents=excluded.parents
                           where area_photo_index.original=excluded.original""",fields),
                  "insert into photo_guard values(changes())",
                  statement("""insert into area_photo_editions values(?,?,?)
                            on conflict(scene,photo) do update set records=excluded.records""",
                            (SCENE,r["photo"],r["records"]))]
    db.script(";\n".join(lines+["drop table photo_guard"]))
    check = db.rows("select * from area_photo_current where scene=?",SCENE)
    live = {r["photo"]:r for r in check}
    for row in records.values():
        saved = live[row["photo"]]
        if any(saved[k]!=v for k,v in row.items()) or json.loads(saved["parents"])!=sources[row["original"]]:
            raise ValueError("Source inventory mismatch")
    return len(check)


def local(out,row):
    path = (out/(row["photo"]+".json.gz")).resolve()
    if path.parent!=out.resolve() or tiles.fingerprint(path)!=row["records"]:
        raise ValueError("Inventory changed. Rebuild it from the original tiles")
    return path


def fetch(db,name,number,out=OUT):
    rows = db.rows("select * from area_photo_current where scene=? and photo=?",SCENE,name)
    if len(rows)!=1:
        raise ValueError("Choose a registered photo including its file extension")
    r = rows[0]
    try:
        raw = local(out,r).read_bytes()
    except FileNotFoundError:
        raw = service.download(r["records"])
    item = json.loads(gzip.decompress(raw))
    if r["original"]!=item["original"]:
        raise ValueError("Source image changed")
    packet = dict(tiles.packet(item,number),records=r["records"],parents=json.loads(r["parents"]))
    return tile_reviews.annotate(db,SCENE,packet)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    group = p.add_subparsers(dest="action",required=True)
    build = group.add_parser("build",help="Check local files and retain every proposal")
    build.add_argument("--backup",type=Path,default=BACKUP)
    group.add_parser("publish",help="Validate catalog IDs and store private inventories on the persistent map")
    group.add_parser("list",help="List registered source inventories and independent review counts")
    group.add_parser("source",help="Read the catalog credits, links and how each link was found").add_argument("photo")
    packet = group.add_parser("packet",help="Read up to 50 candidates from a registered source")
    packet.add_argument("photo")
    packet.add_argument("number",type=int)
    review = group.add_parser("review",help="Check a partial or full batch against the indexed edition")
    review.add_argument("file",type=Path)
    review.add_argument("--apply",action="store_true")
    args = p.parse_args()
    db = store.Database(map_name=SCENE)
    if args.action=="packet":
        return fetch(db,args.photo,args.number)
    if args.action=="source":
        return source(db,args.photo)
    if args.action=="list":
        return tile_reviews.progress(db,SCENE)
    if args.action=="review":
        report = json.loads(args.file.read_text("utf8"))
        current = fetch(db,report["photo"],report["batch"])
        return tile_reviews.record(db,SCENE,current,report,args.apply)
    if args.action=="build":
        records = make(args.backup,OUT)
    else:
        records = json.loads((OUT/"manifest.json").read_text("ascii"))
        publish(db,OUT,records)
    return dict(photos=len(records),**{k:sum(r[k] for r in records.values()) for k in
                ("tiles","candidates","batches","possible_twins","check_boxes")})


if __name__=="__main__":
    try:
        print(stages.encode(main()))
    except (ValueError,FileNotFoundError) as exc:
        raise SystemExit(str(exc)) from None

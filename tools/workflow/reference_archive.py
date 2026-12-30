"""Private, read-only index of original pictures, cutouts and diagnostic captures."""
import json
import re
from pathlib import PureWindowsPath

import picture_text
from object_records import read

# Keep the record ID for every alias. Identical bytes are shown once per use.
QUERIES = {
    "source": """select p.id,p.scene,p.description,p.source,p.historical_date as year,p.purpose,p.asset
                 from photos p""",
    "library": """select l.id,null as scene,l.description,null as source,
                   case when json_valid(l.metadata) then json_extract(l.metadata,'$.year') end as year,
                   case when json_valid(l.metadata) then json_extract(l.metadata,'$.view') end as purpose,
                   l.asset from library l where l.asset is not null""",
    "cutout": """select c.id,p.scene,c.description,c.photo as source,p.historical_date as year,
                  'Cutout' as purpose,c.asset from cutouts c join photos p on c.photo=p.id""",
}


def category(kind, row, path):
    if kind == "cutout":
        return "cutout"
    if row["id"].startswith("library/object-review/"):
        return "review"
    if row["id"].startswith("astra-") and (row["purpose"] or "").lower().startswith(
        ("live ", "original scene", "ground registration", "source overlay", "resident plan overlay", "layout ")
    ):
        return "review"
    if path.suffix.lower() in {".tif",".tiff"}:
        return "survey"
    if row["id"].startswith("library/city-1993/"):
        return "book"
    if row["id"].startswith("library/yt/"):
        return "film"
    return kind


def credit(value):
    if not value:
        return None
    if re.search(r"(?:(?<![A-Za-z])[A-Za-z]:[\\/]|^/|^@/|^\\\\|^file:)",value,re.IGNORECASE):
        return None
    if value.startswith(("http://","https://")):
        return value.split("?")[0].split("#")[0]
    return value


def browse(db, kind):
    if kind not in QUERIES:
        raise ValueError("Choose a collection")
    query = """select r.*,a.path,a.hash,a.status,t.caption as scan,h.caption as notes,
       (select caption from image_descriptions where digest=a.hash and model='agent'
        order by created desc limit 1) as caption
      from (""" + QUERIES[kind] + """) r join assets a on a.id=r.asset
      left join image_descriptions t on t.digest=a.hash and t.model=? and t.version=?
      left join image_descriptions h on h.digest=a.hash and h.model=? and h.version=?
      where lower(a.path) not like '%fable-zone%' and lower(r.id) not like '%fable-zone%'
      order by r.id"""
    records = read(db,query,picture_text.MODEL,picture_text.VERSION,*picture_text.NOTES)
    results = []
    for row in records:
        path = PureWindowsPath(row.pop("path"))
        if path.suffix.lower() not in picture_text.FORMATS:
            continue
        scan = json.loads(row.pop("scan") or "null")
        notes = json.loads(row.pop("notes") or "[]")
        row["type"] = category(kind, row, path)
        row["source"] = credit(row["source"])
        row["size"] = scan["size"] if scan else None
        row["format"] = path.suffix[1:].lower()
        row["letters"] = picture_text.reading_text(scan,notes)
        row["ready"] = row.pop("status") == "ready" and bool(row["hash"])
        if not row["ready"]:
            row["hash"] = None
        results.append(row)
    return results

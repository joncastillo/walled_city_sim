"""Store a private, deduplicated reference index. Never import a photograph."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from contextlib import closing
from datetime import date
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/workflow"))
import storage
import service

PREFIX = "research/gregforaday/"
POST = re.compile(r"https://www\.instagram\.com/(?:gregforaday/)?(p|reel)/([\w-]+)/", re.ASCII)
TOPICS = {"Home", "Street", "Shop", "Work", "Roof", "Aviation", "Lighting"}


def check(ok, detail):
    if not ok:
        raise ValueError(detail)


def source(url):
    parts = POST.fullmatch(url)
    check(parts, "Use a public Instagram post URL without tracking parameters")
    kind, code = parts.groups()
    return code, f"https://www.instagram.com/{kind}/{code}/"


def encode(data):
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def build(scan, reviews, capture_day):
    check(scan["account"] == "gregforaday", "Expected the Greg Girard profile")
    count = scan["checked"]
    check(type(count) is int and count >= len(scan["matches"]), "Invalid number of captions")
    posts = {}
    for hit in scan["matches"]:
        code, link = source(hit["source"])
        check(code not in posts, "Duplicate post")
        check(hit["kind"] in ("city", "district", "book"), "Unknown classification")
        post = {"source": link, "match": hit["kind"], "shared": hit.get("shared") is True}
        if hit.get("posted"):
            post["posted"] = date.fromisoformat(hit["posted"]).isoformat()
        total = hit.get("numbered") or 0
        check(type(total) is int and 0 <= total <= 99, "Invalid numbered list")
        frames = {str(i): {} for i in range(1, total + 1)}
        for slide in hit["slides"]:
            n = slide["number"]
            check(type(n) is int and str(n) in frames, "Unknown slide")
            check(slide["kind"] in ("city", "district"), "Unknown match")
            check(slide["link"] == f"{link}?img_index={n}", "Slide does not belong to this source")
            check("match" not in frames[str(n)], "Duplicate slide")
            frames[str(n)]["match"] = slide["kind"]
        for note in hit.get("notes", []):
            n = note["number"]
            check(type(n) is int and str(n) in frames, "Unnumbered note")
            check(set(note["tags"]) <= TOPICS, "Unexpected subject")
            check(all(type(y) is int and 1900 <= y < 2030 for y in note["years"]), "Invalid year")
            frames[str(n)].update(topics=sorted(set(note["tags"])), years_mentioned=sorted(set(note["years"])))
        post["frames"] = frames
        posts[code] = post

    # The only free text retained is a reviewer's original observation.
    for entry in reviews:
        code, link = source(entry["post"])
        number, year, text = entry["number"], entry["year"], entry["observation"]
        check(type(number) is int and 1 <= number <= 99, "Invalid review slide")
        check(type(year) is int and 1987 <= year <= 1992, "Outside the project's reference period")
        check(isinstance(text, str) and 0 < len(text.strip()) <= 1000, "Missing or excessive note")
        check(entry.get("visually_checked") is True, "Caption-only lead cannot be marked verified")
        check(code in posts and posts[code]["source"] == link and not posts[code]["shared"], "Check byline")
        frames = posts[code]["frames"]
        check(not frames or str(number) in frames, "Slide outside caption list")
        frame = frames.setdefault(str(number), {})
        check("observation" not in frame, "Duplicate review")
        frame.update(observation=text.strip(), capture_year=year)

    unread = {}
    for u in scan.get("unread", []):
        code, link = source(u)
        check(code not in posts, "Post cannot be both matched and unread")
        unread[code] = link
    return dict(profile="gregforaday", captured=date.fromisoformat(capture_day).isoformat(),
                checked=count, posts=posts, unread=sorted(unread.values()),
                purpose="Private research links. Only frames with observations were checked visually.",
                rights="No image files or reuse permission supplied.")


def existing_photos(db, result):
    linked = {}
    for key, raw, status, digest in db.execute(
        """select l.id,l.metadata,a.status,a.hash from library l left join assets a on a.id=l.asset
           where l.metadata like '%instagram.com/%'"""
    ):
        try:
            item = json.loads(raw)
            url = item.get("source", "")
            parts = POST.fullmatch(url.split("?")[0])
            if not parts or parts[2] not in result["posts"]:
                continue
            slide = int(item.get("slide") or url.partition("?img_index=")[2])
        except (ValueError, TypeError, AttributeError):
            continue
        check(status == "ready" and digest, "Existing reference needs review")
        frame = result["posts"][parts[2]]["frames"].setdefault(str(slide), {})
        check("library" not in frame or frame["library"] == key, "Conflicting library IDs")
        frame["library"] = key
        linked[key] = digest
    return linked


def store(db, result):
    linked = existing_photos(db, result)
    data = encode(result).encode("ascii")
    digest = hashlib.sha256(data).hexdigest()
    name = result["captured"] + "-" + digest[:16] + ".json"
    path = storage.HOME / "references" / "gregforaday" / name
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        with path.open("xb") as f:
            f.write(data)
    check(path.read_bytes() == data, "Conflicting local archive")
    key = PREFIX + name
    prior = db.execute("select data from archive where source=?", (key,)).fetchone()
    saved = db.execute("select id from assets where hash=? and status='ready'", (digest,)).fetchone()
    aid = saved[0] if saved else storage.asset(db, path)
    observations = {}
    for post in result["posts"].values():
        for n, frame in post["frames"].items():
            if "observation" in frame:
                observations[post["source"] + "?img_index=" + n] = {
                    "year": frame["capture_year"], "note": frame["observation"], "credit": "Greg Girard"}
    record = encode(dict(asset=aid, sha256=digest, checked=result["checked"], matches=len(result["posts"]),
                         purpose=result["purpose"], rights=result["rights"], existing=linked, reviewed=observations))
    if prior:
        check(prior[0] == record, "Conflicting archive entry")
    else:
        db.execute("insert into archive(source,data) values(?,?)", (key, record))
    return key, record, data


def verify(db, key, record, data, download):
    row = db.execute("""select r.data,a.hash,a.status from archive r join assets a
                        on a.id=json_extract(r.data,'$.asset') where r.source=?""", (key,)).fetchone()
    check(row and row[0] == record and row[2] == "ready", "Archive was not saved intact")
    check(row[1] == hashlib.sha256(data).hexdigest() and download(row[1]) == data, "Index bytes differ")
    for library, digest in json.loads(record)["existing"].items():
        check(db.execute("""select 1 from library l join assets a on l.asset=a.id
                         where l.id=? and a.status='ready' and a.hash=?""", (library, digest)).fetchone(),
              "Linked photo changed")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("scan", type=Path)
    p.add_argument("--reviews", type=Path)
    p.add_argument("--date", default=date.today().isoformat())
    p.add_argument("--save", action="store_true")
    args = p.parse_args()
    reviews = json.loads(args.reviews.read_bytes()) if args.reviews else []
    result = build(json.loads(args.scan.read_bytes()), reviews, args.date)
    print(result["checked"], "captions,", len(result["posts"]), "matches,", len(reviews), "observations")
    if not args.save:
        print("Preview only. No database access.")
        return
    with closing(storage.connect()) as db, db:
        key, record, data = store(db, result)
    with closing(storage.connect()) as db:
        verify(db, key, record, data, service.download)
    print("Verified", key, "with", len(json.loads(record)["existing"]), "existing library links")


if __name__ == "__main__":
    main()

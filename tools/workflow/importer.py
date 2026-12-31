"""Import once. Never overwrite later decisions with a historical manifest."""

import json
import re
from storage import MAIN, PROJECT, asset


def scene(db, name, project="walled_city_sim"):
    db.execute("insert or ignore into projects values(?)", (project,))
    db.execute("insert or ignore into scenes values(?,?)", (name, project))


def load(db):
    def read(path):
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        db.execute(
            "insert or ignore into archive values(?,?)",
            (str(path.relative_to(PROJECT if path.is_relative_to(PROJECT) else MAIN)), json.dumps(data)),
        )
        return data

    progress = PROJECT / "progress"
    for row in read(progress / "archive.json"):
        path = PROJECT / "public/references" / row.get("file", row["id"] + ".jpg")
        db.execute(
            "insert or ignore into library values(?,?,?,?)",
            (
                "library/" + row["id"],
                row["title"] + " " + row.get("note", ""),
                asset(db, path),
                json.dumps(row),
            ),
        )
    for folder in ["docs/research/photos", "public/references"]:
        for path in sorted((PROJECT / folder).glob("*")):
            if path.suffix.lower() in (".jpg", ".png", ".webp", ".jpeg"):
                aid = asset(db, path)
                if not db.execute(
                    "select 1 from library where asset=?", (aid,)
                ).fetchone():
                    db.execute(
                        "insert into library values(?,?,?,null)",
                        ("library/" + aid, path.stem, aid),
                    )
    for path in sorted((MAIN / ".local/reviews").glob("*/studies-*.json")) + sorted(
        (progress / "data/studies").glob("*.json")
    ):
        name = (
            path.parent.name
            if ".local" in path.parts
            else path.stem.removeprefix("studies-")
            if path.stem != "studies"
            else "north-block"
        )
        scene(db, name)
        checks = path.parent / "independent-scores.json"
        grades = (
            {r["key"]: r["independent_score"] for r in read(checks)}
            if checks.exists()
            else {}
        )
        for row in read(path):
            key = name + "/" + (row.get("id") or row["key"])
            if db.execute("select 1 from cutouts where id=?", (key,)).fetchone():
                continue

            def link(field):
                url = row.get(field)
                if not url:
                    return None
                relative = url.lstrip("/").replace(
                    "docs/research/photos/", "docs/research/photos/"
                )
                return asset(
                    db,
                    PROJECT
                    / ("public" if relative.startswith("references/") else "")
                    / relative,
                )

            photo = link("photo")
            pid = name + "/photo/" + photo
            db.execute(
                """insert or ignore into photos(id,scene,asset,origin,purpose,description,source)
    values(?,?,?,'research','legacy scene study',?,?)""",
                (
                    pid,
                    name,
                    photo,
                    row.get("photoName") or row["photo"],
                    row.get("source"),
                ),
            )
            status = "stalled" if row.get("state") == "stalled" else "open"
            sample = link("sample")
            db.execute(
                "insert into cutouts(id,photo,asset,description,box,status,sample,tries,dry,best,legacy) values(?,?,?,?,?,?,?,?,?,?,?)",
                (
                    key,
                    pid,
                    link("cutout"),
                    row["object"],
                    json.dumps(row.get("box")),
                    status,
                    sample,
                    0,
                    0,
                    None,
                    json.dumps(row),
                ),
            )
            obj = name + "/object/" + (row.get("component") or key.split("/", 1)[1])
            db.execute(
                "insert or ignore into objects(id,scene,description,component,render) values(?,?,?,?,?)",
                (obj, name, row["object"], row.get("component"), sample),
            )
            db.execute("insert into object_references values(?,?,?)", (obj, pid, key))
            db.execute(
                "insert into scores(id,cutout,object,score,render,detail) values(?,?,?,?,?,?)",
                (key, key, obj, row.get("score"), sample, row.get("comment")),
            )
            grade = grades.get(row.get("key") or row.get("id"), row.get("checked"))
            if grade is not None and not row.get("stale"):
                db.execute(
                    "update cutouts set tries=1,best=?,checked=? where id=?",
                    (grade, grade, key),
                )
            if grade is not None:
                db.execute(
                    "insert into reviews(id,scene,object,workflow,status,detail) values(?,?,?,'refine',?,?)",
                    (
                        key,
                        name,
                        obj,
                        "stale" if row.get("stale") else "graded",
                        str(grade),
                    ),
                )
    for file in ["scores", "scoring", "reviews", "material-results"]:
        data = read(progress / (file + ".json"))
        if file in ("scores", "scoring"):
            for key, row in data.items():
                for i, item in enumerate(row.get("generations", [row])):
                    db.execute(
                        "insert or ignore into scores(id,score,detail) values(?,?,?)",
                        (f"{file}/{key}/{i}", item.get("score"), json.dumps(item)),
                    )

    def task(name, key, label, word):
        # Old lists used their own words. Keep an unusual one as a note.
        same = {"queued": "open", "done": "done", "blocked": "blocked", "superseded": "superseded", "open": "open"}
        status = same.get(word.lower(), "open" if word == "Working" else "review")
        note = None if word.lower() in same else "Old status: " + word
        db.execute(
            "insert or ignore into tasks(id,scene,workflow,description,status,blocker) values(?,?,'legacy',?,?,?)",
            (name + "/ledger/" + key, name, label, status, note),
        )

    for path in sorted((progress / "editions").glob("*/checklist.json")):
        scene(db, path.parent.name)
        for row in reversed(read(path)):
            task(path.parent.name, row["key"], row["name"], row["state"])
    for file in ("done", "pending", "history"):
        path = PROJECT / "docs/textures" / (file + ".md")
        for line in reversed(path.read_text().splitlines()):
            parts = [v.strip() for v in line.split("|")]
            if len(parts) < 6:
                continue
            date, key, label, status = (
                (parts[1], parts[2], parts[3], parts[6])
                if file == "pending" and len(parts) == 8
                else (
                    parts[4],
                    parts[1],
                    parts[2],
                    "Verified" if file == "done" else "Recheck",
                )
            )
            if re.fullmatch(r"\d{4}-\d\d-\d\d", date):
                task("north-block", key, label, status)
    return {
        t: db.execute("select count(*) from " + t).fetchone()[0]
        for t in "library photos cutouts scores reviews tasks".split()
    }

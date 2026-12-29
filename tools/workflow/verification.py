"""Private setup history and the evidence required to close a run."""

import json
import vectors
from jobs import config, one, rows

CHECKS = {
    "setup": "agreement",
    "research": "sources index gaps",
    "layout": "scale elevation fit access",
    "cutouts": "passes walkability",
    "refine": "comparisons scene_color",
    "characters": "likeness rig review",
    "motion": "contacts transitions",
    "audio": "playback subtitles interruption",
    "lighting": "exposure shadows performance",
    "optimize": "comparison visuals controls",
    "playtest": "navigation interactions integration desktop mobile",
    "feedback": "reports evidence results",
}


def brief(db, scene, mode="current"):
    if mode not in ("current", "history"):
        raise ValueError("Use current or history")
    history = rows(
        db,
        """select a.* from setup_answers a join runs r on r.id=a.run
        where r.scene=? order by a.id""",
        (scene,),
    )
    current = {}
    for entry in history:
        entry["answer"] = json.loads(entry["answer"])
        current[entry["topic"]] = entry
    return history if mode == "history" else current


SCENE_FIELDS = ("location", "year", "accuracy", "elements")


def validate_field(topic, value):
    def text(v):
        return isinstance(v, str) and bool(v.strip())

    if topic == "location" and not text(value):
        raise ValueError("Supply the scene location")
    if topic == "year" and type(value) is not int and not text(value):
        raise ValueError("Supply a year or named period")
    if topic == "accuracy" and value not in ("historical", "fictional", "mixed"):
        raise ValueError("Choose historical, fictional or mixed")
    if topic == "elements":
        if not isinstance(value, list) or not all(
            isinstance(item, dict)
            and text(item.get("name"))
            and item.get("basis") in ("historical", "fictional")
            and ("workflow" not in item or item["workflow"] in tuple(CHECKS)[1:])
            and ("id" not in item or text(item["id"]))
            for item in value
        ):
            raise ValueError(
                "Give each element a name and historical or fictional basis"
            )


def scene_fields(db, scene):
    current = brief(db, scene)
    return {
        key: current[key]["answer"]
        for key in SCENE_FIELDS
        if key in current and current[key]["kind"] != "open"
    }


def answer(db, run, kind, data):
    one(
        db,
        "select id from runs where id=? and workflow='setup' and reason is null",
        (run,),
    )
    if (
        kind not in ("user", "delegated", "open")
        or not isinstance(data, dict)
        or not data
    ):
        raise ValueError("Supply user, delegated or open and a JSON object")
    for topic, value in data.items():
        if (
            not topic.strip()
            or value is None
            or isinstance(value, str)
            and not value.strip()
        ):
            raise ValueError("Supply a topic and answer")
        if kind != "open":
            validate_field(topic, value)
        db.execute(
            "insert into setup_answers(run,topic,kind,answer) values(?,?,?,?)",
            (run, topic, kind, json.dumps(value, allow_nan=False)),
        )
    db.execute("delete from verification where run=?", (run,))
    return list(data)


def required_fields(db, run, w):
    from jobs import snapshot

    fields = CHECKS[w].split()
    if w == "refine" and snapshot(db, run).get("strict_reviews"):
        fields += ["navigation", "interactions", "lighting"]
    return fields


def verify(db, run, data):
    w = one(db, "select workflow from runs where id=? and reason is null", (run,))[
        "workflow"
    ]
    fields = required_fields(db, run, w)
    if (
        not isinstance(data, dict)
        or set(data) != set(fields)
        or not all(isinstance(v, str) and v.strip() for v in data.values())
    ):
        raise ValueError("Supply observations for " + " ".join(fields))
    db.execute(
        "insert or replace into verification(run,evidence) values(?,?)",
        (run, json.dumps(data)),
    )
    return fields


def index_gaps(db, scene, stage):
    gaps = {}
    source = (
        "photos p" if stage == "research" else "cutouts c join photos p on c.photo=p.id"
    )
    item = "p" if stage == "research" else "c"
    historical = " and p.purpose != 'resident-recollection'" if stage == "research" else ""
    settings = config(db, scene)
    required = {
        tuple(row)
        for row in db.execute(
            f"""select {item}.id,{item}.asset from {source}
        where p.scene=? and p.origin='research'{historical}""",
            (scene,),
        )
    }
    current = vectors.versions(db, settings)
    for row in vectors.catalog(db, settings):
        if (row["id"], row["asset"]) not in required:
            continue
        if settings["vision_model"] and not row["caption"]:
            gaps[row["id"]] = "vision"
        for kind in ("text", "image"):
            if not db.execute(
                """select 1 from embeddings where kind=? and digest=? and model=?
                and version=? and length(vector)>0""",
                (kind, row[kind], settings[kind + "_model"], current.get(kind)),
            ).fetchone():
                gaps.setdefault(row["id"], kind)
    return gaps


def check(db, run, scene, w, counts):
    review = db.execute(
        "select evidence from verification where run=?", (run,)
    ).fetchone()
    if not review or set(json.loads(review[0])) != set(required_fields(db, run, w)):
        raise ValueError("Verify " + " ".join(required_fields(db, run, w)))
    if w == "optimize":
        import benchmark

        benchmark.check(db, run)
    if w == "setup":
        current = brief(db, scene)
        required = (*SCENE_FIELDS, "scope", "first_test")
        missing = [
            k for k in required if k not in current or current[k]["kind"] == "open"
        ]
        if missing:
            raise ValueError("Complete setup fields: " + ", ".join(missing))
        if not any(item["kind"] == "user" for item in brief(db, scene, "history")):
            raise ValueError("Record user input")
        for key in required:
            validate_field(key, current[key]["answer"])
        accuracy = current["accuracy"]["answer"]
        if accuracy != "mixed" and any(
            item["basis"] != accuracy for item in current["elements"]["answer"]
        ):
            raise ValueError("Confirm mixed accuracy or correct element basis")
    if w in ("research", "cutouts", "refine") and not counts["photos"]:
        raise ValueError("No research photos")
    if (
        w == "research"
        and db.execute(
            """select 1 from photos p join assets a on p.asset=a.id
        where p.scene=? and p.origin='research' and p.purpose!='resident-recollection' and (a.status!='ready' or
        not(length(trim(coalesce(source,''))) and length(trim(coalesce(confidence,'')))
        and length(trim(coalesce(historical_date,''))) and length(trim(coalesce(acquired,'')))))""",
            (scene,),
        ).fetchone()
    ):
        raise ValueError("Missing photo or provenance")
    from jobs import snapshot

    strict = snapshot(db, run).get("strict_reviews")
    if w in ("cutouts", "refine"):
        if (
            strict
            and db.execute(
                """select 1 from photos p join cutouts c on c.photo=p.id
            left join routing k on k.cutout=c.id where p.scene=? and p.origin='research'
            and (k.links is null or k.links<>k.classified or k.people not in (0,k.links))""",
                (scene,),
            ).fetchone()
        ):
            raise ValueError("Classify every object and separate character crops")
        if (
            not db.execute(
                "select 1 from cutouts c join photos p on p.id=c.photo where p.scene=? and p.origin='research'",
                (scene,),
            ).fetchone()
            or db.execute(
                """select 1 from cutouts c join photos p on p.id=c.photo
            left join assets a on a.id=c.asset where p.scene=? and p.origin='research'
            and (a.status is not 'ready' or not length(trim(coalesce(c.box,''))) or not exists
            (select 1 from object_references l join objects o on o.id=l.object
            where l.photo=p.id and l.cutout=c.id and o.scene=p.scene))""",
                (scene,),
            ).fetchone()
        ):
            raise ValueError("Missing crop, box or object link")
    if w == "cutouts" and counts["saturated"] != counts["photos"]:
        raise ValueError("Unsaturated photos")
    if w in ("research", "cutouts"):
        gaps = index_gaps(db, scene, w)
        if gaps:
            key = next(iter(gaps))
            raise ValueError(f"Index missing {gaps[key]} for {key}")
    if w == "refine" and (
        counts["processed"] != counts["cutouts"]
        or counts["objects"] != counts["refined"]
    ):
        raise ValueError("Outstanding refinement")
    if strict and w == "refine" and counts["cutouts"]:
        import review

        review.complete(db, run, scene)
    if (
        strict
        and w == "characters"
        and db.execute(
            """select 1 from characters c where c.scene=? and not exists
      (select 1 from cast_rounds r where r.character=c.id and r.status in ('passed','failed') and r.model=c.asset and r.rig=c.rig
       and exists(select 1 from cast_rounds final where final.character=c.id and final.status='passed'))""",
            (scene,),
        ).fetchone()
    ):
        raise ValueError("Independent character review required")
    if w in ("characters", "motion", "audio", "lighting"):
        records = outputs(db, scene, w)
        if not records or not all(verified(t, w) for t in records):
            raise ValueError("Missing or unverified " + w + " output")


def outputs(db, scene, w):
    source = (
        "motions t join characters c on c.id=t.character" if w == "motion" else w + " t"
    )
    return rows(
        db,
        f"""select t.*,a.status file_status,a.version from {source}
        left join assets a on a.id=t.asset where scene=?""",
        (scene,),
    )


def verified(t, w):
    return (
        t["status"] == "verified"
        and t["file_status"] == "ready"
        and (w != "characters" or bool(t["rig"]))
    )

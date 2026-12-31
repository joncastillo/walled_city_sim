"""Search the shared library before requesting dated photographs."""

import hashlib
import json
from pathlib import Path
from urllib.parse import quote_plus

import reference_sets
from visual_reference import FIRST_YEAR, LAST_YEAR


TRACKS = {
    "site": ("Site Research", "Kowloon Walled City"),
    "period": ("Period Comparisons", "Hong Kong"),
}


def clean(text):
    text = " ".join(text.split())
    if not text or len(text) > 300:
        raise ValueError("Supply 1-300 characters")
    return text


def search(db, terms, track=None):
    words = sorted(set(clean(terms).casefold().split()))
    if len(words) > 12:
        raise ValueError("Search with up to 12 terms")
    rank = " + ".join("(instr(lower(c.description),?) > 0)" for _ in words)
    if track:
        kind = "json_extract(case when json_valid(l.metadata) then l.metadata end,'$.kind')"
        scope = f"and {kind}=?"
        words.append(track)
    else:
        scope = ""
    rows = db.execute(
        f"""select c.id,c.asset,c.description,{rank} as hits,l.metadata
        from catalog c join assets a on a.id=c.asset left join library l on l.id=c.id
        where a.status='ready' and hits>0 and c.id not like '%fable-zone%' {scope}
        order by hits desc,c.id""", words,
    )
    sets = None if track else reference_sets.catalogue(db.execute(reference_sets.QUERY))
    results = []
    for row in rows:
        item = dict(row)
        # Without a track, show only pictures of the place itself. Ask for the period track to compare.
        if sets and sets.get(item["id"]) != "primary":
            continue
        try:
            info = json.loads(item.pop("metadata") or "{}")
        except ValueError:
            info = {}
        if isinstance(info, dict) and info.get("kind") in ("period", "site"):
            year = info.get("year")
            if type(year) is not int or not FIRST_YEAR <= year <= LAST_YEAR:
                continue
            item.update(kind=info["kind"], year=year, source=info.get("source"))
        else:
            item["kind"] = "verify date and origin"
        results.append(item)
    return results[:10]


def request(db, scene, subject, question, track=None):
    subject, question = clean(subject), clean(question)
    key = json.dumps([scene, subject.casefold(), question.casefold()])
    prefix = f"photo-gap/{track}/" if track else "photo-gap/"
    task = prefix + hashlib.sha256(key.encode()).hexdigest()[:24]
    label, place = TRACKS[track] if track else ("Photo research", "Hong Kong")
    description = f"{label} - Find a {place} photo from {FIRST_YEAR}-{LAST_YEAR} for {subject}. {question}"
    db.execute(
        "insert or ignore into tasks(id,scene,workflow,description) values(?,?,'research',?)",
        (task, scene, description),
    )
    return dict(db.execute("select id,status,description from tasks where id=?", (task,)).fetchone())


def run(db, mode, *args, lease=None):
    track = mode if mode in TRACKS else None
    if track:
        if not args:
            raise ValueError("Choose find, request, pending or claim")
        mode, *args = args
        if mode not in ("find", "request", "pending", "claim"):
            raise ValueError("Select a track for searches and tasks only")
    if mode == "claim" and track:
        import jobs

        if len(args) != 1 or not args[0].startswith(f"photo-gap/{track}/"):
            raise ValueError("Claim a task from the selected track")
        return jobs.work(db, lease, "claim", args[0])
    if mode == "find":
        query = clean(args[0])
        place = TRACKS[track][1] if track else "Hong Kong"
        terms = quote_plus(f'"{place}" {query} {FIRST_YEAR}..{LAST_YEAR}')
        return dict(matches=search(db, query, track), search="https://www.google.com/search?tbm=isch&q=" + terms)
    if mode == "request":
        return request(db, *args, track=track)
    if mode == "pending":
        pattern = f"photo-gap/{track}/%" if track else "photo-gap/%"
        return [dict(row) for row in db.execute(
            """select id,description,status,blocker from tasks where scene=? and workflow='research'
            and id like ? and status!='done' order by rowid""", (args[0], pattern)
        )]
    if mode in ("preview", "import"):
        from photo_import import inspect_batch
        return inspect_batch(db, Path(args[0]), mode == "import")
    raise ValueError("Choose find, request, pending, preview or import")

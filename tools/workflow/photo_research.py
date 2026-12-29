"""Search the shared library before requesting dated photographs."""

import hashlib
import json
from pathlib import Path
from urllib.parse import quote_plus

from visual_reference import FIRST_YEAR, LAST_YEAR


def clean(text):
    text = " ".join(text.split())
    if not text or len(text) > 300:
        raise ValueError("Supply 1-300 characters")
    return text


def search(db, terms):
    words = sorted(set(clean(terms).casefold().split()))
    if len(words) > 12:
        raise ValueError("Search with up to 12 terms")
    rank = " + ".join("(instr(lower(c.description),?) > 0)" for _ in words)
    rows = db.execute(
        f"""select c.id,c.asset,c.description,{rank} as hits,l.metadata
        from catalog c join assets a on a.id=c.asset left join library l on l.id=c.id
        where a.status='ready' and hits>0 and c.id not like '%fable-zone%'
        order by hits desc,c.id limit 30""", words,
    )
    results = []
    for row in rows:
        item = dict(row)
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


def request(db, scene, subject, question):
    subject, question = clean(subject), clean(question)
    key = json.dumps([scene, subject.casefold(), question.casefold()])
    task = "photo-gap/" + hashlib.sha256(key.encode()).hexdigest()[:24]
    description = f"Find a Hong Kong photo from {FIRST_YEAR}-{LAST_YEAR} for {subject}. {question}"
    db.execute(
        "insert or ignore into tasks(id,scene,workflow,description) values(?,?,'research',?)",
        (task, scene, description),
    )
    return dict(db.execute("select id,status,description from tasks where id=?", (task,)).fetchone())


def run(db, mode, *args):
    if mode == "find":
        query = clean(args[0])
        terms = quote_plus(f'"Hong Kong" {query} {FIRST_YEAR}..{LAST_YEAR}')
        return dict(matches=search(db, query), search="https://www.google.com/search?tbm=isch&q=" + terms)
    if mode == "request":
        return request(db, *args)
    if mode == "pending":
        return [dict(row) for row in db.execute(
            """select id,description,status,blocker from tasks where scene=? and workflow='research'
            and id like 'photo-gap/%' and status!='done' order by rowid""", (args[0],)
        )]
    if mode in ("preview", "import"):
        from photo_import import inspect_batch
        return inspect_batch(db, Path(args[0]), mode == "import")
    raise ValueError("Choose find, request, pending, preview or import")

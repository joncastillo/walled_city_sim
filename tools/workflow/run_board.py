"""Write a short HTML board for one run: latest actions, then in progress, processed and pending.

python tools/workflow/run_board.py RUN [OTHER_RUN ...] [--match TEXT ...] [--watch SECONDS]
"""

import argparse
import hashlib
import html
import json
import re
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from PIL import Image

import storage

STYLE = (
    "body{font:15px system-ui;background:#161616;color:#eee;margin:16px auto;max-width:96vw;padding:0 12px}"
    "table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #333;padding:6px;text-align:left}"
    ".n{font-size:20px;text-align:center}td:first-child{vertical-align:top}.met{color:#7d7}.low{color:#fb6}img{max-width:280px;max-height:200px}"
    "small{color:#999}.sum{display:flex;gap:24px;font-size:18px}"
    "img[data-full]{cursor:zoom-in}.hist figure{display:inline-block;margin:2px;text-align:center}.hist img{max-width:150px;max-height:110px}"
    "#big{position:fixed;inset:0;background:#000d;display:flex;align-items:center;justify-content:center;cursor:zoom-out;z-index:9}"
    "#big[hidden]{display:none}#big img{width:96vw;height:92vh;object-fit:contain}"
    "@media(max-width:600px){img{max-width:80px}td,th{padding:3px;font-size:13px}}"
)
SECTIONS = ("In progress", "Processed in this run", "Pending")
thumbs = {}
images = Path(".local/run-board-img")
# Click to enlarge. The page reloads itself only while no picture is open.
SCRIPT = (
    "<div id='big' onclick='this.hidden=true' hidden><img alt=''></div><script>"
    "const big=document.getElementById('big');"
    "addEventListener('click',e=>{const f=e.target.dataset.full;if(f){big.firstChild.src=f;big.hidden=false}});"
    "addEventListener('keydown',e=>{if(e.key==='Escape')big.hidden=true});"
    "addEventListener('scroll',()=>sessionStorage.y=scrollY);scrollTo(0,+sessionStorage.y||0);"
    "setInterval(()=>{if(big.hidden)location.reload()},15000)</script>"
)


def picture(path):
    """Save a small and a large copy beside the page; a click shows the large one."""
    if not path:
        return ""
    file = storage.locate(path)
    if file not in thumbs:
        try:
            key = hashlib.sha1(f"{file}:{file.stat().st_mtime_ns}".encode()).hexdigest()[:20]
            small, large = images / f"{key}m.jpg", images / f"{key}.jpg"
            if not small.exists() or not large.exists():
                images.mkdir(parents=True, exist_ok=True)
                with Image.open(file) as im:
                    full = im.convert("RGB")
                full.thumbnail((2000, 1400))
                full.save(large, "JPEG", quality=88)
                full.thumbnail((420, 300))
                full.save(small, "JPEG", quality=80)
        except OSError:
            return ""
        thumbs[file] = key
    key = thumbs[file]
    return f'<img alt="" loading="lazy" src="{images.name}/{key}m.jpg" data-full="{images.name}/{key}.jpg">'


thumb = picture


def target_for(db, run):
    row = db.execute(
        "select config from run_settings where run=? order by agent limit 1", (run,)
    ).fetchone()
    return json.loads(row[0]).get("quality_target", 90) if row else 90


def collect(db, run, match=(), working=None):
    """Sort the run's cutouts into sections. Untouched stalled cutouts are left out."""
    info = db.execute("select scene from runs where id=?", (run,)).fetchone()
    if not info:
        raise ValueError(f"Unknown run {run}")
    working = working or {}
    busy = {
        row[0]: row[1]
        for row in db.execute(
            """select d.target,t.agent from discovered_tasks d join tasks t on t.id=d.task
            where d.kind='cutout' and t.status='working' and t.run=?""",
            (run,),
        )
    }
    sections = {name: [] for name in SECTIONS}
    active = db.execute(
        """select 1 from runs r where r.id=?1 and r.ended is null and (
        exists(select 1 from scores where run=?1 and created>datetime('now','-20 minutes'))
        or exists(select 1 from submissions where run=?1 and created>datetime('now','-20 minutes')))""",
        (run,),
    ).fetchone()
    rows = db.execute(
        """select c.id,c.description,c.status,c.candidate,c.best,a.path reference,
        (select x.path from captures k join assets x on x.id=k.render
         where k.cutout=c.id order by k.rowid desc limit 1) render
        from cutouts c join photos p on p.id=c.photo left join assets a on a.id=c.asset
        where p.scene=? and p.origin='research' order by c.id""",
        (info[0],),
    ).fetchall()
    for key, description, status, candidate, best, reference, render in rows:
        if match and not any(text in key for text in match):
            continue
        scores = db.execute(
            """select score from scores where cutout=? and run=? and kind='checker'
            order by rowid""",
            (key, run),
        ).fetchall()
        current = scores[-1][0] if scores else None
        final = None
        if candidate:
            section, state = SECTIONS[0], "waiting for the checker"
        elif key in busy or (key in working and status != "processed"):
            section, state = SECTIONS[0], f"{working.get(key) or busy[key]} working"
        elif status == "processed" and scores:
            section, state, final = SECTIONS[1], "", best
        elif status == "open" and scores and active:
            # Between rounds the maker holds no claim while it edits.
            section, state = SECTIONS[0], "being reworked between rounds"
        elif status == "open":
            section = SECTIONS[2]
            state = "needs another pass" if scores else "not checked yet"
        else:
            continue
        sections[section].append(
            dict(id=key, description=description, reference=reference, render=render,
                 current=current, final=final, state=state,
                 history=db.execute(
                     """select a.path,(select s.score from scores s where s.cutout=m.cutout
                       and s.render=m.render and s.run=m.run order by s.rowid desc limit 1)
                     from submissions m join assets a on a.id=m.render
                     where m.cutout=? and m.run=? order by m.rowid""",
                     (key, run),
                 ).fetchall())
        )
    return sections


def cast(db, run, match=(), working=None):
    """Characters of a run as rows with scores and pictures, keyed like their cutouts."""
    paths = dict(db.execute("select id,path from assets"))
    found = db.execute(
        """select d.target,c.description,t.status,
        (select a.path from cutouts k join assets a on a.id=k.asset
         where k.id=replace(d.target,'/','-')) reference
        from tasks t join discovered_tasks d on d.task=t.id
        join runs r on r.id=? and r.scene=t.scene and r.workflow=t.workflow
        join characters c on c.id=d.target order by t.rowid""",
        (run,),
    ).fetchall()
    found = [row for row in found if not match or any(text in row[0] for text in match)]
    words = {key: re.escape(key.split("/")[-1]) for key, *_ in found}
    words.update({key: words[key] + r"|\bman\b" for key in words if key.endswith("/maker")})
    words.update({key: words[key] + r"|\bwoman\b" for key in words if key.endswith("/helper")})
    # Agents hold no claim while they model, so recent notes naming one character say which.
    modelled = set()
    for (detail,) in db.execute(
        """select detail from progress where run=? and detail is not null
        and created>datetime('now','-15 minutes')""",
        (run,),
    ):
        named = [key for key, pattern in words.items() if re.search(pattern, detail, re.I)]
        if len(named) == 1:
            modelled.add(named[0])
    if working:
        # A list of running workers beats guessing from notes.
        modelled = {key for key in words if key.replace("/", "-") in working}
    ended = db.execute("select ended from runs where id=?", (run,)).fetchone()[0]
    out = []
    for key, description, task, reference in found:
        rounds = db.execute(
            "select evidence,score,status from cast_rounds where character=? and run=? order by id",
            (key, run),
        ).fetchall()
        history = [(paths.get(json.loads(evidence)["scene"]), score) for evidence, score, _ in rounds]
        graded = [score for _, score, _ in rounds if score is not None]
        final = None
        if rounds and rounds[-1][2] == "pending":
            section, state = SECTIONS[0], "waiting for the judge"
        elif ended is None and task != "done" and key in modelled:
            section, state = SECTIONS[0], "being modelled"
        elif task in ("done", "blocked") or (ended is not None and graded) or (working and len(graded) > 1):
            # New versions were graded and nobody is working on it now.
            section, state, final = SECTIONS[1], "", max(graded, default=None)
        else:
            section, state = SECTIONS[2], "baseline graded, waiting its turn" if graded else "not graded yet"
        out.append((section, dict(
            id=key.replace("/", "-"), description=description, reference=reference,
            render=history[-1][0] if history else None, current=graded[-1] if graded else None,
            final=final, state=state, history=history,
        )))
    return out


def workflow_of(db, run):
    row = db.execute("select workflow from runs where id=?", (run,)).fetchone()
    if not row:
        raise ValueError(f"Unknown run {run}")
    return row[0]


def records(db, run, match=()):
    """Tasks of a run that works on records, such as characters, with their last note."""
    rows = db.execute(
        """select d.target,t.description,t.status,t.agent,
        (select p.detail from progress p where p.task=t.id order by p.id desc limit 1),
        t.id,
        (select a.path from cutouts c join assets a on a.id=c.asset
         where c.id=replace(d.target,'/character/','/')) reference,
        (select v.detail from reviews v where v.status='scored'
         and v.object=replace(d.target,'/character/','/object/') order by v.rowid desc limit 1) score
        from tasks t join discovered_tasks d on d.task=t.id
        join runs r on r.id=? and r.scene=t.scene and r.workflow=t.workflow
        order by t.status='open',t.description""",
        (run,),
    ).fetchall()
    return [row for row in rows if not match or any(text in row[0] for text in match)]


def events(db, run):
    """Task changes, progress notes and reviews of a run that has no render scores."""
    return db.execute(
        """select datetime(e.created,'localtime'),d.target,e.agent,'task '||e.status,e.blocker
        from task_events e join discovered_tasks d on d.task=e.task
        join runs r on r.id=? and r.scene=e.scene and r.workflow=e.workflow
        where e.status!='open' and e.created>=datetime(r.started,'unixepoch')
        union all
        select datetime(p.created,'localtime'),coalesce(d.target,p.workflow),p.agent,
        case p.status when 'test' then 'note' else p.status end,p.detail
        from progress p left join discovered_tasks d on d.task=p.task
        where p.run=? and p.status not in ('claim','claimed','open')
        union all
        select datetime(v.created,'localtime'),coalesce(v.object,v.workflow),v.reviewer,'review '||v.status,v.detail
        from reviews v join runs r on r.id=? and r.scene=v.scene and r.workflow=v.workflow
        where v.created>=datetime(r.started,'unixepoch')""",
        (run, run, run),
    ).fetchall()


def earlier_run(database, run):
    """Best graded render of each cutout in an earlier run, keyed by its last ID part."""
    database = Path(database).resolve()
    found = {}
    with closing(sqlite3.connect(database.as_uri() + "?mode=ro", uri=True, timeout=30)) as db:
        for key, score, path in db.execute(
            """select s.cutout,s.score,a.path from scores s join assets a on a.id=s.render
            where s.run=? and s.kind='checker' order by s.score,s.rowid""",
            (run,),
        ):
            if path.startswith("@/"):
                path = str(database.parent / path[2:])
            found[key.split("/")[-1]] = (score, path)
    return found


def banner(pictures):
    """Whole views of earlier versions, shown large above everything else."""
    out = []
    for label, path in pictures:
        big = picture(str(Path(path).resolve()))
        out.append(f"<h3>{html.escape(label)}</h3>" + big.replace("<img ", '<img style="max-width:100%;max-height:none" ').replace('m.jpg" data-full', '.jpg" data-full'))
    return "".join(out)


def shots(folder, key, limit=4):
    """The newest review pictures of one item, from a folder named after it."""
    name = key.split("/")[-1]
    short = name.split("-", 1)[-1]
    # Until there is new work, show the "before" pictures kept beside the folder.
    before = folder.parent / "_before"
    for base, sub, label in ((folder, name, ""), (folder, short, ""), (before, name, "before "), (before, short, "before ")):
        found = [
            file
            for file in (base / sub).rglob("*")
            if file.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")
        ]
        if found:
            # The comparison with the photo goes first.
            found.sort(key=lambda file: (file.stem == "side-by-side", file.stat().st_mtime), reverse=True)
            return "".join(thumb(str(file.resolve())) for file in found[:limit]) + "".join(
                f"<br><small>{label}{html.escape(file.name)}</small>" for file in found[:limit]
            )
    return "<small>none yet</small>"


def listing(run, items, folder=None):
    e = html.escape
    out = [f"<h3>{e(run)} ({len(items)})</h3>"]
    if not items:
        return out[0] + "<p><small>Nothing yet.</small>"
    out.append("<table><tr><th>Item<th>Reference<th>Latest pictures<th>Score<th>State<th>By<th>Last note")
    for key, description, status, agent, note, _, reference, score in items:
        out.append(
            f"<tr><td>{e(description.split(' / ', 1)[-1])}<br><small>{e(key.split('/')[-1])}</small>"
            f"<td>{thumb(reference)}<td>{shots(folder, key) if folder else ''}"
            f"<td><small>{e(score or 'not scored yet')}</small><td>{e(status)}<td><small>{e(agent or '')}</small><td><small>{e(note or '')}</small>"
        )
    out.append("</table>")
    return "".join(out)


def actions(db, run, match=(), limit=20):
    """The run's latest submissions, checks, notes and task changes, newest first."""
    done = {row[0] for row in db.execute("select id from cutouts where status='processed'")}
    found = [
        (created, key, maker, "submitted", note)
        for key, maker, note, created in db.execute(
            """select cutout,maker,note,datetime(created,'localtime') from submissions
            where run=? order by rowid""",
            (run,),
        )
    ]
    last, latest = {}, {}
    for key, score, agent, detail, created in db.execute(
        """select cutout,score,agent,detail,datetime(created,'localtime') from scores
        where run=? and kind='checker' order by rowid""",
        (run,),
    ):
        text = f"scored {score:.0f}"
        if key in last:
            change = round(score) - round(last[key])
            text += f" ({change:+d})" if change else " (no change)"
        last[key] = score
        latest[key] = len(found)
        found.append((created, key, agent, text, detail))
    for key, index in latest.items():
        if key in done:
            created, key, agent, text, detail = found[index]
            found[index] = (created, key, agent, text + ", finished", detail)
    found += events(db, run)
    # A characters or motion run is already about its own items; its notes name no cutout.
    if match and workflow_of(db, run) == "refine":
        found = [item for item in found if any(text in item[1] for text in match)]
    return sorted(found, key=lambda item: item[0], reverse=True)[:limit]


def log(items):
    e = html.escape
    out = ["<h3>Latest actions (newest first)</h3>"]
    if not items:
        return out[0] + "<p><small>Nothing yet.</small>"
    out.append("<table><tr><th>Time<th>Object<th>Action<th>By<th>Note")
    for created, key, agent, action, note in items:
        note = " ".join((note or "").split())
        note = note[:157] + "..." if len(note) > 160 else note
        out.append(
            f"<tr><td>{e(created)}<td>{e(key.split('/')[-1])}<td>{e(action)}"
            f"<td><small>{e(re.sub(r'-\d{6,}$', '', agent or ''))}</small><td><small>{e(note)}</small>"
        )
    out.append("</table>")
    return "".join(out)


def cell(score, target):
    if score is None:
        return '<td class="n">-'
    return f'<td class="n {"met" if score >= target else "low"}">{score:.0f}'


def history(rows):
    return "".join(
        f"<figure>{picture(path)}<br><small>{'-' if score is None else format(score, '.0f')}</small></figure>"
        for path, score in rows
    )


def page(run, sections, target, recent, others=(), folder=None, pictures=(), before=None, names=None):
    e = html.escape
    out = [
        '<!doctype html><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f"<title>Run {e(run)}</title><style>{STYLE}</style><h2>Run {e(run)}</h2>",
        '<p class="sum">' + "".join(f"<span>{name}: <b>{len(sections[name])}</b></span>" for name in SECTIONS),
        f"<p>Target {target:g}. Current is the latest checker score in this run. Final is the best kept score once processed.",
        banner(pictures),
        log(recent),
        *(listing(name, items, folder) for name, items in others),
    ]
    for name in SECTIONS:
        items = sections[name]
        out.append(f"<h3>{name} ({len(items)})</h3>")
        if not items:
            out.append("<p><small>Nothing here.</small>")
            continue
        extra = "<th>Earlier run" if before is not None else ""
        out.append(f"<table><tr><th>Object<th>Photo{extra}<th>Latest render<th>Current<th>Final<th>State<th>History (oldest first)")
        for item in items:
            short = item["id"].split("/")[-1]
            out.append(
                f"<tr><td>{e(item['description'] or short)}<br><small>{e(short)}</small>"
                f"<td>{thumb(item['reference'])}{was(before, names, short)}<td>{thumb(item['render'])}"
                f"{cell(item['current'], target)}{cell(item['final'], target)}<td>{e(item['state'])}"
                f"<td class='hist'>{history(item['history'])}"
            )
        out.append("</table>")
    out.append(SCRIPT)
    return "".join(out)


def was(before, names, short):
    """The earlier run's cell for one row, or nothing when no earlier run was given."""
    if before is None:
        return ""
    score, path = before.get((names or {}).get(short, short), (None, None))
    if path is None:
        return "<td><small>no match</small>"
    return f"<td>{thumb(path)}<br><small>{score:.0f}</small>"


def build(args):
    global images
    images = args.out.with_name(args.out.stem + "-img")
    working = json.loads(args.state.read_text(encoding="utf-8")) if args.state else {}
    with closing(sqlite3.connect(storage.DB.as_uri() + "?mode=ro", uri=True, timeout=30)) as db:
        main_run, others = args.run[0], args.run[1:]
        recent = [item for run in args.run for item in actions(db, run, args.match)]
        sections = collect(db, main_run, args.match, working)
        rest = []
        for run in others:
            rows = cast(db, run, args.match, working) if workflow_of(db, run) == "characters" else []
            if not rows:
                rest.append(run)
                continue
            # A character's photo crop is also a cutout; show it once, as a character.
            listed = {item["id"] for _, item in rows}
            for name in SECTIONS:
                sections[name] = [item for item in sections[name] if item["id"] not in listed]
            for name, item in rows:
                sections[name].append(item)
        text = page(
            main_run,
            sections,
            target_for(db, main_run),
            sorted(recent, key=lambda item: item[0], reverse=True)[:20],
            [(f"{workflow_of(db, run).title()} run {run}", records(db, run, args.match)) for run in rest],
            args.shots,
            [item.split("=", 1) for item in args.earlier],
            earlier_run(*args.compare) if args.compare else None,
            dict(item.split("=", 1) for item in args.name),
        )
    # Rewrite only on change, so a dev server does not reload for nothing.
    if not args.out.exists() or args.out.read_text(encoding="utf-8") != text:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run", nargs="+", help="a refine run, then any characters or motion runs")
    parser.add_argument("--match", action="append", default=[], help="keep cutout IDs containing TEXT")
    parser.add_argument("--state", type=Path, help='JSON of {"cutout id": "worker name"}')
    parser.add_argument("--out", type=Path, default=Path(".local/run-board.html"))
    parser.add_argument("--shots", type=Path, help="folder with one picture folder per item")
    parser.add_argument("--earlier", action="append", default=[], help="LABEL=PICTURE shown large at the top")
    parser.add_argument("--compare", nargs=2, metavar=("DATABASE", "RUN"), help="add each item's render from an earlier run")
    parser.add_argument("--name", action="append", default=[], help="ID=EARLIER_ID where the two runs name an item differently")
    parser.add_argument("--watch", type=int, default=0, help="rebuild every SECONDS")
    args = parser.parse_args()
    build(args)
    print(args.out.resolve(), flush=True)
    while args.watch > 0:
        time.sleep(args.watch)
        try:
            build(args)
        except (OSError, ValueError, sqlite3.Error) as error:
            print(error, flush=True)


if __name__ == "__main__":
    main()

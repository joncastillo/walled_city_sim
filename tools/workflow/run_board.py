"""Write a short HTML board for one run: latest actions, then in progress, processed and pending.

python tools/workflow/run_board.py RUN [--match TEXT ...] [--watch SECONDS]
"""

import argparse
import base64
import html
import io
import json
import re
import sqlite3
import time
from contextlib import closing
from pathlib import Path

from PIL import Image

import storage

STYLE = (
    "body{font:15px system-ui;background:#161616;color:#eee;margin:16px auto;max-width:960px;padding:0 12px}"
    "table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #333;padding:6px;text-align:left}"
    ".n{font-size:20px;text-align:center}td:first-child{vertical-align:top}.met{color:#7d7}.low{color:#fb6}img{max-width:140px;max-height:100px}"
    "small{color:#999}.sum{display:flex;gap:24px;font-size:18px}"
    "@media(max-width:600px){img{max-width:80px}td,th{padding:3px;font-size:13px}}"
)
SECTIONS = ("In progress", "Processed in this run", "Pending")
thumbs = {}


def thumb(path):
    if not path:
        return ""
    file = storage.locate(path)
    if file not in thumbs:
        try:
            with Image.open(file) as im:
                small = im.convert("RGB")
            small.thumbnail((280, 200))
            data = io.BytesIO()
            small.save(data, "JPEG", quality=80)
        except OSError:
            return ""
        thumbs[file] = base64.b64encode(data.getvalue()).decode()
    return f'<img alt="" src="data:image/jpeg;base64,{thumbs[file]}">'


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
        elif status == "open":
            section = SECTIONS[2]
            state = "needs another pass" if scores else "not checked yet"
        else:
            continue
        sections[section].append(
            dict(id=key, description=description, reference=reference, render=render,
                 current=current, final=final, state=state)
        )
    return sections


def actions(db, run, match=(), limit=20):
    """The run's latest submissions and checks, newest first."""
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
    if match:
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


def page(run, sections, target, recent):
    e = html.escape
    out = [
        '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="15">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f"<title>Run {e(run)}</title><style>{STYLE}</style><h2>Run {e(run)}</h2>",
        '<p class="sum">' + "".join(f"<span>{name}: <b>{len(sections[name])}</b></span>" for name in SECTIONS),
        f"<p>Target {target:g}. Current is the latest checker score in this run. Final is the best kept score once processed.",
        log(recent),
    ]
    for name in SECTIONS:
        items = sections[name]
        out.append(f"<h3>{name} ({len(items)})</h3>")
        if not items:
            out.append("<p><small>Nothing here.</small>")
            continue
        out.append("<table><tr><th>Object<th>Photo<th>Latest render<th>Current<th>Final<th>State")
        for item in items:
            short = item["id"].split("/")[-1]
            out.append(
                f"<tr><td>{e(item['description'] or short)}<br><small>{e(short)}</small>"
                f"<td>{thumb(item['reference'])}<td>{thumb(item['render'])}"
                f"{cell(item['current'], target)}{cell(item['final'], target)}<td>{e(item['state'])}"
            )
        out.append("</table>")
    return "".join(out)


def build(args):
    working = json.loads(args.state.read_text(encoding="utf-8")) if args.state else {}
    with closing(sqlite3.connect(storage.DB.as_uri() + "?mode=ro", uri=True, timeout=30)) as db:
        text = page(
            args.run,
            collect(db, args.run, args.match, working),
            target_for(db, args.run),
            actions(db, args.run, args.match),
        )
    # Rewrite only on change, so a dev server does not reload for nothing.
    if not args.out.exists() or args.out.read_text(encoding="utf-8") != text:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("run")
    parser.add_argument("--match", action="append", default=[], help="keep cutout IDs containing TEXT")
    parser.add_argument("--state", type=Path, help='JSON of {"cutout id": "worker name"}')
    parser.add_argument("--out", type=Path, default=Path(".local/run-board.html"))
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

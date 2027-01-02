"""Render the coordinator's private checklist and local map captures without exporting worker tickets."""
from datetime import datetime, timezone
from html import escape
import json
from pathlib import Path

from areas import stages,store
from inventory import SCENE,SOURCES
import queue_map

GALLERY = (
    ("game-yiHokRoof.jpg","Starting roof","Mei looks across the aerials from Yi Hok."),
    ("game-climb.jpg","Changing levels","The ladder connects a lower roof to the starting deck."),
    ("game-landscape.jpg","Landscape controls","Touch controls in a phone-sized browser."),
    ("city-yamen.jpg","The Yamen","The open courtyard gives a useful landmark near the start."),
    ("city-parapets.jpg","Roof edges","Crossings and parapets are estimates."),
    ("city-ladders.jpg","Roof access","Check the landing and the approach from each deck."),
    ("city-air-ext0.jpg","Outside the window","The outer grille and brackets occupy wall space."),
    ("city-air-int0.jpg","Inside the window","Reserve the same unit's interior footprint."),
    ("city-pipes0.jpg","Service risers","Check the pipes against the window openings."),
    ("city-meter-closer0.jpg","Meter board","The meter locations are provisional."),
    ("city-wells.jpg","Well rim","The rim belongs outside the walking line."),
    ("city-courtyard.jpg","Courtyard","The survey establishes a place. Occupancy needs separate evidence."),
    ("plan-Overview.png","District plan","The surrounding context includes streets and open ground."),
    ("plan-Well.png","Tai Chang Street","Check the bends beside the surveyed wells."),
    ("plan-New.png","Cemetery hill","The terraces and steps appear on the plan."),
    ("plan-Basketball.png","Courts","The southeast courts are mapped in two dimensions."),
)


def fmt(value):
    return escape(str(value),quote=True)


def snapshot(db,h,rows):
    tasks = db.rows("""select area,task,state,updated,
                      case when state='leased' and expires<=unixepoch() then 1 else 0 end expired,
                      json_extract(packet,'$.work.sources') sources
                      from area_packets where scene=?""",SCENE)
    by_id = {item["task"]:item for item in tasks}
    groups = {"Current progress":[],"Pending":[],"Done":[]}
    complete = 0
    for name,row in sorted(queue_map.queued(rows).items(),key=lambda pair:(pair[1]["priority"],pair[0])):
        rec = row["record"]
        step,state,task,hold = store.describe(row,rows)
        saved = by_id.get(task,{})
        done = [s["stage"] for s in rec["steps"] if s["state"]=="done"]
        complete += len(done)
        if not step:
            group = "Done"
            instruction = "All requested checks passed."
        else:
            if not hold:
                state = "expired" if saved.get("expired") else saved.get("state",state)
            group = "Current progress" if state in ("leased","returned") else "Pending"
            instruction = stages.instruction(rec["scope"],step)
        ids = json.loads(saved["sources"]) if saved else []
        groups[group].append(dict(name=name,stage=step,state=state,done=done,task=task,hold=hold,
            doors=rec["scope"].get("entrances",{}),height=rec["scope"].get("height"),
            instruction=instruction,ids=ids,updated=saved.get("updated"),kind=rec["scope"]["kind"]))
    counters = dict(areas=len(rows),active=len(queue_map.queued(rows)),steps=complete)
    tables = {t["name"] for t in db.rows("select name from sqlite_master where type in ('table','view')")}
    if "area_photo_latest" in tables:
        from areas import tile_reviews
        images = tile_reviews.progress(db,SCENE)
        counters.update(photos=len(images),candidates=sum(t["candidates"] for t in images),
                        openCrops=sum(t["unresolved"] for t in images),checked=sum(t["reviewed"] for t in images))
    if "kowloon_room_connections" in tables:
        counters["rooms"] = db.rows("select count(*) n from kowloon_room_connections where scene=?",SCENE)[0]["n"]
    history = db.rows("""select area,action,saved,revision from area_history
                     where scene=? and action not in ('expand','fixture') order by id desc limit 25""",SCENE)
    if h["revision"]!=db.rows("select revision from area_queue where scene=?",SCENE)[0]["revision"]:
        raise ValueError("The queue changed while reading. Refresh the board")
    return dict(groups=groups,header=h,counters=counters,history=history)


def card(row):
    title = " / ".join(v for v in (row["stage"],row["state"],row["kind"]) if v)
    details = [f"<h4>{fmt(title)}</h4><h3>{fmt(row['name'])}</h3><p>{fmt(row['instruction'])}</p>"]
    if row["height"]:
        details.append(f"<small>Storey count &nbsp; {fmt(row['height'])}</small>")
    for key,state in sorted(row["doors"].items()):
        details.append(f"<small>Entry {fmt(key)} &nbsp; {fmt(state)}</small>")
    if row["hold"]:
        details.append(f"<strong>{fmt(row['hold'])}</strong>")
    details.append("<small>Completed steps &nbsp; "+fmt(" / ".join(row["done"]))+"</small>")
    if row["task"]:
        label = f"Assignment and {len(row['ids'])} source IDs" if row["ids"] else "Assignment"
        details.append(f"<details><summary>{label}</summary><code>{fmt(row['task'])}</code>")
        if row["updated"]:
            details.append(f"<small>Saved {fmt(row['updated'])} UTC</small>")
        details.extend(f"<code>{fmt(key)}</code>" for key in row["ids"])
        details.append("</details>")
    return "<article>"+"".join(details)+"</article>"


def draw(data,folder=SOURCES):
    counters = data["counters"]
    h = data["header"]
    shots = []
    for fn,title,caption in GALLERY:
        if (folder/fn).is_file():
            shots.append(f'<figure><a href="{fn}"><img loading="lazy" src="{fn}" alt="{fmt(caption)}"></a>'
                         f'<figcaption><b>{fmt(title)}</b>{fmt(caption)}</figcaption></figure>')
    nav = ['<a href="#work">Checklist</a>','<a href="#views">Map views</a>','<a href="#history">Changes</a>']
    for page,label in (("index.html","Reference sheets"),("sources.html","Object sources")):
        if (folder/page).is_file():
            nav.append(f'<a href="{page}">{label}</a>')
    labels = dict(areas="Areas indexed",active="Active areas",steps="Steps recorded",rooms="Rooms registered",
                  photos="Images indexed",candidates="Crop candidates",openCrops="Crops unresolved",checked="Crops checked")
    stats = "".join(f"<li><b>{n:,}</b>{labels[k]}</li>" for k,n in counters.items())
    groups = []
    for title,items in data["groups"].items():
        empty = "No assignments under way or awaiting review." if title=="Current progress" else "No areas in this group."
        body = "".join(card(r) for r in items) or f"<p>{empty}</p>"
        groups.append(f'<section><h2>{title} <i>{len(items)}</i></h2><div class="cards">{body}</div></section>')
    history = "".join(f'<li><time>{fmt(r["saved"])} UTC</time><b>{fmt(r["area"])}</b> {fmt(r["action"])}</li>'
                     for r in reversed(data["history"]))
    template = Path(__file__).with_name("board.html").read_text("ascii")
    values = dict(navigation="".join(nav),stats=stats,groups="".join(groups),shots="".join(shots),
                  anchor=fmt(h["anchor"]),wave=h["wave"],revision=h["revision"],history=history,
                  when=datetime.now(timezone.utc).strftime("%d %b %Y at %H:%M UTC"))
    import re
    return re.sub(r"{{([a-z]+)}}",lambda m:str(values[m.group(1)]),template)


def publish(db,h,rows):
    data = snapshot(db,h,rows)
    page = draw(data)
    SOURCES.mkdir(exist_ok=True,parents=True)
    dest = SOURCES/"field-review.html"
    dest.write_text(page,encoding="utf8",newline="\n")
    return dict(report=str(dest),revision=h["revision"],views=page.count("<figure>"),**data["counters"])

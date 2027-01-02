"""A private human-readable index of the extraction tasks and their sources."""
from html import escape
import json

from cutout_sources import BATCHES, TASK
from review_index import OUT


def report(tasks,rows,frames,views):
    by_id = {r["reviewOf"]:r for r in views}
    items = [dict(task=t,source=k,purpose=p,parent=a,review=b,digest=h,view=frames.get(k))
             for t,k,p,a,b,h in sorted(rows)]
    (OUT/"extraction.json").write_text(json.dumps(dict(tasks=tasks,sources=items),indent=2),encoding="ascii")
    body = ["""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta charset="utf-8"><title>1989 extraction checklist</title><style>
    body{margin:auto;max-width:66rem;padding:1rem;font:16px/1.5 system-ui;color:#172e2c;background:#faf9f5}
    a{color:#135e63}nav{display:flex;gap:.6rem 1rem;flex-wrap:wrap}section{border-top:1px solid #c9ccc0}
    details{margin-bottom:1rem}summary{cursor:pointer}li{margin:.6rem 0}small,code{overflow-wrap:anywhere}
    code{color:#6f4431}li p{margin:.2rem 0}h2{margin-top:1.25rem}</style>
    <p><a href="index.html">Private evidence review</a> / <a href="extraction.json">Source list</a></p>
    <h1>1989 extraction checklist</h1>
    <p>Extract context and parts only. Keep the entire photograph, supports, scale cues and connections.
    A study is a location lead. A comparison informs appearance only. No positions or scores are approved.
    Two IDs with the same view number show one photograph.</p><nav>"""]
    for suffix in BATCHES:
        body.append(f'<a href="#{suffix}">{suffix.replace("-"," ").title()}</a>')
    body.append("</nav><h2>Before placement</h2><ul>")
    for key,task in tasks.items():
        if not key.startswith(TASK):
            check = task["blocker"] or task["description"].split(" See project/")[0]
            body.append(f'<li>{key.split("check-")[-1].title()} / <b>{task["status"]}</b> / {escape(check)}</li>')
    body.append("</ul>")
    for suffix,text in BATCHES.items():
        selected = [r for r in items if r["task"]==TASK+suffix]
        pictures = [r for r in selected if r["purpose"] in {"study","compare"}]
        body.append(f'<section id="{suffix}"><h2>{suffix.replace("-"," ").title()}</h2>'
                    f'<p>{escape(text)}</p><p>{len(pictures)} pictures and details / '
                    f'{len({r["view"] for r in pictures})} views</p>')
        for kind,label in [("study","Studies"),("compare","Appearance comparisons"),("context","Context"),
                           ("map","Maps and surveys"),("note","Notes and accounts")]:
            subset = [r for r in selected if r["purpose"]==kind]
            if not subset:
                continue
            body.append(f'<details><summary>{label} ({len(subset)})</summary><ol>')
            for r in subset:
                key = r["source"]
                item = by_id.get(key) if r["review"] else None
                frame = " / view "+r["view"][:12] if r["view"] else ""
                body.append(f'<li><code>{escape(key)}</code><small>{frame}</small>')
                if item:
                    body.append(f'<p><a href="views.html#{item["id"]}">{escape(item["name"])}</a> / '
                                f'{escape(item["check"])}</p>')
                    if r["parent"]!=key:
                        body.append(f'Full image <code>{escape(r["parent"])}</code>')
                body.append("</li>")
            body.append("</ol></details>")
        body.append("</section>")
    (OUT/"extraction.html").write_text("\n".join(body)+"</html>",encoding="utf8")

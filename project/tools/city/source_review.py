"""Build a searchable local report from the published links, including manual corrections."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import sys

import references
from review_index import OUT


def coverage(mapped,nodes,links,labels):
    titles = {i:(t,k) for i,t,k in labels}
    sources = sorted(titles)
    index = {key:i for i,key in enumerate(sources)}
    by_id = defaultdict(list)
    for key,source,tells,basis in links:
        if "fable" not in key.lower():
            by_id[key].append((index[source],tells,basis))
    missing = (set(mapped)|set(nodes))-set(by_id)
    if missing:
        raise ValueError(f"Absent links for {len(missing)} records including {sorted(missing)[:3]}")
    summary = defaultdict(Counter)
    entries,areas,modules = [],Counter(),Counter()
    for key,items in sorted(by_id.items()):
        kind,name,file = nodes.get(key,("","",""))
        if key in mapped:
            group = "map"
        elif key==references.RESIDENT or key.startswith(references.RESIDENT+"/"):
            group = "aliases"
        elif key in nodes:
            group = "scene"
        else:
            group = "studies"
        direct = {t for _,t,b in items if b=="read"}
        cases = {sources[i] for i,_,_ in items}
        gaps = [t for t in ("place","look") if t not in direct]
        if "rule/unrecorded" in cases:
            state = "unrecorded"
            part = key.split("/")
            areas[part[1] if len(part)>1 else part[0]] += 1
            modules[file or "(no module)"] += 1
        elif "rule/own-building" in cases:
            state = "fictional"
        elif direct:
            state = "reading"
        elif any(b=="example" for _,_,b in items):
            state = "comparison"
        else:
            state = "rule"
        row = summary[group]
        row["records"] += 1
        row[state] += 1
        row["no_place"] += "place" in gaps
        row["no_look"] += "look" in gaps
        row["place_and_look"] += not gaps
        # Keep photos, file URLs and service addresses out of the report.
        entries.append((key,group,state,gaps,name or kind or "",file or "",sorted(items)))
    return dict(summary=summary,areas=dict(areas.most_common()),modules=dict(modules.most_common()),
                sources=[(s,*titles[s]) for s in sources],entries=entries)


def write(data,folder=OUT):
    folder.mkdir(parents=True,exist_ok=True)
    template = Path(__file__).with_name("source-review.html").read_text("ascii")
    encoded = json.dumps(data,separators=(",",":"),ensure_ascii=True)
    (folder/"sources.html").write_text(template.replace("<!--DATA-->",encoded.replace("<","\\u003c")),encoding="ascii")
    (folder/"sources.json").write_text(json.dumps({k:v for k,v in data.items() if k not in ("entries","sources")},
                                                 indent=2)+"\n",encoding="ascii")


def main():
    sys.path.insert(0,str(references.ROOT/"tools/workflow"))
    import service
    def query(sql):
        return service.query(sql,map_name=references.MAP)[0]["rows"]
    if query("select id,project from scenes")!=[[references.MAP,references.PROJECT_ID]]:
        raise ValueError("Select the persistent project map before checking its objects")
    labels = query("select id,title,kind from sources where id not like '%fable%'")
    links = query("select object,source,tells,basis from object_sources where object not like '%fable%'")
    nodes = {i:(k,n,f) for i,k,n,f in query("select id,kind,name,module from nodes where id not like '%fable%'")}
    data = coverage(set(references.ids()),nodes,links,labels)
    write(data)
    for role,row in data["summary"].items():
        print(role,dict(row))
    print("Unrecorded by area",data["areas"])


if __name__=="__main__":
    main()

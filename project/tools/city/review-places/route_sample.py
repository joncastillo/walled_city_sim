"""Make a private test of whether a title alone suggests the reviewed extraction task."""
from collections import defaultdict
import json

from packet import OUT, PICTURES, read

LABELS = {
    "01":"Fuk Tak shrine, incense, offerings and altar",
    "02":"Tai Chang Street, public standpipe, well, collecting water",
    "03":"Yamen, courtyard compound, old people's centre, historic school, cannons",
    "04":"Tin Hau and other temple buildings",
    "05":"Power, pipes, drains, refuse and water supply equipment",
    "06":"Rooftops, roof huts, aerials and roof activities",
    "07":"Profiles tied to a named person, premises or disputed address",
    "08":"Outside streets, edges, open ground and aerial views of the city",
    "09":"Street life, alleys, stairs, entrances, deliveries, patrols and signs",
    "10":"Trades, workplaces, factories, shops, restaurants and food preparation",
    "11":"Households, interiors, living rooms, musicians and family activities",
}


def cases(data):
    tasks,rows,views = data
    groups = defaultdict(list)
    for r in rows:
        if r["purpose"] in PICTURES:
            groups[r["view"]].append(r)
    by_title = defaultdict(set)
    for group in groups.values():
        owners = {r["task"] for r in group}
        if len(owners)!=1:
            continue
        task = owners.pop()
        if task not in tasks:
            raise ValueError("Unknown assignment")
        texts = [views[r["source"]]["name"].partition(" / ")[2].strip() for r in group if r["source"] in views]
        if texts and texts[0]:
            by_title[texts[0]].add(task.split("/")[1][:2])
    return [dict(text=text,label=next(iter(labels))) for text,labels in sorted(by_title.items()) if len(labels)==1]


if __name__=="__main__":
    sample = cases(read())
    path = OUT/"route-sample.json"
    path.write_text(json.dumps(dict(labels=LABELS,cases=sample),indent=2),encoding="ascii")
    print(len(sample),"distinct review titles in",path)

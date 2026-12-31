"""Bring estimated roofs level with their neighbours, so that people can walk from roof to roof.

    python -B roof_levels.py          writes survey/city/roof-levels.json
    python -B roof_levels.py --test   hides each photographed height in turn and prints the miss

Residents and photographs say that roofs met at about the same level, or with a step of knee to waist height. Our estimates
are 3 m or more out, which made steps that nobody could climb. Heights read from photographs do not move, and nor do
huts and sheds. Every other roof may move, and pays for it: a sure reading costs more to move than a guess. A step between
two roofs also costs, more for a long shared wall than for a short one. The cheapest set of heights joins neighbours
into level groups and leaves a step only where the readings are strong.
"""
import json
import random
import sys

import numpy as np
import shapely as sh

from plan import WORLD, lots, ring
from shells import SCULPTURE, class_height, reading

PULL = .3           # what a metre of step costs along a metre of shared wall
SURE = dict(sculpture=1,film=.8,tower=.25,edge=.25)     # huts, sheds and named exceptions stay as they are
PHOTOS = {"two views","street elevation"}
LANE = 2.2          # metres: people laid planks over a gap this wide
ACROSS = .5         # a lane between two roofs pulls half as hard as a shared wall
MOST = 6.4          # metres: no roof moves further than the worst miss of the film heights
# Knee to waist, as beside the children in City of Darkness, pp. 202-207. The shares are an estimate.
STEPS = [(0,5),(.3,2),(.45,2),(.6,2),(.9,1)]
OUT = WORLD/"survey/city/roof-levels.json"


def joints(keys):
    """Pairs of lots that share a wall or face each other over a narrow lane, and how many metres of it."""
    shapes = [ring(lots[k]["at"]) for k in keys]
    tree = sh.STRtree(shapes)
    for i,j in zip(*map(list,tree.query(shapes,predicate="dwithin",distance=LANE))):
        if i < j:
            reach = max(.16,shapes[i].distance(shapes[j])/2+.08)
            shared = shapes[i].buffer(reach).intersection(shapes[j].buffer(reach)).area/reach/2
            if shared > .4:
                yield i,j,min(shared,12)*(1 if reach < .2 else ACROSS)


def level(start, cost, fixed, pairs, rounds=25):
    a,b,shared = (np.array(c) for c in zip(*pairs))
    cost = np.where(fixed,1e7,cost)
    h,n = start.copy(),len(start)
    for _ in range(rounds):
        # Solve again and again with weights that turn a squared step into a plain one.
        pull = PULL*shared/np.sqrt((h[a]-h[b])**2+1e-4)
        system = np.diag(cost.astype(float))
        np.add.at(system,(a,a),pull)
        np.add.at(system,(b,b),pull)
        np.add.at(system,(a,b),-pull)
        np.add.at(system,(b,a),-pull)
        h = np.linalg.solve(system,cost*start)
    return h


def gather():
    rows = {k:reading(k,ring(r["at"])) for k,r in lots.items()}
    rows = {k:r for k,r in rows.items() if r[0] in SURE or r[0] in PHOTOS or r[0] == "trace"}
    keys = sorted(rows)
    return keys,rows,list(joints(keys))


def test(keys, rows, pairs):
    start = np.array([rows[k][1] for k in keys])
    cost = np.array([SURE.get(rows[k][0],1) for k in keys])
    fixed = np.array([rows[k][0] not in SURE for k in keys])
    found = {"park model":[],"guess":[]}
    for i,k in enumerate(keys):
        if rows[k][0] not in PHOTOS:
            continue
        h,w,f = start.copy(),cost.copy(),fixed.copy()
        known,f[i] = k in SCULPTURE,False
        h[i],w[i] = (SCULPTURE[k]["height"],1) if known else (class_height(k,ring(lots[k]["at"]))[1],.25)
        found["park model" if known else "guess"].append((abs(h[i]-start[i]),abs(level(h,w,f,pairs)[i]-start[i])))
    return {name:dict(lots=len(v),medianBefore=round(float(np.median([a for a,_ in v])),2),
                      medianAfter=round(float(np.median([b for _,b in v])),2),
                      meanBefore=round(float(np.mean([a for a,_ in v])),2),
                      meanAfter=round(float(np.mean([b for _,b in v])),2)) for name,v in found.items()}


def main():
    keys,rows,pairs = gather()
    if "--test" in sys.argv:
        print(json.dumps(test(keys,rows,pairs),indent=1))
        return
    fixed = np.array([rows[k][0] not in SURE for k in keys])
    h = level(np.array([rows[k][1] for k in keys]),np.array([SURE.get(rows[k][0],1) for k in keys]),fixed,pairs)
    out = {}
    for i,k in enumerate(keys):
        if fixed[i]:
            continue
        _,was,lo,hi = rows[k]
        step = random.Random("step "+k).choices(*zip(*STEPS))[0]
        new = min(max(float(h[i]),was-MOST)+step,was+MOST)
        out[k] = dict(was=round(was,2),height=round(min(max(new,lo),hi),2))
    record = dict(units="metres above local street level",status="estimated",
                  rule="Estimated roofs drawn level with their neighbours, then small steps. Photographed heights do not move.",
                  check=test(keys,rows,pairs),lots=out)
    OUT.write_text(json.dumps(record,indent=1)+"\n",encoding="ascii",newline="\n")
    moved = [abs(r["height"]-r["was"]) for r in out.values()]
    print(len(out),"roofs, median move",round(float(np.median(moved)),2),"largest",round(max(moved),2))


if __name__ == "__main__":
    main()

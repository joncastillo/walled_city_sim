"""Inspect the persistent scene, preview the next wave or save a guarded change."""
import argparse
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
sys.path[:0] = [str(ROOT/"tools/workflow"),str(HERE.parent),str(HERE.parent/"review-places")]

from areas.store import Database, scratch
from inventory import SCENE
import queue_map
import coordinator


def parser():
    p = argparse.ArgumentParser(description=__doc__)
    cmd = p.add_subparsers(dest="command",required=True)
    grow = cmd.add_parser("expand",help="Resume the current wave or add a few adjoining lots")
    grow.add_argument("--count",type=int,default=3)
    grow.add_argument("--from-area")
    grow.add_argument("--surrounding",help="Open an exterior scope by its exact ID")
    choice = grow.add_mutually_exclusive_group()
    choice.add_argument("--offline",action="store_true",help="Preview a first wave from the local verified inventory")
    choice.add_argument("--apply",action="store_true",help="Record the preview in the scene database")
    cmd.add_parser("status",help="Show pending work in priority order")
    cmd.add_parser("board",help="Write a private checklist with evidence links and available game captures")
    cmd.add_parser("retirement",help="Count shared source and asset dependencies without modifying the old scene")
    one = cmd.add_parser("show",help="Show one area's evidence and complete stage record")
    one.add_argument("area")
    ls = cmd.add_parser("list",help="Find an area, route or exterior site")
    ls.add_argument("text",nargs="?",default="")
    ls.add_argument("--kind")
    coordinator.commands(cmd)
    return p


def run(args,db):
    if db.map_name is not None and db.map_name!=SCENE:
        raise ValueError("Use the persistent database for this map")
    if args.command=="expand":
        return queue_map.expand(scratch() if args.offline else db,args.apply,args.count,args.from_area,args.surrounding)
    h,rows = db.snapshot(SCENE)
    if not h:
        raise ValueError("Preview the first wave with expand")
    if args.command=="retirement":
        from retirement import report
        return report(db)
    if args.command=="status":
        return dict(scene=SCENE,wave=h["wave"],focus=h["anchor"],**queue_map.brief(rows))
    if args.command=="board":
        import board
        return board.publish(db,h,rows)
    if args.command=="show":
        if args.area not in rows:
            raise ValueError("Choose an indexed area ID from list")
        return rows[args.area]
    if args.command=="list":
        for_area = []
        for name,r in rows.items():
            scope = r["record"]["scope"]
            if args.kind and args.kind!=scope["kind"]:
                continue
            title = scope.get("name") or scope.get("route") or ""
            if args.text.lower() in (name+" "+title).lower():
                for_area.append(dict(area=name,kind=scope["kind"],name=title,state=r["state"]))
        return sorted(for_area,key=lambda r:r["area"])
    return coordinator.command(args,db,rows)


if __name__=="__main__":
    try:
        print(json.dumps(run(parser().parse_args(),Database(map_name=SCENE)),indent=2,ensure_ascii=True))
    except (ValueError,FileNotFoundError,KeyError,TypeError) as exc:
        raise SystemExit(str(exc)) from None

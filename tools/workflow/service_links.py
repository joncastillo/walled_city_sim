"""Follow power, water, gas and drains from the street to each lamp and tap.

    python tools/workflow/service_links.py [--map NAME] off PART [PART ...]   what stops when these are switched off
    python tools/workflow/service_links.py cuts PART             every switch or valve that stops this part
    python tools/workflow/service_links.py tree PART [DEPTH]     everything after this part, as a tree

A part works when it is on and each service it needs arrives from at least one source.
So fuses and valves in series each stop everything after them, and a second source keeps things going.
A drain runs the other way: a toilet needs a clear pipe below it.
"""
from collections import Counter, defaultdict, deque
import json
import sys

COLUMNS = ("id","kind","home","action","state","stores","basis")


class Links:
    def __init__(self, parts, feeds, flips=()):
        self.parts = {p["id"]:p for p in parts}
        self.needs = defaultdict(lambda:defaultdict(set))     # part -> service -> sources
        self.after = defaultdict(set)                         # source -> (part, service)
        self.switches = defaultdict(set)                      # lamp -> switches
        for part,service,source in feeds:
            self.needs[part][service].add(source)
            self.after[source].add((part,service))
        for lamp,switch in flips:
            self.switches[lamp].add(switch)
        known = set(self.parts)
        used = {*self.needs,*self.after,*self.switches,*(s for row in self.switches.values() for s in row)}
        if used-known:
            raise ValueError("Unknown parts: "+", ".join(sorted(used-known)[:5]))

    def working(self, off=(), flipped=(), stored=True):
        """IDs that work. With stored=False the roof tanks have run dry."""
        off,flipped = set(off),set(flipped)
        for name in off|flipped:
            if name not in self.parts:
                raise ValueError("Unknown part: "+name)
        waiting = {p:set(n) for p,n in self.needs.items()}
        on = {p for p,row in self.parts.items() if (row["state"] or row["action"] == "flip") and p not in off}
        for lamp,switches in self.switches.items():
            up = sum(self.parts[s]["state"]^(s in flipped) for s in switches)
            if up%2 == 0:
                on.discard(lamp)
        # Start at the sources and move outwards, so a loop of pipes cannot feed itself.
        ready = deque(p for p in on if not waiting.get(p) or stored and self.parts[p]["stores"])
        live = set(ready)
        while ready:
            for part,service in self.after.get(ready.popleft(),()):
                waiting[part].discard(service)
                if part in on and part not in live and not waiting[part]:
                    live.add(part)
                    ready.append(part)
        return live

    def stops(self, *off, stored=True):
        """What stops working, without the parts that were switched off."""
        return self.working(stored=stored)-self.working(off,stored=stored)-set(off)

    def cuts(self, part):
        """Every switch, fuse or valve before this part that stops it alone, nearest first."""
        seen,queue,found = {part},deque([part]),[]
        while queue:
            for sources in self.needs.get(queue.popleft(),{}).values():
                for source in sorted(sources-seen):
                    seen.add(source)
                    queue.append(source)
                    if self.parts[source]["action"] == "cut":
                        found.append(source)
        return [s for s in found if part in self.stops(s,stored=False)]

    def tree(self, top, depth=6, most=8):
        """Lines of text: what this part supplies, and what that supplies. A lamp hangs from its switches."""
        lines,seen = [],set()
        def children(name):
            lamps = {lamp for lamp,switches in self.switches.items() if name in switches}
            direct = {p for p,_ in self.after.get(name,()) if p not in self.switches}
            return sorted(lamps|direct,key=lambda p:(self.parts[p]["kind"],p))
        def walk(name, level):
            again = name in seen
            seen.add(name)
            row = self.parts[name]
            note = " (estimated)" if row["basis"] == "estimated" else ""
            lines.append("  "*level+f"{row['kind']}: {name}{note}"+(" (see above)" if again and children(name) else ""))
            if again or level >= depth:
                return
            below = children(name)
            for child in below[:most]:
                walk(child,level+1)
            if len(below) > most:
                lines.append("  "*(level+1)+f"and {len(below)-most} more")
        if top not in self.parts:
            raise ValueError("Unknown part: "+top)
        walk(top,0)
        return lines


def read(service,map_name=None):
    target = {"map_name":map_name} if map_name else {}
    parts,feeds,flips = service.query(f"select {','.join(COLUMNS)} from service_parts;"
        "select part,service,source from service_feeds;select lamp,switch from service_flips",**target)
    return Links([dict(zip(COLUMNS,row)) for row in parts["rows"]],feeds["rows"],flips["rows"])


def main():
    import service

    argv = sys.argv[1:]
    target = None
    if argv[:1]==["--map"] and len(argv)>=2:
        target,argv = argv[1],argv[2:]
        if not target:
            raise SystemExit("Select a map ID")
    if len(argv) < 2 or argv[0] not in ("off","cuts","tree"):
        raise SystemExit(__doc__)
    links,names = read(service,target),argv[1:]
    if argv[0] == "tree":
        print("\n".join(links.tree(names[0],int(names[1]) if len(names) > 1 else 6)))
        return
    if argv[0] == "cuts":
        print(json.dumps(links.cuts(names[0]),indent=1))
        return
    now,later = links.stops(*names),links.stops(*names,stored=False)
    kinds = lambda rows:dict(Counter(links.parts[p]["kind"] for p in rows).most_common())
    print(json.dumps(dict(stops_now=kinds(now),stops_when_tanks_are_empty=kinds(later),
                          homes=len({links.parts[p]["home"] for p in later if links.parts[p]["home"]}),
                          examples=sorted(later)[:12]),indent=1))


if __name__ == "__main__":
    main()

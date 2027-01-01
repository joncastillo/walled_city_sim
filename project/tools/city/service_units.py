"""Keep a unit's location separate from the board that carries its meter."""
from collections import Counter, defaultdict
from dataclasses import dataclass

from roof_clearance import reviewed
from services import flats
from shells import Model


@dataclass(frozen=True)
class Slot:
    meter: str
    board: str
    slot: int
    lot: str | None
    level: int | None
    number: int | None

    @property
    def box(self):
        return self.meter.replace("/meters","/fuse-box")

    def row(self):
        return (self.meter,self.board,self.slot,self.lot,self.level,self.number)


def assignments(boards):
    """Mirror services.meters. Lower floors first, then local units before tenants from the other buildings.

    Board IDs and the slot labels are stable even where a taller neighbour
    uses the last row or one storey is split between two boards.
    """
    model = Model()
    by_floor = defaultdict(list)
    occupied = Counter()
    guest_names = set()
    for board in boards:
        host = board["lot"]
        for level,n in board["serves"]:
            occupied[host,level] += n
        for guest in board["also"]:
            if guest in guest_names:
                raise ValueError("Duplicate shared board "+guest)
            guest_names.add(guest)
            if not reviewed(guest):
                continue
            counts = flats(guest,model.buildings[guest],model.roofs[guest].area)
            for floor,n in enumerate(counts[1:],1):
                by_floor[host,min(floor,board["rows"])].extend((guest,floor,i+1) for i in range(n))
    used = Counter()
    seen = set()
    for board in boards:
        name,host = board["id"],board["lot"]
        local = occupied[host,0]
        if not local:
            raise ValueError("Missing ground count for "+name)
        at = 0
        for level,n in board["serves"]:
            key = host,level
            guests = by_floor[key]
            if local+len(guests)>occupied[key]:
                raise ValueError("Missing meter positions on "+name)
            for i in range(n):
                at += 1
                j = used[key]
                used[key] += 1
                if j<local:
                    target = (host,level,j+1)
                elif j-local<len(guests):
                    target = guests[j-local]
                else:
                    # Retain occupied slots outside the review without assigning an address.
                    target = (None,None,None)
                if target[0] is not None:
                    if target in seen:
                        raise ValueError("More than one meter for "+str(target))
                    seen.add(target)
                yield Slot(f"{name}/{level}-{i+1}",name,at,*target)
    if used!=occupied:
        raise ValueError("Incomplete meter allocation")

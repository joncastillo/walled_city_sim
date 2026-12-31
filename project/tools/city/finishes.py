"""Wall colours of the city: the older wall, and the storeys that were added on top of it later.

survey/city/fronts.json holds what the photographs show. A building that no photograph shows gets an
estimate, drawn from the same readings so the city has the same share of added storeys.
"""
import random

from plan import read

FRONTS = read("fronts")["lots"]
CLEAR = [v for v in FRONTS.values() if v[0] != "air"]
# Cement and paint seen on the readings. A pink or turquoise wall is rare, so it is not repeated by guesswork.
WALLS = [v[1] for v in FRONTS.values() if v[1] not in ("#d6b0a9","#e0ddd6")]
ADDED = [(n,color) for v in CLEAR for n,color in v[2] if color != "#4fae97"]
MOST = max(sum(n for n,_ in v[2]) for v in FRONTS.values())
LEAST = 6             # rows of windows. A lower building was not worth building up again, an estimate


def finishes(rows_by_lot):
    """One row per building: rows is how many storeys of windows it has above the street storey."""
    for lot,rows in sorted(rows_by_lot.items()):
        if lot in FRONTS:
            photo,base,top = FRONTS[lot]
            basis = "photo"
        else:
            dice = random.Random(lot)
            base,basis = dice.choice(WALLS),"estimate"
            plain = sum(not v[2] for v in FRONTS.values())/len(FRONTS)
            top = [] if rows < LEAST or dice.random() < plain else [dice.choice(ADDED)]
        top = [[n,color] for n,color in top]
        yield dict(id=f"building/{lot}/added-storeys" if top else f"building/{lot}/walls",lot=lot,basis=basis,base=base,
                   top=top)

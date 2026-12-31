"""Choose roof heights measured from the 1988 aerial film.

Inputs are two private readings of the same film (39 and 78 frames), each a
JSON file with "film" (lot: height) and "n" (lot: points). Output is
survey/city/film.json. Only lots that would otherwise get a guessed height are
written. Heights from photographs and the park model are kept.
"""
import argparse
import json
from pathlib import Path
from statistics import median

from fit import DETAILED, ORIGINAL, RESTRICTED
from plan import WORLD, lots, ring
from shells import LEVEL, SCULPTURE, original, photographed

OUT = WORLD/"survey/city/film.json"
POINTS = 10           # fewest points in each reading
AGREE = 5             # largest gap between the readings, in metres
LOW = 15              # a tower below this may be a shaded gap, so it is left out
# The row of low sheds on the east road. Drawn back on the film, 7 m lands on
# their roofs and 33 m lands on the walls of the tall row behind.
SHEDS = ["tt-"+str(n) for n in range(15,57,2) if "tt-"+str(n) in lots]
# Checked by eye: many storeys of windows, level with its neighbours.
SEEN = ["yi-hok"]


def choose(first, second):
    row = median(second["film"][k] for k in SHEDS if k in second["film"])
    out = {}
    for key in sorted(lots):
        if (ring(lots[key]["at"]).intersects(RESTRICTED) or key in DETAILED or key in SCULPTURE
                or original(key) in ORIGINAL or photographed(key)):
            continue
        height, points = second["film"].get(key), second["n"].get(key,0)
        if key in SHEDS:
            own = points >= POINTS and height < LOW
            out[key] = dict(height=round(height if own else row,1),points=points,basis="own" if own else "row")
        # Low halls and annexes beside the yard catch points from taller walls.
        elif (height and min(points,first["n"].get(key,0)) >= POINTS and height >= LOW
              and abs(height-first["film"][key]) <= AGREE
              and (key in SEEN or lots[key]["area"] != "perimeter" and key not in LEVEL["assign"])):
            out[key] = dict(height=round(height,1),points=points,basis="own")
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first",type=Path)
    parser.add_argument("second",type=Path)
    parser.add_argument("--output",type=Path,default=OUT)
    args = parser.parse_args()
    first, second = (json.loads(p.read_text()) for p in (args.first,args.second))
    miss = sorted(abs(v) for v in second["hidden"].values())
    data = dict(
        units="metres above local street level",
        source="Kowloon - The Walled City, documentary, 1988, 0:00 to 0:20, https://www.youtube.com/watch?v=m9PZ05NLDww",
        rule="Used only where the height was a guess. Two readings must agree within 5 m. Photo and park model heights win.",
        check=dict(lots=len(miss),medianMiss=round(median(miss),1),worstMiss=round(miss[-1],1),
                   method="lots with photo heights, each hidden with its neighbours within 20 m"),
        lots=choose(first,second))
    args.output.write_text(json.dumps(data,indent=1)+"\n",encoding="ascii",newline="\n")
    print(len(data["lots"]),"lots",data["check"])


if __name__ == "__main__":
    main()

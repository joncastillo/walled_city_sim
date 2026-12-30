"""Freeze a small example of the layout without packaging the working archive.

Pass the directory of a checkout with the resident-plan survey. All other
details added by build_study.py are illustrations of the method.
"""
import json
from pathlib import Path
import sys


def example(checkout):
    sys.path.insert(0, str(checkout / "project/tools/city"))
    from oblique import reading
    from plan import lots, entrances, SCALE

    group = []
    for key in ("sai-9-5", "lung-chun-160", "lung-chun-158", "lung-chun-156-154", "lung-chun-152-150"):
        parcel = lots[key]
        roof = reading(key)
        doors = [entrances[d] for d in parcel["entrances"]]
        group.append(dict(key=key, outline=parcel["at"], height=roof["height"], range=roof["limits"],
                          floors=roof["storeys"], rim=roof["parapet"],
                          doors=[dict(id=d["id"], point=d["at"], edge=d["edge"]) for d in doors],
                          rooms=[dict(at=a["uv"], rise=a["rise"]) for a in roof["additions"]]))
    return dict(metresPerPixel=SCALE, parcels=group)


if __name__ == "__main__":
    checkout = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[3]
    Path(__file__).with_name("study.json").write_text(
        json.dumps(example(checkout), separators=(",", ":")) + "\n", encoding="ascii", newline="\n")

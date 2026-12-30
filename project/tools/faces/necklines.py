"""Build the strip of triangles between each open neckline and shirt. Run after changing a cast GLB."""
from pathlib import Path
import json
import numpy as np
from metahuman import glb

PEOPLE = Path(__file__).resolve().parents[2] / "components/characters/people"
CAST = {"crowd": ["clerk", "elder", "porter"], "people": ["barber", "keeper"], "clinic": ["boy", "patient"]}


def part(doc, buf, name):
    node = next(node for node in doc["nodes"] if node.get("name") == name)
    primitive = doc["meshes"][node["mesh"]]["primitives"][0]
    points = glb.values(doc, buf, primitive["attributes"]["POSITION"])
    faces = glb.values(doc, buf, primitive["indices"]).reshape(-1, 3)
    return points, faces


def border(points, triangles, base):
    # Weld coincident UV seams, but keep the original indices at the two ends of every edge.
    ids = np.unique(points.round(5), axis=0, return_inverse=True)[1].ravel()
    edges = np.concatenate([triangles[:, [i, (i + 1) % 3]] for i in range(3)])
    _, first, count = np.unique(np.sort(ids[edges], axis=1), axis=0, return_index=True, return_counts=True)
    candidates = {}
    for a, b in edges[first[count == 1]]:
        x, y, _ = points[a]
        if abs(x) < .12 and base - .085 < y < base + .154:
            candidates[ids[a]] = (int(a), int(b))
    loops = []
    while candidates:
        here = start = next(iter(candidates))
        loop = []
        while here in candidates:
            a, b = candidates.pop(here)
            loop.append([a, b])
            here = ids[b]
        if here == start and len(loop) >= 30:
            loops.append(loop)
    return max(loops, key=len)


def bridge(head, shirt):
    h, t = head[0], shirt[0]
    bottom = h[:, 1].min()
    neck = border(*head, bottom)
    top = [edge[::-1] for edge in reversed(border(*shirt, bottom))]
    # Start at the front of the throat. Both rings turn the same way, but
    # they can have different numbers of vertices and different slopes.
    def start(loop, points):
        at = min(range(len(loop)), key=lambda i: points[loop[i][0], 2] + abs(points[loop[i][0], 0]))
        return loop[at:] + loop[:at]

    neck, top = start(neck, h), start(top, t)
    i = j = 0
    strip = []
    while i < len(neck) or j < len(top):
        a, b = neck[i % len(neck)]
        c, d = top[j % len(top)]
        if j == len(top) or (i < len(neck) and np.linalg.norm(h[b] - t[c]) <= np.linalg.norm(h[a] - t[d])):
            strip.append([b, a, ~c])
            i += 1
        else:
            strip.append([~c, ~d, a])
            j += 1
    assert len(strip) == len(neck) + len(top)
    return dict(head=len(h), shirt=len(t), triangles=strip)


if __name__ == "__main__":
    rings = {}
    for filename, names in CAST.items():
        doc, buf = glb.read(PEOPLE / (filename + ".glb"))
        for name in names:
            rings[name] = bridge(part(doc, buf, name + "Head"), part(doc, buf, name + "Top"))
            print(name, len(rings[name]["triangles"]))
    (PEOPLE / "necklines.json").write_text(json.dumps(rings, separators=(",", ":")) + "\n", encoding="ascii")

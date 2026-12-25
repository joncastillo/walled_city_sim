"""Cut the hair off a photo head made with the hair on, as its own part.

python hair.py template-folder fit-folder haired-shape.glb haired-portrait-white.png face_landmarker.task out.ply

The haired head is brought to the fitted head by the face points both share. What stands clear of the fitted
(shaved) head around the scalp is hair. The part is written as it is, dense; hair_build.py thins it."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree

folder, fit, shape_path, portrait, landmarker, out_path = [Path(a) for a in sys.argv[1:7]]
clear = float(sys.argv[7]) if len(sys.argv) > 7 else .003

# wrap.py already knows how to place a photo head from its portrait; its report holds the placing.
with tempfile.TemporaryDirectory() as scratch:
    subprocess.run([sys.executable, str(Path(__file__).with_name('wrap.py')), str(folder), str(shape_path), str(portrait), str(landmarker), scratch], check=True, capture_output=True)
    placing = json.load(open(Path(scratch) / 'wrap.json'))['portrait']
raw = trimesh.load(shape_path, force='mesh', process=False)
labels = trimesh.graph.connected_component_labels(raw.face_adjacency, node_count=len(raw.faces))
haired = trimesh.Trimesh(raw.vertices[:, [0, 2, 1]] * [1, -1, 1], raw.faces[labels == np.bincount(labels).argmax()], process=False)
haired.remove_unreferenced_vertices()
points = placing['scale'] * haired.vertices @ np.array(placing['turn']).T + placing['shift']

data = np.load(folder / 'template.npz')
groups = json.load(open(folder / 'groups.json'))
fitted = np.load(fit / 'fitted.npy')
skin = np.zeros(len(fitted), bool)
skin[groups['body']] = True
skin[groups['HelperGeometry']] = False
skin[groups['JointCubes']] = False
head = trimesh.Trimesh(fitted, data['tris'][skin[data['tris']].all(1)], process=False)
samples, face = head.sample(800000, return_index=True)
normals = head.face_normals[face]
distance, nearest = cKDTree(samples).query(points, workers=-1)
above = ((points - samples[nearest]) * normals[nearest]).sum(1)
# Hair grows from the scalp, and may hang a few centimetres past its edge over the brow, ears and nape.
scalp = fitted[groups['scalp']]
from_scalp = cKDTree(scalp).query(points, workers=-1)[0]
ears = fitted[groups['ears']]
near_ear = cKDTree(ears).query(points, workers=-1)[0] < .012
is_hair = (above > clear) & (from_scalp < .035 + above) & ~near_ear
keep = is_hair[haired.faces].all(1)
part = trimesh.Trimesh(points, haired.faces[keep], process=False)
part.remove_unreferenced_vertices()
# Loose crumbs are dropped.
piece = trimesh.graph.connected_component_labels(part.face_adjacency, node_count=len(part.faces))
sizes = np.bincount(piece)
big = np.nonzero(sizes > .02 * len(part.faces))[0]
part = trimesh.Trimesh(part.vertices, part.faces[np.isin(piece, big)], process=False)
part.remove_unreferenced_vertices()
part.export(out_path)
print(f'hair: {len(part.faces)} faces in {len(big)} pieces, stands up to {above[is_hair].max() * 1000:.0f} mm off the scalp, median {np.median(above[is_hair]) * 1000:.0f} mm')

"""Move a portrait's features onto the places the shaped head has them, before head.py paints it on.
python line_up.py folder name face_landmarker.task
The folder holds <name>-cut.png, and from a first run: new.png and new.json (look.py), clay.png and clay.png.json
(clay.py). Writes <name>-cut-fit.png; give that to head.py. head.py lays the portrait's box on the mesh's box, so a
painted nose can land below the shaped one, which flattens it after fit.py."""
import sys, json, numpy as np, mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision
from PIL import Image
here, name, task = sys.argv[1:]
finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=task), num_faces=1, min_face_detection_confidence=.2))
def marks(name):
    a = Image.open(f'{here}/{name}.png').convert('RGBA'); w = Image.new('RGBA', a.size, (128,128,128,255)); w.alpha_composite(a)
    found = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(w.convert('RGB'))))
    if not found.face_landmarks: raise SystemExit('no face in ' + name)
    return np.array([[p.x*1000, p.y*1000] for p in found.face_landmarks[0]])
FACE = [33,133,263,362,70,105,334,300,168,1,2,129,358,61,291,0,17,152,172,397]
painted, shaped = marks('new')[FACE], marks('clay')[FACE]
V = json.load(open(f'{here}/new.json'))['new']
cut = np.asarray(Image.open(f'{here}/{name}-cut.png').convert('RGB')); h, w = cut.shape[:2]
ys, xs = np.nonzero(cut.min(axis=2) < .96*255)
# head.py lays the subject's box on the mesh's box.
box = json.load(open(f'{here}/clay.png.json')); lo, hi = box['lo'], box['hi']
def to_cut(p):
    s = V['size']/1000
    X = V['mid'][0] + (p[:,0]-500)*s; Z = V['mid'][2] - (p[:,1]-500)*s
    u = xs.min() + (X-lo[0])/(hi[0]-lo[0])*(xs.max()-xs.min())
    v = ys.min() + (Z-lo[2])/(hi[2]-lo[2])*(ys.max()-ys.min())   # counted from the bottom
    return np.stack([u, h-1-v], 1)
src, dst = to_cut(painted), to_cut(shaped)
edge = np.array([[x, y] for x in (0, w/2, w) for y in (0, h/2, h) if not (x == w/2 and y == h/2)] + [[w*.3, h*.1], [w*.7, h*.1]])
src, dst = np.vstack([src, edge]), np.vstack([dst, edge])
# Thin plate from each place in the new picture to the place to take it from.
K = lambda a, b: np.linalg.norm(a[:,None]-b[None], axis=2)
A = np.hstack([np.ones((len(dst),1)), dst])
M = np.block([[K(dst,dst)+np.eye(len(dst))*20, A], [A.T, np.zeros((3,3))]])
W = np.linalg.solve(M, np.vstack([src-dst, np.zeros((3,2))]))
gy, gx = np.mgrid[0:h, 0:w]; p = np.stack([gx.ravel(), gy.ravel()], 1).astype(float)
out = np.concatenate([p[i:i+100000] + K(p[i:i+100000], dst) @ W[:len(dst)] + np.hstack([np.ones((len(p[i:i+100000]),1)), p[i:i+100000]]) @ W[len(dst):] for i in range(0, len(p), 100000)])
sx = np.clip(np.rint(out[:,0]), 0, w-1).astype(int); sy = np.clip(np.rint(out[:,1]), 0, h-1).astype(int)
Image.fromarray(cut[sy, sx].reshape(h, w, 3)).save(f'{here}/{name}-cut-fit.png')

"""Matching points on a game head and a photo head, found by MediaPipe, for fit.py.
python marks.py folder face_landmarker.task [ears.json] ; the folder holds the look.py renders."""
import json, sys
from pathlib import Path
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision
from PIL import Image

here, task = Path(sys.argv[1]), sys.argv[2]
FACE = [33, 133, 159, 145, 263, 362, 386, 374, 70, 105, 107, 336, 334, 300, 168, 1, 2, 129, 358,
        61, 291, 0, 13, 14, 17, 152, 172, 397, 136, 365, 234, 454, 127, 356, 10, 67, 297]
finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=BaseOptions(model_asset_path=task), num_faces=1, min_face_detection_confidence=.2))

def look(name):
    picture = Image.open(here / (name + '.png')).convert('RGBA')
    white = Image.new('RGBA', picture.size, (128, 128, 128, 255))
    white.alpha_composite(picture)
    found = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(white.convert('RGB'))))
    if not found.face_landmarks:
        raise SystemExit('no face in ' + str(here / name))
    at = [(p.x * 1000, p.y * 1000) for p in found.face_landmarks[0]]
    top = np.nonzero(np.asarray(picture)[:, 480:520, 3].max(axis=1) > 128)[0].min()
    return [at[i] for i in FACE] + [(500, float(top))]

base, new = look('base'), look('new')
pairs = [[*a, *b] for a, b in zip(base, new)]
chin = base[FACE.index(152)]
keep = [[chin[0] - 190, chin[1] + 90], [chin[0], chin[1] + 120], [chin[0] + 195, chin[1] + 90], [chin[0] - 200, chin[1] + 150], [chin[0] + 202, chin[1] + 150]]
ears = json.loads(Path(sys.argv[3]).read_text()) if len(sys.argv) > 3 else []
made = {**json.loads((here / 'base.json').read_text()), **json.loads((here / 'new.json').read_text()), 'pairs': pairs, 'keep': keep, 'side': ears}
(here / 'points.json').write_text(json.dumps(made))
print('marked', len(pairs))

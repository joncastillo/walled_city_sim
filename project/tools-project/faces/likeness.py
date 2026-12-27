"""Measure how closely a rendered face keeps the proportions of a portrait.

python likeness.py portrait.png render.png face_landmarker.task
Prints a score from 0 to 100 and the parts of the face that are furthest off."""
import json
import sys

import mediapipe as mp
import numpy as np
from PIL import Image

PARTS = dict(brows=[70, 63, 105, 66, 107, 336, 296, 334, 293, 300], eyes=[33, 133, 159, 145, 362, 263, 386, 374],
             nose=[1, 2, 98, 327, 168, 6, 197, 195, 5, 4], mouth=[61, 291, 0, 17, 13, 14, 37, 267, 84, 314],
             jaw=[152, 148, 377, 176, 400, 150, 379, 172, 397, 136, 365], cheeks=[50, 280, 205, 425, 123, 352, 116, 345])


def face_points(path, task):
    rgb = np.ascontiguousarray(np.asarray(Image.open(path).convert('RGB')))
    options = mp.tasks.vision.FaceLandmarkerOptions(base_options=mp.tasks.BaseOptions(model_asset_path=task), num_faces=1)
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as finder:
        found = finder.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
    if not found.face_landmarks:
        raise SystemExit(f'No face found in {path}')
    return np.array([[p.x * rgb.shape[1], p.y * rgb.shape[0]] for p in found.face_landmarks[0]])[:468]


a, b = face_points(sys.argv[1], sys.argv[3]), face_points(sys.argv[2], sys.argv[3])
# Lay the render's points over the portrait's with one scale, turn and shift, then measure what is left.
ca, cb = a.mean(0), b.mean(0)
u, s, vt = np.linalg.svd((a - ca).T @ (b - cb))
turn = u @ np.diag([1, np.sign(np.linalg.det(u @ vt))]) @ vt
laid = (b - cb) @ turn.T * (s.sum() / ((b - cb) ** 2).sum()) + ca
eyes_apart = np.linalg.norm(a[33] - a[263])
miss = np.linalg.norm(laid - a, axis=1) / eyes_apart
parts = {name: round(float(miss[index].mean()) * 100, 1) for name, index in PARTS.items()}
# No miss scores 100. A mean miss of 6 percent of the distance between the eyes scores 0.
# The stock template scores about 63 against any face, so only scores well above that show a match.
score = round(float(np.clip(1 - np.mean(list(parts.values())) / 6, 0, 1)) * 100, 1)
print(json.dumps(dict(score=score, miss_percent_of_eye_distance=parts)))

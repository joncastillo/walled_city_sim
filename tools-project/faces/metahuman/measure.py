# Find the eyes and chin on ortho.png with MediaPipe; add them to views.json in head units. python measure.py folder face_landmarker.task
import sys, json, numpy as np, mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision
here, task = sys.argv[1:]
finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=task), num_faces=1, min_face_detection_confidence=.2))
found = finder.detect(mp.Image.create_from_file(here + '/ortho.png')).face_landmarks
assert found, 'no face found on ortho.png'
p = np.array([[m.x, m.y] for m in found[0]])
v = json.load(open(here + '/views.json'))
unit = lambda q: [float((q[0] - .5) * v['span']), float(v['middle'] + (.5 - q[1]) * v['span'])]     # picture to head units: across, up
left, right, chin, crown = unit(p[468]), unit(p[473]), unit(p[152]), unit(p[10])
v.update(eye_distance=abs(left[0] - right[0]), eye_height=(left[1] + right[1]) / 2, eye_across=(left[0] + right[0]) / 2, chin=chin[1], forehead=crown[1])
json.dump(v, open(here + '/views.json', 'w'))
print(v)

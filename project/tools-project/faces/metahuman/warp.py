# Move a front portrait's features onto the places a rendered head has them.
#   python warp.py portrait.png head-front-render.png face_landmarker.task out-folder
# Writes warped.png (the portrait in the render's frame) and face-mask.png (white where the portrait is trusted).
import sys, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision
from scipy.interpolate import RBFInterpolator
portrait, render, task, out = sys.argv[1:]
finder = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=task), num_faces=1, min_face_detection_confidence=.2))
def marks(path):
    found = finder.detect(mp.Image.create_from_file(path)).face_landmarks
    assert found, 'no face found in ' + path
    return np.array([[m.x, m.y] for m in found[0]])          # 0..1 across and down
there, here = marks(portrait), marks(render)
SIZE, GRID = 2048, 96
# For every place in the render's frame, where is the same feature in the portrait? Smooth between the 478 face points.
field = RBFInterpolator(here, there, kernel='thin_plate_spline', smoothing=1e-5)
steps = (np.arange(GRID) + .5) / GRID
gx, gy = np.meshgrid(steps, steps)
coarse = field(np.stack([gx.ravel(), gy.ravel()], 1)).reshape(GRID, GRID, 2).astype(np.float32)
fine = cv2.resize(coarse, (SIZE, SIZE), interpolation=cv2.INTER_CUBIC)
picture = cv2.imread(portrait)
h, w = picture.shape[:2]
warped = cv2.remap(picture, fine[..., 0] * w, fine[..., 1] * h, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite(out + '/warped.png', warped)
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
mask = np.zeros((SIZE, SIZE), np.uint8)
cv2.fillPoly(mask, [np.round(here[OVAL] * SIZE).astype(np.int32)], 255)
soft = int(SIZE * .012) * 2 + 1
mask = cv2.GaussianBlur(cv2.erode(mask, np.ones((soft, soft), np.uint8)), (soft * 2 + 1, soft * 2 + 1), 0)
cv2.imwrite(out + '/face-mask.png', mask)
print('WARP eyes apart: portrait %.3f render %.3f' % (abs(there[468, 0] - there[473, 0]), abs(here[468, 0] - here[473, 0])))

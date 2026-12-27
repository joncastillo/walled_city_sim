"""A 40 s standing take for the barber's trunk: hips and chest shifting, turning and leaning as a lively talker does.
Generated with NVIDIA MotionBricks SOMA as noodle-takes.py does; only bob, lean, twist, roll and the side shift are kept,
as differences from their means, for salon-day.ts to lay under his standing work.
python tools-project/motion/barber-trunk.py soma.onnx skel.json world/kowloon/shops/barber/trunk.json
"""
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort

spec = importlib.util.spec_from_file_location('noodle_takes', Path(__file__).resolve().parent / 'noodle-takes.py')
takes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(takes)

SECONDS = 40.0
# [seconds, sideways, lean, turn, head]: the weight goes from one foot to the other and the chest follows.
KEYS = [(0, 0, .06, 0, 0), (2.4, .09, .02, .35, -.1), (4.2, .09, .16, .15, .2), (6.6, -.08, -.08, -.3, -.2),
        (8.4, -.1, .06, -.45, 0), (11, .02, .2, 0, .25), (13.4, .1, -.06, .4, -.25), (15.2, .07, .04, .2, 0),
        (18, -.09, .14, -.35, .2), (20.6, -.06, -.1, -.1, -.25), (22.6, .08, .05, .45, 0), (25, .1, .18, .1, .2),
        (27.6, -.04, 0, -.4, -.1), (30, -.1, .08, -.2, .1), (32.2, .05, -.08, .3, -.2), (35, .09, .12, .2, .15),
        (37.6, -.03, .03, -.15, 0), (SECONDS, 0, .06, 0, 0)]

if __name__ == '__main__':
    body = takes.generate.skeleton(sys.argv[2])
    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = False
    model = ort.InferenceSession(sys.argv[1], options, providers=['CPUExecutionProvider'])
    keys = [(float(t), (x, 0.0), 0.0, takes.B(lean, turn, head)) for t, x, lean, turn, head in KEYS]
    ends = [0.0, 0.0, 0.0]
    rows = np.array(takes.bake.bake(takes.take(model, body, keys), {'from': ends, 'keys': [{'at': ends}]}))
    # bob, lean, twist, roll, side shift
    out = rows[:-1][:, [3, 4, 5, 6, 0]]
    out -= out.mean(0)
    print(len(out), 'frames; ranges', np.round(out.max(0) - out.min(0), 3))
    Path(sys.argv[3]).write_text(json.dumps(np.round(out, 4).tolist(), separators=(',', ':')) + '\n')

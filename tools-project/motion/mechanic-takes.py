"""The cycle mechanic's body take: one 48 s loop, generated and baked as noodle-takes.py does.
python tools-project/motion/mechanic-takes.py soma.onnx skel.json world/kowloon/shops/bicycle/mechanic-takes.json
Positions are in the cycle shop's own metres; the bicycle under repair lies along x at z = 2.12, the counter is at -x.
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
B, facing, LOOP = takes.B, takes.facing, takes.LOOP

WHEEL, CRANK, COUNTER = (.4, 2.66), (.02, 2.68), (-.58, 2.38)
AT_WHEEL = facing(WHEEL, (.52, 2.12))
AT_CRANK = facing(CRANK, (.12, 2.12))
AT_COUNTER = facing(COUNTER, (-1.1, 2.3))
OUT = facing(CRANK, (-.1, 0))
TO_COUNTER, BACK = facing(CRANK, COUNTER), facing(COUNTER, CRANK)

mechanic = [
    (0.0, WHEEL, AT_WHEEL, B(.42, 0, .3, .1)), (2.0, WHEEL, AT_WHEEL, B(.36, -.15, .25, .08)),
    (3.8, WHEEL, AT_WHEEL, B(.68, .2, .1, .22)), (6.6, WHEEL, AT_WHEEL, B(.7, .24, .1, .23)),
    (8.4, WHEEL, AT_WHEEL, B(.45, 0, .35, .12)), (10.4, WHEEL, AT_WHEEL, B(.52, -.1, .4, .14)),
    (12.6, WHEEL, AT_WHEEL, B(.46, .05, .35, .12)), (14.6, WHEEL, AT_WHEEL, B(.34, .1, .25, .08)),
    (16.0, WHEEL, AT_WHEEL, B(-.04, 0, -.1)), (17.4, WHEEL, AT_WHEEL, B(-.14, .15, -.25)),
    (18.4, WHEEL, facing(WHEEL, COUNTER), B(.08)), (20.6, COUNTER, AT_COUNTER, B(.14, 0, .2)),
    (21.8, COUNTER, AT_COUNTER, B(.55, 0, .35, .08)), (23.0, COUNTER, AT_COUNTER, B(.12, 0, .1)),
    (23.6, COUNTER, BACK, B(.06)), (25.4, CRANK, AT_CRANK, B(.12, 0, .2)),
    (26.8, CRANK, AT_CRANK, B(.55, 0, .3, .2)), (29.0, CRANK, AT_CRANK, B(.6, -.2, .35, .22)),
    (31.0, CRANK, AT_CRANK, B(.52, .15, .3, .2)), (33.0, CRANK, AT_CRANK, B(.6, -.2, .35, .22)),
    (35.0, CRANK, AT_CRANK, B(.5, .1, .3, .2)), (36.6, CRANK, AT_CRANK, B(.45, 0, .2, .14)),
    (38.8, CRANK, AT_CRANK, B(.42, .15, .1, .14)), (39.8, CRANK, TO_COUNTER, B(.08)),
    (41.4, COUNTER, AT_COUNTER, B(.52, 0, .3, .07)), (42.2, COUNTER, AT_COUNTER, B(.42, 0, .25, .06)),
    (43.2, COUNTER, facing(COUNTER, (-.2, 0)), B(.03, 0, -.05)),
    (43.8, COUNTER, facing(COUNTER, (-.2, 0)), B(.05, .15, 0)), (44.7, COUNTER, AT_COUNTER, B(.48, 0, .25, .06)),
    (45.3, COUNTER, BACK, B(.06)),
    (47.3, WHEEL, AT_WHEEL, B(.2, 0, .2)), (LOOP, WHEEL, AT_WHEEL, B(.42, 0, .3, .1)),
]

if __name__ == '__main__':
    body = takes.generate.skeleton(sys.argv[2])
    options = ort.SessionOptions()
    options.enable_cpu_mem_arena = False
    model = ort.InferenceSession(sys.argv[1], options, providers=['CPUExecutionProvider'])
    ends = [*WHEEL, AT_WHEEL]
    rows = takes.bake.bake(takes.take(model, body, mechanic), {'from': ends, 'keys': [{'at': ends}]})
    t = np.array(rows)
    slide = max(np.linalg.norm(np.diff(t[:, c:c + 2], axis=0), axis=1)[(t[1:, c + 2] == 0) & (t[:-1, c + 2] == 0)].max(initial=0) for c in (9, 13))
    print(len(t), 'frames; planted slide %.4f m; hips step %.3f m' % (slide, np.linalg.norm(np.diff(t[:, :2], axis=0), axis=1).max()))
    Path(sys.argv[3]).write_text(json.dumps({'mechanic': rows}, separators=(',', ':')) + '\n')

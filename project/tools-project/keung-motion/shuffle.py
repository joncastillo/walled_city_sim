"""Copy two takes' strips side by side as A and B in random order. The key stays outside the judged folder.
python tools-project/keung-motion/shuffle.py OLD_STRIPS NEW_STRIPS OUT_DIR
"""
import json
import random
import shutil
import sys
from pathlib import Path

old, new, out = map(Path, sys.argv[1:4])
groups = dict(walks='toShelfA', light='light', tin='tin', sauce='sauce', rest='rest', talk='talk', idle='wait')
key = {}
for group, action in groups.items():
    flip = random.random() < .5
    key[group] = dict(A='new' if flip else 'old', B='old' if flip else 'new')
    (out / group).mkdir(parents=True, exist_ok=True)
    for letter, side in key[group].items():
        for kind in ('whole', 'burst1', 'burst2'):
            found = sorted((old if side == 'old' else new).glob('*-%s-%s.jpg' % (action, kind)))
            if found:
                shutil.copy(found[0], out / group / ('%s-%s.jpg' % (letter, kind)))
out.with_suffix('.key.json').write_text(json.dumps(key, indent=1))
print('ready', out)

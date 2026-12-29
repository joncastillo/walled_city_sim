"""Check paired owner downloads against the exact request before retargeting."""
import json
import math
from pathlib import Path
import re
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'keung-motion'))
import bake
import sweep


def load(path):
    return json.loads(Path(path).read_text(encoding='utf8'))


def require(ok, name, fault):
    if not ok:
        raise ValueError(f'{name}: {fault}')


def verified(request, name, take, check):
    # The worker varies intermediate keys, timing and torso lean in numbered trials.
    # Reconstruct that particular trial rather than admitting a different take.
    i = take['index']
    require(type(i) is int and 0 <= i < 10000, name, 'bad take number')
    require(take['name'] == check['name'] == name, name, 'name mismatch')
    spec = sweep.candidate(request, name, i)
    require(spec == take['spec'], name, 'different request or variation')
    joints = np.asarray(take['clip']['joints'], float)
    quats = np.asarray(take['clip']['quats'], float)
    count = len(joints)
    require(4 <= count <= 512 and joints.shape == (count, 30, 3), name, 'joint count')
    require(quats.shape == (count, 30, 4), name, 'quaternion count')
    require(np.isfinite(joints).all() and np.isfinite(quats).all(), name, 'non-finite joint')
    require(np.max(np.abs(np.linalg.norm(quats, axis=2) - 1)) < .0001, name, 'invalid rotation')
    for p, frame in [(request['from'], 0), (request['keys'][-1]['at'], -1)]:
        require(np.linalg.norm(joints[frame, 0, [0, 2]] - p[:2]) < .0001, name, 'wrong endpoint')
    table = np.array(check['table'], float)
    require(table.shape == (count, 23) and np.isfinite(table).all(), name, 'invalid table')
    rebaked = np.array(bake.bake(take['clip'], spec))
    require(np.allclose(rebaked, table, rtol=0, atol=.000101), name, 'could not reproduce the foot locks')
    total, parts = sweep.score(table)
    require(all(math.isclose(total, r['total'], abs_tol=1e-8) for r in (take, check)), name, 'score mismatch')
    require(parts == take['parts'], name, 'different score breakdown')
    return table


def pairs(folder, requests, names=None):
    """Match CPU result filenames from owner.py cpu-result. Never follow a path in a payload."""
    wanted = set(requests if names is None else names)
    found = {}
    for path in sorted(Path(folder).glob('*.json')):
        if not re.fullmatch('[0-9a-f]{64}', path.stem):
            continue
        require(path.is_file() and not path.is_symlink(), path.name, 'invalid result file')
        check = load(path)
        name = check.get('name')
        if name not in wanted or 'source' not in check:
            continue
        source = check['source']
        require(isinstance(source, str) and re.fullmatch('[0-9a-f]{64}', source), name, 'invalid source')
        require(name not in found, name, 'duplicate checks, isolate the batch')
        raw = path.with_name(source + '.json')
        require(raw.is_file() and not raw.is_symlink(), name, 'missing paired take')
        found[name] = verified(requests[name], name, load(raw), check)
    return found

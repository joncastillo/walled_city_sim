"""Run one installed CPU recipe in a low-priority process without the helper key."""
import json
import os
from pathlib import Path
import sys


def run(folder, model_dir, cpus):
    if hasattr(os, 'sched_setaffinity'):
        os.sched_setaffinity(0, cpus)
    import bake
    import sweep

    job = json.loads((folder / 'input.json').read_text())
    recipe, name, data = job['recipe'], job['name'], job['input']
    if recipe == 'soma-walk':
        import generate
        model = generate.open_model(model_dir / 'soma.onnx', len(cpus))
        body = generate.skeleton(model_dir / 'skel.json')
    elif recipe != 'bake-walk':
        raise ValueError('Unknown recipe')
    # Keep the model loaded. Wait for the server to accept each trial
    # before computing another. No timer or score threshold stops a sweep.
    for line in sys.stdin:
        step = json.loads(line)
        index, best = step['index'], step['best']
        if recipe == 'soma-walk':
            output, clip = sweep.evaluate(model, body, data, name, index)
            if best is None or output['total'] < best:
                output['clip'] = clip
        else:
            table = bake.bake(data['clip'], data['spec'])
            total, _ = sweep.score(table)
            output = dict(table=table, total=total, index=index)
        part = folder / 'output.part'
        part.write_text(json.dumps(output, separators=(',', ':'), allow_nan=False))
        part.replace(folder / 'output.json')


if __name__ == '__main__':
    run(Path(sys.argv[1]), Path(sys.argv[2]), list(map(int, sys.argv[3].split(','))))

"""Carry forward the live report on a release machine without private logs."""
import json
import shutil
import subprocess
from pathlib import Path

from timeline import timeline

root = Path(__file__).resolve().parents[1]
out = root / 'dist/progress'
source = 'https://kowloon.joncastillo.dev/progress/summary.json'
raw = subprocess.check_output(['curl', '-fsS', '--max-time', '30', source])
summary = json.loads(raw)
if set(summary) != {'models', 'days', 'timeline', 'commits', 'recorded'}:
    raise ValueError('Unexpected public report format')
# Only copy local, approved image paths. Stop if any live history would be lost.
available = {name for row in timeline(root, out) for name in row['views'].values()}
if any(name not in available for row in summary['timeline'] for name in row['views'].values()):
    raise ValueError('Missing gallery images. Release from the machine with the history.')
shots = root / 'docs-project/progress/2026-12-17'
for name in ['barber', 'workshop']:
    shutil.copyfile(shots / '15f9584' / (name + '.jpg'), out / (name + '-before.jpg'))
shutil.copyfile(shots / '01-first-alley.png', out / 'alley-before.png')
(out / 'summary.json').write_bytes(raw)
print('Preserved published report from', summary['recorded'])

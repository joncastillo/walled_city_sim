"""Generate the game's sound effects with Stable Audio 3 Small SFX.
Run with a Python that has stable_audio_3 and torch: python make.py
Delete an mp3 to make it again."""
import json
import subprocess
import tempfile
from pathlib import Path

import torch
import torchaudio
from stable_audio_3 import StableAudioModel

here = Path(__file__).parent
out = here.parents[1] / 'components' / 'audio' / 'ambience'
out.mkdir(parents=True, exist_ok=True)
jobs = [job for job in json.loads((here / 'jobs.json').read_text()) if not (out / (job['name'] + '.mp3')).exists()]
if not jobs:
    raise SystemExit
model = StableAudioModel.from_pretrained('small-sfx')
for job in jobs:
    audio = torch.as_tensor(model.generate(prompt=job['prompt'], duration=float(job['seconds']), seed=job['seed']))
    audio = audio.detach().float().cpu()
    while audio.dim() > 2:
        audio = audio[0]
    audio = audio.reshape(-1, audio.shape[-1]).mean(0, keepdim=True)
    rate = getattr(model, 'sample_rate', None) or 44100
    if job.get('loop'):
        # Fold the tail into the head with equal power, so the loop has no seam.
        n = int(rate * 1.5)
        ramp = torch.linspace(0, 1, n)
        head = audio[:, :n] * ramp.sqrt() + audio[:, -n:] * (1 - ramp).sqrt()
        audio = torch.cat([head, audio[:, n:-n]], 1)
    audio = audio / audio.abs().max().clamp(min=1e-4) * .8
    with tempfile.TemporaryDirectory() as work:
        wav = Path(work) / 'sound.wav'
        torchaudio.save(str(wav), audio, int(rate))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-b:a', '80k',
                        str(out / (job['name'] + '.mp3'))], check=True)
    print('made', job['name'], round(audio.shape[1] / rate, 1), flush=True)

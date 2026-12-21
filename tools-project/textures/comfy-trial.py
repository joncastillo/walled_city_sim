"""Private photo trial through any running ComfyUI, over its HTTP API only (no shared folders needed).
Run: python tools-project/textures/comfy-trial.py <image.png> --prompt "..." --source "Photo credit" [--strength .5] [--seeds 5,6,7] [--port 8188]
Same model, sampler and rules as paint.py --from-photo: both sides divisible by 16, results stay in .local/photo-trials, nothing
is installed in the game. Check each result by eye against the photo before using it."""
import argparse, json, time, urllib.request, urllib.parse, uuid
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
p = argparse.ArgumentParser()
p.add_argument('image', type=Path)
p.add_argument('--prompt', required=True)
p.add_argument('--source', required=True)
p.add_argument('--strength', type=float, default=.5)
p.add_argument('--seeds', default='5,6,7')
p.add_argument('--port', type=int, default=8188)
a = p.parse_args()
img = Image.open(a.image).convert('RGB')
if any(d % 16 for d in img.size): p.error('Both sides must be divisible by 16.')
base = f'http://127.0.0.1:{a.port}'
key = 'photo-' + uuid.uuid4().hex[:12]
trial = ROOT / '.local' / 'photo-trials' / key
trial.mkdir(parents=True)
img.save(trial / 'input.png')
(trial / 'settings.json').write_text(json.dumps(dict(vars(a), image=str(a.image), size=img.size, model='krea2_turbo_int8_convrot', status='private experiment'), indent=2, default=str))
print(trial, flush=True)

def post(path, data, headers):
    return json.loads(urllib.request.urlopen(urllib.request.Request(base + path, data, headers)).read())

boundary = uuid.uuid4().hex
png = (trial / 'input.png').read_bytes()
body = (f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{key}.png"\r\nContent-Type: image/png\r\n\r\n').encode() + png + f'\r\n--{boundary}--\r\n'.encode()
name = post('/upload/image', body, {'Content-Type': 'multipart/form-data; boundary=' + boundary})['name']

for seed in [int(s) for s in a.seeds.split(',')]:
    n = lambda kind, **i: {'class_type': kind, 'inputs': i}
    graph = {
        '1': n('UNETLoader', unet_name='krea2_turbo_int8_convrot.safetensors', weight_dtype='default'),
        '2': n('CLIPLoader', clip_name='qwen3vl_4b_fp8_scaled.safetensors', type='krea2', device='default'),
        '3': n('VAELoader', vae_name='qwen_image_vae.safetensors'),
        '4': n('CLIPTextEncode', text=a.prompt, clip=['2', 0]),
        '5': n('ConditioningZeroOut', conditioning=['4', 0]),
        '10': n('LoadImage', image=name),
        '6': n('VAEEncode', pixels=['10', 0], vae=['3', 0]),
        '7': n('KSampler', model=['1', 0], seed=seed, steps=12, cfg=1, sampler_name='euler', scheduler='simple', positive=['4', 0], negative=['5', 0], latent_image=['6', 0], denoise=a.strength),
        '8': n('VAEDecodeTiled', samples=['7', 0], vae=['3', 0], tile_size=512, overlap=64, temporal_size=64, temporal_overlap=8),
        '9': n('SaveImage', images=['8', 0], filename_prefix=f'trial-{key}-{seed}'),
    }
    pid = post('/prompt', json.dumps({'prompt': graph}).encode(), {'Content-Type': 'application/json'})['prompt_id']
    for _ in range(300):
        time.sleep(2)
        h = json.loads(urllib.request.urlopen(f'{base}/history/{pid}').read())
        if pid in h and h[pid].get('outputs'):
            f = h[pid]['outputs']['9']['images'][0]
            q = urllib.parse.urlencode(f)
            out = trial / f'attempt-{seed}'
            out.mkdir()
            (out / 'output.png').write_bytes(urllib.request.urlopen(f'{base}/view?{q}').read())
            print('seed', seed, 'done', out / 'output.png', flush=True)
            break
    else:
        print('seed', seed, 'timed out', flush=True)
